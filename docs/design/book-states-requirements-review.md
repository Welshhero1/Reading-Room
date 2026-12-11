# Book states: requirements review

Date: 7 Dec 2026. Scope: per-item personal state and how it is shown. Sources: `docs/requirements.md` and the specification (v2 text, change log to v25). Code was not read.

## 1. What exists today

| Source | Wording | Concerns |
|---|---|---|
| Spec v2 table, Golden books | "Books owned at home shine gold and sparkle; toggled per book or per series volume" | Ownership |
| Spec v2 table, Reading list | "Books to read get a red ribbon on the shelf; the list can be copied as text" | List |
| Spec, sync | "Journey entries merge per book by newest upd"; list and owned: "account copy wins" | Sync |
| REQ-028 | Owned (golden) toggles per book or series volume and persists | Ownership |
| REQ-034 | Surprise me picks a book "not on the reading list" | List only; ignores owned and finished |
| REQ-037 | Amber, green and blue marks on shelves | Display |
| REQ-061 to 067 | Storage, merge, account wins, two-device sync "Not found" | Sync |
| Implemented, not in spec | Constellation view; "Do you like it?" taste feedback; Curator replacing disliked items; golden items steering replacements | **No requirement at all** |

The specification is silent on the constellation, orbits and taste, and on how list, ownership and status relate: features were specified alone.

## 2. Gaps, conflicts and ambiguities

1. **List versus Want to read.** Both mean "I intend to read this", yet they are separate stores (`list` ids; journey status). A book can be on the list with no status, or "Want to read" and off the list. REQ-034 and REQ-037 each see only one of them.
2. **Reading and on the list.** Not forbidden, not defined. The owner's case (owned, listed, yet orbiting) shows the display rule is unspecified: orbit should mean only "Reading now".
3. **Meaning of owning.** Spec: owned at home; a collection fact, independent of intent.
4. **Finished in the galaxy.** Unspecified. Finished must not orbit; it needs a stable resting place.
5. **Taste (like / not for me).** Unspecified. Is "not for me" the same as dropping a book? Can a finished book be "not for me"? Rating (1 to 5) and like overlap.
6. **"On the shelf".** Appears as a label with no requirement. It reads as a state, but it is only a location (the book exists in the collection).
7. **Per room.** Spec describes states for books only. Music, Screen and Games rooms have "Do you like it?" and golden items but no stated list or status. Consistency across rooms is unspecified.
8. **Wording.** Spec uses "Want to read", "Reading now", "Finished", "Yours", "golden", "owned", "reading list". No single label set.
9. **Sync.** Journey merges per book by newest `upd`; list and owned use "account wins". A removal on one device may be undone by another. REQ-067 is untested.

## 3. Proposed clean state model

Three independent facts per item, each with one meaning, plus one note field:

- **Yours** (yes or no): I own or have this. Shown as gold. Changes nothing else.
- **Journey** (none, Want, Reading, Finished): where I am with it. The reading list is simply "Journey is Want or Reading": no separate list store. Finished records date, rating and note.
- **Taste** (none, Liked, Not for me): my opinion of the item. It steers the Curator and never changes Journey or position.

"On the shelf" is not a state; it is where the item lives, and shall not appear as a button.

Galaxy rule: position encodes Journey only (orbit the black hole = Reading; settled ring = Finished; free-floating = Want or none); gold = Yours; dimmed = Not for me. Nothing else moves an item.

## 4. Proposed requirements

| ID | Requirement | Priority | Test level | Status | Notes |
|---|---|---|---|---|---|
| REQ-071 | Each item shall have exactly three personal states: Yours (yes/no), Journey (none, Want, Reading, Finished) and Taste (none, Liked, Not for me), and each shall be changeable independently. | Must | Unit | Proposed | Needs owner decision (Q1). |
| REQ-072 | The reading list shall be defined as all items whose Journey is Want or Reading; no separate list store shall exist. | Must | Unit | Proposed | Amends REQ-029, REQ-034. Needs migration of existing list ids to Want. Owner decision (Q1). |
| REQ-073 | Setting Yours shall not change Journey or Taste, and the reverse. | Must | Unit | Proposed | Fixes the owned-and-listed orbiting case. |
| REQ-074 | Each state shall be changeable from every surface that shows it (reader, shelf, Find a book, drawers, librarian, galaxy). | Must | E2E | Proposed | |
| REQ-075 | A change made on one surface shall show on every other surface within one second, without reload. | Must | E2E | Proposed | |
| REQ-076 | The galaxy shall show Journey by position (orbit = Reading only), ownership by gold, and nothing else by position. | Must | E2E | Proposed | Needs owner decision (Q2). |
| REQ-077 | A Finished item shall never orbit, and shall appear in the Finished place in the galaxy. | Must | E2E | Proposed | Needs owner decision (Q2). |
| REQ-078 | An item that is Yours and on the list but not Reading shall not orbit. | Must | E2E | Proposed | Regression test from the owner's report. |
| REQ-079 | Labels shall be identical on every surface: Yours; Want to read; Reading now; Finished; Liked; Not for me. The words "golden", "owned" and "reading list" shall not appear on buttons. | Must | E2E | Proposed | Needs owner decision (Q3). |
| REQ-081 | The same three states and the same labels shall apply in the Library, Music, Screening and Games rooms. | Must | E2E | Proposed | Needs owner decision (Q4). |
| REQ-083 | Not for me shall dim the item, exclude it from Surprise me and suggestions, and leave Journey unchanged. | Should | Unit | Proposed | Amends REQ-034. |
| REQ-085 | All three states shall sync per item using newest-change-wins, so a removal on one device is not undone by another. | Must | Unit | Proposed | Amends REQ-062 to 064. Merge function testable. |
| REQ-086 | After a change on device A, device B shall show the same states on next open. | Must | Manual | Proposed | Extends REQ-067. Define pass in Q5. |

## 5. Questions for the owner

1. Merge the reading list into Journey, so "on my list" means Want or Reading? Recommended: yes. One idea, one control; existing list items become Want.
2. In the galaxy, where should Finished books rest? Recommended: a calm outer ring, dimmed gold if Yours; Want books float free; only Reading orbits.
3. Final button labels? Recommended: Yours, Want to read, Reading now, Finished, Liked, Not for me.
4. Should music, films and games share the same three states? Recommended: yes, with "Want to read" shown as "Want to try", and with the identical underlying model.
5. What proves two-device sync? Recommended: change on one device, open on a second, and see the same states within a minute, over three cases (add, change, remove).
6. Should Not for me be allowed on a Finished item? Recommended: yes, as it is a verdict on what you read; star rating stays separate and optional.
