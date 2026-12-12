// Where to watch in the Screening Room: src/js/06-watch.js (no browser) and the catalogue's own data.
const { test, expect } = require('@playwright/test');
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const read = f => fs.readFileSync(path.join(__dirname, '../src/js', f), 'utf8');
const W = vm.runInContext(read('06-watch.js') + '\n;({ SERVICES, MY_SERVICES, svcName, svcLinkOk, watchLinks, onMyServices, startWatchLink })', vm.createContext({ URL }));
const S = vm.runInContext(read('02-screen-data.js') + '\n;SCREEN', vm.createContext({ DIM: 'tests' }));
const ALL = S.titles.concat(S.fresh);

test('[REQ-091] the owner\'s services are the seven they named', () => {
  expect(W.MY_SERVICES).toEqual(['Netflix', 'Prime Video', 'Apple TV', 'Disney+', 'HBO Max', 'BBC iPlayer', 'ITVX']);
  W.MY_SERVICES.forEach(s => expect(W.SERVICES[s], s).toBeTruthy());
  expect(W.svcName('Apple TV+')).toBe('Apple TV'); // renamed by Apple in Oct 2025; old data still says Apple TV+
});

test.describe('[REQ-093] each service links to the title page if known, otherwise to a search for the title', () => {
  const b = { t: 'Dune: Part Two', watch: 'Dune Part Two 2024', on: ['HBO Max', 'Netflix'], links: { Netflix: 'https://www.netflix.com/title/123' } };
  test('a verified title page is used as it is', () => {
    const n = W.watchLinks(b).find(l => l.svc === 'Netflix');
    expect(n).toMatchObject({ url: 'https://www.netflix.com/title/123', direct: true, mine: true });
  });
  test('with no title page, the link searches that service for the title', () => {
    const n = W.watchLinks({ t: 'Dune', watch: 'Dune Part Two 2024', on: ['BBC iPlayer'] })[0];
    expect(n).toMatchObject({ how: 'search', direct: false });
    expect(n.url).toBe(W.SERVICES['BBC iPlayer'].search + encodeURIComponent('Dune Part Two 2024'));
  });
  test('a service with no public search opens its home page instead of a broken search', () => {
    const h = W.watchLinks(b).find(l => l.svc === 'HBO Max');
    expect(h).toMatchObject({ how: 'home', url: W.SERVICES['HBO Max'].home });
    ['Disney+', 'HBO Max', 'ITVX'].forEach(s => expect(W.SERVICES[s].search, s).toBeUndefined());
  });
  test('your services come first, in your order', () => {
    expect(W.watchLinks(b).map(l => l.svc)).toEqual(['Netflix', 'HBO Max']);
    expect(W.watchLinks({ on: ['YouTube', 'ITVX'] }).map(l => [l.svc, l.mine])).toEqual([['ITVX', true], ['YouTube', false]]);
  });
  test('unknown services and repeats are dropped; old names are understood', () => {
    expect(W.watchLinks({ t: 'X', on: ['Apple TV+', 'Apple TV', 'Blockbuster'] }).map(l => l.svc)).toEqual(['Apple TV']);
  });
});

test('[REQ-094] a title page link is used only if it is https and on that service\'s own site', () => {
  expect(W.svcLinkOk('BBC iPlayer', 'https://www.bbc.co.uk/iplayer/episodes/abc')).toBe(true);
  expect(W.svcLinkOk('HBO Max', 'https://play.hbomax.com/show/xyz')).toBe(true);
  expect(W.svcLinkOk('Netflix', 'http://www.netflix.com/title/1')).toBe(false); // not https
  expect(W.svcLinkOk('Netflix', 'https://netflix.com.evil.example/title/1')).toBe(false); // look-alike host
  expect(W.svcLinkOk('Netflix', 'https://www.bbc.co.uk/iplayer')).toBe(false); // another service's site
  expect(W.svcLinkOk('Netflix', 'javascript:alert(1)')).toBe(false);
  expect(W.svcLinkOk('Apple TV', 'https://tv.apple.com/channel/tvs.sbd.4000?at=1')).toBe(false); // a channel, not the title
  expect(W.svcLinkOk('Disney+', 'https://www.disneyplus.com/en-gb')).toBe(false); // a home page, not the title
  expect(W.svcLinkOk('Prime Video', 'https://watch.amazon.co.uk/detail?gti=amzn1.dv.gti.abc')).toBe(true); // Prime's title pages
  expect(W.svcLinkOk('Prime Video', 'https://watch.amazon.co.uk/detail')).toBe(false); // no title id
  const bad = W.watchLinks({ t: 'T', on: ['Netflix'], links: { Netflix: 'https://evil.example/' } })[0];
  expect(bad.direct).toBe(false); // falls back to the service's search
});

test('[REQ-095] On my services means at least one of the owner\'s services', () => {
  expect(W.onMyServices({ on: ['ITVX'] })).toBe(true);
  expect(W.onMyServices({ on: ['YouTube'] })).toBe(false);
  expect(W.onMyServices({})).toBe(false);
});

test('[REQ-092] catalogue data: services are known names, and any title page link is on that service', () => {
  for (const b of ALL) {
    for (const s of b.on || []) expect(W.SERVICES[W.svcName(s)], `${b.id} on ${s}`).toBeTruthy();
    for (const [s, u] of Object.entries(b.links || {})) expect(W.svcLinkOk(W.svcName(s), u), `${b.id} ${s} ${u}`).toBe(true);
  }
});

test('[REQ-096] Harry Potter: the series is on Series, coming 25 Dec on HBO Max; the eight films are on Films', () => {
  const series = S.fresh.find(b => b.id === 's_hpser');
  expect(series).toMatchObject({ w: 'sf', form: 'Series', status: 'coming', date: '2026-12-25' });
  expect(series.on).toContain('HBO Max');
  const films = S.titles.filter(b => /^s_hp\d$/.test(b.id));
  expect(films.map(b => b.y)).toEqual(['2001', '2002', '2004', '2005', '2007', '2009', '2010', '2011']);
  films.forEach(b => { expect(b.w).toBe('ai'); expect(b.form).toBe('Film'); expect(b.on).toContain('HBO Max'); });
  const sfRanks = S.fresh.filter(b => b.w === 'sf').map(b => b.rank).sort((a, b) => a - b);
  expect(sfRanks).toEqual(sfRanks.map((_, i) => i + 1)); // ranks in Series still run 1, 2, 3 … with no repeats
});

// In the browser: the Screening Room shows your services as buttons that open the service outside the room.
const { openApp } = require('./helpers');
test('[REQ-093] a title page in the Screening Room links to your services', async ({ page }) => {
  const { errors } = await openApp(page, { local: { 'reading-room-dimension': 'screen' } });
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await page.evaluate(() => showReader(BY_ID.s_hp1));
  // The first film has its HBO Max title page (from JustWatch UK): the button plays from there
  const hbo = page.locator('.svc-chip.mine[data-svc="HBO Max"]');
  await expect(hbo).toHaveText(/Watch on HBO Max/);
  expect(await hbo.getAttribute('href')).toMatch(/^https:\/\/(www|play)\.hbomax\.com\/.+/);
  expect(await hbo.getAttribute('target')).toBe('_blank');
  expect(await hbo.getAttribute('rel')).toContain('noopener');
  // Without a title page, HBO Max (no public search) opens its home page
  await page.evaluate(() => { const b = BY_ID.s_hp1; delete b.onUrl; delete b.links; showReader(b); });
  await expect(page.locator('.svc-chip.mine[data-svc="HBO Max"]')).toHaveText(/Open HBO Max/);
  expect(await page.locator('.svc-chip.mine[data-svc="HBO Max"]').getAttribute('href')).toBe('https://play.hbomax.com/');
  expect(errors).toEqual([]);
});

test('[REQ-097] BBC iPlayer and ITVX titles are on the shelves with links to the title', () => {
  const S2 = vm.runInContext(read('02-screen-data.js') + '\n;SCREEN', vm.createContext({ DIM: 'tests' }));
  const live = S2.titles.concat(S2.fresh);
  for (const svc of ['BBC iPlayer', 'ITVX']) {
    const direct = live.filter(b => W.watchLinks(b).some(l => l.svc === svc && l.direct));
    expect(direct.length, svc).toBeGreaterThanOrEqual(1);
  }
  ['s_mrbates', 's_capt', 's_aicf', 's_pe3'].forEach(id => expect(live.find(b => b.id === id), id).toBeTruthy());
});

test('[REQ-098] Start watching picks your service, preferring one with the title page', () => {
  const hp7 = ALL.find(b => b.id === 's_hp7');
  const w = W.startWatchLink(hp7);
  expect(w).toMatchObject({ svc: 'HBO Max', how: 'title', direct: true });
  // A service with the title page beats an earlier one in your list that only has a search
  expect(W.startWatchLink({ t: 'X', on: ['Netflix', 'ITVX'], links: { ITVX: 'https://www.itv.com/watch/x/10a1' } }).svc).toBe('ITVX');
  // With no title page anywhere, the first of your services (search or home page)
  expect(W.startWatchLink({ t: 'X', on: ['YouTube', 'Disney+'] })).toMatchObject({ svc: 'Disney+', how: 'home' });
  // Not on your services: nothing to open
  expect(W.startWatchLink({ t: 'X', on: ['YouTube'] })).toBeNull();
  expect(W.startWatchLink({ t: 'X' })).toBeNull();
});

test('[REQ-098] in the Screening Room galaxy, Start watching opens the title on its service and marks it Watching', async ({ page }) => {
  const { errors } = await openApp(page, { local: { 'reading-room-dimension': 'screen' } });
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  await page.evaluate(() => constOpen());
  await page.waitForFunction(() => CONST.open && CONST.test);
  await page.evaluate(() => CONST.test.select('s_hp7'));
  const start = page.locator('.cst-card a[data-start]');
  await expect(start).toHaveText(/Start watching on HBO Max/);
  expect(await start.getAttribute('href')).toMatch(/^https:\/\/(www|play)\.hbomax\.com\/.+/);
  expect(await start.getAttribute('target')).toBe('_blank');
  expect(await start.getAttribute('rel')).toContain('noopener');
  // The new tab gets a stand-in page: tests never reach the real service
  await page.context().route(/hbomax\.com/, r => r.fulfill({ contentType: 'text/html', body: '<p>HBO Max stand-in</p>' }));
  const [popup] = await Promise.all([page.waitForEvent('popup'), start.click()]);
  expect(popup.url()).toMatch(/hbomax\.com/);
  await expect.poll(() => page.evaluate(() => (JR.s_hp7 || {}).st)).toBe('reading');
  // Once watching, the card offers the same service again
  await expect(page.locator('.cst-card a[data-watch]')).toHaveText(/Watch on HBO Max/);
  expect(errors).toEqual([]);
});
