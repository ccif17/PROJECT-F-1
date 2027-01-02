# Creature art style

The look approved for new creatures. Match these two sprites:

- `art/owls/tall-owl.png` (84x168): the approved reference, from the sketch `art/owls/tall-owl-scan.png`. `tools/build_tall_owl.py` draws it.
- `art/owls/galaxy-owl.png` (128x128 canvas): the same species, and the source of the palette and shading.

The tall owl is Ponderowl in the game. The galaxy owl is not in the game yet.

## Start from the drawing

- Keep the drawing's own proportions and quirks: long neck, uneven eyes, lopsided curves, stray tufts. Do not normalise them.
- Measure the scan and place the parts from those measurements.
- Use photos only as a guide to anatomy.

## Pixels

- 16-bit look on a true pixel grid, transparent background, no blur or half-transparent pixels. Enlarge with nearest-neighbour only.
- At most 15 colours plus transparency.
- 1px near-black purple outline around the silhouette and where big parts overlap. Lines inside a part are grey or tan, never black.

| Use | Colours, dark to light |
| --- | --- |
| Outline | `#281830` |
| Beak, talons | `#483840` `#705858` |
| Feathers | `#908090` `#a898a0` `#c0b0b0` `#d8d0c0` `#f0e8d8` `#f8f8e8` |
| Magic, eyes | `#384098` `#4060b8` `#4088d0` `#40b0d8` `#58d8e8` `#98f0e8` `#e0f8e8` |

This is the full set to choose from; each sprite uses 15 or fewer.

## Volume

- Light comes from the upper left. Most of the form stays cream, with shade down the right side and underneath.
- Join tones with a narrow checkerboard dither.
- Overlapping parts cast a small shadow: chin on neck, belly on legs, wing on tail.
- Markings follow the form. Use sparse little "u" feather marks and leave open areas calm.

## Anatomy

- Wings: shoulder emerging from behind the body, arm, wrist at the widest point, then rows of short rounded feathers over long flight feathers that taper to a tip.
- Tail: short barred fan, behind the legs and wing, in shade near the body.
- Feet: one soft rounded foot with a single crease and two big toes.
- Talons: cartoony and relaxed. Two per foot, thick at the base, curling outward to a point, one highlight, all at slightly different heights.
- Face: thick crescents around sleepy, half-closed eyes.
