// Searching the shelves, and choosing from the albums the Curator finds (Music Room).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openAppNoDraw: openApp } = require('./helpers');   // nothing here looks at the picture

// The Music Room is the heaviest room to load: on GitHub's runner these tests take about four times as long as locally
// (opening the room alone took 40 s there), so they get two minutes each instead of the default one.
test.describe.configure({ timeout: 120_000 });

const read = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'js', f), 'utf8');
const S = vm.runInContext(read('07-search.js') + '\n;({ normQ, itemMatches, sameAlbum, foundAlbum, albumMatches, markChoices, matchPrompt, detailPrompt, withDetail, MAX_CHOICES, FIND_ROOMS })', vm.createContext({}));
const G = ['ai', 'sf', 'sci', 'lead'];

// Scripted Claude replies: the list (first call), then one album's description (second call)
const LIST = { matches: [
  { title: 'Kind of Blue', artist: 'Miles Davis', year: '1959', section: 'sci' },
  { title: 'Sketches of Spain', artist: 'Miles Davis', year: '1960', section: 'sci' },
  { title: 'Hopes and Fears', artist: 'Keane', year: '2004', section: 'sf' }, // already on the shelves
], more: false };
const DETAIL = { hook: 'The calmest revolution in jazz.', syn: 'Recorded in 1960 with Gil Evans.', why: 'Spacious, like the Einaudi you work to.', best: 'Late evenings.', lvl: 'Moderate', len: 'Medium', tags: ['jazz'] };

// ---- Unit: pure rules in src/js/07-search.js ----

test('[REQ-099] search matches every word in title, maker, tags or tracks, ignoring case and accents', () => {
  const div = { t: 'Divenire', a: 'Ludovico Einaudi', y: '2006', tags: ['deep work'], standout: ['Primavera'] };
  expect(S.itemMatches(div, 'einaudi')).toBe(true);
  expect(S.itemMatches(div, 'EINAUDI div')).toBe(true);
  expect(S.itemMatches(div, 'primavera')).toBe(true); // a listed track
  expect(S.itemMatches(div, 'deep work')).toBe(true); // a tag
  expect(S.itemMatches(div, 'einaudi keane')).toBe(false); // every word must match
  expect(S.itemMatches({ t: 'Sigur Rós', a: 'Sigur Rós' }, 'sigur ros')).toBe(true); // accents ignored
  expect(S.itemMatches(div, '   ')).toBe(true); // empty search shows everything
});

test('[REQ-102] the Curator\'s list keeps real-looking entries in order, drops repeats and unusable ones, and stops at 25', () => {
  const got = S.albumMatches({ matches: [
    { title: 'Kind of Blue', artist: 'Miles Davis', year: '1959', section: 'sci' },
    { title: 'kind of blue!', artist: 'MILES DAVIS' }, // a repeat, written differently
    { title: 'No artist' }, null, 'text', 42, { artist: 'No title' },
    { title: 'Blue', artist: 'Joni Mitchell', year: 'about 1971', section: 'jazz' }, // bad year and section fall back
  ] }, G, 'sf');
  expect(got).toEqual([
    { t: 'Kind of Blue', a: 'Miles Davis', y: '1959', w: 'sci' },
    { t: 'Blue', a: 'Joni Mitchell', y: '', w: 'sf' },
  ]);
  const many = { matches: Array.from({ length: 40 }, (_, i) => ({ title: 'Album ' + i, artist: 'A' })) };
  expect(S.albumMatches(many, G, 'sf')).toHaveLength(25);
  expect(S.MAX_CHOICES).toBe(25);
  for (const bad of [null, '', {}, { matches: 'x' }, { matches: [] }, { found: true, title: 'X', artist: 'Y' }]) expect(S.albumMatches(bad, G, 'sf')).toEqual([]);
});

test('[REQ-103] each match is labelled: on your shelves, passed on, or new', () => {
  const books = [{ id: 'm_kea_hf', album: true, t: 'Hopes and Fears', a: 'Keane' }, { id: 'b1', t: 'Blue', a: 'Joni Mitchell' }]; // b1 is not an album
  const passed = [{ t: 'Sketches of Spain', a: 'Miles Davis', dim: 'music' }];
  const m = S.markChoices(S.albumMatches(LIST, G, 'sf'), books, passed);
  expect(m.map(x => [x.t, x.state, x.id])).toEqual([['Kind of Blue', 'new', ''], ['Sketches of Spain', 'passed', ''], ['Hopes and Fears', 'have', 'm_kea_hf']]);
});

test('[REQ-102] the prompts ask for real albums only, never guesses, and the description keeps the chosen title', () => {
  const p = S.matchPrompt('miles davis', { sections: 'ai = Focus', seen: [{ t: 'Kind of Blue', a: 'Miles Davis' }] });
  expect(p).toContain('"miles davis"');
  expect(p).toMatch(/Never guess/);
  expect(p).toMatch(/At most 25 albums/);
  expect(p).toContain('none of these, which are already listed: Kind of Blue (Miles Davis)');
  expect(S.detailPrompt({ t: 'Kind of Blue', a: 'Miles Davis', y: '1959' })).toMatch(/never invent track titles/);
  // Whatever the description says, title, artist, year and section come from the list the owner chose from
  const f = S.withDetail({ t: 'Kind of Blue', a: 'Miles Davis', y: '1959', w: 'sci' }, Object.assign({ title: 'Other', artist: 'Someone', year: '2001' }, DETAIL), G, 'sf');
  expect(f).toMatchObject({ t: 'Kind of Blue', a: 'Miles Davis', y: '1959', w: 'sci', hook: DETAIL.hook, lvl: 'Moderate' });
  // No description (Claude failed): still a usable entry
  expect(S.withDetail({ t: 'Kind of Blue', a: 'Miles Davis', y: '1959', w: 'sci' }, null, G, 'sf')).toMatchObject({ t: 'Kind of Blue', hook: '' });
  expect(S.sameAlbum({ t: 'Hopes and Fears', a: 'Keane' }, 'Hopes and Fears!', 'keane')).toBe(true);
});

test('[REQ-108] each room\'s prompts use its own words; an unknown room falls back to music; "by" is read like "artist"', () => {
  const want = { books: ['real books', 'author', 'The reader searched', 'never invent quotations'], music: ['real albums', 'artist', 'The listener searched', 'never invent track titles'],
    screen: ['real titles', 'director or creator', 'The viewer searched', 'never invent cast'], games: ['real games', 'studio', 'The player searched', 'never invent platforms'] };
  for (const [room, [many, maker, who, facts]] of Object.entries(want)) {
    const p = S.matchPrompt('dune', { room });
    expect(p).toContain(many); expect(p).toContain(`"by" is the ${maker}`); expect(p).toContain(who); expect(p).toMatch(/Never guess/);
    expect(S.detailPrompt({ t: 'Dune', a: 'X', y: '1965' }, { room })).toContain(facts);
  }
  expect(S.matchPrompt('dune', { room: 'nowhere' })).toContain('real albums');
  expect(Object.keys(S.FIND_ROOMS).sort()).toEqual(['books', 'games', 'music', 'screen']);
  expect(S.albumMatches({ matches: [{ title: 'Dune', by: 'Frank Herbert', year: '1965', section: 'sf' }] }, G, 'lead')).toEqual([{ t: 'Dune', a: 'Frank Herbert', y: '1965', w: 'sf' }]);
  // a link or channel with the same name is not the item itself
  expect(S.markChoices([{ t: 'Dune', a: 'Frank Herbert' }], [{ id: 'l1', source: true, t: 'Dune', a: 'Frank Herbert' }], [])[0].state).toBe('new');
});

// ---- Browser: the Music Room with scripted Claude replies ----

async function openMusicSearch(page, options = {}) {
  const { errors } = await openApp(page, Object.assign({ local: { 'reading-room-dimension': options.room || 'music' } }, options));
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  if (options.phone) await page.locator('#phMenu').click(); // on a phone the tools sit behind ☰ Menu
  await page.locator('#openCat').click();
  await expect(page.locator('#catDrawer')).toHaveClass(/open/);
  return { errors, search: q => page.locator('#catSearch').fill(q) };
}
const additions = page => page.evaluate(() => JSON.parse(localStorage.getItem('reading-room-additions-v1') || '[]'));
const rows = page => page.locator('#catList [data-pick]');

test('[REQ-099] Find an album has a search box that narrows the list, under "On your shelves"', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page);
  await expect(page.locator('#catSearch')).toHaveAttribute('placeholder', /albums or artists/);
  await search('einaudi');
  const shelf = page.locator('#catList .cat-row[data-go-book]');
  expect(await shelf.count()).toBeGreaterThan(1);
  for (const t of await shelf.allTextContents()) expect(t).toMatch(/Einaudi/i);
  await expect(page.locator('#catList .sec-h').first()).toHaveText(/On your shelves · \d+/);
  await search('');
  expect(await shelf.count()).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

test('[REQ-101][REQ-102][REQ-103][REQ-104] the Curator lists the matches, nothing is added until a tap, and the chosen one opens to play', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [LIST, DETAIL, 'A fine record.'], local: { 'reading-room-dimension': 'music', 'reading-room-taste-v1': { like: [], dislike: [{ id: 'x', t: 'Sketches of Spain', a: 'Miles Davis', w: 'sci', dim: 'music' }] } } });
  await search('miles davis');
  await expect(page.locator('#catList')).toContainText("isn't on your shelves yet");
  const ask = page.locator('#catList [data-fetch]');
  await expect(ask).toHaveText(/Ask the Curator for albums matching “miles davis”/);
  await ask.click();
  await expect(rows(page)).toHaveCount(3);
  await expect(page.locator('.cat-fetch-msg')).toContainText('found 3 albums');
  await expect(page.locator('#curHead')).toHaveText('From the Curator · 3');
  await expect(rows(page).nth(0)).toContainText('Miles Davis · 1959');
  await expect(rows(page).nth(0).locator('.lv')).toHaveText('＋ Add');
  await expect(rows(page).nth(2).locator('.lv')).toHaveText('On your shelves');
  expect(await additions(page)).toEqual([]); // nothing added before a tap
  await rows(page).nth(0).click();
  await expect(page.locator('#bk-title')).toHaveText('Kind of Blue', { timeout: 30_000 });
  const play = page.locator('.src-acts a[data-np="Amazon Music"]').first();
  expect(await play.getAttribute('href')).toBe('https://music.amazon.co.uk/search/' + encodeURIComponent('Kind of Blue Miles Davis'));
  const added = await additions(page);
  expect(added).toHaveLength(1);
  expect(added[0]).toMatchObject({ t: 'Kind of Blue', a: 'Miles Davis', y: '1959', w: 'sci', dim: 'music', by: 'librarian', hook: DETAIL.hook, found: { q: 'miles davis' } });
  const prompts = await page.evaluate(() => window.__samplePrompts);
  expect(prompts[0]).toContain('"miles davis"');
  expect(prompts[1]).toContain('"Kind of Blue" by Miles Davis');
  // Closing it leaves the room ready to walk again, with the album on its shelf
  await page.evaluate(() => putBack());
  await expect.poll(() => page.evaluate(() => bookState)).toBe('walk');
  expect(errors).toEqual([]);
});

test('[REQ-103] an album you passed on is labelled, and can still be chosen', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [LIST, DETAIL, 'ok'] });
  await page.evaluate(() => { TASTE.dislike.push({ id: 'x', t: 'Sketches of Spain', a: 'Miles Davis', w: 'sci', dim: 'music' }); });
  await search('miles davis');
  await page.locator('#catList [data-fetch]').click();
  await expect(rows(page).nth(1).locator('.lv')).toHaveText('You passed on this');
  await rows(page).nth(1).click();
  await expect(page.locator('#bk-title')).toHaveText('Sketches of Spain', { timeout: 30_000 });
  expect((await additions(page)).map(a => a.t)).toEqual(['Sketches of Spain']); // the second row, not the first
  expect(await page.evaluate(() => TASTE.dislike.some(x => x.t === 'Sketches of Spain'))).toBe(false);
  expect(errors).toEqual([]);
});

test('[REQ-104] one match still waits for a tap; an album on your shelves opens and is not added twice', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [{ matches: [{ title: 'Hopes and Fears', artist: 'Keane', year: '2004', section: 'sf' }] }] });
  await search('keane debut');
  await page.locator('#catList [data-fetch]').click();
  await expect(rows(page)).toHaveCount(1);
  await expect(page.locator('.cat-fetch-msg')).toContainText('found one album');
  await expect(page.locator('#reader')).toBeHidden(); // not opened on its own
  await rows(page).first().click();
  await expect(page.locator('#bk-title')).toHaveText('Hopes and Fears', { timeout: 20_000 });
  expect(await additions(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('[REQ-105] when the Curator is sure of none, or the reply is not JSON, nothing is listed or added', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [{ matches: [], more: false, reason: 'I do not know an album by that name.' }, 'Sorry, I cannot help with that.'] });
  await search('blorptastic sounds');
  const ask = page.locator('#catList [data-fetch]');
  await ask.click();
  await expect(page.locator('.cat-fetch-msg')).toContainText("isn't sure of any album matching");
  await expect(page.locator('.cat-fetch-msg')).toContainText('I do not know an album by that name.');
  await ask.click(); // malformed reply
  await expect(page.locator('.cat-fetch-msg')).toContainText("isn't sure of any album matching");
  await expect(rows(page)).toHaveCount(0);
  expect(await additions(page)).toEqual([]);
  expect(errors).toEqual([]);
});

test('[REQ-105] when Claude errors, the Curator says so and can be asked again; without Claude it explains', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [{ throw: 'overloaded' }, LIST] });
  await search('miles davis');
  await page.locator('#catList [data-fetch]').click();
  await expect(page.locator('.cat-fetch-msg')).toContainText("couldn't be reached just now");
  await page.locator('#catList [data-fetch]').click(); // try again
  await expect(rows(page)).toHaveCount(3);
  expect(errors).toEqual([]);
});

test('[REQ-105] without Claude on the page, the Curator explains it cannot fetch', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page);
  await search('kind of blue');
  await page.locator('#catList [data-fetch]').click();
  await expect(page.locator('.cat-fetch-msg')).toContainText("can't reach Claude");
  expect(errors).toEqual([]);
});

test('[REQ-102] "Ask for more" adds further matches without repeating, and Enter asks when nothing matches', async ({ page }) => {
  const first = { matches: [{ title: 'Kind of Blue', artist: 'Miles Davis', year: '1959', section: 'sci' }], more: true };
  const second = { matches: [{ title: 'Kind of Blue', artist: 'Miles Davis', year: '1959' }, { title: 'Bitches Brew', artist: 'Miles Davis', year: '1970', section: 'sci' }], more: false };
  const { errors, search } = await openMusicSearch(page, { sample: [first, second] });
  await search('miles davis');
  await page.locator('#catSearch').press('Enter'); // nothing on the shelves matches, so Enter asks
  await expect(rows(page)).toHaveCount(1);
  await page.locator('#catList [data-more]').click();
  await expect(rows(page)).toHaveCount(2);
  await expect(page.locator('#catList [data-more]')).toHaveCount(0);
  expect(await page.evaluate(() => window.__samplePrompts[1])).toContain('already listed: Kind of Blue (Miles Davis)');
  expect(errors).toEqual([]);
});

const COLDPLAY = { matches: [{ title: 'Parachutes', artist: 'Coldplay', year: '2000', section: 'sf' }], more: false };

test('[REQ-106] an older reply never shows under a newer search, and results survive re-drawing', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [{ hold: LIST }, COLDPLAY] });
  await search('miles davis');
  await page.locator('#catList [data-fetch]').click();
  await expect(page.locator('#catList [data-fetch]')).toHaveText('Looking…');
  await search('coldplay'); // the owner moves on and asks again while the Curator is still looking
  await page.locator('#catList [data-fetch]').click();
  await expect(rows(page)).toHaveCount(1);
  await page.evaluate(() => window.__releaseSample()); // now the older reply, for "miles davis", arrives
  await page.waitForFunction(() => window.__samplePrompts.length === 2 && !FIND.busy);
  await page.evaluate(() => new Promise(r => setTimeout(r, 300)));
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('Parachutes');
  await expect(page.locator('#catList')).not.toContainText('Kind of Blue');
  await page.evaluate(() => { renderCatalogue(); }); // any redraw keeps the results
  await expect(rows(page)).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('[REQ-106] taps that land twice send one request and add one album', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [{ hold: LIST }, LIST, DETAIL, 'ok'] });
  await search('miles davis');
  const box = page.locator('#catSearch');
  await box.press('Enter');
  await box.press('Enter'); // Enter again while the Curator is looking (the button is disabled; the keyboard is not)
  await expect.poll(() => page.evaluate(() => window.__samplePrompts.length)).toBe(1);
  await page.evaluate(() => window.__releaseSample());
  await expect(rows(page)).toHaveCount(3);
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(1);
  // Two taps on a row that land before the screen redraws
  await page.evaluate(() => { pickChoice(0); pickChoice(0); });
  await expect(page.locator('#bk-title')).toHaveText('Kind of Blue', { timeout: 30_000 });
  expect(await additions(page)).toHaveLength(1);
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(2); // list and one description; no spoken welcome since 31 Dec 2026 (REQ-216)
  expect(errors).toEqual([]);
});

test('[REQ-104] the chosen album still opens when the room is busy, and when its description cannot be written', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [LIST, { throw: 'overloaded' }, 'ok'] });
  await page.evaluate(() => { sorting++; }); // the room stays busy, as if the shelves were still re-sorting
  await search('miles davis');
  await page.locator('#catList [data-fetch]').click();
  await rows(page).first().click();
  await expect(page.locator('#bk-title')).toHaveText('Kind of Blue', { timeout: 30_000 });
  expect((await additions(page))[0]).toMatchObject({ t: 'Kind of Blue', y: '1959' });
  expect(errors).toEqual([]);
});

test('[REQ-107] on a phone, the filter chips fold away while searching', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const { errors, search } = await openMusicSearch(page, { phone: true });
  await expect(page.locator('#levelFilters')).toBeVisible();
  await search('einaudi');
  await expect(page.locator('#levelFilters')).toBeHidden();
  await search('');
  await expect(page.locator('#levelFilters')).toBeVisible();
  expect(errors).toEqual([]);
});

// ---- Browser: the same in the Reading Room, the Screening Room and the Games Room (REQ-108) ----
const ROOMS = {
  books: { q: 'andy weir', many: 'books', label: 'Find a book', own: ['Project Hail Mary', 'Andy Weir', '2021'],
    pick: ['The Martian', 'Andy Weir', '2011'], other: ['Artemis', 'Andy Weir', '2017'] },
  screen: { q: 'denis villeneuve', many: 'titles', label: 'Find a title', own: ['Prisoners', 'Denis Villeneuve', '2013'],
    pick: ['Sicario', 'Denis Villeneuve', '2015'], other: ['Incendies', 'Denis Villeneuve', '2010'] },
  games: { q: 'io interactive', many: 'games', label: 'Find a game', own: ['007 First Light', 'IO Interactive', '2026'],
    pick: ['Hitman 3', 'IO Interactive', '2021'], other: ['Hitman: Absolution', 'IO Interactive', '2012'] },
};
const asMatch = ([title, by, year]) => ({ title, by, year, section: 'sf' });
for (const [room, R] of Object.entries(ROOMS)) {
  test(`[REQ-108] ${room}: the Curator lists matching ${R.many}, labels the one you own, and adds only the one you tap`, async ({ page }) => {
    const list = { matches: [R.pick, R.other, R.own].map(asMatch), more: false };
    const { errors, search } = await openMusicSearch(page, { room, sample: [list, DETAIL, 'A fine choice.'] });
    await expect(page.locator('#catDrawer h2')).toHaveText(R.label);
    await search(R.q + ' zz'); // nothing on the shelves matches
    const ask = page.locator('#catList [data-fetch]');
    await expect(ask).toContainText(`Ask the Curator for ${R.many} matching`);
    await ask.click();
    await expect(rows(page)).toHaveCount(3);
    await expect(page.locator('.cat-fetch-msg')).toContainText(`found 3 ${R.many}`);
    await expect(rows(page).nth(2).locator('.lv')).toHaveText('On your shelves');
    await expect(rows(page).nth(0).locator('.lv')).toHaveText('＋ Add');
    expect(await additions(page)).toEqual([]);
    await rows(page).nth(0).click();
    await expect(page.locator('#bk-title')).toHaveText(R.pick[0], { timeout: 30_000 });
    const added = await additions(page);
    expect(added).toHaveLength(1);
    expect(added[0]).toMatchObject({ t: R.pick[0], a: R.pick[1], y: R.pick[2], dim: room, by: 'librarian', found: { q: R.q + ' zz' } });
    const prompts = await page.evaluate(() => window.__samplePrompts);
    expect(prompts[0]).toContain(`real ${R.many}`);
    expect(prompts[1]).toContain(`"${R.pick[0]}" by ${R.pick[1]}`);
    expect(errors).toEqual([]);
  });
}

test('[REQ-108] in the Games Room, Playing beside a game adds it as on the go: it shows in the Atrium\'s On the go', async ({ page }) => {
  const R = ROOMS.games;
  const { errors, search } = await openMusicSearch(page, { room: 'games', sample: [{ matches: [R.pick, R.own].map(asMatch), more: false }, DETAIL, 'A fine choice.'] });
  await search(R.q + ' zz');
  await page.locator('#catList [data-fetch]').click();
  await expect(rows(page)).toHaveCount(2);
  const doing = page.locator('#catList [data-pick-doing]');
  await expect(doing).toHaveText(['Playing', 'Playing']);
  for (const b of await doing.all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => Object.values(JR).filter(j => j.st === 'reading').length)).toBe(0); // nothing changes until you choose
  await doing.first().click();
  await expect(page.locator('#bk-title')).toHaveText(R.pick[0], { timeout: 30_000 });
  const added = await additions(page);
  expect(added).toHaveLength(1);
  const id = 'u_' + added[0].id;
  expect(await page.evaluate(id => JR[id] && JR[id].st, id)).toBe('reading');
  expect(await page.evaluate(id => atrOnGo(JR, catGet, Date.now()).some(r => r.id === id), id)).toBe(true);
  expect(errors).toEqual([]);
});

test('[REQ-108] in the Reading Room, a book you own opens from the list and is not added twice', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { room: 'books', sample: [{ matches: [asMatch(ROOMS.books.own)] }] });
  await search('weir zz');
  await page.locator('#catList [data-fetch]').click();
  await rows(page).first().click();
  await expect(page.locator('#bk-title')).toHaveText('Project Hail Mary', { timeout: 30_000 });
  expect(await additions(page)).toEqual([]);
  expect(errors).toEqual([]);
});
