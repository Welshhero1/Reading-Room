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

// The tests about lists and saved data skip the drawing (openAppNoDraw), so each of the other rooms is drawn for real here.
for (const room of ['music', 'screen', 'games']) test(`the ${room} room is drawn without JavaScript errors`, async ({ page }) => {
  test.setTimeout(180_000);   // GitHub's machines draw in software, and the Music Room is the heaviest
  await page.addInitScript(() => { window.__drawn = 0; for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) { const d = C.prototype.drawElements; C.prototype.drawElements = function (...a) { window.__drawn++; return d.apply(this, a); }; } });
  const { errors } = await openApp(page, { local: { 'reading-room-dimension': room } });
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 90_000 });
  await expect(page.locator('#nogl')).toBeHidden();
  await page.waitForFunction(() => window.__drawn > 100, null, { timeout: 60_000 });
  expect(await page.evaluate(() => DIM)).toBe(room);
  expect(errors).toEqual([]);
});
