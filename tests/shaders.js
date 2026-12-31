// shaders.js FOLDER OUT.json [REGION] : every shader the game asks for in the first minutes, as text, to compare versions
const L = require('./lib'),
  fs = require('fs');
(async () => {
  const [, , root, out, rid = 'harmony'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(true, 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a);
  await p.evaluateOnNewDocument(() => {
    window.WG = [];
    const P = GPUDevice.prototype,
      o = P.createShaderModule;
    P.createShaderModule = function (d) {
      WG.push([Math.round(performance.now()), window.G?.mode, d.label || '', d.code]);
      return o.call(this, d);
    };
    window.PP = [];
    for (const k of ['createRenderPipeline', 'createRenderPipelineAsync']) {
      const f = P[k];
      P[k] = function (d) {
        PP.push([k, window.G?.mode, d.label || '']);
        return f.call(this, d);
      };
    }
  });
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&(!window.Quick||Quick.ready)', { timeout: 120000, polling: 200 });
  await E(() => {
    G.Quality.top = G.Quality.min = 0.3;
    G.Quality.set(0.3);
    G.start();
    Calls.soon(1e6);
    Shawn.soon(1e6);
    if (typeof Rain !== 'undefined') Rain.pick('dry');
    Quick.hold++;
  });
  if (rid !== 'harmony') {
    await E(r => Ev.api.travel(r), rid);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 120000, polling: 200 }, rid);
  }
  await p.waitForFunction(() => Quick.left < 5, { timeout: 150000, polling: 500 }).catch(() => {});
  const w = await E(() => WG),
    pp = await E(() => PP);
  fs.writeFileSync(out, JSON.stringify(w));
  console.log(
    root.split('/').pop(),
    rid,
    'modules',
    w.length,
    'different',
    new Set(w.map(q => q[3])).size,
    'before start',
    w.filter(q => q[1] !== 'play').length,
    'pipelines',
    pp.length,
    'sync',
    pp.filter(q => q[0] === 'createRenderPipeline').length,
    'left',
    await E(() => Quick.left),
  );
  await b.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
