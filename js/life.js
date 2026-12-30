// Small signs of life: people walking the pavements, footprints, frosty breath, and the route line on the little map.
'use strict';
// Walkers live on the pavements near the player. Anyone left far behind is moved to a pavement further on, out of sight.
class Walkers {
  constructor(R, walks, n = 26) {
    this.R = R; this.paths = walks.map(([i, off, a = 0, b = 1]) => { const S = R.roads[i].S, P = []; P.off = off; for (let k = Math.floor(a * (S.length - 1)); k <= Math.floor(b * (S.length - 1)); k++) { const p = S[Math.max(0, k - 1)], q = S[Math.min(S.length - 1, k + 1)], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; P.push([S[k].x + (q.z - p.z) / l * off, S[k].z - (q.x - p.x) / l * off]); } return P; }).filter(p => p.length > 2);
    const r = rng(R.def.seed + 5), mk = k => Array.from({ length: n >> 1 }, () => ({ ...guest(r, { mode: 'walk' }), x: 0, y: 0, z: 0, v: 1.05 + r() * .45, off: (r() - .5) * 1.1, cold: 1 })); this.sets = [new Folk('man', mk()), new Folk('woman', mk())]; this.all = this.sets.flatMap(f => { R.g.add(f.m); f.list.forEach((p, i) => { p.f = f; p.i = i; }); return f.list; });
    this.shade = feetShade(this.all); R.g.add(this.shade); R.tick.push(dt => this.step(dt));
  }
  put(p, e, first) { for (let t = 0; t < 14; t++) { const P = this.paths[Math.random() * this.paths.length | 0], u = Math.random() * (P.length - 1.01), a = P[Math.floor(u)], d = Math.hypot(a[0] - e.x, a[1] - e.z); if (d > 105 || d < (first ? 8 : 62)) continue; p.P = P; p.u = u; p.d = Math.random() < .5 ? 1 : -1; p.cold = 0; p.side = p.base = 0; p.cross = null; p.flee = 0; p.a = undefined; return; } p.cold = 1; p.y = -99; p.x = p.z = 9e3; }
  step(dt) {
    const p0 = G.onFoot ? G.foot : G.van, v = G.van, sp = Math.hypot(v.vx, v.vz), fx = Math.sin(v.a), fz = Math.cos(v.a), jump = !this.at || Math.hypot(this.at.x - p0.x, this.at.z - p0.z) > 60; this.at = { x: p0.x, z: p0.z }; const horn = G.horn;
    for (const p of this.all) {
      if (jump || (p.cold && Math.random() < dt * 2) || (!p.cold && Math.hypot(p.x - p0.x, p.z - p0.z) > 125)) this.put(p, p0, jump); if (p.cold) { p.f.put(p.i); continue; }
      const P = p.P, i = Math.min(P.length - 2, Math.floor(p.u)), a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = p.u - i, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
      const near = Math.hypot(p.x - v.x, p.z - v.z), dx = p.x - v.x, dz = p.z - v.z, lf = dx * fx + dz * fz, ll = dx * fz - dz * fx; if (sp > 3 && lf > -3 && lf < 5 + sp * .8 && Math.abs(ll) < 2.6) { p.flee = 1.5; p.fs = Math.sign(ll * (tz * fz + tx * fx) || 1) * Math.sign(tx * fx + tz * fz || 1); } p.flee = Math.max(0, p.flee - dt);
      if (G.cook && near < 26 && near > 6 && Math.random() < dt * .4) p.stop = 5; if (!p.cross && !p.flee && !(p.stop > 0) && Math.random() < dt * .02 && Streets.clear(this.R, p.x, p.z)) p.cross = { to: p.base ? 0 : -2 * P.off };
      const stand = p.stop > 0 && !p.cross; if (stand) p.stop -= dt; else if (horn && near < 16 || Math.random() < dt * .012) p.stop = 1.5 + Math.random() * 4; const go = p.flee > 0 ? 3.6 : stand ? 0 : p.v, cr = p.cross ? Math.sign(p.cross.to - p.base) : 0; if (cr) { if (!(p.hold = Streets.wall(p, tz * cr, -tx * cr))) p.base += cr * (p.flee > 0 || horn && near < 20 ? 4.4 : 1.55) * dt; if ((p.cross.to - p.base) * cr <= 0) { p.base = p.cross.to; p.cross = null; } } else p.u += p.d * go * dt / L; if (p.u <= 0 || p.u >= P.length - 1) { p.u = clamp(p.u, .001, P.length - 1.001); p.d *= -1; }
      let hit = 0; if (G.onFoot) { const q = Math.hypot(p.x - G.foot.x, p.z - G.foot.z); if (q < 1.1) hit = Math.sign((p.x - G.foot.x) * tz - (p.z - G.foot.z) * tx || 1); } p.side = damp(p.side, p.flee > 0 && !cr ? clamp((ll > 0 ? 1 : -1) * (tz * fz + tx * fx >= 0 ? 1 : -1) * 3, -3, 3) : hit * .9, p.flee > 0 ? 5 : 3, dt);
      const o = p.off + p.side + (p.base || 0), x = lerp(a[0], b[0], f) + tz * o, z = lerp(a[1], b[1], f) - tx * o, h = this.R.hit(x, z, .3), nx = x + (h ? h[0] * h[2] : 0), nz = z + (h ? h[1] * h[2] : 0), mx = nx - p.x, mz = nz - p.z; const aim = cr ? Math.atan2(tz * cr, -tx * cr) : stand && near < 16 ? Math.atan2(-dx, -dz) : go < .1 ? p.a : Math.atan2(tx * p.d, tz * p.d) + (p.flee > 0 ? .5 * Math.sign(p.side) * -p.d : 0); p.a = p.a === undefined ? aim : p.a + angDiff(p.a, aim) * (1 - Math.exp(-7 * dt)); p.x = nx; p.z = nz; p.y = this.R.h(nx, nz) + (this.R.onRoad(nx, nz) < 0 ? .1 : 0);
      const mode = go < .1 ? 'idle' : go > 2 ? 'run' : 'walk', rate = mode === 'walk' ? go * 4.3 : mode === 'run' ? 11 : 1; if (mode !== p.mode || rate !== p.rate) { p.ph = ((p.ph + FOLK_T.value * (p.rate - rate)) % (TAU * 8) + TAU * 8) % (TAU * 8); p.mode = mode; p.rate = rate; } p.f.put(p.i);
      if (near < 14 + 20 * (G.onFoot ? 1 : 0) && Math.random() < dt * .35) breath(p.x + Math.sin(p.a) * .2, p.y + 1.6 * (p.s || 1), p.z + Math.cos(p.a) * .2, p.a);
    }
    for (const f of this.sets) f.done(); this.shade.set();
  }
}
// drivers who swerve, wait, signal and go around; and cars far behind turning up again further on
const Streets = {
  t: 0, beep: 0, xs: [],
  init(scene) { this.m = new T3.InstancedMesh(new T3.BoxGeometry(.2, .13, .12), new T3.MeshBasicMaterial({ color: new T3.Color(2.6, 1.1, .12) }), 24); this.m.geometry.boundingSphere = new T3.Sphere(new T3.Vector3(), 1e5); this.m.frustumCulled = false; this.o = new T3.Object3D(); this.hide(0); scene.add(this.m); },
  hide(from) { this.o.position.set(0, -500, 0); this.o.scale.setScalar(.001); this.o.updateMatrix(); for (let i = from; i < 24; i++) this.m.setMatrixAt(i, this.o.matrix); this.m.instanceMatrix.needsUpdate = true; this.used = from; },
  toot(t, d, n) { if ((t.tq || 0) > G.t || this.beep > G.t || d > 55) return; t.tq = G.t + 4 + Math.random() * 3; this.beep = G.t + .5; Snd.toot(d, t.hk ?? (t.hk = Math.random() * 2 - 1), n); },
  scare(x, z) { for (const p of G.R.walkers?.all || []) { if (p.cold) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < 17) { p.flee = 1.4 + Math.random(); const P = p.P, i = Math.min(P.length - 2, Math.floor(p.u)); p.d = Math.sign((P[i + 1][0] - P[i][0]) * (p.x - x) + (P[i + 1][1] - P[i][1]) * (p.z - z)) || 1; } else if (d < 40) p.stop = 2 + Math.random() * 3; } },
  // room to step off the pavement: nothing rolling up close by
  clear(R, x, z) { const v = G.van; if (!R.traffic.length || Math.hypot(v.x - x, v.z - z) < 12 + Math.hypot(v.vx, v.vz) * 3) return false; for (const t of R.traffic) { const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz); if (d < 11 || d < 34 && t.v > 2 && dx * Math.sin(t.a) + dz * Math.cos(t.a) > 0) return false; } return true; },
  // a car right in front of somebody crossing
  wall(p, x, z) { const T = G.R.traffic; for (let i = -1; i < T.length; i++) { const t = i < 0 ? G.van : T[i], dx = p.x + x * 1.1 - t.x, dz = p.z + z * 1.1 - t.z; if (dx * dx + dz * dz > 400) continue; const a = t.a, f = dx * Math.sin(a) + dz * Math.cos(a), l = dx * Math.cos(a) - dz * Math.sin(a), v = t === G.van ? Math.hypot(t.vx, t.vz) : t.v; if (Math.abs(l) < 1.35 && f > -2.9 && f < 3 + v * .8) return true; } return false; },
  // each driver looks around every fourth frame and steers on every one
  think(t, top, dir, dt) {
    t.td = (t.td || 0) + dt; if ((t.tk = (t.tk ?? (this.n = (this.n || 0) + 1)) + 1) % 4 === 0) { t.mul = 1; t.cap = 99; t.want = 0; t.go = null; this.look(t, dir, t.td); t.td = 0; }
    if (t.stun > 0) return top; const want = t.want || 0; if (t.go != null) top = t.go; else top = Math.min(top > 5 ? top * (t.mul || 1) : top, t.cap ?? 99); if (!want && Math.abs(t.sw || 0) < .004) { t.sw = 0; t.tw = Math.abs(t.tw || 0) < .002 ? 0 : t.tw * Math.exp(-7 * dt); return top; }
    const rate = t.dodge > 0 ? Math.min(5.5, 1 + t.v * .7) : Math.min(3.4, .15 + t.v * .8), was = t.sw = t.sw || 0; t.sw += clamp((want - t.sw) * (t.dodge > 0 ? 6 : 3), -rate, rate) * dt; t.tw = damp(t.tw || 0, clamp(Math.atan2((t.sw - was) / Math.max(dt, .001), Math.max(t.v, 1.6)), -.6, .6), 7, dt); return top;
  },
  look(t, dir, dt) {
    const v = G.van, sa = Math.sin(dir), ca = Math.cos(dir), rel = o => { const dx = o.x - t.x, dz = o.z - t.z; return [dx * sa + dz * ca, dz * sa - dx * ca]; }, [lf, rt] = rel(v), d = Math.hypot(lf, rt); t.sw = t.sw || 0; t.sig = 0; if (d > 145) { t.wait = 0; t.pass = null; return; }
    if (t.stun > 0) { t.sig = 3; t.rat = 7; t.tw = 0; return; } if (t.rat > 0) { t.rat -= dt; t.mul = 1.3; }
    const vs = v.vx * sa + v.vz * ca, side = G.ride ? 1.9 : 2.2; let want = 0, stuck = null;
    if (vs < -4 && lf > 1 && lf < 12 + (t.v - vs) * 1.5 && Math.abs(rt) < side) { t.dodge = 1.1; t.dd = rt > .9 ? 1 : -1; this.toot(t, d, 1); }
    if (t.dodge > 0) { t.dodge -= dt; want = t.dd * 2.5; t.cap = t.v * .55; }
    else if (lf < -3 && lf > -26 && Math.abs(rt) < 3 && vs > t.v - 2 && vs > 3 && (G.horn || vs > t.v + 8)) t.aside = 2.4;
    if (t.aside > 0) { t.aside -= dt; want = -1.5; t.mul *= .6; t.sig = 1; }
    for (const p of this.xs) { const q = rel(p); if (q[0] > 2.4 && q[0] < 22 && Math.abs(q[1]) < (p.hold ? 1.25 : 4.6)) t.cap = Math.min(t.cap, Math.max(0, (q[0] - 5.4) * .6)); }
    // something is parked in the lane: wait, complain, then signal and go around if nobody is coming
    const see = (o, sp) => { const q = o === v ? [lf, rt] : rel(o); if (sp < 1.6 && q[0] > -7 && q[0] < 17 && Math.abs(q[1] - t.sw) < 2.6 && (!stuck || q[0] < stuck[0])) stuck = [q[0], q[1], o]; }; see(v, Math.abs(vs)); for (const o of G.R.traffic) if (o !== t && (o.stun > 0 || o.v < .3 && o.wait > 3)) see(o, o.v);
    if (stuck && stuck[0] > 0 && t.v < 2 && !t.pass) { t.wait = (t.wait || 0) + dt; if (t.wait > 1.6) this.toot(t, d, t.wait > 6 ? 2 : 1); if (t.wait > 2.8) { const lane = t.lane, left = t.sw - stuck[1] + 2.75, right = t.sw - stuck[1] - 2.75, w = left < lane + t.hw - 1 ? left : right > lane - t.hw - .5 ? right : null; t.sig = w === null ? 0 : w > t.sw ? 2 : 1; if (w !== null) { const at = lane - w; let ok = true; for (const o of G.R.traffic.concat(v)) { if (o === t || o === stuck[2]) continue; const q = rel(o); if (q[0] > 3 && q[0] < 44 && Math.abs(lane - t.sw + q[1] - at) < 2.3) { ok = false; break; } } if (ok) t.pass = { o: stuck[2], w, k: 14 }; } } }
    else if (!t.pass && t.v > 3) t.wait = 0;
    if (t.pass) { const q = rel(t.pass.o); t.pass.k -= dt; want = t.pass.w; t.sig = want > t.sw + .2 ? 2 : q[0] < 0 ? 1 : 0; const gap = Math.abs(q[1]), free = q[0] < 0 || gap > 2.1; t.go = free ? 6 : q[0] > 6.2 ? 2.6 : gap > 1.2 ? 1.3 : .8; if (q[0] < -6.5 || q[0] > 24 || t.pass.k < 0) { t.pass = null; t.wait = 0; } }
    t.want = want;
  },
  step(dt) {
    const R = G.R, e = G.onFoot ? G.foot : G.van; let k = 0; this.xs.length = 0; for (const p of R.walkers?.all || []) if (p.cross) this.xs.push(p); if (G.t % .8 < .45) for (const t of R.traffic) { if (!t.sig || k > 20 || Math.hypot(t.x - e.x, t.z - e.z) > 90) continue; const s = Math.sin(t.a), c = Math.cos(t.a), y = t.c.g.position.y + .72; for (const f of [2.12, -2.14]) for (const w of [-1, 1]) { if (!(t.sig === 3 || (t.sig === 2) === (w > 0))) continue; this.o.position.set(t.x + s * f + c * .74 * w, y, t.z + c * f - s * .74 * w); this.o.rotation.set(0, t.a, 0); this.o.scale.setScalar(1); this.o.updateMatrix(); this.m.setMatrixAt(k++, this.o.matrix); } }
    if (this.used > k) this.hide(k); else if (k) { this.m.instanceMatrix.needsUpdate = true; this.used = k; }
    if ((this.t -= dt) > 0 || !R.traffic.length) return; this.t = .5; const t = R.traffic[Math.random() * R.traffic.length | 0]; if (Math.hypot(t.x - e.x, t.z - e.z) < 215) return; const n = t.S.length - 1, fx = Math.sin(e.a), fz = Math.cos(e.a);
    for (let i = 0; i < 12; i++) { const u = .5 + Math.random() * (n - 1.5), p = t.S[u | 0], q = t.S[(u | 0) + 1], dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz); if (d > 205 || d < (dx * fx + dz * fz > -10 ? 165 : 95) || R.traffic.some(o => o !== t && Math.hypot(o.x - p.x, o.z - p.z) < 26)) continue; const to = -(dx * (q.x - p.x) + dz * (q.z - p.z)); Object.assign(t, { u, d: t.oneway ? t.d : to > 0 ? 1 : -1, v: t.top, px: 0, pz: 0, sp: 0, stun: 0, kv: null, a0: undefined, v0: undefined, sw: 0, tw: 0, wait: 0, pass: null, dodge: 0, aside: 0, rat: 0 }); t.a = Math.atan2(q.x - p.x, q.z - p.z) + (t.d < 0 ? Math.PI : 0); t.x = p.x; t.z = p.z; return; }
  }
};
const breath = (x, y, z, a) => { for (let i = 0; i < 3; i++) FX.emit(x, y, z, Math.sin(a) * (.35 + i * .12) + .1, .12, Math.cos(a) * (.35 + i * .12), .07, .3, 1.1 + i * .2, .13, [.95, .97, 1], -.05); };
// prints pressed into the snow, one per step
const Prints = {
  N: 180, i: 0,
  init(scene) { const t = canvasTex(64, 128, (g, w, h) => { const b = g.createRadialGradient(32, 64, 8, 32, 64, 60); g.filter = 'blur(2px)'; g.fillStyle = 'rgba(250,252,255,.5)'; g.beginPath(); g.ellipse(32, 42, 21, 34, 0, 0, TAU); g.ellipse(32, 98, 17, 22, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(74,92,126,.85)'; g.beginPath(); g.ellipse(32, 42, 16, 29, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(32, 98, 13, 17, 0, 0, TAU); g.fill(); g.filter = 'none'; g.fillStyle = 'rgba(48,62,92,.55)'; for (let y = 18; y < 112; y += 9) if (y < 68 || y > 84) g.fillRect(21, y, 22, 3); });
    this.m = new T3.InstancedMesh(new T3.PlaneGeometry(.15, .34).rotateX(-Math.PI / 2).rotateY(Math.PI), new T3.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), this.N); this.m.frustumCulled = false; this.m.receiveShadow = true; this.o = new T3.Object3D(); this.clear(); scene.add(this.m); },
  clear() { this.o.scale.setScalar(0); this.o.updateMatrix(); for (let i = 0; i < this.N; i++) this.m.setMatrixAt(i, this.o.matrix); this.m.instanceMatrix.needsUpdate = true; },
  add(R, x, z, a, s) { const o = this.o, e = .3, fx = Math.sin(a), fz = Math.cos(a); x += fz * .085 * s; z -= fx * .085 * s; o.position.set(x, R.h(x, z) + .025, z); o.rotation.order = 'YXZ'; o.rotation.set(Math.atan2(R.h(x - fx * e, z - fz * e) - R.h(x + fx * e, z + fz * e), 2 * e), a + s * .09, 0); o.scale.setScalar(1); o.updateMatrix(); this.m.setMatrixAt(this.i, o.matrix); this.i = (this.i + 1) % this.N; this.m.instanceMatrix.needsUpdate = true; }
};
// shortest way along the roads, for the line on the map
const Route = {
  t: 0, line: null,
  graph(R) { const N = [], E = [], cell = new Map(), key = (x, z) => Math.floor(x / 14) + ',' + Math.floor(z / 14), link = (a, b) => { const d = Math.hypot(N[a].x - N[b].x, N[a].z - N[b].z); E[a].push([b, d]); E[b].push([a, d]); }; R.roads.forEach((r, ri) => { const first = N.length; r.S.forEach((p, i) => { const k = N.length; N.push({ x: p.x, z: p.z, r: ri, hw: r.hw }); E.push([]); if (i) link(k - 1, k); const c = key(p.x, p.z); (cell.get(c) || cell.set(c, []).get(c)).push(k); }); if (r.closed) link(N.length - 1, first); });
    N.forEach((n, i) => { const best = {}; const cx = Math.floor(n.x / 14), cz = Math.floor(n.z / 14); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cell.get((cx + a) + ',' + (cz + b)) || []) { const m = N[j]; if (m.r === n.r || j < i) continue; const d = Math.hypot(m.x - n.x, m.z - n.z); if (d < n.hw + m.hw + 2 && (!best[m.r] || d < best[m.r][1])) best[m.r] = [j, d]; } for (const k in best) link(i, best[k][0]); }); return R.net = { N, E }; },
  near(n, x, z) { let b = -1, m = 1e9; n.N.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; b = i; } }); return b; },
  find(R, from, to) { const g = R.net || this.graph(R); if (!g.N.length) return null; const a = this.near(g, from.x, from.z), b = this.near(g, to[0], to[1]), n = g.N.length, D = new Float32Array(n).fill(1e9), P = new Int32Array(n).fill(-1), Q = [[0, a]]; D[a] = 0; while (Q.length) { const [d, i] = Q.pop(); if (i === b) break; if (d > D[i]) continue; for (const [j, w] of g.E[i]) if (d + w < D[j]) { D[j] = d + w; P[j] = i; let lo = 0, hi = Q.length; while (lo < hi) { const m = (lo + hi) >> 1; if (Q[m][0] > D[j]) lo = m + 1; else hi = m; } Q.splice(lo, 0, [D[j], j]); } } if (D[b] > 9e8) return null; const L = [[to[0], to[1]]]; for (let i = b; i >= 0; i = P[i]) L.push([g.N[i].x, g.N[i].z]); return L; },
  step(dt, R, p, tg) { this.t -= dt; if (!tg) { this.line = null; return; } if (this.t > 0 && this.R === R && this.k === tg[0] + tg[1]) return; this.t = 1.2; this.R = R; this.k = tg[0] + tg[1]; this.line = Math.hypot(tg[0] - p.x, tg[1] - p.z) < 14 ? null : this.find(R, p, tg); }
};
