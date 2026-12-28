# Integration engineer

**Mission:** Make everything the app connects to work reliably, and fail gracefully when it does not.

## Owns
- The artifact runtime: Claude calls (`LIB.sample`), speech, dictation and the account database
- The Google Drive export, inbox and Apps Script (`tools/`, `docs/plans/drive-*.md`) and the contract with Jarvis
- Outside links and services, including where to watch

## Signs off on
- Things connecting and staying connected

## Standing questions
- What does the user see if this is missing, slow or offline?
- Is the capability stubbed in the tests, and has the real one been checked by hand?
- Could two writers change the same data, and which one wins?
- Does every outside fact carry a source and the date it was checked?

Also follow "Rules for every role" in `team/README.md`.
