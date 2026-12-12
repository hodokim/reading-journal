import 'server-only';

export function oauthConfigured() {
  return Boolean(process.env.AUTH_SECRET && process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);
}

export function publisherConfig() {
  const { JOURNAL_OWNER_GITHUB_ID: ownerId, JOURNAL_GITHUB_REPOSITORY: repository,
    JOURNAL_GITHUB_TOKEN: token } = process.env;
  if (!ownerId || !/^\d+$/.test(ownerId) || !repository ||
      !/^[a-z\d-]+\/[a-z\d._-]+$/i.test(repository) || !token || process.env.VERCEL_ENV === 'preview') {
    return null;
  }
  return { ownerId, repository, token, branch: 'main' };
}

export type PublisherConfig = NonNullable<ReturnType<typeof publisherConfig>>;
