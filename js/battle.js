'use strict';
// Turn-based bouts. The script is one async function; the canvas just draws whatever state it is in.
const Bout = {
  on: false, side: {}, parts: [], shake: 0, tweens: [],
  tween(ms, fn) { return new Promise(r => this.tweens.push({ t: 0, ms: ms / SPEED, fn, r })); },
  tick(dt) { this.tweens = this.tweens.filter(w => { w.t += dt * 1000; const p = Math.min(1, w.t / w.ms); w.fn(p); if (p === 1) w.r(); return p < 1; }); this.shake = Math.max(0, this.shake - dt * 24); },
};
const stageMul = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);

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
function platform(x, B, cx, cy, rx, ry) { const e = (r, s, dy, c) => { x.fillStyle = c; for (let j = -s; j <= s; j += 2) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / s) ** 2)) / 2) * 2; x.fillRect(cx - w, cy + j + dy, w * 2, 2); } }; e(rx + 2, ry + 2, 4, INK); e(rx, ry, 4, B.p[1]); e(rx, ry, 0, B.p[0]); e(rx - 14, ry - 6, 0, B.p[1]); e(rx - 18, ry - 8, 0, B.p[0]); }

// Bout stage: a low camera in a small 3D clearing of the biome, drifting slightly.
const SELECT = { g: ['#7c8098', '#686c86', '#9094aa'], p: ['#a8a0a0', '#888084'], t: ['#30344c', '#565c78', '#8088a0', ['#c8c8d8']], sky: ['#1c1c3c', '#806078'], walls: ['blackpine', 'blackoak'], props: ['moonrock', 'blackoak', 'column'] };
const landOf = id => BIOMES[id] || SELECT;
const stages = {};
function stage(id) {
  if (stages[id]) return stages[id]; const B = landOf(id), r = mulberry(id.length * 91 + id.charCodeAt(1)), w = 40 * T, h = 24 * T, c = canvas(w, h), x = c.getContext('2d'), im = x.createImageData(w, h), items = [];
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) im.data.set([...turf(id, X + 900, y + 400), 255], (y * w + X) * 4); x.putImageData(im, 0, 0);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = '#8fa4c8'; const add = (n, X, d, s = 1, big) => { items.push({ n, x: X, d, s }); const q = (big ? 48 : 20) * s; x.beginPath(); x.ellipse((X + 20) * T + q * .3, h - d * T + 2, q * 1.15, q * .6, 0, 0, 7); x.fill(); };
  if (id === 'select') { add('bonfire', 0, 6.4, 1.15); for (const [n, X, d, s] of [['column', -3.3, 8.2, 1], ['column', 3.5, 8.6, 1.15], ['moonrock', -2.2, 9.5, 1], ['moonrock', 4.6, 7.2, .8], ['stone0', -4.7, 7.4, 1.3]]) add(n, X, d, s); }
  else if (B.mark) add('m_' + B.mark, -2.4, 15, 1.15, 1); else { add('lab', -3, 14.5, 1, 1); add('shop', 3.4, 15, 1, 1); }
  for (const [d, step] of [[13.2, 1.5], [17.5, 1.3], [20.5, 1.2]]) for (let X = -14; X < 15; X += step * (.8 + r() * .5)) { if (id !== 'select' && d < 17 && X > -5.3 && X < (B.mark ? .5 : 6)) continue; const w = B.walls[r() < .68 ? 0 : 1]; add(w, X, d + r() * .8, 1.05 + r() * .3); }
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

Bout.layout = (W, H) => { const ui = Math.min(H * .34, $('#dlg').offsetHeight / (Game.unit || 1) || 70), f = H - ui; return { foe: [Math.round(W * .74), Math.round(f * .66)], me: [Math.round(W * .25), Math.round(f + 8)], hz: Math.round(f * .36), f }; };
Bout.draw = (x, W, H, t, dt) => {
  const L = Bout.layout(W, H), B = BIOMES[Bout.where], sx = Bout.shake ? Math.round(Math.sin(t * 70) * Bout.shake) : 0; x.save(); x.translate(sx, 0);
  const at3 = drawArena(x, W, H, Bout.where, L.hz, t, [L.foe, [L.me[0], L.me[1] - 4]]); if (at3) { L.foe = at3[0]; L.me = [at3[1][0], at3[1][1] + 4]; } else { platform(x, B, ...L.foe, 66, 16); platform(x, B, L.me[0], L.me[1] - 4, 84, 18); }
  for (const k of ['foe', 'me']) {
    const s = Bout.side[k]; if (!s || !s.m || s.vis <= 0) continue; const D = DEX[s.m.sp], [cx, cy] = L[k], f = k === 'foe', X = cx + s.dx, bob = D.fly || D.swim ? -12 + Math.sin(t * 2.4 + (f ? 0 : 2)) * 4 : Math.sin(t * 2.6 + (f ? 1 : 0)) > .5 ? 2 : 0, Y = cy + s.dy + (D.fly || D.swim ? bob : 0) + 2;
    if (s.blink && (t * 20 | 0) % 2) continue;
    if (!D.bust && s.vis === 1) shadow(x, X, cy, SPR[s.m.sp].width * .7);
    x.save(); if (s.vis < 1) { x.translate(X, Y - 40); x.scale(s.vis, s.vis); x.translate(-X, -(Y - 40)); } if (s.sink) { x.beginPath(); x.rect(0, 0, W, cy + 4); x.clip(); }
    const squash = !(D.fly || D.swim) && bob ? 2 : 0, im = SPR[s.m.sp]; x.translate(Math.round(X), Math.round(Y + s.sink)); if (!f) x.scale(-1, 1); x.drawImage(im, -im.width, -im.height * 2 + squash, im.width * 2, im.height * 2 - squash); x.restore();
    if (D.bust && s.vis === 1 && !s.sink) { const g = tuft(HOME[s.m.sp]), n = s.m.sp === 'verdrake' ? 4 : 3; for (let i = 0; i < n; i++) x.drawImage(g, Math.round(X + (i - n / 2) * 44), cy - 46 + (i % 2) * 5, 48, 64); }
  }
  for (const p of Bout.parts) { p.t += dt; if (p.t < 0) continue; const q = Math.min(1, p.t / p.d); mote(x, p.k, p.x + (p.X - p.x) * q, p.y + (p.Y - p.y) * q - Math.sin(q * Math.PI) * p.arc, t + p.x, 2); } Bout.parts = Bout.parts.filter(p => p.t < p.d);
  if (Bout.bell) { const b = Bout.bell, r = (c, a, d, w, h) => { x.fillStyle = c; x.fillRect(Math.round(b.x + Math.sin(b.a || 0) * 4) + a, Math.round(b.y) + d, w, h); }; r(INK, -9, -12, 18, 22); r('#e0b04e', -7, -8, 14, 14); r('#fbe8a0', -7, -8, 4, 12); r('#e0b04e', -9, 4, 18, 4); r(INK, -2, 8, 4, 4); r('#bd4453', -3, -14, 6, 4); }
  x.restore(); drawMotes(x, W, H, B.fx, t, dt);
  if (Bout.wipe > 0) { x.fillStyle = INK; for (let i = 0; i < 8; i++) { const w = Math.ceil(W * Bout.wipe); x.fillRect(i % 2 ? W - w : 0, Math.floor(i * H / 8), w, Math.ceil(H / 8)); } }
};
Bout.burst = (k, kind, n = 12) => { const L = Bout.layout(Game.W, Game.H), [x, y] = L[k]; for (let i = 0; i < n; i++) { const a = i / n * 6.3; Bout.parts.push({ k: kind, x, y: y - 46, X: x + Math.cos(a) * 60, Y: y - 46 + Math.sin(a) * 46, t: 0, d: .45 / SPEED, arc: 0 }); } };

function hud() {
  for (const k of ['foe', 'me']) {
    const e = $('#' + k + 'box'), s = Bout.side[k]; if (!s || !s.m || !s.shown) { e.hidden = true; continue; } const m = s.m; e.hidden = false;
    e.innerHTML = `<span class="row"><strong>${DEX[m.sp].n}</strong><span>Lv ${m.lv}</span></span>${bar(m)}<span class="row small"><span>${k === 'me' ? m.hp + ' / ' + maxHp(m) : Game.save.caught[m.sp] && Bout.wild ? 'Befriended' : ''}</span><span>${ST[m.st] || ''}</span>${chip(DEX[m.sp].t)}</span>${k === 'me' ? `<span class="xp"><i style="width:${m.xp / xpNeed(m.lv) * 100}%"></i></span>` : ''}`;
  }
}
async function setHp(s, v) { const from = s.m.hp, to = clamp(Math.round(v), 0, maxHp(s.m)); await Bout.tween(320, p => { s.m.hp = Math.round(from + (to - from) * p); hud(); }); s.m.hp = to; }

async function bout({ foes, name, wild, where, song, intro, outro, prize }) {
  const S = Game.save, say = (t, o = {}) => UI.say(t, { keep: true, auto: 520, ...o }), party = S.party, mk = m => ({ m, dx: 0, dy: 0, vis: 1, sink: 0, mod: { atk: 0, def: 0, spd: 0 }, shown: false });
  const label = s => s === Bout.side.me ? DEX[s.m.sp].n : (wild ? 'The wild ' : name + '\'s ') + DEX[s.m.sp].n;
  Sound.fx('enter'); document.querySelectorAll('.toast').forEach(e => e.remove()); await Bout.tween(450, p => { Bout.wipe = p; });
  Object.assign(Bout, { on: true, where, wild, parts: [], bell: null }); document.body.classList.add('bouting'); Sound.play(song || 'battle');
  const queue = [...foes], me = Bout.side.me = mk(null), foe = Bout.side.foe = mk(queue.shift()); foe.dx = 260; S.seen[foe.m.sp] = 1;
  $('#dlg').hidden = false; $('#dlg p').textContent = ''; $('#dlg b').hidden = true;
  Bout.tween(450, p => { Bout.wipe = 1 - p; });
  const arrive = async s => { const d = s === foe ? 260 : -260; s.vis = 1; s.sink = 0; await Bout.tween(480, p => { s.dx = d * (1 - p) ** 2; }); s.shown = true; hud(); };
  if (intro) await UI.say(intro, { name, keep: true });
  const used = new Set();
  const send = async m => { Object.assign(me, mk(m)); used.add(m); await Promise.all([arrive(me), say(pickOf([`${DEX[m.sp].n}, you're up!`, `Go on, ${DEX[m.sp].n}!`]))]); };
  await Promise.all([arrive(foe), say(wild ? `A wild ${DEX[foe.m.sp].n} wandered up!` : `${name} sent out ${DEX[foe.m.sp].n}!`, { auto: 700 })]);
  await send(party.find(m => m.hp > 0));

  const hit = async (a, d, id) => {
    const [n, t, pow, acc, fx] = MOVES[id], f = a === foe ? 'foe' : 'me', g = a === foe ? 'me' : 'foe', dir = a === foe ? -1 : 1;
    if (a.m.st === 'daze') { if (Math.random() < .3) { await say(`${label(a)} is too dazed to move.`); return; } if (Math.random() < .35) { a.m.st = ''; hud(); await say(`${label(a)} shook off the daze.`); } }
    await say(`${label(a)} used ${n}!`, { auto: 260 });
    await Bout.tween(130, p => { a.dx = dir * 26 * p; a.dy = -Math.sin(p * Math.PI) * 10; }); Bout.tween(200, p => { a.dx = dir * 26 * (1 - p); });
    if (Math.random() * 100 >= acc) { await say('It missed.'); return; }
    let dealt = 0;
    if (pow) {
      const L = Bout.layout(Game.W, Game.H), [x0, y0] = L[f], [x1, y1] = L[g]; Sound.fx('cast');
      for (let i = 0; i < 14; i++) Bout.parts.push({ k: TYPEFX[t], x: x0 + rnd(40) - 20, y: y0 - 40 - rnd(40), X: x1 + rnd(60) - 30, Y: y1 - 20 - rnd(60), t: -i * .022 / SPEED, d: .38 / SPEED, arc: 30 });
      await wait(420);
      const e = effect(t, DEX[d.m.sp].t), crit = Math.random() < .06;
      dealt = ((2 * a.m.lv / 5 + 2) * pow * stat(a.m, 1) * stageMul(a.mod.atk) / (stat(d.m, 2) * stageMul(d.mod.def)) / 50 + 2) * (t === DEX[a.m.sp].t ? 1.25 : 1) * e * (crit ? 1.5 : 1) * (.86 + Math.random() * .14);
      dealt = Math.min(d.m.hp, Math.max(1, Math.round(dealt))); Sound.fx(e > 1 ? 'big' : e < 1 ? 'weak' : 'hit'); Bout.shake = e > 1 ? 7 : 3; d.blink = true; Bout.burst(g, TYPEFX[t], e > 1 ? 14 : 7);
      await setHp(d, d.m.hp - dealt); await wait(120); d.blink = false;
      if (crit) await say('Right on the nose!'); if (e > 1) await say('That was strong against it!'); if (e < 1) await say('It barely noticed.');
    }
    if (fx) {
      const [k, v, q] = fx.split(':');
      if (k === 'foe' || k === 'self') { const s = k === 'foe' ? d : a; if (s.m.hp > 0) { const old = s.mod[v]; s.mod[v] = clamp(old + +q, -4, 4); Sound.fx(+q > 0 ? 'level' : 'weak'); Bout.burst(s === foe ? 'foe' : 'me', +q > 0 ? 'star' : 'steam', 8); await say(old === s.mod[v] ? 'Nothing more could change.' : `${label(s)}'s ${{ atk: 'Might', def: 'Guard', spd: 'Speed' }[v]} ${+q > 0 ? 'rose' : 'fell'}${Math.abs(q) > 1 ? ' sharply' : ''}.`); } }
      if (k === 'heal') { if (a.m.hp === maxHp(a.m)) await say('It was already in fine shape.'); else { Sound.fx('heal'); Bout.burst(f, 'star', 10); await setHp(a, a.m.hp + maxHp(a.m) * v); await say(`${label(a)} feels better.`); } }
      if (k === 'drain' && dealt && a.m.hp < maxHp(a.m)) { Sound.fx('heal'); await setHp(a, a.m.hp + Math.max(1, dealt * v)); }
      if ((k === 'scorch' || k === 'daze') && d.m.hp > 0 && !d.m.st && Math.random() < v && !(k === 'scorch' && DEX[d.m.sp].t === 'Ember')) { d.m.st = k; hud(); await say(`${label(d)} was ${ST[k].toLowerCase()}!`); }
    }
  };
  const faint = async s => { s.shown = false; Sound.fx('out'); await Bout.tween(480, p => { s.sink = 130 * p; }); s.vis = 0; hud(); await say(`${label(s)} is tuckered out.`); };
  const reward = async () => {
    for (const m of party) {
      if (m.hp <= 0) continue; const base = (wild ? 8.5 : 11) * foe.m.lv * clamp((foe.m.lv / m.lv) ** 1.6, .25, 2.2), g = Math.round(base * (used.has(m) ? 1 : .55)); m.xp += g; if (m === me.m) await say(`${DEX[m.sp].n} gained ${g} experience.`);
      while (m.xp >= xpNeed(m.lv) && m.lv < 50) { m.xp -= xpNeed(m.lv); const h = maxHp(m); m.lv++; m.hp += maxHp(m) - h; hud(); Sound.fx('level'); await say(`${DEX[m.sp].n} grew to level ${m.lv}!`, { auto: 700 }); const i = LEARN.indexOf(m.lv); if (i > 1) await UI.say(`${DEX[m.sp].n} learned ${MOVES[DEX[m.sp].m[i]][0]}!`, { keep: true }); } hud();
    }
  };
  const swapTo = async force => {
    for (;;) { const i = await pickMon(force ? 'Who goes next?' : 'Switch to', m => m.hp > 0 && m !== me.m, !force); if (i < 0) return false; if (!force) { me.shown = false; hud(); await say(`${DEX[me.m.sp].n}, take a break.`); await Bout.tween(260, p => { me.dx = -260 * p; }); } await send(party[i]); return true; }
  };
  const foeMove = () => {
    const ms = movesOf(foe.m), sc = ms.map(id => { const [, t, p, a, fx] = MOVES[id]; if (!p) return fx.startsWith('heal') ? (foe.m.hp < maxHp(foe.m) * .45 ? 75 : 0) : Object.values(foe.mod).concat(Object.values(me.mod)).some(Boolean) ? 6 : 26; return p * a / 100 * effect(t, DEX[me.m.sp].t) * (t === DEX[foe.m.sp].t ? 1.25 : 1) * .8; }).map(v => v ** (wild ? 1 : 1.8));
    let r = Math.random() * sc.reduce((a, b) => a + b, 0); return ms.find((_, i) => (r -= sc[i]) < 0) || ms[0];
  };
  const ring = async () => {
    S.bag.bell--; const L = Bout.layout(Game.W, Game.H), b = Bout.bell = { x: L.me[0], y: L.me[1] - 50, a: 0 }, [tx, ty] = L.foe; await say('You rang the Friend Bell.', { auto: 150 });
    await Bout.tween(420, p => { b.x = L.me[0] + (tx - L.me[0]) * p; b.y = L.me[1] - 50 + (ty - 20 - L.me[1] + 50) * p - Math.sin(p * Math.PI) * 50; }); Bout.burst('foe', 'star', 12); await Bout.tween(260, p => { foe.vis = 1 - p; });
    const frac = foe.m.hp / maxHp(foe.m), c = clamp((1 - .72 * frac) * .95 + (foe.m.st ? .12 : 0) + (S.caught[foe.m.sp] ? 0 : .06), .12, .97), ok = Math.random() < c, n = ok ? 3 : 1 + rnd(3);
    for (let i = 0; i < n; i++) { Sound.fx('bell'); await Bout.tween(480, p => { b.a = Math.sin(p * 12) * (1 - p); }); await wait(140); }
    if (ok) { Bout.bell = null; foe.shown = false; hud(); Sound.fx('join'); const fresh = !S.caught[foe.m.sp]; S.caught[foe.m.sp] = 1; await UI.say(`${DEX[foe.m.sp].n} decided to come along!`, { keep: true }); if (fresh) await UI.say(`Field Guide: ${DEX[foe.m.sp].d}`, { keep: true }); if (party.length < 6) party.push(foe.m); else { S.box.push(foe.m); await UI.say('Your party is full, so it trotted off to the Lodge in Crossing Green.', { keep: true }); } return true; }
    Bout.bell = null; await Bout.tween(200, p => { foe.vis = p; }); await say(pickOf(['It thought about it, and said no.', 'So close! It came right back out.', 'It liked the bell. It likes the wild more.'])); return false;
  };

  let result = '', flee = 0;
  while (!result) {
    // player's choice
    let act = null;
    while (!act) {
      $('#dlg p').textContent = `What will ${DEX[me.m.sp].n} do?`; $('#dlg b').hidden = true; $('#dlg i').hidden = true;
      const c = await UI.pick({ items: [{ html: 'Fight' }, { html: 'Bag' }, { html: 'Party' }, { html: wild ? 'Run' : 'Run', off: !wild }], cols: 2, cancel: false, cls: 'cmd' });
      if (c === 0) { const ms = movesOf(me.m), i = await UI.pick({ items: ms.map(id => ({ html: moveRow(id, foe.m) })), cols: 2, cls: 'moves', start: Bout.last && Bout.last[0] === me.m ? Bout.last[1] : 0, note: i => MOVES[ms[i]][5] }); if (i >= 0) { Bout.last = [me.m, i]; act = ['move', ms[i]]; } }
      if (c === 1) { const k = await pickItem(true); if (k === 'bell') { if (!wild) await say(`You cannot invite ${name}'s Oddling.`); else act = ['bell']; } else if (k) { if (await applyItem(k, () => hud())) act = ['item']; } }
      if (c === 2 && await swapTo(false)) act = ['swap'];
      if (c === 3) { flee++; if (playing('taimal') || Math.random() < .5 + flee * .2 + (stat(me.m, 3) > stat(foe.m, 3) ? .3 : 0)) { await say(playing('taimal') ? 'A step into the shadows, and you were gone.' : 'You slipped away.'); result = 'run'; act = ['run']; } else { await say('It is still right there.'); act = ['wait']; } }
    }
    if (result) break;
    if (act[0] === 'bell' && await ring()) { result = 'caught'; break; }
    const foeId = foeMove(), fast = act[0] !== 'move' || stat(me.m, 3) * stageMul(me.mod.spd) >= stat(foe.m, 3) * stageMul(foe.mod.spd), order = act[0] === 'move' ? (fast ? [me, foe] : [foe, me]) : [foe];
    for (const a of order) { if (a.m.hp <= 0) continue; const d = a === me ? foe : me; if (d.m.hp <= 0) continue; await hit(a, d, a === me ? act[1] : foeId); }
    for (const s of [me, foe]) if (s.m.hp > 0 && s.m.st === 'scorch') { Bout.burst(s === foe ? 'foe' : 'me', 'flame', 6); await setHp(s, s.m.hp - Math.max(1, Math.floor(maxHp(s.m) / 12))); await say(`${label(s)} is smarting from the scorch.`); }
    if (foe.m.hp <= 0) { await faint(foe); await reward(); if (queue.length) { const nx = queue.shift(); S.seen[nx.sp] = 1; Object.assign(foe, mk(nx)); foe.dx = 260; used.clear(); if (me.m.hp > 0) used.add(me.m); await Promise.all([arrive(foe), say(`${name} sent out ${DEX[nx.sp].n}!`, { auto: 700 })]); } else result = 'win'; }
    if (me.m.hp <= 0) { await faint(me); if (!party.some(m => m.hp > 0)) { if (result !== 'win') result = 'lose'; } else if (!result) await swapTo(true); }
  }
  if (result === 'win' && !wild) { if (outro) await UI.say(outro, { name, keep: true }); }
  if (result === 'win') { const base = prize || 6 + foe.m.lv * 2, { g, item } = lucky(base); S.money += g; Sound.fx('item'); await say(wild ? `You found ${g} buttons in the grass.${g > base ? ' Twice the usual. Lucky!' : ''}` : `${name} handed over ${g} buttons.${g > base ? ' Twice the usual. Lucky!' : ''}`, { auto: 800 }); if (item) { S.bag[item]++; Sound.fx('item'); await say(`And something rolled out: a ${ITEMS[item].n}!`, { auto: 800 }); } }
  if (result === 'lose') await UI.say('Everyone is tuckered out. You carry them back to the last lantern...', { keep: true });
  for (const m of party) if (m.st === 'daze') m.st = '';
  await Bout.tween(350, p => { Bout.wipe = p; }); Bout.on = false; me.shown = foe.shown = false; hud(); UI.hush(); document.body.classList.remove('bouting'); Bout.tween(350, p => { Bout.wipe = 1 - p; });
  return result;
}
