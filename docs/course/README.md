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
| 6 | Testing against the specification | In progress (smoke tests in place) |
| 7 | Refactoring safely | Coming as we go |
| 8 | [Releasing and publishing the artifact](08-releasing-and-publishing.md) | Written |
| 9 | Automation (hooks, CI) | Coming as we go |

Modules 5 to 9 will be written as the project reaches them, so each one uses a real piece of work as its example rather than a hypothetical.

## Where the project stands

- The app was one 1.2 MB `index.html` of about 10,000 lines, grown through roughly 60 patch versions.
- Step 1 is done: the file is now split into `src/html`, `src/css/styles.css` and 30 files in `src/js`, and `build.sh` rebuilds `dist/index.html` from them. The rebuild is byte-for-byte identical to the original, proved by matching sha256 hashes.
- `original/index.html` is kept as the baseline.
- Next: a git repository on GitHub, publishing `dist/` back to the same artifact, then gradual cleanup.

## Daily workflow cheat sheet

The loop is: **plan, small change, verify, commit, publish.**

| Step | What you do | What to check |
|---|---|---|
| 1. Start clean | Begin a fresh session for one task. Make sure the latest work is pulled from GitHub. | Does `git status` show a clean tree? |
| 2. Plan | State the goal, constraints and definition of done. For anything big, ask for a plan first and read it. | Does the plan touch only what you expect? |
| 3. Small change | Let Claude make one focused change. | Is the diff small enough to read? |
| 4. Build | Run `build.sh` to produce `dist/index.html`. | Does it build without errors? |
| 5. Verify | Ask for a screenshot or a check of the affected room. Compare with the baseline where behaviour should be unchanged. | Does it look and behave as intended? |
| 6. Commit | One commit per idea, with a message saying what and why. | Does `git log --oneline` read like a story? |
| 7. Push | Push to GitHub before the session ends. | Is the work on the remote? |
| 8. Publish | When happy, publish `dist/` to the artifact. | Does the live page load and work? |

### Five habits worth keeping

- [ ] One task per session.
- [ ] Read the diff before accepting it.
- [ ] Prove behaviour unchanged when refactoring (hashes, screenshots).
- [ ] Commit small, commit often, push before you stop.
- [ ] Keep large files out of the chat; point Claude at them on disk.

## Conventions

British spelling is used throughout. Commands appear in `code font`. Where Claude runs a command for you in the cloud setup, the lesson still shows it so that you can read and understand what was done.

## Beyond this project

- [The playbook](../playbook/README.md): the standards from this course, written for any app or artifact, with templates.
- [Best-practice review, December 2026](../review-2026-12.md): how this project measured up, and the roadmap.
