import type { Metadata } from 'next';
import { browseMetadata } from 'lib/browse-metadata';
import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import MovieTypePage from '@/components/move-type';
import MovieGridSkeleton from '@/components/commons/movie-grid-skeleton';
import { notFound } from 'next/navigation';
import { isBrowsableGenre } from 'constants/catalog-taxonomy';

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
  return browseMetadata('genre', params.slug, params.locale);
}

export default function MovieType({ params }: { params: { locale: string; slug: string } }) {
  setRequestLocale(params.locale);
  // Unknown slugs and hidden genres (phim-18) are not pages.
  if (!isBrowsableGenre(params.slug)) notFound();

  return (
    <Suspense fallback={<MovieGridSkeleton />}>
      <MovieTypePage slug={params.slug} />
    </Suspense>
  );
}
