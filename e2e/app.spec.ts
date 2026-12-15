import { expect, test, type Page } from '@playwright/test';
import { isPhone, noHorizontalScroll, offline, seed, watchErrors } from './helpers';

/** a drill with its code already typed, so grading runs real Python in the browser */
const drill = (code: string) => ({ view: 'drill:total', items: { d_total: { stage: 0, hints: 0, code, approach: '', explain: '', t0: null, snooze: 0, quiz: null, best: null, lastRun: null } } });
const RIGHT = 'def total(nums):\n    t = 0\n    for x in nums:\n        t += x\n    return t\n';
const WRONG = 'def total(nums):\n    return 0\n';
const JS_RIGHT = 'function countShipmentPairs(weights, m) {\n  const seen = new Map();\n  let total = 0;\n  for (const w of weights) {\n    const r = w % m;\n    total += seen.get((m - r) % m) || 0;\n    seen.set(r, (seen.get(r) || 0) + 1);\n  }\n  return total;\n}\n';

async function openTeacher(page: Page) {
  if (isPhone(page)) {
    // the floating button tucks itself away while the page is scrolled
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.getByRole('button', { name: /^Open Mochi/ }).click();
  }
  return page.locator('#tq');
}

test.describe('the app', () => {
  test('opens on the home page with the course and no errors', async ({ page }) => {
    const errors = watchErrors(page);
    await offline(page);
    await page.goto('/learn');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await noHorizontalScroll(page);
    expect(errors).toEqual([]);
  });

  test('grades correct code as passing every test, in real Python', async ({ page }) => {
    test.setTimeout(120_000);
    await offline(page);
    await seed(page, drill(RIGHT));
    await page.goto('/learn');
    await expect(page.getByText('Python ready')).toBeVisible({ timeout: 90_000 });
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByText('All tests pass').first()).toBeVisible({ timeout: 60_000 });
    // the result is saved, so it is still there after a reload
    const best = await page.evaluate(() => JSON.parse(localStorage.getItem('oa-tutor-v1')!).items.d_total.best);
    expect(best.pass).toBe(best.total);
    await page.reload();
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('oa-tutor-v1')!).items.d_total.best);
    expect(after).toEqual(best);
  });

  test('grades JavaScript against the same hidden tests, and keeps the Python answer apart', async ({ page }) => {
    test.setTimeout(120_000);
    await offline(page);
    const blank = { stage: 4, hints: 0, approach: '', explain: '', t0: null, snooze: 0, quiz: null, best: null, lastRun: null };
    await seed(page, { view: 'count_shipment_pairs', items: { count_shipment_pairs: { ...blank, code: '# my python', codeJs: JS_RIGHT } } });
    await page.goto('/learn');
    const pick = page.getByRole('combobox', { name: 'Language' });
    await pick.selectOption('javascript');
    await expect(page.getByText('JavaScript ready')).toBeVisible({ timeout: 90_000 });
    await expect(page.getByRole('button', { name: 'Step through my code' })).toBeHidden();
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByText('All tests pass').first()).toBeVisible({ timeout: 60_000 });
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('oa-tutor-v1')!));
    expect(st.lang).toBe('javascript');
    expect(st.items.count_shipment_pairs.best.pass).toBe(st.items.count_shipment_pairs.best.total);
    expect(st.items.count_shipment_pairs.code).toBe('# my python');
  });

  test('grades wrong code as failing', async ({ page }) => {
    test.setTimeout(120_000);
    await offline(page);
    await seed(page, drill(WRONG));
    await page.goto('/learn');
    await expect(page.getByText('Python ready')).toBeVisible({ timeout: 90_000 });
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByText('tests passed')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText('All tests pass')).toHaveCount(0);
  });

  test('a question to Mochi gets an answer', async ({ page }) => {
    await offline(page, { reply: '[mood:happy] A dictionary counts in one pass.' });
    await page.goto('/learn');
    const box = await openTeacher(page);
    await box.fill('How do I count things?');
    await box.press('Enter');
    await expect(page.getByText('A dictionary counts in one pass.')).toBeVisible();
  });

  test('a guest with no messages left is offered sign-in and their own key', async ({ page }) => {
    await offline(page, { left: 0 });
    await page.route('**/api/tutor', (r) =>
      r.request().method() === 'GET' ? r.fulfill({ json: { connected: true } }) : r.fulfill({ status: 429, json: { error: 'LIMIT', plan: 'guest', limit: 3 } }),
    );
    await page.goto('/learn');
    const box = await openTeacher(page);
    await box.fill('hello');
    await box.press('Enter');
    await expect(page.getByText('That’s today’s 3 free messages')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sign in free' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use your own key' })).toBeVisible();
  });

  test('the Claude key screen refuses a bad key and keeps a good one in this browser only', async ({ page }) => {
    await offline(page);
    await page.route('**/api/key', (r) => r.fulfill({ json: { ok: true } }));
    let sentKey: string | undefined;
    await page.route('**/api/tutor', (r) => {
      if (r.request().method() === 'GET') return r.fulfill({ json: { connected: true } });
      sentKey = r.request().headers()['x-claude-key'];
      return r.fulfill({ body: '[mood:happy] ok', headers: { 'content-type': 'text/plain' } });
    });
    await page.goto('/learn?go=key');
    await page.locator('#own-key').fill('hello');
    await page.getByRole('button', { name: 'Use this key' }).click();
    await expect(page.locator('#own-key-error')).toContainText('doesn’t look like a Claude key');

    const key = 'sk-ant-api03-' + 'e'.repeat(60) + 'TEST';
    await page.locator('#own-key').fill(key);
    await page.getByRole('button', { name: 'Use this key' }).click();
    await expect(page.getByText('Mochi is using your key')).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem('oa-tutor-v1')?.includes('sk-ant'))).toBeFalsy();

    const box = await openTeacher(page);
    await box.fill('hi');
    await box.press('Enter');
    await expect.poll(() => sentKey).toBe(key);

    if (isPhone(page)) await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Remove the key' }).click();
    expect(await page.evaluate(() => localStorage.getItem('mochi-claude-key'))).toBeNull();
  });

  test('signed in, the menu shows the learner and progress is saved to the account', async ({ page }) => {
    await offline(page, { signedIn: true });
    const saves: unknown[] = [];
    await page.route('**/api/progress', (r) => {
      if (r.request().method() === 'GET') return r.fulfill({ json: null });
      saves.push(JSON.parse(r.request().postData()!));
      return r.fulfill({ json: { ok: true } });
    });
    await seed(page, drill(RIGHT));
    await page.goto('/learn');
    if (isPhone(page)) await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: /^Learn/ }).click();
    await expect(page.getByText('Progress saved').locator('visible=true').first()).toBeVisible();
    expect(saves.length).toBeGreaterThan(0);
    const data = (saves.at(-1) as { data: Record<string, unknown> }).data;
    expect(data.items).toHaveProperty('d_total');
    expect(data).not.toHaveProperty('chats');
  });
});

test.describe('the app on a phone', () => {
  test('the tab bar opens the lessons and goes to one', async ({ page }) => {
    test.skip(!isPhone(page), 'phone only');
    await offline(page);
    await page.goto('/learn');
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('button', { name: /^Learn/ }).click();
    const sheet = page.getByRole('dialog', { name: 'Learn' });
    await expect(sheet).toBeVisible();
    await sheet.getByText('Trending products').click();
    await expect(page.getByRole('heading', { level: 1, name: 'Trending products' })).toBeVisible();
    await noHorizontalScroll(page);
  });
});
