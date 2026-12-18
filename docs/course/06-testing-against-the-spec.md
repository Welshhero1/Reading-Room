# Module 6: Testing Against the Specification

## Goal

Understand how automated tests turn "the specification is met" from an opinion into evidence, and be able to judge whether a test Claude has written is worth trusting.

## Why it matters

When Claude says "it works", that is a claim. A passing test is evidence. The difference matters more as the project grows: nobody, human or AI, can hold 70 requirements in their head and re-check them by hand after every change.

Tests also give you something a director can actually govern with. They answer three questions on demand. Does the product do what we said it would? Did the last change break anything? Is it safe to publish? Without them, the answer to each is "Claude thinks so".

## Concepts

### Specification, requirements, tests, code

```
specification  ->  requirements  ->  tests  ->  code
(what we want)    (numbered,        (prove     (makes the
                   checkable)        each one)  tests pass)
```

The specification is prose. Requirements break it into numbered, individually checkable statements: REQ-007, REQ-012 and so on. Each test names the requirement it covers in its title, for example `[REQ-012]`. Going the other way, `docs/requirements.md` lists each requirement with its test level and status.

That gives **traceability in both directions**:

- From a requirement you can find the test that proves it, or see that there is none.
- From a test you can see which requirement it protects, so nobody deletes it as clutter.

### The test pyramid for this app

| Level | What it checks | Speed | Flakiness | Cost to write |
|---|---|---|---|---|
| **Unit** | Data and pure logic, with no browser | Milliseconds | Very low | Low |
| **E2E** | A real browser (Playwright) driving the page like a user | Seconds | Medium | Medium |
| **Visual** | Screenshot comparison against an approved image | Seconds | Medium to high | Medium, plus upkeep |
| **Manual** | Things only the live artifact runtime can do: real Claude calls, voices, account sync | Minutes, by a human | Not applicable | High, and it never scales |

The shape is a pyramid because you want many cheap, fast, stable tests at the bottom and few expensive, slower ones at the top. Push every check as low as it can honestly go. If a rule can be verified by reading a data file, do not spin up a browser to verify it.

Manual tests are not a failure. Some things genuinely cannot run outside the artifact runtime. The discipline is to list them explicitly (five, in our case) so they are known gaps rather than hidden ones.

### Test-first: red, green, refactor

For a new feature or a bug fix:

1. **Red.** Write a test that describes the behaviour you want. Run it. It must fail, and fail for the right reason.
2. **Green.** Write the least code that makes it pass.
3. **Refactor.** Tidy the code, with the test as your safety net.

For bug fixes this is especially valuable. The test reproduces the bug first, so you know it is real, and it stays behind to stop the bug returning. Acceptance criteria are best written as tests: "done" then means "the test passes", not "Claude says so".

### Trust, but check the test

Claude Code is good at writing tests. The human's job is to check that the test checks the right thing. **A test that cannot fail is worthless.** Typical ways this goes wrong:

- The test asserts something that is always true, such as "the page exists".
- It passes because it never reaches the behaviour in question.
- It copies the code's current output as the expected answer, so it can only ever agree with the code.

The cure is the red step. If you have never seen a test fail, you do not yet know it can.

### Mutation checks: prove the test can catch the bug

The red step proves a new test can fail once. A **mutation check** goes further: after the fix is in, deliberately break the code again, in exactly the way the test is meant to catch, and run the suite. If nothing fails, the test is not protecting you. Put the code back and confirm it passes.

You do not need a tool for this. Ask Claude: "break X on purpose, show me the test fail, then restore it." In this project every fix since the galaxy work has had one, and twice it found a weak test (see below).

### Manual and visual checks: what automated tests cannot see

Automated tests check what someone thought to write down. A person looking at the real screens notices what nobody wrote down. The two work together:

- **A manual release check** is a short script a person follows on real devices after a publish: what to do, what you should see, Pass or Fail. It covers what tests cannot reach, such as your real account, two devices syncing, and how it looks on a phone.
- **Screenshots of every step** make the check easy to follow, and taking them is itself a test. If a screenshot does not match the instruction, either the app or the instruction is wrong.
- **Every manual finding becomes an automated test** before it is fixed, so it cannot come back.

### Test doubles

A test double is a stand-in for something the test cannot or should not use for real. Two matter here.

- **Stubbing the artifact runtime.** AI features call `LIB.sample`, which only exists inside the artifact. In tests we replace it with a stub that returns a fixed answer. The AI feature can then be tested deterministically: same input, same output, every time, no cost and no network. What the stub cannot tell you is whether the real model behaves well. That stays Manual.
- **Serving dependencies locally and blocking the network.** The page needs Three.js. Tests serve it from `node_modules` and abort every other request. The result is fast, repeatable and independent of the internet.

### Tests as safety net and gate

Two roles follow from everything above.

- **Safety net for refactoring.** Cleanup changes structure without changing behaviour. Tests are how you know that is true.
- **Gate before every commit and publish.** In this project, `npm test` runs before each commit. In Module 9 we make it automatic: CI runs the suite on every push, and a failure blocks the change.

## What we did in this project

**The framework.** We use Playwright Test (`@playwright/test` 1.63). `npm test` first runs `./build.sh`, so the tests always check a fresh build, then runs the suite. GitHub runs the same command on every pull request (Module 9). Tests live in `tests/`:

| File | Kind | What it checks |
|---|---|---|
| `build.spec.js` | Build | `dist/index.html` is exactly the manifest's files joined in order. (The first version compared it byte for byte with the original download; we retired that once we started changing the app on purpose.) |
| `smoke.spec.js` | E2E | The app starts with no JavaScript errors, the 3D room is drawn and the dock is visible. |
| `data.spec.js` | Unit | The book data: unique ids, titles and authors, sections, links, vocabulary, dates (REQ-012 to REQ-019). |
| `book-state.spec.js` | Unit | The rules for Want / Reading / Finished and My list, in `src/js/05-book-state.js` (REQ-072, 085, 088, 089). |
| `reading-list.spec.js` | E2E | Old lists migrate without loss; statuses from the account show on the list (REQ-089, 090). |
| `galaxy-states.spec.js` | E2E | The galaxy always shows current statuses (REQ-078, 087, 088). |
| `watch.spec.js` | Unit, data, E2E | Streaming services, title links and the Screening Room data (REQ-091 to 097). |

**Test doubles in use.** `tests/helpers.js` serves the built page at a pretend address with no internet: the page from `dist/`, Three.js from `node_modules`, everything else blocked. `openApp(page, { local, db })` can also fill browser storage and start a **fake account database**, so we can test sync between devices without a real account.

**The requirements list.** A helper agent on a cheaper model turned the specification into `docs/requirements.md`, with each requirement's test level and status, and questions for the owner. It now runs to REQ-097. Each test names the requirements it covers in its title, so a failing test points straight at the promise it protects.

**Lessons from the first run.** REQ-018 failed on 17 learning-path entries with status `start`: the code was right and the requirement was incomplete, so we fixed the requirement. Tests find gaps in the specification, not only bugs in the code. REQ-019 failed on two out-of-date "coming soon" books: we marked it `test.fail()` until the owner decided, and then fixed the data.

**Mutation checks that earned their keep.**

1. *The galaxy.* The first "red" run for the galaxy tests failed only because a test hook was missing, which proves nothing. We removed the real fix instead, and all three tests failed for the right reason.
2. *List order.* A migration test passed by luck: the order came out right even though the code ignored the saved order. Hardening the test (applying the items in reverse) made it fail; then we fixed the rule.
3. *Streaming links.* Letting any website through as a "title link" made the REQ-094 test fail, so the "service's own site only" rule is protected.

**The manual check that found what 28 tests missed.** After the list change was published, we wrote a step-by-step release check for the owner, with a screenshot of every step. Taking the screenshots exposed three problems:

- On a device with nothing saved, the list said "Nothing here yet" while the summary above it said "2 want to read". Statuses arriving from the account were never turned back into the list. All 28 tests passed, because none started from an empty device. We wrote a failing test (REQ-090), fixed it, mutation-checked both halves of the fix, and republished before the owner ran the check.
- The written instruction said Reading list was on the top bar. It is in the More menu. The screenshot showed it at once.
- On a phone the Menu button sits half off screen, and the phone menu has no route to the list. This was already in the original page, so it went on the backlog instead of being mixed into the fix.

**Result.** 41 tests, all passing, in under a minute, on every pull request.

### Worked example: fixing the two serious findings (18 December)

The 17 December review found that changes could be lost silently, and that tracking took about four interactions. The fix followed the same order each time:

1. **Requirements first.** REQ-173 to REQ-177 were written with an "Acceptance:" note, and three existing rows were reworded (REQ-026, 029 and 063). The old wording of REQ-063 was itself causing deleted items to come back.
2. **Pure rules, then unit tests.** The merge logic moved into `src/js/05b-sync-rules.js`, so it can be tested in milliseconds without a browser.
3. **A stand-in that can fail.** The fake account database in `tests/helpers.js` learned to fail writes on demand (`window.__dbFailNext`) and to write as another device (`window.__dbRemoteWrite`). Before that, the tests could not even describe the bug.
4. **Mutation check.** The new browser tests were run against the *old* code: 5 of 6 sync tests and all 5 tracking tests failed. They were then run against the new code, where all passed. The one sync test that passed both times shows behaviour the old code already had, which is fine to keep as protection.
5. **Measure, don't trust the report.** The review said a search result "flies to the shelf instead of opening". Measuring showed the book does open, but only after a camera flight of several seconds (still unfinished after 15 s in the test browser). The fix was the same, but the claim was corrected.

## Exercise

Do this on the real project, with Claude running the commands.

1. Open `docs/requirements.md` and find the list of questions for the owner. Answer two of them in your own words, for example whether the collection should have 226 or 232 entries. Ask Claude to record your decisions and amend the affected requirements.
2. Pick one **Must** requirement marked E2E, such as REQ-007: Esc puts a book back.
3. Ask Claude to write the test, naming the requirement in the title.
4. Ask Claude to prove the test can fail: temporarily remove or break the Esc handling in `src/js`, run `npm test`, and show you the failure. Then restore the code and show it passing.
5. Read the test yourself. Does it do what a user would do (open a book, press Esc) and check what a user would see (the book is back)?
6. Check `docs/requirements.md` shows the test and its status against the requirement.

## Key takeaways

- "Claude says it works" is a claim. A passing test is evidence, and a mutation check proves the test is worth having.
- Automated tests check what someone wrote down; a person with screenshots finds what nobody wrote down. Turn every manual finding into a test.
- Specification leads to requirements, then tests, then code. Each test names its REQ id, and the requirements list names its tests.
- Keep most tests at the cheap, fast, stable end of the pyramid. List Manual tests openly.
- Write the failing test first. Watch it fail. A test that cannot fail is worthless.
- Stub what only exists in the live runtime (`LIB.sample`), and serve dependencies locally with the network blocked.
- A failing test may reveal a gap in the specification, not a bug. Decide which, then fix the right thing.
- Use `test.fail()` for known issues awaiting a decision, so the suite stays honest.
- Tests are the safety net for refactoring and the gate before every commit and publish. In Module 9 CI runs them automatically.
