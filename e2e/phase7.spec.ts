import { expect, test } from '@playwright/test';

test.describe('Phase 7 PWA offline support, install prompt, and pattern JS budget', () => {
  test('manifest and service worker precache word files for offline tool queries', async ({
    context,
    page,
    request,
  }) => {
    const manifestResp = await request.get('/manifest.webmanifest');
    expect(manifestResp.status()).toBe(200);
    expect(manifestResp.headers()['content-type']).toContain('application/manifest+json');
    const manifest = await manifestResp.json();
    expect(manifest.name).toBe('LetterLoupe');
    expect(manifest.short_name).toBe('LetterLoupe');
    expect(manifest.theme_color).toBe('#3346E8');
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i: { sizes: string }) => i.sizes === '512x512')).toBe(true);
    expect(
      manifest.icons.some((i: { purpose?: string }) => i.purpose?.includes('maskable'))
    ).toBe(true);

    await page.goto('/');
    // Wait until Workbox service worker registers and activates
    await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return;
      const reg = await navigator.serviceWorker.ready;
      const sw = reg.active || reg.installing || reg.waiting;
      if (sw && sw.state !== 'activated') {
        await new Promise<void>((resolve) => {
          sw.addEventListener('statechange', () => {
            if (sw.state === 'activated') resolve();
          });
        });
      }
    });

    // Verify sw.js did NOT precache words/*.txt or HeroLensCanvas on initial load
    const initialCached = await page.evaluate(async () => {
      const keys = await caches.keys();
      const urls: string[] = [];
      for (const k of keys) {
        const cache = await caches.open(k);
        const reqs = await cache.keys();
        for (const r of reqs) {
          urls.push(new URL(r.url).pathname);
        }
      }
      return urls;
    });
    expect(initialCached.some((u) => u.includes('/words/'))).toBe(false);
    expect(initialCached.some((u) => /HeroLensCanvas/i.test(u))).toBe(false);

    // Use Unscramble and 5-Letter once online so their word files cache runtime-first
    await page.getByLabel('Type up to 15 letters or ? for a blank tile').fill('retains');
    await expect(page.getByRole('heading', { name: '237 words from RETAINS' })).toBeVisible();

    await page.goto('/five-letter/');
    await expect(page.locator('[data-tool="five-letter"][data-ready="true"]')).toBeVisible();
    await page.keyboard.type('crane');
    await page.locator('.helper-tile[data-row="0"][data-col="1"]').click();
    await page.locator('.helper-tile[data-row="0"][data-col="2"]').click();
    await page.locator('.helper-tile[data-row="0"][data-col="2"]').click();
    await expect(page.getByText('38 possible answers')).toBeVisible();

    const runtimeCachedWords = await page.evaluate(async () => {
      const keys = await caches.keys();
      const matched: string[] = [];
      for (const k of keys) {
        const cache = await caches.open(k);
        const reqs = await cache.keys();
        for (const r of reqs) {
          if (r.url.includes('/words/')) matched.push(new URL(r.url).pathname);
        }
      }
      return matched;
    });
    expect(runtimeCachedWords).toContain('/words/5.txt');
    expect(runtimeCachedWords).toContain('/words/7.txt');

    // Go offline and verify Unscramble & 5-Letter tools still run cleanly after one use
    await context.setOffline(true);
    await page.goto('/');
    await page.getByLabel('Type up to 15 letters or ? for a blank tile').fill('retains');
    await expect(page.getByRole('heading', { name: '237 words from RETAINS' })).toBeVisible();

    await page.goto('/five-letter/');
    await expect(page.locator('[data-tool="five-letter"][data-ready="true"]')).toBeVisible();
    await page.keyboard.type('crane');
    await page.locator('.helper-tile[data-row="0"][data-col="1"]').click();
    await page.locator('.helper-tile[data-row="0"][data-col="2"]').click();
    await page.locator('.helper-tile[data-row="0"][data-col="2"]').click();
    await expect(page.getByText('38 possible answers')).toBeVisible();

    await context.setOffline(false);
  });

  test('pattern pages load strictly < 100 KB of JavaScript and More handles beforeinstallprompt', async ({
    page,
  }) => {
    let totalJsBytes = 0;
    page.on('response', async (resp) => {
      if (resp.request().resourceType() === 'script') {
        const url = resp.url();
        if (!url.startsWith('http://127.0.0.1') && !url.startsWith('http://localhost')) {
          return;
        }
        const body = await resp.body().catch(() => null);
        if (body) totalJsBytes += body.byteLength;
      }
    });

    await page.goto('/words/5-letter/starting-with-a/', { waitUntil: 'networkidle' });
    expect(totalJsBytes).toBeLessThan(100 * 1024);

    // InstallAppCard reveals Install app ONLY after beforeinstallprompt fires
    await page.addInitScript(() => {
      window.addEventListener('load', () => {
        const ev = new Event('beforeinstallprompt') as Event & {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: string; platform: string }>;
        };
        ev.prompt = async () => {};
        ev.userChoice = Promise.resolve({ outcome: 'dismissed', platform: 'web' });
        setTimeout(() => window.dispatchEvent(ev), 50);
      });
    });
    await page.goto('/more/');
    await expect(page.getByRole('button', { name: 'Install app' })).toBeVisible();
  });
});
