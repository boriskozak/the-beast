// tour.js FOLDER gpu|gl size : every place in turn, driving in the rain, and that nothing breaks
const L = require('./lib');
(async () => {
  const [, , root, g, size] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(g === 'gpu', size),
    E = (f, a) => p.evaluate(f, a),
    errs = new Set();
  p.on('pageerror', e => errs.add(String(e.stack || e).slice(0, 300)));
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&(!window.Quick||Quick.ready)', { timeout: 120000, polling: 200 });
  await E(() => {
    document.getElementById('title').style.display = 'none';
    G.start();
    Calls.soon(1e6);
    Shawn.soon(1e6);
  });
  const ids = await E(() => Object.keys(REGIONS));
  for (const id of ids) {
    try {
      const t = Date.now();
      if (id !== 'harmony')
        await E(r => {
          Ev.api.travel(r);
        }, id);
      await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 90000, polling: 200 }, id);
      const secs = ((Date.now() - t) / 1000).toFixed(1);
      const r = await E(() => {
        G.manual = true;
        Rain.pick('rain');
        Rain.k = Rain.wet = 1;
        Object.assign(G.inp, { gas: 0.7 });
        G.quick(500);
        G.step(3, 0.016);
        const v = { v: Math.round(Math.abs(G.van?.v || 0)), wet: +Rain.wet.toFixed(1) };
        G.inp.gas = 0;
        G.manual = false;
        return v;
      });
      console.log(g, size, id, secs + ' s', JSON.stringify(r), errs.size ? 'ERRORS ' + [...errs] : 'ok');
    } catch (e) {
      console.log(g, size, id, 'BAD', String(e).slice(0, 160), [...errs].join());
    }
  }
  console.log('tour', g, size, errs.size ? 'BAD' : 'ALL OK');
  process.exit();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 300));
  process.exit(1);
});
