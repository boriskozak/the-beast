// Live voice in an online room. Off unless the room link starts with "talk" (…/#race=newtalk makes one).
// Everybody starts muted and can listen without giving the microphone. It is only asked for on a tap, and let go on mute, on leaving, or when the page is hidden.
// Voice goes straight from phone to phone on its own connections, apart from the race data. It never passes through the relays and nothing is recorded.
'use strict';
const Voice = (() => {
  const T = { stream: null, on: false, busy: false, talk: false, lvl: 0, need: false }, KBPS = 20; let bar = null, meter = null, duck = 1;
  const net = () => Ev.net.wire, room = () => { const N = net().N; return N && N.code.startsWith('talk') && typeof RTCPeerConnection !== 'undefined' ? N : null; };
  const quiet = sdp => sdp.replace(/a=fmtp:(\d+) ((?:[^\r\n]*;)?useinbandfec=1[^\r\n]*)/g, (m, a, b) => /usedtx/.test(b) ? m : `a=fmtp:${a} ${b};usedtx=1`); // send next to nothing while nobody speaks
  function drop(p) { const v = p.voice; p.voice = null; if (!v) return; v.pc.onconnectionstatechange = null; try { v.pc.close(); } catch (e) { } if (v.el) { v.el.srcObject = null; v.el.remove(); } }
  function line(p, sid) {
    drop(p); const s = net().CFG.stun, pc = new RTCPeerConnection({ iceServers: s.length ? [{ urls: s }] : [] }), v = p.voice = { pc, sid, t: Date.now(), up: false, tx: null, el: null };
    pc.onconnectionstatechange = () => { if (p.voice !== v) return; v.up = pc.connectionState === 'connected'; if (v.up) { p.vtries = 0; play(); } if (/failed|closed/.test(pc.connectionState)) drop(p); };
    pc.ontrack = e => { const a = v.el = document.createElement('audio'); a.autoplay = true; a.setAttribute('playsinline', ''); a.srcObject = new MediaStream([e.track]); a.style.display = 'none'; document.body.append(a); play(); }; return v;
  }
  function play() { T.need = false; const N = net().N; if (N) for (const p of Object.values(N.P)) { const a = p.voice && p.voice.el; if (a && a.paused) a.play().catch(e => { if (e && e.name === 'NotAllowedError') T.need = true; }); } } // some phones want a tap first, and the game gets plenty
  const gathered = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
  const mic = () => T.on && T.stream ? T.stream.getAudioTracks()[0] : null;
  async function feed(v) { if (!v.tx) return; try { await v.tx.replaceTrack(mic()); const q = v.tx.getParameters(); if (q.encodings && q.encodings[0]) { q.encodings[0].maxBitrate = KBPS * 1000; await v.tx.setParameters(q); } } catch (e) { } }
  async function call(p) { const sid = net().rid8(); p.vtries = (p.vtries || 0) + 1; p.vT = Date.now(); const v = line(p, sid); try { v.tx = v.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender; await v.pc.setLocalDescription(await v.pc.createOffer()); await gathered(v.pc); if (p.voice !== v) return; net().say({ k: 'vo', sid, sdp: quiet(v.pc.localDescription.sdp) }, p, 'relay'); feed(v); } catch (e) { if (p.voice === v) drop(p); } }
  async function take(p, m) {
    const N = room(); if (!N) return; if (m.k === 'vt') { const was = p.talk; p.talk = !!m.on; if (p.talk) p.talkT = Date.now(); if (p.talk !== was) show(); return; } if ((m.k !== 'vo' && m.k !== 'va') || typeof m.sdp !== 'string' || !/^[a-z0-9]{8}$/.test(m.sid)) return;
    try { if (m.k === 'vo') { if (N.id < p.id) return; const v = line(p, m.sid); await v.pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); const t = v.pc.getTransceivers()[0]; if (!t) return drop(p); t.direction = 'sendrecv'; v.tx = t.sender; await v.pc.setLocalDescription(await v.pc.createAnswer()); await gathered(v.pc); if (p.voice !== v) return; net().say({ k: 'va', sid: m.sid, sdp: quiet(v.pc.localDescription.sdp) }, p, 'relay'); feed(v); } else if (p.voice && p.voice.sid === m.sid && p.voice.pc.signalingState === 'have-local-offer') { const v = p.voice; await v.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }); feed(v); } } catch (e) { drop(p); }
  }
  const session = on => { Snd.mic = on; Snd.fresh = () => { duck = 1; if (T.stream) listen(T.stream); }; Snd.session(); };
  async function unmute() {
    if (T.on || T.busy || !room()) return; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Ev.api.toast('This browser has no microphone access', 4); T.busy = true; show(); session(true);
    let s = null; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); } catch (e) { T.busy = false; session(false); Ev.api.toast(e && e.name === 'NotFoundError' ? 'No microphone found' : 'The microphone is blocked. Allow it for this page in the browser settings, then tap again', 6); return show(); }
    T.busy = false; if (!room() || document.hidden) { s.getTracks().forEach(t => t.stop()); session(false); return show(); } T.stream = s; T.on = true; s.getAudioTracks()[0].onended = () => mute(); Snd.wake(); listen(s); each(p => p.voice && feed(p.voice)); play(); net().hello(); show();
  }
  function mute() { if (!T.stream && !T.on) return; const s = T.stream; T.on = false; T.stream = null; each(p => p.voice && feed(p.voice)); if (s) s.getTracks().forEach(t => { t.onended = null; t.stop(); }); if (meter) { try { meter.src.disconnect(); } catch (e) { } meter = null; } speak(false); session(false); Snd.wake(); if (net().N) net().hello(); show(); }
  const each = f => { const N = net().N; if (N) for (const p of Object.values(N.P)) if (p.id !== N.id) f(p); };
  function listen(s) { try { const c = Snd.ctx; if (!c) return; const src = c.createMediaStreamSource(s), an = c.createAnalyser(); an.fftSize = 512; src.connect(an); meter = { src, an, d: new Uint8Array(512), last: 0 }; } catch (e) { meter = null; } }
  function speak(on) { if (T.talk === on) return; T.talk = on; net().N && net().say({ k: 'vt', on }); }
  // every 80 ms, from the room's own clock
  function beat(t) {
    const N = room(); if (!N) { if (bar) bar.hidden = true; if (duck !== 1 && Snd.ctx) { duck = 1; Snd.out.gain.setTargetAtTime(.8, Snd.ctx.currentTime, .15); } return; } const me = N.P[N.id]; if (!me.in) return;
    if (meter) { meter.an.getByteTimeDomainData(meter.d); let e = 0; for (const q of meter.d) e += (q - 128) ** 2; T.lvl = Math.sqrt(e / 512) / 128; if (T.lvl > .02) meter.last = t; speak(t - meter.last < 700); } else if (T.on) speak(true);
    if (T.talk && t - (T.sent || 0) > 1000) { T.sent = t; net().say({ k: 'vt', on: true }); }
    let loud = false; each(p => { if (p.talk && t - p.talkT > 2600) p.talk = false; if (p.talk) loud = true; if (!p.in || !p.vo || t - p.seen > 6000) { if (p.voice && t - p.seen > 9000) drop(p); return; } if (p.voice && !p.voice.up && t - p.voice.t > 14000) drop(p); if (!p.voice && N.id < p.id && t - (p.vT || 0) > [0, 2000, 8000, 20000][Math.min(3, p.vtries || 0)]) call(p); });
    const k = loud ? .4 : 1; if (k !== duck && Snd.out && Snd.ctx) { duck = k; Snd.out.gain.setTargetAtTime(.8 * k, Snd.ctx.currentTime, .15); } show(t);
  }
  // the button: a quiet "Mic off" until somebody talks, then a big nudge to answer
  let hot = 0, said = '';
  function show(t = Date.now()) {
    const N = room(); if (!N || !N.P[N.id].in) { if (bar) bar.hidden = true; return; } if (!bar) { bar = document.createElement('button'); bar.id = 'mic'; bar.innerHTML = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11a6.500 6.500 0 0 0 13 0M12 17.500V21"/><path class="x" d="M4 3l16 18"/></svg><span></span>'; document.body.append(bar); bar.addEventListener('click', () => { play(); T.on ? mute() : unmute(); }); }
    const nm = net().names(), who = [], cut = []; each(p => { if (p.talk && p.in) (p.voice && p.voice.up ? who : cut).push(nm[p.id]); }); const list = a => a.length > 2 ? 'The guys' : a.join(' and '), are = a => a.length > 1 ? 'are' : 'is'; let s, h = false;
    if (T.busy) s = 'Asking for the mic'; else if (T.on) s = who.length ? `Mic on. ${list(who)} talking` : 'Mic on. Tap to mute'; else if (who.length) { s = T.need ? `${list(who)} ${are(who)} talking. Tap to hear` : `${list(who)} ${are(who)} talking smack. Tap to answer`; h = true; hot = t + 2500; } else if (cut.length) s = `${list(cut)} ${are(cut)} talking, but your networks block voice`; else if (t < hot) { s = 'Tap to answer'; h = true; } else s = 'Mic off';
    if (s !== said) { said = s; bar.lastElementChild.textContent = s; } bar.hidden = false; bar.className = T.on ? 'on' : h ? 'hot' : ''; bar.style.setProperty('--l', T.on ? Math.min(1, T.lvl * 9).toFixed(2) : 0);
  }
  function leave() { mute(); each(drop); if (bar) bar.hidden = true; }
  for (const n of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(n, () => { if (T.need) play(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) mute(); else if (bar) play(); }); addEventListener('pagehide', mute);
  return Ev.net.voice = { T, take, beat, drop, leave, mute, unmute, room: () => !!room() };
})();
