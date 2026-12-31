#!/usr/bin/env node
// The start and end of one run of the sync job (docs/plans/faster-sync.md). Prints JSON; any ops go to db_write exactly as printed.
//   node tools/sync-run.js claim  --db <dir> --by <run id>
//   node tools/sync-run.js check  --db <dir> --applied-names <file, one name per line> --commit <sha> [--rejected-at <ISO time>]
//   node tools/sync-run.js finish --db <dir> --by <run id> --commit <sha> --applied-names <file> --full yes|no [--backup yes] [--picks yes]
// --db is a folder saved by db_list with as_file. For finish, read the database again first, so it holds what this run wrote.
'use strict';
const fs = require('fs');
const { readDb } = require('./drive-export/db-files');
const { unread } = require('./drive-export/sync');
const R = require('./drive-export/run-state');

const cmd = process.argv[2], args = {};
for (let i = 3; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const die = m => { console.error(m); process.exit(2); };
if (!['claim', 'check', 'finish'].includes(cmd) || !args.db) die('usage: node tools/sync-run.js claim|check|finish --db <dir> … (see the top of this file)');
const { db, versions } = readDb(args.db, ['journey', 'state', 'additions', 'refresh', 'notebooks', 'finds']);
const ds = db.state['drive-sync'] || {}, now = Date.now(), P = 'state/drive-sync';
const op = data => [Object.assign({ op: 'set', path: P, data }, versions[P] ? { ifVersion: versions[P] } : {})];
const out = o => console.log(JSON.stringify(o, null, 1));

if (cmd === 'claim') {
  if (!args.by) die('claim needs --by');
  const c = R.claim(ds, args.by, now);
  out(c.go ? { go: true, ops: op(c.doc) } : { go: false, reason: c.reason, startedSecondsAgo: Math.round((now - c.since) / 1000), ops: [] });
} else {
  if (!args.commit || !args['applied-names'] || !fs.existsSync(args['applied-names'])) die(cmd + ' needs --commit and --applied-names');
  const names = fs.readFileSync(args['applied-names'], 'utf8').split('\n').map(s => s.trim()).filter(Boolean);
  const waiting = unread(ds, names), day = R.londonDay(now), fp = R.fingerprint({ versions, waiting, commit: args.commit, day });
  if (cmd === 'check') out(Object.assign(R.decide(ds, fp, day, args['rejected-at'] ? Date.parse(args['rejected-at']) : 0), { waiting, day }));
  else {
    if (!ds.claim || ds.claim.by !== args.by) die('finish: this run no longer holds the claim; write nothing');
    out({ ops: op(R.finish(ds, { now, fp, full: args.full === 'yes', backup: args.backup === 'yes', picks: args.picks === 'yes' })) });
  }
}
