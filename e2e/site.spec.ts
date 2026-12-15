import { expect, test } from '@playwright/test';
import { noHorizontalScroll, offline, watchErrors } from './helpers';

test.describe('public pages', () => {
  test('the landing page loads, shows Mochi and links into the app', async ({ page }) => {
    const errors = watchErrors(page);
    await offline(page);
    await page.goto('/');
    await expect(page.locator('canvas').first()).toBeVisible();
    const start = page.getByRole('link', { name: 'Start practicing' }).first();
    await expect(start).toHaveAttribute('href', /\/learn/);
    await expect(page.getByRole('link', { name: 'Terms of Use' }).first()).toBeAttached();
    await noHorizontalScroll(page);
    expect(errors).toEqual([]);
  });

  for (const [path, heading] of [
    ['/plans', /Practice free/],
    ['/terms', /Terms of Use/],
    ['/privacy', /Privacy Policy/],
    ['/accessibility', /Accessibility/],
  ] as const) {
    test(`${path} loads with its heading and a way back`, async ({ page }) => {
      const errors = watchErrors(page);
      await offline(page);
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
      await expect(page.getByRole('link', { name: 'Open the app' }).first()).toBeVisible();
      await noHorizontalScroll(page);
      expect(errors).toEqual([]);
    });
  }

  test('the header stays on screen when a policy page is scrolled', async ({ page }) => {
    await offline(page);
    await page.goto('/privacy');
    await page.evaluate(() => window.scrollTo(0, 1500));
    const top = page.locator('.site-top');
    await expect(top).toHaveAttribute('data-solid', 'true');
    const box = await top.boundingBox();
    expect(box?.y ?? -1).toBeGreaterThanOrEqual(0);
    expect(box?.y ?? 99).toBeLessThan(2);
  });

  test('sign-in offers Google and GitHub, and switches to create an account', async ({ page }) => {
    await offline(page);
    await page.goto('/signin');
    await expect(page.getByRole('button', { name: /Google/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /GitHub/ })).toBeVisible();
    await page.goto('/signin?mode=signup');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Create your account/);
  });

  test('the plans page waitlist rejects a bad email', async ({ page }) => {
    await offline(page);
    let posted = false;
    await page.route('**/api/waitlist', (r) => { posted = true; return r.fulfill({ json: { ok: true } }); });
    await page.goto('/plans');
    await page.getByRole('button', { name: 'Join the waitlist' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const email = dialog.locator('input[type=email]');
    await email.fill('not-an-email');
    await email.press('Enter');
    // the browser's own email check stops it before anything is sent
    expect(await email.evaluate((el: HTMLInputElement) => el.validity.valid)).toBe(false);
    expect(posted).toBe(false);
  });
});
