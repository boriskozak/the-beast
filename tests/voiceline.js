// voiceline.js FOLDER [hidden|open|blocked|lost] : two phones in a talk room. hidden: own addresses stay hidden until the mic is allowed, as on Safari. blocked: no direct line ever.
// lost: every first voice message goes missing. Prints when the line is up and what the button says
const { serve, open, sizes } = require('./lib.js'),
  { broker } = require('./broker.js'),
  fs = require('fs');
const [, , dir, how = 'hidden'] = process.argv,
  T = `[voiceline ${how}]`;
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let t0 = Date.now();
  const log = (...a) => console.log(T, ((Date.now() - t0) / 1000).toFixed(1), ...a);
  const s = await serve(dir),
    url = `http://localhost:${s.address().port}/`,
    q = await broker(),
    args = [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ];
  if (how !== 'mdns') args.push('--disable-features=WebRtcHideLocalIpsWithMdns');
  const { b } = await open(false, 'phone', args);
  const net = { relays: [q.url], stun: [], rtc: true, vote: 60, next: 8, load: 25, late: 20 };
  const mk = async (name, hash) => {
    const c = await b.createBrowserContext(),
      p = await c.newPage();
    await p.setViewport(sizes.phone);
    p.ctx = c;
    p.on('pageerror', e => log(name, 'PAGE ERR', (e.stack || e.message).slice(0, 400)));
    await p.evaluateOnNewDocument(() => {
      try {
        Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined });
      } catch (e) {}
    });
    await p.evaluateOnNewDocument(
      (net, how) => {
        window.BEAST_NET = net;
        if (how === 'blocked') {
          const f = RTCPeerConnection.prototype.setRemoteDescription;
          RTCPeerConnection.prototype.setRemoteDescription = function (d) {
            return f.call(this, { type: d.type, sdp: d.sdp.replace(/a=candidate:[^\r\n]+\r\n/g, '') });
          };
          RTCPeerConnection.prototype.addIceCandidate = async () => {};
        }
        if (how === 'hidden') {
          /* names ending in .local are not found on this pretend network, and before the first yes that is all there is */
          const f = RTCPeerConnection.prototype.setRemoteDescription,
            a = RTCPeerConnection.prototype.addIceCandidate,
            d = Object.getOwnPropertyDescriptor(RTCPeerConnection.prototype, 'localDescription'),
            hide = s => (window.__yes ? s : s.replace(/(candidate:\S+ \d \S+ \d+ )\S+( \d+ typ host)/g, '$1abc.local$2'));
          Object.defineProperty(RTCPeerConnection.prototype, 'localDescription', {
            get() {
              const q = d.get.call(this);
              if (!q) return q;
              this.__y ??= !!window.__yes;
              return {
                type: q.type,
                sdp: this.__y ? q.sdp : q.sdp.replace(/(candidate:\S+ \d \S+ \d+ )\S+( \d+ typ host)/g, '$1abc.local$2'),
              };
            },
          });
          RTCPeerConnection.prototype.setRemoteDescription = function (d) {
            return f.call(this, { type: d.type, sdp: d.sdp.replace(/a=candidate:[^\r\n]+\.local [^\r\n]+\r\n/g, '') });
          };
          RTCPeerConnection.prototype.addIceCandidate = async function (c) {
            if (/\.local /.test(c.candidate)) return;
            return a.call(this, c);
          };
          const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
          navigator.mediaDevices.getUserMedia = async c => {
            const s = await g(c);
            window.__yes = 1;
            return s;
          };
        }
      },
      net,
      how,
    );
    await p.goto(url + hash);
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
    if (how === 'lost')
      await p.evaluate(() => {
        const N = Ev.net.wire,
          V = Ev.net.voice,
          take = V.take,
          S = new Set();
        V.take = (p, m) => {
          if (/^v[oa]$/.test(m.k) && !S.has(m.k + m.sid)) {
            S.add(m.k + m.sid);
            return;
          }
          return take(p, m);
        };
      });
    return p;
  };
  const click = (p, q) =>
      p.evaluate(q => {
        const n = document.querySelector(q);
        if (!n) throw new Error('none ' + q);
        n.click();
      }, q),
    st = p =>
      p.evaluate(() => {
        const o = Object.values(Ev.net.room.P).filter(p => p.id !== Ev.net.room.id)[0];
        return `${o && o.voice && o.voice.up ? 'UP' : 'not up'} | ${document.getElementById('mic')?.textContent} | ${(document.getElementById('micnote') && !document.getElementById('micnote').hidden ? document.getElementById('micnote').textContent : '').replace(/\n/g, ' / ')}`;
      });
  const A = await mk('A', '#race=newtalk');
  await click(A, '#play');
  await A.waitForFunction(() => /^#race=talk/.test(location.hash), { timeout: 20000 });
  const B = await mk('B', await A.evaluate(() => location.hash));
  await click(B, '#play');
  await B.waitForFunction(() => Ev.net.room && Object.keys(Ev.net.room.P).length > 1, { timeout: 20000 });
  t0 = Date.now();
  const watch = async n => {
    let o = '';
    for (let i = 0; i < n * 4; i++) {
      const k = `A ${await st(A)}  B ${await st(B)}`;
      if (k !== o) {
        log(k);
        o = k;
      }
      await w(250);
    }
  };
  await watch(10);
  log('A allows the mic');
  await A.ctx.overridePermissions(url.slice(0, -1), ['microphone']);
  await click(A, '#mic');
  await watch(how === 'blocked' ? 75 : 14);
  const hear = await B.evaluate(async () => {
    const o = Object.values(Ev.net.room.P).filter(p => p.id !== Ev.net.room.id)[0];
    if (!o.voice) return 'no line';
    let e = 0;
    (await o.voice.pc.getStats()).forEach(r => {
      if (r.type === 'inbound-rtp') e = r.totalAudioEnergy || 0;
    });
    return e;
  });
  log('B hears', hear);
  await B.screenshot({ path: require('./lib').out(`voice_${how}.png`) });
  await b.close();
  process.exit();
})().catch(e => {
  console.log(T, 'FAIL', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
