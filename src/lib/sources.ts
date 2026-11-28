import type { NewsSource } from '@/types/article';
import { ALL_SOURCES_ID } from './constants';

// Re-export for convenience
export { ALL_SOURCES_ID };

export const ALL_NEWS_SOURCE: NewsSource = {
  id: ALL_SOURCES_ID,
  name: 'All News',
  url: '', // not used
  color: '#f43f5e',
  bgColor: '#FFF1F2',
};

export const NEWS_SOURCES: NewsSource[] = [
  {
    id: 'nyt-home',
    name: 'NYT Top Stories',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml',
    color: '#A31621',
    bgColor: '#FEF2F2',
  },
  {
    id: 'nyt-world',
    name: 'NYT World',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml',
    color: '#B91C1C',
    bgColor: '#FEF2F2',
  },
  {
    id: 'nyt-tech',
    name: 'NYT Technology',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Technology.xml',
    color: '#059669',
    bgColor: '#ECFDF5',
  },
  {
    id: 'nyt-business',
    name: 'NYT Business',
    url: 'https://rss.nytimes.com/services/xml/rss/nyt/Business.xml',
    color: '#0284C7',
    bgColor: '#F0F9FF',
  },
  {
    id: 'bbc-world',
    name: 'BBC World',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    linkDomains: ['bbc.co.uk'],
    color: '#B80000',
    bgColor: '#FEF2F2',
  },
  {
    id: 'nbc-news',
    name: 'NBC News',
    url: 'https://feeds.nbcnews.com/nbcnews/public/news',
    linkDomains: ['today.com'],
    color: '#222222',
    bgColor: '#F5F5F5',
  },
  {
    id: 'abc-news',
    name: 'ABC News',
    url: 'https://abcnews.go.com/abcnews/topstories',
    linkDomains: ['abcnews.com'],
    color: '#00008B',
    bgColor: '#F0F4FF',
  },
  {
    id: 'cbs-news',
    name: 'CBS News',
    url: 'https://www.cbsnews.com/latest/rss/main',
    color: '#003087',
    bgColor: '#F0F5FF',
  },
  // CNN removed - official RSS feeds are abandoned/unmaintained (last update 2023-2024)
  // Google News alternative shows articles ABOUT CNN, not FROM CNN, and has no images
  {
    id: 'the-atlantic',
    name: 'The Atlantic',
    url: 'https://www.theatlantic.com/feed/all/',
    color: '#C41E3A',
    bgColor: '#FEF2F2',
  },
  {
    id: 'aljazeera',
    name: 'Al Jazeera',
    url: 'https://www.aljazeera.com/xml/rss/all.xml',
    color: '#007A87',
    bgColor: '#E0F7FA',
  },
  {
    id: 'npr',
    name: 'NPR News',
    url: 'https://feeds.npr.org/1001/rss.xml',
    color: '#1E3A5F',
    bgColor: '#EFF6FF',
  },
  {
    id: 'guardian-world',
    name: 'The Guardian World',
    url: 'https://www.theguardian.com/world/rss',
    color: '#052962',
    bgColor: '#EFF6FF',
  },
  {
    id: 'wired',
    name: 'Wired',
    url: 'https://www.wired.com/feed/rss',
    color: '#7C3AED',
    bgColor: '#F5F3FF',
  },
  {
    id: 'ars-technica',
    name: 'Ars Technica',
    url: 'https://feeds.arstechnica.com/arstechnica/index',
    color: '#FF4E00',
    bgColor: '#FFF3ED',
  },
  {
    id: 'the-hill',
    name: 'The Hill',
    url: 'https://thehill.com/feed/',
    color: '#222222',
    bgColor: '#F5F5F5',
  },
  {
    id: 'pew-research',
    name: 'Pew Research',
    url: 'https://www.pewresearch.org/feed/',
    color: '#1E3A5F',
    bgColor: '#EFF6FF',
  },
  {
    id: 'politico',
    name: 'POLITICO',
    url: 'https://rss.politico.com/politics-news.xml',
    color: '#A31621',
    bgColor: '#FEF2F2',
  },
  {
    id: 'axios',
    name: 'Axios',
    url: 'https://api.axios.com/feed/',
    color: '#1A1A1A',
    bgColor: '#F5F5F5',
  },
  {
    id: 'the-intercept',
    name: 'The Intercept',
    url: 'https://theintercept.com/feed/',
    color: '#E63946',
    bgColor: '#FEE2E2',
  },
  {
    id: 'deutsche-welle',
    name: 'Deutsche Welle',
    url: 'https://rss.dw.com/rdf/rss-en-all',
    color: '#003399',
    bgColor: '#EEF2FF',
  },
  {
    id: 'foreign-policy',
    name: 'Foreign Policy',
    url: 'https://foreignpolicy.com/feed/',
    color: '#1E3A5F',
    bgColor: '#EFF6FF',
  },
  {
    id: 'npr-politics',
    name: 'NPR Politics',
    url: 'https://feeds.npr.org/1014/rss.xml',
    color: '#1E3A5F',
    bgColor: '#EFF6FF',
  },
  {
    id: 'time',
    name: 'Time',
    url: 'https://time.com/feed/',
    color: '#B91C1C',
    bgColor: '#FEF2F2',
  },
  {
    id: 'independent-world',
    name: 'Independent World',
    url: 'https://www.independent.co.uk/news/world/rss',
    color: '#E8175D',
    bgColor: '#FDF2F8',
  },
  // The Information - RSS feed blocked server-side (works in browser but requires session/cookies)
];

export function getSourceById(id: string): NewsSource | undefined {
  if (id === ALL_SOURCES_ID) return ALL_NEWS_SOURCE;
  return NEWS_SOURCES.find(source => source.id === id);
}
