import { auth } from '@/auth';
import { isJournalOwner, oauthConfigured, publisherSetup } from '@/lib/publishing/config';
import { readDraft, serializeDraft } from '@/lib/publishing/draft';
import { publishReview } from '@/lib/publishing/github';
import { siteUrl } from '../../site';

export const maxDuration = 60;

export async function POST(request: Request) {
  const reply = (data: object, status: number) => Response.json(data, {
    status, headers: { 'Cache-Control': 'no-store' },
  });
  if (!oauthConfigured()) return reply({ message: '작성자 로그인이 아직 설정되지 않았습니다.' }, 503);

  const session = await auth();
  if (!session) return reply({ message: 'GitHub로 로그인해 주세요.' }, 401);
  if (!isJournalOwner(session.githubUserId) || request.headers.get('origin') !== siteUrl.origin) {
    return reply({ message: '이 요청에는 발행 권한이 없습니다.' }, 403);
  }
  const setup = publisherSetup();
  if ('message' in setup) return reply({ message: setup.message }, 503);
  if (request.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json') {
    return reply({ message: '요청 형식이 올바르지 않습니다.' }, 400);
  }
  const draft = serializeDraft(await readDraft(request).catch(() => null));
  if ('errors' in draft) {
    return reply({ message: '입력 내용을 확인해 주세요.', errors: draft.errors }, 400);
  }
  try {
    const result = await publishReview(setup.config, draft.slug, draft.source);
    if (result.status === 'conflict') {
      const message = '이미 사용 중인 주소입니다. 다른 주소를 입력해 주세요.';
      return reply({ message, errors: { slug: message } }, 409);
    }
    return reply({ slug: draft.slug, commitSha: result.commitSha }, result.status === 'created' ? 201 : 200);
  } catch (error) {
    console.error('Review publication failed', error instanceof Error ? error.message : 'Unknown error');
    return reply({ message: '저장 결과를 확인하지 못했습니다. 같은 내용으로 다시 시도해 주세요.' }, 502);
  }
}
