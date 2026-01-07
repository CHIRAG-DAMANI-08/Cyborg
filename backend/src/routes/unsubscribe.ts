import { Router, Request, Response } from 'express';
import { subscriberRepository } from '../repositories/subscriberRepository';

const router = Router();

/**
 * POST /api/unsubscribe?token=<string>
 * Unsubscribe a user by their unsubscribe token
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const token = req.query.token as string;

    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    const subscriber = subscriberRepository.findByToken(token);

    if (!subscriber) {
      return res.status(404).json({ error: 'Invalid or expired token' });
    }

    if (subscriber.unsubscribed_at) {
      // Already unsubscribed, but return success anyway
      return res.json({ ok: true });
    }

    subscriberRepository.unsubscribe(subscriber.id);
    console.log(`[Unsubscribe] Unsubscribed: ${subscriber.email}`);

    return res.json({ ok: true });
  } catch (error: any) {
    console.error('[Unsubscribe] Error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
