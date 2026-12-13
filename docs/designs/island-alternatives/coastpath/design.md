# The Island, alternative: The Coast Path

**Concept.** A side-on walk along a Welsh coast path that loops right round the island, drawn like a picture book in sliding layers (sky, hills, hedgerow, cliff, sea). Walk left or right with one thumb; this week's 40 lights sit in hedges, rock pools, on gates and benches, and nothing changes until you tap Keep.

## Key screens
**1. Arrival.** You start where you last stood (first time: the Rotunda steps, Library Ruin). Sea below, path across the middle, fields and landmark behind; the Rotunda is always on the skyline, as the path circles it. HUD: top left **The Island · Coast path** / "Library Ruin" / "Found 12 of 40 this week"; top right **Leave**. Bottom: two 68 px walk pads (◀ ▶), with **Map**, **Journal** and "Next light · 40 paces ▸" between. First time only: "Welcome to the coast path · Hold ◀ or ▶ to walk. The path goes all the way round, so you can't get lost. · Lights sit in hedges, rock pools, on gates and benches. Walk up to one, or tap it, to see what's there. · Nothing is added to your shelves unless you keep it. · **Got it**".

**2. A light.** The walker eases to a stop beside it; a tag names the spot ("A light in the hedge · by the stile"). Tap it, or ↑/Enter: a parchment postcard rises with "Music Glade · a light", cover, title, maker, year, a hook and **Why it's here** in italics. Buttons: **Want to hear** (read/watch/play; gold), **Not for me**, **Leave it**; small print "Leave it and it stays in this hedge until Sunday." A kept light becomes a small gold lantern there for the week.

**3. The Curator's find.** One per stretch every week, at the landmark: a parcel tied with string on a bench under a brass lantern. Brass-edged, stamped card; ribbon **✦ The Curator's find**; chip **New to your shelves**, or **From your shelves** when the Curator isn't sure of a real new title. "Left here for you"; "Want to read · add to the Library"; "Doesn't look right? Tell the Curator".

**4. Journal (path notes).** "7 to 13 December · found 14 of 40 · kept 5 · New lights arrive on Monday; anything seen but not decided on clears then." A strip of the loop with a dot per light and "you". Stretches in walking order; rows read **Want to read** (gold), **Seen** or **Not for me** and say where the light was. "26 lights and 2 finds still along the path · **Walk to the next**"; **Earlier weeks**. Unfound titles are never named.

**5. Map.** Top-down island, the path as a ring coloured by stretch, the Rotunda centre, dots for lights, ✦ for finds, and you; "The tide's out." A list of stretches ("Music Glade · 4 of 10 found · find still there · **Walk there**") slides you along the path (reduced motion: cross-fade).

**6. Night, rain, tide.** From the app's clock and weather: at night lights, pier lamps and the picture house glow; in rain the walker opens an umbrella. The tide follows the clock; each light has a low- and high-tide spot (rock pool, then slipway), so **the tide moves lights but never hides one**. No tide times.

**Desktop.** Same scene, three times wider; the card is a right-hand panel. Keys: ← → walk, Shift stride, ↑/Enter look closer, N next light, K keep, M map, J journal, Esc leave.

## Interactions and access
Hold a pad or drag sideways; long press strides. One axis, so tab order is walking order. 44 px+ targets, visible focus, cards announced. Reduced motion: no parallax drift, still waves and rain, walking in quarter-screen steps.

## Build notes
Loop about 24 phone-widths (six per stretch, gates and fingerposts between), about 80 s round at a walk. Six parallax layers (0, 0.08, 0.4, 1, 1.25, 1.6); about 60 reusable flat shapes per stretch, tinted by four time presets plus rain. Canvas 2D, only the visible strip drawn, no redraw while still, no WebGL.

## How it fits
Dark brass HUD as in the rooms, parchment and serif cards; ember, teal, violet, green; gold only for kept. Keep uses existing journey states; Leave returns you to your room.

## Left out on purpose
Timers, scores, streaks, "you missed" messages, tide times, jumping, other walkers, covers in the scene, and naming unfound titles.

## Compared with the walking island
- **Better:** one thumb, can't get lost; readable at a glance; walking order doubles as keyboard and screen-reader order; warmer and more "Rotunda" (parchment, ink, brass); the tide gives a gentle reason to return; a full loop feels like finishing a book.
- **Worse:** less sense of a place to roam; no cutting across, no grand first view of the whole island; the same line every week may feel samey without seasonal changes.
- **Build cost for a phone:** much lower risk: 2D layers, no WebGL, no triangle budget, no heat or battery worry, zero redraws when idle. The cost moves to illustration (about 60 shapes for each of four stretches). Same slices (land, then lights and journal, then finds), but the land slice is drawing, not engine work.

## Questions for Chris
1. Should the walker be a figure (as shown), or should the page just scroll with no character?
2. Should the scenery change with the seasons (gorse in spring, bracken in autumn) so the loop doesn't go stale?
3. Do you want the tide at all, or should the shore stay as it is?
