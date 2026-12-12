# Module 10: Research agents and data you can trust

## Goal

Learn how to use AI agents for research without letting guesses into your product. By the end you should be able to brief a research agent safely, judge whether its output can be trusted, and make data rules part of the test suite.

## Why it matters

An AI model is fluent. It will happily give you a streaming service, a release date or a web link that sounds right and is wrong. In a report, that is embarrassing. In an app, it ships to every user.

The danger is not that agents fail. It is that they fail confidently. A good process makes failure visible, so a person can decide what to do. As a director, this is the difference between "AI saved us a week" and "AI quietly filled our data with fiction".

## Concepts

### Provenance

**Provenance** means where a fact came from. Every fact in your data should record two things: its source, and the date it was checked.

Without that, you cannot tell a fact from a guess a month later. With it, you can re-check, challenge or retire the fact. In our project the data file carries a comment saying where and when availability was checked. Entries taken from news rather than the service itself are marked as such.

### Unconfirmed beats guessed

Tell every research agent the same rule. If you cannot confirm a fact, write "unconfirmed". Never guess.

An unconfirmed gap is honest and fixable. Someone can fill it in later. A confident wrong answer looks finished, so nobody looks at it again. An empty, honest result is a good result. A full, wrong one is a failure.

Two companion rules: record the source URL for anything you confirm, and never construct a link or ID you did not actually see. Links built from a pattern are the commonest way guesses sneak in.

### Verify matches, not just results

A lookup can return something that looks right. Checking that results exist is not enough. You must check that each result is the right thing.

The classic failure is a title match. Searching for a name may return a different item with the same name. A film called *Foundation* is not the series *Foundation*. So a match needs more than a name: the year, the type (film or series) and the exact service should all agree. When a field is missing, the safe choice is to reject the match, not to let it through.

### Structured sources beat snippets

A **search snippet** is the short excerpt a search engine shows under a link. It is a summary of a page, written by a machine, often out of date. A **structured primary source** is data published in a regular, machine-readable form, for example the data embedded in a title's page on a catalogue site. Fields have names. Values can be checked.

Prefer structured sources. Snippets are fine for leads. They are poor evidence.

### Agents or a script?

Both have a place.

| Job | Better tool | Why |
|---|---|---|
| Open-ended reading, summarising, drafting | Agents | The task needs judgement and language. |
| Finding where to look in the first place | Agents | They can explore and report. |
| The same lookup across many items | A script | It does the same thing every time. |
| Anything you will want to repeat next month | A script | You can re-run it and compare. |

A **deterministic** script gives the same output for the same input. You can read its rules, test them and re-run it. An agent is different each time. Use agents to explore, then, once the method is clear, capture it in a script.

### Data rules enforced by tests

If a rule matters, write it as a test. "Service names must be known" and "a title link must be on that service's own site" are checkable in milliseconds. This is Module 6 applied to data. The test, not anyone's memory, keeps the rule alive.

Prove each test can fail. One way is a **mutation check**: deliberately break the rule, for example by letting any website through, and confirm the test goes red. If it stays green, the test protects nothing.

### Agents fail safely when told how

Agents behave well when the brief says what to do on failure. "Never guess", "write unconfirmed" and "record the source" are instructions about failure, not about success. Without them, an agent that cannot find the answer will often invent one to be helpful.

### The human decides what to trust

Network limits, such as a blocked website, are decisions that belong to the owner. So is the call on which sources count. Agents can report and recommend. The person decides what is trusted and what is allowed through.

## What we did in this project

**The request (12 December 2026).** The owner asked for their streaming services in the app's Screening Room: Apple TV, Disney+, HBO Max (from Christmas), BBC iPlayer, ITVX, plus Netflix and Prime Video. Each title should have a link that opens it in the service's app. The catalogue had 83 titles. Availability had last been checked on 16 November, from screensearch.co.uk.

**Step 1: four background agents.** Claude split the research across four Sonnet agents (Module 4): two batches of titles, one on Harry Potter and service link formats, and one finding BBC and ITV titles. Each was told the same four rules. Never guess. If you cannot confirm, write "unconfirmed". Record the source URL. Never construct a link or ID you did not see.

**Step 2: the network said no.** The session's network blocked JustWatch, IMDb, the BBC and the streaming sites. Web search returned only snippets. The agents came back with almost nothing confirmed, and said so plainly.

That was the right outcome. An empty, honest result is fixable. A confident, wrong one ships.

**Step 3: one finding got through.** UK news confirmed that the HBO Harry Potter series premieres on HBO Max on 25 December 2026. Episodes 1 and 2 arrive at 8am, then weekly until 8 February 2027. We recorded it with its sources and marked it as from news, not from the service.

**Step 4: a pipeline instead of more agents.** The owner then allowed JustWatch, one host at a time. That was their decision to make. Claude did not send more agents. It wrote a small script, because this was one lookup repeated 83 times:

1. Search JustWatch UK.
2. Match on title and year.
3. Read the data embedded in the title's page.
4. Map the offers to the seven services.
5. Keep only subscription or free offers.
6. Keep a direct title link only if it is https, on that service's own site, and for one title.

**Step 5: checking the output caught three errors.** Claude read the results before anything reached the app.

- **All TV series failed to match.** JustWatch UK uses `/uk/tv-series/` in its addresses, not `/uk/tv-show/`. A one-word fix.
- **Wrong matches.** A fallback matched *Severance*, *For All Mankind*, *Foundation* and *Silicon Valley* to films with the same names. A missing year had been allowed to pass. The rule became: year required, within one.
- **Apple TV everywhere.** It appeared on almost every title, even unreleased films. JustWatch lists Apple TV channel add-ons, which are a way to subscribe, not proof the title is there. Apple TV now counts only when there is a link to the title itself.

One more catch: a Disney+ search link Claude had assumed returned "page not found". Disney+, HBO Max and ITVX now open their home page when no title link is known.

**Step 6: results.**

- 58 titles now show at least one of the seven services, counting the new Harry Potter and BBC/ITV entries. All but one have a direct "Watch on" link. The exception is the Harry Potter series, which has not started yet, so it opens HBO Max's home page.
- Stale entries were corrected: *Prisoners* moved from Netflix to ITVX, and *The Prestige* to HBO Max.
- All eight Harry Potter films were found on HBO Max, and free on ITVX.
- Four BBC and ITV titles were added: *Mr Bates vs The Post Office*, *The Capture*, *AI Confidential with Hannah Fry* and *Planet Earth III*. Each has its iPlayer or ITVX link and the IMDb rating as shown on JustWatch.

**Step 7: tests keep the rules.** `tests/watch.spec.js` enforces the data rules:

- Service names must be known.
- A title link must be on that service's own site. A mutation check, letting any site through, made this test fail, so we know it works.
- The Harry Potter and BBC/ITV entries must exist, with links.

The data file also carries a comment saying where and when availability was checked.

## Exercise

1. Open the Screening Room and pick three titles.
2. Look each one up on JustWatch UK yourself. Note the services and whether a direct link exists.
3. Compare with what the app shows.
4. If anything differs, ask Claude to record the correction with the source and the date checked.
5. Ask Claude to add or adjust a test so the same mistake cannot return. Ask it to show you the test failing first.
6. Ask Claude to open a pull request (Module 5) and read the diff before you approve it.

## Key takeaways

- Every fact should carry its source and the date it was checked.
- Unconfirmed beats guessed. An honest gap can be fixed; a confident error ships.
- Tell agents how to fail: never guess, write "unconfirmed", record the source, never construct a link.
- Verify matches, not just results. Require the year and the type, and reject a match when a field is missing.
- Prefer a structured primary source to search snippets.
- Use agents to explore and draft. Use a deterministic script for repeatable lookups across many items; you can re-run it next month.
- Write data rules as tests, and prove each one can fail with a mutation check.
- The human decides what to trust and what the agents may reach.
