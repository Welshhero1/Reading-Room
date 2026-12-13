// The Atrium: the arrival hall (REQ-140 to REQ-149). The pure rules (no browser).
process.env.TZ = 'Europe/London';
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '../src/js/08b-atrium-rules.js'), 'utf8');
const A = vm.runInContext(src + '\n;({ ATR, atrDayKey, atrShouldArrive, atrOnGo, atrRoomCounts, atrLately, atrSince, atrCue, atrDoneCue, atrGreeting, atrDateLine, atrParseLine })', vm.createContext({}));
const D = 864e5;
const at = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime(); // December 2026, local time
const NOW = at(13, 8, 40); // Sunday 13 December, 08:40
const CAT = { b1: { id: 'b1', dim: 'books', t: 'Project Hail Mary', a: 'Andy Weir' }, b2: { id: 'b2', dim: 'books', t: 'Dune' }, b3: { id: 'b3', dim: 'books', t: 'Klara and the Sun' },
  m1: { id: 'm1', dim: 'music', t: 'Kind of Blue' }, s1: { id: 's1', dim: 'screen', t: 'Arrival' }, g1: { id: 'g1', dim: 'games', t: 'Outer Wilds' },
  co: { id: 'co', dim: 'books', t: 'Co-Intelligence: Living and Working with AI' } };
const get = id => CAT[id] || null;

test.describe('[REQ-140] a day in the Rotunda starts at 4 am', () => {
  test('the hours before 4 am belong to the day before', () => {
    expect(A.atrDayKey(at(13, 8))).toBe('2026-12-13');
    expect(A.atrDayKey(at(14, 3, 59))).toBe('2026-12-13');
    expect(A.atrDayKey(at(14, 4, 0))).toBe('2026-12-14');
    expect(A.atrDayKey(at(1, 2))).toBe('2026-11-30'); // across a month
  });
  test('the Atrium arrives on the first open of a day, not again that day, and not when the page opened to show one item', () => {
    expect(A.atrShouldArrive('', NOW, false)).toBe(true);
    expect(A.atrShouldArrive('2026-12-12', NOW, false)).toBe(true);
    expect(A.atrShouldArrive('2026-12-13', at(13, 23, 30), false)).toBe(false);
    expect(A.atrShouldArrive('2026-12-13', at(14, 2), false)).toBe(false); // still the 13th until 4 am
    expect(A.atrShouldArrive('2026-12-13', at(14, 4), false)).toBe(true);
    expect(A.atrShouldArrive('2026-12-12', NOW, true)).toBe(false);
  });
});

test.describe('[REQ-141] On the go: across all four rooms, newest first, two per room, quiet after 30 days', () => {
  const jr = {
    b1: { st: 'reading', since: NOW - 11 * D, upd: NOW - 1 * D },
    m1: { st: 'reading', since: NOW - 3 * D, upd: NOW - 2 * D },
    b2: { st: 'reading', since: NOW - 30 * D, upd: NOW - 4 * D },
    b3: { st: 'reading', since: NOW - 9 * D, upd: NOW - 5 * D }, // a third book: over the limit
    s1: { st: 'reading', since: NOW - 40 * D, upd: NOW - 31 * D }, // untouched for 31 days
    g1: { st: 'want', since: NOW, upd: NOW }, // wanted, not started
    gone: { st: 'reading', since: NOW, upd: NOW }, // no longer in the catalogue
  };
  test('only Reading items that are in the catalogue, most recently touched first, at most two per room', () => {
    expect(A.atrOnGo(jr, get, NOW).map(r => r.id)).toEqual(['b1', 'm1', 'b2']);
  });
  test('untouched for 30 days drops off, but stays in the journey; touched within 30 days stays', () => {
    expect(A.atrOnGo(jr, get, NOW).some(r => r.id === 's1')).toBe(false);
    expect(jr.s1.st).toBe('reading');
    expect(A.atrOnGo({ s1: { st: 'reading', upd: NOW - 29 * D } }, get, NOW).map(r => r.id)).toEqual(['s1']);
  });
  test('the doors count everything on the go in their room, before the limit', () => {
    expect(A.atrRoomCounts(jr, get, NOW)).toEqual({ books: 3, music: 1, screen: 0, games: 0 });
  });
  test('cues say what you are doing and since when, in the room\'s words', () => {
    expect(A.atrCue('books', NOW - 11 * D, NOW)).toBe('Reading since 2 Dec');
    expect(A.atrCue('music', at(10, 19), NOW)).toBe('Listening since Thursday');
    expect(A.atrCue('screen', at(12, 21), NOW)).toBe('Watching since yesterday');
    expect(A.atrCue('games', at(13, 7), NOW)).toBe('Playing since today');
  });
});

test.describe('[REQ-142] Lately finished: the last 14 days', () => {
  test('finished in the last two weeks, newest first; older ones and unknown items are left out', () => {
    const jr = { s1: { st: 'done', done: '2026-12-09' }, m1: { st: 'done', done: '2026-12-07' }, b3: { st: 'done', done: '2026-11-29' }, b1: { st: 'done', done: '2026-11-28' }, gone: { st: 'done', done: '2026-12-12' }, b2: { st: 'reading' } };
    expect(A.atrLately(jr, get, NOW).map(r => r.id)).toEqual(['s1', 'm1', 'b3']);
    expect(A.atrDoneCue('screen', '2026-12-09')).toBe('Watched · 9 Dec');
    expect(A.atrDoneCue('music', '2026-12-07')).toBe('Heard · 7 Dec');
  });
});

test.describe('[REQ-143] the greeting under the skylight', () => {
  test('the greeting follows the hour, and the date line reads naturally', () => {
    expect([5, 11, 12, 17, 18, 23, 2].map(A.atrGreeting)).toEqual(['Good morning', 'Good morning', 'Good afternoon', 'Good afternoon', 'Good evening', 'Good evening', 'Good evening']);
    expect(A.atrDateLine(NOW)).toBe('Sunday 13 December · 08:40');
  });
});

test.describe('[REQ-144] the Curator\'s line names only titles from the shelves', () => {
  const items = Object.values(CAT);
  test('marked titles become tappable parts, matched to the catalogue (short titles too)', () => {
    expect(A.atrParseLine('A wet morning for [[Project Hail Mary]], with [[kind of blue]] underneath.', items)).toEqual([
      { text: 'A wet morning for ' }, { text: 'Project Hail Mary', id: 'b1' }, { text: ', with ' }, { text: 'kind of blue', id: 'm1' }, { text: ' underneath.' }]);
    expect(A.atrParseLine('Back to [[Co-Intelligence]]?', items)[1]).toEqual({ text: 'Co-Intelligence', id: 'co' });
  });
  test('an invented title, a broken mark, no title at all, or an empty or over-long reply gives no line', () => {
    expect(A.atrParseLine('Try [[The Invented Book]] today.', items)).toBe(null);
    expect(A.atrParseLine('[[Dune]], then [[The Invented Book]] today.', items)).toBe(null);
    expect(A.atrParseLine('Try [[Dune]] and [[Arrival today.', items)).toBe(null);
    expect(A.atrParseLine('Have a calm Sunday.', items)).toBe(null);
    expect(A.atrParseLine('', items)).toBe(null);
    expect(A.atrParseLine('[[Dune]] ' + 'x'.repeat(300), items)).toBe(null);
  });
});

