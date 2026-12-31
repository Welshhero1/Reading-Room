# Module 9: Automation — CI, branch protection and the cloud environment

## Goal

Understand the machinery that checks the work without you asking: continuous integration (CI), branch protection and the cloud environment Claude runs in. Know what is already in place, what the owner still has to switch on, and which limits we met.

## Why it matters

Module 5 gave you a review gate: nothing reaches `main` until a person has read it. Reading is judgement, and judgement is better when it has evidence. Automation supplies that evidence, the same way every time, without anyone remembering to ask.

It also protects you from a quiet failure. A change that passes on one computer can fail on another. A machine that starts clean on every run catches that before your readers do.

## Concepts

| Term | Plain meaning |
|---|---|
| **CI** | Continuous integration: a service that runs the tests automatically whenever work is proposed. |
| **Workflow** | A file that tells GitHub Actions (GitHub's CI service) what to run and when. |
| **Check** | One result from CI, shown as a green tick or red cross on a PR. |
| **Branch protection** | A GitHub rule that stops changes reaching `main` unless conditions are met. |
| **Hook** | A command that Claude Code runs automatically at a set moment, such as when a session ends. |
| **Environment** | The settings of the cloud container Claude Code runs in on the web: network access, variables and an optional setup script. |

### CI is the same gate, enforced by a machine

Until now the rule was "run `npm test` before you commit". That relies on someone doing it. CI runs the same command, but on a clean computer that GitHub starts fresh each time. If a test only passed because of a file left over on one laptop, CI fails. "It works on my machine" cannot slip through.

### Our workflow

The workflow is `.github/workflows/test.yml`, named "Tests". It runs on every pull request and every push to `main`. In plain steps it:

1. Fetches the code.
2. Installs Node, using the version written in `.nvmrc` (currently 22), so CI and developers agree.
3. Installs the project's dependencies and the browser that Playwright (our test tool) needs.
4. Runs `npm test`, which builds `dist/` first and then runs every test.
5. If anything fails, keeps the report and screenshots for 14 days so you can see what went wrong.

The suite is 41 tests and finishes in under a minute. Fast checks get used; slow ones get skipped.

### Branch protection: making the gate compulsory

A green tick that nobody has to respect is only advice. Branch protection turns it into a rule. The owner switches it on in GitHub:

1. Settings, then Branches, then Add rule for `main`.
2. Tick "Require a pull request before merging".
3. Tick "Require status checks to pass" and pick **Tests / test**.
4. Block force pushes (a force push rewrites history).

After that, nothing reaches `main` without a green CI run. Only the owner can do this, because it is a setting on the repository, not a file in it.

### Claude watches the PR

Claude subscribes to a PR's activity. CI results, reviews and the merge then wake it, so it does not poll. Before it says a PR is ready, it reads the check result itself. It merges only when you say "merge". Automation gathers the evidence; you keep the decision.

### Hooks: catching what people forget

A hook runs on its own at a set moment. Here, a Stop hook commits and pushes any stray work before a session ends. The cloud container is recycled afterwards, so unpushed work would otherwise be lost.

### The cloud environment

Claude Code on the web runs in a cloud container. Its **environment** decides three things: what the network can reach, which variables are set, and an optional **setup script** that runs when a fresh container starts.

This project uses the Default environment with **Limited** network access. Package registries are allowed; other sites are not unless added. That is a sensible default: a session that can reach anything can also leak anything.

### Allow the fewest hosts you need

When research needed sites such as JustWatch and IMDb, we found:

- A request to add twelve hosts at once was refused.
- Adding them one at a time worked: `www.justwatch.com`, `www.imdb.com`, `www.itv.com`, `play.hbomax.com` and `www.disneyplus.com`.
- `www.bbc.co.uk` was refused even on its own.
- ITV's site refuses automated clients whatever the allowlist says. An allowlist opens a door; it cannot make the other side answer.

The owner can also add hosts by hand: the environment menu in the session's title bar, then Edit, then Network access, then Allowed domains. Keep "Allow package managers" ticked. The documentation is at https://code.claude.com/docs/en/cloud-environments#network-access.

The rule: allow the fewest hosts you need, one at a time, and never ask for unrestricted access for convenience.

### Other limits we met

- GitHub's GraphQL API is blocked from cloud sessions. Claude uses `gh api` REST calls to open and merge pull requests instead.
- Pushing git tags is refused, so releases are recorded in `docs/releases.md` (Module 8).

## What we did in this project

1. **Wrote the workflow.** The "Tests" workflow arrived in PR #7. Its first run, on 12 Dec 2026, was green.
2. **Tested every PR since.** PR #9 was the first opened after CI reached `main`. PR #10, a bug fix, was green before merge. PR #12, the streaming services work, was tested on each of its three pushes and was green every time.
3. **Added evidence to the PR template.** `.github/pull_request_template.md` has an Evidence section whose first tick-box is "`npm test` passes (CI is green)".
4. **Kept Claude on the PR.** Claude subscribed to PR activity, read the check result itself and merged only on your word.
5. **Added the Stop hook** so stray work is committed and pushed before a session ends.
6. **Widened the network carefully** for research, one host at a time, as described above.

Two things are **not done yet**, and we should say so plainly:

- **Branch protection is not switched on.** Today CI reports, but nothing forces a merge to wait for it. We rely on Claude and the owner to look. The exercise below closes this gap.
- **No setup script.** Each new session installs dependencies (`npm ci`) and Playwright's browser afresh, which makes starting slower. A setup script that pre-installs them would fix this.

## Exercise

1. Switch on branch protection for `main` using the four steps above.
2. Ask Claude to open a tiny pull request, such as a typo fix in a document.
3. On the PR page, watch the "Tests / test" check go from yellow to green.
4. Before it finishes, try to merge. GitHub should refuse. Note the wording of the refusal.
5. When the check is green, say "merge", then ask Claude to tidy up as in Module 5.
6. Optional: open `.github/workflows/test.yml` and, with Claude, match each step to the five plain steps above.

## Key takeaways

- CI is the "run the tests" gate, enforced by a machine on a clean computer.
- A check you can ignore is advice. Branch protection makes it a rule.
- Branch protection is the owner's switch; it is not yet on in this project.
- Claude reads the check itself and merges only when you say "merge".
- Hooks catch what people forget, such as unpushed work.
- The cloud environment controls network, variables and setup; keep the network limited.
- Allow the fewest hosts you need, one at a time, never unrestricted for convenience.
- Known limits: no GraphQL, no tag pushes, and no setup script yet.

## Case study: the catalogue in Google Drive (21 Dec 2026)

The goal was to keep five Markdown files in Drive up to date with the whole collection. Three lessons came out of it.

- **Check what a connector can really do before designing around it.** Claude's Drive connector can read files and create new ones, but it cannot replace a file's contents. The plan changed because of that one fact, so it was checked first and written into the plan (`docs/plans/drive-export.md`).
- **A public repository is not a place for personal data.** Your ratings, notes and owned list stay in the room's account database and in Drive. The export code lives in the repository; the data it reads never does.
- **Split the job between the tools that can each do one half.** A scheduled Claude session can read the room's data and drop files into a Drive "inbox"; a small Apps Script in your own Google account, running as you, can overwrite your files in place. Neither needs a password or token stored anywhere, and the script checks each file before using it (the change log must survive).

Part 2 made the Drive files the master copy. A chat still can't edit a file, so a voice edit is a tiny "change" file in the same inbox, and the Apps Script edits just that item. The lesson: when two places can both change the same thing, decide up front who wins (here, the newest change) and make sure a slower copy can never overwrite a newer one (the Change log check does that).

When two projects share files, write the agreement down and test it. Jarvis reads the same Drive files, so `docs/plans/drive-contract.md` says what neither side may change, and a small set of made-up sample files lets each project check itself without seeing the other's code. This is called a **contract test**.

Try it: open `tools/drive-export/apps-script.gs` and find the `check` function. What would happen if an export accidentally lost its change log?

## Case study: switching things off (31 Dec 2026)

Building "New for you" also meant retiring the Curator's chat and two places. Three lessons.

- **Hide before you delete.** Threads and Exhibitions are out of the menus, but their code and saved data stay, so changing your mind costs one line.
- **Tests tell you what you changed.** Retiring a feature makes its tests fail. Each one is either rewritten for the new behaviour, with a reason, or the change was a mistake. Deleting a red test to get green hides which.
- **Branches in parallel need agreed edges.** Another slice was being built at the same time, so each had its own branch, its own folder (a git *worktree*: a second checkout of the same repository) and a list of files it must not touch. That keeps the two pull requests from colliding.

