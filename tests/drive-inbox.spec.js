// Unit tests for edit dates and new items in the Drive inbox (docs/plans/drive-master.md, docs/plans/drive-contract.md).
// The Apps Script part runs against a small stand-in for Google Drive. No browser, no network.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { render, parseFile } = require('../tools/drive-export/render');
const { sync, madeTime } = require('../tools/drive-export/sync');
const { CAT, DB } = require('./drive-contract-data');

const SCRIPT = fs.readFileSync(path.join(__dirname, '../tools/drive-export/apps-script.gs'), 'utf8');
const NAMES = { books: 'Books.md', music: 'Music.md', screen: 'TV and Films.md', games: 'Games.md' };
const clone = o => JSON.parse(JSON.stringify(o));
const before = render(CAT, DB, {}, { date: '2026-01-04' }).files;
const code = (room, id) => parseFile(before[room]).blocks.get(id).code;
const DUNE = code('books', 'c_dune');

// A stand-in for DriveApp: one Multimedia folder with an inbox. files: [{ name, text, created }]
function runScript(inboxFiles, now, appliedFiles = []) {
  const mk = (f, home) => { const o = { name: f.name, text: f.text, created: new Date(f.created || now), trashed: false, home };
    return Object.assign(o, { getName: () => o.name, setName: n => { o.name = n; }, getDateCreated: () => o.created, getMimeType: () => 'text/plain', setContent: t => { o.text = t; },
      getBlob: () => ({ getDataAsString: () => o.text }), setTrashed: () => { o.trashed = true; }, moveTo: d => { home.files = home.files.filter(x => x !== o); d.files.push(o); o.home = d; } }); };
  const iter = a => { let i = 0; return { hasNext: () => i < a.length, next: () => a[i++] }; };
  const folder = (name, subs = []) => { const d = { name, files: [], subs };
    return Object.assign(d, { getFiles: () => iter(d.files.filter(f => !f.trashed)), getFilesByName: n => iter(d.files.filter(f => !f.trashed && f.name === n)), getFoldersByName: n => iter(d.subs.filter(x => x.name === n)), createFolder: n => { const x = folder(n); d.subs.push(x); return x; } }); };
  const applied = folder('applied'), inbox = folder('_inbox', [applied]), root = folder('Multimedia', [inbox]);
  for (const [k, n] of Object.entries(NAMES)) root.files.push(mk({ name: n, text: before[k] }, root));
  inboxFiles.forEach(f => inbox.files.push(mk(f, inbox)));
  appliedFiles.forEach(f => applied.files.push(mk(f, applied)));
  class FixedDate extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return Date.parse(now); } }
  const ctx = vm.createContext({ Date: FixedDate, console: { log() {}, warn() {} }, MimeType: { GOOGLE_DOCS: 'gdoc' }, DriveApp: { getFolderById: () => root },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) }, Utilities: { formatDate: d => new Date(+d).toLocaleDateString('en-CA', { timeZone: 'Europe/London' }) } });
  vm.runInContext(SCRIPT + '\n;applyIncoming();', ctx);
  return { inbox: inbox.files, applied: applied.files, text: k => root.files.find(f => f.name === NAMES[k]).text };
}
const driveOf = r => ({ books: r.text('books'), music: r.text('music'), screen: r.text('screen'), games: r.text('games') });
const syncOf = (db, r, versions = {}) => sync(db, versions, driveOf(r), r.applied.map(f => ({ name: f.name, text: f.text })), CAT);

test.describe('[REQ-193] an edit counts from when it was made, however long it waited', () => {
  const late = [{ name: 'change late.txt', text: `${DUNE} | status: Reading now`, created: '2026-01-05T10:00:00Z' }];
  test('dates in the item use the day the edit was made; the Change log uses the day it was applied', () => {
    const r = runScript(late, '2026-01-09T08:00:00Z');
    const b = parseFile(r.text('books')).blocks.get('c_dune');
    expect([b.started, b['added to list']]).toEqual(['2026-01-05', '2026-01-02']);   // it was already on the list
    expect(r.text('books')).toMatch(/- 2026-01-09 \| voice edit \|/);
  });
  test('the room gets the same start date', () => {
    const { ops } = syncOf(clone(DB), runScript(late, '2026-01-09T08:00:00Z'));
    expect(ops.find(o => o.path === 'journey/c_dune').data).toMatchObject({ st: 'reading', started: '2026-01-05', upd: Date.parse('2026-01-05T10:00:00Z') });
  });
  test('an edit that waited does not undo something done in the room after it was made', () => {
    const db = clone(DB); db.journey.c_dune = { st: 'done', done: '2026-01-07', upd: Date.parse('2026-01-07T12:00:00Z') };
    const r = syncOf(db, runScript(late, '2026-01-09T08:00:00Z'));
    expect(r.ops.map(o => o.path)).toEqual(['state/drive-sync']);
    expect(r.report.skipped[0]).toMatch(/changed in the room since/);
  });
  test('[REQ-205] an edit that was applied but never filed is filed at the next run, so the room gets it', () => {
    const stuck = 'applied 2026-01-06T09:00:00.000Z made 2026-01-06T08:58:00.000Z change stuck.txt';
    const r = runScript([{ name: stuck, text: `${DUNE} | status: Reading now` }], '2026-01-06T09:05:00Z');
    expect(r.inbox).toHaveLength(0); expect(r.applied.map(f => f.name)).toEqual([stuck]);
  });
  test('two edits applied together: the one made later wins, in Drive and in the room', () => {
    const r = runScript([{ name: 'change b.txt', text: `${DUNE} | rating: 5`, created: '2026-01-06T10:00:00Z' }, { name: 'change a.txt', text: `${DUNE} | rating: 2`, created: '2026-01-05T10:00:00Z' }], '2026-01-09T08:00:00Z');
    expect(parseFile(r.text('books')).blocks.get('c_dune').rating).toBe('5/5');
    r.applied.reverse();
    expect(syncOf(clone(DB), r).ops.find(o => o.path === 'journey/c_dune').data.rate).toBe(5);
  });
  test('the sync time is when edits were applied, so a late edit is read once and not missed', () => {
    const db = clone(DB); db.state['drive-sync'] = { last: Date.parse('2026-01-08T07:41:00Z') };
    const r = runScript(late, '2026-01-09T08:00:00Z'), first = syncOf(db, r);
    expect(first.ops.find(o => o.path === 'state/drive-sync').data.last).toBe(Date.parse('2026-01-09T08:00:00Z'));
    db.state['drive-sync'] = { last: Date.parse('2026-01-09T08:00:00Z') };
    expect(syncOf(db, r).ops).toEqual([]);
  });
  test('names from before this change still work', () => {
    expect(madeTime('applied 2026-01-05T10:00:00.000Z change x.txt')).toBe(Date.parse('2026-01-05T10:00:00Z'));
  });
});

test.describe('[REQ-191] applied files are kept for 14 days after they were applied', () => {
  test('an edit that waited three weeks is kept until the room has read it; an old one is deleted', () => {
    const r = runScript([{ name: 'change slow.txt', text: `${DUNE} | rating: 3`, created: '2026-01-01T10:00:00Z' }], '2026-01-22T08:00:00Z',
      [{ name: 'applied 2026-01-05T10:00:00.000Z made 2026-01-05T09:00:00.000Z change old.txt', text: '', created: '2026-01-05T09:00:00Z' }]);
    expect(r.applied.filter(f => !f.trashed).map(f => f.name)).toEqual(['applied 2026-01-22T08:00:00.000Z made 2026-01-01T10:00:00.000Z change slow.txt']);
  });
});

test.describe('[REQ-194] [REQ-195] new items by voice', () => {
  const add = (line, name = 'add new.txt', db = clone(DB)) => { const r = runScript([{ name, text: line, created: '2026-01-05T10:00:00Z' }], '2026-01-05T10:03:00Z'); return { r, db, s: syncOf(db, r) }; };
  const FULL = 'NEW | room: Books | title: The Left Hand of Darkness | creator: Ursula K. Le Guin | year: 1969 | wing: science fiction | status: Reading now | owned: yes | notes: a gift';
  test('the full journey: inbox → room → next export, with a new ID and nothing else moved', () => {
    const { r, db, s } = add(FULL);
    expect(r.inbox).toHaveLength(0);
    expect(r.text('books')).toMatch(/voice edit \| new "The Left Hand of Darkness" \(gets its ID at the next export\) \| Claude chat/);
    const a = s.ops.find(o => o.path.startsWith('additions/'));
    expect(a.data).toMatchObject({ kind: 'book', dim: 'books', w: 'sf', t: 'The Left Hand of Darkness', a: 'Ursula K. Le Guin', y: '1969', note: 'a gift', by: 'you' });
    for (const o of s.ops) { const [c, id] = o.path.split('/'); db[c][id] = o.data; }
    const prev = Object.assign(driveOf(r), { overview: before.overview });
    const next = render(CAT, db, prev, { date: '2026-01-06' }).files, was = parseFile(before.books), now = parseFile(next.books);
    const b = [...now.blocks.values()].find(x => x.title === 'The Left Hand of Darkness');
    expect(b).toMatchObject({ code: before.overview.match(/next ids: (B-\d{4})/)[1], status: 'Reading now', started: '2026-01-05', owned: 'yes', notes: 'a gift', categories: 'Science Fiction > Favourites' });
    for (const [id, c] of was.ids) expect(now.ids.get(id)).toBe(c);
  });
  test('other names for the fields work, and a NEW line inside a change file is accepted too', () => {
    const { s } = add('NEW | category: Books | title: A Puzzle Book | author: Sam Example | notes: for the holidays', 'change new book.txt');
    expect(s.ops.find(o => o.path.startsWith('additions/')).data).toMatchObject({ t: 'A Puzzle Book', a: 'Sam Example', w: 'sci' });
  });
  test('every room takes new items', () => {
    for (const [room, dim] of [['Music', 'music'], ['TV and Films', 'screen'], ['Games', 'games']])
      expect(add(`NEW | room: ${room} | title: Something New`).s.ops[0].data.dim).toBe(dim);
  });
  test('unusable lines are refused, with the reason, and the file is marked rejected', () => {
    for (const [line, why] of [['NEW | room: Books', /needs a title/], ['NEW | title: No Room', /needs a room/], ['NEW | room: Books | title: X | wing: Cookery', /not a wing/],
      ['NEW | room: Books | title: X | status: maybe', /not a status/], ['NEW | room: Books | title: X | owned: perhaps', /not yes or no/], ['NEW | room: Books | title: X | link: javascript:alert(1)', /https/],
      ['NEW | room: Books | title: dune | creator: Frank Herbert', new RegExp(`already there as ${DUNE}`)]]) {
      const { r, s } = add(line);
      expect(r.inbox[0].name, line).toBe('rejected add new.txt');
      expect(s.ops).toEqual([]);
      const gs = vm.runInContext(SCRIPT + '\n;({ applyChangeFile })', vm.createContext({}));
      expect(gs.applyChangeFile({ 'Books.md': before.books }, line, '2026-01-05').skipped[0], line).toMatch(why);
    }
  });
  test('asking twice adds it once', () => {
    const r = runScript([1, 2].map(n => ({ name: `add ${n}.txt`, text: FULL, created: `2026-01-05T10:0${n}:00Z` })), '2026-01-05T10:05:00Z');
    const s = syncOf(clone(DB), r);
    expect(s.ops.filter(o => o.path.startsWith('additions/'))).toHaveLength(1);
    expect(s.report.skipped).toEqual(['new "The Left Hand of Darkness": already added']);
  });
  test('the same gift worded a little differently is still added once', () => {
    const say = (...lines) => syncOf(clone(DB), runScript(lines.map((text, n) => ({ name: `add ${n}.txt`, text, created: `2026-01-05T10:0${n}:00Z` })), '2026-01-05T10:05:00Z')).ops.filter(o => o.path.startsWith('additions/')).length;
    const A = 'NEW | room: Books | title: The Dispossessed';
    expect(say(A + ' | creator: Ursula K. Le Guin', A)).toBe(1);
    expect(say(A, A + '.')).toBe(1);
    expect(say(A + ' | creator: Ursula K. Le Guin', A + ' | creator: Someone Else')).toBe(2);
  });
  test('a new item can carry a rating', () => {
    const { r, s } = add('NEW | room: Books | title: A Short Book | status: Finished | rating: 4 stars');
    expect(r.inbox).toHaveLength(0);
    expect(s.ops.find(o => o.path.startsWith('journey/')).data).toMatchObject({ st: 'done', rate: 4, done: '2026-01-05' });
    expect(add('NEW | room: Books | title: A Short Book | rating: 9').r.inbox[0].name).toBe('rejected add new.txt');
  });
  test('titles without Latin letters get distinct ids', () => {
    const r = runScript(['三体', '流浪地球'].map((t, i) => ({ name: `add ${i}.txt`, text: `NEW | room: Books | title: ${t}`, created: '2026-01-05T10:00:00Z' })), '2026-01-05T10:05:00Z');
    expect(new Set(syncOf(clone(DB), r).ops.filter(o => o.path.startsWith('additions/')).map(o => o.path)).size).toBe(2);
  });
});

test.describe('[REQ-196] the shared sample files match what this repository does (docs/plans/drive-contract.md)', () => {
  const DIR = path.join(__dirname, 'fixtures/drive-contract');
  const files = Object.assign({}, NAMES, { overview: 'Overview.md' });
  // UPDATE_CONTRACT=1 npx playwright test tests/drive-inbox.spec.js rewrites them; tell the Jarvis side whenever they change.
  const same = (p, text) => { const f = path.join(DIR, p); if (process.env.UPDATE_CONTRACT) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); } expect(fs.readFileSync(f, 'utf8'), p).toBe(text); };
  test('before, after the inbox is applied, and after the next export', () => {
    const { INBOX, MADE, APPLIED } = require('./drive-contract-data');
    for (const [k, n] of Object.entries(files)) same(`before/${n}`, before[k]);
    for (const [n, t] of Object.entries(INBOX)) same(`before/_inbox/${n}`, t);
    const r = runScript(Object.entries(INBOX).map(([name, text]) => ({ name, text, created: MADE })), APPLIED);
    for (const [k, n] of Object.entries(NAMES)) same(`after/${n}`, r.text(k));
    const db = clone(DB), s = syncOf(db, r);
    for (const o of s.ops) { const [c, id] = o.path.split('/'); (db[c] = db[c] || {})[id] = o.data; }
    const next = render(CAT, db, Object.assign(driveOf(r), { overview: before.overview }), { date: '2026-01-08' }).files;
    for (const [k, n] of Object.entries(files)) same(`next/${n}`, next[k]);
    const items = set => Object.fromEntries(Object.keys(NAMES).flatMap(k => [...parseFile(set[k]).blocks.values()].map(({ code: c, ...f }) => [c, f])));
    same('expected.json', JSON.stringify({ made: MADE, applied: APPLIED, rejected: r.inbox.map(f => f.name), before: items(before), after: items(driveOf(r)), next: items(next) }, null, 1) + '\n');
  });
});
