/**
 * Multimedia inbox: keeps the five files in the Drive folder "Multimedia" up to date, in place.
 * Plans: docs/plans/drive-export.md (Part 1, REQ-173) and docs/plans/drive-master.md (Part 2, REQ-183 to REQ-192).
 * Runs in the owner's own Google account, as the owner, every 5 minutes.
 *
 * Claude's Google Drive connector can create files but cannot change a file's contents, so everything arrives
 * as a new file in Multimedia/_inbox, and this script writes it into the real file (same file, same ID, same link):
 *   1. "<name>.incoming"  the daily export of a whole file: checked, then written over Multimedia/<name>.
 *   2. "change …"          a voice edit from any Claude chat: lines "B-0042 | status: Finished", applied to
 *                          the item in Books.md / Music.md / TV and Films.md / Games.md, then filed in _inbox/applied.
 *   3. "add …"             a new item: a line "NEW | room: Books | title: …", checked here and filed in _inbox/applied.
 *                          The sync job adds it to the room, and its export gives it its ID.
 * After applying an edit it can start the job that carries it into the room (docs/plans/faster-sync.md). That needs two Script
 * Properties, SYNC_URL and SYNC_TOKEN (Project Settings), which never go in this file. Without them everything else still works.
 * The rules both this script and Jarvis rely on are in docs/plans/drive-contract.md.
 *
 * Setup (once, and again after pasting a new version): script.google.com → your "Multimedia inbox" project →
 * replace everything with this file → set FOLDER_ID below → Save → choose "install" → Run → allow access.
 */
const FOLDER_ID = 'PASTE_THE_MULTIMEDIA_FOLDER_ID_HERE';   // the part after /folders/ in the folder's address
const NAMES = ['Books.md', 'Music.md', 'TV and Films.md', 'Games.md', 'Overview.md'];
const ROOM_FILE = { B: 'Books.md', M: 'Music.md', T: 'TV and Films.md', G: 'Games.md' };
const INBOX = '_inbox';
const APPLIED = 'applied';
const SUFFIX = '.incoming';
const KEEP_APPLIED_DAYS = 14;

/* ------------------------------------------------------------------ the pure part (unit-tested in node) */

// Each room's own words for its statuses (must match tools/drive-export/render.js).
const STATUS_WORDS = {
  B: { want: 'Want to read', reading: 'Reading now', done: 'Finished' },
  M: { want: 'Want to hear', reading: 'Listening', done: 'Heard' },
  T: { want: 'Want to watch', reading: 'Watching', done: 'Watched' },
  G: { want: 'Want to play', reading: 'Playing', done: 'Played' },
};
const NOT_STARTED = 'not started';
const ROOM_WORDS = { B: /^(books?|(the )?reading room)$/i, M: /^(music|albums?|(the )?music room)$/i,
  T: /^(tv and films|tv & films|tv|films?|movies?|series|(the )?screening room)$/i, G: /^(games?|(the )?games room)$/i };
const NEW_FIELDS = { room: 'room', category: 'room', title: 'title', creator: 'creator', author: 'creator', artist: 'creator', director: 'creator',
  year: 'year', wing: 'wing', status: 'status', owned: 'owned', rating: 'rating', notes: 'notes', note: 'notes', link: 'link' };
const EDITABLE = ['status', 'rating', 'notes', 'owned', 'liked', 'started', 'finished'];

function statusKey(v) {
  const s = String(v || '').trim().toLowerCase();
  if (!s || s === 'not started' || s === 'none' || s === 'clear') return 'none';
  for (const P in STATUS_WORDS) for (const k in STATUS_WORDS[P]) if (STATUS_WORDS[P][k].toLowerCase() === s) return k;
  if (/^(want|wishlist|want to \w+|on my list)$/.test(s)) return 'want';
  if (/^(in progress|reading|reading now|listening|watching|playing|started)$/.test(s)) return 'reading';
  if (/^(done|finished|read|heard|watched|played|completed)$/.test(s)) return 'done';
  return '';
}

// The rest of a line "NEW | room: Books | title: … | creator: …" → {room, title, creator, …}, values as written.
function parseNew(rest) {
  const item = {}, names = Object.keys(NEW_FIELDS).join('|');
  String(rest).split(new RegExp(`\\s*\\|\\s*(?=(?:${names})\\s*:)`, 'i')).forEach(part => {
    const m = part.match(/^\s*([a-z]+)\s*:\s*(.*)$/i), key = m && NEW_FIELDS[m[1].toLowerCase()];
    if (key) item[key] = m[2].replace(/\s*\|\s*/g, ' / ').trim();
  });
  return item;
}

const plain = s => String(s || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Checks a new item against its room's file. Returns {item} with P (the ID letter) and tidy values, or {error}.
function checkNew(raw, textFor) {
  const name = raw.title ? `new "${raw.title.slice(0, 60)}"` : 'new item';
  if (!raw.title) return { error: `${name}: it needs a title` };
  if (raw.title.length > 160) return { error: `${name}: the title is over 160 characters` };
  const P = Object.keys(ROOM_WORDS).find(k => ROOM_WORDS[k].test(raw.room || ''));
  if (!P) return { error: `${name}: it needs a room (Books, Music, TV and Films or Games)` };
  const text = textFor(P);
  if (text == null) return { error: `${name}: ${ROOM_FILE[P]} not found` };
  const blocks = text.split('\n### ').slice(1);
  const same = blocks.find(b => {
    const h = b.match(/^([BMTG]-\d{4}) \| (.*)/), by = (b.match(/\n- creator: (.*)/) || [])[1];
    return h && plain(h[2]) === plain(raw.title) && (!raw.creator || !by || plain(by) === plain(raw.creator));
  });
  if (same) return { error: `${name}: already there as ${same.slice(0, 6)}` };
  let wing = '';
  if (raw.wing) {
    const wings = (text.match(/^## .+ › /gm) || []).map(h => h.slice(3, -3));
    wing = wings.find(w => plain(w) === plain(raw.wing));
    if (!wing) return { error: `${name}: "${raw.wing}" is not a wing of that room` };
  }
  const st = raw.status ? statusKey(raw.status) : 'none';
  if (!st) return { error: `${name} status: "${raw.status}" is not a status` };
  const owned = (raw.owned || 'no').toLowerCase();
  if (owned !== 'yes' && owned !== 'no') return { error: `${name} owned: "${raw.owned}" is not yes or no` };
  const rate = parseInt(raw.rating || '0', 10);
  if (!(rate >= 0 && rate <= 5)) return { error: `${name} rating: "${raw.rating}" is not 1 to 5` };
  if (raw.year && !/^\d{4}$/.test(raw.year)) return { error: `${name} year: "${raw.year}" is not a year` };
  if (raw.link && !/^https:\/\/\S+$/.test(raw.link)) return { error: `${name} link: it must start with https://` };
  return { item: { P, title: raw.title, creator: (raw.creator || '').slice(0, 120), year: raw.year || '', wing, st: st === 'none' ? '' : st, rate, owned: owned === 'yes',
    notes: (raw.notes || '').slice(0, 1200), link: raw.link || '' } };
}

// Lines "B-0042 | field: value" → changes [{code, field, value}], lines "NEW | …" → adds, and problems.
function parseChanges(text) {
  const out = [], adds = [], problems = [];
  String(text || '').replace(/\r\n/g, '\n').split('\n').forEach(raw => {
    const line = raw.trim();
    if (!line || line.charAt(0) === '#') return;
    const n = line.match(/^NEW\s*\|\s*(.*)$/i);
    if (n) { adds.push(parseNew(n[1])); return; }
    const m = line.match(/^([BMTG]-\d{4})\s*\|\s*([a-z ]+?)\s*:\s?(.*)$/i);
    if (!m) { problems.push(`not understood: "${line.slice(0, 60)}"`); return; }
    out.push({ code: m[1].toUpperCase(), field: m[2].toLowerCase(), value: m[3].trim() });
  });
  return { changes: out, adds, problems };
}

// Applies one change to a room file's text. Returns {text, done: "B-0042 status → Finished"} or {text, error}.
function applyChange(text, ch, today) {
  const P = ch.code.charAt(0);
  if (EDITABLE.indexOf(ch.field) < 0) return { text, error: `${ch.code} ${ch.field}: not a field that can be changed` };
  const start = text.indexOf(`\n### ${ch.code} | `);
  if (start < 0) return { text, error: `${ch.code}: no such item` };
  const from = start + 1;
  let end = text.indexOf('\n\n', from); if (end < 0) end = text.length;
  const lines = text.slice(from, end).split('\n');
  const get = k => { const l = lines.find(x => x.indexOf(`- ${k}:`) === 0); return l == null ? null : l.slice(k.length + 3).trim(); };
  const set = (k, v) => { const i = lines.findIndex(x => x.indexOf(`- ${k}:`) === 0); if (i >= 0) lines[i] = v ? `- ${k}: ${v}` : `- ${k}:`; };
  if (get(ch.field) === null) return { text, error: `${ch.code}: the item has no ${ch.field} line` };
  let v = String(ch.value || '').replace(/\s*\n+\s*/g, ' / ').trim();
  const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s);
  switch (ch.field) {
    case 'status': {
      const k = statusKey(v);
      if (!k) return { text, error: `${ch.code} status: "${v}" is not a status` };
      v = k === 'none' ? NOT_STARTED : STATUS_WORDS[P][k];
      const onList = k === 'want' || k === 'reading';
      set('status', v);
      set('on my list', onList ? 'yes' : 'no');
      set('added to list', onList ? (get('added to list') || today) : '');
      if (k === 'reading' && !get('started')) set('started', today);
      set('finished', k === 'done' ? (get('finished') || today) : '');
      break;
    }
    case 'rating': {
      if (/^(|none|clear|0)$/i.test(v)) v = '';
      else { const n = parseInt(v, 10); if (!(n >= 1 && n <= 5)) return { text, error: `${ch.code} rating: "${v}" is not 1 to 5` }; v = `${n}/5`; }
      set('rating', v); break;
    }
    case 'notes': v = v.slice(0, 1500); set('notes', v); break;
    case 'owned': {
      if (/^part/.test(get('owned') || '') || /^Series \(/.test(get('type') || '')) return { text, error: `${ch.code} owned: a whole series; change its books instead` };
      v = v.toLowerCase(); if (v !== 'yes' && v !== 'no') return { text, error: `${ch.code} owned: "${v}" is not yes or no` };
      set('owned', v); break;
    }
    case 'liked': {
      v = v.toLowerCase(); if (['yes', 'no', 'not for me'].indexOf(v) < 0) return { text, error: `${ch.code} liked: "${v}" is not yes, no or not for me` };
      set('liked', v); break;
    }
    case 'started': case 'finished':
      if (v && !isDate(v)) return { text, error: `${ch.code} ${ch.field}: "${v}" is not a date (YYYY-MM-DD)` };
      set(ch.field, v); break;
  }
  return { text: text.slice(0, from) + lines.join('\n') + text.slice(end), done: `${ch.code} ${ch.field} → ${v || '(cleared)'}` };
}

// Adds one Change log line at the end of a file.
function addLogLine(text, line) { return text.replace(/\n*$/, '\n') + line + '\n'; }

// Applies a whole change or add file to the room files it touches. files: {name: text}. Returns {files, done[], skipped[]}.
// madeDay: the day the edit was asked for (dates in the item use it); logDay: the day it is applied (the Change log uses it).
function applyChangeFile(files, changeText, madeDay, logDay) {
  const today = madeDay;
  const { changes, adds, problems } = parseChanges(changeText);
  const out = Object.assign({}, files), done = {}, skipped = problems.slice();
  changes.forEach(ch => {
    const name = ROOM_FILE[ch.code.charAt(0)];
    if (out[name] == null) { skipped.push(`${ch.code}: ${name} not found`); return; }
    const r = applyChange(out[name], ch, today);
    if (r.error) { skipped.push(r.error); return; }
    out[name] = r.text; (done[name] = done[name] || []).push(r.done);
  });
  adds.forEach(raw => {
    const r = checkNew(raw, P => out[ROOM_FILE[P]]);
    if (r.error) { skipped.push(r.error); return; }
    const name = ROOM_FILE[r.item.P];
    (done[name] = done[name] || []).push(`new "${r.item.title}" (gets its ID at the next export)`);
  });
  Object.keys(done).forEach(name => {
    out[name] = addLogLine(out[name], `- ${logDay || today} | voice edit | ${done[name].join('; ')}${skipped.length ? ` (skipped: ${skipped.join('; ')})` : ''} | Claude chat`);
  });
  return { files: out, done: [].concat(...Object.values(done)), skipped };
}

/* A whole-file export is applied only if it looks like a Multimedia file and keeps every old Change log line. */
function check(text, old) {
  if (!/^# \S/.test(text)) return 'it does not start with a heading';
  if (text.length > 5000000) return 'it is too large';
  if (!/\n## Change log\n/.test(text)) return 'it has no Change log';
  const oldLog = old.split(/\n## Change log\n/)[1];
  if (oldLog) {
    const lost = oldLog.split('\n').filter(l => l.indexOf('- ') === 0 && text.indexOf(l) < 0);
    if (lost.length) return `it would drop ${lost.length} change log line(s)`;
  }
  return '';
}

// An applied file's name keeps both times: when it was applied (what the sync job has already read) and when it was
// made (which change is newest). appliedAt reads the first back; null for a name without one.
const appliedName = (name, applied, made) => `applied ${applied.toISOString()} made ${made.toISOString()} ${name}`;
const appliedAt = name => { const m = String(name).match(/^applied (\d{4}-\d{2}-\d{2}T[\d:.]+Z) /); return m ? Date.parse(m[1]) : null; };

// Should the sync job be started now? p: the Script Properties as strings; now in ms; day: today in London.
// At most once every 10 minutes and 24 times a day. After a failure it waits longer each time, up to 2 hours; after a refusal
// (a wrong or cancelled token) it stops until the token is put right and install is run again.
const SYNC_GAP = 10 * 60000, SYNC_DAILY = 24;
function syncDue(p, now, day) {
  if (!p.SYNC_WAITING || !p.SYNC_TOKEN || p.SYNC_OFF) return false;
  if (!/^https:\/\/api\.anthropic\.com\/v1\/claude_code\/routines\/trig_[A-Za-z0-9]+\/fire$/.test(p.SYNC_URL || '')) return false;
  if ((p.SYNC_DAY || '') === day && +(p.SYNC_COUNT || 0) >= SYNC_DAILY) return false;
  const gap = Math.min(SYNC_GAP * Math.pow(2, +(p.SYNC_FAILS || 0)), 12 * SYNC_GAP);
  return now - +(p.SYNC_LAST || 0) >= gap;
}
// What to remember after trying. code: the answer's HTTP status, or 0 when there was none.
function syncAfter(p, code) {
  const ok = code >= 200 && code < 300, out = {};
  if (ok) { out.SYNC_WAITING = ''; out.SYNC_FAILS = '0'; }
  else { out.SYNC_FAILS = String(+(p.SYNC_FAILS || 0) + 1); if ([400, 401, 403, 404].indexOf(code) >= 0) out.SYNC_OFF = String(code); }
  return out;
}

/* ------------------------------------------------------------------ the Drive part */

// Starts the sync job (and only that one: the token works for nothing else). Never logs the token.
function startSync(force) {
  const props = PropertiesService.getScriptProperties(), p = props.getProperties(), now = Date.now(), day = Utilities.formatDate(new Date(now), 'Europe/London', 'yyyy-MM-dd');
  if (force) p.SYNC_WAITING = p.SYNC_WAITING || String(now);
  if (!syncDue(force ? Object.assign({}, p, { SYNC_LAST: '0' }) : p, now, day)) return 0;
  // Counted before it is sent: if saving fails, nothing is sent, so it can never start the job over and over.
  props.setProperties({ SYNC_LAST: String(now), SYNC_DAY: day, SYNC_COUNT: String((p.SYNC_DAY === day ? +(p.SYNC_COUNT || 0) : 0) + 1) });
  let code = 0, link = '';
  try {
    const r = UrlFetchApp.fetch(p.SYNC_URL, { method: 'post', contentType: 'application/json', payload: '{}', muteHttpExceptions: true, followRedirects: false,
      headers: { Authorization: 'Bearer ' + p.SYNC_TOKEN, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'experimental-cc-routine-2026-04-01' } });
    code = r.getResponseCode();
    try { link = JSON.parse(r.getContentText()).claude_code_session_url || ''; } catch (e) { link = ''; }
  } catch (e) { console.warn('The sync job could not be reached.'); }
  props.setProperties(syncAfter(p, code));
  console.log(code >= 200 && code < 300 ? `Sync started. ${link}` : `Sync not started (answer ${code || 'none'}). The regular runs carry on.`);
  return code;
}

// Run this once by hand after saving SYNC_URL and SYNC_TOKEN: the log should say "Sync started".
function testSync() {
  const p = PropertiesService.getScriptProperties().getProperties();
  if (!p.SYNC_URL || !p.SYNC_TOKEN) { console.log('Add SYNC_URL and SYNC_TOKEN in Project Settings, under Script Properties, first.'); return; }
  PropertiesService.getScriptProperties().deleteProperty('SYNC_OFF');
  if (!startSync(true)) console.log('Nothing was started. Check that SYNC_URL is the whole address, ending in /fire.');
}

function install() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'applyIncoming').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('applyIncoming').timeBased().everyMinutes(5).create();
  const props = PropertiesService.getScriptProperties(); props.deleteProperty('SYNC_OFF'); props.deleteProperty('SYNC_FAILS');   // a fresh start after a new token
  applyIncoming();
}

function applyIncoming() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const folder = DriveApp.getFolderById(FOLDER_ID);
    const inboxes = folder.getFoldersByName(INBOX);
    if (!inboxes.hasNext()) return;
    const inbox = inboxes.next();
    applyExports(folder, inbox);   // first, so an export made before a voice edit is checked against it (REQ-186)
    applyChanges(folder, inbox);
    tidyApplied(inbox);
    try { startSync(false); } catch (e) { console.warn('The sync was not started; the regular runs carry on.'); }   // never in the way of applying edits
  } finally {
    lock.releaseLock();
  }
}

function realFile(folder, name) {
  const found = [], t = folder.getFilesByName(name);
  while (t.hasNext()) found.push(t.next());
  if (found.length !== 1) { console.warn(`${name}: expected one file with this name in Multimedia, found ${found.length}; nothing changed.`); return null; }
  return found[0];
}
const textOf = f => f.getMimeType() === MimeType.GOOGLE_DOCS ? DocumentApp.openById(f.getId()).getBody().getText() : f.getBlob().getDataAsString('UTF-8');

function applyExports(folder, inbox) {
  NAMES.forEach(name => {
    const found = [], it = inbox.getFilesByName(name + SUFFIX);
    while (it.hasNext()) found.push(it.next());
    if (!found.length) return;
    found.sort((a, b) => b.getDateCreated() - a.getDateCreated());   // the newest wins; older ones are out of date
    const target = realFile(folder, name);
    if (!target) return;
    const text = found[0].getBlob().getDataAsString('UTF-8');
    const problem = check(text, target.getBlob().getDataAsString('UTF-8'));
    if (problem) { console.warn(`${name}: not applied (${problem}).`); found.forEach(f => f.setName(name + '.rejected')); return; }
    target.setContent(text);
    found.forEach(f => f.setTrashed(true));
    console.log(`${name}: updated (${text.length} characters).`);
  });
}

function appliedFolder(inbox) { const it = inbox.getFoldersByName(APPLIED); return it.hasNext() ? it.next() : inbox.createFolder(APPLIED); }

function applyChanges(folder, inbox) {
  const list = [], it = inbox.getFiles();
  while (it.hasNext()) { const f = it.next();
    if (appliedAt(f.getName()) !== null) { f.moveTo(appliedFolder(inbox)); continue; }   // applied before, but not filed: the room only reads the applied folder
    if (/^(change|add\b)/i.test(f.getName())) list.push(f); }
  if (!list.length) return;
  list.sort((a, b) => a.getDateCreated() - b.getDateCreated());   // oldest first, so a later change wins
  const dayOf = d => Utilities.formatDate(d, 'Europe/London', 'yyyy-MM-dd'), now = new Date();
  const targets = {}, files = {};
  Object.values(ROOM_FILE).forEach(n => { const f = realFile(folder, n); if (f) { targets[n] = f; files[n] = f.getBlob().getDataAsString('UTF-8'); } });
  let current = files;
  const done = [];
  list.forEach(f => {
    const r = applyChangeFile(current, textOf(f), dayOf(f.getDateCreated()), dayOf(now));
    if (!r.done.length) { console.warn(`${f.getName()}: nothing applied (${r.skipped.join('; ')})`); f.setName('rejected ' + f.getName()); return; }
    current = r.files; done.push(f);
    console.log(`${f.getName()}: ${r.done.join('; ')}${r.skipped.length ? ` (skipped: ${r.skipped.join('; ')})` : ''}`);
  });
  Object.keys(targets).forEach(n => { if (current[n] !== files[n]) targets[n].setContent(current[n]); });
  const to = appliedFolder(inbox);
  done.forEach(f => { f.setName(appliedName(f.getName(), now, f.getDateCreated())); f.moveTo(to); });
  if (done.length) try { PropertiesService.getScriptProperties().setProperty('SYNC_WAITING', String(now.getTime())); } catch (e) { console.warn('The next regular run will carry this edit into the room.'); }
}

function tidyApplied(inbox) {
  const it = inbox.getFoldersByName(APPLIED); if (!it.hasNext()) return;
  const cut = Date.now() - KEEP_APPLIED_DAYS * 864e5, files = it.next().getFiles();
  while (files.hasNext()) { const f = files.next(), at = appliedAt(f.getName()); if ((at === null ? f.getDateCreated().getTime() : at) < cut) f.setTrashed(true); }
}
