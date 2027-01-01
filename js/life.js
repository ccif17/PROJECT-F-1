'use strict';
// Everything that breathes: wild creatures going about their day, your companions, rival teams,
// and the live fights between them. Units are map tiles and seconds.
const MELEE = new Set('nibble bite scratch peck sting pinch headbutt rustle slap clank swordtap petalslap antler brolly sundial sixhug overgrow pistons crownfall rush'.split(' '));
const AROUND = new Set('totality carnival fullbloom whirlpool firedance wingbuffet squawk'.split(' ')); // bursts centred on the user
const isBig = id => MOVES[id][2] >= 80, coolOf = id => MOVES[id][2] ? .9 + MOVES[id][2] / 26 : 11;
const TEAM = 4; // how many companions can be out at once
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

class Unit {
  constructor(m, team, x, z) {
    const D = DEX[m.sp]; Object.assign(this, { m, team, x, z, home: { x, z }, D, mood: D.mood, lurk: D.hab === 'grass', state: 'idle', tgt: null, face: Math.random() < .5, ph: Math.random() * 9, t: Math.random() * 2, cd: {}, mod: { atk: 1, def: 1, spd: 1 }, modT: 0, rest: 0, wind: 0, flash: 0, alert: 0, burn: 0, stun: 0, fight: 0, kx: 0, kz: 0, lunge: 0, pop: 0, vx: 0, vz: 0, go: null, hidden: false });
    this.size = D.sz * (m.alpha ? 1.35 : 1); this.r = clamp(SPR[m.sp].width * this.size / T * .3, .28, 1.1); this.tall = SPR[m.sp].height * this.size / T;
    for (const id of movesOf(m)) this.cd[id] = .4 + Math.random() * 1.2;
  }
  get walk() { return .7 + this.D.st[3] / 130; }
  get run() { return (2.5 + this.D.st[3] / 38) * this.mod.spd * (this.weak && this.team === 'wild' ? .5 : 1); }
  get weak() { return this.m.hp > 0 && this.m.hp <= maxHp(this.m) * .35; }
  get flying() { return this.D.hab === 'air'; }
  get wet() { return !this.flying && inside(Math.floor(this.x), Math.floor(this.z)) && kind[at(Math.floor(this.x), Math.floor(this.z))] === LIQ; }
}

const Life = {
  units: [], shots: [], blasts: [], sparks: [], texts: [], focus: null, duel: null, heat: 0, pops: {}, spots: {}, stealth: 0, feedT: 0,
  hero: { x: 0, z: 0, r: .3, hp: 100, inv: 0, roll: 0, rollCd: 0, calm: 9, dx: 0, dz: 1, isHero: true, flash: 0 },
  maxHero: () => 100 + sigils() * 10,
  mine() { return this.units.filter(u => u.team === 'mine'); },
  unitOf(m) { return this.units.find(u => u.m === m); },
  clear() { this.units = []; this.shots = []; this.blasts = []; this.focus = null; this.pops = {}; this.heat = 0; this.hero.hp = this.maxHero(); this.hero.inv = 1; },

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
    if (!this.step(u, vx, vz, dt) && !(u.dodge > 0)) { u.dodge = .5; u.side = Math.random() < .5 ? 1 : -1; } u.moving = true; u.speed = s; if (Math.abs(vx) > .15) u.face = vx > 0; return d;
  },

  // ---------- population ----------
  spotsOf(id) {
    if (this.spots[id]) return this.spots[id]; const [rx, ry] = regionPos(id), s = { land: [], grass: [], water: [], air: [] };
    for (let y = ry * RH + 1; y < (ry + 1) * RH - 1; y++) for (let x = rx * RW + 1; x < (rx + 1) * RW - 1; x++) { const i = at(x, y), q = [x + .5, y + .5]; if (kind[i] === LIQ && kind[at(x + 1, y)] === LIQ && kind[at(x - 1, y)] === LIQ) s.water.push(q); if (!open[i]) continue; if (kind[i] === GRASS) s.grass.push(q); if (kind[i] !== PATH) { s.land.push(q); s.air.push(q); } }
    return this.spots[id] = s;
  },
  populate(id) { // the land's own creature in numbers set by its rarity, then visitors drawn by rarity
    this.pops[id] = 1; const sp = BIOMES[id].sp, full = sp ? 11 : 7, here = () => this.units.filter(u => u.team === 'wild' && u.land === id).length;
    if (sp) { const [lo, hi] = RAR(sp).home; let n = lo < 1 ? +(Math.random() < lo) : lo + rnd(hi - lo + 1); while (n > 0) { const g = Math.min(n, DEX[sp].rar === 'common' ? 3 : 1); this.settle(id, sp, g); n -= g; } }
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
    const h = this.hero; for (const id of WORLD.flat()) { const [rx, ry] = regionPos(id), dx = Math.max(rx * RW - h.x, 0, h.x - (rx + 1) * RW), dz = Math.max(ry * RH - h.z, 0, h.z - (ry + 1) * RH), d = Math.hypot(dx, dz); if (d < 9 && !this.pops[id]) this.populate(id); if (d > 15 && this.pops[id]) { delete this.pops[id]; this.units = this.units.filter(u => u.team !== 'wild' || u.land !== id || u.fight > 0); } }
  },

  // ---------- companions ----------
  summon(m, quiet) {
    if (!m || m.hp <= 0) { if (m && !quiet) this.feed(`${DEX[m.sp].n} is tuckered out. Rest at a lantern or brew some tea.`); return false; } if (this.unitOf(m)) return false;
    const h = this.hero; let x = h.x, z = h.z; for (let t = 0; t < 14; t++) { const a = Math.random() * 6.3, X = h.x + Math.cos(a) * 1.3, Z = h.z + Math.sin(a) * 1.1; if (!solid[at(Math.floor(X), Math.floor(Z))]) { x = X; z = Z; break; } }
    const u = new Unit(m, 'mine', x, z); u.pop = .45; u.slot = Game.save.party.indexOf(m); this.units.push(u); this.burst(x, z, 'star', 10); if (!quiet) Sound.fx('join'); return true;
  },
  recall(u) { this.units = this.units.filter(q => q !== u); this.burst(u.x, u.z, 'star', 8); Sound.fx('blip'); },
  toggle(i) { const m = Game.save.party[i], u = m && this.unitOf(m); if (u) this.recall(u); else this.summon(m); if (u && !this.mine().length) this.slip(); },
  all() { const out = this.mine(); if (out.length) { out.forEach(u => this.recall(u)); this.slip(); } else { let n = 0; Game.save.party.forEach(m => { if (this.summon(m, true)) n++; }); if (n) Sound.fx('join'); else this.feed('Everyone is tuckered out. Find a lantern.'); } },
  slip() { // Taimal: calling everyone back loses every wild creature, every time
    if (!playing('taimal')) return; const on = this.units.filter(u => u.team === 'wild' && u.state === 'fight'); if (!on.length) return; for (const u of on) this.giveUp(u); this.stealth = 4; this.burst(this.hero.x, this.hero.z, 'orb', 16); this.feed('Shadow Step. Nothing is following you.');
  },

  // ---------- fighting ----------
  foes(u) { return u.team === 'mine' ? this.units.filter(q => q.team === 'rival' || (q.team === 'wild' && !q.bell && (q.state === 'fight' || q === this.focus))) : [...this.units.filter(q => q.team === 'mine'), ...(u.team === 'wild' ? [this.hero] : this.mine().length ? [] : [this.hero])]; },
  provoke(u, by) {
    if (u.team !== 'wild' || u.bell) return; u.hidden = false; u.fight = 6; const mates = u.herd ? this.units.filter(q => q.herd === u.herd && dist(q, u) < 7) : [u];
    for (const q of mates) { q.hidden = false; if (q.mood === 'calm') { q.state = 'flee'; q.from = by; q.t = 2.4 + Math.random(); } else if (q.state !== 'fight') { q.state = 'fight'; q.tgt = by; q.alert = .6; q.rest = .3 + Math.random() * .5; } }
  },
  giveUp(u) { u.state = 'back'; u.tgt = null; u.wind = 0; u.t = 4; },
  pain(u, id, t) { const [, ty, pow] = MOVES[id], a = u.m; return ((2 * a.lv / 5 + 2) * pow * stat(a, 1) * u.mod.atk / (t.isHero ? 9 + a.lv * 1.1 : stat(t.m, 2) * t.mod.def) / 50 + 2) * (ty === u.D.t ? 1.25 : 1) * (.86 + Math.random() * .28) * (this.duel ? .3 : .72); },
  hurt(t, u, id, k = 1) {
    const [, ty, pow, , fx] = MOVES[id]; if (t.isHero) {
      if (t.inv > 0 || t.hp <= 0) return; const d = Math.max(2, Math.round(this.pain(u, id, t) * .9 * k)); t.hp = Math.max(0, t.hp - d); t.inv = .55; t.calm = 0; t.flash = .18; this.say(t.x, t.z, '-' + d, '#ff8078', 1.9); Sound.fx('hit'); Game.shake = 4; if (t.hp <= 0) Game.blackout(); return;
    }
    if (t.m.hp <= 0 || t.bell) return; const e = effect(ty, t.D.t), crit = Math.random() < .07; let d = Math.max(1, Math.round(this.pain(u, id, t) * e * k * (crit ? 1.6 : 1)));
    if (u.team === 'mine' && t === this.focus && t.team === 'wild' && Game.save.bag.bell > 0) d = Math.min(d, Math.max(0, t.m.hp - Math.ceil(maxHp(t.m) * .12))); // they hold back on one you want to catch
    t.m.hp = Math.max(0, t.m.hp - d); t.flash = .14; t.fight = 6; u.fight = 6; const a = Math.atan2(t.z - u.z, t.x - u.x), q = Math.min(5, 2.2 + pow / 40) / (.6 + t.r); t.kx += Math.cos(a) * q; t.kz += Math.sin(a) * q;
    this.say(t.x, t.z, String(d), e > 1 ? '#ffd84e' : e < 1 ? '#c8c0cc' : '#ffffff', t.tall + .2, e > 1 || crit ? 1.35 : 1); Sound.fx(e > 1 ? 'big' : e < 1 ? 'weak' : 'hit'); this.burst(t.x, t.z, TYPEFX[ty], 4, t.tall * .5);
    if (fx) { const [n, v, w] = fx.split(':'); if (n === 'scorch' && t.D.t !== 'Ember' && Math.random() < v) t.burn = 4; if (n === 'daze' && Math.random() < v) t.stun = 1.2; if (n === 'drain') u.m.hp = Math.min(maxHp(u.m), u.m.hp + Math.ceil(d * v)); if (n === 'foe') { t.mod[v] = .72; t.modT = 8; } if (n === 'self') { u.mod[v] = 1.3; u.modT = 8; } }
    if (t.team === 'wild' && t.m.hp > 0) { this.provoke(t, u); if (t.state === 'fight' && Math.random() < .6) t.tgt = u; } if (t.m.hp <= 0) this.fall(t, u);
  },
  fall(t) {
    this.units = this.units.filter(q => q !== t); if (this.focus === t) this.focus = null; this.burst(t.x, t.z, 'steam', 10); Sound.fx('out');
    if (t.team === 'mine') this.feed(`${t.D.n} is tuckered out.`); else { this.learn(t.m, t.team === 'rival' ? 11 : 7 + RAR(t.m.sp).worth * 1.5); if (t.team === 'wild') { const base = Math.round((4 + t.m.lv * 2) * RAR(t.m.sp).worth), { g, item } = lucky(base); Game.save.money += g; this.feed(`${t.D.n} gave up. ${g} buttons${g > base ? ', twice the usual!' : '.'}`); if (item) { Game.save.bag[item]++; this.feed(`Lucky Find: a ${ITEMS[item].n}!`); } } else this.feed(`${t.D.n} is out!`); }
  },
  learn(m, k) { for (const q of Game.save.party) { if (q.hp <= 0) continue; q.xp += Math.round(k * m.lv * clamp((m.lv / q.lv) ** 1.6, .25, 2.2) * (this.unitOf(q) ? .8 : .35)); while (q.xp >= xpNeed(q.lv) && q.lv < 50) { q.xp -= xpNeed(q.lv); const h = maxHp(q); q.lv++; q.hp += maxHp(q) - h; Sound.fx('level'); const i = LEARN.indexOf(q.lv), u = this.unitOf(q); if (u) { this.burst(u.x, u.z, 'star', 12); if (i > 1) u.cd[DEX[q.sp].m[i]] = 1; } this.feed(`${DEX[q.sp].n} is now level ${q.lv}${i > 1 ? ` and learned ${MOVES[DEX[q.sp].m[i]][0]}` : ''}!`); } } },
  useMove(u, id, t, spot) {
    const [name, ty, pow, , fx] = MOVES[id]; u.cd[id] = coolOf(id) * (u.team === 'mine' ? .92 : 1); u.rest = .35 + Math.random() * .4; u.fight = 6; if (isBig(id)) this.say(u.x, u.z, name, '#fff0c8', u.tall + .6, .95);
    if (!pow) { const [k, v, q] = fx.split(':'); if (k === 'heal') { const g = Math.round(maxHp(u.m) * v * .7); u.m.hp = Math.min(maxHp(u.m), u.m.hp + g); this.say(u.x, u.z, '+' + g, '#a8f088', u.tall + .2); Sound.fx('heal'); this.burst(u.x, u.z, 'star', 8); } else { const w = k === 'self' ? u : t; if (w.mod) { w.mod[v] = +q > 0 ? 1.35 : .72; w.modT = 9; } this.say(w.x, w.z, name, '#d8d0ff', (w.tall || 1.5) + .3, .9); this.burst(w.x, w.z, +q > 0 ? 'star' : 'steam', 7); } return; }
    if (isBig(id) || AROUND.has(id)) { const c = AROUND.has(id) || MELEE.has(id) ? u : spot, R = isBig(id) ? 1.9 + u.r * .5 : 1.5 + u.r * .5; this.blasts.push({ x: c.x, z: c.z, R, t: 0, ty }); Sound.fx('big'); this.burst(c.x, c.z, TYPEFX[ty], 18, .3, R); for (const q of this.foes(u)) if (Math.hypot(q.x - c.x, q.z - c.z) < R + q.r * .6) this.hurt(q, u, id, .9); return; }
    if (MELEE.has(id)) { u.lunge = .22; if (dist(u, t) < u.r + t.r + 1.15) this.hurt(t, u, id); return; }
    const d = Math.max(.1, dist(u, t)), sp = 8.5; this.shots.push({ x: u.x, z: u.z, y: u.tall * .5 + (u.flying ? .6 : 0), vx: (t.x - u.x) / d * sp, vz: (t.z - u.z) / d * sp, t: 0, k: TYPEFX[ty], u, id }); u.lunge = .12; Sound.fx('cast');
  },
  engage(u, t, dt) {
    if (u.wind > 0) { u.wind -= dt; u.moving = false; if (u.wind <= 0) this.useMove(u, u.plan, t, u.spot); return; }
    const d = dist(u, t); u.rest -= dt; if (Math.abs(t.x - u.x) > .2) u.face = t.x > u.x;
    if (!u.plan || u.cd[u.plan] > 0) { const ready = movesOf(u.m).filter(id => u.cd[id] <= 0 && (MOVES[id][2] || (MOVES[id][4].startsWith('heal') ? u.m.hp < maxHp(u.m) * .5 : u.modT <= 0))); u.plan = ready.sort((a, b) => (MOVES[b][2] * effect(MOVES[b][1], t.D ? t.D.t : 'Plain') || 50) - (MOVES[a][2] * effect(MOVES[a][1], t.D ? t.D.t : 'Plain') || 50))[0] || null; }
    const id = u.plan, touch = u.r + t.r + .5, reach = !id ? 2.6 : !MOVES[id][2] ? 6 : AROUND.has(id) ? 1.5 + u.r : MELEE.has(id) ? touch : 4.8;
    if (d > reach) { this.toward(u, t.x, t.z, u.run, dt); return; }
    if (!id || u.rest > 0) { const a = Math.atan2(u.z - t.z, u.x - t.x) + (u.slot % 2 ? -1 : 1) * .7, R = Math.max(touch + .7, 2.3); this.toward(u, t.x + Math.cos(a) * R, t.z + Math.sin(a) * R, u.walk * 1.5, dt); return; }
    u.moving = false; u.spot = { x: t.x, z: t.z }; u.wind = isBig(id) ? .75 : AROUND.has(id) ? .45 : .2; if (isBig(id) || AROUND.has(id)) { const c = AROUND.has(id) || MELEE.has(id) ? u : u.spot; u.warn = { x: c.x, z: c.z, R: isBig(id) ? 1.9 + u.r * .5 : 1.5 + u.r * .5, T: u.wind }; }
  },

  // ---------- minds ----------
  wild(u, dt, hush) {
    const h = this.hero, d = dist(u, h);
    if (u.hidden) { // waiting in the grass: a rustle gives it away
      if (d < 4.5 && Math.random() < dt * 1.3) this.burst(u.x, u.z, 'leaf', 2, .5); const near = d < 1.9 || this.mine().some(m => dist(m, u) < 1.1); if (!near || hush) return; u.hidden = false; u.pop = .4; u.alert = .7; this.burst(u.x, u.z, 'leaf', 12, .5); Sound.fx('alert');
      if (u.mood === 'wild' && this.stealth <= 0) { u.state = 'fight'; u.tgt = h; u.rest = .45; const a = Math.atan2(h.z - u.z, h.x - u.x); u.kx = Math.cos(a) * 4; u.kz = Math.sin(a) * 4; } else if (u.mood === 'calm') { u.state = 'flee'; u.from = h; u.t = 1.6; } else { u.state = 'idle'; u.t = 1.5; } return;
    }
    if (u.state === 'fight') {
      const foes = this.foes(u); u.look = (u.look || 0) - dt; if (!u.tgt || u.look <= 0 || (u.tgt.m && (u.tgt.m.hp <= 0 || !this.units.includes(u.tgt)))) { u.look = 1.2; u.tgt = foes.sort((a, b) => dist(u, a) - (a.isHero ? 0 : 1.2) - dist(u, b) + (b.isHero ? 0 : 1.2))[0]; }
      if (!u.tgt || dist(u, u.tgt) > 10 || Math.hypot(u.x - u.home.x, u.z - u.home.z) > 14 || (u.tgt.isHero && this.lit(h.x, h.z) && !this.mine().length)) { this.giveUp(u); return; } u.fight = 3; this.heat = 3; this.engage(u, u.tgt, dt); return;
    }
    if (u.state === 'flee') { u.t -= dt; const f = u.from || h, a = Math.atan2(u.z - f.z, u.x - f.x) + Math.sin(u.ph) * .5; this.toward(u, u.x + Math.cos(a) * 2, u.z + Math.sin(a) * 2, u.run * .85, dt); if (u.t <= 0 && dist(u, f) > 4) { u.state = 'idle'; u.t = 1; u.home = { x: u.x, z: u.z }; } else if (u.t < -3) { u.state = 'idle'; } return; }
    if (u.state === 'back') { u.t -= dt; if (this.toward(u, u.home.x, u.home.z, u.run * .6, dt) < 1 || u.t <= 0) { u.state = 'idle'; u.home = { x: u.x, z: u.z }; } return; }
    if (!hush && u.fight <= 0 && u.m.hp < maxHp(u.m)) u.m.hp = Math.min(maxHp(u.m), u.m.hp + maxHp(u.m) * .05 * dt);
    if (!hush && !this.duel && u.mood === 'wild' && d < 5 && this.stealth <= 0 && !this.lit(h.x, h.z)) { this.provoke(u, h); u.alert = .7; Sound.fx('alert'); return; }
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
    if (!hush) {
      const F = this.focus; if (F && (!this.units.includes(F) || F.bell)) this.focus = null; const foes = this.foes(u).filter(q => q.team === 'rival' || q === this.focus || dist(q, h) < 9); let t = this.focus && foes.includes(this.focus) ? this.focus : foes.sort((a, b) => dist(a, u) + dist(a, h) * .5 - dist(b, u) - dist(b, h) * .5)[0];
      if (t && t === this.focus && t.team === 'wild' && t.weak && Game.save.bag.bell > 0) { const o = foes.filter(q => q !== t && q.state === 'fight')[0]; if (o) t = o; else { const a = u.ph * .6 + u.slot * 1.6; this.toward(u, t.x + Math.cos(a) * 1.9, t.z + Math.sin(a) * 1.5, u.run * .7, dt); return; } }
      if (t) { u.fight = 2; if (t.state === 'fight' || t.team === 'rival') this.heat = 3; this.engage(u, t, dt); return; } u.plan = null; u.wind = 0;
    }
    if (u.fight <= 0 && u.m.hp < maxHp(u.m)) u.m.hp = Math.min(maxHp(u.m), u.m.hp + maxHp(u.m) * .012 * dt);
    u.t -= dt; const a = u.slot * 1.57 + .8, far = d > 3.2; if (h.moving && d > 1.5) { const q = { x: h.x + Math.cos(a) * 1.5 - h.dx * .7, z: h.z + Math.sin(a) * 1.15 - h.dz * .5 }; u.go = null; this.toward(u, q.x, q.z, clamp(dist(u, q) * 3.2, 1.4, Math.max(u.run, h.speed * 1.25)), dt); return; }
    if (far) { this.toward(u, h.x + Math.cos(a) * 1.3, h.z + Math.sin(a), u.run, dt); return; } // otherwise, they are free to potter about
    if (u.go) { if (this.toward(u, u.go.x, u.go.z, u.walk * 1.1, dt) < .15 || u.t < -4) { u.go = null; u.t = .8 + Math.random() * 3.5; } return; } u.moving = false; if (u.t > 0) return; const b = Math.random() * 6.3, R = 1 + Math.random() * 1.9, q = { x: h.x + Math.cos(b) * R, z: h.z + Math.sin(b) * R }; u.t = 0; if (this.can(u, q.x, q.z)) u.go = q; else u.t = .2;
  },

  // ---------- catching ----------
  target() { const h = this.hero, near = this.units.filter(u => u.team === 'wild' && !u.hidden && !u.bell && u.weak && dist(u, h) < 7.5); return this.focus && near.includes(this.focus) ? this.focus : near.sort((a, b) => dist(a, h) - dist(b, h))[0]; },
  throwBell() {
    const S = Game.save, h = this.hero; if (S.bag.bell <= 0) { Sound.fx('no'); this.feed('You are out of Friend Bells. Mabel sells them in Crossing Green.'); return; } const t = this.target();
    if (!t) { Sound.fx('no'); this.feed(this.duel ? 'You cannot invite somebody else\'s creature.' : this.focus ? `${this.focus.D.n} is still too lively. Wear it down first.` : 'Nothing nearby is worn out enough to listen.'); return; }
    S.bag.bell--; t.bell = { t: -Math.max(.25, dist(t, h) / 11), T: Math.max(.25, dist(t, h) / 11), x: h.x, z: h.z, n: 0 }; t.state = 'idle'; t.wind = 0; t.tgt = null; Sound.fx('cast');
  },
  ringing(u, dt) {
    const b = u.bell, was = b.t; b.t += dt; u.moving = false; if (b.t < 0) return; if (was < 0) { this.burst(u.x, u.z, 'star', 10); const f = u.m.hp / maxHp(u.m); b.ok = Math.random() < clamp(.58 + (.35 - f) * 1.15 - RAR(u.m.sp).shy - (u.m.alpha ? .08 : 0), .2, .95); b.rings = b.ok ? 3 : 1 + rnd(3); }
    if (b.t > .35 + b.n * .55 && b.n < b.rings) { b.n++; Sound.fx('bell'); } if (b.t < .35 + b.rings * .55 + .25) return; u.bell = null;
    if (b.ok) { const S = Game.save, first = !S.caught[u.m.sp]; this.units = this.units.filter(q => q !== u); if (this.focus === u) this.focus = null; S.caught[u.m.sp] = S.seen[u.m.sp] = 1; u.m.hp = Math.max(1, Math.round(maxHp(u.m) * .4)); this.learn(u.m, 7); Sound.fx('join'); this.burst(u.x, u.z, 'heart', 8); const room = S.party.length < TEAM; (room ? S.party : S.box).push(u.m); this.feed(`${u.D.n} joined you!${first ? ' New in the Field Guide.' : ''}${room ? ` Press ${S.party.length} to let it out.` : ' It is in your pack.'}`, 6); Game.store(); }
    else { u.m.hp = Math.min(maxHp(u.m), u.m.hp + Math.round(maxHp(u.m) * .1)); u.pop = .3; this.burst(u.x, u.z, 'steam', 8); this.feed(pickOf(['It slipped out!', 'So close!', 'It liked the bell. Not enough.'])); this.provoke(u, this.hero); }
  },

  // ---------- rivals ----------
  /** A live team fight. Resolves to 'win', 'lose' or 'left'. */
  startDuel({ npc, mons, size = 2 }) { return new Promise(done => { this.duel = { npc, queue: [...mons], size, done, t: 0, sent: 0 }; this.focus = null; for (const u of this.units) if (u.team === 'wild' && u.state === 'fight') this.giveUp(u); Game.save.party.forEach(m => m.hp > 0 && this.summon(m, true)); this.feed(`${npc.name} wants a bout! Stay close.`); }); },
  runDuel(dt) {
    const D = this.duel; if (!D) return; D.t += dt; this.heat = 3; const out = this.units.filter(u => u.team === 'rival');
    if (D.queue.length && out.length < D.size && (D.next = (D.next ?? .5) - dt) <= 0) { D.next = .6; const m = D.queue.shift(), n = D.npc, a = D.sent++ * 2.1 + .8; let x = n.X + Math.cos(a) * 1.2, z = n.Z + Math.sin(a) * 1.1; if (solid[at(Math.floor(x), Math.floor(z))]) { x = n.X; z = n.Z + .3; } const u = new Unit(m, 'rival', x, z); u.slot = D.sent; u.pop = .45; Game.save.seen[m.sp] = 1; this.units.push(u); this.burst(x, z, 'star', 12); Sound.fx('enter'); return; }
    if (!D.queue.length && !out.length && D.t > 1) return this.endDuel('win'); if (!Game.save.party.some(m => m.hp > 0)) return this.endDuel('lose'); if (Math.hypot(this.hero.x - D.npc.X, this.hero.z - D.npc.Z) > 13) this.endDuel('left');
  },
  endDuel(r) { const D = this.duel; this.duel = null; for (const u of this.units.filter(u => u.team === 'rival')) this.burst(u.x, u.z, 'star', 8); this.units = this.units.filter(u => u.team !== 'rival'); this.shots = []; D.done(r); },
  rival(u, dt) { const f = this.foes(u); u.look = (u.look || 0) - dt; if (!u.tgt || u.look <= 0 || (u.tgt.m && !this.units.includes(u.tgt))) { u.look = 1.5; u.tgt = f.sort((a, b) => dist(u, a) - dist(u, b))[0]; } if (u.tgt) this.engage(u, u.tgt, dt); else u.moving = false; },

  // ---------- clockwork ----------
  update(dt, hush) {
    const h = this.hero; this.stealth = Math.max(0, this.stealth - dt); this.heat = Math.max(0, this.heat - dt); if (!hush) this.runDuel(dt); if ((this.tick = (this.tick || 0) - dt) <= 0) { this.tick = .5; this.tend(); }
    for (const u of [...this.units]) {
      if (u.team === 'wild' && dist(u, h) > 19) continue; if (!this.units.includes(u)) continue; u.ph += dt; for (const k of ['alert', 'pop', 'flash', 'lunge', 'fight']) u[k] = Math.max(0, u[k] - dt); if (hush && (u.state === 'fight' || u.team === 'rival')) { u.moving = false; continue; }
      for (const id in u.cd) u.cd[id] -= dt; if (u.modT > 0 && (u.modT -= dt) <= 0) u.mod = { atk: 1, def: 1, spd: 1 };
      if (u.burn > 0) { const b = u.burn; u.burn -= dt; if (Math.floor(b) !== Math.floor(u.burn) && u.m.hp > 1) { const d = Math.min(u.m.hp - 1, Math.ceil(maxHp(u.m) / 24)); u.m.hp -= d; this.burst(u.x, u.z, 'flame', 3, .4); } }
      if (Math.abs(u.kx) + Math.abs(u.kz) > .2) { this.step(u, u.kx, u.kz, dt); u.kx *= 1 - 9 * dt; u.kz *= 1 - 9 * dt; }
      if (u.bell) { this.ringing(u, dt); continue; } if (u.stun > 0) { u.stun -= dt; u.moving = false; continue; } u.moving = false;
      if (u.team === 'wild') this.wild(u, dt, hush); else if (u.team === 'mine') this.friend(u, dt, hush); else this.rival(u, dt);
      if (u.moving) u.gait = (u.gait || 0) + dt * (2.5 + (u.speed || 1) * 1.6);
    }
    const vis = this.units.filter(u => !u.hidden && !u.bell && dist(u, h) < 14); // nobody stands inside anybody
    for (let i = 0; i < vis.length; i++) { const a = vis[i]; for (let j = i + 1; j < vis.length; j++) { const b = vis[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, m = (a.r + b.r) * (a.fight > 0 || b.fight > 0 ? 1.15 : .9) - d; if (m > 0) { const k = Math.min(4, m * 8); this.step(a, -dx / d * k, -dz / d * k, dt); this.step(b, dx / d * k, dz / d * k, dt); } } const dx = a.x - h.x, dz = a.z - h.z, d = Math.hypot(dx, dz) || .01, m = a.r * .7 + .35 - d; if (m > 0) this.step(a, dx / d * 3, dz / d * 3, dt); }
    for (const s of this.shots) { if (hush) break; s.t += dt; s.x += s.vx * dt; s.z += s.vz * dt; const hit = this.foes(s.u).find(q => Math.hypot(q.x - s.x, q.z - s.z) < q.r + .25 && !(q.isHero && q.inv > 0)); if (hit) { this.hurt(hit, s.u, s.id); s.t = 9; } else if (!this.can({ D: { hab: 'air' } }, s.x, s.z)) s.t = 9; } this.shots = this.shots.filter(s => s.t < .95);
    for (const l of [this.blasts, this.sparks, this.texts]) for (const q of l) q.t += dt; this.blasts = this.blasts.filter(q => q.t < .35); this.sparks = this.sparks.filter(q => q.t < q.d); this.texts = this.texts.filter(q => q.t < 1);
    if (!hush) { h.inv = Math.max(0, h.inv - dt); h.calm += dt; if (h.calm > 5 && h.hp > 0) h.hp = Math.min(this.maxHero(), h.hp + dt * 9); for (const m of Game.save.party) if (m.hp > 0 && !this.unitOf(m)) m.hp = Math.min(maxHp(m), m.hp + maxHp(m) * .012 * dt); } h.flash = Math.max(0, h.flash - dt);
    for (const u of vis) if (u.team === 'wild' && dist(u, h) < 8) Game.save.seen[u.m.sp] = 1;
  },
  burst(x, z, k, n = 8, y = .6, R = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = (.6 + Math.random()) * R; this.sparks.push({ x, z, y, X: x + Math.cos(a) * v, Z: z + Math.sin(a) * v * .8, k, t: 0, d: .35 + Math.random() * .3, up: .3 + Math.random() * .7 }); } },
  say(x, z, s, c, y = 1.5, k = 1) { this.texts.push({ x: x + (Math.random() - .5) * .5, z, y, s, c, k, t: 0 }); },
  feed(s, secs = 4) { const f = $('#feed'); if (!f) return; const e = el('p'); e.textContent = s; f.append(e); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => e.remove(), secs * 1000); },

  // ---------- pictures ----------
  overlay(x, over, beasts, t) {
    for (const s of this.shots) over(s.x, s.y, s.z, (a, b) => mote(x, s.k, a, b, t + s.x, 2));
    for (const s of this.sparks) { const q = s.t / s.d; over(s.x + (s.X - s.x) * q, s.y + Math.sin(q * 3.14) * s.up, s.z + (s.Z - s.z) * q, (a, b) => mote(x, s.k, a, b, t + s.X, q < .6 ? 2 : 1)); }
    for (const u of beasts) {
      const top = u.tall + (u.flying ? .8 : 0) + .15;
      if (u.bell) { const b = u.bell, k = b.t < 0 ? 1 + b.t / b.T : 1, X = b.x + (u.x - b.x) * k, Z = b.z + (u.z - b.z) * k; over(X, b.t < 0 ? 1 + Math.sin(k * 3.14) * 1.6 : .25, Z, (a, c) => bellIcon(x, a + (b.t > 0 ? Math.round(Math.sin(b.t * 24) * 2 * Math.max(0, 1 - ((b.t - .35) % .55) * 2)) : 0), c)); continue; }
      const m = u.m, mx = maxHp(m), show = u.fight > 0 || u === this.focus || (u.team !== 'mine' && m.hp < mx);
      if (show) over(u.x, top, u.z, (a, b) => { const w = clamp(Math.round(u.r * 46), 20, 40), f = m.hp / mx; x.fillStyle = INK; x.fillRect(a - w / 2 - 1, b - 5, w + 2, 5); x.fillStyle = '#5c4a5c'; x.fillRect(a - w / 2, b - 4, w, 3); x.fillStyle = u.team === 'mine' ? '#7cc860' : f <= .35 && u.team === 'wild' ? '#ffd84e' : '#e8505a'; x.fillRect(a - w / 2, b - 4, Math.ceil(w * f), 3); if (u === this.focus || u.m.alpha || u.m.tough) label(x, `${u.m.alpha ? 'Alpha ' : ''}${u.D.n} ${m.lv}`, a, b - 8, u.team === 'mine' ? '#d4f4c4' : u.team === 'rival' ? '#ffd0b8' : '#fff6df', 9); });
      if (u.team === 'wild' && u.weak && Game.save.bag.bell > 0 && !this.duel) over(u.x, top + .75 + Math.sin(t * 5) * .06, u.z, (a, b) => bellIcon(x, a, b));
      if (u.team === 'wild' && RAR(u.m.sp).worth > 1.5 && !u.bell) { const c = RAR(u.m.sp).c, n = Math.round(RAR(u.m.sp).worth); for (let i = 0; i < n; i++) { const q = (t * .6 + i / n) % 1, a0 = i * 2.4 + t; over(u.x + Math.cos(a0) * (u.r + .25), .1 + q * u.tall, u.z + Math.sin(a0) * .3, (a, b) => { x.fillStyle = q < .8 ? c : '#ffffff'; x.fillRect(a - 1, b, 3, 1); x.fillRect(a, b - 1, 1, 3); }); } } // rare ones shimmer
      if (u.alert > 0) over(u.x, top + .5, u.z, (a, b) => { x.fillStyle = INK; x.fillRect(a - 4, b - 13, 8, 15); x.fillStyle = u.mood === 'calm' && u.state === 'flee' ? '#8fcbd4' : '#ff6a5c'; x.fillRect(a - 2, b - 11, 4, 7); x.fillRect(a - 2, b - 2, 4, 3); }); if (u.stun > 0) for (let i = 0; i < 3; i++) over(u.x + Math.cos(t * 5 + i * 2.1) * .4, top, u.z + Math.sin(t * 5 + i * 2.1) * .2, (a, b) => mote(x, 'star', a, b, t));
    }
    for (const s of this.texts) over(s.x, s.y + s.t * .9, s.z, (a, b) => { x.globalAlpha = s.t > .7 ? (1 - s.t) / .3 : 1; label(x, s.s, a, b, s.c, 13 * s.k); x.globalAlpha = 1; });
  },
  frames: {},
  frame(u) { // two extra walking frames made by lifting one side's feet
    const sp = u.m.sp, im = SPR[sp]; if (!u.moving || u.flying || u.wet) return im; const F = this.frames[sp] ||= [0, 1].map(s => { const w = im.width, h = im.height, n = Math.max(1, Math.round(h * .045)), y = Math.round(h * .84), c = canvas(w, h), x = c.getContext('2d'), a = s ? w >> 1 : 0; x.drawImage(im, 0, 0); x.clearRect(a, y, w >> 1, h - y); x.drawImage(im, a, y, w >> 1, h - y, a, y - n, w >> 1, h - y); return c; }); return [F[0], im, F[1], im][(u.gait * 2 | 0) % 4];
  },
  card(u) {
    const fl = u.flying, wet = u.wet, hop = u.moving && !fl && !wet ? Math.abs(Math.sin(u.gait * 3.14)) * .07 : 0, p = u.pop > 0 ? Math.sin(u.pop / .45 * 3.14) : 0, grow = u.pop > 0 && u.team !== 'wild' ? 1 - u.pop / .45 * .8 : 1, b = u.bell && u.bell.t > 0 ? Math.max(.02, 1 - u.bell.t * 4) : 1, calm = Math.sin(u.ph * 2.6) * .018, dir = u.face ? 1 : -1, reel = u.wind > 0 ? -.16 * dir : 0, lu = u.lunge > 0 ? Math.sin(u.lunge / .22 * 3.14) * .5 : 0;
    return { im: this.frame(u), x: u.x + lu * dir, y: wet ? R3.WET - .16 - u.tall * .1 : 0, z: u.z + .12, s: u.size * grow * b, flip: u.face, lift: (fl ? .75 + Math.sin(u.ph * 3) * .14 : 0) + hop + p * .6 + (wet ? Math.sin(u.ph * 2) * .04 : 0), tilt: reel + (u.moving && !fl ? Math.sin(u.gait * 3.14) * .04 : fl ? Math.sin(u.ph * 3) * .05 : 0) + (u.stun > 0 ? Math.sin(u.ph * 14) * .12 : 0), sy: (1 + (u.moving ? 0 : calm)) * (fl ? 1 + Math.sin(u.ph * 11) * .06 : 1), glow: u.flash > 0 ? .8 : 0, r: u.r * 1.05, none: wet, u };
  },
};

function label(x, s, a, b, c, px) { x.font = `${px}px Jersey, monospace`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = INK; x.strokeText(s, a, b); x.fillStyle = c; x.fillText(s, a, b); }
function bellIcon(x, a, b) { const r = (c, X, Y, w, h) => { x.fillStyle = c; x.fillRect(a + X, b + Y, w, h); }; r(INK, -6, -8, 12, 14); r('#e0b04e', -4, -5, 8, 8); r('#fbe8a0', -4, -5, 2, 7); r('#e0b04e', -5, 2, 10, 2); r(INK, -1, 4, 2, 2); r('#e0505e', -2, -9, 4, 3); }
