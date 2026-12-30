// Beast: the lifted grey Sprinter. Forward is +z, up is +y, passenger side is -x.
'use strict';
const table = (rows) => z => { if (z <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (z <= rows[i][0]) { const [a, p] = rows[i - 1], [b, q] = rows[i]; return lerp(p, q, (z - a) / (b - a)); } return rows[rows.length - 1][1]; };
const VAN = {
  y0: .56,
  top: table([[-3.47, 2.42], [-3.4, 2.66], [-3.2, 2.78], [-2, 2.82], [.9, 2.83], [1.3, 2.78], [1.52, 2.66], [2.45, 1.76], [2.62, 1.66], [3.1, 1.52], [3.36, 1.4], [3.48, 1.22]]),
  hw: table([[-3.47, .95], [-3.3, 1], [2.1, 1], [2.8, .97], [3.25, .9], [3.48, .78]]),
  prof(z, t) { // t 0 sill .. 1 roof centre  -> [x,y]
    const top = this.top(z), y0 = this.y0, h = top - y0, rc = Math.min(.26, h * .3), W = this.hw(z);
    const tx = y => W * (y < 1.3 ? lerp(.965, 1, smooth(y0, 1, y)) : 1 - .1 * Math.pow((y - 1.3) / 1.45, 1.35));
    const yc = top - .035 - rc;
    if (t <= .7) { const y = y0 + (yc - y0) * (t / .7); return [tx(y), y]; }
    const xs = tx(yc);
    if (t <= .86) { const p = (t - .7) / .16 * Math.PI / 2; return [xs - rc + rc * Math.cos(p), yc + rc * Math.sin(p)]; }
    const k = (t - .86) / .14; return [(xs - rc) * (1 - k), top - .035 * (1 - k) * (1 - k)];
  },
  tOfY(z, y) { const top = this.top(z), rc = Math.min(.26, (top - this.y0) * .3); return clamp(.7 * (y - this.y0) / (top - .035 - rc - this.y0), 0, .74); }
};
function surfGeo(nu, nv, fn) {
  const P = [], I = [], U = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...fn(i / nu, j / nv)); U.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// panel lying on the body between z0..z1 and y ranges, side +1 driver / -1 passenger
function panel(z0, z1, ylo, yhi, side, off = .012, nu = 10, nv = 6) {
  const lo = typeof ylo === 'function' ? ylo : () => ylo, hi = typeof yhi === 'function' ? yhi : () => yhi;
  return surfGeo(nu, nv, (u, v) => { const z = side > 0 ? lerp(z1, z0, u) : lerp(z0, z1, u), y = lerp(lo(z), hi(z), v), p = VAN.prof(z, VAN.tOfY(z, y)); return [side * (p[0] + off), p[1], z]; });
}
function makeWheel() {
  const g = new T3.Group(), R = .43, W = .3;
  const pts = [[.24, -W / 2 + .02], [.36, -W / 2], [.41, -W / 2 + .03], [R, -W / 2 + .07], [R, W / 2 - .07], [.41, W / 2 - .03], [.36, W / 2], [.24, W / 2 - .02]].map(p => new T3.Vector2(p[0], p[1]));
  const parts = [tint(new T3.LatheGeometry(pts, 28).rotateZ(Math.PI / 2), '#141414')];
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; for (const s of [-1, 1]) parts.push(tint(boxG(.12, .035, .06, 0, 0, 0).translate(s * .08, R + .004, 0).rotateX(a + s * .06), '#0c0c0c')); }
  g.add(mesh(mergeGeos(parts), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .95 })));
  const rim = []; const S = 1;
  rim.push(tint(new T3.CylinderGeometry(.245, .245, .22, 24, 1, true).rotateZ(Math.PI / 2), '#1c1c1e'));
  for (const s of [-1, 1]) { rim.push(tint(xf(new T3.CylinderGeometry(.235, .21, .03, 24), s * .1, 0, 0, 0, 0, Math.PI / 2), '#17171a')); rim.push(tint(xf(new T3.CylinderGeometry(.085, .1, .07, 16), s * .14, 0, 0, 0, 0, Math.PI / 2), '#2c2c30'));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; rim.push(tint(boxG(.02, .07, .055, s * .12, 0, 0).translate(0, .165, 0).rotateX(a), '#050505')); rim.push(tint(sphG(.013, s * .165, .062, 0, 1, 1, 1, 6, 4).rotateX(a + .5), '#8b8b90')); } }
  g.add(mesh(mergeGeos(rim), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .4, metalness: .6, side: T3.DoubleSide }), false));
  return g;
}
// Road salt, spray and window holes, painted by the shader in the van's own space
const HOLES = `float bx=abs(vBP.x), by=vBP.y, bz=vBP.z; float rt=2.66-(bz-1.52)*.968;
bool hole=false; if(bx>.55){ if(bz>1.2&&bz<2.2&&by>mix(1.52,1.62,smoothstep(1.9,2.24,bz))&&by<min(2.18,rt-.42)) hole=true; if((vBP.x>0.||uDoor<0.)&&bz>-.73&&bz<.8&&by>1.54&&by<2.18) hole=true; if(bz>-2.93&&bz<-2.17&&by>1.64&&by<2.14) hole=true; if(uDoor>.5&&vBP.x<0.&&bz>-.95&&bz<1.08&&by>.8&&by<2.39) hole=true; }
if(bz>1.62&&bz<2.44&&by>rt-.2&&bx<.86) hole=true; if(hole) discard;`;
function grime(m, U, holes, dry, amt = 1) {
  m.onBeforeCompile = s => { s.uniforms.uDoor = { value: holes === 2 ? -1 : 1 }; s.uniforms.uSalt = U.salt; s.uniforms.uCab = U.cabin; s.uniforms.tSn = { value: TEX.snow_n };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBP=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBP; uniform float uDoor,uSalt,uCab; uniform sampler2D tSn; float gS;')
      .replace('#include <map_fragment>', (holes ? HOLES : '') + (dry ? 'gS=0.;' : `vec2 gu=abs(vBP.x)>.7?vBP.zy:vBP.xy; float g1=texture2D(tSn,gu*vec2(.23,.31)).b, g2=texture2D(tSn,gu*vec2(1.3,.35)+.3).b, g3=texture2D(tSn,gu*2.9).b; float arch=max(smoothstep(1.1,.5,length(vBP.zy-vec2(2.2,.45))),smoothstep(1.2,.5,length(vBP.zy-vec2(-2.4,.5)))); float ht=vBP.y+(g1-.5)*.5+(g2-.5)*.28-arch*.3-smoothstep(-3.2,-3.5,vBP.z)*.45; float dry=smoothstep(1.5,.5,ht); gS=clamp(dry*dry*.95+dry*(g3-.5)*.7,0.,1.)*uSalt*${amt.toFixed(2)}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.395,.39)+(g3-.5)*.12,gS*.8);`))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,gS);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-gS;')
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>').replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat*(1.-gS);')
      .replace('#include <emissivemap_fragment>', dry ? 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.72,.42)*uCab*(.5+.7*smoothstep(1.,2.5,vBP.y));' : '#include <emissivemap_fragment>'); };
  m.customProgramCacheKey = () => 'grime' + !!holes + !!dry + amt; return m;
}
// share normals between touching corners, unless the edge is sharper than about 60 degrees
function soften(g, lim = .5) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => Math.round(p.getX(i) * 2e3) + ',' + Math.round(p.getY(i) * 2e3) + ',' + Math.round(p.getZ(i) * 2e3); for (let i = 0; i < p.count; i++) (m.get(k(i)) || m.set(k(i), []).get(k(i))).push(i); const o = n.array.slice(); for (const L of m.values()) for (const i of L) { let x = 0, y = 0, z = 0; for (const j of L) { const a = o[j * 3], b = o[j * 3 + 1], c = o[j * 3 + 2]; if (a * o[i * 3] + b * o[i * 3 + 1] + c * o[i * 3 + 2] > lim) { x += a; y += b; z += c; } } const l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); } return g; }
// a box with soft edges
function pad3(w, h, d, r, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const s = new T3.Shape(), a = w / 2 - r, b = h / 2 - r, q = Math.min(r * 1.4, Math.min(a, b) * .9); s.moveTo(-a + q, -b); s.lineTo(a - q, -b); s.quadraticCurveTo(a, -b, a, -b + q); s.lineTo(a, b - q); s.quadraticCurveTo(a, b, a - q, b); s.lineTo(-a + q, b); s.quadraticCurveTo(-a, b, -a, b - q); s.lineTo(-a, -b + q); s.quadraticCurveTo(-a, -b, -a + q, -b); return xf(soften(new T3.ExtrudeGeometry(s, { depth: d - r * 2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 3 }).translate(0, 0, -d / 2 + r)), x, y, z, rx, ry, rz); }
// The inside: four swivelling captain's chairs, then (looking back) counter with range on the right, wet room with the toilet in the shower on the left, two bunks across the back.
const SEATS = [[.43, 1.22], [-.43, 1.22], [.43, -.12], [-.43, -.12]];
function makeCabin(body, U) {
  const g = new T3.Group(); body.add(g); const lit = m => { const k = m.onBeforeCompile; m.onBeforeCompile = s => { k && k(s); s.uniforms.uCab = U.cabin; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHt=(modelMatrix*vec4(position,1.)).y-(modelMatrix*vec4(0.,0.,0.,1.)).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHt; uniform float uCab;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.74,.45)*uCab*(.10+.42*smoothstep(.7,2.4,vHt)+.5*max(0.,dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz))*smoothstep(.6,1.6,vHt)+.14*abs(dot(normal,(viewMatrix*vec4(0.,0.,1.,0.)).xyz)));'); }; m.customProgramCacheKey = () => 'cabin'; return m; };
  const mat = lit(new T3.MeshStandardMaterial({ vertexColors: true, roughness: .72, envMapIntensity: .35 })), wood = lit(new T3.MeshStandardMaterial({ map: TEX.walnut, color: '#c4b79c', roughness: .5, envMapIntensity: .4 })), leather = lit(new T3.MeshStandardMaterial({ vertexColors: true, roughness: .42, envMapIntensity: .5 })), Fm = lit(new T3.MeshStandardMaterial({ map: tiled('wood', 1, 1), color: '#8d8078', roughness: .7, envMapIntensity: .3 }));
  const A = [], W = [], E = [], t = (geo, c) => A.push(tint(geo.index ? geo.toNonIndexed() : geo, c)), uvs = (geo, k = 1.4) => { const q = geo.index ? geo.toNonIndexed() : geo, p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); nx > .5 ? u.setXY(i, p.getZ(i) * k, p.getY(i) * k) : ny > .5 ? u.setXY(i, p.getZ(i) * k, p.getX(i) * k) : u.setXY(i, p.getX(i) * k, p.getY(i) * k); } return q; }, w = geo => W.push(uvs(geo));
  g.add(mesh(uvs(boxG(1.8, .04, 5.5, 0, .66, -.75), .8), Fm, false));
  t(boxG(1.72, .02, 5, 0, 2.585, -.95), '#2c2c2f'); for (let i = 0; i < 11; i++) w(boxG(.1, .018, 4.7, -.62 + i * .124, 2.565, -1.05)); // slatted ceiling
  // dash and wheel
  t(pad3(1.7, .42, .5, .09, 0, 1.24, 2.2, -.12), '#202125'); t(boxG(1.76, .55, .4, 0, .92, 2.36), '#17181a'); t(pad3(.42, .3, .1, .03, 0, 1.38, 1.98, -.25), '#0b0c0e'); E.push([boxG(.32, .17, .01, 0, 1.4, 1.93, -.25), '#5f9fd0'], [boxG(.26, .1, .01, .43, 1.44, 1.99, -.3), '#c8d8e6']);
  t(xf(new T3.TorusGeometry(.19, .018, 8, 28), .43, 1.33, 1.76, -.42), '#0c0c0d'); t(xf(new T3.CylinderGeometry(.03, .04, .3, 10), .43, 1.25, 1.9, 1.15), '#101113'); t(boxG(.34, .035, .03, .43, 1.33, 1.76, -.42), '#141416'); t(xf(new T3.CylinderGeometry(.055, .055, .035, 16), .43, 1.33, 1.755, 1.15), '#1b1b1e');
  w(boxG(1.5, .3, .5, 0, 2.38, 1.2)); t(boxG(1.52, .02, .52, 0, 2.225, 1.2), '#1a1a1c'); for (const x of [-.55, .55]) { t(xf(new T3.CylinderGeometry(.075, .075, .02, 20), x, 2.38, .945, Math.PI / 2), '#0d0d0f'); t(xf(new T3.TorusGeometry(.075, .008, 6, 20), x, 2.38, .94), '#8d8f94'); } // cab shelf with speakers
  // galley on the driver side (your right as you look to the back)
  const gz = -1.42, gl = 1.12; t(boxG(.52, .06, gl, .62, .71, gz), '#111214'); w(boxG(.52, .78, gl, .62, 1.13, gz)); t(boxG(.565, .04, gl + .04, .61, 1.54, gz), '#d8d4cb'); t(boxG(.02, .5, gl, .885, 1.8, gz), '#c9c6bd'); for (let i = 0; i < 6; i++) t(boxG(.006, .5, .008, .872, 1.8, gz - .5 + i * .2), '#98958c');
  for (const z of [gz - .28, gz + .28]) { t(boxG(.012, .7, .008, .356, 1.13, z + .27), '#3b2412'); }
  t(boxG(.02, .5, .5, .352, 1.19, gz + .27), '#15161a'); t(boxG(.012, .3, .4, .34, 1.13, gz + .27), '#050506'); t(xf(new T3.CylinderGeometry(.012, .012, .42, 8), .325, 1.345, gz + .27, Math.PI / 2), '#c9ccd1'); for (let i = 0; i < 4; i++) t(xf(new T3.CylinderGeometry(.018, .018, .025, 12), .335, 1.41, gz + .1 + i * .11, 0, 0, Math.PI / 2), '#c9ccd1'); // range
  t(boxG(.42, .012, .5, .62, 1.566, gz + .27), '#0a0a0c'); for (const [x, z] of [[.53, .14], [.72, .14], [.53, .4], [.72, .4]]) { t(xf(new T3.TorusGeometry(.066, .008, 6, 18), x, 1.578, gz + z, Math.PI / 2), '#2b2c30'); for (let k = 0; k < 2; k++) t(boxG(.15, .012, .012, x, 1.588, gz + z, 0, k * Math.PI / 2), '#1d1e21'); } t(xf(new T3.CylinderGeometry(.075, .06, .1, 18), .53, 1.645, gz + .14), '#9aa0a8'); t(boxG(.16, .015, .025, .4, 1.67, gz + .14), '#1b1b1d');
  for (let i = 0; i < 3; i++) t(boxG(.012, .018, .16, .345, 1.38 - i * .22, gz - .28), '#c9ccd1'); t(boxG(.2, .03, .32, .62, 1.575, gz - .3), '#8a5a30'); t(xf(new T3.CylinderGeometry(.04, .045, .16, 14), .78, 1.64, gz - .1), '#5a2f17');
  w(boxG(.36, .34, 2.6, .68, 2.36, -.75)); for (const z of [-1.95, -1.4, -.85, -.3, .25]) t(boxG(.01, .3, .008, .497, 2.36, z), '#3a2310'); for (const z of [-1.67, -1.12, -.57, 0]) { t(boxG(.015, .014, .1, .492, 2.24, z), '#c9ccd1'); E.push([xf(new T3.CylinderGeometry(.03, .03, .008, 14), .66, 2.186, z), '#ffd08a']); }
  // wet room on the passenger side: toilet inside the shower
  const bz = -1.45, bl = .96; t(boxG(.74, 1.9, .03, -.54, 1.62, bz + bl / 2), '#d9dad8'); t(boxG(.74, 1.9, .03, -.54, 1.62, bz - bl / 2), '#d9dad8'); w(boxG(.76, 1.9, .012, -.54, 1.62, bz + bl / 2 + .022)); t(boxG(.02, 1.9, bl, -.875, 1.62, bz), '#e6e7e5'); t(boxG(.72, .07, bl, -.54, .71, bz), '#eceded'); t(xf(new T3.CylinderGeometry(.045, .045, .012, 16), -.42, .75, bz), '#8f949b');
  for (const z of [bz - bl / 2 + .02, bz + bl / 2 - .02]) t(boxG(.04, 1.9, .04, -.18, 1.62, z), '#1a1b1e'); t(boxG(.04, .05, bl, -.18, 2.55, bz), '#1a1b1e'); for (let i = 0; i < 5; i++) t(xf(new T3.CylinderGeometry(.022, .026, 1.72, 8), -.172, 1.62, bz + .27 + i * .038), i % 2 ? '#c7d0d3' : '#b4bec2');
  t(pad3(.4, .34, .42, .05, -.64, .92, bz - .12), '#e3e1da'); t(pad3(.38, .05, .4, .02, -.62, 1.11, bz - .12), '#f4f3ef'); t(xf(new T3.TorusGeometry(.125, .022, 8, 22), -.6, 1.145, bz - .12, Math.PI / 2), '#ffffff'); t(pad3(.06, .36, .36, .02, -.81, 1.28, bz - .12, 0, 0, .12), '#f4f3ef'); t(boxG(.02, .05, .05, -.44, .98, bz - .02), '#2f6b3f'); t(xf(new T3.CylinderGeometry(.008, .008, .16, 6), -.44, 1.0, bz - .22, 0, 0, Math.PI / 2), '#8f949b'); // composting toilet, crank on the side
  t(xf(new T3.CylinderGeometry(.01, .01, .8, 8), -.84, 2.0, bz + .24), '#c9ccd1'); t(xf(new T3.CylinderGeometry(.075, .06, .025, 20), -.74, 2.38, bz + .24, 0, 0, .3), '#d5d8dc'); t(xf(new T3.CylinderGeometry(.01, .01, .12, 8), -.8, 2.4, bz + .24, 0, 0, 1.4), '#c9ccd1'); t(boxG(.04, .06, .12, -.85, 1.6, bz + .24), '#c9ccd1');
  // two bunks across the back
  for (const [y, c, c2] of [[1.02, '#39424d', '#b6432f'], [1.76, '#4a4f45', '#d8cfbd']]) { w(boxG(1.76, .09, 1.36, 0, y, -2.72)); t(pad3(1.7, .16, 1.28, .05, 0, y + .12, -2.72), '#e7e3da'); t(pad3(1.2, .1, 1.3, .045, .24, y + .22, -2.72), c); t(pad3(.24, .11, 1.31, .045, -.27, y + .225, -2.72), c2); for (const z of [-2.42, -3.02]) t(pad3(.34, .13, .5, .055, -.66, y + .26, z, 0, 0, .1), '#f3f0ea'); E.push([boxG(1.6, .012, .02, 0, y - .055, -2.03), '#ffc27a']); }
  w(boxG(1.76, .34, .03, 0, .84, -2.06)); for (const x of [-.45, .45]) t(boxG(.2, .02, .015, x, .9, -2.04), '#c9ccd1'); for (const x of [.3, .5]) t(boxG(.03, 1.1, .03, x, 1.35, -1.99), '#1a1b1e'); for (let i = 0; i < 4; i++) t(boxG(.2, .025, .03, .4, .98 + i * .22, -1.99), '#1a1b1e'); for (const x of [-.885, .885]) t(boxG(.02, 1.75, 1.4, x, 1.6, -2.72), '#2b2c30'); t(boxG(1.76, 1.8, .02, 0, 1.6, -3.42), '#34353a');
  for (const [x, z] of [[0, .3], [0, -.6], [-.4, 1.0], [.2, 1.0], [0, -1.5], [0, -2.6]]) E.push([xf(new T3.CylinderGeometry(.04, .04, .01, 16), x, 2.55, z), '#ffd9a0']);
  g.add(mesh(mergeGeos(A), mat, false), mesh(mergeGeos(W), wood, false)); const em = new T3.MeshBasicMaterial({ vertexColors: true }); g.add(mesh(mergeGeos(E.map(([q, c]) => tint(q.index ? q.toNonIndexed() : q, c))), em, false));
  // captain's chairs: one shape, four of them, the front pair turns to face the back
  const S = [], s = (geo, c) => S.push(tint(geo.index ? geo.toNonIndexed() : geo, c)), hide = '#232427', st = '#8c8478'; s(pad3(.54, .15, .52, .055, 0, .43, .02), hide); s(pad3(.34, .05, .46, .024, 0, .505, .02), '#2d2e32'); s(pad3(.52, .7, .15, .06, 0, .83, -.27, -.17), hide); s(pad3(.32, .56, .05, .024, 0, .83, -.19, -.17), '#2d2e32'); s(pad3(.28, .19, .11, .045, 0, 1.26, -.345, -.17), hide); for (const x of [-.31, .31]) { s(pad3(.075, .06, .38, .026, x, .66, -.02), '#1b1b1e'); s(boxG(.03, .2, .05, x, .55, -.2), '#141416'); s(boxG(.006, .012, .46, x * .56, .532, .02), st); s(boxG(.006, .5, .012, x * .53, .84, -.165, -.17), st); } for (const y of [.68, .83, .98]) s(boxG(.32, .008, .01, 0, y, -.165 - (y - .83) * .17, -.17), st); s(xf(new T3.CylinderGeometry(.07, .1, .2, 16), 0, .26, 0), '#3a3b3f'); s(boxG(.46, .08, .46, 0, .1, 0), '#1a1b1d'); s(xf(new T3.CylinderGeometry(.19, .19, .03, 20), 0, .34, 0), '#6c6f75');
  const sg = mergeGeos(S), seats = SEATS.map(([x, z]) => { const m = mesh(sg, leather, false); m.position.set(x, .68, z); g.add(m); return m; }); const turn = k => { seats[0].rotation.y = -Math.PI * k; seats[1].rotation.y = Math.PI * k; seats.forEach((m, i) => { m.scale.setScalar(lerp(1, .82, k)); m.position.x = SEATS[i][0] * lerp(1, 1.27, k); }); }; // parked: the front pair swivels and all four slide out to the walls, which opens the aisle
  return { g, seats, turn };
}
function makeVan() {
  const root = new T3.Group(), body = new T3.Group(); root.add(body);
  const paint = new T3.MeshPhysicalMaterial({ color: '#4b4f56', roughness: .42, metalness: .25, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: .62 }), U = { salt: { value: .45 }, cabin: { value: .35 } }; grime(paint, U, true);
  const black = M('#0f1012', .55, .3), plastic = M('#1b1c1f', .85), glassM = o => new T3.MeshPhysicalMaterial({ color: '#05070a', roughness: .04, metalness: .1, clearcoat: 1, envMapIntensity: 1.1, transparent: true, opacity: o, depthWrite: false }), glass = glassM(.72), clear = glassM(.34); grime(black, U, false, false, .5); grime(plastic, U, false, false, .8); const steel = M('#b8bcc2', .25, .9), seam = M('#15161a', .8);
  // shell
  const zs = []; for (let i = 0; i <= 64; i++) zs.push(lerp(-3.47, 3.48, i / 64)); zs.push(-3.43, -3.38, -3.3, 1.42, 1.52, 2.45, 2.55, 3.42, 3.46); zs.sort((a, b) => a - b);
  const ts = []; for (let i = 0; i <= 14; i++) ts.push(i / 14 * .7); for (let i = 1; i <= 7; i++) ts.push(.7 + i / 7 * .16); for (let i = 1; i <= 5; i++) ts.push(.86 + i / 5 * .14);
  const ring = [...ts.map(t => [1, t]), ...ts.slice(0, -1).reverse().map(t => [-1, t])], nv = ring.length;
  const P = [], I = []; zs.forEach(z => ring.forEach(([s, t]) => { const p = VAN.prof(z, t); P.push(s * p[0], p[1], z); }));
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < nv - 1; j++) { const a = i * nv + j, b = a + nv; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const shell = new T3.BufferGeometry(); shell.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); shell.setAttribute('uv', new T3.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); shell.setIndex(I); shell.computeVertexNormals();
  body.add(mesh(shell, paint)); const liner = M('#26272b', .95); liner.side = T3.BackSide; grime(liner, U, true, true); body.add(mesh(shell, liner, false));
  const cap = (z, dir, m) => { // end caps
    const C = [0, 1.4, z], pp = [], ii = []; pp.push(...C); ring.forEach(([s, t]) => { const p = VAN.prof(z, t); pp.push(s * p[0], p[1], z); });
    for (let j = 1; j < nv; j++) dir > 0 ? ii.push(0, j, j + 1) : ii.push(0, j + 1, j); dir > 0 ? ii.push(0, nv, 1) : ii.push(0, 1, nv);
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(pp, 3)); g.setIndex(ii); g.computeVertexNormals(); body.add(mesh(g, m));
  };
  cap(-3.47, -1, paint); cap(-3.44, -1, liner); cap(3.48, 1, black);
  body.add(mesh(boxG(1.8, .16, 6.7, 0, .54, 0), plastic));
  // glass
  const G = [], G2 = [];
  const winTop = z => Math.min(2.2, VAN.top(z) - .4), sill = 1.52;
  for (const s of [1, -1]) {
    G2.push(panel(1.18, 2.24, z => Math.min(lerp(1.5, 1.6, smooth(1.9, 2.24, z)), winTop(z) - .02), winTop, s));
    if (s > 0) G.push(panel(-.75, .82, sill, 2.2, s)); G.push(panel(-2.95, -2.15, 1.62, 2.16, s));
  }
  G2.push(surfGeo(14, 24, (u, v) => { const z = lerp(2.5, 1.56, u), k = v * 2 - 1, t = 1 - Math.abs(k) * .22, p = VAN.prof(z, t), n = .012; return [-Math.sign(k) * p[0] * 1.0, p[1] + n, z + n]; }));
  body.add(mesh(mergeGeos(G), glass, false), mesh(mergeGeos(G2), clear, false));
  // sliding door: its own panel, so it can run back along the body
  const door = new T3.Group(); body.add(door); const paintD = paint.clone(); paintD.color = paint.color; grime(paintD, U, 2); door.add(mesh(panel(-.95, 1.08, .82, 2.39, -1, .006, 20, 14), paintD), mesh(panel(-.75, .82, sill, 2.2, -1, .02), glass, false), mesh(mergeGeos([panel(-.95, -.93, .82, 2.39, -1, .012, 1, 12), panel(1.06, 1.08, .82, 2.39, -1, .012, 1, 12), panel(-.95, 1.08, 2.375, 2.39, -1, .012, 12, 1), panel(-.95, 1.08, 1.24, 1.255, -1, .012, 12, 1), panel(-.79, .86, 1.49, 1.525, -1, .016, 12, 1), panel(-.79, .86, 2.19, 2.225, -1, .016, 12, 1), boxG(.035, .05, .22, -1.03, 1.34, .93)]), seam, false));
  const inner = mesh(panel(-.95, 1.08, .82, 2.39, -1, -.03, 12, 8), M('#1f2023', .95), false); inner.material.side = T3.DoubleSide; grime(inner.material, U, 2, true); door.add(inner);
  const setDoor = k => { door.position.set(-.1 * smooth(0, .12, k), 0, -1.94 * smooth(.08, 1, k)); }; setDoor(0);
  const cabin = makeCabin(body, U);
  body.add(mesh(mergeGeos([-1, 1].flatMap(s => [0, 1, 2].map(i => xf(new T3.ShapeGeometry(new T3.Shape([[-.09, 0], [0, .13 - i * .035], [.09, 0], [.05, 0], [0, .07 - i * .02], [-.05, 0]].map(p => new T3.Vector2(...p)))), s * (1.008), 1.02, -2.6 + i * .11 * -s, 0, s * Math.PI / 2)))), M('#c9ced6', .6), false));
  // rear glass, doors
  body.add(mesh(mergeGeos([boxG(.72, .74, .02, .42, 1.92, -3.48), boxG(.72, .74, .02, -.42, 1.92, -3.48)]), glass, false));
  // seams, cladding
  const L = [];
  for (const s of [1, -1]) { for (const z of s > 0 ? [2.36, 1.08] : [2.36, 1.1, -.97]) L.push(panel(z - .012, z + .012, .82, z > 2 ? 1.6 : 2.4, s, .006, 1, 12)); L.push(panel(-3.1, 1.05, 2.36, 2.375, s, .006, 20, 1)); }
  L.push(boxG(.014, 2, .01, 0, 1.6, -3.482)); L.push(panel(-2.6, -.95, 1.26, 1.29, -1, .008, 12, 1), panel(-2.6, -.95, 1.26, 1.29, 1, .008, 12, 1));
  body.add(mesh(mergeGeos(L), seam, false));
  const cl = []; for (const s of [1, -1]) cl.push(panel(-3.42, 3.2, .57, .84, s, .014, 40, 2)); cl.push(boxG(1.86, .3, .16, 0, .72, -3.52)); cl.push(boxG(.5, .14, .04, .35, 1.02, -3.49));
  for (const s of [1, -1]) cl.push(boxG(.03, .05, .2, s * 1.01, 1.32, 1.28));
  // wheel arches
  const wz = [2.42, -2.05]; const dark = [];
  for (const s of [1, -1]) for (const z of wz) { dark.push(xf(new T3.CylinderGeometry(.53, .53, .06, 32), s * .985, .5, z, 0, 0, Math.PI / 2)); cl.push(xf(new T3.TorusGeometry(.54, .055, 8, 28, Math.PI * 1.06), s * 1.0, .5, z, 0, Math.PI / 2, 0)); }
  body.add(mesh(mergeGeos(dark), M('#030303', 1), false)); body.add(mesh(mergeGeos(cl), plastic));
  // black steel kit: bumper, boards, rack, awning case, cargo box, mirrors
  const K = [], Q = []; const ex = (pts, y0, y1, bev = .02) => { const s = new T3.Shape(pts.map(p => new T3.Vector2(p[0], p[1]))); return new T3.ExtrudeGeometry(s, { depth: y1 - y0 - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 }).rotateX(Math.PI / 2).translate(0, y1 - bev, 0); };
  K.push(ex([[-1.04, 2.98], [-1.06, 3.3], [-.62, 3.78], [.62, 3.78], [1.06, 3.3], [1.04, 2.98]], .72, 1.12), ex([[-1.0, 3.0], [-1.02, 3.26], [-.56, 3.68], [.56, 3.68], [1.02, 3.26], [1.0, 3.0]], .5, .73));
  K.push(ex([[-.98, 3.2], [-1, 3.34], [-.72, 3.62], [-.55, 3.5], [-.6, 3.2]], 1.12, 1.3), ex([[.98, 3.2], [1, 3.34], [.72, 3.62], [.55, 3.5], [.6, 3.2]], 1.12, 1.3));
  for (const s of [1, -1]) { K.push(boxG(.24, .07, 2.55, s * 1.12, .5, .18), boxG(.16, .05, .05, s * .98, .5, 1.1), boxG(.16, .05, .05, s * .98, .5, -.8)); K.push(boxG(.2, .36, .13, s * 1.2, 1.7, 2.2), boxG(.18, .06, .08, s * 1.06, 1.6, 2.18)); }
  // roof rack
  for (const s of [1, -1]) Q.push(boxG(.06, .1, 4.9, s * .82, 2.95, -.85), boxG(.04, .04, 4.9, s * .84, 3.06, -.85));
  for (let i = 0; i < 12; i++) Q.push(boxG(1.62, .035, .09, 0, 2.94, -3.1 + i * .41)); Q.push(boxG(1.7, .22, .05, 0, 3.0, 1.62, -.25)); Q.push(boxG(1.68, .1, .06, 0, 3.0, -3.3));
  Q.push(boxG(.95, .24, 1.35, .15, 3.1, -.9), boxG(1.0, .05, .1, .15, 3.22, -.5), boxG(1.0, .05, .1, .15, 3.22, -1.3)); // hard case
  K.push(xf(new T3.CapsuleGeometry(.085, 4.2, 4, 10), -.98, 2.9, -.95, Math.PI / 2)); // awning case
  Q.forEach(q => q.translate(0, -.1, 0)); K.push(...Q);
  // rear cargo box with tyre arms on the passenger-side door
  K.push(boxG(.92, 1.02, .34, -.62, 1.32, -3.74), boxG(.86, .08, .12, -.62, 1.98, -3.62), boxG(.08, .5, .08, -.28, 1.98, -3.62), boxG(.08, .5, .08, -.96, 1.98, -3.62), boxG(.06, .06, .5, -.3, 2.06, -3.8), boxG(.06, .06, .5, -.95, 2.06, -3.8), boxG(.9, .07, .3, -.62, .8, -3.66), boxG(1.2, .1, .14, 0, .55, -3.6));
  body.add(mesh(mergeGeos(K), black));
  const X = []; for (const r of [.7, -.7]) X.push(boxG(.09, .95, .02, -.62, 1.32, -3.92, 0, 0, r)); body.add(mesh(mergeGeos(X), M('#24262a', .5, .4), false));
  body.add(mesh(mergeGeos([boxG(.14, .09, .04, -.42, 1.36, -3.93), boxG(.46, .02, .02, 0, 1.16, 3.52), ...[1.13, 1.2, 1.27, 1.34].map(y => boxG(1.16, .018, .03, 0, y, 3.5)), xf(new T3.TorusGeometry(.12, .018, 8, 28), 0, 1.27, 3.54), boxG(.44, .08, .05, 0, .82, 3.8)]), steel, false));
  // winch line + red hook
  body.add(mesh(mergeGeos([xf(new T3.TorusGeometry(.07, .024, 8, 14, 4.6), .1, .72, 3.84, 0, 0, .8), boxG(.035, .2, .02, .12, .56, 3.84)]), M('#d3222a', .45), false));
  // tail + marker lights
  const mk = (hex, i) => new T3.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: i, roughness: .3 });
  const mat = { tail: mk('#c01018', .25), head: mk('#eef4ff', .5), white: mk('#fff3da', .35), amber: mk('#ff8a14', .55), signal: mk('#ff7a10', .3) };
  body.add(mesh(mergeGeos([boxG(.13, .56, .08, .9, 1.38, -3.46), boxG(.13, .56, .08, -.9, 1.38, -3.46), boxG(.5, .05, .03, 0, 2.7, -3.4), boxG(.28, .05, .03, .7, .66, -3.61), boxG(.28, .05, .03, -.7, .66, -3.61)]), mat.tail, false));
  const hl = [], hb = []; for (const s of [1, -1]) { hb.push(panel(2.98, 3.44, z => lerp(1.14, 1.08, smooth(3, 3.44, z)), z => lerp(1.2, 1.38, smooth(2.98, 3.3, z)), s, .014, 10, 3), boxG(.26, .24, .05, s * .66, 1.23, 3.475, 0, s * .35, 0)); hl.push(panel(3.02, 3.44, z => lerp(1.165, 1.32, smooth(2.98, 3.3, z)), z => lerp(1.185, 1.35, smooth(2.98, 3.3, z)), s, .02, 10, 1), panel(3.1, 3.42, 1.1, 1.118, s, .02, 8, 1)); for (const x of [.6, .72]) hl.push(xf(new T3.CylinderGeometry(.042, .042, .03, 16), s * x, 1.225, 3.51 - (x - .6) * .36, Math.PI / 2, s * .35)); } for (let i = 0; i < 9; i++) hl.push(boxG(.055, .045, .03, (i - 4) * .066, 1.43, 3.52));
  hb.push(boxG(.66, .085, .05, 0, 1.43, 3.495), boxG(1.24, .3, .04, 0, 1.24, 3.475)); body.add(mesh(mergeGeos(hb), new T3.MeshStandardMaterial({ color: '#0a0c0f', roughness: .12, metalness: .4, envMapIntensity: .8 }), false));
  for (const s of [1, -1]) hl.push(xf(new T3.CylinderGeometry(.035, .035, .03, 14), s * .5, .88, 3.79, Math.PI / 2), xf(new T3.CylinderGeometry(.035, .035, .03, 14), s * .5, .97, 3.79, Math.PI / 2));
  body.add(mesh(mergeGeos(hl), mat.head, false));
  // eight round roof lights: 2 amber, 4 white, 2 amber
  const cups = [], wh = [], am = []; for (let i = 0; i < 8; i++) { const x = (i - 3.5) * .205; cups.push(xf(new T3.CylinderGeometry(.098, .075, .1, 18), x, 2.97, 1.7, Math.PI / 2)); (i < 2 || i > 5 ? am : wh).push(xf(new T3.CylinderGeometry(.082, .082, .015, 18), x, 2.97, 1.757, Math.PI / 2)); }
  body.add(mesh(mergeGeos(cups), black, false), mesh(mergeGeos(am), mat.amber, false), mesh(mergeGeos(wh), mat.white, false));
  // snow riding on the roof case, rack and cowl
  body.add(mesh(mergeGeos([sphG(1, .15, 3.12, -.9, .5, .12, .74), sphG(1, -.4, 2.88, -2.35, .5, .12, .6), sphG(1, .35, 2.88, .45, .5, .1, .55), soften(lump(.42, 1.69, 2.6, .34, .055, .13, 1)), soften(lump(-.48, 1.685, 2.62, .27, .05, .11, 5)), soften(lump(0, 1.13, 3.52, .5, .035, .06, 8)), sphG(1, -.62, 1.86, -3.74, .44, .08, .16)]), new T3.MeshLambertMaterial({ color: '#f1f5fc' })));
  // plates
  const plate = new T3.MeshStandardMaterial({ map: textTex(['BEAST'], { w: 256, h: 128, bg: '#e9d36b', fg: '#1c2f63', weight: 700, size: 104 }), roughness: .5 });
  body.add(xf2(new T3.Mesh(new T3.PlaneGeometry(.4, .19), plate), .35, 1.03, -3.515, Math.PI));
  // awning
  const aw = new T3.Group(); aw.position.set(-1.02, 2.92, -.95); body.add(aw);
  const cloth = mesh(new T3.BoxGeometry(1, .025, 4.1).translate(-.5, 0, 0), M('#d9dadb', .9)); const lip = mesh(boxG(.07, .09, 4.2, 0, 0, 0), black); const leg = [1, -1].map(s => mesh(new T3.CylinderGeometry(.022, .022, 1, 6).translate(0, -.5, 0), black)); aw.add(cloth, lip, ...leg);
  const setAwning = k => { aw.visible = k > .02; const L = 2.5 * k, dip = .5 * k; cloth.scale.x = Math.max(.01, Math.hypot(L, dip)); cloth.rotation.z = Math.atan2(dip, L); lip.position.set(-L, -dip, 0); leg.forEach((l, i) => { l.position.set(-L, -dip, i ? 2 : -2); l.scale.y = 2.42 * smooth(.6, 1, k) + .01; }); };
  setAwning(0);
  // wheels
  const wheels = []; for (const z of wz) for (const s of [1, -1]) { const p = new T3.Group(), w = makeWheel(); p.position.set(s * .93, .43, z); p.add(w); root.add(p); wheels.push({ p, w, front: z > 0 }); }
  // lights
  const spot = new T3.SpotLight('#ffe9c4', 0, 95, .62, .55, 1.2); spot.position.set(0, 2.4, 3.6); spot.target.position.set(0, -1.5, 26); body.add(spot, spot.target);
  const glow = new T3.Mesh(new T3.PlaneGeometry(3.4, 6.4).rotateX(-Math.PI / 2).translate(0, .06, 0), new T3.MeshBasicMaterial({ map: TEX.puff, color: '#ff7a1c', transparent: true, opacity: 0, depthWrite: false, blending: T3.AdditiveBlending })); root.add(glow);
  const bu = { k: { value: 0 }, col: { value: new T3.Color('#fff0d2') } }, beamM = new T3.ShaderMaterial({ uniforms: bu, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending, vertexShader: 'varying float L; varying vec3 N,V; void main(){ L=uv.y; vec4 p=modelViewMatrix*vec4(position,1.); N=normalize(normalMatrix*normal); V=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying float L; varying vec3 N,V; uniform float k; uniform vec3 col; void main(){ float e=pow(clamp(abs(dot(normalize(N+1e-6),normalize(V))),1e-4,1.),1.6); float a=pow(max(L,1e-4),2.4)*e*k; gl_FragColor=vec4(col*a,a);\n#include <colorspace_fragment>\n}' });
  const cone = (r0, r1, len) => new T3.CylinderGeometry(r0, r1, len, 20, 1, true).translate(0, -len / 2, 0).rotateX(-Math.PI / 2); // points along +z, bright end at the lamp
  const beams = new T3.Mesh(mergeGeos([...[.72, -.72].map(x => cone(.1, 2.6, 17).rotateX(.035).rotateY(x * .06).translate(x, 1.25, 3.5)), cone(.5, 3.6, 24).rotateX(.05).scale(1.3, 1, 1).translate(0, 2.95, 1.8)]), beamM); beams.renderOrder = 4; body.add(beams);
  const shade = new T3.Mesh(new T3.PlaneGeometry(3.3, 8.6).rotateX(-Math.PI / 2).translate(0, .035, 0), new T3.MeshBasicMaterial({ color: '#05080f', alphaMap: canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.filter = 'blur(9px)'; g.fillStyle = '#fff'; g.fillRect(15, 17, w - 30, h - 34); }, { color: false }), transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -12 })); root.add(shade);
  return { root, body, wheels, mat, setAwning, setDoor, spot, glow, paint, U, bu, cabin, shade };
}
function lump(x, y, z, a, b, c, sd) { const g = new T3.SphereGeometry(1, 20, 12).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = .72 + noise(p.getX(i) * 2.4 + sd * 7 + 20, p.getZ(i) * 2.2 + p.getY(i) + 20) * .55; p.setXYZ(i, p.getX(i) * a * n, p.getY(i) * b * n, p.getZ(i) * c * n); } g.computeVertexNormals(); return soften(g, .2).translate(x, y, z); }
function xf2(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }

// offset smoker, gas can, bucket, chairs, cooler, set out beside the van
function makeCamp() {
  const g = new T3.Group(), smoker = new T3.Group(); g.add(smoker);
  const iron = M('#17181a', .55, .5), copper = M('#5e2f1e', .45, .5);
  smoker.add(mesh(mergeGeos([xf(new T3.CylinderGeometry(.27, .27, 1.05, 22), 0, .95, 0, 0, 0, Math.PI / 2), boxG(.4, .5, .42, .74, .72, 0), boxG(.06, .85, .06, -.42, .42, .16), boxG(.06, .85, .06, -.42, .42, -.16), boxG(.06, .85, .06, .42, .42, .16), boxG(.06, .85, .06, .42, .42, -.16), boxG(.95, .03, .4, 0, .3, 0), cylG(.055, .055, .75, 12, -.4, 1.5, 0), boxG(1.05, .03, .26, 0, .88, .4), cylG(.09, .09, .02, 12, -.4, 1.9, 0)]), iron));
  smoker.add(mesh(xf(new T3.CylinderGeometry(.278, .278, .98, 22, 1, true, -.5, 2.5), 0, .955, 0, 0, 0, Math.PI / 2), copper, false));
  smoker.add(mesh(mergeGeos([xf(new T3.CylinderGeometry(.012, .012, .55, 8), 0, 1.02, .33, 0, 0, Math.PI / 2), xf(new T3.CylinderGeometry(.06, .06, .02, 16), .15, 1.14, .25, 1.0)]), M('#d8dadd', .25, .9), false));
  const fire = new T3.Mesh(boxG(.24, .16, .01, .74, .64, .216), new T3.MeshBasicMaterial({ color: '#ff7a1c' })); smoker.add(fire);
  const meat = mesh(sphG(.12, 0, .93, .42, 1.8, .6, 1, 14, 10), M('#6b2a18', .6)); smoker.add(meat);
  const can = mesh(mergeGeos([boxG(.34, .36, .2, 0, .18, 0), boxG(.1, .06, .06, -.05, .42, 0), cylG(.03, .035, .12, 8, .11, .41, 0)]), M('#cf1c1c', .45)); can.position.set(1.5, 0, -.5); g.add(can);
  const bucket = mesh(xf(new T3.CylinderGeometry(.19, .15, .32, 16), 0, .16, 0), iron); bucket.position.set(.55, 0, .75); g.add(bucket);
  const cooler = mesh(mergeGeos([tint(boxG(.7, .34, .4, 0, .17, 0), '#d6dbdd'), tint(boxG(.72, .1, .42, 0, .39, 0), '#2c5d7c')]), new T3.MeshStandardMaterial({ vertexColors: true, roughness: .6 })); cooler.position.set(-1.6, 0, -.5); g.add(cooler);
  const lamp = new T3.PointLight('#ffa24a', 0, 14, 1.6); lamp.position.set(0, 2.1, .4); g.add(lamp);
  g.visible = false; return { g, smoker, meat, lamp, fire };
}
