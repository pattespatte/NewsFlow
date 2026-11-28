export interface NewsSource {
  id: string;
  name: string;
  url: string;
  color: string;
  bgColor: string;
  // Extra registrable domains this source's articles live on, when they differ from the feed's
  linkDomains?: string[];
}

export interface Article {
  id: string;
  title: string;
  description: string;
  link: string;
  pubDate: string;
  source: {
    name: string;
    id: string;
    color: string;
    bgColor: string;
  };
  imageUrl?: string;
}

export interface RSSItem {
  title?: string;
  description?: string;
  link?: string;
  pubDate?: string;
  enclosure?: {
    url?: string;
    type?: string;
  };
  'media:content'?: string;
  'media:thumbnail'?: string;
  'content:encoded'?: string;
  image?: string;
  categories?: string[];
}

export interface RSSFeed {
  title?: string;
  link?: string;
  items: RSSItem[];
}

export interface SourceTiming {
  sourceId: string;
  sourceName: string;
  timing: number;
  articleCount: number;
}

export interface RSSResponse {
  articles: Article[];
  errors: string[];
  lastUpdated: string;
  sourceTimings?: SourceTiming[];
}
