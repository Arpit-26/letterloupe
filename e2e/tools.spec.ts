import { expect, test } from '@playwright/test';

const SCRATCH = 'C:/Users/USER/.gemini/antigravity/brain/ce9944d6-f7ab-4048-8be7-849490d8a92d/scratch';

test.describe('Phase 3 tools UI at 390x844', () => {
  test.beforeEach(async ({ context, page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('Unscramble: typing RETAINS, blanks, input sanitization, sort, copy toast, and ad slot position', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/');

    const input = page.getByLabel('Type up to 15 letters or ? for a blank tile');
    await expect(input).toBeVisible();

    // Type RETAINS and verify live Web Worker results
    await input.fill('retains');
    await expect(page.getByRole('heading', { name: '237 words from RETAINS' })).toBeVisible();

    // Verify sort switch between Common first and A to Z
    const firstSevenLetterWord = page.locator('#len-7 button').first();
    await expect(firstSevenLetterWord).toContainText('RETAINS');

    await page.getByRole('button', { name: 'A to Z' }).click();
    await expect(firstSevenLetterWord).toContainText('ANESTRI');

    // Tap word to copy and verify toast + clipboard
    await firstSevenLetterWord.click();
    await expect(page.getByRole('status')).toContainText('Copied ANESTRI');
    const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboardText).toBe('ANESTRI');

    // When PUBLIC_ADS_ENABLED is unset, no "Advertisements" label or ad box renders
    await expect(page.getByText('Advertisements')).toHaveCount(0);
    await expect(page.locator('#len-3')).toBeVisible();

    await page.screenshot({ path: `${SCRATCH}/phase3-unscramble-390.png`, fullPage: false });

    // Blank wildcard key and sanitization (max 2 '?' and drops digits/punctuation)
    await input.fill('re1tai?n?s?!');
    await expect(input).toHaveValue('RETAI?N?S');

    await input.fill('RETAIN');
    await page.getByRole('button', { name: /Add blank wildcard tile/i }).click();
    await expect(input).toHaveValue('RETAIN?');
    await expect(page.locator('#len-7')).toContainText('TRAINER');

    // No-results state
    await input.fill('ZZZZZZ');
    await expect(page.getByText('No words found from ZZZZZZ')).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('5-Letter helper: physical keyboard, color cycle, repeated/CRANE results, and copy toast', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    await page.goto('/five-letter/');
    await expect(page.locator('[data-tool="five-letter"]')).toHaveAttribute('data-ready', 'true');

    // Type CRANE on physical keyboard
    await page.keyboard.type('crane');
    await expect(page.locator('.helper-tile')).toHaveCount(5);

    // Cycle R once (miss -> right) and A twice (miss -> right -> wrong)
    const tileR = page.locator('.helper-tile[data-row="0"][data-col="1"]');
    const tileA = page.locator('.helper-tile[data-row="0"][data-col="2"]');

    await expect(tileR).toHaveAttribute('data-state', 'miss');
    await tileR.click();
    await expect(tileR).toHaveAttribute('data-state', 'right');

    await tileA.click();
    await expect(tileA).toHaveAttribute('data-state', 'right');
    await tileA.click();
    await expect(tileA).toHaveAttribute('data-state', 'wrong');

    await expect(page.getByRole('heading', { name: '38 possible answers' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Copy TRIAL' })).toBeVisible();

    await page.screenshot({ path: `${SCRATCH}/phase3-five-letter-390.png`, fullPage: false });

    // Toggle A to Z and verify ARBOR, ARDOR, ARGAL
    await page.getByRole('button', { name: 'A to Z' }).click();
    const answerButtons = page.locator('section[aria-label="Possible answers"] button[aria-label^="Copy "]');
    await expect(answerButtons.nth(0)).toContainText('ARBOR');
    await expect(answerButtons.nth(1)).toContainText('ARDOR');
    await expect(answerButtons.nth(2)).toContainText('ARGAL');

    // Copy word
    await answerButtons.nth(0).click();
    await expect(page.getByRole('status')).toContainText('Copied ARBOR');

    // Physical Enter moves to row 2, Backspace removes from row 2
    await page.keyboard.press('Enter');
    await page.keyboard.type('tr');
    await expect(page.locator('.helper-tile')).toHaveCount(7);
    await page.keyboard.press('Backspace');
    await expect(page.locator('.helper-tile')).toHaveCount(6);

    expect(errors).toEqual([]);
  });

  test('Word Finder, Anagram, Word Checker, and offline error state', async ({ page }) => {
    // Word Finder
    await page.goto('/finder/');
    await page.getByLabel('Position pattern (_ or ? for blank)').fill('_R_N_');
    await expect(page.getByRole('button', { name: 'Copy CRANE' })).toBeVisible();

    // Anagram
    await page.goto('/anagram/');
    await page.getByLabel('Type up to 15 letters or ? for exact anagrams').fill('RETAINS');
    await expect(page.getByRole('heading', { name: '9 words from RETAINS' })).toBeVisible();

    // Word Checker
    await page.goto('/word-checker/');
    const checkerInput = page.getByLabel('Enter a word to verify against ENABLE', { exact: false });
    await checkerInput.fill('RETINAS');
    await expect(page.getByRole('heading', { name: 'RETINAS is a valid word' })).toBeVisible();
    const wiktionaryLink = page.getByRole('link', { name: 'Look up the meaning on Wiktionary' });
    await expect(wiktionaryLink).toHaveAttribute('href', 'https://en.wiktionary.org/wiki/retinas');
    await expect(wiktionaryLink).toHaveAttribute('target', '_blank');
    await expect(wiktionaryLink).toHaveAttribute('rel', 'noopener');
    await checkerInput.fill('XYZZZ');
    await expect(page.getByRole('heading', { name: 'XYZZZ is not in ENABLE' })).toBeVisible();

    // Offline state when an uncached word file fetch fails
    await page.context().setOffline(true);
    await checkerInput.fill('SUPERCALIFRAGI');
    await expect(page.getByText('Word list unavailable offline')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible();
    await page.context().setOffline(false);
  });
});
