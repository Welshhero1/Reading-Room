// Threads (REQ-150 to REQ-159): the pure rules in src/js/08c-threads-rules.js, then the place itself in the browser.
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { openApp } = require('./helpers');

const src = fs.readFileSync(path.join(__dirname, '../src/js/08c-threads-rules.js'), 'utf8');
const R = vm.runInContext(src + '\n;({ THREAD_DIMS, threadShape, threadProblems, threadValid, threadOrder, threadProgress, threadStatus, threadsClean, threadNoteClean, threadNotePrompt, threadColour })', vm.createContext({}));

// A small pretend catalogue for the rules.
const DIM = { b1: 'books', b2: 'books', a1: 'music', f1: 'screen', g1: 'games', g2: 'games' };
const ST = { b1: 'done', a1: 'doing', f1: 'want', g2: 'passed' };
const dimOf = id => DIM[id] || '', statusOf = id => ST[id] || 'none';
const T = (items, extra) => Object.assign({ id: 't1', kind: 'thread', title: 'First contact', note: '', items, by: 'you', created: 5 }, extra);

test.describe('[REQ-150] a thread is one book, one album, one film or series and one game from your catalogue', () => {
  test('four things, one from each room, is a thread', () => {
    expect(R.threadProblems(T(['b1', 'a1', 'f1', 'g1']), dimOf, statusOf)).toEqual([]);
    expect(R.threadValid(T(['g1', 'f1', 'a1', 'b1']), dimOf, statusOf)).toBe(true); // any order
  });
  test('two from one room, or a room missing, is not', () => {
    expect(R.threadProblems(T(['b1', 'b2', 'f1', 'g1']), dimOf, statusOf)).toEqual(['It has more than one book.', 'It needs an album.']);
    expect(R.threadValid(T(['b1', 'a1', 'f1']), dimOf, statusOf)).toBe(false);
    expect(R.threadValid(T(['b1', 'a1', 'f1', 'g1', 'g1']), dimOf, statusOf)).toBe(false);
  });
  test('an id that is not in the catalogue never slips through', () => {
    expect(R.threadProblems(T(['b1', 'a1', 'f1', 'nope']), dimOf, statusOf)[0]).toMatch("isn't in the Rotunda");
  });
  test('anything you passed on ("Not for me") is never in a thread', () => {
    expect(R.threadProblems(T(['b1', 'a1', 'f1', 'g2']), dimOf, statusOf)).toEqual(['It holds something you passed on.']);
  });
  test('it needs a theme; the saved shape is clean', () => {
    expect(R.threadValid(T(['b1', 'a1', 'f1', 'g1'], { title: '   ' }), dimOf, statusOf)).toBe(false);
    const s = R.threadShape(T(['b1', 'a1', 'f1', 'g1', 7], { title: '  Long   walks ', by: 'someone', kind: 'odd', noteBy: 'x', extra: 1 }));
    expect(s).toEqual({ id: 't1', kind: 'thread', title: 'Long walks', note: '', noteBy: '', items: ['b1', 'a1', 'f1', 'g1'], by: 'you', created: 5 });
    expect(R.threadOrder(['g1', 'f1', 'b1', 'a1'], dimOf)).toEqual(['b1', 'a1', 'f1', 'g1']);
  });
  test('the saved list drops unusable entries and keeps the newest first', () => {
    const L = R.threadsClean([T(['b1'], { id: 'old', created: 1 }), null, { id: 'x' }, T(['b1'], { id: 'new', created: 9 })]);
    expect(L.map(t => t.id)).toEqual(['new', 'old']);
    expect(R.threadsClean('nonsense')).toEqual([]);
  });
});

test.describe('[REQ-151] progress and status words', () => {
  test('"1 of 4 finished" counts only finished things', () => {
    expect(R.threadProgress(['b1', 'a1', 'f1', 'g1'], statusOf).text).toBe('1 of 4 finished');
  });
  test('each room says it in its own words, with a shape as well as a colour', () => {
    expect(R.threadStatus('books', 'done')).toEqual({ word: 'Read', glyph: 'fin' });
    expect(R.threadStatus('music', 'doing')).toEqual({ word: 'Listening', glyph: 'go' });
    expect(R.threadStatus('screen', 'want')).toEqual({ word: 'Want to watch', glyph: 'want' });
    expect(R.threadStatus('games', 'none')).toEqual({ word: 'Not yet', glyph: 'not' });
    expect(R.threadColour('t1')).toBe(R.threadColour('t1'));
  });
});

test.describe('[REQ-153] the Curator\'s note', () => {
  test('the prompt names only the four, from the catalogue', () => {
    const p = R.threadNotePrompt('First contact', [{ dim: 'books', t: 'Project Hail Mary', a: 'Andy Weir', y: '2021' }, { dim: 'games', t: 'Outer Wilds', a: 'Mobius', y: '2019' }]);
    expect(p).toContain('"First contact"');
    expect(p).toContain('- Book: Project Hail Mary by Andy Weir (2021)');
    expect(p).toContain('- Game: Outer Wilds');
    expect(p).toContain('British spelling');
  });
  test('the reply is tidied: no quotes, no runs of space, not too long', () => {
    expect(R.threadNoteClean('  "Four ways   of meeting a mind."  ')).toBe('Four ways of meeting a mind.');
    expect(R.threadNoteClean('word '.repeat(300)).length).toBeLessThanOrEqual(701);
    expect(R.threadNoteClean(undefined)).toBe('');
  });
});

// ---------- in the browser: one page load for the main journey ----------
test.describe('Threads in the app', () => {
  test.describe.configure({ mode: 'serial', timeout: 120_000 });
  let page, errors;
  const JOURNEY = { coint: { st: 'done', done: '2026-11-01', upd: 1 }, m_ein_div: { st: 'reading', upd: 1 } };
  const NOTE = 'Four ways of thinking alongside a machine, each one a little stranger than the last.';
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    ({ errors } = await openApp(page, { db: {}, sample: [NOTE, { throw: 'overloaded' }],
      local: { 'reading-room-dimension': 'books', 'reading-room-holo': 'off', 'reading-room-journey-v1': JOURNEY,
        'reading-room-taste-v1': { like: [], dislike: [{ id: 's_dn2', t: 'Dune: Part Two', a: 'Denis Villeneuve', w: 'sf', dim: 'screen' }] } } }));
    await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  });
  test.afterAll(async () => { await page.close(); });

  test('[REQ-151] Threads is a place in the menus and starts empty', async () => {
    await expect(page.locator('#morePop [data-place-open="threads"]')).toHaveText('🧵 Threads');
    await page.evaluate(() => placeOpen('threads'));
    await expect(page.locator('#threads h3')).toHaveText('No threads yet');
    await expect(page.locator('#threads')).toContainText('Thread this');
    await page.keyboard.press('Escape');
    await expect(page.locator('#threads')).toHaveCount(0);
  });

  test('[REQ-153] Thread this from the reader: name the theme, choose one from each room, the Curator writes the note, save', async () => {
    await page.evaluate(() => { window.__samplePrompts.length = 0; });
    const before = await page.evaluate(() => [localStorage.getItem('reading-room-journey-v1'), localStorage.getItem('reading-room-taste-v1')]);
    await page.evaluate(() => openFoundNow(BY_ID.coint));
    await page.locator('[data-thread-this]').first().click();
    await expect(page.locator('#threads')).toContainText('Starting from Co-Intelligence');
    await page.locator('#thTheme').fill('Thinking machines');
    await page.keyboard.press('Enter');
    await expect(page.locator('#threads .th-sh')).toHaveText('Thinking machines');
    await expect(page.locator('#threads .th-prow').first()).toContainText('Fixed');
    await expect(page.locator('[data-th="save"]')).toBeDisabled();
    for (const [dim, q, id] of [['music', 'Divenire', 'm_ein_div'], ['screen', 'Arrival', 's_arr'], ['games', 'Grand Theft', 'g_gta6']]) {
      await page.locator(`[data-th-swap="${dim}"]`).click();
      await page.locator('#thSearch').fill(q);
      await page.locator(`[data-th-pick="${id}"]`).click();
    }
    // never offers what you passed on
    await page.locator('[data-th-swap="screen"]').click();
    await page.locator('#thSearch').fill('Dune');
    expect(await page.evaluate(() => catStatus('s_dn2'))).toBe('passed'); // it is in the catalogue, passed on
    await expect(page.locator('#thResults')).toContainText('Dune'); // other Dune titles are still offered
    await expect(page.locator('[data-th-pick="s_dn2"]')).toHaveCount(0);
    await page.locator('[data-th-swap="screen"]').click();
    await expect(page.locator('.th-dnote p')).toHaveText(NOTE);
    expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(1);
    expect(await page.evaluate(() => window.__samplePrompts[0])).toContain('Arrival');
    await page.locator('[data-th="save"]').click();
    await expect(page.locator('#threads .th-ptitle')).toHaveText('Thinking machines');
    await expect(page.locator('#threads .th-psub')).toContainText('1 of 4 finished');
    await expect(page.locator('#threads .th-note')).toContainText(NOTE);
    await expect(page.locator('#threads .th-irow')).toHaveCount(4);
    await expect(page.locator('#threads .th-irow').nth(0)).toContainText('Read');
    await expect(page.locator('#threads .th-irow').nth(1)).toContainText('Listening');
    // saved to the account and in this browser, as one small document
    await expect.poll(() => page.evaluate(() => (window.__fakeDb.state && window.__fakeDb.state.threads || { list: [] }).list.length)).toBe(1);
    const saved = await page.evaluate(() => [window.__fakeDb.state.threads.list[0], JSON.parse(localStorage.getItem('rotunda-threads-v1')).list.length]);
    expect(saved[0]).toMatchObject({ kind: 'thread', title: 'Thinking machines', note: NOTE, noteBy: 'curator', by: 'you', items: ['coint', 'm_ein_div', 's_arr', 'g_gta6'] });
    expect(saved[1]).toBe(1);
    // nothing in the journey or the shelves changed
    expect(await page.evaluate(() => [localStorage.getItem('reading-room-journey-v1'), localStorage.getItem('reading-room-taste-v1')])).toEqual(before);
  });

  test('[REQ-152] the home shows the card; a row opens the item in its own room', async () => {
    await page.locator('[data-th="home"]').click();
    const card = page.locator('#threads .th-card');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Thinking machines');
    await expect(card).toContainText('1 of 4 finished');
    await expect(card.locator('.th-chip')).toHaveText(['Read', 'Listening', 'Not yet', 'Not yet']);
    await card.click();
    await page.evaluate(() => { window.__went = []; goRoom = r => window.__went.push(r); });
    await page.locator('[data-th-item="s_arr"]').click();
    expect(await page.evaluate(() => [window.__went, JSON.parse(localStorage.getItem('rotunda-open-on-arrival')).id])).toEqual([['screen'], 's_arr']);
    expect(await page.evaluate(() => window.__placeOpen)).toBe(null);
    await page.evaluate(() => localStorage.removeItem('rotunda-open-on-arrival'));
  });

  test('[REQ-154] the ⋯ menu renames, edits the note and deletes (after a second tap)', async () => {
    await page.evaluate(() => placeOpen('threads'));
    await expect(page.locator('.th-ptitle')).toHaveText('Thinking machines'); // back on the thread you left from
    await page.locator('[data-th="menu"]').click();
    await page.locator('[data-th="rename"]').click();
    await page.locator('#thTitleIn').fill('Minds like ours');
    await page.locator('[data-th="savetitle"]').click();
    await expect(page.locator('.th-ptitle')).toHaveText('Minds like ours');
    await page.locator('[data-th="menu"]').click();
    await page.locator('[data-th="editnote"]').click();
    await page.locator('#thNoteIn').fill('My own words.');
    await page.locator('[data-th="savenote"]').click();
    await expect(page.locator('.th-note')).toContainText('My own words.');
    await expect(page.locator('.th-nl')).toContainText('· you');
    await expect.poll(() => page.evaluate(() => window.__fakeDb.state.threads.list[0].title)).toBe('Minds like ours');
    await page.locator('[data-th="menu"]').click();
    await page.locator('[data-th="delete"]').click();
    await expect(page.locator('[data-th="delete"]')).toHaveText('Tap again to delete');
    await expect(page.locator('.th-ptitle')).toBeVisible(); // not yet
    await page.locator('[data-th="delete"]').click();
    await expect(page.locator('#threads h3')).toHaveText('No threads yet');
    await expect.poll(() => page.evaluate(() => window.__fakeDb.state.threads.list.length)).toBe(0);
  });

  test('[REQ-155] when the Curator is unavailable the thread still saves, with "No note yet"', async () => {
    await page.locator('[data-th="new"]').click();
    await page.locator('#thTheme').fill('Quiet hours');
    await page.locator('[data-th="next"]').click();
    for (const [dim, q, id] of [['books', 'Co-Intelligence', 'coint'], ['music', 'Divenire', 'm_ein_div'], ['screen', 'Arrival', 's_arr'], ['games', 'Grand Theft', 'g_gta6']]) {
      await page.locator(`[data-th-swap="${dim}"]`).click();
      await page.locator('#thSearch').fill(q);
      await page.locator(`[data-th-pick="${id}"]`).click();
    }
    await expect(page.locator('.th-dnote')).toContainText('No note yet');
    await page.locator('[data-th="save"]').click();
    await expect(page.locator('.th-note')).toContainText('No note yet');
    await expect.poll(() => page.evaluate(() => window.__fakeDb.state.threads.list.map(t => [t.title, t.note]))).toEqual([['Quiet hours', '']]);
    expect(errors).toEqual([]);
  });
});

test('[REQ-156] threads saved on another device show here, and unknown items are shown gently', async ({ page }) => {
  const list = [{ id: 'tx', kind: 'thread', title: 'From the laptop', note: 'Saved elsewhere.', noteBy: 'curator', items: ['coint', 'm_ein_div', 's_arr', 'g_gone'], by: 'you', created: 1765000000000 }];
  const { errors } = await openApp(page, { db: { state: { threads: { list, upd: Date.now() } } }, local: { 'reading-room-dimension': 'music' } });
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await expect.poll(() => page.evaluate(() => TH.list.length), { timeout: 30_000 }).toBe(1);
  await page.evaluate(() => placeOpen('threads'));
  await page.locator('#threads .th-card').click();
  await expect(page.locator('.th-ptitle')).toHaveText('From the laptop');
  await expect(page.locator('.th-irow.gone')).toHaveText('No longer in the Rotunda');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('rotunda-threads-v1'))).list[0].id).toBe('tx');
  expect(errors).toEqual([]);
});
