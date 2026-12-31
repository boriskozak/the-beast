// princeton.js FOLDER gpu|gl size OUTPREFIX [good|bad] : plays the Princeton mission start to finish and photographs each scene
const L = require('./lib');
(async () => {
  const [, , root, g, size, O, HOW = 'good'] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(g === 'gpu', size);
  const w = ms => new Promise(r => setTimeout(r, ms)),
    E = (f, a) => p.evaluate(f, a),
    errs = new Set(),
    T0 = Date.now();
  let bad = 0;
  const ok = (c, m) => {
    console.log(c ? 'ok  ' : 'FAIL', m);
    if (!c) bad++;
  };
  p.on('pageerror', e => errs.add(String(e.stack || e).slice(0, 300)));
  const shot = async n => {
    for (let i = 0; i < (g === 'gpu' ? 3 : 1); i++) {
      await E(() => {
        const m = G.evening?.s;
        G.step(1, 1 / 500);
      });
      await w(g === 'gpu' ? 500 : 120);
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
    Ev.api.travel('princeton');
  });
  await p.waitForFunction(() => G.rid === 'princeton' && !Ev.api.busy(), { timeout: 60000, polling: 200 });
  await E(() => {
    G.manual = true;
    G.placeVan(31, 132, 2.9);
    G.van.vx = G.van.vz = 0;
    G.quick(10);
  });
  ok(
    await E(() => document.getElementById('bDo').textContent === 'Find the locker room' && !document.getElementById('bDo').hidden),
    'button shows when parked',
  );
  await shot('0park');
  const until = async (ph, n = 60) => {
    for (let i = 0; i < n; i++) {
      if (await E(q => G.evening.s?.ph === q, ph)) return true;
      await E(() => G.quick(2));
      await w(60);
    }
    return false;
  };
  await E(() => document.getElementById('bDo').click());
  ok(await until('walk'), 'walk starts');
  await E(() => G.quick(40));
  // steer by hand toward the door
  let steps = 0;
  while (steps < 90 && (await E(() => G.evening.s?.ph === 'walk'))) {
    await E(() => {
      const F = G.foot,
        a = Math.atan2(77.4 - F.x, 118 - F.z) - G.cam.a;
      G.inp.x = -Math.sin(a);
      G.inp.y = -Math.cos(a);
      G.quick(10);
    });
    steps++;
    if (steps === 6) {
      await E(() => {
        G.inp.x = G.inp.y = 0;
      });
      await shot('1walk');
    }
  }
  await E(() => {
    G.inp.x = G.inp.y = 0;
  });
  ok(steps < 90, 'walked to the door in ' + (steps / 3).toFixed(0) + ' s');
  ok(await until('suit'), 'locker room');
  await E(() => G.quick(30));
  await shot('2room');
  for (let k = 0; k < 4; k++) {
    let hit = false;
    for (let i = 0; i < 400 && !hit; i++)
      hit = await E(
        ([k, h]) => {
          G.quick(1);
          const t = G.evening.t;
          if (!t || t.i !== k || t.hold > 0) return false;
          const d = Math.abs(t.pos - t.at);
          if (h === 'good' ? d < 3 : d > t.w / 2 + 6) {
            document.getElementById('snB').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
            return true;
          }
          return false;
        },
        [k, HOW],
      );
    if (!hit) ok(false, 'part ' + k);
    await E(() => G.quick(24));
    await shot('3part' + k);
  }
  ok(await E(h => G.evening.s.on.every(o => o.ok === (h === 'good')), HOW), 'four parts ' + HOW);
  ok(await until('run', 160), 'run');
  await E(() => G.quick(75));
  await shot('4run');
  for (let i = 0; i < 60 && !(await E(() => G.evening.s?.spike)); i++) await E(() => G.quick(5));
  await E(() => G.quick(25));
  await shot('5score');
  ok(await until('photo', 120), 'photo');
  await E(() => G.quick(40));
  await shot('6line');
  await E(() => G.quick(60));
  await w(1000);
  await shot('7photo');
  ok(await until('morning', 160), 'morning');
  for (let i = 0; i < 12; i++) {
    await E(() => G.quick(3));
    await w(60);
  }
  await shot('8morning');
  for (let i = 0; i < 120 && (await E(() => !!G.evening.s)); i++) {
    await E(() => G.quick(3));
    await w(40);
  }
  await w(900);
  await E(() => G.quick(40));
  ok(
    await E(() => (!Ev.show && !G.eye && !G.onFoot && !Ev.api.busy() && G.crew.shawn.g.visible === true) || (!Ev.show && !G.eye)),
    'everything put back',
  );
  const m = await E(() => ({
    did: G.save?.did || Ev.api.save.did,
    cash: Ev.api.save.cash,
    torso: G.crew.shawn.torso.children.length,
    shells: G.crew.shawn.g.children.length,
    hud: document.getElementById('hud').className,
  }));
  console.log(JSON.stringify(m));
  ok(m.did.length >= 1, 'mission counted');
  await shot('9after');
  console.log('page errors', [...errs].slice(0, 4), ((Date.now() - T0) / 1000).toFixed(0) + ' s');
  console.log(bad || errs.size ? 'PROBLEMS' : 'ALL OK');
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
