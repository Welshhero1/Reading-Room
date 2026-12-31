# Module 5: Branches and Pull Requests

## Goal

Learn how a change travels from an idea to `main` safely: on its own branch, reviewed in a pull request, merged by the owner, with `main` always ready to release.

## Why it matters

Module 2 gave you history. This module gives you control over what enters that history. When Claude writes code quickly, the bottleneck is no longer typing, it is judgement: is this change right, and do I understand it? A pull request (PR) is the place where that judgement is exercised and recorded.

The rule in this project is simple: **every change goes on a branch and reaches `main` through a pull request that the owner reviews.**

## Concepts

| Term | Plain meaning |
|---|---|
| **Branch** | A named line of work that leaves `main` untouched until you decide to merge. |
| **Pull request** | A proposal to merge a branch into `main`, with a discussion page attached. |
| **Files changed** | The PR tab showing every line added or removed. This is what you review. |
| **Review** | Your verdict on a PR: approve, comment, or request changes. |
| **Merge** | Bringing the branch's commits into `main`. |
| **Check (CI)** | An automated test run attached to the PR. |

### One branch per change

Never work on `main` directly. Create a branch for each purpose, named by its kind of change:

- `fix/` for a bug: `fix/stale-coming-dates`
- `feat/` for new behaviour
- `docs/` for documentation only

A good name tells a reviewer what to expect before they open anything. If a branch starts to hold two unrelated ideas, split it.

### The pull request as review and record

A PR does two jobs. It is a **review gate**: nothing reaches `main` until a person has read it. It is also a **record**: months later, the PR explains what changed, why, and who agreed. Commit messages say what each step did; the PR says what the whole change was for.

### Reading "Files changed"

You do not need to understand every line. Ask:

- Does the list of files match what I asked for? Surprise files are the first warning sign.
- Are the changes small enough to read?
- Is there a test, and does it fail without the fix?
- Has anything been deleted that I did not expect?

### Approve, comment, request changes

- **Comment**: a question or remark that does not decide anything.
- **Request changes**: "not yet", with reasons.
- **Approve**: "I have read this and I am content."

### Why owner review matters even with AI

Claude can be wrong confidently, and it cannot know your intentions unless you state them. Review is where owner knowledge enters: what the collection is for, what the audience expects, which trade-offs are acceptable. A reviewer who merges without reading has turned a safety gate into a formality.

### Merge, then tidy up

After merging, delete the branch (it has served its purpose; its commits live on in `main`), update your local `main`, and re-run the tests. A clean, current `main` is the starting point for the next change.

### Keeping main always releasable

If `main` is always in a state you could publish, releasing is a calm, routine act (Module 8) and you can always branch from a known-good point. Branches and PRs are the mechanism that makes this true.

### Checks on PRs: a preview of Module 9

Later, a CI service will run the tests automatically on every PR and show a green tick or a red cross beside it. Until then, Claude runs `npm test` before each commit, and you can ask to see the result. The principle is the same: evidence attached to the proposal.

## What we did in this project

The branch was `fix/stale-coming-dates`. Two books still said they were "coming" although their dates had passed.

1. **Test first.** The [REQ-019] test had been marked as an expected failure, a placeholder for a known bug. We removed that marker. The test then failed, naming `f_rising` and `f_bigmath`. A failing test that names the culprits is the best possible starting point.
2. **The fix.** In `src/js/00-books-data.js` we changed the two entries to "Out now": Rising Thunder (Neal Shusterman, 1 Dec 2026) and Big Math (Strogatz & Townsend, 19 Nov 2026). The test passed.
3. **Retiring a test.** The byte-for-byte baseline build test existed to prove the split into source files changed nothing. That job was done, and the app has since changed on purpose, so the test would only get in the way. We replaced it with a more useful one: "output is exactly the source files in manifest order".
4. **Recording decisions.** We wrote down owner decisions REQ-019 and REQ-024: the collection has no fixed size, and is a mix of the owner's books and recommendations.
5. **Two commits, one per purpose** (`788caa1`, `5fff8b9`), so each can be understood or undone alone.
6. **Pushed** the branch to GitHub.
7. **Opened the PR** as Welshhero1/Reading-Room#1. Claude used the GitHub REST API for this, because this cloud session cannot use GitHub's GraphQL API.
8. **Subscribed to the PR's activity.** Rather than repeatedly checking, Claude was woken by the merge event. This is cheaper and quicker than polling.
9. **Owner review and merge.** You reviewed and merged; the merge commit is `a154364`.
10. **Tidy up.** Claude pulled `main`, deleted the local branch and re-ran the tests: 11 passed.

### Stacked pull requests (31 Dec 2026)

Refresh the shelves needs the New for you panel, which was still waiting for review. So its branch starts from the New for you branch, not from `main`, and its pull request is compared with that branch. You see only the new work. The order matters: merge New for you first, then check the second one says it will merge into `main` before you merge it.

What happened: both were merged 20 seconds apart, while the second still pointed at the first one's branch. GitHub said "merged", but the work had not reached `main`. Nothing was lost: the branch was still there, and a new pull request into `main` carried it across. The lesson for whoever stacks them: point the second at `main` as soon as the first is merged, and only then ask for it to be merged.

## Command reference

| Command | What it does | When you would use it |
|---|---|---|
| `git switch -c <branch>` | Creates and moves to a new branch | Before starting any change. |
| `git push -u origin <branch>` | Sends the branch to GitHub and links the two | The first push of a branch. |
| `git switch main` | Returns to the main line | After the PR is merged. |
| `git pull --ff-only` | Updates `main`, refusing anything but a simple fast-forward | To catch up safely; it fails loudly rather than creating surprise merges. |
| `git branch -d <branch>` | Deletes a merged local branch | Tidying up. It refuses if the branch is unmerged. |

## Exercise

1. Ask Claude to open Welshhero1/Reading-Room#1 and walk you through its "Files changed". Find the two data entries and the replaced test.
2. Find commits `788caa1` and `5fff8b9` in `git log --oneline`. Does each have one purpose?
3. Find the merge commit `a154364`. What does it join?
4. Ask Claude to make a trivial `docs/` change on a new branch, push it and open a PR. Review it as owner: leave a comment, then approve and merge.
5. Tidy up with the five commands above and confirm `npm test` still passes.

## Key takeaways

- One branch per change, named `fix/`, `feat/` or `docs/`.
- A PR is both a review gate and a permanent record.
- Review "Files changed" for surprises, size, tests and deletions.
- Write the failing test first; it proves the fix.
- Commit one purpose at a time.
- The owner's review is where intent enters, whoever or whatever wrote the code.
- After merging: pull, delete the branch, re-run tests.
- Keep `main` releasable, and let CI checks (Module 9) back up your judgement with evidence.
