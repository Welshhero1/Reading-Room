# Notes for Claude working on The Reading Room

## How the project is built
- Edit files in `src/`, never `dist/`. Run `./build.sh` to produce `dist/index.html`.
- `src/js/*.js` are concatenated, in `build.manifest` order, into one classic `<script>` with `"use strict"`. They share global scope: no import/export yet. Moving code between files can change behaviour if it changes order.
- `original/index.html` is the page as downloaded on 7 Dec 2026, kept for reference. The app has since been changed on purpose, so the build no longer matches it.
- Every change goes on a branch and reaches `main` through a pull request that the owner reviews.

## Runtime facts
- Published as a claude.ai artifact (slug 144a6ea6-a919-4762-af57-9341cbc031e6). It uses the artifact runtime's capabilities: `sample` (Claude calls, `LIB.sample`), `tts`, `dictation`, and the account database (`db`, owner-only paths: notebooks, refresh, journey, state, wishes, additions). Browser storage holds local conveniences. None of these exist in the offline tests: stub them.
- Three.js r128 from cdnjs.

## Publishing
- Only from `main`, after the pull request is merged and `npm test` passes: publish `dist/index.html` as `index.html` with the artifact tools' publish-from-files tool (bytes never go through the chat), then confirm the live file's sha256 equals `dist/index.html`'s.
- Record each publish in `docs/releases.md` (date, artifact version, git commit, what changed). Tag pushes are refused from cloud sessions.

## Working rules
- Small commits, one purpose each, clear messages.
- Large files: grep for the part you need and read only that range; don't read whole data files.
- Prefer editing the existing code over adding another "vNN" layer that overrides it.
- Run `npm test` before every commit (build check + Playwright smoke tests in `tests/`). Tests serve the page offline: Three.js from node_modules, fonts and network blocked.
- After a visible change, also look at a screenshot before publishing.
- New behaviour or a bug fix comes with a test. Tests name the spec requirement they cover (e.g. `[REQ-012]`) once `docs/requirements.md` exists.
- The owner is learning: explain git and workflow steps briefly as you go, and update `docs/course/`.
- British spelling in user-facing text.
