// When the sync job runs many times a day (docs/plans/faster-sync.md, REQ-204 to REQ-207): one run at a time, stop early when
// nothing has changed, and count the runs. All of it lives in one document, state/drive-sync:
//   { last, done:[names of applied files already read], claim:{by, at}, fp, checked, full, backup, picks, runs:{day:{checks, full}} }
// Pure: no files, no network, no clock (the time is passed in).
'use strict';
const crypto = require('crypto');

const CLAIM_MS = 20 * 60e3;      // a run that died gives up its place after this long
const KEEP_DAYS = 14;
const londonDay = ms => new Date(ms).toLocaleDateString('en-CA', { timeZone: 'Europe/London' });
const isMonday = day => new Date(day + 'T12:00:00Z').getUTCDay() === 1;

// Take the only place, or say who has it. The write carries ifVersion, so two runs starting together cannot both get it.
function claim(ds, by, now) {
  const c = ds && ds.claim;
  if (c && c.by !== by && now - (+c.at || 0) < CLAIM_MS) return { go: false, reason: 'another run is working', since: +c.at };
  return { go: true, doc: Object.assign({}, ds, { claim: { by, at: now } }) };
}

// Still ours? Renew it before anything is written or uploaded: a run that took too long may have been replaced (REQ-204).
function hold(ds, by, now) {
  const c = ds && ds.claim;
  return c && c.by === by ? { go: true, doc: Object.assign({}, ds, { claim: { by, at: now } }) } : { go: false, reason: 'another run has taken over: write and upload nothing more' };
}

// The same fingerprint means the room, the applied voice edits, the code and the date are all as the last full run left them.
function fingerprint({ versions, waiting, commit, day }) {
  const rows = Object.keys(versions || {}).filter(p => p !== 'state/drive-sync').sort().map(p => p + '=' + versions[p]);
  return crypto.createHash('sha256').update(JSON.stringify([rows, (waiting || []).slice().sort(), commit, day])).digest('hex').slice(0, 32);
}

// Is there anything to do? rejectedAt: when the newest refused export was refused, or 0.
// An edit still waiting to be read always counts as something to do.
function decide(ds, fp, day, rejectedAt, waiting) {
  const d = ds || {};
  const changed = !!(waiting && waiting.length) || d.fp !== fp || (+rejectedAt || 0) > (+d.full || 0);
  return { changed, backup: changed && d.backup !== day, picks: changed && isMonday(day) && d.picks !== day };
}

// fp and at belong to the copy of the database that was exported, taken before the uploads: a tap or a refusal after that is new.
// The document after a run: the place given up, the check recorded, and the counts kept for two weeks.
function finish(ds, { now, fp, at, day: asked, full, backup, picks }) {
  const d = Object.assign({}, ds), day = asked || londonDay(now), cut = londonDay(now - KEEP_DAYS * 864e5);
  delete d.claim;
  d.checked = now;
  if (full) { d.fp = fp; d.full = at; }
  if (backup) d.backup = day;
  if (picks) d.picks = day;
  const runs = {};
  for (const [k, v] of Object.entries(d.runs || {})) if (k > cut) runs[k] = v;
  const r = Object.assign({ checks: 0, full: 0 }, runs[day]); r.checks++; if (full) r.full++;
  d.runs = Object.assign(runs, { [day]: r });
  return d;
}

module.exports = { claim, hold, fingerprint, decide, finish, londonDay, CLAIM_MS };
