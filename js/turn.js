'use strict';
// Gives flat sprites a body, so they turn round in the scene instead of flipping like a card.
// A sprite is inflated from its outline: the further a pixel is from the edge, the thicker it is there.
// The 2.5D view draws every pixel as a little block (gl.js); the 2D canvas slides thin slices past each other.
// Headings are radians seen from above: 0 faces left, PI / 2 the camera, PI right, -PI / 2 away.
const Turn = {
  ROUND: .2, // how fat a body gets, as a share of its width
  bodies: new Map(),
  body(im) { // {w, h, deep, px}: px is RGBA where alpha is 0 for nothing, else 128 + 4 x half the thickness
    let b = this.bodies.get(im); if (b) return b; const w = im.width, h = im.height, c = canvas(w, h), x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const px = new Uint8Array(x.getImageData(0, 0, w, h).data), W = w + 2, d = new Float32Array(W * (h + 2)); let deep = 0;
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) d[(y + 1) * W + X + 1] = px[(y * w + X) * 4 + 3] > 127 ? 1e3 : 0;
    const near = (i, s) => { if (d[i]) d[i] = Math.min(d[i], d[i - s] + 1, d[i - s * W] + 1, d[i - s * W - 1] + 1.41, d[i - s * W + 1] + 1.41); };
    for (let y = 1; y <= h; y++) for (let X = 1; X <= w; X++) near(y * W + X, 1); for (let y = h; y; y--) for (let X = w; X; X--) near(y * W + X, -1);
    const C = Math.min(30, w * this.ROUND); for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) { const i = (y * w + X) * 4, e = d[(y + 1) * W + X + 1]; if (!e) { px[i + 3] = 0; continue; } const q = Math.round(C * Math.sin(Math.min(1, e / C) * Math.PI / 2)); deep = Math.max(deep, q); px[i + 3] = 128 + q * 4; }
    this.bodies.set(im, b = { w, h, deep, px, cuts: [] }); return b;
  },
  /** One slice for the 2D canvas: what is left of the sprite z pixels off its middle, sides in shade. */
  cut(b, z) {
    return b.cuts[z] ||= (() => { const c = canvas(b.w, b.h), x = c.getContext('2d'), m = x.createImageData(b.w, b.h); for (let i = 0; i < b.px.length; i += 4) { const e = (b.px[i + 3] - 128) / 4; if (b.px[i + 3] < 128 || z > e + .5) continue; const k = z && e - z > 1.6 ? .8 : 1; m.data[i] = b.px[i] * k; m.data[i + 1] = b.px[i + 1] * k; m.data[i + 2] = b.px[i + 2] * k; m.data[i + 3] = 255; } x.putImageData(m, 0, 0); return c; })();
  },
  /** Draw a turned sprite on a 2D canvas, standing at (cx, by) and k times its size. */
  draw(x, im, cx, by, k, yaw, kh = k) {
    const b = this.body(im), s = Math.sin(yaw), c = Math.cos(yaw), put = (z, q) => { x.save(); x.translate(cx + z * s * k, by); x.scale((c < 0 ? -1 : 1) * Math.max(.3, Math.abs(c)), 1); x.drawImage(q, -b.w * k / 2, -b.h * kh, b.w * k, b.h * kh); x.restore(); };
    if (Math.abs(s) < .03) { put(0, this.cut(b, 0)); return; } const D = b.deep, back = Math.abs(s) > .5 ? D : 1; for (let i = -back; i <= D; i++) put(c < 0 ? -i : i, this.cut(b, Math.abs(i)));
  },
  /** How far to turn a creature's picture so that it looks along a heading. Most are drawn looking left. */
  yaw: (sp, heading) => DEX[sp].right ? heading - Math.PI : heading,
  /** Ease a creature round with a little swing. It passes the camera side, and leans into the way it walks. */
  swing(u, dt) {
    const to = u.moving ? (u.vz > 0 ? .6 * u.vz : .4 * u.vz) : .2 + Math.sin(u.ph * .9) * .1, goal = u.face ? Math.PI - to : to; u.heading ??= goal; u.spin ||= 0;
    for (let n = Math.ceil(dt / .02), s = dt / n; n > 0; n--) { u.spin += ((goal - u.heading) * 75 - u.spin * 12) * s; u.heading += u.spin * s; }
  },
  /** People are drawn from four sides. They turn the short way round, and each side is turned to fill the gaps. Returns {dir, yaw}. */
  SIDES: { left: 0, down: Math.PI / 2, right: Math.PI, up: -Math.PI / 2 },
  person(o, dt) {
    const wrap = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI, goal = this.SIDES[o.dir]; o.heading ??= goal; const gap = wrap(goal - o.heading); o.heading = Math.abs(gap) < .04 ? goal : o.heading + gap * (1 - Math.exp(-15 * dt));
    let dir = o.dir, best = 9; for (const k in this.SIDES) { const a = Math.abs(wrap(o.heading - this.SIDES[k])); if (a < best - .001) { best = a; dir = k; } } return { dir, yaw: wrap(o.heading - this.SIDES[dir]) };
  },
};
