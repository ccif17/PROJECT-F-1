# Oddlings

A pixel art, creature-collecting RPG in the browser. Fourteen creatures, taken straight from
`art/creature-sheet.jpg`, each live in their own biome around a central town.

Play at https://ccif17.github.io/PROJECT-F-1/ or open `index.html` in a browser. There is nothing to install or build.

The world is 2.5D: a tilted perspective camera over painted ground, 3D scenery modelled in Blender, and
the original pixel creatures standing in it. The first creature in your party walks at your side; face it
and press A to say hello. Browsers without WebGL2 get a flat 2D view instead.

| Creature | Type | Biome |
| --- | --- | --- |
| Tomewing | Mystic | The Open Archive |
| Grumbeard | Mystic | Evernight Forest |
| Umbrasol | Ember | Eclipse Caldera |
| Bubbird | Tide | Bubble Springs |
| Shagroot | Leaf | Toadstool Underwood |
| Bowlerfin | Tide | Bowler Wharf |
| Clawnival | Revel | Highmarket Peaks |
| Bloomonitor | Leaf | Sixhand Jungle |
| Quereel | Tide | Riddle Reef |
| Baristowl | Revel | Steamcup Terrace |
| Tinwick | Steel | Goblin Stillworks |
| Regalion | Steel | Crownfall Keep |
| Verdrake | Ember | Wyrmridge |
| Posybelle | Leaf | Bouquet Meadows |

You choose one of four characters, and each begins in a different corner of the map:
Frodo the sprite (mushroom village in Toadstool Underwood, with Shagroot), Laszlo the dwarf merchant
(a mountain city of dwarves, Highmarket Peaks, Clawnival), Taimal the dark elf (Evernight Forest, where it is
always night, Grumbeard) and Smerz the old goblin
(forge and distillery town of Goblin Stillworks, Tinwick). Each has a passive: Frodo's lead creature has
20 extra health, Laszlo pays 20% less, Taimal always gets away from wild creatures, and Smerz finds better
rewards. The sprites follow the pen drawings in `art/heroes`. They are defined in `HEROES` in `js/data.js`.

## Controls

| | Keyboard | Touch |
| --- | --- | --- |
| Walk | Arrows or WASD | Pad |
| Run | Hold Shift | Hold B |
| Talk, confirm | Z, Enter or Space | A |
| Menu | X or Esc | Menu button |
| Back | X or Esc | B |
| Sound | M | In the menu |

Progress saves in the browser.

## Code

- `js/data.js` creatures, moves, types, biomes, dialogue. Start here to rename or rebalance.
- `js/gl.js` the 2.5D renderer (WebGL2, no libraries)
- `js/art.js` people, particles and the flat 2D fallback art, drawn in code
- `js/world.js` map layout, ground painting, roaming creatures, the companion, scene assembly
- `js/battle.js` bouts. `js/ui.js` menus and input. `js/audio.js` music and effects. `js/main.js` story and game loop
- `tools/extract_sprites.py` cuts `sprites/` from the sheet (needs Pillow and NumPy)
- `tools/props3d.py` the 3D prop catalogue; `tools/build_models.py` bakes it into `js/models.js` (`pip install bpy numpy pillow`)
- `js/models.js` and `js/sprites.js` are generated; do not edit them by hand
- `tools/check.js`, `tools/shots.js` playthrough checks and screenshots (need Playwright)

Fonts: Jersey 15 and Pixelify Sans, both under the SIL Open Font License (see `fonts/`).
