export const siteName = '읽고 남긴 글';
export const siteDescription = '어떤 책을 읽었고 무슨 생각을 했는지 남겨 두는 개인 독서 기록장.';

const configuredOrigin = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl = new URL(
  process.env.SITE_URL ||
  (configuredOrigin ? `https://${configuredOrigin}` : 'http://localhost:3000'),
);
export const indexable = Boolean(configuredOrigin) && process.env.VERCEL_ENV !== 'preview';
