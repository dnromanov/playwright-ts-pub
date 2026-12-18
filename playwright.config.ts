import { defineConfig, devices } from '@playwright/test';
import { TestConfig } from './config/TestConfig';

const viewport = TestConfig.getViewport();

const actionTimeout = TestConfig.getTimeoutMs();

export default defineConfig({
  testDir: './tests',
  timeout: 600_000,
  expect: {
    timeout: actionTimeout,
    // Bare toPass() defaults to timeout 0 (= test timeout), not expect.timeout.
    toPass: { timeout: actionTimeout },
  },
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/playwright-report', open: 'never' }],
  ],
  use: {
    baseURL: TestConfig.getBaseUrl(),
    headless: TestConfig.isHeadless(),
    viewport,
    ignoreHTTPSErrors: true,
    // Default actionTimeout is 0 (unlimited) → clicks wait until the test timeout.
    actionTimeout,
    navigationTimeout: actionTimeout * 3,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'api',
      testMatch: /api\/.*\.spec\.ts/,
    },
    {
      name: 'ui',
      testMatch: /ui\/.*\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        viewport,
        headless: TestConfig.isHeadless(),
      },
    },
  ],
});
