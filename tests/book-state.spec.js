// Unit tests for the book-state rules in src/js/05-book-state.js (no browser).
// The reading list is no longer stored on its own: My list = every item marked Want or Reading.
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '../src/js/05-book-state.js'), 'utf8');
const M = vm.runInContext(src + '\n;({ LIST_STATES, nextJourney, listFromJourney, toggleListPatch, migrateList })', vm.createContext({}));
const TODAY = '2026-12-12';

test.describe('[REQ-072] My list is everything marked Want or Reading', () => {
  test('want and reading are on the list; finished and no status are not', () => {
    const jr = { a: { st: 'want', since: 1 }, b: { st: 'reading', since: 2 }, c: { st: 'done', done: TODAY }, d: { rate: 4 } };
    expect(M.listFromJourney(jr)).toEqual(['a', 'b']);
  });
  test('the list keeps the order things were added, not the order they were last changed', () => {
    const jr = { late: { st: 'want', since: 30, upd: 31 }, early: { st: 'want', since: 10, upd: 99 } };
    expect(M.listFromJourney(jr)).toEqual(['early', 'late']);
  });
  test('moving from Want to Reading keeps the place on the list', () => {
    const j = M.nextJourney({ st: 'want', since: 5, upd: 5 }, { st: 'reading' }, 100, TODAY);
    expect(j.since).toBe(5);
  });
  test('adding to the list marks Want; removing clears the status (so it also leaves orbit)', () => {
    expect(M.toggleListPatch(undefined)).toEqual({ st: 'want' });
    expect(M.toggleListPatch({ st: 'done' })).toEqual({ st: 'want' });
    expect(M.toggleListPatch({ st: 'want' })).toEqual({ st: '' });
    expect(M.toggleListPatch({ st: 'reading' })).toEqual({ st: '' });
  });
});

test.describe('[REQ-088] Finished always has a date', () => {
  test('finishing records today if no date is given', () => {
    expect(M.nextJourney({ st: 'reading' }, { st: 'done' }, 100, TODAY).done).toBe(TODAY);
  });
  test('an existing finish date is kept', () => {
    expect(M.nextJourney({ st: 'done', done: '2026-01-02' }, { rate: 5 }, 100, TODAY).done).toBe('2026-01-02');
  });
  test('leaving Finished drops the date', () => {
    expect(M.nextJourney({ st: 'done', done: '2026-01-02' }, { st: 'want' }, 100, TODAY).done).toBeUndefined();
  });
});

test('[REQ-085] every change is stamped so the newest wins between devices; an empty entry is removed', () => {
  expect(M.nextJourney({ st: 'want', upd: 1 }, { st: 'reading' }, 500, TODAY).upd).toBe(500);
  expect(M.nextJourney({ st: 'want' }, { st: '' }, 500, TODAY)).toBeNull();
  const kept = M.nextJourney({ st: 'done', done: TODAY, rate: 4 }, { st: '' }, 500, TODAY);
  expect(kept).toEqual({ rate: 4, upd: 500 });
});

test.describe('[REQ-089] the old reading list is migrated without losing anything', () => {
  test('items with no status become Want, in their old order', () => {
    const patches = M.migrateList(['x', 'y', 'z'], {}, 1000);
    const jr = {};
    // Applied in reverse, each at a later time, so only the migration's own order can put them right
    Object.entries(patches).reverse().forEach(([id, p], k) => { jr[id] = M.nextJourney(undefined, p, 2000 + k, TODAY); });
    expect(M.listFromJourney(jr)).toEqual(['x', 'y', 'z']);
  });
  test('items already Reading, Want or Finished keep their status', () => {
    const jr = { r: { st: 'reading' }, w: { st: 'want' }, f: { st: 'done', done: TODAY }, n: { note: 'hi' } };
    expect(Object.keys(M.migrateList(['r', 'w', 'f', 'n'], jr, 1000))).toEqual(['n']);
  });
  test('rubbish in the old list is ignored', () => {
    expect(Object.keys(M.migrateList(['ok', '', 7, null, 'x'.repeat(80)], {}, 1000))).toEqual(['ok']);
  });
});
