// Open water: two layers of waves that slide across each other, clear shallows, and foam that washes along the shore.
// The same look is written twice, once for the old graphics and once for the new ones.
const Water = {
  waves: null,
  // one tile of wind waves: slope in red and green, height in blue
  tile() {
    if (this.waves) return this.waves; const N = 256, R = rng(77), H = new Float32Array(N * N), W = [];
    for (let k = 0; k < 34; k++) { const f = 1.6 * Math.pow(1.105, k), a = .7 + (R() + R() + R() - 1.5) * 1.5, x = Math.round(Math.cos(a) * f), y = Math.round(Math.sin(a) * f); if (x || y) W.push([x, y, R() * N | 0, 1 / Math.pow(1 + f, 1.12)]); }
    const T = new Float32Array(N); for (let i = 0; i < N; i++) T[i] = Math.exp(1.6 * (Math.sin(i / N * TAU) - 1)); // sharp crests, wide troughs
    let lo = 1e9, hi = -1e9; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let h = 0; for (const w of W) h += w[3] * T[(((x * w[0] + y * w[1] + w[2]) % N) + N) % N]; H[y * N + x] = h; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const d = new Uint8Array(N * N * 4), q = v => clamp(Math.round(v), 0, 255); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, h = H[i], k = 900 / (hi - lo); d[i * 4] = q(128 + (H[y * N + (x + 1) % N] - h) * k); d[i * 4 + 1] = q(128 + (H[((y + 1) % N) * N + x] - h) * k); d[i * 4 + 2] = q((h - lo) / (hi - lo) * 255); d[i * 4 + 3] = 255; }
    const t = new T3.DataTexture(d, N, N, T3.RGBAFormat); t.wrapS = t.wrapT = T3.RepeatWrapping; t.magFilter = T3.LinearFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return this.waves = t;
  },
  // how deep it is, seen from above: 0 at the shore, 1 where it counts as deep
  depth(R) {
    const N = 256, s = R.def.size, d = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = ((i + .5) / N - .5) * s, z = ((j + .5) / N - .5) * s, edge = i < 2 || j < 2 || i > N - 3 || j > N - 3, v = edge ? 1 : clamp((R.def.shore ? R.def.shore(R, x, z) : R.waterY - R.gh(x, z)) / (R.def.deep ?? 6), 0, 1), q = (j * N + i) * 4; d[q] = d[q + 1] = d[q + 2] = Math.round(v * 255); d[q + 3] = 255; }
    const t = new T3.DataTexture(d, N, N, T3.RGBAFormat); t.magFilter = t.minFilter = T3.LinearFilter; t.needsUpdate = true; return t;
  },
  mat(R) {
    const D = R.def, deep = new T3.Color(D.waterCol || '#1c4152'), clear = D.clear ?? .35, shallow = deep.clone().lerp(new T3.Color('#3fb5a8'), clear), chop = D.chop ?? .5, foam = D.foam ?? .35, D6 = D.deep ?? 6, wT = this.tile(), wD = this.depth(R), s = D.size, time = this.time;
    const GPU = Sky.r?.backend && window.BeastGPU;
    if (GPU) {
      const { W3, TSL: t } = GPU, { texture, positionWorld, vec2, vec3, vec4, float, uniform, smoothstep, mix, sin, cameraViewMatrix, cameraPosition, max } = t, T = uniform(0); this.gt.add(T);
      const p = positionWorld.xz, a = texture(wT, p.div(11).add(vec2(.021, .016).mul(T))), b = texture(wT, vec2(p.x.mul(.8).sub(p.y.mul(.6)), p.x.mul(.6).add(p.y.mul(.8))).div(37).sub(vec2(.0065, .009).mul(T))), dp = texture(wD, p.div(s).add(.5)).r, e = dp.mul(D6), fine = texture(wT, p.div(2.7).add(vec2(-.03, .02).mul(T))).b;
      const far = positionWorld.sub(cameraPosition).length(), k = float(chop).div(far.mul(.006).add(1)), sl = a.xy.sub(.502).mul(1.0).add(b.xy.sub(.502).mul(1.25)).mul(k);
      const band = smoothstep(0, 1.3, e).oneMinus(), wash = sin(e.mul(3.4).add(T.mul(.9)).add(b.b.mul(7))).mul(.5).add(.5), f = smoothstep(.7, .86, fine.mul(.42).add(a.b.mul(.3)).add(band.mul(.45)).add(wash.mul(band).mul(.2))).mul(band.mul(2.5).min(1)).mul(foam);
      const m = new W3.MeshStandardNodeMaterial({ color: '#fff', roughness: .1, metalness: 0, transparent: true }); m.envMapIntensity = 1.15;
      m.colorNode = mix(mix(vec3(shallow.r, shallow.g, shallow.b), vec3(deep.r, deep.g, deep.b), smoothstep(0, .8, b.b.sub(.4).mul(.35).mul(dp).add(dp))).mul(a.b.mul(.35).add(fine.mul(.3)).add(b.b.mul(.35)).mul(1.5).add(.22)), vec3(.86, .9, .92), f); m.opacityNode = max(mix(.55, .97, smoothstep(0, .35, dp)), f); m.roughnessNode = mix(float(.1), float(.75), f); m.normalNode = cameraViewMatrix.mul(vec4(vec3(sl.x.negate(), 1, sl.y.negate()).normalize(), 0)).xyz.normalize(); return m;
    }
    const m = new T3.MeshStandardMaterial({ color: '#fff', roughness: .1, metalness: 0, transparent: true, envMapIntensity: 1.15 });
    m.customProgramCacheKey = () => 'water'; m.onBeforeCompile = S => {
      Object.assign(S.uniforms, { wT: { value: wT }, wD: { value: wD }, wS: { value: s }, wt: time, wM: { value: D6 }, cA: { value: shallow }, cB: { value: deep }, wK: { value: new T3.Vector2(chop, foam) } });
      S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwP=(modelMatrix*vec4(transformed,1.)).xyz;');
      S.fragmentShader = S.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wP; uniform sampler2D wT,wD; uniform float wS,wt,wM; uniform vec3 cA,cB; uniform vec2 wK;')
        .replace('#include <color_fragment>', `vec2 q=wP.xz; vec4 wa=texture2D(wT,q/11.+vec2(.021,.016)*wt), wb=texture2D(wT,vec2(q.x*.8-q.y*.6,q.x*.6+q.y*.8)/37.-vec2(.0065,.009)*wt); float fi=texture2D(wT,q/2.7+vec2(-.03,.02)*wt).b; float dp=texture2D(wD,q/wS+.5).r, we=dp*wM;
          float band=1.-smoothstep(0.,1.3,we), wash=sin(we*3.4+wt*.9+wb.b*7.)*.5+.5, wf=smoothstep(.7,.86,fi*.42+wa.b*.3+band*.45+wash*band*.2)*min(band*2.5,1.)*wK.y;
          diffuseColor=vec4(mix(mix(cA,cB,smoothstep(0.,.8,dp+dp*(wb.b-.4)*.35))*((wa.b*.35+fi*.3+wb.b*.35)*1.5+.22),vec3(.86,.9,.92),wf),max(mix(.55,.97,smoothstep(0.,.35,dp)),wf));`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.1,.75,wf);')
        .replace('#include <normal_fragment_maps>', 'vec2 sl=((wa.xy-.502)+(wb.xy-.502)*1.25)*wK.x/(1.+length(wP-cameraPosition)*.006); normal=normalize((viewMatrix*vec4(normalize(vec3(-sl.x,1.,-sl.y)),0.)).xyz);');
    }; return m;
  },
  time: { value: 0 }, gt: new Set(),
  make(R) { const s = R.def.size + 1600, m = new T3.Mesh(new T3.PlaneGeometry(s, s).rotateX(-Math.PI / 2), this.mat(R)); m.position.y = R.waterY; m.receiveShadow = true; R.g.add(m); R.tick.push((dt, t) => { this.time.value = t % 4000; for (const u of this.gt) u.value = t % 4000; }); return m; }
};
