// lite.js : light phones for the room tests. The real js/online.js with a stand-in for the 3D game, so nine of them fit on one computer
// start(FOLDER, [OLDFOLDER], onerror) gives { q, b, mk }: the local relay, the browser, and mk(hash, options) that opens a phone. old: 1 uses the second folder
const { broker } = require('./broker.js'),
  { open } = require('./lib.js'),
  fs = require('fs'),
  http = require('http');
const stub = () => {
  const w = window;
  w.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  w.lerp = (a, b, k) => a + (b - a) * k;
  w.CREW = ['colin', 'sam', 'mike'].map(id => ({ id, name: id[0].toUpperCase() + id.slice(1) }));
  const O = [
    'harmony',
    'louisville',
    'yosemite',
    'tremblant',
    'canyon',
    'montclair',
    'linc',
    'princeton',
    'venice',
    'rockville',
    'cartagena',
  ];
  w.REGIONS = {};
  w.COURSE = {};
  for (const r of O) {
    REGIONS[r] = { name: r };
    COURSE[r] = { name: r + ' loop' };
  }
  w.Upd = { v: 1, next: null, check() {} };
  w.Snd = { blip() {}, session() {}, wake() {} };
  w.Shawn = { online: () => '' };
  w.__toast = [];
  const $ = i => document.getElementById(i);
  w.G = {
    mode: 'play',
    rid: 'harmony',
    R: { h: () => 0, g: {} },
    van: { x: 0, y: 0, z: 0, a: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, roll: 0 },
    save: { who: 'colin', cash: 3000 },
    faces: {},
    crew: {},
  };
  w.LOADMS = 700;
  const api = {
    G,
    save: G.save,
    busy: () => !!w.__busy,
    setBusy: v => (w.__busy = v),
    fade: f => setTimeout(f, 50),
    toast: t => __toast.push(t),
    banner() {},
    earn(v) {
      G.save.cash += v;
    },
    free() {},
    store() {},
    who(r) {
      G.save.who = r;
    },
    menu(h, b) {
      $('menu').innerHTML = h + b;
      $('menu').hidden = false;
    },
    closeMenu() {
      $('menu').hidden = true;
    },
    async travel(id) {
      await new Promise(r => setTimeout(r, w.LOADMS));
      G.rid = id;
    },
    start() {
      G.mode = 'play';
      Ev.net.started();
    },
  };
  w.Ev = {
    api,
    COURSE,
    ORDER: O,
    on: null,
    show: null,
    stop() {
      const o = Ev.on;
      Ev.on = null;
      o && o.net.stopped(o);
    },
    path: () => ({ s0: 0, end: 100, at: () => ({ x: 0, z: 0, a: 0 }), find: () => [0, 0] }),
    rival: () => ({ g: { parent: null }, wheels: [] }),
    setup(k, rid, l, c, net) {
      Ev.on = { kind: k, rid, net, ph: 'count', time: 0, ps: 0, C: Ev.path(), vans: [], fin: [] };
      __races.push([net.n, rid, G.save.cash]);
    },
  };
  w.__races = [];
  w.__times = [];
  setInterval(() => {
    const o = Ev.on;
    if (!o) return;
    if (o.ph === 'count') {
      if (o.net.clock() > 3.6) {
        o.ph = 'go';
        __times.push(Date.now());
      }
    } else if (o.ph === 'go') {
      o.time = o.net.time();
      if (o.time > (w.RACE || 2)) {
        o.ph = 'done';
        o.net.cross(o);
        setTimeout(() => {
          if (Ev.on === o) o.net.finish(o);
        }, 300);
      }
    }
  }, 30);
};
const page = (f, v) =>
  `<!doctype html><body><div id="menu" hidden></div><div id="tl"></div><div id="go"><button id="play"></button></div><span id="evName"></span><script>(${stub})()</script><script>${fs.readFileSync(f + '/js/online.js', 'utf8')};${v ? fs.readFileSync(f + '/js/voice.js', 'utf8') : ''};Ev.net.ready();document.getElementById('menu').addEventListener('click',e=>{const b=e.target.closest('[data-ev]');if(b){const q=b.dataset.ev.split(':');Ev.net.click(q[1],q[2])}})</script>`;
exports.start = async (dir, old, onerror, voice) => {
  const q = await broker(),
    srv = http.createServer((r, a) => {
      a.setHeader('content-type', 'text/html');
      a.end(page(r.url.startsWith('/old') ? old : dir, voice));
    });
  await new Promise(r => srv.listen(0, r));
  const url = `http://localhost:${srv.address().port}`,
    { b } = await open(false, 'phone', [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      ...(voice ? ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--disable-features=WebRtcHideLocalIpsWithMdns'] : []),
    ]);
  const mk = async (hash, o = {}) => {
    const c = await b.createBrowserContext(),
      p = await c.newPage();
    p.on('pageerror', e => {
      onerror();
      console.log('PAGE ERR', e.message.slice(0, 300));
    });
    await p.evaluateOnNewDocument(
      n => {
        window.BEAST_NET = n;
      },
      { relays: [q.url], stun: [], rtc: o.rtc !== false, vote: o.vote || 5, next: o.next || 8, load: o.load || 6, late: 5 },
    );
    if (o.fail) await p.evaluateOnNewDocument(() => { RTCPeerConnection.prototype.setRemoteDescription = async () => {}; });
    await p.goto(url + (o.old ? '/old' : '/') + hash);
    await p.evaluate(o => {
      if (o.title) G.mode = 'title';
      else Ev.net.started();
      G.save.who = o.who || 'colin';
    }, o);
    p.n = o.who || 'colin';
    return p;
  };
  return { q, b, mk };
};
