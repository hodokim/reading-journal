import { expect, test } from '@playwright/test';

const title = '다시 읽으니 싱클레어의 망설임이 보였다';
const excerpt = '처음 읽었을 때는 데미안이 하는 말마다 밑줄을 그었다.';

for (const width of [390, 1440]) {
  test(`${width}px · 목록, 읽기, 키보드와 확대`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    await expect(page.locator('h1')).toHaveText(title);
    await expect(page.locator('#archive li')).toHaveCount(4);
    const intro = page.getByText(excerpt, { exact: false });
    await expect(intro).toBeInViewport({ ratio: 1 });
    for (let index = 0; index < 3; index++) await page.keyboard.press('Tab');
    await expect(page.locator('#latest-title')).toBeFocused();
    await expect(page.locator('#latest-title')).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/reviews/demian');
    await expect(page.locator('article h1')).toHaveText(title);
    await expect(page.locator('article p')).toHaveCount(5);

    await page.setViewportSize({ width: Math.max(195, width / 2), height: 422 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(Math.max(195, width / 2));
    await expect(page.locator('article h1')).toBeVisible();
    await page.setViewportSize({ width, height: 844 });

    await page.goto('/#archive');
    const row = page.locator('#link-walden');
    await row.focus();
    const scrollTop = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/reviews/walden');
    await page.locator('main').getByRole('link', { name: '글 목록', exact: true }).first().click();
    await expect(page).toHaveURL('/');
    await expect(row).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(scrollTop);
  });
}

test('직접 읽기, 검색 메타데이터, 사이트맵과 실제 404', async ({ browser, baseURL, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  const response = await page.goto('/reviews/demian');
  expect(response?.status()).toBe(200);
  await expect(page.locator('article h1')).toHaveText(title);
  await expect(page.locator('article p').first()).toContainText(excerpt);
  await expect(page).toHaveTitle(`${title} | 읽고 남긴 글`);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/reviews\/demian$/);
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /데미안/);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
  await expect(page.getByRole('link', { name: /이전 독후감/ })).toHaveAttribute('href', '/reviews/stroll');
  await page.locator('main').getByRole('link', { name: '글 목록', exact: true }).first().click();
  await expect(page).toHaveURL('/#archive');
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect(sitemap.match(/<loc>/g)).toHaveLength(6);
  expect(sitemap).toMatch(/<loc>https?:\/\/[^<]+\/reviews\/demian<\/loc>/);
  expect((await page.goto('/reviews/does-not-exist'))?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: '글을 찾을 수 없습니다' })).toBeVisible();
  await page.goto('/reviews/little-prince');
  await expect(page.getByRole('link', { name: /이전 독후감/ })).toHaveCount(0);
  await context.close();
});
