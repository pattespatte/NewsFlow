import { NextResponse } from 'next/server';
import { fetchOgImage, isAllowedArticleUrl } from '@/lib/og-image';

export const dynamic = 'force-dynamic';

interface ImageRequest {
  urls: string[];
}

export async function POST(request: Request) {
  let body: ImageRequest;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ images: {} }, { status: 400 });
  }

  const { urls } = body;
  if (!Array.isArray(urls) || urls.length === 0) {
    return NextResponse.json({ images: {} });
  }

  // Only article pages from the configured news sources are fetched, and at most 30 per request
  const cappedUrls = urls
    .filter((url): url is string => typeof url === 'string' && isAllowedArticleUrl(url))
    .slice(0, 30);

  const results = await Promise.all(
    cappedUrls.map(async (url) => {
      const imageUrl = await fetchOgImage(url);
      return { url, imageUrl };
    })
  );

  const images: Record<string, string> = {};
  for (const { url, imageUrl } of results) {
    if (imageUrl) {
      images[url] = imageUrl;
    }
  }

  return NextResponse.json(
    { images },
    {
      headers: {
        'Cache-Control': 'public, max-age=600',
        'Access-Control-Allow-Origin': '*',
      },
    }
  );
}
