// What WebGPU adds: tens of thousands of snowflakes moved on the graphics chip, snow with real depth that tyres and
// boots press into, powder thrown up by the wheels, and snow that settles on Beast.
import * as W3 from './three.webgpu.min.js';
const { TSL } = W3, { Fn, If, uniform, uniformArray, texture, textureStore, sampler, vec2, vec3, vec4, float, int, uint, ivec2, uvec2, instancedArray, instanceIndex, positionGeometry, positionWorld, cameraPosition, cameraViewMatrix, cameraProjectionMatrix, varying, uv, hash, mix, wgsl, wgslFn } = TSL;
const V2 = () => new W3.Vector2(), V3 = () => new W3.Vector3(), V4 = () => new W3.Vector4();
const N = 1024, CELL = .05, SPAN = N * CELL, STAMP = 336, SEG = 6, DEEP = .17, REACH = 22, FLAKES = 36000, POWDER = 7000;
const DEEP_IN = { harmony: 1 }; // places where the snow has depth

const help = wgsl(`
fn sh(q:vec2f)->f32{ var p=fract(q*vec2f(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
fn sn2(p:vec2f)->f32{ let i=floor(p); var f=fract(p); f=f*f*(3.-2.*f); return mix(mix(sh(i),sh(i+vec2f(1.,0.)),f.x),mix(sh(i+vec2f(0.,1.)),sh(i+1.),f.x),f.y); }
`);
// height and colour of the ground, on exactly the triangles the game drives on. G: half size, cell, cells
const landF = wgslFn(`fn landF(p:vec2f, G:vec3f, T:texture_2d<f32>) -> vec4f { let u=clamp((p+G.x)/G.y,vec2f(0.),vec2f(G.z-.001)); let i=vec2i(floor(u)); let f=u-floor(u); let a=textureLoad(T,i,0); let b=textureLoad(T,i+vec2i(1,0),0); let c=textureLoad(T,i+vec2i(0,1),0); let d=textureLoad(T,i+vec2i(1,1),0); if(f.x+f.y<1.){ return a+(b-a)*f.x+(c-a)*f.y; } return d+(c-d)*(1.-f.x)+(b-d)*(1.-f.y); }`);
const noise = wgslFn('fn noiseF(p:vec2f) -> f32 { return sn2(p); }', [help]);
// one tyre or boot, drawn as a line from where it was to where it is. S: from, to; Q: half width, depth, distance so far, 1 for a tyre. returns pressed, pushed up
const stampF = wgslFn(`fn stampF(o:vec2f, p:vec2f, S:vec4f, Q:vec4f) -> vec2f { if(Q.x<=0.){ return o; } let ab=S.zw-S.xy; let l=length(ab); let k=clamp(dot(p-S.xy,ab)/max(l*l,1e-6),0.,1.); let e=p-(S.xy+ab*k); let d=length(e)+(sn2(p*19.)-.5)*.05; if(d>Q.x+.5){ return o; }
 let s=1.-smoothstep(Q.x-.03,Q.x+.05,d); var lug=0.; if(Q.w>.5){ let side=length(e); lug=step(.5,fract((Q.z+l*k)/.15+side*3.2))*smoothstep(.02,.05,side)*.22; }
 let ridge=smoothstep(Q.x,Q.x+.09,d)*(1.-smoothstep(Q.x+.1,Q.x+.34,d))*(.35+.95*sn2(p*7.)); let pr=max(o.x,s*Q.y*(1.-lug)); return vec2f(pr,max(o.y*(1.-s),ridge*Q.w*(1.-o.x))); }`, [help]);

export const Storm = {
  t: 0, drift: 0, bank: 0, dx: .9, dz: .43, coat: .5, on: true, flakes: FLAKES, seg: [], S: null,
  init(scene, r) {
    this.scene = scene; this.r = r; const u = this.u = { G: uniform(new W3.Vector3(10, 1, 1)), c: uniform(V2()), pc: uniform(V2()), so: uniform(V2()), fill: uniform(0), cen: uniform(V2()), water: uniform(-999), deep: uniform(0), dt: uniform(.016), t: uniform(0), cam: uniform(V3()), wind: uniform(V3()), van: uniform(V4()), vv: uniform(V3()), amb: uniform(new W3.Color()), sun: uniform(new W3.Color()), sd: uniform(V3()), cv: uniform(V3()), px: uniform(600), bk: uniform(0), bp: uniform(V3()), bd: uniform(V3()), head: uniform(0), emit: uniform(0), wind2: uniform(1) };
    const land0 = new W3.DataTexture(new Float32Array(4 * 4), 2, 2, W3.RGBAFormat, W3.FloatType); land0.needsUpdate = true; this.land = texture(land0); const m0 = new W3.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); m0.needsUpdate = true; this.mask = texture(m0);
    this.landAt = p => landF(p, u.G, this.land);
    // ---- the snow's memory: how far each 5 cm square has been pressed, and what was pushed up beside it ----
    const st = this.state = instancedArray(N * N, 'vec2'), px = this.px = new W3.StorageTexture(N, N); px.type = W3.HalfFloatType; px.format = W3.RGBAFormat; px.wrapS = px.wrapT = W3.RepeatWrapping; px.minFilter = px.magFilter = W3.LinearFilter; px.generateMipmaps = false;
    const A = this.A = uniformArray(Array.from({ length: SEG }, V4), 'vec4'), B = this.B = uniformArray(Array.from({ length: SEG }, V4), 'vec4');
    this.stamp = Fn(() => { const i = int(instanceIndex), c = ivec2(int(u.so.x).add(i.mod(STAMP)), int(u.so.y).add(i.div(STAMP))).toVar(), w = ivec2(c.x.bitAnd(N - 1), c.y.bitAnd(N - 1)).toVar(), at = st.element(w.y.mul(N).add(w.x)), o = at.toVar(), p = vec2(c).mul(CELL).toVar(); for (let k = 0; k < SEG; k++) o.assign(stampF(o, p, A.element(k), B.element(k))); at.assign(o); textureStore(px, uvec2(w), vec4(o, 0, 1)); })().compute(STAMP * STAMP);
    // new snow fills old tracks; squares that have just come into range start fresh
    this.refill = Fn(() => { const i = int(instanceIndex), w = ivec2(i.mod(N), i.div(N)), low = ivec2(u.c).sub(N / 2).toVar(), c = low.add(ivec2(w.x.sub(low.x).bitAnd(N - 1), w.y.sub(low.y).bitAnd(N - 1))).toVar(), d = vec2(c.sub(ivec2(u.pc))).toVar(), at = st.element(i), o = at.toVar(); o.assign(o.sub(u.fill).max(0)); If(d.x.lessThan(-N / 2).or(d.y.lessThan(-N / 2)).or(d.x.greaterThanEqual(N / 2)).or(d.y.greaterThanEqual(N / 2)), () => { o.assign(vec2(0)); }); at.assign(o); textureStore(px, uvec2(w), vec4(o, 0, 1)); })().compute(N * N);
    this.ptex = texture(px); this.B4 = 0; this.wipe = true;
  },
  // pressed-snow slope, depth and churn for the ground shader
  sampleP(p, dx = 0, dz = 0) { return this.ptex.sample(p.div(CELL).add(vec2(.5 + dx, .5 + dz)).div(N)).level(0).xy; },
  hgt(s) { return s.y.mul(.10).sub(s.x.mul(DEEP * .72)); },
  pressed() { const p = positionWorld.xz, e = 1.2, h = (a, b) => this.hgt(this.sampleP(p, a, b)), k = varying(this.edge()), s = this.sampleP(p).toVar(), gx = h(e, 0).sub(h(-e, 0)).div(CELL * 2 * e), gz = h(0, e).sub(h(0, -e)).div(CELL * 2 * e); return vec4(gx.mul(k), gz.mul(k), s.x.mul(k), s.x.mul(.55).add(s.y).min(1).mul(k)); },
  bare() { const p = positionWorld.xz, d = p.sub(this.u.cen).abs(); return float(1).sub(float(1).sub(d.x.max(d.y).smoothstep(REACH - 6, REACH - 1)).mul(this.mask.sample(p.add(this.u.G.x).div(this.u.G.x.mul(2))).level(0).x.smoothstep(.2, .6)).mul(this.u.deep)); },
  edge() { const d = this.pp().sub(this.u.cen).abs(); return float(1).sub(d.x.max(d.y).smoothstep(REACH - 5, REACH - .8)); },
  pp() { return positionGeometry.xz.add(this.u.cen); },
  packNormal() { const e = 2.2, p = this.pp(), h = (a, b) => this.landAt(p.add(vec2(a, b))).w; return varying(vec3(h(-e, 0).sub(h(e, 0)), e * 2, h(0, -e).sub(h(0, e))).normalize()); },
  tint() { return varying(this.landAt(this.pp()).xyz); },
  makePack() { // a fine grid that travels with you, denser in the middle
    const n = 216, P = new Float32Array((n + 1) ** 2 * 3), X = new Uint32Array(n * n * 6), w = i => { const v = i / n * 2 - 1; return v * 9.5 + v ** 3 * (REACH - 9.5); }; let k = 0; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { P[k++] = w(i); P[k++] = 0; P[k++] = w(j); } k = 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1; X.set((i + j) & 1 ? [a, c, b, b, c, d] : [a, c, d, a, d, b], k); k += 6; }
    const g = new W3.BufferGeometry(); g.setAttribute('position', new W3.BufferAttribute(P, 3)); g.setAttribute('normal', new W3.BufferAttribute(new Float32Array(P.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(new W3.BufferAttribute(X, 1));
    const m = snowGround({ noRock: 1 }); m.vertexColors = false; m.userData.pack = 1; m.customProgramCacheKey = () => 'ground""1,,,,pack'; const o = this.pack = new W3.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true;
    m.positionNode = Fn(() => { const p = this.pp().toVar(), l = this.landAt(p).toVar(), s = this.sampleP(p).toVar(), e = 2.2, ny = vec3(this.landAt(p.sub(vec2(e, 0))).w.sub(this.landAt(p.add(vec2(e, 0))).w), e * 2, this.landAt(p.sub(vec2(0, e))).w.sub(this.landAt(p.add(vec2(0, e))).w)).normalize().y;
      const k = this.edge().mul(this.mask.sample(p.add(this.u.G.x).div(this.u.G.x.mul(2))).level(0).x).mul(ny.smoothstep(.84, .92)).mul(l.w.sub(this.u.water).smoothstep(.05, .35)), top = float(DEEP).add(noise(p.mul(.55)).sub(.5).mul(.07)).add(this.hgt(s)); return vec3(p.x, l.w.add(mix(float(-.16), top, k)), p.y); })();
    this.scene.add(o);
  },
  enter(R, id) { // measure the new place: ground heights and colours, and where the snow must stay off roads, parking and houses
    this.R = R; this.id = id; const n = R.n + 1, D = new Float32Array(n * n * 4).fill(1); for (let i = 0; i < n * n; i++) D[i * 4 + 3] = R.H[i]; for (const t of R.tiles || []) { const c = t.g.attributes.color.array; let k = 0; for (let j = 0; j <= t.hh; j++) for (let i = 0; i <= t.w; i++, k += 3) { const o = ((t.J + j) * n + t.I + i) * 4; D[o] = c[k]; D[o + 1] = c[k + 1]; D[o + 2] = c[k + 2]; } }
    const T = R.__land || (R.__land = new W3.DataTexture(D, n, n, W3.RGBAFormat, W3.FloatType)); T.needsUpdate = true; this.land.value = T; this.u.G.value.set(R.half, R.cell, R.n); this.u.water.value = R.waterY;
    this.on = !!DEEP_IN[id]; if (this.on && !R.__mask) { const Z = 2048, c = document.createElement('canvas'); c.width = c.height = Z; const g = c.getContext('2d'), s = Z / R.def.size, X = v => (v + R.half) * s; g.fillStyle = '#fff'; g.fillRect(0, 0, Z, Z); g.lineCap = g.lineJoin = 'round';
      const rect = (x, z, hx, hz, a = 0) => { g.save(); g.translate(X(x), X(z)); g.rotate(-a); g.fillStyle = '#000'; g.fillRect(-hx * s, -hz * s, hx * 2 * s, hz * 2 * s); g.restore(); };
      for (const [o, v] of [[2.7, 170], [2.2, 90], [1.7, 0]]) { g.strokeStyle = `rgb(${v},${v},${v})`; for (const r of R.roads) { g.lineWidth = (r.hw + o) * 2 * s; g.beginPath(); r.S.forEach((p, i) => i ? g.lineTo(X(p.x), X(p.z)) : g.moveTo(X(p.x), X(p.z))); g.stroke(); } }
      for (const p of R.pads || []) rect(p.x, p.z, p.hx + .7, p.hz + .7); const seen = new Set(); for (const l of R.hash.values()) for (const o of l) if (!o.r && !seen.has(o) && o.hx > .8 && o.hz > .8) { seen.add(o); rect(o.x, o.z, o.hx + .1, o.hz + .1, o.a || 0); } for (const r of R.ramps) rect(r.x + r.s * r.len / 2, r.z + r.c * r.len / 2, r.w / 2 + .3, r.len / 2 + .8, Math.atan2(r.s, r.c));
      R.__mask = new W3.CanvasTexture(c); R.__mask.flipY = false; R.__mask.generateMipmaps = false; R.__mask.minFilter = W3.LinearFilter; }
    if (this.on) { this.mask.value = R.__mask; if (!this.pack) this.makePack(); } if (this.pack) this.pack.visible = this.on; this.u.deep.value = this.on ? 1 : 0; this.wipe = true; this.last = null;
    if (id === 'harmony') { Weather.to = .85; if (this.seen !== R) { Weather.k = .8; Weather.t = 90; } } this.seen = R;
  },
  // ---- falling snow and wheel powder ----
  fall(scene, su) {
    this.su = su; const u = this.u, P = this.P = instancedArray(FLAKES, 'vec4'), V = this.V = instancedArray(FLAKES, 'vec4'), BX = vec3(46, 24, 46), rnd = k => hash(instanceIndex.add(uint(k * 7919)));
    this.seed = Fn(() => { P.element(instanceIndex).assign(vec4(rnd(1).mul(46), rnd(2).mul(24), rnd(3).mul(46), 1)); V.element(instanceIndex).assign(vec4(0)); })().compute(FLAKES);
    this.move = Fn(() => {
      const p4 = P.element(instanceIndex), v4 = V.element(instanceIndex), p = p4.xyz.toVar(), r = rnd(5), v = vec3(0).toVar(), t = u.t;
      const a = p.mul(.23).add(vec3(t.mul(.31), t.mul(.17), 0)).toVar(), b = p.yzx.mul(.61).add(vec3(0, t.mul(.7), t.mul(.4))).toVar(); v.assign(u.wind.mul(r.mul(.5).add(.75)).add(vec3(a.y.sin().add(b.z.cos().mul(.6)), a.z.cos().mul(.35).add(b.x.sin().mul(.25)), a.x.sin().add(b.y.cos().mul(.6))).mul(u.wind2)).sub(vec3(0, r.mul(.9).add(1), 0)));
      // Beast pushes the air aside and drags flakes along behind it
      const d = p.sub(u.van.xyz), s = u.van.w.sin(), c = u.van.w.cos(), lx = d.x.mul(c).sub(d.z.mul(s)).toVar(), lz = d.x.mul(s).add(d.z.mul(c)).toVar(), ly = d.y.sub(1.5).toVar(), sp = u.vv.length(), side = lx.abs().smoothstep(3.6, .9).toVar(); side.assign(float(1).sub(lx.abs().smoothstep(.9, 3.6)));
      const wake = side.mul(float(1).sub(lz.negate().smoothstep(3, 13))).mul(lz.lessThan(-2.2).select(1, 0).toFloat()).mul(float(1).sub(ly.abs().smoothstep(1.2, 3))), bow = side.mul(float(1).sub(lz.sub(3).abs().smoothstep(.5, 3.2))).mul(float(1).sub(ly.abs().smoothstep(1.4, 3)));
      v.addAssign(u.vv.mul(wake.mul(.62))); v.addAssign(vec3(lz.mul(2.1).add(t.mul(9)).sin(), lx.mul(3).add(t.mul(11)).cos(), lz.mul(1.7).add(t.mul(8)).cos()).mul(wake).mul(sp).mul(.16)); v.addAssign(vec3(c, 0, s.negate()).mul(lx.sign()).mul(bow).mul(sp).mul(.42)); v.y.addAssign(bow.mul(sp).mul(.36));
      p.addAssign(v.mul(u.dt)); const q = p.sub(u.cam).add(BX.mul(.5)), k = q.div(BX).floor(); p.subAssign(k.mul(BX));
      const g = this.landAt(p.xz).w; If(p.y.lessThan(g), () => { p.y.addAssign(rnd(9).mul(14).add(6)); }); const inside = lx.abs().lessThan(1.08).and(lz.abs().lessThan(3.45)).and(d.y.greaterThan(.35)).and(d.y.lessThan(2.95));
      v4.assign(vec4(v, 0)); p4.assign(vec4(p, inside.select(0, 1))); })().compute(FLAKES);
    const m = new W3.NodeMaterial(); m.transparent = true; m.depthWrite = false; m.fog = false; const al = varying(float(0), 'v_al'), hot = varying(float(0), 'v_hot'), rr = rnd(5), shade = varying(rnd(6).mul(.25).add(.8));
    m.vertexNode = Fn(() => {
      const p = P.element(instanceIndex).toVar(), vel = V.element(instanceIndex).xyz, v = cameraViewMatrix.mul(vec4(p.xyz, 1)).toVar(), d = v.z.negate().max(.05).toVar(), w = cameraViewMatrix.mul(vec4(vel.sub(u.cv), 0)).xy.mul(1 / 70).toVar(), l = w.length().min(.5).toVar(), dir = w.div(w.length().max(1e-4)).toVar(), px = d.div(u.px).toVar(), s0 = rr.mul(rr).mul(.021).add(.011), s = s0.max(px.mul(1.5)).toVar(), len = s.add(l);
      const e = positionGeometry.xy, off = dir.mul(e.x.mul(len)).add(vec2(dir.y.negate(), dir.x).mul(e.y.mul(s)));
      al.assign(p.w.mul(d.smoothstep(.5, 1.6)).mul(float(1).sub(p.xyz.sub(u.cam).length().smoothstep(15, 23))).mul(s0.div(s).pow(1.15)).mul(s.div(len).pow(.55)).mul(1.15).min(1)); const r = p.xyz.sub(u.bp), a = r.dot(u.bd), rad = r.sub(u.bd.mul(a)).length(); hot.assign(u.bk.mul(a.greaterThan(0).select(1, 0).toFloat()).mul(float(1).sub(rad.smoothstep(a.mul(.08), a.mul(.24).add(.55)))).mul(float(1).sub(a.smoothstep(2, 34))));
      return cameraProjectionMatrix.mul(vec4(v.xy.add(off), v.zw)); })();
    m.fragmentNode = Fn(() => { const q = uv().sub(.5).length().mul(2), a = float(1).sub(q.smoothstep(.25, 1)).mul(al).toVar(); a.lessThan(.012).discard(); return vec4(u.amb.mul(shade).add(vec3(1.9, 1.55, 1.15).mul(hot)), a); })();
    const quad = (n, mat, order) => { const g = new W3.InstancedBufferGeometry(), q = new W3.PlaneGeometry(1, 1); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.instanceCount = n; const o = new W3.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o; };
    this.o = Snow.o = quad(FLAKES, m, 5);
    // powder: heavy clods that drop back and fine mist that hangs in the air
    const C = this.C = instancedArray(POWDER, 'vec4'), E = this.E = instancedArray(POWDER, 'vec4'); this.W = uniformArray(Array.from({ length: 4 }, V4), 'vec4');
    this.zero = Fn(() => { C.element(instanceIndex).assign(vec4(0, -999, 0, 0)); E.element(instanceIndex).assign(vec4(0)); })().compute(POWDER);
    this.puff = Fn(() => { const c4 = C.element(instanceIndex), e4 = E.element(instanceIndex), i = int(instanceIndex), nth = i.sub(int(u.head)).add(POWDER).mod(POWDER), fine = rnd(3).greaterThan(.45), R = k => hash(instanceIndex.add(uint(k * 7919)).add(uint(u.t.mul(977)))).toVar();
      If(nth.lessThan(int(u.emit)), () => { const wh = this.W.element(i.mod(4)), a = R(11), b = R(12), c = R(13), f = R(14), out = wh.w, side = vec3(u.van.w.cos(), 0, u.van.w.sin().negate()), sp = u.vv.length(); c4.assign(vec4(wh.xyz.add(u.vv.mul(u.dt).mul(f)).add(vec3(a.sub(.5).mul(.32), b.mul(.16).add(.06), c.sub(.5).mul(.32))), 1)); e4.assign(vec4(u.vv.mul(b.mul(.42).add(.12)).add(side.mul(out).mul(a.mul(sp.mul(.16).add(.8)).add(.3))).add(vec3(0, c.mul(sp.mul(.13).add(1.4)).add(.5), 0)), fine.select(f.mul(.5).add(.75), f.mul(.4).add(1.3)))); })
      .Else(() => { const v = e4.xyz.toVar(), p = c4.xyz.toVar(), air = u.wind.mul(.55); v.assign(mix(v, fine.select(air.add(vec3(0, -.25, 0)), v), fine.select(u.dt.mul(2.3), 0).toFloat().min(1))); v.y.subAssign(fine.select(.5, 8.5).toFloat().mul(u.dt)); v.addAssign(vec3(p.z.mul(2.3).add(u.t.mul(3)).sin(), 0, p.x.mul(2.1).add(u.t.mul(2.6)).cos()).mul(fine.select(1.3, 0).toFloat()).mul(u.dt)); p.addAssign(v.mul(u.dt)); const g = this.landAt(p.xz).w.add(.06); If(p.y.lessThan(g), () => { p.y.assign(g); v.mulAssign(vec3(.5, 0, .5)); }); c4.assign(vec4(p, c4.w.sub(u.dt.mul(e4.w)).max(0))); e4.assign(vec4(v, e4.w)); }); })().compute(POWDER);
    const k = new W3.NodeMaterial(); k.transparent = true; k.depthWrite = false; k.fog = false; const pa = varying(float(0), 'v_pa'), isF = varying(rnd(3).greaterThan(.45).select(1, 0).toFloat()), lit = varying(vec3(0), 'v_lit');
    k.vertexNode = Fn(() => { const p = C.element(instanceIndex).toVar(), age = float(1).sub(p.w).toVar(), f = isF, s = mix(rnd(8).mul(.045).add(.02), age.sqrt().mul(1.5).add(.22).mul(rnd(8).mul(.7).add(.6)), f), v = cameraViewMatrix.mul(vec4(p.xyz, 1)), d = v.z.negate(); pa.assign(p.w.greaterThan(0).select(1, 0).toFloat().mul(mix(float(.9), p.w.mul(p.w).mul(.1).mul(age.smoothstep(0, .06)), f)).mul(d.smoothstep(.4, 2.2))); const fw = p.xyz.sub(cameraPosition).normalize().dot(u.sd).max(0).pow(4); lit.assign(u.amb.mul(.95).add(u.sun.mul(fw.mul(.55).add(.13))));
      const rot = rnd(4).mul(6.28).add(age.mul(1.2)), e = positionGeometry.xy, q = vec2(e.x.mul(rot.cos()).sub(e.y.mul(rot.sin())), e.x.mul(rot.sin()).add(e.y.mul(rot.cos()))); return cameraProjectionMatrix.mul(vec4(v.xy.add(q.mul(s)), v.zw)).mul(p.w.greaterThan(0).select(1, 0).toFloat()); })();
    k.fragmentNode = Fn(() => { const q = uv().sub(.5).mul(2), r = q.length(), n = noise(uv().mul(5).add(vec2(varying(rnd(4)).mul(40), 0))), a = float(1).sub(r.smoothstep(mix(float(.5), float(.05), isF), 1)).mul(mix(float(1), n.mul(1.3).add(.25), isF)).mul(pa).toVar(); a.lessThan(.004).discard(); return vec4(lit, a); })(); this.po = quad(POWDER, k, 6); this.fresh = true;
  },
  beamNoise(p) { return noise(p.xz.mul(.9).add(p.y.mul(.7)).add(vec2(this.u.t.mul(-1.6), this.u.t.mul(.5)))).mul(1.1).add(.45); },
  step(dt, cam) {
    const R = G.R; if (!R) return; if (R !== this.R) this.enter(R, G.rid); const u = this.u, w = Weather.k, V = G.van, F = G.foot; dt = Math.min(dt, .05); this.dt = dt; this.t += dt; u.t.value = this.t % 4096; u.dt.value = dt; const gust = 1 + Math.sin(this.t * .43) * .28 + Math.sin(this.t * 1.13) * .14;
    this.drift = smooth(.3, .95, w) * lerp(.7, .45, Sky.night); this.bank = smooth(.35, 1, w) * .8; const sp = lerp(.5, 7.2, w * w) * gust; u.wind.value.set(this.dx * sp, -lerp(.2, 1.1, w), this.dz * sp); u.wind2.value = lerp(.35, 1.5, w); this.dv = Math.hypot(V.vx, V.vz);
    u.van.value.set(V.x, V.y, V.z, V.a); u.vv.value.set(V.vx, 0, V.vz); const f = cam.getWorldDirection(this.fw || (this.fw = V3())); u.cam.value.copy(cam.position).addScaledVector(f, 11); u.cam.value.y = cam.position.y + f.y * 6 + 1.5; const L = this.lc || (this.lc = cam.position.clone()); if (dt > 0) { u.cv.value.copy(cam.position).sub(L).divideScalar(dt); if (u.cv.value.length() > 90) u.cv.value.set(0, 0, 0); } L.copy(cam.position);
    u.px.value = this.r.domElement.height / 2 / Math.tan(cam.fov * Math.PI / 360); const hz = this.scene.fog.color; u.amb.value.set('#eef4ff').multiplyScalar(lerp(1, .32, Sky.night)).lerp(hz, .35).multiplyScalar(1.12); u.sun.value.copy(Sky.light.color).multiplyScalar(Sky.light.intensity * .35); u.sd.value.copy(Sky.sunDir); u.bk.value = this.su.bk.value; u.bp.value.copy(this.su.bp.value); u.bd.value.copy(this.su.bd.value);
    this.flakes = Math.round(FLAKES * lerp(.16, 1, smooth(.05, .85, w)) * (Snow.k || 1)); this.o.geometry.instanceCount = this.flakes; if (dt > 0) this.coat = clamp(this.coat + dt * (w * .02 - smooth(6, 26, this.dv) * .05), .12, 1);
    // tyres and boots
    const s = Math.sin(V.a), c = Math.cos(V.a), wheels = [[.93, 2.2], [-.93, 2.2], [.93, -2.05], [-.93, -2.05]].map(([x, z]) => [V.x + c * x + s * z, V.z - s * x + c * z]), down = V.air < .08 && !(V.y - R.h(V.x, V.z) > .14), off = !V.road && V.snow && down && !G.onFoot; let hop = false; const Q = this.last; this.run = (this.run || 0) + this.dv * dt;
    this.A.array.forEach((a, i) => { const b = this.B.array[i]; b.set(0, 0, 0, 0); if (i < 4) { const p = wheels[i], q = Q ? Q[i] : p, l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l > 4) hop = true; a.set(q[0], q[1], p[0], p[1]); if (down && l < 4) b.set(.17, 1, this.run - this.dv * dt, 1); } });
    this.last = wheels; if (G.onFoot) { const k = Math.floor(G.crew[G.save.who]?.ph / Math.PI - .12), sd = k % 2 ? -1 : 1; if (k !== this.foot) { this.foot = k; const fx = Math.sin(F.a), fz = Math.cos(F.a), x = F.x + fx * .1 + fz * .1 * sd, z = F.z + fz * .1 - fx * .1 * sd; this.A.array[4].set(x - fx * .1, z - fz * .1, x + fx * .1, z + fz * .1); this.B.array[4].set(.075, .92, 0, 0); } }
    const me = G.onFoot ? F : V, cx = Math.round(me.x / CELL), cz = Math.round(me.z / CELL); u.so.value.set(cx - STAMP / 2, cz - STAMP / 2); const g9 = .088; u.cen.value.set(Math.round(me.x / g9) * g9, Math.round(me.z / g9) * g9); this.cc = [Math.round(cx / 64) * 64, Math.round(cz / 64) * 64]; this.fillT = (this.fillT || 0) + dt; if (hop) this.wipe = true;
    let e = 0; if (off && dt > 0) { e = (this.dv > 2 ? 14 + this.dv * 4.5 : 0) * (1 + Math.min(2, (V.slip || 0) * 2.5)) * dt * 7; } else if (V.road && down && this.dv > 8 && !G.onFoot) e = this.dv * 5 * dt * w; this.ea = Math.min(400, (this.ea || 0) + e); const n = Math.floor(this.ea); this.ea -= n; this.hd = ((this.hd || 0) + (this.ln || 0)) % POWDER; this.ln = n; u.head.value = this.hd; u.emit.value = n; if (n) this.hot = 3.2; this.hot = (this.hot || 0) - dt; this.po.visible = this.hot > 0; this.W.array.forEach((a, i) => { const p = wheels[i]; a.set(p[0], V.y + .06, p[1], i % 2 ? -1 : 1); }); this.todo = true;
  },
  compute(r) {
    if (!this.todo) return; this.todo = false; const u = this.u; if (this.fresh) { this.fresh = false; r.compute(this.seed); r.compute(this.zero); }
    if (this.dt > 0) { this.move.count = this.flakes; r.compute(this.move); if (this.hot > 0) r.compute(this.puff); }
    if (!this.on) return; const [x, z] = this.cc; if (this.wipe) { u.c.value.set(x, z); u.pc.value.set(x + 9e4, z); u.fill.value = 1; r.compute(this.refill); u.pc.value.set(x, z); this.wipe = false; this.fillT = 0; }
    else if (x !== u.c.value.x || z !== u.c.value.y || this.fillT > 1) { u.pc.value.copy(u.c.value); u.c.value.set(x, z); u.fill.value = this.fillT * lerp(.0008, .0055, Weather.k); this.fillT = 0; r.compute(this.refill); }
    if (this.B.array.some(b => b.x > 0)) r.compute(this.stamp);
  }
};
