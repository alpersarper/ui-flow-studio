import { defineConfig, devices } from '@playwright/test'

// Uses the installed Google Chrome, so no browser download is needed.
// Runs against the production build on its own port, so a running dev server is never touched.
// E2E_URL=http://localhost:5180 runs against an already running dev server instead.
const url = process.env.E2E_URL ?? 'http://localhost:5181'

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  use: { baseURL: url, trace: 'retain-on-failure', acceptDownloads: true },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1440, height: 900 } } },
  ],
  webServer: process.env.E2E_URL ? undefined : { command: 'npm run build && npm run preview', url, reuseExistingServer: false },
})
