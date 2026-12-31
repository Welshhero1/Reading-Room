// Threads (REQ-150 to REQ-159): the pure rules in src/js/08c-threads-rules.js, then the place itself in the browser.
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');
const { openApp } = require('./helpers');

const src = fs.readFileSync(path.join(__dirname, '../src/js/08c-threads-rules.js'), 'utf8');
const R = vm.runInContext(src + '\n;({ THREAD_DIMS, threadShape, threadProblems, threadValid, threadOrder, threadProgress, threadStatus, threadsClean, threadNoteClean, threadNotePrompt, threadColour, threadWeek, threadCandidates, threadProposalPrompt, threadProposalsParse, threadThemePrompt, threadThemesParse, threadWeekClean, threadPropsShown, threadShortTitle })', vm.createContext({}));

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
  const THEMES = { themes: [{ title: 'Minds at work', line: 'x' }] };
  const NOTE = 'Four ways of thinking alongside a machine, each one a little stranger than the last.';
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    ({ errors } = await openApp(page, { db: {}, sample: [THEMES, NOTE, { throw: 'overloaded' }, { throw: 'overloaded' }, { throw: 'overloaded' }],
      local: { 'reading-room-dimension': 'books', 'reading-room-holo': 'off', 'reading-room-journey-v1': JOURNEY,
        'reading-room-taste-v1': { like: [], dislike: [{ id: 's_dn2', t: 'Dune: Part Two', a: 'Denis Villeneuve', w: 'sf', dim: 'screen' }] } } }));
    await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  });
  test.afterAll(async () => { await page.close(); });

  test('[REQ-151] Threads is a place in the menus and starts empty', async () => {
    await expect(page.locator('#morePop [data-place-open="threads"]')).toHaveCount(0); // out of the menus since 31 Dec (REQ-220)
    await page.evaluate(() => placeOpen('threads'));
    await expect(page.locator('#threads h3')).toHaveText('No threads yet');
    await expect(page.locator('#threads')).toContainText('choose a theme and one thing from each room');
    await page.keyboard.press('Escape');
    await expect(page.locator('#threads')).toHaveCount(0);
  });

  test('[REQ-153] Thread this from the reader: name the theme, choose one from each room, the Curator writes the note, save', async () => {
    await page.evaluate(() => { window.__samplePrompts.length = 0; });
    const before = await page.evaluate(() => [localStorage.getItem('reading-room-journey-v1'), localStorage.getItem('reading-room-taste-v1')]);
    await page.evaluate(() => openFoundNow(BY_ID.coint));
    await expect(page.locator('#reader')).toBeVisible();
    await expect(page.locator('[data-thread-this]')).toHaveCount(0); // the button is gone (REQ-220); the flow behind it is kept
    await page.evaluate(() => threadThis('coint'));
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
    expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(2); // theme ideas, then the note
    expect(await page.evaluate(() => window.__samplePrompts[1])).toContain('Arrival');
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
    await page.evaluate(() => thAskProps(2)); // asked by hand (REQ-220), and it fails
    await expect(page.locator('#threads .th-rest')).toContainText('The Curator is resting just now'); // the week's proposals failed: calm, nothing made up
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

// ---------- slice 2: the Curator proposes threads ----------
const E = (id, dim, t) => ({ id, dim, t, a: 'Maker', y: '2020' });
const SHELF = [E('b1', 'books', 'Book One'), E('b2', 'books', 'Book Two'), E('a1', 'music', 'Album One'), E('f1', 'screen', 'Film One'),
  E('g1', 'games', 'Game One'), E('g2', 'games', 'Game Passed')];
const P = (o) => Object.assign({ title: 'Long walks', note: 'Four journeys.', book: 'b1', album: 'a1', screen: 'f1', game: 'g1' }, o);

test.describe('[REQ-157] the Curator proposes threads only from your own shelves', () => {
  test('a new week (and so a new pair) begins each Monday', () => {
    expect(R.threadWeek(new Date(2026, 11, 13))).toBe('2026-W50'); // Sunday
    expect(R.threadWeek(new Date(2026, 11, 14))).toBe('2026-W51'); // Monday
    expect(R.threadWeek(new Date(2027, 0, 1))).toBe('2026-W53');
  });
  test('the prompt lists your shelves by id and never anything you passed on', () => {
    const c = R.threadCandidates(SHELF, statusOf, [], '2026-W51');
    expect(c.games.map(e => e.id)).toEqual(['g1']);
    const p = R.threadProposalPrompt(c, 2, ['First contact']);
    expect(p).toContain('b1 | Book One | Maker | 2020');
    expect(p).toContain('Propose 2 threads');
    expect(p).toContain('"First contact"');
    expect(p).not.toContain('g2');
    expect(p).not.toContain('Game Passed');
  });
  test('things already on a thread are left out while the room has enough others; what you know comes first', () => {
    const many = ['x1', 'x2', 'x3', 'x4', 'x5'].map(id => E(id, 'books', id));
    expect(R.threadCandidates(many, statusOf, ['x1'], 'w').books.map(e => e.id)).not.toContain('x1');
    expect(R.threadCandidates(SHELF, statusOf, ['b1'], 'w').books.map(e => e.id)).toEqual(['b1', 'b2']); // too few others: kept, known first
  });
  test('the reply is checked strictly: an unknown id, the wrong room or a passed item drops that proposal', () => {
    const reply = JSON.stringify({ threads: [P({ book: 'nope' }), P({ album: 'f1' }), P({ game: 'g2' }), P({ title: '' }), P({ title: '"Kept"' }), P({ title: 'Twice' })] });
    const got = R.threadProposalsParse('Here you are: ' + reply, dimOf, statusOf, 3, '2026-W51');
    expect(got).toEqual([{ id: got[0].id, title: 'Kept', note: 'Four journeys.', items: ['b1', 'a1', 'f1', 'g1'] }]); // the same four twice count once
    expect(R.threadProposalsParse('not json', dimOf, statusOf, 2)).toEqual([]);
    expect(R.threadProposalsParse(JSON.stringify({ threads: [P(), P({ book: 'b2' }), P({ book: 'b2', title: 'x' })] }), dimOf, statusOf, 2).length).toBe(2);
  });
  test('only ids are kept, so titles shown come from the catalogue, not the Curator\'s text', () => {
    const [p] = R.threadProposalsParse(JSON.stringify({ threads: [P({ book_title: 'An Invented Book' })] }), dimOf, statusOf, 2, 'w');
    expect(JSON.stringify(p)).not.toContain('Invented');
    expect(Object.keys(p)).toEqual(['id', 'title', 'note', 'items']);
  });
  test('a week\'s saved proposals: another week\'s are dropped; hidden, kept and since-passed ones are not shown', () => {
    const doc = { week: '2026-W51', props: [{ id: 'p1', title: 'A', note: '', items: ['b1', 'a1', 'f1', 'g1'] }, { id: 'p2', title: 'B', note: '', items: ['b2', 'a1', 'f1', 'g1'] },
      { id: 'p3', title: 'C', note: '', items: ['b1', 'a1', 'f1', 'g2'] }, { id: 'p4', title: 'D', items: ['b1'] }], hidden: ['p2'], kept: [], upd: 3 };
    expect(R.threadWeekClean(doc, '2026-W52').props).toEqual([]);
    const W = R.threadWeekClean(doc, '2026-W51');
    expect(W.props.map(p => p.id)).toEqual(['p1', 'p2', 'p3']);
    expect(R.threadPropsShown(W, dimOf, statusOf).map(p => p.id)).toEqual(['p1']);
  });
});

test.describe('[REQ-158] three theme ideas for step 1', () => {
  test('the prompt starts from the item; the reply gives at most three distinct themes', () => {
    expect(R.threadThemePrompt(E('f1', 'screen', 'Arrival'), [])).toContain('"Arrival"');
    const t = R.threadThemesParse('{"themes":[{"title":"Second chances","line":"One more go."},{"title":"second chances"},{"title":"London after dark"},{"title":""},{"title":"Spies"},{"title":"Four"}]}');
    expect(t).toEqual([{ title: 'Second chances', line: 'One more go.' }, { title: 'London after dark', line: '' }, { title: 'Spies', line: '' }]);
    expect(R.threadThemesParse('sorry')).toEqual([]);
  });
});

test.describe('[REQ-157] compact title lines cut a long title at its colon', () => {
  test('a long title keeps what comes before the colon; short ones and odd ones stay whole', () => {
    expect(R.threadShortTitle('AI Snake Oil: What Artificial Intelligence Can Do, What It Can\'t, and How to Tell the Difference')).toBe('AI Snake Oil');
    expect(R.threadShortTitle('Nexus: A Brief History of Information Networks from the Stone Age to AI')).toBe('Nexus');
    expect(R.threadShortTitle('Dune: Part Two')).toBe('Dune: Part Two'); // short enough to keep whole
    expect(R.threadShortTitle('The Hitchhiker\'s Guide to the Galaxy')).toBe('The Hitchhiker\'s Guide to the Galaxy'); // no colon
    expect(R.threadShortTitle(': a title that begins with a colon and goes on')).toBe(': a title that begins with a colon and goes on');
    expect(R.threadShortTitle('  Spaced   out:  a   long subtitle here  ')).toBe('Spaced out');
    expect(R.threadShortTitle(null)).toBe('');
  });
});

test.describe('[REQ-157] proposals in the app', () => {
  test.describe.configure({ mode: 'serial', timeout: 120_000 });
  let page, errors;
  const MON = new Date('2026-12-14T10:00:00');
  const MINE = [{ id: 'tm', kind: 'thread', title: 'Thinking machines', note: '', noteBy: '', items: ['coint', 'm_ein_div', 's_arr', 'g_gta6'], by: 'you', created: 1 }];
  const JOURNEY = { nexus: { st: 'done', done: '2026-11-01', upd: 1 } };
  const PROPS = { threads: [
    { title: 'Networks of minds', note: 'Four ways information shapes us.', book: 'nexus', album: 'm_ein_mat', screen: 's_exm', game: 'g_civ7' },
    { title: 'Passed on', note: 'x', book: 'anyone', album: 'm_ein_tl', screen: 's_dn2', game: 'g_cs' }, // holds a passed film: dropped
    { title: 'Building worlds', note: 'Patient building, near and far.', book: 'snake', album: 'm_ein_sp', screen: 's_int', game: 'g_sat' }] };
  const before = () => page.evaluate(() => [localStorage.getItem('reading-room-journey-v1'), localStorage.getItem('reading-room-taste-v1')]);
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.clock.setFixedTime(MON);
    ({ errors } = await openApp(page, { db: {}, sample: [PROPS],
      local: { 'reading-room-dimension': 'books', 'reading-room-holo': 'off', 'reading-room-journey-v1': JOURNEY, 'rotunda-threads-v1': { list: MINE, upd: 1 },
        'reading-room-taste-v1': { like: [], dislike: [{ id: 's_dn2', t: 'Dune: Part Two', a: 'Denis Villeneuve', w: 'sf', dim: 'screen' }] } } }));
    await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  });
  test.afterAll(async () => { await page.close(); });

  test('this week\'s pair appear under Your threads, dashed and cyan, titles from the catalogue; the prompt holds nothing passed', async () => {
    const was = await before();
    await page.evaluate(() => placeOpen('threads'));
    await expect(page.locator('#threads .th-card')).toHaveCount(1);
    expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0); // nothing is asked unbidden (REQ-220)
    await page.evaluate(() => thAskProps(2));
    await expect(page.locator('#threads .th-sec.cur')).toHaveText('From the Curator · 2 this week');
    const cards = page.locator('#threads .th-prop');
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(0)).toContainText('Networks of minds');
    await expect(cards.nth(0).locator('.th-pnote')).toHaveText('Four ways information shapes us.');
    await expect(cards.nth(0).locator('.th-pnames [aria-hidden]')).toHaveText(/^Nexus · .+ · Ex Machina · .+$/); // cut at the colon
    await expect(cards.nth(0).locator('.th-pnames .sr')).toContainText('Nexus: A Brief History of Information Networks'); // in full for screen readers
    await expect(cards.nth(0).locator('.th-pnames .sr')).toContainText('Ex Machina');
    expect(await cards.nth(0).evaluate(el => getComputedStyle(el).borderTopStyle)).toBe('dashed');
    const prompts = await page.evaluate(() => window.__samplePrompts);
    expect(prompts.length).toBe(1);
    expect(prompts[0]).not.toContain('s_dn2');
    expect(prompts[0]).toContain('nexus | Nexus');
    // cached for the week, in the account and here: closing and opening again asks nothing new
    await expect.poll(() => page.evaluate(() => (window.__fakeDb.state && window.__fakeDb.state['threads-week'] || {}).week)).toBe('2026-W51');
    await page.keyboard.press('Escape');
    await page.evaluate(() => placeOpen('threads'));
    await expect(page.locator('#threads .th-prop')).toHaveCount(2);
    expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(1);
    expect(await before()).toEqual(was);
  });

  test('Not now hides a proposal for the week; Keep makes it one of your threads, made by the Curator', async () => {
    const was = await before();
    await page.locator('#threads .th-prop').nth(1).locator('[data-th-notnow]').click();
    await expect(page.locator('#threads .th-prop')).toHaveCount(1);
    await expect(page.locator('#threads .th-sec.cur')).toHaveText('From the Curator · 1 this week');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('rotunda-threads-week-v1')).hidden.length)).toBe(1);
    expect(await page.evaluate(() => TH.list.length)).toBe(1); // nothing kept yet
    expect(await before()).toEqual(was);
    await page.locator('#threads [data-th-keep]').click();
    await expect(page.locator('#threads .th-prop')).toHaveCount(0);
    await expect(page.locator('#threads .th-card')).toHaveCount(2);
    await expect(page.locator('#threads .th-card').first()).toContainText('Networks of minds');
    await expect.poll(() => page.evaluate(() => (window.__fakeDb.state.threads || { list: [] }).list.length)).toBe(2);
    expect(await page.evaluate(() => window.__fakeDb.state.threads.list[0])).toMatchObject({ title: 'Networks of minds', by: 'curator', noteBy: 'curator',
      note: 'Four ways information shapes us.', items: ['nexus', 'm_ein_mat', 's_exm', 'g_civ7'] });
    expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(1); // no new call
    expect(await before()).toEqual(was); // keeping a thread never changes the journey or the shelves
    expect(errors).toEqual([]);
  });

  test('a fresh visit the same week asks nothing new: the week\'s proposals come from storage', async () => {
    await page.reload();
    await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
    await page.evaluate(() => placeOpen('threads'));
    await expect(page.locator('#threads .th-card')).toHaveCount(1); // the seeded thread (storage is seeded again on reload)
    await expect(page.locator('#threads .th-rest')).toHaveCount(0);
    expect(await page.evaluate(() => [window.__samplePrompts.length, TH.wk.week, TH.wk.props.length])).toEqual([0, '2026-W51', 2]);
  });
});

test('[REQ-157] [REQ-158] from empty: Ask the Curator for three, and three theme ideas in step 1', async ({ page }) => {
  const THREE = { threads: [
    { title: 'One', note: 'a', book: 'nexus', album: 'm_ein_mat', screen: 's_exm', game: 'g_civ7' },
    { title: 'Two', note: 'b', book: 'snake', album: 'm_ein_sp', screen: 's_int', game: 'g_sat' },
    { title: 'Three', note: 'c', book: 'coint', album: 'm_ein_div', screen: 's_arr', game: 'g_cs' }] };
  const THEMES = { themes: [{ title: 'Second chances', line: 'One more go.' }, { title: 'London after dark' }, { title: 'Spies at the end of their tether' }] };
  const { errors } = await openApp(page, { db: {}, sample: [THREE, THEMES], local: { 'reading-room-dimension': 'books', 'reading-room-holo': 'off' } });
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await page.evaluate(() => placeOpen('threads'));
  await expect(page.locator('#threads h3')).toHaveText('No threads yet');
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0); // with no threads, nothing is asked until you ask
  await page.locator('[data-th="ask3"]').click();
  await expect(page.locator('#threads .th-prop')).toHaveCount(3);
  await expect(page.locator('#threads .th-sec.cur')).toHaveText('From the Curator · 3 this week');
  await expect(page.locator('[data-th="ask3"]')).toHaveCount(0); // hidden while proposals are showing
  await expect(page.locator('#threads .th-empty [data-th="new"]')).toBeVisible();
  expect(await page.evaluate(() => window.__samplePrompts[0])).toContain('Propose 3 threads');
  await page.locator('[data-th="new"]').click();
  await expect(page.locator('#threads .th-opt')).toHaveCount(3);
  await expect(page.locator('#threads .th-opt').first()).toContainText('Second chances');
  await expect(page.locator('[data-th="next"]')).toBeDisabled();
  await page.locator('#threads .th-opt').nth(1).click();
  await expect(page.locator('#threads .th-opt').nth(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#thTheme')).toHaveValue('London after dark');
  await page.locator('#thTheme').fill('My own theme'); // typing your own replaces the choice
  await expect(page.locator('#threads .th-opt').nth(1)).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#threads .th-opt').nth(0).click();
  await page.locator('[data-th="next"]').click();
  await expect(page.locator('#threads .th-sh')).toHaveText('Second chances');
  expect(errors).toEqual([]);
});

test('[REQ-159] when the Curator fails: what is stored still shows, the resting line, nothing invented', async ({ page }) => {
  const now = new Date('2026-12-16T10:00:00');
  await page.clock.setFixedTime(now);
  const week = { week: '2026-W51', props: [{ id: 'pz', title: 'Stored this week', note: 'Kept from Monday.', items: ['nexus', 'm_ein_mat', 's_exm', 'g_civ7'] }], hidden: [], kept: [], upd: 5 };
  const { errors } = await openApp(page, { db: {}, sample: [{ throw: 'overloaded' }, 'not json at all', { throw: 'overloaded' }],
    local: { 'reading-room-dimension': 'books', 'reading-room-holo': 'off', 'rotunda-threads-week-v1': week } });
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await page.evaluate(() => placeOpen('threads'));
  await expect(page.locator('#threads .th-prop')).toContainText('Stored this week'); // from browser storage, no call
  expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(0);
  await expect(page.locator('[data-th="ask3"]')).toHaveCount(0); // hidden while a proposal is showing
  await page.evaluate(() => thAskProps(3)); // fails
  await expect(page.locator('#threads .th-rest')).toHaveCount(0); // the stored one still shows instead
  await expect(page.locator('#threads .th-prop')).toHaveCount(1);
  await page.locator('[data-th-notnow]').click();
  await expect(page.locator('[data-th="ask3"]')).toBeVisible(); // back once none are showing and there are still no threads
  await page.locator('[data-th="ask3"]').click(); // a reply that is not usable
  await expect(page.locator('#threads .th-rest')).toContainText('The Curator is resting just now');
  await expect(page.locator('#threads .th-rest')).toContainText('Starting a thread still works: choose the four yourself, and the note can wait until later.');
  await expect(page.locator('#threads .th-prop')).toHaveCount(0);
  await page.locator('[data-th="new"]').click(); // theme ideas fail too: name it yourself
  await expect(page.locator('#threads .th-crest')).toHaveText('The Curator is resting: name the theme yourself.');
  await expect(page.locator('#threads .th-opt')).toHaveCount(0);
  expect(errors).toEqual([]);
});
