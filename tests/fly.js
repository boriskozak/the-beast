// fly.js FOLDER gl|gpu OUT : one flight in Louisville from takeoff to touch down, with pictures (env SIZE HOUR RAIN)
const L = require('./lib');
(async () => {
  const [, , root, g, out] = process.argv,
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
  const t0 = Date.now();
  await E(() => {
    Ev.api.travel('louisville');
  });
  await p.waitForFunction(() => G.rid === 'louisville' && !Ev.api.busy(), { timeout: 200000, polling: 300 });
  console.log('travel s', (Date.now() - t0) / 1000);
  await E(
    (r, h) => {
      Rain.pick && Rain.pick(r);
      if (h) Sky.set(h, true);
    },
    process.env.RAIN || 'rain',
    +process.env.HOUR || 21,
  );
  await Z(3000);
  let n = 0;
  const go = async (name, secs, inp, fly, shot = 1) => {
    const r = await E(
      async (secs, inp, fly) => {
        G.manual = true;
        if (fly) G.fly.toggle();
        let m = 0,
          hi = 0,
          lo = 1e9;
        for (let i = 0; i < secs * 30; i++) {
          Object.assign(G.inp, { x: 0, y: 0, gas: 0, brake: 0, boost: 0, drift: 0 }, inp);
          G.quick ? G.quick(1, 1 / 30) : G.step(1);
          hi = Math.max(hi, G.van.y);
          lo = Math.min(lo, G.van.y);
        }
        const V = G.van;
        return {
          x: V.x | 0,
          z: V.z | 0,
          y: +V.y.toFixed(1),
          a: +V.a.toFixed(2),
          v: +V.f.toFixed(0),
          on: G.fly.on,
          plan: !!G.fly.plan,
          line: G.fly.plan?.line,
          fold: +G.fly.fold.toFixed(2),
          low: +G.fly.low.toFixed(1),
          P: +G.fly.P.toFixed(2),
          B: +G.fly.B.toFixed(2),
          hi: hi | 0,
          lo: +lo.toFixed(1),
          cam: G.cam.y | 0,
        };
      },
      secs,
      inp,
      fly,
    );
    console.log(name.padEnd(12), JSON.stringify(r));
    if (shot) {
      const f = `${out}${n++}.jpg`;
      await E(() => {
        G.step(1);
      });
      await Z(700);
      if (g === 'gpu')
        await E(async () => {
          window.SHOW && (await SHOW());
        });
      await p.screenshot({ path: f, type: 'jpeg', quality: 82 });
      if (g === 'gpu') await E(() => document.getElementById('shot')?.remove());
    }
    return r;
  };
  await E(() => {
    G.placeVan(-330, 2.7, Math.PI / 2);
  });
  await go('drive', 3, { gas: 1 });
  await go('takeoff', 0.9, { gas: 1 }, 1);
  await go('climb', 1.5, { gas: 1, y: -0.9 });
  await go('climb2', 3, { gas: 1, y: -1 });
  await go('bank', 2, { gas: 1, x: 0.9, y: -0.3 });
  await go('level', 5, { gas: 1, x: 0.5 });
  await go('over', 3, {});
  await go('dive', 2, { y: 0.9, gas: 1 });
  await go('land', 2, {}, 1);
  for (let i = 0; i < 40; i++) {
    const r = await go('.', 1, {}, 0, 0);
    if (!r.on) break;
    if (r.line && r.low < 45 && !globalThis.q1) {
      q1 = 1;
      await go('approach', 0.1, {});
    }
    if (r.line && r.low < 11 && !globalThis.q2) {
      q2 = 1;
      await go('flare', 0.1, {});
    }
  }
  await go('down', 0.6, { gas: 1 });
  await go('driving', 2, { gas: 1 });
  await b.close();
  s.close();
  process.exit(0);
})().catch(e => {
  console.log('DIED', String(e).slice(0, 600));
  process.exit(1);
});
