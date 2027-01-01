'use strict';
// World: 5 x 3 regions, each a hand-ruled but seeded layout. Same map every time.
const RW = 28, RH = 22, WW = RW * 5, WH = RH * 3, CX = 14, CY = 11;
const GROUND = 0, PATH = 1, LIQ = 2, GRASS = 3;
const kind = new Uint8Array(WW * WH), solid = new Uint8Array(WW * WH), open = new Uint8Array(WW * WH), raised = new Uint8Array(WW * WH);
const at = (x, y) => y * WW + x, inside = (x, y) => x >= 0 && y >= 0 && x < WW && y < WH;
const regionAt = (x, y) => WORLD[clamp(Math.floor(y / RH), 0, 2)][clamp(Math.floor(x / RW), 0, 4)];
const regionPos = id => { for (let y = 0; y < 3; y++) { const x = WORLD[y].indexOf(id); if (x >= 0) return [x, y]; } };
const centre = id => { const [x, y] = regionPos(id); return [x * RW + CX, y * RH + CY]; };
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

const propRows = Array.from({ length: WH }, () => []); // drawn bottom-anchored, sorted by row
const things = new Map();  // tile index -> {type,...} you can interact with
const npcs = [], pickups = [], ground = {};
const prop = (img, x, y, o = {}) => { propRows[y].push({ img, x: x * T + 12 + (o.dx || 0), y: y * T + 22 + (o.dy || 0), X: x + .5 + (o.dx || 0) / T, Z: y + .5, up: raised[at(x, y)] }); solid[at(x, y)] = 1; };

function genRegion(id, rx, ry) {
  const B = BIOMES[id], ox = rx * RW, oy = ry * RH, r = mulberry(1009 * (rx + 1) + 97 * (ry + 1)), ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  const K = (x, y) => kind[at(ox + x, oy + y)], set = (x, y, v) => { if (x >= 0 && y >= 0 && x < RW && y < RH) kind[at(ox + x, oy + y)] = v; };
  const stamp = (x, y) => { for (const a of [-1, 0]) for (const b of [-1, 0]) set(x + a, y + b, PATH); };
  const walk = pts => { for (let i = 0; i + 1 < pts.length; i++) { let [x, y] = pts[i]; const [X, Y] = pts[i + 1]; while (x !== X || y !== Y) { stamp(x, y); if (x !== X) x += Math.sign(X - x); else y += Math.sign(Y - y); } stamp(x, y); } };
  const hub = id === 'hub', R = hub ? 4 : 2;
  const gates = { up: ry > 0, down: ry < 2, left: rx > 0, right: rx < 4 };

  // paths from each gate to a plaza in the middle
  const wob = () => ri(2, 4) * (r() < .5 ? -1 : 1) * (hub ? 0 : 1), a = wob(), b = wob(), c = wob(), d = wob();
  if (gates.up) walk([[CX, 0], [CX, 3], [CX + a, 3], [CX + a, 7], [CX, 7], [CX, CY]]);
  if (gates.down) walk([[CX, RH], [CX, RH - 3], [CX + b, RH - 3], [CX + b, 16], [CX, 16], [CX, CY]]);
  if (gates.left) walk([[0, CY], [3, CY], [3, CY + c], [8, CY + c], [8, CY], [CX, CY]]);
  if (gates.right) walk([[RW, CY], [RW - 3, CY], [RW - 3, CY + d], [20, CY + d], [20, CY], [CX, CY]]);
  for (let y = -R; y <= R; y++) for (let x = -R - 1; x <= R; x++) set(CX + x, CY + y, PATH);

  const reserve = new Set(), res = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) reserve.add((y + j) * RW + x + i); };
  const free = (x, y) => x > 0 && y > 0 && x < RW - 1 && y < RH - 1 && !reserve.has(y * RW + x) && K(x, y) !== PATH;
  const building = (img, x, y, w, h, t) => { // top-left tile and footprint
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { solid[at(ox + x + i, oy + y + j)] = 1; set(x + i, y + j, GROUND); if (t) things.set(at(ox + x + i, oy + y + j), t); }
    propRows[oy + y + h - 1].push({ img, x: (ox + x) * T + w * 12, y: (oy + y + h) * T - 1, X: ox + x + w / 2, Z: oy + y + h / 2, big: w }); res(x - 1, y - 2, w + 2, h + 4);
  };
  const npc = o => { o.x += ox; o.y += oy; o.px = o.x * T; o.py = o.y * T; o.dir ||= 'down'; o.home = [o.x, o.y, o.dir]; o.region = id; npcs.push(o); reserve.add((o.y - oy) * RW + o.x - ox); };

  let wardenAt;
  if (hub) {
    building('lab', 4, 4, 4, 3, { type: 'say', text: 'Fieldwick\'s Study. A sign reads: "In the garden. Mind the door, it is also in the garden."' });
    building('shop', 20, 4, 4, 3, { type: 'say', text: 'The Button Counter. Open whenever Mabel is standing outside it.' });
    building('lodge', 4, 14, 4, 3, { type: 'say', text: 'The Oddling Lodge. Something inside is snoring in harmony.' });
    building('fountain', 12, 10, 3, 2, { type: 'camp' });
    walk([[9, 8], [6, 8]]); walk([[19, 8], [23, 8]]); walk([[9, 13], [9, 18], [6, 18]]);
    npc({ key: 'prof', name: 'Prof. Fieldwick', look: { hair: '#efe3d0', coat: '#efe0c4', coatD: '#cdb890', beard: '#efe3d0', skin: '#f3cfa4' }, x: 6, y: 7 });
    npc({ key: 'shop', name: 'Mabel', look: { hair: '#a8494a', coat: '#74853a', coatD: '#5c6c30', skin: '#d9a278' }, x: 22, y: 7 });
    npc({ key: 'lodge', name: 'Otis', look: { hair: '#3f2c3c', coat: '#4d6a8f', coatD: '#3c5578', skin: '#a87452', hat: '#e0a040', hatD: '#b87c30' }, x: 6, y: 17 });
    npc({ key: 'champ', name: 'Ondine', look: { hair: '#c9b8a8', coat: '#73599b', coatD: '#5a447c', skin: '#8a5a42', scarf: '#f6cf5b' }, x: 21, y: 16 });
    npc({ key: 'kid', name: 'Nell', look: { hair: '#d99a52', coat: '#e0a040', coatD: '#b87c30' }, x: 11, y: 17, dir: 'right' });
    ORDER.forEach((sp, i) => { const an = i / 14 * Math.PI * 2 - Math.PI / 2, x = ox + 21 + Math.round(Math.cos(an) * 4.2), y = oy + 16 + Math.round(Math.sin(an) * 3.2); things.set(at(x, y), { type: 'stone', sp }); solid[at(x, y)] = 1; propRows[y].push({ stone: HOME[sp], x: x * T + 12, y: y * T + 22, X: x + .5, Z: y + .5 }); reserve.add((y - oy) * RW + x - ox); });
    res(18, 13, 7, 7); walk([[CX + 4, CY + 4], [CX + 4, 16], [22, 16]]);
    // open the ring where the path enters
    for (const [x, y] of [[17, 16], [17, 15], [16, 16]]) { const i = at(ox + x, oy + y); if (things.get(i)?.type !== 'stone') solid[i] = 0; }
  } else {
    const left = r() < .5, top = r() < .5, lx = left ? 4 : 20, ly = top ? 3 : 14, wx = lx + 1, wy = ly + 3;
    building('m_' + B.mark, lx, ly, 4, 3, { type: 'say', text: B.n + '. The door is shut. ' + B.w + ' is standing right outside it.' });
    walk(top ? [[wx + 1, wy + 1], [CX, wy + 1], [CX, CY]] : [[wx + 1, wy + 1], [CX, wy + 1], [CX, CY]]);
    wardenAt = [wx + 1, wy];
    npc({ key: 'w_' + id, warden: id, name: B.w, x: wx + 1, y: wy, look: { seed: 500 + rx * 7 + ry * 31, scarf: '#f6cf5b' } });
    prop('camp', ox + CX - 1, oy + CY - 1); things.set(at(ox + CX - 1, oy + CY - 1), { type: 'camp', id });
    prop('sign', ox + CX + 2, oy + CY - 3); set(CX + 2, CY - 3, GROUND);
    const nb = Object.entries(gates).filter(g => g[1]).map(([k]) => [{ up: 'North', down: 'South', left: 'West', right: 'East' }[k], BIOMES[WORLD[ry + DIRS[k][1]][rx + DIRS[k][0]]].n]);
    things.set(at(ox + CX + 2, oy + CY - 3), { type: 'say', text: nb.map(n => n.join(': ')).join('. ') + '.' }); reserve.add((CY - 3) * RW + CX + 2);
  }

  if (B.village) { // small houses gathered round the plaza, and the people who live in them
    const V = B.village; for (let n = 0, t = 0; n < V.n && t < 900; t++) { const x = ri(2, RW - 5), y = ri(3, RH - 5); let ok = Math.hypot(x + 1 - CX, y + 1 - CY) < 13; for (let j = -1; j < 4; j++) for (let i = -1; i < 3; i++) if (!free(x + i, y + j)) { if (j < 3 || K(x + i, y + j) !== PATH) ok = false; } if (!ok) continue; building(V.houses[n % V.houses.length], x, y, 2, 2, { type: 'say', text: pickOf2(V.doors, r) }); n++; }
  }
  // liquid and tall grass blobs
  const blob = (v, x0, y0, rw, rh) => { for (let y = 1; y < RH - 1; y++) for (let x = 1; x < RW - 1; x++) if (((x - x0) / rw) ** 2 + ((y - y0) / rh) ** 2 + (r() - .5) * .25 < 1 && free(x, y) && (v === LIQ ? K(x, y) === GROUND && ![[-1, 0], [1, 0], [0, 1], [0, -1]].some(([a, b]) => K(x + a, y + b) === PATH) : K(x, y) === GROUND)) set(x, y, v); };
  const quads = [[7, 5], [21, 5], [7, 17], [21, 17]];
  if (id === 'wharf') for (let y = 18; y < RH; y++) for (let x = 0; x < RW; x++) if (K(x, y) !== PATH) set(x, y, LIQ);
  if (!hub) { quads.sort(() => r() - .5).slice(0, id === 'reef' ? 4 : 2).forEach(([x, y]) => blob(LIQ, x + ri(-2, 2), y + ri(-1, 1), ri(3, 4), 2.3)); }
  for (const [x, y] of hub ? [[24, 11], [3, 11]] : [...quads, [CX - 4, 4], [CX + 5, 17], [4, CY], [RW - 5, CY]]) blob(GRASS, x + ri(-2, 2), y + ri(-1, 1), hub ? 1.5 : ri(3, 5), hub ? 1.5 : ri(2, 3));
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) if (K(x, y) === LIQ) solid[at(ox + x, oy + y)] = 1;

  // walls, then scattered scenery
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
    const e = Math.min(x, y, RW - 1 - x, RH - 1 - y), k = K(x, y), i = at(ox + x, oy + y);
    if (k === PATH || k === LIQ || solid[i] || (e && reserve.has(y * RW + x))) continue;
    if (e === 0 || (e === 1 && r() < (B.dense ? .5 : .22))) { set(x, y, GROUND); if (e === 0) raised[i] = 1; prop(B.walls[r() < .68 ? 0 : 1], ox + x, oy + y, { dx: ri(-2, 2) }); }
    else if (k === GROUND && r() < (hub ? .05 : B.dense || .085)) prop(B.props[ri(0, B.props.length - 1)], ox + x, oy + y, { dx: ri(-3, 3) });
  }
  const flood = () => { const seen = new Set(), q = [hub ? [CX - 4, CY + 2] : [CX, CY]]; const occ = new Set(npcs.filter(n => n.region === id).map(n => (n.y - oy) * RW + n.x - ox)); while (q.length) { const [x, y] = q.pop(), k = y * RW + x; if (x < 0 || y < 0 || x >= RW || y >= RH || seen.has(k) || occ.has(k) || solid[at(ox + x, oy + y)]) continue; seen.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); } return seen; };
  let ok = flood();
  const spots = () => [...ok].map(k => [k % RW, k / RW | 0]).filter(([x, y]) => K(x, y) !== PATH && x > 1 && y > 1 && x < RW - 2 && y < RH - 2 && !reserve.has(y * RW + x));
  if (!hub) {
    const reg = ry * 5 + rx;
    for (let n = 0; n < 2; n++) for (let t = 0; t < 500; t++) {
      const s = spots(), [x, y] = s[ri(0, s.length - 1)], dir = Object.keys(DIRS)[ri(0, 3)], [dx, dy] = DIRS[dir]; let hit = false;
      for (let k = 1; k <= 3; k++) { const X = x + dx * k, Y = y + dy * k; if (X < 1 || Y < 1 || X > RW - 2 || Y > RH - 2 || solid[at(ox + X, oy + Y)]) break; if (K(X, Y) === PATH) { hit = true; break; } }
      if (!hit || (wardenAt && Math.hypot(x - wardenAt[0], y - wardenAt[1]) < 4) || npcs.some(o => o.region === id && Math.hypot(o.x - ox - x, o.y - oy - y) < 6)) continue;
      const tr = TRAINERS[(reg * 2 + n) % TRAINERS.length]; npc({ key: `t_${id}_${n}`, trainer: id, line: tr, name: tr[0], x, y, dir, look: { seed: reg * 13 + n * 7 + 3 } }); break;
    }
    ok = flood(); const s = spots(), q = s[ri(0, s.length - 1)];
    npc({ key: 'f_' + id, text: B.f, name: pickOf2(['Traveller', 'Rambler', 'Local'], r), x: q[0], y: q[1], look: { seed: reg * 29 + 11 } });
    if (B.village) for (const [nm, text] of B.village.say) { const s3 = spots().filter(([x, y]) => K(x, y) === GROUND && Math.hypot(x - CX, y - CY) < 10), c = s3[ri(0, s3.length - 1)]; if (c) npc({ key: 'v_' + nm, text, name: nm, x: c[0], y: c[1], look: { seed: text.length * 7 + nm.length } }); ok = flood(); }
    ok = flood();
    for (let n = 0; n < 3; n++) { const s2 = spots(), [x, y] = s2[ri(0, s2.length - 1)]; reserve.add(y * RW + x); pickups.push({ key: `p_${id}_${n}`, x: ox + x, y: oy + y, item: ['bell', 'tonic', pickOf2(['tea', 'feast', 'bell'], r)][n], n: n ? 1 : 2 }); }
  }
  for (const k of ok) open[at(ox + k % RW, oy + (k / RW | 0))] = 1;
}
const pickOf2 = (a, r) => a[Math.floor(r() * a.length)];

const FOLKLOOK = { sprite: { ears: 1 }, goblin: { ears: 2, skin: '#98b64e' }, elf: { ears: 1, skin: '#8c7cb8', hair: '#dfe4f4' }, dwarf: { beard: '#d8a868' } };
function genWorld() {
  WORLD.forEach((row, y) => row.forEach((id, x) => genRegion(id, x, y)));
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
    case 'plank': return y % 8 === 0 || (x + (y / 8 | 0) * 17) % 48 === 0 ? 1 : 0;
  } return n > .66 ? 1 : n < .32 ? 2 : 0;
}
const ramps = {}; // nine-step colour ramp per biome: dark, base, light
const ramp = id => ramps[id] ||= (() => { const [b, d, l] = BIOMES[id].g.map(hex), m = (p, q, t) => p.map((v, i) => Math.round(v + (q[i] - v) * t)); return Array.from({ length: 9 }, (_, i) => i < 4 ? m(d, b, i / 4) : m(b, l, (i - 4) / 4)); })();
/** Brushed turf: long diagonal strokes over a soft cloud, or the biome's own paving. */
function turf(id, x, y) {
  const B = BIOMES[id], R = ramp(id), s = noise((x * .82 + y * .57) * .2 + 320, (y * .82 - x * .57) * 1.05 + 320), n = noise(x * .3 + 60, y * .3), v = s * .62 + n * .5, q = B.gp ? pattern(B.gp, x, y, n) : 0;
  return q === 1 ? R[0] : q === 2 ? R[clamp(Math.floor(v * 4) + 5, 5, 8)] : R[clamp(Math.floor(v * (B.gp ? 5 : 9) - (B.gp ? 0 : .6)), 0, 8)];
}
function paintRegion(rx, ry) {
  const w = RW * T, h = RH * T, c = canvas(w, h), x2 = c.getContext('2d'), im = x2.createImageData(w, h), d = im.data, mask = new Uint8Array(w * h * 4);
  const ox = rx * w, oy = ry * h, rgb = {}, H = s => rgb[s] ||= hex(s);
  const k = (x, y) => kind[at(clamp(x, 0, WW - 1), clamp(y, 0, WH - 1))], up = (x, y) => raised[at(clamp(x, 0, WW - 1), clamp(y, 0, WH - 1))];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const wx = ox + x, wy = oy + y, n1 = noise(wx * .7, wy * .7), n2 = noise(wy * 1.9 + 40, wx * 1.9), id = WORLD[clamp(Math.floor((wy + (n1 - .5) * 26) / h), 0, 2)][clamp(Math.floor((wx + (n2 - .5) * 26) / w), 0, 4)], B = BIOMES[id];
    const u = (wx + (n2 - .5) * 9) / T - .5, v = (wy + (n1 - .5) * 9) / T - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b;
    const k0 = k(i, j), k1 = k(i + 1, j), k2 = k(i, j + 1), k3 = k(i + 1, j + 1), m = K => (k0 === K) * w0 + (k1 === K) * w1 + (k2 === K) * w2 + (k3 === K) * w3;
    const L = m(LIQ), P = m(PATH), G = m(GRASS), U = up(i, j) * w0 + up(i + 1, j) * w1 + up(i, j + 1) * w2 + up(i + 1, j + 1) * w3, jag = (noise(wx * 3.4, wy * 1.2 + 50) - .5) * .3, R = ramp(id); let col;
    if (L > .5) col = L < .62 ? H(B.l[2]) : n1 > .55 ? H(B.l[0]) : H(B.l[1]);
    else if (P > .5 + jag) { const q = pattern(B.pp, wx, wy, n2), e = P - jag; col = e < .58 ? H(B.p[1]) : B.pp ? H(B.p[q === 1 ? 1 : 0]) : e < .68 && (wx + wy) % 2 ? H(B.p[1]) : n2 > .74 ? H(B.p[1]) : H(B.p[0]); }
    else if (L > .4) col = H(B.rk[0]);
    else if (P > .36 + jag) col = R[0];
    else if (G > .45 + jag) col = H(B.t[0]);
    else col = U > .4 && U < .56 ? R[8] : turf(id, wx, wy);
    const o = (y * w + x) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; mask[o] = L > .5 ? 0 : 255; mask[o + 1] = U > .5 ? 255 : 0; mask[o + 2] = L * 255; mask[o + 3] = 255;
  }
  x2.putImageData(im, 0, 0);
  const id = WORLD[ry][rx], B = BIOMES[id], r = mulberry(rx * 31 + ry * 7 + 5), px = (c, x, y, w = 1, h = 1) => { x2.fillStyle = c; x2.fillRect(x | 0, y | 0, w, h); }, R = ramp(id).map(v => `rgb(${v})`), dk = `rgb(${ramp(id)[0].map(v => Math.round(v * .82))})`;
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
    if (p.big === 4) { x2.beginPath(); x2.moveTo(X - 44, Z + 30); x2.lineTo(X + 44, Z + 30); x2.lineTo(X + 74, Z + 14); x2.lineTo(X + 74, Z - 22); x2.lineTo(X + 44, Z - 34); x2.lineTo(X - 44, Z - 10); x2.fill(); }
    else { const s = p.big === 2 ? 25 : p.big ? 40 : SHADE[p.img] || 9; x2.beginPath(); x2.ellipse(X + s * .32, Z + s * .18, s * 1.05, s * .72, .12, 0, 7); x2.fill(); if (s > 14) { x2.fillStyle = '#c0d0e4'; x2.beginPath(); x2.ellipse(X + s * .36, Z + s * .2, s * 1.25, s * .9, .12, 0, 7); x2.fill(); } }
  }
  x2.globalCompositeOperation = 'source-over';
  return { c, mask, w, h };
}
const SHADE = { blackpine: 19, blackoak: 21, andpeak: 19, terrace: 17, llama: 12, flagpole: 9, cairn: 11, still: 14, tree: 20, blossom: 19, oldtree: 23, mosspine: 19, nightpine: 19, snowpine: 19, coffeetree: 17, palm: 20, puff: 17, giantflower: 14, peak: 17, moonrock: 14, hedge: 15, rampart: 15, shelf: 15, stall: 17, spire: 13, spire2: 15, topiary: 11, scrap: 15, crates: 14, cafetable: 17, camp: 12, sacks: 14 };
const groundOf = (rx, ry) => { const k = rx + ',' + ry; if (!ground[k]) { const g = ground[k] = paintRegion(rx, ry); if (R3.ok) { g.gl = R3.upload(g.c, g.mask, g.w, g.h); g.mask = null; } else for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) if (kind[at(rx * RW + x, ry * RH + y)] === GRASS) g.c.getContext('2d').drawImage(IMG['g_' + WORLD[ry][rx]][(x * 7 + y * 3) % 3], x * T, y * T - 6); } return ground[k]; };

// ---------- Roaming creatures ----------
let roamers = [];
function stockRoamers(pl, force) {
  const id = regionAt(pl.x, pl.y); roamers = roamers.filter(r => force ? false : Math.hypot(r.x - pl.x, r.y - pl.y) < 34);
  const sp = BIOMES[id].sp; if (!sp) return;
  const [rx, ry] = regionPos(id);
  for (let t = 0; t < 60 && roamers.filter(r => r.region === id).length < 6; t++) {
    const x = rx * RW + 2 + rnd(RW - 4), y = ry * RH + 2 + rnd(RH - 4), i = at(x, y);
    if (!open[i] || kind[i] === PATH || Math.hypot(x - pl.x, y - pl.y) < (force ? 4 : 9) || blocked(x, y) || roamers.some(r => Math.hypot(r.x - x, r.y - y) < 4)) continue;
    roamers.push({ sp, region: id, x, y, px: x * T, py: y * T, t: Math.random() * 3, ph: Math.random() * 6, flip: Math.random() < .5 });
  }
}
function npcAt(x, y) { return npcs.find(n => n.x === x && n.y === y); }
function roamerAt(x, y) { return roamers.find(r => r.x === x && r.y === y); }
function blocked(x, y) { return !inside(x, y) || solid[at(x, y)] || !!npcAt(x, y) || !!roamerAt(x, y); }
function updateRoamers(dt, pl) {
  for (const r of roamers) {
    const tx = r.x * T, ty = r.y * T, s = 34 * dt; r.ph += dt; r.moving = r.px !== tx || r.py !== ty;
    if (r.moving) { r.px += clamp(tx - r.px, -s, s); r.py += clamp(ty - r.py, -s, s); continue; }
    if ((r.t -= dt) > 0) continue; r.t = .8 + Math.random() * 3;
    const [dx, dy] = pickOf(Object.values(DIRS)), X = r.x + dx, Y = r.y + dy;
    if (!blocked(X, Y) && open[at(X, Y)] && kind[at(X, Y)] !== PATH && regionAt(X, Y) === r.region && !(pl.x === X && pl.y === Y) && !(pl.tx === X && pl.ty === Y)) { r.x = X; r.y = Y; if (dx) r.flip = dx > 0; }
  }
}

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
  for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 5; rx++) { const X = rx * RW * T - camx, Y = ry * RH * T - camy; if (X < W && Y < H && X + RW * T > 0 && Y + RH * T > 0) x.drawImage(groundOf(rx, ry).c, X, Y); }
  const x0 = Math.floor(camx / T), y0 = Math.floor(camy / T), x1 = Math.ceil((camx + W) / T), y1 = Math.ceil((camy + H) / T);
  for (let y = y0; y < y1; y++) for (let X = x0; X < x1; X++) if (inside(X, y) && kind[at(X, y)] === LIQ) { // glints
    const s = (X * 37 + y * 91) % 7, ph = (t * .35 + s * .31) % 1; if (ph < .6 && s < 4) { x.fillStyle = BIOMES[regionAt(X, y)].l[2]; const w = Math.round(Math.sin(ph / .6 * Math.PI) * 8); x.fillRect(X * T - camx + 5 + s * 2, y * T - camy + 6 + s * 4, w, 1); if (w > 4) x.fillRect(X * T - camx + 8 + s * 2, y * T - camy + 8 + s * 4, w - 4, 1); }
  }
  const list = [];
  for (let y = Math.max(0, y0 - 1); y < Math.min(WH, y1 + 5); y++) for (const p of propRows[y]) if (p.x > camx - 60 && p.x < camx + W + 60) list.push({ y: p.y, f: () => { const im = p.stone ? IMG[save.sigils[p.stone] ? 'stone1' : 'stone0'] : IMG[p.img]; x.drawImage(im, Math.round(p.x - im.width / 2) - camx, Math.round(p.y - im.height) - camy); if (p.img === 'camp') { x.globalAlpha = .16 + Math.sin(t * 5) * .04; x.fillStyle = '#ffe08a'; x.beginPath(); x.arc(p.x - camx, p.y - 26 - camy, 26, 0, 7); x.fill(); x.globalAlpha = 1; } } });
  const vis = o => o.px > camx - 80 && o.px < camx + W + 60 && o.py > camy - 60 && o.py < camy + H + 80;
  const cover = (o, n = 1) => { for (let i = -(n - 1) / 2; i <= (n - 1) / 2; i++) { const X = o.x + Math.round(i), id = regionAt(o.x, o.y), g = IMG['g_' + id][1]; x.drawImage(g, 0, 15, T, 15, Math.round(o.px + i * T) - camx, Math.round(o.py) + 9 - camy, T, 15); } };
  for (const p of pickups) if (!save.got[p.key]) { const o = { px: p.x * T, py: p.y * T }; if (vis(o)) list.push({ y: o.py + 18, f: () => { x.drawImage(IMG.parcel, o.px + 3 - camx, o.py + 3 - camy); if ((t + p.x) % 2 < .5) mote(x, 'star', o.px + 18 - camx, o.py + 4 - camy, t); } }); }
  const body = (o, key, step) => () => { shadow(x, o.px + 12 - camx, o.py + 21 - camy, 7); const im = FOLK[key][o.dir][step]; x.drawImage(im, Math.round(o.px) + 12 - im.width / 2 - camx, Math.round(o.py) + 23 - im.height - camy); if (kind[at(o.x, o.y)] === GRASS) cover(o); if (o.alert > 0) { x.fillStyle = INK; x.fillRect(Math.round(o.px) + 6 - camx, Math.round(o.py) - 25 - camy, 12, 16); x.fillStyle = CREAM; x.fillRect(Math.round(o.px) + 7 - camx, Math.round(o.py) - 24 - camy, 10, 14); x.fillStyle = '#bd4453'; x.fillRect(Math.round(o.px) + 11 - camx, Math.round(o.py) - 22 - camy, 2, 6); x.fillRect(Math.round(o.px) + 11 - camx, Math.round(o.py) - 14 - camy, 2, 2); } };
  const gait = [0, 1, 0, 2];
  for (const n of npcs) if (vis(n)) list.push({ y: n.py + 22, f: () => { body(n, n.key, n.walking ? gait[(t * 8 | 0) % 4] : 0)(); if (n.warden && !save.sigils[n.warden]) mote(x, 'star', n.px + 12 - camx, n.py - 14 + Math.sin(t * 3) * 2 - camy, t); } });
  for (const r of roamers) if (vis(r)) list.push({ y: r.py + 21, f: () => {
    const D = DEX[r.sp], fl = D.fly || D.swim, cx = r.px + 12 - camx, hop = fl ? 7 + Math.sin(r.ph * 2.4) * 3 : r.moving ? Math.abs(Math.sin(r.ph * 9)) * 4 : 0;
    if (!D.bust) shadow(x, cx, r.py + 20 - camy, SPR[r.sp].width * .32); drawCreature(x, r.sp, cx, r.py + 21 - camy - hop, r.flip);
    if (D.bust) cover(r, r.sp === 'verdrake' ? 4 : 3); else if (!fl && kind[at(r.x, r.y)] === GRASS) cover(r, 2);
  } });
  if (pal.on) list.push({ y: pal.z * T + 2, f: () => { shadow(x, pal.x * T - camx, pal.z * T + 2 - camy, 12); drawCreature(x, pal.sp, pal.x * T - camx, pal.z * T + 4 - camy - pal.lift() * T, pal.flip, .8); } });
  list.push({ y: pl.py + 22.5, f: body(pl, 'player', pl.moving ? gait[(pl.walk * 2 | 0) % 4] : 0) });
  list.sort((a, b) => a.y - b.y).forEach(o => o.f());
  drawMotes(x, W, H, BIOMES[regionAt(pl.x, pl.y)].fx, t, dt, camx, camy);
}

// ---------- Companion: the first creature in your party walks at your side ----------
const pal = {
  on: false, sp: '', x: 0, z: 0, flip: false, ph: 0, go: false, hop: 0, heart: 0, side: 1, rest: 0,
  lift() { const D = DEX[this.sp]; return (D.fly || D.swim ? .3 + Math.sin(this.ph * 2.4) * .1 : this.go ? Math.abs(Math.sin(this.ph * 10)) * .16 : 0) + Math.sin(clamp(this.hop, 0, 1) * Math.PI) * .5; },
  spot(pl) { // beside you when you walk up or down, just behind when you walk left or right
    const d = pl.face || 'down', ux = pl.px / T + .5, uz = pl.py / T + .62, [dx] = DIRS[d], ok = (x, z) => { const X = Math.floor(x), Y = Math.floor(z); return inside(X, Y) && !solid[at(X, Y)] && !npcAt(X, Y); };
    const side = s => [ux + s * 1.3, uz - .08], opts = dx ? [[ux - dx * 1.35, uz - .12], [ux - dx * .9, uz - .8], [ux, uz - .9]] : [side(this.side), side(-this.side), [ux + this.side * .8, uz - .55], [ux, uz - .9]];
    const i = opts.findIndex(o => ok(...o)); if (!dx && i === 1) this.side *= -1; return opts[i < 0 ? 0 : i];
  },
  snap(pl) { const m = Game.save.party.find(m => m.hp > 0); this.on = !!m; if (m) { this.sp = m.sp; [this.x, this.z] = this.spot(pl); } },
  update(dt, pl) {
    const m = Game.save.party.find(m => m.hp > 0); if (!m) { this.on = false; return; } if (!this.on || m.sp !== this.sp) { this.snap(pl); this.hop = 1; }
    const [tx, tz] = this.spot(pl), dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); this.ph += dt; this.hop = Math.max(0, this.hop - dt * 2.2); this.heart = Math.max(0, this.heart - dt);
    if (d > 7) return this.snap(pl); this.go = d > (this.go ? .05 : .22);
    if (this.go) { const s = Math.min(d, dt * clamp(d * 13, 2.6, 18)); this.x += dx / d * s; this.z += dz / d * s; this.rest = 0; if (Math.abs(dx) > .12) this.flip = dx > 0; else if (!DIRS[pl.face || 'down'][0]) this.flip = this.x < pl.px / T + .5; else this.flip = DIRS[pl.face][0] > 0; }
    else if ((this.rest += dt) > 7) { this.rest = 0; this.hop = 1; this.flip = !this.flip; }
  },
};

// ---------- Night: multiply the picture by a lightmap with soft pools of lamplight ----------
const GLOW = { camp: [1, 3.6, '#ffdca0'], nightlamp: [1.3, 2.9, '#d8a8ff'], nightbloom: [.5, 1.5, '#8cb8f0'], crystal: [.6, 1.7, '#8cc0f0'], elfhouse: [.9, 2.5, '#c8a0f4'], elfhouse2: [.9, 2.5, '#a8a8fc'], elfhouse3: [.9, 2.5, '#d8a0e0'], m_nightpalace: [1.6, 5, '#c0a0f8'] };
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
let outer = null;
function outerRing() { // scenery beyond the edge of the map, so it never looks like a board
  const o = [], r = mulberry(99); for (let y = -7; y < WH + 5; y++) for (let x = -12; x < WW + 12; x++) { if (inside(x, y)) continue; const id = regionAt(clamp(x, 0, WW - 1), clamp(y, 0, WH - 1)); if (id === 'wharf' && y >= WH) continue; if ((x + y) % 2 || r() < .15) continue; const w = BIOMES[id].walls; o.push({ n: w[r() < .7 ? 0 : 1], x: x + .5 + (r() - .5) * .5, z: y + .5 + (r() - .5) * .3, s: 1 + r() * .35 }); } return o;
}
const standing = (im, px, py, o = {}) => ({ im, x: px / T + .5, z: py / T + .66, ...o });
function drawWorld3D(x, W, H, pl, t, dt, save) {
  const Q = Math.min(Game.Q, Game.cap), ux = pl.px / T + .5, uz = pl.py / T + .5, half = W / T * .5, here = regionAt(pl.x, pl.y), fog = fogOf(here), gait = [0, 1, 0, 2]; outer ||= outerRing();
  const cam = R3.aim(W, H, { x: clamp(ux, half * .8, WW - half * .8), y: .45, z: clamp(uz - .2, 5, WH - 3.5), D: 15, p: .86, foc: 15 * T });
  const smokes = [], glows = [], zFar = R3.unproject(W / 2, 0)[1] - 1.5, zNear = R3.unproject(W / 2, H)[1] + 3.2, sees3 = (X, Z, m = 2.4) => { if (Z < zFar || Z > zNear) return false; const d = cam.s * cam.ey - cam.c * (Z - cam.ez); return Math.abs(X - cam.ex) < W / 2 / cam.foc * d + m; };
  for (let y = Math.max(0, Math.floor(zFar)); y <= Math.min(WH - 1, Math.ceil(zNear)); y++) {
    for (const p of propRows[y]) { if (!sees3(p.X, p.Z, p.big ? 4 : 2)) continue; if (p.stone) { R3.put(save.sigils[p.stone] ? 'stone1' : 'stone0', p.X, 0, p.Z); continue; } const v = VARIANT[p.img], n = v ? v[(p.x + y) % v.length] : p.img; R3.put(n, p.X, p.up ? R3.PH : 0, p.Z, p.big === 2 ? 1 : p.big || p.img === 'camp' || p.img === 'sign' ? 1 : .94 + (p.x * 7 + y * 3) % 10 * .02, p.big ? undefined : tintFor(p.X, p.Z)); const gl = GLOW[p.img]; if (gl) glows.push([p.X, gl[0], p.Z + (p.big ? .8 : 0), gl[1], gl[2], 1]); if (p.img === 'm_forge' || p.img.startsWith('gobhouse')) smokes.push([p.X, p.Z, p.big]); if (p.img === 'm_windmill') R3.put('sails', p.X, 2.55, p.Z + 1.12); }
    for (let X = Math.max(0, Math.floor(cam.ex - 24)); X < Math.min(WW, cam.ex + 24); X++) if (kind[at(X, y)] === GRASS && sees3(X + .5, y + .5, 1)) { const id = regionAt(X, y), c = tintCache[id] ||= [R3.c01(BIOMES[id].t[2]).map(v => v * 1.02), BIOMES[id].t[3].map(R3.c01)], k = .94 + (X * 5 + y * 3) % 4 * .03; R3.put('grass', X + .5, 0, y + .5, 1, c[0].map(v => v * k)); if ((X * 7 + y * 5) % 3 === 0) R3.put('tips', X + .5, 0, y + .5, 1, c[1][(X + y * 3) % c[1].length]); }
  }
  for (const o of outer) if (sees3(o.x, o.z)) R3.put(VARIANT[o.n]?.[0] || o.n, o.x, R3.PH, o.z, o.s, tintFor(o.x, o.z));
  for (const p of pickups) if (!save.got[p.key] && sees3(p.x, p.y)) R3.put('parcel', p.x + .5, Math.abs(Math.sin(t * 2 + p.x)) * .06, p.y + .5);
  const beasts = roamers.filter(r => sees3(r.px / T + .5, r.py / T + .5)), cards = [], skirt = (sp, X, Z, n) => { const id = HOME[sp], c = R3.c01(BIOMES[id].t[2]); for (let i = 0; i < n; i++) R3.put('grass', X + (i - (n - 1) / 2) * .82, 0, Z + .3, .95, c); };
  for (const r of beasts) { const D = DEX[r.sp], fl = D.fly || D.swim; if (D.bust) skirt(r.sp, r.px / T + .5, r.py / T + .6, r.sp === 'verdrake' ? 4 : 2); cards.push(standing(SPR[r.sp], r.px, r.py, { flip: r.flip, lift: fl ? .35 + Math.sin(r.ph * 2.4) * .12 : r.moving ? Math.abs(Math.sin(r.ph * 9)) * .18 : 0, tilt: r.moving && !fl ? Math.sin(r.ph * 9) * .05 : 0, sy: 1 + (r.moving || fl ? 0 : Math.sin(r.ph * 3) * .015), r: SPR[r.sp].width / T * .32, none: D.bust })); }
  if (pal.on && !Bout.on) { const D = DEX[pal.sp]; if (D.bust) skirt(pal.sp, pal.x, pal.z - .05, pal.sp === 'verdrake' ? 3 : 2); cards.push({ im: SPR[pal.sp], x: pal.x, z: pal.z, s: .8, flip: pal.flip, lift: pal.lift(), tilt: pal.go && !(D.fly || D.swim) ? Math.sin(pal.ph * 10) * .06 : 0, sy: 1 + (pal.go ? 0 : Math.sin(pal.ph * 3) * .02), r: SPR[pal.sp].width / T * .26, none: D.bust }); }
  for (const n of npcs) if (sees3(n.px / T + .5, n.py / T + .5)) cards.push(standing(FOLK[n.key][n.dir][n.walking ? gait[(t * 8 | 0) % 4] : 0], n.px, n.py, { r: .36 }));
  cards.push(standing(FOLK.player[pl.dir][pl.moving ? gait[(pl.walk * 2 | 0) % 4] : 0], pl.px, pl.py, { r: .36 }));

  R3.begin(Q, fog.c); R3.flush(t, fog, [ux, uz + .1, 1], { sails: -t * .7 }); R3.planes(t, fog);
  for (let ry = 0; ry < 3; ry++) for (let rx = 0; rx < 5; rx++) {
    const z0 = ry * RH, z1 = z0 + RH, x0 = rx * RW, x1 = x0 + RW; if (z1 < zFar || z0 > zNear || x1 < cam.ex - 26 || x0 > cam.ex + 26) continue;
    const id = WORLD[ry][rx], B = BIOMES[id], g = groundOf(rx, ry).gl, R = [x0, z0, x1, z1], a = R3.c01(B.rk[0]), b = R3.c01(B.rk[1]), sea = id === 'wharf';
    R3.plane(0, R, 0, { g }); R3.plane(6, R, R3.PH, { g }); for (let i = 1; i < 6; i++) R3.plane(2, R, R3.PH * i / 6, { g, a, b, col: [0, 0, 0, .25 + i * .13] }); for (let i = 1; i < 4; i++) R3.plane(1, R, R3.WET * i / 4, { g, a, b, col: [0, 0, 0, .9 - i * .25] });
    R3.plane(3, sea ? [x0, z0, x1, z1 + 14] : R, R3.WET, { g, a: R3.c01(B.l[0]), b: R3.c01(B.l[1]), c: R3.c01(B.l[2]), wet: sea ? (RH + 14) / RH : 1 });
    const col = [...R3.c01(B.g[1]), 1], e = (...q) => R3.plane(5, q, R3.PH, { col }); if (!ry) e(x0 - (rx ? 0 : 20), -16, x1 + (rx < 4 ? 0 : 20), 0); if (ry === 2 && !sea) e(x0 - (rx ? 0 : 20), WH, x1 + (rx < 4 ? 0 : 20), WH + 14); if (!rx) e(-20, z0, 0, z1); if (rx === 4) e(WW, z0, WW + 20, z1);
  }
  R3.blend(true); for (const o of cards) if (!o.none) R3.disc(o.x, o.z - .04, o.r, o.r * .5, o.lift ? .26 : .36);
  for (const p of propRows.slice(Math.max(0, Math.floor(zFar)), Math.ceil(zNear)).flat()) if (p.img === 'camp') for (const q of [1.9, 1.2]) R3.disc(p.X, p.Z + .1, q, q * .8, .16 + Math.sin(t * 5) * .03, [1, .86, .45]);
  R3.blend(false); R3.sprites(cards, t, fog); x.drawImage(R3.canvas, 0, 0, W, H);
  const dusk = BIOMES[here].night ? 1 : 0; Game.dusk += clamp(dusk - Game.dusk, -dt * .8, dt * .8); if (dt > 0 && Game.fresh) { Game.dusk = dusk; Game.fresh = false; }
  if (Game.dusk > .01) { glows.push([ux, 1.1, uz, 3.1, '#e8d8c0']); if (pal.on) glows.push([pal.x, .7, pal.z, 1.9, '#8c84a8']); for (const r of beasts) glows.push([r.px / T + .5, .8, r.py / T + .5, 1.7, '#7c74a0']); nightfall(x, W, H, Game.dusk, glows.map(([X, Y, Z, r, c, lamp]) => { const q = R3.project(X, Y, Z); return [q.x, q.y, r * T * q.k, c, lamp]; }), t); }

  const over = (X, Y, Z, f) => { const p = R3.project(X, Y, Z); f(Math.round(p.x), Math.round(p.y)); };
  for (const n of npcs) { const X = n.px / T + .5, Z = n.py / T + .6; if (!sees3(X, Z)) continue; if (n.alert > 0) over(X, 2, Z, (a, b) => { x.fillStyle = INK; x.fillRect(a - 6, b - 12, 12, 16); x.fillStyle = CREAM; x.fillRect(a - 5, b - 11, 10, 14); x.fillStyle = '#bd4453'; x.fillRect(a - 1, b - 9, 2, 6); x.fillRect(a - 1, b - 1, 2, 2); }); else if (n.warden && !save.sigils[n.warden]) over(X, 1.95 + Math.sin(t * 3) * .07, Z, (a, b) => mote(x, 'star', a, b, t, 1)); }
  for (const p of pickups) if (!save.got[p.key] && (t + p.x) % 2 < .5 && sees3(p.x, p.y)) over(p.x + .8, .6, p.y + .5, (a, b) => mote(x, 'star', a, b, t));
  for (const [X, Z, b] of smokes) for (let i = 0; i < 3; i++) { const q = (t * .35 + i / 3 + X * .37) % 1; over(X + (b === 4 ? -1.3 : .45) + q * .5, (b === 4 ? 3.9 : 2.1) + q * 1.5, Z - .4, (a, c) => { x.globalAlpha = .55 * (1 - q); x.fillStyle = '#e8dcd8'; const r = 2 + q * 5 | 0; x.fillRect(a - r, c - r, r * 2, r * 2 - 1); x.fillRect(a - r + 1, c - r - 1, r * 2 - 2, r * 2 + 1); x.globalAlpha = 1; }); }
  if (pal.on && pal.heart > 0) over(pal.x, SPR[pal.sp].height * .8 / T * .9 + 1.6 - pal.heart * .3, pal.z, (a, b) => mote(x, 'heart', a, b, t, 1));
  drawMotes(x, W, H, BIOMES[here].fx, t, dt, pl.px, pl.py * .75);
}
const drawWorld = (...a) => (R3.ok && !R3.lost() ? drawWorld3D : drawWorld2D)(...a);
