// Online racing. One link is one room: whoever opens it can join, pick who to play, vote on the next place and race.
// The phones find each other through public message relays, then talk straight to each other; if a network blocks that, the relays carry the race too.
// Everything sent through a relay is encrypted with a key made from the room code, and the code only lives in the link (after the #, which is never sent to a server).
'use strict';
const Net = (() => {
  const CFG = Object.assign({
    relays: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'],
    stun: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'], rtc: true, vote: 15, next: 25, load: 30, late: 60
  }, window.BEAST_NET), SITE = 'https://boriskozak.github.io/the-beast/', MAX = 8, AWAY = 6000, GONE = 120000;
  const COLS = [['#e23b3b', 'Red'], ['#2f7de1', 'Blue'], ['#f2b71d', 'Yellow'], ['#2fa84f', 'Green'], ['#a24be0', 'Purple'], ['#f07a1c', 'Orange'], ['#18b5b0', 'Teal'], ['#f078b4', 'Pink']];
  // outlines of the seven courses, drawn from the real roads (tools/test/outline.js), and their lengths in miles
  const MAPS = /*MAPS*/{"harmony": ["M50.7 55.7L46.2 55.8L41.2 55.9L36.3 55.8L31.3 55.4L26.4 54.6L21.6 53.4L16.9 52.0L12.4 49.9L8.4 47.0L5.8 42.8L4.5 38.0L4.0 33.1L4.1 28.1L4.9 23.2L6.3 18.5L8.5 14.0L11.8 10.3L15.9 7.7L20.6 5.8L25.4 4.6L30.3 4.1L35.2 4.3L40.2 4.9L45.1 5.6L50.0 6.5L54.8 7.6L59.6 8.9L64.2 10.6L68.8 12.6L73.1 14.9L77.3 17.6L81.3 20.6L85.1 23.8L88.5 27.3L91.5 31.3L93.9 35.6L95.7 40.3L95.8 45.2L93.8 49.7L90.1 52.9L85.4 54.1L80.4 54.4L75.5 54.5L70.5 54.8L65.6 55.1L60.6 55.4L55.6 55.6Z", 1], "louisville": ["M72.1 45.1L67.4 45.1L62.1 45.1L57.4 45.1L52.2 45.1L46.9 45.1L42.2 45.1L36.9 45.1L32.2 45.1L26.9 45.1L21.7 45.1L16.9 45.1L11.7 45.1L6.9 45.1L4.0 42.2L4.0 37.0L4.0 32.2L4.0 27.0L4.0 22.3L4.0 17.0L7.7 14.9L12.5 14.9L17.7 14.9L22.5 14.9L27.7 14.9L32.9 14.9L37.7 14.9L42.9 14.9L47.7 14.9L52.9 14.9L58.1 14.9L62.9 14.9L68.1 14.9L72.9 14.9L78.1 14.9L83.4 14.9L88.1 14.9L93.4 14.9L96.0 17.6L96.0 22.8L96.0 28.1L96.0 32.8L96.0 38.1L96.0 42.8L92.5 45.1L87.2 45.1L82.5 45.1L77.2 45.1Z", 0.9], "yosemite": ["M50.8 19.4L46.6 19.2L42.5 18.7L38.3 18.3L33.7 18.2L29.5 18.3L25.3 18.6L21.2 19.2L16.7 20.2L12.7 21.5L8.9 23.1L5.6 25.7L4.0 29.9L4.8 34.0L7.5 37.2L11.2 39.8L15.1 41.3L19.2 42.0L23.4 42.2L28.0 42.3L32.2 42.3L36.4 42.1L40.6 41.8L45.1 41.6L49.3 41.5L53.5 41.6L58.1 41.7L62.3 41.8L66.5 42.1L70.7 42.5L75.2 42.5L79.4 41.9L83.4 40.8L87.2 39.1L91.0 36.6L94.0 33.6L95.9 29.9L95.0 25.5L92.4 22.2L88.9 20.0L85.0 18.5L80.5 17.6L76.3 17.4L72.1 17.8L68.0 18.3L63.4 18.6L59.2 19.0L55.0 19.3Z", 1], "tremblant": ["M45.8 56.0L43.9 56.0L42.0 55.9L40.1 55.6L38.3 54.9L36.6 54.0L34.9 53.0L33.3 52.0L31.8 50.8L30.5 49.4L30.0 47.6L30.7 45.8L31.5 43.9L31.0 42.1L30.1 40.4L29.6 38.6L30.3 36.8L31.4 35.2L31.8 33.4L31.2 31.6L30.5 29.8L30.1 27.9L29.9 26.0L29.8 24.1L31.4 22.7L32.7 21.3L34.1 20.0L35.8 19.0L37.5 18.3L39.4 17.8L41.3 17.4L43.2 17.2L45.1 17.2L47.0 17.1L48.8 16.4L50.4 15.2L51.5 13.5L52.3 11.7L53.4 10.1L54.8 8.8L56.3 7.6L57.9 6.6L59.6 5.6L61.3 4.8L63.1 4.2L65.0 4.0L66.9 4.3L68.7 5.0L70.4 5.9", 1], "canyon": ["M96.0 26.8L94.2 27.3L92.3 27.7L90.3 28.1L88.6 28.5L86.6 28.9L84.6 29.3L82.9 29.6L80.9 30.0L78.9 30.3L76.9 30.5L75.1 30.7L73.1 30.8L71.1 30.7L69.3 30.6L67.3 30.4L65.3 30.3L63.3 30.3L61.5 30.4L59.6 30.6L57.6 30.9L55.8 31.2L53.8 31.4L51.8 31.5L49.8 31.5L48.0 31.3L46.0 31.2L44.0 31.0L42.2 31.0L40.2 31.1L38.2 31.3L36.4 31.6L34.5 31.9L32.5 32.2L30.5 32.5L28.7 32.7L26.7 33.0L24.7 33.1L22.9 33.1L21.0 32.8L19.0 32.3L17.1 31.7L15.4 31.2L13.4 30.7L11.5 30.3L9.7 29.9L7.7 29.6L5.8 29.2L4.0 28.9", 0.8], "montclair": ["M60.3 14.4L59.6 12.2L58.5 9.5L57.3 7.5L55.3 5.4L53.2 4.4L50.3 4.0L47.9 4.2L45.2 5.2L43.4 6.8L41.8 9.2L40.9 11.3L39.9 14.1L39.4 16.4L39.2 19.3L39.1 21.7L39.2 24.6L39.3 26.9L39.4 29.9L39.3 32.2L39.2 35.1L39.2 37.5L39.2 40.4L39.3 42.8L39.9 45.6L40.6 47.9L41.7 50.6L42.9 52.6L45.0 54.6L47.1 55.6L50.0 56.0L52.3 55.8L55.1 54.8L56.8 53.2L58.4 50.7L59.3 48.6L60.2 45.8L60.6 43.5L60.9 40.6L60.8 38.2L60.7 35.3L60.6 33.0L60.5 30.0L60.6 27.7L60.7 24.8L60.8 22.4L60.9 19.5L60.7 17.1Z", 0.8], "linc": ["M60.6 55.8L56.7 55.8L52.5 55.8L48.3 55.8L44.0 55.8L39.8 55.8L36.0 55.9L31.7 55.9L27.5 56.0L23.3 56.0L21.5 52.5L20.7 48.7L20.0 44.5L19.6 40.3L19.4 36.1L19.4 31.9L19.7 27.7L20.5 23.9L22.1 20.0L24.3 16.4L26.9 13.1L30.0 10.2L33.5 8.6L37.5 7.3L41.5 6.0L45.6 4.9L49.8 4.3L53.6 4.1L57.8 4.0L62.0 4.2L66.2 4.9L70.2 6.3L73.5 8.9L75.7 12.0L77.6 15.8L78.9 19.8L80.0 23.9L80.5 28.1L80.6 32.0L80.5 36.2L80.3 40.4L80.0 44.6L79.4 48.8L78.9 52.6L77.2 56.0L72.9 56.0L68.7 55.9L64.5 55.9Z", 1.1]};
  const $ = id => document.getElementById(id), now = () => Date.now(), num = (v, m = 1e5) => typeof v === 'number' && isFinite(v) ? clamp(v, -m, m) : 0, clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`, nth = n => n + (['th', 'st', 'nd', 'rd'][n] || 'th'), rid8 = () => [...crypto.getRandomValues(new Uint8Array(8))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
  const isId = s => typeof s === 'string' && /^[a-z0-9]{8}$/.test(s), hosted = /(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname);

  // ---------- one relay: a very small MQTT client over a web socket ----------
  const enc = new TextEncoder(), dec = new TextDecoder();
  const cat = (...a) => { const o = new Uint8Array(a.reduce((n, q) => n + q.length, 0)); let i = 0; for (const q of a) { o.set(q, i); i += q.length; } return o; }, str = s => { const b = enc.encode(s); return cat([b.length >> 8, b.length & 255], b); };
  const packet = (h, body) => { const L = []; let n = body.length; do { let d = n % 128; n = n >> 7; if (n) d |= 128; L.push(d); } while (n); return cat([h], L, body); };
  class Relay {
    constructor(url, topic, onmsg) { this.url = url; this.topic = topic; this.onmsg = onmsg; this.up = false; this.fails = 0; this.open(); }
    open() {
      if (this.dead) return; clearTimeout(this.tm); this.up = false; let ws; try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch (e) { return this.again(); } ws.binaryType = 'arraybuffer'; let buf = new Uint8Array(0); this.heard = now();
      const slow = setTimeout(() => { if (!this.up) ws.close(); }, 9000);
      ws.onopen = () => ws.send(packet(0x10, cat(str('MQTT'), [4, 2, 0, 40], str('beast-' + rid8() + rid8()))));
      ws.onmessage = e => {
        this.heard = now(); buf = buf.length ? cat(buf, new Uint8Array(e.data)) : new Uint8Array(e.data);
        for (;;) {
          if (buf.length < 2) return; let n = 0, k = 1, m = 1, b; do { if (k >= buf.length) return; if (k > 4) return ws.close(); b = buf[k++]; n += (b & 127) * m; m *= 128; } while (b & 128); if (n > 65536) return ws.close(); if (buf.length < k + n) return;
          const h = buf[0], p = buf.slice(k, k + n); buf = buf.slice(k + n);
          if (h >> 4 === 2) { if (p[1]) return ws.close(); ws.send(packet(0x82, cat([0, 1], str(this.topic), [0]))); } else if (h >> 4 === 9) { if (p[2] === 128) return ws.close(); this.up = true; this.fails = 0; clearTimeout(slow); this.onup && this.onup(); } else if (h >> 4 === 3) { const t = (p[0] << 8) + p[1]; this.onmsg(p.slice(2 + t + ((h >> 1) & 3 ? 2 : 0))); }
        }
      };
      ws.onclose = () => { clearTimeout(slow); if (this.ws === ws) { this.up = false; this.again(); } }; ws.onerror = () => { };
    }
    again() { if (this.dead) return; clearTimeout(this.tm); this.tm = setTimeout(() => this.open(), Math.min(15000, 700 * 2 ** this.fails++) * (.7 + Math.random() * .6)); }
    send(u) { if (this.up && this.ws.readyState === 1 && this.ws.bufferedAmount < 60000) this.ws.send(packet(0x30, cat(str(this.topic), u))); }
    ping() { if (!this.up) return; if (now() - this.heard > 45000) return this.kick(); if (this.ws.readyState === 1) this.ws.send(new Uint8Array([0xc0, 0])); }
    kick() { const w = this.ws; this.ws = null; try { w && w.close(); } catch (e) { } this.fails = 0; this.open(); } // after the phone was asleep
    stop() { this.dead = 1; clearTimeout(this.tm); try { this.ws.close(); } catch (e) { } }
  }

  // ---------- the room ----------
  let N = null; // everything about the room we are in
  const me = () => N.P[N.id], live = p => p === me() || now() - p.seen < AWAY, all = () => Object.values(N.P).filter(p => p.in).sort((a, b) => a.born - b.born || (a.id < b.id ? -1 : 1)), here = () => all().filter(live), rnow = () => now() + N.off;
  const known = id => CREW.some(c => c.id === id) ? id : CREW[0].id;
  async function join(code) {
    if (N) { if (N.code === code) return; leave(); } const id = rid8(), room = N = { code, id, P: {}, relays: [], q: [], off: 0, S: null, joined: -1, seq: now() % 1e9 * 100, seen: new Set(), t0: now(), pings: [], back: now(), beat: 0 };
    room.P[id] = { id, born: now(), in: false, seen: now(), who: 'colin' }; const raw = await crypto.subtle.digest('SHA-256', enc.encode('beast race key ' + code)), top = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('beast race room ' + code))); if (N !== room) return;
    room.key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); if (N !== room) return; const topic = 'beastrace1/' + [...top.slice(0, 16)].map(b => b.toString(16).padStart(2, '0')).join('');
    room.relays = CFG.relays.map((u, i) => { const r = new Relay(u, topic, d => unseal(room, d)); r.onup = () => { if (N !== room) return; if (!room.up) { room.up = 1; room.back = now(); } hello(); }; return r; }); room.timer = setInterval(() => { if (N === room) beat(); }, 80); history.replaceState(null, '', '#race=' + code);
  }
  function leave() { if (!N) return; const o = N; if (E.on && E.on.net) E.stop(); for (const p of Object.values(o.P)) { hide(p); drop(p); } say({ k: 'x' }); clearInterval(o.timer); N = null; setTimeout(() => o.relays.forEach(r => r.stop()), 400); history.replaceState(null, '', location.pathname + location.search); pill(); }

  // sending: straight to a phone where there is a direct line, through the relays otherwise
  function say(m, to, how) { // how: 'relay' goes over every relay, 'one' over a single shared one
    const room = N; if (!room || !room.key) return; m.f = room.id; m.n = ++room.seq; if (to) m.to = to.id; const s = JSON.stringify(m); if (how !== 'relay') { let left = 0; for (const p of to ? [to] : Object.values(room.P)) if (p.id !== room.id) { if (p.dc && p.dc.readyState === 'open' && p.dc.bufferedAmount < 30000) p.dc.send(s); else left++; } if (how === 'direct' || (!left && (to || how === 'one'))) return; }
    const up = room.relays.filter(r => r.up); if (!up.length) return; const iv = crypto.getRandomValues(new Uint8Array(12)); let use = up; if (how === 'one') { const i = room.relays.findIndex((r, i) => r.up && here().every(p => p.id === room.id || p.b >> i & 1)); if (i >= 0) use = [room.relays[i]]; }
    crypto.subtle.encrypt({ name: 'AES-GCM', iv }, room.key, enc.encode(s)).then(c => { const u = cat(iv, new Uint8Array(c)); for (const r of use) r.send(u); }).catch(() => { });
  }
  async function unseal(room, u) { if (u.length < 30 || N !== room) return; try { const d = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, room.key, u.slice(12)); if (N === room) take(JSON.parse(dec.decode(d))); } catch (e) { } }
  function take(m, via) {
    if (!m || !isId(m.f) || m.f === N.id || (m.to && m.to !== N.id) || typeof m.n !== 'number') return; const key = m.f + m.n; if (N.seen.has(key)) return; N.seen.add(key); if (N.seen.size > 3000) N.seen = new Set([...N.seen].slice(-1200));
    let p = N.P[m.f]; if (m.k === 'x') { if (p) { hide(p); drop(p); delete N.P[m.f]; draw(); } return; } if (!p) { if (Object.keys(N.P).length > 24) return; p = N.P[m.f] = { id: m.f, born: 9e15, in: false, who: 'colin', tries: 0 }; setTimeout(() => N && hello(), 100 + Math.random() * 300); } p.seen = now();
    if (m.k === 'h') { if (p.hn > m.n) return; p.hn = m.n; Object.assign(p, { born: num(m.born, 9e15), in: !!m.in, who: known(m.who), vote: Array.isArray(m.vote) ? [num(m.vote[0]), COURSE[m.vote[1]] ? m.vote[1] : ''] : null, rd: num(m.rd), go: num(m.go), b: num(m.b), fin: Array.isArray(m.fin) ? [num(m.fin[0]), num(m.fin[1]), num(m.fin[2])] : null, far: num(m.far) }); }
    else if (m.k === 'S') host(m.S); else if (m.k === 's') { if (!p.st || m.n > p.sn) { p.sn = m.n; const a = m.d || []; p.st = { t: num(a[0], 9e15), x: num(a[1], 5e3), y: num(a[2], 5e3), z: num(a[3], 5e3), a: num(a[4], 1e4), vx: num(a[5], 120), vz: num(a[6], 120), w: num(a[7], 9), p: num(a[8], 3), r: num(a[9], 3), s: num(a[10]), rid: COURSE[a[11]] ? a[11] : '', n: num(a[12]), st: num(a[13], 1), got: now() }; } }
    else if (m.k === 'p') say({ k: 'q', t: num(m.t, 9e15), r: rnow() }, p); else if (m.k === 'q') { const rtt = now() - num(m.t, 9e15); if (rtt >= 0 && rtt < 4000 && N.S && N.S.by === p.id) { N.pings.push([rtt, num(m.r, 9e15) - (now() - rtt / 2)]); if (N.pings.length > 12) N.pings.shift(); N.off = N.pings.reduce((a, b) => b[0] < a[0] ? b : a)[1]; } }
    else if (m.k === 'o' || m.k === 'a') signal(p, m);
  }
  function hello() { const p = me(); if (!p) return; say({ k: 'h', born: p.born, in: p.in, who: p.who, vote: p.vote, rd: p.rd, go: p.go, fin: p.fin, far: p.far, b: N.relays.reduce((b, r, i) => b | (r.up ? 1 << i : 0), 0) }); if (N.S && N.S.by === N.id) say({ k: 'S', S: N.S }); }

  // ---------- direct lines between phones ----------
  function drop(p) { const pc = p.pc; p.pc = p.dc = null; if (pc) { pc.onconnectionstatechange = null; try { pc.close(); } catch (e) { } } }
  function wire(p, pc, dc) { dc.onopen = () => { if (p.pc === pc) { p.dc = dc; p.tries = 0; hello(); } }; dc.onmessage = e => { if (N && N.P[p.id] === p && typeof e.data === 'string' && e.data.length < 16000) try { const m = JSON.parse(e.data); if (m && m.f === p.id) take(m, 1); } catch (x) { } }; dc.onclose = () => { if (p.pc === pc) drop(p); }; }
  function line(p) { const pc = new RTCPeerConnection({ iceServers: CFG.stun.length ? [{ urls: CFG.stun }] : [] }); drop(p); p.pc = pc; p.pcT = now(); pc.onconnectionstatechange = () => { if (p.pc === pc && /failed|closed/.test(pc.connectionState)) drop(p); }; return pc; }
  const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
  async function call(p) { try { p.tries = (p.tries || 0) + 1; p.sid = rid8(); const sid = p.sid, pc = line(p); wire(p, pc, pc.createDataChannel('race', { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (N && p.pc === pc) say({ k: 'o', sid, sdp: pc.localDescription.sdp }, p, 'relay'); } catch (e) { drop(p); } }
  async function signal(p, m) { if (!CFG.rtc || typeof RTCPeerConnection === 'undefined' || typeof m.sdp !== 'string' || !isId(m.sid)) return; try { if (m.k === 'o') { if (N.id < p.id) return; const pc = line(p); p.sid = m.sid; pc.ondatachannel = e => wire(p, pc, e.channel); await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); if (N && p.pc === pc) say({ k: 'a', sid: m.sid, sdp: pc.localDescription.sdp }, p, 'relay'); } else if (p.pc && p.sid === m.sid && p.pc.signalingState === 'have-local-offer') await p.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); } catch (e) { drop(p); } }

  // ---------- one phone keeps the score; if it goes quiet the next one takes over ----------
  function host(S) { // take over what the scorekeeper says, unless ours is newer
    if (!S || !isId(S.by) || typeof S.term !== 'number' || typeof S.n !== 'number') return; const o = N.S; if (o && (S.term < o.term || (S.term === o.term && (S.by > o.by || (S.by === o.by && S.rev <= o.rev))))) return;
    const ids = a => (Array.isArray(a) ? a : []).filter(isId).slice(0, 24), map = (m, f) => { const q = {}; for (const k of Object.keys(m || {}).slice(0, 40)) if (isId(k)) q[k] = f(m[k]); return q; };
    const T = { by: S.by, term: num(S.term), rev: num(S.rev, 1e9), n: num(S.n), ph: ['lobby', 'vote', 'load', 'race'].includes(S.ph) ? S.ph : 'lobby', opts: (Array.isArray(S.opts) ? S.opts : []).filter(r => COURSE[r]).slice(0, 3), ends: num(S.ends, 9e15), rid: COURSE[S.rid] ? S.rid : '', go: num(S.go, 9e15), run: ids(S.run), slots: map(S.slots, v => Math.abs(num(v, 7) | 0)), wins: map(S.wins, v => num(v, 999)), fin: map(S.fin, v => num(v, 9999)), res: S.res && COURSE[S.res.rid] ? { rid: S.res.rid, L: (Array.isArray(S.res.L) ? S.res.L : []).slice(0, 8).map(q => [isId(q[0]) ? q[0] : '', known(q[1]), num(q[2], 9999), Math.abs(num(q[3], 7) | 0)]) } : null };
    if (!o || o.by !== T.by) N.pings = []; N.S = T; phase(o);
  }
  const pick3 = last => { const L = ORDER.filter(r => r !== last); for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, 3); };
  const change = o => { const S = N.S, was = Object.assign({}, S); Object.assign(S, o); S.rev++; phase(was); hello(); };
  const votes = r => here().filter(p => p.vote && p.vote[0] === N.S.n && p.vote[1] === r);
  function lead(t) {
    const S = N.S, L = here(); if (!L.length || !me().in || (N.woke && t - N.back < 2500)) return;
    if (!S || S.by !== N.id) { // nobody is keeping score: the longest in the room steps up
      const boss = S && N.P[S.by]; if (boss && boss.in && now() - boss.seen < 7000) return; if (t - N.back < (S ? 5000 : N.made ? 900 : 5000) || L[0].id !== N.id || !N.relays.some(r => r.up)) return;
      N.S = Object.assign({ n: 1, ph: 'lobby', opts: pick3(G().rid), ends: 0, rid: '', go: 0, run: [], slots: {}, wins: {}, fin: {}, res: null }, S, { by: N.id, term: (S ? S.term : 0) + 1, rev: 1 }); phase(S); hello(); return;
    }
    const r = rnow(); let sl = null; L.forEach(p => { if (S.slots[p.id] === undefined && L.indexOf(p) < 24) { sl = sl || Object.assign({}, S.slots); for (const k in sl) if (!N.P[k]) delete sl[k]; const used = Object.values(sl); let i = 0; while (used.includes(i) && i < 7) i++; sl[p.id] = i; } }); if (sl) return change({ slots: sl });
    if (S.ph === 'lobby') { if (L.length > 1 && L.some(p => p.go === S.n)) change({ ph: 'vote', ends: r + CFG.vote * 1000 }); }
    else if (S.ph === 'vote') {
      if (L.length < 2) return change({ ph: 'lobby', ends: 0 }); const n = L.filter(p => p.vote && p.vote[0] === S.n).length; if (n === L.length && S.ends - r > 3000) return change({ ends: r + 3000 });
      if (r >= S.ends) { if (!n) return change({ ph: 'lobby', ends: 0 }); const c = S.opts.map(o => votes(o).length), top = Math.max(...c), T = S.opts.filter((o, i) => c[i] === top); change({ ph: 'load', rid: T[Math.random() * T.length | 0], go: 0, run: L.slice(0, MAX).map(p => p.id), fin: {}, res: null, ends: r + CFG.load * 1000 }); }
    } else { const run = S.run.map(i => N.P[i]).filter(p => p && p.in && live(p)); if (!run.length && t - N.back > 6000) return change({ ph: 'lobby', n: S.n + 1, opts: pick3(S.rid), ends: 0 });
      if (S.ph === 'load') { if (run.every(p => p.rd === S.n) || r > S.ends) change({ ph: 'race', go: r + 5200, ends: 0 }); return; }
      let f = null; for (const i of S.run) { const p = N.P[i]; if (p && p.fin && p.fin[0] === S.n && S.fin[i] === undefined) { f = f || Object.assign({}, S.fin); f[i] = p.fin[1]; } } if (f) { const first = Object.values(f).some(v => v > 0); return change({ fin: f, ends: S.ends || (first ? r + CFG.late * 1000 : 0) }); }
      if (run.every(p => S.fin[p.id] !== undefined) || (S.ends && r > S.ends) || r > S.go + 420000) { const L2 = S.run.map(i => [i, N.P[i] ? N.P[i].who : 'colin', S.fin[i] || -1, S.slots[i] || 0]).sort((a, b) => (a[2] < 0) - (b[2] < 0) || a[2] - b[2]), w = Object.assign({}, S.wins); if (L2[0] && L2[0][2] > 0) w[L2[0][0]] = (w[L2[0][0]] || 0) + 1; change({ ph: L.length > 1 ? 'vote' : 'lobby', n: S.n + 1, opts: pick3(S.rid), ends: L.length > 1 ? r + CFG.next * 1000 : 0, res: { rid: S.rid, L: L2 }, wins: w }); }
    }
  }
  function phase(o) { const S = N.S; if (o && (o.ph !== S.ph || o.n !== S.n)) { if (S.ph === 'vote' && !showing() && G().mode === 'play' && !(E.on && E.on.net)) E.api.toast('Vote for the next race', 3); if (S.ph !== 'race' && S.ph !== 'load' && E.on && E.on.net && E.on.ph !== 'done') { const q = E.on; if (!me().fin || me().fin[0] !== q.net.n) { E.stop(); E.api.banner('Time is up', 'The others are done', 2.4); open(); } } } draw(); }

  // ---------- the clock behind it all ----------
  function beat() {
    const t = now(), S = N.S, p = me(), g = G(); if (t - N.beat > 5000 && N.beat) { N.back = t; N.woke = 1; for (const r of N.relays) r.kick(); } N.beat = t; // the phone was asleep: look around before taking charge again
    const k = N.k = (N.k || 0) + 1, every = (w, ms) => t - (N['_' + w] || 0) >= ms && (N['_' + w] = t); if (g.mode === 'play' && p.in) p.who = known(g.save.who); p.seen = t; for (const q of Object.values(N.P)) if (q !== p && t - q.seen > GONE) { hide(q); drop(q); delete N.P[q.id]; }
    if (every('h', 950)) hello(); if (every('ka', 18000)) for (const r of N.relays) r.ping(); if (S && S.by !== N.id && N.P[S.by] && every('p', N.pings.length < 5 ? 400 : 2000)) say({ k: 'p', t: now() }, N.P[S.by]);
    if (CFG.rtc && typeof RTCPeerConnection !== 'undefined' && every('rtc', 480)) for (const q of Object.values(N.P)) if (q !== p && live(q)) { if (q.pc && !q.dc && t - q.pcT > 13000) drop(q); if (!q.pc && N.id < q.id && q.hn && t - (q.pcT || 0) > [0, 1500, 6000, 15000][Math.min(3, q.tries || 0)]) call(q); }
    if (every('l', 200)) lead(t);
    if (p.in && g.mode === 'play' && g.R && here().length > 1) { const V = g.van, on = E.on, race = on && on.net, mv = Math.hypot(V.vx, V.vz) > .2 || (race && on.ph !== 'count'); if (mv || k % 8 === 0) { const f = (v, d = 2) => +v.toFixed(d), m = { k: 's', d: [Math.round(rnow()), f(V.x), f(V.y), f(V.z), f(V.a, 3), f(V.vx), f(V.vz), f(V.yaw, 3), f(V.pitch, 3), f(V.roll, 3), race ? f(on.ps, 1) : 0, g.rid, race ? on.net.n : 0, V.boosting ? 1 : 0] }, need = Object.values(N.P).some(q => q !== p && live(q) && !(q.dc && q.dc.readyState === 'open')); N.slow = need; say(m, null, need && k % 2 ? 'direct' : 'one'); } }
    if (S && p.in && g.mode === 'play' && (S.ph === 'load' || S.ph === 'race') && N.joined !== S.n && S.run.includes(N.id) && !(p.fin && p.fin[0] === S.n)) { if (S.ph === 'race' && rnow() > S.go + 20000) { N.joined = S.n; p.fin = [S.n, -1]; hello(); } else enter(S); }
    if (every('ui', 240)) { ticks(); pill(); }
  }
  // everybody travels to the winning place and lines up
  async function enter(S) {
    N.joined = S.n; const room = N, a = E.api, g = G(), n = S.n, wait = ms => new Promise(r => setTimeout(r, ms)); a.closeMenu(); if (E.on) E.stop(); a.free(); for (let i = 0; i < 100 && (a.busy() || E.show || g.jam); i++) await wait(100); if (N !== room || room.S.n !== n) return; if (g.inside) a.leaveCabin(); a.toast(`${REGIONS[S.rid].name} it is`, 2.5);
    if (g.rid !== S.rid) { await a.travel(S.rid); if (g.rid !== S.rid) { N && (N.joined = -1); return; } } if (N !== room || room.S.n !== n || (room.S.ph !== 'load' && room.S.ph !== 'race')) return;
    a.setBusy(true); a.fade(() => { a.setBusy(false); if (N !== room || room.S.n !== n) return; a.closeMenu(); setup(room.S); me().rd = n; hello(); });
  }
  function setup(S) {
    const C = E.path(G().R, S.rid), row = i => [5 + (i >> 1) * 9, i % 2 ? 1.9 : -1.9], my = S.run.indexOf(N.id), room = N;
    E.setup('race', S.rid, 1, false, {
      n: S.n, grid: row(my), vans: () => S.run.filter(i => i !== N.id && N.P[i]).map(i => { const p = N.P[i], v = van(p), g = row(S.run.indexOf(i)), q = C.at(C.s0 - g[0], g[1]); Object.assign(v, { s: C.s0 - g[0], lat: g[1], done: 0, v: 0, race: S.n, x: q.x, z: q.z, a: q.a, y: G().R.h(q.x, q.z), px: 0 }); p.st = null; return v; }),
      clock: () => room.S && room.S.n === S.n && room.S.go && room.S.ph === 'race' ? 3.6 + (now() + room.off - room.S.go) / 1000 : 0, time: () => Math.max(0, (now() + room.off - room.S.go) / 1000), drive: on => { on.fin = on.vans.filter(v => v.done && v.done < on.time); },
      finish: on => { const t = +on.time.toFixed(2); N.last = { n: S.n, t }; const me1 = me(); me1.fin = [S.n, t]; hello(); on.over = 1; E.api.earn([250, 150, 100][on.place - 1] || 50); E.stop(); open(); },
      stopped: on => { const p = N && me(); if (p && N.S && N.S.n === S.n && !(p.fin && p.fin[0] === S.n)) { p.fin = [S.n, -1]; hello(); setTimeout(() => { if (N && !E.on) open(); }, 60); } }
    });
    E.on.C = C; $('evName').textContent = 'Online race';
  }

  // ---------- the other guys' vans ----------
  const G = () => E.api.G, slot = p => (N.S && N.S.slots[p.id]) || 0, V3 = {};
  const names = () => { const c = {}, o = {}; for (const p of all()) { c[p.who] = (c[p.who] || 0) + 1; o[p.id] = (CREW.find(q => q.id === p.who) || CREW[0]).name + (c[p.who] > 1 ? ' ' + c[p.who] : ''); } return o; };
  function van(p) { const k = slot(p); if (!p.v || p.v.k !== k) { hide(p); const c = COLS[k]; p.v = E.rival('n' + k, { name: '', col: c[0], n: String(k + 1) }); Object.assign(p.v, { k, fresh: 1, x: 0, y: 0, z: 0, a: 0, s: 0, lat: 0, v: 0, done: 0, tag: new T3.Sprite(new T3.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })) }); p.v.tag.scale.set(3.6, .9, 1); p.v.tag.position.y = 4.15; p.v.g.add(p.v.tag); p.v.id = p.id; }
    const nm = names()[p.id] || 'Colin'; if (p.v.name !== nm) { p.v.name = nm; const m = p.v.tag.material; m.map && m.map.dispose(); m.map = canvasTex(256, 64, (c, w, h) => { c.fillStyle = COLS[k][0]; c.beginPath(); c.roundRect(4, 6, w - 8, h - 12, 26); c.fill(); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); c.fillStyle = k === 2 ? '#1c1305' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '34px "Bowlby One",Impact,sans-serif'; c.fillText(nm, w / 2, h / 2 + 2, w - 40); }); m.needsUpdate = true; } return p.v; }
  const hide = p => { const v = p.v; if (v && v.g.parent) v.g.parent.remove(v.g); if (v) v.fresh = 1; };
  function step(dt) {
    if (!N) return; const g = G(), R = g.R, V = g.van, on = E.on, t = now(), r = rnow();
    for (const p of Object.values(N.P)) {
      if (p.id === N.id) continue; const st = p.st, racing = on && on.net, run = racing && on.vans.find(v => v.id === p.id); if (racing ? !run : (on || !p.in || !st || st.rid !== g.rid || t - st.got > 5000)) { hide(p); continue; }
      const v = run || van(p); if (v.g.parent !== R.g) { R.g.add(v.g); v.g.visible = true; v.fresh = 1; } if (run && p.fin && p.fin[0] === on.net.n && p.fin[1] > 0) v.done = p.fin[1];
      if (st && st.rid === g.rid && (!run || st.n === on.net.n)) { const age = clamp((r - st.t) / 1000, 0, .7), go = t - st.got > 1500 ? 0 : 1, x = st.x + st.vx * age * go, z = st.z + st.vz * age * go, a = st.a + st.w * age * go, far = Math.hypot(x - v.x, z - v.z) > 14, k = v.fresh || far ? 1 : 1 - Math.exp(-11 * dt); v.fresh = 0;
        // glide with its own speed, then close the gap to where it really is
        const sp = Math.hypot(st.vx, st.vz) * Math.sign(st.vx * Math.sin(st.a) + st.vz * Math.cos(st.a) || 1); if (k < 1 && go) { v.x += st.vx * dt; v.z += st.vz * dt; } v.x = lerp(v.x, x, k); v.z = lerp(v.z, z, k); const a0 = v.a; v.a += angDiff(v.a, a) * k; const gy = R.h(v.x, v.z); v.y = k === 1 ? st.y : damp(v.y, Math.max(gy - .3, st.y), 14, dt); v.p = k === 1 ? st.p : damp(v.p || 0, st.p, 10, dt); v.r = k === 1 ? st.r : damp(v.r || 0, st.r, 10, dt); const dv = (sp - v.v) / Math.max(dt, .001); v.v = damp(v.v, sp, 9, dt); v.turn = damp(v.turn || 0, angDiff(a0, v.a) / Math.max(dt, .001), 8, dt); v.dv = damp(v.dv || 0, clamp(dv, -14, 14), 5, dt); if (run) { v.s = st.s + sp * age * go; const c = on.C.find(v.x, v.z, v.s); v.lat = c[1]; }
        if (v.v > 9 && Math.random() < dt * 24) { const o = Math.random() < .5 ? .95 : -.95, s = Math.sin(v.a), c = Math.cos(v.a); FX.emit(v.x - s * 2.3 + c * o, v.y + .3, v.z - c * 2.3 - s * o, s * v.v * .3, .9 + Math.random(), c * v.v * .3, .3, 2.2, .9, .3, [.93, .95, 1]); } if (st.st && Math.random() < dt * 40) FX.emit(v.x - Math.sin(v.a) * 3.8, v.y + .5, v.z - Math.cos(v.a) * 3.8, st.vx * .5, .4, st.vz * .5, .5, 1.6, .35, .9, [1, .32, .05]); }
      v.g.position.set(v.x, v.y + .11, v.z); v.g.rotation.set(v.p || 0, v.a, v.r || 0); v.body.rotation.set(clamp((v.dv || 0) * -.004, -.05, .05), 0, clamp((v.turn || 0) * v.v * .006, -.09, .09)); v.spin += v.v * dt / .43; for (const o of v.wheels) { o.w.rotation.x = v.spin; if (o.front) o.p.rotation.y = clamp((v.turn || 0) * 4.5 / Math.max(4, v.v), -.5, .5); } { const d = Math.hypot(v.x - V.x, v.z - V.z), k = clamp(d / 16, .75, 4.5); v.tag.scale.set(3.6 * k, .9 * k, 1); v.tag.position.y = 3.7 + .45 * k; v.tag.material.opacity = smooth(3, 7, d); }
      if (g.onFoot || g.inside || (on && on.ph === 'count') || a0busy()) continue; if (Math.hypot(v.x - V.x, v.z - V.z) < 8.2 && Math.abs(V.y - v.y) < 2) shove(v, V);
    }
  }
  const a0busy = () => E.api.busy();
  // each phone moves only its own van, so a bump gives half on each side
  function shove(v, V) { const s = Math.sin(V.a), c = Math.cos(V.a), st = N.P[v.id].st || { vx: 0, vz: 0 }; for (const o of [2.4, 0, -2.4]) for (const q of [2.4, 0, -2.4]) { const dx = v.x + Math.sin(v.a) * q - V.x - s * o, dz = v.z + Math.cos(v.a) * q - V.z - c * o, d = Math.hypot(dx, dz) || .01, k = 2.12 - d; if (k <= 0) continue; const nx = dx / d, nz = dz / d, rv = (V.vx - st.vx) * nx + (V.vz - st.vz) * nz; V.x -= nx * k * .4; V.z -= nz * k * .4; if (rv > .3) { V.vx -= nx * rv * .5; V.vz -= nz * rv * .5; if (rv > 2.5 && now() - (v.hit || 0) > 350) { v.hit = now(); E.api.bump(rv, V.x + s * o, V.z + c * o); } } } }

  // ---------- what you see ----------
  const showing = () => N && !$('menu').hidden && $('net'); let html = '';
  const thumbs = {}, thumb = id => { const f = G().faces || {}, u = f[id] || f.colin; if (!u) return ''; if (!thumbs[u]) { const b = atob(u.split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); thumbs[u] = URL.createObjectURL(new Blob([a], { type: 'image/jpeg' })); } return thumbs[u]; }, face = p => thumb(p.who), dot = k => `<i class="dot" style="background:${COLS[k][0]}"></i>`;
  const left = () => N.S && N.S.ends ? Math.max(0, Math.ceil((N.S.ends - rnow()) / 1000)) : 0;
  function status() { const S = N.S, n = here().length; if (!N.relays.some(r => r.up) && !Object.values(N.P).some(p => p.dc)) return now() - N.t0 > 12000 ? 'Cannot reach the others. Check your connection, still trying' : 'Connecting'; if (!S) return 'Looking for the others'; if (S.ph === 'lobby') return n < 2 ? 'Send the link and wait here, or drive around until somebody joins' : `${n} of you are here`; if (S.ph === 'vote') return `Voting ends in ${left()}`; if (S.ph === 'load') return `Off to ${REGIONS[S.rid].name}`; return S.run.includes(N.id) ? (S.ends ? `Waiting for the rest, ${left()} seconds left` : 'Waiting for the rest') : `They are racing at ${REGIONS[S.rid].name}. You are in the next one`; }
  function body() {
    const S = N.S, nm = names(), A = all(), k = p => S && S.slots[p.id] !== undefined ? S.slots[p.id] : 0, opt = (d, t, s, c) => `<button class="opt ${c || ''}" data-ev="net:${d}">${t}<small>${s}</small></button>`; let h = `<p id="netSay"></p>`;
    const table = L => `<ol class="res">${L.map(q => `<li class="${q[3] ? 'me' : ''}"><b>${dot(q[0])}${q[1]}</b><span>${q[2]}</span></li>`).join('')}</ol>`;
    if (S && S.ph === 'race') { const L = S.run.map(i => { const p = N.P[i], f = p && p.fin && p.fin[0] === S.n ? p.fin[1] : S.fin[i]; return [S.slots[i] || 0, p ? nm[i] : 'Gone', f > 0 ? clock(f) : f ? 'Out' : p && live(p) ? 'Still racing' : 'Lost signal', i === N.id, f > 0 ? f : 1e6 + (f ? 1 : 0)]; }).sort((a, b) => a[4] - b[4]); h += table(L); }
    else if (S && S.res) { const L = S.res.L, i = L.findIndex(q => q[0] === N.id); h += `<h3>${i === 0 && L[0][2] > 0 ? 'You win!' : i > 0 && L[i][2] > 0 ? `You came ${nth(i + 1)}` : REGIONS[S.res.rid].name}</h3>` + table(L.map(q => [q[3], nm[q[0]] || (CREW.find(c => c.id === q[1]) || CREW[0]).name, q[2] > 0 ? clock(q[2]) : 'Did not finish', q[0] === N.id])); }
    if (S && (S.ph === 'lobby' || S.ph === 'vote')) { const v = me().vote; h += `<h3>Vote for the next race${S.ph === 'vote' ? '<span id="netT"></span>' : ''}</h3><div class="arena">${S.opts.map(r => { const w = votes(r), on = v && v[0] === S.n && v[1] === r, M = MAPS[r] || ['', 0]; return `<button data-ev="net:vote:${r}" class="${on ? 'cur' : ''}"><svg viewBox="0 0 100 60"><path d="${M[0]}"/></svg><b>${REGIONS[r].name}</b><small>${COURSE[r].name}, ${M[1]} ${M[1] === 1 ? 'mile' : 'miles'}</small><span>${w.map(p => `<img src="${face(p)}" alt="" style="border-color:${COLS[k(p)][0]}">`).join('')}<em>${w.length === 1 ? '1 vote' : w.length + ' votes'}</em></span></button>`; }).join('')}</div>`; if (S.ph === 'lobby' && here().length > 1) h += `<div class="grid" style="margin-top:10px">${opt('go', 'Start the vote', `${CFG.vote} seconds, then you race`, 'big')}</div>`; }
    h += `<h3>In the room</h3><div class="folks">${A.map(p => `<div class="${live(p) ? '' : 'away'}"><img src="${face(p)}" alt="" style="border-color:${COLS[k(p)][0]}"><b>${nm[p.id]}</b><small>${p.id === N.id ? 'You' : live(p) ? COLS[k(p)][1] + ' van' : 'Away'}${S && S.wins[p.id] ? `, ${S.wins[p.id]} ${S.wins[p.id] > 1 ? 'wins' : 'win'}` : ''}</small></div>`).join('')}</div>`;
    h += `<div class="grid">${opt('send', 'Send the link', N.note || 'Text it to the guys. Whoever taps it is in', A.length < 2 ? 'big' : '')}${opt('drive', 'Drive around', 'Stay in the room. You see each other in the same place')}</div>`;
    h += `<h3>Play as</h3><div class="folks pick">${CREW.filter(c => G().crew[c.id] && (G().faces || {})[c.id]).map(c => `<button data-ev="net:who:${c.id}" class="${c.id === G().save.who ? 'cur' : ''}"><img src="${thumb(c.id)}" alt=""><b>${c.name}</b></button>`).join('')}</div><div class="grid" style="margin-top:14px">${opt('leave', 'Leave the room', 'Back to playing on your own')}</div>`; return h;
  }
  function draw() { if (!showing()) return; const b = body(); if (b !== html) { const f = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.ev : ''; html = b; $('net').innerHTML = b; if (f) { const q = $('net').querySelector(`[data-ev="${f}"]`); q && q.focus({ preventScroll: true }); } } ticks(1); }
  function ticks(only) { if (!showing()) return; if (!only) return draw(); const s = status(), e = $('netSay'), t = $('netT'); if (e && e.textContent !== s) e.textContent = s; if (t) { const q = left() === 1 ? ', 1 second left' : `, ${left()} seconds left`; if (t.textContent !== q) t.textContent = q; } }
  function pill() { let b = $('netPill'); if (!N || !me().in) { if (b) b.hidden = true; return; } if (!b) { b = document.createElement('button'); b.id = 'netPill'; $('tl').append(b); b.addEventListener('click', () => { Snd.blip(); open(); }); } const S = N.S, n = here().length, s = E.on || E.api.busy() ? '' : S && S.ph === 'vote' ? `Vote now, ${left()}` : S && (S.ph === 'race' || S.ph === 'load') ? 'Race on, see it' : n < 2 ? 'Online room, just you' : `Online room, ${n} here`; b.hidden = !s; if (b.textContent !== s) b.textContent = s; b.classList.toggle('hot', !!S && S.ph === 'vote'); }
  function open() { const a = E.api; if (!N) return; if (!me().in) { me().in = true; me().born = now(); me().who = known(G().save.who); hello(); } if (a.busy() || E.show || (E.on && E.on.net)) return setTimeout(() => N && !(E.on && E.on.net) && !showing() && open(), 400); html = ''; a.menu('<h2>Online race</h2>', '<div id="net"></div>'); draw(); }
  const link = () => SITE_() + '#race=' + N.code, SITE_ = () => hosted ? location.origin + location.pathname : SITE;
  async function send() { const d = { title: 'Beast', text: 'Race me in Beast. Tap to join:', url: link() }; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share(d); return; } } catch (e) { if (e && e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(link()); E.api.toast('Link copied. Paste it in a text', 3); note('Link copied. Paste it in a text'); } catch (e) { note(link()); } }
  const note = s => { if (!N) return; N.note = s; draw(); };
  const code = () => [...crypto.getRandomValues(new Uint8Array(14))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''), inLink = () => { const m = /^#race=([a-z0-9]{3,40})$/.exec(location.hash); return m && m[1]; };
  function create() { join(code()); N.made = 1; open(); }
  function click(x, r) {
    if (x === 'open') { if (!N) create(); else open(); return; } if (!N) return; const p = me();
    if (x === 'vote' && N.S && N.S.opts.includes(r)) { p.vote = [N.S.n, r]; hello(); draw(); } else if (x === 'go' && N.S) { p.go = N.S.n; hello(); lead(now()); } else if (x === 'who') { E.api.who(r); p.who = known(r); hello(); draw(); } else if (x === 'send') send(); else if (x === 'drive') E.api.closeMenu(); else if (x === 'leave') { leave(); E.api.closeMenu(); E.api.toast('You left the room', 2); }
  }
  const E = Ev; let wantIn = false;
  const ui = Ev.net = {
    step, click, open, dots(f) { if (N) for (const p of Object.values(N.P)) if (p.v && p.v.g.parent) f(p.v.x, p.v.z, 8, COLS[p.v.k][0], 1); }, button: () => hosted ? `<div class="grid" style="margin-top:12px"><button class="opt big" data-ev="net:open">Race the guys online<small>${N ? 'You are in a room. Open it' : 'Send a link, vote on the place, race'}</small></button></div>` : `<div class="grid" style="margin-top:12px"><a class="opt big" href="${SITE}#race=new" target="_blank" rel="noopener">Race the guys online<small>Opens the web version, where online races work</small></a></div>`,
    // the title screen: a second button, or straight in when somebody sent a link
    ready() { const l = inLink(), b = document.createElement(hosted ? 'button' : 'a'); if (l && hosted) { $('play').textContent = l === 'new' ? 'Set up a race' : 'Join the race'; wantIn = true; if (l !== 'new') { join(l); const s = document.createElement('p'); s.id = 'netWho'; $('go').prepend(s); const w = setInterval(() => { if (G().mode !== 'title' || !N) return clearInterval(w); const n = Object.values(names()); s.textContent = n.length ? `${n.length > 1 ? n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1] + ' are' : n[0] + ' is'} in the room` : ''; }, 500); } return; } b.id = 'netGo'; b.textContent = 'Race the guys online'; if (hosted) b.addEventListener('click', () => { wantIn = true; E.api.start(); }); else { b.href = SITE + '#race=new'; b.target = '_blank'; b.rel = 'noopener'; } $('go').append(b); },
    started() { if (!wantIn) return; wantIn = false; setTimeout(() => { if (N) open(); else create(); }, 500); }, get room() { return N; }, CFG
  };
  addEventListener('hashchange', () => { const l = inLink(); if (!l || !hosted || (N && N.code === l)) return; if (N) leave(); if (l === 'new') { if (G().mode === 'play') create(); return; } join(l); if (G().mode === 'play') open(); else if (!$('play').disabled) { wantIn = true; $('play').textContent = 'Join the race'; } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && N) { if (now() - N.beat > 5000) beat(); else for (const r of N.relays) if (!r.up) r.kick(); hello(); } }); addEventListener('pagehide', e => { if (N && !e.persisted) say({ k: 'x' }); });
  const { COURSE, ORDER } = Ev; return ui;
})();
