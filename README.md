# Oddlings

A free-roaming creature adventure in the browser, in 2.5D pixel art. Play at
https://ccif17.github.io/PROJECT-F-1/ or open `index.html`. There is nothing to install or build.

Wander fifteen lands where fourteen kinds of creature go about their day. Some run from you, some mind their own
business, some charge on sight, and some wait in the tall grass. The creatures you carry can be let out to roam
beside you. When a hostile one reaches you, or a companion steps in its way, the meeting is settled in a
turn-based bout. Wear a wild creature down and raise your staff to invite it along.

Each character has one staff of their own, with its own passive (`STAFF` in `js/staff.js`). It is never used up; it runs on mana, which returns as you walk, at lanterns or
from Star Phials. Every creature has a difficulty, and the staff menu shows your
odds and everything that goes into them. Bouts, new friends and stardust earn star points, spent on the Star Path:
a constellation of ancestors and past adventurers of your own people, different for each character. Its 32 stars
strengthen invitations and grant staff skills and passives. At the last star, no creature can refuse. Smerz is the exception: he tosses a coin, always 50%, and stars that raise odds give mana.

Rarity decides how many there are and how far they roam:

| Rarity | Creatures |
| --- | --- |
| Common | Bubbird, Shagroot, Bowlerfin, Tinwick |
| Uncommon | Tomewing, Baristowl, Bloomonitor, Quereel |
| Rare | Grumbeard, Clawnival, Posybelle |
| Epic | Umbrasol, Regalion |
| Legendary | Verdrake |

The creatures come from `art/creature-sheet.jpg`, and Shagroot from its newer design in `art/shagroot.webp`. Rarity and habits are in `RARITY` and `WAYS` in `js/data.js`.

You choose one of four characters, and each begins in a different corner of the map:
Frodo the sprite (mushroom village in Toadstool Underwood, with Shagroot), Laszlo the dwarf merchant
(a mountain city of dwarves, Highmarket Peaks, Clawnival), Taimal the dark elf (Evernight Forest, where it is
always night, Grumbeard) and Smerz the old goblin
(forge and distillery town of Goblin Stillworks, Tinwick). Each has a passive: Frodo's lead creature has
20 extra health, Laszlo pays 20% less, Taimal always gets away from wild creatures, and Smerz finds better
rewards. The sprites follow the pen drawings in `art/heroes`. They are defined in `HEROES` in `js/data.js`.

## Controls

| | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move, run | WASD or arrows, hold Shift | Stick, push all the way |
| Let out or call back a creature | 1 to 6, Q for everyone | Tap its picture |
| Challenge a wild creature | E nearby, or click it | A nearby, or tap it |
| Talk, rest, pet | E | A |
| Dodge | Space | B |
| Tonic | R | Tap the bottle |
| Star Path | T | Tap the star |
| Roaming staff skills, once learned | F, G | Tap their buttons |
| Menu, creatures, map | Esc, I, N | Menu button |
| In a bout | Arrows, Enter, Esc, or click | Stick, A, B, or tap |
| Sound | M | In the menu |

Progress saves in the browser.

## Code

- The map (`WORLD`, `CLIMB` in `js/data.js`; river, bridges, coast and climb in `js/world.js`) follows the hand-drawn plan: sprites north-west, dwarves
  north-east, dark elves south-west, goblins south-east, the mountain in the middle. Its summit holds the final bout; Ondine stands in until the boss is designed.
- The dwarves' mountain covers five lands in tiers: `foothills`, the capital (`terraces` + `bazaar`), `tops` and `puna`. `js/highlands.js` holds the city plan,
  its services (staff upgrades, toys, inn, market) and the quest of the three pyres. `planner()` and `addStair()` there are meant for the other peoples' towns too.
- `HEIGHT` in `js/data.js` sets how high each lowland rolls; the mountains use tiers, stairs and ladders.
- `js/data.js` moves, creatures, rarity, lands, characters, items. Start here to rename or rebalance.
- `js/life.js` the roaming world: wandering, herds, ambushes, pursuit, companions. `js/battle.js` turn-based bouts
- `js/staff.js` the staff: difficulty, odds, mana, skills and the Star Path (costs, links, ancestors, shapes, drawing)
- `js/world.js` map layout, ground painting, scene assembly. `js/gl.js` the 2.5D renderer (WebGL2, no libraries)
- `js/art.js` people, particles and the flat 2D fallback. `js/stage.js` title and character-select scenes
- `js/main.js` the player, rivals and Wardens, story, menus and game loop. `js/ui.js` input and dialogue. `js/audio.js` sound
- `tools/props3d.py` the 3D prop catalogue; `tools/build_models.py` bakes it into `js/models.js` (`pip install bpy numpy pillow`)
- `js/models.js` and `js/sprites.js` are generated; do not edit them by hand
- `tools/check.js` rules, balance, playthrough checks and screenshots (needs Playwright)

Fonts: Jersey 15 and Pixelify Sans, both under the SIL Open Font License (see `fonts/`).
