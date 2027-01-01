# Oddlings

A pixel art, creature-collecting RPG in the browser. Fourteen creatures, taken straight from
`art/creature-sheet.jpg`, each live in their own biome around a central town.

Open `index.html` in a browser. There is nothing to install or build.

| Creature | Type | Biome |
| --- | --- | --- |
| Tomewing | Mystic | The Open Archive |
| Grumbeard | Mystic | Stargazer Heights |
| Umbrasol | Ember | Eclipse Caldera |
| Bubbird | Tide | Bubble Springs |
| Shagroot | Leaf | Mossback Woods |
| Bowlerfin | Tide | Bowler Wharf |
| Clawnival | Revel | Lantern Bazaar |
| Bloomonitor | Leaf | Sixhand Jungle |
| Quereel | Tide | Riddle Reef |
| Baristowl | Revel | Steamcup Terrace |
| Tinwick | Steel | The Rustworks |
| Regalion | Steel | Crownfall Keep |
| Verdrake | Ember | Wyrmridge |
| Posybelle | Leaf | Bouquet Meadows |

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
- `js/art.js` every tile, prop, landmark and person, drawn in code
- `js/world.js` map layout, ground painting, roaming creatures
- `js/battle.js` bouts. `js/ui.js` menus and input. `js/audio.js` music and effects. `js/main.js` story and game loop
- `tools/extract_sprites.py` cuts `sprites/` from the sheet (needs Pillow and NumPy)
- `tools/check.js`, `tools/shots.js` playthrough checks and screenshots (need Playwright)

Fonts: Jersey 15 and Pixelify Sans, both under the SIL Open Font License (see `fonts/`).
