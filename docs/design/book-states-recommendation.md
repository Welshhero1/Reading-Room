# Book states: design, development and test recommendation

7 Dec 2026. Combines two independent reviews:
[the code and UX audit](book-states-audit.md) and [the requirements review](book-states-requirements-review.md).
Key findings were re-checked in the code before this was written.

## The problem in one paragraph

Each book carries **five separate kinds of personal state**: owned (★ Yours), the reading list, reading status (want / reading / finished, plus rating and note), taste (like / not for me) and hidden. They are stored separately, set from different screens under different names, and shown in the galaxy by only two signals: **gold** for owned and **orbit** for "reading now". So a book can be yours and on your list yet still orbit, with nothing on its card saying why. The specification never described the galaxy or taste, so each feature invented its own rules.

## What the reviews found

| # | Finding | Kind | Evidence |
|---|---|---|---|
| 1 | Orbit means only "Reading now"; the card never says so | Design | `70-constellation.js:68` |
| 2 | The galaxy reads states once when it opens and never refreshes, so it can disagree with the shelf and reader | **Bug** | `70-constellation.js:68`; no refresh calls in `31-…`, `60-…` |
| 3 | No way to stop "reading" from the galaxy card (only Resume / Finished) | Gap | `70-constellation.js:214` |
| 4 | "Finished" in the galaxy saves no date, so those books are missing from yearly counts | **Bug** | `70-constellation.js:223` vs `31-journey-sync-ambience.js:28` |
| 5 | Same idea, different words: "Start reading" / "Reading now"; "My list" / "Want to read"; Yours / Golden / Mark as mine / In my collection | Consistency | audit §3 |
| 6 | "On the shelf" means *fly to its place*, while "shelf" elsewhere means *owned* | Confusing label | `70:216`, `12-drawers.js:38` |
| 7 | Reader labels say "read" in every room; the galaxy uses each room's own verbs | Consistency | `31:19`, `43-soundscapes.js:56` |
| 8 | List and reading status sync by different rules | Risk | requirements review §2 |
| 9 | Co-Existence (`f_coexist`, 2026) and Co-Intelligence (`coint`, 2024): same author, similar title, same gold look | Explains the report | `00-books-data.js:7, 649` |

## Recommended model: three states, one meaning each

| State | Values | Shown in the galaxy as | Set from |
|---|---|---|---|
| **Yours** | yes / no | Gold star | ★ toggle on every surface |
| **Journey** | none · Want · Reading · Finished (+ optional rating and note) | Reading = orbit; Finished = calm outer ring; Want = small halo; none = home system | One three-way control on every surface; tapping the current value clears it |
| **Taste** | none · Liked · Not for me | Not in the galaxy (it steers the Curator) | Reader only |

- **The reading list stops being a separate store.** "My list" becomes a view of Want + Reading. Existing list items with no status become Want (one-off migration, nothing lost).
- **"On the shelf" becomes "Find on shelf"**: it is a place, not a state.
- **One word set, per room:** Want to read / listen / watch / play · Reading / Listening / Watching / Playing now · Finished · Yours.
- **The card header states the journey**, e.g. `ROBOTS · 154 · ★ YOURS · READING NOW`, so the reason for an orbit is always visible.

## Development plan: three small pull requests

| PR | Scope | Why this order |
|---|---|---|
| **A. Fix the two bugs** | One function sets every state and announces the change; the galaxy listens and updates stars, orbits and the card live. Finished always records a date. | Wrong behaviour today and small; it also creates the single setter that B and C build on. |
| **B. Unify the model** | Move state rules into a new pure file `src/js/05-book-state.js` (no 3D, no DOM). Merge the list into Journey with migration. Same sync rule for all states (newest change wins). | Makes the logic unit-testable, and protects saved data before any visible change. |
| **C. Redesign the controls** | Galaxy card: Read more · [Want │ Reading │ Finished] · ★ Yours · Find on shelf. The same control and words in the reader and drawer. Galaxy visuals for Want and Finished. | Visible change, reviewed with screenshots once the foundations are tested. |

**How the agents should work.** The code is one shared script, and A, B and C touch the same functions, so **one agent works on them in sequence**. Parallel agents would collide. Helpers run alongside only on independent work: drafting test data, writing course Module 7, and reviewing each PR's diff (`/code-review`) before you see it.

## Test plan

| Level | What | REQ |
|---|---|---|
| **Unit** (`05-book-state.js` in a Node sandbox) | Every transition: set, change, clear; Finished always gets a date; list migration keeps every item; newest change wins when two devices disagree | New REQ-071 onwards |
| **E2E** (Playwright) | **Regression for this report:** mark Yours + add to list → the star does **not** orbit; set Reading on the card → it orbits **without reopening the galaxy**; clear it → it returns home; labels identical on card, reader and drawer | REQ-078 and others |
| **Visual** | Screenshot of the card and the galaxy in each state, compared with an approved image | New |
| **Manual** | Two-device sync (needs the live account database): change on one device and see it on the other within a minute, for add, change and remove | REQ on sync |

Two pieces of test tooling are needed and are part of PR A:
1. **A fake artifact runtime** (account database, Claude calls) for the offline tests, so sync and the Curator can be tested repeatably.
2. **A read-only test view of the galaxy** (which stars orbit, which are gold), so tests check the actual state, not pixels.

## Decisions for the owner

1. Merge the reading list into the journey (list = Want + Reading)? *Recommended: yes.*
2. Galaxy: Reading orbits, Finished rests in an outer ring, Want gets a halo? *Recommended: yes.*
3. Same three states in the music, screen and games rooms, with each room's own verbs? *Recommended: yes.*
4. Proceed with PR A (bug fixes) now, while 1–3 are considered? *Recommended: yes; it is needed whatever is decided.*

## Owner decisions (7 Dec 2026)

1. **Merge** the reading list into the journey: My list = Want + Reading.
2. **Galaxy:** Reading orbits, Finished rests in an outer ring, Want gets a halo. Gold still means Yours.
3. **Same model in every room**, with each room's own verbs.
4. **Start PR A** (bug fixes) now.
