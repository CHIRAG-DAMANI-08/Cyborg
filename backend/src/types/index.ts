// =============================================================================
// DATA MODEL TYPES
// =============================================================================

export type ArticleSource = 'hn' | 'bleepingcomputer' | 'darkreading';

export interface Subscriber {
  id: string;
  email: string;
  delivery_hour: number;      // 0-23
  delivery_minute: number;    // 0-59
  timezone: string;           // IANA timezone, e.g., "Asia/Kolkata"
  subscribed_at: string;      // ISO date string
  unsubscribed_at: string | null;
  unsubscribe_token: string;
  last_delivery_date: string | null; // YYYY-MM-DD in subscriber's timezone
}

export interface Article {
  id: string;
  source: ArticleSource;
  title: string;
  url: string;
  summary: string;
  published_at: string;       // ISO date string
  fetched_at: string;         // ISO date string
}

export interface DeliveryLog {
  id: string;
  subscriber_email: string;
  status: 'success' | 'failed';
  delivery_time: string;      // ISO date string
  articles_count: number;
  error_message: string | null;
}

// =============================================================================
// API REQUEST/RESPONSE TYPES
// =============================================================================

export interface SubscribeRequest {
  email: string;
  deliveryHour: number;
  deliveryMinute: number;
  timezone: string;
}

export interface SubscribeResponse {
  ok: boolean;
}

export interface UnsubscribeResponse {
  ok: boolean;
}

export interface SubscribersResponse {
  id: string;
  email: string;
  delivery_hour: number;
  delivery_minute: number;
  timezone: string;
  subscribed_at: string;
}

export interface DeliveryLogsResponse {
  id: string;
  subscriber_email: string;
  status: 'success' | 'failed';
  delivery_time: string;
  articles_count: number;
}

export interface PreviewArticlesResponse {
  articles: Article[];
}

export interface TriggerDigestResponse {
  ok: boolean;
}

// =============================================================================
// RSS FEED TYPES
// =============================================================================

export interface RawFeedItem {
  title: string;
  link: string;
  pubDate?: string;
  isoDate?: string;
}
