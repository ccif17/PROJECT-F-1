'use strict';
// The dwarves' mountain: the planned capital (two regions wide, two tiers high), the mountaintops above it,
// the people who work there, the staffwright's wares and the first main quest.
// City coordinates run from the west edge of 'terraces' to the east edge of 'bazaar': 56 x 22 tiles.
const PLACES = [ // what the city map lists: [name, x, y, what it is for]
  ['Staffwright\'s Hall', 32, 9, 'Have your staff improved, or buy a new one.'],
  ['The Wind-up Works', 38, 9, 'Toy makers and tinkerers. Their toys are useful in bouts.'],
  ['The Market Square', 42, 14, 'Food, rugs and remedies, under the brightest cloth on the island.'],
  ['The Yak and Lantern', 51, 9, 'The inn. Everyone is rested in front of the fire.'],
  ['The Bell Monastery', 36, 2, 'Keepers of the pyres. They have something important to ask.'],
  ['The High Citadel', 48, 2, 'Seat of the Warden of Highmarket.'],
  ['The Sky Stair', 42, 1, 'Up to the mountaintops.'],
  ['The Lantern Terraces', 14, 11, 'Homes, gardens and llamas. The road west runs on into the snow.'],
  ['East Ladder', 42, 20, 'Down to Cloudfoot Forest.'], ['Market Ladder', 33, 20, 'Down to Cloudfoot Forest, the quick way.'], ['West Ladder', 14, 20, 'Down to Wyrmridge and the waterfall.'],
];
const PYRES = { tops: 'the mountaintops', puna: 'the snows in the west', foothills: 'the forest below' };
const STAIRS = []; // {x0, x1, z0, z1, lo, hi}: the top is at z0, the north end

/** Shared by every planned place: small helpers that write into the world at an offset. */
function planner(OX, OY, W, H, seed, regionOf) {
  const r = mulberry(seed), busy = new Set(), key = (x, y) => y * W + x, I = (x, y) => at(OX + x, OY + y), q = {
    r, busy, I, ri: (a, b) => a + Math.floor(r() * (b - a + 1)), K: (x, y) => kind[I(x, y)], hold: (x, y, w = 1, h = 1) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) busy.add(key(x + i, y + j)); },
    road(x0, y0, x1, y1) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = I(x, y); if (river[i]) deck[i] = 1; else kind[i] = PATH; busy.add(key(x, y)); } },
    thing: (img, x, y, o = {}) => { propRows[OY + y].push({ img, x: (OX + x) * T + 12 + (o.dx || 0) * T, y: (OY + y) * T + 22, X: OX + x + .5 + (o.dx || 0), Z: OY + y + .5 + (o.dz || 0), fix: o.fix, under: 0 }); if (!o.ghost) solid[I(x, y)] = 1; busy.add(key(x, y)); if (o.t) things.set(I(x, y), o.t); },
    house(img, x, y, w, h, t) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { solid[I(x + i, y + j)] = 1; if (kind[I(x + i, y + j)] !== PATH) kind[I(x + i, y + j)] = GROUND; if (t) things.set(I(x + i, y + j), t); } propRows[OY + y + h - 1].push({ img, x: (OX + x) * T + w * 12, y: (OY + y + h) * T - 1, X: OX + x + w / 2, Z: OY + y + h / 2, big: w }); q.hold(x - 1, y - 1, w + 2, h + 2); },
    npc(o) { o.x += OX; o.y += OY; Object.assign(o, { px: o.x * T, py: o.y * T, X: o.x + .5, Z: o.y + .5, region: regionOf(o.x - OX, o.y - OY) }); o.dir ||= 'down'; o.home = [o.X, o.Z, o.dir]; npcs.push(o); busy.add(key(o.x - OX, o.y - OY)); },
    clear: (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = x + i, b = y + j; if (a < 1 || b < 1 || a >= W - 1 || b >= H - 1 || busy.has(key(a, b)) || kind[I(a, b)] !== GROUND || solid[I(a, b)]) return false; } return true; },
    /** Houses and people wherever there is room. */
    settle(list, n, y0, y1, doors) { for (let t = 0, k = 0; t < 900 && k < n; t++) { const x = q.ri(2, W - 4), y = q.ri(y0, y1); if (!q.clear(x, y, 2, 2)) continue; q.house(list[k++ % list.length], x, y, 2, 2, { type: 'say', text: pickOf2(doors, r) }); } },
    open(x0, y0) { const c = [[x0, y0]], seen = new Set(); while (c.length) { const [x, y] = c.pop(); if (x < 0 || y < 0 || x >= W || y >= H || seen.has(key(x, y)) || solid[I(x, y)]) continue; seen.add(key(x, y)); open[I(x, y)] = 1; c.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); } return [...seen].map(k => [k % W, k / W | 0]); },
    gift(list, spots, tag) { const free = spots.filter(([x, y]) => kind[I(x, y)] === GROUND && !busy.has(key(x, y))); list.forEach((item, n) => { const c = free[Math.floor((n + r()) / list.length * free.length)]; if (c) pickups.push({ key: `p_${tag}_${n}`, x: OX + c[0], y: OY + c[1], item, n: 2 }); }); },
  }; return q;
}
/** A stair or ladder two tiles wide whose lower end is at the south. (x, z0) is its top edge, x its middle. */
function addStair(img, x, z0, len, lo, hi) {
  STAIRS.push({ x0: x - 1, x1: x + 1, z0, z1: z0 + len, lo, hi }); for (let y = z0; y < z0 + len; y++) for (const a of [-1, 0]) { const i = at(x + a, y); solid[i] = 0; kind[i] = PATH; }
  propRows[z0].push({ img, x: x * T, y: (z0 + len) * T, X: x, Z: z0 + len / 2, fix: 1, under: 1, E: lo });
}

const DOORS = ['The door is low, the lintel is carved, and there is bread baking.', 'A painted board: WEIGHED FAIRLY. MOSTLY.', 'Somebody is counting inside, slowly, and then starting again.', 'Forty tiny hammers, all out of step.', 'A note: GONE TO MARKET. Underneath: STILL AT MARKET.', 'Warm light, wool rugs, and a smell of butter tea.'];
function genCapital() {
  const [rx, ry] = regionPos('terraces'), OX = rx * RW, OY = ry * RH, W = RW * 2, H = RH, q = planner(OX, OY, W, H, 777, x => x < RW ? 'terraces' : 'bazaar'), SEAM = 8;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) lift[q.I(x, y)] = y < SEAM ? 5.5 : 4;
  // streets: a high street on each tier, avenues down to the ladders, a paved square
  q.road(2, 11, 53, 12); q.road(0, 10, 3, 11); q.road(36, 10, 49, 16); q.road(4, 4, 53, 5); for (const x of [14, 33, 42]) q.road(x - 1, 13, x, 21); for (const x of [20, 46]) q.road(x - 1, 6, x, 10); q.road(41, 0, 42, 3);
  // the edges: peaks at the back, low walls where you can look out over the land below
  for (let x = 0; x < W; x++) for (const y of [0, SEAM - 1, H - 1]) { const i = q.I(x, y); if (kind[i] === PATH || deck[i]) continue; if (river[i]) { solid[i] = 1; continue; } if (y) q.thing('parapet', x, y, { fix: 1 }); else q.thing(q.r() < .7 ? 'andpeak' : 'peak', x, y); }
  for (let y = 1; y < H; y++) for (const x of [0, W - 1]) if (kind[q.I(x, y)] !== PATH && !solid[q.I(x, y)]) q.thing('andpeak', x, y);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (kind[q.I(x, y)] === LIQ) { if (!deck[q.I(x, y)]) solid[q.I(x, y)] = 1; q.hold(x - 1, y, 3, 1); }
  for (let x = 1; x < W - 1; x++) if (!busyAt(q, x, SEAM)) q.hold(x, SEAM); // keep the foot of the inner cliff clear
  addStair('steps15', OX + 20, OY + SEAM, 3, 4, 5.5); addStair('steps15', OX + 46, OY + SEAM, 3, 4, 5.5); addStair('ladder35', OX + 42, OY, 4, 5.5, 9);
  // the buildings that do something
  const door = (npc, label) => ({ type: 'door', npc, label });
  q.house('staffhall', 30, 8, 4, 3, door('wright', 'Staffwright\'s Hall')); q.house('toyworks', 36, 8, 4, 3, door('toys', 'The Wind-up Works')); q.house('inn', 49, 8, 4, 3, door('inn', 'The Yak and Lantern')); q.house('bellhall', 34, 1, 4, 3, door('bells', 'The Bell Monastery')); q.house('m_citadel', 46, 1, 4, 3, { type: 'say', text: 'The High Citadel. Jubilee stands outside, because inside there is no audience.' });
  for (const [img, x, y] of [['mart', 37, 14], ['mart2', 44, 14], ['mart3', 47, 14]]) { for (const a of [0, 1]) { solid[q.I(x + a, y)] = 1; things.set(q.I(x + a, y), img === 'mart2' ? door('nima', 'Nima\'s stall') : { type: 'say', text: img === 'mart' ? 'Rugs in every colour, and some that have not been named yet.' : 'Tops, whistles, and a small tin goat that says "goat".' }); } propRows[OY + y].push({ img, x: (OX + x + 1) * T, y: (OY + y) * T + 22, X: OX + x + 1, Z: OY + y + .5, big: 2 }); q.hold(x, y, 2, 1); }
  for (const x of [13, 41]) q.thing('camp', x, 10, { t: { type: 'camp', id: x < RW ? 'terraces' : 'bazaar' } }); q.thing('plan', 39, 12, { fix: 1, t: { type: 'plan' } }); q.thing('prayerwheel', 33, 5, { fix: 1, t: { type: 'say', text: 'You give the wheel a push. It hums, and somewhere above a bell answers.' } });
  for (const [x, y] of [[35, 13], [49, 13], [36, 17], [49, 17], [30, 13], [12, 13], [16, 13], [44, 6], [48, 6], [38, 6], [33, 3], [22, 13], [6, 13], [22, 6]]) if (!solid[q.I(x, y)]) q.thing('brazier', x, y, { fix: 1 });
  for (const [x, y] of [[38, 11], [45, 13], [24, 11], [10, 11], [33, 15], [42, 18], [14, 16], [28, 4], [42, 4], [14, 4]]) propRows[OY + y].push({ img: 'flagline', x: (OX + x) * T, y: (OY + y) * T, X: OX + x, Z: OY + y, fix: 1, under: 0, deco: 1 });
  // people
  const D = (hair, coat, coatD, o = {}) => ({ hair, coat, coatD, skin: '#e8b48c', ...o });
  q.npc({ key: 'wright', name: 'Pemba', x: 31, y: 11, look: D('#e8dccb', '#3c6cb0', '#2c4c84', { beard: '#e8dccb', hat: '#4f8cd0', hatD: '#34588c' }) }); q.npc({ key: 'toys', name: 'Quilla', x: 37, y: 11, look: D('#8c4a34', '#ffb04e', '#c07c30', { hat: '#e0505e', hatD: '#98303f', scarf: '#58b080' }) }); q.npc({ key: 'inn', name: 'Old Tenzo', x: 50, y: 11, look: D('#c9b8a8', '#98303f', '#701f30', { beard: '#c9b8a8', skin: '#c88c64' }) });
  q.npc({ key: 'nima', name: 'Nima', x: 44, y: 15, look: D('#3f2c3c', '#4fb8e0', '#2c7ca8', { scarf: '#ffe06a', skin: '#c88c64' }) }); q.npc({ key: 'bells', name: 'Mother Ama', x: 35, y: 4, look: D('#f4ecdc', '#e0505e', '#98303f', { scarf: '#ffd04e', skin: '#c88c64' }) }); q.npc({ key: 'w_bazaar', warden: 'bazaar', name: BIOMES.bazaar.w, x: 47, y: 4, look: { seed: 570, scarf: '#f6cf5b' } });
  q.settle(['dwarfhouse', 'dwarfhouse2', 'dwarfhouse3'], 9, 13, 18, DOORS); q.settle(['dwarfhouse3', 'dwarfhouse', 'dwarfhouse2'], 6, 9, 18, DOORS); q.settle(['dwarfhouse2', 'dwarfhouse3'], 7, 1, 4, DOORS);
  for (let t = 0; t < 420; t++) { const x = q.ri(1, W - 2), y = q.ri(1, H - 2); if (!q.clear(x, y, 1, 1) || q.r() < .45) continue; q.thing(x < RW ? pickOf2(['terrace', 'terrace', 'llama', 'pots', 'cairn', 'terrace', 'snowpine'], q.r) : pickOf2(['pots', 'llama', 'flagpole', 'lantern', 'pots', 'lantern'], q.r), x, y); }
  const spots = q.open(41, 12), ground = spots.filter(([x, y]) => q.K(x, y) === GROUND || (q.K(x, y) === PATH && y !== 4 && y !== 5)); const talk = [['Runa', 'Every flag is a wish. The wind reads them out. It is a very slow reader.'], ['Torvald', 'My llama carries the goods. I carry the llama. It is a long story and a steep one.'], ['Inka', 'Four hundred steps to the well. You get thirsty on the way back, so you go again.'], ['Dolma', 'West is snow, and then more snow. My aunt lives there. She likes the quiet. She is the quiet.'], ['Sigge', 'I make the springs. She makes the goats. Together we make a noise.'], ['Yarrow', 'When the three pyres burn, the whole mountain can see its way home.'], ['Brokk', 'Three ladders down, one up. I have fallen off all of them. I recommend the middle one.']];
  talk.forEach(([name, text], n) => { const c = ground.filter(([x, y]) => !npcs.some(o => Math.hypot(o.x - OX - x, o.y - OY - y) < 3) && y !== 10)[Math.floor((n + .5) / talk.length * ground.length * .8)]; if (c) q.npc({ key: 'v_' + name, text, name, x: c[0], y: c[1], look: { seed: text.length * 7 + name.length } }); });
  q.gift(['dust', 'tonic', 'phial', 'feast', 'dust'], spots, 'capital');
}
const busyAt = (q, x, y) => solid[q.I(x, y)] || q.K(x, y) === PATH;

function genTops() { // four or five houses on the roof of the world, a stupa and a pyre
  const [rx, ry] = regionPos('tops'), q = planner(rx * RW, ry * RH, RW, RH, 909, () => 'tops'), SEAM = 9; for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) lift[q.I(x, y)] = y < SEAM ? 10.5 : 9;
  q.road(13, 13, 14, 21); q.road(10, 10, 17, 13); q.road(18, 11, 23, 12); q.road(22, 7, 23, 11); q.road(6, 5, 23, 6); q.road(5, 12, 10, 13);
  for (let x = 0; x < RW; x++) for (const y of [0, SEAM - 1, RH - 1]) if (q.K(x, y) !== PATH) { if (y) q.thing('parapet', x, y, { fix: 1 }); else q.thing('peak', x, y); } for (let y = 1; y < RH; y++) for (const x of [0, RW - 1]) if (!solid[q.I(x, y)]) q.thing(q.r() < .6 ? 'peak' : 'andpeak', x, y); for (let x = 1; x < RW - 1; x++) if (!busyAt(q, x, SEAM)) q.hold(x, SEAM);
  addStair('steps15', rx * RW + 23, ry * RH + SEAM, 3, 9, 10.5); q.thing('camp', 13, 10, { t: { type: 'camp', id: 'tops' } });
  q.house('chorten', 13, 2, 2, 2, { type: 'say', text: 'A white stupa with painted eyes. They look over the whole island, and seem content with it.' }); placePyre(q, 'tops', 7, 3); for (const [x, y] of [[9, 14], [18, 14], [11, 17], [16, 17], [10, 7], [18, 4]]) q.thing('brazier', x, y, { fix: 1 }); for (const [x, y] of [[14, 15], [14, 5], [8, 12]]) propRows[ry * RH + y].push({ img: 'flagline', x: 0, y: 0, X: rx * RW + x, Z: ry * RH + y, fix: 1, deco: 1 });
  q.settle(['dwarfhouse', 'dwarfhouse3', 'cabin2'], 3, 14, 18, DOORS); q.settle(['dwarfhouse2', 'dwarfhouse3'], 2, 1, 3, DOORS);
  for (let t = 0; t < 170; t++) { const x = q.ri(1, RW - 2), y = q.ri(1, RH - 2); if (q.clear(x, y, 1, 1) && q.r() < .5) q.thing(pickOf2(['cairn', 'snowpine', 'flagpole', 'moonrock', 'llama', 'snowpine'], q.r), x, y); }
  const s = q.open(13, 12), g = s.filter(([x, y]) => q.K(x, y) === GROUND); for (const [n, [name, text]] of [['Kesang', 'I ring the morning bell up here. By the time they hear it below, it is lunch.'], ['Ulf', 'Nothing above us but weather. I have written to complain.']].entries()) { const c = g[Math.floor((n + .4) / 2 * g.length)]; if (c) q.npc({ key: 'v_' + name, name, text, x: c[0], y: c[1], look: { seed: 60 + n * 17 } }); } q.gift(['dust', 'phial', 'feast'], s, 'tops');
}
function placePyre(q, id, x, y) { q.thing('pyre', x, y, { fix: 1, t: { type: 'pyre', id } }); q.hold(x - 1, y - 1, 3, 3); }

// ---------- What the staffwright sells ----------
const FORGED = { // other staffs: same shape as STAFF. One is carried at a time; stars, mana and upgrades go with you
  kite: { n: 'Kitewood Staff', c: '#9ae8ff', cost: 1500, add: 20, at: w => ['bazaar', 'terraces', 'tops', 'puna', 'wyrmridge', ...CLIMB].includes(w), d: 'Creatures on any mountain are 20% easier to invite.' },
  clock: { n: 'Clockwork Staff', c: '#ffd04e', cost: 2800, add: 10, at: () => true, d: 'Every creature, everywhere, is 10% easier to invite.' },
};
const UPGRADES = { well: { n: 'Deeper well', max: 3, cost: [300, 650, 1200], d: 'Your staff holds 2 more mana.' }, rune: { n: 'Sharper runes', max: 3, cost: [400, 850, 1500], d: 'Every invitation is 3% more likely to be accepted.' } };
const upped = k => staff()?.up?.[k] || 0, ware = n => Math.ceil(n * (playing('laszlo') ? .8 : 1));

const HIGHFOLK = {
  async wright(n) {
    const S = Game.save, f = staff(), name = n.name; f.up ||= {}; f.rack ||= {}; await UI.say(S.wright ? 'Back again! Let me see it. Oh, you have been leaning on it.' : 'Pemba, staffwright. I can make yours better, or make you a different one. Your stars stay with you either way.', { name }); S.wright = 1; let at0 = 0;
    for (;;) {
      const own = f.own || '', L = [...Object.keys(UPGRADES).map(k => { const U = UPGRADES[k], r = upped(k), flat = k === 'rune' && myStaff().flat; return { k, up: 1, cost: ware(U.cost[r] || 0), off: r >= U.max || flat, html: `<span class="grow"><strong>${U.n}</strong><span class="small">${r} of ${U.max} done</span></span>`, note: flat ? 'The coin pays no attention to runes.' : U.d }; }),
        { k: '', html: `<span class="grow"><strong>${STAFF[S.hero]?.n || 'Wayfarer Staff'}</strong><span class="small">${own ? 'On the rack' : 'In your hand'}</span></span>`, off: !own, cost: 0, note: STAFF[S.hero]?.d || 'The one you came with.' }, ...Object.keys(FORGED).map(k => ({ k, html: `<span class="grow"><strong>${FORGED[k].n}</strong><span class="small">${own === k ? 'In your hand' : f.rack[k] ? 'On the rack' : 'For sale'}</span></span>`, off: own === k, cost: f.rack[k] ? 0 : ware(FORGED[k].cost), note: FORGED[k].d }))];
      const i = await UI.pick({ title: `Staffwright's Hall <span class="coin">${S.money} buttons</span>`, start: at0, items: L.map(o => ({ html: o.html + (o.cost && !(o.up && o.off) ? `<b>${o.cost}</b>` : ''), off: o.off || S.money < o.cost })), note: i => L[i].note }); if (i < 0) break; at0 = i; const o = L[i]; S.money -= o.cost; Sound.fx('sigil');
      if (o.up) { f.up[o.k] = upped(o.k) + 1; if (o.k === 'well') f.mana += 2; UI.toast(`<strong>${UPGRADES[o.k].n}</strong><span>${UPGRADES[o.k].d}</span>`); } else { if (o.k) f.rack[o.k] = 1; f.own = o.k; UI.toast(`<strong>${myStaff().n}</strong><span>${myStaff().d}</span>`); } Game.store();
    } await UI.say('Mind the ceiling with that.', { name });
  },
  async toys(n) { await UI.say(pickOf(['Everything here moves, except the prices.', 'Do not wind that one. Too late. Well, it will stop by Thursday.']), { name: n.name }); await counter('The Wind-up Works', Object.keys(ITEMS).filter(k => ITEMS[k].toy)); },
  async nima(n) { await UI.say('Hot tea, cold air, fair weights! What will it be?', { name: n.name }); await counter('Nima\'s Stall', Object.keys(ITEMS).filter(k => !ITEMS[k].toy)); },
  async inn(n) { if (!await UI.ask('"Cold out. Sit by the fire a while?"', 'Rest here', 'Not now')) return; await Fx.close(); healAll(); Game.save.rest = 'bazaar'; Game.save.camps.bazaar = 1; Sound.fx('heal'); await wait(500); await Fx.open(); await UI.say('Soup, a blanket, and somebody else\'s cat. Everyone is rested.', { name: n.name }); },
  async bells(n) {
    const S = Game.save, name = n.name, lit3 = Object.keys(PYRES).filter(k => S.pyres?.[k]); if (S.quest === 2) return UI.say('Three fires, and the whole mountain can see its way home. Listen. Even the bells are warmer.', { name });
    if (!S.quest) { await UI.say('You came up the ladders in this wind? Then you may be who I have been waiting for.', { name }); await UI.say('Three great pyres once guided travellers on this mountain: on the mountaintops, in the snows to the west, and in the forest below. All three have gone cold.', { name }); S.quest = 1; S.pyres ||= {}; await UI.say('Light them again. Your staff can do it. Then come back, and I will give you what the monastery has kept for the one who does.', { name }); UI.toast('<strong>The Three Pyres</strong><span>Light the pyres of the mountaintops, the western snows and the forest</span>'); return; }
    if (lit3.length < 3) return UI.say(`${lit3.length ? `I can see ${lit3.length} of them burning! ` : ''}Still dark: ${Object.keys(PYRES).filter(k => !S.pyres[k]).map(k => PYRES[k]).join(', and ')}.`, { name });
    S.quest = 2; Sound.fx('sigil'); await UI.say('I saw the third one catch from this very step. Forty winters I have waited to see that.', { name }); staff().pts += 3; S.money += 600; S.bag.feast += 2; await UI.say('You received 3 star points, 600 buttons and two picnics!'); Game.store();
  },
};
async function lightPyre(id) { const S = Game.save; if (S.pyres?.[id]) return UI.say('The pyre roars. You can feel it from here to your boots.'); if (!S.quest) return UI.say('A great pyre, stone cold. Somebody has swept it, and waited.'); S.pyres[id] = 1; const u = Life.hero; Sound.fx('cast'); Life.burst(u.x, u.z - .8, 'flame', 24, 1.2, 1.4); await wait(500); Sound.fx('sigil'); const n = Object.keys(S.pyres).length; await UI.say(`You touch your staff to the wood, and the pyre of ${PYRES[id]} catches at once. ${n} of 3 are burning.${n === 3 ? ' Mother Ama will want to hear of this.' : ''}`); Game.store(); }
/** The board in the square: a painted plan of the city with every building that matters. */
async function cityMap() {
  const [rx, ry] = regionPos('terraces'), url = paintChart(rx * RW, ry * RH, RW * 2, RH, 10), here = [(pl.X - rx * RW) / 56 * 100, (pl.Z - ry * RH) / 22 * 100];
  await UI.pick({ title: 'Highmarket, capital of the dwarves', cls: 'full city', cols: innerWidth < 560 ? 2 : 3, items: PLACES.map(([n], i) => ({ html: `<i class="pin">${i + 1}</i><strong>${n}</strong>` })), note: i => PLACES[i][3], foot: `<div class="plan" style="background-image:url(${url})">${PLACES.map(([, x, y], i) => `<i class="pin" style="left:${(x + .5) / 56 * 100}%;top:${(y + .5) / 22 * 100}%">${i + 1}</i>`).join('')}<i class="pin me" style="left:${here[0]}%;top:${here[1]}%"></i></div>` });
}
