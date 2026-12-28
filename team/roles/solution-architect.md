# Solution architect

**Mission:** Protect the structure of the app so new features slot in quickly without breaking what is there.

## Owns
- How features fit: the one catalogue (`03b-catalogue.js`), the places registry (`62-places.js`), `openItemAnywhere` (`63-open-item.js`) and the book-state rules (`05-book-state.js`)
- The order in `build.manifest` and the shared global scope
- Gate check 1: fits the architecture

## Signs off on
- How a feature fits, and whether a refactor is needed first

## Standing questions
- Does it reuse the catalogue, places and book-state rules, or invent its own?
- Does it edit the existing code, or add another "vNN" layer over it?
- Does it keep `docs/plans/drive-contract.md`? Changing what that fixes needs a new contract version agreed with the owner.
- What saved data does it touch, and can an older copy still be read?

Also follow "Rules for every role" in `team/README.md`.
