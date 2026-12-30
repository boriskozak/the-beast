// Runs the game in ../js/ on WebGPU. The game code is not changed: this file swaps what it draws with.
//   setup()    before the game scripts: a THREE that hands out one ready WebGPU renderer
//   install()  after the game scripts, before game.js: shaders, sky, particles and the finishing pass
import * as W3 from './three.webgpu.min.js';
import * as S from './wgsl.js';
import { Storm } from './storm.js';
const { TSL } = W3, { Fn, uniform, texture, sampler, vec2, vec3, vec4, float, attribute, positionGeometry, positionLocal, positionView, positionWorld, normalGeometry, normalLocal, normalViewGeometry, normalWorldGeometry, normalView, cameraPosition, cameraViewMatrix, modelWorldMatrix, materialColor, materialNormal, materialRoughness, materialMetalness, materialClearcoat, materialEmissive, materialOpacity, vertexColor, uv, output, diffuseColor, screenUV, screenCoordinate, varying, instanceIndex, negateOnBackSide, frontFacing, instancedBufferAttribute, transformNormalToView, positionViewDirection, mix, renderGroup, cameraProjectionMatrix, modelViewMatrix, wgslFn } = TSL;

let renderer = null;
export async function setup(canvas) {
  if (!navigator.gpu) throw new Error('no WebGPU'); const ad = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!ad) throw new Error('no WebGPU adapter');
  renderer = new W3.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance', requiredLimits: {} });
  await renderer.init(); if (!renderer.backend.isWebGPUBackend) throw new Error('WebGPU did not start');
  const info = ad.info || {}; const own = (k, v) => Object.defineProperty(renderer, k, { value: v, writable: true, configurable: true }); own('getContext', () => ({ getExtension: () => null, getParameter: () => [info.vendor, info.architecture, info.description].filter(Boolean).join(' '), RENDERER: 0 }));
  own('capabilities', { isWebGL2: true }); const lib = renderer.library, from = lib.fromMaterial.bind(lib); lib.fromMaterial = m => convert(m, from);
  const setT = renderer.setPixelRatio.bind(renderer); renderer.setPixelRatio = r => setT(r);
  own('compile', () => { });
  const blank = new Proxy({}, { get: (t, k) => t[k] ?? '', set: (t, k, v) => (t[k] = v, true) });
  const T = { ...W3, WebGLRenderer: function () { return renderer; }, WebGLRenderTarget: W3.RenderTarget, PCFSoftShadowMap: W3.PCFShadowMap, ShaderChunk: blank, ShaderLib: {} };
  window.THREE = T; window.STORM = Storm; return renderer;
}

// ---------- values the game keeps in { value } boxes, read fresh for every object ----------
const boxes = new WeakMap(), box = m => { let b = boxes.get(m); if (b) return b; if (m.isShaderMaterial) return m.uniforms; const s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; try { m.onBeforeCompile(s); } catch (e) { console.warn('port', e.message); } boxes.set(m, b = s.uniforms); return b; };
const per = (name, init) => uniform(init).onObjectUpdate(({ material }, self) => { const b = box(material)[name]; if (b === undefined) return; if (self.value?.copy && b.value?.isColor === self.value.isColor && b.value?.isVector3 === self.value.isVector3) self.value.copy(b.value); else self.value = b.value; });
const live = (init, f) => uniform(init).setGroup(renderGroup).onRenderUpdate((_, self) => { const v = f(self.value); if (v !== undefined) self.value = v; });
const tex = t => { const n = texture(t); return [n, sampler(n)]; };
const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
export const V3 = () => new W3.Vector3(), V4 = () => new W3.Vector4(), wind = live(V4(), v => { v.set(Storm.t, Storm.drift, Storm.dx, Storm.dz); });
const camD = positionView.length(), toView = v => cameraViewMatrix.mul(vec4(v, 0)).xyz;

// ---------- lighting extras: called with the finished light sums ----------
const rimmed = (nm, f) => { const old = nm.setupLightingModel.bind(nm); nm.setupLightingModel = b => { const lm = old(b), fin = lm.finish.bind(lm), ind = lm.indirect.bind(lm); lm.indirect = c => { ind(c); f(c.context.reflectedLight); }; lm.finish = fin; return lm; }; };
const facing = () => float(1).sub(positionViewDirection.dot(normalView).max(0)).pow(3);
const sunC = live(new W3.Color(), v => { v.copy(Sky.light.color).multiplyScalar(Sky.light.intensity); }), sunV = live(V3(), v => { v.copy(Sky.sunV.value); });

// ---------- one entry per kind of hand-written material ----------
const GROUND = /^ground/;
function nodesFor(key, m) {
  const sn = () => tex(TEX.snow_n);
  if (GROUND.test(key)) return once(key + !!m.userData.pack, () => {
    const [st, rest] = [/^ground("(?:[^"\\]|\\.)*")(.*)$/.exec(key)[1], /^ground"(?:[^"\\]|\\.)*"(.*)$/.exec(key)[1].split(',')], strata = wgslify(JSON.parse(st)), n = (i, d) => rest[i] === '' || rest[i] === undefined ? d : +rest[i];
    const K = vec4(n(1, .8), n(2, .06), n(3, .55), rest[0] ? 1 : 0), [a, as] = sn(), [b, bs] = tex(TEX.rock), [c, cs] = tex(TEX.rock_n), T = m.userData.pack ? Storm.pressed() : vec4(0);
    const base = m.userData.pack ? materialColor.rgb.mul(Storm.tint()) : materialColor.rgb, g = S.ground(strata)(base, positionWorld, m.userData.pack ? Storm.packNormal() : normalWorldGeometry, cameraPosition, per('uRock', new W3.Color()), live(1, () => Sky.glint.value), K, wind, T, a, as, b, bs, c, cs).toVar();
    return { colorNode: vec4(g.element(0), 1), normalNode: toView(g.element(1)).normalize(), emissiveNode: g.element(2) };
  });
  if (key === 'wetroad') return once(key, () => { const g = S.road(materialColor.rgb, positionWorld, camD, wind).toVar(), w = g.element(2).x; return { colorNode: vec4(g.element(0), 1), roughnessNode: mix(materialRoughness, .13, w), normalNode: mix(materialNormal, normalViewGeometry, w.mul(.86)).add(toView(g.element(1))).normalize() }; });
  if (key === 'ice') return once(key, () => { const [a, as] = sn(), g = S.ice(materialColor.rgb, positionWorld, wind, a, as).toVar(); return { colorNode: vec4(g.rgb, 1), roughnessNode: mix(materialRoughness, .95, g.a) }; });
  if (/^leaf/.test(key)) return once(key, () => { const needle = key[4] === '1' ? 1 : 0, ph = float(instanceIndex).mul(2.399), h = positionGeometry.y, t = live(0, () => WIND.value); return {
    colorNode: S.leaf(materialColor.mul(vertexColor()), float(m.alphaTest), float(needle), frontFacing), normalNode: normalViewGeometry,
    positionNode: positionLocal.add(vec3(t.mul(1.3).add(ph).add(h.mul(.4)).sin().mul(h).mul(.0045), 0, t.mul(1.7).add(ph).add(positionGeometry.x).cos().mul(positionGeometry.xz.length()).mul(.014))),
    $: nm => { nm.vertexColors = false; nm.alphaTest = 0; rimmed(nm, r => r.directDiffuse.addAssign(diffuseColor.rgb.mul(sunC).mul(positionViewDirection.negate().dot(sunV).max(0).pow(5).mul(.22)))); } }; });
  if (key === 'finish') return once(key, () => { const z = varying(attribute('zone', 'float')), base = materialColor.toVar(), s = S.skin(base.rgb, z, varying(positionGeometry), camD).toVar(), sk = float(1).sub(z.step(.5).oneMinus()).toVar(), hr = z.sub(5.5).step(0).oneMinus(); const skin = z.lessThan(.5).select(1, 0).toFloat(), hair = z.greaterThanEqual(5.5).select(1, 0).toFloat(); return {
    colorNode: vec4(s.rgb, base.a), roughnessNode: mix(mix(materialRoughness.add(.05), .52, skin), .5, hair), normalNode: S.bump(negateOnBackSide(normalViewGeometry), positionView, s.a, float(1).sub(camD.smoothstep(3, 10))),
    $: nm => rimmed(nm, r => { const rm = facing(); r.indirectDiffuse.addAssign(r.indirectDiffuse.mul(rm).mul(skin.mul(-.5).add(1)).add(r.directDiffuse.mul(rm).mul(.35))); r.indirectDiffuse.addAssign(diffuseColor.rgb.mul(vec3(.09, .026, .014)).mul(skin).mul(sunC.length()).mul(.35)); }) }; });
  if (/^clap/.test(key)) return once(key, () => { const B = float(key === 'clapwide' ? .22 : .15); return { colorNode: vec4(S.clap(materialColor.rgb.mul(vertexColor().rgb), positionWorld, B), 1), normalNode: S.clapN(materialNormal, positionWorld, B, toView(vec3(0, 1, 0))), $: nm => { nm.vertexColors = false; } }; });
  if (key === 'room') return once(key, () => ({ emissiveNode: S.room(materialEmissive, diffuseColor.rgb, positionWorld, normalWorldGeometry, cameraPosition, uv()) }));
  if (/^grime/.test(key)) return once(key, () => { const [, h, d, amt] = /^grime(true|false)(true|false)(.*)$/.exec(key), holes = h === 'true', dry = d === 'true', [a, as] = sn(), g = S.grime(holes)(materialColor.rgb.mul(vertexColor().rgb), varying(positionGeometry), normalWorldGeometry.y, per('uDoor', 1), per('uSalt', 0), float(+amt), float(dry ? 1 : 0), live(0, () => Storm.coat), a, as).toVar(), k = g.a, o = {
    colorNode: vec4(g.rgb, 1), roughnessNode: mix(materialRoughness, .95, k), metalnessNode: materialMetalness.mul(k.oneMinus()), $: nm => { nm.vertexColors = false; if (nm.clearcoat > 0) nm.clearcoatNode = materialClearcoat.mul(k.oneMinus()); } };
    if (dry) o.emissiveNode = diffuseColor.rgb.mul(vec3(1, .72, .42)).mul(per('uCab', 0)).mul(positionGeometry.y.smoothstep(1, 2.5).mul(.7).add(.5)); return o; });
  if (key === 'cabin') return once(key, () => { const ht = positionWorld.y.sub(modelWorldMatrix.element(3).y), n = normalView; return { emissiveNode: diffuseColor.rgb.mul(vec3(1, .74, .45)).mul(per('uCab', 0)).mul(ht.smoothstep(.7, 2.4).mul(.42).add(.1).add(n.dot(toView(vec3(0, 1, 0))).max(0).mul(ht.smoothstep(.6, 1.6)).mul(.5)).add(n.dot(toView(vec3(0, 0, 1))).abs().mul(.14))) }; });
  if (key === 'carpaint') return once(key, () => { const [a, as] = sn(), g = S.carpaint(materialColor.rgb, varying(positionGeometry), a, as).toVar(); return { colorNode: vec4(g.rgb, 1), roughnessNode: mix(materialRoughness, .92, g.a), metalnessNode: materialMetalness.mul(g.a.oneMinus()) }; });
  if (/^crowd/.test(key)) return once(key, () => { const pl = float(key === 'crowdp' ? 1 : 0), at = (n, t) => attribute(n, t), act = at('act', 'vec4'), z = at('zone', 'float'), u = n => per(n, V3());
    const pos = Fn(() => { const r = S.crowd(positionGeometry, normalGeometry, at('limb', 'vec4'), z, act, live(0, () => FOLK_T.value), at('mA', 'vec4'), at('mB', 'vec4'), pl, u('pS'), u('pE'), u('pH'), u('pK'), u('pN'), u('pY')).toVar(); normalLocal.assign(r.element(1)); return r.element(0); })();
    const vc = varying(S.crowdCol(z, positionGeometry.x, act, at('cTop', 'vec3'), at('cLeg', 'vec3'), at('cHat', 'vec4'), pl)), zz = varying(z), g = S.crowdSkin(materialColor, zz, vc, uv(), positionView, live(V3(), v => { v.copy(FOLK_F.value); }), per('pL', new W3.Vector2()), pl, screenCoordinate.xy).toVar();
    return { positionNode: pos, colorNode: g.element(0), normalNode: S.bump(negateOnBackSide(normalViewGeometry), positionView, g.element(1).x, float(1).sub(camD.smoothstep(5, 14))), $: nm => rimmed(nm, r => { const rm = facing(); r.indirectDiffuse.addAssign(r.indirectDiffuse.mul(rm).mul(.8).add(r.directDiffuse.mul(rm).mul(.4))); }) }; });
  return null;
}
// the little rock-layer recipe for the canyon comes as GLSL text
const wgslify = s => s.replace(/float /g, 'let ').replace(/vWP/g, 'wp').replace(/vec3\(/g, 'vec3f(');

function shaderNodes(m) {
  const f = m.fragmentShader, u = m.uniforms;
  if (f.includes('sampler2D cloud')) return once('sky' + u.top.value.uuid + m.toneMapped, () => { const n = new W3.NodeMaterial(), [c, cs] = tex(TEX.cloud), g = (i, k) => uniform(i).onObjectUpdate((_, s) => { const v = u[k].value; if (s.value?.copy) s.value.copy(v); else s.value = v; }); n.fragmentNode = vec4(S.sky(varying(positionGeometry), g(new W3.Color(), 'top'), g(new W3.Color(), 'hor'), g(new W3.Color(), 'sun'), g(V3(), 'dir'), g(0, 'night'), g(0, 't'), g(0, 'cov'), c, cs), 1); if (m.toneMapped) n.vertexNode = Fn(() => { const p = cameraProjectionMatrix.mul(vec4(cameraViewMatrix.mul(vec4(positionGeometry, 0)).xyz, 1)); return vec4(p.xy, p.w.mul(.9999999), p.w); })(); return n; });
  if (f.includes('4375.5')) { const n = new W3.NodeMaterial(); n.fragmentNode = vec4(S.ledWall(uv(), positionView.z.negate(), per('t', 0), per('k', 1)), 1); return n; }
  if (m.vertexShader.includes('L=uv.y')) { const n = new W3.NodeMaterial(); const e = normalViewGeometry.dot(positionViewDirection).abs().clamp(1e-4, 1).pow(1.6), a = uv().y.max(1e-4).pow(2.4).mul(e).mul(per('k', 0)).mul(Storm.beamNoise(positionWorld)).toVar(); n.fragmentNode = vec4(per('col', new W3.Color()).mul(a), a); return n; }
  return null;
}
function convert(m, from) {
  if (m.isNodeMaterial) return from(m);
  if (m.isShaderMaterial) { const n = shaderNodes(m); if (!n) { console.warn('port: no WebGPU version of a shader', m.fragmentShader.slice(0, 80)); return new W3.MeshBasicNodeMaterial(); } for (const k of ['side', 'transparent', 'blending', 'depthWrite', 'depthTest']) n[k] = m[k]; n.fog = false; return n; }
  const nm = from(m); if (!nm) return nm; if (m.map?.isRenderTargetTexture) nm.colorNode = vec4(texture(m.map, vec2(uv().x, uv().y.oneMinus())).rgb, 1); if (m.transparent && m.map && (m.polygonOffsetFactor === -3 || m.polygonOffsetFactor === -4)) nm.opacityNode = materialOpacity.mul(Storm.bare()); const own = Object.hasOwn(m, 'onBeforeCompile') && m.onBeforeCompile; if (!own) return nm;
  let key = m.customProgramCacheKey(); if (key.length > 60 && !GROUND.test(key)) key = key.includes('iS=smoothstep') ? 'ice' : ''; const N = key && nodesFor(key, m);
  if (!N) { if (!key.startsWith('folk')) console.warn('port: plain material for', key.slice(0, 40)); return nm; } for (const k in N) if (k !== '$') nm[k] = N[k]; N.$?.(nm); return nm;
}

export function install() {
  // ---- sky, haze ----
  const init = Sky.init; Sky.init = function (scene, r) {
    init.call(this, scene, r); const v3 = o => live(V3(), v => { v.set(o.x, o.y, o.z); }), f = scene.fog;
    scene.fogNode = Fn(() => vec4(S.air(output.rgb, positionWorld.sub(cameraPosition), cameraPosition, live(new W3.Color(), v => { v.copy(f.color); }), live(1, () => f.near), live(1, () => f.far), v3(AIR.dir), v3(AIR.sun), v3(AIR.haze), live(V4(), v => { v.set(Storm.t, Storm.bank, Storm.dx, Storm.dz); })), output.a))();
    const s = this.light.shadow; s.radius = 1.6; Storm.init(scene, r);
  };
  // each material's own reflection strength, as the game sets it
  TSL.materialEnvIntensity.onObjectUpdate(({ material }) => material.envMapIntensity ?? 1);
  const emit = FX.emit; FX.emit = function (...a) { if (a[9] !== .34) emit.apply(this, a); }; // the wheels' soft puffs are done on the graphics chip now
  // ---- soft round particles ----
  const quads = (n, attrs, mat) => { const g = new W3.InstancedBufferGeometry(), q = new W3.PlaneGeometry(1, 1); g.setIndex(q.index); g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (const [k, a, s] of attrs) { const b = new W3.InstancedBufferAttribute(a, s); b.setUsage(W3.DynamicDrawUsage); g.setAttribute(k, b); } g.instanceCount = n; const o = new W3.Mesh(g, mat); o.frustumCulled = false; return o; };
  FX.init = function (scene) {
    const N = this.N; this.p = new Float32Array(N * 3).fill(-9999); this.s = new Float32Array(N); this.a = new Float32Array(N); this.c = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.l = new Float32Array(N); this.L = new Float32Array(N).fill(1); this.g = new Float32Array(N); this.gr = new Float32Array(N); this.a0 = new Float32Array(N); this.u = { map: { value: TEX.puff }, scale: { value: 600 }, amb: { value: 1 } };
    const m = new W3.NodeMaterial(); m.transparent = true; m.depthWrite = false; m.fog = false; const D = new Float32Array(N * 8), ib = new W3.InstancedInterleavedBuffer(D, 8); ib.setUsage(W3.DynamicDrawUsage); const c = varying(attribute('col', 'vec4')), t = texture(TEX.puff, uv()).a.mul(c.a);
    m.vertexNode = Fn(() => { const P = attribute('pa', 'vec4'), v = cameraViewMatrix.mul(vec4(P.xyz, 1)).toVar(); return cameraProjectionMatrix.mul(vec4(v.xy.add(positionGeometry.xy.mul(P.w)), v.zw)); })();
    m.fragmentNode = Fn(() => { t.lessThan(.004).discard(); return vec4(c.rgb.mul(live(1, () => this.u.amb.value)), t); })(); this.pts = quads(N, [], m); const g = this.geo = this.pts.geometry; g.setAttribute('pa', new W3.InterleavedBufferAttribute(ib, 4, 0)); g.setAttribute('col', new W3.InterleavedBufferAttribute(ib, 4, 4)); this.D = D; this.ib = ib; for (const k of ['sz', 'al']) g.attributes; scene.add(this.pts);
  };
  FX.step = function (dt) { const { p, v, D } = this; let n = 0; for (let i = 0; i < this.N; i++) { if (this.l[i] <= 0) continue; const j = i * 3; this.l[i] -= dt; v[j + 1] -= this.g[i] * dt; p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt; this.s[i] += this.gr[i] * dt; if (this.l[i] <= 0) continue; const k = this.l[i] / this.L[i], o = n++ * 8; D[o] = p[j]; D[o + 1] = p[j + 1]; D[o + 2] = p[j + 2]; D[o + 3] = this.s[i] * 1.04; D[o + 4] = this.c[j]; D[o + 5] = this.c[j + 1]; D[o + 6] = this.c[j + 2]; D[o + 7] = this.a0[i] * Math.min(1, k * 1.6) * Math.min(1, (1 - k) * 8); } this.geo.instanceCount = n; this.pts.visible = n > 0; this.u.amb.value = lerp(1, .22, Sky.night); this.ib.needsUpdate = true; };
  Snow.init = function (scene) { this.u = { bk: { value: 0 }, bp: { value: V3() }, bd: { value: new W3.Vector3(0, 0, 1) } }; Storm.fall(scene, this.u); };
  Snow.step = function (dt, cam) { Storm.step(dt, cam); };
  // ---- crowds: every person's numbers sit in one shared buffer ----
  { const P = window.crowdMat; const cache = new Map(); window.crowdMat = (id, pl) => { const r = P(id, pl), k = id + !!pl; if (!cache.has(k)) { cache.set(k, 1); const N = nodesFor(r.main.customProgramCacheKey(), r.main); r.main.positionNode = N.positionNode; } return r; }; }
  Folk.prototype.setup = function (list, n) {
    this.sets.forEach((q, k) => { const m = this.mats[k >> 1], g = new W3.InstancedBufferGeometry(), ib = new W3.InstancedInterleavedBuffer(new Float32Array(n * 33), 33), A = (nm, s, o) => g.setAttribute(nm, new W3.InterleavedBufferAttribute(ib, s, o)); ib.setUsage(W3.DynamicDrawUsage); for (const a of ['position', 'normal', 'uv', 'zone', 'limb']) if (q.src.attributes[a]) g.setAttribute(a, q.src.attributes[a]); g.setIndex(q.src.index); A('mA', 4, 0); A('mB', 4, 12); A('act', 4, 16); A('cTop', 3, 20); A('cLeg', 3, 23); A('cHat', 4, 26);
      const o = new W3.Mesh(g, m.main); o.castShadow = !(k & 1); o.receiveShadow = true; o.frustumCulled = false; this.m.add(o); q.g = g; q.I = { set count(v) { g.instanceCount = v; }, set visible(v) { o.visible = v; } }; q.at = [[ib, 33, 0]]; });
    this.o = new W3.Object3D(); list.forEach((p, i) => this.put(i)); this.done(); Folk.all.push(this); };
  // ---- finishing pass ----
  const mk = f => { const m = new W3.NodeMaterial(); m.fragmentNode = f; m.depthTest = m.depthWrite = false; m.fog = false; return new W3.QuadMesh(m); }, HF = { type: W3.HalfFloatType, depthBuffer: false }, blank = new W3.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1); blank.needsUpdate = true; blank.minFilter = blank.magFilter = W3.LinearFilter;
  const black = new W3.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  Object.assign(Post, {
    init(r) { this.r = r; this.on = true; this.P = null; },
    size() {
      const s = this.r.getDrawingBufferSize(new W3.Vector2()), w = s.x | 0, h = s.y | 0; if (w === this.w && h === this.h) return; this.w = w; this.h = h; const RT = (a, b, o = HF) => new W3.RenderTarget(Math.max(2, Math.ceil(a)), Math.max(2, Math.ceil(b)), o);
      if (this.P) { this.P.main.setSize(w, h); this.P.a1.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.P.a2.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); this.P.r1.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); this.P.r2.setSize(Math.ceil(w / 4), Math.ceil(h / 4)); this.P.mips.forEach((m, i) => m.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1))); return; }
      const dt = new W3.DepthTexture(w, h, W3.FloatType), main = new W3.RenderTarget(w, h, { type: W3.HalfFloatType, samples: 4, depthTexture: dt }); main.storeMultisampledColorBuffer = false; const P = this.P = { main, a1: RT(w / 2, h / 2), a2: RT(w / 2, h / 2), r1: RT(w / 4, h / 4), r2: RT(w / 4, h / 4), mips: [] }; for (let i = 0; i < 6; i++) P.mips.push(RT(w >> i + 1, h >> i + 1)); this.main = main;
      const d = texture(dt), T = t => tex(t.texture), sz = t => uniform(new W3.Vector2()).onRenderUpdate((_, s) => { s.value.set(t.width, t.height); }), inv = (t, x = 1, y = 1) => uniform(new W3.Vector2()).onRenderUpdate((_, s) => { s.value.set(x / t.width, y / t.height); }), U = this.U = { ip: uniform(new W3.Vector2()), nf: uniform(new W3.Vector2()), sp: uniform(new W3.Vector2()), A: uniform(V4()), B: uniform(V4()) };
      const v = screenUV, [mt, ms] = T(main), [a1, a1s] = T(P.a1), [a2, a2s] = T(P.a2), [r1, r1s] = T(P.r1), [r2, r2s] = T(P.r2);
      this.Q = { ao: mk(S.post.ao(v, screenCoordinate.xy, U.ip, U.nf, sz(main), d)), b1: mk(S.post.bl(v, inv(P.a1, 1, 0), a1, a1s)), b2: mk(S.post.bl(v, inv(P.a1, 0, 1), a2, a2s)), dn: P.mips.map((m, i) => { const src = i ? P.mips[i - 1] : main, [t, s] = T(src); return mk(S.post.dn(v, inv(src), float(i ? 0 : 1), t, s)); }), up: P.mips.map((m, i) => { const [t, s] = T(m), q = mk(S.post.up(v, inv(m), t, s)); Object.assign(q.material, { transparent: true, blending: W3.CustomBlending, blendSrc: W3.OneFactor, blendDst: W3.OneFactor, blendSrcAlpha: W3.OneFactor, blendDstAlpha: W3.OneFactor, blendEquation: W3.AddEquation }); return q; }),
        rm: mk(S.post.rm(v, U.sp, uniform(1).onRenderUpdate((_, s) => { s.value = main.width / main.height; }), sz(main), mt, ms, d)), rb1: mk(S.post.rb(v, U.sp, float(.42), r1, r1s)), rb2: mk(S.post.rb(v, U.sp, float(.8), r2, r2s)) }; const [m0] = T(P.mips[0]); this.oT = texture(P.a1.texture); this.Q.fin = mk(S.post.fin(v, screenCoordinate.xy, inv(main), U.A, U.B, mt, ms, m0, a1, r1));
    },
    free() { },
    render(scene, cam) {
      const r = this.r; this.size(); const { P, Q, U } = this, A = this.level > 1, ac = r.autoClear, tm = r.toneMapping, cs = r.outputColorSpace, go = (q, to) => { r.setRenderTarget(to); q.render(r); };
      Storm.compute(r); r.info.autoReset = false; r.info.reset?.(); r.setRenderTarget(P.main); r.render(scene, cam); this.info = { calls: r.info.render.drawCalls, triangles: r.info.render.triangles };
      if (A) { const t = Math.tan(cam.fov * Math.PI / 360); U.ip.value.set(t * cam.aspect, t); U.nf.value.set(cam.near, cam.far); go(Q.ao, P.a1); go(Q.b1, P.a2); go(Q.b2, P.a1); }
      P.mips.forEach((m, i) => go(Q.dn[i], m)); r.autoClear = false; for (let i = 5; i > 0; i--) go(Q.up[i], P.mips[i - 1]); r.autoClear = ac;
      const sv = this.sv || (this.sv = V3()); sv.copy(Sky.sunDir).multiplyScalar(1000).add(cam.position).project(cam); const fw = cam.getWorldDirection(this.fw || (this.fw = V3())).dot(Sky.sunDir); let rk = this.indoor ? 0 : smooth(.45, .8, fw) * (1 - smooth(.95, 1.5, Math.max(Math.abs(sv.x), Math.abs(sv.y)))) * (1 - Sky.night * .8) * lerp(1, .25, smooth(.4, .9, Weather.k)) * .34;
      if (rk > .01) { U.sp.value.set(sv.x * .5 + .5, .5 - sv.y * .5); go(Q.rm, P.r1); go(Q.rb1, P.r2); go(Q.rb2, P.r1); } else rk = 0;
      this.tm = ((this.tm || 0) + 7.13) % 100; U.A.value.set(r.toneMappingExposure, .1 + .12 * Sky.night, A ? 1 : 0, Sky.night); U.B.value.set(this.tm, rk, A ? this.speed || 0 : 0, 0);
      r.toneMapping = W3.NoToneMapping; r.outputColorSpace = W3.LinearSRGBColorSpace; go(Q.fin, null); r.toneMapping = tm; r.outputColorSpace = cs;
    }
  });
}
export { W3, TSL, S, tex, live, per };
