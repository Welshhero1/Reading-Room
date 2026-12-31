// Refresh the shelves (REQ-221 to REQ-225). Rules first (src/js/05d), then the panel in each room.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openAppNoDraw: openApp } = require('./helpers');   // nothing here looks at the picture

const src = f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8');
const { shelfCandidates, mergeStay } = vm.runInContext(src('05b-kept-items.js') + src('05d-shelves.js') + '\n;({ shelfCandidates, mergeStay })', vm.createContext({}));
const plain = x => JSON.parse(JSON.stringify(x));

test('[REQ-221] the list holds only what the owner has shown no interest in, oldest first', () => {
  const b = (id, y, x) => Object.assign({ id, t: 'T ' + id, a: 'A', y }, x);
  const S = { journey: { want: { st: 'want' }, rated: { rate: 3 }, noted: { note: 'n' }, vol2: { st: 'done' } }, owned: id => id === 'own' || id === 'v1', like: ['liked'], dislike: [], hidden: [], kept: { chosen: { t: 'T', a: 'A', at: 1, chosen: true } } };
  const items = [b('new', '2024'), b('old', '1998'), b('want', '1'), b('rated', '1'), b('noted', '1'), b('own', '1'), b('liked', '1'), b('chosen', '1'), b('added', '1', { mine: true }), b('link', '1', { source: true }),
    b('stay', '1'), b('undone', '2010'), b('series', '1', { vols: [{ id: 'v1' }] }), b('read', '1', { vols: [{ id: 'vol2' }] }), b('untouched', '2001', { vols: [{ id: 'v9' }] })];
  expect(shelfCandidates(items, S, { stay: { on: true, at: 1 }, undone: { on: false, at: 2 } }).map(x => x.id)).toEqual(['old', 'untouched', 'undone', 'new', 'link']);   // REQ-237: a link has no year, so it comes last
});
test('[REQ-222] Stay: the newest answer wins between devices', () => {
  expect(plain(mergeStay({ a: { on: true, at: 5 }, b: { on: true, at: 1 } }, { a: { on: false, at: 2 }, b: { on: false, at: 3 } }))).toEqual({ stay: { a: { on: true, at: 5 }, b: { on: false, at: 3 } }, push: true });
  expect(plain(mergeStay({}, { a: { on: true, at: 5 } })).push).toBe(false);
});
test('[REQ-224] by voice: changing your mind puts a removed item back on the shelf', () => {
  const { sync } = require('../tools/drive-export/sync'), { render, parseFile } = require('../tools/drive-export/render'), CAT = require('../tools/drive-export/load-catalogue').loadCatalogue();
  const db = { journey: {}, state: { taste: { like: [], dislike: [{ id: 'coint', t: 'x', a: 'y', dim: 'books', cleared: true }], hidden: ['coint'], at: { coint: 5 } } }, additions: {}, refresh: {}, notebooks: {} };
  const files = render(CAT, db, {}, { date: '2026-12-30' }).files, B = parseFile(files.books).blocks.get('coint');
  expect(files.books).toContain('not for me (hidden)');
  const ops = sync(db, {}, files, [{ name: 'applied 2026-12-30T10:00:00.000Z made 2026-12-30T09:59:00.000Z change x.txt', text: `${B.code} | liked: no` }], CAT).ops;
  expect(ops.find(o => o.path === 'state/taste').data).toMatchObject({ dislike: [], hidden: [] });
});

/* ---------- in the room ---------- */
const DB = extra => Object.assign({ state: {}, journey: {}, additions: {}, refresh: {}, finds: {} }, extra);
const panel = page => page.locator('#shelfDrawer');
const open = async (page, opts) => {
  const r = await openApp(page, opts); await page.locator('#loading.done').waitFor({ state: 'attached', timeout: 45_000 }); await page.waitForFunction(() => SYNC.jready && SHELF.ready && tasteReady);
  await page.locator(page.viewportSize().width <= 760 ? '#phLib' : '#openLib').click(); await page.locator('[data-fd-shelves]').click(); await expect(panel(page)).toHaveClass(/open/); return r; };
const first = page => panel(page).locator('details[open] .sh-row').first();
const idOf = row => row.locator('[data-sh="pick"]').getAttribute('data-id');

for (const room of ['books', 'music', 'screen', 'games']) test(`[REQ-221] [REQ-223] [REQ-224] ${room}: remove several at once, undo, and put one back`, async ({ page }) => {
  const { errors } = await open(page, { local: { 'reading-room-dimension': room }, db: DB(), sample: [] });
  const start = await page.evaluate(() => ({ n: BOOKS.length, d: books3d.length })), rows = panel(page).locator('details[open] .sh-row'), ids = [await idOf(rows.nth(0)), await idOf(rows.nth(1))];
  const remove = panel(page).locator('[data-sh="remove"]'), on = () => page.evaluate(i => [BOOKS.length, books3d.length, ...i.map(x => !!BY_ID[x])], ids);
  await expect(remove).toBeDisabled();
  await rows.nth(0).locator('[data-sh="pick"]').click(); await rows.nth(1).locator('[data-sh="pick"]').click();
  await expect(remove).toHaveText(/^Remove 2 /);
  expect(await on()).toEqual([start.n, start.d, true, true]);   // choosing alone removes nothing
  await remove.click();
  await expect(panel(page).locator('#shelfSaid')).toContainText('Removed 2'); expect(await on()).toEqual([start.n - 2, start.d - 2, false, false]);
  await expect.poll(() => page.evaluate(() => { const t = window.__fakeDb.state.taste || {}; return [t.hidden, (t.dislike || []).map(x => [x.id, x.dim, x.cleared])]; })).toEqual([ids, ids.map(i => [i, room, true])]);
  await panel(page).locator('[data-sh="undo"]').click(); expect(await on()).toEqual([start.n, start.d, true, true]);
  await rows.nth(0).locator('[data-sh="pick"]').click(); await remove.click(); expect(await on()).toEqual([start.n - 1, start.d - 1, false, true]);
  await panel(page).locator('[data-shelf="gone"] summary').click(); await panel(page).locator('[data-sh="back"]').click();
  expect(await on()).toEqual([start.n, start.d, true, true]);
  await expect.poll(() => page.evaluate(() => window.__fakeDb.state.taste.hidden)).toEqual([]);
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0);   // clearing never asks Claude
  expect(errors).toEqual([]);
});

test('[REQ-222] Stay takes an item off the list for good, and Undo brings it back', async ({ page }) => {
  const { errors } = await open(page, { db: DB() }), id = await idOf(first(page));
  await first(page).locator('[data-sh="stay"]').click();
  await expect(panel(page).locator(`[data-id="${id}"]`)).toHaveCount(0); expect(await page.evaluate(i => !!BY_ID[i], id)).toBe(true);
  await expect.poll(() => page.evaluate(i => (((window.__fakeDb.state.shelves || {}).stay || {})[i] || {}).on, id)).toBe(true);
  await panel(page).locator('[data-sh="undo"]').click(); await expect(first(page).locator('[data-sh="pick"]')).toHaveAttribute('data-id', id);
  expect(errors).toEqual([]);
});

test('[REQ-223] [REQ-224] a removal is still there after a reload, and a change made elsewhere shows at once', async ({ page }) => {
  const taste = { like: [], dislike: [{ id: 'coint', t: 'Co-Intelligence', a: 'x', dim: 'books', cleared: true }], hidden: ['coint'], at: { coint: 5 } };
  const { errors } = await open(page, { db: DB({ state: { taste } }) });
  expect(await page.evaluate(() => !!BY_ID.coint)).toBe(false);
  await expect(panel(page).locator('[data-shelf="gone"] .sh-n')).toHaveText('1');
  const put = t => page.evaluate(v => window.claude.use('db').then(db => db.collection('state').doc('taste').set(v)), t);
  await put({ like: [], dislike: [], hidden: [], at: { coint: 9 } });
  await expect.poll(() => page.evaluate(() => [!!BY_ID.coint, books3d.filter(o => o.b.id === 'coint').length])).toEqual([true, 1]);
  await put(Object.assign({}, taste, { at: { coint: 12 } }));
  await expect.poll(() => page.evaluate(() => [!!BY_ID.coint, books3d.filter(o => o.b.id === 'coint').length])).toEqual([false, 0]);
  expect(errors).toEqual([]);
});

test('[REQ-221] something marked after it was chosen is not removed', async ({ page }) => {
  await open(page, { db: DB() }); const id = await idOf(first(page));
  await first(page).locator('[data-sh="pick"]').click();
  expect(await page.evaluate(async i => { setJourney(i, { st: 'want' }); await shelfRemove([i]); return [!!BY_ID[i], HIDDEN.includes(i)]; }, id)).toEqual([true, false]);
  await expect(panel(page).locator(`[data-id="${id}"]`)).toHaveCount(0);
});

test('[REQ-225] on a small phone the list fits, with buttons big enough to tap, and the keyboard keeps its place', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 }); await open(page, { db: DB() });
  const small = await panel(page).locator('button, summary').evaluateAll(els => els.filter(e => e.offsetParent && Math.round(e.getBoundingClientRect().height) < 44).map(e => e.textContent)); expect(small).toEqual([]);
  expect(await panel(page).evaluate(d => { const b = d.querySelector('.list'); return b.scrollWidth <= b.clientWidth + 1; })).toBe(true);
  const id = await idOf(first(page)); await first(page).locator('[data-sh="pick"]').focus(); await page.keyboard.press('Enter');
  await expect(panel(page).locator(`[data-sh="pick"][data-id="${id}"]`)).toBeFocused(); await expect(panel(page).locator(`[data-sh="pick"][data-id="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
});
