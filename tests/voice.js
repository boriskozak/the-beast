// voice.js FOLDER gl|gpu size lobby|race [talk] : three phones in an ordinary room, or in a talk room, where the voice lines are up before anybody taps. C refuses the microphone
const { serve, open, sizes } = require('./lib.js'),
  { broker } = require('./broker.js'),
  fs = require('fs');
const [, , dir, g = 'gl', size = 'phone', part = 'lobby', kind = 'plain'] = process.argv,
  talk = kind === 'talk',
  T = `[voice ${part} ${kind} ${g} ${size}]`;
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
    { b, p: p0 } = await open(g === 'gpu', size, [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-features=WebRtcHideLocalIpsWithMdns',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ]);
  const net = { relays: [q.url], stun: [], rtc: true, vote: 6, next: 8, load: 25, late: 20 };
  const mk = async (name, hash, deny) => {
    const c = await b.createBrowserContext(),
      p = await c.newPage();
    await p.setViewport(sizes[size]);
    p.on('pageerror', e => {
      bad++;
      console.log(T, name, 'PAGE ERR', (e.stack || e.message).slice(0, 400));
    });
    await p.evaluateOnNewDocument(fs.readFileSync(__dirname + '/gpushim.js', 'utf8'));
    if (g !== 'gpu')
      await p.evaluateOnNewDocument(() => {
        try {
          Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined });
        } catch (e) {}
      });
    await p.evaluateOnNewDocument(
      (net, deny) => {
        window.BEAST_NET = net;
        window.__ask = 0;
        const md = navigator.mediaDevices;
        if (md) {
          const g = md.getUserMedia.bind(md);
          md.getUserMedia = c => {
            window.__ask++;
            return deny ? Promise.reject(new DOMException('no', 'NotAllowedError')) : g(c);
          };
        }
      },
      net,
      !!deny,
    );
    await p.goto(url + hash);
    return p;
  };
  const ready = async p => {
    await p.waitForFunction('window.G&&G.ready&&!document.getElementById("play").disabled', { timeout: 90000 });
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
  };
  const click = (p, q) =>
    p.evaluate(q => {
      const n = document.querySelector(q);
      if (!n) throw new Error('none ' + q);
      n.click();
    }, q);
  const mic = p =>
      p.evaluate(() => {
        const m = document.getElementById('mic');
        return m && !m.hidden ? m.className + '|' + m.textContent : 'none';
      }),
    track = p => p.evaluate(() => (Ev.net.voice.T.stream ? 'live' : 'let go')),
    id = p => p.evaluate(() => Ev.net.room.id);
  const heard = p =>
    p.evaluate(async () => {
      const o = {};
      for (const p of Object.values(Ev.net.room.P)) {
        if (!p.voice) continue;
        let e = 0,
          by = 0;
        (await p.voice.pc.getStats()).forEach(r => {
          if (r.type === 'inbound-rtp') {
            e = r.totalAudioEnergy || 0;
            by = r.bytesReceived;
          }
        });
        o[p.id] = [+e.toFixed(4), by, p.voice.up, p.voice.el && !p.voice.el.paused];
      }
      return o;
    });
  const up = (p, n) =>
    p.waitForFunction(n => Object.values(Ev.net.room.P).filter(p => p.voice && p.voice.up).length === n, { timeout: 25000 }, n);
  const shot = (p, n) => p.screenshot({ path: require('./lib').out(`v_${n}_${g}_${size}.png`) }).catch(() => {});
  const A = await mk('A', talk ? '#race=newtalk' : '#race=new');
  await ready(A);
  await click(A, '#play');
  await A.waitForSelector('#net .folks', { timeout: 20000 });
  const h = await A.evaluate(() => location.hash);
  {
    ok(/^#race=talk/.test(h) === talk, 'room link ' + h.replace(/=.*/, ''));
    const [B, C] = await Promise.all([mk('B', h), mk('C', h, true)]);
    await Promise.all([ready(B), ready(C)]);
    await click(B, '#play');
    await click(C, '#play');
    await Promise.all([A, B, C].map(p => p.waitForFunction(() => Object.values(Ev.net.room.P).filter(p => p.in).length === 3 && document.getElementById('mic') && !document.getElementById('mic').hidden, { timeout: 25000 })));
    if (talk) await Promise.all([A, B, C].map(p => up(p, 2)));
    else await w(1500);
    ok((await Promise.all([A, B, C].map(p => p.evaluate(() => Object.values(Ev.net.room.P).filter(p => p.voice).length)))).join() === (talk ? '2,2,2' : '0,0,0'), talk ? 'everyone linked to everyone' : 'no voice line before the first tap');
    ok((await Promise.all([A, B, C].map(p => p.evaluate(() => __ask)))).join() === '0,0,0', 'nobody asked for the mic on joining');
    log('buttons', await mic(A), '/', await mic(C));
    const ia = await id(A),
      ib = await id(B);
    if (part === 'lobby') {
      const q0 = await heard(B);
      await w(1500);
      const q1 = await heard(B);
      ok(!talk || q1[ia][0] === q0[ia][0], 'silence while muted');
      await shot(B, 'off');
      await click(A, '#mic');
      await B.waitForFunction(() => /talking smack/.test(document.getElementById('mic').textContent), { timeout: 9000 });
      ok(true, 'B sees: ' + (await mic(B)));
      await shot(B, 'hot');
      await w(2500);
      const h2 = await heard(B),
        h3 = await heard(C);
      ok(h2[ia][0] > (talk ? q1[ia][0] : 0) && h2[ia][3], 'B hears A ' + JSON.stringify(h2[ia]));
      ok(h3[ia][0] > 0, 'C hears A with no mic');
      log('A', await mic(A));
      await shot(A, 'on');
      await click(B, '#mic');
      await w(2500);
      ok((await heard(A))[ib][0] > 0, 'A hears B');
      await click(C, '#mic');
      await w(500);
      ok(/smack|answer|off/i.test(await mic(C)), 'C refused, still listening: ' + (await mic(C)));
      log('C toast', await C.evaluate(() => document.getElementById('toast').textContent));
      await click(A, '#mic');
      await w(200);
      ok((await track(A)) === 'let go', 'A muted, mic let go');
      await w(1000);
      const m0 = (await heard(B))[ia];
      await w(1500);
      const m1 = (await heard(B))[ia];
      ok(m1[0] - m0[0] < 1e-4, 'B hears nothing from muted A');
      await B.evaluate(() => {
        Object.defineProperty(document, 'hidden', { get: () => true, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      ok((await track(B)) === 'let go', 'leaving the page lets the mic go');
      await C.evaluate(() => {
        Ev.net.open();
      });
      await w(300);
      await click(C, '[data-ev="net:leave"]').catch(() => log('no leave button'));
      await w(600);
      ok(
        (await mic(C)) === 'none' && (await C.evaluate(() => document.querySelectorAll('audio').length)) === 0,
        'after leaving: no button, no sound left',
      );
    } else {
      const tt = Date.now();
      await click(B, '#mic');
      await up(B, 2);
      ok(true, 'voice up ' + (Date.now() - tt) + ' ms after the tap');
      await A.evaluate(() => {
        document.querySelector(`[data-ev="net:vote:${Ev.net.room.S.opts[0]}"]`).click();
        document.querySelector('[data-ev="net:go"]').click();
      });
      await Promise.all([A, B, C].map(p => p.waitForFunction(() => Ev.on && Ev.on.net && Ev.on.ph === 'go', { timeout: 60000 })));
      await w(1500);
      log('racing', await mic(A), '/', await mic(B), '/', await mic(C));
      ok(/smack|answer/.test(await mic(A)), 'A gets the prompt during the race');
      const a0 = (await heard(A))[ib];
      await w(2000);
      ok((await heard(A))[ib][0] > a0[0], 'A still hears B in the race');
      log('game sound', await A.evaluate(() => (Snd.out ? +Snd.out.gain.value.toFixed(2) : 'no sound here')));
      await A.evaluate(() => G.step(1));
      await shot(A, 'race');
    }
  }
  console.log(T, bad ? 'FAILED ' + bad : 'ALL OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log(T, 'FAIL', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
