import { defineConfig, devices } from '@playwright/test'

// Set PLAYWRIGHT_CHANNEL=chrome to use an installed Chrome in place of Playwright's browser.
const channel = process.env.PLAYWRIGHT_CHANNEL

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/browser',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure', channel },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } },
    { name: 'mobile', use: { ...devices['iPhone 13'], defaultBrowserType: 'chromium' } },
  ],
  webServer: { command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort', cwd: '../..', url: 'http://127.0.0.1:4173', reuseExistingServer: false },
})
