#!/usr/bin/env node
// Builds the five Multimedia files for Google Drive (docs/plans/drive-export.md).
//   node tools/export-drive.js --db <dir> --prev <dir> --out <dir> --date YYYY-MM-DD [--picks picks.json]
// --db   a folder of the account database, one file per collection (journey, state, additions, refresh, notebooks),
//        each as saved by the artifact tools' db_list with as_file: one JSON object per line with id and data.
// --prev the current Drive files (Books.md …), for stable IDs and change logs. Missing files are fine on a first run.
// --out  where to write the files. Only files that changed are written; the list is printed as JSON.
// The database holds personal data: keep --db, --prev and --out outside the repository (it is public).
'use strict';
const fs = require('fs');
const path = require('path');
const { loadCatalogue } = require('./drive-export/load-catalogue');
const { render, FILES } = require('./drive-export/render');

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
if (!args.db || !args.out || !/^\d{4}-\d{2}-\d{2}$/.test(args.date || '')) {
  console.error('usage: node tools/export-drive.js --db <dir> --prev <dir> --out <dir> --date YYYY-MM-DD [--picks picks.json]');
  process.exit(2);
}

function readCollection(name) {
  for (const f of [name + '.txt', name + '.jsonl', name + '.json']) {
    const p = path.join(args.db, f);
    if (!fs.existsSync(p)) continue;
    const out = {};
    for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const d = JSON.parse(line);
      if (d && d.id != null && d.data !== undefined) out[d.id] = d.data;
    }
    return out;
  }
  return {};
}
const db = { journey: readCollection('journey'), state: readCollection('state'), additions: readCollection('additions'), refresh: readCollection('refresh'), notebooks: readCollection('notebooks') };
const prev = {};
for (const [k, f] of Object.entries(FILES)) { const p = args.prev && path.join(args.prev, f); prev[k] = p && fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; }
const picks = args.picks ? JSON.parse(fs.readFileSync(args.picks, 'utf8')) : [];

const { files, changes, issues } = render(loadCatalogue(), db, prev, { date: args.date, picks, who: args.who || 'Claude' });
fs.mkdirSync(args.out, { recursive: true });
const written = [];
for (const [k, f] of Object.entries(FILES)) if (changes[k] || !prev[k]) { fs.writeFileSync(path.join(args.out, f), files[k]); written.push(f); }
console.log(JSON.stringify({ written, changes, issues }, null, 1));
