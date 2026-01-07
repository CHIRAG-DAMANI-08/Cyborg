import { Router, Request, Response } from 'express';
import { subscriberRepository } from '../repositories/subscriberRepository';
import { sendConfirmationEmail } from '../services/sendGridClient';
import { SubscribeRequest } from '../types';

const router = Router();

/**
 * POST /api/subscribe
 * Subscribe a new user or update existing subscription
 */
router.post('/', async (req: Request<{}, {}, SubscribeRequest>, res: Response) => {
  try {
    const { email, deliveryHour, deliveryMinute, timezone } = req.body;

    // Validate required fields
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Email is required' });
    }

    if (typeof deliveryHour !== 'number' || deliveryHour < 0 || deliveryHour > 23) {
      return res.status(400).json({ error: 'Delivery hour must be between 0 and 23' });
    }

    if (typeof deliveryMinute !== 'number' || deliveryMinute < 0 || deliveryMinute > 59) {
      return res.status(400).json({ error: 'Delivery minute must be between 0 and 59' });
    }

    if (!timezone || typeof timezone !== 'string') {
      return res.status(400).json({ error: 'Timezone is required' });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Check for existing subscriber
    const existing = subscriberRepository.findByEmail(email);

    if (existing) {
      if (existing.unsubscribed_at) {
        // Re-activate unsubscribed user
        subscriberRepository.reactivate(existing.id, {
          delivery_hour: deliveryHour,
          delivery_minute: deliveryMinute,
          timezone,
        });
        console.log(`[Subscribe] Re-activated subscriber: ${email}`);
      } else {
        // Update existing active subscriber
        subscriberRepository.update(existing.id, {
          delivery_hour: deliveryHour,
          delivery_minute: deliveryMinute,
          timezone,
        });
        console.log(`[Subscribe] Updated subscriber: ${email}`);
      }
    } else {
      // Create new subscriber
      subscriberRepository.create({
        email,
        delivery_hour: deliveryHour,
        delivery_minute: deliveryMinute,
        timezone,
      });
      console.log(`[Subscribe] New subscriber: ${email}`);

      // Send confirmation email (async, don't wait)
      sendConfirmationEmail(email).catch((err) => {
        console.error('[Subscribe] Failed to send confirmation:', err);
      });
    }

    return res.json({ ok: true });
  } catch (error: any) {
    console.error('[Subscribe] Error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
