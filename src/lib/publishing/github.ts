import 'server-only';
import type { PublisherConfig } from './config';

type PublishResult = { status: 'created' | 'existing'; commitSha: string } | { status: 'conflict' };

function requireSha(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-f0-9]{40}$/.test(value)) {
    throw new Error('GitHub did not return a commit SHA');
  }
  return value;
}

export async function publishReview(config: PublisherConfig, slug: string, source: string): Promise<PublishResult> {
  const base = `https://api.github.com/repos/${config.repository}`;
  const path = `content/reviews/${slug}.md`;
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${config.token}`,
    'Content-Type': 'application/json',
  };
  const request = (url: string, init?: RequestInit) => fetch(url, {
    ...init, headers, cache: 'no-store', signal: AbortSignal.timeout(10000),
  });

  async function findExisting(): Promise<PublishResult | null> {
    const reference = await request(`${base}/git/ref/heads/${config.branch}`);
    if (!reference.ok) throw new Error('GitHub branch lookup failed');
    const head = requireSha((await reference.json()).object?.sha);
    const response = await request(`${base}/contents/${path}?ref=${head}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('GitHub file lookup failed');
    const file = await response.json();
    if (file.type !== 'file' || file.encoding !== 'base64' || typeof file.content !== 'string' ||
        Buffer.from(file.content, 'base64').toString('utf8') !== source) {
      return { status: 'conflict' };
    }
    const query = new URLSearchParams({ path, sha: head, per_page: '1' });
    const commits = await request(`${base}/commits?${query}`);
    if (!commits.ok) throw new Error('GitHub commit lookup failed');
    return { status: 'existing', commitSha: requireSha((await commits.json())[0]?.sha) };
  }

  const existing = await findExisting();
  if (existing) return existing;

  const response = await request(`${base}/contents/${path}`, {
    method: 'PUT',
    body: JSON.stringify({
      message: `Publish review: ${slug}`,
      branch: config.branch,
      content: Buffer.from(source, 'utf8').toString('base64'),
    }),
  });
  if (response.status === 201) {
    return { status: 'created', commitSha: requireSha((await response.json()).commit?.sha) };
  }
  if (response.status === 409 || response.status === 422) {
    const concurrent = await findExisting();
    if (concurrent) return concurrent;
  }
  throw new Error(`GitHub publish failed with status ${response.status}`);
}
