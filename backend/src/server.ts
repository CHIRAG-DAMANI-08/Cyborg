import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import cron from 'node-cron';

import subscribeRoutes from './routes/subscribe';
import unsubscribeRoutes from './routes/unsubscribe';
import adminRoutes from './routes/admin';
import adminAuthRoutes from './routes/adminAuth';

import { initSendGrid } from './services/sendGridClient';
import { initSummarizer } from './services/summarizer';
import { runDigestJob } from './services/digest';

// =============================================================================
// SERVER CONFIGURATION
// =============================================================================

const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// Digest schedule configuration (default: 6 AM IST)
const DIGEST_HOUR = parseInt(process.env.DIGEST_HOUR || '6', 10);
const DIGEST_MINUTE = parseInt(process.env.DIGEST_MINUTE || '0', 10);
const DIGEST_TIMEZONE = process.env.DIGEST_TIMEZONE || 'Asia/Kolkata';

const app = express();

// Middleware
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true,
}));
app.use(express.json());

// Request logging
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// =============================================================================
// API ROUTES
// =============================================================================

app.use('/api/subscribe', subscribeRoutes);
app.use('/api/unsubscribe', unsubscribeRoutes);
app.use('/api/admin', adminAuthRoutes);
app.use('/api', adminRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Server] Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// =============================================================================
// INITIALIZATION
// =============================================================================

async function startServer() {
  // Initialize services
  initSendGrid();
  initSummarizer();

  // Schedule daily digest at configured time
  // Cron format: minute hour * * * (runs once per day)
  const cronExpression = `${DIGEST_MINUTE} ${DIGEST_HOUR} * * *`;
  
  cron.schedule(cronExpression, async () => {
    console.log('[Scheduler] Running daily digest job...');
    try {
      await runDigestJob();
    } catch (error) {
      console.error('[Scheduler] Digest job failed:', error);
    }
  }, {
    timezone: DIGEST_TIMEZONE
  });

  console.log(`[Scheduler] Daily digest scheduled for ${String(DIGEST_HOUR).padStart(2, '0')}:${String(DIGEST_MINUTE).padStart(2, '0')} ${DIGEST_TIMEZONE}`);

  // Start the server
  app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                         CYBORG - BACKEND                       ║
╠═══════════════════════════════════════════════════════════════╣
║  Server running on: http://localhost:${PORT}                      ║
║  Frontend URL:      ${FRONTEND_URL}                   ║
║  Daily digest at:   ${String(DIGEST_HOUR).padStart(2, '0')}:${String(DIGEST_MINUTE).padStart(2, '0')} ${DIGEST_TIMEZONE}                    ║
╚═══════════════════════════════════════════════════════════════╝
    `);
  });
}

startServer().catch((error) => {
  console.error('[Server] Failed to start:', error);
  process.exit(1);
});
