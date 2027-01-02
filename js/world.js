'use strict';
// World: an island of 5 x 3 regions, each a hand-ruled but seeded layout, crossed by one river. Same map every time.
// East of it, out of sight past a strip of nothing, lies the way up the mountain: one region wide and three tall.
const RW = 28, RH = 22, MW = RW * 5, CLX = RW * 6, WW = RW * 7, WH = RH * 5, CH = RH * 3, Y0 = RH * 2, CX = 14, CY = 11; // Y0: where the lowlands start, south of the dwarves' mountain
const GROUND = 0, PATH = 1, LIQ = 2, GRASS = 3;
const kind = new Uint8Array(WW * WH), solid = new Uint8Array(WW * WH), open = new Uint8Array(WW * WH), raised = new Uint8Array(WW * WH);
const at = (x, y) => y * WW + x, inside = (x, y) => x >= 0 && y >= 0 && x < WW && y < WH;
const cellId = (rx, ry) => rx > 5 ? CLIMB[Math.min(ry, 2)] : WORLD[ry]?.[rx] || null;
const regionAt = (x, y) => { const rx = x >= CLX - RW / 2 ? 6 : clamp(Math.floor(x / RW), 0, 4), ry = clamp(Math.floor(y / RH), 0, 4); let id = cellId(rx, ry); for (let k = ry + 1; !id; k++) id = cellId(rx, k); return id; };
const regionPos = id => { for (let y = 0; y < 5; y++) { if (CLIMB[y] === id) return [6, y]; const x = WORLD[y].indexOf(id); if (x >= 0) return [x, y]; } };
const CELLS = LANDS.map(id => [...regionPos(id), id]);
const centre = id => { const [x, y] = regionPos(id); return [x * RW + CX, y * RH + CY]; };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

const propRows = Array.from({ length: WH }, () => []); // drawn bottom-anchored, sorted by row
const things = new Map();  // tile index -> {type,...} you can interact with
const npcs = [], pickups = [], ground = {};
const prop = (img, x, y, o = {}) => { propRows[y].push({ img, x: x * T + 12 + (o.dx || 0), y: y * T + 22 + (o.dy || 0), X: x + .5 + (o.dx || 0) / T, Z: y + .5, up: raised[at(x, y)] }); solid[at(x, y)] = 1; };

// ---------- The river, the coast and the bridges ----------
const river = new Uint8Array(WW * WH), deck = new Uint8Array(WW * WH), BRIDGES = [], FALLS = { X: 89.5, Z: Y0 + 1.6 }, MOUNT = { X: 70, Z: Y0 + RH + 4 };
const RIDGE = [[3, 0, 9]]; // bare rock behind the capital: [region x, region y, height]
const lift = new Float32Array(WW * WH), HW = WW / 2 + 1, HH = WH / 2 + 1, hills = new Float32Array(HW * HH);
const hillAt = (x, z) => { const u = clamp(x / 2, 0, HW - 1.001), v = clamp(z / 2, 0, HH - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * HW + i; return (hills[k] * (1 - a) + hills[k + 1] * a) * (1 - b) + (hills[k + HW] * (1 - a) + hills[k + HW + 1] * a) * b; };
/** Height of the ground anywhere: the tier, the slope of a stair, or the roll of the land. */
const elev = (x, z) => { for (const s of STAIRS) if (x > s.x0 - .3 && x < s.x1 + .3 && z >= s.z0 && z <= s.z1) return s.lo + (s.hi - s.lo) * (s.z1 - z) / (s.z1 - s.z0); return lift[at(clamp(Math.floor(x), 0, WW - 1), clamp(Math.floor(z), 0, WH - 1))] + hillAt(x, z); };
const tierOf = (rx, ry) => { const r = RIDGE.find(r => r[0] === rx && r[1] === ry); return r ? r[2] : cellId(rx, ry) ? 0 : null; }; // null: sea
/** It falls from the peaks beside the dwarves, runs south under two bridges and parts: one arm to the delta, one to the goblins' vats. */
const COURSE = [[1.5, [89.5, -19.5], [89.5, -1.5]], [1.5, [89.5, 4], [89.5, 16], [87.8, 21], [88.2, 25], [89.5, 28], [89.5, 37]], [1.5, [89.5, 37], [87, 41], [82, 45], [78.5, 49], [78.5, 58], [74, 62], [71, 65]], [1, [78.5, 58], [80.5, 63]], [1.5, [89.5, 37], [93, 40.5], [103, 40.5], [109, 43], [114, 46.5], [118, 49.5]], [3.1, [118.5, 50], [119.5, 50]]];
const BEND = { wyrmridge: { left: 3 }, springs: { left: -3, down: 0 }, wharf: { right: -3 }, rustworks: { left: 3 } }; // where paths meet the river, they meet it squarely
function carve() {
  const wet = (x, y, sweet = 1) => { if (x < 0 || y < 0 || x >= MW || y >= WH) return; const i = at(x, y); kind[i] = LIQ; river[i] = sweet; };
  for (const [r, ...pts] of COURSE) for (let n = 0; n + 1 < pts.length; n++) { const [a, b] = [pts[n][0], pts[n][1] + Y0], [c, d] = [pts[n + 1][0], pts[n + 1][1] + Y0], L = Math.ceil(Math.hypot(c - a, d - b) * 4); for (let k = 0; k <= L; k++) { const X = a + (c - a) * k / L, Y = b + (d - b) * k / L; for (let y = Math.floor(Y - r); y <= Y + r; y++) for (let x = Math.floor(X - r); x <= X + r; x++) if (Math.hypot(x + .5 - X, y + .5 - Y) <= r + .02) wet(x, y, x < 116); } }
  const n = (a, b) => noiseTab[(b & 127) * NZ + (a & 127)];
  for (let y = Y0; y < WH; y++) for (let x = 0; x < MW; x++) { // the shore: ragged edges and rounded corners, wherever a lowland meets the sea
    const rx = x / RW | 0, ry = y / RH | 0, lx = x % RW, ly = y % RH, sea = (a, b) => a < 0 || a > 4 || b > 4 || tierOf(a, b) === null, dx = Math.min(sea(rx - 1, ry) ? lx : 99, sea(rx + 1, ry) ? RW - 1 - lx : 99), dy = Math.min(sea(rx, ry - 1) ? ly : 99, sea(rx, ry + 1) ? RH - 1 - ly : 99), e = Math.min(dx, dy), q = n(x * 9 + 11, (y - Y0) * 9 + 5);
    if (e < 1 + (q > .42) + (q > .62 && e < 2) || (dx < 7 && dy < 7 && Math.hypot(7 - dx, 7 - dy) > 6.6 + q)) wet(x, y);
  }
  for (const [x, y, r] of [[69, 64, 1.3], [75, 64, 1.6], [64, 63.6, 1], [79, 64.5, .9]]) for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) if (Math.hypot(i, j * 1.3) <= r && inside(x + i, Y0 + Math.floor(y) + j)) { const k = at(x + i, Y0 + Math.floor(y) + j); isle.add(k); }
}
const isle = new Set(); // sandbanks in the delta
function genBridges() {
  const seen = new Set(); for (let y = 0; y < WH; y++) for (let x = 0; x < MW; x++) { if (!deck[at(x, y)] || seen.has(at(x, y))) continue; const q = [[x, y]]; let a = x, b = x, c = y, d = y; seen.add(at(x, y)); while (q.length) { const [u, v] = q.pop(); a = Math.min(a, u); b = Math.max(b, u); c = Math.min(c, v); d = Math.max(d, v); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = at(u + i, v + j); if (deck[k] && !seen.has(k)) { seen.add(k); q.push([u + i, v + j]); } } }
    const along = solid[at(a - 1, c)] || solid[at(b + 1, c)] ? 0 : 1, B = { X: (a + b + 1) / 2, Z: (c + d + 1) / 2, along }; BRIDGES.push(B); propRows[c].push({ img: along ? 'bridge' : 'bridge2', x: B.X * T, y: c * T + (along ? 52 : 84), X: B.X, Z: B.Z, fix: 1, under: 1 }); }
}
/** The roll of the lowlands: each land has its own height, blended into the next. Sea, river and cliff feet stay at nought; lakes and houses get level ground. */
function genHills() {
  const far = new Float32Array(WW * WH).fill(99), q = [], N = (x, y) => noiseTab[((y * 2.3 | 0) & 127) * NZ + ((x * 2.3 | 0) & 127)];
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) { const i = at(x, y), id = x < MW ? cellId(x / RW | 0, y / RH | 0) : null; if (!id || y < Y0 || (kind[i] === LIQ && river[i]) || deck[i] || isle.has(i) || (y - Y0 < 5 && id !== 'woods' && id !== 'meadow') || (id === 'hub' && (y - Y0) % RH < 10)) { far[i] = 0; q.push(i); } }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % WW, y = i / WW | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (inside(x + a, y + b)) { const k = at(x + a, y + b); if (far[k] > far[i] + 1) { far[k] = far[i] + 1; q.push(k); } } }
  const high = (x, y) => { let s = 0, w = 0; for (let b = -6; b <= 6; b += 3) for (let a = -6; a <= 6; a += 3) { const X = clamp(x + a, 0, MW - 1), Y = clamp(y + b, Y0, WH - 1), id = cellId(X / RW | 0, Y / RH | 0); if (id) { s += HEIGHT[id] || 0; w++; } } return w ? s / w * HILL : 0; }, lock = new Uint8Array(HW * HH);
  for (let j = 0; j < HH; j++) for (let i = 0; i < HW; i++) { const x = Math.min(i * 2, WW - 1), y = Math.min(j * 2, WH - 1); let f = 99; for (const [a, b] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) if (inside(x + a, y + b)) f = Math.min(f, far[at(x + a, y + b)]); const k = j * HW + i; if (f < 2 || x >= MW) { lock[k] = 1; continue; } const s = Math.min(1, (f - 1) / 8); hills[k] = high(x, y) * s * s * (3 - 2 * s) * (.78 + .44 * N(x, y)); }
  const level = (x0, y0, x1, y1) => { const a = Math.floor(x0 / 2), b = Math.ceil(x1 / 2), c = Math.floor(y0 / 2), d = Math.ceil(y1 / 2); let s = 0, n = 0; for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (!lock[j * HW + i]) { s += hills[j * HW + i]; n++; } if (n) for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) if (lock[j * HW + i] !== 1) { hills[j * HW + i] = s / n; lock[j * HW + i] = 2; } };
  const seen = new Set(); for (let y = Y0; y < WH; y++) for (let x = 0; x < MW; x++) { const i = at(x, y); if (kind[i] !== LIQ || river[i] || seen.has(i)) continue; const c = [[x, y]]; let a = x, b = x, e = y, f = y; seen.add(i); while (c.length) { const [u, v] = c.pop(); a = Math.min(a, u); b = Math.max(b, u); e = Math.min(e, v); f = Math.max(f, v); for (const [g, h] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = at(u + g, v + h); if (inside(u + g, v + h) && kind[k] === LIQ && !river[k] && !seen.has(k)) { seen.add(k); c.push([u + g, v + h]); } } } level(a, e, b + 1, f + 1); }
  for (const row of propRows) for (const p of row) if (p.big && p.big < 8 && p.Z > Y0 && p.X < MW) { const w = p.big / 2; level(p.X - w, p.Z - Math.min(w, 1.5), p.X + w, p.Z + Math.min(w, 1.5)); }
  for (let t = 0; t < 4; t++) { const o = hills.slice(); for (let j = 1; j < HH - 1; j++) for (let i = 1; i < HW - 1; i++) { const k = j * HW + i; if (!lock[k]) hills[k] = (o[k] * 2 + o[k - 1] + o[k + 1] + o[k - HW] + o[k + HW]) / 6; } }
}
/** How high the ground stands at a spot: bridges arch a little. */
function rise(x, z) { if (!deck[at(clamp(Math.floor(x), 0, WW - 1), clamp(Math.floor(z), 0, WH - 1))] && !BRIDGES.some(b => Math.abs(x - b.X) < (b.along ? 2.6 : 1.1) && Math.abs(z - b.Z) < (b.along ? 1.1 : 2.6))) return 0; for (const b of BRIDGES) { const u = b.along ? x - b.X : z - b.Z, v = b.along ? z - b.Z : x - b.X; if (Math.abs(u) < 2.6 && Math.abs(v) < 1.3) return .34 * (1 - (u / 2.6) ** 2); } return 0; }

/** The mountain path: terraces between cliffs, narrowing toward the top, with clouds on either side. */
function genClimb() {
  const r = mulberry(4242), half = y => 5.6 + 7 * y / CH + (noiseTab[((y * 7) & 127) * NZ + 31] - .5) * 2.4, X0 = CLX + CX; const lay = (x, y) => { kind[at(X0 + x, y)] = PATH; }, walk = (x, y, X, Y) => { for (;;) { for (const a of [-1, 0]) for (const b of [-1, 0]) if (y + b >= 0 && y + b < CH) lay(x + a, y + b); if (x !== X) x += Math.sign(X - x); else if (y !== Y) y += Math.sign(Y - y); else break; } };
  for (let y = 0; y < CH; y++) for (let x = -CX; x < CX; x++) { const i = at(X0 + x, y); lift[i] = [60, 52, 44, 36, 28, 20].filter(b => y < b).length * 1.5; if (Math.abs(x + .5) > half(y) || y < 2 || y > 64) { kind[i] = LIQ; solid[i] = 1; } }
  const bands = [60, 52, 44, 36, 28, 20]; let x = 0, y = 64; bands.forEach((b, n) => { const g = Math.round((n % 2 ? -1 : 1) * (half(b) - 2.6)); walk(x, y, x, b + 4); walk(x, b + 4, g, b + 4); walk(g, b + 4, g, b - 3); STAIRS.push({ x0: X0 + g - 1, x1: X0 + g + 1, z0: b, z1: b + 3, lo: n * 1.5, hi: n * 1.5 + 1.5 }); propRows[b].push({ img: 'steps15', x: (X0 + g) * T, y: (b + 3) * T, X: X0 + g, Z: b + 1.5, fix: 1, under: 1, E: n * 1.5 }); x = g; y = b - 3; }); walk(x, y, 0, y); walk(0, y, 0, 8);
  for (const c of [55, 33]) for (let j = -1; j < 2; j++) for (let i = -2; i < 3; i++) lay(i, c + j); for (let j = -5; j < 6; j++) for (let i = -5; i < 6; i++) if (Math.hypot(i, j * 1.15) < 5.2) lay(i, 8 + j);
  CLIMB.forEach((id, ry) => { const cy = ry * RH + CY; prop('camp', X0 - 1, cy - 1); things.set(at(X0 - 1, cy - 1), { type: 'camp', id }); });
  for (const b of bands) for (let x = -CX; x < CX; x++) { const i = at(X0 + x, b); if (kind[i] === PATH || kind[i] === LIQ) continue; raised[i] = 1; prop(x % 2 ? 'peak' : r() < .6 ? 'snowpine' : 'peak', X0 + x, b, { dx: (r() * 5 | 0) - 2 }); }
  for (let y = 3; y < 64; y++) for (let x = -CX; x < CX; x++) { const i = at(X0 + x, y), B = BIOMES[CLIMB[y / RH | 0]]; if (kind[i] !== GROUND || solid[i] || [[1, 0], [-1, 0]].some(([a]) => kind[i + a] === PATH)) continue; const q = noiseTab[((y * 13) & 127) * NZ + ((x * 13 + 400) & 127)]; if (q > .62) kind[i] = GRASS; else if (r() < .13) prop(pickOf2(B.props, r), X0 + x, y, { dx: (r() * 6 | 0) - 3 }); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283 + .31, x = Math.round(Math.cos(a) * 5), y = 8 + Math.round(Math.sin(a) * 4.3); if (kind[at(X0 + x, y)] !== LIQ && Math.abs(x) > 1 && !solid[at(X0 + x, y)]) prop('column', X0 + x, y); }
  npcs.push({ key: 'champ', name: 'Ondine', look: { hair: '#c9b8a8', coat: '#73599b', coatD: '#5a447c', skin: '#8a5a42', scarf: '#f6cf5b' }, x: X0, y: 6, px: X0 * T, py: 6 * T, dir: 'down', X: X0 + .5, Z: 6.5, home: [X0 + .5, 6.5, 'down'], region: 'summit' });
  for (const x of [-1, 0]) { things.set(at(X0 + x, 64), { type: 'exit' }); solid[at(X0 + x, 64)] = 1; } propRows[64].push({ img: 'cairn', x: (X0 - 1.5) * T, y: 64 * T + 22, X: X0 - 1.7, Z: 64.4 }, { img: 'cairn', x: (X0 + 1.5) * T, y: 64 * T + 22, X: X0 + 1.7, Z: 64.4 });
  const q = [[X0, 62]], seen = new Set(); while (q.length) { const [x, y] = q.pop(), i = at(x, y); if (!inside(x, y) || seen.has(i) || solid[i]) continue; seen.add(i); open[i] = 1; q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  const free = [...seen].filter(i => kind[i] === GROUND); for (const [n, item] of ['tonic', 'dust', 'phial', 'feast', 'dust', 'tea'].entries()) { const i = free[Math.floor((n + r()) / 6 * free.length)]; pickups.push({ key: 'p_climb_' + n, x: i % WW, y: i / WW | 0, item, n: 2 }); }
}

function genRegion(id, rx, ry) {
  const B = BIOMES[id], ox = rx * RW, oy = ry * RH, r = mulberry(1009 * (rx + 1) + 97 * (ry - 1)), ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  const K = (x, y) => kind[at(ox + x, oy + y)], set = (x, y, v) => { if (x >= 0 && y >= 0 && x < RW && y < RH) kind[at(ox + x, oy + y)] = v; };
  const wetAt = (x, y) => x >= 0 && y >= 0 && x < RW && y < RH && river[at(ox + x, oy + y)], lay = (x, y) => { if (wetAt(x, y)) deck[at(ox + x, oy + y)] = 1; else set(x, y, PATH); };
  const stamp = (x, y) => { for (const a of [-1, 0]) for (const b of [-1, 0]) lay(x + a, y + b); };
  const walk = pts => { for (let i = 0; i + 1 < pts.length; i++) { let [x, y] = pts[i]; const [X, Y] = pts[i + 1]; while (x !== X || y !== Y) { stamp(x, y); if (x !== X) x += Math.sign(X - x); else y += Math.sign(Y - y); } stamp(x, y); } };
  const hub = id === 'hub', R = hub ? 4 : 2;
  const gates = { up: !!cellId(rx, ry - 1) && !hub && id !== 'castle', down: !!cellId(rx, ry + 1) && id !== 'castle' && id !== 'puna', left: !!cellId(rx - 1, ry), right: rx < 4 && !!cellId(rx + 1, ry) }, bend = BEND[id] || {}; // the mountain closes the way north from Crossing Green

  // paths from each gate to a plaza in the middle
  const wob = () => ri(2, 4) * (r() < .5 ? -1 : 1) * (hub ? 0 : 1), a = bend.up ?? wob(), b = bend.down ?? wob(), c = bend.left ?? wob(), d = bend.right ?? wob();
  if (gates.up) walk([[CX, 0], [CX, 3], [CX + a, 3], [CX + a, 7], [CX, 7], [CX, CY]]);
  if (gates.down) walk([[CX, RH], [CX, RH - 3], [CX + b, RH - 3], [CX + b, 16], [CX, 16], [CX, CY]]);
  if (gates.left) walk([[0, CY], [3, CY], [3, CY + c], [8, CY + c], [8, CY], [CX, CY]]);
  if (gates.right) walk([[RW, CY], [RW - 3, CY], [RW - 3, CY + d], [20, CY + d], [20, CY], [CX, CY]]);
  if (id === 'foothills') walk([[5, 0], [5, 6], [8, 6], [8, CY]]); if (id === 'puna') for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) lift[at(ox + x, oy + y)] = 4;
  for (let y = hub ? -2 : -R; y <= R; y++) for (let x = -R - 1; x <= R; x++) lay(CX + x, CY + y);

  const reserve = new Set(), res = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) reserve.add((y + j) * RW + x + i); };
  const free = (x, y) => x > 0 && y > 0 && x < RW - 1 && y < RH - 1 && !reserve.has(y * RW + x) && K(x, y) !== PATH && !wetAt(x, y);
  const building = (img, x, y, w, h, t) => { // top-left tile and footprint
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { solid[at(ox + x + i, oy + y + j)] = 1; set(x + i, y + j, GROUND); if (t) things.set(at(ox + x + i, oy + y + j), t); }
    propRows[oy + y + h - 1].push({ img, x: (ox + x) * T + w * 12, y: (oy + y + h) * T - 1, X: ox + x + w / 2, Z: oy + y + h / 2, big: w }); res(x - 1, y - 2, w + 2, h + 4);
  };
  const npc = o => { o.x += ox; o.y += oy; o.px = o.x * T; o.py = o.y * T; o.dir ||= 'down'; o.X = o.x + .5; o.Z = o.y + .5; o.home = [o.X, o.Z, o.dir]; o.region = id; npcs.push(o); reserve.add((o.y - oy) * RW + o.x - ox); };

  let wardenAt;
  if (hub) {
    for (let y = 0; y < 9; y++) for (let x = 5; x < 23; x++) if (((x + .5 - CX) / 8.3) ** 2 + ((y + .5 - 4) / 4.4) ** 2 < 1 || (y === 8 && x > 11 && x < 16)) { solid[at(ox + x, oy + y)] = 1; set(x, y, GROUND); reserve.add(y * RW + x); }
    propRows[oy + 7].push({ img: 'mount', x: (ox + CX) * T, y: (oy + 8) * T, X: MOUNT.X, Z: MOUNT.Z, big: 16, fix: 1 }); for (const x of [12, 13, 14, 15]) things.set(at(ox + x, oy + 8), { type: 'gate' }); res(10, 7, 8, 3);
    building('lab', 1, 4, 4, 3, { type: 'say', text: 'Fieldwick\'s Study. A sign reads: "In the garden. Mind the door, it is also in the garden."' });
    building('shop', 23, 4, 4, 3, { type: 'say', text: 'The Button Counter. Open whenever Mabel is standing outside it.' });
    building('lodge', 4, 14, 4, 3, { type: 'say', text: 'The Oddling Lodge. Something inside is snoring in harmony.' });
    building('fountain', 12, 12, 3, 2, { type: 'camp' });
    walk([[9, 10], [3, 10], [3, 9]]); walk([[19, 10], [25, 10], [25, 9]]); walk([[9, 13], [9, 18], [6, 18]]);
    npc({ key: 'prof', name: 'Prof. Fieldwick', look: { hair: '#efe3d0', coat: '#efe0c4', coatD: '#cdb890', beard: '#efe3d0', skin: '#f3cfa4' }, x: 3, y: 8 });
    npc({ key: 'shop', name: 'Mabel', look: { hair: '#a8494a', coat: '#74853a', coatD: '#5c6c30', skin: '#d9a278' }, x: 25, y: 8 });
    npc({ key: 'lodge', name: 'Otis', look: { hair: '#3f2c3c', coat: '#4d6a8f', coatD: '#3c5578', skin: '#a87452', hat: '#e0a040', hatD: '#b87c30' }, x: 6, y: 17 });
    npc({ key: 'kid', name: 'Nell', look: { hair: '#d99a52', coat: '#e0a040', coatD: '#b87c30' }, x: 11, y: 17, dir: 'right' });
    ORDER.forEach((sp, i) => { const an = i / 14 * Math.PI * 2 - Math.PI / 2, x = ox + 21 + Math.round(Math.cos(an) * 4.2), y = oy + 16 + Math.round(Math.sin(an) * 3.2); things.set(at(x, y), { type: 'stone', sp }); solid[at(x, y)] = 1; propRows[y].push({ stone: HOME[sp], x: x * T + 12, y: y * T + 22, X: x + .5, Z: y + .5 }); reserve.add((y - oy) * RW + x - ox); });
    res(18, 13, 7, 7); walk([[CX + 4, CY + 4], [CX + 4, 16], [22, 16]]);
    // open the ring where the path enters
    for (const [x, y] of [[17, 16], [17, 15], [16, 16]]) { const i = at(ox + x, oy + y); if (things.get(i)?.type !== 'stone') solid[i] = 0; }
  } else {
    let left = r() < .5, top = r() < .5; const dry = () => { const X = left ? 4 : 20, Y = top ? 3 : 14; for (let y = Y - 1; y < Y + 5; y++) for (let x = X - 1; x < X + 6; x++) if (wetAt(x, y)) return false; return true; }; if (id === 'wyrmridge') [left, top] = [false, false]; if (!dry()) left = !left; if (!dry()) top = !top; if (!dry()) left = !left;
    const lx = left ? 4 : 20, ly = top ? 3 : 14, wx = lx + 1, wy = ly + 3;
    if (B.w) { building('m_' + B.mark, lx, ly, 4, 3, { type: 'say', text: B.n + '. The door is shut. ' + B.w + ' is standing right outside it.' });
    walk(top ? [[wx + 1, wy + 1], [CX, wy + 1], [CX, CY]] : [[wx + 1, wy + 1], [CX, wy + 1], [CX, CY]]);
    wardenAt = [wx + 1, wy];
    npc({ key: 'w_' + id, warden: id, name: B.w, x: wx + 1, y: wy, look: { seed: 500 + rx * 7 + (ry - 2) * 31, scarf: '#f6cf5b' } }); }
    prop('camp', ox + CX - 1, oy + CY - 1); things.set(at(ox + CX - 1, oy + CY - 1), { type: 'camp', id });
    prop('sign', ox + CX + 2, oy + CY - 3); set(CX + 2, CY - 3, GROUND);
    const nb = Object.entries(gates).filter(g => g[1]).map(([k]) => [{ up: 'North', down: 'South', left: 'West', right: 'East' }[k], BIOMES[WORLD[ry + DIRS[k][1]][rx + DIRS[k][0]]].n]);
    if (id === 'wyrmridge') { for (let y = 0; y < 5; y++) for (let x = 1; x < 10; x++) if (!wetAt(x, y)) { reserve.add(y * RW + x); if (y < 4) { solid[at(ox + x, oy + y)] = 1; set(x, y, GROUND); } } propRows[Y0 + 3].push({ img: 'falls', x: FALLS.X * T, y: (Y0 + 4) * T, X: FALLS.X, Z: FALLS.Z, big: 8, fix: 1 }); }
    things.set(at(ox + CX + 2, oy + CY - 3), { type: 'say', text: nb.map(n => n.join(': ')).join('. ') + '.' }); reserve.add((CY - 3) * RW + CX + 2);
  }

  if (B.village?.n) { // small houses gathered round the plaza, and the people who live in them
    const V = B.village; for (let n = 0, t = 0; n < V.n && t < 900; t++) { const x = ri(2, RW - 5), y = ri(3, RH - 5); let ok = Math.hypot(x + 1 - CX, y + 1 - CY) < 13; for (let j = -1; j < 4; j++) for (let i = -1; i < 3; i++) if (!free(x + i, y + j)) { if (j < 3 || K(x + i, y + j) !== PATH) ok = false; } if (!ok) continue; building(V.houses[n % V.houses.length], x, y, 2, 2, { type: 'say', text: pickOf2(V.doors, r) }); n++; }
  }
  if (B.pyre) { // a clearing with a straight way to the road, kept free of everything else
    const c = []; for (let y = 2; y < RH - 7; y++) for (let x = 2; x < RW - 2; x++) { if (Math.hypot(x - CX, y - CY) < 7) continue; let n = 2; while (n < 7 && K(x, y + n) !== PATH) n++; if (n === 7) continue; let ok = true; for (let j = -1; j < n && ok; j++) for (const i of j < 2 ? [-1, 0, 1] : [0]) if (!free(x + i, y + j)) ok = false; if (ok) c.push([x, y, n]); }
    const [x, y, n] = c[ri(0, c.length - 1)], i = at(ox + x, oy + y); solid[i] = 1; things.set(i, { type: 'pyre', id }); propRows[oy + y].push({ img: 'pyre', x: (ox + x) * T + 12, y: (oy + y) * T + 22, X: ox + x + .5, Z: oy + y + .5, fix: 1 }); res(x - 1, y - 1, 3, 3); res(x, y, 1, n);
  }
  // liquid and tall grass blobs
  const blob = (v, x0, y0, rw, rh) => { for (let y = 1; y < RH - 1; y++) for (let x = 1; x < RW - 1; x++) if (((x - x0) / rw) ** 2 + ((y - y0) / rh) ** 2 + (r() - .5) * .25 < 1 && free(x, y) && (v === LIQ ? K(x, y) === GROUND && ![[-1, 0], [1, 0], [0, 1], [0, -1]].some(([a, b]) => K(x + a, y + b) === PATH) : K(x, y) === GROUND)) set(x, y, v); };
  const quads = [[7, 5], [21, 5], [7, 17], [21, 17]];
  if (id === 'wharf') for (let y = 18; y < RH; y++) for (let x = 0; x < RW; x++) if (K(x, y) !== PATH) { const i = at(ox + x, oy + y); if (isle.has(i)) { set(x, y, GROUND); river[i] = 0; solid[i] = 1; } else { set(x, y, LIQ); river[i] = 1; } }
  if (!hub) { quads.sort(() => r() - .5).slice(0, id === 'reef' ? 4 : 2).forEach(([x, y]) => blob(LIQ, x + ri(-2, 2), y + ri(-1, 1), ri(3, 4), 2.3)); }
  for (const [x, y] of hub ? [[24, 11], [3, 11]] : [...quads, [CX - 4, 4], [CX + 5, 17], [4, CY], [RW - 5, CY]]) blob(GRASS, x + ri(-2, 2), y + ri(-1, 1), hub ? 1.5 : ri(3, 5), hub ? 1.5 : ri(2, 3));
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) if (K(x, y) === LIQ && !deck[at(ox + x, oy + y)]) solid[at(ox + x, oy + y)] = 1;

  // walls, then scattered scenery
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
    const e = Math.min(x, y, RW - 1 - x, RH - 1 - y), k = K(x, y), i = at(ox + x, oy + y);
    if (k === PATH || k === LIQ || solid[i] || (e && reserve.has(y * RW + x))) continue;
    if (e === 0 || (e === 1 && r() < (B.dense ? .5 : .22))) { set(x, y, GROUND); if (e === 0) raised[i] = 1; prop(B.walls[r() < .68 ? 0 : 1], ox + x, oy + y, { dx: ri(-2, 2) }); }
    else if (k === GROUND && r() < (hub ? .05 : B.dense || .085)) prop(B.props[ri(0, B.props.length - 1)], ox + x, oy + y, { dx: ri(-3, 3) });
  }
  const flood = () => { const seen = new Set(), q = [hub ? [CX - 4, CY + 2] : [CX, CY]]; const occ = new Set(npcs.filter(n => n.region === id).map(n => (n.y - oy) * RW + n.x - ox)); while (q.length) { const [x, y] = q.pop(), k = y * RW + x; if (x < 0 || y < 0 || x >= RW || y >= RH || seen.has(k) || occ.has(k) || solid[at(ox + x, oy + y)]) continue; seen.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); } return seen; };
  let ok = flood();
  const spots = () => [...ok].map(k => [k % RW, k / RW | 0]).filter(([x, y]) => K(x, y) !== PATH && K(x, y) !== LIQ && x > 1 && y > 1 && x < RW - 2 && y < RH - 2 && !reserve.has(y * RW + x));
  if (!hub) {
    const reg = (ry - 2) * 5 + rx;
    for (let n = 0; n < 2; n++) for (let t = 0; t < 500; t++) {
      const s = spots(), [x, y] = s[ri(0, s.length - 1)], dir = Object.keys(DIRS)[ri(0, 3)], [dx, dy] = DIRS[dir]; let hit = false;
      for (let k = 1; k <= 3; k++) { const X = x + dx * k, Y = y + dy * k; if (X < 1 || Y < 1 || X > RW - 2 || Y > RH - 2 || solid[at(ox + X, oy + Y)]) break; if (K(X, Y) === PATH) { hit = true; break; } }
      if (!hit || (wardenAt && Math.hypot(x - wardenAt[0], y - wardenAt[1]) < 4) || npcs.some(o => o.region === id && Math.hypot(o.x - ox - x, o.y - oy - y) < 6)) continue;
      const tr = B.rivals ? B.rivals[n] : TRAINERS[(reg * 2 + n) % TRAINERS.length]; npc({ key: `t_${id}_${n}`, trainer: id, line: tr, name: tr[0], x, y, dir, look: { seed: Math.abs(reg * 13 + n * 7 + 3) } }); break;
    }
    ok = flood(); const s = spots(), q = s[ri(0, s.length - 1)];
    npc({ key: 'f_' + id, text: B.f, name: pickOf2(['Traveller', 'Rambler', 'Local'], r), x: q[0], y: q[1], look: { seed: Math.abs(reg * 29 + 11) } });
    if (B.village?.say) for (const [nm, text] of B.village.say) { const s3 = spots().filter(([x, y]) => K(x, y) === GROUND && Math.hypot(x - CX, y - CY) < 10), c = s3[ri(0, s3.length - 1)]; if (c) npc({ key: 'v_' + nm, text, name: nm, x: c[0], y: c[1], look: { seed: text.length * 7 + nm.length } }); ok = flood(); }
    ok = flood();
    for (let n = 0; n < 3; n++) { const s2 = spots(), [x, y] = s2[ri(0, s2.length - 1)]; reserve.add(y * RW + x); pickups.push({ key: `p_${id}_${n}`, x: ox + x, y: oy + y, item: ['dust', 'tonic', pickOf2(['tea', 'feast', 'phial'], r)][n], n: n ? 1 : 2 }); }
  }
  for (const k of ok) open[at(ox + k % RW, oy + (k / RW | 0))] = 1;
}
const pickOf2 = (a, r) => a[Math.floor(r() * a.length)];

const FOLKLOOK = { sprite: { ears: 1 }, goblin: { ears: 2, skin: '#98b64e' }, elf: { ears: 1, skin: '#8c7cb8', hair: '#dfe4f4' }, dwarf: { beard: '#d8a868' } };
function genWorld() {
  carve(); genCapital(); genTops(); WORLD.forEach((row, y) => row.forEach((id, x) => { if (id && !['terraces', 'bazaar', 'tops'].includes(id)) genRegion(id, x, y); })); genBridges(); genClimb();
  addStair('ladder4', RW * 3 + 14, Y0, 4, 0, 4); addStair('ladder4', RW * 4 + 5, Y0, 4, 0, 4); addStair('ladder4', RW * 4 + 14, Y0, 4, 0, 4); genHills(); for (const row of propRows) for (const p of row) p.E ??= elev(p.X, p.Z);
  for (const n of npcs) FOLK[n.key] = n.look.seed ? personFrom(n.look.seed, { ...(n.look.scarf ? { scarf: n.look.scarf } : {}), ...(FOLKLOOK[BIOMES[n.region].village?.folk] || {}) }) : person({ pants: '#4a4458', ...n.look });
  for (const k in HEROES) FOLK['hero_' + k] = heroSheet(k);
  FOLK.classic = FOLK.player = person(PLAYER); // saves from before there were four characters keep the original look
}

// ---------- Ground painting: soft-edged masks so paths and water get organic, inked banks ----------
const NZ = 128, noiseTab = (() => { const r = mulberry(77), g = Array.from({ length: 256 }, r), o = new Float32Array(NZ * NZ), s = t => t * t * (3 - 2 * t); for (let y = 0; y < NZ; y++) for (let x = 0; x < NZ; x++) { const u = x / 8, v = y / 8, i = u | 0, j = v | 0, a = s(u - i), b = s(v - j), G = (p, q) => g[(q % 16) * 16 + p % 16]; o[y * NZ + x] = (G(i, j) * (1 - a) + G(i + 1, j) * a) * (1 - b) + (G(i, j + 1) * (1 - a) + G(i + 1, j + 1) * a) * b; } return o; })();
const noise = (x, y) => noiseTab[((y | 0) & 127) * NZ + ((x | 0) & 127)];
function pattern(k, x, y, n) { // 0 base, 1 dark, 2 light
  switch (k) {
    case 'flag': { const oy = y / 16 | 0, X = x + (oy % 2) * 12, e = X % 24, f = y % 16; return e === 0 || f === 0 ? 1 : e === 1 || f === 1 ? 2 : (Math.imul(oy, 7) + (X / 24 | 0) * 3) % 9 === 0 ? 1 : 0; }
    case 'tile': { const a = (x + y) % 24, b = (x - y + 9600) % 24; return a === 0 || b === 0 ? 1 : ((x + y) / 24 | 0) % 2 === 0 && ((x - y + 9600) / 24 | 0) % 2 === 0 ? 2 : 0; }
    case 'plate': { const a = x % 48, b = y % 48; return a === 0 || b === 0 ? 1 : a === 1 || b === 1 ? 2 : (a === 5 || a === 43) && (b === 5 || b === 43) ? 1 : ((x / 48 | 0) + (y / 48 | 0)) % 3 === 0 && b > 18 && b < 30 && (x + y) % 6 < 2 && a > 8 && a < 40 ? 1 : 0; }
    case 'mow': return (x / 24 | 0) % 2 ? 2 : 0;
    case 'cobble': { const oy = y / 8 | 0, X = x + (oy % 2) * 7 + (oy * 5) % 3, e = X % 14, f = y % 8; return e === 0 || f === 0 ? 1 : 0; }
    case 'plank': return y % 8 === 0 || (x + (y / 8 | 0) * 17) % 48 === 0 ? 1 : 0;
  } return n > .66 ? 1 : n < .32 ? 2 : 0;
}
const ramps = {}; // nine-step colour ramp per biome: dark, base, light
const ramp = id => ramps[id] ||= (() => { const [b, d, l] = landOf(id).g.map(hex), m = (p, q, t) => p.map((v, i) => Math.round(v + (q[i] - v) * t)); return Array.from({ length: 9 }, (_, i) => i < 4 ? m(d, b, i / 4) : m(b, l, (i - 4) / 4)); })();
/** Brushed turf: long diagonal strokes over a soft cloud, or the biome's own paving. */
function turf(id, x, y) {
  const B = landOf(id), R = ramp(id), s = noise((x * .82 + y * .57) * .2 + 320, (y * .82 - x * .57) * 1.05 + 320), n = noise(x * .3 + 60, y * .3), v = s * .62 + n * .5, q = B.gp ? pattern(B.gp, x, y, n) : 0;
  return q === 1 ? R[0] : q === 2 ? R[clamp(Math.floor(v * 4) + 5, 5, 8)] : R[clamp(Math.floor(v * (B.gp ? 5 : 9) - (B.gp ? 0 : .6)), 0, 8)];
}
function paintRegion(rx, ry) {
  const w = RW * T, h = RH * T, c = canvas(w, h), x2 = c.getContext('2d'), im = x2.createImageData(w, h), d = im.data, mask = new Uint8Array(w * h * 4);
  const own = cellId(rx, ry), ox = rx * w, oy = ry * h, rgb = {}, H = s => rgb[s] ||= hex(s);
  const k = (x, y) => kind[at(clamp(x, 0, WW - 1), clamp(y, 0, WH - 1))], up = (x, y) => raised[at(clamp(x, 0, WW - 1), clamp(y, 0, WH - 1))], fl = (x, y) => river[at(clamp(x, 0, WW - 1), clamp(y, 0, WH - 1))];
  const slope = new Float32Array((w >> 2) * (h >> 2)); for (let y = 0; y < h >> 2; y++) for (let x = 0; x < w >> 2; x++) { const X = (ox + x * 4) / T, Y = (oy + y * 4) / T, g = (hillAt(X + .8, Y) - hillAt(X - .8, Y)) * .55 + (hillAt(X, Y + .8) - hillAt(X, Y - .8)) * .4; slope[y * (w >> 2) + x] = clamp(1 + Math.round(g * 7) / 16, .76, 1.14); } // sun from the upper left: bands of light and shade on the slopes
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const wx = ox + x, wy = oy + y, n1 = noise(wx * .7, wy * .7), n2 = noise(wy * 1.9 + 40, wx * 1.9), id = cellId(rx > 5 ? 6 : clamp(Math.floor((wx + (n2 - .5) * 26) / w), 0, 4), clamp(Math.floor((wy + (n1 - .5) * 26) / h), 0, rx > 5 ? 2 : 4)) || own, B = BIOMES[id];
    const u = (wx + (n2 - .5) * 9) / T - .5, v = (wy + (n1 - .5) * 9) / T - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b;
    const k0 = k(i, j), k1 = k(i + 1, j), k2 = k(i, j + 1), k3 = k(i + 1, j + 1), m = K => (k0 === K) * w0 + (k1 === K) * w1 + (k2 === K) * w2 + (k3 === K) * w3;
    const L = m(LIQ), V = L > .01 ? (fl(i, j) * w0 + fl(i + 1, j) * w1 + fl(i, j + 1) * w2 + fl(i + 1, j + 1) * w3) / L : 0, P = m(PATH), G = m(GRASS), U = up(i, j) * w0 + up(i + 1, j) * w1 + up(i, j + 1) * w2 + up(i + 1, j + 1) * w3, jag = (noise(wx * 3.4, wy * 1.2 + 50) - .5) * .3, R = ramp(id); let col;
    if (L > .5 && V > .5) col = L < .62 ? [240, 254, 255] : n1 > .55 ? [41, 112, 173] : [69, 161, 217];
    else if (L > .5) col = L < .62 ? H(B.l[2]) : n1 > .55 ? H(B.l[0]) : H(B.l[1]);
    else if (P > .5 + jag) { const q = pattern(B.pp, wx, wy, n2), e = P - jag; col = e < .58 ? H(B.p[1]) : B.pp ? H(B.p[q === 1 ? 1 : 0]) : e < .68 && (wx + wy) % 2 ? H(B.p[1]) : n2 > .74 ? H(B.p[1]) : H(B.p[0]); }
    else if (L > .4) col = H(B.rk[0]);
    else if (P > .36 + jag) col = R[0];
    else if (G > .45 + jag) col = H(B.t[0]);
    else col = U > .4 && U < .56 ? R[8] : turf(id, wx, wy);
    const o = (y * w + x) * 4, sl = L > .4 ? 1 : slope[(y >> 2) * (w >> 2) + (x >> 2)]; d[o] = col[0] * sl; d[o + 1] = col[1] * sl; d[o + 2] = Math.min(255, col[2] * (sl * .8 + .2)); d[o + 3] = 255; mask[o] = L > .5 ? 0 : 255; mask[o + 1] = U > .5 ? 255 : 0; mask[o + 2] = L * 255; mask[o + 3] = 255 * (1 - clamp(V, 0, 1));
  }
  x2.putImageData(im, 0, 0);
  const id = cellId(rx, ry), B = BIOMES[id], r = mulberry(rx * 31 + ry * 7 + 5), px = (c, x, y, w = 1, h = 1) => { x2.fillStyle = c; x2.fillRect(x | 0, y | 0, w, h); }, R = ramp(id).map(v => `rgb(${v})`), dk = `rgb(${ramp(id)[0].map(v => Math.round(v * .82))})`;
  for (let n = 0; n < 150; n++) { // sprigs, pebbles and tiny flowers
    const x = 6 + r() * (w - 20) | 0, y = 6 + r() * (h - 14) | 0, K = k((ox + x) / T | 0, (oy + y) / T | 0); if (K === LIQ || K === GRASS) continue;
    if (K === PATH) { if (B.pp) continue; px(B.p[1], x, y, 5, 3); px(B.p[0], x + 1, y, 3, 1); px(B.p[1], x + 8, y + 2, 3, 2); continue; }
    if (B.gp === 'flag' || B.gp === 'plate' || B.gp === 'tile') { px(R[0], x, y, 3, 1); px(R[1], x + 2, y + 1, 4, 1); continue; }
    if (n % 5 === 0) { const c = B.t[3][n % B.t[3].length]; for (let f = 0; f < 3; f++) { const X = x + f * 5, Y = y + (f % 2) * 4; px(dk, X, Y + 2, 2, 2); px(c, X - 1, Y, 3, 1); px(c, X, Y - 1, 1, 3); } continue; }
    for (const [a, b, l] of [[0, 2, 2], [2, 0, 5], [4, 1, 4], [6, -1, 6], [8, 1, 4], [10, 2, 3]]) px(n % 3 ? dk : R[8], x + a, y + b, 1, l);
  }
  x2.globalCompositeOperation = 'multiply'; // painted shadows, falling to the lower right
  for (let y = ry * RH - 2; y < (ry + 1) * RH + 2; y++) for (const p of propRows[clamp(y, 0, WH - 1)]) {
    if (y < 0 || y >= WH) continue; const X = p.X * T - ox, Z = p.Z * T - oy; if (X < -90 || X > w + 90) continue; x2.fillStyle = id === 'caldera' || id === 'observatory' ? '#7a78ac' : '#7f9cc4';
    if (p.under || p.deco) continue; if (p.big > 7) { x2.beginPath(); x2.ellipse(X + p.big * 2, Z + p.big * 2.6, p.big * 12.5, p.big * 3.6, .05, 0, 7); x2.fill(); } else if (p.big === 4) { x2.beginPath(); x2.moveTo(X - 44, Z + 30); x2.lineTo(X + 44, Z + 30); x2.lineTo(X + 74, Z + 14); x2.lineTo(X + 74, Z - 22); x2.lineTo(X + 44, Z - 34); x2.lineTo(X - 44, Z - 10); x2.fill(); }
    else { const s = p.big === 2 ? 25 : p.big ? 40 : SHADE[p.img] || 9; x2.beginPath(); x2.ellipse(X + s * .32, Z + s * .18, s * 1.05, s * .72, .12, 0, 7); x2.fill(); if (s > 14) { x2.fillStyle = '#c0d0e4'; x2.beginPath(); x2.ellipse(X + s * .36, Z + s * .2, s * 1.25, s * .9, .12, 0, 7); x2.fill(); } }
  }
  x2.globalCompositeOperation = 'source-over';
  return { c, mask, w, h };
}
const SHADE = { blackpine: 19, blackoak: 21, andpeak: 19, terrace: 17, llama: 12, flagpole: 9, cairn: 11, still: 14, tree: 20, blossom: 19, oldtree: 23, mosspine: 19, nightpine: 19, snowpine: 19, coffeetree: 17, palm: 20, puff: 17, giantflower: 14, peak: 17, moonrock: 14, hedge: 15, rampart: 15, shelf: 15, stall: 17, spire: 13, spire2: 15, topiary: 11, scrap: 15, crates: 14, cafetable: 17, camp: 12, sacks: 14 };
const groundOf = (rx, ry) => { const k = rx + ',' + ry; if (!ground[k]) { const g = ground[k] = paintRegion(rx, ry); if (R3.ok) { g.gl = R3.upload(g.c, g.mask, g.w, g.h); g.mask = null; } else for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) if (kind[at(rx * RW + x, ry * RH + y)] === GRASS) g.c.getContext('2d').drawImage(IMG['g_' + cellId(rx, ry)][(x * 7 + y * 3) % 3], x * T, y * T - 6); } return ground[k]; };

const npcAt = (x, y) => npcs.find(n => n.x === x && n.y === y);

// ---------- Drawing ----------
const motes = Array.from({ length: 30 }, () => ({ x: Math.random() * 600, y: Math.random() * 400, s: .5 + Math.random(), p: Math.random() * 9 }));
function drawMotes(x, W, H, fx, t, dt, camx = 0, camy = 0) {
  const up = { bubble: 1, steam: 1, ash: 1, star: 0 }[fx]; let i = 0;
  const count = { star: 18, spray: 10, spark: 12, steam: 14, bubble: 18, page: 9, leaf: 14 }[fx] || 22;
  for (const m of motes) {
    if (i++ >= count) break; const v = { snow: 22, confetti: 26, page: 12, star: 0, spray: 3 }[fx] ?? 15;
    m.y += (up ? -1 : 1) * v * m.s * dt; m.x += (Math.sin(t * .8 + m.p) * 9 + (fx === 'spray' || fx === 'page' ? 12 : 0)) * dt;
    const X = ((m.x - camx) % (W + 20) + W + 20) % (W + 20) - 10, Y = ((m.y - camy) % (H + 20) + H + 20) % (H + 20) - 10;
    if (fx === 'star' && Math.sin(t * 2 + m.p * 5) < .2) continue; mote(x, fx, X, Y, t + m.p, m.s > 1.35 && fx !== 'star' ? 2 : 1);
  }
}
const shadow = (x, cx, cy, r) => { x.fillStyle = 'rgba(42,26,46,.28)'; for (let j = -3; j <= 3; j++) { const w = Math.round(r * Math.sqrt(1 - (j / 3.6) ** 2)); x.fillRect(Math.round(cx) - w, Math.round(cy) + j, w * 2, 1); } };
function drawCreature(x, sp, cx, by, flip, s = 1) { const im = SPR[sp], w = im.width * s, h = im.height * s; x.save(); x.translate(Math.round(cx), Math.round(by)); if (flip) x.scale(-1, 1); x.drawImage(im, -Math.round(w / 2), -h, w, h); x.restore(); }

function drawWorld2D(x, W, H, pl, t, dt, save) { // used only where WebGL2 is missing
  const camx = Math.round(clamp(pl.px + 12 - W / 2, 0, WW * T - W)), camy = Math.round(clamp(pl.py + 8 - H / 2, 0, WH * T - H));
  for (const [rx, ry] of CELLS) { const X = rx * RW * T - camx, Y = ry * RH * T - camy; if (X < W && Y < H && X + RW * T > 0 && Y + RH * T > 0) x.drawImage(groundOf(rx, ry).c, X, Y); }
  const x0 = Math.floor(camx / T), y0 = Math.floor(camy / T), x1 = Math.ceil((camx + W) / T), y1 = Math.ceil((camy + H) / T);
  for (let y = y0; y < y1; y++) for (let X = x0; X < x1; X++) if (inside(X, y) && kind[at(X, y)] === LIQ) { // glints
    const s = (X * 37 + y * 91) % 7, ph = (t * .35 + s * .31) % 1; if (ph < .6 && s < 4) { x.fillStyle = BIOMES[regionAt(X, y)].l[2]; const w = Math.round(Math.sin(ph / .6 * Math.PI) * 8); x.fillRect(X * T - camx + 5 + s * 2, y * T - camy + 6 + s * 4, w, 1); if (w > 4) x.fillRect(X * T - camx + 8 + s * 2, y * T - camy + 8 + s * 4, w - 4, 1); }
  }
  const list = [];
  for (let y = Math.max(0, y0 - 1); y < Math.min(WH, y1 + 5); y++) for (const p of propRows[y]) if (p.x > camx - 60 && p.x < camx + W + 60) list.push({ y: p.under ? -1 : p.y, f: () => { const im = p.stone ? IMG[save.sigils[p.stone] ? 'stone1' : 'stone0'] : IMG[p.img]; x.drawImage(im, Math.round(p.x - im.width / 2) - camx, Math.round(p.y - im.height) - camy); if (p.img === 'camp') { x.globalAlpha = .16 + Math.sin(t * 5) * .04; x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(p.x - camx, p.y - 26 - camy, 26, 0, 7); x.fill(); x.globalAlpha = 1; } } });
  const vis = o => o.px > camx - 80 && o.px < camx + W + 60 && o.py > camy - 60 && o.py < camy + H + 80;
  const cover = (o, n = 1) => { for (let i = -(n - 1) / 2; i <= (n - 1) / 2; i++) { const X = o.x + Math.round(i), id = regionAt(o.x, o.y), g = IMG['g_' + id][1]; x.drawImage(g, 0, 15, T, 15, Math.round(o.px + i * T) - camx, Math.round(o.py) + 9 - camy, T, 15); } };
  for (const p of pickups) if (!save.got[p.key]) { const o = { px: p.x * T, py: p.y * T }; if (vis(o)) list.push({ y: o.py + 18, f: () => { x.drawImage(IMG.parcel, o.px + 3 - camx, o.py + 3 - camy); if ((t + p.x) % 2 < .5) mote(x, 'star', o.px + 18 - camx, o.py + 4 - camy, t); } }); }
  const body = (o, key, step) => () => { shadow(x, o.px + 12 - camx, o.py + 21 - camy, 7); const im = FOLK[key][o.dir][step]; x.drawImage(im, Math.round(o.px) + 12 - im.width / 2 - camx, Math.round(o.py) + 23 - im.height - camy); if (kind[at(o.x, o.y)] === GRASS) cover(o); if (o.alert > 0) { x.fillStyle = INK; x.fillRect(Math.round(o.px) + 6 - camx, Math.round(o.py) - 25 - camy, 12, 16); x.fillStyle = CREAM; x.fillRect(Math.round(o.px) + 7 - camx, Math.round(o.py) - 24 - camy, 10, 14); x.fillStyle = '#bd4453'; x.fillRect(Math.round(o.px) + 11 - camx, Math.round(o.py) - 22 - camy, 2, 6); x.fillRect(Math.round(o.px) + 11 - camx, Math.round(o.py) - 14 - camy, 2, 2); } };
  const gait = [0, 1, 0, 2];
  for (const n of npcs) if (vis(n)) list.push({ y: n.py + 22, f: () => { body(n, n.key, n.walking ? gait[(t * 7 | 0) % 4] : 0)(); if (n.warden && !save.sigils[n.warden]) mote(x, 'star', n.px + 12 - camx, n.py - 14 + Math.sin(t * 3) * 2 - camy, t); } });
  for (const u of Life.units) if (!u.hidden) { const k = Life.card(u), X = k.x * T - camx, Z = k.z * T - camy; if (X > -80 && X < W + 80 && Z > -20 && Z < H + 90) list.push({ y: k.z * T, f: () => { if (!k.none) shadow(x, X, Z, k.r * T); drawCreature(x, u.m.sp, X, Z + 2 - k.lift * T, k.flip, k.s); } }); }
  list.push({ y: pl.py + 22.5, f: body(pl, 'player', pl.moving ? gait[(pl.walk * 2 | 0) % 4] : 0) });
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  drawMotes(x, W, H, BIOMES[regionAt(pl.x, pl.y)].fx, t, dt, camx, camy);
}

// ---------- Night: multiply the picture by a lightmap with soft pools of lamplight ----------
const GLOW = { brazier: [.9, 3.2, '#ffc078'], pyre: [1.4, 6.5, '#ffb060'], lantern: [1.3, 2.6, '#ffc890'], inn: [1, 3.6, '#ffc080'], staffhall: [1.6, 3.8, '#a0dcff'], toyworks: [1, 3.4, '#ffd080'], bellhall: [1.2, 3.6, '#ffe0a0'], mart: [1, 2.6, '#ffc080'], mart2: [1, 2.6, '#ffc080'], mart3: [1, 2.6, '#ffc080'], dwarfhouse: [.8, 2, '#ffc890'], dwarfhouse2: [.8, 2, '#ffc890'], dwarfhouse3: [.8, 2, '#ffc890'], cabin: [.6, 2.2, '#ffc070'], cabin2: [.6, 2.2, '#ffc070'], m_citadel: [1.6, 4, '#ffd090'], camp: [1, 3.6, '#ffdca0'], nightlamp: [1.3, 2.9, '#d8a8ff'], nightbloom: [.5, 1.5, '#8cb8f0'], crystal: [.6, 1.7, '#8cc0f0'], elfhouse: [.9, 2.5, '#c8a0f4'], elfhouse2: [.9, 2.5, '#a8a8fc'], elfhouse3: [.9, 2.5, '#d8a0e0'], m_nightpalace: [1.6, 5, '#c0a0f8'] };
let lightmap = null; const halos = {};
const halo = c => halos[c] ||= (() => { const h = canvas(64, 64), x = h.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, c); g.addColorStop(.45, c + '90'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return h; })();
function nightfall(x, W, H, k, lights, t) {
  if (!lightmap || lightmap.width !== W || lightmap.height !== H) lightmap = canvas(W, H); const m = lightmap.getContext('2d'), v = [86, 88, 150].map(c => Math.round(255 + (c - 255) * k));
  m.globalCompositeOperation = 'source-over'; m.globalAlpha = 1; m.fillStyle = `rgb(${v})`; m.fillRect(0, 0, W, H); m.globalCompositeOperation = 'lighter'; m.globalAlpha = .8 * k;
  for (const [X, Y, r, c] of lights) { const q = r * (1 + Math.sin(t * 3 + X * .1) * .03); m.drawImage(halo(c), X - q, Y - q * .85, q * 2, q * 1.7); }
  x.save(); x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = true; x.drawImage(lightmap, 0, 0, W, H); x.globalCompositeOperation = 'lighter'; // and a little bloom around real lamps
  for (const [X, Y, r, c, lamp] of lights) if (lamp) { x.globalAlpha = .3 * k; x.drawImage(halo(c), X - r * .42, Y - r * .42, r * .84, r * .84); } x.restore();
}

// ---------- 2.5D scene ----------
const VARIANT = { tree: ['tree', 'tree2'] }, tintCache = {}, fogOf = id => ({ c: R3.c01(BIOMES[id].sky[1]), a: 17, b: 26 });
const tintFor = (x, z, k = .09) => { const n = (Math.imul(x * 73 | 0, 31) + Math.imul(z * 91 | 0, 17) >>> 0) % 97 / 97; return [1 - k + n * k * 1.6, 1 - k * .5 + n * k, 1 - k * .6 + (1 - n) * k]; };
const bandCache = {}, bandsOf = (rx, ry) => bandCache[rx + ',' + ry] ||= (() => { const o = []; for (let y = 0; y < RH; y++) { const E = lift[at(rx * RW, ry * RH + y)]; if (o.length && o.at(-1)[2] === E) o.at(-1)[1] = y + 1; else o.push([y, y + 1, E]); } return o; })();
let faces = null;
/** Every cliff: [axis, from, to, where, top, bottom, rock colours, shade]. Axis 1 faces south, axis 2 faces east or west. */
function cliffFaces() {
  if (faces) return faces; faces = []; const H = (x, y) => { if (y >= WH || x < 0 || x >= MW || y < 0) return -1.5; const r = RIDGE.find(r => r[0] === (x / RW | 0) && r[1] === (y / RH | 0)); return r ? r[2] : cellId(x / RW | 0, y / RH | 0) ? lift[at(x, y)] : -1.5; }, rk = (x, y) => { const B = BIOMES[regionAt(clamp(x, 0, MW - 1), y)]; return [B.rk[0], B.rk[1], B.g[0]]; };
  for (let y = 0; y < Y0; y++) for (let rx = 0; rx < 5; rx++) { const x = rx * RW, a = H(x, y), b = H(x, y + 1); if (a > b + .1) faces.push([1, x, x + RW, y + 1, a, b - .5, rk(x, y), 1]); }
  for (let ry = 0; ry < 2; ry++) for (let x = 0; x <= MW; x += RW) for (let y = ry * RH; y < (ry + 1) * RH; y++) { const a = H(x, y), b = H(x - 1, y), hi = Math.max(a, b), lo = Math.min(a, b); if (hi < lo + .1) continue; const f = faces.at(-1); if (f && f[0] === 2 && f[3] === x && f[2] === y && f[4] === hi && f[5] === lo - .5) f[2] = y + 1; else faces.push([2, y, y + 1, x, hi, lo - .5, rk(a > b ? x : x - 1, y), a > b ? .8 : .66]); }
  for (const b of [60, 52, 44, 36, 28, 20]) { const E = lift[at(CLX, b - 1)]; let s = -1; for (let x = CLX; x <= CLX + RW; x++) { const g = x < CLX + RW && kind[at(x, b - 1)] !== LIQ; if (g && s < 0) s = x; if (!g && s >= 0) { faces.push([1, s, x, b, E, E - 1.9, [BIOMES[regionAt(CLX + 2, b - 1)].rk[0], BIOMES[regionAt(CLX + 2, b - 1)].rk[1], BIOMES[regionAt(CLX + 2, b - 1)].g[0]], 1]); s = -1; } } } return faces;
}
let outer = null, SEA = null; const falls = [];
/** Four frames of falling water, 3.7 tiles wide. */
function fallFrame(t) { const n = (t * 9 | 0) % 4; if (!falls[n]) { const w = 88, h = 92, c = falls[n] = canvas(w, h), x = c.getContext('2d'), r = mulberry(5), p = (k, a, b, W, H) => { x.fillStyle = k; x.fillRect(a, b, W, H); }; p('#4aa4dc', 2, 3, w - 4, h - 3); for (let i = 0; i < 74; i++) { const X = 2 + (r() * (w - 8) | 0), L = 10 + r() * 26 | 0, Y = ((r() * h + n * h / 4 * (r() < .5 ? 1 : 2)) % (h + L) | 0) - L, k = ['#2f7cbc', '#7cc8f0', '#c4ecff', '#ffffff'][r() * 4 | 0]; p(k, X, Math.max(3, Y), 2 + (r() * 2 | 0), Math.min(L, h - Math.max(3, Y))); } for (let X = 0; X < w; X += 4) { p('#ffffff', X, 1 + (X * 7 + n * 3) % 4, 4, 4); const H = 7 + (X * 5 + n * 11) % 9; p('#e4f8ff', X, h - H, 4, H); p('#ffffff', X, h - H + 3, 4, H - 3); } } return falls[n]; }
function outerRing() {
  const o = [], r = mulberry(99); for (const [rx, ry, E] of RIDGE) for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) { if ((x + y) % 2 || r() < .3) continue; o.push({ n: r() < .6 ? 'peak' : 'andpeak', x: rx * RW + x + .5 + (r() - .5) * .6, z: ry * RH + y + .5, s: 1.3 + r() * .7 + (RH - y) * .05, E }); } return o;
}
const standing = (im, px, py, o = {}) => ({ im, x: px / T + .5, z: py / T + .66, ...o });
function drawWorld3D(x, W, H, pl, t, dt, save) {
  const Q = Math.min(Game.Q, Game.cap), ux = pl.px / T + .5, uz = pl.py / T + .5, half = W / T * .5, here = regionAt(pl.x, pl.y), fog = fogOf(here), gait = [0, 1, 0, 2]; outer ||= outerRing();
  const up = CLIMB.includes(here), E0 = elev(ux, uz), near = here === 'hub' && uz > MOUNT.Z + 4 ? clamp(1.7 - Math.hypot((ux - MOUNT.X) / 9, (uz - MOUNT.Z - 8) / 8), 0, 1) : 0, want = up ? .55 : near; // tilt up to take in the mountain
  Game.vista = Game.fresh ? want : (Game.vista || 0) + clamp(want - (Game.vista || 0), -dt * .7, dt * .7); const v = Game.vista * Game.vista * (3 - 2 * Game.vista), lo = up ? CLX : 0, hi = up ? WW : MW;
  const cam = R3.aim(W, H, { x: clamp(ux, lo + half * .6, hi - half * .6), y: E0 + .45 + v * (up ? 1.1 : 2.5), z: clamp(uz - .2 - v, 4, (up ? CH : WH) - 2.5), D: 15 + v * 7, p: .86 - v * (up ? .26 : .43), foc: 15 * T }); fog.a += v * 9; fog.b += v * 8;
  const smokes = [], glows = [], fires = [], zTop = R3.unproject(W / 2, 0, Math.min(E0, elev(ux, Math.max(0, uz - 12))))[1] - 1.5, zFar = zTop > uz ? uz - 26 : Math.max(zTop, uz - 26), zNear = R3.unproject(W / 2, H, E0)[1] + 3.2, sees3 = (X, Z, m = 2.4, Y = E0) => { if (Z < zFar || Z > zNear) return false; const d = cam.s * (cam.ey - Y) - cam.c * (Z - cam.ez); return Math.abs(X - cam.ex) < W / 2 / cam.foc * d + m; };
  for (let y = Math.max(0, Math.floor(zFar)); y <= Math.min(WH - 1, Math.ceil(zNear)); y++) {
    for (const p of propRows[y]) { if (!sees3(p.X, p.Z, p.big ? 4 + p.big / 2 : p.under || p.deco ? 4 : 2, p.E)) continue; if (p.fix) { R3.put(p.img, p.X, p.img === 'mount' ? -7.4 * clamp((MOUNT.Z + 1 - uz) / 5, 0, 1) : p.E, p.Z); const gl = GLOW[p.img]; if (p.img === 'brazier' || (p.img === 'pyre' && save.pyres?.[things.get(at(Math.floor(p.X), y))?.id])) fires.push([p.X, p.E + (p.img === 'pyre' ? 1 : .8), p.Z, p.img === 'pyre' ? 2.4 : 1]); if (gl && (p.img !== 'pyre' || fires.at(-1)?.[0] === p.X)) glows.push([p.X, p.E + gl[0], p.Z, gl[1], gl[2], 1]); continue; } /* the mountain sinks away for anyone walking behind it */ if (p.stone) { R3.put(save.sigils[p.stone] ? 'stone1' : 'stone0', p.X, p.E, p.Z); continue; } const v = VARIANT[p.img], n = v ? v[(p.x + y) % v.length] : p.img; R3.put(n, p.X, p.E + (p.up ? R3.PH : 0), p.Z, p.big === 2 ? 1 : p.big || p.img === 'camp' || p.img === 'sign' ? 1 : .94 + (p.x * 7 + y * 3) % 10 * .02, p.big ? undefined : tintFor(p.X, p.Z)); const gl = GLOW[p.img]; if (gl) glows.push([p.X, p.E + gl[0], p.Z + (p.big ? .8 : 0), gl[1], gl[2], 1]); if (p.img === 'm_forge' || p.img.startsWith('gobhouse') || p.img.startsWith('cabin') || p.img === 'inn') smokes.push([p.X, p.Z, p.big]); if (p.img === 'm_windmill') R3.put('sails', p.X, p.E + 2.55, p.Z + 1.12); }
    for (let X = Math.max(0, Math.floor(cam.ex - 24)); X < Math.min(WW, cam.ex + 24); X++) if (kind[at(X, y)] === GRASS && sees3(X + .5, y + .5, 1)) { const id = regionAt(X, y), c = tintCache[id] ||= [R3.c01(BIOMES[id].t[2]).map(v => v * 1.02), BIOMES[id].t[3].map(R3.c01)], k = .94 + (X * 5 + y * 3) % 4 * .03, gy = lift[at(X, y)] + hillAt(X + .5, y + .5); R3.put('grass', X + .5, gy, y + .5, 1, c[0].map(v => v * k)); if ((X * 7 + y * 5) % 3 === 0) R3.put('tips', X + .5, gy, y + .5, 1, c[1][(X + y * 3) % c[1].length]); }
  }
  for (const o of outer) if (sees3(o.x, o.z, 3, o.E)) R3.put(VARIANT[o.n]?.[0] || o.n, o.x, o.E, o.z, o.s, tintFor(o.x, o.z));
  for (const p of pickups) if (!save.got[p.key] && sees3(p.x, p.y)) R3.put('parcel', p.x + .5, elev(p.x + .5, p.y + .5) + Math.abs(Math.sin(t * 2 + p.x)) * .06, p.y + .5);
  const cards = [], beasts = []; for (const u of Life.units) if (!u.hidden && sees3(u.x, u.z, 3.5)) { beasts.push(u); cards.push(Life.card(u)); }
  for (const n of npcs) if (sees3(n.px / T + .5, n.py / T + .5)) cards.push(standing(FOLK[n.key][n.dir][n.walking ? gait[(t * 7 | 0) % 4] : 0], n.px, n.py, { r: .36 }));
  const hr = Life.hero; cards.push(standing(FOLK.player[pl.dir][pl.moving ? gait[(pl.walk * 2 | 0) % 4] : 0], pl.px, pl.py, { r: .36, tilt: hr.roll > 0 ? (pl.dir === 'left' ? 1 : -1) * Math.sin(hr.roll / .3 * 3.14) * .7 : 0, sy: hr.roll > 0 ? .8 : 1, lift: hr.roll > 0 ? .15 : 0 }));

  for (const o of cards) { o.g = rise(o.x, o.z) + elev(o.x, o.z); o.y = (o.y || 0) + o.g; } if (sees3(FALLS.X, FALLS.Z, 5, 2)) cards.push({ im: fallFrame(t), x: FALLS.X, z: FALLS.Z + 1.35, r: 0, none: true, sy: cam.c * 1.08 }); const Z2 = RH + 8; if (sees3(FALLS.X, Z2, 5, 5)) cards.push({ im: fallFrame(t), x: FALLS.X, y: 3.7, z: Z2 + .35, r: 0, none: true, sx: .84, sy: cam.c * .42 });
  R3.begin(Q, fog.c); R3.flush(t, fog, [ux, uz + .1, 1], { sails: -t * .7 }); R3.planes(t, fog);
  R3.hillsDone ||= (R3.setHills(hills, HW, HH), R3.planes(t, fog), 1); const S = BIOMES[up ? here : 'hub']; SEA ||= { lake: R3.upload(canvas(1, 1), new Uint8Array([0, 0, 255, 255]), 1, 1), sea: R3.upload(canvas(1, 1), new Uint8Array([0, 0, 255, 0]), 1, 1) };
  R3.plane(3, [lo - 90, -110, hi + 90, WH + 40], R3.WET - .03, { g: up ? SEA.lake : SEA.sea, a: R3.c01(S.l[0]), b: R3.c01(S.l[1]), c: R3.c01(S.l[2]) });
  if (!up) { for (const [rx, ry, E] of RIDGE) R3.plane(5, [rx * RW, ry * RH, rx * RW + RW, ry * RH + RH], E, { col: [...R3.c01(BIOMES.tops.g[1]), 1] }); R3.plane(3, [88, Y0, 91, FALLS.Z + .8], 3.86, { g: SEA.sea, a: [0, 0, 0], b: [0, 0, 0], c: [0, 0, 0] }); }
  for (const f of cliffFaces()) { const [ax, u0, u1, at0, top, bot, rk, k] = f; if (ax === 1 ? at0 < zFar - 1 || at0 > zNear + 8 || u1 < cam.ex - 26 || u0 > cam.ex + 26 : u1 < zFar - 1 || u0 > zNear + 6 || Math.abs(at0 - cam.ex) > 26) continue; R3.wall(ax, u0, u1, at0, top, bot, { a: R3.c01(rk[0]), b: R3.c01(rk[1]), c: R3.c01(rk[2]), k }); }
  for (const [rx, ry, id] of CELLS) {
    const z0 = ry * RH, z1 = z0 + RH, x0 = rx * RW, x1 = x0 + RW; if (z1 < zFar || z0 > zNear || x1 < cam.ex - 26 || x0 > cam.ex + 26) continue;
    const B = BIOMES[id], g = groundOf(rx, ry).gl, hill = ry > 1 && rx < 5, a = R3.c01(B.rk[0]), b = R3.c01(B.rk[1]);
    for (const [y0, y1, E] of bandsOf(rx, ry)) { const R = [x0, z0 + y0, x1, z0 + y1], uv = [0, y0 / RH, 1, y1 / RH], sky = rx > 5;
      R3.plane(0, R, E, { g, uv, hill }); R3.plane(6, R, E + R3.PH, { g, uv, hill }); for (let i = 1; i < 6; i++) R3.plane(2, R, E + R3.PH * i / 6, { g, a, b, uv, hill, col: [0, 0, 0, .25 + i * .13] }); for (let i = 1; i < 4; i++) R3.plane(1, R, E + R3.WET * i / 4, { g, a, b, uv, hill, col: [0, 0, 0, .9 - i * .25] });
      if (sky) for (let i = 0; i < 5; i++) R3.plane(1, R, E - .4 - i * .32, { g, a, b, uv, col: [0, 0, 0, .3 - i * .12] }); else R3.plane(3, R, E + R3.WET, { g, uv, hill, a: R3.c01(B.l[0]), b: R3.c01(B.l[1]), c: R3.c01(B.l[2]) }); }
  }
  R3.blend(true); for (const o of cards) if (!o.none) R3.disc(o.x, o.z - .04, o.r, o.r * .5, o.lift > .3 ? .24 : .36, undefined, .05 + o.g);
  for (const p of propRows.slice(Math.max(0, Math.floor(zFar)), Math.ceil(zNear)).flat()) if (p.img === 'camp') for (const q of [1.9, 1.2]) R3.disc(p.X, p.Z + .1, q, q * .8, .16 + Math.sin(t * 5) * .03, [1, .86, .45], p.E + .06);
  R3.blend(false); R3.sprites(cards, t, fog); x.drawImage(R3.canvas, 0, 0, W, H);
  const dusk = BIOMES[here].night ? 1 : BIOMES[here].dusk || 0; Game.dusk += clamp(dusk - Game.dusk, -dt * .8, dt * .8); if (dt > 0 && Game.fresh) { Game.dusk = dusk; Game.fresh = false; }
  if (Game.dusk > .01) { glows.push([ux, E0 + 1.1, uz, 3.1, '#e8d8c0']); for (const u of beasts) glows.push([u.x, elev(u.x, u.z) + .8, u.z, u.team === 'mine' ? 1.9 : 1.6, u.m.sp === 'umbrasol' || u.m.sp === 'verdrake' ? '#ffb070' : '#8078a4']); nightfall(x, W, H, Game.dusk, glows.map(([X, Y, Z, r, c, lamp]) => { const q = R3.project(X, Y, Z); return [q.x, q.y, r * T * q.k, c, lamp]; }), t); }

  const over = Game.over = (X, Y, Z, f) => { const p = R3.project(X, Y + elev(X, Z), Z); f(Math.round(p.x), Math.round(p.y)); };
  for (const n of npcs) { const X = n.px / T + .5, Z = n.py / T + .6; if (!sees3(X, Z)) continue; if (n.alert > 0) over(X, 2, Z, (a, b) => { x.fillStyle = INK; x.fillRect(a - 6, b - 12, 12, 16); x.fillStyle = CREAM; x.fillRect(a - 5, b - 11, 10, 14); x.fillStyle = '#bd4453'; x.fillRect(a - 1, b - 9, 2, 6); x.fillRect(a - 1, b - 1, 2, 2); }); else if (n.warden && !save.sigils[n.warden]) over(X, 1.95 + Math.sin(t * 3) * .07, Z, (a, b) => mote(x, 'star', a, b, t, 1)); }
  for (const p of pickups) if (!save.got[p.key] && (t + p.x) % 2 < .5 && sees3(p.x, p.y)) over(p.x + .8, .6, p.y + .5, (a, b) => mote(x, 'star', a, b, t));
  for (const [X, Z, b] of smokes) for (let i = 0; i < 3; i++) { const q = (t * .35 + i / 3 + X * .37) % 1; over(X + (b === 4 ? -1.3 : .45) + q * .5, (b === 4 ? 3.9 : 2.1) + q * 1.5, Z - .4, (a, c) => { x.globalAlpha = .55 * (1 - q); x.fillStyle = '#e8dcd8'; const r = 2 + q * 5 | 0; x.fillRect(a - r, c - r, r * 2, r * 2 - 1); x.fillRect(a - r + 1, c - r - 1, r * 2 - 2, r * 2 + 1); x.globalAlpha = 1; }); }
  if (sees3(FALLS.X, FALLS.Z, 5)) for (let i = 0; i < 14; i++) { const q = (t * .8 + i * .37) % 1; over(FALLS.X - 2 + (i * 1.7) % 4, .1 + Math.sin(q * 3.14) * .8, FALLS.Z + 1.1 + q * .5, (a, b) => { x.globalAlpha = .8 * (1 - q); x.fillStyle = '#ffffff'; const r = 2 + (i % 3) * 2; x.fillRect(a - r, b - r, r * 2, r * 2); x.globalAlpha = 1; }); }
  Life.overlay(x, over, beasts, t);
  for (const [X, Y, Z, k] of fires) for (let i = 0; i < 6 * k; i++) { const q = (t * 1.3 + i * .37) % 1, p = R3.project(X + Math.sin(i * 2.4 + t * 3) * .16 * k * (1 - q), Y + q * .9 * k, Z); x.fillStyle = q < .25 ? '#fff0b0' : q < .5 ? '#ffc848' : q < .75 ? '#ff8c34' : '#d8502c'; const r = Math.max(1, Math.round((1 - q) * 4 * Math.sqrt(k))); x.fillRect(Math.round(p.x) - r, Math.round(p.y) - r, r * 2, r * 2); }
  drawMotes(x, W, H, BIOMES[here].fx, t, dt, pl.px, pl.py * .75); const gust = Math.max(0, Math.sin(t * .47) + Math.sin(t * .31 + 1) * .7 - .35) * (BIOMES[here].wind || 0); // wind comes and goes
  if (gust > .05) { x.fillStyle = '#ffffff'; for (let i = 0; i < 16 * gust; i++) { const L = 18 + (i * 29) % 44, v = 190 + (i * 53) % 150, X = W - ((t * v + i * 97) % (W + 120)), Y = (i * 71 + Math.sin(t * 1.3 + i) * 7) % H; x.globalAlpha = .16 + (i % 3) * .1; x.fillRect(X | 0, Y | 0, L, 1); x.fillRect((X | 0) + L * .6, (Y | 0) + 1, L * .5, 1); } x.globalAlpha = 1; }
}
const drawWorld = (...a) => (R3.ok && !R3.lost() ? drawWorld3D : drawWorld2D)(...a);
