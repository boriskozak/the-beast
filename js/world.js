// Terrain, roads, trees and the three maps. North is -z, east is +x.
'use strict';
// Snow and rock: ripples and crust from one tiling map at three sizes, photo rock on anything steep, glints close to the camera.
function snowGround(def = {}) {
  const mat = new T3.MeshLambertMaterial({ vertexColors: !def.plain, color: '#dfe3ea', side: def.side || T3.FrontSide }), rock = { value: new T3.Color(def.rock || '#a39c94') };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tSn: { value: TEX.snow_n }, tRk: { value: TEX.rock }, tRkN: { value: TEX.rock_n }, uRock: rock });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz; vWN=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWP; varying vec3 vWN; uniform sampler2D tSn,tRk,tRkN; uniform vec3 uRock; vec3 gN; float gRock,gSn;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }`)
      .replace('#include <map_fragment>', `
float dist=length(vViewPosition), nearK=1.-smoothstep(14.,70.,dist); vec3 wn=normalize(vWN); vec2 p=vWP.xz;
vec3 a1=texture2D(tSn,p*.13).rgb, a2=texture2D(tSn,p.yx*.43).rgb, a3=texture2D(tSn,p*.021).rgb;
gRock=${def.noRock ? '0.' : `smoothstep(${(def.rockAt || .8).toFixed(3)},${((def.rockAt || .8) - .1).toFixed(3)},wn.y+(a1.b-.5)*.3+(a2.b-.5)*.14)`};
vec2 dn=(a1.rg-.502)*.55+(a2.rg-.502)*.42*nearK+(a3.rg-.502)*.4; vec3 sn=normalize(wn+vec3(dn.x,0.,-dn.y)*1.25); gSn=1.-gRock;
diffuseColor.rgb*=.9+.16*a1.b+.07*(a2.b-.5)*nearK+.08*(a3.b-.5);
#ifdef USE_COLOR
 vec3 base=vColor;
#else
 vec3 base=vec3(1.);
#endif
gN=sn;
if(gRock>.003){ bool ax=abs(wn.x)>abs(wn.z); vec2 uv=ax?vWP.zy:vWP.xy; float S=${(def.rockScale || .06).toFixed(4)}; vec3 r1=texture2D(tRk,uv*S).rgb, r2=texture2D(tRk,uv*S*.19+.37).rgb, rn=(texture2D(tRkN,uv*S).rgb-.5)*2.+(texture2D(tRkN,uv*S*.19+.37).rgb-.5)*1.4;
 vec3 rk=uRock; float y=vWP.y; ${def.strata || ''}
 vec3 rc=rk*r1*r2*2.5; float ledge=smoothstep(.2,.75,rn.y+wn.y*.9-.25)*${(def.ledge ?? .55).toFixed(2)}; rc=mix(rc,vec3(.80,.85,.93),ledge);
 vec3 n2=normalize(wn+(ax?vec3(0.,rn.y,rn.x):vec3(rn.x,rn.y,0.))*.75); diffuseColor.rgb=mix(diffuseColor.rgb,rc,gRock); gN=normalize(mix(sn,n2,gRock)); }`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);')
      .replace('#include <emissivemap_fragment>', `if(dist<26.){ vec2 q=vWP.xz*46.; float g=h21(floor(q)+floor(cameraPosition.xz*2.)); totalEmissiveRadiance+=vec3(1.,1.02,1.08)*step(.998,g)*smoothstep(.5,.1,length(fract(q)-.5))*gSn*smoothstep(26.,4.,dist)*uGl*.8; }`)
      .replace('uniform vec3 uRock;', 'uniform vec3 uRock; uniform float uGl;');
    s.uniforms.uGl = Sky.glint;
  };
  mat.customProgramCacheKey = () => 'ground' + JSON.stringify(def.strata || '') + [def.noRock, def.rockAt, def.rockScale, def.ledge]; return mat;
}
const tuckM = new T3.Matrix4();
class Region {
  constructor(def) {
    this.def = def; this.half = def.size / 2; this.n = def.n; this.cell = def.size / def.n; this.g = new T3.Group(); this.hash = new Map(); this.knock = []; this.tick = []; this.ramps = []; this.spots = def.spots || []; this.stops = def.stops || []; this.exits = []; this.pads = []; this.lod = []; this.traffic = [];
    this.R = rng(def.seed || 1); this.big = []; this.waterY = def.waterY ?? -999;
    this.heights(); this.terrain(); this.roadMeshes(); if (def.waterY !== undefined) this.water(); def.build(this); this.shade(); this.berms(); this.flushTrees(); this.makeTraffic();
  }
  heights() {
    const { n, half, cell, def } = this, N = n + 1, H = this.H = new Float32Array(N * N), D = this.D = new Float32Array(N * N).fill(99);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = def.natural(-half + i * cell, -half + j * cell);
    this.roads = def.roads.map(r => {
      const c = new T3.CatmullRomCurve3(r.pts.map(p => new T3.Vector3(p[0], 0, p[1])), !!r.closed, 'centripetal'), L = c.getLength(), m = Math.max(4, Math.round(L / 4)), S = [];
      for (let i = 0; i <= m; i++) { const p = c.getPointAt(i / m); S.push({ x: p.x, z: p.z, h: this.gh(p.x, p.z) }); }
      const k = r.smooth || 14; let hs = S.map(s => s.h);
      for (let pass = 0; pass < 3; pass++) hs = hs.map((_, i) => { let s = 0, w = 0; for (let d = -k; d <= k; d++) { let q = i + d; if (r.closed) q = (q + m) % m; else if (q < 0 || q > m) continue; s += hs[q]; w++; } return s / w; });
      S.forEach((s, i) => s.h = hs[i]);
      const hw = (r.w || 9) / 2, reach = hw + 26, best = new Map();
      for (const s of S) { const i0 = Math.floor((s.x - reach + half) / cell), i1 = Math.ceil((s.x + reach + half) / cell), j0 = Math.floor((s.z - reach + half) / cell), j1 = Math.ceil((s.z + reach + half) / cell);
        for (let j = Math.max(0, j0); j <= Math.min(n, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(n, i1); i++) { const d = Math.hypot(-half + i * cell - s.x, -half + j * cell - s.z); if (d > reach) continue; const q = j * N + i, b = best.get(q); if (!b || d < b[0]) best.set(q, [d, s.h]); } }
      for (const [q, [d, h]] of best) { H[q] = lerp(h, H[q], smooth(hw + 3, reach, d)); D[q] = Math.min(D[q], d - hw); }
      return { ...r, S, hw, L };
    });
    // spatial index of road points for "am I on tarmac" and respawn
    this.rp = []; this.rh = new Map(); for (const r of this.roads) r.S.forEach((s, i) => { const nx = r.S[Math.min(i + 1, r.S.length - 1)], pv = r.S[Math.max(0, i - 1)], o = { x: s.x, z: s.z, hw: r.hw, a: Math.atan2(nx.x - pv.x, nx.z - pv.z) }; this.rp.push(o); const k = Math.floor(s.x / 16) * 4096 + Math.floor(s.z / 16); (this.rh.get(k) || this.rh.set(k, []).get(k)).push(o); });
  }
  gh(x, z) { // exact height on the terrain triangles
    const { n, half, cell, H } = this, N = n + 1, u = clamp((x + half) / cell, 0, n - .001), v = clamp((z + half) / cell, 0, n - .001), i = u | 0, j = v | 0, fx = u - i, fz = v - j, a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
    return fx + fz < 1 ? a + (b - a) * fx + (c - a) * fz : d + (c - d) * (1 - fx) + (b - d) * (1 - fz);
  }
  h(x, z) { let y = this.gh(x, z); if (this.def.frozen && y < this.waterY) y = this.waterY; for (const r of this.ramps) { const dx = x - r.x, dz = z - r.z, f = dx * r.s + dz * r.c, l = dx * r.c - dz * r.s; if (Math.abs(l) < r.w / 2 && f > 0 && f < r.len) y = Math.max(y, lerp(this.gh(r.x, r.z), r.top, Math.pow(f / r.len, 1.35))); } return y; }
  onRoad(x, z) { const a = Math.floor(x / 16), b = Math.floor(z / 16); let m = 99; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = this.rh.get((a + i) * 4096 + b + j); if (l) for (const p of l) { const d = Math.hypot(p.x - x, p.z - z) - p.hw; if (d < m) m = d; } } return m; }
  nearRoad(x, z) { let b = null, m = 1e9; for (const p of this.rp) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; b = p; } } return b; }
  terrain() {
    const { n, half, cell, H, D, def } = this, N = n + 1, ch = 30, col = new T3.Color(), nor = (i, j) => { const a = H[j * N + Math.max(0, i - 1)], b = H[j * N + Math.min(n, i + 1)], c = H[Math.max(0, j - 1) * N + i], d = H[Math.min(n, j + 1) * N + i]; const v = [a - b, 2 * cell, c - d], l = Math.hypot(...v); return v.map(k => k / l); };
    const mat = this.groundMat = snowGround(def);
    for (let J = 0; J < n; J += ch) for (let I = 0; I < n; I += ch) {
      const w = Math.min(ch, n - I), hh = Math.min(ch, n - J), P = [], Nn = [], C = [], U = [], X = [];
      for (let j = 0; j <= hh; j++) for (let i = 0; i <= w; i++) { const gi = I + i, gj = J + j, x = -half + gi * cell, z = -half + gj * cell, y = H[gj * N + gi], q = nor(gi, gj); P.push(x, y, z); Nn.push(...q); def.color(col, x, z, y, q[1], D[gj * N + gi]); C.push(col.r, col.g, col.b); U.push(x / 5, (z + y * .7) / 5); }
      for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1, d = c + 1; X.push(a, c, b, b, c, d); }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T3.Float32BufferAttribute(Nn, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(X);
      const m = new T3.Mesh(g, mat); m.receiveShadow = true; this.g.add(m); (this.tiles || (this.tiles = [])).push({ I, J, w, hh, g });
    }
  }
  shade() { // soft baked shade on the snow under trees and beside buildings
    const { n, half, cell } = this, N = n + 1, S = new Float32Array(N * N), add = (x, z, r, k) => { const i0 = Math.max(0, Math.ceil((x - r + half) / cell)), i1 = Math.min(n, Math.floor((x + r + half) / cell)), j0 = Math.max(0, Math.ceil((z - r + half) / cell)), j1 = Math.min(n, Math.floor((z + r + half) / cell)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(-half + i * cell - x, -half + j * cell - z) / r; if (d < 1) S[j * N + i] += k * (1 - d * d); } };
    for (const t of this.T || []) if (t.kind !== 'grass') add(t.x, t.z, 6.5 * t.s, t.kind === 'bare' ? .1 : .26); for (const b of this.big || []) add(b.x, b.z, b.r + 4, .5);
    for (const t of this.tiles) { const c = t.g.attributes.color.array; let k = 0; for (let j = 0; j <= t.hh; j++) for (let i = 0; i <= t.w; i++, k += 3) { const s = Math.min(.5, S[(t.J + j) * N + t.I + i]); c[k] *= 1 - s; c[k + 1] *= 1 - s * .86; c[k + 2] *= 1 - s * .66; } }
  }

  roadMeshes() {
    this.roads.forEach((r, ri) => {
      const P = [], U = [], X = [], k = 6, S = r.S, M1 = S.length, off = .1 + ri * .012; let v = 0; const nn = [];
      for (let i = 0; i < M1; i++) { let a = S[Math.max(0, i - 1)], b = S[Math.min(M1 - 1, i + 1)]; if (r.closed && (i === 0 || i === M1 - 1)) { a = S[M1 - 2]; b = S[1]; } const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; nn.push([(b.z - a.z) / l, -(b.x - a.x) / l]); }
      for (let i = 0; i < M1; i++) { if (i) v += Math.hypot(S[i].x - S[i - 1].x, S[i].z - S[i - 1].z); for (let j = 0; j <= k; j++) { const o = (j / k * 2 - 1) * r.hw, x = S[i].x + nn[i][0] * o, z = S[i].z + nn[i][1] * o; P.push(x, this.gh(x, z) + off + (1 - Math.abs(j / k * 2 - 1)) * .05, z); U.push(j / k, v / (r.w || 9) / 2); } }
      for (let i = 0; i < M1 - 1; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + 1, c = a + k + 1, d = c + 1; X.push(a, b, c, b, d, c); }
      const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(X); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { g.index.array.reverse(); g.computeVertexNormals(); }
      const m = new T3.Mesh(g, roadMat(r.tex || 'road', -2 - ri)); m.receiveShadow = true; this.g.add(m);
    });
  }
  berms() { // the lumpy bank a plough leaves along each edge
    if (this.def.noBerm) return; const P = [], C = [], X = [], c = new T3.Color();
    this.roads.forEach((r, ri) => { if (r.noBerm) return; const S = r.S, L = S.length, prof = [[-.8, .0], [-.25, .3], [.3, .72], [1.0, .55], [2.2, -.1]], big = r.w > 7 ? 1 : .7; for (const side of [-1, 1]) { let prev = -1;
      for (let q = 0; q < (L - 1) * 2 + 1; q++) { const i = q >> 1, f = (q & 1) * .5, a = S[i], b = S[Math.min(L - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), p0 = S[Math.max(0, i - 1)], p1 = S[Math.min(L - 1, i + 1)], d = Math.hypot(p1.x - p0.x, p1.z - p0.z) || 1, nx = (p1.z - p0.z) / d * side, nz = -(p1.x - p0.x) / d * side, x = lerp(a.x, b.x, f), z = lerp(a.z, b.z, f), ex = x + nx * (r.hw + .4), ez = z + nz * (r.hw + .4);
        let ok = l < 12 && !(this.pads || []).some(p => Math.abs(ex - p.x) < p.hx + 1.4 && Math.abs(ez - p.z) < p.hz + 1.4); if (ok) for (const o of this.roads) if (o !== r) { for (const s of o.S) if (Math.abs(s.x - ex) < 14 && Math.abs(s.z - ez) < 14 && Math.hypot(s.x - ex, s.z - ez) < o.hw + 2.6) { ok = false; break; } if (!ok) break; } if (!r.closed && (q < 2 || q > (L - 1) * 2 - 2)) ok = false; if (!ok) { prev = -1; continue; }
        const at = P.length / 3, n = .55 + noise(q * .37 + ri * 9, side * 5) * .75 + noise(q * 1.3, side * 9 + ri) * .25; prof.forEach(([o, h], k) => { const w = r.hw + o + (noise(q * .8, k + side * 4) - .5) * .7, px = x + nx * w, pz = z + nz * w; P.push(px, this.gh(px, pz) + .1 + h * n * big * .82, pz); if (k === 2) { const K = Math.floor(px / 1.5) + ',' + Math.floor(pz / 1.5); (this.bank || (this.bank = new Map())).set(K, h * n * big * .82 + .08); } const v = [.5, .56, .8, .95, 1][k] * (.86 + noise(q * .9, k * 3) * .22); c.setRGB(v * .985, v * .99, v); C.push(c.r, c.g, c.b); });
        if (prev >= 0) for (let k = 0; k < 4; k++) { const A = prev + k, B = at + k; side > 0 ? X.push(A, A + 1, B, B, A + 1, B + 1) : X.push(A, B, A + 1, B, B + 1, A + 1); } prev = at; } } });
    if (!X.length) return; this.banks = { P, X }; const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.setIndex(X); g.computeVertexNormals(); const N = g.attributes.normal; let dn = 0; for (let i = 0; i < N.count; i++) if (N.getY(i) < 0) dn++; if (dn > N.count / 2) { g.index.array.reverse(); g.computeVertexNormals(); } const m = new T3.Mesh(g, snowGround({ noRock: 1, side: T3.DoubleSide })); m.receiveShadow = true; this.g.add(m);
  }
  water() {
    if (this.def.frozen) { const s = this.def.size, t = TEX.grain.clone(); t.needsUpdate = true; t.repeat.set(s / 34, s / 34); const m = new T3.Mesh(new T3.PlaneGeometry(s, s).rotateX(-Math.PI / 2), iceMat()); m.position.y = this.waterY; m.receiveShadow = true; this.g.add(m); return; }
    Water.make(this);
  }
  cull(p) { const lite = G.lite ? .62 : 1; for (const l of this.lod) { const d = Math.hypot(l.x - p.x, l.z - p.z) - l.r; l.I.visible = d < l.far * lite; if (l.lo) l.I.geometry = d > (lite < 1 ? 12 : 45) ? l.lo : l.hi; } }
  // colliders
  add(o) { const r = o.r || Math.hypot(o.hx, o.hz); for (let i = Math.floor((o.x - r) / 16); i <= Math.floor((o.x + r) / 16); i++) for (let j = Math.floor((o.z - r) / 16); j <= Math.floor((o.z + r) / 16); j++) { const k = i + ',' + j; (this.hash.get(k) || this.hash.set(k, []).get(k)).push(o); } return o; }
  near(x, z) { return this.hash.get(Math.floor(x / 16) + ',' + Math.floor(z / 16)); }
  hit(x, z, r, y = 0) { // deepest push-out for a circle -> [nx,nz,depth]
    let best = null; const seen = new Set();
    for (const ox of [-r, r]) for (const oz of [-r, r]) { const l = this.near(x + ox, z + oz); if (l) for (const o of l) { if (seen.has(o) || o.off) continue; seen.add(o);
      if (o.r) { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), p = r + o.r - d; if (p > 0 && (!best || p > best[2])) best = [dx / (d || 1), dz / (d || 1), p, o]; }
      else { const s = Math.sin(o.a || 0), c = Math.cos(o.a || 0), dx = x - o.x, dz = z - o.z, lx = dx * c - dz * s, lz = dx * s + dz * c, qx = clamp(lx, -o.hx, o.hx), qz = clamp(lz, -o.hz, o.hz); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), p; if (d > r) continue; if (d < 1e-4) { const px = o.hx - Math.abs(lx), pz = o.hz - Math.abs(lz); if (px < pz) { ex = Math.sign(lx) || 1; ez = 0; p = px + r; } else { ex = 0; ez = Math.sign(lz) || 1; p = pz + r; } } else { ex /= d; ez /= d; p = r - d; } if (!best || p > best[2]) best = [ex * c + ez * s, -ex * s + ez * c, p, o]; } } }
    return best;
  }
  box(w, h, d, x, z, a = 0, y0) { const y = y0 ?? this.gh(x, z); this.add({ x, z, hx: w / 2, hz: d / 2, a }); return y; }
  put(o, x, z, a = 0, dy = 0) { o.position.set(x, this.gh(x, z) + dy, z); o.rotation.y = a; this.g.add(o); return o; }
  // trees are collected, then drawn as instanced groups per 180 m tile
  tree(kind, x, z, s, color) { (this.T || (this.T = [])).push({ kind, x, z, s, c: new T3.Color(color), a: this.R() * TAU }); if (kind !== 'grass') this.add({ x, z, r: .32 * s }); }
  // trees whose branches would reach into a parked van are tucked away while somebody is inside it, and put back afterwards
  tuck(v) {
    const m = tuckM; for (const [I, i, was] of this.tucked || []) { m.fromArray(was); I.setMatrixAt(i, m); I.instanceMatrix.needsUpdate = true; } this.tucked = null; if (!v) return;
    const out = [], s = Math.sin(v.a), c = Math.cos(v.a); for (const l of this.lod) { const I = l.I; if (!I.userData.trees || Math.hypot(l.x - v.x, l.z - v.z) > l.r + 12) continue; I.userData.trees.forEach((t, i) => { const dx = t.x - v.x, dz = t.z - v.z; if (dx * dx + dz * dz > 400) return; const ex = Math.max(0, Math.abs(dx * c - dz * s) - 1.2), ez = Math.max(0, Math.abs(dx * s + dz * c) - 3.4); if (Math.hypot(ex, ez) > 3.4 * t.s) return; I.getMatrixAt(i, m); out.push([I, i, m.toArray()]); I.setMatrixAt(i, m.makeScale(0, 0, 0)); I.instanceMatrix.needsUpdate = true; }); }
    if (out.length) this.tucked = out;
  }
  flushTrees() {
    const by = {}; for (const t of this.T || []) { const k = t.kind + Math.floor(t.x / 180) + ',' + Math.floor(t.z / 180); (by[k] || (by[k] = [])).push(t); }
    const m = new T3.Matrix4(), q = new T3.Quaternion(), up = new T3.Vector3(0, 1, 0), p = new T3.Vector3(), s = new T3.Vector3();
    for (const k in by) { const L = by[k]; for (const part of treeParts(L[0].kind)) {
      const I = new T3.InstancedMesh(part.g, part.m, L.length); L.forEach((t, i) => { p.set(t.x, this.gh(t.x, t.z) - .15, t.z); q.setFromAxisAngle(up, t.a); s.set(t.s, t.s * (part.tall || 1), t.s); I.setMatrixAt(i, m.compose(p, q, s)); if (part.tinted) I.setColorAt(i, L[0].kind === 'grass' ? t.c : wc.copy(t.c).lerp(white, .85).multiplyScalar(.86 + hash2(i, 7) * .24)); });
      I.castShadow = L[0].kind !== 'grass'; I.receiveShadow = L[0].kind === 'grass'; I.userData.trees = L; I.computeBoundingSphere(); this.g.add(I); const b = I.boundingSphere; this.lod.push({ I, hi: part.g, lo: part.lo, x: b.center.x, z: b.center.z, r: b.radius, far: L[0].kind === 'grass' ? 130 : part.cards ? 330 : L[0].kind === 'bare' ? 560 : part.tinted ? 900 : 240 }); } }
  }
  forest(o) { // o: count, test(x,z) -> 0..1, pick(R) -> [kind, scale, colour]
    const R = this.R; for (let i = 0; i < o.count; i++) { const x = lerp(o.x0 ?? -this.half + 8, o.x1 ?? this.half - 8, R()), z = lerp(o.z0 ?? -this.half + 8, o.z1 ?? this.half - 8, R()); if (R() > o.test(x, z)) continue; if (this.onRoad(x, z) < (o.gap || 3)) continue; if (this.gh(x, z) < this.waterY + .5) continue; const p = o.pick(R, x, z); this.tree(p[0], x, z, p[1], p[2]); }
  }
  // things Beast can knock over
  prop(obj, x, z, r = .5, a = 0) { this.put(obj, x, z, a); const o = { obj, x, z, r, v: null }; this.knock.push(o); return o; }
  sign(lines, x, z, a, o = {}) { const w = o.sw || 3.4, h = o.sh || 1.7, g = new T3.Group(), t = textTex(lines, { w: 512, h: Math.round(512 * h / w), bg: o.bg || '#0b5d3b', fg: o.fg || '#fff', border: o.border === undefined ? '#fff' : o.border, font: o.font, weight: o.weight }); const f = new T3.Mesh(new T3.PlaneGeometry(w, h).translate(0, (o.y || 1.4) + h / 2, .06), new T3.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: o.em || .12 })); g.add(f, mesh(mergeGeos([boxG(w, h, .08, 0, (o.y || 1.4) + h / 2, 0), boxG(.12, (o.y || 1.4) + .3, .12, -w * .36, (o.y || 1.4) / 2, 0), boxG(.12, (o.y || 1.4) + .3, .12, w * .36, (o.y || 1.4) / 2, 0)]), M(o.post || '#5b5e60', .7))); this.put(g, x, z, a); this.add({ x, z, hx: w / 2, hz: .15, a }); return g; }
  gantry(lines, i, road, to, flipA) { // highway sign over the road; driving under it leaves the map
    const s = this.roads[road].S, p = s[i < 0 ? s.length + i : i], q = s[i < 0 ? s.length + i - 2 : i + 2]; const a = Math.atan2(q.x - p.x, q.z - p.z), hw = this.roads[road].hw + 1.6, g = new T3.Group();
    const t = textTex(lines, { w: 768, h: 256, bg: '#0b5d3b', border: '#fff' }); g.add(mesh(mergeGeos([boxG(.35, 7.4, .35, -hw, 3.7, 0), boxG(.35, 7.4, .35, hw, 3.7, 0), boxG(hw * 2 + .4, .3, .3, 0, 7.2, 0), boxG(hw * 2 + .4, .2, .2, 0, 5.4, 0)]), M('#8d9194', .5, .5)));
    g.add(new T3.Mesh(new T3.PlaneGeometry(9, 3).translate(0, 6.6, .24), new T3.MeshLambertMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .2 })), mesh(boxG(9, 3, .1, 0, 6.6, .15), M('#6c7073')));
    this.put(g, p.x, p.z, a); (this.exits || (this.exits = [])).push({ x: p.x, z: p.z, to, name: lines[lines.length - 1] }); for (const k of [-1, 1]) this.add({ x: p.x + Math.cos(a) * hw * k, z: p.z - Math.sin(a) * hw * k, r: .3 });
  }
  makeTraffic() {
    const cols = ['#7d1d18', '#d9dad8', '#16294a', '#1f2224', '#7d8a94', '#5c6166', '#2c4a38', '#0c0d10', '#b9bdc0'], R = this.R;
    for (const t of this.def.traffic || []) for (let i = 0; i < t.n; i++) { const r = this.roads[t.road], c = makeCar(cols[(R() * cols.length) | 0], R() < .62); this.g.add(c.g); this.traffic.push({ c, S: r.S, closed: !!r.closed, u: r.S.length * (i + .5) / t.n, d: t.oneway ? 1 : (i % 2 ? 1 : -1), lane: t.lane ?? r.hw * .5, hw: r.hw, oneway: !!t.oneway, v: 0, top: (t.v || 11) * (.85 + R() * .3), x: 0, z: 0, a: 0, stun: 0, px: 0, pz: 0, sp: 0 }); }
  }
}
const roadMats = {}, roadMat = (tex, off = -2) => { const key = tex + off; if (roadMats[key]) return roadMats[key]; const m = new T3.MeshStandardMaterial({ map: TEX[tex], normalMap: tex === 'cobble' ? TEX.cobble_n : TEX.road_n, normalScale: new T3.Vector2(.8, .8), roughness: .78, envMapIntensity: .8, polygonOffset: true, polygonOffsetFactor: off, polygonOffsetUnits: -2 }); if (tex !== 'cobble') wetRoad(m); return roadMats[key] = m; };
// asphalt up close: stone grain, tar cracks, damp patches that mirror the sky and lamps
const wetRoad = m => { m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; float wetK; vec3 grainN;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+1.),f.x),f.y); }
vec2 cell(vec2 p){ vec2 i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)),q=g+vec2(h21(i+g),h21(i+g+7.7))-f; float d=dot(q,q); if(d<a){ b=a; a=d; id=h21(i+g+3.1); } else if(d<b) b=d; } return vec2(sqrt(b)-sqrt(a),id); }`)
  .replace('#include <color_fragment>', `#include <color_fragment>
{ float D=length(vViewPosition), nr=smoothstep(16.,3.,D), md=smoothstep(60.,14.,D); vec2 w=vW.xz; float lum=dot(diffuseColor.rgb,vec3(.333)); float snow=smoothstep(.34,.55,lum);
 float big=vn(w*.23)*.6+vn(w*.71+9.)*.4; wetK=smoothstep(.4,.66,big+vn(w*2.3)*.12)*(1.-snow);
 grainN=vec3(0.); if(nr>.01){ float n2=smoothstep(7.,2.5,D); vec2 c=cell(w*85.); float e=smoothstep(0.,.25,c.x); diffuseColor.rgb*=mix(1.,(.8+.42*c.y*c.y+.1)*(.78+.22*e),n2*(1.-snow)); diffuseColor.rgb*=mix(1.,.8+.4*vn(w*31.),nr*(1.-snow)); grainN=vec3(c.y-.5,0.,h21(vec2(c.y,3.))-.5)*n2*(1.-wetK*.8)*(1.-snow)*.3; }
 diffuseColor.rgb*=mix(1.,.82+.36*vn(w*5.),md*(1.-snow*.7)); float cr=cell(w*.31+vn(w*1.3)*.3+vn(w*7.)*.05).x; diffuseColor.rgb*=1.-.42*smoothstep(.014,.004,cr)*smoothstep(.35,.6,vn(w*.5+20.))*md*(1.-snow); diffuseColor.rgb*=mix(1.,.5,wetK); }`)
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.13,wetK);')
  .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vNormal),wetK*.86)+(viewMatrix*vec4(grainN,0.)).xyz);'); }; m.customProgramCacheKey = () => 'wetroad'; return m; };
const iceMat = () => { const m = new T3.MeshStandardMaterial({ color: '#8fb3c6', roughness: .16, metalness: .05, envMapIntensity: 1 }); m.onBeforeCompile = s => { s.uniforms.tSn = { value: TEX.snow_n }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D tSn; float iS;').replace('#include <map_fragment>', 'vec2 p=vWP.xz; float a=texture2D(tSn,p*.012).b, b=texture2D(tSn,p*.05+.4).b, c=texture2D(tSn,p*.31).b; iS=smoothstep(.42,.6,a*.65+b*.35+(c-.5)*.25); float cr=smoothstep(.012,.0,abs(texture2D(tSn,p*.022+.2).b-.5))+.6*smoothstep(.01,.0,abs(texture2D(tSn,p.yx*.041).b-.47)); vec3 ic=diffuseColor.rgb*(.62+.5*b)+cr*.28; diffuseColor.rgb=mix(ic,vec3(.80,.85,.92)*(.9+.2*c),iS);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.95,iS);'); }; return m; };
const dust = (g, at) => { const n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < n.count; i++) if (n.getY(i) > at) c.setXYZ(i, .86, .9, .96); return g; };
// leaves and needles: soft edges from the anti-aliasing samples instead of a hard cut-out, sun glowing through, a little sway
const WIND = { value: 0 }, foliage = (m, needle) => { m.alphaToCoverage = true; m.onBeforeCompile = s => { s.uniforms.uWind = WIND; s.uniforms.uSunV = Sky.sunV;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
 { float ph=instanceMatrix[3].x*.31+instanceMatrix[3].z*.23, h=position.y; transformed.x+=sin(uWind*1.3+ph+h*.4)*h*.0045; transformed.z+=cos(uWind*1.7+ph+position.x)*length(position.xz)*.014; }
#endif`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunV; float cutA;').replace('#include <normal_fragment_begin>', T3.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
   .replace('#include <alphatest_fragment>', `{ float a=diffuseColor.a, w=max(fwidth(a),.02); cutA=clamp((a-${m.alphaTest.toFixed(2)}*.86)/w+.5,0.,1.); if(cutA<.06) discard; ${needle ? 'float l=dot(diffuseColor.rgb,vec3(.33)); float sn=smoothstep(.12,.45,l); diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.86,1.,.9),diffuseColor.rgb*1.06,sn); if(!gl_FrontFacing) diffuseColor.rgb=mix(diffuseColor.rgb*.8,vec3(.028,.05,.032),sn*.72);' : ''} }`)
   .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
 { float b=pow(max(dot(normalize(-vViewPosition),uSunV),0.),5.); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*b*.22; }
#endif`).replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a=cutA;'); }; m.customProgramCacheKey = () => 'leaf' + (needle || 0) + m.alphaTest; return m; };
const treeCache = {}, wc = new T3.Color(), white = new T3.Color('#fff');
function treeParts(kind) {
  if (treeCache[kind]) return treeCache[kind];
  const R = rng(kind.length * 31 + kind.charCodeAt(0)), bark = new T3.MeshLambertMaterial({ vertexColors: true });
  const limbs = (h, r, n, col, y0) => { const L = [tint(cylG(r * .45, r, h, 7, 0, h / 2, 0), col)]; for (let i = 0; i < n; i++) { const y = lerp(y0, .95, i / n) * h, a = i * 2.4 + R(), l = lerp(.38, .16, i / n) * h, t = .75 + R() * .3; L.push(tint(new T3.CylinderGeometry(r * .1, r * .3, l, 4).translate(0, l / 2, 0).rotateZ(-t).rotateY(a).translate(0, y, 0), col)); } return dust(mergeGeos(L), .35); };
  const crown = (n, r, cy, ry, size) => { const Q = []; for (let i = 0; i < n; i++) { const a = i * 2.39996, u = 1 - 2 * (i + .5) / n, k = Math.sqrt(1 - u * u), rr = r * (.55 + R() * .45), c = new T3.Vector3(Math.cos(a) * k * rr, cy + u * ry * (.7 + R() * .3), Math.sin(a) * k * rr); const g = new T3.PlaneGeometry(size, size).rotateZ(R() * 6).rotateX((R() - .5) * 1.4).rotateY(R() * TAU).translate(c.x, c.y, c.z), p = g.attributes.position, nn = g.attributes.normal, v = new T3.Vector3(); for (let j = 0; j < 4; j++) { v.set(p.getX(j), (p.getY(j) - cy + ry * .5) * 1.1, p.getZ(j)).normalize(); nn.setXYZ(j, v.x, v.y, v.z); } const sh = .62 + .38 * smooth(-1, .8, u); tint(g, '#fff'); const c2 = g.attributes.color; for (let j = 0; j < 4; j++) c2.setXYZ(j, sh, sh, sh); Q.push(g); } return mergeGeos(Q); };
  const soft = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', T3.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; return m; }, leafM = (map, at = .45, needle) => foliage(new T3.MeshLambertMaterial({ map, alphaTest: at, side: T3.DoubleSide, vertexColors: true }), needle);
  const trunk = (h, r0, r1, n = 8, col = '#fff', bend = 0) => { const g = new T3.CylinderGeometry(r1, r0, h, n, 4, true).translate(0, h / 2, 0), p = g.attributes.position, u = g.attributes.uv, f = R() * TAU; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h, k = Math.sin(t * 3.1 + f) * bend, flare = 1 + Math.max(0, .06 - t) * 9; p.setXYZ(i, p.getX(i) * flare + k, p.getY(i), p.getZ(i) * flare + Math.cos(t * 2.6 + f) * bend); u.setXY(i, u.getX(i) * 1.5, p.getY(i) / 2.4); } g.computeVertexNormals(); return tint(g, col); };
  const barkM = () => new T3.MeshLambertMaterial({ vertexColors: true, map: TEX.bark, normalMap: TEX.bark_n });
  const cardM = (map, at, needle) => { const m = leafM(map, at, needle); map.generateMipmaps = true; return m; };
  let r;
  if (kind === 'bare' || kind === 'thin' || kind === 'oak') { // tall, straight winter hardwood: photo bark, a few limbs, snow-lined twig cards
    const h = 13.5, L = [trunk(h, .19, .05, 8, '#c9c0b8', .16)], Q = []; for (let i = 0; i < 9; i++) { const y = lerp(.36, .93, i / 9) * h, a = i * 2.4 + R(), l = lerp(3.4, 1.5, i / 9), t = .62 + R() * .35; const b = new T3.CylinderGeometry(.018, .05, l, 4, 1, true).translate(0, l / 2, 0); L.push(dust(tint(b.rotateZ(-t).rotateY(a).translate(0, y, 0), '#a89d94'), .5)); const w = l * 1.25; Q.push(new T3.PlaneGeometry(w, w).translate(0, w / 2, 0).rotateY(R() * 3).rotateZ(-t).rotateY(a).translate(0, y, 0)); if (i % 2) Q.push(new T3.PlaneGeometry(w, w).translate(0, w / 2, 0).rotateY(1.5).rotateZ(-t * .7).rotateY(a + 1.1).translate(0, y + .3, 0)); } Q.push(new T3.PlaneGeometry(3.4, 4.2).translate(0, h * .9 + 1.2, 0), new T3.PlaneGeometry(3.4, 4.2).rotateY(1.57).translate(0, h * .9 + 1.2, 0));
    const q = mergeGeos(Q.map(g => tint(g, '#fff'))), nn = q.attributes.normal; for (let j = 0; j < nn.count; j++) nn.setXYZ(j, nn.getX(j) * .4, .75, nn.getZ(j) * .4); r = [{ g: mergeGeos(L), m: barkM() }, { g: q, m: cardM(TEX.twig, .36), cards: 1 }];
  }
  else if (kind === 'pine' || kind === 'tall') { // whorls of snow-loaded boughs
    const tall = kind === 'tall', h = tall ? 17 : 9, boughs = far => { const n = far ? 9 : tall ? 17 : 17, Q = []; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = lerp(h * (tall ? .27 : .1), h * .93, Math.pow(t, .92)), rad = lerp(tall ? 3.0 : 2.75, .55, Math.pow(t, .82)) * (.92 + R() * .16), m = far ? 4 : i > n - 3 ? 4 : 6; for (let k = 0; k < m; k++) { const a = k / m * TAU + i * 1.1 + R() * .3, w = rad * (far ? 1.9 : 1.25), droop = lerp(far ? .62 : .5, .8, t) + (R() - .5) * .42, g = new T3.PlaneGeometry(w, rad * 1.08, 1, far ? 1 : 2).translate(0, rad * .5, 0), p = g.attributes.position; for (let v = 0; v < p.count; v++) p.setZ(v, -Math.pow(p.getY(v) / rad, 2) * rad * .2); g.rotateX(Math.PI / 2 + droop).rotateZ(0); g.rotateY(a).translate(0, y, 0); const c = tint(g, '#fff').attributes.color, q = g.attributes.normal; for (let v = 0; v < p.count; v++) { const e = Math.hypot(p.getX(v), p.getZ(v)) / rad, s = lerp(lerp(.42, 1, smooth(.6, .9, t)), 1.14, Math.min(1, e)) * lerp(.72, 1.1, t); c.setXYZ(v, s, s, s * 1.02); const N = new T3.Vector3(p.getX(v) / rad, .85, p.getZ(v) / rad).normalize(); q.setXYZ(v, N.x, N.y, N.z); } Q.push(g); } }
    for (const a of [0, 1.05, 2.1]) { const g = tint(new T3.PlaneGeometry(1.5, 2.1).translate(0, h * .95, 0).rotateY(a), '#fff'), q = g.attributes.normal; for (let v = 0; v < 4; v++) q.setXYZ(v, 0, .8, .6); Q.push(g); } return mergeGeos(Q); };
    const core = tint(new T3.ConeGeometry(tall ? .55 : .5, h * (tall ? .68 : .8), 6, 1, true).translate(0, h * (tall ? .6 : .5), 0), '#93a894'); r = [{ g: mergeGeos([trunk(h * .9, tall ? .32 : .2, .05, 7, tall ? '#b98a6c' : '#8f8074'), core]), m: barkM() }, { g: boughs(0), lo: boughs(1), m: cardM(TEX.bough, .32, 1), tinted: 1 }]; }
  else { const Q = []; for (let i = 0; i < 3; i++) Q.push(new T3.PlaneGeometry(1.1, .8).translate(0, .36, 0).rotateY(i * 1.05)); const g = mergeGeos(Q), nn = g.attributes.normal; for (let j = 0; j < nn.count; j++) nn.setXYZ(j, 0, 1, 0); r = [{ g, m: soft(new T3.MeshLambertMaterial({ map: TEX.grass, alphaTest: .4, side: T3.DoubleSide })), tinted: 1 }]; }
  return treeCache[kind] = r;
}
let carN = 0;
function makeCar(col, suv, parked) { return CARS.make(col, suv ? ['suv', 'wagon', 'truck'][carN++ % 3] : 'sedan', parked); }
const setC = (() => { const cache = {}; return (c, hex) => c.copy(cache[hex] || (cache[hex] = new T3.Color(hex))); })(), mixC = (() => { const t = new T3.Color(); return (c, hex, k) => { if (k > 0) { setC(t, hex); c.lerp(t, clamp(k, 0, 1)); } }; })();
const pad = (y, x, z, cx, cz, r, h, e = 25) => lerp(h, y, smooth(r, r + e, Math.hypot(x - cx, z - cz)));
function house(R, x, z, a, w, d, h, wallMat, roofCol, o = {}) {
  const g = new T3.Group(), wg = [], y = -.6; const wall = boxG(w, h + .6, d, 0, h / 2 - .3, 0), u = wall.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * (i < 8 ? d : w) / 4, u.getY(i) * h / 4); wg.push(wall);
  const rise = o.rise || w * .32, sh = new T3.Shape([[-w / 2, 0], [w / 2, 0], [0, rise]].map(p => new T3.Vector2(...p))); const gab = new T3.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }).translate(0, h, -d / 2), gu = gab.attributes.uv; for (let i = 0; i < gu.count; i++) gu.setXY(i, gu.getX(i) / 4, gu.getY(i) / 4); wg.push(gab);
  g.add(mesh(mergeGeos(wg), wallMat)); const L = Math.hypot(w / 2, rise) + .7, an = Math.atan2(rise, w / 2), rf = []; for (const s of [1, -1]) rf.push(boxG(L, .18, d + 1.3, 0, 0, 0).translate(L / 2 - .05, .1, 0).rotateZ(-an).scale(s, 1, 1).translate(0, h + rise, 0)); rf.forEach(q => { if (q.index) { const k = q.toNonIndexed(); q.copy(k); } }); const rm = M(roofCol, .9); rm.side = T3.DoubleSide; g.add(mesh(mergeGeos(rf), rm)); const sn = []; for (const s of [1, -1]) sn.push(boxG(L - .25, .24, d + 1.1, 0, 0, 0).translate(L / 2 - .1, .28, 0).rotateZ(-an).toNonIndexed()); const s2 = sn[1], sp = s2.attributes.position, sq = s2.attributes.normal; for (let i = 0; i < sp.count; i++) { sp.setX(i, -sp.getX(i)); sq.setX(i, -sq.getX(i)); } g.add(mesh(mergeGeos(sn).translate(0, h + rise, 0), snowMat()));
  R.put(g, x, z, a); R.big.push({ x, z, r: Math.max(w, d) / 2 }); R.add({ x, z, hx: w / 2, hz: d / 2, a }); return g;
}
let _sm; const snowMat = () => _sm || (_sm = snowGround({ noRock: 1, side: T3.DoubleSide, plain: 1 }));
const winMat = () => { const m = new T3.MeshStandardMaterial({ color: '#1a2128', roughness: .08, metalness: .55, emissive: '#ffb765', emissiveIntensity: 0 }); m.onBeforeCompile = s => { // each pane opens on a room: walls, curtains, a lamp, furniture, all in the shader
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWN; varying vec2 vWu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz; vWN=mat3(modelMatrix)*normal; vWu=uv;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vWN; varying vec2 vWu; float hw(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }')
   .replace('#include <emissivemap_fragment>', `{ vec3 n=normalize(vWN); if(abs(n.y)<.5){ vec3 T=normalize(vec3(n.z,0.,-n.x)), v=normalize(vW-cameraPosition), d=vec3(dot(v,T)*.8,v.y*.65,max(.05,-dot(v,n))*.45); float du=length(vec2(dFdx(vWu.x),dFdy(vWu.x)))/max(1e-4,length(vec2(dot(dFdx(vW),T),dot(dFdy(vW),T)))), dv=length(vec2(dFdx(vWu.y),dFdy(vWu.y)))/max(1e-4,length(vec2(dFdx(vW.y),dFdy(vW.y))));
 vec3 ctr=vW-T*(vWu.x-.5)/max(du,.05)-vec3(0.,(vWu.y-.5)/max(dv,.05),0.); float r=hw(floor(ctr*.5+.25)), r2=fract(r*17.3), lit=step(.3,r);
 vec2 p=vWu-.5; vec3 t=vec3((sign(d.x)*.5-p.x)/(abs(d.x)<1e-3?1e-3:d.x),(sign(d.y)*.5-p.y)/(abs(d.y)<1e-3?1e-3:d.y),1./d.z); float k=min(t.x,min(t.y,t.z)); vec3 h=vec3(p,0.)+d*k; vec3 wall=mix(vec3(1.,.78,.5),vec3(.86,.88,.8),step(.7,r2)); vec3 c=wall*(k==t.z?.75:k==t.x?.5:d.y>0.?.95:.3);
 if(k==t.z){ c*=1.-.6*step(abs(h.x-(r2-.5)*.5),.12)*step(abs(h.y-.12),.13); c*=h.y<-.2+.1*sin(r*40.)?.35:1.; } float L=length(vec2(h.x-(r-.5)*.5,h.y-.08)); c+=vec3(1.,.72,.36)*exp(-L*L*26.)*1.5; float cu=smoothstep(.3,.36,abs(p.x)+.04*sin(p.y*7.+r*9.)); c=mix(c,vec3(.9,.72,.5)*(.55+.25*sin(p.x*90.)),cu*step(.25,r2)); if(r2>.82&&p.y>r2-.95) c=vec3(.95,.74,.46)*.62;
 totalEmissiveRadiance=c*(vec3(1.,.8,.55)*emissive.g*.62)*emissive.r*(lit*.95+.05)*(.75+.5*r2)+c*diffuseColor.rgb*.5; } }`); }; m.customProgramCacheKey = () => 'room'; return m; };
const lamp = (R, x, y, z, c = '#ffc27a', i = 30, r = 16, o = {}) => (R.lamps || (R.lamps = [])).push({ x, y, z, c, i, r, ...o });
// painted clapboard: every board has a lip, a shadow line and its own tone, sharp at any distance
const clapMat = () => { const m = new T3.MeshStandardMaterial({ roughness: .72, vertexColors: true, envMapIntensity: .5 }); m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; float hc(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }')
  .replace('#include <color_fragment>', `#include <color_fragment>
{ float y=vW.y/.15, f=fract(y), fw=fwidth(y), k=smoothstep(.5,.14,fw), id=floor(y), al=vW.x+vW.z; diffuseColor.rgb*=1.-k*.62*smoothstep(.86,.97,f); diffuseColor.rgb*=1.-k*.16*smoothstep(.5,0.,f)+k*.05*smoothstep(.12,.0,f); diffuseColor.rgb*=1.+k*(hc(vec2(id,floor(al/3.1+hc(vec2(id,2.))*9.)))-.5)*.1; float j=abs(fract(al/3.1+hc(vec2(id,2.))*9.)-.5)*3.1; diffuseColor.rgb*=1.-k*.4*smoothstep(1.541,1.547,j); diffuseColor.rgb*=.93+.1*hc(floor(vec2(al*7.,vW.y*60.)))*k+.035*(1.-k); diffuseColor.rgb*=1.-.22*smoothstep(1.6,.2,vW.y-floor(vW.y/200.)*200.)*0.; }`)
  .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ float y=vW.y/.15, f=fract(y), k=smoothstep(.45,.12,fwidth(y)); normal=normalize(normal+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*k*(.16-.9*smoothstep(.86,.95,f))); }'); }; m.customProgramCacheKey = () => 'clap'; return m; };
// light that a lit window or door throws on the ground outside, in the building's own coordinates (see js/wash.js)
const spills = (R, g, L, i = 20, r = 11, c = '#ffb866') => { const k = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y); for (const [x, y, z] of L) (R.spill ||= []).push({ x: g.position.x + x * k + z * s, y: g.position.y + y, z: g.position.z - x * s + z * k, c, i, r }); };
const NIGHT = []; // materials whose glow follows the dark: [material, day, night]

// ================= Lake Harmony and Big Boulder =================
const hillY = (x, z) => { const u = clamp((z - 205) / 260, 0, 1); return 74 * smooth(0, 1, u) * smooth(330, 150, Math.abs(x - 90)); };
const TRAILS = [{ x: 20, w: 17, b: 14 }, { x: 92, w: 24, b: -6 }, { x: 168, w: 17, b: 12 }];
const trailAt = (x, z) => { let m = 0; if (z > 186 && z < 470) for (const t of TRAILS) { const c = t.x + Math.sin(z * .022 + t.x) * t.b; m = Math.max(m, smooth(t.w + 5, t.w - 3, Math.abs(x - c))); } return m; };
const lakeE = (x, z) => { const dx = x - 120, dz = z + 60, a = Math.atan2(dz, dx); return Math.hypot(dx / 158, dz / 98) + (fbm(Math.cos(a) * 1.5 + 5, Math.sin(a) * 1.5 + 5, 2) - .5) * .28; };
// ================= the lodge beside Lake Harmony: where it stands. The building and the room are js/hotel.js and js/hall.js, fetched once the title shows =================
const LODGE = (() => { const x = -275, z = -262, a = -.61, s = Math.sin(a), c = Math.cos(a); return { x, z, a, y: 8.64, W: 12, D: 18.2, out: (u, v) => [x + u * c + v * s, z - u * s + v * c], into: (X, Z) => { const dx = X - x, dz = Z - z; return [dx * c - dz * s, dx * s + dz * c]; } }; })();
const byLodge = (x, z) => { const [u, v] = LODGE.into(x, z); return Math.abs(u) < 25 && v > -31 && v < 24 || Math.abs(u + 4) < 13 && v > 0 && v < 72; }; // no trees here, so it shows from the start
// the snow under the room is cut away exactly along its walls, so the floor can mirror what is above it
function cutOut(R, { into, out, W, D }) {
  const x0 = -W - .2, x1 = W + .2, z0 = -D - .2, z1 = .3, half = [p => p.l[0] - x1, p => x0 - p.l[0], p => p.l[1] - z1, p => z0 - p.l[1]], keys = ['position', 'normal', 'color', 'uv'], rad = Math.hypot(W, D) + 8, [cx, cz] = out(0, -D / 2);
    for (const t of R.tiles) { const g = t.g; g.computeBoundingSphere(); const c0 = g.boundingSphere.center; if (Math.hypot(c0.x - cx, c0.z - cz) > rad + g.boundingSphere.radius) continue; const a = keys.map(k => g.attributes[k]), P = a[0], X = g.index.array, keep = [], add = a.map(() => []); let n = P.count, hit = 0;
      for (let i = 0; i < X.length; i += 3) { const v = [X[i], X[i + 1], X[i + 2]]; if (v.every(q => Math.hypot(P.getX(q) - cx, P.getZ(q) - cz) > rad)) { keep.push(...v); continue; }
        let poly = v.map(q => ({ l: into(P.getX(q), P.getZ(q)), d: a.map(A => Array.from(A.array.slice(q * A.itemSize, (q + 1) * A.itemSize))) })); if (half.some(f => poly.every(p => f(p) >= 0))) { keep.push(...v); continue; } hit = 1;
        for (const f of half) { const o = [], w = []; for (let j = 0; j < poly.length; j++) { const p = poly[j], q = poly[(j + 1) % poly.length], e = f(p), h = f(q); (e >= 0 ? o : w).push(p); if (e * h < 0) { const k = e / (e - h), m = { l: p.l.map((x, c) => lerp(x, q.l[c], k)), d: p.d.map((s, c) => s.map((x, y) => lerp(x, q.d[c][y], k))) }; o.push(m); w.push(m); } } if (o.length > 2) { for (const p of o) p.d.forEach((s, c) => add[c].push(...s)); for (let j = 1; j < o.length - 1; j++) keep.push(n, n + j, n + j + 1); n += o.length; } poly = w; if (poly.length < 3) break; } }
      if (hit) { keys.forEach((k, c) => { const A = a[c], F = new Float32Array(A.array.length + add[c].length); F.set(A.array); F.set(add[c], A.array.length); g.setAttribute(k, new T3.BufferAttribute(F, A.itemSize)); }); g.setIndex(keep); } }
  }
function lodgeSite(R) {
  const L = LODGE, shade = R.shade, [cx, cz] = L.out(0, -9), g = new T3.PlaneGeometry(L.W * 2 + 1, L.D + 1).rotateX(-Math.PI / 2), m = R.plug = new T3.Mesh(g, snowMat()); [m.position.x, m.position.z] = L.out(0, -L.D / 2); m.position.y = L.y - .1; m.rotation.y = L.a; R.g.add(m); // the lid on the cut-out until there is a floor
  R.shade = function () { shade.call(this); cutOut(this, L); }; (R.big ||= []).push({ x: cx, z: cz, r: 15 });
  R.hash.set('floor', [{ x: m.position.x, z: m.position.z, hx: L.W + .1, hz: L.D / 2 + .1, a: L.a, bare: 1 }]); // the newer graphics lay no deep snow here; nothing bumps into it
  const sp = (u, v, y, i, r) => { const [x, z] = L.out(u, v); (R.spill ||= []).push({ x, z, y: L.y + y, c: '#ffc27c', i, r }); }; for (const u of [-5.2, 5.2]) sp(u, 1.2, 2.6, 34, 13); for (const u of [-10, 10]) sp(u, 1.4, 2.4, 14, 9); for (const u of [-16, 16]) sp(u, -3, 2.4, 14, 9); sp(0, 4.5, 3.4, 30, 15);
}

function lakeHarmony() {
  const HX = -330, HZ = -215; // the house
  return new Region({
    size: 1200, n: 270, seed: 11, rockAt: .7, waterY: -1.2, frozen: true, trail: trailAt, name: 'Lake Harmony', traffic: [{ road: 0, n: 7, v: 12 }],
    spots: [{ id: 'home', name: "Colin's place", x: HX + 9, z: HZ + 20 }, { id: 'boulder', name: 'Big Boulder', x: 95, z: 176 }, { id: 'lake', name: 'Lake Harmony beach', x: -62, z: -10 }, { id: 'summit', name: 'Top of the hill', x: 92, z: 478 }],
    natural(x, z) {
      let y = 4 + fbm(x * .006 + 3, z * .006 + 1, 4) * 13; y += hillY(x, z); const l = lakeE(x, z); y = lerp(-5.5, y, smooth(.82, 1.3, l)); if (l > 1.02) y = Math.max(y, .4);
      y = lerp(y, y - (y - (4 + hillY(x, z))) * .8, trailAt(x, z)); y = pad(y, x, z, HX, HZ, 34, 8.5); y = pad(y, x, z, -277, -258, 32, 8.5); y = pad(y, x, z, 95, 168, 44, 5, 22); y = pad(y, x, z, 92, 482, 26, 79, 20); y = pad(y, x, z, -66, -4, 14, 1.6, 22);
      const e = Math.max(Math.abs(x), Math.abs(z)); return y + smooth(520, 600, e) * 26;
    },
    roads: [{ pts: [[-250, -190], [-120, -205], [20, -212], [180, -205], [305, -150], [330, -30], [290, 80], [190, 128], [60, 122], [-60, 92], [-160, 40], [-245, -40], [-282, -130]], closed: 1, w: 9 },
      { pts: [[-277, -150], [-296, -182], [-321, -195], [-323, -205]], w: 6.5, tex: 'drive' }, { pts: [[90, 124], [94, 145], [95, 170]], w: 14, tex: 'drive' }, { pts: [[-262, -75], [-340, -60], [-430, -20], [-520, 60], [-575, 150]], w: 10 }, { pts: [[-96, 70], [-84, 34], [-70, 4]], w: 6.5, tex: 'drive' },
      { pts: [[60, 122], [-30, 175], [-90, 250], [-110, 340], [-60, 420], [20, 470], [92, 482]], w: 7, tex: 'drive', smooth: 10 }, { pts: [[-306, -188], [-301, -208], [-291, -232], [-280.5, -254]], w: 7, tex: 'drive', noBerm: 1, smooth: 3 }],
    color(c, x, z, y, ny, d) {
      const n = fbm(x * .03, z * .03, 3), l = lakeE(x, z); setC(c, '#dbe6f4'); mixC(c, '#eff5fd', smooth(.45, .65, n)); mixC(c, '#b9a98c', smooth(.3, .2, n) * .3); mixC(c, '#8d8a88', smooth(.84, .68, ny) * .8); mixC(c, '#cfd3da', smooth(3, .5, d) * .7); mixC(c, '#d3e0ea', smooth(1.08, .98, l)); if (trailAt(x, z) > .5) setC(c, '#f7faff'); },
    build(R) {
      const r = R.R, red = wall('siding', '#d2442c'), stone = wall('stone', '#fff'), win = winMat(); NIGHT.push([win, 0, 1.6]);
      // the start house: red board siding, stone chimney, garage
      const H = house(R, HX - 7, HZ - 6, 0, 13, 17, 6.4, red, '#3b3532', { rise: 3.6 }); const chim = mesh((() => { const g = boxG(1.9, 12.4, 1.3, 0, 5.4, 8.9), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) * 5);  return g; })(), stone); H.add(chim);
      H.add(mesh(boxG(3.3, 2.7, .1, 3.9, 1.35, 8.53), M('#c8b48d', .7))); H.add(mesh(mergeGeos([boxG(3.7, .22, .16, 3.9, 2.8, 8.55), boxG(.2, 2.8, .16, 2.15, 1.4, 8.55), boxG(.2, 2.8, .16, 5.65, 1.4, 8.55), boxG(13.1, .14, .1, 0, 3.4, 8.53)]), M('#2a2320', .8)));
      const Ws = []; for (const x of [-4.2, 3.9]) Ws.push(boxG(2.1, 1.7, .08, x, 4.9, 8.53)); Ws.push(boxG(2, 1.6, .08, -4.2, 1.7, 8.53)); for (const z of [-5, 0, 5]) Ws.push(boxG(.08, 1.5, 1.7, 6.53, 4.8, z), boxG(.08, 1.5, 1.7, -6.53, 4.8, z), boxG(.08, 1.4, 1.5, 6.53, 1.7, z)); H.add(mesh(mergeGeos(Ws), win, false));
      H.add(mesh(mergeGeos(Ws.map(w => { w.computeBoundingBox(); const b = w.boundingBox, s = b.getSize(new T3.Vector3()), c = b.getCenter(new T3.Vector3()); return s.x > .2 ? boxG(s.x + .3, .14, .16, c.x, c.y - s.y / 2, c.z) : boxG(.16, .14, s.z + .3, c.x, c.y - s.y / 2, c.z); })), M('#e8dfd0', .8)));
      const drive = new T3.Mesh(new T3.PlaneGeometry(22, 26, 8, 8).rotateX(-Math.PI / 2), roadMat('drive', -8)); drive.position.set(HX + 5, 8.62, HZ + 14.5); drive.receiveShadow = true; R.g.add(drive); R.rh.forEach(() => { }); R.pads = [{ x: HX + 5, z: HZ + 14.5, hx: 11, hz: 13 }];

      lodgeSite(R);
      const suv = makeCar('#141c33', true, 1); suv.g.scale.set(1.08, 1.14, 1.12); R.put(suv.g, HX + 13, HZ + 7, Math.PI, .12); R.add({ x: HX + 13, z: HZ + 7, hx: 1.05, hz: 2.6 });
      spills(R, H, [[-4.2, 2.4, 9.7], [0, 2.8, 9.7], [3.9, 3.6, 9.7], [7.7, 2.6, -5], [7.7, 2.6, 0], [7.7, 2.6, 5], [-7.7, 3.4, -4], [-7.7, 3.4, 4]], 42, 14);
      // neighbours' cabins
      const cab = [wall('wood', '#a8805e'), wall('siding', '#8b9a98'), wall('siding', '#cbbb98'), wall('siding', '#6d7e5c')]; [[-190, -238, .1], [-60, -246, 0], [90, -250, .05], [230, -228, -.3], [372, -90, -1.5], [370, 20, -1.6], [-316, -30, 1.2], [-205, 60, .8]].forEach(([x, z, a], i) => { const g = house(R, x, z, a, 9, 12, 3.6, cab[i % 4], ['#3a3a3e', '#4a3a30', '#2f3b38'][i % 3]); g.add(mesh(mergeGeos([boxG(1.6, 1.3, .1, -2.4, 1.8, 6.03), boxG(1.6, 1.3, .1, 2.4, 1.8, 6.03), boxG(.1, 1.2, 1.5, 4.53, 1.8, -2), boxG(.1, 1.2, 1.5, -4.53, 1.8, 2)]), win, false), mesh(boxG(1, 2.1, .1, 0, 1.05, 6.03), M('#7a2f22', .8), false)); spills(R, g, [[-2.4, 1.9, 7.2], [2.4, 1.9, 7.2], [5.6, 1.8, -2], [-5.6, 1.8, 2]], 28, 12); });
      // Big Boulder lodge, lifts, terrain park
      const wood = wall('wood', '#c89468'), lg = house(R, 48, 180, Math.PI / 2, 15, 34, 6, wood, '#33413c', { rise: 5 }); lg.add(mesh(mergeGeos([...[-12, -7, -2, 3, 8, 13].map(z => boxG(.1, 3.4, 3.6, 7.55, 3, z)), boxG(8, 3, .1, 0, 3, 17.03)]), win, false)); spills(R, lg, [[8.9, 3, -12], [8.9, 3, -7], [8.9, 3, -2], [8.9, 3, 3], [8.9, 3, 8], [8.9, 3, 13], [-2.5, 3, 18.4], [2.5, 3, 18.4]], 44, 16); 
      R.sign(['BIG BOULDER'], 48, 158, Math.PI, { sw: 9, sh: 1.8, y: 2.2, bg: '#173a6b', em: .5 }); R.sign(['TERRAIN PARK', 'Send it'], 124, 196, Math.PI, { sw: 3.6, sh: 1.8, bg: '#d3222a' });
      const steel = M('#7d8790', .5, .5), chairs = [];
      for (const lx of [56, 132]) { const pts = []; for (let i = 0; i <= 9; i++) { const z = lerp(196, 462, i / 9), y = R.gh(lx, z); pts.push(new T3.Vector3(lx, y + 9, z)); R.g.add(mesh(mergeGeos([cylG(.22, .3, 9, 8, lx, y + 4.5, z), boxG(5, .25, .3, lx, y + 9, z)]), steel)); R.add({ x: lx, z, r: .35 }); }
        const cu = new T3.CatmullRomCurve3(pts); for (const s of [-2.3, 2.3]) { const cp = cu.getPoints(60).map(p => p.clone().add(new T3.Vector3(s, -.1, 0))); R.g.add(new T3.Line(new T3.BufferGeometry().setFromPoints(cp), new T3.LineBasicMaterial({ color: '#22262a' }))); for (let i = 0; i < 12; i++) chairs.push({ cu, s, o: i / 12 }); } }
      const cg = mergeGeos([boxG(.06, 2.2, .06, 0, -1.1, 0), boxG(1.8, .08, .5, 0, -2.2, .1), boxG(1.8, .6, .07, 0, -1.9, -.15)]), CI = new T3.InstancedMesh(cg, steel, chairs.length); CI.frustumCulled = false; R.g.add(CI); const cm = new T3.Matrix4(); R.tick.push((dt, t) => { chairs.forEach((c, i) => { let u = (c.o + t * .008) % 1; if (c.s > 0) u = 1 - u; const p = c.cu.getPoint(u); cm.makeTranslation(p.x + c.s, p.y - .1, p.z); CI.setMatrixAt(i, cm); }); CI.instanceMatrix.needsUpdate = true; });
      // kickers face downhill (toward -z)
      const snowM = new T3.MeshLambertMaterial({ color: '#f4f8ff' }); const kick = (x, z, w, len, h) => { const y = R.gh(x, z), top = R.gh(x, z - len) + h; R.ramps.push({ x, z, s: 0, c: -1, w, len, top }); const g = surfGeo(12, 1, (u, v) => [x + (v - .5) * w, lerp(y, top, Math.pow(u, 1.35)) + .03, z - u * len]), sd = [];
        for (const s of [-1, 1]) sd.push(surfGeo(12, 1, (u, v) => { const zz = z - u * len; return [x + s * w / 2, lerp(R.gh(x, zz) - 1, lerp(y, top, Math.pow(u, 1.35)) + .03, v), zz]; })); sd.push(surfGeo(1, 1, (u, v) => [x + (u - .5) * w, lerp(R.gh(x, z - len) - 1.5, top + .03, v), z - len])); snowM.side = T3.DoubleSide; const m = mesh(mergeGeos([g, ...sd]), snowM); R.g.add(m); for (const s of [-1, 1]) R.g.add(mesh(boxG(.12, 1.6, .12, x + s * w / 2, top + .7, z - len), M(s < 0 ? '#d3222a' : '#1f5fbf'))); };
      const tx = (i, z) => TRAILS[i].x + Math.sin(z * .022 + TRAILS[i].x) * TRAILS[i].b; kick(tx(1, 400), 408, 11, 13, 3.4); kick(tx(1, 320), 326, 12, 14, 3.8); kick(tx(1, 255), 258, 12, 12, 3); kick(tx(0, 330), 336, 9, 12, 3); kick(tx(2, 330), 336, 9, 12, 3.2);
      // beach, dock, boat
      const dk = M('#8a7355', .9); R.g.add(mesh(mergeGeos([boxG(2.4, .18, 26, -46, -.4, -22), ...[-12, -20, -28].map(z => cylG(.12, .12, 5, 6, -47, -2, z)), ...[-12, -20, -28].map(z => cylG(.12, .12, 5, 6, -45, -2, z))]).rotateY(0), dk)); { const hut = (x, z, col) => { const h = new T3.Group(); h.add(mesh(mergeGeos([boxG(2.2, 2.1, 2.2, 0, 1.05, 0), boxG(.1, 1, .1, .7, 2.6, -.6)]), M(col, .85)), mesh(boxG(2.5, .22, 2.5, 0, 2.2, 0), snowMat()), mesh(boxG(.8, 1.6, .05, 0, .85, 1.12), M('#2b2622', .9), false)); h.position.set(x, R.waterY, z); h.rotation.y = x; R.g.add(h); R.add({ x, z, r: 1.5 }); }; hut(70, -40, '#a8332a'); hut(96, -70, '#2f6485'); hut(160, -52, '#c08a2c'); }
      R.gantry(['INTERSTATE 80 WEST', 'Louisville'], -12, 3, 'louisville'); 
      const fall = ['#d9822b', '#c9561f', '#e0a52e', '#b33a1e', '#8f9a3a', '#d8b43c', '#a8642a'], ev = ['#33502e', '#2b472d', '#3f5c34'];
      const dens = (x, z) => { if (trailAt(x, z) > .02 || lakeE(x, z) < 1.1 || byLodge(x, z)) return 0; if (Math.hypot(x - HX, z - HZ) < 25 || Math.hypot(x - 95, z - 176) < 50 || Math.hypot(x - 92, z - 482) < 26 || Math.hypot(x + 66, z + 4) < 16) return 0; return .35 + fbm(x * .02, z * .02, 2) * .9; };
      R.forest({ count: 9000, gap: 5, test: (x, z) => { const d = R.onRoad(x, z); return dens(x, z) > 0 && d < 42 ? .95 - d * .012 : 0; }, pick: q => { const k = q(); return k < .2 ? ['pine', .7 + q() * .8, ev[q() * 3 | 0]] : k < .3 ? ['pine', .35 + q() * .35, ev[q() * 3 | 0]] : ['bare', .75 + q() * .5, '#fff']; } });
      R.forest({ count: 4300, gap: 3.2, test: dens, pick: (q, x, z) => { const k = q(), hi = z > 220; return k < (hi ? .4 : .2) ? ['pine', .8 + q() * .8, ev[q() * 3 | 0]] : k < .4 ? ['pine', .5 + q() * .5, ev[q() * 3 | 0]] : k < .43 ? ['thin', .75 + q() * .5, ['#8a5a34', '#9a6a3c'][q() * 2 | 0]] : ['bare', .7 + q() * .6, '#fff']; } });
      R.forest({ count: 1100, gap: .4, test: (x, z) => dens(x, z) > 0 && R.onRoad(x, z) < 16 ? 1 : .05 * (dens(x, z) > 0), pick: q => ['grass', .7 + q() * .7, ['#b8a27a', '#a8946e', '#cbbb98', '#9c8b6c'][q() * 4 | 0]] });
      R.backdrop = [['#9aa3b0', 70, 760], ['#a9b4c6', 120, 1050]]; hills(R);
      const cone = () => mesh(mergeGeos([tint(cylG(.05, .22, .7, 10, 0, .38, 0), '#f26a1b'), tint(boxG(.5, .05, .5, 0, .03, 0), '#222'), tint(cylG(.11, .15, .16, 10, 0, .42, 0), '#fff')]), new T3.MeshLambertMaterial({ vertexColors: true })); for (let i = 0; i < 9; i++) R.prop(cone(), 74 + i * 5.4, 156, .3);
      for (const [x, z] of [[-190, -190], [-60, -198], [90, -201], [230, -178]]) R.prop(mesh(mergeGeos([tint(boxG(.1, 1.1, .1, 0, .55, 0), '#6a4e36'), tint(boxG(.26, .3, .5, 0, 1.2, 0), '#30343a')]), new T3.MeshLambertMaterial({ vertexColors: true })), x, z, .3);
    }
  });
}
function hills(R) { // far ridges so the map never ends in a flat line
  for (const [col, h, rad] of R.backdrop) { const g = surfGeo(90, 1, (u, v) => { const a = -u * TAU, k = .45 + fbm(Math.cos(a) * 3 + rad, Math.sin(a) * 3, 4) * .9; return [Math.cos(a) * rad, v ? h * k : -30, Math.sin(a) * rad]; }); const m = new T3.Mesh(g, new T3.MeshLambertMaterial({ color: col, side: T3.DoubleSide })); m.frustumCulled = false; R.g.add(m); }
}

// ================= Louisville =================
function louisville() {
  const ST = [['10th', -470], ['8th', -330], ['6th', -190], ['2nd', -40], ['1st', 80], ['Jackson', 250], ['Clay', 400]], AV = [['Main St', 0], ['Market St', 95], ['Jefferson St', 190]];
  const stops = [['Peerless', -452, -1], ['Michters', -312, 1], ['Evan Williams', -150, 1], ['Old Forester', 28, 1], ["Angel's Envy", 290, 1], ['Rabbit Hole', 420, 191]];
  return new Region({
    size: 1200, n: 150, seed: 23, waterY: -5, waterCol: '#4a4a3c', clear: .06, foam: .15, chop: .4, name: 'Louisville', walks: [[0, 9.6], [0, -9.6], [1, 9.6], [1, -9.6], [2, 9.6], [2, -9.6]], people: 34, traffic: [{ road: 0, n: 6, v: 10 }, { road: 1, n: 5, v: 10 }, { road: 2, n: 4, v: 10 }, { road: 5, n: 2, v: 9 }, { road: 8, n: 2, v: 9 }],
    spots: [{ id: 'row', name: 'Whiskey Row', x: -40, z: 0 }, { id: 'bat', name: 'The big bat', x: -300, z: 13 }, { id: 'river', name: 'Waterfront', x: 20, z: -100 }],
    stops: stops.map(([n, x, k]) => ({ name: n === 'Michters' ? "Michter's" : n, x, z: k > 100 ? 190 : 0 })),
    natural(x, z) { let y = 0; y = lerp(y, -9, smooth(-120, -160, z)); if (z < -480) y = lerp(-9, 3, smooth(-480, -520, z)); const e = Math.max(Math.abs(x), z); return y + (z > -130 ? smooth(530, 600, e) * 9 : 0) + (z > 260 ? fbm(x * .02, z * .02, 3) * 3 * smooth(260, 320, z) : 0); },
    roads: [...AV.map(a => ({ pts: [[-560, a[1]], [-280, a[1]], [0, a[1]], [280, a[1]], [560, a[1]]], w: 13, tex: 'street', smooth: 2 })), ...ST.map(s => ({ pts: [[s[1], 0], [s[1], 95], [s[1], 190]], w: 10, tex: 'street', smooth: 2 })), { pts: [[-190, 0], [-190, -60], [-150, -96], [0, -100], [190, -100], [250, -70], [250, 0]], w: 9, smooth: 2 }, { pts: [[80, 190], [90, 300], [40, 420], [0, 570]], w: 11 }],
    color(c, x, z, y, ny, d) { const n = fbm(x * .05, z * .05, 3); if (z > 215 || z < -50) { setC(c, '#e3eaf3'); mixC(c, '#b9ad95', smooth(.4, .25, n) * .6); mixC(c, '#6f6450', smooth(-3.6, -5.2, y)); } else { setC(c, '#dde4ed'); mixC(c, '#a7a5a3', smooth(.5, .72, n) * .7); mixC(c, '#eef3fa', smooth(4, 2, d) * .6); } },
    build(R) {
      const r = R.R, geos = TEX.facades.map(() => []);
      const bld = (x, z, w, d, h, f) => { const t = f === 4, uw = t ? 18 : 13, uh = t ? 22 : 9, g = new T3.BoxGeometry(w, h, d).toNonIndexed(), u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < u.count; i++) { const top = Math.abs(n.getY(i)) > .5, l = Math.abs(n.getX(i)) > .5 ? d : w; u.setXY(i, top ? .02 : u.getX(i) * Math.max(1, Math.round(l / uw)), top ? .985 : u.getY(i) * Math.max(1, Math.round(h / uh))); } geos[f].push(g.translate(x, h / 2 + R.gh(x, z) - .3, z)); R.add({ x, z, hx: w / 2, hz: d / 2, top: h + R.gh(x, z) }); caps.push(boxG(w + .2, .4, d + .2, x, h + R.gh(x, z) - .1, z)); return h; };
      const cor = [], caps = [], fronts = [], signs = [], wet = window.Street; // js/street.js: one drawing for every sign, and a road that mirrors them
      const row = (z0, side, x0, x1, hmin, hmax, dep, tw) => { let x = x0; while (x < x1 - 7) { const w = Math.min(x1 - x, 11 + r() * 13), h = r() < tw ? 38 + r() * 50 : lerp(hmin, hmax, r()), f = h > 34 ? 4 : [0, 1, 2, 3, 5][r() * 5 | 0], cz = z0 + side * (dep / 2 + 11), cx = x + w / 2; bld(cx, cz, w - .3, dep, h, f); fronts.push([z0, side, cx, w - .3, h, f]); if (h < 34) cor.push(boxG(w, .7, .9, cx, h - .35, cz - side * dep / 2)); x += w; } };
      const X = ST.map(s => s[1]); const seg = [[-545, X[0] - 9]]; for (let i = 0; i < X.length - 1; i++) seg.push([X[i] + 9, X[i + 1] - 9]); seg.push([X[6] + 9, 545]);
      seg.forEach(([a, b], i) => { if (i !== 2 && i !== 5) row(0, -1, a, b, 11, 19, 22, 0); else row(0, -1, i === 5 ? 262 : a, b, 11, 19, 22, 0); row(0, 1, a, i === 2 ? -287 : b, 11, 20, 24, i > 2 && i < 5 ? .25 : 0); row(95, -1, a, b, 10, 22, 24, .22); row(95, 1, a, b, 9, 20, 24, i > 1 && i < 6 ? .4 : 0); row(190, -1, a, b, 9, 18, 24, .15); row(190, 1, a, b, 7, 15, 20, 0); });
      // what stands at the end of a cross street, and the far side of the river: same bricks, same drawing calls
      const r2 = rng(91); for (const x of X) { if (x !== -190 && x !== 250) bld(x, -47, 27, 16, 14 + r2() * 10, [0, 1, 2, 3, 5][r2() * 5 | 0]); if (x !== 80) bld(x, 236, 28, 16, 11 + r2() * 8, [0, 1, 2, 3, 5][r2() * 5 | 0]); }
      for (let x = -560; x < 560;) { const w = 16 + r2() * 34, h = Math.abs(x + 20) < 190 && r2() < .45 ? 40 + r2() * 46 : 10 + r2() * 18; bld(x + w / 2, -540 + r2() * 10, w, 16, h, h > 34 ? 4 : [0, 1, 2, 3, 5][r2() * 5 | 0]); x += w + r2() * 14; }
      geos.forEach((g, i) => { if (!g.length) return; const m = new T3.MeshLambertMaterial({ map: TEX.facades[i].map, emissive: '#fff', emissiveMap: TEX.facades[i].em, emissiveIntensity: 0 }); NIGHT.push([m, .04, 1.25]); const q = mesh(mergeGeos(g), m); R.g.add(q); }); R.g.add(mesh(mergeGeos(cor), M('#cbbfa8', .8)), mesh(mergeGeos(caps), snowMat())); 
      // bourbon trail stops: neon, barrels
      const neon = (t, col, x, y, z, a, w = 9) => { if (wet) return signs.push([t, col, x, y, z, a, w]); const tx = textTex([t], { w: 1024, h: 192, bg: '#120c0a', fg: '#fff3df', glow: col, font: '"Bowlby One",Impact,sans-serif', weight: 400 }), m = new T3.MeshBasicMaterial({ map: tx }); const g = new T3.Mesh(new T3.PlaneGeometry(w, w * .1875), m); g.position.set(x, y, z); g.rotation.y = a; R.g.add(g); R.g.add(mesh(xf(new T3.BoxGeometry(w + .3, w * .1875 + .3, .3), x - Math.sin(a) * .2, y, z - Math.cos(a) * .2, 0, a), M('#1b1512', .6), false)); };
      const barrel = () => mesh(mergeGeos([tint(new T3.LatheGeometry([[0, 0], [.29, 0], [.35, .25], [.37, .47], [.35, .69], [.29, .94], [0, .94]].map(p => new T3.Vector2(...p)), 16), '#8a5a30'), ...[.12, .34, .6, .82].map(y => tint(cylG(.36 - Math.abs(y - .47) * .12, .36 - Math.abs(y - .47) * .12, .05, 16, 0, y, 0), '#3a3a3c'))]), barrelM); const barrelM = new T3.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
      const nc = ['#ffb02e', '#ff5a3c', '#ff8b2e', '#ffd257', '#5ad1ff', '#ff6fae']; stops.forEach(([n, x, k], i) => { const z0 = k > 100 ? 190 : 0; neon((n === 'Michters' ? "Michter's" : n).toUpperCase(), nc[i], x, 6.4, z0 - 10.7, 0); for (let j = 0; j < 4; j++) R.prop(barrel(), x - 4.5 + j * 1.0 + (j > 1 ? 5 : 0), z0 - 8.7, .4); });
      // the big bat leaning on its museum
      const bat = new T3.Mesh(new T3.LatheGeometry([[0, 0], [.95, 0], [1.05, .25], [.8, .7], [.52, 1.6], [.5, 9], [.75, 16], [1.25, 24], [1.5, 31], [1.45, 35], [1.0, 36.4], [0, 36.7]].map(p => new T3.Vector2(...p)), 22), new T3.MeshStandardMaterial({ color: '#a8743f', roughness: .45 })); bat.castShadow = true; bat.position.set(-272, .2, 11.5); bat.rotation.set(.14, 0, 0); R.g.add(bat); R.add({ x: -272, z: 12, r: 1.2 });
      { const g = []; const b0 = boxG(50, 15, 22, -222, 7.5, 23.5); R.g.add(mesh(b0, wall('brick', '#ffb9a0', 14, 5))); R.add({ x: -222, z: 23.5, hx: 25, hz: 11, top: 15.5 }); const b1 = bld(-258, 27, 22, 20, 17, 0); neon('SLUGGER MUSEUM', '#ff5a3c', -222, 9.5, 12.3, Math.PI, 16); }
      if (wet) { wet.cross = X; const at = []; for (let x = -520; x <= 520; x += 40) if (!X.some(q => Math.abs(q - x) < 9)) at.push(x); wet.dress(R, fronts, signs, at); }
      // Ohio River bridges
      const iron = M('#6e7f86', .6, .4); for (const [bx, big] of [[-420, 0], [330, 1]]) { const G = []; G.push(boxG(9, 1, 460, bx, 9, -330)); for (let s = 0; s < 3; s++) { const z0 = -120 - s * 140; for (const sx of [-4.5, 4.5]) for (let i = 0; i < 14; i++) { const t = i / 14, t2 = (i + 1) / 14, y = t => 10 + Math.sin(t * Math.PI) * 20, dz = 140 / 14, dy = y(t2) - y(t), L = Math.hypot(dz, dy); G.push(boxG(.6, .6, L, bx + sx, (y(t) + y(t2)) / 2, z0 - (t + t2) * 70, Math.atan2(dy, dz))); if (i) G.push(boxG(.35, y(t) - 9, .35, bx + sx, (y(t) + 9) / 2, z0 - t * 140)); } G.push(boxG(11, 20, 4, bx, -1, z0)); } R.g.add(mesh(mergeGeos(G), iron)); }
      const stp = new T3.Group(); { const b = mesh(mergeGeos([tint(boxG(9, 2, 34, 0, .6, 0), '#e9e4d8'), tint(boxG(8, 2.6, 28, 0, 3, 0), '#f6f2e8'), tint(boxG(7, 2.4, 20, 0, 5.6, 1), '#f6f2e8'), tint(boxG(3, 2, 3, 0, 7.8, 6), '#f6f2e8'), tint(cylG(.5, .5, 5, 10, -2, 9, 4), '#222'), tint(cylG(.5, .5, 5, 10, 2, 9, 4), '#222'), tint(xf(new T3.CylinderGeometry(3, 3, 7, 14), 0, 1.6, -18.5, 0, 0, Math.PI / 2), '#a3271f'), tint(boxG(8.2, .25, 29, 0, 4.4, 0), '#a3271f')]), new T3.MeshLambertMaterial({ vertexColors: true })); stp.add(b); R.g.add(stp); R.tick.push((dt, t) => { stp.position.set(((t * 4 + 200) % 1200) - 600, -5.2, -230); stp.rotation.y = Math.PI / 2; }); }
      // street lamps, trees, park
      const lampM = new T3.MeshBasicMaterial({ color: '#8f8a80' }), poles = [], bulbs = []; R.lampMat = lampM; for (const z of [0, 95, 190]) for (let x = -520; x <= 520; x += 40) for (const s of [-1, 1]) { if (X.some(q => Math.abs(q - x) < 9)) continue; const zz = z + s * 8.2; poles.push(cylG(.07, .11, 4.6, 6, x, 2.3, zz), boxG(.4, .08, .4, x, 4.6, zz)); bulbs.push(sphG(.24, x, 4.85, zz, 1, 1.2, 1, 8, 4)); lamp(R, x, 4.6, zz, '#ffc98a', 26, 15); R.add({ x, z: zz, r: .16 }); } R.g.add(mesh(mergeGeos(poles), M('#1e2422', .6, .4)), new T3.Mesh(mergeGeos(bulbs), lampM));
      const gl = []; for (const z of [0, 95, 190]) for (let x = -520; x <= 520; x += 40) if (!X.some(q => Math.abs(q - x) < 9)) gl.push(new T3.PlaneGeometry(26, 26).rotateX(-Math.PI / 2).translate(x, .32, z)); const glm = new T3.MeshBasicMaterial({ map: TEX.puff, color: '#ff9a44', transparent: true, opacity: 0, depthWrite: false, blending: T3.AdditiveBlending }); R.g.add(R.streetGlow = new T3.Mesh(mergeGeos(gl), glm)); R.tick.push(() => { glm.opacity = Sky.night * .16; glm.visible = !R.washM && Sky.night > .02; lampM.color.setRGB(lerp(.3, 1.3, Sky.night), lerp(.28, .95, Sky.night), lerp(.25, .55, Sky.night)); });
      const gr = ['#5f8038', '#6f8c3c', '#4f7434']; for (const z of [0, 95, 190]) for (let x = -500; x <= 500; x += 40) for (const s of [-1, 1]) if (!X.some(q => Math.abs(q - x - 20) < 11) && r() < .55 && !stops.some(q => Math.abs(q[1] - x - 20) < 9)) R.tree('bare', x + 20, z + s * 8.6, .5 + r() * .12, gr[r() * 3 | 0]);
      R.forest({ count: 700, z0: 225, z1: 590, gap: 4, test: (x, z) => z < 248 && X.some(q => q !== 80 && Math.abs(q - x) < 17) ? 0 : .6, pick: q => [q() < .2 ? 'pine' : 'bare', .8 + q() * .6, '#35523a'] }); R.forest({ count: 240, z0: -118, z1: -40, x0: -180, x1: 240, gap: 4, test: (x, z) => z < -46 && R.gh(x, z) > -2 && !X.some(q => q !== -190 && q !== 250 && Math.abs(q - x) < 16 && z > -58) ? .45 : 0, pick: q => ['bare', .6 + q() * .4, '#fff'] }); R.forest({ count: 380, z0: -118, z1: -46, gap: .5, test: () => 1, pick: q => ['grass', .7 + q() * .5, '#c2b28e'] });
      R.sign(['BOURBON TRAIL', '6 stops'], -66, -9.2, 0, { sw: 3.6, sh: 1.8, bg: '#4a2412', fg: '#ffd98a', border: '#ffd98a' }); R.gantry(['INTERSTATE 64 WEST', 'Yosemite'], -9, 0, 'yosemite'); R.gantry(['INTERSTATE 71 NORTH', 'Lake Harmony'], 6, 0, 'harmony'); R.gantry(['INTERSTATE 65 SOUTH', 'Yosemite'], -8, 11, 'yosemite');
      R.streetLights = []; for (const z of [0, 95, 190]) for (let x = -520; x <= 520; x += 40) if (!X.some(q => Math.abs(q - x) < 9)) for (const s of [-7.4, 7.4]) R.streetLights.push([x, R.gh(x, z) + 4.9, z + s]);
      if (window.Fly) Fly.city(R); else { R.backdrop = [['#98a1ab', 34, 800], ['#a9b4c2', 60, 1100]]; hills(R); }
    }
  });
}

// ================= Yosemite =================
function yosemite() {
  const river = x => Math.sin(x * .013) * 20 + Math.sin(x * .031) * 7;
  const wall = (x, z) => { const s = z < 0 ? -1 : 1, base = 196 + fbm(x * .008 + s * 9, 4, 3) * 60 - smooth(300, 640, x) * 60 - smooth(-330, -560, x) * 95, d = Math.abs(z) - base; return d; };
  return new Region({
    size: 1500, n: 300, seed: 37, waterY: -1.6, waterCol: '#2a5a55', name: 'Yosemite', traffic: [{ road: 0, n: 7, v: 11, oneway: 1, lane: -1.8 }],
    spots: [{ id: 'tunnel', name: 'Tunnel View', x: -560, z: 58 }, { id: 'elcap', name: 'El Capitan Meadow', x: -150, z: -108 }, { id: 'bridal', name: 'Bridalveil Fall', x: -235, z: 128 }, { id: 'half', name: 'Half Dome view', x: 330, z: 40 }],
    natural(x, z) {
      let y = 1.5 + fbm(x * .012, z * .012, 3) * 4; const d = wall(x, z); const tal = smooth(-46, 30, d) * 34, cl = Math.pow(smooth(8, 62, d), .75); const hgt = 170 + fbm(x * .006 + 2, z * .006, 4) * 130; y += tal + cl * hgt + Math.max(0, d - 60) * .12 + cl * (noise(x * .05, z * .05) * 26 + noise(x * .13, z * .13) * 9);
      const rx = Math.abs(x - 20) < 345 ? 1 : 0, rd = Math.abs(z - river(x)); if (rx) y = lerp(y, -4.2, smooth(17, 7, rd) * smooth(345, 300, Math.abs(x - 20)));
      const a = smooth(-430, -540, x); y = lerp(y, Math.max(y, 34), a * smooth(150, 90, Math.abs(z - 58)) * smooth(-90, -20, z)); y = pad(y, x, z, -560, 58, 20, 36, 30); y = pad(y, x, z, -150, -106, 18, 2.4, 22); y = pad(y, x, z, -235, 126, 15, 4, 20); y = pad(y, x, z, 330, 40, 16, 3, 20);
      return y;
    },
    roads: [{ pts: [[-330, 64], [-240, 102], [-120, 96], [0, 88], [130, 98], [260, 84], [356, 40], [366, -20], [300, -78], [170, -92], [40, -86], [-90, -88], [-210, -92], [-310, -52], [-356, 10]], closed: 1, w: 8.5 }, { pts: [[-340, 52], [-400, 78], [-455, 100], [-505, 92], [-545, 62], [-620, 58], [-700, 60]], w: 8.5, smooth: 9 }, { pts: [[-150, -90], [-150, -104]], w: 14, tex: 'drive' }, { pts: [[-236, 101], [-235, 124]], w: 12, tex: 'drive' }, { pts: [[358, 38], [332, 40]], w: 12, tex: 'drive' }],
    color(c, x, z, y, ny, d) { const n = fbm(x * .03, z * .03, 3), w = wall(x, z); setC(c, '#e2e9f3'); mixC(c, '#f4f8fe', smooth(.45, .62, n)); mixC(c, '#b7aa88', smooth(.36, .24, n) * .6); mixC(c, '#cdd2da', smooth(3, .5, d) * .7); mixC(c, '#cbb98f', smooth(-.2, -1.8, y)); const rock = Math.max(smooth(.8, .62, ny), smooth(30, 60, w) * .6); mixC(c, '#a9a499', rock); if (rock > .3) { const st = fbm(x * .11, z * .11, 3); mixC(c, '#6d6a68', smooth(.5, .72, st) * .75); mixC(c, '#d2c8b6', smooth(.45, .25, st) * .6); mixC(c, '#eef3fb', smooth(.72, .88, ny)); } },
    build(R) {
      const gran = new T3.MeshLambertMaterial({ map: TEX.grain, vertexColors: true, side: T3.DoubleSide });
      const shade = (g, base = '#b3aca0') => { const p = g.attributes.position, c = new Float32Array(p.count * 3), k = new T3.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), s = fbm((x + z) * .09, y * .012, 4), t = fbm(x * .02 + 8, y * .02 + z * .02, 3); setC(k, base); mixC(k, '#6f6b69', smooth(.52, .7, s) * .8); mixC(k, '#ded3bf', smooth(.45, .28, s) * .75); mixC(k, '#c3a988', smooth(.55, .7, t) * .5); if (g.attributes.normal && Math.abs(g.attributes.normal.getY(i)) > .5) mixC(k, '#f1f5fc', smooth(.5, .72, Math.abs(g.attributes.normal.getY(i)) + (s - .5) * .5)); c.set([k.r * 1.25, k.g * 1.25, k.b * 1.25], i * 3); } g.setAttribute('color', new T3.BufferAttribute(c, 3)); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (p.getX(i) + p.getZ(i)) / 24, p.getY(i) / 60); return g; };
      // El Capitan: two sheer faces meeting at the Nose, north side of the valley
      const cap = shade(surfGeo(96, 46, (u, v) => { const a = lerp(-2.15, 2.15, u), nose = Math.exp(-((a / .5) ** 2)), t = Math.min(1, v / .8), top = v > .8 ? (v - .8) / .2 : 0; const r = (138 + nose * 38) * (1 - .1 * t * t) * (1 - top * .96); const n = (fbm(u * 26, v * 6, 4) - .5) * 13 * (1 - top * .5); const h = 300 + Math.sin(a * 1.3) * 16 + fbm(u * 6, 2, 2) * 14; return [-205 + Math.sin(a) * (r + n) * 1.25, -4 + h * t + top * 34 + (top ? fbm(u * 9, v * 9, 3) * 12 : 0), -345 + Math.cos(a) * (r + n) * .78]; }), '#c4bbab'); R.g.add(mesh(cap, gran, false));
      // Half Dome: round back, sheer north-west face
      const hd = new T3.SphereGeometry(1, 64, 48), hp = hd.attributes.position, nrm = new T3.Vector3(-.62, .1, -.78).normalize(), v = new T3.Vector3(); for (let i = 0; i < hp.count; i++) { v.fromBufferAttribute(hp, i); const y = v.y; if (y < 0) { const w = Math.min(9, 1 / Math.sqrt(Math.max(.012, 1 - y * y))) * (1 - y * .35); v.x *= w; v.z *= w; v.y = y * 1.4; } const d = v.dot(nrm) - .22; if (d > 0) v.addScaledVector(nrm, -d * .96); const n = 1 + (fbm(v.x * 5 + 9, v.y * 3 + v.z * 5, 4) - .5) * .09; hp.setXYZ(i, v.x * 120 * n, v.y * 175 * n, v.z * 120 * n); } hd.computeVertexNormals(); hd.translate(655, 205, 95); R.g.add(mesh(shade(hd, '#aaa59d'), gran, false));
      const spire = (x, z, h, w, sd) => { const g = surfGeo(34, 16, (u, t) => { const a = -u * TAU, r = w * (1 - Math.pow(t, 2.2)) * (.8 + fbm(Math.cos(a) * 2 + sd, Math.sin(a) * 2 + t * 4, 3) * .5); return [x + Math.cos(a) * r, -6 + h * t, z + Math.sin(a) * r]; }); R.g.add(mesh(shade(g), gran, false)); }; spire(-300, 262, 255, 62, 3); spire(-215, 285, 235, 56, 9); spire(-125, 275, 210, 50, 14); spire(150, 262, 285, 46, 5); spire(420, -250, 290, 95, 21); spire(520, -190, 240, 80, 27);
      // waterfalls
      const wt = canvasTex(64, 256, (g, w, h) => { const r = rng(2); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(255,255,255,${.12 + r() * .4})`; g.fillRect(r() * w, r() * h, 1 + r() * 4, 30 + r() * 90); } }, { repeat: true }); wt.repeat.set(1, 3);
      const wf = new T3.MeshBasicMaterial({ map: wt, transparent: true, depthWrite: false, side: T3.DoubleSide, color: '#f3f8ff', opacity: .9 }); const fall = (x, z, h, w, y0, a) => { const g = surfGeo(3, 14, (u, t) => [(u - .5) * w * lerp(1.7, .7, t), y0 + h * t, 6 * Math.pow(1 - t, .5) + Math.cos((u - .5) * 3) * 1.5]).rotateY(a).translate(x, 0, z); const m = new T3.Mesh(g, wf); m.renderOrder = 2; R.g.add(m); }; R.tick.push((dt, t) => { wt.offset.y = t * .55; wf.color.setScalar(lerp(1, .3, Sky.night)); });
      { const cx = -262, cz = 196; const g = shade(surfGeo(30, 14, (u, t) => { const a = lerp(-1.5, 1.5, u); return [cx + Math.sin(a) * (44 + fbm(u * 9, t * 5, 3) * 12), -3 + t * 172, cz + 34 - Math.cos(a) * (34 + fbm(u * 8 + 4, t * 7, 3) * 9) * (1 - t * .12)]; })); R.g.add(mesh(g, gran, false)); fall(cx, cz - 9, 160, 8, 3, Math.PI); R.mist = [{ x: cx, y: 7, z: cz - 14 }]; }
      { const g = shade(surfGeo(34, 14, (u, t) => { const a = lerp(-1.5, 1.5, u); return [190 + Math.sin(a) * (80 + fbm(u * 9 + 7, t * 5, 3) * 18), -3 + t * 262, -232 + Math.cos(a) * (44 + fbm(u * 8, t * 6, 3) * 12) * (1 - t * .2)]; })); R.g.add(mesh(g, gran, false)); fall(190, -178, 245, 11, 4, 0); R.mist.push({ x: 190, y: 8, z: -172 }); }
      R.tick.push(dt => { if (Math.random() < dt * 14) { const m = R.mist[Math.random() * 2 | 0]; FX.emit(m.x + (Math.random() - .5) * 14, m.y, m.z + (Math.random() - .5) * 8, (Math.random() - .5) * 3, 1 + Math.random() * 2, (Math.random() - .5) * 3, 6, 4, 2.6, .28, [1, 1, 1]); } });
      const park = { bg: '#5a3a22', fg: '#f6e3b0', border: '#f6e3b0', post: '#4a3020' }; R.sign(['TUNNEL VIEW'], -548, 74, -1.9, { ...park, sw: 3.4, sh: 1 }); R.sign(['EL CAPITAN', 'MEADOW'], -128, -102, 0, { ...park, sw: 3, sh: 1.5 }); R.sign(['BRIDALVEIL FALL'], -216, 114, 2.6, { ...park, sw: 3.4, sh: 1 }); R.sign(['HALF DOME VIEW'], 336, 60, 2.6, { ...park, sw: 3.4, sh: 1 }); R.sign(['YOSEMITE', 'NATIONAL PARK'], -398, 92, -1.3, { ...park, sw: 4.6, sh: 2.2 });
      { const g = []; for (let i = 0; i < 12; i++) { const bx = -541 + (i > 5 ? 1.5 : 0), bz = 34 + i * 1.75; g.push(sphG(.75, bx, R.gh(bx, bz) + .3, bz, 1, .8, 1.1, 8, 6)); } R.g.add(mesh(mergeGeos(g), M('#8f8a80', .95))); R.add({ x: -541, z: 44, hx: .8, hz: 10 }); }
      const ev = ['#2f4a2b', '#38552f', '#29432b', '#456238']; const open = (x, z) => { const w = wall(x, z); if (w > 38) return 0; if (Math.abs(z - river(x)) < 20 && Math.abs(x) < 360) return 0; if (x < -420) return Math.hypot(x + 560, z - 58) < 42 || (x > -575 && Math.abs(z - 58) < 60 && x < -470) ? 0 : .6; for (const q of [[-150, -106, 27], [-235, 126, 20], [330, 40, 24]]) if (Math.hypot(x - q[0], z - q[1]) < q[2]) return 0; const mead = fbm(x * .012 + 4, z * .012 + 7, 2); return mead > .52 && w < -50 ? .03 : .75; };
      R.forest({ count: 3600, x0: -740, x1: 560, z0: -300, z1: 300, gap: 4, test: open, pick: q => q() < .55 ? ['tall', .75 + q() * .6, ev[q() * 4 | 0]] : q() < .8 ? ['pine', .8 + q() * .8, ev[q() * 4 | 0]] : ['bare', .6 + q() * .4, '#fff'] }); R.forest({ count: 1200, x0: -340, x1: 370, z0: -140, z1: 140, gap: .5, test: (x, z) => Math.abs(z - river(x)) > 13 ? 1 : 0, pick: q => ['grass', .7 + q() * .8, ['#b8a87c', '#a89a70', '#cdbf98'][q() * 3 | 0]] });
      R.gantry(['HIGHWAY 41', 'Lake Harmony'], -9, 1, 'harmony');
      for (let i = 0; i < 26; i++) { const x = lerp(-320, 340, R.R()), z = (R.R() < .5 ? -1 : 1) * lerp(112, 168, R.R()), s = 1 + R.R() * 2.6; if (R.onRoad(x, z) < 5) continue; const g = new T3.IcosahedronGeometry(s, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const k = .8 + hash2(Math.round(p.getX(j) * 9), Math.round(p.getY(j) * 9 + p.getZ(j) * 5)) * .35; p.setXYZ(j, p.getX(j) * k, p.getY(j) * k * .75, p.getZ(j) * k); } g.computeVertexNormals(); R.put(mesh(g, M('#a39d92', .95)), x, z, R.R() * 6, s * .25); R.add({ x, z, r: s * .85 }); }
      // a bear, minding its own business until somebody opens the smoker
      const bear = new T3.Group(), fur = M('#4a3020', .95); bear.add(mesh(mergeGeos([sphG(.5, 0, .85, 0, .9, .95, 1.6), sphG(.27, 0, 1.12, .95), sphG(.12, 0, 1.03, 1.2, 1, .85, 1.2), sphG(.08, .18, 1.36, .88), sphG(.08, -.18, 1.36, .88), ...[[.26, .5], [-.26, .5], [.26, -.5], [-.26, -.5]].map(([x, z]) => cylG(.14, .12, .8, 8, x, .4, z))]), fur)); R.put(bear, -120, -128, 1); R.bear = bear;
      R.backdrop = [['#b4bcc8', 330, 1100]]; hills(R);
    }
  });
}
const REGIONS = { harmony: { make: lakeHarmony, name: 'Lake Harmony', state: 'Pennsylvania', spawn: [-321, -196, 2.6], hour: 18.6, fog: [70, 860], xy: [80.5, 37] }, louisville: { make: louisville, extra: ['js/street.js', 'js/fly.js'], name: 'Louisville', state: 'Kentucky', spawn: [-90, 3.2, Math.PI / 2], hour: 18.7, fog: [70, 760], xy: [66.5, 50] }, yosemite: { make: yosemite, name: 'Yosemite', state: 'California', spawn: [-572, 57, Math.PI / 2], hour: 13.5, fog: [130, 1500], xy: [9.5, 47] } };
