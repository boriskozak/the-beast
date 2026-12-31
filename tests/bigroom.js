// bigroom.js FOLDER [N] [sleep] : N phones tap the same ready-made room link that nobody opened first, at different times. One leaves and comes back, one drops off without a word.
// Two races. Then the room is empty for five hours (clocks moved on) and three phones use the same link again. sleep: phone 1 stays in the room asleep through those hours and wakes up later
const { serve, open, sizes } = require('./lib.js'),
  { broker } = require('./broker.js'),
  fs = require('fs'),
  crypto = require('crypto');
const [, , dir, NN = '8', mode = ''] = process.argv,
  K = +NN;
let bad = 0;
const err = new Set(),
  w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t0 = Date.now(),
    log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a),
    good = (c, m) => {
      log(c ? '+ ' : 'BAD', m);
      if (!c) bad++;
    };
  const code = [...crypto.randomBytes(14)].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  const s = await serve(dir),
    url = `http://localhost:${s.address().port}/#race=${code}`,
    q = await broker(),
    { b } = await open(false, 'tiny', [
      '--disable-features=WebRtcHideLocalIpsWithMdns',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ]);
  const net = { relays: [q.url], stun: [], rtc: mode !== 'relay', vote: 15, next: 90, load: 60, late: 60 };
  let off = 0;
  const mk = async i => {
    const c = await b.createBrowserContext(),
      p = await c.newPage();
    p.n = i;
    p.ctx = c;
    await p.setViewport(sizes.tiny);
    p.on('pageerror', e => {
      const m = (e.stack || e.message).slice(0, 260);
      if (!err.has(m)) {
        err.add(m);
        bad++;
        console.log('PAGE ERR', i, m);
      }
    });
    await p.evaluateOnNewDocument(
      (n, o) => {
        window.__off = o;
        const f = Date.now.bind(Date);
        Date.now = () => f() + window.__off;
        Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined });
        window.BEAST_NET = n;
      },
      net,
      off,
    );
    return p;
  };
  const go = async p => {
    await p.goto(url);
    await p.waitForFunction('window.G&&G.ready&&!document.getElementById("play").disabled', { timeout: 180000, polling: 300 });
    p.word = await p.evaluate(() => document.getElementById('play').textContent);
    await p.evaluate(() => {
      G.Quality.top = G.Quality.min = 0.2;
      G.Quality.set(0.2);
      G.manual = true;
      Calls.soon(1e6);
      Shawn.soon(1e6);
      let l = performance.now();
      setInterval(() => {
        const n = performance.now();
        let k = Math.min(6, Math.round((n - l) / 33.3));
        l += k * 33.3;
        if (n - l > 300) l = n;
        if (k) G.quick(k);
      }, 60);
      document.getElementById('play').click();
    });
    await p.waitForSelector('#net .folks', { timeout: 60000 });
    return p;
  };
  const st = p =>
    p.evaluate(() => {
      const R = Ev.net.room,
        S = R && R.S;
      return R
        ? {
            folk: document.querySelectorAll('#net .folks:not(.pick)>div').length,
            by: S && S.by,
            n: S && S.n,
            ph: S && S.ph,
            id: R.id,
            term: S && S.term,
            run: S && S.run.length,
            slots: S ? Object.keys(S.slots).length : 0,
            say: (document.getElementById('netT')?.textContent || '') + ' ' + (document.getElementById('netSay')?.textContent || ''),
          }
        : null;
    });
  const same = async (L, k, m) => {
    const r = await Promise.all(
      L.map(p =>
        p
          .waitForFunction(
            k => {
              const R = Ev.net.room;
              return R && R.S && document.querySelectorAll('#net .folks:not(.pick)>div').length === k;
            },
            { timeout: 60000, polling: 300 },
            k,
          )
          .then(
            () => 1,
            () => 0,
          ),
      ),
    );
    const a = await Promise.all(L.map(st));
    good(
      r.every(x => x),
      m + ': everyone sees ' + a.map(x => x && x.folk).join(' '),
    );
    good(new Set(a.map(x => x && x.by)).size === 1 && a[0].by, 'one scorekeeper, term ' + a.map(x => x && x.term).join(' '));
    good(new Set(a.map(x => x && x.n)).size === 1, 'same race number ' + a.map(x => x && x.n).join(' '));
  };
  const race = async (L, m) => {
    const n = (await st(L[0])).n;
    for (const p of L) {
      await p.evaluate(() => {
        const o = document.querySelectorAll('[data-ev^="net:vote:"]');
        o[(Math.random() * o.length) | 0].click();
      });
      await w(250);
    }
    const t = Date.now();
    const r = await Promise.all(
      L.map(p =>
        p
          .waitForFunction(() => Ev.on && Ev.on.net && Ev.on.ph === 'go', { timeout: 120000, polling: 200 })
          .then(
            () => 1,
            () => 0,
          ),
      ),
    );
    good(
      r.every(x => x),
      `${m}: started on ${r.filter(x => x).length} of ${L.length} phones after ${((Date.now() - t) / 1000).toFixed(0)} s at ${await L[0].evaluate(() => G.rid)}`,
    );
    const v = await Promise.all(L.map(p => p.evaluate(() => [Ev.on?.vans?.length, Ev.on?.C?.end | 0])));
    good(
      v.every(x => x[0] === L.length - 1),
      'other vans on the grid ' + v.map(x => x[0]).join(' '),
    );
    for (const [i, p] of L.entries())
      await p.evaluate(i => {
        const on = Ev.on;
        if (!on) return;
        const s = on.C.end - 8 - i * 6,
          q = on.C.at(s);
        on.ps = s;
        G.placeVan(q.x, q.z, q.a);
        G.van.f = 9;
        if (!window.__gas)
          window.__gas = setInterval(() => {
            if (Ev.on) G.inp.gas = 1;
          }, 50);
      }, i);
    const e = await Promise.all(
      L.map(p =>
        p
          .waitForFunction(
            n => Ev.net.room.S.n === n && document.getElementById('net') && !document.getElementById('menu').hidden,
            { timeout: 120000, polling: 300 },
            n + 1,
          )
          .then(
            () => 1,
            () => 0,
          ),
      ),
    );
    good(
      e.every(x => x),
      'finished, list is back on ' + e.filter(x => x).length,
    );
    const z = await L[0].evaluate(() => Ev.net.room.S.res.L.map(q => q[2]));
    good(z.length === L.length && z.every(x => x > 0), 'results ' + z.join(' '));
  };
  const one = await go(await mk(1));
  log('button says', one.word);
  await w(9000);
  let a = await st(one);
  good(a && a.by === a.id && a.ph === 'lobby', 'first phone alone in a room nobody made: ' + (a && a.say));
  let L = [one];
  const arrive = async i => {
    await w(Math.random() * 2500);
    const p = await go(await mk(i));
    log('phone', i, 'in');
    return p;
  };
  L = L.concat(await Promise.all([2, 3].map(arrive)));
  L = L.concat(await Promise.all([4, 5].slice(0, K - 3).map(arrive)));
  await same(L, L.length, 'five in');
  await L[2].ctx.close();
  L.splice(2, 1);
  log('phone 3 closed the page');
  await w(1500);
  const c0 = L[2];
  await c0.setOfflineMode(true).catch(() => {});
  if (K > 5) L = L.concat(await Promise.all(Array.from({ length: K - 5 }, (_, i) => i + 6).map(arrive)));
  L.push(await go(await mk('3 again')));
  await c0.setOfflineMode(false).catch(() => {});
  await same(L, K, 'all here, phone 3 back');
  await race(L, 'race 1');
  await w(1500);
  await race(L, 'race 2');
  if (mode === 'sleep') {
    const S = L[0],
      cdp = await S.createCDPSession();
    await cdp.send('Debugger.enable');
    await cdp.send('Debugger.pause');
    S.evaluate(() => 1).catch(() => {});
    for (const p of L.slice(1)) await p.ctx.close();
    log('everybody else left, phone 1 sleeps five hours');
    await w(8000);
    q.drop && q.drop();
    off = 5 * 3600e3;
    L = [];
    for (const i of [11, 12, 13]) L.push(await go(await mk(i)));
    await same(L, 3, 'after five hours');
    log('phone 1 wakes up');
    await cdp.send('Debugger.resume').catch(() => {});
    await cdp.send('Debugger.disable').catch(() => {});
    await S.evaluate(o => {
      window.__off = o;
    }, off);
    L.push(S);
    await w(6000);
    await same(L, 4, 'sleeper back');
    await race(L, 'race with the sleeper');
  } else {
    for (const p of L) await p.ctx.close();
    log('everybody left');
    await w(3000);
    off = 5 * 3600e3;
    L = [];
    for (const i of [11, 12, 13]) L.push(await go(await mk(i)));
    await same(L, 3, 'after five hours empty');
    await race(L, 'race later that day');
  }
  console.log(bad ? 'FAILED ' + bad : 'ALL OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
