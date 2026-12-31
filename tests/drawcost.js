// drawcost.js FOLDER REGION [RATIO] [HOUR,HOUR..] [wet] : time to draw one frame, one at a time, everything loaded, same spots along the road. Software drawing: compare folders only
const L = require('./lib');
(async () => {
  const [, , root, rid = 'harmony', ratio = '1', hrs = '15', wet] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(true, 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a);
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&(!window.Quick||Quick.ready)', { timeout: 120000, polling: 200 });
  await E(r => {
    G.Quality.top = G.Quality.min = 0.4;
    G.Quality.set(0.4);
    G.start();
    const t = document.getElementById('title');
    if (t) t.style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    if (typeof Rain !== 'undefined') Rain.pick('dry');
    Quick.hold++;
  }, 0);
  if (rid !== 'harmony') {
    await E(r => Ev.api.travel(r), rid);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 120000, polling: 200 }, rid);
  }
  if (wet)
    await E(() => {
      if (typeof Rain !== 'undefined') {
        Rain.pick('rain');
        Rain.k = Rain.wet = 1;
      }
    });
  await p.waitForFunction(() => Quick.left < 15, { timeout: 150000, polling: 500 }).catch(() => {});
  console.log(
    root.split('/').pop(),
    rid,
    wet || 'dry',
    'left',
    await E(() => Quick.left),
    JSON.stringify(
      await E(
        async (ratio, hrs) => {
          G.Quality.top = G.Quality.min = ratio;
          console.log('level was', Post.level, G.Quality.fx);
          console.warn('shadows', Sky.light.castShadow, Post.level);
          Sky.light.castShadow = true;
          G.Quality.fx = 2;
          Post.level = 2;
          G.Quality.set(ratio);
          const q = Sky.r.backend.device.queue,
            out = {};
          G.manual = true;
          const R = G.R,
            rd = R.roads.slice().sort((a, b) => b.S.length - a.S.length)[0].S,
            shot = async () => {
              const t = performance.now();
              Post.render(Ev.api.scene, Ev.api.cam || G.camera);
              await q.onSubmittedWorkDone();
              return performance.now() - t;
            };
          if (!Ev.api.cam && !G.camera) {
            let c = null;
            const P = Post.render;
            Post.render = function (s, k) {
              c = [s, k];
              return P.call(this, s, k);
            };
            G.step(1);
            await q.onSubmittedWorkDone();
            Post.render = P;
            window.__c = c;
          }
          const go = () => {
            Post.render(...(window.__c || [Ev.api.scene, Ev.api.cam]));
          };
          for (const h of hrs.split(',')) {
            Sky.set(+h, true);
            const all = [];
            let calls = 0,
              tri = 0;
            for (let i = 0; i < 8; i++) {
              const k = Math.floor(((i + 0.5) / 8) * (rd.length - 2)),
                a = rd[k],
                n = rd[k + 1];
              G.placeVan(a.x, a.z, Math.atan2(n.x - a.x, n.z - a.z));
              G.quick(10);
              const o = [];
              for (let j = 0; j < 4; j++) {
                const t = performance.now();
                go();
                await q.onSubmittedWorkDone();
                o.push(performance.now() - t);
              }
              o.sort((x, y) => x - y);
              all.push(Math.round(o[0]));
              calls += Post.info.calls;
              tri += Post.info.triangles;
            }
            out[h] =
              all.join(' ') +
              ' = ' +
              Math.round(all.reduce((a, b) => a + b) / all.length) +
              ' ms, calls ' +
              Math.round(calls / 8) +
              ', tri ' +
              Math.round(tri / 8000) +
              'k';
          }
          return out;
        },
        +ratio,
        hrs,
      ),
    ),
  );
  await b.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
