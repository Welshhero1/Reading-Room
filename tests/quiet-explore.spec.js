// The Curator speaks only when asked, and the Galaxy and the places sit under one Explore button.
const { test, expect } = require('@playwright/test');
const { openApp } = require('./helpers');
test.describe.configure({ timeout: 120_000 });
const NOTE = 'A gift from Sam, for the train';

async function open(page, options = {}) {
  const { errors } = await openApp(page, Object.assign({}, options, { local: Object.assign({ 'reading-room-dimension': 'books' }, options.local || {}) }));
  await expect(page.locator('#loading')).toHaveClass(/done/, { timeout: 45_000 });
  return errors;
}

for (const room of ['books', 'music', 'screen', 'games']) {
  test(`[REQ-198] ${room}: nothing is said, shown or sent to Claude until the owner asks`, async ({ page }) => {
    const errors = await open(page, { tts: true, sample: ['An idea worth keeping.'], local: { 'reading-room-dimension': room } });
    const id = await page.evaluate(note => { const b = BOOKS.find(x => !x.source && !x.inSeries && !x.series); setJourney(b.id, { st: 'reading', note }); return b.id; }, NOTE);
    const quiet = async () => expect(await page.evaluate(() => [window.__spoken, document.getElementById('holoSay').hidden, window.__samplePrompts.length])).toEqual([[], true, 0]);
    await expect.poll(() => page.evaluate(() => !!(HOLO.tts && LIB.sample))).toBe(true);
    await page.keyboard.press('Shift'); // arriving: the first key press used to bring a greeting
    await page.waitForTimeout(3500); // then a remark about the bookcase in front
    await quiet();
    await page.evaluate(() => { PERF.lastIn = performance.now() - 130000; HOLO.idleAt = -1e9; HOLO.quietUntil = 0; HOLO.simUntil = 0; }); // two idle minutes
    await page.waitForTimeout(700);
    await quiet();
    await page.evaluate(i => showReader(BY_ID[i]), id); // opening an item, with a note on it
    await page.waitForTimeout(700);
    await quiet();
    await page.evaluate(i => setJourney(i, { st: 'done' }), id); // finishing it
    await page.waitForTimeout(300);
    await quiet();
    // asked: she answers, once, and does not read the note out
    const ask = page.locator('#reader [data-tell-me]');
    await expect.poll(async () => (await ask.boundingBox() || {}).height, { timeout: 15_000 }).toBeGreaterThanOrEqual(44); // once the book has finished opening
    await ask.click();
    await expect.poll(() => page.evaluate(() => window.__spoken)).toEqual(['An idea worth keeping.']);
    await expect(page.locator('#holoSay p')).toHaveText('An idea worth keeping.');
    expect(await page.evaluate(() => window.__samplePrompts.length)).toBe(1);
    expect(errors).toEqual([]);
  });
}

test('[REQ-198] without Claude she answers from the shelf and only mentions your note; with the hologram off there is no button', async ({ page }) => {
  const errors = await open(page, { tts: true });
  await page.evaluate(note => { setJourney('coint', { st: 'reading', note }); showReader(BY_ID.coint); }, NOTE);
  await page.locator('#reader [data-tell-me]').click();
  await expect.poll(() => page.evaluate(() => window.__spoken.length)).toBe(1);
  const said = await page.evaluate(() => window.__spoken[0]);
  expect(said).toContain('You have a note of your own on this one.');
  expect(said).not.toContain('Sam');
  await page.evaluate(() => { document.getElementById('holoBtn').click(); document.getElementById('holoBtn').click(); }); // voice → text → off
  await expect(page.locator('#reader [data-tell-me]')).toBeHidden();
  expect(errors).toEqual([]);
});

const NAMES = ['✦ The Galaxy', '🧵 Threads', '🖼 Exhibitions', '⛵ The Harbour'];
test('[REQ-199] on a computer, More has one Explore button that opens the Galaxy and the three places', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#moreBtn').click();
  await expect(page.locator('#exploreList')).toBeHidden();
  await page.locator('#exploreBtn').click();
  await expect(page.locator('#exploreBtn')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#exploreList button')).toHaveText(NAMES);
  expect(await page.evaluate(() => [...document.querySelectorAll('#morePop > *')].slice(0, 3).map(b => b.id || b.dataset.placeOpen))).toEqual(['dimBtn', 'exploreBtn', 'exploreList']);
  await page.locator('#exploreList [data-place-open="threads"]').click();
  await expect(page.locator('#threads')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#morePop')).toBeHidden();
  await expect(page.locator('#exploreList')).toBeHidden(); // closed again for next time
  await page.locator('#moreBtn').click();
  await page.locator('#exploreBtn').click();
  await page.locator('#galaxyBtn').click();
  await expect.poll(() => page.evaluate(() => CONST.open)).toBe(true);
  expect(errors).toEqual([]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('[REQ-199] the Menu sheet stays open while Explore opens, and every entry is a 44 px target', async ({ page }) => {
    const errors = await open(page);
    await page.locator('#phMenu').click();
    for (const n of ['threads', 'exhibitions', 'island']) await expect(page.locator(`#morePop [data-place-open="${n}"]`)).toBeHidden();
    await page.locator('#exploreBtn').click();
    await expect(page.locator('#exploreList button')).toHaveCount(4);
    for (const h of await page.locator('#exploreBtn, #exploreList button').evaluateAll(b => b.map(x => x.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
    await page.locator('#exploreList [data-place-open="exhibitions"]').click();
    await expect(page.locator('#exhibitions')).toBeVisible();
    expect(await page.evaluate(() => document.body.classList.contains('menu-open'))).toBe(false);
    expect(errors).toEqual([]);
  });
  test('[REQ-199] the Atrium has Explore beside the rooms, closed until tapped, and the Galaxy opens from it', async ({ page }) => {
    const errors = await open(page);
    await page.evaluate(() => placeOpen('atrium'));
    const ex = page.locator('#atrium [data-atr-explore]');
    await expect(ex).toContainText('The Galaxy · Threads · Exhibitions · The Harbour');
    await expect(page.locator('#atrExplore')).toBeHidden();
    await ex.click();
    await expect(page.locator('#atrExplore button')).toHaveCount(4);
    for (const h of await page.locator('#atrExplore button').evaluateAll(b => b.map(x => x.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(44);
    await page.locator('#atrium [data-atr-galaxy]').click();
    await expect.poll(() => page.evaluate(() => [CONST.open, window.__placeOpen])).toEqual([true, null]);
    expect(errors).toEqual([]);
  });
});
