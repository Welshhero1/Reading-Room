// A private copy of the account database, and the way back (docs/plans/faster-sync.md, REQ-208). Pure: no files, no network.
'use strict';
const COLLECTIONS = ['journey', 'state', 'additions', 'refresh', 'notebooks', 'finds'];
const SKIP = new Set(['state/drive-sync']);   // the job's own bookkeeping: never put back an old one
const same = (a, b) => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
function sortKeys(v) { return Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sortKeys(v[k])])) : v; }

function save(db, date) {
  const collections = {};
  for (const c of COLLECTIONS) collections[c] = (db && db[c]) || {};
  return { format: 'multimedia-backup-1', date, collections };
}

// The writes that take the room back to the copy. Every restored mark gets the time of the restore, or a device holding a newer
// copy would undo it (newest wins, REQ-062, REQ-201, REQ-202). Items added since are kept, unless exact is true.
function restore(copy, db, versions, now, exact) {
  if (!copy || copy.format !== 'multimedia-backup-1' || !copy.collections) throw new Error('not a Multimedia backup');
  const ops = [], kept = [];
  const put = (path, op) => ops.push(Object.assign({ path }, op, versions[path] ? { ifVersion: versions[path] } : {}));
  const stamp = (path, data, old) => {
    const d = JSON.parse(JSON.stringify(data)), all = ids => Object.fromEntries([...new Set(ids)].filter(Boolean).map(id => [id, now]));
    if (path.startsWith('journey/')) d.upd = now;
    if (path.startsWith('state/keep_')) { if (d.gone) d.gone = now; else d.at = now; }
    if (/^state\/(star|nova)_/.test(path)) d.at = now;
    if (path === 'state/owned') { const o = (old && old.map) || {}; if (exact) { for (const id of Object.keys(o)) { if (!(id in d.map)) d.map[id] = false; } } else d.map = Object.assign({}, o, d.map); d.at = all(Object.keys(d.map)); }
    if (path === 'state/taste') { const ids = t => [...((t && t.like) || []), ...((t && t.dislike) || []).map(x => x && x.id), ...((t && t.hidden) || [])]; d.at = all(ids(d).concat(ids(old)));
      if (!exact && old) { const known = new Set(ids(d)); for (const k of ['like', 'dislike', 'hidden']) d[k] = (d[k] || []).concat((old[k] || []).filter(x => !known.has(k === 'dislike' ? x && x.id : x))); } }
    return d;
  };
  for (const c of COLLECTIONS) {
    const then = copy.collections[c] || {}, today = (db && db[c]) || {};
    for (const id of Object.keys(then)) { const p = `${c}/${id}`; if (SKIP.has(p) || same(then[id], today[id])) continue; put(p, { op: 'set', data: stamp(p, then[id], today[id]) }); }
    for (const id of Object.keys(today)) {
      const p = `${c}/${id}`; if (id in then || SKIP.has(p)) continue;
      if (!exact) { kept.push(p); continue; }
      if (c === 'journey') put(p, { op: 'set', data: { upd: now } });
      else if (p.startsWith('state/keep_')) put(p, { op: 'set', data: { gone: now } });
      else put(p, { op: 'delete' });
    }
  }
  return { ops, kept };
}
module.exports = { save, restore, COLLECTIONS };
