// rockville.js FOLDER gpu|gl size OUTPREFIX : climbs on the van, walks, sits, gets down, then plays the Rockville stop start to finish and photographs each scene
const L = require('./lib');
(async () => {
  const [, , root, g, size, O] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(g === 'gpu', size);
  const w = ms => new Promise(r => setTimeout(r, ms)),
    E = (f, a) => p.evaluate(f, a),
    errs = new Set(),
    T0 = Date.now();
  let bad = 0;
  const ok = (c, t) => {
    if (!c) bad++;
    console.log(c ? 'ok ' : 'BAD', t);
  };
  p.on('pageerror', e => errs.add(String(e.stack || e).slice(0, 300)));
  const shot = async n => {
    if (!O) return;
    for (let i = 0; i < (g === 'gpu' ? 3 : 1); i++) {
      await E(() => {
        G.step(1, 1 / 500);
      });
      await w(g === 'gpu' ? 400 : 100);
    }
    await E(() => window.SHOW && SHOW());
    await p.screenshot({ path: `${O}_${n}.png` });
    await E(() => document.getElementById('shot')?.remove());
  };
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&G.folk&&G.crew.shawn&&G.crew.brendan', { timeout: 80000, polling: 200 });
  await E(() => {
    const t = document.getElementById('title');
    G.start();
    if (t) t.style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    Ev.api.travel('rockville');
  });
  await p.waitForFunction(() => G.rid === 'rockville' && !Ev.api.busy(), { timeout: 60000, polling: 200 });
  const txt = i =>
      E(i => {
        const e = document.getElementById(i);
        return e.hidden ? null : e.textContent;
      }, i),
    click = i => E(i => document.getElementById(i).click(), i),
    run = n => E(n => G.quick(n), n);
  // the roof, out on the street
  await E(() => {
    G.manual = true;
    G.placeVan(-150, -250, 1.5);
    G.van.vx = G.van.vz = 0;
    G.quick(20);
    G.inOut();
    G.quick(12);
  });
  await p.waitForFunction(() => G.top, { timeout: 20000, polling: 200 });
  await run(6);
  ok((await txt('bNext')) === 'Climb on Beast', 'climb button: ' + (await txt('bNext')));
  await shot('r0');
  await click('bNext');
  await run(40);
  await shot('r1');
  await run(120);
  ok(await E(() => G.roof?.ph === 'on' && G.foot.y > G.van.y + 2.6), 'on the roof');
  ok(
    (await txt('bOut')) === 'Climb down' &&
      (await txt('bNext')) === 'Sit down' &&
      (await txt('bIn')) !== null &&
      (await txt('bCook')) === null &&
      (await txt('bGear')) === null,
    'buttons: ' + [await txt('bOut'), await txt('bNext'), await txt('bIn'), await txt('bCook'), await txt('bGear')].join('/'),
  );
  await shot('r2');
  await E(() => {
    G.inp.y = -1;
    G.quick(200);
    G.inp.y = 0;
    G.inp.x = 1;
    G.quick(120);
    G.inp.x = 0;
    G.quick(20);
  });
  ok(await E(() => G.roof && G.foot.y > G.van.y + 2.6), 'cannot walk off the edge');
  await click('bNext');
  await run(40);
  ok(await E(() => G.roof.sit === 1), 'sits');
  await shot('r3');
  await click('bNext');
  await run(20);
  ok(await E(() => !G.roof.sit), 'stands up');
  await E(() => G.roof && Ev.api.who?.('jonny'));
  await run(30);
  ok(
    await E(() => !!G.crew[G.save.who].g.visible),
    'still visible after switching: ' + (await E(() => G.save.who + ' roof ' + !!G.roof + ' foot ' + G.onFoot)),
  );
  if (await E(() => !!G.roof)) {
    await click('bOut');
    await run(150);
    ok(await E(() => !G.roof && G.onFoot && Math.abs(G.foot.y - G.R.h(G.foot.x, G.foot.z)) < 0.3), 'back on the ground');
  }
  await shot('r4');
  // inside from the roof, and back out
  await E(() => {
    const V = G.van;
    if (!G.onFoot) {
      G.inOut();
      G.quick(12);
    }
    G.foot.x = V.x + 2.4;
    G.foot.z = V.z;
    G.quick(4);
  });
  await click('bNext');
  await run(160);
  ok(await E(() => G.roof?.ph === 'on'), 'up again');
  await click('bIn');
  for (let i = 0; i < 140 && !(await E(() => G.inside && !Ev.api.busy())); i++) {
    await run(4);
    await w(60);
  }
  await run(2);
  ok(
    await E(() => G.inside && !G.roof),
    'inside from the roof ' +
      (await E(() =>
        JSON.stringify({
          roof: !!G.roof,
          ins: G.inside,
          foot: G.onFoot,
          busy: Ev.api.busy(),
          bi: bIn.hidden ? null : bIn.textContent,
          v: [G.van.vx, G.van.vz, G.van.air],
        }),
      )),
  );
  await run(20);
  await click('bIn');
  for (let i = 0; i < 140 && (await E(() => G.inside || Ev.api.busy())); i++) {
    await run(4);
    await w(60);
  }
  await run(10);
  ok(await E(() => !G.inside && !G.roof), 'out again, foot ' + (await E(() => G.onFoot)));
  // the stop itself
  await E(() => {
    if (G.onFoot) G.inOut();
    G.quick(30);
    G.placeVan(38, 62, -1.6);
    G.van.vx = G.van.vz = 0;
    G.quick(20);
  });
  ok((await txt('bDo')) === 'Roof coffee', 'button in the drive: ' + (await txt('bDo')));
  await shot('0drive');
  const D = () =>
    E(() => ({
      sn: document.getElementById('snB').textContent,
      ss: document.getElementById('snS').textContent,
      sh: document.getElementById('snip').hidden,
      ph: G.brew?.s?.ph,
      shot: G.brew?.s?.shot,
      t: G.brew?.s?.t,
    }));
  await click('bDo');
  for (let i = 0; i < 60 && (await D()).ph !== 'climb'; i++) {
    await run(2);
    await w(60);
  }
  await run(70);
  await shot('1climb');
  for (let i = 0; i < 60 && (await D()).ph !== 'sit'; i++) await run(6);
  ok((await D()).ph === 'sit', 'sitting');
  await w(900);
  await run(20);
  await shot('2sit');
  const press = () =>
    E(() => document.getElementById('snB').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  const at = [[1.6], [4.4], [2, 5.2], [4.6]];
  let d;
  for (let k = 0; k < 5; k++) {
    await press();
    await run(70);
    if (k === 0 || k === 2) await shot('3sip' + k);
    if (k === 4) break;
    for (let i = 0; i < 60 && (await D()).ph !== 'shot'; i++) await run(4);
    d = await D();
    ok(d.ph === 'shot' && d.shot === k, 'scene ' + (k + 1));
    for (const t of at[k]) {
      for (let i = 0; i < 120 && (await D()).t < t; i++) await run(4);
      await shot('4scene' + (k + 1) + (t === 5.2 ? 'b' : ''));
    }
    for (let i = 0; i < 90 && (await D()).ph === 'shot'; i++) await run(6);
    ok((await D()).ph === 'sit', 'back: ' + (await D()).ss);
  }
  for (let i = 0; i < 90 && (await D()).sn !== 'Stay a minute'; i++) await run(6);
  console.log('   ', (await D()).ss);
  await shot('5empty');
  await press();
  await run(200);
  await shot('6end');
  for (let i = 0; i < 120 && (await D()).ph; i++) {
    await run(6);
    await w(50);
  }
  await w(900);
  await run(60);
  ok(
    await E(
      () =>
        !Ev.show &&
        !G.eye &&
        !Ev.api.busy() &&
        !document.getElementById('hud').classList.contains('film') &&
        document.getElementById('snB').textContent === 'Snip',
    ),
    'everything put back',
  );
  console.log('   did', await E(() => JSON.stringify(G.save.did)), await E(() => G.save.money));
  await shot('7after');
  await E(() => {
    G.manual = false;
    Ev.api.travel('harmony');
  });
  await p.waitForFunction(() => G.rid === 'harmony' && !Ev.api.busy(), { timeout: 60000, polling: 200 });
  ok(await E(() => Weather.lock === null), 'weather let go');
  console.log('page errors', [...errs].slice(0, 4), ((Date.now() - T0) / 1000).toFixed(0) + ' s');
  console.log(bad || errs.size ? 'PROBLEMS' : 'ALL OK');
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
