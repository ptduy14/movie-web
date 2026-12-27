import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { InfoPage, InfoSection } from '@/components/info/info-page';
import { CONTACT_EMAIL, contactMailto } from 'constants/links';

interface PageParams {
  params: { locale: string };
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'infoPages.copyright' });
  return { title: `${t('title')} | MovieX`, description: t('intro') };
}

export default async function CopyrightPage({ params }: PageParams) {
  setRequestLocale(params.locale);
  const t = await getTranslations({ locale: params.locale, namespace: 'infoPages.copyright' });

  return (
    <InfoPage title={t('title')} intro={t('intro')}>
      <InfoSection heading={t('report.heading')}>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t('report.item1')}</li>
          <li>{t('report.item2')}</li>
          <li>{t('report.item3')}</li>
        </ul>
        <p>{t('report.send', { email: CONTACT_EMAIL })}</p>
        <a
          href={contactMailto(t('report.subject'))}
          className="inline-block rounded-lg bg-custome-red px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700"
        >
          {t('report.action')}
        </a>
      </InfoSection>

      <InfoSection heading={t('process.heading')}>
        <p>{t('process.body')}</p>
      </InfoSection>

      <InfoSection heading={t('terms.heading')}>
        <p>{t('terms.body')}</p>
      </InfoSection>
    </InfoPage>
  );
}
