// rivals.js FOLDER REGION : an autopilot runs the race and prints where the other vans are as it goes
const L = require('./lib'),
  fs = require('fs');
(async () => {
  const [, , root, rid] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(false, 'tiny');
  const E = (f, a) => p.evaluate(f, a),
    errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready', { timeout: 50000, polling: 200 });
  await E(rid => {
    G.start();
    Calls.soon(1e6);
    Shawn.soon(1e6);
    Ev.go('race', rid);
  }, rid);
  await p.waitForFunction(r => G.rid === r && Ev.on && !Ev.api.busy(), { timeout: 50000, polling: 200 }, rid);
  console.log(
    await E(() => {
      G.manual = true;
      const on = Ev.on,
        C = on.C,
        lim = C.lim(1),
        V = G.van,
        out = [Object.keys(on).join(',')];
      for (let i = 0; i < 60 * 55 && Ev.on === on && on.ph !== 'done'; i++) {
        const ang = s => {
          const q = C.at(on.ps + s);
          return angDiff(V.a, Math.atan2(q.x - V.x, q.z - V.z));
        };
        const f = Math.max(0, V.f || 0),
          d = ang(8 + f * 0.42),
          v = lim[((Math.floor((on.ps + f * 0.3) / 3) % C.n) + C.n) % C.n] * 0.9;
        G.inp.x = -Math.max(-1, Math.min(1, d * 2.6));
        G.inp.gas = f < v ? 1 : 0;
        G.inp.brake = f > v + 3 ? 1 : 0;
        G.quick(1);
        if (i % 90 === 0) {
          const r = on.vans || [];
          if (!i) out.push(Object.keys(r[0] || {}).join());
          out.push(
            on.ph +
              ' ' +
              (+on.ps).toFixed(0) +
              ' | ' +
              [...r]
                .map(q => {
                  const o = q.g?.position || q.m?.position || q.van?.position || q;
                  return (
                    Math.round(q.ps || q.s || 0) +
                    ': ' +
                    [o.x || 0, o.y || 0, o.z || 0].map(v => +(+v).toFixed(1)).join(' ')
                  );
                })
                .join(' | '),
          );
        }
      }
      return out.join('\n');
    }),
  );
  console.log(
    await E(() => {
      const V = G.van;
      Ev.quit?.();
      G.placeVan(-104, 40, 0);
      G.inp.gas = 0;
      for (let i = 0; i < 90; i++) G.quick(1);
      return 'parked ' + [V.x, V.y, V.z, V.wet].join(' ') + ' mode ' + G.mode;
    }),
  );
  console.log('errs', errs);
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
