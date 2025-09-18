import express from 'express';
import { supabaseAdmin } from '../utils/supabase.js';
import { requireJwt } from '../utils/jwt.js';
import { requireFirebaseAuth, requireFirebaseRole } from '../middleware/firebase-auth.js';
import { 
  instituteApprovalSchema, 
  bulkApprovalSchema, 
  validatePagination, 
  validateSearchQuery,
  formatValidationError 
} from '../utils/validation.js';
import { sendApprovalNotification } from '../utils/notifications.js';
import { 
  logInstituteEvent, 
  logBulkOperation,
  AUDIT_ACTIONS, 
  AUDIT_TARGETS,
  auditMiddleware 
} from '../utils/audit.js';
import { 
  fullFirebaseSync, 
  syncFirebaseUsersToSupabase, 
  syncFirebaseInstitutionsToSupabase,
  isFirebaseAdminAvailable 
} from '../services/firebase-sync.js';
import { 
  createInstitutionsFromUsers,
  getSimpleSyncStats,
  isSimpleSyncAvailable 
} from '../services/simple-firebase-sync.js';

const router = express.Router();

// Use Firebase authentication for admin routes
router.use(requireFirebaseAuth);
router.use(requireFirebaseRole('ADMIN'));
router.use(auditMiddleware);

// Enhanced institutes listing with search, filtering, and pagination
router.get('/api/admin/institutes', async (req, res) => {
  try {
    if (!supabaseAdmin) {
      return res.status(501).json({ 
        error: 'Database not configured',
        code: 'SERVICE_UNAVAILABLE'
      });
    }

    // Validate and parse query parameters
    const pagination = validatePagination(req.query);
    const searchParams = validateSearchQuery(req.query);

    // Build base query with simplified joins
    let query = supabaseAdmin
      .from('institutes')
      .select(`
        *,
        users:owner_user_id(id, email, status, created_at)
      `, { count: 'exact' });

    // Apply status filter
    if (searchParams.status) {
      switch (searchParams.status) {
        case 'PENDING_APPROVAL':
          query = query.eq('approved_by_admin', false);
          break;
        case 'APPROVED':
          query = query.eq('approved_by_admin', true);
          break;
        case 'REJECTED':
          query = query.eq('approved_by_admin', false).not('rejected_at', 'is', null);
          break;
      }
    }

    // Apply institution type filter
    if (searchParams.type) {
      query = query.eq('institution_type', searchParams.type);
    }

    // Apply date range filters
    if (searchParams.dateFrom) {
      query = query.gte('created_at', searchParams.dateFrom);
    }
    if (searchParams.dateTo) {
      query = query.lte('created_at', searchParams.dateTo);
    }

    // Apply text search
    if (searchParams.q) {
      query = query.or(`name.ilike.%${searchParams.q}%,code.ilike.%${searchParams.q}%,contact_email.ilike.%${searchParams.q}%`);
    }

    // Apply sorting
    const sortBy = pagination.sortBy || 'created_at';
    const sortOrder = pagination.sortOrder === 'asc' ? { ascending: true } : { ascending: false };
    query = query.order(sortBy, sortOrder);

    // Apply pagination
    const offset = (pagination.page - 1) * pagination.limit;
    query = query.range(offset, offset + pagination.limit - 1);

    const { data, error, count } = await query;

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    // Log the admin query
    await req.logAudit({
      action: 'VIEW_INSTITUTES',
      targetType: AUDIT_TARGETS.INSTITUTE,
      metadata: {
        query_params: req.query,
        result_count: data?.length || 0,
        total_count: count
      }
    });

    // Format response data
    const formattedData = data?.map(institute => ({
      id: institute.id,
      name: institute.name,
      code: institute.code,
      contactEmail: institute.contact_email,
      contactPhone: institute.contact_phone,
      institutionType: institute.institution_type,
      website: institute.website,
      establishedYear: institute.established_year,
      description: institute.description,
      address: institute.address ? (() => {
        try {
          return typeof institute.address === 'string' ? JSON.parse(institute.address) : institute.address;
        } catch (e) {
          console.warn('Failed to parse address JSON:', institute.address);
          return null;
        }
      })() : null,
      approvedByAdmin: institute.approved_by_admin,
      approvedAt: institute.approved_at,
      approvedBy: institute.approval_history?.email,
      rejectedAt: institute.rejected_at,
      rejectionReason: institute.rejection_reason,
      createdAt: institute.created_at,
      updatedAt: institute.updated_at,
      owner: {
        id: institute.users?.id,
        email: institute.users?.email,
        fullName: institute.users?.email?.split('@')[0] || 'Unknown',
        status: institute.users?.status,
        createdAt: institute.users?.created_at
      },
      studentCount: 0, // Will be calculated separately if needed
      status: institute.approved_by_admin 
        ? 'APPROVED' 
        : (institute.rejected_at ? 'REJECTED' : 'PENDING_APPROVAL')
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
      },
      filters: searchParams
    });

  } catch (error) {
    console.error('Admin institutes query error:', error);
    
    await req.logAudit({
      action: 'VIEW_INSTITUTES',
      targetType: AUDIT_TARGETS.INSTITUTE,
      success: false,
      errorMessage: error.message,
      metadata: {
        query_params: req.query
      }
    });

    res.status(500).json({ 
      error: 'Failed to retrieve institutes',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Enhanced institute approval/rejection endpoint
router.post('/api/admin/institutes/:id/approve-reject', async (req, res) => {
  try {
    const instituteId = req.params.id;
    
    // Validate UUID format
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(instituteId)) {
      return res.status(400).json({ 
        error: 'Invalid institute ID format',
        code: 'INVALID_ID'
      });
    }

    // Validate request body
    const parsed = instituteApprovalSchema.safeParse(req.body || {});
    if (!parsed.success) {
      const validationError = formatValidationError(parsed.error);
      return res.status(400).json(validationError);
    }

    const { action, reason, notes } = parsed.data;

    if (!supabaseAdmin) {
      return res.status(501).json({ 
        error: 'Database not configured',
        code: 'SERVICE_UNAVAILABLE'
      });
    }

    // Get institute and owner details
    const { data: institute, error: fetchError } = await supabaseAdmin
      .from('institutes')
      .select(`
        *,
        users:owner_user_id(id, email, status),
        user_profiles:owner_user_id(full_name)
      `)
      .eq('id', instituteId)
      .single();

    if (fetchError || !institute) {
      return res.status(404).json({ 
        error: 'Institute not found',
        code: 'NOT_FOUND'
      });
    }

    // Check if already processed
    if (action === 'approve' && institute.approved_by_admin) {
      return res.status(409).json({ 
        error: 'Institute already approved',
        code: 'ALREADY_APPROVED'
      });
    }

    if (action === 'reject' && institute.rejected_at) {
      return res.status(409).json({ 
        error: 'Institute already rejected',
        code: 'ALREADY_REJECTED'
      });
    }

    const now = new Date().toISOString();
    const adminUserId = req.user.sub;
    const adminEmail = req.user.email;

    // Prepare update data
    let instituteUpdate = {};
    let userUpdate = {};

    if (action === 'approve') {
      instituteUpdate = {
        approved_by_admin: true,
        approved_at: now,
        approved_by: adminUserId,
        rejection_reason: null,
        rejected_at: null,
        approval_notes: notes || null
      };
      userUpdate = { status: 'ACTIVE' };
    } else {
      instituteUpdate = {
        approved_by_admin: false,
        rejected_at: now,
        rejected_by: adminUserId,
        rejection_reason: reason || 'No reason provided',
        approval_notes: notes || null,
        approved_at: null,
        approved_by: null
      };
      userUpdate = { status: 'INACTIVE' };
    }

    // Update institute
    const { error: instituteUpdateError } = await supabaseAdmin
      .from('institutes')
      .update(instituteUpdate)
      .eq('id', instituteId);

    if (instituteUpdateError) {
      throw new Error(`Failed to update institute: ${instituteUpdateError.message}`);
    }

    // Update user status
    const { error: userUpdateError } = await supabaseAdmin
      .from('users')
      .update(userUpdate)
      .eq('id', institute.owner_user_id);

    if (userUpdateError) {
      throw new Error(`Failed to update user status: ${userUpdateError.message}`);
    }

    // Log the approval/rejection
    await logInstituteEvent(
      adminUserId,
      'ADMIN',
      adminEmail,
      action === 'approve' ? AUDIT_ACTIONS.APPROVE_INSTITUTE : AUDIT_ACTIONS.REJECT_INSTITUTE,
      instituteId,
      institute.name,
      {
        approved_by_admin: institute.approved_by_admin,
        status: institute.users?.status
      },
      {
        approved_by_admin: action === 'approve',
        status: userUpdate.status,
        reason,
        notes
      },
      req
    );

    // Send notification email
    try {
      await sendApprovalNotification(
        institute,
        {
          id: institute.users?.id,
          email: institute.users?.email,
          full_name: institute.user_profiles?.full_name
        },
        action === 'approve',
        reason,
        notes
      );
    } catch (emailError) {
      console.warn('Failed to send approval notification:', emailError);
    }

    // Get updated institute data
    const { data: updatedInstitute } = await supabaseAdmin
      .from('institutes')
      .select(`
        *,
        users:owner_user_id(id, email, status),
        user_profiles:owner_user_id(full_name),
        approval_admin:approved_by(id, email)
      `)
      .eq('id', instituteId)
      .single();

    res.json({
      success: true,
      message: `Institute ${action === 'approve' ? 'approved' : 'rejected'} successfully`,
      data: {
        id: updatedInstitute.id,
        name: updatedInstitute.name,
        code: updatedInstitute.code,
        status: action === 'approve' ? 'APPROVED' : 'REJECTED',
        approvedByAdmin: updatedInstitute.approved_by_admin,
        approvedAt: updatedInstitute.approved_at,
        approvedBy: updatedInstitute.approval_admin?.email,
        rejectedAt: updatedInstitute.rejected_at,
        rejectionReason: updatedInstitute.rejection_reason,
        approvalNotes: updatedInstitute.approval_notes,
        owner: {
          email: updatedInstitute.users?.email,
          status: updatedInstitute.users?.status
        },
        processedAt: now,
        processedBy: adminEmail
      }
    });

  } catch (error) {
    console.error('Institute approval/rejection error:', error);
    
    await req.logAudit({
      action: req.body?.action === 'approve' ? AUDIT_ACTIONS.APPROVE_INSTITUTE : AUDIT_ACTIONS.REJECT_INSTITUTE,
      targetType: AUDIT_TARGETS.INSTITUTE,
      targetId: req.params.id,
      success: false,
      errorMessage: error.message,
      metadata: {
        request_body: req.body
      }
    });

    res.status(500).json({ 
      error: 'Failed to process institute approval',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Bulk approval/rejection endpoint
router.post('/api/admin/institutes/bulk-approve-reject', async (req, res) => {
  try {
    // Validate request body
    const parsed = bulkApprovalSchema.safeParse(req.body || {});
    if (!parsed.success) {
      const validationError = formatValidationError(parsed.error);
      return res.status(400).json(validationError);
    }

    const { instituteIds, action, reason, notes } = parsed.data;

    if (!supabaseAdmin) {
      return res.status(501).json({ 
        error: 'Database not configured',
        code: 'SERVICE_UNAVAILABLE'
      });
    }

    // Get all institutes to be processed
    const { data: institutes, error: fetchError } = await supabaseAdmin
      .from('institutes')
      .select(`
        *,
        users:owner_user_id(id, email, status),
        user_profiles:owner_user_id(full_name)
      `)
      .in('id', instituteIds);

    if (fetchError) {
      throw new Error(`Failed to fetch institutes: ${fetchError.message}`);
    }

    if (!institutes || institutes.length === 0) {
      return res.status(404).json({ 
        error: 'No institutes found with provided IDs',
        code: 'NOT_FOUND'
      });
    }

    const now = new Date().toISOString();
    const adminUserId = req.user.sub;
    const adminEmail = req.user.email;

    const results = {
      processed: 0,
      skipped: 0,
      errors: [],
      details: []
    };

    // Process each institute
    for (const institute of institutes) {
      try {
        // Check if already processed
        if (action === 'approve' && institute.approved_by_admin) {
          results.skipped++;
          results.details.push({
            id: institute.id,
            name: institute.name,
            status: 'skipped',
            reason: 'Already approved'
          });
          continue;
        }

        if (action === 'reject' && institute.rejected_at) {
          results.skipped++;
          results.details.push({
            id: institute.id,
            name: institute.name,
            status: 'skipped',
            reason: 'Already rejected'
          });
          continue;
        }

        // Prepare update data
        let instituteUpdate = {};
        let userUpdate = {};

        if (action === 'approve') {
          instituteUpdate = {
            approved_by_admin: true,
            approved_at: now,
            approved_by: adminUserId,
            rejection_reason: null,
            rejected_at: null,
            approval_notes: notes || null
          };
          userUpdate = { status: 'ACTIVE' };
        } else {
          instituteUpdate = {
            approved_by_admin: false,
            rejected_at: now,
            rejected_by: adminUserId,
            rejection_reason: reason,
            approval_notes: notes || null,
            approved_at: null,
            approved_by: null
          };
          userUpdate = { status: 'INACTIVE' };
        }

        // Update institute
        const { error: instituteUpdateError } = await supabaseAdmin
          .from('institutes')
          .update(instituteUpdate)
          .eq('id', institute.id);

        if (instituteUpdateError) {
          throw new Error(`Failed to update institute: ${instituteUpdateError.message}`);
        }

        // Update user status
        const { error: userUpdateError } = await supabaseAdmin
          .from('users')
          .update(userUpdate)
          .eq('id', institute.owner_user_id);

        if (userUpdateError) {
          throw new Error(`Failed to update user status: ${userUpdateError.message}`);
        }

        // Send notification email
        try {
          await sendApprovalNotification(
            institute,
            {
              id: institute.users?.id,
              email: institute.users?.email,
              full_name: institute.user_profiles?.full_name
            },
            action === 'approve',
            reason,
            notes
          );
        } catch (emailError) {
          console.warn(`Failed to send notification for institute ${institute.id}:`, emailError);
        }

        results.processed++;
        results.details.push({
          id: institute.id,
          name: institute.name,
          status: 'processed',
          action: action
        });

      } catch (error) {
        results.errors.push({
          id: institute.id,
          name: institute.name,
          error: error.message
        });
      }
    }

    // Log bulk operation
    await logBulkOperation(
      adminUserId,
      'ADMIN',
      adminEmail,
      `bulk_${action}_institutes`,
      AUDIT_TARGETS.INSTITUTE,
      results.processed,
      {
        total_requested: instituteIds.length,
        processed: results.processed,
        skipped: results.skipped,
        errors: results.errors.length,
        reason,
        notes
      },
      req
    );

    res.json({
      success: true,
      message: `Bulk ${action} operation completed`,
      results: {
        totalRequested: instituteIds.length,
        processed: results.processed,
        skipped: results.skipped,
        errors: results.errors.length,
        details: results.details,
        errors: results.errors
      }
    });

  } catch (error) {
    console.error('Bulk approval/rejection error:', error);
    
    await req.logAudit({
      action: AUDIT_ACTIONS.BULK_OPERATION,
      targetType: AUDIT_TARGETS.INSTITUTE,
      success: false,
      errorMessage: error.message,
      metadata: {
        operation: `bulk_${req.body?.action}_institutes`,
        request_body: req.body
      }
    });

    res.status(500).json({ 
      error: 'Failed to process bulk operation',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get approval history for an institute
router.get('/api/admin/institutes/:id/approval-history', async (req, res) => {
  try {
    const instituteId = req.params.id;
    
    if (!supabaseAdmin) {
      return res.status(501).json({ 
        error: 'Database not configured',
        code: 'SERVICE_UNAVAILABLE'
      });
    }

    // Get approval history from audit logs
    const { data: auditLogs, error } = await supabaseAdmin
      .from('enhanced_audit_logs')
      .select('*')
      .eq('target_type', 'INSTITUTE')
      .eq('target_id', instituteId)
      .in('action', ['APPROVE_INSTITUTE', 'REJECT_INSTITUTE'])
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to fetch approval history: ${error.message}`);
    }

    const history = auditLogs?.map(log => ({
      id: log.id,
      action: log.action,
      actorEmail: log.actor_email,
      actorRole: log.actor_role,
      timestamp: log.created_at,
      reason: log.new_values?.reason,
      notes: log.new_values?.notes,
      success: log.success,
      metadata: log.metadata
    })) || [];

    res.json({
      success: true,
      data: history
    });

  } catch (error) {
    console.error('Approval history error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve approval history',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.get('/api/admin/users', async (req, res) => {
  const role = req.query.role;
  const status = req.query.status;
  let q = supabaseAdmin.from('users').select('*');
  if (role) q = q.eq('role', role);
  if (status) q = q.eq('status', status);
  const { data, error } = await q;
  if (error) return res.status(500).json({ error: error.message });
  res.json({ data });
});

router.patch('/api/admin/users/:id/status', async (req, res) => {
  const id = req.params.id;
  const status = req.body?.status;
  const { error } = await supabaseAdmin.from('users').update({ status }).eq('id', id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

// Get all students
router.get('/api/admin/students', async (req, res) => {
  try {
    if (!supabaseAdmin) {
      return res.status(501).json({ 
        error: 'Database not configured',
        code: 'SERVICE_UNAVAILABLE'
      });
    }

    // Get students with institute information
    const { data: students, error, count } = await supabaseAdmin
      .from('students')
      .select(`
        *,
        institute:institutes(id, name, code)
      `, { count: 'exact' })
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Database query failed: ${error.message}`);
    }

    // Format response data
    const formattedData = students?.map(student => ({
      id: student.id,
      fullName: student.full_name,
      email: student.email,
      studentIdentifier: student.student_identifier,
      status: student.status,
      createdAt: student.created_at,
      updatedAt: student.updated_at,
      institute: {
        id: student.institute?.id,
        name: student.institute?.name,
        code: student.institute?.code
      }
    })) || [];

    res.json({
      success: true,
      data: formattedData,
      pagination: {
        total: count || 0
      }
    });

  } catch (error) {
    console.error('Admin students query error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve students',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Firebase sync endpoints
router.post('/api/admin/sync/firebase', async (req, res) => {
  try {
    const { syncType = 'full' } = req.body;
    let results;

    // Check if Firebase Admin SDK is available
    if (!isFirebaseAdminAvailable()) {
      // Fallback to simple sync for institutions
      if (syncType === 'institutions' || syncType === 'simple') {
        if (!isSimpleSyncAvailable()) {
          return res.status(503).json({
            error: 'Sync not available',
            code: 'SYNC_UNAVAILABLE',
            message: 'Neither Firebase Admin SDK nor Supabase is properly configured'
          });
        }

        results = await createInstitutionsFromUsers();
        
        // Log the sync operation
        await req.logAudit({
          action: 'SIMPLE_SYNC',
          targetType: AUDIT_TARGETS.SYSTEM,
          metadata: {
            sync_type: 'simple_institutions',
            results: results
          }
        });

        return res.json({
          success: true,
          message: 'Simple institution sync completed successfully',
          data: results,
          note: 'Used simple sync due to Firebase Admin SDK limitations. For full sync, please configure Firebase Admin SDK permissions.'
        });
      }

      return res.status(503).json({
        error: 'Firebase Admin SDK not configured',
        code: 'FIREBASE_UNAVAILABLE',
        message: 'Please configure Firebase Admin credentials to enable full sync functionality. You can use simple sync for institutions only.',
        availableOptions: ['simple']
      });
    }

    // Full Firebase Admin SDK sync
    try {
      switch (syncType) {
        case 'users':
          results = await syncFirebaseUsersToSupabase();
          break;
        case 'institutions':
          results = await syncFirebaseInstitutionsToSupabase();
          break;
        case 'full':
        default:
          results = await fullFirebaseSync();
          break;
      }
    } catch (syncError) {
      // If Firebase Admin SDK fails due to permissions, fallback to simple sync
      if (syncError.message.includes('serviceusage.serviceUsageConsumer') || 
          syncError.message.includes('permission')) {
        
        console.warn('Firebase Admin SDK permission error, falling back to simple sync');
        
        results = await createInstitutionsFromUsers();
        
        // Log the fallback sync operation
        await req.logAudit({
          action: 'FALLBACK_SYNC',
          targetType: AUDIT_TARGETS.SYSTEM,
          metadata: {
            sync_type: 'simple_institutions_fallback',
            original_error: syncError.message,
            results: results
          }
        });

        return res.json({
          success: true,
          message: 'Fallback institution sync completed successfully',
          data: results,
          warning: 'Firebase Admin SDK permissions are limited. Used simple sync instead. Please check FIREBASE_PERMISSIONS_FIX.md for full sync setup.'
        });
      }
      
      throw syncError;
    }

    // Log the sync operation
    await req.logAudit({
      action: 'FIREBASE_SYNC',
      targetType: AUDIT_TARGETS.SYSTEM,
      metadata: {
        sync_type: syncType,
        results: results
      }
    });

    res.json({
      success: true,
      message: `Firebase ${syncType} sync completed successfully`,
      data: results
    });

  } catch (error) {
    console.error('Firebase sync error:', error);
    
    await req.logAudit({
      action: 'FIREBASE_SYNC',
      targetType: AUDIT_TARGETS.SYSTEM,
      success: false,
      errorMessage: error.message,
      metadata: {
        sync_type: req.body?.syncType || 'full'
      }
    });

    res.status(500).json({
      error: 'Firebase sync failed',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined,
      suggestion: 'Try using simple sync or check FIREBASE_PERMISSIONS_FIX.md for permission setup'
    });
  }
});

// Get Firebase sync status
router.get('/api/admin/sync/status', async (req, res) => {
  try {
    const firebaseAvailable = isFirebaseAdminAvailable();
    const simpleSyncAvailable = isSimpleSyncAvailable();
    
    // Get detailed sync statistics
    const simpleSyncStats = await getSimpleSyncStats();

    res.json({
      success: true,
      data: {
        firebaseAvailable,
        simpleSyncAvailable,
        supabase: {
          users: simpleSyncStats.totalUsers,
          instituteUsers: simpleSyncStats.instituteUsers,
          institutions: simpleSyncStats.institutions,
          missingInstitutions: simpleSyncStats.missingInstitutions
        },
        recommendations: {
          canUseFullSync: firebaseAvailable,
          canUseSimpleSync: simpleSyncAvailable && simpleSyncStats.missingInstitutions > 0,
          needsPermissionFix: !firebaseAvailable && simpleSyncStats.instituteUsers > 0
        },
        lastSync: null, // Could be stored in a sync_status table
        syncAvailable: firebaseAvailable || simpleSyncAvailable
      }
    });

  } catch (error) {
    console.error('Sync status error:', error);
    res.status(500).json({
      error: 'Failed to get sync status',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

export default router;


