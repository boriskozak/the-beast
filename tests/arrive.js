// arrive.js FOLDER REGION [cpu slowdown] : every long stop from tapping a place on the map until 14 s after you can drive, in real time
const L = require('./lib');
(async () => {
  const [, , root, rid = 'louisville', slow = '3'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(true, 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a);
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&Quick.ready', { timeout: 120000, polling: 200 });
  await E(() => {
    G.Quality.top = G.Quality.min = 0.08;
    G.Quality.watch = () => {};
    G.Quality.set(0.08);
    G.start();
    document.getElementById('title').style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    Rain.pick('rain');
  });
  await new Promise(r => setTimeout(r, 6000));
  const c = await p.createCDPSession();
  await c.send('Emulation.setCPUThrottlingRate', { rate: +slow });
  await E(r => {
    const t0 = performance.now();
    window.LT = [];
    window.BU = null;
    const st = () =>
      `b${Ev.api.busy() ? 1 : 0} ${G.rid.slice(0, 4)} left${Quick.left}${Quick.all ? ' all' : ''} sh${window.BeastGPU.made.shaders}`;
    const S = new Map();
    new PerformanceObserver(l => {
      for (const e of l.getEntries()) LT.push([Math.round(e.startTime - t0), Math.round(e.duration), window.STN]);
    }).observe({ entryTypes: ['longtask'] });
    setInterval(() => {
      window.STN = st();
      if (!Ev.api.busy() && G.rid === r && !window.BU) window.BU = Math.round(performance.now() - t0);
      if (Quick.all && G.rid === r && !window.QA) window.QA = Math.round(performance.now() - t0);
    }, 40);
    Ev.api.travel(r);
  }, rid);
  await p.waitForFunction('window.BU', { timeout: 80000, polling: 100 });
  await new Promise(r => setTimeout(r, 14000));
  const o = await E(() => ({ drive: BU, all: window.QA || 0, left: Quick.left, lt: LT }));
  const after = o.lt.filter(x => x[0] + x[1] > o.drive);
  console.log(
    root.split('/').pop(),
    rid,
    'can drive at',
    o.drive,
    'all looks at',
    o.all,
    'still left',
    o.left,
    '| while the screen covers it: longest',
    Math.max(0, ...o.lt.filter(x => x[0] + x[1] <= o.drive).map(x => x[1])),
    '| after: count',
    after.length,
    'sum',
    after.reduce((a, x) => a + x[1], 0),
    'longest',
    Math.max(0, ...after.map(x => x[1])),
  );
  console.log(
    o.lt
      .filter(x => x[1] > 140)
      .map(x => `${x[0] - o.drive}:${x[1]} (${x[2]})`)
      .join('\n'),
  );
  process.exit();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
