// The weekly look for music, films, series and games (REQ-226 to REQ-230): which finds may be offered.
const { test, expect } = require('@playwright/test');
const { brief, check, answers } = require('../tools/drive-export/weekly-finds');
const { loadCatalogue } = require('../tools/drive-export/load-catalogue');
const { openAppNoDraw: openApp } = require('./helpers');
const CAT = loadCatalogue(), NOW = Date.UTC(2027, 0, 4, 5, 23), DAY = 86400000;
const db = x => Object.assign({ state: {}, journey: {}, additions: {}, finds: {} }, x);
const c = (title, x) => Object.assign({ room: 'music', wing: 'ai', title, creator: 'Maker of ' + title, year: '2026', released: '2026-11-06', hook: 'What it is.', why: 'Why it suits.', source: { name: 'A review', url: 'https://example.com/a' } }, x);
const run = (found, d, v) => check(CAT, d || db(), found, v || {}, NOW);
const reason = (x, d) => { const r = run([x], d); expect(r.added).toEqual([]); expect(r.ops).toEqual([]); return r.refused[0]; };
const doc = (t, days, x) => Object.assign({ dim: 'music', w: 'ai', t, a: 'Maker of ' + t, y: '2026', why: 'w', at: NOW - days * DAY }, x);

test('[REQ-226] good finds become finds documents, at most five a room, best first', () => {
  const r = run([1, 2, 3, 4, 5, 6].map(n => c('Album ' + 'abcdef'[n - 1])).concat([c('A Film', { room: 'screen', wing: 'sci' }), c('A Game', { room: 'games', wing: 'lead' }), c('A Book', { room: 'books' })]));
  expect(r.added).toEqual(['music: Album a', 'music: Album b', 'music: Album c', 'music: Album d', 'music: Album e', 'screen: A Film', 'games: A Game']);
  expect(r.refused).toEqual(['Album f: no space this week', 'A Book: new books come from their own weekly task']);
  expect(r.ops.every(o => o.op === 'set' && /^finds\/f_[a-z0-9_]{1,38}$/.test(o.path))).toBe(true);
  expect(new Set(r.ops.map(o => o.path)).size).toBe(7);
  expect(r.ops[5].data).toEqual({ dim: 'screen', w: 'sci', t: 'A Film', a: 'Maker of A Film', y: '2026', why: 'Why it suits.', hook: 'What it is.', by: 'curator', at: NOW, src: { name: 'A review', url: 'https://example.com/a' } });
  expect(r.short).toEqual(['screen: 1 found for 5 spaces', 'games: 1 found for 5 spaces']);
});
test('[REQ-227] nothing held, added, turned down, removed, offered before or found twice', () => {
  const al = CAT.music.albums[0], film = CAT.screen.titles.find(t => t.form === 'Series' && /^\d{4}$/.test(t.y)), T = { taste: { dislike: [{ id: 'x', t: 'Old No', a: 'Someone', dim: 'music' }, { id: 'y', t: 'Cleared', a: 'Someone', dim: 'music', cleared: true }], hidden: [] } };
  expect(reason(c(al.t, { creator: al.a }))).toContain('already in the room');
  expect(reason(c(film.t + ': Series 9', { room: 'screen', creator: 'Someone Else', year: film.y }))).toContain('already in the room');
  expect(reason(c('Mine', { creator: 'Me' }), db({ additions: { q: { kind: 'book', t: 'Mine', a: 'Me', dim: 'music' } } }))).toContain('already in the room');
  expect(reason(c('The Old No', { creator: 'Someone' }), db({ state: T }))).toContain('turned down before');
  expect(reason(c('Cleared', { creator: 'Someone' }), db({ state: T }))).toContain('turned down before');
  expect(reason(c('Offered'), db({ finds: { o: doc('Offered', 90) } }))).toContain('offered before');
  expect(run([c('Same'), c('Same')]).refused).toEqual(['Same: found twice']);
  // Another artist's album, or a remake years later, is not the same thing.
  expect(run([c(al.t, { creator: 'Quite Another' })]).added).toHaveLength(1);
  const old = CAT.screen.titles.find(t => +t.y && +t.y < 2010);
  expect(run([c(old.t, { room: 'screen', creator: 'A New Director' })]).added).toHaveLength(1);
});
test('[REQ-228] refused without a maker, year, past release date, reason or a named https source', () => {
  for (const [x, why] of [[{ creator: '' }, 'a maker'], [{ year: '26' }, 'four-figure year'], [{ released: '' }, 'release date'], [{ released: '2026-13-45' }, 'release date'], [{ released: '2027-01-05' }, 'not out yet'],
    [{ hook: '', why: ' ' }, 'a reason'], [{ source: { name: 'A', url: 'http://example.com' } }, 'https'], [{ source: { name: '', url: 'https://example.com' } }, 'named source'], [{ source: undefined }, 'named source'], [{ wing: 'x' }, 'no such shelf'], [{ title: '<>' }, 'no usable title']])
    expect(reason(c('T', x))).toContain(why);
  expect(run([null, 'x']).refused).toHaveLength(2);
});
test('[REQ-229] four weeks without an answer makes way, but only for something new', () => {
  const finds = { a: doc('Aa', 40), b: doc('Bb', 35), d: doc('Dd', 30), e: doc('Ee', 10), g: doc('Gg', 5) }, v = { 'finds/a': 'v1' };
  expect(run([], db({ finds })).ops).toEqual([]);
  const r = run([c('Fresh')], db({ finds }), v);
  expect(r.retired).toEqual(['music: Aa']); expect(r.ops.map(o => [o.op, o.path.slice(0, 7), o.ifVersion])).toEqual([['delete', 'finds/a', 'v1'], ['set', 'finds/f', undefined]]);
  expect(run([c('F'), c('G'), c('H'), c('I')], db({ finds })).added).toHaveLength(3);   // the two recent ones stay
  // Set aside, or just back from being set aside: left alone.
  const later = u => db({ finds, state: { finds: { later: { a: { until: NOW + u * DAY, at: 1, t: 'Aa', dim: 'music' } } } } });
  expect(run([c('F'), c('G')], later(3)).ops.some(o => o.path === 'finds/a')).toBe(false);
  expect(run([c('F'), c('G')], later(-3)).ops.some(o => o.path === 'finds/a')).toBe(false);
});
test('[REQ-230] the brief holds titles and tastes, never notes; the answers are counted per room', () => {
  const [liked, wanted, noted] = CAT.music.albums;
  const D = db({ journey: { [wanted.id]: { st: 'want', note: 'PRIVATE', added: '2026-01-01' }, [noted.id]: { note: 'PRIVATE' } }, state: { taste: { like: [liked.id], dislike: [{ id: 'f2', t: 'Nope', a: 'N', dim: 'music' }, { id: 'z', t: 'Tidied', a: 'N', dim: 'music', cleared: true }] } },
    finds: { f1: doc('Kept', 1), f2: doc('Nope', 1), f3: doc('Waiting', 1) }, additions: { f1: { kind: 'book', t: 'Kept', a: 'K', dim: 'music' } } });
  const m = brief(CAT, D, NOW)[0];
  expect(m.space).toBe(4); expect(m.loves).toContain(`${liked.t} (${liked.a})`); expect(m.wants).toEqual([`${wanted.t} (${wanted.a})`]);
  expect(m.notForMe).toEqual(['Nope (N)']); expect(m.doNotOffer).toContain('Tidied (N)');
  expect(JSON.stringify(brief(CAT, D, NOW))).not.toMatch(/PRIVATE|2026-01-01/);
  expect(answers(D)).toEqual(['music: kept 1 of 2 answered', 'screen: kept 0 of 0 answered', 'games: kept 0 of 0 answered']);
});
for (const room of ['music', 'screen', 'games']) test(`[REQ-226] ${room}: what the look writes shows in New for you, and Keep shelves it`, async ({ page }) => {
  const r = run([c('Found On Monday', { room, wing: 'sci' })]), id = r.ops[0].path.slice(6);
  const { errors } = await openApp(page, { local: { 'reading-room-dimension': room }, db: { state: {}, journey: {}, additions: {}, refresh: {}, finds: { [id]: r.ops[0].data } }, sample: [] });
  await page.locator('#loading.done').waitFor({ state: 'attached', timeout: 45_000 }); await page.waitForFunction(() => FINDS.ready && FINDS.docs && Object.keys(FINDS.docs).length);
  await page.locator('#openLib').click(); const row = page.locator('#findsDrawer .fd-row'); await expect(row.locator('h3')).toHaveText('Found On Monday');
  await expect(row.locator('.fd-src')).toHaveAttribute('href', 'https://example.com/a');
  await row.locator('[data-fd="keep"]').click(); await expect.poll(() => page.evaluate(i => { const b = BY_ID['u_' + i]; return b && [b.t, b.w]; }, id)).toEqual(['Found On Monday', 'sci']);
  expect(errors).toEqual([]);
});
