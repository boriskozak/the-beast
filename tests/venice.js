// venice.js FOLDER gpu|gl size OUTPREFIX : plays the Venice mission start to finish and photographs each scene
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
    Ev.api.travel('venice');
  });
  await p.waitForFunction(() => G.rid === 'venice' && !Ev.api.busy(), { timeout: 60000, polling: 200 });
  const D = () =>
    E(() => ({
      b: document.getElementById('bDo').textContent,
      h: document.getElementById('bDo').hidden,
      sn: document.getElementById('snB').textContent,
      ss: document.getElementById('snS').textContent,
      sh: document.getElementById('snip').hidden,
      ph: G.gelatos?.s?.ph,
      shot: G.gelatos?.s?.shot,
      t: G.gelatos?.s?.t,
    }));
  await E(() => {
    G.manual = true;
    G.placeVan(26, 161, Math.PI / 2);
    G.van.vx = G.van.vz = 0;
    G.quick(20);
  });
  let d = await D();
  ok(d.b === 'Get gelato' && !d.h, 'button shows at the dock ' + JSON.stringify(d));
  await shot('0dock');
  await E(() => G.inOut());
  await E(() => G.quick(4));
  ok(await E(() => G.onFoot), 'gets out onto the quay');
  d = await D();
  await shot('0foot');
  await E(() => {
    G.foot.x = 26;
    G.foot.z = 112;
    G.quick(4);
  });
  const m0 = await E(() => G.save.money ?? 0);
  await E(() => document.getElementById('bDo').click());
  for (let i = 0; i < 60 && (await D()).ph !== 'wall'; i++) {
    await E(() => G.quick(2));
    await w(60);
  }
  ok((await D()).ph === 'wall', 'six at the wall');
  await E(() => G.quick(12));
  await shot('1wall');
  const press = () =>
    E(() => document.getElementById('snB').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })));
  for (let k = 0; k < 6; k++) {
    await press();
    await E(() => G.quick(18));
    if (k === 1) await shot('2bite');
    if (k === 5) break;
    for (let i = 0; i < 40 && (await D()).ph !== 'shot'; i++) await E(() => G.quick(4));
    d = await D();
    ok(d.ph === 'shot' && d.shot === k, 'scene ' + (k + 1));
    for (let i = 0; i < 90 && (await D()).t < (k === 4 ? 4 : k === 3 ? 2.9 : k === 1 ? 4.4 : 2.4); i++) await E(() => G.quick(4));
    await shot('3scene' + (k + 1));
    for (let i = 0; i < 90 && (await D()).ph === 'shot'; i++) await E(() => G.quick(6));
    ok((await D()).ph === 'wall', 'back at the wall: ' + (await D()).ss);
  }
  const said = [];
  for (let i = 0; i < 120 && (await D()).sn !== 'Take the picture'; i++) {
    await E(() => G.quick(6));
    const q = (await D()).ss;
    if (said.at(-1) !== q) said.push(q);
  }
  console.log('   ', said.join(' | '));
  await shot('4end');
  await press();
  ok((await D()).ph === 'photo', 'photo');
  for (let i = 0; i < 30; i++) await E(() => G.quick(6));
  await w(900);
  await shot('5photo');
  for (let i = 0; i < 120 && (await D()).ph; i++) {
    await E(() => G.quick(6));
    await w(50);
  }
  await w(900);
  await E(() => G.quick(60));
  ok(await E(() => !Ev.show && !G.eye && !Ev.api.busy()), 'everything put back');
  ok(await E(() => G.crew.sam.mesh.visible && G.crew.sam.g.parent !== null), 'own clothes back');
  console.log('   money', m0, await E(() => G.save.money ?? 0), 'did', await E(() => JSON.stringify(G.save.did)));
  await shot('6after');
  await E(() => {
    G.manual = false;
    Ev.api.travel('harmony');
  });
  await p.waitForFunction(() => G.rid === 'harmony' && !Ev.api.busy(), { timeout: 60000, polling: 200 });
  ok(await E(() => Weather.lock === null && Ev.api.beast.root.children.length > 0), 'weather let go in Lake Harmony');
  await E(() => {
    G.manual = true;
    G.quick(20);
  });
  await shot('7home');
  console.log('page errors', [...errs].slice(0, 4), ((Date.now() - T0) / 1000).toFixed(0) + ' s');
  console.log(bad || errs.size ? 'PROBLEMS' : 'ALL OK');
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
