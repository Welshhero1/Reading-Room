# The space view

**Status:** built 31 Dec 2026, live since 1 Jan 2027. Still to be tried on a real phone. It replaces the Constellation, a single flat galaxy per room.

## The layout

| In space | In the rooms |
|---|---|
| Universe | All four rooms |
| Galaxy | One room; a fuller room is bigger |
| Spiral arm | One bookcase |
| Sun | A group in that bookcase; small groups share one |
| Planet | One item. A series is one planet |
| Moon | A book in the series, or an album's standout track |
| The Core (a black hole) | What is on the go now |
| Comet | A suggestion not yet kept |
| Space station | Podcasts, channels and sites |

A gold ring means it is yours. The green band holds what you want next. Dim and outermost means finished.

## What follows real astronomy, and what does not

- **Follows it:** arms trail behind the turn; near planets go round faster than far ones, by Kepler's third law, at the Core too; planets are lit by their own sun; the side of the black hole's disc turning towards you is brighter; comet tails point away from the middle.
- **Does not:** sizes and distances are not to scale, nothing falls into the Core, comets circle the Core rather than a sun, and speeds are chosen to be pleasant to watch.

The universe is drawn after the James Webb telescope's deep fields: thousands of small galaxies, a cluster bending the light behind it, and six-pointed stars. It is all drawn by the page; no photographs are used.

## How it is built

- `69-galaxy-rules.js`: which sun, which orbit, which place. No drawing, so it is unit-tested.
- `69b-galaxy-art.js`: the pictures. Each galaxy is painted once, then used as a picture, so it costs little to keep on screen.
- `70-constellation.js`: the levels, card, search, filters and the Curator.
- Only one room is loaded at a time, so going into another room's galaxy reloads the page as that room.

## To check on a real phone

- Is it smooth, and does the phone stay cool after a few minutes?
- Do pinch, drag and tap feel right?
- Does going into another room's galaxy arrive there?

## Later, to explore with the owner

Relating items by meaning (vector search) or by links (a graph) could decide which planets sit near each other.
