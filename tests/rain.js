// rain.js FOLDER gpu|gl size REGION OUTPREFIX|- [hour] : make it pour, drive, save pictures: chase view, driver seat, street side, umbrella
const L = require('./lib');
(async () => {
  const [, , root, g, size, rid, O, hr = '17'] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(g === 'gpu', size),
    E = (f, a) => p.evaluate(f, a),
    errs = new Set(),
    w = ms => new Promise(r => setTimeout(r, ms));
  p.on('pageerror', e => errs.add(String(e).slice(0, 300)));
  p.on('console', m => {
    if (['error', 'warning'].includes(m.type())) errs.add(m.text().slice(0, 160));
  });
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&(!window.Quick||Quick.ready)', { timeout: 90000, polling: 200 });
  await E(() => {
    document.getElementById('title').style.display = 'none';
    G.start();
    Calls.soon(1e6);
    Shawn.soon(1e6);
  });
  await E(r => {
    if (r !== 'harmony') Ev.api.travel(r);
  }, rid);
  await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 60000, polling: 200 }, rid);
  await E(h => {
    G.manual = true;
    Weather.lock = 0;
    Weather.k = 0;
    Sky.set(h, true);
    Rain.pick('rain');
    if (window.Quick) Quick.hold++;
    Object.assign(G.inp, { gas: 0.7 });
    G.quick(60);
    Rain.k = 1;
    Rain.wet = 1;
    G.quick(120);
    Sky.set(h, true);
  }, +hr);
  const shot = async n => {
    if (O === '-') return;
    for (let i = 0; i < (g === 'gpu' ? 60 : 2); i++) {
      await E(() => G.step(1, 0.0001));
      await w(120);
      if (g === 'gpu' && i > 8 && (await E(() => !Quick.asked && !Quick.need && !Quick.loose && !Quick.open && Quick.left < 40))) break;
    }
    await E(() => window.SHOW && SHOW());
    await p.screenshot({ path: `${O}_${n}.png` });
    await E(() => document.getElementById('shot')?.remove());
  };
  console.log(
    JSON.stringify(
      await E(() => ({
        k: Rain.k,
        wet: Rain.wet,
        shine: Rain.sp,
        umb: Rain.uq,
        mats: Rain.mats && Rain.mats.size,
        v: G.van.f,
        h: Sky.hour,
      })),
    ),
  );
  await shot('chase');
  await E(() => {
    G.view = 2;
    for (let i = 0; i < 6; i++) G.quick(1);
  });
  if (process.env.SEAT) {
    await E(() => {
      for (let v = 0; v < 4; v++) {
        G.view = v;
        G.quick(2);
        const C = G.R && document;
      }
    });
    for (let v = 0; v < 4; v++) {
      await E(v => {
        G.view = v;
        G.quick(4);
      }, v);
      await shot('view' + v);
    }
  }
  await E(() => {
    G.view = 0;
    const V = G.van;
    G.inp.gas = 0;
    V.vx = V.vz = 0;
    const t =
      (G.R.traffic || [])
        .filter(t => Math.hypot(t.x - V.x, t.z - V.z) > 6)
        .sort((a, b) => Math.hypot(a.x - V.x, a.z - V.z) - Math.hypot(b.x - V.x, b.z - V.z))[0] || V;
    const s = Math.sin(t.a),
      c = Math.cos(t.a),
      y = G.R.h(t.x, t.z);
    G.eye = [[t.x + s * 13 + c * 2.5, y + 1.5, t.z + c * 13 - s * 2.5], [t.x, y + 0.9, t.z], 52];
    G.quick(8);
  });
  await shot('street');
  await E(() => {
    G.eye = null;
    const C = G.van,
      P = (G.R.walkers?.all || [])
        .filter((p, i) => !p.cold && i % 5 < 3)
        .sort((a, b) => Math.hypot(a.x - C.x, a.z - C.z) - Math.hypot(b.x - C.x, b.z - C.z))[0];
    if (P) {
      G.eye = [[P.x + 4.2, P.y + 1.7, P.z + 3], [P.x, P.y + 1.2, P.z], 55];
      G.quick(6);
    }
  });
  await shot('people');
  console.log('errors', [...errs].slice(0, 6));
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
