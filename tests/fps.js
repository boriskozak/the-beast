// fps.js FOLDER gpu|gl size REGION : average time to think and draw one frame while driving, software drawing, compare folders only
const L = require('./lib');
(async () => {
  const [, , root, g, size, rid] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(g === 'gpu', size),
    E = (f, a) => p.evaluate(f, a);
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&(!window.Quick||Quick.ready)', { timeout: 90000, polling: 200 });
  await E(() => {
    G.start();
    const t = document.getElementById('title');
    if (t) t.style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    if (window.Rain) Rain.pick('dry');
  });
  await E(r => {
    if (r !== 'harmony') Ev.api.travel(r);
  }, rid);
  await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 60000, polling: 200 }, rid);
  await E(() => {
    if (window.Quick) Quick.hold++;
  });
  try {
    await p.waitForFunction(() => !window.Quick || Quick.left < 40, { timeout: 60000, polling: 300 });
  } catch (e) {}
  console.log(
    root.split('/').pop(),
    g,
    size,
    rid,
    await E(async () => {
      G.inp.gas = 1;
      const o = [];
      let l = performance.now();
      for (let i = 0; i < 60; i++) {
        await new Promise(r => requestAnimationFrame(r));
        const n = performance.now();
        if (i > 10) o.push(n - l);
        l = n;
      }
      o.sort((a, b) => a - b);
      return { mid: o[o.length >> 1].toFixed(0), slow: o[Math.floor(o.length * 0.9)].toFixed(0) };
    }),
  );
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 300));
  process.exit(1);
});
