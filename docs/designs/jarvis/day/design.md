# Pockets: the day-long handoff between Jarvis and the Reading Room

**Concept.** You have one coat pocket, and both of them can use it. The Curator puts a card in it at night, Jarvis carries it on your walk, and in the evening you empty it on to a tray and put what you said back where it belongs.

## The moment that creates desire
It is 20:30 on the sofa. You open the room and your tweed coat is hanging there, with a slip of paper sticking out of the pocket. You tap it and three things land on the tray: a folded note in your own words, a ribbon at your chapter, and a ticket for the next book. You tap the note, it unfolds, and it slides into the book's margin.

- **Why open the room tonight?** Something you said is in it, and you've half forgotten what.
- **Why talk to Jarvis tomorrow?** There's a card in your pocket, and you've already read the question.

**What you'd miss if it went:** the evening emptying. Without it a good thought on a walk is stored somewhere you never look.

## Alternatives considered
| Idea | Why not |
|---|---|
| **Tonight's Table.** At 20:30 the room sets out one work, chosen from what you told Jarvis | Good for one evening. It runs one way, and Jarvis can already recommend by voice |
| **The Last Page.** When you finish a book, Jarvis asks three questions and the answers become an inscription inside the cover | Lovely, but it only happens when you finish something. It fits later as one more thing in the pocket |
| **Live Ribbon.** Bookmark and notes simply sync | Needed underneath, but it is plumbing. Nobody looks forward to a sync |

Pockets won because it runs both ways, suits any ordinary day, and is something people already do when they come home. It is also a butler's job.

## What is in the pocket
Each object matches something Jarvis can already record. If there is no such record, there is no such object.

| Object | Comes from | Where it goes |
|---|---|---|
| Folded slip: your words | `note_add` | The book's margin |
| Ribbon: your place | `bookmark` | The spine. The Curator then stops at that chapter too |
| Ticket: a title put by | `item` for a catalogue title, `stage_add` for a new one | Tucked behind the book: Want, or the new-item queue |
| Card: one question | The Curator, in the room | The pocket |

## Screens and states (mockup.html)
1. **Arrival.** The coat, an empty tray and the open book. One button: *Empty your pockets*.
2. **Three things.** Open them in any order. Each has one gold button and one way to say no.
3. **All put away.** One card from the Curator. *Put it in my pocket* sends it back, the lamp dims, and the room says "That's all for tonight."
4. **Packing from any book.** Every item card offers a question to carry. There is one card at most, and a new one replaces the old.
5. **Nothing brought back.** The coat doesn't appear by itself. If you go to it: "A walk can just be a walk."
6. **Jarvis unreachable.** The pocket is buttoned. "I can't tell whether anything is waiting." There is one *Try again* button. A card packed now waits in the room, which says it hasn't been handed over.
7. **After ten.** Dark: "It will keep till morning." No tray to sort, no question, no figures.

**When the coat appears:** when you open the room between 17:00 and 22:00, something is waiting, and you haven't already said *Later* that evening. *Later* hangs it by the Atrium door. There is never a badge, count or reminder.

The look moves on from brass on black: tweed, oxblood leather, paper and a blue-green wall. These are daytime materials, because the things came from outside. It is 2D, so it is light on a phone.

## How the handoff works
**Room to voice**
1. The Curator writes one question with `sample`, from the catalogue entry and your bookmark only.
2. You tap *Put it in my pocket*. The room calls `reading_room_update(op="pocket_set")` (**needs Jarvis**).
3. Nothing is said at coffee: since v0.6.1 the morning brief stays silent about the Reading Room unless something is broken. Chris asks for the card.
4. On the walk: "Jarvis, what's in my pocket?" Jarvis reads it and you talk, spoiler-locked as now.

**Voice to room**
1. "Keep that" makes Jarvis call `note_add`. "I'm on chapter 12" calls `bookmark`. "Put the next one by" adds a ticket and leaves your list alone (**needs Jarvis**).
2. In the evening the room calls `reading_room_read(view="pocket")` through the page's `mcp` capability (**needs Jarvis**). Being live, this doesn't wait for the morning export.
3. *Keep it in the margin* saves the note in the room's account database. *I want to read it* sets Want in the journey.
4. *Leave it with Jarvis* takes it off the tray only. It stays in Jarvis's notes, which is why the button doesn't say "delete".
5. The room marks that object as emptied, by its ID, so it never comes back on another device.

If you plainly tell Jarvis "I've finished it", that is already your decision. It takes today's route through Drive and doesn't need approving on the tray.

## New, and replaced
- **New:** the coat, the tray, margins on books, the ribbon, *Put it in my pocket*, and a shared job for the Curator and Jarvis.
- **Replaced:** nothing. On evenings when the coat has something in it, it is shown before the last room.

## Needs
**Reading Room**
- the `mcp` capability, declared for the two Reading Room tools only
- a small store for margins, place and emptied IDs
- a match between room items and Drive IDs (`B-0155`). Two entries share the title *The Hitchhiker's Guide to the Galaxy* (`B-0154` and `B-0155`), so matching by title is unsafe

**Jarvis**
- `view="pocket"`, as plain JSON with an ID, a type, the item ID, the time and the words. Replies I saw today are prose with tone instructions on top, so a page would have to pick them apart
- only Reading Room notes and bookmarks in that view. `companion` returns more than the room needs, so the room must not use it
- `pocket_set` and tickets

## Smallest first slice
**Notes and the ribbon, one way.** Jarvis adds `view="pocket"` for notes and bookmarks. The room shows the coat, the tray and the margin on your phone, for books you are reading now. The packing card shows the question and the sentence to say, with nothing sent. It proves the 20:30 moment. The return trip through `pocket_set` comes second.

Before any of it, test one live call from the published page, on the iPhone and with the Mac asleep.

## Risks
- **It becomes a chore.** So there are at most three things a night. The rest stay with Jarvis, and the room doesn't say how many.
- **The novelty fades.** The motion takes about a second, and your own words are the reward. If you use *Later* most evenings for a fortnight, the coat should stop appearing by itself.
- **Speech is misheard.** Slips need an edit button before keeping (not drawn).
- **Two copies of a note.** The room's margin is the kept copy and Jarvis's is the raw one. Later edits don't travel back.
- **Privacy.** A spoken note could mention family or health. Jarvis files only what you say to keep about a book, and margins are never sent to the Curator.

## Questions for Chris
1. When you say "keep that" on a walk, should Jarvis store your exact words (recommended) or a tidied sentence?
2. Is 17:00 the right time for the coat to appear, or should it be there whenever you next open the room?
3. Should the Curator choose tomorrow's card (recommended), or would you rather write your own?
