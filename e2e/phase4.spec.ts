import { expect, test } from '@playwright/test';

test.describe('Phase 4 3D hero, motion, and view transitions', () => {
  test('home hydrates hero island on idle and excludes three.js on tool pages', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const requestedUrls: string[] = [];
    page.on('request', (req) => requestedUrls.push(req.url()));

    await page.goto('/');
    // Hero island uses client:idle
    const heroIsland = page.locator('astro-island[client="idle"]');
    await expect(heroIsland).toHaveCount(1);

    // Navigate to 5-Letter helper via Astro view transitions while keeping dark theme
    await page.locator('header [data-theme-toggle]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const beforeToolCount = requestedUrls.length;
    await page.locator('nav[aria-label="Mobile navigation"] a[href="/five-letter/"]').click();
    await expect(page).toHaveURL(/\/five-letter\/$/);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

    const toolRequests = requestedUrls.slice(beforeToolCount);
    expect(toolRequests.some((u) => /three|HeroLensCanvas/i.test(u))).toBe(false);
  });

  test('prefers-reduced-motion disables animations and skips 3D WebGL mount', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 390, height: 844 });

    const requestedUrls: string[] = [];
    page.on('request', (req) => requestedUrls.push(req.url()));

    await page.goto('/');
    await page.waitForLoadState('networkidle');

    // Hero fallback remains rendered, no 3D canvas mounted
    await expect(page.locator('canvas')).toHaveCount(0);
    expect(requestedUrls.some((u) => /HeroLensCanvas/i.test(u))).toBe(false);

    // Result tiles appear without animation under reduced motion
    await page.getByLabel('Type up to 15 letters or ? for a blank tile').fill('retains');
    const firstWordBtn = page.locator('#len-7 button').first();
    await expect(firstWordBtn).toBeVisible();
    await expect(firstWordBtn).toHaveCSS('animation-name', 'none');
  });

  test('Save-Data skips loading 3D WebGL canvas', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'connection', {
        value: { saveData: true },
        configurable: true,
      });
    });
    const requestedUrls: string[] = [];
    page.on('request', (req) => requestedUrls.push(req.url()));

    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('canvas')).toHaveCount(0);
    expect(requestedUrls.some((u) => /HeroLensCanvas/i.test(u))).toBe(false);
  });
});
