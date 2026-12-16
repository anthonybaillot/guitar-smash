import { defineConfig, type PlaywrightTestConfig } from '@playwright/test';

const SIZES = {
  desktop: { viewport: { width: 1920, height: 1080 } },
  tablet: { viewport: { width: 1024, height: 768 } },
  phone: { viewport: { width: 360, height: 740 }, hasTouch: true },
};

// Chromium alone is enough while developing. GitHub sets ALL_BROWSERS to test every supported one.
const BROWSERS: Record<string, PlaywrightTestConfig['use']> = {
  chromium: { browserName: 'chromium' },
  ...(process.env.ALL_BROWSERS && {
    edge: { browserName: 'chromium', channel: 'msedge' },
    firefox: { browserName: 'firefox' },
    webkit: { browserName: 'webkit' }, // Safari's engine
  }),
};

export default defineConfig({
  testDir: 'tests',
  // GitHub's machines can be slow.
  retries: process.env.CI ? 2 : 0,
  use: { baseURL: 'http://localhost:4173' },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173' },
  projects: Object.entries(BROWSERS).flatMap(([browser, options]) =>
    Object.entries(SIZES).map(([size, screen]) => ({
      name: `${browser} ${size}`,
      use: { ...options, ...screen },
    })),
  ),
});
