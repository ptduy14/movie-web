'use client';

import { useTranslations } from 'next-intl';
import { Link } from 'i18n/routing';

export default function NotFound() {
  const t = useTranslations('notFound');

  return (
    <div className="container-wrapper-movie px-4 pt-32 lg:px-0 lg:pt-44">
      <div className="mx-auto max-w-xl text-center">
        <h1 className="text-3xl font-bold text-white">{t('title')}</h1>
        <p className="mt-4 leading-relaxed text-gray-300">{t('body')}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/search"
            className="rounded-lg bg-custome-red px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700"
          >
            {t('search')}
          </Link>
          <Link
            href="/"
            className="rounded-lg border border-gray-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-gray-400"
          >
            {t('home')}
          </Link>
        </div>
      </div>
    </div>
  );
}
