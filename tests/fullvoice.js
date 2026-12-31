// fullvoice.js FOLDER [OLDFOLDER] : a full room with everybody talking while they race, somebody leaving and coming back. With OLDFOLDER every other phone runs the older version
const { start } = require('./lite.js');
const [, , dir, old] = process.argv,
  N = +(process.env.N || 8),
  w = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
const t0 = Date.now(),
  log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a),
  ok = (c, m) => (log(c ? 'ok ' : 'BAD', m), c || bad++);
(async () => {
  const { q, b, mk } = await start(dir, old, () => bad++, true);
  const P = [await mk('#race=new', { vote: 6 })];
  await w(2500);
  const h = await P[0].evaluate(() => location.hash);
  for (let i = 1; i < N; i++) P.push(await mk(h, { old: old && i % 2, vote: 6 }));
  P.forEach((p, i) => (p.old = old && i % 2));
  await w(6000);
  const New = () => P.filter(p => !p.old);
  const see = f => Promise.all(P.map(p => p.evaluate(f)));
  const up = p =>
    p.evaluate(async () => {
      const o = { up: 0, hear: 0, in: 0 };
      for (const q of Object.values(Ev.net.room.P)) {
        if (q.id === Ev.net.room.id || !q.in || Date.now() - q.seen > 6000) continue;
        o.in++;
        if (!q.voice || !q.voice.up) continue;
        o.up++;
        (await q.voice.pc.getStats()).forEach(r => r.type === 'inbound-rtp' && r.totalAudioEnergy > 0 && o.hear++);
      }
      return o;
    });
  const gap = () =>
    see(() => {
      window.__gap = 0;
      const l = {};
      clearInterval(window.__gi);
      window.__gi = setInterval(() => {
        for (const p of Object.values(Ev.net.room.P)) if (p.in && p.id !== Ev.net.room.id && Date.now() - p.seen < 6000) __gap = Math.max(__gap, Date.now() - p.seen);
      }, 50);
    });
  const mics = await see(() => { const m = document.getElementById('mic'); return m && !m.hidden ? m.textContent : 'none'; });
  log('buttons', mics.join(' / '));
  const M = New();
  let t = Date.now();
  const n0 = q.n;
  await M[0].click('#mic');
  await M[0].waitForFunction(n => Object.values(Ev.net.room.P).filter(p => p.voice && p.voice.up).length >= n, { timeout: 30000 }, M.length - 1).catch(() => {});
  let u = await up(M[0]);
  ok(u.up === M.length - 1, `first to tap: ${u.up} of ${M.length - 1} voice lines after ${Date.now() - t} ms`);
  t = Date.now();
  await Promise.all(M.slice(1).map(p => p.click('#mic')));
  await Promise.all(M.map(p => p.waitForFunction(n => Object.values(Ev.net.room.P).filter(p => p.voice && p.voice.up).length >= n, { timeout: 40000 }, M.length - 1).catch(() => {})));
  log('everybody on after', Date.now() - t, 'ms');
  await w(2500);
  let U = await Promise.all(M.map(up));
  ok(U.every(u => u.hear === M.length - 1), 'everybody hears everybody: ' + U.map(u => u.hear).join(' '));
  await gap();
  await P[0].evaluate(() => { document.querySelector(`[data-ev="net:vote:${Ev.net.room.S.opts[0]}"]`).click(); document.querySelector('[data-ev="net:go"]').click(); });
  const race = async n => {
    await Promise.all(P.map(p => p.waitForFunction(n => __times.length >= n, { timeout: 40000 }, n).catch(() => {})));
    const T = await see(() => __times.length ? __times[__times.length - 1] : 0), R = await see(() => __races.length ? __races[__races.length - 1][0] : 0);
    ok(T.every(x => x) && Math.max(...T) - Math.min(...T) < 400, `race ${n}: start spread ${Math.max(...T) - Math.min(...T)} ms, racers seen ${R.join(' ')}`);
  };
  await race(1);
  await w(1500);
  log('longest silence between any two', (await see(() => __gap)).join(' '), 'ms');
  U = await Promise.all(M.map(up));
  ok(U.every(u => u.up === M.length - 1), 'voice still up in the race: ' + U.map(u => u.up).join(' '));
  if (!old) {
    const X = P.splice(3, 1)[0];
    await X.browserContext().close();
    log('one closes the game');
    await w(4000);
    const Y = await mk(h, { vote: 6 });
    P.push(Y);
    await Y.waitForFunction(() => Ev.net.room && Ev.net.room.P[Ev.net.room.id].in, { timeout: 20000 });
    await Y.waitForFunction(n => Object.values(Ev.net.room.P).filter(p => p.voice && p.voice.up).length >= n, { timeout: 40000 }, N - 1).catch(() => {});
    await w(1500);
    u = await up(Y);
    ok(u.hear === N - 1, `back again, muted: hears ${u.hear} of ${N - 1}`);
    log('list says', (await see(() => Object.values(Ev.net.room.P).filter(p => p.in).length)).join(' '));
  }
  console.log(bad ? 'FAILED ' + bad : 'ALL OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => (console.log('FAIL', String(e.stack || e).slice(0, 600)), process.exit(1)));
