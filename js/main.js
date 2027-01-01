'use strict';
const KEY = 'oddlings-save-1';
const blank = () => ({ v: 1, x: 0, y: 0, dir: 'up', party: [], box: [], bag: { bell: 5, tonic: 3, feast: 0, tea: 1 }, money: 150, sigils: {}, beaten: {}, got: {}, seen: {}, caught: {}, camps: {}, rest: 'hub', champ: 0, started: false });
const pl = { x: 0, y: 0, px: 0, py: 0, tx: -1, ty: -1, dir: 'down', moving: false, walk: 0 };
const sigils = () => Object.keys(Game.save.sigils).length;

const Game = {
  save: blank(), mode: 'title', W: 360, H: 240, unit: 1, Q: 1, cap: 4, dusk: 0, fresh: true, script: 0, region: '', muted: false,
  store() { const s = this.save; if (!s.started) return; s.x = pl.x; s.y = pl.y; s.dir = pl.dir; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} },
  load() { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 && s.started && s.party.length ? { ...blank(), ...s } : null; } catch { return null; } },
  toggleSound() { this.muted = !this.muted; Sound.mute(this.muted); try { localStorage.setItem(KEY + '-mute', this.muted ? '1' : ''); } catch {} UI.toast(this.muted ? 'Sound off' : 'Sound on'); },
  press(k) { if (this.mode !== 'world' || this.script || pl.moving) return; if (k === 'a') this.run(interact); if (k === 'b' && !matchMedia('(pointer:coarse)').matches) this.run(mainMenu); },
  async run(fn, ...a) { if (this.script) return; this.script++; try { await fn(...a); } finally { this.script--; if (this.mode === 'world' && !this.script) this.store(); } },
  place(x, y, dir = 'down') { Object.assign(pl, { x, y, px: x * T, py: y * T, tx: -1, ty: -1, dir, face: dir, moving: false }); stockRoamers(pl, true); this.fresh = true; this.enter(); pal.snap(pl); },
  enter() { const id = regionAt(pl.x, pl.y); if (id === this.region) return; const first = this.region; this.region = id; document.body.style.setProperty('--land', BIOMES[id].g[0]); document.body.style.setProperty('--land2', BIOMES[id].g[1]); Sound.play(id); if (this.mode === 'world') UI.toast(`<strong>${BIOMES[id].n}</strong>${BIOMES[id].sp ? `<span>Home of ${this.save.seen[BIOMES[id].sp] ? DEX[BIOMES[id].sp].n : 'something unseen'}</span>` : ''}`); return first; },
};

// ---------- Screen: whole-number pixel scaling, view size flexes to fit ----------
const cv = $('#screen'), cx2 = cv.getContext('2d');
function resize() {
  const dpr = window.devicePixelRatio || 1, host = $('#stage').getBoundingClientRect(), aw = host.width * dpr, ah = host.height * dpr;
  let s = Math.max(1, Math.min(Math.floor(aw / 340), Math.floor(ah / 236))); if (aw / s < 300 || ah / s < 200) s = Math.max(.5, Math.min(aw / 320, ah / 220));
  Game.W = Math.min(520, Math.floor(aw / s / 2) * 2); Game.H = Math.min(380, Math.floor(ah / s / 2) * 2); Game.unit = s / dpr; Game.Q = s >= 1 ? Math.min(4, s) : 1;
  cv.width = Math.round(Game.W * Game.Q); cv.height = Math.round(Game.H * Game.Q); const w = Game.W * s / dpr, h = Game.H * s / dpr;
  $('#frame').style.width = w + 'px'; $('#frame').style.height = h + 'px'; $('#frame').style.setProperty('--f', clamp(Math.min(11.5 * s / dpr, w / 24, h / 25), 16, 34) + 'px'); cx2.imageSmoothingEnabled = false;
}

// ---------- Overworld ----------
function movePlayer(dt) {
  if (pl.moving) {
    const sp = (held.run ? 220 : 128) * dt, X = pl.tx * T, Y = pl.ty * T; pl.px += clamp(X - pl.px, -sp, sp); pl.py += clamp(Y - pl.py, -sp, sp); pl.walk += sp / T;
    if (pl.px === X && pl.py === Y) { pl.x = pl.tx; pl.y = pl.ty; pl.tx = pl.ty = -1; pl.moving = false; arrived(); } else return;
  }
  if (Game.script || pl.moving) return;
  const d = Object.keys(DIRS).find(k => held[k] && k === pl.last) || Object.keys(DIRS).find(k => held[k]); if (!d) { pl.hold = 0; return; }
  pl.last = d; if (pl.dir !== d) { pl.dir = d; pl.hold = .07; } if ((pl.hold -= dt) > 0) return;
  const x = pl.x + DIRS[d][0], y = pl.y + DIRS[d][1], r = roamerAt(x, y); if (r) { Game.run(meet, r); return; }
  if (!blocked(x, y)) { pl.face = d; pl.tx = x; pl.ty = y; pl.moving = true; }
}
let sinceWild = 0;
function arrived() {
  Game.enter(); const S = Game.save, p = pickups.find(q => q.x === pl.x && q.y === pl.y && !S.got[q.key]);
  if (p) { const n = p.n + (playing('smerz') && Math.random() < .5 ? 1 : 0); S.got[p.key] = 1; S.bag[p.item] += n; Sound.fx('item'); Game.run(() => UI.say(`You found ${n > 1 ? n + ' ' : 'a '}${ITEMS[p.item].n}${n > 1 ? 's' : ''}!${n > p.n ? ' One more than it should hold. Lucky!' : ''}`)); return; }
  stockRoamers(pl); const t = npcs.find(n => n.trainer && !S.beaten[n.key] && sees(n)); if (t) { Game.run(challenge, t); return; }
  if (kind[at(pl.x, pl.y)] === GRASS && ++sinceWild > 4 && Math.random() < .13) { sinceWild = 0; Game.run(wildBout, null); }
}
function sees(n) { const [dx, dy] = DIRS[n.dir]; for (let k = 1; k <= 4; k++) { const x = n.x + dx * k, y = n.y + dy * k; if (x === pl.x && y === pl.y) return true; if (blocked(x, y)) return false; } return false; }
const wildLv = () => Math.max(2, 3 + 2 * sigils() + rnd(3) - 1);
const lv0 = () => 2 * sigils();
async function wildBout(r) {
  const id = Game.region, [x, y] = regionPos(id), near = Object.values(DIRS).map(([a, b]) => WORLD[y + b]?.[x + a]).filter(k => k && BIOMES[k].sp);
  const sp = r ? r.sp : BIOMES[id].sp && Math.random() < .84 ? BIOMES[id].sp : BIOMES[pickOf(near)].sp;
  const res = await bout({ foes: [newMon(sp, wildLv())], wild: true, where: id }); if (r) roamers = roamers.filter(q => q !== r); await after(res);
}
async function meet(r) { Sound.fx('alert'); await wildBout(r); }
async function after(res) { if (res === 'lose') { const S = Game.save; S.money = Math.floor(S.money * .9); healAll(); const [x, y] = centre(S.rest); Game.place(x + (S.rest === 'hub' ? 0 : -1), y + (S.rest === 'hub' ? 2 : 1), 'up'); await UI.say('Warm light, and everyone on their feet again.'); } Sound.play(Game.region); }
function healAll() { for (const m of [...Game.save.party, ...Game.save.box]) { m.hp = maxHp(m); m.st = ''; } }

async function challenge(n) {
  const S = Game.save; n.alert = 1; Sound.fx('alert'); await wait(600); n.alert = 0; const [dx, dy] = DIRS[n.dir]; n.walking = true;
  while (Math.abs(n.x + dx - pl.x) + Math.abs(n.y + dy - pl.y) > 0 && !blocked(n.x + dx, n.y + dy)) { const a = n.px, b = n.py; n.x += dx; n.y += dy; await Bout.tween(200, p => { n.px = a + dx * T * p; n.py = b + dy * T * p; }); }
  n.walking = false; pl.dir = OPP[n.dir]; await fightTrainer(n);
}
async function fightTrainer(n) {
  const S = Game.save, res = BIOMES[n.trainer].sp, others = ORDER.filter(k => k !== res), L = 3 + lv0() + 1; await UI.say(n.line[1], { name: n.name });
  const r = await bout({ foes: [newMon(others[(n.key.length * 5 + n.x) % others.length], L - 1), newMon(res, L)], name: n.name, where: n.trainer, outro: n.line[2], prize: 40 + lv0() * 8 }); if (r === 'win') S.beaten[n.key] = 1; else { [n.x, n.y, n.dir] = n.home; n.px = n.x * T; n.py = n.y * T; } await after(r);
}
async function fightWarden(n) {
  const S = Game.save, id = n.warden, B = BIOMES[id];
  if (S.sigils[id]) return UI.say(`The ${B.sig} suits you. ${B.f}`, { name: n.name });
  await UI.say(B.wl, { name: n.name }); if (!await UI.ask(`Challenge ${n.name} for the ${B.sig}?`, 'Challenge', 'Not yet')) return;
  const L = 5 + lv0(), t = DEX[B.sp].t, threat = Object.keys(TYPES).find(k => TYPES[k].beats.includes(t)), cover = ORDER.filter(k => TYPES[DEX[k].t].beats.includes(threat) && k !== B.sp), foes = [newMon(cover[n.x % cover.length], L - 1)]; if (sigils() > 2) foes.push(newMon(ORDER.filter(k => DEX[k].t !== t)[(n.x + n.y) % 9], L)); foes.push(newMon(B.sp, L + 1));
  const r = await bout({ foes, name: n.name, where: id, song: 'warden', outro: B.wd, prize: 120 + lv0() * 14 }); if (r === 'win') { S.sigils[id] = 1; Sound.fx('sigil'); S.bag.bell += 2; await UI.say(`You received the ${B.sig} and two Friend Bells! ${sigils()} of 14 stones are lit.`); if (sigils() === 14) await UI.say('Far away in Crossing Green, something hums. All fourteen stones are awake.'); } await after(r);
}

const TALK = {
  async prof(n) {
    const S = Game.save, name = n.name; if (S.hero && !S.met) { S.met = 1; S.bag.bell += 3; S.bag.tonic += 2; await UI.say(`${HEROES[S.hero].n}! All the way from ${BIOMES[HEROES[S.hero].home].n}, and the ${DEX[S.first].n} still likes you. Splendid.`, { name }); Sound.fx('item'); await UI.say('Here, for the road: three more Friend Bells and two tonics. The stones are just south-east of the fountain.', { name }); return; }
    if (!Object.keys(S.caught).some(k => k !== S.first)) return UI.say('Weaken a wild Oddling, then ring a Friend Bell from your bag. They join whoever gave them a good bout.', { name });
    const s = sigils(), c = Object.keys(S.caught).length; await UI.say(c === 14 ? 'All fourteen kinds! I have run out of pages. I have never run out of pages.' : `${c} of 14 kinds in your Field Guide and ${s} of 14 sigils. Each kind has one home. Find the home, find the Oddling.`, { name });
  },
  async shop(n) {
    const S = Game.save, name = n.name; await UI.say('Buttons for bits and bobs! What do you need?', { name }); let at0 = 0;
    for (;;) { const ks = Object.keys(ITEMS), i = await UI.pick({ title: `The Button Counter <span class="coin">${S.money} buttons</span>`, start: at0, items: ks.map(k => ({ html: `<span class="grow"><strong>${ITEMS[k].n}</strong><span class="small">You have ${S.bag[k]}</span></span><b>${priceOf(k) < ITEMS[k].cost ? `<s>${ITEMS[k].cost}</s> ` : ''}${priceOf(k)}</b>`, off: S.money < priceOf(k) })), note: i => ITEMS[ks[i]].d }); if (i < 0) break; at0 = i; S.money -= priceOf(ks[i]); S.bag[ks[i]]++; Sound.fx('item'); }
    await UI.say('Mind how you go!', { name });
  },
  async lodge(n) {
    const S = Game.save, name = n.name; if (!S.box.length) return UI.say('When your party is full, new friends wait here with me. Nobody is waiting yet.', { name });
    await UI.say('Who would like to come out and play?', { name });
    for (;;) { const i = await UI.pick({ title: 'At the Lodge', items: S.box.map(m => ({ html: monRow(m) })), cls: 'full', cols: partyCols() }); if (i < 0) break; if (S.party.length < 6) { S.party.push(...S.box.splice(i, 1)); if (!S.box.length) break; continue; } const j = await pickMon('Swap with whom?', () => true, true); if (j >= 0) reorder(() => { [S.box[i], S.party[j]] = [S.party[j], S.box[i]]; }); }
  },
  async kid(n) { const S = Game.save; await UI.say(S.champ ? 'You are on the big poster now! I drew the hat wrong, sorry.' : pickOf(['Strong types have a circle! Leaf beats Tide, Tide beats Ember, Ember beats Leaf. The rest is in your menu.', 'Hold B or Shift to run. I run everywhere. I have run into everything.', 'Lanterns in each land make everyone better, and you can travel between them from the map!']), { name: n.name }); },
  async champ(n) {
    const S = Game.save, name = n.name; if (sigils() < 14) return UI.say(sigils() ? `${sigils()} lit, ${14 - sigils()} dark. I have waited nine years for somebody to finish the ring. I can wait a little longer.` : 'Fourteen stones, one for every land. Win a land\'s sigil and its stone wakes up. Light them all and I will give you the best bout of your life.', { name });
    await UI.say(S.champ ? 'Again? Oh, good. I was hoping.' : 'Every stone awake. Listen to them! I promised you a bout. Ready your six.', { name }); if (!await UI.ask('Face Ondine, keeper of the ring?', 'Begin', 'Not yet')) return;
    const L = clamp(Math.round(S.party.reduce((a, m) => a + m.lv, 0) / S.party.length), 34, 40), r = await bout({ foes: ['clawnival', 'grumbeard', 'quereel', 'bloomonitor', 'regalion', 'verdrake'].map((k, i) => newMon(k, L - 1 + (i > 3) + (i > 4))), name, where: 'hub', song: 'warden', prize: 2000, outro: 'Ha! There it is. Nine years, and worth every one.' });
    if (r === 'win') { S.champ++; Sound.fx('sigil'); await UI.say('The ring is yours to keep now. Mostly that means sweeping.', { name }); await ending(); } await after(r);
  },
};
async function interact() {
  const [dx, dy] = DIRS[pl.dir], x = pl.x + dx, y = pl.y + dy, n = npcAt(x, y), th = things.get(at(x, y)), r = roamerAt(x, y), S = Game.save;
  if (r) return meet(r);
  if (n) { n.dir = OPP[pl.dir]; Sound.fx('blip'); if (n.warden) await fightWarden(n); else if (n.trainer) await (S.beaten[n.key] ? UI.say(n.line[2], { name: n.name }) : fightTrainer(n)); else if (n.text) await UI.say(n.text, { name: n.name }); else await TALK[n.key](n); return; }
  if (!th && pal.on) { const a = pal.x - pl.px / T - .5, b = pal.z - pl.py / T - .6, d = Math.hypot(a, b); if (d < 2 && (a * dx + b * dy) / d > .6) return petPal(); }
  if (!th) { if (inside(x, y) && kind[at(x, y)] === LIQ) await UI.say({ caldera: 'Lava. You decide against it.', archive: 'A pool of ink. Somebody has dipped a very large pen in it.', coffee: 'The stream is coffee. Actual coffee.', rustworks: 'A river of Smerz\'s finest. The fish in it are singing.' }[Game.region] || 'The water is clear and not at all your size of deep.'); return; }
  if (th.type === 'say') await UI.say(th.text);
  if (th.type === 'stone') { const b = HOME[th.sp]; await UI.say(S.sigils[b] ? `The ${BIOMES[b].sig} stone. It is warm.` : `A dark stone, carved with the name ${BIOMES[b].n}.`); }
  if (th.type === 'camp') { const id = th.id || 'hub'; healAll(); S.rest = id; const fresh = !S.camps[id]; S.camps[id] = 1; Sound.fx('heal'); await UI.say(id === 'hub' ? 'The fountain water is cold and bright. Everyone feels wonderful.' : `You rest by the lantern. Everyone is back on their feet.${fresh ? ' You can now travel here from the map.' : ''}`); }
}

const PAL_LINES = {
  tomewing: 'It flips itself open to a page about you. The handwriting is lovely.', grumbeard: 'It grumbles. It is a fond sort of grumble.', umbrasol: 'It glows a little warmer on your side.', bubbird: 'It stares at you, blows one perfect bubble, and looks proud.', shagroot: 'You find a twig in its fur. It lets you keep it.', bowlerfin: 'It tips its hat. You have known each other for some time, after all.', clawnival: 'Six hands, six high-fives.', bloomonitor: 'It picks one of its own petals and tucks it in your hat.', quereel: 'It curls into a question mark. The question seems to be: are we there yet?', baristowl: 'It hands you a tiny cup. Exactly how you like it.', tinwick: 'It has tightened a button on your coat without asking.', regalion: 'It nods. You have been granted the title of Walking Companion.', verdrake: 'It leans its great head on your shoulder. You manage not to fall over.', posybelle: 'It hums, and a daisy opens by your foot.' };
async function petPal() { const m = Game.save.party.find(m => m.hp > 0); pal.hop = 1; pal.heart = 2.4; Sound.fx('join'); await UI.say(m.hp < maxHp(m) * .35 ? `${DEX[m.sp].n} is worn out, but it is keeping up with you.` : PAL_LINES[m.sp], { name: DEX[m.sp].n }); }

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
  await UI.say(`Dear ${h.n}, by now you will have noticed the ${sp} beside you. It has made up its mind, and they do not change it.`, { name });
  await UI.say('Fourteen lands surround Crossing Green, and each is home to one kind of Oddling. Each has a Warden too. Win a Warden\'s sigil and one of our old stones lights up. Nobody has lit all fourteen in my lifetime.', { name });
  await UI.say(`Start with ${B.w}, right there in ${B.n}, or wander first: ${BIOMES[WORLD[y][x ? x - 1 : 1]].n} lies to the ${x ? 'west' : 'east'}, and ${BIOMES[WORLD[1][x]].n} to the ${y ? 'north' : 'south'}.`, { name });
  await UI.say('I have packed five Friend Bells and some tonic. Come and find me in the middle of the map. I will be the one in the garden.', { name });
}

async function ending() {
  const p = el('div', 'panel full ending', `<h2>The ring is lit</h2><div class="parade">${ORDER.map(k => face(k)).join('')}</div><p>Fourteen lands, fourteen stones, and one traveller with very tired boots. The Oddlings are still out there, and Ondine will always want another bout.</p>`); $('#ui').append(p); await UI.say('Thank you for playing Oddlings.'); p.remove();
}

// ---------- Menus ----------
const partyCols = () => innerWidth < 560 ? 1 : 2;
const pickMon = (title, okay, cancel = true) => { const P = Game.save.party; return UI.pick({ title, cancel, cols: partyCols(), cls: 'full', start: Math.max(0, P.findIndex(okay)), items: P.map(m => ({ html: monRow(m), off: !okay(m) })) }); };
async function pickItem(inBout) { const S = Game.save, ks = Object.keys(ITEMS).filter(k => S.bag[k] > 0); if (!ks.length) { UI.toast('Your bag is empty'); return null; } const i = await UI.pick({ title: `Bag <span class="coin">${S.money} buttons</span>`, items: ks.map(k => ({ html: `<strong>${ITEMS[k].n}</strong><b>x${S.bag[k]}</b>`, off: k === 'bell' && !inBout })), note: i => ITEMS[ks[i]].d }); return i < 0 ? null : ks[i]; }
async function applyItem(k, done = () => {}) {
  const I = ITEMS[k], S = Game.save, i = await pickMon(`Give ${I.n} to`, m => I.wake ? m.hp === 0 : m.hp > 0 && (m.hp < maxHp(m) || (k === 'feast' && m.st))); if (i < 0) return false; const m = S.party[i]; S.bag[k]--; m.hp = I.wake ? Math.ceil(maxHp(m) / 2) : Math.min(maxHp(m), m.hp + I.heal); if (k !== 'tonic') m.st = ''; Sound.fx('heal'); done(); await UI.say(`${DEX[m.sp].n} ${I.wake ? 'is awake again' : 'perked up'}!`, { auto: Bout.on ? 500 : 0, keep: Bout.on }); return true;
}
async function mainMenu() {
  Sound.fx('ok'); let at0 = 0;
  for (;;) {
    const opts = [['Party', partyMenu], ['Bag', bagMenu], ['Field Guide', guideMenu], ['Map', mapMenu], ['Types', typeMenu], [Game.muted ? 'Sound: off' : 'Sound: on', () => Game.toggleSound()], ['Save and close', null]];
    const i = await UI.pick({ title: 'Menu', cls: 'side', start: at0, items: opts.map(o => ({ html: o[0] })), foot: `${sigils()} / 14 sigils<br>${Object.keys(Game.save.caught).length} / 14 friends${HEROES[Game.save.hero] ? `<br><strong>${HEROES[Game.save.hero].p[0]}</strong><br>${HEROES[Game.save.hero].p[1]}` : ''}` }); if (i < 0) return; if (!opts[i][1]) { Game.store(); UI.toast('Saved'); return; } at0 = i; if (await opts[i][1]() === 'leave') return;
  }
}
async function partyMenu() {
  const P = Game.save.party; if (!P.length) return; let s = 0;
  for (;;) {
    const i = await UI.pick({ title: 'Party', cols: partyCols(), cls: 'full', start: s, items: P.map(m => ({ html: monRow(m) })) }); if (i < 0) return; s = i; const m = P[i], D = DEX[m.sp];
    const j = await UI.pick({ title: `${D.n} <span class="coin">Lv ${m.lv}</span>`, cls: 'full detail', cols: 2, items: [{ html: 'Lead the party', off: i === 0 }, { html: 'Close' }], foot: `<div class="sheet">${face(m.sp, 'big')}<div>${chip(D.t)}<p>${D.d}</p><p class="stats">Health <b>${m.hp}/${maxHp(m)}</b> Might <b>${stat(m, 1)}</b> Guard <b>${stat(m, 2)}</b> Speed <b>${stat(m, 3)}</b> Next level <b>${xpNeed(m.lv) - m.xp}</b></p></div></div><div class="mlist">${D.m.map((id, k) => m.lv >= LEARN[k] ? `<div>${moveRow(id)}<small>${MOVES[id][5]}</small></div>` : `<div class="dim">New move at level ${LEARN[k]}</div>`).join('')}</div>` }); if (j === 0) { reorder(() => P.unshift(...P.splice(i, 1))); s = 0; }
  }
}
async function bagMenu() { for (;;) { const k = await pickItem(false); if (!k) return; await applyItem(k); } }
async function guideMenu() {
  const S = Game.save; let s = 0; for (;;) { const i = await UI.pick({ title: `Field Guide <span class="coin">${Object.keys(S.caught).length} / 14</span>`, cols: innerWidth < 560 ? 4 : 5, cls: 'full dex', start: s, items: ORDER.map(k => ({ html: `${face(k, 'big ' + (S.seen[k] ? '' : 'hidden'))}<strong>${S.seen[k] ? DEX[k].n : '?'}</strong>`, cls: S.caught[k] ? 'got' : '' })), note: i => { const k = ORDER[i], B = BIOMES[HOME[k]]; return S.caught[k] ? `${chip(DEX[k].t)} ${DEX[k].d} Lives in ${B.n}.` : S.seen[k] ? `${chip(DEX[k].t)} Lives in ${B.n}. Befriend one to learn more.` : `Not met yet. Rumoured around ${B.n}.`; } }); if (i < 0) return; s = i; }
}
async function mapMenu() {
  const S = Game.save, ids = WORLD.flat(), here = ids.indexOf(Game.region);
  const i = await UI.pick({ title: 'Map', cols: 5, cls: 'full map', start: here, items: ids.map((id, n) => { const B = BIOMES[id], open = S.camps[id] || id === 'hub'; return { html: `${B.sp ? face(B.sp, S.seen[B.sp] ? '' : 'hidden') : '<span class="face town"></span>'}<span class="nm">${B.n}</span>${S.sigils[id] ? '<i class="sig"></i>' : ''}${n === here ? '<i class="you"></i>' : ''}`, style: `--a:${B.g[0]};--b:${B.g[1]};--d:${B.p[0]}`, off: !open, cls: open ? '' : 'far' }; }), note: i => { const id = ids[i], B = BIOMES[id]; return `<strong>${B.n}.</strong> ${S.sigils[id] ? B.sig + ' won. ' : B.w ? 'Warden ' + B.w + '. ' : ''}${S.camps[id] || id === 'hub' ? 'Select to travel here.' : 'Rest at its lantern to travel here.'}`; } });
  if (i < 0) return; const id = ids[i], [x, y] = centre(id); Sound.fx('enter'); await Bout.tween(300, p => { Bout.wipe = p; }); Game.place(x + (id === 'hub' ? 0 : -1), y + (id === 'hub' ? 2 : 1), 'down'); Bout.tween(300, p => { Bout.wipe = 1 - p; }); return 'leave';
}
const typeMenu = () => UI.pick({ title: 'Types', cls: 'full', items: [{ html: 'Close' }], foot: `<div class="types">${Object.keys(TYPES).filter(t => TYPES[t].beats.length).map(t => `<div>${chip(t)}<span>strong against</span>${TYPES[t].beats.map(chip).join('')}</div>`).join('')}</div><p>Strong moves do double. Moves do half against a type that beats them. Plain moves are always even.</p>` });

// ---------- Title ----------
async function title(saved) {
  Game.mode = 'title'; document.body.classList.add('titling'); const t = $('#title'); t.hidden = false;
  for (;;) {
    const i = await UI.pick({ cancel: false, cls: 'start', items: [...(saved ? [{ html: 'Continue' }] : []), { html: 'New journey' }, { html: 'How to play' }] }), c = saved ? i : i + 1;
    if (c === 2) { await UI.pick({ title: 'How to play', cls: 'full', items: [{ html: 'Got it' }], foot: '<ul class="help"><li>Pick one of four characters. Each starts in a different corner of the map with its own companion.</li><li>Walk with the arrow keys, WASD or the touch pad. Hold Shift or B to run.</li><li>Z, Enter or A talks and confirms. X, Esc or the Menu button opens the menu.</li><li>Walk into an Oddling, or through tall grass, to start a bout.</li><li>Wear a wild one down, then ring a Friend Bell to invite it along.</li><li>Lanterns heal everyone and open fast travel on the map.</li><li>Beat all fourteen Wardens, in any order, to light the stones.</li><li>The game saves itself in this browser. M turns sound on and off.</li></ul>' }); continue; }
    if (c === 1 && saved && !await UI.ask('Start over? Your saved journey will be replaced.', 'Start over', 'Keep it')) continue;
    const hero = c === 1 ? await chooseHero() : ''; if (hero === null) continue;
    await Bout.tween(400, p => { Bout.wipe = p; }); t.hidden = true; Game.preview = ''; document.body.classList.remove('titling'); Game.mode = 'world'; Game.region = '';
    if (c === 0) { Game.save = saved; dress(); if (saved.map === 2 && !solid[at(saved.x, saved.y)]) Game.place(saved.x, saved.y, saved.dir); else { const [x, y] = centre(saved.rest); saved.map = 2; Game.place(x - (saved.rest === 'hub' ? 0 : 1), y + (saved.rest === 'hub' ? 2 : 1)); } /* the lands moved in map 2 */ Bout.tween(400, p => { Bout.wipe = 1 - p; }); }
    else { beginAs(hero); Bout.tween(400, p => { Bout.wipe = 1 - p; }); Game.run(intro); }
    return;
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

// ---------- Main loop ----------
let last = 0, clock = 0, saveT = 0;
let slow = 0; // if frames run long, draw the 3D layer at a lower resolution
function pace(ms) { if (document.hidden || ms > 400) return; slow = clamp(slow + (ms > 30 ? 1 : -1.5), 0, 60); if (slow === 60 && Game.cap > .75) { Game.cap = Math.max(.75, Math.min(Game.cap, Game.Q) * .7); slow = 0; } }
function frame(now) {
  pace(now - last);
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; clock += dt; const { W, H, Q } = Game; cx2.setTransform(Q, 0, 0, Q, 0, 0); cx2.imageSmoothingEnabled = false; Bout.tick(dt);
  if (Bout.on) Bout.draw(cx2, W, H, clock, dt);
  else if (Game.mode === 'world') { movePlayer(dt); pal.update(dt, pl); if (!Game.script) updateRoamers(dt, pl); drawWorld(cx2, W, H, pl, clock, dt, Game.save); if ((saveT += dt) > 8 && !Game.script && !pl.moving) { saveT = 0; Game.store(); } }
  else drawTitle(cx2, W, H, clock, dt);
  if (!Bout.on && Bout.wipe > 0) { cx2.fillStyle = INK; for (let i = 0; i < 8; i++) { const w = Math.ceil(W * Bout.wipe); cx2.fillRect(i % 2 ? W - w : 0, Math.floor(i * H / 8), w, Math.ceil(H / 8)); } }
  $('#menuBtn').hidden = Bout.on || Game.mode !== 'world' || !!Game.script;
  requestAnimationFrame(frame);
}
async function boot(data) {
  try { Game.muted = !!localStorage.getItem(KEY + '-mute'); Sound.mute(Game.muted); } catch {}
  await Promise.all([loadSprites(), ATLAS_IMG.decode().catch(() => {}), R3.ok && R3.load(), document.fonts.load('16px Jersey').catch(() => {}), document.fonts.load('600 16px Pixelify').catch(() => {})]); buildArt(); genWorld();
  const saved0 = Game.load(), first = [[2, 1], saved0 && [Math.floor(saved0.x / RW), Math.floor(saved0.y / RH)], [1, 1], [3, 1], [2, 0], [2, 2]].filter(Boolean);
  for (let i = 0; i < first.length; i++) { groundOf(...first[i]); $('#loading i').style.width = (i + 1) / first.length * 100 + '%'; await new Promise(r => setTimeout(r)); }
  const rest = WORLD.flatMap((r, y) => r.map((_, x) => [x, y])).sort((a, b) => (b[0] % 4 === 0 && b[1] !== 1) - (a[0] % 4 === 0 && a[1] !== 1)), more = () => { const q = rest.shift(); if (!q) return; groundOf(...q); setTimeout(more, 120); }; setTimeout(more, 400); // paint the far lands, starting corners first, while the title shows
  $('#loading').remove(); bindPad(); resize(); new ResizeObserver(resize).observe($('#stage')); $('#menuBtn').onclick = () => { Sound.start(); if (!pl.moving) Game.run(mainMenu); };
  for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => Sound.start(), { once: true });
  addEventListener('pagehide', () => { if (!Bout.on) Game.store(); }); Sound.play('meadow'); requestAnimationFrame(frame); title(Game.load() || (data && data.save && data.save.started ? data.save : null));
}
window.claude?.hot?.snapshot?.(() => ({ save: Game.save }));
if (window.claude?.hot?.ready) window.claude.hot.ready(d => boot(d)); else boot();
