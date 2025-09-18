import { supabaseAdmin } from './supabase.js';

/**
 * Enhanced audit logging utility
 */

// Audit action types
export const AUDIT_ACTIONS = {
  // User actions
  LOGIN: 'LOGIN',
  LOGOUT: 'LOGOUT',
  PASSWORD_RESET: 'PASSWORD_RESET',
  PROFILE_UPDATE: 'UPDATE_USER',
  
  // Institute actions
  CREATE_INSTITUTE: 'CREATE_INSTITUTE',
  APPROVE_INSTITUTE: 'APPROVE_INSTITUTE',
  REJECT_INSTITUTE: 'REJECT_INSTITUTE',
  UPDATE_INSTITUTE: 'UPDATE_INSTITUTE',
  
  // Student actions
  CREATE_STUDENT: 'CREATE_STUDENT',
  UPDATE_STUDENT: 'UPDATE_STUDENT',
  DEACTIVATE_USER: 'DEACTIVATE_USER',
  CREDENTIAL_GENERATE: 'CREDENTIAL_GENERATE',
  
  // File actions
  FILE_UPLOAD: 'FILE_UPLOAD',
  FILE_DELETE: 'FILE_DELETE',
  FILE_ACCESS: 'FILE_ACCESS',
  
  // System actions
  BULK_OPERATION: 'BULK_OPERATION',
  VERIFICATION_REQUEST: 'VERIFICATION_REQUEST',
  SYSTEM_CONFIG: 'SYSTEM_CONFIG',
  FIREBASE_SYNC: 'SYSTEM_CONFIG',
  SIMPLE_SYNC: 'SYSTEM_CONFIG',
  FALLBACK_SYNC: 'SYSTEM_CONFIG'
};

// Audit target types
export const AUDIT_TARGETS = {
  USER: 'USER',
  INSTITUTE: 'INSTITUTE',
  STUDENT: 'STUDENT',
  FILE: 'FILE',
  VERIFICATION: 'VERIFICATION',
  SYSTEM: 'SYSTEM'
};

// Severity levels
export const SEVERITY_LEVELS = {
  INFO: 'info',
  WARNING: 'warning',
  ERROR: 'error',
  CRITICAL: 'critical'
};

/**
 * Log an audit event
 */
export async function logAuditEvent({
  actorUserId,
  actorRole,
  actorEmail,
  action,
  targetType,
  targetId = null,
  targetName = null,
  oldValues = null,
  newValues = null,
  metadata = {},
  ipAddress = null,
  userAgent = null,
  sessionId = null,
  requestId = null,
  severity = SEVERITY_LEVELS.INFO,
  success = true,
  errorMessage = null
}) {
  try {
    const auditData = {
      actor_user_id: actorUserId,
      actor_role: actorRole,
      actor_email: actorEmail,
      action,
      target_type: targetType,
      target_id: targetId,
      target_name: targetName,
      old_values: oldValues,
      new_values: newValues,
      metadata: {
        ...metadata,
        timestamp: new Date().toISOString()
      },
      ip_address: ipAddress,
      user_agent: userAgent,
      session_id: sessionId,
      request_id: requestId,
      severity,
      success,
      error_message: errorMessage
    };
    
    const { data, error } = await supabaseAdmin
      .from('enhanced_audit_logs')
      .insert(auditData)
      .select()
      .single();
    
    if (error) {
      console.error('Failed to log audit event:', error);
      return null;
    }
    
    return data;
  } catch (err) {
    console.error('Audit logging error:', err);
    return null;
  }
}

/**
 * Log user authentication events
 */
export async function logAuthEvent(userId, email, action, success = true, metadata = {}, request = null) {
  return logAuditEvent({
    actorUserId: userId,
    actorEmail: email,
    action,
    targetType: AUDIT_TARGETS.USER,
    targetId: userId,
    targetName: email,
    metadata: {
      ...metadata,
      auth_event: true
    },
    ipAddress: request?.ip,
    userAgent: request?.get('User-Agent'),
    sessionId: request?.sessionID,
    requestId: request?.id,
    success,
    errorMessage: success ? null : metadata.error
  });
}

/**
 * Log file operations
 */
export async function logFileEvent(userId, userRole, userEmail, action, fileId, fileName, metadata = {}, request = null) {
  return logAuditEvent({
    actorUserId: userId,
    actorRole: userRole,
    actorEmail: userEmail,
    action,
    targetType: AUDIT_TARGETS.FILE,
    targetId: fileId,
    targetName: fileName,
    metadata: {
      ...metadata,
      file_event: true
    },
    ipAddress: request?.ip,
    userAgent: request?.get('User-Agent'),
    sessionId: request?.sessionID,
    requestId: request?.id
  });
}

/**
 * Log institute operations
 */
export async function logInstituteEvent(userId, userRole, userEmail, action, instituteId, instituteName, oldValues = null, newValues = null, request = null) {
  return logAuditEvent({
    actorUserId: userId,
    actorRole: userRole,
    actorEmail: userEmail,
    action,
    targetType: AUDIT_TARGETS.INSTITUTE,
    targetId: instituteId,
    targetName: instituteName,
    oldValues,
    newValues,
    metadata: {
      institute_event: true
    },
    ipAddress: request?.ip,
    userAgent: request?.get('User-Agent'),
    sessionId: request?.sessionID,
    requestId: request?.id
  });
}

/**
 * Log student operations
 */
export async function logStudentEvent(userId, userRole, userEmail, action, studentId, studentName, metadata = {}, request = null) {
  return logAuditEvent({
    actorUserId: userId,
    actorRole: userRole,
    actorEmail: userEmail,
    action,
    targetType: AUDIT_TARGETS.STUDENT,
    targetId: studentId,
    targetName: studentName,
    metadata: {
      ...metadata,
      student_event: true
    },
    ipAddress: request?.ip,
    userAgent: request?.get('User-Agent'),
    sessionId: request?.sessionID,
    requestId: request?.id
  });
}

/**
 * Log bulk operations
 */
export async function logBulkOperation(userId, userRole, userEmail, operation, targetType, affectedCount, metadata = {}, request = null) {
  return logAuditEvent({
    actorUserId: userId,
    actorRole: userRole,
    actorEmail: userEmail,
    action: AUDIT_ACTIONS.BULK_OPERATION,
    targetType,
    metadata: {
      ...metadata,
      bulk_operation: operation,
      affected_count: affectedCount,
      bulk_event: true
    },
    ipAddress: request?.ip,
    userAgent: request?.get('User-Agent'),
    sessionId: request?.sessionID,
    requestId: request?.id
  });
}

/**
 * Log system configuration changes
 */
export async function logSystemConfigEvent(userId, userRole, userEmail, configKey, oldValue, newValue, request = null) {
  return logAuditEvent({
    actorUserId: userId,
    actorRole: userRole,
    actorEmail: userEmail,
    action: AUDIT_ACTIONS.SYSTEM_CONFIG,
    targetType: AUDIT_TARGETS.SYSTEM,
    targetName: configKey,
    oldValues: { [configKey]: oldValue },
    newValues: { [configKey]: newValue },
    metadata: {
      config_key: configKey,
      system_event: true
    },
    ipAddress: request?.ip,
    userAgent: request?.get('User-Agent'),
    sessionId: request?.sessionID,
    requestId: request?.id,
    severity: SEVERITY_LEVELS.WARNING
  });
}

/**
 * Get audit logs with filtering
 */
export async function getAuditLogs(filters = {}, pagination = {}) {
  try {
    let query = supabaseAdmin
      .from('enhanced_audit_logs')
      .select('*')
      .order('created_at', { ascending: false });
    
    // Apply filters
    if (filters.actorUserId) {
      query = query.eq('actor_user_id', filters.actorUserId);
    }
    
    if (filters.action) {
      query = query.eq('action', filters.action);
    }
    
    if (filters.targetType) {
      query = query.eq('target_type', filters.targetType);
    }
    
    if (filters.targetId) {
      query = query.eq('target_id', filters.targetId);
    }
    
    if (filters.severity) {
      query = query.eq('severity', filters.severity);
    }
    
    if (filters.success !== undefined) {
      query = query.eq('success', filters.success);
    }
    
    if (filters.dateFrom) {
      query = query.gte('created_at', filters.dateFrom);
    }
    
    if (filters.dateTo) {
      query = query.lte('created_at', filters.dateTo);
    }
    
    if (filters.ipAddress) {
      query = query.eq('ip_address', filters.ipAddress);
    }
    
    if (filters.sessionId) {
      query = query.eq('session_id', filters.sessionId);
    }
    
    // Apply pagination
    const page = pagination.page || 1;
    const limit = pagination.limit || 50;
    const offset = (page - 1) * limit;
    
    query = query.range(offset, offset + limit - 1);
    
    const { data, error, count } = await query;
    
    if (error) {
      throw new Error(`Audit log retrieval failed: ${error.message}`);
    }
    
    return {
      data: data || [],
      pagination: {
        page,
        limit,
        total: count,
        totalPages: Math.ceil((count || 0) / limit)
      }
    };
  } catch (err) {
    throw new Error(`Audit log error: ${err.message}`);
  }
}

/**
 * Get audit statistics
 */
export async function getAuditStats(timeframe = '24h') {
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
      .from('enhanced_audit_logs')
      .select('action, target_type, severity, success')
      .gte('created_at', dateFilter.toISOString());
    
    if (error) {
      throw new Error(`Audit stats retrieval failed: ${error.message}`);
    }
    
    const stats = {
      total: data.length,
      successful: data.filter(log => log.success).length,
      failed: data.filter(log => !log.success).length,
      byAction: {},
      byTargetType: {},
      bySeverity: {},
      timeframe
    };
    
    // Count by action
    data.forEach(log => {
      stats.byAction[log.action] = (stats.byAction[log.action] || 0) + 1;
      stats.byTargetType[log.target_type] = (stats.byTargetType[log.target_type] || 0) + 1;
      stats.bySeverity[log.severity] = (stats.bySeverity[log.severity] || 0) + 1;
    });
    
    return stats;
  } catch (err) {
    throw new Error(`Audit stats error: ${err.message}`);
  }
}

/**
 * Clean up old audit logs based on retention policy
 */
export async function cleanupAuditLogs(retentionDays = 365) {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
    
    const { data, error } = await supabaseAdmin
      .from('enhanced_audit_logs')
      .delete()
      .lt('created_at', cutoffDate.toISOString())
      .select('id');
    
    if (error) {
      throw new Error(`Audit cleanup failed: ${error.message}`);
    }
    
    const deletedCount = data?.length || 0;
    
    // Log the cleanup operation
    await logAuditEvent({
      action: AUDIT_ACTIONS.SYSTEM_CONFIG,
      targetType: AUDIT_TARGETS.SYSTEM,
      targetName: 'audit_log_cleanup',
      metadata: {
        retention_days: retentionDays,
        deleted_count: deletedCount,
        cutoff_date: cutoffDate.toISOString(),
        cleanup_event: true
      },
      severity: SEVERITY_LEVELS.INFO
    });
    
    return { deletedCount };
  } catch (err) {
    throw new Error(`Audit cleanup error: ${err.message}`);
  }
}

/**
 * Middleware to add request tracking
 */
export function auditMiddleware(req, res, next) {
  // Generate request ID for correlation
  req.id = req.id || `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  // Add audit logging helper to request
  req.logAudit = (eventData) => {
    return logAuditEvent({
      ...eventData,
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      sessionId: req.sessionID,
      requestId: req.id
    });
  };
  
  next();
}