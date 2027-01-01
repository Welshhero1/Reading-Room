// Nothing the owner marks gets lost (REQ-200 to REQ-203). The browser tests use only what a visitor and the account can see.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openAppNoDraw: openApp } = require('./helpers');   // nothing here looks at the picture

const today = new Date().toISOString().slice(0, 10);
const daysAgo = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const book = (n, extra) => Object.assign({ id: `r_sf_test_${n}`, rank: n, t: `Test Novel ${n}: A Story`, a: `Author Writer${n}`, y: '2026', date: daysAgo(20), status: 'out',
  lvl: 'Light', len: 'Short', tags: ['test'], hook: `Hook ${n}`, syn: `Synopsis ${n}`, why: 'Why', best: 'Best', like: [] }, extra);
const shelf = (...books) => ({ updated: today, books });
const ready = page => page.waitForFunction(() => typeof SYNC !== 'undefined' && SYNC.jready && Object.keys(REFRESH.applied).length > 0, null, { timeout: 30000 });
const has = (page, id) => page.evaluate(i => { const b = BY_ID[i]; return b ? { t: b.t, fresh: !!b.fresh, on: BOOKS.includes(b) } : null; }, id);
// Wait for the account itself, not a fixed time: on a slow machine a save can take many seconds.
const saved = (page, id, st) => page.waitForFunction(([i, want]) => { const d = window.__fakeDb.journey[i] || {}; return (d.st || '') === want && d.upd > 1000; }, [id, st], { timeout: 45000 });
// Since 31 Dec 2026 an unmarked weekly book is a find, not a shelf book (REQ-211), so a new week is seen in the document that arrived.
const restocked = page => page.waitForFunction(() => REFRESH.docs.sf && REFRESH.docs.sf.books.some(b => b.id === 'r_sf_test_5'));
const restock = (page, doc) => page.evaluate(d => window.claude.use('db').then(db => db.collection('refresh').doc('sf').set(d)), doc);

test.describe('[REQ-200] a marked new book never leaves', () => {
  test('marked in the room, dropped by the next refresh: it moves to Favourites with its status, rating and note', async ({ page }) => {
    test.setTimeout(240000);   // two rooms, one after the other: too much for a slow machine's usual minute
    const { errors } = await openApp(page, { db: { state: {}, journey: { r_sf_test_1: { st: 'want', since: 1, upd: 1 } }, additions: {}, refresh: { sf: shelf(book(1), book(2), book(3), book(4)) } } });
    await ready(page);
    await page.evaluate(() => { setJourney('r_sf_test_1', { rate: 4, note: 'From a friend' }); });
    await page.waitForFunction(() => (window.__fakeDb.journey.r_sf_test_1 || {}).note === 'From a friend', null, { timeout: 45000 });
    await restock(page, shelf(book(5), book(6), book(7)));
    await restocked(page);
    await expect.poll(() => has(page, 'r_sf_test_1')).toEqual({ t: 'Test Novel 1: A Story', fresh: false, on: true });
    expect(await page.evaluate(() => [JR.r_sf_test_1.st, JR.r_sf_test_1.rate, JR.r_sf_test_1.note, myList.includes('r_sf_test_1')])).toEqual(['want', 4, 'From a friend', true]);
    expect(await has(page, 'r_sf_test_2')).toBeNull();   // unmarked books still make way
    expect(await page.evaluate(() => books3d.filter(o => o.b.id === 'r_sf_test_1').length)).toBe(1);
    // and it is still there on another device, from the account alone
    const data = await page.evaluate(() => window.__fakeDb);
    const browser = page.context().browser(); await page.close();   // one 3D room at a time
    const other = await browser.newPage();
    await openApp(other, { db: data }); await ready(other);
    await expect.poll(() => has(other, 'r_sf_test_1')).toEqual({ t: 'Test Novel 1: A Story', fresh: false, on: true });
    await expect.poll(() => other.evaluate(() => [JR.r_sf_test_1.st, JR.r_sf_test_1.rate, JR.r_sf_test_1.note])).toEqual(['want', 4, 'From a friend']);
    await other.close();
    expect(errors).toEqual([]);
  });
  for (const [how, extra] of [['owned', { state: { owned: { map: { r_sf_test_1: true } } } }], ['liked', { state: { taste: { like: ['r_sf_test_1'], dislike: [], hidden: [] } } }], ['set Reading by Jarvis', { journey: { r_sf_test_1: { st: 'reading', upd: 5 } } }]])
    test(`${how} elsewhere, then dropped: kept`, async ({ page }) => {
      await openApp(page, { db: Object.assign({ state: {}, journey: {}, additions: {}, refresh: { sf: shelf(book(1), book(2), book(3)) } }, extra) });
      await ready(page); await page.waitForTimeout(1500);
      await restock(page, shelf(book(5), book(6), book(7)));
      await restocked(page);
      await expect.poll(() => has(page, 'r_sf_test_1')).toMatchObject({ fresh: false, on: true });
      expect(await page.evaluate(() => ownedRaw('r_sf_test_1') || TASTE.like.includes('r_sf_test_1') || (JR.r_sf_test_1 || {}).st === 'reading')).toBe(true);
    });
  test('a refresh that arrives while the kept book is open waits, and leaves one copy', async ({ page }) => {
    const db = { state: { keep_r_sf_test_1: Object.assign({ at: 1, w: 'sf' }, book(1)) }, journey: { r_sf_test_1: { st: 'want', since: 1, upd: 1 } }, additions: {}, refresh: { sf: shelf(book(5), book(6), book(7)) } };
    await openApp(page, { db }); await ready(page); await expect.poll(() => has(page, 'r_sf_test_1')).toMatchObject({ fresh: false });
    await page.evaluate(() => showReader(BY_ID.r_sf_test_1));
    await restock(page, shelf(book(1), book(6), book(7))); await page.waitForTimeout(800);
    expect(await has(page, 'r_sf_test_1')).toMatchObject({ fresh: false });
    await page.evaluate(() => hideReader());
    await expect.poll(() => has(page, 'r_sf_test_1'), { timeout: 15000 }).toMatchObject({ fresh: true, on: true });
    expect(await page.evaluate(() => books3d.filter(o => o.b.id === 'r_sf_test_1').length)).toBe(1);
  });
  test('found again under a new id: recognised as the same book, once, with its status', async ({ page }) => {
    await openApp(page, { db: { state: {}, journey: { r_sf_test_1: { st: 'reading', since: 1, upd: 1 } }, additions: {}, refresh: { sf: shelf(book(1), book(2), book(3)) } } });
    await ready(page); await expect.poll(() => has(page, 'r_sf_test_1')).toMatchObject({ fresh: true }); await page.waitForTimeout(900);
    await restock(page, shelf(book(5), book(6), book(7), book(1, { id: 'r_sf_other_name', t: 'Test Novel 1' })));
    await restocked(page);
    expect(await page.evaluate(() => BOOKS.filter(b => /^Test Novel 1\b/.test(b.t)).map(b => [b.id, !!b.fresh]))).toEqual([['r_sf_test_1', true]]);
  });
});

test.describe('[REQ-203] a book turned down is not offered again', () => {
  test('Not for me holds even when the refresh gives the book a new id', async ({ page }) => {
    await openApp(page, { db: { state: { taste: { like: [], dislike: [{ id: 'r_sf_test_1', t: 'Test Novel 1: A Story', a: 'Author Writer1', w: 'sf', dim: 'books' }], hidden: ['r_sf_test_1'] } }, journey: {}, additions: {},
      refresh: { sf: shelf(book(1, { id: 'r_sf_again' }), book(2), book(3), book(4)) } } });
    await ready(page); await expect.poll(() => has(page, 'r_sf_again')).toBeNull();
    await page.waitForFunction(() => tasteReady);   // what was turned down arrives from the account a moment after the books
    expect(await page.evaluate(() => findsNow().show.map(f => f.id))).toEqual(['r_sf_test_2', 'r_sf_test_3', 'r_sf_test_4']);
  });
});

test.describe('[REQ-201] a cleared item stays cleared', () => {
  test('an old copy on a second device does not bring it back', async ({ page }) => {
    test.setTimeout(240000);
    const old = { st: 'want', since: 1000, upd: 1000 };
    await openApp(page, { local: { 'reading-room-journey-v1': { coint: old } }, db: { state: {}, journey: { coint: old }, additions: {}, refresh: {} } });
    await page.waitForFunction(() => typeof SYNC !== 'undefined' && SYNC.jready);
    await page.evaluate(() => setJourney('coint', { st: '' })); await saved(page, 'coint', '');
    const data = await page.evaluate(() => window.__fakeDb);
    const browser = page.context().browser(); await page.close();   // one 3D room at a time
    const other = await browser.newPage();
    await openApp(other, { local: { 'reading-room-journey-v1': { coint: old } }, db: data });
    await other.waitForFunction(() => typeof SYNC !== 'undefined' && SYNC.jready); await other.waitForTimeout(1200);
    expect(await other.evaluate(() => [JR.coint, myList.includes('coint'), (window.__fakeDb.journey.coint || {}).st])).toEqual([undefined, false, undefined]);
    await other.close();
  });
  test('a device with changes never sent up still sends them', async ({ page }) => {
    await openApp(page, { local: { 'reading-room-journey-v1': { coint: { st: 'want', since: 1, upd: 1 } } }, db: { state: {}, journey: {}, additions: {}, refresh: {} } });
    await expect.poll(() => page.evaluate(() => (window.__fakeDb.journey.coint || {}).st)).toBe('want');
  });
});

test.describe('[REQ-202] owned and likes: the newest change wins', () => {
  test('un-liking and un-hiding on one device are not undone by another device\'s old copy', async ({ page }) => {
    await openApp(page, { local: { 'reading-room-taste-v1': { like: ['coint'], dislike: [] }, 'reading-room-hidden-v1': ['nexus'] },
      db: { state: { taste: { like: [], dislike: [], hidden: [], at: { coint: 2000, nexus: 2000 } } }, journey: {}, additions: {}, refresh: {} } });
    await expect.poll(() => page.evaluate(() => [TASTE.like, HIDDEN]), { timeout: 15000 }).toEqual([[], []]);
  });
  test('owned set offline later than the account\'s copy wins and is sent up; an older one loses', async ({ page }) => {
    await openApp(page, { local: { 'reading-room-owned-v1': { coint: true, nexus: true }, 'reading-room-owned-at-v1': { coint: 3000, nexus: 1000 } },
      db: { state: { owned: { map: { coint: false, nexus: false }, at: { coint: 2000, nexus: 2000 } } }, journey: {}, additions: {}, refresh: {} } });
    await expect.poll(() => page.evaluate(() => window.__fakeDb.state.owned.map)).toEqual({ coint: true, nexus: false });
    expect(await page.evaluate(() => [isOwned('coint'), isOwned('nexus')])).toEqual([true, false]);
  });
});

test('[REQ-200] [REQ-202] a damaged or empty account copy never wipes what this device has', async ({ page }) => {
  await openApp(page, { local: { 'reading-room-owned-v1': { coint: true }, 'reading-room-kept-v1': { r_sf_test_1: Object.assign({ w: 'sf' }, book(1), { at: 5 }) } },
    db: { state: { owned: { map: {} }, keep_r_sf_test_1: { at: 99 } }, journey: {}, additions: {}, refresh: { sf: shelf(book(5), book(6), book(7)) } } });
  await ready(page);
  await expect.poll(() => has(page, 'r_sf_test_1')).toMatchObject({ fresh: false, on: true });
  await expect.poll(() => page.evaluate(() => [isOwned('coint'), window.__fakeDb.state.owned.map.coint, window.__fakeDb.state.keep_r_sf_test_1.t])).toEqual([true, true, 'Test Novel 1: A Story']);
});
test('[REQ-202] a mark made after a clear from a device with a fast clock still stands', async ({ page }) => {
  const ahead = Date.now() + 36e5;
  await openApp(page, { db: { state: {}, journey: { coint: { upd: ahead } }, additions: {}, refresh: {} } });
  await page.waitForFunction(() => typeof SYNC !== 'undefined' && SYNC.jready);
  await page.evaluate(() => setJourney('coint', { st: 'want' })); await saved(page, 'coint', 'want');
  expect(await page.evaluate(() => [JR.coint && JR.coint.st, window.__fakeDb.journey.coint.st])).toEqual(['want', 'want']);
});

/* ---------- the rules on their own ---------- */
const src = path.join(__dirname, '../src/js/05b-kept-items.js');
const rules = () => vm.runInContext(fs.readFileSync(src, 'utf8') + '\n;({ sameWork, weeklyList, weeklyShelf, keptShelf, mergeJourney, mergeOwned, mergeTaste, stampTaste })', vm.createContext({}));
const state = extra => Object.assign({ journey: {}, owned: () => false, like: [], dislike: [], hidden: [], today, kept: {}, permanent: () => false }, extra);
const plain = x => JSON.parse(JSON.stringify(x));

test.describe('[REQ-200] [REQ-203] which weekly books show', () => {
  test('the same work: subtitles, accents and & may differ; different authors or sequels are not the same', () => {
    const { sameWork } = rules();
    expect(sameWork({ t: 'Paradox: A Novel', a: 'Ann Lee' }, { t: 'Paradox', a: 'Ann Lee & Bo Hall' })).toBe(true);
    expect(sameWork({ t: 'Cafe & Co', a: 'Zoë Lee' }, { t: 'Café and Co', a: 'Zoe Lee' })).toBe(true);
    expect(sameWork({ t: 'Paradox', a: 'Ann Lee' }, { t: 'Paradox', a: 'Joe Cross' })).toBe(false);
    expect(sameWork({ t: 'Dune: Part One', a: 'F Herbert' }, { t: 'Dune: Part Two', a: 'F Herbert' })).toBe(false);
    expect(sameWork({ t: 'Dune', a: 'F Herbert', y: '1965' }, { t: 'Dune: Messiah', a: 'F Herbert', y: '2026' })).toBe(false);
    expect(sameWork({ t: 'Hyperscale', a: 'Ann Lee', y: '2026' }, { t: 'Hyperscale: How It Works', a: 'Ann Lee', y: '2026' })).toBe(true);
    expect(sameWork({ t: 'The Dispossessed (Deluxe Edition)', a: 'Ursula Guin' }, { t: 'Dispossessed', a: 'U. Guin' })).toBe(true);
    expect(sameWork({ t: '三体', a: 'Liu Cixin' }, { t: '三体', a: 'Cixin Liu' })).toBe(true);
    expect(sameWork({ t: 'Legacy', a: 'John Smith' }, { t: 'Legacy', a: 'Mary Smith' })).toBe(false);
  });
  test('[REQ-211] every marked book is on the shelf, however many; unmarked ones are not', () => {
    const { weeklyShelf } = rules(), list = Array.from({ length: 13 }, (_, i) => book(i + 1)), journey = Object.fromEntries(list.slice(1).map(b => [b.id, { st: 'want' }]));
    const ids = weeklyShelf(list, 'sf', state({ journey })).map(x => x.id);
    expect(ids).toHaveLength(12); expect(ids).not.toContain('r_sf_test_1');
  });
  test('fewer than three usable books leaves the shelf alone', () => {
    expect(rules().weeklyShelf([book(1), book(2), book(3, { date: daysAgo(400) })], 'sf', state())).toBeNull();
  });
  test('a book with no id never takes over an older one\'s', () => {
    const { weeklyList: weeklyShelf } = rules(), a = weeklyShelf([book(1, { id: '' }), book(2), book(3)], 'sf', state()), b = weeklyShelf([book(9, { id: '' }), book(2), book(3)], 'sf', state());
    expect(a[0].id).not.toBe(b[0].id);
    const long = 'A Field Guide to Getting Lost in the Woods, Volume ', ids = ['三体', '黑暗森林', long + 'One', long + 'Two'].map(t => ({ t, a: 'Liu Cixin' }));
    const c = weeklyShelf(ids, 'sf', state()).map(x => x.id); expect(new Set(c).size).toBe(4); expect(weeklyShelf(ids, 'sf', state()).map(x => x.id)).toEqual(c);
  });
  test('an id reused for a different book does not push out the kept one', () => {
    const { weeklyShelf, keptShelf } = rules(), kept = { r_sf_1: { t: 'Old Book', a: 'Ann Lee', at: 1 } }, S = state({ kept, journey: { r_sf_1: { st: 'done' } } });
    const w = weeklyShelf([{ id: 'r_sf_1', t: 'Brand New Book', a: 'Bo Hall' }, book(2), book(3)], 'sf', S);
    expect(w.map(x => x.id)).not.toContain('r_sf_1'); expect(keptShelf(kept, w.map(x => Object.assign({}, x.raw, { id: x.id })), S).map(k => k.id)).toEqual(['r_sf_1']);
  });
  test('a kept book is not shown twice when a marked copy is already on the shelf', () => {
    const { keptShelf } = rules(), k = { f_x: { t: 'Paradox', a: 'Ann Lee', at: 1 } }, shown = [{ id: 'r_x', t: 'Paradox', a: 'Ann Lee' }];
    expect(keptShelf(k, shown, state({ journey: { r_x: { st: 'want' } } }))).toHaveLength(0);
    expect(keptShelf(k, [], state())).toHaveLength(1);
  });
});
test.describe('[REQ-201] [REQ-202] merging', () => {
  test('journey: newest wins either way, and a mark made after a clear stands', () => {
    const { mergeJourney } = rules(), no = () => false;
    expect(plain(mergeJourney({ a: { st: 'want', upd: 5 } }, {}, { a: { upd: 9 } }, true, no))).toEqual({ take: {}, drop: ['a'], gone: { a: 9 }, push: {} });
    expect(plain(mergeJourney({ a: { st: 'want', upd: 12 } }, {}, { a: { upd: 9 } }, false, no)).push).toEqual({ a: { st: 'want', upd: 12 } });
    expect(plain(mergeJourney({}, { a: 9 }, { a: { st: 'want', upd: 5 } }, true, no)).push).toEqual({ a: { upd: 9 } });
    expect(plain(mergeJourney({}, { a: 9 }, { a: { st: 'done', upd: 10 } }, true, no))).toMatchObject({ take: { a: { st: 'done' } }, gone: {} });
  });
  test('taste: without times both sides are joined, as before; with times the newest wins', () => {
    const { mergeTaste } = rules();
    expect(plain(mergeTaste({ like: ['a'] }, { like: ['b'] })).like.sort()).toEqual(['a', 'b']);
    expect(plain(mergeTaste({ like: ['a'] }, { like: [], at: { a: 5 } })).like).toEqual([]);
    expect(plain(mergeTaste({ like: ['a'], at: { a: 7 } }, { like: [], at: { a: 5 } }))).toMatchObject({ like: ['a'], push: true });
  });
  test('owned: an account copy written by an old page (no times) wins, except over changes made since this page opened', () => {
    const { mergeOwned } = rules(), mine = { map: { a: true, b: true }, at: { a: 50, b: 200 } };
    expect(plain(mergeOwned(mine, { map: { a: false, b: false } }, 100))).toMatchObject({ map: { a: false, b: true }, push: true });
    expect(plain(mergeOwned(mine, { map: { a: false, b: false } }, Infinity)).map).toEqual({ a: false, b: false });
  });
});

/* ---------- Jarvis's changes and the Drive files follow the same rules ---------- */
test.describe('[REQ-200] [REQ-201] [REQ-202] the Drive sync and export', () => {
  const { loadCatalogue } = require('../tools/drive-export/load-catalogue');
  const { render, parseFile } = require('../tools/drive-export/render');
  const { sync } = require('../tools/drive-export/sync');
  const CAT = loadCatalogue(), T0 = Date.parse('2026-12-22T09:00:00Z');
  const base = extra => Object.assign({ journey: {}, state: {}, additions: {}, refresh: {}, notebooks: {} }, extra);
  const out = (db, prev = {}) => render(CAT, db, prev, { date: today }).files;
  const applied = text => [{ name: `applied ${new Date(T0).toISOString()} change test.txt`, text }];
  const code = (files, id) => parseFile(files.books).blocks.get(id).code;
  test('clearing by voice leaves a dated marker, not a gap', () => {
    const db = base({ journey: { coint: { st: 'want', since: 1, upd: 1 } } }), f = out(db);
    const r = sync(db, { 'journey/coint': 3 }, f, applied(`${code(f, 'coint')} | status: not started`), CAT);
    expect(r.ops.find(o => o.path === 'journey/coint')).toEqual({ op: 'set', path: 'journey/coint', data: { upd: T0 }, ifVersion: 3 });
  });
  test('owned and liked by voice carry a time, and lose to a later change in the room', () => {
    const db = base(), f = out(db), C = code(f, 'coint'), text = `${C} | owned: yes\n${C} | liked: yes`;
    const r = sync(db, {}, f, applied(text), CAT), of = p => r.ops.find(o => o.path === p).data;
    expect(of('state/owned').at.coint).toBe(T0); expect(of('state/taste').at.coint).toBe(T0);
    const later = base({ state: { owned: { map: { coint: false }, at: { coint: T0 + 1 } }, taste: { like: [], dislike: [], hidden: [], at: { coint: T0 + 1 } } } });
    const s = sync(later, {}, f, applied(text), CAT);
    expect(s.report.skipped).toHaveLength(2); expect(s.ops.map(o => o.path)).toEqual(['state/drive-sync']);
  });
  test('a mark made by voice is saved by the sync itself, so a refresh before the room is next opened cannot lose it', () => {
    // only a marked or kept weekly book is in the Drive files now (REQ-219); this one is marked and has no record of its own yet
    const db = base({ journey: { r_sf_test_1: { st: 'reading', since: 1, upd: 1 } }, refresh: { sf: shelf(book(1), book(2), book(3)) } }), f = out(db);
    const r = sync(db, {}, f, applied(`${code(f, 'r_sf_test_1')} | status: want`), CAT);
    for (const o of r.ops) { const [c, id] = o.path.split('/'); db[c][id] = o.data; }
    expect(Object.keys(db.state)).toEqual(expect.arrayContaining(['keep_r_sf_test_1'])); expect(Object.keys(db.state).filter(k => /^keep_/.test(k))).toHaveLength(1);
    db.refresh.sf = shelf(book(5), book(6), book(7));
    const b = parseFile(out(db, f).books).blocks.get('r_sf_test_1');
    expect([b.status, b.categories.includes('Favourites'), b.code]).toEqual(['Want to read', true, code(f, 'r_sf_test_1')]);
    expect(sync(db, {}, f, [], CAT).ops).toEqual([]);   // saved once
  });
  test('marked by voice after the last sync, and dropped by the refresh before the next one: still kept, from the Drive file', () => {
    const f = out(base({ journey: { r_sf_test_1: { st: 'reading', since: 1, upd: 1 } }, refresh: { sf: shelf(book(1), book(2), book(3)) } })), db = base({ refresh: { sf: shelf(book(5), book(6), book(7)) } });
    const r = sync(db, {}, f, applied(`${code(f, 'r_sf_test_1')} | status: want`), CAT);
    expect(r.ops.find(o => o.path === 'state/keep_r_sf_test_1').data).toMatchObject({ w: 'sf', t: 'Test Novel 1: A Story', a: 'Author Writer1', y: '2026' });
    expect(r.ops.filter(o => /keep_/.test(o.path))).toHaveLength(1);
  });
  test('a book unmarked on purpose is not saved again from an older mark', () => {
    const db = base({ journey: { r_sf_test_1: { st: 'want', since: 1, upd: 5 } }, state: { keep_r_sf_test_1: { gone: 9 } }, refresh: { sf: shelf(book(1), book(2), book(3)) } });
    expect(sync(db, {}, out(db), [], CAT).ops).toEqual([]);
  });
  test('a kept book keeps its Drive ID and moves from New & latest to Favourites', () => {
    const journey = { r_sf_test_1: { st: 'want', since: 1, upd: 1 } }, keep = { keep_r_sf_test_1: Object.assign({ at: 1, w: 'sf' }, book(1)) };
    const before = out(base({ journey, state: keep, refresh: { sf: shelf(book(1), book(2), book(3)) } }));
    const after = out(base({ journey, state: keep, refresh: { sf: shelf(book(5), book(6), book(7)) } }), before);
    const a = parseFile(before.books).blocks.get('r_sf_test_1'), b = parseFile(after.books).blocks.get('r_sf_test_1');
    expect(a.categories).toContain('New & latest'); expect(b.categories).toContain('Favourites');
    expect([b.code, b.status]).toEqual([a.code, 'Want to read']);
  });
});
