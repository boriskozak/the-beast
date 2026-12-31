// onscreen.js FOLDER REGION HOUR FRAMES : what is on screen and what each frame costs just after arriving
const L = require('./lib');
(async () => {
  const [, , root, rid = 'louisville', hr = '17.4', N = '48'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(true, 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a);
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&Quick.ready', { timeout: 120000, polling: 200 });
  await E(() => {
    G.Quality.top = G.Quality.min = 0.12;
    G.Quality.watch = () => {};
    G.Quality.set(0.12);
    G.start();
    document.getElementById('title').style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
  });
  await new Promise(r => setTimeout(r, 2500));
  if (rid !== 'harmony') {
    await E(r => Ev.api.travel(r), rid);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 120000, polling: 100 }, rid);
  }
  console.log(
    root.split('/').pop(),
    rid,
    await E(
      async (h, N) => {
        G.manual = true;
        Sky.set(h, true);
        const q = Sky.r.backend.device.queue,
          out = [];
        const vis = () => {
          let c = {},
            tri = 0,
            n = 0;
          Sky.scene.traverseVisible(o => {
            if (!o.isMesh) return;
            const k = (o.isSkinnedMesh ? 'skin ' : '') + (o.name || o.parent?.name || '?');
            const t = ((o.geometry.index?.count || o.geometry.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
            c[k] = (c[k] || 0) + t;
            tri += t;
            n++;
          });
          return { c, tri, n };
        };
        let last;
        for (let i = 0; i < N; i++) {
          const v = vis(),
            x = performance.now();
          if (i === 16) Rain.pick('rain');
          G.van.f = 8;
          G.step(1, 0.05);
          await q.onSubmittedWorkDone();
          const t = Math.round(performance.now() - x);
          if (i % 4 === 0 || i > 34) {
            let d = '';
            if (last)
              for (const k of new Set([...Object.keys(last.c), ...Object.keys(v.c)])) {
                const e = (v.c[k] || 0) - (last.c[k] || 0);
                if (Math.abs(e) > 1500) d += ` ${k}:${Math.round(e)}`;
              }
            out.push(
              `${i}: ${t} ms, ${v.n} meshes, ${Math.round(v.tri / 1000)}k, draws ${Post.info?.calls}/${Math.round((Post.info?.triangles || 0) / 1000)}k shadow ${Sky.light.castShadow}/${Sky.light.shadow.autoUpdate} left ${Quick.left} rain ${Rain.k.toFixed(2)} ${Rain.goal ?? ''} ${d}`,
            );
            last = v;
          }
        }
        return '\n' + out.join('\n');
      },
      +hr,
      +N,
    ),
  );
  process.exit();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
