import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://localhost:3147',
    ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}),
  },
  webServer: {
    command: 'npm run start -- --port 3147',
    url: 'http://localhost:3147',
    env: {
      NODE_OPTIONS: '--import=./tests/github-mock.mjs',
      SITE_URL: 'http://localhost:3147',
      AUTH_URL: 'http://localhost:3147',
      AUTH_SECRET: 'local-playwright-auth-secret-for-testing-only',
      AUTH_GITHUB_ID: 'playwright-client',
      AUTH_GITHUB_SECRET: 'playwright-secret',
      JOURNAL_OWNER_GITHUB_ID: '12345678',
      JOURNAL_GITHUB_REPOSITORY: 'test-owner/journal',
      JOURNAL_GITHUB_TOKEN: 'playwright-token',
    },
  },
});
