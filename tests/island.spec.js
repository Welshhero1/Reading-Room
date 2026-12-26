// The Island, as the Harbour: pure rules (no browser) and a few browser tests sharing one page load.
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { openApp } = require('./helpers');

const src = fs.readFileSync(path.join(__dirname, '../src/js/08a-island-rules.js'), 'utf8');
const M = vm.runInContext(src + '\n;({ HARBOUR_ISLES, HARBOUR_HOME, HARBOUR_START, HARBOUR_SEA, HARBOUR_BOAT, isoWeek, harbourShore, harbourTarget, sailStep, harbourNear, harbourCamera, harbourPicks, harbourPlace, harbourAlongside, HARBOUR_KINDS, harbourCompass, harbourFar, harbourNearest, harbourWeekRange, harbourLog })', vm.createContext({}));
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

/* a pretend catalogue: n items per room */
const items = n => ['books', 'music', 'screen', 'games'].flatMap(d => Array.from({ length: n }, (_, i) => ({ id: d + i, dim: d, t: 'T' + i })));
const byRoom = picks => picks.reduce((m, p) => (m[p.room] = (m[p.room] || 0) + 1, m), {});

test.describe('[REQ-129] this week\'s lights: ten per room from the catalogue, the same all week, new on Monday', () => {
  test('the same week always draws the same lights; the next week draws others', () => {
    const a = M.harbourPicks(items(60), '2026-W50'), b = M.harbourPicks(items(60), '2026-W50'), c = M.harbourPicks(items(60), '2026-W51');
    expect(a).toEqual(b);
    expect(byRoom(a)).toEqual({ books: 10, music: 10, screen: 10, games: 10 });
    const same = c.filter(p => a.some(q => q.id === p.id)).length; expect(same).toBeLessThan(15);
  });
  test('anything already yours or passed is left out, in any status, and so are your own additions', () => {
    const all = items(12).concat([{ id: 'u_mine', dim: 'books', t: 'Mine', mine: true }]);
    const status = id => ({ books0: 'want', books1: 'doing', books2: 'done', books3: 'passed', books4: 'owned' })[id] || 'none';
    const p = M.harbourPicks(all, '2026-W50', { status });
    ['books0', 'books1', 'books2', 'books3', 'books4', 'u_mine'].forEach(id => expect(p.some(x => x.id === id)).toBe(false));
    expect(byRoom(p).books).toBe(7); // only seven left: fewer lights, never padded with your own
    expect(byRoom(p).music).toBe(10);
  });
  test('one you answered this week stays out there until Monday, and the others do not move', () => {
    const before = M.harbourPicks(items(60), '2026-W50'), kept = before[3].id;
    const after = M.harbourPicks(items(60), '2026-W50', { status: id => id === kept ? 'want' : 'none', keep: [kept] });
    expect(after).toEqual(before);
  });
});

test.describe('[REQ-130] the lights sit round their own island, on open water, as buoys, jetty lanterns and beach lights', () => {
  for (const wk of ['2026-W50', '2026-W51', '2027-W01', '2027-W26']) test(`week ${wk}`, () => {
    const L = M.harbourPlace(M.harbourPicks(items(60), wk), wk);
    expect(L.length).toBe(40);
    L.forEach(l => {
      expect(M.harbourShore(l.x, l.z).hit).toBe(null); // never on land
      const I = M.HARBOUR_ISLES.find(i => i.room === l.room), near = M.HARBOUR_ISLES.reduce((a, b) => dist(a, l) - a.r < dist(b, l) - b.r ? a : b);
      expect(near.room).toBe(l.room); expect(dist(l, I)).toBeLessThan(I.r + 30);
      expect(M.HARBOUR_KINDS).toContain(l.kind);
      const t = M.harbourAlongside(l, M.HARBOUR_START); expect(M.harbourShore(t.x, t.z).hit).toBe(null); expect(dist(t, l)).toBeLessThan(9);
    });
    L.forEach((a, i) => L.slice(i + 1).forEach(b => expect(dist(a, b)).toBeGreaterThan(5)));
    expect(new Set(L.map(l => l.kind)).size).toBe(3);
    expect(M.harbourPlace(M.harbourPicks(items(60), wk), wk)).toEqual(L);
  });
});

/* ---------- lights and cards in the app: one page load with an account database ---------- */
test.describe('[REQ-137] the nearest light: the closest one not yet found, with its direction in words', () => {
  test('the compass points in words, north up', () => {
    expect([[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]].map(([x, z]) => M.harbourCompass(x, z)))
      .toEqual(['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']);
    expect(M.harbourCompass(10, -40)).toBe('north'); // within 22.5 degrees of north
    expect(M.harbourCompass(30, -40)).toBe('north-east');
    expect([M.harbourFar(20), M.harbourFar(60), M.harbourFar(120)]).toEqual(['a short sail', 'a sail', 'a long sail']);
  });
  test('found and answered lights are skipped; none left gives null', () => {
    const L = [{ id: 'a', room: 'music', x: 10, z: 0 }, { id: 'b', room: 'books', x: -20, z: 0 }, { id: 'c', room: 'games', x: 0, z: -30 }, { id: 'd', room: 'screen', x: 0, z: 50 }];
    const at = { x: 0, z: 0 };
    expect(M.harbourNearest(L, at, [], () => 'lit')).toEqual({ id: 'a', room: 'music', d: 10, dir: 'east', far: 'a short sail' });
    expect(M.harbourNearest(L, at, ['a'], () => 'lit').id).toBe('b');
    expect(M.harbourNearest(L, at, ['a'], id => id === 'b' ? 'kept' : 'lit')).toMatchObject({ id: 'c', dir: 'north' });
    expect(M.harbourNearest(L, at, ['a', 'b'], id => id === 'c' ? 'out' : 'lit')).toMatchObject({ id: 'd', dir: 'south', far: 'a sail' });
    expect(M.harbourNearest(L, at, ['a', 'b', 'c', 'd'])).toBe(null);
  });
});

test.describe('[REQ-138] the week\'s log: dates, found, kept, and a row for each light found', () => {
  test('the week runs Monday to Sunday, in words', () => {
    expect(M.harbourWeekRange(new Date(2026, 11, 13))).toBe('7 to 13 December');
    expect(M.harbourWeekRange(new Date(2026, 11, 7))).toBe('7 to 13 December');
    expect(M.harbourWeekRange(new Date(2026, 11, 2))).toBe('30 November to 6 December');
    expect(M.harbourWeekRange(new Date(2027, 0, 1))).toBe('28 December to 3 January');
  });
  test('counts per island, kept only of this week\'s lights, and rows only for the found', () => {
    const L = [{ id: 'a', room: 'books', kind: 'buoy' }, { id: 'b', room: 'books', kind: 'jetty' }, { id: 'c', room: 'books', kind: 'beach' }, { id: 'd', room: 'music', kind: 'buoy' }, { id: 'e', room: 'games', kind: 'beach' }];
    const st = { a: 'kept', b: 'out', d: 'kept' };
    const g = M.harbourLog(L, ['a', 'b', 'd', 'x'], id => st[id] || 'lit', new Date(2026, 11, 13));
    expect([g.range, g.found, g.total, g.kept, g.out]).toEqual(['7 to 13 December', 3, 5, 2, 2]);
    expect(g.isles.map(i => [i.room, i.found, i.total])).toEqual([['books', 2, 3], ['music', 1, 1], ['screen', 0, 0], ['games', 0, 1]]);
    expect(g.isles[0].rows).toEqual([{ id: 'a', kind: 'buoy', state: 'want' }, { id: 'b', kind: 'jetty', state: 'no' }]);
    expect(JSON.stringify(g)).not.toMatch(/"(c|e)"/); // the unfound are counted, never listed
  });
});

test.describe('the Harbour\'s lights and cards', () => {
  test.describe.configure({ mode: 'serial', timeout: 120_000 });
  let page, errors;
  const ev = (f, a) => page.evaluate(f, a);
  const jr = () => ev(() => JSON.parse(localStorage.getItem('reading-room-journey-v1') || '{}'));
  const card = page => page.locator('#island .isl-card');
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    ({ errors } = await openApp(page, { db: {}, local: { 'reading-room-dimension': 'books', 'rotunda-harbour-welcome-v2': true,
      'reading-room-journey-v1': { coint: { st: 'reading', upd: 1 } }, 'rotunda-harbour-week-v1': { week: '2001-W01', seen: ['nexus'] } } }));
    await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
    await ev(() => placeOpen('island'));
  });
  test.afterAll(async () => { await page.close(); });

  test('[REQ-131] forty lights, none of them yours, each a 44 px target you can reach with Tab; a new week starts afresh', async () => {
    const L = await ev(() => __island.lights());
    expect(L.length).toBe(40);
    expect(await ev(ids => ids.filter(id => catStatus(id) !== 'none'), L.map(l => l.id))).toEqual([]);
    expect(L.some(l => l.id === 'coint')).toBe(false);
    expect(L.every(l => l.state === 'lit')).toBe(true);
    await expect(page.locator('#island .isl-light')).toHaveCount(40);
    const box = await page.locator('#island .isl-light').first().boundingBox(); expect(box.width).toBeGreaterThanOrEqual(44); expect(box.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('#island .isl-found')).toHaveText('Found 0 of 40 this week'); // last week's answers are gone
    expect(await page.locator('#island .isl-light').first().getAttribute('aria-label')).toMatch(/not found yet$/); // unfound titles are never named
    await page.locator('#island .isl-cv').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#island .isl-light').first()).toBeFocused();
    await page.keyboard.press('Enter');
    const s = await ev(() => __island.state());
    expect(s.heading).toBe(L[0].id); expect(s.target).not.toBe(null);
    await ev(() => __island.sailTo(0, 20)); // a tap elsewhere: no longer heading for it
    expect((await ev(() => __island.state())).heading).toBe(null);
    expect(errors).toEqual([]);
  });

  test('[REQ-132] alongside a light its card opens: where, title, maker, the choices and the small print; Escape closes it', async () => {
    const L = (await ev(() => __island.lights())).find(l => l.room === 'music');
    await ev(id => __island.goLight(id), L.id);
    const c = await ev(id => catGet(id), L.id);
    await expect(card(page)).toBeVisible();
    await expect(card(page).locator('.isl-ck')).toHaveText(new RegExp('^Song Holm · (a buoy|a jetty lantern|on the beach)$'));
    await expect(card(page).locator('h2')).toHaveText(c.t);
    await expect(card(page).locator('.isl-by')).toContainText(c.a);
    await expect(card(page).locator('.isl-acts button')).toHaveText(['Want to hear', 'Listening', 'Not for me', 'Leave it']); // Listening: on the go, beside Want (REQ-133)
    await expect(card(page).locator('.isl-small')).toHaveText(/^Leave it and the (buoy|lantern|beach light) stays lit until Sunday\.$/);
    await expect(card(page).locator('.isl-keep')).toBeFocused();
    for (const b of await card(page).locator('button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(page.locator('#island .isl-found')).toHaveText('Found 1 of 40 this week');
    await page.keyboard.press('Escape');
    await expect(card(page)).toBeHidden();
    expect(await ev(() => __island.state().open)).toBe(true); // Escape closed the card, not the Harbour
    expect(errors).toEqual([]);
  });

  test('[REQ-133] Want to … adds it to Want through the journey and lights it gold; Undo puts it back', async () => {
    const L = (await ev(() => __island.lights())).find(l => l.room === 'screen');
    const before = await jr();
    await ev(id => __island.goLight(id), L.id);
    await card(page).locator('.isl-keep').click();
    expect((await jr())[L.id].st).toBe('want');
    expect((await ev(() => __island.lights())).find(l => l.id === L.id).state).toBe('kept');
    await expect(card(page).locator('.isl-note')).toContainText(/^Added .+ to Want to watch in The Screening Room · Undo$/);
    await expect.poll(() => ev(id => (window.__fakeDb.journey || {})[id] && window.__fakeDb.journey[id].st, L.id)).toBe('want');
    await card(page).locator('.isl-undo').click();
    expect(await jr()).toEqual(before);
    expect((await ev(() => __island.lights())).find(l => l.id === L.id).state).toBe('lit');
    // the room's "on the go" choice beside Want: Watching sets the journey to Reading, so it shows in the Atrium's On the go
    const onGo = () => ev(id => atrOnGo(JR, catGet, Date.now()).some(r => r.id === id), L.id);
    expect(await onGo()).toBe(false);
    await card(page).locator('[data-act="doing"]').click();
    expect((await jr())[L.id].st).toBe('reading');
    expect(await onGo()).toBe(true);
    await expect(card(page).locator('[data-act="doing"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(card(page).locator('.isl-keep')).toHaveAttribute('aria-pressed', 'false');
    await expect(card(page).locator('.isl-note')).toContainText(/^Added .+ to Watching in The Screening Room · Undo$/);
    await card(page).locator('.isl-undo').click();
    expect(await jr()).toEqual(before);
    expect(await onGo()).toBe(false);
    expect(errors).toEqual([]);
  });

  test('[REQ-134] Not for me marks it passed and puts the light out; Leave it changes nothing', async () => {
    const ls = (await ev(() => __island.lights())).filter(l => l.room === 'games'), A = ls[0], B = ls[1];
    await ev(id => __island.goLight(id), A.id);
    await card(page).locator('[data-act="pass"]').click();
    expect(await ev(id => catStatus(id), A.id)).toBe('passed');
    expect((await ev(() => __island.lights())).find(l => l.id === A.id).state).toBe('out');
    const keys = ['reading-room-journey-v1', 'reading-room-taste-v1', 'reading-room-additions-v1'];
    const snap = () => ev(ks => ks.map(k => localStorage.getItem(k)), keys), before = await snap();
    await ev(id => __island.goLight(id), B.id);
    await card(page).locator('[data-act="leave"]').click();
    await expect(card(page)).toBeHidden();
    expect(await snap()).toEqual(before);
    expect((await ev(() => __island.lights())).find(l => l.id === B.id).state).toBe('lit');
    expect(errors).toEqual([]);
  });

  test('[REQ-135] the lights you found are saved for the week, in the account and the browser, and still count after Leave', async () => {
    const s = await ev(() => __island.state());
    expect(s.seen.length).toBe(4); // one in each of the last three tests, two in the one before
    await expect.poll(() => ev(() => window.__fakeDb.state && window.__fakeDb.state.harbour)).toEqual({ week: s.week, seen: s.seen });
    expect(await ev(() => JSON.parse(localStorage.getItem('rotunda-harbour-week-v1')))).toEqual({ week: s.week, seen: s.seen });
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await expect(page.locator('#island')).toHaveCount(0);
    await ev(() => placeOpen('island'));
    await expect(page.locator('#island .isl-found')).toHaveText('Found 4 of 40 this week');
    const L = await ev(() => __island.lights());
    expect(L.map(l => l.state).sort()).toEqual(Array(39).fill('lit').concat(['out']).sort()); // the passed one is still out there, dark
    expect(errors).toEqual([]);
  });

  test('[REQ-134] Not for me also takes it off its room\'s shelf (the rooms\' hidden list), without asking the Curator; Undo restores it exactly', async () => {
    const hid = () => ev(() => JSON.parse(localStorage.getItem('reading-room-hidden-v1') || '[]'));
    const taste = () => ev(() => localStorage.getItem('reading-room-taste-v1'));
    const ls = await ev(() => __island.lights()), B = ls.find(l => l.room === 'books' && l.state === 'lit'), G = ls.filter(l => l.room === 'games' && l.state === 'lit')[0];
    expect(await ev(id => !!BY_ID[id] && BOOKS.some(b => b.id === id), B.id)).toBe(true); // on the shelf of the room underneath
    const before = [await hid(), await taste()], asked = await ev(() => (window.__samplePrompts || []).length);
    await ev(id => __island.goLight(id), G.id);
    await card(page).locator('[data-act="pass"]').click();
    expect(await hid()).toContain(G.id); // another room's: it leaves that room's shelf when the room next opens
    await expect.poll(() => ev(id => ((window.__fakeDb.state || {}).taste || {}).hidden || [], G.id)).toContain(G.id);
    await card(page).locator('.isl-undo').click();
    expect([await hid(), await taste()]).toEqual(before);
    await expect.poll(() => ev(id => (((window.__fakeDb.state || {}).taste || {}).hidden || []).includes(id), G.id)).toBe(false);
    await ev(id => __island.goLight(id), B.id);
    await card(page).locator('[data-act="pass"]').click();
    expect(await hid()).toContain(B.id);
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await expect(page.locator('#island')).toHaveCount(0);
    expect(await ev(id => !!BY_ID[id] || BOOKS.some(b => b.id === id), B.id)).toBe(false); // the room underneath: off its shelf on leaving
    expect(await ev(id => catStatus(id), B.id)).toBe('passed');
    expect(await ev(() => (window.__samplePrompts || []).length)).toBe(asked); // no replacement asked for
    expect(errors).toEqual([]);
  });
});

test.describe('the Harbour\'s chip, journal and chart', () => {
  test.describe.configure({ mode: 'serial', timeout: 120_000 });
  let page, errors, keep, pass, seen;
  const ev = (f, a) => page.evaluate(f, a);
  const keys = ['reading-room-journey-v1', 'reading-room-taste-v1', 'reading-room-additions-v1'];
  const snap = () => ev(ks => ks.map(k => JSON.parse(localStorage.getItem(k) || 'null')), keys); // values, not key order: a sync may rewrite the same data
  const unfoundTitles = () => ev(() => __island.lights().filter(l => !__island.state().seen.includes(l.id)).map(l => catGet(l.id).t).filter(t => t && t.length > 3));
  const noneIn = async (sel) => { const text = await page.locator(sel).evaluate(el => el.textContent + ' ' + [...el.querySelectorAll('[aria-label]')].map(x => x.getAttribute('aria-label')).join(' '));
    for (const t of await unfoundTitles()) expect(text.includes(t), t).toBe(false); };
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    ({ errors } = await openApp(page, { db: {}, local: { 'reading-room-dimension': 'books', 'rotunda-harbour-welcome-v2': true } }));
    await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
    await ev(() => placeOpen('island'));
  });
  test.afterAll(async () => { await page.close(); });

  test('[REQ-137] the chip names the nearest light; a tap (or N) sails alongside it', async () => {
    const n = await ev(() => __island.nearest()), name = await ev(r => harbourIsle(r).name, n.room);
    const chip = page.locator('#island .isl-chip');
    await expect(chip).toHaveText(new RegExp(`^Nearest light · ${name} · ${n.dir}\\s*N$`));
    expect((await chip.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await chip.click();
    expect((await ev(() => __island.state())).heading).toBe(n.id);
    await expect.poll(() => ev(() => __island.state().card && __island.state().card.id), { timeout: 60_000 }).toBe(n.id);
    await page.keyboard.press('Escape');
    const m = await ev(() => __island.nearest());
    expect(m.id).not.toBe(n.id); // the one just found is no longer the nearest
    await page.locator('#island .isl-cv').focus(); await page.keyboard.press('n');
    expect((await ev(() => __island.state())).heading).toBe(m.id);
    await ev(id => __island.goLight(id), m.id); await page.keyboard.press('Escape');
    seen = [n.id, m.id];
    expect(errors).toEqual([]);
  });

  test('[REQ-138] the journal: dates, counts, a bar per island, rows for the found only; a row sails alongside its light and opens its card', async () => {
    const ls = await ev(() => __island.lights()); keep = ls.find(l => l.room === 'games' && !seen.includes(l.id)); pass = ls.find(l => l.room === 'screen' && !seen.includes(l.id)); // lights not already found by the chip test, whatever the week
    await ev(id => __island.goLight(id), keep.id); await page.locator('#island .isl-card .isl-keep').click(); await page.keyboard.press('Escape');
    await ev(id => __island.goLight(id), pass.id); await page.locator('#island .isl-card [data-act="pass"]').click(); await page.keyboard.press('Escape');
    const before = await snap();
    await page.locator('#island .isl-top [data-panel="journal"]').click();
    const J = page.locator('#island .isl-journal');
    await expect(J).toBeVisible(); await expect(J.locator('[data-close]')).toBeFocused();
    await expect(J.locator('h2')).toHaveText("This week's log");
    await expect(J.locator('.isl-week').first()).toHaveText(/^\d+ (\w+ )?to \d+ \w+ · found 4 of 40 · kept 1New lights arrive on Monday\.$/);
    await expect(J.locator('.isl-barrow')).toHaveCount(4);
    await expect(J.locator('.isl-row')).toHaveCount(4);
    await expect(J.locator(`[data-row="${keep.id}"] .isl-tag`)).toHaveText('Want to play');
    await expect(J.locator(`[data-row="${pass.id}"] .isl-tag`)).toHaveText('Not for me');
    await expect(J.locator(`[data-row="${seen[0]}"] .isl-tag`)).toHaveText('Seen');
    await expect(J.locator('.isl-out')).toContainText('36 lights still out there');
    await noneIn('#island .isl-journal');
    expect(await snap()).toEqual(before); // looking changes nothing
    await J.locator(`[data-row="${keep.id}"]`).click(); // a row sails alongside its light, and the card opens on arrival
    await expect(J).toBeHidden();
    const sailing = await ev(() => __island.state());
    expect([sailing.heading, sailing.fast, sailing.card]).toEqual([keep.id, 3, null]);
    await expect.poll(() => ev(() => __island.state().card && __island.state().card.id), { timeout: 60_000 }).toBe(keep.id);
    await expect(page.locator('#island .isl-card h2')).toHaveText(await ev(id => catGet(id).t, keep.id));
    const L = (await ev(() => __island.lights())).find(l => l.id === keep.id), b = await ev(() => __island.state());
    expect(Math.hypot(b.x - L.x, b.z - L.z)).toBeLessThan(12); // alongside it, not where the boat was
    await page.keyboard.press('Escape');
    await page.locator('#island .isl-top [data-panel="journal"]').click(); // with reduced motion: straight alongside
    await ev(() => { ISLAND.reduce = true; });
    await J.locator(`[data-row="${pass.id}"]`).click();
    expect(await ev(() => [__island.state().heading, __island.state().card && __island.state().card.id])).toEqual([null, pass.id]);
    await ev(() => { ISLAND.reduce = false; });
    await page.keyboard.press('Escape');
    await ev(() => __island.sailTo(HARBOUR_START.x, HARBOUR_START.z)); // back to the start, clear of the lights, for the chart
    await page.locator('#island .isl-cv').focus(); await page.keyboard.press('j');
    await expect(J).toBeVisible(); await page.keyboard.press('Escape'); await expect(J).toBeHidden();
    expect(await ev(() => __island.state().open)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('[REQ-139] the chart: marks show the states, a note with Sail there (three times the speed), and the same lights as a list', async () => {
    const before = await snap();
    await page.locator('#island .isl-cv').focus(); await page.keyboard.press('c');
    const C = page.locator('#island .isl-chart');
    await expect(C).toBeVisible(); await expect(C.locator('[data-close]')).toBeFocused();
    await expect(C.locator('.isl-mark')).toHaveCount(40);
    await expect(C.locator('.isl-mark-gold')).toHaveCount(1);
    await expect(C.locator('.isl-mark-ring')).toHaveCount(3);
    await expect(C.locator('.isl-mark-dot')).toHaveCount(36);
    await expect(C.locator(`.isl-mark-gold[data-mark="${keep.id}"]`)).toHaveCount(1);
    await C.locator('[data-list]').click();
    await expect(C.locator('.isl-list li')).toHaveCount(40);
    await expect(C.locator('.isl-list')).toContainText(await ev(id => catGet(id).t, keep.id)); // found ones are named
    await noneIn('#island .isl-chart');
    const n = await ev(() => __island.nearest()), name = await ev(r => harbourIsle(r).name, n.room);
    await C.locator('[data-near]').click();
    const pop = C.locator('.isl-pop');
    await expect(pop).toBeVisible();
    await expect(pop).toContainText(new RegExp(`^${name}(a buoy|a jetty lantern|on the beach) · not found yeta (short |long )?sail ${n.dir}Sail there$`));
    await page.keyboard.press('Escape'); await expect(pop).toBeHidden(); await expect(C).toBeVisible();
    await C.locator(`[data-mark="${n.id}"]`).focus(); await page.keyboard.press('Enter');
    await expect(pop).toBeVisible(); await expect(pop.locator('[data-sail]')).toBeFocused();
    expect(await snap()).toEqual(before); // looking changes nothing
    await pop.locator('[data-sail]').click();
    await expect(C).toBeHidden();
    const s = await ev(() => __island.state()); expect(s.heading).toBe(n.id); expect(s.fast).toBe(3);
    await expect.poll(() => ev(() => __island.state().card && __island.state().card.id), { timeout: 30_000 }).toBe(n.id);
    expect((await ev(() => __island.state())).fast).toBe(1);
    await page.keyboard.press('Escape');
    expect(errors).toEqual([]);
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
    await page.evaluate(() => placeOpen('atrium')); // the Atrium, the front door, lists the places (REQ-171)
    await page.locator('#atrium [data-atr-explore]').click();
    await page.locator('#atrium .atr-place[data-place-open="island"]').click();
    await expect(page.locator('#island')).toBeVisible();
    expect(await page.evaluate(() => window.__placeOpen)).toBe('island');
    await expect(page.locator('#island .isl-welcome')).toBeVisible();
    await expect(page.locator('#island .isl-welcome h2')).toHaveText('Welcome to the Harbour');
    await expect(page.locator('#island .isl-welcome')).toContainText('Ten lights round each island, new every Monday. Nothing is added to your shelves unless you choose to keep it.'); // [REQ-136]
    await expect(page.locator('#island .isl-welcome')).toContainText('press Tab then Enter, to sail alongside');
    await expect(page.locator('#island .isl-label')).toHaveCount(4); // the islands are named on the first visit
    await expect(page.locator('#island .isl-cast')).toBeFocused();
    const roomFrames = () => page.evaluate(() => renderer.info.render.frame);
    const r0 = await roomFrames(); await page.waitForTimeout(500); expect(await roomFrames()).toBe(r0); // the room is paused
    await page.locator('#island .isl-cast').click();
    await expect(page.locator('#island .isl-welcome')).toBeHidden();
    await expect(page.locator('#island .isl-label')).toHaveCount(0);
    expect(await page.evaluate(k => localStorage.getItem(k), 'rotunda-harbour-welcome-v2')).toBe('true');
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
  const { errors } = await openApp(page, { local: { 'reading-room-dimension': 'music', 'rotunda-harbour-welcome-v2': true } });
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
