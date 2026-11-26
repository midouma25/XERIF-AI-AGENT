import axios from 'axios';
import * as cheerio from 'cheerio';

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export const webResearcherTool = {
  name: 'web_researcher',
  description:
    'Search the live web for up-to-date documentation, APIs, error solutions, or news, or scrape clean text from a specific URL.',
  riskLevel: 'safe',
  parameters: {
    type: 'object',
    properties: {
      mode: {
        type: 'string',
        enum: ['search', 'fetch_url'],
        description: '"search" to query DuckDuckGo, or "fetch_url" to read the clean text of a webpage',
      },
      query: {
        type: 'string',
        description: 'Search keywords (required when mode is "search")',
      },
      url: {
        type: 'string',
        description: 'Target webpage URL (required when mode is "fetch_url")',
      },
      maxResults: {
        type: 'number',
        description: 'Maximum search results to return (default 6)',
      },
    },
    required: ['mode'],
  },

  async execute(args) {
    const { mode, query, url, maxResults = 6 } = args;

    if (mode === 'search') {
      if (!query) {
        throw new Error('Parameter "query" is required for web_researcher search mode.');
      }

      const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
      const response = await axios.get(searchUrl, {
        headers: { 'User-Agent': USER_AGENT },
        timeout: 15_000,
      });

      const $ = cheerio.load(response.data);
      const results = [];

      $('.result').each((_, el) => {
        if (results.length >= maxResults) return;
        const titleEl = $(el).find('.result__title a');
        const snippetEl = $(el).find('.result__snippet');
        const title = titleEl.text().trim();
        let href = titleEl.attr('href') || '';
        const snippet = snippetEl.text().trim();

        // استخراج الرابط الحقيقي من إعادة توجيه DuckDuckGo إن وُجد
        const uddgMatch = href.match(/uddg=([^&]+)/);
        if (uddgMatch && uddgMatch[1]) {
          href = decodeURIComponent(uddgMatch[1]);
        }

        if (title && href) {
          results.push({ title, url: href, snippet });
        }
      });

      return {
        mode: 'search',
        query,
        resultsCount: results.length,
        results,
      };
    }

    if (mode === 'fetch_url') {
      if (!url) {
        throw new Error('Parameter "url" is required for web_researcher fetch_url mode.');
      }

      const response = await axios.get(url, {
        headers: { 'User-Agent': USER_AGENT },
        timeout: 20_000,
        maxContentLength: 2 * 1024 * 1024,
      });

      const $ = cheerio.load(response.data);
      $('script, style, nav, footer, iframe, noscript, svg').remove();

      const pageTitle = $('title').text().trim();
      const bodyText = $('body')
        .text()
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 8000);

      return {
        mode: 'fetch_url',
        url,
        title: pageTitle,
        contentPreview: bodyText,
      };
    }

    throw new Error(`Unsupported web_researcher mode: ${mode}`);
  },
};