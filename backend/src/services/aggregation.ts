import Parser from 'rss-parser';
import { articleRepository } from '../repositories/articleRepository';
import { ArticleSource, RawFeedItem } from '../types';

// =============================================================================
// RSS FEED AGGREGATION SERVICE
// =============================================================================
// Fetches articles from multiple RSS feeds, deduplicates them,
// and stores them in the repository. Summaries are generated lazily
// only when the digest is being sent (to avoid API rate limits).
// =============================================================================

const parser = new Parser<{}, RawFeedItem>({
  timeout: 10000,
  headers: {
    'User-Agent': 'DailyTechDigest/1.0',
  },
});

// Feed URLs
const FEEDS: Record<ArticleSource, { url: string; name: string }> = {
  hn: {
    url: 'https://hnrss.org/frontpage',
    name: 'Hacker News',
  },
  bleepingcomputer: {
    url: 'https://www.bleepingcomputer.com/feed/',
    name: 'BleepingComputer',
  },
  darkreading: {
    url: 'https://www.darkreading.com/rss.xml',
    name: 'Dark Reading',
  },
};

/**
 * Fetch and parse a single RSS feed
 */
async function fetchFeed(
  source: ArticleSource
): Promise<{ title: string; url: string; publishedAt: string }[]> {
  const feed = FEEDS[source];
  const articlesPerSource = parseInt(process.env.ARTICLES_PER_SOURCE || '1', 10);

  try {
    console.log(`[Aggregation] Fetching ${feed.name} feed...`);
    const result = await parser.parseURL(feed.url);
    
    const items = (result.items || [])
      .slice(0, articlesPerSource)
      .map((item) => ({
        title: item.title || 'Untitled',
        url: item.link || '',
        publishedAt: item.isoDate || item.pubDate || new Date().toISOString(),
      }))
      .filter((item) => item.url); // Filter out items without URLs

    console.log(`[Aggregation] Fetched ${items.length} article(s) from ${feed.name}`);
    return items;
  } catch (error: any) {
    console.error(`[Aggregation] Error fetching ${feed.name}:`, error.message);
    return [];
  }
}

/**
 * Process a single article: check for duplicates and store (NO summarization here)
 */
async function processArticle(
  source: ArticleSource,
  title: string,
  url: string,
  publishedAt: string
): Promise<void> {
  // Check for duplicates
  if (articleRepository.exists(url, title)) {
    return;
  }

  // Store the article WITHOUT summary - summary will be generated lazily at digest time
  articleRepository.create({
    source,
    title,
    url,
    summary: '', // Empty - will be filled later
    published_at: publishedAt,
    fetched_at: new Date().toISOString(),
  });

  console.log(`[Aggregation] Added article: "${title.substring(0, 50)}..."`);
}

/**
 * Refresh all feeds and update article cache (NO AI calls here)
 */
export async function refreshArticleCache(): Promise<void> {
  console.log('[Aggregation] Starting feed refresh...');
  
  const sources: ArticleSource[] = ['hn', 'bleepingcomputer', 'darkreading'];
  
  for (const source of sources) {
    const items = await fetchFeed(source);
    
    for (const item of items) {
      await processArticle(source, item.title, item.url, item.publishedAt);
    }
  }

  console.log(`[Aggregation] Feed refresh complete. Total articles: ${articleRepository.count()}`);
}

/**
 * Get source display name
 */
export function getSourceName(source: ArticleSource): string {
  return FEEDS[source].name;
}
