// Taking other people's cars: walk up to one, take it, drive it. Beast waits where it was left.
// Fetched the first time somebody on foot comes near a car (see game.js), so it costs nothing at the start.
'use strict';
window.G.steal = (() => {
  const G = window.G, V = G.van, F = G.foot, a = Ev.api, $ = id => document.getElementById(id), hud = $('hud'), R0 = Math.random;
  // top speed on the road and in snow (m/s), pull, and what it is called on the button
  const KIND = { sedan: { name: 'sedan', road: 40, snow: 19, acc: 10 }, wagon: { name: 'wagon', road: 37, snow: 24, acc: 9 }, suv: { name: 'SUV', road: 35, snow: 28, acc: 9 }, truck: { name: 'pickup', road: 34, snow: 31, acc: 9.5 } };
  const specs = {}, spec = kind => specs[kind] || (specs[kind] = (() => { const c = CARS.build(kind).c, e = c.len - c.w; return { ...KIND[kind], len: c.len, w: c.w, r: c.w + .04, base: c.ax[1] - c.ax[0], ax: c.ax, rear: -c.ax[0], tw: c.w - .12, at: [e, 0, -e] }; })());
  const SHOUT = ['Hey! That is a rental!', 'My groceries are in there!', 'I just put snow tires on that!', 'There is a casserole on the back seat!', 'I only stopped to be polite!', 'Fine. It needed an oil change anyway.', 'Joke is on you, the radio only gets one station!', 'At least leave me the ice scraper!'];
  const REPO = ['I am only two payments behind!', 'Tell them the check is in the mail!', 'This is about the extended warranty, is it not?', 'I bought that from you!'];
  let ride = null, beast = null, box = null, said = R0() * SHOUT.length | 0, tidyT = 0;
  const dealer = () => G.save.who === 'mike', verb = () => dealer() ? 'Repo' : 'Steal';
  const left = R => R.left || (R.left = []), parked = R => R.parked || (R.parked = R.g.children.filter(o => o.userData.car).map(o => ({ car: o.userData.car, x: o.position.x, z: o.position.z, a: o.rotation.y, y: o.position.y, home: 1 })));
  const me = () => G.onFoot ? F : V, far = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  // how far a point is from the side of a car, and the same point in the car's own directions
  const gap = (p, n) => { const k = spec(n.car.kind), s = Math.sin(n.a), c = Math.cos(n.a), dx = p.x - n.x, dz = p.z - n.z, lf = dx * s + dz * c, ll = dx * c - dz * s; return Math.hypot(Math.max(0, Math.abs(lf) - k.len), Math.max(0, Math.abs(ll) - k.w)); };
  const push = (p, n, m) => { const k = spec(n.car.kind), s = Math.sin(n.a), c = Math.cos(n.a), dx = p.x - n.x, dz = p.z - n.z, lf = dx * s + dz * c, ll = dx * c - dz * s, ex = k.len + m - Math.abs(lf), ey = k.w + m - Math.abs(ll); if (ex <= 0 || ey <= 0) return; if (ex < ey) { const q = (Math.sign(lf) || 1) * ex; p.x += s * q; p.z += c * q; } else { const q = (Math.sign(ll) || 1) * ey; p.x += c * q; p.z -= s * q; } };
  const uncollide = (R, o) => { if (o) for (const l of R.hash.values()) { const i = l.indexOf(o); if (i >= 0) l.splice(i, 1); } };
  const lights = (car, on) => { car.g.children[4].visible = on; };

  // ---------- which car is in reach ----------
  function near() {
    if (!G.onFoot || G.ride || Ev.solo) return null; const R = G.R; let b = null, m = 1.7; const see = (n, label) => { if (far(F, n) > 7) return; const d = gap(F, n); if (d < m) { m = d; b = { ...n, from: n, label }; } };
    for (const n of left(R)) see(n, 'Get back in'); for (const n of parked(R)) if (!n.out) see(n, `${verb()} this ${KIND[n.car.kind].name}`);
    for (const t of R.traffic) if (t.v < 4.5) see({ car: t.c, x: t.x, z: t.z, a: t.a, t }, `${verb()} this ${KIND[t.c.kind].name}`); return b;
  }
  function take(n) {
    if (!n || a.busy() || G.cook || G.jam || G.ride || Ev.solo || !G.onFoot) return; const R = G.R, q = n.from, k = spec(n.car.kind);
    beast = { ...V, vx: 0, vz: 0, vy: 0, yaw: 0, f: 0, slip: 0, steer: 0, boosting: false }; box = R.add({ x: V.x, z: V.z, a: V.a, hx: 1.1, hz: 3.65 });
    const L = left(R), i = L.indexOf(q); if (i >= 0) { L.splice(i, 1); uncollide(R, q.box); } else if (q.t) R.traffic.splice(R.traffic.indexOf(q.t), 1); else { q.out = 1; q.wall = (R.near(q.x, q.z) || []).find(o => Math.hypot(o.x - q.x, o.z - q.z) < .1); uncollide(R, q.wall); }
    const v = q.t && i < 0 ? q.t.v : 0; Object.assign(V, { x: n.x, z: n.z, a: n.a, y: R.h(n.x, n.z), gy: undefined, pvy: undefined, vx: Math.sin(n.a) * v, vz: Math.cos(n.a) * v, vy: 0, yaw: 0, steer: 0, air: 0, f: v, slip: 0, lean: 0, dive: 0, heave: 0, hv: 0, pitch: 0, roll: 0 });
    ride = G.ride = { car: n.car, t: q.t, spot: q.home ? q : q.spot, k, R }; n.car.g.visible = true; lights(n.car, true); const sp = a.beast.spot; sp.position.set(0, 1.1, k.len + .1); n.car.g.add(sp, sp.target);
    a.beast.body.rotation.set(0, 0, 0); G.onFoot = false; G.crew[G.save.who].g.visible = false; const c = G.cam; c.yaw = clamp(angDiff(n.a, c.a || n.a), -2.4, 2.4); c.va = n.a; c.hold = 0; G.cine = null; if (G.view === 2) G.view = 0;
    hud.classList.add('ride'); Snd.hit(.3, 200); a.goal(); if (i >= 0) return; if (q.t) eject(n, k); else a.toast(dealer() ? 'Two payments behind. It is just business.' : 'The keys were in it. Nobody saw a thing.', 3);
  }
  // hand Beast back its place in the world
  function back() { uncollide(ride.R, box); box = null; const sp = a.beast.spot; sp.position.set(0, 2.4, 3.6); a.beast.body.add(sp, sp.target); ride = G.ride = null; hud.classList.remove('ride'); }
  function out() {
    if (!ride || a.busy()) return; if (Math.hypot(V.vx, V.vz) > 1.5 || V.air > .1) return a.toast('Stop the car first', 2); const R = G.R, k = ride.k, s = Math.sin(V.a), c = Math.cos(V.a), n = { car: ride.car, t: ride.t, spot: ride.spot, x: V.x, z: V.z, a: V.a };
    let to = null; for (const [l, f] of [[k.w + .75, .3], [-k.w - .75, .3], [0, -k.len - .8], [0, k.len + .8]]) { const x = V.x + c * l + s * f, z = V.z - s * l + c * f, clear = !R.hit(x, z, .36); if (!to || clear) { to = [x, z]; if (clear) break; } }
    n.car.brake(0); n.box = R.add({ x: n.x, z: n.z, a: n.a, hx: k.w + .04, hz: k.len }); left(R).push(n); back(); Object.assign(V, beast);
    Object.assign(F, { x: to[0], z: to[1], a: n.a, y: R.h(to[0], to[1]), v: 0 }); G.onFoot = true; const cm = G.cam; cm.wa = n.a; cm.d = undefined; Snd.hit(.3, 200); a.goal();
  }

  // ---------- cars nobody wants any more go back to their own business ----------
  function home(n, R) {
    if (n.spot) { const p = n.spot, g = n.car.g; p.out = 0; g.position.set(p.x, p.y, p.z); g.rotation.set(0, p.a, 0); n.car.drive(0, 0); lights(n.car, false); if (p.wall) R.add(p.wall); return; }
    const t = n.t, m = t.S.length - 1, p = me(); let u = 1, d = -1; for (let i = 0; i < 24; i++) { const q = R0() * (m - 1) + .5, s = t.S[q | 0]; let e = far(s, p); for (const o of R.traffic) e = Math.min(e, far(s, o) * 4); if (e > d) { d = e; u = q; } if (d > 160) break; }
    Object.assign(t, { u, v: 0, px: 0, pz: 0, sp: 0, stun: 0, kv: null, a0: undefined, v0: undefined, lean: 0 }); const s = t.S[u | 0], e = t.S[(u | 0) + 1]; t.x = s.x; t.z = s.z; t.a = Math.atan2(e.x - s.x, e.z - s.z) + (t.d < 0 ? Math.PI : 0); n.car.g.rotation.set(0, t.a, 0); n.car.g.position.set(t.x, R.gh(t.x, t.z) + .12, t.z); n.car.g.visible = !Ev.solo; R.traffic.push(t);
  }
  function clear(R, f) { const L = left(R); for (let i = L.length - 1; i >= 0; i--) if (f(L[i])) { const n = L[i]; L.splice(i, 1); uncollide(R, n.box); home(n, R); } }
  // any teleport, race or rescue puts everybody back in Beast; the caller places it
  function drop() { bye(); if (ride) { const r = ride; back(); home(r, r.R); a.goal(); } clear(G.R, () => Ev.solo); }
  function fetch(to, x, z, h) { if (a.busy()) return; a.setBusy(true); a.fade(() => { clear(G.R, n => Math.hypot(n.x - x, n.z - z) < 9); a.placeVan(x, z, h); a.setBusy(false); a.goal(); a.toast(to, 3.5); }); }
  function summon() { const p = G.R.nearRoad(me().x, me().z); fetch('The guys brought Beast over', p.x, p.z, p.a); }
  // into the river or over the rim: the car is gone, Beast is not
  function lost(air) { if (a.busy()) return; const pay = air > .35 ? Math.round(air * 60) : 0; if (pay) a.earn(pay); G.airMax = 0; setTimeout(() => fetch(pay ? `${air.toFixed(1)}s of air  +$${pay}. The car did not make it. Back to Beast.` : 'That car is a submarine now. Back to Beast.', beast.x, beast.z, beast.a), pay ? 700 : 0); }

  // ---------- the driver, out in the snow ----------
  const cast = {}; let who = null;
  function eject(n, k) {
    bye(); const id = ['m1', 'w2', 'm3', 'w1', 'm2', 'w3', 'm4', 'w4'][R0() * 8 | 0], p = cast[id] || (cast[id] = makePerson(id)), s = Math.sin(n.a), c = Math.cos(n.a), l = k.w + 1.15; a.scene.add(p.g); p.g.visible = true; who = { p, x: n.x + c * l, z: n.z - s * l, a: n.a - Math.PI / 2, v: 0, t: 0, R: G.R }; act(0);
    const L = dealer() ? REPO : SHOUT; a.toast(L[said++ % L.length], 3.2); Snd.horn(0);
  }
  function bye() { if (who) { a.scene.remove(who.p.g); who = null; } }
  function act(dt) {
    const w = who, p = w.p, R = w.R, q = me(), dx = q.x - w.x, dz = q.z - w.z, d = Math.hypot(dx, dz); w.t += dt; if (R !== G.R || d > 130 || w.t > 60) return bye();
    const chase = w.t > 1.5 && w.t < 8 && d > 5 && G.ride && !w.done; if (w.t > 8 || (w.t > 3 && !G.ride)) w.done = 1; w.v = damp(w.v, chase ? 4.7 : 0, 4, dt); w.a += angDiff(w.a, Math.atan2(dx, dz)) * (1 - Math.exp(-7 * dt)); w.x += Math.sin(w.a) * w.v * dt; w.z += Math.cos(w.a) * w.v * dt;
    if (G.ride) push(w, { car: ride.car, x: V.x, z: V.z, a: V.a }, .5); const h = R.hit(w.x, w.z, .34); if (h) { w.x += h[0] * h[2]; w.z += h[1] * h[2]; }
    p.ph += w.v * dt * lerp(3.84, 1.87, smooth(1.8, 5, w.v)); p.g.position.set(w.x, R.h(w.x, w.z) + (R.onRoad(w.x, w.z) < .3 ? .12 : 0), w.z); p.g.rotation.set(0, w.a, 0); p.pose(G.t, w.v, w.v < .3 && w.done ? 'hip' : '');
    if (w.v < 1 && !w.done) { const f = Math.sin(w.t * 13); p.aR.a.rotation.set(-2.15 + f * .22, 0, -.15); p.aR.c.rotation.set(-1.15 + f * .25, 0, 0); p.aL.a.rotation.set(-.5, 0, .5); p.aL.c.rotation.set(-.7, 0, 0); p.torso.rotation.x = .1; }
  }

  // ---------- every frame ----------
  function step(dt) {
    if (!dt) return; if (who) act(dt); const R = G.R; if (G.onFoot && !Ev.solo) for (const t of R.traffic) if (Math.abs(t.x - F.x) < 5 && Math.abs(t.z - F.z) < 5) push(F, { car: t.c, x: t.x, z: t.z, a: t.a }, .3);
    if ((tidyT -= dt) < 0) { tidyT = 1; const p = me(); clear(R, n => far(n, p) > 170); }
  }
  function draw(dt) {
    const R = G.R, { car, k } = ride, s = Math.sin(V.a), c = Math.cos(V.a), H = (f, l) => R.h(V.x + s * f + c * l, V.z + c * f - s * l), gp = Math.atan2(H(k.ax[0], 0) - H(k.ax[1], 0), k.base), gr = Math.atan2(H(0, k.tw) - H(0, -k.tw), k.tw * 2);
    if (V.air < .08) { V.pitch = damp(V.pitch, gp, 14, dt); V.roll = damp(V.roll, gr, 14, dt); } else V.pitch = damp(V.pitch, .06, .7, dt); const g = car.g; g.rotation.order = 'YXZ'; g.position.set(V.x, V.y + (V.road ? .11 : .02) + (V.heave || 0) * .5, V.z); g.rotation.set(V.pitch + V.dive * .8, V.a, V.roll + V.lean * .6); car.drive((V.f || 0) * dt, V.steer * 1.1); car.brake((G.inp.brake || G.keys.s) && V.f > .5);
  }
  // one of the guys keeps Beast warm
  function seats(sitIn, m) { for (const id in G.crew) G.crew[id].g.visible = false; if (m && Math.hypot(beast.x - V.x, beast.z - V.z) < 90) sitIn(m, 1, 'sit'); }
  // traffic waits behind anything parked in its lane, and stops for somebody walking up to it
  function ahead(f) { for (const n of left(G.R)) f(n.x, n.z, 16); if (ride) f(beast.x, beast.z, 18); }
  function slow(t) { const dx = F.x - t.x, dz = F.z - t.z, lf = dx * Math.sin(t.a) + dz * Math.cos(t.a), ll = dx * Math.cos(t.a) - dz * Math.sin(t.a); return lf > -3.2 && lf < 15 && Math.abs(ll) < 4.6 ? Math.max(0, (lf - 5) * .7) : 99; }
  const st = document.createElement('style'); st.textContent = '#hud.ride #pBoost{visibility:hidden}'; document.head.append(st);
  return { near, take, out, drop, summon, lost, step, draw, seats, ahead, slow, get beast() { return beast; }, goal: () => [`${dealer() ? 'Repo job:' : 'Stolen'} ${ride.k.name}`, 'Beast is parked where you left it. The purple line leads back'], away: () => !!ride || (G.onFoot && far(F, V) > 30) };
})();
