import { expect, test } from '@playwright/test';

test.describe('Phase 6 SEO, info pages, and footer navigation', () => {
  test('info pages, footer links, OG images, and 404 work at 390px', async ({ page, request }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // Footer links reach info pages without orphans
    await page.goto('/');
    await page.locator('footer a[href="/about/"]').click();
    await expect(page).toHaveURL(/\/about\/$/);
    await expect(page.locator('h1')).toHaveText('About LetterLoupe');
    await expect(page.locator('a[href="/words/ranks.txt"]')).toBeVisible();

    for (const route of ['/contact/', '/privacy/', '/terms/']) {
      await page.goto(route);
      await expect(page.locator('h1')).toHaveCount(1);
      const canon = await page.locator('link[rel="canonical"]').getAttribute('href');
      expect(canon).toBe(`https://letterloupe.pages.dev${route}`);
    }

    // 404 page shows helpful navigation links
    await page.goto('/does-not-exist/');
    await expect(page.locator('h1')).toContainText("find that page");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);

    // Static SEO assets & OG PNGs return HTTP 200
    for (const asset of [
      '/robots.txt',
      '/llms.txt',
      '/sitemap-index.xml',
      '/sitemap-tools-0.xml',
      '/sitemap-patterns-0.xml',
      '/og/home.png',
      '/og/pattern.png',
      '/og/5-letter-starting-with-a.png',
      '/word-stats.csv',
      '/ads.txt',
    ]) {
      const resp = await request.get(asset);
      expect(resp.status(), asset).toBe(200);
    }
  });
});
