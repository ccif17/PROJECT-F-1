'use strict';
// Small chip-style synth. Each biome has a key, tempo and mode; its tune is composed from a fixed seed.
const Sound = (() => {
  let ac, master, timer, step = 0, next = 0, tune = null, name = '', muted = false;
  const MODE = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], mix: [0, 2, 4, 5, 7, 9, 10], phr: [0, 1, 4, 5, 7, 8, 10] };
  const PROG = [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 0, 4], [0, 2, 3, 4]];
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const beep = (f, t, d, type, v, slide) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .02); };
  const hiss = (t, d, v) => { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(master); s.start(t); };
  function compose(seed, [root, bpm, mode], battle) {
    const r = mulberry(seed), sc = MODE[mode], pr = PROG[r() * 4 | 0], note = d => root + 60 + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7), lead = [], bass = []; let p = 4, motif = [];
    for (let i = 0; i < 128; i++) {
      const ch = pr[(i >> 4) % 4], b = i % 16;
      if (i < 32 || (i >= 64 && i < 96)) { const on = b % 4 === 0 || r() < (battle ? .55 : .28); if (on) { p = b % 8 === 0 ? ch + pickOf2([0, 2, 4], r) + (i >= 64 ? 3 : 0) : clamp(p + pickOf2([-2, -1, 1, 1, 2], r), -1, 10); } motif[i] = on ? p : null; } else motif[i] = r() < .9 ? motif[i - 32] : null;
      lead[i] = motif[i] == null ? null : note(motif[i]);
      bass[i] = battle ? (b % 2 ? null : note(ch + [0, 0, 4, 0, 7, 0, 4, 2][b >> 1]) - 24) : b % 4 ? null : note(ch + [0, 4, 2, 4][b >> 2]) - 24;
    } return { lead, bass, spb: 60 / bpm / 4, battle };
  }
  function pump() { while (tune && next < ac.currentTime + .25) { const i = step % 128, t = next; if (tune.lead[i] != null) beep(hz(tune.lead[i]), t, tune.spb * 2.4, 'square', .028); if (tune.bass[i] != null) beep(hz(tune.bass[i]), t, tune.spb * 3, 'triangle', .09); if (tune.battle ? i % 4 === 2 : i % 8 === 4) hiss(t, .03, .016); next += tune.spb; step++; } }
  return {
    start() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = muted ? 0 : .8; master.connect(ac.destination); next = ac.currentTime + .1; timer = setInterval(pump, 80); } catch { ac = null; } },
    play(n) { if (n === name) return; name = n; tune = n === 'battle' ? compose(91, [9, 138, 'min'], 1) : n === 'warden' ? compose(44, [4, 150, 'phr'], 1) : compose(n.length * 17 + n.charCodeAt(0), BIOMES[n].song); step = 0; if (ac) next = ac.currentTime + .1; },
    mute(v) { muted = v; if (master) master.gain.value = v ? 0 : .8; },
    fx(k) {
      if (!ac || muted) return; const t = ac.currentTime, s = (a, d, ty = 'square', v = .05) => a.forEach((n, i) => beep(hz(n), t + i * d, d * 1.6, ty, v));
      ({ blip: () => beep(900, t, .03, 'square', .025), move: () => beep(520, t, .04, 'square', .03), ok: () => s([76, 83], .05), no: () => s([52, 48], .08), hit: () => { hiss(t, .16, .18); beep(220, t, .14, 'square', .08, 60); }, big: () => { hiss(t, .3, .26); beep(300, t, .28, 'sawtooth', .09, 40); }, weak: () => hiss(t, .08, .08), cast: () => beep(300, t, .2, 'triangle', .1, 900), heal: () => s([72, 76, 79, 84], .07, 'triangle', .1), bell: () => { beep(1568, t, .5, 'sine', .12); beep(2349, t, .4, 'sine', .06); }, bind: () => s([76, 83, 88, 95], .05, 'triangle', .09), zap: () => { beep(500, t, .35, 'sawtooth', .05, 2400); beep(1000, t, .35, 'sine', .08, 3000); }, snap: () => { s([83, 78, 71, 64], .05, 'triangle', .09); hiss(t, .2, .12); }, join: () => s([72, 76, 79, 84, 79, 84, 88], .09), level: () => s([67, 71, 74, 79], .08), sigil: () => s([60, 64, 67, 72, 76, 79, 84, 88], .1), out: () => beep(400, t, .5, 'square', .06, 60), alert: () => s([88, 88], .09), enter: () => s([64, 70, 64, 70, 76, 82], .06), item: () => s([79, 84, 91], .07) }[k] || (() => {}))();
    },
  };
})();
