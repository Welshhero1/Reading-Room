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

### Test doubles

A test double is a stand-in for something the test cannot or should not use for real. Two matter here.

- **Stubbing the artifact runtime.** AI features call `LIB.sample`, which only exists inside the artifact. In tests we replace it with a stub that returns a fixed answer. The AI feature can then be tested deterministically: same input, same output, every time, no cost and no network. What the stub cannot tell you is whether the real model behaves well. That stays Manual.
- **Serving dependencies locally and blocking the network.** The page needs Three.js. Tests serve it from `node_modules` and abort every other request. The result is fast, repeatable and independent of the internet.

### Tests as safety net and gate

Two roles follow from everything above.

- **Safety net for refactoring.** Cleanup changes structure without changing behaviour. Tests are how you know that is true.
- **Gate before every commit and publish.** In this project, `npm test` runs before each commit. In Module 9 we make it automatic: CI runs the suite on every push, and a failure blocks the change.

## What we did in this project

**The framework.** We use Playwright Test (`@playwright/test` 1.63). `npm test` first runs `./build.sh`, so the tests always check a fresh build, then runs the suite. Tests live in `tests/`:

- `build.spec.js`: `dist/index.html` must be byte-identical to `original/index.html`, compared by sha256.
- `smoke.spec.js`: the app starts with no JavaScript errors, the 3D room is drawn, the dock is visible, and a screenshot is saved.
- `data.spec.js`: unit tests. It loads `src/js/00-books-data.js` in a Node `vm` sandbox and checks the `BOOKS` data directly, with no browser. REQ-012 ids are unique. REQ-013 each book has a title and author. REQ-014 the bookcase is `ai`/`sf`/`sci`/`lead`. REQ-015 links have a kind and an https url. REQ-016 `lvl` and `len` use the agreed vocabulary. REQ-017 every id in `like[]` exists. REQ-018 dates, status and rank are valid. REQ-019 no stale "coming" entries.

**The offline helper.** `tests/helpers.js` serves the built page at a pretend address using `page.route`. The page comes from `dist/`, Three.js r128 from `node_modules`, and everything else is aborted, so there is no internet.

**The requirements list.** We handed the specification document to a helper agent running a cheaper model. It produced `docs/requirements.md`: 70 requirements. Of these, 58 are implemented, 5 partly, 3 changed and 4 not found. By test level: E2E 37, Unit 26, Manual 5, Visual 2. It also raised 10 questions for the owner, for example that the specification says the collection has 226 entries but the code has 232. Using a cheaper model for this reading-and-listing job is a sensible way to spend effort. The owner then reviews the result.

**Two real lessons from the first run.**

1. **REQ-018 failed on 17 learning-path entries with status `start`.** The code was right; the requirement was incomplete. We amended the requirement and the test together. Tests find gaps in the specification, not only bugs in the code.
2. **REQ-019 fails** because two "coming" entries, `f_rising` and `f_bigmath`, are past their dates. The app hides this by flipping them to "out" at load time. Whether the data should be corrected is the owner's decision, so we marked the test with `test.fail()`. The suite stays green, the issue stays visible, and Playwright will flag it the moment the problem is fixed, prompting us to remove the marker.

**Result.** 11 tests, all passing, in about 13 seconds. That is fast enough to run before every commit without anyone grumbling.

## Exercise

Do this on the real project, with Claude running the commands.

1. Open `docs/requirements.md` and find the list of questions for the owner. Answer two of them in your own words, for example whether the collection should have 226 or 232 entries. Ask Claude to record your decisions and amend the affected requirements.
2. Pick one **Must** requirement marked E2E, such as REQ-007: Esc puts a book back.
3. Ask Claude to write the test, naming the requirement in the title.
4. Ask Claude to prove the test can fail: temporarily remove or break the Esc handling in `src/js`, run `npm test`, and show you the failure. Then restore the code and show it passing.
5. Read the test yourself. Does it do what a user would do (open a book, press Esc) and check what a user would see (the book is back)?
6. Check `docs/requirements.md` shows the test and its status against the requirement.

## Key takeaways

- "Claude says it works" is a claim. A passing test is evidence.
- Specification leads to requirements, then tests, then code. Each test names its REQ id, and the requirements list names its tests.
- Keep most tests at the cheap, fast, stable end of the pyramid. List Manual tests openly.
- Write the failing test first. Watch it fail. A test that cannot fail is worthless.
- Stub what only exists in the live runtime (`LIB.sample`), and serve dependencies locally with the network blocked.
- A failing test may reveal a gap in the specification, not a bug. Decide which, then fix the right thing.
- Use `test.fail()` for known issues awaiting a decision, so the suite stays honest.
- Tests are the safety net for refactoring and the gate before every commit and publish. In Module 9 CI runs them automatically.
