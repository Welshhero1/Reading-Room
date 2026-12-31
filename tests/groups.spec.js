// The galaxy's groups (REQ-242 to REQ-246): one arm per bookcase, a sensible group for everything, and groups to search by.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openAppNoDraw: openApp } = require('./helpers');
const src = f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8');
const R = vm.runInContext(src('03c-groups-data.js') + src('05f-groups.js') + '\n;({ GROUPS_DATA, GROUP_WORDS, GROUP_USUAL, groupsOf, groupMakers, groupMatches })', vm.createContext({}));
const CAT = require('../tools/drive-export/load-catalogue').loadCatalogue(), { render, parseFile } = require('../tools/drive-export/render');
const ROOMS = ['books', 'music', 'screen', 'games'], plain = x => JSON.parse(JSON.stringify(x));
const itemsOf = r => r === 'books' ? CAT.books.filter(b => !b.source && !b.series) : [...(CAT[r].fresh || []), ...(CAT[r].albums || CAT[r].titles || [])];
const place = (room, b, makers) => { const G = R.GROUPS_DATA[room]; return plain(R.groupsOf(b, G.systems, G.tags, makers || {}, room)); };

test('[REQ-242] every arm is one bookcase: no item sits in another bookcase\'s group', () => {
  for (const room of ROOMS) {
    const G = R.GROUPS_DATA[room], arm = Object.fromEntries(G.systems.map(s => [s.key, s.arm]));
    for (const s of G.systems) { expect(['ai', 'sf', 'sci', 'lead'], s.key).toContain(s.arm); expect(R.GROUP_WORDS[s.key], s.key).toBeTruthy(); expect(s.name && s.chart && s.blurb, s.key).toBeTruthy(); }
    for (const [w, k] of Object.entries(R.GROUP_USUAL[room])) expect(arm[k], `${room} ${w}`).toBe(w);
    const off = itemsOf(room).filter(b => arm[place(room, b)[0]] !== b.w).map(b => b.id); expect(off).toEqual([]);
    // Those placed by hand are where the hand put them: none is overruled.
    const moved = itemsOf(room).filter(b => G.tags[b.id] && place(room, b)[0] !== G.tags[b.id].sys).map(b => b.id); expect(moved).toEqual([]);
  }
});
test('[REQ-243] something new joins the group its own words describe', () => {
  const g = (room, w, t, tags, hook, a) => place(room, { id: 'u_x', w, t, a: a || '', tags, hook })[0];
  expect(g('books', 'sf', 'The Long Dark', ['space opera'], 'A lone starship crosses a ravaged galaxy.')).toBe('f_space');
  expect(g('books', 'sci', 'Why We Doze', ['sleep', 'neuroscience'], 'How the brain rests.')).toBe('n_mind');
  expect(g('books', 'sci', 'Before the Bang', ['added by you'], 'A cosmologist on the birth of the universe.')).toBe('n_cosmos');
  expect(g('books', 'ai', 'After Us', ['AGI', 'Risk'], 'What happens when machines outthink us.')).toBe('n_risk');
  expect(g('books', 'lead', 'Reliable by Design', ['SRE'], 'Running cloud platforms well.')).toBe('n_eng');
  expect(g('music', 'sci', 'Sand', [], 'A Tuareg desert-blues band.')).toBe('m_africa');
  expect(g('screen', 'sci', 'North Face', [], 'A race to make the first winter climb.')).toBe('sx_doc_sport');
  expect(g('games', 'sci', 'Doors', [], 'A clever puzzle where every room is nested in another.')).toBe('gx_mind_puzzles');
});
test('[REQ-243] the same maker keeps things together, and saying nothing gets the bookcase\'s usual group', () => {
  const G = R.GROUPS_DATA.music, makers = R.groupMakers(CAT.music.albums, G.systems, G.tags), einaudi = CAT.music.albums.find(b => /Einaudi/.test(b.a) && G.tags[b.id]);
  expect(place('music', { id: 'u_1', w: einaudi.w, t: 'Untitled', a: einaudi.a }, makers)[0]).toBe(G.tags[einaudi.id].sys);
  for (const room of ROOMS) for (const w of ['ai', 'sf', 'sci', 'lead']) expect(place(room, { id: 'u_2', w, t: 'Zzz', a: '' })).toEqual([R.GROUP_USUAL[room][w]]);
  expect(place('books', { id: 'constructor', w: 'sci', t: 'Zzz' })).toEqual(['n_story']);
});
test('[REQ-243] hidden from the hand-made groups, the rule agrees with them, or picks a related one, at least 85% of the time', () => {
  for (const room of ROOMS) {
    const G = R.GROUPS_DATA[room], list = itemsOf(room).filter(b => G.tags[b.id]); let good = 0;
    for (const b of list) { const T = G.tags[b.id], tags = Object.assign({}, G.tags); delete tags[b.id];
      const k = R.groupsOf(b, G.systems, tags, R.groupMakers(list.filter(x => x !== b), G.systems, tags), room)[0]; if (k === T.sys || T.also.includes(k)) good++; }
    expect(good / list.length, `${room}: ${good} of ${list.length}`).toBeGreaterThan(.85);
  }
});
test('[REQ-244] a search for a group\'s name', () => {
  for (const q of ['cosmos', 'Physics', 'cosm phys']) expect(R.groupMatches('Cosmos & physics', q), q).toBe(true);
  for (const q of ['', 'co', '&', 'osmos', 'cosmos sagan']) expect(R.groupMatches('Cosmos & physics', q), q).toBe(false);
});

const ready = page => page.locator('#loading.done').waitFor({ state: 'attached' });
const add = (id, x) => [id, Object.assign({ kind: 'book', dim: 'books', w: 'sci', a: 'Pat Example', y: '2026', tags: ['added by you'], added: 5 }, x)];
test('[REQ-242] [REQ-243] the galaxy shows a new book on its own bookcase\'s arm', async ({ page }) => {
  const additions = Object.fromEntries([add('k1', { t: 'Before the Bang', hook: 'A cosmologist on the birth of the universe.' }), add('k2', { w: 'sf', t: 'The Long Dark', hook: 'A lone starship crosses a ravaged galaxy.' })]);
  const { errors } = await openApp(page, { db: { state: {}, journey: {}, additions, finds: {}, refresh: {} } }); await ready(page);
  await page.waitForFunction(() => BY_ID.u_k1 && BY_ID.u_k2);
  const r = await page.evaluate(() => ({ g: ['u_k1', 'u_k2'].map(id => CX.SYS[constThemes(BY_ID[id])[0]].key), arms: spaceSuns(constData().items, CX.SYS, GENRES).every(s => s.w === GENRES[s.arm] && s.items.every(i => i.b.w === s.w)), off: BOOKS.filter(b => !b.source && !b.nb && CX.SYS[constThemes(b)[0]].arm !== b.w).map(b => b.id) }));
  expect(r).toEqual({ g: ['n_cosmos', 'f_space'], arms: true, off: [] }); expect(errors).toEqual([]);
});
test('[REQ-244] the shelves can be filtered and searched by group, and so can the galaxy', async ({ page }) => {
  await openApp(page); await ready(page); await page.evaluate(() => document.getElementById('openCat').click());
  const pick = page.locator('#catGroup'), rows = page.locator('#catList .cat-row[data-go-book]');
  await expect(pick.locator('optgroup')).toHaveCount(4);
  await pick.selectOption('n_cosmos'); const n = await rows.count(); expect(n).toBeGreaterThan(3);
  await expect(pick.locator('option:checked')).toHaveText(`Cosmos & physics (${n})`);
  await pick.selectOption(''); await page.fill('#catSearch', 'cosmos'); expect(await rows.count()).toBeGreaterThanOrEqual(n);
  await expect(rows.first()).toContainText(/cosmos/i);   // a title that matches comes before the rest of the group
  await page.evaluate(() => { closeDrawers(); constOpen(); }); await page.waitForFunction(() => CONST.test);
  await page.fill('.cst-q', 'cosmos'); await expect(page.locator('.cst-res button').first()).toBeVisible();
  expect(await page.evaluate(() => parseInt(document.querySelector('.cst-count').textContent, 10))).toBeGreaterThan(3);
});
test('[REQ-245] a removed series takes its books out of the galaxy, at once, and brings them back', async ({ page }) => {
  await openApp(page, { db: { state: {}, journey: {}, additions: {}, finds: {}, refresh: {} } }); await ready(page); await page.waitForFunction(() => tasteReady);
  await page.evaluate(() => constOpen()); await page.waitForFunction(() => CONST.test);
  const has = id => page.evaluate(x => { const q = document.querySelector('#constel.on .cst-q'); if (!q || !CONST.test) return null; q.value = x; q.dispatchEvent(new Event('input', { bubbles: true })); return !!document.querySelector('#constel.on .cst-res button'); }, id);
  expect(await has('three-body')).toBe(true);
  await page.evaluate(() => shelfRemove(['ser_threebody']));
  expect(await page.evaluate(() => [!!BY_ID.threebody, HIDDEN.includes('threebody')])).toEqual([false, false]);
  await expect.poll(() => has('three-body')).toBe(false);
  await page.evaluate(() => shelfRestore(['ser_threebody'])); await expect.poll(() => has('three-body')).toBe(true);
  expect(await page.evaluate(() => books3d.some(o => o.b.id === 'threebody'))).toBe(false);   // in the room it is part of the series
});
test('[REQ-245] a book of a removed series stays while it carries a mark, also one that arrives later', async ({ page }) => {
  await openApp(page, { db: { state: { taste: { like: [], dislike: [{ id: 'ser_threebody', t: 'x', a: 'y', dim: 'books', cleared: true }], hidden: ['ser_threebody'], at: { ser_threebody: 5 } } }, journey: {}, additions: {}, finds: {}, refresh: {} } });
  await ready(page); await page.waitForFunction(() => tasteReady && !BY_ID.threebody && !BY_ID.ser_threebody);
  await page.evaluate(() => { JR.threebody = { st: 'done', upd: Date.now() }; window.dispatchEvent(new Event('bookstates')); });
  await page.waitForFunction(() => !!BY_ID.threebody);
});
test('[REQ-246] Jarvis\'s files name each item\'s group, and say so once', () => {
  const db = { journey: {}, state: {}, additions: { k1: { kind: 'book', dim: 'books', w: 'sci', t: 'Before the Bang', a: 'Pat', hook: 'A cosmologist on the universe.' }, k2: { kind: 'podcast', dim: 'books', w: 'sci', t: 'A Show', a: 'Pat', url: 'https://example.com/x' } }, refresh: {}, notebooks: {} };
  const out = (prev, d) => render(CAT, db, prev, { date: d || '2026-12-31' }), first = out({}), B = parseFile(first.files.books).blocks;
  expect(B.get('u_k1').group).toBe('Cosmos & physics'); expect(B.get('u_k2').group).toBe(''); expect(B.get('coint').group).toBeTruthy();
  for (const r of ROOMS) { const names = R.GROUPS_DATA[r].systems.map(s => s.name); for (const b of parseFile(first.files[r]).blocks.values()) expect([''].concat(names), b.id).toContain(b.group); }
  expect(first.files.overview).toContain('- group: ');
  const old = Object.fromEntries(Object.entries(first.files).map(([k, v]) => [k, v.replace(/^- group:.*\n/gm, '')])), next = out(old, '2027-01-01');
  expect(next.changes.books).toMatch(/^groups added to \d+ items$/); expect(out(next.files, '2027-01-01').files).toEqual(next.files);
});
