import sgMail from '@sendgrid/mail';

// =============================================================================
// SENDGRID EMAIL CLIENT
// =============================================================================
// This module handles all email sending via SendGrid.
// Configured for better deliverability and spam prevention.
// =============================================================================

let isInitialized = false;

/**
 * Initialize the SendGrid client with API key from environment
 */
export function initSendGrid(): void {
  const apiKey = process.env.SENDGRID_API_KEY;
  
  if (!apiKey || apiKey === 'SG.xxxxxxxxxxxxxxxxxxxx') {
    console.warn('[SendGrid] API key not configured. Emails will be logged but not sent.');
    return;
  }

  sgMail.setApiKey(apiKey);
  isInitialized = true;
  console.log('[SendGrid] Client initialized successfully');
}

/**
 * Send a digest email to a subscriber with spam-prevention best practices
 */
export async function sendDigestEmail(
  to: string,
  subject: string,
  html: string,
  unsubscribeUrl: string
): Promise<boolean> {
  const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'noreply@cyborg.news';
  const fromName = 'Cyborg News';

  // Create plain text version from HTML (basic conversion)
  const textContent = html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!isInitialized) {
    console.log('[SendGrid] Mock send digest to:', to);
    console.log('[SendGrid] Subject:', subject);
    return true;
  }

  try {
    await sgMail.send({
      to,
      from: {
        email: fromEmail,
        name: fromName,
      },
      replyTo: {
        email: fromEmail,
        name: fromName,
      },
      subject,
      html,
      text: textContent,
      headers: {
        'List-Unsubscribe': `<${unsubscribeUrl}>`,
        'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
      },
      trackingSettings: {
        clickTracking: { enable: false },
        openTracking: { enable: false },
      },
      mailSettings: {
        bypassListManagement: { enable: false },
      },
    });
    console.log(`[SendGrid] Digest sent successfully to ${to}`);
    return true;
  } catch (error: any) {
    console.error(`[SendGrid] Failed to send digest to ${to}:`, error?.response?.body || error.message);
    return false;
  }
}

/**
 * Send a subscription confirmation email
 */
export async function sendConfirmationEmail(to: string): Promise<boolean> {
  const fromEmail = process.env.SENDGRID_FROM_EMAIL || 'noreply@cyborg.news';
  const fromName = 'Cyborg News';
  
  const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to Cyborg</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #0a0a0a; color: #fafafa; margin: 0; padding: 0; -webkit-font-smoothing: antialiased;">
      <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        
        <div style="text-align: center; margin-bottom: 32px;">
          <h1 style="font-family: 'Monaco', 'Menlo', monospace; color: #22c55e; font-size: 24px; margin: 0;">
            CYBORG
          </h1>
          <p style="color: #71717a; font-size: 14px; margin-top: 8px;">
            Your AI-Powered Tech News Digest
          </p>
        </div>

        <div style="background-color: #18181b; border: 1px solid #27272a; padding: 32px; margin-bottom: 24px;">
          <h2 style="color: #fafafa; font-size: 20px; margin: 0 0 16px 0;">
            You're Subscribed!
          </h2>
          <p style="color: #a1a1aa; font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
            Welcome to Cyborg. You'll receive your daily digest at your scheduled time with:
          </p>
          <ul style="color: #a1a1aa; font-size: 14px; line-height: 1.8; margin: 0; padding-left: 20px;">
            <li>Top stories from <strong style="color: #fafafa;">Hacker News</strong></li>
            <li>Security news from <strong style="color: #fafafa;">BleepingComputer</strong></li>
            <li>Cyber insights from <strong style="color: #fafafa;">Dark Reading</strong></li>
          </ul>
        </div>

        <p style="color: #22c55e; font-size: 14px; text-align: center; margin: 0;">
          Stay informed. Zero noise.
        </p>

        <div style="text-align: center; color: #52525b; font-size: 12px; margin-top: 32px; padding-top: 16px; border-top: 1px solid #27272a;">
          <p style="margin: 0;">
            © ${new Date().getFullYear()} Cyborg News. All rights reserved.
          </p>
        </div>

      </div>
    </body>
    </html>
  `;

  const textContent = `
Welcome to Cyborg - Your AI-Powered Tech News Digest!

You're now subscribed. You'll receive your daily digest at your scheduled time with:
- Top stories from Hacker News
- Security news from BleepingComputer  
- Cyber insights from Dark Reading

Stay informed. Zero noise.

© ${new Date().getFullYear()} Cyborg News
  `.trim();

  if (!isInitialized) {
    console.log('[SendGrid] Mock send confirmation to:', to);
    return true;
  }

  try {
    await sgMail.send({
      to,
      from: {
        email: fromEmail,
        name: fromName,
      },
      subject: "Welcome to Cyborg - You're subscribed!",
      html,
      text: textContent,
      trackingSettings: {
        clickTracking: { enable: false },
        openTracking: { enable: false },
      },
    });
    console.log(`[SendGrid] Confirmation sent to ${to}`);
    return true;
  } catch (error: any) {
    console.error(`[SendGrid] Failed to send confirmation to ${to}:`, error?.response?.body || error.message);
    return false;
  }
}
