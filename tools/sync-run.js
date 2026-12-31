#!/usr/bin/env node
// The start and end of one run of the sync job (docs/plans/faster-sync.md). Prints JSON; any ops go to db_write exactly as printed.
//   claim  --db <dir> --by <run id>                                   take the only place
//   check  --db <dir> --applied-names <file> --commit <sha> [--rejected-at <ISO time>]   is there anything to do?
//   hold   --db <dir> --by <run id>                                   still ours? before writing or uploading
//   seal   --db <dir> --applied-names <file> --commit <sha>           describe the copy about to be exported
//   finish --db <dir> --by <run id> --day <day> --full yes|no [--seal <file with seal's output>] [--backup yes] [--picks yes]
// --db is a folder saved by db_list with as_file. claim, hold and finish need only a fresh state collection; check and seal need them all.
'use strict';
const fs = require('fs');
const { readDb } = require('./drive-export/db-files');
const { unread } = require('./drive-export/sync');
const R = require('./drive-export/run-state');

const cmd = process.argv[2], args = {};
for (let i = 3; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1];
const die = m => { console.error(m); process.exit(2); };
if (!['claim', 'check', 'hold', 'seal', 'finish'].includes(cmd) || !args.db) die('usage: node tools/sync-run.js claim|check|hold|seal|finish --db <dir> … (see the top of this file)');
const looks = cmd === 'check' || cmd === 'seal';
let read;
try { read = readDb(args.db, looks ? ['journey', 'state', 'additions', 'refresh', 'notebooks'] : ['state'], true); } catch (e) { die(e.message); }
const { db, versions } = read;
if (looks) Object.assign(versions, readDb(args.db, ['finds']).versions);
const ds = db.state['drive-sync'] || {}, now = Date.now(), P = 'state/drive-sync';
const op = data => [Object.assign({ op: 'set', path: P, data }, versions[P] ? { ifVersion: versions[P] } : {})];
const out = o => console.log(JSON.stringify(o, null, 1));

if (cmd !== 'check' && cmd !== 'seal' && !args.by) die(cmd + ' needs --by');
if (cmd === 'claim') {
  const c = R.claim(ds, args.by, now);
  out(c.go ? { go: true, ops: op(c.doc) } : { go: false, reason: c.reason, startedSecondsAgo: Math.round((now - c.since) / 1000), ops: [] });
} else if (cmd === 'hold') {
  const h = R.hold(ds, args.by, now);
  out(h.go ? { go: true, ops: op(h.doc) } : { go: false, reason: h.reason, ops: [] });
} else if (looks) {
  if (!args.commit || !args['applied-names'] || !fs.existsSync(args['applied-names'])) die(cmd + ' needs --commit and --applied-names');
  const names = fs.readFileSync(args['applied-names'], 'utf8').split('\n').map(s => s.trim()).filter(Boolean);
  const waiting = unread(ds, names), day = R.londonDay(now), fp = R.fingerprint({ versions, waiting: [], commit: args.commit, day });
  if (cmd === 'check') out(Object.assign(R.decide(ds, fp, day, args['rejected-at'] ? Date.parse(args['rejected-at']) : 0, waiting), { waiting, day }));
  else if (waiting.length) die('not ready to export: these applied edits have not been read into the room yet:\n' + waiting.join('\n'));
  else out({ fp, at: now });
} else {
  if (!args.day) die('finish needs --day');
  if (!ds.claim || ds.claim.by !== args.by) die('finish: this run no longer holds the claim; write nothing');
  const full = args.full === 'yes';
  if (full && !args.seal) die('finish --full yes needs --seal');
  const seal = full ? JSON.parse(fs.readFileSync(args.seal, 'utf8')) : {};
  if (full && (!seal.fp || !seal.at)) die('finish: that is not the output of seal');
  out({ ops: op(R.finish(ds, { now, fp: seal.fp, at: seal.at, day: args.day, full, backup: args.backup === 'yes', picks: args.picks === 'yes' })) });
}
