// Searching the shelves, and the Curator fetching an album that is not on them (Music Room).
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { openApp } = require('./helpers');

// The Music Room is the heaviest room to load: on GitHub's runner these tests take about four times as long as locally
// (opening the room alone took 40 s there), so they get two minutes each instead of the default one.
test.describe.configure({ timeout: 120_000 });

const read = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'js', f), 'utf8');
const S = vm.runInContext(read('07-search.js') + '\n;({ normQ, itemMatches, sameAlbum, foundAlbum })', vm.createContext({}));

const KIND_OF_BLUE = { found: true, title: 'Kind of Blue', artist: 'Miles Davis', year: '1959', section: 'sci', hook: 'The calmest revolution in jazz.', syn: 'Modal jazz recorded in two sessions in 1959.', why: 'Unhurried and spacious, like the Einaudi you work to.', best: 'Late evenings.', lvl: 'Moderate', len: 'Medium', tags: ['jazz', 'modal'] };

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

test('[REQ-100] the Curator\'s answer is used only when it says found, with a title and an artist', () => {
  const G = ['ai', 'sf', 'sci', 'lead'];
  expect(S.foundAlbum({ found: false, reason: 'not sure' }, G, 'sf')).toBeNull();
  expect(S.foundAlbum({ title: 'Kind of Blue', artist: 'Miles Davis' }, G, 'sf')).toBeNull(); // no "found": true
  expect(S.foundAlbum({ found: true, title: 'Kind of Blue' }, G, 'sf')).toBeNull(); // no artist
  expect(S.foundAlbum(null, G, 'sf')).toBeNull();
  const f = S.foundAlbum(KIND_OF_BLUE, G, 'sf');
  expect(f).toMatchObject({ t: 'Kind of Blue', a: 'Miles Davis', y: '1959', w: 'sci', lvl: 'Moderate', len: 'Medium' });
  // Unknown section, level, length or a non-year fall back to safe values
  const g = S.foundAlbum({ found: true, title: 'X', artist: 'Y', year: 'about 1970', section: 'jazz', lvl: 'Hard', len: 'Huge' }, G, 'sf');
  expect(g).toMatchObject({ y: '', w: 'sf', lvl: 'Moderate', len: 'Medium', tags: [] });
  expect(S.sameAlbum({ t: 'Hopes and Fears', a: 'Keane' }, 'hopes & fears', 'KEANE')).toBe(false); // "&" is not "and"
  expect(S.sameAlbum({ t: 'Hopes and Fears', a: 'Keane' }, 'Hopes and Fears!', 'keane')).toBe(true);
});

async function openMusicSearch(page, options = {}) {
  const { errors } = await openApp(page, Object.assign({ local: { 'reading-room-dimension': 'music' } }, options));
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await page.locator('#openCat').click();
  await expect(page.locator('#catDrawer')).toHaveClass(/open/);
  return { errors, search: q => page.locator('#catSearch').fill(q) };
}

test('[REQ-099] Find an album has a search box that narrows the list', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page);
  await expect(page.locator('#catSearch')).toHaveAttribute('placeholder', /albums or artists/);
  await search('einaudi');
  const rows = page.locator('#catList .cat-row');
  expect(await rows.count()).toBeGreaterThan(1);
  for (const t of await rows.allTextContents()) expect(t).toMatch(/Einaudi/i);
  await search('');
  expect(await rows.count()).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});

test('[REQ-100] the Curator fetches an album that is not there, shelves it and opens it to play', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [KIND_OF_BLUE, 'A fine record to work to.'] });
  await search('kind of blue miles davis');
  await expect(page.locator('#catList .cat-row')).toHaveCount(0);
  await expect(page.locator('#catList')).toContainText("isn't in your library yet");
  await page.locator('#catList [data-fetch]').click();
  // It opens, ready to play
  await expect(page.locator('#bk-title')).toHaveText('Kind of Blue', { timeout: 20_000 });
  const play = page.locator('.src-acts a[data-np="Amazon Music"]').first();
  expect(await play.getAttribute('href')).toBe('https://music.amazon.co.uk/search/' + encodeURIComponent('Kind of Blue Miles Davis'));
  expect(await play.getAttribute('target')).toBe('_blank');
  // It is in the library, marked as the Curator's, in the section it chose
  const added = await page.evaluate(() => JSON.parse(localStorage.getItem('reading-room-additions-v1')));
  expect(added).toHaveLength(1);
  expect(added[0]).toMatchObject({ t: 'Kind of Blue', a: 'Miles Davis', y: '1959', w: 'sci', dim: 'music', by: 'librarian' });
  expect(await page.evaluate(() => BOOKS.some(b => b.t === 'Kind of Blue' && b.album))).toBe(true);
  // The Curator was asked about the search, and told not to guess
  const prompt = (await page.evaluate(() => window.__samplePrompts))[0];
  expect(prompt).toContain('"kind of blue miles davis"');
  expect(prompt).toMatch(/Never guess/);
  // Closing it leaves the room ready to walk again, with the album on its shelf
  await page.evaluate(() => putBack());
  await expect.poll(() => page.evaluate(() => bookState)).toBe('walk');
  expect(await page.evaluate(() => !has3D || books3d.some(o => o.b.t === 'Kind of Blue'))).toBe(true);
  expect(errors).toEqual([]);
});

test('[REQ-100] when the Curator is not sure, nothing is added and it says so', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [{ found: false, reason: 'I do not know an album by that name.' }] });
  await search('blorptastic sounds');
  await page.locator('#catList [data-fetch]').click();
  await expect(page.locator('.cat-fetch-msg')).toContainText("couldn't find an album it is sure matches");
  await expect(page.locator('.cat-fetch-msg')).toContainText('I do not know an album by that name.');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('reading-room-additions-v1') || '[]'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('[REQ-100] an album already on the shelves is opened, not added twice', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [{ found: true, title: 'Hopes and Fears', artist: 'Keane', year: '2004', section: 'sf' }] });
  await search('keane debut');
  await page.locator('#catList [data-fetch]').click();
  await expect(page.locator('#bk-title')).toHaveText('Hopes and Fears', { timeout: 20_000 });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('reading-room-additions-v1') || '[]'))).toEqual([]);
  expect(errors).toEqual([]);
});

test('[REQ-100] without Claude on the page, the Curator explains it cannot fetch', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page);
  await search('kind of blue');
  await page.locator('#catList [data-fetch]').click();
  await expect(page.locator('.cat-fetch-msg')).toContainText("can't reach Claude");
  expect(errors).toEqual([]);
});

test('[REQ-100] the fetched album still opens when the room is busy (shelves moving, as on a slow phone)', async ({ page }) => {
  const { errors, search } = await openMusicSearch(page, { sample: [KIND_OF_BLUE, 'A fine record.'] });
  await page.evaluate(() => { sorting++; }); // the room stays busy, as if the shelves were still re-sorting
  await search('kind of blue');
  await page.locator('#catList [data-fetch]').click();
  await expect(page.locator('#bk-title')).toHaveText('Kind of Blue', { timeout: 20_000 });
  expect(errors).toEqual([]);
});
