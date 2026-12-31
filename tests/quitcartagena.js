// quitcartagena.js FOLDER [phases] : leaves the trip in the middle of each part by travelling away, and checks a failed place download can be retried
const T0 = Date.now(),
  L = require('./lib');
(async () => {
  const [, , root, PH = 'cruise,party,shot,ski,photo'] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(false, 'phone');
  const w = ms => new Promise(r => setTimeout(r, ms)),
    E = (f, a) => p.evaluate(f, a),
    errs = new Set();
  let bad = 0;
  const ok = (c, m) => {
    console.log(c ? 'ok  ' : 'FAIL', m);
    if (!c) bad++;
  };
  p.on('error', e => console.log('PAGE CRASH', e));
  p.on('framenavigated', f => console.log('nav', f.url().slice(0, 80)));
  p.on('pageerror', e => errs.add(String(e.stack || e).slice(0, 300)));
  let block = true;
  await p.setRequestInterception(true);
  const asked = [];
  p.on('request', r => {
    if (/js\/cartagena/.test(r.url())) {
      asked.push(r.url());
      if (block) return r.abort();
    }
    r.continue();
  });
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&G.folk&&G.crew.shawn&&G.crew.brendan', { timeout: 80000, polling: 200 });
  ok(asked.length === 0, 'not fetched at start');
  const go = async id => {
    await E(i => {
      G.manual = false;
      Ev.api.travel(i);
    }, id);
    await w(1500);
    await p.waitForFunction(() => !Ev.api.busy(), { timeout: 60000, polling: 200 });
  };
  await E(() => {
    const t = document.getElementById('title');
    G.start();
    if (t) t.style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
  });
  await go('cartagena');
  ok(await E(() => G.rid === 'harmony'), 'failed download stays put: ' + (await E(() => document.getElementById('toast').textContent)));
  block = false;
  await go('cartagena');
  ok(await E(() => G.rid === 'cartagena'), 'second try works');
  for (const ph of PH.split(',')) {
    if (await E(() => G.rid !== 'cartagena')) await go('cartagena');
    await E(() => {
      G.manual = true;
      G.placeVan(60, 314, 1.5);
      G.van.vx = G.van.vz = 0;
      G.quick(10);
      document.getElementById('bDo').click();
    });
    const st = () => E(() => G.cayParty.s?.ph);
    for (let i = 0; i < 150 && !(await st()); i++) {
      await E(() => G.quick(3));
      await w(40);
    }
    for (let i = 0; i < 900 && (await st()) !== ph; i++) {
      await E(() => {
        G.quick(4);
        const c = G.cayParty.s;
        if (!c) return;
        if (Ev.api.busy() && c.ph !== 'party') return;
        if (c.ph === 'cruise') {
          G.van.x = 0;
          G.van.z = 100;
          document.getElementById('bDo').click();
        } else if (c.ph === 'party' && !document.getElementById('snB').disabled)
          document.getElementById('snB').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
        else if (c.ph === 'ski')
          for (const m of G.R.moor)
            if (m !== G.R.ours && !c.seen.has(m)) {
              c.seen.add(m);
              c.cheer = 0.05;
            }
      });
      await w(3);
    }
    await E(() => G.quick(12));
    const at = await st();
    await E(() => G.quick(4));
    await E(() => Ev.api.free());
    await go('harmony');
    await E(() => {
      G.manual = true;
      G.quick(20);
    });
    const r = await E(() => ({
      rid: G.rid,
      s: !!G.cayParty.s,
      show: !!Ev.show,
      eye: !!G.eye,
      film: document.getElementById('hud').className,
      snip: document.getElementById('snip').hidden,
      vis: G.crew.sam.mesh.visible,
      foot: !!G.onFoot,
      hull: !!G.hull,
      sea: !!G.seaAt,
      vy: +G.van.y.toFixed(1),
      frame: document.querySelectorAll('.frame').length,
      lock: Weather.lock,
    }));
    ok(
      at === ph &&
        r.rid === 'harmony' &&
        !r.s &&
        !r.show &&
        !r.eye &&
        !/film|busy/.test(r.film) &&
        r.snip &&
        !r.foot &&
        r.vis &&
        r.lock === null &&
        !r.hull &&
        !r.sea,
      ph + ' ' + at + ' ' + JSON.stringify(r),
    );
  }
  console.log('page errors', [...errs].slice(0, 4));
  console.log(bad || errs.size ? 'PROBLEMS' : 'ALL OK');
  await br.close();
  s.close();
})().catch(e => {
  console.log(((Date.now() - T0) / 1000).toFixed(0) + ' s DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
