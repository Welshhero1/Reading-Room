// Part 2 (docs/plans/drive-master.md, REQ-187 to REQ-189): turns the voice edits the Apps Script has applied to the
// Drive files into writes to the room's account database, so the room shows them too. Newest change wins.
// Pure: no files, no network. The change-file rules (parseChanges, statusKey) are the Apps Script's own, loaded from it.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { parseFile } = require('./render');

const gs = vm.runInContext(fs.readFileSync(path.join(__dirname, 'apps-script.gs'), 'utf8') + '\n;({ parseChanges, statusKey, STATUS_WORDS })', vm.createContext({}));
const BS = vm.runInContext(fs.readFileSync(path.join(__dirname, '../../src/js/05-book-state.js'), 'utf8') + '\n;({ nextJourney })', vm.createContext({}));
const ROOM_OF = { B: 'books', M: 'music', T: 'screen', G: 'games' };
const londonDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
const clone = o => JSON.parse(JSON.stringify(o));

// "applied 2026-12-21T07:05:00.000Z change … .txt" → time in ms
function appliedTime(name) { const m = String(name).match(/^applied (\d{4}-\d{2}-\d{2}T[\d:.]+Z) /); return m ? Date.parse(m[1]) : NaN; }

// db: { journey:{id:data}, state:{id:data}, additions:{id:data} }, versions: { 'journey/x': n, 'state/owned': n, … }
// drive: { books, music, screen, games } the current Drive files; applied: [{ name, text }]; cat: load-catalogue's result.
function sync(db, versions, drive, applied, cat) {
  const state = (db && db.state) || {};
  const last = +((state['drive-sync'] || {}).last) || 0;
  const items = new Map();
  for (const room of ['books', 'music', 'screen', 'games']) for (const b of parseFile(drive && drive[room]).blocks.values()) items.set(b.code, Object.assign({ room }, b));
  const wingKey = (room, name) => Object.keys(cat.wings[room] || {}).find(k => cat.wings[room][k] === name) || 'ai';

  const journey = clone((db && db.journey) || {});
  const owned = clone((state.owned && state.owned.map) || {});
  const taste = Object.assign({ like: [], dislike: [], hidden: [] }, clone(state.taste || {}));
  const touched = { journey: new Set(), owned: false, taste: false };
  const report = { applied: [], skipped: [] };
  let newest = last;

  const files = applied.map(f => ({ name: f.name, text: f.text, time: appliedTime(f.name) })).filter(f => f.time > last).sort((a, b) => a.time - b.time);
  for (const f of files) {
    newest = Math.max(newest, f.time);
    const today = londonDay(f.time);
    for (const ch of gs.parseChanges(f.text).changes) {
      const it = items.get(ch.code);
      if (!it || !it.id) { report.skipped.push(`${ch.code}: not in the Drive files`); continue; }
      const id = it.id, j = journey[id];
      const v = String(ch.value || '').trim();
      const roomChangedLater = j && +j.upd > f.time;
      const jfield = ['status', 'rating', 'notes', 'started', 'finished'].includes(ch.field);
      if (jfield && roomChangedLater) { report.skipped.push(`${ch.code} ${ch.field}: changed in the room since`); continue; }
      let patch = null;
      if (ch.field === 'status') {
        const k = gs.statusKey(v); if (!k) { report.skipped.push(`${ch.code} status: "${v}"`); continue; }
        patch = { st: k === 'none' ? '' : k };
        if (k === 'reading' && !(j && j.started)) patch.started = today;
      } else if (ch.field === 'rating') {
        const n = parseInt(v, 10); patch = { rate: n >= 1 && n <= 5 ? n : 0 };
      } else if (ch.field === 'notes') {
        // An addition's own note is shown first ("its note / your note"); only your part goes in the journey.
        const add = id.startsWith('u_') ? ((db.additions || {})[id.slice(2)] || {}) : {};
        const addNote = String(add.note || '').replace(/\s*\n+\s*/g, ' / ').replace(/\s+/g, ' ').trim();
        patch = { note: addNote && v.startsWith(addNote + ' / ') ? v.slice(addNote.length + 3) : (addNote && v === addNote ? '' : v) };
      } else if (ch.field === 'started') {
        patch = { started: /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined };
      } else if (ch.field === 'finished') {
        if (!(j && j.st === 'done')) { report.skipped.push(`${ch.code} finished: not marked finished in the room`); continue; }
        patch = { done: /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : j.done };
      } else if (ch.field === 'owned') {
        owned[id] = v.toLowerCase() === 'yes'; touched.owned = true;
      } else if (ch.field === 'liked') {
        const val = v.toLowerCase();
        taste.like = taste.like.filter(x => x !== id);
        taste.dislike = taste.dislike.filter(x => x && x.id !== id);
        if (val === 'yes') taste.like.push(id);
        if (val === 'not for me') taste.dislike.push({ id, t: it.title, a: it.creator || '', dim: ROOM_OF[ch.code[0]], w: wingKey(it.room, String(it.categories || '').split(' > ')[0]) });
        touched.taste = true;
      } else { report.skipped.push(`${ch.code} ${ch.field}: not a field that can be changed`); continue; }
      if (patch) {
        const nj = BS.nextJourney(j, patch, f.time, today);
        if (nj && !nj.started) delete nj.started;
        if (nj) journey[id] = nj; else delete journey[id];
        touched.journey.add(id);
      }
      report.applied.push(`${ch.code} ${ch.field} → ${v || '(cleared)'}`);
    }
  }

  const ops = [];
  const withVersion = (op, p) => (versions[p] ? Object.assign(op, { ifVersion: versions[p] }) : op);
  for (const id of touched.journey) {
    const p = 'journey/' + id;
    if (journey[id]) ops.push(withVersion({ op: 'set', path: p, data: journey[id] }, p));
    else if (versions[p]) ops.push({ op: 'delete', path: p, ifVersion: versions[p] });
  }
  if (touched.owned) ops.push(withVersion({ op: 'set', path: 'state/owned', data: { map: owned } }, 'state/owned'));
  if (touched.taste) ops.push(withVersion({ op: 'set', path: 'state/taste', data: taste }, 'state/taste'));
  if (newest > last) ops.push(withVersion({ op: 'set', path: 'state/drive-sync', data: { last: newest } }, 'state/drive-sync'));
  return { ops, report };
}

module.exports = { sync, appliedTime };
