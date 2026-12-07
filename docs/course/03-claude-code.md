# Module 3: Working with Claude Code

## Goal

Know what a Claude Code session is, how to give it standing instructions, how to ask well, and how to keep its work reviewable and efficient.

## Why it matters

Claude Code is capable of large changes quickly. The quality of the result depends heavily on how clearly the task is framed and how carefully you review the output. Good habits here prevent most of the problems that otherwise show up later.

## Concepts

### What a session is

A session is one working conversation with Claude Code. In our setup it runs in a **cloud container**: a temporary machine with your repository checked out, where Claude can read files, run commands and use git.

The important consequence is that the container is **ephemeral**. When the session ends, anything not saved elsewhere may be gone. So the rule is simple: **commit and push your work to GitHub before you stop.** GitHub is the durable home. The session is a workbench.

### CLAUDE.md: project memory

Claude starts each session knowing nothing about your project except what is in the files. A file named `CLAUDE.md` at the root of the repository is read at the start and acts as standing instructions. Good contents for this project would include:

- What The Reading Room is and how the source is laid out.
- That you edit `src/` and never `dist/`, and that `build.sh` generates the output.
- How to build and how to verify (the hash check, screenshots).
- Conventions: British spelling, small commits, one idea per commit.
- Things to avoid: for example, adding more overrides or wrapping functions instead of editing them.

Keep it short and factual. It is the cheapest way to avoid repeating yourself in every session. Claude can help draft it, and you should review it.

### How to ask well

A good request has three parts.

| Part | Question it answers | Example |
|---|---|---|
| **Goal** | What do I want? | "Move the librarian's prompt text out of the start-up file into its own file." |
| **Constraints** | What must not change? | "Behaviour must be identical. Do not edit `dist/`. Keep the build order valid." |
| **Definition of done** | How will we know it worked? | "`build.sh` runs cleanly and the sha256 of the output matches the previous build." |

Compare "tidy up the librarian code" with the version above. The first invites guesses; the second can be checked.

### Plan first for big changes

For anything touching many files or hard to undo, ask Claude to **plan first** (plan mode). In this mode Claude investigates and proposes an approach without changing files. You read the plan, correct it, and only then let it proceed. A few minutes spent on a plan is cheaper than reviewing and reverting a wrong 30-file change.

### Review diffs

Treat Claude's work as you would a capable colleague's: read it before it goes in. Ask to see the diff, and check:

- Does it only touch what the task needed?
- Is it the size you expected?
- Does it match the constraints you set?
- Has it quietly added an override or a `try/catch` that hides errors?

If a diff is too large to read comfortably, the task was too large. Split it.

### One task per session

Keep a session focused on one task. A long, wandering session accumulates unrelated context, which costs tokens and makes the model less sharp (Module 4). When the task is done and pushed, start a fresh session for the next one.

### Managing context: /clear and /compact

Two commands help within a long session.

| Command | Effect | Use when |
|---|---|---|
| `/clear` | Empties the conversation and starts fresh | You are switching to an unrelated task. |
| `/compact` | Summarises the conversation so far to free space | You are continuing the same task but the conversation has grown long. |

### Skills and slash commands

Claude Code supports reusable commands and skills that package a way of doing something. At a high level:

- **`/code-review`** reviews a change for correctness problems.
- **`/simplify`** looks at changed code for cleanup and simplification.

Which are available depends on your setup, so ask Claude what it has. Treat them as a second pair of eyes before you commit, not as a replacement for reading the diff.

### Verify with screenshots

For a visual app like The Reading Room, "the code looks right" is not enough. Ask Claude to **load the built page and take screenshots** of the relevant room, and to report any errors in the browser console. Because many errors in this codebase are swallowed by `try/catch`, a clean-looking page does not prove everything works. Screenshots plus console output are much better evidence. This project already does it automatically: `npm test` opens the built page in a headless browser, checks for JavaScript errors and saves a screenshot. Module 6 covers testing in depth.

## What we did in this project

- Ran the first session around one task only: split the single file, with proof.
- Gave Claude a clear definition of done: a rebuilt `dist/index.html` with the same sha256 as the original.
- Kept the large file out of the conversation by downloading it to disk with the artifact tools. Claude then worked on it through the file system.
- Retained `original/index.html` as a baseline so any later change can be compared.
- Recognised that the cloud container is temporary, which is why the next step is to put the repository on GitHub and push.

## Exercise

1. Open the existing `CLAUDE.md` in this repository and review it: is every line true and useful? Ask Claude to change one thing you would do differently, and check the diff before it is committed.
2. Write one request of your own in the goal, constraints, definition-of-done format. A suggestion: "Add a comment at the top of each data file saying which room it belongs to." Run it, then read the diff.
3. Ask Claude to plan, without changing files, how it would remove one redefined CSS rule properly. Read the plan critically. Is anything missing?
4. Ask Claude what skills and slash commands are available in your session.

## Key takeaways

- A session is a temporary cloud workbench. Push to GitHub before it ends.
- `CLAUDE.md` is standing project memory. Keep it short, true and useful.
- Ask with a goal, constraints and a definition of done.
- Plan first for big or risky changes, and always read the diff.
- One task per session. Use `/clear` to switch tasks and `/compact` to continue a long one.
- Verify visually with screenshots and console output, not just by reading code.
