// thinkcost.js FOLDER REGION : time the game's own thinking takes per frame (no drawing), while driving
const L = require('./lib');
(async () => {
  const [, , root, rid] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(false, 'tiny'),
    E = (f, a) => p.evaluate(f, a);
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready', { timeout: 60000, polling: 200 });
  await E(() => {
    G.start();
    Calls.soon(1e6);
    Shawn.soon(1e6);
  });
  await E(r => {
    if (r !== 'harmony') Ev.api.travel(r);
  }, rid);
  await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 60000, polling: 200 }, rid);
  console.log(
    root,
    rid,
    await E(() => {
      G.manual = true;
      if (window.Rain) {
        Rain.pick('rain');
        Rain.k = Rain.wet = 1;
      }
      G.quick(400);
      const o = [];
      for (let k = 0; k < 5; k++) {
        const t = performance.now();
        G.quick(400);
        o.push((performance.now() - t) / 400);
      }
      return o.sort((a, b) => a - b)[2].toFixed(3) + ' ms a frame';
    }),
  );
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 300));
  process.exit(1);
});
