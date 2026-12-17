# The Reading Room: implementation plan

> **Status: awaiting the owner's decision.** An independent consultant has assessed this plan: [assessment](implementation-plan-2026-12-assessment.md) (verdict: approve with conditions).

From the 17 December review (`docs/review-2026-12-17.md`), agreed by the requirements, design, architecture and test reviewers. Date: 17 December 2026.

## How to read this plan

- **One step is one pull request**, unless it is marked **Decision** (you choose) or **Doc** (you approve a document before anything is built).
- Every step follows `CLAUDE.md`: a branch, a failing test first, tests that name their `REQ-` id, `npm test`, your review of the behaviour, and publishing only from `main`.
- **Scores.** Each step scores 1–5 on three things, and the score is their total out of 15:
  - **R**, risk reduced, especially to your data;
  - **V**, user value;
  - **E**, how much later work it enables.
- **Effort.** S means up to 3 hours, M 3–8 hours and L 8–16 hours, counting build and review.
- **Ordering.** Dependencies come first, then score.
- **New requirement ids** are handed out one after another as pull requests merge. Each goes under its section heading. Ids are never reused.

## How the team agreed

| Objection | By | Decision | Reason |
|---|---|---|---|
| Move the requirement rules (Given/When/Then column, new Must, criteria on every new row) into Phase 0 | Requirements | Accepted (0.1) | New rows from Phase 1 arrive complete. The backfill stays in 3.1 |
| No reserved id blocks | Requirements | Accepted | The file already says "add at end". Blocks leave gaps |
| 4.2 → 4.3 → 5.2 | Requirements, Architecture | Accepted | Sync is restructured once |
| The two-device check gets written pass criteria (REQ-067 / Q10) | Requirements | Accepted (1.5) | |
| Criteria for the sync states | Requirements | Accepted (2.2) | |
| "Up next" duplicates REQ-141 and has no ranking | Requirements | Accepted (5.6) | Up next shows Want items only, with a ranking rule |
| Close REQ-100 and REQ-039 | Requirements | Accepted (3.1) | Superseded or removed, but still counted |
| A plain zero-`console.error` gate fails every test on day one | Test | Accepted (0.3) | Blocked requests log errors (`tests/helpers.js:56`). Record them, allow-list them, then enforce |
| Pin the three ad-hoc parsers before 4.4 | Test | Accepted (3.3) | |
| Speed work before the backfill | Test | Accepted (3.2) | |
| A test that the release script's sha matches `dist/` | Test | Accepted (1.2) | |
| Parse check in 0.1 | Test | Adapted | It goes in 0.4, straight after. One purpose per pull request |
| Lint guard-rail early (parse check, counts ratchet, 40/41 fix) | Architecture; coordinator leaned this way | **Accepted, which reverses my draft** | Phase 1 edits `31-journey-sync-ambience.js`, which is already wrapped (`setOwned`, line 65). The ratchet stops those edits adding layers, and it costs about 2 hours. Removing the duplicates stays at 2.0 |
| Notebooks and additions bypass the queue; quota errors are swallowed | Architecture | Accepted (1.4) | Confirmed: `11-notebooks.js:46,65`, `42-add-your-own.js:30,35`, `04-state.js:59` |
| Stamp `v` centrally in `syncPush` | Architecture | Accepted (1.5) | The journey reader rebuilds objects field by field |
| Split esbuild: bundle with no IIFE, then modules | Architecture | Accepted (4.2a/b) | An IIFE would hide the 958 globals from `page.evaluate` |
| 4.4 before 5.3 | Architecture | Accepted | The new journey uses the one Claude client |
| Release script: size warning, live-sha check; 1.1 needn't wait for staging | Architecture | Accepted | |
| The integrity-hash check is low priority | Architecture | Accepted | 4.1 goes last |
| The Curator's bubbles must stay clear of open panels | Design | Accepted (2.3) | On a phone a bubble covers half the book view |
| Search opening the item can ship during Phase 1 | Design | Accepted (1.3) | It writes no data, and it is the first, low-risk trial of staging |
| Split tokens into starter (early) and full (before 5.3) | Design | Accepted (2.1, 4.6b) | |
| 44 px tests; phone status as icon + short text; 5.1 mock-ups reuse the bar | Design | Accepted | |
| Keep sync status before the tracking bar | Design | Adapted | Sync status moves to 2.2, after the starter tokens, so it is still before the bar (2.3) |

---

## Phase 0: decisions, rules and safety nets

**Entry:** this plan is accepted.
**Exit:** the decisions are taken, CI keeps evidence of failures, unexpected errors fail tests, and the shape of the code can only improve.

### D1. Owner decisions (Decision, about 30 minutes)

1. **Pause new places until Phase 2 exits?** *Recommended: yes.*
   - If no, each place must still pass 0.3 and 0.4, and Phase 2 slips about a week for each one.
2. **Next media journey?** *Recommended: Screen.*
   - Episodes are the hardest kind of progress to model, so they make Music and Games easy afterwards.
   - Another choice changes only 5.3 and 5.4.
   - Pick what you use most.
3. **Should Must mean "broken, or data lost, without it"?** *Recommended: yes.*
   - Must falls from 72% of rows to about 30%.
   - If no, the backfill in 3.4 runs in id order.

Also confirm in GitHub that `main` is protected and that CI must pass before merging.

### 0.1 Requirement rules (Doc)
- **Scope.** The head of `docs/requirements.md` only:
  - an Acceptance criteria column (Given / When / Then);
  - the Must definition from Decision 3;
  - a rule that every new row arrives with criteria and a test.
  - Filling in the existing rows is out (that is 3.1).
- **Why this priority.** R1 V1 E5 = **7**, S. It costs little, and every row added from Phase 1 onwards follows it.
- **Action plan.** Draft it, you approve it, merge. Add "criteria added?" to the pull request template.
- **Done when.** The rules and the column are on `main`.
- **Owner involvement.** Approve the Must wording.

### 0.2 Make CI failures investigable
- **Scope.**
  - In `playwright.config.js`: html reporter, `retries: CI ? 1 : 0`, `forbidOnly`, screenshots only on failure, traces kept on failure.
  - Remove `--trace off` from `npm test` (it overrides the config today).
  - Move REQ-019, which is date-dependent, to a nightly workflow.
  - The app does not change.
- **Why this priority.** R3 V1 E5 = **9**, S. Every later step adds tests, and a red CI with no trace costs hours.
- **Action plan.**
  1. Change the config.
  2. On a scratch branch, fail one test on purpose and check the artefact holds a trace and a screenshot.
  3. Add a paragraph to `docs/course/09-automation.md`.
  4. No publish.
- **Done when.** Any failure leaves a report, a trace and a screenshot, and REQ-019 runs nightly only.
- **Owner involvement.** Open one failure artefact.

### 0.3 Error reporter, with an allow-listed zero-errors gate
- **Scope.**
  - `reportError(where, err)`, with a count shown in Diagnostics.
  - Global `error` and `unhandledrejection` handlers.
  - Convert the empty catches in `31` and `60`, including the quota toast at `60:604`.
  - `tests/helpers.js` records page errors, `console.error` and the count.
  - This covers REQ-070 and adds a new row: errors are counted, never silently dropped.
  - The other ~200 empty catches are out.
- **Why this priority.** R4 V2 E5 = **11**, M. The sync tests in Phase 1 must see failures that `.catch(()=>{})` hides today.
- **Action plan.**
  1. Write a failing test: a throw inside a wrapped function makes the count 1.
  2. Run the suite in record mode.
  3. Allow-list known patterns, each with a comment: blocked fonts and network ("Failed to load resource") and software-renderer warnings.
  4. Add the reporter.
  5. Fix any surprise error that takes under an hour. File an Issue for the rest and allow each by its exact message.
- **Done when.** Every test fails on an error that is not on the list, and the count is visible in the app.
- **Owner involvement.** Read the list of hidden errors the run found.

### 0.4 Guard-rail lint: parse check, counts ratchet, 40/41 fix
- **Scope.**
  - `scripts/lint-shape.js` runs in CI. It checks that every `src/js` file parses on its own, and that the counts of wrapped globals (106), globals (958) and empty catches may only go down. The baseline is taken after 0.3.
  - Move the block that runs across the end of `40-worlds.js` into `41-world-lights.js`.
  - Duplicates (2.0) and unwrapping (4.5) are out.
- **Why this priority.** R3 V1 E5 = **9**, S (about 2 hours). Phase 1 edits a wrapped file, and 4.2a needs every file to parse on its own.
- **Action plan.**
  1. Write the lint and see it fail on the 40/41 split.
  2. Fix the split and freeze the counts.
  3. No publish.
- **Done when.** The lint runs in CI and passes.
- **Owner involvement.** Merge only.

---

## Phase 1: protect your data

**Entry:** Phase 0 is done. Use "Copy backup" on every device before 1.4 merges.
**Exit:** no write is dropped, no deleted item comes back, every stored document has a version, you can restore and export, and publishing goes through staging.

### 1.1 Extract the sync rules and pin today's behaviour
- **Scope.**
  - Move the merge and the queue (`31-journey-sync-ambience.js:61–85`) into a pure `05b-sync-rules.js`, and add it to `build.manifest`.
  - The fake database gains `fail` and `delayMs` options.
  - New `tests/sync.spec.js` for REQ-062, 064, 065 and 066.
  - Behaviour does not change.
- **Why this priority.** R3 V1 E5 = **9**, M. It turns 1.4 and 1.5 into small, tested diffs, and it needs no staging.
- **Action plan.**
  1. Write tests of today's behaviour, with the dropped write and the resurrection marked *known bad*.
  2. Extract the rules.
  3. No publish.
- **Done when.** The rules are pure and unit-tested, and the fake database can fail and delay.
- **Owner involvement.** Read the test names.

### 1.2 Staging artifact and release script
- **Scope.**
  - A private staging artifact with its own database.
  - `scripts/release.sh`:
    - builds and records the sha256 and the commit;
    - warns above 1.4 MB and fails above 1.5 MB (today the page is 1.45 MB);
    - compares the live sha after a publish, and writes the `docs/releases.md` row only if the shas match.
  - `tests/release.spec.js`: a dry run's sha equals the sha of `dist/index.html`.
  - A rollback runbook in `docs/course/08-releasing-and-publishing.md`.
- **Why this priority.** R4 V1 E4 = **9**, S. The review had this at #7. It moves up because the sync fixes act on your real account.
- **Action plan.**
  1. You create the staging artifact.
  2. Test the script.
  3. Publish today's `main` to staging, then roll back once.
- **Done when.** One staging publish and one rollback are recorded, and the sha check passes.
- **Owner involvement.** Create the artifact and watch the rollback.

### 1.3 A search result opens the item (early win)
- **Scope.**
  - Results call `openItemAnywhere` (`63-open-item.js`), with "Show on shelf" as a secondary link.
  - Covers REQ-010.
  - Search across all rooms is out (5.5).
- **Why this priority.** R1 V4 E2 = **7**, S. It writes no data, gives you a visible win early, and is the first trial of staging.
- **Action plan.**
  1. Tests: a result opens the detail; "Show on shelf" flies to the shelf; it works with the keyboard only; the new link is at least 44 px.
  2. Implement, publish to staging, then publish live.
- **Done when.** The tests pass at desktop size and at 390 px.
- **Owner involvement.** Try it on your phone.

### 1.4 One write queue; never drop a failed write
- **Scope.**
  - `syncFlush` keeps a failed job and retries it after 2 s, 10 s and 60 s, then on the next focus. The queue is saved in browser storage.
  - Notebooks (`11-notebooks.js:46,65`) and additions (`42-add-your-own.js:30,35`) go through `syncPush`.
  - Quota failures from `store.set` (`04-state.js:59`) go to `reportError`.
  - New rows under "Data, storage and sync": failed writes are retried; all account writes use one queue.
- **Why this priority.** R5 V3 E4 = **12**, M. It fixes the review's worst finding: silent data loss.
- **Action plan.**
  1. Failing tests:
     - two failed writes, then the data arrives;
     - a reload during a retry loses nothing;
     - notebook and addition writes are queued.
  2. Fix.
  3. Publish to staging, run the two-device check below, then publish live.
- **Done when.** The tests pass, and the lint finds no `.doc(...).set(` call outside the queue.
- **Owner involvement.** Run the two-device check, offline then online.

### 1.5 Deleted stays deleted; versioned documents; backup before migrating
- **Scope.**
  - Tombstones (`{del:true, upd}`) that merge by newest, so a first snapshot no longer brings deleted items back (line 79).
  - `v:1` stamped in `syncPush` (`31:63`). The journey reader keeps it, and a missing `v` means version 0.
  - A local backup before any migration (line 72).
  - New rows for each of these. Notes updated on REQ-063, 064 and 089.
  - Replacing the five listeners with one is out (4.3).
- **Why this priority.** R5 V3 E4 = **12**, M–L. It ties for the top score. It comes after 1.4, which is smaller and fixes the more frequent loss.
- **Action plan.**
  1. Failing tests:
     - deleted on device A, still deleted after device B's first snapshot;
     - an old document without `v` still reads;
     - a backup exists after a migration.
  2. Implement, and publish to staging.
  3. Run the **REQ-067 check, which also answers Q10**, with a laptop (A) and a phone (B). It passes if:
     - (a) Reading set on A shows on B within 30 s;
     - (b) an item cleared on B while offline stays cleared on both after reconnecting and two reloads;
     - (c) with B offline, A rates 3 and then B rates 5, and both show 5 after reconnecting;
     - (d) a notebook added on B appears on A;
     - (e) the error count is unchanged on both.
  4. Record the result in `docs/releases.md`, then publish live.
- **Done when.** The tests pass, (a)–(e) pass, and the data-migration checklist in `docs/playbook` §7 is ticked.
- **Owner involvement.** Run the check (about 15 minutes) and approve the new rows.

### 1.6 Restore from backup; export JSON and CSV
- **Scope.**
  - "Restore backup" next to "Copy backup" (`60-likes-and-later.js:605–615`). It validates the file, previews the changes and takes a backup first.
  - Export as JSON (everything) or CSV (title, medium, status, rating, finish date, note).
  - Two new rows.
- **Why this priority.** R4 V4 E2 = **10**, M. A backup you cannot restore is not a backup. It comes after 1.5 so backups carry `v` and tombstones.
- **Action plan.**
  1. Tests: an exact restore; a corrupt file refused with a clear message; the CSV's columns; controls at least 44 px.
  2. Implement and take screenshots.
  3. Publish to staging, then live.
- **Done when.** Backup, wipe and restore gives identical data, and the CSV opens in a spreadsheet.
- **Owner involvement.** Do one round trip on staging.

---

## Phase 2: the core journey (find, track, what next)

**Entry:** Phase 1 is done.
**Exit:** tracking takes two taps from search, the list is one tap away, sync status is visible, and every new control is at least 44 px.

### 2.0 Remove duplicate definitions
- **Scope.** Remove the duplicate `makeStation` and `musicUI`, keeping the later one, which is the one that wins today. The ratchet drops.
- **Why this priority.** R2 V1 E3 = **6**, S.
- **Action plan.** Write a behaviour test, then remove the duplicates. No publish.
- **Done when.** The lint finds no duplicate definitions at the top level.
- **Owner involvement.** Merge only.

### 2.1 Starter design tokens
- **Scope.**
  - CSS variables for about 8 type sizes, named layers (hud, dock, drawer, reader, place, toast), `--tap: 44px`, and surface and ink colours.
  - New CSS uses only these.
  - Migrating the existing CSS is out (4.6b).
- **Why this priority.** R1 V2 E4 = **7**, S. Steps 2.2–2.4 add interface, and they shouldn't add raw values.
- **Action plan.** Add the variables, with a note in `docs/design`. A smoke screenshot shows no change. No publish.
- **Done when.** The tokens exist and are documented.
- **Owner involvement.** Merge only.

### 2.2 Visible sync status
- **Scope.** A status in the header, fed by the queue from 1.4. Each state gets a new row:
  - **Synced** ("Saved"): the queue is empty and the last write was acknowledged.
  - **Pending** ("Saving…"): a write has been in flight for more than 1 s (shorter ones show nothing, so it doesn't flicker).
  - **Offline** ("Saved on this device"): there is no database, or a retry is waiting.
  - **Failing** ("Couldn't sync, will retry"): writes have kept failing for more than 60 s.
  - On a phone: an icon and at most two words.
- **Why this priority.** R3 V3 E1 = **7**, S. It goes before the tracking bar, so you can see that your new tracking is saved.
- **Action plan.**
  1. E2E tests drive each state with `fail` and `delayMs`. They also check 44 px and that nothing is covered at 390 px.
  2. Implement, then publish to staging and live.
- **Done when.** All four states are tested on desktop and on a phone.
- **Owner involvement.** Approve the wording.

### 2.3 Tracking bar on the first spread
- **Scope.**
  - A sticky bar with Want / Reading / Finished and stars on pages i–ii (`10-reader.js` around line 111).
  - Remove the duplicate "Add to my reading list" button.
  - The Curator's bubbles never cover an open reader or panel.
  - Covers REQ-026, 027 and 031, rewords REQ-029, and adds a new row: tracking in at most two interactions.
- **Why this priority.** R1 V5 E4 = **10**, M. The highest user value in the plan, built on writes that are now safe.
- **Action plan.**
  1. Mock-ups for desktop and phone, for your approval.
  2. Tests:
     - Reading persists;
     - at 390 px the bar is visible without scrolling;
     - its buttons are at least 44 px;
     - no bubble overlaps the reader.
  3. Implement, publish to staging, then publish live.
- **Done when.** Tracking is one tap from an open book, and the book view on a phone is never covered.
- **Owner involvement.** Approve the mock-ups, then use it for a day.

### 2.4 Permanent list button; regrouped menus
- **Scope.**
  - A permanent "My list" button.
  - More and Menu become **Go to / My stuff / Settings**. Backup, Restore and Export move under My stuff.
  - One new row.
- **Why this priority.** R1 V4 E2 = **7**, M.
- **Action plan.**
  1. A mock-up for your approval.
  2. Tests: every old item is still reachable; the list is one tap away; changed controls are at least 44 px.
  3. Implement and publish.
- **Done when.** Nothing is lost, and the phone menu has three headed groups.
- **Owner involvement.** Approve the grouping.

**After Phase 2, new places may restart**, provided they pass 0.3 and 0.4.

---

## Phase 3: quality gates

**Entry:** Phase 2 is done.
**Exit:** every Must has criteria and a test, the suite is faster, accessibility, phone and budget checks run in CI, and visual baselines exist.

### 3.1 Requirements backfill (Doc, then a pull request)
- **Scope.**
  - Re-rank the priorities, and write acceptance criteria for every Must.
  - Split REQ-098, 108, 167 and 169; the new parts get new ids.
  - Answer Q2, Q5, Q8 and Q9.
  - **Close REQ-100**, which was superseded by 101–107 but is still a Must, **and REQ-039**, which was removed in v19.
  - Add a Quality section: budgets, WCAG 2.2 AA for the 2D interface, one rule for when Claude or the database is unavailable, and privacy in prompts.
  - Fix the header link.
  - `scripts/req-status.js` generates the status column.
- **Why this priority.** R2 V2 E5 = **9**, M. The backfill in 3.4 needs both the ranking and the criteria.
- **Action plan.**
  1. Draft.
  2. You answer the four questions in one sitting.
  3. Write the script.
- **Done when.** Every Must has criteria, about 30% of rows are Must, and the status column is generated.
- **Owner involvement.** About an hour.

### 3.2 Faster, steadier suite
- **Scope.**
  - Share one loaded page across `search.spec.js` (saves about 3 minutes).
  - Replace the 13 `waitForTimeout` calls, and the hidden `setTimeout` at `search.spec.js:231`, with `expect.poll`.
  - Pin `TZ=Europe/London` for Threads and Exhibitions.
- **Why this priority.** R2 V1 E4 = **7**, M. The backfill then lands on a faster suite.
- **Action plan.** Measure the run time before and after, and report both. No publish.
- **Done when.** The suite is at least 2.5 minutes faster, the lint finds no fixed waits, and three CI runs pass.
- **Owner involvement.** Merge only.

### 3.3 Pure tests, and characterisation tests for the parsers
- **Scope.**
  - Unit tests for REQ-020–023, 033–035, 044 and 046–049. Extract `daysTo` and the sort comparator to make them testable.
  - Add `catalogue.spec.js`.
  - Cover the parsers `threadJSON` (`08c-threads-rules.js:79`), `48-curator-find.js:30` and `70-constellation.js:332`. Cases: fenced blocks, prose around the JSON, truncated replies, duplicate ids, unknown ids.
- **Why this priority.** R3 V1 E4 = **8**, M. It pins the parsers' behaviour before 4.4 merges them.
- **Action plan.** One test per id or case. Extract functions only when a test needs it.
- **Done when.** The ids appear in the status column, and every parser has its cases.
- **Owner involvement.** Merge only.

### 3.4 End-to-end backfill of the core Musts
- **Scope.** REQ-001–011 (REQ-011 with WebGL blocked), 026–028, 051–052, 055, 061, and the new Musts from 3.1.
- **Why this priority.** R3 V1 E3 = **7**, L.
- **Action plan.** Tests only. No publish.
- **Done when.** No Must is untested, and the suite is no slower than after 3.2.
- **Owner involvement.** Merge only.

### 3.5 Accessibility and axe
- **Scope.**
  - `<main>` and `<nav>` landmarks.
  - A focus ring on the canvas (`styles.css:27`).
  - `inert` on the closed reader.
  - The name "Curator" everywhere.
  - Phone help text without key names.
  - `tests/a11y.spec.js`, using `@axe-core/playwright`, plus a keyboard-only path.
- **Why this priority.** R2 V3 E2 = **7**, M.
- **Action plan.**
  1. Record a baseline.
  2. Fix the five gaps.
  3. Expect no serious violations.
  4. Publish.
- **Done when.** axe is clean at serious level and above, and the closed reader cannot be reached with Tab.
- **Owner involvement.** Merge only.

### 3.6 Phone project, remaining 44 px targets, budgets
- **Scope.**
  - A `phone` test project (iPhone 13).
  - Fix the remaining targets under 44 px.
  - Label the room icons.
  - Move "The rooms" above "On the go".
  - `perf.spec.js` for REQ-058–060 plus a test of the size budget.
- **Why this priority.** R2 V4 E2 = **8**, L.
- **Action plan.** Write the tests, fix, take phone screenshots and publish.
- **Done when.** The phone project passes in CI, no target is under 44 px, and the budgets are enforced.
- **Owner involvement.** Use the phone build for a day.

### 3.7 Visual baselines
- **Scope.** `toHaveScreenshot` for 6–8 2D screens and crops, with a small tolerance.
- **Why this priority.** R2 V1 E4 = **7**, S. It must land before 4.6b, which has to prove it changes nothing on screen.
- **Action plan.** Take the baselines and run CI three times.
- **Done when.** The baselines hold steady across those runs.
- **Owner involvement.** Approve the images.

---

## Phases 4 and 5, interleaved

**Order.** Dependencies decide first; otherwise the two phases alternate:

5.1 → 4.2a → 4.2b → 4.3 → 5.2 → 4.4 → 4.6b → 5.3 → 4.5 → 5.4 → 5.5 → 4.7 → 5.6 → 4.1.

After that, repeat 5.3 and 5.4 for the other two media.

**Action plan for every step here:** a failing (or characterisation) test, the change, `npm test`, a screenshot if anything visible changed, then publish through staging if visible; pure refactors ship with the next visible step.

**Owner involvement.** You approve 5.1 and use each new journey for a day. Architecture steps only need a merge.

**Phase 4 exit:** every 4.x step's done-when is met.

| Step | Scope | R+V+E | Effort | Done when |
|---|---|---|---|---|
| 5.1 **Doc** | Media journeys: status, rating and note for every room; progress within an item; Up next; search across rooms. Desktop and phone mock-ups reusing the 2.3 bar. Rows with criteria. Can be drafted during Phase 3 | 1+4+5=10 | M | You approve it |
| 4.2a | esbuild bundles the files in manifest order with **no IIFE**, so the globals stay visible | 2+1+5=8 | M | Same tests pass; page size within 1% |
| 4.2b | Pure files (05, 05b, 08a–c, 03b) become modules that still set their names on `window` | 2+1+4=7 | M | Pure tests import the modules |
| 4.3 | `services/sync`: one `state` listener instead of five, owning the queue | 4+1+4=9 | M | Sync tests unchanged; REQ-067 check repeated |
| 5.2 | Item state for any medium, generalised from `05-book-state.js` and keyed through `03b` | 2+3+5=10 | M | Book tests unchanged; Screen unit tests |
| 4.4 | One `ask(prompt, schema)` client with a timeout and typed errors; one `parseClaudeJSON`; the three parsers and the four copies of the "insight" prompt code moved onto it; the fake Claude gains `.json()`; a privacy check on prompts | 3+2+4=9 | M | The parser tests from 3.3 pass against the new client |
| 4.6b | Full token migration (219 hex colours, 39 sizes, 24 z-index values); a shared place header; a lint that blocks raw values | 1+3+3=7 | L | Visual baselines unchanged apart from the header |
| 5.3 | Tracking bar for Screen | 1+5+2=8 | M | Two-tap tracking; 44 px tests |
| 4.5 | Replace the wrappers on `update` (13 of them), `addToBook` and `renderPages` with hook lists | 3+1+4=8 | L | Wrap count falls; performance holds |
| 5.4 | Progress within an item (season, episode) | 1+4+2=7 | M | Progress persists and syncs |
| 5.5 | Search across all rooms, opening results through `openItemAnywhere` | 1+4+2=7 | M | One box finds any medium |
| 4.7 | Data moved to `data/*.json`, with schemas checked in CI | 2+1+3=6 | L | Schemas pass; page size unchanged |
| 5.6 | **Up next** in the Atrium | 1+5+1=7 | M | Ranking unit-tested; it never shows a Reading item |
| 4.1 | Integrity hash on Three.js, after checking the bytes match cdnjs r128 | 3+1+1=5 | S | Hash present; tests pass |

**Up next ranking rule.** "On the go" (REQ-141) keeps the items you are reading. Up next shows only Want items: at most two per room and six in all. They are ranked:
1. released in the last 14 days;
2. the next step on a path;
3. owned;
4. wanted the longest.

## Dependency diagram

```mermaid
flowchart TD
  D1[D1 Decisions] --> R01[0.1 Requirement rules]
  D1 --> C02[0.2 CI artefacts]
  C02 --> E03[0.3 Error gate]
  E03 --> L04[0.4 Lint guard-rail]
  L04 --> S11[1.1 Extract sync]
  C02 --> S12[1.2 Staging + release]
  S12 --> S13[1.3 Search opens item]
  S11 --> S14[1.4 One queue + retry]
  S12 --> S14
  S14 --> S15[1.5 Tombstones, v, backup]
  S15 --> S16[1.6 Restore + export]
  S16 --> P20[2.0 Duplicates]
  P20 --> P21[2.1 Starter tokens]
  P21 --> P22[2.2 Sync status]
  P22 --> P23[2.3 Tracking bar]
  P23 --> P24[2.4 Menus]
  R01 --> Q31[3.1 Requirements backfill]
  P24 --> Q31
  P24 --> Q32[3.2 Faster suite]
  Q31 --> Q33[3.3 Pure + parser tests]
  Q32 --> Q34[3.4 E2E backfill]
  Q31 --> Q34
  Q34 --> Q35[3.5 Accessibility]
  Q34 --> Q36[3.6 Phone + budgets]
  Q35 --> Q37[3.7 Visual baselines]
  Q36 --> Q37
  Q31 --> J51[5.1 Journeys design]
  Q37 --> A42a[4.2a esbuild no IIFE]
  L04 --> A42a
  A42a --> A42b[4.2b Modules]
  A42b --> A43[4.3 One sync listener]
  A43 --> J52[5.2 Item state]
  J51 --> J52
  Q33 --> A44[4.4 Claude client]
  A42b --> A44
  Q37 --> A46[4.6b Full tokens]
  J52 --> J53[5.3 Screen tracking]
  A44 --> J53
  A46 --> J53
  A42b --> A45[4.5 Unwrap]
  J53 --> J54[5.4 Progress]
  J52 --> J55[5.5 Search all rooms]
  A42b --> A47[4.7 Data JSON]
  J53 --> J56[5.6 Up next]
  A47 --> A41[4.1 SRI]
```

## Summary

| Step | Title | Phase | Score | Effort | Depends on |
|---|---|---|---|---|---|
| D1 | Decisions + branch protection | 0 | — | 30 min | — |
| 0.1 | Requirement rules (Doc) | 0 | 7 | S | D1 |
| 0.2 | CI artefacts, nightly REQ-019 | 0 | 9 | S | D1 |
| 0.3 | Error reporter + allow-listed gate | 0 | 11 | M | 0.2 |
| 0.4 | Lint: parse check, ratchet, 40/41 | 0 | 9 | S | 0.3 |
| 1.1 | Extract sync rules + tests | 1 | 9 | M | 0.4 |
| 1.2 | Staging + release script | 1 | 9 | S | 0.2 |
| 1.3 | Search opens the item | 1 | 7 | S | 1.2 |
| 1.4 | One queue, retry, quota errors | 1 | 12 | M | 1.1, 1.2 |
| 1.5 | Tombstones, central `v`, backup; REQ-067 check | 1 | 12 | M–L | 1.4 |
| 1.6 | Restore + export | 1 | 10 | M | 1.5 |
| 2.0 | Remove duplicates | 2 | 6 | S | 1.6 |
| 2.1 | Starter tokens | 2 | 7 | S | 2.0 |
| 2.2 | Sync status | 2 | 7 | S | 2.1 |
| 2.3 | Tracking bar + bubbles clear | 2 | 10 | M | 2.2 |
| 2.4 | List button + menus | 2 | 7 | M | 2.3 |
| 3.1 | Requirements backfill | 3 | 9 | M | 0.1, 2.4 |
| 3.2 | Faster suite | 3 | 7 | M | 2.4 |
| 3.3 | Pure + parser tests | 3 | 8 | M | 3.1 |
| 3.4 | E2E Must backfill | 3 | 7 | L | 3.1, 3.2 |
| 3.5 | Accessibility + axe | 3 | 7 | M | 3.4 |
| 3.6 | Phone, 44 px, budgets | 3 | 8 | L | 3.4 |
| 3.7 | Visual baselines | 3 | 7 | S | 3.5, 3.6 |
| 4.x / 5.x | Interleaved, see the order above | 4–5 | 5–10 | S–L | see diagram |

**Rough pace**, at about one reviewed pull request per working day: Phases 0–2 take about 3.5 weeks, Phase 3 about 1.5 weeks, and Phases 4–5 five to six weeks.

## Deliberately deferred

| Item | Reason |
|---|---|
| New places | Decision 1. They restart after Phase 2, behind 0.3 and 0.4 |
| Year in review | Needs item state for every medium |
| AI reply evaluations | After 4.4, run by hand outside `npm test` |
| `mount`/`unmount` for rooms and places; the six pollers | Performance is acceptable. Revisit after 4.5 |
| Changing room without a page reload | High effort for small gain |
| The remaining ~200 empty catches | The ratchet lowers them step by step |
| Coverage per file; automated two-device sync | The status column, and the written REQ-067 check, cover these |
| Q3, Q6, Q7; remote error reporting | Nothing is blocked by them. There is no server, and one user |

## Plan-level risks

1. **Review load** (about 33 pull requests). Each one gets a "what to look at" note. If the queue backs up, Phase 4 slows, never Phases 1–2.
2. **Sync acts on real data, and the fake database is not the real runtime.**
   - Take backups before 1.4.
   - Try every sync change on staging first.
   - Run the REQ-067 check in 1.5 and again in 4.3.
3. **The 0.3 gate finds many errors.** Allow each by its exact message and file an Issue.
4. **Pressure to restart places.** The gate after Phase 2, plus the lint.
5. **Two branches claim the same id.** Ids are given at merge; renumber when rebasing.
6. **esbuild changes scope.** 4.2a uses no IIFE and must pass the suite unchanged.
