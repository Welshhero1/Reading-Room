#!/usr/bin/env node
// Part 2 (docs/plans/drive-master.md): turns the voice edits already applied to the Drive files into database writes.
//   node tools/sync-drive.js --db <dir> --prev <dir> --applied <dir>
// --db      the account database as saved by db_list with as_file (journey.txt, state.txt, additions.txt)
// --prev    the current Drive files (Books.md …)
// --applied the files from Multimedia/_inbox/applied, each saved under its exact Drive name ("applied <time> change ….txt")
// Prints JSON { ops, report }: pass ops to the artifact tools' db_write as they are (they carry ifVersion).
// Personal data: keep every folder outside the repository (it is public).
'use strict';
const fs = require('fs');
const path = require('path');
const { readDb } = require('./drive-export/db-files');
const { loadCatalogue } = require('./drive-export/load-catalogue');
const { sync } = require('./drive-export/sync');
const { FILES } = require('./drive-export/render');

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
if (!args.db || !args.prev) { console.error('usage: node tools/sync-drive.js --db <dir> --prev <dir> --applied <dir>'); process.exit(2); }
const { db, versions } = readDb(args.db, ['journey', 'state', 'additions', 'refresh']);
const drive = {};
for (const k of ['books', 'music', 'screen', 'games']) { const p = path.join(args.prev, FILES[k]); drive[k] = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; }
const applied = args.applied && fs.existsSync(args.applied) ? fs.readdirSync(args.applied).map(name => ({ name, text: fs.readFileSync(path.join(args.applied, name), 'utf8') })) : [];
console.log(JSON.stringify(sync(db, versions, drive, applied, loadCatalogue()), null, 1));
