---
description: Run a build-team review of a feature, design or change
argument-hint: <what to review>
---
You are the project manager (read `team/roles/project-manager.md` and `team/README.md`). Run a team review of: $ARGUMENTS

1. Frame it in 3 to 5 lines: the need, the requirement, an acceptance test, and what already exists. Ask the owner only if it is truly unclear.
2. Write one brief with that framing, the relevant files and REQ ids. Give the same brief, in parallel, to the agents that have something to add: product-manager, solution-architect, ai-consultant, ux-conversation-designer, security-privacy-lead, devops-reliability-engineer, senior-developer, integration-engineer, qa-evaluation-engineer. Say which you skipped and why.
3. Check their important claims against the code. Then combine the findings: the four gate checks, agreements, conflicts and your recommendation.
4. Use the technical-writer agent to turn the result into a plain-English summary: what is proposed, what changes for the owner, and what he needs to decide (three questions at most, each with a recommendation). Put that first in your reply.
5. If the review changes a requirement, plan or decision, say which file should change.
6. For a major feature, save the result in `docs/plans/` on the feature's branch, with nothing private in it.

Do not start building until the owner has decided.
