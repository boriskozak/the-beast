// votelogic.js NEWFOLDER [OLDFOLDER] : rooms of 2 to 8 light phones (the real js/online.js, a stand-in for the 3D game) run through every way a vote can go
const { start } = require('./lite.js');
const [, , dir, old] = process.argv;
let bad = 0;
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const { b, mk } = await start(dir, old, () => bad++);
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
