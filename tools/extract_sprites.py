"""Recover native-resolution sprites from art/creature-sheet.jpg (everything but the gem and chest).

The sheet's pixel grid drifts, so for each creature we find the real grid lines with a
small dynamic program (lines 4-7px apart that land on the strongest edges), take the
median colour of each cell, snap to a shared palette and cut out the paper background.
"""
from pathlib import Path
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
BOXES = {  # left, top, right, bottom
    'tomewing': (45, 78, 320, 306), 'grumbeard': (363, 16, 578, 324),
    'umbrasol': (622, 48, 902, 300), 'bubbird': (928, 48, 1218, 304),
    'shagroot': (26, 336, 292, 632), 'bowlerfin': (322, 356, 576, 622),
    'clawnival': (598, 332, 922, 628), 'bloomonitor': (940, 340, 1226, 634),
    'quereel': (32, 664, 280, 908), 'baristowl': (308, 654, 618, 940),
    'tinwick': (692, 646, 840, 950), 'regalion': (936, 650, 1210, 958),
    'verdrake': (26, 958, 526, 1224), 'posybelle': (560, 980, 882, 1224),
}
PAPER = np.array([254, 249, 242.])
img = np.asarray(Image.open(ROOT / 'art/creature-sheet.jpg').convert('RGB')).astype(float)

LINE = .55  # cost per cut; keeps the average cell near the sheet's 5.42px

def grid(edge):
    """Best set of cut positions along one axis."""
    n = len(edge) + 1
    score = np.full(n + 8, -1e18); prev = np.zeros(n + 8, int); score[0:5] = 0
    e = np.concatenate([[0], edge, np.zeros(8)]); e = e / np.percentile(e, 90)
    for i in range(4, n + 1):
        for s, pen in ((4, .9), (5, 0), (6, 0), (7, .9)):
            if i - s >= 0 and score[i - s] + min(e[i], 1.2) - pen - LINE > score[i]:
                score[i] = score[i - s] + min(e[i], 1.2) - pen - LINE; prev[i] = i - s
    i = max(range(n - 5, n + 1), key=lambda k: score[k]); cuts = [i]
    while i > 4:
        i = prev[i]; cuts.append(i)
    return cuts[::-1]

small = {}
for name, (l, t, r, b) in BOXES.items():
    a = img[t:b, l:r]
    xs = grid(np.abs(np.diff(a, axis=1)).sum((0, 2))); ys = grid(np.abs(np.diff(a, axis=0)).sum((1, 2)))
    print(name, 'cell', round(np.diff(xs).mean(), 2), round(np.diff(ys).mean(), 2))
    small[name] = np.array([[np.median(a[y0+1:y1-1, x0+1:x1-1].reshape(-1, 3), axis=0)
                             for x0, x1 in zip(xs, xs[1:])] for y0, y1 in zip(ys, ys[1:])])

def cutout(s):
    """Transparent = paper connected to the border, or a sizeable enclosed patch of it."""
    h, w, _ = s.shape
    paper = np.abs(s - PAPER).max(2) < 15
    seen = np.zeros((h, w), bool); clear = np.zeros((h, w), bool)
    for y in range(h):
        for x in range(w):
            if paper[y, x] and not seen[y, x]:
                stack, comp, edge = [(y, x)], [], False; seen[y, x] = True
                while stack:
                    cy, cx = stack.pop(); comp.append((cy, cx))
                    edge |= cy in (0, h-1) or cx in (0, w-1)
                    for ny, nx in ((cy+1, cx), (cy-1, cx), (cy, cx+1), (cy, cx-1)):
                        if 0 <= ny < h and 0 <= nx < w and paper[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True; stack.append((ny, nx))
                if edge or len(comp) >= 12:
                    for c in comp: clear[c] = True
    # JPEG halo: strip pale fringe outside the outline, then darken half-tone outline cells
    near = lambda m: m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)
    lo, sat = s.min(2), s.max(2) - s.min(2)
    clear |= near(clear) & (lo > 165) & (sat < 60)
    edge = near(clear) & ~clear & (sat < 50) & (lo > 60)
    edge[-1] = False
    s[edge] = (42, 26, 46)
    return ~clear

masks = {n: cutout(s) for n, s in small.items()}
pool = np.concatenate([s[masks[n]] for n, s in small.items()]).clip(0, 255).astype('uint8')
pal = Image.fromarray(pool[None]).quantize(48, method=Image.Quantize.MEDIANCUT, kmeans=4)
for name, s in small.items():
    q = np.asarray(Image.fromarray(s.clip(0, 255).astype('uint8')).quantize(palette=pal, dither=0).convert('RGB'))
    rgba = np.dstack([q, masks[name] * 255]).astype('uint8')
    im = Image.fromarray(rgba); im = im.crop(im.getbbox()); im.save(ROOT / f'sprites/{name}.png')
    print(name, im.size)
