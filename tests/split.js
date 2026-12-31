// split.js FOLDER REGION HOUR WET(0|1) : where one frame's time goes: drawing (software, compare only) and the game's own thinking, with parts switched off in turn
const L = require('./lib');
(async () => {
  const [, , root, rid = 'louisville', hr = '18', wet = '1', ratio = '1'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(true, 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a);
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&(!window.Quick||Quick.ready)', { timeout: 120000, polling: 200 });
  await E(() => {
    G.Quality.top = G.Quality.min = 0.3;
    G.Quality.watch = () => {};
    G.Quality.set(0.3);
    G.start();
    document.getElementById('title').style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    if (typeof Rain !== 'undefined') Rain.pick('dry');
  });
  if (rid !== 'harmony') {
    await E(r => Ev.api.travel(r), rid);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 120000, polling: 200 }, rid);
  }
  await E(
    (h, w) => {
      Sky.set(h, true);
      if (w && typeof Rain !== 'undefined') {
        Rain.pick('rain');
        Rain.k = Rain.wet = 1;
      }
    },
    +hr,
    +wet,
  );
  await p.waitForFunction(() => Quick.left < 15, { timeout: 150000, polling: 500 }).catch(() => {});
  const r = await E(
    async (ratio, wet, h) => {
      const sleep = t => new Promise(r => setTimeout(r, t));
      G.manual = true;
      Quick.hold++;
      G.Quality.set(ratio);
      const q = Sky.r.backend.device.queue,
        O = {},
        med = l => l.sort((a, b) => a - b)[l.length >> 1];
      G.van.f = 0;
      G.quick(60);
      if (wet) {
        Rain.k = Rain.wet = 1;
      }
      Sky.set(h, true);
      for (let i = 0; i < 4; i++) {
        G.step(1, 0.033);
        await q.onSubmittedWorkDone();
      }
      const draw = async (n = 6) => {
        const o = [];
        for (let i = 0; i < n; i++) {
          const t = performance.now();
          G.step(1, 0.0001);
          await q.onSubmittedWorkDone();
          o.push(performance.now() - t);
        }
        return Math.round(Math.min(...o));
      };
      const think = () => {
        const o = [];
        for (let i = 0; i < 9; i++) {
          const t = performance.now();
          G.quick(40);
          o.push((performance.now() - t) / 40);
        }
        return +med(o).toFixed(2);
      };
      let S = G.R.g;
      while (S.parent) S = S.parent;
      const hide = async (name, l) => {
        l = l.filter(Boolean);
        const m = l.map(o => [o, o.material]),
          was = l.map(o => o.layers.mask);
        l.forEach(o => (o.layers.mask = 0));
        O['no ' + name] = await draw();
        l.forEach((o, i) => (o.layers.mask = was[i]));
      };
      O.all = await draw(9);
      O.calls = Post.info.calls;
      O.tri = Math.round(Post.info.triangles / 1000) + 'k';
      let bc = null;
      S.traverse(o => {
        if (o.geometry?.type === 'CylinderGeometry' && o.material?.alphaMap && o.material.color?.getHexString() === 'ffae00') bc = o;
      });
      O.beaconOn = bc?.visible;
      O.beaconAt = bc && Math.round(Math.hypot(bc.position.x - G.van.x, bc.position.z - G.van.z));
      await hide('beacon', [bc]);
      if (typeof Rain !== 'undefined' && Rain.built) {
        await hide('drops', [Rain.drops]);
        await hide('rings', [Rain.hits]);
        await hide('smears', [Rain.shine]);
        await hide('umbrellas', [Rain.umb]);
        await hide('rain all', [Rain.drops, Rain.hits, Rain.shine, Rain.umb]);
      }
      const l0 = Sky.light.castShadow;
      Sky.light.castShadow = false;
      O['no shadows'] = await draw();
      Sky.light.castShadow = l0;
      O['all again'] = await draw(9);
      const lv = Post.level;
      Post.level = 0;
      O['level 0'] = await draw();
      Post.level = 1;
      O['level 1'] = await draw();
      Post.level = lv;
      let lights = 0;
      S.traverse(o => {
        if (o.isLight && o.visible && o.intensity > 0) lights++;
      });
      O.lights = lights;
      O.walkers = G.R.walkers?.all?.length;
      O.traffic = G.R.traffic?.length;
      O.think = think();
      O.level = lv;
      return O;
    },
    +ratio,
    +wet,
    +hr,
  );
  console.log(root.split('/').pop(), rid, hr, wet, JSON.stringify(r));
  process.exit();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
