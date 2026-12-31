// light.js FOLDER gpu|gl size REGION OUTPREFIX hour,hour : pictures of the water and the sky, from the shore and behind Beast. SUN=1 looks toward the sun
const L = require('./lib');
(async () => {
  const [, , root, g, size, rid, O, hrs = '17'] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(g === 'gpu', size),
    E = (f, a) => p.evaluate(f, a),
    errs = new Set(),
    w = ms => new Promise(r => setTimeout(r, ms));
  p.on('pageerror', e => errs.add(String(e).slice(0, 300)));
  p.on('console', m => {
    if (['error', 'warning'].includes(m.type())) errs.add(m.text().slice(0, 200));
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
  if (process.env.AT)
    await E(a => {
      const [x, z] = a.split(',');
      window.AT = { x: +x, z: +z };
    }, process.env.AT);
  await E(() => {
    G.manual = true;
    Weather.lock = 0;
    Weather.k = 0;
    if (window.Quick) Quick.hold++;
    document.getElementById('hud').style.display = 'none';
    G.quick(60);
  });
  for (const h of hrs.split(',')) {
    await E(h => Sky.set(h, true), +h);
    const info = await E(sun => {
      const R = G.R,
        V = window.AT || G.van,
        wy = R.waterY,
        cand = [];
      for (let x = V.x - 260; x <= V.x + 260; x += 9)
        for (let z = V.z - 260; z <= V.z + 260; z += 9) {
          const y = R.gh(x, z);
          if (y < wy + 0.4 || y > wy + 12) continue;
          const d = Math.hypot(x - V.x, z - V.z);
          let best = 0,
            ba = 0;
          const sa = Math.atan2(Sky.sunDir.x, Sky.sunDir.z);
          for (let k = 0; k < 12; k++) {
            const a = sun ? sa + (k - 6) * 0.06 : (k / 12) * 6.283;
            let n = 0;
            for (const r of [8, 14, 22, 35, 55, 80, 120]) if (R.gh(x + Math.sin(a) * r, z + Math.cos(a) * r) < wy - 0.6) n++;
            if (n > best) {
              best = n;
              ba = a;
            }
          }
          if (best >= (sun ? 3 : 2)) cand.push([d - best * 20, x, y, z, ba, best]);
        }
      cand.sort((a, b) => a[0] - b[0]);
      const c = cand[0];
      if (!c) return null;
      G.eye = [[c[1], Math.max(c[2], wy) + 2.2, c[3]], [c[1] + Math.sin(c[4]) * 40, wy + (sun ? 3 : 0), c[3] + Math.cos(c[4]) * 40], 60];
      return c.map(v => +v.toFixed(1));
    }, !!process.env.SUN);
    for (const n of ['shore', 'chase']) {
      if (n === 'chase')
        await E(() => {
          G.eye = null;
          G.view = 0;
          G.quick(3);
        });
      if (n === 'shore' && !info) continue;
      if (process.env.ONLY && process.env.ONLY !== n) continue;
      for (let i = 0; i < (g === 'gpu' ? 60 : 2); i++) {
        await E(() => G.step(1, 0.001));
        await w(110);
        if (g === 'gpu' && i > 8 && (await E(() => !Quick.asked && !Quick.need && !Quick.loose && !Quick.open && Quick.left < 40))) break;
      }
      await E(() => window.SHOW && SHOW());
      await p.screenshot({ path: `${O}_${h}_${n}.png` });
      await E(() => document.getElementById('shot')?.remove());
    }
    console.log(h, JSON.stringify(info));
  }
  console.log('errors', [...errs].slice(0, 6));
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
