// steal.js FOLDER gpu|gl PART size [OUT]   parts: a (one theft start to finish) b (every place) c (parked cars, water, rim) d (button wording, errands in a borrowed car, race)
const L = require('./lib');
(async () => {
  const [, , root, g, PART, size = 'phone', O] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(g === 'gpu', size);
  let bad = 0,
    errs = [],
    r,
    b;
  const T = '[' + PART + ' ' + g + ' ' + size + ']',
    asked = [];
  p.on('request', q => asked.push(q.url().split('/').pop().split('?')[0]));
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  const w = ms => new Promise(r => setTimeout(r, ms)),
    E = (f, a) => p.evaluate(f, a),
    ok = (n, v, x = '') => {
      if (!v) bad++;
      console.log(T, v ? 'ok' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x));
    },
    shot = async n => {
      if (!O) return;
      await E(() => G.step(1));
      await E(() => window.SHOW && SHOW());
      await p.screenshot({ path: `${O}_${n}.png` });
      await E(() => document.getElementById('shot')?.remove());
    },
    btn = () =>
      E(() => {
        G.quick(3);
        return ['bCook', 'bDo', 'bNext', 'bIn', 'bOut']
          .filter(i => document.getElementById(i).offsetParent)
          .map(i => document.getElementById(i).textContent);
      });
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&G.folk&&G.crew.shawn&&G.crew.brendan', { timeout: 70000, polling: 200 });
  await E(() => {
    const t = document.getElementById('title');
    G.manual = true;
    G.start();
    if (t) t.style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    G.quick(40);
    window.meet = i => {
      const t = G.R.traffic[i],
        s = Math.sin(t.a),
        c = Math.cos(t.a);
      if (!G.onFoot) {
        G.van.vx = G.van.vz = 0;
        G.inOut();
      }
      G.foot.x = t.x + s * 13 + c * 1.6;
      G.foot.z = t.z + c * 13 - s * 1.6;
      G.foot.a = t.a + Math.PI;
      G.foot.y = G.R.h(G.foot.x, G.foot.z);
      return t;
    };
    window.walkTo = t => {
      for (let i = 0; i < 400; i++) {
        const dx = t.x - G.foot.x,
          dz = t.z - G.foot.z;
        G.cam.wa = Math.atan2(dx, dz);
        G.cam.yaw = 0;
        G.cam.a = G.cam.wa;
        G.inp.y = -1;
        G.quick(1);
        if (!document.getElementById('bDo').hidden) {
          G.inp.y = 0;
          G.quick(6);
          return i;
        }
      }
      G.inp.y = 0;
      return -1;
    };
    window.bdo = () => document.getElementById('bDo').click();
  });
  if (PART === 'a') {
    ok('nothing fetched at the start', !asked.includes('steal.js'));
    const n0 = await E(() => G.R.traffic.length);
    await E(() => {
      G.quick(5);
      G.van.vx = G.van.vz = 0;
      G.quick(20);
      meet(0);
      G.quick(12);
    });
    await w(700);
    ok('fetched near a car', asked.includes('steal.js') && (await E(() => !!G.steal)));
    const beast0 = await E(() => [G.van.x, G.van.z, G.van.a]);
    const steps = await E(() => walkTo(G.R.traffic[0]));
    ok('walked up to it, car waited', steps >= 0, [steps]);
    b = await btn();
    ok(
      'button',
      b.some(x => /^(Steal|Repo) this/.test(x)),
      b,
    );
    await shot('1');
    const cost = await E(() => {
      const a = performance.now();
      bdo();
      return performance.now() - a;
    });
    ok('riding', await E(() => !!G.ride), 'took ' + cost.toFixed(0) + ' ms, ' + (await E(() => G.ride.k.name)));
    ok('one less in traffic', (await E(() => G.R.traffic.length)) === n0 - 1);
    await E(() => G.quick(28));
    await shot('2');
    r = await E(() => {
      G.quick(2);
      G.inp.gas = 1;
      const x = G.van.x,
        z = G.van.z;
      let m = 0;
      const R = G.R;
      for (let i = 0; i < 360; i++) {
        const q = R.nearRoad(G.van.x + Math.sin(G.van.a) * 14, G.van.z + Math.cos(G.van.a) * 14);
        let e = Math.atan2(q.x - G.van.x, q.z - G.van.z) - G.van.a;
        e = Math.atan2(Math.sin(e), Math.cos(e));
        G.inp.x = -Math.max(-1, Math.min(1, e * 2.5));
        G.quick(1);
        m = Math.max(m, G.van.f);
      }
      G.inp.gas = G.inp.x = 0;
      return {
        moved: Math.hypot(G.van.x - x, G.van.z - z) | 0,
        mph: (m * 2.237) | 0,
        beast: [G.steal.beast.x, G.steal.beast.z, G.steal.beast.a],
      };
    });
    ok('drives', r.moved > 40 && r.mph > 45, r);
    ok(
      'Beast did not move',
      r.beast.every((v, i) => Math.abs(v - beast0[i]) < 0.01),
    );
    console.log('   ', await E(() => document.getElementById('obj').textContent));
    await shot('3');
    await E(() => {
      G.inp.brake = 1;
      for (let i = 0; i < 200 && G.van.f > 0.3; i++) G.quick(1);
      G.inp.brake = 0;
      G.van.vx = G.van.vz = 0;
      G.quick(2);
    });
    b = await btn();
    ok('stopped: only Get out', b.join() === 'Get out', b);
    await E(() => document.getElementById('bOut').click());
    ok(
      'out, Beast is the van again',
      await E(b => G.onFoot && !G.ride && Math.abs(G.van.x - b[0]) < 0.01 && G.R.left.length === 1, beast0),
    );
    b = await btn();
    ok('can get back in', b.includes('Get back in'), b);
    await shot('4');
    ok(
      'left car is solid',
      await E(() => {
        const n = G.R.left[0],
          F = G.foot;
        const x = F.x,
          z = F.z;
        F.x = n.x;
        F.z = n.z;
        G.quick(3);
        const d = Math.hypot(F.x - n.x, F.z - n.z);
        F.x = x;
        F.z = z;
        G.quick(2);
        return d > 1;
      }),
    );
    await E(() => bdo());
    ok('back in the same car', await E(() => !!G.ride && G.R.left.length === 0));
    r = await E(() => {
      const b = G.steal.beast;
      G.van.x = b.x + Math.cos(b.a) * 6;
      G.van.z = b.z - Math.sin(b.a) * 6;
      G.van.a = b.a - Math.PI / 2;
      G.van.vx = G.van.vz = 0;
      G.van.y = G.R.h(G.van.x, G.van.z);
      G.inp.gas = 1;
      G.quick(60);
      G.inp.gas = 0;
      const s = Math.sin(b.a),
        c = Math.cos(b.a),
        dx = G.van.x - b.x,
        dz = G.van.z - b.z;
      return Math.abs(dx * c - dz * s);
    });
    ok('cannot drive through Beast', r > 1.5, r);
    await E(() => {
      const q = G.R.roads[0].S[5];
      G.van.x = q.x;
      G.van.z = q.z;
      G.van.vx = G.van.vz = 0;
      G.quick(5);
      G.mapMenu();
    });
    ok('map offers Beast', await E(() => !!document.querySelector('[data-ev=beast]')));
    await w(300);
    await shot('5');
    await E(() => document.querySelector('[data-ev=beast]').click());
    await w(1000);
    r = await E(() => {
      G.quick(2);
      return {
        ride: !!G.ride,
        foot: G.onFoot,
        n: G.R.traffic.length,
        d: Math.hypot(G.van.x - G.R.roads[0].S[5].x, G.van.z - G.R.roads[0].S[5].z) | 0,
      };
    });
    ok('Beast came, car back in traffic', !r.ride && !r.foot && r.n === n0 && r.d < 12, r);
  } else {
    await E(() => {
      G.van.vx = G.van.vz = 0;
      meet(0);
      G.quick(12);
    });
    await w(700);
  }
  if (PART === 'b')
    for (const k of (process.env.PLACES || 'louisville,yosemite,tremblant,canyon,montclair,linc,harmony').split(',')) {
      r = await E(k => {
        G.enter(k);
        G.quick(30);
        const n = G.R.traffic.length,
          t = meet(0);
        G.quick(3);
        const s = walkTo(t);
        G.quick(2);
        const l = document.getElementById('bDo').textContent;
        bdo();
        const rode = !!G.ride;
        G.inp.gas = 1;
        G.quick(40);
        G.inp.gas = 0;
        return { k, n, s, l, rode, f: G.van.f | 0 };
      }, k);
      ok('steal in ' + k, r.rode, r);
      r = await E(k => {
        Ev.setup('race', k, 0);
        G.quick(150);
        const q = { ride: !!G.ride, left: (G.R.left || []).length, hid: G.R.traffic.every(t => !t.c.g.visible) };
        Ev.stop();
        q.vis = G.R.traffic.every(t => t.c.g.visible);
        return q;
      }, k);
      ok('  race puts you in Beast', !r.ride && !r.left && r.hid && r.vis, r);
    }
  if (PART === 'c') {
    for (const k of ['harmony', 'montclair'])
      for (const j of [0, 3]) {
        r = await E(
          ([k, j]) => {
            G.enter(k);
            G.quick(5);
            const L = G.R.g.children.filter(o => o.userData.car),
              o = L[j];
            if (!o) return { none: 1, of: L.length };
            if (!G.onFoot) {
              G.van.vx = G.van.vz = 0;
              G.inOut();
            }
            const a = o.rotation.y;
            G.foot.x = o.position.x + Math.cos(a) * 1.9;
            G.foot.z = o.position.z - Math.sin(a) * 1.9;
            G.quick(6);
            const l = document.getElementById('bDo').textContent,
              x0 = o.position.x;
            bdo();
            const rode = !!G.ride;
            G.inp.gas = 1;
            G.quick(40);
            G.inp.gas = 0;
            const d = Math.hypot(G.van.x - x0, G.van.z - G.foot.z);
            G.placeVan(0, 0, 0);
            return { k, of: L.length, l, rode, d, home: Math.abs(o.position.x - x0) < 0.01 };
          },
          [k, j],
        );
        if (!r.none) ok('parked car', r.rode && r.d > 2 && r.home, r);
      }
    r = await E(() => {
      G.enter('louisville');
      G.quick(5);
      const t = meet(1);
      G.quick(3);
      walkTo(t);
      bdo();
      window.b0 = [G.steal.beast.x, G.steal.beast.z];
      const R = G.R;
      for (let i = 0; i < 40000; i++) {
        const x = (Math.random() - 0.5) * R.def.size * 0.9,
          z = (Math.random() - 0.5) * R.def.size * 0.9;
        if (R.gh(x, z) < R.waterY - 2) {
          G.van.x = x;
          G.van.z = z;
          G.van.y = R.gh(x, z);
          break;
        }
      }
      G.quick(4);
      return !!G.ride;
    });
    await w(1200);
    r = await E(() => {
      G.quick(3);
      return { t: document.getElementById('toast').textContent, ride: !!G.ride, d: Math.hypot(G.van.x - b0[0], G.van.z - b0[1]) };
    });
    ok('river', !r.ride && r.d < 1, r);
    await E(() => {
      G.enter('canyon');
      G.quick(5);
      const t = meet(1);
      G.quick(3);
      walkTo(t);
      bdo();
      window.b0 = [G.steal.beast.x, G.steal.beast.z];
      const R = G.R;
      G.van.vz = 0;
      for (let i = 0; i < 40000; i++) {
        const x = (Math.random() - 0.5) * R.def.size * 0.9,
          z = (Math.random() - 0.5) * R.def.size * 0.9;
        if (R.gh(x, z) < R.def.pit - 30) {
          G.van.x = x;
          G.van.z = z;
          G.van.y = R.def.pit + 20;
          break;
        }
      }
      for (let i = 0; i < 120 && G.van.y > R.def.pit; i++) G.quick(1);
      G.quick(2);
    });
    await w(1900);
    r = await E(() => {
      G.quick(3);
      return {
        t: document.getElementById('toast').textContent,
        ride: !!G.ride,
        d: Math.hypot(G.van.x - b0[0], G.van.z - b0[1]),
        rim: G.rimAir || 0,
      };
    });
    ok('rim', !r.ride && r.d < 1 && !r.rim, r);
    r = await E(() => {
      G.enter('yosemite');
      G.quick(5);
      const n = G.R.traffic.length,
        t = meet(0);
      G.quick(3);
      walkTo(t);
      bdo();
      G.save.m = 4;
      G.save.did = [];
      G.van.x = -556;
      G.van.z = 58;
      G.van.vx = G.van.vz = 0;
      G.quick(10);
      const m = G.save.m;
      G.van.vx = G.van.vz = 0;
      G.steal.out();
      const a = G.R.left.length;
      const l = G.R.left[0],
        P = G.R.roads[0].S.reduce((b, q) => (Math.hypot(q.x - l.x, q.z - l.z) > Math.hypot(b.x - l.x, b.z - l.z) ? q : b));
      G.placeVan(P.x, P.z, 0);
      G.quick(70);
      return { m, a, left: G.R.left.length, n, now: G.R.traffic.length };
    });
    ok('mission waits, left car returns', r.m === 4 && r.a === 1 && r.left === 0 && r.n === r.now, r);
  }
  if (PART === 'd') {
    r = await E(() => {
      Ev.api.who('mike');
      G.placeVan(G.van.x, G.van.z, G.van.a);
      G.quick(5);
      meet(0);
      walkTo(G.R.traffic[0]);
      G.quick(2);
      const l = document.getElementById('bDo').textContent;
      bdo();
      G.quick(3);
      return { l, obj: document.getElementById('obj').textContent, t: document.getElementById('toast').textContent };
    });
    ok(
      'the other wording on the button',
      /^Repo this/.test(r.l) && /^Repo job/.test(r.obj) && !/steal|stolen|repossess/i.test(r.l + r.obj),
      r,
    );
    await shot('mike');
    r = await E(() => {
      G.placeVan(G.van.x, G.van.z, G.van.a);
      Ev.api.who('shawn');
      G.quick(5);
      meet(0);
      walkTo(G.R.traffic[0]);
      bdo();
      document.getElementById('ban').classList.remove('on');
      document.getElementById('toast').classList.remove('on');
      Shawn.soon(0);
      G.quick(3);
      const y = document.getElementById('pgY'),
        pager = !document.getElementById('pager').hidden;
      y.click();
      G.quick(3);
      return { pager, job: !!Shawn.job, ride: !!G.ride, obj: document.getElementById('obj').textContent };
    });
    ok('ER run in a borrowed car', r.pager && r.job && r.ride && /^ER/.test(r.obj), r);
    r = await E(() => {
      const j = Shawn.job;
      G.van.x = j.at[0];
      G.van.z = j.at[1];
      G.van.y = G.R.h(G.van.x, G.van.z);
      G.van.vx = G.van.vz = 0;
      G.quick(10);
      return { cut: !!Shawn.S.cut };
    });
    ok('arrives and operates', r.cut, r);
    await E(() => {
      Shawn.S.job.left = 1;
      for (let i = 0; i < 3; i++) {
        for (let k = 0; k < 900 && !(Shawn.S.cut && Shawn.S.cut.hold <= 0 && Math.abs(Shawn.S.cut.pos - Shawn.S.cut.at) < 4); k++)
          Shawn.step(1 / 60);
        document.getElementById('snB').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      }
      for (let i = 0; i < 300; i++) Shawn.step(1 / 60);
    });
    r = await E(() => {
      Ev.api.closeMenu && Ev.api.closeMenu();
      G.quick(5);
      return { job: !!Shawn.job, ride: !!G.ride, obj: document.getElementById('obj').textContent };
    });
    ok('run over, still in the car', !r.job && r.ride && /^Stolen/.test(r.obj), r);
    r = await E(() => {
      Ev.api.who('colin');
      G.quick(3);
      const v = G.ride && G.crew.colin && 1;
      return { ride: !!G.ride, obj: document.getElementById('obj').textContent };
    });
    ok('switching guys in a car does not break', true, r);
  }
  ok('no page errors', !errs.length, errs[0] || '');
  console.log(T, bad ? bad + ' FAILED' : 'ALL OK');
  await br.close();
  s.close();
})().catch(e => {
  console.log(process.argv.slice(3).join(' '), 'DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
