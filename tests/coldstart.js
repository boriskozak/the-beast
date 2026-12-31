// coldstart.js FOLDER WARM.json|none MS [stay] : a phone whose graphics chip stands still while it makes a shader it has not seen (MS per 20,000 letters). How long the picture stands still in the first minute of play
// WARM.json lists shader texts the phone already knows (from shaders.js). stay = do not drive
const L = require('./lib'),
  fs = require('fs');
(async () => {
  const [, , root, warmf, ms = '400', stay] = process.argv,
    warm = warmf === 'none' ? [] : JSON.parse(fs.readFileSync(warmf)).map(q => q[3]),
    s = await L.serve(root),
    { b, p } = await L.open(true, 'tiny'),
    E = (f, ...a) => p.evaluate(f, ...a),
    w = t => new Promise(r => setTimeout(r, t));
  await p.evaluateOnNewDocument(
    (warm, ms) => {
      const know = new Set(warm);
      window.CS = { free: 0, made: 0, cost: 0, draws: [], gaps: [] };
      const now = () => performance.now(),
        P = GPUDevice.prototype,
        o = P.createShaderModule;
      P.createShaderModule = function (d) {
        if (!know.has(d.code)) {
          know.add(d.code);
          const c = (ms * d.code.length) / 20000;
          {
            const a = Math.max(now(), CS.free);
            CS.free = a + c;
            (CS.iv = CS.iv || []).push([a, a + c]);
          }
          CS.made++;
          CS.cost += c;
        }
        return o.call(this, d);
      };
      const late = q =>
        q.then(
          v =>
            new Promise(r => {
              const go = () => {
                const l = CS.free - now();
                l > 1 ? setTimeout(go, l) : r(v);
              };
              go();
            }),
        );
      const a = P.createRenderPipelineAsync;
      P.createRenderPipelineAsync = function (d) {
        return late(a.call(this, d));
      };
      const Q = GPUQueue.prototype,
        f = Q.onSubmittedWorkDone;
      Q.onSubmittedWorkDone = function () {
        return late(f.call(this)).then(v => {
          CS.draws.push(now());
          return v;
        });
      };
    },
    warm,
    +ms,
  );
  const t0 = Date.now();
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&(!window.Quick||Quick.ready)&&!document.getElementById("play").disabled', {
    timeout: 180000,
    polling: 100,
  });
  const load = (Date.now() - t0) / 1000;
  await E(() => {
    G.Quality.top = G.Quality.min = 0.3;
    G.Quality.set(0.3);
    Calls.soon(1e6);
    Shawn.soon(1e6);
    if (typeof Rain !== 'undefined') Rain.pick('dry');
    CS.draws.length = 0;
    CS.m0 = CS.made;
    CS.c0 = CS.cost;
    CS.t0 = performance.now();
    document.getElementById('play').click();
  });
  await E(() => {
    window.TT = setInterval(() => {
      const e = new PointerEvent('pointermove', { pointerId: 9, pointerType: 'touch', bubbles: true, clientX: 60, clientY: 360 });
      if (!window.QUIET) document.body.dispatchEvent(e);
    }, 700);
  });
  if (stay === 'quiet')
    await E(() => {
      window.QUIET = 1;
    });
  const left = [];
  for (let i = 0; i < 12; i++) {
    if (i === 2 && !stay)
      await E(() => {
        G.inp.gas = 1;
        const e = new PointerEvent('pointerdown', {
          pointerId: 7,
          pointerType: 'touch',
          isPrimary: true,
          bubbles: true,
          clientX: 200,
          clientY: 380,
        });
        document.getElementById('pGas').dispatchEvent(e);
      });
    await w(5000);
    left.push(await E(() => Quick.left + (Quick.pace ? '[' + Quick.pace() + ',' + Quick.hold + ']' : '')));
  }
  const r = await E(() => {
    const d = CS.draws,
      T = CS.t0,
      out = Array(12).fill(0),
      worst = Array(12).fill(0);
    let l = T;
    for (const t of [...d, performance.now()]) {
      const g = t - l,
        i = Math.min(11, Math.floor((l - T) / 5000));
      if (g > 400) out[i] += g;
      worst[i] = Math.max(worst[i], Math.round(g));
      l = t;
    }
    const M = [];
    for (const [a, b] of (CS.iv || []).sort((x, y) => x[0] - y[0])) {
      const m = M[M.length - 1];
      if (m && a <= m[1] + 20) m[1] = Math.max(m[1], b);
      else M.push([a, b]);
    }
    const late = (a, b) => {
      let s = 0,
        n = 0,
        w = 0;
      for (const [x, y] of M) {
        const p = Math.max(x, T + a * 1e3),
          q = Math.min(y, T + b * 1e3);
        if (q > p) {
          n++;
          w = Math.max(w, y - p);
          s += q - p;
        }
      }
      return Math.round(s / (b - a) / 10) + '% of the time, ' + n + ' stops, longest ' + Math.round(w) + ' ms';
    };
    return {
      late: [late(0, 10), late(10, 30), late(30, 60)].join(' | '),
      firstPic: Math.round((d[0] || 0) - T),
      before: CS.m0,
      after: CS.made - CS.m0,
      cost: Math.round(CS.cost - CS.c0),
      frozen: out.map(x => Math.round(x / 50) + '%').join(' '),
      worst: worst.join(' '),
      pics: d.length,
      v: Math.round(G.van.f * 10) / 10,
    };
  });
  console.log('standing still for shaders (first 10 s | to 30 | to 60):', r.late, ' first picture after Drive', r.firstPic, 'ms');
  console.log(
    root.split('/').pop(),
    warmf.split('/').pop(),
    'button after',
    load.toFixed(1),
    's; new shaders before',
    r.before,
    'in play',
    r.after,
    'costing',
    r.cost,
    'ms\n standing still per 5 s:',
    r.frozen,
    '\n longest:',
    r.worst,
    '\n left:',
    left.join(' '),
    'pictures',
    r.pics,
    'speed',
    r.v,
  );
  await b.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 500));
  process.exit(1);
});
