import { v4 as uuidv4 } from 'uuid';
import { DeliveryLog } from '../types';

// =============================================================================
// IN-MEMORY DELIVERY LOG REPOSITORY
// =============================================================================
// Simple in-memory store for development.
// Replace with a real database for production.
// =============================================================================

const deliveryLogs: Map<string, DeliveryLog> = new Map();

export const deliveryLogRepository = {
  /**
   * Get all delivery logs, sorted by newest first
   */
  findAll(): DeliveryLog[] {
    return Array.from(deliveryLogs.values()).sort(
      (a, b) =>
        new Date(b.delivery_time).getTime() - new Date(a.delivery_time).getTime()
    );
  },

  /**
   * Get the latest N delivery logs
   */
  findLatest(limit: number = 10): DeliveryLog[] {
    return this.findAll().slice(0, limit);
  },

  /**
   * Create a new delivery log entry
   */
  create(data: Omit<DeliveryLog, 'id'>): DeliveryLog {
    const log: DeliveryLog = {
      id: uuidv4(),
      ...data,
    };
    deliveryLogs.set(log.id, log);
    return log;
  },

  /**
   * Get count of successful deliveries
   */
  countSuccessful(): number {
    return Array.from(deliveryLogs.values()).filter(
      (log) => log.status === 'success'
    ).length;
  },

  /**
   * Get count of failed deliveries
   */
  countFailed(): number {
    return Array.from(deliveryLogs.values()).filter(
      (log) => log.status === 'failed'
    ).length;
  },
};
