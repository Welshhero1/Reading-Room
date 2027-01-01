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
  const db = {
    collection: col => ({
      onSnapshot: (cb) => { (subs[col] = subs[col] || []).push(cb); setTimeout(() => cb(snap(col)), 50); return () => {}; },
      get: async () => snap(col),
      doc: id => ({
        set: async v => { if ((window.__dbRefuse || {})[col]) throw new Error('refused'); (data[col] = data[col] || {})[id] = JSON.parse(JSON.stringify(v)); tell(col); },
        delete: async () => { if (data[col]) delete data[col][id]; tell(col); },
        get: async () => ({ exists: !!(data[col] && data[col][id]), data: () => data[col] && data[col][id] }),
      }),
    }),
  };
  window.__fakeDb = data;
  window.claude = Object.assign(window.claude || {}, { use: async what => (what === 'db' && opts.db ? db : what === 'sample' && opts.sample ? sample : null) });
}

// options.local: browser storage to seed before the page loads; options.db: start the fake account database with this content;
// options.sample: scripted replies for Claude calls, in order (objects are sent as JSON text).
// options.today: the first open of the day, which Today greets (71b-today.js). Without it, the page is told the owner has already
// arrived today (rotunda-atrium-day, worked out in the page's own clock with the app's 4 am day), so it opens in the room.
async function openApp(page, options = {}) {
  if (!options.today) await page.addInitScript(() => { const d = new Date(); if (d.getHours() < 4) d.setDate(d.getDate() - 1);
    const p = n => String(n).padStart(2, '0'); localStorage.setItem('rotunda-atrium-day', JSON.stringify(d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()))); });
  if (options.local) await page.addInitScript(local => { for (const [k, v] of Object.entries(local)) localStorage.setItem(k, JSON.stringify(v)); }, options.local);
  if (options.db || options.sample) await page.addInitScript(fakeRuntime, { db: options.db || null, sample: options.sample || null });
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
// The same page, with the graphics card's drawing skipped: for tests about lists, taps and saved data that never look at the picture.
// The whole app still runs, 3D objects included. GitHub's machines have no graphics card, and drawing a full room in software left
// the page answering up to ten times slower than here, past any fair time limit. smoke.spec.js and others still draw for real.
async function openAppNoDraw(page, options) {
  await page.addInitScript(() => { for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C)
    for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) if (C.prototype[k]) C.prototype[k] = () => {}; });
  return openApp(page, options);
}
module.exports = { openApp, openAppNoDraw, ROOT };
