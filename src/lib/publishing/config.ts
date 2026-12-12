import 'server-only';

export function oauthConfigured() {
  return Boolean(process.env.AUTH_SECRET && process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET);
}

export function isJournalOwner(githubUserId: string | undefined) {
  const ownerId = process.env.JOURNAL_OWNER_GITHUB_ID?.trim() || '57591576';
  return /^\d+$/.test(ownerId) && githubUserId === ownerId;
}

export type PublisherConfig = { repository: string; token: string; branch: string };

export function publisherSetup(): { config: PublisherConfig } | { message: string } {
  const repository = process.env.JOURNAL_GITHUB_REPOSITORY?.trim() || 'hodokim/reading-journal';
  const token = process.env.JOURNAL_GITHUB_TOKEN?.trim();
  if (process.env.VERCEL_ENV === 'preview') {
    return { message: '미리보기에서는 발행할 수 없습니다. 운영 사이트에서 발행해 주세요.' };
  }
  if (!/^[a-z\d-]+\/[a-z\d._-]+$/i.test(repository)) {
    return { message: 'JOURNAL_GITHUB_REPOSITORY를 소유자/저장소 형식으로 설정해 주세요.' };
  }
  if (!token) {
    return { message: '글은 작성할 수 있습니다. 발행하려면 Vercel Production에 JOURNAL_GITHUB_TOKEN을 등록하고 재배포해 주세요.' };
  }
  return { config: { repository, token, branch: 'main' } };
}
