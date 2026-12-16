import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  // Sound tests depend on timing, and GitHub's machines can be slow.
  retries: process.env.CI ? 2 : 0,
  use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1920, height: 1080 } } },
    { name: 'tablet', use: { viewport: { width: 1024, height: 768 } } },
    { name: 'phone', use: { viewport: { width: 360, height: 740 }, hasTouch: true } },
  ],
});
