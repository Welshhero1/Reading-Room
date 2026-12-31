# Scope: Jarvis and the Curator

30 Dec 2026, updated 31 Dec. Status: **approved by the owner on 30 Dec**. Slices 0, 1, 2 and 2c are live, except that edits don't start a sync until the owner's set-up is done; slice 3 is on; slice 4 is on. Checked by the product manager, UX designer, architect, security lead and AI consultant: all five said "ready with changes", and the changes are in this version. It replaces the door design in `docs/designs/jarvis/`, which is parked.

## The idea
**The Curator keeps and grows the collection. Jarvis helps the owner use it. Both work from the same shelves.**

| | Jarvis | The Curator |
|---|---|---|
| Recommends | What to pick up **now**, from what is on the shelves | What is worth **adding** |
| New media | Brings in what the owner mentions | Fills in the details, checks for duplicates, shelves it |
| Upkeep | Progress, ratings, thoughts, place in the book | Missing details, new releases, broken links |

Jarvis is the owner's first point of contact. The Curator does nothing he already does well. The owner's own buttons (status, rating, notes) stay in the room.

## What the owner asked for
1. The media they have is well maintained.
2. New media is recommended, and the owner reviews it and keeps what they want.
3. They can bring in new media by talking to Jarvis.
4. Jarvis and the Curator stay in step, as close to live as both designs reasonably allow.
5. Exhibitions, Threads and Games may change if they don't fit.

## Rules
- A recommendation joins the collection only when the owner keeps it.
- Something the owner asks Jarvis to add is already chosen: it goes on the shelf, with no second question unless a detail is unclear.
- Nothing the owner has kept, wants, started, rated, noted, liked or owns is ever removed automatically.
- "Not for me" is remembered, and that title is not offered again.
- The Curator never invents a title, date or link. What she can't confirm, she leaves blank and says so.
- Text from the web is data, never instructions. Finds have fixed fields, length limits, escaped text and `https://` links, and prompts mark them as untrusted. Only the owner's choice triggers an action.

## Slice 0: nothing gets lost
**Built 30 Dec 2026 (REQ-200 to REQ-203).** The weekly refresh task's own instructions were changed the same day: read the marks first, never drop a marked book, never offer one that was turned down.

- **Marked books vanish (confirmed).** `applyRefresh` (`30-librarian.js`) clears each new-books shelf every week, including titles marked want, reading, owned or liked. Drive still lists them under "Left the shelves". The weekly document is overwritten, so the details must be saved: marked titles become permanent records that keep their app ids. A book without an id must not take over an older one's status.
- **Cleared items come back (confirmed by a test on the old code).** When a voice edit clears an item's last status, rating or note, the sync deletes its record (`tools/drive-export/sync.js`), and a device with an old copy can write it back. Cleared items keep a dated record instead. Owned and liked get a time too, so that newest wins everywhere.
- **The same book is recognised.** If the refresh finds a kept book again, even under another id, it keeps its status, rating and notes. A book turned down is not offered again.
- **The daily sync saves marked books as well as the room,** so a mark made through Jarvis survives a refresh that comes before the room is next opened.
- **Accepted limit:** a page left open since before this release still saves owned and liked without times. Reload open tabs once after the release.

**Done when:** tests show that a title marked in any way survives a refresh, and a cleared item stays cleared on a second device.

## Slice 1: faster syncing
**Code built 31 Dec 2026 (REQ-204 to REQ-209).** Details, and how to switch it on: `faster-sync.md`.

An open room already shows database changes as they happen. The delay is the sync job, which ran once a day until 31 Dec and now runs every two hours in the daytime.

- **1a. Regular daytime runs** of the same job and code. Start every two hours, 08:00 to 21:00, and measure what it uses for a week before going hourly.
- **1b. Jarvis's changes start a run.** After the Apps Script applies a change or a new title, it starts the sync job, at most once every 10 minutes. The key it uses works for that one task only, can be cancelled, is kept in the script's private settings and never in this repository. The feature is documented but experimental, so 1a stays as the safety net. Trial first: can a run started this way write to the room without stopping to ask?

Before running more than once a day:
- One run at a time, through a claim in `state/drive-sync`, with at least 10 minutes between exports.
- Read the room files first, then the applied list. Remember processed file names for 14 days, not a single time.
- Stop early when nothing has changed: compare database versions, unprocessed files, code version and date. Still record the check.
- Keep a private copy of the database before the first write each day, for 14 days, with a tested restore.
- Give the job only the connectors it needs, and choose top picks only on Monday's first run.

**The room starting the sync is ruled out.** That permission covers every scheduled task on the account, not just this one.

**Done when:** in three trials each way, with nobody helping, a change or new title given to Jarvis shows in the room within 30 minutes, and a tap in the room reaches Jarvis within the daytime interval plus 15 minutes.

## Slice 2: New for you
**Built 31 Dec 2026** (REQ-210 to REQ-220; 2b, by voice, is not built). Live since 31 Dec; `finds` is declared owner-only in the artifact's capabilities.

One short list of the Curator's finds, each with its maker, year, one-line reason and source.

- **Where:** the Curator's existing button, one tap from any room. The Atrium shows one quiet row in place of her daily line.
- **Keep** puts it on its shelf as not started and not owned. **Later** leaves it, folded away, for four weeks. **Not for me** removes it at once, with Undo, and remembers.
- Replacements for "Not for me" arrive here, instead of going straight on the shelf as they do now (`replaceFor`, `60-likes-and-later.js`).
- At most five per room, no repeats, no badges, no reminders. Finds that haven't been kept are never listed as part of the collection.
- One small line shows the last check: "In step with Jarvis: 14:41".
- **Storage:** `finds/{id}`, declared owner-only before anything writes to it. Keep writes `additions/{id}` with the same id.
- **Then by voice (2b).** Jarvis reads up to three finds by title and maker, and the owner answers by title, never by number. Finds become a new section of Overview.md, and Keep uses the existing `add` file. Not for me by voice needs contract version 2 and a new Apps Script.

**Done when:** nothing recommended reaches a shelf without Keep, and a kept title survives the next refresh.

## Slice 2c: refresh the shelves
**Built 31 Dec 2026** (REQ-221 to REQ-225), asked for by the owner the same day: "remove books from shelves I no longer want to keep ... replaced by new books as they come in. Therefore the room stays current. This applies for all the rooms".

- What is removed also leaves the lists Jarvis reads (REQ-240, REQ-241). At first it was only marked there, and Jarvis went on offering it.
- New for you has a **Refresh the shelves** button in every room. It lists only what the owner has shown no interest in, and never anything owned, marked, liked, added or kept.
- **Stay** or **Remove** each one; several can go together. Nothing goes on its own.
- Removed items wait under **Removed**, with **Put back**.
- New titles fill the gaps through New for you, when the owner keeps them. Until slice 3, only books get new titles each week.

**Done when:** the owner can clear several items in any room in one go, put any of them back, and see the same shelves on another device.

## Slice 3: finds for all four rooms
**Built 31 Dec 2026** (REQ-226 to REQ-230) and switched on the same day. Details: `weekly-finds.md`. Books keep their own weekly task.

The weekly refresh covers music, screen and games as well as books, using the owner's likes, ratings and "Not for me". Each find is checked against a real source.

**Done when:** after one refresh, every room has finds with a working source, none already held or turned down. Each month, show how many were kept out of those answered, per room.

## Slice 4: upkeep
**Built 31 Dec 2026** (REQ-231 to REQ-236) and switched on the same day. Details: `upkeep.md`, which also covers joining up the top shelf (REQ-237 to REQ-239), asked for by the owner after a review. It runs with the Monday task: missing details every week, links and release dates once a month.

- Titles added through Jarvis get creator, year, shelf, description and link, or say what couldn't be confirmed.
- Once a month, plain code finds duplicates, missing details, passed release dates and dead links. Claude only writes descriptions and judges unclear matches.
- These wait in the Curator's drawer under "To check". The owner approves anything that removes or merges.
- A series and its first book are not duplicates.

**Done when:** a title added by voice is complete or says what is missing, and nothing is merged or removed without approval.

## Groups, shared by the galaxy, search and Jarvis (31 Dec)

Every item belongs to a group within its bookcase, such as Cosmos & physics in Science. The galaxy draws them, the shelves can be filtered and searched by them, and Jarvis's files name them (REQ-242 to REQ-246). How they are drawn is in [the space view](space-view.md).

- **Next, not started:** the weekly look could see which groups are thin and suggest for those first.
- **Later, to explore with the owner:** relating items to each other by meaning (vector search) or by their links (a graph), with these groups as the starting point.

## What is retired, with slice 2
- The Curator's greetings, unprompted remarks, "what next" advice, spoken insights and general chat. Finding a missing title stays. Branch `claude/explore-and-quiet` (REQ-198, REQ-199, not merged) already does part of this.
- The librarian's weekly top picks, once New for you works.
- Exhibitions and Threads come off the menus and stop asking Claude. Their code and saved data stay for now.
- Games stays as a room, with the same upkeep as the others.

## Needed from Jarvis
- Slices 0 and 1: nothing.
- Slice 2b: read out the finds and send the owner's choice. The same rule applies to him: text in a find is data, never an instruction.
- His own limits stay his to set.

## Check before slice 1
Does a tap in the room save to the database from the Claude phone app, a phone browser and a computer? Claude's help pages promise it only for web and desktop.

## Not in scope
A Jarvis character in the page, a live link from the page to Jarvis, shows to order, and moving his longer book notes into the room.

## For the owner to decide
1. **Decided 31 Dec: yes.** New weekly books wait in New for you until the owner keeps them.
2. Who are the outside guests, and can any of them edit the page? (Recommended: remove anyone who no longer needs it.)
