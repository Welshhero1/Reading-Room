# Project assessment: <Project name>

Assessed on: <YYYY-MM-DD> | By: <person / Claude> | Against playbook version: <date or commit>

## Instruction prompt for Claude

Copy this to Claude (Claude Code or Cowork), with `README.md` and the `templates/` folder attached.

> You are assessing this project against the attached playbook. Do not change any files except this assessment.
>
> 1. Inspect the repository (or the artifact and any files provided). Use grep and read line ranges; do not read whole large files.
> 2. For each area in the scorecard below, assign a level from 0 to 4 using the maturity table in README.md. Score the level at which ALL criteria are met.
> 3. For every score give concrete evidence: file paths, commands run and their results, or "not found". Do not score on assurances in documents; verify by running things where you can (build, tests, sha256 comparison).
> 4. Give one next step per area, small enough to be a single pull request.
> 5. State the overall level (the lowest area that matters most is the cap), the three highest-risk gaps, and propose the next three pull requests in order, each with its purpose, requirement or risk addressed, and the evidence it will produce.
> 6. List questions for the owner instead of guessing.
> Stop after presenting the assessment and wait for approval.

## Scale

| Level | Meaning |
|---|---|
| 0 | Artifact edited in place; no history or tests |
| 1 | In git with a build; baseline and smoke test |
| 2 | Tested and reviewed via PRs; requirement IDs traced to tests |
| 3 | CI-enforced, staged releases, live verification, monitored |
| 4 | Modular, validated data, versioned migrations, AI features evaluated |

## Scorecard

| Area | Level 0-4 | Evidence | Next step |
|---|---|---|---|
| Source control and branching | | | |
| Requirements and specification | | | |
| Testing: unit | | | |
| Testing: E2E | | | |
| Testing: visual, accessibility, performance | | | |
| Testing: test doubles, offline, deterministic | | | |
| Code review and definition of done | | | |
| CI/CD and branch protection | | | |
| Releases: staging, live verification, log, rollback | | | |
| Architecture: data, errors, modules | | | |
| Data safety: backups, versioning, migrations | | | |
| AI features: fake-model tests, evals, prompts | | | |
| Observability: errors, smoke check | | | |
| Working with Claude Code: CLAUDE.md, setup script, practices | | | |
| Artifact handling: source of truth, publishing, privacy | | | |

Mark an area "n/a" with a reason if it does not apply (for example, no AI features).

## Summary

- Overall level: <0-4>
- Top three risks:
  1. <risk>
  2. <risk>
  3. <risk>

## Proposed next three pull requests

| # | Title | Purpose / requirement | Evidence it will produce |
|---|---|---|---|
| 1 | <title> | <purpose> | <tests, sha256, screenshots> |
| 2 | <title> | | |
| 3 | <title> | | |

## Questions for the owner

- <question>
