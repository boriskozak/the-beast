// Shared helpers: maths, noise, canvas textures, sky and time of day, particles.
'use strict';
const T3 = THREE;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
// a random one from a list that never repeats until every one of them has had its turn; `kind` keeps one list's history apart from another's
const fresh = (kind, list) => { const used = fresh[' ' + kind] || (fresh[' ' + kind] = []); let L = list.filter(x => !used.includes(String(x))); if (!L.length) { const last = used.pop(); used.length = 0; L = list.filter(x => String(x) !== last); if (!L.length) L = list; } const x = L[Math.random() * L.length | 0]; used.push(String(x)); return x; };
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const TAU = Math.PI * 2;

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash2(x, y) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), fx), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), fx), fy);
}
function fbm(x, y, o = 4) { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise(x, y); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / n; }

// ---------- textures ----------
function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T3.CanvasTexture(c);
  if (opt.color !== false) t.colorSpace = T3.SRGBColorSpace;
  if (opt.repeat) t.wrapS = t.wrapT = T3.RepeatWrapping;
  t.anisotropy = opt.aniso || 1;
  return t;
}
const TEX = {}, U_N = { value: null };
const PHOTOS = ['rock', 'stone', 'cobble', 'bark', 'siding', 'wood', 'walnut', 'brick', 'road', 'drive', 'street', 'rock_n', 'stone_n', 'cobble_n', 'bark_n', 'siding_n', 'wood_n', 'brick_n', 'road_n', 'snow_n', 'twig.webp', 'bough.webp', ...['colin', 'sam', 'jonny', 'm1', 'm2', 'm3', 'm4', 'w1', 'w2', 'w3', 'w4'].map(k => 'ppl_' + k + '.webp')];
const loadPhotos = (base = 'tex/', tick = () => { }, list = PHOTOS) => Promise.all(list.map(n => new Promise(ok => { // photo textures, see tools/bake-textures.py
  const im = new Image(), k = n.split('.')[0], t = TEX[k] = new T3.Texture(im); if (!k.endsWith('_n')) t.colorSpace = T3.SRGBColorSpace; if (!n.includes('.')) t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = /road|drive|street|cobble/.test(n) ? 8 : 4;
  im.onload = () => { if (window.SHRINK) t.image = SHRINK(im, n); t.needsUpdate = true; tick(); ok(); }; let tries = 0; if (n.startsWith('ppl_')) t.flipY = false; const url = n.startsWith('ppl_') ? base.replace('tex/', 'ppl/') + n.slice(4) : base + (n.includes('.') ? n : n + '.jpg'); im.onerror = () => { if (++tries < 5) return setTimeout(() => { im.src = url + '?r=' + tries; }, 500 * tries * tries); const c = document.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); g.fillStyle = k.endsWith('_n') ? '#8080ff' : '#999'; g.fillRect(0, 0, 4, 4); t.image = c; t.needsUpdate = true; ok(); }; im.crossOrigin = 'anonymous'; im.src = url;
})));
const tiled = (name, x, y) => { const t = TEX[name].clone(); t.repeat.set(x, y); t.needsUpdate = true; return t; };
// a wall material made from one photo and its bumps; x, y are repeats per uv unit
const wall = (name, color = '#fff', x = 1, y = 1, k = 1) => new T3.MeshLambertMaterial({ color, map: tiled(name, x, y), normalMap: tiled(name + '_n', x, y), normalScale: new T3.Vector2(k, k) });
function makeTextures() {
  const R = rng(7);
  // greyscale ground grain, tiles
  TEX.grain = canvasTex(256, 256, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h; let s = 0;
      for (const [f, a] of [[8, .35], [24, .3], [70, .35]]) { // tileable by blending
        const n = (px, py) => noise(px * f, py * f);
        s += a * lerp(lerp(n(u, v), n(u - 1 + 50, v), u), lerp(n(u, v + 49), n(u + 49, v + 49), u), smooth(.7, 1, v));
      }
      const c = 150 + s * 105; const i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = c; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    for (let i = 0; i < 1400; i++) { g.fillStyle = R() < .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.2)'; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
  }, { repeat: true, aniso: 4 });
  // leaf clump with alpha
  const leaves = (cols) => canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 520; i++) {
      const a = R() * TAU, r = Math.pow(R(), .6) * w * .45, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r;
      g.save(); g.translate(x, y); g.rotate(R() * TAU); g.fillStyle = cols[(R() * cols.length) | 0]; g.globalAlpha = 1;
      g.beginPath(); g.ellipse(0, 0, 5 + R() * 7, 3 + R() * 3, 0, 0, TAU); g.fill(); g.restore();
    }
  }, { aniso: 2 });
  TEX.leaf = leaves(['#ffffff', '#dcdcdc', '#c4c4c4', '#efefef', '#b0b0b0']);
  TEX.needle = canvasTex(256, 128, (g, w, h) => {
    for (let i = 0; i < 900; i++) {
      const x = R() * w, y0 = R() * h * .75, l = 16 + R() * 26, v = 120 + R() * 135 | 0;
      g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2 + R() * 2.5; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (R() - .5) * 18, y0 + l); g.stroke();
    }
    g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, w, h * .35);
    for (let i = 0; i < 300; i++) { g.strokeStyle = R() < .5 ? '#6d6d6d' : '#bdbdbd'; g.lineWidth = 2; const x = R() * w, y = R() * h * .4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 12, y + 14); g.stroke(); }
  }, { repeat: true });
  TEX.grass = canvasTex(128, 128, (g, w, h) => {
    for (let i = 0; i < 70; i++) { const x = w / 2 + (R() - .5) * w * .8, v = 150 + R() * 105 | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2 + R() * 2; g.beginPath(); g.moveTo(w / 2 + (x - w / 2) * .6, h); g.quadraticCurveTo(x, h * .6, x + (R() - .5) * 40, h * (.1 + R() * .5)); g.stroke(); }
  });
  TEX.puff = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(.5, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  // facades: colour + night emissive pair
  const facade = (wall, trim, style, seed) => {
    const lit = document.createElement('canvas'); lit.width = lit.height = 256; const e = lit.getContext('2d'); e.fillStyle = '#000'; e.fillRect(0, 0, 256, 256);
    const r = rng(seed);
    const map = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = wall; g.fillRect(0, 0, w, h);
      if (style !== 'tower') for (let y = 0; y < 64; y++) for (let x = 0; x < 18; x++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,220,190'},${r() * .16})`; g.fillRect(x * 15 + (y % 2) * 7, y * 4, 14, 3); }
      const nx = style === 'tower' ? 6 : 4, ny = style === 'tower' ? 6 : 2, cw = w / nx, ch = h / ny;
      for (let j = 0; j < ny; j++) {
        g.fillStyle = trim; g.fillRect(0, j * ch, w, style === 'tower' ? 5 : 9); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, j * ch + (style === 'tower' ? 5 : 9), w, 4);
        for (let i = 0; i < nx; i++) {
          const x = i * cw + cw * .2, y = j * ch + ch * .24, ww = cw * .6, hh = ch * .64;
          const path = c => { c.beginPath(); if (style === 'arch') { c.moveTo(x, y + hh); c.lineTo(x, y + ww / 2); c.arc(x + ww / 2, y + ww / 2, ww / 2, Math.PI, 0); c.lineTo(x + ww, y + hh); c.closePath(); } else c.rect(x, y, ww, hh); };
          g.fillStyle = trim; g.save(); g.translate(x + ww / 2, y + hh / 2); g.scale(1.22, 1.1); g.translate(-x - ww / 2, -y - hh / 2); path(g); g.fill(); g.restore();
          const gr = g.createLinearGradient(x, y, x + ww * .6, y + hh); gr.addColorStop(0, '#6f8494'); gr.addColorStop(.5, '#27323b'); gr.addColorStop(1, '#161c22'); g.fillStyle = gr; path(g); g.fill();
          g.fillStyle = trim; g.fillRect(x + ww / 2 - 1.5, y, 3, hh); g.fillRect(x, y + hh * .5, ww, 3);
          if (r() < .55) { e.fillStyle = ['#ffb45a', '#ffcf86', '#ff9f45', '#d8c9a0'][(r() * 4) | 0]; path(e); e.fill(); e.fillStyle = '#000'; e.fillRect(x + ww / 2 - 1.5, y, 3, hh); e.fillRect(x, y + hh * .5, ww, 3); }
        }
      }
    }, { repeat: true, aniso: 4 });
    const em = new T3.CanvasTexture(lit); em.colorSpace = T3.SRGBColorSpace; em.wrapS = em.wrapT = T3.RepeatWrapping;
    return { map, em };
  };
  TEX.facades = [facade('#8c4632', '#d8c6a6', 'arch', 3), facade('#a86a4a', '#5a2f22', 'sq', 5), facade('#c9b99a', '#efe6d2', 'arch', 8), facade('#6b2f27', '#cfcac0', 'sq', 13), facade('#59636e', '#8d99a3', 'tower', 21), facade('#7a5542', '#2f3b38', 'arch', 34)];
  TEX.water = canvasTex(256, 256, (g, w, h) => {
    const H = new Float32Array(w * h); for (let k = 0; k < 26; k++) { const a = R() * TAU, f = 2 + (R() * 8 | 0), kx = Math.round(Math.cos(a) * f), ky = Math.round(Math.sin(a) * f), p = R() * TAU, am = 1 / (1 + f * .4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] += am * Math.sin((x * kx + y * ky) / w * TAU + p); }
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, dx = H[y * w + (x + 1) % w] - H[i], dy = H[((y + 1) % h) * w + x] - H[i]; im.data[i * 4] = 128 + dx * 190; im.data[i * 4 + 1] = 128 + dy * 190; im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0);
  }, { repeat: true, color: false });
  TEX.cloud = canvasTex(512, 512, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, f = 5;
      const s = (a, b) => fbm(a * f + 3, b * f + 8, 5);
      const n = lerp(lerp(s(u, v), s(u - 1, v), smooth(.75, 1, u)), lerp(s(u, v - 1), s(u - 1, v - 1), smooth(.75, 1, u)), smooth(.75, 1, v));
      const d = smooth(.5, .74, n), i = (y * w + x) * 4; im.data[i] = d * 255; im.data[i + 1] = clamp((n - .22) * 1.9, 0, 1) * 255; im.data[i + 2] = clamp(fbm(u * 24, v * 24, 3) * 1.1, 0, 1) * 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }, { repeat: true, color: false });
}
function textTex(lines, o = {}) {
  const w = o.w || 512, h = o.h || 256;
  return canvasTex(w, h, g => {
    if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
    if (o.border) { g.strokeStyle = o.border; g.lineWidth = 12; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 18); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = o.fg || '#fff';
    const n = lines.length;
    lines.forEach((t, i) => {
      let s = (o.size || h / (n + .7)); g.font = `${o.weight || 700} ${s}px ${o.font || '"Barlow Condensed","Arial Narrow",Arial,sans-serif'}`;
      const m = g.measureText(t).width; if (m > w * .86) { s *= w * .86 / m; g.font = `${o.weight || 700} ${s}px ${o.font || '"Barlow Condensed","Arial Narrow",Arial,sans-serif'}`; }
      if (o.glow) { g.shadowColor = o.glow; g.shadowBlur = 22; g.fillText(t, w / 2, h * (i + .5 + .12) / (n + .24)); }
      g.fillText(t, w / 2, h * (i + .5 + .12) / (n + .24));
    });
  }, { aniso: 4 });
}

// ---------- geometry helpers ----------
function mergeGeos(list) { // non-indexed merge of position/normal/uv/color
  let n = 0; const L = list.map(g => { const q = g.index ? g.toNonIndexed() : g; if (!q.attributes.normal) q.computeVertexNormals(); n += q.attributes.position.count; return q; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3).fill(1); let o = 0, hasC = false;
  for (const g of L) {
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2);
    if (g.attributes.color) { C.set(g.attributes.color.array, o * 3); hasC = true; }
    o += g.attributes.position.count;
  }
  const r = new T3.BufferGeometry(); r.setAttribute('position', new T3.BufferAttribute(P, 3)); r.setAttribute('normal', new T3.BufferAttribute(N, 3)); r.setAttribute('uv', new T3.BufferAttribute(U, 2));
  if (hasC) r.setAttribute('color', new T3.BufferAttribute(C, 3));
  return r;
}
function tint(g, hex) { const c = new T3.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new T3.BufferAttribute(a, 3)); return g; }
const xf = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
const boxG = (w, h, d, x, y, z, rx, ry, rz) => xf(new T3.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
const cylG = (r1, r2, h, n, x, y, z, rx, ry, rz) => xf(new T3.CylinderGeometry(r1, r2, h, n), x, y, z, rx, ry, rz);
const sphG = (r, x, y, z, sx = 1, sy = 1, sz = 1, a = 16, b = 12) => new T3.SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z);
const M = (color, rough = .7, metal = 0, o = {}) => new T3.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o });
const mesh = (g, m, shadow = true) => { const r = new T3.Mesh(g, m); r.castShadow = shadow; r.receiveShadow = shadow; return r; };

// ---------- air: haze that lies thicker low down and glows towards the sun, in every built-in material ----------
const AIR = { dir: { x: 0, y: 1, z: 0 }, sun: { x: 0, y: 0, z: 0 }, haze: { x: .0009, y: 0, z: .03 } }; // haze: density, floor height, falloff
{ const C = T3.ShaderChunk;
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vFogV;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\n vFogV=mvPosition.xyz*mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor,airD,airS,airH; varying vec3 vFogV; uniform float fogNear,fogFar;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
 float fD=length(vFogV); vec3 fR=vFogV/max(fD,.001); float fY=fR.y*airH.z; fY=abs(fY)<1e-5?1e-5:fY; float fH=airH.x*exp(-max(cameraPosition.y-airH.y,-20.)*airH.z)*(1.-exp(-clamp(fD*fY,-30.,30.)))/fY;
 float fA=1.-(1.-smoothstep(fogNear,fogFar,fD))*exp(-max(fH,0.)); vec3 fC=fogColor+airS*pow(max(dot(fR,airD),0.),6.); gl_FragColor.rgb=mix(gl_FragColor.rgb,fC,clamp(fA,0.,1.));
#endif`;
  for (const k in T3.ShaderLib) { const u = T3.ShaderLib[k].uniforms; if (u && u.fogColor) Object.assign(u, { airD: { value: AIR.dir }, airS: { value: AIR.sun }, airH: { value: AIR.haze } }); } }

// ---------- weather: always winter, moving between bright flurries and a proper snowstorm ----------
const Weather = { k: .3, to: .3, t: 50, wind: .3, lock: null,
  step(dt) { if (this.lock !== null) this.to = this.lock; else if ((this.t -= dt) < 0) { this.t = 60 + Math.random() * 70; this.to = Math.random() < .3 ? .75 + Math.random() * .25 : Math.random() * .5; } this.k += clamp(this.to - this.k, -dt * .03, dt * .03); this.wind = lerp(.25, 1, this.k); } };

// ---------- sky + time of day ----------
const SKY_KEYS = [ // hour, zenith, horizon, sun colour, sun power, ambient sky, ambient ground, ambient power
  [0, '#050a1c', '#101a33', '#8fa9e4', 1.0, '#4a619c', '#232a3c', 2.5],
  [5, '#0b1434', '#2a3355', '#8fa9e4', .9, '#4a619c', '#232a3c', 2.2],
  [6.6, '#3a5a96', '#f0a070', '#ffb070', 1.7, '#8a93b8', '#4b3a33', .95],
  [8.5, '#3b78c4', '#c3d8e6', '#ffe6c4', 2.9, '#a9c4e6', '#6b5f4c', 1.15],
  [13, '#2f74c8', '#bcd8ec', '#fff4e0', 3.3, '#b4cdec', '#746852', 1.2],
  [16.2, '#3a72b8', '#e6d3b4', '#ffd9a0', 3.1, '#abc0dc', '#75614a', 1.1],
  [18.2, '#3f62a4', '#f7b77c', '#ff9a4a', 2.7, '#9a93b4', '#6a4a38', 1.0],
  [19.4, '#26305f', '#b9776f', '#ff8a5c', .9, '#7f86b4', '#4a4a58', 2.0],
  [20.6, '#0d1436', '#3a3566', '#8fa9e4', .8, '#4d5c96', '#282d40', 2.3],
  [24, '#050a1c', '#101a33', '#8fa9e4', 1.0, '#4a619c', '#232a3c', 2.5]
].map(k => [k[0], ...k.slice(1).map(v => typeof v === 'string' ? new T3.Color(v) : v)]);
const Sky = {
  hour: 16, night: 0, sunV: { value: new T3.Vector3() }, glint: { value: 1 }, sunDir: new T3.Vector3(), fogMul: 1,
  init(scene, renderer) {
    this.scene = scene; this.r = renderer;
    this.u = { top: { value: new T3.Color() }, hor: { value: new T3.Color() }, sun: { value: new T3.Color() }, dir: { value: new T3.Vector3(0, 1, 0) }, night: { value: 0 }, cloud: { value: TEX.cloud }, t: { value: 0 }, cov: { value: .5 } };
    const mat = new T3.ShaderMaterial({
      uniforms: this.u, side: T3.BackSide, depthWrite: false, fog: false,
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 top,hor,sun,dir; uniform float night,t,cov; uniform sampler2D cloud;
      float h(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float dn(vec2 p){ float a=texture2D(cloud,p).g*.62+texture2D(cloud,p*2.7+.3).g*.27+texture2D(cloud,p*7.1).b*.11; float th=mix(.60,.20,cov); return clamp((a-th)/(1.-th)*1.9,0.,1.); }
      void main(){ vec3 n=normalize(d); float y=max(n.y,0.); vec3 c=mix(hor,top,pow(smoothstep(0.,.75,y),.6));
        float s=max(dot(n,dir),0.); float low=1.-smoothstep(0.,.45,dir.y);
        c+=sun*(pow(s,6.)*.22*(1.-night)*(.35+low)+pow(s,60.)*.35*(1.-night*.7));
        c+=sun*smoothstep(.9993,.9997,s)*mix(14.,2.4,night);
        if(night>.01){ vec3 g=floor(n*190.); float k=h(g); c+=vec3(.9,.95,1.)*step(.9972,k)*night*smoothstep(.02,.3,y)*(.4+k*.6); }
        if(n.y>.004){ vec2 uv=n.xz/(n.y+.14), sd=dir.xz/(dir.y+.3), L=normalize(sd+1e-4)*.045; float hz=smoothstep(.004,.16,n.y);
          float ci=texture2D(cloud,uv*vec2(.07,.21)+vec2(t*.0006,.4)).g; c+=(sun*.2+hor*.12)*ci*.55*hz*(1.-cov)*(1.-night*.8);
          vec2 q=uv*.19+vec2(t*.0021,t*.0004), qw=q+(texture2D(cloud,uv*.6+t*.001).gb-.5)*.035; float d0=dn(qw), d1=dn(qw+L), d2=dn(qw+L*2.4);
          float lit=exp(-(d1*1.5+d2*1.3)), rim=pow(s,10.)*exp(-d0*3.2)*1.6; vec3 sk=mix(hor,top,.35);
          vec3 cc=sk*mix(1.05,.72,d0)+vec3(.12)*(1.-night)+sun*(lit*.62*mix(.5,1.,1.-cov)+rim)*mix(1.,.3,night); cc*=mix(1.,.34,night);
          c=mix(c,cc,smoothstep(.0,.42,d0)*hz*.97); }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
    });
    this.mesh = new T3.Mesh(new T3.SphereGeometry(1, 32, 20), mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = -10; scene.add(this.mesh);
    this.envScene = new T3.Scene(); this.envSky = new T3.Mesh(new T3.SphereGeometry(50, 24, 16), mat.clone()); this.envSky.material.uniforms = this.u; this.envSky.material.toneMapped = false; this.envScene.add(this.envSky);
    this.envGround = new T3.Mesh(new T3.CircleGeometry(48, 24).rotateX(-Math.PI / 2).translate(0, -3, 0), new T3.MeshBasicMaterial({ color: '#555' })); this.envScene.add(this.envGround);
    this.pm = new T3.PMREMGenerator(renderer);
    this.light = new T3.DirectionalLight('#fff', 3); this.light.castShadow = true;
    const s = this.light.shadow; s.mapSize.set(1536, 1536); const c = s.camera; c.left = c.bottom = -46; c.right = c.top = 46; c.near = 10; c.far = 320; s.bias = -.0006; s.normalBias = .06;
    this.hemi = new T3.HemisphereLight('#fff', '#444', 1); scene.add(this.light, this.light.target, this.hemi);
    scene.fog = new T3.Fog('#ccc', 60, 900);
  },
  set(hour, force) {
    this.hour = ((hour % 24) + 24) % 24; const h = this.hour;
    let i = 0; while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1][0] <= h) i++;
    const a = SKY_KEYS[i], b = SKY_KEYS[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), u = this.u;
    u.top.value.lerpColors(a[1], b[1], t); u.hor.value.lerpColors(a[2], b[2], t); u.sun.value.lerpColors(a[3], b[3], t);
    { const g = new T3.Color('#c9d3df').multiplyScalar(.12 + .88 * smooth(-.05, .5, Math.sin((h - 6) / 13.9 * Math.PI))); const gold = smooth(15, 16.6, h) * smooth(20.2, 19, h); u.top.value.lerp(g, .4 - gold * .22); u.hor.value.lerp(g, .3 - gold * .22); }
    u.sun.value.lerp(new T3.Color('#f3f6ff'), .5 * (1 - smooth(14.6, 16.6, h))); this.night = Math.max(smooth(19.1, 20.6, h), 1 - smooth(5.2, 6.6, h)); u.night.value = this.night; this.glint.value = lerp(1.1, .25, this.night);
    const day = h > 6 && h < 19.9; const p = day ? (h - 6) / 13.9 : ((h + 4.1) % 24) / 10.1;
    const el = Math.sin(p * Math.PI) * (day ? 1.02 : .8) + .06, az = lerp(-1.9, 1.9, p) + .5;
    this.sunDir.set(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * .8).normalize();
    u.dir.value.copy(this.sunDir);
    this.light.color.copy(u.sun.value); this.light.intensity = lerp(a[4], b[4], t) * 1.12;
    this.hemi.color.lerpColors(a[5], b[5], t); this.hemi.groundColor.lerpColors(a[6], b[6], t); this.hemi.groundColor.lerp(new T3.Color('#b4bdcc').multiplyScalar(this.night > .5 ? .25 : 1), .55); this.hemi.color.lerp(new T3.Color('#a3bbdf'), .4 * (1 - this.night)); this.hemi.intensity = lerp(a[7], b[7], t) * lerp(.78, 1.1, this.night);
    { const w = Weather.k, st = smooth(.35, 1, w), grey = this.gy || (this.gy = new T3.Color()); grey.set('#aeb8c4').multiplyScalar(lerp(.06, .95, smooth(-.02, .5, Math.sin((h - 6) / 13.9 * Math.PI)))); u.top.value.lerp(grey, st * .72); u.hor.value.lerp(grey, st * .6); u.cov.value = lerp(.3, 1, smooth(.0, .8, w)); this.light.color.lerp(grey, st * .35); this.light.intensity *= lerp(1, .42, st); u.sun.value.multiplyScalar(lerp(1, .3, st)); this.hemi.intensity *= lerp(1, 1.22, st);
      const s = this.sunDir, lo = 1 - smooth(0, .45, s.y), f = .22 * (1 - this.night) * (.35 + lo), c = u.sun.value; Object.assign(AIR.dir, { x: s.x, y: s.y, z: s.z }); Object.assign(AIR.sun, { x: c.r * f, y: c.g * f, z: c.b * f }); const F = this.fogD; if (F) { this.scene.fog.near = F[0] * lerp(1, .25, st); this.scene.fog.far = F[1] * lerp(1.12, .42, st); } AIR.haze.x = lerp(.0007, .0042, st) + .0012 * lo * (1 - this.night); }
    { const low = smooth(16, 18, h) * (1 - smooth(19.4, 20.4, h)), P = this.pale || (this.pale = [new T3.Color('#ffe9d2'), new T3.Color('#c4d2e6')]); // the sky keeps its sunset; what it shines on stays close to its own color, so snow reads as snow
      this.light.color.lerp(P[0], .62 * low); this.hemi.color.lerp(P[1], .6 * low); this.hemi.intensity *= 1 + .5 * low; }
    this.scene.fog.color.copy(u.hor.value).lerp(u.top.value, .22);
    if (force || this.envHour === undefined || Math.abs(this.envHour - h) > .6) {
      this.envHour = h; this.envGround.material.color.copy(this.hemi.groundColor).multiplyScalar(.7);
      const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, .1, 100); this.scene.environment = this.env.texture; if (old) old.dispose();
    }
  },
  half: 46, zoom(h) { if (h === this.half || !this.light) return; this.half = h; const c = this.light.shadow.camera; c.left = c.bottom = -h; c.right = c.top = h; c.updateProjectionMatrix(); },
  follow(p, t) {
    this.u.t.value = t; const l = this.light, k = this.half * 2 / 1536 * 4;
    const x = Math.round(p.x / k) * k, z = Math.round(p.z / k) * k;
    l.target.position.set(x, p.y, z); l.position.copy(l.target.position).addScaledVector(this.sunDir, 160);
  }
};

// ---------- falling snow: a box of flakes that wraps around the camera ----------
const Snow = {
  init(scene) {
    const N = 4600, p = new Float32Array(N * 3), s = new Float32Array(N), R = rng(99); for (let i = 0; i < N; i++) { p[i * 3] = R(); p[i * 3 + 1] = R(); p[i * 3 + 2] = R(); s[i] = .5 + R() * .8; }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p, 3)); g.setAttribute('sz', new T3.BufferAttribute(s, 1));
    this.u = { map: { value: TEX.puff }, c: { value: new T3.Vector3() }, off: { value: new T3.Vector3() }, scale: { value: 600 }, amb: { value: 1 }, bp: { value: new T3.Vector3() }, bd: { value: new T3.Vector3(0, 0, 1) }, bk: { value: 0 }, many: { value: .5 } };
    const m = new T3.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'attribute float sz; uniform vec3 c,off,bp,bd; uniform float scale,bk,many; varying float A,B2,K; void main(){ vec3 B=vec3(44.,24.,44.); vec3 q=mod(position*B+off*vec3(1.,sz,1.)+vec3(sin(off.y*.6+position.x*40.)*.5,0.,cos(off.y*.5+position.z*40.)*.5)-c+B*.5,B)-B*.5; vec4 v=viewMatrix*vec4(q+c,1.); gl_Position=projectionMatrix*v; float d=-v.z; K=step(fract(position.x*91.7+position.z*13.),many); { vec3 r=q+c-bp; float al=dot(r,bd), rad=length(r-bd*al); B2=bk*step(0.,al)*smoothstep(.55+al*.24,al*.08,rad)*smoothstep(34.,2.,al); } gl_PointSize=clamp(sz*.15*scale/max(.5,d),2.2,15.); A=smoothstep(.8,3.,d)*(1.-smoothstep(16.,22.,length(q))); }',
      fragmentShader: 'uniform sampler2D map; uniform float amb; varying float A,B2,K; void main(){ float a=min(1.,texture2D(map,gl_PointCoord).a*2.2)*A; if(a<.02||K<.5) discard; gl_FragColor=vec4(vec3(amb)+vec3(1.6,1.35,1.)*B2,a*.9);\n#include <colorspace_fragment>\n}' });
    this.o = new T3.Points(g, m); this.o.frustumCulled = false; this.o.renderOrder = 5; scene.add(this.o);
  },
  beam(v, k) { this.u.bk.value = k; v.body.localToWorld(this.u.bp.value.set(0, 1.4, 3.3)); v.body.getWorldDirection(this.u.bd.value); },
  step(dt, cam) { const o = this.u.off.value; const w = Weather.k; o.y -= dt * lerp(1.9, 3.6, w); o.x += dt * lerp(.5, 6.5, w * w) * (1 + Math.sin(G.t * .7) * .3); o.z += dt * lerp(.3, 2.2, w); this.u.many.value = lerp(.3, 1, w) * (this.k || 1); this.u.c.value.copy(cam.position); this.u.amb.value = lerp(1, .5, Sky.night); this.u.scale.value = FX.u.scale.value; }
};

// ---------- particles ----------
const FX = {
  N: 620, i: 0,
  init(scene) {
    const N = this.N; this.p = new Float32Array(N * 3).fill(-9999); this.s = new Float32Array(N); this.a = new Float32Array(N); this.c = new Float32Array(N * 3);
    this.v = new Float32Array(N * 3); this.l = new Float32Array(N); this.L = new Float32Array(N).fill(1); this.g = new Float32Array(N); this.gr = new Float32Array(N); this.a0 = new Float32Array(N);
    const g = this.geo = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(this.p, 3)); g.setAttribute('sz', new T3.BufferAttribute(this.s, 1)); g.setAttribute('al', new T3.BufferAttribute(this.a, 1)); g.setAttribute('col', new T3.BufferAttribute(this.c, 3));
    this.u = { map: { value: TEX.puff }, scale: { value: 600 }, amb: { value: 1 } };
    const m = new T3.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: 'attribute float sz,al; attribute vec3 col; varying float A; varying vec3 C; uniform float scale; void main(){ A=al; C=col; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(sz*scale/max(.1,-p.z),420.); }',
      fragmentShader: 'uniform sampler2D map; uniform float amb; varying float A; varying vec3 C; void main(){ float t=texture2D(map,gl_PointCoord).a*A; if(t<.004) discard; gl_FragColor=vec4(C*amb,t);\n#include <colorspace_fragment>\n}' });
    this.pts = new T3.Points(g, m); this.pts.frustumCulled = false; scene.add(this.pts);
  },
  emit(x, y, z, vx, vy, vz, size, grow, life, alpha, col, grav = 0) {
    const i = this.i = (this.i + 1) % this.N, j = i * 3;
    this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz;
    this.s[i] = size; this.gr[i] = grow; this.l[i] = this.L[i] = life; this.a0[i] = alpha; this.g[i] = grav; this.c[j] = col[0]; this.c[j + 1] = col[1]; this.c[j + 2] = col[2];
  },
  step(dt) {
    for (let i = 0; i < this.N; i++) if (this.l[i] > 0) {
      const j = i * 3; this.l[i] -= dt; this.v[j + 1] -= this.g[i] * dt;
      this.p[j] += this.v[j] * dt; this.p[j + 1] += this.v[j + 1] * dt; this.p[j + 2] += this.v[j + 2] * dt; this.s[i] += this.gr[i] * dt;
      const k = this.l[i] / this.L[i]; this.a[i] = this.a0[i] * Math.min(1, k * 1.6) * Math.min(1, (1 - k) * 8);
    } else if (this.a[i] !== 0) { this.a[i] = 0; this.p[i * 3 + 1] = -9999; }
    this.u.amb.value = lerp(1, .22, Sky.night);
    for (const k of ['position', 'sz', 'al', 'col']) this.geo.attributes[k].needsUpdate = true;
  }
};
