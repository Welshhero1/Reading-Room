# Building apps professionally with Claude: a playbook

A practical standard for apps built with Claude Code and for artifacts published on claude.ai. It is project-agnostic: it assumes nothing about your app.

**Version 1.1, 12 December 2026.** When a project adopts this playbook, record the version in its `CLAUDE.md`, so later changes to the playbook can be applied deliberately. What changed in each version is listed at the end, in section 9.

## 1. Purpose and how to use it

The aim: an app built with AI assistance that is as dependable as one built by a disciplined team, with every change reviewed, every requirement tested, every release verified.

**With a human**

1. Score the project with `templates/project-assessment.md` (areas, level 0-4, evidence).
2. Pick the lowest-scoring areas that carry the most risk.
3. Work through the adoption guide (section 6) or the checklists (section 7).
4. Copy the templates into the project and fill them in.

**With Claude**

Give Claude this file and the `templates/` folder, then ask:

> Read README.md and the templates. Assess this project against the checklist and the maturity levels, using templates/project-assessment.md. Show evidence for every score. Then propose the next three pull requests, smallest and highest-value first.

Templates: `CLAUDE.md`, `pull_request_template.md`, `requirements.md`, `test-plan.md`, `release-check.md`, `ci-github-actions.yml`, `project-assessment.md`, `review-and-plan-prompt.md` (a staged multi-agent review, plan, assessment and target scope, with existing documentation audited and kept aligned) (all in `templates/`).

## 2. Principles

1. **The repository is the source of truth.** The published artifact or deployed app is a build output.
2. **Small, reviewed changes.** One purpose per pull request (PR).
3. **Prove behaviour with tests, not assurances.** "It works" from a person or an AI is not evidence. A test seen to fail first is.
4. **Requirements trace to tests.** Every requirement has an ID; every ID has a test or an explicit reason it is manual.
5. **Make good practice the default path.** Automate the checks, protect `main`, and use templates, so the right thing is also the easy thing.
6. **Documentation is code.** It lives in the repository, is reviewed in PRs, and has one authoritative copy.
7. **Refactor with proof.** Change structure, prove behaviour is unchanged (same outputs, same tests, same fingerprint where possible). Never mix refactors with behaviour changes.
8. **Verify what is live.** After publishing, check that what users see is what you built (fingerprint, smoke check), not that the publish call succeeded.
9. **Humans review behaviour; AI reviews code.** The owner decides whether the change does what is wanted. An AI review agent checks correctness, style, and risk in the diff.
10. **Spend tokens deliberately.** Read ranges, not whole files; move files directly, not through chat; use cheaper models for independent research and drafting.

## 3. Maturity levels

Score each app (and, if useful, each area in section 4) from 0 to 4. A project is at the level where **all** criteria for that level are met.

| Level | Name | Criteria |
|---|---|---|
| 0 | Artifact edited in place | The published artifact is the only copy. Changes are made by editing it directly or by pasting through chat. No history, no tests. |
| 1 | In git, with a build | Source is in a Git repository on a remote host. The published file is produced by a build script. A baseline commit exists. A smoke test shows the app loads without errors. |
| 2 | Tested and reviewed | All changes go through PRs with a template. Requirements have IDs and tests. New behaviour has a test that was seen to fail first. Review is by an AI review agent plus a human behaviour check. Tests are deterministic and offline. |
| 3 | CI-enforced, staged, monitored | CI runs on every PR and push to `main`. Branch protection blocks merging on red. Publishing is from `main` only, to staging first, with live fingerprint verification, a release log, and rollback steps. Errors are counted and diagnosable. |
| 4 | Modular, AI features evaluated | Code is modular; data is separate from code and validated. No override/patch layers. Data is versioned with tested migrations. AI features have a fake-model test suite and a scored eval set; prompt changes are reviewed like code. |

## 4. Standards by area

"Minimum" is what every app should do. "Good" is the target for apps people depend on.

### 4.1 Source control and branching

| Minimum | Good |
|---|---|
| Git repository on a hosted remote | Remote has branch protection on `main` |
| `main` always holds the released or releasable state | Squash-merge PRs; history reads as a list of changes |
| One short-lived branch per change, named for its purpose | Branch names carry the requirement ID, e.g. `req-042-export-csv` |
| Baseline commit of any imported artifact, unchanged | Tags for each release |
| `.gitignore` covers build output caches and secrets | Secret scanning enabled |

### 4.2 Requirements and specification

| Minimum | Good |
|---|---|
| One specification file in the repository | Requirements table with `REQ-nnn` IDs, priority, test level, status |
| No second copy of the spec anywhere | Owner decisions logged with date and reason |
| Open questions listed, not guessed | Each PR cites the REQ IDs it touches |
| | A script or CI step fails if a requirement marked "done" has no test |

### 4.3 Testing

Test pyramid, most to fewest:

| Level | Tool (typical) | What it proves | Minimum | Good |
|---|---|---|---|---|
| Unit | Node test runner, Vitest, pytest | Pure logic, data validation | Core logic covered | Every requirement with logic has a unit test |
| End to end (E2E) | Playwright | The real page, in a real browser, does the thing | Smoke test: loads, no JS errors | One E2E per user-visible requirement |
| Visual | Playwright screenshots | Layout has not regressed | Manual look at screenshots | Baselines compared in CI |
| Accessibility | axe via Playwright | No new violations | Run once, record result | Zero serious violations enforced in CI |
| Performance | Playwright timings, size budget | Load time and bundle size within budget | Record file size | Budget enforced in CI |
| Manual | Illustrated checklist | Things automation cannot judge: feel, wording, real devices | Listed in the test plan | Run before each release from a guide with screenshots and Pass/Fail; result recorded |

Rules that apply to all levels:

- **Test first** where practical: write the test, watch it fail, then write the change.
- **Mutation check.** For every new test, show it fails when the feature is removed or broken (revert the change, run the test, see red, restore). A test never seen failing proves nothing.
- **Test doubles for runtimes.** Artifact capabilities (Claude calls, account database, speech) and external services are stubbed. Tests do not call the real model or database.
- **Offline and deterministic.** No network, no clock or random dependence without a fixed seed or fake.
- **Test the current build.** Tests run against a fresh build, never a stale one.
- **Fresh device as well as warm device.** Test a first visit with no browser storage and only the account data. Bugs hide where a developer's own browser is already full of data.
- **Known issues are written as tests marked "expected to fail"** (for example Playwright's `test.fail()`), so the suite tells you the day one is fixed.
- **Look at the screen.** After any visible change, take a screenshot at phone and desktop sizes and look at it before release. Tests check what you asked; a look catches what you did not think to ask.

### 4.4 Code review

| Minimum | Good |
|---|---|
| Every change is a PR; nobody pushes to `main` | AI code-review agent reviews every PR; findings answered before merge |
| PR template used | Human owner does a 2-minute behaviour review (checklist in section 7) |
| Definition of done checked on every PR | Review comments that reveal a pattern become a rule in `CLAUDE.md` |

### 4.5 CI/CD

| Minimum | Good |
|---|---|
| GitHub Actions runs the full test suite on every PR and push to `main` | Failure artifacts (reports, traces) uploaded |
| Red CI is not merged | Branch protection on `main`: PR required, CI required, no force-push |
| Claude reads the CI result itself before calling a PR ready | Claude subscribes to the PR, so CI results and reviews reach it without polling |

Template: `templates/ci-github-actions.yml`.

### 4.6 Releases

| Minimum | Good |
|---|---|
| Publish only from `main` | Publish step is a script, not manual steps |
| Staging artifact published first and checked | Staging check is automated |
| After publishing, compute the sha256 of what is live and compare with the build | Mismatch fails the release |
| Rollback steps written down | Rollback rehearsed once |
| Release log: date, version, sha256, changes | Notes from PR titles |

### 4.7 Architecture

| Minimum | Good |
|---|---|
| Data (content, config, lists) lives in JSON files, not inline in code | JSON validated against a schema at build time |
| Errors are surfaced or logged, never swallowed | One error-handling path; failures have a visible message |
| No new layer that overrides or patches earlier code | Old code is replaced, not wrapped |
| Build script produces the single deliverable | Build is reproducible: same source gives same bytes |

### 4.8 Data safety

| Minimum | Good |
|---|---|
| Back up stored data before any migration | Backup is automatic and restore is tested |
| Stored data carries a schema version | Migrations are numbered, idempotent, and tested forward |
| No destructive change without owner approval | Migration dry-run reports what would change |

### 4.9 AI features

| Minimum | Good |
|---|---|
| Deterministic tests with a fake model (canned responses) | Fake covers success, malformed output, timeout, refusal |
| No secrets in prompts | No unnecessary personal data in prompts; data minimised and justified |
| | Small eval set (20-50 typical requests) scored against the real model; score recorded per release |


### 4.10 Observability

| Minimum | Good |
|---|---|
| Post-publish smoke check: page loads, no console errors | Automated smoke check runs after every release |
| Errors captured to a counter or visible diagnostics panel | Error count and last error reported somewhere the owner looks |

### 4.11 Working with Claude Code

| Practice | Why |
|---|---|
| `CLAUDE.md` is the project memory: build, run, publish, rules | Each session starts with the same facts |
| One task per session; start a new session for a new task | Keeps context small and focused |
| Grep, then read line ranges; never read whole large files | Saves tokens and keeps attention on the relevant code |
| Download and publish files directly; never paste them through chat | Pasting corrupts, truncates, and costs tokens |
| Plan before large changes; approve the plan first | Cheap to correct a plan |
| Subagents (cheaper models) for independent research or drafting; one agent for tightly coupled code; parallel agents only on separate files | Lower cost without conflicts |
| Review agent output before committing | Agents are confident and sometimes wrong |
| Setup script so sessions start ready | No time lost on environment |
| Agents explore and draft; scripts do repeatable lookups | A script gives the same answer each run and can be re-run next month; an agent cannot |
| Cloud network stays limited; allow the fewest hosts needed, one at a time, and never unrestricted for convenience | A session that can reach anything can leak anything |
| A hook commits and pushes stray work before a cloud session ends | Cloud containers are recycled; unpushed work is lost |

### 4.12 Research and external data

Applies whenever facts from outside the project (availability, prices, dates, ratings, links) go into the app.

| Minimum | Good |
|---|---|
| Every fact records its source and the date it was checked | Source URL kept per entry; a re-check date is planned |
| Agents are told: never guess; write "unconfirmed"; record the source; never construct a link or ID you did not see | Unconfirmed items are listed for the owner, not silently dropped |
| Structured primary sources (data embedded in the page, an API) are preferred to search snippets | Snippets used only as leads |
| Matches are verified, not only results: name, year and type must agree; a missing field rejects the match | Match rules are in a script with its own small test |
| Output is read by a person (or Claude, with the person) before it reaches the app | A sample is checked by hand against the source |
| Data rules are tests (known names, links on the right site), each mutation-checked | The lookup script lives in the repository and can be re-run |

## 5. Artifacts specifically

An artifact is a page published on claude.ai. Treat it as a build output of a repository.

| Topic | Rule |
|---|---|
| Visibility | Artifacts start private. Sharing is a deliberate, separate decision by the owner. |
| Source of truth | Once the code is in git, the repository is the source. Do not edit the live artifact directly. |
| Cowork vs Code edits | Edits made in Cowork (chat) and edits made in Code (repository) are different routes. After the code is in git, edit only via the repository, otherwise the next publish overwrites the direct edit. If a direct edit has happened, download it and pull it into the repository first, as its own PR. |
| Publishing | Publish from files on disk, not by pasting the content through chat. Multi-file artifacts (HTML, CSS, JS, assets) are published as files with their served paths. |
| Runtime capabilities | Claude calls, the account database, speech and similar runtime features exist only in the artifact runtime. Tests must stub them; real behaviour is checked manually on staging. |

## 6. Bringing an existing artifact up to standard

Do these in order. Each step is one PR or one commit, with its "done when".

| # | Step | Done when |
|---|---|---|
| 1 | Download the artifact to disk without pasting it through chat. | The file exists locally; its size and sha256 are recorded. |
| 2 | Commit it unchanged as a baseline. | One commit containing only the downloaded file; message says "baseline". |
| 3 | Split into source files plus a build script. Prove the build reproduces the baseline byte for byte. | `sha256(build output) == sha256(baseline)` and the comparison is a script, not a claim. |
| 4 | Add a smoke test: the page loads with no JS errors. | The test passes on the build and was seen to fail when a deliberate error is introduced. |
| 5 | Put the repository on GitHub. | Remote exists; `main` pushed; collaborators added. |
| 6 | Extract requirements from the existing spec into a table with REQ IDs. | One requirements file; the old spec is deleted or points to it; open questions listed. |
| 7 | Add `CLAUDE.md` from the template. | Build, test, publish commands and working rules are written and correct. |
| 8 | From now on, change everything through PRs. | Next change is a PR using the template; no direct pushes to `main`. |
| 9 | Add CI and branch protection. | A deliberately failing PR cannot be merged; a passing PR can. |
| 10 | Publish from `main` and verify the live fingerprint. | Live sha256 equals build sha256; release log entry written. |

**Cleanup roadmap** (after step 10, each item its own PR, each with tests first):

1. Add tests for the highest-risk existing behaviour (characterisation tests: pin what it does now).
2. Move inline data into validated JSON.
3. Remove swallowed errors; make failures visible.
4. Delete override and patch layers by folding them into the original code.
5. Split large files into modules.
6. Add E2E tests per requirement; accessibility and performance checks.
7. Add versioned storage and migration tests.
8. For AI features, add the fake-model suite and the eval set.

Every refactor PR must show unchanged behaviour: the tests pass before and after, and where practical the build output is identical or the differences are explained.

## 7. Checklists

### New project setup

- [ ] Repository created on GitHub; `main` protected
- [ ] `.gitignore`, `.nvmrc` (or equivalent), package manifest
- [ ] `CLAUDE.md` filled in from the template
- [ ] `requirements.md` created; first requirements have IDs
- [ ] Build script produces the deliverable
- [ ] Smoke test passes
- [ ] CI workflow added and green
- [ ] PR template added
- [ ] Staging artifact (or environment) created, private

### Definition of done for a PR

- [ ] One purpose; description says what changes for the user
- [ ] Requirement ID(s) cited, or "none: refactor/chore" stated
- [ ] New or changed behaviour has a test
- [ ] The new test was seen to fail without the change
- [ ] Full test suite passes locally against a fresh build
- [ ] CI is green
- [ ] AI code review done; findings fixed or answered
- [ ] Risk and rollback stated

### PR review for the owner (about 2 minutes)

- [ ] **Behaviour:** does the described user-visible change match what I wanted?
- [ ] **Evidence:** are test results and a failing-before test shown? Screenshots for visual changes?
- [ ] **Requirement:** is the REQ ID right and the status updated?
- [ ] **Risk:** what could break, who would notice, how do we undo it?
- [ ] Decision: merge, ask a question, or request changes (never "OK" without reading)

### Release

- [ ] All intended PRs merged; `main` CI green
- [ ] Clean checkout of `main`; fresh build
- [ ] Full test suite passes on that build
- [ ] sha256 of build recorded
- [ ] Published to staging; smoke check passed
- [ ] Manual checks from the test plan done, from the illustrated guide, on a phone as well as a computer; results recorded
- [ ] Published to production from files on disk
- [ ] Live sha256 equals build sha256
- [ ] Release log entry added (date, sha256, changes)

### Data migration

- [ ] Owner approved the migration
- [ ] Backup taken and restore checked
- [ ] Stored data has a schema version; the version is bumped
- [ ] Rollback tested, or the lack of rollback stated and accepted

## 8. Anti-patterns

| Symptom | Why it hurts | Instead |
|---|---|---|
| Editing the published artifact directly | The next publish overwrites it; the repository no longer matches reality | Edit source, build, publish; if it happened, pull it into the repository first |
| Tests that pass first time and were never seen to fail | They may test nothing | Remove the feature or break it, see red, restore |
| "OK, merge" without reading | Review becomes theatre; defects ship | Use the 2-minute owner checklist; ask for evidence |
| Catch-all `try/catch` that ignores the error | Failures become invisible and unfixable | Catch specific errors; log or show them; let unexpected ones fail |
| `vNN` layers overriding older code | Behaviour depends on load order; nobody knows which code runs | Fold the change into the original; delete the old code |
| Two specifications | They drift; tests trace to the wrong one | One requirements file; delete or link the other |
| Running tests against a stale build | Green result says nothing about current code | Tests build first, or CI builds fresh |
| Pasting large files through chat | Truncation, corruption, token cost | Download and publish files directly |
| Refactor mixed with behaviour change | Cannot tell what caused a regression | Separate PRs; prove the refactor changes nothing |
| Trusting "published successfully" | The call may succeed while the content is wrong or stale | Compare the live sha256 and run the smoke check |
| Letting an agent fill in facts it could not find | Confident fiction ships to every user | "Unconfirmed beats guessed"; record sources; test the data rules |
| Building links or IDs from a pattern | They look right and often go nowhere | Use only links seen on the source; otherwise fall back to the service's home page |
| Matching on name alone | A film and a series with the same name get swapped | Require year and type to agree; reject when a field is missing |
| Sending more agents at a repeatable lookup | Different answers each run; costly | Write a deterministic script once the method is clear |
| Testing only on the developer's own browser | Stored data hides first-visit bugs | Test a fresh device with only the account data |

Example (The Reading Room): one published artifact, taken from level 0 using section 6.

## 9. Version history

| Version | Date | Changes |
|---|---|---|
| 1.0 | 12 Dec 2026 | First version. |
| 1.1 | 12 Dec 2026 | Testing: fresh-device tests, known issues as expected-to-fail tests, look at screenshots, illustrated manual release check (template `templates/release-check.md`). CI: Claude reads the result itself. Working with Claude Code: agents vs scripts, limited cloud network, stop hook. New section 4.12 on research and external data. Five new anti-patterns. |
