import { expect, test } from '@playwright/test';

const ROUTES = ['/', '/five-letter/', '/finder/', '/more/'];

test.describe('Phase 1 layout shell at 390px and 1280px', () => {
  test('mobile 390x844 shell has top bar, 4-tab bottom bar, 16px side padding, safe-area inset, and >=48px targets', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of ROUTES) {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));

      await page.goto(route);

      // Single H1 per page
      await expect(page.locator('h1')).toHaveCount(1);

      // Viewport cover meta
      const viewportContent = await page.locator('meta[name="viewport"]').getAttribute('content');
      expect(viewportContent).toContain('viewport-fit=cover');

      // No horizontal overflow
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      );
      expect(overflow).toBe(true);

      // Top bar visible with logo and theme button >= 48px
      const header = page.locator('header').first();
      await expect(header).toBeVisible();
      const logoLink = header.locator('a[href="/"]');
      await expect(logoLink).toBeVisible();
      const logoBox = await logoLink.boundingBox();
      expect(logoBox?.height).toBeGreaterThanOrEqual(48);

      const themeBtn = header.locator('[data-theme-toggle]');
      await expect(themeBtn).toBeVisible();
      const themeBox = await themeBtn.boundingBox();
      expect(themeBox?.width).toBeGreaterThanOrEqual(48);
      expect(themeBox?.height).toBeGreaterThanOrEqual(48);

      // Main 16px side padding
      const padding = await page.locator('main').evaluate((el) => {
        const s = getComputedStyle(el);
        return { left: s.paddingLeft, right: s.paddingRight };
      });
      expect(padding.left).toBe('16px');
      expect(padding.right).toBe('16px');

      // Bottom tab bar with 4 items >= 48px height and safe-area padding
      const mobileNav = page.locator('nav[aria-label="Mobile navigation"]');
      await expect(mobileNav).toBeVisible();
      const tabs = mobileNav.locator('a');
      await expect(tabs).toHaveCount(4);
      const labels = await tabs.allInnerTexts();
      expect(labels.map((s) => s.replace(/\s+/g, ' ').trim())).toEqual([
        'Unscramble',
        '5-Letter',
        'Finder',
        'More tools',
      ]);

      for (let i = 0; i < 4; i++) {
        const box = await tabs.nth(i).boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(48);
      }

      // Desktop sidebar hidden on mobile
      const desktopSidebar = page.locator('aside').first();
      await expect(desktopSidebar).toBeHidden();

      expect(errors).toEqual([]);
    }
  });

  test('theme toggle and More System/Light/Dark control set data-theme on html', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/more/');

    const html = page.locator('html');
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(html).toHaveAttribute('data-theme', 'dark');

    const darkBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(darkBg).toBe('rgb(15, 14, 38)'); // #0F0E26

    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');

    const lightBg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(lightBg).toBe('rgb(255, 255, 255)'); // #FFFFFF

    await page.getByRole('button', { name: 'System', exact: true }).click();
    await expect(html).not.toHaveAttribute('data-theme', /.+/);
  });

  test('desktop 1280x800 shell shows left sidebar, hides mobile chrome, and captures verification screenshots', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');

    const sidebar = page.locator('aside').first();
    await expect(sidebar).toBeVisible();
    const sidebarBox = await sidebar.boundingBox();
    expect(sidebarBox?.width).toBeCloseTo(256, 0);

    await expect(page.locator('nav[aria-label="Mobile navigation"]')).toBeHidden();
    await expect(page.locator('header').first()).toBeHidden();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    );
    expect(overflow).toBe(true);

    const scratch = 'C:/Users/USER/.gemini/antigravity/brain/ce9944d6-f7ab-4048-8be7-849490d8a92d/scratch';
    await page.screenshot({ path: `${scratch}/shell-desktop-1280.png`, fullPage: false });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.screenshot({ path: `${scratch}/shell-mobile-390-light.png`, fullPage: false });

    await page.locator('header [data-theme-toggle]').click();
    await expect
      .poll(() =>
        page
          .locator('main a[href="/five-letter/"]')
          .first()
          .evaluate((el) => getComputedStyle(el).backgroundColor)
      )
      .toBe('rgb(27, 26, 61)'); // #1B1A3D
    await page.screenshot({ path: `${scratch}/shell-mobile-390-dark.png`, fullPage: false });
  });
});
