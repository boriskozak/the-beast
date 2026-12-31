// load.js FOLDER gpu|gl [cpu slowdown] [Mbit/s] [query] [size] : how long loading takes, step by step
const L = require('./lib');
(async () => {
  const [, , root, g = 'gpu', cpu = '1', mb = '0', q = '', size = 'phone'] = process.argv;
  const log = [],
    s = await L.serve(root, log),
    { b, p } = await L.open(g === 'gpu', L.sizes[size] ? size : 'phone');
  p.on('console', m => /error|warn/i.test(m.type()) && console.log('[' + m.type() + ']', m.text().slice(0, 300)));
  p.on('pageerror', e => console.log('[pageerror]', String(e.stack || e).slice(0, 500)));
  const c = await p.createCDPSession();
  await c.send('Network.enable');
  if (+mb)
    await c.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 60,
      downloadThroughput: +mb * 125000,
      uploadThroughput: +mb * 60000,
    });
  if (+cpu > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: +cpu });
  await p.evaluateOnNewDocument(() => {
    window.CNT = [];
    window.LOOK = 0;
    const T0 = performance.now();
    setInterval(() => {
      const w = document.querySelector('#wait b'),
        t = w ? w.textContent + ' ' + document.querySelector('#wait p').textContent : document.getElementById('play')?.textContent;
      const now = Math.round(performance.now());
      if (!LOOK && document.getElementById('c')?.style.opacity === '1') LOOK = now;
      if (t && t !== CNT.at(-1)?.[1]) CNT.push([now, t]);
      if (!window.READY_AT && window.G && G.ready && !w && !document.getElementById('play').disabled) READY_AT = now;
    }, 50);
  });
  const t = Date.now();
  await p.goto(`http://localhost:${s.address().port}/${q}`, { waitUntil: 'domcontentloaded' });
  const shots = process.env.SHOTS
    ? setInterval(async () => {
        await p.evaluate(() => window.SHOW && SHOW()).catch(() => {});
        p.screenshot({ path: require('./lib').out(`shot_${Math.round((Date.now() - t) / 1000)}.png`) }).catch(() => {});
      }, +process.env.SHOTS)
    : 0;
  await p
    .waitForFunction('window.READY_AT', { timeout: +(process.env.MAX || 110) * 1000, polling: 300 })
    .catch(e => console.log('NOT READY IN TIME'));
  clearInterval(shots);
  const wall = ((Date.now() - t) / 1000).toFixed(1);
  const at = await p.evaluate(() =>
    window.Quick
      ? {
          done: Quick.done,
          left: Quick.left,
          need: Quick.need,
          part: Quick.part,
          open: Quick.open,
          ms: Quick.ms,
          ready: Quick.ready,
          low: Quick.low,
        }
      : 0,
  );
  console.log('AT START', JSON.stringify(at));
  await p.evaluate(() => window.SHOW && SHOW());
  await p.screenshot({ path: require('./lib').out('load_') + g + '_' + size + '.png' });
  if (+(process.env.AFTER || 0)) {
    await new Promise(r => setTimeout(r, process.env.AFTER * 1000));
  }
  const o = await p.evaluate(() => {
    let gap = 0,
      g1 = 0;
    const C = CNT.filter(q => /%/.test(q[1])).map(q => [q[0], parseInt(q[1])]);
    for (let i = 1; i < C.length; i++) {
      const d = C[i][0] - C[i - 1][0];
      if (d > gap) gap = d;
      if (C[i - 1][1] < 10 && d > g1) g1 = d;
    }
    return {
      engine: window.ENGINE,
      readyAt: window.READY_AT,
      pictureAt: LOOK,
      longestStill: gap,
      longestStillUnder10: g1,
      took: localStorage['beast.gfx.took'],
      secs: localStorage['beast.gfx.secs'],
      notes: localStorage['beast.gfx.notes'],
      counts: CNT.filter((q, i) => i % 6 === 0 || CNT[i - 1]?.[1].replace(/^\d+%/, '') !== q[1].replace(/^\d+%/, '')).map(q => q.join(' ')),
      shaders: window.BeastGPU?.made,
      problems: window.BeastGPU?.problems,
      after: window.Quick && { done: Quick.done, left: Quick.left, all: Quick.all },
    };
  });
  console.log('wall', wall, 'files', log.length);
  console.log(JSON.stringify(o, null, 1));
  await b.close();
  s.close();
})().catch(e => {
  console.log('FAIL', String(e).slice(0, 500));
  process.exit(1);
});
