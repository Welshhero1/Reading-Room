// Permanent stars (REQ-269 to REQ-272): every finished title lights a small star in its room's galaxy, and it stays.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openAppNoDraw: openApp } = require('./helpers');
const R = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/05g-stars.js'), 'utf8') + ';({ starNext, mergeStars, starDice, starLive })');
const plain = x => JSON.parse(JSON.stringify(x)), M = 60e3, T = 1798800000000;
const DB = x => Object.assign({ state: {}, journey: {}, additions: {}, refresh: {}, finds: {} }, x);
const ready = page => page.waitForFunction(() => tasteReady && SYNC.ready && SYNC.jready, null, { timeout: 45_000 });
const space = async page => { await page.locator('#loading.done').waitFor({ state: 'attached', timeout: 45_000 }); await page.evaluate(() => constOpen()); await page.waitForFunction(() => CONST.test); };
const saved = page => page.evaluate(() => Object.fromEntries(Object.entries(window.__fakeDb.state || {}).filter(([k]) => k.startsWith('star_')).map(([k, v]) => [k.slice(5), v])));

test('[REQ-270] the rules: lit once, kept through a second reading, out only for a slip or a cleared status', () => {
  const n = (r, j, g) => { const x = R.starNext(r, j, g); return x && plain(x); }, lit = { at: T, room: 'books' }, out = { at: T + M, off: true };
  expect(n(undefined, { st: 'done', done: '2026-12-31', upd: T })).toEqual({ at: T, day: '2026-12-31' }); expect(n(undefined, { st: 'reading', upd: T })).toBe(null); expect(n(undefined, { st: 'done' })).toEqual({ at: 1, day: '' });
  expect(n(lit, { st: 'done', upd: T + 99 * M })).toBe(null);                                                      // a rating later changes nothing
  expect(n(lit, { st: 'reading', upd: T + 11 * M })).toBe(null); expect(n(lit, { st: 'want', upd: T + 11 * M })).toBe(null);   // again, later: it stays
  expect(n(lit, { st: 'reading', upd: T + 9 * M })).toEqual({ at: T + 9 * M, off: true });                          // a slip
  expect(n(lit, { rate: 4, upd: T + 99 * M })).toEqual({ at: T + 99 * M, off: true }); expect(n(lit, undefined, T + 99 * M)).toEqual({ at: T + 99 * M, off: true }); expect(n(lit, undefined, undefined)).toBe(null);
  expect(n(out, { st: 'done', upd: T })).toBe(null); expect(n(out, { st: 'done', upd: T + 2 * M })).toEqual({ at: T + 2 * M, day: '' });   // old news does not light it again; a new finish does
});
test('[REQ-270] between devices the newest wins, and only what the account lacks is sent', () => {
  const s = (at, x) => Object.assign({ at, room: 'music', group: 'g' }, x), m = (l, r) => plain(R.mergeStars(l, r));
  expect(m({ a: s(5) }, {})).toEqual({ stars: { a: s(5) }, push: ['a'], changed: false }); expect(m({}, { a: s(5) })).toEqual({ stars: { a: s(5) }, push: [], changed: true });
  expect(m({ a: s(5) }, { a: { at: 9, off: true } })).toEqual({ stars: { a: { at: 9, off: true } }, push: [], changed: true }); expect(m({ a: s(5) }, { a: s(5) })).toEqual({ stars: { a: s(5) }, push: [], changed: false });
  expect(m({ a: s(5, { sure: true }) }, { a: s(5) }).push).toEqual(['a']); expect(m({}, { a: { at: 'x' }, b: 7, c: { at: 4, room: 'attic' } }).stars).toEqual({});   // nonsense is left out
  const d = ['coint', 'nexus', 'm_ein_div'].map(R.starDice); expect(plain(d)).toEqual(plain(['coint', 'nexus', 'm_ein_div'].map(R.starDice))); d.flat().forEach(x => { expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThan(1); }); expect(new Set(d.flat()).size).toBe(9);
});
test('[REQ-269] [REQ-271] what was finished before has its star at once, in its own room\'s galaxy, without a flare', async ({ page }) => {
  const done = d => ({ st: 'done', done: d, upd: T });
  const { errors } = await openApp(page, { db: DB({ journey: { coint: done('2026-12-01'), superintel: done('2026-12-02'), m_ein_div: done('2026-12-03'), nexus: { st: 'reading', since: T, upd: T } } }) }); await ready(page);
  await expect.poll(async () => Object.keys(await saved(page)).sort()).toEqual(['coint', 'm_ein_div', 'superintel']); const s = await saved(page);
  expect(s.coint).toEqual({ at: T, day: '2026-12-01', room: 'books', group: 'n_work', sure: true }); expect(s.m_ein_div).toEqual({ at: T, day: '2026-12-03', room: 'music', group: 'm_piano' });
  await space(page); expect(Object.keys(await page.evaluate(() => CONST.test.stars())).sort()).toEqual(['coint', 'superintel']); await expect(page.locator('.cst-sub')).toContainText('2 stars made.'); expect(await page.evaluate(() => Object.keys(STARNEW))).toEqual([]);
  await page.evaluate(() => CONST.test.go({ lv: 'universe' })); await expect.poll(() => page.evaluate(() => Object.keys(CONST.test.stars()).length)).toBe(3); expect(errors).toEqual([]);   // every room's, in the universe
});
test('[REQ-269] [REQ-270] finishing lights a star; listening again keeps it, in the same place; a slip puts it out', async ({ page }) => {
  await page.clock.setFixedTime(new Date(T)); const { errors } = await openApp(page, { local: { 'reading-room-dimension': 'music' }, db: DB({ journey: { m_ein_div: { st: 'reading', since: T - 9 * M, upd: T - 9 * M } } }) }); await ready(page); await space(page);
  const stars = () => page.evaluate(() => CONST.test.stars()), set = st => page.evaluate(s => setJourney('m_ein_div', { st: s }), st); expect(await stars()).toEqual({});
  await page.evaluate(() => CONST.test.select('m_ein_div')); await page.locator('.cst-card [data-done]').click(); await expect(page.locator('#toast')).toHaveText('Heard "Divenire". A new star in this galaxy');
  await page.evaluate(() => CONST.test.go({ lv: 'sun', key: 'm_piano' })); await expect.poll(async () => Object.keys(await stars())).toEqual(['m_ein_div']);   // beside its own sun
  await expect.poll(() => page.evaluate(() => STARNEW.m_ein_div > 0)).toBe(true);                                        // its one flare has begun, now that it has been seen
  await page.waitForTimeout(700); await page.evaluate(() => CONST.test.go({ lv: 'galaxy' })); await expect.poll(() => page.evaluate(() => { const a = CONST.test.at(); return a.busy ? '' : a.lv; })).toBe('galaxy'); const spot = (await stars()).m_ein_div; expect(spot).toHaveLength(3);
  await page.clock.setFixedTime(new Date(T + 60 * M)); await set('reading'); expect(await page.evaluate(() => JR.m_ein_div.done)).toBeUndefined(); await expect.poll(async () => (await stars()).m_ein_div).toEqual(spot);
  await set('done'); await page.waitForTimeout(900); expect((await saved(page)).m_ein_div).toMatchObject({ at: T, room: 'music' });                       // the same star, not a second
  await set(''); await expect.poll(stars).toEqual({}); await expect.poll(async () => (await saved(page)).m_ein_div.off).toBe(true);
  await page.clock.setFixedTime(new Date(T + 90 * M)); await set('done'); await expect.poll(async () => Object.keys(await stars())).toEqual(['m_ein_div']); await page.clock.setFixedTime(new Date(T + 92 * M)); await set('reading'); await expect.poll(stars).toEqual({}); expect(errors).toEqual([]);
});
test('[REQ-270] [REQ-271] a star outlives its title\'s place on the shelves, and comes from the account', async ({ page }) => {
  await openApp(page, { db: DB({ state: { star_u_gone1: { at: T, day: '2026-11-01', room: 'books', group: 'f_space', sure: true }, star_bad: { at: 'no' } } }) }); await ready(page); await space(page);
  await expect.poll(async () => Object.keys(await page.evaluate(() => CONST.test.stars()))).toEqual(['u_gone1']); await page.waitForTimeout(900); expect((await saved(page)).u_gone1.off).toBeUndefined();   // not in the journey is not "cleared"
});
test('[REQ-272] a finished planet keeps its colour, and looking lights nothing', async ({ page }) => {
  await openApp(page, { db: DB() }); await ready(page); await space(page); await expect(page.locator('.cst-sub')).not.toContainText('made'); await page.evaluate(() => { CONST.test.select('coint'); showReader(BY_ID.coint); hideReader(); }); await page.waitForTimeout(900); expect(await saved(page)).toEqual({});
  const c = await page.evaluate(() => { const D = CONST.test.data(), i = D.by.coint, A = galaxyArt({ getPixelRatio: () => 1 }), col = st => { const g = A.planet(Object.assign({}, i, { st }), '#ff0000', []); return [g.children[0].material.color.getHexString(), g.children.length]; }; return [col(''), col('done')]; });
  expect(c[1][0]).toBe(c[0][0]); expect(c[1][1]).toBe(c[0][1] + 1);   // the same colour, with a halo
});
test('[REQ-271] a star put back from a backup counts as the newest', () => {
  const B = require('../tools/drive-export/backup'), db = DB({ state: { star_coint: { at: T, room: 'books', group: 'n_work' } } }), now = T + 99 * M;
  const ops = B.restore(B.save(db, 'd'), DB({ state: { star_coint: { at: T + M, off: true } } }), {}, now, false).ops; expect(ops).toHaveLength(1); expect(ops[0]).toMatchObject({ path: 'state/star_coint', data: { at: now, room: 'books' } });
});
