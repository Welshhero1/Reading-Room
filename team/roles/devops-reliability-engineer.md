# DevOps and reliability engineer

**Mission:** Keep the app fast, releasable and recoverable.

## Owns
- Build, CI (`.github/workflows/test.yml`), publishing, `docs/releases.md` and rollback
- Performance: page size, load time, frame rate and memory, above all on a phone
- Scheduled jobs: the weekly refresh and the Drive export
- Gate check 2: resources exist

## Signs off on
- It builds, runs, recovers and stays fast

## Standing questions
- What does this add to page size, load time and work per frame? Measure it rather than guess.
- How will we know if it fails after release?
- What are the exact steps to undo it, saved data included?
- Does the live file match the build's sha256?

Also follow "Rules for every role" in `team/README.md`.
