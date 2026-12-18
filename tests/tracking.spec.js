// Tracking an item takes at most two interactions: a result from Find (or a row in My list) opens the item straight away
// (REQ-177), and Want / Reading / Finished and the stars are on the first spread, in view on a phone without scrolling,
// with nothing laid over them (REQ-176).
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');

const ready = page => expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
async function findAndOpen(page, q, id, phone) {
  if (phone) await page.locator('#phMenu').click(); // on a phone the tools sit behind ☰ Menu
  await page.locator('#openCat').click();
  await page.locator('#catSearch').fill(q);
  await page.locator(`#catList .cat-row[data-go-book="${id}"]`).click();
}
const sizes = page => page.evaluate(() => [...document.querySelectorAll('#pages .journey .jst, #pages .journey .jstars button, #pages [data-showshelf]')]
  .map(x => [x.offsetWidth, x.offsetHeight]));

test('[REQ-177] a result from Find opens the item straight away, and can still be shown on its shelf', async ({ page }) => {
  const { errors } = await openApp(page);
  await ready(page);
  await findAndOpen(page, 'nexus', 'nexus');
  await expect(page.locator('#reader')).toBeVisible({ timeout: 3_000 }); // no walk across the room first
  expect(await page.evaluate(() => readingBook && readingBook.id)).toBe('nexus');
  const shelf = page.locator('#pages [data-showshelf]');
  await expect(shelf).toBeVisible();
  await shelf.click();
  await expect(page.locator('#reader')).toBeHidden(); // the book is put away and the room walks to its shelf
  expect(errors).toEqual([]);
});

test('[REQ-177] a book taken from its shelf does not offer to show the shelf', async ({ page }) => {
  const { errors } = await openApp(page);
  await ready(page);
  await page.evaluate(() => { takeBook(books3d.find(x => x.b.id === 'nexus')); }); // as a click on the book does
  await expect(page.locator('#reader')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#pages .journey')).toBeVisible();
  await expect(page.locator('#pages [data-showshelf]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('[REQ-177] a row in My list opens the item straight away', async ({ page }) => {
  const { errors } = await openApp(page, { local: { 'reading-room-journey-v1': { coint: { st: 'want', since: 1, upd: 1 } } } });
  await ready(page);
  await page.locator('#moreBtn').click(); // on a desktop My list sits behind ⋯ More
  await page.locator('#openList').click();
  await page.locator('#myList .cat-row[data-go-book="coint"]').click();
  await expect(page.locator('#reader')).toBeVisible({ timeout: 3_000 });
  expect(await page.evaluate(() => readingBook && readingBook.id)).toBe('coint');
  expect(errors).toEqual([]);
});

test('[REQ-176] tracking is on the first spread; one tap marks Reading and the book stays open there', async ({ page }) => {
  const { errors } = await openApp(page);
  await ready(page);
  await findAndOpen(page, 'nexus', 'nexus');
  await expect(page.locator('#reader')).toBeVisible();
  const bar = page.locator('#pages .page[data-p="0"] .journey');
  await expect(bar).toBeVisible();
  // the old duplicate button is gone: Want to read is the reading list (REQ-072)
  await expect(page.locator('#pages [data-act="list"]')).toHaveCount(0);
  await bar.locator('[data-jst="reading"]').click();
  expect(await page.evaluate(() => JR.nexus && JR.nexus.st)).toBe('reading');
  expect(await page.evaluate(() => spread)).toBe(0);
  await expect(page.locator('#pages .page[data-p="0"] [data-jst="reading"]')).toHaveAttribute('aria-pressed', 'true');
  for (const [w, h] of await sizes(page)) { expect(h).toBeGreaterThanOrEqual(44); expect(w).toBeGreaterThanOrEqual(44); }
  expect(errors).toEqual([]);
});

test('[REQ-176] on a phone, tracking is in view without scrolling, targets are 44 px, and no bubble covers the book', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { errors } = await openApp(page);
  await ready(page);
  await page.evaluate(() => holoSay('A remark before the book is opened')); // the Curator is talking
  await findAndOpen(page, 'nexus', 'nexus', true);
  await expect(page.locator('#reader')).toBeVisible();
  const box = await page.locator('#pages .journey .jrow').boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(844);
  expect(await page.evaluate(() => document.getElementById('pages').scrollTop)).toBe(0);
  for (const [w, h] of await sizes(page)) { expect(h).toBeGreaterThanOrEqual(44); expect(w).toBeGreaterThanOrEqual(44); }
  await page.evaluate(() => holoSay('A remark while the book is open'));
  await expect(page.locator('#holoSay')).toBeHidden();
  // two interactions from Find: tap the result, tap Reading now
  await page.locator('#pages .journey [data-jst="reading"]').click();
  expect(await page.evaluate(() => JR.nexus && JR.nexus.st)).toBe('reading');
  expect(errors).toEqual([]);
});
