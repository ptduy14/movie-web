'use client';

import { useTranslations } from 'next-intl';
import { FaGithub } from 'react-icons/fa';
import { IoHelpCircle, IoMail } from 'react-icons/io5';
import { CONTACT_EMAIL, contactMailto, ISSUES_URL } from 'constants/links';

const FAQ = ['1', '2', '3'] as const;

export default function SupportContact() {
  const t = useTranslations('profile.support');

  const channels = [
    { key: 'issues', Icon: FaGithub, href: ISSUES_URL },
    { key: 'email', Icon: IoMail, href: contactMailto(t('email.subject')) },
  ] as const;

  return (
    <div>
      <div className="flex items-center space-x-3 mb-6">
        <IoHelpCircle className="text-custome-red" size={24} />
        <h2 className="text-xl font-semibold text-white">{t('heading')}</h2>
      </div>

      <p className="text-gray-400 mb-6">{t('intro')}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {channels.map(({ key, Icon, href }) => (
          <div
            key={key}
            className="flex flex-col bg-gray-800/30 border border-gray-600 rounded-lg p-6"
          >
            <div className="flex items-center space-x-3 mb-3">
              <Icon className="text-gray-300" size={22} aria-hidden="true" />
              <h3 className="text-white font-medium">{t(`${key}.title`)}</h3>
            </div>
            <p className="text-gray-400 text-sm mb-4">{t(`${key}.description`)}</p>
            {key === 'email' && (
              <p className="text-gray-300 text-sm mb-4 break-all">{CONTACT_EMAIL}</p>
            )}
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-auto w-full px-4 py-2 bg-custome-red text-white text-center rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
            >
              {t(`${key}.action`)}
            </a>
          </div>
        ))}
      </div>

      <div className="border-t border-gray-700 pt-6">
        <h3 className="text-white font-medium mb-4">{t('faq.heading')}</h3>
        <div className="space-y-4">
          {FAQ.map((n) => (
            <div key={n} className="bg-gray-800/30 border border-gray-600 rounded-lg p-4">
              <h4 className="text-white font-medium mb-2">{t(`faq.q${n}`)}</h4>
              <p className="text-gray-400 text-sm">{t(`faq.a${n}`, { email: CONTACT_EMAIL })}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
