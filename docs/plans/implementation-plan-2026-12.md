# The Reading Room: joint implementation plan, version 2

**Status:** agreed by the team and signed off by the consultant (with reservations, below) on 17 December 2026. Awaiting your approval. Version 1 of this plan is in the git history. The consultant's first assessment is in [implementation-plan-2026-12-assessment.md](implementation-plan-2026-12-assessment.md).

What the plan delivers, against today, requirement by requirement: [target scope](target-scope-2026-12.md).

## 1. How this was decided

**Round 1.**
1. Four reviewers (requirements, design and UX, architecture and build, test) wrote the 17 December review.
2. The project manager turned it into a phased plan.
3. The reviewers challenged that draft. Their changes produced the plan now in the repository.

**Round 2.**
1. An independent consultant assessed that plan: "approve with conditions". The main criticisms were:
   - Restore came after a data migration;
   - three weeks of mostly invisible work came first;
   - scores were used to justify an order already chosen;
   - some dependencies were artificial;
   - there was no point at which to stop and check what you actually use.
2. The project manager and each reviewer answered separately. The project manager conceded the scoring and dependency criticisms.
3. The team then agreed one position and settled its own disagreements.

**Round 3.**
1. The consultant replied: "approve, with two conditions".
   - **Restore must not undo itself.** The coordinator confirmed this in the code: on a later snapshot, `31-journey-sync-ambience.js:79` deletes a local entry that the account lacks and has not queued. So a restore write that is dropped at line 62 silently reverses itself.
   - **The per-file test rule should be a prompt, not a gate.**
2. This plan meets both conditions.

### Decision log: what changed since the version in the repository

| # | Change | Raised by | Outcome |
|---|---|---|---|
| 1 | A JSON Restore must exist before any stored data is migrated | Consultant | **Adopted.** Restore comes after the queue fix (step 11), before the migration (step 16). See row 2 |
| 2 | A restore whose writes fail undoes itself (lines 62 and 79) | Consultant; coordinator verified | **Adopted by reordering**, not read-back alone. The trade-off and the consultant's view are in "Agreed by" |
| 3 | Restore writes through `setJourney`/`syncDel`, never raw storage (an equal or newer `upd` on the account wins, 31:80) | Architecture | Adopted. A read-back report ("N of M restored") is kept as a check. The collections covered are stated |
| 4 | Error reporter and test gate before Restore | Test, architecture | Adopted; the consultant agreed |
| 5 | Score is (R+V) ÷ effort, with E dropped and overrides recorded | Consultant (V ÷ effort); team kept R | Adopted; the consultant agreed |
| 6 | Tracking bar right after the queue fix, starter tokens folded in, no dependency on the duplicates, tokens or status steps | Consultant, design | Adopted |
| 7 | Sync status before the bar, but never blocking it; the list button is independent | Consultant | Adopted |
| 8 | Menu regroup waits for usage data | Design | Adopted (after the checkpoint) |
| 9 | Local usage tally, shipped early, with privacy rules; kept until the post-checkpoint decision has been reviewed once | Consultant, requirements | Adopted |
| 10 | Checkpoint on a fixed date, held only once the resurrection fix has passed | Consultant | Adopted |
| 11 | Places pause ends on a date, not at the checkpoint; ideas go to a parking lot; requirement rows before any build | Consultant, requirements | Adopted |
| 12 | Work-in-progress limit and an owner-away rule | Consultant | Adopted |
| 13 | Staging publishes from the pull request branch; live publishes from `main` only; staging is compulsory for data steps | Consultant | Adopted (needs your approval of a `CLAUDE.md` line) |
| 14 | One screenshot for every visible change (the existing rule); desktop and phone when layout changes | Design, consultant | Adopted |
| 15 | Tests for a stale retry, an old client meeting a tombstone, a document with no `v`, and clock skew; the fake database gains failures, remote writes and two-device mode | Consultant, test, architecture | Adopted. Clock skew is a documented known limitation |
| 16 | Tombstones purged after 90 days | Consultant | Adopted as a Could |
| 17 | `store.set` quota errors already show a toast (60:603); notebook failures are not silent (`nbCall` retries) | Architecture, consultant | Taken out of the queue step's justification. Notebooks and additions still join the queue |
| 18 | Requirements: a small Doc early; the global untested-Must count may only fall (a CI gate); the per-file rule is a prompt; data-safety steps are exempt; the full re-rank happens at the checkpoint | Requirements, test, consultant | Adopted |
| 19 | The Phase 3 test block is dissolved: tests come with each feature. Suite speed-up and the time-zone pin stay as one step | Consultant, test | Adopted |
| 20 | Deferred until triggered: modules, full tokens, place header, visual baselines (DOM crops only). Data-as-JSON dropped. Size handled by minify-only esbuild. CSV becomes a Could | Consultant, architecture, test, design | Adopted |
| 21 | Real dependencies only: item state needs no build work; Up next needs no Screen tracking; Screen needs no full tokens | Consultant; architecture withdrew "4.3 before 5.2" | Adopted |
| 22 | Up next ranks by the existing `since` field (`05-book-state.js:15`); no new field | Requirements, project manager | Adopted |
| 23 | "Use it for a day" becomes three phone tasks with pass or fail | Consultant, design | Adopted |
| 24 | AI evaluation sheet and a cost note | Consultant | Adopted, on the journeys path |
| 25 | Timeline counted in owner sessions, with a "first thing you'll notice" for each stage | Consultant | Adopted |

**Agreed by:** the project manager, the requirements, design, architecture and test reviewers, and the consultant.

**Restore's position: settled.**
- **The consultant first preferred** keeping Restore at step 8, made safe by read-back.
- **The team chose** to place it after the queue fix (step 11).
  - Reordering *prevents* a restore undoing itself; read-back only *detects* it.
  - The read-back stays as a check.
  - **Cost:** about three more owner sessions without an in-app restore. Restore still comes before the only migration (step 16).
- **The consultant accepted the team's order at sign-off**, so no difference remains.

### Consultant's sign-off: signed off with reservations

1. **Steps 10 and 11 run on your real account before the app can restore.**
   - The safety net is staging plus "Copy backup".
   - Take those backups before step 11.
   - Keep at least one outside the browser, in a file or a note.
2. **The places pause and the checkpoint rely on discipline.**
   - Places may resume on 10 January. The checkpoint comes on or after 17 January, and only once step 16 passes.
   - Expect about a week in which places are allowed again but no checkpoint has been held.
3. **This is a lot of owner work before the checkpoint.**
   - About 16 steps, two two-device checks and three phone tasks.
   - At a bursty pace, 17 January may slip.
   - Clock skew between devices stays a documented limitation, not a fix.

---

## 2. Recommendations for your approval

1. **Approve this plan.** *Recommended: yes.*
   - Why: four reviewers and an independent consultant agree on it.
   - If no: name the steps you object to; nothing starts until then.
2. **Pause new places until Sunday 10 January 2027.** *Recommended: yes.*
   - Why: the safety steps finish first, and a date can't drift.
   - After that date, at most one small place slice a week, and never while a sync pull request is open. Ideas go to a "places parking lot" label in Issues.
   - If no: each place still has to pass the error gate and lint, and the checkpoint slips about a week per place.
3. **Screen is the next medium after books.** *Recommended: yes.*
   - Why: episodes are the hardest kind of progress to model, so Music and Games are easy afterwards.
   - If no: only J5 and J6 change medium.
4. **Must means "the app is broken, or data is lost, without it".** *Recommended: yes.*
   - Why: today 72% of rows are Must, which ranks nothing. Expect about 30%.
   - If no: the untested-Must count stays large, and its ratchet falls slowly.
5. **Staging publishes from the pull request branch; live only from `main`. Staging is compulsory for data steps.** *Recommended: yes.*
   - Why: the two-device check runs *before* the merge, so `main` is never left broken.
   - It needs one line added to `CLAUDE.md`, which you must approve.
   - If no: data steps publish to staging from `main` after merging, and a failed check means reverting the merge.
6. **At most two open pull requests, at most one touching sync. While you're away, only tests, lint and docs are worked on, with nothing published.** *Recommended: yes.*
   - Why: the history shows branches merged into each other, and sync bugs need a quiet field.
   - If no: expect more rebases and renumbered ids.
7. **Checkpoint on Sunday 17 January 2027, or as soon as step 16 has passed its two-device check, whichever is later.** *Recommended: yes.*
   - Held only when there are at least 10 days of tally data and the three phone tasks pass.
   - If it hasn't happened by 31 January, hold a 15-minute review of why.
   - If no: say what evidence would decide between journeys, places and polish.
8. **Restore comes after the queue fix (step 11), not before it.** *Recommended: yes.*
   - Why: it can't undo itself.
   - If no: Restore moves to step 8, with read-back verification and covering the journey only.
9. **A local usage tally** (counts only, never synced, never put in prompts, resettable). *Recommended: yes.*
   - Why: it gives the checkpoint evidence about what you use.
   - If no: the checkpoint relies on your recollection.
10. **The untested-Must count may only fall, enforced in CI.** *Recommended: yes.*
    - Why: tests come with each feature without a separate testing block.
    - If no: the backfill returns as a block after the checkpoint.

---

## 3. The plan

**Score:** (R+V) ÷ effort. R is risk reduced (1–5), V is value to you (1–5), and effort is S = 1, M = 2, L = 3. Steps are ordered by real dependencies first, then by score, and every override is recorded.

**Every step:**
- one pull request;
- a failing test first;
- tests name their REQ id;
- `npm test`;
- a screenshot if anything is visible (desktop and phone if the layout changes).

New requirement ids are given in merge order under their section heading.

**Owner session:** one sitting of about 20–40 minutes, in which you review and merge one or two pull requests or do a manual check.

### Stage A: foundations and first wins (steps 1–8, about 5 sessions)

**First thing you'll notice: step 6. A search result opens the item itself.**

**1. Decisions (D1)**
- **Scope.** Your answers to section 2; branch protection on `main` confirmed; the parking-lot label created.
- **Why this priority.** Everything depends on it.
- **Action plan.**
  1. Read section 2.
  2. Answer.
  3. Check that the GitHub setting requires CI before merging.
- **Done when.** The answers are recorded in this file.
- **Owner involvement.** One session.

**2. CI evidence (0.2)**
- **Scope.**
  - In `playwright.config.js`: html reporter, `retries: CI ? 1 : 0`, `forbidOnly`, screenshots and traces kept on failure.
  - Remove `--trace off` from the `npm test` script.
  - REQ-019 moves to a nightly workflow.
  - No app change.
- **Why this priority.** (3+1)/1 = **4**. Every later failure needs it.
- **Action plan.**
  1. Change the config.
  2. Prove it with a deliberate failure on a scratch branch.
  3. Add a paragraph to `docs/course/09-automation.md`.
  4. No publish.
- **Done when.** A failure leaves a report, a trace and a screenshot, and REQ-019 runs nightly only.
- **Owner involvement.** Open one artefact.

**3. Guard-rail lint (0.4)**
- **Scope.** `scripts/lint-shape.js` in CI:
  - every `src/js` file parses on its own;
  - the counts of wrapped globals (106), globals (958) and empty catches may only fall;
  - no new raw colours, font sizes or z-indexes;
  - the block split across `40-worlds.js` and `41-world-lights.js` is moved whole into 41.
- **Why this priority.** (3+1)/1 = **4**. Stage B edits `31-journey-sync-ambience.js`, which is already wrapped (`setOwned`, line 65). The ratchet stops new layers.
- **Action plan.**
  1. Write the lint and see it fail on the split.
  2. Fix the split and freeze the counts.
  3. No publish.
- **Done when.** The lint runs in CI and passes.
- **Owner involvement.** Merge only.

**4. Error reporter and gate (0.3)**
- **Scope.**
  - `reportError()` with a count shown under Diagnostics.
  - Global `error` and `unhandledrejection` handlers.
  - The empty catches in `31` and `60` converted.
  - `tests/helpers.js` collects page errors and `console.error`, with an allow-list of commented patterns (requests the helper blocks, renderer warnings), and an `afterEach` check of zero.
  - Covers REQ-070, plus a new row: errors are counted, never silently dropped.
- **Why this priority.** (4+2)/2 = **3**. It sits before Restore and the sync work because both fail in exactly the ways it catches.
- **Action plan.**
  1. Failing test: a throw in a wrapped function makes the count 1.
  2. Record today's errors and write the allow-list.
  3. Fix surprises that take under an hour; file Issues for the rest and allow each by exact message.
  4. Publish with step 6.
- **Done when.** Unlisted errors fail tests, and the count is visible in the app.
- **Owner involvement.** Read the list of hidden errors found.

**5. Usage tally**
- **Scope.**
  - A new Should row.
  - A pure function counts opens per room and place, tracking actions and Curator asks per week.
  - Stored in the browser only: never synced, never in prompts, no titles.
  - Visible and resettable in Diagnostics.
  - Kept until the post-checkpoint decision has been reviewed once.
- **Why this priority.** (1+2)/1 = **3**. It ships early so the checkpoint has data.
- **Action plan.**
  1. Unit-test the tally.
  2. Wire it up.
  3. Publish with step 6.
- **Done when.** The counts rise as you use the app, and Reset clears them.
- **Owner involvement.** Approve the privacy wording.

**6. A search result opens the item (1.3)**
- **Scope.**
  - Results open through `openItemAnywhere` (`63-open-item.js`), with "Show on shelf" as a secondary link.
  - Covers REQ-010.
  - Search across rooms is out.
- **Why this priority.** (1+4)/1 = **5**. It writes no data and needs only the gate.
- **Action plan.**
  1. Tests: opens the detail; "Show on shelf" flies; works by keyboard alone; link at least 44 px.
  2. Implement, then screenshots.
  3. Publish to live (interface-only, so staging is optional).
- **Done when.** The tests pass on desktop and at 390 px.
- **Owner involvement.** Try it on your phone.

**7. Permanent My list button (2.4a)**
- **Scope.** A permanent button opening My list in one tap from any room. One new row. Regrouping the menus is out.
- **Why this priority.** (1+4)/1 = **5**. It is independent of the other steps.
- **Action plan.**
  1. Tests: one tap from each room; at least 44 px; nothing covered at 390 px.
  2. Implement, then screenshots.
  3. Publish.
- **Done when.** The tests pass.
- **Owner involvement.** Try it.

**8. Requirements Doc (0.1)**
- **Scope.** In `docs/requirements.md`:
  - an acceptance-criteria column (Given/When/Then);
  - the Must definition (decision 4);
  - a rule that new rows arrive with criteria.
  - `scripts/req-status.js` generates the status column and counts untested Musts; that count may only fall, as a CI gate.
  - The pull request template prompts: "touches a file mapped to an untested Must? add its test" (data-safety steps are exempt).
  - The full re-rank is out (it happens at the checkpoint).
- **Why this priority.** (2+1)/1 = **3**. Override: it sits ahead of higher-scoring safety steps because the new sync and Restore rows need the column.
- **Action plan.**
  1. Draft it.
  2. You approve it.
  3. Write the script.
- **Done when.** The column exists, the status is generated, and the gate runs.
- **Owner involvement.** Approve the Must wording.

### Stage B: make sync safe (steps 9–12, about 5 sessions)

**Before step 11: "Copy backup" on every device. First thing you'll notice: step 12 (a restore you can try for yourself).**

**9. Staging and release script (1.2)**
- **Scope.**
  - A private staging artifact with its own database.
  - `scripts/release.sh`: builds, records the sha256 and the commit, warns above 1.4 MB, fails above 1.5 MB, compares the live sha after publishing, and only then writes the `docs/releases.md` row.
  - `tests/release.spec.js`: a dry run's sha equals the sha of `dist/index.html`.
  - A rollback runbook in `docs/course/08-releasing-and-publishing.md`.
  - The `CLAUDE.md` line from decision 5.
- **Why this priority.** (4+1)/1 = **5**. Every data step publishes to staging first.
- **Action plan.**
  1. You create the staging artifact.
  2. Test the script.
  3. Publish a branch to staging, then roll back once.
- **Done when.** One staging publish and one rollback are recorded.
- **Owner involvement.** Create the artifact and approve the `CLAUDE.md` line.

**10. Extract the sync rules (1.1)**
- **Scope.**
  - Move the merge and queue rules (`31:61–85`) into a pure `05b-sync-rules.js`, listed in `build.manifest`.
  - The fake database (`tests/helpers.js`) gains scripted failures (`fail:{set:2}`), `__dbRemoteWrite(col,id,v)`, and a two-device mode (one store shared by two pages through `exposeBinding`).
  - `tests/sync.spec.js` covers REQ-062, 064, 065 and 066, with the dropped write and the resurrection marked *known bad*.
  - No change of behaviour.
- **Why this priority.** (3+1)/2 = **2**. Override: it ranks low but is a hard dependency of steps 11 and 16, and it needs no staging.
- **Action plan.**
  1. Pin today's behaviour.
  2. Extract the rules.
  3. No publish.
- **Done when.** The rules are pure and tested, and the fake database can fail, write remotely and run two devices.
- **Owner involvement.** Read the test names: they describe sync in plain words.

**11. One write queue; never drop a failed write (1.4)**
- **Scope.**
  - A failed job is kept and retried (2 s, 10 s, 60 s, then on the next focus). The queue persists in browser storage.
  - Each job carries its `upd`, and a replay never overwrites a newer account value.
  - Notebooks (`11-notebooks.js:46,65`) and additions (`42-add-your-own.js:30,35`) go through the queue.
  - New rows: retried writes; one queue; no stale replay (clock skew is noted as a known limitation).
  - Out: tombstones.
- **Why this priority.** (5+3)/2 = **4**. It fixes silent loss (line 62), the review's worst finding.
- **Action plan.**
  1. Failing tests:
     - fails twice, then the data arrives;
     - a reload during a retry loses nothing;
     - a stale replay is refused;
     - an equal or older `upd` never overwrites (REQ-062);
     - notebook and addition writes are queued;
     - a device with its clock 5 minutes fast: test pins the documented outcome.
  2. Fix.
  3. Publish to staging from the branch.
  4. Two-device check, network off then on.
  5. Merge, then publish live.
- **Done when.** The tests and the check pass, and the lint finds no `.doc(...).set(` outside the queue.
- **Owner involvement.** The two-device check (about 10 minutes).

**12. Restore from backup (1.6a)**
- **Scope.**
  - "Restore backup" next to "Copy backup" (`60-likes-and-later.js:605–615`).
  - It accepts files with or without `v` and refuses a future `v`.
  - It previews "what will change" on desktop and phone.
  - It saves a pre-restore backup first.
  - It writes each journey entry through `setJourney` (fresh `upd`, original `since`) and removes through `syncDel`.
  - It covers the journey, owned, notebooks and additions. Other keys are local conveniences, listed in the preview as "kept as they are".
  - After writing, it reads the account back and reports "N of M restored". Any mismatch goes to `reportError` and a visible message, with the pre-restore backup offered.
  - New row with criteria. Export is out (CSV is a Could).
- **Why this priority.** (5+4)/2 = **4.5**. Placed after step 11, so it can't undo itself, and before step 16, the only migration.
- **Action plan.**
  1. Failing tests:
     - backup, wipe and restore gives identical data;
     - corrupt and future-version files are refused;
     - the pre-restore key exists;
     - with one write failed by script, the retry lands and the report reads M of M;
     - controls are at least 44 px.
  2. Implement.
  3. Staging from the branch.
  4. Do a round trip.
  5. Merge, then publish live.
- **Done when.** The round trip is identical on staging, on both devices.
- **Owner involvement.** One real round trip.

### Stage C: the core journey (steps 13–16, about 4 sessions)

**First thing you'll notice: step 14, tracking from the first page of a book.**

**13. Sync status (2.2)**
- **Scope.** A header status, fed by the queue, with one new row. States:
  - **Saved:** queue empty, last write acknowledged.
  - **Saving…:** a write in flight for more than 1 s.
  - **Saved on this device:** no database, or a retry waiting.
  - **Couldn't sync, will retry:** failing for more than 60 s.
  - On a phone: an icon and at most two words.
- **Why this priority.** (3+3)/1 = **6**. It goes just ahead of the bar by score. It must never block the bar: if it slips, the bar goes first.
- **Action plan.**
  1. E2E tests drive each state with `fail` and `delayMs`; also at least 44 px, and nothing covered at 390 px.
  2. Implement.
  3. Publish.
- **Done when.** All four states are tested on desktop and phone.
- **Owner involvement.** Approve the wording.

**14. Tracking bar on the first spread (2.3)**
- **Scope.**
  - A sticky Want / Reading / Finished and stars bar on pages i–ii (`10-reader.js` around line 111).
  - The duplicate "Add to my reading list" button removed.
  - Starter tokens folded in: z-layers, `--tap:44px`, surface and ink colours.
  - The Curator's bubbles stay clear of the open book.
  - Covers REQ-026, 027 and 031; rewords REQ-029; new row: tracking in at most two interactions.
- **Why this priority.** (1+5)/2 = **3**. It is the biggest everyday gain, and it writes through the now-safe queue. It depends only on step 11.
- **Action plan.**
  1. Desktop and phone mock-ups for your approval.
  2. Tests:
     - Reading persists;
     - the bar is visible at 390 px without scrolling;
     - targets are at least 44 px;
     - no bubble overlaps the book.
  3. Implement.
  4. Publish.
- **Done when.** Tracking is one tap from an open book on both desktop and phone.
- **Owner involvement.** Approve the mock-up.

**15. Three phone tasks (the definition of "use it")**
- **Scope.** Three scripted tasks, mirrored as E2E tests:
  1. from search, mark an item Reading in two taps or fewer;
  2. finish and rate an item;
  3. reach My list from any room in one tap.
  - Pass means no missed tap and no overlay.
- **Why this priority.** It is a checkpoint criterion, and it uses steps 6, 7 and 14.
- **Action plan.**
  1. Write the E2E tests.
  2. You run the tasks on your phone.
- **Done when.** All three pass, both in the tests and by hand.
- **Owner involvement.** Five minutes.

**16. Deleted stays deleted; versioned documents (1.5)**
- **Scope.**
  - Tombstones `{del:true, upd}` that merge by newest, so deleted items no longer come back (line 79).
  - `v:1` stamped centrally in `syncPush` (`31:63`), and kept by the journey reader (a missing `v` means v0, rewritten as v1).
  - A backup before any migration (line 72).
  - New rows. Notes updated on REQ-063, 064 and 089.
  - The purge is out (a Could).
- **Why this priority.** (5+3)/2.5 = **3.2**. Override: it comes after the bar because it is the largest sync step, and the bar's value doesn't depend on it. It *must* pass before the checkpoint.
- **Action plan.**
  1. Failing tests:
     - deleted on A stays deleted after B's first snapshot;
     - an old client writing without `v` doesn't bring the item back;
     - no `v` reads as v0;
     - the backup exists.
  2. Implement.
  3. Staging from the branch.
  4. The **REQ-067 check (which also answers Q10)**, on laptop A and phone B. It passes if:
     - (a) Reading on A shows on B within 30 s;
     - (b) an item cleared on B offline stays cleared after reconnecting and two reloads;
     - (c) with B offline, A rates 3 then B rates 5, and both show 5;
     - (d) a notebook added on B shows on A;
     - (e) the error count is unchanged.
  5. Record the result in `docs/releases.md`.
  6. Merge, then publish.
- **Done when.** The tests, (a) to (e), and the playbook §7 migration checklist all pass.
- **Owner involvement.** The check (about 15 minutes).

### Checkpoint (17 January 2027 or later, about 1 session)

- **Held when:** step 16 has passed, there are at least 10 days of tally data, and the three phone tasks pass.
- **On the agenda:**
  1. Read the tally.
  2. Re-rank the Musts (about an hour; the untested-Must count resets to the new list).
  3. Choose **Path J** (journeys), **Path P** (places) or **Path Q** (quality), or an order across them.
- **The three paths share these rules:**
  - Each feature pull request adds tests for the Musts it touches.
  - Data steps go through staging.
  - The tally is reviewed once, after the chosen path's first step, and then removed.

### After the checkpoint: conditional paths

**Path J: media journeys (likely first). About 10 sessions. First thing you'll notice: J4, Up next.**

| # | Step | Scope | Score | Done when |
|---|---|---|---|---|
| J1 | Suite speed (3.2) | One shared page in `search.spec.js`; the 13 `waitForTimeout` calls and the hidden wait at `search.spec.js:231` become `expect.poll`; `TZ=Europe/London` | (2+1)/2 = 1.5 (override: every later step's tests run faster) | At least 2.5 min faster; 3 green runs |
| J2 | Journeys design (Doc) | Status, rating, note and progress for every room; Up next; search across rooms; mock-ups reusing the step 14 bar; rows with criteria | (1+4)/2 = 2.5 | You approve it |
| J3 | Item state (5.2) | Generalise `05-book-state.js` for any medium, in the `journey` collection, with no new listener | (2+3)/2 = 2.5 | Book tests unchanged; Screen unit tests |
| J4 | Up next (5.6) | Atrium: Want items only (On the go, REQ-141, keeps Reading); at most 2 per room and 6 in all; ranked: released in the last 14 days → next path step → owned → oldest `since` | (1+5)/2 = 3 | Ranking unit-tested; never shows a Reading item |
| J5 | Screen tracking (5.3) | The bar in the Screening Room. If it calls Claude, the parser characterisation tests (`08c:79`, `48:30`, `70:332`) and the single Claude client (4.4) come first, as their own pull requests | (1+5)/2 = 3 | Two-tap tracking; 44 px tests |
| J6 | Screen progress (5.4) | Season and episode, synced | (1+4)/2 = 2.5 | Progress persists across devices |
| J7 | Search across rooms (5.5) | One box, opening through `openItemAnywhere` | (1+4)/2 = 2.5 | Finds any medium |
| J8 | AI check | A 20-prompt evaluation sheet (REQ-042) and a cost note for each Claude feature | (2+2)/1 = 4 | The sheet has been run once against the real model |

Then repeat J5 and J6 for Music and Games.

**Path P: places resume.**
- **P1:** a shared place header (back · title · close).
- **P2 onwards:** one parking-lot place at a time, requirement rows first.
- No more than one place slice in any week.

**Path Q: quality on its own.**
- **Q1:** the menu regroup (2.4b), Go to / My stuff / Settings, using the tally.
- **Q2:** accessibility: landmarks, a canvas focus ring, `inert` on the closed reader, one name for the Curator, and an axe test.
- **Q3:** phone: a phone project, the remaining targets under 44 px, labelled icons.
- **Q4:** remove duplicate definitions (`makeStation`, `musicUI`).

Q1 to Q4 can also be slipped in between J steps.

### Deferred until a trigger

| Item | Trigger |
|---|---|
| esbuild, minify only (S) | The page passes the 1.5 MB budget (1.45 MB today; this is our own budget, the runtime allows 16 MiB) |
| ES modules; one `state` listener (4.3); unwrapping `update` (4.5) | A defect class that repeats in wrapped or global code |
| Full token migration; style lint on old values | A second inconsistency defect after the starter tokens |
| Visual baselines: DOM crops only, Magic off, fixed clock, canvas masked, Linux only; first the reader with the bar, and a drawer | The first CSS regression that reaches live |
| CSV export | You ask for it |
| Tombstone purge (90 days, with a unit test) | The journey collection passes about 2,000 documents, or 6 months pass |
| Three.js integrity hash, once the bytes are checked against cdnjs | Any Three.js change, or during a quiet week |
| Data as JSON | Dropped: it is still inlined, so it saves nothing |

---

## 4. Dependencies and summary

```mermaid
flowchart TD
  S1[1 Decisions] --> S2[2 CI evidence]
  S2 --> S3[3 Lint]
  S2 --> S4[4 Error gate]
  S2 --> S8[8 Requirements Doc]
  S2 --> S9[9 Staging]
  S4 --> S5[5 Usage tally]
  S4 --> S6[6 Search opens item]
  S4 --> S7[7 My list button]
  S3 --> S10[10 Extract sync]
  S4 --> S10
  S10 --> S11[11 One queue]
  S9 --> S11
  S8 --> S11
  S11 --> S12[12 Restore]
  S11 --> S13[13 Sync status]
  S11 --> S14[14 Tracking bar]
  S6 --> S15[15 Phone tasks]
  S7 --> S15
  S14 --> S15
  S12 --> S16[16 Tombstones, v]
  S16 --> CP{Checkpoint}
  S5 --> CP
  S15 --> CP
  CP --> J[Path J]
  CP --> P[Path P]
  CP --> Q[Path Q]
```

| # | Step | Score | Effort | You see it? | Depends on | Sessions |
|---|---|---|---|---|---|---|
| 1 | Decisions | — | — | — | — | 1 |
| 2 | CI evidence | 4 | S | No | 1 | ½ |
| 3 | Lint | 4 | S | No | 2 | ½ |
| 4 | Error gate | 3 | M | Diagnostics | 2 | 1 |
| 5 | Usage tally | 3 | S | Diagnostics | 4 | ½ |
| 6 | Search opens item | 5 | S | **Yes** | 4 | ½ |
| 7 | My list button | 5 | S | **Yes** | 4 | ½ |
| 8 | Requirements Doc | 3 | S | No | 2 | 1 |
| 9 | Staging + release | 5 | S | No | 2 | 1 |
| 10 | Extract sync | 2 | M | No | 3, 4 | ½ |
| 11 | One queue | 4 | M | Check | 8, 9, 10 | 1½ |
| 12 | Restore | 4.5 | M | **Yes** | 11 | 1½ |
| 13 | Sync status | 6 | S | **Yes** | 11 | ½ |
| 14 | Tracking bar | 3 | M | **Yes** | 11 | 1 |
| 15 | Phone tasks | — | S | Check | 6, 7, 14 | ½ |
| 16 | Tombstones, `v` | 3.2 | M–L | Check | 11, 12 | 1½ |
| CP | Checkpoint | — | — | Decision | 5, 15, 16 | 1 |

**In total:** about 14 owner sessions to the checkpoint. At 3–4 sessions a week, with the holidays in between, that lands in mid to late January.

---

## 5. Plan-level risks

1. **The holidays and a bursty pace delay the checkpoint.**
   - The dates are fixed: places resume on 10 January whatever happens.
   - If no checkpoint has been held by 31 January, hold a short review.
   - The work-in-progress limit stops half-finished sync work from piling up.
2. **Sync changes act on your real data, and the fake database is not the real runtime.**
   - Manual backups before step 11, with at least one kept outside the browser.
   - Staging from the branch for steps 11, 12 and 16.
   - Two-device checks.
   - A pre-restore backup.
3. **Until step 12 there is no in-app restore.**
   - No stored document is migrated before step 16, and "Copy backup" works throughout.
   - If something goes wrong in that window, the restore can be done by hand with Claude from your copied backup.
4. **Clock skew.** A device whose clock is fast can win a merge. This is documented and pinned by a test. A fix based on server time is deferred until it happens in practice.
5. **Step 16 is skipped when patience runs out.** The checkpoint cannot be held without it.
6. **The error gate finds many errors.** Allow each by its exact message and file an Issue; never allow a whole pattern.
7. **Old tabs.** A tab left open running old code can turn a tombstone into an empty entry. Step 16's test pins this. The fix is to reload; the sync status will show the problem if it persists.
