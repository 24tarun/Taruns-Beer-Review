import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Basic in-memory rate limiting (best-effort; for stronger guarantees use a managed Redis/WAF)
type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

function getClientKey(request: NextRequest): string {
  const ip = request.ip || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const path = request.nextUrl.pathname;
  return `${ip}:${path}`;
}

function getLimits(pathname: string): { limit: number; windowMs: number } {
  // Default for other API routes
  if (pathname.startsWith('/api/')) return { limit: 100, windowMs: 60_000 };
  return { limit: 0, windowMs: 60_000 };
}

export function middleware(request: NextRequest) {
  // Apply simple per-IP rate limiting for API routes
  const { limit, windowMs } = getLimits(request.nextUrl.pathname);
  if (limit > 0) {
    const key = getClientKey(request);
    const now = Date.now();
    const bucket = buckets.get(key);
    if (!bucket || now > bucket.reset) {
      buckets.set(key, { count: 1, reset: now + windowMs });
    } else {
      bucket.count += 1;
      if (bucket.count > limit) {
        const res = NextResponse.json({ error: 'Too many requests' }, { status: 429 });
        const retryAfterSec = Math.ceil((bucket.reset - now) / 1000);
        res.headers.set('Retry-After', String(retryAfterSec));
        return res;
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/api/:path*',
  ],
};
