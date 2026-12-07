# Module 2: Git Essentials

## Goal

Understand the core git ideas well enough to read what Claude does, ask for the right thing, and recover when something goes wrong.

## Why it matters

Until now, each "version" of The Reading Room replaced the last. If a patch broke something, going back meant asking Claude to undo it. Git gives you a proper history: every step recorded, every change comparable, and any step reversible. It is also how work survives, because in our cloud setup the working environment is temporary (Module 3).

In this setup **Claude runs git for you**. You do not need to memorise commands. You do need to understand what they mean so you can review, question and steer.

## Concepts

| Term | Plain meaning |
|---|---|
| **Repository (repo)** | The project folder plus its full recorded history. |
| **Working tree** | The files as they are on disk right now, including edits not yet recorded. |
| **Staging area** | A holding area where you choose which edits go into the next commit. |
| **Commit** | A saved snapshot with a message, an author and a date. |
| **History** | The chain of commits, newest first. |
| **Diff** | The lines that differ between two states. |
| **Branch** | A named line of work, so you can try things without disturbing the main line. |
| **Remote** | A copy of the repo elsewhere, such as GitHub. |
| **Push / pull** | Send your commits to the remote / bring the remote's commits to you. |

### How a change travels

```
edit files  ->  stage (git add)  ->  commit  ->  push to GitHub
(working tree)   (staging area)     (history)    (remote)
```

The staging step lets you commit related changes together even if you have edited several unrelated things.

### Good commit messages

A commit message is a note to your future self and to anyone reading the history.

- First line: short, in the imperative, saying what the commit does. For example "Split games data into its own file".
- If needed, a blank line, then a few lines on **why**, not just what.
- One idea per commit.

Compare "updates" with "Move librarian prompts out of start.js so they can be edited alone". The second is searchable, reviewable and makes sense in six months.

### Small commits

Small commits are easier to review, easier to understand and easy to undo without losing other work. If a change is too big to describe in one line, it is probably two commits. A useful test: could you explain the diff to a colleague in under a minute?

### .gitignore and generated files

Some files should not be tracked. `dist/index.html` is **generated** by `build.sh` from the source files, so storing it in git creates noise (it is 1.2 MB and changes with every source edit) and a risk of the two disagreeing. A `.gitignore` file lists patterns git should skip, for example `dist/`.

There is a trade-off worth knowing: because we publish `dist/` to the artifact, we can always regenerate it with `build.sh`, so excluding it is safe. `original/index.html` is different. It is a deliberate baseline, so it **is** tracked.

## What we did in this project

The split was the perfect worked example of why history matters.

1. **Before** the split there was one file, `original/index.html`, kept untouched as the baseline.
2. **During** the split we created `src/html`, `src/css/styles.css`, 30 files in `src/js`, `build.manifest` and `build.sh`. In git terms these are new files in the working tree.
3. **Proof** came from rebuilding `dist/index.html` and comparing sha256 hashes with the original. Identical hashes mean identical bytes.
4. **Next** step is to create a repository on GitHub and commit this state. A sensible first commit sequence would be:
   - Add the baseline `original/index.html`.
   - Add the split source tree, `build.manifest` and `build.sh`.
   - Add `.gitignore` excluding `dist/`.
   - Add the course notes.

   Each is a small, describable commit. The history then reads as the story of the project.

From here on, every cleanup (removing an override, replacing a wrapped function) becomes its own commit, and each can be undone independently.

## Command reference

| Command | What it does | When you would use it |
|---|---|---|
| `git status` | Shows changed, staged and untracked files | Constantly. It is the "where am I?" command. |
| `git diff` | Shows unstaged changes line by line | Before staging, to review what changed. |
| `git add <file>` | Stages a file for the next commit | To choose what goes in the commit. |
| `git commit -m "message"` | Records staged changes as a commit | After staging, with a good message. |
| `git log --oneline` | Lists history, one line per commit | To see the story so far. |
| `git switch -c <name>` | Creates and moves to a new branch | Before starting a new piece of work. |
| `git restore <file>` | Discards unstaged edits to a file | To throw away an experiment. This cannot be undone. |
| `git revert <commit>` | Creates a new commit that undoes an earlier one | To safely undo something already shared. |
| `git push` | Sends commits to the remote | Before a session ends. |
| `git pull` | Brings remote commits to your copy | At the start of a session. |

Two cautions. `git restore` permanently discards uncommitted edits, so check with `git diff` first. And `git revert` is the safe way to undo shared work, because it adds a new commit rather than rewriting history.

## Exercise

Do this on the real project, asking Claude to run the commands and show you the output.

1. Run `git status` and describe in your own words what each section means.
2. Make a trivial edit to a comment in one `src/js` file. Run `git diff` and find your change in the output.
3. Stage and commit it with a message you are proud of.
4. Run `git log --oneline`. Is your commit there?
5. Run `git revert` on that commit. Check the log again: you should now see both commits, not a missing one.
6. Explain to yourself why `dist/` is in `.gitignore`.

## Key takeaways

- A commit is a saved, described snapshot. History is the chain of them.
- Changes flow from working tree, to staging, to commit, to remote.
- Write messages that say what and why. Keep commits small and single-purpose.
- Ignore generated output (`dist/`); track baselines and source.
- Claude runs git for you here, but you should be able to read `status`, `diff` and `log` and know what they mean.
- Prefer `git revert` for undoing shared work. Be careful with `git restore`.
