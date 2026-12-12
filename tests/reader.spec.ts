import { expect, test } from '@playwright/test';

const emptyMessage = '아직 등록된 독후감이 없습니다.';

for (const width of [390, 1440]) {
  test(`${width}px · 홈, 키보드 이동, 확대`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await expect(page.locator('main h1')).toBeVisible();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    const archiveLink = page.getByRole('link', { name: '글 목록', exact: true });
    await expect(archiveLink).toBeFocused();
    await expect(archiveLink).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/#archive');
    await expect(page.locator('#archive')).toBeVisible();

    await page.setViewportSize({ width: width / 2, height: 422 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width / 2);

    const latest = page.locator('#latest-title');
    if (!(await latest.count())) {
      await expect(page.locator('main h1')).toHaveText(emptyMessage);
      await expect(page.locator('main a[href^="/reviews/"]')).toHaveCount(0);
      return;
    }

    const title = await latest.innerText();
    await latest.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/reviews\/[^/]+$/);
    await expect(page.locator('article h1')).toHaveText(title);
    await expect(page.locator('article p').first()).toBeVisible();
    await page.locator('main').getByRole('link', { name: '글 목록', exact: true }).first().click();
    await expect(page).toHaveURL('/');
    await expect(latest).toBeFocused();
  });
}

test('자바스크립트 없는 HTML, 검색 메타데이터, 사이트맵과 실제 404', async ({ browser, baseURL, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  expect((await page.goto('/'))?.status()).toBe(200);
  await expect(page).toHaveTitle('읽고 남긴 글');
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /독서 기록장/);
  const canonical = await page.locator('link[rel=canonical]').getAttribute('href');
  expect(new URL(canonical ?? '').pathname).toBe('/');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBeTruthy();
  const locations = Array.from((await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => new URL(url));
  expect(locations.map(({ pathname }) => pathname)).toContain('/');

  const latest = page.locator('#latest-title');
  if (await latest.count()) {
    const url = await latest.getAttribute('href');
    expect(locations.map(({ pathname }) => pathname)).toContain(url);
    const title = await latest.innerText();
    await latest.click();
    await expect(page.locator('article h1')).toHaveText(title);
    await expect(page.locator('article p').first()).toBeVisible();
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
    await page.locator('main').getByRole('link', { name: '글 목록', exact: true }).first().click();
    await expect(page).toHaveURL('/#archive');
  } else {
    await expect(page.locator('main h1')).toHaveText(emptyMessage);
    expect(locations).toHaveLength(1);
  }
  expect((await page.goto('/reviews/does-not-exist'))?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: '글을 찾을 수 없습니다' })).toBeVisible();
  await context.close();
});
