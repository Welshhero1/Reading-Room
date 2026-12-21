// Loads every room's catalogue from src/js, the way the rooms themselves see it (docs/plans/drive-export.md).
// Runs the data files in a sandbox with no browser storage, so the Reading Room's own view (DIM "books") is what BOOKS holds;
// the other rooms' items come from MUSIC, SCREEN and GAMES. Nothing here is personal: the owner's tracking comes from the account database.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = path.join(__dirname, '../../src/js');
const read = f => fs.readFileSync(path.join(SRC, f), 'utf8');

const ROOMS = ['books', 'music', 'screen', 'games'];
const WING_KEYS = ['ai', 'sf', 'sci', 'lead'];

// Each room's names for its wings, read from the Object.assign(WINGS.x,{name:"…"}) lines that rename them.
function wingNames() {
  const out = { books: {} };
  const books = read('00-books-data.js');
  for (const k of WING_KEYS) out.books[k] = (books.match(new RegExp(`\\b${k}:\\{name:"([^"]+)"`)) || [])[1];
  for (const [room, file] of [['music', '01-music-data.js'], ['screen', '02-screen-data.js'], ['games', '03-games-data.js']]) {
    out[room] = {};
    const s = read(file);
    for (const k of WING_KEYS) out[room][k] = (s.match(new RegExp(`Object\\.assign\\(WINGS\\.${k},\\{name:"([^"]+)"`)) || [])[1];
  }
  return out;
}

function loadCatalogue() {
  const state = read('04-state.js');
  const freshPart = state.slice(0, state.indexOf('(function prep(){'));   // FRESH_BOOKS_FIX / FRESH_BOOKS_ADD and the lines that apply them
  const code = ['00-books-data.js', '00b-catalogue-snapshot.js', '01-music-data.js', '02-screen-data.js', '03-games-data.js'].map(read).join('\n;\n')
    .replace(/^"use strict";/, '') + '\n;\n' + freshPart +
    '\n;globalThis.__OUT={BOOKS,SERIES,MUSIC,SCREEN,GAMES,OWNED_DEFAULT,KINDS};';
  const ctx = { localStorage: { getItem: () => null, setItem() {} }, console: { log() {}, warn() {} }, document: { getElementById: () => null } };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const O = ctx.__OUT;
  return {
    wings: wingNames(),
    books: O.BOOKS.map(b => Object.assign({}, b)),
    series: O.SERIES.map(s => Object.assign({}, s, { vols: s.vols.map(v => Object.assign({}, v)) })),
    music: O.MUSIC, screen: O.SCREEN, games: O.GAMES,
    ownedDefault: O.OWNED_DEFAULT.slice(),
    kinds: Object.assign({ radio: { label: 'Radio show' }, playlist: { label: 'Playlist' } }, O.KINDS),
  };
}

module.exports = { loadCatalogue, wingNames, ROOMS, WING_KEYS };
