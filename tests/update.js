// update.js FOLDER gl|gpu size : reload button and updates, against a server that can hand out an older or a newer release
const { open, sizes } = require('./lib.js'),
  { broker } = require('./broker.js'),
  fs = require('fs'),
  path = require('path'),
  http = require('http'),
  zlib = require('zlib');
const [, , dir, g = 'gl', size = 'phone'] = process.argv,
  T = `[upd ${g} ${size}]`;
let bad = 0;
const w = ms => new Promise(r => setTimeout(r, ms)),
  t0 = Date.now(),
  log = (...a) => console.log(T, ((Date.now() - t0) / 1000).toFixed(1), ...a),
  ok = (c, m, x = '') => {
    log(c ? 'ok ' : 'BAD', m, x);
    if (!c) bad++;
  };
const html = fs.readFileSync(dir + '/index.html', 'utf8'),
  V = +/BUILD=\{v:(\d+)/.exec(html)[1],
  at = v => html.replace('BUILD={v:' + V, 'BUILD={v:' + v),
  mt = {
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.json': 'application/json',
  };
const S = { nav: V, fetch: V, ver: V, navs: 0, off: false, reqs: [] };
const srv = http.createServer((q, a) => {
  const u = decodeURI(q.url.split('?')[0]);
  if (S.off) return q.socket.destroy();
  if (u === '/' || u === '/index.html') {
    const nav = q.headers['sec-fetch-mode'] === 'navigate';
    if (nav && S.navs++ && S.then) S.nav = S.then;
    a.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'max-age=600' });
    return a.end(at(nav ? S.nav : S.fetch));
  }
  if (u === '/version.json') {
    a.writeHead(200, { 'content-type': 'application/json' });
    return a.end(JSON.stringify({ v: S.ver }));
  }
  S.reqs.push(q.url);
  fs.readFile(path.join(dir, u), (e, d) => {
    if (e) {
      a.writeHead(404);
      return a.end();
    }
    a.writeHead(200, { 'content-type': mt[path.extname(u)] || 'application/octet-stream', 'cache-control': 'max-age=600' });
    a.end(d);
  });
});
(async () => {
  await new Promise(r => srv.listen(0, r));
  const url = `http://localhost:${srv.address().port}/`,
    q = await broker(),
    { b } = await open(g === 'gpu', size, [
      '--disable-features=WebRtcHideLocalIpsWithMdns',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ]),
    shim = fs.readFileSync(__dirname + '/gpushim.js', 'utf8');
  const net = { relays: [q.url], stun: [], rtc: true, vote: 15, next: 60, load: 30, late: 40 };
  const mk = async (hash = '', c) => {
    c = c || (await b.createBrowserContext());
    const p = await c.newPage();
    p.ctx = c;
    await p.setViewport(sizes[size]);
    p.on('pageerror', e => {
      bad++;
      console.log(T, 'PAGE ERR', (e.stack || e.message).slice(0, 300));
    });
    await p.evaluateOnNewDocument(shim);
    await p.evaluateOnNewDocument(
      (n, g) => {
        window.BEAST_NET = n;
        Object.defineProperty(navigator, 'standalone', { get: () => true });
        if (g !== 'gpu')
          try {
            Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined });
          } catch (e) {}
        window.__skew = 0;
        const D = Date.now.bind(Date);
        Date.now = () => D() + window.__skew;
        window.__hid = false;
        Object.defineProperty(document, 'hidden', { get: () => window.__hid });
      },
      net,
      g,
    );
    await p.goto(url + hash);
    return p;
  };
  const ready = async p => {
    for (let i = 0; i < 4; i++)
      try {
        await p.waitForFunction('window.G&&G.ready&&!document.getElementById("play").disabled', { timeout: 280000 });
        break;
      } catch (e) {
        log('wait again:', e.message.slice(0, 60));
        if (i > 2) throw e;
        await w(1500);
      }
  };
  const run = p =>
    p.evaluate(() => {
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
  const tap = async (p, s) => {
      let r = null;
      for (let i = 0; i < 8 && !r; i++) {
        const h = await p.$(s);
        if (!h) throw new Error('none ' + s);
        await h.evaluate(e => e.scrollIntoView({ block: 'center' }));
        await w(100);
        r = await h.boundingBox();
        if (!r) {
          log('no box for', s);
          await w(700);
        }
      }
      await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
    },
    shot = (p, n) => p.screenshot({ path: require('./lib').out(`up_${g}_${size}_${n}.png`) }).catch(() => {});
  const V1 = p => p.evaluate(() => BUILD.v),
    pill = p =>
      p.evaluate(() => {
        const e = document.getElementById('updPill');
        return !!e && !e.hidden && e.offsetParent !== null;
      }),
    play = async p => {
      await ready(p);
      await run(p);
      await tap(p, '#play');
      await p.waitForFunction('G.mode==="play"', { timeout: 20000 });
      await w(900);
    };
  const only = (process.env.ONLY || 'title stale odd play away race off room').split(' ');
  if (only.includes('title')) {
    Object.assign(S, { nav: V - 1, fetch: V, ver: V, navs: 0, then: V });
    const p = await mk();
    S.then = 0;
    await w(5000);
    await ready(p);
    ok((await V1(p)) === V && S.navs === 2, 'an old page updates itself on the title screen, once', S.navs);
    await shot(p, 'title');
    ok(
      S.reqs.some(r => /js\/core\.js\?h=/.test(r)),
      'files are asked for by their code',
    );
    const bx = await p.evaluate(() => {
      const r = e => {
        const q = document.querySelector(e)?.getBoundingClientRect();
        return q && [q.left, q.top, q.right, q.bottom].map(Math.round);
      };
      return { re: r('#reload'), h1: r('#logo h1'), how: r('#how'), play: r('#play') };
    });
    log(JSON.stringify(bx));
    S.navs = 0;
    await tap(p, '#reload');
    await w(2500);
    await ready(p);
    ok(S.navs === 1, 'the reload button on the title screen reloads');
    await p.ctx.close();
  }
  if (only.includes('stale')) {
    Object.assign(S, { nav: V - 1, fetch: V - 1, ver: V, navs: 0 });
    const p = await mk();
    await w(9000);
    ok(S.navs === 1, 'server still has the old page: stays put', S.navs);
    await play(p);
    await w(1500);
    ok(await pill(p), 'note shows while playing');
    await p.ctx.close();
  }
  if (only.includes('odd')) {
    Object.assign(S, { nav: V - 1, fetch: V, ver: V, navs: 0 });
    const p = await mk();
    await w(12000);
    ok(S.navs === 2, 'reload that lands on the old page again: one try only', S.navs);
    await p.ctx.close();
  }
  if (only.includes('play') || only.includes('away') || only.includes('race') || only.includes('off')) {
    Object.assign(S, { nav: V - 1, fetch: V - 1, ver: V - 1, navs: 0 });
    const p = await mk();
    await play(p);
    ok(!(await pill(p)), 'no note when there is nothing new');
    await p.evaluate(() => {
      G.save.cash = 4321;
      Ev.api.store();
      Ev.api.travel('louisville');
    });
    await w(3000);
    await p.waitForFunction('!Ev.api.busy()&&G.rid==="louisville"', { timeout: 90000 });
    const at = await p.evaluate(() => {
      const s = G.R.spots[1],
        q = G.R.nearRoad(s.x, s.z);
      G.placeVan(q.x, q.z, q.a);
      return Ev.api.spot();
    });
    if (only.includes('race')) {
      await p.evaluate(() => Ev.click('go:race:harmony:1'));
      await w(6000);
      const on = await p.evaluate(() => !!(Ev.on || Ev.solo || Ev.api.busy()));
      Object.assign(S, { nav: V, fetch: V, ver: V });
      await p.evaluate(() => Upd.check(true));
      await w(4000);
      ok(on && S.navs === 1 && !(await pill(p)), 'in a race: no reload, no note');
      await p.evaluate(() => {
        window.__hid = true;
        document.dispatchEvent(new Event('visibilitychange'));
        window.__skew += 6 * 60000;
        window.__hid = false;
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await w(4000);
      ok(S.navs === 1, 'back in the middle of a race after a while: still no reload');
      await p.evaluate(() => Ev.quit());
      await w(5000);
      await p.waitForFunction('!Ev.api.busy()', { timeout: 60000 });
      await w(1500);
      ok(await pill(p), 'the note comes after the race');
      await p.evaluate(() => Ev.api.travel('louisville'));
      await w(2000);
      await p.waitForFunction('!Ev.api.busy()&&G.rid==="louisville"', { timeout: 90000 });
      await p.evaluate(a => G.placeVan(...a), at);
    }
    Object.assign(S, { nav: V, fetch: V, ver: V });
    if (only.includes('off')) {
      S.off = true;
      await p.evaluate(() => Upd.reload());
      await w(1500);
      ok(await p.evaluate(() => G.mode === 'play'), 'no connection: stays in the game');
      S.off = false;
    }
    if (only.includes('play')) {
      const n = S.navs;
      await p.evaluate(() => Upd.check(true));
      await w(5000);
      ok(S.navs === n && (await pill(p)), 'new release while driving: only a note');
      await shot(p, 'pill');
      const c = await p.evaluate(() => {
        const a = document.getElementById('updPill').getBoundingClientRect(),
          L = [];
        for (const e of document.querySelectorAll('#hud button,#stick')) {
          if (e.id === 'updPill' || !e.offsetParent || e.hidden) continue;
          const r = e.getBoundingClientRect();
          if (r.width && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top) L.push(e.id);
        }
        return L.join();
      });
      ok(!c, 'the note covers no button', c);
      await tap(p, '#bMap');
      await w(500);
      await p.evaluate(() => document.querySelector('#menu [data-upd]').scrollIntoView({ block: 'center' }));
      await shot(p, 'menu');
      await tap(p, '#menu [data-upd]');
    } else {
      await p.evaluate(() => {
        window.__hid = true;
        document.dispatchEvent(new Event('visibilitychange'));
      });
      await p
        .evaluate(() => {
          window.__skew = 6 * 60000;
          window.__hid = false;
          document.dispatchEvent(new Event('visibilitychange'));
        })
        .catch(() => {});
    }
    await w(4000);
    await ready(p);
    ok((await V1(p)) === V, 'on the new release now');
    if (!only.includes('play'))
      await p.evaluate(() => {
        window.__skew = 6 * 60000;
      });
    await run(p);
    await tap(p, '#play');
    await w(2500);
    await p.waitForFunction('!Ev.api.busy()', { timeout: 90000 });
    await w(800);
    const e = await p.evaluate(() => ({ rid: G.rid, cash: G.save.cash, at: Ev.api.spot() }));
    ok(
      e.rid === 'louisville' && Math.hypot(e.at[0] - at[0], e.at[1] - at[1]) < 6 && e.cash >= 4321,
      'save kept and back in the same spot',
      JSON.stringify([e, at]),
    );
    await shot(p, 'back');
    await p.ctx.close();
  }
  if (only.includes('awayplay')) {
  }
  if (only.includes('room')) {
    Object.assign(S, { nav: V - 1, fetch: V - 1, ver: V - 1, navs: 0 });
    const A = await mk('#race=new');
    await play(A);
    await A.waitForSelector('#net .folks', { timeout: 60000 });
    const h = await A.evaluate(() => location.hash);
    Object.assign(S, { nav: V, fetch: V, ver: V, navs: 0 });
    const B = await mk(h);
    await play(B);
    await B.waitForSelector('#net .folks', { timeout: 60000 });
    await Promise.all(
      [A, B].map(p => p.waitForFunction(() => document.querySelectorAll('#net .folks:not(.pick)>div').length === 2, { timeout: 60000 })),
    );
    await w(3500);
    const txt = p => p.evaluate(() => document.getElementById('net').innerText);
    const a = await txt(A),
      bb = await txt(B);
    ok(/Update before the race/.test(a), 'the one behind gets the button');
    ok(/older version/.test(bb), 'the other sees who is behind', (bb.match(/.*older version.*/) || [''])[0]);
    await A.evaluate(() => document.querySelector('#net [data-upd]').scrollIntoView({ block: 'center' }));
    await shot(A, 'roomA');
    await B.evaluate(() => [...document.querySelectorAll('#net .tip')].pop().scrollIntoView({ block: 'center' }));
    await shot(B, 'roomB');
    await tap(A, '#net [data-upd]');
    await w(4000);
    await ready(A);
    ok((await V1(A)) === V && (await A.evaluate(() => location.hash)) === h, 'updated, still the same room link');
    await play(A);
    await A.waitForSelector('#net .folks', { timeout: 60000 });
    await A.waitForFunction(() => document.querySelectorAll('#net .folks:not(.pick)>div').length === 2, { timeout: 60000 });
    await w(2500);
    ok(
      !/older version|Update before/.test((await txt(A)) + (await txt(B))) && (await txt(B)).match(/ van/g)?.length >= 1,
      'both in the list again, same version',
    );
  }
  console.log(T, bad ? 'FAILED ' + bad : 'ALL OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log(T, 'FAIL', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
