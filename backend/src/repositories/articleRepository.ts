import { v4 as uuidv4 } from 'uuid';
import { Article, ArticleSource } from '../types';

// =============================================================================
// IN-MEMORY ARTICLE REPOSITORY
// =============================================================================
// Simple in-memory store for development.
// Replace with a real database for production.
// =============================================================================

const articles: Map<string, Article> = new Map();

export const articleRepository = {
  /**
   * Find an article by URL (for deduplication)
   */
  findByUrl(url: string): Article | undefined {
    return Array.from(articles.values()).find((a) => a.url === url);
  },

  /**
   * Find an article by title (for deduplication)
   */
  findByTitle(title: string): Article | undefined {
    return Array.from(articles.values()).find(
      (a) => a.title.toLowerCase() === title.toLowerCase()
    );
  },

  /**
   * Get all articles from the last 24 hours
   */
  findRecentArticles(hoursAgo: number = 24): Article[] {
    const cutoff = new Date(Date.now() - hoursAgo * 60 * 60 * 1000);
    return Array.from(articles.values())
      .filter((a) => new Date(a.fetched_at) >= cutoff)
      .sort((a, b) => 
        new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
      );
  },

  /**
   * Get the latest N articles (for preview)
   */
  findLatest(limit: number = 20): Article[] {
    return Array.from(articles.values())
      .sort((a, b) => 
        new Date(b.fetched_at).getTime() - new Date(a.fetched_at).getTime()
      )
      .slice(0, limit);
  },

  /**
   * Get articles grouped by source
   */
  findRecentGroupedBySource(hoursAgo: number = 24): Record<ArticleSource, Article[]> {
    const recent = this.findRecentArticles(hoursAgo);
    return {
      hn: recent.filter((a) => a.source === 'hn'),
      bleepingcomputer: recent.filter((a) => a.source === 'bleepingcomputer'),
      darkreading: recent.filter((a) => a.source === 'darkreading'),
    };
  },

  /**
   * Create a new article
   */
  create(data: Omit<Article, 'id'>): Article {
    const article: Article = {
      id: uuidv4(),
      ...data,
    };
    articles.set(article.id, article);
    return article;
  },

  /**
   * Update an article's summary
   */
  updateSummary(id: string, summary: string): Article | undefined {
    const existing = articles.get(id);
    if (!existing) return undefined;

    const updated: Article = { ...existing, summary };
    articles.set(id, updated);
    return updated;
  },

  /**
   * Check if an article exists (by URL or title)
   */
  exists(url: string, title: string): boolean {
    return this.findByUrl(url) !== undefined || this.findByTitle(title) !== undefined;
  },

  /**
   * Get total count of articles
   */
  count(): number {
    return articles.size;
  },
};
