// The documents keep up with the code. This finds what is missing or broken; whether the wording is still true needs a reader.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const files = (dir, ext) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(f => f.isDirectory() ? files(`${dir}/${f.name}`, ext) : f.name.endsWith(ext) ? [`${dir}/${f.name}`] : []);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

test('every requirement a test names is written down, once', () => {
  const rows = [...read('docs/requirements.md').matchAll(/^\| (REQ-\d+) \|/gm)].map(m => m[1]);
  expect(rows.filter((r, i) => rows.indexOf(r) !== i)).toEqual([]);
  const named = new Set(files('tests', '.spec.js').flatMap(f => [...read(f).matchAll(/\[(REQ-\d+)\]/g)].map(m => m[1])));
  expect([...named].filter(r => !rows.includes(r))).toEqual([]);
});
test('every link between the documents leads somewhere', () => {
  const broken = ['README.md', ...files('docs', '.md')].flatMap(f => [...read(f).replace(/```[\s\S]*?```/g, '').matchAll(/\]\(([^)\s#]+)[^)]*\)/g)].map(m => m[1])
    .filter(l => !/^[a-z]+:/.test(l) && !fs.existsSync(path.join(ROOT, path.dirname(f), l))).map(l => `${f}: ${l}`));
  expect(broken).toEqual([]);
});
