// Flying: the van folds its wheels, lights its burners and leaves the road. Also the wide city that is only ever seen from up there.
// One move from start to finish: drive, take off, fly, dive into a street, touch down, keep driving.
'use strict';
{
  const B = 95, TILE = B * 4, FAR = 5800, SOFT = 1950, TOP = 400, CEIL = 430; // metres: a city block, one tile of the ground picture, edge of the ground, where the van turns back, highest flight
  const V = G.van, FT = 3.281, col = new T3.Color(), mat4 = new T3.Matrix4(), q4 = new T3.Quaternion(), v3 = new T3.Vector3(), s3 = new T3.Vector3(), UP = new T3.Vector3(0, 1, 0);
  const put = (I, n, x, y, z, a, sx, sy, sz) => I.setMatrixAt(n, mat4.compose(v3.set(x, y, z), q4.setFromAxisAngle(UP, a), s3.set(sx, sy, sz)));

  const white = I => { for (let i = 0; i < I.count; i++) I.setColorAt(i, col.set('#fff')); }; // the same paint for all of them is one shader fewer to make

  // ---------- the city around the streets you drive ----------
  // ground height out there: a low shelf, the river running on, and the far bank
  const og = z => z >= -130 ? 9 : z > -165 ? lerp(-9, 9, (z + 165) / 35) : z > -480 ? -9 : z > -520 ? lerp(3, -9, (z + 520) / 40) : 3;
  const river = z => z < -105 && z > -545, inner = (x, z) => Math.abs(x) < 600 && Math.abs(z) < 600;
  let glint; // the lights of both banks in the river
  function groundMesh(R) {
    const r = rng(41), N = 1024, k = N / TILE, lots = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) for (let n = 0; n < 9; n++) lots.push([(i * B + 9 + r() * 56) * k, (j * B + 9 + r() * 56) * k, (8 + r() * 24) * k, (8 + r() * 24) * k, r()]);
    const map = canvasTex(N, N, c => {
      c.fillStyle = '#c3cbd6'; c.fillRect(0, 0, N, N); for (const [x, y, w, h, t] of lots) { c.fillStyle = t < .3 ? '#8d929b' : t < .6 ? '#dbe2ea' : t < .8 ? '#aab2bd' : '#9a9a94'; c.fillRect(x, y, w, h); }
      for (let i = 0; i <= 4; i++) for (const d of [0, 1]) { const p = i * B * k, w = (i % 2 ? 11 : 15) * k, put = (o, n) => d ? c.fillRect(0, o, N, n) : c.fillRect(o, 0, n, N); c.fillStyle = '#eef3f9'; put(p - w * .72, w * 1.44); c.fillStyle = '#50545e'; put(p - w / 2, w); c.fillStyle = '#8d8a70'; if (i % 2 === 0) put(p - .5, 1); }
      for (let n = 0; n < 900; n++) { c.globalAlpha = .1; c.fillStyle = r() < .5 ? '#fff' : '#6b7280'; c.fillRect(r() * N, r() * N, 3 + r() * 22, 3 + r() * 22); } c.globalAlpha = 1;
    }, { repeat: true, aniso: 8 });
    const em = canvasTex(N, N, c => {
      c.fillStyle = '#000'; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'lighter';
      const spot = (x, y, R0, s) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const X = x + ox, Y = y + oy; if (X < -R0 || Y < -R0 || X > N + R0 || Y > N + R0) continue; const g = c.createRadialGradient(X, Y, 0, X, Y, R0); g.addColorStop(0, s); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X - R0, Y - R0, R0 * 2, R0 * 2); } };
      for (let i = 0; i < 4; i++) for (let n = 0; n < 16; n++) { const p = i * B * k, o = (n + .5) * N / 16, big = i % 2 === 0, s = big ? 'rgba(255,176,96,.95)' : 'rgba(255,140,58,.62)', R0 = big ? 46 : 34; spot(p, o, R0, s); spot(o, p, R0, s); }
      for (const [x, y, w, h, t] of lots) if (t < .22) spot(x + w / 2, y + h / 2, 26, 'rgba(190,215,255,.5)'); else if (t > .7) spot(x, y, 9, 'rgba(255,196,120,.8)');
    }, { repeat: true, aniso: 8 });
    const xs = [-FAR, -3000, -1400, -592, 592, 1400, 3000, FAR], zs = [-FAR, -3000, -1400, -592, -520, -480, -165, -130, 592, 1400, 3000, FAR], P = [], U = [], X = [];
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { if (i === 3 && j > 2 && j < 8) continue; const n = P.length / 3; for (const [x, z] of [[xs[i], zs[j]], [xs[i], zs[j + 1]], [xs[i + 1], zs[j + 1]], [xs[i + 1], zs[j]]]) { P.push(x, og(z) - .2, z); U.push(x / TILE, -z / TILE); } X.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(X); g.computeVertexNormals();
    const m = new T3.MeshLambertMaterial({ map, emissive: '#fff', emissiveMap: em, emissiveIntensity: 0 }); NIGHT.push([m, 0, 2.1]); R.g.add(new T3.Mesh(g, m));
const E0 = 1396, wg = [-1, 1].map(s => new T3.PlaneGeometry(FAR - E0, 380).rotateX(-Math.PI / 2).translate(s * (FAR + E0) / 2, -5, -322)); R.g.add(new T3.Mesh(mergeGeos(wg), new T3.MeshLambertMaterial({ color: '#171d22' })));
    // both banks shining in the river
    const shine = canvasTex(1024, 128, c => { c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 128); c.globalCompositeOperation = 'lighter'; for (let n = 0; n < 190; n++) { const x = 8 + r() * 1008, w = 1.5 + r() * 5, l = 30 + r() * r() * 96, t = r(), h = t < .6 ? '255,160,80' : t < .8 ? '255,214,160' : t < .9 ? '90,150,255' : '255,70,120', g = c.createLinearGradient(0, 0, 0, l); g.addColorStop(0, `rgba(${h},${.35 + r() * .5})`); g.addColorStop(1, `rgba(${h},0)`); c.fillStyle = g; for (let y = 0; y < l; y += 3) c.fillRect(x - w / 2 + (r() - .5) * w * (.4 + y / 40), y, w, 2); } }, { repeat: true, aniso: 8 });
    const bank = (z0, z1) => { const g = new T3.PlaneGeometry(4800, Math.abs(z1 - z0)).rotateX(-Math.PI / 2), u = g.attributes.uv; if (z1 < z0) { g.rotateY(Math.PI); } for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * 8 + (z1 < z0 ? .37 : 0)); return g.translate(0, -4.55, (z0 + z1) / 2); };
    const sm = new T3.MeshBasicMaterial({ map: shine, color: '#000', transparent: true, blending: T3.AdditiveBlending, depthWrite: false, fog: false }); glint = new T3.Mesh(mergeGeos([bank(-505, -300), bank(-150, -330)]), sm); glint.renderOrder = 2; R.g.add(glint);
  }
  // width, height, depth, facade, windows across and up
  const KIND = [[17, 9, 15, 0, 1, 1], [30, 12, 23, 1, 2, 1], [25, 18, 27, 2, 2, 2], [42, 14, 31, 5, 3, 2], [30, 38, 30, 4, 2, 2], [33, 92, 33, 4, 2, 4]], CORE = [[-1500, 420, 420], [1320, 760, 380], [240, 1650, 430], [960, -1180, 360], [-820, -1250, 260], [820, 60, 260]];
  const solids = new Map();
  function buildings(R) {
    const r = rng(57), L = KIND.map(() => []), lights = [], red = [], all = [], crown = [];
    for (let j = -32; j < 32; j++) for (let i = -32; i < 32; i++) {
      const cx = (i + .5) * B, cz = (j + .5) * B, d = Math.hypot(cx, cz); if ((Math.abs(cx) < 650 && Math.abs(cz) < 650) || d > 3050 || river(cz + 47) || river(cz - 47)) continue;
      let den = 0; for (const [x, z, w] of CORE) den = Math.max(den, Math.exp(-((cx - x) ** 2 + (cz - z) ** 2) / (w * w))); const many = den > .3 ? 4 : d < 1300 ? 4 : d < 1900 ? 2 + (r() < .6) : 1 + (r() < .3), slot = [[-1, -1], [1, -1], [-1, 1], [1, 1]].sort(() => r() - .5), cell = [];
      for (let n = 0; n < many; n++) { const t = r(), kind = den > .62 && t < .42 ? 5 : den > .3 && t < .7 ? 4 : t < .34 ? 0 : t < .62 ? 1 : t < .86 ? 2 : 3, K = KIND[kind], sw = .82 + r() * .3, sd = .82 + r() * .3, sh = kind === 5 ? .7 + den * (.5 + r() * .75) : .75 + r() * .6, w = K[0] * sw, dd = K[2] * sd, x = cx + slot[n][0] * (38 - w / 2), z = cz + slot[n][1] * (38 - dd / 2), y = og(z) - .3, h = K[1] * sh; L[kind].push([d, x, y, z, sw, sh, sd]); const o = { x, z, hx: w / 2, hz: dd / 2, top: y + h }; cell.push(o); all.push([d, x, y + h, z, w, dd, r()]); if (kind === 5 && h > 76) red.push([x, y + h + 2.5, z]); if (kind > 3 && r() < .5) crown.push([x, y + h - 1 - r() * 2, z, w + .7, dd + .7]); }
      solids.set(i + ',' + j, cell);
    }
    Fly.fleet = [];
    L.forEach((list, k) => { const [w, h, d, f, nx, ny] = KIND[k], g = new T3.BoxGeometry(w, h, d).toNonIndexed(), P = [], U = [], Q = [], p = g.attributes.position, u = g.attributes.uv, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { if (Math.abs(n.getY(i)) > .5) continue; P.push(p.getX(i), p.getY(i) + h / 2, p.getZ(i)); Q.push(n.getX(i), 0, n.getZ(i)); U.push(u.getX(i) * nx, u.getY(i) * ny); }
      const b = new T3.BufferGeometry(); b.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); b.setAttribute('normal', new T3.Float32BufferAttribute(Q, 3)); b.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); const m = new T3.MeshLambertMaterial({ map: TEX.facades[f].map, emissive: '#fff', emissiveMap: TEX.facades[f].em, emissiveIntensity: 0 }); NIGHT.push([m, .04, 1.3]);
      list.sort((a, b) => a[0] - b[0]); const I = new T3.InstancedMesh(b, m, list.length); list.forEach((q, i) => put(I, i, q[1], q[2], q[3], 0, q[4], q[5], q[6])); I.frustumCulled = false; I.userData.near = list.filter(q => q[0] < 1150).length; Fly.fleet.push(I); R.g.add(I); });
    all.sort((a, b) => a[0] - b[0]); const rf = new T3.InstancedMesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T3.MeshLambertMaterial({ color: '#fff' }), all.length); all.forEach((q, i) => { put(rf, i, q[1], q[2], q[3], 0, q[4], 1, q[5]); rf.setColorAt(i, col.set(q[6] < .2 ? '#7d848e' : q[6] < .5 ? '#cfd7e2' : '#e9eff7')); }); rf.frustumCulled = false; rf.userData.near = all.filter(q => q[0] < 1150).length; Fly.fleet.push(rf); R.g.add(rf);
    for (const o of new Set([].concat(...R.hash.values()))) if (o.top > 42 && r() < .6) crown.push([o.x, o.top - 1.8, o.z, o.hx * 2 + .7, o.hz * 2 + .7]);
    const NEON = ['#ff3d8a', '#35c8ff', '#ffae3a', '#9a5bff', '#3dffc0', '#ff5a36'], CI = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), new T3.MeshBasicMaterial({ color: '#fff' }), crown.length); crown.forEach((q, i) => { put(CI, i, q[0], q[1], q[2], 0, q[3], 1.1, q[4]); CI.setColorAt(i, col.set(NEON[r() * 6 | 0])); }); CI.frustumCulled = false; R.g.add(CI); Fly.crown = CI;
    // street lights and everything else that burns: far ones are bigger so that they still count as a dot
    const A = ['#ffb060', '#ff9a44', '#ffd9a8', '#fff2dc'], add = (x, z, k, c) => { if (river(z) || (Math.abs(x) < 560 && Math.abs(z) < 300)) return; lights.push([x, og(z) + 7, z, k, c || A[r() * 4 | 0]]); };
    for (let j = -17; j <= 17; j++) for (let i = -17; i <= 17; i++) { add(i * B + 7, j * B + 7, .9); add(i * B + 47, j * B - 7, .8); add(i * B - 7, j * B + 47, .8); }
    for (let n = 0; n < 4200; n++) { const a = r() * TAU, d = 1650 + Math.sqrt(r()) * 3100, w = r() < .5, x = Math.sin(a) * d, z = Math.cos(a) * d; add(w ? Math.round(x / B) * B : x, w ? z : Math.round(z / B) * B, lerp(1.1, 3.4, smooth(1600, 4600, d)), r() < .1 ? '#cfe2ff' : r() < .05 ? '#ff5a3c' : 0); }
    for (const [x, y, z] of R.streetLights || []) lights.push([x, y, z, .42, '#ffb668']);
    for (const bx of BRIDGE) for (let z = -130; z > -520; z -= 26) for (const s of [-6, 6]) lights.push([bx + s, 17, z, .6, '#ffd9a8']);
    const lm = new T3.MeshBasicMaterial({ color: '#000', transparent: true, blending: T3.AdditiveBlending, depthWrite: false, fog: false }), LI = new T3.InstancedMesh(new T3.TetrahedronGeometry(1), lm, lights.length); lights.forEach((q, i) => { put(LI, i, q[0], q[1], q[2], i, q[3], q[3], q[3]); LI.setColorAt(i, col.set(q[4])); }); LI.frustumCulled = false; LI.renderOrder = 2; R.g.add(LI); Fly.lights = LI;
    const RI = new T3.InstancedMesh(new T3.OctahedronGeometry(1.3), new T3.MeshBasicMaterial({ color: '#ff2a1c' }), red.length); red.forEach((q, i) => { put(RI, i, q[0], q[1], q[2], 0, 1, 1, 1); RI.setColorAt(i, col.set('#fff')); }); RI.frustumCulled = false; R.g.add(RI); Fly.red = RI;
  }
  const BRIDGE = [-1235, 1140];
  function bridges(R) { const g = []; for (const x of BRIDGE) { g.push(boxG(15, 1.4, 440, x, 11, -325)); for (let i = 0; i < 4; i++) g.push(boxG(12, 18, 5, x, 2, -170 - i * 100)); for (const s of [-7, 7]) for (const z of [-235, -405]) g.push(boxG(2, 48, 2, x + s, 24, z)); for (const z of [-235, -405]) g.push(boxG(16, 2, 2, x, 46, z)); } R.g.add(new T3.Mesh(mergeGeos(g), new T3.MeshLambertMaterial({ color: '#5d6a72' }))); }
  // cars out there are a white light going one way and a red one going the other
  const cars = []; let carI;
  function carLights(R) { const r = rng(83); for (let n = 0; n < 260; n++) { const x = r() < .5, k = Math.round((r() * 2 - 1) * 15) * B, far = 1900; if (x ? river(k) || Math.abs(k) < 600 && r() < .6 : Math.abs(k) < 600) continue; cars.push({ x, k, u: (r() * 2 - 1) * far, v: (11 + r() * 9) * (r() < .5 ? -1 : 1) }); }
    const g = mergeGeos([tint(boxG(1.7, .7, .8, 0, .8, 2), '#fff3d6'), tint(boxG(1.7, .6, .8, 0, .8, -2), '#ff2414')]); carI = new T3.InstancedMesh(g, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide }), cars.length); white(carI); carI.frustumCulled = false; R.g.add(carI); }
  function carStep(dt) { cars.forEach((c, i) => { c.u += c.v * dt; if (Math.abs(c.u) > 1900) c.u = -Math.sign(c.u) * 1900; const s = Math.sign(c.v), x = c.x ? c.u : c.k - s * 3, z = c.x ? c.k + s * 3 : c.u, gone = inner(x, z) || river(z) && c.x === false && og(z) < 2; put(carI, i, x, gone ? -60 : og(z) + .2, z, c.x ? s * Math.PI / 2 : s > 0 ? 0 : Math.PI, 1.5, 1.5, 1.5); }); carI.instanceMatrix.needsUpdate = true; }

  // ---------- balloons, lit from inside ----------
  const BAL = [[-255, 96, -330, '#ff8a3c'], [235, 148, -40, '#ff4f6a'], [700, 120, 330, '#ffc34a'], [-720, 165, 230, '#7fd0ff'], [-30, 205, 470, '#ffb02e'], [455, 74, -300, '#b58bff'], [-1150, 230, -640, '#ff6a3c'], [1380, 190, -60, '#6fe3b0']].map(([x, y, z, c], i) => ({ x, y, z, c, i, wx: 0, wz: 0, hx: x, hy: y, hz: z }));
  let balI, baskI;
  function balloons(R) {
    const pr = [[1.1, -14], [2.4, -12.4], [5.2, -8.2], [8.3, -3.2], [10.2, 1.8], [10.8, 5.6], [10.2, 9.4], [8.2, 12.8], [4.9, 15.2], [.01, 16.2]].map(p => new T3.Vector2(...p)), g = new T3.LatheGeometry(pr, 24).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i += 3) { const mx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, mz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, a = Math.floor((Math.atan2(mx, mz) + Math.PI) / TAU * 12 + .001), my = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3; for (let n = 0; n < 3; n++) { const y = p.getY(i + n), hot = .34 + .86 * Math.exp(-(((y + 9) / 13) ** 2)), s = my > 2.5 && my < 8 ? (a % 2 ? .95 : .32) : a % 2 ? .3 : 1; c.set([hot * s * 1.1, hot * s, hot * s * .92], (i + n) * 3); } }
    g.setAttribute('color', new T3.BufferAttribute(c, 3)); balI = new T3.InstancedMesh(g, new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide }), BAL.length); BAL.forEach((b, i) => balI.setColorAt(i, col.set(b.c).lerp(new T3.Color('#fff'), .12))); balI.frustumCulled = false; R.g.add(balI);
    baskI = new T3.InstancedMesh(mergeGeos([tint(boxG(2.3, 1.7, 2.3, 0, -19, 0), '#6a4526'), tint(boxG(2.5, .25, 2.5, 0, -18.1, 0), '#3a2412'), ...[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => tint(boxG(.1, 4.2, .1, x, -16, z), '#2a2420')), tint(new T3.ConeGeometry(.55, 2.6, 8).translate(0, -14.9, 0), '#fff')]), new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide }), BAL.length); white(baskI); baskI.frustumCulled = false; R.g.add(baskI);
  }
  function balStep(dt, t) { for (const b of BAL) { b.wx *= Math.exp(-.5 * dt); b.wz *= Math.exp(-.5 * dt); b.x += b.wx * dt + (b.hx + Math.sin(t * .05 + b.i) * 16 - b.x) * .12 * dt; b.z += b.wz * dt + (b.hz + Math.cos(t * .043 + b.i * 2) * 16 - b.z) * .12 * dt; b.y = b.hy + Math.sin(t * .22 + b.i * 1.7) * 5; for (const I of [balI, baskI]) put(I, b.i, b.x, b.y, b.z, t * .05 + b.i, 1, 1, 1); } balI.instanceMatrix.needsUpdate = baskI.instanceMatrix.needsUpdate = true; }

  // ---------- searchlights and the glow over the city ----------
  let beams, dome; const BEAM = [[-1500, 420], [1320, 760], [240, 1650], [-60, -700]];
  function glowUp(R) {
    const g = new T3.CylinderGeometry(26, 2, 620, 14, 1, true).translate(0, 310, 0), c = []; for (let i = 0; i < g.attributes.position.count; i++) { const k = 1 - g.attributes.position.getY(i) / 620; c.push(k * .2, k * .23, k * .3); } g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); beams = new T3.InstancedMesh(g, new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, fog: false, side: T3.DoubleSide }), BEAM.length); beams.frustumCulled = false; beams.renderOrder = 3; R.g.add(beams);
    const d = new T3.CylinderGeometry(3700, 3700, 900, 40, 6, true), e = []; for (let i = 0; i < d.attributes.position.count; i++) { const y = d.attributes.position.getY(i) / 900 + .5, a = Math.atan2(d.attributes.position.getX(i), d.attributes.position.getZ(i)), k = Math.pow(1 - y, 2.6) * smooth(0, .17, y) * (.75 + .25 * Math.sin(a * 3 + 1)); e.push(k * .62, k * .36, k * .17); } d.setAttribute('color', new T3.Float32BufferAttribute(e, 3));
    dome = new T3.Mesh(d, new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, fog: false, side: T3.DoubleSide })); dome.frustumCulled = false; dome.renderOrder = -5; R.g.add(dome);
  }
  const eu = new T3.Euler();
  function beamStep(t) { BEAM.forEach(([x, z], i) => { eu.set(.42 * Math.sin(t * .21 + i * 2), t * .13 * (i % 2 ? -1 : 1), .36 * Math.cos(t * .17 + i)); beams.setMatrixAt(i, mat4.compose(v3.set(x, og(z), z), q4.setFromEuler(eu), s3.set(1, 1, 1))); }); beams.instanceMatrix.needsUpdate = true; }

  // ---------- burners ----------
  let under, rear, pool;
  function burners(R) {
    const flame = (r0, r1, len) => { const g = new T3.CylinderGeometry(r0, r1, len, 12, 4, true).translate(0, -len / 2, 0), c = []; for (let i = 0; i < g.attributes.position.count; i++) { const k = 1 + g.attributes.position.getY(i) / len; c.push(k * 1.1, k * k * .62, k * k * k * .3); } g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); return g.toNonIndexed(); }, disc = r => { const g = new T3.CircleGeometry(r, 14).rotateX(Math.PI / 2), c = []; for (let i = 0; i < g.attributes.position.count; i++) c.push(1.6, 1.15, .7); g.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); return g.toNonIndexed(); };
    const join = l => { const o = new T3.BufferGeometry(); for (const k of ['position', 'color']) { const a = l.map(g => g.attributes[k].array), f = new Float32Array(a.reduce((n, q) => n + q.length, 0)); let i = 0; for (const q of a) { f.set(q, i); i += q.length; } o.setAttribute(k, new T3.BufferAttribute(f, 3)); } return o; }, mat = () => new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T3.AdditiveBlending, depthWrite: false, side: T3.DoubleSide, fog: false });
    const at = []; for (const w of beast.wheels) for (const g of [disc(.34), flame(.36, .1, 1.5), flame(.2, .03, .95)]) at.push(g.translate(Math.sign(w.p.position.x) * 1.12, 0, w.p.position.z)); under = new T3.Mesh(join(at), mat()); under.position.y = .24;
    const bk = []; for (const s of [-.62, .62]) for (const g of [disc(.27), flame(.28, .05, 2.6), flame(.15, .02, 1.6)]) bk.push(g.rotateX(Math.PI / 2).translate(s, 0, 0)); rear = new T3.Mesh(join(bk), mat()); rear.position.set(0, .62, -3.62); for (const m of [under, rear]) { m.frustumCulled = false; m.renderOrder = 4; m.visible = false; beast.root.add(m); }
    pool = new T3.Mesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ map: TEX.puff, color: '#ff8a30', transparent: true, opacity: 0, depthWrite: false, blending: T3.AdditiveBlending, fog: false })); pool.renderOrder = 2; pool.visible = false; R.g.add(pool);
  }
  let beast;

  // ---------- what is under and around the van ----------
  const each = (x, z, r, f) => { const R = G.R, seen = new Set(); if (inner(x, z)) { for (const ox of [-r, r]) for (const oz of [-r, r]) for (const o of R.near(x + ox, z + oz) || []) if (!o.off && !seen.has(o)) { seen.add(o); f(o, o.top ?? R.gh(o.x, o.z) + 6); } } const l = solids.get(Math.floor(x / B) + ',' + Math.floor(z / B)); if (l) for (const o of l) f(o, o.top); };
  const reach = (o, x, z) => { if (o.r) { const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d, d - o.r]; } const s = Math.sin(o.a || 0), c = Math.cos(o.a || 0), dx = x - o.x, dz = z - o.z, lx = dx * c - dz * s, lz = dx * s + dz * c, px = Math.abs(lx) - o.hx, pz = Math.abs(lz) - o.hz; let ex, ez, d; if (px > 0 && pz > 0) { d = Math.hypot(px, pz); ex = Math.sign(lx) * px / d; ez = Math.sign(lz) * pz / d; } else if (px > pz) { ex = Math.sign(lx) || 1; ez = 0; d = px; } else { ex = 0; ez = Math.sign(lz) || 1; d = pz; } return [ex * c + ez * s, -ex * s + ez * c, d]; };
  const ground = (x, z) => inner(x, z) ? G.R.h(x, z) : og(z);
  const wetAt = (x, z) => ground(x, z) < G.R.waterY + .2;
  const roof = (x, z, r = 2) => { let t = -99; each(x, z, r, (o, top) => { if (top > t && reach(o, x, z)[2] < r) t = top; }); return t; };
  const clearAt = (x, z) => inner(x, z) && Math.abs(x) < 585 && !wetAt(x, z) && (G.R.onRoad(x, z) < 3 || !G.R.hit(x, z, 4.5));

  const Fly = window.Fly = {
    on: 0, k: 0, air: 0, v: 0, P: 0, B: 0, vy: 0, fold: 0, t: 0, low: 0, plan: null, pow: 0, near: 1,
    may() { return G.mode === 'play' && !!G.R?.sky && !Ev.solo && !Ev.show && !G.onFoot && !G.inside && !G.cook && !G.jam && !G.ride && !G.hull && !Deals.on; },
    city(R) { const had = R.g.children.length; beast = Ev.api.beast; groundMesh(R); buildings(R); bridges(R); carLights(R); balloons(R); glowUp(R); burners(R); R.sky = 1; for (const o of R.g.children.slice(had).concat(under, rear)) o.__own = 16; carStep(0); balStep(0, 0); beamStep(0); R.tick.push((dt, t) => this.scene(dt, t)); G.fly = this; Sky.air = S => this.sky(S); },
    // the wide city fades in with height, so down in the streets it costs next to nothing
    scene(dt, t) {
      const hold = !!window.Quick?.hold, a = this.air, n = Sky.night, far = a > .03 || hold; for (const I of this.fleet) { const c = far ? I.instanceMatrix.count : I.userData.near; if (I.count !== c) I.count = c; }
      const lit = Math.max(n, smooth(17.9, 19.3, Sky.hour)); this.lights.visible = beams.visible = glint.visible = a > .02 || hold; glint.material.color.setScalar(a * lit * .9); this.lights.material.color.setScalar(a * lit * 1.9); beams.material.color.setScalar(a * lit); dome.visible = a > .02 || hold; dome.material.color.setScalar(a * lit * .9); dome.position.set(Eye.x, 330, Eye.z);
      this.crown.material.color.setScalar(lerp(.35, 1.5, lit)); this.red.material.color.setRGB(1.6 * (.25 + .75 * (Math.sin(t * 2.4) > 0 ? 1 : 0)), .12, .08); const g = lerp(.92, 1.25, lit) * lerp(.7, 1, a); balI.material.color.setScalar(g * (.93 + .07 * Math.sin(t * 7) * Math.sin(t * 3.1))); baskI.material.color.setScalar(lerp(.9, .8, lit)); balStep(dt, t); if (far) { carStep(dt); beamStep(t); }
      if (G.R.streetGlow && a > .02) { G.R.streetGlow.visible = lit > .02; G.R.streetGlow.material.opacity = Math.max(G.R.washM ? 0 : n * .16, a * lit * .62); }
    },
    sky(S) { const k = this.air; if (k < .001 || !G.R?.sky) return; const f = S.scene.fog, w = Math.max(Weather.k, Rain.sky || 0); f.near = lerp(f.near, 220, k); f.far = lerp(f.far, lerp(4300, 3500, w), k); AIR.haze.x = lerp(AIR.haze.x, .00016, k); f.color.lerp(col.set('#2b2430'), k * S.night * .55); },
    reset() { this.on = 0; this.k = this.air = this.P = this.B = this.vy = this.fold = this.pow = 0; this.plan = null; this.toldEdge = 0; this.seat(0); },
    toggle() { if (!this.on) return this.may() && !Ev.api.busy() && this.up(); if (this.plan) { this.plan = null; return; } this.land(); },
    up() { const s = Math.sin(V.a), c = Math.cos(V.a); this.on = 1; this.t = 0; this.v = Math.max(0, V.vx * s + V.vz * c); this.P = -(V.pitch || 0) * .5; this.B = 0; this.vy = Math.max(1, V.vy); V.slip = V.shift = 0; V.lock = false; G.cine = null; Snd.whoosh(); Snd.hit(.35, 55); G.shake = .2; Pad.buzz(.7, 300); if (!this.told) { this.told = 1; Ev.api.toast(Pad.on ? 'Left stick climbs, dives and turns. L3 lands' : matchMedia('(pointer:coarse)').matches ? 'Left thumb: up climbs, down dives. Land finds you a street' : 'W climbs, S dives, A and D turn, Shift boosts, Space slows. T lands', 5); } },

    // ---------- flying ----------
    drive(dt) {
      if (!this.may() && !Ev.api.busy() && !Deals.on) return this.bail(); const R = G.R, I = G.inp, K = G.keys, can = !Ev.api.busy() && !Ev.hold && !Deals.on; this.t += dt;
      let st = can ? clamp(-I.x + (K.a || 0) - (K.d || 0), -1, 1) : 0, el = can ? clamp(-I.y + (K.w || 0) - (K.s || 0), -1, 1) : 0; el = Math.abs(el) < .2 ? 0 : Math.sign(el) * (Math.abs(el) - .2) / .8; const gas = can ? I.gas || 0 : 0, br = can ? Math.max(I.brake || 0, K[' '] || 0) : 0, bo = can && !!(I.boost || K.shift) && G.boost > 0;
      if (this.plan) { this.plan.hand = Math.abs(st) > .6 || Math.abs(el) > .6 ? this.plan.hand + dt : 0; if (this.plan.hand > .35) this.plan = null; }
      let want = br ? 15 : bo ? 112 : lerp(can ? 41 : 20, 76, gas), pt = el > 0 ? el * .62 : el * .8, auto = null; want -= Math.sin(this.P) * 22; if (this.t < 2.3 && el > -.4) pt = Math.max(pt, .5); // the first seconds climb by themselves, out of the street
      if (this.plan) { auto = this.pilot(dt); if (auto) { st = auto.st; want = auto.v; } }
      const out = Math.hypot(V.x, V.z); if (out > SOFT) { st = lerp(st, clamp(angDiff(V.a, Math.atan2(-V.x, -V.z)) * 1.6, -1, 1), smooth(SOFT, SOFT + 220, out)); if (!this.toldEdge) { this.toldEdge = 1; Ev.api.toast('That is the edge of town. Turning around', 2.5); } } else if (out < SOFT - 300) this.toldEdge = 0;
      V.boosting = bo && !auto; G.boost = clamp(G.boost + (V.boosting ? -15 : 5) * dt, 0, 100); this.v = damp(this.v, want, V.boosting ? 1.5 : this.v > want ? br || auto ? 1.5 : .7 : .95, dt); this.pow = damp(this.pow, .45 + gas * .3 + (V.boosting ? .6 : 0) + Math.max(0, this.P) * .5 + (this.t < 1.6 ? .5 : 0), 5, dt);
      pt = Math.min(pt, (CEIL - V.y) * .02); this.P = damp(this.P, pt, el || this.t < 2.3 ? 2.9 : 2.1, dt); this.B = damp(this.B, st * .98, 3.3, dt); V.yaw = this.B * lerp(1.45, .56, smooth(15, 112, this.v)); V.a += V.yaw * dt; V.steer = damp(V.steer, st * .4, 6, dt);
      const s = Math.sin(V.a), c = Math.cos(V.a), fwd = this.v * Math.cos(this.P); let vy = Math.max(this.v, 30) * Math.sin(this.P); const g = ground(V.x, V.z); this.low = V.y - g; if (auto) vy = auto.vy; this.vy = damp(this.vy, vy, this.t < .8 ? 2.4 : 7, dt); if (this.t < .7) this.vy = Math.max(this.vy, 3.6);
      // near the ground: no hard knocks, and letting go of the stick down there sets the van on the road
      const ok = clearAt(V.x, V.z), sink = !auto && ok && el <= 0 && this.t > 3 && this.low < 6.5; if (sink) this.vy = Math.min(this.vy, -1.7); if (this.vy < 0) this.vy = Math.max(this.vy, -Math.max(1.7, (this.low - (ok ? 0 : 2)) * 1.5));
      V.vx = s * fwd; V.vz = c * fwd; V.x += V.vx * dt; V.z += V.vz * dt; V.y += this.vy * dt; V.f = this.v; V.air = 1; V.road = V.snow = false; V.spin += Math.max(0, 1 - this.fold) * this.v * .2 * dt; V.hv = V.heave = 0; V.lean = damp(V.lean, 0, 5, dt); V.dive = damp(V.dive, 0, 5, dt); V.pvy = V.gy = undefined;
      // roofs lift the van over, walls turn it along
      let floor = g + (ok ? 0 : inner(V.x, V.z) ? 7 : 8); if (wetAt(V.x, V.z)) floor = R.waterY + 2.1; for (const o of R.traffic) if (Math.abs(o.x - V.x) < 6 && Math.abs(o.z - V.z) < 6) floor = Math.max(floor, g + 2.7);
      for (const e of [2.5, -2.4]) { const x = V.x + s * e, z = V.z + c * e; let hit = null; each(x, z, 2, (o, top) => { const [nx, nz, d] = reach(o, x, z); if (d > 1.7 || top < V.y - .5) { if (d < 1.7) floor = Math.max(floor, top + .9); return; } if (o.top && top - V.y < 5) { floor = Math.max(floor, top + .9); return; } if (!o.top && (this.low > 6 || o.r < .5)) return; if (!hit || d < hit[2]) hit = [nx, nz, d]; }); if (hit) this.wall(hit, s, c, dt); }
      for (const b of BAL) { const dx = V.x - b.x, dy = V.y - b.y - 2, dz = V.z - b.z, d = Math.hypot(dx, dy, dz); if (d < 15 && d > .1) { const p = (15 - d) / d; V.x += dx * p; V.y += dy * p * .6; V.z += dz * p; if (!(b.hit > G.t)) { Snd.hit(.3, 48); Pad.buzz(.3, 120); } b.hit = G.t + 1.5; b.wx -= dx / d * 9; b.wz -= dz / d * 9; } }
      if (V.y < floor) { const up = floor - V.y; V.y += Math.min(up, 34 * dt); if (up > .4) this.P = Math.max(this.P, .05); this.vy = Math.max(this.vy, 0); }
      this.low = V.y - ground(V.x, V.z); if (ok && (this.t > 3 || auto) && this.low < .2 && this.vy <= .1) this.touch();
      if (V.y > CEIL) V.y = CEIL;
    },
    wall([nx, nz, d], s, c, dt) { const p = 1.7 - d; V.x += nx * p; V.z += nz * p; const head = -(s * nx + c * nz); if (head < 0) return; let a = Math.atan2(-nz, nx); if (Math.abs(angDiff(V.a, a)) > Math.PI / 2) a += Math.PI; V.a += clamp(angDiff(V.a, a), -1, 1) * Math.min(1, dt * 5); V.y += 9 * head * dt; if (head * this.v > 10 && !(this.ouch > G.t)) { this.ouch = G.t + .8; Snd.hit(.35, 120); Pad.buzz(.6, 160); G.shake = .28; for (let i = 0; i < 8; i++) FX.emit(V.x - nx * 1.6, V.y + 1, V.z - nz * 1.6, nx * 4 + (Math.random() - .5) * 6, Math.random() * 3, nz * 4 + (Math.random() - .5) * 6, .16, 0, .5, 1, [1, .7, .25], 9); } this.v *= Math.exp(-2.2 * head * dt); },
    // something else wants the van back on the road
    bail() { const ok = this.low < 4 && clearAt(V.x, V.z); if (ok) return this.touch(); const p = G.R.nearRoad(clamp(V.x, -500, 500), clamp(V.z, -90, 500)); G.placeVan(p.x, p.z, p.a); },
    touch() { const v = Math.min(this.v, 46), s = Math.sin(V.a), c = Math.cos(V.a); this.on = 0; this.plan = null; V.y = G.R.h(V.x, V.z); V.vx = s * v; V.vz = c * v; V.f = v; V.vy = 0; V.air = 0; V.yaw = clamp(V.yaw, -.4, .4); V.hv = -clamp(-this.vy * .3, .5, 1.3); V.gy = V.pvy = undefined; V.boosting = false; G.shake = .16; Snd.hit(.32, 90); Pad.buzz(.6, 200); for (let i = 0; i < 16; i++) { const o = i % 2 ? 1 : -1; FX.emit(V.x - s * 2 + c * o, V.y + .2, V.z - c * 2 - s * o, V.vx * .4 + c * o * 2, .8 + Math.random(), V.vz * .4 - s * o * 2, .35, 2.4, .9, .3, [.75, .78, .82]); } },

    // ---------- landing by itself: picks a street, lines up over the roofs, dives in ----------
    land() {
      let best = null; for (const z of [0, B, 2 * B]) for (const dir of [1, -1]) for (let t = -420; t <= 300; t += 60) { const tx = t * dir, D = clamp((V.y - 2) / .42, 170, 470), sx = tx - dir * D, dx = sx - V.x, dz = z - V.z, d = Math.hypot(dx, dz), on = Math.abs(dz) < 14 && dx * dir < 0 && (tx - V.x) * dir > D * .8, a = d > 30 ? Math.atan2(dx, dz) : V.a, cost = on ? Math.abs(tx - V.x) * .6 + Math.abs(angDiff(V.a, dir * Math.PI / 2)) * 90 : d + D + Math.abs(angDiff(V.a, a)) * 70 + Math.abs(angDiff(a, dir * Math.PI / 2)) * 90; if (!best || cost < best.cost) best = { cost, z: z - dir * 2.6 * -1, dir, tx, sx, D, line: on, hand: 0, t: 0 }; }
      best.z = Math.round(best.z / B) * B + best.dir * 2.7; this.plan = best; Snd.blip?.();
    },
    pilot(dt) {
      const p = this.plan, want = p.dir * Math.PI / 2, s = Math.sin(V.a), c = Math.cos(V.a); p.t += dt; let v = 38, vy, aim;
      if (!p.line) { const dx = p.sx - V.x, dz = p.z - V.z, d = Math.hypot(dx, dz); aim = Math.atan2(dx, dz); v = d > 300 ? 62 : 40; vy = clamp((2 + p.D * .42 + 14 - V.y) * .7, -24, 20); if (d < 46 || ((p.tx - V.x) * p.dir < p.D && Math.abs(dz) < 12)) p.line = true; if (p.t > 45) { this.plan = null; return null; } }
      if (p.line) { const go = (p.tx - V.x) * p.dir, dz = p.z - V.z; aim = Math.atan2(p.dir * 42, dz); const off = Math.abs(dz) > 5 || Math.abs(angDiff(V.a, want)) > .4, h = Math.max(0, go) * .42, y = ground(V.x, V.z) + (off ? Math.max(h, 34) : h); v = lerp(26, 42, smooth(8, 70, this.low)); vy = clamp((y - V.y) * 1.7 - (go > 0 && !off ? v * .42 : 0), -32, 14); if (go < 0 && !off) vy = Math.min(vy, -3); if (V.x * p.dir > 470 && this.low > 3) { this.land(); return null; } }
      // stay over whatever is ahead
      if (!p.line || this.low > 30) { let t = -99; for (const e of [14, 34, 58, 84]) t = Math.max(t, roof(V.x + s * e, V.z + c * e, 5)); if (t > V.y - 5) vy = Math.max(vy, clamp((t + 8 - V.y) * 1.3, 4, 30)); }
      this.P = damp(this.P, Math.asin(clamp(vy / Math.max(v, 30), -.75, .55)), 4, dt); return { st: clamp(angDiff(V.a, aim) * 2.4, -1, 1), v, vy };
    },

    // ---------- each picture ----------
    step(dt) {
      const R = G.R; if (this.on && !this.may() && !Ev.api.busy() && !Deals.on) this.bail(); this.k = damp(this.k, this.on, this.on ? 1.9 : 2.1, dt); if (this.k < .004) this.k = 0; const high = R?.sky && (this.on || this.k > .01) ? smooth(7, 85, V.y) : 0; this.air = damp(this.air, high, 1.8, dt); if (G.eye && R?.sky) this.air = smooth(7, 85, G.eye[0][1]); if (this.air < .002) this.air = 0;
      if (!this.on) { this.P = damp(this.P, 0, 9, dt); this.B = damp(this.B, 0, 9, dt); this.pow = damp(this.pow, 0, 5, dt); this.low = 0; }
      const tuck = this.on && (this.low > 9 || (this.t < 5 && this.low > .9 && !this.plan) || wetAt(V.x, V.z)) && !(this.plan?.line && this.low < 16) ? 1 : 0; this.fold = damp(this.fold, tuck, 4.4, dt); if (!tuck && this.fold < .004) this.fold = 0;
      this.button(); this.sound(); const s = Math.sin(V.a), c = Math.cos(V.a);
      if (this.on && dt) { const g = ground(V.x, V.z), w = wetAt(V.x, V.z), top = w ? R.waterY + .1 : g; if (V.y - top < 9) for (let n = dt * 50 * (1 - (V.y - top) / 9); n > 0; n--) { if (Math.random() > n) break; const a = Math.random() * TAU, r = 1.5 + Math.random() * 2; FX.emit(V.x + Math.sin(a) * r, top + .25, V.z + Math.cos(a) * r, Math.sin(a) * 7 + V.vx * .25, .6 + Math.random() * (w ? 3 : 1.2), Math.cos(a) * 7 + V.vz * .25, .4, 2.6, .8, w ? .5 : .3, w ? [.85, .92, 1] : [.72, .74, .8]); }
        if (Math.random() < dt * (V.boosting ? 46 : 12)) { const o = Math.random() < .5 ? .62 : -.62, d = 4.6 + Math.random(); FX.emit(V.x - s * d + c * o, V.y + .6, V.z - c * d - s * o, V.vx * .55 + (Math.random() - .5) * 3, this.vy * .6 + (Math.random() - .5) * 3, V.vz * .55 + (Math.random() - .5) * 3, .13, .05, .7, 1, [1, .5, .12]); } }
    },
    seat(f) { if (!beast) return; for (const w of beast.wheels) { w.x0 ??= w.p.position.x; w.p.rotation.z = f * Math.sign(w.x0) * -Math.PI / 2; w.p.position.x = w.x0 * (1 + f * .2); } const on = this.k > .01 || window.Quick?.hold; under.visible = rear.visible = pool.visible = !!on; },
    pose(dt) {
      if (!beast) return; const o = beast.root, f = this.fold, p = this.pow; if (this.on) { V.pitch = damp(V.pitch, 0, 4, dt); V.roll = damp(V.roll, 0, 4, dt); } if (!this.on && !f && !this.P && !this.k && !window.Quick?.hold) { if (this.posed) { this.posed = 0; this.seat(0); beast.shade.material.opacity = this.sh; } return; } this.posed = 1;
      o.rotation.x = V.pitch - this.P; o.rotation.z = V.roll - this.B; if (this.on) { o.position.y = V.y + .02 + Math.sin(G.t * 1.7) * .09 * smooth(1, 6, this.low) + (Math.random() - .5) * .02; beast.body.position.y = 0; } this.seat(f); for (const w of beast.wheels) w.p.position.y = lerp(w.p.position.y, w.y0 - .08, f);
      const fl = 1 + Math.sin(G.t * 71) * .09 + Math.sin(G.t * 43) * .08, b = Math.min(1, p * 1.5) * smooth(0, .3, this.k); under.material.color.setScalar(b * 1.25 * fl); under.scale.set(1, Math.max(.05, (.3 + p * .5) * fl), 1); rear.material.color.setScalar(b * 1.35 * fl); rear.scale.set(1, 1, Math.max(.05, (.3 + p * .9 + (V.boosting ? 1 : 0)) * fl));
      const g = this.on ? wetAt(V.x, V.z) ? G.R.waterY + .15 : ground(V.x, V.z) + .16 : V.y + .16, h = Math.max(0, V.y - g); pool.position.set(V.x, g, V.z); pool.scale.setScalar(9 + h * .9); pool.material.opacity = this.k * .75 * b * (1 - smooth(2, 24, h)); beast.shade.material.opacity = (this.sh ??= beast.shade.material.opacity) * (1 - smooth(.1, 1.6, h));
    },
    // the same chase camera as on the road, drawn out: further back, wider, and leaning with the van, with no cut on the way in or out
    cam(dt, tall, calm, cam, look) {
      const k = this.k; if (!k || G.onFoot || G.view === 2) return false; const c = G.cam, v = this.on ? this.v : Math.abs(V.f || 0), e = smooth(0, 1, k); c.hold = Math.max(0, c.hold - dt); if (!c.hold) { c.yaw = damp(c.yaw, 0, 2.4, dt); c.pitch = damp(c.pitch, .2, 1.5, dt); } c.va = c.va === undefined ? V.a : c.va + angDiff(c.va, V.a) * (1 - Math.exp(-lerp(4.6, 3.1, e) * dt)); c.a = c.va + c.yaw; c.pull = damp(c.pull || 0, calm ? 0 : V.boosting ? 2.6 : 0, 2, dt); c.lead = damp(c.lead || 0, this.B * 2.4 * e, 2.6, dt); c.tip = damp(c.tip || 0, calm ? 0 : Math.sin(this.B) * .46 * e, 3, dt);
      let d = (G.view === 1 ? (tall ? 8.6 : 6.9) : tall ? 11.4 : 9.6) + Math.min(1.5, v * .035) + e * (1.6 + v * .03) + c.pull; const low = clamp(c.pitch - this.P * .62 * e, -.55, 1.2), h0 = V.y + 2.35 - .4 * smooth(6, 32, v), dir = n => [V.x - Math.sin(c.a) * n * Math.cos(low), h0 + Math.sin(low) * n, V.z - Math.cos(c.a) * n * Math.cos(low)];
      for (let n = 4.6; n <= d; n += 1.2) { const [x, y, z] = dir(n); let b = false; each(x, z, .5, (o, top) => { if (!b && top > y && (o.hx > .5) && reach(o, x, z)[2] < .5) b = true; }); if (b) { d = Math.max(3.6, n - 1.2); break; } } c.d = c.d === undefined ? d : damp(c.d, d, d < c.d ? 14 : 3, dt); let [x, y, z] = dir(c.d); y = Math.max(y, ground(x, z) + .7, G.R.waterY + .6);
      c.x = x; c.z = z; c.y = lerp(c.y, y, 1 - Math.exp(-lerp(10, 13, e) * dt)); if (Math.abs(c.y - y) > 40) c.y = y; const L = c.lift || 0; G.shake = Math.max(0, (G.shake || 0) - dt * 1.4); const sh = calm ? 0 : G.shake * .42 + (V.boosting ? .03 : 0); cam.position.set(lerp(c.x, V.x - Math.sin(c.a) * 2, L) + (Math.random() - .5) * sh, c.y + L * L * 330 + (Math.random() - .5) * sh, lerp(c.z, V.z - Math.cos(c.a) * 2, L));
      const ah = lerp(1.5, 7, e); look.set(V.x + (Math.sin(c.a) * ah + Math.cos(c.a) * c.lead) * (1 - L), V.y + lerp((tall ? 1.9 : 1.75) + Math.sin(this.P) * 6 * e, 0, L), V.z + (Math.cos(c.a) * ah - Math.sin(c.a) * c.lead) * (1 - L)); cam.up.set(Math.cos(c.a) * c.tip * (1 - L), 1, -Math.sin(c.a) * c.tip * (1 - L)).normalize(); const fov = (tall ? 70 : 56) + (calm ? 4 : lerp(Math.min(12, v * .28), 5 + smooth(30, 112, v) * 17, e)); cam.fov = damp(cam.fov, fov, 4, dt); cam.updateProjectionMatrix(); cam.lookAt(look); return true;
    },
    // the button beside the pedals, and the height under the speed
    button() {
      if (!this.b) { const st = document.createElement('style'); st.textContent = '#ped #pFly{right:170px;top:2px;width:64px;height:64px;background:rgba(214,92,20,.82);border-color:#ffd9a8}#ped #pFly svg{width:28px;height:28px}#ped #pFly.on{background:#ffb02e;color:#1c1305}#alt{display:block;font-style:normal;font-size:16px;margin-top:-3px;color:#ffd9a8}#alt[hidden]{display:none}.pad #alt{font-size:1em}#ped.air #pDrift{display:none}'; document.head.append(st); const b = this.b = document.createElement('button'); b.id = 'pFly'; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 20V6m-6 6 6-6 6 6M5 3h14"/></svg><span>Fly</span>'; b.hidden = true; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.toggle(); }); b.addEventListener('click', e => { e.preventDefault(); if (!e.detail) this.toggle(); }); document.getElementById('ped').append(b); const a = this.a = document.createElement('i'); a.id = 'alt'; a.hidden = true; document.getElementById('mph').append(a); addEventListener('keydown', e => { if (e.key.toLowerCase() === 't' && !e.repeat && !e.metaKey && !e.ctrlKey && document.getElementById('menu').hidden) this.toggle(); }); }
      const show = !!(this.on || this.may()); if (this.b.hidden === show) this.b.hidden = !show; const t = !this.on ? 'Fly' : this.plan ? 'Landing' : 'Land'; if (this.lab !== t) { this.lab = t; this.b.lastChild.textContent = t; this.b.firstChild.firstChild.setAttribute('d', this.on ? 'M12 4v14m-6-6 6 6 6-6M5 21h14' : 'M12 20V6m-6 6 6-6 6 6M5 3h14'); this.b.classList.toggle('on', !!this.plan); this.b.parentNode.classList.toggle('air', !!this.on); }
      const up = this.k > .05; if (this.a.hidden === up) this.a.hidden = !up; if (up) { const ft = Math.max(0, V.y - .1) * FT, s = (ft > 100 ? Math.round(ft / 10) * 10 : Math.round(ft)).toLocaleString('en-US') + ' ft'; if (this.fs !== s) this.a.textContent = this.fs = s; }
      if (show && !this.hint && G.t > 2 && !Ev.api.busy() && Math.abs(V.f || 0) > 4) { this.hint = 1; if (!this.told) Ev.api.toast(Pad.on ? 'Press L3 and Beast takes off' : 'Tap Fly and Beast takes off', 4); }
    },
    sound() {
      const c = Snd.ctx; if (!c || !Snd.noise) return; if (this.ctx !== c) { this.ctx = c; const mk = (type, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = Snd.noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(Snd.out); s.start(0, Math.random()); return { b, g }; }; this.s1 = mk('lowpass', 210, .8); this.s2 = mk('bandpass', 900, .7); this.s3 = mk('bandpass', 420, .35); }
      const q = G.mode === 'play' ? this.k : 0, p = this.pow; if (!q && !this.loud) return; this.loud = q; Snd.set(this.s1.g.gain, q * (.1 + p * .34)); Snd.set(this.s1.b.frequency, 140 + p * 190); Snd.set(this.s2.g.gain, q * p * p * .11); Snd.set(this.s2.b.frequency, 650 + p * 900); Snd.set(this.s3.g.gain, q * Math.min(.2, this.v * .0019)); Snd.set(this.s3.b.frequency, 320 + this.v * 5);
    }
  };
}
