# Release check: <Project name> <version or date>

<!-- The manual part of a release: what automated tests cannot judge.
     Claude can turn this into an illustrated page (a screenshot per step, Pass/Fail buttons,
     a notes box, and "Copy results"). Run it on the live app, on a phone and on a computer.
     Paste the copied results into the release's pull request or the release log. -->

**Live version:** <artifact version>  **Build sha256:** <first 12 characters>  **Checked by:** <name>  **Date:** <date>

## Before you start

- [ ] The live sha256 matches the build (Claude has checked this)
- [ ] Use a private or fresh browser window for step 1, so stored data cannot hide a first-visit bug

## Steps

| # | Do this | You should see | Phone | Computer | Notes |
|---|---|---|---|---|---|
| 1 | Open the app in a fresh window | It loads with no error message; your account data appears | Pass / Fail | Pass / Fail | |
| 2 | <Main journey, step by step> | <Exact visible result, matching the screenshot> | | | |
| 3 | <Each feature changed in this release> | <Exact visible result> | | | |
| 4 | <A real runtime capability: Claude call / database save / speech> | <It works, and survives a reload> | | | |
| 5 | <Any external link (for example a streaming service)> | <Opens the right app or page, on the right title> | | | |
| 6 | Reload, then open on a second device | <Your changes are still there> | | | |

## Result

- [ ] All steps pass on both devices → release stands
- [ ] Any failure → note what you saw, take a screenshot, and ask Claude to open a bug with a failing test first
