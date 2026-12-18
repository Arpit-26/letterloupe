import { expect, test } from '@playwright/test';

const adsEnabledBuild = process.env.PUBLIC_ADS_ENABLED === 'true';

test.describe('Phase 6 AdSense slots (switchable off/on)', () => {
  test('hides all ad slots and AdSense scripts when PUBLIC_ADS_ENABLED is unset', async ({
    page,
    request,
  }) => {
    test.skip(adsEnabledBuild, 'Only runs on default ads-off build');
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of ['/', '/five-letter/', '/words/5-letter/starting-with-a/', '/words/8-letter/containing-e/']) {
      await page.goto(route);
      await expect(page.getByText('Advertisements')).toHaveCount(0);
      await expect(page.locator('[data-ad-wrapper]')).toHaveCount(0);
      await expect(
        page.locator('head script[src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2329265962864569"]')
      ).toHaveCount(1);
    }

    const adsTxt = await request.get('/ads.txt');
    expect(adsTxt.status()).toBe(200);
    expect((await adsTxt.text()).trim()).toBe(
      'google.com, pub-2329265962864569, DIRECT, f08c47fec0942fa0'
    );
  });

  test('verifies AdSense script, ads.txt, placement, reserved height, 32px clearance, and 1-push guard when enabled', async ({
    page,
    request,
  }) => {
    test.skip(!adsEnabledBuild, 'Runs during PUBLIC_ADS_ENABLED=true verification');

    const adsTxt = await request.get('/ads.txt');
    expect(adsTxt.status()).toBe(200);
    expect((await adsTxt.text()).trim()).toBe(
      'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0'
    );

    await page.route('https://pagead2.googlesyndication.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/javascript',
        body: 'window.adsbygoogle = window.adsbygoogle || [];',
      });
    });

    await page.addInitScript(() => {
      const calls: number[] = [];
      (window as unknown as { __pushCalls: number[] }).__pushCalls = calls;
      const arr: unknown[] = [];
      arr.push = (...args: unknown[]) => {
        calls.push(calls.length + 1);
        return Array.prototype.push.apply(arr, args);
      };
      (window as unknown as { adsbygoogle: unknown[] }).adsbygoogle = arr;
    });

    // 1. Mobile 390x844: Home below Popular lists + Unscramble after-6 and after-4 (no re-push on new search)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(
      page.locator('head script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456"]')
    ).toHaveCount(1);

    const homeSlot = page.locator('aside[data-ad-slot-name="home-below-popular"]');
    await expect(homeSlot).toBeVisible();
    const homeBox = await homeSlot.locator('ins.adsbygoogle').boundingBox();
    expect(homeBox && homeBox.height >= 280).toBe(true);
    const wrapperStyle = await homeSlot.locator('> div').first().getAttribute('style');
    expect(wrapperStyle).toContain('min-height');
    expect(wrapperStyle).toContain('280px');

    await page.getByLabel('Type up to 15 letters or ? for a blank tile').fill('RETAINS');
    await expect(page.locator('#len-6')).toBeVisible();
    await expect(page.locator('#len-4')).toBeVisible();

    const after6 = page.locator('aside[data-ad-slot-name="unscramble-after-6"]');
    const after4 = page.locator('aside[data-ad-slot-name="unscramble-after-4"]');
    await expect(after6).toBeVisible();
    await expect(after4).toBeVisible();

    const len6Box = await page.locator('#len-6').boundingBox();
    const after6Box = await after6.boundingBox();
    expect(after6Box!.y - (len6Box!.y + len6Box!.height)).toBeGreaterThanOrEqual(32);

    const pushesFirst = await page.evaluate(
      () => (window as unknown as { __pushCalls: number[] }).__pushCalls.length
    );
    await page.getByLabel('Type up to 15 letters or ? for a blank tile').fill('ARTISTE');
    await expect(page.locator('#len-6')).toBeVisible();
    const pushesSecond = await page.evaluate(
      () => (window as unknown as { __pushCalls: number[] }).__pushCalls.length
    );
    expect(pushesSecond).toBe(pushesFirst);

    // 2. 5-Letter helper: below answers card, never between grid and keyboard
    await page.goto('/five-letter/');
    await expect(page.locator('[data-tool="five-letter"][data-ready="true"]')).toBeVisible();
    const gridBox = await page
      .locator('section[aria-label="Guess grid and keyboard"] .grid-cols-5')
      .first()
      .boundingBox();
    const kbBox = await page.locator('[aria-label="Letter keyboard"]').boundingBox();
    const fiveSlotBox = await page
      .locator('aside[data-ad-slot-name="five-letter-below-answers"]')
      .boundingBox();
    expect(fiveSlotBox!.y).toBeGreaterThan(kbBox!.y + kbBox!.height - 1);
    expect(fiveSlotBox!.y).toBeGreaterThan(gridBox!.y);

    // 3. Large word list > 2,000 words: after-intro, mid-list, and after-list
    await page.goto('/words/8-letter/containing-e/');
    await expect(page.locator('aside[data-ad-slot-name="pattern-after-intro"]')).toBeVisible();
    await expect(page.locator('aside[data-ad-slot-name="pattern-mid-list"]')).toBeVisible();
    await expect(page.locator('aside[data-ad-slot-name="pattern-after-list"]')).toBeVisible();

    // 4. Desktop sidebar 1280x800: 300x600 on results/pattern pages
    await page.setViewportSize({ width: 1280, height: 800 });
    const desktopSidebarIns = page
      .locator('aside[data-ad-slot-name="pattern-sidebar"] ins.adsbygoogle')
      .first();
    await expect(desktopSidebarIns).toBeVisible();
    const tallBox = await desktopSidebarIns.boundingBox();
    expect(tallBox?.width).toBe(300);
    expect(tallBox?.height).toBe(600);

    // 5. Excluded pages have zero slots
    for (const noAdRoute of ['/about/', '/contact/', '/privacy/', '/terms/', '/more/']) {
      await page.goto(noAdRoute);
      await expect(page.locator('ins.adsbygoogle')).toHaveCount(0);
      await expect(page.getByText('Advertisements')).toHaveCount(0);
    }
  });
});
