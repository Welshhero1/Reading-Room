/**
 * Multimedia inbox: copies the daily export into the five files in the Drive folder "Multimedia", in place.
 * Plan: docs/plans/drive-export.md (REQ-173). Runs in the owner's own Google account, as the owner.
 *
 * Why it exists: Claude's Google Drive connector can create files but cannot replace a file's contents. So the
 * daily export drops "<name>.incoming" files into Multimedia/_inbox, and this script, every 15 minutes, writes each
 * one over the real file with the same name (same file, same ID, same link) and then moves the inbox file to the bin.
 *
 * Setup (once): script.google.com → New project → paste this file → set FOLDER_ID below → Save → choose the
 * function "install" → Run → allow access to your Drive. It needs no password, key or token.
 */
const FOLDER_ID = 'PASTE_THE_MULTIMEDIA_FOLDER_ID_HERE';   // the part after /folders/ in the folder's address
const NAMES = ['Books.md', 'Music.md', 'TV and Films.md', 'Games.md', 'Overview.md'];
const INBOX = '_inbox';
const SUFFIX = '.incoming';

function install() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'applyIncoming').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('applyIncoming').timeBased().everyMinutes(15).create();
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
    NAMES.forEach(name => {
      const found = [];
      const it = inbox.getFilesByName(name + SUFFIX);
      while (it.hasNext()) found.push(it.next());
      if (!found.length) return;
      found.sort((a, b) => b.getDateCreated() - a.getDateCreated());   // the newest wins; older ones are out of date
      const targets = [];
      const t = folder.getFilesByName(name);
      while (t.hasNext()) targets.push(t.next());
      if (targets.length !== 1) { console.warn(`${name}: expected one file with this name in Multimedia, found ${targets.length}; nothing changed.`); return; }
      const target = targets[0];
      const text = found[0].getBlob().getDataAsString('UTF-8');
      const problem = check(text, target.getBlob().getDataAsString('UTF-8'));
      if (problem) {
        console.warn(`${name}: not applied (${problem}).`);
        found.forEach(f => f.setName(name + '.rejected'));   // left in the inbox for Claude to report
        return;
      }
      target.setContent(text);
      found.forEach(f => f.setTrashed(true));
      console.log(`${name}: updated (${text.length} characters).`);
    });
  } finally {
    lock.releaseLock();
  }
}

/* A file is applied only if it looks like a Multimedia file and keeps every line of the old change log. */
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
