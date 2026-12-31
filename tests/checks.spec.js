// Upkeep and To check (REQ-231 to REQ-236): what may be filled in, what is listed, and what the owner's answer does.
const { test, expect } = require('@playwright/test');
const { brief, check, links, monthOf, alike } = require('../tools/drive-export/upkeep');
const { sync } = require('../tools/drive-export/sync');
const { render } = require('../tools/drive-export/render');
const { loadCatalogue } = require('../tools/drive-export/load-catalogue');
const { openAppNoDraw: openApp } = require('./helpers');
const CAT = loadCatalogue(), NOW = Date.UTC(2027, 0, 4, 5, 23), DAY = 86400000, plain = x => JSON.parse(JSON.stringify(x));
const db = x => Object.assign({ state: {}, journey: {}, additions: {} }, x);
const add = x => Object.assign({ kind: 'book', dim: 'books', w: 'sci', t: 'A Title', a: '', y: '', url: '', note: '', by: 'you', added: 1 }, x);
const src = { name: 'A review', url: 'https://example.com/r' };
const run = (d, found, tried, v) => check(CAT, d, found, tried, v || {}, NOW);
const mine = r => listOf(r).filter(c => c.item.startsWith('u_'));   // the built-in links have checks of their own
const listOf = r => (r.ops.find(o => o.path === 'state/checks') || { data: { list: [] } }).data.list;

test('[REQ-231] a title added by voice is filled in: only the blanks, only with a source', () => {
  const D = db({ additions: { v: add({ a: 'Said Maker', note: 'PRIVATE', anyShelf: true }) } });
  expect(brief(CAT, D, NOW).details).toEqual([{ id: 'v', room: 'books', title: 'A Title', creator: 'Said Maker', year: '', link: '', missing: ['year', 'hook', 'link'], shelf: 'choose', wings: CAT.wings.books }]);
  expect(JSON.stringify(brief(CAT, D, NOW))).not.toContain('PRIVATE');
  const d = { id: 'v', creator: 'Other', year: '2026', hook: 'What it <b>is</b>.', about: 'More.', wing: 'ai', source: src }, r = run(D, { details: [d] }, null, { 'additions/v': 3 });
  expect(r.ops[0]).toEqual({ op: 'update', path: 'additions/v', ifVersion: 3, data: { y: '2026', hook: 'What it bis/b.', syn: 'More.', by: 'librarian', url: src.url, w: 'ai', anyShelf: { __delete__: true } } });
  expect(mine(r)).toEqual([]);
  for (const s of [undefined, { name: 'x', url: 'http://example.com' }, { name: '', url: src.url }]) { const q = run(D, { details: [Object.assign({}, d, { source: s })] }); expect(q.refused[0]).toContain('named source'); expect(q.filled).toEqual([]); }
  // A shelf the owner asked for is left alone, and so is a title nobody asked about.
  const own = run(db({ additions: { v: add() } }), { details: [d, { id: 'zz' }] }); expect(own.ops[0].data.w).toBeUndefined(); expect(own.refused).toEqual(['zz: not something that was asked about']);
});
test('[REQ-231] the sync notes when no shelf was asked for', () => {
  const D = { journey: {}, state: {}, additions: {}, refresh: {}, notebooks: {} }, files = render(CAT, D, {}, { date: '2027-01-04' }).files;
  const made = line => sync(D, {}, files, [{ name: 'applied 2027-01-04T10:00:00.000Z add x.txt', text: line }], CAT).ops.find(o => o.path.startsWith('additions/')).data;
  expect(made('NEW | room: Books | title: Quite New').anyShelf).toBe(true);
  expect(made('NEW | room: Books | title: Quite New | wing: Science Fiction').anyShelf).toBeUndefined();
});
test('[REQ-232] what could not be confirmed is said, once, and looked for again after three months', () => {
  const D = db({ additions: { v: add({ a: 'M', hook: 'H', url: 'https://example.com' }) } }), r = run(D, { details: [{ id: 'v' }] });
  expect(mine(r)).toEqual([{ id: 'gap_u_v', kind: 'gap', dim: 'books', item: 'u_v', gaps: ['year'] }]);
  const after = d => Object.assign({}, D, { state: { checks: Object.assign({}, r.ops[0].data, { tried: { v: NOW - d * DAY } }) } });
  expect(brief(CAT, after(80), NOW).details).toEqual([]); expect(brief(CAT, after(91), NOW).details).toHaveLength(1);
  expect(run(after(1)).ops).toEqual([]);   // nothing changed: nothing written, and it stays listed
});
test('[REQ-233] second copies: the marked one stays, and a series is not one of its books', () => {
  const al = CAT.music.albums[0], copy = add({ dim: 'music', t: al.t, a: al.a, y: String(al.y), hook: 'h', url: 'https://e.com' });
  const dup = d => listOf(run(d)).filter(c => c.kind === 'dup' && c.item !== 'ml_sf_td').map(c => [c.item, c.keep]).filter(c => c.join().includes(al.id));
  expect(dup(db({ additions: { c: copy } }))).toEqual([['u_c', al.id]]);
  expect(dup(db({ additions: { c: copy }, journey: { u_c: { st: 'done' } } }))).toEqual([[al.id, 'u_c']]);
  expect(dup(db({ additions: { c: copy }, journey: { u_c: { st: 'done' }, [al.id]: { rate: 4 } } }))).toEqual([]);   // both marked: left alone
  expect(dup(db({ additions: { c: copy }, state: { taste: { hidden: [al.id] } } }))).toEqual([]);
  expect(alike('books', { t: 'Dune', a: 'Frank Herbert', series: true }, { t: 'Dune', a: 'Frank Herbert' })).toBe('');
  expect(alike('screen', { t: 'It', a: 'X', y: '1990' }, { t: 'It', a: 'Y', y: '2017' })).toBe('');
  // Unclear ones are listed only once Claude has looked and said they are the same, and are not asked about twice.
  const D = db({ additions: { p: add({ t: 'Odd Book', hook: 'h' }), q: add({ t: 'The Odd Book', a: 'Someone', hook: 'h' }) } }), pair = brief(CAT, D, NOW).maybe[0].pair, odd = r => listOf(r).filter(c => c.kind === 'dup' && c.item.startsWith('u_'));
  expect(odd(run(D))).toEqual([]); expect(odd(run(D, { same: [{ pair, same: true }] }))).toHaveLength(1);
  const r = run(D, { same: [{ pair, same: false }] }); expect(odd(r)).toEqual([]);
  expect(brief(CAT, Object.assign({}, D, { state: { checks: r.ops[0].data } }), NOW).maybe).toEqual([]);
});
test('[REQ-234] links: the same address twice, a month long past, or not found', () => {
  for (const [t, url, m] of [['Films for November 2026', '', '2026-11'], ['x', 'https://e.com/games/calendar/2026/november/', '2026-11'], ['x', 'https://e.com/2026/02/13/a', '2026-02'], ['Marching 2026', 'https://e.com/film/imdb/2026.html', ''], ['x', 'https://e.com/november-games-2026', '']]) expect(monthOf({ t, url })).toBe(m);
  const L = listOf(run(db())), one = L.find(c => c.kind === 'old');
  expect(L.filter(c => c.kind === 'dup').map(c => c.item)).toContain('ml_sf_td');
  expect(L.filter(c => c.kind === 'old').length).toBeGreaterThan(5);
  expect(listOf(run(db({ journey: { [one.item]: { rate: 5 } } }))).some(c => c.item === one.item && c.kind === 'old')).toBe(false);
  // Broken only on a plain "not found"; when it can't be tried, the last answer stands.
  const g = run(db(), null, { gone: ['l_radiolab'], ok: [] }), D = db({ state: { checks: g.ops[0].data } }), broken = r => (r.ops.length ? listOf(r) : D.state.checks.list).some(c => c.kind === 'gone');
  expect(broken(g)).toBe(true); expect(broken(run(D, null, { gone: [], ok: [] }))).toBe(true); expect(broken(run(D))).toBe(true); expect(broken(run(D, null, { gone: [], ok: ['l_radiolab'] }))).toBe(false);
  expect(links(CAT, db()).every(l => l.url.startsWith('https://'))).toBe(true);
});
test('[REQ-235] the tool never removes anything: it writes blanks and its own list', () => {
  const D = db({ additions: { v: add(), w: add() } }), r = run(D, { details: [{ id: 'v', year: '2026', source: src }] }, { gone: ['l_radiolab'], ok: [] });
  expect(r.ops.map(o => [o.op, o.path])).toEqual([['update', 'additions/v'], ['set', 'state/checks']]);
});

const panel = page => page.locator('#findsDrawer');
const open = async (page, room, d) => { const r = await openApp(page, { local: { 'reading-room-dimension': room }, db: Object.assign({ state: {}, journey: {}, additions: {}, refresh: {}, finds: {} }, d), sample: [] });
  await page.locator('#loading.done').waitFor({ state: 'attached', timeout: 45_000 }); await page.waitForFunction(() => SYNC.jready && CHECKS.ready && tasteReady); await page.locator('#openLib:visible, #phLib:visible').first().click(); await panel(page).locator('[data-fold="checks"] summary').click(); return r; };
const saved = (page, col, id) => page.evaluate(([c, i]) => (window.__fakeDb[c] || {})[i], [col, id]);
const list = x => ({ state: { checks: { at: 1, list: x } } });

for (const room of ['books', 'music', 'screen', 'games']) test(`[REQ-235] ${room}: a link goes only when the owner says so, and comes back with Undo`, async ({ page }) => {
  const item = { books: 'l_radiolab', music: 'ml_sf_td', screen: 'sl_ai_fs', games: 'gl_ai_bw' }[room];
  const { errors } = await open(page, room, list([{ id: 'old_' + item, kind: 'old', dim: room, item, month: '2026-11' }, { id: 'x', kind: 'old', dim: 'other', item, month: '2026-11' }])), row = panel(page).locator('[data-check]');
  await expect(row).toHaveCount(1); await expect(row.locator('.fd-why')).toHaveText('This link is about November 2026, so it is out of date.');
  await row.locator('[data-fd="ckdrop"]').click(); await expect(row).toHaveCount(0); expect(await page.evaluate(i => !!BY_ID[i], item)).toBe(false);
  await expect.poll(async () => ((await saved(page, 'state', 'taste')) || {}).hidden).toEqual([item]);
  await panel(page).locator('[data-fd="undo"]').click(); await expect(row).toHaveCount(1); expect(await page.evaluate(i => !!BY_ID[i], item)).toBe(true);
  await row.locator('[data-fd="ckleave"]').click(); await expect(row).toHaveCount(0); await expect.poll(async () => (((await saved(page, 'state', 'checks-said')) || {}).said || {})['old_' + item]?.on).toBe(true);
  expect(errors).toEqual([]);
});
test('[REQ-235] one of two copies the owner added goes, with Undo, and nothing they have marked is offered', async ({ page }) => {
  const a = add({ hook: 'h', a: 'Maker' }), d = Object.assign(list([{ id: 'dup_u_two', kind: 'dup', dim: 'books', item: 'u_two', keep: 'u_one' }, { id: 'old_l_quanta', kind: 'old', dim: 'books', item: 'l_quanta', month: '2026-11' }, { id: 'gap_u_one', kind: 'gap', dim: 'books', item: 'u_one', gaps: ['year', 'link', 'bad'] }]), { additions: { one: a, two: Object.assign({}, a, { w: 'sf' }) }, journey: { l_quanta: { rate: 5, upd: 1 } } });
  const { errors } = await open(page, 'books', d), rows = panel(page).locator('[data-check]');
  await expect(rows).toHaveCount(2); await expect(rows.nth(0).locator('.fd-why')).toHaveText('This is on Science and on Science Fiction.'); await expect(rows.nth(0).locator('[data-fd="ckdrop"]')).toHaveText('Remove from Science Fiction');
  await expect(rows.nth(1).locator('.fd-why')).toHaveText("I couldn't confirm the year or a link, so I left it blank."); await expect(rows.nth(1).locator('button')).toHaveText(['OK']);
  await rows.nth(0).locator('[data-fd="ckdrop"]').click(); await expect(rows).toHaveCount(1); await expect.poll(() => saved(page, 'additions', 'two')).toBeFalsy(); expect(await saved(page, 'additions', 'one')).toBeTruthy();
  await panel(page).locator('[data-fd="undo"]').click(); await expect(rows).toHaveCount(2); await expect.poll(async () => ((await saved(page, 'additions', 'two')) || {}).t).toBe('A Title');
  expect(errors).toEqual([]);
});
test('[REQ-236] on a small phone it fits, with buttons big enough to tap; with nothing to check there is no heading', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await open(page, 'games', list([{ id: 'dup_gl_lead_ps', kind: 'dup', dim: 'games', item: 'gl_lead_ps', keep: 'gl_sf_ps' }]));
  const small = await panel(page).locator('[data-fold="checks"] button, [data-fold="checks"] summary').evaluateAll(els => els.filter(e => Math.round(e.getBoundingClientRect().height) < 44).map(e => e.textContent)); expect(small).toEqual([]);
  expect(await panel(page).evaluate(d => { const b = d.querySelector('.list'); return b.scrollWidth <= b.clientWidth + 1; })).toBe(true);
  await panel(page).locator('[data-fd="ckleave"]').click(); await expect(panel(page).locator('[data-fold="checks"]')).toHaveCount(0);
});
