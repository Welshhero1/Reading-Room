// Serves the built page from a pretend address, with no web server and no internet:
// Three.js comes from node_modules, and fonts are skipped.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const URL = 'https://reading-room.test/';

// A stand-in for the artifact runtime's account database (window.claude.use("db")), for tests only.
// It holds { collection: { id: data } }, sends snapshots like the real one, and records what the app writes.
function fakeRuntime(initial) {
  const data = JSON.parse(JSON.stringify(initial || {}));
  const subs = {};
  const snap = col => ({ metadata: { fromCache: false }, docs: Object.entries(data[col] || {}).map(([id, v]) => ({ id, data: () => JSON.parse(JSON.stringify(v)) })) });
  const tell = col => (subs[col] || []).forEach(cb => setTimeout(() => cb(snap(col)), 0));
  const db = {
    collection: col => ({
      onSnapshot: (cb) => { (subs[col] = subs[col] || []).push(cb); setTimeout(() => cb(snap(col)), 50); return () => {}; },
      get: async () => snap(col),
      doc: id => ({
        set: async v => { (data[col] = data[col] || {})[id] = JSON.parse(JSON.stringify(v)); tell(col); },
        delete: async () => { if (data[col]) delete data[col][id]; tell(col); },
        get: async () => ({ exists: !!(data[col] && data[col][id]), data: () => data[col] && data[col][id] }),
      }),
    }),
  };
  window.__fakeDb = data;
  window.claude = Object.assign(window.claude || {}, { use: async what => (what === 'db' ? db : null) });
}

// options.local: browser storage to seed before the page loads; options.db: start the fake account database with this content.
async function openApp(page, options = {}) {
  if (options.local) await page.addInitScript(local => { for (const [k, v] of Object.entries(local)) localStorage.setItem(k, JSON.stringify(v)); }, options.local);
  if (options.db) await page.addInitScript(fakeRuntime, options.db);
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
