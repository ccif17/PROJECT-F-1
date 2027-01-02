'use strict';
// Everything that wanders: wild creatures going about their day and the companions you let out.
// Meeting one is settled in a turn-based bout (battle.js). Units are map tiles and seconds.
const TEAM = 6; // how many creatures you can carry ready, and let out to walk with you
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

class Unit {
  constructor(m, team, x, z) {
    const D = DEX[m.sp]; Object.assign(this, { m, team, x, z, home: { x, z }, D, mood: D.mood, lurk: D.hab === 'grass', state: 'idle', face: Math.random() < .5, ph: Math.random() * 9, t: Math.random() * 2, alert: 0, pop: 0, rest: 0, kx: 0, kz: 0, go: null, hidden: false });
    this.size = D.sz * (m.alpha ? 1.35 : 1); this.r = clamp(SPR[m.sp].width * (D.girth || 1) * this.size / T * .3, .28, 1.1); this.tall = SPR[m.sp].height * this.size / T;
  }
  get walk() { return .7 + this.D.st[3] / 130; }
  get run() { return 2.5 + this.D.st[3] / 38; }
  get flying() { return this.D.hab === 'air'; }
  get wet() { return !this.flying && inside(Math.floor(this.x), Math.floor(this.z)) && kind[at(Math.floor(this.x), Math.floor(this.z))] === LIQ; }
}

const Life = {
  units: [], sparks: [], texts: [], chase: 0, pops: {}, spots: {}, stealth: 0,
  hero: { x: 0, z: 0, r: .3, roll: 0, rollCd: 0, dx: 0, dz: 1, speed: 0 },
  mine() { return this.units.filter(u => u.team === 'mine'); },
  unitOf(m) { return this.units.find(u => u.m === m); },
  clear() { this.units = []; this.pops = {}; this.chase = 0; },

  // ---------- ground rules ----------
  can(u, x, z) {
    if (x < .7 || z < .7 || x > WW - .7 || z > WH - .7) return false; const i = at(Math.floor(x), Math.floor(z));
    if (u.D?.hab === 'air') return true; if (u.D?.hab === 'water') return kind[i] === LIQ || (u.team !== 'wild' && !solid[i]); return !solid[i];
  },
  step(u, vx, vz, dt) { // slides along obstacles; returns false when fully stuck
    const nx = u.x + vx * dt, nz = u.z + vz * dt, p = .18; let ok = false;
    if (this.can(u, nx + Math.sign(vx) * p, u.z)) { u.x = nx; ok = true; } if (this.can(u, u.x, nz + Math.sign(vz) * p)) { u.z = nz; ok = ok || Math.abs(vz) > .1; } return ok;
  },
  toward(u, x, z, speed, dt) {
    const dx = x - u.x, dz = z - u.z, d = Math.hypot(dx, dz); if (d < .08) { u.moving = false; return d; } const s = Math.min(speed, d / dt); let vx = dx / d * s, vz = dz / d * s;
    if (u.dodge > 0) { u.dodge -= dt; const k = u.side; [vx, vz] = [vx * .2 - vz * k, vz * .2 + vx * k]; }
    if (!this.step(u, vx, vz, dt) && !(u.dodge > 0)) { u.dodge = .5; u.side = Math.random() < .5 ? 1 : -1; } u.moving = true; u.speed = s; u.vz = vz / (s || 1); if (Math.abs(vx) > .15) u.face = vx > 0; return d;
  },

  // ---------- population ----------
  spotsOf(id) {
    if (this.spots[id]) return this.spots[id]; const [rx, ry] = regionPos(id), s = { land: [], grass: [], water: [], air: [] };
    for (let y = ry * RH + 1; y < (ry + 1) * RH - 1; y++) for (let x = rx * RW + 1; x < (rx + 1) * RW - 1; x++) { const i = at(x, y), q = [x + .5, y + .5]; if (kind[i] === LIQ && kind[at(x + 1, y)] === LIQ && kind[at(x - 1, y)] === LIQ) s.water.push(q); if (!open[i]) continue; if (kind[i] === GRASS) s.grass.push(q); if (kind[i] !== PATH) { s.land.push(q); s.air.push(q); } }
    return this.spots[id] = s;
  },
  populate(id) { // the creatures that live here in numbers set by their rarity, then visitors drawn by rarity
    this.pops[id] = 1; const own = FAUNA[id].filter(k => DEX[k].home === id), full = own.length ? 11 : 7, here = () => this.units.filter(u => u.team === 'wild' && u.land === id).length;
    for (const sp of own) { const [lo, hi] = RAR(sp).home; let n = lo < 1 ? +(Math.random() < lo) : lo + rnd(hi - lo + 1); while (n > 0) { const g = Math.min(n, DEX[sp].rar === 'common' ? 3 : 1); this.settle(id, sp, g); n -= g; } }
    for (let t = 0; t < 30 && here() < full; t++) { const k = visitor(id); this.settle(id, k, DEX[k].rar === 'common' ? 1 + rnd(3) : 1); }
  },
  settle(id, sp, n) {
    const D = DEX[sp], S = this.spotsOf(id), [cx, cz] = centre(id), h = this.hero, early = sigils() === 0, q0 = Math.random(), mood = id === 'hub' ? 'calm' : D.mood === 'wary' && q0 < .3 ? 'wild' : D.mood === 'wild' && q0 < .2 ? 'wary' : D.mood; // some individuals are in a worse mood than their kind
    const lurk = D.hab === 'grass' || (D.hab === 'land' && D.sz < 1 && Math.random() < .28), spots = lurk && S.grass.length > 5 ? S.grass : S[D.hab === 'grass' ? 'land' : D.hab]; if (spots.length < 4) return; if (early && mood === 'wild') n = Math.min(n, 2);
    let c = null; for (let t = 0; t < 50 && !c; t++) { const q = pickOf(spots); if (Math.hypot(q[0] - h.x, q[1] - h.z) > (mood === 'wild' ? 8 : 5) && (mood !== 'wild' || Math.hypot(q[0] - cx, q[1] - cz) > 6)) c = q; } if (!c) return; const herd = {};
    for (let i = 0; i < n; i++) { let [x, z] = c; for (let t = 0; t < 12; t++) { const a = c[0] + (Math.random() - .5) * 4, b = c[1] + (Math.random() - .5) * 4; if (this.can({ D, team: 'wild' }, a, b) && (!lurk || kind[at(Math.floor(a), Math.floor(b))] === GRASS)) { x = a; z = b; break; } }
      const alpha = !early && Math.random() < .05, m = newMon(sp, Math.max(2, wildLv() + (early ? 0 : RAR(sp).lv) + (alpha ? 3 : 0))); if (alpha) { m.alpha = 1; m.hp = maxHp(m); } const u = new Unit(m, 'wild', x, z); Object.assign(u, { herd, land: id, mood, lurk, hidden: lurk && kind[at(Math.floor(x), Math.floor(z))] === GRASS }); if (!herd.lead) herd.lead = u; this.units.push(u); }
  },
  tend() { // wake lands you approach, put to sleep the ones you left
    const h = this.hero; for (const id of WORLD.flat()) { const [rx, ry] = regionPos(id), dx = Math.max(rx * RW - h.x, 0, h.x - (rx + 1) * RW), dz = Math.max(ry * RH - h.z, 0, h.z - (ry + 1) * RH), d = Math.hypot(dx, dz); if (d < 9 && !this.pops[id]) this.populate(id); if (d > 15 && this.pops[id]) { delete this.pops[id]; this.units = this.units.filter(u => u.team !== 'wild' || u.land !== id || u.state === 'chase'); } }
  },

  // ---------- companions ----------
  summon(m, quiet) {
    if (!m || m.hp <= 0) { if (m && !quiet) this.feed(`${DEX[m.sp].n} is tuckered out. Rest at a lantern or brew some tea.`); return false; } if (this.unitOf(m)) return false;
    const h = this.hero; let x = h.x, z = h.z; for (let t = 0; t < 14; t++) { const a = Math.random() * 6.3, X = h.x + Math.cos(a) * 1.3, Z = h.z + Math.sin(a) * 1.1; if (!solid[at(Math.floor(X), Math.floor(Z))]) { x = X; z = Z; break; } }
    const u = new Unit(m, 'mine', x, z); u.pop = .45; u.fresh = true; u.slot = Game.save.party.indexOf(m); this.units.push(u); this.burst(x, z, 'star', 10); if (!quiet) Sound.fx('join'); return true;
  },
  recall(u) { this.units = this.units.filter(q => q !== u); this.burst(u.x, u.z, 'star', 8); Sound.fx('blip'); },
  toggle(i) { const m = Game.save.party[i], u = m && this.unitOf(m); if (u) this.recall(u); else this.summon(m); },
  all() { const out = this.mine(); if (out.length) out.forEach(u => this.recall(u)); else { let n = 0; Game.save.party.forEach(m => { if (this.summon(m, true)) n++; }); if (n) Sound.fx('join'); else this.feed('Everyone is tuckered out. Find a lantern.'); } },

  // ---------- trouble ----------
  /** A hostile one has noticed you: it and its herd come running. Touching you, or a companion in the way, starts a bout. */
  provoke(u) { for (const q of u.herd ? this.units.filter(q => q.herd === u.herd && dist(q, u) < 6) : [u]) { q.hidden = false; if (q.state !== 'chase') { q.state = 'chase'; q.alert = .7; q.rest = .55 + Math.random() * .3; } } Sound.fx('alert'); },
  giveUp(u) { u.state = 'back'; u.t = 5; },
  /** Everyone backs off for a moment, so one bout does not run straight into the next. */
  hush(secs = 3.5) { this.stealth = secs; for (const u of this.units) if (u.team === 'wild' && u.state === 'chase') this.giveUp(u); },

  // ---------- minds ----------
  wild(u, dt, hush) {
    const h = this.hero, d = dist(u, h);
    if (u.hidden) { // waiting in the grass: a rustle gives it away
      if (d < 4.5 && Math.random() < dt * 1.3) this.burst(u.x, u.z, 'leaf', 2, .5); if (d >= 1.9 || hush) return; u.hidden = false; u.pop = .4; u.alert = .7; this.burst(u.x, u.z, 'leaf', 12, .5); Sound.fx('alert');
      if (u.mood === 'wild' && this.stealth <= 0) { u.state = 'chase'; u.rest = .45; const a = Math.atan2(h.z - u.z, h.x - u.x); u.kx = Math.cos(a) * 3; u.kz = Math.sin(a) * 3; } else if (u.mood === 'calm') { u.state = 'flee'; u.from = h; u.t = 1.6; } else { u.state = 'idle'; u.t = 1.5; } return;
    }
    if (u.state === 'chase') {
      if (hush) return; if (d > 10 || Math.hypot(u.x - u.home.x, u.z - u.home.z) > 14 || this.lit(h.x, h.z)) { this.giveUp(u); return; } this.chase = 1; u.rest -= dt; if (u.rest > 0) { u.face = h.x > u.x; return; }
      const guard = this.mine().find(m => dist(m, u) < u.r + m.r + .15); if (guard || d < u.r + .55) { encounter(u, guard); return; } this.toward(u, h.x, h.z, u.run, dt); return;
    }
    if (u.state === 'flee') { u.t -= dt; const f = u.from || h, a = Math.atan2(u.z - f.z, u.x - f.x) + Math.sin(u.ph) * .5; this.toward(u, u.x + Math.cos(a) * 2, u.z + Math.sin(a) * 2, u.run * .85, dt); if (u.t <= 0 && dist(u, f) > 4) { u.state = 'idle'; u.t = 1; u.home = { x: u.x, z: u.z }; } else if (u.t < -3) { u.state = 'idle'; } return; }
    if (u.state === 'back') { u.t -= dt; if (this.toward(u, u.home.x, u.home.z, u.run * .6, dt) < 1 || u.t <= 0) { u.state = 'idle'; u.home = { x: u.x, z: u.z }; } return; }
    if (!hush && u.mood === 'wild' && d < 5 && this.stealth <= 0 && !this.lit(h.x, h.z)) { this.provoke(u); return; }
    if (!hush && u.mood === 'calm' && d < 1.5 && h.moving) { u.state = 'flee'; u.from = h; u.t = .8; return; }
    // daily life: graze, drift, paddle, keep near the herd
    u.t -= dt; if (u.go) { if (this.toward(u, u.go.x, u.go.z, u.walk * (u.flying ? 1.5 : 1), dt) < .2 || u.t < -5) { u.go = null; u.t = u.flying || u.wet ? .2 + Math.random() : 1 + Math.random() * 4; } return; } u.moving = false;
    if (u.t > 0) return; const L = u.herd?.lead, c = L && L !== u && L.m.hp > 0 && this.units.includes(L) ? L : u.home, R = L === u ? 5 : c === L ? 2.2 : 3.5, a = Math.random() * 6.3, q = { x: c.x + Math.cos(a) * R * Math.random(), z: c.z + Math.sin(a) * R * Math.random() }; u.t = 0;
    if (this.can(u, q.x, q.z) && regionAt(Math.floor(q.x), Math.floor(q.z)) === u.land && !this.lit(q.x, q.z, 3)) { u.go = q; if (L === u) u.home = { x: u.x, z: u.z }; } else u.t = .2;
    if (u.lurk && kind[at(Math.floor(u.x), Math.floor(u.z))] === GRASS && d > 7 && Math.random() < .5) u.hidden = true;
  },
  lit(x, z, R = 4.5) { const id = regionAt(clamp(Math.floor(x), 0, WW - 1), clamp(Math.floor(z), 0, WH - 1)), [cx, cy] = centre(id); return Math.hypot(x - cx + .5, z - cy + .5) < R; }, // wild things keep clear of lantern light
  friend(u, dt, hush) {
    const h = this.hero, d = dist(u, h); if (d > 11) { u.x = h.x + (Math.random() - .5); u.z = h.z + .2; u.pop = .4; this.burst(u.x, u.z, 'star', 6); return; }
    if (!hush) { const foe = this.units.filter(q => q.team === 'wild' && q.state === 'chase' && dist(q, h) < 5).sort((a, b) => dist(a, u) - dist(b, u))[0]; if (foe) { u.go = null; u.guard = true; const k = Math.atan2(foe.z - h.z, foe.x - h.x), D = Math.max(.9, Math.min(1.5, dist(foe, h) * .6)); this.toward(u, h.x + Math.cos(k) * D, h.z + Math.sin(k) * D, u.run * 1.7, dt); return; } u.guard = false; } // step between you and trouble
    if (u.m.hp < maxHp(u.m)) u.m.hp = Math.min(maxHp(u.m), u.m.hp + maxHp(u.m) * .008 * dt);
    u.t -= dt; const a = u.slot * 1.57 + .8, far = d > 3.2; if (h.moving && d > 1.5) { const q = { x: h.x + Math.cos(a) * 1.5 - h.dx * .7, z: h.z + Math.sin(a) * 1.15 - h.dz * .5 }; u.go = null; this.toward(u, q.x, q.z, clamp(dist(u, q) * 3.2, 1.4, Math.max(u.run, h.speed * 1.25)), dt); return; }
    if (far) { this.toward(u, h.x + Math.cos(a) * 1.3, h.z + Math.sin(a), u.run, dt); return; } // otherwise, they are free to potter about
    if (u.go) { if (this.toward(u, u.go.x, u.go.z, u.walk * 1.1, dt) < .15 || u.t < -4) { u.go = null; u.t = .8 + Math.random() * 3.5; } return; } u.moving = false; if (u.t > 0) return; const b = Math.random() * 6.3, R = 1 + Math.random() * 1.9, q = { x: h.x + Math.cos(b) * R, z: h.z + Math.sin(b) * R }; u.t = 0; if (this.can(u, q.x, q.z)) u.go = q; else u.t = .2;
  },

  // ---------- clockwork ----------
  update(dt, hush) {
    const h = this.hero; if (!hush) this.stealth = Math.max(0, this.stealth - dt); this.chase = Math.max(0, this.chase - dt); if ((this.tick = (this.tick || 0) - dt) <= 0) { this.tick = .5; this.tend(); }
    for (const u of [...this.units]) {
      if (u.team === 'wild' && dist(u, h) > 19) continue; u.ph += dt; for (const k of ['alert', 'pop']) u[k] = Math.max(0, u[k] - dt); u.moving = false;
      if (Math.abs(u.kx) + Math.abs(u.kz) > .2) { this.step(u, u.kx, u.kz, dt); u.kx *= 1 - 9 * dt; u.kz *= 1 - 9 * dt; }
      if (u.team === 'wild') this.wild(u, dt, hush || Game.script > 0); else this.friend(u, dt, hush); if (u.moving) u.gait = (u.gait || 0) + dt * (2.5 + (u.speed || 1) * 1.6); Turn.swing(u, dt);
    }
    const vis = this.units.filter(u => !u.hidden && dist(u, h) < 14); // nobody stands inside anybody
    for (let i = 0; i < vis.length; i++) { const a = vis[i]; for (let j = i + 1; j < vis.length; j++) { const b = vis[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, m = (a.r + b.r) * .9 - d; if (m > 0) { const k = Math.min(3, m * 7); this.step(a, -dx / d * k, -dz / d * k, dt); this.step(b, dx / d * k, dz / d * k, dt); } } const dx = a.x - h.x, dz = a.z - h.z, d = Math.hypot(dx, dz) || .01, m = a.r * .7 + .35 - d; if (m > 0 && a.state !== 'chase' && !a.guard) this.step(a, dx / d * 3, dz / d * 3, dt); }
    for (const l of [this.sparks, this.texts]) for (const q of l) q.t += dt; this.sparks = this.sparks.filter(q => q.t < q.d); this.texts = this.texts.filter(q => q.t < 1);
    if (!hush) for (const m of Game.save.party) if (m.hp > 0 && !this.unitOf(m)) m.hp = Math.min(maxHp(m), m.hp + maxHp(m) * .008 * dt);
    for (const u of vis) if (u.team === 'wild' && dist(u, h) < 8) Game.save.seen[u.m.sp] = 1;
  },
  burst(x, z, k, n = 8, y = .6, R = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = (.6 + Math.random()) * R; this.sparks.push({ x, z, y, X: x + Math.cos(a) * v, Z: z + Math.sin(a) * v * .8, k, t: 0, d: .35 + Math.random() * .3, up: .3 + Math.random() * .7 }); } },
  say(x, z, s, c, y = 1.5, k = 1) { this.texts.push({ x: x + (Math.random() - .5) * .5, z, y, s, c, k, t: 0 }); },
  feed(s, secs = 4) { const f = $('#feed'); if (!f) return; const e = el('p'); e.textContent = s; f.append(e); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => e.remove(), secs * 1000); },

  // ---------- pictures ----------
  overlay(x, over, beasts, t) {
    for (const s of this.sparks) { const q = s.t / s.d; over(s.x + (s.X - s.x) * q, s.y + Math.sin(q * 3.14) * s.up, s.z + (s.Z - s.z) * q, (a, b) => mote(x, s.k, a, b, t + s.X, q < .6 ? 2 : 1)); }
    const near = Game.script ? null : nearby()?.u;
    for (const u of beasts) {
      const top = u.tall + (u.flying ? .8 : 0) + .15;
      if (u.team === 'wild' && RAR(u.m.sp).worth > 1.5) { const c = RAR(u.m.sp).c, n = Math.round(RAR(u.m.sp).worth); for (let i = 0; i < n; i++) { const q = (t * .6 + i / n) % 1, a0 = i * 2.4 + t; over(u.x + Math.cos(a0) * (u.r + .25), .1 + q * u.tall, u.z + Math.sin(a0) * .3, (a, b) => { x.fillStyle = q < .8 ? c : '#ffffff'; x.fillRect(a - 1, b, 3, 1); x.fillRect(a, b - 1, 1, 3); }); } } // rare ones shimmer
      if (u === near || (u.team === 'wild' && u.m.alpha)) over(u.x, top + .1, u.z, (a, b) => label(x, `${u.m.alpha ? 'Alpha ' : ''}${u.D.n} ${u.m.lv}`, a, b, u.team === 'mine' ? '#d4f4c4' : '#fff6df', 10));
      if (u.alert > 0) over(u.x, top + .5, u.z, (a, b) => { x.fillStyle = INK; x.fillRect(a - 4, b - 13, 8, 15); x.fillStyle = u.state === 'chase' ? '#ff6a5c' : '#8fcbd4'; x.fillRect(a - 2, b - 11, 4, 7); x.fillRect(a - 2, b - 2, 4, 3); });
    }
    for (const s of this.texts) over(s.x, s.y + s.t * .9, s.z, (a, b) => { x.globalAlpha = s.t > .7 ? (1 - s.t) / .3 : 1; label(x, s.s, a, b, s.c, 13 * s.k); x.globalAlpha = 1; });
  },
  frames: {},
  frame(u) { // two extra walking frames made by lifting one side's feet
    const sp = u.m.sp, im = SPR[sp]; if (!u.moving || u.flying || u.wet) return im; const F = this.frames[sp] ||= [0, 1].map(s => { const w = im.width, h = im.height, n = Math.max(1, Math.round(h * .045)), y = Math.round(h * .84), c = canvas(w, h), x = c.getContext('2d'), [l, r] = DEX[sp].feet || [0, w], a = s ? w >> 1 : l, b = (s ? r : w >> 1) - a; x.drawImage(im, 0, 0); x.clearRect(a, y, b, h - y); x.drawImage(im, a, y, b, h - y, a, y - n, b, h - y); return c; }); return [F[0], im, F[1], im][(u.gait * 2 | 0) % 4];
  },
  card(u) {
    const fl = u.flying, wet = u.wet, hop = u.moving && !fl && !wet ? Math.abs(Math.sin(u.gait * 3.14)) * .07 : 0, p = u.pop > 0 ? Math.sin(u.pop / .45 * 3.14) : 0, grow = u.pop > 0 && u.team === 'mine' && u.fresh ? 1 - u.pop / .45 * .8 : 1;
    return { im: this.frame(u), x: u.x, y: wet ? R3.WET - .16 - u.tall * .1 : 0, z: u.z + .12, s: u.size * grow, yaw: Turn.yaw(u.m.sp, u.heading ?? (u.face ? Math.PI : 0)), lift: Math.min(.14, Math.abs(u.spin || 0) * .016) + (fl ? .75 + Math.sin(u.ph * 3) * .14 : 0) + hop + p * .6 + (wet ? Math.sin(u.ph * 2) * .04 : 0), tilt: u.moving && !fl ? Math.sin(u.gait * 3.14) * .04 : fl ? Math.sin(u.ph * 3) * .05 : 0, sy: (1 + (u.moving ? 0 : Math.sin(u.ph * 2.6) * .018)) * (fl ? 1 + Math.sin(u.ph * 11) * .06 : 1), r: u.r * 1.05, none: wet, u };
  },
};

function label(x, s, a, b, c, px) { x.font = `${px}px Jersey, monospace`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = INK; x.strokeText(s, a, b); x.fillStyle = c; x.fillText(s, a, b); }
