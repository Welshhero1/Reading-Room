// Playwright settings. Tests live in tests/; run them with `npm test`.
const { defineConfig } = require('@playwright/test');
module.exports = defineConfig({
  testDir: 'tests',
  globalSetup: require.resolve('./tests/global-setup.js'),
  timeout: 60_000,
  reporter: [['list']],
  use: { viewport: { width: 1280, height: 800 }, launchOptions: { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] } },
});
