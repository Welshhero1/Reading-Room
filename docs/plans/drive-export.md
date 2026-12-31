# Plan: the Multimedia catalogue in Google Drive (Part 1, export)

Date: 21 Dec 2026. Status: **built; automatic writes through the Drive inbox** (owner's choice, 21 Dec). Requirements: REQ-173 to REQ-182 in `docs/requirements.md`.

## What the owner asked for

Fill five existing Markdown files in the Drive folder "Multimedia" (`Books.md`, `Music.md`, `TV and Films.md`, `Games.md`, `Overview.md`) with the whole collection and the owner's own tracking, updated in place, never as new files or copies. Claude reads them by voice from any chat; in Part 2 they become the master copy. Each file keeps its "Change log" at the end and gets a line on every update. Updates follow each weekly refresh and any add, remove or status change.

## What the system holds (found 21 Dec 2026)

### Rooms and categories

Every room has the same four wings (internal keys `ai`, `sf`, `sci`, `lead`), renamed per room. Inside a wing, items sit on shelves. There is no deeper nesting: `tags` are free words, and `form` (screen, games) is a type field, not a grouping.

| Wing key | Books (Reading Room) | Music (Music Room) | TV and films (Screening Room) | Games (Games Room) |
|---|---|---|---|---|
| ai | Artificial Intelligence | Focus & work | Films | Strategy & systems |
| sf | Science Fiction | Anthems | Series | Story worlds |
| sci | Science | Around the world | Documentaries & true stories | Unwind & puzzle |
| lead | Leadership & DevOps | Celtic sessions | New forms | New forms |

Shelves within a wing:

| Shelf | Books | Music | TV and films | Games | Where it comes from |
|---|---|---|---|---|---|
| Favourites (the main shelves) | 153 (ai 35, sf 50, sci 38, lead 30) | 67 (20/17/15/15) | 75 (24/18/18/15) | 58 (14/16/14/14) | `src/js/00…03-*-data.js` |
| Series (books; volumes listed inside) | 17 series, 18 volumes | – | – | – | `SERIES` |
| New & latest (status `out` or `coming`, with a date) | 42 (some marked "Start here", the path shelves for AI and Leadership) | 24 "New & upcoming" | 21 "New & trending" | 18 "New & upcoming" | `*.fresh`, `FRESH_BOOKS_ADD` |
| Weekly refresh (replaced every Monday) | 36 (9 per wing, updated 21 Dec) | – | – | – | account database `refresh/{wing}` |
| Links (kind: YouTube channel, Podcast, Substack, Newsletter, Magazine, Website, Gemini Notebook; music adds Radio show, Playlist) | 37 | 15 | 17 | 16 | `*.links`, `notebooks` |
| Your additions (`by: "you"`) | 3 | 6 | 0 | 0 | account database `additions` |

Counts are from the data files and the account database on 21 Dec 2026, and will move.

### Tracking fields (per item, the owner's own)

| Field | Stored as | Labels the rooms use |
|---|---|---|
| Status | journey `st`: `want` / `reading` / `done` (none = not started) | Books: Want to read / Reading now / Finished. Music: Want to hear / Listening / Heard. TV and films: Want to watch / Watching / Watched. Games: Want to play / Playing / Played |
| On my list | not stored: every item marked Want or Reading (REQ in `05-book-state.js`) | "My list", "watchlist" |
| Added to list | journey `since` (time) | – |
| Finished on | journey `done` (date) | "Finished 15 Nov", "Watched …" |
| Rating | journey `rate`, 1 to 5 stars, blank = none | ★ to ★★★★★ |
| Note | journey `note` (free text) | "Your note" |
| Owned (golden) | `state/owned` map plus the built-in default list (37) | Books: golden / ★ on your shelf. Other rooms: ★ In my collection. A series is golden only when every volume is owned |
| Liked | `state/taste.like` | ♥ |
| Not for me | `state/taste.dislike` (and `hidden` hides it from the shelves) | "Not for me", passed |
| Last changed | journey `upd` | – |

**Not tracked today:** a start date (the journey keeps when an item went on the list, not when it was started), and a separate wishlist flag (Want *is* the wishlist). Items can sit in one wing only; the closest thing to a second category is a book that is both a series volume and its series, a fresh item that is also a path step, or an addition made twice in two wings.

## The problem: writing to Drive

The Google Drive connector in this setup can **read** the five files and change their *details* (name, description, starring), but it has **no tool that replaces a file's contents**. Its only write of content is `create_file`, which makes a new file, and the owner has ruled that out. The same connector is what the room would use through its `mcp` capability, so the room cannot do it either.

Options, simplest first:

1. **Manage versions (recommended for Part 1).** Claude builds the five files in the repository (`exports/drive/`) from the code and the account database; the owner uploads each over the existing Drive file with *File information › Manage versions › Upload new version*. The file, its ID and its link stay the same, so chats keep finding it. About two minutes a week. Not enough for Part 2, where the room must write.
2. **Drive API with the owner's own Google credentials.** A Google Cloud OAuth client and a refresh token, stored as an environment secret, let a script call `files.update` (media upload) on the five IDs. Fully automatic, but needs a Google Cloud project, consent screen and token refresh. This is what Part 2 would need.
3. **A small Apps Script in the owner's Google account** that overwrites the five files by ID (`DriveApp.getFileById(id).setContent(text)`), called with a shared secret. Automatic, less setup than option 2, but needs `script.google.com` allowed in the environment's network and a secret.

## How it runs (chosen 21 Dec 2026: Drive inbox, daily)

```
Every two hours from 07:41 to 19:41 (Europe/London; once a day until 31 Dec 2026, see `faster-sync.md`), a scheduled Claude session:
  account database ──db_list──▶ tools/export-drive.js ◀── current Drive files (IDs, change logs)
                                      │ only files that changed
                                      ▼
                  Multimedia/_inbox/<name>.incoming   (Drive connector: create_file)
                                      │ every 15 minutes
                                      ▼
     Apps Script in the owner's Google account (tools/drive-export/apps-script.gs)
     checks it, writes it over Multimedia/<name> (same file, ID and link), bins the inbox file
```

- **Why the inbox:** the connector cannot replace a file's contents, and the repository is public, so the owner's tracking must not pass through it. The inbox files live for minutes; this is the one exception the owner agreed to their "no new files" rule.
- **Apps Script safety checks:** it only writes the five named files in the Multimedia folder; the text must start with a heading, have a Change log and keep every old change log line; otherwise the inbox file is renamed `.rejected` and the scheduled session reports it. It needs no password or token.
- **Every two hours, not instant** (daily until 31 Dec; `faster-sync.md`): status changes reach Drive at the next run between 07:41 and 19:41; Monday's run follows the 05:52 weekly refresh. Top picks are chosen on Mondays and carried through the week.
- **Until Part 2,** the room is the master: an edit typed straight into a Drive file is overwritten by the next export.
- **Personal data stays out of the repository:** the export reads the database into the session's scratch space only.

## The file format (agreed before building)

- One file per room; `Overview.md` for the whole collection. Markdown, never converted to Google Docs.
- `# <Room>` then `## <Wing> › <Shelf>` headings (shelves in the room's order: the new shelf, Favourites, Links) (the item header is fixed at `###`, so wing and shelf share the `##` level; series volumes are listed inside the series item).
- Stable IDs: `B-`, `M-`, `T-`, `G-` plus four digits. The app's own id (`coint`, `m_ein_div`, `r_ai_co_existence`…) goes in the `id:` line. The Drive files themselves hold the mapping (no file in the public repository): each export reads the current files, keeps every number, and gives new items the next number from the `next ids` line in Overview.md, so a number is never reused. An item that leaves its shelf stays under **Left the shelves** while it has any tracking.
- Every item, the same lines in the same order, empty values left in place:

```
### B-0042 | Project Hail Mary
- id: phm
- creator:
- year:
- categories: Science Fiction > Favourites
- also in:
- type: Book
- release:
- status: not started | Want to read | Reading now | Finished
- on my list: yes | no
- owned: yes | no | part (book 1, 3)
- liked: yes | no | not for me | not for me (hidden)
- rating: 1/5 … 5/5
- added to list:
- started:
- finished:
- notes:
- link:
- group: Space opera & far futures
```

`status` uses each room's own words (Music: Want to hear / Listening / Heard; TV and films: Want to watch / Watching / Watched; Games: Want to play / Playing / Played), with `not started` when there is none; the Key in `Overview.md` lists them all. `started` stays empty until the app records it (REQ-181).

- `Overview.md`: last updated; Key; counts per room, per wing and shelf, per status; new this week (the weekly refresh and anything added or changed in the last 7 days); in progress across all rooms; the librarian's top picks (one per room, from the guides, chosen by Claude from the owner's catalogue only); needs attention (duplicates, items whose app id has gone).
- Each file ends with `## Change log`, one line per update: `- YYYY-MM-DD | <version> | <what changed> | <who>`.

## Steps

1. ~~Agree the categories, fields and status values, and the Drive write route.~~ Done 21 Dec (Drive inbox, daily).
2. ~~`tools/export-drive.js` with unit tests (`tests/drive-export.spec.js`).~~ Done 21 Dec.
3. ~~First export into the inbox.~~ Done 21 Dec: 310 books, 111 music, 113 TV and films, 92 games.
4. Owner installs the Apps Script once (steps in its header). The first export then lands within 15 minutes.
5. Daily scheduled session "Multimedia Drive export" (07:41 Europe/London) once this is on `main`.
6. Part 2: Drive becomes the master; the room reads it and writes back (needs a two-way design: the inbox only goes one way).
