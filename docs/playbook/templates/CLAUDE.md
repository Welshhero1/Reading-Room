# <Project name>

<!-- Project memory for Claude Code. Keep it short and factual: under ~150 lines.
     Claude reads this at the start of every session. Update it in the same PR as the change it describes. -->

## What this is

<One or two sentences: what the app does and who uses it.>

## Build and test

<!-- Exact commands. Claude will run these verbatim. -->

| Task | Command |
|---|---|
| Install | `npm ci` |
| Build | `<npm run build>` |
| Run tests | `<npm test>` |
| Run one test | `<npx playwright test path/to/file --grep "name">` |
| Output file(s) | `<dist/index.html>` |

- Tests must run against a fresh build: `<npm test builds first / run build before test>`.
- Node version: see `.nvmrc`.

## Runtime facts

<!-- Things that are true of the runtime and surprise people. Examples to replace or delete. -->

- Runs as: <static page / published artifact / server app>
- Runtime capabilities used: <Claude calls / account database / speech / none>
- These are stubbed in tests by: `<path to test double>`
- Stored data: <where, shape, current schema version>
- Constraints: <size limits, browser support, offline needs>

## Publishing

<!-- Delete what does not apply. -->

- Source of truth: this repository. Never edit the published output directly.
- Staging target: <staging artifact name/URL> (private)
- Production target: <artifact name/URL>
- Publish only from `main`, from files on disk, never pasted through chat.
- Verify: after publishing, compute sha256 of the live file and compare to `<build output sha256 command>`.
- Release log: `<docs/releases.md>`; add an entry for every release.
- Rollback: <steps, e.g. republish the previous tagged build>.

## Working rules

1. One task per session. One purpose per pull request.
2. Plan first for anything larger than a small fix; wait for approval of the plan.
3. Write the test first; show it fails without the change (mutation check); then make it pass.
4. Requirements live only in `<requirements.md>`. Cite REQ IDs in PRs.
5. All changes through PRs using `.github/pull_request_template.md`. Never push to `main`.
6. Grep first, then read line ranges. Do not read whole large files.
7. Move files directly (download, publish); never paste large content through chat.
8. No swallowed errors; no override or patch layers; data in validated JSON, not code.
9. Refactors do not change behaviour: show tests and, where possible, build output are unchanged.
10. Back up data before any migration; migrations are separate PRs.
11. No secrets or unnecessary personal data in code, prompts, or logs.
12. Review agent output before committing. Parallel agents only on separate files.
13. <Project-specific rule.>

## Repository map

<!-- Only the directories Claude needs. -->

| Path | Contents |
|---|---|
| `src/` | <source files> |
| `data/` | <validated JSON> |
| `tests/` | <unit and E2E> |
| `scripts/` | <build, publish, verify> |
| `docs/` | <requirements, releases> |

## Learning note

<!-- Add a line whenever something went wrong or a rule was learned. Date it. Keep the newest first. -->

- <YYYY-MM-DD>: <what happened> -> <rule now followed>
