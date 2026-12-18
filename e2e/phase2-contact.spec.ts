import { expect, test } from '@playwright/test';

test.describe('Phase 2 contact form & report-a-problem workflow', () => {
  test('report link prefills topic & page on /contact/ and handles disconnected/connected states cleanly', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });

    // Start on a pattern page and follow "Report a problem with this page"
    await page.goto('/words/5-letter/starting-with-a/');
    const reportLink = page.getByRole('link', { name: 'Report a problem with this page' });
    await expect(reportLink).toBeVisible();
    await reportLink.click();

    await expect(page).toHaveURL(
      /\/contact\/\?topic=problem&page=%2Fwords%2F5-letter%2Fstarting-with-a%2F/
    );

    const topicSelect = page.getByLabel(/What is this about\?/i);
    const pageInput = page.getByLabel(/Page or tool/i);
    await expect(topicSelect).toHaveValue('Report a problem');
    await expect(pageInput).toHaveValue('/words/5-letter/starting-with-a/');

    // Hidden fields keep synced subject/_subject/from_name
    await expect(page.locator('input[name="subject"]')).toHaveValue('LetterLoupe: Report a problem');
    await expect(page.locator('input[name="_subject"]')).toHaveValue('LetterLoupe: Report a problem');
    await expect(page.locator('input[name="from_name"]')).toHaveValue('LetterLoupe contact form');

    // Botcheck honeypot is visually hidden and excluded from tab order
    const botcheck = page.locator('input[name="botcheck"]');
    await expect(botcheck).toHaveAttribute('tabindex', '-1');
    await expect(botcheck).toHaveAttribute('aria-hidden', 'true');

    // Control heights >= 44px
    for (const selector of ['#cf-email', '#cf-name', '#cf-topic', '#cf-page', 'button[type="submit"]']) {
      const box = await page.locator(selector).boundingBox();
      expect(box && box.height >= 44, `${selector} height`).toBe(true);
    }

    const endpoint = await page.locator('form').getAttribute('action');
    expect(endpoint).toBe('https://formsubmit.co/bhardwajarpit79@gmail.com');
    await expect(page.locator('body')).not.toContainText('bhardwajarpit79@gmail.com');
    if (!endpoint) {
      await expect(page.getByText("The contact form isn't connected yet")).toBeVisible();
      await expect(page.getByRole('button', { name: /Send message/i })).toBeDisabled();
      return;
    }

    const routePattern = endpoint.startsWith('https://formsubmit.co/')
      ? 'https://formsubmit.co/**'
      : endpoint;

    // Interactive tests when endpoint is configured
    let postCount = 0;
    let lastBody = '';
    await page.route(routePattern, async (route) => {
      postCount++;
      lastBody = route.request().postData() ?? '';
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: 'true' }),
      });
    });

    // Clear topic & trigger validation + focus management
    await topicSelect.selectOption('');
    await page.getByLabel(/Your email/i).focus();
    await page.getByLabel(/Your email/i).blur();
    await expect(page.locator('#cf-email-error')).toBeVisible();

    await page.getByRole('button', { name: /Send message/i }).click();
    await expect(page.locator('#cf-email')).toBeFocused();

    // Conditional star rating visible only for "Review or feedback"
    await topicSelect.selectOption('Review or feedback');
    await expect(page.getByRole('group', { name: /Your rating of LetterLoupe/i })).toBeVisible();
    const firstRadio = page.locator('input[name="rating"][value="5"]');
    const radioBox = await firstRadio.boundingBox();
    expect(radioBox && radioBox.height >= 44).toBe(true);
    await firstRadio.check();

    // Botcheck ticked -> silently drops without network POST
    await page.getByLabel(/Your email/i).fill('tester@example.com');
    await page.getByLabel(/Message/i).fill('This is a helpful test message with enough characters.');
    await expect(page.locator('#cf-message-count')).toContainText('54 / 2,000 characters');
    await botcheck.evaluate((el) => {
      (el as HTMLInputElement).checked = true;
    });
    await page.getByRole('button', { name: /Send message/i }).click();
    expect(postCount).toBe(0);

    // Untick botcheck -> valid POST succeeds and clears form
    await botcheck.evaluate((el) => {
      (el as HTMLInputElement).checked = false;
    });
    await page.getByRole('button', { name: /Send message/i }).click();
    await expect(
      page.getByText("Thanks, your message was sent. We'll reply to your email.")
    ).toBeVisible();
    expect(postCount).toBe(1);
    expect(lastBody).toContain('tester@example.com');
    expect(lastBody).toContain('LetterLoupe: Review or feedback');
    expect(lastBody).toContain('table');
    if (process.env.PUBLIC_FORM_ACCESS_KEY) {
      expect(lastBody).toContain('access_key');
    }
    await expect(page.locator('#cf-email')).toHaveValue('');

    // Network failure preserves typed inputs
    await page.unroute(routePattern);
    await page.route(routePattern, async (route) => {
      await route.fulfill({ status: 500, body: 'Server Error' });
    });
    await page.getByLabel(/Your email/i).fill('keep@example.com');
    await topicSelect.selectOption('Suggest a feature');
    await page.getByLabel(/Message/i).fill('Please keep this typed when offline.');
    await page.getByRole('button', { name: /Send message/i }).click();
    await expect(
      page.getByText("Your message didn't send. Check your connection and try again.")
    ).toBeVisible();
    await expect(page.locator('#cf-email')).toHaveValue('keep@example.com');
    await expect(page.getByLabel(/Message/i)).toHaveValue('Please keep this typed when offline.');
  });
});
