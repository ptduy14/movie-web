import { Redis } from '@upstash/redis';

/**
 * Singleton Upstash Redis client: caches TMDB image lookups (title logos) and
 * holds the cron-published data (lib/shared-data.ts). Optional: everything
 * works without it, only slower or with the data bundled at build.
 *
 * The env names are the ones Vercel generates for the `MOVIEIX_REDIS` store.
 * Missing credentials resolve to `null`, so callers fall back instead of crashing.
 */
const url = process.env.MOVIEIX_REDIS_KV_REST_API_URL;
const token = process.env.MOVIEIX_REDIS_KV_REST_API_TOKEN;

/**
 * No retries. Redis is only a cache here, so an unreachable instance should
 * cost one failed request, not the client's default retry ladder — with a
 * dead host (DNS ENOTFOUND) that ladder took ~9.5 s per lookup and stalled
 * the home hero behind it.
 *
 * `cache: 'default'`: the client's own default ('no-store') pulls every page
 * that reads Redis out of ISR. Next then keeps each read for the calling
 * page's `revalidate`, so a page that reads Redis must export one.
 */
const redis: Redis | null =
  url && token ? new Redis({ url, token, retry: { retries: 0 }, cache: 'default' }) : null;

if (!redis && process.env.NODE_ENV !== 'production') {
  console.warn(
    '[upstash] no Redis credentials found (MOVIEIX_REDIS_KV_REST_API_*) — logo caching is off and cron data comes from the bundled files'
  );
}

export default redis;
