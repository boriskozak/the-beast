// Finishing pass: the scene is drawn in HDR with 4x MSAA, then gets contact shading, glow and film grading.
const Post = {
  on: true, level: 2, w: 0, h: 0,
  init(r) {
    this.r = r; const gl = r.getContext(); if (!r.capabilities.isWebGL2 || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) { this.on = false; return; }
    this.cam = new T3.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T3.Mesh(new T3.BufferGeometry().setAttribute('position', new T3.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)).setAttribute('uv', new T3.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2))); this.quad.frustumCulled = false; this.sc = new T3.Scene(); this.sc.add(this.quad);
    const mk = (uniforms, fragmentShader, x = {}) => new T3.ShaderMaterial({ uniforms, fragmentShader, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', depthTest: false, depthWrite: false, toneMapped: false, ...x });
    const V2 = () => ({ value: new T3.Vector2() }), N = () => ({ value: null });
    this.ao = mk({ d: N(), px: V2(), ip: V2(), nf: V2() }, `precision highp float; varying vec2 v; uniform sampler2D d; uniform vec2 px,ip,nf;
float Z(vec2 u){ float z=texture2D(d,u).x*2.-1.; return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x)); }
vec3 P(vec2 u){ float z=Z(u); return vec3((u*2.-1.)*ip*z,-z); }
void main(){ vec3 p=P(v); float z=-p.z; if(z>70.){ gl_FragColor=vec4(1.); return; }
 vec3 r=P(v+vec2(px.x,0.))-p, l=p-P(v-vec2(px.x,0.)), u=P(v+vec2(0.,px.y))-p, b=p-P(v-vec2(0.,px.y)); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l, abs(u.z)<abs(b.z)?u:b));
 float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0., R=.62;
 for(int i=0;i<10;i++){ float k=(float(i)+.5)/10., an=a+float(i)*2.39996; vec2 q=v+vec2(cos(an),sin(an))*k*R/z/ip*.5; vec3 e=P(q)-p; float L=length(e); o+=max(0.,dot(n,e)/(L+.001)-.12)*smoothstep(R*1.6,R*.3,L); }
 gl_FragColor=vec4(mix(1.-clamp(o*.2,0.,.82),1.,smoothstep(35.,70.,z)),clamp(z/70.,0.,1.),0.,1.); }`);
    this.bl = mk({ t: N(), dir: V2() }, `varying vec2 v; uniform sampler2D t; uniform vec2 dir; void main(){ vec4 c=texture2D(t,v); float s=c.x*.3,w=.3; for(int i=-2;i<=2;i++){ if(i==0) continue; vec4 q=texture2D(t,v+dir*float(i)); float k=.175*step(abs(q.y-c.y),.012+c.y*.04); s+=q.x*k; w+=k; } gl_FragColor=vec4(s/w,c.y,0.,1.); }`);
    this.dn = mk({ t: N(), px: V2(), first: { value: 0 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float first; vec3 S(float x,float y){ vec3 c=min(texture2D(t,v+px*vec2(x,y)).rgb,vec3(24.)); return c/(1.+first*max(c.r,max(c.g,c.b))*.25); }
void main(){ vec3 c=S(0.,0.)*.25+(S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.))*.125+(S(-2.,0.)+S(2.,0.)+S(0.,-2.)+S(0.,2.))*.0625; if(first>.5){ float b=max(c.r,max(c.g,c.b)); c*=smoothstep(.85,2.2,b); } gl_FragColor=vec4(c,1.); }`);
    this.up = mk({ t: N(), px: V2(), k: { value: 1 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture2D(t,v+px*vec2(float(x),float(y))).rgb*(x==0?2.:1.)*(y==0?2.:1.); gl_FragColor=vec4(c/16.*k,1.); }`, { blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneFactor, blendEquation: T3.AddEquation, transparent: true });
    this.rm = mk({ t: N(), d: N(), sp: V2(), as: { value: 1 } }, `varying vec2 v; uniform sampler2D t,d; uniform vec2 sp; uniform float as; void main(){ float z=texture2D(d,v).x; vec2 e=(v-sp)*vec2(as,1.); float f=smoothstep(.62,.0,length(e)); vec3 c=min(texture2D(t,v).rgb,vec3(6.)); gl_FragColor=vec4(c*step(.99999,z)*f*f,1.); }`);
    this.rb = mk({ t: N(), sp: V2(), k: { value: 1 } }, `varying vec2 v; uniform sampler2D t; uniform vec2 sp; uniform float k; void main(){ vec2 s=(sp-v)*k/9.,p=v; vec3 c=vec3(0.); float w=0.,g=1.; for(int i=0;i<9;i++){ c+=texture2D(t,p).rgb*g; w+=g; p+=s; g*=.9; } gl_FragColor=vec4(c/w,1.); }`);
    this.fin = mk({ ray: N(), rk: { value: 0 }, sb: { value: 0 }, t: N(), b: N(), o: N(), px: V2(), ex: { value: 1 }, glow: { value: .1 }, aoK: { value: 1 }, night: { value: 0 }, tm: { value: 0 } }, `varying vec2 v; uniform sampler2D t,b,o,ray; uniform vec2 px; uniform float ex,glow,aoK,night,tm,rk,sb;
vec3 aces(vec3 c){ const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=A*(c*ex/.6); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081); return clamp(B*c,0.,1.); }
void main(){ vec3 c=texture2D(t,v).rgb; vec3 q=(texture2D(t,v+vec2(px.x,0.)).rgb+texture2D(t,v-vec2(px.x,0.)).rgb+texture2D(t,v+vec2(0.,px.y)).rgb+texture2D(t,v-vec2(0.,px.y)).rgb)*.25; vec3 sh=clamp((c-q)*.35,-.06-c*.12,.06+c*.12); c=max(c+sh,0.);
 if(sb>.01){ vec2 e=v-vec2(.5,.52); float r=dot(e,e); float m=smoothstep(.05,.42,r)*sb; if(m>.004){ float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); vec3 q2=c; for(int i=1;i<6;i++) q2+=min(texture2D(t,v-e*m*.11*(float(i)-n)/5.).rgb,vec3(8.)); c=q2/6.; } }
 float a=mix(1.,texture2D(o,v).x,aoK); float lum=dot(c,vec3(.3,.59,.11)); c*=mix(vec3(a),vec3(1.),smoothstep(1.4,3.,lum)); c+=texture2D(b,v).rgb*glow; if(rk>.005) c+=texture2D(ray,v).rgb*rk; c=aces(c);
 float L=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(L),c,1.08); c=mix(c,c*c*(3.-2.*c),.22); c*=mix(vec3(.955,.985,1.045),vec3(.995,1.,1.015),smoothstep(.05,.75,L)); vec2 e=v-.5; c*=1.-dot(e,e)*(.42+.2*night);
 c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41666))-.055,step(.0031308,c)); float n=fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5453)-.5; gl_FragColor=vec4(c+n*(.012+.014*night),1.); }`);
    this.white = new T3.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1); this.white.needsUpdate = true;
  },
  size() {
    const s = this.r.getDrawingBufferSize(new T3.Vector2()), w = s.x, h = s.y; if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.free();
    const o = { type: T3.HalfFloatType, minFilter: T3.LinearFilter, magFilter: T3.LinearFilter, generateMipmaps: false }, dt = new T3.DepthTexture(w, h, T3.UnsignedIntType); dt.minFilter = dt.magFilter = T3.NearestFilter;
    this.main = new T3.WebGLRenderTarget(w, h, { ...o, samples: 4, depthTexture: dt }); const a = [Math.ceil(w / 2), Math.ceil(h / 2)]; this.a1 = new T3.WebGLRenderTarget(...a, { depthBuffer: false }); this.a2 = new T3.WebGLRenderTarget(...a, { depthBuffer: false });
    const rs = [Math.ceil(w / 4), Math.ceil(h / 4), { ...o, depthBuffer: false }]; this.r1 = new T3.WebGLRenderTarget(...rs); this.r2 = new T3.WebGLRenderTarget(...rs);
    this.mips = []; let x = w, y = h; for (let i = 0; i < 6; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); this.mips.push(new T3.WebGLRenderTarget(x, y, { ...o, depthBuffer: false })); }
  },
  free() { if (this.main) for (const t of [this.main, this.a1, this.a2, this.r1, this.r2, ...this.mips]) { t.depthTexture?.dispose(); t.dispose(); } },
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); },
  render(scene, cam) {
    const r = this.r; if (!this.on || !this.level) { r.setRenderTarget(null); r.render(scene, cam); return; }
    this.size(); const ac = r.autoClear, A = this.level > 1; r.setRenderTarget(this.main); r.render(scene, cam); const info = { calls: r.info.render.calls, triangles: r.info.render.triangles }; r.shadowMap.autoUpdate = false; r.autoClear = false;
    if (A) { const u = this.ao.uniforms; u.d.value = this.main.depthTexture; u.px.value.set(1 / this.w, 1 / this.h); const t = Math.tan(cam.fov * Math.PI / 360); u.ip.value.set(t * cam.aspect, t); u.nf.value.set(cam.near, cam.far); this.pass(this.ao, this.a1); const b = this.bl.uniforms; b.t.value = this.a1.texture; b.dir.value.set(1 / this.a1.width, 0); this.pass(this.bl, this.a2); b.t.value = this.a2.texture; b.dir.value.set(0, 1 / this.a1.height); this.pass(this.bl, this.a1); }
    let s = this.main; const d = this.dn.uniforms; for (const [i, m] of this.mips.entries()) { d.t.value = s.texture; d.px.value.set(1 / s.width, 1 / s.height); d.first.value = i ? 0 : 1; this.pass(this.dn, m); s = m; }
    const q = this.up.uniforms; for (let i = this.mips.length - 1; i > 0; i--) { q.t.value = this.mips[i].texture; q.px.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); this.pass(this.up, this.mips[i - 1]); }
    const f = this.fin.uniforms, sv = this.sv || (this.sv = new T3.Vector3()); sv.copy(Sky.sunDir).multiplyScalar(1000).add(cam.position).project(cam); const fw = cam.getWorldDirection(this.fw || (this.fw = new T3.Vector3())).dot(Sky.sunDir); let rk = this.indoor ? 0 : smooth(.45, .8, fw) * (1 - smooth(.95, 1.5, Math.max(Math.abs(sv.x), Math.abs(sv.y)))) * (1 - Sky.night * .8) * lerp(1, .25, smooth(.4, .9, Weather.k)) * .34;
    if (rk > .01) { const x = sv.x * .5 + .5, y = sv.y * .5 + .5, m = this.rm.uniforms, q = this.rb.uniforms; m.t.value = this.main.texture; m.d.value = this.main.depthTexture; m.sp.value.set(x, y); m.as.value = this.w / this.h; this.pass(this.rm, this.r1); q.sp.value.set(x, y); q.t.value = this.r1.texture; q.k.value = .42; this.pass(this.rb, this.r2); q.t.value = this.r2.texture; q.k.value = .8; this.pass(this.rb, this.r1); } else rk = 0;
    f.ray.value = this.r1.texture; f.rk.value = rk; f.sb.value = A ? this.speed || 0 : 0; f.t.value = this.main.texture; f.b.value = this.mips[0].texture; f.o.value = A ? this.a1.texture : this.white; f.px.value.set(1 / this.w, 1 / this.h); f.ex.value = r.toneMappingExposure; f.night.value = Sky.night; f.glow.value = .1 + .12 * Sky.night; f.tm.value = (f.tm.value + 7.13) % 100; this.pass(this.fin, null);
    r.autoClear = ac; r.shadowMap.autoUpdate = true; this.info = info;
  }
};
// A handful of real lights that move to whichever lamps, fires and stage lights are nearest.
const Glow = {
  n: 6, L: [], t: 0,
  init(scene) { for (let i = 0; i < this.n; i++) { const l = new T3.PointLight('#fff', 0, 18, 1.7); l.position.set(0, -50, 0); scene.add(l); this.L.push({ l, s: null, k: 0 }); } },
  limit(n) { this.n = n; this.L.forEach((q, i) => { q.l.visible = i < n; }); },
  step(dt, R, p, t) {
    const S = R.lamps || []; this.t -= dt; if (R !== this.R) { this.R = R; for (const q of this.L) { q.s = null; q.k = 0; q.l.intensity = 0; } this.t = 0; }
    if (this.t <= 0) { this.t = .3; for (const s of S) s.d2 = (s.x - p.x) ** 2 + (s.z - p.z) ** 2 - (s.pri || 0); this.want = S.filter(s => s.d2 < 3600).sort((a, b) => a.d2 - b.d2).slice(0, this.n); }
    const W = this.want || [], used = new Set(); for (const q of this.L) if (q.s && W.includes(q.s) && !used.has(q.s)) used.add(q.s); else q.out = !!q.s;
    for (const q of this.L) { if (q.s && used.has(q.s)) q.out = false; const go = q.s && !q.out; q.k = clamp(q.k + (go ? dt : -dt) * 4, 0, 1); if (!go && q.k <= 0) { q.s = W.find(s => !used.has(s)) || null; q.out = false; if (q.s) used.add(q.s); } const s = q.s, l = q.l; if (!s) { l.intensity = 0; continue; } l.position.set(s.x, s.y, s.z); l.distance = s.r || 16; l.color.set(s.c); l.intensity = q.k * s.i * lerp(s.day ?? .12, 1, Sky.night); if (s.f) s.f(l, t, q.k); }
  }
};
