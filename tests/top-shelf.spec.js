// The top shelf: podcasts, channels and sites are cleared, suggested and added like everything else (REQ-237 to REQ-239).
const { test, expect } = require('@playwright/test');
const W = require('../tools/drive-export/weekly-finds'), U = require('../tools/drive-export/upkeep');
const { sync } = require('../tools/drive-export/sync');
const { render, parseFile } = require('../tools/drive-export/render');
const { loadCatalogue } = require('../tools/drive-export/load-catalogue');
const { openAppNoDraw: openApp } = require('./helpers');
const CAT = loadCatalogue(), NOW = Date.UTC(2027, 0, 4, 5, 23), DAY = 86400000;
const db = x => Object.assign({ state: {}, journey: {}, additions: {}, finds: {}, refresh: {}, notebooks: {} }, x);
const pod = (title, x) => Object.assign({ room: 'games', wing: 'ai', kind: 'podcast', title, creator: 'Maker of ' + title, released: '2026-12-20', link: 'https://example.com/' + title.replace(/ /g, '-'), hook: 'What it is.', why: 'Why.', source: { name: 'A review', url: 'https://example.com/r' } }, x);
const run = (found, d) => W.check(CAT, d || db(), found, {}, NOW);

test('[REQ-238] a podcast or channel can be suggested in every room: one a week, two waiting', () => {
  const r = run(['music', 'screen', 'games', 'books'].flatMap(room => [pod('One ' + room, { room }), pod('Two ' + room, { room })]));
  expect(r.added).toEqual(['music: One music', 'screen: One screen', 'games: One games', 'books: One books']);
  expect(r.refused).toHaveLength(4); expect(r.ops[2].data).toMatchObject({ kind: 'podcast', url: 'https://example.com/One-games', dim: 'games' });
  const doc = (t, days) => ({ dim: 'books', w: 'sci', t, a: 'M ' + t, kind: 'podcast', url: 'https://e.com/' + t, why: 'w', at: NOW - days * DAY }), full = days => db({ finds: { a: doc('Aa', days), b: doc('Bb', 1) } });
  expect(run([pod('New', { room: 'books' })], full(3)).refused[0]).toContain('two waiting');
  const s = run([pod('New', { room: 'books' })], full(40)); expect(s.added).toEqual(['books: New']); expect(s.retired).toEqual(['books: Aa']);
  expect(W.brief(CAT, full(3), NOW).map(b => [b.room, b.topShelf])).toEqual([['music', 1], ['screen', 1], ['games', 1], ['books', 0]]);
});
test('[REQ-238] refused when already on the top shelf, gone quiet, or without its own link', () => {
  const held = CAT.books.find(b => b.id === 'l_radiolab'), why = x => run([pod('T', x)]).refused[0];
  expect(why({ room: 'books', title: held.t, creator: held.a })).toContain('already in the room');
  expect(why({ room: 'books', title: 'Another Name', link: held.url + '/' })).toContain('already in the room');
  expect(why({ released: '2026-08-01' })).toContain('nothing new'); expect(why({ link: 'http://example.com' })).toContain('own https'); expect(why({ kind: 'article' })).toContain('not a kind'); expect(why({ creator: '' })).toContain('a maker');
});
const voice = (line, d) => { const D = d || db(), files = render(CAT, D, {}, { date: '2027-01-04' }).files, r = sync(D, {}, files, [{ name: 'applied 2027-01-04T10:00:00.000Z add x.txt', text: line }], CAT), o = r.ops.find(x => x.path.startsWith('additions/')); return { r, o, a: o && o.data }; };
test('[REQ-239] by voice: the title or the link says it is a podcast, channel or site', () => {
  for (const [title, link, kind, t] of [['Podcast: Quite New', 'https://example.com/p', 'podcast', 'Quite New'], ['youtube channel: Quite New', 'https://example.com/p', 'youtube', 'Quite New'], ['Quite New', 'https://podcasts.apple.com/gb/podcast/x/id1', 'podcast', 'Quite New'],
    ['Quite New', 'https://www.youtube.com/@quite', 'youtube', 'Quite New'], ['Quite New', 'https://quite.substack.com/', 'substack', 'Quite New'], ['Quite New', 'https://example.com/p', 'book', 'Quite New'], ['Quite New', 'https://www.youtube.com/watch?v=1', 'book', 'Quite New'], ['Podcast: The Musical', '', 'book', 'The Musical']]) {
    const { a } = voice(`NEW | room: Games | title: ${title}${link ? ` | link: ${link}` : ''}`); expect([a.kind, a.t, a.dim]).toEqual([kind, t, 'games']); expect(a.isA).toBe(link ? undefined : 'podcast'); }
  const again = voice('NEW | room: Books | title: Podcast: Radiolab'); expect(again.o).toBeUndefined(); expect(again.r.report.skipped[0]).toContain('already on the top shelf');
});
test('[REQ-239] without a link it is a podcast in the Drive file at once, and upkeep moves it to the top shelf when it finds one', () => {
  const { o, a } = voice('NEW | room: Games | title: Podcast: Quite New'), id = o.path.slice(10), D = db({ additions: { [id]: a } });
  const B = parseFile(render(CAT, D, {}, { date: '2027-01-04' }).files.games).blocks.get('u_' + id); expect(B.type).toBe('Podcast');
  expect(U.brief(CAT, D, NOW).details[0]).toMatchObject({ id, is: 'Podcast', missing: ['creator', 'hook', 'link'] });
  const f = { id, creator: 'M', hook: 'H', source: { name: 'S', url: 'https://example.com/r' } }, ops = x => U.check(CAT, D, { details: [Object.assign({}, f, x)] }, null, {}, NOW).ops[0].data;
  expect(ops({})).not.toHaveProperty('url');   // the page that confirmed it is not the podcast's own address
  expect(ops({ link: 'https://example.com/show' })).toMatchObject({ kind: 'podcast', url: 'https://example.com/show', isA: { __delete__: true } });
});

const start = async (page, room, d) => { const r = await openApp(page, { local: { 'reading-room-dimension': room }, db: db(d), sample: [] });
  await page.locator('#loading.done').waitFor({ state: 'attached', timeout: 45_000 }); await page.waitForFunction(() => SYNC.jready && SHELF.ready && tasteReady && FINDS.ready); await page.evaluate(() => openFinds()); return r; };
for (const room of ['books', 'music', 'screen', 'games']) {
  test(`[REQ-237] ${room}: Refresh the shelves clears links too, with Undo`, async ({ page }) => {
    const { errors } = await start(page, room); await page.locator('[data-fd-shelves]').click();
    const top = page.locator('#shelfDrawer [data-shelf="links"]'), said = page.locator('#shelfSaid'), count = () => page.evaluate(() => [BOOKS.filter(b => b.source).length, books3d.filter(o => o.b.source).length]), was = await count();
    await expect(top.locator('summary')).toContainText('Top shelf'); await top.locator('summary').click();
    await top.locator('[data-sh="pick"]').nth(0).click(); await top.locator('[data-sh="pick"]').nth(1).click();
    await expect(page.locator('#shelfDrawer [data-sh="remove"]')).toHaveText('Remove 2 links'); await page.locator('#shelfDrawer [data-sh="remove"]').click();
    await expect(said).toContainText('Removed 2 links.'); expect(await count()).toEqual(was.map(n => n - 2));
    await page.locator('#shelfDrawer [data-sh="undo"]').click(); expect(await count()).toEqual(was); expect(errors).toEqual([]);
  });
  test(`[REQ-238] ${room}: a suggested podcast shows in New for you, and Keep puts it on the top shelf`, async ({ page }) => {
    const o = run([pod('Found On Monday', { room, wing: 'sci' })]).ops[0], id = o.path.slice(6), { errors } = await start(page, room, { finds: { [id]: o.data } }), row = page.locator(`#findsDrawer [data-find="${id}"]`);
    await expect(row.locator('.fd-by')).toHaveText('Podcast · Maker of Found On Monday'); await expect(row.locator('.fd-src').first()).toHaveAttribute('href', 'https://example.com/Found-On-Monday');
    await row.locator('[data-fd="keep"]').click(); await expect(page.locator('#findsSaid')).toContainText('top shelf');
    await expect.poll(() => page.evaluate(i => { const b = BY_ID['u_' + i]; return b && [b.source, b.kind, b.w, b.url]; }, id)).toEqual([true, 'podcast', 'sci', 'https://example.com/Found-On-Monday']);
    await expect.poll(() => page.evaluate(i => (window.__fakeDb.additions[i] || {}).kind, id)).toBe('podcast'); await expect(row).toHaveCount(0); expect(errors).toEqual([]);
  });
}
