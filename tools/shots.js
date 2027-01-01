// Dev check: node tools/shots.js <outdir> <part>   part: start | world | menus | bouts0 | bouts1
// Parts are independent, so they can run side by side.
const { chromium } = require('playwright'), path = require('path'), [, , out = '.', part = 'start'] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = []; p.setDefaultTimeout(9000);
  p.on('pageerror', e => errs.push(e.stack)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  const shot = n => p.screenshot({ path: path.join(out, n + '.png') }), key = async (k, n = 1, ms = 90) => { for (let i = 0; i < n; i++) { await p.keyboard.press(k); await p.waitForTimeout(ms); } };
  try {
    const t0 = Date.now(); await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForSelector('.start'); await p.waitForTimeout(400);
    if (part === 'start') {
      console.log('load ms', Date.now() - t0); await shot('title'); await key('z'); await p.waitForSelector('.exiles'); for (const h of ['frodo', 'laszlo', 'taimal', 'smerz']) { await p.waitForTimeout(250); await shot('h_' + h); await key('ArrowRight'); } for (let i = 0; i < 20 && await p.evaluate(() => Game.mode !== 'world'); i++) await key('z', 1, 250); await p.waitForTimeout(1900); await shot('intro'); while (await p.evaluate(() => Game.script)) await key('z');
      console.log('party', await p.evaluate(() => JSON.stringify(Game.save.party)), 'stored', await p.evaluate(() => !!localStorage.getItem(KEY)));
    } else {
      await p.evaluate(() => { document.querySelector('.start').remove(); handlers.length = 0; $('#title').hidden = true; Game.mode = 'world'; SPEED = 20; Object.assign(Game.save, blank(), { started: true }); Game.save.party.push(newMon('shagroot', 12)); Game.place(...centre('hub').map((v, i) => v + (i ? 3 : 0))); });
      const ids = await p.evaluate(() => WORLD.flat());
      if (part === 'world') for (const id of ids) { await p.evaluate(id => { const [x, y] = centre(id); Game.place(x + (id === 'hub' ? 0 : -1), y + (id === 'hub' ? 3 : 1)); document.querySelectorAll('.toast').forEach(e => e.remove()); }, id); await p.waitForTimeout(150); await shot('w_' + id); }
      if (part === 'menus') for (const k of ['party', 'guide', 'map', 'type', 'main']) { await p.evaluate(k => { ORDER.forEach((o, i) => { if (i < 9) Game.save.seen[o] = 1; if (i < 5) { Game.save.caught[o] = 1; if (Game.save.party.length < 6) Game.save.party.push(newMon(o, 9)); } }); Game.save.sigils.woods = 1; Game.run({ party: partyMenu, guide: guideMenu, map: mapMenu, type: typeMenu, main: mainMenu }[k]); }, k); await p.waitForTimeout(150); await shot('m_' + k); if (k === 'party') { await key('z'); await shot('m_detail'); await key('x'); } await key('x'); }
      if (part.startsWith('bouts')) for (const id of ids.filter((i, n) => i !== 'hub' && n % 2 === +part[5])) { await p.evaluate(id => { healAll(); Bout.p = bout({ foes: [newMon(BIOMES[id].sp, 9)], wild: true, where: id }); }, id); await p.waitForSelector('.cmd'); await p.waitForTimeout(150); await shot('b_' + id); await p.evaluate(() => { const r = Math.random; Math.random = () => 0; $('.cmd .item:last-child').click(); setTimeout(() => { Math.random = r; }, 300); }); await p.waitForFunction(() => !Bout.on); await p.waitForTimeout(60); }
    }
  } catch (e) { errs.push(String(e)); await shot('fail_' + part); }
  console.log(part, errs.length ? errs.slice(0, 5) : 'no errors'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
