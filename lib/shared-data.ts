import 'server-only';
import { readFile } from 'fs/promises';
import { join } from 'path';
import redis from 'lib/upstash';

/**
 * Data the cron scripts publish (`scripts/fetch-*.mjs`). Each one lives in
 * Redis under this key and in `public/data/<name>.json` as a bundled fallback.
 * Keep in sync with the keys in `scripts/publish-shared-data.mjs`.
 */
const KEYS = {
  trending: 'data:trending',
  cinema: 'data:cinema',
} as const;

export type SharedDataName = keyof typeof KEYS;

// The maintenance page reads this too: a slow Redis must not hold it up.
const REDIS_TIMEOUT_MS = 1500;

/** Latest published copy from Redis, else the copy bundled at build, else null. */
export async function readSharedData<T>(name: SharedDataName): Promise<T | null> {
  return (await readFromRedis<T>(KEYS[name])) ?? (await readBundledFile<T>(name));
}

async function readFromRedis<T>(key: string): Promise<T | null> {
  if (!redis) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), REDIS_TIMEOUT_MS);
  });
  try {
    return await Promise.race([redis.get<T>(key), timeout]);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function readBundledFile<T>(name: SharedDataName): Promise<T | null> {
  try {
    const raw = await readFile(join(process.cwd(), 'public', 'data', `${name}.json`), 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
