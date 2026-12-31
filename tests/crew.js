// crew.js FOLDER gpu|gl part [size]   parts: er miss errand cabin raced pad menu fit talk calls:ID edge
const L = require('./lib');
(async () => {
  const [, , root, g, partArg, size = 'phone'] = process.argv,
    [part, arg] = partArg.split(':'),
    s = await L.serve(root),
    { b, p } = await L.open(g === 'gpu', size);
  let bad = 0,
    errs = 0;
  p.on('pageerror', () => errs++);
  const w = ms => new Promise(r => setTimeout(r, ms)),
    ev = (f, a) => p.evaluate(f, a),
    T = '[' + partArg + ' ' + g + ' ' + size + ']',
    log = async (n, f) => console.log(T, n, JSON.stringify(await ev(f))),
    ok = (n, v) => {
      if (!v) bad++;
      console.log(T, v ? 'ok' : 'FAIL', n);
    },
    shot = async n => {
      await ev(() => window.SHOW && SHOW());
      await p.screenshot({ path: L.out(`crew_${part}${arg || ''}-${n}-${g}-${size}.png`) });
      await ev(() => document.getElementById('shot')?.remove());
    };
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.G&&G.ready&&G.crew.shawn&&G.crew.brendan&&G.faces.shawn', { timeout: 70000, polling: 200 });
  await ev(() => {
    const t = document.getElementById('title');
    G.manual = true;
    G.start();
    if (t) t.style.display = 'none';
    G.quick(3);
    Ev.api.who('shawn');
    G.quick(5);
    Calls.soon(1e6);
    Shawn.soon(1e6);
  });
  await w(300);
  const tap = q => ev(q => document.querySelector(q).click(), q);
  const page = () =>
    ev(() => {
      document.getElementById('ban').classList.remove('on');
      Shawn.soon(0);
      G.quick(3);
    });
  const st = () =>
    ev(() => ({
      ring: !!Calls.ring,
      job: !!Calls.job,
      D: JSON.stringify(Calls.state.D),
      prank: Calls.state.prank && Calls.state.prank.kind,
      cash: G.save.cash,
      menu: !document.getElementById('menu').hidden,
      obj: document.getElementById('obj').textContent,
      ban: document.getElementById('ban').textContent,
      toast: document.getElementById('toast').textContent,
    }));
  if (part === 'er') {
    await page();
    ok(
      'pager ' + (await ev(() => document.getElementById('pager').innerText.replace(/\s+/g, ' '))),
      await ev(() => !document.getElementById('pager').hidden),
    );
    await ev(() => G.step(1));
    await shot('pager');
    await tap('#pgY');
    await ev(() => G.quick(3));
    await log('job', () => [Shawn.job, document.getElementById('obj').innerText]);
    await ev(() => {
      const j = Shawn.job;
      G.placeVan(j.at[0], j.at[1], 0);
      G.quick(10);
      G.step(1);
    });
    ok('procedure opens', await ev(() => !!Shawn.S.cut));
    await shot('snip');
    const c0 = await ev(() => G.save.cash);
    for (let i = 0; i < 3; i++)
      await ev(() => {
        for (let k = 0; k < 900 && !(Shawn.S.cut.hold <= 0 && Math.abs(Shawn.S.cut.pos - Shawn.S.cut.at) < 4); k++) Shawn.step(1 / 60);
        document.getElementById('snB').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      });
    ok('three clean cuts', await ev(() => Shawn.S.cut.ok === 3));
    await ev(() => {
      for (let k = 0; k < 120; k++) Shawn.step(1 / 60);
    });
    ok('paid ' + ((await ev(() => G.save.cash)) - c0), (await ev(() => G.save.cash)) - c0 === 400);
    await log('after', () => [Shawn.S.cut, Shawn.job, Ev.api.busy(), document.getElementById('ban').innerText]);
    await shot('done');
  }
  if (part === 'miss') {
    await page();
    await tap('#pgY');
    await ev(() => {
      Shawn.S.job.left = 0.2;
      G.quick(60);
    });
    ok('too late: ' + (await st()).toast, /Too late/.test((await st()).toast) && (await ev(() => !Shawn.job)));
    await page();
    await tap('#pgN');
    ok('decline: ' + (await st()).toast, await ev(() => !Shawn.S.ring));
  }
  if (part === 'errand') {
    await page();
    await tap('#pgY');
    await ev(() => {
      for (let i = 0; i < 60 && !Calls.ring; i++) {
        document.getElementById('ban').classList.remove('on');
        G.quick(15);
      }
      G.step(1);
    });
    ok('she calls during the run', await ev(() => !!Calls.ring && !!Shawn.job));
    await shot('ring');
    await tap('#caYes');
    await w(200);
    await shot('talk');
    await tap('[data-call=fix]');
    await ev(() => G.quick(5));
    await log('goal', () => [document.getElementById('obj').innerText, !!Calls.job]);
  }
  if (part === 'cabin') {
    await ev(() => {
      G.save.bren = 1;
      Ev.api.who('colin');
      G.goIn();
    });
    await w(1200);
    await ev(() => {
      G.quick(30);
      G.W.x = 0.05;
      G.W.z = -1.45;
      G.W.eye.set(0.05, 2, -1.45);
      G.cam.pitch = 0.35;
    });
    await log('visible', () => Object.keys(G.crew).filter(k => G.crew[k].g.visible));
    for (const y of [1.57, -1.57, 0, 3.14]) {
      await ev(y => {
        G.cam.yaw = y;
        G.quick(4);
        G.step(1);
      }, y);
      await log('buttons ' + y, () =>
        ['bDo', 'bNext']
          .map(i => document.getElementById(i))
          .filter(b => !b.hidden)
          .map(b => b.textContent),
      );
      await shot('y' + y);
    }
  }
  if (part === 'offer') {
    await ev(() => {
      Ev.api.who('shawn');
      G.goIn();
    });
    await w(1200);
    const seen = await ev(() => {
      const S = new Set();
      G.W.x = 0;
      for (let z = -1.6; z < 1.8; z += 0.2)
        for (let y = 0; y < 6.28; y += 0.5) {
          G.W.z = z;
          G.cam.yaw = y;
          G.quick(3);
          const b = document.getElementById('bDo');
          if (!b.hidden) S.add(b.textContent);
          const n = document.getElementById('bNext');
          if (!n.hidden) S.add('next:' + n.textContent);
        }
      return [...S];
    });
    console.log(T, seen.join(' | '));
    ok('talk and offer both reachable', seen.some(q => /Talk to/.test(q)) && seen.some(q => /SoulBloom/.test(q)));
    await ev(() => Shawn.offer('sam', 'Sam'));
    await w(2500);
    await log('answer', () => [document.getElementById('toast').textContent, G.save.bloom]);
  }
  if (part === 'raced') {
    await ev(() => {
      Ev.setup('race', 'harmony', 0);
      G.quick(150);
      const o = Ev.on;
      o.vans.forEach((v, i) => {
        v.s = o.C.end - 6 + i;
        v.v = 12;
      });
      G.quick(40);
      o.ps = o.C.end + 1;
      const q = o.C.at(o.C.end + 1);
      G.van.x = q.x;
      G.van.z = q.z;
      G.quick(120);
    });
    await w(400);
    await log('menu', () => document.getElementById('menu').innerText.slice(0, 400));
    await ev(() => G.step(1));
    await shot('res');
    await log('talk after a loss', () => ['colin', 'sam', 'mike'].map(i => Talk.pickLine(i, ['shawn', 'colin', 'sam', 'mike'])));
  }
  if (part === 'pad') {
    await page();
    ok('controller accepts', await ev(() => Shawn.pad({ create: true }) && !!Shawn.job));
    await ev(() => {
      const j = Shawn.job;
      G.placeVan(j.at[0], j.at[1], 0);
      G.quick(10);
      for (let i = 0; i < 60; i++) Shawn.step(1 / 60);
      Shawn.pad({ cross: true });
    });
    ok('controller cuts', await ev(() => Shawn.S.cut.ok + Shawn.S.cut.bad === 1));
  }
  if (part === 'menu') {
    await ev(() => document.getElementById('bWho').click());
    await w(500);
    await shot('who');
    await ev(() => {
      Ev.api.closeMenu();
      G.quick(3);
      document.getElementById('bOut').click();
      G.quick(60);
      G.cam.yaw = 2.7;
      G.quick(60);
      G.step(2);
    });
    await shot('foot');
    await ev(() => {
      G.quick(3);
    });
    await log('who', () => G.save.who);
  }
  if (part === 'smoke') {
    await ev(() => {
      G.cookStart(0);
      G.quick(60);
      G.cam.yaw = 1.5;
      G.quick(40);
      G.step(1);
    });
    await shot('a');
    await ev(() => {
      G.cam.yaw = 4.2;
      G.quick(40);
      G.step(1);
    });
    await shot('b');
  }
  if (part === 'talk') {
    const r = await ev(() => {
      const all = ['colin', 'sam', 'jonny', 'mike', 'boris', 'shawn'],
        out = { n: 0, bad: [], long: 0, who: new Set(), lines: new Set(), rep: 0 };
      for (const me of all)
        for (const rid of ['harmony', 'louisville', 'yosemite', 'tremblant', 'canyon', 'linc']) {
          const here = all;
          G.save.who = me;
          G.rid = rid;
          for (const id of all)
            if (id !== me) {
              let last = '';
              for (let k = 0; k < 25; k++) {
                const q = Talk.pickLine(id, here);
                out.n++;
                if (q[0] === last) out.rep++;
                last = q[0];
                for (const [w, s] of q.map((v, i) => (i ? v : [id, v]))) {
                  out.lines.add(s);
                  out.long = Math.max(out.long, s.length);
                  if (!s || typeof s !== 'string' || !here.includes(w) || /undefined|—/.test(s)) out.bad.push([id, s]);
                }
              }
            }
        }
      return { ...out, lines: out.lines.size, who: 0, saved: JSON.stringify(G.save.talk) };
    });
    console.log(T, JSON.stringify(r));
    ok('lines fine', !r.bad.length && !r.rep);
    await ev(() => {
      G.save.who = 'colin';
      G.rid = 'harmony';
      Ev.api.who('colin');
      G.goIn();
    });
    await w(1200);
    await ev(() => {
      G.quick(10);
      const L = 'If we lost that race I would like everyone to know it was somebody else, and here is a long one';
      Talk.say('sam', ['colin', 'sam', 'mike', 'boris']);
      G.step(1);
    });
    await log('shown', () => document.getElementById('toast').textContent);
    const long = await ev(() => {
      const a = [];
      for (const k in Talk.L) {
        a.push(...Talk.L[k].any, ...Talk.L[k].story.flat());
      }
      a.sort((x, y) => y.length - x.length);
      Ev.api.toast('Boris: ' + a[0], 7);
      G.step(1);
      return a[0].length;
    });
    await w(300);
    await shot('long');
    console.log(T, 'longest', long);
  }
  if (part === 'calls') {
    const id = arg;
    await ev(id => {
      delete Calls.state.D[id];
      Ev.api.who(id);
      G.save.cash = 1000;
      G.quick(3);
      document.getElementById('ban').classList.remove('on');
      Calls.soon(0.01);
      G.quick(3);
      G.step(1);
    }, id);
    ok('rings', (await st()).ring);
    if (id === 'colin') await shot('ring');
    await tap('#caYes');
    await w(100);
    if (id === 'colin') await shot('talk');
    await tap('[data-call=fix]');
    await ev(() => G.quick(2));
    let q = await st();
    ok('errand ' + q.obj, q.job && !q.menu);
    await ev(() => {
      const a = Calls.job.at;
      G.placeVan(a[0], a[1], 0);
      G.quick(20);
    });
    ok('gift stop opens', (await st()).menu);
    await tap('[data-call=g1]');
    await ev(() => G.quick(2));
    q = await st();
    ok('paid ' + q.cash + ' ' + q.ban, q.cash < 1000 && !q.job && !q.menu);
    await ev(() => {
      document.getElementById('ban').classList.remove('on');
      Calls.soon(0.01);
      G.quick(3);
    });
    await tap('#caNo');
    await ev(() => G.quick(30 * 46));
    q = await st();
    ok('payback ' + q.prank + ' ' + q.ban, /ignored/i.test(q.ban));
    await ev(() => G.quick(30 * 30));
    ok('payback ends', !(await st()).prank);
  }
  if (part === 'edge') {
    await ev(() => {
      Ev.api.who('colin');
      delete Calls.state.D.colin;
      document.getElementById('ban').classList.remove('on');
      Calls.soon(0.01);
      G.quick(30 * 15);
    });
    ok('missed: ' + (await st()).toast, /Missed call/.test((await st()).toast));
    await ev(() => G.quick(30 * 42));
    ok('calls again', (await st()).ring);
    await ev(() => {
      delete Calls.state.D.colin;
      if (Calls.ring) document.getElementById('caNo').click();
      delete Calls.state.D.colin;
      document.getElementById('ban').classList.remove('on');
      Calls.soon(0.01);
      Ev.setup('race', 'harmony', 1);
      G.quick(90);
    });
    ok('quiet in a race', !(await st()).ring);
  }
  if (part === 'fit') {
    const S = '852x340 667x331 844x390 932x370 740x360 390x664 375x553 390x844 430x740 440x956 360x640 768x1024 1180x820'.split(' ');
    for (const z of S) {
      const [W, H] = z.split('x').map(Number);
      await p.setViewport({ width: W, height: H, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      await w(120);
      const r = await ev(() => {
        const $ = i => document.getElementById(i),
          long = Shawn.CASES.reduce((m, c) => (c[1].length > m[1].length ? c : m)),
          out = [];
        $('pgT').textContent = long[0];
        $('pgS').textContent = long[1];
        $('hud').classList.add('ringing');
        for (const id of ['pager', 'call']) {
          const q = $(id);
          q.hidden = false;
          const P = q.getBoundingClientRect();
          if (P.left < 0 || P.top < 0 || P.right > innerWidth || P.bottom > innerHeight) out.push(id + ' OFF');
          for (const e of document.querySelectorAll(
            '#mini,#bMap,#bWho,#bRadio,#bCam,#bLight,#cash,#stick,#pGas,#pBrake,#pBoost,#pDrift,#pHorn,#ctx button',
          )) {
            if (getComputedStyle(e).visibility === 'hidden') continue;
            const r = e.getBoundingClientRect();
            if (
              r.width &&
              Math.min(P.right, r.right) - Math.max(P.left, r.left) > 0 &&
              Math.min(P.bottom, r.bottom) - Math.max(P.top, r.top) > 0
            )
              out.push(id + '/' + e.id);
          }
          q.hidden = true;
        }
        const n = $('snip');
        n.hidden = false;
        const N = n.getBoundingClientRect();
        n.hidden = true;
        if (N.top < 0 || N.left < 0 || N.right > innerWidth) out.push('snip OFF');
        return out;
      });
      ok(z + ' ' + r.join(), !r.length);
    }
  }
  ok('no page errors', !errs);
  await b.close();
  s.close();
  if (bad) console.log(T, bad + ' FAILED');
})().catch(e => {
  console.log(process.argv[4], 'DIED', String(e).slice(0, 400));
  process.exit(1);
});
