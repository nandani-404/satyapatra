import { supabaseAdmin } from './supabase.js';
import { logAuditEvent, AUDIT_ACTIONS, AUDIT_TARGETS, SEVERITY_LEVELS } from './audit.js';

/**
 * Notification system for automated email notifications
 */

// Notification types
export const NOTIFICATION_TYPES = {
  REGISTRATION_CONFIRMATION: 'registration_confirmation',
  ADMIN_NEW_REGISTRATION: 'admin_new_registration',
  APPROVAL_APPROVED: 'approval_approved',
  APPROVAL_REJECTED: 'approval_rejected',
  CREDENTIAL_GENERATED: 'credential_generated',
  PASSWORD_RESET: 'password_reset',
  SECURITY_ALERT: 'security_alert',
  SYSTEM_MAINTENANCE: 'system_maintenance'
};

// Email templates
const EMAIL_TEMPLATES = {
  [NOTIFICATION_TYPES.REGISTRATION_CONFIRMATION]: {
    subject: 'Registration Confirmation - SatyaPatra Academia',
    getBody: (data) => ({
      text: `
Dear ${data.ownerName},

Thank you for registering ${data.instituteName} with SatyaPatra Academia.

Your registration has been received and is currently under review by our admin team. You will receive a notification once your institution has been approved.

Registration Details:
- Institution Name: ${data.instituteName}
- Institution Code: ${data.code}
- Contact Email: ${data.contactEmail}
- Registration Date: ${new Date(data.registrationDate).toLocaleDateString()}

What happens next?
1. Our admin team will review your registration
2. You will receive an email notification with the approval status
3. Once approved, you can log in and start managing your students

If you have any questions, please contact our support team.

Best regards,
SatyaPatra Academia Team
      `.trim(),
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Registration Confirmation</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #2563eb;">Registration Confirmation</h2>
    
    <p>Dear ${data.ownerName},</p>
    
    <p>Thank you for registering <strong>${data.instituteName}</strong> with SatyaPatra Academia.</p>
    
    <p>Your registration has been received and is currently under review by our admin team. You will receive a notification once your institution has been approved.</p>
    
    <div style="background: #f8fafc; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <h3 style="margin-top: 0;">Registration Details:</h3>
      <ul style="margin: 0;">
        <li><strong>Institution Name:</strong> ${data.instituteName}</li>
        <li><strong>Institution Code:</strong> ${data.code}</li>
        <li><strong>Contact Email:</strong> ${data.contactEmail}</li>
        <li><strong>Registration Date:</strong> ${new Date(data.registrationDate).toLocaleDateString()}</li>
      </ul>
    </div>
    
    <div style="background: #ecfdf5; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <h3 style="margin-top: 0; color: #059669;">What happens next?</h3>
      <ol style="margin: 0;">
        <li>Our admin team will review your registration</li>
        <li>You will receive an email notification with the approval status</li>
        <li>Once approved, you can log in and start managing your students</li>
      </ol>
    </div>
    
    <p>If you have any questions, please contact our support team.</p>
    
    <p>Best regards,<br>SatyaPatra Academia Team</p>
  </div>
</body>
</html>
      `.trim()
    })
  },

  [NOTIFICATION_TYPES.ADMIN_NEW_REGISTRATION]: {
    subject: 'New Institution Registration - Admin Review Required',
    getBody: (data) => ({
      text: `
New Institution Registration - Admin Review Required

A new institution has registered and requires admin approval.

Institution Details:
- Name: ${data.instituteName}
- Code: ${data.code}
- Contact Email: ${data.contactEmail}
- Owner: ${data.ownerName} (${data.ownerEmail})
- Registration Date: ${new Date(data.registrationDate).toLocaleDateString()}
- Institution Type: ${data.institutionType || 'Not specified'}

Please log in to the admin panel to review and approve/reject this registration.

Admin Panel: ${data.adminPanelUrl || 'https://your-domain.com/admin'}
      `.trim(),
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>New Institution Registration</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #dc2626;">New Institution Registration - Admin Review Required</h2>
    
    <p>A new institution has registered and requires admin approval.</p>
    
    <div style="background: #fef2f2; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #dc2626;">
      <h3 style="margin-top: 0;">Institution Details:</h3>
      <ul style="margin: 0;">
        <li><strong>Name:</strong> ${data.instituteName}</li>
        <li><strong>Code:</strong> ${data.code}</li>
        <li><strong>Contact Email:</strong> ${data.contactEmail}</li>
        <li><strong>Owner:</strong> ${data.ownerName} (${data.ownerEmail})</li>
        <li><strong>Registration Date:</strong> ${new Date(data.registrationDate).toLocaleDateString()}</li>
        <li><strong>Institution Type:</strong> ${data.institutionType || 'Not specified'}</li>
      </ul>
    </div>
    
    <p>Please log in to the admin panel to review and approve/reject this registration.</p>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${data.adminPanelUrl || 'https://your-domain.com/admin'}" 
         style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
        Review Registration
      </a>
    </div>
  </div>
</body>
</html>
      `.trim()
    })
  },

  [NOTIFICATION_TYPES.APPROVAL_APPROVED]: {
    subject: 'Institution Approved - Welcome to SatyaPatra Academia',
    getBody: (data) => ({
      text: `
Dear ${data.ownerName},

Great news! Your institution "${data.instituteName}" has been approved and is now active on SatyaPatra Academia.

You can now:
- Log in to your institution portal
- Add and manage students
- Generate student credentials
- Upload and manage certificates
- Request certificate verifications

Login Details:
- Email: ${data.ownerEmail}
- Portal URL: ${data.portalUrl || 'https://your-domain.com/login'}

Getting Started:
1. Log in to your institution portal
2. Complete your institution profile
3. Add your first students
4. Start managing certificates

If you need any assistance, please contact our support team.

Welcome aboard!
SatyaPatra Academia Team
      `.trim(),
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Institution Approved</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #059669;">Institution Approved - Welcome to SatyaPatra Academia</h2>
    
    <p>Dear ${data.ownerName},</p>
    
    <p>Great news! Your institution <strong>"${data.instituteName}"</strong> has been approved and is now active on SatyaPatra Academia.</p>
    
    <div style="background: #ecfdf5; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <h3 style="margin-top: 0; color: #059669;">You can now:</h3>
      <ul style="margin: 0;">
        <li>Log in to your institution portal</li>
        <li>Add and manage students</li>
        <li>Generate student credentials</li>
        <li>Upload and manage certificates</li>
        <li>Request certificate verifications</li>
      </ul>
    </div>
    
    <div style="background: #f8fafc; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <h3 style="margin-top: 0;">Login Details:</h3>
      <ul style="margin: 0;">
        <li><strong>Email:</strong> ${data.ownerEmail}</li>
        <li><strong>Portal URL:</strong> <a href="${data.portalUrl || 'https://your-domain.com/login'}">${data.portalUrl || 'https://your-domain.com/login'}</a></li>
      </ul>
    </div>
    
    <div style="background: #eff6ff; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <h3 style="margin-top: 0; color: #2563eb;">Getting Started:</h3>
      <ol style="margin: 0;">
        <li>Log in to your institution portal</li>
        <li>Complete your institution profile</li>
        <li>Add your first students</li>
        <li>Start managing certificates</li>
      </ol>
    </div>
    
    <div style="text-align: center; margin: 30px 0;">
      <a href="${data.portalUrl || 'https://your-domain.com/login'}" 
         style="background: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
        Access Your Portal
      </a>
    </div>
    
    <p>If you need any assistance, please contact our support team.</p>
    
    <p>Welcome aboard!<br>SatyaPatra Academia Team</p>
  </div>
</body>
</html>
      `.trim()
    })
  },

  [NOTIFICATION_TYPES.APPROVAL_REJECTED]: {
    subject: 'Institution Registration - Additional Information Required',
    getBody: (data) => ({
      text: `
Dear ${data.ownerName},

Thank you for your interest in SatyaPatra Academia. After reviewing your institution registration for "${data.instituteName}", we need additional information before we can proceed with approval.

Reason: ${data.reason || 'Additional documentation required'}

${data.notes ? `Additional Notes: ${data.notes}` : ''}

Next Steps:
1. Please review the feedback provided
2. Gather any additional required documentation
3. Contact our support team for assistance
4. Resubmit your registration when ready

We're here to help you through this process. Please don't hesitate to reach out to our support team if you have any questions.

Best regards,
SatyaPatra Academia Team
      `.trim(),
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Registration - Additional Information Required</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #d97706;">Institution Registration - Additional Information Required</h2>
    
    <p>Dear ${data.ownerName},</p>
    
    <p>Thank you for your interest in SatyaPatra Academia. After reviewing your institution registration for <strong>"${data.instituteName}"</strong>, we need additional information before we can proceed with approval.</p>
    
    <div style="background: #fef3c7; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #d97706;">
      <h3 style="margin-top: 0;">Reason:</h3>
      <p style="margin: 0;">${data.reason || 'Additional documentation required'}</p>
      ${data.notes ? `<h3>Additional Notes:</h3><p style="margin: 0;">${data.notes}</p>` : ''}
    </div>
    
    <div style="background: #eff6ff; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <h3 style="margin-top: 0; color: #2563eb;">Next Steps:</h3>
      <ol style="margin: 0;">
        <li>Please review the feedback provided</li>
        <li>Gather any additional required documentation</li>
        <li>Contact our support team for assistance</li>
        <li>Resubmit your registration when ready</li>
      </ol>
    </div>
    
    <p>We're here to help you through this process. Please don't hesitate to reach out to our support team if you have any questions.</p>
    
    <p>Best regards,<br>SatyaPatra Academia Team</p>
  </div>
</body>
</html>
      `.trim()
    })
  }
};

/**
 * Queue a notification for delivery
 */
export async function queueNotification({
  recipientEmail,
  recipientUserId = null,
  notificationType,
  templateData = {},
  priority = 5,
  scheduledFor = null
}) {
  try {
    const template = EMAIL_TEMPLATES[notificationType];
    if (!template) {
      throw new Error(`Unknown notification type: ${notificationType}`);
    }

    const { text, html } = template.getBody(templateData);
    const subject = template.subject;

    const notificationData = {
      recipient_email: recipientEmail,
      recipient_user_id: recipientUserId,
      notification_type: notificationType,
      subject,
      body_text: text,
      body_html: html,
      template_data: templateData,
      priority,
      scheduled_for: scheduledFor || new Date().toISOString()
    };

    const { data, error } = await supabaseAdmin
      .from('notification_queue')
      .insert(notificationData)
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to queue notification: ${error.message}`);
    }

    // Log the notification queuing
    await logAuditEvent({
      action: 'QUEUE_NOTIFICATION',
      targetType: AUDIT_TARGETS.SYSTEM,
      targetName: `notification_${notificationType}`,
      metadata: {
        notification_id: data.id,
        recipient_email: recipientEmail,
        notification_type: notificationType,
        priority,
        scheduled_for: scheduledFor
      },
      severity: SEVERITY_LEVELS.INFO
    });

    return data;
  } catch (error) {
    console.error('Failed to queue notification:', error);
    
    // Log the error
    await logAuditEvent({
      action: 'QUEUE_NOTIFICATION',
      targetType: AUDIT_TARGETS.SYSTEM,
      targetName: `notification_${notificationType}`,
      metadata: {
        recipient_email: recipientEmail,
        notification_type: notificationType,
        error: error.message
      },
      severity: SEVERITY_LEVELS.ERROR,
      success: false,
      errorMessage: error.message
    });
    
    throw error;
  }
}

/**
 * Send registration confirmation notification
 */
export async function sendRegistrationConfirmation(instituteData, ownerData) {
  return queueNotification({
    recipientEmail: ownerData.email,
    recipientUserId: ownerData.id,
    notificationType: NOTIFICATION_TYPES.REGISTRATION_CONFIRMATION,
    templateData: {
      ownerName: ownerData.full_name || ownerData.email,
      instituteName: instituteData.name,
      code: instituteData.code,
      contactEmail: instituteData.contact_email,
      registrationDate: instituteData.created_at || new Date().toISOString(),
      institutionType: instituteData.institution_type
    },
    priority: 3
  });
}

/**
 * Send admin notification for new registration
 */
export async function sendAdminNewRegistrationNotification(instituteData, ownerData) {
  // Get admin emails from system config or use default
  const { data: adminConfig } = await supabaseAdmin
    .from('system_config')
    .select('config_value')
    .eq('config_key', 'admin_notification_emails')
    .single();

  const adminEmails = adminConfig?.config_value || ['admin@satyapatra.com'];
  const emails = Array.isArray(adminEmails) ? adminEmails : [adminEmails];

  const notifications = emails.map(email => 
    queueNotification({
      recipientEmail: email,
      notificationType: NOTIFICATION_TYPES.ADMIN_NEW_REGISTRATION,
      templateData: {
        instituteName: instituteData.name,
        code: instituteData.code,
        contactEmail: instituteData.contact_email,
        ownerName: ownerData.full_name || ownerData.email,
        ownerEmail: ownerData.email,
        registrationDate: instituteData.created_at || new Date().toISOString(),
        institutionType: instituteData.institution_type,
        adminPanelUrl: process.env.ADMIN_PANEL_URL || 'https://your-domain.com/admin'
      },
      priority: 2
    })
  );

  return Promise.all(notifications);
}

/**
 * Send approval notification
 */
export async function sendApprovalNotification(instituteData, ownerData, approved = true, reason = null, notes = null) {
  const notificationType = approved 
    ? NOTIFICATION_TYPES.APPROVAL_APPROVED 
    : NOTIFICATION_TYPES.APPROVAL_REJECTED;

  return queueNotification({
    recipientEmail: ownerData.email,
    recipientUserId: ownerData.id,
    notificationType,
    templateData: {
      ownerName: ownerData.full_name || ownerData.email,
      instituteName: instituteData.name,
      ownerEmail: ownerData.email,
      reason,
      notes,
      portalUrl: process.env.INSTITUTION_PORTAL_URL || 'https://your-domain.com/login'
    },
    priority: 1
  });
}

/**
 * Process notification queue (to be called by a background job)
 */
export async function processNotificationQueue(batchSize = 10) {
  try {
    // Get pending notifications
    const { data: notifications, error } = await supabaseAdmin
      .from('notification_queue')
      .select('*')
      .eq('status', 'pending')
      .lte('scheduled_for', new Date().toISOString())
      .lt('attempts', 'max_attempts')
      .order('priority', { ascending: true })
      .order('created_at', { ascending: true })
      .limit(batchSize);

    if (error) {
      throw new Error(`Failed to fetch notifications: ${error.message}`);
    }

    if (!notifications || notifications.length === 0) {
      return { processed: 0, errors: [] };
    }

    const results = {
      processed: 0,
      errors: []
    };

    for (const notification of notifications) {
      try {
        // Mark as processing
        await supabaseAdmin
          .from('notification_queue')
          .update({ 
            status: 'processing',
            attempts: notification.attempts + 1
          })
          .eq('id', notification.id);

        // Here you would integrate with your email service (SendGrid, AWS SES, etc.)
        // For now, we'll simulate sending
        const emailSent = await simulateEmailSend(notification);

        if (emailSent) {
          // Mark as sent
          await supabaseAdmin
            .from('notification_queue')
            .update({ 
              status: 'sent',
              sent_at: new Date().toISOString()
            })
            .eq('id', notification.id);

          results.processed++;
        } else {
          throw new Error('Email service returned failure');
        }

      } catch (error) {
        // Mark as failed or retry
        const shouldRetry = notification.attempts < notification.max_attempts;
        const status = shouldRetry ? 'pending' : 'failed';
        
        await supabaseAdmin
          .from('notification_queue')
          .update({ 
            status,
            error_message: error.message
          })
          .eq('id', notification.id);

        results.errors.push({
          notificationId: notification.id,
          error: error.message,
          willRetry: shouldRetry
        });
      }
    }

    return results;
  } catch (error) {
    console.error('Failed to process notification queue:', error);
    throw error;
  }
}

/**
 * Simulate email sending (replace with actual email service integration)
 */
async function simulateEmailSend(notification) {
  // In a real implementation, you would integrate with:
  // - SendGrid
  // - AWS SES
  // - Mailgun
  // - Nodemailer with SMTP
  // etc.
  
  console.log(`[EMAIL SIMULATION] Sending email to: ${notification.recipient_email}`);
  console.log(`[EMAIL SIMULATION] Subject: ${notification.subject}`);
  console.log(`[EMAIL SIMULATION] Type: ${notification.notification_type}`);
  
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 100));
  
  // Simulate 95% success rate
  return Math.random() > 0.05;
}

/**
 * Get notification statistics
 */
export async function getNotificationStats(timeframe = '24h') {
  try {
    let dateFilter;
    const now = new Date();
    
    switch (timeframe) {
      case '1h':
        dateFilter = new Date(now.getTime() - 60 * 60 * 1000);
        break;
      case '24h':
        dateFilter = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        dateFilter = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    const { data, error } = await supabaseAdmin
      .from('notification_queue')
      .select('status, notification_type, priority, attempts')
      .gte('created_at', dateFilter.toISOString());

    if (error) {
      throw new Error(`Failed to get notification stats: ${error.message}`);
    }

    const stats = {
      total: data.length,
      sent: data.filter(n => n.status === 'sent').length,
      pending: data.filter(n => n.status === 'pending').length,
      failed: data.filter(n => n.status === 'failed').length,
      processing: data.filter(n => n.status === 'processing').length,
      byType: {},
      byPriority: {},
      timeframe
    };

    // Count by type and priority
    data.forEach(notification => {
      stats.byType[notification.notification_type] = (stats.byType[notification.notification_type] || 0) + 1;
      stats.byPriority[notification.priority] = (stats.byPriority[notification.priority] || 0) + 1;
    });

    return stats;
  } catch (error) {
    throw new Error(`Notification stats error: ${error.message}`);
  }
}