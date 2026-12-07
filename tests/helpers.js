// Serves the built page from a pretend address, with no web server and no internet:
// Three.js comes from node_modules, and fonts are skipped.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const URL = 'https://reading-room.test/';

async function openApp(page) {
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
