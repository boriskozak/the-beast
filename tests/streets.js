// streets.js FOLDER gpu|gl size REGION OUT|- : parks Beast in a lane, drives at cars, honks behind one, and counts what drivers and walkers do
const L = require('./lib');
(async () => {
  const [, , root, g, size, rid, O, only = '1234'] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(g === 'gpu', size),
    E = (f, a) => p.evaluate(f, a),
    errs = new Set(),
    w = ms => new Promise(r => setTimeout(r, ms));
  p.on('pageerror', e => errs.add(String(e.stack || e).slice(0, 400)));
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&(!window.Quick||Quick.ready)', { timeout: 90000, polling: 200 });
  await E(() => {
    const t = document.getElementById('title');
    G.start();
    if (t) t.style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
  });
  await E(r => {
    if (r !== 'harmony') Ev.api.travel(r);
  }, rid);
  await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 60000, polling: 200 }, rid);
  await E(() => {
    G.manual = true;
    Weather.lock = 0;
    Weather.k = 0;
    Sky.set(15, true);
    window.toots = 0;
    const o = Snd.toot;
    Snd.toot = function () {
      toots++;
      return o.apply(this, arguments);
    };
  });
  const shot = async n => {
    if (O === '-') return;
    for (let i = 0; i < (g === 'gpu' ? 8 : 2); i++) {
      await E(() => G.step(1, 0.0001));
      await w(250);
    }
    await E(() => window.SHOW && SHOW());
    await p.screenshot({ path: `${O}_${n}.png` });
    await E(() => document.getElementById('shot')?.remove());
  };
  const lane = ahead =>
    E(q => {
      const R = G.R,
        t = R.traffic.filter(t => !t.stun).sort((a, b) => Math.abs(a.u / a.S.length - 0.5) - Math.abs(b.u / b.S.length - 0.5))[0];
      window.T = t;
      t.sw = 0;
      t.px = t.pz = 0;
      t.stun = 0;
      t.v = t.top;
      G.step(1, 0.016);
      const n = t.S.length - 1;
      let u = t.u,
        d = 0;
      while (d < Math.abs(q) && u > 1 && u < n - 1) {
        const a = t.S[u | 0],
          b = t.S[(u | 0) + 1];
        d += Math.hypot(a.x - b.x, a.z - b.z);
        u += t.d * Math.sign(q);
      }
      const a = t.S[u | 0],
        b = t.S[(u | 0) + 1],
        dir = Math.atan2(b.x - a.x, b.z - a.z) + (t.d < 0 ? Math.PI : 0);
      return { x: a.x - Math.cos(dir) * t.lane, z: a.z + Math.sin(dir) * t.lane, a: dir };
    }, ahead);
  let q, r;
  if (only.includes('1')) {
    q = await lane(34);
    await E(q => {
      G.placeVan(q.x, q.z, q.a);
      G.inp.gas = 0;
      toots = 0;
    }, q);
    r = await E(() => {
      let passT = null,
        minGap = 9,
        maxSw = 0,
        shotAt = null;
      for (let i = 0; i < 60 * 22; i++) {
        G.quick(1);
        const d = Math.hypot(T.x - G.van.x, T.z - G.van.z);
        minGap = Math.min(minGap, d);
        maxSw = Math.max(maxSw, T.sw || 0);
        if (T.pass && passT === null) passT = i / 60;
        if (T.pass && d < 5.6 && !shotAt) {
          shotAt = i;
          break;
        }
      }
      return { passT, minGap: +minGap.toFixed(1), maxSw: +maxSw.toFixed(1), toots };
    });
    console.log('parked', JSON.stringify(r));
    await shot('pass');
    console.log(
      '  then',
      JSON.stringify(
        await E(() => {
          let crash = 0,
            min = 9;
          for (let i = 0; i < 600; i++) {
            G.quick(1);
            if (T.stun > 0) crash = 1;
            min = Math.min(min, Math.hypot(T.x - G.van.x, T.z - G.van.z));
          }
          const dx = T.x - G.van.x,
            dz = T.z - G.van.z;
          return { crash, min: +min.toFixed(1), dist: +Math.hypot(dx, dz).toFixed(0), sw: +T.sw.toFixed(2), pass: !!T.pass };
        }),
      ),
    );
  }
  if (only.includes('2')) {
    q = await lane(70);
    await E(q => {
      G.placeVan(q.x, q.z, q.a + Math.PI);
      toots = 0;
      const V = G.van;
      V.vx = Math.sin(V.a) * 14;
      V.vz = Math.cos(V.a) * 14;
      G.inp.gas = 0.5;
    }, q);
    r = await E(() => {
      let crash = 0,
        max = 0,
        k = 0;
      for (let i = 0; i < 60 * 4; i++) {
        G.quick(1);
        max = Math.max(max, Math.abs(T.sw));
        if (T.stun > 0) crash = 1;
        if (Math.abs(T.sw) > 1 && !k) {
          k = i;
          break;
        }
      }
      return { dodge: +max.toFixed(1), crash, at: k, toots };
    });
    console.log('head on', JSON.stringify(r));
    await shot('dodge');
    console.log(
      '  then',
      await E(() => {
        for (let i = 0; i < 120; i++) {
          G.quick(1);
          if (T.stun > 0) return 'crash';
        }
        return 'missed';
      }),
    );
  }
  if (only.includes('3')) {
    q = await lane(-16);
    await E(q => {
      G.placeVan(q.x, q.z, q.a);
      const V = G.van;
      V.vx = Math.sin(V.a) * 10;
      V.vz = Math.cos(V.a) * 10;
      G.inp.gas = 0.55;
      Snd.horn(1);
    }, q);
    r = await E(() => {
      let m = 0;
      for (let i = 0; i < 60 * 2; i++) {
        G.quick(1);
        m = Math.min(m, T.sw);
      }
      Snd.horn(0);
      return { movedRight: +m.toFixed(1), sig: T.sig };
    });
    console.log('honk', JSON.stringify(r));
    await shot('aside');
    await E(() => {
      G.inp.gas = 0;
    });
  }
  if (only.includes('4')) {
    await E(() => {
      const w = (G.R.def.walks || [])[0];
      if (!w) return;
      const S = G.R.roads[w[0]].S,
        i = S.length >> 1,
        a = Math.atan2(S[i + 1].x - S[i].x, S[i + 1].z - S[i].z);
      G.placeVan(S[i].x - Math.cos(a) * 2.6, S[i].z + Math.sin(a) * 2.6, a);
    });
    r = await E(() => {
      const W = G.R.walkers;
      let c = new Set(),
        hit = 0,
        near = 0,
        n = 0;
      for (let i = 0; i < 60 * 40; i++) {
        G.quick(1);
        if (W && i % 6 === 0)
          for (const p of W.all)
            if (p.cross) {
              c.add(p);
              for (const t of G.R.traffic) {
                const ex = p.x - t.x,
                  ez = p.z - t.z;
                if (Math.abs(ex * Math.cos(t.a) - ez * Math.sin(t.a)) < 0.85 && Math.abs(ex * Math.sin(t.a) + ez * Math.cos(t.a)) < 2.1) {
                  hit++;
                  window.hs = (window.hs || '') + [i, t.v.toFixed(1), (p.flee || 0).toFixed(1), (t.stun || 0).toFixed(1)] + ' ';
                }
              }
            }
        if (i % 60 === 0) {
          n++;
          near += G.R.traffic.filter(t => Math.hypot(t.x - G.van.x, t.z - G.van.z) < 150).length;
        }
      }
      return {
        walkers: W?.all.length,
        warm: W?.all.filter(p => !p.cold).length,
        crossed: c.size,
        carThroughPerson: hit,
        hs: window.hs?.slice(0, 200),
        carsNear: +(near / n).toFixed(1),
        of: G.R.traffic.length,
      };
    });
    console.log('people', JSON.stringify(r));
    if (
      await E(() => {
        const c = G.R.walkers?.all.find(p => p.cross);
        if (!c) return 0;
        document.getElementById('hud').style.display = 'none';
        G.eye = [[c.x + 6, c.y + 2.4, c.z + 7], [c.x, c.y + 1, c.z], 55];
        return 1;
      })
    ) {
      await shot('cross');
    }
  }
  console.log('errors', [...errs]);
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
