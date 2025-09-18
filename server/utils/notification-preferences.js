import { supabaseAdmin } from './supabase.js';
import { logAuditEvent, AUDIT_ACTIONS, AUDIT_TARGETS } from './audit.js';

/**
 * Notification preferences management utility
 */

// Default notification preferences
export const DEFAULT_PREFERENCES = {
  email: true,
  sms: false,
  push: true,
  marketing: false,
  security: true,
  updates: true,
  registration_confirmation: true,
  approval_status: true,
  credential_generated: true,
  password_reset: true,
  security_alerts: true,
  system_maintenance: false
};

/**
 * Get user notification preferences
 */
export async function getUserNotificationPreferences(userId) {
  try {
    const { data: profile, error } = await supabaseAdmin
      .from('user_profiles')
      .select('preferences')
      .eq('user_id', userId)
      .single();

    if (error && error.code !== 'PGRST116') { // Not found error
      throw new Error(`Failed to get user preferences: ${error.message}`);
    }

    const preferences = profile?.preferences?.notifications || {};
    
    // Merge with defaults
    return {
      ...DEFAULT_PREFERENCES,
      ...preferences
    };
  } catch (error) {
    console.error('Error getting notification preferences:', error);
    return DEFAULT_PREFERENCES;
  }
}

/**
 * Update user notification preferences
 */
export async function updateUserNotificationPreferences(userId, preferences, actorUserId = null, actorEmail = null) {
  try {
    // Get current profile
    const { data: currentProfile, error: fetchError } = await supabaseAdmin
      .from('user_profiles')
      .select('preferences')
      .eq('user_id', userId)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      throw new Error(`Failed to fetch current preferences: ${fetchError.message}`);
    }

    const currentPreferences = currentProfile?.preferences || {};
    const oldNotificationPrefs = currentPreferences.notifications || {};
    
    // Merge new preferences
    const updatedPreferences = {
      ...currentPreferences,
      notifications: {
        ...oldNotificationPrefs,
        ...preferences
      }
    };

    // Update or insert profile
    const { error: updateError } = await supabaseAdmin
      .from('user_profiles')
      .upsert({
        user_id: userId,
        preferences: updatedPreferences,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'user_id'
      });

    if (updateError) {
      throw new Error(`Failed to update preferences: ${updateError.message}`);
    }

    // Log the preference update
    await logAuditEvent({
      actorUserId: actorUserId || userId,
      actorEmail,
      action: 'UPDATE_NOTIFICATION_PREFERENCES',
      targetType: AUDIT_TARGETS.USER,
      targetId: userId,
      oldValues: { notifications: oldNotificationPrefs },
      newValues: { notifications: updatedPreferences.notifications },
      metadata: {
        preference_update: true,
        changed_fields: Object.keys(preferences)
      }
    });

    return updatedPreferences.notifications;
  } catch (error) {
    console.error('Error updating notification preferences:', error);
    throw error;
  }
}

/**
 * Check if user should receive notification type
 */
export async function shouldReceiveNotification(userId, notificationType) {
  try {
    const preferences = await getUserNotificationPreferences(userId);
    
    // Map notification types to preference keys
    const typeMapping = {
      'registration_confirmation': 'registration_confirmation',
      'admin_new_registration': 'security', // Admin notifications use security preference
      'approval_approved': 'approval_status',
      'approval_rejected': 'approval_status',
      'credential_generated': 'credential_generated',
      'password_reset': 'password_reset',
      'security_alert': 'security_alerts',
      'system_maintenance': 'system_maintenance'
    };

    const preferenceKey = typeMapping[notificationType];
    
    // Default to email preference if specific type not mapped
    const shouldReceive = preferenceKey 
      ? preferences[preferenceKey] 
      : preferences.email;

    return shouldReceive !== false; // Default to true if undefined
  } catch (error) {
    console.error('Error checking notification preference:', error);
    // Default to allowing notification on error
    return true;
  }
}

/**
 * Get system-wide notification settings
 */
export async function getSystemNotificationSettings() {
  try {
    const { data: configs, error } = await supabaseAdmin
      .from('system_config')
      .select('config_key, config_value')
      .in('config_key', [
        'admin_notification_emails',
        'notification_retry_delay_minutes',
        'notification_max_attempts',
        'notification_rate_limit_per_hour',
        'notification_enabled'
      ]);

    if (error) {
      throw new Error(`Failed to get system notification settings: ${error.message}`);
    }

    const settings = {};
    configs?.forEach(config => {
      try {
        settings[config.config_key] = JSON.parse(config.config_value);
      } catch {
        settings[config.config_key] = config.config_value;
      }
    });

    return {
      adminEmails: settings.admin_notification_emails || ['admin@satyapatra.com'],
      retryDelayMinutes: settings.notification_retry_delay_minutes || 15,
      maxAttempts: settings.notification_max_attempts || 3,
      rateLimitPerHour: settings.notification_rate_limit_per_hour || 100,
      enabled: settings.notification_enabled !== false
    };
  } catch (error) {
    console.error('Error getting system notification settings:', error);
    // Return defaults on error
    return {
      adminEmails: ['admin@satyapatra.com'],
      retryDelayMinutes: 15,
      maxAttempts: 3,
      rateLimitPerHour: 100,
      enabled: true
    };
  }
}

/**
 * Update system notification settings
 */
export async function updateSystemNotificationSettings(settings, actorUserId, actorEmail) {
  try {
    const updates = [];
    
    if (settings.adminEmails !== undefined) {
      updates.push({
        config_key: 'admin_notification_emails',
        config_value: JSON.stringify(settings.adminEmails),
        updated_by: actorUserId
      });
    }
    
    if (settings.retryDelayMinutes !== undefined) {
      updates.push({
        config_key: 'notification_retry_delay_minutes',
        config_value: JSON.stringify(settings.retryDelayMinutes),
        updated_by: actorUserId
      });
    }
    
    if (settings.maxAttempts !== undefined) {
      updates.push({
        config_key: 'notification_max_attempts',
        config_value: JSON.stringify(settings.maxAttempts),
        updated_by: actorUserId
      });
    }
    
    if (settings.rateLimitPerHour !== undefined) {
      updates.push({
        config_key: 'notification_rate_limit_per_hour',
        config_value: JSON.stringify(settings.rateLimitPerHour),
        updated_by: actorUserId
      });
    }
    
    if (settings.enabled !== undefined) {
      updates.push({
        config_key: 'notification_enabled',
        config_value: JSON.stringify(settings.enabled),
        updated_by: actorUserId
      });
    }

    if (updates.length === 0) {
      return await getSystemNotificationSettings();
    }

    // Upsert all settings
    const { error } = await supabaseAdmin
      .from('system_config')
      .upsert(updates, {
        onConflict: 'config_key'
      });

    if (error) {
      throw new Error(`Failed to update system notification settings: ${error.message}`);
    }

    // Log the settings update
    await logAuditEvent({
      actorUserId,
      actorEmail,
      action: AUDIT_ACTIONS.SYSTEM_CONFIG,
      targetType: AUDIT_TARGETS.SYSTEM,
      targetName: 'notification_settings',
      newValues: settings,
      metadata: {
        settings_update: true,
        updated_keys: Object.keys(settings)
      }
    });

    return await getSystemNotificationSettings();
  } catch (error) {
    console.error('Error updating system notification settings:', error);
    throw error;
  }
}

/**
 * Get notification delivery statistics for a user
 */
export async function getUserNotificationStats(userId, timeframe = '30d') {
  try {
    let dateFilter;
    const now = new Date();
    
    switch (timeframe) {
      case '7d':
        dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        dateFilter = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    const { data, error } = await supabaseAdmin
      .from('notification_queue')
      .select('status, notification_type, created_at, sent_at')
      .eq('recipient_user_id', userId)
      .gte('created_at', dateFilter.toISOString());

    if (error) {
      throw new Error(`Failed to get user notification stats: ${error.message}`);
    }

    const stats = {
      total: data.length,
      sent: data.filter(n => n.status === 'sent').length,
      pending: data.filter(n => n.status === 'pending').length,
      failed: data.filter(n => n.status === 'failed').length,
      byType: {},
      timeframe
    };

    // Count by type
    data.forEach(notification => {
      stats.byType[notification.notification_type] = (stats.byType[notification.notification_type] || 0) + 1;
    });

    return stats;
  } catch (error) {
    console.error('Error getting user notification stats:', error);
    throw error;
  }
}

/**
 * Unsubscribe user from all marketing notifications
 */
export async function unsubscribeFromMarketing(userId, email) {
  try {
    const currentPrefs = await getUserNotificationPreferences(userId);
    
    const updatedPrefs = {
      ...currentPrefs,
      marketing: false,
      updates: false // Also disable general updates
    };

    await updateUserNotificationPreferences(userId, updatedPrefs);

    // Log unsubscribe action
    await logAuditEvent({
      actorUserId: userId,
      actorEmail: email,
      action: 'UNSUBSCRIBE_MARKETING',
      targetType: AUDIT_TARGETS.USER,
      targetId: userId,
      metadata: {
        unsubscribe_action: true,
        email
      }
    });

    return true;
  } catch (error) {
    console.error('Error unsubscribing from marketing:', error);
    throw error;
  }
}