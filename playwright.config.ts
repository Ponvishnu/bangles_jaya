import { defineConfig } from '@playwright/test';

const testDistDir = process.env.NEXT_DIST_DIR || 'next-release';

export default defineConfig({
  testDir: './qa/tests',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:3111', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: {
    command: 'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3111',
    url: 'http://127.0.0.1:3111',
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === '1',
    timeout: 120_000,
    env: {
      NEXT_DIST_DIR: testDistDir,
      DATABASE_URL: 'file:./data/e2e.db',
      SESSION_SECRET: 'JayaE2E.SessionKey.LocalRun!18364729',
      ADMIN_PASSWORD: 'JayaE2E!AdminAccess847263',
      NEXT_PUBLIC_RAZORPAY_KEY_ID: '',
    },
  },
});
