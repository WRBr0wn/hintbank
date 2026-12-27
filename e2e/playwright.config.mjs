import { join } from 'node:path'
import { defineConfig, devices } from '@playwright/test'
import { ROOMS_PORT, SITE_PORT } from './ports.mjs'

const root = join(import.meta.dirname, '..')
const {
  HINTBANK_TEST_SITE: site,
  HINTBANK_TEST_WORKER: worker,
  HINTBANK_TEST_ROOMS: rooms,
  HINTBANK_PICTURES: pictures,
} = process.env
if (!site || !worker || !rooms || !pictures) {
  throw new Error('Start this with `npm run test:browser` or `npm run screenshots`.')
}

export default defineConfig({
  testDir: '.',
  outputDir: join(root, 'test-results'),
  forbidOnly: true,
  retries: 0,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    // Full Chromium, still headless. The default headless shell took 3 seconds to
    // open each page on Windows, and axe opens one for every scan.
    channel: 'chromium',
    baseURL: `http://localhost:${SITE_PORT}`,
    colorScheme: 'light',
    // A missing control fails here instead of using up the whole test's time.
    actionTimeout: 10_000,
    trace: 'retain-on-failure',
    // Blocks every outside host in the browser itself. The test also fails if a
    // page tries one.
    launchOptions: { args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] },
  },
  // run.mjs always names one of these, so neither command runs the other's file.
  projects: [
    { name: 'browser-test' },
    {
      name: 'screenshots',
      testMatch: 'readme.shots.ts',
      // Double density keeps the text sharp at the README's width.
      use: { deviceScaleFactor: 2 },
      metadata: { pictures },
    },
  ],
  webServer: [
    {
      command: `node node_modules/wrangler/bin/wrangler.js dev --config "${worker}" --port ${ROOMS_PORT} --persist-to "${rooms}"`,
      cwd: root,
      // Answers 400 (not a room code) once the worker is up, before any rate limit.
      url: `http://localhost:${ROOMS_PORT}/rooms/ready`,
      reuseExistingServer: false,
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
      // Wrangler contacts outside hosts on its own. In order, these stop its
      // Cloudflare location lookup, its usage reports, and its npm update check
      // (nothing listens on port 9, so the check fails at once).
      env: { NODE_ENV: 'test', WRANGLER_SEND_METRICS: 'false', npm_registry: 'http://127.0.0.1:9/' },
    },
    {
      command: `node node_modules/vite/bin/vite.js preview --port ${SITE_PORT} --strictPort --outDir "${site}"`,
      cwd: root,
      url: `http://localhost:${SITE_PORT}/hintbank/`,
      reuseExistingServer: false,
    },
  ],
})
