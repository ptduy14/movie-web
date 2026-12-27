export const REPO_URL = 'https://github.com/ptduy14/movie-web';
export const ISSUES_URL = `${REPO_URL}/issues`;

/** Public inbox for copyright reports and account deletion requests. */
export const CONTACT_EMAIL = 'phantanduy14@gmail.com';

export const contactMailto = (subject: string) =>
  `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
