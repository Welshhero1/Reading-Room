#!/usr/bin/env node
// The weekly look for new albums, films, series and games (docs/plans/weekly-finds.md). Prints JSON; ops go to db_write exactly as printed.
//   brief --db <dir>                    what each room holds, and how many suggestions it has space for
//   check --db <dir> --found <file>     which of the finds may be offered
// --db is a folder saved by db_list with as_file: state, journey, additions and finds (an empty file if a collection holds nothing).
'use strict';
const fs = require('fs');
const { readDb } = require('./drive-export/db-files');
const { loadCatalogue } = require('./drive-export/load-catalogue');
const W = require('./drive-export/weekly-finds');
const cmd = process.argv[2], args = {};
for (let i = 3; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const die = m => { console.error(m); process.exit(2); };
if (!['brief', 'check'].includes(cmd) || !args.db || (cmd === 'check' && !args.found)) die('usage: node tools/weekly-finds.js brief|check --db <dir> [--found <file>]');
try {
  const { db, versions } = readDb(args.db, ['state', 'journey', 'additions', 'finds'], true), cat = loadCatalogue();
  const found = cmd === 'check' ? JSON.parse(fs.readFileSync(args.found, 'utf8')) : null;
  if (found && !Array.isArray(found)) die('--found must hold a list');
  console.log(JSON.stringify(found ? Object.assign(W.check(cat, db, found, versions, Date.now()), { answers: W.answers(db) }) : W.brief(cat, db, Date.now()), null, 1));
} catch (e) { die(e.message); }
