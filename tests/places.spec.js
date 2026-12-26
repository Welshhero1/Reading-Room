// The foundation for the places beside the rooms: one catalogue of everything, the places registry, and opening anything from anywhere.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { openApp } = require('./helpers');

test.describe.configure({ timeout: 120_000 });

async function open(page, room, options = {}) {
  const local = Object.assign({ 'reading-room-dimension': room }, options.local || {});
  const { errors } = await openApp(page, Object.assign({}, options, { local }));
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  return errors;
}

test('[REQ-109] the books copy is taken before any room empties the shelves', () => {
  const order = fs.readFileSync(path.join(__dirname, '..', 'build.manifest'), 'utf8').split('\n')
    .filter(l => l.trim() && !l.startsWith('#')).map(l => l.split(/\s+/)[0]);
  const at = f => order.indexOf('src/js/' + f);
  expect(at('00b-catalogue-snapshot.js')).toBe(at('00-books-data.js') + 1);
  expect(at('00b-catalogue-snapshot.js')).toBeLessThan(at('01-music-data.js'));
  expect(at('03b-catalogue.js')).toBeGreaterThan(at('03-games-data.js'));
});

test('[REQ-109] in the Music Room the catalogue still holds every room, and the owner\'s additions from every room', async ({ page }) => {
  const errors = await open(page, 'music', { local: { 'reading-room-additions-v1': [
    { id: 'x1', kind: 'book', t: 'Sicario', a: 'Denis Villeneuve', y: '2015', w: 'ai', dim: 'screen', by: 'librarian', added: 1 }] } });
  const r = await page.evaluate(() => ({
    dims: [...new Set(catAll().map(x => x.dim))].sort(),
    counts: Object.fromEntries(CAT_DIMS.map(d => [d, catByDim(d).length])),
    live: BOOKS.filter(b => !b.source).length,
    book: catGet('coint'), album: catDim('m_ein_div'), film: catDim('s_arr'), game: catDim('g_gta6'),
    mine: catGet('u_x1'), unknown: catDim('nope'),
  }));
  expect(r.dims).toEqual(['books', 'games', 'music', 'screen']);
  expect(r.counts.books).toBeGreaterThan(100); // the shelves here hold albums, but the books are all still there
  expect(r.counts.music).toBeGreaterThanOrEqual(r.live - 5);
  expect(r.book).toMatchObject({ id: 'coint', dim: 'books', a: 'Ethan Mollick' });
  expect([r.album, r.film, r.game]).toEqual(['music', 'screen', 'games']);
  expect(r.mine).toMatchObject({ id: 'u_x1', dim: 'screen', t: 'Sicario', mine: true });
  expect(r.unknown).toBe('');
  expect(errors).toEqual([]);
});

test('[REQ-110] the catalogue says where the owner is with each item, in any room', async ({ page }) => {
  const errors = await open(page, 'games', { local: {
    'reading-room-journey-v1': { coint: { st: 'reading', upd: 1 }, m_ein_div: { st: 'want', upd: 1 }, s_arr: { st: 'done', done: '2026-12-01', upd: 1 } },
    'reading-room-taste-v1': { like: [], dislike: [{ id: 'g_gta6', t: 'Grand Theft Auto VI', a: 'Rockstar Games', w: 'sf', dim: 'games' }] } } });
  const s = await page.evaluate(() => ['coint', 'm_ein_div', 's_arr', 'g_gta6', 'nexus'].map(catStatus));
  expect(s.slice(0, 4)).toEqual(['doing', 'want', 'done', 'passed']);
  expect(['owned', 'none']).toContain(s[4]); // nexus is a golden book by default for some owners; never started here
  expect(errors).toEqual([]);
});

// A small place for the tests: it records what happens to it.
const TEST_PLACE = () => {
  window.__tp = { opened: 0, closed: 0, keys: [] };
  window.__roomKeys = [];
  window.addEventListener('keydown', e => window.__roomKeys.push(e.key)); // stands in for the room's own key handlers
  return placeRegister({ id: 'test', name: 'Test Place', icon: '✶', blurb: 'For the tests',
    open() { window.__tp.opened++; const el = document.createElement('div'); el.id = 'testPlace'; el.innerHTML = '<button type="button">Inside</button>'; document.body.appendChild(el); el.querySelector('button').focus(); },
    close() { window.__tp.closed++; document.getElementById('testPlace').remove(); },
    onKey(e) { window.__tp.keys.push(e.key); return e.key === 'x'; } });
};

test('[REQ-111] a place opens from the menus over a paused room, keeps the keys to itself, and Escape closes it', async ({ page }) => {
  const errors = await open(page, 'books');
  expect(await page.evaluate(TEST_PLACE)).toBe(true);
  expect(await page.evaluate(() => placeRegister({ id: 'test', open() {} }))).toBe(false); // registered once
  await expect(page.locator('#morePop [data-place-open="test"]')).toHaveText('✶ Test Place');
  // the old hall of doors and Rooms list are gone (REQ-171): the Atrium, the front door, lists the places
  expect(await page.evaluate(() => ['openRooms', 'closeRooms', 'hallEl', 'hallClose', 'placesPickHTML'].filter(f => typeof window[f] !== 'undefined'))).toEqual([]);
  await page.evaluate(() => placeOpen('atrium'));
  await page.locator('#atrium [data-atr-explore]').click();
  await page.locator('#atrium .atr-place[data-place-open="test"]').click();
  await expect(page.locator('#testPlace')).toBeVisible();
  await expect(page.locator('#atrium')).toHaveCount(0);
  expect(await page.evaluate(() => [window.__placeOpen, document.body.classList.contains('place-open'), window.__tp.opened])).toEqual(['test', true, 1]);
  // the room's 3D loop is paused: it draws no frames while the place is open
  const frames = () => page.evaluate(() => renderer.info.render.frame);
  const f0 = await frames(); await page.waitForTimeout(600); expect(await frames()).toBe(f0);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('1');
  expect(await page.evaluate(() => [window.__tp.keys, window.__roomKeys])).toEqual([['ArrowLeft', '1'], []]);
  await page.keyboard.press('Escape');
  await expect(page.locator('#testPlace')).toHaveCount(0);
  expect(await page.evaluate(() => [window.__placeOpen, document.body.classList.contains('place-open'), window.__tp.closed])).toEqual([null, false, 1]);
  const f1 = await frames(); await page.keyboard.press('ArrowLeft'); await expect.poll(frames, { timeout: 5000 }).toBeGreaterThan(f1); // and draws again
  await page.evaluate(() => { window.__roomKeys = []; });
  await page.keyboard.press('2'); // the room has its keys back
  expect(await page.evaluate(() => window.__roomKeys)).toEqual(['2']);
  expect(errors).toEqual([]);
});

test('[REQ-112] only one place or the Constellation is open at a time', async ({ page }) => {
  const errors = await open(page, 'books');
  await page.evaluate(TEST_PLACE);
  await page.evaluate(() => placeOpen('test'));
  await page.evaluate(() => constOpen());
  expect(await page.evaluate(() => [CONST.open, window.__placeOpen, window.__tp.closed])).toEqual([true, null, 1]);
  await page.evaluate(() => placeOpen('test'));
  await expect.poll(() => page.evaluate(() => CONST.open)).toBe(false);
  expect(await page.evaluate(() => [window.__placeOpen, window.__constOpen])).toEqual(['test', false]);
  expect(await page.evaluate(() => placeOpen('nowhere'))).toBe(false);
  await page.evaluate(() => placeClose());
  expect(errors).toEqual([]);
});

test('[REQ-113] an item from this room opens here; one from another room goes through its door', async ({ page }) => {
  const errors = await open(page, 'books');
  await page.evaluate(TEST_PLACE);
  await page.evaluate(() => placeOpen('test'));
  expect(await page.evaluate(() => openItemAnywhere('coint'))).toBe(true);
  await expect(page.locator('#bk-title')).toContainText('Co-Intelligence', { timeout: 30_000 });
  expect(await page.evaluate(() => window.__placeOpen)).toBe(null); // the place closed to show it
  await page.evaluate(() => { window.__went = []; goRoom = r => window.__went.push(r); }); // stands in for the door and reload
  expect(await page.evaluate(() => openItemAnywhere('m_ein_div'))).toBe(true);
  const r = await page.evaluate(() => ({ went: window.__went, note: JSON.parse(localStorage.getItem('rotunda-open-on-arrival')), view: JSON.parse(localStorage.getItem('rotunda-view-music')) }));
  expect(r.went).toEqual(['music']);
  expect(r.note.id).toBe('m_ein_div');
  expect(Date.now() - r.note.at).toBeLessThan(60_000);
  expect(r.view).toBe('room');
  expect(await page.evaluate(() => openItemAnywhere('nope'))).toBe(false);
  await expect(page.locator('.toast')).toContainText("isn't in the Rotunda any more");
  expect(errors).toEqual([]);
});

test('[REQ-114] arriving through a door opens the item that was asked for, once', async ({ page }) => {
  const errors = await open(page, 'music', { local: { 'rotunda-open-on-arrival': { id: 'm_ein_div', at: Date.now() } } });
  await expect(page.locator('#bk-title')).toContainText('Divenire', { timeout: 30_000 });
  expect(await page.evaluate(() => [localStorage.getItem('rotunda-open-on-arrival'), arrivingWithItem()])).toEqual([null, true]);
  expect(errors).toEqual([]);
});

test('[REQ-114] an old or unknown note is ignored and cleared', async ({ page }) => {
  const errors = await open(page, 'music', { local: { 'rotunda-open-on-arrival': { id: 'm_ein_div', at: Date.now() - 5 * 60_000 } } });
  await page.waitForTimeout(800);
  await expect(page.locator('#reader')).toBeHidden();
  expect(await page.evaluate(() => [localStorage.getItem('rotunda-open-on-arrival'), arrivingWithItem()])).toEqual([null, false]);
  expect(errors).toEqual([]);
});

test('[REQ-114] a note for something no longer on these shelves says so gently', async ({ page }) => {
  const errors = await open(page, 'music', { local: { 'rotunda-open-on-arrival': { id: 'm_gone', at: Date.now() } } });
  await expect(page.locator('.toast')).toContainText("isn't on these shelves any more", { timeout: 10_000 });
  await expect(page.locator('#reader')).toBeHidden();
  expect(errors).toEqual([]);
});

test("[REQ-115] one set of room colours: CSS variables, the doors and the sky agree", async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    const css = getComputedStyle(document.documentElement);
    const v = k => css.getPropertyValue("--room-" + k).trim().toLowerCase();
    return { col: ROOM_COL, hall: HALL.col, vars: { books: v("books"), music: v("music"), screen: v("screen"), games: v("games") } };
  });
  expect(r.col).toEqual({ books: "#ff8a5c", music: "#3fd0c0", screen: "#b08cff", games: "#7fd87a" });
  expect(r.vars).toEqual(r.col);
  expect(r.hall).toEqual(r.col);
  expect(Object.values(r.col)).not.toContain("#ffd36e");
});
