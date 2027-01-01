'use strict';
// ---------- Types: each beats two and is resisted by what beats it ----------
const TYPES = {
  Ember: { c: '#d9683a', beats: ['Leaf', 'Steel'] },
  Tide: { c: '#3f8aa3', beats: ['Ember', 'Revel'] },
  Leaf: { c: '#74853a', beats: ['Tide', 'Mystic'] },
  Mystic: { c: '#73599b', beats: ['Steel', 'Tide'] },
  Steel: { c: '#6f7886', beats: ['Leaf', 'Revel'] },
  Revel: { c: '#bd4453', beats: ['Mystic', 'Ember'] },
  Plain: { c: '#97836c', beats: [] },
};
const effect = (atk, def) => TYPES[atk].beats.includes(def) ? 2
  : TYPES[def].beats.includes(atk) || (atk === def) ? 0.5 : 1;

// ---------- Moves: [name, type, power, accuracy, effect, blurb] ----------
// effects: foe:stat:-n  self:stat:+n  heal:frac  drain:frac  scorch:chance  daze:chance
const MOVES = {
  papercut: ['Paper Cut', 'Mystic', 42, 100, '', 'Small, and it stings for days.'],
  spoiler: ['Spoiler', 'Plain', 0, 100, 'foe:def:-1', 'Tells the foe the ending. Lowers Guard.'],
  pressedleaf: ['Pressed Leaf', 'Leaf', 60, 100, '', 'Flings a bookmark fern.'],
  plottwist: ['Plot Twist', 'Mystic', 85, 95, 'daze:.3', 'Nobody saw it coming. May daze.'],
  mutter: ['Old Mutter', 'Mystic', 42, 100, '', 'A grumble with real magic in it.'],
  nap: ['Power Nap', 'Plain', 0, 100, 'heal:.45', 'Dozes off and recovers health.'],
  meteorite: ['Pocket Meteor', 'Ember', 62, 95, 'scorch:.2', 'Kept under the hat. May scorch.'],
  starfall: ['Starfall', 'Mystic', 88, 92, '', 'The whole sky, all at once.'],
  flare: ['Flare', 'Ember', 42, 100, 'scorch:.1', 'A lick of corona. May scorch.'],
  dimming: ['Dimming', 'Plain', 0, 100, 'foe:atk:-1', 'Noon goes dark. Lowers Might.'],
  sundial: ['Sundial Slam', 'Steel', 60, 100, '', 'Brings the hour down hard.'],
  totality: ['Totality', 'Ember', 92, 90, 'scorch:.3', 'The full eclipse. May scorch.'],
  froth: ['Froth', 'Tide', 42, 100, '', 'A faceful of bubbles.'],
  stare: ['Wide Stare', 'Plain', 0, 100, 'foe:def:-1', 'It never blinks. Lowers Guard.'],
  squawk: ['Party Squawk', 'Revel', 60, 100, 'daze:.15', 'Extremely loud. May daze.'],
  bathbomb: ['Bath Bomb', 'Tide', 86, 92, '', 'Fizz, then boom.'],
  rustle: ['Rustle', 'Leaf', 42, 100, '', 'Something in the bush moved.'],
  burrow: ['Root In', 'Plain', 0, 100, 'self:def:1', 'Digs in. Raises Guard.'],
  antler: ['Antler Rush', 'Plain', 64, 100, '', 'Branches first, questions later.'],
  overgrow: ['Overgrow', 'Leaf', 84, 95, 'drain:.3', 'Swallows the foe in green. Drains.'],
  slap: ['Tail Slap', 'Tide', 42, 100, '', 'Wet and surprisingly personal.'],
  tiphat: ['Tip of the Hat', 'Plain', 0, 100, 'self:atk:1', 'Composure. Raises Might.'],
  brolly: ['Brolly Jab', 'Steel', 60, 100, '', 'A gentleman is always prepared.'],
  hightide: ['High Tide', 'Tide', 86, 95, '', 'The sea arrives on schedule.'],
  jingle: ['Jingle', 'Revel', 42, 100, '', 'Every bell on the skirt at once.'],
  fanfare: ['Fanfare', 'Plain', 0, 100, 'self:atk:1', 'Plays its own entrance. Raises Might.'],
  firedance: ['Fire Dance', 'Ember', 60, 100, 'scorch:.2', 'Six torches, two claws. May scorch.'],
  carnival: ['Grand Carnival', 'Revel', 90, 92, 'daze:.2', 'Eight limbs of celebration. May daze.'],
  petalslap: ['Petal Slap', 'Leaf', 42, 100, '', 'The flower does the hitting.'],
  sixhug: ['Six-Arm Squeeze', 'Plain', 62, 100, 'daze:.2', 'A hug with too many arms. May daze.'],
  fullbloom: ['Full Bloom', 'Leaf', 88, 92, 'foe:def:-1', 'The eye opens. Lowers Guard.'],
  riddle: ['Riddle', 'Plain', 0, 100, 'foe:spd:-1', 'The foe stops to think. Lowers Speed.'],
  ripple: ['Ripple', 'Tide', 42, 100, '', 'A question, spreading outward.'],
  paradox: ['Paradox', 'Mystic', 60, 100, 'daze:.2', 'This move will miss. May daze.'],
  whirlpool: ['Coiling Deep', 'Tide', 84, 95, 'drain:.25', 'Round and round and down. Drains.'],
  hotcup: ['Hot Cup', 'Revel', 42, 100, 'scorch:.15', 'Served at once. May scorch.'],
  refill: ['Free Refill', 'Plain', 0, 100, 'heal:.45', 'On the house. Recovers health.'],
  darkroast: ['Dark Roast', 'Ember', 60, 100, 'scorch:.25', 'Notes of ash and regret. May scorch.'],
  rush: ['Morning Rush', 'Revel', 86, 95, 'self:spd:1', 'Every order at once. Raises Speed.'],
  clank: ['Clank', 'Steel', 42, 100, '', 'Metal arm, simple plan.'],
  overclock: ['Overclock', 'Plain', 0, 100, 'self:spd:2', 'Runs hot. Sharply raises Speed.'],
  sparkplug: ['Spark Plug', 'Ember', 60, 100, 'scorch:.2', 'Handle with gloves. May scorch.'],
  pistons: ['Piston Barrage', 'Steel', 86, 95, '', 'Both arms, full steam.'],
  decree: ['Royal Decree', 'Plain', 0, 100, 'foe:atk:-1', 'It is so ordered. Lowers Might.'],
  swordtap: ['Sword Tap', 'Steel', 44, 100, '', 'Arise. Or rather, do not.'],
  banquet: ['Banquet Toss', 'Revel', 60, 100, '', 'Throws the good silverware.'],
  crownfall: ['Crownfall', 'Steel', 90, 92, '', 'Heavy is the head, and the hat.'],
  embercough: ['Ember Cough', 'Ember', 44, 100, 'scorch:.1', 'It was only clearing its throat.'],
  loom: ['Loom', 'Plain', 0, 100, 'foe:def:-1', 'Is very large, nearby. Lowers Guard.'],
  wingbuffet: ['Wing Buffet', 'Plain', 66, 100, '', 'A gale with edges.'],
  wyrmfire: ['Wyrmfire', 'Ember', 94, 90, 'scorch:.25', 'The mountain glows. May scorch.'],
  thornkiss: ['Thorn Toss', 'Leaf', 42, 100, '', 'Roses, stems first.'],
  lullaby: ['Meadow Song', 'Plain', 0, 100, 'heal:.45', 'A tune that mends. Recovers health.'],
  pollenhex: ['Pollen Hex', 'Mystic', 60, 100, 'daze:.25', 'Sparkles. Sneezes. May daze.'],
  bouquet: ['Grand Bouquet', 'Leaf', 86, 95, 'drain:.25', 'Every flower at once. Drains.'],
};

// ---------- Creatures ----------
// st: [health, might, guard, speed]   bust: art is cropped at the waist, so it stands behind foliage
const DEX = {
  tomewing: { n: 'Tomewing', t: 'Mystic', st: [68, 78, 62, 92], m: ['papercut', 'spoiler', 'pressedleaf', 'plottwist'], fly: 1, d: 'Flies by flapping its covers. The eye beneath reads whoever is reading it.' },
  grumbeard: { n: 'Grumbeard', t: 'Mystic', st: [82, 88, 78, 44], m: ['mutter', 'nap', 'meteorite', 'starfall'], d: 'Has been awake since the first star and is not happy about it.' },
  umbrasol: { n: 'Umbrasol', t: 'Ember', st: [66, 90, 64, 80], m: ['flare', 'dimming', 'sundial', 'totality'], fly: 1, d: 'A pocket eclipse. Flowers turn to face it, then think better of it.' },
  bubbird: { n: 'Bubbird', t: 'Tide', st: [84, 70, 72, 70], m: ['froth', 'stare', 'squawk', 'bathbomb'], d: 'Permanently startled. Blows bubbles when it is trying to look calm.' },
  shagroot: { n: 'Shagroot', t: 'Leaf', st: [94, 74, 84, 42], m: ['rustle', 'burrow', 'antler', 'overgrow'], d: 'Hikers have sat on one for an entire lunch without noticing.' },
  bowlerfin: { n: 'Bowlerfin', t: 'Tide', st: [74, 82, 66, 76], m: ['slap', 'tiphat', 'brolly', 'hightide'], d: 'Walks to work every morning. Nobody has found out where it works.' },
  clawnival: { n: 'Clawnival', t: 'Revel', st: [78, 88, 74, 62], m: ['jingle', 'fanfare', 'firedance', 'carnival'], d: 'Where it dances, a festival starts. Where it stops, clean-up starts.' },
  bloomonitor: { n: 'Bloomonitor', t: 'Leaf', st: [86, 84, 72, 56], m: ['petalslap', 'stare', 'sixhug', 'fullbloom'], d: 'One eye is a flower. It waves with whichever arm is free.' },
  quereel: { n: 'Quereel', t: 'Tide', st: [70, 76, 60, 96], m: ['ripple', 'riddle', 'paradox', 'whirlpool'], swim: 1, d: 'Curls into a question mark and waits. It already knows the answer.' },
  baristowl: { n: 'Baristowl', t: 'Revel', st: [88, 72, 78, 58], m: ['hotcup', 'refill', 'darkroast', 'rush'], d: 'Works the night shift. Never spills, never writes your name correctly.' },
  tinwick: { n: 'Tinwick', t: 'Steel', st: [72, 78, 92, 60], m: ['clank', 'overclock', 'sparkplug', 'pistons'], d: 'Built to screw caps on jars. Has since developed opinions.' },
  regalion: { n: 'Regalion', t: 'Steel', st: [90, 86, 86, 38], m: ['swordtap', 'decree', 'banquet', 'crownfall'], d: 'Rules any place it happens to be sitting. Bow, and it nods back.' },
  verdrake: { n: 'Verdrake', t: 'Ember', st: [88, 94, 76, 66], m: ['embercough', 'loom', 'wingbuffet', 'wyrmfire'], bust: 1, d: 'Nests on the high ridge and collects nothing. The gold is a rumour.' },
  posybelle: { n: 'Posybelle', t: 'Leaf', st: [76, 80, 70, 78], m: ['thornkiss', 'lullaby', 'pollenhex', 'bouquet'], bust: 1, d: 'A meadow spirit. The bouquet is never the same flowers twice.' },
};
const LEARN = [1, 1, 8, 16];
const ORDER = Object.keys(DEX);

// ---------- Biomes ----------
// g: ground base/dark/light   p: path a/b   l: liquid deep/mid/shine   t: tall grass dark/mid/light + tips
const BIOMES = {
  hub: { n: 'Crossing Green', g: ['#a9b36b', '#9ba65f', '#bcc47e'], p: ['#ecd6a8', '#d6ba86'], l: ['#4b8ba0', '#6cb0bd', '#e4f5ea'], t: ['#62803f', '#86a04e', '#b7c56f', ['#fff6df']], sky: ['#bfe0dc', '#e8f0d8'], fx: 'petal', walls: ['tree', 'bushy'], props: ['daisies'], song: [0, 96, 'maj'] },
  observatory: { n: 'Stargazer Heights', sp: 'grumbeard', g: ['#56648a', '#4b587c', '#64739a'], p: ['#9a9dbb', '#8286a8'], l: ['#26345e', '#35508a', '#a9c7e8'], t: ['#2f3c66', '#5f78a8', '#8fa9cf', ['#f6cf5b']], sky: ['#2b2f57', '#5a5f92'], fx: 'star', walls: ['nightpine', 'moonrock'], props: ['crystal', 'moonrock'], mark: 'observatory', song: [9, 76, 'min'],
    w: 'Selene', wl: 'Shh. The sky is mid-sentence. If you must interrupt it, do it properly: with a bout.', wd: 'Hm! You shine brighter than half my catalogue. Take the Star Sigil.', sig: 'Star Sigil', f: 'Grumbeards only look cross. All right, they are cross. But they come when it gets dark.' },
  wyrmridge: { n: 'Wyrmridge', sp: 'verdrake', g: ['#dbe3e2', '#c5d1d5', '#f0f3ec'], p: ['#aba2a0', '#968c8d'], l: ['#6fa3b8', '#a0cdd6', '#f4fcfa'], t: ['#5f858c', '#9bbabb', '#e4eee8', ['#ffffff']], sky: ['#9fb9cc', '#e3e8e6'], fx: 'snow', walls: ['peak', 'snowpine'], props: ['snowpine', 'bones'], mark: 'nest', song: [2, 84, 'min'],
    w: 'Halvard', wl: 'Every step up here is earned. So is this sigil. Show me your footing!', wd: 'Ha! The mountain did not move, but I did. The Wyrm Sigil is yours.', sig: 'Wyrm Sigil', f: 'Verdrakes do not hoard gold. They hoard peace and quiet, and you are spending it.' },
  archive: { n: 'The Open Archive', sp: 'tomewing', g: ['#dccbab', '#c6b18d', '#e9dcc0'], gp: 'flag', p: ['#aa4b4b', '#8f3b41'], l: ['#352649', '#4d3a6b', '#8a74b0'], t: ['#a08a64', '#eadcba', '#fffaf0', ['#a8494a', '#4d3a6b']], sky: ['#e8d2a8', '#f6ead0'], fx: 'page', walls: ['shelf', 'column'], props: ['books', 'column'], mark: 'library', song: [5, 88, 'maj'],
    w: 'Ferris Quill', wl: 'Overdue! Everyone who walks in here is overdue for something. In your case, a lesson.', wd: 'Well argued. I shall file that under Losses, Instructive. Here, the Page Sigil.', sig: 'Page Sigil', f: 'Wild Tomewings shelve themselves at night. In the wrong order, mostly.' },
  castle: { n: 'Crownfall Keep', sp: 'regalion', g: ['#93a767', '#859959', '#a1b473'], gp: 'mow', p: ['#cfc3ac', '#b6a88f'], l: ['#3b6580', '#5488a0', '#cfe7e6'], t: ['#55733f', '#7c9a50', '#aebf6c', ['#c9505a', '#c9505a', '#fff6df']], sky: ['#c8b6cf', '#f1dfc8'], fx: 'petal', walls: ['hedge', 'rampart'], props: ['banner', 'topiary'], mark: 'castle', song: [7, 92, 'maj'],
    w: 'Dame Orla', wl: 'You stand before the Keep. I stand in front of it. One of us will have to move.', wd: 'I yield, and I do not do it often. Wear the Crown Sigil with a straight back.', sig: 'Crown Sigil', f: 'There are forty Regalions in the keep and every one of them is the king.' },
  caldera: { n: 'Eclipse Caldera', sp: 'umbrasol', g: ['#6b4b52', '#5c3f48', '#7e5a5c'], p: ['#dfae6b', '#c8924f'], l: ['#c8442a', '#ee8a3a', '#ffd978'], t: ['#7c2f30', '#d2623a', '#f3b04e', ['#ffe08a']], sky: ['#3a2038', '#d9683a'], fx: 'ash', walls: ['spire', 'spire2'], props: ['emberbush', 'spire'], mark: 'eclipse', song: [4, 100, 'phr'],
    w: 'Ignacia', wl: 'It is always noon here, and always midnight. Pick one and fight me under it!', wd: 'You burned clean. The Eclipse Sigil has been waiting for somebody like that.', sig: 'Eclipse Sigil', f: 'Do not look directly at an Umbrasol. It gets shy.' },
  woods: { n: 'Mossback Woods', sp: 'shagroot', g: ['#7f8d50', '#717f46', '#909d5d'], p: ['#bb9f70', '#a2875a'], l: ['#38564b', '#4f7763', '#a9c79f'], t: ['#435430', '#6f8440', '#a5b55e', ['#c98a5a']], sky: ['#9fb58a', '#dfe3b4'], fx: 'leaf', walls: ['oldtree', 'mosspine'], props: ['mushroom', 'stump', 'mosspine'], mark: 'hollow', song: [2, 80, 'dor'],
    w: 'Bramwell', wl: 'I had been standing still for three days, you know. Worth it, if you make this interesting.', wd: 'Lovely. Now I shall stand still somewhere else. The Moss Sigil, as promised.', sig: 'Moss Sigil', f: 'If a bush blinks at you, say good morning. It is only polite.' },
  meadow: { n: 'Bouquet Meadows', sp: 'posybelle', g: ['#bccb7c', '#adbd6d', '#cfda93'], p: ['#f0deb8', '#dcc496'], l: ['#4f97ae', '#74bac6', '#eefaf0'], t: ['#668a4a', '#94b45e', '#c4d584', ['#e98a8f', '#fff6df', '#f6cf5b', '#dc6a62']], sky: ['#bfe3e6', '#fbeecb'], fx: 'petal', walls: ['blossom', 'bushy'], props: ['daisies', 'tulips', 'blossom'], mark: 'windmill', song: [7, 104, 'maj'],
    w: 'Linnet', wl: 'Oh, mind the tulips! Actually, do not. We can replant. Let us have a proper bout!', wd: 'That was beautiful. Like a good storm. The Petal Sigil is yours.', sig: 'Petal Sigil', f: 'A Posybelle gave me a flower once. It is still growing. I had to move house.' },
  bazaar: { n: 'Lantern Bazaar', sp: 'clawnival', g: ['#deb083', '#cf9c6d', '#eac59a'], gp: 'tile', p: ['#b84a50', '#9a3a46'], l: ['#236d70', '#37918c', '#ffe6a0'], t: ['#98343f', '#e07a5f', '#f6cf5b', ['#f6cf5b', '#3f8aa3']], sky: ['#7a3a5a', '#f0a868'], fx: 'confetti', walls: ['stall', 'lantern'], props: ['pots', 'lantern', 'drum'], mark: 'stage', song: [0, 120, 'mix'],
    w: 'Jubilee', wl: 'You there! Yes! The crowd wants a show and you are wearing the right shoes!', wd: 'Encore! No? Then take a bow, and take the Lantern Sigil with you.', sig: 'Lantern Sigil', f: 'The festival ends at dawn. It has been about to be dawn for nine years.' },
  rustworks: { n: 'The Rustworks', sp: 'tinwick', g: ['#a89a90', '#94857c', '#b9aba0'], gp: 'plate', p: ['#7c7f8b', '#6b6d79'], l: ['#39705f', '#58a78a', '#c9efb8'], t: ['#6b3f35', '#b56f48', '#d99a62', ['#8b93a0', '#f6cf5b']], sky: ['#8c8791', '#dcb793'], fx: 'spark', walls: ['scrap', 'pipes'], props: ['barrel', 'scrap', 'gear'], mark: 'factory', song: [4, 112, 'min'],
    w: 'Cog Mabry', wl: 'Everything in this yard was broken till I got to it. Hold still a moment.', wd: 'Well, I am dented. Good work. Here: one Gear Sigil, hand-filed.', sig: 'Gear Sigil', f: 'Tinwicks fix things nobody asked them to fix. My hat has gears now.' },
  jungle: { n: 'Sixhand Jungle', sp: 'bloomonitor', g: ['#68a283', '#5a9275', '#79b292'], p: ['#d2be90', '#baa577'], l: ['#2b6265', '#3f8a89', '#aee0c6'], t: ['#28604e', '#4a9370', '#8fc88c', ['#dc6a62']], sky: ['#6fb5a4', '#e2eec0'], fx: 'leaf', walls: ['palm', 'giantflower'], props: ['giantflower', 'fern', 'palm'], mark: 'greenhouse', song: [9, 108, 'dor'],
    w: 'Tamsin Vale', wl: 'Everything here grabs. The vines, the flowers, me. Ready?', wd: 'You slipped every hand I had. The Bloom Sigil, before something eats it.', sig: 'Bloom Sigil', f: 'Shake hands with a Bloomonitor and set aside the whole afternoon.' },
  springs: { n: 'Bubble Springs', sp: 'bubbird', g: ['#e0c0ba', '#d0aba8', '#efd6cf'], p: ['#f6ead9', '#e2d0bb'], l: ['#6fb7c6', '#a5dbe0', '#ffffff'], t: ['#9a6f7c', '#cf9fa3', '#f6dcd6', ['#ffffff', '#a5dbe0']], sky: ['#bfe3ea', '#f9e3dc'], fx: 'bubble', walls: ['puff', 'geyser'], props: ['geyser', 'towels', 'puff'], mark: 'bathtub', song: [5, 100, 'maj'],
    w: 'Sudsworth', wl: 'House rules: no running, no diving, and no leaving without a bout.', wd: 'I am wrung out. Lovely. The Bubble Sigil. Dry it before you polish it.', sig: 'Bubble Sigil', f: 'The Bubbirds heat the water. I have decided not to ask how.' },
  wharf: { n: 'Bowler Wharf', sp: 'bowlerfin', g: ['#edd9a9', '#dcc48f', '#f7eac6'], p: ['#b58358', '#8f6240'], pp: 'plank', l: ['#3a789a', '#5aa3b8', '#e2f5ea'], t: ['#84904e', '#b5bb6c', '#e0dd96', ['#f7eac6']], sky: ['#a9d3dd', '#f7ebca'], fx: 'spray', walls: ['crates', 'streetlamp'], props: ['barrel', 'streetlamp', 'crates'], mark: 'hatshop', song: [0, 90, 'mix'],
    w: 'Mr. Penhaligon', wl: 'You are four minutes early. Splendid. I do so enjoy an unhurried bout.', wd: 'My hat is off to you, which I assure you is a great honour. The Tide Sigil.', sig: 'Tide Sigil', f: 'The 8:15 Bowlerfin is late. Should we be worried? It has never been late.' },
  reef: { n: 'Riddle Reef', sp: 'quereel', g: ['#7fb9af', '#6da69e', '#96cabe'], p: ['#f2e3c5', '#dcc8a4'], l: ['#284a76', '#3a6d98', '#a5d6e2'], t: ['#2a6363', '#4e9a86', '#a6d8ae', ['#e98a8f']], sky: ['#4f93ac', '#bfe3d8'], fx: 'bubble', walls: ['coral', 'coral2'], props: ['coral', 'shell', 'coral2'], mark: 'question', song: [9, 84, 'maj'],
    w: 'Enigma Jones', wl: 'What has two sides, one winner, and starts right now?', wd: 'The answer was you. It is so rarely you! Take the Riddle Sigil.', sig: 'Riddle Sigil', f: 'I asked a Quereel the meaning of life. It looked at me and became a question mark.' },
  coffee: { n: 'Steamcup Terrace', sp: 'baristowl', g: ['#ba906b', '#a87f5c', '#cba37d'], p: ['#f2e2c7', '#dec9a8'], l: ['#50301f', '#7b4a34', '#e0bd94'], t: ['#456038', '#6f8f50', '#a2b86c', ['#b5443f']], sky: ['#d9a982', '#f7e6c8'], fx: 'steam', walls: ['coffeetree', 'sacks'], props: ['sacks', 'cafetable', 'coffeetree'], mark: 'teapot', song: [5, 78, 'dor'],
    w: 'Perpetua', wl: 'Sit, sit. No? Standing, then. I take my coffee black and my bouts to go.', wd: 'Strong finish. The Roast Sigil, and the next cup is on me.', sig: 'Roast Sigil', f: 'I ordered a small one. The owl looked disappointed, so now I have a large one.' },
};
const WORLD = [
  ['observatory', 'wyrmridge', 'archive', 'castle', 'caldera'],
  ['woods', 'meadow', 'hub', 'bazaar', 'rustworks'],
  ['jungle', 'springs', 'wharf', 'reef', 'coffee'],
];
const HOME = Object.fromEntries(Object.entries(BIOMES).filter(([, b]) => b.sp).map(([k, b]) => [b.sp, k]));

const ITEMS = {
  bell: { n: 'Friend Bell', cost: 60, d: 'Ring it at a wild Oddling to invite it along.' },
  tonic: { n: 'Tonic', cost: 50, d: 'Restores 40 health.', heal: 40 },
  feast: { n: 'Picnic', cost: 140, d: 'Restores all health and clears scorch and daze.', heal: 999 },
  tea: { n: 'Wake-up Tea', cost: 120, d: 'Rouses a tuckered-out Oddling at half health.', wake: 1 },
};
const TRAINERS = [
  ['Pip', 'You looked at me! That means a bout. Those are the rules.', 'I should stop making eye contact.'],
  ['Hollis', 'I have been practising that entrance all day.', 'The entrance was the best part.'],
  ['Wren', 'Quick one before lunch?', 'I will be eating lunch sadly.'],
  ['Odalys', 'My Oddlings are restless. Yours look willing.', 'Well, now mine are asleep.'],
  ['Barnaby', 'I got lost here last spring. Might as well bout.', 'Still lost, and now I have lost.'],
  ['Fenn', 'I bet my sandwich I can beat you.', 'It was egg. You would not have liked it.'],
  ['Marguerite', 'You have the walk of somebody with sigils.', 'The walk does not lie.'],
  ['Tobias', 'My gran says I am unbeatable!', 'Please do not tell my gran.'],
];

// ---------- Stats ----------
const maxHp = m => Math.floor(DEX[m.sp].st[0] * 2 * m.lv / 100) + m.lv + 12;
const stat = (m, i) => Math.floor(DEX[m.sp].st[i] * 2 * m.lv / 100) + 5;
const xpNeed = lv => 20 * lv;
const movesOf = m => DEX[m.sp].m.filter((_, i) => m.lv >= LEARN[i]);
const newMon = (sp, lv) => { const m = { sp, lv, xp: 0, hp: 0, st: '' }; m.hp = maxHp(m); return m; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = n => Math.floor(Math.random() * n);
const pickOf = a => a[rnd(a.length)];
