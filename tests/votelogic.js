// votelogic.js NEWFOLDER [OLDFOLDER] : rooms of 2 to 8 light phones (the real js/online.js, a stand-in for the 3D game) run through every way a vote can go
const { broker } = require('./broker.js'),
  { open, sizes } = require('./lib.js'),
  fs = require('fs'),
  http = require('http');
const [, , dir, old] = process.argv;
let bad = 0;
const w = ms => new Promise(r => setTimeout(r, ms));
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
  w.Snd = { blip() {} };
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
const page = f =>
  `<!doctype html><body><div id="menu" hidden></div><div id="tl"></div><div id="go"><button id="play"></button></div><span id="evName"></span><script>(${stub})()</script><script>${fs.readFileSync(f + '/js/online.js', 'utf8')};Ev.net.ready();document.getElementById('menu').addEventListener('click',e=>{const b=e.target.closest('[data-ev]');if(b){const q=b.dataset.ev.split(':');Ev.net.click(q[1],q[2])}})</script>`;
(async () => {
  const q = await broker(),
    srv = http.createServer((r, a) => {
      a.setHeader('content-type', 'text/html');
      a.end(page(r.url.startsWith('/old') ? old : dir));
    });
  await new Promise(r => srv.listen(0, r));
  const url = `http://localhost:${srv.address().port}`,
    { b } = await open(false, 'phone', [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ]);
  const mk = async (hash, o = {}) => {
    const c = await b.createBrowserContext(),
      p = await c.newPage();
    p.on('pageerror', e => {
      bad++;
      console.log('PAGE ERR', e.message.slice(0, 300));
    });
    await p.evaluateOnNewDocument(
      n => {
        window.BEAST_NET = n;
      },
      { relays: [q.url], stun: [], rtc: o.rtc !== false, vote: o.vote || 5, next: o.next || 8, load: o.load || 6, late: 5 },
    );
    await p.goto(url + (o.old ? '/old' : '/') + hash);
    await p.evaluate(o => {
      if (o.title) G.mode = 'title';
      else Ev.net.started();
      G.save.who = o.who || 'colin';
    }, o);
    p.n = o.who || 'colin';
    return p;
  };
  const S = p =>
      p.evaluate(() => {
        const N = Ev.net.room;
        return N && N.S
          ? {
              ph: N.S.ph,
              n: N.S.n,
              by: N.S.by === N.id,
              run: N.S.run.length,
              rid: N.S.rid,
              left: Math.ceil((N.S.ends - Date.now() - N.off) / 1000),
              slots: Object.keys(N.S.slots).length,
            }
          : null;
      }),
    say = p =>
      p.evaluate(() => document.getElementById('netT')?.textContent + '|' + (document.getElementById('netSay')?.textContent || '')),
    btn = p =>
      p.evaluate(() => {
        const b = document.querySelector('[data-ev="net:go"]');
        return b ? b.innerText.replace(/\n/g, ' / ') : '';
      }),
    vote = (p, i = 0) => p.evaluate(i => Ev.net.click('vote', Ev.net.room.S.opts[i]), i),
    phase = (p, ph, ms = 9000) =>
      p
        .waitForFunction(ph => Ev.net.room && Ev.net.room.S && Ev.net.room.S.ph === ph, { timeout: ms, polling: 50 }, ph)
        .then(
          () => true,
          () => false,
        ),
    raced = (p, k, ms = 15000) =>
      p
        .waitForFunction(k => __times.length >= k, { timeout: ms, polling: 50 }, k)
        .then(
          () => true,
          () => false,
        );
  let T = '';
  const ok = (c, m) => {
      console.log(c ? '  ok ' : '  BAD', m);
      if (!c) bad++;
    },
    room = async (n, o = []) => {
      const A = await mk('#race=new', Object.assign({ who: 'colin' }, o[0]));
      await A.waitForFunction(() => Ev.net.room && Ev.net.room.S, { timeout: 9000 });
      const h = await A.evaluate(() => location.hash),
        L = [A];
      for (let i = 1; i < n; i++) L.push(await mk(h, Object.assign({ who: ['colin', 'sam', 'mike'][i % 3] }, o[i])));
      await A.waitForFunction(
        n => Object.keys(Ev.net.room.S.slots).length >= n && Object.values(Ev.net.room.P).filter(p => p.in).length >= n,
        { timeout: 15000 },
        n,
      );
      L.h = h;
      await w(600);
      return L;
    },
    end = async L => {
      for (const p of L)
        await p
          .browserContext()
          .close()
          .catch(() => {});
    };
  const only = process.env.ONLY,
    run = async (n, f) => {
      if (only && !n.includes(only)) return;
      console.log(n);
      try {
        await f();
      } catch (e) {
        bad++;
        console.log('  BAD', String(e).slice(0, 300));
      }
    };
  for (const n of [2, 3, 6, 8])
    await run(`${n} players, all vote`, async () => {
      const L = await room(n);
      console.log('   ', await say(L[0]));
      for (let i = 0; i < n - 1; i++) await vote(L[i], i % 3);
      await w(1200);
      ok((await S(L[0])).ph === 'lobby', 'waits for the last one: ' + (await say(L[0])));
      console.log('    last one sees', await say(L[n - 1]), '| button', await btn(L[0]), '| last has button', !!(await btn(L[n - 1])));
      const t = Date.now();
      await vote(L[n - 1], 1);
      await phase(L[1], 'vote');
      await w(400);
      console.log('   ', await say(L[0]));
      await phase(L[0], 'load', 6000);
      const d = Date.now() - t;
      ok(d < 4300, 'off after ' + d + ' ms');
      ok((await S(L[0])).run === n, 'all ' + n + ' in the race');
      const R = await Promise.all(L.map(p => raced(p, 1)));
      ok(R.every(Boolean), 'everyone races');
      const tm = await Promise.all(L.map(p => p.evaluate(() => __times[0])));
      ok(Math.max(...tm) - Math.min(...tm) < 250, 'started within ' + (Math.max(...tm) - Math.min(...tm)) + ' ms');
      const pl = await Promise.all(L.map(p => p.evaluate(() => __races[0][1])));
      ok(new Set(pl).size === 1, 'same place');
      ok(await phase(L[0], 'vote', 12000), 'list and next vote');
      await w(700);
      console.log('   ', await say(L[0]));
      for (const p of L) await vote(p, 0);
      const t2 = Date.now();
      await w(500);
      console.log('   ', await say(L[1]));
      const R2 = await Promise.all(L.map(p => raced(p, 2)));
      ok(R2.every(Boolean), 'second race too, ' + (Date.now() - t2) + ' ms after the last vote');
      await end(L);
    });
  await run('change of mind, one button press, slow voter', async () => {
    const L = await room(3);
    ok(!(await btn(L[0])), 'no start button before a vote');
    await vote(L[0], 0);
    await w(1200);
    const t = await btn(L[0]);
    ok(/^Start the race/.test(t), t);
    ok(!/^start/i.test(await say(L[0])), '');
    await L[1].evaluate(() => Ev.net.click('go'));
    await phase(L[0], 'vote');
    await w(300);
    ok((await S(L[0])).left >= 3, 'timer runs: ' + (await say(L[0])));
    console.log('    slow one sees', await say(L[2]));
    await vote(L[0], 2);
    await w(300);
    await vote(L[0], 1);
    const opt = await L[0].evaluate(() => Ev.net.room.S.opts[1]);
    ok(await phase(L[0], 'load', 9000), 'goes when the time is up');
    ok((await S(L[0])).rid === opt, 'the changed vote counts');
    ok((await S(L[0])).run === 3, 'the slow one races too');
    await end(L);
  });
  await run('somebody joins in the last seconds, then leaves', async () => {
    const L = await room(2);
    await vote(L[0]);
    await vote(L[1]);
    await phase(L[0], 'vote');
    const C = await mk(L.h, { who: 'mike' });
    const late = await C.waitForFunction(() => Ev.net.room.S, { timeout: 8000 }).then(() => 1);
    await w(1500);
    const s = await S(L[0]);
    console.log('    joined at', s.ph, await say(L[0]), '| they see', await say(C));
    if (s.ph === 'lobby') {
      await C.evaluate(() => Ev.net.click('leave'));
      ok(await phase(L[0], 'load', 7000), 'they leave, race starts');
    } else ok(['load', 'race'].includes(s.ph), 'too late, watches');
    await end([...L, C]);
  });
  await run('somebody leaves or goes dark mid vote', async () => {
    const L = await room(3);
    await vote(L[0]);
    await vote(L[1]);
    await w(800);
    ok((await S(L[0])).ph === 'lobby', 'waiting: ' + (await say(L[0])));
    const t = Date.now();
    await L[2].browserContext().close();
    ok(await phase(L[0], 'load', 14000), 'phone gone without a word, race starts after ' + (Date.now() - t) + ' ms');
    await end(L.slice(0, 2));
    const M = await room(3);
    await vote(M[0]);
    await vote(M[1]);
    await w(500);
    await M[2].evaluate(() => Ev.net.click('leave'));
    ok(await phase(M[0], 'load', 6000), 'left with the button, race starts');
    await end(M);
  });
  await run('drops to one, then back', async () => {
    const L = await room(2);
    await vote(L[0]);
    await vote(L[1]);
    await phase(L[0], 'vote');
    await L[1].evaluate(() => Ev.net.click('leave'));
    await w(1500);
    ok((await S(L[0])).ph === 'lobby', 'back to waiting: ' + (await say(L[0])));
    const C = await mk(L.h, { who: 'mike' });
    await C.waitForFunction(() => Ev.net.room.S, { timeout: 8000 });
    await w(2500);
    ok((await S(L[0])).ph === 'lobby', 'new one gets to vote: ' + (await say(L[0])));
    await vote(C);
    ok(await phase(L[0], 'load', 6000), 'then off');
    await end([...L, C]);
  });
  await run('scorekeeper leaves mid vote', async () => {
    const L = await room(3);
    await vote(L[1]);
    await w(300);
    await L[0].browserContext().close();
    await w(500);
    await vote(L[2]);
    ok(await phase(L[1], 'load', 20000), 'the next one takes over and it starts');
    await end(L.slice(1));
  });
  await run('a phone that never loads', async () => {
    const L = await room(3);
    await L[2].evaluate(() => {
      window.LOADMS = 60000;
    });
    for (const p of L) await vote(p);
    await phase(L[0], 'load');
    await w(3000);
    console.log('    start line', await L[0].evaluate(() => document.getElementById('netBig')?.innerText.replace(/\n/g, ' ')));
    ok(await phase(L[0], 'race', 9000), 'goes without it');
    ok(await raced(L[0], 1), 'races');
    await end(L);
  });
  await run('bets', async () => {
    const L = await room(3);
    for (const p of L.slice(0, 2)) await p.evaluate(() => Ev.net.click('bet', '200'));
    for (const p of L) await vote(p);
    await Promise.all(L.map(p => raced(p, 1)));
    await phase(L[0], 'vote', 12000);
    await w(900);
    const c = await Promise.all(L.map(p => p.evaluate(() => G.save.cash)));
    const place = c.map(v => v - 3000);
    ok(place.reduce((x, y) => x + y, 0) === 500 && Math.min(...place) <= 0, 'cash changes ' + place);
    await end(L);
  });
  await run('only through the relay, list closed, friend still on the title', async () => {
    const L = await room(2, [{ rtc: false }, { rtc: false }]);
    const C = await mk(L.h, { title: 1, who: 'mike' });
    await C.evaluate(h => {}, 0);
    await w(2500);
    console.log('   ', await say(L[0]));
    await vote(L[0]);
    await w(1200);
    await L[1].evaluate(() => Ev.api.closeMenu());
    await w(400);
    console.log('    pill', await L[1].evaluate(() => document.getElementById('netPill').textContent));
    await vote(L[1]);
    await w(700);
    console.log('    over the game', await L[1].evaluate(() => document.getElementById('netBig')?.innerText.replace(/\n/g, ' ')));
    ok(await phase(L[0], 'load', 6000), 'title screens do not hold it up');
    await end([...L, C]);
  });
  if (old) {
    for (const [n, o] of [
      ['old one keeps score', [{ old: 1 }, {}]],
      ['new one keeps score', [{}, { old: 1 }]],
      ['old, new, old', [{ old: 1 }, {}, { old: 1 }]],
    ])
      await run('mixed versions: ' + n, async () => {
        const L = await room(o.length, o);
        for (const p of L) await vote(p);
        const t = Date.now();
        const r = await Promise.all(L.map(p => raced(p, 1, 25000)));
        ok(r.every(Boolean), 'all race, ' + (Date.now() - t) + ' ms after the last vote');
        ok(await phase(L[0], 'vote', 12000), 'next vote');
        for (const p of L) await vote(p);
        ok((await Promise.all(L.map(p => raced(p, 2, 25000)))).every(Boolean), 'second race');
        await end(L);
      });
  }
  console.log(bad ? 'FAILED ' + bad : 'ALL OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log('FAIL', String(e.stack || e).slice(0, 500));
  process.exit(1);
});
