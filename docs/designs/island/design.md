# The Island: design

**Concept.** A small, low-poly Welsh island at teatime, with the Rotunda in the middle. Walk out, find this week's 40 lights and the Curator's four finds, and keep only what you want; nothing changes until you tap Keep.

## Key screens
**1. Arrival.** From the knoll south of the Rotunda, facing north, you see the Library Ruin (north-west), Music Glade (north-east), Cinema Pier (south-west) and Games Arcade (south-east), with lights glowing in region colours. HUD: top left **The Island** / "By the Rotunda" / "Found 12 of 40 this week"; top right **Leave**; on a phone, joystick bottom left, **Map** and **Journal** bottom right; a chip "Nearest light · Music Glade · 18 m ahead, right". Desktop puts Map (M), Journal (J), Leave (Esc) along the top.

The first time only, a hint and landmark tags appear: "Welcome to the Island · Drag the circle to walk · Drag anywhere else to look around · Walk up to a light to see what's there · Nothing is added to your shelves unless you choose to keep it · **Got it**".

**2. A light.** It brightens within 6 m. Within 3 m, or when you tap it, walking stops and a card rises: a bottom sheet on a phone, a right-hand panel on desktop. It shows the cover, region ("Music Glade · a light"), title, maker and year, a one-line hook, and **Why it's here** (the Curator's reason, in italics). The buttons are **Want to hear** (or read, watch or play), **Not for me** and **Leave it**. The small print says "Leave it and it glows here until Sunday." After Keep: "Added to Want to hear in the Music Room · Undo".

**3. The Curator's find.** A brass lantern on a post at each landmark: gold light, ring of sparks, tall gold beam. Its card has a gold edge, the ribbon **✦ The Curator's find** and the chip **New to your shelves**. The reason is headed "Left here for you", and the main button reads "Want to read · add to the Library". The small print says "Doesn't look right? Tell the Curator", which hides the find and logs the error.

**4. Journal.** At the top: "This week, 7 to 13 December · found 14 of 40 · kept 5 · New lights arrive on Monday", with a bar for each region. Below that:
- Each region opens to its rows, marked **Want to read** (gold), **Seen** or **Not for me**. Tapping a row reopens its card, and Seen items can be kept until Sunday.
- "26 lights, 3 finds still out there", with **Show on map**. Unfound titles are never named.
- **Earlier weeks**, e.g. "30 Nov to 6 Dec · found 31 of 40 · kept 6".

**5. Map.** Top-down, north up: tinted regions, paths, landmarks, lights (glowing = not found, ring = seen or passed, gold = kept, star = find) and you. Tapping a light opens a panel ("Cinema Pier · A light, not found yet · about 34 m") with **Take me there**. Also: **Take me to the nearest light**. On the keyboard, Tab moves between lights and Enter goes there; **Show as a list** gives the same for screen readers. It glides along the paths (reduced motion: a fade), then the card rises.

**6. Night and rain.** From the app's own clock and weather. At night the lights, the Rotunda windows, the arcade sign and the pier screen are the brightest things. Rain is fine streaks over darker ground; with reduced motion it becomes still mist.

## Interactions and access
WASD/arrows to walk, Shift to stride, drag to look, N for the nearest light, Esc to close or leave. Phone: joystick walks, drag elsewhere looks. Targets 44 px+, visible focus, cards announced.

## Build notes
First person, eye height 1.6 m, walk 4 m/s (stride 7). Island about 110 m across; lights are orbs with a sprite glow and a faint beam; vertex colours, no shadows, under 60k triangles. Full spec, palette and landmark shapes are in the mockup.

## How it fits
It uses the same dark panels, brass and serif as the room HUD and galaxy card, and the region colours from the rules sketch. Keep uses the existing journey states. Leave returns you to the room you came from.

## Left out on purpose
- streaks, timers and "you missed" messages
- a minimap in the HUD
- jumping and other characters
- covers floating in 3D
- naming unfound titles

## Questions for Chris
1. If the Curator isn't sure of a real new title one week, should the find become its pick from your own shelves, labelled "From your shelves"?
2. Should Seen lights you didn't decide on disappear on Monday (as designed), or carry over?
3. First person (recommended), or Option B: following a small lantern-bearer?
