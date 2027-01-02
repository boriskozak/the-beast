// Game controller (PS5 and friends): driving, walking, menus and mini-games, plus the button hints on screen.
'use strict';
const Pad = {
  on: false, api: null, was: {}, seen: 0, ax: [0, 0, 0, 0], rep: 0, dir: '', hintKey: '', el: null, quiet: 0,
  names: ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'create', 'options', 'l3', 'r3', 'up', 'down', 'left', 'right', 'ps', 'touch'],
  read() {
    let best = null; let L = []; try { L = navigator.getGamepads ? [...navigator.getGamepads()] : []; } catch (e) { } if (this.fake) L = [this.fake];
    for (const g of L) { if (!g || g.connected === false) continue; const s = this.map(g); s.g = g; s.busy = s.a.some(v => Math.abs(v) > .35) || Object.values(s.b).some(v => v > .5); if (!best || (s.busy && !best.busy)) best = s; } return best;
  },
  map(g) {
    const B = g.buttons.map(b => typeof b === 'number' ? b : b.pressed ? Math.max(b.value, .6) : b.value > .06 ? b.value : 0), A = g.axes, b = {};
    if (g.mapping !== 'standard' && /054c|dualsense|dualshock|wireless controller/i.test(g.id) && A.length >= 6) { // a Sony pad the browser passes through raw
      ['square', 'cross', 'circle', 'triangle', 'l1', 'r1', 'l2', 'r2', 'create', 'options', 'l3', 'r3', 'ps', 'touch'].forEach((n, i) => b[n] = B[i] || 0); if ((A[3] + 1) / 2 > .06 && this.trig) b.l2 = (A[3] + 1) / 2; if ((A[4] + 1) / 2 > .06 && this.trig) b.r2 = (A[4] + 1) / 2; if (A[3] < -.5 && A[4] < -.5) this.trig = 1; const h = A[9]; if (h !== undefined && h >= -1.05 && h <= 1.05) { const k = Math.round((h + 1) * 3.5); b.up = +(k === 0 || k === 1 || k === 7); b.right = +(k > 0 && k < 4); b.down = +(k > 2 && k < 6); b.left = +(k > 4 && k < 8); }
      return { a: [A[0], A[1], A[2], A[5]], b };
    }
    this.names.forEach((n, i) => b[n] = B[i] || 0); return { a: [A[0] || 0, A[1] || 0, A[2] || 0, A[3] || 0], b };
  },
  buzz(k, ms = 140) { if (!this.on || !this.g) return; try { this.g.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: clamp(k, 0, 1), weakMagnitude: clamp(k * .7, 0, 1) })?.catch?.(() => { }); } catch (e) { } },
  use(v) { if (this.on === v) return; this.on = v; document.body.classList.toggle('pad', v); this.hintKey = ''; if (!v) this.api.release(); },
  // which layer takes the buttons now
  layer() { const s = id => { const e = document.getElementById(id); return e && !e.hidden; }; return s('menu') ? 'menu' : this.api.G.mode === 'title' ? 'title' : s('deal') ? 'deal' : s('jam') ? 'jam' : s('cook') ? 'cook' : 'play'; },
  root() { const l = this.layer(); return l === 'menu' ? document.getElementById('menu') : l === 'deal' ? document.getElementById('deal') : l === 'title' ? document.getElementById('go') : null; },
  items() { const r = this.root(); return r ? [...r.querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent) : []; },
  focus(e) { if (!e) return; e.focus({ preventScroll: true }); e.scrollIntoView?.({ block: 'nearest' }); this.el = e; },
  keep() { const L = this.items(), n = this.layer() === 'deal' ? document.querySelectorAll('#dOpts button').length : 0, fresh = n > 0 && !this.nOpt; this.nOpt = n; if (!L.length) return; if (!fresh && L.includes(document.activeElement)) return; this.focus(L.find(b => b.classList.contains('cur')) || (this.layer() === 'deal' ? L.find(b => b.id !== 'dQuit') : L.find(b => !b.dataset.x)) || L[0]); },
  move(d) {
    const L = this.items(); if (!L.length) return; if (!L.includes(document.activeElement)) return this.keep(); const c = document.activeElement.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2; let b = null, m = 1e9;
    for (const e of L) { if (e === document.activeElement) continue; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let along, off; if (d === 'left' || d === 'right') { along = (x - cx) * (d === 'right' ? 1 : -1); off = Math.max(0, Math.abs(y - cy) - (c.height + r.height) * .3); } else { along = (y - cy) * (d === 'down' ? 1 : -1); off = Math.max(0, Math.max(r.left - c.right, c.left - r.right)) + Math.abs(x - cx) * .15; } if (along < 6) continue; const s = along + off * 3; if (s < m) { m = s; b = e; } } this.focus(b);
  },
  press(e) { e = e || document.activeElement; if (!e || !this.items().includes(e)) return this.keep(); if (e.closest('#dOpts')) e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); else e.click(); },
  poll(dt) {
    const s = this.read(), A = this.api; if (!s) { if (this.on) this.use(false); return; } this.g = s.g; if (s.busy) { this.use(true); this.quiet = performance.now(); } if (!this.on) return;
    const hit = {}; for (const n of this.names) { const d = s.b[n] > .5; hit[n] = d && !this.was[n]; this.was[n] = d; }
    const dz = (x, y, z = .14) => { const l = Math.hypot(x, y); if (l < z) return [0, 0]; const k = Math.min(1, (l - z) / (.95 - z)) / l; return [x * k, y * k]; }, [lx, ly] = dz(s.a[0], s.a[1]), [rx, ry] = dz(s.a[2], s.a[3]), l = this.layer(), I = A.inp, G = A.G, held = n => s.b[n] > .5;
    if (Shawn.pad(hit) || G.R?.pad?.(hit)) return;
    if (l !== this.last) { A.release(); this.last = l; this.hintKey = ''; }
    if (l === 'menu' || l === 'deal' || l === 'title') {
      this.keep(); const d = held('up') || ly < -.55 ? 'up' : held('down') || ly > .55 ? 'down' : held('left') || lx < -.55 ? 'left' : held('right') || lx > .55 ? 'right' : ''; if (d !== this.dir) { this.dir = d; this.rep = .38; if (d) this.move(d); } else if (d && (this.rep -= dt) < 0) { this.rep = .12; this.move(d); }
      if (l === 'menu') { if (ry) document.getElementById('menu').scrollTop += ry * 900 * dt; if (hit.circle || hit.options || hit.touch) { A.close(); return; } } if (hit.cross || (l === 'title' && hit.options)) this.press();
    } else if (l === 'jam') { if (hit.cross || hit.square || hit.r2 || hit.r1 || hit.l1 || hit.l2) A.jam(); if (hit.triangle) A.jamQuit(); }
    else if (l === 'cook') { I.wood = held('cross') || s.b.r2 > .2 ? 1 : 0; I.vent = held('square') || s.b.l2 > .2 ? 1 : 0; }
    else {
      const foot = G.onFoot, inside = G.inside, c = G.cam; if (rx || ry) { c.yaw -= rx * Math.abs(rx) ** .5 * 2.7 * dt; c.pitch = clamp(c.pitch + ry * 1.7 * dt, inside ? -1.45 : -.6, inside ? 1.45 : 1.2); c.hold = 1.2; } if (hit.options) return A.map(); if (hit.touch || hit.create) return Calls.ring ? Calls.answer() : A.who();
      G.gear?.pad(foot && held('cross')); if (foot || inside) { I.x = lx; I.y = ly; I.gas = I.brake = I.boost = I.drift = 0; if (inside) { if (hit.cross) A.act(0); if (hit.square) A.act(1); } else if (hit.square && G.up) A.act(1); } else { I.x = Math.sign(lx) * Math.abs(lx) ** 1.35; I.y = 0; I.gas = s.b.r2 > .06 ? Math.min(1, s.b.r2 * 1.05) : 0; I.brake = s.b.l2 > .06 ? Math.min(1, s.b.l2 * 1.05) : 0; I.boost = held('cross') ? 1 : 0; I.drift = held('square') || held('r1') ? 1 : 0; if (G.fly?.on) I.y = ly; if (hit.l3 && (G.fly?.on || G.fly?.may())) G.fly.toggle(); const h = (held('l3') && !G.fly) || held('l1'); if (h !== !!this.horn) { this.horn = h; A.horn(h ? 1 : 0); } }
      if (hit.triangle) A.out(); if (hit.up) A.inside(); if (hit.down) A.cook(); if (hit.left) A.radio(); if (hit.right) A.lights(); if (hit.r3 || (foot && hit.r1)) A.view();
    }
    this.hints(l);
  },
  // a short row of button hints that follows what can be done right now
  hints(l) {
    const G = this.api.G, v = id => { const e = document.getElementById(id); return e && !e.hidden && e.offsetParent !== undefined ? e.textContent : ''; }, L = []; if (l === 'menu') L.push(['cross', 'Select'], ['circle', 'Close']); else if (l === 'jam') L.push(['cross', 'Play'], ['triangle', 'Leave']); else if (l === 'cook') L.push(['cross', 'Add wood'], ['square', 'Open vent']); else if (l === 'deal') L.push(['cross', 'Say it']);
    else if (l === 'play') { const slow = Math.hypot(G.van.vx, G.van.vz) < 1.5; if (G.inside) { if (v('bDo')) L.push(['cross', v('bDo')]); if (v('bNext')) L.push(['square', v('bNext')]); L.push(['up', 'Drive'], ['triangle', 'Get out']); } else if (G.onFoot) { if (G.gear?.label()) L.push(['cross', G.gear.label()]); if (G.up) L.push(['square', G.up[0]]); if (v('bOut')) L.push(['triangle', v('bOut')]); else if (G.steal?.near()) L.push(['triangle', v('bDo')]); if (v('bCook')) L.push(['down', v('bCook')]); L.push(['options', 'Map']); } else if (G.fly?.on) L.push(['l3', 'Land'], ['r2', 'Faster'], ['l2', 'Slower'], ['cross', 'Boost']); else if (slow && G.ride) L.push(['triangle', 'Get out'], ['options', 'Map'], ['r2', 'Gas']); else if (slow) { L.push(['triangle', 'Get out'], ['up', 'Go inside'], ['down', v('bCook') || 'Smoke meats'], ['options', 'Map'], ['r2', 'Gas']); } else if ((G.pt = (G.pt || 0)) < 25) L.push(['r2', 'Gas'], ['l2', 'Brake'], ['cross', 'Boost'], ['square', 'Drift'], ['l1', 'Horn'], ['r3', 'Camera']); }
    const k = JSON.stringify(L); if (k === this.hintKey) return; this.hintKey = k; const box = document.getElementById('hints'); box.textContent = ''; for (const [b, t] of L) { const s = document.createElement('span'), i = document.createElement('i'); i.className = b; i.innerHTML = this.glyph[b] || ''; if (!this.glyph[b]) i.textContent = { l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', l3: 'L3', r3: 'R3', options: '☰' }[b] || b; s.append(i, t); box.append(s); }
  },
  glyph: { cross: '<svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5 5 15"/></svg>', circle: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="5.6"/></svg>', square: '<svg viewBox="0 0 20 20"><path d="M5 5h10v10H5z"/></svg>', triangle: '<svg viewBox="0 0 20 20"><path d="M10 4.2 16 14.6H4z"/></svg>', up: '<svg viewBox="0 0 20 20"><path d="M10 15V5m-4 4 4-4 4 4"/></svg>', down: '<svg viewBox="0 0 20 20"><path d="M10 5v10m-4-4 4 4 4-4"/></svg>', left: '<svg viewBox="0 0 20 20"><path d="M15 10H5m4-4-4 4 4 4"/></svg>', right: '<svg viewBox="0 0 20 20"><path d="M5 10h10m-4-4 4 4-4 4"/></svg>' },
  help: [['R2 / L2', 'Gas and brake'], ['Left stick', 'Steer, or walk'], ['Right stick', 'Look around'], ['✕', 'Boost, or use your gear on foot'], ['□ or R1', 'Drift'], ['L1 or L3', 'Horn'], ['△', 'Get in or out'], ['D-pad up', 'Go inside, or back to driving'], ['D-pad down', 'Smoke meats'], ['D-pad left / right', 'Radio, lights'], ['R3', 'Change camera'], ['Options', 'Map, trips and settings'], ['Touchpad', 'Switch character']]
};
