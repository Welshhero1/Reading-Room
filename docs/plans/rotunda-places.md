# Plan: four new places in the Rotunda

**Places:** the Island, the Atrium, Threads and Exhibitions.

Prepared 13 Dec 2026 by the project manager (Claude). It draws on four specialist reviews:
- tech lead
- experience designer
- test lead
- delivery lead

## Owner's decisions (13 Dec 2026)
- **Front door:** the Atrium the first time the app opens each day; later that day, straight back to the last room (with an Atrium button). *Since 1 Jan 2027 this is Today's job (REQ-263).*
- **Curator's finds on the Island:** always a find at each landmark every week (no "no find this week", no label). The Curator is still told to name only things it is certain exist, and asks again more broadly rather than leave a landmark empty. The 40-find real-Claude check before release is the main safeguard.
- **Threads:** made by the owner ("Thread this") and proposed by the Curator, always from the owner's own catalogue.
- **Reviews:** each pull request comes to the owner as soon as it is ready.
- **Designs first:** design agents produce a design for each place (Island, Atrium, Threads and Exhibitions). The owner approves it before it is built.

## Design decisions (13 Dec 2026)
The four designs are in `docs/designs/` (each has `design.md` and a self-contained `mockup.html`). Sample titles, wall texts and Curator lines in the mockups are invented and not approved copy.

| Design | Owner's answers |
|---|---|
| Atrium | Approved. A "day" starts at **4 am**. No hand-set progress note in v1. Items untouched for **30 days** drop off On the go (they stay in the journey). |
| Island | **The Harbour** (`docs/designs/island-alternatives/harbour/`) chosen from four directions (walking, harbour, diorama, coast path); the owner also liked the Diorama. Sail between four small islands, one per room; tap a light to sail alongside. Chart "Sail there" sails at three times speed (reduced motion: fade). Gentle sound (waves, buoy bell) in v1, **off by default**. Curator's finds are **brass**, not gold. Unsure find falls back to **"From your shelves"**; unanswered lights **clear on Monday**. The walking design stays in `docs/designs/island/` for reference. |
| Threads and Exhibitions | Approved. Exhibitions are **weekly** (a new show each Monday, like the Island's lights), not monthly: the "Until …" plate, archive grouping and wall copy follow. Curator proposals **never** include passed items. Desktop wall is the **sideways rail**. |
| Constellation | Approved. **One shared sky**. Passed items are **hidden**. **Charting** stays. Built last. |
| All | **One room palette everywhere** (rooms, Atrium, Island, sky). Gold stays "yours". Draft to be approved before builders start. |

Builders start on a design only once its open questions are answered or the owner accepts the recommendations.

## Owner decisions (13 Dec, evening)
After Harbour 2b (REQ-137 to REQ-139) and Threads 2 (REQ-157 to REQ-159):
1. **Harbour Not for me also hides the item from its room's shelf**, through the rooms' own hidden list, without asking the Curator for a replacement; Undo restores the taste and the hidden list exactly (REQ-134).
2. **Harbour journal rows sail to the light:** a row closes the journal and sails alongside that light (as the chart's Sail there; with reduced motion, straight alongside), opening its card on arrival (REQ-138).
3. **Distance wording approved as it is:** "a short sail", "a sail", "a long sail". No change.
4. **Threads: Ask the Curator for three hides once proposals are showing** in the empty state, and comes back if they are all kept or set aside and there are still no threads (REQ-157).
5. **Threads: long titles cut at the colon** on compact title lines (the titles under each proposal, the covers' labels); full titles stay in the viewer and for screen readers (REQ-157).

## For the builders (agents)
- **Use the foundation:** `catAll()`, `catByDim(dim)`, `catGet(id)`, `catDim(id)`, `catStatus(id)` (03b-catalogue.js); `placeRegister({id,name,icon,blurb,open,close,onKey})`, `placeOpen(id)`, `placeClose()` (62-places.js); `openItemAnywhere(id)` and `arrivingWithItem()` (63-open-item.js).
- **Your files only:**

  | Place | Pure rules | Code | CSS | Tests | Requirements |
  |---|---|---|---|---|---|
  | Island | 08a-island-rules.js | 75-island-world.js, 76-island.js | island.css | tests/island.spec.js | REQ-120 to REQ-139 |
  | Atrium | 08b-atrium-rules.js | 71-atrium.js | atrium.css | tests/atrium.spec.js | REQ-140 to REQ-149 |
  | Threads and Exhibitions | 08c-threads-rules.js | 72-threads.js, 73-exhibitions.js | threads.css | tests/threads.spec.js, tests/exhibitions.spec.js | REQ-150 to REQ-169 |

  The slots already exist in `build.manifest`. Write requirement rows only under your own heading in `docs/requirements.md`.
- **Ask the integrator** for any change to shared files: build.manifest, tests/helpers.js, docs/releases.md, CLAUDE.md, and other people's files.
- **Don't change:** `goRoom`, the per-room readers (`renderPages`), the ⋯ More menu code, the journey and additions code, `BOOKS` handling.
- **Saved state** goes in small documents inside the account database's `state` collection (`syncPush("state", docId, data)`): no new collections.
- **One branch per slice**, from fresh `main`. Keep pull requests to one purpose and under about 400 lines. Rebase before review. Mutation checks recorded in the pull request.

## Where the four reviews agree
1. **Build a small shared foundation first, alone, in one pull request.** Every place needs the same four pieces. If agents build them at the same time, they will collide.
2. **Keep the reload between rooms for now.** The app is one 9,500-line script that sets up each room at page load.
   - Removing the reload means rewriting how the app starts: about 1–2 weeks of risky work.
   - The door animation already hides the reload well.
   - Revisit once all four places exist.
3. **A thread and an exhibition are the same thing at two sizes.**
   - Both use one data shape: `{id, title, note, items, kind: thread|show, from, to}`.
   - Both use one viewer and one builder (agent).
   - Past shows are simply entries whose `to` date is in the past.
4. **Only the Island is 3D.** The Atrium, Threads and Exhibitions are calm 2D pages, which cost a phone nothing.
   - The Island opens on top of the room, like the space view.
   - The room pauses while it's open.
   - Everything is cleaned up when you leave, so only one extra 3D scene ever exists.
5. **Claude chooses, but never makes things up.**
   - For threads and exhibitions, Claude picks only from a numbered list of items already in the catalogue.
   - The titles shown always come from the catalogue, never from Claude's text.
   - The Curator's weekly finds on the Island are the only place a new title can appear. They are checked and deduplicated against the catalogue; by the owner's choice there is always a find (see the decisions above).
6. **No new database collections.** Small documents inside the existing `state` collection hold:
   - Island progress
   - threads
   - exhibition visits
   - the Curator's weekly content, made once a week and cached, so every device sees the same thing and Claude isn't asked again
7. **No more "vNN" layers.** Each place lives in its own files and registers itself with the menus.

## Where they differed, and my call
| Question | Views | My recommendation |
|---|---|---|
| When should the Atrium be built? | Designer: first, as the front door. Tech lead: last, as a view over everything. Delivery: early. | **Early, in a simple form.** It needs only the catalogue and journey, and gives daily value. Thread and exhibition cards are added to it later. |
| Island first version | Designer: one region. Others: all four. | **All four regions, built in slices:** land first, then lights and journal, then the Curator's finds. The land is cheap; the content rules are already sketched. |
| Requirement numbering | Delivery: blocks such as 200–299. | **Continue the current sequence in reserved blocks:** foundation 109–119, Island 120–139, Atrium 140–149, Threads 150–159, Exhibitions 160–169. |
| Front door | Designer: Atrium, but return to the last room within the same day. | **Owner to decide** (question 1). |

## The plan

### Phase 0: foundation (me, one pull request, about one session)
- **One catalogue of everything** (`00b-catalogue-snapshot.js` and `03b-catalogue.js`).
  - The books list is copied before a room empties it.
  - `catAll()`, `catGet(id)`, `catDim(id)` and `catStatus(id)` work in any room. They include your own additions.
- **Places registry** (`62-places.js`).
  - Each place registers itself.
  - The ⋯ More menu, the Rooms picker and the hall show the registered places.
  - Only one place is open at a time.
  - The room's 3D loop, sounds and Curator pause while a place is open.
- **Open anywhere** (`63-open-item.js`).
  - Opens the item here if it belongs to this room.
  - Otherwise it walks you through that room's door and opens the item on arrival.
  - A stale or missing item gives a gentle message, never a loop.
- **Reserved slots:**
  - each place's JS files and CSS file in `build.manifest`
  - its test file
  - its requirement block
- **Tests:** a test that opens the Music Room and still finds all four media in the catalogue.

### Phase 1: three builders in parallel (each in its own git worktree, about 4–6 sessions)
| Builder | Builds | Pull requests (small, one purpose each) |
|---|---|---|
| Agent A | **The Island** | 1 · land, sea, Rotunda, four landmarks, walking (keys, drag, thumb joystick), leave and return<br>2 · this week's 40 lights from your catalogue, the card (Keep / Not for me / Leave it), the journal, "nearest light"<br>3 · the Curator's weekly find at each landmark |
| Agent B | **Threads, then Exhibitions** | 1 · the shared shape, the viewer, "Thread this" from any item, the Curator's note<br>2 · a few starter threads<br>3 · Exhibitions: the monthly show, wall text, archive<br>4 · the guided tour with voice |
| Agent C | **The Atrium** | 1 · the arrival hall: On the go across all rooms, Lately finished, one line from the Curator, doors to rooms and places<br>2 · featured thread and current exhibition cards (after B's first pull request) |
| Me | **Integrator and reviewer** | Keep the shared files (manifest, requirements, release log, test helpers) to myself. Review each pull request, run the full suite and mutation checks, write the plain-words summary and the "try this on your phone" line, merge on your say-so, publish and log. |

**Rules for the builders:**
- Work on a branch from fresh `main` for every slice.
- Touch only your own files.
- Ask me for any change to shared code.
- Keep each pull request under about 400 lines.
- Rebase before review (you never resolve conflicts).
- Don't touch: `goRoom`, the per-room readers, the More menu code, the journey and additions code.

### Phase 2: polish (about 2 sessions)
- Phone fixes from your checks.
- Make the room change faster without removing the reload.
- Split the test run on GitHub across machines if it passes about 15 minutes.

### Releases
- **What ships when:** every visible step ships as soon as you merge it, at most about twice a day, each with a release-log entry.
- **Suggested order of arrival:**
  1. foundation (no visible change except a Places entry)
  2. Atrium and Island land
  3. Island lights and journal, then Threads
  4. Island finds
  5. Exhibitions
  6. Tour
- **How much:** about 15–18 small pull requests in all, over about 10–12 working sessions.

## Quality
- **Tests:**
  - Most new tests check pure rules in milliseconds: weeks, picks, placing, validating a thread, choosing the current show, "on the go".
  - Each place adds only 4–6 browser tests, sharing one page load, with test controls (jump to a light, fixed clock). They don't simulate long walks.
- **"Nothing changes until you choose" gets its own test.** Walking, looking and reading cards leaves your journey and library unchanged.
- **Mutation checks for every pull request:** break the code on purpose and confirm a test fails. About 14 are planned, for example:
  - picks ignore the week
  - an unknown id slips through
  - the 3D scene isn't cleaned up
- **Your phone check:** a 10-step list of under 10 minutes per phase. It covers smoothness, warmth, joystick, readability, the back button, airplane mode, and whether the notes ring true.
- **Real-Claude check before release:**
  - 10 weeks × 4 regions = 40 Curator's finds checked by hand.
  - The release gate is zero invented titles.
  - Plus five threads and three wall texts read for "would I be pleased if a friend said this?".

## Top risks
1. **Invented titles in the Curator's finds.** Mitigation: a strict prompt (only titles the Curator is certain of; if unsure, ask again more broadly), checks against the catalogue, and the 40-find check before release. (The owner chose always a find, with no label.)
2. **The Island on a phone:** smoothness, heat, touch controls. Mitigation:
   - low-poly scene, no shadows, a capped pixel ratio
   - lights drawn as simple glows, with covers shown only on cards
   - a phone check after the first slice
3. **Review load and merge drift** (15–18 pull requests). Mitigation: small pull requests, one integrator, a screenshot and one "try this" line each, merged one at a time.
4. **Test time on GitHub.** Mitigation: mostly pure tests, shared pages, a low-detail test mode, and splitting the run if needed.
