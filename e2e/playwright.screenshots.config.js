import { defineConfig, devices } from '@playwright/test';

// Separate ports from the test suite and from `npm run dev`, so capturing never touches real data.
const API_PORT = 5056;
const WEB_PORT = 5176;
const WEB_URL = `http://localhost:${WEB_PORT}`;

export default defineConfig({
  testDir: './screenshots',
  outputDir: '../test-results/screenshots',
  workers: 1,
  timeout: 300_000,
  reporter: [['list']],
  use: { baseURL: WEB_URL },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npm run start:test -w server',
      cwd: '..',
      url: `http://localhost:${API_PORT}/api/v1/health`,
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
