/**
 * Push a cron payload to Redis so the site picks it up without a redeploy.
 * Keys must match KEYS in lib/shared-data.ts.
 *
 * No credentials (local runs) → skipped; the JSON file is still written.
 * Credentials set but the write fails → throws, so the cron run fails loudly.
 */

const KEYS = {
  trending: 'data:trending',
  cinema: 'data:cinema',
};

export async function publishSharedData(name, payload) {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN;
  const key = KEYS[name];
  if (!key) throw new Error(`Unknown shared data name: ${name}`);

  if (!url || !token) {
    console.log(`No Redis credentials — skipped publishing ${key}`);
    return;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(['SET', key, JSON.stringify(payload)]),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.result !== 'OK') {
    throw new Error(`Redis SET ${key} failed (${res.status}): ${body.error ?? 'unknown error'}`);
  }
  console.log(`Published → Redis ${key}`);
}
