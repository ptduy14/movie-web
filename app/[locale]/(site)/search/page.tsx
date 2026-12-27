import SearchMoviePage from '@/components/search';
import { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { readSharedData } from 'lib/shared-data';
import type { SearchSuggestion } from '@/components/search/search-discovery';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return {
    title: t('searchTitle'),
    description: t('searchTitle'),
  };
}

// Still rendered per request (it reads ?name=), but this bounds how long
// Next keeps the trending read below.
export const revalidate = 600;

/**
 * Trending titles surfaced as search suggestions, from the same data the home
 * page uses. Best-effort: no data yields an empty list (the row hides).
 */
async function getSearchSuggestions(locale: string, limit = 6): Promise<SearchSuggestion[]> {
  const data = await readSharedData<{ movies?: any[] }>('trending');
  const movies = Array.isArray(data?.movies) ? data.movies : [];
  return movies
    .filter((m) => Boolean(m?.poster_url))
    .slice(0, limit)
    .map((m) => ({
      slug: m.slug,
      title: locale === 'en' && m.title?.en ? m.title.en : (m.title?.vi ?? m.title?.en ?? ''),
      poster_url: m.poster_url,
    }));
}

export default async function SearchMovie({
  params,
  searchParams,
}: {
  params: { locale: string };
  searchParams: { name?: string };
}) {
  const movieName = searchParams.name || '';
  const suggestions = await getSearchSuggestions(params.locale);
  return <SearchMoviePage movieName={movieName} suggestions={suggestions} />;
}
