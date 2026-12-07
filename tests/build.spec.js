// The build must contain every source file, whole and in build.manifest order, and nothing else.
// (Until 7 Dec 2026 this test also required the output to equal original/index.html byte for byte.
//  That proved the split changed nothing; it was retired with the first intended change to the app.)
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./helpers');

test('build output is exactly the source files joined in manifest order', () => {
  const files = fs.readFileSync(path.join(ROOT, 'build.manifest'), 'utf8')
    .split('\n').filter(l => l.trim() && !l.startsWith('#')).map(l => l.split(/\s+/)[0]);
  const expected = files.map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('');
  expect(fs.readFileSync(path.join(ROOT, 'dist/index.html'), 'utf8') === expected).toBe(true);
});
