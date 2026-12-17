# Module 4: Multi-Agent Work and Token Economy

## Goal

Understand what tokens and the context window are, why they affect both cost and quality, and how to use subagents, parallel agents, model choice and git worktrees sensibly, including when not to.

## Why it matters

Every word Claude reads or writes is counted. A large codebase, a long conversation and a strong model all increase the bill, and a crowded context makes the model less precise. Working economically is not just about saving money. It usually produces better answers too. As a director, this is also the lever that decides whether AI-assisted development scales in your organisation.

## Concepts

### Tokens and the context window

A **token** is a small chunk of text, roughly three-quarters of a word on average. Models read and write in tokens, and usage is measured in them.

The **context window** is the amount of text the model can hold in mind at once: the conversation, files it has read, tool output and its own replies. It has a limit, and it behaves like a desk. A bigger pile does not help; it makes the right page harder to find.

Why it costs money and quality:

- **Money.** You pay for input and output tokens. In a long conversation the earlier material is carried forward on every turn.
- **Quality.** A cluttered context dilutes attention. Old, irrelevant detail competes with what matters now.

Our 1.2 MB file is a good illustration. Pulled into a chat, it would consume an enormous share of the window before any work began.

### Techniques that save tokens

| Technique | What it means | Example here |
|---|---|---|
| **Keep big files out of the conversation** | Move data on disk rather than through the chat | We downloaded the artifact straight to disk via the artifact tools. |
| **Targeted reads** | Search for what you need and read only that | Grep for a function name rather than opening a 10,000-line file. |
| **Split files so edits touch less** | Smaller files mean smaller reads and writes | The librarian now lives in its own file, so changing it reads only that file. |
| **Clear or compact** | Drop or summarise stale context | Use `/clear` between tasks (Module 3). |
| **Give precise instructions** | Less exploring means fewer tokens | Name the file and the outcome. |

Notice that splitting the code was a token-economy decision as well as a tidiness one. Before, any edit risked touching a huge file. Now most edits touch one small one.

### Subagents

A **subagent** is a helper that Claude starts to do a piece of work in its **own separate context**. It reads files, searches, and runs commands there, then returns **only a summary** to the main conversation.

That is the key benefit: the exploration (possibly hundreds of lines of search results) stays out of your main context. You receive the conclusion, not the working. Good uses are searching a codebase for every place something is used, summarising a large file, or drafting something self-contained.

### Parallel agents

When tasks are **independent**, several agents can work at the same time, which saves your waiting time. Examples: drafting several lessons, reviewing different files, researching separate questions. The results come back and the main session assembles them.

### Forks

A **fork** is a way of branching a conversation so that a variation can be explored without disturbing the original line. It is useful when you want to try an alternative approach while keeping the current context intact. Describe what you want to try and ask Claude what options your setup offers.

### Choosing models

Different jobs deserve different models. The strongest model costs more and is slower.

| Work | Suitable model tier |
|---|---|
| Architecture decisions, tricky debugging, planning a risky refactor | The strongest model available |
| Routine edits, drafting, documentation, summarising | A mid-tier model such as Sonnet |
| Searching, simple mechanical tasks, quick lookups | A fast, cheap model such as Haiku |

A sensible rule: start at the cheaper tier for routine work and move up when the task proves hard or the result is poor.

### Git worktrees

If two agents edit the same folder at once, they can overwrite each other. A **git worktree** gives each agent its own separate working folder, tied to the same repository, usually on its own branch. They can then work in parallel without collisions, and you merge the results afterwards using normal git (Module 5).

### When NOT to use multiple agents

Multiple agents are not free. **Each one starts cold**: it knows nothing except what you tell it and what it can find, so you pay to brief it and it pays to orient itself. Avoid them when:

- The task is small. Briefing costs more than doing.
- Changes are tightly coupled. Agents editing related code will make clashing assumptions.
- You need one coherent design. Several agents produce several styles.
- The result needs your judgement at each step.

### Decision table

| Situation | Single agent | Subagent | Parallel agents |
|---|---|---|---|
| Small edit in one file | Best | Overkill | Overkill |
| Understand how something works across many files | Fills your context | Best: returns a summary | Rarely needed |
| Several independent pieces (drafts, reviews) | Slow but coherent | Fine one at a time | Best |
| Tightly coupled change across modules | Best | Only for research | Risky: clashes |
| Long exploratory search | Costly in context | Best | Useful if the areas are separate |
| Two agents both editing code | Safest | Fine | Only with worktrees |

## What we did in this project

This course is itself an example. While the main session split the 10,000-line file into modules and verified the hash, a **cheaper model drafted these lessons in the background**. The two tasks were independent: the lessons did not depend on the code split, and the code split did not depend on the lessons. The strongest model's attention stayed on the delicate, provable refactor, and the routine writing went to a cheaper one.

The same thinking shaped the earlier decisions: downloading the artifact to disk instead of through chat, and splitting into 30 files so future edits stay small.

Note what we did **not** do. We did not put several agents on the split itself. The files had an order dependency recorded in `build.manifest`, so the work was tightly coupled and needed one coherent hand.

### A review panel before building

For the Music Room's "choose from matching albums" feature, the owner stopped a half-built prototype and asked for a review first. Four agents, each on a cheaper model and each with the same written brief, looked at the feature from one angle:

- a **product manager** (what problem, for whom, what counts as done),
- a **designer** (what the screen shows, on a phone and a desk),
- a **developer** (how it fits the code, what can go wrong at run time),
- a **tester** (which tests prove it, and which mistakes they must catch).

They worked in parallel because the reviews did not depend on each other, and none of them edited code. The main session then read the four reports, merged the overlaps, settled the disagreements, and put three questions to the owner. Only after the owner chose ("all matching albums", "show it, I tap", "label the ones I own") did building start, with the answers written into the spec as REQ-101 to REQ-107.

Three things made this worth the tokens:

1. **The brief was written once and shared**, so the agents did not each have to rediscover the code.
2. **The roles were different**, so between them the reports found problems that one view alone might miss: an old reply appearing under a newer search, a failed save losing the list, and a double tap adding an album twice.
3. **A human decided.** The agents recommended; the owner agreed the feature before any code was kept.

### A second example: the whole-app review (17 December)

The same pattern can review the whole app, not just one feature. Four read-only agents ran at once: requirements, design and UX, architecture and build, and test. Each had a different brief and was told to **measure, not guess**:

- the requirements agent matched REQ ids against test names with a script;
- the design agent took phone and desktop screenshots and ran axe-core;
- the architecture agent parsed every file with an AST parser and counted wraps, globals and empty catches;
- the test agent ran the full suite and measured code coverage.

Before relying on the two most serious claims (a dropped sync write and a block split across two files), the main session opened the code and checked them itself. An agent's report is evidence to check, not a verdict. The merged result is [docs/review-2026-12-17.md](../review-2026-12-17.md).

## Exercise

1. Ask Claude to use a subagent to find every place in `src/js` that reads from localStorage, and to return a short list. Notice how brief the reply is compared with how much was searched.
2. Pick two independent small tasks (for example, writing a comment header for the data files and listing which files mention LIB.sample). Decide: single, subagent or parallel? Use the decision table, then explain your choice.
3. For each of these, name a model tier and say why: renaming a variable across one file; deciding how to remove the wrapped functions safely; summarising what the rotunda file does.

## Key takeaways

- Tokens are what you pay for, and the context window is the model's working desk. Clutter costs money and quality.
- Keep big files out of the conversation, read only what you need, and split code so edits stay small.
- Subagents work in their own context and return a summary, keeping your main conversation clean.
- Use parallel agents for independent tasks, and worktrees when they edit code at the same time.
- Match the model to the job: strongest for architecture and hard debugging, cheaper tiers for routine work.
- Each agent starts cold. For small or tightly coupled work, one agent is usually better.
- Before a bigger feature, a panel of reviewers in different roles, sharing one brief, can catch problems early. People still make the decision.
