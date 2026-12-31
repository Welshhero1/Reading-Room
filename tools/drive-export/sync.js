// Part 2 (docs/plans/drive-master.md, REQ-187 to REQ-189): turns the voice edits the Apps Script has applied to the
// Drive files into writes to the room's account database, so the room shows them too. Newest change wins.
// Pure: no files, no network. The change-file rules (parseChanges, statusKey) are the Apps Script's own, loaded from it.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { parseFile } = require('./render');

const gs = vm.runInContext(fs.readFileSync(path.join(__dirname, 'apps-script.gs'), 'utf8') + '\n;({ parseChanges, checkNew, plain, statusKey, STATUS_WORDS, ROOM_WORDS })', vm.createContext({}));
const BS = vm.runInContext(fs.readFileSync(path.join(__dirname, '../../src/js/05-book-state.js'), 'utf8') + '\n;({ nextJourney })', vm.createContext({}));
const KR = vm.runInContext(fs.readFileSync(path.join(__dirname, '../../src/js/05b-kept-items.js'), 'utf8') + '\n;({ weeklyShelf, keepDue, keepRecord, KEEP_PREFIX })', vm.createContext({}));
const ROOM_OF = { B: 'books', M: 'music', T: 'screen', G: 'games' };
const londonDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
const clone = o => JSON.parse(JSON.stringify(o));

// "applied 2026-12-21T07:05:00.000Z change … .txt" → time in ms
function appliedTime(name) { const m = String(name).match(/^applied (\d{4}-\d{2}-\d{2}T[\d:.]+Z) /); return m ? Date.parse(m[1]) : NaN; }

// "applied <time> made <time> change …" → when the edit was made, which decides what is newest. Older names have no made time.
function madeTime(name) { const m = String(name).match(/^applied \S+ made (\d{4}-\d{2}-\d{2}T[\d:.]+Z) /), at = appliedTime(name); return m ? Math.min(Date.parse(m[1]), at) : at; }

// Which applied files has the room not read yet? Read files are remembered by name (state/drive-sync done), because several can be
// applied at the same moment and one may be listed later than another (REQ-205). Files from before the list was kept go by time.
function unread(ds, names) {
  const d = ds || {}, done = new Set(d.done || []), floor = d.done ? +d.floor || 0 : +d.last || 0;
  return names.filter(n => appliedTime(n) > floor && !done.has(n));
}

// A podcast, channel, newsletter or site goes on the top shelf. Its title says so ("Podcast: The Rest Is History"), or its link does (REQ-239).
const TOP_WORDS = { podcast: 'podcast', 'youtube channel': 'youtube', youtube: 'youtube', substack: 'substack', newsletter: 'newsletter', website: 'site' };
function topShelf(title, link) {
  const m = String(title).match(/^(podcast|youtube channel|youtube|substack|newsletter|website)\s*:\s*(\S.*)$/i);
  if (m) return { kind: TOP_WORDS[m[1].toLowerCase()], title: m[2].trim() };
  const u = String(link || ''), kind = /^https:\/\/(podcasts\.apple\.com\/|open\.spotify\.com\/show\/)/i.test(u) ? 'podcast' : /^https:\/\/(www\.|m\.)?youtube\.com\/(@|channel\/|c\/)/i.test(u) ? 'youtube' : /^https:\/\/[\w-]+\.substack\.com(\/|$)/i.test(u) ? 'substack' : '';
  return { kind, title };
}

// Where a new item goes when the edit names no wing: the broadest wing of each room.
const DEFAULT_WING = { books: 'sci', music: 'sf', screen: 'ai', games: 'sci' };
// The same item always gets the same id, so asking twice cannot add it twice.
function additionId(room, title, creator) {
  const key = [room, title, creator].join('|').toLowerCase();
  let h = 5381; for (let i = 0; i < key.length; i++) h = ((h * 33) ^ key.charCodeAt(i)) >>> 0;
  return `v_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24)}_${h.toString(36)}`;
}

// db: { journey:{id:data}, state:{id:data}, additions:{id:data} }, versions: { 'journey/x': n, 'state/owned': n, … }
// drive: { books, music, screen, games } the current Drive files; applied: [{ name, text }]; cat: load-catalogue's result.
function sync(db, versions, drive, applied, cat) {
  const state = (db && db.state) || {};
  const ds = state['drive-sync'] || {}, last = +ds.last || 0, toRead = new Set(unread(ds, applied.map(f => f.name)));
  const items = new Map();
  for (const room of ['books', 'music', 'screen', 'games']) for (const b of parseFile(drive && drive[room]).blocks.values()) items.set(b.code, Object.assign({ room }, b));
  const wingKey = (room, name) => Object.keys(cat.wings[room] || {}).find(k => cat.wings[room][k] === name) || 'ai';

  const journey = clone((db && db.journey) || {});
  const owned = clone((state.owned && state.owned.map) || {}), ownedAt = clone((state.owned && state.owned.at) || {});
  const taste = Object.assign({ like: [], dislike: [], hidden: [], at: {} }, clone(state.taste || {}));
  const additions = Object.assign({}, (db && db.additions) || {}), newAdds = {};
  const touched = { ids: new Set(), journey: new Set(), owned: false, taste: false };
  const report = { applied: [], skipped: [] };
  let newest = last;

  const files = applied.map(f => ({ name: f.name, text: f.text, at: appliedTime(f.name), time: madeTime(f.name) })).filter(f => toRead.has(f.name)).sort((a, b) => a.time - b.time);
  for (const f of files) {
    newest = Math.max(newest, f.at);
    const today = londonDay(f.time);
    const parsed = gs.parseChanges(f.text);
    for (const ch of parsed.changes) {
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
        if (+ownedAt[id] > f.time) { report.skipped.push(`${ch.code} owned: changed in the room since`); continue; }
        owned[id] = v.toLowerCase() === 'yes'; ownedAt[id] = f.time; touched.owned = true;
      } else if (ch.field === 'liked') {
        if (+taste.at[id] > f.time) { report.skipped.push(`${ch.code} liked: changed in the room since`); continue; }
        const val = v.toLowerCase();
        taste.at[id] = f.time;
        taste.like = taste.like.filter(x => x !== id);
        taste.dislike = taste.dislike.filter(x => x && x.id !== id);
        if (val !== 'not for me') taste.hidden = (taste.hidden || []).filter(x => x !== id);   // changing your mind by voice puts it back on the shelf (REQ-224)
        if (val === 'yes') taste.like.push(id);
        if (val === 'not for me') taste.dislike.push({ id, t: it.title, a: it.creator || '', dim: ROOM_OF[ch.code[0]], w: wingKey(it.room, String(it.categories || '').split(' > ')[0]) });
        touched.taste = true;
      } else { report.skipped.push(`${ch.code} ${ch.field}: not a field that can be changed`); continue; }
      if (patch) {
        const nj = BS.nextJourney(j, patch, f.time, today);
        if (nj && !nj.started) delete nj.started;
        journey[id] = nj || { upd: f.time };   // cleared: a dated marker, so a device with an old copy can't bring it back (REQ-201)
        touched.journey.add(id);
      }
      touched.ids.add(id);
      report.applied.push(`${ch.code} ${ch.field} → ${v || '(cleared)'}`);
    }
    for (const raw of parsed.adds) {
      const r = gs.checkNew(raw, P => (drive && drive[ROOM_OF[P]]) || '');
      if (r.error) { report.skipped.push(r.error); continue; }
      const n = r.item, room = ROOM_OF[n.P], top = topShelf(n.title, n.link); n.title = top.title;
      const id = additionId(room, n.title, n.creator);
      // Asked for again after being taken off the shelves: the same item goes back, not a second copy (REQ-241).
      const off = [...parseFile(drive && drive[room]).removed.values()].find(x => (taste.hidden || []).includes(x.id) && gs.plain(x.title) === gs.plain(n.title) && (!n.creator || !x.creator || gs.plain(x.creator) === gs.plain(n.creator)));
      if (off) {
        if (+taste.at[off.id] > f.time) { report.skipped.push(`new "${n.title}": removed in the room since`); continue; }
        taste.hidden = taste.hidden.filter(x => x !== off.id); taste.dislike = taste.dislike.filter(x => x && x.id !== off.id); taste.at[off.id] = f.time; touched.taste = true;
        const mark = Object.assign({}, n.st ? { st: n.st } : {}, n.rate ? { rate: n.rate } : {}, n.notes ? { note: n.notes } : {}, n.st === 'reading' ? { started: today } : {});
        if (Object.keys(mark).length) { journey[off.id] = BS.nextJourney(journey[off.id], mark, f.time, today); touched.journey.add(off.id); }
        if (n.owned) { owned[off.id] = true; ownedAt[off.id] = f.time; touched.owned = true; }
        touched.ids.add(off.id); report.applied.push(`${off.code} "${off.title}" → back on its shelf`); continue;
      }
      const linksHere = (room === 'books' ? cat.books.filter(b => b.source) : cat[room].links || []).filter(b => !(taste.hidden || []).includes(b.id));
      if (top.kind && linksHere.some(b => gs.plain(b.t) === gs.plain(n.title))) { report.skipped.push(`new "${n.title}": already on the top shelf`); continue; }
      // The same title counts as the same item unless both name a different creator.
      const same = a => a && (a.kind !== 'book' || !!a.isA) === !!top.kind && a.dim === room && gs.plain(a.t) === gs.plain(n.title) && (!a.a || !n.creator || gs.plain(a.a) === gs.plain(n.creator));
      if (additions[id] || Object.values(additions).some(same)) { report.skipped.push(`new "${n.title}": already added`); continue; }
      const w = n.wing ? wingKey(room, n.wing) : DEFAULT_WING[room];
      additions[id] = newAdds[id] = { kind: top.kind && n.link ? top.kind : 'book', dim: room, w, t: n.title, a: n.creator, y: n.year, url: n.link, note: n.notes, by: 'you', added: f.time };
      if (top.kind && !n.link) additions[id].isA = top.kind;   // the top shelf needs an address: upkeep finds it, then moves it there (REQ-239)
      if (!n.wing) additions[id].anyShelf = true;   // no shelf was asked for: upkeep may choose a better one (REQ-231)
      if (n.st || n.rate) { journey['u_' + id] = BS.nextJourney(undefined, Object.assign({}, n.st ? { st: n.st } : {}, n.rate ? { rate: n.rate } : {}, n.st === 'reading' ? { started: today } : {}), f.time, today); touched.journey.add('u_' + id); }
      if (n.owned) { owned['u_' + id] = true; ownedAt['u_' + id] = f.time; touched.owned = true; }
      report.applied.push(`new "${n.title}" → ${cat.wings[room][w]}`);
    }
  }

  const ops = [];
  const withVersion = (op, p) => (versions[p] ? Object.assign(op, { ifVersion: versions[p] }) : op);
  for (const id of touched.journey) {
    const p = 'journey/' + id;
    ops.push(withVersion({ op: 'set', path: p, data: journey[id] }, p));
  }
  if (touched.owned) ops.push(withVersion({ op: 'set', path: 'state/owned', data: { map: owned, at: ownedAt } }, 'state/owned'));
  if (touched.taste) ops.push(withVersion({ op: 'set', path: 'state/taste', data: taste }, 'state/taste'));
  // Marked new books are saved here too: a mark made by voice must survive a refresh that comes before the room is next opened (REQ-200).
  const kept = {}, now = Date.now();
  for (const [k, v] of Object.entries(state)) if (k.startsWith(KR.KEEP_PREFIX)) kept[k.slice(KR.KEEP_PREFIX.length)] = v;
  const permanent = new Set(cat.books.filter(b => !(b.fresh && !b.start && !b.source)).map(b => b.id));
  const S = { journey, owned: id => !!owned[id], like: taste.like, dislike: taste.dislike, hidden: taste.hidden, today: londonDay(now), permanent: id => permanent.has(id), kept,
    time: id => Math.max(+(journey[id] || {}).upd || 0, +ownedAt[id] || 0, +taste.at[id] || 0) };
  const due = new Map();
  for (const [w, doc] of Object.entries((db && db.refresh) || {})) for (const { id, raw } of KR.weeklyShelf(doc && doc.books, w, S) || []) due.set(id, Object.assign({}, raw, { w }));
  // Marked by voice, but dropped by a refresh before this sync ran: the built-in list or the Drive file still has its details.
  for (const it of items.values()) if (it.room === 'books' && touched.ids.has(it.id) && !due.has(it.id) && !permanent.has(it.id) && !/^(u|nb)_/.test(it.id))
    due.set(it.id, cat.books.find(b => b.id === it.id) || { w: wingKey('books', String(it.categories || '').split(' > ')[0]), t: it.title, a: it.creator, y: it.year });
  for (const [id, raw] of due)
    if (KR.keepDue(id, S)) { const p = 'state/' + KR.KEEP_PREFIX + id; ops.push(withVersion({ op: 'set', path: p, data: clone(KR.keepRecord(raw, now)) }, p)); }
  // New titles go after their marks: if a run dies between batches, the next one finds the title missing and does it all again.
  for (const id of Object.keys(newAdds)) ops.push({ op: 'set', path: 'additions/' + id, data: newAdds[id] });
  if (files.length) {
    const done = (ds.done || []).filter(n => appliedTime(n) > now - 21 * 864e5).concat(files.map(f => f.name));   // Drive drops applied files after 14 days
    ops.push(withVersion({ op: 'set', path: 'state/drive-sync', data: Object.assign({}, ds, { last: newest, floor: ds.done ? +ds.floor || 0 : last, done }) }, 'state/drive-sync'));
  }
  return { ops, report };
}

module.exports = { sync, unread, appliedTime, madeTime };
