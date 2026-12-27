import { notFound } from 'next/navigation';
import { setRequestLocale } from 'next-intl/server';

/**
 * Catches every unmatched URL so it gets the localized 404 page. Must stay
 * outside `(site)`: its loading.tsx streams a 200 before `notFound()` can run.
 */
export default function UnknownPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  notFound();
}
