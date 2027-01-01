// Dev check: node tools/check.js <part>   part: world | balance | play1 | play2 | play2b | finale | heroes | passives | pal | flat | phone <outdir>
const { chromium, devices } = require('playwright'), path = require('path'), part = process.argv[2], out = process.argv[3];
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext(part === 'phone' ? devices['iPhone 13'] : {})).newPage(), errs = []; p.setDefaultTimeout(9000);
  if (['flat', 'play2', 'finale'].includes(part)) await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return k === 'webgl2' ? null : g.call(this, k, ...a); }; });
  p.on('pageerror', e => errs.push(e.stack)); const sane = (ok, m) => { if (!ok) errs.push(m); };
  const setup = lv => p.evaluate(lv => { document.querySelector('.start')?.remove(); handlers.length = 0; $('#title').hidden = true; Game.mode = 'world'; SPEED = 40; Game.save = { ...blank(), started: true }; Game.save.party.push(newMon('shagroot', lv)); const [x, y] = centre('hub'); Game.place(x, y + 3); }, lv);
  const mash = async (until, ms = 45000) => { const t = Date.now(); while (!await p.evaluate(until)) { if (Date.now() - t > ms) throw Error('stuck: ' + until + ' ' + await p.evaluate(() => $('#ui').innerText + '|' + $('#dlg').innerText)); if (!await p.evaluate(() => { const b = document.querySelectorAll('.moves .item'); if (!b.length) return false; const f = Bout.side.foe.m, me = Bout.side.me.m, v = movesOf(me).map(id => MOVES[id][2] * effect(MOVES[id][1], DEX[f.sp].t) * (MOVES[id][1] === DEX[me.sp].t ? 1.25 : 1)); b[v.indexOf(Math.max(...v))].click(); return true; })) await p.keyboard.press('z'); await p.waitForTimeout(8); } };
  try {
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForSelector('.start');
    if (part === 'world') { await setup(5); console.log(await p.evaluate(() => {
      const walk = (x, y) => inside(x, y) && !solid[at(x, y)] && !npcAt(x, y), seen = new Set(), q = [[pl.x, pl.y]]; while (q.length) { const [x, y] = q.pop(); if (!walk(x, y) || seen.has(at(x, y))) continue; seen.add(at(x, y)); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
      const near = (x, y) => Object.values(DIRS).some(([a, b]) => seen.has(at(x + a, y + b))), bad = [...npcs.filter(n => !near(n.x, n.y)).map(n => n.key), ...pickups.filter(k => !seen.has(at(k.x, k.y))).map(k => k.key), ...[...things].filter(([i, t]) => t.type === 'camp' && t.id && !near(i % WW, i / WW | 0)).map(([, t]) => 'camp ' + t.id)];
      const spawn = ORDER.filter(sp => { const [x, y] = centre(HOME[sp]); Game.place(x, y); return !roamers.some(r => r.sp === sp); });
      return { npcs: npcs.length, trainers: npcs.filter(n => n.trainer).length, pickups: pickups.length, unreachable: bad, biomesWithoutTheirCreature: spawn };
    })); }
    if (part === 'balance') console.log(await p.evaluate(() => { // greedy auto-battles at equal level
      const turn = (a, d) => Math.max(...movesOf(a).filter(id => MOVES[id][2]).map(id => { const [, t, w, acc] = MOVES[id]; return (((2 * a.lv / 5 + 2) * w * stat(a, 1) / stat(d, 2) / 50 + 2) * (t === DEX[a.sp].t ? 1.25 : 1) * effect(t, DEX[d.sp].t) * .93) * acc / 100; })), res = {};
      for (const lv of [5, 12, 30]) { const o = {}; let len = 0, n = 0; for (const a of ORDER) { let w = 0; for (const d of ORDER) if (a !== d) { const A = newMon(a, lv), D = newMon(d, lv), ta = Math.ceil(D.hp / turn(A, D)), td = Math.ceil(A.hp / turn(D, A)); if (ta < td || (ta === td && stat(A, 3) >= stat(D, 3))) w++; len += Math.min(ta, td); n++; } o[a] = w; } res['lv' + lv] = { winsOf13: o, avgTurns: +(len / n).toFixed(1) }; } return JSON.stringify(res, null, 0); }));
    if (part === 'play1') {
      await setup(40); await p.evaluate(() => { Game.run(wildBout, { sp: 'bubbird' }); }); await p.waitForFunction(() => Bout.on); await mash(() => !Bout.on && !Game.script); const a = await p.evaluate(() => [Game.save.party[0].xp, Game.save.money]); sane(a[1] > 150, 'no win reward ' + a);
      await p.evaluate(() => { Game.run(fightWarden, npcs.find(n => n.warden === 'archive')); }); await mash(() => Game.save.sigils.archive && !Game.script); sane(await p.evaluate(() => JSON.parse(localStorage.getItem(KEY)).sigils.archive === 1), 'sigil not saved');
      await p.evaluate(() => { const n = npcs.find(n => n.trainer === 'woods'), [dx, dy] = DIRS[n.dir]; Game.place(n.x + dx, n.y + dy); pl.x = n.x + dx; window.__n = n; arrived(); }); await mash(() => Bout.on); await mash(() => !Bout.on && !Game.script); sane(await p.evaluate(() => !!Game.save.beaten[__n.key]), 'trainer not beaten');
    }
    if (part === 'play2') {
      await setup(40); await p.evaluate(() => { const r = Math.random; Math.random = () => .01; window.__r = r; Game.run(wildBout, { sp: 'tinwick' }); }); await p.waitForSelector('.cmd'); await p.click('.cmd .item:nth-child(2)'); await p.click('.item:has-text("Friend Bell")'); await mash(() => !Bout.on && !Game.script); await p.evaluate(() => { Math.random = __r; }); sane(await p.evaluate(() => Game.save.caught.tinwick && Game.save.party.length === 2), 'bell failed');
      await p.evaluate(() => { Game.save.party = [newMon('shagroot', 2), newMon('tinwick', 2)]; Game.save.rest = 'reef'; Game.run(async () => after(await bout({ foes: [newMon('verdrake', 50)], wild: true, where: 'wyrmridge' }))); }); await p.waitForFunction(() => Bout.on); await mash(() => !Bout.on && !Game.script); sane(await p.evaluate(() => Game.region === 'reef' && Game.save.party.every(m => m.hp === maxHp(m))), 'loss recovery');
    }
    if (part === 'finale') {
      await setup(40); await p.evaluate(() => { Game.save.party = ORDER.slice(0, 6).map(k => newMon(k, 38)); for (const id of WORLD.flat()) if (id !== 'hub') Game.save.sigils[id] = 1; Game.run(TALK.champ, npcs.find(n => n.key === 'champ')); }); await mash(() => !Game.script); console.log('finale at level 38, one try without items:', await p.evaluate(() => Game.save.champ ? 'won' : 'lost')); await p.evaluate(() => { Game.save.party = ORDER.slice(0, 6).map(k => newMon(k, 50)); Game.save.champ = 0; Game.run(TALK.champ, npcs.find(n => n.key === 'champ')); }); await mash(() => !Game.script); sane(await p.evaluate(() => Game.save.champ === 1), 'finale not winnable');
    }
    if (part === 'play2b') {
      await setup(40); await p.evaluate(() => { Game.save.party = ORDER.slice(0, 6).map(k => newMon(k, 38)); for (const id of WORLD.flat()) if (id !== 'hub') Game.save.sigils[id] = 1; });
      await p.evaluate(() => { const [x, y] = centre('archive'); Game.place(x, y + 2); roamers = []; }); const y0 = await p.evaluate(() => pl.y); await p.keyboard.down('ArrowDown'); await p.waitForTimeout(700); await p.keyboard.up('ArrowDown'); sane(await p.evaluate(() => pl.y) > y0, 'did not walk');
      console.log('frame ms', await p.evaluate(() => { const t = performance.now(); for (let i = 0; i < 60; i++) drawWorld(cx2, Game.W, Game.H, pl, i / 60, .016, Game.save); return ((performance.now() - t) / 60).toFixed(2); }));
      await p.evaluate(() => Game.store()); await p.reload(); await p.waitForSelector('.start'); sane((await p.innerText('.start')).includes('Continue'), 'no continue'); await p.keyboard.press('z'); await p.waitForFunction(() => Game.mode === 'world'); sane(await p.evaluate(() => sigils() === 14 && Game.save.party.length === 6), 'reload lost state');
    }
    if (part === 'pal' || part === 'flat') {
      sane(await p.evaluate(() => R3.ok) === (part === 'pal'), 'wrong renderer'); await setup(12);
      const r = await p.evaluate(async () => { // walk a long random route through every land; the companion must stay close and out of solid things
        let far = 0, inWall = 0, n = 0; sees = () => false; wildBout = async () => {}; const lands = WORLD.flat();
        for (const id of lands) { const [x, y] = centre(id); Game.place(x, y + (id === 'hub' ? 3 : 1)); roamers = []; for (let i = 0; i < 160; i++) { for (const k in DIRS) held[k] = false; held[Object.keys(DIRS)[(i >> 4) * 7 % 4]] = true; movePlayer(.033); pal.update(.033, pl); n++; if (Math.hypot(pal.x - pl.px / T - .5, pal.z - pl.py / T - .6) > 2.6) far++; if (solid[at(Math.floor(pal.x), Math.floor(pal.z))]) inWall++; } } for (const k in DIRS) held[k] = false;
        const [x, y] = centre('hub'); Game.place(x, y + 3); const t = performance.now(); for (let i = 0; i < 40; i++) drawWorld(cx2, Game.W, Game.H, pl, i / 30, .03, Game.save); return { steps: n, far, inWall, drawMs: +((performance.now() - t) / 40).toFixed(1) };
      }); console.log(JSON.stringify(r)); sane(r.far < r.steps * .02, 'companion lags'); sane(r.inWall < r.steps * .1, 'companion in walls');
      await p.evaluate(() => { Game.save.party[0].hp = 0; pal.update(.03, pl); }); sane(await p.evaluate(() => !pal.on), 'tuckered-out companion still walking'); await p.evaluate(() => { Game.save.party.push(newMon('verdrake', 9)); pal.update(.03, pl); }); sane(await p.evaluate(() => pal.on && pal.sp === 'verdrake'), 'next in line should walk'); if (out) await p.screenshot({ path: path.join(out, part + '.png') });
    }
    if (part === 'heroes') for (let i = 0; i < 4; i++) { // each character, chosen through the real menus, lands in its own corner
      if (i) { await p.evaluate(() => localStorage.clear()); await p.addInitScript(() => localStorage.clear()); await p.reload(); await p.waitForSelector('.start'); } await p.evaluate(() => { SPEED = 20; }); await p.click('.start .item:first-child'); await p.click(`.exiles .item:nth-child(${i + 1})`); await p.waitForSelector('.choice'); await p.click('.choice .item'); await p.waitForFunction(() => Game.mode === 'world'); if (out) { await p.waitForTimeout(600); await p.screenshot({ path: path.join(out, `s_${i}.png`) }); } await mash(() => !Game.script);
      const r = await p.evaluate(() => ({ hero: Game.save.hero, land: Game.region, corner: regionPos(Game.region).join(), with: Game.save.party.map(m => m.sp).join(), look: FOLK.player === FOLK['hero_' + Game.save.hero], rest: Game.save.rest, saved: JSON.parse(localStorage.getItem(KEY)).hero })); console.log(JSON.stringify(r)); sane(r.corner === ['0,2', '4,2', '0,0', '4,0'][i] && r.look && r.rest === r.land && r.saved === r.hero && r.with === await p.evaluate(() => BIOMES[Game.region].sp), 'bad start ' + JSON.stringify(r));
    }
    if (part === 'passives') {
      await setup(20); console.log(JSON.stringify(await p.evaluate(async () => {
        const S = Game.save, out = {}, as = k => { S.hero = k; }; S.party.push(newMon('tinwick', 20)); const [a, b] = S.party;
        as(''); const ha = maxHp(a), hb = maxHp(b); as('frodo'); out.frodo = [maxHp(a) - ha, maxHp(b) - hb, maxHp(newMon('shagroot', 20)) - ha]; healAll(); a.hp -= 10; reorder(() => S.party.reverse()); out.lead = [maxHp(b) - hb, maxHp(a) - ha, b.hp === maxHp(b), a.hp === ha - 10];
        as(''); out.price = Object.keys(ITEMS).map(priceOf); as('laszlo'); out.laszlo = Object.keys(ITEMS).map(priceOf);
        const avg = k => { as(k); let g = 0, n = 0; for (let i = 0; i < 20000; i++) { const r = lucky(100); g += r.g; n += !!r.item; } return [Math.round(g / 20000), +(n / 20000).toFixed(2)]; }; out.smerz = avg('smerz'); out.others = avg('frodo'); return out;
      })));
      const r = await p.evaluate(async () => { // Taimal flees ten times out of ten, from a far faster foe and with the worst dice
        Game.save.hero = 'taimal'; healAll(); const dice = Math.random; let ok = 0; for (let i = 0; i < 10; i++) { const q = bout({ foes: [newMon('quereel', 50)], wild: true, where: 'reef' }); while (!$('.cmd')) await new Promise(r => setTimeout(r, 5)); Math.random = () => .999; $('.cmd .item:last-child').click(); ok += await q === 'run'; Math.random = dice; } return ok; }); console.log('taimal fled', r, '/ 10'); sane(r === 10, 'taimal was caught');
    }
    if (part === 'phone') {
      const shot = n => p.screenshot({ path: path.join(out, 'p_' + n + '.png') }); await p.waitForTimeout(300); await shot('title'); await p.tap('.start .item'); await p.waitForSelector('.exiles'); await p.waitForTimeout(300); await shot('hero'); await p.tap('.x'); await p.waitForSelector('.start'); await setup(20); await p.evaluate(() => { SPEED = 20; const [x, y] = centre('coffee'); Game.place(x - 1, y + 1); document.querySelectorAll('.toast').forEach(e => e.remove()); Game.save.party.push(newMon('tomewing', 20), newMon('verdrake', 18)); ORDER.forEach(k => { Game.save.seen[k] = 1; }); }); await p.waitForTimeout(200); await shot('world');
      for (const [n, f] of [['guide', 'guideMenu'], ['map', 'mapMenu'], ['party', 'partyMenu']]) { await p.evaluate(f => { Game.run(eval(f)); }, f); await p.waitForTimeout(150); await shot(n); if (n === 'party') { await p.tap('.item'); await p.waitForTimeout(100); await shot('detail'); await p.tap('.x'); await p.waitForTimeout(60); } await p.tap('.x'); await p.waitForTimeout(80); }
      await p.evaluate(() => { Game.run(wildBout, { sp: 'baristowl' }); }); await p.waitForSelector('.cmd'); await p.waitForTimeout(150); await shot('bout'); await p.tap('.cmd .item'); await p.waitForSelector('.moves'); await shot('moves');
      const over = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); sane(!over, 'page overflows');
    }
  } catch (e) { errs.push(String(e)); }
  console.log(part, errs.length ? errs.slice(0, 5) : 'ok'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
