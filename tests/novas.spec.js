// Supernovas (REQ-273 to REQ-278): a group's sun grows with what is finished; when all of it is, the owner may set it off.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openAppNoDraw: openApp } = require('./helpers');
const R = vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/js/05h-novas.js'), 'utf8') + ';({ novaCount, novaSun, novaDue, novaAfter, mergeNovas, novaWhole })');
const plain = x => JSON.parse(JSON.stringify(x)), T = 1798800000000;
const I = (...ids) => ids.map(id => ({ id, vols: [] })), lit = (...ids) => id => ids.includes(id), rec = x => Object.assign({ at: 5, n: 0, ids: [], past: [] }, x);
const phase = (r, items, l) => { const s = R.novaSun([R.novaCount(r, items, l)]); return [s.phase, s.done, s.of]; };

test('[REQ-273] [REQ-274] the rules: the whole group, at least three real finishes, and a finish line that does not move', () => {
  expect(phase(null, I('a', 'b', 'c'), lit())).toEqual(['burn', 0, 3]); expect(phase(null, I('a', 'b', 'c'), lit('a', 'b'))).toEqual(['burn', 2, 3]); expect(phase(null, I('a', 'b', 'c'), lit('a', 'b', 'c'))).toEqual(['ready', 3, 3]);
  const r = rec({ ids: ['a', 'b', 'c', 'd'] }); expect(phase(r, I('a', 'b', 'c', 'd', 'new'), lit('a', 'b', 'c'))).toEqual(['burn', 3, 4]); expect(phase(r, I('a', 'b', 'c', 'd', 'new'), lit('a', 'b', 'c', 'd'))).toEqual(['ready', 4, 4]);   // a late arrival is for the next star
  expect(phase(r, I('a', 'b', 'c'), lit('a', 'b', 'c'))).toEqual(['ready', 3, 3]); expect(phase(r, I('a', 'b'), lit('a', 'b'))).toEqual(['burn', 2, 2]); expect(phase(r, I(), lit())).toEqual(['burn', 0, 0]);   // taken off the shelves: not in the way, but clearing alone is never enough
  expect(phase(r, I('a', 'b'), lit('a', 'b', 'c'))[0]).toBe('ready');                                                   // finished, then taken off: still finished
  const series = [{ id: 's', vols: ['v1', 'v2'] }].concat(I('a', 'b')); expect(phase(null, series, lit('a', 'b', 'v1'))[0]).toBe('burn'); expect(phase(null, series, lit('a', 'b', 'v1', 'v2'))[0]).toBe('ready'); expect(phase(null, series, lit('a', 'b', 's'))[0]).toBe('ready');
  expect(phase(null, I('a', 'b', 'c').concat({ id: 'x', vols: [], coming: true }), lit('a', 'b', 'c'))[0]).toBe('ready');   // not out yet: nobody could finish it
});
test('[REQ-274] the count begins at the first finish, for every group that shares the sun', () => {
  const C = (r, a, b, l) => ({ g: R.novaCount(r.g, a, l), h: R.novaCount(r.h, b, l) }), due = (r, a, b, l) => plain(R.novaDue(r, C(r, a, b, l), T));
  expect(due({}, I('a', 'b'), I('c'), lit())).toEqual({}); expect(due({}, I('a', 'b'), I('c'), lit('a'))).toEqual({ g: { at: T, n: 0, ids: ['a', 'b'], past: [] }, h: { at: T, n: 0, ids: ['c'], past: [] } });
  const r = { g: rec({ ids: ['a', 'b'] }), h: rec({ ids: ['c'] }) }; expect(due(r, I('a', 'b', 'new'), I('c'), lit('a'))).toEqual({}); expect(R.novaSun(Object.values(C(r, I('a', 'b', 'new'), I('c'), lit('a', 'b', 'c')))).phase).toBe('ready'); expect(due(r, I('a', 'b', 'new'), I('c'), lit('a', 'b', 'c'))).toEqual({});
  expect(due({ g: rec({ ids: ['a', 'b'] }) }, I('a', 'b', 'new'), [], lit('a', 'b')).g.ids).toEqual(['a', 'b', 'new']);   // ran out with only two finished: it takes in what has come since, and never sticks
});
test('[REQ-275] after it has gone off: a cloud, until three new titles make another star', () => {
  const items = I('a', 'b', 'c'), all = lit('a', 'b', 'c'), r = plain(R.novaAfter(rec({ ids: ['a', 'b', 'c'] }), R.novaCount(rec({ ids: ['a', 'b', 'c'] }), items, all), T)); expect(r).toEqual({ at: T, n: 1, ids: [], past: ['a', 'b', 'c'] });
  expect(phase(r, items, all)).toEqual(['after', 0, 0]); expect(phase(r, items.concat(I('d', 'e')), all)[0]).toBe('after'); expect(phase(r, items.concat(I('d', 'e', 'f')), all)).toEqual(['burn', 0, 3]); expect(phase(r, items.concat(I('d', 'e', 'f')), () => true)[0]).toBe('ready');
});
test('[REQ-277] between devices: the newest wins, and a supernova on either is never undone', () => {
  const m = (l, r) => plain(R.mergeNovas(l, r)), a = rec({ at: 9, ids: ['a', 'b'] }), fired = rec({ at: 7, n: 1, past: ['a', 'b'] });
  expect(m({ k: a }, {})).toEqual({ novas: { k: a }, push: ['k'], changed: false }); expect(m({}, { k: a })).toEqual({ novas: { k: a }, push: [], changed: true }); expect(m({ k: a }, { k: a })).toEqual({ novas: { k: a }, push: [], changed: false });
  const x = m({ k: a }, { k: fired }).novas.k; expect(x).toEqual({ at: 9, n: 1, ids: [], past: ['a', 'b'] }); expect(m({ k: x }, { k: x }).push).toEqual([]); expect(m({}, { k: { at: 'no' }, j: 3 }).novas).toEqual({});
});

const DB = x => Object.assign({ state: {}, journey: {}, additions: {}, refresh: {}, finds: {} }, x), K = 'm_piano';
const find = { dim: 'music', w: 'ai', t: 'Copper Tides', a: 'A Pianist', why: 'Quiet piano.', hook: 'neoclassical piano', by: 'weekly' };
async function piano(page, options) { const r = await openApp(page, Object.assign({ db: DB({ finds: { x1: Object.assign({ at: Date.now() }, find) } }) }, options, { local: { 'reading-room-dimension': 'music', 'rotunda-last-view': 'space' } }));
  await page.waitForFunction(() => CONST.test && SYNC.ready && SYNC.jready && tasteReady, null, { timeout: 45_000 }); await page.evaluate(k => { window.__ids = CONST.test.data().suns.find(s => s.keys.includes(k)).items.map(i => i.id); CONST.test.go({ lv: 'sun', key: k }); }, K); await expect.poll(() => page.evaluate(() => { const a = CONST.test.at(); return a.busy ? '' : a.lv; })).toBe('sun'); return r; }
const finish = (page, from, to) => page.evaluate(([a, b]) => __ids.slice(a, b).forEach(id => setJourney(id, { st: 'done' })), [from, to]), nova = page => page.evaluate(k => CONST.test.nova(k), K), saved = page => page.evaluate(k => (window.__fakeDb.state || {})['nova_music_' + k] || null, K);

test('[REQ-273] [REQ-274] [REQ-275] [REQ-276] finish a group, let it go, and find what is new in the cloud; the shelves are untouched', async ({ page }) => {
  const { errors } = await piano(page); const N = await page.evaluate(() => __ids.length), sub = page.locator('.cst-sub'), panel = page.locator('.cst-nova'); await expect(sub).not.toContainText('finished.'); await expect(panel).toBeHidden(); expect(await saved(page)).toBe(null);
  await finish(page, 0, -1); await expect(sub).toContainText(`${N - 1} of ${N} finished.`); await expect(panel).toBeHidden(); await expect.poll(async () => ((await saved(page)) || { ids: [] }).ids.length).toBe(N);
  await finish(page, -1); await expect(panel).toContainText(`All ${N} finished`); await expect.poll(async () => (await nova(page)).colour, { timeout: 15_000 }).toMatch(/^#ff[89]/);   // swollen and red, and it waits
  await page.waitForTimeout(1200); expect((await saved(page)).n).toBe(0); const before = await page.evaluate(() => JSON.stringify([BOOKS.map(b => b.id), JR, HIDDEN]));
  await panel.locator('[data-boom]').click(); expect((await nova(page)).going).toBe(true); await expect(page.locator('.cst-skip')).toBeFocused(); await expect.poll(async () => (await saved(page)).n).toBe(1);   // saved at once, whatever happens to the picture
  await page.evaluate(() => CONST.refresh()); expect((await nova(page)).going).toBe(true);                                 // the shelves changing underneath does not stop it
  await expect.poll(async () => (await nova(page)).going, { timeout: 15_000 }).toBe(false); await expect(panel).toContainText('New suggestions for this group are in the cloud'); expect(await nova(page)).toMatchObject({ phase: 'after', n: 1, cloud: true });
  expect(await page.evaluate(() => JSON.stringify([BOOKS.map(b => b.id), JR, HIDDEN]))).toBe(before); expect(Object.keys(await page.evaluate(() => CONST.test.stars()))).toHaveLength(N);
  await page.locator('.cst-row button', { hasText: 'Copper Tides' }).click(); await expect(page.locator('.cst-card [data-fkeep]')).toBeVisible(); await expect(panel).toBeHidden(); await page.keyboard.press('Escape'); await expect(panel).toBeVisible();
  await panel.locator('[data-boom]').click(); await page.keyboard.press('Escape'); expect(await nova(page)).toMatchObject({ going: false, n: 1 }); expect(await page.evaluate(() => CONST.open)).toBe(true);   // watch again, cut short: it is not counted twice
  await panel.locator('[data-gal]').click(); await expect.poll(() => page.evaluate(() => { const a = CONST.test.at(); return a.busy ? '' : a.lv; })).toBe('galaxy'); expect((await nova(page)).cloud).toBe(true); expect(errors).toEqual([]);
});
test('[REQ-276] with reduced motion it fades to the cloud, with no flash', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await piano(page); await finish(page, 0, 99); await page.locator('.cst-nova [data-boom]').click(); expect(await nova(page)).toMatchObject({ going: false, phase: 'after', cloud: true }); await expect(page.locator('.cst-skip')).toBeHidden(); await expect(page.locator('.cst-nova .cst-primary')).toBeFocused();
});
test('[REQ-277] [REQ-278] another device shows it too; the galaxy says what is ready; nothing goes off by itself', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await piano(page); await finish(page, 0, 99); await expect(page.locator('.cst-nova')).toBeVisible();
  const small = await page.locator('.cst-nova button').evaluateAll(b => b.filter(x => x.getBoundingClientRect().height < 44).length); expect(small).toBe(0); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await expect(page.locator('.cst-cur')).toBeHidden();
  await page.locator('.cst-nova [data-shut]').click(); await expect(page.locator('.cst-nova')).toBeHidden(); await expect(page.locator('.cst-cur')).toBeVisible(); await page.evaluate(() => CONST.test.go({ lv: 'galaxy' })); await expect(page.locator('.cst-l', { hasText: 'Piano' })).toContainText('ready to go');
  await page.evaluate(([k, t]) => window.claude.use('db').then(db => db.collection('state').doc('nova_music_' + k).set({ at: t, n: 1, ids: [], past: __ids })), [K, Date.now() + 9999]); await expect.poll(async () => (await nova(page)).phase).toBe('after'); await expect(page.locator('.cst-l', { hasText: 'Piano' })).not.toContainText('ready');
});
test('[REQ-277] a supernova put back from a backup counts as the newest', () => {
  const B = require('../tools/drive-export/backup'), r = { at: 5, n: 1, ids: [], past: ['a'] }, ops = B.restore(B.save(DB({ state: { nova_music_g: r } }), 'd'), DB(), {}, T, false).ops; expect(ops).toHaveLength(1); expect(ops[0]).toMatchObject({ path: 'state/nova_music_g', data: { at: T, n: 1 } });
});
