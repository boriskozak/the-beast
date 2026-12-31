// playtap.js FOLDER gpu|gl size N : load the game N times, press Drive the moment it can be pressed, and see that play starts
const { serve, open } = require('./lib.js'),
  [, , dir, g = 'gpu', size = 'phone', N = '6'] = process.argv,
  w = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
(async () => {
  const s = await serve(dir),
    { b, p } = await open(g === 'gpu', size);
  p.on('pageerror', e => console.log('ERR', String(e.stack || e).slice(0, 350)));
  p.on('console', m => {
    if (m.type() === 'error') console.log('CON', m.text().slice(0, 250));
  });
  for (let i = 0; i < +N; i++) {
    await p.goto(`http://localhost:${s.address().port}/`);
    await p.waitForFunction('window.G&&G.ready&&!document.getElementById("play").disabled&&!document.getElementById("wait")', {
      timeout: 90000,
    });
    const st = () =>
      p.evaluate(() => ({
        mode: G.mode,
        hud: document.getElementById('hud').hidden + '/' + getComputedStyle(document.getElementById('hud')).display,
        title: document.getElementById('title').hidden + '/' + getComputedStyle(document.getElementById('title')).display,
        menu: document.getElementById('menu').hidden,
        play: document.getElementById('play').textContent,
        dis: document.getElementById('play').disabled,
        cls: document.body.className,
        lost: !!window.Quick && [Quick.on, Quick.ready, Quick.left] + '',
      }));
    const a = await st();
    await p.evaluate(() => {
      G.manual = true;
      document.getElementById('play').click();
    });
    await w(1200);
    const c = await st();
    const good = await p.evaluate(() => document.getElementById('bRadio').getBoundingClientRect().width > 0);
    if (!good) bad++;
    console.log(i, good ? 'ok' : 'BAD', good ? '' : JSON.stringify([a, c]));
    if (!good) {
      await w(5000);
      console.log('later', JSON.stringify(await st()));
    }
  }
  console.log(dir.split('/').pop(), bad ? 'BAD ' + bad : 'ALL OK');
  process.exit();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 300));
  process.exit(1);
});
