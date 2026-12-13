# Threads and Exhibitions: design

**Concept.** A thread is four things on one coloured string: a book, an album, a film or series and a game, with the Curator's note on why they belong together. An exhibition is the same viewer at gallery size: a parchment wall, picture lights, museum labels and room to breathe.

## Screens
1. **Threads home (phone).** A dark panel like "Find an album". "Your threads" comes first. Each card shows the title, "1 of 4 finished", and four covers hanging from pins on the thread's own string, with a status under each. Below are "From the Curator · 2 this week" cards (dashed, cyan), each with a one-line note and **Keep** / **Not now**.
2. **One thread open.** A parchment sheet, as in the reader. It shows the title, the note headed "Why these belong together · the Curator", and four rows threaded down the margin: medium and room, title, maker and year, status, and ›. The ⋯ menu holds Swap an item, Rename, Ask the Curator to rewrite the note, Edit the note and Delete thread.
3. **Thread this.** A button in every reader.
   - Step 1: "Name the theme yourself", or pick one of three Curator suggestions.
   - Step 2: the starting item is fixed. One pick per other room comes from your catalogue. **Swap** offers two runners-up and "Search your albums…". Then the note, with **Rewrite**, **Edit it myself** and **Save thread**.
4. **The current exhibition.**
   - Phone: "The winter exhibition", **Northern Light**, "1 December – 31 January", a brass plate reading UNTIL 31 JANUARY, the opening wall text with a drop capital, and **Start the tour**. Then you scroll down the wall to nine lit, framed pieces. Each label has a numeral, the medium and year, the title, the maker, 40–60 words of wall text, your status, and "Open in the Games Room ›".
   - Desktop: the plaque stays fixed on the left. Three pieces hang from a brass rail, with ‹ › and a I–IX index to move along.
   - Tour (preview only): one spotlit piece, "Stop 2 of 9", the Curator's spoken text with captions, then Back, pause and Next stop.
5. **Archive.** Grouped by year. Each show has a tiny lit wall of four covers and "8 pieces · you opened 6". Past shows open in the same viewer, marked "Closed 30 November".
6. **Empty and unavailable.**
   - No threads: "No threads yet", a short explanation, and the buttons **Ask the Curator for three** and **Start with a theme**.
   - Curator unavailable: everything stored still shows, with "The Curator is resting just now… Thread this still works: choose the four yourself, and the note can wait until later."
   - No new show ready: the current exhibition stays up, "Staying a little longer".

## Interactions
- Opening an item takes you to its room: straight away if you're already there (an album shows "Play here"), otherwise through that room's door, with the reader opening on arrival.
- Viewing, keeping or touring never changes your journey.
- Status uses shape as well as colour: ● finished, ◐ on the go, ○ want, dashed ◌ not yet. The words follow each room (Read, Listening, Want to watch, Not yet).
- Cyan always marks the Curator; brass marks you.
- Targets are at least 44px. Tab moves between labels and Esc closes. Reduced motion means fades only.

## How it fits
- It uses the app's palette, serif with sans, pill buttons, the reader's parchment, and the hologram's cyan.
- One viewer and one data shape (`kind: thread|show`) serve both.
- You reach both places from the ⋯ More menu, the Atrium and the Places registry.
- Titles always come from the catalogue, never from the Curator's text.

## Left out on purpose
- The guest book.
- Sharing.
- Threads in the 3D galaxy.
- An order within a thread.
- Hand-built exhibitions.
- A quota per medium in shows.
- The tour itself (shown as a preview only).

## Option B
On the phone, one exhibit per screen, swiping along the wall. It's more theatrical but slower to scan. I recommend A; B could become the tour's layout.

## Questions for Chris
1. Should shows be strictly monthly, or run longer over holidays (as with December–January here)?
2. May Curator proposals include things you've passed on?
3. On desktop: the sideways wall (shown), or the same vertical scroll as the phone?
