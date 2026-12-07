// The galaxy must always show the current book states, however they were changed.
// Regression tests for the report of 7 Dec 2026 (Co-Intelligence orbiting after being marked Yours and listed).
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

async function openGalaxy(page) {
  const { errors } = await openApp(page);
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await page.evaluate(() => constOpen());
  await page.waitForFunction(() => CONST.open && CONST.test);
  return { errors, snap: () => page.evaluate(() => CONST.test.snapshot()) };
}

test('[REQ-078] Yours and My list do not put a book in orbit', async ({ page }) => {
  const { snap, errors } = await openGalaxy(page);
  await page.evaluate(() => { setOwned('coint', true); if (!myList.includes('coint')) toggleList('coint'); });
  const s = await snap();
  expect(s.golden).toContain('coint');
  expect(s.orbiting).not.toContain('coint');
  expect(errors).toEqual([]);
});

test('[REQ-087] the open galaxy updates when a status changes elsewhere', async ({ page }) => {
  const { snap, errors } = await openGalaxy(page);
  // As if changed in the reader, or on another device via sync, while the galaxy is open
  await page.evaluate(() => setJourney('coint', { st: 'reading' }));
  expect((await snap()).orbiting).toContain('coint');
  await page.evaluate(() => setJourney('coint', { st: '' }));
  expect((await snap()).orbiting).not.toContain('coint');
  await page.evaluate(() => setOwned('coint', true));
  expect((await snap()).golden).toContain('coint');
  expect(errors).toEqual([]);
});

test('[REQ-088] Finished on the galaxy card records the date, like the reader', async ({ page }) => {
  const { snap, errors } = await openGalaxy(page);
  await page.evaluate(() => CONST.test.select('coint'));
  await page.locator('.cst-card [data-start]').click();
  expect((await snap()).orbiting).toContain('coint');
  await page.locator('.cst-card [data-done]').click();
  const j = await page.evaluate(() => JR.coint);
  expect(j.st).toBe('done');
  expect(j.done).toBe(await page.evaluate(() => todayISO()));
  expect((await snap()).orbiting).not.toContain('coint');
  expect(errors).toEqual([]);
});
