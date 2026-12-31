// taps.js FOLDER gl|gpu size : with one thumb on the stick or the gas, does every other button do its thing, once
const { serve, open, sizes } = require('./lib.js'),
  [, , dir, g = 'gl', size = 'phone'] = process.argv,
  T = `[taps ${g} ${size}]`;
let bad = 0;
const w = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const ok = (c, m) => {
    console.log(T, c ? 'ok ' : 'BAD', m);
    if (!c) bad++;
  };
  const s = await serve(dir),
    { b, p } = await open(g === 'gpu', size);
  const c = await p.target().createCDPSession(),
    at = q =>
      p.evaluate(q => {
        const r = document.querySelector(q).getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, ok: r.width > 0 };
      }, q),
    touch = (type, pts) => c.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
  const hit = async (q, first, ms = 70) => {
    const a = await at(q);
    if (!a.ok) return null;
    const n = await p.evaluate(() => {
      __c = {};
      return 1;
    });
    const P = { x: a.x, y: a.y, id: 2 };
    if (first) await touch('touchStart', [{ ...first, id: 1 }, P]);
    else await touch('touchStart', [P]);
    await w(ms);
    await touch('touchEnd', [P]);
    await w(250);
    return p.evaluate(() => ({ ...__c }));
  };
  for (const hold of ['#stick', '#pGas', null]) {
    await p.goto(`http://localhost:${s.address().port}/`);
    await p.waitForFunction('window.G&&G.ready&&!document.getElementById("play").disabled&&!document.getElementById("wait")', {
      timeout: 90000,
    });
    await p.evaluate(() => {
      G.manual = true;
      window.__c = {};
      addEventListener('click', e => {
        const b = e.target.closest('button');
        if (b) __c[b.id || b.dataset.x || b.textContent] = (__c[b.id || b.dataset.x || b.textContent] || 0) + 1;
      });
      let l = performance.now();
      setInterval(() => {
        const n = performance.now();
        let k = Math.min(6, Math.round((n - l) / 33.3));
        l += k * 33.3;
        if (n - l > 300) l = n;
        if (k) G.quick(k);
      }, 30);
    });
    await p.evaluate(() => document.getElementById('play').click());
    await w(1200);
    const h = hold && (await at(hold)),
      n = hold || 'nothing';
    if (h) await touch('touchStart', [{ ...h, id: 1 }]);
    await w(200);
    if (hold === '#pGas') ok((await p.evaluate(() => G.inp.gas)) === 1, 'gas is down');
    const one = async (q, id, f) => {
      const before = await p.evaluate(f),
        r = await hit(q, h);
      if (!r) return ok(false, n + ': ' + q + ' is not on screen');
      const after = await p.evaluate(f);
      ok(
        r[id] === 1 && JSON.stringify(before) !== JSON.stringify(after),
        `${n} held, ${q}: ${JSON.stringify(before)} to ${JSON.stringify(after)}, ${r[id] || 0} click`,
      );
    };
    await one('#bRadio', 'bRadio', () => Snd.station);
    await one('#bLight', 'bLight', () => G.lights);
    await one('#bCam', 'bCam', () => G.view ?? document.body.className);
    await one('#bMap', 'bMap', () => document.getElementById('menu').hidden);
    await p.evaluate(() => G.closeMenu());
    await w(100);
    await one('#bWho', 'bWho', () => document.getElementById('menu').hidden);
    await p.evaluate(() => G.closeMenu());
    await w(100);
    await one('#obj', 'obj', () => document.getElementById('menu').hidden);
    await p.evaluate(() => G.closeMenu());
    await w(100);
    if (hold) {
      // sliding off a button is not a tap, a slow browser click after ours is dropped, a quick second tap counts
      const a = await at('#bRadio'),
        s0 = await p.evaluate(() => Snd.station);
      await touch('touchStart', [
        { ...h, id: 1 },
        { x: a.x, y: a.y, id: 2 },
      ]);
      await touch('touchMove', [
        { ...h, id: 1 },
        { x: a.x - 90, y: a.y + 90, id: 2 },
      ]);
      await touch('touchEnd', [{ x: a.x - 90, y: a.y + 90, id: 2 }]);
      await w(150);
      ok((await p.evaluate(() => Snd.station)) === s0, 'sliding off does nothing');
      await hit('#bRadio', h, 40);
      await p.evaluate(
        a => document.elementFromPoint(a.x, a.y).dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: a.x, clientY: a.y })),
        a,
      );
      ok((await p.evaluate(() => Snd.station)) === (s0 + 1) % 4, 'late click from the browser is dropped');
      await hit('#bRadio', h, 30);
      await hit('#bRadio', h, 30);
      ok((await p.evaluate(() => Snd.station)) === (s0 + 3) % 4, 'two quick taps count twice');
    }
    for (const [q, id] of [
      ['#caNo', 'caNo'],
      ['#caYes', 'caYes'],
    ]) {
      await p.evaluate(() => {
        Calls.soon(0.1);
      });
      const r = await p
        .waitForFunction(
          () => {
            const e = document.getElementById(document.getElementById('caNo') ? 'caNo' : 'x');
            return e && e.offsetParent;
          },
          { timeout: 15000 },
        )
        .then(
          () => 1,
          () => 0,
        );
      if (!r) {
        ok(false, 'no call came');
        continue;
      }
      await w(300);
      const t = await hit(q, h);
      ok(
        t && t[id] === 1 && (await p.evaluate(() => !document.getElementById('caNo').offsetParent)),
        `${n} held, ${q} ends the ringing, ${(t && t[id]) || 0} click`,
      );
      await p.evaluate(() => {
        for (let i = 0; i < 40 && Calls.state !== 'idle' && i < 40; i++) G.quick(30);
      });
      await w(300);
    }
    if (hold) {
      if (hold === '#stick') ok(await p.evaluate(() => document.querySelector('#stick').firstChild !== null), 'stick still there');
      await touch('touchEnd', []);
      await w(100);
      ok(await p.evaluate(() => !G.inp.gas), 'nothing stays pressed');
    }
  }
  console.log(T, bad ? 'FAILED ' + bad : 'ALL OK');
  await b.close();
  process.exit(bad ? 1 : 0);
})().catch(e => {
  console.log(T, 'FAIL', String(e.stack || e).slice(0, 300));
  process.exit(1);
});
