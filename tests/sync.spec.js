// Account sync for the reading journey: a failed save is kept and sent again (REQ-173), a removal stays removed on every
// device (REQ-174), and a change still waiting survives a reload without ever overwriting a newer one (REQ-175).
// The rules are pure (src/js/05b-sync-rules.js) and tested first without a browser; then the room is tested with the
// stand-in account database from tests/helpers.js, which can fail writes and write as another device would.
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { openApp } = require('./helpers');

const src = fs.readFileSync(path.join(__dirname, '../src/js/05b-sync-rules.js'), 'utf8');
const R = vm.runInContext(src + '\n;({ journeyMerge, journeyTomb, cleanJourney, syncRetryDelay })', vm.createContext({}));

test.describe('sync rules (pure)', () => {
  test('[REQ-174] a deletion marker removes an older local copy and is not sent back', () => {
    const m = R.journeyMerge({ dune: { st: 'want', upd: 100 } }, { dune: R.journeyTomb(200) }, {}, true);
    expect(m.jr).toEqual({});
    expect(m.push).toEqual([]);
  });
  test('[REQ-174] a change made here after the removal elsewhere wins and is sent', () => {
    const m = R.journeyMerge({ dune: { st: 'reading', upd: 300 } }, { dune: R.journeyTomb(200) }, {}, false);
    expect(m.jr.dune.st).toBe('reading');
    expect(m.push).toEqual(['dune']);
  });
  test('[REQ-063] on first contact, an item new on this device is sent; later, one missing from the account is dropped', () => {
    expect(R.journeyMerge({ nexus: { st: 'want', upd: 5 } }, {}, {}, true)).toMatchObject({ jr: { nexus: { st: 'want' } }, push: ['nexus'] });
    expect(R.journeyMerge({ nexus: { st: 'want', upd: 5 } }, {}, {}, false)).toMatchObject({ jr: {}, push: [] });
  });
  test('[REQ-173] an item whose save is still waiting is kept, even if the account has never heard of it', () => {
    const m = R.journeyMerge({ nexus: { st: 'want', upd: 5 } }, {}, { nexus: { st: 'want', upd: 5 } }, false);
    expect(m.jr.nexus.st).toBe('want');
    expect(m.drop).toEqual([]);
  });
  test('[REQ-173] a removal still waiting keeps the item removed here, even though the account still has it', () => {
    const m = R.journeyMerge({}, { dune: { st: 'want', upd: 100 } }, { dune: R.journeyTomb(200) }, false);
    expect(m.jr).toEqual({});
    expect(m.drop).toEqual([]);
  });
  test('[REQ-175] a waiting change older than the account copy is dropped, and the account copy is taken', () => {
    const m = R.journeyMerge({ dune: { st: 'want', upd: 100 } }, { dune: { st: 'done', done: '2026-12-01', upd: 500 } }, { dune: { st: 'want', upd: 100 } }, false);
    expect(m.drop).toEqual(['dune']);
    expect(m.jr.dune).toMatchObject({ st: 'done', upd: 500 });
  });
  test('[REQ-062] newest upd wins per item; an equal or older account copy never replaces a newer local one', () => {
    expect(R.journeyMerge({ a: { st: 'want', upd: 9 } }, { a: { st: 'done', upd: 5 } }, {}, false)).toMatchObject({ jr: { a: { st: 'want' } }, push: ['a'] });
    expect(R.journeyMerge({ a: { st: 'want', upd: 5 } }, { a: { st: 'done', upd: 9 } }, {}, false)).toMatchObject({ jr: { a: { st: 'done' } }, push: [] });
  });
  test('account documents are cleaned: unknown statuses and empty entries are not kept', () => {
    expect(R.cleanJourney({ st: 'bogus', upd: 3 })).toBeNull();
    expect(R.cleanJourney({ st: 'want', rate: 9, upd: 3 })).toEqual({ st: 'want', rate: 5, upd: 3 });
    expect(R.cleanJourney(R.journeyTomb(4))).toBeNull();
  });
  test('[REQ-173] retries back off: 2 s, 8 s, 30 s, then every minute', () => {
    expect([1, 2, 3, 4, 9].map(R.syncRetryDelay)).toEqual([2000, 8000, 30000, 60000, 60000]);
  });
});

const ready = page => expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
const account = page => page.evaluate(() => JSON.parse(JSON.stringify(window.__fakeDb.journey || {})));
const local = page => page.evaluate(() => JSON.parse(JSON.stringify(JR)));
const connected = page => page.waitForFunction(() => SYNC.db && SYNC.jready, null, { timeout: 10_000 });

test('[REQ-173] a save that fails is kept, sent again, and arrives; it is not silent', async ({ page }) => {
  const { errors } = await openApp(page, { db: { journey: {} } });
  await ready(page); await connected(page);
  await page.evaluate(() => { window.__dbFailNext = 2; setJourney('nexus', { st: 'want' }); });
  // the first two sends fail: the owner is told once, and the change waits on this device
  await expect(page.locator('#toast')).toContainText("Couldn't save to your account", { timeout: 15_000 });
  expect((await account(page)).nexus).toBeUndefined();
  expect((await local(page)).nexus.st).toBe('want');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('reading-room-sync-queue-v1'))['journey/nexus'].st)).toBe('want');
  await page.evaluate(() => window.dispatchEvent(new Event('online'))); // the connection is back: try now
  await page.waitForFunction(() => (window.__fakeDb.journey || {}).nexus, null, { timeout: 15_000 });
  expect((await account(page)).nexus.st).toBe('want');
  await expect(page.locator('#toast')).toContainText('Saved to your account', { timeout: 5_000 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('reading-room-sync-queue-v1')))).toEqual({});
  expect(errors).toEqual([]);
});

test('[REQ-173] while a failed save waits, news from the account does not wipe the item off this device', async ({ page }) => {
  const { errors } = await openApp(page, { db: { journey: {} } });
  await ready(page); await connected(page);
  await page.evaluate(() => { window.__dbFailNext = 1; setJourney('nexus', { st: 'want' }); });
  await page.waitForFunction(() => SYNC.tries['journey/nexus'] === 1, null, { timeout: 5_000 });
  // another device changes a different item: before the fix, this answer removed 'nexus' from this device
  await page.evaluate(() => window.__dbRemoteWrite('journey', 'coint', { st: 'reading', since: 1, upd: Date.now() }));
  await page.waitForFunction(() => JR.coint && JR.coint.st === 'reading', null, { timeout: 5_000 });
  expect((await local(page)).nexus.st).toBe('want');
  await page.waitForFunction(() => (window.__fakeDb.journey || {}).nexus, null, { timeout: 15_000 });
  expect(errors).toEqual([]);
});

test('[REQ-174] removing an item leaves a deletion marker in the account', async ({ page }) => {
  const { errors } = await openApp(page, { db: { journey: {} } });
  await ready(page); await connected(page);
  await page.evaluate(() => setJourney('nexus', { st: 'want' }));
  await page.waitForFunction(() => ((window.__fakeDb.journey || {}).nexus || {}).st === 'want', null, { timeout: 5_000 });
  await page.evaluate(() => setJourney('nexus', { st: '' }));
  await page.waitForFunction(() => ((window.__fakeDb.journey || {}).nexus || {}).del === true, null, { timeout: 5_000 });
  expect((await local(page)).nexus).toBeUndefined();
  expect(errors).toEqual([]);
});

test('[REQ-174] a device with an older copy does not bring back an item removed elsewhere', async ({ page }) => {
  // This browser still holds 'dune' from before; meanwhile the phone removed it (the account holds the marker).
  const { errors } = await openApp(page, {
    local: { 'reading-room-journey-v1': { dune: { st: 'want', since: 1000, upd: 1000 } } },
    db: { journey: { dune: { del: true, upd: 2000 } } },
  });
  await ready(page); await connected(page);
  await page.waitForFunction(() => !JR.dune, null, { timeout: 5_000 });
  await page.waitForTimeout(800); // give any (wrong) re-send time to happen
  expect((await account(page)).dune).toEqual({ del: true, upd: 2000 });
  expect(await page.evaluate(() => myList.includes('dune'))).toBe(false);
  expect(errors).toEqual([]);
});

test('[REQ-175] a change still waiting from the last visit is sent on the next', async ({ page }) => {
  const { errors } = await openApp(page, {
    local: {
      'reading-room-journey-v1': { dune: { st: 'reading', since: 1000, upd: 5000 } },
      'reading-room-sync-queue-v1': { 'journey/dune': { st: 'reading', since: 1000, upd: 5000 } },
    },
    db: { journey: { dune: { st: 'want', since: 1000, upd: 1000 } } },
  });
  await ready(page); await connected(page);
  await page.waitForFunction(() => ((window.__fakeDb.journey || {}).dune || {}).st === 'reading', null, { timeout: 5_000 });
  expect((await local(page)).dune.st).toBe('reading');
  expect(errors).toEqual([]);
});

test('[REQ-175] a waiting change older than the account copy is dropped, never sent over the newer one', async ({ page }) => {
  const { errors } = await openApp(page, {
    local: {
      'reading-room-journey-v1': { dune: { st: 'want', since: 1000, upd: 1000 } },
      'reading-room-sync-queue-v1': { 'journey/dune': { st: 'want', since: 1000, upd: 1000 } },
    },
    db: { journey: { dune: { st: 'done', done: '2026-12-01', since: 1000, upd: 9000 } } },
  });
  await ready(page); await connected(page);
  await page.waitForFunction(() => JR.dune && JR.dune.st === 'done', null, { timeout: 5_000 });
  await page.waitForTimeout(800);
  expect((await account(page)).dune.st).toBe('done');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('reading-room-sync-queue-v1')))).toEqual({});
  expect(errors).toEqual([]);
});
