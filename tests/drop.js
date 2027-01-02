// drop.js FOLDER gl|gpu OUT x0,z0,a0,speed x1,x2,..|t1,.. : lets the van run over the falls under its own power and stops the game at each x (or s<secs>)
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
    Ev.api.travel('lagoon');
  });
  await p.waitForFunction(() => G.rid === 'lagoon' && !Ev.api.busy(), { timeout: 100000, polling: 300 });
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
  const [q, ...R2] = runs;
  const [x, z, a, v] = q.split(',').map(Number);
  if (process.env.VIEW)
    await E(v => {
      G.view = v;
    }, +process.env.VIEW);
  await E(
    (x, z, a, v) => {
      const V = G.van;
      V.x = x;
      V.z = z;
      V.a = a;
      V.y = G.R.h(x, z);
      V.vx = Math.sin(a) * v;
      V.vz = Math.cos(a) * v;
      const c = G.cam;
      c.yaw = 0;
      c.va = undefined;
      c.d = undefined;
      c.x = x - Math.sin(a) * 10;
      c.z = z - Math.cos(a) * 10;
      c.y = V.y + 4;
      window.__t0 = G.t;
    },
    x,
    z,
    a,
    v,
  );
  await p.keyboard.down('w');
  await E(v => {
    setInterval(() => {
      const V = G.van,
        M = G.R.mid;
      if (window.__free) return;
      if (V.x < 113) {
        return;
      }
      let b = 0,
        m = 1e9;
      M.forEach((q, i) => {
        const d = (q.x - V.x) ** 2 + (q.z - V.z) ** 2;
        if (d < m) {
          m = d;
          b = i;
        }
      });
      const T = M[Math.min(M.length - 1, b + 4)],
        d = Math.atan2(T.x - V.x, T.z - V.z);
      let e = d - V.a;
      e = Math.atan2(Math.sin(e), Math.cos(e));
      V.a += e * 0.3;
      const w = Math.hypot(V.vx, V.vz);
      V.vx = Math.sin(V.a) * v;
      V.vz = Math.cos(V.a) * v;
    }, 25);
  }, v);
  for (const k of R2.join(',').split(',')) {
    await E(k => {
      window.__want = k[0] === 's' ? () => G.t - __t0 >= +k.slice(1) : () => G.van.x <= +k;
      __go();
    }, k);
    const ok = await p
      .waitForFunction('__fz', { timeout: 60000, polling: 40 })
      .then(() => 1)
      .catch(() => 0);
    if (!ok)
      console.log(
        'stuck',
        JSON.stringify(
          await E(() => ({
            x: G.van.x,
            y: G.van.y,
            z: G.van.z,
            a: G.van.a,
            f: G.van.f,
            rid: G.rid,
            mode: G.mode,
            t: G.t - __t0,
            busy: Ev.api.busy(),
          })),
        ),
      );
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
          t: +(G.t - __t0).toFixed(2),
          x: +G.van.x.toFixed(1),
          y: +G.van.y.toFixed(1),
          z: +G.van.z.toFixed(1),
          vx: +G.van.vx.toFixed(1),
          vy: +G.van.vy.toFixed(1),
          eye: [Eye.x, Eye.y, Eye.z].map(v => +v.toFixed(1)),
          pitch: +G.van.pitch.toFixed(2),
          wet: +G.van.wet.toFixed(2),
          on: G.R.sea?.on,
          calls: G.renderer?.info?.render?.drawCalls ?? G.renderer?.info?.render?.calls,
        })),
      ),
    );
  }
  await b.close();
  s.close();
  process.exit(0);
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
