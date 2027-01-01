# Requirements: The Reading Room

Purpose: a numbered, testable list derived from the specification, checked against the code in `src/`.
Source: [The Reading Room — Specification](https://claude.ai/artifact/ESArX6wEg94gSYiCtFVHNk) (v2 text plus v3 to v25 change log, last dated 15 Nov 2026).
Date: 7 Dec 2026.

How IDs are used: tests cite the ID in their name, for example `test('[REQ-012] ids are unique', ...)`. IDs are never reused; add new ones at the end. Test levels: Unit = pure logic or data; E2E = browser via Playwright; Visual = screenshot comparison; Manual = needs a human or the live artifact runtime (real Claude calls, voices, account database). Status is from a quick code search, not a full audit.

## Room and navigation

| ID | Requirement | Priority | Test level | Status in code | Notes |
|---|---|---|---|---|---|
| REQ-001 | The app shall build a round room of radius 4.4 m with four bookcases 2.0 m wide at 90° intervals. | Must | E2E | Implemented (20-scene-3d.js: R_ROOM, CASE_W) | Assert via exposed constants or camera positions. |
| REQ-002 | The app shall provide four bookcases: AI, Science Fiction, Science, Leadership & DevOps. | Must | Unit | Implemented (00-books-data.js: WINGS) |  |
| REQ-003 | Each bookcase shall carry a Links and notebooks shelf, a second shelf (New and coming soon; Latest AI + DevOps for Leadership), and four main shelves. | Must | E2E | Partly (20-scene-3d.js) | Learn shelf (AI) and Start here shelf (Leadership) also exist; Science and SF have no path shelf. Check shelf count per case. |
| REQ-004 | In hub mode the left and right arrow keys shall turn to the adjacent bookcase. | Must | E2E | Implemented (20-scene-3d.js keydown) | A/D also work. |
| REQ-005 | In hub mode the up arrow shall step up to the faced bookcase (shelf mode). | Must | E2E | Implemented (20-scene-3d.js) | W and Enter also work. |
| REQ-006 | In shelf mode the arrows shall slide along and climb between shelves. | Must | E2E | Implemented (20-scene-3d.js) |  |
| REQ-007 | Clicking a book shall take it and open the reader; Esc, the × button or a click outside shall put it back. | Must | E2E | Implemented (20-scene-3d.js, 10-reader.js) |  |
| REQ-008 | Keys L and N shall jump to the Links shelf and cycle to the next top shelf. | Should | E2E | Implemented (20-scene-3d.js) |  |
| REQ-009 | Dragging, the dock arrows and the on-screen pad shall navigate the room. | Should | E2E | Implemented (20-scene-3d.js) | Pointer and touch; real touch is Manual. |
| REQ-010 | Find a book shall list every collection entry and be operable by keyboard alone. | Must | E2E | Implemented (12-drawers.js, 10-body.html) | Screen-reader behaviour is Manual. |
| REQ-011 | If WebGL cannot start, the catalogue, reader, lists, journey and librarian shall still work. | Must | E2E | Implemented (99-start.js, #nogl) | Simulate by blocking WebGL context. |

## The collection and data integrity

| ID | Requirement | Priority | Test level | Status in code | Notes |
|---|---|---|---|---|---|
| REQ-012 | BOOKS shall contain no duplicate ids. | Must | Unit | Implemented (00-books-data.js) | Currently 0 duplicates. |
| REQ-013 | Every entry shall have a title and an author or source name. | Must | Unit | Implemented (00-books-data.js) | Currently 0 missing. |
| REQ-014 | Every entry shall have a bookcase (w) of ai, sf, sci or lead. | Must | Unit | Implemented (00-books-data.js) |  |
| REQ-015 | Every non-link entry shall have year, hook, syn, why and best; every Link shall have kind, url (https) and cad. | Must | Unit | Implemented (00-books-data.js) | Currently 0 missing; 37 entries have no tags (links) so tags must not be required. |
| REQ-016 | lvl shall be Light, Moderate or Demanding and len Short, Medium or Long where present. | Should | Unit | Partly (00-books-data.js) | Some entries have neither: confirm which kinds may omit them. |
| REQ-017 | Every id in a like[] list shall exist in BOOKS. | Must | Unit | Implemented (00-books-data.js) | Currently 0 broken. |
| REQ-018 | Every New and coming-soon entry shall have a valid ISO date, a status of coming or out, and a rank; learning-path entries (start:true) shall have status start. | Must | Unit | Implemented (00-books-data.js) | Amended 7 Dec 2026: the first test run found 17 learning-path entries with status start, which the original wording missed. |
| REQ-019 | An entry marked coming shall not have a date in the past at load time; the app shall turn it into out. | Must | Unit | Implemented (00-books-data.js; runtime flip in 60-likes-and-later.js kept as a safety net) | Fixed 7 Dec 2026: f_rising and f_bigmath marked out in the data. |
| REQ-020 | Ranks within each bookcase's New shelf shall be unique and consecutive from 1. | Should | Unit | Implemented (00-books-data.js) | Currently true. |
| REQ-021 | Learn (AI) and Start here (Leadership) path steps shall have unique, consecutive step numbers. | Must | Unit | Implemented (00-books-data.js: start) | AI has 9 steps, Leadership 6; spec gives no count. |
| REQ-022 | Every series shall have volumes, and volumes shall carry inSeries pointing at an existing series. | Must | Unit | Partly (00-books-data.js: SERIES) | 18 inSeries volumes across 17 series; verify the pointer target. |
| REQ-023 | Every id in OWNED_DEFAULT and AWARDS shall exist in BOOKS. | Should | Unit | Not found | Test to write; data exists. |
| REQ-024 | The collection shall have no fixed size: it mixes the owner's own books with recommendations, and holds as many as are useful and give a good experience. | Could | Manual | Implemented (00-books-data.js: 232 entries on 7 Dec 2026) | Owner decision 7 Dec 2026: replaces "226 entries, 208 shelf objects". Size is judged by usefulness, not counted. |
| REQ-025 | Spine thickness shall follow len; a series shall be thicker with more volumes; award winners shall carry a gold rosette. | Could | Visual | Implemented (20-scene-3d.js) |  |

## Features: reader, lists and journey

| ID | Requirement | Priority | Test level | Status in code | Notes |
|---|---|---|---|---|---|
| REQ-026 | A taken book shall open a four-page spread: title, synopsis, why read it, related books and actions. | Must | E2E | Implemented (10-reader.js) |  |
| REQ-027 | Below 760 px width the reader shall be one scrolling page and the pad hidden. | Should | E2E | Implemented (10-reader.js, styles.css) |  |
| REQ-028 | Owned (golden) state shall toggle per book or series volume and persist. | Must | E2E | Implemented (04-state.js: setOwned) |  |
| REQ-029 | Adding a book to the reading list shall give it a red ribbon and persist the id. | Must | E2E | Implemented (04-state.js: saveList) |  |
| REQ-030 | Copy list shall copy the reading list as numbered text. | Should | E2E | Implemented (12-drawers.js) | Clipboard needs a permission grant in Playwright. |
| REQ-031 | Each book shall carry a journey status (Want to read, Reading now, Finished), a 1 to 5 rating, a note and a finish date. | Must | E2E | Implemented (31-journey-sync-ambience.js) |  |
| REQ-032 | The journey summary shall show counts, books in progress, recent finishes and path progress. | Should | E2E | Implemented (31-journey-sync-ambience.js, 60-likes-and-later.js) | Spec says the summary is in the reading-list drawer; confirm. |
| REQ-033 | Coming-soon books shall show days to release, and a notice shall name books out within 7 days. | Should | Unit | Implemented (31-journey-sync-ambience.js: daysTo) | Extract daysTo so it can be tested with a fixed date. |
| REQ-034 | Surprise me shall pick a random single book that is not on the reading list. | Should | Unit | Implemented (12-drawers.js) | Pool excludes links and series volumes. |
| REQ-035 | Each shelf shall sort by buttons or a typed request such as 'oldest first'. | Should | Unit | Implemented (20-scene-3d.js: sort cases, regex) | Pure comparator logic is testable. |
| REQ-036 | Choosing time and mood shall make matching books glow. | Should | E2E | Implemented (30-librarian.js) |  |
| REQ-037 | On shelves, reading books shall carry an amber bookmark, finished a green band, want-to-read a blue tag. | Could | Visual | Implemented (60-likes-and-later.js v24) | Spec v24 text. |
| REQ-038 | Find a book shall filter by Reading now, Finished and Want to read. | Should | E2E | Implemented (60-likes-and-later.js) |  |
| REQ-039 | A welcome card shall introduce the room on first visit. | Could | E2E | Changed (removed in v19) | Spec's feature table still lists it; later change log removes it. |
| REQ-040 | NotebookLM notebooks shall be added with title, url, bookcase and note and shelved beside their books. | Should | E2E | Implemented (11-notebooks.js) |  |
| REQ-041 | A user shall be able to add books or sources to any bookcase and the additions shall persist. | Should | E2E | Implemented (42-add-your-own.js) | Spec v21. |

## The librarian and hologram

| ID | Requirement | Priority | Test level | Status in code | Notes |
|---|---|---|---|---|---|
| REQ-042 | Ask the Librarian shall answer typed and spoken questions from the shelves. | Must | Manual | Implemented (30-librarian.js) | Needs real Claude calls. Superseded 31 Dec by REQ-216. |
| REQ-043 | Without Claude access the librarian shall fall back to a simple shelf-based answer. | Should | E2E | Implemented (30-librarian.js fallback) | Stub the runtime to fail. Superseded 31 Dec by REQ-216. |
| REQ-044 | The librarian prompt shall include finished, in-progress and wanted books with their ratings. | Should | Unit | Implemented (31-journey-sync-ambience.js: libInputMsgs) | Test prompt string only. Superseded 31 Dec by REQ-216. |
| REQ-045 | The Hologram button shall cycle voice, text and off and remember the choice. | Should | E2E | Implemented (32-hologram.js) |Superseded 31 Dec by REQ-216. |
| REQ-046 | Spoken answers shall be shortened to about 600 characters while the full answer stays in the drawer. | Should | Unit | Implemented (32-hologram.js, cut at 620) | Ambiguous: 600 or 620. Superseded 31 Dec by REQ-216. |
| REQ-047 | The hologram shall leave at least 30 seconds between remarks and stay silent while a drawer is open. | Should | Unit | Implemented (32-hologram.js: quietUntil) |Superseded 31 Dec by REQ-216. |
| REQ-048 | The hologram shall make one suggestion after two quiet minutes. | Could | Unit | Partly (32-hologram.js) | Code shows 120000 ms idle plus 300000 ms gap; check. Superseded 31 Dec by REQ-216. |
| REQ-049 | Suggestions shall cover a book in progress, a release within 21 days, an owned unread book and the next path step. | Could | Unit | Implemented (32-hologram.js) |Superseded 31 Dec by REQ-216. |
| REQ-050 | Voice quality, speech recognition and Claude voice selection shall work on supported browsers. | Should | Manual | Implemented (30-librarian.js v14-v18) | Needs a human and real devices. |

## Animation, ambience and performance

| ID | Requirement | Priority | Test level | Status in code | Notes |
|---|---|---|---|---|---|
| REQ-051 | Magic shall switch every animation off, and shall start off under prefers-reduced-motion. | Must | E2E | Implemented (21-enchantment.js: MAGIC) |  |
| REQ-052 | With reduced motion, page turns shall be instant. | Should | E2E | Implemented (10-reader.js) |  |
| REQ-053 | The weather chip shall cycle auto, rain, snow, dry. | Should | E2E | Changed (31-journey-sync-ambience.js: auto, rain, snow, clear) | Label differs from spec. |
| REQ-054 | Window light shall follow London time of day. | Should | Unit | Implemented (30-librarian.js: londonHour) |  |
| REQ-055 | Music and room sounds shall start only from a button, have separate buttons, and pause in a hidden tab. | Must | E2E | Implemented (13-music-audio.js, 43-soundscapes.js) | Audibility is Manual. |
| REQ-056 | Room sounds shall have a volume control. | Could | E2E | Implemented (43-soundscapes.js v24) | Spec's known limits still say none. |
| REQ-057 | Pixel ratio shall be capped at 2. | Should | E2E | Implemented (20-scene-3d.js) |  |
| REQ-058 | Draw calls shall stay within the budget (350 or the latest per-bookcase figures) facing each bookcase. | Should | E2E | Not found (no test) | Use renderer.info; software renderer only. |
| REQ-059 | Live lights shall number 12 or fewer. | Should | E2E | Not found (no test) |  |
| REQ-060 | Rendering shall be throttled: about 8 fps behind an open book, 30 fps after 5 s idle, none in a hidden tab. | Should | E2E | Partly (46-performance.js) | Spec has no tolerances. |

## Data, storage and sync

| ID | Requirement | Priority | Test level | Status in code | Notes |
|---|---|---|---|---|---|
| REQ-061 | List, owned, journey and notebooks shall be saved in the browser under the documented keys. | Must | E2E | Implemented (04-state.js, 31-journey-sync-ambience.js, 11-notebooks.js) | Keys: reading-room-list-v1 etc. |
| REQ-062 | Journey entries shall merge per book by newest upd. | Must | Unit | Implemented (31-journey-sync-ambience.js) | Extract the merge function. |
| REQ-063 | On first contact, browser-only data shall be uploaded to the account database. | Must | Manual | Implemented (31-journey-sync-ambience.js) | Needs the artifact runtime. |
| REQ-064 | Account data shall win after first contact, except for changes made before the account answered. | Must | Manual | Implemented (31-journey-sync-ambience.js) |  |
| REQ-065 | Writes shall be queued one at a time per document. | Should | Unit | Implemented (syncFlush / SYNC.busy) |  |
| REQ-066 | If the database is unreachable, the room shall work from the browser copy. | Must | E2E | Implemented (31-journey-sync-ambience.js) | Tests run offline, so this is the default test condition. |
| REQ-067 | Sync between two real devices shall work. | Must | Manual | Not found (spec says never exercised) |  |

## Build and architecture

| ID | Requirement | Priority | Test level | Status in code | Notes |
|---|---|---|---|---|---|
| REQ-068 | The built page shall be one self-contained HTML file loading only three.js r128 and Google Fonts. | Should | E2E | Implemented (dist/index.html, build.sh) | Spec says 477 KB; check current size. |
| REQ-069 | The build shall reproduce the baseline until cleanup starts. | Should | Unit | Implemented (tests/build.spec.js) |  |
| REQ-070 | A failure in any wrapped 3D addition shall leave the room running. | Should | E2E | Implemented (try/catch wrappers) | Assert no uncaught page errors. |

## Questions for the owner

1. ~~Collection size~~ Answered 7 Dec 2026: no fixed size (see REQ-024).
2. Several statements lack numbers or tolerances: "about 600 characters", "two quiet minutes", "about 8 per second". What tolerance counts as a pass?
3. The spec's feature table still lists the welcome card and says room sounds have no volume control; later notes contradict both. Should the spec be updated?
4. ~~Stale "coming soon" dates~~ Answered 7 Dec 2026: fix the data (see REQ-019); the runtime flip stays as a safety net.
5. Weather mode: the spec says "dry"; the code says "clear". Which name is right?
6. Are Science and Science Fiction meant to have no path shelf, while AI (9 steps) and Leadership (6 steps) do?
7. "Every librarian answer is spoken", "feels fast", and the visual descriptions of the worlds are not testable as written. What would you accept as evidence?
8. Performance budget: the v2 table (350 draw calls, 12 lights) predates v25's per-bookcase figures. Which budget is current?
9. Is the mobile breakpoint 760 px wide only (reader) or also 500 px tall (phone layout)? The spec uses both.
10. What counts as a pass for two-device sync, given it needs real devices?

## Implemented but not in the spec

- Music Room, Screening Room and Games Room, each with its own catalogue and four bookcases (01-music-data.js, 02-screen-data.js, 03-games-data.js, 50-music-room.js, 52-games-room.js).
- The Rotunda hub with a door to each room and a room switcher (keys 1 to 4) (51-rotunda.js). The hub (the hall of doors and the Rooms list) is replaced by the Atrium as the way to choose a room (REQ-171, 13 Dec 2026), and its code was removed the same evening; the room switcher, keys 1 to 4 and the doors in each room's walls stay.
- Space view, once called the Constellation (69-galaxy-rules.js, 69b-galaxy-art.js, 70-constellation.js).
- Golden items steering replacements in every room (60-likes-and-later.js). The Curator persona went with REQ-216.
- Play buttons opening albums in Amazon Music or YouTube Music (60-likes-and-later.js).
- Performance module with render scheduling (46-performance.js).
- Unique painted walls per world and world lights (41-world-lights.js, 45-walls.js).
- Per-world soundscapes with volume slider (43-soundscapes.js).
- Chart table console on the bridge (44-chart-table.js; the spec calls it the helm console).
- Add-your-own drawer for shelf additions (42-add-your-own.js).
- Shelf-edge labels and zoom from the room centre (pinch, Ctrl+scroll, + and -) (60-likes-and-later.js).
- Wheel-of-fortune spin: flick the rotunda and it coasts to the nearest bookcase (80-spin.js).
- Phone layout with a Menu bottom sheet (42-add-your-own.js).
- Hologram librarian with voice input, device voice choice and per-visit insights (30-librarian.js, 32-hologram.js). Retired 31 Dec by REQ-216.
- "Do you like it?" taste feedback (60-likes-and-later.js). Replacements now wait in New for you (REQ-215).

## Book states in the galaxy (added 7 Dec 2026)

Drafts REQ-071 to REQ-086 are in `docs/design/book-states-requirements-review.md` (design PR #3). Those below are now implemented and tested.

| ID | Requirement | Priority | Test level | Status | Notes |
|---|---|---|---|---|---|
| REQ-078 | An item that is Yours and on the list but not Reading shall not orbit. | Must | E2E | Implemented (70-constellation.js) | Regression test for the owner's report. tests/galaxy-states.spec.js |
| REQ-087 | While the galaxy is open, it shall reflect every change to Yours or reading status at once, whatever surface or device made it. | Must | E2E | Implemented (04-state.js `bookstates` event; 70-constellation.js `syncStates`) | Bug fixed 7 Dec 2026: the galaxy read states only when it opened. |
| REQ-088 | Marking an item Finished shall record the date, from every surface. | Must | E2E | Implemented (70-constellation.js) | Bug fixed 7 Dec 2026: Finished from the galaxy card saved no date, so it was missing from yearly counts. |
| REQ-072 | The reading list shall be all items whose journey is Want or Reading; no separate list store shall exist. | Must | Unit + E2E | Implemented (05-book-state.js; 04-state.js `saveList`) | Owner decision 7 Dec 2026. Removing an item from the list clears its status, so a Reading item also leaves orbit. tests/book-state.spec.js, tests/reading-list.spec.js |
| REQ-085 | Journey changes shall sync per item, newest change wins. | Must | Unit | Partly (journey and so the list: yes; Yours still syncs as one map) | Yours moves to the same rule in a later PR. |
| REQ-089 | The old stored reading list, in the browser and in the account, shall be migrated once: items with no status become Want, in their old order; other statuses are kept; the old account copy is then deleted. | Must | Unit + E2E | Implemented (31-journey-sync-ambience.js) | Added 12 Dec 2026. E2E uses a fake account database (tests/helpers.js `fakeRuntime`). |
| REQ-090 | Statuses that arrive from the account (another device, or a new browser) shall update My list, its count and the shelf ribbons straight away, keeping the order books were added in. | Must | E2E | Implemented (31-journey-sync-ambience.js) | Added 12 Dec: found while taking screenshots for the manual test guide |
| REQ-091 | The Screening Room shall know the owner's services: Netflix, Prime Video, Apple TV, Disney+, HBO Max (from Christmas 2026), BBC iPlayer and ITVX. | Must | Unit | Implemented (06-watch.js) | Added 12 Dec, owner's choice |
| REQ-092 | Where a title is available (UK) shall come only from a checked, dated source, never a guess. Service names must be known; a title-page link must be on that service's site. | Must | Unit (data) | Implemented: 53 titles checked on JustWatch UK, 12 Dec 2026; titles JustWatch doesn't list (YouTube channels, podcasts, live events) have no entry | Added 12 Dec |
| REQ-093 | A title on the owner's services shows one button per service, theirs first: "Watch on" opens the title's own page where it is known, otherwise "Find on" searches that service for the title. Links open outside the room, which usually opens the app on a phone or tablet. The room cannot press play inside another app. | Must | Unit + E2E | Implemented; title links from JustWatch for most titles. Disney+, HBO Max and ITVX have no usable public search, so without a title link they open the service's home page | Added 12 Dec |
| REQ-094 | A title-page link is used only if it is https on that service's own site; otherwise the search link is used. | Must | Unit | Implemented | Added 12 Dec |
| REQ-095 | The "On my services" filter shows only titles on at least one of the owner's services. | Must | Unit | Implemented | Added 12 Dec |
| REQ-096 | The HBO Harry Potter series is on the trending Series shelf (coming 25 Dec 2026, HBO Max), and the eight films are under Films, on HBO Max. | Must | Unit (data) | Implemented: films on HBO Max and ITVX (JustWatch UK); series date from UK news | Added 12 Dec |
| REQ-097 | Strong BBC iPlayer and ITVX titles that fit the four sections shall be added, with checked availability. | Should | Unit (data) | Implemented: Mr Bates vs The Post Office (ITVX), The Capture, AI Confidential with Hannah Fry, Planet Earth III (iPlayer) | Added 12 Dec |
| REQ-098 | In the Screening Room galaxy, "Start watching" marks the title Watching and opens it on one of the owner's services, preferring a service with the title's own page (so a phone opens that service's app on the title); once Watching, the card offers "Watch on" that service. A title not on the owner's services keeps the plain button. | Must | Unit + E2E | Implemented | Added 12 Dec (owner request) |
| REQ-099 | Find a book / album / title / game has a search box. Every word typed must appear in the title, maker, year, tags or listed tracks; case and accents are ignored. | Must | Unit + E2E | Implemented | Added 12 Dec (owner request) |
| REQ-100 | In the Music Room, when a search finds nothing (or not the one), the Curator can fetch it: Claude names one real album it is sure of (never a guess; "not sure" adds nothing and says so). The album is saved to the library as the Curator's addition, in the section it fits, then opened so Play is one tap away. An album already on the shelves is opened, not added twice. Without Claude on the page it explains it cannot fetch. | Must | Unit + E2E | Superseded by REQ-101 to REQ-107 | Added 12 Dec; superseded 12 Dec (owner asked to choose from all matching albums) |
| REQ-101 | In the Music Room search, the owner asks the Curator with a button ("Ask the Curator for albums matching …"), or Enter when nothing on the shelves matches. The Curator is never asked automatically while typing. | Must | E2E | Implemented | Added 12 Dec (agreed feature review) |
| REQ-102 | The Curator lists every real album it is sure matches the search (album name: same-named albums; artist: studio albums, oldest first; song: albums it is on; style: well-regarded albums), at most 25 per ask, with "Ask for more" when it says there are more. It never guesses; unsure albums are left out; repeats and unusable entries are dropped. Each row shows title, artist · year · section. | Must | Unit + E2E | Implemented | Added 12 Dec (owner: "all albums that match") |
| REQ-103 | Each Curator row says "On your shelves" when the album is already there, "You passed on this" when the owner marked it Not for me, otherwise "＋ Add". Shelf matches appear first under "On your shelves", Curator results under "From the Curator". | Must | Unit + E2E | Implemented | Added 12 Dec |
| REQ-104 | Nothing is added until the owner taps a row, even when there is only one match. Tapping an owned album opens it; tapping another fetches its description, saves it as the Curator's addition with the search that found it, then opens it with Play ready. If saving fails, the list stays. | Must | Unit + E2E | Implemented | Added 12 Dec |
| REQ-105 | When the Curator is sure of no album it says so (with its reason) and adds nothing. When Claude is unavailable, errors or times out, it says it could not be reached and the owner can ask again. | Must | E2E | Implemented | Added 12 Dec |
| REQ-106 | Curator results survive re-drawing the list (typing, filters) for the same search, and a reply for an older search never shows under a newer one. Double taps never send two requests or add an album twice. | Must | E2E | Implemented | Added 12 Dec (review findings) |
| REQ-107 | On a phone, the filter chips fold away while a search is typed (when no filter is set), so results stay in view. | Should | E2E | Implemented | Added 12 Dec (design review) |
| REQ-108 | REQ-101 to REQ-107 apply in every room, in that room's words: the Reading Room (books; by author; title, author, series or subject), the Music Room (albums), the Screening Room (films and series; title, director or creator, actor, franchise or genre) and the Games Room (games; title, studio, series or genre). A link or channel with the same name never counts as already having the item. Only items already released are listed. Beside each row the room's "on the go" choice (Reading now, Listening, Watching, Playing) does the same and also sets the journey to on the go (setJourney, st "reading"), so it shows in the Atrium's On the go; for one already on the shelves it marks it on the go and opens it. Nothing changes until a tap. | Must | E2E | Implemented | Added 13 Dec (owner: "apply the feature across all rooms"); on the go choice added 13 Dec evening (the owner had marked games where only Want was offered) |

## Places beside the rooms: the foundation (13 Dec 2026, plan: docs/plans/rotunda-places.md)

| ID | Requirement | Priority | Test | Status | Notes |
|---|---|---|---|---|---|
| REQ-109 | One catalogue of everything is available in every room: books, albums, films and series, games (with their new and upcoming lists) and the owner's additions from every room, each with its room. The books are copied before another room empties the shelves. | Must | Unit + E2E | Implemented | Added 13 Dec |
| REQ-110 | For any item from any room, the catalogue says where the owner is with it: want, on the go, finished, passed on, owned or none. | Must | E2E | Implemented | Added 13 Dec |
| REQ-111 | A place (the Atrium, the Island, Threads, Exhibitions) registers once and then appears in the ⋯ More menu and in the Atrium's Places list (REQ-171; this replaced "in Rooms", the hall of doors or the Rooms list, both removed 13 Dec). While it is open the room behind pauses and gets no keys; Escape closes it and focus returns. | Must | E2E | Implemented | Added 13 Dec |
| REQ-112 | Only one place, or the space view, is open at a time: opening one closes the other. | Must | E2E | Implemented | Added 13 Dec |
| REQ-113 | Any item can be opened from any place: an item from this room opens here; one from another room goes through that room's door and opens on arrival (in the room, not its galaxy). An unknown item says so. | Must | E2E | Implemented | Added 13 Dec |
| REQ-114 | The note left for the next page is read and deleted at once, so it can never loop; it is ignored when older than 90 seconds; an item no longer on the shelves is reported gently. | Must | E2E | Implemented | Added 13 Dec |
| REQ-115 | One set of room colours is used everywhere: books ember, music teal, screen violet, games green. The CSS variables `--room-*`, the doors in each room's walls and the sky's galaxies all use the same values (the door hall named here first was removed 13 Dec); gold is kept for "yours". | Must | E2E | Implemented | Added 13 Dec (owner approved the palette) |

## The Island (REQ-120 to REQ-139)

| ID | Requirement | Priority | Test | Status | Notes |
|---|---|---|---|---|---|
| REQ-120 | The Harbour's week starts on Monday (ISO weeks, the year of the week's Thursday), so its lights can change each Monday. | Must | Unit | Implemented | Added 13 Dec, Harbour slice 1 |
| REQ-121 | The Harbour has four small islands, one per room (the Library Rock, Song Holm, Picture Pier, Arcade Isle), with their landmarks in the room colours, around the Rotunda's harbour, open channels between them, a calm sail (under 25 seconds) from the harbour mouth. | Must | Unit | Implemented | Added 13 Dec, Harbour slice 1 |
| REQ-122 | The boat never crosses land: a point on an island, its pier, the Rotunda's headland or beyond the open sea is moved to the nearest open water; a tap on an island sails to its shore. | Must | Unit | Implemented | Added 13 Dec, Harbour slice 1 |
| REQ-123 | Sailing is gentle: top speed 5 m/s, wide turns, it stops where you tapped; ↑ sails on, ← → steer, ↓ eases off; it slides along a shore it glances and simply stops at one it meets head on. | Must | Unit | Implemented | Added 13 Dec, Harbour slice 1 |
| REQ-124 | The Harbour appears in the ⋯ More menu and the hall's places, opens over the paused room, shows "Welcome to the Harbour" (with Cast off) on the first visit only, remembered in browser storage; Leave or Escape returns to the room. | Must | E2E | Implemented | Added 13 Dec, Harbour slice 1 |
| REQ-125 | Tapping or clicking the water sails the boat there; the arrow keys steer, sail on and ease off; the place plate says where you are. | Must | E2E | Implemented | Added 13 Dec, Harbour slice 1 |
| REQ-126 | The Harbour is kind to a phone: pixel ratio at most 1.5, it draws only while something moves (with reduced motion, no swell or camera drift, so it rests), and Leave disposes of the whole 3D scene. | Must | E2E | Implemented | Added 13 Dec, Harbour slice 1 |
| REQ-127 | Sailing about the Harbour changes nothing in the journey or the library. | Must | E2E | Implemented | Added 13 Dec, Harbour slice 1 |
| REQ-128 | The Harbour's camera looks out at about 40 degrees (46 on a tall phone), not straight down, and stands far enough back that all four islands fit across the screen at the harbour mouth, on a phone as on a desktop. | Must | Unit | Implemented | Added 13 Dec, after the slice 1 review |
| REQ-129 | The Harbour shows this week's lights: up to ten per room, drawn from the whole catalogue by a draw seeded on the ISO week (the same all week, new on Monday), leaving out anything already on your journey, owned, passed or added by you; a room with fewer items shows fewer lights, never padded. One you answered stays out there until Monday. | Must | Unit | Implemented | Added 13 Dec, Harbour slice 2a |
| REQ-130 | Each light sits round its own island on open water (never on land, nearer its own island than any other, at least 5 m from the next), as a buoy, a jetty lantern or a beach light; the boat comes alongside 4 m off it on open water. | Must | Unit | Implemented | Added 13 Dec, Harbour slice 2a |
| REQ-131 | The lights glow in their room's colour (gold once kept, out once passed); each has a 44 px target over it that a tap, a click or Tab then Enter sails you alongside; its label never names a title you have not found. The plate says "Found N of M this week". | Must | E2E | Implemented | Added 13 Dec, Harbour slice 2a |
| REQ-132 | Alongside a light a card opens (a right-hand panel on a desktop, a bottom sheet on a phone): island and kind of light, title, maker and year, the hook, "Want to read/hear/watch/play", "Not for me", "Leave it", and "Leave it and the … stays lit until Sunday."; Escape closes the card. | Must | E2E | Implemented | Added 13 Dec, Harbour slice 2a |
| REQ-133 | "Want to …" sets the journey to Want through the rooms' own journey (setJourney), turns the light gold and says "Added … to Want to … in … · Undo"; Undo restores the journey as it was. Beside it, the room's "on the go" choice (Reading now, Listening, Watching, Playing) sets the journey to Reading the same way, so it shows in the Atrium's On the go, with the same Undo; Want to … stays the main choice. | Must | E2E | Implemented | Added 13 Dec, Harbour slice 2a; on the go choice added 13 Dec evening |
| REQ-134 | "Not for me" marks it passed through the rooms' own taste list (TASTE.dislike) and puts the light out, and, like a room's own Not for me, puts it on the rooms' hidden list (HIDDEN, in browser storage and the account's state/taste) so its room's shelf drops it (when that room opens; the room underneath on leaving the Harbour), without asking the Curator for a replacement. Undo restores the taste and the hidden list exactly. "Leave it" changes nothing in the journey or the library. | Must | E2E | Implemented | Added 13 Dec, Harbour slice 2a; hiding from the shelf added 13 Dec (owner decision) |
| REQ-135 | The lights you have sailed alongside this week are saved to the account database (state/harbour: week and ids) and browser storage; a new week starts afresh. | Must | E2E | Implemented | Added 13 Dec, Harbour slice 2a |
| REQ-136 | The Harbour's welcome explains the lights (tap, click or Tab then Enter; ten round each island, new every Monday; nothing added unless you keep it), and is shown once more to everyone (welcome v2). | Should | E2E | Implemented | Added 13 Dec, Harbour slice 2a |
| REQ-137 | A chip shows the nearest light not yet found, "Nearest light · Song Holm · north-east" (compass in words, north up); a tap, or N on a keyboard, sails alongside it. On a phone it sits at the bottom between Chart and Journal; on a desktop Chart (C), Journal (J) and Leave (Esc) sit along the top. | Must | Unit + E2E | Implemented | Added 13 Dec, Harbour slice 2b |
| REQ-138 | The journal, "This week's log" (J or Journal): the week's dates ("7 to 13 December"), found N of M, kept K, "New lights arrive on Monday", a bar per island, and each island folding open to the lights found (title, kind of light, Want to … in gold, Seen or Not for me); a row closes the journal and sails alongside its light (three times the speed, as the chart's Sail there; with reduced motion, straight alongside), opening its card on arrival. Lights not yet found are only counted ("36 lights still out there"), never named. Opening it changes nothing. | Must | Unit + E2E | Implemented | Added 13 Dec, Harbour slice 2b; rows sail to the light 13 Dec (owner decision) |
| REQ-139 | The chart (C or Chart): a flat paper chart, north up, with the islands, the Rotunda, the boat and a mark per light (dot not found, ring seen or passed, gold kept), each reachable with Tab and Enter; a mark's note ("Song Holm · a buoy · not found yet · a short sail north-east") has Sail there, which sails alongside at three times the speed (with reduced motion, straight there). Nearest light picks the nearest mark; Show as a list gives the same lights as rows. Unfound marks never name a title; Escape closes the note, then the chart; opening it changes nothing. | Must | E2E | Implemented | Added 13 Dec, Harbour slice 2b |

## The Atrium (REQ-140 to REQ-149, then REQ-170 to REQ-172: its own block was full)

| ID | Requirement | Priority | Test | Status | Notes |
|---|---|---|---|---|---|
| REQ-140 | Retired 1 Jan 2027: the day's first open belongs to Today (REQ-263). The Atrium opens from its button and the menus, and by itself only where 3D does not work (REQ-268). Was: the Atrium opens by itself on the first open of each day. | Must | E2E | Retired | Added 13 Dec (owner: front door; 4 am) |
| REQ-141 | On the go lists everything marked Reading in all four rooms, most recently touched first, at most two per room, each with its maker and a cue in the room's words ("Reading since 2 Dec", "Listening since Thursday") and "Here" or that room's small door. Items untouched for 30 days drop off On the go but stay in the journey. | Must | Unit + E2E | Implemented | Added 13 Dec (owner: 30 days) |
| REQ-142 | Lately finished shows what was finished in the last 14 days, newest first ("Watched · 9 Dec"). | Must | Unit + E2E | Implemented | Added 13 Dec |
| REQ-143 | Under the skylight: a greeting for the time of day, the date and time, and the weather mood at the windows; the skylight shows the time of day and the weather. | Should | Unit + E2E | Implemented | Added 13 Dec |
| REQ-144 | One line from the Curator, made once a day, kept, and the same on every device (the account's state/atrium document). It may name only titles from the catalogue, and those titles can be tapped to open them; a reply naming anything else is not shown. Offline or without Claude there is no line and no error. | Must | Unit + E2E | Implemented | Added 13 Dec Superseded 31 Dec by REQ-216 and REQ-217. |
| REQ-145 | Looking round the Atrium changes nothing in the journey or the library. | Must | E2E | Implemented | Added 13 Dec |
| REQ-146 | The four room doors (the last room ringed, "You were here"; the others count what is on the go there) lead through the existing door walk; items open with open-anywhere (here, or through their room's door); Places lists the registered places. | Must | E2E | Implemented | Added 13 Dec |
| REQ-147 | Getting back: the room plate's "THE ROTUNDA" label is a 44 px Atrium button (desktop: "ATRIUM" in the label's caps), and the Atrium is first in the ⋯ More menu. Escape or the room button closes it, back into the room (or its galaxy, if that was open). | Must | E2E | Implemented | Added 13 Dec |
| REQ-148 | Quiet states: with nothing on the go, a gentle note and no Lately finished; offline, a grey "Offline · everything on your shelves is still here" chip, no weather and no Curator line. Phone: one column; desktop: two columns. Every target is at least 44 px. | Must | E2E | Implemented | Added 13 Dec Amended 31 Dec: there is no Curator line (REQ-216). |
| REQ-149 | The greeting uses the owner's name ("Good morning, Chris") once they have given it. The Atrium and Today ask, "What should I call you?"; the name is kept in browser storage and the account (`state/profile`), never in the code, so every device greets the same way. Tapping the name in the Atrium changes it, as does a button in Today. | Must | Unit + E2E | Implemented | Amended 1 Jan 2027 (Today). Added 13 Dec (owner asked for their name) |
| REQ-170 | Retired 1 Jan 2027: replaced by REQ-263. Was: the Atrium is the front door, on the first open of each day on this device (a day starts at 4 am). | Must | E2E | Retired | Added 13 Dec (Atrium as the arrival hall) |
| REQ-171 | The Atrium is the way to choose a room or a place: the ⋯ More menu's old "Rooms" entry is now "⌂ Atrium" (first in the menu, the only Atrium entry there) and opens the Atrium, whose four doors lead to the right rooms; the room's own door just closes it. The old hall of doors and Rooms list are removed (code, styles and tests, 13 Dec evening tidy-up). On a phone the menu's entries stay shown once Menu is tapped, and the room plate's Atrium button also leads back. Replaces the hall of doors and the Rooms list as the way in (REQ-111's "in Rooms"). | Must | E2E | Implemented | Added 13 Dec |
| REQ-172 | On a phone (390 px wide), tapping Menu opens a full-width bottom sheet: the Menu button itself stays on screen, and every entry in the sheet is inside the screen (nothing cut off at the right edge), at least 44 px tall, with readable labels in two columns. | Must | E2E | Implemented | Added 13 Dec (tidy-up). The next free id after REQ-171; it sits here because REQ-171 put the way back in this sheet. |

## Threads (REQ-150 to REQ-159)

| ID | Requirement | Priority | Test | Status | Notes |
|---|---|---|---|---|---|
| REQ-150 | A thread is one book, one album, one film or series and one game, all from the owner's own catalogue (every id must be in it), never anything they passed on ("Not for me"), with a theme. Threads and exhibitions share one shape: {id, kind thread or show, title, note, items, by, created}. Titles shown always come from the catalogue, never from the Curator's text. | Must | Unit | Implemented | Added 13 Dec (threads slice 1) |
| REQ-151 | Threads is a place (⋯ More menu, Rooms). Its home shows Your threads as cards: the title, "1 of 4 finished", and four covers hanging on the thread's coloured string, each with its status in that room's words and a shape as well as a colour. With none: "No threads yet", how to start one, and Start with a theme. | Must | Unit + E2E | Implemented | Added 13 Dec |
| REQ-152 | One thread opens on parchment: who made it, the title, progress and the date it was started, the note ("Why these belong together"), and four rows (medium and room, title, maker and year, status). Tapping a row opens the item in its own room (here, or through that room's door). An item no longer in the catalogue is shown gently. Reopening Threads returns to the thread you left from. | Must | E2E | Implemented | Added 13 Dec |
| REQ-153 | "Thread this" sits in the reader under the status, for anything in the catalogue. Step 1: name the theme. Step 2: the starting item is fixed and the owner chooses one from each other room by searching that room's catalogue (passed items are never offered). Once all four are chosen the Curator writes a short note (Claude, from the four catalogue entries); the owner can ask again or edit it themselves. Saved as one small document (state/threads) with a copy in browser storage. Making or viewing threads never changes the journey or the shelves. | Must | Unit + E2E | Implemented | Added 13 Dec Superseded 31 Dec by REQ-220. |
| REQ-154 | The ⋯ menu on a thread: Rename, Edit the note, Delete thread (asks for a second tap). Escape closes the menu or the editor first, then goes back. | Must | E2E | Implemented | Added 13 Dec (Swap and "Ask the Curator to rewrite" come in slice 2) |
| REQ-155 | When the Curator is unavailable (no Claude, an error or 30 s without a reply) the thread still saves, showing "No note yet". | Must | E2E | Implemented | Added 13 Dec |
| REQ-156 | Threads follow the account: a newer copy in the account database replaces the one here (and is kept in browser storage); a newer copy here is sent up. | Must | E2E | Implemented | Added 13 Dec |
| REQ-157 | The Curator proposes threads, only from the owner's own catalogue and never anything they passed on (things already on a thread are left out while a room has enough others). Claude picks by id from a list it is given; a proposal with an unknown id, an item from the wrong room or a passed item is dropped, never patched, and item titles shown always come from the catalogue. Threads home shows "From the Curator · N this week" under Your threads: dashed cyan cards with the theme, a one-line note, the four on the string with their titles (on the cards' compact lines and covers a long title is cut at its colon, "AI Snake Oil: What Artificial Intelligence Can Do…" shows "AI Snake Oil"; full titles stay in the viewer and for screen readers), **Keep** (becomes one of your threads, made by the Curator) and **Not now** (hidden for the week). A pair is asked for once per ISO week (new each Monday) once the owner has a thread, and cached in state/threads-week and browser storage, so opening Threads again asks nothing. With no threads, **Ask the Curator for three** sits beside Start with a theme, and hides while proposals are on screen (it comes back if they are all kept or set aside and there are still no threads). Nothing in the journey or the shelves changes, even on Keep. | Must | Unit + E2E | Implemented | Added 13 Dec (threads slice 2); Ask hides while proposals show, and long titles cut at the colon, 13 Dec (owner decisions) Amended 31 Dec by REQ-220: asks only when tapped. |
| REQ-158 | Step 1 of "Thread this" offers three theme ideas from the Curator (fetched when it opens) as well as "Name the theme yourself"; tapping one fills the theme, typing your own replaces the choice. | Should | Unit + E2E | Implemented | Added 13 Dec (threads slice 2) |
| REQ-159 | When the Curator is unavailable or its reply is unusable, everything stored still shows, with "The Curator is resting just now… Thread this still works: choose the four yourself, and the note can wait until later." Step 1 then reads "The Curator is resting: name the theme yourself." Nothing is made up. | Must | E2E | Implemented | Added 13 Dec (threads slice 2) |

## Exhibitions (REQ-160 to REQ-169)

| ID | Requirement | Priority | Test | Status | Notes |
|---|---|---|---|---|---|
| REQ-160 | Exhibitions are weekly: a new show each Monday (the ISO week, like the Island's lights), up until Sunday. Dates are written out ("Until Sunday 20 December"). | Must | Unit | Implemented | Added 14 Dec (exhibitions slice 1) |
| REQ-161 | The Curator (Claude) chooses only from a numbered list of the owner's own catalogue ids, never anything passed on ("Not for me"): things the owner knows first, plus some still unexplored, a different slice each week; last week's pieces are left out while a room has enough others. | Must | Unit + E2E | Implemented | Added 14 Dec |
| REQ-162 | The reply is checked strictly: unknown, passed, unlisted and repeated ids are dropped; the show is refused when fewer than 6 pieces remain, they span fewer than 3 rooms, or there is no theme or wall text. At most 9 pieces and 4 paragraphs. Titles, makers and years always come from the catalogue. | Must | Unit + E2E | Implemented | Added 14 Dec |
| REQ-163 | The week's show is kept as one small document, state/exhibitions {week, show, past, upd}, with a copy in browser storage (the newer copy wins), so reopening or reloading the same week asks nothing. When the week turns, the show moves to the archive (newest first, at most 12). | Must | Unit + E2E | Implemented | Added 14 Dec |
| REQ-164 | Exhibitions is a place: in the Atrium's Places and the ⋯ More menu. | Must | E2E | Implemented | Added 14 Dec Superseded 31 Dec by REQ-220. |
| REQ-165 | The show on a parchment wall: "This week's exhibition", the theme, the dates with a brass "Until Sunday …" plate, the wall text (2 to 4 paragraphs, drop capital) signed "Wall text by the Curator" in cyan, a contents line, then 6 to 9 framed pieces under picture lights, each with a museum label (numeral, medium and year, title, maker, the Curator's line, status in that room's words). | Must | E2E | Implemented | Added 14 Dec |
| REQ-166 | Each label's "Open here ›" or "Open in the … Room ›" opens the item through openItemAnywhere. Visiting changes nothing in the journey or the shelves. | Must | E2E | Implemented | Added 14 Dec |
| REQ-167 | Phone: the pieces run down the wall. Desktop (900px and wider): the wall text stays on the left and the pieces hang along a brass rail running sideways, moved with ‹ ›, the arrow keys or a swipe. "Earlier shows" lists past shows grouped by week ("Week of Monday 14 December 2026", "closed Sunday 20 December"); each reopens read-only in the same viewer ("Closed …"). Escape goes back a step, then leaves. | Must | E2E | Implemented | Added 14 Dec |
| REQ-168 | When the Curator is unavailable or its reply is unusable: last week's show stays up, "Staying a little longer", with "The Curator is resting just now… stays up until it is." and Try again; with no show at all, "No show on the wall yet", that a new show is hung each Monday, and Try again. Nothing is made up. | Must | E2E | Implemented | Added 14 Dec |
| REQ-169 | Calm and accessible: 44px targets, keyboard reachable with visible focus, no light flicker or animation, and with reduced motion the rail moves without smooth scrolling. British spelling. | Must | E2E | Implemented | Added 14 Dec |

## The catalogue in Google Drive (REQ-173 to REQ-182, plan: docs/plans/drive-export.md)

| ID | Requirement | Priority | Test | Status | Notes |
|---|---|---|---|---|---|
| REQ-173 | The whole collection of every room (favourites, series with their volumes, new & latest, the weekly refresh, links and the owner's additions) is exported to the five existing files in the Drive folder "Multimedia": Books.md, Music.md, TV and Films.md, Games.md and Overview.md. They are updated in place (same file, same ID, same link); no new files or copies are made. | Must | Manual | Implemented | Added 21 Dec. Written through the Drive inbox and an Apps Script, since the connector cannot replace a file's contents (see the plan) |
| REQ-174 | Headings follow the app's own structure with its names: `# Room`, then `## Wing › Shelf` (the four wings per room, as renamed in that room). No new groupings, none flattened. | Must | Unit | Implemented | Added 21 Dec |
| REQ-175 | Every item has a stable ID (B-, M-, T-, G- and four digits), kept in the Drive files themselves (the `id:` line, and `next ids` in Overview.md); an ID is never changed or reused, and an item that leaves a shelf keeps its ID if it has any tracking. | Must | Unit | Implemented | Added 21 Dec |
| REQ-176 | Every item is written in one fixed shape, one field per line, in a fixed order, with empty fields left in place: id, creator, year, categories, also in, type, status, owned, liked, rating, added to list, started, finished, notes, link, change log. | Must | Unit | Implemented | Added 21 Dec |
| REQ-177 | Tracking fields use the rooms' own labels: status in that room's words (Want to read / Reading now / Finished; Want to hear / Listening / Heard; Want to watch / Watching / Watched; Want to play / Playing / Played) or "not started"; owned (golden) yes, no or part (series); liked yes, no or not for me; rating 1 to 5; notes as written. | Must | Unit | Implemented | Added 21 Dec |
| REQ-178 | An item in more than one place (a series volume, a fresh book that is also a path step, an addition made in two wings) is listed once under its main place, with the others under "also in". | Must | Unit | Implemented | Added 21 Dec |
| REQ-179 | Overview.md holds: date of the last update; a key to every status, flag and allowed value; counts per room, per wing and shelf and per status; new this week; in progress across all rooms; the guides' top picks (from the owner's own catalogue only, never invented); needs attention. | Must | Unit | Implemented | Added 21 Dec |
| REQ-180 | Each file keeps its "Change log" section at the end and gains one line per update (date, version, what changed, who). | Must | Unit | Implemented | Added 21 Dec |
| REQ-181 | The app records when an item was started (Reading now, Listening, Watching or Playing first set), so "started" can be filled; until then it stays empty. | Should | Unit | Proposed | Added 21 Dec. Not tracked today |
| REQ-182 | The files are updated after every weekly refresh and whenever an item is added or removed or its status changes. | Must | Manual | Implemented | Added 21 Dec. Every two hours from 07:41 to 19:41 since 31 Dec (REQ-209); daily before that |

## The Drive files as the master copy (REQ-183 to REQ-197, plans: docs/plans/drive-master.md, docs/plans/drive-contract.md)

| ID | Requirement | Priority | Test | Status | Notes |
|---|---|---|---|---|---|
| REQ-183 | A voice edit from any Claude chat is a plain-text file in Multimedia/_inbox whose name starts with "change", one change per line: `<ID> | <field>: <value>`. Only status, rating, notes, owned, liked, started and finished can change, with the values in Overview's Key; IDs, titles and categories never change, and owned cannot be set on a whole series. | Must | Unit | Implemented | Added 21 Dec |
| REQ-184 | The Apps Script applies change files every 5 minutes, oldest first, to the item in place, setting the side fields the room would (on my list, added to list, started, finished). Good lines are applied, bad ones skipped and named; a file with nothing usable is renamed "rejected" and left in the inbox. Applied files go to _inbox/applied. | Must | Unit | Implemented | Added 21 Dec |
| REQ-185 | Each voice edit adds one Change log line to the file it changed: date, "voice edit", what changed (and what was skipped), "Claude chat". | Must | Unit | Implemented | Added 21 Dec |
| REQ-186 | An export never overwrites a newer voice edit: exports are applied before change files, and one that lacks a voice edit's Change log line is refused. | Must | Unit | Implemented | Added 21 Dec |
| REQ-187 | At each run the scheduled session turns applied change files newer than state/drive-sync into database writes with the room's own rules (nextJourney), records the new sync time, then exports. A change is never applied twice. | Must | Unit | Implemented | Added 21 Dec |
| REQ-188 | Newest wins: a voice edit to status, rating, notes or dates is skipped for an item the room changed later (journey upd). Owned and liked follow REQ-202 where the room recorded a time; otherwise the voice edit is applied. Writes carry ifVersion. | Must | Unit | Implemented | Added 21 Dec |
| REQ-189 | Setting an item in progress by voice fills "started" with that day if empty; the export keeps a started date from Drive, since the room does not record one yet. | Should | Unit | Implemented | Added 21 Dec |
| REQ-190 | Overview.md has a "How to update" section giving any chat the inbox folder, the file name, the line format and the allowed fields. | Must | Unit | Implemented | Added 21 Dec |
| REQ-191 | The Apps Script deletes applied change files 14 days after they were applied, however long they waited first. | Should | Unit | Implemented | Added 21 Dec. 26 Dec: counted from when applied, not created |
| REQ-192 | Stated limits: typing straight into a Drive file is not picked up; a like removed by voice can come back if another device still holds it; Overview counts and In progress catch up at the next export; items cannot be removed by voice, nor moved to another wing. | Must | Manual | Implemented | Added 21 Dec. 26 Dec: adding is now REQ-194 |
| REQ-193 | An edit counts from when its file was created, not when it was applied: that time sets started, finished and added to list, and decides which change is newest. The Change log line shows the day it was applied. | Must | Unit | Implemented | Added 26 Dec |
| REQ-194 | A new item can be added by voice in any room: a file in Multimedia/_inbox whose name starts with "add", one item per line, `NEW \| room: … \| title: …`, with creator, year, wing, status, rating, owned, notes and link optional. The Apps Script checks it; the next sync adds it to the room, and that run's export gives it its ID. | Must | Unit | Implemented | Added 26 Dec. A NEW line in a change file is accepted too |
| REQ-195 | A new item without a title or room, with a bad value, or already listed is refused with the reason. Asking twice adds it once. | Must | Unit | Implemented | Added 26 Dec |
| REQ-196 | The rules shared with Jarvis are written down with sample files, and the tests fail if the export, Apps Script or sync stops matching them. | Must | Unit | Implemented | Added 26 Dec. tests/fixtures/drive-contract |
| REQ-197 | File names, item IDs, existing field names and status words do not change without a new contract version agreed with the Jarvis side; a new wing is agreed first. | Must | Review | Implemented | Added 26 Dec |

## Nothing gets lost (REQ-200 to REQ-203, plan: docs/plans/curator-and-jarvis.md)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-200 | A new-shelf book the owner has marked (a status, rating, note, owned or liked), on any device or through Jarvis, is saved as a record of its own (`state/keep_<id>`). When the weekly refresh drops it, it moves to its bookcase's Favourites with the same id and keeps its marks. The same book found again under another id is recognised and listed once. | Must | E2E, Unit | Implemented (05b-kept-items.js, 31b-kept-books.js) | Added 30 Dec. tests/kept-items.spec.js. REQ-198 and REQ-199 are on an unmerged branch |
| REQ-201 | Clearing an item leaves a dated marker in the account, so another device's older copy cannot bring it back; a mark made after the clear stands. | Must | E2E, Unit | Implemented (mergeJourney, sync.js) | Added 30 Dec |
| REQ-202 | Owned, liked, Not for me and hidden record when each item last changed, and the newest change wins between devices, the account and Jarvis. With no times, the old rules hold. | Must | E2E, Unit | Implemented (mergeOwned, mergeTaste, sync.js) | Added 30 Dec. Amends REQ-188 |
| REQ-203 | A book the owner turned down is not offered again by the weekly refresh, even under another id. | Must | E2E, Unit | Implemented (weeklyShelf) | Added 30 Dec |

## Faster syncing (REQ-204 to REQ-209, plan: docs/plans/faster-sync.md)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-204 | Only one sync run works at a time; a run that died gives up its place after 20 minutes. | Must | Unit | Implemented (run-state.js) | Added 31 Dec. tests/faster-sync.spec.js |
| REQ-205 | Each applied voice edit is read exactly once, remembered by file name. | Must | Unit | Implemented (sync.js) | Added 31 Dec. Replaces the single time in REQ-187 |
| REQ-206 | A run with nothing new stops early and records that it checked. | Must | Unit | Implemented (run-state.js, sync-run.js) | Added 31 Dec |
| REQ-207 | After applying an edit the Apps Script starts the sync job, at most every 10 minutes and 24 times a day, with a token for that job only, kept in its private settings and never logged. A failure never stops edits being applied. | Must | Unit | Implemented (apps-script.gs) | Added 31 Dec. Needs the owner's set-up |
| REQ-208 | Before the first writes of each day the job keeps a private copy of the database for 14 days, and a copy can be put back without another device undoing it. | Must | Unit | Implemented (backup.js) | Added 31 Dec |
| REQ-209 | The sync job runs every two hours from 07:41 to 19:41, London time. | Must | Manual | Switched on 31 Dec | Added 31 Dec |

## New for you (REQ-210 to REQ-220, slice 2 of docs/plans/curator-and-jarvis.md)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-210 | The Curator's button (phone bar and desktop) opens New for you in one tap from any room: at most five finds for that room, newest first, no repeats and nothing already held, turned down or set aside. Each shows title, maker, year, one-line reason, a source link only if it is https, and Keep, Later and Not for me. No badges or counts. With nothing to show: "Nothing new to look at. The next look is on Monday." Finding a title yourself, and time and mood, are one more tap. | Must | Unit + E2E | Implemented (05c-finds.js, 47-finds.js) | Added 31 Dec. tests/finds.spec.js |
| REQ-211 | A weekly-refresh book goes on a new-books shelf only once the owner has marked or kept it; until then it is a find. The built-in new books of the music, screening and games rooms stay shelved. | Must | Unit + E2E | Implemented (05b-kept-items.js) | Added 31 Dec |
| REQ-212 | Keep puts the find on its shelf as not started and not owned, with no journey entry. A weekly book becomes its `state/keep_<id>` record marked chosen; a `finds/{id}` document becomes `additions/{id}` with the same id. | Must | E2E | Implemented | Added 31 Dec |
| REQ-213 | Later folds a find away for four weeks (`state/finds`), with Bring back; between devices the newest change wins. | Must | Unit + E2E | Implemented | Added 31 Dec |
| REQ-214 | Not for me removes the find at once, with Undo, and records it in the same Not for me list as the shelves, so it is not offered again. | Must | E2E | Implemented | Added 31 Dec |
| REQ-215 | A replacement suggested after Not for me on a shelf goes to New for you (`finds/{id}`), never straight onto a shelf, and carries no invented link. | Must | E2E | Implemented (60-likes-and-later.js) | Added 31 Dec |
| REQ-216 | The Curator does not appear, greet, remark, chat or offer spoken insights, and there is no daily line: nothing asks Claude unless the owner asks for something. Asking for a constellation in the galaxy stays: the owner taps for it. | Must | E2E | Implemented | Added 31 Dec. Supersedes REQ-042 to REQ-049, the hologram part of REQ-050, and REQ-144 |
| REQ-217 | The Atrium shows one quiet "New for you" row where the daily line was, only while this room has something to show. | Must | E2E | Implemented (71-atrium.js) | Added 31 Dec |
| REQ-218 | The panel says when the rooms were last in step with Jarvis, in London time ("14:41", "yesterday 19:41" or a date), and says nothing when that is not recorded. | Should | Unit + E2E | Implemented | Added 31 Dec. Reads state/drive-sync `checked`, else `last` |
| REQ-219 | The Drive export lists only marked or kept weekly books in Books.md, and lists each room's current finds, without ids, under "New for you" in Overview.md, before the Change log. | Must | Unit | Implemented (tools/drive-export/render.js) | Added 31 Dec. The section is left out when there are no finds |
| REQ-220 | Threads and Exhibitions are in no menu and ask Claude only when the owner taps for it. Their saved data is kept. | Must | E2E | Implemented | Added 31 Dec. Supersedes REQ-164 and the automatic asking in REQ-157 and REQ-160 to REQ-163; "Thread this" (REQ-153) is off the item pages; amends REQ-111 |

## Refresh the shelves (REQ-221 to REQ-225, slice 2c of docs/plans/curator-and-jarvis.md)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-221 | In every room, New for you opens Refresh the shelves: that room's items the owner has shown no interest in, shelf by shelf, oldest first. Never listed: anything owned (or a series owned or marked in part), liked, with a status, rating or note, or added or kept by the owner. (Links are listed too since REQ-237.) Something marked after it was chosen is not removed. | Must | Unit + E2E | Implemented (05d-shelves.js, 61-shelves.js) | Added 31 Dec. tests/shelves.spec.js |
| REQ-222 | Stay takes an item off the list for good, on every device (`state/shelves`), with Undo; the newest answer wins. | Must | Unit + E2E | Implemented | Added 31 Dec |
| REQ-223 | Remove works on one or several chosen items, with one Undo for all of them. Nothing goes without the owner choosing it, and removing never asks Claude. | Must | E2E | Implemented | Added 31 Dec |
| REQ-224 | Removed items are not offered again and wait under Removed, newest first, with Put back, which returns them to their own shelf and does not list them for clearing again. A removal, or a change of mind in another tab, on another device or by voice, shows in an open room. | Must | Unit + E2E | Implemented (60-likes-and-later.js, sync.js) | Added 31 Dec. Uses the Not for me record, marked `cleared`, so replacements don't treat it as a dislike |
| REQ-225 | On a 360-pixel phone the list fits with no sideways scrolling, every button is at least 44 pixels high, and the keyboard keeps its place after each choice. | Must | E2E | Implemented | Added 31 Dec |

## The weekly look (REQ-226 to REQ-230, slice 3, plan: docs/plans/weekly-finds.md)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-226 | Once a week the Music, Screening and Games rooms each get new suggestions in New for you, never more than five waiting at a time. Nothing goes on a shelf until the owner keeps it. | Must | Unit + E2E + Manual | Implemented, on since 31 Dec (weekly-finds.js) | Added 31 Dec. tests/weekly-finds.spec.js |
| REQ-227 | A suggestion is refused if it is already in the room, was turned down or removed, or was offered before, even when named a little differently (a season number, "The", another credit). | Must | Unit | Implemented | Added 31 Dec |
| REQ-228 | A suggestion needs a maker, a year, a release date that has passed, a reason, and a named source with an https link. | Must | Unit | Implemented | Added 31 Dec. The code checks these are there; the task checks they are true by searching for each title |
| REQ-229 | A suggestion unanswered for four weeks makes way for a new one, and only when there is a new one. One set aside with Later stays. | Must | Unit | Implemented | Added 31 Dec |
| REQ-230 | The look sees titles, makers and what the owner loves, wants and turned down, never notes or dates. Once a month it reports, per room, how many suggestions were kept out of those answered. | Should | Unit | Implemented | Added 31 Dec |

## Upkeep and To check (REQ-231 to REQ-236, slice 4, plan: docs/plans/upkeep.md)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-231 | A title the owner added has its blanks filled in (maker, year, description, link), only from a named source with an https link; nothing already there is changed. Its shelf may change only if it was added by voice with no shelf named. | Must | Unit | Implemented, on since 31 Dec (upkeep.js) | Added 31 Dec. tests/checks.spec.js |
| REQ-232 | What could not be confirmed is left blank and said once under To check, and looked for again after three months. | Must | Unit + E2E | Implemented, on since 31 Dec | Added 31 Dec |
| REQ-233 | Second copies in a room are listed. The copy the owner has marked stays; if both are marked, neither is listed. A series is not a copy of one of its books, and a remake is not a copy. Unclear pairs are listed only once Claude has confirmed them, and are asked about once. | Must | Unit | Implemented, on since 31 Dec | Added 31 Dec |
| REQ-234 | Links are listed when the same address appears twice in a room, when the month they are about ended more than four weeks ago, or when the address answers "not found". A link that can't be tried is never called broken. | Must | Unit | Implemented, on since 31 Dec | Added 31 Dec. Most sites can't be reached from the cloud until the owner allows them |
| REQ-235 | Nothing is removed or merged without the owner tapping Remove, and there is Undo. Leave it is remembered on every device. Anything the owner has marked since is not offered. | Must | Unit + E2E | Implemented (05e-checks.js, 47b-checks.js) | Added 31 Dec |
| REQ-236 | To check sits at the foot of New for you, at most five at a time in each room, with no heading when there is nothing to check. It fits a 360-pixel phone, with buttons at least 44 pixels high. | Must | E2E | Implemented | Added 31 Dec |

## The top shelf joined up (REQ-237 to REQ-239, plan: docs/plans/upkeep.md)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-237 | Refresh the shelves also lists the room's podcasts, channels and sites, in a Top shelf group of their own, under the same rules as everything else. Notebooks are never listed. A link the owner chose to keep there is not called out of date under To check. | Must | Unit + E2E | Implemented (05d-shelves.js, 61-shelves.js) | Added 31 Dec. tests/top-shelf.spec.js |
| REQ-238 | The weekly look may suggest a podcast, channel, newsletter or site in all four rooms: at most one new one a week and two waiting in each. It needs a maker, a reason, a named source, its own https link and something new in the last four months. Keep puts it on the top shelf. | Must | Unit + E2E | Implemented (weekly-finds.js, 05c-finds.js, 47-finds.js) | Added 31 Dec |
| REQ-239 | A title added by voice that starts with Podcast, YouTube channel, Substack, Newsletter or Website, or whose link is plainly one, goes on the top shelf. Without a link it waits on the ordinary shelves, marked as what it is, until upkeep finds its address. One already on the top shelf is not added twice. | Must | Unit | Implemented (sync.js, upkeep.js) | Added 31 Dec. No change to the Apps Script |

## What Jarvis sees of the clear-out (REQ-240 and REQ-241)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-240 | The Drive files do not list or count anything the owner took off the shelves. Each file ends with "Removed from the shelves": one line per removed item with its ID, title and maker, so the ID is kept and never reused. Something removed but owned, liked, rated, noted or with a status stays listed. A removed series takes its unmarked books with it. | Must | Unit | Implemented (render.js) | Added 31 Dec, after the owner found Jarvis still offering removed books. tests/shelves.spec.js |
| REQ-241 | Adding a removed item again by voice puts the same item back on its own shelf, with its old ID and any status, rating or note given, and makes no second copy. If it was removed in the room after the voice edit, it stays removed. | Must | Unit | Implemented (sync.js) | Added 31 Dec. Adds to REQ-224 |

## Groups in the galaxy (REQ-242 to REQ-246)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-242 | A spiral arm is one bookcase, with its name and colour. Every item sits on its own bookcase's arm, in a group that belongs to that bookcase. A bookcase may have as many groups as suit it. | Must | Unit + E2E | Implemented (03c-groups-data.js, 05f-groups.js, 70-constellation.js) | Added 31 Dec; the owner's decision. tests/groups.spec.js. Seven books moved to their own arm |
| REQ-243 | An item nobody placed by hand (a weekly book, or one the owner added) joins the group its own title, tags and description fit best, helped by others from the same maker. If they say nothing, it joins that bookcase's usual group. Nothing asks Claude. | Must | Unit + E2E | Implemented (05f-groups.js) | Added 31 Dec. Before this, new science fiction sat under Agents and new science under DevOps |
| REQ-244 | The shelves can be filtered by group, and a search for a group's name finds what is in it, after any titles that match. The galaxy's search finds group names too. | Must | Unit + E2E | Implemented (12-drawers.js, 70-constellation.js) | Added 31 Dec |
| REQ-245 | A series taken off the shelves takes its books out of the room's lists and the galaxy, except any the owner marked or owns; putting it back brings them back. An open galaxy redraws, from the same viewpoint, when something leaves or joins the shelves. | Must | E2E | Implemented (60-likes-and-later.js, 70-constellation.js) | Added 31 Dec. Matches REQ-240 |
| REQ-246 | Each item in the Drive files has a last field, group, by the same rule as the app. It is empty for links and notebooks. The first export that adds it says so once in the Change log. | Must | Unit | Implemented (render.js) | Added 31 Dec, so Jarvis can answer "what have I got on the cosmos?" |

## The space view (REQ-247 to REQ-254, then REQ-261 and REQ-262)

How it fits together: [the space view](plans/space-view.md).

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-247 | The space view has four levels: the universe (all four rooms), a galaxy (one room), a sun or the Core, and a planet. Back, the trail at the top, the row along the bottom, tapping, and zooming all move between them. It opens on this room's galaxy, or where you left it (REQ-256). Entering another room's galaxy goes through that room's door and opens its galaxy on arrival. | Must | E2E | Implemented (69, 69b, 70) | Added 31 Dec. Replaces the single flat galaxy. The owner approved the mock-up |
| REQ-248 | An arm is a bookcase and a sun is a group in it. A group with fewer than three items shares a sun with a neighbour on the same arm. Every item appears exactly once. | Must | Unit + E2E | Implemented (69-galaxy-rules.js) | Added 31 Dec. Builds on REQ-242 |
| REQ-249 | Round a sun, what the owner wants next is closest, in a green band; then the rest in the shelves' own order; finished ones are outermost, with a white halo (REQ-272). Nearer planets go round faster, by Kepler's third law, and arms trail. A gold ring means owned; a longer item is a bigger planet. | Must | Unit | Implemented (69-galaxy-rules.js) | Added 31 Dec. Distances mean something now; before, they were scattered |
| REQ-250 | A series is one planet and is counted once; its books are its moons, listed on its card, and each opens. It is at the Core if any of its books is on the go. An album's moons are its standout tracks. The Core holds everything on the go. | Must | Unit + E2E | Implemented (69, 70) | Added 31 Dec. REQ-078 and 087 still hold |
| REQ-251 | Search in the space view covers groups and items here, then the other three rooms. An item from another room opens in that room's galaxy. If nothing matches, it says so. | Must | E2E | Implemented (70-constellation.js) | Added 31 Dec. REQ-113 still opens items in the room itself, from other places |
| REQ-252 | Filters (yours, new, on the go, my list, mood, length) dim what doesn't match, at every level inside a room, and say how many do. An item without a hand-given length uses its own. | Must | E2E | Implemented (70-constellation.js) | Added 31 Dec.  |
| REQ-253 | A waiting suggestion is a comet, with Keep, Later and Not for me on its card; kept, it becomes a planet. Podcasts, channels and sites are space stations at the end of their bookcase's arm. | Must | E2E | Implemented (70-constellation.js) | Added 31 Dec. Uses the same rules as New for you |
| REQ-254 | The view works on a phone (no sideways scroll, targets of at least 44 px), by touch, mouse and keys, and with reduced motion (nothing drifts). A Fit button appears once the view has moved. A slow device gets a softer picture, not a jerky one, and an idle view draws less. The Curator's picks can be drawn, toured and kept. | Must | E2E + Manual | Implemented (69b, 70) | Added 31 Dec. Speed on a real phone is a manual check |
| REQ-261 | The small stars behind the planets vary in colour as real ones do: mostly soft white and gold, some orange, about one in seven blue-white. | Should | Unit + Manual | Implemented (69-galaxy-rules.js, 69b-galaxy-art.js) | Added 1 Jan 2027, after the owner found the stars blue: all 1,600 had been one blue-grey. See REQ-262 for the suns |
| REQ-262 | A sun has the colour of a real star at its temperature. A fuller group is a bigger, hotter, whiter sun, from orange (3,850 K) through the Sun's own white (5,772 K) to white (6,550 K). Blue-white stars are real, but the list stops before them. The bookcase's colour is in the glow round a sun and in the arm, not in the star. | Should | Unit + E2E + Manual | Implemented (69-galaxy-rules.js, 70-constellation.js) | Added 1 Jan 2027, after the owner found the stars blue and asked for real star colours. No star looks green or violet. Real sizes differ more than these do |

## Space or Library (REQ-255 to REQ-260)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-255 | The app opens in the view this device used last, space or library: one setting for all four rooms, the library until the switch is first used. Only the Space \| Library switch changes it; Escape, opening a place and going to one item do not. Changing room keeps the view you are in. The day's first open also uses that view, with Today in it (REQ-263). One item asked for always opens in its room. | Must | Unit + E2E | Implemented (64-last-view.js) | Added 1 Jan 2027. The owner's decision. Before this, each room had its own memory and any close reset it. |
| REQ-256 | A two-part switch, Space \| Library, is in the same place in both views on a phone and on a computer, at least 44 px high. Switching keeps your place: a planet and its book's shelf, a sun and its bookcase, and back; from another bookcase, the galaxy opens with that bookcase's arm in front. | Must | E2E | Implemented (64-last-view.js) | Added 1 Jan 2027. Replaces ✦ and ▦ Room. |
| REQ-257 | The space view has a Menu: New for you, Add to shelves, My list, everything as a list, Refresh the shelves, My notebooks (books), the places, music, room sounds and the key. They are the library's own panels, shown on top; closing one returns to space, and choosing an item in one opens its planet. | Must | E2E | Implemented (70-constellation.js, 20-scene-3d.js) | Added 1 Jan 2027. |
| REQ-258 | If the space view cannot be drawn, the library stays, a message says so, and the next visit opens in the library. If the device takes the graphics back, the view draws itself again in the same place; a second time within a minute, it closes. Without 3D there is no switch. | Must | E2E | Implemented (70-constellation.js, 64-last-view.js) | Added 1 Jan 2027. Before this, a failure could cover the room on every visit. |
| REQ-259 | While the space view is open, the room behind cannot be reached by keys or a screen reader. Suggestions are in the row along the bottom too, so none depends on tapping the picture. | Must | E2E | Implemented (70-constellation.js) | Added 1 Jan 2027. |
| REQ-260 | When opening in space, a dark veil covers the room until the galaxy is ready. It always lifts. | Must | E2E + Manual | Implemented (64-last-view.js) | Added 1 Jan 2027. The room still loads behind it, so opening is no quicker. Skipping that load is a later step, if opening feels slow on a phone. |

## Today (REQ-263 to REQ-268)

Design and reasons: `docs/plans/space-view.md`.

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-263 | On the first open of each day on this device, the app greets the owner with Today, in the view used last: over the universe in space, over the room in the library. A day starts at 4 am. Later that day the app opens without it. It stays shut when the page opened to show one item. Opening it changes nothing in the journey or the library. | Must | E2E | Implemented (71b-today.js, 64-last-view.js) | Added 1 Jan 2027. The owner approved the mock-up. Replaces REQ-140 and REQ-170 |
| REQ-264 | In space, Today belongs to the universe level. On a phone it is a 104 px strip with the newest title on the go; a tap or a pull opens it to 72% of the screen, and a tap on the sky, a pull down or Escape closes it. On a wide screen it is open at the side, the galaxies move clear of it, and it folds away. Every target is at least 44 px high. | Must | E2E | Implemented (71b-today.js, 70-constellation.js, today.css) | Added 1 Jan 2027 |
| REQ-265 | Today shows a greeting by name, the date, On the go (by the Atrium's rules, with the full number across the rooms), up to four titles lately finished, New for you in this room, and the four rooms with how many are on the go in each. It keeps up as these change. Offline, it says so. | Must | E2E | Implemented (71b-today.js) | Added 1 Jan 2027. No weather: the room's weather is made up for the mood, so it is not given as fact |
| REQ-266 | In space, a row in Today opens that title's planet, through its own room's galaxy if it lives elsewhere. Today is in the space view's Menu, which returns to the universe with the panel open. | Must | E2E | Implemented (71b-today.js, 70-constellation.js) | Added 1 Jan 2027 |
| REQ-267 | In the library, Today is a place like the others: the room pauses, Escape or a tap outside closes it, a row opens the title, and it is in the ⋯ More menu. | Must | E2E | Implemented (71b-today.js) | Added 1 Jan 2027 |
| REQ-268 | Only one of Today and the Atrium ever opens by itself. Without 3D it is the Atrium. If only the space view cannot be drawn, Today opens over the library. | Must | E2E | Implemented (71b-today.js, 71-atrium.js) | Added 1 Jan 2027. The Atrium is to leave the menus after about two weeks and stay as this fallback |

## Permanent stars (REQ-269 to REQ-272)

Design and reasons: `docs/plans/space-view.md`.

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-269 | Every finished title lights a small golden star in its own room's galaxy, seen in that galaxy, in the universe and beside its group's sun. It sits in the gap beside its bookcase's arm, at a place that never changes. A new one appears with one short flare (none with reduced motion) and a word in the message. The galaxy's line says how many there are, and its middle brightens a little with them, up to a limit. | Must | Unit + E2E + Manual | Implemented (70-constellation.js, 05g-stars.js) | Added 1 Jan 2027. The owner's idea: finishing things builds the galaxies. An album counts once marked Heard |
| REQ-270 | A star stays for good: reading or playing something again, or the title leaving the shelves, does not put it out. It goes out only if the finished status is cleared, or changed within ten minutes, as a slip. | Must | Unit + E2E | Implemented (05g-stars.js) | Added 1 Jan 2027 |
| REQ-271 | Stars are saved in the account (`state/star_<id>`: when, the day, room and group), on top of a copy on the device; the newest wins. Titles finished before, on another device or through Jarvis get theirs without being asked, and without a flare. | Must | Unit + E2E | Implemented (31c-stars.js) | Added 1 Jan 2027. The time is the finish's own, so every device works out the same record |
| REQ-272 | No points, streaks, targets or reminders. A finished planet keeps its full colour, with a white halo, on the outermost orbits. Only finishing something lights a star. | Must | E2E | Implemented (69b-galaxy-art.js) | Added 1 Jan 2027. Finished planets used to be dimmed (REQ-249) |

## Supernovas (REQ-273 to REQ-278)

Design and reasons: `docs/plans/space-view.md`.

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-273 | A group's sun grows a little bigger and whiter as its titles are finished, and its line says how many ("6 of 9 finished"). When the whole group is finished it swells, turns red and waits. At least three must really have been finished. A title taken off the shelves is no longer in the way, but clearing shelves alone never makes a sun ready. Titles not out yet do not count. | Must | Unit + E2E | Implemented (05h-novas.js, 69c-nova-art.js) | Added 1 Jan 2027. The owner's decision: the whole group. Finished means it has its permanent star, so a second reading undoes nothing |
| REQ-274 | The finish line does not move: what a star counts is fixed at the first finish in its sun, and later arrivals belong to the next star. If it runs out with fewer than three finished, it takes in what has arrived since. | Must | Unit + E2E | Implemented (05h-novas.js) | Added 1 Jan 2027 |
| REQ-275 | A supernova leaves a glowing cloud with a small white star in it, seen at the sun and in the galaxy. Waiting suggestions that fit the group appear in the cloud, each with Keep, Later and Not for me. Once the group holds three titles that no earlier star counted, a new sun shines there, with the cloud fainter behind it. | Must | Unit + E2E | Implemented (05h-novas.js, 70-constellation.js) | Added 1 Jan 2027. The Curator looking specially for such a group is a later step |
| REQ-276 | It goes off only when the owner asks, by "Let it go" or a tap on the red sun. It lasts about six seconds, can be skipped (Skip or Escape) and watched again. With reduced motion it fades to the cloud, with no flash. | Must | E2E + Manual | Implemented (69c-nova-art.js, 70-constellation.js) | Added 1 Jan 2027, after a mock-up the owner approved |
| REQ-277 | It is saved in the account at the start (`state/nova_<room>_<group>`), on top of a copy on the device. The newest record wins, and a supernova on any device is never undone. Records are kept by group, because small groups share a sun and which ones do can change. | Must | Unit + E2E | Implemented (31d-novas.js) | Added 1 Jan 2027 |
| REQ-278 | It changes nothing on the shelves and nothing in the journey, and nothing reminds the owner: in the galaxy, a ready sun is red and says "ready to go", and that is all. | Must | E2E | Implemented (70-constellation.js) | Added 1 Jan 2027. No points, streaks or targets (REQ-272) |

## Today beside the room, and the moons' names (REQ-279 to REQ-281)

| ID | Requirement | Priority | Level | Status | Notes |
|---|---|---|---|---|---|
| REQ-279 | In the library, Today also waits beside the room, folded to one line: "On the go" and how many. From 900 px wide it is a small tab at the top right, under the buttons; on a narrower screen it is a 52 px strip along the bottom, and the controls there move up. A tap opens it, and on a narrow screen so does a pull. What it lists is as in REQ-265. | Must | E2E | Implemented (71b-today.js, today.css) | Added 1 Jan 2027. The owner asked for the card in the library too. The day's first greeting stays as it was (REQ-263, REQ-267) |
| REQ-280 | The room keeps going while it is open. It starts folded, covers none of the library's controls on a wide screen, gives way to the ⋯ More menu, and is gone while a book, a place or the space view is open. Escape folds it, and on a narrow screen so does a tap outside it. Only one Today exists at a time. Without 3D it is not there. | Must | E2E | Implemented (71b-today.js) | Added 1 Jan 2027 |
| REQ-281 | With a planet's card open, a tap on one of its moons shows that moon's name beside it for four seconds: a track or a book in the series. The moons keep their speed, so the tap counts where the moon was when the finger landed. The card stays open, also after a near miss. Further out the moons cannot be tapped. | Should | E2E | Implemented (70-constellation.js, 69b-galaxy-art.js) | Added 1 Jan 2027. The owner tried it on an iPad. Design, technical and sceptic reviews all said to do only this much: it plays nothing, as the app holds only the names of tracks, and the card's list already opens a series' books |
