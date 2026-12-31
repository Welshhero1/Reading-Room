// The weekly look for new albums, films, series and games (docs/plans/weekly-finds.md, REQ-226 to REQ-230).
// Claude looks things up; this decides, with no judgement of its own, what may be offered. Pure: no files, no network, no clock.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const src = f => fs.readFileSync(path.join(__dirname, '../../src/js', f), 'utf8');
const A = vm.runInContext(src('05b-kept-items.js') + '\n' + src('05c-finds.js') + '\n;({ cleanFind, findsList, sameFind, plainTitle, workId, FINDS_MAX, LINK_KINDS })', vm.createContext({ URL }));

const ROOMS = ['music', 'screen', 'games'], ALL = [...ROOMS, 'books'];   // books: only podcasts and channels; new books have a weekly task of their own
const LINKS_MAX = 2, ALIVE_DAYS = 120;   // at most two waiting in a room, one new one a week, and still making episodes (REQ-238)
const DAY = 86400000, STALE_DAYS = 28;
const list = x => (Array.isArray(x) ? x : []);
const dimOf = a => a.dim || 'books';

// Everything known about one room: what is held, turned down, and already offered.
function roomState(cat, db, dim, now) {
  const state = db.state || {}, taste = state.taste || {}, own = (state.owned || {}).map || {}, R = dim === 'books' ? { titles: cat.books.filter(b => !b.source && !b.inSeries) } : cat[dim];
  const have = [...(R.albums || R.titles || []), ...(R.fresh || [])].map(b => ({ id: b.id, t: b.t, a: b.a, y: String(b.y || ''), w: b.w }));
  // An addition made before the rooms had one record each is known in the room as u_<id>.
  Object.entries(db.additions || {}).forEach(([id, a]) => { if (a && a.t && a.kind === 'book' && !a.isA && dimOf(a) === dim) have.push({ id, also: 'u_' + id, t: a.t, a: a.a || '', y: String(a.y || ''), w: a.w }); });
  const links = (dim === 'books' ? cat.books.filter(b => b.source) : R.links || []).map(b => ({ id: b.id, t: b.t, a: b.a, url: b.url }));
  Object.entries(db.additions || {}).forEach(([id, a]) => { if (a && a.t && (a.kind !== 'book' || a.isA) && dimOf(a) === dim) links.push({ id, also: 'u_' + id, t: a.t, a: a.a || '', url: a.url || '' }); });
  const dislike = list(taste.dislike).filter(d => d && d.t && dimOf(d) === dim);
  const docs = Object.entries(db.finds || {}).map(([id, d]) => A.cleanFind(d, id)).filter(f => f && f.dim === dim);
  const shown = A.findsList({ dim, docs, have: have.concat(links), dislike, hidden: list(taste.hidden), later: (state.finds || {}).later, now });
  const waiting = A.findsList({ dim, docs: docs.filter(d => d.kind), have: links, dislike, hidden: list(taste.hidden), later: (state.finds || {}).later, now }).show;
  return { have, links, waiting, dislike, docs, shown, hidden: new Set(list(taste.hidden)), like: new Set(list(taste.like)), owned: id => (id in own ? !!own[id] : list(cat.ownedDefault).includes(id)), journey: db.journey || {} };
}
// A suggestion nobody has answered for four weeks makes way. One set aside for later is counted from when it comes back.
function stale(L, later, now) {
  return L.filter(f => now - Math.max(f.at, +((later || {})[f.id] || {}).until || 0) > STALE_DAYS * DAY);
}
const space = (S, old) => Math.max(0, A.FINDS_MAX - (S.shown.show.length - old.length));
const linkSpace = (S, old) => (S.waiting.length - old.length < LINKS_MAX ? 1 : 0);

// What Claude needs before looking: one room at a time, titles and makers only. Notes, dates and money are never in it.
function brief(cat, db, now) {
  const later = ((db.state || {}).finds || {}).later;
  return ALL.map(dim => {
    const S = roomState(cat, db, dim, now), line = b => `${b.t}${b.a ? ` (${b.a})` : ''}`, ids = b => [b.id, b.also].filter(Boolean);
    const j = b => ids(b).map(i => S.journey[i]).find(Boolean) || {}, gone = b => ids(b).some(i => S.hidden.has(i) || S.dislike.some(d => d.id === i));
    const free = dim === 'books' ? 0 : space(S, stale(S.shown.show, later, now)), top = linkSpace(S, stale(S.waiting, later, now));
    return { room: dim, space: free, topShelf: dim === 'books' ? top : Math.min(top, free), wings: cat.wings[dim],
      loves: S.have.concat(S.links).filter(b => !gone(b) && (ids(b).some(i => S.owned(i) || S.like.has(i)) || +j(b).rate >= 4)).map(line),
      wants: S.have.concat(S.links).filter(b => !gone(b) && ['want', 'reading'].includes(j(b).st)).map(line),
      notForMe: S.dislike.filter(d => !d.cleared).map(line),
      doNotOffer: [...new Set([...S.have, ...S.links, ...S.dislike, ...S.docs].map(line))] };
  });
}

// "Slow Horses: Series 5" is Slow Horses.
const showTitle = t => A.plainTitle(String(t || '').replace(/[\s:,–—-]*\b(season|series)\s+(\d+|one|two|three|four|five|six)\s*$/i, ''));
const address = u => String(u || '').toLowerCase().replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/(archive)?\/*$/, '');
function same(dim, x, y) {
  if (x.url && y.url && address(x.url) === address(y.url)) return true;
  if (A.sameFind(x, y)) return true;
  if (dim === 'music' || dim === 'books' || x.kind || y.kind) return false;   // many albums share a title
  // Films, series and games are credited in different ways, so the title decides, unless the years say it is a remake.
  if (!showTitle(x.t) || showTitle(x.t) !== showTitle(y.t)) return false;
  const a = parseInt(x.y, 10), b = parseInt(y.y, 10);
  return !(a && b && Math.abs(a - b) > 10);
}

// found: [{room, wing, title, creator, year, released, hook, why, source: {name, url}}], best first in each room.
// For the top shelf: also kind (podcast, youtube, substack, newsletter, site) and link; released is then the date of its newest episode or issue.
// Returns {ops, added, retired, refused, short}. ops touch finds/ only.
function check(cat, db, found, versions, now) {
  const later = ((db.state || {}).finds || {}).later, today = new Date(now).toISOString().slice(0, 10);
  const out = { ops: [], added: [], retired: [], refused: [], short: [] };
  const no = (c, why) => out.refused.push(`${(c && c.title) || '(no title)'}: ${why}`);
  const items = list(found);
  items.filter(c => !c || !ALL.includes(c.room)).forEach(c => no(c, 'the room must be music, screen, games or books'));
  ALL.forEach(dim => {
    const S = roomState(cat, db, dim, now), books = dim === 'books', old = books ? [] : stale(S.shown.show, later, now), oldLinks = stale(S.waiting, later, now), room = books ? 1 : space(S, old), taken = [];
    let top = linkSpace(S, oldLinks);
    items.filter(c => c && c.room === dim).forEach(c => {
      if (!cat.wings[dim][c.wing]) return no(c, 'no such shelf in this room');
      const link = !!c.kind && c.kind !== 'book';
      if (link && !Object.hasOwn(A.LINK_KINDS, c.kind)) return no(c, 'not a kind of link the top shelf holds');
      if (books && !link) return no(c, 'new books come from their own weekly task');
      if (link ? !c.title || !c.creator : !c.title || !c.creator || !/^\d{4}$/.test(String(c.year || ''))) return no(c, link ? 'needs a title and a maker' : 'needs a title, a maker and a four-figure year');
      const day = String(c.released || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day))) return no(c, link ? 'needs the date of its newest episode' : 'needs its release date');
      if (day > today) return no(c, 'not out yet');
      if (link && now - Date.parse(day) > ALIVE_DAYS * DAY) return no(c, 'nothing new for four months');
      if (link && !/^https:\/\//.test(String(c.link || ''))) return no(c, 'needs its own https:// link');
      if (!String(c.hook || c.why || '').trim()) return no(c, 'needs a reason');
      const f = A.cleanFind({ dim, w: c.wing, t: c.title, a: c.creator, y: link ? '' : c.year, kind: link ? c.kind : undefined, url: link ? c.link : undefined, hook: c.hook, why: c.why, src: c.source, by: 'curator', at: now - taken.length }, 'x');
      if (!f || !f.t) return no(c, 'has no usable title');
      if (!f.src || !f.src.name) return no(c, 'needs a named source with an https:// link');
      f.id = 'f_' + A.workId(f, dim).slice(2);   // not r_: that is how the room knows the weekly books
      if ((link ? S.links : S.have).some(h => same(dim, h, f))) return no(c, 'already in the room');
      if (S.dislike.some(d => d.id === f.id || same(dim, d, f))) return no(c, 'turned down before');
      if (S.docs.some(d => d.id === f.id || same(dim, d, f))) return no(c, 'offered before');
      if (taken.some(d => same(dim, d, f))) return no(c, 'found twice');
      if (taken.length >= room) return no(c, 'no space this week');
      if (link && !top) return no(c, 'one podcast or channel a week, and two waiting at most');
      if (link) top = 0;
      taken.push(f);
    });
    // Old ones go only when something new takes their place, so a thin week never empties the list.
    const spare = Math.max(0, S.shown.show.length + taken.length - A.FINDS_MAX);
    const byAge = L => L.slice().sort((a, b) => a.at - b.at);
    const goes = taken.some(f => f.kind) ? byAge(oldLinks).slice(0, Math.max(0, S.waiting.length + 1 - LINKS_MAX)) : [];
    if (!books) byAge(old).filter(f => !goes.some(g => g.id === f.id)).slice(0, Math.max(0, spare - goes.length)).forEach(f => goes.push(f));
    goes.forEach(f => { const p = 'finds/' + f.id; out.retired.push(`${dim}: ${f.t}`); out.ops.push(Object.assign({ op: 'delete', path: p }, versions[p] ? { ifVersion: versions[p] } : {})); });
    taken.forEach(f => { const id = f.id, data = Object.fromEntries(Object.entries(f).filter(([k, v]) => k !== 'id' && v)); out.added.push(`${dim}: ${f.t}`); out.ops.push({ op: 'set', path: 'finds/' + id, data }); });
    if (!books && taken.length < room) out.short.push(`${dim}: ${taken.length} found for ${room} space${room === 1 ? '' : 's'}`);
  });
  return out;
}

// Of the suggestions answered so far, how many were kept.
function answers(db) {
  const T = (db.state || {}).taste || {}, passed = new Set(list(T.dislike).filter(Boolean).map(d => d.id));
  return ROOMS.map(dim => { const ids = Object.keys(db.finds || {}).filter(id => (db.finds[id] || {}).dim === dim);
    const kept = ids.filter(id => (db.additions || {})[id]).length, no = ids.filter(id => !(db.additions || {})[id] && passed.has(id)).length;
    return `${dim}: kept ${kept} of ${kept + no} answered`; });
}
module.exports = { brief, check, answers, ROOMS };
