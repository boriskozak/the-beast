// hitch.js FOLDER REGION HOUR WET(0|1) STEPS : arrives, drives with the gas held while the light fades and the rain starts, and lists every frame that builds or blocks something
const L = require('./lib');
(async () => {
  const [, , root, rid = 'louisville', hr = '17.4', wet = '1', N = '420'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(true, 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a);
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&Quick.ready', { timeout: 120000, polling: 200 });
  await E(() => {
    G.Quality.top = G.Quality.min = 0.12;
    G.Quality.watch = () => {};
    G.Quality.set(0.12);
    G.start();
    document.getElementById('title').style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    if (typeof Rain !== 'undefined') Rain.pick('dry');
  });
  await new Promise(r => setTimeout(r, 3000));
  if (rid !== 'harmony') {
    await E(r => Ev.api.travel(r), rid);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 120000, polling: 100 }, rid);
  }
  const r = await E(
    async (wet, h, N) => {
      const port = window.BeastGPU,
        m = port.made,
        d = Sky.r.backend.device,
        q = d.queue,
        log = [],
        cnt = { buf: 0, bufB: 0, tex: 0, pipe: 0, pipeA: 0, up: 0, mod: 0 };
      const w = (o, k, f) => {
        const g = o[k];
        o[k] = function (...a) {
          f(a);
          return g.apply(this, a);
        };
      };
      w(d, 'createBuffer', ([a]) => {
        cnt.buf++;
        cnt.bufB += a.size;
      });
      w(d, 'createTexture', () => cnt.tex++);
      w(d, 'createRenderPipeline', () => cnt.pipe++);
      w(d, 'createRenderPipelineAsync', () => cnt.pipeA++);
      w(d, 'createShaderModule', () => cnt.mod++);
      const sz = {};
      w(q, 'copyExternalImageToTexture', a => {
        cnt.up++;
        const s = a[2] || [],
          k =
            'img ' +
            (s.width || s[0]) +
            'x' +
            (s.height || s[1]) +
            ' ' +
            (a[0].source.id || a[0].source.className || a[0].source.constructor.name);
        sz[k] = (sz[k] || 0) + 1;
      });
      w(q, 'writeTexture', a => {
        cnt.up++;
        const s = a[3] || [],
          k = 'data ' + (s.width || s[0]) + 'x' + (s.height || s[1]) + ' ' + (a[0].texture.label || '');
        sz[k] = (sz[k] || 0) + 1;
      });
      const left0 = Quick.left;
      G.manual = true;
      Sky.set(h, true);
      G.inp && (G.inp.gas = 1);
      const sum = {};
      let big = [];
      for (let i = 0; i < N; i++) {
        if (wet && i === 40 && typeof Rain !== 'undefined') Rain.pick('rain');
        const c = { ...cnt },
          e = Sky.envHour,
          l = Quick.left,
          x = performance.now();
        G.van.f = Math.max(G.van.f || 0, 8);
        G.step(1, 0.05);
        const bl = performance.now() - x;
        await q.onSubmittedWorkDone();
        const all = performance.now() - x,
          o = {
            i,
            h: +Sky.hour.toFixed(2),
            k: typeof Rain === 'undefined' ? 0 : +Rain.k.toFixed(2),
            sp: Math.round(G.van.f),
            busy: Ev.api.busy() ? 1 : 0,
            block: Math.round(bl),
            done: Math.round(all),
          };
        let ch = 0;
        for (const k in cnt)
          if (cnt[k] - c[k] && k !== 'bufB') {
            o[k] = cnt[k] - c[k];
            if (k === 'bufB' || k === 'buf') o.kb = Math.round((cnt.bufB - c.bufB) / 1024);
            if (k !== 'buf' || o.kb > 200) ch = 1;
          }
        if (Sky.envHour !== e) {
          o.env = 1;
          ch = 1;
        }
        o.left = Quick.left;
        if (ch || bl > 45) log.push(o);
        big.push(all);
        if (i % 10 === 0) await new Promise(r => setTimeout(r, 20));
      }
      big.sort((a, b) => a - b);
      return { sz, left0, cnt, med: Math.round(big[N >> 1]), log };
    },
    +wet,
    +hr,
    +N,
  );
  console.log(
    root.split('/').pop(),
    rid,
    hr,
    wet,
    'looks left on arrival',
    r.left0,
    'median frame',
    r.med,
    JSON.stringify(r.cnt),
    JSON.stringify(r.sz),
  );
  console.log(
    r.log
      .slice(0, 70)
      .map(x => JSON.stringify(x).replace(/"/g, ''))
      .join('\n'),
  );
  process.exit();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
