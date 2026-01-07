import { subscriberRepository } from '../repositories/subscriberRepository';
import { articleRepository } from '../repositories/articleRepository';
import { deliveryLogRepository } from '../repositories/deliveryLogRepository';
import { refreshArticleCache, getSourceName } from './aggregation';
import { sendDigestEmail } from './sendGridClient';
import { generateSummary } from './summarizer';
import { Article, ArticleSource, Subscriber } from '../types';

// =============================================================================
// DIGEST SERVICE
// =============================================================================

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getTimeInTimezone(timezone: string): { hour: number; minute: number; dateString: string } {
  try {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: 'numeric',
      minute: 'numeric',
      hour12: false,
    });
    const dateFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });

    const parts = formatter.formatToParts(now);
    const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
    const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const dateString = dateFormatter.format(now);

    return { hour, minute, dateString };
  } catch (error) {
    const now = new Date();
    return {
      hour: now.getUTCHours(),
      minute: now.getUTCMinutes(),
      dateString: now.toISOString().split('T')[0],
    };
  }
}

function isSubscriberDue(subscriber: Subscriber): boolean {
  const windowMinutes = parseInt(process.env.DELIVERY_WINDOW_MINUTES || '30', 10);
  const { hour, minute, dateString } = getTimeInTimezone(subscriber.timezone);

  if (subscriber.last_delivery_date === dateString) {
    return false;
  }

  const currentMinutes = hour * 60 + minute;
  const deliveryMinutes = subscriber.delivery_hour * 60 + subscriber.delivery_minute;
  const diff = currentMinutes - deliveryMinutes;
  return diff >= 0 && diff <= windowMinutes;
}

async function ensureSummaries(articles: Article[]): Promise<Article[]> {
  const articlesWithSummaries: Article[] = [];
  
  for (const article of articles) {
    if (!article.summary || article.summary.trim() === '') {
      console.log(`[Digest] Generating summary for: "${article.title.substring(0, 40)}..."`);
      const summary = await generateSummary(article.title, getSourceName(article.source), article.url);
      articleRepository.updateSummary(article.id, summary);
      articlesWithSummaries.push({ ...article, summary });
      await delay(5000);
    } else {
      articlesWithSummaries.push(article);
    }
  }
  
  return articlesWithSummaries;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Build spam-friendly HTML email with proper structure
 */
function buildDigestHtml(articles: Record<ArticleSource, Article[]>, unsubscribeUrl: string): string {
  const sourceOrder: ArticleSource[] = ['hn', 'bleepingcomputer', 'darkreading'];
  
  let articlesHtml = '';
  let totalArticles = 0;

  for (const source of sourceOrder) {
    const sourceArticles = articles[source];
    if (sourceArticles.length === 0) continue;

    totalArticles += sourceArticles.length;
    const sourceName = getSourceName(source);

    articlesHtml += `
      <tr>
        <td style="padding: 0 0 24px 0;">
          <h2 style="font-family: 'Monaco', 'Menlo', 'Courier New', monospace; font-size: 13px; color: #22c55e; text-transform: uppercase; letter-spacing: 2px; margin: 0 0 16px 0; padding-bottom: 8px; border-bottom: 1px solid #27272a;">
            ${sourceName}
          </h2>
    `;

    for (const article of sourceArticles) {
      articlesHtml += `
          <div style="margin-bottom: 20px; padding-left: 16px; border-left: 2px solid #3f3f46;">
            <p style="color: #e4e4e7; font-size: 14px; line-height: 1.6; margin: 0 0 10px 0;">
              ${escapeHtml(article.summary)}
            </p>
            <p style="color: #71717a; font-size: 12px; margin: 0;">
              ${sourceName}: <a href="${escapeHtml(article.url)}" style="color: #22c55e; text-decoration: none;">${escapeHtml(article.title)}</a>
            </p>
          </div>
      `;
    }

    articlesHtml += `
        </td>
      </tr>
    `;
  }

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Table-based layout for better email client compatibility
  return `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>Cyborg - Your Daily Tech Digest</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #0a0a0a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale;">
  
  <!-- Preheader text (hidden but shows in inbox preview) -->
  <div style="display: none; max-height: 0px; overflow: hidden;">
    Your daily tech briefing: ${totalArticles} curated articles from top sources.
  </div>
  
  <!-- Main container -->
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #0a0a0a;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        
        <!-- Content wrapper -->
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width: 600px; width: 100%;">
          
          <!-- Header -->
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <h1 style="font-family: 'Monaco', 'Menlo', 'Courier New', monospace; color: #22c55e; font-size: 28px; font-weight: bold; margin: 0; letter-spacing: 4px;">
                CYBORG
              </h1>
              <p style="color: #71717a; font-size: 14px; margin: 8px 0 0 0;">
                ${today}
              </p>
            </td>
          </tr>
          
          <!-- Intro -->
          <tr>
            <td style="padding-bottom: 24px;">
              <p style="color: #a1a1aa; font-size: 15px; line-height: 1.6; margin: 0; text-align: center;">
                Here's your daily briefing with ${totalArticles} curated article${totalArticles === 1 ? '' : 's'} from across the tech world.
              </p>
            </td>
          </tr>
          
          <!-- Articles container -->
          <tr>
            <td style="background-color: #18181b; border: 1px solid #27272a; padding: 24px;">
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                ${articlesHtml}
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td align="center" style="padding-top: 32px;">
              <p style="color: #52525b; font-size: 12px; line-height: 1.6; margin: 0 0 16px 0;">
                You're receiving this email because you subscribed to Cyborg.<br>
                We send one digest per day at your preferred time.
              </p>
              <p style="margin: 0;">
                <a href="${unsubscribeUrl}" style="color: #71717a; font-size: 12px; text-decoration: underline;">
                  Unsubscribe from Cyborg
                </a>
              </p>
              <p style="color: #3f3f46; font-size: 11px; margin: 16px 0 0 0;">
                © ${new Date().getFullYear()} Cyborg News
              </p>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
  
</body>
</html>
  `.trim();
}

async function sendDigestToSubscriber(subscriber: Subscriber): Promise<boolean> {
  const articlesGrouped = articleRepository.findRecentGroupedBySource(24);
  
  const allArticles = [
    ...articlesGrouped.hn,
    ...articlesGrouped.bleepingcomputer,
    ...articlesGrouped.darkreading,
  ];
  
  if (allArticles.length === 0) {
    console.log(`[Digest] No articles to send to ${subscriber.email}`);
    return false;
  }

  console.log(`[Digest] Ensuring summaries for ${allArticles.length} articles...`);
  const articlesWithSummaries = await ensureSummaries(allArticles);
  
  const groupedWithSummaries: Record<ArticleSource, Article[]> = {
    hn: articlesWithSummaries.filter(a => a.source === 'hn'),
    bleepingcomputer: articlesWithSummaries.filter(a => a.source === 'bleepingcomputer'),
    darkreading: articlesWithSummaries.filter(a => a.source === 'darkreading'),
  };

  const unsubscribeUrl = `${FRONTEND_URL}/unsubscribe?token=${subscriber.unsubscribe_token}`;
  const totalArticles = articlesWithSummaries.length;
  const html = buildDigestHtml(groupedWithSummaries, unsubscribeUrl);
  const subject = `Cyborg Daily Digest – ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;

  const success = await sendDigestEmail(subscriber.email, subject, html, unsubscribeUrl);

  deliveryLogRepository.create({
    subscriber_email: subscriber.email,
    status: success ? 'success' : 'failed',
    delivery_time: new Date().toISOString(),
    articles_count: totalArticles,
    error_message: success ? null : 'Failed to send email',
  });

  if (success) {
    const { dateString } = getTimeInTimezone(subscriber.timezone);
    subscriberRepository.updateLastDeliveryDate(subscriber.id, dateString);
  }

  return success;
}

export async function runDigestJob(): Promise<void> {
  console.log('[Digest] Starting digest job...');
  await refreshArticleCache();

  const activeSubscribers = subscriberRepository.findAllActive();
  const dueSubscribers = activeSubscribers.filter(isSubscriberDue);

  console.log(`[Digest] ${dueSubscribers.length} subscriber(s) due for delivery`);

  for (const subscriber of dueSubscribers) {
    console.log(`[Digest] Sending digest to ${subscriber.email}...`);
    await sendDigestToSubscriber(subscriber);
  }

  console.log('[Digest] Digest job complete');
}

export async function triggerImmediateDigest(): Promise<void> {
  console.log('[Digest] Triggering immediate digest for all subscribers...');
  await refreshArticleCache();

  const activeSubscribers = subscriberRepository.findAllActive();
  console.log(`[Digest] Sending to ${activeSubscribers.length} subscriber(s)`);

  for (const subscriber of activeSubscribers) {
    console.log(`[Digest] Sending digest to ${subscriber.email}...`);
    await sendDigestToSubscriber(subscriber);
  }

  console.log('[Digest] Immediate digest complete');
}
