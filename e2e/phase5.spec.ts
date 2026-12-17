import { expect, test } from '@playwright/test';

test.describe('Phase 5 pattern pages (programmatic SEO)', () => {
  test('renders full word list and FAQs statically before JavaScript runs', async ({ browser }) => {
    const ctx = await browser.newContext({
      javaScriptEnabled: false,
      viewport: { width: 390, height: 844 },
    });
    const page = await ctx.newPage();

    await page.goto('/words/5-letter/starting-with-a/');
    await expect(page.locator('h1')).toHaveText('5-letter words starting with A');
    await expect(page.locator('header p')).toContainText(
      'There are 497 five-letter words starting with A.'
    );
    await expect(page.locator('[data-az-view] button')).toHaveCount(497);
    await expect(
      page.locator('section[aria-label="Frequently asked questions"] article')
    ).toHaveCount(3);
    await expect(page.locator('nav[aria-label="Breadcrumb"] a[href="/words/5-letter/"]')).toBeVisible();

    await ctx.close();
  });

  test('supports filters, Common sort toggle, copy toast, Finder handoff, and skips WebGL', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const requestedUrls: string[] = [];
    page.on('request', (req) => requestedUrls.push(req.url()));

    await page.goto('/words/5-letter/starting-with-a/');
    await expect(page.locator('canvas')).toHaveCount(0);
    expect(requestedUrls.some((u) => /three|HeroLensCanvas/i.test(u))).toBe(false);

    // Filter by ending in R
    await page.getByLabel('Ends with').fill('R');
    await expect(page.locator('[data-match-count]')).not.toContainText('Showing 497 of 497');

    // Toggle Common first
    await page.getByRole('button', { name: 'Common first' }).click();
    await expect(page.locator('[data-common-view] button').first()).toBeVisible();

    // Tap first word -> shows copy toast
    const firstCommon = page.locator('[data-common-view] button').first();
    const wordText = (await firstCommon.textContent())?.trim() ?? '';
    await firstCommon.click();
    await expect(page.locator('[data-copy-toast]')).toContainText(`Copied ${wordText}`);

    // Open in Finder preserves pattern
    await page.getByRole('link', { name: 'Open in Finder' }).click();
    await expect(page).toHaveURL(/\/finder\/\?length=5&starts=A$/);
    await expect(page.getByText('497 words found')).toBeVisible();

    // Hubs load cleanly
    await page.goto('/words/');
    await expect(page.locator('h1')).toContainText('Word lists');
    await page.goto('/words/5-letter/');
    await expect(page.locator('h1')).toHaveText('5-letter word lists');
  });

  test('renders 1,000 most common words first on lists over 2,000 words and expands on click', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/words/8-letter/containing-e/');

    await expect(page.locator('h1')).toHaveText('8-letter words containing E');
    await expect(page.locator('[data-az-view] button')).toHaveCount(1000);

    const loadAllBtn = page.locator('[data-load-all-words]');
    await expect(loadAllBtn).toBeVisible();
    await expect(loadAllBtn).toContainText(/Show all [\d,]+ words/);
    await loadAllBtn.click();

    await expect(loadAllBtn).toHaveCount(0);
    const totalCount = await page.locator('[data-az-view] button').count();
    expect(totalCount).toBeGreaterThan(2000);
    await expect(page.locator('[data-match-count]')).toContainText(
      `Showing ${totalCount.toLocaleString('en-US')} of ${totalCount.toLocaleString('en-US')}`
    );
  });
});
