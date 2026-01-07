import { GoogleGenerativeAI } from '@google/generative-ai';

// =============================================================================
// AI SUMMARIZATION SERVICE (GEMINI)
// =============================================================================
// Uses Google Gemini to generate article summaries.
// Includes rate limiting to avoid exceeding free tier quotas.
//
// SETUP INSTRUCTIONS:
// -------------------
// 1. Go to https://aistudio.google.com/apikey
// 2. Sign in with your Google account
// 3. Create a new API key
// 4. In your .env file, set:
//    GEMINI_API_KEY=your_key_here
// =============================================================================

let genAI: GoogleGenerativeAI | null = null;

/**
 * Initialize the Gemini client
 */
export function initSummarizer(): void {
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey || apiKey === 'stub') {
    console.warn('[Summarizer] Gemini API key not configured. Using stub summaries.');
    return;
  }

  genAI = new GoogleGenerativeAI(apiKey);
  console.log('[Summarizer] Gemini client initialized');
}

/**
 * Helper to add delay between API calls
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Generate a summary for an article using Gemini
 * Includes retry logic with exponential backoff for rate limits
 */
export async function generateSummary(
  title: string,
  source: string,
  url: string
): Promise<string> {
  // If no API key, return a stub summary
  if (!genAI) {
    return generateStubSummary(title, source);
  }

  const maxRetries = 3;
  let lastError: any;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
      
      const prompt = `You are a tech news summarizer. Generate a concise 1-3 sentence summary of this article based on its title. Be informative and professional.

Title: ${title}
Source: ${source}
URL: ${url}

Provide ONLY the summary, no prefixes or labels.`;

      const result = await model.generateContent(prompt);
      const response = result.response;
      const text = response.text();
      
      if (text && text.trim()) {
        console.log(`[Summarizer] Generated summary for: "${title.substring(0, 40)}..."`);
        return text.trim();
      }
      
      return generateStubSummary(title, source);
    } catch (error: any) {
      lastError = error;
      
      // Check if it's a rate limit error (429)
      if (error.message?.includes('429') || error.message?.includes('quota')) {
        const waitTime = Math.pow(2, attempt) * 30000; // 30s, 60s, 120s
        console.log(`[Summarizer] Rate limited. Waiting ${waitTime/1000}s before retry ${attempt}/${maxRetries}...`);
        await delay(waitTime);
        continue;
      }
      
      // For other errors, don't retry
      console.error('[Summarizer] Error generating summary:', error.message);
      break;
    }
  }

  console.error('[Summarizer] Failed after retries:', lastError?.message);
  return generateStubSummary(title, source);
}

/**
 * Generate a stub summary for development/testing
 */
function generateStubSummary(title: string, source: string): string {
  const sourceDescriptions: Record<string, string> = {
    'Hacker News': 'This article from Hacker News discusses',
    'BleepingComputer': 'BleepingComputer reports on',
    'Dark Reading': 'Dark Reading covers security aspects of',
  };

  const prefix = sourceDescriptions[source] || 'This article covers';
  
  // Create a simple summary from the title
  const cleanTitle = title.replace(/[^\w\s]/g, ' ').toLowerCase();
  return `${prefix} ${cleanTitle}. Click through to read the full analysis and community discussion.`;
}
