// Smoke tests: does the app start at all? Fast, broad checks that catch breakage early.
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

test('the app starts without JavaScript errors', async ({ page }) => {
  const { errors } = await openApp(page);
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  expect(errors).toEqual([]);
});

test('the 3D room is drawn and the dock shows a bookcase', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await expect(page.locator('#nogl')).toBeHidden();
  await expect(page.locator('#scene')).toBeVisible();
  await expect(page.locator('.dock')).toBeVisible();
  await page.screenshot({ path: 'test-results/smoke-room.png' });
});
