#!/usr/bin/env node
// Upkeep (docs/plans/upkeep.md). Prints JSON; ops go to db_write exactly as printed.
//   brief --db <dir>                                         what needs looking up
//   links --db <dir>                                         tries every link; only "not found" (404 or 410) counts as broken
//   check --db <dir> [--found <file>] [--links <file>]       what may be filled in, and what goes under To check
// --db is a folder saved by db_list with as_file: state, journey and additions (an empty file if a collection holds nothing).
'use strict';
const fs = require('fs');
const { execFile } = require('child_process');
const { readDb } = require('./drive-export/db-files');
const { loadCatalogue } = require('./drive-export/load-catalogue');
const U = require('./drive-export/upkeep');
const cmd = process.argv[2], args = {};
for (let i = 3; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const die = m => { console.error(m); process.exit(2); };
if (!['brief', 'links', 'check'].includes(cmd) || !args.db) die('usage: node tools/upkeep.js brief|links|check --db <dir> [--found <file>] [--links <file>]');
const json = f => (f ? JSON.parse(fs.readFileSync(f, 'utf8')) : null), print = x => console.log(JSON.stringify(x, null, 1));
// One address: its final answer, or 0 when it could not be reached at all.
const status = url => new Promise(done => execFile('curl', ['-sSL', '--proto', '=https,http', '--max-redirs', '5', '-m', '15', '-o', '/dev/null', '-w', '%{http_code}', '--', url], (e, out) => done(e ? 0 : +out || 0)));
(async () => {
  const { db, versions } = readDb(args.db, ['state', 'journey', 'additions'], true), cat = loadCatalogue();
  if (cmd === 'brief') return print(U.brief(cat, db, Date.now()));
  if (cmd === 'check') return print(U.check(cat, db, json(args.found), json(args.links), versions, Date.now()));
  const todo = U.links(cat, db), out = { gone: [], ok: [], unknown: [] };
  await Promise.all(Array.from({ length: 8 }, async () => { for (let l; (l = todo.shift());) { const s = await status(l.url); out[s === 404 || s === 410 ? 'gone' : s >= 200 && s < 400 ? 'ok' : 'unknown'].push(l.id); } }));
  print(out);
})().catch(e => die(e.message));
