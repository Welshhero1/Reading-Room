# The Reading Room and Jarvis: one experience

27 Dec 2026, updated 28 Dec for Jarvis v0.7.0. Status: **parked, 30 Dec 2026**. The owner was not convinced by the door. The current plan is `docs/plans/curator-and-jarvis.md`. Nothing in the app has changed.

Three design agents answered the same question separately. Each folder has a `design.md` and an interactive `mockup.html` (sample notes and lines, not approved copy).

| Design | In one line | Verdict |
|---|---|---|
| [The door in the shelves](duet/design.md) | Something you told Jarvis is on a silver tray. Hand it to the Curator; she answers with one book and one question, which goes back to Jarvis | **Build this first** |
| [Pockets](day/design.md) | Your coat hangs in the room with the day's note, ribbon and ticket in its pocket | Take its rules, not its coat |
| [Sounding plates](object/design.md) | Each kept talk draws a figure in sand on a brass plate, one plate per work | Keep for later, as the record |

The sources are the Jarvis specification v5 and guides (28 Dec), `docs/plans/drive-contract.md` and read-only calls to the live Jarvis tools. Jarvis's own `HANDOFF.md` is kept on the Mac mini and has not been read.

## Why the door
- Two of the three agents arrived at the same loop without seeing each other's work: **your words come in from Jarvis, the Curator's question goes out to him.** Each visit gives a reason for the next.
- It belongs in the Rotunda (a bookcase, a lamp, a hidden door). The coat needs a new setting.
- It keeps the owner's rule that the Curator speaks only when asked: handing over the card is asking.
- It gives Jarvis a presence without a second face.

## What it takes from the other two
- **From Pockets:** at most one card at a time, no badge or count, and "leave it with Jarvis" as a real choice. The ribbon (your chapter) goes in the open book.
- **From Sounding plates:** the room keeps its own copy of notes, so they still show when the Mac is asleep. The plates themselves could later be how a finished book is remembered.

## Where this differs from the door design
- **The Atrium stays the front door.** The agent suggested opening on the table when a card is waiting. Instead, a line of light shows in the Atrium and one tap opens the table. That respects the decision of 13 Dec.

## What changed for Jarvis v0.7.0
| Jarvis now | The door |
|---|---|
| Shows voice changes at once; the room still waits for the 07:41 export | The gap is still there, so the idea stands |
| Refuses Reading Room use from 22:00 to 05:30 | The room makes no calls then, and cards wait |
| Keeps the morning brief silent about the Reading Room | Nothing is announced: Chris asks "What did the Curator ask?" |
| Takes at most 10 Reading Room changes an hour | A question that can't go stays on the tray and says so |

The card also suits audiobooks now: headphones by the book, and "Where you paused".

## Before any building
1. **A room-safe view in Jarvis (needs Jarvis).** The `companion` view returns more than the room needs, so the page must never call it. The new view returns only an ID, date, item ID, chapter and note, as plain JSON.
2. **One live call from the published page,** on the iPhone, and again with the Mac asleep. This has not been tested.
3. **Match by ID, never by title.** *The Hitchhiker's Guide to the Galaxy* is both a series (`B-0154`) and its first book (`B-0155`). That is right, but a note matched by title could land on the wrong one.

4. **A security and design review by the build team** (pull request #49) before the room connects to Jarvis.

## Slices
| Slice | What Chris gets | Depends on |
|---|---|---|
| 1 | The door, the tray and your own note, kept in the book. One way, read-only from Jarvis | the four steps above |
| 2 | Hand it to the Curator: one book, one question | 20 real notes tried with real Claude first |
| 3 | Send the question to Jarvis, and your answer comes back | slice 2 proving its questions are good |
| Later | Plates for finished works; the line of light in all four 3D rooms | Chris still using it |

## Reworking what exists
The new ideas were strong enough that no general rework is proposed. Two existing things are touched: the Atrium gains the line of light, and a book's card gains the notes kept from talks.
