// Faster syncing (docs/plans/faster-sync.md, REQ-204 to REQ-209). No browser, no network.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const { loadCatalogue } = require('../tools/drive-export/load-catalogue');
const { render, parseFile } = require('../tools/drive-export/render');
const { sync, unread } = require('../tools/drive-export/sync');
const R = require('../tools/drive-export/run-state');
const B = require('../tools/drive-export/backup');

const plain = x => JSON.parse(JSON.stringify(x));
const T = Date.parse('2026-12-30T10:00:00Z'), MIN = 60e3, H = 60 * MIN;
const name = (at, what) => `applied ${new Date(at).toISOString()} made ${new Date(at - MIN).toISOString()} change ${what}.txt`;

test.describe('[REQ-204] one run at a time', () => {
  test('a second run is turned away; the same run may ask again; a dead run gives up its place after 20 minutes', () => {
    const a = R.claim({ last: 1 }, 'A', T);
    expect(a).toMatchObject({ go: true, doc: { last: 1, claim: { by: 'A', at: T } } });
    expect(R.claim(a.doc, 'B', T + 5 * MIN)).toMatchObject({ go: false, reason: 'another run is working' });
    expect(R.claim(a.doc, 'A', T + 5 * MIN).go).toBe(true);
    expect(R.claim(a.doc, 'B', T + 21 * MIN).go).toBe(true);
  });
  test('a slow run that has been replaced finds out before it writes or uploads', () => {
    const a = R.claim({ last: 1 }, 'A', T).doc, b = R.claim(a, 'B', T + 21 * MIN).doc;
    expect(R.hold(a, 'A', T + 5 * MIN)).toMatchObject({ go: true, doc: { last: 1, claim: { by: 'A', at: T + 5 * MIN } } });
    expect(R.hold(b, 'A', T + 22 * MIN).go).toBe(false); expect(R.hold({}, 'A', T).go).toBe(false);
  });
});

test.describe('[REQ-205] every applied file is read once, whatever order they are listed in', () => {
  const CAT = loadCatalogue();
  const base = ds => ({ journey: {}, state: ds ? { 'drive-sync': ds } : {}, additions: {}, refresh: {}, notebooks: {} });
  const files = render(CAT, base(), {}, { date: '2026-12-30' }).files, code = id => parseFile(files.books).blocks.get(id).code;
  const edit = (at, what, id) => ({ name: name(at, what), text: `${code(id)} | status: want` });
  test('two files applied at the same moment, the second listed only by the next run', () => {
    const a = edit(T, 'one', 'coint'), b = edit(T, 'two', 'nexus');
    const first = sync(base({ last: T - H }), {}, files, [a], CAT), ds = first.ops.find(o => o.path === 'state/drive-sync').data;
    expect(first.report.applied).toHaveLength(1);
    const second = sync(base(ds), {}, files, [a, b], CAT);
    expect(second.ops.map(o => o.path)).toEqual(['journey/nexus', 'state/drive-sync']);
    expect(sync(base(second.ops[1].data), {}, files, [a, b], CAT).ops).toEqual([]);
  });
  test('files read before names were kept are not read again, and the rest of the record is left alone', () => {
    const old = edit(T - 2 * H, 'old', 'coint'), fresh = edit(T, 'new', 'nexus');
    const ds = { last: T - H, claim: { by: 'A', at: T }, checked: 5 };
    expect(unread(ds, [old.name, fresh.name])).toEqual([fresh.name]);
    const next = sync(base(ds), {}, files, [old, fresh], CAT).ops.find(o => o.path === 'state/drive-sync').data;
    expect(next).toMatchObject({ claim: { by: 'A' }, checked: 5 });
    expect(unread(next, [old.name, fresh.name])).toEqual([]);
  });
});

test.describe('[REQ-206] a run with nothing to do stops early', () => {
  const now = { versions: { 'journey/a': 3, 'state/owned': 1, 'state/drive-sync': 9 }, waiting: [], commit: 'abc', day: '2026-12-30' };
  const fp = o => R.fingerprint(Object.assign({}, now, o));
  test('the job\'s own record does not count as a change; anything else does', () => {
    expect(fp({ versions: { 'state/owned': 1, 'state/drive-sync': 10, 'journey/a': 3 } })).toBe(fp());
    for (const o of [{ versions: { 'journey/a': 4, 'state/owned': 1 } }, { versions: { 'state/owned': 1 } }, { waiting: ['x'] }, { commit: 'abd' }, { day: '2026-12-31' }]) expect(fp(o)).not.toBe(fp());
  });
  test('a refused export is tried again even when nothing else changed', () => {
    const ds = { fp: fp(), full: T, backup: '2026-12-30' };
    expect(R.decide(ds, fp(), '2026-12-30', 0).changed).toBe(false);
    expect(R.decide(ds, fp(), '2026-12-30', T - H).changed).toBe(false);
    expect(R.decide(ds, fp(), '2026-12-30', T + H).changed).toBe(true);
  });
  test('an edit that has not been read always counts, even with the same fingerprint', () => {
    expect(R.decide({ fp: fp(), full: T }, fp(), '2026-12-30', 0, ['x']).changed).toBe(true);
  });
  test('the backup is once a day, and top picks once, on Monday', () => {
    expect(R.decide({ backup: '2026-12-30' }, fp(), '2026-12-30', 0)).toMatchObject({ changed: true, backup: false, picks: false });
    expect(R.decide({ backup: '2026-12-30' }, fp(), '2026-12-31', 0).backup).toBe(true);
    expect(R.decide({}, fp(), '2027-01-04', 0).picks).toBe(true);
    expect(R.decide({ picks: '2027-01-04' }, fp(), '2027-01-04', 0).picks).toBe(false);
  });
  test('finishing gives up the place, records the check, and counts runs for two weeks', () => {
    const ds = { claim: { by: 'A', at: T }, fp: 'old', full: 1, done: ['x'], runs: { '2026-12-10': { checks: 9, full: 9 }, '2026-12-30': { checks: 2, full: 1 } } };
    const quiet = R.finish(ds, { now: T, fp: 'new', full: false });
    expect(quiet).toEqual({ fp: 'old', full: 1, done: ['x'], checked: T, runs: { '2026-12-30': { checks: 3, full: 1 } } });
    expect(R.finish(ds, { now: T, fp: 'new', at: T - 5, day: '2026-12-30', full: true, backup: true })).toMatchObject({ fp: 'new', full: T - 5, backup: '2026-12-30', runs: { '2026-12-30': { checks: 3, full: 2 } } });
  });
  test('a run that ends after midnight belongs to the day it began', () => {
    expect(R.finish({}, { now: Date.parse('2026-12-31T00:05:00Z'), fp: 'x', at: 1, day: '2026-12-30', full: true, backup: true }).backup).toBe('2026-12-30');
  });
  test('the commands: claim, check, seal, finish, then a quiet second run; a tap during the run is not missed', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-')), names = path.join(dir, 'names.txt');
    const save = docs => { for (const c of ['journey', 'state', 'additions', 'refresh', 'notebooks']) fs.writeFileSync(path.join(dir, c + '.txt'), docs.filter(d => d.c === c).map(d => JSON.stringify(d)).join('\n')); };
    const ds = data => ({ c: 'state', id: 'drive-sync', data, version: 4 }), j = { c: 'journey', id: 'coint', data: { st: 'want' }, version: 2 };
    const run = (...a) => JSON.parse(execFileSync('node', ['tools/sync-run.js', a[0], '--db', dir, ...a.slice(1)], { cwd: path.join(__dirname, '..'), encoding: 'utf8' }));
    const same = ['--applied-names', names, '--commit', 'abc'];
    fs.writeFileSync(names, ''); save([ds({ last: 1 }), j]);
    const c = run('claim', '--by', 'A'); expect(c.ops[0]).toMatchObject({ path: 'state/drive-sync', ifVersion: 4, data: { claim: { by: 'A' } } });
    save([ds(c.ops[0].data), j]);
    expect(run('claim', '--by', 'B').go).toBe(false);
    expect(run('check', ...same).changed).toBe(true);
    const seal = path.join(dir, 'seal.json'), fail = (...x) => expect(() => execFileSync('node', ['tools/sync-run.js', x[0], '--db', dir, ...x.slice(1)], { cwd: path.join(__dirname, '..'), stdio: 'pipe' })).toThrow();
    fs.writeFileSync(names, name(T, 'unread')); fail('seal', ...same); expect(run('check', ...same).waiting).toHaveLength(1); fs.writeFileSync(names, '');
    fs.writeFileSync(seal, JSON.stringify(run('seal', ...same)));
    const end = ['--full', 'yes', '--seal', seal, '--day', '2026-12-30']; fail('finish', '--by', 'B', ...end); fail('finish', '--by', 'A', '--full', 'yes', '--day', '2026-12-30');
    const f = run('finish', '--by', 'A', ...end); save([ds(f.ops[0].data), j]);
    expect(run('check', ...same).changed).toBe(false);
    save([ds(f.ops[0].data), Object.assign({}, j, { version: 3 })]);   // tapped after the seal, before the finish
    expect(run('check', ...same).changed).toBe(true);
    fs.rmSync(path.join(dir, 'additions.txt')); fail('check', ...same);   // a collection that was not read is not an empty one
    fs.rmSync(dir, { recursive: true });
  });
});

test.describe('[REQ-208] a private copy that can really be put back', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/js/05b-kept-items.js'), 'utf8');
  const { mergeJourney, mergeOwned, mergeTaste } = vm.runInContext(src + '\n;({ mergeJourney, mergeOwned, mergeTaste })', vm.createContext({}));
  const good = { journey: { a: { st: 'want', upd: 5 }, b: { st: 'done', upd: 6 } }, state: { owned: { map: { a: true }, at: { a: 5 } }, taste: { like: ['a'], dislike: [], hidden: [], at: {} }, 'drive-sync': { last: 1 } }, additions: { x: { t: 'X' } }, refresh: {}, notebooks: {} };
  const bad = { journey: { a: { upd: 50 }, c: { st: 'want', upd: 51 } }, state: { owned: { map: { a: false, c: true }, at: { a: 50, c: 51 } }, taste: { like: [], dislike: [{ id: 'a' }], hidden: ['a'], at: { a: 50 } }, 'drive-sync': { last: 99 } }, additions: { y: { t: 'Y' } }, refresh: {}, notebooks: {} };
  const apply = (db, ops) => { const d = plain(db); for (const o of ops) { const [c, id] = o.path.split('/'); if (o.op === 'delete') delete d[c][id]; else d[c][id] = o.data; } return d; };
  test('what was lost comes back, what was added since stays, and a device with the bad copy does not undo it', () => {
    const r = B.restore(B.save(good, '2026-12-30'), bad, { 'journey/a': 7 }, 1000, false), after = apply(bad, plain(r.ops));
    expect(after.journey.a).toMatchObject({ st: 'want', upd: 1000 }); expect(after.journey.b.st).toBe('done'); expect(after.journey.c.st).toBe('want');
    expect(after.additions).toEqual({ x: { t: 'X' }, y: { t: 'Y' } }); expect(after.state['drive-sync']).toEqual({ last: 99 });
    const liked = plain(bad); liked.state.taste.like = ['new']; expect(apply(liked, plain(B.restore(B.save(good, 'd'), liked, {}, 1000, false).ops)).state.taste).toMatchObject({ like: ['a', 'new'], dislike: [], at: { new: 1000 } });
    expect(r.ops.find(o => o.path === 'journey/a').ifVersion).toBe(7);
    expect(plain(mergeJourney({}, { a: 50 }, after.journey, true, () => false)).take.a.st).toBe('want');
    expect(plain(mergeOwned(bad.state.owned, after.state.owned)).map).toEqual({ a: true, c: true });
    expect(plain(mergeTaste(bad.state.taste, after.state.taste))).toMatchObject({ like: ['a'], dislike: [], hidden: [] });
  });
  test('exact also clears what was added since; the same database needs no writes', () => {
    const after = apply(bad, plain(B.restore(B.save(good, 'd'), bad, {}, 1000, true).ops));
    expect(after.journey.c).toEqual({ upd: 1000 }); expect(after.additions).toEqual({ x: { t: 'X' } }); expect(after.state.owned.map).toEqual({ a: true, c: false });
    expect(B.restore(B.save(good, 'd'), good, {}, 1000, true).ops).toEqual([]);
    expect(() => B.restore({}, good, {}, 1)).toThrow();
  });
});

test.describe('[REQ-207] the Apps Script starts the sync after an edit', () => {
  const src = fs.readFileSync(path.join(__dirname, '../tools/drive-export/apps-script.gs'), 'utf8');
  const URL = 'https://api.anthropic.com/v1/claude_code/routines/trig_TEST123/fire';
  function script(props, answer = 200) {
    const calls = [], logs = [], store = Object.assign({}, props), log = (...a) => logs.push(a.join(' '));
    const P = { getProperties: () => Object.assign({}, store), setProperties: o => Object.assign(store, o), setProperty: (k, v) => { store[k] = v; }, deleteProperty: k => { delete store[k]; } };
    const ctx = vm.createContext({ console: { log, warn: log }, PropertiesService: { getScriptProperties: () => P }, Utilities: { formatDate: d => d.toISOString().slice(0, 10) },
      UrlFetchApp: { fetch: (url, o) => { calls.push({ url, o }); if (!answer) throw new Error('no network'); return { getResponseCode: () => answer, getContentText: () => '{"claude_code_session_url":"https://claude.ai/code/session_x"}' }; } } });
    return Object.assign(vm.runInContext(src + '\n;({ syncDue, startSync, testSync })', ctx), { calls, logs, store, fail: () => { P.setProperties = () => { throw new Error('storage'); }; } });
  }
  const ready = { SYNC_URL: URL, SYNC_TOKEN: 'secret-token', SYNC_WAITING: '1' };
  test('one start per edit, at most every 10 minutes and 24 a day; nothing without an edit, a token or the right address', () => {
    const { syncDue } = script({}), D = '2026-12-30';
    expect(syncDue(ready, T, D)).toBe(true);
    for (const o of [{ SYNC_WAITING: '' }, { SYNC_TOKEN: '' }, { SYNC_URL: 'https://example.com/fire' }, { SYNC_URL: URL + '?x=1' }, { SYNC_LAST: String(T - 9 * MIN) }, { SYNC_OFF: '401' }, { SYNC_DAY: D, SYNC_COUNT: '24' }])
      expect(syncDue(Object.assign({}, ready, o), T, D), JSON.stringify(o)).toBe(false);
    expect(syncDue(Object.assign({}, ready, { SYNC_LAST: String(T - 10 * MIN), SYNC_DAY: '2026-12-29', SYNC_COUNT: '24' }), T, D)).toBe(true);
  });
  test('a start is sent once, with the token only in the request, never in the log', () => {
    const s = script(ready); s.startSync(false); s.startSync(false);
    expect(s.calls).toHaveLength(1); expect(s.calls[0].url).toBe(URL); expect(s.calls[0].o.headers.Authorization).toBe('Bearer secret-token');
    expect(s.store.SYNC_WAITING).toBe(''); expect(s.logs.join()).not.toContain('secret-token'); expect(s.logs.join()).toContain('Sync started');
  });
  test('a failure keeps the edit waiting and tries later; a refused token stops until it is put right', () => {
    const down = script(ready, 0); down.startSync(false);
    expect(down.store).toMatchObject({ SYNC_WAITING: '1', SYNC_FAILS: '1' }); expect(down.store.SYNC_OFF).toBeUndefined();
    expect(down.syncDue(down.store, +down.store.SYNC_LAST + 11 * MIN, 'x')).toBe(false); expect(down.syncDue(down.store, +down.store.SYNC_LAST + 20 * MIN, 'x')).toBe(true);
    const no = script(ready, 401); no.startSync(false); expect(no.store.SYNC_OFF).toBe('401'); no.startSync(false); expect(no.calls).toHaveLength(1);
    no.testSync(); expect(no.calls).toHaveLength(2);
  });
  test('if the script cannot save its count, it starts nothing', () => {
    const broken = script(ready); broken.fail(); expect(() => broken.startSync(false)).toThrow(); expect(broken.calls).toHaveLength(0);
  });
  test('no address, token or task id is written in the public file', () => {
    expect(src).not.toMatch(/trig_[A-Za-z0-9]{6,}/); expect(src).not.toMatch(/sk-ant/);
  });
});
