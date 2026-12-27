import { defineConfig, devices } from '@playwright/test';

// Ports differ from `npm run dev` so a test run never reuses a server pointing at real data.
const API_PORT = 5055;
const WEB_PORT = 5175;
const WEB_URL = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: './tests',
  outputDir: '../test-results',
  retries: process.env.CI ? 1 : 0,
  // All tests share one database with no per-test reset, so running them in parallel
  // lets one test's items pollute another's search/pagination results. Serial is slower
  // but deterministic; this suite is small enough that it stays fast.
  workers: 1,
  reporter: [['list'], ['html', { outputFolder: '../playwright-report', open: 'never' }]],
  use: {
    baseURL: WEB_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run start:test -w server',
      cwd: '..',
      url: `http://localhost:${API_PORT}/api/v1/health`,
      // This suite registers far more students than the real register/login limits allow
      // for; see server/src/middleware/rateLimiters.js.
      env: { PORT: String(API_PORT), CLIENT_ORIGIN: WEB_URL, RATE_LIMIT_SCALE: '1000' },
      timeout: 300_000,
    },
    {
      command: `npm run dev -w client -- --port ${WEB_PORT} --strictPort`,
      cwd: '..',
      url: WEB_URL,
      env: { API_PROXY_TARGET: `http://localhost:${API_PORT}` },
    },
  ],
});
