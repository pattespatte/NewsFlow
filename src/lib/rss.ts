import type { Article, RSSFeed, RSSItem, NewsSource } from '@/types/article';

function generateId(title: string, link: string, sourceId: string): string {
  const hash = (str: string): string => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  };
  // Include sourceId to ensure uniqueness across different news sources
  return hash(sourceId + title + link);
}

function stripHtml(html: string): string {
  // First decode HTML entities (including numeric entities like &#039;)
  let text = html
    .replace(/&#(\d+);/g, (match, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (match, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");

  // Then remove HTML tags
  text = text
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .trim();

  return text;
}

// UTM tracking parameters to remove from URLs
const TRACKING_PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;

function stripTrackingParams(url: string): string {
  try {
    const urlObj = new URL(url);
    for (const param of TRACKING_PARAMS) {
      urlObj.searchParams.delete(param);
    }
    return urlObj.href;
  } catch {
    return url;
  }
}

// Convert CBS News thumbnail URLs to full-size images
// CBS provides small thumbnails like: /thumbnail/60x60/<hash>/filename.jpg
// Removing the thumbnail path returns the full-size image
function convertCbsThumbnailToLarge(url: string): string {
  if (url.includes('cbsnewsstatic.com') && url.includes('/thumbnail/')) {
    // Remove /thumbnail/<size>/<hash>/ to get the full-size image
    return url.replace(/\/thumbnail\/\d+x\d+\/[^/]+\//, '/');
  }
  return url;
}

// Decode Guardian image URLs — just clean up HTML entities, don't modify signed parameters
function decodeGuardianImageUrl(url: string): string {
  if (url.includes('i.guim.co.uk')) {
    return url.replace(/&amp;/g, '&');
  }
  return url;
}

// Convert BBC thumbnail URLs to full-size images
// BBC provides small thumbnails like: /ace/standard/240/...
// Replace width parameter with larger size for better quality
function convertBbcThumbnailToLarge(url: string): string {
  if (url.includes('ichef.bbci.co.uk') || url.includes('bbci.co.uk')) {
    // BBC uses format: /ace/standard/{width}/... or /news/{width}/...
    // Replace small widths (240, 512) with 976 for better quality
    return url.replace(/\/(ace\/standard|news)\/\d+\//, '/$1/976/');
  }
  return url;
}

function extractImageUrl(item: RSSItem, sourceId: string): string | undefined {
  // Check for <image> tag (used by CBS News and others)
  if (item.image) {
    const imageUrl = convertCbsThumbnailToLarge(item.image);
    return sourceId.startsWith('bbc-') ? convertBbcThumbnailToLarge(imageUrl) : imageUrl;
  }

  // Check for media:thumbnail (images only, media:content can be video)
  if (item['media:thumbnail']) {
    const imageUrl = decodeGuardianImageUrl(item['media:thumbnail']);
    return sourceId.startsWith('bbc-') ? convertBbcThumbnailToLarge(imageUrl) : imageUrl;
  }

  // Check for media:content (only if not already found in thumbnail)
  if (item['media:content']) {
    const imageUrl = decodeGuardianImageUrl(item['media:content']);
    return sourceId.startsWith('bbc-') ? convertBbcThumbnailToLarge(imageUrl) : imageUrl;
  }

  // Check for enclosure with image type
  if (item.enclosure?.url && item.enclosure.type?.startsWith('image/')) {
    return item.enclosure.url;
  }

  // Try to extract image from content:encoded first (full HTML content)
  if (item['content:encoded']) {
    // Match img src with various quote styles and handle URLs with spaces
    const contentImgMatch = item['content:encoded'].match(/<img[^>]+\bsrc\s*=\s*["']([^"']+)["']/i);
    if (contentImgMatch) {
      return contentImgMatch[1].replace(/&amp;/g, '&');
    }
    // Try for src without quotes (some feeds use this)
    const contentImgMatch2 = item['content:encoded'].match(/<img[^>]+\bsrc\s*=\s*([^\s"'>]+)/i);
    if (contentImgMatch2) {
      return contentImgMatch2[1].replace(/&amp;/g, '&');
    }
  }

  // Fallback: try to extract image from description
  if (item.description) {
    const descImgMatch = item.description.match(/<img[^>]+\bsrc\s*=\s*["']([^"']+)["']/i);
    if (descImgMatch) {
      return descImgMatch[1].replace(/&amp;/g, '&');
    }
    const descImgMatch2 = item.description.match(/<img[^>]+\bsrc\s*=\s*([^\s"'>]+)/i);
    if (descImgMatch2) {
      return descImgMatch2[1].replace(/&amp;/g, '&');
    }
  }

  return undefined;
}

function parseRssXml(xml: string): RSSFeed {
  const items: RSSItem[] = [];

  // Extract items using regex (works for basic RSS)
  const itemMatches = xml.match(/<item[^>]*>([\s\S]*?)<\/item>/gi);

  if (itemMatches) {
    for (const itemXml of itemMatches) {
      const item: RSSItem = {};

      // Extract title
      const titleMatch = itemXml.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title>([\s\S]*?)<\/title>/i);
      if (titleMatch) {
        item.title = (titleMatch[1] || titleMatch[2] || '').trim();
      }

      // Extract description
      const descMatch = itemXml.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>|<description>([\s\S]*?)<\/description>/i);
      if (descMatch) {
        item.description = (descMatch[1] || descMatch[2] || '').trim();
      }

      // Extract content:encoded (often contains full HTML with images)
      const contentMatch = itemXml.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>|<content:encoded>([\s\S]*?)<\/content:encoded>/i);
      if (contentMatch) {
        item['content:encoded'] = (contentMatch[1] || contentMatch[2] || '').trim();
      }

      // Extract link - handle both plain links and CDATA-wrapped links
      const linkMatch = itemXml.match(/<link><!\[CDATA\[([\s\S]*?)\]\]><\/link>|<link>([\s\S]*?)<\/link>/i);
      if (linkMatch) {
        item.link = (linkMatch[1] || linkMatch[2] || '').trim();
      }

      // Extract pubDate
      const dateMatch = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);
      if (dateMatch) {
        item.pubDate = dateMatch[1].trim();
      }

      // Extract enclosure
      const enclosureMatch = itemXml.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]*type=["']([^"']+)["']/i);
      if (enclosureMatch) {
        item.enclosure = {
          url: enclosureMatch[1],
          type: enclosureMatch[2],
        };
      }

      // Extract media:content — pick the largest width (Guardian provides 140, 460, 700)
      const mediaMatches = [...itemXml.matchAll(/<media:content[^>]+width=["'](\d+)["'][^>]+url=["']([^"']+)["']/gi)];
      if (mediaMatches.length > 0) {
        const largest = mediaMatches.reduce((best, m) => parseInt(m[1]) > parseInt(best[1]) ? m : best);
        item['media:content'] = largest[2];
      } else {
        // Fallback: match without width attribute
        const mediaMatch = itemXml.match(/<media:content[^>]+url=["']([^"']+)["']/i);
        if (mediaMatch) {
          item['media:content'] = mediaMatch[1];
        }
      }

      // Extract media:thumbnail
      const thumbnailMatch = itemXml.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i);
      if (thumbnailMatch) {
        item['media:thumbnail'] = thumbnailMatch[1];
      }

      // Extract plain <image> tag (used by CBS News and others)
      const imageMatch = itemXml.match(/<image><!\[CDATA\[([\s\S]*?)\]\]><\/image>|<image>([\s\S]*?)<\/image>/i);
      if (imageMatch) {
        item.image = (imageMatch[1] || imageMatch[2] || '').trim();
      }

      // Extract categories (plain text or CDATA-wrapped, e.g. <![CDATA[Deals]]>)
      const categoryMatches = [...itemXml.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)];
      if (categoryMatches.length > 0) {
        item.categories = categoryMatches
          .map(m => stripHtml(m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '')))
          .filter(Boolean);
      }

      items.push(item);
    }
  }

  return {
    items,
  };
}

// Category labels that mark an item as a deal or coupon post rather than news. Only the
// last "/"-separated segment is compared, so "Gear / Deals" matches but
// "Black Friday and Cyber Monday (Shopping)" does not.
const PROMO_CATEGORIES = /^(deals?|coupons?)$/i;

// Title patterns for deal roundups and coupon posts in feeds without such a category.
// Only the title is checked: matching the description dropped news stories that merely
// mentioned "deals in place" or "a big deal for".
const PROMO_TITLE_PATTERNS = [
  /\b(?:promo(?:tional)?|coupon|discount)\s+codes?\b/i,
  /\bcoupons?\b/i,
  /\d+%\s+off\b/i,
  /\$\d+\s+off\b/i,
  /\bsave\s+(up\s+to\s+)?\$/i,
  /\bgift\s+cards?\s+\$/i,
  /\b(?:best(?! buy)|biggest|top|greatest)\b[^.!?]{0,60}\bdeals\b/i,
  /\bdeals?\s+to\s+shop\b/i,
];

function isPromoItem(title: string, categories: string[] = []): boolean {
  if (categories.some(c => PROMO_CATEGORIES.test(c.split('/').pop()!.trim()))) {
    return true;
  }
  return PROMO_TITLE_PATTERNS.some(p => p.test(title));
}

export async function parseRssFeed(xml: string, source: NewsSource): Promise<Article[]> {
  const feed = parseRssXml(xml);
  const articles: Article[] = [];

  for (const item of feed.items) {
    if (!item.title || !item.link) continue;

    const title = stripHtml(item.title);
    if (isPromoItem(title, item.categories)) continue;
    const description = item.description
      ? (() => {
          const stripped = stripHtml(item.description);
          return stripped.length > 300 ? stripped.slice(0, 300) + '...' : stripped;
        })()
      : '';

    const article: Article = {
      id: generateId(title, item.link, source.id),
      title,
      description,
      link: stripTrackingParams(item.link),
      pubDate: item.pubDate || '1970-01-01T00:00:00.000Z', // Use epoch for missing dates so they sort last
      source: {
        id: source.id,
        name: source.name,
        color: source.color,
        bgColor: source.bgColor,
      },
      imageUrl: extractImageUrl(item, source.id),
    };

    articles.push(article);
  }

  return articles;
}

export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) {
      return `${diffMins}m ago`;
    } else if (diffHours < 24) {
      return `${diffHours}h ago`;
    } else if (diffDays < 7) {
      return `${diffDays}d ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    }
  } catch {
    return 'Unknown date';
  }
}
