'use strict';
// Dialogue, menus and input. Everything that waits for the player returns a promise.
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
let SPEED = 1; // animation multiplier (raised by the test script)
const wait = ms => new Promise(r => setTimeout(r, ms / SPEED));
const handlers = []; // top of stack receives up/down/left/right/a/b
const held = {};
const UI = {
  busy: () => handlers.length > 0,
  press(k) { Sound.start(); const h = handlers[handlers.length - 1]; if (h) h(k); },
  push(h) { handlers.push(h); return () => { const i = handlers.indexOf(h); if (i >= 0) handlers.splice(i, 1); }; },

  /** Typewriter line. keep: leave the box up afterwards. auto: no key needed. */
  say(text, { name = '', keep = false, auto = 0 } = {}) {
    return new Promise(done => {
      const box = $('#dlg'), out = $('#dlg p'); box.hidden = false; $('#dlg b').textContent = name; $('#dlg b').hidden = !name; $('#dlg i').hidden = true;
      let i = 0, full = false, timer;
      const finish = () => { full = true; out.textContent = text; clearTimeout(timer); if (auto) setTimeout(end, auto / SPEED); else $('#dlg i').hidden = false; };
      const end = () => { pop(); box.onclick = null; if (!keep) box.hidden = true; done(); };
      const next = k => { if (k !== 'a' && k !== 'b') return; if (!full) finish(); else if (!auto) { Sound.fx('blip'); end(); } };
      const pop = UI.push(next); box.onclick = () => next('a');
      const tick = () => { i += 2; out.textContent = text.slice(0, i); if (i % 6 === 0) Sound.fx('blip'); if (i >= text.length) finish(); else timer = setTimeout(tick, 32 / SPEED); };
      out.textContent = ''; tick();
    });
  },
  hush() { $('#dlg').hidden = true; },

  /** Button list. items: {html, off}. tapTwice: the first tap only looks, the second chooses. Returns the chosen index, or -1 when cancelled. */
  pick({ title = '', items, cls = '', cancel = true, cols = 1, start = 0, note, foot = '', tapTwice = false }) {
    return new Promise(done => {
      const box = el('div', 'panel ' + cls), list = el('div', 'list'); let sel = clamp(start, 0, items.length - 1);
      if (title || cancel) { const head = el('header', '', `<h2>${title}</h2>`); if (cancel) { const x = el('button', 'x', 'Back'); x.onclick = () => close(-1); head.append(x); } box.append(head); }
      list.style.setProperty('--cols', cols);
      const btns = items.map((it, i) => { const b = el('button', 'item ' + (it.cls || ''), it.html); if (it.off) b.setAttribute('aria-disabled', 'true'); if (it.style) b.style.cssText = it.style; b.onclick = () => { const was = sel === i; focus(i); if (was || !tapTwice) choose(); else Sound.fx('move'); }; b.onpointerenter = e => e.pointerType === 'mouse' && focus(i, true); list.append(b); return b; });
      box.append(list); const tip = el('p', 'note'); if (note) box.append(tip); if (foot) box.append(el('div', 'foot', foot));
      const focus = (i, soft) => { btns[sel]?.classList.remove('on'); sel = i; btns[i]?.classList.add('on'); if (!soft) btns[i]?.scrollIntoView({ block: 'nearest' }); if (note) tip.innerHTML = note(i); };
      const choose = () => { if (!items.length) return; if (items[sel].off) { Sound.fx('no'); return; } Sound.fx('ok'); close(sel); };
      const close = v => { pop(); box.remove(); done(v); };
      const pop = UI.push(k => {
        if (k === 'a') return choose(); if (k === 'b') { if (cancel) { Sound.fx('blip'); close(-1); } return; }
        const n = items.length, d = { up: -cols, down: cols, left: -1, right: 1 }[k]; if (!d || !n) return; if (cols === 1 && Math.abs(d) === 1 && (k === 'left' || k === 'right')) return;
        let t = sel + d; if (cols === 1) t = (t + n) % n; if (cols > 1 && k === 'down' && t >= n && n % cols && sel < n - n % cols) t = n - 1; if (t >= 0 && t < n) { Sound.fx('move'); focus(t); }
      });
      $('#ui').append(box); focus(sel);
    });
  },
  ask: async (q, yes = 'Yes', no = 'No', name) => { await UI.say(q, { name, keep: true, auto: 1 }); const r = await UI.pick({ items: [{ html: yes }, { html: no }], cancel: false, cls: 'choice' }); UI.hush(); return r === 0; },
  toast(html) { const t = el('div', 'toast', html); document.querySelectorAll('.toast').forEach(e => e.remove()); $('#ui').append(t); setTimeout(() => t.remove(), 2600); },
};

const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', KeyZ: 'a', KeyE: 'a', Enter: 'a', Space: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b' }; // inside menus and dialogue
const ACTS = { KeyE: 'act', KeyZ: 'act', Enter: 'act', Space: 'roll', KeyQ: 'all', KeyR: 'tonic', KeyT: 'sky', KeyF: 'veil', KeyG: 'beacon', KeyX: 'menu', Escape: 'menu', Digit1: 's0', Digit2: 's1', Digit3: 's2', Digit4: 's3', Digit5: 's4', Digit6: 's5', KeyI: 'pack', KeyN: 'map' }; // out in the world
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyM') { if (!e.repeat) Game.toggleSound(); return; } if (e.code.startsWith('Shift')) { held.run = true; return; } const k = KEYS[e.code]; if (!k && !ACTS[e.code]) return; e.preventDefault();
  const fresh = !held[k || e.code]; held[k || e.code] = true; if (UI.busy()) { if (k && (fresh || (k !== 'a' && k !== 'b'))) UI.press(k); } else if (fresh && ACTS[e.code]) { Sound.start(); Game.act(ACTS[e.code]); }
});
addEventListener('keyup', e => { if (e.code.startsWith('Shift')) held.run = false; held[KEYS[e.code] || e.code] = false; });
addEventListener('blur', () => { for (const k in held) held[k] = false; });
const joy = { x: 0, z: 0 };
function bindPad() {
  const pad = $('#stick'), nub = $('#stick i'); let last = null;
  const set = e => { const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } nub.style.transform = `translate(${x * R * .5}px,${y * R * .5}px)`; const k = d < .35 ? null : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up'; if (UI.busy()) { joy.x = joy.z = 0; if (k && k !== last) UI.press(k); } else { joy.x = d < .2 ? 0 : x; joy.z = d < .2 ? 0 : y; } last = k; };
  const off = () => { joy.x = joy.z = 0; last = null; nub.style.transform = ''; };
  pad.onpointerdown = e => { e.preventDefault(); Sound.start(); pad.setPointerCapture(e.pointerId); set(e); }; pad.onpointermove = e => pad.hasPointerCapture(e.pointerId) && set(e); pad.onpointerup = pad.onpointercancel = off;
  for (const [id, k, act] of [['#btnA', 'a', 'main'], ['#btnB', 'b', 'roll']]) $(id).onpointerdown = e => { e.preventDefault(); Sound.start(); if (UI.busy()) UI.press(k); else Game.act(act); };
}

// ---------- Shared bits of markup ----------
const chip = t => `<span class="chip" style="--c:${TYPES[t].c}">${t}</span>`;
const rchip = sp => `<span class="chip" style="--c:${RAR(sp).c}">${RAR(sp).n}</span>`;
const bar = m => { const f = m.hp / maxHp(m); return `<span class="bar"><i class="${f > .5 ? '' : f > .2 ? 'mid' : 'low'}" style="width:${f * 100}%"></i></span>`; };
const face = (sp, cls = '') => `<span class="face ${cls}"><img src="${SPRITE_DATA[sp]}" alt="" draggable="false"></span>`;
const ST = { scorch: 'Scorched', daze: 'Dazed' };
const monRow = m => `${face(m.sp, m.hp > 0 ? '' : 'out')}<span class="grow"><span class="row"><strong>${m.alpha ? 'Alpha ' : ''}${DEX[m.sp].n}</strong><span>Lv ${m.lv}</span></span>${bar(m)}<span class="row small"><span>${m.hp > 0 ? Math.ceil(m.hp) + ' / ' + maxHp(m) : 'Tuckered out'}</span><span>${ST[m.st] || (Life.unitOf(m) && !Bout.on ? 'Out with you' : '')}</span></span></span>`;
const moveRow = (id, foe) => { const [n, t, p] = MOVES[id], e = foe && p ? effect(t, DEX[foe.sp].t) : 1; return `<span class="grow"><strong>${n}</strong><span class="row small">${chip(t)}<span>${p ? 'Power ' + p : 'Support'}</span></span></span>${e > 1 ? '<em class="good">Strong</em>' : e < 1 ? '<em class="bad">Weak</em>' : ''}`; };
