// river.js FOLDER gl|gpu OUT start,end,speed,side[,shots]: drives the van along the river's middle line by game time, one picture at each listed index
const L = require('./lib'),
  fs = require('fs');
(async () => {
  const [, , root, g, out, ...runs] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(g === 'gpu', process.env.SIZE || 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a),
    Z = t => new Promise(r => setTimeout(r, t));
  const seen = new Set();
  p.on('pageerror', e => {
    const q = String(e).slice(0, 300);
    if (!seen.has(q)) {
      seen.add(q);
      console.log('ERR', q);
    }
  });
  p.on('console', m => {
    const t = m.text();
    if (/port:|GPUERR/i.test(t)) console.log('LOG', t.slice(0, 260));
  });
  await p.evaluateOnNewDocument(() => {
    const r = window.requestAnimationFrame.bind(window);
    window.__q = [];
    window.__fz = 0;
    window.__want = null;
    window.requestAnimationFrame = f =>
      r(t => {
        if (__fz) {
          __q.push(f);
          return;
        }
        f(t);
        if (__want && __want()) {
          __fz = 1;
          __want = null;
        }
      });
    window.__go = () => {
      __fz = 0;
      for (const f of __q.splice(0)) requestAnimationFrame(f);
    };
  });
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(
    'window.G&&G.ready&&!document.getElementById("play").disabled&&!document.querySelector("#wait")',
    { timeout: 100000, polling: 200 },
  );
  await E(() => {
    Calls.soon(1e6);
    Shawn.soon(1e6);
    G.Quality.top = G.Quality.min = 1;
    G.Quality.set(1);
    G.start();
  });
  await Z(500);
  await E(() => {
    Ev.api.travel('jungle');
  });
  await p.waitForFunction(() => G.rid === 'jungle' && !Ev.api.busy(), { timeout: 100000, polling: 300 });
  await E(() => {
    window.__want = null;
  });
  await E(r => {
    window.__rain = r;
  }, process.env.RAIN || 'dry');
  await E(h => {
    Rain.pick && Rain.pick(window.__rain);
    if (h) Sky.set(h, true);
  }, +process.env.HOUR || 0);
  let n = 0;
  for (const q of runs) {
    const [i0, v, lat, ...stops] = q.split(',').map(x => (x[0] === 'c' ? x : +x));
    await E(
      (i0, v, lat) => {
        const M = G.R.mid,
          V = G.van,
          at = i => {
            const a = M[i],
              b = M[i + 1],
              l = Math.hypot(b.x - a.x, b.z - a.z),
              tx = (b.x - a.x) / l,
              tz = (b.z - a.z) / l;
            return [a.x - tz * lat, a.z + tx * lat, Math.atan2(tx, tz)];
          };
        const P = at(i0);
        V.x = P[0];
        V.z = P[1];
        V.a = P[2];
        V.y = G.R.h(V.x, V.z);
        const c = G.cam;
        c.yaw = 0;
        c.va = undefined;
        c.d = undefined;
        c.x = V.x - Math.sin(V.a) * 10;
        c.z = V.z - Math.cos(V.a) * 10;
        c.y = V.y + 4;
        if (window.__t) clearInterval(__t);
        __go();
        window.__i = i0;
        window.__stop = 0;
        window.__t = setInterval(() => {
          if (G.hold) return;
          while (__i < M.length - 3 && Math.hypot(at(__i + 1)[0] - V.x, at(__i + 1)[1] - V.z) < 4.5) __i++;
          const T = at(Math.min(M.length - 2, __i + 2)),
            d = Math.atan2(T[0] - V.x, T[1] - V.z);
          let e = d - V.a;
          e = Math.atan2(Math.sin(e), Math.cos(e));
          V.a += e * 0.25;
          V.vx = Math.sin(V.a) * v;
          V.vz = Math.cos(V.a) * v;
        }, 25);
      },
      i0,
      v,
      lat,
    );
    for (const k of stops) {
      await E(k => {
        window.__want = typeof k === 'string' ? () => G.R.croc.t >= +k.slice(1) : () => window.__i >= k;
        __go();
      }, k);
      const ok = await p
        .waitForFunction('__fz', { timeout: 70000, polling: 40 })
        .then(() => 1)
        .catch(() => 0);
      if (!ok) console.log('stuck', JSON.stringify(await E(() => [__i, G.van.x, G.van.z])));
      const f = `${out}${n++}.jpg`;
      if (g === 'gpu') {
        await E(async () => {
          window.SHOW && (await SHOW());
        });
        await p.screenshot({ path: f, type: 'jpeg', quality: 86 });
        await E(() => document.getElementById('shot')?.remove());
      } else await p.screenshot({ path: f, type: 'jpeg', quality: 86 });
      console.log(
        f,
        JSON.stringify(
          await E(() => ({
            wet: +Rain.sky.toFixed(2),
            i: __i,
            x: G.van.x | 0,
            z: G.van.z | 0,
            croc: +G.R.croc.t.toFixed(2),
          })),
        ),
      );
    }
  }
  await b.close();
  s.close();
  process.exit(0);
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
