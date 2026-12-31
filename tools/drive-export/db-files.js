// Reads a folder of the account database as saved by the artifact tools' db_list with as_file
// (one JSON object per line with id, data and version), one file per collection: journey.txt, state.txt …
'use strict';
const fs = require('fs');
const path = require('path');

// strict: every collection must have a file (an empty one if it holds nothing) and every document must be whole. A missing page or a
// document too large to list would otherwise look like something the owner had deleted.
function readDb(dir, names, strict) {
  const db = {}, versions = {};
  for (const name of names) {
    db[name] = {};
    let found = false;
    for (const f of [name + '.txt', name + '.jsonl', name + '.json']) {
      const p = path.join(dir, f);
      if (!fs.existsSync(p)) continue;
      found = true;
      for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
        if (!line.trim()) continue;
        const d = JSON.parse(line);
        if (strict && d && d.tooLarge) throw new Error(`${name}/${d.id} is too large to list: read it on its own first`);
        if (!d || d.id == null || d.data === undefined) continue;
        db[name][d.id] = d.data;
        if (d.version) versions[`${name}/${d.id}`] = d.version;
      }
      break;
    }
    if (strict && !found) throw new Error(`no file for the collection ${name}: read it again (an empty file if it holds nothing)`);
  }
  return { db, versions };
}
module.exports = { readDb };
