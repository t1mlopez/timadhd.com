/** @type {import('@playwright/test').PlaywrightTestConfig} */
const config = {
  testDir: 'tests',
  retries: 0,
  timeout: 60000,
  use: {
    baseURL: 'http://localhost:8088',
    headless: true,
    viewport: { width: 1280, height: 800 }
  },
  webServer: {
    command: 'node tools/dev-server.js',
    port: 8088,
    reuseExistingServer: !process.env.CI,
    timeout: 30000
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } }
  ]
};
module.exports = config;
