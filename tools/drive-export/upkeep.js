// Upkeep (docs/plans/upkeep.md, REQ-231 to REQ-236): missing details, second copies, old and broken links, release dates to confirm.
// Claude looks things up; this decides, with no judgement of its own, what may be written. Pure: no files, no network, no clock.
// It fills in blanks on titles the owner added, and lists everything else for them to settle. It can never remove or merge.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const src = f => fs.readFileSync(path.join(__dirname, '../../src/js', f), 'utf8');
const A = vm.runInContext(['05b-kept-items.js', '05c-finds.js', '05e-checks.js'].map(src).join('\n') + '\n;({ isMarked, sameWork, plainTitle, cleanCheck, LINK_KINDS })', vm.createContext({}));

const KIND = A.LINK_KINDS;   // undefined for a book, album, title or game
const ROOMS = ['books', 'music', 'screen', 'games'], DAY = 86400000, AGAIN = 90 * DAY, OLD_DAYS = 28;
const list = x => (Array.isArray(x) ? x : []);
const text = (v, n) => String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const https = u => (/^https:\/\/[^\s"'<>]+$/i.test(String(u || '')) && String(u).length <= 500 ? String(u) : '');

// Everything on one room's shelves now: the built-in items and links not taken off, and the owner's additions.
function onShelves(cat, db, dim) {
  const R = dim === 'books' ? null : cat[dim], T = (db.state || {}).taste || {}, off = new Set([...list(T.hidden), ...list(T.dislike).map(d => d && d.id)]);
  // The built-in new books come and go with the weekly refresh, so they are left to it.
  const base = R ? [...(R.albums || R.titles || []), ...(R.fresh || []), ...(R.links || []).map(b => Object.assign({}, b, { source: true }))] : cat.books.filter(b => !(b.fresh && !b.start));
  const own = Object.entries(db.additions || {}).filter(([, a]) => a && a.t && (a.dim || 'books') === dim)
    .map(([id, a]) => ({ id: 'u_' + id, add: id, t: a.t, a: a.a || '', y: a.y || '', w: a.w, url: a.url || '', source: a.kind !== 'book' || !!a.isA, mine: true, noted: !!a.note, raw: a }));
  return base.filter(b => b && b.id && b.t && !b.inSeries && !off.has(b.id)).concat(own);
}
function marks(cat, db) {
  const s = db.state || {}, own = (s.owned || {}).map || {}, S = { journey: db.journey || {}, like: list((s.taste || {}).like), owned: id => (id in own ? !!own[id] : list(cat.ownedDefault).includes(id)) };
  return b => [b.id].concat(list(b.vols).map(v => v.id)).some(id => A.isMarked(id, S));
}

/* ---------------- what needs doing ---------------- */
// A title the owner added, with something blank. "Unverified" is how the room marks a description it could not stand behind.
function gapsOf(a) {
  const g = [];
  if (!a.a) g.push('creator');
  if (!a.y && a.kind === 'book' && !a.isA) g.push('year');
  if (!a.hook || list(a.tags).includes('Unverified')) g.push('hook');
  if (!a.url) g.push('link');
  return g;
}
const urlKey = u => String(u || '').toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[#?].*$/, '').replace(/\/+$/, '');
const pairId = (x, y) => [x.id, y.id].sort().join('|');
// 'yes' (certainly the same), 'maybe' (Claude looks), or ''. A series is never the same thing as one of its books.
function alike(dim, x, y) {
  if (!!x.source !== !!y.source || !!x.series !== !!y.series) return '';
  if (x.source) return (urlKey(x.url) && urlKey(x.url) === urlKey(y.url)) || A.sameWork(x, y) ? 'yes' : '';
  if (A.sameWork(x, y)) return 'yes';
  if (!A.plainTitle(x.t) || A.plainTitle(x.t) !== A.plainTitle(y.t)) return '';
  const a = parseInt(x.y, 10), b = parseInt(y.y, 10);
  if (dim !== 'books' && dim !== 'music' && a && b && Math.abs(a - b) > 10) return '';   // a remake
  return !x.a || !y.a || (dim !== 'books' && dim !== 'music') ? 'maybe' : '';
}
// Which copy stays: the one the owner has marked, then one with their own note, then the one that came with the room.
function pickPair(x, y, marked) {
  const score = b => (marked(b) ? 4 : 0) + (b.noted ? 2 : 0) + (b.mine ? 0 : 1);
  const [keep, item] = score(y) > score(x) ? [y, x] : [x, y];
  return marked(item) ? null : { keep, item };
}
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
// The latest month a link's title or address says it is about, "YYYY-MM", or ''.
function monthOf(b) {
  const s = `${b.t} ${b.url || ''}`.toLowerCase(), out = [];
  for (const m of s.matchAll(new RegExp(`(?<![a-z])(${MONTHS.join('|')})[ \\-_/]+(20\\d\\d)(?!\\d)`, 'g'))) out.push(`${m[2]}-${String(MONTHS.indexOf(m[1]) + 1).padStart(2, '0')}`);
  for (const m of s.matchAll(new RegExp(`(?<!\\d)(20\\d\\d)[ \\-_/]+(${MONTHS.join('|')})(?![a-z])`, 'g'))) out.push(`${m[1]}-${String(MONTHS.indexOf(m[2]) + 1).padStart(2, '0')}`);
  for (const m of s.matchAll(/\/(20\d\d)\/(0?[1-9]|1[0-2])(?=\/)/g)) out.push(`${m[1]}-${m[2].padStart(2, '0')}`);
  return out.sort().pop() || '';
}
const oldLink = (b, now) => { const m = monthOf(b); if (!m) return ''; const [y, n] = m.split('-').map(Number); return now - Date.UTC(y, n, 1) > OLD_DAYS * DAY ? m : ''; };

// What Claude needs before looking: titles and makers only. Notes, ratings and dates of the owner's are never in it.
function brief(cat, db, now) {
  const C = (db.state || {}).checks || {}, tried = C.tried || {}, judged = C.judged || {}, details = [], maybe = [], dates = [], day = t => new Date(t).toISOString().slice(0, 10), today = day(now), since = day(now - 45 * DAY);
  for (const dim of ROOMS) {
    const items = onShelves(cat, db, dim);
    for (const b of items) {
      if (b.mine) { const missing = gapsOf(b.raw); if (missing.length && !(now - +tried[b.add] < AGAIN)) details.push({ id: b.add, room: dim, title: b.t, creator: b.a, year: b.y, link: b.url, missing, is: KIND[b.raw.isA || b.raw.kind], shelf: b.raw.anyShelf ? 'choose' : 'chosen', wings: b.raw.anyShelf ? cat.wings[dim] : undefined }); }
      if (b.fresh && !b.start && b.status === 'coming' && b.date && b.date <= today && b.date >= since) dates.push({ room: dim, title: b.t, creator: b.a, date: b.date });
    }
    for (let i = 0; i < items.length; i++) for (let k = i + 1; k < items.length; k++)
      if (alike(dim, items[i], items[k]) === 'maybe' && !(pairId(items[i], items[k]) in judged)) maybe.push({ pair: pairId(items[i], items[k]), room: dim, a: `${items[i].t} (${items[i].a || 'no maker'}, ${items[i].y || 'no year'})`, b: `${items[k].t} (${items[k].a || 'no maker'}, ${items[k].y || 'no year'})` });
  }
  return { details, maybe, dates };
}
// The links to try: every link on the shelves, and the owner's own.
const links = (cat, db) => ROOMS.flatMap(dim => onShelves(cat, db, dim).filter(b => (b.source || b.mine) && https(b.url)).map(b => ({ id: b.id, url: b.url })));

/* ---------------- what may be written ---------------- */
// found: { details: [{id, creator, year, hook, about, link, wing, source:{name,url}}], same: [{pair, same:true|false}] }
// tried: links' answer { gone: [id], ok: [id] }, or nothing when links were not tried.
// Returns { ops, filled, listed, refused }. ops touch blanks in additions/ and state/checks only.
function check(cat, db, found, tried, versions, now) {
  const F = found || {}, out = { ops: [], filled: [], listed: [], refused: [] }, old = (db.state || {}).checks || {}, marked = marks(cat, db);
  const no = (t, why) => out.refused.push(`${t || '(no title)'}: ${why}`);
  const B = brief(cat, db, now), asked = new Map(B.details.map(d => [d.id, d])), looked = Object.assign({}, old.tried), judged = Object.assign({}, old.judged), gaps = {};
  for (const [id, d] of Object.entries(old.gaps || {})) if ((db.additions || {})[id]) gaps[id] = d;
  for (const d of list(F.details)) {
    const q = d && asked.get(d.id); if (!q) { no(d && d.id, 'not something that was asked about'); continue; }
    asked.delete(d.id);
    const a = db.additions[d.id], url = https((d.source || {}).url), named = text((d.source || {}).name, 80), any = d.creator || d.year || d.hook || d.link || d.wing, patch = {};
    if (any && !(url && named)) { no(q.title, 'needs a named source with an https:// link'); continue; }
    if (any) {
      if (q.missing.includes('creator') && text(d.creator, 120)) patch.a = text(d.creator, 120);
      if (q.missing.includes('year') && /^\d{4}$/.test(String(d.year || ''))) patch.y = String(d.year);
      if (q.missing.includes('hook') && text(d.hook, 300)) { patch.hook = text(d.hook, 300); patch.syn = text(d.about, 1500) || patch.hook; patch.by = 'librarian'; if (list(a.tags).includes('Unverified')) patch.tags = a.tags.filter(t => t !== 'Unverified'); }
      if (q.missing.includes('link')) { const link = https(d.link) || (a.isA ? '' : url); if (link) patch.url = link; if (link && a.isA) { patch.kind = a.isA; patch.isA = { __delete__: true }; } }
      if (a.anyShelf && d.wing) { if (cat.wings[q.room][d.wing]) { if (d.wing !== a.w) patch.w = d.wing; patch.anyShelf = { __delete__: true }; } else no(q.title, 'no such shelf in this room'); }
    }
    looked[d.id] = now;
    const left = gapsOf(Object.assign({}, a, patch)); if (left.length) gaps[d.id] = left; else delete gaps[d.id];
    if (Object.keys(patch).length) {
      const p = 'additions/' + d.id; out.ops.push(Object.assign({ op: 'update', path: p, data: patch }, versions[p] ? { ifVersion: versions[p] } : {}));
      out.filled.push(`${q.title}: ${q.missing.filter(m => !left.includes(m)).map(m => (m === 'hook' ? 'description' : m)).concat(patch.w ? ['shelf'] : []).join(', ')}`);
    }
  }
  const pairs = new Set(B.maybe.map(m => m.pair));
  for (const s of list(F.same)) { if (s && pairs.has(s.pair) && typeof s.same === 'boolean') judged[s.pair] = s.same; else no(s && s.pair, 'not a pair that was asked about'); }

  // The whole list is made again each time, so anything settled or no longer true drops off by itself.
  const L = [], titles = [], push = (c, t) => { const x = A.cleanCheck(c); if (x) { L.push(x); titles.push(`${x.dim}, ${{ dup: 'second copy', old: 'out of date', gone: 'broken link', gap: 'not confirmed' }[x.kind]}: ${t}`); } };
  const gone = new Set(tried ? list(tried.gone) : list(old.list).filter(c => c && c.kind === 'gone').map(c => c.item)), wentOk = new Set(tried ? list(tried.ok) : []);
  if (tried) list(old.list).forEach(c => { if (c && c.kind === 'gone' && !wentOk.has(c.item)) gone.add(c.item); });   // could not be tried this time: still as it was
  for (const dim of ROOMS) {
    const items = onShelves(cat, db, dim), taken = new Set();
    for (let i = 0; i < items.length; i++) for (let k = i + 1; k < items.length; k++) {
      const x = items[i], y = items[k], how = alike(dim, x, y); if (!(how === 'yes' || (how === 'maybe' && judged[pairId(x, y)] === true))) continue;
      const P = pickPair(x, y, marked); if (!P || taken.has(P.item.id) || taken.has(P.keep.id)) continue;
      taken.add(P.item.id); push({ id: 'dup_' + P.item.id, kind: 'dup', dim, item: P.item.id, keep: P.keep.id }, P.item.t);
    }
    for (const b of items) {
      if (taken.has(b.id)) continue;
      if (gone.has(b.id) && b.source && !marked(b)) { push({ id: 'gone_' + b.id, kind: 'gone', dim, item: b.id }, b.t); continue; }
      const m = b.source && !b.mine && !marked(b) ? oldLink(b, now) : '';
      if (m) push({ id: 'old_' + b.id, kind: 'old', dim, item: b.id, month: m }, b.t);
      else if (b.mine && gaps[b.add]) push({ id: 'gap_' + b.id, kind: 'gap', dim, item: b.id, gaps: gaps[b.add] }, b.t);
    }
  }
  const live = o => Object.fromEntries(Object.entries(o).filter(([id]) => (db.additions || {})[id])), doc = { at: now, list: L, tried: live(looked), judged, gaps };
  if (JSON.stringify([doc.list, doc.tried, doc.judged, doc.gaps]) !== JSON.stringify([old.list || [], old.tried || {}, old.judged || {}, old.gaps || {}]))
    out.ops.push(Object.assign({ op: 'set', path: 'state/checks', data: doc }, versions['state/checks'] ? { ifVersion: versions['state/checks'] } : {}));
  out.listed = titles;
  return out;
}
module.exports = { brief, check, links, monthOf, alike };
