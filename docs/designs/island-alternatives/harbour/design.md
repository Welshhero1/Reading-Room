# The Harbour: design (alternative to the walking Island)

**Concept.** You sail a small boat out of the Rotunda's harbour to four little islands, one for each room. This week's 40 lights bob on buoys, hang on jetty lanterns and wash up on beaches. Tap one and the boat sails you alongside.

## Key screens
**1. Arrival (casting off).** The camera sits above and behind the boat, about 55° down, looking north. From the harbour mouth you see all four islands:
- **The Library Rock** (books, ember): a striped lighthouse and a roofless stone library.
- **Song Holm** (music, teal): a bandstand, birches and standing stones.
- **Picture Pier** (film and series, violet): a long pier with a little cinema at the end.
- **Arcade Isle** (games, green): a helter-skelter and an arcade hut.

The HUD shows top left **The Harbour** / "Leaving the Rotunda" / "Found 12 of 40 this week" and top right **Leave**. On a phone, **Chart** and **Journal** sit at the bottom with a chip between them: "Nearest light · Song Holm · north-east". Tapping the chip sails you there. Desktop puts Chart (C), Journal (J) and Leave (Esc) along the top.

The first time only, a panel appears: "Welcome to the Harbour · Click the water and the boat sails there. Or steer with ← → and sail on with ↑ · Click a light, or press Tab then Enter, to sail alongside and see what's there · The boat can't tip over or run aground. It simply stops. · Ten lights round each island, new every Monday. Nothing is added to your shelves unless you choose to keep it · **Cast off**".

**2. Alongside a light.** The boat eases to a stop and a card rises (a bottom sheet on a phone, a right-hand panel on desktop). It shows the cover, "Song Holm · a buoy", the title, maker and year, a one-line hook, and **Why it's here** in italics. The buttons are **Want to hear** (or read, watch or play), **Not for me** and **Leave it**. The small print says "Leave it and the buoy stays lit until Sunday." After Keep: "Added Prisoners to Want to watch in the Screen Room · Undo". A kept lamp turns gold. Not for me puts the light out.

**3. The Curator's find.** A gold lamp sits at each landmark: the lighthouse lantern, the bandstand, the pier cinema and the top of the helter-skelter. You can see all four from the harbour. Moor at the landmark's jetty and the card opens with a gold edge, **✦ The Curator's find** and **New to your shelves**. The reason is headed "Left at the lighthouse for you". The buttons are **Want to read · add to the Library**, Not for me and Leave it, with "Doesn't look right? Tell the Curator" below. If the Curator isn't sure of a real new title, the find is one of your own, labelled **From your shelves**. There is always a find.

**4. Journal ("This week's log").** It opens with "7 to 13 December · found 14 of 40 · kept 5 · New lights arrive on Monday" and a bar for each island. Each island folds open to its rows, tagged with the kind of light and marked **Want to read** (gold), **Seen** or **Not for me**. Tap a row to reopen its card. Below that:
- "26 lights and 2 finds still out there", with **Show on chart**
- "Seen but not decided? Tap to reopen until Sunday; they clear on Monday."
- **Earlier weeks**

Unfound titles are never named.

**5. The chart.** A paper sea chart with north up, showing islands, depth lines, sea lanes, the Rotunda and your boat. The marks are: dot = not found, ring = seen or passed, gold = kept, ✦ = find. Tap a mark and a note opens ("Song Holm · A buoy · not found yet · a short sail north-east") with **Sail there**. There's also **Nearest light** and **Show as a list** (the same lights as rows, for screen readers). On the keyboard, Tab moves between lights and Enter sails there.

**6. Night and rain.** These follow the app's clock and weather. At night the sea darkens and the lights, the lighthouse beam, the pier cinema, the boat's stern lantern and the Rotunda's windows carry the scene. Rain adds fine streaks and rings on the water. With reduced motion it becomes a still mist.

## Interactions and access
- **Phone:** tap the water to sail there, tap a light to sail alongside, drag to look (the view drifts back when you let go), pinch to zoom out.
- **Desktop:** click to sail, ← → to steer, ↑ to sail on, ↓ to ease off, N for the nearest light, Esc to close or leave.
- **The boat:** top speed 5 m/s, wide gentle turns. It slides along shores and stops, with no wind or capsizing.
- **Reduced motion:** no swell or camera drift. "Sail there" fades straight to alongside.
- **Access:** targets 44px+, visible focus, cards announced.

## How it fits
It uses the Rotunda's dark panels, brass, serif headings and room colours, with gold only for what's yours. It opens over the room like the galaxy view, and Leave returns you there. Keep writes the existing journey states.

## Left out on purpose
- wind, tides and fuel
- fishing or any other mini-game
- other boats and people
- a minimap in the HUD
- streaks, timers and "you missed" messages
- naming unfound titles

## Compared with the walking island
- **Better:**
  - Phone controls are one gesture (tap where to go) instead of a joystick plus drag-to-look.
  - You see the whole week at a glance and choose where to go.
  - Each room gets its own island with its own character.
  - It's calmer, with nothing to bump into and no motion sickness.
- **Worse:**
  - There's less sense of being somewhere. Landmarks are seen from above and smaller.
  - Finding things is easier, so there are fewer surprises.
  - Crossing between islands takes 15 to 25 seconds, though the chart's Sail there shortens it.
- **Build cost for a phone:** lower. A fixed tilted camera, a small scene (under 25k triangles), no terrain or walking collision, and tap-to-sail along a few sea lanes. My estimate is about 60–70% of the walking island's effort. If 3D on a phone is a worry, it could also ship as layered 2.5D sprites and read the same.

## Questions for Chris
1. Does sailing feel right for "calm discovery", or do you want to stand among the things you find?
2. Should the chart be able to sail you anywhere instantly (with a fade), or should you always sail the water?
3. Optional gentle sound (waves, a buoy bell near unfound lights), off by default?
