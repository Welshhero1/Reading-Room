# The Reading Room: tech radar (first draft, 28 December 2026)

**Status: proposals.** The owner has not agreed any ring yet, and rows marked "title only" or "secondary" need a proper source check before we act on them.

Rings: **Adopt** = use now. **Trial** = try on one feature. **Assess** = watch. **Hold** = not now.

## How we keep it current

| How often | Source | What it tells us |
|---|---|---|
| Each feature | Live search by the AI consultant | What is available today |
| Monthly | This radar, plus release notes for the tools we use | What to try next, and what has been overtaken |
| Twice a year | [Thoughtworks Technology Radar](https://www.thoughtworks.com/radar) (latest seen: Volume 35, November 2026) | Which practices are lasting |

Thoughtworks is one consultancy's informed opinion, and two editions a year cannot track AI releases, so it guides judgement rather than daily choices. Its fourth ring is now "Caution" (avoid, or look for alternatives); ours stays "Hold" (not now).

## The radar

"Caps tool" in the Source column means the artifact capability description tool (runtime contract 0.2.114), read on 28 December 2026. It has no public URL. "(title only)" means the link appeared in search results but the page was not opened.

| Technology | Ring | What it would do for the Reading Room | Main catch | Reusable elsewhere? | Checked | Source |
|---|---|---|---|---|---|---|
| Claude web search in `sample` | Trial | Curator checks new books, films and games against current sources, with links | Slower, uses more of the viewer's limit; cannot be combined with page tools; not offered to every viewer | Yes: any artifact | 2026-12-28 | Caps tool |
| Page tools in `sample` | Trial | Librarian looks up the shelves or adds to My list itself, instead of being sent everything | Each round is another paid call; uncached; writes need confirm or undo | Yes | 2026-12-28 | Caps tool |
| Claude text to speech: multi-voice readings (app already uses single-voice `tts`) | Trial | Librarian and critic "in conversation", with the current line highlighted | No seeking; 2,000 characters per plain call; outside viewers get nothing | Yes | 2026-12-28 | Caps tool |
| Recommendation evals (small golden set, scored) | Adopt | Shows whether Librarian, critic and Curator suggestions are any good after a prompt or model change | Someone must write and keep the examples; tests stub Claude, so live runs are separate | Yes, strongly: work and Jarvis | 2026-12-28 | [Anthropic: evals for agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) (title only) |
| axe checks in Playwright (`@axe-core/playwright`) | Adopt | Catches contrast, missing labels and duplicate IDs in every pull request | Finds only some problems; cannot judge the 3D canvas well (our view) | Yes: any web app | 2026-12-28 | [Playwright: accessibility](https://playwright.dev/docs/accessibility-testing) |
| Lighthouse CI | Trial | A phone speed budget in GitHub Actions (built page is about 1.4 MB) | Scores for a WebGL page on a CI machine may be noisy (our view) | Yes | 2026-12-28 | [web.dev](https://web.dev/articles/lighthouse-ci.md) (title only) |
| Playwright Test Agents (planner, generator, healer) | Trial | Drafts test plans and tests for one room; repairs broken ones | Healer could weaken a test, so review its changes; regenerate after upgrades | Yes: work test suites | 2026-12-28 | [Playwright: agents](https://playwright.dev/docs/test-agents) |
| View Transitions (same page) | Trial | Smooth moves between rooms and places with little code | Baseline since October 2025, so older phones need the plain fallback; Firefox 144 lacked transition types at launch | Yes | 2026-12-28 | [web.dev](https://web.dev/blog/same-document-view-transitions-are-now-baseline-newly-available) |
| Claude Code subagents, skills and hooks (subagents already in the repo) | Adopt | Hooks enforce "edit `src/`, not `dist/`"; a skill holds the release steps | More agents and skills use more context or tokens | Yes, strongly | 2026-12-28 | [Claude Code: extend](https://code.claude.com/docs/en/features-overview) |
| Claude Code plugins | Trial | Package the team, skills and hooks once for this app and Jarvis | Another thing to version; the two role sets have already diverged by design | Yes: this is its point | 2026-12-28 | [Claude Code: extend](https://code.claude.com/docs/en/features-overview) |
| Claude Code agent teams | Assess | Builders that message each other on larger features | Experimental, off by default; no automatic worktree isolation; multiplies tokens | Yes | 2026-12-28 | [Claude Code: parallel agents](https://code.claude.com/docs/en/agents) |
| Three.js r187 (from r128) | Assess | Years of fixes; the route to WebGPU later | Minified builds removed in r186, so our single classic script and CDN tag must change; big regression risk | Partly: 3D work only | 2026-12-28 | [Utsubo summary](https://www.utsubo.com/blog/threejs-2026-what-changed) (secondary), [releases](https://github.com/mrdoob/three.js/releases) |
| WebGPU renderer and TSL | Assess | Headroom for richer effects; falls back to WebGL 2 | We have 13 custom `ShaderMaterial`s that may need rewriting (unconfirmed); no clear need yet | Partly | 2026-12-28 | [Utsubo](https://www.utsubo.com/blog/threejs-2026-what-changed), [web.dev: WebGPU](https://web.dev/blog/webgpu-supported-major-browsers) |
| Artifact `mcp` capability | Assess | The page calls the viewer's connectors directly, perhaps replacing some Drive hand-offs to Jarvis | Consent prompts; outside viewers get nothing; a local server works only in the Claude app | Yes: Jarvis | 2026-12-28 | Caps tool |
| MCP Apps | Assess | Jarvis could show a Reading Room card inside a Claude chat | Supported in Claude web and desktop when announced; no word on voice | Yes: work tools too | 2026-12-28 | [MCP blog, January 2026](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/) |
| Outside voice or avatar services | Hold | A more lifelike librarian than the hologram | The artifact's network is blocked to outside addresses; cost and weight on a phone | Little | 2026-12-28 | Caps tool (`sample` notes) |

Browser support for WebGPU, as of web.dev's page of 25 November 2025 ([source](https://web.dev/blog/webgpu-supported-major-browsers)): Chrome and Edge on Windows, macOS and ChromeOS; Chrome on Android 12+ with some GPUs; Safari 26 including iOS 26; Firefox on Windows and Apple silicon Macs. Linux, Firefox on Android and Intel Macs in Firefox were still to come.

Already in use and worth keeping: `sample`, `dictation`, `tts`, the account database, and reduced-motion handling.

## Three to try first

### 1. Recommendation evals
- **Experiment:** 20 fixed Librarian questions, with a few rules each (the item exists, it is not already read, it fits the ask, British spelling). Run them by hand against the live model and score in a table.
- **Judge:** pass rate per rule, recorded with date and model. Worth keeping if it finds at least one real fault, or lets a prompt change be compared in under 15 minutes.

### 2. Web search in the Curator
- **Experiment:** add `webSearch: true` to one Curator find (books), behind the existing button, with source links shown and today's behaviour as the fallback. Needs the capability declared, which asks viewers to consent again.
- **Judge:** 10 finds with and without. Count invented or wrong items, and time to answer. Keep it if errors fall clearly and the wait is acceptable on a phone.
- **Note:** search terms can reach outside providers, so send no private data.

### 3. axe checks in Playwright
- **Experiment:** one test that scans the first screen and one open drawer. It is a new development dependency.
- **Judge:** real problems found against false alarms, and seconds added to CI. Keep it if it finds something worth fixing without noise.

## Could not confirm

- Whether `WebGPURenderer` accepts our `ShaderMaterial`s: the Three.js manual could not be opened.
- What changes from r128 in colour and lighting (the code uses `sRGBEncoding`), and in which release the old non-module `three.min.js` went.
- Whether the artifact page can load current Three.js as an ES module from a CDN.
- r187 (30 October 2026) comes from a secondary source; the stored GitHub releases page showed r186 as latest. The two also give different r186 dates (8 and 24 September).
- The exact `init-agents` option for Claude Code: the page summary showed `--loop=vscode`, which looks wrong. Check before running.
- Whether MCP Apps cards show on Claude mobile or in voice today (the source is from January 2026).
- Current WebGPU support: the source is 13 months old.
- View transitions version numbers for Chrome and Safari, and cross-document support (not needed for a one-page app).
- Lighthouse CI and the evals article: titles only.
- Avatar options and audio libraries were not researched.
