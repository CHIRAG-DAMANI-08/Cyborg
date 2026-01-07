import { Router, Request, Response } from 'express';
import { subscriberRepository } from '../repositories/subscriberRepository';
import { articleRepository } from '../repositories/articleRepository';
import { deliveryLogRepository } from '../repositories/deliveryLogRepository';
import { triggerImmediateDigest } from '../services/digest';

const router = Router();

/**
 * GET /api/subscribers
 * Get all active subscribers
 */
router.get('/subscribers', async (_req: Request, res: Response) => {
  try {
    const subscribers = subscriberRepository.findAllActive();
    
    const response = subscribers.map((s) => ({
      id: s.id,
      email: s.email,
      delivery_hour: s.delivery_hour,
      delivery_minute: s.delivery_minute,
      timezone: s.timezone,
      subscribed_at: s.subscribed_at,
    }));

    return res.json(response);
  } catch (error: any) {
    console.error('[Admin] Error fetching subscribers:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/delivery-logs
 * Get delivery logs (newest first)
 */
router.get('/delivery-logs', async (_req: Request, res: Response) => {
  try {
    const logs = deliveryLogRepository.findAll();
    
    const response = logs.map((log) => ({
      id: log.id,
      subscriber_email: log.subscriber_email,
      status: log.status,
      delivery_time: log.delivery_time,
      articles_count: log.articles_count,
    }));

    return res.json(response);
  } catch (error: any) {
    console.error('[Admin] Error fetching delivery logs:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/preview-articles
 * Get the latest 20 cached articles
 */
router.get('/preview-articles', async (_req: Request, res: Response) => {
  try {
    const articles = articleRepository.findLatest(20);
    return res.json({ articles });
  } catch (error: any) {
    console.error('[Admin] Error fetching articles:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/trigger-digest
 * Trigger immediate digest for all subscribers
 */
router.post('/trigger-digest', async (_req: Request, res: Response) => {
  try {
    // Start the digest in the background
    triggerImmediateDigest().catch((err) => {
      console.error('[Admin] Digest trigger failed:', err);
    });

    // Return immediately
    return res.json({ ok: true });
  } catch (error: any) {
    console.error('[Admin] Error triggering digest:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
