import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  outputDir: '../../test-results/upgrade',
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:4174', trace: 'retain-on-failure', channel: process.env.PLAYWRIGHT_CHANNEL },
  webServer: {
    command: 'node tests/upgrade/serve.mjs',
    cwd: '../..',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: false,
  },
})
