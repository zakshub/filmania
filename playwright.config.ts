import { defineConfig, devices } from '@playwright/test';

const chromePath = process.env.PLAYWRIGHT_CHROME_PATH ?? '/usr/bin/google-chrome';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4199',
    trace: 'off',
    launchOptions: {
      executablePath: chromePath,
      args: ['--no-sandbox', '--disable-gpu'],
    },
  },
  webServer: {
    command: 'PORT=4199 FILMANIA_DATA_MODE=synthetic FILMANIA_DB_PATH=:memory: node apps/server/dist/index.js',
    url: 'http://127.0.0.1:4199/api/health',
    reuseExistingServer: false,
    timeout: 20_000,
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        viewport: { width: 393, height: 851 },
      },
    },
  ],
});
