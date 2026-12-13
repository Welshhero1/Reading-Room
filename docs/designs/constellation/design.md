# The Constellation: a calm voyage through your whole sky

**Concept.** One sky for the whole Rotunda: four galaxies (Books, Music, Screen, Games) around a home port that holds what you have on the go. You pilot a small lantern-lit skiff through it to chart themes, discover stars you haven't started, light constellations (Threads) and follow each Exhibition as a voyage.

**How it differs from the Island.** The Island is this week's fresh finds, close to home, on foot. The sky is your whole catalogue, charted over months, and the links between things. Neither shows the other's unfinished business.

## Recommendations
- **(a) One sky with four galaxies.** They sit on the Island's compass, built from today's room systems (64 in all). A medium chip turns the skiff towards that galaxy and dims the others, which stay in place. Option B (separate skies with a jump map) is lighter but can't draw a Thread as one shape. Not recommended.
- **(b) A thread is a constellation.** Your threads are named gold figures. A Curator's proposal is a faint dotted figure. Visit its four stars and it lights up, then choose **Keep this thread** or **Not for me** (it fades).
- **(c) An Exhibition is a voyage.** It is a dashed, numbered route. Autopilot flies from stop to stop, and the wall text is the card (voice comes later). The 2D Exhibition viewer stays its home and gains **Take the voyage**.
- **(d) The Island feeds the sky.** A light you Keep rises as a slow comet from the horizon to its home system and wears a green ring for a week. This week's other lights never appear in the sky.
- **(e) Home port = the Atrium's On the go**: the same items in the same order, orbiting a warm glow that replaces the black hole. **⌂ Home** flies you back.
- **(f) Ways in:** the room's button (facing that room's galaxy), the Atrium door **The Constellation**, **See it in the sky** on a thread, **Take the voyage** on an exhibition, and **See where your finds landed** in the Island journal. **✕ Dock**, Esc and the phone's back button return you to where you came from. Items from other rooms open through that room's door.
- **(g) Phone:** about 540 stars, drawn in one batch as simple glows, with the lines drawn the same way. Pixel ratio capped at 1.5, and the sky redraws only while something moves. At most about 12 labels at once: galaxy names from afar, system names nearby, titles only for your target. The flat **Chart** also serves as a plain list for keyboard and screen-reader users. With reduced motion, autopilot fades instead of flying.
- **(h) Keep:** the star systems, gold for owned, new-arrival flares, the card, search, and the Curator's paths and tours (they now power proposals and voyages). **Cut:** the eight chips and two dropdowns (now five medium chips plus **More filters**), always-on related lines (now shown for the selected star only), the black hole, the footer of instructions, and saved paths (they become threads).

## Screens (all in the mockup)
Cockpit on desktop and phone · charting a system · discovering a star (card) · a constellation lighting up · exhibition stop 3 of 8 · a star arriving from the Island · the chart and ship's log · the Music filter · Option B jump map.

## Interactions
Drag to steer, hold to glide (W or Space on desktop), tap a star to fly there on autopilot, and tap the sky to take the helm back. Desktop keys: M chart, H home, / search. Glide through a system's heart to **chart** it: a ring sweeps across, and its stars take their colours and titles. A star you've looked at is logged as **seen**. Nothing else changes until you tap a button. Every target is at least 44px.

## Copy
All on-screen copy is in the mockup, e.g. "Ahead · uncharted", "Logged as seen. Nothing else changes until you choose.", "✦ Constellation lit · proposed by the Curator", "✦ Arrived from the Island", "Ship's log".

## Fit with the Rotunda
It uses the same night, brass and gold palette and serif titles. Rooms are ember, teal, violet and green, so gold always means "yours". It opens through the places registry (the room pauses). Progress is one small `state` document beside the Island's journal.

## Left out
- Combat, fuel, timers, scores and badges.
- This week's Island lights.
- Any title not in your catalogue.
- Free 3D roll: you glide over a tilted disc and can't get lost.

## Questions for Chris
1. Should items you passed on show as very faint stars, or be hidden?
2. Coming from a room, should you face that room's galaxy (suggested) or start at home port?
3. Is charting worth keeping, or should the whole sky be named from the start?
