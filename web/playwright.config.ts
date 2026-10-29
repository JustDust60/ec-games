import { defineConfig } from '@playwright/test';

const externalServer = process.env.DB2_TEST_URL;
export default defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: 'list',
  outputDir: '/private/tmp/ec-games-browser-results',
  use: {
    baseURL: externalServer || 'http://127.0.0.1:3015',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    launchOptions: {
      executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    },
  },
  webServer: externalServer ? undefined : {
    command: `cd .. && CARGO_HOME=/private/tmp/ec-games-cargo CARGO_TARGET_DIR=/private/tmp/ec-games-interface-target cargo +1.90.0 run --bin ec-games -- --bind 127.0.0.1:3015 --data-dir /private/tmp/ec-games-ui-state-${process.pid}`,
    url: 'http://127.0.0.1:3015/api/state',
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
