// gear.js FOLDER gpu|gl size [OUT]   each character on foot: picks the thing up, uses it, puts it away; button fits; race and room clean
const L = require('./lib');
(async () => {
  const [, , root, g, size = 'phone', O] = process.argv,
    s = await L.serve(root),
    { b: br, p } = await L.open(g === 'gpu', size);
  let bad = 0,
    errs = [],
    r;
  const T = '[' + g + ' ' + size + ']',
    asked = [];
  p.on('request', q => asked.push(q.url().split('/').pop().split('?')[0]));
  p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 300)));
  const w = ms => new Promise(r => setTimeout(r, ms)),
    E = (f, a) => p.evaluate(f, a),
    ok = (n, v, x = '') => {
      if (!v) bad++;
      console.log(T, v ? 'ok' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x).slice(0, 300));
    },
    shot = async n => {
      if (!O) return;
      await E(() => G.step(1));
      await E(() => window.SHOW && SHOW());
      await p.screenshot({ path: `${O}_${n}.png` });
      await E(() => document.getElementById('shot')?.remove());
    };
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&G.folk&&G.crew.shawn&&G.crew.brendan', { timeout: 110000, polling: 200 });
  await E(() => {
    const t = document.getElementById('title');
    G.manual = true;
    G.start();
    if (t) t.style.display = 'none';
    Calls.soon(1e6);
    Shawn.soon(1e6);
    G.quick(40);
    window.txt = id => document.getElementById(id).textContent;
    window.toasts = [];
    new MutationObserver(() => {
      const x = txt('toast');
      if (x && toasts.at(-1) !== x) toasts.push(x);
    }).observe(document.getElementById('toast'), { childList: true, characterData: true, subtree: true });
  });
  ok('not fetched at the start', !asked.includes('gear.js'));
  await E(() => {
    G.van.vx = G.van.vz = 0;
    G.quick(5);
    G.inOut();
    G.quick(40);
  });
  await w(900);
  ok('fetched on the first walk', await E(() => !!G.gear));
  await E(() => {
    G.quick(3);
    window.pr = () => {
      G.gear.press();
    };
    window.spot = () => {
      const V = G.van;
      for (let k = 0; k < 200; k++) {
        const a = k * 2.4,
          d = 9 + k * 0.25,
          x = V.x + Math.sin(a) * d,
          z = V.z + Math.cos(a) * d;
        if (!G.R.hit(x, z, 3) && Math.hypot(x - V.x, z - V.z) > 8 && (G.R.def.frozen || G.R.gh(x, z) > G.R.waterY + 0.3)) {
          G.foot.x = x;
          G.foot.z = z;
          G.foot.y = G.R.h(x, z);
          G.foot.a = a;
          break;
        }
      }
      G.quick(4);
    };
  });
  for (const id of ['jonny', 'boris', 'mike', 'sam', 'colin', 'shawn']) {
    await E(id => {
      G.quick(2);
      if (G.onFoot) G.inOut();
      G.placeVan(G.van.x, G.van.z, G.van.a);
      Ev.api.who(id);
      G.quick(6);
      if (!G.onFoot) G.inOut();
      G.quick(10);
      spot();
    }, id);
    r = await E(() => {
      const b = document.getElementById('bGear'),
        q = b.getBoundingClientRect();
      const over = [...document.querySelectorAll('#hud button,#stick,#pad,#obj,#map,canvas#mini')]
        .filter(o => o !== b && !o.hidden && o.offsetParent && getComputedStyle(o).opacity > 0.1)
        .filter(o => {
          const c = o.getBoundingClientRect();
          return c.width && c.left < q.right - 1 && c.right > q.left + 1 && c.top < q.bottom - 1 && c.bottom > q.top + 1;
        })
        .map(o => o.id);
      return {
        who: G.save.who,
        t: b.textContent,
        hid: b.hidden,
        in: q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight,
        over,
        m: !!G.gear.model,
      };
    });
    ok(id + ' holds it, button fits', !r.hid && r.in && !r.over.length && r.m, r);
    await shot(id + '0');
    if (id === 'jonny') {
      r = await E(() => {
        const g = G.gear.list.jonny;
        g.plant();
        pr();
        const m = g.mark();
        let k = 0;
        for (let i = 0; i < 200; i++) {
          G.quick(1);
          k = G.gear.charge;
          if ((m !== null && Math.abs(k - m) < 0.03) || (m === null && k > 0.6)) break;
        }
        return { m, k };
      });
      await shot('jonny1');
      r.b = await E(() => {
        G.gear.release();
        G.quick(26);
        const t = G.gear.list.jonny.test();
        return !!t.ball;
      });
      await shot('jonny2');
      r.e = await E(() => {
        const s0 = G.save.cash,
          out = [];
        for (let i = 0; i < 700; i++) {
          G.quick(1);
          if (!G.gear.list.jonny.test().ball) break;
        }
        G.quick(5);
        return { ban: txt('ban'), cash: G.save.cash - s0 };
      });
      ok('  swing, flight, landing', r.b && r.e.ban, r);
      await w(1900);
      await E(() => G.quick(60));
    }
    if (id === 'boris') {
      const n = await E(() => G.gear.list.boris.test().n);
      for (let j = 0; j < n; j++) {
        await E(j => {
          spot();
          G.gear.list.boris.pick(j);
          pr();
          G.quick(95);
        }, j);
        if (j !== 2 || 1) await shot('boris' + (j + 1));
        r = await E(() => {
          const y = G.crew.boris.g.position.y - G.foot.y;
          for (let i = 0; i < 400 && G.gear.list.boris.test().job; i++) G.quick(1);
          G.quick(5);
          return {
            lift: +y.toFixed(1),
            done: !G.gear.list.boris.test().job,
            t: txt('toast'),
            dy: Math.abs(G.crew.boris.g.position.y - G.foot.y) < 0.05,
          };
        });
        ok('  job ' + j, r.done && r.dy, r);
      }
    }
    if (id === 'mike') {
      r = await E(() => {
        const l = txt('bGear');
        pr();
        G.quick(240);
        return { l, men: G.gear.list.mike.test().men.length, t: txt('toast') };
      });
      ok('  tube man', r.men === 1, r);
      await shot('mike1');
      r = await E(() => {
        const V = G.van,
          s = Math.sin(V.a),
          c = Math.cos(V.a);
        G.foot.x = V.x + s * 5;
        G.foot.z = V.z + c * 5;
        G.foot.a = V.a + Math.PI;
        G.quick(15);
        const l = txt('bGear');
        pr();
        G.quick(50);
        return { l, tags: G.gear.list.mike.test().tags.length, t: txt('toast') };
      });
      ok('  price on Beast', r.tags === 1, r);
      await E(() => {
        G.cam.yaw = 0;
        G.cam.wa = G.foot.a;
        G.quick(40);
      });
      await shot('mike2');
    }
    if (id === 'sam') {
      r = await E(() => {
        const c = G.save.cash;
        pr();
        G.quick(110);
        const S = G.gear.list.sam.test().signs.length,
          t = txt('toast');
        return { S, t };
      });
      await shot('sam1');
      r.o = await E(() => {
        const c = G.save.cash;
        G.quick(900);
        return { t: txt('toast'), c: G.save.cash - c };
      });
      ok('  sign and offer', r.S === 1 && (await E(() => G.gear.list.sam.test().signs[0].done === 1)), r);
    }
    if (id === 'colin') {
      for (const l of [0, 9]) {
        r = await E(l => {
          const g = G.gear.list.colin;
          g.luck(l);
          for (let i = 0; i < 400 && g.test().act; i++) G.quick(1);
          const c = G.save.cash;
          pr();
          G.quick(110);
          return { t: txt('toast'), c: G.save.cash - c };
        }, l);
        ok('  market ' + (l ? 'up' : 'down'), !!r.t, r);
        await shot('colin' + (l ? 2 : 1));
        await E(() => G.quick(300));
      }
    }
    if (id === 'shawn') {
      r = await E(() => {
        pr();
        G.quick(8);
        return { t: txt('toast') };
      });
      ok('  snip', /Shawn/.test(r.t), r);
      await shot('shawn1');
    }
    r = await E(() => {
      if (G.onFoot) {
        G.placeVan(G.van.x, G.van.z, G.van.a);
      }
      if (G.onFoot) G.inOut();
      G.quick(5);
      return { foot: G.onFoot, hid: document.getElementById('bGear').hidden, m: !!G.gear.model };
    });
    ok('  put away in Beast', r.hid && !r.m, r);
  }
  r = await E(() => {
    Ev.api.who('colin');
    G.quick(3);
    G.gear.list.colin.crash();
    G.quick(120);
    const t = txt('toast');
    const a = G.van.f;
    return { t };
  });
  ok('crash while driving', !!r.t, r);
  for (const k of ['canyon', 'louisville']) {
    r = await E(async k => {
      G.enter(k);
      G.quick(20);
      Ev.api.who('sam');
      G.van.vx = G.van.vz = 0;
      G.quick(3);
      G.inOut();
      G.quick(20);
      spot();
      pr();
      G.quick(120);
      const n = G.gear.list.sam.test().signs.filter(s => s.R === G.R).length;
      Ev.setup('race', k, 0);
      G.quick(200);
      const h = document.getElementById('bGear').hidden,
        m = !!G.gear.model;
      Ev.stop();
      G.quick(5);
      return { n, h, m };
    }, k);
    ok('works in ' + k + ', gone in a race', r.n === 1 && r.h && !r.m, r);
  }
  r = await E(() => {
    G.R;
    Ev.api.who('jonny');
    G.quick(5);
    const c = document.createElement('div');
    whoMenu && 0;
    return 1;
  }).catch(() => 0);
  await E(() => document.getElementById('bWho').click());
  await w(400);
  r = await E(() => [...document.querySelectorAll('.crew small+small')].map(x => x.textContent));
  ok('driver menu says what they carry', r.length >= 6, r);
  if (O) await p.screenshot({ path: O + '_menu.png' });
  console.log(await E(() => JSON.stringify(toasts)));
  ok('no page errors', !errs.length, errs[0] || '');
  console.log(T, bad ? bad + ' FAILED' : 'ALL OK');
  await br.close();
  s.close();
})().catch(e => {
  console.log(process.argv.slice(3).join(' '), 'DIED', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
