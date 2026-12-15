import { expect, type Page } from '@playwright/test';

/** Collect uncaught page errors so a test can assert there were none. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** No real Claude, database or sign-in: answer those calls in the browser. */
export async function offline(page: Page, opts: { signedIn?: boolean; left?: number | null; reply?: string } = {}) {
  const user = { id: 'u_e2e', name: 'Test Learner', email: 'learner@example.com', image: null, emailVerified: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  await page.route('**/api/auth/get-session*', (r) =>
    r.fulfill({ json: opts.signedIn ? { session: { id: 's', userId: user.id, token: 't', expiresAt: new Date(Date.now() + 864e5).toISOString(), createdAt: user.createdAt, updatedAt: user.createdAt }, user } : null }),
  );
  const left = opts.left === undefined ? null : opts.left;
  await page.route('**/api/usage', (r) =>
    r.fulfill({ json: left === null ? { plan: 'owner', limit: null, left: null, model: null } : { plan: opts.signedIn ? 'account' : 'guest', limit: opts.signedIn ? 15 : 3, left, model: 'claude-haiku-5-5' } }),
  );
  await page.route('**/api/tutor', (r) =>
    r.request().method() === 'GET' ? r.fulfill({ json: { connected: true } }) : r.fulfill({ body: opts.reply ?? '[mood:happy] Hello from the test.', headers: { 'content-type': 'text/plain' } }),
  );
  await page.route('**/api/progress', (r) => (r.request().method() === 'GET' ? r.fulfill({ json: null }) : r.fulfill({ json: { ok: true } })));
}

/** Start the app with some saved progress, as if the learner had been here before. */
export async function seed(page: Page, state: Record<string, unknown>) {
  await page.addInitScript((s) => {
    if (sessionStorage.getItem('e2e-seeded')) return;
    localStorage.setItem('oa-tutor-v1', JSON.stringify(s));
    sessionStorage.setItem('e2e-seeded', '1');
  }, state);
}

export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1440) < 820;

export async function noHorizontalScroll(page: Page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw, 'page should not scroll sideways').toBeLessThanOrEqual(cw + 1);
}
