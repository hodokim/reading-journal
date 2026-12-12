import { expect, test, type BrowserContext } from '@playwright/test';
import { encode } from 'next-auth/jwt';

const origin = 'http://localhost:3147';
const secret = 'local-playwright-auth-secret-for-testing-only';
const cookieName = 'authjs.session-token';
const originHeaders = { Origin: origin };
const draft = {
  bookTitle: '테스트 책', author: '테스트 저자', title: '테스트 독후감', slug: 'api-check',
  publishedAt: '2026-12-12', summary: '검색 요약', body: '첫 문단입니다.\n\n두 번째 문단입니다.',
};

async function signInForTest(context: BrowserContext, githubUserId: string) {
  const value = await encode({ token: { githubUserId }, secret, salt: cookieName });
  await context.addCookies([{ name: cookieName, value, url: origin, httpOnly: true }]);
}

test('로그인 전·다른 계정·다른 출처에서는 발행할 수 없다', async ({ context, page }) => {
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: '글쓰기' }).click();
  await expect(page).toHaveURL('/admin/write');
  await expect(page.getByRole('button', { name: 'GitHub로 로그인' })).toBeVisible();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
  const signup = await context.request.post('/api/reviews', { data: draft, headers: originHeaders });
  expect(signup.status()).toBe(401);
  await signInForTest(context, '99999999');
  await page.reload();
  await expect(page.locator('main').getByRole('alert')).toContainText('작성 권한이 없습니다');
  expect((await context.request.post('/api/reviews', { data: draft, headers: originHeaders })).status()).toBe(403);
  await signInForTest(context, '12345678');
  expect((await context.request.post('/api/reviews', { data: draft, headers: { Origin: 'https://other.example' } })).status()).toBe(403);
});

test('날짜 검증과 동시 발행·중복·응답 유실 처리', async ({ context }) => {
  await signInForTest(context, '12345678');
  const submit = (data: typeof draft) => context.request.post('/api/reviews', { data, headers: originHeaders });
  const invalid = await submit({ ...draft, publishedAt: '2026-02-30' });
  expect(invalid.status()).toBe(400);
  expect((await invalid.json()).errors.publishedAt).toContain('실제 날짜');
  const concurrent = await Promise.all([submit(draft), submit(draft)]);
  expect(concurrent.map(response => response.status()).sort()).toEqual([200, 201]);
  expect(await concurrent[0].json()).toEqual(await concurrent[1].json());
  expect((await submit({ ...draft, body: '다른 글' })).status()).toBe(409);
  const retry = { ...draft, slug: 'lost-response', body: '## ddd' };
  expect((await submit(retry)).status()).toBe(502);
  expect((await submit(retry)).status()).toBe(200);
});

test('모바일에서 입력 오류를 고치고 저장과 사이트 반영을 구분한다', async ({ context, page }) => {
  await signInForTest(context, '12345678');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/admin/write');
  await page.getByLabel('책 이름').fill(draft.bookTitle);
  await page.getByLabel('책 저자').fill(draft.author);
  await page.getByLabel('독후감 제목').fill(draft.title);
  await page.getByLabel('영구 주소').fill('Invalid');
  await page.getByLabel('검색용 요약').fill(draft.summary);
  const markdown = '## ddd\n\n**굵은 글씨**\n\n- 목록';
  await page.getByLabel('마크다운 본문').fill(markdown);
  const preview = page.getByRole('region', { name: '본문 미리보기' });
  await expect(preview.getByRole('heading', { level: 2, name: 'ddd' })).toBeVisible();
  await expect(preview.locator('strong')).toHaveText('굵은 글씨');
  await expect(preview.getByRole('listitem')).toHaveText('목록');
  await page.getByRole('button', { name: '발행', exact: true }).click();
  await expect(page.getByLabel('영구 주소')).toBeFocused();
  await expect(page.getByLabel('영구 주소')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('마크다운 본문')).toHaveValue(markdown);

  let deployed = false;
  await page.route('**/reviews/ui-check', route => route.fulfill(deployed ? {
    status: 200, contentType: 'text/html',
    body: `<link rel="canonical" href="${origin}/reviews/ui-check"><article><h1>테스트 독후감</h1></article>`,
  } : { status: 404 }));
  await page.getByLabel('영구 주소').fill('ui-check');
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect(page.getByRole('status')).toContainText('사이트 반영 대기');
  deployed = true;
  await expect(page.getByRole('status').getByRole('link', { name: '독후감 읽기' })).toHaveAttribute(
    'href', origin + '/reviews/ui-check', { timeout: 8000 },
  );
});
