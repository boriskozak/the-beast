// parts.js FOLDER REGION HOUR WET : what the picture is made of (triangles, draws, by part) and how long the game itself blocks when rain starts
const L = require('./lib');
(async () => {
  const [, , root, rid = 'louisville', hr = '18', wet = '1'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(true, 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a);
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&Quick.ready', { timeout: 120000, polling: 200 });
  await E(() => {
    G.Quality.top = G.Quality.min = 0.3;
    G.Quality.watch = () => {};
    G.Quality.set(0.3);
    G.start();
    document.getElementById('title').style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    Rain.pick('dry');
  });
  if (rid !== 'harmony') {
    await E(r => Ev.api.travel(r), rid);
    await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 120000, polling: 200 }, rid);
  }
  const r = await E(
    async (wet, h) => {
      let cam = null;
      const rs = Rain.step;
      Rain.step = function (d, c) {
        cam = c;
        return rs.call(this, d, c);
      };
      const O = {},
        q = Sky.r.backend.device.queue;
      G.manual = true;
      Sky.set(h, true);
      G.quick(30);
      for (let i = 0; i < 3; i++) {
        G.step(1, 0.033);
        await q.onSubmittedWorkDone();
      }
      const port = window.BeastGPU,
        time = async (n, f) => {
          const s0 = port.made.shaders,
            t = performance.now();
          f();
          const a = performance.now() - t;
          await q.onSubmittedWorkDone();
          O[n] = Math.round(a) + ' ms block, ' + Math.round(performance.now() - t) + ' done, ' + (port.made.shaders - s0) + ' shaders';
        };
      await time('plain step', () => G.step(1, 0.033));
      await time('sky.set', () => Sky.set(h, true));
      await time('step after sky.set', () => G.step(1, 0.033));
      await time('plain step again', () => G.step(1, 0.033));
      if (wet) {
        Rain.pick('rain');
        await time('first rain step', () => G.step(1, 0.1));
        await time('2nd', () => G.step(1, 0.1));
        let n = 0;
        const S0 = Sky.set;
        let calls = [];
        Sky.set = function (...a) {
          const t = performance.now();
          const r = S0.apply(this, a);
          calls.push([+Rain.k.toFixed(2), Math.round(performance.now() - t)]);
          return r;
        };
        let worst = [];
        for (let i = 0; i < 70; i++) {
          const t = performance.now();
          G.quick(3, 0.05);
          worst.push([Math.round(performance.now() - t), +Rain.k.toFixed(2)]);
        }
        O.skyCalls = calls;
        O.worstThink = worst.sort((a, b) => b[0] - a[0]).slice(0, 4);
        Sky.set = S0;
        Rain.k = Rain.wet = 1;
        await time('wet step', () => G.step(1, 0.033));
        await time('wet step 2', () => G.step(1, 0.033));
      }
      cam.updateMatrixWorld();
      const F = new T3.Frustum().setFromProjectionMatrix(new T3.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)),
        T = new Map();
      let tot = 0,
        sh = 0,
        dr = 0,
        sd = 0;
      (function go(o, path, top) {
        if (!o.visible) return;
        const nm = o.name || o.userData?.kind || '';
        if (o.isMesh || o.isInstancedMesh) {
          const g = o.geometry,
            n = ((g.index ? g.index.count : g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1);
          let inn = true;
          try {
            inn = !o.frustumCulled || F.intersectsObject(o);
          } catch (e) {}
          const k = `${path}|${o.type}|${(Array.isArray(o.material) ? o.material[0] : o.material).type}|${o.isInstancedMesh ? 'x' + o.count : ''}|${nm}|${o.castShadow ? 'sh' : ''}`;
          const e = T.get(k) || { n: 0, t: 0, s: 0, v: 0 };
          e.n++;
          if (inn) {
            e.t += n;
            e.v++;
            tot += n;
            dr++;
          }
          if (o.castShadow) {
            e.s += n;
            sh += n;
            sd++;
          }
          T.set(k, e);
        }
        for (const c of o.children)
          go(
            c,
            path.split('/').length < 3
              ? path + '/' + (c.name || c.type + (o === Ev.api.scene || path.length < 8 ? o.children.indexOf(c) : ''))
              : path,
          );
      })(Ev.api.scene, 'S');
      O.total = { tri: Math.round(tot / 1000) + 'k', draws: dr, castTri: Math.round(sh / 1000) + 'k', castDraws: sd };
      O.info = [Post.info.calls, Math.round(Post.info.triangles / 1000) + 'k'];
      O.top = [...T]
        .sort((a, b) => b[1].t + b[1].s - a[1].t - a[1].s)
        .slice(0, 16)
        .map(([k, e]) => k + ` n${e.n} seen ${e.v} ${Math.round(e.t / 1000)}k cast ${Math.round(e.s / 1000)}k`);
      return O;
    },
    +wet,
    +hr,
  );
  const { top, ...rest } = r;
  console.log(root.split('/').pop(), rid, hr, wet, JSON.stringify(rest).replace(/","/g, '",\n "'));
  console.log(top.join('\n'));
  process.exit();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
