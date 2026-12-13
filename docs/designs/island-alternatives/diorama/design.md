# The Island, as a diorama: design (alternative direction)

**Concept.** The island is a small hand-painted model in a brass tray on the Rotunda's table, seen from above at an angle. You turn it and pinch it like a board game. Tap a light, a tiny lantern-bearer walks there and the card opens. The whole week is visible at once: a beautiful map you play on.

## Key screens (phone first)
**1. Arrival.** The whole model fills the middle of the screen, tilted 50°, with a soft tilt-shift blur at the top and bottom edges. It shows the Rotunda in the centre, the four landmarks, 40 lights glowing in their room colours and the lantern-bearer standing by the Rotunda door. Region tags float over each landmark, for example "Library Ruin 3 of 10". Top left: **The Island · 7 to 13 Dec** / "Sunday, teatime" / "Found 12 of 40 this week" (0 on a first visit). Top right: **Leave**. Bottom: a tray bar with **↺**, **Journal · 12 of 40** (with a four-colour ring) and **↻**.
The first visit only adds: "Welcome to the Island · This is your whole week on one small island. Tap a light and your lantern-bearer walks to it. · Twist with two fingers to turn it. Pinch to look closer. · Ten lights in each place, new every Monday. Nothing is added to your shelves unless you choose to keep it. · **Got it**".

**2. Tap a light.** The camera eases in to that region. The figure walks the paths, leaving a dotted trail, for about 2 seconds. A chip reads "Walking to a light · tap anywhere to stop". **Whole island** appears under Leave. If you tap open ground, the figure just walks there.

**3. The card.** The figure lifts its lantern beside the light, and a bottom sheet rises while the model stays visible above it. The sheet shows the cover, "Music Glade · a light", **Divenire**, "Ludovico Einaudi · 2006 · album", a one-line hook and **Why it's here** (the Curator's reason, in italics). The buttons are **Want to hear** (in the room colour), **Not for me** and **Leave it**, with "Leave it and it stays lit here until Sunday." underneath. Keep turns the light gold and shows "Added to Want to hear in the Music Room · Undo". Not for me turns it into a grey pebble. Leave it gives a hollow ring.

**4. The Curator's find.** Each landmark has a tall brass lantern with a white beam you can see from anywhere on the model. The beam dims once you've seen the find. The card has a brass edge, the ribbon **✦ The Curator's find** and the chip **New to your shelves**. The reason is headed "Left here for you". The small print says "Not quite right? Tell the Curator". If the Curator isn't sure of a real new title, the find comes from your own unstarted things, with the chip **From your shelves** and the line "I wasn't sure of a new game this week, so here's one you own and haven't started." There is always a find.

**5. Turning and zooming.** Twist with two fingers to turn the model, and it settles to the nearest eighth turn. Pinch, or double-tap, to move between three steps: whole island, region and close. **↺ ↻** and a compass button (tap it to put north back at the top) do the same without gestures. A chip names the direction: "Facing north-east".

**6. Journal.** The journal slides up like the key on a map, with the model shrunk above it. It reads "This week, 7 to 13 December · found 14 of 40 · kept 6 · ✦ 2 of 4 finds". Under that: "New lights arrive on Monday morning. Lights you've seen but not decided on go out then." Each region has ten dots (gold for kept, a ring for seen) and its rows: **Want to read** (gold), **Seen** or **Not for me**. Tapping a row walks the figure there and reopens the card. Then "26 lights and 2 finds still out there · **Show me**", which makes the unfound lights brighten once; their titles are never named. Last comes **Earlier weeks**.

**7. Night and rain.** These come from the app's clock and weather. The lamp over the table turns moon-blue. The lights, the Rotunda's windows, the pier screen and the figure's lantern become the brightest things. Rain falls from two small cotton clouds hovering over the model, and the painted sea gets ripples. With reduced motion, the streaks are still.

**Desktop.** The model sits left of centre and the card is a right-hand panel. Along the top: **Journal (J)**, **Whole island**, the compass and **Leave (Esc)**. A key chip at the bottom left fades after a few visits.

## Interactions and access
Tap uses forgiving picking: the nearest light within 28 px. Every target is 44 px or larger. Keyboard: Tab and Shift+Tab step through the lights in a ring order, Enter walks there, Q and E turn, + and − zoom, J opens the journal, Esc closes or leaves. Each light has an accessible name ("Music Glade, a light, not found yet"). With reduced motion, the camera cuts with a fade and the figure appears beside the light. Rendering stops when nothing moves.

## How it fits
It uses the same dark panels, brass and serif as the room HUD and galaxy card. It opens over the room like the galaxy view, and Leave returns to that room. Keep writes to the existing journey states. Gold appears only on kept things; the Curator uses brass and white light.

## Left out on purpose
Free walking and joysticks, first-person view, streaks, timers, "you missed" messages, minimaps (the model *is* the map), other characters, and naming unfound titles.

## Compared with the walking island
- **Better:** the whole week is readable in one glance, and progress is visible on the model itself. It works one-handed with no controls to learn, which makes it much better on a phone. Getting to a light takes one tap instead of a walk. Weather reads as charming rather than as an obstacle. Screenshots look like a picture worth keeping.
- **Worse:** less sense of being *there*, and less sense of discovery, because you can see every light from the start; discovery comes from the cards, not from finding the lights. The landmarks are small, so the place feels less atmospheric. Twist-to-turn is less familiar to some people than dragging.
- **Build cost on a phone:** lower. It needs one fixed-angle camera, no collision and no first-person controls. The scene is under 25k triangles with instanced lights. Path walking uses a small node graph, and the scene renders only on change, so it runs cooler and uses less battery. The main costs are the gesture handling (twist, pinch and tap working together without conflict) and the tilt-shift pass, which is off on low-power phones.

## Questions for Chris
1. Should lights carry a hint before you tap them, such as a tiny symbol for book, album or film? Or should they stay pure colour, so every card is a surprise?
2. Is twist-to-turn wanted at all, or would four fixed views (one per landmark) be calmer?
3. Should **Show me** in the journal brighten only the unfound lights, or also walk the figure to the nearest one?
