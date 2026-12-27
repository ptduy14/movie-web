import type { Metadata } from 'next';
import { browseMetadata } from 'lib/browse-metadata';
import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import MovieCountryPage from '@/components/movie-country';
import MovieGridSkeleton from '@/components/commons/movie-grid-skeleton';
import { notFound } from 'next/navigation';
import { isKnownCountry } from 'constants/catalog-taxonomy';

// The list loads in the browser; only this shell is cached. Legacy slugs are
// redirected in middleware.
export const revalidate = 1800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string; slug: string };
}): Promise<Metadata> {
  return browseMetadata('country', params.slug, params.locale);
}

export default function MovieCountry({ params }: { params: { locale: string; slug: string } }) {
  setRequestLocale(params.locale);
  if (!isKnownCountry(params.slug)) notFound();

  return (
    <Suspense fallback={<MovieGridSkeleton />}>
      <MovieCountryPage slug={params.slug} />
    </Suspense>
  );
}
