// Exhibitions (REQ-160 to REQ-169): the pure rules in src/js/08c-threads-rules.js, then the place itself in the browser.
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { openApp } = require('./helpers');

const src = fs.readFileSync(path.join(__dirname, '../src/js/08c-threads-rules.js'), 'utf8');
const R = vm.runInContext(src + '\n;({ threadWeek, exWeekDates, exDay, exCandidates, exPrompt, exParse, exShowClean, exStateClean })', vm.createContext({}));

// A small pretend catalogue: three of each room, one passed on.
const ENTRIES = ['b1', 'b2', 'b3', 'a1', 'a2', 'a3', 'f1', 'f2', 'f3', 'g1', 'g2', 'g3'].map(id => ({ id, dim: { b: 'books', a: 'music', f: 'screen', g: 'games' }[id[0]], t: 'Title ' + id, a: 'Maker', y: '2020' }));
const dimOf = id => (ENTRIES.find(e => e.id === id) || {}).dim || '';
const ST = { b1: 'done', a1: 'doing', f2: 'passed', g1: 'want' }, statusOf = id => ST[id] || 'none';
const MON = new Date('2026-12-14T10:00:00');
const reply = (ids, extra) => JSON.stringify(Object.assign({ title: 'Minds that learn', wall: ['One.', 'Two.'], pieces: ids.map(id => ({ id, line: 'A line for ' + id + '.' })) }, extra));

test.describe('[REQ-160] one show a week, Monday to Sunday', () => {
  test('the ISO week, its Monday and its Sunday, written out', () => {
    expect(R.threadWeek(MON)).toBe('2026-W51');
    expect(R.exWeekDates(MON)).toEqual({ from: '2026-12-14', to: '2026-12-20' });
    expect(R.exWeekDates(new Date('2026-12-20T23:30:00'))).toEqual({ from: '2026-12-14', to: '2026-12-20' }); // Sunday night: same week
    expect(R.threadWeek(new Date('2026-12-21T00:10:00'))).toBe('2026-W52'); // Monday: a new show
    expect(R.exDay('2026-12-20')).toBe('Sunday 20 December');
    expect(R.exDay('2026-12-07', true)).toBe('Monday 7 December 2026');
  });
});

test.describe('[REQ-161] the Curator chooses from a numbered list of your own shelves, never anything passed on', () => {
  test('the prompt lists catalogue ids by number, known things first, nothing passed', () => {
    const c = R.exCandidates(ENTRIES, statusOf, '2026-W51', []);
    expect(c.screen.map(e => e.id)).not.toContain('f2');
    expect(c.books[0].id).toBe('b1'); // finished things come first
    expect(c.games[0].id).toBe('g1');
    const p = R.exPrompt(c, ['Small islands']);
    expect(p).not.toContain('f2 |');
    expect(p).toMatch(/\n1\. b1 \| Title b1 \| Maker \| 2020/);
    expect(p).toContain('"Small islands"');
    expect(p).toContain('British spelling');
  });
});

test.describe('[REQ-162] the reply is checked strictly; nothing is made up', () => {
  const ids = ['b1', 'b2', 'a1', 'a2', 'f1', 'g1'];
  test('a good reply becomes the week\'s show, with ids only (titles come from the catalogue)', () => {
    const s = R.exParse(reply(ids), dimOf, statusOf, MON);
    expect(s).toMatchObject({ id: 'x2026-W51', kind: 'show', week: '2026-W51', from: '2026-12-14', to: '2026-12-20', title: 'Minds that learn', note: 'One.\n\nTwo.', items: ids, by: 'curator' });
    expect(s.labels[0]).toBe('A line for b1.');
  });
  test('unknown, passed, unlisted and repeated ids are dropped', () => {
    const s = R.exParse(reply(['nope', 'b1', 'f2', 'b1', 'b2', 'a1', 'a2', 'f1', 'g1', 'g3']), dimOf, statusOf, MON, ['b1', 'b2', 'a1', 'a2', 'f1', 'f2', 'g1']);
    expect(s.items).toEqual(ids);
  });
  test('fewer than six, fewer than three rooms, no theme or no wall text: no show at all', () => {
    expect(R.exParse(reply(['nope', 'f2', 'b1', 'b2', 'a1', 'a2', 'f1']), dimOf, statusOf, MON)).toBeNull();
    expect(R.exParse(reply(['b1', 'b2', 'b3', 'a1', 'a2', 'a3']), dimOf, statusOf, MON)).toBeNull();
    expect(R.exParse(reply(ids, { title: ' ' }), dimOf, statusOf, MON)).toBeNull();
    expect(R.exParse(reply(ids, { wall: [] }), dimOf, statusOf, MON)).toBeNull();
    expect(R.exParse('not json', dimOf, statusOf, MON)).toBeNull();
  });
  test('at most nine pieces and four paragraphs', () => {
    const s = R.exParse(reply(ENTRIES.map(e => e.id), { wall: 'a\n\nb\n\nc\n\nd\n\ne' }), dimOf, statusOf, MON);
    expect(s.items.length).toBe(9);
    expect(s.note.split('\n\n').length).toBe(4);
  });
});

test.describe('[REQ-163] kept for the week, then moved to the archive', () => {
  const show = wk => ({ id: 'x' + wk, kind: 'show', week: wk, from: '', to: '', title: 'Show ' + wk, note: 'x', items: ['b1'], labels: [] });
  test('this week\'s show stays; an earlier week\'s goes to the archive, newest first, at most twelve', () => {
    expect(R.exStateClean({ show: show('2026-W51'), past: [], upd: 3 }, '2026-W51')).toMatchObject({ week: '2026-W51', show: { week: '2026-W51' }, past: [], upd: 3 });
    const past = Array.from({ length: 14 }, (_, i) => show('2026-W' + String(36 + i).padStart(2, '0')));
    const D = R.exStateClean({ show: show('2026-W51'), past: past.concat([show('2026-W50'), null, { week: 'bad' }]) }, '2026-W52');
    expect(D.show).toBeNull();
    expect(D.past.length).toBe(12);
    expect(D.past.slice(0, 3).map(s => s.week)).toEqual(['2026-W51', '2026-W50', '2026-W49']);
    expect(R.exStateClean('nonsense', '2026-W51')).toEqual({ week: '2026-W51', show: null, past: [], upd: 0 });
  });
});

// ---------- in the browser ----------
const JOURNEY = { coint: { st: 'done', done: '2026-11-01', upd: 1 }, m_ein_div: { st: 'reading', upd: 1 }, nexus: { st: 'want', upd: 1 }, m_ein_mat: { st: 'want', upd: 1 },
  s_arr: { st: 'want', upd: 1 }, s_exm: { st: 'want', upd: 1 }, g_civ7: { st: 'want', upd: 1 } };
const NEXT = ['snake', 'anyone', 'm_ein_sp', 'm_ein_tl', 's_int', 'g_sat', 'g_civ7']; // next week's: last week's pieces are left out of the list while a room has others
NEXT.forEach(id => { JOURNEY[id] = JOURNEY[id] || { st: 'want', upd: 1 }; });
const TASTE = { like: [], dislike: [{ id: 's_dn2', t: 'Dune: Part Two', a: 'Denis Villeneuve', w: 'sf', dim: 'screen' }] };
const LOCAL = { 'reading-room-dimension': 'books', 'reading-room-holo': 'off', 'reading-room-journey-v1': JOURNEY, 'reading-room-taste-v1': TASTE };
const PIECES = ['coint', 'nexus', 'm_ein_div', 'm_ein_mat', 's_arr', 's_exm', 'g_civ7'];
const SHOW = { title: 'Minds that learn', wall: ['Every piece here is a mind meeting another kind of mind.', 'Start anywhere.'],
  pieces: [{ id: 'nope', line: 'Made up.' }, { id: 's_dn2', line: 'Passed on.' }].concat(PIECES.map(id => ({ id, line: 'Label for ' + id + '.' }))) };
const W51 = { week: '2026-W51', show: { id: 'x2026-W51', kind: 'show', week: '2026-W51', from: '2026-12-14', to: '2026-12-20', title: 'Last week\'s show', note: 'Kept.\n\nStill here.',
  items: PIECES.slice(0, 6), labels: [], by: 'curator', created: 1 }, past: [], upd: 5 };
const ready = page => expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
const journey = page => page.evaluate(() => [localStorage.getItem('reading-room-journey-v1'), localStorage.getItem('reading-room-taste-v1')]);

test.describe('Exhibitions in the app: this week\'s show', () => {
  test.describe.configure({ mode: 'serial', timeout: 120_000 });
  let page, errors, was;
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.clock.setFixedTime(MON);
    ({ errors } = await openApp(page, { db: {}, sample: [SHOW], local: Object.assign({ 'rotunda-atrium-line': { day: '2026-12-14', text: 'Good morning.' } }, LOCAL) }));
    await ready(page);
    was = await journey(page);
  });
  test.afterAll(async () => { await page.close(); });

  test('[REQ-220] it is in no menu, and asks the Curator only when you tap', async () => {
    await expect(page.locator('#morePop [data-place-open="exhibitions"]')).toHaveCount(0);
    await page.evaluate(() => placeOpen('exhibitions'));
    await expect(page.locator('#exhibitions')).toBeVisible();
    expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0);
    await page.locator('[data-ex="retry"]').click();
  });

  test('[REQ-165] the show: theme, "Until Sunday", wall text by the Curator, pieces with titles from the catalogue', async () => {
    await expect(page.locator('#exhibitions .ex-title')).toHaveText('Minds that learn');
    await expect(page.locator('#exhibitions .ex-plate')).toHaveText('Until Sunday 20 December');
    await expect(page.locator('#exhibitions .ex-text p')).toHaveCount(2);
    await expect(page.locator('#exhibitions .ex-sig')).toHaveText('Wall text by the Curator');
    const pieces = page.locator('#exhibitions .ex-piece');
    await expect(pieces).toHaveCount(7); // the unknown and the passed-on were dropped
    await expect(pieces.nth(1).locator('.ex-pt')).toHaveText('Nexus: A Brief History of Information Networks from the Stone Age to AI');
    await expect(pieces.nth(1).locator('.ex-wt')).toHaveText('Label for nexus.');
    await expect(pieces.nth(0).locator('.ex-num')).toHaveText('I');
    await expect(pieces.nth(0)).toContainText('Read');
    await expect(page.locator('#exhibitions')).not.toContainText('Dune');
    const prompt = await page.evaluate(() => window.__samplePrompts);
    expect(prompt.length).toBe(1);
    expect(prompt[0]).not.toContain('s_dn2');
    expect(prompt[0]).toMatch(/\d+\. coint \| Co-Intelligence/);
    const box = await pieces.nth(0).locator('.ex-op').boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
  });

  test('[REQ-163] kept for the week: reopening and reloading ask the Curator nothing new', async () => {
    await expect.poll(() => page.evaluate(() => (window.__fakeDb.state && window.__fakeDb.state.exhibitions || {}).week)).toBe('2026-W51');
    expect(await page.evaluate(() => window.__fakeDb.state.exhibitions.show.items)).toEqual(PIECES);
    await page.keyboard.press('Escape');
    await expect(page.locator('#exhibitions')).toHaveCount(0);
    await page.evaluate(() => placeOpen('exhibitions'));
    await expect(page.locator('#exhibitions .ex-piece')).toHaveCount(7);
    expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(1);
    await page.reload();
    await ready(page);
    await page.evaluate(() => placeOpen('exhibitions'));
    await expect(page.locator('#exhibitions .ex-title')).toHaveText('Minds that learn');
    expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0);
    await page.locator('[data-ex="archive"]').click();
    await expect(page.locator('#exhibitions .th-lede')).toContainText('Minds that learn is the first exhibition');
    await page.keyboard.press('Escape');
    await expect(page.locator('#exhibitions .ex-title')).toHaveText('Minds that learn');
  });

  test('[REQ-166] a piece opens in its room; visiting changed nothing in the journey or the shelves', async () => {
    await page.locator('#exhibitions [data-ex-item="coint"]').click();
    await expect(page.locator('#exhibitions')).toHaveCount(0);
    expect(await page.evaluate(() => readingBook && readingBook.id)).toBe('coint');
    expect(await journey(page)).toEqual(was);
    expect(errors).toEqual([]);
  });
});

test('[REQ-163] [REQ-167] a new week hangs a new show; last week\'s goes to Earlier shows and reopens read-only; the rail walks sideways on desktop', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-21T10:00:00'));
  const SHOW2 = { title: 'Winter light', wall: ['Low sun.'], pieces: [{ id: 'coint', line: 'Shown last week: not offered.' }].concat(NEXT.map(id => ({ id, line: 'x' }))) };
  const { errors } = await openApp(page, { db: {}, sample: [SHOW2], local: Object.assign({ 'rotunda-exhibitions-v1': W51 }, LOCAL) });
  await ready(page);
  await page.evaluate(() => placeOpen('exhibitions'));
  await page.locator('[data-ex="retry"]').click(); // "Ask for this week's show": nothing is asked until then (REQ-220)
  await expect(page.locator('#exhibitions .ex-title')).toHaveText('Winter light');
  await expect(page.locator('#exhibitions .ex-plate')).toHaveText('Until Sunday 27 December');
  await expect(page.locator('#exhibitions .ex-piece')).toHaveCount(7);
  await expect(page.locator('#exhibitions [data-ex-item="coint"]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__samplePrompts[0])).not.toMatch(/\. coint \|/);
  // desktop: the pieces run along a rail; the arrow keys and ‹ › walk it
  const rail = page.locator('#exhibitions .ex-rail');
  expect(await rail.evaluate(r => r.scrollWidth > r.clientWidth)).toBe(true);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => rail.evaluate(r => r.scrollLeft)).toBeGreaterThan(100);
  await page.locator('[data-ex="prev"]').click();
  await expect.poll(() => rail.evaluate(r => r.scrollLeft)).toBe(0);
  await page.locator('[data-ex="archive"]').click();
  await expect(page.locator('#exhibitions .ex-wk')).toHaveText(['Week of Monday 14 December 2026']);
  await expect(page.locator('#exhibitions .ex-arow')).toContainText('6 pieces · closed Sunday 20 December');
  await page.locator('[data-ex-past="2026-W51"]').click();
  await expect(page.locator('#exhibitions .ex-title')).toHaveText('Last week\'s show');
  await expect(page.locator('#exhibitions .ex-plate')).toHaveText('Closed Sunday 20 December');
  await expect(page.locator('#exhibitions .ex-piece')).toHaveCount(6);
  await expect(page.locator('#exhibitions [data-ex="archive"]')).toContainText('Earlier shows'); // back goes to the archive
  await page.keyboard.press('Escape');
  await expect(page.locator('#exhibitions .ex-arow')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('#exhibitions .ex-title')).toHaveText('Winter light');
  await page.keyboard.press('Escape');
  await expect(page.locator('#exhibitions')).toHaveCount(0);
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(1);
  await expect.poll(() => page.evaluate(() => { const d = (window.__fakeDb.state || {}).exhibitions; return d ? [d.show.title, d.past.map(s => s.title)] : null; }))
    .toEqual(['Winter light', ['Last week\'s show']]);
  expect(errors).toEqual([]);
});

test('[REQ-168] the Curator unavailable: an empty wall says and Try again after a failed request; nothing is made up', async ({ page }) => {
  await page.clock.setFixedTime(MON);
  const FIVE = Object.assign({}, SHOW, { pieces: SHOW.pieces.slice(0, 7) }); // only five usable: refused
  const { errors } = await openApp(page, { db: {}, sample: [{ throw: 'overloaded' }, FIVE, SHOW], local: LOCAL });
  await ready(page);
  await page.evaluate(() => placeOpen('exhibitions'));
  await expect(page.locator('#exhibitions .ex-title')).toHaveText('No show on the wall yet');
  await expect(page.locator('#exhibitions')).toContainText('A new exhibition can be hung each week');
  await expect(page.locator('#exhibitions .ex-piece')).toHaveCount(0);
  await expect(page.locator('[data-ex="retry"]')).toHaveText("Ask for this week's show");
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0);
  await page.locator('[data-ex="retry"]').click(); // the first ask fails
  await expect(page.locator('[data-ex="retry"]')).toHaveText('Try again');
  await page.locator('[data-ex="retry"]').click();
  await expect.poll(() => page.evaluate(() => window.__samplePrompts.length)).toBe(2);
  await expect(page.locator('#exhibitions .ex-title')).toHaveText('No show on the wall yet');
  await expect(page.locator('#exhibitions .ex-piece')).toHaveCount(0);
  await page.locator('[data-ex="retry"]').click();
  await expect(page.locator('#exhibitions .ex-title')).toHaveText('Minds that learn');
  expect(errors).toEqual([]);
});

test('[REQ-168] when this week\'s show cannot be hung, last week\'s stays up with the resting line', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00'));
  const { errors } = await openApp(page, { db: {}, sample: ['not json at all'], local: Object.assign({ 'rotunda-exhibitions-v1': W51 }, LOCAL) });
  await ready(page);
  await page.evaluate(() => placeOpen('exhibitions'));
  await page.locator('[data-ex="retry"]').click(); // asked by hand (REQ-220), and it fails
  await expect(page.locator('#exhibitions .ex-held')).toContainText('The Curator is resting just now');
  await expect(page.locator('#exhibitions .ex-held')).toContainText('Last week\'s show stays up until it is.');
  await expect(page.locator('#exhibitions .ex-title')).toHaveText('Last week\'s show');
  await expect(page.locator('#exhibitions .ex-plate')).toHaveText('Staying a little longer');
  await expect(page.locator('#exhibitions .ex-piece')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('[REQ-169] reduced motion: the rail moves without animation, and nothing flickers', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date('2026-12-15T10:00:00'));
  await openApp(page, { local: Object.assign({ 'rotunda-exhibitions-v1': W51 }, LOCAL) });
  await ready(page);
  await page.evaluate(() => placeOpen('exhibitions'));
  await expect(page.locator('#exhibitions .ex-title')).toHaveText('Last week\'s show'); // this week's, from storage, with no Curator at all
  const rail = page.locator('#exhibitions .ex-rail');
  expect(await rail.evaluate(r => getComputedStyle(r).scrollBehavior)).toBe('auto');
  expect(await page.locator('#exhibitions .ex-lamp').first().evaluate(l => getComputedStyle(l).animationName)).toBe('none');
  await page.keyboard.press('ArrowRight');
  expect(await rail.evaluate(r => r.scrollLeft)).toBeGreaterThan(100); // at once
});
