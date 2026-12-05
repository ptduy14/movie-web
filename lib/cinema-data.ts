import { readSharedData } from 'lib/shared-data';
import type { CinemaData, CinemaMovie, CinemaRegion } from 'types/cinema';

/**
 * Which theatrical market each locale gets. A release calendar is only useful
 * where the reader actually is — a Vietnamese reader needs VN dates, an English
 * reader needs US ones (with US posters and English titles to match).
 *
 * Keep in sync with REGIONS in `scripts/fetch-cinema.mjs`.
 */
const REGION_BY_LOCALE: Record<string, string> = {
  vi: 'VN',
  en: 'US',
};

const EMPTY: CinemaRegion = {
  region: '',
  language: '',
  upcoming: [],
  now_playing: [],
};

/**
 * Read the schedule that `scripts/fetch-cinema.mjs` publishes daily.
 *
 * Never calls TMDB: the page that says the site is down must not depend on
 * it. A slow or missing Redis falls back to the bundled file, and no data at
 * all just hides the schedule sections.
 */
export async function readCinemaSchedule(locale: string): Promise<CinemaRegion> {
  const region = REGION_BY_LOCALE[locale];
  if (!region) return EMPTY;

  const parsed = await readSharedData<Partial<CinemaData>>('cinema');
  const data = parsed?.regions?.[region];
  if (!data) return EMPTY;

  return {
    region: data.region ?? region,
    language: data.language ?? '',
    upcoming: sane(data.upcoming),
    now_playing: sane(data.now_playing),
  };
}

/** Drop anything that can't be rendered (no poster / no date / no title). */
function sane(items: CinemaMovie[] | undefined): CinemaMovie[] {
  if (!Array.isArray(items)) return [];
  return items.filter((m) => m?.poster_path && m?.release_date && m?.title);
}
