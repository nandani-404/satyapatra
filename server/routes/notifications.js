import express from 'express';
import { z } from 'zod';
import { supabaseAdmin } from '../utils/supabase.js';
import { requireJwt } from '../utils/jwt.js';
import { 
  queueNotification, 
  getNotificationStats, 
  NOTIFICATION_TYPES 
} from '../utils/notifications.js';
import { 
  validatePagination, 
  formatValidationError 
} from '../utils/validation.js';
import { auditMiddleware } from '../utils/audit.js';
import notificationProcessor from '../services/notification-processor.js';

const router = express.Router();

router.use(requireJwt);
router.use(auditMiddleware);

// Middleware to ensure admin role for management endpoints
const requireAdmin = (req, res, next) => {
  const roleUpper = String(req.user?.role || '').toUpperCase();
  if (roleUpper !== 'ADMIN') {
    return res.status(403).json({ 
      error: 'Access denied. Admin role required.',
      code: 'INSUFFICIENT_PERMISSIONS'
    });
  }
  next();
};

// Manual notification schema
const manualNotificationSchema = z.object({
  recipientEmail: z.string().email('Invalid email format'),
  recipientUserId: z.string().uuid('Invalid user ID format').optional(),
  notificationType: z.enum(Object.values(NOTIFICATION_TYPES), {
    errorMap: () => ({ message: 'Invalid notification type' })
  }),
  templateData: z.object({}).passthrough().default({}),
  priority: z.number().int().min(1).max(10).default(5),
  scheduledFor: z.string().datetime().optional()
});

// Get notification queue status and statistics
router.get('/api/admin/notifications/stats', requireAdmin, async (req, res) => {
  try {
    const timeframe = req.query.timeframe || '24h';
    const validTimeframes = ['1h', '24h', '7d', '30d'];
    
    if (!validTimeframes.includes(timeframe)) {
      return res.status(400).json({
        error: 'Invalid timeframe',
        validOptions: validTimeframes
      });
    }

    const stats = await getNotificationStats(timeframe);
    const processorStatus = notificationProcessor.getStatus();

    res.json({
      success: true,
      data: {
        ...stats,
        processor: processorStatus
      }
    });

  } catch (error) {
    console.error('Notification stats error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve notification statistics',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get notification queue with filtering and pagination
router.get('/api/admin/notifications/queue', requireAdmin, async (req, res) => {
  try {
    if (!supabaseAdmin) {
      return res.status(501).json({ 
        error: 'Database not configured',
        code: 'SERVICE_UNAVAILABLE'
      });
    }

    const pagination = validatePagination(req.query);
    const { status, type, priority } = req.query;

    // Build query
    let query = supabaseAdmin
      .from('notification_queue')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    // Apply filters
    if (status) {
      query = query.eq('status', status);
    }
    if (type) {
      query = query.eq('notification_type', type);
    }
    if (priority) {
      query = query.eq('priority', parseInt(priority));
    }

    // Apply pagination
    const offset = (pagination.page - 1) * pagination.limit;
    query = query.range(offset, offset + pagination.limit - 1);

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    // Format response data (hide sensitive information)
    const formattedData = data?.map(notification => ({
      id: notification.id,
      recipientEmail: notification.recipient_email,
      notificationType: notification.notification_type,
      subject: notification.subject,
      priority: notification.priority,
      status: notification.status,
      attempts: notification.attempts,
      maxAttempts: notification.max_attempts,
      scheduledFor: notification.scheduled_for,
      sentAt: notification.sent_at,
      errorMessage: notification.error_message,
      createdAt: notification.created_at,
      updatedAt: notification.updated_at
    })) || [];

    res.json({
      success: true,
      data: formattedData,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / pagination.limit),
        hasNext: offset + pagination.limit < (count || 0),
        hasPrev: pagination.page > 1
      }
    });

  } catch (error) {
    console.error('Notification queue query error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve notification queue',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Manually queue a notification
router.post('/api/admin/notifications/queue', requireAdmin, async (req, res) => {
  try {
    const parsed = manualNotificationSchema.safeParse(req.body || {});
    if (!parsed.success) {
      const validationError = formatValidationError(parsed.error);
      return res.status(400).json(validationError);
    }

    const {
      recipientEmail,
      recipientUserId,
      notificationType,
      templateData,
      priority,
      scheduledFor
    } = parsed.data;

    const notification = await queueNotification({
      recipientEmail,
      recipientUserId,
      notificationType,
      templateData,
      priority,
      scheduledFor
    });

    await req.logAudit({
      action: 'QUEUE_NOTIFICATION',
      targetType: 'SYSTEM',
      targetName: `manual_${notificationType}`,
      metadata: {
        notification_id: notification.id,
        recipient_email: recipientEmail,
        notification_type: notificationType,
        priority,
        scheduled_for: scheduledFor,
        manual_queue: true
      }
    });

    res.status(201).json({
      success: true,
      message: 'Notification queued successfully',
      data: {
        id: notification.id,
        recipientEmail: notification.recipient_email,
        notificationType: notification.notification_type,
        status: notification.status,
        scheduledFor: notification.scheduled_for,
        createdAt: notification.created_at
      }
    });

  } catch (error) {
    console.error('Manual notification queue error:', error);
    
    await req.logAudit({
      action: 'QUEUE_NOTIFICATION',
      targetType: 'SYSTEM',
      success: false,
      errorMessage: error.message,
      metadata: {
        request_body: req.body,
        manual_queue: true
      }
    });

    res.status(500).json({ 
      error: 'Failed to queue notification',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Retry failed notifications
router.post('/api/admin/notifications/:id/retry', requireAdmin, async (req, res) => {
  try {
    const notificationId = req.params.id;

    if (!supabaseAdmin) {
      return res.status(501).json({ 
        error: 'Database not configured',
        code: 'SERVICE_UNAVAILABLE'
      });
    }

    // Get notification
    const { data: notification, error: fetchError } = await supabaseAdmin
      .from('notification_queue')
      .select('*')
      .eq('id', notificationId)
      .single();

    if (fetchError || !notification) {
      return res.status(404).json({ 
        error: 'Notification not found',
        code: 'NOT_FOUND'
      });
    }

    // Check if notification can be retried
    if (notification.status === 'sent') {
      return res.status(409).json({ 
        error: 'Notification already sent',
        code: 'ALREADY_SENT'
      });
    }

    if (notification.attempts >= notification.max_attempts) {
      return res.status(409).json({ 
        error: 'Maximum retry attempts exceeded',
        code: 'MAX_ATTEMPTS_EXCEEDED'
      });
    }

    // Reset notification for retry
    const { error: updateError } = await supabaseAdmin
      .from('notification_queue')
      .update({
        status: 'pending',
        error_message: null,
        scheduled_for: new Date().toISOString()
      })
      .eq('id', notificationId);

    if (updateError) {
      throw new Error(`Failed to reset notification: ${updateError.message}`);
    }

    await req.logAudit({
      action: 'RETRY_NOTIFICATION',
      targetType: 'SYSTEM',
      targetId: notificationId,
      targetName: `retry_${notification.notification_type}`,
      metadata: {
        notification_id: notificationId,
        previous_attempts: notification.attempts,
        recipient_email: notification.recipient_email
      }
    });

    res.json({
      success: true,
      message: 'Notification queued for retry',
      data: {
        id: notificationId,
        status: 'pending',
        attempts: notification.attempts,
        maxAttempts: notification.max_attempts
      }
    });

  } catch (error) {
    console.error('Notification retry error:', error);
    res.status(500).json({ 
      error: 'Failed to retry notification',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Cancel pending notification
router.delete('/api/admin/notifications/:id', requireAdmin, async (req, res) => {
  try {
    const notificationId = req.params.id;

    if (!supabaseAdmin) {
      return res.status(501).json({ 
        error: 'Database not configured',
        code: 'SERVICE_UNAVAILABLE'
      });
    }

    // Get notification
    const { data: notification, error: fetchError } = await supabaseAdmin
      .from('notification_queue')
      .select('*')
      .eq('id', notificationId)
      .single();

    if (fetchError || !notification) {
      return res.status(404).json({ 
        error: 'Notification not found',
        code: 'NOT_FOUND'
      });
    }

    // Check if notification can be cancelled
    if (notification.status === 'sent') {
      return res.status(409).json({ 
        error: 'Cannot cancel sent notification',
        code: 'ALREADY_SENT'
      });
    }

    // Cancel notification
    const { error: updateError } = await supabaseAdmin
      .from('notification_queue')
      .update({
        status: 'cancelled'
      })
      .eq('id', notificationId);

    if (updateError) {
      throw new Error(`Failed to cancel notification: ${updateError.message}`);
    }

    await req.logAudit({
      action: 'CANCEL_NOTIFICATION',
      targetType: 'SYSTEM',
      targetId: notificationId,
      targetName: `cancel_${notification.notification_type}`,
      metadata: {
        notification_id: notificationId,
        recipient_email: notification.recipient_email,
        previous_status: notification.status
      }
    });

    res.json({
      success: true,
      message: 'Notification cancelled successfully',
      data: {
        id: notificationId,
        status: 'cancelled'
      }
    });

  } catch (error) {
    console.error('Notification cancel error:', error);
    res.status(500).json({ 
      error: 'Failed to cancel notification',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Trigger manual processing of notification queue
router.post('/api/admin/notifications/process', requireAdmin, async (req, res) => {
  try {
    await notificationProcessor.processNow();

    await req.logAudit({
      action: 'PROCESS_NOTIFICATIONS',
      targetType: 'SYSTEM',
      targetName: 'manual_trigger',
      metadata: {
        triggered_by: req.user.email,
        manual_trigger: true
      }
    });

    res.json({
      success: true,
      message: 'Notification processing triggered successfully'
    });

  } catch (error) {
    console.error('Manual notification processing error:', error);
    res.status(500).json({ 
      error: 'Failed to trigger notification processing',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get notification processor status
router.get('/api/admin/notifications/processor/status', requireAdmin, async (req, res) => {
  try {
    const status = notificationProcessor.getStatus();
    
    res.json({
      success: true,
      data: status
    });

  } catch (error) {
    console.error('Processor status error:', error);
    res.status(500).json({ 
      error: 'Failed to get processor status',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Start/stop notification processor
router.post('/api/admin/notifications/processor/:action', requireAdmin, async (req, res) => {
  try {
    const action = req.params.action;
    
    if (!['start', 'stop'].includes(action)) {
      return res.status(400).json({
        error: 'Invalid action. Must be start or stop'
      });
    }

    if (action === 'start') {
      await notificationProcessor.start();
    } else {
      await notificationProcessor.stop();
    }

    await req.logAudit({
      action: 'CONTROL_NOTIFICATION_PROCESSOR',
      targetType: 'SYSTEM',
      targetName: 'notification_processor',
      metadata: {
        action,
        triggered_by: req.user.email
      }
    });

    res.json({
      success: true,
      message: `Notification processor ${action}ed successfully`,
      data: notificationProcessor.getStatus()
    });

  } catch (error) {
    console.error(`Processor ${req.params.action} error:`, error);
    res.status(500).json({ 
      error: `Failed to ${req.params.action} processor`,
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get available notification types
router.get('/api/admin/notifications/types', requireAdmin, async (req, res) => {
  try {
    const types = Object.entries(NOTIFICATION_TYPES).map(([key, value]) => ({
      key,
      value,
      description: getNotificationTypeDescription(value)
    }));

    res.json({
      success: true,
      data: types
    });

  } catch (error) {
    console.error('Notification types error:', error);
    res.status(500).json({ 
      error: 'Failed to get notification types',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Helper function to get notification type descriptions
function getNotificationTypeDescription(type) {
  const descriptions = {
    [NOTIFICATION_TYPES.REGISTRATION_CONFIRMATION]: 'Sent to institutions after successful registration',
    [NOTIFICATION_TYPES.ADMIN_NEW_REGISTRATION]: 'Sent to admins when new institution registers',
    [NOTIFICATION_TYPES.APPROVAL_APPROVED]: 'Sent to institutions when approved by admin',
    [NOTIFICATION_TYPES.APPROVAL_REJECTED]: 'Sent to institutions when rejected by admin',
    [NOTIFICATION_TYPES.CREDENTIAL_GENERATED]: 'Sent when student credentials are generated',
    [NOTIFICATION_TYPES.PASSWORD_RESET]: 'Sent for password reset requests',
    [NOTIFICATION_TYPES.SECURITY_ALERT]: 'Sent for security-related events',
    [NOTIFICATION_TYPES.SYSTEM_MAINTENANCE]: 'Sent for system maintenance notifications'
  };
  
  return descriptions[type] || 'Unknown notification type';
}

export default router;