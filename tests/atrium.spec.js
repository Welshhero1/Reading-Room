// The Atrium: the arrival hall (REQ-140 to REQ-149). Pure rules first (no browser), then a few browser tests.
process.env.TZ = 'Europe/London';
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { openApp } = require('./helpers');

const src = fs.readFileSync(path.join(__dirname, '../src/js/08b-atrium-rules.js'), 'utf8');
const A = vm.runInContext(src + '\n;({ ATR, atrDayKey, atrShouldArrive, atrOnGo, atrRoomCounts, atrLately, atrSince, atrCue, atrDoneCue, atrGreeting, atrDateLine, atrParseLine, atrGreetLine, atrCleanName })', vm.createContext({}));
const D = 864e5;
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime(); // December 2026, local time
const NOW = at(13, 8, 40); // Sunday 13 December, 08:40
const CAT = { b1: { id: 'b1', dim: 'books', t: 'Project Hail Mary', a: 'Andy Weir' }, b2: { id: 'b2', dim: 'books', t: 'Dune' }, b3: { id: 'b3', dim: 'books', t: 'Klara and the Sun' },
  m1: { id: 'm1', dim: 'music', t: 'Kind of Blue' }, s1: { id: 's1', dim: 'screen', t: 'Arrival' }, g1: { id: 'g1', dim: 'games', t: 'Outer Wilds' },
  co: { id: 'co', dim: 'books', t: 'Co-Intelligence: Living and Working with AI' } };
const get = id => CAT[id] || null;

test.describe('[REQ-140] a day in the Rotunda starts at 4 am', () => {
  test('the hours before 4 am belong to the day before', () => {
    expect(A.atrDayKey(at(13, 8))).toBe('2026-12-13');
    expect(A.atrDayKey(at(14, 3, 59))).toBe('2026-12-13');
    expect(A.atrDayKey(at(14, 4, 0))).toBe('2026-12-14');
    expect(A.atrDayKey(at(1, 2))).toBe('2026-11-30'); // across a month
  });
  test('the Atrium arrives on the first open of a day, not again that day, and not when the page opened to show one item', () => {
    expect(A.atrShouldArrive('', NOW, false)).toBe(true);
    expect(A.atrShouldArrive('2026-12-12', NOW, false)).toBe(true);
    expect(A.atrShouldArrive('2026-12-13', at(13, 23, 30), false)).toBe(false);
    expect(A.atrShouldArrive('2026-12-13', at(14, 2), false)).toBe(false); // still the 13th until 4 am
    expect(A.atrShouldArrive('2026-12-13', at(14, 4), false)).toBe(true);
    expect(A.atrShouldArrive('2026-12-12', NOW, true)).toBe(false);
  });
});

test.describe('[REQ-141] On the go: across all four rooms, newest first, two per room, quiet after 30 days', () => {
  const jr = {
    b1: { st: 'reading', since: NOW - 11 * D, upd: NOW - 1 * D },
    m1: { st: 'reading', since: NOW - 3 * D, upd: NOW - 2 * D },
    b2: { st: 'reading', since: NOW - 30 * D, upd: NOW - 4 * D },
    b3: { st: 'reading', since: NOW - 9 * D, upd: NOW - 5 * D }, // a third book: over the limit
    s1: { st: 'reading', since: NOW - 40 * D, upd: NOW - 31 * D }, // untouched for 31 days
    g1: { st: 'want', since: NOW, upd: NOW }, // wanted, not started
    gone: { st: 'reading', since: NOW, upd: NOW }, // no longer in the catalogue
  };
  test('only Reading items that are in the catalogue, most recently touched first, at most two per room', () => {
    expect(A.atrOnGo(jr, get, NOW).map(r => r.id)).toEqual(['b1', 'm1', 'b2']);
  });
  test('untouched for 30 days drops off, but stays in the journey; touched within 30 days stays', () => {
    expect(A.atrOnGo(jr, get, NOW).some(r => r.id === 's1')).toBe(false);
    expect(jr.s1.st).toBe('reading');
    expect(A.atrOnGo({ s1: { st: 'reading', upd: NOW - 29 * D } }, get, NOW).map(r => r.id)).toEqual(['s1']);
  });
  test('the doors count everything on the go in their room, before the limit', () => {
    expect(A.atrRoomCounts(jr, get, NOW)).toEqual({ books: 3, music: 1, screen: 0, games: 0 });
  });
  test('cues say what you are doing and since when, in the room\'s words', () => {
    expect(A.atrCue('books', NOW - 11 * D, NOW)).toBe('Reading since 2 Dec');
    expect(A.atrCue('music', at(10, 19), NOW)).toBe('Listening since Thursday');
    expect(A.atrCue('screen', at(12, 21), NOW)).toBe('Watching since yesterday');
    expect(A.atrCue('games', at(13, 7), NOW)).toBe('Playing since today');
  });
});

test.describe('[REQ-142] Lately finished: the last 14 days', () => {
  test('finished in the last two weeks, newest first; older ones and unknown items are left out', () => {
    const jr = { s1: { st: 'done', done: '2026-12-09' }, m1: { st: 'done', done: '2026-12-07' }, b3: { st: 'done', done: '2026-11-29' }, b1: { st: 'done', done: '2026-11-28' }, gone: { st: 'done', done: '2026-12-12' }, b2: { st: 'reading' } };
    expect(A.atrLately(jr, get, NOW).map(r => r.id)).toEqual(['s1', 'm1', 'b3']);
    expect(A.atrDoneCue('screen', '2026-12-09')).toBe('Watched · 9 Dec');
    expect(A.atrDoneCue('music', '2026-12-07')).toBe('Heard · 7 Dec');
  });
});

test.describe('[REQ-143] the greeting under the skylight', () => {
  test('the greeting follows the hour, and the date line reads naturally', () => {
    expect([5, 11, 12, 17, 18, 23, 2].map(A.atrGreeting)).toEqual(['Good morning', 'Good morning', 'Good afternoon', 'Good afternoon', 'Good evening', 'Good evening', 'Good evening']);
    expect(A.atrDateLine(NOW)).toBe('Sunday 13 December · 08:40');
  });
  test('[REQ-149] your name follows the greeting when you have given one; it is tidied and kept short', () => {
    expect(A.atrGreetLine(8, 'Chris')).toBe('Good morning, Chris');
    expect(A.atrGreetLine(20, '')).toBe('Good evening');
    expect(A.atrGreetLine(20, '   ')).toBe('Good evening');
    expect(A.atrCleanName('  Chris \n  Jones <b> ')).toBe('Chris Jones b');
    expect(A.atrCleanName('x'.repeat(50))).toHaveLength(30);
    expect(A.atrCleanName(null)).toBe('');
  });
});

test.describe('[REQ-144] the Curator\'s line names only titles from the shelves', () => {
  const items = Object.values(CAT);
  test('marked titles become tappable parts, matched to the catalogue (short titles too)', () => {
    expect(A.atrParseLine('A wet morning for [[Project Hail Mary]], with [[kind of blue]] underneath.', items)).toEqual([
      { text: 'A wet morning for ' }, { text: 'Project Hail Mary', id: 'b1' }, { text: ', with ' }, { text: 'kind of blue', id: 'm1' }, { text: ' underneath.' }]);
    expect(A.atrParseLine('Back to [[Co-Intelligence]]?', items)[1]).toEqual({ text: 'Co-Intelligence', id: 'co' });
  });
  test('an invented title, a broken mark, no title at all, or an empty or over-long reply gives no line', () => {
    expect(A.atrParseLine('Try [[The Invented Book]] today.', items)).toBe(null);
    expect(A.atrParseLine('[[Dune]], then [[The Invented Book]] today.', items)).toBe(null);
    expect(A.atrParseLine('Try [[Dune]] and [[Arrival today.', items)).toBe(null);
    expect(A.atrParseLine('Have a calm Sunday.', items)).toBe(null);
    expect(A.atrParseLine('', items)).toBe(null);
    expect(A.atrParseLine('[[Dune]] ' + 'x'.repeat(300), items)).toBe(null);
  });
});

// ---------- in the browser ----------
test.describe.configure({ timeout: 120_000 });
test.use({ timezoneId: 'Europe/London' });
const DAY = new Date('2026-12-13T08:40:00Z'); // 08:40 in London
const T = DAY.getTime();
const JOURNEY = {
  coint: { st: 'reading', since: T - 11 * D, upd: T - 1 * D }, // a book (this room)
  m_ein_div: { st: 'reading', since: T - 3 * D, upd: T - 2 * D }, // an album
  g_gta6: { st: 'reading', since: T - 12 * D, upd: T - 5 * D }, // a game
  nexus: { st: 'reading', since: T - 20 * D, upd: T - 6 * D },
  alignment: { st: 'reading', since: T - 25 * D, upd: T - 7 * D }, // a third book: over the limit
  s_arr: { st: 'reading', since: T - 60 * D, upd: T - 40 * D }, // a film untouched for 40 days
  superintel: { st: 'done', done: '2026-12-09', upd: T - 4 * D },
};
async function open(page, options = {}) {
  await page.clock.setFixedTime(options.time || DAY);
  const local = Object.assign({ 'reading-room-dimension': 'books' }, options.local || {});
  const { errors } = await openApp(page, Object.assign({ atrium: true }, options, { local })); // atrium: arrive as on the day's first open
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  return errors;
}
const LINE = 'A quiet Sunday for [[Co-Intelligence]], with [[Divenire]] playing underneath.';

test('[REQ-140] [REQ-141] [REQ-142] [REQ-144] [REQ-145] the first open of the day arrives in the Atrium, and nothing changes until you choose', async ({ page }) => {
  const errors = await open(page, { local: { 'reading-room-journey-v1': JOURNEY }, db: {}, sample: [LINE] });
  const atr = page.locator('#atrium');
  await expect(atr).toBeVisible({ timeout: 10_000 });
  expect(await page.evaluate(() => [window.__placeOpen, JSON.parse(localStorage.getItem('rotunda-atrium-day'))])).toEqual(['atrium', '2026-12-13']);
  await expect(page.locator('#atrTitle')).toHaveText('Good morning');
  await expect(atr.locator('.atr-greet p').first()).toContainText('Sunday 13 December · 08:40');
  await expect(page.locator('[data-atr-back]')).toBeFocused();
  // On the go: newest first, two per room; the film untouched for 40 days and the third book are not shown
  const rows = atr.locator('.atr-og .atr-row');
  await expect(rows).toHaveCount(4);
  expect(await rows.evaluateAll(r => r.map(x => x.dataset.atrItem))).toEqual(['coint', 'm_ein_div', 'g_gta6', 'nexus']);
  await expect(rows.nth(0).locator('.atr-where')).toHaveText('Here');
  await expect(rows.nth(1).locator('.atr-where')).toHaveText('Music Room');
  await expect(rows.nth(1).locator('.atr-cue')).toHaveText('Listening since Thursday');
  await expect(atr.locator('.atr-lf [data-atr-item]')).toHaveText(/Superintelligence.*Read · 9 Dec/);
  // the doors: this room is ringed; the others count what is on the go there
  await expect(atr.locator('.atr-door.cur')).toHaveAttribute('data-atr-room', 'books');
  await expect(atr.locator('.atr-door[data-atr-room="music"] small')).toHaveText('1 on the go');
  await expect(atr.locator('.atr-door[data-atr-room="screen"] small')).toHaveText('Nothing yet');
  await expect(atr.locator('.atr-foot')).toContainText('Tomorrow you\'ll arrive here again');
  // the Curator's line, with tappable titles; kept for the day and shared through the account
  await expect(page.locator('#atrLine')).toHaveText(LINE.replace(/\[\[|\]\]/g, ''), { timeout: 10_000 });
  await expect(page.locator('#atrLine [data-atr-item]')).toHaveCount(2);
  const prompt = await page.evaluate(() => window.__samplePrompts.find(p => p.includes('Curator of the Rotunda')));
  expect(prompt).toContain('[[Co-Intelligence]]');
  expect(prompt).not.toContain('Arrival'); // untouched for 40 days: not offered
  await expect.poll(() => page.evaluate(() => window.__fakeDb.state && window.__fakeDb.state.atrium), { timeout: 5000 }).toEqual({ day: '2026-12-13', text: LINE });
  // every target is at least 44 px tall
  const small = await atr.locator('button').evaluateAll(bs => bs.filter(b => b.offsetParent && !b.classList.contains('atr-title') && b.getBoundingClientRect().height < 44).map(b => b.className));
  expect(small).toEqual([]);
  // looking changes nothing in the journey or the library
  const before = await page.evaluate(() => [localStorage.getItem('reading-room-journey-v1'), localStorage.getItem('reading-room-owned-v1'), JSON.stringify(JR)]);
  await page.keyboard.press('Tab'); await page.mouse.wheel(0, 400); await page.waitForTimeout(300);
  expect(await page.evaluate(() => [localStorage.getItem('reading-room-journey-v1'), localStorage.getItem('reading-room-owned-v1'), JSON.stringify(JR)])).toEqual(before);
  await page.keyboard.press('Escape');
  await expect(atr).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('[REQ-146] [REQ-147] the Atrium button and the More menu reopen it; items and doors lead on through the existing paths', async ({ page }) => {
  const errors = await open(page, { local: { 'reading-room-journey-v1': JOURNEY, 'rotunda-atrium-day': '2026-12-13' } });
  await page.waitForTimeout(800);
  await expect(page.locator('#atrium')).toHaveCount(0); // later the same day: straight into the last room
  const btn = page.locator('#rotKicker #atriumBtn');
  await expect(btn).toHaveText(/Atrium/i);
  expect((await btn.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.querySelector('#morePop > *').dataset.placeOpen)).toBe('atrium');
  // a registered place appears in the Places list
  await page.evaluate(() => placeRegister({ id: 'test', name: 'Test Place', icon: '✶', blurb: 'For the tests', open() {}, close() {} }));
  await btn.click();
  await expect(page.locator('#atrium')).toBeVisible();
  await expect(page.locator('#atrium .atr-foot')).toHaveCount(0); // opened by hand: no note about tomorrow
  await expect(page.locator('#atrium .atr-pl [data-place-open="test"]')).toContainText('Test Place');
  await page.evaluate(() => { window.__went = []; goRoom = r => window.__went.push(r); }); // stands in for the door walk and reload
  await page.locator('#atrium .atr-row[data-atr-item="m_ein_div"]').click(); // an album: through the Music Room's door
  await expect.poll(() => page.evaluate(() => window.__went)).toEqual(['music']);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('rotunda-open-on-arrival')).id)).toBe('m_ein_div');
  await expect(page.locator('#atrium')).toHaveCount(0);
  await page.evaluate(() => placeOpen('atrium'));
  await page.locator('#atrium .atr-door[data-atr-room="games"]').click();
  expect(await page.evaluate(() => window.__went)).toEqual(['music', 'games']);
  await page.evaluate(() => placeOpen('atrium'));
  await page.locator('#atrium .atr-row[data-atr-item="coint"]').click(); // this room: opens here, no door
  await expect(page.locator('#bk-title')).toContainText('Co-Intelligence', { timeout: 30_000 });
  expect(await page.evaluate(() => [window.__went.length, window.__placeOpen])).toEqual([2, null]);
  await page.evaluate(() => { hideReader(); placeOpen('atrium'); });
  await page.locator('#atrium [data-atr-back]').click();
  await expect(page.locator('#atrium')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('[REQ-148] quiet states: nothing on the go, Claude unavailable, and offline', async ({ page, context }) => {
  const errors = await open(page, { local: { 'rotunda-atrium-day': '2026-12-13' }, sample: [{ throw: 'unavailable' }] });
  await page.evaluate(() => placeOpen('atrium'));
  const atr = page.locator('#atrium');
  await expect(atr.locator('.atr-empty')).toContainText('Nothing on the go yet');
  await expect(atr.locator('.atr-lf')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.__samplePrompts.filter(p => p.includes('Curator of the Rotunda')).length)).toBe(1);
  await page.waitForTimeout(300);
  await expect(page.locator('#atrCur')).toBeHidden(); // Claude is down: no line, no error
  await expect(atr.locator('.atr-chip')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await context.setOffline(true);
  await page.evaluate(() => placeOpen('atrium'));
  await expect(atr.locator('.atr-chip')).toHaveText('Offline · everything on your shelves is still here');
  await expect(atr.locator('.atr-wx')).toHaveCount(0);
  await expect(page.locator('#atrCur')).toBeHidden();
  expect(await page.evaluate(() => window.__samplePrompts.filter(p => p.includes('Curator of the Rotunda')).length)).toBe(1); // not asked offline
  await context.setOffline(false);
  expect(errors).toEqual([]);
});

test('[REQ-149] the Atrium asks once what to call you, keeps it in your account, and greets you by name on every device', async ({ page }) => {
  await open(page, { local: { 'reading-room-journey-v1': JOURNEY }, db: {}, sample: [LINE] });
  const atr = page.locator('#atrium');
  await expect(atr).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#atrTitle')).toHaveText('Good morning');
  await atr.locator('[data-atr-ask]').click();
  const input = atr.locator('#atrNameIn');
  await expect(input).toBeFocused();
  await input.fill('  Chris  ');
  await atr.locator('.atr-nameform button[type=submit]').click();
  await expect(page.locator('#atrTitle')).toHaveText('Good morning, Chris');
  await expect(atr.locator('[data-atr-ask]')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => [JSON.parse(localStorage.getItem('rotunda-owner-name')), window.__fakeDb.state && window.__fakeDb.state.profile && window.__fakeDb.state.profile.name])).toEqual(['Chris', 'Chris']);
  const box = await atr.locator('.atr-name').boundingBox();
  expect(box.height).toBeGreaterThanOrEqual(44);
});

test('[REQ-149] a name saved on another device greets you here too', async ({ page }) => {
  await open(page, { local: { 'reading-room-journey-v1': JOURNEY }, db: { state: { profile: { name: 'Chris', upd: T } } }, sample: [LINE] });
  await expect(page.locator('#atrium')).toBeVisible({ timeout: 10_000 });
  await expect(page.locator('#atrTitle')).toHaveText('Good morning, Chris');
  await expect(page.locator('#atrium [data-atr-ask]')).toHaveCount(0);
});

test('[REQ-170] opening the app arrives in the Atrium once a day: not again the same day, and again after 4 am the next day', async ({ page }) => {
  const errors = await open(page, { local: { 'reading-room-journey-v1': JOURNEY } });
  await expect(page.locator('#atrium')).toBeVisible({ timeout: 10_000 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('rotunda-atrium-day')))).toBe('2026-12-13');
  await page.keyboard.press('Escape');
  await page.reload(); // a second open the same day: straight into the room
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await expect(page.locator('#rotKicker #atriumBtn')).toHaveCount(1, { timeout: 30_000 }); // the arrival check has run (it adds this button first)
  await expect(page.locator('#atrium')).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-12-14T03:30:00Z')); // 3:30 am the next morning still belongs to the 13th
  await page.reload();
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await expect(page.locator('#rotKicker #atriumBtn')).toHaveCount(1, { timeout: 30_000 }); // the arrival check has run (it adds this button first)
  await expect(page.locator('#atrium')).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-12-14T07:00:00Z')); // after 4 am: a new day, the Atrium again
  await page.reload();
  await expect(page.locator('#atrium')).toBeVisible({ timeout: 45_000 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('rotunda-atrium-day')))).toBe('2026-12-14');
  expect(errors).toEqual([]);
});

test('[REQ-171] the menu\'s Atrium entry is the way to choose a room: its doors open the right rooms, and it leads back from a room', async ({ page }) => {
  const errors = await open(page, { local: { 'reading-room-dimension': 'music', 'rotunda-atrium-day': '2026-12-13' } });
  await page.waitForTimeout(800);
  await expect(page.locator('#atrium')).toHaveCount(0);
  const entry = page.locator('#morePop #dimBtn');
  await expect(entry).toHaveText('⌂ Atrium'); // the old "Rooms" entry, now the way to the Atrium
  expect(await page.evaluate(() => [...document.querySelectorAll('#morePop [data-place-open="atrium"]')].map(b => b.id))).toEqual(['dimBtn']); // one entry, first
  await expect.poll(() => page.evaluate(() => document.querySelector('#morePop > *').id)).toBe('dimBtn');
  await page.evaluate(() => { window.__went = []; goRoom = r => window.__went.push(r); }); // stands in for the door walk and reload
  for (const room of ['books', 'screen', 'games', 'music']) {
    await page.locator('#moreBtn').click();
    await entry.click();
    await expect(page.locator('#atrium')).toBeVisible();
    await expect(page.locator('#moreBtn')).toHaveAttribute('aria-expanded', 'false'); // the menu closes behind it
    await expect(page.locator('#hall')).toHaveCount(0); // the old hall of doors is gone
    await expect(page.locator('#atrium .atr-door.cur')).toHaveAttribute('data-atr-room', 'music');
    await page.locator(`#atrium .atr-door[data-atr-room="${room}"]`).click();
    await expect(page.locator('#atrium')).toHaveCount(0);
  }
  expect(await page.evaluate(() => window.__went)).toEqual(['books', 'screen', 'games']); // the Music Room's own door just closes the Atrium
  expect(await page.evaluate(() => window.__placeOpen)).toBe(null);
  expect(errors).toEqual([]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test('[REQ-171] the way back to the Atrium stays in the phone menu after it is opened, and the plate leads back too', async ({ page }) => {
    const errors = await open(page, { local: { 'rotunda-atrium-day': '2026-12-13' } });
    await page.waitForTimeout(800);
    await page.locator('#phMenu').click();
    await expect(page.locator('#dimBtn')).toBeVisible(); // tapping Menu used to hide the ⋯ More entries on a phone
    await page.locator('#dimBtn').click();
    await expect(page.locator('#atrium')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#atrium')).toHaveCount(0);
    await page.locator('#rotKicker #atriumBtn').click();
    await expect(page.locator('#atrium')).toBeVisible();
    expect(errors).toEqual([]);
  });
  test('[REQ-172] the Menu sheet is a full-width bottom sheet: every entry inside the screen and at least 44px tall', async ({ page }) => {
    const errors = await open(page, { local: { 'rotunda-atrium-day': '2026-12-13' } });
    await page.waitForTimeout(800);
    const menu = await page.locator('#phMenu').boundingBox();
    expect(menu.x + menu.width).toBeLessThanOrEqual(390); // the Menu button itself is on screen
    await page.locator('#phMenu').click();
    const sheet = await page.locator('.tools').boundingBox();
    expect(sheet.width).toBeGreaterThan(350);
    const boxes = await page.locator('.tools button:visible').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), l: r.left, r: r.right, h: r.height, b: r.bottom }; }));
    expect(boxes.length).toBeGreaterThan(12);
    for (const b of boxes) { expect(b.l, b.t).toBeGreaterThanOrEqual(0); expect(b.r, b.t).toBeLessThanOrEqual(390); expect(b.h, b.t).toBeGreaterThanOrEqual(44); expect(b.b, b.t).toBeLessThanOrEqual(844); }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(errors).toEqual([]);
  });
});
