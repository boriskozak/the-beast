// The playable people. Face looks along +z.
'use strict';
const CREW = [
  { id: 'colin', name: 'Colin', role: 'Owner of Beast', perk: 'Pitmaster', perkText: 'Wider sweet spot on the smoker', bg: ['#e0662f', '#5b1f3d'] },
  { id: 'sam', name: 'Sam', role: 'Smooth operator', perk: 'Grip', perkText: 'Beast holds the road harder in corners', bg: ['#2f9fc4', '#123a63'] },
  { id: 'jonny', name: 'Jonny', role: 'Party up front', perk: 'Full send', perkText: 'Boost burns slower and jumps pay double', bg: ['#e8b22e', '#a5324a'] },
  { id: 'mike', name: 'Mike', role: 'First one packed', perk: 'Quick start', perkText: 'Beast pulls away harder', bg: ['#4f8f6a', '#17463c'], late: 'humans3' },
  { id: 'boris', name: 'Boris', role: 'Trip planner', perk: 'Second wind', perkText: 'Boost refills on its own, four times as fast', bg: ['#8a6bd1', '#33265f'], late: 'humans6' },
  { id: 'shawn', name: 'Dr Shawn', role: 'Always on call', perk: 'On call', perkText: 'Gets paged to the ER for cash, day or night', bg: ['#3fb0a0', '#12403f'], late: 'humans4' }
];
const HATS = { brendan: J => flatCap(J), c2: J => beanie(J, '#c8452f', '#efe6d4'), c5: J => beanie(J, '#e9e2d2', '#3f6f7c') }; // see band.js
const unb64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
function bodyGeo(d) { // unpack one sculpted mesh from bodies.js
  const q = new Uint16Array(unb64(d.p)), r = new Uint8Array(unb64(d.r)), n = q.length / 3, k = 2.2 / 65535, P = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint8Array(n * 4), W = new Float32Array(n * 4), lin = new Float32Array(256);
  for (let i = 0; i < 256; i++) { const v = i / 255; lin[i] = v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }
  for (let i = 0; i < n; i++) { P[i * 3] = q[i * 3] * k - .7; P[i * 3 + 1] = q[i * 3 + 1] * k; P[i * 3 + 2] = q[i * 3 + 2] * k - .35; for (let a = 0; a < 3; a++) C[i * 3 + a] = lin[r[i * 6 + a]]; I[i * 4] = r[i * 6 + 3]; I[i * 4 + 1] = r[i * 6 + 4]; W[i * 4] = r[i * 6 + 5] / 255; W[i * 4 + 1] = 1 - W[i * 4]; }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('color', new T3.BufferAttribute(C, 3)); g.setAttribute('skinIndex', new T3.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new T3.BufferAttribute(W, 4)); g.setIndex(new T3.BufferAttribute(n > 65535 ? new Uint32Array(unb64(d.i)) : new Uint16Array(unb64(d.i)), 1)); g.computeVertexNormals(); return g;
}
function flip(g) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) for (const n of ['position', 'normal', 'uv']) { const a = g.attributes[n], k = a.itemSize; for (let c = 0; c < k; c++) { const t = a.array[(i + 1) * k + c]; a.array[(i + 1) * k + c] = a.array[(i + 2) * k + c]; a.array[(i + 2) * k + c] = t; } } }
const HEAD = [0, 1.655, .012], ARM_A = .62;
function eyewear(id) { // in head space, eye line at y=0
  const h = new T3.Group(), F = [];
  if (id === 'sam') { for (const s of [1, -1]) { const sh = new T3.Shape(); sh.moveTo(-.027, .017); sh.lineTo(.03, .02); sh.quadraticCurveTo(.032, -.004, .02, -.019); sh.quadraticCurveTo(0, -.026, -.018, -.018); sh.quadraticCurveTo(-.028, -.006, -.027, .017); const e = new T3.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: true, bevelSize: .003, bevelThickness: .002, bevelSegments: 2 }); if (s < 0) { e.scale(-1, 1, 1); flip(e); } F.push(xf(e, s * .033, .001, .1, .06, s * .2)); F.push(boxG(.004, .009, .1, s * .073, .011, .045, 0, s * -.1)); } F.push(boxG(.014, .006, .005, 0, .011, .107)); h.add(mesh(mergeGeos(F), M('#060607', .12, .1), false)); }
  if (id === 'mike') { const G2 = []; for (const s of [1, -1]) { const sh = new T3.Shape(); sh.moveTo(-.026, .016); sh.quadraticCurveTo(0, .023, .028, .017); sh.quadraticCurveTo(.035, -.006, .02, -.024); sh.quadraticCurveTo(.004, -.036, -.014, -.024); sh.quadraticCurveTo(-.028, -.008, -.026, .016); const e = new T3.ExtrudeGeometry(sh, { depth: .002, bevelEnabled: true, bevelSize: .0015, bevelThickness: .001, bevelSegments: 1 }), r = new T3.ExtrudeGeometry(sh, { depth: .001, bevelEnabled: true, bevelSize: .0035, bevelThickness: .001, bevelSegments: 1 }); for (const q of [e, r]) if (s < 0) { q.scale(-1, 1, 1); flip(q); } G2.push(xf(e, s * .033, .001, .1015, .06, s * .2)); F.push(xf(r, s * .033, .001, .0995, .06, s * .2), boxG(.003, .005, .1, s * .073, .011, .045, 0, s * -.1)); } F.push(boxG(.02, .003, .003, 0, .014, .104)); h.add(mesh(mergeGeos(G2), M('#15161a', .06, .35), false), mesh(mergeGeos(F), M('#2a2b2f', .3, .8), false)); }
  if (id === 'jonny') { const g = surfGeo(30, 8, (u, v) => { const a = lerp(-1.12, 1.12, u), y = lerp(-.026, .026, v) * lerp(1, .6, (Math.abs(a) / 1.12) ** 2) + (v < .5 ? smooth(.16, 0, Math.abs(a)) * .02 : 0); return [Math.sin(a) * .083, .003 + y, Math.cos(a) * .1 + .013]; }); h.add(new T3.Mesh(g, new T3.MeshStandardMaterial({ map: canvasTex(128, 32, (c, w, hh) => { const r = c.createLinearGradient(0, 0, w, hh); ['#6a35c9', '#2456d8', '#19b8d8', '#e05aa8', '#3b6be8'].forEach((q, i) => r.addColorStop(i / 4, q)); c.fillStyle = r; c.fillRect(0, 0, w, hh); }), roughness: .08, metalness: .75, side: T3.DoubleSide, envMapIntensity: 1.6 }))); for (const s of [1, -1]) F.push(boxG(.005, .01, .08, s * .079, .008, .018)); h.add(mesh(mergeGeos(F), M('#f1e9ea', .5), false)); }
  if (id === 'colin') { const E = []; for (const s of [1, -1]) { const e = new T3.SphereGeometry(.0128, 28, 40).rotateX(Math.PI / 2), p = e.attributes.position, c = new Float32Array(p.count * 3), k = new T3.Color(); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i)), f = p.getZ(i) > 0; k.set(f && r < .003 ? '#08090b' : f && r < .0058 ? '#4f7f9f' : f && r < .0066 ? '#2b4557' : '#e9e4dd'); c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; } e.setAttribute('color', new T3.BufferAttribute(c, 3)); E.push(e.translate(s * .0315 * 1.09, -.001, .0725)); } h.add(mesh(mergeGeos(E), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .12, envMapIntensity: 1 }), false)); }
  return h;
}
// skin that lets light through a little, with pores and an oily sheen; cloth with weave and soft edges
const finish = m => { m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float zone; varying float vZ; varying vec3 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position; vZ=zone;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vZ; varying vec3 vR; float skK,hrK,bmp; float hf(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }')
  .replace('#include <color_fragment>', `#include <color_fragment>
{ skK=1.-step(.5,vZ); hrK=step(5.5,vZ); float nr=smoothstep(5.,1.2,length(vViewPosition)); float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11)); bmp=lum*mix(.006,.0022,skK)*(1.-hrK); float a=hf(floor(vR*900.)); diffuseColor.rgb*=mix(1.,mix(.9+.2*a,.97+.06*a,skK),nr); }`)
  .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor+.05,.52,skK),.5,hrK);')
  .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float dt=dot(sx,r1); vec3 gr=sign(dt)*(dFdx(bmp)*r1+dFdy(bmp)*r2); normal=normalize(abs(dt)*normal-gr*smoothstep(10.,3.,length(vViewPosition))); }')
  .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float rm=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.); reflectedLight.indirectDiffuse+=reflectedLight.indirectDiffuse*rm*(1.-skK*.5)+reflectedLight.directDiffuse*rm*.35; reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.09,.026,.014)*skK*length(directLight.color)*.35; }'); }; m.customProgramCacheKey = () => 'finish'; return m; };
function humanGeo(d) { const n = d.n, q = new Uint16Array(unb64(d.p)), k = 2.2 / 65535, P = new Float32Array(n * 3), r = new Uint8Array(unb64(d.w)), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), z = new Float32Array(n); for (let i = 0; i < n; i++) { P[i * 3] = q[i * 3] * k - .8; P[i * 3 + 1] = q[i * 3 + 1] * k - .1; P[i * 3 + 2] = q[i * 3 + 2] * k - .6; for (let j = 0; j < 4; j++) { si[i * 4 + j] = r[i * 9 + j]; sw[i * 4 + j] = r[i * 9 + 4 + j]; } z[i] = r[i * 9 + 8]; }
  const g = new T3.BufferGeometry(), A = (m, a, c, nm) => g.setAttribute(m, new T3.BufferAttribute(a, c, nm)); A('position', P, 3); A('normal', new Int8Array(unb64(d.m)), 3, true); A('uv', new Uint16Array(unb64(d.u)), 2, true); A('skinIndex', si, 4); A('skinWeight', sw, 4, true); A('zone', z, 1); g.setIndex(new T3.BufferAttribute(d.big ? new Uint32Array(unb64(d.i)) : new Uint16Array(unb64(d.i)), 1)); return g; }
// one stride, from heel strike to heel strike, in degrees: hip forward, knee bend, and how far the toes point down
const GAIT = { hip: [[0, 27, 38], [.1, 22, 31], [.2, 13, 13], [.35, -4, -17], [.5, -17, -14], [.6, -9, 12], [.73, 17, 46], [.87, 29, 52]], knee: [[0, 4, 20], [.1, 16, 40], [.2, 12, 37], [.35, 5, 17], [.5, 14, 52], [.6, 38, 96], [.73, 62, 98], [.87, 24, 52]], foot: [[0, -17, -8], [.1, 0, 0], [.2, 0, 3], [.35, 3, 38], [.5, 26, 66], [.6, 50, 78], [.73, 38, 50], [.87, -4, 8]] };
function gait(part, t, run) { const G = GAIT[part], n = G.length, v = i => { const q = G[(i + n) % n]; return lerp(q[1], q[2], run); }, at = i => G[(i + n) % n][0] + Math.floor(i / n); t = ((t % 1) + 1) % 1; let i = n - 1; while (i > 0 && G[i][0] > t) i--; const a = at(i), b = at(i + 1), u = (t - a) / (b - a), m0 = (v(i + 1) - v(i - 1)) / (b - at(i - 1)) * (b - a), m1 = (v(i + 2) - v(i)) / (at(i + 2) - a) * (b - a); return ((2 * u ** 3 - 3 * u * u + 1) * v(i) + (u ** 3 - 2 * u * u + u) * m0 + (3 * u * u - 2 * u ** 3) * v(i + 1) + (u ** 3 - u * u) * m1) * Math.PI / 180; }
// the models come without an ankle: the foot is taken out of the shin here
function ankles(g, J) { const p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight; for (let i = 0; i < p.count; i++) { const y = p.getY(i), f = smooth(J.foot[1] + .055, J.foot[1] + .005, y); if (f <= 0) continue; for (let j = 0; j < 4; j++) { const b = si.array[i * 4 + j]; if ((b !== 7 && b !== 9) || !sw.array[i * 4 + j]) continue; let k = 0; for (let q = 1; q < 4; q++) if (sw.array[i * 4 + q] < sw.array[i * 4 + k]) k = q; if (k === j) continue; const w = sw.array[i * 4 + j], m = Math.round(w * f), lost = sw.array[i * 4 + k]; si.array[i * 4 + k] = b === 7 ? 11 : 12; sw.array[i * 4 + k] = m; sw.array[i * 4 + j] = w - m + lost; break; } } }
function makePerson(id) {
  const H = HUMANS[id], J = H.J, h0 = J.hips[1], hz = J.hips[2], g = new T3.Group(), B = (x, y, z = 0) => { const b = new T3.Bone(); b.position.set(x, y, z); return b; };
  const hips = B(0, h0, hz), torso = B(0, 0), head = B(0, J.neck[1] - h0, J.neck[2] - hz); g.add(hips); hips.add(torso); torso.add(head);
  const limb = (par, s, p, e, turn) => { const a = B(s * p[0], p[1] - h0, p[2] - hz), v = new T3.Vector3(s * (e[0] - p[0]), e[1] - p[1], e[2] - p[2]).applyAxisAngle(new T3.Vector3(0, 0, 1), -turn), c = B(v.x, v.y, v.z); par.add(a); a.add(c); a.rotation.z = turn; return { a, c }; };
  const aL = limb(torso, 1, J.sh, J.el, ARM_A), aR = limb(torso, -1, J.sh, J.el, -ARM_A), lL = limb(hips, 1, J.hip, J.knee, 0), lR = limb(hips, -1, J.hip, J.knee, 0), ankle = (l, s) => { const b = B(s * (J.foot[0] - J.knee[0]), J.foot[1] - J.knee[1], J.foot[2] - J.knee[2]); l.c.add(b); return b; }, fL = ankle(lL, 1), fR = ankle(lR, -1); g.updateMatrixWorld(true);
  const map = TEX['ppl_' + id], mat = finish(new T3.MeshStandardMaterial({ map, alphaTest: .42, side: T3.DoubleSide, roughness: .8, envMapIntensity: .55 }));
  const hg = humanGeo(H.hi); ankles(hg, J); if (HATS[id]) tuckHair(hg, J);
  const m = new T3.SkinnedMesh(hg, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); m.bind(new T3.Skeleton([torso, head, aL.a, aL.c, aR.a, aR.c, lL.a, lL.c, lR.a, lR.c, hips, fL, fR]), m.matrixWorld);
  if (id === 'mike') { const b = mesh(new T3.TorusGeometry(.0335, .006, 8, 26).scale(.86, .86, 1.7), M('#1f3fae', .6), false), d = new T3.Vector3(J.hand[0] - J.el[0], J.hand[1] - J.el[1], J.hand[2] - J.el[2]).applyAxisAngle(new T3.Vector3(0, 0, 1), -ARM_A); b.position.copy(d).multiplyScalar(.93); b.quaternion.setFromUnitVectors(new T3.Vector3(0, 0, 1), d.normalize()); aL.c.add(b); }
  if (id === 'sam' || id === 'jonny' || id === 'mike') { const ew = eyewear(id); ew.position.set(0, J.eye[1] - J.neck[1], J.eye[2] - .082 - J.neck[2]); ew.scale.setScalar(.98); head.add(ew); }
  if (HATS[id]) { const h = HATS[id](J); h.position.set(0, -J.neck[1], -J.neck[2]); head.add(h); }
  if (id === 'shawn') Shawn.dress({ g: hg, J, head, torso, h0, hz });
  if (id === 'brendan') { const c = chains(hg, J); c.position.set(0, -h0, -hz); torso.add(c); }
  { const sh = new T3.Mesh(new T3.PlaneGeometry(.95, .8).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ map: TEX.puff, color: '#000', transparent: true, opacity: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 })); sh.position.y = .035; g.add(sh); g.userData.sh = sh; }
  const arm = (o, s) => ({ o, S: new T3.Vector3(s * J.sh[0], J.sh[1] - h0, J.sh[2] - hz), v: o.c.position.clone(), h: new T3.Vector3(s * (J.hand[0] - J.el[0]), J.hand[1] - J.el[1], J.hand[2] - J.el[2]).applyAxisAngle(new T3.Vector3(0, 0, 1), -s * ARM_A) });
  const p = { mesh: m, J, h0, ikL: arm(aL, 1), ikR: arm(aR, -1), id, g, hips, torso, head, aL, aR, lL, lR, fL, fR, ph: Math.random() * 6 };
  p.pose = (t, speed, mode) => {
    hips.rotation.set(0, 0, 0); hips.position.x = 0; hips.position.z = hz; fL.rotation.set(0, 0, 0); fR.rotation.set(0, 0, 0);
    g.userData.sh.visible = mode !== 'sit' && mode !== 'wheel';
    if (mode === 'sit' || mode === 'wheel') { // seated; hips are placed by whoever seats them
      const q = t + p.g.id * 1.7, talk = mode === 'sit' ? Math.max(0, Math.sin(q * .55)) : 0; hips.position.y = h0; torso.rotation.set(-.12, 0, 0); head.rotation.set(.08 + Math.sin(q * 2.3) * .03 * talk, mode === 'sit' ? Math.sin(q * .37) * .5 : Math.sin(q * .3) * .12, 0); lL.a.rotation.set(-1.42, 0, .1); lR.a.rotation.set(-1.42, 0, -.1); lL.c.rotation.x = lR.c.rotation.x = mode === 'sit' ? 1.38 : 1.05;
      if (mode === 'wheel') { aL.a.rotation.set(-.95, 0, -.1); aR.a.rotation.set(-.95, 0, .1); aL.c.rotation.set(-.5, 0, -.12); aR.c.rotation.set(-.5, 0, .12); } else { aL.a.rotation.set(-.35, 0, .16); aR.a.rotation.set(-.35 - talk * .45, 0, -.16); aL.c.rotation.set(-1.0, 0, -.3); aR.c.rotation.set(-1.0 - talk * (.5 + Math.sin(q * 3.1) * .35), 0, .3 * (1 - talk)); } return;
    }
    const go = window.Moves && Moves.go(p, speed); if (go) speed = 0; // js/motion.js takes the walking over once it is here
    const w = Math.min(1, speed / 1.2), run = smooth(2.2, 4.6, speed), k = p.ph / TAU, c1 = Math.cos(p.ph); let low = 0;
    [[lL, fL, 0, 1], [lR, fR, .5, -1]].forEach(([l, f, o, s]) => { const h = gait('hip', k + o, run) * w, n = gait('knee', k + o, run) * w, pitch = gait('foot', k + o, run) * w, foot = lerp(.112, lerp(.062, .04, run), w), tilt = Math.atan((J.foot[0] - foot) / (J.hip[1] - J.foot[1]));
      l.a.rotation.set(-h, 0, -s * tilt); l.c.rotation.set(n, 0, 0); f.rotation.set(clamp(pitch + h - n, -.5, .95), 0, s * tilt * .9);
      const L1 = J.hip[1] - J.knee[1], L2 = J.knee[1] - J.foot[1], real = f.rotation.x - h + n, y = -(L1 * Math.cos(h) + L2 * Math.cos(h - n)) - J.foot[1] * Math.cos(real) - Math.max(.15 * Math.sin(real), -.055 * Math.sin(real)), q = Math.exp(-y / .02); l.y = y; l.q = q; });
    low = (lL.y * lL.q + lR.y * lR.q) / (lL.q + lR.q); const fly = ((k % .5) + .5) % .5, hop = fly > .33 ? Math.sin((fly - .33) / .17 * Math.PI) * .03 * run * w : 0; hips.position.y = h0 - J.hip[1] - lerp(-J.hip[1], low, Math.min(1, w * 3)) + hop; hips.position.x = -Math.cos(p.ph - 1.1) * -.014 * w * (1 - run * .5);
    hips.rotation.set(0, -.08 * c1 * w, 0); torso.rotation.set(lerp(.03, .15, run) * w, .12 * c1 * w, 0); head.rotation.set(-run * .09 * w, -.05 * c1 * w, 0);
    // arms: elbows stay bent and near the ribs, and travel a little further back than forward
    const sw = lerp(.27, .36, run) * w, back = run * .2 * w, el = lerp(.16, lerp(.3, 1.52, run), w), out = lerp(.11, .09, run * w); aL.a.rotation.set(c1 * sw + back, 0, out); aR.a.rotation.set(-c1 * sw + back, 0, -out); aL.c.rotation.set(-el + c1 * .14 * w, 0, -.24 * run); aR.c.rotation.set(-el - c1 * .14 * w, 0, .24 * run);
    if (w < .05) {
      const br = Math.sin(t * 1.7 + p.g.id); torso.rotation.x = br * .012; head.rotation.y = Math.sin(t * .43 + p.g.id * 2) * .28;
      if (mode === 'cook') { aR.a.rotation.set(-.95 + Math.sin(t * 2.2) * .1, 0, -.12); aR.c.rotation.x = -.6 + Math.sin(t * 2.2) * .2; head.rotation.x = .22; }
      if (mode === 'chill') { aR.a.rotation.set(-.5, 0, -.1); aR.c.rotation.x = -1.6 - Math.max(0, Math.sin(t * .5 + p.g.id)) * .5; }
      if (mode === 'cross') { aL.a.rotation.set(-.62, 0, -.1); aL.c.rotation.set(-1.35, 0, -.8); aR.a.rotation.set(-.62, 0, .1); aR.c.rotation.set(-1.5, 0, .8); }
      else if (mode === 'rock') { aR.a.rotation.set(-2.5, 0, -.35); aR.c.rotation.x = -.5; torso.rotation.set(-.12, 0, -.12); head.rotation.set(-.2, .3, .12); lL.a.rotation.set(-.1, 0, -.01); lR.a.rotation.set(.05, 0, .01); aL.a.rotation.set(.1, 0, .45); }
      else if (mode === 'hip') { aL.a.rotation.set(.2, 0, .55); aL.c.rotation.set(-1.0, 0, -1.1); }
    }
    if (go) Moves.step(p, go);
  };
  p.turn = v => window.Moves ? Moves.rate(p, v) : lerp(3.84, 1.87, smooth(1.8, 5, v)); // how far p.ph turns per metre walked
  p.pose(0, 0, ''); return p;
}
