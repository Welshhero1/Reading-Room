// Unit tests for the Drive export (tools/drive-export/*, docs/plans/drive-export.md). No browser, no network.
const { test, expect } = require('@playwright/test');
const { loadCatalogue } = require('../tools/drive-export/load-catalogue');
const { render, parseFile, FIELDS, STATUS_WORDS, NOT_STARTED } = require('../tools/drive-export/render');

const CAT = loadCatalogue();
const DATE = '2026-12-21';
const firstSeries = CAT.series[0];
const db = (extra = {}) => Object.assign({
  journey: { coint: { st: 'reading', upd: Date.parse('2026-12-20') }, canticle: { st: 'done', done: '2026-11-15', rate: 4, note: 'Loved\nit' }, m_ein_div: { st: 'want', since: Date.parse('2026-12-01') } },
  state: { owned: { map: { [firstSeries.vols[0].id]: true } }, taste: { like: ['m_ein_div'], dislike: [{ id: 'nexus' }], hidden: [] } },
  additions: { a1: { t: 'My Own Book', a: 'Me', dim: 'books', kind: 'book', w: 'sf', note: 'from a friend', added: Date.parse('2026-12-19') },
    a2: { t: 'My Own Book', a: 'Me', dim: 'books', kind: 'book', w: 'lead', added: 1 } },
  refresh: {}, notebooks: {},
}, extra);
const run = (d = db(), prev = {}, opts = {}) => render(CAT, d, prev, Object.assign({ date: DATE }, opts));
const blocks = text => [...parseFile(text).blocks.values()];
const block = (text, appId) => parseFile(text).blocks.get(appId);

test.describe('[REQ-174] headings follow the rooms\' own wings and shelves', () => {
  test('each room file uses that room\'s wing names, and every item sits under a wing › shelf heading', () => {
    const { files } = run();
    expect(files.books).toContain('## Artificial Intelligence › Favourites');
    expect(files.music).toContain('## Celtic sessions › Favourites');
    expect(files.screen).toContain('## Documentaries & true stories › New & trending');
    expect(files.games).toContain('## Strategy & systems › Links');
    for (const room of ['books', 'music', 'screen', 'games']) {
      for (const [k, name] of Object.entries(CAT.wings[room])) expect(name, `${room} ${k}`).toBeTruthy();
      expect(files[room].split('\n').filter(l => /^## /.test(l)).every(l => / › |^## Change log$|^## Left the shelves$/.test(l))).toBe(true);
    }
  });
  test('series volumes are listed inside their series', () => {
    const b = block(run().files.books, firstSeries.vols[1].id);
    expect(b.categories).toMatch(new RegExp(` > Favourites > ${firstSeries.t.replace(/[()]/g, '.')}$`));
  });
});

test.describe('[REQ-176] every item has the same shape', () => {
  test('all fields, in the fixed order, one per line, even when empty', () => {
    const { files } = run();
    for (const room of ['books', 'music', 'screen', 'games']) {
      const parts = files[room].split(/^### /m).slice(1);
      expect(parts.length).toBeGreaterThan(50);
      for (const p of parts) {
        const lines = p.split('\n').slice(1).filter(l => l.startsWith('- '));
        expect(lines.slice(0, FIELDS.length).map(l => l.match(/^- ([a-z ]+):/)[1])).toEqual(FIELDS);
      }
    }
  });
  test('a note over several lines stays on one line', () => {
    expect(block(run().files.books, 'canticle').notes).toBe('Loved / it');
  });
});

test.describe('[REQ-177] tracking uses the rooms\' own labels', () => {
  test('status in each room\'s words, with rating, dates and lists', () => {
    const { files } = run();
    expect(block(files.books, 'coint').status).toBe(STATUS_WORDS.books.reading);
    const c = block(files.books, 'canticle');
    expect([c.status, c.rating, c.finished]).toEqual(['Finished', '4/5', '2026-11-15']);
    const m = block(files.music, 'm_ein_div');
    expect([m.status, m['on my list'], m['added to list'], m.liked]).toEqual(['Want to hear', 'yes', '2026-12-01', 'yes']);
    expect(block(files.books, 'nexus').liked).toBe('not for me');
    expect(block(files.screen, CAT.screen.titles[0].id).status).toBe(NOT_STARTED);
  });
  test('owned: the built-in golden books, and part of a series', () => {
    const { files } = run();
    expect(block(files.books, CAT.ownedDefault[0]).owned).toBe('yes');
    expect(block(files.books, firstSeries.id).owned).toBe('part (book 1)');
  });
});

test.describe('[REQ-175] IDs are stable and never reused', () => {
  test('a second export with the first as its previous files keeps every ID and changes nothing', () => {
    const one = run();
    const two = run(db(), one.files);
    for (const k of ['books', 'music', 'screen', 'games']) expect(two.files[k]).toBe(one.files[k]);
    expect(two.changes.books).toBeNull();
  });
  test('an item that leaves takes its ID with it; a new item gets a new number', () => {
    const one = run();
    const old = block(one.files.books, 'u_a2').code;
    const d = db(); delete d.additions.a2; d.additions.a3 = { t: 'Another', a: 'Me', dim: 'books', kind: 'book', w: 'ai', added: 1 };
    const two = run(d, one.files);
    expect(block(two.files.books, 'u_a2')).toBeUndefined();
    const fresh = block(two.files.books, 'u_a3').code;
    expect(fresh).not.toBe(old);
    expect(+fresh.slice(2)).toBeGreaterThan(Math.max(...blocks(one.files.books).map(b => +b.code.slice(2))));
    expect(block(two.files.books, 'coint').code).toBe(block(one.files.books, 'coint').code);
  });
  test('an item you track that left the shelves stays, under Left the shelves, with its ID', () => {
    const d = db(); d.journey.u_a2 = { st: 'want', since: 5 };
    const one = run(d);
    delete d.additions.a2;
    const two = run(d, one.files);
    expect(two.files.books).toContain('## Left the shelves');
    expect(block(two.files.books, 'u_a2').code).toBe(block(one.files.books, 'u_a2').code);
  });
});

test.describe('[REQ-178] an item in two places is listed under each with the other noted', () => {
  test('the same addition in two wings points at the other', () => {
    const { files, issues } = run();
    const a = block(files.books, 'u_a1'), b = block(files.books, 'u_a2');
    expect(a['also in']).toContain(b.code);
    expect(b['also in']).toContain(a.code);
    expect(issues.join('\n')).toContain('My Own Book');
  });
});

test.describe('[REQ-180] change logs', () => {
  test('the existing change log is kept at the end and one line is added per update', () => {
    const placeholder = '# Books\n\nPlaceholder\n\n## Change log\n- 2026-12-21 | - | file created, empty | Claude\n';
    const one = run(db(), { books: placeholder });
    const log = one.files.books.slice(one.files.books.indexOf('## Change log'));
    expect(log.split('\n').filter(l => l.startsWith('- '))).toEqual(['- 2026-12-21 | - | file created, empty | Claude', expect.stringMatching(/^- 2026-12-21 \| export 1 \| first full export: \d+ items \| Claude$/)]);
    const d = db(); d.journey.coint = { st: 'done', done: '2026-12-22' };
    const two = run(d, one.files, { date: '2026-12-22' });
    expect(two.files.books).toMatch(/- 2026-12-22 \| export 2 \| status changed B-\d{4} → Finished \| Claude\n$/);
    expect(two.files.music).toBe(one.files.music);
  });
});

test.describe('[REQ-179] Overview', () => {
  test('has the date, key, counts, this week, in progress, picks and needs attention', () => {
    const { files } = run();
    for (const h of ['Last updated: 2026-12-21', '## Key', '## Counts', '## New this week', '## In progress', "## Librarian's top picks", '## Needs attention', '## Change log'])
      expect(files.overview).toContain(h);
    expect(files.overview).toMatch(/- B-\d{4} \| Co-Intelligence[^\n]*Reading now \(Books\)/);
    expect(files.overview).toMatch(/Added by you: B-\d{4} \| My Own Book/);
  });
  test('top picks come only from the catalogue, never something passed on or started', () => {
    const picks = [{ id: 'nexus', why: 'passed on' }, { id: 'coint', why: 'started' }, { id: 'nope', why: 'unknown' }, { id: 'superintel', why: 'A classic you own.' }];
    const ov = run(db(), {}, { picks }).files.overview;
    const sec = ov.slice(ov.indexOf("## Librarian's top picks"), ov.indexOf('## Needs attention'));
    expect(sec).toContain('A classic you own.');
    expect(sec).not.toMatch(/passed on|started|unknown/);
  });
  test('without new picks, last export\'s picks are kept while they still qualify', () => {
    const one = run(db(), {}, { picks: [{ id: 'superintel', why: 'A classic you own.' }] });
    const two = run(db(), one.files, { date: '2026-12-22' });
    expect(two.files.overview).toContain('A classic you own.');
  });
});
