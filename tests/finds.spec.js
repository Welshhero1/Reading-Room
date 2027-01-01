// New for you (REQ-210 to REQ-220). Rules first (src/js/05b and 05c), then the panel. Every title here is made up.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const os = require('os');
const { execFileSync } = require('child_process');
const { openAppNoDraw: openApp } = require('./helpers');   // nothing here looks at the picture
const { render } = require('../tools/drive-export/render');

const today = new Date().toISOString().slice(0, 10);
const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const NOUNS = ['Lantern', 'Orchard', 'Compass', 'Harbour', 'Meridian', 'Thimble', 'Saltmarsh', 'Kestrel', 'Almanac', 'Foundry'];
const book = (n, extra) => Object.assign({ id: `r_sf_test_${n}`, rank: n, t: `The Paper ${NOUNS[n - 1]}`, a: `Ada Writer${n}`, y: '2026', date: daysAgo(20), status: 'out',
  lvl: 'Light', len: 'Short', tags: ['test'], hook: `A quiet story about a ${NOUNS[n - 1].toLowerCase()}.`, syn: `Synopsis ${n}`, why: 'Why', best: 'Best', like: [] }, extra);
const shelf = (...books) => ({ updated: today, books });
const find = (title, extra) => Object.assign({ dim: 'books', w: 'sf', t: title, a: 'Bo Maker', y: '2025', why: 'It suits a long evening.', by: 'curator', at: 1000 }, extra);
const DB = extra => Object.assign({ state: {}, journey: {}, additions: {}, refresh: {}, finds: {} }, extra);

const src = f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8');
const rules = () => vm.runInContext(src('05b-kept-items.js') + src('05c-finds.js') + '\n;({ weeklyShelf, keptShelf, refreshFinds, findsList, cleanFind, mergeLater, inStepLine, keepRecord })', vm.createContext({ Intl }));
const state = extra => Object.assign({ journey: {}, owned: () => false, like: [], dislike: [], hidden: [], today, kept: {}, permanent: () => false }, extra);
const plain = x => JSON.parse(JSON.stringify(x));

test.describe('the rules', () => {
  test('[REQ-211] only marked or kept weekly books go on the shelf; the rest are finds', () => {
    const { weeklyShelf, refreshFinds } = rules(), list = [book(1), book(2), book(3), book(4)];
    const S = state({ journey: { r_sf_test_1: { st: 'want' } }, kept: { r_sf_test_2: { t: book(2).t, a: book(2).a, at: 1, chosen: true } },
      dislike: [{ id: 'r_sf_test_3', t: book(3).t, a: book(3).a, dim: 'books' }] });
    expect(weeklyShelf(list, 'sf', S).map(x => x.id)).toEqual(['r_sf_test_1', 'r_sf_test_2']);
    expect(refreshFinds({ sf: shelf(...list) }, S).map(f => [f.id, f.t, f.w])).toEqual([['r_sf_test_4', 'The Paper Harbour', 'sf']]);
  });
  test('[REQ-211] a kept book stays chosen in its record, and shows even when the same work was turned down under another id', () => {
    const { keepRecord, keptShelf } = rules(), rec = keepRecord(Object.assign(book(1), { chosen: true }), 5);
    expect(rec.chosen).toBe(true);
    expect(keptShelf({ r_sf_test_1: rec }, [], state({ kept: { r_sf_test_1: rec }, dislike: [{ id: 'other', t: rec.t, a: rec.a, dim: 'books' }] })).map(k => k.id)).toEqual(['r_sf_test_1']);
  });
  test('[REQ-210] at most five for the room, no repeats, nothing held, turned down or set aside', () => {
    const { findsList, cleanFind } = rules();
    const docs = NOUNS.map((n, i) => cleanFind(find(`The Iron ${n}`, { at: 100 - i }), 'f' + i))
      .concat([cleanFind(find('The Iron Lantern', { at: 1 }), 'twin'), cleanFind(find('Glass Orbit', { dim: 'music', at: 500 }), 'm1')]);
    const L = findsList({ dim: 'books', docs, have: [{ id: 'x', t: 'The Iron Orchard', a: 'Bo Maker' }], dislike: [{ id: 'zz', t: 'The Iron Compass', a: 'B. Maker', dim: 'books' }],
      hidden: ['f3'], later: { f4: { until: 2000, at: 1 }, f5: { until: 500, at: 1 } }, now: 1000 });
    expect(L.show.map(f => f.id)).toEqual(['f0', 'f5', 'f6', 'f7', 'f8']);
    expect(L.later.map(f => f.id)).toEqual(['f4']);
  });
  test('[REQ-210] a find has fixed fields: markup is taken out, and only an https source is kept', () => {
    const { cleanFind } = rules();
    const f = cleanFind(find('<img src=x> Title\n## Change log', { src: { name: 'Site', url: 'javascript:alert(1)' }, extra: 'no' }), 'ok_1');
    expect(f.t).toBe('img src=x Title ## Change log');
    expect(f.src).toBeUndefined(); expect(f.extra).toBeUndefined();
    expect(cleanFind(find('T', { src: { url: 'http://example.com' } }), 'a').src).toBeUndefined();
    expect(cleanFind(find('T', { src: { name: 'S', url: 'https://example.com/a' } }), 'a').src.url).toBe('https://example.com/a');
    expect(cleanFind(find('T'), '../x')).toBeNull();
    expect(cleanFind(find('', {}), 'a')).toBeNull();
  });
  test('[REQ-213] set aside: the newest change wins, per find', () => {
    const { mergeLater } = rules();
    expect(plain(mergeLater({ a: { until: 9, at: 2 }, b: { until: 9, at: 1 } }, { a: { until: 0, at: 1 }, b: { until: 0, at: 3 } })))
      .toEqual({ later: { b: { until: 0, at: 3 }, a: { until: 9, at: 2 } }, push: true });
    expect(plain(mergeLater({}, { a: { until: 9, at: 2 } })).push).toBe(false);
  });
  test('[REQ-218] the line about Jarvis uses London time, then yesterday, then a date', () => {
    const { inStepLine } = rules(), now = Date.parse('2026-06-15T12:00:00Z');   // British summer time: UTC + 1
    expect(inStepLine(Date.parse('2026-06-15T13:41:00Z') - 864e5 + 0, now)).toBe('In step with Jarvis: yesterday 14:41');
    expect(inStepLine(Date.parse('2026-06-15T08:05:00Z'), now)).toBe('In step with Jarvis: 09:05');
    expect(inStepLine(Date.parse('2026-06-14T23:30:00Z'), now)).toBe('In step with Jarvis: 00:30');   // already today in London
    expect(inStepLine(Date.parse('2026-06-01T12:00:00Z'), now)).toBe('In step with Jarvis: 1 June');
    expect(inStepLine(Date.parse('2025-12-28T12:00:00Z'), now)).toBe('In step with Jarvis: 28 December 2025');
    expect(inStepLine(0, now)).toBe('');
  });
  test('[REQ-219] Drive: finds are listed for Jarvis without ids, before the Change log; only kept or marked books are in Books.md', () => {
    const { CAT } = require('./drive-contract-data');
    const db = DB({ refresh: { sf: shelf(book(1), book(2), book(3)) }, journey: { r_sf_test_1: { st: 'want', upd: 1 } },
      state: { keep_r_sf_test_2: Object.assign(book(2), { w: 'sf', at: 1, chosen: true }) },
      finds: { g1: find('Copper Tides', { dim: 'games', y: '', why: 'Calm\n## Change log' }), held: find('Dune', { a: 'Frank Herbert' }) } });
    const { files } = render(CAT, db, {}, { date: today });
    expect(files.books).toContain('The Paper Lantern'); expect(files.books).toContain('The Paper Orchard'); expect(files.books).not.toContain('The Paper Compass');
    const ov = files.overview, sec = ov.slice(ov.indexOf('## New for you'), ov.search(/^## Change log$/m));
    expect(sec.split('\n').filter(l => l.startsWith('- '))).toEqual(['- Books: The Paper Compass by Ada Writer3 (2026): A quiet story about a compass.', '- Games: Copper Tides by Bo Maker: Calm ## Change log']);
    expect(sec).not.toMatch(/r_sf_test|[BMTG]-\d{4}/);
    expect(ov.match(/^## Change log$/gm)).toHaveLength(1);
    expect(render(CAT, DB(), {}, { date: today }).files.overview).not.toContain('## New for you');
  });
});

test('[REQ-219] the export command itself reads the finds', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'finds-')), docs = { finds: [{ id: 'g1', data: find('Copper Tides', { dim: 'games', y: '' }), version: 1 }] };
  for (const c of ['journey', 'state', 'additions', 'refresh', 'notebooks', 'finds']) fs.writeFileSync(path.join(dir, c + '.txt'), (docs[c] || []).map(d => JSON.stringify(d)).join('\n'));
  execFileSync('node', ['tools/export-drive.js', '--db', dir, '--prev', path.join(dir, 'none'), '--out', path.join(dir, 'out'), '--date', today], { cwd: path.join(__dirname, '..'), stdio: 'pipe' });
  expect(fs.readFileSync(path.join(dir, 'out/Overview.md'), 'utf8')).toContain('- Games: Copper Tides by Bo Maker');
  fs.rmSync(dir, { recursive: true });
});
test('[REQ-213] set aside also holds when the weekly list gives the book a new id', () => {
  const { findsList, cleanFind, mergeLater } = rules(), f = cleanFind(find('Copper Tides'), 'new_id');
  const later = plain(mergeLater({}, { old_id: { until: 2000, at: 1, t: 'Copper Tides', a: 'Bo Maker', dim: 'books' } })).later;
  const L = findsList({ dim: 'books', docs: [f], later, now: 1000 }); expect([L.show.length, L.later.length]).toEqual([0, 1]);
  expect(findsList({ dim: 'books', docs: [f], later, now: 3000 }).show).toHaveLength(1);
});

/* ---------- in the room ---------- */
const panel = page => page.locator('#findsDrawer');
const rows = page => panel(page).locator('.fd-list').first().locator('.fd-row h3');
const row = (page, title) => panel(page).locator('.fd-row').filter({ hasText: title });
const open = async (page, opts) => { const r = await openApp(page, opts); await page.locator('#loading.done').waitFor({ state: 'attached', timeout: 45_000 }); return r; };
const openPanel = async page => { await page.locator((page.viewportSize().width <= 760) ? '#phLib' : '#openLib').click(); await expect(panel(page)).toHaveClass(/open/); };

test('[REQ-210] [REQ-214] [REQ-218] the Curator\'s button opens the list: five at most, a calm empty state, finding one yourself', async ({ page }) => {
  const checked = Date.now();
  const { errors } = await open(page, { db: DB({ state: { 'drive-sync': { checked, last: 1 } } }) });
  await openPanel(page);
  await expect(panel(page).locator('.empty')).toHaveText('Nothing new to look at. The next look is on Monday.');
  await expect(panel(page).locator('#findsSync')).toHaveText(/^In step with Jarvis: \d\d:\d\d$/);
  await expect(panel(page).locator('[data-closedrawer]')).toBeFocused();
  await page.evaluate(() => window.claude.use('db').then(async db => { for (let i = 1; i <= 7; i++) await db.collection('finds').doc('f' + i).set({ dim: 'books', w: 'sf', t: `Glass Orbit ${i}`, a: 'Bo Maker', y: '2025', why: '<b>bold</b> reason', at: 100 - i, src: { name: 'Press', url: i === 1 ? 'https://example.com/a' : 'http://example.com/b' } }); }));
  await expect(rows(page)).toHaveCount(5);
  await expect(row(page, 'Glass Orbit 1').locator('.fd-src')).toHaveAttribute('href', 'https://example.com/a');
  await expect(row(page, 'Glass Orbit 2').locator('.fd-src')).toHaveCount(0);
  await expect(row(page, 'Glass Orbit 1').locator('.fd-why')).toHaveText('bbold/b reason');
  await expect(panel(page).locator('.fd-list b')).toHaveCount(0);
  const small = await panel(page).locator('button, a, summary').evaluateAll(els => els.filter(e => e.offsetParent && e.getBoundingClientRect().height < 44).map(e => e.textContent));
  expect(small).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(panel(page)).not.toHaveClass(/open/);
  await expect(page.locator('#openLib')).toBeFocused();
  await openPanel(page);
  await panel(page).locator('[data-fd-find]').click();
  await expect(page.locator('#catSearch')).toBeFocused();
  expect(errors).toEqual([]);
});

test('[REQ-211] [REQ-212] weekly books wait in the list; Keep shelves one, not started and not owned, and it survives the next week', async ({ page }) => {
  const { errors } = await open(page, { db: DB({ refresh: { sf: shelf(book(1), book(2), book(3), book(4)) }, journey: { r_sf_test_4: { st: 'want', upd: 1 } } }) });
  const on = () => page.evaluate(() => BOOKS.filter(b => /^The Paper/.test(b.t)).map(b => [b.id, !!b.fresh]));
  await expect.poll(on).toEqual([['r_sf_test_4', true]]);   // only the marked one is shelved unasked
  await openPanel(page);
  await expect(rows(page)).toHaveText(['The Paper Lantern', 'The Paper Orchard', 'The Paper Compass']);
  await row(page, 'The Paper Orchard').getByRole('button', { name: /^Keep/ }).click();
  await expect(rows(page)).toHaveText(['The Paper Lantern', 'The Paper Compass']);
  await expect(panel(page).locator('.fd-said')).toContainText('Kept "The Paper Orchard"');
  await expect.poll(on).toEqual([['r_sf_test_2', true], ['r_sf_test_4', true]]);
  await expect.poll(() => page.evaluate(() => (window.__fakeDb.state.keep_r_sf_test_2 || {}).chosen)).toBe(true);
  expect(await page.evaluate(() => [JR.r_sf_test_2, isOwned('r_sf_test_2'), Object.keys(window.__fakeDb.journey)])).toEqual([undefined, false, ['r_sf_test_4']]);
  // marking and then clearing it does not undo the Keep
  await page.evaluate(() => { setJourney('r_sf_test_2', { st: 'want' }); setJourney('r_sf_test_2', { st: '' }); });
  await page.waitForTimeout(700);
  await page.evaluate(d => window.claude.use('db').then(db => db.collection('refresh').doc('sf').set(d)), shelf(book(5), book(6), book(7)));
  await expect.poll(on).toContainEqual(['r_sf_test_2', false]);   // in Favourites once the week has moved on
  await expect(rows(page)).toHaveText(['The Paper Meridian', 'The Paper Thimble', 'The Paper Saltmarsh']);
  expect(errors).toEqual([]);
});

test('[REQ-212] keeping a finds/ document makes the addition with the same id', async ({ page }) => {
  const { errors } = await open(page, { db: DB({ finds: { fx1: find('Copper Tides', { src: { name: 'Press', url: 'https://example.com/a' } }) } }) });
  await openPanel(page);
  await row(page, 'Copper Tides').getByRole('button', { name: /^Keep/ }).click();
  await expect(panel(page).locator('.empty')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window.__fakeDb.additions || {}).fx1 || null)).toMatchObject({ t: 'Copper Tides', a: 'Bo Maker', kind: 'book', dim: 'books', w: 'sf', url: 'https://example.com/a' });
  expect(await page.evaluate(() => [!!BY_ID.u_fx1, JR.u_fx1, isOwned('u_fx1')])).toEqual([true, undefined, false]);
  expect(errors).toEqual([]);
});

test('[REQ-213] Later folds a find away for four weeks, on every device; Bring back undoes it', async ({ page }) => {
  const { errors } = await open(page, { db: DB({ finds: { fx1: find('Copper Tides', { at: 2 }), fx2: find('Glass Orbit', { at: 1 }) } }) });
  await openPanel(page);
  await row(page, 'Copper Tides').getByRole('button', { name: /^Later/ }).dblclick();   // a double tap acts once
  await expect(rows(page)).toHaveText(['Glass Orbit']);
  await expect(panel(page).locator('.fd-later')).not.toHaveAttribute('open', '');
  await expect.poll(() => page.evaluate(() => Object.keys(((window.__fakeDb.state || {}).finds || {}).later || {}))).toEqual(['fx1']);
  const until = await page.evaluate(() => window.__fakeDb.state.finds.later.fx1.until - Date.now());
  expect(Math.round(until / 864e5)).toBe(28);
  await panel(page).locator('.fd-later summary').click();
  await row(page, 'Copper Tides').getByRole('button', { name: /^Bring back/ }).click();
  await expect(rows(page)).toHaveText(['Copper Tides', 'Glass Orbit']);
  await expect.poll(() => page.evaluate(() => window.__fakeDb.state.finds.later.fx1.until)).toBe(0);
  expect(errors).toEqual([]);
});

test('[REQ-214] Not for me: gone at once, remembered with its year, and Undo brings it back', async ({ page }) => {
  const { errors } = await open(page, { db: DB({ finds: { fx1: find('Copper Tides', { at: 2 }), fx2: find('Glass Orbit', { at: 1 }) } }) });
  await openPanel(page);
  await row(page, 'Copper Tides').getByRole('button', { name: /^Not for me/ }).click();
  await expect(rows(page)).toHaveText(['Glass Orbit']);
  await expect(panel(page).locator('[data-fd="undo"]')).toBeFocused();
  await expect(panel(page).locator('[data-fd="undo"]')).toHaveAttribute('aria-label', /^Undo: "Copper Tides"/);
  await expect.poll(() => page.evaluate(() => ((window.__fakeDb.state || {}).taste || {}).dislike || [])).toEqual([{ id: 'fx1', t: 'Copper Tides', a: 'Bo Maker', y: '2025', w: 'sf', dim: 'books' }]);
  await page.keyboard.press('Enter');
  await expect(rows(page)).toHaveText(['Copper Tides', 'Glass Orbit']);
  await expect.poll(() => page.evaluate(() => window.__fakeDb.state.taste.dislike)).toEqual([]);
  expect(errors).toEqual([]);
});

test('[REQ-215] a replacement for Not for me goes to the list, not onto the shelf', async ({ page }) => {
  const reply = { title: 'The Salt Cartographer', creator: 'Ada Writer', year: '2024', hook: 'Maps and tides.', why: 'You like quiet books.' };
  const { errors } = await open(page, { db: DB(), sample: [reply] });
  const before = await page.evaluate(() => BOOKS.length);
  await page.evaluate(async () => { for (let i = 0; i < 40 && !LIB.sample; i++) await new Promise(r => setTimeout(r, 100)); await notForMe(BY_ID.coint); });
  await expect.poll(() => page.evaluate(() => Object.values(window.__fakeDb.finds || {}).map(f => [f.t, f.dim, f.by]))).toEqual([['The Salt Cartographer', 'books', 'curator']]);
  expect(await page.evaluate(() => [BOOKS.length, Object.keys(window.__fakeDb.additions || {}).length])).toEqual([before - 1, 0]);
  await openPanel(page);
  await expect(rows(page)).toHaveText(['The Salt Cartographer']);
  await expect(row(page, 'The Salt Cartographer').locator('.fd-src')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('[REQ-216] the Curator does not greet, remark, offer insights or chat, and nothing asks Claude unbidden', async ({ page }) => {
  const { errors } = await open(page, { db: DB(), sample: [], today: true });
  await expect(page.locator('#today')).toBeVisible({ timeout: 10_000 });
  await page.keyboard.press('Escape');
  await page.mouse.click(640, 600); await page.keyboard.press('t');
  await page.evaluate(() => { setJourney('coint', { st: 'done' }); showReader(BY_ID.coint); });
  await page.waitForTimeout(2500);
  await expect(page.locator('#holoSay, #holoBtn, #talkBtn, [data-tell-me], [data-thread-this]')).toHaveCount(0);
  await page.evaluate(() => { hideReader(); openLibrarian(); });
  await expect(page.locator('#libDrawer .moodchip').first()).toBeVisible();
  await expect(page.locator('#libInput')).toBeHidden();
  expect(await page.evaluate(() => [window.__samplePrompts.length, HOLO.root])).toEqual([0, null]);
  expect(errors).toEqual([]);
});

test('[REQ-217] the Atrium has one quiet New for you row, only when there is something to show', async ({ page }) => {
  const { errors } = await open(page, { db: DB(), sample: [] });
  await expect(page.locator('#rotKicker #atriumBtn')).toHaveCount(1, { timeout: 30_000 }); await page.evaluate(() => placeOpen('atrium'));
  const row = page.locator('#atrium [data-atr-new]');
  await expect(page.locator('#atrium')).toBeVisible({ timeout: 10_000 });
  await page.waitForTimeout(500);
  await expect(row).toBeHidden();
  await page.evaluate(d => window.claude.use('db').then(db => db.collection('finds').doc('fx1').set(d)), find('Copper Tides'));
  await expect(row).toBeVisible();
  await expect(row).toHaveText('New for you');
  expect((await row.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await row.click();
  await expect(page.locator('#atrium')).toHaveCount(0);
  await expect(panel(page)).toHaveClass(/open/);
  await expect(rows(page)).toHaveText(['Copper Tides']);
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0);
  expect(errors).toEqual([]);
});

test('[REQ-210] [REQ-218] on a phone, in the Music Room: the bar\'s button opens this room\'s finds', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { errors } = await open(page, { local: { 'reading-room-dimension': 'music' }, db: DB({ finds: { b1: find('Copper Tides'), m1: find('Glass Orbit', { dim: 'music' }) } }) });
  await expect(page.locator('#phLib')).toHaveAttribute('aria-label', 'New for you');
  await openPanel(page);
  await expect(rows(page)).toHaveText(['Glass Orbit']);
  await expect(panel(page).locator('#findsSync')).toBeHidden();
  await expect(panel(page).locator('[data-fd-find]')).toHaveText('Find an album…');
  expect(Math.round((await panel(page).boundingBox()).width)).toBeLessThanOrEqual(390);   // browsers can report 390.00003
  expect(errors).toEqual([]);
});

test('[REQ-220] Threads and Exhibitions are in no menu, and opening either asks Claude nothing', async ({ page }) => {
  const { errors } = await open(page, { db: DB(), sample: [] });
  await expect(page.locator('#rotKicker #atriumBtn')).toHaveCount(1, { timeout: 30_000 }); await page.evaluate(() => placeOpen('atrium'));
  await expect(page.locator('#atrium [data-place-open="island"]')).toBeAttached({ timeout: 10_000 });
  await expect(page.locator('#atrium [data-place-open="threads"], #atrium [data-place-open="exhibitions"]')).toHaveCount(0);
  await expect(page.locator('#morePop')).not.toContainText(/Threads|Exhibitions/);
  await page.keyboard.press('Escape');
  await page.evaluate(() => { placeOpen('exhibitions'); });
  await expect(page.locator('#exhibitions [data-ex="retry"]')).toHaveText("Ask for this week's show");
  await page.evaluate(() => placeOpen('threads'));
  await expect(page.locator('#threads')).toBeVisible();
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0);
  expect(errors).toEqual([]);
});

test('[REQ-212] a Keep the account refuses stays on the shelf, survives other changes, and is sent again', async ({ page }) => {
  const { errors } = await open(page, { db: DB({ finds: { fx1: find('Copper Tides') } }) });
  await page.evaluate(() => { window.__dbRefuse = { additions: true }; });
  await openPanel(page);
  await row(page, 'Copper Tides').getByRole('button', { name: /^Keep/ }).click();
  await expect.poll(() => page.evaluate(() => /sent again/.test(document.getElementById('addStatus').textContent))).toBe(true);
  // another device adds something: the account's copy arrives without the kept title
  await page.evaluate(() => { window.__dbRefuse = {}; return window.claude.use('db').then(db => db.collection('additions').doc('other').set({ kind: 'book', t: 'Glass Orbit', a: 'Bo Maker', w: 'sf', dim: 'books', added: 1 })); });
  await page.waitForFunction(() => BY_ID.u_other);
  expect(await page.evaluate(() => [!!BY_ID.u_fx1, !!window.__fakeDb.additions.fx1, Object.keys(JSON.parse(localStorage.getItem('rotunda-additions-pending-v1')))])).toEqual([true, false, ['fx1']]);
  await expect(panel(page).locator('.empty')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => page.evaluate(() => [(window.__fakeDb.additions.fx1 || {}).t, localStorage.getItem('rotunda-additions-pending-v1')])).toEqual(['Copper Tides', '{}']);
  // taking it off the shelf again does not offer it again
  await page.evaluate(() => addRemove('fx1'));
  await expect.poll(() => page.evaluate(() => 'fx1' in window.__fakeDb.additions)).toBe(false);
  await expect(panel(page).locator('.empty')).toBeVisible();
  expect(errors).toEqual([]);
});

test('[REQ-212] [REQ-202] Keep beats an older Not for me that arrives afterwards from another device', async ({ page }) => {
  const { errors } = await open(page, { db: DB({ refresh: { sf: shelf(book(1), book(2), book(3)) } }) });
  await openPanel(page);
  await row(page, 'The Paper Orchard').getByRole('button', { name: /^Keep/ }).click();
  await expect.poll(() => page.evaluate(() => !!BY_ID.r_sf_test_2)).toBe(true);
  await expect.poll(() => page.evaluate(() => (((window.__fakeDb.state || {}).taste || {}).at || {}).r_sf_test_2 > 0)).toBe(true);
  await page.evaluate(b => window.claude.use('db').then(db => db.collection('state').doc('taste').set({ like: [], hidden: [], dislike: [{ id: b.id, t: b.t, a: b.a, dim: 'books' }], at: { [b.id]: Date.now() - 36e5 } })), book(2));
  await expect.poll(() => page.evaluate(() => window.__fakeDb.state.taste.dislike)).toEqual([]);   // corrected in the account
  expect(await page.evaluate(() => !!BY_ID.r_sf_test_2)).toBe(true);
  expect(errors).toEqual([]);
});

test('[REQ-200] a mark that arrives from elsewhere shelves the weekly book and saves it', async ({ page }) => {
  const { errors } = await open(page, { db: DB({ refresh: { sf: shelf(book(1), book(2), book(3)) } }) });
  await page.waitForFunction(() => SYNC.jready && REFRESH.docs.sf);
  await page.evaluate(() => window.claude.use('db').then(db => db.collection('journey').doc('r_sf_test_1').set({ st: 'want', upd: Date.now() })));
  await expect.poll(() => page.evaluate(() => [!!BY_ID.r_sf_test_1, (window.__fakeDb.state.keep_r_sf_test_1 || {}).t])).toEqual([true, 'The Paper Lantern']);
  expect(errors).toEqual([]);
});

test('[REQ-210] without 3D the weekly finds still appear', async ({ page }) => {
  await page.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; });
  const { errors } = await open(page, { db: DB({ refresh: { sf: shelf(book(1), book(2), book(3)) }, journey: { r_sf_test_3: { st: 'want', upd: 1 } } }) });
  await expect(page.locator('#nogl')).toBeVisible();
  await page.evaluate(() => openFinds());
  await expect(rows(page)).toHaveText(['The Paper Lantern', 'The Paper Orchard']);
  expect(await page.evaluate(() => !!BY_ID.r_sf_test_3)).toBe(true);
  expect(errors).toEqual([]);
});
