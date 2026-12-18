// Serves the built page from a pretend address, with no web server and no internet:
// Three.js comes from node_modules, and fonts are skipped.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const URL = 'https://reading-room.test/';

// A stand-in for the artifact runtime's account database (window.claude.use("db")), for tests only.
// It holds { collection: { id: data } }, sends snapshots like the real one, and records what the app writes.
// It can also stand in for Claude calls (window.claude.use("sample")): each call returns the next scripted reply,
// as text, and records the prompt in window.__samplePrompts. A reply { throw: 'code' } fails the call with that error code;
// { hold: reply } waits until the test calls window.__releaseSample(), then answers with reply.
// Failures and other devices: window.__dbFailNext = n makes the next n writes (set or delete) fail with code 'unavailable'
// (options.dbFail sets it at start); window.__dbRemoteWrite(col, id, value) writes as another device would (null deletes),
// and every open snapshot listener hears about it.
function fakeRuntime(opts) {
  const data = JSON.parse(JSON.stringify(opts.db || {}));
  const replies = (opts.sample || []).slice();
  window.__samplePrompts = [];
  const sample = async prompt => {
    window.__samplePrompts.push(prompt);
    let r = replies.length ? replies.shift() : { matches: [], more: false, reason: 'no scripted reply' };
    if (r && r.hold !== undefined) { const held = r.hold; await new Promise(go => { window.__releaseSample = go; }); r = held; }
    if (r && r.throw) { const e = new Error(r.throw); e.code = r.throw; throw e; }
    return { text: typeof r === 'string' ? r : JSON.stringify(r) };
  };
  const subs = {};
  const snap = col => ({ metadata: { fromCache: false }, docs: Object.entries(data[col] || {}).map(([id, v]) => ({ id, data: () => JSON.parse(JSON.stringify(v)) })) });
  const tell = col => (subs[col] || []).forEach(cb => setTimeout(() => cb(snap(col)), 0));
  window.__dbFailNext = opts.dbFail || 0;
  window.__dbWrites = 0;
  const fail = () => { if (window.__dbFailNext > 0) { window.__dbFailNext--; const e = new Error('unavailable'); e.code = 'unavailable'; throw e; } window.__dbWrites++; };
  window.__dbRemoteWrite = (col, id, v) => { if (v === null) { if (data[col]) delete data[col][id]; } else (data[col] = data[col] || {})[id] = JSON.parse(JSON.stringify(v)); tell(col); };
  const db = {
    collection: col => ({
      onSnapshot: (cb) => { (subs[col] = subs[col] || []).push(cb); setTimeout(() => cb(snap(col)), 50); return () => {}; },
      get: async () => snap(col),
      doc: id => ({
        set: async v => { fail(); (data[col] = data[col] || {})[id] = JSON.parse(JSON.stringify(v)); tell(col); },
        delete: async () => { fail(); if (data[col]) delete data[col][id]; tell(col); },
        get: async () => ({ exists: !!(data[col] && data[col][id]), data: () => data[col] && data[col][id] }),
      }),
    }),
  };
  window.__fakeDb = data;
  window.claude = Object.assign(window.claude || {}, { use: async what => (what === 'db' && opts.db ? db : what === 'sample' && opts.sample ? sample : null) });
}

// options.local: browser storage to seed before the page loads; options.db: start the fake account database with this content;
// options.sample: scripted replies for Claude calls, in order (objects are sent as JSON text).
// options.atrium: arrive in the Atrium, as on the first open of the day. Without it, the page is told the owner has already
// arrived today (rotunda-atrium-day, worked out in the page's own clock with the Atrium's 4 am day), so it opens in the room.
async function openApp(page, options = {}) {
  if (!options.atrium) await page.addInitScript(() => { const d = new Date(); if (d.getHours() < 4) d.setDate(d.getDate() - 1);
    const p = n => String(n).padStart(2, '0'); localStorage.setItem('rotunda-atrium-day', JSON.stringify(d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()))); });
  if (options.local) await page.addInitScript(local => { for (const [k, v] of Object.entries(local)) localStorage.setItem(k, JSON.stringify(v)); }, options.local);
  if (options.db || options.sample) await page.addInitScript(fakeRuntime, { db: options.db || null, sample: options.sample || null, dbFail: options.dbFail || 0 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const u = route.request().url();
    if (u === URL) return route.fulfill({ contentType: 'text/html', body: fs.readFileSync(path.join(ROOT, 'dist/index.html')) });
    if (u.includes('three.min.js')) return route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'node_modules/three/build/three.min.js')) });
    return route.abort();
  });
  await page.goto(URL);
  return { errors };
}
module.exports = { openApp, ROOT };
