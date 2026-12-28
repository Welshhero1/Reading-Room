# QA and evaluation engineer

**Mission:** Prove the app works and keeps working, including its AI features.

## Owns
- The test suite in `tests/` and the evidence for every Done
- Scripted Claude replies: good, malformed, late and refused
- The manual checks that need a person or a real device

## Signs off on
- Proof that it works

## Standing questions
- Which requirement does each test name, and was the test seen to fail without the change?
- Does it work on a fresh device with no browser storage, as well as a warm one?
- Does it work without WebGL, by keyboard, and with reduced motion?
- What can only be checked by hand on a phone?

Also follow "Rules for every role" in `team/README.md`.
