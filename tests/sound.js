// sound.js FOLDER gl|gpu size : how loud the game and its radio really are, driving, by room link, in a race and after it, and whether sound comes back when something stops it
const { serve, open, sizes } = require('./lib.js'),
  { broker } = require('./broker.js'),
  fs = require('fs');
const [, , dir, g = 'gl', size = 'phone'] = process.argv,
  T = `[sound ${g} ${size}]`,
  OLD = !!process.env.OLD;
let bad = 0;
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
      '--autoplay-policy=user-gesture-required',
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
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
      bad++;
      console.log(T, 'PAGE ERR', name, (e.stack || e.message).slice(0, 300));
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
      window.__types = ['auto'];
      let v = 'auto';
      Object.defineProperty(navigator, 'audioSession', {
        value: {
          get type() {
            return v;
          },
          set type(x) {
            v = x;
            __types.push(x);
          },
        },
      });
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
  const tapAt = async (p, sel) => {
    const h = await p.$(sel);
    if (!h) throw new Error('none ' + sel);
    await h.evaluate(e => e.scrollIntoView({ block: 'center' }));
    const q = await h.boundingBox();
    await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2);
  };
  // loudness: all of it and the radio by itself, over two seconds
  const loud = p =>
    p.evaluate(
      () =>
        new Promise(r => {
          const c = Snd.ctx;
          if (!c) return r({ state: 'none', all: 0, radio: 0 });
          const mk = n => {
              const a = c.createAnalyser();
              a.fftSize = 2048;
              n.connect(a);
              return a;
            },
            A = mk(Snd.out),
            M = mk(Snd.mg),
            d = new Float32Array(2048),
            e = [0, 0];
          let k = 0;
          const t = setInterval(() => {
            [A, M].forEach((a, i) => {
              a.getFloatTimeDomainData(d);
              e[i] += d.reduce((s, x) => s + x * x, 0) / 2048;
            });
            if (++k > 40) {
              clearInterval(t);
              r({
                state: c.state,
                type: navigator.audioSession.type,
                all: +Math.sqrt(e[0] / k).toFixed(3),
                radio: +Math.sqrt(e[1] / k).toFixed(3),
                gain: +Snd.out.gain.value.toFixed(2),
              });
            }
          }, 50);
        }),
    );
  const hear = async (p, what, min = 0.005) => {
    const l = await loud(p);
    ok(l.state === 'running' && l.radio > min, what + ' ' + JSON.stringify(l));
    return l;
  };
  const A = await mk('host', '#race=newtalk');
  await tapAt(A, '#play');
  await A.waitForSelector('#net .folks', { timeout: 60000 });
  await hear(A, 'host in the room list');
  const h = await A.evaluate(() => location.hash),
    B = await mk('guest', h);
  await tapAt(B, '#play');
  await B.waitForSelector('#net .folks', { timeout: 60000 });
  await hear(B, 'guest who came by link');
  const L = [A, B];
  await Promise.all(
    L.map(p => p.waitForFunction(() => document.querySelectorAll('#net .folks:not(.pick)>div').length === 2, { timeout: 60000 })),
  );
  await w(2500);
  for (let r = 1; r <= 2; r++) {
    for (const p of L) await tapAt(p, '[data-ev^="net:vote:"]');
    await Promise.all(L.map(p => p.waitForFunction(() => Ev.on && Ev.on.net && Ev.on.ph === 'go', { timeout: 80000 })));
    await w(500);
    for (const [i, p] of L.entries()) await hear(p, (i ? 'guest' : 'host') + ' in race ' + r + ' at ' + (await p.evaluate(() => G.rid)));
    if (r === 2 && !OLD) {
      await B.evaluate(() => {
        const c = Snd.ctx;
        window.__old = c;
        c.suspend();
        c.resume = () => new Promise(() => {});
      });
      await w(3400);
      ok(
        await B.evaluate(() => {
          const e = document.getElementById('sndOff');
          return e && !e.hidden;
        }),
        'says there is no sound',
      );
      await B.screenshot({ path: require('./lib').out(`snd_${g}_${size}.png`) });
      await tapAt(B, '#sndOff');
      await w(900);
      await tapAt(B, '#sndOff');
      await w(700);
      ok(
        await B.evaluate(() => Snd.ctx !== __old && __old.state === 'closed' && document.getElementById('sndOff').hidden),
        'two taps start sound over, note gone',
      );
      await hear(B, 'guest after that');
    }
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
    await w(700);
    for (const [i, p] of L.entries()) await hear(p, (i ? 'guest' : 'host') + ' after race ' + r);
  }
  // something else stops the sound, then any tap or coming back
  await A.evaluate(() => Snd.ctx.suspend());
  await w(200);
  await A.touchscreen.tap(20, 20);
  await w(500);
  await hear(A, 'back on the next tap');
  await A.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await w(500);
  ok((await A.evaluate(() => Snd.ctx.state)) === 'suspended', 'quiet while the game is in the background');
  await A.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await w(500);
  await hear(A, 'back after another app');
  await tapAt(A, '#mic');
  await w(2500);
  const v = await loud(A);
  log('mic on', JSON.stringify(v));
  ok(v.type === 'play-and-record' || OLD, 'mic on');
  await tapAt(A, '#mic');
  await w(1200);
  const o = await hear(A, 'mic off again');
  ok(o.type === (OLD ? 'auto' : 'playback') && o.gain > 0.78, 'full volume again');
  if (!OLD) {
    const n = await A.evaluate(() => {
      const o = [];
      document.getElementById('menu').querySelector('.x')?.click();
      for (let i = 0; i < 4; i++) {
        document.getElementById('bRadio').click();
        o.push(Snd.station + navigator.audioSession.type);
      }
      return o.join();
    });
    ok(n === '1playback,2playback,3ambient,0playback', 'radio off lets other music play: ' + n);
  }
  log('types', await A.evaluate(() => __types.join()), '|', await B.evaluate(() => __types.join()));
  console.log(T, bad ? 'FAILED ' + bad : 'ALL OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log(T, 'FAIL', String(e.stack || e).slice(0, 400));
  process.exit(1);
});
