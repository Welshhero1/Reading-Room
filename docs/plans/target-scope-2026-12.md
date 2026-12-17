# Target scope of the implementation plan: requirements and architecture

17 December 2026. This answers one question: when the [implementation plan](implementation-plan-2026-12.md) is done, what will The Reading Room be, and how does that compare with today?

## How to read this

Every item is placed in one of five columns:
- **Now:** true today, from the code, the tests (188 passing) and `docs/requirements.md`.
- **By the checkpoint:** delivered by steps 1–16. Committed.
- **After the checkpoint:** delivered on Path J (journeys), P (places) or Q (quality). Conditional: you choose the path at the checkpoint.
- **On a trigger:** deferred until a named event happens.
- **Not in the plan:** nothing schedules it. These are gaps I found while checking the plan against the requirements.

The requirement-by-requirement cross-reference is generated from `docs/requirements.md` and the test names, and is in the appendix.

## 1. The target in one page

**Target product: by the checkpoint (committed)**
- **Data you can trust.**
  - Saves are never lost silently.
  - A deleted item stays deleted on every device.
  - Stored data carries a version number.
  - There is a backup before any migration.
  - You can restore a backup.
  - You can see whether your changes are saved.
- **Finding and tracking are quick.**
  - A search result opens the item.
  - Want / Reading / Finished and the stars are on the first page of a book.
  - My list is one tap away.
  - All three are proven by phone tasks.
- **Errors are visible:** they are counted in Diagnostics, and tests fail on any that are unexpected.
- **Evidence for decisions:** a private usage tally.

**Target product: after the checkpoint (if you choose Path J)**
- Status, rating and note for Screen, then Music and Games.
- Progress within an item (season, episode).
- "Up next" across rooms.
- Search across all rooms.
- A checked sheet of Curator answers, plus a cost note.

**Target architecture**
- Still **one HTML file built by concatenation**. The plan doesn't move to ES modules, a bundler or JSON data unless a trigger fires.
- **Three things change inside it:**
  - **Sync:** a pure rules file, plus one write queue with retry, timestamps, tombstones and a version number.
  - **Errors:** one reporter.
  - **Release:** staging, a release script, a size budget and a rollback runbook.
- **CI guard-rails stop the debt growing.** Wrapped functions, globals, empty catches, raw styles and untested Musts may only go down. They are not paid off, only contained.

The plan is therefore a **"make it safe, make it quick, then decide"** plan. It is not a rebuild. The target architecture that the 12 December review proposed (ES modules, one Claude client, data as JSON, no wrapped layers) is deliberately **not** the plan's target. It becomes the target only if a trigger shows it is needed.

## 2. Requirements: by capability

| Capability | Requirements | Now | By the checkpoint | After the checkpoint | Not in the plan |
|---|---|---|---|---|---|
| **Rooms and navigation** | REQ-001–011 | Implemented, but **0 of 11 tested** | REQ-010 (search, keyboard), step 6 | Some Musts may get tests when a feature touches them | **REQ-001–007 and REQ-011 (no-3D fallback): no step tests them** |
| **Collection and data integrity** | REQ-012–025 | 11 of 14 implemented; 8 tested | — | — | **REQ-021 and REQ-022 (Must) and REQ-023: pure data checks, cheap, unscheduled** |
| **Find and track (books)** | REQ-026–041, 072–108 | Implemented. Tracking takes about 4 interactions. Book states fully tested; reader rows 0 of 16 tested | Tracking bar (REQ-026/027/029/031), step 14; My list button, step 7; three phone tasks, step 15 | — | REQ-028 (Owned toggle, Must) is untested |
| **Tracking for Music, Screen, Games** | Not specified (only search and watch links) | Want / Reading / Done exist in every room. No rating, note or progress | — | **Path J:** J2 design, J3 item state, J5–J6 Screen, then Music and Games | — |
| **What next** | REQ-141 (On the go), 034, 049 | "On the go" and Surprise me exist; no single "Up next" | — | **Path J, J4: Up next** (ranked by `since`) | — |
| **Search across rooms** | — | One room at a time | — | **Path J, J7** | — |
| **Curator / Librarian (AI)** | REQ-042–049, 101–107, Threads, Exhibitions | Places and Music Curator tested with a stand-in. Librarian (REQ-042–049) 0 tested. Four different reply parsers. Answer quality never checked | — | J5: parser tests + one Claude client, *if* Screen uses Claude. J8: evaluation sheet + cost note | Librarian behaviour tests; privacy of what goes into prompts |
| **Animation, ambience, performance** | REQ-050–060 | 0 of 10 tested. Draw-call and light budgets (REQ-058–059) "Not found" | Page size budget, step 9 | — | **REQ-051 reduced motion (Must), REQ-055 sound (Must), REQ-058–060 budgets** |
| **Data, storage, sync** | REQ-061–067, 085, 089 | **0 of 7 in this section tested.** Writes dropped, deleted items return, no versions, two-device sync never exercised | **Fully covered:** steps 10, 11, 12, 13, 16, with the REQ-067 two-device check | One `state` listener only on a trigger | Clock skew: a documented limitation |
| **Owning your data** | Backup (not specified) | Copy backup only | **Restore**, step 12 | CSV export if you ask | — |
| **Places** | REQ-109–172 | **All implemented and tested** | Paused until 10 January | Path P: shared header, then one place at a time | — |
| **Accessibility** | Per place (REQ-169); no app-wide requirement | Focus rings, roles and reduced motion mostly good. No landmarks; canvas focus invisible | 44 px for every new control | Path Q2: landmarks, focus, `inert`, axe | **An app-wide accessibility requirement (WCAG level)** |
| **Phone** | REQ-027, 107, per place | 51 targets under 44 px | New controls ≥ 44 px; phone tasks | Path Q3: phone project, remaining targets | — |
| **Errors and resilience** | REQ-070 | 217 empty catches; no reporter | Reporter and gate, step 4 (REQ-070) | — | Other ~200 catches: only the ratchet |
| **Privacy** | None | Not specified | Usage-tally privacy rules, step 5 | — | **What personal data goes into Claude prompts** |
| **Requirements governance** | — | 72% Must; no acceptance criteria; stale status column | Criteria column, Must definition, generated status, untested-Must gate (step 8) | Re-rank at the checkpoint | **The "Quality" section from the review** (budgets, WCAG, a Claude/database-unavailable rule, privacy); the header link to the old specification |

### The numbers (155 requirements)

| | Count |
|---|---|
| Met now (implemented and tested) | 88 |
| Covered explicitly by a plan step | 20 |
| Neither: implemented and untested, or not implemented | 47 |
| … of which **Must** | **13**: REQ-001–007, 011, 021, 022, 028, 051, 055 |

When version 1 became version 2, the separate testing block (version 1's steps 3.3 and 3.4) was replaced by a rule: "each feature adds tests for the Musts it touches, and the untested-Must count may only fall". That rule only *stops the count rising*. The 13 Musts above cover navigation, the no-3D fallback, data integrity, Owned, reduced motion and sound. No feature in the plan touches them, so **as written they would stay untested after the plan finishes**.

## 3. Architecture: now, and the target the plan reaches

| Concern | Now | By the checkpoint | After the checkpoint, or on a trigger | Review's long-term target: reached? |
|---|---|---|---|---|
| **Build** | 52 files joined into one classic script; 1.45 MB | Unchanged | esbuild **minify-only** if the page passes 1.5 MB | ES modules + esbuild: **no**, only on a trigger (a defect class that keeps repeating) |
| **Code shape** | 958 globals; 106 wrapped functions (`update` ×13); a block split across 40/41; 2 duplicate definitions | Split fixed. **Ratchet:** counts can only fall. No new raw styles | Path Q4 removes duplicates. Unwrapping (`update`, `addToBook`, `renderPages`) on a trigger | Unwrapped layers, event bus: **no**, contained not removed |
| **Errors** | 310 try/catch, 217 empty; no global handler | `reportError` + global handlers + count in Diagnostics; catches converted in 31 and 60; tests fail on unexpected errors | The rest fall through the ratchet | **Yes**, for visibility |
| **Sync** | Five `state` listeners; failed writes dropped; deleted items come back; no version; notebooks and additions write directly | **Pure `05b-sync-rules.js`**; one write queue with retry and timestamps, persisted; notebooks and additions inside it; tombstones; `v:1`; backup before migrating; status shown | One `state` listener (4.3) on a trigger; tombstone purge on a trigger | Data safety **yes**; one listener only on a trigger |
| **Storage** | Browser keys, no version; Copy backup only | Versioned documents; pre-migration and pre-restore backups; Restore | CSV on request | **Yes** |
| **Claude calls** | Four ad-hoc parsers; "insight" code copied four times; one strict parser untested | — | J5: parser tests + one `ask(prompt, schema)` client, *only if Screen uses Claude* | One client: **conditional** |
| **Data** | 459 KB of data in JS files | Unchanged | Data as JSON **dropped** (it saves nothing while inlined) | **No**, by decision |
| **Styles** | 17 tokens; 219 colours, 39 font sizes, 24 z-indexes | Ratchet on raw values; starter tokens (z-layers, 44 px tap, colours) with the tracking bar | Full migration on a trigger; shared place header in Path P | Partly |
| **Places** | Registry + `openItemAnywhere` (the good pattern) | Used by "search opens item" | Shared header (P1) | Already there |
| **Rooms and runtime** | Changing room reloads the page; 6 pollers run all session; 3D cleanup good in places | — | — | **Not in the plan** (version 1 listed it as deferred; version 2 dropped it without a trigger) |
| **Release** | Manual publish straight to live; sha checked by hand | **Staging** from the branch; `release.sh` (sha, size budget, live check, log row); rollback runbook tried once | — | **Yes** |
| **CI** | Tests in 3 shards; almost no failure evidence | Reports, traces, screenshots; nightly date test; shape lint; untested-Must gate | — | **Yes** |
| **Tests** | 188; the stand-in database never fails; no phone project, visual, axe or performance tests | Stand-in database can fail, write remotely and run two devices; `sync.spec`; phone tasks E2E | Path Q: phone project, axe. Visual baselines (DOM crops) on a trigger | Partly; **performance budgets not in the plan** |
| **Supply chain** | Three.js from cdnjs without an integrity hash | — | Integrity hash on a trigger | On a trigger |

## 4. What this means

1. **By the checkpoint, the plan fully delivers two things:** safe data and quick tracking. They are the two biggest problems the review found, and every part of each has a step.
2. **Your stated goal, consuming media across books, music, screen and games, is met only on Path J.** It is conditional, so if you want it guaranteed, choose Path J at the checkpoint now.
3. **The architecture is contained, not rebuilt.** That is a deliberate, agreed choice for a one-person app. But you should know the end state still has 958 globals and 106 wrapped functions. The ratchet only makes sure those numbers never rise.
4. **Gaps the plan doesn't schedule** (found while writing this; none of the agents raised them in round 3):
   - **13 untested Musts** (navigation, the no-3D fallback, data checks, Owned, reduced motion, sound). Suggested fix: one or two small test-only steps before the checkpoint. REQ-021, 022 and 023 are pure data checks (S); REQ-001–007, 011, 028, 051 and 055 are end-to-end (M).
   - **Performance budgets REQ-058–060.** Version 1 had a `perf.spec`; version 2 lost it. Suggested fix: add it to Path Q3, or as an S step.
   - **The "Quality" section of the requirements.** WCAG level, performance budgets, a rule for when Claude or the database is unavailable, and privacy in prompts. Version 1 had it in 3.1; version 2's step 8 kept only the column and the Must definition. Suggested fix: add it to the checkpoint's re-rank session.
   - **Changing room reloads the page, and 6 pollers run all session.** These are no longer listed anywhere. Suggested fix: add them to the deferred table with a trigger, such as "a phone battery or heat complaint".
   - **The header link to the old claude.ai specification.** Suggested fix: one line in step 8.

## Appendix: cross-reference for every requirement

Generated from `docs/requirements.md` (sections, priority, the "Status in code" column) and the REQ ids named in `tests/`. "Covered by the plan" is the plan step that names the requirement.
- "Not scheduled" means that only the untested-Must gate and the checkpoint re-rank touch it.
- "Not in plan" marks a gap listed in section 4.

| ID | Area | Pri | In code now | Tested now | Covered by the plan |
|---|---|---|---|---|---|
| REQ-001 | Room and navigation | Must | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-002 | Room and navigation | Must | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-003 | Room and navigation | Must | Partly | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-004 | Room and navigation | Must | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-005 | Room and navigation | Must | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-006 | Room and navigation | Must | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-007 | Room and navigation | Must | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-008 | Room and navigation | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-009 | Room and navigation | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-010 | Room and navigation | Must | Yes | No | Step 6 |
| REQ-011 | Room and navigation | Must | Yes | No | **Not in plan** |
| REQ-012 | The collection and data integrity | Must | Yes | Yes | Already met |
| REQ-013 | The collection and data integrity | Must | Yes | Yes | Already met |
| REQ-014 | The collection and data integrity | Must | Yes | Yes | Already met |
| REQ-015 | The collection and data integrity | Must | Yes | Yes | Already met |
| REQ-016 | The collection and data integrity | Should | Partly | Yes | Already met |
| REQ-017 | The collection and data integrity | Must | Yes | Yes | Already met |
| REQ-018 | The collection and data integrity | Must | Yes | Yes | Already met |
| REQ-019 | The collection and data integrity | Must | Yes | Yes | Step 2 (moves to nightly) |
| REQ-020 | The collection and data integrity | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-021 | The collection and data integrity | Must | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-022 | The collection and data integrity | Must | Partly | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-023 | The collection and data integrity | Should | No | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-024 | The collection and data integrity | Could | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-025 | The collection and data integrity | Could | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-026 | Reader, lists, journey | Must | Yes | No | Step 14 |
| REQ-027 | Reader, lists, journey | Should | Yes | No | Step 14 |
| REQ-028 | Reader, lists, journey | Must | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-029 | Reader, lists, journey | Must | Yes | No | Step 14 (reworded) |
| REQ-030 | Reader, lists, journey | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-031 | Reader, lists, journey | Must | Yes | No | Step 14 |
| REQ-032 | Reader, lists, journey | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-033 | Reader, lists, journey | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-034 | Reader, lists, journey | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-035 | Reader, lists, journey | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-036 | Reader, lists, journey | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-037 | Reader, lists, journey | Could | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-038 | Reader, lists, journey | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-039 | Reader, lists, journey | Could | Changed | No | Checkpoint: close (removed) |
| REQ-040 | Reader, lists, journey | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-041 | Reader, lists, journey | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-042 | The librarian and hologram | Must | Yes | No | Path J, step J8 (evaluation sheet) |
| REQ-043 | The librarian and hologram | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-044 | The librarian and hologram | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-045 | The librarian and hologram | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-046 | The librarian and hologram | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-047 | The librarian and hologram | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-048 | The librarian and hologram | Could | Partly | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-049 | The librarian and hologram | Could | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-050 | The librarian and hologram | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-051 | Animation, ambience and performance | Must | Yes | No | **Not in plan** |
| REQ-052 | Animation, ambience and performance | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-053 | Animation, ambience and performance | Should | Changed | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-054 | Animation, ambience and performance | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-055 | Animation, ambience and performance | Must | Yes | No | **Not in plan** |
| REQ-056 | Animation, ambience and performance | Could | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-057 | Animation, ambience and performance | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-058 | Animation, ambience and performance | Should | No | No | **Not in plan** |
| REQ-059 | Animation, ambience and performance | Should | No | No | **Not in plan** |
| REQ-060 | Animation, ambience and performance | Should | Partly | No | **Not in plan** |
| REQ-061 | Data, storage and sync | Must | Yes | No | Steps 11, 12 (storage keys rewritten) |
| REQ-062 | Data, storage and sync | Must | Yes | No | Steps 10, 11 |
| REQ-063 | Data, storage and sync | Must | Yes | No | Step 16 |
| REQ-064 | Data, storage and sync | Must | Yes | No | Steps 10, 16 |
| REQ-065 | Data, storage and sync | Should | Yes | No | Steps 10, 11 |
| REQ-066 | Data, storage and sync | Must | Yes | No | Steps 10, 11 |
| REQ-067 | Data, storage and sync | Must | No | No | Step 16 (two-device check) |
| REQ-068 | Build and architecture | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-069 | Build and architecture | Should | Yes | No | Not scheduled (only the untested-Must count and re-rank) |
| REQ-070 | Build and architecture | Should | Yes | No | Step 4 |
| REQ-078 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-087 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-088 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-072 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-085 | Book states in the galaxy | Must | Partly | Yes | Steps 11, 16 |
| REQ-089 | Book states in the galaxy | Must | Yes | Yes | Step 16 |
| REQ-090 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-091 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-092 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-093 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-094 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-095 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-096 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-097 | Book states in the galaxy | Should | Yes | Yes | Already met |
| REQ-098 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-099 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-100 | Book states in the galaxy | Must | Changed | No | Checkpoint: close (superseded) |
| REQ-101 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-102 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-103 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-104 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-105 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-106 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-107 | Book states in the galaxy | Should | Yes | Yes | Already met |
| REQ-108 | Book states in the galaxy | Must | Yes | Yes | Already met |
| REQ-109 | Places foundation | Must | Yes | Yes | Already met |
| REQ-110 | Places foundation | Must | Yes | Yes | Already met |
| REQ-111 | Places foundation | Must | Yes | Yes | Already met |
| REQ-112 | Places foundation | Must | Yes | Yes | Already met |
| REQ-113 | Places foundation | Must | Yes | Yes | Already met |
| REQ-114 | Places foundation | Must | Yes | Yes | Already met |
| REQ-115 | Places foundation | Must | Yes | Yes | Already met |
| REQ-120 | The Island | Must | Yes | Yes | Already met |
| REQ-121 | The Island | Must | Yes | Yes | Already met |
| REQ-122 | The Island | Must | Yes | Yes | Already met |
| REQ-123 | The Island | Must | Yes | Yes | Already met |
| REQ-124 | The Island | Must | Yes | Yes | Already met |
| REQ-125 | The Island | Must | Yes | Yes | Already met |
| REQ-126 | The Island | Must | Yes | Yes | Already met |
| REQ-127 | The Island | Must | Yes | Yes | Already met |
| REQ-128 | The Island | Must | Yes | Yes | Already met |
| REQ-129 | The Island | Must | Yes | Yes | Already met |
| REQ-130 | The Island | Must | Yes | Yes | Already met |
| REQ-131 | The Island | Must | Yes | Yes | Already met |
| REQ-132 | The Island | Must | Yes | Yes | Already met |
| REQ-133 | The Island | Must | Yes | Yes | Already met |
| REQ-134 | The Island | Must | Yes | Yes | Already met |
| REQ-135 | The Island | Must | Yes | Yes | Already met |
| REQ-136 | The Island | Should | Yes | Yes | Already met |
| REQ-137 | The Island | Must | Yes | Yes | Already met |
| REQ-138 | The Island | Must | Yes | Yes | Already met |
| REQ-139 | The Island | Must | Yes | Yes | Already met |
| REQ-140 | The Atrium | Must | Yes | Yes | Already met |
| REQ-141 | The Atrium | Must | Yes | Yes | Path J, step J4 (Up next beside it) |
| REQ-142 | The Atrium | Must | Yes | Yes | Already met |
| REQ-143 | The Atrium | Should | Yes | Yes | Already met |
| REQ-144 | The Atrium | Must | Yes | Yes | Already met |
| REQ-145 | The Atrium | Must | Yes | Yes | Already met |
| REQ-146 | The Atrium | Must | Yes | Yes | Already met |
| REQ-147 | The Atrium | Must | Yes | Yes | Already met |
| REQ-148 | The Atrium | Must | Yes | Yes | Already met |
| REQ-149 | The Atrium | Must | Yes | Yes | Already met |
| REQ-170 | The Atrium | Must | Yes | Yes | Already met |
| REQ-171 | The Atrium | Must | Yes | Yes | Already met |
| REQ-172 | The Atrium | Must | Yes | Yes | Already met |
| REQ-150 | Threads | Must | Yes | Yes | Already met |
| REQ-151 | Threads | Must | Yes | Yes | Already met |
| REQ-152 | Threads | Must | Yes | Yes | Already met |
| REQ-153 | Threads | Must | Yes | Yes | Already met |
| REQ-154 | Threads | Must | Yes | Yes | Already met |
| REQ-155 | Threads | Must | Yes | Yes | Already met |
| REQ-156 | Threads | Must | Yes | Yes | Already met |
| REQ-157 | Threads | Must | Yes | Yes | Already met |
| REQ-158 | Threads | Should | Yes | Yes | Already met |
| REQ-159 | Threads | Must | Yes | Yes | Already met |
| REQ-160 | Exhibitions | Must | Yes | Yes | Already met |
| REQ-161 | Exhibitions | Must | Yes | Yes | Already met |
| REQ-162 | Exhibitions | Must | Yes | Yes | Already met |
| REQ-163 | Exhibitions | Must | Yes | Yes | Already met |
| REQ-164 | Exhibitions | Must | Yes | Yes | Already met |
| REQ-165 | Exhibitions | Must | Yes | Yes | Already met |
| REQ-166 | Exhibitions | Must | Yes | Yes | Already met |
| REQ-167 | Exhibitions | Must | Yes | Yes | Already met |
| REQ-168 | Exhibitions | Must | Yes | Yes | Already met |
| REQ-169 | Exhibitions | Must | Yes | Yes | Already met |
