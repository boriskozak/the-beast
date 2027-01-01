// The lodge at Lake Harmony round the hall of js/hall.js: the building, its materials, where you can walk, and the light on people inside.
// Fetched in the background once the title screen shows. add() puts up the building with its doors shut, open() the room behind them, which needs
// js/hallbake.js and six pictures. If those never arrive the lodge stays a lit building you can not enter. The site itself is in world.js (LODGE).
'use strict';
window.Hotel = (() => {
  const { W, D, H, GX, GY, ZB, RI, TR, N, Z0, FW, LY, ZT, ZS, DOOR, SIDE, UP, BACK } = Hall.K, PIX = ['marble', 'floor', 'wood', 'cloth', 'pics', 'probe'], AT = LODGE, SN = Math.sin(AT.a), CS = Math.cos(AT.a);
  const { out, into } = AT;
  const load = () => loadPhotos('tex/', () => { }, PIX.map(n => `hall_${n}.webp`));

  // ---------- materials: the light is in the corners, the shine comes from one picture of the room ----------
  const look = { sky: [1, 1, 1], fire: 1, mirror: 0 }, live = []; // live: what the tick below has to keep up to date
  const plainTex = () => plainTex.t || (plainTex.t = canvasTex(4, 4, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); }));
  const inv = new T3.Matrix4().makeRotationY(AT.a).setPosition(AT.x, AT.y, AT.z).invert();
  function material(kind, tex, flip) { // kind: 0 stone, wood, cloth; 1 metal; 2 lamp; 3 the polished floor; 4 window glass
    const GPU = Sky.r?.backend && window.BeastGPU, probe = TEX.hall_probe, I = new T3.Matrix4().makeScale(1, flip ? -1 : 1, 1).multiply(inv); let m, set;
    if (GPU) {
      const { W3, TSL: t } = GPU, { texture, attribute, uniform, vec2, vec3, vec4, float, positionLocal, cameraPosition, uv, atan, acos, max, min, dot, reflect, normalLocal } = t, sky = uniform(new W3.Vector3(1, 1, 1)), ext = uniform(new W3.Vector2(1, 0)), im = uniform(new W3.Matrix4().fromArray(I.elements));
      m = new W3.MeshBasicNodeMaterial(); const C = attribute('tint', 'vec4'), P = positionLocal, c2 = C.rgb.mul(C.rgb);
      if (kind === 2) m.colorNode = c2.mul(C.a).mul(16).mul(t.select(C.g.lessThan(.64), ext.x, float(1)));
      else {
        const nn = normalLocal.normalize(), v = im.mul(vec4(cameraPosition, 1)).xyz.sub(P).normalize(), nv = max(dot(nn, v), 0), f = nv.oneMinus().pow(5), r = reflect(v.negate(), nn).add(1e-5), A = vec3(W, H, 0).sub(P).div(r), B = vec3(-W, 0, -D).sub(P).div(r), M = max(A, B), q = P.add(r.mul(min(min(M.x, M.y), M.z).max(0))).sub(vec3(0, 2.6, -6.9)).normalize(), g = C.a;
        const s0 = texture(probe, vec2(atan(q.x, q.z).div(Math.PI * 2).fract(), acos(q.y.clamp(-1, 1)).div(Math.PI))).level(g.oneMinus().mul(6)).rgb, s = s0.mul(s0).mul(16);
        if (kind === 4) { m.colorNode = s.mul(f.mul(.8).add(.05)); m.opacityNode = float(1); }
        else {
          const al = texture(tex, uv()).rgb.mul(c2), L = attribute('lit', 'vec4'), E = L.rgb.mul(L.rgb).mul(8.4).add(sky.mul(L.a.mul(L.a).mul(2))), oc = dot(E, vec3(.35)).mul(3).clamp(.12, 1);
          if (kind === 1) m.colorNode = al.mul(E).mul(.3).add(s.mul(al.add(al.oneMinus().mul(f))).mul(oc)); else if (kind === 3) { const F = f.mul(.62).add(.07), on = ext.y; m.colorNode = al.mul(E).add(s.mul(F).mul(oc).mul(on.oneMinus())); m.opacityNode = F.mul(on); } else m.colorNode = al.mul(E).add(s.mul(f.mul(.5).add(.045).mul(g)).mul(oc));
        }
      }
      set = () => { sky.value.set(...look.sky); ext.value.set(look.fire, look.mirror); };
      if (kind > 2) { m.transparent = true; m.blending = W3.CustomBlending; m.blendEquation = W3.AddEquation; m.blendSrc = W3.OneFactor; m.blendDst = kind === 3 ? W3.SrcAlphaFactor : W3.OneFactor; m.blendSrcAlpha = W3.ZeroFactor; m.blendDstAlpha = W3.OneFactor; }
    } else {
      const u = { map: { value: tex || plainTex() }, probe: { value: probe }, sky: { value: new T3.Vector3(1, 1, 1) }, ext: { value: new T3.Vector2(1, 0) }, im: { value: I } };
      m = new T3.ShaderMaterial({ uniforms: u, defines: { KIND: kind }, vertexShader: `attribute vec4 tint, lit; uniform mat4 im; varying vec3 P, V, Q; varying vec2 U; varying vec4 C, L; void main(){ P=position; Q=normal; U=uv; C=tint; L=lit; V=(im*vec4(cameraPosition,1.)).xyz-position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform sampler2D map, probe; uniform vec3 sky; uniform vec2 ext; varying vec3 P, V, Q; varying vec2 U; varying vec4 C, L; void main(){ vec3 c2=C.rgb*C.rgb; float al1=1.;
#if KIND==2
 vec3 col=c2*C.a*16.*(C.g<.64?ext.x:1.);
#else
 vec3 n=normalize(Q), v=normalize(V); float nv=max(dot(n,v),0.), f=pow(1.-nv,5.), g=C.a; vec3 r=reflect(-v,n)+1e-5, A=(vec3(${W}.,${H},0.)-P)/r, B=(vec3(-${W}.,0.,-${D})-P)/r, M=max(A,B), q=normalize(P+r*max(min(min(M.x,M.y),M.z),0.)-vec3(0.,2.6,-6.9));
 vec3 s=textureLod(probe,vec2(fract(atan(q.x,q.z)/6.2831853),acos(clamp(q.y,-1.,1.))/3.14159265),(1.-g)*6.).rgb; s*=s*16.;
#if KIND==4
 vec3 col=s*(f*.8+.05);
#else
 vec3 al=texture2D(map,U).rgb*c2, E=L.rgb*L.rgb*8.4+sky*(L.a*L.a*2.); float oc=clamp(dot(E,vec3(.35))*3.,.12,1.);
#if KIND==1
 vec3 col=al*E*.3+s*(al+(1.-al)*f)*oc;
#elif KIND==3
 float F=f*.62+.07; vec3 col=al*E+s*F*oc*(1.-ext.y); al1=F*ext.y;
#else
 vec3 col=al*E+s*(f*.5+.045)*g*oc;
#endif
#endif
#endif
 gl_FragColor=vec4(col,al1);
#include <tonemapping_fragment>
#include <colorspace_fragment>
 }` });
      set = () => { u.sky.value.set(...look.sky); u.ext.value.set(look.fire, look.mirror); };
      if (kind > 2) { m.transparent = true; m.blending = T3.CustomBlending; m.blendEquation = T3.AddEquation; m.blendSrc = T3.OneFactor; m.blendDst = kind === 3 ? T3.SrcAlphaFactor : T3.OneFactor; m.blendSrcAlpha = T3.ZeroFactor; m.blendDstAlpha = T3.OneFactor; }
    }
    if (kind === 4) m.depthWrite = false; live.push(set); return m;
  }

  // ---------- the room itself ----------
  let lights = null; // unpacked once, kept for the next visit
  function room() {
    live.length = 0;
    const K = Hall.build(), order = Object.keys(K.g).sort(), nv = order.reduce((s, k) => s + K.g[k].p.length / 3, 0), lit = lights || new Uint8Array(nv * 4);
    if (!lights) { const b = atob(window.HALLBAKE); window.HALLBAKE = null; if (b.length !== nv * 4) throw new Error('the light does not fit the room'); for (let c = 0; c < 4; c++) { let s = 0; for (let i = 0, o = c * nv; i < nv; i++) lit[i * 4 + c] = s = s + b.charCodeAt(o + i) & 255; } for (let i = 0; i < nv * 4; i += 4) { const r = lit[i], g = lit[i + 1] = r + lit[i + 1] & 255; lit[i + 2] = g + lit[i + 2] & 255; lit[i + 3] = Math.min(255, lit[i + 3] * 2); } lights = lit; }
    const T = { cloth: 'cloth', cloth2: null, floor: 'floor', marble: 'marble', pics: 'pics', wood: 'wood' }, g = new T3.Group(), low = new T3.Group(), geo = {}; let at = 0;
    for (const n of PIX) { const t = TEX['hall_' + n]; t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; if (n === 'probe') { t.colorSpace = T3.NoColorSpace; t.flipY = false; t.wrapT = T3.ClampToEdgeWrapping; t.anisotropy = 1; } t.needsUpdate = true; }
    for (const k of order) {
      const q = K.g[k], n = q.p.length / 3, G1 = geo[k] = new T3.BufferGeometry(), nor = new Int8Array(n * 4), tint = new Uint8Array(n * 4); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { if (j < 3) nor[i * 4 + j] = Math.round(q.n[i * 3 + j] * 127); tint[i * 4 + j] = Math.round(clamp(j < 3 ? Math.sqrt(q.c[i * 4 + j]) : q.c[i * 4 + 3], 0, 1) * 255); }
      G1.setAttribute('position', new T3.Float32BufferAttribute(q.p, 3)); G1.setAttribute('normal', new T3.BufferAttribute(nor, 4, true)); G1.setAttribute('uv', new T3.Float32BufferAttribute(q.u, 2)); G1.setAttribute('tint', new T3.BufferAttribute(tint, 4, true)); G1.setAttribute('lit', new T3.BufferAttribute(lit.slice(at * 4, (at + n) * 4), 4, true)); G1.setIndex(q.i); at += n;
      const kind = k === 'metal' ? 1 : k === 'glow' ? 2 : k === 'floor' ? 3 : 0, tex = T[k] ? TEX['hall_' + T[k]] : plainTex(), m = new T3.Mesh(G1, material(kind, tex)); m.renderOrder = kind === 3 ? 1 : 0; m.userData.k = k; g.add(m);
      if (kind !== 3) { const z = new T3.Mesh(G1, material(kind, tex, 1)); low.add(z); }
    }
    { const k = new Hall.Kit(), pane = (x0, x1, y0, y1, z, s) => s > 0 ? k.quad('glass', [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], { r: 9, s: 1 }) : k.quad('glass', [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], { r: 9, s: 1 }); pane(-2.6, 2.6, 3.5, 10.3, -D - .29, 1); for (const s of [-1, 1]) pane(s * 5.2 - 1.3, s * 5.2 + 1.3, .55, 3.8, .29, -1); for (const x of [-5, 0, 5]) pane(x - 1.15, x + 1.15, 6.1, 9.8, .29, -1); const q = k.g.glass, n = q.p.length / 3, G1 = new T3.BufferGeometry(); G1.setAttribute('position', new T3.Float32BufferAttribute(q.p, 3)); G1.setAttribute('normal', new T3.Float32BufferAttribute(q.n, 3)); G1.setAttribute('tint', new T3.BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true)); G1.setAttribute('lit', new T3.BufferAttribute(new Uint8Array(n * 4), 4, true)); G1.setAttribute('uv', new T3.Float32BufferAttribute(q.u, 2)); G1.setIndex(q.i); const m = new T3.Mesh(G1, material(4)); m.renderOrder = 2; g.add(m); }
    low.scale.y = -1; low.position.y = -.002; for (const q of [g, low]) { q.updateMatrix(); } const all = new T3.Group(); all.add(g, low); all.position.set(AT.x, AT.y, AT.z); all.rotation.y = AT.a; return { all, low };
  }

  // ---------- the building from outside ----------
  const rep = t => { t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 4; return t; };
  const slates = () => rep(canvasTex(256, 256, (c, w, h) => { const r = rng(9), n = 8; c.fillStyle = '#555'; c.fillRect(0, 0, w, h); for (let j = 0; j < n; j++) for (let i = -1; i < 6; i++) { const v = 175 + r() * 80 | 0, x = (i + (j % 2) / 2) * w / 6, y = j * h / n, g = c.createLinearGradient(0, y, 0, y + h / n); g.addColorStop(0, `rgb(${v},${v},${v + 6})`); g.addColorStop(1, `rgb(${v * .72 | 0},${v * .72 | 0},${v * .76 | 0})`); c.fillStyle = g; c.fillRect(x + 1, y, w / 6 - 2, h / n - 3); } }));
  function outside(R) {
    const K = new Hall.Kit(), st = { t: 4, r: 3, s: 0 }, both = f => { f(1); f(-1); }, cream = [.8, .5, .27], beam = [.17, .1, .055], sand = [.62, .55, .47], pale = [.8, .72, .6], slate = [.045, .06, .085], dark = [.05, .035, .025], F = .42, EW = 12.5, B = -D - .42, top = 15.9, q4 = (k, a, b, c, d, o) => K.quad(k, a, b, c, d, o);
    const holes = [DOOR, SIDE(1), SIDE(-1), UP(-5), UP(0), UP(5)];
    K.wall('stone', (u, v) => [u, v, F], -EW, EW, -.6, 5.3, holes, { ...st, c: sand, uv: undefined }); K.wall('siding', (u, v) => [u, v, F], -EW, EW, 5.3, top, holes, { ...st, c: cream }); K.wall('siding', (u, v) => [-u, v, B], -EW, EW, -.6, top, [BACK], { ...st, c: cream });
    both(s => { const p = (z, y) => [s * EW, y, z], f = (za, zb, ya, yb, k, c) => s > 0 ? q4(k, p(za, ya), p(zb, ya), p(zb, yb), p(za, yb), { ...st, c }) : q4(k, p(zb, ya), p(za, ya), p(za, yb), p(zb, yb), { ...st, c }); f(F, B, -.6, 5.3, 'stone', sand); f(F, B, 5.3, top, 'siding', cream); });
    // deep joints on the stone floor, bands and a cornice right round
    const band = (y, h, d, c, k = 'trim') => K.pull(k, [[0, 0], [d, .04], [d, h - .04], [0, h]], [[-EW, y, F], [EW, y, F], [EW, y, B], [-EW, y, B]].reverse(), { closed: 1, c, open: 1, r: 4 }); band(5.2, .34, .22, beam); band(10.55, .2, .14, beam); band(top - .55, .28, .3, beam); band(top - .25, .34, .62, beam); band(0, .5, .12, [.3, .28, .26]);
    for (const x of [-11.9, -8.1, -2.55, 2.55, 8.1, 11.9]) { for (let j = 0; j < 7; j++) K.box('trim', j % 2 ? .62 : .84, .68, .14, x, .85 + j * .69, F + .05, { c: [.5, .45, .39], b: .03, r: 3 }); K.box('trim', .5, top - 6.2, .12, x, 5.6 + (top - 6.2) / 2, F + .05, { c: beam, b: .03, r: 9 }); }
    for (const h of holes) { const A = Hall.arch(h); K.pull('trim', [[-.24, 0], [-.24, .1], [-.06, .14], [0, .1], [0, 0]].map(q => [-q[0], q[1]]).reverse(), A.map(q => [q[0], q[1], F]), { c: pale, open: 1, r: 3, up: [0, 0, 1] }); K.box('trim', .34, .5, .24, h.x, h.y1 + h.w * (h.flat || 1) + .2, F + .1, { c: pale, b: .04, r: 3 }); }
    // the long balcony over the door
    K.box('trim', 15, .22, 1.5, 0, 5.62, F + .75, { c: beam, b: .04, r: 6 }); for (const x of [-7, -4.4, -2.1, 2.1, 4.4, 7]) K.box('trim', .26, .6, .9, x, 5.25, F + .45, { c: beam, b: .06, r: 3 }); { const e = F + 1.42, rl = (a, b) => { for (const y of [5.8, 6.72]) K.rod('iron', .03, [a[0], y, a[1]], [b[0], y, b[1]], { c: dark, seg: 4, r: 9 }); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / .24); for (let i = 0; i <= n; i++) { const x = lerp(a[0], b[0], i / n), z = lerp(a[1], b[1], i / n); K.rod('iron', .014, [x, 5.73, z], [x, 6.72, z], { c: dark, seg: 4, r: 9 }); } }; rl([-7.4, e], [7.4, e]); both(s => rl([s * 7.4, F], [s * 7.4, e])); }
    // plain windows: lit boxes with a frame
    const win = (x, y, z, w, h, a = 0, sill = 1) => K.at(x, y, z, a, () => { K.box('win', w, h, .1, 0, 0, .02, { b: 0, r: 9 }); for (const [bw, bh, bx, by] of [[w + .3, .16, 0, -h / 2 - .08], [w + .3, .2, 0, h / 2 + .1], [.14, h, -w / 2 - .07, 0], [.14, h, w / 2 + .07, 0], [.06, h, 0, 0], [w, .06, 0, h * .18]]) K.box('trim', bw, bh, .2, bx, by, .06, { c: pale, b: .015, r: 9 }); if (sill) K.box('snow', w + .26, .07, .18, 0, -h / 2 + .03, .12, { c: [1, 1, 1], b: .02, r: 9 }); });
    for (const x of [-10, -6.65, -3.3, 0, 3.3, 6.65, 10]) { win(x, 12.9, F, 1.25, 2.3); win(x, 12.9, B, 1.25, 2.3, Math.PI); } both(s => { win(s * 10, 7.9, F, 1.2, 2.5); win(s * 9.9, 2.2, F, 1.3, 2.3); for (const z of [-4, -9.1, -14.2]) win(s * EW, 13.4, z, 1.2, 1.9, s * Math.PI / 2); for (const x of [6, 9.6]) for (const y of [2.4, 7.6]) win(s * x, y, B, 1.2, 2.1, Math.PI); });
    // wings, set back a little
    const wy = 11.6; both(s => { const x0 = s * EW, x1 = s * 19.2, za = -4.2, zb = -15.2, f = (a, b, ya, yb, k, c) => s * (b[0] - a[0]) >= 0 && 0 ? 0 : q4(k, [a[0], ya, a[1]], [b[0], ya, b[1]], [b[0], yb, b[1]], [a[0], yb, a[1]], { ...st, c }); const side = (ya, yb, k, c) => { const P = s > 0 ? [[x0, za], [x1, za], [x1, zb], [x0, zb]] : [[x1, za], [x0, za]], Q = s > 0 ? P : [[x0, zb], [x1, zb], [x1, za], [x0, za]]; for (let i = 0; i < 3; i++) f(Q[i], Q[i + 1], ya, yb, k, c); }; side(-.6, 4.1, 'stone', sand); side(4.1, wy, 'siding', cream);
      for (const [y, h, d] of [[4, .28, .14], [wy - .3, .36, .4]]) K.pull('trim', [[0, 0], [d, .04], [d, h - .04], [0, h]], (s > 0 ? [[x0, y, za], [x1, y, za], [x1, y, zb], [x0, y, zb]] : [[x0, y, zb], [x1, y, zb], [x1, y, za], [x0, y, za]]).reverse(), { c: beam, open: 1, r: 9 });
      for (const x of [14.9, 17.5]) for (const [y, h] of [[2.1, 2], [6, 2.1], [9.3, 1.9]]) { win(s * x, y, za, 1.15, h); win(s * x, y, zb, 1.15, h, Math.PI); } for (const z of [-6.6, -9.7, -12.8]) for (const [y, h] of [[2.1, 2], [6, 2.1], [9.3, 1.9]]) win(x1, y, z, 1.15, h, s * Math.PI / 2);
      // hipped roof
      const e = .5, X0 = x0, X1 = x1 + s * e, Za = za + e, Zb = zb - e, zm = (za + zb) / 2, Xm = x1 - s * 3.6, y0 = wy, y1 = wy + 4.6, tri = (k, a, b, c, d, o) => q4(k, a, b, c, d, { ...st, t: 2, c: slate, ...o }); s > 0 ? (tri('roof', [X0, y0, Za], [X1, y0, Za], [Xm, y1, zm], [X0, y1, zm]), tri('roof', [X1, y0, Za], [X1, y0, Zb], [Xm, y1, zm], [Xm, y1, zm]), tri('roof', [X1, y0, Zb], [X0, y0, Zb], [X0, y1, zm], [Xm, y1, zm])) : (tri('roof', [X1, y0, Za], [X0, y0, Za], [X0, y1, zm], [Xm, y1, zm]), tri('roof', [X1, y0, Zb], [X1, y0, Za], [Xm, y1, zm], [Xm, y1, zm]), tri('roof', [X0, y0, Zb], [X1, y0, Zb], [Xm, y1, zm], [X0, y1, zm]));
      K.pull('snow', [[-.5, -.28], [.5, -.28], [.16, .14], [-.16, .14]], [[X0, y1, zm], [Xm + s * .2, y1, zm]], { c: [1, 1, 1], r: 2 }); });
    // the steep main roof with its flat snowy top, windows in the slope and a crest along the edge
    { const e = .55, y0 = top + .05, y1 = top + 6.4, a = [-EW - e, EW + e, F + e, B - e], b = [-EW + 2.3, EW - 2.3, F - 2.3, B + 2.3], c0 = [[a[0], y0, a[2]], [a[1], y0, a[2]], [a[1], y0, a[3]], [a[0], y0, a[3]]], c1 = [[b[0], y1, b[2]], [b[1], y1, b[2]], [b[1], y1, b[3]], [b[0], y1, b[3]]], sb = [1.5, .36], mid = c0.map((p, i) => p.map((v, k) => lerp(v, c1[i][k], k === 1 ? .1 : .24))); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q4('snow', c0[i], c0[j], mid[j], mid[i], { ...st, t: 2, c: [1, 1, 1] }); q4('roof', mid[i], mid[j], c1[j], c1[i], { ...st, t: 2, c: slate }); } const cap = c1.map(p => [p[0] * .8, p[1] + .9, (p[2] - (b[2] + b[3]) / 2) * .8 + (b[2] + b[3]) / 2]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q4('snow', c1[i], c1[j], cap[j], cap[i], { ...st, c: [1, 1, 1] }); } q4('snow', cap[0], cap[1], cap[2], cap[3], { ...st, c: [1, 1, 1] }); K.pull('trim', [[-.14, -.1], [.14, -.1], [.14, .2], [-.14, .2]], c1.slice().reverse(), { closed: 1, c: [.4, .3, .15], r: 9 });
      const dorm = (x, z, an) => K.at(x, top + .5, z, an, () => { const w = 1.9, h = 2.5, d = 2.6; K.box('siding', w, h, d, 0, h / 2, -d / 2, { ...st, c: cream, b: 0, skip: 'tbk' }); win(0, h * .52, 0, 1.05, 1.6); const r = 1.2, L = [[-w / 2 - .22, h - .08], [0, h + r], [w / 2 + .22, h - .08]], z1 = .3, z2 = -d; q4('snow', [L[1][0], L[1][1], z1], [L[0][0], L[0][1], z1], [L[0][0], L[0][1], z2], [L[1][0], L[1][1], z2], { ...st, c: [1, 1, 1] }); q4('snow', [L[2][0], L[2][1], z1], [L[1][0], L[1][1], z1], [L[1][0], L[1][1], z2], [L[2][0], L[2][1], z2], { ...st, c: [1, 1, 1] }); q4('siding', [-w / 2, h, .01], [w / 2, h, .01], [0, h + r - .12, .01], [0, h + r - .12, .01], { ...st, c: cream }); K.pull('trim', [[-.07, -.12], [.07, -.12], [.07, .06], [-.07, .06]], L.map(p => [p[0], p[1], z1 - .02]), { c: beam, r: 9, up: [0, 0, 1] }); });
      for (const x of [-9, -4.5, 0, 4.5, 9]) dorm(x, F + .2, 0); for (const x of [-7.5, 0, 7.5]) dorm(x, B - .2, Math.PI); both(s => { for (const z of [-4.5, -13]) dorm(s * (EW + .2), z, s * Math.PI / 2); for (const z of [-5.5, -12.5]) { K.box('stone', 1.3, 5.2, 1.3, s * 7.4, y1 + 1.2, z, { ...st, c: sand, b: 0, skip: 'b' }); K.box('snow', 1.5, .3, 1.5, s * 7.4, y1 + 3.9, z, { c: [1, 1, 1], b: .1, r: 9 }); } }); }
    // glass roof over the door, held by two rods, with a row of small lamps
    { const z0 = F, z1 = F + 3.1, y = 4.72; K.box('iron', 5.6, .2, .12, 0, y - .1, z1, { c: dark, b: .02, r: 9 }); both(s => { K.box('iron', .12, .2, 3.1, s * 2.74, y, (z0 + z1) / 2, { c: dark, b: .02, r: 9 }); K.rod('iron', .03, [s * 2.5, y, z1 - .2], [s * 1.9, y + 2.2, F], { c: dark, r: 9 }); K.box('stone', .34, 4.7, .34, s * 2.6, 2.3, z1 - .1, { ...st, c: [.1, .09, .08], b: .03 }); K.lathe('brass', [[.3, 0], [.3, .25], [.2, .4]], s * 2.6, 0, z1 - .1, { c: [.9, .6, .22], seg: 12 }); }); for (let i = 1; i < 6; i++) K.box('iron', .06, .1, 3.1, -2.8 + i * .933, y, (z0 + z1) / 2, { c: dark, b: 0, r: 9 }); K.box('snow', 5.5, .16, 3, 0, y + .17, (z0 + z1) / 2, { c: [1, 1, 1], b: .06, r: 9 }); for (let i = 0; i < 15; i++) K.ball('bulb', .055, -2.66 + i * .38, y - .24, z1 + .02, { rings: 4, seg: 6 }); }
    // lanterns and clipped firs by the door
    both(s => { K.box('iron', .3, .5, .3, s * 1.98, 2.75, F + .3, { c: dark, b: .03, r: 9 }); K.box('bulb', .2, .34, .32, s * 1.98, 2.74, F + .3, { b: .02, r: 9 }); K.box('bulb', .32, .34, .2, s * 1.98, 2.74, F + .3, { b: .02, r: 9 }); for (const [x, z] of [[3.9, 2.4], [3.9, 5.6]]) { K.lathe('trim', [[.34, 0], [.46, .1], [.5, .62], [.56, .66], [.56, .74], [.44, .74], [.4, .6], [0, .6]], s * x, 0, z, { c: [.2, .18, .16], seg: 14 }); for (let i = 0; i < 4; i++) { K.lathe('fir', [[.02, .55 + i * .5], [.62 - i * .14, .62 + i * .5], [.06, 1.35 + i * .52]], s * x, 0, z, { c: [.03, .085, .045], seg: 11 }); K.lathe('snow', [[.36 - i * .08, .98 + i * .5], [.06, 1.37 + i * .52], [0, 1.38 + i * .52]], s * x, .015, z, { c: [1, 1, 1], seg: 11 }); } for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.4; K.ball('bulb', .024, s * x + Math.sin(a) * (.6 - t * .5), .72 + t * 1.75, z + Math.cos(a) * (.6 - t * .5), { rings: 3, seg: 5 }); } } });
    const A = { stone: vc(wall('stone')), siding: vc(wall('wood')), trim: vc(M('#fff', .75)), roof: vc(new T3.MeshStandardMaterial({ map: slates(), roughness: .5, envMapIntensity: .5 })), snow: vc(snowGround({ noRock: 1, side: T3.DoubleSide })), iron: vc(M('#fff', .5, .4)), brass: vc(M('#fff', .3, .9)), fir: vc(M('#fff', .9)), win: litWin(.1, 1.9), bulb: new T3.MeshBasicMaterial({ color: new T3.Color(2.6, 1.75, .9) }) }; A.stone.color.multiplyScalar(1.5);  A.win.envMapIntensity = .4; A.win.vertexColors = false;
    const g = new T3.Group(); for (const k in K.g) { const q = K.g[k], n = q.p.length / 3, G1 = new T3.BufferGeometry(), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = q.c[i * 4 + j]; G1.setAttribute('position', new T3.Float32BufferAttribute(q.p, 3)); G1.setAttribute('normal', new T3.Float32BufferAttribute(q.n, 3)); G1.setAttribute('uv', new T3.Float32BufferAttribute(q.u, 2)); G1.setAttribute('color', new T3.Float32BufferAttribute(c, 3)); G1.setIndex(q.i); g.add(mesh(G1, A[k], k !== 'bulb' && k !== 'win')); }
    { const sg = new T3.Mesh(new T3.PlaneGeometry(9.6, .92), new T3.MeshBasicMaterial({ transparent: true, depthWrite: false, color: new T3.Color(1.5, 1.35, 1.1), map: canvasTex(1024, 98, (c, w, h) => { c.font = '600 74px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = 'THE LODGE', L = 84; c.fillStyle = '#ffd48c'; [...s].forEach((q, i) => c.fillText(q, w / 2 + (i - (s.length - 1) / 2) * L, h / 2 + 4)); }) })); sg.position.set(0, 11.25, F + .14); g.add(sg); }
    { const P = [], U = [], up = (x, y, z, w, h, a = 0) => { const s = Math.sin(a), c = Math.cos(a), q = (u, v) => { P.push(x + (u - .5) * w * c, y + v * h, z - (u - .5) * w * s); U.push(u, v); }; for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) q(u, v); }; for (const x of [-8.1, -2.55, 2.55, 8.1]) up(x, 5.9, F + .16, 4.6, 9.2); for (const x of [-10, 10]) up(x, .3, F + .16, 4.6, 5); for (const s of [-1, 1]) { up(s * 15.9, .3, -4.16, 6, 10.5); }
      const G1 = new T3.BufferGeometry(); G1.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); G1.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); const wm = new T3.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T3.AdditiveBlending, color: '#000', map: canvasTex(64, 128, (c, w, h) => { const m = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 1 - y / h, u = Math.abs(x / w - .5) * 2, k = Math.pow(clamp(1 - u / (.3 + v * .7), 0, 1), 1.3) * Math.pow(1 - v, 1.5) * Math.min(1, v * 14) * 255, i = (y * w + x) * 4; m.data[i] = m.data[i + 1] = m.data[i + 2] = k; m.data[i + 3] = 255; } c.putImageData(m, 0, 0); }) }), q = new T3.Mesh(G1, wm); q.renderOrder = 1; g.add(q); R.tick.push(() => { const n = Math.max(Sky.night, smooth(17.9, 19.2, Sky.hour) * .75); wm.color.setRGB(.62 * n, .36 * n, .15 * n); q.visible = n > .02; }); }
    g.position.set(AT.x, AT.y, AT.z); g.rotation.y = AT.a; R.g.add(g);
    // cleared stones before the door
    const ap = surfGeo(14, 10, (u, v) => { const x = (u - .5) * 11, z = lerp(.3, 13 - x * x * .09, v), [X, Z] = out(x, z); return [X, AT.y - .03, Z]; }), P = ap.attributes.position, U = ap.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 5, P.getZ(i) / 5); ap.computeVertexNormals(); if (ap.attributes.normal.getY(0) < 0) { ap.index.array.reverse(); ap.computeVertexNormals(); } const am = roadMat('cobble', -5).clone(), aq = new T3.Mesh(ap, am); aq.receiveShadow = true; R.g.add(aq);
  }

  // ---------- where you can stand. Everything in the room's own frame ----------
  const solid = []; const box = (x0, x1, z0, z1, y0, y1, big) => solid.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, hx: Math.abs(x1 - x0) / 2, hz: Math.abs(z1 - z0) / 2, y0, y1, o: { hx: big ? 9 : .1 } }), post = (x, z, r, y0 = 0, y1 = 3) => solid.push({ x, z, r, y0, y1, o: { hx: .1 } });
  for (const s of [-1, 1]) {
    box(s * W - (s > 0 ? .1 : -.1), s * (W + 7.2), -4.2, -15.2, -2, 30, 1); box(s * (W - .1), s * (W + .9), .5, -D - .6, -2, 30, 1); box(s * 1.5, s * (W + .6), -.06, .55, -2, 30, 1);
    box(s * 2.56, s * 2.86, Z0 + .3, ZS, 0, LY + 1); box(s * FW, s * (GX + .1), ZS - .18, ZS + .05, 0, GY + 1); box(s * (GX - .05), s * (GX + .15), ZS, ZB, GY - .6, GY + 1.2); box(s * 2.45, s * 2.75, .6, .1, 0, 0); // stair sides, the wall under the side flights, gallery rails
    for (const z of [ZB, -6.87, -10.93, ZS]) post(s * (GX + .12), z, .33, 0, GY + 3); post(s * 2.75, ZB, .33); post(s * 2.84, Z0 + .16, .2); post(s * 2.6, 3.4, .25); post(s * 3.9, 2.4, .55); post(s * 3.9, 5.6, .55);
    post(-9, -8.9 + s * 1.2, .5); box(-11.2, -9.2, -8.9 + s * 3.35 - .45, -8.9 + s * 3.35 + .45, 0, 1.2); post(-11.2, -8.9 + s * 2.1, .2);
  }
  box(-W, W, -D + .05, -D - .9, -2, 30, 1); box(-GX, GX, ZB - .1, ZB + .1, GY - .6, GY + 1.2); box(-1.5, 1.5, -.06, .55, 3.5, 30, 1); box(-W, -11.2, -10.5, -7.3, 0, 3); post(-9.55, -8.9, .5); box(9.2, 10.1, -11.3, -6.5, 0, 1.2); box(11.6, W, -11, -6.8, 0, 3);
  const floors = (x, z, y) => { // the floor under a point for somebody whose feet are at y
    const a = Math.abs(x); if (z <= Z0 + .02 && a < FW && z > ZT) return Math.min(LY, Math.max(0, Math.ceil((Z0 - z) / TR)) * RI); if (z <= ZS && a < GX) return a < FW ? LY : Math.min(GY, LY + Math.ceil((a - FW) / TR) * RI); if (z <= ZT && a < FW) return LY; return (a >= GX || z >= ZB) && y > GY - 1 ? GY : 0;
  };
  const inRoom = (x, z) => Math.abs(x) < W && z < 0 && z > -D;

  // the doors stay shut, and lit panes stand in every opening, until the room is there and the camera is near
  const shut = { x: 0, z: .3, hx: 1.6, hz: .3, y0: -2, y1: 4, o: { hx: 9 } }; let panes = null;
  const pane = () => canvasTex(128, 192, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#a8662c'); g.addColorStop(.45, '#ffc878'); g.addColorStop(1, '#b06a2e'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(60,26,10,.55)'; c.fillRect(0, h * .72, w, h); c.fillStyle = 'rgba(255,236,190,.9)'; for (const x of [.3, .7]) { c.beginPath(); c.arc(w * x, h * .4, 5, 0, 7); c.fill(); } c.fillStyle = '#2a170c'; for (const x of [0, .25, .5, .75, 1]) c.fillRect(w * x - 2, 0, 4, h); for (const y of [.36, .62]) c.fillRect(0, h * y - 2, w, 4); });
  function add(R) {
    R.spots.push({ id: 'lodge', name: 'The lodge', x: out(0, 12)[0], z: out(0, 12)[1] }); outside(R); solid.push(shut);
    const P = [], U = []; for (const h of [DOOR, SIDE(1), SIDE(-1), UP(-5), UP(0), UP(5)]) { const A = Hall.arch(h), x0 = Math.min(...A.map(q => q[0])), x1 = Math.max(...A.map(q => q[0])), y0 = Math.min(...A.map(q => q[1])), y1 = Math.max(...A.map(q => q[1])), v = q => { P.push(q[0], q[1], .2); U.push((q[0] - x0) / (x1 - x0), (q[1] - y0) / (y1 - y0)); }; for (let i = 1; i < A.length - 1; i++) { v(A[0]); v(A[i]); v(A[i + 1]); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); const pm = new T3.MeshBasicMaterial({ map: pane(), side: T3.DoubleSide }); panes = new T3.Mesh(g, pm); panes.position.set(AT.x, AT.y, AT.z); panes.rotation.y = AT.a; R.g.add(panes);
    R.tick.push(() => { const q = R.room, d = Math.hypot(Eye.x - AT.x, Eye.z - AT.z), k = lerp(.8, 1.7, Math.max(Sky.night, smooth(16.5, 18.6, Sky.hour))); pm.color.setScalar(k); if (q && q.all.visible && !q.lit && (!window.Quick?.on || Quick.made(q.all) ? (q.seen = (q.seen || 0) + 1) : q.seen = 0) > 20) q.lit = 1; panes.visible = !q || !q.all.visible || !q.lit; });
    const feet = () => G.onFoot ? G.foot.y - AT.y : 0, h0 = R.h.bind(R), hit0 = R.hit.bind(R);
    R.h = (x, z) => { const [a, b] = into(x, z); return Math.abs(a) < W + .1 && b < .5 && b > -D - .1 ? AT.y + floors(a, b, feet()) : Math.abs(a) < 5.5 && b >= .5 && b < 8 ? AT.y - .02 : h0(x, z); };
    R.lid = (x, z) => { const [a, b] = into(x, z); if (!inRoom(a, b)) return 1e9; return AT.y + ((Math.abs(a) > GX - .3 || b > ZB - .3) && feet() < GY - 1 ? 4.1 : H - .7); };
    R.hit = (x, z, r, y) => { const was = hit0(x, z, r, y), [a, b] = into(x, z); if (Math.abs(a) > 21 || b > 7 || b < -21) return was; let best = null; const f = feet(), cam = r === .35;
      if (r > .6) { const qx = clamp(a, -W, W), qz = clamp(b, -D, .5), d = Math.hypot(a - qx, b - qz); if (d < r) best = d > 1e-4 ? [(a - qx) / d, (b - qz) / d, r - d, { hx: 9 }] : [0, 1, r + .5 - b, { hx: 9 }]; }
      for (const o of solid) { if (cam ? o.o.hx < 1 : f + .6 < o.y0 || f + .25 > o.y1) continue; const dx = a - o.x, dz = b - o.z; let n; if (o.r) { const d = Math.hypot(dx, dz), p = r + o.r - d; if (p > 0) n = [dx / (d || 1), dz / (d || 1), p]; } else { const qx = clamp(dx, -o.hx, o.hx), qz = clamp(dz, -o.hz, o.hz), ex = dx - qx, ez = dz - qz, d = Math.hypot(ex, ez); if (d > r) continue; if (d > 1e-4) n = [ex / d, ez / d, r - d]; else { const px = o.hx - Math.abs(dx), pz = o.hz - Math.abs(dz); n = px < pz ? [Math.sign(dx) || 1, 0, px + r] : [0, Math.sign(dz) || 1, pz + r]; } } if (n && (!best || n[2] > best[2])) best = [...n, o.o]; }
      if (!best) return was; const w = [best[0] * CS + best[1] * SN, -best[0] * SN + best[1] * CS, best[2], best[3]]; return was && was[2] > w[2] ? was : w; };
  }
  function open(R) {
    if (R.room) return; const { all, low } = room(); R.g.add(all); solid.splice(solid.indexOf(shut), 1); R.plug.visible = false;
    { const rg = surfGeo(1, 14, (u, v) => { const [X, Z] = out((u - .5) * 2.3, lerp(.1, 8.2, v)); return [X, AT.y - .005, Z]; }), rm = new T3.MeshLambertMaterial({ map: TEX.hall_cloth, color: '#7d1f1c', side: T3.DoubleSide, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -9 }); const u = rg.attributes.uv; for (let i = 0; i < u.count; i++) { const x = (i => i)(u.getX(i)), y = u.getY(i); u.setXY(i, x, y * 3.5); } rg.computeVertexNormals(); const m = new T3.Mesh(rg, rm); m.receiveShadow = true; R.g.add(m); }
    const L = (x, y, z, c, i, rr, o) => { const [X, Z] = out(x, z); lamp(R, X, AT.y + y, Z, c, i, rr, o); }; L(0, 3.3, 2.4, '#ffbe78', 20, 15, { day: .15, pri: 20 }); for (const s of [-1, 1]) L(s * 9.5, 3, 5.5, '#ffb56a', 20, 15, {}); L(0, 6.2, -6.9, '#ffcf96', 46, 17, { day: 1, pri: 40 }); L(-10.6, 1, -8.9, '#ff7a30', 16, 9, { day: 1, pri: 30, f: (l, t) => { l.intensity *= look.fire; } }); L(10, 2.1, -8.9, '#ffc680', 9, 7, { day: 1, pri: 10 }); L(0, 5.2, -15.6, '#ffcb90', 12, 8, { day: 1, pri: 10 });
    const hemi = new T3.Color('#ffdcb4'), floor = new T3.Color('#8a5a34'); R.room = { k: 0, all, low, in: false };
    R.tick.push((dt, t) => {
      const d = Math.hypot(Eye.x - AT.x, Eye.z - AT.z), [ex, ez] = into(Eye.x, Eye.z), q = R.room; all.visible = d < 52; q.in = inRoom(ex, ez) && Eye.y > AT.y - 1 && Eye.y < AT.y + H; const mir = q.in && !G.noMirror || (d < 26 && ez > 0 && !G.lite); low.visible = mir; look.mirror = mir ? 1 : 0; 
      look.fire = .72 + noise(t * 6, 3) * .6; const n = Sky.night, du = smooth(16.2, 19, Sky.hour); look.sky = [lerp(lerp(1.05, .8, du), .035, n), lerp(lerp(1.15, .68, du), .05, n), lerp(lerp(1.35, .8, du), .1, n)]; for (const f of live) f();
      const [fx, fz] = G.onFoot ? into(G.foot.x, G.foot.z) : [99, 99], on = G.onFoot && Math.abs(fx) < W && fz < .2 && fz > -D; R.cozy = q.in; R.dry = on || (Math.abs(fx) < 5.5 && fz < 9 && fz > -D); q.k = damp(q.k, on || q.in ? 1 : 0, 5, dt); if (G.eye) q.k = q.in ? 1 : 0;
      if (q.k > .01) { const s = Sky; s.hemi.color.lerp(hemi, q.k); s.hemi.groundColor.lerp(floor, q.k); s.hemi.intensity = lerp(s.hemi.intensity, 2.6, q.k); s.light.intensity *= 1 - q.k * .97; }
      if (Snow.o) Snow.o.visible = !q.in; });
  }
  function people(R) {
    // a few people who do not mind the cold outside any more
    const r = rng(77), man = [], wom = [], who = (L, x, y, z, a, o = {}) => { const [X, Z] = out(x, z); L.push(guest(r, { x: X, z: Z, y: AT.y + y, a: a + AT.a, mode: 'idle', ...o })); post(x, z, .26, y, y + 2); }; who(man, 11, 0, -9.3, -Math.PI / 2, { top: '#3a1418', legs: '#15161a', hat: '#3a1418' }); who(wom, 11, 0, -8.1, -Math.PI / 2, { top: '#3a1418', legs: '#15161a', hat: '#3a1418' }); who(man, -7.9, 0, -8.5, -1.7); who(wom, -7.8, 0, -9.5, -1.3); who(wom, 4.6, 0, -4.9, 2.3); who(man, 5.3, 0, -5.7, -.8); who(man, 6.6, GY, -2.2, Math.PI); who(wom, 5.7, GY, -2.15, Math.PI + .3); who(man, 9.9, GY, -12, -1.2); who(wom, -1.7, LY, -16.9, Math.PI); who(man, 8.6, 0, -8.9, Math.PI / 2);
    const f1 = new Folk('man', man), f2 = new Folk('woman', wom), sh = feetShade([...man, ...wom]); R.g.add(f1.m, f2.m, sh);
    R.tick.push(() => { f1.m.visible = f2.m.visible = sh.visible = R.room.all.visible; });
  }
  return { add, open, people, load, out, into, AT };
})();
