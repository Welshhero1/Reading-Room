// The Island, as the Harbour: pure rules (no browser) and a few browser tests sharing one page load.
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { openApp } = require('./helpers');

const src = fs.readFileSync(path.join(__dirname, '../src/js/08a-island-rules.js'), 'utf8');
const M = vm.runInContext(src + '\n;({ HARBOUR_ISLES, HARBOUR_HOME, HARBOUR_START, HARBOUR_SEA, HARBOUR_BOAT, isoWeek, harbourShore, harbourTarget, sailStep, harbourNear, harbourCamera })', vm.createContext({}));
const clear = M.HARBOUR_BOAT.clear;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const sail = (b, secs, dt = 1 / 30) => { const path = [b]; for (let t = 0; t < secs; t += dt) { b = M.sailStep(b, dt); path.push(b); } return path; };
const boat = o => Object.assign({ v: 0, target: null, turn: 0, throttle: 0 }, M.HARBOUR_START, o);

test.describe('[REQ-120] the week starts on Monday', () => {
  test('Sunday is the end of one week and Monday the start of the next', () => {
    expect(M.isoWeek(new Date(2026, 11, 13))).toBe('2026-W50'); // Sunday 13 December
    expect(M.isoWeek(new Date(2026, 11, 14))).toBe('2026-W51'); // Monday 14 December
    expect(M.isoWeek(new Date(2026, 11, 14, 0, 5))).toBe(M.isoWeek(new Date(2026, 11, 20, 23, 55)));
  });
  test('weeks across the new year belong to the year of their Thursday', () => {
    expect(M.isoWeek(new Date(2027, 0, 3))).toBe('2026-W53');
    expect(M.isoWeek(new Date(2027, 0, 4))).toBe('2027-W01');
    expect(M.isoWeek(new Date(2025, 11, 29))).toBe('2026-W01');
  });
});

test.describe('[REQ-121] four islands, one for each room, around the Rotunda\'s harbour', () => {
  test('one island per room, named as the design names them', () => {
    expect(M.HARBOUR_ISLES.map(i => [i.room, i.name])).toEqual([
      ['books', 'The Library Rock'], ['music', 'Song Holm'], ['screen', 'Picture Pier'], ['games', 'Arcade Isle']]);
  });
  test('the islands and the headland keep open channels between them and sit inside the sea', () => {
    const all = M.HARBOUR_ISLES.concat([M.HARBOUR_HOME]);
    all.forEach((a, i) => all.slice(i + 1).forEach(b => expect(dist(a, b)).toBeGreaterThan(a.r + b.r + 2 * clear + 10)));
    all.forEach(a => expect(Math.hypot(a.x, a.z) + a.r + clear).toBeLessThan(M.HARBOUR_SEA));
  });
  test('the boat starts in open water at the harbour mouth, with the Rotunda behind it', () => {
    expect(M.harbourShore(M.HARBOUR_START.x, M.HARBOUR_START.z).hit).toBe(null);
    expect(M.harbourNear(M.HARBOUR_START.x, M.HARBOUR_START.z).room).toBe('home');
    expect(M.HARBOUR_HOME.z).toBeGreaterThan(M.HARBOUR_START.z); // south of it
  });
  test('the islands are a calm sail apart: 15 to 25 seconds from the harbour at top speed', () => {
    M.HARBOUR_ISLES.forEach(I => { const t = (dist(I, M.HARBOUR_START) - I.r) / M.HARBOUR_BOAT.vmax; expect(t).toBeGreaterThan(8); expect(t).toBeLessThan(25); });
  });
});

test.describe('[REQ-128] the camera frames every island, phone or desktop, and does not look straight down', () => {
  for (const a of [0.42, 0.46, 0.56, 0.75, 1, 1.33, 1.6, 2.2]) test(`screen shape ${a}`, () => {
    const c = M.harbourCamera(a), deg = c.pitch * 180 / Math.PI;
    expect(deg).toBeGreaterThanOrEqual(36); expect(deg).toBeLessThanOrEqual(48);
    const halfW = c.dist * Math.tan(c.fov * Math.PI / 360) * a; // half the width seen where the camera looks
    M.HARBOUR_ISLES.forEach(I => expect(Math.abs(I.x - M.HARBOUR_START.x) + I.r).toBeLessThan(halfW));
  });
});

test.describe('[REQ-122] the shore limit: the boat never crosses land', () => {
  test('open water is left alone', () => {
    expect(M.harbourShore(0, 0)).toEqual({ x: 0, z: 0, hit: null });
  });
  test('a point on an island is moved out to its shore, and says which island', () => {
    M.HARBOUR_ISLES.forEach(I => { const s = M.harbourShore(I.x - 3, I.z + 1); expect(s.hit).toBe(I.room); expect(dist(s, I)).toBeCloseTo(I.r + clear, 5); });
    const c = M.harbourShore(M.HARBOUR_ISLES[1].x, M.HARBOUR_ISLES[1].z); expect(c.hit).toBe('music'); // even the very centre
  });
  test('the pier and its cinema are shore too', () => {
    const P = M.HARBOUR_ISLES.find(i => i.pier).pier;
    const s = M.harbourShore(P.x - 4, P.z + .5);
    expect(s.hit).toBe('screen'); expect(Math.abs(s.z - P.z)).toBeCloseTo(P.w + clear, 5);
  });
  test('beyond the open sea the boat is drawn back in', () => {
    const s = M.harbourShore(0, -500); expect(s.hit).toBe('sea'); expect(Math.hypot(s.x, s.z)).toBeCloseTo(M.HARBOUR_SEA, 5);
  });
  test('a tap on an island sails to its nearest shore', () => {
    const I = M.HARBOUR_ISLES[0], t = M.harbourTarget(I.x, I.z + 5);
    expect(M.harbourShore(t.x, t.z).hit).toBe(null); expect(dist(t, I)).toBeCloseTo(I.r + clear, 5);
  });
});

test.describe('[REQ-123] sailing: gentle, never faster than 5 m/s, and it simply stops at a shore', () => {
  test('sails to a point on open water and stops there', () => {
    const p = sail(boat({ target: { x: 20, z: 0 } }), 30), end = p[p.length - 1];
    expect(end.target).toBe(null); expect(end.v).toBe(0); expect(dist(end, { x: 20, z: 0 })).toBeLessThan(.7);
    expect(Math.max(...p.map(b => b.v))).toBeLessThanOrEqual(5);
    p.forEach(b => expect(M.harbourShore(b.x, b.z).hit).toBe(null));
  });
  test('turns gently: no more than the turn rate in any step', () => {
    const p = sail(boat({ target: { x: 0, z: 70 + 30 } }), 5); // a target behind the boat, beyond the headland
    for (let i = 1; i < p.length; i++) { let d = p[i].h - p[i - 1].h; d = Math.atan2(Math.sin(d), Math.cos(d)); expect(Math.abs(d)).toBeLessThanOrEqual(M.HARBOUR_BOAT.turn / 30 + 1e-9); }
  });
  test('sailing straight at an island, it stops at the shore without crossing it', () => {
    const I = M.HARBOUR_ISLES[1], start = { x: I.x, z: I.z - 40 }; // from the open sea north of Song Holm, heading south
    const p = sail(boat({ x: start.x, z: start.z, h: Math.PI, throttle: 1 }), 30), end = p[p.length - 1];
    p.forEach(b => expect(dist(b, I)).toBeGreaterThanOrEqual(I.r + clear - 1e-6));
    expect(end.v).toBe(0); expect(end.throttle).toBe(0); expect(dist(end, I)).toBeLessThan(I.r + clear + 1);
  });
  test('glancing off a shore it slides along it, and keeps going', () => {
    const I = M.HARBOUR_ISLES[3]; // heading due west, 15 m south of Arcade Isle's middle: it catches the southern shore
    const p = sail(boat({ x: I.x + 34, z: I.z + 15, h: -Math.PI / 2, throttle: 1 }), 10);
    p.forEach(b => expect(dist(b, I)).toBeGreaterThanOrEqual(I.r + clear - 1e-6));
    expect(p.some(b => b.shore === 'games')).toBe(true);
    expect(p[p.length - 1].v).toBeGreaterThan(0);
  });
  test('the keys: ↑ sails on, ← → steer, ↓ eases off to a stop', () => {
    let p = sail(boat({ throttle: 1, z: 30 }), 4); let b = p[p.length - 1];
    expect(b.v).toBeGreaterThan(4); expect(b.z).toBeLessThan(30 - 10);
    p = sail(Object.assign({}, b, { turn: 1 }), 1); expect(p[p.length - 1].h).toBeGreaterThan(b.h + .8);
    p = sail(Object.assign({}, p[p.length - 1], { turn: 0, throttle: 0 }), 4); expect(p[p.length - 1].v).toBe(0);
  });
});

/* ---------- in the browser: one page load for the desktop, one for a phone with reduced motion ---------- */
test.describe('the Harbour in the app', () => {
  test.describe.configure({ mode: 'serial', timeout: 120_000 });
  let page, errors;
  const JOURNEY = { coint: { st: 'reading', upd: 1 }, s_arr: { st: 'want', upd: 1 } };
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    ({ errors } = await openApp(page, { local: { 'reading-room-dimension': 'books', 'reading-room-journey-v1': JOURNEY } }));
    await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  });
  test.afterAll(async () => { await page.close(); });

  test('[REQ-124] the Harbour is in the menus, opens over a paused room, welcomes you once and Leave returns', async () => {
    await expect(page.locator('#morePop [data-place-open="island"]')).toHaveText('⛵ The Harbour');
    await page.evaluate(() => openRooms());
    await page.locator('#hall .hall-places [data-place-open="island"]').click();
    await expect(page.locator('#island')).toBeVisible();
    expect(await page.evaluate(() => window.__placeOpen)).toBe('island');
    await expect(page.locator('#island .isl-welcome')).toBeVisible();
    await expect(page.locator('#island .isl-welcome h2')).toHaveText('Welcome to the Harbour');
    await expect(page.locator('#island .isl-label')).toHaveCount(4); // the islands are named on the first visit
    await expect(page.locator('#island .isl-cast')).toBeFocused();
    const roomFrames = () => page.evaluate(() => renderer.info.render.frame);
    const r0 = await roomFrames(); await page.waitForTimeout(500); expect(await roomFrames()).toBe(r0); // the room is paused
    await page.locator('#island .isl-cast').click();
    await expect(page.locator('#island .isl-welcome')).toBeHidden();
    await expect(page.locator('#island .isl-label')).toHaveCount(0);
    expect(await page.evaluate(k => localStorage.getItem(k), 'rotunda-harbour-welcome-v1')).toBe('true');
    await expect(page.locator('#island .isl-t')).toHaveText('Leaving the Rotunda');
    await page.locator('#island .isl-leave').click();
    await expect(page.locator('#island')).toHaveCount(0);
    expect(await page.evaluate(() => [window.__placeOpen, document.body.classList.contains('place-open')])).toEqual([null, false]);
    await page.evaluate(() => placeOpen('island'));
    await expect(page.locator('#island .isl-welcome')).toBeHidden(); // remembered
    await page.keyboard.press('Escape');
    await expect(page.locator('#island')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('[REQ-125] click the water and the boat sails there; the arrow keys steer, sail on and ease off', async () => {
    await page.evaluate(() => placeOpen('island'));
    const at = await page.evaluate(() => ISLAND.world.toScreen(10, 0, 20));
    await page.mouse.click(at.x, at.y);
    const s = await page.evaluate(() => __island.state());
    expect(s.target.x).toBeCloseTo(10, 0); expect(s.target.z).toBeCloseTo(20, 0); expect(s.running).toBe(true);
    await expect.poll(async () => (await page.evaluate(() => __island.state())).v, { timeout: 5000 }).toBeGreaterThan(.5);
    await page.evaluate(() => __island.sailTo(0, 0));
    await page.keyboard.press('ArrowUp');
    let k = await page.evaluate(() => __island.state());
    expect(k.throttle).toBe(.5); expect(k.target).toBe(null);
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(700); await page.keyboard.up('ArrowRight');
    const h1 = (await page.evaluate(() => __island.state())).h; expect(h1).toBeGreaterThan(.2);
    await page.waitForTimeout(200);
    expect((await page.evaluate(() => __island.state())).h).toBeCloseTo(h1, 1); // let go: it stops turning
    await page.keyboard.press('ArrowDown');
    await expect.poll(async () => (await page.evaluate(() => __island.state())).v, { timeout: 5000 }).toBe(0);
    await page.evaluate(() => __island.sailTo(-52, -38)); // the middle of the Library Rock: it waits at the shore instead
    k = await page.evaluate(() => __island.state());
    expect(Math.hypot(k.x + 52, k.z + 38)).toBeCloseTo(17 + 3.5, 1);
    await expect(page.locator('#island .isl-t')).toHaveText('Off The Library Rock');
    expect(errors).toEqual([]);
  });

  test('[REQ-127] sailing about changes nothing in the journey or the library', async () => {
    const keys = ['reading-room-journey-v1', 'reading-room-taste-v1', 'reading-room-additions-v1'];
    const snap = () => page.evaluate(ks => ks.map(k => localStorage.getItem(k)), keys);
    const before = await snap();
    await page.evaluate(() => { __island.sailTo(50, -10); __island.sailTo(0, 20, false); });
    await page.keyboard.press('ArrowUp'); await page.waitForTimeout(400); await page.keyboard.press('ArrowDown');
    expect(await snap()).toEqual(before);
    expect(JSON.parse(before[0])).toEqual({ coint: { st: 'reading', upd: 1 }, s_arr: { st: 'want', upd: 1 } });
    expect(errors).toEqual([]);
  });

  test('[REQ-126] Leave throws the whole 3D scene away', async () => {
    expect(await page.evaluate(() => __island.state().open)).toBe(true);
    await page.keyboard.press('Escape');
    await expect(page.locator('#island')).toHaveCount(0);
    const s = await page.evaluate(() => __island.state());
    expect(s.open).toBe(false); expect(s.running).toBe(false);
    expect(s.left).toEqual({ geometries: 0, textures: 0 });
    expect(errors).toEqual([]);
  });
});

test('[REQ-126] on a phone the pixel ratio is capped at 1.5, and with reduced motion the sea is still and drawing rests', async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const { errors } = await openApp(page, { local: { 'reading-room-dimension': 'music', 'rotunda-harbour-welcome-v1': true } });
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await page.evaluate(() => placeOpen('island'));
  await expect(page.locator('#island .isl-welcome')).toBeHidden();
  let s = await page.evaluate(() => __island.state());
  expect([s.phone, s.reduce, s.ratio]).toEqual([true, true, 1.5]);
  await expect.poll(async () => (await page.evaluate(() => __island.state())).running, { timeout: 8000 }).toBe(false);
  const f0 = (await page.evaluate(() => __island.state())).frames;
  await page.waitForTimeout(600);
  expect((await page.evaluate(() => __island.state())).frames).toBe(f0); // nothing moves, nothing is drawn
  const at = await page.evaluate(() => ISLAND.world.toScreen(0, 0, 25));
  await page.touchscreen.tap(at.x, at.y);
  s = await page.evaluate(() => __island.state());
  expect(s.target).not.toBe(null); expect(s.running).toBe(true);
  await page.evaluate(() => placeClose());
  expect(errors).toEqual([]);
  await ctx.close();
});
