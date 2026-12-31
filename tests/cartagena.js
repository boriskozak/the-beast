// cartagena.js FOLDER gpu|gl size OUTPREFIX [a|b|c] : a = the boat trip out, b = the second half, c = free ride and the way back. No letter = everything
const L = require('./lib');
(async () => {
  const [, , root, g, size, O, PART = 'abc'] = process.argv,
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
    if (!O || O === '-') return;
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
  if (g === 'gpu') await p.waitForFunction('Quick.ready', { timeout: 60000, polling: 200 });
  await E(() => {
    const t = document.getElementById('title');
    G.start();
    if (t) t.style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    Ev.api.travel('cartagena');
  });
  await p.waitForFunction(() => G.rid === 'cartagena' && !Ev.api.busy(), { timeout: 60000, polling: 200 });
  const txt = i =>
      E(i => {
        const e = document.getElementById(i);
        return e.hidden ? null : e.textContent;
      }, i),
    click = i => E(i => document.getElementById(i).click(), i),
    run = n => E(n => G.quick(n), n),
    S = () =>
      E(() => {
        const s = G.cayParty.s;
        return s ? { ph: s.ph, sea: s.sea, t: s.t, shot: s.shot, n: s.seen.size, busy: Ev.api.busy() } : {};
      });
  const until = async (f, n = 90, q = 4) => {
    let L = 0;
    for (let i = 0; i < n; i++) {
      if (g === 'gpu' && L < 25 && (await E(() => Ev.api.busy() && !document.getElementById('flyBar').hidden))) {
        i--;
        L++;
      }
      if (g === 'gpu' && (await E(() => Ev.api.busy()))) {
        await E(() => {
          G.manual = false;
        });
        await w(700);
        await E(() => {
          G.manual = true;
        });
      }
      if (await f()) return true;
      await run(q);
      await w(50);
    }
    return false;
  };
  // steer whatever is afloat to a spot
  const sail = (x, z, r, max) =>
    E(
      ([x, z, r, max]) => {
        const V = G.van;
        let k = 0,
          st = 0;
        for (; k < max; k++) {
          st = Math.abs(V.f || 0) < 1 && k > 20 ? st + 1 : st;
          if (st > 12) {
            st = 0;
            G.inp.gas = 0;
            G.inp.brake = 1;
            G.inp.x = 0.9;
            G.quick(45);
            G.inp.brake = 0;
            G.inp.gas = 1;
            G.inp.x = 0.9;
            G.quick(40);
          }
          const d = Math.hypot(x - V.x, z - V.z);
          if (d < r) break;
          const a = Math.atan2(x - V.x, z - V.z),
            e = Math.atan2(Math.sin(a - V.a), Math.cos(a - V.a));
          G.inp.x = Math.max(-1, Math.min(1, -e * 2));
          G.inp.gas = 1;
          G.quick(1);
          if (!G.cayParty.s || G.cayParty.s.ph === 'photo' || Ev.api.busy()) break;
        }
        G.inp.x = 0;
        G.inp.gas = 0;
        return [k, V.x | 0, V.z | 0, +(V.f || 0).toFixed(1)];
      },
      [x, z, r, max],
    );
  await E(() => {
    G.manual = true;
    G.placeVan(60, 314, 1.5);
    G.van.vx = G.van.vz = 0;
    G.quick(20);
  });
  await until(async () => (await txt('bDo')) === 'Board the yacht', 30);
  ok((await txt('bDo')) === 'Board the yacht', 'button at the marina: ' + (await txt('bDo')));
  await shot('0marina');
  if (/[ab]/.test(PART)) {
    await click('bDo');
    ok(
      await until(async () => {
        const d = await S();
        return d.ph === 'cruise' && !d.busy;
      }),
      'under way',
    );
    await run(30);
    await shot('1cruise');
    console.log(
      '   buttons',
      JSON.stringify([await txt('bOut'), await txt('bCook'), await txt('bIn'), await txt('bNext'), await txt('bDo')]),
    );
    console.log('   sailed', await sail(20, 170, 20, 400));
    await shot('2cruise');
    console.log('   sailed', await sail(0, 63, 40, 900));
    if ((await S()).ph === 'cruise' && (await E(() => Math.hypot(G.van.x, G.van.z - 63) > 46))) {
      console.log('BAD never got there');
      process.exit(1);
    }
    await run(4);
    await shot('3near');
    ok((await txt('bDo')) === 'Drop anchor', 'anchor button: ' + (await txt('bDo')));
    ok(
      await E(() => {
        const V = G.van;
        return Math.hypot(V.x, V.z) > 25;
      }),
      'not on the beach',
    );
    await click('bDo');
    ok(
      await until(async () => {
        const d = await S();
        return (d.ph === 'party' && !d.busy) || (d.ph === 'party' && d.t > 0.2);
      }),
      'party',
    );
    await run(20);
    await shot('4party');
    const press = () =>
      E(() => document.getElementById('snB').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
    for (let k = 0; k < 5; k++) {
      await press();
      await run(20);
      if (k === 0) await shot('5drop');
      ok(await until(async () => (await S()).ph === 'shot'), 'scene ' + (k + 1));
      if (PART !== 'b')
        for (const [n, t] of [
          ['a', 1.7],
          ['b', 4.4],
        ]) {
          await until(async () => (await S()).t >= t);
          await shot('6scene' + (k + 1) + n);
        }
      ok(await until(async () => (await S()).ph === 'party'), 'back: ' + (await txt('snS')));
    }
    ok((await txt('snB')) === 'Find Colin', 'last button: ' + (await txt('snB')));
    await press();
    ok(
      await until(async () => {
        const d = await S();
        return d.ph === 'ski' && !d.busy;
      }),
      'on the jet ski',
    );
    await run(10);
    await shot('7ski');
  }
  if (/b/.test(PART)) {
    for (let k = 0; k < 5; k++) {
      const q = await E(() => {
        const V = G.van;
        let b = null,
          m = 1e9;
        for (const o of G.R.moor) {
          if (o === G.R.ours || G.cayParty.s.seen.has(o)) continue;
          const d = Math.hypot(o.x - V.x, o.z - V.z);
          if (d < m) {
            m = d;
            b = o;
          }
        }
        return b && [b.x, b.z];
      });
      if (!q) break;
      const n0 = (await S()).n;
      let r;
      for (let i = 0; i < 14 && (await S()).n === n0 && (await S()).ph === 'ski'; i++) {
        if (i) {
          const a = Math.atan2(q[0], q[1]);
          const off = [0.5, -0.5, 1.1, -1.1][(i - 1) % 4];
          await sail(Math.sin(a + off) * 110, Math.cos(a + off) * 110, 12, 170);
          if ((await S()).n !== n0) break;
        }
        r = await sail(q[0], q[1], 6, 130);
      }
      ok((await S()).n === n0 + 1 || (await S()).ph !== 'ski', 'toast ' + (k + 1) + ' ' + r);
      if (k < 2 || k === 4) {
        await run(18);
        await shot('8toast' + (k + 1));
      }
      await run(170);
    }
    ok(await until(async () => (await S()).ph === 'photo' && (await S()).t > 0.3), 'photo');
    await until(async () => (await S()).t > 0.9);
    await shot('9photo');
    await until(async () => (await S()).t > 1.4);
    await w(900);
    await shot('9photo2');
    for (let i = 0; i < 120 && (await S()).ph; i++) {
      await run(6);
      await w(50);
    }
    await w(900);
    await run(60);
    ok(
      await E(
        () =>
          !G.cayParty.s &&
          !Ev.show &&
          !G.eye &&
          !G.hull &&
          !G.seaAt &&
          !Ev.api.busy() &&
          !document.getElementById('hud').classList.contains('film') &&
          document.getElementById('snB').textContent === 'Snip' &&
          Math.abs(G.van.y - 2) < 0.6 &&
          Math.hypot(G.van.x - 60, G.van.z - 314) < 3,
      ),
      'everything put back ' + (await E(() => JSON.stringify([G.van.x | 0, G.van.y, G.van.z | 0, G.R.moor.length]))),
    );
    console.log('   did', await E(() => JSON.stringify(G.save.did)), await E(() => G.save.money));
    await shot('a_after');
  }
  if (/c/.test(PART)) {
    await run(20);
    await E(() => {
      G.placeVan(118, 314, 1.5);
      G.van.vx = G.van.vz = 0;
      G.quick(20);
    });
    await until(async () => (await txt('bDo')) === 'Take the jet ski', 20);
    ok((await txt('bDo')) === 'Take the jet ski', 'ski button: ' + (await txt('bDo')));
    await click('bDo');
    ok(
      await until(async () => {
        const d = await S();
        return d.ph === 'ski' && !d.busy;
      }),
      'free ride',
    );
    console.log('   rode', await sail(110, 190, 8, 300));
    await shot('b_free');
    ok((await txt('bDo')) === 'Back to Beast', 'way back: ' + (await txt('bDo')));
    console.log('   into the quay', await sail(60, 330, 5, 400));
    ok(await E(() => G.van.z < 299), 'quay stops it');
    console.log('   into the cay', await sail(0, 0, 5, 700));
    ok(await E(() => Math.hypot(G.van.x, G.van.z) > 22), 'cay stops it');
    await click('bDo');
    ok(await until(async () => !(await S()).ph && !(await S()).busy && !(await E(() => Ev.api.busy()))), 'back on the street');
    await run(30);
    ok(await E(() => Math.hypot(G.van.x - 118, G.van.z - 314) < 4 && !G.hull && !Ev.show), 'Beast where it was');
    await shot('c_back');
    await E(() => {
      G.inp.gas = 1;
      G.quick(60);
      G.inp.gas = 0;
    });
    ok(await E(() => Math.hypot(G.van.x - 118, G.van.z - 314) > 6), 'Beast still drives');
  }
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
