// Turns the catalogue (load-catalogue.js) and the owner's tracking (the account database) into the five Drive files.
// Pure: no files, no network, no clock (the date is passed in), so tests/drive-export.spec.js can check it.
// Plan and requirements: docs/plans/drive-export.md, REQ-173 to REQ-182.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
// Which weekly books show, which marked ones are kept, and what New for you holds: the app's own rules (src/js/05b-kept-items.js
// and 05c-finds.js, REQ-200, REQ-203, REQ-219).
const appRules = f => fs.readFileSync(path.join(__dirname, '../../src/js', f), 'utf8');
const KEPT_RULES = vm.runInContext(appRules('05b-kept-items.js') + '\n' + appRules('05c-finds.js') + '\n;({ weeklyShelf, keptShelf, KEEP_PREFIX, cleanFind, refreshFinds, findsList, findReason })', vm.createContext({}));
// The galaxy's groups, by the app's own data and rules (src/js/03c-groups-data.js and 05f-groups.js, REQ-246).
const GROUP_RULES = vm.runInContext(appRules('03c-groups-data.js') + '\n' + appRules('05f-groups.js') + '\n;({ GROUPS_DATA, groupsOf, groupMakers })', vm.createContext({}));

const ROOMS = ['books', 'music', 'screen', 'games'];
const WING_KEYS = ['ai', 'sf', 'sci', 'lead'];
const FILES = { books: 'Books.md', music: 'Music.md', screen: 'TV and Films.md', games: 'Games.md', overview: 'Overview.md' };
const PREFIX = { books: 'B', music: 'M', screen: 'T', games: 'G' };
const ROOM_TITLE = { books: 'Books', music: 'Music', screen: 'TV and Films', games: 'Games' };
const ROOM_NAME = { books: 'The Reading Room', music: 'The Music Room', screen: 'The Screening Room', games: 'The Games Room' };
// Each room's own words for the three statuses (the journey buttons in each room).
const STATUS_WORDS = {
  books: { want: 'Want to read', reading: 'Reading now', done: 'Finished' },
  music: { want: 'Want to hear', reading: 'Listening', done: 'Heard' },
  screen: { want: 'Want to watch', reading: 'Watching', done: 'Watched' },
  games: { want: 'Want to play', reading: 'Playing', done: 'Played' },
};
const NOT_STARTED = 'not started';
const SHELF = {
  fresh: { books: 'New & latest', music: 'New & upcoming', screen: 'New & trending', games: 'New & upcoming' },
  main: { books: 'Favourites', music: 'Favourites', screen: 'Favourites', games: 'Favourites' },
  links: { books: 'Links & notebooks', music: 'Links', screen: 'Links', games: 'Links' },
};
const SHELF_ORDER = ['fresh', 'main', 'links'];
const LEFT_SHELF = 'Left the shelves';
const REMOVED = 'Removed from the shelves';   // one line each, not items: a reader of the files must not take them for the collection (REQ-240)
// The fixed shape of every item: these lines, in this order, always present (REQ-176).
const FIELDS = ['id', 'creator', 'year', 'categories', 'also in', 'type', 'release', 'status', 'on my list', 'owned', 'liked', 'rating',
  'added to list', 'started', 'finished', 'notes', 'link', 'group'];
const ADDED_TYPE = { books: 'Book', music: 'Album', screen: 'Film or series', games: 'Game' };

const one = s => String(s == null ? '' : s).replace(/\s*\n+\s*/g, ' / ').replace(/\s+/g, ' ').trim();
const day = ms => { const n = +ms; return n > 0 ? new Date(n).toISOString().slice(0, 10) : ''; };
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const safeUrl = u => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch (e) { return ''; } };
const norm = s => one(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/* ---------------- the database snapshot ---------------- */
// db: { journey:{id:entry}, state:{id:data}, additions:{id:data}, refresh:{wing:data}, notebooks:{id:data}, finds:{id:data} }
function tracking(db) {
  const st = (db && db.state) || {};
  const taste = st.taste || {};
  return {
    journey: (db && db.journey) || {},
    owned: (st.owned && st.owned.map) || {},
    like: new Set(Array.isArray(taste.like) ? taste.like : []),
    dislike: new Set((Array.isArray(taste.dislike) ? taste.dislike : []).map(x => x && x.id).filter(Boolean)),
    dislikeList: Array.isArray(taste.dislike) ? taste.dislike : [],
    hidden: new Set(Array.isArray(taste.hidden) ? taste.hidden : []),
  };
}

/* ---------------- the catalogue, as each room shows it ---------------- */
function freshRelease(b) {
  if (b.start) return b.w === 'ai' ? `Learn step ${b.rank}` : `Start here #${b.rank}`;
  return one(b.when || (b.status === 'coming' ? `Coming ${b.date || ''}` : b.date ? `Out ${b.date}` : ''));
}

// The weekly refresh replaces a wing's New & latest books (not its path steps), as applyRefresh does in 30-librarian.js.
function refreshFor(db, wing, S) {
  const doc = db && db.refresh && db.refresh[wing];
  const shelf = doc && KEPT_RULES.weeklyShelf(doc.books, wing, S);
  if (!shelf) return null;
  const list = shelf.map(({ id, raw: x }, i) => {
    const rank = Math.max(1, Math.min(99, parseInt(x.rank, 10) || i + 1));
    const status = x.status === 'coming' ? 'coming' : 'out';
    return { id, w: wing, t: x.t, a: x.a, y: x.y || String(x.date || '').slice(0, 4), fresh: true, rank, status, date: x.date,
      when: x.when || (status === 'coming' ? `Coming ${x.date || ''}` : `Out now · ${x.date || ''}`), hook: x.hook, tags: x.tags, syn: x.syn, refresh: true };
  });
  return { list, updated: String(doc.updated || '') };
}

function buildItems(cat, db, today) {
  const items = { books: [], music: [], screen: [], games: [] };
  const issues = [];
  const wingName = (room, w) => (cat.wings[room] || {})[w] || w;
  const makers = {}; for (const [room, list] of [['books', cat.books], ['music', cat.music.albums], ['screen', cat.screen.titles], ['games', cat.games.titles]]) makers[room] = GROUP_RULES.groupMakers(list || [], GROUP_RULES.GROUPS_DATA[room].systems, GROUP_RULES.GROUPS_DATA[room].tags);
  // raw: the item as the app holds it. Links and notebooks have no group.
  const groupName = (room, raw) => { const G = GROUP_RULES.GROUPS_DATA[room], k = GROUP_RULES.groupsOf(raw, G.systems, G.tags, makers[room], room)[0]; return (G.systems.find(s => s.key === k) || {}).name || ''; };
  const push = (room, it, raw) => items[room].push(Object.assign({ room, wingName: wingName(room, it.wing), group: raw ? groupName(room, raw) : '' }, it));

  // Books (the Reading Room's own view)
  const books = cat.books;
  const byId = new Map(books.map(b => [b.id, b]));
  const refreshed = {};
  const T = tracking(db), kept = {}, permanent = new Set(books.filter(b => !(b.fresh && !b.start && !b.source)).map(b => b.id));
  for (const [k, v] of Object.entries((db && db.state) || {})) if (k.startsWith(KEPT_RULES.KEEP_PREFIX)) kept[k.slice(KEPT_RULES.KEEP_PREFIX.length)] = v;
  const S = { journey: T.journey, owned: id => (id in T.owned) ? !!T.owned[id] : cat.ownedDefault.includes(id), like: [...T.like], dislike: T.dislikeList, hidden: [...T.hidden], today, permanent: id => permanent.has(id), kept };
  for (const w of WING_KEYS) refreshed[w] = refreshFor(db, w, S);
  const replaced = books.filter(b => b.fresh && !b.start && !b.source && refreshed[b.w]);
  const bookList = books.filter(b => !replaced.includes(b));
  for (const w of WING_KEYS) if (refreshed[w]) bookList.push(...refreshed[w].list);
  // Marked new books the refresh has since dropped sit with the Favourites, as in the room.
  for (const k of KEPT_RULES.keptShelf(kept, bookList.filter(b => !b.source), S)) bookList.push({ id: k.id, w: WING_KEYS.includes(k.w) ? k.w : 'ai', t: k.t, a: k.a, y: k.y, hook: k.hook, tags: k.tags, syn: k.syn });
  for (const b of bookList) {
    if (!b || !b.id || !b.t || b.inSeries) continue;
    if (b.source) { push('books', { appId: b.id, wing: b.w, shelf: 'links', title: b.t, creator: b.a, type: (cat.kinds[b.kind] || {}).label || b.kind, link: safeUrl(b.url), hook: b.hook }); continue; }
    if (b.fresh) { push('books', { appId: b.id, wing: b.w, shelf: 'fresh', title: b.t, creator: b.a, year: b.y, type: 'Book', release: freshRelease(b), hook: b.hook, rank: b.rank, refresh: !!b.refresh }, b); continue; }
    if (b.series) {
      push('books', { appId: b.id, wing: b.w, shelf: 'main', title: b.t, creator: b.a, year: b.y, type: `Series (${b.vols.length} books)`, hook: b.hook, vols: b.vols.map(v => v.id) }, b);
      b.vols.forEach((v, i) => { const m = byId.get(v.id) || {};
        push('books', { appId: v.id, wing: b.w, shelf: 'main', sub: b.t, title: v.t || m.t || `${b.t}, book ${i + 1}`, creator: m.a || b.a, year: m.y || v.y || '', type: `Series book ${i + 1}`, hook: m.hook, seriesId: b.id }, m.id ? m : Object.assign({}, b, { id: v.id, vols: b.vols })); });
      continue;
    }
    push('books', { appId: b.id, wing: b.w, shelf: 'main', title: b.t, creator: b.a, year: b.y, type: 'Book', hook: b.hook }, b);
  }
  // Notebooks (Gemini Notebook links the owner shelved)
  for (const [id, n] of Object.entries((db && db.notebooks) || {})) {
    const list = Array.isArray(n && n.list) ? n.list : [Object.assign({ id }, n)];
    for (const x of list) if (x && x.id && x.url) push('books', { appId: 'nb_' + x.id, wing: WING_KEYS.includes(x.w) ? x.w : 'ai', shelf: 'links', title: x.title || 'Untitled notebook', creator: 'Your notebook', type: 'Gemini Notebook', link: safeUrl(x.url), note: x.note });
  }
  // The other rooms
  for (const [room, X] of [['music', cat.music], ['screen', cat.screen], ['games', cat.games]]) {
    const typeOf = b => room === 'music' ? 'Album' : one(b.form || (room === 'games' ? 'Game' : ''));
    for (const b of X.fresh || []) if (b && b.id && b.t) push(room, { appId: b.id, wing: b.w, shelf: 'fresh', title: b.t, creator: b.a, year: b.y, type: typeOf(b), release: freshRelease(b), hook: b.hook, rank: b.rank }, b);
    for (const b of X[room === 'music' ? 'albums' : 'titles'] || []) if (b && b.id && b.t) push(room, { appId: b.id, wing: b.w, shelf: 'main', title: b.t, creator: b.a, year: b.y, type: typeOf(b), hook: b.hook }, b);
    for (const b of X.links || []) if (b && b.id && b.t) push(room, { appId: b.id, wing: b.w, shelf: 'links', title: b.t, creator: b.a, type: (cat.kinds[b.kind] || {}).label || b.kind || 'Website', link: safeUrl(b.url), hook: b.hook });
  }
  // The owner's own additions, in every room
  for (const [id, a] of Object.entries((db && db.additions) || {})) {
    if (!a || !a.t) continue;
    const room = ROOMS.includes(a.dim) ? a.dim : 'books';
    const wing = WING_KEYS.includes(a.w) ? a.w : 'ai';
    const isItem = a.kind === 'book';
    push(room, { appId: 'u_' + id, wing, shelf: isItem ? 'main' : 'links', title: a.t, creator: a.a || '', year: a.y || '', type: a.isA ? (cat.kinds[a.isA] || {}).label || a.isA : isItem ? ADDED_TYPE[room] : ((cat.kinds[a.kind] || {}).label || a.kind), link: safeUrl(a.url), note: a.note, mine: true, added: a.added, hook: a.hook }, isItem && !a.isA ? { id: 'u_' + id, w: wing, t: a.t, a: a.a, tags: a.tags, hook: a.hook, syn: a.syn } : null);
  }

  // One entry per app id in a room; an id seen twice is kept once and reported (REQ-178).
  const roomOf = new Map();
  for (const room of ROOMS) {
    const seen = new Map();
    items[room] = items[room].filter(it => { if (seen.has(it.appId)) { issues.push(`${ROOM_TITLE[room]}: the app id "${it.appId}" appears twice; listed once.`); return false; } seen.set(it.appId, it); return true; });
    for (const it of items[room]) { if (roomOf.has(it.appId)) issues.push(`The app id "${it.appId}" is in both ${ROOM_TITLE[roomOf.get(it.appId)]} and ${ROOM_TITLE[room]}; its tracking is shared between them.`); else roomOf.set(it.appId, room); }
  }
  // Built-in new books the weekly refresh took off the shelf: kept aside so tracked ones can go under Left the shelves.
  const spare = replaced.map(b => ({ room: 'books', appId: b.id, wing: b.w, wingName: wingName('books', b.w), shelf: 'left', shelfName: SHELF.fresh.books, title: b.t, creator: b.a, year: b.y, type: 'Book', release: freshRelease(b), hook: b.hook, group: groupName('books', b), left: true }));
  return { items, issues, refreshed, spare, weekly: KEPT_RULES.refreshFinds((db && db.refresh) || {}, S) };
}

/* ---------------- the previous files: stable ids, blocks, change logs ---------------- */
function parseFile(text) {
  const out = { ids: new Map(), blocks: new Map(), removed: new Map(), log: [], body: '' };
  if (!text) return out;
  const t = String(text).replace(/\r\n/g, '\n');
  const li = t.search(/^## Change log[ \t]*$/m);
  out.body = li >= 0 ? t.slice(0, li) : t;
  if (li >= 0) out.log = t.slice(li).split('\n').slice(1).filter(l => /^- /.test(l));
  const re = /^### ([BMTG]-\d{4}) \| (.*)\n((?:- .*\n?)*)/gm;
  let m;
  while ((m = re.exec(out.body))) {
    const f = {};
    for (const line of m[3].split('\n')) { const k = line.match(/^- ([a-z ]+):[ ]?(.*)$/); if (k) f[k[1]] = k[2]; }
    if (f.id) { out.ids.set(f.id, m[1]); out.blocks.set(f.id, Object.assign({ code: m[1], title: m[2] }, f)); }
  }
  // Removed items keep their number here, so one that is put back is still the same item.
  for (const l of (out.body.split(`\n## ${REMOVED}\n`)[1] || '').split('\n')) { const r = l.match(/^- ([BMTG]-\d{4}) \| (.*) \| (.*) \| id (\S+)$/); if (r) { out.ids.set(r[4], r[1]); out.removed.set(r[4], { id: r[4], code: r[1], title: r[2], creator: r[3] }); } }
  return out;
}
const nextFromOverview = text => { const m = String(text || '').match(/^- next ids: (.*)$/m), o = {};
  if (m) for (const x of m[1].split(',')) { const k = x.trim().match(/^([BMTG])-(\d{4})$/); if (k) o[k[1]] = +k[2]; } return o; };
const codeNum = c => +String(c).slice(2);
const pad = n => String(n).padStart(4, '0');

/* ---------------- one item ---------------- */
function itemFields(it, T, cat, prevBlock) {
  const j = T.journey[it.appId] || {};
  const words = STATUS_WORDS[it.room];
  const ownedRaw = id => (id in T.owned) ? !!T.owned[id] : cat.ownedDefault.includes(id);
  let owned = ownedRaw(it.appId) ? 'yes' : 'no';
  if (it.vols) { const have = it.vols.map((v, i) => ownedRaw(v) ? i + 1 : 0).filter(Boolean);
    owned = have.length === it.vols.length ? 'yes' : have.length ? `part (book ${have.join(', ')})` : 'no'; }
  const liked = T.dislike.has(it.appId) ? (T.hidden.has(it.appId) ? 'not for me (hidden)' : 'not for me') : T.like.has(it.appId) ? 'yes' : 'no';
  const notes = [it.note, j.note].map(one).filter(Boolean).join(' / ');
  const cats = [it.wingName, it.shelfName].concat(it.sub ? [it.sub] : []).join(' > ');
  return {
    id: it.appId, creator: one(it.creator), year: one(it.year), categories: cats, 'also in': (it.alsoIn || []).join('; '), type: one(it.type), release: one(it.release),
    status: words[j.st] || NOT_STARTED, 'on my list': (j.st === 'want' || j.st === 'reading') ? 'yes' : 'no', owned, liked,
    rating: j.rate ? `${j.rate}/5` : '', 'added to list': (j.st === 'want' || j.st === 'reading') ? day(j.since) : '', started: one(j.started || (prevBlock && j.st ? prevBlock.started : '') || ''), finished: j.st === 'done' ? one(j.done) : '',
    notes, link: one(it.link), group: one(it.group),
  };
}
function itemText(code, title, f) { return [`### ${code} | ${one(title)}`].concat(FIELDS.map(k => `- ${k}: ${f[k] == null ? '' : f[k]}`.replace(/ +$/, ''))).join('\n'); }
const hasTracking = (id, T) => { const j = T.journey[id]; return !!(j && (j.st || j.rate || j.note)) || (id in T.owned && T.owned[id]) || T.like.has(id) || T.dislike.has(id); };

// Taken off the shelves by the owner, with nothing of theirs on it. Something they rated, noted, finished, liked or own stays listed.
const isRemoved = (it, T, cat) => { const j = T.journey[it.appId], own = id => (id in T.owned ? !!T.owned[id] : cat.ownedDefault.includes(id));
  return (T.hidden.has(it.appId) || T.hidden.has(it.seriesId)) && !(j && (j.st || j.rate || j.note)) && !it.note && !own(it.appId) && !(it.vols || []).some(own) && !T.like.has(it.appId); };

/* ---------------- the whole export ---------------- */
// prev: { books, music, screen, games, overview } previous file texts (any may be empty); opts: { date, picks:[{id, why}], who }
function render(cat, db, prev, opts) {
  const today = opts.date;
  const who = opts.who || 'Claude';
  const T = tracking(db);
  const { items, issues, refreshed, spare, weekly } = buildItems(cat, db, today);
  const parsed = {}; for (const room of ROOMS) parsed[room] = parseFile(prev && prev[room]);
  const parsedOverview = parseFile(prev && prev.overview);
  const next = nextFromOverview(prev && prev.overview);

  // Stable ids: keep every number already given; new items take the next number, never a used one (REQ-175).
  const codeOf = new Map(), removed = {};
  for (const room of ROOMS) {
    const P = PREFIX[room];
    let max = Math.max(0, (next[P] || 1) - 1, ...[...parsed[room].ids.values()].map(codeNum));
    const pos = it => WING_KEYS.indexOf(it.wing) * 10 + SHELF_ORDER.indexOf(it.shelf);
    items[room] = items[room].map((it, i) => [it, i]).sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1]).map(x => x[0]);
    for (const it of items[room]) {
      it.shelfName = SHELF[it.shelf][room];
      const old = parsed[room].ids.get(it.appId);
      it.code = old || `${P}-${pad(++max)}`;
      codeOf.set(it.appId, it.code);
    }
    // Items that left the shelves (a past weekly refresh, a removed addition) stay while they carry tracking.
    for (const [appId, blk] of parsed[room].blocks) {
      if (items[room].some(x => x.appId === appId) || !hasTracking(appId, T)) continue;
      const parts = String(blk.categories || '').split(' > ');
      items[room].push({ room, appId, code: blk.code, wing: '', wingName: parts[0] || '', shelf: 'left', shelfName: parts.slice(1).join(' > '), title: blk.title, creator: blk.creator, year: blk.year,
        type: blk.type, release: blk.release, link: blk.link, group: blk.group, note: '', left: true });
      codeOf.set(appId, blk.code);
    }
    if (room === 'books') for (const it of spare) {
      if (codeOf.has(it.appId) || !hasTracking(it.appId, T)) continue;
      it.code = parsed.books.ids.get(it.appId) || `${P}-${pad(++max)}`;
      items.books.push(it); codeOf.set(it.appId, it.code);
    }
    next[P] = max + 1;
    const off = items[room].filter(it => isRemoved(it, T, cat)), bar = v => one(v).replace(/ \| /g, ' / ');
    items[room] = items[room].filter(it => !off.includes(it));
    off.forEach(it => codeOf.delete(it.appId));
    removed[room] = off.map(it => ({ id: it.appId, code: it.code, title: bar(it.title), creator: bar(it.creator) }));
    // One the room no longer has a record of (a past weekly book) is remembered while it is still turned down.
    for (const r of parsed[room].removed.values()) if (T.hidden.has(r.id) && !codeOf.has(r.id) && !removed[room].some(x => x.id === r.id)) removed[room].push(r);
    removed[room].sort((a, b) => codeNum(a.code) - codeNum(b.code));
  }
  // "also in": the same title and maker twice in a room (e.g. an addition made in two wings) (REQ-178).
  for (const room of ROOMS) {
    const groups = new Map();
    for (const it of items[room]) { const k = norm(it.title) + '|' + norm(it.creator); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); }
    for (let g of groups.values()) {
      g = g.filter(it => !(it.vols && g.some(x => x.seriesId === it.appId)));
      if (g.length < 2) continue;
      g.forEach(it => { it.alsoIn = g.filter(x => x !== it).map(x => `${x.code} (${[x.wingName, x.shelfName].join(' > ')})`); });
      issues.push(`${ROOM_TITLE[room]}: "${one(g[0].title)}" is listed ${g.length} times (${g.map(x => x.code).join(', ')}).`);
    }
  }
  // Tracked ids found nowhere (not in any room, not kept from an earlier export).
  for (const id of Object.keys(T.journey)) if (!codeOf.has(id) && T.journey[id] && T.journey[id].st) issues.push(`Tracked as "${T.journey[id].st}" but not found in any room: app id "${id}" (probably a past weekly refresh, before this export kept them).`);

  const files = {};
  const changes = {};
  for (const room of ROOMS) {
    const lines = [`# ${ROOM_TITLE[room]}`, '', `${ROOM_NAME[room]}'s whole collection with your tracking, exported from Multimedia. Overview.md has the key to every field and value, the counts and what's in progress.`, ''];
    const bodyParts = [];
    const fieldsByCode = new Map();
    for (const w of WING_KEYS) for (const s of SHELF_ORDER) {
      const list = items[room].filter(it => it.wing === w && it.shelf === s);
      if (!list.length) continue;
      bodyParts.push(`## ${list[0].wingName} › ${SHELF[s][room]}`, '');
      for (const it of list) { const f = itemFields(it, T, cat, parsed[room].blocks.get(it.appId)); fieldsByCode.set(it.code, f); bodyParts.push(itemText(it.code, it.title, f), ''); }
    }
    const left = items[room].filter(it => it.left);
    if (left.length) {
      bodyParts.push(`## ${LEFT_SHELF}`, '', 'Items no longer on a shelf in the room (a past weekly refresh or a removed addition), kept here because you track them.', '');
      for (const it of left) { const f = itemFields(it, T, cat, parsed[room].blocks.get(it.appId)); f.categories = [it.wingName, it.shelfName].filter(Boolean).join(' > '); fieldsByCode.set(it.code, f); bodyParts.push(itemText(it.code, it.title, f), ''); }
    }
    if (removed[room].length) bodyParts.push(`## ${REMOVED}`, '', `Taken off the shelves by the owner. Not part of the collection: don't list, count or suggest them. To bring one back, add it again (see "How to update" in Overview.md).`, '',
      ...removed[room].map(r => `- ${r.code} | ${r.title} | ${r.creator} | id ${r.id}`), '');
    const body = bodyParts.join('\n');
    const prevBody = parsed[room].body.replace(/^Last updated: .*\n\n?/m, '');
    const newBodyCmp = lines.join('\n') + '\n' + body;
    const changed = norm(prevBody) !== norm(newBodyCmp);
    const summary = summarise(parsed[room], fieldsByCode, items[room], removed[room]);
    changes[room] = changed ? summary : null;
    const log = parsed[room].log.slice();
    if (changed) log.push(`- ${today} | export ${countExports(log) + 1} | ${summary} | ${who}`);
    files[room] = changed || !prev || !prev[room]
      ? lines.concat([`Last updated: ${today}`, '', body.replace(/\n+$/, ''), '', '## Change log'], log).join('\n') + '\n'
      : prev[room];
    items[room].fields = fieldsByCode;
  }

  // Overview.md (REQ-179)
  // Top picks: those passed in, or else last export's, while they still qualify.
  let picks = opts.picks || [];
  if (!picks.length && prev && prev.overview) {
    const appOf = new Map([...codeOf].map(([a, c]) => [c, a]));
    const sec = String(prev.overview).split("## Librarian's top picks")[1] || '';
    picks = sec.split('\n## ')[0].split('\n').map(l => l.match(/^- ([BMTG]-\d{4}) \| .*?\): (.+)$/)).filter(Boolean).map(m => ({ id: appOf.get(m[1]), why: m[2] }));
  }
  const finds = newForYou(db, T, items, weekly, today);
  const ov = overview(cat, db, T, items, issues, refreshed, today, picks, next, opts, finds, removed);
  const prevOvBody = parsedOverview.body.replace(/^Last updated: .*$/m, '');
  const ovChanged = ROOMS.some(r => changes[r]) || norm(prevOvBody) !== norm(ov.replace(/^Last updated: .*$/m, ''));
  const ovLog = parsedOverview.log.slice();
  if (ovChanged) ovLog.push(`- ${today} | export ${countExports(ovLog) + 1} | ${ROOMS.filter(r => changes[r]).map(r => `${ROOM_TITLE[r]}: ${changes[r]}`).join('; ') || 'counts and this week refreshed'} | ${who}`);
  files.overview = ovChanged || !(prev && prev.overview) ? ov + '\n## Change log\n' + ovLog.join('\n') + '\n' : prev.overview;
  changes.overview = ovChanged;
  return { files, changes, issues, items };
}
const countExports = log => log.filter(l => /\| export \d+ \|/.test(l)).length;

function summarise(prevParsed, fieldsByCode, list, off) {
  if (!prevParsed.blocks.size) return `first full export: ${list.length} items`;
  const nowIds = new Set(list.map(x => x.appId));
  const added = list.filter(x => !prevParsed.ids.has(x.appId));
  const offIds = new Set(off.map(r => r.id)), removed = [...prevParsed.blocks.values()].filter(b => !nowIds.has(b.id) && !offIds.has(b.id));
  const taken = off.filter(r => prevParsed.blocks.has(r.id)), back = list.filter(x => prevParsed.removed.has(x.appId));
  const codes = L => (L.length > 12 ? `${L.length} items` : L.map(x => x.code).join(', '));
  const status = list.filter(x => { const b = prevParsed.blocks.get(x.appId), f = fieldsByCode.get(x.code); return b && f && b.status !== f.status; });
  const other = list.filter(x => { const b = prevParsed.blocks.get(x.appId), f = fieldsByCode.get(x.code); return b && f && b.status === f.status && FIELDS.some(k => (b[k] || '') !== (f[k] || '')); });
  // The first export with groups gives every item one: said once, not as a change to each (REQ-246).
  const grouped = other.filter(x => { const b = prevParsed.blocks.get(x.appId), f = fieldsByCode.get(x.code); return !('group' in b) && FIELDS.every(k => k === 'group' || (b[k] || '') === (f[k] || '')); });
  const parts = [];
  if (added.length) parts.push(`added ${added.map(x => x.code).join(', ')}`);
  if (taken.length) parts.push(`taken off the shelves: ${codes(taken)}`);
  if (back.length) parts.push(`put back: ${codes(back)}`);
  if (removed.length) parts.push(`removed ${removed.map(b => b.code).join(', ')}`);
  if (status.length) parts.push(`status changed ${status.map(x => `${x.code} → ${fieldsByCode.get(x.code).status}`).join(', ')}`);
  if (other.length > grouped.length) parts.push(`details changed ${other.filter(x => !grouped.includes(x)).map(x => x.code).join(', ')}`);
  if (grouped.length) parts.push(`groups added to ${grouped.length} items`);
  return parts.join('; ') || 'layout updated';
}

// Each room's finds as New for you shows them (REQ-219). No ids: a find is not part of the collection until it is kept.
// Titles and reasons come from the web, so each is put on one line: it can never start a heading or a field.
function newForYou(db, T, items, weekly, today) {
  const docs = Object.entries((db && db.finds) || {}).map(([id, d]) => KEPT_RULES.cleanFind(d, id)).filter(Boolean);
  const added = Object.keys((db && db.additions) || {}).map(id => ({ id, t: '', a: '' }));
  const later = (((db && db.state) || {}).finds || {}).later || {};
  return ROOMS.flatMap(r => KEPT_RULES.findsList({ dim: r, docs, refresh: weekly, have: added.concat(items[r].map(it => ({ id: it.appId, t: one(it.title), a: one(it.creator), y: one(it.year) }))),
    dislike: T.dislikeList, hidden: [...T.hidden], later, now: Date.parse(today) }).show.map(f => {
    const why = KEPT_RULES.findReason(f);
    return `- ${ROOM_TITLE[r]}: ${one(f.t)}${f.a ? ` by ${one(f.a)}` : ''}${f.y ? ` (${one(f.y)})` : ''}${why ? `: ${one(why)}` : ''}`;
  }));
}

function overview(cat, db, T, items, issues, refreshed, today, picks, next, opts, finds, removed) {
  const L = ['# Multimedia overview', '', 'Your whole collection across the four rooms of Multimedia (The Reading Room), exported from the app. One file per room: Books.md, Music.md, TV and Films.md, Games.md.', '', `Last updated: ${today}`, `- next ids: ${ROOMS.map(r => `${PREFIX[r]}-${pad(next[PREFIX[r]])}`).join(', ')}`, ''];
  // Key
  L.push('## Key', '', 'Every item is written in the same shape, one field per line, in this order. Empty fields are left in place.', '');
  const key = {
    'id': "the app's own id for the item (never changes; the room uses it)",
    'creator': 'author, artist, director, studio or channel',
    'year': 'year of release (a range for a series)',
    'categories': "where it sits in the room: wing > shelf (> series). The wings and shelves are the room's own, named as the room names them",
    'also in': 'other places the same item is listed, by ID',
    'type': 'Book, Series (N books), Series book N, Album, the film or game form (Film, Series, Documentary, RPG, Puzzle…), or the kind of link (Podcast, YouTube channel, Website, Gemini Notebook…)',
    'release': 'New shelves only: Out now · date, Coming date, Learn step N or Start here #N (the path shelves)',
    'status': `${NOT_STARTED}, or the room's three words (table below)`,
    'on my list': 'yes when the status is Want or in progress (My list is exactly those), otherwise no',
    'owned': 'yes (golden, "in my collection"), no, or part (book 1, 3) for a series you own some of',
    'liked': 'yes (♥), no, not for me, or not for me (hidden) when it is also hidden from the shelves',
    'rating': '1/5 to 5/5, empty when not rated',
    'added to list': 'date it went on My list (while it is there)',
    'started': 'date it was first marked in progress by a voice edit (the room itself does not record this yet)',
    'finished': 'date it was marked finished',
    'notes': 'your own notes (your note on the item, or the note you wrote when you added it)',
    'link': 'web address, for links, notebooks and things you added',
    'group': 'the group it belongs to within its wing, as in the galaxy, such as Cosmos & physics; empty for links and notebooks. Good for "what have I got on…"',
  };
  for (const k of FIELDS) L.push(`- ${k}: ${key[k]}`);
  L.push('', '| Room | ID | Want | In progress | Done |', '|---|---|---|---|---|');
  for (const r of ROOMS) L.push(`| ${ROOM_TITLE[r]} | ${PREFIX[r]}-0000 | ${STATUS_WORDS[r].want} | ${STATUS_WORDS[r].reading} | ${STATUS_WORDS[r].done} |`);
  L.push('', '## How to update', '',
    'Ask Claude in any chat to change something ("mark Project Hail Mary as finished, four stars"). Claude cannot edit these files directly, so it does this:', '',
    `1. Find the item's ID (for example B-0042) in Books.md, Music.md, TV and Films.md or Games.md.`,
    `2. Create a new plain-text file in the Multimedia/_inbox folder${opts.inboxId ? ` (folder ID ${opts.inboxId})` : ''} named \`change <date> <short description>.txt\` (content type text/plain, not converted to a Google Doc).`,
    '3. Write one change per line: `<ID> | <field>: <value>`, for example:', '',
    '```', 'B-0042 | status: Finished', 'B-0042 | rating: 4/5', 'M-0003 | notes: Best on headphones, late at night', '```', '',
    'Fields that can be changed: status (not started, or the room\'s own words in the table above), rating (1 to 5, or empty), notes (one line, or empty), owned (yes or no; not on a whole series), liked (yes, no or not for me), started and finished (a date YYYY-MM-DD, or empty). Nothing else changes: not IDs, titles or categories, and items cannot be removed this way.', '',
    'To add something new, check it is not already listed, then create a file in the same folder named `add <date> <title>.txt` with one line per item, for example:', '',
    '```', 'NEW | room: Books | title: The Dispossessed | creator: Ursula K. Le Guin | wing: Science Fiction | status: Want to read | owned: yes', '```', '',
    'Only room (Books, Music, TV and Films or Games) and title are needed. The others are optional: creator, year, wing (one of the room\'s wings in the Counts table below), status, owned (yes or no), notes and link (https). For a podcast, YouTube channel, Substack, newsletter or website, start the title with that word, as in `title: Podcast: The Rest Is History`, and give its link if you have it. To bring back something listed under "Removed from the shelves", add it the same way, by its title: it returns to its own shelf with its old ID. It appears here, with its ID, after the next morning\'s export.', '',
    'Within 5 minutes the file is updated and a "voice edit" line is added to its Change log; the room catches up at its next sync, within about two hours in the daytime and often sooner. If nothing changed after 10 minutes, look in Multimedia/_inbox for a file renamed "rejected".');
  L.push('', 'Headings in each room file: `## Wing › Shelf`. Shelves in each wing, in the room\'s order: the new shelf (New & latest, New & upcoming or New & trending), Favourites, then Links (Links & notebooks in Books). "Left the shelves" at the end keeps items you track that are no longer on a shelf. IDs (B-, M-, T-, G- and four digits) never change and are never reused.', '');
  // Counts
  L.push('## Counts', '', '| Room | Items | Not started | Want | In progress | Done | Owned | Liked | Not for me |', '|---|---|---|---|---|---|---|---|---|');
  const allF = r => [...items[r].fields.values()];
  for (const r of ROOMS) { const f = allF(r), w = STATUS_WORDS[r], c = s => f.filter(x => x.status === s).length;
    L.push(`| ${ROOM_TITLE[r]} | ${f.length} | ${c(NOT_STARTED)} | ${c(w.want)} | ${c(w.reading)} | ${c(w.done)} | ${f.filter(x => x.owned === 'yes').length} | ${f.filter(x => x.liked === 'yes').length} | ${f.filter(x => x.liked.startsWith('not for me')).length} |`); }
  L.push('', '| Room | Wing | Shelf | Items |', '|---|---|---|---|');
  for (const r of ROOMS) for (const w of WING_KEYS) for (const s of SHELF_ORDER) { const n = items[r].filter(it => it.wing === w && it.shelf === s).length; if (n) L.push(`| ${ROOM_TITLE[r]} | ${cat.wings[r][w]} | ${SHELF[s][r]} | ${n} |`); }
  for (const r of ROOMS) { const n = items[r].filter(it => it.left).length; if (n) L.push(`| ${ROOM_TITLE[r]} | – | ${LEFT_SHELF} | ${n} |`); }
  if (ROOMS.some(r => removed[r].length)) L.push('', `Not counted above, because the owner took them off the shelves: ${ROOMS.filter(r => removed[r].length).map(r => `${ROOM_TITLE[r]} ${removed[r].length}`).join(', ')}. They are listed under "${REMOVED}" at the end of each file, and are not part of the collection.`);
  L.push('');
  // New this week
  L.push('## New this week', '', `The seven days to ${today}.`, '');
  const recent = d => d && daysBetween(d, today) >= 0 && daysBetween(d, today) < 7;
  let any = false;
  for (const w of WING_KEYS) { const R = refreshed[w], on = items.books.filter(it => it.refresh && it.wing === w); if (R && recent(R.updated) && on.length) { any = true;
    L.push(`- Weekly refresh, ${cat.wings.books[w]} › New & latest, restocked ${R.updated}: ${on.map(it => `${it.code} ${one(it.title)}`).join('; ')}`); } }
  for (const r of ROOMS) for (const it of items[r]) {
    const j = T.journey[it.appId];
    if (it.mine && recent(day(it.added))) { any = true; L.push(`- Added by you: ${it.code} | ${one(it.title)} (${ROOM_TITLE[r]})`); }
    if (j && j.st && recent(day(j.upd))) { any = true; L.push(`- ${STATUS_WORDS[r][j.st]}: ${it.code} | ${one(it.title)} (${ROOM_TITLE[r]}, ${day(j.upd)})`); }
  }
  if (!any) L.push('- Nothing new this week.');
  L.push('');
  // In progress
  L.push('## In progress', '');
  const prog = ROOMS.flatMap(r => items[r].filter(it => (T.journey[it.appId] || {}).st === 'reading').map(it => `- ${it.code} | ${one(it.title)} | ${one(it.creator)} | ${STATUS_WORDS[r].reading} (${ROOM_TITLE[r]})`));
  L.push(...(prog.length ? prog : ['- Nothing in progress.']), '');
  // Top picks: chosen from the owner's own catalogue only; never something passed on or finished (REQ-179)
  L.push("## Librarian's top picks", '');
  const all = new Map(ROOMS.flatMap(r => items[r].map(it => [it.appId, it])));
  const ok = it => it && !it.left && !T.dislike.has(it.appId) && !(T.journey[it.appId] || {}).st;
  let chosen = picks.map(p => ({ it: all.get(p && p.id), why: one(p && p.why) })).filter(p => ok(p.it) && p.why);
  if (!chosen.length) chosen = ROOMS.map(r => {
    const pool = items[r].filter(ok);
    const it = pool.find(x => itemFieldsOwned(x, T, cat)) || pool.find(x => x.shelf === 'fresh' && /^Out/.test(x.release || '')) || pool[0];
    return it && { it, why: one(it.hook) };
  }).filter(Boolean);
  L.push(...chosen.map(p => `- ${p.it.code} | ${one(p.it.title)} | ${one(p.it.creator)} (${ROOM_TITLE[p.it.room]}): ${p.why}`), '');
  // Needs attention
  L.push('## Needs attention', '');
  L.push(...(issues.length ? issues.map(x => `- ${x}`) : ['- Nothing.']), '');
  // New for you: suggestions, not the collection. Left out altogether when there are none. The Change log follows.
  if (finds.length) L.push('## New for you', '', 'Suggestions waiting in the app. They are not in your collection until you keep one.', '', ...finds, '');
  return L.join('\n');
}
const itemFieldsOwned = (it, T, cat) => (it.appId in T.owned) ? !!T.owned[it.appId] : cat.ownedDefault.includes(it.appId);

module.exports = { render, parseFile, buildItems, FIELDS, FILES, STATUS_WORDS, PREFIX, NOT_STARTED, ROOMS };
