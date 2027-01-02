// flycost.js FOLDER gl|gpu : what a picture costs on the street and in the air
const L = require('./lib');
(async () => {
  const [, , root, g] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(g === 'gpu', process.env.SIZE || 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a),
    Z = t => new Promise(r => setTimeout(r, t));
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(
    'window.G&&G.ready&&!document.getElementById("play").disabled&&!document.querySelector("#wait")',
    { timeout: 100000, polling: 200 },
  );
  await E(() => {
    Calls.soon(1e6);
    Shawn.soon(1e6);
    G.Quality.top = G.Quality.min = 1;
    G.Quality.set(1);
    G.start();
  });
  await Z(500);
  let t0 = Date.now();
  await E(() => {
    Ev.api.travel('louisville');
  });
  await p.waitForFunction(() => G.rid === 'louisville' && !Ev.api.busy(), { timeout: 200000, polling: 300 });
  console.log('travel s', (Date.now() - t0) / 1000);
  await Z(3000);
  await E(() => {
    Rain.pick('rain');
    Sky.set(21, true);
    G.manual = true;
  });
  const see = async (n, f) =>
    console.log(
      n,
      JSON.stringify(
        await E(async f => {
          const r = eval(f);
          if (r) await r;
          const I = () => {
            const q = G.step(1) || {};
            return [q.calls ?? q.drawCalls, q.triangles];
          };
          let a;
          const T = [];
          for (let i = 0; i < 6; i++) {
            const t = performance.now();
            a = I();
            const gl = document.querySelector('canvas').getContext('webgl2');
            if (gl) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
            T.push(performance.now() - t);
          }
          let j = performance.now();
          G.quick(200, 1 / 60);
          return {
            calls: a[0],
            tri: a[1],
            drawMs: T.sort((x, y) => x - y)[2] | 0,
            logicMs: +((performance.now() - j) / 200).toFixed(2),
          };
        }, f),
      ),
    );
  await see('street', 'G.placeVan(-200,2.7,1.57);G.quick(20)');
  if (await E(() => !!window.Fly)) {
    await see('air 60 m', 'G.placeVan(-200,2.7,1.57);G.fly.toggle();G.quick(150,1/30)');
    await see('air 250 m', 'G.inp.y=-1;G.quick(120,1/30);G.inp.y=0;G.quick(60,1/30)');
  }
  await b.close();
  s.close();
  process.exit(0);
})().catch(e => {
  console.log('DIED', String(e).slice(0, 400));
  process.exit(1);
});
