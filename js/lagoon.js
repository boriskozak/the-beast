// The drop: a river that runs off the edge of the hills, a lagoon at the foot of the falls with a wreck on the bottom,
// a strip of beach with the sea behind it, and a road back up. Loaded only when somebody goes there. Built from the jungle's parts.
{
const { lay, plants, leafSheet, soil, ruts, rockGeo, grow, cascade, gate, Spray, Shafts, Birds, FAN, PUFF, FOAM, MIST, every, wake, boil, flurry, snowless } = window.Wild;
const SIZE = 600, N = 240, UP = 20, W = 7, LIP = 111, LOW = -8.4;
const RUN = [[250, 12], [222, -8], [188, 6], [156, -5], [130, 0], [108, 0], [80, 0], [40, -2], [0, 2], [-40, 0], [-80, 5], [-104, 26], [-104, 62]];
const CLIMB = [[-104, 62], [-86, 98], [-34, 118], [30, 126], [90, 129], [150, 120], [204, 96], [240, 60], [250, 12]];
const IN = [[289, 16], [270, 15], [250, 12]], SHORE = [[-104, 26], [-113, -20], [-112, -64], [-108, -104]];
const line = (pts, n) => new T3.CatmullRomCurve3(pts.map(p => new T3.Vector3(p[0], 0, p[1])), false, 'centripetal').getSpacedPoints(n);
const MID = line([[292, 15], ...RUN.slice(0, 6)], 80), toRiver = (x, z) => { let m = 1e9; for (const p of MID) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m) - W - (noise(x * .05 + 9, z * .05) - .4) * 3; };
// how far outside the bowl a point is: under 0 is water, and the wall stands at 0
const bowl = (x, z) => ((x > 28 ? Math.hypot((x - 28) / 84, z / 76) : Math.abs(z) / 76) - 1) * 78 + (noise(x * .05 + 2, z * .05) - .5) * 10 * smooth(8, 20, Math.abs(z));
const sand = (x, z) => { const q = x + (noise(z * .021, 3) - .5) * 18 * smooth(6, 40, Math.abs(z)); return q > -70 ? Math.max(LOW, -(q + 70) * .072) : q > -132 ? 1.9 * smooth(-70, -98, q) : Math.max(-14, 1.9 - (-132 - q) * .1); };
function land(x, z) {
  const b = bowl(x, z), e = x > LIP - 20 ? toRiver(x, z) : 99, far = Math.max(Math.abs(x), Math.abs(z)), low = sand(x, z);
  let hill = 2.4 + 18.8 * clamp((x + 88) / 180, 0, 1) + smooth(6, 60, b) * noise(x * .018 + 7, z * .018) * 12 + smooth(0, 8, b) * (noise(x * .13, z * .13) - .5) * 1.6 + smooth(215, 300, far) * 24 * smooth(-150, -60, x);
  if (x > LIP - 20) hill = Math.max(hill, lerp(UP - .1, Math.max(hill, UP + 1.6), smooth(0, 9, e))); if (e < 0 && x > LIP - 20) hill = lerp(UP - .5 - noise(x * .2, z * .2) * .12, UP - .1, smooth(-2.4, 0, e));
  hill = lerp(low, hill, smooth(-82, -30, x)) + smooth(120, 215, Math.abs(z)) * 24 * smooth(-165, -120, x) * smooth(20, -60, x);
  const wall = lerp(30, 2.2, smooth(-30, 45, x)), floor = low + (noise(x * .11, z * .11) - .5) * .7 * smooth(-1, -4, low);
  return lerp(floor, hill, x < -60 ? smooth(-60, -82, x) * (1 - smooth(0, wall, b)) + smooth(0, wall, b) : smooth(0, wall, b));
}

class Lagoon extends Region {
  heights() {
    super.heights(); const { n, half, cell } = this, M = n + 1, H = this.H, D = this.D, E = new Float32Array(M * M); D.fill(99); H.set(this.def.raw); R0 = this;
    const C = this.roads[1], L = C.S.length - 1; C.S.forEach((s, i) => { s.h = lerp(1.5, UP - .15, smooth(0, .06, i / L) * .02 + .98 * i / L); }); this.roads[2].S.forEach(s => { s.h = UP - .1; });
    for (const r of this.roads.slice(1)) { const G = r === C ? 22 : 12; r.S.forEach((s, k) => { const a = r.S[Math.max(0, k - 1)], b = r.S[Math.min(r.S.length - 1, k + 1)], l = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, up = (b.h - a.h) / l; for (let j = Math.max(0, Math.ceil((s.z - G + half) / cell)); j <= Math.min(n, (s.z + G + half) / cell); j++) for (let i = Math.max(0, Math.ceil((s.x - G + half) / cell)); i <= Math.min(n, (s.x + G + half) / cell); i++) { const q = j * M + i, x = i * cell - half - s.x, z = j * cell - half - s.z, d = Math.hypot(x, z) - r.hw; if (d < D[q]) { D[q] = d; E[q] = s.h + clamp(x * tx + z * tz, -2, 2) * up; } } }); }
    for (let q = 0; q < M * M; q++) if (D[q] < 20) { const x = q % M * cell - half, z = (q / M | 0) * cell - half, e = x > LIP - 5 ? toRiver(x, z) : 99; if (e > -1) H[q] = lerp(E[q], H[q], Math.max(smooth(1.5, 20, D[q]), smooth(2, -1, e))); }
  }
  at(A, x, z) { const { n, half, cell } = this; return A[clamp(Math.round((z + half) / cell), 0, n) * (n + 1) + clamp(Math.round((x + half) / cell), 0, n)]; }
  terrain() { super.terrain(); const m = new T3.MeshLambertMaterial({ vertexColors: true, map: grains() }); for (const o of this.g.children) if (o.material === this.groundMat) o.material = m; this.groundMat = m; }
  roadMeshes() { const all = this.roads, n = this.g.children.length; this.roads = all.slice(1); super.roadMeshes(); this.roads = all; const m = new T3.MeshLambertMaterial({ map: ruts(), transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); for (const o of this.g.children.slice(n)) { o.material = m; o.renderOrder = -3; } }
  // the wall behind the falls stops a van that is below it and lets one go over the top
  hit(x, z, r) { const h = super.hit(x, z, r); if (h || x < 84 || Math.abs(z) > 14 || G.onFoot || G.van.y > UP - 5) return h; const p = x + r - LIP + 2; return p > 0 && x < LIP + 12 ? [-1, 0, Math.min(p, .6), { hx: 0 }] : null; }
  under() { return G.van.y < -1.9 && G.van.x > -80; }
  enter() { Weather.lock = 0; Weather.k = Weather.to = 0; this.g.traverse(o => { if (!o.__own) o.__own = 16; }); flurry(false); snowless(true); ears(1); }
  leave() { Weather.lock = null; flurry(true); snowless(false); ears(0); }
}
let R0 = null;
const grains = () => canvasTex(512, 512, (g, w, h) => { const r = rng(12); g.fillStyle = '#d2cfc6'; g.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { const v = 120 + r() * 135 | 0; g.fillStyle = `rgba(${v},${v - 4},${v - 12},.35)`; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } g.lineWidth = 3; for (let k = 0; k < 150; k++) { const x = r() * w, y = r() * h, l = 20 + r() * 50, v = r() < .5 ? 90 : 245; g.strokeStyle = `rgba(${v},${v - 6},${v - 20},.1)`; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + 5 - r() * 10, x + l, y); g.stroke(); } }, { repeat: 1, aniso: 8 });
// under water everything sounds far away: one filter between the game's sound and the speaker
let ear = null; const ears = on => { const c = Snd.ctx; if (!c || !Snd.comp) return; if (!ear) { ear = c.createBiquadFilter(); ear.type = 'lowpass'; ear.frequency.value = 20000; ear.connect(Snd.comp); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = Snd.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = .35; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(Snd.out); s.start(); ear.fall = g; } Snd.out.disconnect(); Snd.out.connect(on ? ear : Snd.comp); if (!on) Snd.set(ear.fall.gain, 0, .1); };

function make() {
  const raw = [], C = ['#ffeec0', '#b79a66', '#45602a', '#31491f', '#54482b', '#6a6557', '#7fae9a'].map(c => new T3.Color(c));
  return new Lagoon({ size: SIZE, n: N, seed: 93, name: 'The drop', spots: [{ id: 'top', name: 'Above the falls', x: 268, z: 14 }, { id: 'beach', name: 'The beach', x: -106, z: 30 }], noRock: 1, noBerm: 1, summer: 1, waterY: 0, raw, waterCol: '#0e6d78', clear: .62, chop: .5, foam: .7, deep: 5, people: 0, dive: (x, z) => x > -72 && x < LIP + 3,
    natural: (x, z) => { const y = raw.length < (N + 1) * (N + 1) ? land(x, z) : 0; raw.push(y); return y; },
    roads: [{ pts: RUN, w: W * 2 }, { pts: CLIMB, w: 8 }, { pts: IN, w: 8 }, { pts: SHORE, w: 7.5, smooth: 5 }],
    color: (c, x, z, y, ny, d) => { const n = noise(x * .09, z * .09), k = noise(x * .31, z * .31), beach = smooth(3.4, 1.9, y) * smooth(-20, -60, x), up = x > LIP && y < UP + .1 && toRiver(x, z) < .5;
      if (up) { c.set('#7d7257').multiplyScalar(.8 + k * .5); return; } c.copy(C[2]).lerp(C[3], n).lerp(C[4], smooth(.55, .8, k) * .8); c.lerp(C[5], smooth(.74, .52, ny)); c.lerp(C[0], beach); if (y < 1) c.lerp(C[0], smooth(1.2, -.3, y) * smooth(.5, .7, ny)); c.lerp(C[1], smooth(.75, .1, y) * smooth(-.8, .05, y) * .8); if (y < -.5) { c.lerp(C[6], .25 * smooth(-1, -6, y)); c.multiplyScalar(.82 + k * .36); } else { c.lerp(C[4], (1 - smooth(0, 3, d + k)) * .7 * (1 - beach)); c.multiplyScalar(lerp(.74, 1.1, smooth(.42, .66, noise(x * .07 + 40, z * .07))) * lerp(1, 1.3, beach)); } },
    build
  });
}

function build(R) {
  R.mid = MID; const r = rng(17), K = plants(), leafM = foliage(new T3.MeshLambertMaterial({ map: leafSheet(), alphaTest: .45, side: T3.DoubleSide, vertexColors: true })), L = {}, put = (k, x, z, s, o = {}) => (L[k] ||= []).push({ x, z, y: o.y ?? R.gh(x, z) - .06, s, a: o.a ?? r() * TAU, tx: o.tx || 0, tz: o.tz || 0, c: o.c ?? .8 + r() * .35, sy: o.sy || 1 });
  const D = (x, z) => R.at(R.D, x, z), T = [], tree = (k, x, z, s, o, c = .7) => { if (T.some(t => Math.hypot(t[0] - x, t[1] - z) < 4.4)) return; T.push([x, z]); put(k, x, z, s, o); R.add({ x, z, r: c * s }); };
  // the river on top
  for (let i = 2; i < MID.length - 5; i++) for (const s of [-1, 1]) { const a = MID[i], b = MID[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / l * s, nz = (b.x - a.x) / l * s, q = W + 2.4 + r() * 4, x = a.x + nx * q, z = a.z + nz * q; if (D(x, z) < 2 || toRiver(x, z) < .8) continue; if (r() < .5 && x > 128) tree(r() < .6 ? 'tree' : 'tall', x, z, .8 + r() * .35, { tx: -nz * .18, tz: nx * .18 }); else if (r() < .5) tree('palm', x, z, .8 + r() * .5, { a: Math.atan2(nz, -nx), tx: -nz * .13, tz: nx * .13 }, .35); }
  // palms along the beach, leaning to the light
  for (let i = 0; i < 420; i++) { const z = (r() - .5) * 420, x = -90 - r() * 40, y = R.gh(x, z); if (noise(z * .045 + 3, 8) < .36 + r() * .12 || y < 1.1 || D(x, z) < 2.4 || Math.abs(z) < 12 && x > -100) continue; tree('palm', x, z, .85 + r() * .55, { a: (r() < .5 ? 0 : Math.PI) + (r() - .5), tz: (r() - .5) * .3 }, .35); }
  for (let i = 0; i < 900; i++) { const z = (r() - .5) * 420, x = -86 - r() * 42; if (R.gh(x, z) < 1.3 || D(x, z) < 1.6 || noise(z * .045 + 3, 8) < .4 || Math.abs(z) < 10) continue; put(r() < .5 ? 'bush' : r() < .6 ? 'fern' : 'banana', x, z, .6 + r() * .8); }
  for (let x = -130; x < 296; x += 3.1) for (let z = -236; z < 236; z += 3.1) {
    const px = x + r() * 3, pz = z + r() * 3, y = R.gh(px, pz), b = bowl(px, pz), d = D(px, pz), e = px > LIP - 20 ? toRiver(px, pz) : 99, n = R.at(R.H, px + 2.5, pz) - R.at(R.H, px - 2.5, pz), m = R.at(R.H, px, pz + 2.5) - R.at(R.H, px, pz - 2.5); if (y < 2.05 || d < .6 || e < .7 || Math.hypot(n, m) > 11) continue;
    const q = Math.min(d, e, Math.max(0, b)), v = r(), p = q < 4 ? .62 : q < 12 ? .42 : q < 30 ? .16 : .03; if (r() > p) continue; if (v < .44) put('fern', px, pz, .7 + r() * .75); else if (v < .82) put('bush', px, pz, .8 + r() * .9); else if (q > 1.4) put('banana', px, pz, .8 + r() * .6);
  }
  for (let x = -128; x < 296; x += 8.5) for (let z = -296; z < 296; z += 8.5) { const px = x + r() * 7, pz = z + r() * 7, y = R.gh(px, pz), b = bowl(px, pz), e = px > LIP - 20 ? toRiver(px, pz) : 99, q = Math.min(D(px, pz), e, b); if (y < 3.4 || q < 9 || px > 40 && px < 110 && pz > 70 && pz < 120 || r() < .14) continue; const k = r(); if (k < .1 && q > 12) tree(k < .05 ? 'tall' : 'tree', px, pz, .9 + r() * .4); else put('mass', px, pz, .85 + r() * .7 + smooth(40, 140, q) * .5, { c: .62 + r() * .45 }); }
  // green hanging over the rim
  for (let i = 0; i < 260; i++) { const a = -1.5 + r() * 3, s = Math.sin(a), x = 28 + Math.cos(a) * 84, z = s * 76; if (Math.abs(z) < 9) continue; const o = 1 + (r() * 3) / 80, X = 28 + (x - 28) * o, Z = z * o, y = R.gh(X, Z); if (y < 5) continue; if (r() < .5) put('vine', 28 + (x - 28) * .985, z * .985, 1.3 + r() * 1.3, { y: y + .3 }); else put(r() < .6 ? 'bush' : 'fern', X, Z, .9 + r() * .9); }
  rocks(R, r); isles(R, r); wreck(R, r); reef(R, r, put); lay(R, K, leafM, L); R.count = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.length]));
  gate(R, ['Jungle river', 'The dry way out'], 288, 16, -Math.PI / 2, 'jungle'); gate(R, ['Cartagena', 'Follow the beach'], -108, -100, 0, 'cartagena');
  life(R, r);
}
const lump = (R, G, m, L, far = 300) => { const o = new T3.Object3D(), c = new T3.Color(); G.forEach((g, k) => { const A = L.filter((_, i) => i % G.length === k); if (!A.length) return; const I = new T3.InstancedMesh(g, m, A.length); A.forEach((t, i) => { o.position.set(t.x, t.y, t.z); o.rotation.set(t.tx || 0, t.a, t.tz || 0); o.scale.set(t.s, t.s * (t.h || 1), t.s); o.updateMatrix(); I.setMatrixAt(i, o.matrix); if (t.c) I.setColorAt(i, c.set(t.c)); }); I.castShadow = I.receiveShadow = true; I.computeBoundingSphere(); const s = I.boundingSphere; R.g.add(I); R.lod.push({ I, x: s.center.x, z: s.center.z, r: s.radius, far }); }); };
function rocks(R, r) {
  const L = [], put = (x, z, s, y, hard) => { L.push({ x, z, y: y ?? R.gh(x, z) - s * .25, s, a: r() * TAU, h: .8 + r() * .5, tx: r() * .3 }); if (hard) R.add({ x, z, r: s * .8 }); };
  // at the foot of the wall, so nobody drives up it
  for (let i = 0; i < 44; i++) { const a = -1.72 + i / 43 * 3.44, x = 28 + Math.cos(a) * 81, z = Math.sin(a) * 73; if (Math.abs(z) < 12) continue; const s = 2.6 + r() * 2.6; put(x + (r() - .5) * 3, z + (r() - .5) * 3, s, -1 - r() * 5, 1); if (r() < .7) put(x + 2, z * 1.03, 2 + r() * 2.4, 2 + r() * 12); }
  for (const s of [-1, 1]) for (let x = 24; x > -46; x -= 6) { const b = 2.2 + r() * 2; put(x + r() * 3, s * (74 + r() * 4), b, R.gh(x, s * 74) - b * .2, 1); }
  for (const [x, z, s] of [[104, 11.5, 2.8], [104, -12, 3.2], [100, 16, 2], [113.5, 9.6, 1.5], [113.5, -9.8, 1.7]]) put(x, z, s, x > LIP ? undefined : -1.2, 1);
  for (let i = 4; i < MID.length - 3; i++) for (const s of [-1, 1]) { const a = MID[i], b = MID[i + 1], l = Math.hypot(b.x - a.x, b.z - a.z), q = W - .4 + r() * 2.4, k = .2 + Math.pow(r(), 2.2) * 1.1; if (D(R, a.x, a.z) < 2) continue; put(a.x - (b.z - a.z) / l * s * q, a.z + (b.x - a.x) / l * s * q, k, undefined, k > .8); }
  for (let i = 0; i < 70; i++) { const x = -50 + r() * 150, z = (r() < .5 ? -1 : 1) * (11 + r() * 56), s = .5 + Math.pow(r(), 2) * 2.8; if (bowl(x, z) > -5) continue; put(x, z, s, undefined, s > 1); }
  for (let i = 0; i < 26; i++) { const z = (r() - .5) * 420; if (Math.abs(z) < 24) continue; put(-146 - r() * 12, z, .7 + r() * 2, undefined, 1); }
  lump(R, [rockGeo(3), rockGeo(8)], new T3.MeshLambertMaterial({ vertexColors: true, map: soil() }), L);
}
const D = (R, x, z) => R.at(R.D, x, z);
// steep green islands out at sea, something to fly toward
function isles(R, r) {
  const A = new T3.Color('#8d8676'), B = new T3.Color('#4f8a2a'), P = []; for (const [x, z, w, h] of [[-262, -58, 24, 62], [-300, -26, 15, 30], [-286, 66, 30, 74], [-330, 104, 20, 40], [-345, 10, 34, 52], [-250, 150, 20, 44], [-262, -170, 26, 56]]) {
    const o = r() * 90, g = new T3.CylinderGeometry(1, 1, 1, 26, 14, false).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i) + .5, Z = p.getZ(i), q = Math.hypot(X, Z) > .01 ? 1 : 0, f = (q ? Math.pow(Math.max(0, 1 - Math.pow(Y, 2.1)), .62) * (1 + .1 * Math.sin(Y * 11 + o)) : 0) * w * (.72 + .62 * noise(X * 1.7 + o, Z * 1.7 + Y * .5) + .2 * noise(X * 6 + o, Z * 6 + Y * 5)), top = h * Y * (.78 + .4 * noise(X * 1.2 * (1 - Y) + o + 5, Z * 1.2 * (1 - Y))); p.setXYZ(i, x + X * f, top - 3, z + Z * f); }
    g.computeVertexNormals(); const n = g.attributes.normal; P.push(grow(g, (c, X, Y, Z, i) => c.copy(A).multiplyScalar(.6 + noise((X + Z) * .22, Y * .1) * .7).lerp(B, smooth(.2, .5, noise(X * .13 + o, Y * .09 + Z * .13) * .75 + Y / h * .42)).multiplyScalar(lerp(.55, 1, smooth(-3, 6, Y))))); }
  const m = new T3.Mesh(mergeGeos(P), new T3.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = false; R.g.add(m);
}
// an old wooden ship on the bottom, broken open: the way through goes between its ribs
function wreck(R, r) {
  const X = 26, P = [], wood = c => g => grow(g, (q, x, y, z) => q.set(c).multiplyScalar(.5 + noise(x * 1.7 + z, y * 1.3) * .8).lerp(MOSS, smooth(.5, .8, noise(x * .6, z * .6 + y * .4)) * .6)), old = wood('#6b4f34'), pale = wood('#8a6c48'), base = R.gh(X, 0);
  for (let i = 0; i < 9; i++) { const x = -13 + i * 3.3, w = 5.6 * Math.sqrt(1 - Math.pow((i - 4.4) / 7.4, 2)) + .6, h = 5.4 + Math.sin(i * 1.3) * .5; for (const s of [-1, 1]) { const top = i === 2 && s > 0 || i === 6 && s < 0 ? .46 : i === 4 ? .72 : 1, n = 9, pts = []; for (let k = 0; k <= n; k++) { const t = k / n * top, a = t * 2.05; pts.push(new T3.Vector3(x, .1 + h * (1 - Math.cos(a)) * .68 - .5, s * w * (.52 + Math.sin(a) * .55))); } P.push(old(new T3.TubeGeometry(new T3.CatmullRomCurve3(pts), 12, .24 - i % 2 * .04, 5).toNonIndexed())); R.add({ x: X + x, z: s * w * .95, r: .8 }); } }
  for (const [y, k] of [[.9, 1.02], [1.5, 1.08], [2.15, 1.1], [3.6, 1.06]]) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { if (r() < .22) continue; const x0 = -14.5 + i * 7.1, l = 5.5 + r() * 2.6, z = s * (5.6 * Math.sqrt(1 - Math.pow((x0 + l / 2 + 1.3) / 24, 2)) + .5) * k; P.push(pale(boxG(l, .5, .12, x0 + l / 2, y + (r() - .5) * .2, z, 0, s * (x0 + l / 2) * .012, (r() - .5) * .06).toNonIndexed())); }
  P.push(old(cylG(.3, .42, 17, 8, -4, 2.2, -12.5, .12, .5, 1.36).toNonIndexed()), old(cylG(.12, .16, 7, 6, -9, 3.1, -13.5, 1.3, .2, 0).toNonIndexed()), old(boxG(3, 2.2, 3.4, 15.8, .7, 7.6, .2, .7, .12).toNonIndexed()));
  for (let i = 0; i < 7; i++) P.push(pale(cylG(.42, .42, 1, 10, -16 - r() * 6, .25, (i % 2 ? 1 : -1) * (5.5 + r() * 4), r() * 3, r() * 3, 1.4).toNonIndexed()));
  const m = mesh(mergeGeos(P), new T3.MeshLambertMaterial({ vertexColors: true })); m.position.set(X, base, 0); m.rotation.z = .06; m.receiveShadow = true; R.g.add(m); R.wreck = X;
}
const MOSS = new T3.Color('#5f7a4a');
// coral and weed on the floor, away from the way through
function reef(R, r, put) {
  const white = g => grow(g, (c, x, y) => c.setScalar(.45 + .55 * smooth(0, 1.1, y))), br = q => { const P = []; for (let i = 0; i < 13; i++) { const a = i * 2.4, l = .5 + q() * .9, t = .25 + q() * .6; P.push(cylG(.05, .09, l, 5, Math.sin(a) * t * l * .5, l * .45 + (i > 6 ? .35 : 0), Math.cos(a) * t * l * .5, Math.cos(a) * t, 0, -Math.sin(a) * t)); } return white(mergeGeos(P)); }, tu = q => { const P = []; for (let i = 0; i < 8; i++) { const a = i * 2.4, d = .12 * i * .8, h = .5 + q() * .8; P.push(cylG(.15, .1, h, 7, Math.sin(a) * d, h / 2, Math.cos(a) * d, Math.cos(a) * .2, 0, -Math.sin(a) * .2)); } return white(mergeGeos(P)); }, fan = q => { const P = []; for (let i = 0; i < 11; i++) { const a = (i / 10 - .5) * 2.1, l = 1.5 - Math.abs(a) * .35 + q() * .2; P.push(boxG(.06, l, .04, Math.sin(a) * l * .5, Math.cos(a) * l * .5, 0, 0, 0, -a)); } for (const k of [.55, .85, 1.15]) for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 1.9; P.push(boxG(k * .24, .05, .03, Math.sin(a) * k, Math.cos(a) * k, 0, 0, 0, -a)); } return white(mergeGeos(P)); }, dome = () => white(sphG(.8, 0, .1, 0, 1, .7, 1, 12, 8));
  const cols = ['#ff7a5c', '#ffb347', '#e0559a', '#9a6bd8', '#f2e2b0', '#4fc3b8', '#ff5d6c'], L = []; let t = 0;
  while (L.length < 210 && t++ < 4000) { const a = r() * TAU, f = r() < .6, cx = f ? R.wreckAt ?? 26 : -30 + r() * 120, d = f ? 9 + r() * 16 : 0, x = f ? cx + Math.cos(a) * d * 1.5 : cx, z = f ? Math.sin(a) * d : (r() < .5 ? -1 : 1) * (9 + r() * 52), y = R.gh(x, z); if (y > -2.2 || bowl(x, z) > -4 || Math.abs(z) < 7.5) continue; L.push({ x, z, y: y - .08, s: .7 + Math.pow(r(), 2) * 1.9, a: r() * TAU, c: cols[(noise(x * .08, z * .08) * 2.2 * cols.length + r() * 1.6 | 0) % cols.length] }); }
  const q = rng(5); lump(R, [br(q), tu(q), fan(q), br(q), dome()], new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide, emissive: '#1a1414' }), L, 120);
  for (let i = 0; i < 300; i++) { const x = -40 + r() * 138, z = (r() < .5 ? -1 : 1) * (8.5 + Math.pow(r(), .8) * 60), y = R.gh(x, z); if (y > -2.6 || bowl(x, z) > -3 || noise(x * .06 + 20, z * .06) < .46) continue; put(r() < .6 || y > -4.5 ? 'fern' : 'banana', x, z, Math.min(-y * .24, .8 + r() * 1.1), { c: .75 + r() * .4, sy: 1.2 }); }
}

// ---------- light on the floor, the surface from below, fish ----------
const web = soft => canvasTex(256, 256, (g, w) => { const r = rng(44), n = 6, P = Array.from({ length: n * n }, () => [r(), r()]), im = g.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const u = x / w * n, v = y / w * n, i = u | 0, j = v | 0; let a = 9, b = 9; for (let q = -1; q < 2; q++) for (let k = -1; k < 2; k++) { const p = P[((j + q + n) % n) * n + (i + k + n) % n], d = Math.hypot(i + k + p[0] - u, j + q + p[1] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const e = Math.pow(clamp(1 - (b - a) * (soft ? 1.5 : 3.6), 0, 1), soft ? 2 : 3), o = (y * w + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = soft ? 120 + 135 * e : 255 * e; im.data[o + 3] = 255; } g.putImageData(im, 0, 0); }, { color: !!soft, repeat: 1 });
class Sea {
  constructor(R, r) {
    const { n, half, cell } = R, M = n + 1, P = [], U = [], C = [], X = [], id = new Map(), vid = (i, j) => { const q = j * M + i; let k = id.get(q); if (k === undefined) { k = P.length / 3; id.set(q, k); const x = i * cell - half, z = j * cell - half, y = R.H[q], d = smooth(-.7, -3, y); P.push(x, y + .05, z); U.push(x / 7, z / 7); C.push(d, d, d); } return k; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * cell - half, z = j * cell - half; if (x < -70 || x > 108 || Math.abs(z) > 78) continue; if (Math.min(R.H[j * M + i], R.H[j * M + i + 1], R.H[(j + 1) * M + i]) > -.7 || Math.max(R.H[j * M + i], R.H[j * M + i + 1], R.H[(j + 1) * M + i + 1]) > 2) continue; const a = vid(i, j), b = vid(i + 1, j), c = vid(i, j + 1), d = vid(i + 1, j + 1); X.push(a, c, b, b, c, d); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.setIndex(X);
    const tex = web(0); this.net = [1, .63].map((k, i) => { const m = new T3.MeshBasicMaterial({ map: i ? tex.clone() : tex, vertexColors: true, transparent: true, depthWrite: false, blending: T3.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); m.map.repeat.set(k, k); if (i) m.map.needsUpdate = true; const q = new T3.Mesh(g, m); q.renderOrder = -1 + i * .1; q.frustumCulled = false; R.g.add(q); return q; });
    // the surface seen from below: bright overhead, the water's own color further out
    const s = new T3.RingGeometry(0, 170, 40, 14), p = s.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getY(i)), k = Math.pow(d / 170, 2.2) * 170 / d || 0; p.setXY(i, p.getX(i) * k, p.getY(i) * k); } const u = s.attributes.uv; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getY(i)), q = smooth(15, 2, d); u.setXY(i, p.getX(i) / 12, p.getY(i) / 12); c.push(lerp(.03, .46, q * q), lerp(.3, .86, q), lerp(.36, .86, q)); } s.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); s.rotateX(Math.PI / 2);
    this.lid = new T3.Mesh(s, new T3.MeshBasicMaterial({ map: web(1), vertexColors: true, side: T3.DoubleSide })); this.lid.frustumCulled = false; R.g.add(this.lid); this.p = p; this.u = u; this.on = 0; this.k = 0;
    this.tint = new T3.Color('#0f6f7c'); this.hemi = new T3.Color('#7fe0dc'); this.sun = new T3.Color('#bdf3e6');
  }
  step(dt, t) {
    const e = Eye, on = e.y < -.04 && e.x > -95 && e.x < LIP + 4, hold = !!window.Quick?.hold, day = 1 - Sky.night * .86, dim = day * (1 - (Rain.sky || 0) * .35); this.on = on; this.k = damp(this.k, on ? 1 : 0, 9, dt);
    for (const q of this.net) q.visible = on || hold; this.lid.visible = on || hold; if (!on) { if (hold) this.lid.position.set(G.van.x, -60, G.van.z); return; }
    const [a, b] = this.net, w = .62 + Math.sin(t * 1.7) * .08; a.material.map.offset.set(t * .021, t * .034); b.material.map.offset.set(-t * .027, t * .012); a.material.color.setRGB(.27 * w * dim, .37 * w * dim, .29 * w * dim); b.material.color.setRGB(.26 * dim, .36 * dim, .28 * dim);
    this.lid.position.set(e.x, -.03, e.z); this.lid.material.map.offset.set(e.x / 12 + t * .03, -e.z / 12 + t * .022); this.lid.material.color.setRGB(dim, dim, dim);
    const f = Sky.scene.fog; f.near = 1.5; f.far = 58; f.color.copy(this.tint).multiplyScalar(dim); Sky.hemi.color.copy(this.hemi); Sky.hemi.groundColor.set('#6f8f80'); Sky.hemi.intensity = 1.5 * dim; Sky.light.color.lerp(this.sun, .8); Sky.light.intensity *= .62;
  }
}
class Fish {
  constructor(R, r) {
    this.S = [[62, -3.4, -14, 22, .34], [40, -4.6, 15, 26, .3], [24, -4.8, 0, 16, .42], [4, -3, -17, 22, .32], [-18, -2.5, 12, 18, .3], [78, -5.4, 22, 9, .8]].map(([x, y, z, n, s]) => ({ x, y, z, n, s, a: r() * 6, flee: 0, fx: 0, fz: 0 })); this.F = []; const cols = ['#ffc93c', '#7fd4ff', '#ff8a5c', '#f4f0e0', '#b98cff', '#8fb7c9'].map(c => new T3.Color(c)); this.S.forEach((s, k) => { for (let i = 0; i < s.n; i++) this.F.push({ s, k, r: 1.2 + r() * 3.6, h: (r() - .5) * 2.6, p: r() * TAU, v: .7 + r() * .5, w: r() * 9, x: 0, y: 0, z: 0 }); });
    const g = grow(mergeGeos([sphG(.5, 0, 0, 0, .28, .62, 1.25, 8, 6), new T3.ConeGeometry(.42, .62, 3).rotateX(Math.PI / 2).scale(.16, 1, 1).translate(0, 0, -.82), new T3.ConeGeometry(.24, .5, 3).scale(.16, 1, 1).rotateX(-.7).translate(0, .36, -.05)].map(g => g.index ? g.toNonIndexed() : g)), (c, x, y, z) => c.setScalar(lerp(1, .55, smooth(0, .3, y)) * (Math.abs(z - .12) < .09 ? .35 : 1)));
    const I = this.I = new T3.InstancedMesh(g, new T3.MeshLambertMaterial({ vertexColors: true, emissive: '#152022' }), this.F.length); this.F.forEach((f, i) => I.setColorAt(i, cols[f.k])); I.frustumCulled = false; R.g.add(I); this.o = new T3.Object3D(); this.o.rotation.order = 'YXZ'; this.step(.01, 0);
  }
  step(dt, t) {
    const I = this.I, V = G.van, near = Eye.y < 1 && Math.abs(Eye.x - 30) < 110; I.visible = near || !!window.Quick?.hold; if (!I.visible && t) return;
    for (const s of this.S) { const dx = s.x - V.x, dz = s.z - V.z, d = Math.hypot(dx, dz); if (V.y < 0 && d < 9 && s.flee < .1) { s.flee = 1; s.fx = dx / d * 7; s.fz = (dz >= 0 ? 1 : -1) * 10; } s.flee = Math.max(0, s.flee - dt * .16); s.a += dt * (.35 + s.flee * 1.2); }
    this.F.forEach((f, i) => { const s = f.s, a = s.a * f.v + f.p, k = smooth(0, .8, s.flee) , q = f.r * (1 + k * 1.1), x = s.x + Math.sin(a) * q + s.fx * k, z = s.z + Math.cos(a) * q * .8 + s.fz * k, y = s.y + f.h + Math.sin(t * .8 + f.w) * .3, o = this.o; if (dt > 0) { const vx = x - f.x, vz = z - f.z; if (Math.hypot(vx, vz) > 1e-4) f.a = Math.atan2(vx, vz); } f.x = x; f.z = z; o.position.set(x, y, z); o.rotation.set(0, (f.a || 0) + Math.sin(t * (9 + k * 9) + f.w) * .22, 0); o.scale.setScalar(s.s); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.instanceMatrix.needsUpdate = true;
  }
}
const bubbles = () => canvasTex(256, 256, (g) => { const r = rng(8), one = (x, y, s) => { const q = g.createRadialGradient(x - s * .2, y - s * .2, s * .3, x, y, s); q.addColorStop(0, 'rgba(255,255,255,.05)'); q.addColorStop(.75, 'rgba(255,255,255,.18)'); q.addColorStop(.93, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(x - s * .36, y - s * .4, s * .14, 0, TAU); g.fill(); }, soft = (x, y, s, a) => { const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); };
  for (let i = 0; i < 16; i++) { const s = 5 + r() * r() * 17, a = r() * TAU, d = r() * (58 - s); one(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, s); } one(192, 64, 50); for (let i = 0; i < 12; i++) soft(64 + (r() - .5) * 50, 192 + (r() - .5) * 50, 30 + r() * 26, .2); for (let i = 0; i < 8; i++) { const a = r() * TAU, d = r() * 34; soft(192 + Math.cos(a) * d, 192 + Math.sin(a) * d, 28, .18); } for (let i = 0; i < 60; i++) { const a = r() * TAU, d = r() * 50; one(192 + Math.cos(a) * d, 192 + Math.sin(a) * d, 1.5 + r() * 4); } });

function life(R, r) {
  // the river's own sheet of water, which ends where the falls begin
  { const top = { def: { size: SIZE, waterCol: '#22301f', clear: .2, chop: .42, foam: .22, deep: 1, shore: (_, x, z) => x < LIP + 4 ? 1 : UP - R.gh(x, z) }, waterY: UP, gh: R.gh.bind(R) }, a = LIP + .4, w = new T3.Mesh(new T3.PlaneGeometry(300 - a, 70, 8, 1).rotateX(-Math.PI / 2).translate((300 + a) / 2, UP, 3), Water.mat(top)); w.receiveShadow = true; R.g.add(w); }
  R.falls = cascade(R, { x: LIP + .6, z: 0, top: UP - .02, w: 13, out: 4.8, dir: -1, foot: 0 });
  const S = new Spray(R, 360), B = new Spray(R, 170, { free: 1, top: -.1, map: bubbles() }), sea = R.sea = new Sea(R, r), fish = new Fish(R, r), beams = Array.from({ length: 22 }, (_, i) => ({ x: -34 + i * 6.2 + r() * 4, z: (r() - .5) * 34, y: LOW + .5, w: .9 + r() * 2.6, a: .4 + r() * .6, p: r() * 9, L: 11 + r() * 4 })), H = new Shafts(R, r, beams), birds = [new Birds(R, 'macaw', [{ i: 20, n: 7, side: 1, ahead: 8 }, { i: 52, n: 6, side: -1, ahead: 6 }], r, MID)], often = every(), rnd = Math.random, L = [1, 1, 1], LB = [1, 1, 1], down = new T3.Vector3(-.3, .93, .12).normalize(), col = new T3.Color('#b8fff0'), look = { dir: down, col, k: 1.5, y: 0, fade: [2, 9, 24, 52] };
  let was = 0, drip = 0, t0 = 9; R.splash = V => { const n = Math.min(1, -V.vy / 20), f = Math.hypot(V.vx, V.vz) * .35, s = Math.sin(V.a), c = Math.cos(V.a); for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + rnd() * .2, q = 3 + rnd() * 7 * n; S.add(rnd() < .66 ? FAN : PUFF, V.x + Math.sin(a) * 2, .3, V.z + Math.cos(a) * 2, Math.sin(a) * q + s * f, 6 + rnd() * 13 * n, Math.cos(a) * q + c * f, 2.4 + rnd() * 2, 4.2, 1.1 + rnd() * .8, .9, 10); } for (let i = 0; i < 16; i++) { const a = rnd() * TAU, q = 2 + rnd() * 4; S.add(MIST, V.x + Math.sin(a) * 2, 1 + rnd() * 2, V.z + Math.cos(a) * 2, Math.sin(a) * q, 1 + rnd() * 2, Math.cos(a) * q, 3, 3, 1.6 + rnd(), .5); } for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = 2.4 + rnd(); S.add(FOAM, V.x + Math.sin(a), .05, V.z + Math.cos(a), Math.sin(a) * q, 0, Math.cos(a) * q, 2, 1.6, 3, .8); } for (let i = 0; i < 80; i++) { const a = rnd() * TAU, q = rnd() * 4; B.add(rnd() < .7 ? FAN : PUFF, V.x + Math.sin(a) * 1.7, -.6 - rnd() * 5 * n, V.z + Math.cos(a) * 1.7, Math.sin(a) * q * .5 + V.vx * .2, .6 + rnd() * 1.6, Math.cos(a) * q * .5 + V.vz * .2, .3 + rnd() * .6, .2, 1.6 + rnd() * 2, .9); } Snd.hit(.6, 150); Snd.whoosh(); G.shake = .5; };
  R.tick.push((dt, t) => {
    const V = G.van, c = Sky.light.color, day = 1 - Sky.night, k = .5 + .42 * smooth(.02, .3, Sky.sunDir.y); L[0] = (.12 + .88 * day) * k * lerp(.95, c.r, .5) * 1.06; L[1] = (.13 + .87 * day) * k * lerp(.97, c.g, .5) * 1.04; L[2] = (.17 + .83 * day) * k * lerp(.98, c.b, .5) * 1.02; for (const m of R.falls) { m.color.setRGB(L[0] * 1.05, L[1] * 1.05, L[2] * 1.05); m.map.offset.y = (t * m.sp) % 1; }
    sea.step(dt, t); const s = Math.sin(V.a), co = Math.cos(V.a), gy = R.gh(V.x, V.z), deep = V.y < -1.2 && V.x > -90, v = Math.hypot(V.vx, V.vz);
    if (V.x > LIP) wake(S, often, dt, toRiver(V.x, V.z) < -.6 && !V.air, UP); else if (gy < -.05 && V.y > -1.6) wake(S, often, dt, !V.air, 0);
    if (V.x < 210) boil(S, often, dt, LIP - 6.2, 0, 13, -1, 0);
    // air out of the bodywork, a steady string from the back, and sand off the wheels
    if (deep) { drip = 2.6; for (let i = often(7, 9 + v * 1.2, dt); i > 0; i--) { const q = rnd() < .5 ? 1 : -1, l = -3 + rnd() * 5.5; B.add(rnd() < .6 ? FAN : PUFF, V.x + s * l + co * q, V.y + .5 + rnd() * 2, V.z + co * l - s * q, V.vx * .25 + (rnd() - .5), 1.1 + rnd() * 1.4, V.vz * .25 + (rnd() - .5), .2 + rnd() * .5, .12, 2.2 + rnd() * 1.6, .75); } if (V.air < .3 && V.y - gy < .4 && v > 2) for (let i = often(8, 16, dt); i > 0; i--) { const q = rnd() < .5 ? 1 : -1; B.add(FOAM, V.x - s * 2.4 + co * q, V.y + .3, V.z - co * 2.4 - s * q, V.vx * .1 + (rnd() - .5) * 1.4, .35 + rnd() * .4, V.vz * .1 + (rnd() - .5) * 1.4, .8, 1.3, 2, .34, 0, .8); } }
    else if (drip > 0) { drip -= dt; for (let i = often(9, 26 * drip, dt); i > 0; i--) { const q = (rnd() - .5) * 2.1, l = -3.2 + rnd() * 6; S.add(PUFF, V.x + s * l + co * q, V.y + 2.5 * rnd() + .5, V.z + co * l - s * q, V.vx * .6, -1, V.vz * .6, .3, .5, .5, .6, 9, 1, gy); } }
    if (sea.on) for (let i = often(10, 7, dt); i > 0; i--) { const a = rnd() * TAU, q = 5 + rnd() * 22; B.add(rnd() < .5 ? FAN : PUFF, Eye.x + Math.sin(a) * q, Math.min(-1, Eye.y - 1 - rnd() * 3), Eye.z + Math.cos(a) * q, 0, .8 + rnd() * .8, 0, .15 + rnd() * .3, .05, 3, .6); }
    if (ear && Snd.ctx) { const w = sea.on ? 1 : 0; if (w !== was) { was = w; Snd.set(ear.frequency, w ? 420 : 20000, w ? .05 : .12); } Snd.set(ear.fall.gain, .02 + .15 * smooth(150, 16, Math.hypot(V.x - 100, V.z)), .3); }
    for (const b of birds) b.step(dt, t); fish.step(dt, t); S.step(dt, L); const m = .55 + .45 * day; LB[0] = .7 * m; LB[1] = m; LB[2] = .96 * m; B.step(dt, LB); if (sea.on || window.Quick?.hold) { H.m.visible = true; H.step(t, look); } else H.m.visible = false;
  });
}
window.Lagoon = make;
}
