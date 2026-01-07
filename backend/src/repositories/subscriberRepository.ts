import { v4 as uuidv4 } from 'uuid';
import { Subscriber } from '../types';

// =============================================================================
// IN-MEMORY SUBSCRIBER REPOSITORY
// =============================================================================
// This is a simple in-memory store for development.
// Replace with Prisma/TypeORM/Drizzle for production with Postgres/MongoDB.
// =============================================================================

const subscribers: Map<string, Subscriber> = new Map();

export const subscriberRepository = {
  /**
   * Find a subscriber by email
   */
  findByEmail(email: string): Subscriber | undefined {
    return Array.from(subscribers.values()).find(
      (s) => s.email.toLowerCase() === email.toLowerCase()
    );
  },

  /**
   * Find a subscriber by unsubscribe token
   */
  findByToken(token: string): Subscriber | undefined {
    return Array.from(subscribers.values()).find(
      (s) => s.unsubscribe_token === token
    );
  },

  /**
   * Get all active (not unsubscribed) subscribers
   */
  findAllActive(): Subscriber[] {
    return Array.from(subscribers.values()).filter(
      (s) => s.unsubscribed_at === null
    );
  },

  /**
   * Create a new subscriber
   */
  create(data: {
    email: string;
    delivery_hour: number;
    delivery_minute: number;
    timezone: string;
  }): Subscriber {
    const subscriber: Subscriber = {
      id: uuidv4(),
      email: data.email,
      delivery_hour: data.delivery_hour,
      delivery_minute: data.delivery_minute,
      timezone: data.timezone,
      subscribed_at: new Date().toISOString(),
      unsubscribed_at: null,
      unsubscribe_token: uuidv4(),
      last_delivery_date: null,
    };
    subscribers.set(subscriber.id, subscriber);
    return subscriber;
  },

  /**
   * Update an existing subscriber
   */
  update(
    id: string,
    data: Partial<Omit<Subscriber, 'id' | 'email' | 'unsubscribe_token'>>
  ): Subscriber | undefined {
    const existing = subscribers.get(id);
    if (!existing) return undefined;

    const updated: Subscriber = { ...existing, ...data };
    subscribers.set(id, updated);
    return updated;
  },

  /**
   * Mark subscriber as unsubscribed
   */
  unsubscribe(id: string): Subscriber | undefined {
    const existing = subscribers.get(id);
    if (!existing) return undefined;

    const updated: Subscriber = {
      ...existing,
      unsubscribed_at: new Date().toISOString(),
    };
    subscribers.set(id, updated);
    return updated;
  },

  /**
   * Re-activate a previously unsubscribed subscriber
   */
  reactivate(
    id: string,
    data: {
      delivery_hour: number;
      delivery_minute: number;
      timezone: string;
    }
  ): Subscriber | undefined {
    const existing = subscribers.get(id);
    if (!existing) return undefined;

    const updated: Subscriber = {
      ...existing,
      delivery_hour: data.delivery_hour,
      delivery_minute: data.delivery_minute,
      timezone: data.timezone,
      unsubscribed_at: null,
      subscribed_at: new Date().toISOString(),
    };
    subscribers.set(id, updated);
    return updated;
  },

  /**
   * Update the last delivery date for a subscriber
   */
  updateLastDeliveryDate(id: string, date: string): void {
    const existing = subscribers.get(id);
    if (existing) {
      existing.last_delivery_date = date;
      subscribers.set(id, existing);
    }
  },
};
