// Unit tests for the catalogue data. No browser: the data file is run in a sandbox and checked directly.
// Each test names the requirement it proves (see docs/requirements.md).
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '../src/js/00-books-data.js'), 'utf8');
const { BOOKS } = vm.runInContext(src + '\n;({BOOKS})',
  vm.createContext({ console, window: {}, document: {}, localStorage: { getItem: () => null, setItem() {} } }));
const TODAY = new Date().toISOString().slice(0, 10);
const ids = new Set(BOOKS.map(b => b.id));
const isLink = b => !!b.url;

test('[REQ-012] book ids are unique', () => {
  const dupes = BOOKS.map(b => b.id).filter((id, i, all) => all.indexOf(id) !== i);
  expect(dupes).toEqual([]);
});

test('[REQ-013] every entry has a title and an author or source', () => {
  expect(BOOKS.filter(b => !b.t || !b.a).map(b => b.id)).toEqual([]);
});

test('[REQ-014] every entry sits in one of the four bookcases', () => {
  expect(BOOKS.filter(b => !['ai', 'sf', 'sci', 'lead'].includes(b.w)).map(b => b.id)).toEqual([]);
});

test('[REQ-015] every link has a kind and a secure https address', () => {
  const bad = BOOKS.filter(isLink).filter(b => !b.kind || !/^https:\/\//.test(b.url));
  expect(bad.map(b => b.id)).toEqual([]);
});

test('[REQ-016] reading level and length use the agreed words', () => {
  const bad = BOOKS.filter(b => (b.lvl && !['Light', 'Moderate', 'Demanding'].includes(b.lvl)) ||
                                (b.len && !['Short', 'Medium', 'Long'].includes(b.len)));
  expect(bad.map(b => b.id)).toEqual([]);
});

test('[REQ-017] every related-book link points to a real book', () => {
  const broken = BOOKS.flatMap(b => (b.like || []).filter(id => !ids.has(id)).map(id => `${b.id} -> ${id}`));
  expect(broken).toEqual([]);
});

test('[REQ-018] new, coming-soon and learning-path entries have a real date, a status and a rank', () => {
  // Learning-path ("start") entries use status "start"; found by this test, spec updated to match.
  const bad = BOOKS.filter(b => b.fresh).filter(b =>
    !/^\d{4}-\d{2}-\d{2}$/.test(b.date) || isNaN(Date.parse(b.date)) ||
    !(b.start ? ['start'] : ['coming', 'out']).includes(b.status) || typeof b.rank !== 'number');
  expect(bad.map(b => b.id)).toEqual([]);
});

test('[REQ-019] no entry is still marked "coming" after its date', () => {
  // Known failure, waiting on the owner's decision: f_rising and f_bigmath have passed their dates.
  // The app flips them to "out" when it loads, but the data itself is out of date.
  // When the data is fixed this test passes, and Playwright reports it so the marker can be removed.
  test.fail(true, 'Waiting on owner decision: fix the data or rely on the runtime flip');
  const stale = BOOKS.filter(b => b.fresh && b.status === 'coming' && b.date < TODAY).map(b => b.id);
  expect(stale).toEqual([]);
});
