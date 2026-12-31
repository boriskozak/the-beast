// film.js FOLDER REGION tt|race HOUR RAIN(0|1) SKIPSECONDS(after Go) FRAMES OUTPREFIX : an autopilot drives a race, pictures without any buttons or names. FRAMES 1 = one still
// W, H: picture size. VIEW: camera. EVERY: game ticks (30 a second) between pictures. SNOW=1 keeps the weather of the place
const L = require('./lib');
(async () => {
  const [, , root, rid, kind, hr, wet, skip, frames, O] = process.argv,
    e = process.env,
    s = await L.serve(root),
    { b: br, p } = await L.open(e.GL !== '1', 'wide'),
    E = (f, a) => p.evaluate(f, a),
    w = ms => new Promise(r => setTimeout(r, ms));
  await p.setViewport({ width: +(e.W || 960), height: +(e.H || 540), deviceScaleFactor: 1 });
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&(!window.Quick||Quick.ready)', { timeout: 90000, polling: 200 });
  await E(([rid, kind]) => {
    G.start();
    Calls.soon(1e6);
    Shawn.soon(1e6);
    Ev.go(kind, rid, 0);
  }, [rid, kind]);
  await p.waitForFunction(r => G.rid === r && Ev.on && !Ev.api.busy(), { timeout: 60000, polling: 200 }, rid);
  await p.addStyleTag({ content: 'body>*:not(#gfx):not(#c):not(#shot):not(#vig):not(script):not(style){display:none!important}' });
  await E(
    ([hr, wet, view, snow]) => {
      G.manual = true;
      if (!snow) {
        Weather.lock = 0;
        Weather.k = 0;
      }
      Sky.set(hr, true);
      if (wet) Rain.pick('rain');
      if (view) G.view = view;
      const on = Ev.on,
        C = on.C,
        lim = C.lim(1),
        V = G.van;
      window.PILOT = n => {
        for (let i = 0; i < n; i++) {
          const f = Math.max(0, V.f || 0),
            q = C.at(on.ps + 8 + f * 0.42),
            d = angDiff(V.a, Math.atan2(q.x - V.x, q.z - V.z)),
            k = Math.floor((on.ps + f * 0.3) / 3),
            v = lim[C.closed ? ((k % C.n) + C.n) % C.n : Math.min(C.n - 1, k)] * 0.95;
          G.inp.x = -Math.max(-1, Math.min(1, d * 2.6));
          G.inp.gas = f < v ? 1 : 0;
          G.inp.brake = f > v + 3 ? 1 : 0;
          if (wet) Rain.k = Rain.wet = 1;
          G.quick(1);
        }
        return on.ps / C.end;
      };
    },
    [+hr, +wet, +(e.VIEW || 0), !!e.SNOW],
  );
  // the countdown waits for the new graphics to be ready
  for (let i = 0; i < 400 && !(await E(() => (PILOT(3), Ev.on.ph !== 'count'))); i++) await w(100);
  await E(n => PILOT(n), Math.round(+skip * 30));
  await E(h => {
    Sky.set(h, true);
  }, +hr);
  const draw = async (n, first) => {
    // the new graphics build each look the first time it is seen. Wait for all of them, so nothing pops in halfway a clip
    for (let i = 0, calm = 0; i < (first ? 1200 : 1) && calm < 10; i++) {
      await E(() => G.step(1, 0.0001));
      if (!first) break;
      await w(100);
      calm = (await E(() => !window.Quick || (Quick.all && !Quick.need && !Quick.asked && !Quick.loose))) ? calm + 1 : 0;
    }
    await E(() => window.SHOW && SHOW());
    await p.screenshot({ path: n });
    await E(() => document.getElementById('shot')?.remove());
  };
  if (e.DEBUG) console.log(await E(() => JSON.stringify({ k: Rain.k, wet: Rain.wet, on: Rain.on, mode: Rain.mode, see: Rain.drops && Rain.drops.visible, solo: !!Ev.solo, show: !!Ev.show, hour: Sky.hour, ph: Ev.on && Ev.on.ph })));
  // the maker's badge on the back doors stays out of the pictures: a plain disc in the door's color sits over it. BADGE is a spot on the van in the first picture, 0 to 1
  if (e.BADGE)
    console.log(
      await E(
        ([x, y]) => {
          const r = new T3.Raycaster();
          const o = Post.render;
          let sc, cam;
          Post.render = (a, b) => ((sc = a), (cam = b));
          G.step(1, 0.0001);
          Post.render = o;
          cam.updateMatrixWorld();
          sc.updateMatrixWorld(true);
          r.setFromCamera(new T3.Vector2(x * 2 - 1, 1 - y * 2), cam);
          const h = r.intersectObjects(sc.children.filter(o => o.visible && !o.isSkinnedMesh), true).filter(h => h.object.isMesh && h.object.visible && h.distance > 2 && h.distance < 14)[0];
          if (!h) return 'no badge there';
          let top = h.object;
          while (top.parent !== sc) top = top.parent;
          const m = new T3.Mesh(new T3.CylinderGeometry(0.14, 0.14, 0.06, 24), new T3.MeshStandardMaterial({ color: '#35373a', roughness: 0.5, metalness: 0.3 }));
          m.position.set(0, 1.6, -3.55);
          m.rotation.x = Math.PI / 2;
          top.add(m);
          return 'badge covered';
        },
        e.BADGE.split(',').map(Number),
      ),
    );
  let t = Date.now();
  for (let i = 0; i < +frames; i++) {
    if (i) await E(n => PILOT(n), +(e.EVERY || 2));
    await draw(+frames === 1 ? O + '.png' : `${O}_${String(i).padStart(3, '0')}.png`, !i);
    if (!i) console.log('ready after', Math.round((Date.now() - t) / 1000), 's', await E(() => (window.Quick ? [Quick.all, Quick.left] : '')));
  }
  console.log(rid, 'done', await E(() => (Ev.on ? Math.round((Ev.on.ps / Ev.on.C.end) * 100) + '% of the way' : 'over')), Math.round((Date.now() - t) / +frames), 'ms a picture');
  await br.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
