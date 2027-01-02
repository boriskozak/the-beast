/* Beast: quick start for the WebGPU graphics. Includes parts of three.js r188, MIT licence, Copyright 2010-2026 three.js authors, https://threejs.org/license */
(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // g:w3
  var require_w3 = __commonJS({
    "g:w3"(exports, module) {
      module.exports = window.BeastGPU.W3;
    }
  });

  // g:tsl
  var require_tsl = __commonJS({
    "g:tsl"(exports, module) {
      module.exports = window.BeastGPU.TSL;
    }
  });

  // lamps.js
  var import_webgpu = __toESM(require_w3());
  var import_tsl = __toESM(require_tsl());
  var MAX = 10;
  var a = new import_webgpu.Vector3();
  var b = new import_webgpu.Vector3();
  var four = () => Array.from({ length: MAX }, () => new import_webgpu.Vector4());
  var list = (v) => (0, import_tsl.uniformArray)(v, "vec4").setGroup(import_tsl.renderGroup);
  var Lamps = class extends import_webgpu.Node {
    static get type() {
      return "Lamps";
    }
    constructor() {
      super("void");
      this.lights = [];
      this.v = [four(), four(), four(), four()];
      [this.pos, this.col, this.dir, this.cone] = this.v.map(list);
      this.count = (0, import_tsl.uniform)(0, "int").setGroup(import_tsl.renderGroup);
      this.updateType = import_webgpu.NodeUpdateType.RENDER;
      this.suns = /* @__PURE__ */ new WeakMap();
    }
    isCacheable() {
      return false;
    }
    update({ camera }) {
      const [pos, col, dir, cone2] = this.v;
      let n = 0;
      for (const l of this.lights) {
        if (n === MAX || !(l.intensity > 0)) continue;
        a.setFromMatrixPosition(l.matrixWorld);
        if (l.isSpotLight) {
          b.setFromMatrixPosition(l.target.matrixWorld);
          b.subVectors(a, b).transformDirection(camera.matrixWorldInverse);
          dir[n].set(b.x, b.y, b.z, 0);
          cone2[n].set(Math.cos(l.angle), Math.cos(l.angle * (1 - l.penumbra)), 0, 0);
        } else {
          dir[n].set(0, 0, 0, 0);
          cone2[n].set(-2, -1, 0, 0);
        }
        a.applyMatrix4(camera.matrixWorldInverse);
        pos[n].set(a.x, a.y, a.z, l.distance);
        col[n].set(l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity, l.decay);
        n++;
      }
      this.count.value = n;
    }
    setup(builder) {
      const here = builder.context.positionView || import_tsl.positionView, { lightingModel, reflectedLight } = builder.context, sun = this.suns.get(builder);
      this.suns.delete(builder);
      (0, import_tsl.vec3)(import_tsl.normalView).toVar();
      reflectedLight.directDiffuse.addAssign(0);
      const diffuse = (0, import_tsl.vec3)(0).toVar(), specular = (0, import_tsl.vec3)(0).toVar(), sunDir = sun && (0, import_tsl.vec3)(sun.lightDirection).toVar(), sunCol = sun && (0, import_tsl.vec3)(sun.lightColor).toVar();
      (0, import_tsl.Loop)({ start: (0, import_tsl.int)(sun ? -1 : 0), end: this.count, type: "int" }, ({ i }) => {
        const lightDirection = (sun ? sunDir : (0, import_tsl.vec3)(0, 1, 0)).toVar(), lightColor = (sun ? sunCol : (0, import_tsl.vec3)(0)).toVar();
        (0, import_tsl.If)(i.greaterThanEqual(0), () => {
          const p = this.pos.element(i), c = this.col.element(i), k = this.cone.element(i), to = p.xyz.sub(here).toVar(), d = to.length().toVar();
          lightDirection.assign(to.div(d));
          const fall = d.pow(c.w).max(0.01).reciprocal(), edge = d.div(p.w).pow(4).oneMinus().clamp();
          lightColor.assign(c.xyz.mul(p.w.greaterThan(0).select(fall.mul(edge.mul(edge)), fall)).mul((0, import_tsl.smoothstep)(k.x, k.y, lightDirection.dot(this.dir.element(i).xyz))));
        });
        lightingModel.direct({ lightDirection, lightColor, lightNode: { light: {}, shadowNode: null }, reflectedLight: { directDiffuse: diffuse, directSpecular: specular } }, builder);
      });
      reflectedLight.directDiffuse.addAssign(diffuse);
      reflectedLight.directSpecular.addAssign(specular);
    }
  };
  var OneLoop = class extends import_webgpu.LightsNode {
    static get type() {
      return "OneLoop";
    }
    setLights(lights) {
      this.lamps ??= new Lamps();
      const lamp = (l) => (l.isPointLight || l.isSpotLight && !l.map && !l.colorNode) && !l.castShadow;
      this.lamps.lights = lights.filter(lamp);
      this.rest = lights.filter((l) => !lamp(l));
      return super.setLights(lights);
    }
    getBuiltinLights() {
      return this.rest || [];
    }
    setupLightsNode(builder) {
      const n = super.setupLightsNode(builder);
      n.push(this.lamps);
      return n;
    }
    setupDirectLight(builder, node, data) {
      if (node.light?.isDirectionalLight && node.light.castShadow && !this.lamps.suns.has(builder)) this.lamps.suns.set(builder, data);
      else super.setupDirectLight(builder, node, data);
    }
  };
  var OneLoopLighting = class extends import_webgpu.Lighting {
    createNode(lights = []) {
      return new OneLoop().setLights(lights);
    }
  };

  // quick.js
  var { W3 } = window.BeastGPU;
  var WARM = window.BeastGPU.WARM;
  var Q = window.Quick = { asked: 0, open: 0, need: 0, loose: 0, ready: false, all: false, ms: [], step: 0, waits: [], hold: 0, part: 0, look: false, stage: "" };
  var drawn = (o) => o.isMesh || o.isPoints || o.isLine || o.isSprite;
  var now = () => performance.now();
  var R = null;
  var sync = 0;
  var wave = null;
  var isPlain = /* @__PURE__ */ new WeakSet();
  var seen = /* @__PURE__ */ new WeakSet();
  // true once everything in this group has its shaders
  Q.made = (g) => { let ok = !Q.open; ok && g.traverseVisible((o) => { if (ok && drawn(o) && !seen.has(o)) ok = false; }); return ok; };
  var shown = /* @__PURE__ */ new WeakMap();
  Q.pace = () => [Math.round(lost), slow, Math.round(still), Math.round(now() - touch), Math.round(rest())];
  Q.setup = (rend) => {
    R = rend;
    rend.lighting = new OneLoopLighting();
    const P = rend._pipelines, real = P.updateForRender;
    P.updateForRender = function(o) {
      if (sync || !Q.on) return real.call(this, o);
      const k = o.context.id + "/" + o.material.id, had = shown.get(o.object);
      if (had?.has(k)) return real.call(this, o);
      had ? had.add(k) : shown.set(o.object, /* @__PURE__ */ new Set([k]));
      const list2 = [];
      this.getForRender(o, list2);
      for (const p of list2) {
        const w = isPlain.has(o.material) ? null : wave;
        Q.open++;
        w ? w.left++ : Q.loose++;
        const t = now();
        p.then(() => {
          Q.open--;
          Q.ms.push(Math.round(now() - t));
          if (w) {
            w.left--;
            w.end();
          } else Q.loose--;
        });
      }
    };
  };
  var eye = new W3.PerspectiveCamera(80, 1, 0.3, 1500);
  var fr = new W3.Frustum();
  var fr2 = new W3.Frustum();
  var M = new W3.Matrix4();
  var S = new W3.Sphere();
  var wide = new W3.PerspectiveCamera();
  var V0 = new W3.Vector3();
  var Y = new W3.Vector3(0, 1, 0);
  var cone = (c, f) => {
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    c.matrixWorldInverse.copy(c.matrixWorld).invert();
    f.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse), W3.WebGPUCoordinateSystem);
  };
  var aim = (cam) => {
    const G2 = window.G, tall = innerHeight > innerWidth, h = REGIONS.harmony.spawn, V = G2.mode === "title" ? { x: h[0], z: h[1], a: h[2], y: G2.R.h(h[0], h[1]) } : G2.van, s = Math.sin(V.a), c = Math.cos(V.a);
    eye.aspect = innerWidth / innerHeight;
    eye.fov = tall ? 78 : 64;
    eye.position.set(V.x - s * 12, V.y + 5, V.z - c * 12);
    eye.up.copy(Y);
    eye.lookAt(V.x, V.y + 1.9, V.z);
    cone(eye, fr2);
    wide.aspect = cam.aspect;
    wide.near = cam.near;
    wide.far = cam.far;
    wide.fov = Math.min(120, cam.fov * 1.2);
    wide.position.setFromMatrixPosition(cam.matrixWorld);
    wide.quaternion.setFromRotationMatrix(cam.matrixWorld);
    cone(wide, fr);
  };
  var part = (o, m) => o.geometry?.attributes.position?.count > (m.clearcoat > 0 ? 9e3 : 1e5) || m.transparent && !m.isMeshBasicMaterial && !m.isShaderMaterial && o.isMesh ? 20 : 40;
  var rank = (o) => {
    const m = mat(o);
    if (o.renderOrder < -5 || m === Sky.dome?.material) return 1;
    if (m === G.R.groundMat) return 5;
    if (m.polygonOffset && m.map && o.geometry.attributes.position.count > 400) return 8;
    let own2 = 0;
    for (let p = o; p; p = p.parent) if (p.__own) {
      own2 = p.__own;
      if (own2 < 20) break;
    }
    if (own2 === 16) return 16; // this place wants it ready before the drive, seen or not
    if (!o.frustumCulled && !o.isInstancedMesh) return own2 === 20 ? part(o, m) : own2 || 300;
    let s = o.boundingSphere;
    if (!s) {
      const g = o.geometry;
      if (!g) s = S.set(V0.set(0, 0, 0), 1);
      else {
        if (!g.boundingSphere) g.computeBoundingSphere();
        s = g.boundingSphere;
      }
    }
    S.copy(s).applyMatrix4(o.matrixWorld);
    const d1 = Math.max(1, S.center.distanceTo(wide.position) - S.radius), d2 = Math.max(1, S.center.distanceTo(eye.position) - S.radius), a2 = fr.intersectsSphere(S) && S.radius / d1 > 0.06, b2 = fr2.intersectsSphere(S) && S.radius / d2 > 0.06;
    if (own2 && (a2 || b2)) return own2 === 20 ? part(o, m) : own2;
    const v = G.van;
    if (S.radius < 4 && v && Math.hypot(S.center.x - v.x, S.center.z - v.z) < 4.5) return o.__own = 42;
    return a2 ? 200 + Math.min(300, d1) : b2 ? 520 + Math.min(300, d2) : 1e3 + Math.min(d1, d2);
  };
  var white = new W3.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.needsUpdate = true;
  white.colorSpace = W3.SRGBColorSpace;
  var { uniform: uniform2, normalWorld, materialColor, vec3: v3 } = window.BeastGPU.TSL;
  var uSun = uniform2(new W3.Vector3(0, 1, 0));
  var uSunC = uniform2(new W3.Color());
  var uUp = uniform2(new W3.Color());
  var uDown = uniform2(new W3.Color());
  var soft = () => {
    const L = Sky.light, h = Sky.hemi;
    if (!L || !h) return;
    uSun.value.copy(L.position).sub(L.target.position).normalize();
    uSunC.value.copy(L.color).multiplyScalar(L.visible ? L.intensity * 0.27 : 0);
    const e = (scene0?.environmentIntensity ?? 1) * 0.22;
    uUp.value.copy(h.color).multiplyScalar(h.intensity * 0.32 + e);
    uDown.value.copy(h.groundColor).multiplyScalar(h.intensity * 0.32 + e * 0.6);
  };
  var scene0 = null;
  var plain = (o) => {
    const m = o.material;
    if (Array.isArray(m) || !o.isMesh || !m.color || m.isShaderMaterial || m.transparent || m.isMeshBasicMaterial || !m.colorWrite) return null;
    if (m.__plain) return m.__plain;
    const uv = !!o.geometry.attributes.uv, map = uv ? m.map || white : null;
    const p = new W3.MeshBasicNodeMaterial();
    p.color = m.color;
    p.map = map;
    p.vertexColors = m.vertexColors;
    p.alphaTest = m.alphaTest > 0 ? m.alphaTest : 0;
    p.fog = m.fog;
    p.side = m.side;
    p.colorNode = materialColor.mul(uDown.mix(uUp, normalWorld.y.mul(0.5).add(0.5)).add(uSunC.mul(normalWorld.dot(uSun).max(0))));
    if (own(m) && !m.map && m.color.getHex() > 14540253 && !m.customProgramCacheKey().startsWith("ground")) p.color = new W3.Color("#4a4d52");
    else if (!(m.metalness < 0.5)) p.color = m.color.clone().lerp(new W3.Color("#8a8f96"), 0.5);
    isPlain.add(p);
    return m.__plain = p;
  };
  var look = (o) => `${o.type}|${!!o.instanceColor}|${!!o.geometry.attributes.uv}|${mat(o).vertexColors}|${mat(o).alphaTest > 0}|${o.castShadow}|${o.receiveShadow}`;
  var looks = /* @__PURE__ */ new Set();
  var mat = (o) => [].concat(o.material)[0];
  var own = (m) => m.isNodeMaterial || m.onBeforeCompile !== W3.Material.prototype.onBeforeCompile || m.isShaderMaterial;
  var sort = (m) => m.__s || (m.__s = [m.type, own(m) ? Object.hasOwn(m, "customProgramCacheKey") ? m.customProgramCacheKey() : m.uuid : "", ...["map", "normalMap", "roughnessMap", "emissiveMap", "alphaMap", "aoMap", "metalnessMap", "envMap", "lightMap"].map((k) => m[k] ? 1 : 0), m.map && m.map.channel, m.side, m.transparent, m.blending, m.depthWrite, m.depthTest, m.alphaTest > 0, m.polygonOffset && [m.polygonOffsetFactor, m.polygonOffsetUnits], m.vertexColors, m.flatShading, m.fog].join());
  var kind = (o) => o.__k || (o.__k = [sort(mat(o)), o.type, !!o.instanceColor, o.castShadow, o.receiveShadow, ...Object.keys(o.geometry?.attributes || {}).sort()].join("|"));
  var FIRST = 30;
  var began = 0;
  var held = 0;
  var slow = 0;
  var double = (o) => {
    const d = Object.create(o);
    d.children = [];
    d.material = o.material;
    d.frustumCulled = false;
    d.visible = true;
    return d;
  };
  var fresh = 0;
  var cost = 60;
  var peak = 0;
  var got = 0;
  var last = 0;
  var stall = 0;
  var still = 0;
  var lost = 0;
  var shot = 0;
  var madeAt = 0;
  var touch = -1e9;
  for (const k of ["pointerdown", "pointermove", "pointerup", "touchstart", "touchmove", "keydown"]) addEventListener(k, () => {
    touch = now();
  }, { capture: true, passive: true });
  var rest = () => {
    const S2 = Math.min(still, 1200);
    if (lost < 300) return 300;
    if (now() - touch > 4e3 && Math.abs(G.van?.f || 0) < 4) return Math.max(700, S2 * 2.5);
    return Math.min(9e3, Math.max(2500, S2 * 10));
  };
  function reveal(scene, cam) {
    wave = null;
    const wait = [], hid = [], out = [], swap = [];
    if (!window.G?.R) return null;
    scene.traverseVisible((o) => {
      if (drawn(o) && !seen.has(o)) wait.push(o);
    });
    if (G.R.g.parent) {
      for (const l of G.R.lod || []) if (!l.I.visible && !seen.has(l.I)) {
        l.I.__far = 1;
        wait.push(l.I);
      }
    }
    Q.left = wait.length;
    if (!wait.length) {
      Q.need = 0;
      return null;
    }
    scene0 = scene;
    soft();
    aim(cam);
    for (const o of wait) o.__r = o.__far ? 5e3 : rank(o);
    wait.sort((a2, b2) => a2.__r - b2.__r);
    let need = 0;
    const nm = /* @__PURE__ */ new Set();
    for (const o of wait) if (o.__r < FIRST) {
      need++;
      if (!asked.has(kind(o))) nm.add(kind(o));
    }
    Q.need = need;
    Q.needKinds = nm.size;
    Q.next = wait[0].__r;
    const n = Q.ms.length, avg = n ? Q.ms.slice(-8).reduce((a2, b2) => a2 + b2, 0) / Math.min(8, n) : 200, most = avg < 120 ? 10 : avg < 400 ? 5 : 2, slowdev = lost > 800, easy = Q.hold > 0 || G.mode === "title" && !(Q.ready && slowdev);
    let room = easy ? Math.min(Math.ceil((most - Q.open) / 1.5), Math.max(1, Math.round(220 / cost))) : !Q.open && !Q.flight.size && now() - last > (G.mode === "title" ? Math.max(200, still * 0.7) : rest()) ? 1 : 0, same = easy ? 80 : 12;
    fresh = 0;
    const twins = [];
    let sent = 0, sentNeed = 0, sentLow = 9999, sentFresh = 0;
    for (const o of wait) {
      const k = kind(o), needed = o.__r < FIRST;
      if (kinds.has(k) && same > 0) {
        same--;
        seen.add(o);
        Q.done++;
        out.push([o, o.frustumCulled, o.visible]);
        o.frustumCulled = false;
        o.visible = true;
        delete o.__far;
        continue;
      }
      if (!asked.has(k) && room > 0) {
        room--;
        asked.add(k);
        fresh++;
        last = now();
        const d = double(o);
        if (o.parent) {
          twins.push([o.parent, d]);
          sent++;
          ks.push(k);
          if (needed) {
            sentNeed++;
            sentFresh++;
          }
          sentLow = Math.min(sentLow, o.__r);
        }
        Q.log?.push([Math.round(now()), Math.round(o.__r), kinds.size, mat(o).type.replace("Mesh", "").replace("Material", ""), mat(o).name, o.geometry?.attributes.position?.count, path(o)].join(" "));
      }
      if (o.__far) {
        delete o.__far;
        continue;
      }
      const p = o.__r < 1500 && plain(o);
      if (p) {
        const l = look(o);
        if (!looks.has(l)) {
          looks.add(l);
          fresh++;
        }
        swap.push([o, o.material]);
        o.material = p;
      } else {
        o.__lm = o.layers.mask;
        o.layers.mask = 0;
        hid.push(o);
      }
    }
    for (const [p, d] of twins) {
      if (d.layers.mask === 0) {
        d.layers = new W3.Layers();
      }
      p.children.push(d);
    }
    if (sent) {
      const mine = ks.splice(0), w = wave = { n: sent, need: sentNeed, fresh: sentFresh, low: sentLow, left: 0, t: now() };
      Q.asked += w.need;
      Q.flight.add(w);
      w.end = () => {
        if (w.left || w.over || !w.sent) return;
        w.over = 1;
        Q.asked -= w.need;
        got += w.fresh;
        Q.flight.delete(w);
        for (const k of mine) kinds.add(k);
      };
    }
    return () => {
      for (const [p, d] of twins) {
        const i = p.children.lastIndexOf(d);
        if (i >= 0) p.children.splice(i, 1);
      }
      for (const [o, m] of swap) o.material = m;
      for (const o of hid) o.layers.mask = o.__lm;
      for (const [o, f, v] of out) {
        o.frustumCulled = f;
        o.visible = v;
      }
      const w = wave;
      wave = null;
      if (w) {
        w.sent = 1;
        w.end();
      }
    };
  }
  var path = (o) => {
    let s = "";
    for (let p = o, i = 0; p && i < 5; p = p.parent, i++) s += "<" + (p.name || p.type) + (p.__own || "");
    return s;
  };
  var kinds = /* @__PURE__ */ new Set();
  var asked = /* @__PURE__ */ new Set();
  var ks = [];
  if (/[?&]log\b/.test(location.search)) Q.log = [];
  Q.flight = /* @__PURE__ */ new Set();
  Q.done = 0;
  Q.install = () => {
    const render = Post.render;
    let pend = 0;
    Q.on = 1;
    {
      const f = Sky.init;
      Sky.init = function(...a2) {
        f.apply(this, a2);
        const g = this.pm.fromScene;
        this.pm.fromScene = (...b2) => {
          sync++;
          try {
            return g.apply(this.pm, b2);
          } finally {
            sync--;
          }
        };
      };
    }
    {
      const f = window.makeVan;
      window.makeVan = (...a2) => {
        const v = f(...a2);
        v.root.__own = 20;
        return v;
      };
      const g = window.makePerson;
      window.makePerson = (...a2) => {
        const p = g(...a2);
        p.g.__own = 60;
        return p;
      };
    }
    Post.render = function(scene, cam) {
      const q = this.r.backend.device.queue;
      if (pend >= 2) return;
      pend++;
      const t0 = now(), busy = Q.open;
      this.drawn = (this.drawn || 0) + 1;
      began = began || t0;
      const at = Q.hold ? held : began;
      FIRST = slow > 3 && t0 - at < 7e3 ? 1e3 : 30;
      const back = reveal(scene, cam);
      this.sync = true;
      try {
        render.call(this, scene, cam);
      } finally {
        this.sync = false;
        back?.();
      }
      if (fresh) {
        cost += ((now() - t0) / fresh - cost) * 0.3;
        fresh = 0;
      }
      q.onSubmittedWorkDone().catch(() => {
      }).then(() => {
        pend--;
        const t = now() - t0;
        if (busy && t > 160) {
          G.mode === "play" ? stall++ : slow++;
        }
        const gap = now() - (shot || t0), made = Q.ms.length - madeAt;
        shot = now();
        if ((made || busy) && gap > 160 && gap < 4e3) {
          const one = gap / Math.max(1, made);
          lost += gap;
          still = still ? still * 0.6 + one * 0.4 : one;
          if (Q.ready) last = now();
        }
        madeAt = Q.ms.length;
      });
      let low = Q.need ? Q.next : 9999;
      for (const w of Q.flight) low = Math.min(low, w.low);
      Q.low = low;
      const todo = (Q.need ? Q.needKinds : 0) + [...Q.flight].reduce((a2, w) => a2 + w.fresh, 0);
      peak = Math.max(peak, got + todo);
      Q.part = peak ? got / peak : 0;
      Q.stage = low < 10 ? "the road" : low < 50 ? "Beast" : low < 100 ? "the guys" : low < 1e3 ? "the neighborhood" : "";
      if (!Q.look && low >= 10 && !Q.loose) Q.look = true;
      WARM.done = Q.done;
      WARM.left = Q.left || 0;
      if (!Q.need && !Q.asked && !Q.loose) Q.step++;
      else Q.step = Math.min(0, Q.step);
      if (Q.step > 0) {
        if (!Q.ready) dust();
        Q.ready = WARM.ready = true;
        WARM.first = 2;
        for (const f of Q.waits.splice(0)) f();
      }
      Q.all = Q.ready && !Q.left && !Q.open;
      WARM.on = !Q.all;
    };
  };
  // one grain of dust nobody can see, so the first real puff finds its shader made
  const dust = () => typeof FX === "object" && FX.l && FX.emit(G.van.x, G.van.y + 1, G.van.z, 0, 0, 0, 0.01, 0, 4, 0, [0, 0, 0]);
  Q.settle = (max = 9e3, on) => new Promise((ok) => {
    if (!Q.on || !Q.ready) return ok();
    dust();
    Q.hold++;
    held = now();
    Q.step = -2;
    got = peak = 0;
    const i = on && setInterval(() => on(Q.part), 120), t = setTimeout(end, max);
    let over = 0;
    function end() {
      if (over) return;
      over = 1;
      clearTimeout(t);
      clearInterval(i);
      Q.hold--;
      ok();
    }
    // what must be there is ready: while it is still covered, a moment more for the rest of the place, so none of it is made while driving
    Q.waits.push(() => {
      if (over) return;
      const t1 = now(), more = setInterval(() => {
        if (!over && now() - t1 < 1800 && (Q.flight.size || Q.open || Q.left)) return;
        clearInterval(more);
        end();
      }, 40);
    });
  });
})();
