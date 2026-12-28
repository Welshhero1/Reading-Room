# The build team

Eleven roles that review and guide work on the app. The team was first built for the owner's Jarvis project and adapted here on 28 Dec 2026. The two copies are separate: a change to one does not change the other.

- **Role cards** (`team/roles/`): what each role owns, signs off and always asks. Any coding tool can read them.
- **Claude Code agents** (`.claude/agents/`): ten of the roles, ready to call. Each one reads its role card.
- **The project manager** is the main session: it briefs the others, combines their work and answers to the owner.

| Role | Signs off on | Claude model |
|---|---|---|
| Project manager (orchestrator) | Sequencing: what comes next and why | Main session |
| Product manager | What gets built, and why | `sonnet` |
| Solution architect | How a feature fits, and whether a refactor is needed first | `opus` |
| Senior developer / tech lead | Code quality | `sonnet` |
| Integration engineer | Things connecting and staying connected | `sonnet` |
| QA and evaluation engineer | Proof that it works | `sonnet` |
| UX and conversation designer | How it looks, feels and sounds | `sonnet` |
| Security and privacy lead | Data protection and safety | `opus` |
| DevOps and reliability engineer | It builds, runs, recovers and stays fast | `sonnet` |
| AI consultant and tech scout | Which technology, and whether it is still the best choice | `sonnet` |
| Technical writer | The owner can follow it without asking | `haiku` |

## How a feature goes through the team
1. **Frame** (project manager, product manager): the need, the requirement and its acceptance test.
2. **Gate review**, in parallel: does it fit the architecture (architect), do the resources exist (DevOps), does it serve a requirement (product manager), is it leading-edge (AI consultant)? Design, security, development, integration and QA add their views.
3. **Decide** (owner): at most three questions, each with a recommendation. For anything visual, a mockup first.
4. **Build** (main session, or builder agents on separate branches and files), following `CLAUDE.md`.
5. **Verify**: QA checks the evidence; the senior developer reviews the code. Neither reviews its own work.
6. **Teach** (technical writer advises, main session writes): update whichever of these the change affects, in the same pull request. How it was built: `docs/course/`. How it works and how to use it: `docs/guides/`.
7. **Hand over**: a pull request for the owner, with a plain-English summary and one idea worth reusing on another project. Release follows `CLAUDE.md`.

**Small change** (one file, no new behaviour): no team review; the senior developer reviews the finished change. Security joins if saved data or outside text is involved.

## Staying at the leading edge
For every new feature, the AI consultant compares the obvious way with the best current one and says which to use. The findings live in `team/tech-radar.md` (adopt, trial, assess or hold, each with a date and source), reviewed monthly. A newer tool must earn its place: a clear gain for the user or a skill worth learning, a fallback, and no loss of speed on a phone. Try it small before relying on it.

## Using it
In Claude Code, in this repository: `/team-review <what you want>`. Or ask for one role: "ask the solution architect to look at this". A full review runs up to ten agents, so name fewer roles when the question is narrow.

## Rules for every role
- Read `CLAUDE.md` and the parts of `docs/requirements.md` and `docs/plans/` that bear on the brief. Search first, then read only the lines you need; never read whole data files.
- Be specific: file and line, REQ id, or source link. Recommend one option and give its main trade-off.
- Say what you checked and what you did not. Never guess a fact, date or link; write "unconfirmed".
- Protect speed on a phone, the owner's saved data and the owner's attention.
- This repository is public: put nothing private in files, reviews or commit messages.
- Agents recommend. They do not edit, merge, publish, delete data or make product decisions.
- Return at most 400 words: verdict (2 or 3 lines), findings ranked High, Medium or Low, what you sign off or block, and questions for the owner.
