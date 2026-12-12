<!-- Save as .github/pull_request_template.md. Delete guidance comments when filling in. -->

## What and why (user-visible)

<!-- What changes for the user, in plain words. Why it is wanted. If nothing changes for the user (refactor, chore), say so. -->

## Requirement(s)

<!-- REQ IDs from the requirements file, e.g. REQ-012. Or "none: refactor" / "none: chore". -->

## How

<!-- Brief technical approach. Files or modules touched. Anything a reviewer should look at first. -->

## Evidence

<!-- Evidence, not assurance. -->

- [ ] Tests run: `<command>` -> <result, counts>
- [ ] New test fails without the change (show how: reverted the change / removed the feature, output below)
- [ ] Screenshots or recording for visual changes (before / after)
- [ ] Build output compared (sha256 or diff) for refactors: <result>

```
<paste the failing-then-passing test output here>
```

## Risk and rollback

<!-- What could break? Who would notice? How do we undo it (revert PR, republish previous build)? -->

## Not in this PR

<!-- Related things deliberately left out, so the reviewer does not expect them. -->

## Definition of done

- [ ] One purpose; description is user-visible
- [ ] Requirement ID(s) cited
- [ ] New or changed behaviour has a test, seen to fail first
- [ ] Full suite passes locally on a fresh build
- [ ] CI green
- [ ] AI code review done; findings fixed or answered
- [ ] Docs, requirement status and `CLAUDE.md` updated if affected
- [ ] No secrets or unnecessary personal data
- [ ] Risk and rollback stated
