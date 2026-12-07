// The build must reproduce the baseline exactly until cleanup work begins.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');
const { ROOT } = require('./helpers');
const sha = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, f))).digest('hex');

test('build.sh output is identical to the downloaded original', () => {
  expect(sha('dist/index.html')).toBe(sha('original/index.html'));
});
