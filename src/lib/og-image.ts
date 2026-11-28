import { NEWS_SOURCES } from './sources';

const FETCH_TIMEOUT = 5000;
const MAX_REDIRECTS = 3;
// og:image tags sit in <head>, so a prefix of the document is enough
const MAX_HTML_BYTES = 400 * 1000;
const CACHE_TTL = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 1000;

// Second-level domains that need a third label to identify the owner,
// e.g. publisher.co.uk rather than co.uk
const MULTI_PART_TLDS = new Set(['co', 'org', 'net', 'gov', 'ac', 'com']);

/** Returns the domain an allowed host must share with a news source, or null. */
export function registrableDomain(host: string): string | null {
  const labels = host.toLowerCase().split('.').filter(Boolean);
  if (labels.length < 2) return null;
  const [second, tld] = labels.slice(-2);
  if (labels.length === 2 && tld.length === 2 && MULTI_PART_TLDS.has(second)) return null;
  if (labels.length >= 3 && tld.length === 2 && MULTI_PART_TLDS.has(second)) {
    return labels.slice(-3).join('.');
  }
  return `${second}.${tld}`;
}

const ALLOWED_DOMAINS = new Set(
  NEWS_SOURCES
    .flatMap(source => [
      registrableDomain(new URL(source.url).hostname),
      ...(source.linkDomains ?? []),
    ])
    .filter((domain): domain is string => domain !== null),
);

/**
 * Only article pages from the configured news sources may be fetched. Anything
 * else, including private and link-local addresses, is rejected without a request.
 */
export function isAllowedArticleUrl(value: string): value is string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  if (url.username || url.password) return false;
  if (url.port) return false;

  const domain = registrableDomain(url.hostname);
  return domain !== null && ALLOWED_DOMAINS.has(domain);
}

const ogImagePatterns = [
  /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
  /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
];

interface CacheEntry {
  imageUrl: string | undefined;
  timestamp: number;
}

const cache = new Map<string, CacheEntry>();

async function fetchHtml(url: string, redirectsLeft: number): Promise<string | undefined> {
  if (!isAllowedArticleUrl(url)) return undefined;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

  try {
    const response = await fetch(url, {
      headers: {
        'Accept': 'text/html',
        'User-Agent': 'Mozilla/5.0 (compatible; NewsFlowRSS/1.0)',
      },
      redirect: 'manual',
      signal: controller.signal,
    });

    if (response.status >= 300 && response.status < 400) {
      await response.body?.cancel();
      if (redirectsLeft === 0 || !response.headers.has('location')) return undefined;
      return fetchHtml(new URL(response.headers.get('location')!, url).href, redirectsLeft - 1);
    }

    if (!response.ok) {
      await response.body?.cancel();
      return undefined;
    }
    if (!response.headers.get('content-type')?.includes('text/html')) {
      await response.body?.cancel();
      return undefined;
    }

    const reader = response.body?.getReader();
    if (!reader) return undefined;

    const chunks: Uint8Array[] = [];
    let received = 0;
    while (received < MAX_HTML_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.byteLength;
    }
    // Stop downloading as soon as the prefix we need is in hand
    await reader.cancel();

    return Buffer.concat(chunks).toString('utf-8');
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Scrapes the og:image of an article page from a known news source. */
export async function fetchOgImage(articleUrl: string): Promise<string | undefined> {
  if (!isAllowedArticleUrl(articleUrl)) return undefined;

  const cached = cache.get(articleUrl);
  if (cached) {
    if (Date.now() - cached.timestamp <= CACHE_TTL) return cached.imageUrl;
    cache.delete(articleUrl);
  }

  const html = await fetchHtml(articleUrl, MAX_REDIRECTS);

  let imageUrl: string | undefined;
  for (const pattern of ogImagePatterns) {
    const match = html?.match(pattern);
    if (match) {
      imageUrl = match[1].replace(/&amp;/g, '&');
      break;
    }
  }

  // Misses are cached too, so a source without og:image is not refetched per page load
  if (cache.size >= MAX_CACHE_ENTRIES) cache.clear();
  cache.set(articleUrl, { imageUrl, timestamp: Date.now() });
  return imageUrl;
}
