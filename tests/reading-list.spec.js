// My list is now a view of the journey: everything marked Want or Reading (REQ-072).
// The old stored list, in the browser and in the account, is migrated once without losing anything (REQ-089).
const { test, expect } = require('@playwright/test');
const { openAppNoDraw: openApp } = require('./helpers');   // nothing here looks at the picture

const ready = page => expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
const state = page => page.evaluate(() => ({ list: myList.slice(), jr: JSON.parse(JSON.stringify(JR)), legacy: JSON.parse(localStorage.getItem('reading-room-list-v1')) }));

test('[REQ-089] the reading list saved in this browser becomes Want, in order; finished books stay finished', async ({ page }) => {
  const { errors } = await openApp(page, { local: {
    'reading-room-list-v1': ['nexus', 'coint', 'dune'],
    'reading-room-journey-v1': { dune: { st: 'done', done: '2026-11-01', upd: 1 } },
  } });
  await ready(page);
  const s = await state(page);
  expect(s.list).toEqual(['nexus', 'coint']);
  expect(s.jr.nexus.st).toBe('want');
  expect(s.jr.coint.st).toBe('want');
  expect(s.jr.dune).toMatchObject({ st: 'done', done: '2026-11-01' });
  expect(s.legacy).toEqual([]); // migrated once: emptied, so it is never applied again
  expect(errors).toEqual([]);
});

test('[REQ-089] the reading list saved in the account is migrated, then removed from the account', async ({ page }) => {
  const { errors } = await openApp(page, { db: { state: { list: { ids: ['nexus', 'coint'] } }, journey: {} } });
  await ready(page);
  await page.waitForFunction(() => JR.nexus && JR.coint && !(window.__fakeDb.state || {}).list, null, { timeout: 10_000 });
  const s = await state(page);
  expect(s.list).toEqual(['nexus', 'coint']);
  const db = await page.evaluate(() => window.__fakeDb);
  expect(db.journey.nexus.st).toBe('want'); // the new status reached the account too
  expect(db.journey.coint.st).toBe('want');
  expect(errors).toEqual([]);
});

test('[REQ-072] adding to My list marks Want; Reading stays on the list; removing clears the status', async ({ page }) => {
  const { errors } = await openApp(page);
  await ready(page);
  await page.evaluate(() => toggleList('coint'));
  expect((await state(page)).jr.coint.st).toBe('want');
  await page.evaluate(() => setJourney('coint', { st: 'reading' }));
  let s = await state(page);
  expect(s.list).toContain('coint');
  await page.evaluate(() => setJourney('coint', { st: 'done' }));
  expect((await state(page)).list).not.toContain('coint');
  await page.evaluate(() => { toggleList('coint'); toggleList('coint'); });
  s = await state(page);
  expect(s.list).not.toContain('coint');
  expect(s.jr.coint).toBeUndefined();
  expect(errors).toEqual([]);
});

test('[REQ-090] statuses that arrive from the account show on the list, in the order they were added', async ({ page }) => {
  // A device with nothing saved locally, like a new phone: everything comes from the account.
  const { errors } = await openApp(page, { db: { journey: {
    coint: { st: 'want', since: 3, upd: 5 },
    dune: { st: 'reading', since: 1, upd: 30 },
    nexus: { st: 'want', since: 2, upd: 20 },
  } } });
  await ready(page);
  await page.waitForFunction(() => JR.coint && JR.dune && JR.nexus, null, { timeout: 10_000 });
  const s = await state(page);
  expect(s.list).toEqual(['dune', 'nexus', 'coint']);
  expect(await page.locator('#listCount').textContent()).toBe('3');
  await page.evaluate(() => { renderMyList(); });
  await expect(page.locator('#myList [data-rm]')).toHaveCount(2); // Want to read rows: Nexus, Co-Intelligence
  expect(errors).toEqual([]);
});
