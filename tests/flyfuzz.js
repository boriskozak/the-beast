// flyfuzz.js FOLDER gl|gpu : hard flying with no pictures: landings from anywhere, wild steering, and leaving mid flight (env SIZE)
const L = require('./lib');
(async () => {
  const [, , root, g] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(g === 'gpu', process.env.SIZE || 'phone'),
    E = (f, ...a) => p.evaluate(f, ...a),
    Z = t => new Promise(r => setTimeout(r, t));
  let bad = 0;
  const say = (ok, ...m) => {
    if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'BAD ', ...m);
  };
  const seen = new Set();
  p.on('pageerror', e => {
    const q = String(e.stack || e).slice(0, 400);
    if (/'Gear'/.test(q)) return;
    if (!seen.has(q)) {
      seen.add(q);
      say(false, 'ERR', q);
    }
  });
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
  say(await E(() => !window.Fly && !document.getElementById('pFly')), 'nothing of it is loaded before the city');
  const to = async id => {
    await E(id => {
      G.manual = false;
      Ev.api.travel(id);
    }, id);
    await p.waitForFunction(id => G.rid === id && !Ev.api.busy(), { timeout: 200000, polling: 300 }, id);
    await Z(600);
  };
  await to('louisville');
  await E(() => {
    G.manual = true;
    window.rnd = (() => {
      let s = 7;
      return () => (s = (s * 16807) % 2147483647) / 2147483647;
    })();
    window.inside = () => {
      const V = G.van;
      let w = 0;
      for (const e of [2, 0, -2]) {
        const x = V.x + Math.sin(V.a) * e,
          z = V.z + Math.cos(V.a) * e;
        if (Math.abs(x) < 600 && Math.abs(z) < 600)
          for (const o of G.R.near(x, z) || [])
            if (o.top && !o.off && V.y < o.top - 1 && Math.abs(x - o.x) < o.hx - 0.3 && Math.abs(z - o.z) < o.hz - 0.3)
              w = Math.max(w, Math.min(o.hx - Math.abs(x - o.x), o.hz - Math.abs(z - o.z)));
      }
      return w;
    };
    window.run = (n, inp, f) => {
      for (let i = 0; i < n; i++) {
        Object.assign(G.inp, { x: 0, y: 0, gas: 0, brake: 0, boost: 0, drift: 0 }, inp);
        G.quick(1, 1 / 30);
        if (f && f(i)) return i;
      }
      return n;
    };
    window.up = (x, z, a, y, v = 40) => {
      G.placeVan(0, 2.7, 1.57);
      G.fly.toggle();
      run(20, {});
      Object.assign(G.van, { x, z, a, y });
      Object.assign(G.fly, { t: 9, v, P: 0, B: 0, vy: 0, plan: null });
    };
  });
  // landings by button from 80 places
  const few = !!process.env.QUICK,
    lands = few
      ? { fail: [], mid: 0, worst: 0 }
      : await E(() => {
          const o = [],
            T = [];
          for (let i = 0; i < 80; i++) {
            const r = i < 50 ? 700 : 2100,
              x = (rnd() * 2 - 1) * r,
              z = (rnd() * 2 - 1) * r,
              y = 40 + rnd() * 360;
            up(x, z, rnd() * 6.28, Math.max(y, 60), 20 + rnd() * 80);
            run(6, {});
            G.fly.toggle();
            let deep = 0;
            const n = run(2400, {}, () => {
                deep = Math.max(deep, inside());
                if (!G.fly.plan && G.fly.on) G.fly.toggle();
                return !G.fly.on;
              }),
              V = G.van;
            T.push(n / 30);
            run(20, {});
            if (G.fly.on || deep > 1.2 || G.R.onRoad(V.x, V.z) > 1)
              o.push([x | 0, z | 0, y | 0, n, +deep.toFixed(1), V.x | 0, V.z | 0, V.y | 0]);
          }
          T.sort((a, b) => a - b);
          return { fail: o, mid: T[40], worst: T[79] };
        });
  say(
    !lands.fail.length,
    '80 landings by button, seconds middle/worst',
    lands.mid.toFixed(0),
    lands.worst.toFixed(0),
    JSON.stringify(lands.fail.slice(0, 6)),
  );
  // by hand: dive at a street, pull level, let go
  const hand = await E(() => {
    const o = [];
    for (const [x, z, a] of [
      [-420, 2.7, 1.57],
      [300, 92, -1.57],
      [-400, 190, 1.57],
      [200, 2.7, -1.57],
    ]) {
      up(x, z, a, 75);
      const n = run(1200, { y: 0.55 }, () => G.fly.low < 9 || !G.fly.on) + run(600, {}, () => !G.fly.on);
      const V = G.van;
      run(10, { gas: 1 });
      o.push([!G.fly.on, (n / 30) | 0, V.x | 0, V.z | 0, +V.y.toFixed(1), V.f | 0]);
    }
    return o;
  });
  say(
    hand.every(q => q[0]),
    'landings by hand',
    JSON.stringify(hand),
  );
  // ten minutes of wild thumbs
  const wild = few
    ? { nan: 0, out: 0, hi: 0, lo: 0, dn: 0, stuck: 0 }
    : await E(() => {
        let deep = 0,
          t = 0,
          out = 0,
          lo = 99,
          nan = 0,
          hi = 0,
          dn = 0,
          stuck = 0,
          ups = 0;
        up(0, 0, 1, 80);
        for (let k = 0; k < 450; k++) {
          if (!G.fly.on) {
            ups++;
            G.fly.toggle();
          }
          const px = G.van.x,
            pz = G.van.z,
            py = G.van.y,
            i = {
              x: rnd() < 0.3 ? 0 : rnd() * 2 - 1,
              y: rnd() < 0.3 ? 0 : rnd() * 2 - 1,
              gas: +(rnd() < 0.5),
              brake: +(rnd() < 0.15),
              boost: +(rnd() < 0.2),
            };
          run(40, i, () => {
            const V = G.van;
            t++;
            if (!isFinite(V.x + V.y + V.z + V.a + G.cam.x + G.cam.y)) nan++;
            deep = Math.max(deep, inside());
            if (inside() > 1.2) dn++;
            out = Math.max(out, Math.hypot(V.x, V.z));
            hi = Math.max(hi, V.y);
            if (Math.abs(V.x) < 590 && Math.abs(V.z) < 590) lo = Math.min(lo, V.y - G.R.h(V.x, V.z));
          });
          if (G.fly.on && Math.hypot(px - G.van.x, pz - G.van.z, py - G.van.y) < 3) stuck++;
        }
        return {
          t: (t / 30) | 0,
          nan,
          deep: +deep.toFixed(2),
          dn,
          out: out | 0,
          hi: hi | 0,
          lo: +lo.toFixed(2),
          stuck,
          ups,
        };
      });
  say(
    !wild.nan && wild.out < 2500 && wild.hi < 435 && wild.lo > -0.6 && wild.dn < 30 && !wild.stuck,
    'wild flying',
    JSON.stringify(wild),
  );
  // low through the towers
  const low = few
    ? [0, 0]
    : await E(() => {
        let w = 0,
          b = 0,
          s = 0;
        for (let i = 0; i < 30; i++) {
          up((rnd() * 2 - 1) * 480, rnd() * 190, rnd() * 6.28, 25 + rnd() * 30, 60);
          let px = G.van.x,
            pz = G.van.z;
          run(240, { gas: 1, x: Math.sin(i) * 0.3 }, () => {
            const q = inside();
            w = Math.max(w, q);
            if (q > 1.2) b++;
          });
        }
        return [+w.toFixed(1), b];
      });
  say(low[1] < 20, 'low through the towers, deepest in a wall', JSON.stringify(low));
  // things that must wait, and things that end a flight
  const gate = await E(() => {
    up(-9, 0, 1.57, 12);
    const r = G.rid,
      m = G.sav?.did?.length;
    run(30, {});
    const out = [];
    out.push(['no trip by flying over an exit', !Ev.api.busy() && G.rid === r]);
    const vis = id => {
      const e = document.getElementById(id);
      return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.offsetParent !== null;
    };
    run(3, {});
    for (const id of ['bOut', 'bCook', 'bIn']) out.push([id + ' is away', !vis(id)]);
    const was = G.onFoot;
    for (const k of ['e', 'f', 'c', 'i']) dispatchEvent(new KeyboardEvent('keydown', { key: k }));
    run(10, {});
    out.push(['still in the seat', !G.onFoot && !G.inside && !G.cook && !!G.fly.on]);
    return out;
  });
  for (const [n, ok] of gate) say(ok, n);
  await E(() => Ev.api.closeMenu());
  // a race picked from the air starts on the ground, and there is no flying in it
  await E(() => {
    up(0, 50, 1, 150);
    G.manual = false;
    Ev.go('tt', 'louisville');
  });
  await p.waitForFunction(() => Ev.solo && !Ev.api.busy(), { timeout: 60000, polling: 300 });
  await Z(2500);
  await p
    .waitForFunction(() => !G.fly.fold && document.getElementById('pFly').hidden, { timeout: 25000, polling: 300 })
    .catch(() => {});
  say(
    await E(() => {
      G.fly.toggle();
      return !G.fly.on && G.van.y < 12 && document.getElementById('pFly').hidden && !G.fly.fold;
    }),
    'race started from the air',
    JSON.stringify(
      await E(() => ({
        on: G.fly.on,
        y: +G.van.y.toFixed(1),
        k: G.fly.k,
        fold: G.fly.fold,
        btn: document.getElementById('pFly').hidden,
        ph: Ev.on?.ph,
      })),
    ),
  );
  await E(() => {
    Ev.quit ? Ev.quit() : Ev.stop?.();
  });
  await Z(2500);
  // the map from the air
  await E(() => {
    up(0, 50, 1, 150);
    run(20, {});
  });
  await to('harmony');
  say(
    await E(
      () =>
        !G.fly.on &&
        G.van.y < 60 &&
        !G.fly.air &&
        document.getElementById('pFly').hidden &&
        document.getElementById('alt').hidden &&
        Math.abs(G.van.y - G.R.h(G.van.x, G.van.z)) < 1,
    ),
    'left by map in mid air',
  );
  await E(() => {
    G.fly.toggle();
  });
  say(await E(() => !G.fly.on), 'no flying elsewhere yet');
  await to('louisville');
  const w = await E(() => {
    const Be = Ev.api.beast;
    G.manual = true;
    run(30, { gas: 1 });
    return {
      rot: Be.wheels.map(w => +w.p.rotation.z.toFixed(3)),
      vis: !document.getElementById('pFly').hidden,
      f: G.van.f | 0,
      hz: +AIR.haze.x.toFixed(4),
      far: Sky.scene.fog.far | 0,
    };
  });
  say(w.rot.every(r => !r) && w.vis, 'back again, wheels down', JSON.stringify(w));
  await E(() => {
    up(100, 50, 1, 150);
    run(20, {});
  });
  await E(() => {
    G.manual = false;
    dispatchEvent(new KeyboardEvent('keydown', { key: 'c' }));
    [...document.querySelectorAll('[data-who]')].find(e => !e.classList.contains('cur')).click();
  });
  await Z(6000);
  say(
    await E(() => !Ev.api.busy()),
    'another driver in mid air',
    JSON.stringify(await E(() => ({ who: G.sav?.who, on: G.fly.on, y: G.van.y | 0, rid: G.rid }))),
  );
  console.log(bad ? bad + ' BAD' : 'ALL GOOD');
  await b.close();
  s.close();
  process.exit(0);
})().catch(e => {
  console.log('DIED', String(e.stack || e).slice(0, 700));
  process.exit(1);
});
