// A rainy street at night: neon signs along the fronts, and a wet road that mirrors them.
// The mirror costs next to nothing: every row of fronts is painted once into one long strip, and the road works out where its reflected view meets that strip. Nothing is drawn twice.
'use strict';
window.Street = (() => {
  const W = 4096, H = 512, LEN = 1120, TOP = 32, ROWS = 6, HALF = 11, SIDE = 9.2; // metres: length of the avenues, height of the strip, fronts from the middle of an avenue, and of a cross street
  const INK = ['#ff3f8e', '#38d4ff', '#ffb02e', '#ff4a34', '#5dff9a', '#b57bff', '#ffd257'], uni = { wet: { value: 0 }, lit: { value: 0 }, time: { value: 0 } };
  // what the signs say: across the front, and down the blades that stick out over the sidewalk
  const FLAT = ['LIVE MUSIC', 'HOT CHICKEN', 'BILLIARDS', 'RECORDS', 'OPEN LATE', 'COCKTAILS', 'NOODLES', 'PIZZA BY THE SLICE'], BLADE = ['HOTEL', 'JAZZ', 'DINER', 'ARCADE', 'BAR', 'MUSIC', 'PIZZA', 'TATTOO', 'COFFEE', 'DANCE'];
  // one picture with every sign on it, drawn as bent glass tubes: a wide soft glow, the tube, and its hot core
  function atlas(names) {
    const at = {}, tube = (c, col, k, path) => { c.lineJoin = c.lineCap = 'round'; c.shadowColor = col; c.shadowBlur = 16 * k; c.strokeStyle = col; c.lineWidth = 7 * k; path(); path(); c.shadowBlur = 0; c.strokeStyle = '#fff'; c.globalAlpha = .82; c.lineWidth = 2.2 * k; path(); c.globalAlpha = 1; };
    const map = canvasTex(2048, 1024, c => {
      c.fillStyle = '#0d0a0c'; c.fillRect(0, 0, 2048, 1024); c.textAlign = 'center'; c.textBaseline = 'middle';
      names.forEach(([t, col], i) => { const x = (i % 2) * 512, y = (i >> 1) * 100, k = i; let s = 62; c.font = `400 ${s}px "Bowlby One",Impact,sans-serif`; const m = c.measureText(t).width; if (m > 440) c.font = `400 ${s = Math.floor(s * 440 / m)}px "Bowlby One",Impact,sans-serif`; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 20; c.fillText(t, x + 256, y + 53); c.shadowBlur = 0; c.fillStyle = '#fff3e2'; c.globalAlpha = .75; c.fillText(t, x + 256, y + 52); c.globalAlpha = 1; c.lineWidth = Math.max(2, s * .05); c.strokeStyle = col; c.strokeText(t, x + 256, y + 52); if (k % 3) tube(c, INK[(k * 3 + 1) % INK.length], .7, () => { c.beginPath(); c.roundRect(x + 14, y + 10, 484, 82, k % 3 === 1 ? 38 : 8); c.stroke(); }); at[t] = [x, y, 512, 100]; });
      BLADE.forEach((t, i) => { const x = 1024 + (i % 10) * 102, y = 0, col = INK[i % INK.length], col2 = INK[(i + 3) % INK.length], n = t.length, h = 400 / n, s = Math.min(74, h * .98); tube(c, col2, .8, () => { c.beginPath(); c.roundRect(x + 9, 10, 84, 480, i % 2 ? 40 : 6); c.stroke(); }); c.font = `700 ${s}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; [...t].forEach((q, j) => { const Y = 52 + h * (j + .5); tube(c, col, .95, () => c.strokeText(q, x + 51, Y)); }); at['|' + t] = [x, y, 102, 500, col, col2]; });
    }, { aniso: 4 });
    for (const k in at) { const [x, y, w, h] = at[k]; at[k].uv = [(x + 1) / 2048, 1 - (y + h - 1) / 1024, (x + w - 1) / 2048, 1 - (y + 1) / 1024]; } return { map, at };
  }
  // fronts: [avenue z, side, x, width, height, kind]; signs: [text, color, x, y, z, angle, width]
  function dress(R, fronts, signs, lampX) {
    const r = rng(71), P = [], U = [], X = [], box = [], names = signs.map(s => [s[0], s[1]]), marks = []; FLAT.forEach((t, i) => names.push([t, INK[(i * 2 + 1) % INK.length]])); const { map, at } = atlas(names);
    const quad = (o, e, h, u) => { const n = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(o[0] + e[0] * a, o[1] + h * b, o[2] + e[2] * a); U.push(a < 0 ? u[0] : u[2], b < 0 ? u[1] : u[3]); } X.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    const flat = (t, x, y, z, a, w) => { const h = w * 100 / 512, c = Math.cos(a), s = Math.sin(a); quad([x, y, z], [c * w / 2, 0, -s * w / 2], h / 2, at[t].uv); box.push(xf(new T3.BoxGeometry(w + .24, h + .24, .24), x - s * .15, y, z - c * .15, 0, a)); };
    for (const [t, col, x, y, z, a, w] of signs) { flat(t, x, y, z, a, w); const q = Math.round(z / 95) * 95; marks.push([q, Math.sign(z - q), x, y, w, w * .19, col]); }
    let last = {}, nb = 0, nf = 0; const taken = signs.map(s => [s[2], s[4], s[6]]), free = (x, z, w) => taken.every(q => Math.abs(q[1] - z) > 6 || Math.abs(q[0] - x) > (q[2] + w) / 2 + 1);
    for (const [z0, side, x, w, h] of fronts) { const k = z0 + side, gap = z0 ? 46 : 21, zf = z0 + side * HALF; if (Math.abs(x) > 430 || x - (last[k] ?? -999) < gap || w < 9) continue; const y0 = R.gh(x, zf - side * 2);
      const bx = x + w * .32; if (free(bx, zf, 2)) { const t = BLADE[(nb++ * 7 + (side > 0 ? 3 : 0)) % BLADE.length], u = at['|' + t], hh = Math.min(2.9, h * .22), e = hh * .204, zc = zf - side * (e + .25); quad([bx - .09, y0 + 4.9 + hh, zc], [0, 0, e], hh, u.uv); quad([bx + .09, y0 + 4.9 + hh, zc], [0, 0, -e], hh, u.uv); box.push(boxG(.14, hh * 2 + .1, e * 2 + .1, bx, y0 + 4.9 + hh, zc)); marks.push([z0, side, bx, y0 + 4.9 + hh, 1.7, hh * 2, u[4]]); (R.spill ||= []).push({ x: bx, y: y0 + 5.5, z: zf - side * 1.3, c: u[4], i: 26, r: 10 }); last[k] = x; }
      if (r() < .62 && free(x - w * .12, zf, 5)) { const t = FLAT[nf++ % FLAT.length], L = Math.min(5.4, w * .5), Y = y0 + 4.5; flat(t, x - w * .12, Y, zf - side * .3, side > 0 ? Math.PI : 0, L); const col = names.find(q => q[0] === t)[1]; marks.push([z0, side, x - w * .12, Y, L, 1, col]); (R.spill ||= []).push({ x: x - w * .12, y: Y, z: zf - side * 1.1, c: col, i: 22, r: 9 }); } }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T3.Float32BufferAttribute(U, 2)); g.setIndex(X); g.computeVertexNormals(); const m = new T3.MeshBasicMaterial({ map }); R.g.add(new T3.Mesh(g, m), mesh(mergeGeos(box), M('#15110f', .6), false));
    // the strip: what stands along each side of the three avenues, as it shines at night. Where nothing stands it stays clear and the road mirrors the sky
    const RH = H / ROWS, X0 = x => (x + LEN / 2) / LEN * W, row = (z0, side) => z0 / 95 * 2 + (side > 0 ? 1 : 0), Y0 = (k, y) => (k + 1 - y / TOP) * RH, px = W / LEN, py = RH / TOP;
    const strip = canvasTex(W, H, c => { const tint = (x, y, w, h, col, a) => { c.globalAlpha = a; c.fillStyle = col; c.fillRect(x, y, w, h); };
      for (const [z0, side, x, w, h, f] of fronts) { const k = row(z0, side), hh = Math.min(h, TOP - 1); c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(X0(x - w / 2), Y0(k, hh), w * px, hh * py); const im = TEX.facades[f].em.image, nx = Math.max(1, Math.round(w / (f === 4 ? 18 : 13))), ny = Math.max(1, Math.round(h / (f === 4 ? 22 : 9))); c.globalAlpha = .42; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const y1 = (j + 1) / ny * h; if (y1 - h / ny < TOP - 1) { c.save(); c.beginPath(); c.rect(X0(x - w / 2), Y0(k, hh), w * px, hh * py); c.clip(); c.drawImage(im, X0(x - w / 2 + i * w / nx), Y0(k, y1), w / nx * px, h / ny * py); c.restore(); } } }
      for (const [z0, side, x, y, w, h, col] of marks) { const k = row(z0, side); tint(X0(x - w / 2 - .5), Y0(k, y + h / 2 + .4), (w + 1) * px, (h + .8) * py, col, .5); tint(X0(x - w / 2), Y0(k, y + h / 2), w * px, h * py, col, 1); }
      for (const z0 of [0, 95, 190]) for (const s of [-1, 1]) for (const x of lampX) tint(X0(x - .6), Y0(row(z0, s), 5.4), 1.2 * px, 1.1 * py, '#ffd9a8', 1);
      c.globalAlpha = 1;
    }); strip.generateMipmaps = true; strip.minFilter = T3.LinearMipmapLinearFilter;
    R.g.children.forEach(o => { const q = o.material; if (q && q.polygonOffset && q.map === TEX.street) { const cross = -q.polygonOffsetFactor - 2 > 2 ? 1 : 0; o.material = road(strip, q, cross); } });
    R.wetStreet = 1; R.tick.push((dt, t) => { const n = Math.max(Sky.night, smooth(17.9, 19.3, Sky.hour) * .8); uni.time.value = t % 1000; uni.lit.value = lerp(.04, 1.25, n); m.color.setScalar(lerp(.8, 1.75, n)); });
  }
  const made = {};
  function road(strip, old, cross) {
    const key = cross ? -5 : -2; /* avenues never meet each other, nor do the cross streets: two surfaces do for all of them */ if (made[key]) return made[key]; const GPU = Sky.r?.backend && window.BeastGPU, base = { map: TEX.street, polygonOffset: true, polygonOffsetFactor: key, polygonOffsetUnits: -2 }; let m;
    if (GPU) {
      const { W3, TSL: t } = GPU, { texture, positionWorld, cameraPosition, uniform, vec2, vec3, float, smoothstep, mix, materialColor, reflect, select, step, uv } = t, u = {}; for (const k in uni) u[k] = uniform(0).onRenderUpdate(() => uni[k].value); const hor = uniform(new W3.Color()).onRenderUpdate((f, s) => { s.value.copy(Sky.u.hor.value); });
      m = new W3.MeshLambertNodeMaterial(base); const w = positionWorld.xz, a = texture(TEX.snow_n, w.mul(.027)).b, b = texture(TEX.snow_n, w.mul(.37).add(vec2(.07, .11).mul(u.time).mul(u.wet))).rgb, c = texture(TEX.snow_n, vec2(w.x.mul(.49).sub(w.y.mul(.37)), w.x.mul(.37).add(w.y.mul(.49)))).b, alb = texture(TEX.street, uv()).rgb, snow = smoothstep(.34, .55, alb.dot(vec3(.333))), pud = smoothstep(.5, .62, a.mul(.8).add(b.z.mul(.2))).mul(snow.oneMinus()).toVar();
      m.colorNode = alb.mul(materialColor.mul(0).add(1)).mul(mix(c.mul(.8).add(.58), 1, snow)).mul(mix(1, .42, u.wet)).mul(mix(1, .55, pud));
      const V = positionWorld.sub(cameraPosition).normalize().toVar(), rip = b.xy.sub(.5).mul(mix(.16, .05, pud)), R = reflect(V, vec3(rip.x, 1, rip.y).normalize()).toVar(), ry = R.y.max(.004), n0 = w.y.div(95).round().clamp(0, 2).toVar(), dz = w.y.sub(n0.mul(95)).toVar(), xi = w.x.div(160).round().toVar();
      const av = { s: R.z.sign() }; av.t = float(HALF).sub(av.s.mul(dz)).max(.1).div(R.z.abs().max(.001)); av.x = w.x.add(R.x.mul(av.t)); let px = av.x, tt = av.t, k = n0.mul(2).add(step(0, R.z)), ok = float(1);
      if (cross) { const X1 = crossAt(t, w.x), s = R.x.sign(), t1 = float(SIDE).sub(s.mul(w.x.sub(X1))).max(.1).div(R.x.abs().max(.001)), hz = w.y.add(R.z.mul(t1)), n1 = hz.div(95).round().clamp(0, 2), d1 = hz.sub(n1.mul(95)), on = step(HALF, d1.abs()).mul(step(d1.abs(), 35)), side = dz.abs().greaterThan(8); px = select(side, X1.add(s.mul(d1.abs().sub(HALF).add(SIDE + .5))), px); tt = select(side, t1, tt); k = select(side, n1.mul(2).add(step(0, d1)), k); ok = select(side, on, ok); }
      const hy = ry.mul(tt).div(TOP).toVar(), U = px.add(LEN / 2).div(LEN).toVar(), K = k.toVar(), T = (v, l) => texture(strip, vec2(U, float(1).sub(K.add(1).div(ROWS)).add(v.clamp(.02, .97).div(ROWS)))).level(l), cov = v => smoothstep(.7, .98, v).oneMinus().mul(ok);
      const s0 = T(hy, .6), s1 = T(hy.mul(.5), 2.4), s2 = T(hy.mul(1.7), 2.4), c0 = cov(hy), c1 = cov(hy.mul(.5)), c2 = cov(hy.mul(1.7)), lit = mix(s1.rgb.mul(c1).add(s2.rgb.mul(c2)).mul(.5), s0.rgb.mul(c0), pud), body = mix(s1.a.mul(c1).add(s2.a.mul(c2)).mul(.5), s0.a.mul(c0), pud);
      const F = mix(.05, 1, V.y.negate().max(0).oneMinus().pow(5)), g = mix(u.wet.mul(.6), u.wet.mul(.45).add(.55), pud).mul(snow.oneMinus()).mul(F); m.emissiveNode = lit.mul(u.lit.mul(2.4)).add(hor.mul(mix(1, .45, body)).mul(.8)).mul(g); return made[key] = Object.assign(m, { userData: { wet: uni.wet } });
    }
    m = new T3.MeshLambertMaterial(base); m.userData.wet = uni.wet; m.customProgramCacheKey = () => 'street' + cross; m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { sT: { value: strip }, nT: { value: TEX.snow_n }, uWet: uni.wet, uLit: uni.lit, uTm: uni.time, uHor: Sky.u.hor });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; uniform sampler2D sT,nT; uniform float uWet,uLit,uTm; uniform vec3 uHor; float pud,snw; vec3 nb; const float crossX[7]=float[7](${CX.map(x => x.toFixed(1)).join()});
vec4 strip(float u,float k,float v,float l){ return textureLod(sT,vec2(u,1.-(k+1.)/${ROWS}.+clamp(v,.02,.97)/${ROWS}.),l)*(1.-smoothstep(.7,.98,v)); }`)
        .replace('#include <color_fragment>', `vec2 w=vW.xz; nb=texture2D(nT,w*.37+vec2(.07,.11)*uTm*uWet).rgb; snw=smoothstep(.34,.55,dot(diffuseColor.rgb,vec3(.333))); pud=smoothstep(.5,.62,texture2D(nT,w*.027).b*.8+nb.b*.2)*(1.-snw);
diffuseColor.rgb*=mix(texture2D(nT,mat2(.49,.37,-.37,.49)*w).b*.8+.58,1.,snw)*mix(1.,.42,uWet)*mix(1.,.55,pud);`)
        .replace('#include <emissivemap_fragment>', `{ vec3 V=normalize(vW-cameraPosition), R=reflect(V,normalize(vec3((nb.x-.5)*mix(.16,.05,pud),1.,(nb.y-.5)*mix(.16,.05,pud)))); R.y=max(R.y,.004); float n0=clamp(floor(w.y/95.+.5),0.,2.), dz=w.y-n0*95., t=max(.1,${HALF}.-sign(R.z)*dz)/max(.001,abs(R.z)), px=w.x+R.x*t, k=n0*2.+step(0.,R.z), ok=1.;
${cross ? `if(abs(dz)>8.){ float X1=crossX[0]; for(int i=1;i<7;i++) if(abs(w.x-crossX[i])<abs(w.x-X1)) X1=crossX[i]; float s=sign(R.x); t=max(.1,${SIDE}-s*(w.x-X1))/max(.001,abs(R.x)); float hz=w.y+R.z*t, n1=clamp(floor(hz/95.+.5),0.,2.), d1=hz-n1*95.; ok=step(${HALF}.,abs(d1))*step(abs(d1),35.); px=X1+s*(abs(d1)-${HALF}.+${SIDE + .5}); k=n1*2.+step(0.,d1); }` : ''}
float hy=R.y*t/${TOP}., u=(px+${LEN / 2}.)/${LEN}.; vec4 c=mix((strip(u,k,hy*.5,2.4)+strip(u,k,hy*1.7,2.4))*.5,strip(u,k,hy,.6),pud)*ok;
totalEmissiveRadiance+=(c.rgb*uLit*2.4+uHor*mix(1.,.45,c.a)*.8)*mix(uWet*.6,uWet*.45+.55,pud)*(1.-snw)*mix(.05,1.,pow(1.-max(0.,-V.y),5.)); }`);
    }; return made[key] = m;
  }
  let CX = [0, 0, 0, 0, 0, 0, 0]; const crossAt = (t, x) => { let q = t.float(CX[0]); for (const v of CX.slice(1)) q = t.select(x.sub(v).abs().lessThan(x.sub(q).abs()), t.float(v), q); return q; };
  return { dress, set cross(v) { CX = v; }, uni };
})();
