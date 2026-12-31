// perf.js FOLDER gpu|gl SIZE CPU REGION SECS : how it feels to play on a slowed-down phone
// real touches on the page's own buttons, longest standstill, work per frame, shaders made in the way
const L = require('./lib');
(async () => {
  const [, , root, g = 'gpu', size = 'phone', cpu = '5', rid = 'harmony', secs = '40'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(g === 'gpu', size),
    name = root.split('/').pop();
  const c = await p.createCDPSession(),
    E = (f, ...a) => p.evaluate(f, ...a),
    sleep = t => new Promise(r => setTimeout(r, t));
  if (process.env.SAVE !== '0')
    await p.evaluateOnNewDocument(() => {
      try {
        localStorage.setItem(Object.keys(localStorage).find(k => /save|beast\.v|^beast$/.test(k)) || 'x', 'x');
      } catch (e) {}
    });
  await p.evaluateOnNewDocument(() => {
    const N = (window.PF = {
      ev: [],
      lt: [],
      gaps: [],
      mod: 0,
      pipe: 0,
      pipeA: 0,
      pipeMs: 0,
      cps: [],
      tick: 0,
      ren: 0,
      frames: 0,
      drawn: 0,
      gpu: [],
      tex: 0,
      wr: 0,
      wb: 0,
    });
    try {
      new PerformanceObserver(l => {
        for (const e of l.getEntries()) N.lt.push([Math.round(e.startTime), Math.round(e.duration)]);
      }).observe({ entryTypes: ['longtask'] });
    } catch (e) {}
    for (const t of ['pointerdown', 'pointerup', 'click', 'pointercancel'])
      addEventListener(
        t,
        e =>
          N.ev.push([
            t,
            Math.round(e.timeStamp),
            Math.round(performance.now() - e.timeStamp),
            ((e.target.closest && e.target.closest('button,#c')) || e.target).id || e.target.tagName,
            e.pointerId,
          ]),
        true,
      );
    if (window.GPUDevice) {
      const P = GPUDevice.prototype,
        w = (k, f) => {
          const o = P[k];
          P[k] = function (...a) {
            const t = performance.now(),
              r = o.apply(this, a);
            f(performance.now() - t, a);
            return r;
          };
        };
      w('createShaderModule', () => N.mod++);
      w('createRenderPipeline', ms => {
        N.pipe++;
        N.pipeMs += ms;
      });
      w('createRenderPipelineAsync', () => N.pipeA++);
      w('createTexture', () => N.tex++);
      const q = GPUQueue.prototype,
        wb = q.writeBuffer;
      q.writeBuffer = function (...a) {
        N.wr++;
        N.wb += a[4] ?? a[2].byteLength ?? 0;
        return wb.apply(this, a);
      };
      const sb = q.submit;
      let last = 0;
      q.submit = function (...a) {
        const r = sb.apply(this, a);
        return r;
      };
    }
    let last = 0;
    const f = t => {
      const n = performance.now();
      if (last) N.gaps.push([Math.round(n), Math.round(n - last)]);
      last = n;
      requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => {});
  await p.waitForFunction('window.G&&G.ready&&!document.getElementById("play").disabled&&!document.querySelector("#wait")', {
    timeout: 200000,
    polling: 200,
  });
  await sleep(500);
  await E(
    r => {
      if (r) {
        G.Quality.top = G.Quality.min = r;
        G.Quality.set(r);
      }
      Calls.soon(1e6);
      Shawn.soon(1e6);
      const P = Post.render;
      PF.tk0 = 0;
      let q = Sky.r?.backend?.device?.queue;
      Post.render = function (...a) {
        const t = performance.now();
        const d = Post.drawn;
        P.apply(this, a);
        const e = performance.now();
        PF.ren += e - t;
        PF.frames++;
        if (q && Post.drawn !== d) {
          PF.drawn++;
          q.onSubmittedWorkDone().then(() => PF.gpu.push(Math.round(performance.now() - t)));
        }
      }; // time for the rest of the frame
    },
    +(process.env.RATIO || 0.5),
  );
  if (+cpu > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
  const at = async sel =>
    E(q => {
      const e = document.querySelector(q);
      if (!e || e.hidden || !e.offsetParent) return null;
      const r = e.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, sel);
  let down = [];
  const T = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const press = async (sel, hold = 60) => {
    const q = await at(sel);
    if (!q) return 'not there';
    const id = down.length + 1,
      n = [...down, { ...q, id }];
    await T('touchStart', n);
    await sleep(hold);
    await T('touchEnd', down);
    return q;
  };
  // tap and wait for the page to answer; how long from finger down to the change
  const tapTill = async (label, sel, cond, max = 20000) => {
    const t0 = await E(() => {
      PF.t0 = performance.now();
      return PF.t0;
    });
    const n = Date.now();
    const r = await press(sel);
    if (r === 'not there') {
      console.log(label, 'NOT THERE');
      return;
    }
    try {
      await p.waitForFunction(cond, { timeout: max, polling: 'raf' });
      console.log(label.padEnd(26), 'answered in', Math.round(await E(() => performance.now() - PF.t0)), 'ms');
    } catch (e) {
      console.log(label.padEnd(26), 'NO ANSWER in', Date.now() - n, 'ms');
    }
  };
  const win = async label => {
    const o = await E(() => {
      const N = PF,
        g = N.gaps.map(q => q[1]).sort((a, b) => a - b),
        o = {
          frames: N.frames,
          mid: g[g.length >> 1],
          p95: g[Math.floor(g.length * 0.95)],
          longest: g.at(-1),
          over200: g.filter(x => x > 200).length,
          render: +(N.ren / N.frames).toFixed(1),
          drawn: N.drawn,
          gpuMid: N.gpu.slice().sort((a, b) => a - b)[N.gpu.length >> 1],
          shaders: N.mod,
          sync: N.pipe,
          syncMs: Math.round(N.pipeMs),
          bg: N.pipeA,
          tex: N.tex,
          kb: Math.round(N.wb / 1024 / Math.max(1, N.drawn)),
          left: window.Quick?.left,
          ratio: Sky.r?.getPixelRatio?.(),
        };
      N.gaps = [];
      N.gpu = [];
      N.lt = [];
      Object.assign(N, { frames: 0, ren: 0, drawn: 0, mod: 0, pipe: 0, pipeMs: 0, pipeA: 0, tex: 0, wr: 0, wb: 0 });
      return o;
    });
    console.log(name, label.padEnd(10), JSON.stringify(o).replace(/"/g, ''));
  };
  await win('title');
  await tapTill('keep driving', '#play', "G.mode==='play'");
  await tapTill('map at once', '#bMap', "!document.getElementById('menu').hidden");
  await tapTill('close map', '#menu [data-x]', "document.getElementById('menu').hidden");
  await tapTill('boost at once', '#pBoost', "G.inp.boost||PF.ev.some(e=>e[0]==='pointerdown'&&e[3]==='pBoost')");
  await win('first secs');
  if (rid !== 'harmony') {
    await E(r => Ev.api.travel(r), rid);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 100000, polling: 200 }, rid);
    await win('arrive');
  }
  // left thumb on the stick, right thumb on the gas
  const st = await at('#stick'),
    gas = await at('#pGas');
  down = [{ ...st, id: 0 }];
  await T('touchStart', down);
  down = [
    { ...st, id: 0 },
    { ...gas, id: 1 },
  ];
  await T('touchStart', down);
  down[0].x += 14;
  await T('touchMove', down);
  const n = Math.ceil(+secs / 10);
  for (let i = 0; i < n; i++) {
    await sleep(5000);
    if (process.env.WET && i === 0) await E(() => window.Rain && Rain.pick('rain'));
    await sleep(5000);
    await win('drive ' + i * 10 + 's');
  }
  // one thumb still steering, the other taps
  down = [down[0]];
  await T('touchEnd', down);
  await tapTill('boost, steering', '#pBoost', "PF.ev.some(e=>e[0]==='pointerdown'&&e[3]==='pBoost'&&e[1]>PF.t0-50)");
  await tapTill('map, steering', '#bMap', "!document.getElementById('menu').hidden", 4000);
  await E(() => G.closeMenu());
  await E(() => Calls.soon(0));
  await p.waitForFunction("!document.getElementById('call').hidden", { timeout: 20000 }).catch(() => console.log('no call came'));
  await tapTill('ignore, steering', '#caNo', "document.getElementById('call').hidden", 4000);
  down = [];
  await T('touchEnd', []);
  await sleep(300);
  if (await E(() => !document.getElementById('call').hidden))
    await tapTill('ignore, hands free', '#caNo', "document.getElementById('call').hidden", 6000);
  await E(() => {
    const s = Calls.state;
    for (const k in s.D) delete s.D[k];
    Calls.soon(0);
  });
  await p.waitForFunction("!document.getElementById('call').hidden", { timeout: 20000 }).catch(() => console.log('no 2nd call'));
  await tapTill('answer', '#caYes', "!document.getElementById('menu').hidden", 6000);
  if (process.env.EV) console.log(JSON.stringify(await E(() => PF.ev)));
  await b.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 300));
  process.exit(1);
});
