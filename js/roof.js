// Standing on top of Beast: a button next to Beast on foot, a small roof to walk on, the hard case as a bench, and climbing back down.
// Fetched on the first walk. G.roof is the state (null on the ground), G.top the few functions the game calls.
'use strict';
{
const G = Ev.api.G, F = G.foot, V = G.van, inp = G.inp, api = () => Ev.api, v3 = new T3.Vector3(), DECK = 2.87, SEAT = { x: .15, z: -.27, y: 3.2 };
const at = (x, y, z) => api().beast.body.localToWorld(v3.set(x, y, z));
const local = () => { const s = Math.sin(V.a), c = Math.cos(V.a), dx = F.x - V.x, dz = F.z - V.z; return [dx * c - dz * s, dx * s + dz * c]; };
// height of whatever is underfoot: the rack, or the case on it
const deck = (x, z) => Math.abs(x - .15) < .5 && Math.abs(z + .9) < .7 ? 3.21 : DECK;
const still = () => Math.hypot(V.vx, V.vz) < 1.5;
function up() {
  if (G.roof || !still() || G.R.def.boat && !G.onFoot) return; const [x, z] = local(), s = x < 0 ? -1 : 1, zz = clamp(z, -2.9, .7);
  G.roof = { ph: 'up', t: 0, s, from: [F.x, F.z], x: s * .5, z: zz, sit: 0 }; F.v = 0; F.sink = 0; Snd.hit(.25, 180);
}
function down() { const r = G.roof; if (!r || r.ph !== 'on') return; r.s = r.x < 0 ? -1 : 1; const s = Math.sin(V.a), c = Math.cos(V.a); if (G.R.hit(V.x + c * r.s * 1.75 + s * r.z, V.z - s * r.s * 1.75 + c * r.z, .4)) r.s *= -1; r.z = clamp(r.z, -2.9, .7); r.x0 = r.x; r.ph = 'down'; r.t = 0; r.sit = 0; }
const sit = () => { const r = G.roof; if (r && r.ph === 'on') { r.sit = r.sit ? 0 : 1; F.v = 0; } };
// puts somebody on the case, legs out along the roof. k slides from standing to seated
function seat(p, t) {
  p.pose(t, 0, 'sit'); const o = at(SEAT.x, SEAT.y - p.h0 + .1, SEAT.z); p.g.visible = true; p.g.position.copy(o); p.g.rotation.set(0, V.a, 0); p.hips.position.y = p.h0; p.torso.rotation.set(.06 + Math.sin(t * 1.5) * .012, 0, 0);
  p.lL.a.rotation.set(-1.52, 0, .09); p.lR.a.rotation.set(-1.44, 0, -.09); p.lL.c.rotation.x = .42; p.lR.c.rotation.x = .3; p.aL.a.rotation.set(-.42, 0, .1); p.aL.c.rotation.set(-.85, 0, -.35); return p;
}
function climb(p, r, dt) {
  const up = r.ph === 'up'; r.t += dt / (up ? 1.35 : 1.05); const k = up ? Math.min(1, r.t) : 1 - Math.min(1, r.t), walkT = up ? .28 : .12, gy = (x, z) => G.R.h(x, z);
  const side = at(r.s * 1.42, 0, r.z), sx = side.x, sz = side.z, g0 = gy(sx, sz); let a = V.a - r.s * Math.PI / 2;
  if (k < walkT) { const q = smooth(0, walkT, k); if (up) { F.x = lerp(r.from[0], sx, q); F.z = lerp(r.from[1], sz, q); } else { F.x = sx; F.z = sz; } F.y = gy(F.x, F.z); p.ph += dt * 9; p.pose(G.t, up ? 2.4 : 0, ''); }
  else { const q = (k - walkT) / (1 - walkT), h = smooth(0, .78, q), i = smooth(.55, 1, q), top = at(lerp(r.s * 1.42, up ? r.x : r.x0 ?? r.s * .5, i), deck(r.x, r.z), r.z); F.x = top.x; F.z = top.z; F.y = lerp(g0, top.y, h) + Math.sin(q * Math.PI) * .06; p.pose(G.t, 0, ''); const w = Math.sin(q * 15), reach = 1 - smooth(.62, 1, q);
    p.aL.a.rotation.set(-2.5 * reach - w * .4 * reach, 0, .15); p.aR.a.rotation.set(-2.5 * reach + w * .4 * reach, 0, -.15); p.aL.c.rotation.x = p.aR.c.rotation.x = -.6 * reach; p.lL.a.rotation.x = (-.75 - w * .5) * reach; p.lL.c.rotation.x = (1.1 + w * .5) * reach; p.lR.a.rotation.x = (-.75 + w * .5) * reach; p.lR.c.rotation.x = (1.1 - w * .5) * reach; p.torso.rotation.x = .16 * reach; }
  F.a += angDiff(F.a, a) * (1 - Math.exp(-12 * dt)); if (r.t >= 1) { if (up) { r.ph = 'on'; r.t = 0; Snd.step(true, 2); for (let n = 0; n < 7; n++) FX.emit(F.x, F.y + .05, F.z, (Math.random() - .5) * 1.4, .5 + Math.random() * .5, (Math.random() - .5) * 1.4, .05, .16, .5, .5, [1, 1, 1], 4); } else { G.roof = null; F.v = 0; Snd.hit(.3, 200); } }
}
// stands in for the walk on the ground while somebody is up there
function walk(dt, ks = {}) {
  const r = G.roof, p = G.crew[G.save.who]; p.g.visible = true;
  if (r.ph !== 'on') { climb(p, r, dt); p.g.position.set(F.x, F.y, F.z); p.g.rotation.set(0, F.a, 0); return; }
  const m = api().busy() ? 0 : 1, x = (inp.x + (ks.d || 0) - (ks.a || 0)) * m, y = (-inp.y + (ks.w || 0) - (ks.s || 0)) * m, k = Math.min(1, Math.hypot(x, y)); if (r.sit && k > .3) { r.sit = 0; r.x = SEAT.x; r.z = .05; }
  if (r.sit) { seat(p, G.t); F.x = p.g.position.x; F.z = p.g.position.z; F.y = p.g.position.y; F.a = V.a; F.v = 0; if ((F.br = (F.br ?? 1) - dt) < 0) { F.br = 2.9; if (!G.R.def.summer) breath(F.x + Math.sin(F.a) * .25, F.y + 1.5, F.z + Math.cos(F.a) * .25, F.a); } return; }
  F.v = damp(F.v, k > .12 ? 1.5 * k : 0, 9, dt); if (k > .12) F.a += angDiff(F.a, G.cam.a + Math.atan2(-x, y)) * (1 - Math.exp(-11 * dt)); const a = F.a - V.a, ph0 = Math.floor(p.ph / Math.PI - .12);
  r.x = clamp(r.x + Math.sin(a) * F.v * dt, -.62, .62); r.z = clamp(r.z + Math.cos(a) * F.v * dt, -3.05, 1.3); r.h = damp(r.h ?? deck(r.x, r.z), deck(r.x, r.z), 14, dt); const o = at(r.x, r.h, r.z); F.x = o.x; F.z = o.z; F.y = o.y; p.ph += F.v * dt * p.turn(F.v); if (Math.floor(p.ph / Math.PI - .12) !== ph0 && F.v > .4) Snd.step(false, F.v);
  if ((F.br = (F.br ?? 1) - dt) < 0) { F.br = 2.7; if (!G.R.def.summer) breath(F.x + Math.sin(F.a) * .22, F.y + 1.62, F.z + Math.cos(F.a) * .22, F.a); }
  p.g.position.set(F.x, F.y, F.z); p.g.rotation.set(0, F.a, 0); p.pose(G.t, F.v, '');
}
// the button: climb up when close, sit down or stand up once there
function act() { const r = G.roof; if (r) return r.ph === 'on' ? [r.sit ? 'Stand up' : 'Sit down', sit] : null; if (G.ride || !still()) return null; const [x, z] = local(); return Math.abs(x) < 3.6 && Math.abs(z) < 6 ? ['Climb on Beast', up] : null; }
G.top = { up, down, sit, seat, act, walk, at, SEAT };
}
