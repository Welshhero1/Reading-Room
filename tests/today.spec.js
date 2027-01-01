// Today (REQ-263 to REQ-268): what greets you on the day's first open, over the universe or over the library.
const { test, expect } = require('@playwright/test');
const { openAppNoDraw: openApp } = require('./helpers');
const DAY = new Date('2026-12-13T08:40:00Z'), T = DAY.getTime(), H = 3600e3, D = 24 * H;
const JOURNEY = {
  coint: { st: 'reading', since: T - 2 * H, upd: T - 2 * H }, m_ein_div: { st: 'reading', since: T - 3 * D, upd: T - 3 * D }, g_gta6: { st: 'reading', since: T - 9 * D, upd: T - 9 * D },
  nexus: { st: 'reading', since: T - 10 * D, upd: T - 10 * D }, superintel: { st: 'done', done: '2026-12-09', upd: T - 4 * D },
};
const LOCAL = { 'reading-room-journey-v1': JOURNEY, 'reading-room-dimension': 'books' }, SPACE = { 'rotunda-last-view': 'space' };
const loaded = page => expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
const inSpace = page => page.waitForFunction(() => CONST.open && CONST.test, null, { timeout: 45_000 });
const lv = page => page.evaluate(() => { const a = CONST.test && CONST.test.at(); return !a || a.busy ? '' : a.lv; });
const arrive = async (page, local, options) => { await page.clock.setFixedTime(DAY); return openApp(page, Object.assign({ today: true, local: Object.assign({}, LOCAL, local) }, options)); };
// Storage set once, so that going to another room is not undone by the next load.
const once = (page, local) => page.addInitScript(l => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); for (const [k, v] of Object.entries(l)) localStorage.setItem(k, JSON.stringify(v)); }, local);
const ids = l => l.evaluateAll(r => r.map(x => x.dataset.tdyItem));
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true };

test.describe('on a phone, in space', () => {
  test.use(phone);
  test('[REQ-263] [REQ-264] [REQ-265] the day opens on the universe with a short strip, which pulls up, and changes nothing', async ({ page }) => {
    const { errors } = await arrive(page, SPACE); await inSpace(page); expect(await lv(page)).toBe('universe');
    await expect(page.locator('.cst-h')).toHaveText('Good morning'); await expect(page.locator('.cst-sub')).toHaveText('Sunday 13 December'); await expect(page.locator('#atrium, #today')).toHaveCount(0);
    const tdy = page.locator('#constel .tdy'), pull = page.locator('.tdy-pull'), body = page.locator('.tdy-body'), h = () => tdy.evaluate(e => Math.round(e.getBoundingClientRect().height));
    expect(await h()).toBe(104); await expect(pull).toHaveAttribute('aria-expanded', 'false'); await expect(pull).toContainText('4 across your rooms'); await expect(page.locator('.tdy-peek')).toContainText('Co-Intelligence'); expect(await body.evaluate(e => e.inert)).toBe(true); await expect(page.locator('.cst-row')).toBeHidden();
    const before = await page.evaluate(() => JSON.stringify(JR));
    await pull.click(); await expect.poll(h).toBe(Math.round(844 * .72)); await expect(pull).toHaveAttribute('aria-expanded', 'true');
    expect(await ids(page.locator('.tdy-body ul').first().locator('.tdy-it'))).toEqual(['coint', 'm_ein_div', 'g_gta6', 'nexus']); await expect(page.locator('.tdy-body ul').nth(1)).toContainText('Read · 9 Dec'); await expect(page.locator('.tdy-it').nth(1)).toContainText('Listening since Thursday');
    await expect(page.locator('.tdy-rooms button')).toHaveText([/Reading Room.*You were here/, /Music Room.*1 on the go/, /Screening Room.*Nothing yet/, /Games Room.*1 on the go/]); await expect(body).toContainText('Nothing new to look at');
    expect(await page.locator('.tdy button').evaluateAll(b => b.filter(x => x.offsetParent && x.getBoundingClientRect().height < 44).map(x => x.className))).toEqual([]); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.mouse.click(200, 190); await expect.poll(h).toBe(104); expect(await lv(page)).toBe('universe');                       // a tap on the sky closes it, and goes nowhere
    await page.mouse.move(120, 775); await page.mouse.down(); await page.mouse.move(120, 500, { steps: 6 }); await page.mouse.up(); await expect.poll(h).toBe(Math.round(844 * .72));   // pulled up by hand
    await page.keyboard.press('Escape'); await expect.poll(h).toBe(104); expect(await page.evaluate(() => CONST.open)).toBe(true); expect(await page.evaluate(() => JSON.stringify(JR))).toBe(before); expect(errors).toEqual([]);
  });
  test('[REQ-266] a row opens its planet; one from another room goes to that room\'s galaxy; the panel shows only over the universe', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.clock.setFixedTime(DAY); await once(page, Object.assign({}, LOCAL, SPACE)); await openApp(page, { today: true }); await inSpace(page); await page.locator('.tdy-peek').click(); await expect(page.locator('.cst-card h3')).toContainText('Co-Intelligence'); await expect(page.locator('.tdy')).toBeHidden(); await expect(page.locator('.cst-row')).toBeVisible();
    await page.click('.cst-menu'); await page.locator('.cst-list [data-menu]', { hasText: 'Today' }).click(); await expect.poll(() => lv(page)).toBe('universe'); await expect(page.locator('.tdy-pull')).toHaveAttribute('aria-expanded', 'true');
    await Promise.all([page.waitForNavigation(), page.locator('.tdy-it[data-tdy-item=m_ein_div]').click()]); await inSpace(page); await expect(page.locator('.cst-card h3')).toContainText('Divenire'); expect(await page.evaluate(() => DIM)).toBe('music');
  });
});
test('[REQ-264] [REQ-265] on a wide screen it is open at the side, clear of the galaxies, and folds away', async ({ page }) => {
  await arrive(page, SPACE); await inSpace(page); const pull = page.locator('.tdy-pull'); await expect(pull).toHaveAttribute('aria-expanded', 'true'); await page.waitForTimeout(1500);
  const left = (await page.locator('.tdy').boundingBox()).x; for (const b of await page.locator('.cst-l.big').evaluateAll(l => l.filter(x => x.style.visibility !== 'hidden').map(x => x.getBoundingClientRect().right))) expect(b).toBeLessThanOrEqual(left);
  const far = await page.evaluate(() => CONST.test.view().home); await pull.click(); await expect(pull).toHaveAttribute('aria-expanded', 'false'); await expect(page.locator('.tdy-body')).toBeHidden(); expect(await page.evaluate(() => CONST.test.view().home)).toBeLessThan(far);
  await page.evaluate(() => setJourney('coint', { st: 'done' })); await expect(pull).toContainText('3 across your rooms');   // it keeps up with the journey
});
test('[REQ-263] [REQ-267] in the library it opens over the room, once a day, and again after 4 am', async ({ page }) => {
  const { errors } = await arrive(page, {}); const t = page.locator('#today'), day = () => page.evaluate(() => JSON.parse(localStorage.getItem('rotunda-atrium-day'))); await expect(t).toBeVisible({ timeout: 45_000 }); expect(await day()).toBe('2026-12-13'); expect(await page.evaluate(() => [window.__placeOpen, CONST.open])).toEqual(['today', false]);
  await expect(page.locator('#tdyHi')).toHaveText('Good morning'); await expect(page.locator('.tdy-x')).toBeFocused(); expect(await ids(t.locator('.tdy-body ul').first().locator('.tdy-it'))).toEqual(['coint', 'm_ein_div', 'g_gta6', 'nexus']);
  await page.keyboard.press('Escape'); await expect(t).toHaveCount(0);
  for (const [when, seen, key] of [['2026-12-13T20:00:00Z', 0, '2026-12-13'], ['2026-12-14T03:30:00Z', 0, '2026-12-13'], ['2026-12-14T07:00:00Z', 1, '2026-12-14']]) {
    await page.clock.setFixedTime(new Date(when)); await page.reload(); await loaded(page); await expect(page.locator('#rotKicker #atriumBtn')).toHaveCount(1, { timeout: 30_000 }); await page.waitForTimeout(600); await expect(t, when).toHaveCount(seen); expect(await day()).toBe(key); }
  await t.locator('.tdy-it[data-tdy-item=coint]').click(); await expect(t).toHaveCount(0); await expect(page.locator('#bk-title')).toContainText('Co-Intelligence'); expect(errors).toEqual([]);
});
test('[REQ-263] it stays shut when one item was asked for, and can be opened from the library\'s menu', async ({ page }) => {
  await arrive(page, { 'rotunda-open-on-arrival': { id: 'coint', at: T } }); await expect(page.locator('#bk-title')).toContainText('Co-Intelligence', { timeout: 45_000 }); await expect(page.locator('.tdy')).toHaveCount(0);
  await page.evaluate(() => hideReader()); await expect(page.locator('#morePop [data-place-open=today]')).toHaveText('☀ Today'); await page.evaluate(() => placeOpen('today')); await expect(page.locator('#today')).toBeVisible(); await page.mouse.click(300, 400); await expect(page.locator('#today')).toHaveCount(0);
});
test('[REQ-268] without 3D the Atrium greets you instead, and only the one of them', async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; });
  await arrive(page, SPACE); await expect(page.locator('#atrium')).toBeVisible({ timeout: 45_000 }); await expect(page.locator('#atrium .atr-foot')).toContainText('Tomorrow you\'ll arrive here again'); await expect(page.locator('.tdy')).toHaveCount(0);
});
test('[REQ-268] if space cannot be drawn on the day\'s first open, Today still opens, over the library', async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) && this.closest('#constel') ? null : g.call(this, k, ...a); }; });
  await arrive(page, SPACE); await expect(page.locator('#today')).toBeVisible({ timeout: 45_000 }); await expect(page.locator('#constel, #spaceVeil')).toHaveCount(0);
});
test('[REQ-149] [REQ-265] the name: asked for here, kept in the account, and one given elsewhere is used', async ({ page }) => {
  await arrive(page, SPACE, { db: { state: {} }, sample: [] }); await inSpace(page); await page.locator('[data-tdy-ask]').click(); await expect(page.locator('#tdyName')).toBeFocused(); await page.keyboard.press('Escape'); await expect(page.locator('[data-tdy-ask]')).toBeFocused(); expect(await page.evaluate(() => CONST.open)).toBe(true);
  await page.locator('[data-tdy-ask]').click(); await page.fill('#tdyName', 'Sam'); await page.keyboard.press('Enter'); await expect(page.locator('.cst-h')).toHaveText('Good morning, Sam'); await expect.poll(() => page.evaluate(() => ((window.__fakeDb.state || {}).profile || {}).name)).toBe('Sam');
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0);
});
test('[REQ-149] a name given on another device greets you in Today', async ({ page }) => {
  await arrive(page, SPACE, { db: { state: { profile: { name: 'Sam', upd: T } } }, sample: [] }); await inSpace(page); await expect(page.locator('.cst-h')).toHaveText('Good morning, Sam');
});

const dock = page => page.locator('#todayDock .tdy'), folded = page => page.locator('#todayDock .tdy-pull');
test('[REQ-279] [REQ-280] beside the room on a wide screen: folded, then open at the side while the room keeps going', async ({ page }) => {
  await page.setViewportSize({ width: 1180, height: 820 }); await page.clock.setFixedTime(DAY); const { errors } = await openApp(page, { local: LOCAL }); await expect(folded(page)).toHaveAttribute('aria-expanded', 'false', { timeout: 45_000 }); await expect(folded(page)).toContainText('4 across your rooms'); await expect(page.locator('#todayDock .tdy-body')).toBeHidden();
  const clear = () => page.evaluate(() => { const r = document.querySelector('#todayDock .tdy').getBoundingClientRect(); return ['.hud-top .tools', '.hud-top .brand', '#dock', '#dpad'].filter(s => { const e = document.querySelector(s), b = e && e.getBoundingClientRect(); return b && b.width && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; }); });
  expect(await clear()).toEqual([]); await folded(page).click(); await expect(folded(page)).toHaveAttribute('aria-expanded', 'true'); expect(await clear()).toEqual([]); expect(await page.evaluate(() => [PLACES.current, document.body.classList.contains('place-open')])).toEqual([null, false]);
  expect(await ids(page.locator('#todayDock .tdy-body ul').first().locator('.tdy-it'))).toEqual(['coint', 'm_ein_div', 'g_gta6', 'nexus']); await page.evaluate(() => setJourney('nexus', { st: 'done' })); await expect(folded(page)).toContainText('3 across your rooms');
  await page.locator('#todayDock .tdy-it[data-tdy-item=coint]').click(); await expect(page.locator('#bk-title')).toContainText('Co-Intelligence'); await expect(dock(page)).toHaveCount(0); await page.evaluate(() => hideReader()); await expect(folded(page)).toHaveAttribute('aria-expanded', 'true');   // out of the way of a book, then back as it was
  await page.evaluate(() => placeOpen('today')); await expect(page.locator('.tdy')).toHaveCount(1); await page.keyboard.press('Escape'); await expect(dock(page)).toHaveCount(1);
  await folded(page).focus(); await page.keyboard.press('Escape'); await expect(folded(page)).toHaveAttribute('aria-expanded', 'false'); await expect(folded(page)).toBeFocused();
  await page.evaluate(() => constOpen()); await expect(page.locator('#todayDock')).toHaveCount(0); expect(errors).toEqual([]);
});
test.describe('on a phone, in the library', () => {
  test.use(phone);
  test('[REQ-279] [REQ-280] a strip along the bottom, under the controls, which pulls up and closes with a tap outside', async ({ page }) => {
    await page.clock.setFixedTime(DAY); await openApp(page, { local: LOCAL }); await expect(folded(page)).toBeVisible({ timeout: 45_000 }); const h = () => dock(page).evaluate(e => Math.round(e.getBoundingClientRect().height));
    expect(await h()).toBe(52); const d = await page.locator('#dock').boundingBox(); expect(d.y + d.height).toBeLessThanOrEqual(844 - 52); expect((await folded(page).boundingBox()).height).toBeGreaterThanOrEqual(44); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.mouse.move(120, 825); await page.mouse.down(); await page.mouse.move(120, 500, { steps: 6 }); await page.mouse.up(); await expect.poll(h).toBe(Math.round(844 * .72)); await page.mouse.click(200, 190); await expect.poll(h).toBe(52);
    await folded(page).click(); await expect.poll(h).toBe(Math.round(844 * .72)); await page.locator('#todayDock [data-tdy-room=books]').click(); await expect.poll(h).toBe(52);
  });
});
test('[REQ-280] without 3D there is no strip', async ({ page }) => { await openApp(page, { local: LOCAL }); await expect(dock(page)).toHaveCount(1, { timeout: 45_000 }); await page.evaluate(() => { has3D = false; todayDock(); }); await expect(page.locator('#todayDock')).toHaveCount(0); });
for (const [w, h] of [[1024, 768], [1180, 820], [1280, 800]]) test(`[REQ-280] the ⋯ More menu opens over it, folded or open, at ${w} px`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await openApp(page, { local: LOCAL }); await expect(folded(page)).toBeVisible({ timeout: 45_000 });
  const covered = () => page.evaluate(() => [...document.querySelectorAll('#morePop button')].filter(b => { const r = b.getBoundingClientRect(); if (!r.width || r.bottom > innerHeight) return false; const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t && t.closest('#todayDock'); }).map(b => b.textContent));
  for (const open of [false, true]) { if (open) await folded(page).click(); await page.locator('#moreBtn').click(); await expect(page.locator('#morePop')).toBeVisible(); expect(await covered()).toEqual([]); await expect(dock(page)).toBeHidden(); if (!open) await page.screenshot({ path: test.info().outputPath('more.png') }); await page.locator('#moreBtn').click(); await expect(page.locator('#morePop')).toBeHidden(); await expect(dock(page)).toBeVisible(); }
});
