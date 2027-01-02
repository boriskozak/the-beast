// onfoot.js FOLDER gl|gpu [place] : on foot, walk, stop, run, stop. Work per step of the game on foot, and the biggest jump any limb makes between two steps
const L = require('./lib');
(async () => {
  const [, , root, g = 'gl', rid = 'harmony'] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(g === 'gpu', 'phone');
  const E = (f, a) => p.evaluate(f, a),
    errs = new Set();
  p.on('pageerror', e => errs.add(String(e).slice(0, 300)));
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&G.folk&&G.crew.shawn&&G.crew.boris&&(!window.Quick||Quick.ready)', {
    timeout: 110000,
    polling: 200,
  });
  await E(() => {
    G.start();
    document.getElementById('title').style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
  });
  if (rid !== 'harmony')
    await E(r => {
      Ev.api.travel(r);
    }, rid);
  await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 80000, polling: 200 }, rid);
  console.log(
    root.split('/').pop(),
    g,
    rid,
    JSON.stringify(
      await E(async () => {
        G.manual = true;
        G.quick(40);
        await new Promise(r => setTimeout(r, 1500));
        dispatchEvent(new KeyboardEvent('keydown', { key: 'f' }));
        dispatchEvent(new KeyboardEvent('keyup', { key: 'f' }));
        G.quick(20);
        const P = G.crew[G.save.who],
          o = { moves: !!window.Moves, foot: G.onFoot };
        o.b = '';
        const bones = [];
        P.g.traverse(x => {
          if (x !== P.g) bones.push(x);
        });
        const snap = () => {
          const r = [];
          for (const x of bones) if (x.quaternion) r.push(x.quaternion.clone());
          return r;
        };
        const leg = (name, y, n) => {
          let nm = '',
            worst = 0,
            at = 0,
            tt = [],
            a = snap();
          for (let i = 0; i < n; i++) {
            Pad.api.inp.x = 0.15 * (y ? 1 : 0);
            Pad.api.inp.y = y;
            const t = performance.now();
            G.quick(1);
            tt.push(performance.now() - t);
            const b2 = snap();
            for (let k = 0; k < b2.length; k++) {
              const q = 2 * Math.acos(Math.min(1, Math.abs(a[k].dot(b2[k])))) * 57.3;
              if (q > worst) {
                worst = q;
                at = i;
                nm =
                  bones[k].name ||
                  bones[k].type +
                    k +
                    '<' +
                    (bones[k].parent.name || bones[k].parent.type + bones.indexOf(bones[k].parent));
              }
            }
            a = b2;
          }
          tt.sort((x, y) => x - y);
          o[name] = {
            ms: +tt[tt.length >> 1].toFixed(2),
            p95: +tt[Math.floor(n * 0.95)].toFixed(2),
            jump: Math.round(worst),
            at,
            nm,
            v: +G.foot.v.toFixed(1),
          };
        };
        const mk = P.mv?.b;
        o.b = mk ? mk.map(x => bones.indexOf(x)).join() : '';
        leg('warm', -0.6, 60);
        leg('walk', -0.6, 150);
        leg('stop', 0, 40);
        leg('run', -1, 150);
        leg('stop2', 0, 40);
        return o;
      }),
    ),
    [...errs].join() || 'no errors',
  );
  await br.close();
  process.exit();
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
