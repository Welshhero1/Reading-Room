# The space view

**Status:** built 31 Dec 2026, live since 1 Jan 2027. Tried on the owner's phone the same day: smooth, and the touch controls feel right. Opening in the view used last went live the same day. It replaces the Constellation, a single flat galaxy per room.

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

## What colour a sun is

A star's colour comes from its temperature. Cool stars look orange, the Sun is white, and only the hottest look blue-white. On the main sequence, where stars spend most of their lives, a bigger star is also hotter. So a small group is a small orange sun and a full group a bigger white one (REQ-262). The colours are calculated from Planck's law, and the test works them out again.

Two liberties are taken: sizes differ less than in reality, and the coloured glow round a sun stands for gas in that bookcase's arm. It is there to tell bookcases apart.

## Small additions, 1 January 2027

Live since that day, from the owner's first long try on an iPad:

- **Today beside the room** in the library, folded until it is wanted (REQ-279, REQ-280).
- **The moons' names:** open a planet, tap a moon (REQ-281).

Still to do: at the universe level the Curator answers only for the room last visited, though all four are in view.

## Building the galaxies

The permanent stars have been live since 1 January 2027 (REQ-269 to REQ-272, `05g-stars.js`, `31c-stars.js`). The supernova has been live since the same day (REQ-273 to REQ-278, `05h-novas.js`, `31d-novas.js`, `69c-nova-art.js`). The owner wants finishing things to build the galaxies, as an incentive to read, watch, listen and play.

**Decided by the owner (1 January 2027):** a sun goes supernova when its whole group has been finished, and that refreshes the group.

**Approved by the owner from a mock-up the same day:**

- Every finished title adds a small permanent star to its room's galaxy, including those finished already. An album counts once it has been heard through.
- A title the owner chose to remove counts towards the whole group, as long as at least three were finished. Clearing shelves alone never sets off a supernova.
- The sun swells and reddens as the group nears its end. The owner taps to set it off. It leaves a glowing cloud, where new suggestions for the group can appear.
- Titles added after the group's count begins belong to the next star, so that new arrivals do not move the finish line.
- Finished titles stay on the shelves. Nothing is added or removed without the owner's yes.
- No points, streaks, targets or reminders. "Not for me" costs nothing.

**How a star is kept:** marking a finished title as on the go again deletes its finished date, so each star has its own record in the account. It carries the time of the finish itself, so every device works out the same one. The stars sit in the gaps beside the arms, because on the arms they could not be told from the groups' suns. Older, longer-lived stars do fill those gaps in a real galaxy.

**How a supernova is kept:** one record for each group, never for each sun, because small groups share a sun. It holds the titles the star counts, fixed at the first finish, and those that earlier stars counted.

**True to the sky, and not:** a massive star does swell and redden when its fuel runs low, falls in on itself, bursts, and leaves a cloud and a tiny hot star. A star as small as ours would not explode. The colours of the cloud are those of the Crab Nebula's threads.

**Later:** suggestions are still found for a room, not for one group. The Curator could look specially for a group whose star has gone off.

## Space or Library

The app opens in whichever view this device used last. Only the switch changes that (REQ-255 to REQ-260, `64-last-view.js`). On the day's first open, Today is in that view.

**Today (live since 1 January 2027):** a panel over the universe has taken over the Atrium's daily opening: the greeting, On the go, Lately finished, New for you and the rooms (REQ-263 to REQ-268, `71b-today.js`). In the library the same panel opens over the room. Only one of the two opens by itself. The Atrium stays in the menus until about 15 January 2027, then only as the fallback for when 3D does not work. The mock-up showed the weather; the built panel does not, because the room's weather is made up for the mood.

**Later, only if opening feels slow:** start the space view without loading the library behind it.

## To check on a real phone

- Does opening in space take about as long as opening in the library did?
- After leaving the app for a while and coming back, is the space view still there?
- Does the phone stay cool after a few minutes?

## Later, to explore with the owner

Relating items by meaning (vector search) or by links (a graph) could decide which planets sit near each other.
