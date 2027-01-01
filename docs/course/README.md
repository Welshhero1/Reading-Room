# From Artifact to Engineered App: a Hands-On Course

A practical course for a director who has built a real app by conversation and now wants to run it like an engineering project. The worked example throughout is **The Reading Room**, a 3D web app you have already built.

## Who this is for

You are technically literate, you lead DevOps and AI work, and you are new to Claude Code and to doing git day to day. You do not need to become a full-time developer. You need to understand what is happening well enough to direct it, review it and trust it.

## How each lesson works

Every lesson has the same shape: a goal, why it matters, the concepts, what we actually did in this project, a short exercise, and key takeaways. Read a lesson, do the exercise on the real project, then move on.

## Course map

| Module | Title | Status |
|---|---|---|
| 1 | [The big picture](01-big-picture.md) | Written |
| 2 | [Git essentials](02-git-essentials.md) | Written |
| 3 | [Working with Claude Code](03-claude-code.md) | Written |
| 4 | [Multi-agent work and token economy](04-multi-agent-and-tokens.md) | Written |
| 5 | [GitHub, branches and pull requests](05-branches-and-pull-requests.md) | Written |
| 6 | [Testing against the specification](06-testing-against-the-spec.md) | Written; updated 12 Dec with mutation checks and manual release checks |
| 7 | Refactoring safely | To be written with the first real refactor (removing dead "vNN" layers) |
| 8 | [Releasing and publishing the artifact](08-releasing-and-publishing.md) | Written |
| 9 | [Automation: CI, branch protection and the cloud environment](09-automation.md) | Written |
| 10 | [Research agents and data you can trust](10-research-and-data.md) | Written |

Each module uses a real piece of work from this project as its example rather than a hypothetical.

## Where the project stands (1 Jan 2027)

- **Source:** the page is split into `src/` (HTML, CSS and about 55 JavaScript files) and rebuilt into `dist/index.html` by `build.sh`.
- **GitHub:** every change goes through a pull request. GitHub runs the tests on each one, in six parts side by side.
- **Specification:** `docs/requirements.md` lists requirements up to REQ-281, each with its test level and status.
- **Tests:** more than 300 automated tests (rules, data and browser), plus a manual release check for things only a person on real devices can check.
- **Releases:** published from `main` after merge, the live file checked against the build by its fingerprint (sha256), and every publish logged in `docs/releases.md`.
- **Working with Jarvis:** the collection is kept in five Google Drive files that Jarvis reads. Edits by voice come back through an inbox, and a scheduled job syncs both every two hours in the daytime ([the plan](../plans/curator-and-jarvis.md)).
- **Newest:** Today waits beside the room in the library, and a tap on a moon tells you its name. In the same pull request, supernovas: finish a whole group and its sun waits for you to set it off. Before it: permanent stars: everything you finish lights a small star in its room's galaxy, and it stays. Earlier: Today, a panel that greets you on the day's first open with what you're in the middle of, over the universe or the library, the Space | Library switch, and the space view, from a universe of all four rooms down to single planets and moons ([how it works](../plans/space-view.md)). Earlier: New for you (suggestions wait until you keep them) and Refresh the shelves (clear what you no longer want).
- **Every Monday:** suggestions for music, films and games ([how it works](../plans/weekly-finds.md)), and upkeep of missing details, second copies and old links ([how it works](../plans/upkeep.md)).
- **Next:** the first refactor (Module 7).

## Daily workflow cheat sheet

The loop is: **plan, test first, small change, verify, review, merge, publish, check.**

| Step | What you do | What to check |
|---|---|---|
| 1. Start clean | One task per session. Claude pulls the latest `main` and starts a branch. | Is the tree clean and the branch new? |
| 2. Plan | State the goal, constraints and definition of done. For anything big, ask for a plan or a design note first. | Does the plan touch only what you expect? Which requirements does it change? |
| 3. Test first | A test that names the requirement, seen failing. | Did it fail for the right reason? |
| 4. Small change | One focused change until the test passes. | Is the diff small enough to read? |
| 5. Verify | `npm test` (it builds first), a mutation check, and a screenshot of anything visible. | All green? Did breaking the fix make the test fail? Does it look right? |
| 6. Pull request | Push the branch and open a pull request with what, why and how it was tested. | Did GitHub's "Tests / test" check go green? |
| 7. Review and merge | You read it and say "merge" (or merge on GitHub). | Do you understand what you are accepting? |
| 8. Publish | From `main`: publish `dist/index.html`, check the live fingerprint matches, log it in `docs/releases.md`. | Live sha256 = build sha256? |
| 9. Check | Run the manual release check on your devices. | Every step Pass? Any Fail becomes a test before the fix. |

### Seven habits worth keeping

- [ ] One task per session, one purpose per commit.
- [ ] Read the diff (or the pull request summary) before accepting it.
- [ ] Never trust a test you have not seen fail.
- [ ] Look at the real screens, not just the test results.
- [ ] Unconfirmed beats guessed: every fact in the data says where it came from and when.
- [ ] Push before you stop; publish only from `main`.
- [ ] Keep large files out of the chat; point Claude at them on disk.

## Conventions

British spelling is used throughout. Commands appear in `code font`. Where Claude runs a command for you in the cloud setup, the lesson still shows it so that you can read and understand what was done.

## Beyond this project

- [The playbook](../playbook/README.md): the standards from this course, written for any app or artifact, with templates.
- [Best-practice review, December 2026](../review-2026-12.md): how this project measured up, and the roadmap.
