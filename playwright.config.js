const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
 testDir: './tests', fullyParallel: true,
 reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
 use: { baseURL: 'http://127.0.0.1:4173', ...devices['Desktop Chrome'], trace: 'retain-on-failure', screenshot: 'only-on-failure' },
 projects: [
  { name: 'mobile-390', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  { name: 'tablet-768', use: { viewport: { width: 768, height: 1024 } } },
  { name: 'desktop-1440', use: { viewport: { width: 1440, height: 900 } } }
 ],
 webServer: { command: 'python3 -m http.server 4173 --bind 127.0.0.1', url: 'http://127.0.0.1:4173', reuseExistingServer: !process.env.CI, timeout: 30000 }
});
