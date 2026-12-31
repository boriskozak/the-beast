// shared bits for the Beast tests: a static server, a headless browser with software WebGPU or WebGL, phone and tablet sizes
const http = require('http'),
  fs = require('fs'),
  path = require('path'),
  zlib = require('zlib'),
  pp = require('puppeteer-core');
const mt = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};
exports.serve = (root, log = []) =>
  new Promise(r => {
    const z = new Map();
    const s = http.createServer((q, a) => {
      const f = path.join(root, decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
      fs.readFile(f, (e, d) => {
        if (e) {
          a.writeHead(404);
          a.end();
          if (!/favicon/.test(q.url)) console.log('404', q.url);
          return;
        }
        const x = path.extname(f),
          h = { 'content-type': mt[x] || 'text/html', 'cache-control': 'max-age=600' };
        log.push(q.url);
        if (/js|html|css/.test(x) && /gzip/.test(q.headers['accept-encoding'] || '')) {
          let g = z.get(f + d.length);
          if (!g) z.set(f + d.length, (g = zlib.gzipSync(d)));
          h['content-encoding'] = 'gzip';
          h['content-length'] = g.length;
          a.writeHead(200, h);
          a.end(g);
        } else {
          h['content-length'] = d.length;
          a.writeHead(200, h);
          a.end(d);
        }
      });
    });
    s.listen(0, () => r(s));
  });
// pictures go in tests/out
exports.out = n => {
  const d = path.join(__dirname, 'out');
  fs.mkdirSync(d, { recursive: true });
  return path.join(d, n);
};
exports.sizes = {
  tiny: { width: 220, height: 410, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  phone: { width: 440, height: 820, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  wide: { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  ipad: { width: 1180, height: 820, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  ipadtall: { width: 820, height: 1180, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
};
exports.open = async (gpu, size = 'phone', more = []) => {
  const c = (await import('@sparticuz/chromium')).default,
    exe = await c.executablePath();
  const args = gpu
    ? '--no-sandbox --enable-unsafe-webgpu --use-webgpu-adapter=swiftshader --enable-features=Vulkan --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist'
    : '--no-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist';
  const b = await pp.launch({ executablePath: exe, headless: 'shell', protocolTimeout: 1800000, args: args.split(' ').concat(more) });
  b.exe = exe;
  const p = await b.newPage();
  await p.setViewport(exports.sizes[size]);
  p.on('pageerror', e => console.log('PAGE ERR', (e.stack || e.message).slice(0, 600)));
  p.on('console', m => {
    const t = m.text();
    if (/warn|error/.test(m.type()) || /LOST|GPUERR/.test(t)) console.log('[c]', t.slice(0, 300));
  });
  await p.evaluateOnNewDocument(fs.readFileSync(__dirname + '/gpushim.js', 'utf8'));
  if (!gpu)
    await p.evaluateOnNewDocument(() => {
      try {
        Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined });
      } catch (e) {}
    });
  return { b, p };
};
