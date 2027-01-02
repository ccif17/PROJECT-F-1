'use strict';
// Turn-based bouts. The script is one async function; the canvas just draws whatever state it is in.
const Bout = { on: false, side: {}, parts: [], shake: 0, cast: null, ward: 0, hush: 0 };
const stageMul = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
function platform(x, B, cx, cy, rx, ry) { const e = (r, s, dy, c) => { x.fillStyle = c; for (let j = -s; j <= s; j += 2) { const w = Math.round(r * Math.sqrt(Math.max(0, 1 - (j / s) ** 2)) / 2) * 2; x.fillRect(cx - w, cy + j + dy, w * 2, 2); } }; e(rx + 2, ry + 2, 4, INK); e(rx, ry, 4, B.p[1]); e(rx, ry, 0, B.p[0]); e(rx - 14, ry - 6, 0, B.p[1]); e(rx - 18, ry - 8, 0, B.p[0]); }

Bout.layout = (W, H) => { const ui = Math.min(H * .34, $('#dlg').offsetHeight / (Game.unit || 1) || 70), f = H - ui; return { foe: [Math.round(W * .74), Math.round(f * .66)], me: [Math.round(W * .25), Math.round(f + 8)], hz: Math.round(f * .36), f }; };
Bout.draw = (x, W, H, t, dt) => {
  Bout.shake = Math.max(0, Bout.shake - dt * 24);
  const L = Bout.layout(W, H), B = BIOMES[Bout.where], sx = Bout.shake ? Math.round(Math.sin(t * 70) * Bout.shake) : 0; x.save(); x.translate(sx, 0);
  const at3 = drawArena(x, W, H, Bout.where, L.hz, t, [L.foe, [L.me[0], L.me[1] - 4]]); if (at3) { L.foe = at3[0]; L.me = [at3[1][0], at3[1][1] + 4]; } else { platform(x, B, ...L.foe, 66, 16); platform(x, B, L.me[0], L.me[1] - 4, 84, 18); }
  drawRings(x, L.foe, t, false);
  for (const k of ['foe', 'me']) {
    const s = Bout.side[k]; if (!s || !s.m || s.vis <= 0) continue; const D = DEX[s.m.sp], [cx, cy] = L[k], f = k === 'foe', X = cx + s.dx, bob = D.fly || D.swim ? -12 + Math.sin(t * 2.4 + (f ? 0 : 2)) * 4 : Math.sin(t * 2.6 + (f ? 1 : 0)) > .5 ? 2 : 0, Y = cy + s.dy + (D.fly || D.swim ? bob : 0) + 2;
    if (s.blink && (t * 20 | 0) % 2) continue;
    if (s.vis === 1) shadow(x, X, cy, SPR[s.m.sp].width * (D.girth || 1) * .35 * Math.min(2, 118 / SPR[s.m.sp].height));
    x.save(); if (s.vis < 1) { x.translate(X, Y - 40); x.scale(s.vis, s.vis); x.translate(-X, -(Y - 40)); } if (s.sink) { x.beginPath(); x.rect(0, 0, W, cy + 4); x.clip(); }
    const squash = !(D.fly || D.swim) && bob ? 2 : 0, im = SPR[s.m.sp]; x.translate(Math.round(X), Math.round(Y + s.sink)); if (!f) x.scale(-1, 1); const K = Math.min(2, 118 / im.height) * (D.sz < .65 ? .85 : 1); x.drawImage(im, -im.width * K / 2, -im.height * K + squash, im.width * K, im.height * K - squash); x.restore();
  }
  for (const p of Bout.parts) { p.t += dt; if (p.t < 0) continue; const q = Math.min(1, p.t / p.d); mote(x, p.k, p.x + (p.X - p.x) * q, p.y + (p.Y - p.y) * q - Math.sin(q * Math.PI) * p.arc, t + p.x, 2); } Bout.parts = Bout.parts.filter(p => p.t < p.d);
  drawRings(x, L.foe, t, true);
  if (Bout.cast) { // the character steps in from the side and raises the staff
    const c = Bout.cast, im = FOLK.player.right[c.in < 1 && (t * 9 & 1) ? 1 : 0], hx = Math.round(W * .44 - (1 - c.in) * 150), hy = L.me[1] - 2, [X, Y] = staffTip(W, L); shadow(x, hx, hy, 22); x.drawImage(im, hx - im.width, hy - im.height * 2, im.width * 2, im.height * 2);
    x.globalCompositeOperation = 'lighter'; const g = 20 + (c.glow || 0) * 26 + Math.sin(t * 12) * 3; x.drawImage(halo(c.col), X - g, Y - g, g * 2, g * 2); x.globalCompositeOperation = 'source-over'; if (c.coin) drawCoin(x, c.coin); if (c.orb) { mote(x, 'star', c.orb[0], c.orb[1], t * 3, 3); }
  }
  x.restore(); drawMotes(x, W, H, B.fx, t, dt);
};
const staffTip = (W, L) => [Math.round(W * .44 - (1 - (Bout.cast?.in || 0)) * 150) + 24, L.me[1] - 82];
Bout.burst = (k, kind, n = 12) => { const L = Bout.layout(Game.W, Game.H), [x, y] = L[k]; for (let i = 0; i < n; i++) { const a = i / n * 6.3; Bout.parts.push({ k: kind, x, y: y - 46, X: x + Math.cos(a) * 60, Y: y - 46 + Math.sin(a) * 46, t: 0, d: .45 / SPEED, arc: 0 }); } };

function boutHud() {
  for (const k of ['foe', 'me']) {
    const e = $('#' + k + 'box'), s = Bout.side[k]; if (!s || !s.m || !s.shown) { e.hidden = true; continue; } const m = s.m; e.hidden = false;
    e.innerHTML = `<span class="row"><strong>${m.alpha ? 'Alpha ' : ''}${DEX[m.sp].n}</strong><span>Lv ${m.lv}</span></span>${bar(m)}<span class="row small"><span>${k === 'me' ? m.hp + ' / ' + maxHp(m) : Game.save.caught[m.sp] && Bout.wild ? 'Befriended' : Bout.wild ? RAR(m.sp).n : ''}</span><span>${ST[m.st] || ''}</span></span>${k === 'foe' && Bout.wild ? `<span class="row small bindrow"><span>Difficulty <b>${difficulty(m)}%</b></span><span>Invite <b>${odds(m, { hush: Bout.hush }).c}%</b></span></span>` : ''}${k === 'me' ? `<span class="xp"><i style="width:${m.xp / xpNeed(m.lv) * 100}%"></i></span>` : ''}`;
  }
}
async function setHp(s, v) { const from = s.m.hp, to = clamp(Math.round(v), 0, maxHp(s.m)); await Fx.tween(320, p => { s.m.hp = Math.round(from + (to - from) * p); boutHud(); }); s.m.hp = to; }

/** A turn-based bout. lead: who steps up first. Resolves to win, lose, run or caught. */
async function bout({ foes, name, wild, where, song, intro, outro, prize, lead }) {
  const S = Game.save, say = (t, o = {}) => UI.say(t, { keep: true, auto: 520, ...o }), party = S.party, mk = m => ({ m, dx: 0, dy: 0, vis: 1, sink: 0, mod: { atk: 0, def: 0, spd: 0 }, shown: false });
  const label = s => s === Bout.side.me ? DEX[s.m.sp].n : (wild ? 'The wild ' : name + '\'s ') + DEX[s.m.sp].n;
  Sound.fx('enter'); document.querySelectorAll('.toast').forEach(e => e.remove()); await Fx.tween(450, p => { Fx.wipe = p; });
  Object.assign(Bout, { on: true, where, wild, parts: [], cast: null, ward: 0, hush: 0 }); document.body.classList.add('bouting'); Sound.play(song || 'battle');
  const queue = [...foes], me = Bout.side.me = mk(null), foe = Bout.side.foe = mk(queue.shift()); foe.dx = 260; S.seen[foe.m.sp] = 1;
  $('#dlg').hidden = false; $('#dlg p').textContent = ''; $('#dlg b').hidden = true;
  Fx.tween(450, p => { Fx.wipe = 1 - p; });
  const arrive = async s => { const d = s === foe ? 260 : -260; s.vis = 1; s.sink = 0; await Fx.tween(480, p => { s.dx = d * (1 - p) ** 2; }); s.shown = true; boutHud(); };
  if (intro) await UI.say(intro, { name, keep: true });
  const used = new Set();
  const send = async m => { Object.assign(me, mk(m)); used.add(m); await Promise.all([arrive(me), say(pickOf([`${DEX[m.sp].n}, you're up!`, `Go on, ${DEX[m.sp].n}!`]))]); };
  await Promise.all([arrive(foe), say(wild ? `A wild ${DEX[foe.m.sp].n} wandered up!` : `${name} sent out ${DEX[foe.m.sp].n}!`, { auto: 700 })]);
  for (const m of party) m.hp = Math.ceil(m.hp); await send(lead && lead.hp > 0 ? lead : party.find(m => m.hp > 0));

  const hit = async (a, d, id) => {
    const [n, t, pow, acc, fx] = MOVES[id], f = a === foe ? 'foe' : 'me', g = a === foe ? 'me' : 'foe', dir = a === foe ? -1 : 1;
    if (a.bound > 0) { a.bound--; await say(`${label(a)} strains against the starlight.`); return; }
    if (a.m.st === 'daze') { if (Math.random() < .3) { await say(`${label(a)} is too dazed to move.`); return; } if (Math.random() < .35) { a.m.st = ''; boutHud(); await say(`${label(a)} shook off the daze.`); } }
    await say(`${label(a)} used ${n}!`, { auto: 260 });
    await Fx.tween(130, p => { a.dx = dir * 26 * p; a.dy = -Math.sin(p * Math.PI) * 10; }); Fx.tween(200, p => { a.dx = dir * 26 * (1 - p); });
    if (Math.random() * 100 >= acc) { await say('It missed.'); return; }
    let dealt = 0;
    if (pow) {
      const L = Bout.layout(Game.W, Game.H), [x0, y0] = L[f], [x1, y1] = L[g]; Sound.fx('cast');
      for (let i = 0; i < 14; i++) Bout.parts.push({ k: t, x: x0 + rnd(40) - 20, y: y0 - 40 - rnd(40), X: x1 + rnd(60) - 30, Y: y1 - 20 - rnd(60), t: -i * .022 / SPEED, d: .38 / SPEED, arc: 30 });
      await wait(420);
      const crit = Math.random() < .06;
      dealt = ((2 * a.m.lv / 5 + 2) * pow * stat(a.m, 1) * stageMul(a.mod.atk) / (stat(d.m, 2) * stageMul(d.mod.def)) / 50 + 2) * 1.15 * (crit ? 1.5 : 1) * (.86 + Math.random() * .14);
      if (d === me && Bout.ward > 0) dealt *= .5; dealt = Math.min(d.m.hp, Math.max(1, Math.round(dealt))); Sound.fx(crit || pow >= 80 ? 'big' : 'hit'); Bout.shake = crit || pow >= 80 ? 7 : 3; d.blink = true; Bout.burst(g, t, pow >= 80 ? 14 : 7);
      await setHp(d, d.m.hp - dealt); await wait(120); d.blink = false;
      if (crit) await say('Right on the nose!');
    }
    if (fx) {
      const [k, v, q] = fx.split(':');
      if (k === 'foe' || k === 'self') { const s = k === 'foe' ? d : a; if (s.m.hp > 0) { const old = s.mod[v]; s.mod[v] = clamp(old + +q, -4, 4); Sound.fx(+q > 0 ? 'level' : 'weak'); Bout.burst(s === foe ? 'foe' : 'me', +q > 0 ? 'star' : 'steam', 8); await say(old === s.mod[v] ? 'Nothing more could change.' : `${label(s)}'s ${{ atk: 'Might', def: 'Guard', spd: 'Speed' }[v]} ${+q > 0 ? 'rose' : 'fell'}${Math.abs(q) > 1 ? ' sharply' : ''}.`); } }
      if (k === 'heal') { if (a.m.hp === maxHp(a.m)) await say('It was already in fine shape.'); else { Sound.fx('heal'); Bout.burst(f, 'star', 10); await setHp(a, a.m.hp + maxHp(a.m) * v); await say(`${label(a)} feels better.`); } }
      if (k === 'drain' && dealt && a.m.hp < maxHp(a.m)) { Sound.fx('heal'); await setHp(a, a.m.hp + Math.max(1, dealt * v)); }
      if ((k === 'scorch' || k === 'daze') && d.m.hp > 0 && !d.m.st && Math.random() < v) { d.m.st = k; boutHud(); await say(`${label(d)} was ${ST[k].toLowerCase()}!`); }
    }
  };
  const faint = async s => { s.shown = false; Sound.fx('out'); await Fx.tween(480, p => { s.sink = 130 * p; }); s.vis = 0; boutHud(); await say(`${label(s)} is tuckered out.`); };
  const reward = async () => {
    for (const m of party) {
      if (m.hp <= 0) continue; const base = (wild ? 7 + RAR(foe.m.sp).worth * 1.5 : 11) * foe.m.lv * clamp((foe.m.lv / m.lv) ** 1.6, .25, 2.2), g = Math.round(base * (used.has(m) ? 1 : .55) * (lit('lore') ? 1.2 : 1)); m.xp += g; if (m === me.m) await say(`${DEX[m.sp].n} gained ${g} experience.`);
      while (m.xp >= xpNeed(m.lv) && m.lv < 50) { m.xp -= xpNeed(m.lv); const h = maxHp(m); m.lv++; m.hp += maxHp(m) - h; boutHud(); Sound.fx('level'); await say(`${DEX[m.sp].n} grew to level ${m.lv}!`, { auto: 700 }); const i = LEARN.indexOf(m.lv); if (i > 1) await UI.say(`${DEX[m.sp].n} learned ${MOVES[DEX[m.sp].m[i]][0]}!`, { keep: true }); } boutHud();
    }
  };
  const swapTo = async force => {
    for (;;) { const i = await pickMon(force ? 'Who goes next?' : 'Switch to', m => m.hp > 0 && m !== me.m, !force); if (i < 0) return false; if (!force) { me.shown = false; boutHud(); await say(`${DEX[me.m.sp].n}, take a break.`); await Fx.tween(260, p => { me.dx = -260 * p; }); } await send(party[i]); return true; }
  };
  const foeMove = () => {
    const ms = movesOf(foe.m), sc = ms.map(id => { const [, , p, a, fx] = MOVES[id]; if (!p) return fx.startsWith('heal') ? (foe.m.hp < maxHp(foe.m) * .45 ? 75 : 0) : Object.values(foe.mod).concat(Object.values(me.mod)).some(Boolean) ? 6 : 26; return p * a / 100 * .9; }).map(v => v ** (wild ? 1 : 1.8));
    let r = Math.random() * sc.reduce((a, b) => a + b, 0); return ms.find((_, i) => (r -= sc[i]) < 0) || ms[0];
  };
  /** Step in, raise the staff and send a light to its target. */
  const raise = async (text, to, col = myStaff().c) => {
    const c = Bout.cast = { in: 0, glow: 0, ring: 0, col, orb: null }; say(text, { auto: 150 }); await Fx.tween(340, p => { c.in = p; }); Sound.fx('bind'); await Fx.tween(240, p => { c.glow = p; }); Sound.fx('zap');
    const L = Bout.layout(Game.W, Game.H), [x0, y0] = staffTip(Game.W, L), [x1, y1] = to === 'foe' ? [L.foe[0], L.foe[1] - 46] : [L.me[0], L.me[1] - 46]; await Fx.tween(340, p => { const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * 30; c.orb = [x, y]; c.glow = 1 - p * .6; Bout.parts.push({ k: 'orb', x, y, X: x - 8 + rnd(16), Y: y + 14, t: 0, d: .35 / SPEED, arc: 0 }); }); c.orb = null; return c; };
  const lower = async () => { const c = Bout.cast; if (!c) return; c.ring = 0; await Fx.tween(240, p => { c.in = 1 - p; }); Bout.cast = null; };
  /** Ask a wild creature along. Resolves to true when it accepts. */
  const invite = async grand => {
    const o = odds(foe.m, { hush: Bout.hush, grand }), cost = lit('crown') ? 0 : grand ? 3 : 1; staff().mana -= cost; const toss = !!myStaff().flat; const c = await raise(toss ? 'Heads, it comes along. Tails, it does not.' : grand ? 'You raise your staff for a Grand Invitation!' : 'You raise your staff.', 'foe');
    const roll = Math.random() * 100, ok = roll < o.c, n = o.c === 100 || toss ? 1 : ok ? 3 : 1 + Math.min(2, Math.floor((1 - (roll - o.c) / (100 - o.c)) * 3)); if (toss) { // up from the staff, over and over, then it hangs in the air for all to see
      const L = Bout.layout(Game.W, Game.H), [x0, y0] = staffTip(Game.W, L), x1 = Math.round((x0 + L.foe[0]) / 2), y1 = L.foe[1] - 62, k = c.coin = { x: x0, y: y0, a: 0 }, turns = (ok ? 12 : 11) * Math.PI; let tick = 0; c.glow = .4;
      await Fx.tween(1250, p => { k.x = x0 + (x1 - x0) * p; k.y = y0 + (y1 - y0) * p - Math.sin(p * Math.PI) * Math.min(110, y0 - 40); k.k = 2 + 2 * p; k.a = turns * (1 - (1 - p) ** 1.6); if (k.a > (tick + 2) * Math.PI) { tick += 2; Sound.fx('move'); } });
      Sound.fx('bell'); await Fx.tween(300, p => { k.y = y1 - Math.abs(Math.sin(p * Math.PI * 2)) * 10 * (1 - p); }); k.y = y1; await say(ok ? 'Heads!' : 'Tails.', { auto: 550 }); c.coin = null;
    }
    Bout.burst('foe', 'star', grand ? 18 : 12); await Fx.tween(260, p => { c.ring = 1.6 - p * .4; foe.dy = -10 * p; });
    for (let i = 0; i < n; i++) { Sound.fx('bell'); const r0 = c.ring; await Fx.tween(480, p => { c.ring = r0 - .2 * p + Math.sin(p * Math.PI * 3) * .08 * (1 - p); foe.dx = ok && i === n - 1 ? 0 : Math.sin(p * 22) * 5 * (1 - p); }); await wait(140); } foe.dx = 0;
    if (ok) {
      foe.shown = false; boutHud(); Sound.fx('zap'); const r0 = c.ring, L = Bout.layout(Game.W, Game.H), [tx, ty] = staffTip(Game.W, L); for (let i = 0; i < 16; i++) Bout.parts.push({ k: 'star', x: L.foe[0] + rnd(60) - 30, y: L.foe[1] - 20 - rnd(60), X: tx, Y: ty, t: -i * .025 / SPEED, d: .5 / SPEED, arc: 24 }); await Fx.tween(520, p => { foe.vis = 1 - p; c.ring = r0 * (1 - p); c.glow = p * 1.5; }); foe.vis = 0; await wait(300); await lower(); Sound.fx('join');
      const fresh = !S.caught[foe.m.sp]; S.caught[foe.m.sp] = 1; await UI.say(`The runes hold. ${DEX[foe.m.sp].n} comes along!`, { keep: true }); if (fresh) await UI.say(`Field Guide: ${DEX[foe.m.sp].d}`, { keep: true }); if (party.length < TEAM) reorder(() => party.push(foe.m)); else { S.box.push(foe.m); await UI.say('Your team is full, so it is resting in your pack.', { keep: true }); }
      const news = starNews(growStaff(12 + difficulty(foe.m) * .6 + (fresh ? 60 : 0))); if (news) await UI.say(news.trim(), { keep: true }); return true;
    }
    Sound.fx('snap'); Bout.burst('foe', 'orb', 16); Bout.shake = 4; const r0 = c.ring; await Fx.tween(260, p => { c.ring = r0 + p * 1.2; foe.dy = -10 * (1 - p); }); boutHud(); await lower(); await say(toss ? pickOf(['It waves goodbye to the coin.', 'The coin has spoken. Rudely.', 'Best of three? It shakes its head.']) : n === 3 ? 'So close! The last rune slipped.' : n === 2 ? 'The ring cracked, and it shook itself free.' : 'It shrugged the light right off.');
    if (cost && lit('kindle') && Math.random() < .5) { staff().mana = Math.min(maxMana(), staff().mana + cost); Sound.fx('bind'); await say('Kindling! The mana flows back to you.'); } if (lit('still')) { foe.bound = Math.max(foe.bound || 0, 1); } return false;
  };
  const SKILLS = { // mana, whether it can be used now, and what it does
    grand: [3, () => wild && !lit('crown')],
    hush: [1, () => wild && Bout.hush < 2, async () => { const c = await raise('Hush!', 'foe', '#a8c0ff'); Bout.hush++; Bout.burst('foe', 'orb', 12); Sound.fx('heal'); await Fx.tween(500, p => { c.ring = 1.3 * Math.sin(p * Math.PI); }); boutHud(); await lower(); await say(`${label(foe)} settled down a little.`); }],
    mend: [2, () => me.m.hp < maxHp(me.m), async () => { await raise('Mending Light!', 'me', '#a8f0a0'); Sound.fx('heal'); Bout.burst('me', 'star', 12); await setHp(me, me.m.hp + maxHp(me.m) * .4); }],
    spark: [1, () => foe.m.hp > 1, async () => { await raise('Falling Spark!', 'foe', '#ffb070'); Sound.fx('big'); Bout.shake = 6; Bout.burst('foe', 'flame', 14); await setHp(foe, Math.max(1, foe.m.hp - maxHp(foe.m) * .25)); }],
    bind: [2, () => !foe.bound, async () => { const c = await raise('Star Bind!', 'foe', '#b8a0ff'); foe.bound = 2; Bout.burst('foe', 'orb', 12); await Fx.tween(420, p => { c.ring = 1.4 - p * .5; }); await say(`${label(foe)} is held fast by starlight.`); }],
    ward: [2, () => !Bout.ward, async () => { await raise('Old Ward!', 'me', '#a0d8ff'); Bout.ward = 3; Bout.burst('me', 'star', 14); await say('The ward settles over your side.'); }],
    wake: [3, () => party.some(m => m.hp <= 0), async () => { const i = await pickMon('Call to', m => m.hp <= 0); if (i < 0) return false; await raise('Waking Call!', 'me', '#fff0c0'); party[i].hp = Math.ceil(maxHp(party[i]) / 2); party[i].st = ''; Sound.fx('heal'); await say(`${DEX[party[i].sp].n} is awake again!`); }],
  };
  /** The staff menu. Resolves to an action, or null if the player backs out. */
  const staffMenu = async () => {
    const f = staff(), mana = Math.floor(f.mana), own = Object.keys(SKILLS).filter(k => lit(k) && !(k === 'grand' && lit('crown')) && !(myStaff().flat && ODDS.has(k))), now = odds(foe.m, { hush: Bout.hush }), big = odds(foe.m, { hush: Bout.hush, grand: true }), ask = lit('crown') ? 0 : 1;
    const items = [{ html: `${icon('b1')}<span class="grow"><strong>${myStaff().flat ? 'Toss the coin' : 'Invite'}</strong> <span class="cost">${ask ? ask + ' mana' : 'free'}</span></span>${wild ? `<b class="pc">${now.c}%</b>` : ''}`, off: !wild || mana < ask }, ...own.map(k => ({ html: `${icon(k)}<span class="grow"><strong>${STARS[k][1]}</strong> <span class="cost">${SKILLS[k][0]} mana</span></span>${k === 'grand' && wild ? `<b class="pc">${big.c}%</b>` : ''}`, off: mana < SKILLS[k][0] || !SKILLS[k][1]() }))];
    const i = await UI.pick({ title: `${myStaff().n} ${pips(mana, maxMana())}`, items, cls: 'staffm', cols: own.length > 3 ? 2 : 1, start: wild || !own.length ? 0 : 1, note: i => { const k = i ? own[i - 1] : ''; if (!wild && (!i || k === 'hush' || k === 'grand')) return `Only for wild creatures. These ones belong with ${name}.`; if (mana < (i ? SKILLS[k][0] : ask)) return 'Not enough mana. Drink a Star Phial, walk a while, or rest at a lantern.'; return !i ? oddsNote(now) : k === 'grand' ? oddsNote(big) : STARS[k][2].replace(/^Staff skill\. \d mana\. /, ''); } });
    if (i < 0) return null; if (i === 0) return ['invite']; const k = own[i - 1]; if (k === 'grand') return ['grand']; if (await SKILLS[k][2]() === false) return null; f.mana -= SKILLS[k][0]; await lower(); boutHud(); return ['staff'];
  };

  let result = '', flee = 0;
  while (!result) {
    // player's choice
    let act = null;
    while (!act) {
      $('#dlg p').textContent = `What will ${DEX[me.m.sp].n} do?`; $('#dlg b').hidden = true; $('#dlg i').hidden = true;
      const c = await UI.pick({ items: [{ html: 'Fight' }, { html: 'Staff', cls: 'st' }, { html: 'Bag' }, { html: 'Party' }, { html: 'Run', off: !wild }], cols: 3, cancel: false, cls: 'cmd' });
      if (c === 0) { const ms = movesOf(me.m), i = await UI.pick({ items: ms.map(id => ({ html: moveRow(id) })), cols: 2, cls: 'moves', start: Bout.last && Bout.last[0] === me.m ? Bout.last[1] : 0, note: i => MOVES[ms[i]][5] }); if (i >= 0) { Bout.last = [me.m, i]; act = ['move', ms[i]]; } }
      if (c === 1) act = await staffMenu();
      if (c === 2) { const k = await pickItem(true); if (k && await applyItem(k, () => boutHud())) act = ['item']; }
      if (c === 3 && await swapTo(false)) act = ['swap'];
      if (c === 4) { flee++; if (playing('taimal') || Math.random() < .5 + flee * .2 + (stat(me.m, 3) > stat(foe.m, 3) ? .3 : 0)) { await say(playing('taimal') ? 'A step into the shadows, and you were gone.' : 'You slipped away.'); result = 'run'; act = ['run']; } else { await say('It is still right there.'); act = ['wait']; } }
    }
    if (result) break;
    if ((act[0] === 'invite' || act[0] === 'grand') && await invite(act[0] === 'grand')) { result = 'caught'; break; }
    const foeId = foeMove(), fast = act[0] !== 'move' || stat(me.m, 3) * stageMul(me.mod.spd) >= stat(foe.m, 3) * stageMul(foe.mod.spd), order = act[0] === 'move' ? (fast ? [me, foe] : [foe, me]) : [foe];
    for (const a of order) { if (a.m.hp <= 0) continue; const d = a === me ? foe : me; if (d.m.hp <= 0) continue; await hit(a, d, a === me ? act[1] : foeId); }
    if (Bout.ward > 0 && act[0] !== 'staff' && --Bout.ward === 0) await say('The ward fades.');
    for (const s of [me, foe]) if (s.m.hp > 0 && s.m.st === 'scorch') { Bout.burst(s === foe ? 'foe' : 'me', 'flame', 6); await setHp(s, s.m.hp - Math.max(1, Math.floor(maxHp(s.m) / 12))); await say(`${label(s)} is smarting from the scorch.`); }
    if (foe.m.hp <= 0) { await faint(foe); await reward(); if (queue.length) { const nx = queue.shift(); S.seen[nx.sp] = 1; Object.assign(foe, mk(nx)); foe.dx = 260; used.clear(); if (me.m.hp > 0) used.add(me.m); await Promise.all([arrive(foe), say(`${name} sent out ${DEX[nx.sp].n}!`, { auto: 700 })]); } else result = 'win'; }
    if (me.m.hp <= 0) { await faint(me); if (!party.some(m => m.hp > 0)) { if (result !== 'win') result = 'lose'; } else if (!result) await swapTo(true); }
  }
  if (result === 'win' && !wild) { if (outro) await UI.say(outro, { name, keep: true }); }
  if (result === 'win') { const base = earn(prize || (6 + foe.m.lv * 2) * RAR(foe.m.sp).worth), { g, item } = lucky(base); S.money += g; Sound.fx('item'); await say(wild ? `You found ${g} buttons in the grass.${g > base ? ' Twice the usual. Lucky!' : ''}` : `${name} handed over ${g} buttons.${g > base ? ' Twice the usual. Lucky!' : ''}`, { auto: 800 }); if (item) { S.bag[item]++; Sound.fx('item'); await say(`And something rolled out: a ${ITEMS[item].n}!`, { auto: 800 }); } }
  if (result === 'win') { const news = starNews(growStaff(wild ? 10 + foe.m.lv * RAR(foe.m.sp).worth * .8 : song === 'warden' ? 200 : 65)); if (news) await UI.say(news.trim(), { keep: true }); }
  if (result === 'lose') await UI.say('Everyone is tuckered out. You carry them back to the last lantern...', { keep: true });
  for (const m of party) if (m.st === 'daze') m.st = '';
  await Fx.tween(350, p => { Fx.wipe = p; }); Bout.on = false; Bout.cast = null; me.shown = foe.shown = false; boutHud(); UI.hush(); document.body.classList.remove('bouting'); Fx.tween(350, p => { Fx.wipe = 1 - p; });
  return result;
}
