# Sounding plates: what a talk with Jarvis looks like

**Concept.** Scatter sand on a brass plate, draw a violin bow down its edge, and the sand runs into a figure: a real, 200-year-old way to make sound visible (Chladni plates). In the Rotunda each thing you have on the go gets a plate, and each talk with Jarvis that you choose to keep draws a new figure on it.

**The moment that creates desire.** You talk about Hitchhiker's on the morning walk. Later you open the room, a bow slides under the plate, and loose sand gathers into a figure that didn't exist yesterday, with your own best line under it. Pull the bow back and the plate shrinks, talk by talk, to the first thing you said about the book. Jarvis gives you the reason to open the room, because something you said is now there to see. The clean plates beside it give you something to talk to Jarvis about.

## How to read a plate
- **Shape is the room:** square for books, round for music, wide for screen, six-sided for games.
- **Gold sand is your words; silver powder is Jarvis's.** On a real plate coarse sand runs to the still lines and fine powder gathers where the plate moves most, so his words settle between yours. Silver is Jarvis's colour, beside gold (yours) and cyan (the Curator).
- **Reach is how far you'd got.** Each later bookmark takes the sand further out. The bare brass is where neither of you has gone. It is not a percentage: the total number of chapters is often unknown.
- **Age sets it.** Loose sand today, cut into the brass over about a season. The next talk is drawn over the engraving. Nothing fades or tarnishes if left alone.
- **Sympathy.** If a talk touched another work, that plate shivers when this one is bowed. That is the link across books, music, screen and games.
- **Honest limit.** The figure is worked out from the words kept, so the same talk draws the same figure on every device. It is not made from a recording, and it doesn't illustrate the meaning. The words underneath do that.

## Other forms considered
1. **A pressed record,** each talk a groove. Easy to grasp and good to scrub, but it belongs to the Music Room, and every record looks alike from a distance.
2. **Rings on a dark pool,** spreading with age and crossing where two works meet. Lovely links, but no single book has a shape you'd recognise, and spreading reads as fading.
3. **A two-colour woven cloth,** a band per talk. It accumulates well, but it repeats Threads and gives you nothing to do with your hands.

Plates won because sound really does make them, each work gets its own recognisable object, and there is a gesture: drawing the bow.

## Screens and states (`mockup.html`)
- **The table** (phone and desktop). Replaces the On the go list in the Atrium. The latest talk is the big plate and the rest stand around it. Tap one to open it.
- **One plate.** Plate, bow with dates, your line, Jarvis's line, any plate that hums along, and one button: *Leave a thought for Jarvis*. Move the bow, drag across the plate, or use the arrow keys.
- **Arriving after a new talk.** The bow draws itself once (about 3 seconds). With reduced motion the figure is simply there.
- **Nothing said yet.** Polished brass: "A clean plate. Say 'Let's talk about …' to Jarvis." No prompt to fill it, no count of empty ones.
- **Jarvis not answering.** Everything already drawn still works from the room's own copy, marked "as of 08:12". A thought you leave waits on the plate and goes to him when he answers.
- **Not connected** (not in the mock-up). A single line on the table: "Let the room hear from Jarvis", then the consent.
- **Late evening, from 21:30 to 05:30.** Lamp down, bow put away, no motion, dates, chapters or invitations. "It will keep until morning. Goodnight, Chris."

## The handoff
**Jarvis to room**
1. The talk happens as now, held to the bookmark. At the end Jarvis asks once: "Shall I put that on the plate?"
2. On a yes he saves one line of yours and one of his: `reading_room_update` `op=note_add`, with the item ID. `op=bookmark` sets the reach if you've moved on.
3. He adds a link to the room ending in the item's ID, such as `#B-0155`. In a voice chat it sits in the chat for later; nothing opens by itself.
4. The room opens at that plate, asks Jarvis for the talks (**new** `reading_room_read` `view=talks`), and the sand gathers. Opened without the link, the room asks when it opens or is looked at again, and the plate waits on the table.

**Room to Jarvis**
1. *Leave a thought*, typed or dictated. The room calls `op=note_add`, and the thought lies as loose sand.
2. The screen shows what to say: "Back to The Hitchhiker's Guide".
3. Jarvis reads `view=companion`, as he does today, finds the thought and starts there. Once you've talked it through and kept it, the loose sand joins the figure.

## What's new and what it replaces
New: the plate, the bow, the table, silver as Jarvis's colour, loose thoughts. Replaces: the Atrium's On the go rows only. Rooms, shelves, Threads, Exhibitions and the Harbour stay. The Curator looks after the shelves and never sees the talks. Finished works keep their plate, reached from the item's own card.

## Needs
**Reading Room**
- The `mcp` capability and consent.
- A map from Drive IDs to the room's IDs.
- `#ID` links that open a plate.
- A saved copy of the talks in one `state` document.
- The plate drawing: plain 2D canvas, no 3D, still when nothing moves.

**Jarvis (another repository)**
- **`view=talks`:** for each item, only `id, date, chapter, my line, his line, linked item IDs`. The room must **not** use `view=companion`: I made one read-only call and its reply also carries goals, a journal section and family names.
- Two separate lines per saved talk, about 120 characters each.
- The one closing question, and the link.
- A way to mark a thought as coming from the room.

## Smallest first slice
One plate on an item's card, read-only: `view=talks`, the figure, the bow and the words, with a saved copy for when Jarvis is asleep. The table, thoughts, sympathy and links follow if Chris keeps going back to it.

## Risks
- **Live calls are untested** from the page. Prove one before building anything else.
- **It depends on saving.** At the time of my check Hitchhiker's had no saved notes and no bookmark. If Jarvis doesn't ask, the plates stay clean. The question must be brief, and not asked at all during quiet hours.
- **Novelty wears off.** The words have to earn the return, so keep the good line, not a summary.
- **Same title, two items.** Hitchhiker's is a series (B-0154) and its first book (B-0155). Match by ID, or a talk could land on the wrong plate.
- **Speed.** About 6 ms a frame in the test browser with 10,000 grains. Not measured on an iPhone.

## Questions for Chris
1. May Jarvis ask "Shall I put that on the plate?" once after each talk? (Recommended. The alternative is saving only when you say so.)
2. Should the table replace On the go in the Atrium, or sit behind a plate button at first? (Recommended: replace it after the first slice.)
3. Should Jarvis's line be kept beside yours, or only yours? (Recommended: both.)
