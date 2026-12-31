// badline.js NEWFOLDER [OLDFOLDER] : online rooms on a bad day, with light phones. ONLY=dead,label,ghost,turns,mixed picks parts
// dead: a direct line stops carrying anything while the browser still calls it open. ghost: a phone vanishes without a word, then comes back. turns: more than eight in a room. mixed: both versions together
const { start } = require('./lite.js');
const [, , dir, old] = process.argv,
  only = (process.env.ONLY || 'dead,label,ghost,turns' + (old ? ',mixed' : '')).split(',');
let bad = 0;
const w = ms => new Promise(r => setTimeout(r, ms)),
  say = (ok, t) => {
    if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', t);
  };
(async () => {
  const { q, b, mk } = await start(dir, old, () => bad++);
  const until = async (f, ms = 20000) => {
    for (const t = Date.now(); Date.now() - t < ms; await w(100)) if (await f()) return true;
    return false;
  };
  const id = p => p.evaluate(() => Ev.net.room.id);
  const room = async (n, o = () => ({})) => {
    const P = [await mk('#race=new', o(0))];
    await until(() => P[0].evaluate(() => !!(Ev.net.room && Ev.net.room.S)));
    const link = await P[0].evaluate(() => location.hash);
    for (let i = 1; i < n; i++) P.push(await mk(link, o(i)));
    say(await until(async () => (await Promise.all(P.map(p => p.evaluate(() => (Ev.net.room ? Object.values(Ev.net.room.P).filter(q => q.in).length : 0))))).every(v => v === n)), `${n} phones see each other`);
    return P;
  };
  const lines = P => until(async () => (await Promise.all(P.map(p => p.evaluate(() => Object.values(Ev.net.room.P).every(q => q.id === Ev.net.room.id || (q.dc && q.dc.readyState === 'open')))))).every(Boolean), 25000);
  const drive = p => p.evaluate(() => void (window.__drv = setInterval(() => { G.van.vx = 8; G.van.x += 0.4; }, 50)));
  // the longest that a's van stood still on b's screen
  const watch = (b, a) => b.evaluate(a => { window.__gap = window.__gap || {}; const g = (__gap[a] = { max: 0, last: 0, x: 0, t: Date.now() }); setInterval(() => { const s = Ev.net.room.P[a] && Ev.net.room.P[a].st, t = Date.now(); if (s && s.x !== g.x) { g.x = s.x; g.t = t; } g.last = t - g.t; g.max = Math.max(g.max, g.last); }, 20); }, a);
  const gap = (b, a) => b.evaluate(a => __gap[a], a),
    clear = (b, a) => b.evaluate(a => void (__gap[a].max = 0), a);
  // what the list of names says about the others
  const label = p => p.evaluate(() => { if (document.getElementById('menu').hidden) Ev.net.open ? Ev.net.open() : document.getElementById('netPill').click(); return [...document.querySelectorAll('.folks .way')].map(e => e.textContent).join(' '); });
  const mute = (p, to) => p.evaluate(to => { const q = Ev.net.room.P[to]; window.__dead = q.dc; q.dc.send = () => {}; }, to);
  const shut = async P => { for (const p of P) await p.browserContext().close().catch(() => {}); };

  if (only.includes('dead'))
    for (const both of [true, false]) {
      const [A, B] = await room(2), a = await id(A), z = await id(B);
      const l0 = await label(A); say(await lines([A, B]), 'direct line up'); await w(400);
      const l1 = await label(A);
      await drive(A); await drive(B); await watch(B, a); await watch(A, z); await w(2500);
      await clear(B, a); await w(2500);
      const calm = (await gap(B, a)).max, n0 = q.count(); await w(2000); const quiet = (q.count() - n0) / 2;
      await clear(B, a); await clear(A, z); await mute(A, z); if (both) await mute(B, a);
      await w(3000); const l2 = [await label(A), await label(B)]; await w(2000);
      const g = await gap(B, a), h = await gap(A, z);
      say(g.max < 1800 && h.max < 1800, `${both ? 'line dead both ways' : 'line dead one way'}: vans stood still ${g.max} and ${h.max} ms at most (${calm} ms on a good line)`);
      say(await until(() => A.evaluate(z => { const d = Ev.net.room.P[z].dc; return d && d !== window.__dead && d.readyState === 'open'; }, z), 12000), 'a new direct line comes up by itself');
      await w(2500); const n1 = q.count(); await w(3000); const after = (q.count() - n1) / 3;
      say(after < quiet + 3, `relays quiet again: ${after.toFixed(1)} messages a second, ${quiet.toFixed(1)} before`);
      const l3 = await label(A); say(/^(connecting|direct)$/.test(l0) && l1 === 'direct' && l2.join() === 'relay,relay' && l3 === 'direct', `the names say: ${l0}, ${l1}, ${l2.join(' and ')} on the bad line, ${l3} after`);
      await shut([A, B]);
    }

  if (only.includes('label')) { // no direct line at all: connecting at first, then relay
    const [A, B] = await room(2), quick = await label(A); await shut([A, B]);
    const C = await room(2, () => ({ rtc: false })); await w(500); const never = await label(C[0]); await shut(C);
    const D = await room(2, () => ({ fail: 1 })); await w(500); const first = await label(D[0]); await w(31000); const late = await label(D[0]); await shut(D);
    say(never === 'relay' && first === 'connecting' && late === 'relay', `no direct line: ${never} where it cannot be, otherwise ${first}, then ${late} (${quick} on a good network)`);
  }

  if (only.includes('ghost')) {
    const P = await room(4), L = P.slice(0, 3), G4 = P[3], g = await id(G4);
    say(await lines(P), 'direct lines up');
    for (const p of P) await drive(p);
    await w(2000); let n = q.count(); await w(4000); const before = (q.count() - n) / 4;
    // asleep: nothing runs, nothing is said. The page stays, as on a phone in a pocket
    await G4.evaluate(() => { const N = Ev.net.room; for (const r of N.relays) { r.__s = r.send; r.send = () => {}; } window.__shut = setInterval(() => { for (const q of Object.values(N.P)) if (q.pc) q.pc.close(); }, 100); });
    await w(8000); n = q.count(); await w(6000); const gone = (q.count() - n) / 6;
    say(gone < before + 4, `a phone vanishes: ${gone.toFixed(1)} messages a second on the relays, ${before.toFixed(1)} with everybody there`);
    await watch(L[0], g); await w(600);
    await G4.evaluate(() => { clearInterval(__shut); for (const r of Ev.net.room.relays) r.send = r.__s; });
    const t = Date.now(); say(await until(async () => { const s = await gap(L[0], g); return s.x && s.last < 300; }, 8000), `it comes back: its van moves again after ${Date.now() - t} ms`);
    await w(6000); say(await until(() => G4.evaluate(() => Object.values(Ev.net.room.P).filter(q => q.id !== Ev.net.room.id).every(q => q.st && q.st.x)), 3000), 'and it sees the others');
    await shut(P);
  }

  const S = p => p.evaluate(() => { const S = Ev.net.room.S; return S && { ph: S.ph, n: S.n, run: S.run, slots: S.slots, by: S.by, opts: S.opts }; });
  const race = async (P, after) => { // everybody votes, the race runs, the next vote opens
    const s0 = await S(P[0]);
    for (const p of P) await p.evaluate(() => { const N = Ev.net.room; Ev.net.click('vote', N.S.opts[0]); });
    await until(async () => ['load', 'race'].includes((await S(P[0])).ph), 12000);
    const s = await S(P[0]);
    if (after) await after(s);
    return s;
  };
  const over = (P, n) => until(async () => { const s = await Promise.all(P.map(S)); return s.every(s => s && s.n > n && ['vote', 'lobby'].includes(s.ph)); }, 40000);
  const turns = async (name, size, rounds, o, leave) => {
    let P = await room(size, i => Object.assign({ next: 12, rtc: false }, o(i)));
    const ids = {}; for (const p of P) ids[await id(p)] = p.__k = P.indexOf(p) + 1;
    let last = [], sat = {}, twice = 0, twins = 0, count = 0;
    for (let r = 0; r < rounds; r++) {
      const s = await race(P, leave === r ? async s => {
        const boss = P.find(p => ids[s.by] === p.__k); await until(async () => (await S(P.find(p => p !== boss))).ph === 'race', 15000); await shut([boss]); P = P.filter(p => p !== boss); console.log(`     phone ${ids[s.by]} was keeping score and is gone mid race`);
      } : null);
      const here = new Set(P.map(p => p.__k)), out = Object.keys(ids).filter(i => !s.run.includes(i)).map(i => ids[i]);
      twice += out.filter(i => last.includes(i) && here.has(i)).length; for (const i of out) sat[i] = (sat[i] || 0) + 1; last = out; count++;
      twins += s.run.length - new Set(s.run.map(i => s.slots[i])).size;
      console.log(`     race ${s.n}: ${s.run.length} drive, sitting out: ${out.join(', ') || 'nobody'}`);
      if (!(await over(P, s.n))) { say(false, 'the race ends for everybody'); break; }
      await w(300);
    }
    say(!twice, `${name}: nobody who stayed sat out twice in a row (${twice})`); say(!twins, `${name}: every racer has their own color (${twins} shared)`);
    await shut(P);
  };
  if (only.includes('turns')) { await turns('nine', 9, 4, () => ({})); await turns('ten, scorekeeper leaves in race 2', 10, 4, () => ({}), 1); }
  if (only.includes('mixed') && old) {
    // both kinds in one room: the old ones must still race, vote and see everybody
    for (const first of [0, 1]) await turns(`mixed, ${first ? 'old' : 'new'} phone first`, 4, 2, i => ({ old: (i + first) % 2 }));
    await turns('nine, one old', 9, 3, i => ({ old: i === 4 ? 1 : 0 }));
    const [A, B] = await room(2, i => ({ old: i })), a = await id(A), z = await id(B);
    say(await lines([A, B]), 'old and new get a direct line'); await drive(A); await drive(B); await watch(B, a); await watch(A, z); await w(2000); await clear(A, z); await clear(B, a); await mute(A, z); await mute(B, a); await w(12000);
    const g = await gap(B, a), h = await gap(A, z);
    say(g.max < 1800, `line dies: the new phone's van stood still ${g.max} ms on the old one`); say(h.max < 11000, `and the old phone's van ${h.max} ms on the new one`);
    await shut([A, B]);
  }
  await b.close();
  console.log(bad ? `${bad} problems` : 'all good');
  process.exit(bad ? 1 : 0);
})();
