import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

/**
 * Central Playwright configuration.
 *
 * Environment variables (see .env.example):
 *  - BASE_URL      : target environment (default: production Sauce Demo)
 *  - ALL_BROWSERS  : "true" to also run Firefox and WebKit
 *  - CHROME_PATH   : optional path to a locally installed Chrome (skips bundled Chromium)
 *  - VIDEO         : "off" to disable failure videos (e.g. machines without ffmpeg)
 */
const baseURL = process.env.BASE_URL ?? 'https://www.saucedemo.com';
const runAllBrowsers = process.env.ALL_BROWSERS === 'true';
const isCI = !!process.env.CI;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI, // fail CI if someone leaves test.only behind
  retries: isCI ? 1 : 0, // one retry in CI only, so flakiness is visible locally
  // The target is a shared public site, so keep parallelism modest to avoid timeouts.
  workers: isCI ? 2 : 4,
  timeout: 60_000,
  expect: { timeout: 10_000 },

  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL,
    // Sauce Demo exposes stable `data-test` hooks — make getByTestId() use them.
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: process.env.VIDEO === 'off' ? 'off' : 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(process.env.CHROME_PATH
          ? { launchOptions: { executablePath: process.env.CHROME_PATH } }
          : {}),
      },
    },
    ...(runAllBrowsers
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', use: { ...devices['Desktop Safari'] } },
        ]
      : []),
  ],
});
