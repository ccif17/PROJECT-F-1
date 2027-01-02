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

# Two creatures run off the bottom of the sheet. Draw the rest of them so they can walk around.
from PIL import ImageDraw
INK = (42, 26, 46, 255)
def complete(name, extra, paint):
    top = Image.open(ROOT / f'sprites/{name}.png').convert('RGBA'); im = Image.new('RGBA', (top.width, top.height + extra)); paint(ImageDraw.Draw(im), top.height)
    a = np.asarray(im).copy(); al = a[..., 3] > 0; pad = np.pad(al, 1); ring = (pad[:-2, 1:-1] | pad[2:, 1:-1] | pad[1:-1, :-2] | pad[1:-1, 2:]) & ~al; a[ring] = INK; im = Image.fromarray(a); im.alpha_composite(top); im.save(ROOT / f'sprites/{name}.png')
def dragon(d, h):
    C, D, L, B = '#94b0a6', '#5f8890', '#b4c8b8', '#fbe6bd'
    d.polygon([(60, h + 2), (74, h + 10), (86, h + 9), (82, h + 15), (70, h + 18), (56, h + 14)], fill=C); d.polygon([(80, h + 6), (87, h + 4), (85, h + 12)], fill='#e07848')
    d.rectangle((50, h + 10, 55, h + 21), fill=D); d.rectangle((36, h + 8, 40, h + 20), fill=D); d.ellipse((28, h - 12, 66, h + 15), fill=C); d.ellipse((50, h - 2, 69, h + 18), fill=C); d.arc((50, h - 2, 69, h + 18), 120, 290, fill=D)
    d.rectangle((58, h + 12, 65, h + 21), fill=C); d.rectangle((29, h + 2, 35, h + 21), fill=C); d.ellipse((36, h - 10, 50, h + 13), fill=B)
    for y in (h + 1, h + 5, h + 9): d.line((38, y, 48, y), fill='#c8a078')
    d.line((54, h, 60, h - 1), fill=L)
    for x0 in (27, 56): d.rectangle((x0, h + 20, x0 + 10, h + 22), fill=C); [d.rectangle((x0 + k, h + 22, x0 + k + 1, h + 23), fill='#fff6df') for k in (0, 4, 8)]
def spirit(d, h):
    P, Q, R = '#dcb8a4', '#b88c84', '#f4dcc8'
    d.rectangle((15, h + 20, 18, h + 24), fill='#fbe6bd'); d.rectangle((23, h + 20, 26, h + 24), fill='#fbe6bd'); d.rectangle((13, h + 24, 18, h + 25), fill='#8f6240'); d.rectangle((21, h + 24, 26, h + 25), fill='#8f6240')
    d.polygon([(6, h - 2), (34, h - 2), (30, h + 5), (40, h + 20), (1, h + 20), (11, h + 5)], fill=P); d.polygon([(26, h + 5), (30, h + 5), (40, h + 20), (30, h + 20)], fill=Q); d.rectangle((11, h + 4, 30, h + 6), fill='#98a050')
    for x in range(3, 40, 6): d.ellipse((x, h + 17, x + 3, h + 20), fill=R)
    for x, y, c in ((9, 12, '#dc6a62'), (17, 15, '#f6cf5b'), (25, 11, '#fff6df'), (31, 16, '#dc6a62'), (14, 9, '#fff6df')): d.rectangle((x, h + y, x + 1, h + y + 1), fill=c)
complete('verdrake', 25, dragon); complete('posybelle', 27, spirit)

# Shagroot has a newer, more detailed design in a file of its own, drawn on a finer grid.
def redesign(name, file, lo, hi, colours=28):
    src = Image.open(ROOT / file).convert('RGBA'); alpha = np.asarray(src)[..., 3].astype(float); flat = Image.new('RGBA', src.size, 'white'); flat.alpha_composite(src); a = np.asarray(flat.convert('RGB')).astype(float); g = a.mean(2)
    def best(d):  # the regular grid whose lines fall on the strongest edges
        n = np.arange(len(d)) + 1; c = [(abs((d * np.exp(2j * np.pi * n / p)).sum()), p, np.angle((d * np.exp(2j * np.pi * n / p)).sum()) / 2 / np.pi * p) for p in np.arange(lo, hi, .005)]; return max(c)[1:]
    (px, ox), (py, oy) = best(np.abs(np.diff(g, axis=1)).sum(0)), best(np.abs(np.diff(g, axis=0)).sum(1)); print(name, 'grid', round(px, 2), round(py, 2))
    xs, ys = np.arange(ox % px, a.shape[1] - px, px), np.arange(oy % py, a.shape[0] - py, py); m = .28
    small = np.array([[np.median(a[int(y + py * m):int(y + py * (1 - m)) + 1, int(x + px * m):int(x + px * (1 - m)) + 1].reshape(-1, 3), axis=0) for x in xs] for y in ys]); h, w, _ = small.shape
    solid = np.array([[np.median(alpha[int(y + py * m):int(y + py * (1 - m)) + 1, int(x + px * m):int(x + px * (1 - m)) + 1]) for x in xs] for y in ys]) > 127; out = ~solid
    near = lambda q: np.pad(q, 1)[:-2, 1:-1] | np.pad(q, 1)[2:, 1:-1] | np.pad(q, 1)[1:-1, :-2] | np.pad(q, 1)[1:-1, 2:]
    for cy, cx in zip(*np.where(solid & ~near(solid))): out[cy, cx] = True  # lone specks
    rim = near(out) & ~out; small[rim & (small.max(2) < 150)] = INK[:3]; small[(small.max(2) < 45) & ~out] = INK[:3]; gap = near(~out) & out & near(rim & (small.max(2) >= 150)); small[gap] = INK[:3]; out &= ~gap
    q = np.asarray(Image.fromarray(small.clip(0, 255).astype('uint8')).quantize(colours, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=0).convert('RGB'))
    im = Image.fromarray(np.dstack([q, ~out * 255]).astype('uint8')); im = im.crop(im.getbbox()); im.save(ROOT / f'sprites/{name}.png'); print(name, im.size)
redesign('shagroot', 'art/shagroot.webp', 7, 13)

# Ponderowl is drawn by tools/build_tall_owl.py. Padding puts the gap between its feet in the middle, which the walk relies on.
owl = Image.open(ROOT / 'art/owls/tall-owl.png').convert('RGBA'); wide = Image.new('RGBA', (87, owl.height)); wide.paste(owl, (0, 0)); wide.save(ROOT / 'sprites/ponderowl.png')

# The game reads the sprites from here, so it also works when index.html is opened straight from disk.
import base64
lines = [f"  {n}: 'data:image/png;base64,{base64.b64encode((ROOT / f'sprites/{n}.png').read_bytes()).decode()}'" for n in [*BOXES, 'ponderowl']]
(ROOT / 'js/sprites.js').write_text("'use strict';\n// Generated by tools/extract_sprites.py\nconst SPRITE_DATA = {\n" + ',\n'.join(lines) + '\n};\n')
