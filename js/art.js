'use strict';
// Every tile, prop and person is drawn here in code, in the palette and plum outline of the creature sheet.
const T = 24, INK = '#2a1a2e', CREAM = '#fbe8c4';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** A tiny indexed drawing surface: shapes have hard pixel edges, then outline() inks the silhouette. */
class Pix {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(null); this.clip = false; }
  set(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this; const i = y * this.w + x; if (!this.clip || (this.d[i] && this.d[i] !== INK)) this.d[i] = c; return this; }
  get(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? null : this.d[y * this.w + x]; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  ell(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) this.set(x, y, c); return this; }
  poly(p, c) { // p: flat [x,y,...]
    const ys = p.filter((_, i) => i % 2);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const xs = [], yy = y + .5;
      for (let i = 0; i < p.length; i += 2) { const x0 = p[i], y0 = p[i + 1], x1 = p[(i + 2) % p.length], y1 = p[(i + 3) % p.length]; if (y0 <= yy !== y1 <= yy) xs.push(x0 + (yy - y0) / (y1 - y0) * (x1 - x0)); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) this.set(x, y, c);
    } return this;
  }
  line(x0, y0, x1, y1, c, t = 1) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1); for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), t, t, c); return this; }
  in(fn) { this.clip = true; fn(this); this.clip = false; return this; }
  outline(c = INK) {
    const o = [];
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.get(x, y) && (this.get(x + 1, y) || this.get(x - 1, y) || this.get(x, y + 1) || this.get(x, y - 1))) o.push(y * this.w + x);
    for (const i of o) this.d[i] = c; return this;
  }
  done() {
    this.outline(); const c = canvas(this.w, this.h), x = c.getContext('2d'), im = x.createImageData(this.w, this.h);
    this.d.forEach((v, i) => { if (v) { const [r, g, b] = hex(v); im.data.set([r, g, b, 255], i * 4); } });
    x.putImageData(im, 0, 0); return c;
  }
}
const art = (w, h, fn) => { const p = new Pix(w, h); fn(p); return p.done(); };

// ---------- Reusable plants and objects ----------
function speckle(p, seed, n, x, y, w, h, c, len = 2) { const r = mulberry(seed); p.in(() => { for (let i = 0; i < n; i++) { const a = x + r() * w, b = y + r() * h; p.rect(a, b, len, 1, c); p.set(a + len - 1, b + 1, c); } }); }
const roundTree = (d, m, l, trunk, dots) => art(36, 46, p => {
  p.rect(15, 32, 6, 12, trunk).rect(13, 42, 10, 2, trunk).rect(18, 32, 3, 12, '#7a4a3a');
  p.ell(18, 20, 15, 13, d).ell(10, 23, 8, 8, d).ell(26, 23, 8, 8, d).ell(18, 11, 10, 9, d);
  p.in(() => { p.ell(16, 17, 13, 11, m); p.ell(16, 9, 8, 6, m); p.ell(13, 12, 7, 6, l); });
  speckle(p, 7, 16, 4, 6, 28, 26, d, 3); speckle(p, 3, 8, 7, 6, 14, 12, l, 3);
  if (dots) { const r = mulberry(5); p.in(() => { for (let i = 0; i < 11; i++) { const x = 4 + r() * 27, y = 5 + r() * 24; p.rect(x, y, 2, 2, dots[i % dots.length]); } }); }
});
const pineTree = (d, m, l, trunk, tip) => art(34, 52, p => {
  p.rect(14, 42, 6, 8, trunk);
  for (const [y, w, h] of [[28, 15, 17], [16, 12, 16], [4, 9, 15]]) {
    p.poly([17, y, 17 + w, y + h, 17 - w, y + h], d);
    for (let i = -w; i < w; i += 5) p.poly([17 + i, y + h - 1, 17 + i + 5, y + h - 1, 17 + i + 2, y + h + 3], d);
    p.in(() => { p.poly([15, y + 1, 17 + w * .35, y + h - 2, 17 - w + 1, y + h - 2], m); p.poly([14, y + 4, 15, y + h - 5, 17 - w + 4, y + h - 5], l); });
  }
  if (tip) p.rect(15, 2, 4, 4, tip).rect(13, 3, 8, 2, tip).rect(16, 0, 2, 8, tip);
});
const boulder = (d, m, l, k) => art(30, 28, p => {
  p.poly([3, 26, 2, 16, 8, 7, 17, 4, 25, 10, 28, 20, 26, 26], d); p.in(() => { p.poly([3, 24, 3, 16, 9, 8, 17, 5, 20, 12, 15, 23], m); p.poly([6, 16, 10, 9, 16, 6, 14, 12, 9, 17], l); });
  if (k) k(p);
});
const spireArt = (w, h, d, m, l, glow) => art(w, h, p => {
  const c = w / 2; p.poly([2, h - 2, c - 4, 6, c, 1, c + 4, 9, w - 2, h - 2], d); p.in(() => { p.poly([3, h - 2, c - 4, 6, c, 1, c + 1, h * .5, c - 2, h - 2], m); p.poly([7, h - 8, c - 3, 9, c - 1, 7, c - 3, h * .6], l); });
  if (glow) p.in(() => { p.line(c, h * .4, c + 3, h * .6, glow, 2); p.line(c + 3, h * .6, c, h - 3, glow, 2); });
});
const coralArt = (d, m, l) => art(34, 38, p => {
  const b = (x, y, a, len, t) => { const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len; p.line(x, y, x1, y1, d, t); if (t > 2) { b(x1, y1, a - .55, len * .72, t - 1); b(x1, y1, a + .5, len * .7, t - 1); } else p.rect(x1 - 1, y1 - 1, 4, 4, m); };
  b(15, 34, -1.57, 11, 5); p.in(() => { for (let y = 0; y < 38; y++) for (let x = 1; x < 34; x++) if (p.get(x, y) === d && !p.get(x - 1, y)) p.set(x, y, l); }); p.ell(17, 35, 9, 3, d);
});
const shrub = (d, m, l, dots) => art(30, 26, p => {
  p.ell(15, 16, 13, 9, d).ell(9, 13, 7, 7, d).ell(20, 12, 8, 8, d); p.in(() => { p.ell(13, 13, 10, 6, m); p.ell(10, 10, 5, 3, l); }); speckle(p, 9, 9, 3, 6, 24, 16, d, 3);
  if (dots) { const r = mulberry(2); p.in(() => { for (let i = 0; i < 8; i++) p.rect(4 + r() * 21, 6 + r() * 14, 2, 2, dots[i % dots.length]); }); }
});
const bloom = (p, x, y, r, c, mid) => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.ell(x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .36, r * .36, c); } p.ell(x, y, r * .34, r * .34, mid); };
const clusterOf = cols => art(26, 20, p => { const r = mulberry(11); for (let i = 0; i < 9; i++) { const x = 4 + r() * 17, y = 4 + r() * 8; p.line(x, y, x, 18, '#668a4a'); } const q = mulberry(11); for (let i = 0; i < 9; i++) { const x = 4 + q() * 17, y = 4 + q() * 8, c = cols[i % cols.length]; p.rect(x - 1, y, 3, 1, c).rect(x, y - 1, 1, 3, c); p.set(x, y, '#f6cf5b'); } });
const barrelArt = (a, b, hoop) => art(22, 28, p => { p.ell(11, 15, 9, 11, a).rect(3, 7, 16, 17, a); p.in(() => { p.rect(13, 4, 7, 23, b); p.rect(2, 9, 18, 2, hoop); p.rect(2, 20, 18, 2, hoop); }); p.ell(11, 5, 7, 2.6, b); });
const wall = (p, x, y, w, h, c, d) => { p.rect(x, y, w, h, c); p.in(() => { for (let j = 0; j < h; j += 6) for (let i = (j / 6 % 2) * 5; i < w; i += 11) p.rect(x + i, y + j, 5, 1, d); }); };
const win = (p, x, y, w, h, c = '#ffd978') => { p.rect(x - 1, y - 1, w + 2, h + 2, INK).rect(x, y, w, h, c).rect(x, y, w, 1, '#fff6df'); p.rect(x + (w >> 1), y, 1, h, INK); };
const door = (p, x, y, w, h, c) => { p.rect(x - 1, y - 1, w + 2, h + 1, INK).rect(x, y, w, h, c).set(x + w - 3, y + (h >> 1), '#f6cf5b'); };
const roof = (p, pts, c, d, l) => { p.poly(pts, INK); const cx = pts.filter((_, i) => !(i % 2)).reduce((a, b) => a + b) / (pts.length / 2); p.poly(pts.map((v, i) => i % 2 ? v : v + Math.sign(cx - v)), c); for (let y = 0; y < p.h; y += 5) for (let x = (y % 2) * 4; x < p.w; x += 8) if (p.get(x, y) === c && p.get(x + 4, y) === c) { p.rect(x, y, 4, 1, d); p.set(x + 4, y + 1, d); if (l) p.rect(x, y + 1, 3, 1, l); } };
const houseArt = (c, d, wallc, sign) => art(96, 84, p => {
  wall(p, 10, 42, 76, 40, wallc, '#d9bd90'); p.rect(68, 8, 9, 20, '#a8817a');
  roof(p, [18, 10, 78, 10, 93, 46, 3, 46], c, d); win(p, 19, 54, 14, 12); win(p, 63, 54, 14, 12); door(p, 41, 55, 14, 27, '#8f6240');
  p.rect(36, 44, 24, 9, INK).rect(37, 45, 22, 7, CREAM); sign(p);
});

const PROPS = {
  tree: () => roundTree('#5f7a3c', '#7f9a4a', '#a9b964', '#9a6a4a'),
  bushy: () => shrub('#5f7a3c', '#7f9a4a', '#a9b964'),
  daisies: () => clusterOf(['#fff6df', '#fff6df', '#f6cf5b']), tulips: () => clusterOf(['#dc6a62', '#e98a8f', '#f0a858']),
  blossom: () => roundTree('#c27480', '#dd9aa0', '#f3c6c0', '#8a5a4a', ['#fff6df', '#f6dcd6']),
  nightpine: () => pineTree('#2b3a5e', '#3d5580', '#5f80a8', '#5a4a5e', '#f6cf5b'),
  moonrock: () => boulder('#5d6284', '#8a8fb0', '#b9bdd4', p => p.in(() => { p.ell(20, 18, 3, 2, '#5d6284'); p.ell(12, 14, 2, 1.6, '#6f7498'); })),
  crystal: () => art(28, 36, p => { for (const [x, y, w, h, c, l] of [[3, 16, 8, 18, '#6c7fc0', '#a9c7e8'], [17, 12, 8, 22, '#7a6cb4', '#bfb0e4'], [9, 3, 10, 31, '#5f93c4', '#cfe8f4']]) { p.poly([x, y + 6, x + w / 2, y, x + w, y + 6, x + w - 1, y + h, x + 1, y + h], INK); p.poly([x + 1, y + 6, x + w / 2, y + 1, x + w - 1, y + 6, x + w - 2, y + h, x + 2, y + h], c); p.rect(x + 2, y + 6, 2, h - 9, l); } }),
  peak: () => art(36, 48, p => { p.poly([1, 46, 12, 14, 18, 2, 25, 16, 35, 46], '#7f8494'); p.in(() => { p.poly([1, 46, 12, 14, 18, 2, 19, 24, 14, 46], '#a3a8b2'); p.poly([9, 22, 18, 1, 28, 24, 23, 19, 20, 26, 16, 19, 12, 26], '#f6faf6'); }); }),
  snowpine: () => pineTree('#54787c', '#8fb0b0', '#f4fcfa', '#7a5a4e'),
  bones: () => art(30, 24, p => { p.rect(3, 19, 24, 3, CREAM); for (let i = 0; i < 4; i++) p.line(5 + i * 6, 19, 3 + i * 6, 6 + i, CREAM, 2).line(3 + i * 6, 6 + i, 7 + i * 6, 3 + i, CREAM, 2); }),
  shelf: () => art(28, 44, p => { p.rect(2, 2, 24, 40, '#7d4a38').rect(2, 2, 24, 2, '#a8694a'); const r = mulberry(4), c = ['#a8494a', '#4d6a8f', '#8d9a3c', '#e0b04e', '#73599b', '#e9dcc0']; for (let s = 0; s < 3; s++) { p.rect(4, 6 + s * 12, 20, 9, INK); for (let x = 4; x < 23;) { const w = 2 + (r() * 2 | 0), h = 6 + (r() * 3 | 0); p.rect(x, 15 + s * 12 - h, w, h, c[r() * 6 | 0]); x += w + (r() < .2 ? 1 : 0); } } }),
  column: () => art(24, 44, p => { p.rect(3, 38, 18, 5, '#d6c3a0').rect(5, 8, 14, 30, '#efe3c8').rect(2, 2, 20, 6, '#f7eed8'); p.in(() => { for (const x of [8, 12, 16]) p.rect(x, 9, 1, 28, '#bfa982'); p.rect(17, 8, 2, 30, '#cfbb96'); p.rect(2, 6, 20, 2, '#cfbb96'); }); }),
  books: () => art(26, 24, p => { [['#a8494a', 3, 17, 20], ['#4d6a8f', 5, 12, 17], ['#e0b04e', 3, 7, 18], ['#73599b', 7, 2, 13]].forEach(([c, x, y, w]) => { p.rect(x, y, w, 5, c).rect(x + w - 3, y + 1, 3, 3, '#fff6df').rect(x, y + 4, w, 1, INK); }); }),
  hedge: () => art(28, 34, p => { p.rect(2, 4, 24, 28, '#5a7a42'); p.in(() => { p.rect(2, 4, 24, 7, '#8cab58'); p.rect(2, 4, 24, 2, '#aebf6c'); }); speckle(p, 8, 20, 2, 11, 24, 20, '#47633a', 3); speckle(p, 3, 8, 2, 11, 24, 20, '#7c9a50', 2); }),
  rampart: () => art(28, 44, p => { wall(p, 2, 10, 24, 32, '#b8b0ac', '#8f8790'); for (const x of [2, 11, 20]) p.rect(x, 4, 6, 7, '#cfc8c0'); p.rect(12, 20, 4, 10, INK); }),
  banner: () => art(22, 46, p => { p.rect(10, 2, 2, 42, '#c9a04e').rect(3, 5, 16, 2, '#c9a04e'); p.poly([4, 7, 18, 7, 18, 30, 11, 25, 4, 30], '#a8494a'); p.in(() => { p.rect(4, 7, 3, 24, '#8f3b41'); p.rect(8, 12, 7, 5, '#f6cf5b'); p.rect(8, 10, 1, 3, '#f6cf5b').rect(11, 10, 1, 3, '#f6cf5b').rect(14, 10, 1, 3, '#f6cf5b'); }); p.rect(7, 42, 8, 2, '#8f8790'); }),
  topiary: () => art(26, 42, p => { p.rect(12, 26, 3, 9, '#8f6240'); p.ell(13, 20, 10, 9, '#5a7a42').ell(13, 8, 6, 6, '#5a7a42'); p.in(() => { p.ell(11, 18, 7, 6, '#7c9a50'); p.ell(11, 7, 4, 4, '#8cab58'); }); p.poly([5, 33, 21, 33, 19, 41, 7, 41], '#bd6a50'); }),
  spire: () => spireArt(30, 46, '#3a2638', '#54394a', '#7a5660', '#ee8a3a'), spire2: () => spireArt(34, 36, '#3a2638', '#5e414c', '#86616a'),
  emberbush: () => shrub('#7c2f30', '#c2523a', '#f3b04e', ['#ffe08a', '#ee8a3a']),
  oldtree: () => art(40, 54, p => { p.poly([14, 52, 16, 28, 24, 28, 27, 52], '#7a5a45').line(17, 34, 8, 20, '#7a5a45', 3).line(23, 32, 33, 18, '#7a5a45', 3); p.ell(20, 16, 17, 13, '#4c6236').ell(9, 21, 8, 7, '#4c6236').ell(32, 21, 7, 7, '#4c6236'); p.in(() => { p.ell(18, 13, 14, 9, '#6f8440'); p.ell(14, 9, 7, 4, '#9dae5a'); }); for (let x = 3; x < 38; x += 4) p.line(x, 24, x, 28 + (x * 7 % 5), '#4c6236', 2); speckle(p, 12, 18, 4, 5, 32, 22, '#4c6236', 3); p.in(() => p.ell(20, 41, 2.5, 4, INK)); }),
  mosspine: () => pineTree('#425a38', '#627c40', '#93a654', '#7a5a45'),
  mushroom: () => art(26, 26, p => { p.rect(10, 13, 6, 11, '#f0dfc0').rect(13, 13, 3, 11, '#d3ba98'); p.ell(13, 10, 11, 8, '#bd5a4a'); p.rect(0, 14, 26, 5, null); p.rect(10, 14, 6, 10, '#f0dfc0').rect(14, 14, 2, 10, '#d3ba98').rect(3, 13, 20, 1, '#8f3b41'); p.in(() => { p.rect(7, 6, 3, 3, CREAM); p.rect(14, 4, 3, 2, CREAM); p.rect(17, 9, 3, 2, CREAM); }); }),
  stump: () => art(28, 22, p => { p.poly([4, 7, 24, 7, 26, 20, 2, 20], '#8a6248'); p.ell(14, 7, 10, 4.5, '#d9b384'); p.in(() => { p.ell(14, 7, 6, 2.5, '#bb9060'); p.ell(14, 7, 3, 1.3, '#d9b384'); p.rect(8, 13, 1, 6, '#6b4836').rect(17, 12, 1, 7, '#6b4836'); }); }),
  stall: () => art(38, 44, p => { p.rect(5, 18, 3, 24, '#8f6240').rect(30, 18, 3, 24, '#8f6240').rect(4, 28, 30, 12, '#b5794f').rect(4, 28, 30, 2, '#dca870'); for (let i = 0; i < 6; i++) { const c = i % 2 ? CREAM : '#bd4453'; p.poly([6 + i * 4.4, 4, 10.4 + i * 4.4, 4, 7 + i * 6, 17, 1 + i * 6, 17], c); p.ell(4 + i * 6, 18, 3, 3, c); } p.rect(8, 24, 5, 4, '#f0a858').rect(15, 23, 5, 5, '#3f8aa3').rect(23, 24, 6, 4, '#8d9a3c'); }),
  lantern: () => art(24, 46, p => { p.rect(11, 2, 2, 42, '#7d4a38').rect(3, 4, 18, 2, '#7d4a38').rect(8, 42, 8, 2, '#7d4a38'); for (const [x, c] of [[5, '#d9503e'], [19, '#f0a03e']]) { p.ell(x, 15, 4.5, 6, c); p.in(() => { p.ell(x - 1, 14, 2, 4, '#ffe6a0'); }); p.rect(x - 2, 8, 4, 1, '#f6cf5b').rect(x - 2, 21, 4, 1, '#f6cf5b').rect(x, 22, 1, 3, '#f6cf5b'); } }),
  pots: () => art(30, 24, p => { p.ell(9, 15, 7, 7, '#bd6a50').rect(6, 5, 6, 5, '#bd6a50').rect(5, 4, 8, 2, '#dc8a68'); p.ell(21, 17, 6, 5, '#3f8aa3').rect(18, 9, 6, 5, '#3f8aa3').rect(17, 8, 8, 2, '#6cb0bd'); p.in(() => { p.rect(2, 14, 14, 2, CREAM); p.rect(15, 16, 13, 1, CREAM); }); }),
  drum: () => art(26, 26, p => { p.rect(3, 8, 20, 14, '#bd4453').ell(13, 22, 10, 3, '#bd4453'); p.in(() => { for (let x = 3; x < 23; x += 5) p.line(x, 9, x + 3, 22, '#f6cf5b'); }); p.ell(13, 8, 10, 4, '#fff0d0').rect(20, 2, 2, 7, '#8f6240'); }),
  scrap: () => art(34, 32, p => { p.poly([1, 30, 6, 16, 14, 10, 22, 6, 30, 15, 33, 30], '#7c6a68'); p.in(() => { p.rect(5, 17, 9, 7, '#b56f48'); p.ell(22, 14, 6, 6, '#9aa2ac'); p.ell(22, 14, 2, 2, INK); p.rect(14, 22, 13, 5, '#8b93a0'); p.rect(3, 26, 8, 4, '#d99a62'); p.line(10, 12, 20, 24, '#4f4650', 2); p.rect(25, 22, 7, 7, '#b56f48'); }); }),
  pipes: () => art(28, 44, p => { p.rect(4, 8, 8, 34, '#b56f48').rect(16, 2, 8, 40, '#8b93a0').rect(4, 8, 14, 7, '#b56f48'); p.in(() => { p.rect(5, 10, 2, 32, '#e0a070'); p.rect(18, 2, 2, 40, '#c3c9d0'); }); for (const [x, y] of [[3, 22], [15, 12], [15, 30], [3, 38]]) p.rect(x, y, 10, 3, '#6b5a5e'); p.ell(20, 23, 3, 3, '#bd4453'); }),
  barrel: () => barrelArt('#b07a50', '#8f5f40', '#6f7886'),
  gear: () => art(28, 28, p => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.ell(14 + Math.cos(a) * 10.5, 14 + Math.sin(a) * 10.5, 3, 3, '#a98a5c'); } p.ell(14, 14, 10, 10, '#c9a86a'); p.in(() => { p.ell(12, 12, 7, 7, '#dfc488'); }); p.ell(14, 14, 3.5, 3.5, INK); }),
  palm: () => art(42, 52, p => { p.line(20, 22, 18, 36, '#a07850', 4).line(18, 36, 20, 48, '#a07850', 4); p.in(() => { for (let y = 24; y < 52; y += 4) p.rect(16, y, 9, 1, '#7a5a45'); }); for (const [x, y, c] of [[3, 24, '#2f6a50'], [39, 24, '#2f6a50'], [1, 12, '#3f8560'], [41, 12, '#3f8560'], [11, 3, '#5aa070'], [31, 3, '#5aa070']]) { p.poly([20, 15, 23, 18, x, y + 3, (x + 21) / 2, (y + 16) / 2 - 7], c); p.line(21, 16, x, y + 2, '#8fc88c'); } p.ell(18, 21, 2.5, 2.5, '#7a4a3a').ell(24, 21, 2.5, 2.5, '#7a4a3a'); }),
  giantflower: () => art(36, 50, p => { p.rect(17, 20, 3, 28, '#3f8560'); p.poly([18, 40, 4, 30, 7, 42], '#4a9370').poly([19, 44, 33, 33, 30, 46], '#4a9370'); bloom(p, 18, 15, 15, '#dc6a62', INK); p.in(() => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.line(18 + Math.cos(a) * 6, 15 + Math.sin(a) * 6, 18 + Math.cos(a) * 11, 15 + Math.sin(a) * 11, '#a8494a'); } }); p.ell(18, 15, 5.5, 5.5, INK).ell(18, 15, 4.5, 4.5, CREAM).ell(18, 15, 2, 2, INK); }),
  fern: () => art(32, 26, p => { for (const [x, y, c] of [[2, 14, '#2f6a56'], [30, 14, '#2f6a56'], [6, 5, '#4a9370'], [26, 5, '#4a9370'], [16, 1, '#6fb580']]) p.poly([14, 24, 18, 24, (x + 18) / 2 + 3, (y + 14) / 2 - 2, x, y, (x + 14) / 2 - 2, (y + 20) / 2], c); }),
  puff: () => art(38, 48, p => { p.rect(16, 28, 6, 18, '#c99a8c').rect(20, 28, 2, 18, '#a87c78'); for (const [x, y, r] of [[19, 13, 11], [9, 19, 8], [29, 19, 8], [19, 23, 9]]) p.ell(x, y, r, r, '#dd9aa8'); p.in(() => { for (const [x, y, r] of [[16, 9, 6], [7, 16, 4], [27, 15, 4], [17, 21, 4]]) { p.ell(x, y, r, r, '#f3c6c8'); p.rect(x - 2, y - 3, 3, 2, '#ffffff'); } }); }),
  geyser: () => art(32, 42, p => { p.ell(16, 11, 7, 7, '#a5dbe0').ell(9, 15, 5, 5, '#a5dbe0').ell(23, 15, 5, 5, '#a5dbe0').rect(13, 14, 7, 16, '#a5dbe0'); p.in(() => { p.ell(14, 9, 4, 4, '#ffffff'); p.rect(14, 16, 2, 14, '#ffffff'); p.ell(8, 14, 2, 2, '#ffffff'); }); p.poly([3, 40, 11, 27, 21, 27, 29, 40], '#b98a88'); p.in(() => p.poly([5, 40, 12, 28, 15, 28, 11, 40], '#d6aca6')); }),
  towels: () => art(28, 24, p => { p.rect(3, 16, 22, 6, '#b07d52'); [['#fff6df', 11], ['#dd9aa8', 7], ['#a5dbe0', 3]].forEach(([c, y]) => p.rect(5, y, 18, 5, c).rect(5, y + 4, 18, 1, INK)); }),
  crates: () => art(30, 38, p => { for (const [x, y] of [[2, 18], [6, 2]]) { p.rect(x, y, 19, 18, INK).rect(x + 1, y + 1, 17, 16, '#c8965e').rect(x + 3, y + 3, 13, 12, '#a87648').line(x + 3, y + 3, x + 14, y + 13, '#dcb078', 2); } p.rect(21, 25, 7, 11, '#8f6240').rect(21, 25, 7, 2, '#dcb078'); }),
  streetlamp: () => art(20, 50, p => { p.rect(9, 14, 2, 32, '#4a4458').rect(6, 44, 8, 4, '#4a4458').rect(7, 30, 6, 2, '#4a4458'); p.poly([5, 4, 15, 4, 13, 14, 7, 14], '#ffe08a').rect(4, 2, 12, 2, '#4a4458').rect(8, 0, 4, 2, '#4a4458'); p.rect(8, 6, 2, 6, '#ffffff'); }),
  coral: () => coralArt('#c9606a', '#f3a8a0', '#f0958f'), coral2: () => coralArt('#c98a4a', '#f9dc98', '#e9b868'),
  shell: () => art(28, 24, p => { p.ell(14, 15, 11, 11, '#f3d3c0').rect(0, 20, 28, 4, null).rect(10, 19, 8, 3, '#d9a698'); p.in(() => { for (const x of [5, 10, 14, 18, 23]) p.line(14, 20, x, 5, '#d08a88'); }); }),
  coffeetree: () => roundTree('#3f5a38', '#5f7f48', '#8fa95c', '#7a4a34', ['#b5443f', '#d9683a', '#b5443f']),
  sacks: () => art(32, 32, p => { for (const [x, y] of [[9, 20], [23, 21], [16, 10]]) { p.ell(x, y + 1, 9, 9.5, INK).ell(x, y + 1, 8, 8.5, '#d3b184'); p.in(() => { p.ell(x - 2, y - 1, 4, 5, '#e9cfa4'); }); p.ell(x, y + 2, 2.5, 3, '#6b4030').rect(x - 3, y - 9, 6, 3, '#b58d60'); } }),
  cafetable: () => art(32, 36, p => { p.poly([16, 1, 31, 12, 1, 12], '#bd4453'); p.in(() => { p.poly([16, 1, 21, 12, 11, 12], CREAM); }); p.rect(15, 12, 2, 20, '#7a4a34').rect(5, 21, 22, 3, '#a87648').rect(10, 32, 12, 2, '#7a4a34').rect(8, 17, 5, 4, '#fff6df').rect(20, 17, 5, 4, '#fff6df'); }),
  sign: () => art(24, 28, p => { p.rect(10, 12, 4, 14, '#8f6240').rect(2, 3, 20, 12, '#d3a06c').rect(2, 3, 20, 2, '#ecc592'); p.rect(5, 7, 14, 1, INK).rect(5, 10, 10, 1, INK); }),
  camp: () => art(30, 40, p => { p.ell(15, 35, 12, 4, '#9a948f').ell(15, 34, 8, 2.5, '#5a4a50'); p.rect(13, 16, 4, 18, '#7a5a45'); p.rect(7, 4, 16, 15, '#f6cf5b').rect(5, 2, 20, 3, '#bd4453').rect(6, 18, 18, 3, '#bd4453').rect(12, 0, 6, 2, '#bd4453'); p.rect(10, 7, 10, 9, '#fff6df').rect(13, 9, 4, 6, '#ee8a3a').rect(10, 5, 1, 13, '#bd4453').rect(19, 5, 1, 13, '#bd4453'); }),
  parcel: () => art(18, 18, p => { p.rect(2, 5, 14, 11, '#dca870').rect(2, 5, 14, 2, '#f3cf9a').rect(8, 5, 2, 11, '#bd4453').rect(5, 2, 3, 3, '#bd4453').rect(10, 2, 3, 3, '#bd4453'); }),
  stone0: () => art(16, 28, p => { p.poly([2, 26, 3, 6, 8, 2, 13, 7, 14, 26], '#9a948f'); p.in(() => { p.rect(2, 2, 4, 26, '#bab4aa'); p.rect(6, 11, 4, 5, '#6b6468'); }); }),
  stone1: () => art(16, 28, p => { p.poly([2, 26, 3, 6, 8, 2, 13, 7, 14, 26], '#b8ad9e'); p.in(() => { p.rect(2, 2, 4, 26, '#dccfb6'); }); p.rect(5, 10, 6, 7, '#f6cf5b').rect(6, 9, 4, 9, '#f6cf5b').rect(7, 11, 2, 5, '#ffffff'); }),
  fountain: () => art(76, 64, p => { p.ell(38, 47, 36, 15, '#a8a098'); p.in(() => p.rect(0, 50, 76, 14, '#8a8288')); p.ell(38, 43, 33, 12, '#c9c0b0').ell(38, 43, 29, 9.5, INK).ell(38, 43, 28, 9, '#5aa3b8'); p.in(() => { p.ell(32, 41, 14, 4, '#8fcbd4'); p.rect(14, 44, 7, 1, '#ffffff').rect(50, 46, 8, 1, '#ffffff').rect(44, 38, 6, 1, '#ffffff'); }); p.rect(34, 20, 8, 24, '#b8ad9e').rect(38, 20, 4, 24, '#948a86').ell(38, 21, 15, 4.5, INK).ell(38, 20, 15, 4.5, '#c9c0b0').ell(38, 19, 12, 3, '#8fcbd4').rect(37, 6, 3, 12, '#cfeef0').ell(38, 7, 5, 4, '#cfeef0').rect(25, 22, 2, 16, '#cfeef0').rect(50, 22, 2, 16, '#cfeef0'); }),
  lab: () => houseArt('#4d6a8f', '#3c5578', '#f3e3c2', p => { p.rect(43, 46, 10, 5, '#a8494a').rect(44, 46, 8, 4, '#ffffff').rect(48, 46, 1, 5, INK); }),
  shop: () => houseArt('#bd5a4a', '#98423f', '#f3e3c2', p => { p.ell(48, 48, 3, 3, '#f6cf5b').rect(46, 50, 5, 1, INK); }),
  lodge: () => houseArt('#74853a', '#5c6c30', '#f3e3c2', p => { p.rect(41, 48, 14, 3, '#3f8aa3').rect(42, 46, 4, 2, '#ffffff'); }),
};

// ---------- One landmark per biome (104 x 104, footprint 4 x 3 tiles) ----------
const MARKS = {
  observatory: p => { wall(p, 20, 58, 64, 44, '#8a8fb0', '#6b7094'); p.ell(52, 56, 34, 34, '#4d6a8f').rect(0, 58, 104, 46, null); wall(p, 20, 58, 64, 44, '#a4a8c4', '#7c81a4'); p.in(() => { p.ell(42, 44, 20, 20, '#6788ac'); p.ell(36, 38, 8, 8, '#a9c7e8'); }); p.poly([46, 24, 60, 24, 64, 58, 44, 58], INK); p.poly([50, 34, 84, 4, 92, 12, 58, 44], INK).poly([52, 35, 84, 6, 90, 12, 58, 42], '#e0b04e').poly([52, 35, 84, 6, 86, 8, 54, 38], '#fbe8a0'); p.rect(18, 56, 68, 5, '#e0b04e'); door(p, 44, 76, 16, 26, '#4d5a7c'); win(p, 26, 72, 9, 12); win(p, 69, 72, 9, 12); },
  nest: p => { p.poly([2, 102, 10, 52, 30, 18, 44, 30, 56, 6, 74, 34, 86, 26, 102, 102], '#7f8494'); p.in(() => { p.poly([2, 102, 10, 52, 30, 18, 34, 60, 24, 102], '#a3a8b2'); p.poly([44, 30, 56, 6, 58, 50, 46, 66], '#a3a8b2'); for (const q of [[20, 38, 30, 16, 40, 30, 34, 44, 28, 36], [46, 26, 56, 4, 68, 26, 60, 38, 54, 28], [78, 38, 86, 24, 94, 50, 86, 46]]) p.poly(q, '#f6faf6'); }); p.ell(52, 88, 25, 24, INK); for (let i = 0; i < 6; i++) p.poly([30 + i * 8, 64 + Math.abs(i - 2.5) * 3, 35 + i * 8, 64 + Math.abs(i - 2.5) * 3, 32 + i * 8, 76 + Math.abs(i - 2.5) * 2], CREAM); p.ell(44, 88, 3, 3, '#f6cf5b').ell(60, 88, 3, 3, '#f6cf5b').rect(44, 86, 1, 5, INK).rect(60, 86, 1, 5, INK); for (let x = 20; x < 84; x += 5) p.line(x, 100, x + 9, 95 + x % 4, '#a07850', 2); },
  library: p => { p.rect(10, 90, 84, 12, '#c6b18d').rect(14, 84, 76, 8, '#e9dcc0'); p.rect(16, 46, 72, 40, '#b89f78'); for (const x of [18, 34, 62, 78]) { p.rect(x, 46, 9, 40, INK).rect(x + 1, 46, 7, 40, '#f7eed8').rect(x + 6, 46, 2, 40, '#cfbb96'); } p.rect(46, 56, 13, 32, INK).rect(47, 57, 11, 31, '#a8494a').rect(52, 57, 1, 31, INK); p.poly([4, 40, 8, 14, 50, 22, 52, 46, 48, 44], INK).poly([100, 40, 96, 14, 54, 22, 52, 46, 56, 44], INK); p.poly([6, 38, 9, 16, 51, 24, 51, 43], '#fff6df').poly([98, 38, 95, 16, 53, 24, 53, 43], '#f3e3c2'); for (let i = 0; i < 4; i++) { p.line(14, 20 + i * 5, 46, 27 + i * 4.5, '#b89f78'); p.line(90, 20 + i * 5, 58, 27 + i * 4.5, '#a89070'); } p.rect(4, 41, 96, 6, '#a8494a'); },
  castle: p => { for (const x of [4, 76]) { wall(p, x, 34, 24, 68, '#b8b0ac', '#8f8790'); roof(p, [x - 4, 36, x + 12, 4, x + 28, 36], '#a8494a', '#8f3b41'); win(p, x + 9, 48, 6, 11); } wall(p, 28, 50, 48, 52, '#cfc8c0', '#a39b9c'); for (let x = 28; x < 76; x += 10) p.rect(x, 43, 7, 8, '#cfc8c0'); p.rect(38, 74, 28, 28, INK).ell(52, 75, 14, 11, INK).rect(40, 75, 24, 27, '#8f6240').ell(52, 76, 12, 10, '#8f6240'); for (const x of [45, 52, 59]) p.rect(x, 67, 1, 35, INK); p.rect(40, 84, 24, 2, '#e0b04e'); p.rect(44, 52, 16, 8, '#e0b04e').poly([44, 52, 44, 46, 48, 51, 52, 44, 56, 51, 60, 46, 60, 52], '#e0b04e'); },
  eclipse: p => { p.rect(14, 92, 76, 10, '#54394a').rect(20, 86, 64, 7, '#7a5660'); for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, r = i % 2 ? 46 : 40; p.poly([52 + Math.cos(a - .17) * 28, 46 + Math.sin(a - .17) * 28, 52 + Math.cos(a + .08) * r, 46 + Math.sin(a + .08) * r, 52 + Math.cos(a + .2) * 28, 46 + Math.sin(a + .2) * 28], i % 2 ? '#e0733f' : '#ee8a3a'); } p.ell(52, 46, 31, 31, '#ee8a3a').ell(52, 46, 27, 27, '#f6cf5b').ell(52, 46, 22, 22, INK).ell(52, 46, 21, 21, '#3a1428'); p.in(() => p.ell(45, 38, 5, 4, '#5a2a40')); },
  hollow: p => { p.poly([22, 102, 32, 70, 30, 46, 74, 46, 72, 70, 84, 102], '#7a5a45'); p.in(() => { p.poly([66, 46, 74, 46, 84, 102, 70, 102], '#5f4438'); for (const x of [36, 44, 64]) p.line(x, 50, x - 3, 100, '#5f4438', 2); }); for (const s of [-1, 1]) { const b = (x0, y0, x1, y1, t) => p.line(52 + s * x0, y0, 52 + s * x1, y1, '#b56f48', t); b(14, 40, 30, 18, 4); b(30, 18, 30, 4, 3); b(30, 18, 44, 10, 3); b(22, 30, 42, 28, 3); b(38, 14, 38, 3, 3); } p.ell(52, 42, 34, 18, '#4c6236').ell(30, 50, 15, 12, '#4c6236').ell(76, 50, 14, 12, '#4c6236'); p.in(() => { p.ell(46, 36, 26, 11, '#6f8440'); p.ell(38, 31, 12, 5, '#9dae5a'); }); for (let x = 17; x < 90; x += 5) p.line(x, 54, x, 62 + x * 7 % 9, '#4c6236', 3); speckle(p, 21, 36, 18, 26, 68, 34, '#425a38', 4); p.ell(52, 86, 11, 15, INK).ell(47, 82, 3, 3, CREAM).ell(58, 82, 3, 3, CREAM).rect(47, 81, 2, 2, INK).rect(58, 81, 2, 2, INK); },
  windmill: p => { p.poly([30, 102, 38, 44, 66, 44, 74, 102], '#fff0d0'); p.in(() => { p.poly([58, 44, 66, 44, 74, 102, 62, 102], '#dcc8a0'); }); roof(p, [32, 46, 52, 22, 72, 46], '#dc6a62', '#a8494a'); door(p, 45, 78, 14, 24, '#8f6240'); win(p, 48, 58, 8, 9); for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const x = 52, y = 40, X = x + a * 36, Y = y + b * 32, px = b * 7, py = -a * 7; p.poly([x + a * 9, y + b * 8, X, Y, X + px, Y + py, x + a * 9 + px, y + b * 8 + py], INK); p.poly([x + a * 11, y + b * 9.5, X - a * 2, Y - b * 2, X - a * 2 + px * .7, Y - b * 2 + py * .7, x + a * 11 + px * .7, y + b * 9.5 + py * .7], '#fbe8c4'); p.line(x, y, X, Y, '#8f6240', 2); } p.ell(53, 41, 4, 4, '#e0b04e'); p.in(() => { const r = mulberry(5); for (let i = 0; i < 14; i++) p.rect(30 + r() * 44, 94 + r() * 7, 2, 2, pickOf(['#e98a8f', '#f6cf5b'])); }); },
  stage: p => { p.rect(6, 84, 92, 18, '#98343f').rect(6, 84, 92, 4, '#e07a5f'); for (let x = 10; x < 96; x += 9) p.rect(x, 91, 5, 7, '#f6cf5b'); p.rect(16, 46, 72, 38, '#5a2a40'); for (const x of [14, 84]) p.rect(x, 44, 6, 42, '#e0b04e'); for (let i = 0; i < 4; i++) { p.poly([20, 46, 34 - i * 3, 46, 20, 82 - i * 9], i % 2 ? '#98343f' : '#bd4453'); p.poly([84, 46, 70 + i * 3, 46, 84, 82 - i * 9], i % 2 ? '#98343f' : '#bd4453'); } roof(p, [2, 48, 18, 30, 86, 30, 102, 48], '#bd4453', '#98343f'); roof(p, [22, 31, 34, 16, 70, 16, 82, 31], '#e0b04e', '#b88838'); p.ell(52, 62, 10, 10, '#f6cf5b').ell(52, 62, 6, 6, '#bd4453'); for (const s of [-1, 1]) { p.line(52 + s * 14, 16, 52 + s * 26, 8, '#dc6a62', 5); p.ell(52 + s * 30, 6, 7, 6, '#dc6a62'); p.poly([52 + s * 30, 0, 52 + s * 36, 0, 52 + s * 30, 6], INK); } p.ell(52, 11, 5, 7, '#e0b04e'); for (const x of [8, 96]) p.ell(x, 55, 4, 5, '#f0a03e'); },
  factory: p => { for (const [x, h] of [[16, 6], [34, 18]]) { p.rect(x, h, 11, 60, '#8a5a4e'); p.in(() => { p.rect(x, h + 4, 11, 3, CREAM); p.rect(x + 8, h, 3, 60, '#6b4440'); }); } wall(p, 8, 54, 88, 48, '#b9826a', '#94604f'); for (let i = 0; i < 3; i++) p.poly([8 + i * 29, 55, 8 + i * 29, 40, 37 + i * 29, 55], '#7c7f8b'); p.ell(76, 30, 15, 15, '#c9a86a'); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; p.ell(76 + Math.cos(a) * 16, 30 + Math.sin(a) * 16, 4, 4, '#a98a5c'); } p.ell(76, 30, 12, 12, '#dfc488').ell(76, 30, 5, 5, INK); p.rect(38, 72, 28, 30, INK).rect(40, 74, 24, 28, '#8b93a0'); for (let y = 78; y < 102; y += 5) p.rect(40, y, 24, 1, '#5f6674'); win(p, 16, 68, 14, 11); win(p, 74, 68, 14, 11); },
  greenhouse: p => { p.ell(52, 52, 44, 44, '#a8d8cc').rect(0, 62, 104, 42, null).rect(8, 56, 88, 42, '#a8d8cc').rect(6, 92, 92, 10, '#b98a68'); p.in(() => { p.ell(36, 78, 15, 16, '#4a9370'); p.ell(70, 74, 15, 20, '#3f8560'); p.ell(52, 60, 13, 12, '#6fb580'); bloom(p, 30, 62, 10, '#dc6a62', '#f6cf5b'); bloom(p, 74, 52, 11, '#e98a8f', '#f6cf5b'); bloom(p, 52, 38, 9, '#f6cf5b', '#bd4453'); p.poly([24, 20, 34, 14, 20, 50, 12, 50], '#dff5ec'); p.rect(6, 92, 92, 10, '#b98a68'); for (const x of [8, 29, 51, 73, 94]) p.rect(x, 10, 2, 82, '#fff6df'); for (const y of [34, 56, 76]) p.rect(6, y, 92, 2, '#fff6df'); }); door(p, 44, 70, 16, 32, '#dff5ec'); p.rect(51, 70, 2, 32, '#fff6df').ell(52, 7, 4, 4, '#e0b04e'); },
  bathtub: p => { for (const x of [18, 78]) p.ell(x, 97, 7, 6, '#e0b04e'); p.poly([6, 52, 98, 52, 90, 88, 78, 95, 26, 95, 14, 88], '#fffaf0'); p.in(() => { p.poly([70, 52, 98, 52, 90, 88, 78, 95, 60, 95], '#d9cfd0'); p.rect(14, 62, 5, 20, '#ffffff'); }); p.rect(2, 46, 100, 8, INK).rect(3, 47, 98, 6, '#f6eee4'); for (const [x, y, r] of [[18, 40, 11], [34, 33, 13], [52, 28, 15], [70, 35, 12], [85, 41, 10]]) { p.ell(x, y, r + 1, r + 1, INK); p.ell(x, y, r, r, '#cfeef0'); p.ell(x - r * .3, y - r * .3, r * .5, r * .5, '#ffffff'); } p.rect(1, 46, 102, 1, INK).rect(3, 47, 98, 6, '#fff6ee'); p.rect(88, 18, 5, 30, '#e0b04e').rect(74, 14, 19, 6, '#e0b04e').rect(74, 18, 5, 8, '#e0b04e').ell(90, 12, 5, 3, '#bd4453'); p.ell(50, 12, 6, 6, '#f6cf5b').ell(54, 19, 9, 5, '#f6cf5b').rect(41, 12, 5, 3, '#e0733f').rect(48, 10, 2, 2, INK); },
  hatshop: p => { p.rect(18, 62, 68, 40, '#f3e3c2'); p.in(() => { for (let x = 18; x < 86; x += 8) p.rect(x, 62, 1, 40, '#d9bd90'); }); p.ell(52, 58, 50, 10, '#3f2c3c'); p.ell(52, 32, 30, 29, '#5a4250').rect(22, 32, 60, 24, '#5a4250'); p.in(() => { p.ell(42, 24, 14, 13, '#7a5e6a'); p.rect(74, 20, 10, 36, '#4a3444'); p.rect(20, 44, 66, 9, '#e0b04e'); p.rect(20, 44, 66, 2, '#fbe08a'); }); p.in(() => p.ell(40, 57, 30, 4, '#5a4250')); p.rect(70, 36, 12, 12, '#3f8aa3').rect(73, 39, 6, 6, '#a5dbe0'); door(p, 45, 74, 14, 28, '#3f8aa3'); win(p, 24, 76, 14, 13); win(p, 66, 76, 14, 13); },
  question: p => { const pts = []; for (let i = 0; i <= 40; i++) { const a = -3.3 + i / 40 * 4.5; pts.push([50 + Math.cos(a) * 27, 34 + Math.sin(a) * 25]); } pts.push([52, 66], [50, 74]); pts.forEach(([x, y]) => p.ell(x, y, 9, 9, '#3f8a96')); p.in(() => pts.forEach(([x, y], i) => { p.ell(x - 2, y - 2, 5, 5, '#6fb5b4'); if (i % 4 === 0) p.rect(x + 1, y + 2, 3, 2, '#2f6a7c'); })); p.ell(50, 92, 11, 10, '#f3d3c0'); p.in(() => { p.ell(47, 89, 5, 5, '#fff6ee'); }); p.ell(20, 97, 12, 5, '#c9606a').ell(82, 97, 13, 5, '#c98a4a').line(16, 95, 12, 80, '#c9606a', 3).line(22, 95, 26, 84, '#c9606a', 3).line(80, 95, 78, 78, '#c98a4a', 3).line(86, 95, 92, 82, '#c98a4a', 3); p.ell(24, 40, 4, 4, CREAM).rect(23, 39, 2, 2, INK); },
  teapot: p => { p.poly([86, 64, 102, 40, 96, 36, 80, 52], '#c9d6cc'); p.ell(12, 64, 12, 15, '#c9d6cc').ell(12, 64, 6, 9, null); p.ell(52, 66, 38, 36, '#e9efe0').rect(0, 102, 104, 2, null); p.in(() => { p.ell(40, 52, 18, 15, '#fffaf0'); p.ell(76, 84, 20, 24, '#c9d6cc'); p.rect(10, 62, 84, 4, '#bd6a50'); for (let x = 16; x < 92; x += 8) p.rect(x, 70, 4, 3, '#bd6a50'); }); p.ell(52, 32, 24, 7, '#bd6a50').ell(52, 29, 19, 6, '#dc8a68').ell(52, 20, 5, 5, '#e0b04e'); door(p, 45, 76, 14, 26, '#7a4a34'); win(p, 24, 78, 11, 10); win(p, 69, 78, 11, 10); },
};

// ---------- People: 20 x 30, four directions, three walk frames ----------
function person(o) {
  const f = (dir, step) => art(20, 30, p => {
    const b = step ? 1 : 0, s = o.skin || '#f3cfa4', c = o.coat, cd = o.coatD, h = o.hair;
    const L = step === 1 ? 2 : 0, R = step === 2 ? 2 : 0;
    if (dir === 'left') { p.rect(6 - (step ? 1 : 0), 24, 4, 4 - L, o.pants).rect(10 + (step ? 1 : 0), 24, 4, 4 - R, o.pants); } else { p.rect(6, 24, 3, 4 - L, o.pants).rect(11, 24, 3, 4 - R, o.pants); }
    p.rect(5, 15 + b, 10, 10 - b, c).rect(5, 22, 10, 2, cd);
    if (dir === 'left') { p.rect(8, 17 + b, 3, 5, cd).rect(8, 21 + b, 3, 2, s); } else { p.rect(3, 16 + b, 2, 6, cd).rect(15, 16 + b, 2, 6, cd).rect(3, 21 + b, 2, 2, s).rect(15, 21 + b, 2, 2, s); if (dir === 'down' && o.scarf) p.rect(6, 15 + b, 8, 2, o.scarf).rect(11, 16 + b, 2, 5, o.scarf); }
    if (o.ears) { const big = o.ears === 2, e = (x, k) => p.poly([x, 8 + b, x + k * (big ? 5 : 4), (big ? 4 : 5) + b, x + k * 2, 13 + b, x, 13 + b], s); if (dir === 'left') e(13, 1); else { e(4, -1); e(16, 1); } }
    p.ell(10, 9 + b, 7.5, 6.6, h);
    if (dir === 'down') { p.rect(5, 8 + b, 10, 6, s).rect(6, 14 + b, 8, 1, s); p.rect(6, 9 + b, 2, 3, INK).rect(12, 9 + b, 2, 3, INK); p.rect(5, 7 + b, 4, 2, h).rect(11, 7 + b, 4, 1, h); p.set(5, 12 + b, '#e79a86').set(14, 12 + b, '#e79a86'); if (o.beard) p.rect(6, 12 + b, 8, 4, o.beard); }
    if (dir === 'left') { p.rect(3, 8 + b, 7, 6, s).rect(5, 9 + b, 2, 3, INK); p.rect(3, 6 + b, 6, 2, h); if (o.beard) p.rect(3, 12 + b, 6, 4, o.beard); }
    if (o.hat) { const H = o.hat, D = o.hatD; p.ell(10, 5 + b, 7.4, 4.6, H); p.in(() => p.rect(2, 6 + b, 16, 2, D)); if (dir === 'down') p.rect(4, 7 + b, 12, 1, D); if (dir === 'left') p.rect(0, 7 + b, 9, 2, H); if (o.feather) p.line(14, 5 + b, 17, 0 + b, o.feather, 2); }
    if (o.pack && dir !== 'down') p.rect(dir === 'up' ? 6 : 12, 15 + b, dir === 'up' ? 8 : 4, 8, o.pack).rect(dir === 'up' ? 6 : 12, 15 + b, dir === 'up' ? 8 : 4, 2, '#dca870');
  });
  const out = {}; for (const d of ['down', 'up', 'left']) out[d] = [f(d, 0), f(d, 1), f(d, 2)];
  out.right = out.left.map(c => { const r = canvas(c.width, c.height), x = r.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return r; });
  return out;
}
const HAIR = ['#7a4a34', '#3f2c3c', '#d99a52', '#c9b8a8', '#a8494a', '#5a4250'], SKIN = ['#f3cfa4', '#d9a278', '#a87452', '#f8ddba', '#8a5a42'], COAT = [['#bd4453', '#98343f'], ['#4d6a8f', '#3c5578'], ['#74853a', '#5c6c30'], ['#73599b', '#5a447c'], ['#e0a040', '#b87c30'], ['#3f8a89', '#2f6b6f'], ['#efe0c4', '#cdb890']];
const personFrom = (seed, extra = {}) => { const r = mulberry(seed), c = COAT[r() * COAT.length | 0], hat = r() < .45 && COAT[r() * COAT.length | 0]; return person({ skin: SKIN[r() * 5 | 0], hair: HAIR[r() * 6 | 0], coat: c[0], coatD: c[1], pants: '#4a4458', hat: hat && hat[0], hatD: hat && hat[1], ...extra }); };
// ---------- The four playable characters, walking: 36 x 46, drawn after the portraits ----------
// p.n() starts a new rounded part, p.n(0) draws flat details (eyes, mouths). Relief then lights every part on its own.
// In profile (dir 'left') the staff is held out in front, and st is the stride: 1, 0 or -1.
class Relief extends Pix {
  constructor(w, h) { super(w, h); this.g = new Array(w * h).fill(0); this.k = 0; this.cur = 0; }
  n(flat) { this.cur = flat === 0 ? 0 : ++this.k; return this; }
  set(x, y, c) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this; super.set(x, y, c); if (!this.clip) this.g[y * this.w + x] = this.cur; return this; }
  limb(pts, t, c) { for (let i = 0; i + 3 < pts.length; i += 2) { const [a, b, d, e] = pts.slice(i, i + 4), n = Math.ceil(Math.hypot(d - a, e - b) * 2) || 1; for (let j = 0; j <= n; j++) this.ell(a + (d - a) * j / n, b + (e - b) * j / n, t, t, c); } return this; }
  mirror() { for (const a of [this.d, this.g]) for (let y = 0; y < this.h; y++) { const r = a.slice(y * this.w, (y + 1) * this.w).reverse(); for (let x = 0; x < this.w; x++) a[y * this.w + x] = r[x]; } return this; }
  /** Treat each part as a rounded solid lit from the upper left, and let parts in front throw a little shade. */
  light() {
    const { w, h, g } = this, at = (a, x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x], D = new Array(w * h).fill(0), max = {}, out = this.d.slice();
    for (let r = 1; r < 9; r++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, k = g[i]; if (!k || !this.d[i] || D[i]) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (at(g, X, Y) !== k || (r > 1 && at(D, X, Y) === r - 1)) { D[i] = r; break; } } if (D[i]) max[k] = Math.max(max[k] || 0, D[i]); }
    const H = D.map((d, i) => { if (!d) return 0; const R = Math.min(7, max[g[i]]) + .5; return Math.sqrt(Math.max(0, R * R - (R - Math.min(R, d)) ** 2)); });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, k = g[i]; if (!k || !this.d[i] || this.d[i] === INK) continue; const q = (a, b) => at(g, x + a, y + b) === k ? at(H, x + a, y + b) : 0;
      const nx = (q(-1, 0) * 2 + q(-1, -1) + q(-1, 1) - q(1, 0) * 2 - q(1, -1) - q(1, 1)) / 8, ny = (q(0, -1) * 2 + q(-1, -1) + q(1, -1) - q(0, 1) * 2 - q(-1, 1) - q(1, 1)) / 8, l = (nx * -.5 + ny * -.68 + .62) / Math.hypot(nx, ny, 1) / 1.05;
      let s = l > .86 ? 2 : l > .7 ? 1 : l > .36 ? 0 : l > .08 ? -1 : -2; const up = at(g, x, y - 1), up2 = at(g, x, y - 2); if (up > k || (up2 > k && up === k)) s = Math.min(s, 0) - 1;
      if (s) { const a = hex(this.d[i]), b = s > 0 ? a.map((v, j) => Math.min(255, v * 1.5 + [40, 34, 22][j])) : [38, 22, 66], t = s > 1 ? .5 : s > 0 ? .24 : s < -1 ? .38 : .2; out[i] = '#' + a.map((v, j) => Math.round(v + (b[j] - v) * t).toString(16).padStart(2, '0')).join(''); }
    }
    this.d = out; return this;
  }
}
const HERO_ART = {
  frodo(p, dir, L, R, b, st) { // wavy hair, long ears and nose, big scarf, lute across the chest, acorn staff
    const S = '#f6c894', s = '#dca074', H = '#c8743a', h = '#9a5234', l = '#e69a4c', C = '#3f7443', c = '#2e5a3c', T = '#86ad48', F = '#bcc464', R1 = '#cc4a42', R2 = '#9c3440', W = '#936a48', w = '#6e4c3a', U = '#dc9a4c';
    const staff = x => { p.n().rect(x, 9, 2, 36, W).rect(x - 3, 14, 3, 1, W).rect(x + 2, 24, 2, 1, W).rect(x + 2, 36, 2, 1, W); p.n().ell(x + 1, 7, 2.6, 3.4, '#d89a48').set(x + 1, 11, '#d89a48'); p.n().rect(x - 2, 3, 6, 2, '#7a4a2c').rect(x - 1, 2, 4, 1, '#7a4a2c').set(x - 1, 4, '#a8703c').set(x + 1, 4, '#a8703c').set(x + 1, 1, '#7a4a2c').n(0).set(x, 6, '#fbe0a0').set(x, 7, '#fbe0a0'); };
    if (dir === 'left') {
      staff(3); p.n().limb([17, 30 + b, 11, 32 + b, 6, 30 + b], 1.5, c); // far arm
      const a = st ? 17 - st * 4 : 15, z = st ? 17 + st * 4 : 18, u = st > 0 ? 1 : 0, v = st < 0 ? 1 : 0; p.n().rect(a, 38, 4, 5 - v, '#554638').rect(a - 2, 42 - v, 6, 3, '#54332a'); p.n().rect(z, 38, 4, 5 - u, '#6b5a48').rect(z - 2, 42 - u, 6, 3, '#7a4c38');
      p.n().poly([14, 27 + b, 22, 27 + b, 25, 39, 12, 39], C); p.in(() => p.poly([11, 27 + b, 17, 27 + b, 17, 39, 11, 39], T)); p.n().rect(12, 36 + b, 13, 2, '#8a5a3c').n(0).rect(13, 36 + b, 2, 2, '#e0b04e');
      p.n().limb([25, 31 + b, 30, 24 + b], .9, '#9a6238'); p.n().ell(24, 34 + b, 4, 4.4, U); p.in(() => p.ell(24, 34 + b, 1.3, 1.4, '#7a4a2c'));
      p.n().poly([22, 27 + b, 28, 29 + b, 29, 34 + b, 26, 32 + b, 22, 30 + b], R2); // scarf tail
      p.n().ell(18.5, 19 + b, 6.8, 6.6, S).poly([12, 19 + b, 12, 23 + b, 14, 26 + b, 20, 26 + b, 20, 18 + b], S); p.n().poly([13, 18 + b, 10, 20 + b, 6, 22 + b, 6, 24 + b, 10, 24 + b, 14, 23 + b], '#f4b488'); // head, then the nose
      p.n(0).rect(13, 18 + b, 1, 3, INK).rect(12, 16 + b, 3, 1, h).rect(12, 25 + b, 3, 1, '#a8583f').set(16, 22 + b, '#f0a080').set(17, 22 + b, '#f0a080');
      p.n().ell(23, 17 + b, 4.6, 7, H).ell(19, 12 + b, 8.2, 5.2, H).poly([11, 13 + b, 17, 10 + b, 19, 17 + b, 15, 16 + b, 12, 17 + b], H); p.in(() => { p.rect(14, 12 + b, 1, 4, h).rect(20, 10 + b, 1, 5, h).rect(25, 13 + b, 1, 8, h).rect(16, 9 + b, 3, 1, l).rect(22, 9 + b, 2, 1, l); });
      p.n().poly([19, 19 + b, 22, 17 + b, 30, 12 + b, 27, 18 + b, 22, 23 + b, 19, 22 + b], S); p.in(() => p.line(26, 15 + b, 21, 20 + b, s));
      p.n().rect(13, 26 + b, 12, 3, R1).rect(12, 27 + b, 14, 2, R1); p.in(() => p.rect(14, 28 + b, 11, 1, R2));
      p.n().limb([20, 31 + b, 15, 34 + b, 8, 31 + b], 1.9, C); p.n().ell(5.5, 30.5 + b, 2.3, 2.2, S); return;
    }
    [[10, L], [16, R]].forEach(([x, u]) => p.n().rect(x, 39, 4, 4 - u, '#6b5a48').rect(x, 42 - u, 5, 3, '#6b4232'));
    p.n().poly([9, 28 + b, 21, 28 + b, 24, 38, 7, 38], C); if (dir !== 'up') p.in(() => p.rect(9, 28 + b, 11, 10, T));
    if (dir === 'down') { p.in(() => p.rect(17, 29 + b, 3, 7, F)); p.n().rect(8, 37 + b, 14, 3, '#8a5a3c'); p.in(() => p.rect(16, 37 + b, 2, 3, '#c08c54').rect(19, 37 + b, 2, 3, '#c08c54')); p.n().line(13, 34 + b, 9, 37 + b, '#b47438', 2); p.n().ell(15, 33 + b, 3.6, 2.8, U).ell(8, 38 + b, 2.4, 2.2, U); p.in(() => p.line(17, 31 + b, 12, 35 + b, '#8a5a3c')); p.n().rect(5, 29 + b, 3, 7, C); p.n().rect(22, 29 + b, 6, 3, C); staff(29); p.n().rect(28, 27 + b, 4, 4, S); }
    if (dir === 'up') { p.in(() => p.rect(15, 28, 1, 12, c)); p.n().line(19, 30 + b, 11, 36 + b, '#b47438', 2); p.n().ell(11, 36 + b, 4, 3.4, U); staff(3); p.n().rect(5, 29 + b, 4, 3, C); }
    p.n().poly([10, 19 + b, 0, 13 + b, 4, 20 + b, 10, 23 + b], S); p.n().poly([20, 19 + b, 29, 12 + b, 26, 19 + b, 20, 23 + b], S); p.in(() => p.line(4, 16 + b, 8, 20 + b, s).line(25, 16 + b, 22, 20 + b, s)); p.n().ell(15, 20 + b, 7, 6.2, dir === 'up' ? H : S);
    if (dir === 'down') { p.n(0).rect(11, 18 + b, 1, 3, INK).rect(18, 18 + b, 1, 3, INK).rect(12, 24 + b, 4, 1, '#a8583f'); p.n().poly([14, 19 + b, 16, 19 + b, 20, 22 + b, 20, 23 + b, 14, 23 + b], '#f4b488'); p.n(0).rect(15, 23 + b, 5, 1, '#d48a68'); }
    p.n().ell(10, 14 + b, 6.5, 5, H).ell(19, 12 + b, 4.6, 5, H).ell(14, 10 + b, 5, 3, H); if (dir === 'up') p.ell(15, 18 + b, 7.4, 6, H); p.rect(5, 16 + b, 3, 3, H).rect(21, 15 + b, 2, 4, H);
    p.in(() => { p.rect(18, 9 + b, 3, 1, l).line(15, 9 + b, 15, 13 + b, h).rect(6, 17 + b, 3, 1, h); if (dir === 'up') for (const x of [10, 14, 19]) p.rect(x, 15 + b, 1, 7, h); });
    if (dir === 'down') { p.n(0).poly([11, 17 + b, 15, 14 + b, 19, 17 + b], S).rect(10, 17 + b, 3, 1, h).rect(17, 17 + b, 3, 1, h); }
    p.n().rect(8, 26 + b, 14, 3, R1).rect(7, 27 + b, 16, 2, R1); p.in(() => p.rect(8, 28 + b, 13, 1, R2));
  },
  laszlo(p, dir, L, R, b, st) { // tall flared hat, huge white beard, patterned belly, fringed shawl, clawed staff
    const S = '#eeb488', B = '#e8dccb', BB = '#ffffff', bd = '#bfb0aa', H = '#b84048', h = '#8c2e40', Y = '#ecc05c', P = '#6e4484', O = '#cc8438', o = '#a06030', T = '#3f8890', G = '#9aa0b4', g = '#70768e', N = '#f8c89c';
    const staff = x => { p.n().rect(x, 12, 2, 30, '#886048'); p.n().poly([x - 2, 4, x + 4, 4, x + 4, 11, x + 2, 14, x, 14, x - 2, 11], G).rect(x - 2, 2, 1, 4, G).rect(x + 3, 2, 1, 4, G).rect(x + .5, 0, 1, 3, G); p.n().ell(x + 1, 6, 2, 3, '#ffc850').n(0).set(x, 5, '#ffffff'); p.n().ell(x + 1, 41, 2, 1.6, G); p.n().ell(x + 1, 44, 2, 1.6, g); };
    const weave = (x0, x1) => p.in(() => { p.rect(x0, 37 + b, x1 - x0, 3, Y); for (let x = x0; x < x1; x += 4) p.set(x, 38 + b, h).set(x + 1, 37 + b, h).set(x + 2, 38 + b, h).set(x + 3, 39 + b, h); });
    if (dir === 'left') {
      staff(3); p.n().rect(st ? 15 - st * 5 : 13, 42, 6, 3, '#38243a'); p.n().rect(st ? 15 + st * 5 : 18, 42, 6, 3, '#54384a');
      p.n().ell(18, 36, 9.5, 8, P).rect(9, 36, 18, 6, P); p.in(() => { for (let x = 9; x < 28; x += 3) p.rect(x, 41, 1, 2, '#9a6cb0'); }); p.n().ell(15, 33 + b, 7.5, 7.5, T); weave(7, 24);
      p.n().poly([15, 24 + b, 23, 24 + b, 27, 31 + b, 29, 39 + b, 18, 41 + b, 17, 32 + b], O); p.in(() => { p.line(17, 39 + b, 29, 37 + b, '#e4c47c', 2); p.line(23, 27 + b, 24, 38 + b, o); });
      p.n().ell(17, 20 + b, 6.6, 6.2, S); p.n().poly([20, 17 + b, 24, 17 + b, 25, 26 + b, 21, 28 + b], B); p.in(() => p.rect(22, 19 + b, 1, 7, bd)); // head, white hair behind
      p.n().poly([10, 22 + b, 19, 20 + b, 20, 27 + b, 17, 33 + b, 12, 36 + b, 8, 33 + b, 7, 27 + b], B); p.in(() => p.rect(11, 31 + b, 1, 4, bd).rect(14, 29 + b, 1, 5, bd).rect(17, 25 + b, 1, 6, bd));
      p.n().ell(9.5, 21 + b, 2.5, 2.2, N); p.n().poly([8, 23 + b, 12, 22 + b, 17, 24 + b, 18, 28 + b, 14, 27 + b, 10, 26 + b], BB);
      p.n(0).rect(12, 19 + b, 2, 2, INK).rect(10, 18 + b, 5, 1, '#8c5a4a'); p.n().ell(19, 21 + b, 2, 2.5, S);
      p.n().poly([12, 15 + b, 14, 9 + b, 12, 5 + b, 25, 5 + b, 22, 9 + b, 24, 15 + b], H).rect(11, 4 + b, 3, 2, H).rect(23, 4 + b, 3, 2, H); p.in(() => p.line(20, 7 + b, 21, 14 + b, h)); p.n().rect(11, 15 + b, 14, 3, Y); p.in(() => p.rect(11, 17 + b, 14, 1, '#c49040'));
      p.n().limb([21, 29 + b, 16, 33 + b, 10, 32 + b], 2.6, O); p.n().ell(9.5, 31.5 + b, 2, 2.8, '#e4c47c'); p.n().ell(5.5, 30.5 + b, 2.5, 2.3, S); return;
    }
    [[9, L], [17, R]].forEach(([x, u]) => p.n().rect(x, 43 - u, 5, 2, '#4a3040'));
    p.n().ell(15, 36, 10, 8, P).rect(6, 36, 19, 6, P); p.in(() => { for (let x = 6; x < 26; x += 3) p.rect(x, 41, 1, 2, '#9a6cb0'); });
    if (dir === 'down') { p.n().ell(15, 33 + b, 8, 8, T); weave(8, 23); p.n().poly([9, 25 + b, 4, 29 + b, 2, 39 + b, 7, 40 + b, 9, 32 + b], O); p.in(() => p.rect(2, 38 + b, 6, 3, '#e4c47c')); p.n().poly([21, 25 + b, 26, 29 + b, 26, 35 + b, 22, 34 + b], O); p.n().rect(23, 30 + b, 4, 6, '#e4c47c'); p.n().rect(25, 28 + b, 4, 3, S); staff(29); p.n().rect(28, 27 + b, 4, 4, S); }
    if (dir === 'up') { p.n().poly([9, 25 + b, 21, 25 + b, 27, 39 + b, 15, 43, 3, 39 + b], O); p.in(() => { p.line(3, 37 + b, 15, 41 + b, '#e4c47c', 2); p.line(27, 37 + b, 15, 41 + b, '#e4c47c', 2); p.rect(15, 26 + b, 1, 15, o); }); staff(3); }
    p.n().ell(8, 20 + b, 1.8, 2, S); p.n().ell(22, 20 + b, 1.8, 2, S); p.n().rect(9, 16 + b, 12, 9, dir === 'up' ? B : S);
    if (dir === 'down') { p.n().poly([8, 22 + b, 22, 22 + b, 23, 32 + b, 20, 35 + b, 15, 36 + b, 10, 35 + b, 7, 32 + b], B); p.in(() => p.rect(10, 32 + b, 1, 3, bd).rect(14, 31 + b, 1, 5, bd).rect(18, 32 + b, 1, 3, bd)); p.n(0).rect(11, 19 + b, 2, 2, INK).rect(17, 19 + b, 2, 2, INK).rect(10, 18 + b, 4, 1, '#8c5a4a').rect(16, 18 + b, 4, 1, '#8c5a4a'); p.n().poly([14, 22 + b, 11, 23 + b, 9, 30 + b, 12, 30 + b, 15, 24 + b], BB); p.n().poly([15, 22 + b, 19, 23 + b, 21, 29 + b, 18, 29 + b, 15, 24 + b], BB); p.n().ell(15, 20.5 + b, 2, 2.6, N); }
    if (dir === 'up') { p.rect(9, 23 + b, 12, 4, B); p.in(() => { for (const x of [11, 15, 18]) p.rect(x, 19 + b, 1, 7, bd); }); }
    p.n().poly([9, 15 + b, 11, 9 + b, 10, 6 + b, 20, 6 + b, 18, 9 + b, 21, 15 + b], H).rect(8, 5 + b, 3, 2, H).rect(19, 5 + b, 3, 2, H); p.in(() => p.line(17, 8 + b, 18, 14 + b, h)); p.n().rect(8, 15 + b, 14, 3, Y); p.in(() => p.rect(8, 17 + b, 14, 1, '#c49040'));
  },
  taimal(p, dir, L, R, b, st) { // long parted silver hair, pointed ears, medallion, horned staff with an eye
    const S = '#8c7cb8', s = '#6c5c98', H = '#d6dcf0', h = '#a4accc', C = '#3e4580', c = '#2b3060', Y = '#f6cf5b', W = '#64558a';
    const staff = x => { p.n().rect(x, 12, 2, 33, W); p.n().ell(x + 1, 8, 3.2, 5, W).rect(x - 2, 0, 1, 6, W).rect(x + 3, 0, 1, 6, W).set(x - 3, 2, W).set(x + 4, 2, W).set(x - 3, 9, W).set(x + 4, 9, W); p.n().ell(x + 1, 6, 2, 2.6, '#c07cf0').n(0).rect(x, 6, 2, 1, INK).set(x, 5, '#ffffff'); };
    if (dir === 'left') {
      staff(3); p.n().rect(st ? 16 - st * 5 : 13, 42, 5, 3, '#181b38'); p.n().rect(st ? 16 + st * 5 : 18, 42, 5, 3, '#2c3264');
      p.n().poly([14, 25 + b, 22, 25 + b, 25, 33, 28, 43, 10, 43, 13, 33], C); p.in(() => { p.line(18, 30 + b, 16, 43, c).line(22, 32 + b, 24, 43, c).rect(9, 42, 20, 1, '#6a72b8'); });
      p.n().rect(14, 23 + b, 5, 4, s); p.n().ell(16.5, 17 + b, 5.6, 6.2, S).poly([11, 18 + b, 11, 23 + b, 13, 26 + b, 16, 25 + b, 19, 21 + b], S); p.n().poly([12, 17 + b, 8, 21 + b, 8, 22 + b, 12, 22 + b], S); // neck, head, nose
      p.n(0).rect(11, 17 + b, 4, 1, h).rect(12, 18 + b, 3, 1, INK).rect(12, 19 + b, 2, 1, '#f0e4ff').set(12, 19 + b, '#9a50e0').rect(11, 23 + b, 3, 1, s);
      p.n().poly([17, 13 + b, 26, 15 + b, 27, 24 + b, 28, 32 + b, 24, 35 + b, 20, 32 + b, 18, 24 + b], H).ell(19, 14 + b, 7.4, 5.4, H); p.in(() => p.line(21, 16 + b, 22, 31 + b, h).line(24, 14 + b, 25, 32 + b, h).line(13, 13 + b, 17, 10 + b, h));
      p.n().poly([14, 13 + b, 17, 13 + b, 18, 20 + b, 17, 28 + b, 15, 26 + b, 16, 19 + b], H); // lock in front of the ear
      p.n().poly([17, 19 + b, 20, 16 + b, 28, 10 + b, 25, 18 + b, 20, 22 + b, 18, 22 + b], S); p.in(() => p.line(25, 13 + b, 20, 19 + b, s));
      p.n().poly([21, 28 + b, 21, 33 + b, 15, 37 + b, 9, 34 + b, 8, 29 + b, 14, 30 + b], C); p.in(() => p.line(8, 29 + b, 9, 34 + b, '#6a72b8')); p.n().ell(5.5, 31 + b, 2.4, 2.1, S); p.n().ell(12.5, 28.5 + b, 1.8, 2, Y); return;
    }
    [[10, L], [16, R]].forEach(([x, u]) => p.n().rect(x, 43 - u, 4, 2, '#1f2344'));
    p.n().poly([10, 25 + b, 20, 25 + b, 25, 43, 5, 43], C); p.in(() => { p.rect(4, 42, 24, 1, '#6a72b8'); p.line(11, 33, 9, 42, c).line(19, 33, 21, 42, c); });
    if (dir === 'down') { p.n(0).poly([12, 24 + b, 18, 24 + b, 15, 29 + b], s); p.in(() => p.line(12, 25 + b, 14, 31 + b, h).line(18, 25 + b, 16, 31 + b, h)); p.n().ell(15.5, 32.5 + b, 1.9, 2, Y).set(12, 31 + b, Y).set(18, 31 + b, Y); p.n().rect(21, 29 + b, 6, 4, C); staff(28); p.n().rect(27, 28 + b, 4, 4, S); } else staff(3);
    if (dir === 'up') { p.n().poly([9, 19 + b, 4, 12 + b, 10, 16 + b], S); p.n().poly([21, 19 + b, 26, 12 + b, 20, 16 + b], S); p.n().ell(15, 17 + b, 7, 7, H).poly([8, 17 + b, 22, 17 + b, 23, 30 + b, 19, 33 + b, 15, 32 + b, 11, 33 + b, 7, 30 + b], H); p.in(() => { for (const x of [10, 14, 19]) p.rect(x, 15 + b, 1, 17, h); }); return; }
    p.n().poly([9, 20 + b, 4, 14 + b, 10, 16 + b], S); p.n().poly([21, 20 + b, 26, 14 + b, 20, 16 + b], S); p.n().ell(15, 17 + b, 7, 7, H); p.n().poly([10, 15 + b, 15, 12 + b, 20, 15 + b, 20, 22 + b, 17, 26 + b, 13, 26 + b, 10, 22 + b], S);
    p.n().poly([8, 15 + b, 11, 14 + b, 10, 20 + b, 10, 28 + b, 8, 30 + b, 6, 28 + b], H); p.n().poly([22, 15 + b, 19, 14 + b, 20, 20 + b, 20, 28 + b, 22, 30 + b, 24, 28 + b], H);
    p.n(0).rect(11, 17 + b, 3, 1, h).rect(16, 17 + b, 3, 1, h).rect(11, 18 + b, 3, 1, INK).rect(16, 18 + b, 3, 1, INK).rect(11, 19 + b, 3, 1, '#f0e4ff').rect(16, 19 + b, 3, 1, '#f0e4ff').set(13, 19 + b, '#7c40b8').set(16, 19 + b, '#7c40b8').rect(15, 19 + b, 1, 3, '#a898d0').set(16, 21 + b, s).rect(13, 23 + b, 4, 1, s).rect(15, 10 + b, 1, 3, h);
  },
  smerz(p, dir, L, R, b, st) { // round glasses, bat ears, toothy grin, orange scarf, flask-topped crooked staff
    const S = '#98b64e', s = '#708c40', l = '#a8c458', E = '#c88478', F = '#d85c3c', f = '#a83c38', C = '#7a4e40', c = '#51322e', Y = '#ecb848', W = '#8a5e4a', G = '#68c4b4', lens = '#e4f4f0';
    const staff = (x, k) => { p.n().line(x, 44, x + k * 3, 30, W, 2).line(x + k * 3, 30, x + k * 3, 24, W, 2).line(x + k * 3, 24, x + k * 5, 15, W, 2); const X = x + k * 5 + 1; p.n().rect(X - 2, 11, 4, 1, Y).rect(X - 3, 13, 5, 2, Y).rect(X - 1, 12, 3, 1, '#b88034'); p.n().ell(X, 7, 4.2, 3.6, G).rect(X - 1, 1, 3, 4, G).rect(X - 2, 0, 5, 1, G); p.n().ell(X, 7, 2.6, 2.2, '#ffd458').n(0).rect(X - 1, 6, 2, 2, '#a03430').set(X - 2, 4, '#dffaf4').rect(X + k * 3, 13, 1, 4, '#5c3e36').rect(X + k * 3 - 1, 17, 3, 2, '#f4ead2').rect(X + k * 3, 19, 1, 2, '#f4ead2'); };
    const eye = (x, y) => { p.n(0).ell(x, y, 3.9, 3.9, INK).ell(x, y, 2.9, 2.9, lens).rect(x - 1, y - 1, 3, 1, INK).rect(x, y - 1, 1, 3, INK).set(x - 2, y + 1, '#b4d8d4').set(x - 1, y + 2, '#b4d8d4'); };
    if (dir === 'left') {
      staff(8, -1); const a = st ? 18 - st * 4 : 15, z = st ? 18 + st * 4 : 20; p.n().rect(a, 40, 3, 4, s).rect(a - 3, 43 - (st < 0 ? 1 : 0), 6, 2, s); p.n().rect(z, 40, 3, 4, S).rect(z - 3, 43 - (st > 0 ? 1 : 0), 6, 2, S);
      p.n().ell(20, 35 + b, 7.5, 6.6, C).poly([12, 33 + b, 24, 31 + b, 26, 42, 13, 42], C); p.in(() => p.line(20, 33, 20, 42, c)); p.n().rect(12, 36 + b, 15, 2, c); p.n().ell(13.5, 37 + b, 1.7, 2, Y); // hunched back
      p.n().poly([24, 29 + b, 30, 31 + b, 31, 36 + b, 27, 34 + b], f);
      for (const [x, y] of [[13, 12], [18, 10], [23, 12]]) p.n(0).rect(x, y + b, 1, 4, INK);
      p.n(0).ell(11, 19.5 + b, 1.9, 3.5, INK).ell(10.7, 19.5 + b, 1, 2.4, lens); // the far lens, just in view
      p.n().ell(19, 20 + b, 7.6, 6.8, S).ell(17, 25 + b, 6.4, 4.6, S); p.in(() => p.ell(22, 26 + b, 3, 2, s));
      eye(15, 20 + b); p.rect(19, 20 + b, 4, 1, INK); p.n().poly([12, 21 + b, 8, 22 + b, 5, 25 + b, 7, 27 + b, 10, 26 + b, 13, 25 + b], l); p.n(0).set(7, 26 + b, s);
      p.n(0).poly([10, 27 + b, 18, 26 + b, 17, 29 + b, 12, 30 + b], '#40142a').line(11, 27 + b, 17, 26 + b, '#fff2cc').set(12, 28 + b, '#fff2cc').set(15, 28 + b, '#fff2cc').set(18, 25 + b, INK);
      p.n().poly([21, 21 + b, 25, 17 + b, 35, 11 + b, 33, 20 + b, 27, 26 + b, 22, 26 + b], S); p.in(() => p.poly([24, 21 + b, 32, 14 + b, 30, 20 + b, 25, 24 + b], E));
      p.n().rect(13, 30 + b, 14, 3, F).rect(12, 31 + b, 16, 2, F); p.in(() => p.rect(13, 32 + b, 14, 1, f)); p.n().limb([22, 33 + b, 16, 36 + b, 10, 33 + b], 2, f); p.n().ell(6.5, 31.5 + b, 2.5, 2.3, S); return;
    }
    [[10, L], [16, R]].forEach(([x, u]) => p.n().rect(x, 41, 3, 3 - u, s).rect(x - 1, 43 - u, 5, 2, S));
    p.n().rect(8, 32 + b, 14, 9 - b, C); p.in(() => p.rect(8, 40, 14, 1, c).rect(8, 35 + b, 14, 1, c)); if (dir === 'down') p.n().ell(14, 35.5 + b, 2.6, 2.1, Y).n(0).rect(13, 35 + b, 2, 1, '#8a5a24');
    if (dir === 'down') { p.n().rect(6, 32 + b, 3, 6, f); p.n().rect(6, 37 + b, 3, 2, S); staff(22, 1); p.n().rect(22, 31 + b, 4, 3, S); p.n().rect(25, 25 + b, 4, 4, S); } else staff(8, -1);
    p.n().poly([9, 19 + b, -1, 15 + b, 2, 22 + b, 7, 26 + b, 10, 25 + b], S); if (dir === 'down') p.in(() => p.poly([7, 20 + b, 2, 17 + b, 4, 22 + b, 8, 24 + b], E)); p.n().poly([21, 19 + b, 29, 13 + b, 28, 20 + b, 23, 25 + b, 20, 25 + b], S); if (dir === 'down') p.in(() => p.poly([23, 20 + b, 27, 16 + b, 26, 20 + b, 23, 23 + b], E));
    for (const [x, y] of [[10, 12], [15, 11], [19, 12]]) p.n(0).rect(x, y + b, 1, 4, INK); p.n().ell(15, 21 + b, 7.5, 7, S).rect(9, 21 + b, 12, 9, S); if (dir === 'up') p.in(() => p.rect(10, 26 + b, 10, 1, s).rect(12, 23 + b, 6, 1, s));
    if (dir === 'down') { eye(11, 20 + b); eye(19, 20 + b); p.n().rect(14, 21 + b, 3, 3, l).set(15, 24 + b, l).set(13, 23 + b, s).set(17, 23 + b, s); p.n(0).rect(10, 26 + b, 11, 3, '#40142a').rect(11, 26 + b, 9, 1, '#fff2cc').set(13, 27 + b, '#fff2cc').set(17, 27 + b, '#fff2cc').rect(12, 28 + b, 6, 1, '#a03c48').set(9, 25 + b, INK).set(21, 25 + b, INK); }
    p.n().rect(7, 29 + b, 16, 4, F).rect(8, 28 + b, 2, 2, F).rect(20, 28 + b, 2, 2, F); p.in(() => p.rect(7, 32 + b, 16, 1, f));
  },
};
function heroSheet(k) {
  const f = (dir, s, flip) => { const p = new Relief(36, 46); HERO_ART[k](p, dir, s === 1 ? 2 : 0, s === 2 ? 2 : 0, s ? 1 : 0, s === 1 ? 1 : s === 2 ? -1 : 0); if (flip) p.mirror(); return p.light().done(); };
  const row = (dir, flip) => [0, 1, 2].map(s => f(dir, s, flip)); return { down: row('down'), up: row('up'), left: row('left'), right: row('left', true) }; // turned before it is lit, so the light never swaps sides
}
const PLAYER = { skin: '#f3cfa4', hair: '#7a4a34', coat: '#bd4453', coatD: '#98343f', pants: '#4d5a7c', hat: '#3f8aa3', hatD: '#2f6b80', scarf: '#f6cf5b', pack: '#b07d52', feather: '#fff6df' };

// ---------- Tall grass ----------
function grassTile([d, m, l, tips], seed) {
  return art(T, T + 6, p => {
    const r = mulberry(seed);
    for (const [y, c, n] of [[13, d, 7], [20, m, 6], [27, m, 7]]) for (let i = 0; i < n; i++) { const x = 1 + i * 3.3 + r() * 2, h = 8 + r() * 4; p.poly([x - 1, y, x + 2.5, y, x + (r() - .5) * 5, y - h], c); if (c === m) p.line(x, y - 1, x + .5, y - h * .6, l); }
    for (let i = 0; i < 4; i++) if (r() < .75) { const x = 3 + r() * 17, y = 4 + r() * 16, c = tips[r() * tips.length | 0]; p.rect(x, y, 2, 2, c).set(x - 1, y, c).set(x, y - 1, c); }
  });
}

// ---------- Drifting particles, also used for attack effects ----------
function mote(x, k, px, py, t, s = 1) {
  const r = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(Math.round(px + a * s), Math.round(py + b * s), w * s, h * s); }, w = Math.sin(t * 4) > 0;
  switch (k) {
    case 'page': r(INK, -4, -3, 8, 7); r('#fff6df', -3, -2, 6, 5); r('#b89f78', -2, w ? -1 : 0, 4, 1); r('#b89f78', -2, 2, 3, 1); break;
    case 'star': r('#f6cf5b', -1, -3, 2, 6); r('#f6cf5b', -3, -1, 6, 2); if (w) r('#ffffff', -1, -1, 2, 2); break;
    case 'ash': r(w ? '#ffd978' : '#ee8a3a', -1, -1, 2, 2); break;
    case 'flame': r('#d9502e', -3, -2, 6, 6); r('#ee8a3a', -2, -5, 4, 8); r('#ffd978', -1, -1, 2, 4); break;
    case 'bubble': r('#ffffff', -2, -3, 4, 1); r('#8fcbd4', -2, 2, 4, 1); r('#ffffff', -3, -2, 1, 4); r('#8fcbd4', 2, -2, 1, 4); r('#ffffff', -1, -2, 1, 1); break;
    case 'leaf': r('#55703a', w ? -3 : -1, -1, w ? 6 : 3, w ? 2 : 4); r('#a5b55e', -1, 0, 3, 1); break;
    case 'petal': r('#e98a8f', -2, -1, w ? 4 : 2, 2); r('#fbd6cc', -1, -1, 1, 1); break;
    case 'spray': r('#ffffff', -1, -1, 2, 1); r('#ffffff', 2, 0, 2, 1); break;
    case 'drop': r('#3a789a', -2, -1, 4, 4); r('#8fcbd4', -1, -3, 2, 5); r('#ffffff', -1, 0, 1, 1); break;
    case 'confetti': r(['#bd4453', '#f6cf5b', '#3f8aa3', '#fff6df'][Math.abs(px * 7 + py | 0) >> 5 & 3], -1, -1, w ? 3 : 1, w ? 1 : 3); break;
    case 'note': r(INK, -3, 1, 4, 3); r(INK, 0, -5, 1, 7); r(INK, 0, -5, 4, 2); r('#f6cf5b', -2, 2, 2, 1); break;
    case 'snow': r('#ffffff', -1, -1, 2, 2); break;
    case 'spark': r(w ? '#ffffff' : '#ffd978', -1, -1, 2, 1); r('#ee8a3a', 1, 0, 1, 1); break;
    case 'steam': x.globalAlpha *= .5; r('#fffaf0', -2, -2, 4, 3); r('#fffaf0', 0, -4, 3, 3); x.globalAlpha = 1; break;
    case 'bolt': r(INK, -4, -4, 8, 8); r('#c3c9d0', -3, -3, 6, 6); r(INK, -1, -1, 2, 2); break;
    case 'heart': for (const [c, d] of [[INK, 1], ['#ff6a78', 0]]) { r(c, -4 - d, -3 - d, 3 + 2 * d, 4 + 2 * d); r(c, 1 - d, -3 - d, 3 + 2 * d, 4 + 2 * d); r(c, -3 - d, -2, 6 + 2 * d, 4 + d); r(c, -2 - d, 2, 4 + 2 * d, 1 + d); r(c, -1, 3, 2, 1 + d); } r('#ffd0d4', -3, -2, 1, 2); break;
    case 'orb': r('#73599b', -3, -3, 6, 6); r('#bfb0e4', -2, -2, 4, 4); r('#ffffff', -1, -2, 2, 2); break;
    case 'bump': r('#ffffff', -4, -1, 8, 2); r('#ffffff', -1, -4, 2, 8); r('#f6cf5b', -2, -2, 4, 4); break;
  }
}

const SPR = {}, FOLK = {}; // creature images / cached people
const loadSprites = () => Promise.all(ORDER.map(k => new Promise((ok, no) => { const i = new Image(); i.onload = () => { SPR[k] = i; ok(); }; i.onerror = () => no(new Error('sprite ' + k)); i.src = SPRITE_DATA[k]; })));
const tufts = {};
/** The tall-grass card tinted for a biome, as a 2D image (for bouts). */
function tuft(id) { if (!tufts[id]) { const c = canvas(24, 32), x = c.getContext('2d'), i = TILE3D.grass; x.drawImage(ATLAS_IMG, i % 8 * 32, (i >> 3) * 32, 24, 32, 0, 0, 24, 32); x.globalCompositeOperation = 'multiply'; x.fillStyle = BIOMES[id].t[2]; x.fillRect(0, 0, 24, 32); x.globalCompositeOperation = 'destination-in'; x.drawImage(ATLAS_IMG, i % 8 * 32, (i >> 3) * 32, 24, 32, 0, 0, 24, 32); tufts[id] = c; } return tufts[id]; }
const ATLAS_IMG = new Image(); ATLAS_IMG.src = ATLAS3D;
const IMG = {}; // props
function buildArt() {
  for (const k in PROPS) IMG[k] = PROPS[k]();
  Object.assign(IMG, { still: IMG.barrel, glowcap: IMG.mushroom, mhouse: IMG.mushroom, mhouse2: IMG.mushroom, mhouse3: IMG.mushroom, gobhouse: IMG.scrap, gobhouse2: IMG.scrap, gobhouse3: IMG.scrap, blackpine: IMG.nightpine, blackoak: IMG.nightpine, nightlamp: IMG.streetlamp, nightbloom: IMG.crystal, elfhouse: IMG.crystal, elfhouse2: IMG.crystal, elfhouse3: IMG.crystal, andpeak: IMG.peak, terrace: IMG.rampart, llama: IMG.pots, flagpole: IMG.banner, cairn: IMG.moonrock, dwarfhouse: IMG.stall, dwarfhouse2: IMG.stall, dwarfhouse3: IMG.stall }); MARKS.nightpalace = MARKS.observatory; MARKS.citadel = MARKS.castle; MARKS.toadhall = MARKS.hollow; MARKS.forge = MARKS.factory; // flat-view stand-ins
  for (const k in MARKS) IMG['m_' + k] = art(104, 104, MARKS[k]);
  IMG.mount = art(384, 232, p => { p.poly([2, 230, 60, 150, 120, 84, 150, 40, 192, 2, 232, 44, 268, 90, 330, 156, 382, 230], '#9c98a8'); p.in(() => { p.poly([192, 0, 120, 84, 160, 76, 190, 92, 224, 74, 268, 90], '#ffffff'); for (let i = 0; i < 5; i++) p.line(150 - i * 30, 108 + i * 26, 236 + i * 30, 92 + i * 26, '#ecd8ac', 6); p.poly([192, 2, 268, 90, 382, 230, 250, 230], '#807c90'); }); p.rect(168, 176, 48, 54, '#c8bcb4').rect(176, 186, 32, 44, '#38285c').rect(191, 186, 2, 44, '#ffe27a'); });
  IMG.falls = art(192, 132, p => { p.poly([2, 130, 10, 40, 40, 4, 66, 36, 126, 36, 158, 2, 184, 44, 190, 130], '#9aa4b8'); p.rect(54, 40, 86, 90, '#4aa4dc'); p.in(() => { for (let x = 56; x < 138; x += 7) p.rect(x, 42 + x % 11, 2, 84, '#e4f8ff'); }); });
  IMG.bridge = art(124, 54, p => p.rect(1, 2, 122, 50, '#8a5c40').rect(3, 5, 118, 44, '#d8a468').in(() => { for (let x = 9; x < 120; x += 9) p.rect(x, 5, 1, 44, '#a87048'); })); IMG.bridge2 = art(54, 124, p => p.rect(2, 1, 50, 122, '#8a5c40').rect(5, 3, 44, 118, '#d8a468').in(() => { for (let y = 9; y < 120; y += 9) p.rect(5, y, 44, 1, '#a87048'); }));
  for (const k of ['staffhall', 'toyworks', 'inn', 'bellhall']) IMG[k] = IMG.shop; for (const k of ['chorten', 'cabin', 'cabin2', 'mart', 'mart2', 'mart3', 'prayerwheel', 'plan']) IMG[k] = IMG.stall; for (const k of ['brazier', 'pyre']) IMG[k] = IMG.camp; IMG.parapet = IMG.rampart; IMG.flagline = art(8, 8, () => {}); IMG.ladder4 = IMG.ladder35 = IMG.steps15 = IMG.bridge2; // stand-ins for the flat view
  for (const k in BIOMES) IMG['g_' + k] = [1, 2, 3].map(s => grassTile(BIOMES[k].t, s * 31));
}
