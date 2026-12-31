# Plan: the Drive files as the master copy (Part 2)

Date: 21 Dec 2026. Status: **built**, 21 Dec 2026. Updated 26 Dec 2026: edit dates and new items. Requirements: REQ-183 to REQ-197 in `docs/requirements.md`. Part 1: `docs/plans/drive-export.md`. The rules shared with Jarvis: `docs/plans/drive-contract.md`.

## What the owner asked for

Ask Claude in any chat, by voice, to change the collection ("mark Project Hail Mary as finished, four stars"), and have it stick: in the Drive files at once, and in the room. The five Drive files become the master copy: they hold every change from either side, and nothing is lost when the daily export runs.

## The constraint

A chat's Google Drive connector can read files and create new ones, but cannot change a file's contents. So a chat never edits Books.md. It writes a small **change file** into `Multimedia/_inbox`, and the owner's Apps Script applies it. This keeps one way of writing to Drive (the inbox) for everything.

## How a voice edit travels

```
"Mark Project Hail Mary as finished, 4 stars"            (any Claude chat with Google Drive)
  1. Claude reads Overview.md → "How to update", finds the item's ID in Books.md (B-0042)
  2. Claude creates  Multimedia/_inbox/change 2026-12-21 Project Hail Mary.txt
         B-0042 | status: Finished
         B-0042 | rating: 4/5
  3. Within 5 minutes the Apps Script edits those lines in Books.md (status, on my list, finished date…),
     adds a Change log line "voice edit", and files the change under _inbox/applied
         → any chat reading Books.md now sees it
  4. At its next run (every two hours, 07:41 to 19:41; `faster-sync.md`) the scheduled session copies applied changes into the room's database,
     newest change winning, then runs the export as before
         → the room shows it; the Overview counts and "in progress" catch up
```

A tap in the room goes the other way, as in Part 1: database → the next export → inbox → Drive.

## The change file (REQ-183)

- Any plain-text file (or Google Doc) in `Multimedia/_inbox` whose name starts with `change`.
- One change per line: `<ID> | <field>: <value>`. Blank lines and lines starting with `#` are ignored.
- Fields that can be changed, and the values allowed:

| Field | Values | Notes |
|---|---|---|
| status | `not started`, the room's own words (Want to read, Reading now, Finished; Want to hear, Listening, Heard; Want to watch, Watching, Watched; Want to play, Playing, Played), or `want`, `in progress`, `done` | Also sets on my list, added to list, started and finished, as the room does |
| rating | `1` to `5` (also `4/5`, `4 stars`), or empty to clear | |
| notes | one line of text (up to 1,500 characters), or empty to clear | Replaces your note |
| owned | `yes` or `no` | Not on a whole series: change its books |
| liked | `yes`, `no`, `not for me` | `yes` or `no` also puts back something removed from the shelves (REQ-224) |
| started | a date `YYYY-MM-DD`, or empty | The room does not record this yet (REQ-181); Drive keeps it |
| finished | a date `YYYY-MM-DD`, or empty | |

- Everything else (IDs, titles, categories, counts) is never changed by a voice edit. Removing items stays in the room for now. New items use an `add` file: see `drive-contract.md`.

## Rules (REQ-184 to REQ-192)

- **Apply at once, safely (REQ-184).** The Apps Script runs every 5 minutes. It applies good lines, skips bad ones (unknown ID, field or value), and says what it skipped in the Change log line. A file with no good lines is renamed `rejected …` and left in the inbox; the next sync reports it.
- **Change log (REQ-185).** Each voice edit adds one line to the file it changed: `- date | voice edit | B-0042 status → Finished; B-0042 rating → 4/5 | Claude chat`.
- **Exports never overwrite a newer edit (REQ-186).** The Apps Script applies waiting exports before change files. An export made before a voice edit lacks that edit's Change log line, so the existing check refuses it; the next export includes the edit.
- **Into the room (REQ-187).** At each run (every two hours in the daytime since 31 Dec) the session reads the applied change files it has not read before (their names are kept in `state/drive-sync`, REQ-205), turns them into database writes with the room's own rules (`nextJourney`), and records the new sync time. It also saves any marked new book as a record of its own (`state/keep_<id>`, REQ-200), so its database copy must include `refresh`. Then it exports.
- **Newest wins (REQ-188).** A change is skipped for an item if the room changed that item later (the journey's `upd` time). Since 30 Dec owned and liked carry a time too (REQ-202); where there is none, the voice edit is applied. A cleared item keeps a dated marker instead of being deleted (REQ-201).
- **Started date (REQ-189).** Setting an item in progress by voice fills `started` with that day if empty. The room has no started field yet: the date is kept in Drive (and in the journey entry until the room next saves that item).
- **How to update, in the files (REQ-190).** Overview.md has a "How to update" section that tells any Claude chat the inbox folder, the file name, the line format and the allowed values, so the owner only has to ask.
- **Housekeeping (REQ-191).** The Apps Script deletes applied change files 14 days after they were applied.
- **Edits count from when they were made (REQ-193).** If the Apps Script is off for a few days, a waiting edit keeps its own date and does not undo something done in the room since.
- **New items (REQ-194, REQ-195).** The Apps Script checks an `add` file and files it; the next sync writes the item to the room's `additions`, and the export gives it an ID.
- **Limits stated (REQ-192).** Typing straight into a Drive file is not picked up (use a voice edit or the room). A like removed by voice may come back if another device still has it that has not been opened since 30 Dec (REQ-202). Counts and "In progress" in Overview catch up at the next export.

## What changes

| Part | Change |
|---|---|
| `tools/drive-export/apps-script.gs` | Applies change files (pure functions, unit-tested in node); every 5 minutes; tidies `applied` |
| `tools/drive-export/sync.js` + `tools/sync-drive.js` | Turns applied change files into database writes, newest wins |
| `tools/drive-export/render.js` | "How to update" section; keeps `started` from Drive |
| Scheduled task "Multimedia Drive export" | Sync step before the export |
| Owner | Paste the new Apps Script and run **install** once more |

## Not in Part 2

Removing or moving items by voice; the room reading Drive directly; a start date recorded by the room itself (REQ-181).
