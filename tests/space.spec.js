// The space view (REQ-247 to REQ-254): universe, galaxies, arms, suns, planets, moons and the Core.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openAppNoDraw: openApp, openApp: openAppDrawn } = require('./helpers');
const src = f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8');
const R = vm.runInContext(src('69-galaxy-rules.js') + '\n;({ spaceSuns, spaceOrder, spaceArm, spaceSunR, spaceTurn, spaceState, spaceRoomItems, spaceStar, spaceSun, SPACE_SUNS, SPACE_ARMS, SPACE_R0, SPACE_R1 })', vm.createContext({}));
const plain = x => JSON.parse(JSON.stringify(x)), DB = extra => Object.assign({ state: {}, journey: {}, additions: {}, refresh: {}, finds: {} }, extra);
async function space(page, opts, room) {
  const r = await openApp(page, Object.assign({}, opts, room ? { local: { 'reading-room-dimension': room } } : {}));
  await page.locator('#loading.done').waitFor({ state: 'attached' }); if ((opts || {}).db) await page.waitForFunction(() => tasteReady && SYNC.jready);
  await page.evaluate(() => constOpen()); await page.waitForFunction(() => CONST.test); return r;
}
const at = page => page.evaluate(() => CONST.test.at()), arrived = (page, lv) => expect.poll(async () => { const a = await at(page); return a.busy ? '' : a.lv; }).toBe(lv);
const pick = (page, name) => page.locator('.cst-row button', { hasText: name }).first().click();

test('[REQ-248] every item gets one sun, on its own arm, and small groups share', () => {
  const sys = [['a1', 'ai'], ['a2', 'ai'], ['a3', 'ai'], ['s1', 'sf']].map(([key, arm]) => ({ key, arm, chart: key.toUpperCase(), blurb: 'b' })), n = (g, k) => Array.from({ length: k }, (_, i) => ({ id: g + i, g, st: '' }));
  const S = plain(R.spaceSuns([...n('a1', 5), ...n('a2', 1), ...n('a3', 2), ...n('s1', 1)], sys, ['ai', 'sf', 'sci', 'lead']));
  expect(S.map(s => [s.name, s.w, s.arm, s.items.length])).toEqual([['A1', 'ai', 0, 5], ['A3 & A2', 'ai', 0, 3], ['S1', 'sf', 1, 1]]);   // a lone small group stays on its own arm
  expect(S.flatMap(s => s.items.map(i => i.id)).sort()).toEqual([...n('a1', 5), ...n('a2', 1), ...n('a3', 2), ...n('s1', 1)].map(i => i.id).sort());
});
test('[REQ-261] the small stars behind the planets vary in colour: mostly warm or white, a few blue', () => {
  const all = Array.from({ length: 1600 }, (_, i) => R.spaceStar(i)), blue = c => parseInt(c.slice(5), 16) > parseInt(c.slice(1, 3), 16);
  expect(new Set(all).size).toBe(4); expect(all.filter(blue).length / all.length).toBeCloseTo(.15, 2); expect(new Set(all.slice(0, 5)).size).toBeGreaterThan(1);   // mixed, not in blocks
  expect(src('69b-galaxy-art.js')).toMatch(/new THREE\.Color\(spaceStar\(i\)\)[\s\S]{0,400}vertexColors:true/);   // and the sky uses them
});
test('[REQ-262] a sun has a real star\'s colour: fuller is bigger, hotter and whiter, and never blue, green or violet', () => {
  const S = [1, 3, 5, 8, 12, 40].map(n => R.spaceSun(n)), up = f => S.every((s, i) => !i || f(s) >= f(S[i - 1]));
  expect(up(s => s.k)).toBe(true); expect(up(s => s.r)).toBe(true); expect(up(s => parseInt(s.colour.slice(5), 16))).toBe(true); expect(new Set(S.map(s => s.k)).size).toBe(4);
  // Each colour is worked out again here from its temperature: Planck's law, the CIE 1931 eye curves (Wyman's fit), then sRGB.
  const g = (x, m, a, b) => Math.exp(-.5 * ((x - m) / (x < m ? a : b)) ** 2), eye = l => [1.056 * g(l, 599.8, 37.9, 31) + .362 * g(l, 442, 16, 26.7) - .065 * g(l, 501.1, 20.4, 26.2), .821 * g(l, 568.8, 46.9, 40.5) + .286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437, 11.8, 36) + .681 * g(l, 459, 26, 13.8)];
  for (const [, k, colour] of R.SPACE_SUNS) { let [x, y, z] = [0, 0, 0]; for (let l = 380; l <= 780; l += 5) { const B = (l * 1e-3) ** -5 / (Math.exp(1.4388e7 / (l * k)) - 1), e = eye(l); x += B * e[0]; y += B * e[1]; z += B * e[2]; }
    const c = [3.2406 * x - 1.5372 * y - .4986 * z, -.9689 * x + 1.8758 * y + .0415 * z, .0557 * x - .204 * y + 1.057 * z], m = Math.max(...c);
    c.forEach((v, i) => expect(Math.abs(255 * (1.055 * (v / m) ** (1 / 2.4) - .055) - parseInt(colour.slice(1 + i * 2, 3 + i * 2), 16)), `${k} K`).toBeLessThan(2)); expect(parseInt(colour.slice(1, 3), 16)).toBe(255); }
});
test('[REQ-262] close up, a sun shows its star colour, and its glow is the colour of its bookcase', async ({ page }) => {
  await space(page); const seen = [], hue = c => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), m = Math.max(r, g, b), d = m - Math.min(r, g, b); return ((m === r ? (g - b) / d : m === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360; };
  for (let arm = 0; arm < 4; arm++) { await page.evaluate(a => CONST.test.go({ lv: 'sun', key: CONST.test.data().suns.find(s => s.arm === a).key }), arm); await expect.poll(async () => { const a = await at(page); return a.lv === 'sun' && !a.busy && page.evaluate(() => CONST.test.data().suns.find(s => s.key === CONST.test.at().key).arm); }).toBe(arm);
    const [ball, glow] = await page.evaluate(() => CONST.test.sunColours()), n = await page.evaluate(() => CONST.test.data().suns.find(s => s.key === CONST.test.at().key).items.length); expect(ball).toBe(R.spaceSun(n).colour); expect(Math.abs(hue(glow) - hue(R.SPACE_ARMS.books[arm]))).toBeLessThan(2); seen.push(glow); }
  expect(new Set(seen).size).toBe(4);
});
test('[REQ-249] nearest the sun: what is wanted, then the shelves\' order, finished last; near planets go round faster', () => {
  expect(plain(R.spaceOrder([{ id: 1, st: 'done' }, { id: 2, st: '' }, { id: 3, st: 'want' }, { id: 4, st: 'reading' }, { id: 5, st: 'want' }])).map(x => x.id)).toEqual([3, 5, 2, 4, 1]);
  const period = r => 2 * Math.PI / Math.abs(R.spaceTurn(1, r)); expect((period(8) / period(2)) ** 2).toBeCloseTo(4 ** 3, 6);   // Kepler: period squared goes with distance cubed
  // The arms trail: going outwards, the angle runs against the way everything turns.
  const ang = r => { const [x, z] = R.spaceArm(0, r); return Math.atan2(z, x); }; expect(ang(R.SPACE_R0 * 1.1) - ang(R.SPACE_R0)).toBeGreaterThan(0); expect(R.spaceTurn(1, 5)).toBeLessThan(0);
});
test('[REQ-250] a series is one planet: its state comes from its books, and it is counted once', () => {
  expect([R.spaceState('', ['done', 'reading']), R.spaceState('', ['done', 'want']), R.spaceState('', ['done', '']), R.spaceState('', ['done', 'done']), R.spaceState('done', []), R.spaceState('', [])]).toEqual(['reading', 'want', '', 'done', 'done', '']);
  const S = [{ id: 'ser', t: 'The Set', a: 'A', vols: [{ id: 'v1' }, { id: 'v2' }, { id: '' }] }], L = [{ id: 'v1', t: 'One', a: 'A' }, { id: 'x', t: 'X', a: 'B' }, { id: 'v2', t: 'Two', a: 'A' }, { id: 'ser', t: 'The Set', a: 'A' }, { id: 'x2', t: 'x', a: 'B' }];
  expect(plain(R.spaceRoomItems(L, S, () => false)).map(x => x.id)).toEqual(['ser', 'x']); expect(plain(R.spaceRoomItems(L, S, b => b.id === 'ser')).map(x => x.id)).toEqual(['x']);
});
test('[REQ-247] in and out: universe, galaxy, sun, Core, by the row, the trail and Back', async ({ page }) => {
  const { errors } = await space(page); await arrived(page, 'galaxy'); await expect(page.locator('.cst-h')).toHaveText('Reading Room');
  expect(await page.evaluate(() => SPACE_ARMS[DIM].map(c => c.toLowerCase()).join() === GENRES.map(w => WINGS[w].color.toLowerCase()).join())).toBe(true);
  await pick(page, 'Agents'); await arrived(page, 'sun'); await expect(page.locator('.cst-h')).toContainText('Agents'); await expect(page.locator('.cst-crumb')).toHaveText('All rooms › Reading Room › Agents');
  await page.click('.cst-back'); await arrived(page, 'galaxy'); await pick(page, 'The Core'); await arrived(page, 'core'); await page.locator('.cst-crumb button').first().click(); await arrived(page, 'universe');
  await expect(page.locator('.cst-back')).toBeHidden(); await expect(page.locator('.cst-row button')).toHaveText(['Reading Room', 'Music Room', 'Screening Room', 'Games Room']);
  const n = await page.evaluate(() => [CONST.test.counts(), CONST.test.data().items.length]); expect(n[0][0]).toBe(n[1]); n[0].forEach(x => expect(x).toBeGreaterThan(20));
  await page.keyboard.press('Escape'); await expect.poll(() => page.evaluate(() => CONST.open)).toBe(false); await expect(page.locator('#constel')).toHaveCount(0); expect(errors).toEqual([]);
});
test('[REQ-247] every room\'s arm colours match its bookcases, and every planet is reachable', async ({ page }) => {
  for (const room of ['music', 'screen', 'games']) {
    await space(page, {}, room); const r = await page.evaluate(() => { const D = CONST.test.data(), on = D.suns.flatMap(s => s.items.map(i => i.id)), shelf = BOOKS.filter(b => !b.source && !b.nb && !b.inSeries).map(b => b.id);
      return { c: [SPACE_ARMS[DIM].join().toLowerCase(), GENRES.map(w => WINGS[w].color).join().toLowerCase()], miss: shelf.filter(x => !on.includes(x)), twice: on.length - new Set(on).size, off: D.suns.flatMap(s => s.items.filter(i => i.b.w !== s.w)).length, thin: D.suns.filter(s => s.items.length < 3 && s.of > 1).length }; });
    expect(r.c[0], room).toBe(r.c[1]); expect([r.miss, r.twice, r.off, r.thin], room).toEqual([[], 0, 0, 0]);
  }
});
test('[REQ-250] a series\' card lists its books, each opens, and one being read puts the planet at the Core', async ({ page }) => {
  await space(page, { db: DB() }); await page.evaluate(() => CONST.test.select('ser_threebody')); await expect(page.locator('.cst-card h3')).toBeVisible(); await expect(page.locator('.cst-moons li')).toHaveCount(3);
  await page.locator('.cst-moons button').first().click(); await expect(page.locator('#bk-title')).toContainText('Three-Body'); await page.keyboard.press('Escape'); await expect(page.locator('#reader')).toBeHidden();
  await page.evaluate(() => setJourney('threebody', { st: 'reading' })); expect(await page.evaluate(() => CONST.test.data().now.map(i => i.id))).toEqual(['ser_threebody']);
  expect(await page.evaluate(() => CONST.test.snapshot().orbiting)).toEqual(['threebody']); await page.evaluate(() => CONST.test.go({ lv: 'core' })); await arrived(page, 'core'); expect(await page.evaluate(() => CONST.test.planets())).toEqual(['ser_threebody']);
});
test('[REQ-251] search finds things in every room, and one from another room opens in that room\'s galaxy', async ({ page }) => {
  await space(page); await page.fill('.cst-q', 'zzqqx'); await expect(page.locator('.cst-res')).toHaveText('Nothing in your rooms matches that.');
  await page.fill('.cst-q', 'einaudi divenire'); const hit = page.locator('.cst-res button').first(); await expect(hit).toContainText('Music Room');
  await Promise.all([page.waitForNavigation(), hit.click()]); await page.waitForFunction(() => typeof CONST !== 'undefined' && CONST.test, null, { timeout: 30_000 });
  expect(await page.evaluate(() => DIM)).toBe('music'); await expect(page.locator('.cst-card h3')).toContainText('Divenire', { timeout: 20_000 });
  expect(await page.evaluate(() => localStorage.getItem('rotunda-galaxy-goto'))).toBe(null);   // used once: a reload does not repeat it
});
test('[REQ-252] filters dim what does not match and say how many do', async ({ page }) => {
  await space(page, { db: DB() }); await page.click('.cst-filter'); await page.click('.cst-chip[data-f=own]');
  const n = await page.evaluate(() => CONST.test.data().items.filter(i => i.own).length), all = await page.evaluate(() => CONST.test.data().items.length); await expect(page.locator('.cst-count')).toHaveText(`${n} of ${all} books match`);
  expect(await page.evaluate(() => CONST.test.at().lv)).toBe('galaxy'); await page.click('.cst-clear'); await expect(page.locator('.cst-count')).toHaveText(`${all} of ${all} books`);
  await page.selectOption('.cst-mood-sel', 'one sitting'); expect(await page.evaluate(() => CONST.test.data().items.some(i => !CX.TAGS[i.id] && i.b.len === 'Short') ? parseInt(document.querySelector('.cst-count').textContent, 10) > 0 : true)).toBe(true);
});
test('[REQ-253] a suggestion is a comet until you decide; links are stations', async ({ page }) => {
  const find = t => ({ kind: 'book', dim: 'books', w: 'sci', t, a: 'Pat Quill', y: '2026', hook: 'A short line.', why: 'Because.', tags: ['space'], at: Date.now(), status: 'new' });
  await space(page, { db: DB({ finds: { c1: find('Copper Tides'), c2: find('Salt Roads') } }) }); await page.waitForFunction(() => findsNow().show.length === 2); const label = t => page.locator('.cst-l', { hasText: t });
  await expect(label('Copper Tides')).toHaveCount(1); await label('Copper Tides').dispatchEvent('click'); await expect(page.locator('.cst-card')).toContainText('Because.'); await page.click('[data-fkeep]');
  await expect(label('Copper Tides')).toHaveCount(0); await expect.poll(() => page.evaluate(() => CONST.test.data().items.some(i => i.t === 'Copper Tides'))).toBe(true);
  await label('Salt Roads').dispatchEvent('click'); await page.click('[data-fno]'); await expect(label('Salt Roads')).toHaveCount(0); expect(await page.evaluate(() => CONST.test.data().items.some(i => i.t === 'Salt Roads'))).toBe(false);
  await pick(page, 'station'); await expect(page.locator('.cst-card h3')).toContainText('station'); expect(await page.locator('.cst-moons button').count()).toBeGreaterThan(0);
});
test('[REQ-254] drag, zoom and Fit; taps on names; no sideways scroll; keys stay out of the room', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await space(page); await arrived(page, 'galaxy'); await page.waitForTimeout(900); const v = () => page.evaluate(() => CONST.test.view());
  const a = await v(); await page.mouse.move(195, 400); await page.mouse.down(); await page.mouse.move(255, 420, { steps: 4 }); await page.mouse.up(); expect((await v()).yaw).not.toBeCloseTo(a.yaw, 2);
  await page.mouse.wheel(0, -120); await expect.poll(async () => (await v()).to).toBeLessThan(a.to); await expect(page.locator('.cst-fit')).toBeVisible(); await page.click('.cst-fit'); await expect(page.locator('.cst-fit')).toBeHidden(); expect((await v()).to).toBeCloseTo(a.home, 3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const small = await page.evaluate(() => [...document.querySelectorAll('#constel .cst-nav button, #constel .cst-row button, .cst-cur-btn')].filter(b => { const r = b.getBoundingClientRect(); return r.width && (r.height < 43.5 || r.width < 43.5); }).length); expect(small).toBe(0);
  const box = await page.evaluate(() => { const l = [...document.querySelectorAll('button.cst-l')].find(x => /The Core/.test(x.textContent)), r = l.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await page.mouse.click(...box); await arrived(page, 'core');
});
test('[REQ-254] with reduced motion nothing drifts, and moving between levels is immediate', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await space(page); await page.evaluate(() => CONST.test.go({ lv: 'sun', key: CONST.test.data().suns[0].key })); expect((await at(page)).lv).toBe('sun');
  const spots = () => page.evaluate(() => [...document.querySelectorAll('.cst-l')].map(l => l.style.transform)); await page.waitForTimeout(300); const a = await spots(); await page.waitForTimeout(700); expect(await spots()).toEqual(a);
});
test('[REQ-254] the Curator\'s picks are drawn, toured and kept, and the button gets its name back', async ({ page }) => {
  await space(page, { sample: ['{"name":"Night Lights","say":"Two for tonight.","picks":[0,3]}'] }); await page.click('.cst-cur-btn'); await page.fill('.cst-cur-form input', 'something calm'); await page.click('.cst-cur-form button'); await expect(page.locator('.cst-cur-say')).toHaveText('Two for tonight.');
  await expect(page.locator('.cst-l.cur')).toHaveCount(2); expect(await page.evaluate(() => window.__samplePrompts[0])).not.toContain('${'); await page.click('[data-keep]'); await expect(page.locator('.cst-l.kept')).toHaveText('Night Lightskept');
  const name = await page.locator('.cst-cur-lab').textContent(); await page.click('[data-tour]'); await expect(page.locator('.cst-cur-lab')).toHaveText('■ Stop tour'); await page.locator('.cst-cur-btn').click(); await expect(page.locator('.cst-cur-lab')).toHaveText(name);
});
test('[REQ-254] every level draws for real, without a shader fault or an empty picture', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 }); await page.emulateMedia({ reducedMotion: 'reduce' }); const bad = []; page.on('console', m => { if (/shader|WebGLProgram|INVALID_/i.test(m.text())) bad.push(m.text()); });
  const { errors } = await openAppDrawn(page); await page.locator('#loading.done').waitFor({ state: 'attached' }); await page.evaluate(() => constOpen()); await page.waitForFunction(() => CONST.test);
  for (const lv of ['galaxy', 'universe', 'core']) { await page.evaluate(l => CONST.test.go({ lv: l }), lv); await page.waitForTimeout(400); expect((await page.locator('#constel').screenshot()).length, lv).toBeGreaterThan(lv === 'core' ? 12_000 : 60_000); }
  expect([errors, bad]).toEqual([[], []]);
});

// A tap while planets and moons move: pressed at a point, lifted a moment later, perhaps somewhere else.
const press = (page, x, y, to) => page.evaluate(([x, y, to]) => new Promise(ok => { const c = document.querySelector('#constel canvas'), f = (t, a, b) => c.dispatchEvent(new PointerEvent(t, { clientX: a, clientY: b, pointerId: 7, bubbles: true })); f('pointerdown', x, y); setTimeout(() => { if (to) f('pointermove', x + to, y); f('pointerup', x + (to || 0), y); ok(); }, 140); }), [x, y, to || 0]);
// Pressed on a moon at the very moment it is measured, as an eye and a finger would.
const tapMoon = page => page.evaluate(() => new Promise(ok => { const c = document.querySelector('#constel canvas'), m = CONST.test.moons().find(x => !x.hid), o = { clientX: m.x, clientY: m.y, pointerId: 7, bubbles: true }; c.dispatchEvent(new PointerEvent('pointerdown', o)); setTimeout(() => { c.dispatchEvent(new PointerEvent('pointerup', o)); ok(m.t); }, 140); }));
const openPlanet = async page => { await page.evaluate(() => CONST.test.select('ser_threebody')); await expect(page.locator('.cst-card')).toBeVisible(); await expect.poll(() => page.evaluate(() => CONST.test.moons().length)).toBe(3); await page.waitForTimeout(1500); };
const ON = /(^| )on( |$)/;
test('[REQ-281] with a planet open, a tap on a moon shows its name, though it has moved on, and then the name goes', async ({ page }) => {
  await space(page, { db: DB() }); const tag = page.locator('.cst-moon'), card = page.locator('.cst-card'); expect(await page.evaluate(() => CONST.test.moons())).toEqual([]);   // from further out there is nothing to tap
  await openPlanet(page); await expect(tag).not.toHaveClass(ON); const t = await tapMoon(page); expect(t).toBeTruthy(); await expect(tag).toHaveClass(ON); await expect(tag).toHaveText(t); await expect(card).toBeVisible(); await expect(page.locator('#reader')).toBeHidden(); await expect(tag).not.toHaveClass(ON, { timeout: 7000 });
  await tapMoon(page); await expect(tag).toHaveClass(ON); await page.locator('.cst-card .cst-close').click(); await expect(card).toBeHidden(); await expect(tag).not.toHaveClass(ON); expect(await page.evaluate(() => CONST.test.moons())).toEqual([]);
});
test('[REQ-281] with reduced motion too; a near miss leaves the card open, a drag names nothing, and a far tap still closes it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await space(page, { db: DB() }); await openPlanet(page); const tag = page.locator('.cst-moon'), card = page.locator('.cst-card');
  // A point that is `from` to `to` px from the nearest moon, on open sky.
  const spot = (from, to) => page.evaluate(([from, to]) => { const M = CONST.test.moons(); for (let y = 130; y < innerHeight - 90; y += 6) for (let x = 20; x < innerWidth - 20; x += 6) { const d = Math.min(...M.map(m => Math.hypot(m.x - x, m.y - y))); if (d > from && d < to && document.elementFromPoint(x, y).tagName === 'CANVAS' && Math.hypot(x - innerWidth / 2, y - innerHeight / 2) > 60) return [x, y]; } return null; }, [from, to]);
  const near = await spot(50, 80); expect(near).not.toBe(null); await press(page, ...near); await expect(tag).not.toHaveClass(ON); await expect(card).toBeVisible();
  const m = await page.evaluate(() => CONST.test.moons().find(x => !x.hid)); await press(page, m.x, m.y, 60); await expect(tag).not.toHaveClass(ON); await page.waitForTimeout(300);
  const t = await tapMoon(page); await expect(tag).toHaveText(t); await expect(tag).toHaveClass(ON); const far = await spot(150, 2000); expect(far).not.toBe(null); await press(page, ...far); await expect(card).toBeHidden();
});
