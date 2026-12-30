// Small signs of life: people walking the pavements, footprints, frosty breath, and the route line on the little map.
'use strict';
// Walkers live on the pavements near the player. Anyone left far behind is moved to a pavement further on, out of sight.
class Walkers {
  constructor(R, walks, n = 26) {
    this.R = R; this.paths = walks.map(([i, off, a = 0, b = 1]) => { const S = R.roads[i].S, P = []; for (let k = Math.floor(a * (S.length - 1)); k <= Math.floor(b * (S.length - 1)); k++) { const p = S[Math.max(0, k - 1)], q = S[Math.min(S.length - 1, k + 1)], l = Math.hypot(q.x - p.x, q.z - p.z) || 1; P.push([S[k].x + (q.z - p.z) / l * off, S[k].z - (q.x - p.x) / l * off]); } return P; }).filter(p => p.length > 2);
    const r = rng(R.def.seed + 5), mk = k => Array.from({ length: n >> 1 }, () => ({ ...guest(r, { mode: 'walk' }), x: 0, y: 0, z: 0, v: 1.05 + r() * .45, off: (r() - .5) * 1.1, cold: 1 })); this.sets = [new Folk('man', mk()), new Folk('woman', mk())]; this.all = this.sets.flatMap(f => { R.g.add(f.m); f.list.forEach((p, i) => { p.f = f; p.i = i; }); return f.list; });
    this.shade = feetShade(this.all); R.g.add(this.shade); R.tick.push(dt => this.step(dt));
  }
  put(p, e, first) { for (let t = 0; t < 14; t++) { const P = this.paths[Math.random() * this.paths.length | 0], u = Math.random() * (P.length - 1.01), a = P[Math.floor(u)], d = Math.hypot(a[0] - e.x, a[1] - e.z); if (d > 105 || d < (first ? 8 : 62)) continue; p.P = P; p.u = u; p.d = Math.random() < .5 ? 1 : -1; p.cold = 0; p.side = 0; p.flee = 0; p.a = undefined; return; } p.cold = 1; p.y = -99; p.x = p.z = 9e3; }
  step(dt) {
    const p0 = G.onFoot ? G.foot : G.van, v = G.van, sp = Math.hypot(v.vx, v.vz), fx = Math.sin(v.a), fz = Math.cos(v.a), jump = !this.at || Math.hypot(this.at.x - p0.x, this.at.z - p0.z) > 60; this.at = { x: p0.x, z: p0.z }; const horn = G.horn;
    for (const p of this.all) {
      if (jump || (p.cold && Math.random() < dt * 2) || (!p.cold && Math.hypot(p.x - p0.x, p.z - p0.z) > 125)) this.put(p, p0, jump); if (p.cold) { p.f.put(p.i); continue; }
      const P = p.P, i = Math.min(P.length - 2, Math.floor(p.u)), a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = p.u - i, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L;
      const near = Math.hypot(p.x - v.x, p.z - v.z), dx = p.x - v.x, dz = p.z - v.z, lf = dx * fx + dz * fz, ll = dx * fz - dz * fx; if (sp > 3 && lf > -3 && lf < 5 + sp * .8 && Math.abs(ll) < 2.6) { p.flee = 1.5; p.fs = Math.sign(ll * (tz * fz + tx * fx) || 1) * Math.sign(tx * fx + tz * fz || 1); } p.flee = Math.max(0, p.flee - dt);
      const stand = p.stop > 0; if (stand) p.stop -= dt; else if (horn && near < 16 || Math.random() < dt * .012) p.stop = 1.5 + Math.random() * 4; const go = p.flee > 0 ? 3.6 : stand ? 0 : p.v; p.u += p.d * go * dt / L; if (p.u <= 0 || p.u >= P.length - 1) { p.u = clamp(p.u, .001, P.length - 1.001); p.d *= -1; }
      let hit = 0; if (G.onFoot) { const q = Math.hypot(p.x - G.foot.x, p.z - G.foot.z); if (q < 1.1) hit = Math.sign((p.x - G.foot.x) * tz - (p.z - G.foot.z) * tx || 1); } p.side = damp(p.side, p.flee > 0 ? clamp((ll > 0 ? 1 : -1) * (tz * fz + tx * fx >= 0 ? 1 : -1) * 3, -3, 3) : hit * .9, p.flee > 0 ? 5 : 3, dt);
      const o = p.off + p.side, x = lerp(a[0], b[0], f) + tz * o, z = lerp(a[1], b[1], f) - tx * o, h = this.R.hit(x, z, .3), nx = x + (h ? h[0] * h[2] : 0), nz = z + (h ? h[1] * h[2] : 0), mx = nx - p.x, mz = nz - p.z; const aim = stand && near < 16 ? Math.atan2(-dx, -dz) : go < .1 ? p.a : Math.atan2(tx * p.d, tz * p.d) + (p.flee > 0 ? .5 * Math.sign(p.side) * -p.d : 0); p.a = p.a === undefined ? aim : p.a + angDiff(p.a, aim) * (1 - Math.exp(-7 * dt)); p.x = nx; p.z = nz; p.y = this.R.h(nx, nz) + (this.R.onRoad(nx, nz) < 0 ? .1 : 0);
      const mode = go < .1 ? 'idle' : go > 2 ? 'run' : 'walk', rate = mode === 'walk' ? go * 4.3 : mode === 'run' ? 11 : 1; if (mode !== p.mode || rate !== p.rate) { p.ph = ((p.ph + FOLK_T.value * (p.rate - rate)) % (TAU * 8) + TAU * 8) % (TAU * 8); p.mode = mode; p.rate = rate; } p.f.put(p.i);
      if (near < 14 + 20 * (G.onFoot ? 1 : 0) && Math.random() < dt * .35) breath(p.x + Math.sin(p.a) * .2, p.y + 1.6 * (p.s || 1), p.z + Math.cos(p.a) * .2, p.a);
    }
    for (const f of this.sets) f.done(); this.shade.set();
  }
}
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
