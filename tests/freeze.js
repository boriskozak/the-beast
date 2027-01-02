// freeze.js FOLDER REGION SECS : which shaders are still made after arriving somewhere, and the page's own work in each of those frames
const L = require('./lib');
(async () => {
  const [, , root, rid = 'louisville', secs = '40'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(true, 'tiny'),
    E = (f, ...a) => p.evaluate(f, ...a);
  const t00 = Date.now();
  await p.goto(`http://localhost:${s.address().port}/?log&stats`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(
    'window.G&&G.ready&&!document.getElementById("play").disabled&&!document.querySelector("#wait")',
    { timeout: 90000, polling: 200 },
  );
  await E(() => {
    Calls.soon(1e6);
    Shawn.soon(1e6);
    G.Quality.top = G.Quality.min = 0.5;
    G.Quality.set(0.5);
    window.FR = [];
    const P = Post.render;
    Post.render = function (...a) {
      const n = Quick.log.length,
        d = Post.drawn,
        m = Sky.r._nodes?.nodeBuilderCache?.size;
      const t = performance.now();
      P.apply(this, a);
      const e = performance.now() - t;
      if (Post.drawn !== d)
        FR.push([Math.round(t), Math.round(e), Quick.log.length - n, Quick.hold, G.mode, G.rid, Quick.log.slice(n)]);
    };
  });
  const clock = Date.now();
  await E(() => G.start());
  await new Promise(r => setTimeout(r, 1500));
  const q0 = await E(() => {
    const t = performance.now();
    return [t, Quick.left, Quick.open];
  });
  await E(r => Ev.api.travel(r), rid);
  await p.waitForFunction(r => G.rid === r && !Ev.api.busy(), { timeout: 60000, polling: 50 }, rid);
  const q1 = await E(() => [performance.now(), Quick.left, Quick.open, Quick.need]);
  console.log('travel', Math.round(q1[0] - q0[0]), 'ms; left before', q0.slice(1), 'after', q1.slice(1));
  await E(() => {
    G.inp && (G.inp.g = 1);
  });
  const end = Date.now() + secs * 1000;
  while (Date.now() < end && Date.now() - t00 < 100000) await new Promise(r => setTimeout(r, 500));
  const o = await E(t => ({ fr: FR, left: Quick.left, all: Quick.all }), 0);
  const after = o.fr.filter(f => f[0] > q1[0]),
    hold = o.fr.filter(f => f[0] > q0[0] && f[0] <= q1[0]);
  const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  console.log('plain frames ms', med(after.filter(f => !f[2]).map(f => f[1])), 'frames', after.length);
  console.log(
    'during travel: kinds',
    hold.reduce((a, f) => a + f[2], 0),
    'work',
    hold.map(f => f[1] + '/' + f[2]).join(' '),
  );
  for (const f of after)
    if (f[2]) console.log(Math.round(f[0] - q1[0]), 'ms after, work', f[1], f[6].join(' || ').slice(0, 230));
  if (process.env.KINDS) {
    console.log(
      await E(() => {
        const K = new Map();
        Sky.r && 0;
        let sc = G.crew.sam.g;
        while (sc.parent) sc = sc.parent;
        sc.traverse(o => {
          if (o.__k) {
            const m = [].concat(o.material)[0];
            const q =
              K.get(o.__k) ||
              K.set(o.__k, {
                n: 0,
                v: o.geometry?.attributes.position?.count,
                m: m.name || '',
                own: String(m.onBeforeCompile).length > 60 ? String(m.customProgramCacheKey()).slice(0, 40) : '',
              }).get(o.__k);
            q.n++;
          }
        });
        return [...K]
          .map(([k, q]) => q.n + ' x ' + q.v + ' ' + q.m + ' [' + q.own + '] ' + k)
          .sort()
          .join('\n');
      }),
    );
  }
  console.log('still left', o.left, o.all);
  await b.close();
  s.close();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 300));
  process.exit(1);
});
