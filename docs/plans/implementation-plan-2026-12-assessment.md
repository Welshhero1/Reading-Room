# Independent assessment: The Reading Room implementation plan (December 2026)

> This assessed version 1 of the plan. The team responded, the consultant replied, and the consultant has signed off version 2 with reservations: see [the plan](implementation-plan-2026-12.md).

Assessed: `docs/plans/implementation-plan-2026-12.md`, against `docs/review-2026-12-17.md`, `docs/review-2026-12.md`, `CLAUDE.md`, the playbook, `docs/releases.md`, the git history since 1 December, and spot-checks of the code. 17 December 2026.

## 1. Executive summary

**Verdict: Approve with conditions.**

The plan picks the right top problem and the code supports its diagnosis. Its biggest flaws are in the order of the work, not in the content. As written, you would wait about three weeks for the one change you would really notice (tracking from the first page of a book), and about two months for "Up next" and tracking for your other media. A third of the plan is engineering polish that a one-person app doesn't need yet.

The three things you most need to know:

1. **The data-loss fix is real and urgent, but the plan changes your data before you can restore it.** Step 1.5 (a data migration) comes before 1.6 (Restore). Yet 1.5's own done-when requires the playbook's §7 migration checklist, which says "Backup taken **and restore checked**". The plan can't meet its own rule. Move a minimal Restore ahead of the sync changes.
2. **Too much invisible work comes first.** Nine steps run before the tracking bar (2.3), and it waits behind three steps (2.0 duplicates, 2.1 tokens, 2.2 sync status) that it doesn't need. After Phase 2, Phase 3 adds seven more steps you mostly won't see, and then Phase 4 adds a bundler and a full CSS migration before tracking reaches Screen. For a hobby app you use to enjoy media, that trade-off is wrong.
3. **Add a stop/go checkpoint after the data and core-journey work, with evidence of what you actually use.** The plan runs from Phase 0 to step 4.1 without ever asking whether the places, the Curator or the new journeys are used. It also has no rule for limiting work in progress or for weeks when you are away.

## 2. Spot-check of the plan's key factual claims

| Claim | Holds? | Evidence |
|---|---|---|
| A failed write is dropped (`31-journey-sync-ambience.js` ~62) | **Yes** | Line 61 does `delete SYNC.q[key]` before writing. Line 62 ends `.catch(()=>{})`. The job is gone, with no retry and no message. |
| `setOwned` is already wrapped (line 65) | **Yes** | `{ const _so=setOwned; setOwned=function(id,v){ _so(id,v); … syncPush(...) } }` |
| Deleted items come back on the first snapshot (line 79) | **Yes** | On `first`, any local journey item missing remotely is pushed back up rather than removed. |
| Notebooks bypass the queue (`11-notebooks.js:46`) | **Yes, but not silent** | Line 46 calls `nbDb.collection("notebooks").doc(n.id).set(...)` directly. However, `nbCall` (line 40) retries once on "unavailable" and shows a status message, so this is a consistency issue, not silent loss. The plan's wording ("bypass the queue") is accurate. The review's "silent" framing overstates it. |
| A block runs across the end of `40-worlds.js` into `41` | **Yes** | `40-worlds.js` ends mid-function (`// slow swell`) and `41-world-lights.js` opens with a bare `}`. Neither file parses on its own. |
| The tracking controls are on pages iii–iv (`10-reader.js` ~111) | **Yes** | The actions sit in `data-p="3"` (lines 112–120). Want/Reading/Finished are injected before the folio of `data-p="2"` by a wrapper (`31:29-30`), which puts them on the second spread. |
| Blocked requests log errors (`tests/helpers.js:56`) | **Yes** | Every request other than the page and Three.js is aborted (`route.abort()`), which makes the browser log "Failed to load resource". A zero-errors gate needs an allow-list. |

**Conclusion:** the technical diagnosis is sound and was measured rather than guessed.

## 3. Scorecard

| Area | Rating | Evidence |
|---|---|---|
| Strategic fit with your goal (enjoying and tracking media) | **Adequate** | The data safety and the two-tap tracking are on target. But media journeys for Music, Screen and Games (the gap the review calls out) only start at 5.2, after about 25 steps. |
| Prioritisation logic and scoring | **Weak** | The plan says "dependencies first, then score", but the real order is "phase first". 2.3 (score 10, V5) waits behind 2.0 (6), 2.1 (7) and 2.2 (7). The Phase 3 steps (7–8) all come before 5.2 (10) and 5.1 (10). Effort is never part of the score, so an L scoring 8 ranks above an S scoring 7. |
| Sequencing and dependencies | **Weak** | Several links in the diagram are artificial: 1.6→2.0, 2.0→2.1, 2.4→3.1, 2.4→3.2, 3.7→4.2a→4.3→5.2, and 4.6b→5.3. Restore comes after the migration (see §1). |
| Sizing and realism of the timeline | **Adequate** | Sizes are sensible per step. The pace assumption of "one reviewed PR per working day" doesn't match the history either way. Delivery is bursty: 28 merges on 13 Dec, 14 on 12 Dec, then nothing on 8–10 and 15–16 Dec. The plan should be counted in sessions, not weeks. |
| Risk management (data safety) | **Adequate** | Strong points: backups, staging with its own database, written two-device pass criteria (a)–(e), and characterisation tests first. Gaps: restore comes too late; the persisted retry queue could replay a stale write over a newer one from another device; no test runs an old open tab against new tombstones; tombstones are never purged. |
| Testability and definition of done | **Strong** | Almost every step has a failing test first, a measurable done-when and REQ ids. The weak spot is "use it for a day", which has no pass condition. |
| Owner workload and review burden | **Weak** | I count about 30 hands-on owner actions (3 decisions, branch protection, backups on every device, creating the staging artifact, watching a rollback, 2 two-device checks, a restore round trip, 4 approvals of mock-ups or wording, an hour of questions, image approval, about 9 "use it for a day") plus about 36 merges. Staging doubles the publishes for every visible step. |
| Scope control | **Adequate** | It has a good "deliberately deferred" table. But it keeps over-built items in: CSV export, esbuild in two steps, a full token migration (L), data moved to JSON (L), visual baselines, and a phone project (L). |
| Value delivery cadence | **Weak** | First visible change: 1.3 (search opens the item), about step 8. Tracking bar: step 15, about 3 weeks in. Up next: second to last of Phases 4–5, about 9–10 weeks in. |

## 4. Strengths

- It fixes the right first problem. Silent data loss is confirmed in the code and gets the top score (1.4 and 1.5, both 12).
- The objections table is honest. It shows the reviewers changed each other's minds, with reasons.
- The sync work is test-first: the current behaviour is pinned (1.1), the known bad cases are marked, and the fake database gains `fail` and `delayMs`.
- The two-device check has written pass criteria, which turns your manual check into a real test.
- The zero-errors gate is designed so it won't fail on day one (record, allow-list, then enforce).
- The lint ratchet costs about 2 hours and stops new "vNN" layers, the main source of debt.
- The Up next ranking rule is specific and testable.

## 5. Weaknesses and risks, most important first

**5.1 Restore comes after the data migration.** 1.5 adds tombstones and a `v` field and migrates stored documents. 1.6 adds Restore. Before 1.4 you are asked to "Copy backup on every device", but at that point the app has no way to load a backup. The playbook checklist that 1.5 must tick requires "restore checked". *Fix:* split 1.6. Put a JSON-only Restore with validation and preview (1.6a) before 1.4. Leave export to later, or drop it.

**5.2 About 3.5 weeks of mostly invisible work before the core journey improves.** Before 2.3, eight of the fourteen steps change nothing you can see. In a hobby app, motivation is the scarcest resource, and the history shows energy goes where visible change is. *Fix:* order the work as safety (1.6a, 1.4) → visible win (1.3, 2.3) → the rest of the safety work (1.5). The tracking bar writes through the same `setJourney` as today, so once 1.4 lands it adds no new risk.

**5.3 The scoring rationalises an order that was already chosen.** For example:
- 1.3 scores 7 but jumps ahead of 1.4 (12). That's justified as "a staging trial", which is a reason, not a score.
- 2.0 (6) depends on 1.6 for no stated reason; removing duplicates touches no data code.
- 0.1 gets E5 and 0.2 gets E5. Most Phase 0 steps score E5, which inflates them.
- E ("enables later work") double-counts what the dependency rule already handles.
- Phase 3, at 7–8, outranks 5.1, 5.2 and 5.6, which are worth more to you.

*Fix:* score value ÷ effort (S=1, M=2, L=3) within the real dependencies, and drop E. Re-sort, and accept the outcome or record why you are overriding it.

**5.4 Artificial dependencies hide quick wins.**
- 5.2 (item state for any medium) is generalised from `05-book-state.js`, a pure file. It doesn't need esbuild (4.2a/b) or one sync listener (4.3).
- 5.3 doesn't need the full token migration (4.6b, L). The starter tokens from 2.1 are enough.
- Up next (5.6) is gated on Screen tracking (5.3). But the 14 Dec release log shows that "Reading now / Listening / Watching / Playing" already go into the journey for every room, so an Up next over Want items is already possible.

*Fix:* redraw the diagram with only the dependencies that exist in the code, and say why each one is needed.

**5.5 Over-engineered for a single user.**
- esbuild in two steps, plus modules: the stated benefit is cleaner code, not anything you see. Defer it until a concrete need appears.
- 4.6b full token migration (L) and 4.7 data to JSON (L): long tasks with no user value. Do them only if the page size budget forces them.
- CSV export: nice to have, and you can produce a CSV from the JSON on request. Make it a Could.
- Visual baselines over a WebGL page are flaky. Limit them to 2D drawers, or defer them.
- Staging is worth it for the sync steps only. For pure-interface steps it doubles the publishing work. Make staging compulsory for data steps and optional for the rest.
- The ratchet: keep it. It's cheap and well aimed.

**5.6 "Pause new places" won't hold as written.** On 13 Dec there were 77 commits and 28 merges, and four places arrived in two days. The pause rests on willpower, and the plan stretches the review's "about two weeks" to "until Phase 2 exits" (about 3.5 weeks at the plan's pace). *Fix:*
- Time-box the pause to a fixed date.
- Keep a visible "places parking lot" of Issues so ideas aren't lost.
- Allow at most one small place slice in any week where the safety steps are done.

**5.7 Nothing measures whether you use the features.** There are four places, a Curator and several drawers, and no evidence of use. *Fix:*
- Add a local, private usage tally to Diagnostics: opens per place, tracking actions per week. No network is needed.
- Review it at a checkpoint after Phase 2, and use it to decide whether Phases 3–5 or more places come next.

**5.8 No limit on work in progress and no plan for absences.** The history shows parallel branches merged into each other (several "Merge remote-tracking branch 'origin/main' into …" commits). The plan also assigns ids at merge and renumbers on rebase, which is a sign of the same problem. *Fix:*
- At most 2 open pull requests, and at most 1 touching sync.
- When you're away, Claude only does no-publish work (tests, lint, docs). Nothing waits half-done on your data.

**5.9 Sync design risks not covered by tests.**
- (a) A retry queue saved in browser storage can replay an old write after another device has written a newer one. 1.4 must compare `upd` before writing, or have the merge win on the newest value.
- (b) An old tab still open on your phone will read tombstone documents with older code. The reader turns them into entries with an empty status.
- (c) Tombstones grow without limit.

*Fix:* add tests for (a) and (b), and a rule to purge tombstones older than 90 days.

**5.10 Staging versus "publish only from `main`" is unclear.** 1.4 says "publish to staging, run the check, then publish live". If staging is published from `main` after the merge, a failed check leaves `main` broken. *Fix:* state it explicitly: staging publishes from the pull request branch, and live publishes only from `main`.

**5.11 The cost of Claude calls and AI quality are absent.** Three places call Claude weekly or on demand. Two releases still list the "real-Claude check: to be done by the owner". AI evaluations have been deferred twice (in the 12 Dec review as item 7, and again here). *Fix:*
- Add one S step after 4.4: a 20-prompt manual evaluation sheet.
- Add a note on token use per feature.

## 6. Recommended changes to the plan

1. **Must.** Move a JSON Restore with validation, preview and a backup first (1.6a) before 1.4. Defer CSV export.
2. **Must.** Reorder so that, after the queue fix (1.4), the tracking bar (2.3) and search-opens-item (1.3) ship next. Remove its dependency on 2.0, 2.1 and 2.2.
3. **Must.** Add a stop/go checkpoint after the core journey, with a local usage tally, before committing to Phases 3–5 or more places.
4. **Must.** Add tests for replaying a stale retry, a mixed old/new client against tombstones, and the upd comparison in 1.4.
5. **Must.** State that staging publishes from the pull request branch and live only from `main`. Make staging compulsory for data steps only.
6. **Should.** Redraw the dependency diagram with real dependencies only. Unhook 5.2 from 4.2a/4.2b/4.3, 5.3 from 4.6b, and 5.6 from 5.3.
7. **Should.** Rescore by value ÷ effort and drop E, or record each override.
8. **Should.** Time-box the places pause to a fixed date and keep a parking lot of Issues.
9. **Should.** Set a work-in-progress limit (2 open PRs, 1 touching sync) and an "owner away" rule.
10. **Should.** Spread Phase 3 out: each feature PR adds tests for the Musts it touches, instead of a 1.5-week block of backfill.
11. **Should.** Count the timeline in owner sessions and give a "first thing you'll notice" date for each phase.
12. **Could.** Defer esbuild/modules (4.2a/b), the full token migration (4.6b), data to JSON (4.7) and visual baselines until a concrete trigger appears (the page passes 1.5 MB, or a defect class repeats).
13. **Could.** Add a tombstone purge rule, and a short evaluation sheet and cost note for the Curator.
14. **Could.** Define "use it for a day" as three named tasks with a pass/fail.

## 7. Questions to ask before approving

1. If 1.5 went wrong on my real account tomorrow, how exactly would I get my data back, and has that been tried?
2. Which steps would I actually notice, and on what date, if I review one session a week?
3. Why does Screen tracking need a bundler, one sync listener and a full CSS migration first?
4. What happens to a write that is retried after my other device has changed the same item?
5. How will we know whether I use the Harbour, Threads and Exhibitions, and should that decide what comes next?
6. What is the most work in progress you will have at once, and what do you do when I'm away for a week?
7. When does the pause on new places end, as a date?
8. What do the Curator features cost in usage, and when will their answers be checked against the real model?

## 8. Alternative leaner sequence

This keeps the plan's content but reorders it around safety-then-visible value, with a checkpoint. It is about 16 PRs before the checkpoint, against 23 before 3.7 in the plan.

| # | Step (plan id) | Why here | You see a change? |
|---|---|---|---|
| 1 | D1 decisions, with a dated places pause, and branch protection | Unblocks everything | No |
| 2 | 0.2 CI traces · 0.4 lint and the 40/41 fix | Cheap guard-rails | No |
| 3 | **1.6a JSON Restore** (validate, preview, backup first) | A backup you can restore before touching sync | **Yes** |
| 4 | 0.3 error reporter and gate | The sync tests must see failures | Count in Diagnostics |
| 5 | 1.1 extract sync rules · 1.2 staging (data steps only) | Small, tested sync diffs | No |
| 6 | 1.4 one queue, retry, upd check, stale-replay test | Stops the most frequent loss | No |
| 7 | **1.3 search opens item · 2.3 tracking bar** | The biggest everyday gain | **Yes** |
| 8 | 1.5 tombstones, `v`, mixed-client test, REQ-067 check | Stops resurrection, on staging first | No |
| 9 | **2.2 sync status · 2.4 list button and menus** | Confidence and reach | **Yes** |
| 10 | Usage tally, then a **checkpoint** after two weeks of use | Decide on journeys, places or polish | Diagnostics |
| 11 | 5.1 journeys doc → 5.2 item state (no bundler) → **5.6 Up next** | Core goal across media | **Yes** |
| 12 | **5.3 / 5.4 Screen tracking and progress**, then other media | Core goal | **Yes** |
| 13 | Ongoing: 3.x tests added per feature, 3.5 accessibility, 3.6 phone fixes | Quality alongside value | Some |
| — | Deferred until triggered: 4.2a/b, 4.6b, 4.7, 3.7, CSV, 4.1 | No user value yet | — |
