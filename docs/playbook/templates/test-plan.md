# Test plan: <Project name>

<!-- Short. One row per area. Link tests to requirement IDs. Update with every PR that adds behaviour. -->

## Principles

- Tests run offline and deterministically, against a fresh build.
- Runtimes (Claude calls, account database, speech, external services) are replaced by test doubles in `<path>`.
- New tests are seen to fail without the feature before they are trusted.

## Plan by level

| Level | Tool | Scope | Runs | Requirements covered | Status |
|---|---|---|---|---|---|
| Unit | <node:test / Vitest> | <logic, validation, migrations> | Every PR | <REQ-...> | <planned / done> |
| E2E | Playwright | <user journeys; smoke: loads, no JS errors> | Every PR | <REQ-...> | |
| Visual | Playwright screenshots | <key screens, desktop and mobile> | Every PR | | |
| Accessibility | axe + Playwright | <key screens; zero serious violations> | Every PR | | |
| Performance | Playwright timings | <load time, file size budget: <value>> | Every PR / release | | |
| AI behaviour (fake) | Fake model | <success, malformed, timeout, refusal> | Every PR | | |
| AI eval (real model) | Eval set of <20-50> requests | <scored against the real model> | Prompt change / release | | |
| Manual | Checklist below, run from `release-check.md` | <what automation cannot judge> | Each release | | |

## Manual checks (per release)

- [ ] <Check on staging: feature X behaves as described>
- [ ] <Real runtime capability works: Claude call / database / speech>
- [ ] <Looks right on a phone-sized screen>

## Test doubles

| Runtime | Double | Location | Behaviours covered |
|---|---|---|---|
| <Claude call> | <fake responder> | `<path>` | <success, error, timeout> |
| <Account database> | <in-memory store> | `<path>` | <read, write, missing key> |

## Known gaps

| Gap | Risk | Plan |
|---|---|---|
| <what is untested> | <low/med/high> | <PR or date> |
