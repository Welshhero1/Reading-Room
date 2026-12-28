# The door in the shelves: Jarvis and the Curator

**Concept.** Jarvis is never seen in the Reading Room; you only see that Jarvis has *been*: a hidden door in the bookcase standing ajar, and a card on a silver tray with something you said out loud about a book. Hand the card to the Curator and she writes one book and one question on the back; the card goes out through the door, and that question is what you and Jarvis talk about next.

*Updated 28 Dec 2026 for Jarvis v0.7.0.*

**Why Chris would reach for both tomorrow.** You said something half-formed about Marvin on a walk. Now it is lying on the table, and one tap turns it into *Klara and the Sun* and a question you want to answer: "Is Marvin unhappy, or merely accurate?" The answer needs a conversation, so you go back to Jarvis. What you say there comes back to the table. Each one gives you a reason to visit the other.

## The relationship: correspondents who never meet
| | Jarvis | The Curator |
|---|---|---|
| Knows | where you are in the book and what you said | all 630 items on your shelves |
| Presence | traces only: door, light, tray, card | her existing hologram, only when handed something |
| Colour | silver, and dark ink | cyan, and teal ink |
| Speaks | out loud, outside the room | on the card, in the room |

They share one card with two sides, and **Chris always carries it**. Handing it over *is* asking, so the Curator still speaks only when asked. Neither character quotes, teases or answers for the other. The room never writes a line for Jarvis: the front of the card is your own stored note, word for word.

**What neither offers alone:** an answer from your whole library to something you said aloud, that respects your bookmark, and that ends in a conversation rather than another screen.

## Alternatives considered
1. **Rivals.** Both recommend and you break the tie. Fun twice. Then it is a menu, which breaks Jarvis's "one recommendation" rule, and the banter must be invented on Jarvis's behalf.
2. **One mind.** The Curator becomes Jarvis's face. Simple, but it gives Jarvis the talking head we want to avoid, and Jarvis's private knowledge would sit behind her with no visible line between them.
3. **Concierge.** Jarvis greets you at the Atrium and passes you to her. Clear, but it adds a step and a second host without a new ability.

Correspondents won because the handover itself is the feature, and because privacy is visible: she knows only what is on the card.

## Screens and states (`mockup.html`)
- **After a talk (signature).** The door closes to a line of light, the lamp is on, the card is on the tray. *Hand it to the Curator* (tap, or drag it to her cyan ring) or *Keep it in the book*.
- **Reading, then the reply.** Her ring lights, one real spine comes forward, and the card turns over. *Send the question to Jarvis* or *Want to read Klara*. Nothing joins the list until you tap.
- **Sent.** The door opens, the card goes through, she fades. You see the words to say next time.
- **Kept in the book.** Your line, her question and your later answer, together at the chapter where they began.
- **Nothing new.** Door ajar, empty tray, one thing to say on your next walk. No counts, no badge.
- **Jarvis unreachable.** The door is shut and vanishes into the shelves. The room works as usual. An unsent card says "Waiting at the door" and offers *Send* again when you next open the room. Never "sent" before Jarvis confirms.
- **Curator resting.** The card stays face up: "The Curator is resting. It will keep."
- **Listening.** For an audiobook, headphones lie with the book and the card says "Where you paused". The place is the one you told Jarvis: neither he nor the room can see an audiobook player's position.
- **Too many this hour.** Jarvis takes 10 Reading Room changes an hour, voice changes included. A question he can't take stays on the tray: "The question hasn't gone yet." *Try again* or *Keep it in the book*.
- **Late.** From 21:30 the lamp is low. From 22:00 to 05:30 Jarvis refuses all Reading Room use, so the room makes no calls. There is no card text, no Curator and no wit: "It's late. Jarvis isn't taking cards until morning. Yours will keep." One button: *Put the lamp out*. An unsent card goes only when Chris next taps *Send*.
- **Reduced motion:** same steps, no movement. **Keyboard:** every step has a button, and focus follows.

## The handoff, step by step
**Jarvis to the room**
1. By voice, you say something about a book. Jarvis saves it with `reading_room_update(op="note_add", item_id, notes, chapter_limit)` and your place with `op="bookmark"`.
2. When the room opens or regains focus between 05:30 and 22:00, it asks Jarvis for new notes through the room-safe view (**needs Jarvis**), once for everything on the go.
3. A note not seen before becomes the card. Seen notes are remembered in one small document in the account's `state` collection.
4. If you ask Jarvis for the room, it can give a link ending `#B-0019`, which opens at that book's card.

**The room to Jarvis**
1. *Hand it to the Curator* sends Claude (`LIB.sample`) only: the book's title, your bookmark, the note, and a numbered list from your catalogue. The reply is one number, one line and one question. The title on the card always comes from the catalogue.
2. *Send the question* calls `op="note_add"` on the same book, starting "From the Curator:", with the same chapter limit.
3. On the walk you ask "What did the Curator ask?" and Jarvis reads its companion notes. Your answer is saved the same way and appears on the next visit.
4. *Want to read* uses the room's own journey. Jarvis learns of it through the usual Drive route.

## What is new, and what it replaces
- **New:** the reading table (a place, `placeRegister`), the hidden door, the two-sided card, silver as Jarvis's colour.
- **Later:** the line of light also appears in the 3D bookcases of all four rooms, only when a card is waiting.
- **Replaces:** any unprompted Curator line in the Atrium. On mornings with a card, the day's first open lands on the table; otherwise the Atrium opens as now.

## Needs
**Reading Room:** the `mcp` capability with two Jarvis tools and your consent; a table linking room ids to Drive ids (`B-0019`); a sleep and wake state; the new place; a "listening or reading" choice on the book's card, kept in `state`; and no calls to Jarvis from 22:00 to 05:30.
**Needs Jarvis:**
- A room-safe view: bookmarks and notes only, as plain JSON. Today's `companion` view returns more than the room needs, so the page never calls it. **This comes before any live call.**
- Agreement that the room is a new place Jarvis answers to, with only the Reading Room tools allowed.
- A date and an id on each note, so "Saturday's walk" is true and nothing shows twice.
- Only when asked: the morning brief stays silent about the Reading Room, as Jarvis does now.
- A line of guidance: recognise "From the Curator:", put it as the Curator's question, and never read it out unasked.

## Smallest first slice
One book, one direction and back: Hitchhiker's only, 2D table, card, Curator's reply, send. It needs the room-safe view and one live test of each call. If live calls prove unworkable, the front of the card can travel in the Drive export instead (next morning, not live), and the return leg waits.

## Risks
- **Live calls are untested**, including what the notes look like when they arrive and how long the Mac takes.
- **A weak question kills it.** Test 20 real notes with real Claude before release. If she has nothing good, the back holds the book alone, or "Nothing worth adding."
- **Spoilers:** the limit in her prompt is a request, not a lock. Keep her question to your own note, and her line about the other book to its opening.
- **Audiobook chapters may not match the printed ones.** Treat the place as what Chris said, and keep the Curator's question to his own note.
- **Dictated notes can be wrong.** Show them as stored, and let Chris correct them by telling Jarvis.
- **Novelty fades.** The scene takes under two seconds and can be tapped through.

## Questions for Chris
1. On mornings with a card waiting, may the table open before the Atrium? (Recommended: yes.)
2. Books only at first, or albums and series too? (Recommended: books, because only they have bookmarks.)
