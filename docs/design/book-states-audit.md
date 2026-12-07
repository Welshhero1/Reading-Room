# Book states audit (src/js, read-only review)

Scope: per-item states, where each is set, and how each surface shows it. File:line cites are to `/home/user/reading-room/src/js/`.

## 1. Inventory of per-item states

| State | Storage key | Synced (syncPush) | Set by | All rooms? |
|---|---|---|---|---|
| Owned / golden | `reading-room-owned-v1` (map id→bool, over `OWNED_DEFAULT` 00-books-data.js:1395) | Yes, `state/owned`, via a wrapper (31:59) | `setOwned` 04-state.js:70; reader `data-act="own"` 10-reader.js:161; galaxy `data-own` 70:227; Librarian `holoAct("own")` 60:58 | Yes, shared id space. Labels vary per room (below). Series count as golden only if every volume is owned (04:65). |
| Reading list | `reading-room-list-v1` (array of ids) | Yes, `state/list` (31:58, 31:64) | `toggleList` 04:79; reader `data-act="list"` 10:160; galaxy `data-list` 70:226; world-lights verb 41:124 (add only) | Yes. Wording is per room ("reading list", "watchlist", "play list"). Galaxy always says "My list". |
| Journey status want/reading/done, rating, note | `reading-room-journey-v1` (map id→{st,rate,note,done,upd}) | Yes, `journey/<id>` (31:15) | `setJourney` 31:14; reader buttons 31:26-30; galaxy Start/Finished 70:223 | Applies to every non-source book in every room, but the labels are hard-coded to reading words ("Want to read", "Reading now", "Finished", 31:19, 43:56) and ignore `CX.V`. |
| Taste: like | `reading-room-taste-v1` | Yes, `state/taste` (60:13) | `data-taste="like"` 60:28 | All rooms, noun from `ROOM_NOUN` (60:12). |
| Taste: not for me, then hidden | `reading-room-taste-v1` (dislike) and `reading-room-hidden-v1` | Yes, same doc | `notForMe` 60:32-35, `hideNow` 60:14 | All rooms. Blocked for owned items (60:30). Hidden items are spliced from BOOKS, so they disappear from the galaxy only on its next build. |
| fresh / new | Data flag `b.fresh`, `b.status` ("out"/"coming"), `b.start`, `b.rank` | Not user state | Data files; overrides 04-state.js:6 | Books mostly. The "new" badge is a data flag, not something the user sets. |
| Added/notebook items | `reading-room-additions-v1` (42:7) | Separate | `addRemove` 42:29 | Sources only; they get no journey, taste or ownership controls. |

## 2. Matrix: surfaces by states

Labels are quoted exactly. A dash means no control or no visual.

| Surface | Owned | On list | Journey want / reading / done | Rating, note | Like / not for me | New |
|---|---|---|---|---|---|---|
| Book reader (10-reader.js:117-120, 31:19-24, 60:24) | Button "☆ Mark as a book I own" / "★ I own a copy (tap to undo)"; badge "★ Golden book"; text "You have this one on your shelf at home…" | Button "Add to my reading list" / "On your reading list ✓ (remove)" | Header "Your reading": "Want to read", "Reading now", "Finished" | 5 star buttons; textarea "Your note" | "👍 I like it" / "👍 Liked"; "👎 Not for me" then "Tap again to remove it"; owned shows "★ You own it, so it always stays" | wing chip "New & coming soon", status pill, "#n most exciting" |
| 3D shelf (20-scene-3d.js:546, 559; 43-soundscapes.js:60-67) | Golden spine and emissive cover; tooltip | Red ribbon bookmark | Amber bookmark (reading), green band (done), blue tag (want); tooltip prefix "Reading now · ★★★" (20:920) | Stars in the tooltip only | — | — |
| My list drawer (12-drawers.js:36-38, 31:42) | Row sub-text "· ★ on your shelf" | The list itself, with "Remove" | Group headings (e.g. "On your list", "Finished", 31:39-42); journey summary on top | Stars shown in the summary rows | — | — |
| Catalogue and filters (12:20-33) | Badge "★ Yours"; filter `gold` | Badge "On list" (only when nothing else applies) | Filters `st_want`, `st_reading`, `st_done`; `progTag` (43:70-71) | — | — | Badges "New", "Coming …", "Start here #n"; filter `fresh` |
| Galaxy card (70:213-216, 226-227) | Heading "★ yours" badge; header "· ★ YOURS"; button "★ Yours" / "☆ Mark as mine" | Button "＋ My list" / "✓ On my list" | Not reading: "◎ Start reading" (`CX.V.start`). Reading: "▶ Resume" and "✓ Finished". Want and done: not shown | — | — | Heading badge "new"; header "· NEW" |
| Galaxy itself (70:66-71, 164, 218, 192) | Gold colour `#ffd36e`, larger size; system count "n ★"; chip "★ Yours" | Filter chip "My list" only; no on-star mark | Reading means orbit around the Core at size ≥2.2 (70:71); chip `CX.V.Ing` ("Reading"); counter "n IN ORBIT"; Core label "n reading now" | — | — | Slightly larger star, "NEW" counter, chip "New" |
| Curator (30-librarian.js:150-166, 31:46, 32:114-118, 60:42-60) | "OWNED (on the reader's shelf at home)"; golden list as taste guide | "on the reading list" | Told "reading"/"want"/"done" lists; reacts to "Finished" | Notes quoted | Likes and dislikes feed prompts | "not out yet" statuses |

Per-room wording for the same two controls (the reader labels vary; the galaxy and journey labels do not):

| Room | List button | Own button |
|---|---|---|
| Books | "Add to my reading list" | "☆ Mark as a book I own" |
| Screen | "Add to my watchlist" (51-rotunda.js) | "☆ Mark as in my collection" |
| Games | "Add to my play list" (52-games-room.js) | "☆ Mark as in my collection" |
| Galaxy (all rooms) | "＋ My list" | "☆ Mark as mine" |

## 3. Findings

1. **Reading and owned are independent, so the orbit does not follow "mine" or "list".** The orbit is only `JR[id].st==="reading"` (70:68, 71, 164). The owned flag only changes colour and size (70:66, 70). This explains the Co-Intelligence report: "★ yours" plus "✓ On my list" never puts a star in orbit. Orbiting means "Reading now", set elsewhere. The galaxy exposes none of that vocabulary except the Start button, and the card does not say "Reading now" (70:214).

2. **The galaxy meta is never refreshed while the galaxy is open.** `meta` is built once in `constOpen` (70:68). Own, list and journey changes made through sync snapshots (31:64-74, 60:20-22) or the Librarian (60:58, 41:124) do not update `m.own`, `m.reading`, `readingIx` or the star colour. The galaxy is rebuilt on each open (disposed at 70:374), so staleness lasts only while it is open. Only the galaxy's own handlers call `recolour` (70:227). `setJourney` and `setOwned` have no hook into the galaxy. Result: galaxy, reader and shelf can disagree mid-session.

3. **There is no way to stop "reading" from the galaxy.** A reading card offers "▶ Resume" and "✓ Finished" (70:214) and nothing else. Finished is the only exit, and it records a completed book even if the user wanted to put it back or move to "Want to read". The reader can untoggle (31:28), the galaxy cannot. Want to read has no galaxy control at all, so "＋ My list" is the nearest substitute and the two are conflated.

4. **Galaxy "Finished" differs from reader "Finished".** The card calls `setJourney(id,{st:"done"})` (70:223) with no `done` date. The reader sets `done:todayISO()` (31:28). Galaxy completions therefore have no date and are missing from "this year" counts (31:34, 44-chart-table.js:12). Starting again from the galaxy keeps any stale `done` date, because only the reader clears it.

5. **Overlapping controls.** "◎ Start reading" (galaxy) is the same action as "Reading now" (reader) but is named differently and sits in a different group. "＋ My list" and "Want to read" are separate states with near-identical meaning. Stars, listed books and ribbons all look like "wanted" markers. A book can be Want and not listed, or listed and not Want.

6. **"On the shelf" is ambiguous.** The card's "On the shelf" (70:216, `data-go`) means "fly to its 3D shelf". The same card's "★ Yours" means on my bookshelf at home. The reader's own text says "You have this one on your shelf at home" (10:~89), the My list drawer says "★ on your shelf" (12:38), and "Put it back on the shelf" is a different action again (10:119). Four meanings of "shelf".

7. **Inconsistent labels.** Owned appears as "★ Golden book", "★ I own a copy (tap to undo)", "★ Yours", "★ yours", "★ YOURS", "Mark as mine", "★ on your shelf", "★ In my collection". Casing varies on a single card (header "YOURS", badge "yours", button "Yours"), which is exactly what the screenshot shows. The reader names the list "reading list"; the card says "My list". Journey labels stay book words ("Reading now", "Want to read") in music, screen and games rooms (31:19, 43:56) while the galaxy uses `CX.V` ("Start listening", "Start watching"). The Taste prompt says "Do you like it?" with a room noun, but the journey label does not follow.

8. **States with no galaxy visual.** On list (only a filter), want, done (a finished book returns to its home position and looks unread, 70:225), rating, note, like, hidden. Conversely, the galaxy shows an "IN ORBIT" count and a "NEW" count with no equivalent in the reader (the reader shows "Reading now" only on the button state).

9. **Orbit-size inconsistency.** `recolour` sets `size[i]=own?2.6:fresh?2.0:1.3` (70:218), discarding the build-time formula (70:70, `1.0+f*.9+…`) and the orbit floor of 2.2 (70:71). Toggling "★ Yours" on an orbiting book shrinks or resizes it unpredictably.

10. **Co-Existence and Co-Intelligence are easy to confuse.** Same author (Ethan Mollick), titles differing by two letters: `coint` "Co-Intelligence: Living and Working with AI" (00-books-data.js:7, y 2024) and `f_coexist` "Co-Existence: The Next Phase of AI" (00-books-data.js:649, y 2026, fresh, rank 2, status "out"). Neither is in `OWNED_DEFAULT` (00:1395), so a gold star on either is the user's own mark. Both sit in the same "ai" wing and the same galaxy region; `coint` has `sys:"n_work"` (70:7). The screenshot card, header "ROBOTS · 154 · ★ YOURS · NEW", shows `f_coexist` as owned and fresh. The user may have marked the wrong one, and gold stars look alike. The reader even recommends them together (00:1123 "Pair it with his books Co-Intelligence and Co-…"). Check `localStorage["reading-room-owned-v1"]` for `coint` versus `f_coexist`.

11. **Reading orbit versus shelf state also differ.** The shelf's amber bookmark (43:60-67) marks reading only, and a red ribbon marks the list. The galaxy has no ribbon equivalent. A user who sees a bookmark on the shelf and no orbit (stale galaxy, finding 2), or the reverse, will assume a bug.

## 4. Suggested direction (not applied)

- One verb set per room, driven by `CX.V`: Want, Reading, Finished, with "On my list" folded into Want or kept as a clearly separate "Save".
- On the galaxy card show all three journey states plus a "Stop" action; write `done` dates identically to the reader.
- Expose galaxy refresh hooks on `setOwned`, `setJourney`, `saveList` and the sync handlers.
- Rename the card's "On the shelf" to "Show on shelf"; unify the owned wording to one phrase.
