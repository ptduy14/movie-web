import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { InfoPage, InfoSection } from '@/components/info/info-page';
import { ISSUES_URL } from 'constants/links';
import { Link } from 'i18n/routing';

const FAQ = ['1', '2'] as const;

interface PageParams {
  params: { locale: string };
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'infoPages.about' });
  return { title: `${t('title')} | MovieX`, description: t('intro') };
}

export default async function AboutPage({ params }: PageParams) {
  setRequestLocale(params.locale);
  const t = await getTranslations({ locale: params.locale, namespace: 'infoPages.about' });

  return (
    <InfoPage title={t('title')} intro={t('intro')}>
      <InfoSection heading={t('source.heading')}>
        <p>{t('source.body')}</p>
      </InfoSection>

      <InfoSection heading={t('faq.heading')}>
        <dl className="space-y-5">
          {FAQ.map((n) => (
            <div key={n}>
              <dt className="font-medium text-white">{t(`faq.q${n}`)}</dt>
              <dd className="mt-1">{t(`faq.a${n}`)}</dd>
            </div>
          ))}
        </dl>
      </InfoSection>

      <InfoSection heading={t('contact.heading')}>
        <p>
          {t.rich('contact.body', {
            issues: (chunks) => (
              <a
                href={ISSUES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-white underline underline-offset-4"
              >
                {chunks}
              </a>
            ),
            copyright: (chunks) => (
              <Link href="/copyright" className="text-white underline underline-offset-4">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </InfoSection>
    </InfoPage>
  );
}
