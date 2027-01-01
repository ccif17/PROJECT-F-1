'use strict';
const KEY = 'oddlings-save-1';
const blank = () => ({ v: 1, x: 0, y: 0, dir: 'up', party: [], box: [], bag: { bell: 8, tonic: 3, feast: 0, tea: 1 }, money: 150, sigils: {}, beaten: {}, got: {}, seen: {}, caught: {}, camps: {}, rest: 'hub', champ: 0, started: false, tips: {} });
// X, Z: the player's feet in tiles. x, y: the tile. px, py: pixels, for drawing.
const pl = { X: 0, Z: 0, x: 0, y: 0, px: 0, py: 0, dir: 'down', moving: false, walk: 0 };
const sigils = () => Object.keys(Game.save.sigils).length;

const Game = {
  save: blank(), mode: 'title', W: 360, H: 240, unit: 1, Q: 1, cap: 4, dusk: 0, fresh: true, script: 0, region: '', muted: false, shake: 0, over: null,
  store() { const s = this.save; if (!s.started) return; s.x = pl.x; s.y = pl.y; s.dir = pl.dir; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} },
  load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (!s || s.v !== 1 || !s.started || !s.party.length) return null; const S = { ...blank(), ...s }; return tidy(S); } catch { return null; } },
  toggleSound() { this.muted = !this.muted; Sound.mute(this.muted); try { localStorage.setItem(KEY + '-mute', this.muted ? '1' : ''); } catch {} UI.toast(this.muted ? 'Sound off' : 'Sound on'); },
  /** Run a story script: the fight clock stops and the player cannot move until it ends. */
  async run(fn, ...a) { while (this.script) await new Promise(r => setTimeout(r, 30)); this.script++; try { return await fn(...a); } finally { this.script--; if (this.mode === 'world' && !this.script) this.store(); } },
  act(k) { // one-press actions out in the world
    if (this.mode !== 'world' || this.script) return; const th = nearby();
    if (k === 'main') k = th && !(Life.heat > 0) ? 'act' : 'roll';
    if (k === 'act') { if (th) th.go(); } else if (k === 'roll') roll(); else if (k === 'bell') Life.throwBell(); else if (k === 'all') Life.all(); else if (k === 'tonic') quickTonic(); else if (k === 'aim') aim(); else if (k === 'menu') this.run(mainMenu); else if (k === 'pack') this.run(packMenu); else if (k === 'map') this.run(mapMenu); else if (k[0] === 's') Life.toggle(+k[1]);
  },
  put(X, Z, dir) { Object.assign(pl, { X, Z, x: Math.floor(X), y: Math.floor(Z), px: (X - .5) * T, py: (Z - .5) * T }); if (dir) pl.dir = dir; Life.hero.x = X; Life.hero.z = Z + .1; },
  place(x, y, dir = 'down') { const out = Life.mine().map(u => u.m); Life.clear(); this.put(x + .5, y + .5, dir); pl.moving = false; this.fresh = true; this.enter(); Life.tend(); (out.length ? out : this.save.party.slice(0, 1)).forEach(m => m.hp > 0 && Life.summon(m, true)); },
  enter() { const id = regionAt(pl.x, pl.y); if (id === this.region) return; this.region = id; document.body.style.setProperty('--land', BIOMES[id].g[0]); document.body.style.setProperty('--land2', BIOMES[id].g[1]); if (Life.heat <= 0) Sound.play(id); if (this.mode === 'world') UI.toast(`<strong>${BIOMES[id].n}</strong><span>${FAUNA[id].filter(k => this.save.seen[k]).length} of ${FAUNA[id].length} creatures met</span>`); },
  async blackout() { await this.run(async () => { Sound.fx('out'); if (Life.duel) Life.endDuel('lose'); await UI.say('Everything goes soft and dark. Something warm picks you up by the collar...'); await Fx.close(); const S = this.save; S.money = Math.floor(S.money * .9); healAll(); goTo(S.rest, 'up'); Fx.open(); await UI.say('Lantern light. Everyone is back on their feet, you included.'); }); },
};
/** Older saves: keep four out front, and drop species that no longer exist (each gives its bell back). */
function tidy(S) {
  const all = [...S.party, ...S.box], ok = all.filter(m => DEX[m.sp]); S.bag.bell += all.length - ok.length; S.party = S.party.filter(m => DEX[m.sp]); S.box = S.box.filter(m => DEX[m.sp]); S.box.push(...S.party.splice(TEAM)); if (!S.party.length && S.box.length) S.party = S.box.splice(0, TEAM);
  if (!S.party.length) S.party.push(newMon(S.hero && HEROES[S.hero] ? BIOMES[HEROES[S.hero].home].sp : 'shagroot', Math.max(5, ...all.map(m => m.lv)))); for (const o of [S.seen, S.caught]) for (const k in o) if (!DEX[k]) delete o[k]; for (const m of S.party) S.seen[m.sp] = S.caught[m.sp] = 1; return S;
}
const goTo = (id, dir) => { const [x, y] = centre(id); Game.place(x - (id === 'hub' ? 0 : 1), y + (id === 'hub' ? 2 : 1), dir); };
function healAll() { for (const m of [...Game.save.party, ...Game.save.box]) { m.hp = maxHp(m); m.st = ''; } Life.hero.hp = Life.maxHero(); }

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
function roll() { const h = Life.hero; if (h.rollCd > 0 || h.hp <= 0) return; h.roll = .3; h.rollCd = .85; h.inv = Math.max(h.inv, .38); Sound.fx('weak'); Life.burst(h.x, h.z, 'steam', 5, .2); }
function movePlayer(dt) {
  const h = Life.hero; h.roll = Math.max(0, h.roll - dt); h.rollCd = Math.max(0, h.rollCd - dt);
  let dx = joy.x + (held.right ? 1 : 0) - (held.left ? 1 : 0), dz = joy.z + (held.down ? 1 : 0) - (held.up ? 1 : 0); const d = Math.hypot(dx, dz), full = Math.min(1, d);
  if (Game.script || UI.busy() || h.hp <= 0) { pl.moving = h.moving = false; h.speed = 0; return; } if (d > .05) { dx /= d; dz /= d; h.dx = dx; h.dz = dz; } else if (h.roll <= 0) { pl.moving = h.moving = false; h.speed = 0; return; }
  const sp = h.roll > 0 ? 11 : (held.run || (joy.x || joy.z) && full > .92 ? 6.4 : 4.6) * full, vx = h.dx * sp * dt, vz = h.dz * sp * dt * .92; let X = pl.X, Z = pl.Z;
  if (roomAt(X + vx, Z)) X += vx; else if (!vz) for (const k of [.45, -.45]) if (roomAt(X + vx * 2, Z + k)) { Z += Math.sign(k) * Math.abs(vx) * .7; break; } // slip round corners
  if (roomAt(X, Z + vz)) Z += vz; else if (!vx) for (const k of [.45, -.45]) if (roomAt(X + k, Z + vz * 2)) { X += Math.sign(k) * Math.abs(vz) * .7; break; }
  const went = Math.hypot(X - pl.X, Z - pl.Z); pl.walk += went; pl.moving = h.moving = true; h.speed = sp; Game.put(X, Z, Math.abs(h.dx) > Math.abs(h.dz) * .9 ? (h.dx > 0 ? 'right' : 'left') : h.dz > 0 ? 'down' : 'up'); Game.enter(); arrived();
}
function arrived() {
  const S = Game.save, p = pickups.find(q => !S.got[q.key] && Math.hypot(q.x + .5 - pl.X, q.y + .5 - pl.Z) < .75);
  if (p) { const n = p.n + (playing('smerz') && Math.random() < .5 ? 1 : 0); S.got[p.key] = 1; S.bag[p.item] += n; Sound.fx('item'); Life.feed(`Found ${n > 1 ? n : 'a'} ${ITEMS[p.item].n}${n > 1 ? 's' : ''}!${n > p.n ? ' One more than it should hold.' : ''}`); }
  if (Game.script || Life.duel || Life.heat > 0 || S.party.length < 2 || Life.lit(pl.X, pl.Z, 5.5)) return; for (const n of npcs) if (n.trainer && !S.beaten[n.key]) { const d = Math.hypot(n.X - pl.X, n.Z - pl.Z); if (n.wait && d > 9) n.wait = false; if (!n.wait && d < 3.9 && S.party.some(m => m.hp > 0)) { challenge(n); return; } }
}
/** What the action key would do here: {label, go}. */
function nearby() {
  let best = null, bd = 1.55; const S = Game.save, look = (x, z, label, go, bias = 0) => { const d = Math.hypot(x - pl.X, z - pl.Z) + bias; if (d < bd) { bd = d; best = { label, go, x, z }; } };
  if (!Life.duel) for (const n of npcs) look(n.X, n.Z, `Talk to ${n.name}`, () => talk(n), -.25);
  for (let y = pl.y - 2; y <= pl.y + 2; y++) for (let x = pl.x - 2; x <= pl.x + 2; x++) { const th = inside(x, y) && things.get(at(x, y)); if (th) look(x + .5, y + .5, th.type === 'camp' ? 'Rest' : 'Look', () => Game.run(examine, th)); }
  if (!best && Life.heat <= 0) for (const u of Life.mine()) look(u.x, u.z, `Pet ${u.D.n}`, () => pet(u), .2); return best;
}
function quickTonic() { const S = Game.save, hurt = S.party.filter(m => m.hp > 0 && m.hp < maxHp(m) * .8).sort((a, b) => a.hp / maxHp(a) - b.hp / maxHp(b))[0]; if (!S.bag.tonic) { Sound.fx('no'); return Life.feed('No tonics left.'); } if (!hurt) { Sound.fx('no'); return Life.feed('Nobody needs a tonic.'); } S.bag.tonic--; hurt.hp = Math.min(maxHp(hurt), hurt.hp + 40); Sound.fx('heal'); const u = Life.unitOf(hurt); if (u) { Life.burst(u.x, u.z, 'star', 10); Life.say(u.x, u.z, '+40', '#a8f088', u.tall); } Life.feed(`${DEX[hurt.sp].n} drank a tonic.`); }
function aim(u) { const h = Life.hero, near = Life.units.filter(q => q.team !== 'mine' && !q.hidden && !q.bell && dist(q, h) < 9).sort((a, b) => dist(a, h) - dist(b, h)); if (u === undefined) u = near[(near.indexOf(Life.focus) + 1) % near.length]; if (!u) { Life.focus = null; return; } Life.focus = Life.focus === u ? null : u; Sound.fx('move'); if (Life.focus && !Life.mine().length) Life.feed('Let somebody out first: press 1 to 4, or tap their picture.'); }
function pet(u) { u.pop = .45; u.face = pl.X > u.x; u.go = null; u.t = 2; for (let i = 0; i < 3; i++) Life.burst(u.x, u.z, 'heart', 2, u.tall); Sound.fx('join'); Life.feed(PAL_LINES[u.m.sp] || pickOf([`${u.D.n} leans into it.`, `${u.D.n} closes its eyes.`, `${u.D.n} would like that again, please.`])); }

// ---------- Rivals, Wardens and villagers ----------
function strollers(dt) { // people stretch their legs near home
  for (const n of npcs) { if (n.trainer || n.warden || n.busy || TALK[n.key]) continue; if (Math.hypot(n.X - pl.X, n.Z - pl.Z) > 16) continue; n.t = (n.t ?? Math.random() * 4) - dt; if (!n.go) { n.walking = false; if (n.t <= 0) { const a = Math.random() * 6.3, x = n.home[0] + Math.cos(a) * 1.8, z = n.home[1] + Math.sin(a) * 1.6; if (standable(x, z) && standable(x - .3, z) && standable(x + .3, z)) { n.go = [x, z]; n.t = 3; } else n.t = .5; } continue; }
    const dx = n.go[0] - n.X, dz = n.go[1] - n.Z, d = Math.hypot(dx, dz), s = 1.1 * dt; if (d < .05 || n.t <= 0 || Math.hypot(n.X + dx / d * .5 - pl.X, n.Z + dz / d * .5 - pl.Z) < .6 || !standable(n.X + dx / d * .35, n.Z + dz / d * .35)) { n.go = null; n.t = 1.5 + Math.random() * 5; continue; } n.walking = true; moveNpc(n, n.X + dx / d * s, n.Z + dz / d * s); n.dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : dz > 0 ? 'down' : 'up'; }
}
const moveNpc = (n, X, Z) => Object.assign(n, { X, Z, x: Math.floor(X), y: Math.floor(Z), px: (X - .5) * T, py: (Z - .5) * T });
const faceMe = n => { const dx = pl.X - n.X, dz = pl.Z - n.Z; n.dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : dz > 0 ? 'down' : 'up'; n.go = null; n.walking = false; n.t = 3; };
const lv0 = () => 2 * sigils(), wildLv = () => Math.max(2, 3 + lv0() + rnd(3) - 1);
function talk(n) { faceMe(n); Sound.fx('blip'); if (n.warden) return wardenTalk(n); if (n.trainer && !Game.save.beaten[n.key]) return challenge(n); return Game.run(async () => { if (n.trainer) await UI.say(n.line[2], { name: n.name }); else if (n.text) await UI.say(n.text, { name: n.name }); else await TALK[n.key](n); }); }
async function challenge(n) {
  if (Life.duel) return; n.wait = true; const id = n.trainer, L = 3 + lv0(), pool = FAUNA[id].filter(k => RAR(k).worth < 1.5), main = RAR(BIOMES[id].sp).worth < 2 ? BIOMES[id].sp : pool[n.key.length % pool.length];
  const ok = await Game.run(async () => { n.alert = 1; faceMe(n); Sound.fx('alert'); await wait(500); n.alert = 0; n.walking = true; const x0 = n.X, z0 = n.Z, dx = pl.X - x0, dz = pl.Z - z0, d = Math.hypot(dx, dz), go = Math.max(0, d - 2.3) / (d || 1); if (go > 0) await Fx.tween(go * d * 260, p => { const X = x0 + dx * go * p, Z = z0 + dz * go * p; if (standable(X, Z)) moveNpc(n, X, Z); }); n.walking = false; await UI.say(n.line[1], { name: n.name }); if (!Game.save.party.some(m => m.hp > 0)) { await UI.say('Oh. You have nobody left standing. Rest first, then come back.', { name: n.name }); return false; } return true; }); if (!ok) return;
  const r = await Life.startDuel({ npc: n, mons: [newMon(pool[n.key.length % pool.length], L), ...(sigils() ? [newMon(pool[(n.key.length + 1) % pool.length], L)] : []), newMon(main, L + 1)], size: 2 });
  await Game.run(async () => { if (r === 'win') { Game.save.beaten[n.key] = 1; await UI.say(n.line[2], { name: n.name }); await prize(40 + lv0() * 8, n.name); } else await UI.say(r === 'left' ? 'Hey! Where are you going? I was winning!' : 'Good effort! Rest up, and find me again.', { name: n.name }); });
}
async function prize(g0, name) { const { g, item } = lucky(g0); Game.save.money += g; Sound.fx('item'); await UI.say(`${name} handed over ${g} buttons.${g > g0 ? ' Twice the usual. Lucky!' : ''}${item ? ` And a ${ITEMS[item].n}, for luck.` : ''}`); if (item) Game.save.bag[item]++; }
async function wardenTalk(n) {
  const S = Game.save, id = n.warden, B = BIOMES[id]; if (S.sigils[id]) return Game.run(() => UI.say(`The ${B.sig} suits you. ${B.f}`, { name: n.name }));
  const ok = await Game.run(async () => { await UI.say(B.wl, { name: n.name }); if (!S.party.some(m => m.hp > 0)) { await UI.say('But not like this. Your creatures can barely stand.', { name: n.name }); return false; } return UI.ask(`Challenge ${n.name} for the ${B.sig}?`, 'Challenge', 'Not yet'); }); if (!ok) return;
  const L = 5 + lv0(), wild = FAUNA[id].filter(k => k !== B.sp && DEX[k].rar !== 'legendary'), boss = newMon(B.sp, L + 2); boss.alpha = 1; boss.tough = 2; boss.hp = maxHp(boss); const r = await Life.startDuel({ npc: n, mons: [newMon(wild[0], L), newMon(wild[1 % wild.length], L), ...(sigils() > 1 ? [newMon(wild[2 % wild.length], L + 1)] : []), ...(sigils() > 5 ? [newMon(wild[3 % wild.length], L + 1)] : []), boss], size: sigils() > 3 ? 3 : 2 });
  await Game.run(async () => { if (r !== 'win') return UI.say(r === 'left' ? 'You may leave. The sigil stays.' : 'You have the heart for it. Come back with the legs for it.', { name: n.name }); await UI.say(B.wd, { name: n.name }); S.sigils[id] = 1; S.bag.bell += 3; Sound.fx('sigil'); await UI.say(`You received the ${B.sig} and three Friend Bells! ${sigils()} of 14 stones are lit.`); await prize(120 + lv0() * 14, n.name); if (sigils() === 14) await UI.say('Far away in Crossing Green, something hums. All fourteen stones are awake.'); });
}
const TALK = {
  async prof(n) {
    const S = Game.save, name = n.name; if (S.hero && !S.met) { S.met = 1; S.bag.bell += 3; S.bag.tonic += 2; await UI.say(`${HEROES[S.hero].n}! All the way from ${BIOMES[HEROES[S.hero].home].n}, and still in one piece. Splendid.`, { name }); Sound.fx('item'); await UI.say('Here, for the road: three more Friend Bells and two tonics. The stones are just south-east of the fountain.', { name }); return; }
    const s = sigils(), c = Object.keys(S.caught).length; await UI.say(c === ALL.length ? `All ${ALL.length} kinds! I have run out of pages. I have never run out of pages.` : `${c} of ${ALL.length} kinds in your Field Guide, and ${s} of 14 sigils. The common ones are everywhere. The legendary one? People argue about whether it is there at all.`, { name });
  },
  async shop(n) {
    const S = Game.save, name = n.name; await UI.say('Buttons for bits and bobs! What do you need?', { name }); let at0 = 0;
    for (;;) { const ks = Object.keys(ITEMS), i = await UI.pick({ title: `The Button Counter <span class="coin">${S.money} buttons</span>`, start: at0, items: ks.map(k => ({ html: `<span class="grow"><strong>${ITEMS[k].n}</strong><span class="small">You have ${S.bag[k]}</span></span><b>${priceOf(k) < ITEMS[k].cost ? `<s>${ITEMS[k].cost}</s> ` : ''}${priceOf(k)}</b>`, off: S.money < priceOf(k) })), note: i => ITEMS[ks[i]].d }); if (i < 0) break; at0 = i; S.money -= priceOf(ks[i]); S.bag[ks[i]]++; Sound.fx('item'); }
    await UI.say('Mind how you go!', { name });
  },
  async lodge(n) { healAll(); Sound.fx('heal'); await UI.say(pickOf(['Sit, sit. There. Everyone is rested, you included.', 'Two creatures that suit each other are worth more than one that suits nobody. Mix your types.', 'The ones in your pack sleep. Swap them into your team from the menu, any time you like.']), { name: n.name }); },
  async kid(n) { await UI.say(Game.save.champ ? 'You are on the big poster now! I drew the hat wrong, sorry.' : pickOf(['See a red circle on the ground? Get out of the red circle!', 'If you point at a wild one first, your friends are careful with it. Then you can throw a bell!', 'Things hide in the tall grass. If it rustles, it is not the wind.', 'Wild ones do not like lantern light. I do. I like it very much.']), { name: n.name }); },
  async champ(n) {
    const S = Game.save, name = n.name; if (sigils() < 14) return UI.say(sigils() ? `${sigils()} lit, ${14 - sigils()} dark. I have waited nine years for somebody to finish the ring. I can wait a little longer.` : 'Fourteen stones, one for every land. Win a land\'s sigil and its stone wakes up. Light them all and I will give you the best bout of your life.', { name });
    await UI.say(S.champ ? 'Again? Oh, good. I was hoping.' : 'Every stone awake. Listen to them! I promised you a bout.', { name }); if (!await UI.ask('Face Ondine, keeper of the ring?', 'Begin', 'Not yet')) return; finale(n);
  },
};
async function finale(n) { const L = clamp(Math.round(Game.save.party.reduce((a, m) => a + m.lv, 0) / Game.save.party.length) - 4, 30, 38), mk = (k, a) => { const m = newMon(k, L + (a ? 1 : -1)); if (a) { m.alpha = 1; m.tough = 1.25; m.hp = maxHp(m); } return m; }; const r = await Life.startDuel({ npc: n, size: 3, mons: [mk('clawnival'), mk('tomewing'), mk('grumbeard'), mk('quereel'), mk('bloomonitor'), mk('regalion', 1), mk('verdrake', 1)] }); await Game.run(async () => { if (r !== 'win') return UI.say('Close! Closer than anybody has come. Again, whenever you like.', { name: n.name }); Game.save.champ++; Sound.fx('sigil'); await UI.say('Ha! There it is. Nine years, and worth every one. The ring is yours to keep now. Mostly that means sweeping.', { name: n.name }); await prize(2000, n.name); await ending(); }); }
async function examine(th) {
  const S = Game.save; if (th.type === 'say') await UI.say(th.text); if (th.type === 'stone') { const b = HOME[th.sp]; await UI.say(S.sigils[b] ? `The ${BIOMES[b].sig} stone. It is warm.` : `A dark stone, carved with the name ${BIOMES[b].n}.`); }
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
    const i = await UI.pick({ title: 'Choose your character', cols: 4, cls: 'exiles', start: s, tapTwice: true, items: ks.map(k => ({ html: `<strong>${HEROES[k].n}</strong>` })), note: i => { const h = HEROES[ks[i]], B = BIOMES[h.home]; Game.preview = ks[i]; return `<span class="row"><b class="nm">${h.n}</b><span>${h.role}</span></span><span>${h.d}</span><span class="pas"><b>${h.p[0]}</b> ${h.p[1]}</span><span class="small">${face(B.sp)}<span>${B.n}, ${h.at}<br>with ${DEX[B.sp].n} ${chip(DEX[B.sp].t)}</span></span>`; } });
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
  const h = HEROES[k], sp = BIOMES[h.home].sp, S = Game.save = { ...blank(), started: true, hero: k, first: sp, rest: h.home, map: 2 }; S.camps.hub = S.camps[h.home] = 1; S.seen[sp] = S.caught[sp] = 1; S.party.push(newMon(sp, 5)); healAll();
  dress(); const [x, y] = centre(h.home); Game.place(x - 1, y + 1, 'down'); Game.store();
}
async function intro() {
  const S = Game.save, h = HEROES[S.hero], B = BIOMES[h.home], sp = DEX[B.sp].n, name = 'Letter from Prof. Fieldwick', [x, y] = regionPos(h.home); await wait(500);
  await UI.say(`Dear ${h.n}, by now you will have noticed the ${sp} beside you. It has made up its mind about you, and will stand between you and anything with teeth.`, { name });
  await UI.say('Fourteen lands surround Crossing Green, each with its own creatures. Some run from you, some do not. Wear one out and throw it a Friend Bell, and it may come along.', { name });
  await UI.say('Each land has a Warden, too. Win a Warden\'s sigil and one of our old stones lights up. Nobody has lit all fourteen in my lifetime.', { name });
  await UI.say(`Start with ${B.w}, right there in ${B.n}, or wander first: ${BIOMES[WORLD[y][x ? x - 1 : 1]].n} lies to the ${x ? 'west' : 'east'}, and ${BIOMES[WORLD[1][x]].n} to the ${y ? 'north' : 'south'}.`, { name });
  await UI.say('I have packed eight Friend Bells and some tonic. Come and find me in the middle of the map. I will be the one in the garden.', { name });
}
async function ending() {
  const p = el('div', 'panel full ending', `<h2>The ring is lit</h2><div class="parade">${ORDER.map(k => face(k)).join('')}</div><p>Fourteen lands, fourteen stones, and one traveller with very tired boots. The wilds are still out there, and Ondine will always want another bout.</p>`); $('#ui').append(p); await UI.say('Thank you for playing Oddlings.'); p.remove();
}

// ---------- Menus ----------
const partyCols = () => innerWidth < 560 ? 1 : 2;
const pickMon = (title, okay) => { const P = Game.save.party; return UI.pick({ title, cols: partyCols(), cls: 'full', start: Math.max(0, P.findIndex(okay)), items: P.map(m => ({ html: monRow(m), off: !okay(m) })) }); };
async function mainMenu() {
  Sound.fx('ok'); let at0 = 0;
  for (;;) {
    const opts = [['Creatures', packMenu], ['Bag', bagMenu], ['Map', mapMenu], ['Field Guide', guideMenu], ['Types', typeMenu], ['Controls', helpMenu], [Game.muted ? 'Sound: off' : 'Sound: on', () => Game.toggleSound()], ['Save and close', null]];
    const H = HEROES[Game.save.hero], i = await UI.pick({ title: 'Menu', cls: 'side', start: at0, items: opts.map(o => ({ html: o[0] })), foot: `${sigils()} / 14 sigils, ${Object.keys(Game.save.caught).length} / ${ALL.length} kinds${H ? `<br><strong>${H.p[0]}</strong><br>${H.p[1]}` : ''}` }); if (i < 0) return; if (!opts[i][1]) { Game.store(); UI.toast('Saved'); return; } at0 = i; if (await opts[i][1]() === 'leave') return;
  }
}
async function packMenu() { // the four you walk with, then everyone resting in the pack
  const S = Game.save; let s = 0; for (;;) {
    const all = [...S.party, ...S.box], i = await UI.pick({ title: `Creatures <span class="coin">${S.party.length} / ${TEAM} in your team</span>`, cols: partyCols(), cls: 'full pack', start: s, items: all.map((m, i) => ({ html: monRow(m), cls: i < S.party.length ? 'team' : '' })) }); if (i < 0) return; s = i; const m = all[i], D = DEX[m.sp], inTeam = i < S.party.length, u = Life.unitOf(m);
    const acts = inTeam ? [[u ? 'Call back' : 'Let out', () => { if (u) Life.recall(u); else Life.summon(m); }, m.hp <= 0], ['Make first', () => reorder(() => S.party.unshift(...S.party.splice(i, 1))), i === 0], ['Rest in pack', () => { if (u) Life.recall(u); reorder(() => S.box.unshift(...S.party.splice(i, 1))); }, S.party.length < 2]] : [['Join the team', async () => { if (S.party.length < TEAM) reorder(() => S.party.push(...S.box.splice(i - S.party.length, 1))); else { const j = await pickMon('Swap with whom?', () => true); if (j >= 0) { const v = Life.unitOf(S.party[j]); if (v) Life.recall(v); reorder(() => { const k = i - S.party.length; [S.box[k], S.party[j]] = [S.party[j], S.box[k]]; }); } } }], ['Set free for good', async () => { if (await UI.ask(`Say goodbye to ${D.n}? It will go back to ${BIOMES[D.home].n}.`, 'Goodbye', 'Keep it')) S.box.splice(i - S.party.length, 1); }]];
    const j = await UI.pick({ title: `${m.alpha ? 'Alpha ' : ''}${D.n} <span class="coin">Lv ${m.lv}</span>`, cls: 'full detail', cols: acts.length, items: acts.map(a => ({ html: a[0], off: a[2] })), foot: `<div class="sheet">${face(m.sp, 'big')}<div>${chip(D.t)} ${rchip(m.sp)}<p>${D.d}</p><p class="stats">Health <b>${m.hp | 0}/${maxHp(m)}</b> Might <b>${stat(m, 1)}</b> Guard <b>${stat(m, 2)}</b> Speed <b>${stat(m, 3)}</b> Next level <b>${xpNeed(m.lv) - m.xp}</b></p></div></div><div class="mlist">${D.m.map((id, k) => m.lv >= LEARN[k] ? `<div>${moveRow(id)}<small>${MOVES[id][5]}</small></div>` : `<div class="dim">New move at level ${LEARN[k]}</div>`).join('')}</div>` }); if (j >= 0) await acts[j][1]();
  }
}
async function bagMenu() { const S = Game.save; for (;;) { const ks = Object.keys(ITEMS).filter(k => S.bag[k] > 0); if (!ks.length) { UI.toast('Your bag is empty'); return; } const i = await UI.pick({ title: `Bag <span class="coin">${S.money} buttons</span>`, items: ks.map(k => ({ html: `<strong>${ITEMS[k].n}</strong><b>x${S.bag[k]}</b>`, off: k === 'bell' })), note: i => ITEMS[ks[i]].d }); if (i < 0) return; const k = ks[i], I = ITEMS[k], j = await pickMon(`Give ${I.n} to`, m => I.wake ? m.hp <= 0 : m.hp > 0 && m.hp < maxHp(m)); if (j < 0) continue; const m = S.party[j]; S.bag[k]--; m.hp = I.wake ? Math.ceil(maxHp(m) / 2) : Math.min(maxHp(m), m.hp + I.heal); Sound.fx('heal'); UI.toast(`${DEX[m.sp].n} ${I.wake ? 'is awake again' : 'perked up'}!`); } }
const WHERE = { land: 'Walks about in the open', water: 'Lives in the water', air: 'Seen on the wing', grass: 'Hides in tall grass' }, TEMPER = { calm: 'runs from trouble', wary: 'fights back if bothered', wild: 'attacks on sight' };
async function guideMenu() {
  const S = Game.save; let s = 0; for (;;) { const i = await UI.pick({ title: `Field Guide <span class="coin">${Object.keys(S.caught).length} / ${ALL.length}</span>`, cols: innerWidth < 560 ? 4 : 7, cls: 'full dex', start: s, items: ALL.map(k => ({ html: `${face(k, 'big ' + (S.seen[k] ? '' : 'hidden'))}<strong>${S.seen[k] ? DEX[k].n : '?'}</strong>`, style: `--r:${RAR(k).c}`, cls: 'rar ' + (S.caught[k] ? 'got' : '') })), note: i => { const k = ALL[i], D = DEX[k], B = BIOMES[D.home].n; const far = D.roam.map(b => BIOMES[b].n); return S.seen[k] ? `${rchip(k)} ${chip(D.t)} ${S.caught[k] ? D.d + ' ' : ''}${WHERE[D.hab]}, and usually ${TEMPER[D.mood]}. Home: ${B}.${S.caught[k] ? ` Also seen in ${far.join(', ')}.` : ''}` : `${rchip(k)} Not met yet. Home: ${B}.`; } }); if (i < 0) return; s = i; }
}
async function mapMenu() {
  const S = Game.save, ids = WORLD.flat(), here = ids.indexOf(Game.region), stuck = Life.heat > 0;
  const i = await UI.pick({ title: 'Map', cols: 5, cls: 'full map', start: here, items: ids.map((id, n) => { const B = BIOMES[id], open = (S.camps[id] || id === 'hub') && !stuck; return { html: `${B.sp ? face(B.sp, S.seen[B.sp] ? '' : 'hidden') : '<span class="face town"></span>'}<span class="nm">${B.n}</span>${S.sigils[id] ? '<i class="sig"></i>' : ''}${n === here ? '<i class="you"></i>' : ''}`, style: `--a:${B.g[0]};--b:${B.g[1]};--d:${B.p[0]}`, off: !open, cls: open ? '' : 'far' }; }), note: i => { const id = ids[i], B = BIOMES[id], n = FAUNA[id]; return `<strong>${B.n}.</strong> ${S.sigils[id] ? B.sig + ' won. ' : B.w ? 'Warden ' + B.w + '. ' : ''}${n.filter(k => S.caught[k]).length} of ${n.length} kinds befriended. ${stuck ? 'Not while you are being chased!' : S.camps[id] || id === 'hub' ? 'Select to travel here.' : 'Rest at its lantern to travel here.'}`; } });
  if (i < 0) return; Sound.fx('enter'); await Fx.close(); goTo(ids[i]); Fx.open(); return 'leave';
}
const typeMenu = () => UI.pick({ title: 'Types', cls: 'full', items: [{ html: 'Close' }], foot: `<div class="types">${Object.keys(TYPES).filter(t => TYPES[t].beats.length).map(t => `<div>${chip(t)}<span>strong against</span>${TYPES[t].beats.map(chip).join('')}</div>`).join('')}</div><p>Strong moves do double, shown in gold. Moves do half against a type that beats them, shown in grey. Plain moves are always even.</p>` });
const helpMenu = () => { const t = matchMedia('(pointer:coarse)').matches; return UI.pick({ title: 'How to play', cls: 'full', items: [{ html: 'Got it' }], foot: `<ul class="help"><li><b>Move</b> ${t ? 'with the stick. Push it all the way to run.' : 'with WASD or the arrows. Hold Shift to run.'}</li><li><b>Let creatures out</b> or call them back: ${t ? 'tap their pictures' : 'keys 1 to 4, or Q for everyone'}. They roam beside you and defend you by themselves.</li><li><b>Dodge</b> with ${t ? 'A' : 'Space'}. Red circles on the ground are about to hurt.</li><li><b>Catch:</b> ${t ? 'tap' : 'click, or press C, on'} a wild creature to point it out. Your team wears it down and then holds back. When a bell appears over it, throw yours with ${t ? 'B' : 'F'}.</li><li><b>Tonic</b> for whoever is hurt most: ${t ? 'tap the bottle' : 'R'}. ${t ? 'A also talks' : 'E talks'}, rests at lanterns and pets your creatures.</li><li>Some creatures run, some only fight back, and some attack on sight. Rustling grass means one is waiting. Lantern light keeps them away.</li><li>Wardens hold the sigils. Win all fourteen, in any order.</li></ul>` }); };

// ---------- Title ----------
async function title(saved) {
  Game.mode = 'title'; document.body.classList.add('titling'); const t = $('#title'); t.hidden = false;
  for (;;) {
    const i = await UI.pick({ cancel: false, cls: 'start', items: [...(saved ? [{ html: 'Continue' }] : []), { html: 'New journey' }, { html: 'How to play' }] }), c = saved ? i : i + 1; if (c === 2) { await helpMenu(); continue; }
    if (c === 1 && saved && !await UI.ask('Start over? Your saved journey will be replaced.', 'Start over', 'Keep it')) continue; const hero = c === 1 ? await chooseHero() : ''; if (hero === null) continue;
    await Fx.close(); t.hidden = true; Game.preview = ''; document.body.classList.remove('titling'); Game.mode = 'world'; Game.region = '';
    if (c === 0) { Game.save = saved; dress(); if (saved.map === 2 && standable(saved.x + .5, saved.y + .5)) Game.place(saved.x, saved.y, saved.dir); else { saved.map = 2; goTo(saved.rest); } Fx.open(); } else { beginAs(hero); Fx.open(); Game.run(intro); } return;
  }
}
const TITLE_ROW = ['umbrasol', 'bowlerfin', 'regalion', 'shagroot', 'clawnival', 'grumbeard', 'baristowl', 'bloomonitor', 'tinwick', 'bubbird', 'tomewing', 'quereel'];
function drawTitle(x, W, H, t, dt) {
  if (Game.preview) { document.body.style.setProperty('--land', '#2c2c44'); document.body.style.setProperty('--land2', '#26263c'); return drawExiles(x, W, H, t, dt); }
  const ids = WORLD.flat().filter(k => k !== 'hub'), id = ids[(t / 7 | 0) % ids.length]; drawArena(x, W, H, id, Math.round(H * .42), t);
  document.body.style.setProperty('--land', BIOMES[id].g[0]); document.body.style.setProperty('--land2', BIOMES[id].g[1]);
  const gap = 84, span = gap * TITLE_ROW.length, y = Math.round(H * .76); TITLE_ROW.forEach((k, i) => { const X = ((i * gap + t * 20) % span) - 70, D = DEX[k], fl = D.fly || D.swim, left = ['bowlerfin', 'bubbird', 'quereel'].includes(k); if (X > W + 60) return; shadow(x, X, y, SPR[k].width * .34); drawCreature(x, k, X, y + 1 - (fl ? 8 + Math.sin(t * 2.5 + i) * 3 : Math.abs(Math.sin(t * 6 + i)) * 3), left); });
  drawMotes(x, W, H, BIOMES[id].fx, t, dt);
}

// ---------- On-screen display ----------
const hudWas = {};
const put = (k, e, html) => { if (hudWas[k] !== html) { hudWas[k] = html; e.innerHTML = html; } };
function hud() {
  const on = Game.mode === 'world', S = Game.save, h = Life.hero; $('#hud').hidden = !on; if (!on) return; const mx = Life.maxHero(), f = h.hp / mx;
  put('vital', $('#vital'), `<b>${HEROES[S.hero]?.n || 'You'}</b><span class="bar"><i class="${f > .5 ? '' : f > .25 ? 'mid' : 'low'}" style="width:${Math.round(f * 100)}%"></i></span>`);
  S.party.forEach((m, i) => { const b = $('#team').children[i] || $('#team').appendChild(el('button')), u = Life.unitOf(m), q = m.hp / maxHp(m); b.onclick ||= () => { Sound.start(); if (!UI.busy()) Life.toggle(i); }; b.className = (u ? 'out' : '') + (m.hp <= 0 ? ' gone' : ''); b.setAttribute('aria-label', `${DEX[m.sp].n}, ${u ? 'out. Call back' : 'let out'}`); put('t' + i, b, `${face(m.sp)}<kbd>${i + 1}</kbd><em>${m.lv}</em><span class="bar"><i class="${q > .5 ? '' : q > .25 ? 'mid' : 'low'}" style="width:${Math.round(q * 50) * 2}%"></i></span>`); }); while ($('#team').children.length > S.party.length) { delete hudWas['t' + ($('#team').children.length - 1)]; $('#team').lastChild.remove(); }
  const t = Life.target(); $('#tBell').classList.toggle('ready', !!t && S.bag.bell > 0); put('bell', $('#tBell'), `<i class="ic bell"></i><em>${S.bag.bell}</em><kbd>F</kbd>`); put('tonic', $('#tTonic'), `<i class="ic tonic"></i><em>${S.bag.tonic}</em><kbd>R</kbd>`);
  const th = !Game.script && !UI.busy() && Life.heat <= 0 ? nearby() : null, p = $('#prompt'); p.hidden = !th; if (th) put('prompt', p, `<kbd>${matchMedia('(pointer:coarse)').matches ? 'A' : 'E'}</kbd> ${th.label}`); $('#menuBtn').hidden = !!Game.script;
}

// ---------- Main loop ----------
let last = 0, clock = 0, saveT = 0, slow = 0, fighting = false; // slow: if frames run long, draw the 3D layer at a lower resolution
function pace(ms) { if (document.hidden || ms > 400) return; slow = clamp(slow + (ms > 30 ? 1 : -1.5), 0, 60); if (slow === 60 && Game.cap > .75) { Game.cap = Math.max(.75, Math.min(Game.cap, Game.Q) * .7); slow = 0; } }
/** Advance the world by dt. Kept apart from drawing so tests can run it at full speed. */
function simulate(dt) {
  const hush = !!Game.script || UI.busy(); movePlayer(dt); Life.update(dt, hush); if (!hush) strollers(dt);
  const f = Life.heat > 0; if (f !== fighting && !hush) { fighting = f; Sound.play(f ? (Life.duel?.npc.warden || Life.duel?.npc.key === 'champ' ? 'warden' : 'battle') : Game.region); } tips();
}
function tips() { const S = Game.save, one = (k, s) => { if (S.tips && !S.tips[k]) { S.tips[k] = 1; Life.feed(s, 9); } }, touch = matchMedia('(pointer:coarse)').matches; if (Life.units.some(u => u.team === 'wild' && u.state === 'fight')) one('fight', `Your creatures will defend you. Keep clear of red circles, and dodge with ${touch ? 'A' : 'Space'}.`); if (Life.target()) one('catch', `It is worn out! Throw a Friend Bell with ${touch ? 'B' : 'F'}.`); }
function frame(now) {
  pace(now - last); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt; const { W, H, Q } = Game; cx2.setTransform(Q, 0, 0, Q, 0, 0); cx2.imageSmoothingEnabled = false; Fx.tick(dt);
  if (Game.mode === 'world') { simulate(dt); drawWorld(cx2, W, H, pl, clock, dt, Game.save); if ((saveT += dt) > 8 && !Game.script) { saveT = 0; Game.store(); } } else drawTitle(cx2, W, H, clock, dt); hud();
  if (Fx.wipe > 0) { cx2.fillStyle = INK; for (let i = 0; i < 8; i++) { const w = Math.ceil(W * Fx.wipe); cx2.fillRect(i % 2 ? W - w : 0, Math.floor(i * H / 8), w, Math.ceil(H / 8)); } } requestAnimationFrame(frame);
}
function pointAt(e) { // click or tap a creature to point it out; tap your own to pet it
  if (Game.mode !== 'world' || Game.script || UI.busy() || !Game.over) return; const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / Game.unit, y = (e.clientY - r.top) / Game.unit; let best = null, bd = 1e9;
  for (const u of Life.units) { if (u.hidden || dist(u, Life.hero) > 13) continue; Game.over(u.x, u.tall * .45 + (u.flying ? .75 : 0), u.z, (a, b) => { const d = Math.hypot(a - x, b - y); if (d < Math.max(18, u.tall * 15) && d < bd) { bd = d; best = u; } }); } if (best) { if (best.team === 'mine') pet(best); else aim(best); } else Life.focus = null;
}
async function boot(data) {
  try { Game.muted = !!localStorage.getItem(KEY + '-mute'); Sound.mute(Game.muted); } catch {}
  await Promise.all([loadSprites(), ATLAS_IMG.decode().catch(() => {}), R3.ok && R3.load(), document.fonts.load('16px Jersey').catch(() => {}), document.fonts.load('600 16px Pixelify').catch(() => {})]); buildArt(); genWorld();
  const saved0 = Game.load(), first = [[2, 1], saved0 && [Math.floor(saved0.x / RW), Math.floor(saved0.y / RH)], [0, 0], [4, 0], [0, 2], [4, 2]].filter(Boolean);
  for (let i = 0; i < first.length; i++) { groundOf(...first[i]); $('#loading i').style.width = (i + 1) / first.length * 100 + '%'; await new Promise(r => setTimeout(r)); }
  const rest = WORLD.flatMap((r, y) => r.map((_, x) => [x, y])), more = () => { const q = rest.shift(); if (!q) return; groundOf(...q); setTimeout(more, 120); }; setTimeout(more, 400); // paint the rest while the title shows
  $('#loading').remove(); bindPad(); resize(); new ResizeObserver(resize).observe($('#stage')); cv.onpointerdown = pointAt;
  for (const [id, a] of [['#menuBtn', 'menu'], ['#tBell', 'bell'], ['#tTonic', 'tonic'], ['#prompt', 'act']]) $(id).onclick = () => { Sound.start(); if (!UI.busy()) Game.act(a); };
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => Sound.start(), { once: true });
  addEventListener('pagehide', () => Game.store()); Sound.play('meadow'); requestAnimationFrame(frame); title(Game.load() || (data?.save?.started && data.save.party?.length ? tidy(data.save) : null));
}
window.claude?.hot?.snapshot?.(() => ({ save: Game.save }));
if (window.claude?.hot?.ready) window.claude.hot.ready(d => boot(d)); else boot();
