// Gear: one thing each character carries and uses on foot. This file holds the shared part first, then one Gear.add() per character.
// It is fetched on the first walk, so it never holds up the start.
//
// Gear.add(id, {
//   name, label          text for the driver menu and for the button (label may be a function, read a few times a second)
//   hand: p => Object3D  the model; -z points back at the palm's owner, +z away, +y up, the origin sits in the fist
//   use(k)               the button was pressed (with hold: true, released; k is then the charge from 0 to 1)
//   pose(p, dt)          every frame on foot, after the walk; default holds the model in front. Use Gear.hold / Gear.left to move the hands
//   step(dt, inHand)     every frame while this character is picked, on foot or not
//   stop()               put everything back: switching, travel, getting in, a race
// })
'use strict';
const Gear = (() => {
  const L = {}, $ = id => document.getElementById(id), R1 = Math.random, api = () => Ev.api, G = () => Ev.api.G, told = {};
  let cur = null, model = null, owner = null, down = false, charge = 0, rid = null, tl = 0;
  const say = (s, d = 3.4) => api().toast(s, d);
  const ready = () => { const g = G(); return g.mode === 'play' && g.onFoot && !g.roof && !g.inside && !g.cook && !g.jam && !g.ride && !Ev.solo && !Ev.show && !api().busy(); };
  const hold = (p, x, y, z, rx = 0, ry = 0, rz = 0, ex = -1, ey = -.6, ez = -.2) => { reachTo(p.ikR, x, y, z, ex, ey, ez); if (model) { model.position.set(x, y, z); model.rotation.set(rx, ry, rz); } };
  const left = (p, x, y, z, ex = 1, ey = -.6, ez = -.2) => reachTo(p.ikL, x, y, z, ex, ey, ez);
  // a list that gives every entry a turn before any comes back
  let kinds = 0; const lines = a => { const k = 'gear' + kinds++, n = a.map((s, i) => String(i)); return () => a[+fresh(k, n)]; };
  const note = (f, d = .12, v = .14, type = 'triangle', at = 0) => { if (Snd.ctx) Snd.note(f, Snd.ctx.currentTime + at, d, type, v, 5000, Snd.out); };
  const puff = (x, y, z, n = 10, c = [1, 1, 1], v = 2) => { for (let i = 0; i < n; i++) FX.emit(x, y, z, (R1() - .5) * v, R1() * v, (R1() - .5) * v, .07, .25, .7, .6, c, 4); };
  const ground = (x, z) => { const R = G().R; return R.h(x, z) + (R.onRoad(x, z) < 0 ? .1 : 0); };
  function drop() { if (cur) cur.stop?.(); if (model) model.parent?.remove(model); model = owner = null; down = false; charge = 0; }
  function press() { if (!cur || !ready() || !model || down) return; down = true; charge = 0; if (cur.hold) cur.start?.(); else { cur.use(1); down = false; } }
  function release() { if (!down) return; down = false; if (cur?.hold) cur.use(charge); charge = 0; }
  function step(dt) {
    const g = G(), id = g.save.who, on = ready() && !!L[id] && !!g.crew[id], b = $('bGear');
    if (cur && (cur !== L[id] || rid !== g.rid)) drop(); cur = L[id] || null; rid = g.rid;
    if (on && !model) { const p = g.crew[id]; model = cur.made || (cur.made = cur.hand(p)); p.torso.add(now(model)); owner = p; tl = 0; if (!told[id] && cur.hint) { told[id] = 1; say(cur.hint, 4.5); } }
    if (!on && model) drop();
    if (on) { if (down && cur.hold) { const t = (cur.t = (cur.t || 0) + dt) / 1.5; charge = t % 2 < 1 ? t % 2 : 2 - t % 2; } else cur.t = 0; if (cur.pose) cur.pose(owner, dt); else hold(owner, -.2, .16, .32); }
    if (cur) cur.step?.(dt, on); if (b.hidden === on) b.hidden = !on; if (!on) return;
    if ((tl -= dt) < 0) { tl = .2; const s = typeof cur.label === 'function' ? cur.label() : cur.label; if (b.firstChild.textContent !== s) b.firstChild.textContent = s; }
    b.style.setProperty('--k', down && cur.hold ? charge : 0); b.style.setProperty('--m', cur.mark && cur.mark() !== null ? cur.mark() : -1);
  }
  { const b = $('bGear'); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } press(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, release); b.addEventListener('click', e => { if (e.detail === 0) { press(); setTimeout(release, 700); } }); }
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 'g' && !e.repeat && $('menu').hidden) press(); }); addEventListener('keyup', e => { if (e.key.toLowerCase() === 'g') release(); }); addEventListener('blur', release);
  // the new graphics draw things in the order they matter: whatever somebody just made comes first
  const now = o => { o.traverse(q => { q.__own = 15; }); return o; };
  return { now, add(id, o) { L[id] = o; }, step, press, release, hold, left, lines, say, note, puff, ground, ready, get list() { return L; }, get cur() { return cur; }, get model() { return model; }, get charge() { return down ? charge : 0; }, tag: id => L[id] && L[id].name ? `<small>Carries ${L[id].name}</small>` : '', dots: d => cur?.dots?.(d), pad(v) { if (v && !this.pv) press(); if (!v && this.pv) release(); this.pv = v; }, label: () => cur && model ? (cur.hold ? 'Hold: ' : '') + $('bGear').textContent : '' };
})();

// ---------- golf club: hold to wind up, let go near the mark to reach the flag ----------
Gear.add('jonny', (() => {
  const { lines, say, note, puff, ground } = Gear, g = () => Ev.api.G, R1 = Math.random, YD = 1.094;
  const quip = lines(['Jonny: This club has been in two lakes and one windshield.', 'Jonny: Found this ball in a glove box. Not our glove box.', 'Jonny: The cart did not make it. We do not talk about the cart.', 'Jonny: I told them I was at the dentist. Eighteen holes.', 'Jonny: The last guy who gave me swing tips moved away.', 'Jonny: Nobody saw the first two. Nobody saw anything.', 'Jonny: I play through. Ask the wedding party.', 'Jonny: I have a guy who finds the balls. I do not ask how.', 'Jonny: My caddie quit in the desert. We assume he quit.', 'Jonny: I have played in snow, sleet and one active crime scene. Par.', 'Jonny: They said members only. I said which one of you is going to stop me.', 'Jonny: That is a gimme. Everything is a gimme if you have the club.']);
  const oops = lines(['Jonny: Mulligan. Also, we should leave.', 'Jonny: That ball knew too much.', 'Jonny: The wind did that. Write down the wind.', 'Jonny: We are not going to look for that one.', 'Jonny: I meant to do that. I know a guy over there.']);
  let sw = null, ball = null, pin = null, flag = null, bm = null, view = null, lastPin = null;
  const A = new T3.Vector3(), UP = new T3.Vector3(0, 1, 0);
  function club() { const h = new T3.Group(), steel = M('#c9ced6', .25, .9); h.add(mesh(cylG(.013, .015, .27, 10, 0, .06, 0), M('#17181b', .8)), mesh(cylG(.006, .008, .8, 8, 0, .56, 0), steel), mesh(mergeGeos([tint(sphG(.062, 0, .965, -.05, .8, .52, 1.05, 16, 10), '#a5202c'), tint(boxG(.012, .05, .085, .044, .965, -.05), '#e8e8ea')]), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .3 }))); return h; }
  const aim = () => { const G = g(); return G.cam.a ?? G.foot.a; }, dist = k => 18 + 212 * k ** 1.15;
  function plant() { // a flag somewhere in front that a ball can reach
    const G = g(), R = G.R, F = G.foot, y0 = ground(F.x, F.z); pin = null; for (let i = 0; i < 60 && !pin; i++) { const a = aim() + (R1() - .5) * (i < 30 ? 1 : TAU), d = 60 + R1() * 125, x = F.x + Math.sin(a) * d, z = F.z + Math.cos(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) > R.half - 25 || R.hit(x, z, 2.5) || R.onRoad(x, z) < 2 || (!R.def.frozen && R.gh(x, z) < R.waterY + .5) || Math.abs(ground(x, z) - y0) > 9) continue; pin = { x, z, y: ground(x, z) }; }
    if (!flag) { flag = new T3.Group(); const sh = new T3.Shape(); sh.moveTo(0, 0); sh.lineTo(1.9, -.55); sh.lineTo(0, -1.1); const f = new T3.Mesh(new T3.ShapeGeometry(sh), new T3.MeshBasicMaterial({ color: '#ff3b2f', side: T3.DoubleSide })); f.position.y = 5.6; f.name = 'f'; flag.add(mesh(cylG(.045, .045, 5.7, 8, 0, 2.85, 0), M('#f4f4f0', .5)), f, new T3.Mesh(new T3.RingGeometry(.9, 1.15, 40).rotateX(-Math.PI / 2).translate(0, .25, 0), new T3.MeshBasicMaterial({ color: '#ff7a1c', transparent: true, opacity: .8 }))); Gear.now(flag); }
    if (pin) { flag.position.set(pin.x, pin.y, pin.z); if (flag.parent !== Ev.api.scene) Ev.api.scene.add(flag); flag.visible = true; } else flag.visible = false; lastPin = null;
  }
  const away = () => { const F = g().foot; return pin ? Math.hypot(pin.x - F.x, pin.z - F.z) : 0; };
  function fire(k) { // the ball leaves
    const s = Math.sin(sw.a), c = Math.cos(sw.a), a = sw.a, D = dist(k) * .97, el = .66, v = Math.sqrt(D * 17 / Math.sin(2 * el)); if (!bm) fire0(); if (bm.parent !== Ev.api.scene) Ev.api.scene.add(bm); bm.visible = true;
    const o = sw.b; ball = { x: o[0], y: o[1] + .1, z: o[2], x0: o[0], z0: o[2], a, vx: s * v * Math.cos(el), vz: c * v * Math.cos(el), vy: v * Math.sin(el), t: 0, n: 0, hits: 0 }; note(1900, .05, .3, 'square'); Snd.hit(.5, 900); puff(o[0], o[1], o[2], 16, [1, 1, 1], 2.6); view = matchMedia('(prefers-reduced-motion:reduce)').matches ? null : { t: 0 }; Pad.buzz(.6, 90);
  }
  function lookAway() { if (view) { view = null; g().eye = null; g().cam.d = undefined; } }
  function rest(why) {
    const b = ball, yd = Math.round(Math.hypot(b.x - b.x0, b.z - b.z0) * YD), d = pin ? Math.hypot(b.x - pin.x, b.z - pin.z) : 99; ball = null; let big, pay = 0;
    if (why) big = why; else if (d < 1.6) { big = 'Hole in one!'; pay = 500; } else if (d < 5) { big = 'Tap-in range'; pay = 150; } else if (d < 14) { big = 'On the green'; pay = 60; } else big = `${yd} yards`;
    const sub = why || (d >= 14 && pin && d > 45) ? oops() : quip(); Ev.api.banner(big, (pay ? `${d < 1.6 ? 'From ' + yd + ' yards' : Math.max(1, Math.round(d * YD)) + ' yards from the flag'}  +$${pay}` : pin && !why ? `${Math.round(d * YD)} yards from the flag` : `${yd} yards out`), 3); say(sub, 5); if (pay) { Ev.api.earn(pay); Snd.jingle(true); } if (d < 1.6) { bm.visible = false; for (let i = 0; i < 40; i++) FX.emit(pin.x, pin.y + 1, pin.z, (R1() - .5) * 6, 4 + R1() * 6, (R1() - .5) * 6, .08, 0, 1.8, 1, [[2, .5, .3], [.4, 1.4, 2], [2, 1.6, .3]][i % 3], 7); }
    const hold = view; setTimeout(() => { if (view === hold) lookAway(); if (pay) { const G = g(); if (Gear.model && G.save.who === 'jonny') plant(); } }, 1700);
  }
  function fly(dt) {
    const b = ball, G = g(), R = G.R; b.t += dt; const n = Math.max(1, Math.ceil(dt * 60)), h = dt / n;
    for (let i = 0; i < n && ball; i++) {
      b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h; b.vy -= 17 * h; const y = ground(b.x, b.z);
      if (Math.max(Math.abs(b.x), Math.abs(b.z)) > R.half - 4) return rest('Off the map');
      if (b.y - y < 6 && b.t > .12) { const q = R.hit(b.x, b.z, .1), H = q && (q[3].r ? 6 : 4.6); if (q && b.y - y < H) { b.x += q[0] * q[2]; b.z += q[1] * q[2]; const d = b.vx * q[0] + b.vz * q[1]; if (d < 0) { b.vx = (b.vx - 1.6 * d * q[0]) * .55; b.vz = (b.vz - 1.6 * d * q[1]) * .55; } if (b.hits++ < 3) { Snd.hit(.4, 500); note(520, .07, .2, 'square'); if (b.hits === 1) say(q[3].r ? 'Off a tree. Jonny calls that a bank shot.' : 'Off the wall. Still counts.', 2.4); } } }
      if (b.y - y < 1.9) {
        for (const t of [...R.traffic, { x: G.van.x, z: G.van.z, me: 1 }]) if (!b.car && b.t > .25 && Math.hypot(t.x - b.x, t.z - b.z) < (t.me ? 2.6 : 1.9)) { b.car = 1; b.vx *= -.35; b.vz *= -.35; b.vy = 5; Snd.hit(.6, 300); if (!t.me) t.stun = Math.max(t.stun, 1.2); say(t.me ? 'That was Beast. Colin heard that from anywhere.' : 'That was a windshield. Jonny is suddenly very interested in birds.', 3.4); }
        for (const k of R.knock) if (!k.v && Math.hypot(k.x - b.x, k.z - b.z) < k.r + .3) { k.v = [b.vx * .3, 4, b.vz * .3]; k.w = [R1() * 9 - 4, R1() * 6, R1() * 9 - 4]; b.vx *= .4; b.vz *= .4; Snd.hit(.4, 240); }
      }
      if (b.y <= y) {
        if (!R.def.frozen && R.gh(b.x, b.z) < R.waterY) { puff(b.x, R.waterY, b.z, 26, [.8, .9, 1], 5); bm.visible = false; return rest('Splash'); } if (R.def.pit && y < R.def.pit) { bm.visible = false; return rest('Into the canyon'); }
        b.y = y; const hard = R.onRoad(b.x, b.z) < 0, e = hard ? .55 : .3; if (b.vy < -1.5) { puff(b.x, y, b.z, 8, [1, 1, 1], 1.8); Snd.hit(.15, hard ? 700 : 240); } b.vy = Math.abs(b.vy) * e; const f = hard ? .75 : .34; b.vx *= f; b.vz *= f; b.n++; if (pin && Math.hypot(b.x - pin.x, b.z - pin.z) < 1.6 && Math.hypot(b.vx, b.vz) < 9) return rest(); if (b.vy < .8 || b.n > 9) return rest();
      }
    }
    if (R.walkers) for (const w of R.walkers.all) if (!w.cold && !w.flee && b.y - w.y < 5 && Math.hypot(w.x - b.x, w.z - b.z) < 5) { w.flee = 1.5; if (!b.fore) { b.fore = 1; say('FORE!', 1.4); } }
    if (b.t > 14) rest();
  }
  function plan() { // hands round the chest, club cocked at the wrists: 0 is the ball, minus is the backswing
    const T = sw.t; if (sw.ph === 'up') return -Gear.charge; if (sw.ph === 'down') return T < .2 ? lerp(-sw.k0, 0, (T / .2) ** 1.6) : T < .55 ? Math.sin((T - .2) / .35 * Math.PI / 2) : 1; return 0;
  }
  function fire0() { bm = mesh(sphG(.07, 0, 0, 0, 1, 1, 1, 12, 8), new T3.MeshBasicMaterial({ color: '#ff8a1e' }), false); Gear.now(bm); }
  return {
    name: 'a golf club', label: 'Swing', hold: true, hint: 'Jonny brought the club. Turn to the flag, hold Swing, let go at the mark', hand: club, mark: () => pin && !ball ? clamp(((away() - 18) / 212), 0, 1) ** (1 / 1.15) : null,
    start() { if (ball || (sw && sw.ph === 'down')) return; if (!pin || away() < 25 || away() > 235) plant(); lookAway(); sw = { ph: 'up', t: 0, a: aim() }; if (pin && lastPin !== pin) { lastPin = pin; say(`${Math.round(away() * YD)} yards to the flag. Look at it to aim`, 2.6); } },
    use(k) { if (!sw || sw.ph !== 'up') return; if (k < .06) { sw = null; return; } sw.ph = 'down'; sw.t = 0; sw.k = k; sw.k0 = Math.max(.35, k); Snd.whoosh?.(); },
    pose(p, dt) {
      const G = g(), F = G.foot; if (!sw) { const b = Math.sin(p.ph * 2) * .012 * Math.min(1, F.v); Gear.hold(p, -.19, .17 + b, .27); A.set(-.02, .32, -.27).normalize(); Gear.model.quaternion.setFromUnitVectors(UP, A); return; }
      sw.p = p; sw.t += dt; F.v = 0; if (sw.ph === 'up') sw.a = aim(); const a = sw.a - Math.PI / 2; F.a = a; p.g.rotation.y = a; p.pose(G.t, 0, ''); const u = plan(), S = Math.sin(sw.a), C = Math.cos(sw.a), fx = Math.sin(a), fz = Math.cos(a); { const x = F.x + fx * .84 + S * .06, z = F.z + fz * .84 + C * .06; sw.b = [x, ground(x, z) + .08, z]; }
      p.lL.a.rotation.set(-.42, 0, .14); p.lR.a.rotation.set(-.42, 0, -.14); p.lL.c.rotation.x = p.lR.c.rotation.x = .42; p.hips.position.y = p.h0 - .045; p.hips.rotation.y = u * .3; p.torso.rotation.set(.36 - Math.max(0, u) * .22, u * .75, 0); p.head.rotation.set(.3 - Math.max(0, u) * .4, u > 0 ? u * .5 : -u * .7, 0);
      const h = u * 1.75, w = u * 3.5, r = .45, D = [-.54, .84], at = q => [Math.sin(q), Math.cos(q) * D[0], Math.cos(q) * D[1]], e = at(h), d = at(w); Gear.hold(p, e[0] * r, .24 + e[1] * r, .04 + Math.max(.2, e[2] * r + .06), 0, 0, 0, -1, -.5, -.3); Gear.left(p, e[0] * r + .02, .28 + e[1] * r, .04 + Math.max(.2, e[2] * r + .04), 1, -.5, -.3); Gear.model.quaternion.setFromUnitVectors(UP, A.set(d[0], d[1], d[2]).normalize());
      if (!ball && sw.ph === 'up') { if (!bm) fire0(); bm.visible = true; bm.position.set(...sw.b); bm.scale.setScalar(1); if (bm.parent !== Ev.api.scene) Ev.api.scene.add(bm); }
      if (sw.ph === 'down') { if (sw.t >= .2 && !sw.hit) { sw.hit = 1; fire(sw.k); } if (sw.t > 1.5) { sw = null; F.a += Math.PI / 2; } }
    },
    step(dt, on) {
      const G = g(); if (ball) { fly(dt); if (ball) { bm.position.set(ball.x, ball.y + .05, ball.z); bm.scale.setScalar(clamp(Math.hypot(ball.x - G.cam.x, ball.z - G.cam.z) * .02, 1, 4)); for (let i = 0; i < 2; i++) FX.emit(ball.x - ball.vx * dt * i * .5, ball.y, ball.z - ball.vz * dt * i * .5, 0, 0, 0, .16, -.05, .9, .5, [2, .8, .25]); } }
      if (view && on) { view.t += dt; const b = bm.position; if (view.t > .45) { const s = Math.sin(sw?.a ?? view.a), c = Math.cos(sw?.a ?? view.a); view.a = sw?.a ?? view.a; const x = b.x - s * 11, z = b.z - c * 11, y = Math.max(b.y + 2.6, ground(x, z) + 2.2); if (!view.p) view.p = [G.foot.x - s * 4, G.foot.y + 2.4, G.foot.z - c * 4]; const k = 1 - Math.exp(-5 * dt); view.p = view.p.map((v, i) => lerp(v, [x, y, z][i], k)); view.p[1] = Math.max(view.p[1], ground(view.p[0], view.p[2]) + .8); G.eye = [view.p, [b.x + s * 3, b.y + .2, b.z + c * 3], innerHeight > innerWidth ? 66 : 50]; } if (!sw && Math.hypot(G.inp.x, G.inp.y) > .3 || G.keys.w || G.keys.a || G.keys.d) lookAway(); }
      if (flag?.visible) { const f = flag.children[1]; f.rotation.y = Math.sin(G.t * 1.7) * .35 + 1; f.scale.y = 1 + Math.sin(G.t * 9) * .05; }
    },
    stop() { lookAway(); sw = ball = null; pin = null; if (bm) bm.visible = false; if (flag) flag.visible = false; }, dots(d) { if (pin && flag?.visible) d(pin.x, pin.z, 9, '#ff3b2f', 1); },
    test: () => ({ sw, ball, pin, view }), plant
  };
})());

// ---------- swarm: small flying helpers that take one job after another ----------
Gear.add('boris', (() => {
  const { say, note, puff, ground, lines } = Gear, g = () => Ev.api.G, R1 = Math.random, N = 52, B = [], O = new T3.Object3D(), COL = ['#7fe3ff', '#ffb45a', '#b79bff', '#8df0a4', '#ff8fb0'];
  const FONT = { L: '100100100100111', G: '111100101101111', T: '111010010010010', M: '101111111101101', D: '110101101101110', O: '111101101101111', N: '110101101101101', E: '111100110100111' };
  const word = s => { const P = []; [...s].forEach((ch, i) => [...FONT[ch]].forEach((v, k) => { if (v === '1') P.push([(i * 4 + k % 3 - (s.length * 4 - 2) / 2) * .19, (4 - (k / 3 | 0)) * .19]); })); return P; };
  let m = null, job = null, men = []; const wait = lines(['Still thinking...', 'Please hold. The agents are asking other agents.', 'They saw your message. All fifty two of them.', 'Two of them quit. One of them is a lawyer now.']);
  function make() { const G0 = mergeGeos([tint(sphG(1, 0, 0, 0, 1, .8, 1, 10, 8), '#ffffff'), tint(sphG(.52, 0, .05, .66, 1.25, .7, .6, 10, 6), '#0b1020'), tint(sphG(.15, .3, .1, 1, 1, 1, .5, 6, 4), '#ffffff'), tint(sphG(.15, -.3, .1, 1, 1, 1, .5, 6, 4), '#ffffff'), ...[1, -1].map(s => tint(cylG(.75, .75, .06, 10, s * 1.15, .7, 0), '#9fb2c8'))]); m = new T3.InstancedMesh(G0, new T3.MeshBasicMaterial({ vertexColors: true }), N); m.frustumCulled = false; Gear.now(m); m.boundingSphere = new T3.Sphere(new T3.Vector3(), 4); for (let i = 0; i < N; i++) { m.setColorAt(i, new T3.Color(COL[i % COL.length])); B.push({ x: 0, y: -50, z: 0, k: 3.5 + R1() * 4, w: R1() * TAU, r: .75 + R1() * .75, h: 1.1 + R1() * 1.25, s: .8 + R1() * .5, d: R1() < .5 ? 1 : -1 }); } }
  const intro = lines(['Fifty two agents, zero supervision.', 'Boris typed one sentence. Now it is a department.', 'Boris asked for one agent. That agent hired the rest.']);
  const JOBS = [
    { say: 'On it! Reviewing everything...', end: 'Reviewed. Nobody read it. Approved anyway.', T: 6, word: 'LGTM' },
    { say: '"Build me a mansion," says Boris', end: 'Done! It is a snowman. All tests pass.', T: 6.5, snow: 1 },
    { say: 'The agents are taking initiative...', end: 'The agents put Boris back. They discussed it first.', T: 6, lift: 1 },
    { say: 'Quick stand-up meeting', end: 'The vote was 51 to 1. They will not say about what.', T: 6.5, ring: 1 },
    { say: 'Sent the agents to top off Beast', end: 'Boost tank full. Do not ask where they found the gas.', T: 5, beast: 1 },
    { say: 'Looking for savings...', end: 'Found $40 under the seats. The agents charged $38 to find it.  +$2', T: 5, dig: 1 },
    { say: 'Almost finished, they say...', end: 'It was not done. It was very confident, though.', T: 6, word: 'DONE' }
  ], next = lines(JOBS); let force = -1;
  function snowman(x, z) { const w = '#f3f6fb', k = '#16181b', o = mesh(mergeGeos([tint(sphG(.5, 0, .4, 0), w), tint(sphG(.36, 0, 1.05, 0), w), tint(sphG(.26, 0, 1.55, 0), w), tint(cylG(.04, .004, .3, 8, 0, 1.55, .38, -Math.PI / 2), '#ff7a1c'), ...[-.1, .1].map(q => tint(sphG(.035, q, 1.62, .235, 1, 1, .6, 8, 6), k)), tint(boxG(.5, .2, .02, 0, 1.08, .37), '#d9b27a')]), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .85 })); o.scale.setScalar(.01); Gear.now(o); const F = g().foot, e = g().R.prop(o, x, z, .5, Math.atan2(F.x - x, F.z - z)); men.push([g().R, e]); if (men.length > 3) { const [R, q] = men.shift(); R.g.remove(q.obj); const i = R.knock.indexOf(q); if (i >= 0) R.knock.splice(i, 1); } return e; }
  return {
    name: 'a swarm of AI agents', label: () => job ? 'Working...' : 'Ask the agents', hint: intro(),
    hand() { const h = new T3.Group(); h.add(mesh(boxG(.078, .155, .01, 0, .06, 0), M('#101216', .3, .5))); const s = new T3.Mesh(new T3.PlaneGeometry(.068, .142).rotateY(Math.PI).translate(0, .06, -.0056), new T3.MeshBasicMaterial({ color: '#7fd8ff' })); h.add(s); return h; },
    use() { if (job) return say(wait(), 2); const j = force < 0 ? next() : JOBS[force], F = g().foot; force = -1; job = { ...j, t: 0, w: j.word ? word(j.word) : null }; say(j.say, 2.6); [880, 1175, 1568].forEach((f, i) => note(f, .09, .12, 'triangle', i * .08));
      if (j.snow) { const c = [0, .7, -.7, 1.4, -1.4, 2.4, -2.4, 3.1].map(q => [F.x + Math.sin(F.a + q) * 2.6, F.z + Math.cos(F.a + q) * 2.6]).find(([x, z]) => !g().R.hit(x, z, .7) && Math.hypot(x - g().van.x, z - g().van.z) > 4.6); if (c) job.man = snowman(...c); else job.end = 'No room for a mansion. The agents filed a complaint.'; } },
    pose(p, dt) { const G = g(), q = job ? 1 : 0; Gear.hold(p, -.09, .27, .27, .35, .25, 0); if (q) Gear.left(p, .02, .3 + Math.sin(G.t * 16) * .012, .27); if (q && G.foot.v < .3) p.head.rotation.set(job.t < 1.6 ? .3 : -.12, 0, 0); if (job?.lift) { const t = job.t, y = smooth(.6, 2, t) * smooth(5.6, 4.9, t) * 1.7; p.g.position.y += y; if (y > .1) { G.foot.v *= .8; reachTo(p.ikR, -.5, .45 + Math.sin(G.t * 9) * .08, .1, -1, -.4, -.2); reachTo(p.ikL, .5, .45 - Math.sin(G.t * 9) * .08, .1, 1, -.4, -.2); Gear.model.position.set(-.5, .47, .12); p.lL.a.rotation.x = Math.sin(G.t * 7) * .5; p.lR.a.rotation.x = -Math.sin(G.t * 7) * .5; job.y = y; } else if (job.y) { job.y = 0; if (t > 3) { puff(G.foot.x, G.foot.y, G.foot.z, 22, [1, 1, 1], 3); Snd.hit(.5, 160); } } } },
    step(dt, on) {
      if (!on) { if (m) m.visible = false; return; } const G = g(), F = G.foot, t = G.t; if (!m) make(); if (m.parent !== Ev.api.scene) Ev.api.scene.add(m); if (!m.visible || B[0].y < -40) for (const b of B) { b.x = F.x + (R1() - .5) * 5; b.y = F.y + 3 + R1() * 3; b.z = F.z + (R1() - .5) * 5; } m.visible = true;
      const j = job, a = (G.cam.a ?? F.a) + Math.PI, cx = Math.cos(a), sx = -Math.sin(a), van = G.van, S = Math.sin(van.a), C = Math.cos(van.a), nearVan = Math.hypot(van.x - F.x, van.z - F.z) < 70; if (j) { j.t += dt; if (j.man && !j.man.v) { const k = smooth(1, 4.6, j.t); j.man.obj.scale.setScalar(Math.max(.01, k)); if (k > 0 && k < 1 && R1() < .5) puff(j.man.x, ground(j.man.x, j.man.z) + k, j.man.z, 1, [1, 1, 1], 1.5); } }
      const live = j && j.t < j.T - .9;
      for (let i = 0; i < N; i++) {
        const b = B[i], q = t * (1.1 + b.s * .5) * b.d + b.w; let x = F.x + Math.sin(q) * b.r, y = F.y + b.h + Math.sin(t * 2.3 + b.w * 3) * .14, z = F.z + Math.cos(q) * b.r, k = b.k, face = q + (b.d > 0 ? Math.PI / 2 : -Math.PI / 2);
        if (live) {
          if (j.w && i < j.w.length) { const [u, v] = j.w[i]; x = F.x + cx * u; z = F.z + sx * u; y = F.y + 2.15 + v; k = 7; face = a; } else if (j.w) { y += 1.6; }
          else if (j.ring) { const o = i % 2, w = i / N * TAU * 2, r = o ? 1.7 : 1.35; x = F.x + Math.sin(w) * r; z = F.z + Math.cos(w) * r; y = F.y + (o ? 1.65 : 1.25) + Math.max(0, Math.sin(t * 9 + i * 2.4)) * (Math.floor(t * 1.3) % N === i || i % 9 === Math.floor(t * 1.3) % 9 ? .22 : 0); face = w + Math.PI; k = 6; }
          else if (j.lift) { const w = i / N * TAU * 3, r = .34 + i % 3 * .13; x = F.x + Math.sin(w + t) * r; z = F.z + Math.cos(w + t) * r; y = F.y + (j.y || 0) + (i % 2 ? .02 : .95) - (j.t < 1 ? 0 : .05); k = 12; }
          else if (j.man) { const w = t * 5 * b.d + b.w, h = i / N * 1.9; x = j.man.x + Math.sin(w) * (.75 - h * .15); z = j.man.z + Math.cos(w) * (.75 - h * .15); y = ground(j.man.x, j.man.z) + h; k = 6; }
          else if ((j.beast || j.dig) && nearVan) { const l = (i / N - .5) * 6.6, o = (i % 2 ? 1 : -1) * 1.35; x = van.x + S * l + C * o; z = van.z + C * l - S * o; y = van.y + 1 + Math.abs(Math.sin(t * 4 + i)) * 1.5; k = 3.2; }
        }
        const f = 1 - Math.exp(-k * dt); b.x = lerp(b.x, x, f); b.y = lerp(b.y, Math.max(y, ground(b.x, b.z) + .1), f); b.z = lerp(b.z, z, f); O.position.set(b.x, b.y, b.z); O.rotation.set(0, face, Math.sin(t * 5 + b.w) * .15); O.scale.setScalar(.05 * b.s * (j?.w && live && i < j.w.length ? 1.25 : 1)); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
      }
      m.instanceMatrix.needsUpdate = true; m.boundingSphere.center.set(F.x, F.y + 1.5, F.z);
      if (j && j.t >= j.T) { job = null; if (j.beast) G.boost = 100; if (j.dig) Ev.api.earn(2); if (j.man && !j.man.v) j.man.obj.scale.setScalar(1); note(1318, .16, .14); note(1760, .25, .14, 'triangle', .12); say(j.end, 4.6); }
    },
    stop() { job?.man?.obj.scale.setScalar(1); job = null; if (m) m.visible = false; }, test: () => ({ job, m, men, B, n: JOBS.length }), pick: i => { job = null; force = i; }
  };
})());

// ---------- car lot: a price for every parked or stopped car, and an air dancer for everywhere else ----------
Gear.add('mike', (() => {
  const { say, note, puff, ground, lines } = Gear, g = () => Ev.api.G, R1 = Math.random, ST = [['$4,995', 'RUNS GOOD'], ['$2,999', 'AS IS'], ['0% DOWN', '0% SENSE'], ['$7,777', 'LOW MILES*'], ['SALE!', 'EVERYTHING GOES'], ['$899', 'HEATER EXTRA'], ['$3,500', 'FRESH REPO'], ['$1,200', 'NO QUESTIONS']], BP = [['$159,999', 'WAS $160,000'], ['$89,995', 'SMELLS LIKE BRISKET'], ['$12,995', 'TOILET INCLUDED'], ['$1 OBO', 'MUST GO TODAY']];
  const pitch = lines(['Mike: One owner. He was fast, but he was one owner.', 'Mike: That is not rust. That is a two-tone finish.', 'Mike: The last owner does not need it where he is.', 'Mike: Let me go talk to my manager. I am my manager.', 'Mike: Do not open the trunk until you sign.', 'Mike: I sell it Friday, I repo it Monday. Same car. Same guy.', 'Mike: If it breaks down in the first mile, we will wave.', 'Mike: The smell is included.', 'Mike: Airbags are original. Used, but original.', 'Mike: It has never been in an accident. It has been in several on purposes.', 'Mike: Clean title. We washed it ourselves.', 'Mike: What do I have to do to get you in this car before he gets back?']);
  const beastPitch = ['Colin: Get that off my van.', 'Mike: Price just dropped, Colin. That is urgency.', 'Mike: I am not selling Beast. I am testing the market.', 'Colin: ONE DOLLAR?'];
  const danceLine = lines(['Come on down! There is no lot. There is barely a road.', 'Prices this low should be illegal. Two of them were.', 'Mike has a used car lot here now. That is how it works.', 'Grand opening! Also a going out of business sale.', 'Best salesman Mike ever hired. Never once asked about a pension.']);
  const over1 = lines(['You can run him over. You cannot make him stop selling.', 'He got up. He always gets up.', 'That is assault on a sales associate.']);
  const tex = {}, men = [], tags = []; let act = null, nb = 0, line = 0;
  const burst = t => tex[t.join()] || (tex[t.join()] = canvasTex(384, 288, c => { c.translate(192, 144); c.fillStyle = '#d5121d'; c.beginPath(); for (let i = 0; i < 36; i++) { const r = i % 2 ? 1 : .86, a = i / 36 * TAU; c.lineTo(Math.cos(a) * 188 * r, Math.sin(a) * 140 * r); } c.fill(); c.fillStyle = '#ffe21a'; c.beginPath(); for (let i = 0; i < 36; i++) { const r = i % 2 ? .92 : .79, a = i / 36 * TAU; c.lineTo(Math.cos(a) * 188 * r, Math.sin(a) * 140 * r); } c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c40d18'; const put = (s, y, z, w) => { c.font = `400 ${z}px "Bowlby One",Impact,sans-serif`; const q = c.measureText(s).width; if (q > w) c.font = `400 ${z * w / q}px "Bowlby One",Impact,sans-serif`; c.fillText(s, 0, y); }; put(t[0], -14, 82, 270); c.fillStyle = '#17181b'; put(t[1], 50, 34, 220); }, { aniso: 4 }));
  const sticker = (t, w) => new T3.Mesh(new T3.PlaneGeometry(w, w * .75), new T3.MeshBasicMaterial({ map: burst(t), alphaTest: .5, side: T3.DoubleSide, color: '#e8e8e8', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  // cars within arm's reach of the player
  function near() { const G = g(), F = G.foot, R = G.R; let b = null, m = 1.5; const see = (o, x, z, a, len, w, beast) => { const s = Math.sin(a), c = Math.cos(a), dx = F.x - x, dz = F.z - z, d = Math.hypot(Math.max(0, Math.abs(dx * s + dz * c) - len), Math.max(0, Math.abs(dx * c - dz * s) - w)); if (d < m) { m = d; b = { o, x, z, beast }; } }; see(Ev.api.beast.body, G.van.x, G.van.z, G.van.a, 3.7, 1.05, 1); for (const t of [...R.traffic.map(t => ({ car: t.c, x: t.x, z: t.z, a: t.a })), ...(R.left || [])]) if (t.car) see(t.car.g, t.x, t.z, t.a, 2.4, .95); for (const o of R.g.children) if (o.userData.car && Math.abs(o.position.x - F.x) < 5) see(o, o.position.x, o.position.z, o.rotation.y, 2.4, .95); return b; }
  const ray = new T3.Raycaster(), P0 = new T3.Vector3(), D0 = new T3.Vector3(), Q0 = new T3.Quaternion();
  function slap(c) { // find the glass by looking at the car from the front
    const o = c.o, L = []; o.updateWorldMatrix(true, true); o.traverseVisible(q => { if (q.isMesh && !q.isInstancedMesh && !q.isSkinnedMesh && !q.userData.tag) L.push(q); }); const old = tags.findIndex(t => t.o === o); if (old >= 0) { o.remove(tags[old].s); tags.splice(old, 1); }
    let h = null; for (const y of c.beast ? [1.95, 1.8] : [1.25, 1.4, 1.1]) { P0.set(c.beast ? -.42 : .3, y, 6); D0.set(0, 0, -1); o.localToWorld(P0); D0.transformDirection(o.matrixWorld); ray.set(P0, D0); ray.far = 9; h = ray.intersectObjects(L, false)[0]; if (h) break; } if (!h) return false;
    const t = c.beast ? BP[nb % BP.length] : ST[line % ST.length], s = sticker(t, c.beast ? .72 : .56); s.userData.tag = 1; Gear.now(s); D0.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (D0.dot(ray.ray.direction) > 0) D0.negate(); P0.copy(h.point).addScaledVector(D0, .035); o.worldToLocal(P0); s.position.copy(P0); o.getWorldQuaternion(Q0).invert(); D0.applyQuaternion(Q0); const yaw = Math.atan2(D0.x, D0.z), pit = -Math.asin(clamp(D0.y, -1, 1)); s.rotation.order = 'YXZ'; s.rotation.set(pit, yaw, -.12); o.add(s); tags.push({ o, s, R: g().R }); if (tags.length > 14) { const q = tags.shift(); q.o.remove(q.s); }
    if (c.beast) say(beastPitch[nb++ % BP.length], 4); else { line++; say(pitch(), 4.2); } Snd.hit(.4, 520); note(2093, .1, .12); note(2637, .22, .12, 'triangle', .08); return true;
  }
  // the air dancer: one skin bent along a moving curve every frame
  const H = 4.6, RG = 26, SG = 12, C1 = ['#e8262b', '#1e74e0', '#ffc21a', '#23a35a']; let made = 0;
  function dancer(x, z, a, k) {
    const P = [], K = [], X = [], c = new T3.Color(), add = (h, u, w, col) => { P.push([h, u, w]); c.set(col); K.push(c.r, c.g, c.b); }, tube = (h0, h1, r, col, arm) => { const b = P.length, n = arm ? 9 : RG; for (let i = 0; i <= n; i++) for (let j = 0; j <= SG; j++) { const q = j / SG * TAU, t = i / n; add(arm ? [arm, t] : lerp(h0, h1, t), Math.sin(q) * r * (arm ? 1 - t * .25 : 1), Math.cos(q) * r * (arm ? 1 - t * .25 : 1), col); } for (let i = 0; i < n; i++) for (let j = 0; j < SG; j++) { const p = b + i * (SG + 1) + j, q = p + SG + 1; X.push(p, p + 1, q, q, p + 1, q + 1); } }; tube(0, H, .3, C1[k % 4]); tube(0, 1, .13, C1[k % 4], 1); tube(0, 1, .13, C1[k % 4], -1);
    const disc = (h, u, r, col, s = 1) => { const b = P.length; add(h, u, .315, col); for (let j = 0; j <= 12; j++) { const q = j / 12 * TAU, uu = u + Math.cos(q) * r; add(h + Math.sin(q) * r * s, uu, Math.sqrt(Math.max(.01, .318 ** 2 - uu * uu)), col); } for (let j = 1; j <= 12; j++) X.push(b, b + j, b + j + 1); }; for (const s of [1, -1]) { disc(H - .5, s * .13, .1, '#ffffff'); } disc(H - .86, 0, .17, '#ffffff', .55);
    const face = P.length; for (const s of [1, -1]) disc(H - .5, s * .13, .045, '#111111'); disc(H - .9, 0, .1, '#7a0d14', .5); const geo = new T3.BufferGeometry(), pos = new T3.BufferAttribute(new Float32Array(P.length * 3), 3); geo.setAttribute('position', pos); geo.setAttribute('normal', new T3.BufferAttribute(new Float32Array(P.length * 3), 3)); geo.setAttribute('color', new T3.Float32BufferAttribute(K, 3)); geo.setIndex(X); const o = new T3.Group(), skin = new T3.Mesh(geo, new T3.MeshStandardMaterial({ vertexColors: true, roughness: .5, side: T3.DoubleSide, emissive: '#ffffff', emissiveIntensity: .04 })); skin.castShadow = true; skin.frustumCulled = false; const fan = mesh(mergeGeos([tint(cylG(.36, .4, .34, 18, 0, .17, 0), '#22252b'), tint(cylG(.33, .33, .06, 18, 0, .37, 0), '#ffcc22')]), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); o.add(fan, skin); Gear.now(o); g().R.put(o, x, z, a); o.position.y = ground(x, z);
    return { o, x, z, R: g().R, P, pos, geo, face, w: R1() * 9, up: 0, flat: 0, seen: new Set(), t: 0 };
  }
  const cv = Array.from({ length: 25 }, () => [0, 0, 0, 0, 0]);
  function bend(d, t) { // the curve first (24 joints), then every point is hung on it
    const n = 24, L = H / n, air = d.up * (1 - d.flat); let x = 0, y = .38, z = 0, ax = 0, az = 0; for (let i = 0; i <= n; i++) { const u = i / n; cv[i][0] = x; cv[i][1] = y; cv[i][2] = z; cv[i][3] = ax; cv[i][4] = az; const kick = Math.max(0, Math.sin(t * 1.3 + d.w)) ** 6; ax = (Math.sin(t * 3.1 - u * 4.2 + d.w) * .75 + Math.sin(t * 5.7 - u * 7 + d.w * 2) * .35 + kick * 1.5) * u * air + (1 - air) * Math.min(1.9, u * 9); az = (Math.sin(t * 2.3 - u * 3.4 + d.w * 3) * .5 + kick * .8) * u * air; x += Math.sin(ax) * L; z += Math.sin(az) * L * Math.cos(ax); y = Math.max(.12, y + Math.cos(ax) * Math.cos(az) * L); }
    const A = d.pos.array, P = d.P; for (let i = 0; i < P.length; i++) { const q = P[i]; let h = q[0], u = q[1], w = q[2]; const j = i * 3; if (typeof h !== 'number') { const [s, e] = h, c = cv[16], f = Math.sin(t * 6.1 + d.w + s - e * 2.4) * 1.1 * air + (air < .5 ? -1.2 : .35), ex = c[0] + s * (.24 + e * 1.35 * Math.cos(f * e)), ey = Math.max(.1, c[1] + e * 1.35 * Math.sin(f)); A[j] = ex - Math.sin(f) * s * u; A[j + 1] = ey + Math.cos(f) * u; A[j + 2] = c[2] + w + Math.sin(t * 4.3 + e * 3 + s) * .25 * e; continue; }
      const v = clamp(h / H * n, 0, n - .001), b = v | 0, f = v - b, a = cv[b], c = cv[b + 1] || a, ax2 = lerp(a[3], c[3], f), az2 = lerp(a[4], c[4], f), k = .35 + .65 * Math.max(.15, air), ww = w * k; A[j] = lerp(a[0], c[0], f) + Math.cos(ax2) * u; A[j + 1] = lerp(a[1], c[1], f) - Math.sin(ax2) * u - Math.sin(az2) * ww; A[j + 2] = lerp(a[2], c[2], f) + Math.cos(az2) * ww + (i >= d.face ? .012 : 0); }
    d.pos.needsUpdate = true; d.geo.computeVertexNormals();
  }
  const take = d => d.R.g.remove(d.o);
  function plant() { const G = g(), F = G.foot, a = F.a, x = F.x + Math.sin(a) * 2.1, z = F.z + Math.cos(a) * 2.1; if (G.R.hit(x, z, .5)) return say('No room for a salesman there', 2); if (Math.hypot(x - G.van.x, z - G.van.z) < 3.4) return say('Not on top of Beast', 2); men.push(dancer(x, z, a + Math.PI, made++)); if (men.length > 3) { const d = men.shift(); take(d); d.geo.dispose(); } Snd.whoosh(); puff(x, F.y + .4, z, 14, [1, 1, 1], 3); say(danceLine(), 4); }
  function flap(dt) { const G = g(), V = G.van; if (G.mode !== 'play') return; for (const d of men) { if (d.R !== G.R) continue; const e = Math.hypot(d.x - Eye.x, d.z - Eye.z); if (e > 170) continue; d.t += dt; d.up = damp(d.up, 1, 2.2, dt); const over = !G.onFoot && Math.hypot(V.x - d.x, V.z - d.z) < 2.7; if (over && d.flat < .3) { Snd.hit(.4, 200); say(over1(), 3); } d.flat = damp(d.flat, over ? 1 : 0, over ? 14 : 1.6, dt); if (e < 60 || (d.n = (d.n || 0) + 1) % 3 === 0) bend(d, d.t);
      for (const t of d.R.traffic) if (!d.seen.has(t) && Math.hypot(t.x - d.x, t.z - d.z) < 16) { d.seen.add(t); if (Ev.solo) continue; t.stun = Math.max(t.stun, 1.6); Ev.api.earn(15); say('Somebody slowed down to look. Mike calls that a lead.  +$15', 3.2); note(1568, .1, .12); note(2093, .18, .12, 'triangle', .09); } } }
  return {
    name: 'a pocket full of price stickers', label: () => { const c = near(); return c ? c.beast ? nb ? 'Drop the price' : 'Put a price on Beast' : 'Slap on a price' : 'Plant a tube man'; }, hint: 'Mike brought the lot with him. Price any car, or plant a tube man',
    hand() { const h = new T3.Group(), s = sticker(ST[4], .42), q = sticker(ST[4], .42); s.position.set(0, .3, .004); q.position.set(0, .3, -.004); q.rotation.y = Math.PI; s.material.side = q.material.side = T3.FrontSide; h.add(s, q, mesh(cylG(.012, .012, .34, 8, 0, .05, -.01), M('#b98a55', .8))); return h; },
    use() { if (act) return; const c = near(); act = { t: 0, c }; if (!c) plant(); },
    pose(p, dt) { const G = g(); if (act) { act.t += dt; const u = Math.sin(clamp(act.t / .5, 0, 1) * Math.PI); if (act.c) { if (act.t < .3) { const F = G.foot, a = Math.atan2(act.c.x - F.x, act.c.z - F.z); F.a += angDiff(F.a, a) * Math.min(1, dt * 12); } Gear.hold(p, -.12, .24 + u * .16, .3 + u * .24, u * .5); if (act.t > .25 && !act.done) { act.done = 1; if (!slap(act.c)) say('That one will not hold a sticker', 2); } } else { Gear.hold(p, -.25, .3 + u * .45, .25); Gear.left(p, .25, .3 + u * .45, .25); } if (act.t > .6) act = null; } else Gear.hold(p, -.24, .2 + Math.sin(G.t * 2) * .01, .3, 0, .1, .08); },
    stop() { act = null; }, flap, near, test: () => ({ men, tags })
  };
})());

// ---------- real estate: signs for anywhere, and an offer a little later ----------
Gear.add('sam', (() => {
  const { say, note, puff, ground, lines } = Gear, g = () => Ev.api.G, R1 = Math.random;
  const AD = { harmony: [['FOR LEASE', '1 FROZEN LAKE', 'OPEN FLOOR PLAN'], ['FOR LEASE', '40 ACRES OF TREES', 'NATURAL LIGHT'], ['FOR LEASE', 'CABIN', 'LAST GUEST NEVER CHECKED OUT']], canyon: [['FOR LEASE', '1 GRAND CANYON', 'SOME ASSEMBLY REQUIRED'], ['FOR LEASE', '277 MILES OF HOLE', 'HIGH CEILINGS']], yosemite: [['FOR LEASE', '1 VALLEY', 'GRANITE THROUGHOUT'], ['FOR LEASE', 'EL CAPITAN', 'CORNER UNIT']], louisville: [['FOR LEASE', 'BARREL ROOM', 'SMELLS INCREDIBLE'], ['FOR LEASE', 'PRIME SIDEWALK', 'FOOT TRAFFIC!']], tremblant: [['FOR LEASE', '1 SKI RUN', 'STEEP TERMS'], ['À LOUER', 'VERY FRENCH', 'VERY COLD']], montclair: [['FOR LEASE', 'HALF A BLOCK PARTY', 'DJ NOT INCLUDED'], ['FOR LEASE', 'DEAD END', 'QUIET, EXCEPT TODAY']], linc: [['FOR LEASE', '50 YARD LINE', 'LOUD NEIGHBORS'], ['FOR LEASE', 'END ZONE', 'RARELY USED']] }, VAN = ['FOR LEASE', '1 VAN, 4 CHAIRS', 'TOILET IN SHOWER'];
  const boss = lines(['Sam: Last tenant left in a hurry. Great light, though.', 'Sam: Location, location, and whatever this is.', 'Sam: It is not a hole. It is below-grade space.', 'Sam: Triple net. You pay for the snow.', 'Sam: Zoned for mixed use. Mixed feelings, too.', 'Sam: We can circle back on who owns it.', 'Sam: Great bones. Some of them are ours.', 'Sam: Eighty thousand square feet, if you count the sky.', 'Sam: There is an easement. And a smell.', 'Sam: Nobody has asked me for a permit yet. I walk fast.', 'Sam: The basement is as-is. Do not ask as what.', 'Sam: Free rent for six months. After that, prayer.']);
  const offer = lines([['A yoga studio wants it. They love the emptiness.', 60], ['A pickleball club wants it. The neighbors want a lawyer.', 90], ['A coffee chain will take it if they can open two more across from it.', 120], ['A startup signed for ten years. They have money for two weeks.', 45], ['The tenant asked about parking. Sam pointed at everything.', 70], ['An axe throwing bar with a liquor license made an offer. What could go wrong.', 80], ['A bear moved in. No deposit. Sam is letting it go.', 0], ['Cash buyer. No name. Paid in twenties. Sam did not ask.', 140], ['A funeral home called. They like how quiet it is.', 75]]), signs = [], tex = {}; let act = null;
  function board(t) { const k = t.join(), m = tex[k] || (tex[k] = new T3.MeshBasicMaterial({ color: '#e6e6e6', map: canvasTex(512, 384, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 512, 384); c.fillStyle = '#0e2a52'; c.fillRect(12, 12, 488, 172); const put = (s, y, z, f, col) => { c.fillStyle = col; c.font = f.replace('Z', z); const w = c.measureText(s).width; if (w > 452) c.font = f.replace('Z', z * 452 / w); c.fillText(s, 256, y); }; c.textAlign = 'center'; c.textBaseline = 'middle'; put(t[0], 100, 92, '400 Zpx "Bowlby One",Impact,sans-serif', '#fff'); put(t[1], 236, 66, '700 Zpx "Barlow Condensed",Arial,sans-serif', '#c4161c'); put(t[2], 296, 44, '700 Zpx "Barlow Condensed",Arial,sans-serif', '#1b1d22'); put('CALL SAM', 350, 42, '700 Zpx "Barlow Condensed",Arial,sans-serif', '#0e2a52'); }, { aniso: 4 }) })), o = new T3.Group(); for (const s of [1, -1]) { const f = new T3.Mesh(new T3.PlaneGeometry(1.5, 1.12), m); f.position.set(0, 1.5, .045 * s); if (s < 0) f.rotation.y = Math.PI; o.add(f); } o.add(mesh(mergeGeos([boxG(1.56, 1.18, .05, 0, 1.5, 0), boxG(.08, 2.3, .07, -.7, 1.0, 0), boxG(.08, 2.3, .07, .7, 1.0, 0)]), M('#f2f3f5', .7))); return Gear.now(o); }
  const drop = s => { s.R.g.remove(s.e.obj); const i = s.R.knock.indexOf(s.e); if (i >= 0) s.R.knock.splice(i, 1); };
  return {
    name: 'FOR LEASE signs and a hammer', label: () => act ? 'Hammering...' : 'Put up a sign', hint: 'Sam will list anything. Put up a sign and wait for the offer',
    hand() { const h = new T3.Group(); h.add(mesh(cylG(.014, .017, .36, 8, 0, .1, 0), M('#b98a55', .8)), mesh(cylG(.034, .034, .15, 12, 0, .29, 0, Math.PI / 2), M('#33363c', .4, .6))); return h; },
    use() { if (act) return; const G = g(), F = G.foot, a = F.a, x = F.x + Math.sin(a) * 1.15, z = F.z + Math.cos(a) * 1.15, v = Math.hypot(F.x - G.van.x, F.z - G.van.z) < 6.5; if (G.R.hit(x, z, .75)) return say('Sam needs a bit more square footage for the sign', 2.4); const L = AD[G.rid] || AD.harmony, n = signs.filter(s => s.R === G.R).length, t = v && !signs.some(s => s.van && s.R === G.R) ? VAN : L[n % L.length], e = G.R.prop(board(t), x, z, .75, a + Math.PI); e.obj.position.y = ground(x, z) + .75; act = { t: 0, hit: 0, e, a }; const s = { e, R: G.R, wait: 7 + R1() * 6, van: t === VAN }; signs.push(s); if (signs.length > 5) drop(signs.shift()); },
    pose(p, dt) { const F = g().foot; if (!act) return Gear.hold(p, -.22, .1 + Math.sin(p.ph * 2) * .015 * Math.min(1, F.v), .28, .25); act.t += dt; F.v = 0; F.a = act.a; p.g.rotation.y = act.a; const n = Math.floor(act.t / .45), u = act.t / .45 % 1, s = u < .6 ? smooth(0, .6, u) : 1 - ((u - .6) / .4) ** 2; Gear.hold(p, -.17, .42 + s * .34, .34 - s * .12, 1.35 - s * 1.7); Gear.left(p, .2, .34, .45); if (n > act.hit) { act.hit = n; const o = act.e.obj; if (!act.e.v) o.position.y = ground(act.e.x, act.e.z) + .75 - Math.min(3, n) * .25; Snd.hit(.45, 420); note(300 + n * 60, .06, .2, 'square'); puff(act.e.x, o.position.y + .1, act.e.z, 6, [1, 1, 1], 1.6); if (n >= 3) { act = null; say(boss(), 3.8); } } },
    offers(dt) { const G = g(); if (G.mode !== 'play') return; for (const s of signs) if (!s.done && s.R === G.R && (s.wait -= dt) < 0) { s.done = 1; if (s.e.v) { say('Somebody drove over the listing. Sam calls that a motivated seller.', 3.6); continue; } const [t, pay] = s.van ? ['Someone wants to lease Beast. Colin wants a word with Sam.', 0] : offer(); if (pay) { Ev.api.earn(pay); Snd.jingle(true); } say(t + (pay ? `  +$${pay}` : ''), 4.6); } },
    stop() { if (act && !act.e.v) act.e.obj.position.y = ground(act.e.x, act.e.z); act = null; }, test: () => ({ signs, act })
  };
})());

// ---------- the market: mostly bad news, on foot by hand and now and then by itself while driving or cooking ----------
Gear.add('colin', (() => {
  const { say, note, puff, lines } = Gear, g = () => Ev.api.G, R1 = Math.random, CO = ['Placebo Holdings', 'Mostly Harmless Labs', 'Side Effect Sciences', 'Phase Two Forever', 'Lab Mouse Capital', 'Itchy Molecule'];
  const bad = lines(['# is down 61%. The mice got BETTER. How is that bad news?!', '# missed its endpoint. Colin is about to miss his.', '# lost nine mice and a CFO. They found the mice.', '# paused its trial. Colin did not pause the yelling.', 'SELL! No, BUY! No, SELL! Colin is on the phone with himself.', '# halted. Colin not halted. Colin cannot be halted.', 'Somebody said "interest rates" and the whole sector fainted.', 'Colin: Nobody tells my wife the number. Nobody tells ME the number.', '# fell 40% because a man on TV coughed.', 'It is a long-term position. It got longer this morning.', 'Colin: The drug works great. It is the patients who quit.']);
  const good = lines(['# cured something! In mice! Colin is buying the whole van dinner.', 'GREEN! Nobody talk to Colin. Nobody move. Nobody breathe.', '# got approved! Colin is hugging a stranger. Hard.', 'Biotech is up 31%. Somewhere, a mouse did not die for nothing.']);
  const drive = lines(['Biotech just tanked 12%. Colin is driving with his eyebrows.', '# just crashed. That honking is Colin.', 'Red across the board. Colin is screaming at a windshield wiper.', 'Margin call. Colin sent it to voicemail.']);
  const co = lines(CO), fill = s => s.replace('#', () => co()); let act = null, reds = 0, px = 100, hist = Array.from({ length: 26 }, (_, i) => 100 + Math.sin(i) * 3), scr = null, wait = 150, honk = 0, race = null, ck = null;
  function draw() { const c = scr.image.getContext('2d'), up = hist[hist.length - 1] >= hist[hist.length - 2]; c.fillStyle = '#0a0d12'; c.fillRect(0, 0, 128, 240); c.fillStyle = up ? '#2fe07a' : '#ff3b3b'; c.font = '700 30px Arial'; c.fillText('BIOTECH', 6, 36, 116); const a = Math.min(...hist), b = Math.max(...hist); c.strokeStyle = c.fillStyle; c.lineWidth = 6; c.beginPath(); hist.forEach((v, i) => c.lineTo(6 + i / (hist.length - 1) * 116, 190 - (v - a) / (b - a + .1) * 120)); c.stroke(); c.font = '700 38px Arial'; c.fillText(px.toFixed(0), 6, 230); scr.needsUpdate = true; }
  function move(k) { px = Math.max(3, px * k); hist.push(px); hist.shift(); if (px < 12) px = 100; if (scr) draw(); }
  const wail = () => [660, 520, 400, 260].forEach((f, i) => note(f, .22, .14, 'sawtooth', i * .13));
  function crash() { move(.86); honk = 1.6; wail(); say(fill(drive()), 4); g().shake = Math.max(g().shake || 0, .25); Pad.buzz(.5, 300); }
  return {
    name: 'a phone full of biotech stocks', label: () => act ? act.up ? 'GREEN DAY!' : 'Freaking out' : 'Check biotech', hint: 'Colin has the market open. That is never good',
    hand() { const h = new T3.Group(); scr = canvasTex(128, 240, () => { }); draw(); h.add(mesh(boxG(.084, .165, .01, 0, .06, 0), M('#101216', .3, .5)), new T3.Mesh(new T3.PlaneGeometry(.076, .153).rotateY(Math.PI).translate(0, .06, -.0056), new T3.MeshBasicMaterial({ map: scr }))); return h; },
    use() { if (act) return say(act.up ? 'Let him have this' : 'Colin is not taking questions', 1.6); const up = reds > 5 || (reds > 1 && R1() < .24); reds = up ? 0 : reds + 1; act = { t: 0, up, T: up ? 5 : 5.2 }; say('Opening the app...', 1.2); },
    pose(p, dt) {
      const G = g(), F = G.foot, S = Math.sin; if (!act) { Gear.hold(p, -.1, .27, .27, .35, .25, 0); return; } act.t += dt; const t = act.t, y = p.J.eye[1] - p.h0;
      if (t < 1.1) { Gear.hold(p, -.04, .36, .26, .3, .1, 0); Gear.left(p, .06, .34 + S(G.t * 14) * .01, .27); if (F.v < .3) p.head.rotation.set(.25, 0, 0); return; }
      if (!act.on) { act.on = 1; move(act.up ? 1.31 : .84 - R1() * .12); if (act.up) { Snd.jingle(true); Ev.api.earn(250); say(fill(good()) + '  +$250', 4.4); for (let i = 0; i < 40; i++) FX.emit(F.x, F.y + 2, F.z, (R1() - .5) * 5, 3 + R1() * 4, (R1() - .5) * 5, .08, 0, 1.8, 1, [.3, 2, .6], 6); } else { wail(); say(fill(bad()), 4.6); } }
      if (act.up) { const u = Math.abs(S(G.t * 7)); Gear.hold(p, -.3, .8 + u * .08, .1, 0, 0, 0); Gear.left(p, .3, .8 + u * .08, .1); p.g.position.y += u * .22; if (F.v < .3) F.a += dt * 3; p.head.rotation.set(-.25, 0, 0); }
      else { const q = S(G.t * 17) * .035, u = Math.abs(S(G.t * 9)); Gear.hold(p, -.13 + q, y + .04, .05, 0, 0, .3, -1, -.35, .35); Gear.left(p, .13 + q, y + .04, .05, 1, -.35, .35); p.torso.rotation.x += .16 + S(G.t * 5) * .16; p.torso.rotation.y += S(G.t * 11) * .22; p.head.rotation.set(-.1 + S(G.t * 5) * .3, S(G.t * 13) * .35, 0); if (F.v < .3) { p.g.position.y += u * .09; F.a += S(G.t * 1.7) * dt * 4; if (u < .12) puff(F.x, F.y + .05, F.z, 1, [1, 1, 1], 1.5); } if (R1() < dt * 9) FX.emit(F.x, F.y + 1.95, F.z, (R1() - .5) * .5, .7, (R1() - .5) * .5, .1, .35, .9, .35, [.9, .92, .95]); }
      if (t > act.T) act = null;
    },
    step(dt, on) { // the market does not wait for a good moment
      const G = g(); if (honk > 0) { const was = honk; honk -= dt; if (Math.floor(was * 5) !== Math.floor(honk * 5)) Snd.horn(honk > 0 && Math.floor(honk * 5) % 2 ? 1 : 0); if (honk <= 0) Snd.horn(0); }
      const k = G.cook; if (k && k !== ck && !k.done && k.prog > .45) { ck = k; k.push = -38; k.gust = 5; const s = document.getElementById('cName'), txt = 'Biotech tanked. Colin kicked the vent open'; s.textContent = txt; wail(); move(.86); setTimeout(() => { if (G.cook === k && s.textContent === txt) s.textContent = `${k.m.name}: hold ${k.m.lo} to ${k.m.hi}°F`; }, 2600); return; }
      if (on || k || G.inside || G.jam || Ev.show || Ev.api.busy() || G.mode !== 'play' || G.onFoot || G.ride) return; const ev = Ev.on;
      if (Ev.solo) { if (Ev.net && Ev.net.room) return; if (ev && race !== ev) { race = ev; G.tank = 24 + R1() * 14; } if (G.tank > 0 && !Ev.hold && (G.tank -= dt) <= 0) crash(); return; }
      if (Math.abs(G.van.f || 0) > 9 && !(typeof Calls !== 'undefined' && (Calls.ring || Calls.job)) && (wait -= dt) < 0) { wait = 240 + R1() * 180; crash(); }
    },
    stop() { act = null; if (honk > 0) { honk = 0; Snd.horn(0); } }, crash, test: () => ({ act, reds, px, hist }), soon: s => { wait = s; }, luck: n => { reds = n; }
  };
})());

if (typeof Shawn !== 'undefined') Shawn.gear();
// things already standing in the world keep going after a switch to somebody else
{ const s = Gear.step; Gear.step = dt => { s(dt); Gear.list.mike.flap(dt); Gear.list.sam.offers(dt); }; }
Ev.api.G.gear = Gear;
