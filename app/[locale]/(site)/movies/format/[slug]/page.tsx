import type { Metadata } from 'next';
import { browseMetadata } from 'lib/browse-metadata';
import { Suspense } from 'react';
import { setRequestLocale } from 'next-intl/server';
import MovieFormatPage from '@/components/movie-format';
import MovieGridSkeleton from '@/components/commons/movie-grid-skeleton';
import { notFound } from 'next/navigation';
import { isKnownFormat } from 'constants/catalog-taxonomy';

// The list loads in the browser; only this shell is cached.
export const revalidate = 1800;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: { locale: string; slug: string };
}): Promise<Metadata> {
  return browseMetadata('format', params.slug, params.locale);
}

export default function MovieFormat({ params }: { params: { locale: string; slug: string } }) {
  setRequestLocale(params.locale);
  if (!isKnownFormat(params.slug)) notFound();
  return (
    <Suspense fallback={<MovieGridSkeleton />}>
      <MovieFormatPage slug={params.slug} />
    </Suspense>
  );
}
