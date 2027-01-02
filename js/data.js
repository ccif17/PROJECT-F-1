'use strict';
// ---------- Moves: [name, look, power, accuracy, effect, blurb]. look only picks the particles ----------
// effects: foe:stat:-n  self:stat:+n  heal:frac  drain:frac  scorch:chance  daze:chance
const MOVES = {
  papercut: ['Paper Cut', 'orb', 42, 100, '', 'Small, and it stings for days.'],
  spoiler: ['Spoiler', 'bump', 0, 100, 'foe:def:-1', 'Tells the foe the ending. Lowers Guard.'],
  pressedleaf: ['Pressed Leaf', 'leaf', 60, 100, '', 'Flings a bookmark fern.'],
  plottwist: ['Plot Twist', 'orb', 85, 95, 'daze:.3', 'Nobody saw it coming. May daze.'],
  mutter: ['Old Mutter', 'orb', 42, 100, '', 'A grumble with real magic in it.'],
  nap: ['Power Nap', 'bump', 0, 100, 'heal:.45', 'Dozes off and recovers health.'],
  meteorite: ['Pocket Meteor', 'flame', 62, 95, 'scorch:.2', 'Kept under the hat. May scorch.'],
  starfall: ['Starfall', 'orb', 88, 92, '', 'The whole sky, all at once.'],
  flare: ['Flare', 'flame', 42, 100, 'scorch:.1', 'A lick of corona. May scorch.'],
  dimming: ['Dimming', 'bump', 0, 100, 'foe:atk:-1', 'Noon goes dark. Lowers Might.'],
  sundial: ['Sundial Slam', 'bolt', 60, 100, '', 'Brings the hour down hard.'],
  totality: ['Totality', 'flame', 92, 90, 'scorch:.3', 'The full eclipse. May scorch.'],
  froth: ['Froth', 'drop', 42, 100, '', 'A faceful of bubbles.'],
  stare: ['Wide Stare', 'bump', 0, 100, 'foe:def:-1', 'It never blinks. Lowers Guard.'],
  squawk: ['Party Squawk', 'note', 60, 100, 'daze:.15', 'Extremely loud. May daze.'],
  bathbomb: ['Bath Bomb', 'drop', 86, 92, '', 'Fizz, then boom.'],
  rustle: ['Rustle', 'leaf', 42, 100, '', 'Something in the bush moved.'],
  burrow: ['Root In', 'bump', 0, 100, 'self:def:1', 'Digs in. Raises Guard.'],
  antler: ['Antler Rush', 'bump', 64, 100, '', 'Branches first, questions later.'],
  overgrow: ['Overgrow', 'leaf', 84, 95, 'drain:.3', 'Swallows the foe in green. Drains.'],
  slap: ['Tail Slap', 'drop', 42, 100, '', 'Wet and surprisingly personal.'],
  tiphat: ['Tip of the Hat', 'bump', 0, 100, 'self:atk:1', 'Composure. Raises Might.'],
  brolly: ['Brolly Jab', 'bolt', 60, 100, '', 'A gentleman is always prepared.'],
  hightide: ['High Tide', 'drop', 86, 95, '', 'The sea arrives on schedule.'],
  jingle: ['Jingle', 'note', 42, 100, '', 'Every bell on the skirt at once.'],
  fanfare: ['Fanfare', 'bump', 0, 100, 'self:atk:1', 'Plays its own entrance. Raises Might.'],
  firedance: ['Fire Dance', 'flame', 60, 100, 'scorch:.2', 'Six torches, two claws. May scorch.'],
  carnival: ['Grand Carnival', 'note', 90, 92, 'daze:.2', 'Eight limbs of celebration. May daze.'],
  petalslap: ['Petal Slap', 'leaf', 42, 100, '', 'The flower does the hitting.'],
  sixhug: ['Six-Arm Squeeze', 'bump', 62, 100, 'daze:.2', 'A hug with too many arms. May daze.'],
  fullbloom: ['Full Bloom', 'leaf', 88, 92, 'foe:def:-1', 'The eye opens. Lowers Guard.'],
  riddle: ['Riddle', 'bump', 0, 100, 'foe:spd:-1', 'The foe stops to think. Lowers Speed.'],
  ripple: ['Ripple', 'drop', 42, 100, '', 'A question, spreading outward.'],
  paradox: ['Paradox', 'orb', 60, 100, 'daze:.2', 'This move will miss. May daze.'],
  whirlpool: ['Coiling Deep', 'drop', 84, 95, 'drain:.25', 'Round and round and down. Drains.'],
  hotcup: ['Hot Cup', 'note', 42, 100, 'scorch:.15', 'Served at once. May scorch.'],
  refill: ['Free Refill', 'bump', 0, 100, 'heal:.45', 'On the house. Recovers health.'],
  darkroast: ['Dark Roast', 'flame', 60, 100, 'scorch:.25', 'Notes of ash and regret. May scorch.'],
  rush: ['Morning Rush', 'note', 86, 95, 'self:spd:1', 'Every order at once. Raises Speed.'],
  clank: ['Clank', 'bolt', 42, 100, '', 'Metal arm, simple plan.'],
  overclock: ['Overclock', 'bump', 0, 100, 'self:spd:2', 'Runs hot. Sharply raises Speed.'],
  sparkplug: ['Spark Plug', 'flame', 60, 100, 'scorch:.2', 'Handle with gloves. May scorch.'],
  pistons: ['Piston Barrage', 'bolt', 86, 95, '', 'Both arms, full steam.'],
  decree: ['Royal Decree', 'bump', 0, 100, 'foe:atk:-1', 'It is so ordered. Lowers Might.'],
  swordtap: ['Sword Tap', 'bolt', 44, 100, '', 'Arise. Or rather, do not.'],
  banquet: ['Banquet Toss', 'note', 60, 100, '', 'Throws the good silverware.'],
  crownfall: ['Crownfall', 'bolt', 90, 92, '', 'Heavy is the head, and the hat.'],
  embercough: ['Ember Cough', 'flame', 44, 100, 'scorch:.1', 'It was only clearing its throat.'],
  loom: ['Loom', 'bump', 0, 100, 'foe:def:-1', 'Is very large, nearby. Lowers Guard.'],
  wingbuffet: ['Wing Buffet', 'bump', 66, 100, '', 'A gale with edges.'],
  wyrmfire: ['Wyrmfire', 'flame', 94, 90, 'scorch:.25', 'The mountain glows. May scorch.'],
  thornkiss: ['Thorn Toss', 'leaf', 42, 100, '', 'Roses, stems first.'],
  lullaby: ['Meadow Song', 'bump', 0, 100, 'heal:.45', 'A tune that mends. Recovers health.'],
  pollenhex: ['Pollen Hex', 'orb', 60, 100, 'daze:.25', 'Sparkles. Sneezes. May daze.'],
  bouquet: ['Grand Bouquet', 'leaf', 86, 95, 'drain:.25', 'Every flower at once. Drains.'],
};

// ---------- Creatures ----------
// st: [health, might, guard, speed]   bust: art is cropped at the waist, so it stands behind foliage
const DEX = {
  tomewing: { n: 'Tomewing', st: [68, 78, 62, 92], m: ['papercut', 'spoiler', 'pressedleaf', 'plottwist'], fly: 1, d: 'Flies by flapping its covers. The eye beneath reads whoever is reading it.' },
  grumbeard: { n: 'Grumbeard', st: [82, 88, 78, 44], m: ['mutter', 'nap', 'meteorite', 'starfall'], d: 'Has been awake since the first star and is not happy about it.' },
  umbrasol: { n: 'Umbrasol', st: [66, 90, 64, 80], m: ['flare', 'dimming', 'sundial', 'totality'], fly: 1, d: 'A pocket eclipse. Flowers turn to face it, then think better of it.' },
  bubbird: { n: 'Bubbird', st: [84, 70, 72, 70], m: ['froth', 'stare', 'squawk', 'bathbomb'], d: 'Permanently startled. Blows bubbles when it is trying to look calm.' },
  shagroot: { n: 'Shagroot', st: [94, 74, 84, 42], m: ['rustle', 'burrow', 'antler', 'overgrow'], d: 'Hikers have sat on one for an entire lunch without noticing.' },
  bowlerfin: { n: 'Bowlerfin', st: [74, 82, 66, 76], m: ['slap', 'tiphat', 'brolly', 'hightide'], d: 'Walks to work every morning. Nobody has found out where it works.' },
  clawnival: { n: 'Clawnival', st: [78, 88, 74, 62], m: ['jingle', 'fanfare', 'firedance', 'carnival'], d: 'Where it dances, a festival starts. Where it stops, clean-up starts.' },
  bloomonitor: { n: 'Bloomonitor', st: [86, 84, 72, 56], m: ['petalslap', 'stare', 'sixhug', 'fullbloom'], d: 'One eye is a flower. It waves with whichever arm is free.' },
  quereel: { n: 'Quereel', st: [70, 76, 60, 96], m: ['ripple', 'riddle', 'paradox', 'whirlpool'], swim: 1, d: 'Curls into a question mark and waits. It already knows the answer.' },
  baristowl: { n: 'Baristowl', st: [88, 72, 78, 58], m: ['hotcup', 'refill', 'darkroast', 'rush'], d: 'Works the night shift. Never spills, never writes your name correctly.' },
  tinwick: { n: 'Tinwick', st: [72, 78, 92, 60], m: ['clank', 'overclock', 'sparkplug', 'pistons'], d: 'Built to screw caps on jars. Has since developed opinions.' },
  regalion: { n: 'Regalion', st: [90, 86, 86, 38], m: ['swordtap', 'decree', 'banquet', 'crownfall'], d: 'Rules any place it happens to be sitting. Bow, and it nods back.' },
  verdrake: { n: 'Verdrake', st: [88, 94, 76, 66], m: ['embercough', 'loom', 'wingbuffet', 'wyrmfire'], bust: 1, d: 'Nests on the high ridge and collects nothing. The gold is a rumour.' },
  posybelle: { n: 'Posybelle', st: [76, 80, 70, 78], m: ['thornkiss', 'lullaby', 'pollenhex', 'bouquet'], bust: 1, d: 'A meadow spirit. The bouquet is never the same flowers twice.' },
};
const LEARN = [1, 1, 8, 16];
const ORDER = Object.keys(DEX);

// ---------- Biomes ----------
// g: ground base/dark/light   p: path a/b   l: liquid deep/mid/shine   t: tall grass dark/mid/light + tips
const BIOMES = {
  hub: { n: 'Crossing Green', g: ['#8ddcae', '#6fc79c', '#b4ecb8'], p: ['#f2dca4', '#dcbc80'], l: ['#3f8fc8', '#5cb8dc', '#eafcff'], t: ['#1d7a58', '#3aa66c', '#6ad47c', ['#fff6df']], rk: ['#c98a5c', '#7a4438'], sky: ['#8fd4ea', '#e4f8ea'], fx: 'petal', walls: ['tree', 'bushy'], props: ['daisies'], song: [0, 96, 'maj'] },
  observatory: { n: 'Evernight Forest', night: 1, dense: .2, sp: 'grumbeard', g: ['#4c5688', '#3c4474', '#5e6a9c'], p: ['#8a88b4', '#706e9c'], l: ['#2a2c70', '#4a48a8', '#c8b4fc'], t: ['#1e2250', '#4a4c8c', '#7478c0', ['#c88cf8', '#f6cf5b']], rk: ['#747cac', '#383c68'], sky: ['#14143c', '#4c4488'], fx: 'star', walls: ['blackpine', 'blackoak'], props: ['blackpine', 'blackoak', 'nightlamp', 'blackpine', 'nightbloom', 'blackoak', 'crystal'], mark: 'nightpalace', village: { houses: ['elfhouse', 'elfhouse2', 'elfhouse3'], n: 7, folk: 'elf', doors: ['The door has no handle. It is waiting for you to ask.', 'Violet light under the door, and very slow music.', 'A plate reads: CALL AGAIN AFTER DARK. It is always after dark.'], say: [
      ['Veyra', 'Morning? We had one once. People complained.'], ['Sorrel', 'Keep to the lamps. Not because it is dangerous. It is simply good manners.'], ['Ithil', 'The trees are not black. They are a very deep green that nobody has ever seen.']] }, song: [9, 76, 'min'],
    w: 'Selene', wl: 'Shh. The sky is mid-sentence. If you must interrupt it, do it properly: with a bout.', wd: 'Hm! You shine brighter than half my catalogue. Take the Star Sigil.', sig: 'Star Sigil', f: 'Grumbeards come here because the stars never set. They say it is for the quiet. It is for the stars.' },
  wyrmridge: { n: 'Wyrmridge', sp: 'verdrake', g: ['#ecf4fa', '#d0e0f0', '#ffffff'], p: ['#b8b0b8', '#a098a4'], l: ['#5ca4d0', '#94d4ec', '#ffffff'], t: ['#4c8498', '#88bcc8', '#e0f8f4', ['#ffffff']], rk: ['#a0a8bc', '#585c78'], sky: ['#90b8dc', '#ecf4f8'], fx: 'snow', walls: ['peak', 'snowpine'], props: ['snowpine', 'bones'], mark: 'nest', song: [2, 84, 'min'],
    w: 'Halvard', wl: 'Every step up here is earned. So is this sigil. Show me your footing!', wd: 'Ha! The mountain did not move, but I did. The Wyrm Sigil is yours.', sig: 'Wyrm Sigil', f: 'Verdrakes do not hoard gold. They hoard peace and quiet, and you are spending it.' },
  archive: { n: 'The Open Archive', sp: 'tomewing', g: ['#ecd8b0', '#dcc294', '#f8e8c8'], gp: 'flag', p: ['#c8545c', '#a84050'], l: ['#352649', '#4d3a6b', '#8a74b0'], t: ['#a88c60', '#ecdcb4', '#fffaf0', ['#a8494a', '#4d3a6b']], rk: ['#d8bc90', '#8c6858'], sky: ['#f4d4a0', '#fdf2d8'], fx: 'page', walls: ['shelf', 'column'], props: ['books', 'column'], mark: 'library', song: [5, 88, 'maj'],
    w: 'Ferris Quill', wl: 'Overdue! Everyone who walks in here is overdue for something. In your case, a lesson.', wd: 'Well argued. I shall file that under Losses, Instructive. Here, the Page Sigil.', sig: 'Page Sigil', f: 'Wild Tomewings shelve themselves at night. In the wrong order, mostly.' },
  castle: { n: 'Crownfall Keep', sp: 'regalion', g: ['#84cc84', '#6cb880', '#a4dc90'], gp: 'mow', p: ['#dcd4c8', '#bcb0a8'], l: ['#4478b0', '#5ca0cc', '#e0f6fc'], t: ['#257a54', '#46a85c', '#84d468', ['#c9505a', '#c9505a', '#fff6df']], rk: ['#b8b0ac', '#6c6474'], sky: ['#a8c4ec', '#f8ecd8'], fx: 'petal', walls: ['hedge', 'rampart'], props: ['banner', 'topiary'], mark: 'castle', song: [7, 92, 'maj'],
    w: 'Dame Orla', wl: 'You stand before the Keep. I stand in front of it. One of us will have to move.', wd: 'I yield, and I do not do it often. Wear the Crown Sigil with a straight back.', sig: 'Crown Sigil', f: 'There are forty Regalions in the keep and every one of them is the king.' },
  caldera: { n: 'Eclipse Caldera', dark: 1, sp: 'umbrasol', g: ['#80566c', '#6a445c', '#966878'], p: ['#ecbc74', '#d09c58'], l: ['#dc4428', '#fc9038', '#ffe488'], t: ['#8c2838', '#e05c38', '#fcb850', ['#ffe08a']], rk: ['#70485c', '#341c34'], sky: ['#4c2448', '#f07c44'], fx: 'ash', walls: ['spire', 'spire2'], props: ['emberbush', 'spire'], mark: 'eclipse', song: [4, 100, 'phr'],
    w: 'Ignacia', wl: 'It is always noon here, and always midnight. Pick one and fight me under it!', wd: 'You burned clean. The Eclipse Sigil has been waiting for somebody like that.', sig: 'Eclipse Sigil', f: 'Do not look directly at an Umbrasol. It gets shy.' },
  woods: { n: 'Toadstool Underwood', sp: 'shagroot', g: ['#58a47c', '#438a6c', '#78bc80'], p: ['#dcc08c', '#bf9f6c'], l: ['#2f6f8c', '#4598a8', '#c4f0e0'], t: ['#14644e', '#2c9262', '#5cc870', ['#c98a5a']], rk: ['#a87a58', '#5c3c38'], sky: ['#3f8c84', '#bce0a8'], fx: 'leaf', walls: ['oldtree', 'mosspine'], props: ['mushroom', 'mushroom', 'fern', 'stump', 'glowcap'], mark: 'toadhall', village: { houses: ['mhouse', 'mhouse2', 'mhouse3'], n: 7, folk: 'sprite', doors: ['The door is round and very small. It smells of soup.', 'A tiny bell, a tiny mat, and a tiny sign: BACK AFTER NAP.', 'Somebody inside is tuning a lute.'], say: [
      ['Tansy', 'We grow our houses. Mine needs watering twice a week and a kind word on Sundays.'], ['Burdock', 'Knock before you enter. The mushroom likes to be asked.'], ['Pim', 'When it rains we all sing. When it pours we all go under the big one.']] }, song: [2, 80, 'dor'],
    w: 'Bramwell', wl: 'I had been standing still for three days, you know. Worth it, if you make this interesting.', wd: 'Lovely. Now I shall stand still somewhere else. The Moss Sigil, as promised.', sig: 'Moss Sigil', f: 'If a bush blinks at you, say good morning. It is only polite.' },
  meadow: { n: 'Bouquet Meadows', sp: 'posybelle', g: ['#a4e08c', '#84cc88', '#ccf0a0'], p: ['#f8e4b0', '#e4c68c'], l: ['#469cd0', '#64c4e4', '#f0feff'], t: ['#2a8a50', '#52b85c', '#9ae46c', ['#e98a8f', '#fff6df', '#f6cf5b', '#dc6a62']], rk: ['#c98a5c', '#7a4438'], sky: ['#90d8f4', '#fff4d0'], fx: 'petal', walls: ['blossom', 'bushy'], props: ['daisies', 'tulips', 'blossom'], mark: 'windmill', song: [7, 104, 'maj'],
    w: 'Linnet', wl: 'Oh, mind the tulips! Actually, do not. We can replant. Let us have a proper bout!', wd: 'That was beautiful. Like a good storm. The Petal Sigil is yours.', sig: 'Petal Sigil', f: 'A Posybelle gave me a flower once. It is still growing. I had to move house.' },
  bazaar: { n: 'Highmarket', dusk: .5, wind: .5, sp: 'clawnival', g: ['#a8b47c', '#8e9c6c', '#c4cc98'], p: ['#e0d0b8', '#b8a490'], pp: 'cobble', l: ['#2c8cac', '#54b8cc', '#eafcfc'], t: ['#7c7c3c', '#b0a84c', '#e0d070', ['#e0505e', '#fff6df', '#e88ac8']], rk: ['#c8a888', '#6c5450'], sky: ['#4c88c8', '#f4dcc8'], fx: 'snow', walls: ['andpeak', 'terrace'], props: ['llama', 'flagpole', 'pots'], mark: 'citadel', village: { folk: 'dwarf', n: 0 }, song: [0, 120, 'mix'],
    w: 'Jubilee', wl: 'You there! Yes! The crowd wants a show and you are wearing the right shoes!', wd: 'Encore! No? Then take a bow, and take the Summit Sigil with you.', sig: 'Summit Sigil', f: 'The Clawnivals come down for market day. Every day is market day. I have not slept since spring.' },
  rustworks: { n: 'Goblin Stillworks', sp: 'tinwick', g: ['#8c6c64', '#745654', '#a48072'], p: ['#c0a088', '#a08070'], l: ['#a85818', '#e09430', '#ffe8a0'], t: ['#703c3c', '#c0704c', '#f0a868', ['#8b93a0', '#f6cf5b']], rk: ['#8c7c80', '#4c4454'], sky: ['#54406c', '#f0a060'], fx: 'spark', walls: ['scrap', 'pipes'], props: ['barrel', 'still', 'gear', 'still', 'barrel'], mark: 'forge', village: { houses: ['gobhouse', 'gobhouse2', 'gobhouse3'], n: 7, folk: 'goblin', doors: ['The door is warm. Something behind it goes glug.', 'A sign: NO SMOKING. Smoke pours out from under it.', 'Hammering. Then a pause. Then laughing. Then hammering.'], say: [
      ['Grizzle', 'Forge on the left, still on the right. Mix them up once and you never mix them up twice.'], ['Nackle', 'This batch is nine years old. Or nine minutes. The label melted.'], ['Old Fizz', 'Listen to that hammer! That is the town clock. It is always time to work.']] }, song: [4, 112, 'min'],
    w: 'Cog Mabry', wl: 'Everything in this yard was broken till I got to it. Hold still a moment.', wd: 'Well, I am dented. Good work. Here: one Gear Sigil, hand-filed.', sig: 'Gear Sigil', f: 'Goblins built the Tinwicks to mind the stills. Now the Tinwicks mind the goblins.' },
  jungle: { n: 'Sixhand Jungle', sp: 'bloomonitor', g: ['#5ccca4', '#44b094', '#84e0a4'], p: ['#e4cc98', '#c8a878'], l: ['#1f7c8c', '#30a4a4', '#bcf4dc'], t: ['#0e6454', '#1c9870', '#4cd088', ['#dc6a62']], rk: ['#a87a58', '#54403c'], sky: ['#60ccc4', '#e4f8c8'], fx: 'leaf', walls: ['palm', 'giantflower'], props: ['giantflower', 'fern', 'palm'], mark: 'greenhouse', song: [9, 108, 'dor'],
    w: 'Tamsin Vale', wl: 'Everything here grabs. The vines, the flowers, me. Ready?', wd: 'You slipped every hand I had. The Bloom Sigil, before something eats it.', sig: 'Bloom Sigil', f: 'Shake hands with a Bloomonitor and set aside the whole afternoon.' },
  springs: { n: 'Bubble Springs', sp: 'bubbird', g: ['#f4ccc8', '#e4b4b8', '#fce4dc'], p: ['#fcf0e0', '#e8d4c0'], l: ['#64c4e0', '#94e0f0', '#ffffff'], t: ['#a86488', '#d890a8', '#fcc4cc', ['#ffffff', '#a5dbe0']], rk: ['#d8a4a0', '#8c5c6c'], sky: ['#a4e0f4', '#fce8e4'], fx: 'bubble', walls: ['puff', 'geyser'], props: ['geyser', 'towels', 'puff'], mark: 'bathtub', song: [5, 100, 'maj'],
    w: 'Sudsworth', wl: 'House rules: no running, no diving, and no leaving without a bout.', wd: 'I am wrung out. Lovely. The Bubble Sigil. Dry it before you polish it.', sig: 'Bubble Sigil', f: 'The Bubbirds heat the water. I have decided not to ask how.' },
  wharf: { n: 'Bowler Wharf', sp: 'bowlerfin', g: ['#f8e0a4', '#e8c888', '#fff0c4'], p: ['#b58358', '#8f6240'], pp: 'plank', l: ['#3484c0', '#4cacd8', '#f0feff'], t: ['#5c8c50', '#90b85c', '#d0e07c', ['#f7eac6']], rk: ['#d8a870', '#946048'], sky: ['#80ccf0', '#fff4d4'], fx: 'spray', walls: ['crates', 'streetlamp'], props: ['barrel', 'streetlamp', 'crates'], mark: 'hatshop', song: [0, 90, 'mix'],
    w: 'Mr. Penhaligon', wl: 'You are four minutes early. Splendid. I do so enjoy an unhurried bout.', wd: 'My hat is off to you, which I assure you is a great honour. The Tide Sigil.', sig: 'Tide Sigil', f: 'The 8:15 Bowlerfin is late. Should we be worried? It has never been late.' },
  reef: { n: 'Riddle Reef', sp: 'quereel', g: ['#84d0c4', '#68b8b4', '#a8e4cc'], p: ['#fce8c4', '#e4cc9c'], l: ['#2460a4', '#3484c4', '#b4ecfc'], t: ['#146878', '#2c9c94', '#74dcb0', ['#e98a8f']], rk: ['#e0a490', '#8c5468'], sky: ['#48a8d0', '#c4f0e8'], fx: 'bubble', walls: ['coral', 'coral2'], props: ['coral', 'shell', 'coral2'], mark: 'question', song: [9, 84, 'maj'],
    w: 'Enigma Jones', wl: 'What has two sides, one winner, and starts right now?', wd: 'The answer was you. It is so rarely you! Take the Riddle Sigil.', sig: 'Riddle Sigil', f: 'I asked a Quereel the meaning of life. It looked at me and became a question mark.' },
  coffee: { n: 'Steamcup Terrace', sp: 'baristowl', g: ['#cca078', '#b88a68', '#e0b890'], p: ['#f8e8cc', '#e0cca8'], l: ['#5c3424', '#885238', '#f0cca0'], t: ['#2c7050', '#509c58', '#90cc68', ['#b5443f']], rk: ['#a87250', '#5c3830'], sky: ['#f0b88c', '#fdf0d4'], fx: 'steam', walls: ['coffeetree', 'sacks'], props: ['sacks', 'cafetable', 'coffeetree'], mark: 'teapot', song: [5, 78, 'dor'],
    w: 'Perpetua', wl: 'Sit, sit. No? Standing, then. I take my coffee black and my bouts to go.', wd: 'Strong finish. The Roast Sigil, and the next cup is on me.', sig: 'Roast Sigil', f: 'I ordered a small one. The owl looked disappointed, so now I have a large one.' },
};
Object.assign(BIOMES, { // the rest of the dwarves' mountain. dusk: how dim it is  wind: how hard it blows
  terraces: { n: 'Lantern Terraces', dusk: .5, wind: .6, g: ['#a4b080', '#8a9870', '#c0c89c'], p: ['#dcccb4', '#b4a08c'], pp: 'cobble', l: ['#2c8cac', '#54b8cc', '#eafcfc'], t: ['#6c7c44', '#98a858', '#ccd084', ['#e0505e', '#fff6df', '#f6cf5b']], rk: ['#c0a490', '#685450'], sky: ['#4c88c8', '#f0dcd0'], fx: 'snow', walls: ['andpeak', 'snowpine'], props: ['terrace', 'llama', 'cairn'], back: ['dwarfhouse', 'dwarfhouse2', 'bellhall'], village: { folk: 'dwarf', n: 0 }, song: [7, 96, 'mix'] },
  tops: { n: 'The Mountaintops', dusk: .4, wind: 1, g: ['#dce4ec', '#bccad8', '#f8fcff'], p: ['#c8beb8', '#a0969c'], l: ['#5ca4d0', '#94d4ec', '#ffffff'], t: ['#6c8890', '#a0b8b8', '#dce8e0', ['#ffffff']], rk: ['#b8b0b4', '#605860'], sky: ['#3c70b8', '#e8e4f0'], fx: 'snow', walls: ['peak', 'andpeak'], props: ['cairn', 'snowpine', 'flagpole'], back: ['chorten', 'dwarfhouse', 'cabin2'], village: { folk: 'dwarf', n: 0 }, song: [2, 72, 'dor'] },
  puna: { n: 'The White Puna', dusk: .3, wind: 1, dense: .07, g: ['#e8f0f8', '#c8d8e8', '#ffffff'], p: ['#c4b8b0', '#a09498'], l: ['#5ca4d0', '#a4dcf0', '#ffffff'], t: ['#a08c50', '#ccb870', '#ece0a4', ['#ffffff']], rk: ['#b0acb8', '#585868'], sky: ['#7c9cc4', '#e8f0f8'], fx: 'snow', walls: ['peak', 'andpeak'], props: ['cairn', 'llama', 'snowpine', 'cairn', 'bones'], back: ['cabin', 'cabin2', 'peak'], pyre: 1, village: { houses: ['cabin', 'cabin2'], n: 3, folk: 'dwarf', doors: ['Smoke from the roof, wool over the door. Somebody is playing a flute, badly and happily.', 'A bowl of something hot has been left out for whoever passes.'], say: [['Aunt Sunniva', 'You are the second visitor this winter. The first was also you, I think. It is the snow.'], ['Wayra', 'The wind has a name up here. I will not tell you what it is. It would hear.']] },
    rivals: [['Illari', 'Nobody comes this far without wanting a bout.', 'Warm work! Thank you.'], ['Skadi', 'I have been talking to a cairn for a week. Fight me.', 'The cairn is going to hear about this.']], f: 'Keep the peaks on your right going out, and on your left coming home. If there are no peaks, sit down.', song: [9, 66, 'min'] },
  foothills: { n: 'Cloudfoot Forest', wind: .25, dense: .15, g: ['#6ca878', '#52906c', '#94c48c'], p: ['#d8c49c', '#b09c78'], l: ['#2f7c9c', '#50a8c0', '#e0f8f4'], t: ['#1c6450', '#3c8c60', '#78b878', ['#ffffff', '#e88ac8']], rk: ['#a89488', '#5c4c48'], sky: ['#6cb0d8', '#e4f0e8'], fx: 'leaf', walls: ['mosspine', 'snowpine'], props: ['mosspine', 'fern', 'snowpine', 'mosspine', 'stump', 'cairn'], back: ['cabin2', 'mosspine', 'mosspine'], pyre: 1, village: { houses: ['cabin2', 'dwarfhouse3'], n: 3, folk: 'dwarf', doors: ['Wood stacked to the eaves and a saw still warm.', 'A sign: TOYS MENDED. TREES NOT.'], say: [['Halla', 'The city drops things. Mostly hats. I sell them back on market day.'], ['Oskar', 'Every goat and top in Highmarket was a tree down here first. I like to think they remember.']] },
    f: 'Two ladders go up to the city from here. The eastern one is longer, or it may be that I am shorter.', song: [5, 86, 'dor'] },
}, { // the central mountain. l: a sea of clouds
  steps: { n: 'The Long Climb', g: ['#a8b088', '#8c9478', '#c4c8a0'], p: ['#ecd8ac', '#c8ac80'], l: ['#a8c4e4', '#d0e4f8', '#ffffff'], t: ['#4c7858', '#74a068', '#a8c880', ['#ffffff', '#f6cf5b']], rk: ['#b4a49c', '#6c6068'], sky: ['#78b4e8', '#e4f0fc'], fx: 'leaf', walls: ['peak', 'snowpine'], props: ['snowpine', 'moonrock', 'snowpine'], song: [2, 92, 'dor'] },
  cloudbreak: { n: 'Cloudbreak', g: ['#b0b4c4', '#969cb0', '#ccd0dc'], p: ['#e4dce0', '#bcb0b8'], l: ['#a8c4e4', '#d0e4f8', '#ffffff'], t: ['#5c7c90', '#88a8b4', '#bcd4d8', ['#ffffff']], rk: ['#a4a8bc', '#5c6078'], sky: ['#5c98d8', '#dcecfc'], fx: 'snow', walls: ['peak', 'snowpine'], props: ['snowpine', 'moonrock', 'crystal'], song: [4, 84, 'min'] },
  summit: { n: 'The Summit', g: ['#f0f4fc', '#d4deee', '#ffffff'], p: ['#ccc4d4', '#a8a0b4'], l: ['#98a8d8', '#c8d4f4', '#ffffff'], t: ['#6c88a8', '#a0b8d0', '#e0ecf8', ['#ffffff', '#b8d4ff']], rk: ['#9ca4c0', '#545874'], sky: ['#3c5ca8', '#d4dcf8'], fx: 'snow', walls: ['peak', 'peak'], props: ['moonrock', 'crystal'], song: [9, 76, 'phr'] },
});
const WORLD = [ // null is open sea; the two northern rows belong to the dwarves' mountain
  [null, null, null, null, 'tops'],
  [null, null, 'puna', 'terraces', 'bazaar'],
  ['woods', 'meadow', 'castle', 'wyrmridge', 'foothills'],
  ['jungle', 'archive', 'hub', 'springs', 'coffee'],
  ['observatory', 'caldera', 'wharf', 'reef', 'rustworks'],
];
const CLIMB = ['summit', 'cloudbreak', 'steps']; // inside the mountain at the centre: one tall area, listed from the top down
const LANDS = [...WORLD.flat().filter(Boolean), ...CLIMB];
// How high each land lies. The dwarves' mountain and the central one climb in tiers (to 9 and beyond); the rest roll gently, on the same scale.
const HEIGHT = { observatory: 6, rustworks: 4, woods: 3, caldera: 4, coffee: 3.5, castle: 2.5, jungle: 2.5, archive: 2, foothills: 3.5, wyrmridge: 3, meadow: 1.5, springs: 1.5, hub: 1.2, reef: .8, wharf: .5 }, HILL = .9;
const HOME = Object.fromEntries(Object.entries(BIOMES).filter(([, b]) => b.sp).map(([k, b]) => [b.sp, k]));

// ---------- Rarity: how many there are, how far they roam, how hard they are to win over ----------
// home: how many live in their own land   w: weight when other lands draw visitors   lv: extra levels   shy: harder to catch
const RARITY = {
  common: { n: 'Common', c: '#7f8a5c', home: [5, 7], w: 60, lv: 0, shy: 0, worth: 1 },
  uncommon: { n: 'Uncommon', c: '#3f8f5c', home: [3, 4], w: 26, lv: 0, shy: .06, worth: 1.3 },
  rare: { n: 'Rare', c: '#3f78c0', home: [2, 2], w: 8, lv: 1, shy: .14, worth: 1.8 },
  epic: { n: 'Epic', c: '#8a52b8', home: [1, 1], w: 2, lv: 2, shy: .22, worth: 2.6 },
  legendary: { n: 'Legendary', c: '#d08a20', home: [.35, .35], w: .4, lv: 4, shy: .32, worth: 5 }, // below 1: the chance that one is there at all
};
// sz: size in the world   hab: land | water | air | grass (hides in it)   mood: calm (runs) | wary (fights back) | wild (attacks)   roam: other lands it visits
const WAYS = {
  bubbird: ['common', .62, 'land', 'calm', 'meadow hub wharf jungle coffee reef'],
  shagroot: ['common', .66, 'grass', 'wary', 'jungle meadow hub castle coffee observatory wyrmridge springs'],
  bowlerfin: ['common', .7, 'land', 'calm', 'reef springs hub archive bazaar'],
  tinwick: ['common', .72, 'land', 'wary', 'castle hub caldera bazaar archive wyrmridge observatory'],
  tomewing: ['uncommon', .62, 'air', 'wary', 'castle observatory hub wyrmridge caldera'],
  baristowl: ['uncommon', .66, 'land', 'calm', 'woods observatory bazaar archive rustworks wyrmridge'],
  bloomonitor: ['uncommon', 1.08, 'land', 'wild', 'woods meadow springs coffee'],
  quereel: ['uncommon', .9, 'water', 'wary', 'wharf springs jungle meadow woods'],
  grumbeard: ['rare', .7, 'land', 'wary', 'wyrmridge archive castle'],
  clawnival: ['rare', 1, 'land', 'wild', 'rustworks caldera wharf'],
  posybelle: ['rare', .68, 'land', 'calm', 'woods jungle springs'],
  umbrasol: ['epic', .74, 'air', 'wild', 'rustworks observatory'],
  regalion: ['epic', .86, 'land', 'wary', 'archive bazaar'],
  verdrake: ['legendary', 1.3, 'land', 'wild', 'caldera'],
};
for (const k in WAYS) { const [rar, sz, hab, mood, roam] = WAYS[k]; Object.assign(DEX[k], { rar, sz, hab, mood, home: HOME[k], roam: roam.split(' ') }); }
for (const [id, list] of [['terraces', 'tinwick shagroot baristowl grumbeard'], ['tops', 'tomewing tinwick grumbeard regalion'], ['puna', 'tomewing tinwick shagroot grumbeard verdrake'], ['foothills', 'shagroot bubbird tomewing bloomonitor baristowl posybelle']]) for (const k of list.split(' ')) DEX[k].roam.push(id);
DEX.shagroot.girth = .68; // its floating lights are wider than it is
const RAR = k => RARITY[DEX[k].rar], ALL = Object.keys(RARITY).flatMap(r => ORDER.filter(k => DEX[k].rar === r)); // field guide order
const FAUNA = Object.fromEntries(WORLD.flat().filter(Boolean).map(b => [b, ALL.filter(k => DEX[k].home === b || DEX[k].roam.includes(b))]));
for (const id of CLIMB) FAUNA[id] = ALL.filter(k => ['tomewing', 'grumbeard', 'clawnival', 'posybelle', 'umbrasol', 'regalion', 'verdrake'].includes(k)); // only the scarcer ones live up there
/** Draw a species from a land's visitors, the rarer the less often. */
const visitor = (id, pool = FAUNA[id].filter(k => DEX[k].home !== id)) => { const w = k => RAR(k).w * (lit('keen') && RAR(k).worth > 1.5 ? 2.2 : 1); let r = Math.random() * pool.reduce((a, k) => a + w(k), 0); return pool.find(k => (r -= w(k)) < 0) || pool[0]; };

// ---------- Playable characters: one for each corner of the map ----------
const HEROES = { // walking sprites: heroSheet() in art.js   p: passive [name, what it does]
  frodo: { n: 'Frodo', role: 'Sprite', home: 'woods', at: 'north-west', d: 'Wanderer and lute player from the mushroom village.',
    p: ['Hearty Tune', 'The first creature in your team has 20 extra health.'] },
  laszlo: { n: 'Laszlo', role: 'Dwarf merchant', home: 'bazaar', at: 'north-east', d: 'Has one of everything, and a price for each.',
    p: ['Haggler', 'Everything at the market costs 20% less.'] },
  taimal: { n: 'Taimal', role: 'Dark elf', home: 'observatory', at: 'south-west', d: 'Says little. The staff does the watching.',
    p: ['Shadow Step', 'Running from a wild creature always works.'] },
  smerz: { n: 'Smerz', role: 'Old goblin', home: 'rustworks', at: 'south-east', d: 'Master distiller. The laugh arrives before the goblin does.',
    p: ['Lucky Find', 'Rewards are luckier: double buttons, bonus items, fuller parcels.'] },
};

const ITEMS = {
yak: { n: 'Wind-up Yak', cost: 90, d: 'A toy for bouts. The other side cannot stop watching it, and loses two turns.', toy: 1 },
  top: { n: 'Humming Top', cost: 70, d: 'A toy for bouts. It settles a wild creature: 10% easier to invite, up to twice.', toy: 1 },
  phial: { n: 'Star Phial', cost: 60, d: 'Bottled night sky. Restores 5 mana to your staff.', mana: 5 },
  tonic: { n: 'Tonic', cost: 50, d: 'Restores 40 health.', heal: 40 },
  feast: { n: 'Picnic', cost: 140, d: 'Restores all health and clears scorch and daze.', heal: 999 },
  tea: { n: 'Wake-up Tea', cost: 120, d: 'Rouses a tuckered-out creature at half health.', wake: 1 },
};
const TRAINERS = [
  ['Pip', 'You walked past me! That means a bout. Those are the rules.', 'I should stop making eye contact.'],
  ['Hollis', 'I have been practising that entrance all day.', 'The entrance was the best part.'],
  ['Wren', 'Quick one before lunch?', 'I will be eating lunch sadly.'],
  ['Odalys', 'My Oddlings are restless. Yours look willing.', 'Well, now mine are asleep.'],
  ['Barnaby', 'I got lost here last spring. Might as well bout.', 'Still lost, and now I have lost.'],
  ['Fenn', 'I bet my sandwich I can beat you.', 'It was egg. You would not have liked it.'],
  ['Marguerite', 'You have the walk of somebody with sigils.', 'The walk does not lie.'],
  ['Tobias', 'My gran says I am unbeatable!', 'Please do not tell my gran.'],
];

// ---------- Stats ----------
const playing = k => Game.save.hero === k;
const maxHp = m => Math.floor(DEX[m.sp].st[0] * 2 * m.lv / 100 * (m.alpha ? 1.4 : 1)) + m.lv + 12 + (lit('heart') && Game.save.party.includes(m) ? Math.ceil((DEX[m.sp].st[0] * 2 * m.lv / 100 + m.lv + 12) * .1) : 0) + (playing('frodo') && m === Game.save.party[0] ? 20 : 0);
/** Change the party order; everyone keeps the damage they had, even if their maximum changes. */
const reorder = fn => { const all = [...Game.save.party, ...Game.save.box], hurt = all.map(m => maxHp(m) - m.hp); fn(); all.forEach((m, i) => { m.hp = m.hp > 0 ? Math.max(1, maxHp(m) - hurt[i]) : 0; }); };
const priceOf = k => Math.ceil(ITEMS[k].cost * (playing('laszlo') ? .8 : 1));
/** Smerz's luck: may double the buttons and turn up an item. */
const earn = g => Math.round(g * (lit('purse') ? 1.25 : 1));
const lucky = g => playing('smerz') ? { g: Math.random() < .4 ? g * 2 : g, item: Math.random() < .3 ? pickOf(['phial', 'phial', 'tonic', 'tonic', 'tea', 'feast']) : '' } : { g, item: '' };
const stat = (m, i) => Math.floor(DEX[m.sp].st[i] * 2 * m.lv / 100) + 5;
const xpNeed = lv => 20 * lv;
const movesOf = m => DEX[m.sp].m.filter((_, i) => m.lv >= LEARN[i]);
const newMon = (sp, lv) => { const m = { sp, lv, xp: 0, hp: 0, st: '' }; m.hp = maxHp(m); return m; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = n => Math.floor(Math.random() * n);
const pickOf = a => a[rnd(a.length)];
