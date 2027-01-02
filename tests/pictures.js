// pictures.js FOLDER gl|gpu OUT x,z,a,speed[,secs] ... : pictures of a place from behind the van (env PLACE, SIZE, HOUR)
const L = require('./lib'),
  fs = require('fs');
(async () => {
  const [, , root, g, out, ...spots] = process.argv,
    pl = process.env.PLACE || 'jungle',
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
    if (/error|port:|THREE\.|Error/i.test(t) && !/404/.test(t)) console.log('LOG', t.slice(0, 260));
  });
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(
    'window.G&&G.ready&&!document.getElementById("play").disabled&&!document.querySelector("#wait")',
    { timeout: 100000, polling: 200 },
  );
  await E(() => {
    Calls.soon(1e6);
    Shawn.soon(1e6);
    G.Quality.top = G.Quality.min = +1;
    G.Quality.set(1);
    G.start();
  });
  await Z(500);
  const t0 = Date.now();
  E(pl => {
    Ev.api.travel(pl);
  }, pl);
  await p.waitForFunction(pl => G.rid === pl && !Ev.api.busy(), { timeout: 100000, polling: 300 }, pl);
  console.log(
    'travel s',
    (Date.now() - t0) / 1000,
    JSON.stringify(await E(() => ({ wet: +Rain.sky.toFixed(2), count: G.R.count, mk: G.R.ms }))),
  );
  await E(r => {
    window.__rain = r;
  }, process.env.RAIN || 'dry');
  await E(h => {
    Rain.pick && Rain.pick(window.__rain);
    if (h) Sky.set(h, true);
  }, +process.env.HOUR || 0);
  let n = 0;
  for (const q of spots) {
    const [x, z, a, v = 0, sec = 1.2] = q.split(',').map(Number);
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
        if (window.__k) clearInterval(__k);
        if (v)
          window.__k = setInterval(() => {
            V.vx = Math.sin(V.a) * v;
            V.vz = Math.cos(V.a) * v;
          }, 30);
      },
      x,
      z,
      a,
      v,
    );
    await Z(sec * 1000);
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
          x: G.van.x | 0,
          z: G.van.z | 0,
          hr: +Sky.hour.toFixed(2),
          calls: G.renderer?.info?.render?.drawCalls ?? G.renderer?.info?.render?.calls,
          tri: G.renderer?.info?.render?.triangles,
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
