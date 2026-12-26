// Reads a folder of the account database as saved by the artifact tools' db_list with as_file
// (one JSON object per line with id, data and version), one file per collection: journey.txt, state.txt …
'use strict';
const fs = require('fs');
const path = require('path');

function readDb(dir, names) {
  const db = {}, versions = {};
  for (const name of names) {
    db[name] = {};
    for (const f of [name + '.txt', name + '.jsonl', name + '.json']) {
      const p = path.join(dir, f);
      if (!fs.existsSync(p)) continue;
      for (const line of fs.readFileSync(p, 'utf8').split('\n')) {
        if (!line.trim()) continue;
        const d = JSON.parse(line);
        if (!d || d.id == null || d.data === undefined) continue;
        db[name][d.id] = d.data;
        if (d.version) versions[`${name}/${d.id}`] = d.version;
      }
      break;
    }
  }
  return { db, versions };
}
module.exports = { readDb };
