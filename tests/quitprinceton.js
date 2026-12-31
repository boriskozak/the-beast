// quitprinceton.js FOLDER : leaves the Princeton stop in the middle of each scene by travelling away, and checks a failed place download can be retried
const L = require('./lib');
(async () => {
  const [, , root, PH = 'walk,suit,run,photo'] = process.argv,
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
    if (/js\/princeton/.test(r.url())) {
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
  await go('princeton');
  ok(await E(() => G.rid === 'harmony'), 'failed download stays put: ' + (await E(() => document.getElementById('toast').textContent)));
  block = false;
  await go('princeton');
  ok(await E(() => G.rid === 'princeton'), 'second try works');
  for (const ph of PH.split(',')) {
    if (await E(() => G.rid !== 'princeton')) await go('princeton');
    await E(() => {
      G.manual = true;
      G.placeVan(31, 132, 2.9);
      G.van.vx = G.van.vz = 0;
      G.quick(10);
      G.evening.stumble();
    });
    const till = async q => {
      for (let i = 0; i < 150; i++) {
        if (await E(q => G.evening.s?.ph === q, q)) return 1;
        await E(() => G.quick(3));
        await w(40);
      }
      return 0;
    };
    console.log('till walk', await till('walk'));
    if (ph !== 'walk') {
      await E(() => G.evening.inside());
      console.log('till suit', await till('suit'));
      if (ph !== 'suit') {
        for (let i = 0; i < 500 && (await E(() => G.evening.s.ph === 'suit')); i++) {
          await E(() => {
            G.quick(4);
            const t = G.evening.t;
            if (t && !(t.hold > 0))
              document.getElementById('snB').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
          });
          await w(5);
        }
        await till(ph);
      }
    }
    const at = await E(() => G.evening.s?.ph);
    await E(() => G.quick(15));
    if (ph !== 'walk') await E(() => Ev.api.free());
    else await w(1500);
    await go('harmony');
    await E(() => {
      G.manual = true;
      G.quick(20);
    });
    const r = await E(() => ({
      rid: G.rid,
      s: !!G.evening.s,
      show: !!Ev.show,
      eye: !!G.eye,
      film: document.getElementById('hud').className,
      snip: document.getElementById('snip').hidden,
      kit: G.crew.shawn.torso.children.length,
      foot: !!G.onFoot,
      frame: document.querySelectorAll('.frame').length,
      snow: window.Snow?.o?.visible,
    }));
    ok(
      at === ph && r.rid === 'harmony' && !r.s && !r.show && !r.eye && !/film|busy/.test(r.film) && r.snip && !r.foot,
      ph + ' ' + JSON.stringify(r),
    );
  }
  console.log('page errors', [...errs].slice(0, 4));
  console.log(bad || errs.size ? 'PROBLEMS' : 'ALL OK');
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
