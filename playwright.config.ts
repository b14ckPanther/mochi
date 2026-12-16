import { defineConfig, devices } from '@playwright/test';

/*
 * Browser tests. They need no Claude key and no database: every call that would reach Claude,
 * Neon or a sign-in provider is answered inside the browser by the test.
 * Locally they reuse the dev server on :4848 if it's running; in CI they start the built app.
 */
const CI = !!process.env.CI;
// E2E_PORT lets a production build be tested next to a running dev server
const PORT = process.env.E2E_PORT ?? '4848';
const PROD = CI || !!process.env.E2E_PORT;
const gl = { launchOptions: { args: ['--use-gl=angle', '--enable-unsafe-swiftshader'] } };

export default defineConfig({
  testDir: 'e2e',
  // CI has no GPU: opening Mochi on the phone layout can freeze the page for half a minute while the
  // 3D scene is drawn in software, so a test that opens Mochi and keeps going needs more than a minute there
  timeout: CI ? 120_000 : 60_000,
  expect: { timeout: 15_000 },
  retries: CI ? 1 : 0,
  // one browser at a time in CI: its 2 cores draw the 3D scene in software, and two at once starve each other
  workers: CI ? 1 : 3,
  reporter: CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, ...gl } },
    { name: 'phone', use: { ...devices['Pixel 7'], ...gl } },
  ],
  webServer: {
    command: PROD ? `pnpm exec next start -p ${PORT}` : 'pnpm dev',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !PROD,
    timeout: 120_000,
  },
});
