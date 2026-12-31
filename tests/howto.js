// howto.js FOLDER gl|gpu size : how-to while loading, Skip, Drive, the stick lights up, steering puts it away for good
const { serve, open } = require('./lib.js');
const [, , dir, g = 'gl', size = 'phone'] = process.argv,
  T = `[how ${g} ${size}]`;
(async () => {
  const s = await serve(dir),
    { b, p } = await open(g === 'gpu', size);
  p.on('pageerror', e => console.log(T, 'PAGE', String(e).slice(0, 200)));
  const ok = (n, v) => console.log(T, v ? 'ok ' : 'BAD', n);
  const url = `http://localhost:${s.address().port}/`;
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('#how', { timeout: 20000 });
  await p.screenshot({ path: require('./lib').out(`how_load_${g}_${size}.png`) });
  const W = await p.evaluate(() => [innerWidth, innerHeight]);
  const over = () =>
    p.evaluate(() => {
      const v = ['#logo h1', '#how', '#wait', '#play', '#why', '#swap', '#netGo']
          .map(q => [q, document.querySelector(q)])
          .filter(q => q[1] && q[1].getBoundingClientRect().width && getComputedStyle(q[1]).display !== 'none')
          .map(([q, e]) => [q, e.getBoundingClientRect()]),
        o = [];
      v.forEach(([a, r], i) => {
        if (r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1)
          o.push(a + ' off ' + Math.round(r.top) + '..' + Math.round(r.bottom));
        v.slice(i + 1).forEach(([c, q]) => {
          const y = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top),
            x = Math.min(r.right, q.right) - Math.max(r.left, q.left);
          if (x > 2 && y > 3) o.push(a + c + Math.round(y));
        });
      });
      return o;
    });
  console.log(T, 'loading overlaps', JSON.stringify(await over()));
  await p.waitForFunction("window.G&&G.ready&&!document.getElementById('play').disabled", { timeout: 50000 });
  const sizes = [
    [360, 640],
    [390, 664],
    [440, 820],
    [667, 331],
    [844, 390],
    [768, 1024],
    [1180, 820],
  ];
  for (const [w, h] of sizes) {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await new Promise(r => setTimeout(r, 150));
    const o = await over();
    if (o.length) console.log(T, 'BAD ready', w + 'x' + h, JSON.stringify(o));
    if (w === 360 || w === 667) await p.screenshot({ path: require('./lib').out(`how_ready_${g}_${w}.png`) });
  }
  await p.setViewport({ width: W[0], height: W[1], deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await p.evaluate(() => {
    G.manual = true;
    document.getElementById('play').click();
  });
  await new Promise(r => setTimeout(r, 700));
  const tip = () => p.evaluate(() => document.getElementById('stick').classList.contains('tip'));
  const run = (n, f) =>
    p.evaluate(
      (n, f) => {
        Object.assign(G.inp, f || {});
        G.quick(n);
      },
      n,
      f,
    );
  await run(60);
  ok('quiet while parked', !(await tip()));
  await run(60, { gas: 1 });
  ok('quiet for the first 2 s of driving', !(await tip()));
  await run(80, { gas: 1 });
  ok('lights up when nobody steers', await tip());
  await p.evaluate(() => (G.inp.gas = 0));
  for (const [w, h] of sizes) {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await new Promise(r => setTimeout(r, 120));
    const o = await p.evaluate(() => {
      const b = document.querySelector('#stick em').getBoundingClientRect(),
        o = [];
      if (b.left < 0 || b.top < 0) o.push('off');
      for (const q of document.querySelectorAll('#mini,#fbar,#obj,#toast.on,#ctx button,#ped button,#mph,#ev')) {
        const c = q.getBoundingClientRect();
        if (!c.width || getComputedStyle(q).display === 'none') continue;
        const x = Math.min(b.right, c.right) - Math.max(b.left, c.left),
          y = Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top);
        if (x > 2 && y > 2) o.push(q.id + Math.round(x) + 'x' + Math.round(y));
      }
      return o;
    });
    if (o.length) console.log(T, 'BAD tip', w + 'x' + h, o.join());
  }
  await p.setViewport({ width: W[0], height: W[1], deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await new Promise(r => setTimeout(r, 150));
  if (g === 'gl') {
    await p.evaluate(() => G.step(1));
  }
  await p.screenshot({ path: require('./lib').out(`how_tip_${g}_${size}.png`) });
  // a real thumb on the stick
  const thumb = (t, x, y) =>
    p.evaluate(
      (t, x, y) =>
        document
          .getElementById('c')
          .dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true })),
      t,
      x,
      y,
    );
  const c = await p.evaluate(() => {
    const r = document.getElementById('stick').getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  await thumb('pointerdown', ...c);
  await thumb('pointermove', c[0] + 40, c[1]);
  await run(3, { gas: 1 });
  ok('goes away on the first touch', !(await tip()));
  await run(10, { gas: 1 });
  await thumb('pointerup', ...c);
  await run(130, { gas: 1 });
  ok('comes back if it was only a tap', await tip());
  await thumb('pointerdown', ...c);
  await thumb('pointermove', c[0] - 40, c[1]);
  await run(45, { gas: 1 });
  await thumb('pointerup', ...c);
  await run(200, { gas: 1 });
  ok('gone for good once steered', !(await tip()));
  // dragging the view instead, on foot
  await p.evaluate(() => {
    G.inp.gas = 0;
    G.van.vx = G.van.vz = 0;
    G.quick(5);
    G.inOut();
    G.quick(40);
  });
  ok('on foot', await p.evaluate(() => G.onFoot));
  await thumb('pointerdown', 300, 200);
  for (let i = 0; i < 5; i++) await thumb('pointermove', 300 - i * 40, 200);
  await run(3);
  ok('lights up when the view is dragged on foot', await tip());
  console.log(T, 'says', await p.evaluate(() => document.querySelector('#stick em').textContent));
  await thumb('pointerup', 100, 200);
  await p.evaluate(() => {
    G.mapMenu();
  });
  ok('in the map menu', await p.evaluate(() => document.querySelectorAll('#menu .how li').length === 4));
  await p.goto(url);
  await p.waitForSelector('#wait');
  ok('no driving card next time', await p.evaluate(() => document.getElementById('how')?.dataset.page !== 'drive'));
  console.log(T, 'done');
  await b.close();
  process.exit();
})().catch(e => {
  console.log(T, 'FAIL', String(e.stack || e).slice(0, 400));
  process.exit(1);
});
