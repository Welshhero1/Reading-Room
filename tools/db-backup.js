#!/usr/bin/env node
// Saves or restores a private copy of the account database (docs/plans/faster-sync.md).
//   node tools/db-backup.js save    --db <dir> --out <file> --date YYYY-MM-DD
//   node tools/db-backup.js restore --db <dir, read today> --from <file> [--exact yes]
// restore only prints { ops, kept }: check them with the owner, then send them to db_write. Keep every copy outside this repository.
'use strict';
const fs = require('fs');
const { readDb } = require('./drive-export/db-files');
const B = require('./drive-export/backup');
const cmd = process.argv[2], args = {};
for (let i = 3; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
if (!args.db || !(cmd === 'save' ? args.out && args.date : cmd === 'restore' && args.from)) { console.error('usage: node tools/db-backup.js save|restore … (see the top of this file)'); process.exit(2); }
let read;
try { read = readDb(args.db, B.COLLECTIONS.filter(c => c !== 'finds'), true); } catch (e) { console.error(e.message); process.exit(1); }   // a part-read copy must never be saved, or restored over
const { db, versions } = read;
{ const f = readDb(args.db, ['finds']); db.finds = f.db.finds; Object.assign(versions, f.versions); }
if (cmd === 'save') {
  const copy = B.save(db, args.date), n = Object.values(copy.collections).reduce((t, c) => t + Object.keys(c).length, 0);
  if (!Object.keys(copy.collections.journey).length || !Object.keys(copy.collections.state).length) { console.error('the database copy is empty: not saved'); process.exit(1); }
  fs.writeFileSync(args.out, JSON.stringify(copy));
  console.log(JSON.stringify({ documents: n, bytes: fs.statSync(args.out).size }));
} else console.log(JSON.stringify(B.restore(JSON.parse(fs.readFileSync(args.from, 'utf8')), db, versions, Date.now(), args.exact === 'yes'), null, 1));
