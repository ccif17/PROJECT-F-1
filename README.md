# Oddlings

A free-roaming creature adventure in the browser, in 2.5D pixel art. Play at
https://ccif17.github.io/PROJECT-F-1/ or open `index.html`. There is nothing to install or build.

Wander fifteen lands where 73 kinds of creature go about their day: herds graze, fish and hippos keep to the
water, birds circle, and some things wait in the tall grass. Some run from you, some only fight back, and some
attack on sight. The creatures you carry can be let out to roam beside you, and they defend you in live,
free-moving fights. Wear a wild one down and throw it a Friend Bell to bring it along. Rivals and Wardens let
their own teams loose on yours in the same way.

Fourteen of the creatures come from `art/creature-sheet.jpg`; the other 59 are drawn in `js/critters.js`.

You choose one of four characters, and each begins in a different corner of the map:
Frodo the sprite (mushroom village in Toadstool Underwood, with Shagroot), Laszlo the dwarf merchant
(a mountain city of dwarves, Highmarket Peaks, Clawnival), Taimal the dark elf (Evernight Forest, where it is
always night, Grumbeard) and Smerz the old goblin
(forge and distillery town of Goblin Stillworks, Tinwick). Each has a passive: Frodo's lead creature has
20 extra health, Laszlo pays 20% less, Taimal shakes off every pursuer by calling the team back, and Smerz finds better
rewards. The sprites follow the pen drawings in `art/heroes`. They are defined in `HEROES` in `js/data.js`.

## Controls

| | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move, run | WASD or arrows, hold Shift | Stick, push all the way |
| Let out or call back a creature | 1 to 4, Q for everyone | Tap its picture |
| Point out a creature | Click it, or C | Tap it |
| Throw a Friend Bell | F | B |
| Dodge | Space | A |
| Talk, rest, pet | E | A |
| Tonic | R | Tap the bottle |
| Menu, creatures, map | Esc, I, N | Menu button |
| Sound | M | In the menu |

Progress saves in the browser.

## Code

- `js/data.js` types, moves, the 14 signature creatures, lands, characters, items. Start here to rename or rebalance.
- `js/critters.js` the other 59 creatures: habitat, temper, stats and art
- `js/life.js` the live simulation: wandering, herds, ambushes, companions, fights, catching, duels
- `js/world.js` map layout, ground painting, scene assembly. `js/gl.js` the 2.5D renderer (WebGL2, no libraries)
- `js/art.js` people, particles and the flat 2D fallback. `js/stage.js` title and character-select scenes
- `js/main.js` the player, rivals and Wardens, story, menus and game loop. `js/ui.js` input and dialogue. `js/audio.js` sound
- `tools/props3d.py` the 3D prop catalogue; `tools/build_models.py` bakes it into `js/models.js` (`pip install bpy numpy pillow`)
- `js/models.js` and `js/sprites.js` are generated; do not edit them by hand
- `tools/check.js` rules, balance, playthrough checks and screenshots (needs Playwright)

Fonts: Jersey 15 and Pixelify Sans, both under the SIL Open Font License (see `fonts/`).
