import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:4321/fatma-hazem/',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: process.env.CI
      ? 'npm run preview -- --port 4321 --ignore-lock'
      : 'npm run build && npm run preview -- --port 4321 --ignore-lock',
    url: 'http://localhost:4321/fatma-hazem/',
    reuseExistingServer: !process.env.CI,
  },
});
