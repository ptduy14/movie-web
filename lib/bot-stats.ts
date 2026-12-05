import type { NextRequest } from 'next/server';
import redis from 'lib/upstash';

/**
 * Daily traffic tally by user agent, page section and referrer, so bot waves
 * can be read back days later (Vercel Hobby keeps logs for about an hour).
 *
 * Only a sample is counted, to stay inside the Upstash free tier while bots
 * crawl hard: multiply the stored numbers by 1 / SAMPLE_RATE for real traffic.
 *
 * Read it in the Upstash console: HGETALL bots:2026-12-05
 */
const SAMPLE_RATE = 0.1;
const KEEP_DAYS = 30;

const UA_GROUPS: [string, RegExp][] = [
  ['googlebot', /googlebot/i],
  ['bingbot', /bingbot/i],
  ['gptbot', /gptbot|chatgpt-user|oai-searchbot/i],
  ['claudebot', /claudebot|claude-web|anthropic/i],
  ['other-bot', /bot|crawl|spider|slurp|scrape|python|curl|wget|headless/i],
];

const MOVIE_SECTIONS = new Set(['watch', 'type', 'country', 'format', 'collection', 'recent']);

/** Fire-and-forget: returns the write so middleware can hand it to waitUntil. */
export function recordTraffic(
  request: NextRequest,
  pathWithoutLocale: string
): Promise<unknown> | null {
  if (!redis || Math.random() >= SAMPLE_RATE) return null;

  const key = `bots:${new Date().toISOString().slice(0, 10)}`;
  const pipeline = redis.pipeline();
  pipeline.hincrby(key, `ua:${uaGroup(request.headers.get('user-agent'))}`, 1);
  pipeline.hincrby(key, `path:${section(pathWithoutLocale)}`, 1);
  pipeline.hincrby(key, `ref:${refererHost(request.headers.get('referer'))}`, 1);
  pipeline.expire(key, KEEP_DAYS * 24 * 60 * 60);
  return pipeline.exec().catch(() => null);
}

function uaGroup(userAgent: string | null): string {
  if (!userAgent) return 'empty';
  return UA_GROUPS.find(([, pattern]) => pattern.test(userAgent))?.[0] ?? 'browser';
}

function section(pathWithoutLocale: string): string {
  const [first, second] = pathWithoutLocale.split('/').filter(Boolean);
  if (!first) return 'home';
  if (first !== 'movies') return first;
  return MOVIE_SECTIONS.has(second) ? `movies/${second}` : 'movies/detail';
}

function refererHost(referer: string | null): string {
  if (!referer) return 'none';
  try {
    return new URL(referer).hostname;
  } catch {
    return 'invalid';
  }
}
