'use strict';
// Painted stages for the title and character select, plus the tween clock and screen wipe.
const Fx = {
  wipe: 0, tweens: [],
  tween(ms, fn) { return new Promise(r => this.tweens.push({ t: 0, ms: ms / SPEED, fn, r })); },
  tick(dt) { this.tweens = this.tweens.filter(w => { w.t += dt * 1000; const p = Math.min(1, w.t / w.ms); w.fn(p); if (p === 1) w.r(); return p < 1; }); },
  close() { return this.tween(380, p => { this.wipe = p; }); }, open() { return this.tween(380, p => { this.wipe = 1 - p; }); },
};

const backdrops = {};
function backdrop(id, W, H, hz) { // painted at half resolution to match the doubled battle sprites
  const key = [id, W, H, hz].join(); if (backdrops[key]) return backdrops[key];
  for (const k in backdrops) delete backdrops[k];
  const B = BIOMES[id], w = Math.ceil(W / 2), h = Math.ceil(H / 2), z = hz >> 1, c = canvas(w, h), x = c.getContext('2d'), r = mulberry(id.length * 91 + id.charCodeAt(1));
  const [a, b] = B.sky.map(hex); for (let y = 0; y < z; y++) { const f = Math.min(1, Math.floor(y / z * 7) / 6), m = a.map((v, i) => Math.round(v + (b[i] - v) * f)); x.fillStyle = `rgb(${m})`; x.fillRect(0, y, w, 1); if (y % Math.ceil(z / 7) === 0 && y) for (let i = 0; i < w; i += 4) x.fillRect(i, y - 1, 2, 1); }
  if (id === 'observatory') { x.fillStyle = '#f6cf5b'; for (let i = 0; i < 40; i++) x.fillRect(r() * w, r() * z * .8, 1, 1); }
  x.fillStyle = B.g[1]; for (let i = 0; i < w; i++) { const k = 7 + Math.sin(i * .045 + 1) * 4 + Math.sin(i * .11) * 2; x.fillRect(i, z - k, 1, k + 2); }
  x.globalAlpha = 1; if (B.mark) { const m = IMG['m_' + B.mark]; x.drawImage(m, Math.round(w * .44 - 52), z - 97); }
  for (let i = -6; i < w + 10; i += 15 + r() * 9) { if (B.mark && Math.abs(i - w * .44) < 44) continue; const im = IMG[B.walls[r() < .65 ? 0 : 1]]; x.drawImage(im, Math.round(i - im.width / 2), z + 3 - im.height + (r() * 4 | 0)); }
  x.fillStyle = B.g[0]; x.fillRect(0, z, w, h - z); x.fillStyle = B.g[1]; x.fillRect(0, z, w, 1);
  for (let y = z + 5, n = 0; y < h; y += 5 + n, n++) for (let i = -(r() * 30); i < w; i += 18 + r() * 40) { x.fillStyle = r() < .5 ? B.g[1] : B.g[2]; x.fillRect(i, y, 6 + n * 2 + r() * 8, 1); }
  for (let i = 0; i < 12; i++) { const g = IMG['g_' + id][i % 3]; x.drawImage(g, Math.round(r() * w), z + 2 + (r() * 12 | 0) - 14); }
  return backdrops[key] = c;
}
const SELECT = { g: ['#7c8098', '#686c86', '#9094aa'], p: ['#a8a0a0', '#888084'], t: ['#30344c', '#565c78', '#8088a0', ['#c8c8d8']], sky: ['#1c1c3c', '#806078'], walls: ['blackpine', 'blackoak'], props: ['moonrock', 'blackoak', 'column'] };
const landOf = id => BIOMES[id] || SELECT;
const stages = {};
function stage(id) {
  if (stages[id]) return stages[id]; const B = landOf(id), r = mulberry(id.length * 91 + id.charCodeAt(1)), w = 40 * T, h = 24 * T, c = canvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), items = [];
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) im.data.set([...turf(id, X + 900, y + 400), 255], (y * w + X) * 4); x.putImageData(im, 0, 0);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = '#8fa4c8'; const add = (n, X, d, s = 1, big) => { items.push({ n, x: X, d, s }); const q = (big ? 48 : 20) * s; x.beginPath(); x.ellipse((X + 20) * T + q * .3, h - d * T + 2, q * 1.15, q * .6, 0, 0, 7); x.fill(); };
  if (id === 'select') { add('bonfire', 0, 6.4, 1.15); for (const [n, X, d, s] of [['column', -3.3, 8.2, 1], ['column', 3.5, 8.6, 1.15], ['moonrock', -2.2, 9.5, 1], ['moonrock', 4.6, 7.2, .8], ['stone0', -4.7, 7.4, 1.3]]) add(n, X, d, s); }
  else if (B.mark) add('m_' + B.mark, -2.4, 15, 1.15, 1); else if (B.back) { B.back.forEach((n, i) => add(n, [-3.4, 1.2, 5.2][i], 14.6 + i % 2, 1.35, 1)); } else if (CLIMB.includes(id)) for (const [X, d, s] of [[-5, 15, 1.9], [-1.6, 16, 2.3], [2.4, 15.4, 1.8], [5.4, 15, 2.1]]) add('peak', X, d, s); else { add('lab', -3, 14.5, 1, 1); add('shop', 3.4, 15, 1, 1); }
  for (const [d, step] of [[13.2, 1.5], [17.5, 1.3], [20.5, 1.2]]) for (let X = -14; X < 15; X += step * (.8 + r() * .5)) { if (id !== 'select' && d < 17 && X > -5.3 && X < (B.mark ? .5 : 7)) continue; const w = B.walls[r() < .68 ? 0 : 1]; add(w, X, d + r() * .8, 1.05 + r() * .3); }
  for (let i = 0; i < 9 && id !== 'select'; i++) add(pickOf2(B.props, r), (r() < .5 ? -1 : 1) * (3.6 + r() * 4), 8.5 + r() * 3.5, .85);
  const grass = []; for (let i = 0; i < 9 && id !== 'select'; i++) { const X = -8 + r() * 16, d = 8.4 + r() * 3; for (let k = 0; k < 3; k++) grass.push([X + k, d]); }
  return stages[id] = { items, grass, g: R3.upload(c, new Uint8Array([255, 0, 0, 255]), 1, 1) };
}
const skies = {};
function sky(id, W, hz) { const k = [id, W, hz].join(); if (skies[k]) return skies[k]; const c = canvas(W, hz + 8), x = c.getContext('2d'), [a, b] = landOf(id).sky.map(hex), r = mulberry(7); for (let y = 0; y < hz + 8; y++) { const f = Math.min(1, Math.floor(y / hz * 12) / 11); x.fillStyle = `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * f))})`; x.fillRect(0, y, W, 1); }
  if (id === 'observatory' || id === 'select') { x.fillStyle = '#fff4d0'; x.beginPath(); x.arc(W * .68, hz * .42, 11, 0, 7); x.fill(); x.fillStyle = `rgb(${a})`; x.beginPath(); x.arc(W * .68 - 5, hz * .42 - 3, 9.5, 0, 7); x.fill(); x.fillStyle = '#ffe27a'; for (let i = 0; i < 60; i++) x.fillRect(r() * W, r() * hz, r() < .2 ? 2 : 1, 1); } else if (id !== 'caldera') { x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 7; i++) { const X = r() * W, Y = r() * hz * .6; for (let j = 0; j < 4; j++) x.fillRect(X + j * 7 - r() * 8, Y + (j % 2) * 3, 20 + r() * 24, 5); } } return skies[k] = c; }
function drawArena(x, W, H, id, hz, t, pads) {
  if (!R3.ok || R3.lost()) { x.drawImage(backdrop(BIOMES[id] ? id : 'observatory', W, H, hz), 0, 0, Math.ceil(W / 2) * 2, Math.ceil(H / 2) * 2); return null; }
  const S = stage(id), B = landOf(id), foc = H * 1.1, p = .1, ey = 1.5, D = 8, view = sx => R3.aim(W, H, { x: sx, y: ey - D * Math.sin(p), z: -D * Math.cos(p), D, p, foc, oy: H / 2 - foc * Math.tan(p) - hz, near: .5 }), fog = { c: R3.c01(B.sky[1]), a: 13, b: 20 };
  view(0); const spots = pads && pads.map(q => R3.unproject(q[0], q[1])); view(Math.sin(t * .35) * .22); x.drawImage(sky(id, W, hz), 0, 0); R3.begin(Math.min(Game.Q, Game.cap), null);
  for (const o of S.items) R3.put(o.n, o.x, 0, -o.d, o.s); if (B.mark === 'windmill') R3.put('sails', -2.4, 2.93, -13.7, 1.15); const gc = R3.c01(B.t[2]); for (const [X, d] of S.grass) R3.put('grass', X, 0, -d, 1, gc);
  R3.flush(t, fog, [0, 0, 0], { sails: -t * .7 }); R3.planes(t, fog); R3.plane(0, [-20, -24, 20, 0], 0, { g: S.g }); R3.plane(5, [-60, -70, 60, -24], -.02, { col: [...R3.c01(B.g[1]), 1] });
  if (spots) { R3.blend(true); spots.forEach(([X, z], i) => { const r = i ? 1.15 : 1.75, c = R3.c01(B.p[0]), e = R3.c01(B.p[1]); R3.disc(X, z + .06, r * 1.08, r * .62, .9, e, .01); R3.disc(X, z, r, r * .56, 1, c, .02); R3.disc(X, z, r * .72, r * .4, .5, e, .03); }); R3.blend(false); }
  x.drawImage(R3.canvas, 0, 0, W, H);
  if (B.night) nightfall(x, W, H, .55, [[-2.4, 2, -14.5, 4.5], ...S.items.filter(o => GLOW[o.n]).map(o => [o.x, 1, -o.d, 2])].map(([X, Y, Z, r]) => { const q = R3.project(X, Y, Z); return [q.x, q.y, r * T * q.k, '#c8a8f8', 1]; }), t);
  return spots && spots.map(([X, z]) => { const q = R3.project(X, 0, z); return [Math.round(q.x), Math.round(q.y)]; });
}
