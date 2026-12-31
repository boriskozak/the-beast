// a tiny MQTT relay for the online tests: connect, subscribe, publish (no delivery receipts), ping
const { WebSocketServer } = require('ws');
exports.broker = () =>
  new Promise(r => {
    const w = new WebSocketServer({ port: 0, handleProtocols: () => 'mqtt' });
    let n = 0;
    const C = new Set();
    const fit = (f, t) => {
      const a = f.split('/'),
        b = t.split('/');
      for (let i = 0; i < a.length; i++) {
        if (a[i] === '#') return true;
        if (a[i] !== '+' && a[i] !== b[i]) return false;
      }
      return a.length === b.length;
    };
    w.on('connection', s => {
      const c = { s, subs: new Set() };
      C.add(c);
      let buf = Buffer.alloc(0);
      s.on('close', () => C.delete(c));
      s.on('error', () => {});
      s.on('message', d => {
        buf = Buffer.concat([buf, Buffer.from(d)]);
        for (;;) {
          if (buf.length < 2) return;
          let len = 0,
            m = 1,
            i = 1,
            b;
          do {
            if (i >= buf.length) return;
            b = buf[i++];
            len += (b & 127) * m;
            m *= 128;
          } while (b & 128);
          if (buf.length < i + len) return;
          const whole = buf.subarray(0, i + len),
            t = buf[0] >> 4,
            p = buf.subarray(i, i + len);
          buf = buf.subarray(i + len);
          if (t === 1) s.send(Buffer.from([0x20, 2, 0, 0]));
          else if (t === 12) s.send(Buffer.from([0xd0, 0]));
          else if (t === 8) {
            const id = p.subarray(0, 2);
            let o = 2,
              k = 0;
            while (o < p.length) {
              const l = p.readUInt16BE(o);
              c.subs.add(p.toString('utf8', o + 2, o + 2 + l));
              o += 3 + l;
              k++;
            }
            s.send(Buffer.concat([Buffer.from([0x90, 2 + k]), id, Buffer.alloc(k)]));
          } else if (t === 3) {
            n++;
            const l = p.readUInt16BE(0),
              top = p.toString('utf8', 2, 2 + l),
              out = Buffer.from(whole);
            for (const q of C) if (q.s.readyState === 1 && [...q.subs].some(f => fit(f, top))) q.s.send(out);
          } else if (t === 14) s.close();
        }
      });
    });
    w.on('listening', () =>
      r({
        url: `ws://localhost:${w.address().port}`,
        count: () => n,
        close: () => {
          for (const c of w.clients) c.terminate();
          w.close();
        },
      }),
    );
  });
