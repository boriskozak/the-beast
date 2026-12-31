// rainlogic.js FOLDER : roads go back to dry, leaving a place while it rains, the menu buttons, a race stays dry, thunder
const L = require('./lib');
(async () => {
  const root = process.argv[2],
    s = await L.serve(root),
    { b: br, p } = await L.open(false, 'tiny'),
    E = (f, a) => p.evaluate(f, a),
    errs = new Set();
  p.on('pageerror', e => errs.add(String(e).slice(0, 300)));
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready', { timeout: 60000, polling: 200 });
  await E(() => {
    document.getElementById('title').style.display = 'none';
    G.start();
    Calls.soon(1e6);
    Shawn.soon(1e6);
  });
  const snap = () =>
    E(() => {
      const o = {};
      G.R.g.traverse(m => {
        for (const x of [].concat(m.material || []))
          if (x.color) o[x.uuid] = [x.roughness, x.envMapIntensity, x.normalScale?.x, x.color.getHex()].join();
      });
      return o;
    });
  await E(() => {
    G.manual = true;
    Rain.pick('dry');
    G.quick(30);
  });
  const a = await snap();
  console.log(
    'wet',
    await E(() => {
      Rain.pick('rain');
      let n = 0;
      while (Rain.wet < 0.95 && n < 9000) {
        G.quick(30);
        n += 30;
      }
      const m = Rain.mats.size;
      return JSON.stringify({ secs: n / 60, k: Rain.k.toFixed(2), mats: m, coat: Weather.k, vis: Rain.drops.visible });
    }),
  );
  const wet = await snap();
  console.log('mats changed when wet', Object.keys(a).filter(k => wet[k] && a[k] !== wet[k]).length);
  await E(() => {
    for (let i = 0; i < 8; i++) {
      Rain.odds;
      try {
        Rain.thunder(1);
      } catch (e) {
        throw e;
      }
    }
    Rain.bolt = 0;
    G.quick(300);
  });
  console.log(
    'dry',
    await E(() => {
      Rain.pick('dry');
      let n = 0;
      while ((Rain.wet > 0 || Rain.k > 0) && n < 20000) {
        G.quick(30);
        n += 30;
      }
      G.quick(60);
      return JSON.stringify({
        secs: n / 60,
        k: Rain.k,
        wet: Rain.wet,
        vis: Rain.drops.visible,
        shine: Rain.shine?.visible,
        umb: Rain.umb?.visible,
        flash: Rain.flash,
      });
    }),
  );
  const c = await snap(),
    bad = Object.keys(a).filter(k => c[k] && a[k] !== c[k]);
  console.log(
    'not back to dry',
    bad.length,
    bad.slice(0, 3).map(k => a[k] + ' -> ' + c[k]),
  );
  await E(() => {
    Rain.pick('rain');
    G.quick(600);
  });
  for (const r of ['louisville', 'harmony']) {
    await E(r => Ev.api.travel(r), r);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 40000, polling: 200 }, r);
    await E(() => G.quick(200));
    console.log(r, await E(() => JSON.stringify({ k: Rain.k, wet: Rain.wet, mats: Rain.mats && Rain.mats.size })));
  }
  console.log(
    'menu',
    await E(() => {
      const b = [...document.querySelectorAll('button')].find(x => x.id === 'bMap' || /map/i.test(x.getAttribute('aria-label') || ''));
      b?.click();
      const k = [...document.querySelectorAll('[data-sky]')];
      const r = k.map(x => x.textContent.trim());
      k[1]?.click();
      const m = Rain.mode;
      const k2 = [...document.querySelectorAll('[data-sky]')];
      k2[0]?.click();
      return JSON.stringify({ b: !!b, r, m, now: Rain.mode });
    }),
  );
  await E(() => Ev.api.closeMenu?.());
  console.log(
    'auto race',
    await E(() => {
      Rain.pick('auto');
      Rain.k = 0;
      Rain.wet = 0;
      const Ra = Math.random;
      return JSON.stringify({ on: Rain.on, mode: Rain.mode, save: Object.keys(Ev.api.save).filter(k => /sky|rain/i.test(k)) });
    }),
  );
  console.log('errors', [...errs]);
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 600));
  process.exit(1);
});
