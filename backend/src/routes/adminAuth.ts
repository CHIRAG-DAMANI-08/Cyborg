import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import sgMail from '@sendgrid/mail';

const router = Router();

// In-memory store for admin tokens (in production, use Redis or similar)
const adminTokens: Map<string, { email: string; expiresAt: number }> = new Map();
const adminSessions: Map<string, { email: string; expiresAt: number }> = new Map();

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || '';
const TOKEN_EXPIRY = 10 * 60 * 1000; // 10 minutes
const SESSION_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

/**
 * POST /api/admin/request-access
 * Request admin access - sends magic link to admin email
 */
router.post('/request-access', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== 'string') {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if email matches admin email
    if (email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      // Don't reveal if email is wrong - just say "check your email"
      console.log(`[Admin] Access denied for: ${email}`);
      return res.json({ ok: true, message: 'If this email is authorized, you will receive a login link.' });
    }

    // Generate token
    const token = uuidv4();
    adminTokens.set(token, {
      email: email.toLowerCase(),
      expiresAt: Date.now() + TOKEN_EXPIRY,
    });

    // Send magic link email
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const magicLink = `${frontendUrl}/admin?token=${token}`;

    const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'noreply@cyborg.news';

    try {
      await sgMail.send({
        to: email,
        from: { email: fromEmail, name: 'Cyborg Admin' },
        subject: 'Cyborg Admin Login',
        html: `
          <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #22c55e;">Cyborg Admin Login</h2>
            <p>Click the button below to access the admin dashboard:</p>
            <a href="${magicLink}" style="display: inline-block; background: #22c55e; color: #000; padding: 12px 24px; text-decoration: none; font-weight: bold; margin: 16px 0;">
              Access Admin Dashboard
            </a>
            <p style="color: #666; font-size: 12px;">This link expires in 10 minutes.</p>
            <p style="color: #666; font-size: 12px;">If you didn't request this, ignore this email.</p>
          </div>
        `,
        text: `Cyborg Admin Login\n\nClick this link to access the admin dashboard:\n${magicLink}\n\nThis link expires in 10 minutes.`,
      });
      console.log(`[Admin] Magic link sent to: ${email}`);
    } catch (emailError) {
      console.error('[Admin] Failed to send magic link:', emailError);
      // In dev mode, log the link
      console.log(`[Admin] DEV MODE - Magic link: ${magicLink}`);
    }

    return res.json({ ok: true, message: 'If this email is authorized, you will receive a login link.' });
  } catch (error: any) {
    console.error('[Admin] Error in request-access:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/admin/verify-token
 * Verify magic link token and create session
 */
router.post('/verify-token', async (req: Request, res: Response) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Token is required' });
    }

    const tokenData = adminTokens.get(token);

    if (!tokenData) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    if (Date.now() > tokenData.expiresAt) {
      adminTokens.delete(token);
      return res.status(401).json({ error: 'Token has expired' });
    }

    // Token is valid - create session
    const sessionId = uuidv4();
    adminSessions.set(sessionId, {
      email: tokenData.email,
      expiresAt: Date.now() + SESSION_EXPIRY,
    });

    // Delete used token
    adminTokens.delete(token);

    console.log(`[Admin] Session created for: ${tokenData.email}`);

    return res.json({ ok: true, sessionId });
  } catch (error: any) {
    console.error('[Admin] Error in verify-token:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/admin/verify-session
 * Verify if a session is still valid
 */
router.post('/verify-session', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const session = adminSessions.get(sessionId);

    if (!session) {
      return res.status(401).json({ error: 'Invalid session' });
    }

    if (Date.now() > session.expiresAt) {
      adminSessions.delete(sessionId);
      return res.status(401).json({ error: 'Session expired' });
    }

    return res.json({ ok: true, email: session.email });
  } catch (error: any) {
    console.error('[Admin] Error in verify-session:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/admin/logout
 * Logout and destroy session
 */
router.post('/logout', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.body;

    if (sessionId) {
      adminSessions.delete(sessionId);
    }

    return res.json({ ok: true });
  } catch (error: any) {
    console.error('[Admin] Error in logout:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
