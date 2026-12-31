// Unit tests for Part 2, the Drive files as the master copy (docs/plans/drive-master.md). No browser, no network.
// The Apps Script's pure functions are loaded from tools/drive-export/apps-script.gs, as Apps Script would run them.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { loadCatalogue } = require('../tools/drive-export/load-catalogue');
const { render, parseFile, STATUS_WORDS } = require('../tools/drive-export/render');
const { sync } = require('../tools/drive-export/sync');

const GS = vm.runInContext(fs.readFileSync(path.join(__dirname, '../tools/drive-export/apps-script.gs'), 'utf8') +
  '\n;({ parseChanges, applyChange, applyChangeFile, check, statusKey, STATUS_WORDS })', vm.createContext({}));
const CAT = loadCatalogue();
const DAY = '2026-12-22';
const T0 = Date.parse('2026-12-22T09:00:00Z');
const baseDb = () => ({
  journey: { coint: { st: 'reading', upd: Date.parse('2026-12-20') } },
  state: { owned: { map: {} }, taste: { like: [], dislike: [], hidden: [] } },
  additions: { a1: { t: 'My Own Book', a: 'Me', dim: 'books', kind: 'book', w: 'sf', note: 'from a friend', added: 1 } },
  refresh: {}, notebooks: {},
});
const exportOf = (db, prev = {}, date = '2026-12-21') => render(CAT, db, prev, { date }).files;
const files = exportOf(baseDb());
const code = (room, appId) => parseFile(files[room]).blocks.get(appId).code;
const block = (text, appId) => parseFile(text).blocks.get(appId);
const roomFiles = f => ({ 'Books.md': f.books, 'Music.md': f.music, 'TV and Films.md': f.screen, 'Games.md': f.games });
const C = code('books', 'canticle');

test.describe('[REQ-183] change files: one change per line, only the allowed fields and values', () => {
  test('lines are read; comments and blanks are skipped; anything else is reported', () => {
    const r = GS.parseChanges(`# from a chat\n\nB-0001 | status: Finished\nb-0002|rating:4/5\nmark it done please`);
    expect(r.changes).toEqual([{ code: 'B-0001', field: 'status', value: 'Finished' }, { code: 'B-0002', field: 'rating', value: '4/5' }]);
    expect(r.problems).toHaveLength(1);
  });
  test('status accepts the room\'s own words from any room and plain words', () => {
    for (const w of ['Finished', 'watched', 'done', 'completed']) expect(GS.statusKey(w)).toBe('done');
    for (const w of ['Listening', 'in progress', 'Playing']) expect(GS.statusKey(w)).toBe('reading');
    for (const w of ['Want to hear', 'want', 'wishlist']) expect(GS.statusKey(w)).toBe('want');
    expect(GS.statusKey('not started')).toBe('none');
    expect(GS.statusKey('maybe')).toBe('');
  });
  test('the Apps Script uses the same status words as the export', () => {
    expect(GS.STATUS_WORDS.B).toEqual(STATUS_WORDS.books);
    expect(GS.STATUS_WORDS.M).toEqual(STATUS_WORDS.music);
    expect(GS.STATUS_WORDS.T).toEqual(STATUS_WORDS.screen);
    expect(GS.STATUS_WORDS.G).toEqual(STATUS_WORDS.games);
  });
  test('IDs, titles and categories cannot be changed, and bad values are refused', () => {
    for (const [field, value] of [['categories', 'X'], ['id', 'x'], ['rating', '7'], ['owned', 'maybe'], ['finished', 'yesterday'], ['status', 'meh']])
      expect(GS.applyChange(files.books, { code: C, field, value }, DAY).error, field).toBeTruthy();
    expect(GS.applyChange(files.books, { code: 'B-9999', field: 'status', value: 'Finished' }, DAY).error).toMatch(/no such item/);
  });
  test('owned cannot be set on a whole series', () => {
    const s = code('books', CAT.series[0].id);
    expect(GS.applyChange(files.books, { code: s, field: 'owned', value: 'yes' }, DAY).error).toMatch(/series/);
  });
});

test.describe('[REQ-184] [REQ-185] a voice edit is applied to the item in place, with a Change log line', () => {
  test('status Finished in the room\'s words, with the side fields the room would set', () => {
    const r = GS.applyChangeFile(roomFiles(files), `${C} | status: done\n${C} | rating: 4 stars\n${C} | notes: Loved it`, DAY);
    const b = block(r.files['Books.md'], 'canticle');
    expect([b.status, b['on my list'], b.finished, b.rating, b.notes]).toEqual(['Finished', 'no', DAY, '4/5', 'Loved it']);
    expect(r.files['Books.md']).toMatch(new RegExp(`- ${DAY} \\| voice edit \\| ${C} status → Finished; ${C} rating → 4/5; ${C} notes → Loved it \\| Claude chat\\n$`));
    expect(r.files['Music.md']).toBe(files.music);
  });
  test('in progress fills started and puts it on my list; not started clears them', () => {
    const m = code('music', CAT.music.albums[0].id);
    let r = GS.applyChangeFile(roomFiles(files), `${m} | status: in progress`, DAY);
    let b = block(r.files['Music.md'], CAT.music.albums[0].id);
    expect([b.status, b['on my list'], b['added to list'], b.started]).toEqual(['Listening', 'yes', DAY, DAY]);
    r = GS.applyChangeFile(r.files, `${m} | status: not started`, DAY);
    b = block(r.files['Music.md'], CAT.music.albums[0].id);
    expect([b.status, b['on my list'], b['added to list']]).toEqual(['not started', 'no', '']);
  });
  test('only the one item changes; every other line of the file stays as it was', () => {
    const r = GS.applyChangeFile(roomFiles(files), `${C} | rating: 5`, DAY);
    const before = files.books.split('\n'), after = r.files['Books.md'].split('\n');
    const diff = after.filter((l, i) => l !== before[i]);
    expect(diff[0]).toBe('- rating: 5/5');
    expect(diff.slice(1).every(l => l.includes('voice edit') || l === '')).toBe(true);
  });
  test('good lines are applied and bad ones are named in the log line', () => {
    const r = GS.applyChangeFile(roomFiles(files), `${C} | rating: 3\nB-9999 | status: Finished`, DAY);
    expect(r.done).toHaveLength(1);
    expect(r.files['Books.md']).toMatch(/\(skipped: B-9999: no such item\)/);
  });
  test('a file with nothing usable changes nothing', () => {
    const r = GS.applyChangeFile(roomFiles(files), 'please mark it as read', DAY);
    expect(r.done).toHaveLength(0);
    expect(r.files['Books.md']).toBe(files.books);
  });
});

test.describe('[REQ-186] an export never overwrites a newer voice edit', () => {
  test('an export made before the edit lacks its Change log line, so the check refuses it', () => {
    const edited = GS.applyChangeFile(roomFiles(files), `${C} | rating: 2`, DAY).files['Books.md'];
    const stale = exportOf(Object.assign(baseDb(), { journey: { coint: { st: 'done', done: DAY, upd: T0 } } }), files, DAY).books;
    expect(GS.check(stale, edited)).toMatch(/drop 1 change log line/);
  });
});

test.describe('[REQ-187] [REQ-188] [REQ-189] voice edits reach the room, newest change winning', () => {
  const appliedName = t => `applied ${new Date(t).toISOString()} change test.txt`;
  test('the full round trip: edit in Drive → database writes → the next export matches Drive and passes the check', () => {
    const db = baseDb();
    const change = `${C} | status: Finished\n${C} | rating: 4\n${code('books', 'u_a1')} | notes: from a friend / a gift\n${code('books', 'nexus')} | owned: yes\n${code('books', 'coint')} | liked: not for me`;
    const drive = GS.applyChangeFile(roomFiles(files), change, DAY).files;
    const dFiles = { books: drive['Books.md'], music: drive['Music.md'], screen: drive['TV and Films.md'], games: drive['Games.md'] };
    const { ops, report } = sync(db, {}, dFiles, [{ name: appliedName(T0), text: change }], CAT);
    expect(report.skipped).toEqual([]);
    const byPath = Object.fromEntries(ops.map(o => [o.path, o]));
    expect(byPath['journey/canticle'].data).toMatchObject({ st: 'done', done: DAY, rate: 4, upd: T0 });
    expect(byPath['journey/u_a1'].data.note).toBe('a gift');
    expect(byPath['state/owned'].data.map.nexus).toBe(true);
    expect(byPath['state/taste'].data.dislike).toEqual([expect.objectContaining({ id: 'coint', dim: 'books', w: 'ai' })]);
    expect(byPath['state/drive-sync'].data).toMatchObject({ last: T0, done: [appliedName(T0)] });
    // apply the writes, then export the next morning
    for (const o of ops) { const [col, id] = o.path.split('/'); db[col][id] = o.data; }
    const next = exportOf(db, Object.assign({}, files, dFiles, { overview: files.overview }), '2026-12-23');
    for (const id of ['canticle', 'u_a1', 'nexus', 'coint']) {
      const a = block(next.books, id), b = block(dFiles.books, id);
      for (const k of ['status', 'rating', 'notes', 'owned', 'liked', 'finished']) expect(a[k], `${id} ${k}`).toBe(b[k]);
    }
    expect(GS.check(next.books, dFiles.books)).toBe('');
  });
  test('a change already synced is not applied again', () => {
    const db = baseDb(); db.state['drive-sync'] = { last: T0 };
    expect(sync(db, {}, files, [{ name: appliedName(T0), text: `${C} | rating: 4` }], CAT).ops).toEqual([]);
  });
  test('if the room changed the item later, the voice edit is skipped for it', () => {
    const db = baseDb(); db.journey.canticle = { st: 'reading', upd: T0 + 60000 };
    const r = sync(db, {}, files, [{ name: appliedName(T0), text: `${C} | status: Finished` }], CAT);
    expect(r.ops.map(o => o.path)).toEqual(['state/drive-sync']);
    expect(r.report.skipped[0]).toMatch(/changed in the room since/);
  });
  test('setting in progress records a started date, which the export keeps', () => {
    const db = baseDb();
    const r = sync(db, { 'journey/canticle': 3 }, files, [{ name: appliedName(T0), text: `${C} | status: Reading now` }], CAT);
    const op = r.ops.find(o => o.path === 'journey/canticle');
    expect(op).toMatchObject({ op: 'set', ifVersion: 3, data: { st: 'reading', started: DAY } });
    db.journey.canticle = op.data;
    expect(block(exportOf(db, files, '2026-12-23').books, 'canticle').started).toBe(DAY);
  });
  test('writes carry the version of the document they replace', () => {
    const r = sync(baseDb(), { 'state/owned': 8 }, files, [{ name: appliedName(T0), text: `${C} | owned: yes` }], CAT);
    expect(r.ops.find(o => o.path === 'state/owned').ifVersion).toBe(8);
  });
});

test.describe('[REQ-190] Overview tells any chat how to update', () => {
  test('a How to update section with the inbox folder, the line format and the fields', () => {
    const ov = render(CAT, baseDb(), {}, { date: '2026-12-21', inboxId: 'FOLDER123' }).files.overview;
    const sec = ov.slice(ov.indexOf('## How to update'));
    expect(sec).toContain('Multimedia/_inbox folder (folder ID FOLDER123)');
    expect(sec).toContain('<ID> | <field>: <value>');
    for (const f of ['status', 'rating', 'notes', 'owned', 'liked', 'started', 'finished']) expect(sec).toContain(f);
  });
});
