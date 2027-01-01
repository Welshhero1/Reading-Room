# Multimedia overview

Your whole collection across the four rooms of Multimedia (The Reading Room), exported from the app. One file per room: Books.md, Music.md, TV and Films.md, Games.md.

Last updated: 2026-01-08
- next ids: B-0011, M-0003, T-0002, G-0003

## Key

Every item is written in the same shape, one field per line, in this order. Empty fields are left in place.

- id: the app's own id for the item (never changes; the room uses it)
- creator: author, artist, director, studio or channel
- year: year of release (a range for a series)
- categories: where it sits in the room: wing > shelf (> series). The wings and shelves are the room's own, named as the room names them
- also in: other places the same item is listed, by ID
- type: Book, Series (N books), Series book N, Album, the film or game form (Film, Series, Documentary, RPG, Puzzle…), or the kind of link (Podcast, YouTube channel, Website, Gemini Notebook…)
- release: New shelves only: Out now · date, Coming date, Learn step N or Start here #N (the path shelves)
- status: not started, or the room's three words (table below)
- on my list: yes when the status is Want or in progress (My list is exactly those), otherwise no
- owned: yes (golden, "in my collection"), no, or part (book 1, 3) for a series you own some of
- liked: yes (♥), no, not for me, or not for me (hidden) when it is also hidden from the shelves
- rating: 1/5 to 5/5, empty when not rated
- added to list: date it went on My list (while it is there)
- started: date it was first marked in progress by a voice edit (the room itself does not record this yet)
- finished: date it was marked finished
- notes: your own notes (your note on the item, or the note you wrote when you added it)
- link: web address, for links, notebooks and things you added
- group: the group it belongs to within its wing, as in the galaxy, such as Cosmos & physics; empty for links and notebooks. Good for "what have I got on…"

| Room | ID | Want | In progress | Done |
|---|---|---|---|---|
| Books | B-0000 | Want to read | Reading now | Finished |
| Music | M-0000 | Want to hear | Listening | Heard |
| TV and Films | T-0000 | Want to watch | Watching | Watched |
| Games | G-0000 | Want to play | Playing | Played |

## How to update

Ask Claude in any chat to change something ("mark Project Hail Mary as finished, four stars"). Claude cannot edit these files directly, so it does this:

1. Find the item's ID (for example B-0042) in Books.md, Music.md, TV and Films.md or Games.md.
2. Create a new plain-text file in the Multimedia/_inbox folder named `change <date> <short description>.txt` (content type text/plain, not converted to a Google Doc).
3. Write one change per line: `<ID> | <field>: <value>`, for example:

```
B-0042 | status: Finished
B-0042 | rating: 4/5
M-0003 | notes: Best on headphones, late at night
```

Fields that can be changed: status (not started, or the room's own words in the table above), rating (1 to 5, or empty), notes (one line, or empty), owned (yes or no; not on a whole series), liked (yes, no or not for me), started and finished (a date YYYY-MM-DD, or empty). Nothing else changes: not IDs, titles or categories, and items cannot be removed this way.

To add something new, check it is not already listed, then create a file in the same folder named `add <date> <title>.txt` with one line per item, for example:

```
NEW | room: Books | title: The Dispossessed | creator: Ursula K. Le Guin | wing: Science Fiction | status: Want to read | owned: yes
```

Only room (Books, Music, TV and Films or Games) and title are needed. The others are optional: creator, year, wing (one of the room's wings in the Counts table below), status, owned (yes or no), notes and link (https). For a podcast, YouTube channel, Substack, newsletter or website, start the title with that word, as in `title: Podcast: The Rest Is History`, and give its link if you have it. To bring back something listed under "Removed from the shelves", add it the same way, by its title: it returns to its own shelf with its old ID. It appears here, with its ID, after the next morning's export.

Within 5 minutes the file is updated and a "voice edit" line is added to its Change log; the room catches up at its next sync, within about two hours in the daytime and often sooner. If nothing changed after 10 minutes, look in Multimedia/_inbox for a file renamed "rejected".

Headings in each room file: `## Wing › Shelf`. Shelves in each wing, in the room's order: the new shelf (New & latest, New & upcoming or New & trending), Favourites, then Links (Links & notebooks in Books). "Left the shelves" at the end keeps items you track that are no longer on a shelf. IDs (B-, M-, T-, G- and four digits) never change and are never reused.

## Counts

| Room | Items | Not started | Want | In progress | Done | Owned | Liked | Not for me |
|---|---|---|---|---|---|---|---|---|
| Books | 10 | 5 | 1 | 2 | 2 | 3 | 0 | 0 |
| Music | 2 | 2 | 0 | 0 | 0 | 1 | 1 | 0 |
| TV and Films | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 |
| Games | 2 | 2 | 0 | 0 | 0 | 0 | 1 | 0 |

| Room | Wing | Shelf | Items |
|---|---|---|---|
| Books | Artificial Intelligence | Favourites | 1 |
| Books | Science Fiction | Favourites | 5 |
| Books | Science | New & latest | 1 |
| Books | Science | Favourites | 1 |
| Books | Leadership & DevOps | Favourites | 1 |
| Books | Leadership & DevOps | Links & notebooks | 1 |
| Music | Focus & work | Favourites | 1 |
| Music | Anthems | Favourites | 1 |
| TV and Films | Films | Favourites | 1 |
| Games | Unwind & puzzle | Favourites | 2 |

## New this week

The seven days to 2026-01-08.

- Reading now: B-0002 | Dune (Books, 2026-01-05)
- Added by you: B-0010 | The Dispossessed (Books)
- Want to read: B-0010 | The Dispossessed (Books, 2026-01-05)
- Finished: B-0006 | A New Science Book (Books, 2026-01-05)
- Reading now: B-0007 | Cosmos (Books, 2026-01-03)
- Want to watch: T-0001 | Metropolis (TV and Films, 2026-01-05)
- Added by you: G-0002 | An Example Puzzle (Games)

## In progress

- B-0002 | Dune | Frank Herbert | Reading now (Books)
- B-0007 | Cosmos | Carl Sagan | Reading now (Books)

## Librarian's top picks

- B-0004 | A Wizard of Earthsea | Ursula K. Le Guin (Books): A sample.
- M-0001 | Kind of Blue | Miles Davis (Music): A sample.

## Needs attention

- Nothing.

## Change log
- 2026-01-04 | export 1 | Books: first full export: 9 items; Music: first full export: 2 items; TV and Films: first full export: 1 items; Games: first full export: 1 items | Claude
- 2026-01-08 | export 2 | Books: added B-0010; Games: added G-0002 | Claude
