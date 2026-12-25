import { defineConfig, devices } from '@playwright/test';

// A port of its own for every checkout, so that nobody tests the files of the one next door.
const PORT = Number(process.env.PORT ?? 4179);

export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `node scripts/serve.mjs ${PORT}`,
    url: `http://localhost:${PORT}/docs/`,
    reuseExistingServer: false,
  },
});
