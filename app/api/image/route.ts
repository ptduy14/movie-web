import { NextRequest, NextResponse } from 'next/server';
import sharp from 'sharp';

/**
 * Self-hosted replacement for Vercel's metered Image Optimization API.
 * Consumed exclusively via image-loader.ts (next/image). Must independently
 * validate host + width here too, since this endpoint is reachable directly
 * (curl etc.) regardless of what next/image's remotePatterns allow.
 */

const ALLOWED_HOSTS = new Set([
  'image.tmdb.org', // TMDB artwork (hero logos, stills, cast)
  'phimimg.com', // catalog posters and stills — originals up to ~1 MB
  'lh3.googleusercontent.com', // Google account avatars
]);

// imageSizes + deviceSizes from next.config.mjs — keep the two in sync.
const ALLOWED_WIDTHS = new Set([
  16, 32, 48, 64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920, 2048,
]);

const FETCH_TIMEOUT_MS = 8000;
// s-maxage lets Vercel's CDN keep the resized image, so sharp runs once per
// region instead of once per visitor.
const CACHE_CONTROL = 'public, max-age=7776000, s-maxage=31536000, immutable';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get('url');
  const rawWidth = searchParams.get('w');
  const rawQuality = searchParams.get('q');

  if (!rawUrl || !rawWidth) {
    return NextResponse.json({ message: 'missing url or w' }, { status: 400 });
  }

  // rawUrl is either an absolute remote URL (TMDB artwork, Google avatars)
  // or a same-origin relative path (local/static images bundled by
  // Next itself, e.g. /_next/static/media/*) — next/image sends both through
  // the same custom loader, so both must be handled here.
  let source: URL;
  try {
    source = new URL(rawUrl, request.nextUrl.origin);
  } catch {
    return NextResponse.json({ message: 'invalid url' }, { status: 400 });
  }

  const isSameOrigin = source.origin === request.nextUrl.origin;
  if (!isSameOrigin && (source.protocol !== 'https:' || !ALLOWED_HOSTS.has(source.hostname))) {
    return NextResponse.json({ message: 'host not allowed' }, { status: 400 });
  }

  const width = Number(rawWidth);
  if (!ALLOWED_WIDTHS.has(width)) {
    return NextResponse.json({ message: 'width not allowed' }, { status: 400 });
  }

  const quality = Math.min(100, Math.max(1, Number(rawQuality) || 75));

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    const sourceRes = await fetch(source, { signal: controller.signal });
    clearTimeout(timeout);

    if (!sourceRes.ok || !sourceRes.headers.get('content-type')?.startsWith('image/')) {
      return NextResponse.json({ message: 'source fetch failed' }, { status: 502 });
    }

    const inputBuffer = Buffer.from(await sourceRes.arrayBuffer());
    const outputBuffer = await sharp(inputBuffer)
      .resize({ width, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();

    return new NextResponse(outputBuffer, {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': CACHE_CONTROL,
      },
    });
  } catch (error: any) {
    console.error('image proxy error:', error.message);
    return NextResponse.json({ message: 'error' }, { status: 500 });
  }
}
