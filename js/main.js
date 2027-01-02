'use strict';
const KEY = 'oddlings-save-1';
const blank = () => ({ v: 1, x: 0, y: 0, dir: 'up', party: [], box: [], bag: { phial: 2, tonic: 3, feast: 0, tea: 1, yak: 0, top: 0 }, staff: newStaff(), money: 150, sigils: {}, beaten: {}, got: {}, seen: {}, caught: {}, camps: {}, rest: 'hub', champ: 0, started: false, tips: {} });
// X, Z: the player's feet in tiles. x, y: the tile. px, py: pixels, for drawing.
const pl = { X: 0, Z: 0, x: 0, y: 0, px: 0, py: 0, dir: 'down', moving: false, walk: 0 };
const sigils = () => Object.keys(Game.save.sigils).length;

const Game = {
  save: blank(), mode: 'title', W: 360, H: 240, unit: 1, Q: 1, cap: 4, dusk: 0, fresh: true, script: 0, region: '', muted: false, over: null,
  store() { const s = this.save; if (!s.started) return; s.x = pl.x; s.y = pl.y; s.dir = pl.dir; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} },
  load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (!s || s.v !== 1 || !s.started || !s.party.length) return null; const S = { ...blank(), ...s }; return tidy(S); } catch { return null; } },
  toggleSound() { this.muted = !this.muted; Sound.mute(this.muted); try { localStorage.setItem(KEY + '-mute', this.muted ? '1' : ''); } catch {} UI.toast(this.muted ? 'Sound off' : 'Sound on'); },
  /** Run a story script: the fight clock stops and the player cannot move until it ends. */
  async run(fn, ...a) { while (this.script) await new Promise(r => setTimeout(r, 30)); this.script++; try { return await fn(...a); } finally { this.script--; if (this.mode === 'world' && !this.script) this.store(); } },
  act(k) { // one-press actions out in the world
    if (this.mode !== 'world' || this.script) return; const th = nearby(); if (k === 'main') k = 'act';
    if (k === 'act') { if (th) th.go(); } else if (k === 'roll') roll(); else if (k === 'all') Life.all(); else if (k === 'tonic') quickTonic(); else if (k === 'menu') this.run(mainMenu); else if (k === 'pack') this.run(packMenu); else if (k === 'sky') this.run(skyMenu); else if (k === 'veil') useVeil(); else if (k === 'beacon') useBeacon(); else if (k === 'map') this.run(mapMenu); else if (k[0] === 's') Life.toggle(+k[1]);
  },
  put(X, Z, dir) { Object.assign(pl, { X, Z, x: Math.floor(X), y: Math.floor(Z), px: (X - .5) * T, py: (Z - .5) * T }); if (dir) pl.dir = dir; Life.hero.x = X; Life.hero.z = Z + .1; },
  place(x, y, dir = 'down') { const out = Life.mine().map(u => u.m); Life.clear(); this.put(x + .5, y + .5, dir); pl.moving = false; this.fresh = true; this.enter(); Life.tend(); (out.length ? out : this.save.party.slice(0, 1)).forEach(m => m.hp > 0 && Life.summon(m, true)); },
  enter() { const id = regionAt(pl.x, pl.y); if (id === this.region) return; this.region = id; document.body.style.setProperty('--land', BIOMES[id].g[0]); document.body.style.setProperty('--land2', BIOMES[id].g[1]); Sound.play(id); if (this.mode === 'world') UI.toast(`<strong>${BIOMES[id].n}</strong><span>${FAUNA[id].filter(k => this.save.seen[k]).length} of ${FAUNA[id].length} creatures met</span>`); },

};
/** Older saves: keep four out front, and drop species that no longer exist (each feeds the staff). Friend Bells became staff experience too. */
function tidy(S) {
  const all = [...S.party, ...S.box], ok = all.filter(m => DEX[m.sp]); S.staff = { ...newStaff(), ...S.staff }; S.bag = { ...blank().bag, ...S.bag };
  if (S.bag.bell !== undefined) { growStaff(S.bag.bell * 8 + Object.keys(S.sigils).length * 200 + Object.keys(S.caught).length * 80 + Object.keys(S.beaten).length * 65, S); delete S.bag.bell; } growStaff((all.length - ok.length) * 30, S);
  if (S.wiz) { // journeys from the wand version: wizard levels become star points
    const gain = Math.min(STAFF_MAX - 1, S.wiz.lv + Object.keys(S.sigils).length), f = S.staff; f.lv = Math.max(f.lv, gain + 1); f.pts = Math.max(f.pts, gain); f.xp = 0; S.staff.cores = { ...S.staff.cores, ...S.wands }; f.mana = S.mana ?? 6; for (const k of ['wiz', 'skills', 'wand', 'wands', 'mana', 'treeAt']) delete S[k]; }
  for (const k in S.staff.cores || {}) S.money += { willow: 400, iron: 400, moon: 1400, star: 3200 }[k] || 0; delete S.staff.cores; delete S.staff.core; // cores and wands are gone: their price comes back
  S.party = S.party.filter(m => DEX[m.sp]); S.box = S.box.filter(m => DEX[m.sp]); S.box.push(...S.party.splice(TEAM)); if (!S.party.length && S.box.length) S.party = S.box.splice(0, TEAM);
  if (!S.party.length) S.party.push(newMon(S.hero && HEROES[S.hero] ? BIOMES[HEROES[S.hero].home].sp : 'shagroot', Math.max(5, ...all.map(m => m.lv)))); for (const o of [S.seen, S.caught]) for (const k in o) if (!DEX[k]) delete o[k]; for (const m of S.party) S.seen[m.sp] = S.caught[m.sp] = 1; return S;
}
const goTo = (id, dir) => { const [x, y] = centre(id); Game.place(x - (id === 'hub' ? 0 : 1), y + (id === 'hub' ? 4 : 1), dir); };
function healAll() { for (const m of [...Game.save.party, ...Game.save.box]) { m.hp = maxHp(m); m.st = ''; } fillMana(); }

// ---------- Screen: whole-number pixel scaling, view size flexes to fit ----------
const cv = $('#screen'), cx2 = cv.getContext('2d');
function resize() {
  const dpr = window.devicePixelRatio || 1, host = $('#stage').getBoundingClientRect(), aw = host.width * dpr, ah = host.height * dpr;
  let s = Math.max(1, Math.min(Math.floor(aw / 340), Math.floor(ah / 236))); if (aw / s < 300 || ah / s < 200) s = Math.max(.5, Math.min(aw / 320, ah / 220));
  Game.W = Math.min(520, Math.floor(aw / s / 2) * 2); Game.H = Math.min(380, Math.floor(ah / s / 2) * 2); Game.unit = s / dpr; Game.Q = s >= 1 ? Math.min(4, s) : 1;
  cv.width = Math.round(Game.W * Game.Q); cv.height = Math.round(Game.H * Game.Q); const w = Game.W * s / dpr, h = Game.H * s / dpr;
  $('#frame').style.width = w + 'px'; $('#frame').style.height = h + 'px'; $('#frame').style.setProperty('--f', clamp(Math.min(11.5 * s / dpr, w / 24, h / 25), 16, 34) + 'px'); cx2.imageSmoothingEnabled = false;
}

// ---------- The player ----------
const standable = (x, z) => x > .5 && z > .5 && x < WW - .5 && z < WH - .5 && !solid[at(Math.floor(x), Math.floor(z))];
const roomAt = (x, z) => { const a = .26, b = .2; return standable(x - a, z - b) && standable(x + a, z - b) && standable(x - a, z + b) && standable(x + a, z + b) && !npcs.some(n => Math.abs(n.X - x) < .55 && Math.abs(n.Z - z) < .4 && Math.hypot(n.X - pl.X, n.Z - pl.Z) > Math.hypot(n.X - x, n.Z - z)); };
function roll() { const h = Life.hero; if (h.rollCd > 0) return; h.roll = .3; h.rollCd = .85; Sound.fx('weak'); Life.burst(h.x, h.z, 'steam', 5, .2); }
function movePlayer(dt) {
  const h = Life.hero; h.roll = Math.max(0, h.roll - dt); h.rollCd = Math.max(0, h.rollCd - dt);
  let dx = joy.x + (held.right ? 1 : 0) - (held.left ? 1 : 0), dz = joy.z + (held.down ? 1 : 0) - (held.up ? 1 : 0); const d = Math.hypot(dx, dz), full = Math.min(1, d);
  if (Game.script || UI.busy()) { pl.moving = h.moving = false; h.speed = 0; return; } if (d > .05) { dx /= d; dz /= d; h.dx = dx; h.dz = dz; } else if (h.roll <= 0) { pl.moving = h.moving = false; h.speed = 0; return; }
  const sp = h.roll > 0 ? 11 : (held.run || (joy.x || joy.z) && full > .92 ? 6.4 : 4.6) * full, vx = h.dx * sp * dt, vz = h.dz * sp * dt * .92; let X = pl.X, Z = pl.Z;
  if (roomAt(X + vx, Z)) X += vx; else if (!vz) for (const k of [.45, -.45]) if (roomAt(X + vx * 2, Z + k)) { Z += Math.sign(k) * Math.abs(vx) * .7; break; } // slip round corners
  if (roomAt(X, Z + vz)) Z += vz; else if (!vx) for (const k of [.45, -.45]) if (roomAt(X + k, Z + vz * 2)) { X += Math.sign(k) * Math.abs(vz) * .7; break; }
  const went = Math.hypot(X - pl.X, Z - pl.Z); pl.walk += went; walkMana(went); pl.moving = h.moving = true; h.speed = sp; Game.put(X, Z, Math.abs(h.dx) > Math.abs(h.dz) * .9 ? (h.dx > 0 ? 'right' : 'left') : h.dz > 0 ? 'down' : 'up'); Game.enter(); arrived();
}
function arrived() {
  const S = Game.save, p = pickups.find(q => !S.got[q.key] && Math.hypot(q.x + .5 - pl.X, q.y + .5 - pl.Z) < .75);
  if (p) { // parcels hold items; the ones marked dust feed the staff
    const n = p.n + (playing('smerz') && Math.random() < .5 ? 1 : 0), more = n > p.n ? ' More than it should hold.' : ''; S.got[p.key] = 1; Sound.fx('item'); if (p.item === 'dust') Life.feed(`Stardust! Your staff drinks it in.${more}${starNews(growStaff(n * 30))}`, 6); else { S.bag[p.item] += n; Life.feed(`Found ${n > 1 ? n : 'a'} ${ITEMS[p.item].n}${n > 1 ? 's' : ''}!${more}`); }
  }
  if (Game.script || Life.chase > 0 || S.party.length < 2 || Life.lit(pl.X, pl.Z, 5.5)) return; for (const n of npcs) if (n.trainer && !S.beaten[n.key]) { const d = Math.hypot(n.X - pl.X, n.Z - pl.Z); if (n.wait && d > 9) n.wait = false; if (!n.wait && d < 3.9 && S.party.some(m => m.hp > 0)) { Game.run(challenge, n); return; } }
}
/** What the action key would do here: {label, go}. */
function nearby() {
  let best = null, bd = 1.55; const look = (x, z, label, go, bias = 0, u) => { const d = Math.hypot(x - pl.X, z - pl.Z) + bias; if (d < bd) { bd = d; best = { label, go, x, z, u }; } };
  for (const n of npcs) look(n.X, n.Z, `Talk to ${n.name}`, () => Game.run(talk, n), -.25);
  for (let y = pl.y - 2; y <= pl.y + 2; y++) for (let x = pl.x - 2; x <= pl.x + 2; x++) { const th = inside(x, y) && things.get(at(x, y)); if (th) look(x + .5, y + .5, { camp: 'Rest', gate: 'The mountain door', exit: 'Leave the mountain', door: 'Enter ' + th.label, plan: 'City map', pyre: 'The pyre' }[th.type] || 'Look', () => Game.run(examine, th)); }
  if (!best) { bd = 2.3; for (const u of Life.units) if (u.team === 'wild' && !u.hidden) look(u.x, u.z, `Challenge ${u.D.n}`, () => encounter(u), -u.r, u); }
  if (!best) { bd = 1.55; for (const u of Life.mine()) look(u.x, u.z, `Pet ${u.D.n}`, () => pet(u), .2, u); } return best;
}
function quickTonic() { const S = Game.save, hurt = S.party.filter(m => m.hp > 0 && m.hp < maxHp(m) * .8).sort((a, b) => a.hp / maxHp(a) - b.hp / maxHp(b))[0]; if (!S.bag.tonic) { Sound.fx('no'); return Life.feed('No tonics left.'); } if (!hurt) { Sound.fx('no'); return Life.feed('Nobody needs a tonic.'); } S.bag.tonic--; hurt.hp = Math.min(maxHp(hurt), hurt.hp + 40); Sound.fx('heal'); const u = Life.unitOf(hurt); if (u) { Life.burst(u.x, u.z, 'star', 10); Life.say(u.x, u.z, '+40', '#a8f088', u.tall); } Life.feed(`${DEX[hurt.sp].n} drank a tonic.`); }
/** Meeting a wild creature, by its choice or yours. guard: a companion that stepped in the way, who goes first. */
function encounter(u, guard) {
  if (Game.script || Bout.on) return; if (!ready()) { if (u.state === 'chase') { Life.giveUp(u); Game.run(async () => { await UI.say(`The ${u.D.n} bowls you over, and there is nobody left to stand up for you...`); await after('lose'); }); } else Life.feed('Nobody on your team can stand. Find a lantern first.'); return; }
  Game.run(async () => {
    const jumped = u.state === 'chase'; u.alert = .6; Sound.fx('alert'); await wait(350); const lead = guard?.m.hp > 0 ? guard.m : Life.mine().filter(m => m.m.hp > 0).sort((a, b) => dist(a, u) - dist(b, u))[0]?.m; if (jumped && guard) Life.feed(`${guard.D.n} jumped in front of you!`);
    const r = await bout({ foes: [u.m], wild: true, where: Game.region, lead }); if (r === 'win' || r === 'caught') Life.units = Life.units.filter(q => q !== u); await after(r); });
}
/** Put the world back the way it was after a bout. */
async function after(r) { for (const u of Life.mine()) if (u.m.hp <= 0) Life.units = Life.units.filter(q => q !== u); Life.hush(); if (r === 'lose') { await Fx.close(); Game.save.money = Math.floor(Game.save.money * .9); healAll(); goTo(Game.save.rest, 'up'); await Fx.open(); await UI.say('Warm light, and everyone on their feet again.'); } Sound.play(Game.region); }
function pet(u) { u.pop = .45; u.face = pl.X > u.x; u.go = null; u.t = 2; for (let i = 0; i < 3; i++) Life.burst(u.x, u.z, 'heart', 2, u.tall); Sound.fx('join'); Life.feed(PAL_LINES[u.m.sp] || pickOf([`${u.D.n} leans into it.`, `${u.D.n} closes its eyes.`, `${u.D.n} would like that again, please.`])); }

/** Any shop: a title and the items on sale. */
async function counter(title, ks) {
  const S = Game.save; let at0 = 0;
  for (;;) { const i = await UI.pick({ title: `${title} <span class="coin">${S.money} buttons</span>`, start: at0, items: ks.map(k => ({ html: `<span class="grow"><strong>${ITEMS[k].n}</strong><span class="small">You have ${S.bag[k]}</span></span><b>${priceOf(k) < ITEMS[k].cost ? `<s>${ITEMS[k].cost}</s> ` : ''}${priceOf(k)}</b>`, off: S.money < priceOf(k) })), note: i => ITEMS[ks[i]].d }); if (i < 0) break; at0 = i; S.money -= priceOf(ks[i]); S.bag[ks[i]]++; Sound.fx('item'); }
}
// ---------- Rivals, Wardens and villagers ----------
function strollers(dt) { // people stretch their legs near home
  for (const n of npcs) { if (n.trainer || n.warden || n.busy || TALK[n.key] || HIGHFOLK[n.key]) continue; if (Math.hypot(n.X - pl.X, n.Z - pl.Z) > 16) continue; n.t = (n.t ?? Math.random() * 4) - dt; if (!n.go) { n.walking = false; if (n.t <= 0) { const a = Math.random() * 6.3, x = n.home[0] + Math.cos(a) * 1.8, z = n.home[1] + Math.sin(a) * 1.6; if (standable(x, z) && standable(x - .3, z) && standable(x + .3, z)) { n.go = [x, z]; n.t = 3; } else n.t = .5; } continue; }
    const dx = n.go[0] - n.X, dz = n.go[1] - n.Z, d = Math.hypot(dx, dz), s = 1.1 * dt; if (d < .05 || n.t <= 0 || Math.hypot(n.X + dx / d * .5 - pl.X, n.Z + dz / d * .5 - pl.Z) < .6 || !standable(n.X + dx / d * .35, n.Z + dz / d * .35)) { n.go = null; n.t = 1.5 + Math.random() * 5; continue; } n.walking = true; moveNpc(n, n.X + dx / d * s, n.Z + dz / d * s); n.dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : dz > 0 ? 'down' : 'up'; }
}
const moveNpc = (n, X, Z) => Object.assign(n, { X, Z, x: Math.floor(X), y: Math.floor(Z), px: (X - .5) * T, py: (Z - .5) * T });
const faceMe = n => { const dx = pl.X - n.X, dz = pl.Z - n.Z; n.dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : dz > 0 ? 'down' : 'up'; n.go = null; n.walking = false; n.t = 3; };
const lv0 = () => 2 * sigils(), wildLv = () => Math.max(2, 3 + lv0() + rnd(3) - 1);
async function talk(n) { faceMe(n); Sound.fx('blip'); if (n.warden) return wardenTalk(n); if (n.trainer && !Game.save.beaten[n.key]) return challenge(n); if (n.trainer) await UI.say(n.line[2], { name: n.name }); else if (n.text) await UI.say(n.text, { name: n.name }); else await (TALK[n.key] || HIGHFOLK[n.key])(n); }
const ready = () => Game.save.party.some(m => m.hp > 0);
async function challenge(n) {
  n.wait = true; const id = n.trainer, L = 3 + lv0(), pool = FAUNA[id].filter(k => RAR(k).worth < 1.5), own = BIOMES[id].sp, main = own && RAR(own).worth < 2 ? own : pool[n.key.length % pool.length];
  n.alert = 1; faceMe(n); Sound.fx('alert'); await wait(500); n.alert = 0; n.walking = true; const x0 = n.X, z0 = n.Z, dx = pl.X - x0, dz = pl.Z - z0, d = Math.hypot(dx, dz), go = Math.max(0, d - 1.3) / (d || 1); if (go > 0) await Fx.tween(go * d * 260, p => { const X = x0 + dx * go * p, Z = z0 + dz * go * p; if (standable(X, Z)) moveNpc(n, X, Z); }); n.walking = false;
  await UI.say(n.line[1], { name: n.name }); if (!ready()) return UI.say('Oh. You have nobody left standing. Rest first, then come back.', { name: n.name });
  const r = await bout({ foes: [newMon(pool[(n.key.length + 1) % pool.length], L), newMon(main, L + 1)], name: n.name, where: id, outro: n.line[2], prize: 40 + lv0() * 8 }); if (r === 'win') Game.save.beaten[n.key] = 1; await after(r);
}
async function wardenTalk(n) {
  const S = Game.save, id = n.warden, B = BIOMES[id]; if (S.sigils[id]) return UI.say(`The ${B.sig} suits you. ${B.f}`, { name: n.name });
  await UI.say(B.wl, { name: n.name }); if (!ready()) return UI.say('But not like this. Your creatures can barely stand.', { name: n.name }); if (!await UI.ask(`Challenge ${n.name} for the ${B.sig}?`, 'Challenge', 'Not yet')) return;
  const L = 5 + lv0(), others = FAUNA[id].filter(k => k !== B.sp && DEX[k].rar !== 'legendary'), foes = [newMon(others[0], L - 1)]; if (sigils() > 2) foes.push(newMon(others[1 % others.length], L)); foes.push(newMon(B.sp, L + 1));
  const r = await bout({ foes, name: n.name, where: id, song: 'warden', outro: B.wd, prize: 120 + lv0() * 14 }); if (r === 'win') { S.sigils[id] = 1; S.bag.phial += 2; Sound.fx('sigil'); await UI.say(`You received the ${B.sig} and two Star Phials! ${sigils()} of 14 stones are lit.`); if (sigils() === 14) await UI.say('Far away in Crossing Green, all fourteen stones are awake, and a door in the mountain grinds open.'); } await after(r);
}
const TALK = {
  async prof(n) {
    const S = Game.save, name = n.name; if (S.hero && !S.met) { S.met = 1; S.bag.phial += 2; S.bag.tonic += 2; await UI.say(`${HEROES[S.hero].n}! All the way from ${BIOMES[HEROES[S.hero].home].n}, and still in one piece. Splendid.`, { name }); Sound.fx('item'); await UI.say('Here, for the road: two Star Phials and two tonics. And look up now and then. That staff of yours knows more people than I do. The stones are just south-east of the fountain.', { name }); return; }
    const s = sigils(), c = Object.keys(S.caught).length; await UI.say(c === ALL.length ? `All ${ALL.length} kinds! I have run out of pages. I have never run out of pages.` : `${c} of ${ALL.length} kinds in your Field Guide, and ${s} of 14 sigils. The common ones are everywhere. The legendary one? People argue about whether it is there at all.`, { name });
  },
  async shop(n) {
    const S = Game.save, name = n.name; await UI.say('Buttons for bits and bobs! What do you need?', { name }); await counter('The Button Counter', Object.keys(ITEMS).filter(k => !ITEMS[k].toy));
    await UI.say('Mind how you go!', { name });
  },
  async lodge(n) { healAll(); Sound.fx('heal'); await UI.say(pickOf(['Sit, sit. There. Everyone is rested, you included.', 'A quick one, a tough one and one that heals. That is a team. Anything else is a crowd.', 'The ones in your pack sleep. Swap them into your team from the menu, any time you like.']), { name: n.name }); },
  async kid(n) { await UI.say(Game.save.champ ? 'You are on the big poster now! I drew the hat wrong, sorry.' : pickOf(['Scorched things keep losing health. Dazed things forget what they were doing. Both are easier to invite!', 'If a wild one charges at you, your friends jump in front. Mine just sits down.', 'Things hide in the tall grass. If it rustles, it is not the wind.', 'Wild ones do not like lantern light. I do. I like it very much.']), { name: n.name }); },
  async champ(n) {
    const S = Game.save, name = n.name; // stands in at the top until the final boss is decided
    await UI.say(S.champ ? 'Again? Oh, good. I was hoping.' : 'Nine years I have waited up here for somebody to open that door. Sit down. No, do not sit down. Fight me!', { name }); if (!await UI.ask('Face Ondine, keeper of the mountain?', 'Begin', 'Not yet')) return; await finale(n);
  },
};
async function finale(n) {
  const P = Game.save.party, L = clamp(Math.round(P.reduce((a, m) => a + m.lv, 0) / P.length), 34, 40), r = await bout({ foes: ['clawnival', 'grumbeard', 'quereel', 'bloomonitor', 'regalion', 'verdrake'].map((k, i) => newMon(k, L - 1 + (i > 3) + (i > 4))), name: n.name, where: 'summit', song: 'warden', prize: 2000, outro: 'Ha! There it is. Nine years, and worth every one.' });
  if (r === 'win') { Game.save.champ++; Sound.fx('sigil'); await UI.say('The mountain is yours to keep now. Mostly that means shovelling snow.', { name: n.name }); await ending(); } await after(r);
}
const through = async go => { Sound.fx('enter'); await Fx.close(); go(); await Fx.open(); };
async function examine(th) {
  const S = Game.save; if (th.type === 'say') await UI.say(th.text);
  if (th.type === 'door') return HIGHFOLK[th.npc](npcs.find(n => n.key === th.npc)); if (th.type === 'plan') return cityMap(); if (th.type === 'pyre') return lightPyre(th.id);
  if (th.type === 'exit') return through(() => Game.place(MOUNT.X, MOUNT.Z + 6, 'down'));
  if (th.type === 'gate') { const n = sigils(); if (n < 14) return UI.say(n ? `A stone door with fourteen small hollows. ${n} of them ${n > 1 ? 'are' : 'is'} glowing.` : 'A stone door with fourteen small hollows, one for every land. All of them are dark.'); if (!S.climbed) { S.climbed = 1; await UI.say('Fourteen lights, and the door swings inward without a sound. A path winds up into the clouds.'); } return through(() => Game.place(CLX + CX, CH - 4, 'up')); } if (th.type === 'stone') { const b = HOME[th.sp]; await UI.say(S.sigils[b] ? `The ${BIOMES[b].sig} stone. It is warm.` : `A dark stone, carved with the name ${BIOMES[b].n}.`); }
  if (th.type === 'camp') { const id = th.id || 'hub'; healAll(); S.rest = id; const fresh = !S.camps[id]; S.camps[id] = 1; Sound.fx('heal'); for (const u of Life.mine()) Life.burst(u.x, u.z, 'heart', 3); await UI.say(id === 'hub' ? 'The fountain water is cold and bright. Everyone feels wonderful.' : `You rest by the lantern. Wild things keep their distance from the light.${fresh ? ' You can now travel here from the map.' : ''}`); }
}

const PAL_LINES = {
  tomewing: 'It flips itself open to a page about you. The handwriting is lovely.', grumbeard: 'It grumbles. It is a fond sort of grumble.', umbrasol: 'It glows a little warmer on your side.', bubbird: 'It stares at you, blows one perfect bubble, and looks proud.', shagroot: 'You find a twig in its fur. It lets you keep it.', bowlerfin: 'It tips its hat. You have known each other for some time, after all.', clawnival: 'Six hands, six high-fives.', bloomonitor: 'It picks one of its own petals and tucks it behind your ear.', quereel: 'It curls into a question mark. The question seems to be: are we there yet?', baristowl: 'It hands you a tiny cup. Exactly how you like it.', tinwick: 'It has tightened a button on your coat without asking.', regalion: 'It nods. You have been granted the title of Walking Companion.', verdrake: 'It leans its great head on your shoulder. You manage not to fall over.', posybelle: 'It hums, and a daisy opens by your foot.' };

// ---------- Opening and ending ----------
const dress = () => { FOLK.player = FOLK['hero_' + Game.save.hero] || FOLK.classic; };
/** Character select: all four stand round a fire at night, and the one in focus steps into the light. Resolves to a HEROES key, or null for back. */
async function chooseHero() {
  const ks = Object.keys(HEROES); let s = 0; $('#title').hidden = true;
  for (;;) {
    const i = await UI.pick({ title: 'Choose your character', cols: 4, cls: 'exiles', start: s, tapTwice: true, items: ks.map(k => ({ html: `<strong>${HEROES[k].n}</strong>` })), note: i => { const h = HEROES[ks[i]], B = BIOMES[h.home]; Game.preview = ks[i]; return `<span class="row"><b class="nm">${h.n}</b><span>${h.role}</span></span><span>${h.d}</span><span class="pas"><b>${h.p[0]}</b> ${h.p[1]}</span><span class="pas"><b>${STAFF[ks[i]].n}</b> ${STAFF[ks[i]].d}</span><span class="small">${face(B.sp)}<span>${B.n}, ${h.at}<br>with ${DEX[B.sp].n}</span></span>`; } });
    if (i < 0) { Game.preview = ''; $('#title').hidden = false; return null; } s = i; if (await UI.ask(`Set out as ${HEROES[ks[i]].n}?`, 'Set out', 'Go back')) return ks[i];
  }
}
const step = {}; // how far each character has come forward, 0 to 1
function drawExiles(x, W, H, t, dt) {
  const ks = Object.keys(HEROES), ui = $('.exiles .note'), floor = ui ? Math.round((ui.getBoundingClientRect().top - $('#frame').getBoundingClientRect().top) / Game.unit) : Math.round(H * .68), hz = Math.round(floor * .42);
  drawArena(x, W, H, 'select', hz, t); const fire = R3.ok && !R3.lost() ? R3.project(0, .25, -6.4) : { x: W / 2, y: floor * .74 }, fy = Math.round(fire.y), lights = [[fire.x, fy - 8, 150 + Math.sin(t * 9) * 5, '#ffb060', 1]];
  for (const k of ks) step[k] = clamp((step[k] || 0) + (k === Game.preview ? dt : -dt) * 5, 0, 1);
  const flame = () => { for (let i = 0; i < 16; i++) { const q = (t * 1.1 + i * .137) % 1; mote(x, q > .72 ? 'ash' : 'flame', fire.x + Math.sin(i * 2.4 + t * 2) * 13 * (1 - q), fy - 2 - q * 40, t + i, q < .4 ? 3 : 2); } };
  flame();
  for (const k of [...ks].sort((a, b) => step[a] - step[b])) {
    const i = ks.indexOf(k), e = step[k], im = FOLK['hero_' + k][e < .98 && e > .02 ? 'down' : 'down'][e < .98 && e > .02 ? 1 + (t * 9 & 1) : 0], sc = 2 + e, X = Math.round(W * (.125 + i * .25) + (W / 2 - W * (.125 + i * .25)) * .1), y = Math.round(floor - 20 + e * 13), w = im.width * sc, h = im.height * sc + Math.sin(t * 2.4 + i * 1.7) * .8;
    shadow(x, X, y - 2, 17 + e * 9); x.drawImage(im, Math.round(X - w / 2), Math.round(y - h), Math.round(w), Math.round(h)); if (e > .02) lights.push([X, y - h * .5, 96 * e + 20, '#fff0dc']);
  }
  nightfall(x, W, H, 1, lights, t); drawMotes(x, W, H, 'ash', t, dt);
}
function beginAs(k) {
  const h = HEROES[k], sp = BIOMES[h.home].sp, S = Game.save = { ...blank(), started: true, hero: k, first: sp, rest: h.home, map: 4 }; S.camps.hub = S.camps[h.home] = 1; S.seen[sp] = S.caught[sp] = 1; S.party.push(newMon(sp, 5)); healAll();
  dress(); Sky.sel = 'b1'; cool.veil = cool.beacon = 0; const [x, y] = centre(h.home); Game.place(x - 1, y + 1, 'down'); Game.store();
}
async function intro() {
  const S = Game.save, h = HEROES[S.hero], B = BIOMES[h.home], sp = DEX[B.sp].n, name = 'Letter from Prof. Fieldwick', [x, y] = regionPos(h.home); await wait(500);
  await UI.say(`Dear ${h.n}, by now you will have noticed the ${sp} beside you. It has made up its mind about you, and will stand between you and anything with teeth.`, { name });
  await UI.say('Fourteen lands surround Crossing Green, each with its own creatures. Some run from you, some do not. Wear one out, raise your staff to it, and it may come along. Each kind has its own difficulty, so watch the percentage.', { name });
  await UI.say('Each land has a Warden, too. Win a Warden\'s sigil and one of our old stones lights up. Light all fourteen and the door in the mountain opens. Nobody living knows who is at the top.', { name });
  const [hx, hy] = regionPos(h.home), next = [[0, 1, 'south'], [0, -1, 'north'], [1, 0, 'east'], [-1, 0, 'west']].map(([a, b, d]) => [cellId(hx + a, hy + b), d]).filter(q => q[0]).slice(0, 2); await UI.say(`Start with ${B.w}, right there in ${B.n}, or wander first: ${next.map(([id, d]) => `${BIOMES[id].n} lies to the ${d}`).join(', and ')}.`, { name });
  await UI.say('I have packed two Star Phials for when its mana runs dry, and some tonic. Your staff belonged to somebody before you, and to somebody before them. Open the Star Path and you will find them all there, waiting to be lit. Come and find me in the middle of the map. I will be the one in the garden, at the foot of the mountain.', { name });
}
async function ending() {
  const p = el('div', 'panel full ending', `<h2>The ring is lit</h2><div class="parade">${ORDER.map(k => face(k)).join('')}</div><p>Fourteen lands, fourteen stones, and one traveller with very tired boots. The wilds are still out there, and Ondine will always want another bout.</p>`); $('#ui').append(p); await UI.say('Thank you for playing Oddlings.'); p.remove();
}

// ---------- Menus ----------
const partyCols = () => innerWidth < 560 ? 1 : 2;
const pickMon = (title, okay, cancel = true) => { const P = Game.save.party; return UI.pick({ title, cancel, cols: partyCols(), cls: 'full', start: Math.max(0, P.findIndex(okay)), items: P.map(m => ({ html: monRow(m), off: !okay(m) })) }); };
async function pickItem(inBout) { const S = Game.save, ks = Object.keys(ITEMS).filter(k => S.bag[k] > 0); if (!ks.length) { UI.toast('Your bag is empty'); return null; } const i = await UI.pick({ title: `Bag <span class="coin">${S.money} buttons</span>`, items: ks.map(k => ({ html: `<strong>${ITEMS[k].n}</strong><b>x${S.bag[k]}</b>`, off: (k === 'phial' && Math.floor(S.staff.mana) >= maxMana()) || (ITEMS[k].toy && !Bout.on) || (k === 'top' && (!Bout.wild || Bout.hush > 1)) })), note: i => ITEMS[ks[i]].d }); return i < 0 ? null : ks[i]; }
async function applyItem(k, done = () => {}) {
  const I = ITEMS[k], S = Game.save; if (I.toy) { S.bag[k]--; Sound.fx('item'); Bout.burst('foe', 'note', 12); if (k === 'yak') Bout.side.foe.bound = 3; else Bout.hush++; done(); await UI.say(k === 'yak' ? 'The yak marches in a circle and moos. Nobody on the other side can look away.' : 'The top hums one long low note. It settles down to listen.', { auto: 600, keep: true }); return true; }
  if (I.mana) { S.bag[k]--; S.staff.mana = Math.min(maxMana(), S.staff.mana + I.mana); Sound.fx('bind'); done(); await UI.say(`It tastes of midnight. Your staff holds ${Math.floor(S.staff.mana)} mana.`, { auto: Bout.on ? 500 : 0, keep: Bout.on }); return true; }
  const i = await pickMon(`Give ${I.n} to`, m => I.wake ? m.hp === 0 : m.hp > 0 && (m.hp < maxHp(m) || (k === 'feast' && m.st))); if (i < 0) return false; const m = S.party[i]; S.bag[k]--; m.hp = I.wake ? Math.ceil(maxHp(m) / 2) : Math.min(maxHp(m), m.hp + I.heal); if (k !== 'tonic') m.st = ''; Sound.fx('heal'); done(); await UI.say(`${DEX[m.sp].n} ${I.wake ? 'is awake again' : 'perked up'}!`, { auto: Bout.on ? 500 : 0, keep: Bout.on }); return true;
}
async function mainMenu() {
  Sound.fx('ok'); let at0 = 0;
  for (;;) {
    const opts = [[`Star Path${staff().pts ? ` <b class="pt">${staff().pts}</b>` : ''}`, skyMenu], ['Creatures', packMenu], ['Bag', bagMenu], ['Map', mapMenu], ['Field Guide', guideMenu], ['Controls', helpMenu], [Game.muted ? 'Sound: off' : 'Sound: on', () => Game.toggleSound()], ['Save and quit', null]];
    const i = await UI.pick({ title: 'Menu', cls: 'side', start: at0, items: opts.map(o => ({ html: o[0] })), foot: `${sigils()} / 14 sigils, ${Object.keys(Game.save.caught).length} / ${ALL.length} kinds` }); if (i < 0) return; if (!opts[i][1]) return quit(); at0 = i; if (await opts[i][1]() === 'leave') return;
  }
}
/** Save, then go back to the title screen. */
async function quit() {
  Game.store(); await Fx.close(); Game.mode = 'title'; const now = Game.load() || Game.save; Life.clear(); Life.sparks = []; Life.texts = []; joy.x = joy.z = 0; for (const k in held) held[k] = false; $('#feed').replaceChildren(); document.querySelectorAll('.toast').forEach(e => e.remove()); UI.hush(); Sound.play('meadow'); title(now); Fx.open();
}
async function packMenu() { // the four you walk with, then everyone resting in the pack
  const S = Game.save; let s = 0; for (;;) {
    const all = [...S.party, ...S.box], i = await UI.pick({ title: `Creatures <span class="coin">${S.party.length} / ${TEAM} in your team</span>`, cols: partyCols(), cls: 'full pack', start: s, items: all.map((m, i) => ({ html: monRow(m), cls: i < S.party.length ? 'team' : '' })) }); if (i < 0) return; s = i; const m = all[i], D = DEX[m.sp], inTeam = i < S.party.length, u = Life.unitOf(m);
    const acts = inTeam ? [[u ? 'Call back' : 'Let out', () => { if (u) Life.recall(u); else Life.summon(m); }, m.hp <= 0], ['Make first', () => reorder(() => S.party.unshift(...S.party.splice(i, 1))), i === 0], ['Rest in pack', () => { if (u) Life.recall(u); reorder(() => S.box.unshift(...S.party.splice(i, 1))); }, S.party.length < 2]] : [['Join the team', async () => { if (S.party.length < TEAM) reorder(() => S.party.push(...S.box.splice(i - S.party.length, 1))); else { const j = await pickMon('Swap with whom?', () => true); if (j >= 0) { const v = Life.unitOf(S.party[j]); if (v) Life.recall(v); reorder(() => { const k = i - S.party.length; [S.box[k], S.party[j]] = [S.party[j], S.box[k]]; }); } } }], ['Set free for good', async () => { if (await UI.ask(`Say goodbye to ${D.n}? It will go back to ${BIOMES[D.home].n}.`, 'Goodbye', 'Keep it')) S.box.splice(i - S.party.length, 1); }]];
    const j = await UI.pick({ title: `${m.alpha ? 'Alpha ' : ''}${D.n} <span class="coin">Lv ${m.lv}</span>`, cls: 'full detail', cols: acts.length, items: acts.map(a => ({ html: a[0], off: a[2] })), foot: `<div class="sheet">${face(m.sp, 'big')}<div> ${rchip(m.sp)}<p>${D.d}</p><p class="stats">Health <b>${m.hp | 0}/${maxHp(m)}</b> Might <b>${stat(m, 1)}</b> Guard <b>${stat(m, 2)}</b> Speed <b>${stat(m, 3)}</b> Next level <b>${xpNeed(m.lv) - m.xp}</b></p></div></div><div class="mlist">${D.m.map((id, k) => m.lv >= LEARN[k] ? `<div>${moveRow(id)}<small>${MOVES[id][5]}</small></div>` : `<div class="dim">New move at level ${LEARN[k]}</div>`).join('')}</div>` }); if (j >= 0) await acts[j][1]();
  }
}
async function bagMenu() { for (;;) { const k = await pickItem(false); if (!k) return; await applyItem(k); } }
const WHERE = { land: 'Walks about in the open', water: 'Lives in the water', air: 'Seen on the wing', grass: 'Hides in tall grass' }, TEMPER = { calm: 'runs from trouble', wary: 'minds its own business', wild: 'charges on sight' };
async function guideMenu() {
  const S = Game.save; let s = 0; for (;;) { const i = await UI.pick({ title: `Field Guide <span class="coin">${Object.keys(S.caught).length} / ${ALL.length}</span>`, cols: innerWidth < 560 ? 4 : 7, cls: 'full dex', start: s, items: ALL.map(k => ({ html: `${face(k, 'big ' + (S.seen[k] ? '' : 'hidden'))}<strong>${S.seen[k] ? DEX[k].n : '?'}</strong>`, style: `--r:${RAR(k).c}`, cls: 'rar ' + (S.caught[k] ? 'got' : '') })), note: i => { const k = ALL[i], D = DEX[k], B = BIOMES[D.home].n; const far = D.roam.map(b => BIOMES[b].n); return S.seen[k] ? `${rchip(k)} ${diffChip(DIFF[k])} ${S.caught[k] ? D.d + ' ' : ''}${WHERE[D.hab]}, and usually ${TEMPER[D.mood]}. Home: ${B}.${S.caught[k] ? ` Also seen in ${far.join(', ')}.` : ''}` : `${rchip(k)} ${diffChip(DIFF[k])} Not met yet. Home: ${B}.`; } }); if (i < 0) return; s = i; }
}
let chartUrl = '';
/** Part of the world as a small painted chart, scale pixels to a tile. Used by the map and by the city's own plan. */
function paintChart(x0, y0, w, h, scale, extra) {
  const c = canvas(w * scale, h * scale), x = c.getContext('2d'), px = (k, a, b, w, h) => { x.fillStyle = k; x.fillRect((a - x0) * scale | 0, (b - y0) * scale | 0, Math.ceil(w * scale), Math.ceil(h * scale)); };
  for (let y = y0; y < y0 + h; y++) for (let X = x0; X < x0 + w; X++) { const i = at(X, y), id = cellId(X / RW | 0, y / RH | 0), B = BIOMES[id], k = kind[i], sea = ((X + y * 3) % 7) ? '#4a9cd0' : '#6cb8e4'; if (!B) { px(RIDGE.some(r => r[0] === (X / RW | 0) && r[1] === (y / RH | 0)) ? '#c8d0e0' : sea, X, y, 1, 1); continue; } px(deck[i] ? '#a86c40' : k === LIQ ? (river[i] ? sea : B.l[1]) : k === PATH ? B.p[0] : k === GRASS ? B.t[1] : B.g[(X * 7 + y * 5) % 11 > 7 ? 1 : 0], X, y, 1, 1); if (k !== LIQ && y + 1 < WH && lift[i] > lift[at(X, y + 1)] + .5 && cellId(X / RW | 0, (y + 1) / RH | 0)) px('#5c4c50', X, y + .6, 1, .4); }
  for (let y = y0; y < y0 + h; y++) for (const p of propRows[y]) if (p.X > x0 && p.X < x0 + w && !p.stone && !p.deco) { const B = BIOMES[regionAt(p.X | 0, y)], pk = /peak|spire/.test(p.img); if (p.under) { if (/ladder|steps/.test(p.img)) for (let j = 0; j < 4; j++) px(j % 2 ? '#8a5c40' : '#e0b078', p.X - 1, p.Z - 1.6 + j * .8, 2, .8); } else if (p.big > 7) continue; else if (p.big) { const s = scale > 6 ? p.big / 2 : 1.25; px('#4a3040', p.X - s, p.Z - s * .8, s * 2, s * 1.6); px(p.big === 2 ? '#f0b468' : '#f06858', p.X - s + .2, p.Z - s * .8 + .2, s * 2 - .4, s * .7); px('#fff0d0', p.X - s + .2, p.Z - .1, s * 2 - .4, s * .8 - .1); } else if (p.img === 'pyre' || p.img === 'brazier') px('#ff9a3c', p.X - .4, p.Z - .4, .8, .8); else if (p.img === 'parapet') px('#8c7c78', p.X - .5, p.Z - .2, 1, .4); else if (!p.fix) { px(pk ? '#6c6c88' : B.t[0], p.X - .5, p.Z - 1, 1, 1.3); px(pk ? '#f4f8ff' : B.t[1], p.X - .25, p.Z - 1.5, .6, .8); } }
  extra?.(px, scale); return c.toDataURL();
}
const islandChart = () => chartUrl ||= paintChart(0, 0, MW, WH, 4, (px, n) => {
  const cone = (X, Z, w, h, a, b) => { for (let j = 0; j < h * n; j++) { const q = w * (j / (h * n)) / 2, y = Z - h + j / n; px(j < h * n * .35 ? '#ffffff' : a, X - q, y, q, .3); px(j < h * n * .3 ? '#dce8f8' : b, X, y, q, .3); } };
  for (const [X, Z, w, h] of [[88, 12, 10, 9], [97, 10, 12, 10], [106, 13, 10, 9], [93, 20, 9, 7], [103, 20, 9, 7], [60, 26, 9, 6], [70, 25, 10, 7], [79, 26, 8, 6]]) cone(X, Z, w, h, '#a4a8bc', '#747890'); cone(MOUNT.X - 4, MOUNT.Z + 4, 11, 11, '#a8a4b4', '#787488'); cone(MOUNT.X + 4, MOUNT.Z + 4, 11, 12, '#a8a4b4', '#787488'); cone(MOUNT.X, MOUNT.Z + 5, 15, 16, '#b8b0bc', '#847e94'); px('#38285c', MOUNT.X - 1, MOUNT.Z + 3, 2, 2); px('#eaf8ff', FALLS.X - 1.5, Y0, 3, 2.5);
});
async function mapMenu() {
  const S = Game.save, ids = WORLD.flat(), here = ids.indexOf(CLIMB.includes(Game.region) ? 'hub' : Game.region), stuck = Life.chase > 0;
  const i = await UI.pick({ title: 'Map', cols: 5, cls: 'full map', start: here, items: ids.map((id, n) => { if (!id) return { html: '', off: true }; const B = BIOMES[id], open = (S.camps[id] || id === 'hub') && !stuck; return { html: `${B.sp ? face(B.sp, S.seen[B.sp] ? '' : 'hidden') : ''}<span class="nm">${B.n}</span>${S.sigils[id] ? '<i class="sig"></i>' : ''}${n === here ? '<i class="you"></i>' : ''}`, style: `--a:${B.g[0]};--b:${B.g[1]};--d:${B.p[0]}`, off: !open, cls: open ? '' : 'far' }; }), foot: `<style>.map .list { background: url(${islandChart()}) center / 100% 100%; image-rendering: pixelated; }</style>`, note: i => { const id = ids[i], B = BIOMES[id], n = FAUNA[id]; if (!id) return 'Open sea.'; return `<strong>${B.n}.</strong> ${S.sigils[id] ? B.sig + ' won. ' : B.w ? 'Warden ' + B.w + '. ' : ''}${n.filter(k => S.caught[k]).length} of ${n.length} kinds befriended. ${stuck ? 'Not while you are being chased!' : S.camps[id] || id === 'hub' ? 'Select to travel here.' : 'Rest at its lantern to travel here.'}`; } });
  if (i < 0) return; Sound.fx('enter'); await Fx.close(); goTo(ids[i]); Fx.open(); return 'leave';
}
const helpMenu = () => { const t = matchMedia('(pointer:coarse)').matches; return UI.pick({ title: 'How to play', cls: 'full', items: [{ html: 'Got it' }], foot: `<ul class="help">${HEROES[Game.save.hero] ? `<li><b>${HEROES[Game.save.hero].p[0]}:</b> ${HEROES[Game.save.hero].p[1]}</li><li><b>${myStaff().n}:</b> ${myStaff().d}</li>` : ''}<li><b>Move</b> ${t ? 'with the stick. Push it all the way to run.' : 'with WASD or the arrows. Hold Shift to run.'}</li><li><b>Let creatures out</b> or call them back: ${t ? 'tap their pictures' : 'keys 1 to 6, or Q for everyone'}. They roam beside you and step between you and trouble.</li><li><b>Bouts</b> take turns: pick a move, use your bag, switch or run. ${t ? 'Tap a wild creature nearby or press A' : 'Click a wild creature nearby or press E'} to challenge it. Hostile ones come to you, and whoever of yours is in the way goes first.</li><li><b>Dodge</b> with ${t ? 'B' : 'Space'} to slip past something chasing you, or reach lantern light.</li><li><b>Catch:</b> wear a wild creature down, then choose Staff and Invite. ${myStaff().flat ? 'Your staff tosses a coin: heads, it comes along.' : 'Every creature shows a difficulty. Lower health, scorch, daze and stars all raise your chance.'}</li><li><b>Mana</b> powers your staff. It comes back as you walk, at lanterns, or from a Star Phial.</li><li><b>Star Path</b> (${t ? 'the star button' : 'T'}): bouts, new friends and stardust earn star points. Light the stars of your ancestors for stronger invitations, staff skills and passives. ${myStaff().flat ? 'At the last star, asking is free.' : 'At the last star, nothing can refuse you.'}</li><li><b>Tonic</b> for whoever is hurt most: ${t ? 'tap the bottle' : 'R'}. ${t ? 'A also talks' : 'E also talks'}, rests at lanterns and pets your creatures.</li><li>Some creatures run, some mind their own business, and some charge on sight. Rustling grass means one is waiting.</li><li>Wardens hold the sigils. Win all fourteen, in any order, to open the mountain in the middle of the map.</li></ul>` }); };

// ---------- Title ----------
async function title(saved) {
  Game.mode = 'title'; document.body.classList.add('titling'); const t = $('#title'); t.hidden = false;
  for (;;) {
    const i = await UI.pick({ cancel: false, cls: 'start', items: [...(saved ? [{ html: 'Continue' }] : []), { html: 'New journey' }, { html: 'How to play' }] }), c = saved ? i : i + 1; if (c === 2) { await helpMenu(); continue; }
    if (c === 1 && saved && !await UI.ask('Start over? Your saved journey will be replaced.', 'Start over', 'Keep it')) continue; const hero = c === 1 ? await chooseHero() : ''; if (hero === null) continue;
    await Fx.close(); t.hidden = true; Game.preview = ''; document.body.classList.remove('titling'); Game.mode = 'world'; Game.region = '';
    if (c === 0) { Game.save = saved; dress(); if (saved.map === 4 && standable(saved.x + .5, saved.y + .5)) Game.place(saved.x, saved.y, saved.dir); else { saved.map = 4; goTo(saved.rest); } Fx.open(); } else { beginAs(hero); Fx.open(); Game.run(intro); } return;
  }
}
const TITLE_ROW = ['umbrasol', 'bowlerfin', 'regalion', 'shagroot', 'clawnival', 'grumbeard', 'baristowl', 'bloomonitor', 'tinwick', 'bubbird', 'tomewing', 'quereel'];
function drawTitle(x, W, H, t, dt) {
  if (Game.preview) { document.body.style.setProperty('--land', '#2c2c44'); document.body.style.setProperty('--land2', '#26263c'); return drawExiles(x, W, H, t, dt); }
  const ids = WORLD.flat().filter(k => k && k !== 'hub'), id = ids[(t / 7 | 0) % ids.length]; drawArena(x, W, H, id, Math.round(H * .42), t);
  document.body.style.setProperty('--land', BIOMES[id].g[0]); document.body.style.setProperty('--land2', BIOMES[id].g[1]);
  const gap = 84, span = gap * TITLE_ROW.length, y = Math.round(H * .76); TITLE_ROW.forEach((k, i) => { const X = ((i * gap + t * 20) % span) - 70, D = DEX[k], fl = D.fly || D.swim, left = ['bowlerfin', 'bubbird', 'quereel'].includes(k); if (X > W + 60) return; const s = Math.min(1, 62 / SPR[k].height); shadow(x, X, y, SPR[k].width * s * (D.girth || 1) * .34); drawCreature(x, k, X, y + 1 - (fl ? 8 + Math.sin(t * 2.5 + i) * 3 : Math.abs(Math.sin(t * 6 + i)) * 3), left, s); });
  drawMotes(x, W, H, BIOMES[id].fx, t, dt);
}

// ---------- On-screen display ----------
const hudWas = {};
const put = (k, e, html) => { if (hudWas[k] !== html) { hudWas[k] = html; e.innerHTML = html; } };
function hud() {
  const on = Game.mode === 'world' && !Bout.on && !Sky.on, S = Game.save; $('#hud').hidden = !on; $('#menuBtn').hidden = !on || !!Game.script; if (!on) return;
  put('vital', $('#vital'), `<b>${HEROES[S.hero]?.n || 'You'}</b><span class="row small"><span>${S.money} buttons</span><span>Staff ${S.staff.lv}</span></span>${pips(Math.floor(S.staff.mana), maxMana())}`);
  S.party.forEach((m, i) => { const b = $('#team').children[i] || $('#team').appendChild(el('button')), u = Life.unitOf(m), q = m.hp / maxHp(m); b.onclick ||= () => { Sound.start(); if (!UI.busy()) Life.toggle(i); }; b.className = (u ? 'out' : '') + (m.hp <= 0 ? ' gone' : ''); b.setAttribute('aria-label', `${DEX[m.sp].n}, ${u ? 'out. Call back' : 'let out'}`); put('t' + i, b, `${face(m.sp)}<kbd>${i + 1}</kbd><em>${m.lv}</em><span class="bar"><i class="${q > .5 ? '' : q > .25 ? 'mid' : 'low'}" style="width:${Math.round(q * 50) * 2}%"></i></span>`); }); while ($('#team').children.length > S.party.length) { delete hudWas['t' + ($('#team').children.length - 1)]; $('#team').lastChild.remove(); }
  put('star', $('#tStar'), `<i class="ic star"></i>${S.staff.pts ? `<em>${S.staff.pts}</em>` : ''}<kbd>T</kbd>`); $('#tStar').classList.toggle('ready', S.staff.pts > 0);
  for (const [k, e, key] of [['veil', $('#tVeil'), 'F'], ['beacon', $('#tBeacon'), 'G']]) { e.hidden = !lit(k); if (!e.hidden) { const c = Math.ceil(cool[k]); e.classList.toggle('wait', c > 0); put(k, e, `<i class="ic ${k}"></i>${c > 0 ? `<em>${c}</em>` : ''}<kbd>${key}</kbd>`); } }
  put('tonic', $('#tTonic'), `<i class="ic tonic"></i><em>${S.bag.tonic}</em><kbd>R</kbd>`);
  const th = !Game.script && !UI.busy() ? nearby() : null, p = $('#prompt'); p.hidden = !th; if (th) put('prompt', p, `<kbd>${matchMedia('(pointer:coarse)').matches ? 'A' : 'E'}</kbd> ${th.label}`);
}

// ---------- Main loop ----------
let last = 0, clock = 0, saveT = 0, slow = 0; // slow: if frames run long, draw the 3D layer at a lower resolution
function pace(ms) { if (document.hidden || ms > 400) return; slow = clamp(slow + (ms > 30 ? 1 : -1.5), 0, 60); if (slow === 60 && Game.cap > .75) { Game.cap = Math.max(.75, Math.min(Game.cap, Game.Q) * .7); slow = 0; } }
/** Advance the world by dt. Kept apart from drawing so tests can run it at full speed. */
function simulate(dt) {
  const hush = !!Game.script || UI.busy(); if (!hush) for (const k in cool) cool[k] = Math.max(0, cool[k] - dt); movePlayer(dt); Life.update(dt, hush); if (!hush) { strollers(dt); if (Life.chase > 0 && !Game.save.tips.chase) { Game.save.tips.chase = 1; Life.feed('It has seen you! Your creatures will step in. Lantern light is safe, too.', 7); } }
}
function frame(now) {
  pace(now - last); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt; const { W, H, Q } = Game; cx2.setTransform(Q, 0, 0, Q, 0, 0); cx2.imageSmoothingEnabled = false; Fx.tick(dt);
  if (Bout.on) Bout.draw(cx2, W, H, clock, dt); else if (Sky.on) drawSky(cx2, W, H, clock, dt); else if (Game.mode === 'world') { simulate(dt); drawWorld(cx2, W, H, pl, clock, dt, Game.save); if ((saveT += dt) > 8 && !Game.script) { saveT = 0; Game.store(); } } else drawTitle(cx2, W, H, clock, dt); hud();
  if (Fx.wipe > 0) { cx2.fillStyle = INK; for (let i = 0; i < 8; i++) { const w = Math.ceil(W * Fx.wipe); cx2.fillRect(i % 2 ? W - w : 0, Math.floor(i * H / 8), w, Math.ceil(H / 8)); } } requestAnimationFrame(frame);
}
function pointAt(e) { // click or tap: challenge a wild creature within reach, or pet your own
  if (Sky.on) { const r = cv.getBoundingClientRect(); skyTap((e.clientX - r.left) / Game.unit, (e.clientY - r.top) / Game.unit); return; } if (Game.mode !== 'world' || Bout.on || Game.script || UI.busy() || !Game.over) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / Game.unit, y = (e.clientY - r.top) / Game.unit; let best = null, bd = 1e9;
  for (const u of Life.units) { if (u.hidden || dist(u, Life.hero) > 13) continue; Game.over(u.x, u.tall * .45 + (u.flying ? .75 : 0), u.z, (a, b) => { const d = Math.hypot(a - x, b - y); if (d < Math.max(18, u.tall * 15) && d < bd) { bd = d; best = u; } }); } if (!best) return; if (best.team === 'mine') pet(best); else if (dist(best, Life.hero) < 3.6) encounter(best); else Life.feed(`${best.D.n}, level ${best.m.lv}. ${RAR(best.m.sp).n}, difficulty ${difficulty(best.m)}%. Get closer to challenge it.`);
}
async function boot(data) {
  try { Game.muted = !!localStorage.getItem(KEY + '-mute'); Sound.mute(Game.muted); } catch {}
  await Promise.all([loadSprites(), ATLAS_IMG.decode().catch(() => {}), R3.ok && R3.load(), document.fonts.load('16px Jersey').catch(() => {}), document.fonts.load('600 16px Pixelify').catch(() => {})]); buildArt(); genWorld();
  const saved0 = Game.load(), first = [[2, 3], saved0 && [Math.floor(saved0.x / RW), Math.floor(saved0.y / RH)], ...Object.values(HEROES).map(h => regionPos(h.home))].filter(q => q && cellId(...q));
  for (let i = 0; i < first.length; i++) { groundOf(...first[i]); $('#loading i').style.width = (i + 1) / first.length * 100 + '%'; await new Promise(r => setTimeout(r)); }
  const rest = CELLS.map(c => c.slice(0, 2)), more = () => { const q = rest.shift(); if (!q) return; groundOf(...q); setTimeout(more, 120); }; setTimeout(more, 400); // paint the rest while the title shows
  $('#loading').remove(); bindPad(); resize(); new ResizeObserver(resize).observe($('#stage')); cv.onpointerdown = pointAt;
  for (const [id, a] of [['#menuBtn', 'menu'], ['#tStar', 'sky'], ['#tVeil', 'veil'], ['#tBeacon', 'beacon'], ['#tTonic', 'tonic'], ['#prompt', 'act']]) $(id).onclick = () => { Sound.start(); if (!UI.busy()) Game.act(a); };
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => Sound.start(), { once: true });
  addEventListener('pagehide', () => { if (!Bout.on) Game.store(); }); Sound.play('meadow'); requestAnimationFrame(frame); title(Game.load() || (data?.save?.started && data.save.party?.length ? tidy(data.save) : null));
}
window.claude?.hot?.snapshot?.(() => ({ save: Game.save }));
if (window.claude?.hot?.ready) window.claude.hot.ready(d => boot(d)); else boot();
