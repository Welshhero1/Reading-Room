// A tiny made-up collection for the shared sample files (tests/fixtures/drive-contract). Nothing here is the owner's.
const wings = {
  books: { ai: 'Artificial Intelligence', sf: 'Science Fiction', sci: 'Science', lead: 'Leadership & DevOps' },
  music: { ai: 'Focus & work', sf: 'Anthems', sci: 'Around the world', lead: 'Celtic sessions' },
  screen: { ai: 'Films', sf: 'Series', sci: 'Documentaries & true stories', lead: 'New forms' },
  games: { ai: 'Strategy & systems', sf: 'Story worlds', sci: 'Unwind & puzzle', lead: 'New forms' },
};
const b = (id, w, t, a, y, more) => Object.assign({ id, w, t, a, y, hook: 'A sample.' }, more);
const vols = [b('c_earth1', 'sf', 'A Wizard of Earthsea', 'Ursula K. Le Guin', '1968', { inSeries: true }), b('c_earth2', 'sf', 'The Tombs of Atuan', 'Ursula K. Le Guin', '1971', { inSeries: true })];
const CAT = {
  wings, kinds: { podcast: { label: 'Podcast' } }, ownedDefault: [], series: [],
  books: [
    b('c_turing', 'ai', 'Gödel, Escher, Bach', 'Douglas Hofstadter', '1979'),
    b('c_dune', 'sf', 'Dune', 'Frank Herbert', '1965'), ...vols, b('c_earthsea', 'sf', 'Earthsea', 'Ursula K. Le Guin', '1968–1971', { series: true, vols: vols.map(v => ({ id: v.id, t: v.t })) }),
    b('c_cosmos', 'sci', 'Cosmos', 'Carl Sagan', '1980'), b('c_new', 'sci', 'A New Science Book', 'Pat Example', '2026', { fresh: true, rank: 1, status: 'out', date: '2026-01-02', when: 'Out now · 2 Jan 2026' }),
    b('c_mmm', 'lead', 'The Mythical Man-Month', 'Fred Brooks', '1975'), b('c_pod', 'lead', 'An Example Podcast', 'Pat Example', '', { source: true, kind: 'podcast', url: 'https://example.com/podcast' }),
  ],
  music: { fresh: [], links: [], albums: [b('c_blue', 'ai', 'Kind of Blue', 'Miles Davis', '1959'), b('c_abbey', 'sf', 'Abbey Road', 'The Beatles', '1969')] },
  screen: { fresh: [], links: [], titles: [b('c_metro', 'ai', 'Metropolis', 'Fritz Lang', '1927', { form: 'Film' })] },
  games: { fresh: [], links: [], titles: [b('c_tetris', 'sci', 'Tetris', 'Alexey Pajitnov', '1985', { form: 'Puzzle' })] },
};
const at = d => Date.parse(d + 'T12:00:00Z');
const DB = {
  journey: { c_dune: { st: 'want', since: at('2026-01-02'), upd: at('2026-01-02') }, c_cosmos: { st: 'reading', since: at('2026-01-01'), upd: at('2026-01-03') }, c_mmm: { st: 'done', done: '2025-12-20', rate: 4, note: 'Still true', upd: at('2025-12-20') } },
  state: { owned: { map: { c_earth1: true, c_mmm: true } }, taste: { like: ['c_blue'], dislike: [{ id: 'c_tetris' }], hidden: [] } }, additions: {}, refresh: {}, notebooks: {},
};
// The edits: made on 5 January, applied on the 7th, so the two days can be told apart.
const INBOX = {
  'change 2026-01-05 101500-ab12 sample edits.txt': '# from a chat\nB-0002 | status: Reading now\nB-0002 | notes: Listening on walks\nB-0006 | status: Finished\nB-0006 | rating: 4 stars\nM-0001 | owned: yes\nT-0001 | status: want\nG-0001 | liked: yes\nB-9999 | rating: 3\n',
  'add 2026-01-05 The Dispossessed.txt': 'NEW | room: Books | title: The Dispossessed | creator: Ursula K. Le Guin | year: 1974 | wing: Science Fiction | status: Want to read | owned: yes | notes: A gift\nNEW | room: Games | title: An Example Puzzle\n',
  'change 2026-01-05 not usable.txt': 'please mark the space one as done\n',
};
module.exports = { CAT, DB, INBOX, MADE: '2026-01-05T10:15:00Z', APPLIED: '2026-01-07T08:00:00Z' };
