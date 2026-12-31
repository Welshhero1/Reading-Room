# The Drive contract: what the Reading Room and Jarvis both rely on

Version 1.1, 31 Dec 2026 (version 1: 26 Dec). 1.1 adds a way to say what kind of thing a new item is, in its title, and a last section, "Removed from the shelves". Every version 1 edit still works, except an edit to a removed item: add it again instead. Requirements: REQ-183 to REQ-197. Background: `drive-export.md` (Part 1) and `drive-master.md` (Part 2).

Two projects use the Multimedia folder in Google Drive: this one, which writes the five files, and Jarvis, which reads them and leaves edits in the inbox. The folder is the only link between them. Neither reads the other's code or database. This page is the agreement; the sample files prove both sides keep it.

## Who does what

| | Reading Room (this repository) | Jarvis |
|---|---|---|
| The five `.md` files | Writes them (export and Apps Script) | Reads only |
| `_inbox/change ….txt` and `_inbox/add ….txt` | Applies them, then files them in `_inbox/applied` | Creates them; may delete its own while still waiting |
| Item IDs (`B-`, `M-`, `T-`, `G-`) | Gives them out | Never invents one; uses its own `P-` numbers until the real one appears |

## What stays the same

Changing any of these needs a new contract version, agreed on both sides first:

- the five file names, `_inbox` and `_inbox/applied`
- the item heading `### <ID> | <title>` and the shelf heading `## <Wing> › <Shelf>`
- the existing field names, one per line as `- <field>: <value>`, with empty fields left in place
- the status words of each room, `not started`, and the values of owned, liked and rating
- an ID is never changed or reused
- `Last updated: YYYY-MM-DD` in Overview.md, and `## Change log` as the last section of every file

## Items the owner removed (REQ-240, REQ-241)

- They are not items in the file any more: no `###` heading and no count. A reader must not list, count or suggest them.
- `## Removed from the shelves` comes just before the Change log and has one line for each: `- B-0019 | <title> | <maker> | id <app id>`. It is there only when something has been removed.
- To bring one back, use a `NEW` line with its title. It returns to its own shelf with the same ID.

## What may be added at any time

- A new field on an item, or a new section in Overview.md. Readers ignore what they don't know. Added this way so far: `group`, last on each item, the item's group within its wing, such as `Cosmos & physics` (31 Dec 2026, REQ-246).
- **A new wing is different.** Jarvis maps wing names to its own keys, so it must learn the name before this repository uses it.

## Edits: `change <date> <description>.txt`

One per line: `<ID> | <field>: <value>`. Fields: status, rating, notes, owned, liked, started, finished. Values are in `drive-master.md`.

**When an edit counts from (REQ-193).** An edit counts from when its file was created in Drive, not from when it was applied. That time sets the item's dates and decides which change is newest. The Change log line shows the day it was applied.

**The side fields.** A status change also sets these, and anything showing a waiting edit early should do the same:

| New status | on my list | added to list | started | finished |
|---|---|---|---|---|
| Want | yes | kept, or the day of the edit | unchanged | cleared |
| In progress | yes | kept, or the day of the edit | kept, or the day of the edit | cleared |
| Done | no | cleared | unchanged | kept, or the day of the edit |
| Not started | no | cleared | unchanged | cleared |

## New items: `add <date> <title>.txt` (REQ-194, REQ-195)

One per line:

```
NEW | room: Books | title: The Dispossessed | creator: Ursula K. Le Guin | year: 1974 | wing: Science Fiction | status: Want to read | owned: yes | notes: A gift
```

| Field | Needed | Values |
|---|---|---|
| room | yes | Books, Music, TV and Films, Games (also accepted as `category`) |
| title | yes | up to 160 characters |
| creator | no | also accepted as `author`, `artist` or `director` |
| year | no | four digits |
| wing | no | a wing of that room. Without one: Science, Anthems, Films, or Unwind & puzzle |
| status | no | as for edits; `not started` without one |
| rating | no | 1 to 5, as for edits |
| owned | no | `yes` or `no` |
| notes | no | one line, up to 1,200 characters |
| link | no | starts with `https://` |

- Within 5 minutes the line is checked, noted in the room's Change log and filed. The item itself appears, with its ID, after the next export (`faster-sync.md`).
- An item already listed (same title, and same creator when both are given) is refused. Asking twice adds it once, ignoring capitals, accents and punctuation.
- For a podcast, YouTube channel, Substack, newsletter or website, start the title with that word: `title: Podcast: The Rest Is History`. It goes on the top shelf. Without a link it waits on the ordinary shelves until the Monday upkeep finds one (REQ-239).
- A `NEW` line inside a `change` file works too. Use `add` for new files.
- Values must not contain `|` or a line break.

## File names after an edit is applied

`applied <time applied> made <time made> <original name>`. A file with nothing usable is renamed `rejected <original name>` and stays in the inbox.

## The sample files (REQ-196)

`tests/fixtures/drive-contract/` holds a small made-up collection:

| Folder or file | What it is |
|---|---|
| `before/` | the five files, with three files waiting in `_inbox` |
| `after/` | the four room files once the Apps Script has run |
| `next/` | the five files after the next export, with the new items and their IDs |
| `expected.json` | every item's fields at each stage, and when the edits were made and applied |

This repository's tests rebuild all of it and fail if anything differs. Jarvis should keep a copy and check that:

1. reading `before/` with its waiting edits gives the `after` items (set the inbox files' modified time to `made`)
2. reading `after/` and `next/` gives exactly the items in `expected.json`

To change them on purpose: `UPDATE_CONTRACT=1 npx playwright test tests/drive-inbox.spec.js`, then raise the version above and tell the Jarvis side.
