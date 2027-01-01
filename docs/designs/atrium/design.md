# The Atrium: design

> **Since 1 Jan 2027** the day's first open belongs to Today (REQ-263), not the Atrium. This page is the design as it was approved.

**Concept.** A calm, round entrance hall under a skylight that shows today's sky. It answers "what am I in the middle of?" across all four rooms, then gets out of the way.

## Screens and states (mockup.html)
**1. Arrival, first open of the day (1a, 1b phone; 1d desktop).** Your last room loads as usual and pauses, and the Atrium opens over it. From top to bottom:
- "THE ROTUNDA", with a "Reading Room ›" button (your last room)
- the skylight: brass ribs, today's time and weather
- "Good morning, Chris" and "Sunday 13 December · 08:40 · grey, with a soft drizzle"
- the Curator's one line, with tappable titles
- **On the go**: newest first, up to two per medium. Each row shows a cover, the title, the maker and a cue in the room's colour ("Reading since 2 Dec", "Listening since Thursday"). On the right is either "Here" or a small door with the room's name.
- **Lately finished**: the last 14 days ("Watched · 9 Dec")
- **The rooms**: four arches in the room colours. The last room is ringed ("You were here"); the others show "2 on the go".
- **Places**: the Island ("12 new lights this week · journal: 9 of 40 found"), "Winter Light · December's exhibition · 9 pieces", and "Threads · 4 threads · 1 new from the Curator"
- the footnote "For the rest of today the Rotunda opens straight into your last room. Tomorrow you'll arrive here again."

On the desktop nothing scrolls: On the go and Lately finished are on the left, rooms and places on the right, and the button reads "Back to the Reading Room".

**2. Opening an item.**
- *From another room (2a, 2b):* the row lights in that room's colour and the Atrium dims. The existing door arch grows with "Through the Music Room door / to Kind of Blue · Miles Davis" (about 1.2 s). The page reloads, and the album opens in the Music Room's usual card.
- *From this room (2c):* no door. The Atrium fades in 250 ms and the book opens over the room.
- *A missing item:* "That one has left the shelves since you last looked."

**3. Quiet states.**
- *Nothing on the go (3a):* "Nothing on the go yet / Start a book, an album, a film or a game in any room, and it will wait for you here." The doors move up. Lately finished is hidden. The Curator suggests something already on your shelves.
- *Offline (3b):* no Curator line and no placeholder. The skylight shows time of day only. A grey chip reads "Offline · everything on your shelves is still here". If only Claude is down, the page looks the same without the chip.

**4. Getting back (4a phone, 4b desktop).** The "THE ROTUNDA" label in each room's top-left plate becomes a 44 px **Atrium** button with a small dome, in the same place everywhere. The ⋯ More menu also lists "The Atrium" first.

**5. Later version.** The exhibition and Threads rows become two cards between On the go and the doors:
- **Exhibition:** "Winter Light", a gallery wall, a line of wall text, "You've seen 3 of 9" and a **Carry on** button
- **Featured thread:** "Making contact" (Project Hail Mary, re:member, Arrival, Outer Wilds), four covers on a brass thread, the Curator's note and a **Follow the thread** button

## Interactions and accessibility
- **Opening and closing:**
  - The Atrium opens on the first launch of each day.
  - Esc or the room button closes it.
  - The room's 3D, sound and Curator stay paused while it is open.
- **Keyboard:** focus starts on the room button, and the tab order follows the page.
- **Touch and colour:** every target is at least 44 px tall. Room colours appear only on dots, rings and labels, never behind text.
- **Reduced motion:** a plain fade with the same words.
- **The Curator's line:** it names only catalogue titles. It is made once a day, cached, and the same on every device.

## How it fits the Rotunda
- **It replaces both the 2D door hall (`openHall`) and the Rooms picker (`openRooms` / `#roomsPop`).** Whatever opened them now opens the Atrium, so there is one menu, not three.
- **What stays:**
  - the door walk (`doorWalk` / `#doorVeil`), the only transition
  - the four small room icons in each room's plate, as shortcuts
  - ✦ The Constellation
- **Places appear only once they are registered.** The first version may show only the Island.
- **The look is the app's own:** night, panel, brass, gold and parchment, the hall's room colours, a serif for display and a sans for the interface.

## Deliberately left out
- 3D
- counts of abandoned things, streaks and "Tonight" picks
- search and item details (these stay in the rooms)
- a setting for the once-a-day rule

## Open questions for Chris
1. When should the Atrium appear: each morning (recommended), every launch, or only when tapped? And does a "day" start at midnight or at 4 am?
2. "Since 2 Dec" is all the app knows today. Would an optional hand-set note ("episode 4", "chapter 12") be welcome?
3. Should something untouched for 30 days quietly drop off On the go (it stays in its room)?
