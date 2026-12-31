// rooms.js FOLDER gl|gpu size : two phones share a room by the real buttons, look at the faces, vote and race, then come back to the list
const { serve, open, sizes } = require('./lib.js'),
  { broker } = require('./broker.js'),
  fs = require('fs');
const [, , dir, g = 'gl', size = 'phone'] = process.argv,
  T = `[room ${g} ${size}]`;
let bad = 0,
  err = new Set();
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const t0 = Date.now(),
    log = (...a) => console.log(T, ((Date.now() - t0) / 1000).toFixed(1), ...a),
    ok = (c, m) => {
      log(c ? 'ok ' : 'BAD', m);
      if (!c) bad++;
    };
  const s = await serve(dir),
    url = `http://localhost:${s.address().port}/`,
    q = await broker(),
    { b } = await open(g === 'gpu', size, [
      '--disable-features=WebRtcHideLocalIpsWithMdns',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ]);
  const net = { relays: [q.url], stun: [], rtc: true, vote: 15, next: 60, load: 30, late: 40 };
  const mk = async (name, hash) => {
    const c = await b.createBrowserContext(),
      p = await c.newPage();
    await p.setViewport(sizes[size]);
    p.on('pageerror', e => {
      const m = name + ' ' + (e.stack || e.message).slice(0, 260);
      if (!err.has(m)) {
        err.add(m);
        bad++;
        console.log(T, 'PAGE ERR', m);
      }
    });
    await p.evaluateOnNewDocument(fs.readFileSync(__dirname + '/gpushim.js', 'utf8'));
    if (g !== 'gpu')
      await p.evaluateOnNewDocument(() => {
        try {
          Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined });
        } catch (e) {}
      });
    await p.evaluateOnNewDocument(n => {
      window.BEAST_NET = n;
    }, net);
    await p.goto(url + hash);
    await p.waitForFunction('window.G&&G.ready&&!document.getElementById("play").disabled', { timeout: 80000 });
    await p.evaluate(() => {
      G.manual = true;
      let l = performance.now();
      setInterval(() => {
        const n = performance.now();
        let k = Math.min(6, Math.round((n - l) / 33.3));
        l += k * 33.3;
        if (n - l > 300) l = n;
        if (k) G.quick(k);
      }, 30);
    });
    return p;
  };
  const click = (p, q) =>
    p.evaluate(q => {
      const n = document.querySelector(q);
      if (!n) throw new Error('none ' + q);
      n.click();
    }, q);
  const K = +(process.env.N || 3),
    rt = async (p, sel) => {
      let q = null;
      for (let i = 0; i < 5 && !q; i++) {
        const h = await p.$(sel);
        if (!h) throw new Error('none ' + sel);
        await h.evaluate(e => e.scrollIntoView({ block: 'center' }));
        q = await h.boundingBox();
        if (!q) console.log('list was redrawn under the finger, again');
      }
      await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2);
    },
    shot = (p, n) => p.screenshot({ path: require('./lib').out(`vr_${g}_${size}${process.env.ROOM || ''}_${n}.png`) }).catch(() => {});
  const A = await mk('A', '#race=' + (process.env.ROOM || 'new'));
  await rt(A, '#play');
  await A.waitForSelector('#net .folks', { timeout: 60000 });
  const h = await A.evaluate(() => location.hash),
    L = [A];
  for (let i = 1; i < K; i++) {
    const p = await mk('P' + i, h);
    L.push(p);
    if (i === 1) await shot(p, 'title');
    await rt(p, '#play');
    await p.waitForSelector('#net .folks', { timeout: 60000 });
    log('phone', i + 1, 'went straight into the room');
  }
  await Promise.all(
    L.map(p => p.waitForFunction(k => document.querySelectorAll('#net .folks:not(.pick)>div').length === k, { timeout: 60000 }, K)),
  );
  ok(true, 'all in the list');
  await w(3000);
  const say = p => p.evaluate(() => document.getElementById('netT')?.textContent + ' ' + document.getElementById('netSay')?.textContent);
  for (let r = 1; r <= 2; r++) {
    for (let i = 0; i < K - 1; i++) await rt(L[i], '[data-ev^="net:vote:"]');
    await w(1500);
    log('first sees', await say(A));
    await A.evaluate(() => {
      document.getElementById('menu').scrollTop = 0;
    });
    await shot(A, 'wait' + r);
    await A.evaluate(() => {
      const e = document.querySelector('[data-ev="net:go"]');
      e && e.scrollIntoView({ block: 'center' });
    });
    await shot(A, 'go' + r);
    if (r === 2) await rt(A, '#menu .x');
    await rt(L[K - 1], '[data-ev^="net:vote:"]');
    await w(700);
    log('then', await say(L[K - 1]));
    await shot(L[K - 1], 'count' + r);
    if (r === 2) await shot(A, 'closed');
    const t = Date.now();
    await A.waitForFunction(() => Ev.on && Ev.on.net && Ev.on.ph === 'count', { timeout: 60000 });
    await w(300);
    log('start line', await A.evaluate(() => document.getElementById('netBig')?.innerText.replace(/\n/g, ' ')));
    await shot(A, 'line' + r);
    await Promise.all(L.map(p => p.waitForFunction(() => Ev.on && Ev.on.net && Ev.on.ph === 'go', { timeout: 80000 })));
    ok(true, 'race ' + r + ' at ' + (await A.evaluate(() => G.rid)) + ' ' + ((Date.now() - t) / 1000).toFixed(1) + ' s');
    ok(
      await A.evaluate(() => {
        const e = document.getElementById('netBig');
        return !e || e.hidden;
      }),
      'countdown gone',
    );
    for (const [i, p] of L.entries())
      await p.evaluate(i => {
        const on = Ev.on,
          s = on.C.end - 8 - i * 25,
          q = on.C.at(s);
        on.ps = s;
        G.placeVan(q.x, q.z, q.a);
        G.van.f = 9;
        if (!window.__gas)
          window.__gas = setInterval(() => {
            if (Ev.on) G.inp.gas = 1;
          }, 50);
      }, i);
    await A.waitForFunction(n => Ev.net.room.S.n === n, { timeout: 60000 }, r + 1);
    await Promise.all(
      L.map(p => p.waitForFunction(() => document.getElementById('net') && !document.getElementById('menu').hidden, { timeout: 30000 })),
    );
    ok(true, 'race ends, list is back');
    await w(600);
    await shot(A, 'after' + r);
    const way = await A.evaluate(() => { const f = document.querySelector('.folks'); f && f.scrollIntoView({ block: 'center' }); return [...document.querySelectorAll('.folks .way')].map(e => e.textContent).join(' '); });
    ok(/^direct( direct)*$/.test(way), 'names say ' + way);
    await shot(A, 'names' + r);
    log(await say(A));
  }
  console.log(T, bad ? 'FAILED ' + bad : 'ALL OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log(T, 'FAIL', String(e.stack || e).slice(0, 400));
  process.exit(1);
});
