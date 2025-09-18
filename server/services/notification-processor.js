import { processNotificationQueue, getNotificationStats } from '../utils/notifications.js';
import { logAuditEvent, AUDIT_ACTIONS, AUDIT_TARGETS, SEVERITY_LEVELS } from '../utils/audit.js';

/**
 * Notification processing service for background job execution
 */

class NotificationProcessor {
  constructor(options = {}) {
    this.isRunning = false;
    this.intervalId = null;
    this.processingInterval = options.processingInterval || 30000; // 30 seconds
    this.batchSize = options.batchSize || 10;
    this.maxRetries = options.maxRetries || 3;
    this.retryDelay = options.retryDelay || 60000; // 1 minute
  }

  /**
   * Start the notification processor
   */
  async start() {
    if (this.isRunning) {
      console.log('[NotificationProcessor] Already running');
      return;
    }

    console.log('[NotificationProcessor] Starting notification processor...');
    this.isRunning = true;

    // Log processor start
    await logAuditEvent({
      action: AUDIT_ACTIONS.SYSTEM_CONFIG,
      targetType: AUDIT_TARGETS.SYSTEM,
      targetName: 'notification_processor',
      metadata: {
        action: 'start',
        processing_interval: this.processingInterval,
        batch_size: this.batchSize
      },
      severity: SEVERITY_LEVELS.INFO
    });

    // Start processing loop
    this.intervalId = setInterval(async () => {
      await this.processQueue();
    }, this.processingInterval);

    // Process immediately on start
    await this.processQueue();

    console.log(`[NotificationProcessor] Started with ${this.processingInterval}ms interval`);
  }

  /**
   * Stop the notification processor
   */
  async stop() {
    if (!this.isRunning) {
      console.log('[NotificationProcessor] Not running');
      return;
    }

    console.log('[NotificationProcessor] Stopping notification processor...');
    this.isRunning = false;

    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    // Log processor stop
    await logAuditEvent({
      action: AUDIT_ACTIONS.SYSTEM_CONFIG,
      targetType: AUDIT_TARGETS.SYSTEM,
      targetName: 'notification_processor',
      metadata: {
        action: 'stop'
      },
      severity: SEVERITY_LEVELS.INFO
    });

    console.log('[NotificationProcessor] Stopped');
  }

  /**
   * Process the notification queue
   */
  async processQueue() {
    if (!this.isRunning) {
      return;
    }

    try {
      const startTime = Date.now();
      const results = await processNotificationQueue(this.batchSize);
      const processingTime = Date.now() - startTime;

      if (results.processed > 0 || results.errors.length > 0) {
        console.log(`[NotificationProcessor] Processed ${results.processed} notifications, ${results.errors.length} errors in ${processingTime}ms`);
        
        // Log processing results
        await logAuditEvent({
          action: 'PROCESS_NOTIFICATIONS',
          targetType: AUDIT_TARGETS.SYSTEM,
          targetName: 'notification_queue',
          metadata: {
            processed: results.processed,
            errors: results.errors.length,
            processing_time_ms: processingTime,
            batch_size: this.batchSize
          },
          severity: results.errors.length > 0 ? SEVERITY_LEVELS.WARNING : SEVERITY_LEVELS.INFO,
          success: results.errors.length === 0
        });
      }

      // Handle errors
      if (results.errors.length > 0) {
        console.warn('[NotificationProcessor] Processing errors:', results.errors);
      }

    } catch (error) {
      console.error('[NotificationProcessor] Queue processing failed:', error);
      
      // Log processing error
      await logAuditEvent({
        action: 'PROCESS_NOTIFICATIONS',
        targetType: AUDIT_TARGETS.SYSTEM,
        targetName: 'notification_queue',
        metadata: {
          error: error.message,
          stack: error.stack
        },
        severity: SEVERITY_LEVELS.ERROR,
        success: false,
        errorMessage: error.message
      });
    }
  }

  /**
   * Get processor status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      processingInterval: this.processingInterval,
      batchSize: this.batchSize,
      maxRetries: this.maxRetries,
      retryDelay: this.retryDelay
    };
  }

  /**
   * Get notification statistics
   */
  async getStats(timeframe = '24h') {
    try {
      return await getNotificationStats(timeframe);
    } catch (error) {
      console.error('[NotificationProcessor] Failed to get stats:', error);
      throw error;
    }
  }

  /**
   * Process notifications immediately (manual trigger)
   */
  async processNow() {
    console.log('[NotificationProcessor] Manual processing triggered');
    return await this.processQueue();
  }
}

// Create singleton instance
const notificationProcessor = new NotificationProcessor({
  processingInterval: parseInt(process.env.NOTIFICATION_PROCESSING_INTERVAL) || 30000,
  batchSize: parseInt(process.env.NOTIFICATION_BATCH_SIZE) || 10
});

// Auto-start if enabled
if (process.env.AUTO_START_NOTIFICATION_PROCESSOR !== 'false') {
  // Start after a short delay to allow server initialization
  setTimeout(() => {
    notificationProcessor.start().catch(error => {
      console.error('[NotificationProcessor] Failed to auto-start:', error);
    });
  }, 5000);
}

// Graceful shutdown handling
process.on('SIGTERM', async () => {
  console.log('[NotificationProcessor] Received SIGTERM, shutting down gracefully...');
  await notificationProcessor.stop();
});

process.on('SIGINT', async () => {
  console.log('[NotificationProcessor] Received SIGINT, shutting down gracefully...');
  await notificationProcessor.stop();
});

export default notificationProcessor;
export { NotificationProcessor };