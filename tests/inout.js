// inout.js FOLDER gl|gpu [PLACE,PLACE] : into the jungle and out again; map in every place visited, weather, snow and river sound as they should be
const L = require('./lib');
(async () => {
  const [, , root, g] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(g === 'gpu', 'tiny'),
    E = (f, ...a) => p.evaluate(f, ...a),
    Z = t => new Promise(r => setTimeout(r, t)),
    er = new Set();
  p.on('pageerror', e => er.add(String(e).slice(0, 200)));
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&!document.getElementById("play").disabled', {
    timeout: 80000,
    polling: 200,
  });
  await E(() => {
    Calls.soon(1e6);
    Shawn.soon(1e6);
    G.start();
  });
  await Z(600);
  const look = () =>
    E(() => {
      const m = document.getElementById('menu');
      document.getElementById('bMap').click();
      const ok = !m.hidden;
      G.closeMenu();
      let sn = 0,
        off = 0;
      Ev.api.beast.body.traverse(o => {
        if (o.userData.sn) {
          sn++;
          if (!o.visible) off++;
        }
      });
      return JSON.stringify({
        rid: G.rid,
        map: ok,
        lock: Weather.lock,
        k: +Weather.k.toFixed(2),
        snow: Snow.o?.visible,
        storm: window.STORM?.po?.visible,
        sn,
        off,
        n: Object.keys(G.regions || {}).length,
      });
    });
  console.log(await look());
  for (const r of (process.argv[4] || 'jungle,harmony,cartagena,jungle').split(',')) {
    await E(r => Ev.api.travel(r), r);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 80000, polling: 100 }, r);
    await Z(900);
    console.log(await look());
  }
  console.log('errors', [...er].join(' | ') || 'none');
  await b.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 300));
  process.exit(1);
});
