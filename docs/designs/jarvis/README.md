# The Reading Room and Jarvis: one experience

27 Dec 2026. Status: **design for the owner to approve**. Nothing in the app has changed.

Three design agents answered the same question separately. Each folder has a `design.md` and an interactive `mockup.html` (sample notes and lines, not approved copy).

| Design | In one line | Verdict |
|---|---|---|
| [The door in the shelves](duet/design.md) | Something you told Jarvis is on a silver tray. Hand it to the Curator; she answers with one book and one question, which goes back to Jarvis | **Build this first** |
| [Pockets](day/design.md) | Your coat hangs in the room with the day's note, ribbon and ticket in its pocket | Take its rules, not its coat |
| [Sounding plates](object/design.md) | Each kept talk draws a figure in sand on a brass plate, one plate per work | Keep for later, as the record |

The sources were the Jarvis specification v5, `docs/plans/drive-contract.md` and read-only calls to the live Jarvis tools. No file called a Jarvis handover was found.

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

## Before any building
1. **A room-safe view in Jarvis (needs Jarvis).** The `companion` view also returns a goal and journal mentions, so the page must never call it. The new view returns only an ID, date, item ID, chapter and note, as plain JSON.
2. **One live call from the published page,** on the iPhone, and again with the Mac asleep. This has not been tested.
3. **Match by ID, never by title.** *The Hitchhiker's Guide to the Galaxy* is both a series (`B-0154`) and its first book (`B-0155`). That is right, but a note matched by title could land on the wrong one.

## Slices
| Slice | What Chris gets | Depends on |
|---|---|---|
| 1 | The door, the tray and your own note, kept in the book. One way, read-only from Jarvis | the three steps above |
| 2 | Hand it to the Curator: one book, one question | 20 real notes tried with real Claude first |
| 3 | Send the question to Jarvis, and your answer comes back | slice 2 proving its questions are good |
| Later | Plates for finished works; the line of light in all four 3D rooms | Chris still using it |

## Reworking what exists
The new ideas were strong enough that no general rework is proposed. Two existing things are touched: the Atrium gains the line of light, and a book's card gains the notes kept from talks.
