import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { InfoPage, InfoSection } from '@/components/info/info-page';
import { CONTACT_EMAIL, contactMailto } from 'constants/links';

const SECTIONS = ['account', 'device', 'analytics', 'thirdParty'] as const;

interface PageParams {
  params: { locale: string };
}

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: 'infoPages.privacy' });
  return { title: `${t('title')} | MovieX`, description: t('intro') };
}

export default async function PrivacyPage({ params }: PageParams) {
  setRequestLocale(params.locale);
  const t = await getTranslations({ locale: params.locale, namespace: 'infoPages.privacy' });

  return (
    <InfoPage title={t('title')} intro={t('intro')}>
      {SECTIONS.map((key) => (
        <InfoSection key={key} heading={t(`${key}.heading`)}>
          <p>{t(`${key}.body`)}</p>
        </InfoSection>
      ))}

      <InfoSection heading={t('deletion.heading')}>
        <p>
          {t.rich('deletion.body', {
            address: CONTACT_EMAIL,
            email: (chunks) => (
              <a
                href={contactMailto(t('deletion.subject'))}
                className="text-white underline underline-offset-4"
              >
                {chunks}
              </a>
            ),
          })}
        </p>
      </InfoSection>
    </InfoPage>
  );
}
