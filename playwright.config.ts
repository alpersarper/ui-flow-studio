import { defineConfig, devices } from '@playwright/test'

// Uses the installed Google Chrome, so no browser download is needed.
// Runs against the production build on its own port, so a running dev server is never touched.
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  use: { baseURL: 'http://localhost:5181', trace: 'retain-on-failure', acceptDownloads: true },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: 'chrome', viewport: { width: 1440, height: 900 } } },
  ],
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:5181', reuseExistingServer: false },
})
