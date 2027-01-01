// Space or Library (REQ-255 to REQ-260): opening in the view used last, the switch, the Menu in space, and never getting stuck.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openAppNoDraw: openApp } = require('./helpers');
const DB = extra => Object.assign({ state: {}, journey: {}, additions: {}, refresh: {}, finds: {} }, extra);
const SPACE = { 'rotunda-last-view': 'space' };
const loaded = page => page.locator('#loading.done').waitFor({ state: 'attached', timeout: 45_000 });
const inSpace = page => page.waitForFunction(() => CONST.open && CONST.test, null, { timeout: 45_000 });
const last = page => page.evaluate(() => JSON.parse(localStorage.getItem('rotunda-last-view') || '"none"'));
const at = page => page.evaluate(() => { const a = CONST.test && CONST.test.at(); return !a || a.busy ? '' : a.lv; });
// Storage set once, so that a reload keeps what the page itself saved.
async function seedOnce(page, local) { await page.addInitScript(l => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); for (const [k, v] of Object.entries(l)) localStorage.setItem(k, JSON.stringify(v)); }, local); }

test('[REQ-255] one decision about what shows first', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/64-last-view.js'), 'utf8'), fn = src.split('\n').find(l => l.startsWith('function viewFirst('));
  const f = vm.runInNewContext(fn + ';viewFirst'), r = o => { const x = f(Object.assign({ item: false, today: false, goto: '', carry: '', last: 'library' }, o)); return [x.first, x.view]; };
  expect(r({})).toEqual(['library', 'library']); expect(r({ last: 'space' })).toEqual(['space', 'space']);
  expect(r({ last: 'space', today: true })).toEqual(['today', 'space']); expect(r({ today: true })).toEqual(['today', 'library']);   // Today, in your view
  expect(r({ last: 'space', item: true, today: true })).toEqual(['item', 'library']); expect(r({ last: 'space', carry: 'library' })).toEqual(['library', 'library']);
  expect(r({ carry: 'space' })).toEqual(['space', 'space']); expect(r({ goto: 'x', today: true })).toEqual(['space', 'space']);
});
test('[REQ-255] [REQ-256] the library at first; after the switch, space on every reload, in any room', async ({ page }) => {
  const { errors } = await openApp(page); await loaded(page); await page.waitForTimeout(700); expect(await page.evaluate(() => CONST.open)).toBe(false); await expect(page.locator('#spaceVeil')).toHaveCount(0);
  await page.click('.hud-top [data-view=space]'); await inSpace(page); expect(await last(page)).toBe('space'); await expect(page.locator('#constel [data-view=space]')).toHaveAttribute('aria-pressed', 'true');
  await page.reload(); await expect(page.locator('#spaceVeil')).toBeVisible(); await inSpace(page); await expect(page.locator('#spaceVeil')).toHaveCount(0);
  await Promise.all([page.waitForNavigation(), page.evaluate(() => goRoom('games'))]); await inSpace(page); expect(await page.evaluate(() => DIM)).toBe('games');
  await page.click('#constel [data-view=library]'); expect(await last(page)).toBe('library'); await expect(page.locator('#constel')).toHaveCount(0); await page.reload(); await loaded(page); await page.waitForTimeout(700); expect(await page.evaluate(() => CONST.open)).toBe(false); expect(errors).toEqual([]);
});
test('[REQ-255] only the switch is remembered: not Escape, a place, or going to one item', async ({ page }) => {
  await seedOnce(page, SPACE); await openApp(page); await inSpace(page); await expect.poll(() => page.evaluate(() => VIEW_FIRST.first)).toBe('space');
  await page.evaluate(() => placeOpen('atrium')); expect(await page.evaluate(() => CONST.open)).toBe(false); await page.keyboard.press('Escape'); await inSpace(page);   // back to where you were
  await page.evaluate(() => CONST.test.select('coint')); await expect(page.locator('.cst-card [data-go]')).toBeVisible(); await page.click('.cst-card [data-go]'); await expect.poll(() => page.evaluate(() => CONST.open)).toBe(false); expect(await last(page)).toBe('space');
  await Promise.all([page.waitForNavigation(), page.evaluate(() => openItemAnywhere('m_ein_div'))]); await expect(page.locator('#bk-title')).toContainText('Divenire', { timeout: 45_000 }); expect(await page.evaluate(() => [CONST.open, DIM])).toEqual([false, 'music']); expect(await last(page)).toBe('space');
  await page.reload(); await inSpace(page); await page.keyboard.press('Escape'); await expect.poll(() => page.evaluate(() => CONST.open)).toBe(false); expect(await last(page)).toBe('space');
  await Promise.all([page.waitForNavigation(), page.evaluate(() => goRoom('screen'))]); await loaded(page); await page.waitForTimeout(700); expect(await page.evaluate(() => CONST.open)).toBe(false);   // you were in the library, so you arrive in it
});
test('[REQ-255] [REQ-147] the Atrium, opened from space, leads back to space', async ({ page }) => {
  await openApp(page, { local: Object.assign({ 'reading-room-dimension': 'games' }, SPACE) }); await inSpace(page); await page.evaluate(() => placeOpen('atrium')); await expect(page.locator('#atrium')).toBeVisible(); expect(await page.evaluate(() => CONST.open)).toBe(false);
  await page.keyboard.press('Escape'); await inSpace(page); await expect(page.locator('#atrium')).toHaveCount(0);
});
test('[REQ-256] switching keeps your place: planet and shelf, sun and bookcase, and back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await openApp(page); await loaded(page); await page.click('.hud-top [data-view=space]'); await inSpace(page);
  const t = await page.evaluate(() => { const D = CONST.test.data(), s = D.suns.find(x => x.w === 'lead'), i = s.items.find(x => x.st !== 'reading' && !x.b.series); CONST.test.select(i.id); return { id: i.id, key: s.key }; });
  await expect(page.locator('.cst-card h3')).toBeVisible(); await page.click('#constel [data-view=library]'); await expect.poll(() => page.evaluate(() => cam.mode + shelf.g + cam.moving), { timeout: 15_000 }).toBe('shelfleadfalse');
  expect(await page.evaluate(x => shelf.row === books3d.find(o => o.b.id === x).row, t.id)).toBe(true); expect(await page.evaluate(() => readerEl.hidden)).toBe(true);
  await page.click('.hud-top [data-view=space]'); await inSpace(page); expect(await page.evaluate(() => CONST.test.at().key)).toBe(t.key); expect(await page.evaluate(() => CONST.place().id)).toBe(t.id);
  await page.click('#constel [data-view=library]'); await page.waitForTimeout(700); await expect.poll(() => page.evaluate(() => cam.moving), { timeout: 15_000 }).toBe(false);   // it glides back to the shelf first, and ignores a step back until it is there
  await page.evaluate(async () => { await stepBack(); await turnTo('sci'); }); expect(await page.evaluate(() => currentGenre())).toBe('sci'); await page.click('.hud-top [data-view=space]'); await inSpace(page); expect(await at(page)).toBe('galaxy');   // a different bookcase: its arm is in front
  expect(await page.evaluate(() => { const [x, z] = spaceArm(GENRES.indexOf('sci'), 18); return Math.abs(Math.atan2(x, z) - CONST.test.view().yaw) < .01; })).toBe(true);
});
test('[REQ-256] the switch is in the same place in both views, and easy to hit', async ({ page }) => {
  for (const [w, h, near] of [[390, 844, 8], [1200, 800, 16]]) { await page.setViewportSize({ width: w, height: h }); await openApp(page, { local: { 'rotunda-last-view': 'library', 'reading-room-dimension': 'screen' } }); await loaded(page);
    const a = await page.locator('.hud-top .view-switch').boundingBox(); await page.click('.hud-top [data-view=space]'); await inSpace(page); const b = await page.locator('#constel .view-switch').boundingBox();
    expect(Math.abs(a.x + a.width - b.x - b.width), `${w} across`).toBeLessThanOrEqual(near); expect(Math.abs(a.y - b.y), `${w} down`).toBeLessThanOrEqual(near); for (const r of [a, b]) { expect(r.height).toBeGreaterThanOrEqual(44); expect(r.x + r.width).toBeLessThanOrEqual(w); }
    const t = await page.locator('.cst-h').boundingBox(); if (w < 500) expect(t.x + t.width).toBeLessThanOrEqual(b.x); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
});
test('[REQ-257] the Menu brings the everyday panels over space, and closing one returns there', async ({ page }) => {
  await openApp(page, { db: DB(), local: SPACE }); await inSpace(page); await page.waitForFunction(() => tasteReady);
  for (const [name, id] of [['New for you', 'findsDrawer'], ['Add to shelves', 'addDrawer'], ['My list', 'listDrawer'], ['Every book', 'catDrawer'], ['Refresh the shelves', 'shelfDrawer'], ['My notebooks', 'nbDrawer']]) {
    await page.click('.cst-menu'); await page.locator('.cst-list [data-menu]', { hasText: name }).click(); const d = page.locator('#' + id); await expect(d, name).toHaveClass(/open/);
    await expect.poll(() => d.evaluate(e => { const r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + 30); return e.contains(t); }), { message: name }).toBe(true);   // on top, not hidden underneath
    await page.keyboard.press('Escape'); await expect(d).not.toHaveClass(/open/); expect(await page.evaluate(() => [CONST.open, document.activeElement.className])).toEqual([true, 'cst-b cst-menu']);
  }
  await page.click('.cst-menu'); await page.locator('.cst-list [data-menu]', { hasText: 'Every book' }).click(); await page.fill('#catSearch', 'co-intelligence'); await page.locator('#catList [data-go-book="coint"]').click(); await expect(page.locator('.cst-card h3')).toContainText('Co-Intelligence'); expect(await page.evaluate(() => CONST.open)).toBe(true);   // a row opens its planet
  await page.click('.cst-menu'); await page.locator('.cst-list [data-menu]', { hasText: 'Atrium' }).click(); await expect(page.locator('#atrium')).toBeVisible(); await page.keyboard.press('Escape'); await inSpace(page);
  await page.click('.cst-menu'); await page.locator('.cst-list [data-menu]', { hasText: 'What everything means' }).click(); await expect(page.locator('.cst-legend')).toBeVisible();
});
test('[REQ-257] a panel closed at once does not take the keyboard with it', async ({ page }) => {
  await openApp(page, { db: DB(), local: SPACE }); await inSpace(page); await page.waitForFunction(() => tasteReady);
  for (const name of ['Add to shelves', 'My notebooks']) { await page.evaluate(n => { const k = s => [...document.querySelectorAll(s)]; k('.cst-menu')[0].click(); k('.cst-list [data-menu]').find(b => b.textContent.includes(n)).click(); document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); }, name); await page.waitForTimeout(600); expect(await page.evaluate(() => document.activeElement.className), name).toBe('cst-b cst-menu'); }
});
test('[REQ-258] if space cannot be drawn, the library stays, and the next visit does not repeat it', async ({ page }) => {
  await seedOnce(page, SPACE); await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) && this.closest('#constel') ? null : g.call(this, k, ...a); }; });
  await openApp(page); await expect(page.locator('#toast')).toContainText("couldn't start", { timeout: 45_000 }); await expect(page.locator('#constel')).toHaveCount(0); await expect(page.locator('#spaceVeil')).toHaveCount(0);
  expect(await page.evaluate(() => [CONST.open, window.__constOpen, document.body.classList.contains('const-open'), document.querySelectorAll('[inert]:not(.tdy-body)').length])).toEqual([false, false, false, 0]); expect(await last(page)).toBe('library');
  await page.click('.hud-top [data-view=space]'); await expect(page.locator('#constel')).toHaveCount(0); expect(await last(page)).toBe('library');
});
test('[REQ-258] when the phone takes the graphics back, space draws itself again where you were', async ({ page }) => {
  await openApp(page, { local: SPACE }); await inSpace(page); const key = await page.evaluate(() => { const k = CONST.test.data().suns[2].key; CONST.test.go({ lv: 'sun', key: k }); return k; }); await expect.poll(() => at(page)).toBe('sun');
  const lose = () => page.evaluate(() => document.querySelector('#constel canvas').dispatchEvent(new Event('webglcontextlost', { cancelable: true }))); await lose(); await page.waitForTimeout(1100); await inSpace(page); expect(await page.evaluate(() => CONST.test.at().key)).toBe(key); await expect(page.locator('#constel')).toHaveCount(1);
  await lose(); await page.waitForTimeout(1200); expect(await page.evaluate(() => CONST.open)).toBe(false); expect(await last(page)).toBe('space');   // twice in a minute: the library, for now
});
test('[REQ-258] without 3D there is no switch, and nothing waits for space', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = (g => function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); })(HTMLCanvasElement.prototype.getContext); });
  await openApp(page, { local: SPACE }); await expect(page.locator('#nogl')).toBeVisible({ timeout: 45_000 }); await expect(page.locator('.view-switch')).toHaveCount(0); await expect(page.locator('#spaceVeil')).toHaveCount(0);
});
test('[REQ-259] the room behind is out of reach, and suggestions are in the row too', async ({ page }) => {
  const find = { kind: 'book', dim: 'books', w: 'sci', t: 'Copper Tides', a: 'Pat Quill', y: '2026', why: 'Because.', at: Date.now() };
  await openApp(page, { db: DB({ finds: { c1: find } }), local: SPACE }); await inSpace(page); await page.waitForFunction(() => findsNow().show.length === 1);
  expect(await page.evaluate(() => [document.querySelector('.hud-top').inert, document.getElementById('dock').inert, document.getElementById('reader').inert, document.getElementById('constel').inert])).toEqual([true, true, false, false]);
  await page.locator('.cst-row button', { hasText: 'Copper Tides' }).click(); await expect(page.locator('.cst-card')).toContainText('Because.');
  await page.click('#constel [data-view=library]'); await expect.poll(() => page.evaluate(() => document.querySelectorAll('[inert]:not(.tdy-body)').length)).toBe(0);
});
