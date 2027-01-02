// falls.js FOLDER : awkward things people do at the falls, without drawing
const L = require('./lib');
(async () => {
  const root = process.argv[2],
    s = await L.serve(root),
    { b: br, p } = await L.open(false, 'tiny');
  const E = (f, a) => p.evaluate(f, a),
    errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready', { timeout: 50000, polling: 200 });
  await E(() => {
    G.start();
    Calls.soon(1e6);
    Shawn.soon(1e6);
    G.travel('lagoon');
  });
  await p.waitForFunction(() => G.rid === 'lagoon' && !Ev.api.busy(), { timeout: 80000, polling: 200 });
  const run = (n, o) =>
    E(
      ([n, o]) => {
        G.manual = true;
        G.placeVan(...o.at);
        const V = G.van,
          out = [];
        let wetT = 0,
          mx = 0;
        for (let i = 0; i < 60 * o.secs; i++) {
          const q = o.in || {};
          G.inp.x = q.x || 0;
          G.inp.gas = q.gas || 0;
          G.inp.brake = q.brake || 0;
          G.inp.boost = q.boost || 0;
          G.quick(1);
          if (V.wet > 0.2) wetT++;
          mx = Math.max(mx, Math.abs(V.pitch || 0));
          if (i % 120 === 0) out.push([V.x, V.y, V.z, V.f || 0].map(v => +v.toFixed(1)).join(' '));
        }
        G.inp.x = G.inp.gas = G.inp.brake = 0;
        return n + ' wet ' + (wetT / 60).toFixed(1) + 's pitch ' + mx.toFixed(2) + ' | ' + out.join(' | ');
      },
      [n, o],
    );
  const q = -Math.PI / 2;
  console.log(await run('crawl over', { at: [119, 0, q], in: { gas: 0.25 }, secs: 24 }));
  console.log(await run('full over', { at: [135, 1, q], in: { gas: 1 }, secs: 22 }));
  console.log(await run('backwards over', { at: [122, 0, -q], in: { brake: 1 }, secs: 18 }));
  console.log(await run('back off the rocks', { at: [113.7, 11.8, q], in: { brake: 1 }, secs: 10 }));
  console.log(await run('back off the corner', { at: [112.1, 15.8, q], in: { brake: 1 }, secs: 10 }));
  console.log(await run('back out of the ribs', { at: [20.5, 9, -1.9], in: { brake: 1 }, secs: 8 }));
  console.log(await run('back off the sea rocks', { at: [-0.7, -71, Math.PI], in: { brake: 1 }, secs: 8 }));
  console.log('errs', errs);
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
