// racecheck.js FOLDER REGION[,REGION] : an autopilot drives the time trial without drawing. Prints time, slow spots, and the course outline for js/online.js
const L = require('./lib');
(async () => {
  const [, , root, ids] = process.argv,
    s = await L.serve(root);
  await Promise.all(
    ids.split(',').map(async rid => {
      const { b: br, p } = await L.open(false, 'tiny');
      const E = (f, a) => p.evaluate(f, a),
        errs = [];
      p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
      await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction('window.G&&G.ready', { timeout: 50000, polling: 200 });
      await E(rid => {
        G.start();
        Calls.soon(1e6);
        Shawn.soon(1e6);
        Ev.go('tt', rid);
      }, rid);
      await p.waitForFunction(r => G.rid === r && Ev.on && !Ev.api.busy(), { timeout: 50000, polling: 200 }, rid);
      const r = await E(() => {
        G.manual = true;
        const on = Ev.on,
          C = on.C,
          lim = C.lim(1),
          V = G.van,
          slow = [];
        let t = 0,
          off = 0,
          last = 0;
        for (let i = 0; i < 60 * 150 && Ev.on === on && on.ph !== 'done' && on.ps < C.end - 1; i++) {
          const ang = s => {
            const q = C.at(on.ps + s);
            return angDiff(V.a, Math.atan2(q.x - V.x, q.z - V.z));
          };
          const f = Math.max(0, V.f || 0),
            d = ang(8 + f * 0.42),
            v =
              lim[
                C.closed ? ((Math.floor((on.ps + f * 0.3) / 3) % C.n) + C.n) % C.n : Math.min(C.n - 1, Math.floor((on.ps + f * 0.3) / 3))
              ] * 0.95;
          G.inp.x = -Math.max(-1, Math.min(1, d * 2.6));
          G.inp.gas = f < v ? 1 : 0;
          G.inp.brake = f > v + 3 ? 1 : 0;
          G.inp.boost = 0;
          G.quick(1);
          if (on.ph !== 'count') {
            t = on.time;
            const q = C.at(on.ps);
            if (Math.hypot(q.x - V.x, q.z - V.z) > q.hw + 1) off++;
            if (t - last > 0.5) {
              last = t;
              if (f < 6 && t > 4) slow.push([Math.round(on.ps), Math.round(V.x), Math.round(V.z), +f.toFixed(1)]);
            }
          }
        }
        G.inp.x = G.inp.gas = G.inp.brake = 0;
        const P = C.P,
          x = P.map(q => q[0]),
          z = P.map(q => q[1]),
          a = Math.min(...x),
          b = Math.max(...x),
          c = Math.min(...z),
          d = Math.max(...z),
          k = Math.min(92 / (b - a), 52 / (d - c)),
          o = [];
        const st = Math.max(1, Math.round(P.length / 58));
        for (let i = 0; i < P.length; i += st)
          o.push((50 - (P[i][0] - (a + b) / 2) * k).toFixed(1) + ' ' + (30 - (P[i][1] - (c + d) / 2) * k).toFixed(1));
        return {
          time: +t.toFixed(1),
          reached: Math.round(on.ps),
          end: Math.round(C.end),
          off,
          ideal: +(lim.reduce((m, v) => m + 3 / Math.min(v, 31), 0) * C.laps).toFixed(1),
          slow: slow.slice(0, 12),
          out: `["M${o.join('L')}${C.closed ? 'Z' : ''}", ${(C.len / 1609).toFixed(1)}]`,
        };
      });
      const { out, ...q } = r;
      console.log(rid, JSON.stringify(q), errs.slice(0, 3));
      if (process.env.OUT) console.log(out);
      await br.close();
    }),
  );
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 400));
  process.exit(1);
});
