# The prop catalogue, run by build_models.py. Each function models one prop around the origin.
TRUNK, WOOD, INK_ = '#8a5f45', '#b07d52', '#2a1a2e'

def canopy(m, x, y, z, tiers, hi, mid, lo, tile='leaf', lobes=7, amp=.13, seg=14, sway=.5):
    """Stacked scalloped bells, lightest on top: the layered storybook tree."""
    n = len(tiers)
    for i, (r, h) in enumerate(tiers):
        t = i / max(1, n - 1); top = '#%02x%02x%02x' % tuple(int(v) for v in (mix(rgb(mid), rgb(hi), (t - .5) * 2) if t > .5 else mix(rgb(lo), rgb(mid), t * 2))); th = (tiers[i + 1][1] - h if i < n - 1 else r * .8) + .22
        prof = [(r * .1, th), (r * .5, th * .88), (r * .86, th * .5), (r, th * .12), (r * .8, -.06)]
        m.at(x, y + h, z).lathe(prof, tile, top, '#%02x%02x%02x' % tuple(int(v * .8) for v in rgb(lo if i < n / 2 else mid)), seg=seg, lobes=lobes, amp=amp, drop=.13, phase=i * math.pi / lobes, jitter=.025, sway=sway, ao=.6)
def trunk(m, h, r, c=TRUNK, x=0, z=0): m.lathe([(r * .8, h), (r, h * .5), (r * 1.15, .16), (r * 1.9, 0)], 'bark', c, '#6a4838', seg=7, x=x, z=z, lobes=3, amp=.15)

GREENS = ('#7be487', '#2fb47c', '#1b8a78')
@model('tree', 'tree2')
def _(m, v): trunk(m, .7, .17); canopy(m, 0, .5, 0, ((.78, 0), (.74, .42), (.6, .86), (.4, 1.26)) if not v else ((.84, 0), (.7, .46), (.46, .95)), *GREENS)
@model('bushy')
def _(m, v):
    for x, z, r in ((-.26, .05, .36), (.27, .08, .34), (0, -.1, .44)): m.lathe([(.05, r * 1.5), (r * .6, r * 1.3), (r, r * .6), (r * .95, 0)], 'leaf', '#8fe890', '#22906f', seg=10, lobes=5, amp=.1, x=x, z=z, sway=.15)
@model('blossom', 'blossom2')
def _(m, v):
    trunk(m, .75, .15, '#8f6252'); canopy(m, 0, .55, 0, ((.8, 0), (.72, .42), (.48, .86)), '#ffe4e4', '#ffb4c4', '#e887ac')
    for i in range(16): a, h = m.r.uniform(0, TAU), m.r.uniform(.7, 1.7); q = .82 - (h - .7) * .42; m.blob(math.sin(a) * q, h, math.cos(a) * q, .06, .05, .06, 'plain', '#fff4f0', sub=1)
def pine(m, hi, mid, lo, tr, snow=None, k=1, tile='needle'):
    trunk(m, .6, .14, tr)
    T = ((.82, 0), (.68, .46), (.52, .92), (.34, 1.36))
    for i, (r, h) in enumerate(T):
        c = (lo, mid, mid, hi)[i]; m.at(0, .42 + h, 0, k).lathe([(.02, .82), (r * .42, .5), (r * .8, .16), (r, 0), (r * .4, .07)], tile, c, lo, seg=16, lobes=8, amp=.16, drop=.14, phase=i * .4, sway=.35, ao=.6)
        if snow: m.at(0, .47 + h, 0, k).lathe([(.02, .83), (r * .36, .52), (r * .68, .24), (r * .5, .3)], 'snow', snow, '#d6e6f0', seg=16, lobes=8, amp=.22, drop=.1, phase=i * .4, sway=.35)
@model('mosspine')
def _(m, v): pine(m, '#8fdc6c', '#3aa468', '#20776a', TRUNK)
@model('nightpine')
def _(m, v):
    pine(m, '#6f9fe0', '#3f66b0', '#2c4488', '#5e4c68')
    for i in range(5): a = i * TAU / 5; m.at(0, 2.62, 0, 1, 0, a).hull([(-.05, 0, -.04), (.05, 0, -.04), (-.05, 0, .04), (.05, 0, .04), (0, .2, 0)], 'plain', '#ffe27a', bevel=0, glow=.8)
@model('snowpine')
def _(m, v): pine(m, '#8fc8b8', '#4f9c98', '#37777f', '#7a5a4e', '#ffffff')
@model('oldtree')
def _(m, v):
    m.lathe([(.26, 1.2), (.24, .7), (.32, .25), (.62, 0)], 'bark', '#8d6a50', '#5d4438', seg=10, lobes=5, amp=.16); m.blob(0, .62, .25, .11, .17, .05, 'plain', INK_, jitter=0)
    for s in (-1, 1): m.tube([(0, .9, 0), (s * .45, 1.25, .05), (s * .72, 1.3, .1)], [.13, .09, .05], 'bark', '#8d6a50')
    canopy(m, 0, 1.0, 0, ((.98, 0), (.86, .4), (.56, .82)), '#b4dc6c', '#62a04e', '#35705a', lobes=8, seg=16)
    for i in range(9): a = i * TAU / 9 + .2; m.quad(*[(math.sin(a) * q + w * math.cos(a), h, math.cos(a) * q - w * math.sin(a)) for q, w, h in ((.9, -.13, 1.05), (.9, .13, 1.05), (.96, .1, .62), (.96, -.1, .62))], 'frond', '#7cb257', '#4a8452', sway=-.0)
@model('coffeetree')
def _(m, v):
    trunk(m, .6, .13); canopy(m, 0, .42, 0, ((.66, 0), (.62, .4), (.42, .8)), '#8fcf6a', '#4b9a56', '#2c6d58')
    for i in range(18): a, h = m.r.uniform(0, TAU), m.r.uniform(.5, 1.25); q = .72 - (h - .5) * .3; m.blob(math.sin(a) * q, h, math.cos(a) * q, .07, .07, .07, 'plain', m.r.choice(('#e0453f', '#f07a42')), sub=1, jitter=0)
@model('palm')
def _(m, v):
    m.tube([(0, 0, 0), (.06, .5, 0), (.02, 1.05, 0), (-.1, 1.65, 0)], [.17, .12, .1, .09], 'bark', '#c89a66', '#9a6f4c', seg=7)
    for i in range(9):
        a = i * TAU / 9 + .3; dx, dz = math.sin(a), math.cos(a); sx, sz = math.cos(a) * .24, -math.sin(a) * .24; p = [(-.1 + dx * q, 1.65 + h, dz * q) for q, h in ((.05, 0), (.52, .2), (1.0, -.22))]
        for (A, B), c in zip(((p[0], p[1]), (p[1], p[2])), ('#7ddc86', '#2fa47a')): m.quad(*[(P[0] + s * sx, P[1] - .05 * abs(s), P[2] + s * sz) for P, s in ((A, -1), (A, 1), (B, 1), (B, -1))], 'frond', c, '#2b9a74', th=16 if c[1] == '7' else 32, sway=.3)
    for s in (-1, 1): m.blob(-.1 + s * .1, 1.55, .1, .09, .1, .09, 'bark', '#8a5a44', sub=1)
@model('puff')
def _(m, v):
    m.lathe([(.1, .95), (.12, .4), (.24, 0)], 'bark', '#e0b0a4', '#a87c84', seg=8)
    for x, y, z, r in ((0, 1.45, 0, .5), (-.46, 1.12, .06, .36), (.46, 1.15, .04, .36), (0, 1.02, .22, .36)): m.blob(x, y, z, r, r, r, 'plain', '#ffd6dc', '#e08aa8', sub=2, jitter=0, sway=.3); m.blob(x - r * .35, y + r * .45, z + r * .68, r * .2, r * .13, r * .06, 'plain', '#ffffff', jitter=0, glow=.9, sub=1)
@model('giantflower')
def _(m, v):
    m.tube([(0, 0, 0), (.05, .6, 0), (0, 1.3, 0)], [.08, .06, .06], 'plain', '#4fc07a', '#2b8f6c')
    for s in (-1, 1): m.quad((0, .25, 0), (s * .1, .55, 0), (s * .72, .62, .15), (s * .5, .25, .2), 'frond', '#5fd088', '#2f9a74', sway=.1)
    f = m.at(0, 1.45, .1, 1, 0, 0, .75)
    for i in range(8): a = i * TAU / 8; f.at(math.cos(a) * .42, 0, math.sin(a) * .42, 1, -a).blob(0, 0, 0, .3, .07, .17, 'petal', '#ff8578', '#d6505e', jitter=0)
    f.blob(0, .06, 0, .2, .12, .2, 'bumps', '#ffe9b0', jitter=0); f.blob(0, .15, 0, .08, .06, .08, 'plain', INK_, sub=1, jitter=0)

def boulder(m, c, cb, sx=.55, sy=.62, n=18, t='rock', x=0, z=0, bevel=.05):
    pts = []
    for _ in range(n): a, h = m.r.uniform(0, TAU), m.r.random(); q = math.sqrt(1 - h * h * .85); pts.append((x + math.sin(a) * sx * q, h * sy, z + math.cos(a) * sx * .85 * q))
    pts += [(x + math.sin(i) * sx, 0, z + math.cos(i) * sx * .85) for i in range(7)]; m.hull(pts, t, c, cb, bevel=bevel)
@model('moonrock')
def _(m, v):
    boulder(m, '#b4bce0', '#6a6f98', .56, .74, t='stone')
    for x, y, z, r in ((-.16, .46, .4, .09), (.2, .3, .46, .07), (.05, .72, .12, .1)): m.blob(x, y, z, r, r * .7, r * .6, 'plain', '#6a709c', sub=1, jitter=0)
@model('crystal')
def _(m, v):
    for x, z, h, r, a, c, cb in ((0, 0, 1.3, .2, .05, '#c4ecff', '#4f86d8'), (-.28, .1, .8, .15, .35, '#d8c8ff', '#7a62c8'), (.3, .06, .95, .16, -.3, '#bfe0ff', '#5a72cc'), (.08, .26, .5, .11, -.12, '#e0d6ff', '#8a70d0')):
        m.at(x, 0, z, 1, 0, a).lathe([(.01, h), (r, h * .76), (r * .78, 0)], 'crystal', c, cb, seg=6, smooth=False, glow=.25)
@model('peak')
def _(m, v):
    boulder(m, '#9aa4b8', '#6c7288', .7, 1.0, 20); P = [(-.1, 1.95, 0)]
    m.hull([(-.55, .3, .35), (.55, .25, .35), (.5, .3, -.4), (-.5, .3, -.4), (-.1, 1.75, 0), (.18, 1.35, .05)], 'rock', '#aab4c6', '#767c92')
    m.hull([(-.1, 1.85, 0), (-.34, 1.2, .2), (-.12, 1.0, .3), (.1, 1.16, .26), (.3, .98, .2), (.36, 1.1, -.1), (-.3, 1.2, -.2)], 'snow', '#ffffff', '#dbe8f4')
@model('bones')
def _(m, v):
    m.tube([(-.55, .1, 0), (0, .14, .02), (.55, .08, 0)], .05, 'plain', '#f6ead0', '#d8c6a8')
    for i in range(5):
        x = -.4 + i * .2
        for s in (-1, 1): h = .5 - abs(i - 2) * .07; m.tube([(x, .12, 0), (x + .02, h * .8, s * .26), (x + .06, h, s * .08)], [.04, .035, .02], 'plain', '#fff6e0', '#d8c6a8', seg=5)
def spire(m, h, r, glow=True):
    m.hull([(math.sin(i * TAU / 7) * r, 0, math.cos(i * TAU / 7) * r * .9) for i in range(7)] + [(math.sin(i * 1.5 + .4) * r * .55, h * .55, math.cos(i * 1.5 + .4) * r * .5) for i in range(4)] + [(.06, h, 0), (-.05, h * .93, .05)], 'lava' if glow else 'rock', '#8a5f74', '#4a2c44', bevel=.04)
@model('spire')
def _(m, v): spire(m, 1.9, .5); m.at(.38, 0, .18); spire(m.at(.4, 0, .15), .75, .24)
@model('spire2')
def _(m, v): spire(m, 1.2, .62); spire(m.at(-.4, 0, .2), .7, .28, False)
@model('emberbush')
def _(m, v):
    for x, z, r in ((-.24, .05, .34), (.25, .08, .32), (0, -.08, .42)): m.lathe([(.04, r * 1.7), (r * .55, r * 1.3), (r, r * .6), (r * .9, 0)], 'leaf', '#ffc24e', '#a8323c', seg=10, lobes=5, amp=.16, drop=.06, x=x, z=z, sway=.25, glow=.2)
@model('hedge')
def _(m, v):
    m.box(0, 0, 0, 1.04, .95, .8, 'leaf', '#84d878', '#2b8458', bevel=.1); m.box(0, .92, 0, 1.0, .14, .74, 'leaf', '#b6f09a', '#6cc470', bevel=.06)
@model('topiary')
def _(m, v):
    m.lathe([(.32, .34), (.36, .3), (.24, 0)], 'stone', '#e08a64', '#a85a48', seg=10); m.tube([(0, .3, 0), (0, 1.3, 0)], .05, 'bark', WOOD)
    for y, r in ((.78, .42), (1.36, .28)): m.blob(0, y, 0, r, r, r, 'leaf', '#9ae888', '#2f8a5c', sub=3, jitter=.03)
@model('rampart')
def _(m, v):
    m.box(0, 0, 0, 1.06, 1.35, .72, 'brick', '#d6d0cc', '#978f9c')
    for x in (-.38, .05, .46): m.box(x - .04, 1.3, 0, .28, .3, .76, 'stone', '#ece6de', '#c2bab8')
    m.front(0, .55, .365, .18, .4, 'plain', INK_)
@model('banner')
def _(m, v):
    m.lathe([(.2, .1), (.24, 0)], 'stone', '#b8b0ac', seg=8); m.tube([(0, 0, 0), (0, 1.95, 0)], .04, 'gold', '#f0c65e', '#a8782e'); m.blob(0, 1.98, 0, .08, .1, .08, 'gold', '#ffe08a', sub=1); m.tube([(-.34, 1.75, .04), (.34, 1.75, .04)], .03, 'gold', '#f0c65e')
    m.hull([(-.3, 1.75, .05), (.3, 1.75, .05), (.3, .85, .08), (-.3, .85, .08), (0, .68, .08), (-.3, 1.75, .09), (.3, 1.75, .09), (0, .68, .11)], 'fabric', '#dc4f5c', '#a8303f', bevel=0, sway=-.15); m.front(0, 1.16, .125, .3, .24, 'gold', '#ffd76a')
@model('column')
def _(m, v):
    m.box(0, 0, 0, .76, .2, .76, 'stone', '#f4e6c8', '#c6ae88'); m.lathe([(.25, 1.5), (.27, .8), (.3, .2)], 'marble', '#fff8e6', '#d8c49c', seg=12); m.lathe([(.36, 1.62), (.26, 1.46)], 'stone', '#fff4d8', seg=12); m.box(0, 1.6, 0, .8, .18, .8, 'stone', '#fffaea', '#dcc8a0')
@model('shelf')
def _(m, v):
    m.box(0, 0, 0, 1.06, 1.85, .5, 'plank', '#b0714e', '#7a4838'); m.quad((-.45, 1.72, .262), (.45, 1.72, .262), (.45, .12, .262), (-.45, .12, .262), 'books', '#ffffff', tw=22, th=38, ao=.5); m.box(0, 1.83, 0, 1.14, .1, .58, 'plank', '#d2905e')
@model('books')
def _(m, v):
    for i, (c, w, a) in enumerate((('#d25a5c', .74, .1), ('#5a86b8', .64, -.14), ('#f0bc58', .68, .2), ('#8a6cba', .5, -.1))): q = m.at(0, i * .18, 0, 1, a); q.box(0, 0, 0, w, .17, w * .72, 'plain', c, bevel=.03); q.box(.03, .035, .02, w * .97, .1, w * .72, 'page', '#fff8e4', bevel=0)

def awning(m, x, y, z, w, d, drop=.3, t='stripe', c='#ffffff'):
    m.quad((x - w / 2, y, z - d / 2), (x + w / 2, y, z - d / 2), (x + w / 2, y - drop, z + d / 2), (x - w / 2, y - drop, z + d / 2), t, c, tw=round(w * 24 / 8) * 8, th=30); m.quad((x - w / 2, y - drop, z + d / 2), (x + w / 2, y - drop, z + d / 2), (x + w / 2, y - drop - .2, z + d / 2 + .02), (x - w / 2, y - drop - .2, z + d / 2 + .02), 'awning', c, '#d8c8d0', tw=round(w * 24 / 8) * 8)
@model('stall')
def _(m, v):
    for x in (-.52, .52): m.box(x, 0, .3, .07, 1.3, .07, 'plank', WOOD); m.box(x, 0, -.3, .07, 1.6, .07, 'plank', WOOD)
    m.box(0, 0, .12, 1.14, .5, .5, 'plank', '#d0905c', '#98604a'); m.box(0, 0, -.34, 1.1, 1.4, .08, 'fabric', '#8a3f5c', '#5a2a48', bevel=0); awning(m, 0, 1.68, .08, 1.34, 1.05)
    for i in range(6): m.blob(-.4 + i * .16, .56, .2 + (i % 2) * .1, .09, .09, .09, 'plain', ('#ff9a4e', '#4fb0c8', '#c8dc5a')[i // 2], sub=1, jitter=0)
def paperlantern(m, x, y, z, c, r=.17): m.at(x, y, z).lathe([(r * .5, r * 1.3), (r, r * .6), (r * 1.06, 0), (r, -r * .6), (r * .5, -r * 1.3)], 'fabric', c, seg=10, glow=.65); m.lathe([(r * .55, .05), (r * .55, 0)], 'gold', '#ffe08a', x=x, y=y + r * 1.25, z=z, seg=8); m.tube([(x, y - r * 1.3, z), (x, y - r * 2, z)], .025, 'gold', '#ffd76a', seg=4)
@model('lantern')
def _(m, v): m.lathe([(.2, .1), (.24, 0)], 'stone', '#b09488', seg=8); m.tube([(0, 0, 0), (0, 1.85, 0)], .055, 'bark', '#a05c48', '#6e3a3c'); m.tube([(-.46, 1.68, 0), (0, 1.78, 0), (.46, 1.68, 0)], .045, 'bark', '#a05c48'); paperlantern(m, -.4, 1.34, 0, '#ff6a50'); paperlantern(m, .4, 1.34, 0, '#ffb24a')
@model('pots')
def _(m, v):
    m.lathe([(.16, .62), (.18, .56), (.12, .48), (.3, .3), (.28, .12), (.16, 0)], 'plain', '#f0906a', '#a8503f', seg=12, x=-.2); m.lathe([(.14, .42), (.1, .36), (.24, .2), (.2, .06), (.12, 0)], 'plain', '#68c4d8', '#33748e', seg=12, x=.3, z=.14); m.lathe([(.298, .34), (.302, .28)], 'plain', '#fff0cc', seg=12, x=-.2)
@model('drum')
def _(m, v):
    m.lathe([(.42, .56), (.48, .3), (.4, 0)], 'fabric', '#e2545e', '#98303f', seg=14); m.lathe([(.38, .62), (.43, .56)], 'plain', '#fff4d8', seg=14); m.lathe([(.445, .58), (.445, .52)], 'gold', '#ffd76a', seg=14); m.lathe([(.43, .08), (.43, .02)], 'gold', '#ffd76a', seg=14)
    for s in (-1, 1): m.tube([(s * .1, .64, .1), (s * .32, .7, -.14)], .025, 'plain', WOOD, seg=5)
def gear(m, r, th, c, cb, teeth=8):
    m.at(0, 0, 0, 1, 0, 0, math.pi / 2).lathe([(r * .8, th / 2), (r * .8, -th / 2)], 'metal', c, cb, seg=16, smooth=False)
    for i in range(teeth): a = i * TAU / teeth; m.at(math.cos(a) * r * .88, math.sin(a) * r * .88, 0, 1, 0, a).box(0, -r * .14, 0, r * .3, r * .28, th, 'plain', c, cb, bevel=.02)
    m.at(0, 0, th / 2).at(0, 0, 0, 1, 0, 0, math.pi / 2).lathe([(r * .26, .04), (r * .3, -.02)], 'plain', '#4f4650', seg=10)
@model('gear')
def _(m, v): gear(m.at(0, .42, 0, 1, .4, 0, -.25), .48, .14, '#f2cf82', '#b08748')
@model('scrap')
def _(m, v):
    boulder(m, '#9a8684', '#6a585e', .62, .42, t='metal'); m.at(-.2, .3, .12, 1, .5, .3).box(0, 0, 0, .5, .3, .36, 'metal', '#dc8a5a', '#9a5440'); m.at(.24, .25, .05, 1, -.4, -.4).box(0, 0, 0, .44, .44, .3, 'metal', '#a8b4c4', '#6a7488'); gear(m.at(.05, .68, .16, 1, .2, .2), .26, .09, '#f0c870', '#a87c42'); m.tube([(-.4, .1, .3), (-.1, .5, .3), (.1, .85, .1)], .05, 'metal', '#8c98a8')
@model('pipes')
def _(m, v):
    m.tube([(-.3, 0, 0), (-.3, 1.2, 0), (-.18, 1.36, 0), (.1, 1.36, 0)], .15, 'metal', '#ee9e6a', '#a85c42', seg=9); m.tube([(.3, 0, 0), (.3, 1.85, 0)], .17, 'metal', '#c4d0dc', '#7c879c', seg=9); m.lathe([(.22, 1.95), (.22, 1.8)], 'metal', '#a8b4c4', x=.3, seg=9)
    for x, y in ((-.3, .5), (.3, .9), (.3, .3), (.3, 1.36)): m.lathe([(.21, y + .09), (.21, y)], 'metal', '#8a7a80', x=x, seg=9)
    gear(m.at(.3, .66, .2), .17, .05, '#e0505a', '#a8343f', 6)
@model('barrel')
def _(m, v):
    m.lathe([(.3, .8), (.38, .56), (.38, .24), (.3, 0)], 'bark', '#d09a66', '#8f5f44', seg=12); m.lathe([(.27, .805), (.29, .79)], 'rings', '#dcae7c', seg=12)
    for y in (.16, .56): m.lathe([(.39, y + .08), (.395, y)], 'plain', '#7c8698', '#5a6274', seg=12)
def crate(m, x, y, z, w, c, cb, ry=0):
    q = m.at(x, y, z, 1, ry); q.box(0, 0, 0, w, w, w, 'plain', c, cb, bevel=.03); h = w / 2 + .004; i = w * .48
    q.quad((-i, w * .97, h), (i, w * .97, h), (i, w * .03, h), (-i, w * .03, h), 'crate', c, cb, ao=.4)
    for s in (-1, 1): q.quad((s * h, w * .97, s * i), (s * h, w * .97, -s * i), (s * h, w * .03, -s * i), (s * h, w * .03, s * i), 'crate', c, cb, ao=.4)
    q.quad((-i, w + .004, -i), (i, w + .004, -i), (i, w + .004, i), (-i, w + .004, i), 'crate', c, ao=.3)
@model('crates')
def _(m, v): crate(m, -.12, 0, 0, .72, '#f0c084', '#c48c56'); crate(m, .0, .72, 0, .56, '#fad09a', '#d09a64', .3); crate(m, .42, 0, .26, .34, '#e8b478', '#bc8450', -.2)
@model('streetlamp')
def _(m, v):
    m.lathe([(.07, .5), (.1, .2), (.22, .12), (.24, 0)], 'plain', '#5f6a8a', '#3a3f58', seg=8); m.tube([(0, .4, 0), (0, 1.6, 0)], .045, 'plain', '#6a7698', '#454c6a'); m.lathe([(.19, 2.02), (.12, 1.62)], 'plain', '#ffe9a0', '#ffc95a', seg=6, smooth=False, glow=.95); m.lathe([(.04, 2.26), (.1, 2.14), (.25, 2.0)], 'plain', '#6a7698', '#454c6a', seg=6, smooth=False); m.lathe([(.15, 1.64), (.1, 1.56)], 'plain', '#5f6a8a', seg=6)
@model('mushroom')
def _(m, v):
    for x, z, k in ((-.06, 0, 1), (.36, .2, .5)):
        q = m.at(x, 0, z, k); q.lathe([(.13, .5), (.12, .25), (.19, 0)], 'plain', '#fff0d4', '#d8b898', seg=10); q.lathe([(.04, .9), (.26, .82), (.42, .6), (.46, .42), (.3, .42), (.12, .5)], 'plain', '#f0605a', '#b83a48', seg=14)
        for i in range(7): a, h = i * TAU / 6, (.66 if i < 6 else .9); e = .41 if i < 6 else 0; q.blob(math.sin(a) * e, h, math.cos(a) * e, .08, .06, .08, 'plain', '#fffaf0', sub=1, jitter=0)
@model('stump')
def _(m, v): m.lathe([(.36, .5), (.38, .2), (.56, 0)], 'bark', '#a87c5a', '#6a4a3a', seg=12, lobes=5, amp=.1); m.lathe([(.33, .515), (.36, .5)], 'rings', '#f0cc98', seg=12); m.blob(.3, .3, .26, .12, .05, .1, 'plain', '#f0a050', sub=1)
@model('fern')
def _(m, v):
    for i in range(10):
        a = i * TAU / 10 + (i % 2) * .1; q = .62 if i % 2 else .44; h = .42 if i % 2 else .62; dx, dz = math.sin(a), math.cos(a); sx, sz = dz * .15, -dx * .15; m.quad((dx * .04 - sx * .6, .05, dz * .04 - sz * .6), (dx * .04 + sx * .6, .05, dz * .04 + sz * .6), (dx * q + sx, h, dz * q + sz), (dx * q - sx, h, dz * q - sz), 'frond', '#86e48c', '#2c9a72', sway=.3)
def flowers(m, cols, tall=.34, n=9):
    for i in range(n):
        x, z = m.r.uniform(-.42, .42), m.r.uniform(-.32, .36); h = tall * m.r.uniform(.75, 1.2); m.tube([(x, 0, z), (x, h, z)], .018, 'plain', '#4fb46a', seg=3, sway=.3); m.quad((x - .1, h * .55, z + .01), (x + .1, h * .55, z + .01), (x + .07, .02, z + .02), (x - .07, .02, z + .02), 'frond', '#6ccc70', '#3a9a66')
        c = cols[i % len(cols)]; f = m.at(x, h, z, 1, 0, 0, .7)
        f.lathe([(.005, .05), (.1, .015)], 'plain', c, seg=10, lobes=5, amp=.3, smooth=False); f.lathe([(.005, .07), (.035, .05)], 'plain', '#ffd34e' if c != '#ffd862' else '#e8863e', seg=5)
@model('daisies')
def _(m, v): flowers(m, ('#ffffff', '#fff6e0', '#ffd862'))
@model('tulips')
def _(m, v): flowers(m, ('#ff7f88', '#ffb0b8', '#ffb45e', '#ffffff'), .42, 10)
@model('geyser')
def _(m, v):
    m.lathe([(.16, .5), (.28, .36), (.4, .16), (.58, 0)], 'rock', '#f2cfc8', '#b0828c', seg=12, lobes=4, amp=.06, jitter=.04); m.lathe([(.14, 1.2), (.11, .7), (.13, .46)], 'crystal', '#e8fbff', '#8fd6e8', seg=8, glow=.5, sway=.2)
    for x, y, z, r in ((0, 1.38, 0, .26), (-.24, 1.2, .05, .17), (.24, 1.24, .04, .18), (.06, 1.14, .2, .14)): m.blob(x, y, z, r, r * .9, r, 'plain', '#ffffff', '#b4e6f2', jitter=.03, glow=.35, sway=.4)
@model('towels')
def _(m, v):
    m.box(0, 0, 0, .84, .26, .5, 'plank', WOOD)
    for i, c in enumerate(('#fffaf0', '#f5a3b4', '#9fe0ea')): m.box(0, .26 + i * .17, 0, .72 - i * .04, .17, .44, 'fabric', c, bevel=.06)
def coral(m, hi, lo):
    def br(p, a, t, l, r, d):
        q = (p[0] + math.sin(a) * l, p[1] + math.cos(a) * l * .95, p[2] + t * l); m.tube([p, q], [r, r * .78], 'bumps', hi, lo, seg=6)
        if d: br(q, a - .5, t + .2, l * .76, r * .76, d - 1); br(q, a + .48, t - .15, l * .74, r * .76, d - 1)
        else: m.blob(*q, r * 1.25, r * 1.25, r * 1.25, 'plain', '#fff0e8', hi, sub=1, jitter=0)
    br((0, 0, 0), .05, 0, .5, .13, 3); br((-.12, 0, .1), -.7, .2, .34, .09, 1); br((.1, 0, .1), .75, .2, .3, .09, 1); m.lathe([(.2, .14), (.42, 0)], 'bumps', hi, lo, seg=9)
@model('coral')
def _(m, v): coral(m, '#ff9a94', '#c04a6e')
@model('coral2')
def _(m, v): coral(m, '#ffd488', '#c87a44')
@model('shell')
def _(m, v):
    f = m.at(0, .08, 0, 1, 0, 0, -.5)
    for i in range(7): a = (i - 3) * .36; f.at(0, 0, 0, 1, 0, -a).hull([(-.02, 0, -.03), (.02, 0, -.03), (-.13, .56, 0), (.13, .56, 0), (0, .62, .02), (-.1, .5, .1), (.1, .5, .1), (0, 0, .05)], 'plain', '#ffe2d2', '#e88a92', bevel=.015)
@model('sacks')
def _(m, v):
    for x, y, z in ((-.32, 0, .05), (.34, 0, .08), (.02, .46, 0)):
        m.at(x, y, z).lathe([(.1, .68), (.07, .58), (.2, .5), (.34, .28), (.3, .06), (.2, 0)], 'fabric', '#f2d8a8', '#b08a5e', seg=10, jitter=.03); m.blob(x, y + .28, z + .32, .09, .11, .03, 'plain', '#7a4a34', sub=1, jitter=0); m.lathe([(.1, .03), (.1, 0)], 'plain', '#d05a50', x=x, y=y + .57, z=z, seg=8)
@model('cafetable')
def _(m, v):
    m.tube([(0, 0, 0), (0, 1.5, 0)], .035, 'plain', '#fff4e0', '#b88a68'); m.lathe([(.25, .06), (.28, 0)], 'plain', '#7a4a34', seg=10); m.lathe([(.46, .56), (.46, .49)], 'plank', '#dca06c', '#a86f48', seg=12)
    for i in range(8): a0, a1 = i * TAU / 8, (i + 1) * TAU / 8; m.hull([(0, 1.62, 0), (math.sin(a0) * .74, 1.18, math.cos(a0) * .74), (math.sin(a1) * .74, 1.18, math.cos(a1) * .74), (0, 1.5, 0), (math.sin(a0) * .72, 1.12, math.cos(a0) * .72), (math.sin(a1) * .72, 1.12, math.cos(a1) * .72)], 'plain', '#e0545a' if i % 2 else '#fff6e4', bevel=0)
    for x in (-.24, .24): m.lathe([(.07, .68), (.05, .56)], 'plain', '#ffffff', x=x, z=.22, seg=8)

@model('sign')
def _(m, v):
    for x in (-.34, .34): m.box(x, 0, 0, .09, .78, .09, 'bark', '#b98a5e', '#7e583f', bevel=.02)
    b = m.at(0, .36, .05, 1, 0, 0, -.12); b.box(0, 0, 0, .96, .46, .08, 'plank', '#e6bd88', '#c4935f'); b.front(0, .08, .045, .74, .3, 'page', '#dcae78', ao=.2)
@model('camp')
def _(m, v):
    for i in range(8): a = i * TAU / 8; m.blob(math.sin(a) * .42, .05, math.cos(a) * .42, .13, .1, .12, 'stone', '#c8c2bc', '#8c8690', sub=1)
    m.box(0, 0, 0, .16, .72, .16, 'bark', '#a8764e', '#6e4a3c'); m.box(0, .72, 0, .58, .07, .58, 'plain', '#d8505a'); m.box(0, .79, 0, .46, .5, .46, 'fabric', '#fff2b8', '#ffc452', bevel=.02, glow=.95)
    for x in (-.24, .24):
        for z in (-.24, .24): m.box(x, .78, z, .05, .52, .05, 'plain', '#d8505a', bevel=0)
    m.hull([(x * .42, 1.28, z * .42) for x in (-1, 1) for z in (-1, 1)] + [(x * .1, 1.56, z * .1) for x in (-1, 1) for z in (-1, 1)], 'shingle', '#ec6660', '#b83c48', bevel=.02); m.blob(0, 1.6, 0, .07, .07, .07, 'gold', '#ffe08a', sub=1)
@model('parcel')
def _(m, v): m.box(0, .04, 0, .46, .36, .4, 'plank', '#f2c88c', '#c89258'); m.box(0, .035, 0, .1, .375, .415, 'plain', '#e0505e', bevel=0); m.box(0, .035, 0, .475, .375, .1, 'plain', '#e0505e', bevel=0); [m.blob(s * .09, .46, 0, .09, .055, .05, 'plain', '#ff7a80', sub=1, jitter=0) for s in (-1, 1)]
def stone(m, lit):
    m.hull([(-.3, 0, .2), (.3, 0, .2), (.3, 0, -.2), (-.3, 0, -.2), (-.25, .85, .14), (.24, .78, .14), (.23, .78, -.14), (-.24, .85, -.14), (0, 1.1, 0)], 'stone', '#f4e6c4' if lit else '#bcc0c4', '#b8a078' if lit else '#7e8490', bevel=.05)
    m.at(0, .5, .2, 1, 0, math.pi / 4, 0).box(0, -.1, 0, .2, .2, .05, 'plain', '#ffe066' if lit else '#6c7280', bevel=.02, glow=1 if lit else 0)
@model('stone0')
def _(m, v): stone(m, 0)
@model('stone1')
def _(m, v): stone(m, 1)
@model('fountain')
def _(m, v):
    m.lathe([(1.34, .42), (1.48, .38), (1.46, .1), (1.56, 0)], 'stone', '#f0e6d6', '#a89e9c', seg=24, sq=.78, smooth=False); m.lathe([(1.28, .435), (1.3, .43)], 'crystal', '#7fd8ea', '#58b8d6', seg=24, sq=.78, glow=.5); m.lathe([(.2, 1.1), (.14, .6), (.28, .4)], 'marble', '#fff6e6', '#b8aca4', seg=12)
    m.lathe([(.62, 1.22), (.66, 1.18), (.2, 1.02)], 'stone', '#f6ecdc', '#b4aaa6', seg=16); m.lathe([(.56, 1.235), (.58, 1.22)], 'crystal', '#8fe0f0', seg=16, glow=.5); m.lathe([(.06, 1.75), (.05, 1.2)], 'crystal', '#f0ffff', seg=6, glow=.9); m.blob(0, 1.78, 0, .17, .12, .17, 'plain', '#ffffff', sub=1, glow=.9, sway=.3)
    for i in range(7): a = i * TAU / 7 + .2; X, Z = math.sin(a), math.cos(a); m.tube([(X * .6, 1.2, Z * .56), (X * .78, .95, Z * .66), (X * .84, .44, Z * .7)], [.04, .05, .06], 'crystal', '#e8fcff', '#a8e4f0', seg=5, glow=.8)
@model('grass')
def _(m, v):
    for z, h, c in ((-.34, .74, '#e4e4e4'), (-.02, .78, '#f0f0f0'), (.3, .74, '#ffffff')): m.quad((-.5, h, z - .16), (.5, h, z - .16), (.5, 0, z + .04), (-.5, 0, z + .04), 'grass', c, '#c4c4c4', tw=24, sway=.5, ao=0, glow=.55)
@model('tips')
def _(m, v):
    for z, h in ((-.33, .78), (.31, .78)): m.quad((-.5, h, z - .14), (.5, h, z - .14), (.5, 0, z + .06), (-.5, 0, z + .06), 'tips', '#ffffff', tw=24, sway=.5, ao=0, glow=.9)

# ------------------------------------------------------------------ houses and landmarks (4 x 3 tiles)
def window(m, x, y, z, w=.5, h=.55): m.box(x, y - .05, z - .01, w + .12, .07, .1, 'plank', '#f6e2bc', bevel=.015); m.front(x, y, z + .015, w, h, 'window', ao=.3)
def door(m, x, z, w=.62, h=1.05, c='#5a8cc0', y=0): m.box(x, y, z - .02, w + .18, h + .1, .1, 'plank', '#8f6248', '#6a4438', bevel=.02); m.front(x, y, z + .04, w, h, 'door', c, ao=.4); m.box(x, y, z + .2, w + .3, .07, .36, 'stone', '#e6dccb', bevel=.02)
def house(m, roofc, roofb, wallc, wallb, doorc):
    m.box(0, 0, 0, 3.5, 1.5, 2.1, 'plank', wallc, wallb, bevel=.03); m.box(0, 0, 0, 3.6, .22, 2.2, 'stone', '#cfc4bc', '#9a8f92')
    for x in (-1.72, 1.72): m.box(x, 0, 1.03, .16, 1.55, .16, 'bark', '#9a6a4c', '#6e4a3c')
    m.gable(0, 1.45, 0, 3.5, 1.25, 2.1, roofc, roofb, wall=('plank', wallc, wallb)); window(m, -1.1, .6, 1.08); window(m, 1.1, .6, 1.08); door(m, 0, 1.06, c=doorc)
    m.gable(0, 1.28, 1.25, 1.0, .34, .5, roofc, roofb, over=.1); m.box(1.15, 2.1, -.3, .36, .85, .36, 'brick', '#c88a78', '#9a5e58'); m.box(1.15, 2.9, -.3, .46, .1, .46, 'stone', '#e8dccb'); window(m.at(0, 1.72, .0), 0, 0, 1.02, .01, .01)
@model('lab')
def _(m, v): house(m, '#5fa2e6', '#34609e', '#fff0d2', '#d8b890', '#e0685e'); m.at(-1.25, 2.55, .3, 1, .5, .5).lathe([(.12, .8), (.1, 0)], 'gold', '#ffd76a', '#b8843c', seg=8)
@model('shop')
def _(m, v): house(m, '#f0605c', '#a8303f', '#f2dcb0', '#c49a70', '#4f9cc4'); awning(m, -1.1, 1.38, 1.35, .84, .5, .2); awning(m, 1.1, 1.38, 1.35, .84, .5, .2)
@model('lodge')
def _(m, v):
    house(m, '#62c878', '#2c7e5c', '#c48a5e', '#865540', '#f0b04e')
    for x in (-.7, .7): m.lathe([(.18, .3), (.14, 0)], 'plain', '#e08a64', '#a8583f', x=x, z=1.5, seg=8); m.blob(x, .42, 1.5, .24, .2, .24, 'leaf', '#8fe890', '#2b8f6c')
@model('m_library')
def _(m, v):
    m.box(0, 0, .1, 4.0, .18, 2.8, 'stone', '#f0e2c6', '#c4ae8a'); m.box(0, .18, .05, 3.7, .18, 2.55, 'stone', '#f8ecd2', '#d0bc98'); m.box(0, .36, -.25, 3.2, 1.7, 1.7, 'brick', '#f2e2c0', '#c0a47e')
    for x in (-1.45, -.75, .75, 1.45): m.at(x, .36, .95).lathe([(.19, 1.62), (.2, .8), (.23, 0)], 'marble', '#fffaf0', '#d4c09a', seg=12); m.box(x, .36, .95, .54, .1, .54, 'stone', '#fff6e0')
    m.at(0, .36, 0).front(0, 0, .64, .8, 1.25, 'door', '#c84a52'); m.box(0, 1.98, .1, 3.8, .26, 2.5, 'stone', '#fff8e6', '#d8c6a0')
    for s in (-1, 1):  # a great open book for a roof
        m.hull([(0, 2.5, -1.2), (0, 2.5, 1.35), (s * 1.0, 2.95, -1.2), (s * 1.0, 2.95, 1.35), (s * 2.1, 2.62, -1.2), (s * 2.1, 2.62, 1.35), (0, 2.26, -1.2), (0, 2.26, 1.35), (s * 2.1, 2.38, -1.2), (s * 2.1, 2.38, 1.35)], 'page', '#fffdf2', '#e6d6b0', bevel=.04)
        m.hull([(0, 2.16, -1.34), (0, 2.16, 1.48), (s * 2.24, 2.3, -1.34), (s * 2.24, 2.3, 1.48), (0, 2.28, -1.34), (0, 2.28, 1.48), (s * 2.24, 2.42, -1.34), (s * 2.24, 2.42, 1.48)], 'fabric', '#d6505a', '#98303f', bevel=.03)
    m.quad((-.2, 2.7, .9), (.06, 2.72, .9), (.06, 1.6, 1.54), (-.2, 1.6, 1.54), 'fabric', '#ffd76a', '#e0a040')
@model('m_observatory')
def _(m, v):
    m.lathe([(1.55, 1.5), (1.55, .2), (1.7, .18), (1.72, 0)], 'brick', '#c6cdf0', '#7a82b0', seg=18, sq=.88); m.lathe([(1.62, 1.66), (1.66, 1.48)], 'gold', '#ffd76a', '#c08a3c', seg=18, sq=.88)
    m.lathe([(.05, 3.12), (.6, 2.98), (1.1, 2.6), (1.42, 2.1), (1.5, 1.64)], 'metal', '#7fb0ea', '#3f5fa8', seg=18, sq=.88); m.at(.1, 2.2, .55, 1, .5, 0, .85).lathe([(.34, 1.9), (.34, 1.7), (.27, 1.66), (.25, .5), (.2, .45), (.2, 0)], 'gold', '#ffe08a', '#b87c34', seg=12); m.at(.1, 2.2, .55, 1, .5, 0, .85).lathe([(.28, 1.91), (.3, 1.9)], 'crystal', '#bfe8ff', seg=12, glow=.7)
    door(m, 0, 1.38, .7, 1.1, '#5a78c0'); window(m, -.95, .6, 1.12, .4, .5); window(m, .95, .6, 1.12, .4, .5)
@model('m_nest')
def _(m, v):
    boulder(m.at(0, 0, -.3), '#a4aec2', '#6a7088', 1.95, 2.4, 30)
    for x, y, z, r in ((-.95, 2.1, -.3, .7), (.6, 2.35, -.5, .8), (1.3, 1.5, 0, .5)): m.hull([(x + math.sin(i * 1.05) * r, y - .25 * (i % 2), z + math.cos(i * 1.05) * r) for i in range(6)] + [(x, y + .62, z)], 'snow', '#ffffff', '#d4e4f2', bevel=.06)
    m.blob(0, .7, .98, .85, .9, .5, 'plain', INK_, jitter=0)
    for i in range(6): x = -.6 + i * .24; y = 1.45 - abs(i - 2.5) * .12; m.at(x, y, 1.4).lathe([(.1, .1), (.02, -.34)], 'plain', '#fff6e0', seg=6)
    for s in (-1, 1): m.blob(s * .25, .78, 1.47, .1, .1, .05, 'plain', '#ffd84e', sub=1, jitter=0, glow=1); m.blob(s * .25, .78, 1.52, .03, .09, .03, 'plain', INK_, sub=1, jitter=0)
    for i in range(26): a = m.r.uniform(-1.3, 1.3); m.at(a, .1 + m.r.uniform(0, .18), 1.45 + m.r.uniform(-.1, .2), 1, m.r.uniform(-.5, .5), 0, 0).tube([(-.4, 0, 0), (.4, .06, 0)], .05, 'bark', '#c8935c', '#8a5f42', seg=4)
@model('m_castle')
def _(m, v):
    for s in (-1, 1):
        q = m.at(s * 1.55, 0, 0); q.lathe([(.62, 2.5), (.58, 2.3), (.55, .3), (.66, 0)], 'brick', '#e0dad8', '#948c9c', seg=14); q.lathe([(.02, 3.9), (.4, 3.1), (.78, 2.48)], 'shingle', '#ec5a5e', '#98303f', seg=14); q.blob(0, 3.92, 0, .08, .08, .08, 'gold', '#ffe08a', sub=1); q.front(0, 1.45, .6, .26, .5, 'window'); q.quad((0, 4.3, 0), (.5, 4.2, 0), (.5, 4.0, 0), (0, 4.05, 0), 'plain', '#ffd76a', sway=.1); q.tube([(0, 3.9, 0), (0, 4.32, 0)], .02, 'plain', '#8a7a80', seg=4)
    m.box(0, 0, -.1, 2.4, 1.9, 1.3, 'brick', '#ece6e0', '#a098a4')
    for i in range(6): m.box(-1.0 + i * .4, 1.88, .5, .24, .24, .2, 'stone', '#f6f0e8')
    m.hull([(x, y, z) for x, y in ((-.55, 0), (.55, 0), (.55, .8), (.38, 1.15), (0, 1.3), (-.38, 1.15), (-.55, .8)) for z in (.5, .62)], 'plank', '#a8714c', '#6e4438', bevel=.02); m.box(0, .62, .6, 1.14, .08, .1, 'gold', '#ffd76a'); m.box(0, 1.5, .58, .5, .14, .08, 'gold', '#ffd76a')
    for x in (-.2, 0, .2): m.at(x, 1.62, .58).lathe([(.01, .2), (.08, 0)], 'gold', '#ffe08a', seg=5)
@model('m_eclipse')
def _(m, v):
    for i, (w, c) in enumerate(((3.9, '#6a4858'), (3.3, '#80586a'), (2.7, '#966a78'))): m.box(0, i * .2, 0, w, .21, w * .66, 'rock', c, '#4a3044')
    q = m.at(0, 2.25, 0, 1, 0, 0, -.15)
    for i in range(14): a, l = i * TAU / 14, (1.72 if i % 2 else 1.5); q.hull([(math.cos(a + d) * r, math.sin(a + d) * r, z) for d, r in ((-.16, 1.05), (.16, 1.05), (.1, l)) for z in (-.1, .1)], 'plain', '#ffb04a' if i % 2 else '#ff8440', bevel=.02, glow=.35)
    q.at(0, 0, 0, 1, 0, 0, math.pi / 2).lathe([(1.14, .17), (1.2, 0), (1.14, -.17)], 'gold', '#ffd766', '#f0903e', seg=26, glow=.3); q.at(0, 0, .08, 1, 0, 0, math.pi / 2).lathe([(.84, .14), (.9, 0)], 'plain', '#3a1830', seg=24); q.at(-.25, .3, .24, 1).blob(0, 0, 0, .2, .13, .02, 'plain', '#6a3450', sub=1, jitter=0)
    for s in (-1, 1): spire(m.at(s * 1.7, 0, .7), 1.1, .26)
@model('m_hollow')
def _(m, v):
    m.lathe([(.95, 2.2), (.85, 1.5), (1.0, .7), (1.65, 0)], 'bark', '#a87c5c', '#5e4438', seg=18, lobes=6, amp=.14, sq=.85); m.blob(0, .68, .86, .5, .72, .28, 'plain', INK_, jitter=0)
    for s in (-1, 1):
        m.blob(s * .18, .85, 1.1, .1, .12, .06, 'plain', '#fff6dc', sub=1, jitter=0, glow=1); m.blob(s * .18, .85, 1.16, .045, .06, .03, 'plain', INK_, sub=1, jitter=0)
        m.tube([(s * .5, 2.3, 0), (s * .95, 3.3, .1), (s * 1.0, 4.1, .05)], [.17, .12, .05], 'bark', '#e08a5c', '#a85c42'); m.tube([(s * .93, 3.25, .1), (s * 1.5, 3.6, .1), (s * 1.62, 4.1, .1)], [.1, .08, .04], 'bark', '#e08a5c', '#a85c42'); m.tube([(s * .7, 2.8, .05), (s * 1.35, 2.95, .2), (s * 1.75, 3.2, .2)], [.1, .07, .04], 'bark', '#e08a5c', '#a85c42')
    canopy(m, 0, 1.75, -.05, ((1.85, 0), (1.5, .5), (.95, 1.0)), '#b8e070', '#5fa850', '#2f7560', lobes=10, seg=24, sway=.25)
@model('m_windmill')
def _(m, v):
    m.lathe([(.78, 2.5), (1.0, 1.2), (1.25, .2), (1.35, 0)], 'plank', '#fffaf0', '#e0c8a0', seg=14); m.lathe([(.04, 3.45), (.5, 2.95), (.98, 2.44)], 'shingle', '#ff7f78', '#b83c50', seg=14); door(m, 0, 1.2, .62, 1.05, '#62b0d0'); window(m, 0, 1.55, .98, .4, .45)
    for i in range(12): a = i * TAU / 12; flowers(m.at(math.sin(a) * 1.55, 0, math.cos(a) * 1.3, .8), ('#ff8f98', '#ffd862', '#ffffff'), .3, 2)
@model('sails')
def _(m, v):  # spun by the game; origin at the hub
    m.at(0, 0, 0, 1, 0, 0, math.pi / 2).lathe([(.1, .2), (.18, 0), (.18, -.2)], 'gold', '#ffd76a', seg=10)
    for i in range(4):
        q = m.at(0, 0, 0, 1, 0, i * math.pi / 2); q.box(0, .1, 0, .08, 1.75, .06, 'bark', '#a87450', bevel=0); q.quad((.05, 1.8, .04), (.52, 1.8, .04), (.52, .45, .04), (.05, .45, .04), 'fabric', '#fffaf0', '#ffe2c0', ao=.2)
        for k in range(5): q.box(.28, .45 + k * .33, .05, .5, .035, .03, 'plain', '#b98560', bevel=0)
@model('m_stage')
def _(m, v):
    m.box(0, 0, 0, 3.9, .5, 2.6, 'plank', '#e06a62', '#98303f'); m.box(0, .46, 0, 4.0, .1, 2.7, 'gold', '#ffd76a', '#c88a3c'); m.box(0, .5, -.9, 3.4, 1.9, .2, 'fabric', '#7a3058', '#4a1c3c'); m.at(0, 1.5, -.76, 1, 0, 0, math.pi / 2).lathe([(.5, .06), (.55, 0)], 'gold', '#ffe08a', seg=18, glow=.5); m.at(0, 1.5, -.7, 1, 0, 0, math.pi / 2).lathe([(.28, .06), (.3, 0)], 'plain', '#e0505e', seg=14)
    for x in (-1.75, 1.75):
        for z in (-1.0, 1.05): m.lathe([(.12, 2.4), (.12, .5)], 'gold', '#ffd76a', '#c0803c', x=x, z=z, seg=8)
        m.hull([(x, 2.4, .95), (x * .45, 2.4, .95), (x, 1.0, 1.0), (x * .86, 1.0, 1.0), (x, 2.4, 1.02), (x * .45, 2.4, 1.02)], 'fabric', '#ee5c66', '#a8303f', bevel=0); paperlantern(m, x * 1.08, 1.95, 1.3, '#ffb24a', .2)
    def tier(y, w, h, c, cb): m.hull([(sx * w, y, sz * w * .68) for sx in (-1, 1) for sz in (-1, 1)] + [(sx * w * .62, y + h, sz * w * .2) for sx in (-1, 1) for sz in (-1, 1)], 'shingle', c, cb, bevel=.05)
    tier(2.35, 2.2, .7, '#f0605c', '#a8303f'); m.box(0, 3.0, 0, 1.9, .3, .9, 'plank', '#ffe0a0', '#d89a5c'); tier(3.25, 1.5, .55, '#ffc250', '#c07c34')
    for s in (-1, 1): m.tube([(s * .5, 3.7, 0), (s * .95, 4.05, 0), (s * 1.0, 4.35, 0)], [.1, .11, .13], 'plain', '#ff8a7c', '#d6505e'); m.hull([(s * .9, 4.35, -.1), (s * 1.14, 4.3, .1), (s * 1.3, 4.75, 0), (s * .98, 4.98, 0), (s * .85, 4.6, .1)], 'plain', '#ff9a8a', '#d6505e'); m.blob(s * .78, 4.7, 0, .09, .22, .1, 'plain', '#ff9a8a')
@model('m_factory')
def _(m, v):
    m.box(0, 0, 0, 3.7, 1.5, 2.3, 'brick', '#dc9478', '#9a5850'); m.box(0, 0, 0, 3.8, .2, 2.4, 'stone', '#9a9098')
    for i in range(3): x = -1.24 + i * 1.24; m.hull([(x - .6, 1.5, z) for z in (-1.1, 1.1)] + [(x + .6, 1.5, z) for z in (-1.1, 1.1)] + [(x - .6, 2.15, z) for z in (-1.1, 1.1)], 'metal', '#a8b4c8', '#707a90'); m.quad((x - .5, 2.02, 1.12), (x - .38, 1.98, 1.12), (x + .25, 1.58, 1.12), (x - .5, 1.58, 1.12), 'glass', '#ffe6a0', glow=.4)
    for x, h in ((-1.45, 3.6), (-.85, 3.1)):
        m.lathe([(.22, h), (.24, 1.5)], 'brick', '#c07a68', '#8a4c4c', x=x, z=-.6, seg=10); m.lathe([(.29, h + .1), (.29, h - .12)], 'plain', '#fff0dc', x=x, z=-.6, seg=10)
    m.box(0, 0, 1.15, 1.3, 1.1, .1, 'metal', '#b8c4d2', '#7a869c')
    for i in range(5): m.box(0, .1 + i * .2, 1.21, 1.2, .03, .02, 'plain', '#5f6a80', bevel=0)
    window(m, -1.3, .55, 1.16); window(m, 1.3, .55, 1.16); gear(m.at(1.15, 2.5, .5, 1, 0, .2), .85, .22, '#ffd98a', '#b8843c', 10)
@model('m_greenhouse')
def _(m, v):
    for x, z, r, y in ((-1.1, .1, .6, .9), (1.0, 0, .65, 1.05), (0, -.3, .75, 1.4)): m.blob(x, y, z, r, r, r, 'leaf', '#8fe890', '#2b8f6c')
    for x, y, c in ((-1.0, 1.35, '#ff7f78'), (.95, 1.55, '#ffb0c0'), (.1, 1.95, '#ffd862')): [m.blob(x + math.sin(k * TAU / 5) * .2, y + math.cos(k * TAU / 5) * .2, .62, .13, .13, .06, 'petal', c, sub=1, jitter=0) for k in range(5)]; m.blob(x, y, .68, .1, .1, .05, 'plain', '#fff0b0', sub=1, jitter=0)
    m.box(0, 0, 0, 3.7, .45, 2.3, 'brick', '#e8b088', '#a8705c'); F = '#ffffff'
    P = [(-1.15, .45), (-1.05, 1.5), (-.6, 2.15), (0, 2.45), (.6, 2.15), (1.05, 1.5), (1.15, .45)]
    for i in range(7):
        x = -1.8 + i * .6; m.tube([(x, y, z) for z, y in P], .045, 'plain', F, '#d8e8e0', seg=5)
    for z, y in P[1:-1]: m.tube([(-1.8, y, z), (1.8, y, z)], .04, 'plain', F, seg=5)
    for i in range(6):  # a few glinting panes, the rest stays open so the plants show
        if i % 2 == 0: x = -1.8 + i * .6; m.quad((x, 2.15, .6), (x + .6, 2.15, .6), (x + .6, 1.5, 1.05), (x, 1.5, 1.05), 'glass', '#eafff8', glow=.4)
    for s in (-1, 1): m.box(s * .42, 0, 1.18, .08, 1.5, .1, 'plain', F); m.front(s * .2, .02, 1.2, .38, 1.4, 'glass', '#eafff8', glow=.3)
    m.box(0, 1.46, 1.18, .94, .1, .12, 'plain', F); m.blob(0, 2.6, 0, .12, .12, .12, 'gold', '#ffe08a', sub=1)
@model('m_bathtub')
def _(m, v):
    for s in (-1, 1):
        for z in (-.6, .6): m.blob(s * 1.15, .16, z, .2, .2, .2, 'gold', '#ffd76a', '#b8843c')
    m.lathe([(1.85, 1.78), (1.95, 1.72), (1.86, 1.6), (1.66, .9), (1.3, .36), (.8, .22)], 'plain', '#ffffff', '#c8ccdc', seg=24, sq=.66); m.lathe([(1.7, 1.8), (1.76, 1.78)], 'plain', '#c8f2fa', seg=24, sq=.62, glow=.4)
    for i in range(22): a = m.r.uniform(0, TAU); q = m.r.uniform(0, 1.45); r = m.r.uniform(.24, .46); m.blob(math.sin(a) * q, 1.8 + r * .45 + (1.4 - q) * .22, math.cos(a) * q * .6, r, r, r, 'plain', '#ffffff', '#b8e2f4', jitter=0, glow=.2)
    m.tube([(1.5, 1.7, -.3), (1.5, 2.6, -.3), (1.35, 2.78, -.25), (1.0, 2.78, -.15), (.95, 2.6, -.15)], .11, 'gold', '#ffe08a', '#c08a3c', seg=8); m.blob(1.5, 2.85, -.3, .17, .09, .17, 'plain', '#ff6a70', sub=1)
    d = m.at(-.35, 2.5, .25, 1.15); d.blob(0, .05, 0, .36, .24, .28, 'plain', '#ffe26a', '#f0b040'); d.blob(-.2, .36, .02, .2, .2, .19, 'plain', '#ffe26a', '#ffd24e'); d.hull([(-.36, .36, .1), (-.36, .36, -.06), (-.56, .33, .02), (-.36, .28, .02)], 'plain', '#ff8a4e', bevel=.01); d.blob(-.28, .42, .17, .035, .045, .03, 'plain', INK_, sub=1, jitter=0)
@model('m_hatshop')
def _(m, v):
    m.lathe([(1.4, 1.7), (1.4, .16), (1.5, .14), (1.5, 0)], 'plank', '#fff4d8', '#dcb888', seg=18, sq=.82); m.lathe([(2.0, 2.0), (2.15, 1.86), (2.0, 1.72), (1.4, 1.66)], 'plain', '#7a5870', '#4a3048', seg=24, sq=.84)
    m.lathe([(.3, 3.55), (.85, 3.42), (1.22, 3.0), (1.3, 2.4), (1.34, 1.94)], 'fabric', '#9a7088', '#5c3c54', seg=20, sq=.84); m.lathe([(1.345, 2.3), (1.37, 1.96)], 'gold', '#ffd76a', '#e0a040', seg=20, sq=.84); m.at(.95, 2.14, .78, 1, .6).box(0, -.2, .08, .4, .4, .1, 'plain', '#58b0cc'); m.at(.95, 2.14, .78, 1, .6).box(0, -.1, .14, .2, .2, .06, 'plain', '#c8f0f4')
    door(m, 0, 1.18, .68, 1.12, '#4fa8c8'); window(m, -.88, .5, .92, .46, .6); window(m, .88, .5, .92, .46, .6)
@model('m_question')
def _(m, v):
    pts = [(math.cos(-3.5 + i / 16 * 4.7) * -1.05 * -1, 2.9 - math.sin(-3.5 + i / 16 * 4.7) * .95, 0) for i in range(17)]; pts += [(.06, 1.7, 0), (0, 1.25, 0)]; m.tube(pts, [.2 + .16 * min(1, i / 5) for i in range(len(pts))], 'bumps', '#6fd0cc', '#2f7a98', seg=10); m.blob(*pts[0], .22, .22, .22, 'plain', '#ffe9c8', sub=1)
    for i in range(1, 17, 2): m.blob(pts[i][0], pts[i][1], .3, .09, .09, .07, 'plain', '#ffe0b0', sub=1, jitter=0)
    m.lathe([(.05, .95), (.4, .84), (.55, .5), (.42, .14), (.3, 0)], 'petal', '#fff0e6', '#f0a8a0', seg=16)
    for x, z, c in ((-1.45, .3, ('#ff9a94', '#c04a6e')), (1.45, .2, ('#ffd488', '#c87a44')), (-.95, -.6, ('#ffd488', '#c87a44')), (1.0, -.7, ('#ff9a94', '#c04a6e'))): coral(m.at(x, 0, z, .8), *c)
@model('m_teapot')
def _(m, v):
    m.lathe([(1.0, 2.5), (1.42, 2.1), (1.6, 1.4), (1.42, .6), (1.15, .18), (1.22, 0)], 'plain', '#ffffff', '#b8d0c8', seg=20, sq=.85); m.lathe([(1.615, 1.55), (1.625, 1.3)], 'plain', '#e0685e', seg=20, sq=.85); m.lathe([(1.5, .98), (1.54, .86)], 'plain', '#ffc85e', seg=20, sq=.85)
    m.lathe([(.1, 2.98), (.6, 2.84), (1.05, 2.58), (1.12, 2.46)], 'plain', '#ff8a78', '#c0505a', seg=20, sq=.85); m.blob(0, 3.08, 0, .18, .18, .18, 'gold', '#ffe08a', '#c8923e')
    m.tube([(1.35, 1.1, 0), (1.85, 1.5, 0), (2.0, 2.2, 0), (2.25, 2.45, 0)], [.32, .24, .17, .2], 'plain', '#ffffff', '#b8d0c8', seg=9); m.tube([(-1.35, 2.0, 0), (-2.0, 2.05, 0), (-2.15, 1.45, 0), (-1.9, .95, 0), (-1.4, .85, 0)], .14, 'plain', '#ffffff', '#b8d0c8', seg=8); door(m, 0, 1.28, .68, 1.1, '#a8643f'); window(m, -.88, .6, 1.16, .42, .5); window(m, .88, .6, 1.16, .42, .5)
