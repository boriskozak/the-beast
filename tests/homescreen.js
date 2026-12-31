// homescreen.js FOLDER steps|ready|app|carry : the Home Screen card for each phone and browser, full-screen mode with safe areas, the save coming along
const { serve, open } = require('./lib.js');
const [, , dir, what = 'steps'] = process.argv,
  T = `[home ${what}]`;
const S = 'AppleWebKit/605.1.15 (KHTML, like Gecko)',
  UA = {
    ios27: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${S} Version/27.1 Mobile/15E148 Safari/604.1`,
    ios26: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) ${S} Version/26.2 Mobile/15E148 Safari/604.1`,
    ios18: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) ${S} Version/18.5 Mobile/15E148 Safari/604.1`,
    ipad: `Mozilla/5.0 (iPad; CPU OS 18_7 like Mac OS X) ${S} Version/27.1 Mobile/15E148 Safari/604.1`,
    chrome: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${S} CriOS/140.0 Mobile/15E148 Safari/604.1`,
    inapp: `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${S} Mobile/15E148 Instagram 400.0`,
    android: 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
  };
const over = p =>
  p.evaluate(() => {
    const v = ['#logo h1', '#how', '#wait', '#play', '#why', '#swap', '#netGo', '#netWho']
        .map(q => [q, document.querySelector(q)])
        .filter(q => q[1] && q[1].getBoundingClientRect().width)
        .map(([q, e]) => [q, e.getBoundingClientRect()]),
      o = [],
      h = document.getElementById('how');
    if (h) {
      if (h.scrollWidth > h.clientWidth + 1) o.push('wide');
      for (const e of h.querySelectorAll('.steps span,.btns button,.tip'))
        if (e.scrollWidth > e.clientWidth + 1) o.push('cut ' + e.textContent.slice(0, 20));
    }
    v.forEach(([a, r], i) => {
      if (r.top < -1 || r.bottom > innerHeight + 1 || r.left < -1 || r.right > innerWidth + 1)
        o.push(a + ' off ' + Math.round(r.top) + '..' + Math.round(r.bottom));
      v.slice(i + 1).forEach(([c, q]) => {
        const y = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top),
          x = Math.min(r.right, q.right) - Math.max(r.left, q.left);
        if (x > 2 && y > 3) o.push(a + c + Math.round(y));
      });
    });
    return o;
  });
const view = (p, w, h) => p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: true, hasTouch: true }),
  nap = n => new Promise(r => setTimeout(r, n));
const SZ = [
  [320, 550],
  [360, 640],
  [375, 553],
  [390, 664],
  [440, 800],
  [667, 331],
  [740, 340],
  [844, 340],
  [768, 1024],
  [1180, 760],
];
(async () => {
  const s = await serve(dir),
    { b, p } = await open(false, 'phone'),
    url = `http://localhost:${s.address().port}/`;
  p.on('pageerror', e => console.log(T, 'PAGE', String(e).slice(0, 200)));
  if (what === 'steps') {
    await p.setRequestInterception(true);
    p.on('request', r => {
      const u = r.url();
      if (u.endsWith(':' + s.address().port + '/') || /\.css|start\.js|howto\.js|update\.js|icons|\.woff|fonts/.test(u)) r.continue();
    });
    for (const k in UA) {
      await p.setUserAgent(UA[k]);
      await p.goto(url, { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('#how');
      await p.waitForSelector('#wait b');
      let bad = [];
      for (const [w, h] of SZ) {
        await view(p, w, h);
        await nap(60);
        const o = await over(p);
        if (o.length) bad.push(w + 'x' + h + ' ' + o.join('|'));
      }
      const q = k === 'ipad' ? [768, 1024] : [390, 664];
      await view(p, ...q);
      await nap(60);
      await p.screenshot({ path: require('./lib').out(`home_${k}.png`) });
      console.log(
        T,
        k,
        await p.evaluate(() => [...document.querySelectorAll('#how .steps li')].map(l => l.innerText.replace(/\s+/g, ' ')).join(' / ')),
        bad.length ? 'BAD ' + bad.join('; ') : 'fits',
      );
    }
  }
  if (what === 'race') {
    await p.setUserAgent(UA.ios27);
    await p.goto(url + '#race=abcdef');
    await p.waitForFunction("window.G&&G.ready&&!document.getElementById('play').disabled", { timeout: 50000 });
    await p.evaluate(() => {
      G.manual = true;
    });
    for (const [w, h] of SZ) {
      await view(p, w, h);
      await nap(100);
      const o = await over(p);
      console.log(T, w + 'x' + h, o.length ? 'BAD ' + o.join(' | ') : 'ok');
    }
    await view(p, 375, 553);
    await p.screenshot({ path: require('./lib').out('home_race.png') });
    console.log(T, p.url().split('/').pop(), await p.evaluate(() => document.getElementById('how')?.dataset.page));
  }
  if (what === 'ready') {
    await p.setUserAgent(UA.ios26);
    await p.goto(url);
    await p.waitForFunction("window.G&&G.ready&&!document.getElementById('play').disabled", { timeout: 50000 });
    await p.evaluate(() => {
      G.manual = true;
    });
    for (const pg of ['home', 'drive']) {
      for (const [w, h] of SZ) {
        await view(p, w, h);
        await nap(100);
        const o = await over(p);
        if (o.length) console.log(T, 'BAD', pg, w + 'x' + h, o.join(' | '));
        if (w === (pg === 'home' ? 375 : 667) || (w === 320 && pg === 'home'))
          await p.screenshot({ path: require('./lib').out(`home_ready_${pg}_${w}.png`) });
      }
      if (pg === 'home') await p.evaluate(() => document.querySelector('#how .btns button').click());
    }
    console.log(T, 'bits', await p.evaluate(() => howTo.known()), 'done');
  }
  if (what === 'carry') {
    await p.setUserAgent(UA.ios27);
    await p.evaluateOnNewDocument(() => {
      const k = sessionStorage.getItem('app');
      if (k) Object.defineProperty(navigator, 'standalone', { get: () => true });
    });
    await p.goto(url + 'icons/app.webmanifest');
    await p.evaluate(() => {
      localStorage.setItem('beast.v1', JSON.stringify({ cash: 1234, m: 3, who: 'sam', talk: { sam: [1, 2] }, did: [0, 1] }));
      localStorage.setItem('beast.how', '1');
    });
    await p.goto(url, { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('#how');
    const u = p.url();
    console.log(T, /\?save=/.test(u) ? 'ok ' : 'BAD', 'address carries it', u.length, 'characters');
    await p.goto(u.replace('?', 'x?').replace('x?', '?'), { waitUntil: 'domcontentloaded' });
    await nap(200);
    console.log(
      T,
      (await p.evaluate(() => JSON.parse(localStorage.getItem('beast.v1')).cash)) === 1234 ? 'ok ' : 'BAD',
      'a normal page keeps its own save',
    );
    await p.evaluate(() => {
      localStorage.clear();
      sessionStorage.setItem('app', '1');
    });
    await p.goto(url + 'icons/app.webmanifest');
    await p.evaluate(() => localStorage.clear());
    await p.goto(u, { waitUntil: 'domcontentloaded' });
    await p.waitForFunction('window.G&&G.ready', { timeout: 45000 });
    console.log(
      T,
      (await p.evaluate(() => G.save.cash === 1234 && G.save.who === 'sam' && G.save.m === 3)) ? 'ok ' : 'BAD',
      'the icon starts with the saved game;',
      await p.evaluate(() => (document.getElementById('how') ? 'BAD card up' : 'no card')),
    );
    await p.evaluate(() => {
      G.save.cash = 9;
      localStorage.setItem('beast.v1', JSON.stringify(G.save));
    });
    await p.goto(u, { waitUntil: 'domcontentloaded' });
    await nap(300);
    console.log(
      T,
      (await p.evaluate(() => JSON.parse(localStorage.getItem('beast.v1')).cash)) === 9 ? 'ok ' : 'BAD',
      'the next start keeps the newer game',
    );
    await p.evaluate(() => localStorage.removeItem('beast.v1'));
    await p.goto(u.replace(/save=.*/, 'save=AAAA<'), { waitUntil: 'domcontentloaded' });
    await nap(200);
    console.log(T, (await p.evaluate(() => localStorage.getItem('beast.v1'))) === null ? 'ok ' : 'BAD', 'rubbish and restarts are ignored');
  }
  if (what === 'app') {
    await p.setUserAgent(UA.ios27);
    await p.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
    const c = await p.createCDPSession();
    const inset = (t, r, bo, l) => c.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: t, right: r, bottom: bo, left: l } });
    await view(p, 440, 956);
    await inset(62, 0, 34, 0).catch(e => console.log(T, 'no inset support', String(e).slice(0, 100)));
    await p.goto(url);
    await p.waitForFunction("window.G&&G.ready&&!document.getElementById('play').disabled", { timeout: 50000 });
    await p.evaluate(() => {
      G.manual = true;
    });
    const L = [
      [440, 956, 62, 0, 34, 0],
      [375, 667, 20, 0, 0, 0],
      [956, 440, 0, 62, 21, 62],
      [667, 375, 0, 0, 0, 0],
      [820, 1180, 24, 0, 20, 0],
      [1180, 820, 24, 0, 20, 0],
    ];
    const inside = (sel, t, r, bo, l) =>
      p.evaluate(
        (sel, t, r, bo, l) =>
          [...document.querySelectorAll(sel)]
            .map(e => [e.id || e.textContent.slice(0, 12), e.getBoundingClientRect()])
            .filter(
              ([, q]) => q.width && (q.top < t - 1 || q.left < l - 1 || q.right > innerWidth - r + 1 || q.bottom > innerHeight - bo + 1),
            )
            .map(([n, q]) => n + Math.round(q.top) + ',' + Math.round(q.bottom)),
        sel,
        t,
        r,
        bo,
        l,
      );
    for (const [w, h, ...i] of L) {
      await view(p, w, h);
      await inset(...i).catch(() => {});
      await nap(120);
      const o = await inside('#logo h1,#how,#play,#netGo,#swap', ...i),
        v = await over(p);
      console.log(T, 'title', w + 'x' + h, o.length || v.length ? 'BAD ' + o + ' ' + v : 'ok');
    }
    await p.evaluate(() => {
      G.manual = true;
      document.getElementById('play').click();
    });
    await nap(800);
    for (const [w, h, ...i] of L) {
      await view(p, w, h);
      await inset(...i).catch(() => {});
      await nap(120);
      const o = await inside('#mini,#tr button,#ctx button,#stick,#ped button,#mph b', ...i);
      console.log(T, 'driving', w + 'x' + h, o.length ? 'BAD ' + o : 'ok');
      const j = await p.evaluate(() => {
        const q = document.getElementById('stick'),
          r = q.getBoundingClientRect(),
          x = r.left + r.width / 2,
          y = r.top + r.height / 2,
          c = document.getElementById('c'),
          f = (t, a, b) => c.dispatchEvent(new PointerEvent(t, { pointerId: 5, pointerType: 'touch', clientX: a, clientY: b }));
        f('pointerdown', x, y);
        const n = q.getBoundingClientRect();
        f('pointerup', x, y);
        return [Math.round(n.left - r.left), Math.round(n.top - r.top)];
      });
      if (Math.abs(j[0]) > 14 || Math.abs(j[1]) > 14) console.log(T, 'BAD stick jumps', j.join());
      if (process.argv[4] && w === +process.argv[4]) {
        await p.evaluate(() => {
          dispatchEvent(new Event('resize'));
          G.step(2);
        });
        await p.screenshot({ path: require('./lib').out(`app_drive_${w}.png`) });
      }
    }
    await p.evaluate(() => G.mapMenu());
    for (const [w, h, ...i] of L.slice(0, 3)) {
      await view(p, w, h);
      await inset(...i).catch(() => {});
      await nap(80);
      console.log(
        T,
        'menu',
        w + 'x' + h,
        await inside('#menu .top', ...i),
        await p.evaluate(() => (/Home Screen/.test(document.getElementById('menu').textContent) ? 'BAD offers itself' : 'ok')),
      );
    }
  }
  await b.close();
  process.exit();
})().catch(e => {
  console.log(T, 'FAIL', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
