// block.js FOLDER REGION HOUR WET : one frame's cost, split into the game's own work before the chip starts (ms, median) and drawing (software, compare only), with parts off in turn. Run alone.
const L = require('./lib');
(async () => {
  const [, , root, rid = 'louisville', hr = '18', wet = '1'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(true, 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a);
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&Quick.ready', { timeout: 120000, polling: 200 });
  await E(() => {
    G.Quality.top = G.Quality.min = 0.3;
    G.Quality.watch = () => {};
    G.Quality.set(0.3);
    G.start();
    document.getElementById('title').style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    window.RAIN = typeof Rain !== 'undefined';
    if (RAIN) Rain.pick('dry');
  });
  if (rid !== 'harmony') {
    await E(r => Ev.api.travel(r), rid);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 120000, polling: 200 }, rid);
  }
  await E(
    (h, w) => {
      Sky.set(h, true);
      if (w && RAIN) {
        Rain.pick('rain');
        Rain.k = Rain.wet = 1;
      }
    },
    +hr,
    +wet,
  );
  await p.waitForFunction(() => Quick.left < 10, { timeout: 40000, polling: 300 }).catch(() => {});
  const r = await E(
    async (wet, h) => {
      const O = {},
        q = Sky.r.backend.device.queue;
      Quick.hold++;
      G.manual = true;
      G.van.f = 0;
      G.quick(30);
      if (wet) Rain.k = Rain.wet = 1;
      Sky.set(h, true);
      const run = async n => {
        const a = [],
          t = [];
        for (let i = 0; i < n; i++) {
          const x = performance.now();
          G.step(1, 0.033);
          a.push(performance.now() - x);
          await q.onSubmittedWorkDone();
          t.push(performance.now() - x);
        }
        a.sort((x, y) => x - y);
        t.sort((x, y) => x - y);
        return [+a[n >> 1].toFixed(1), +t[Math.min(2, n - 1)].toFixed(0)];
      };
      await run(6);
      const S = Ev.api.scene,
        all = [],
        lights = [];
      S.traverse(o => {
        if (o.isLight && o.visible) lights.push(o.type + ':' + o.intensity.toFixed(1));
        all.push(o);
      });
      O.lights = lights.join(' ');
      O.calls = Post.info.calls;
      O['small picture'] = await run(12);
      let bc = all.find(o => o.material?.color?.getHexString?.() === 'ffae00' && o.geometry.type === 'CylinderGeometry');
      const off = async (n, l) => {
        l = l.filter(Boolean);
        const m = l.map(o => o.layers.mask);
        l.forEach(o => (o.layers.mask = 0));
        O[n] = await run(8);
        l.forEach((o, i) => (o.layers.mask = m[i]));
      };
      if (wet) await off('small, no rain parts', [Rain.drops, Rain.hits, Rain.shine, Rain.umb]);
      const sh = Sky.light.castShadow;
      Sky.light.castShadow = false;
      O['small, no shadows'] = await run(8);
      Sky.light.castShadow = sh;
      G.Quality.set(1);
      await run(2);
      O['full'] = await run(5);
      if (wet) await off('full, no drops', [Rain.drops]).catch(e => {});
      if (bc) {
        const g = bc.position,
          x = g.x,
          z = g.z;
        const V = G.van;
        const d = 9;
        G.placeVan?.(x - Math.sin(V.a) * d, z - Math.cos(V.a) * d, V.a);
        G.quick(20);
        if (wet) Rain.k = Rain.wet = 1;
        await run(2);
        O.near = Math.round(Math.hypot(g.x - V.x, g.z - V.z));
        O['full, marker close'] = await run(5);
        await off('full, marker close but hidden', [bc]);
      }
      return O;
    },
    +wet,
    +hr,
  );
  console.log(root.split('/').pop(), rid, hr, wet, JSON.stringify(r).replace(/\],"/g, '],\n "'));
  process.exit();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
