// ready.js FOLDER gpu|gl size : seconds until the Drive button can be pressed, with the last loading step and any errors
const L = require('./lib');
(async () => {
  const [, , root, mode = 'gl', size = 'wide'] = process.argv,
    s = await L.serve(root),
    { b, p } = await L.open(mode === 'gpu', size),
    t = Date.now(),
    errs = [];
  p.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await p.goto(`http://localhost:${s.address().port}/`, { waitUntil: 'domcontentloaded' });
  let last = '';
  for (;;) {
    const r = await p
      .evaluate(() => ({
        w: document.getElementById('wait')?.innerText.replace(/\s+/g, ' '),
        v: window.BUILD?.v,
        go: !!document.querySelector('#go:not(.waiting)'),
      }))
      .catch(e => ({ w: 'busy' }));
    const n = ((Date.now() - t) / 1000).toFixed(0);
    if (r.w !== last) {
      last = r.w;
    }
    if (!r.w && r.go) {
      console.log(root.split('/').pop(), mode, size, 'READY', n, 's v', r.v, 'errors', errs.length, errs[0] || '');
      break;
    }
    if (n > 150) {
      console.log(root.split('/').pop(), 'NOT READY', last, errs);
      break;
    }
    await new Promise(r => setTimeout(r, 300));
  }
  process.exit();
})().catch(e => {
  console.log('DIED', String(e).slice(0, 300));
  process.exit(1);
});
