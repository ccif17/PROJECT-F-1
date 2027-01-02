"""Models every 3D prop with Blender's Python module and writes js/models.js.

    pip install bpy numpy pillow        (Python 3.13)
    python tools/build_models.py [only,these,names]   (the rest are kept)

Units are map tiles, y is up, +z faces the camera. Shape, bevels and lumps come from bmesh;
sunlight, self-shadow and ambient occlusion are ray-baked into vertex colours, so the game
itself needs no lighting. Vertex = 16 bytes: int16 x,y,z (1/512 tile), int16 texture tile,
int16 u,v (1/8 texel), uint8 r,g,b, sway.
"""
import base64, io, math, random, struct, sys
from pathlib import Path
import bpy, bmesh, numpy as np  # bpy first: it provides bmesh and mathutils
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TAU = math.tau

# ------------------------------------------------------------------ textures: 8 x 8 tiles of 32 px
TILES = {}
def tile(name):
    def deco(fn):
        a = np.ones((32, 32, 4)) * 255; rng = random.Random(name); fn(a, rng); TILES[name] = (len(TILES), a); return fn
    return deco
def px(a, x, y, v, al=255):
    v = (v, v, v) if not isinstance(v, tuple) else v; a[int(y) % 32, int(x) % 32] = (*[min(255, c) for c in v], al)
def rect(a, x, y, w, h, v, al=255):
    for j in range(int(h)):
        for i in range(int(w)): px(a, x + i, y + j, v, al)
def speck(a, r, n, v, w=2, h=1):
    for _ in range(n): rect(a, r.randrange(32), r.randrange(32), w, h, v)
def blotch(a, r, n, v, s=5):
    for _ in range(n):
        cx, cy, q = r.randrange(32), r.randrange(32), r.uniform(1.5, s)
        for j in range(-6, 7):
            for i in range(-6, 7):
                if (i / q) ** 2 + (j / q * 1.5) ** 2 < 1: px(a, cx + i, cy + j, v)

@tile('plain')
def _(a, r): pass
@tile('leaf')
def _(a, r):
    a[:, :, :3] = 184
    for n in range(64):
        cx, cy, k = r.randrange(32), (n * 32 // 64) + r.randrange(3), r.choice((-1, 1))
        for t in range(6):
            w = (1, 2, 3, 3, 2, 1)[t]
            for i in range(w): px(a, cx + k * t // 2 + i, cy + t, 255 if i == 0 and t < 4 else 238 if t < 4 else 212)
        px(a, cx + k * 3 + 1, cy + 6, 158); px(a, cx + k * 3, cy + 6, 158)
@tile('needle')
def _(a, r):
    a[:, :, :3] = 196
    for n in range(70):
        x, y, l = r.randrange(32), r.randrange(32), r.randrange(4, 9); v = r.choice((164, 216, 236, 255))
        for t in range(l): px(a, x + (t // 4), y + t, v)
@tile('bark')
def _(a, r):
    a[:, :, :3] = 205
    for n in range(26):
        x, y, l = r.randrange(32), r.randrange(32), r.randrange(6, 16); v = r.choice((150, 170, 245))
        for t in range(l): px(a, x + (t // 7), y + t, v)
@tile('plank')
def _(a, r):
    for p in range(4):
        rect(a, 0, p * 8, 32, 8, (232, 246, 224, 238)[p]); rect(a, 0, p * 8 + 7, 32, 1, 140); rect(a, 0, p * 8, 32, 1, 255)
        for _ in range(4): rect(a, r.randrange(32), p * 8 + r.randrange(2, 6), r.randrange(4, 10), 1, 205)
@tile('shingle')
def _(a, r):
    a[:, :, :3] = 232
    for j in range(4):
        for i in range(4):
            x, y = i * 8 + (j % 2) * 4, j * 8; v = r.choice((225, 238, 250)); rect(a, x, y, 8, 8, v); rect(a, x, y + 7, 8, 1, 150); rect(a, x, y + 1, 1, 6, 175); rect(a, x + 1, y, 6, 1, 255); px(a, x, y + 7, 120); px(a, x + 7, y + 6, 170)
@tile('brick')
def _(a, r):
    a[:, :, :3] = 168
    for j in range(4):
        for i in range(2):
            x, y = i * 16 + (j % 2) * 8, j * 8; rect(a, x, y, 15, 7, r.choice((228, 240, 250))); rect(a, x, y, 15, 1, 255); rect(a, x, y + 6, 15, 1, 205)
@tile('stone')
def _(a, r): a[:, :, :3] = 232; blotch(a, r, 9, 244); blotch(a, r, 7, 214, 4); speck(a, r, 16, 190); speck(a, r, 12, 255)
@tile('rock')
def _(a, r):
    a[:, :, :3] = 226
    for j in range(0, 32, 6):
        o = r.randrange(32)
        for x in range(32): px(a, x + o, j + (x // 5) % 3, 172 if x % 11 else 226); px(a, x + o, j + 1 + (x // 5) % 3, 250)
    speck(a, r, 14, 200, 3)
@tile('thatch')
def _(a, r):
    a[:, :, :3] = 226
    for n in range(80): rect(a, r.randrange(32), r.randrange(32), 1, r.randrange(3, 9), r.choice((180, 205, 250)))
@tile('metal')
def _(a, r):
    a[:, :, :3] = 232; rect(a, 0, 0, 32, 1, 255); rect(a, 0, 31, 32, 1, 160); rect(a, 0, 0, 1, 32, 250); rect(a, 31, 0, 1, 32, 165)
    for x in (4, 27):
        for y in (4, 27): rect(a, x, y, 2, 2, 165); px(a, x, y, 255)
    speck(a, r, 10, 208, 4)
@tile('stripe')
def _(a, r):
    for i in range(4): rect(a, i * 8, 0, 8, 32, (255, 246, 228) if i % 2 else (201, 74, 86)); rect(a, i * 8, 0, 1, 32, (255, 255, 246) if i % 2 else (226, 104, 108))
@tile('books')
def _(a, r):
    a[:, :, :3] = (58, 36, 44); cols = [(190, 78, 78), (84, 120, 164), (150, 168, 76), (232, 184, 86), (134, 106, 176), (244, 228, 196)]
    for s in range(2):
        x = 0; rect(a, 0, s * 16 + 14, 32, 2, (166, 110, 78))
        while x < 32:
            w, h = r.choice((2, 3, 3, 4)), r.choice((10, 11, 12)); c = r.choice(cols); rect(a, x, s * 16 + 14 - h, w, h, c); rect(a, x, s * 16 + 14 - h, 1, h, tuple(min(255, v + 30) for v in c)); rect(a, x, s * 16 + 16 - h, w, 1, (250, 224, 150)); x += w
@tile('window')
def _(a, r):
    rect(a, 0, 0, 32, 32, (122, 82, 66)); rect(a, 0, 0, 32, 2, (168, 120, 92)); rect(a, 3, 3, 26, 26, (255, 214, 120)); rect(a, 3, 3, 26, 8, (255, 240, 186)); rect(a, 3, 24, 26, 5, (240, 178, 88)); rect(a, 15, 3, 2, 26, (122, 82, 66)); rect(a, 3, 14, 26, 2, (122, 82, 66))
    for t in range(6): rect(a, 5 + t, 12 - t, 2, 1, (255, 252, 232))
@tile('door')
def _(a, r):
    rect(a, 0, 0, 32, 32, (88, 58, 52)); rect(a, 2, 2, 28, 30, 255)
    for i in range(4): rect(a, 2 + i * 7, 2, 1, 30, 170); rect(a, 3 + i * 7, 2, 1, 30, 255)
    rect(a, 2, 9, 28, 2, 180); rect(a, 2, 24, 28, 2, 180); rect(a, 24, 16, 3, 3, (246, 207, 91)); rect(a, 5, 2, 22, 1, 255)
@tile('marble')
def _(a, r):
    a[:, :, :3] = 246
    for i in range(4): rect(a, i * 8 + 6, 0, 2, 32, 206); rect(a, i * 8 + 1, 0, 2, 32, 255)
@tile('glass')
def _(a, r):
    rect(a, 0, 0, 32, 32, 255)
    for i in (0, 16): rect(a, i + 2, 2, 14, 14, (176, 226, 216)); rect(a, i + 2, 18, 14, 14, (160, 212, 204))
    for i in (0, 16):
        for j in (0, 16):
            for t in range(7): rect(a, i + 4 + t, j + 11 - t, 2, 1, (226, 250, 244))
@tile('crystal')
def _(a, r):
    for y in range(32): rect(a, 0, y, 32, 1, 255 - y * 2)
    for x in (4, 20): rect(a, x, 0, 3, 32, 255)
    speck(a, r, 6, 255, 3)
@tile('bumps')
def _(a, r):
    a[:, :, :3] = 226
    for n in range(22): x, y = r.randrange(32), r.randrange(32); rect(a, x, y, 3, 2, 255); rect(a, x, y + 2, 3, 1, 178)
@tile('page')
def _(a, r):
    a[:, :, :3] = 250
    for y in range(3, 32, 5): rect(a, 3, y, r.randrange(18, 27), 1, 176)
@tile('fabric')
def _(a, r):
    a[:, :, :3] = 236
    for i in range(0, 32, 8): rect(a, i, 0, 2, 32, 255); rect(a, i + 5, 0, 2, 32, 204)
@tile('snow')
def _(a, r): a[:, :, :3] = 250; blotch(a, r, 7, 234); speck(a, r, 10, 255)
@tile('crate')
def _(a, r):
    rect(a, 0, 0, 32, 32, 250); rect(a, 4, 4, 24, 24, 196)
    for y in range(4, 28, 6): rect(a, 4, y, 24, 1, 160)
    for t in range(24): rect(a, 3 + t, 4 + t, 4, 1, 244)
    for e in ((4, 4, 24, 1), (4, 4, 1, 24)): rect(a, *e, 140)
    for p in ((1, 1), (29, 1), (1, 29), (29, 29)): rect(a, *p, 2, 2, 168)
@tile('rings')
def _(a, r):
    for y in range(32):
        for x in range(32): px(a, x, y, (250, 214)[int(math.hypot(x - 15.5, y - 15.5) / 2.3) % 2] if math.hypot(x - 15.5, y - 15.5) < 14 else 165)
@tile('lava')
def _(a, r):
    a[:, :, :3] = 226; blotch(a, r, 9, 200)
    for s in range(3):
        x = 5 + s * 11
        for y in range(32): x += r.choice((-1, 0, 0, 1)); px(a, x, y, (255, 168, 66)); px(a, x + 1, y, (255, 112, 52))
@tile('gold')
def _(a, r): a[:, :, :3] = 238; rect(a, 0, 4, 32, 4, 255); rect(a, 0, 22, 32, 5, 196); speck(a, r, 10, 255, 3)
def clear(a): a[:, :, :] = 0
@tile('grass')  # 24 px wide, tiles sideways
def _(a, r):
    clear(a)
    def P(x, y, v):
        if 0 <= y < 32: a[y, x % 24] = (v, v, v, 255)
    for layer, (base, n, hmin, hmax, tones) in enumerate(((31, 8, 17, 23, (112, 138, 156)), (31, 7, 12, 18, (140, 186, 214)), (31, 7, 6, 12, (164, 224, 255)))):
        for i in range(n):
            x0, h, lean = i * 24 / n + r.uniform(-.8, .8), r.randrange(hmin, hmax), r.choice((-1, 1)) * r.uniform(.12, .4)
            for t in range(h):
                f = t / h; w = max(1, round((1 - abs(f - .45) * 1.5) * 5.4)); x = int(x0 + lean * t * f)
                for k in range(w): P(x + k - w // 2, base - t, tones[0] if k == w - 1 or t < 2 else tones[2] if k == 0 and f > .3 else tones[1])
@tile('tips')
def _(a, r):
    clear(a)
    for x, y in ((4, 8), (14, 12), (20, 6), (9, 17)):
        for i, j, v in ((0, 0, 255), (1, 0, 255), (0, 1, 235), (1, 1, 235), (-1, 0, 245), (2, 1, 215), (0, -1, 250), (1, 2, 205)): a[y + j, (x + i) % 24] = (v, v, v, 255)
@tile('frond')
def _(a, r):
    clear(a)
    for t in range(32):
        w = int(13 * math.sin(math.pi * min(1, (t + 2) / 33)) ** .8)
        for k in range(-w, w + 1):
            if (t + abs(k)) % 4 != 3 or abs(k) < 2: px(a, 16 + k, t, 255 if abs(k) < 1 else 226 if (t + abs(k)) % 4 == 0 else 190)
@tile('petal')
def _(a, r):
    a[:, :, :3] = 250
    for i in range(0, 32, 5): rect(a, i, 0, 1, 32, 212)
@tile('eyes')
def _(a, r):
    rect(a, 0, 0, 32, 32, (34, 22, 40))
    for x in (7, 19): rect(a, x, 11, 7, 9, (255, 246, 214)); rect(a, x + 2, 13, 3, 5, (34, 22, 40)); px(a, x + 2, 13, 255)
@tile('awning')
def _(a, r):
    TILES['stripe'][1].copy(); a[:] = TILES['stripe'][1]
    for i in range(32):
        d = abs(i % 8 - 3.5); a[32 - (2 if d > 2 else 0 if d < 1.5 else 1):, i, 3] = 0

def atlas():
    im = np.zeros((256, 256, 4), 'uint8')
    for i, a in TILES.values(): im[i // 8 * 32:i // 8 * 32 + 32, i % 8 * 32:i % 8 * 32 + 32] = a.clip(0, 255)
    return Image.fromarray(im)

# ------------------------------------------------------------------ modelling helpers
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mix(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
SUN = Vector((-.45, .64, .62)).normalized()

class Model:
    fine = 0
    def __init__(s, seed=1): s.tris = []; s.r = random.Random(seed); s.mat = Matrix.Identity(4)
    def at(s, x=0, y=0, z=0, sc=1, ry=0, rz=0, rx=0):
        m = Model(); m.tris, m.r, m.fine = s.tris, s.r, s.fine; sc = (sc,) * 3 if not isinstance(sc, tuple) else sc
        m.mat = s.mat @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Diagonal((*sc, 1)); return m
    def add(s, bm, t, top, bot=None, smooth=False, sway=0, uv=None, fit=False, glow=0, ao=1):
        """Flatten a bmesh into coloured triangles. top/bot: height gradient. uv: {(face,loop)->(u,v)} in texels."""
        top = rgb(top); bot = rgb(bot) if bot else top
        if s.fine:  # enough vertices on big walls to hold the baked light
            for _ in range(2):
                long = [e for e in bm.edges if e.calc_length() > s.fine]
                if long: bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
        bm.normal_update()
        ys = [v.co.y for v in bm.verts]; y0, y1 = min(ys), max(max(ys), min(ys) + .001)
        layer = bm.loops.layers.uv.active; tid = TILES[t][0]; nm = s.mat.to_3x3().inverted_safe().transposed(); out = []
        for f in bm.faces:
            ls = list(f.loops)
            for k in range(1, len(ls) - 1):
                tri = []
                for l in (ls[0], ls[k], ls[k + 1]):
                    c, n = l.vert.co, f.normal
                    if layer: u, v = l[layer].uv
                    else:
                        ax = max(range(3), key=lambda i: abs(n[i])); u, v = ((c.z, -c.y), (c.x, c.z), (c.x, -c.y))[ax]; u *= 24; v *= 24
                    f01 = (c.y - y0) / (y1 - y0); tri.append([s.mat @ c, (nm @ (l.vert.normal if smooth else n)).normalized(), u, v, mix(bot, top, f01), sway * f01, glow, ao])
                out.append((tid, tri))
        s.tris.extend(out); bm.free(); return s
    # -- solids
    def box(s, x, y, z, w, h, d, t, c, cb=None, bevel=.035, **k):
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts: v.co = Vector((x + v.co.x * w, y + (v.co.y + .5) * h, z + v.co.z * d))
        if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, w * .3, h * .3, d * .3), segments=1, affect='EDGES', profile=.5)
        return s.add(bm, t, c, cb, **k)
    def lathe(s, prof, t, c, cb=None, seg=10, lobes=0, amp=0, drop=0, phase=0, x=0, y=0, z=0, sq=1, smooth=True, jitter=0, **k):
        """Surface of revolution from [(radius, height)] top to bottom; lobes scallop the silhouette."""
        bm = bmesh.new(); uv = bm.loops.layers.uv.new(); rows = []; L = 0; vs = []; n = seg
        rm = max(p[0] for p in prof); reps = max(1, round(TAU * rm * 24 / 32)) * 32
        for i, (r, h) in enumerate(prof):
            if i: L += math.hypot(r - prof[i - 1][0], h - prof[i - 1][1])
            row = []
            for a in range(n):
                an = TAU * a / n + phase; w = math.cos(lobes * (an - phase)) if lobes else 0; q = r * (1 + amp * w) * (1 + s.r.uniform(-jitter, jitter)); row.append(bm.verts.new((x + math.sin(an) * q, y + h - drop * max(0, w) * (r / rm), z + math.cos(an) * q * sq)))
            rows.append(row); vs.append(L * 24)
        for i in range(len(rows) - 1):
            for a in range(n):
                b = (a + 1) % n; f = bm.faces.new((rows[i][a], rows[i + 1][a], rows[i + 1][b], rows[i][b])); u0, u1 = a / n * reps, (a + 1) / n * reps
                for l, q in zip(f.loops, ((u0, vs[i]), (u0, vs[i + 1]), (u1, vs[i + 1]), (u1, vs[i]))): l[uv].uv = q
        for row, flip in ((rows[0], 0), (rows[-1], 1)):
            f = bm.faces.new(row[::-1] if flip else row)
            for l in f.loops: l[uv].uv = ((l.vert.co.x - x) * 24 + 16, (l.vert.co.z - z) * 24 + 16)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); return s.add(bm, t, c, cb, smooth=smooth, **k)
    def blob(s, x, y, z, rx, ry, rz, t, c, cb=None, sub=2, jitter=.06, flat=False, **k):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
        for v in bm.verts: q = 1 + s.r.uniform(-jitter, jitter); v.co = Vector((x + v.co.x * rx * q, y + v.co.y * ry * q, z + v.co.z * rz * q))
        return s.add(bm, t, c, cb, smooth=not flat, **k)
    def hull(s, pts, t, c, cb=None, bevel=.03, smooth=False, **k):
        bm = bmesh.new(); [bm.verts.new(p) for p in pts]; res = bmesh.ops.convex_hull(bm, input=bm.verts[:]); loose = [v for v in bm.verts if not v.link_faces]; bmesh.ops.delete(bm, geom=loose, context='VERTS')
        bmesh.ops.dissolve_limit(bm, angle_limit=.03, verts=bm.verts[:], edges=bm.edges[:])
        if bevel: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=1, affect='EDGES', profile=.5)
        return s.add(bm, t, c, cb, smooth=smooth, **k)
    def tube(s, pts, rad, t, c, cb=None, seg=6, **k):
        """Round limb through points; rad is one radius or one per point."""
        bm = bmesh.new(); rad = rad if isinstance(rad, (list, tuple)) else [rad] * len(pts); P = [Vector(p) for p in pts]; rows = []
        for i, p in enumerate(P):
            d = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); a = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); b = d.cross(a)
            rows.append([bm.verts.new(p + (a * math.cos(TAU * j / seg) + b * math.sin(TAU * j / seg)) * rad[i]) for j in range(seg)])
        for q, w in zip(rows, rows[1:]):
            for j in range(seg): bm.faces.new((q[j], q[(j + 1) % seg], w[(j + 1) % seg], w[j]))
        bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return s.add(bm, t, c, cb, smooth=True, **k)
    def quad(s, a, b, c, d, t, col, cb=None, tw=32, th=32, **k):
        """Flat card: corners top-left, top-right, bottom-right, bottom-left; texture stretched tw x th."""
        bm = bmesh.new(); uv = bm.loops.layers.uv.new(); f = bm.faces.new([bm.verts.new(p) for p in (d, c, b, a)])
        for l, q in zip(f.loops, ((0, th), (tw, th), (tw, 0), (0, 0))): l[uv].uv = (min(q[0], tw - .01), min(q[1], th - .01))
        return s.add(bm, t, col, cb, **k)
    def front(s, x, y, z, w, h, t, c='#ffffff', cb=None, **k): return s.quad((x - w / 2, y + h, z), (x + w / 2, y + h, z), (x + w / 2, y, z), (x - w / 2, y, z), t, c, cb, **k)
    def gable(s, x, y, z, w, h, d, c, cb=None, t='shingle', over=.16, wall=None):
        """Roof with its ridge along x; each slope is a thick bevelled slab."""
        W, D = w / 2 + over, d / 2 + over; drop = h * over / (d / 2)
        if wall: s.hull([(x + sx * w / 2, y, z + sz * d / 2) for sx in (-1, 1) for sz in (-1, 1)] + [(x + sx * w / 2, y + h - .05, z) for sx in (-1, 1)], *wall, bevel=0)
        for sz in (-1, 1):
            bm = bmesh.new(); uv = bm.loops.layers.uv.new(); th = .11; L = math.hypot(D, h + drop)
            A = [(x - W, y + h, z), (x + W, y + h, z), (x + W, y - drop, z + sz * D), (x - W, y - drop, z + sz * D)]; B = [(p[0], p[1] + th, p[2]) for p in A]; va, vb = [bm.verts.new(p) for p in A], [bm.verts.new(p) for p in B]
            faces = [vb, va[::-1]] + [[va[i], va[(i + 1) % 4], vb[(i + 1) % 4], vb[i]] for i in range(4)]
            for fi, fv in enumerate(faces):
                f = bm.faces.new(fv)
                for l in f.loops: q = l.vert.co; l[uv].uv = ((q.x - x) * 24, math.hypot(q.z - z, (y + h) - min(q.y, y + h)) * 24) if fi < 2 else ((q.x + q.z) * 24, 8)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); s.add(bm, t, c, cb)
        s.box(x, y + h + .02, z, W * 2 + .04, .13, .2, 'plain', c, cb, bevel=.04); return s

def bake(m, ground=True):
    """Sun + sky light with ray-traced shadow and occlusion at every vertex."""
    vs, fs = [], []
    for tid, tri in m.tris:
        if TILES_BY_ID[tid] in ('grass', 'tips', 'frond'): continue
        b = len(vs); vs += [p[0] for p in tri]; fs.append((b, b + 1, b + 2))
    if ground: b = len(vs); vs += [Vector(p) for p in ((-20, 0, -20), (20, 0, -20), (20, 0, 20), (-20, 0, 20))]; fs.append((b, b + 1, b + 2, b + 3))
    tree = BVHTree.FromPolygons(vs, fs) if fs else None; rr = random.Random(3); dirs = []
    while len(dirs) < 26:
        v = Vector((rr.uniform(-1, 1), rr.uniform(-1, 1), rr.uniform(-1, 1)))
        if .1 < v.length < 1: dirs.append(v.normalized())
    cache = {}; buf = bytearray()
    for tid, tri in m.tris:
        cen = (tri[0][0] + tri[1][0] + tri[2][0]) / 3
        for p, n, u, v, c, sway, glow, aok in tri:
            key = (round(p.x, 3), round(p.y, 3), round(p.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key not in cache:
                o = p.lerp(cen, .1) + n * .05; occ = 0; sh = 1
                if tree:
                    for d in dirs:
                        q = d if d.dot(n) > 0 else -d
                        if tree.ray_cast(o, q, .6)[0]: occ += q.dot(n) * 2
                    if tree.ray_cast(o, SUN, 6)[0]: sh = .55
                cache[key] = (max(0, 1 - occ / len(dirs)), sh)
            ao, sh = cache[key]; ao = 1 - (1 - ao) * .42 * aok; lit = max(0, min(1, n.dot(SUN) * .8 + .34)) * (1 - (1 - sh) * aok); k = mix((.72, .78, .95), (1.14, 1.11, 1.04), lit); k = mix(tuple(q * ao for q in k), (1.12, 1.1, 1.05), glow)
            buf += struct.pack('<6h4B', *[max(-32767, min(32767, round(q * 512))) for q in p], tid, *[max(-32767, min(32767, round(q * 8))) for q in (u, v)], *[max(0, min(255, int(a * b))) for a, b in zip(c, k)], int(max(0, min(1, sway)) * 255))
    return bytes(buf)

MODELS = {}
def model(*names):
    def deco(fn):
        for i, n in enumerate(names): MODELS[n] = (fn, i)
        return fn
    return deco
exec(compile((ROOT / 'tools/props3d.py').read_text(), 'props3d.py', 'exec'))

if __name__ == '__main__':
    TILES_BY_ID = {i: n for n, (i, _) in TILES.items()}; only = sys.argv[1].split(',') if len(sys.argv) > 1 else None; out = []; total = 0
    for name, (fn, i) in MODELS.items():
        if only and name not in only: continue
        m = Model(hash(name) % 1 + sum(map(ord, name))); m.fine = .75 if name[:2] == 'm_' or name in ('lab', 'shop', 'lodge') else 0; fn(m, i); b = bake(m); total += len(b); out.append(f" {name}: '{base64.b64encode(b).decode()}'"); print(f'{name}:{len(m.tris)}', end=' ')
    if only:  # keep every other model as it was
        import re; old = dict(re.findall(r" (\w+): '([A-Za-z0-9+/=]*)'", (ROOT / 'js/models.js').read_text().split('MODELS3D', 1)[1])); new = dict(re.findall(r" (\w+): '([A-Za-z0-9+/=]*)'", ','.join(out))); out = [f" {k}: '{d}'" for k, d in {**old, **new}.items()]
    bio = io.BytesIO(); atlas().save(bio, 'PNG', optimize=True)
    (ROOT / 'js/models.js').write_text("'use strict';\n// Generated by tools/build_models.py (Blender). Do not edit by hand.\nconst ATLAS3D = 'data:image/png;base64," + base64.b64encode(bio.getvalue()).decode() + "';\nconst TILE3D = " + str({n: i for n, (i, _) in TILES.items()}) + ";\nconst MODELS3D = {\n" + ',\n'.join(out) + '\n};\n')
    print('\ntotal KB', total // 1024)
