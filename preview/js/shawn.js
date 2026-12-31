'use strict';
const Shawn = (() => {
  const ID = 'shawn', $ = id => document.getElementById(id), api = () => Ev.api, G = () => Ev.api.G, me = () => Ev.api.save.who === ID, pick = L => L[Math.random() * L.length | 0], now = () => performance.now();
  const turn = {}, next = (k, L) => { turn[k] = turn[k] ?? Math.random() * L.length | 0; return L[turn[k]++ % L.length]; };

  Calls.CALLERS[ID] = {
    name: 'Belen', col: '#b03a78',
    say: [() => S.job ? 'Dinner was at seven, Shawn. Is that a siren? Are you the siren?' : 'Dinner was at seven, Shawn. It is now a cold art project. The girls named it.', () => S.job ? 'Drop-off, Shawn. The girls are in the car. You are in a different, much larger car.' : 'Drop-off was twenty minutes ago. The girls are in the car. Nobody is driving the car.', n => `Late again. That is ${n + 1} for ${n + 1}. The girls have a chart. There are stickers. None are yours.`, () => 'You told dinner "five minutes". Dinner and I would like to know which five.'],
    fix: 'Make it up to them', no: ['Ignore it', '"Belen, I am scrubbing in." You are in a van.'],
    gifts: [['A box of SoulBlooms, with a bow', 30, 'Your own gummies. From your own garage. With a bow.', 0], ['Flowers, and you do drop-off all week', 170, 'All week? The girls want that in writing. So do I.', 1], ['Dinner out, and the pager stays in the van', 440, 'No pager? Who is this? Never mind. Eight o\'clock.', 2]],
    prank: ['card', 'Belen and the girls ordered dessert for the whole street. On your card.']
  };

  const CASES = [
    ['Zipper situation', 'One man, one zipper, zero underwear. The zipper is winning.', 'Freed. He has switched to sweatpants for life.'],
    ['Hour nine', 'They said call after four hours. He waited for nine. He wanted a record.', 'Back to normal. He asked for a certificate.'],
    ['Ring trouble', 'A ring is stuck. It is not on his finger.', 'Ring recovered. His wife would like a word.'],
    ['Hot tub jet', 'He will not say what happened. His buddies will not stop saying it.', 'All clear. The hot tub has been told to stay away from him.'],
    ['Home waxing kit', 'He got halfway. He is now attached to a bath mat.', 'Patient and bath mat are both resting comfortably.'],
    ['No seat on the bike', 'The seat fell off his mountain bike. He noticed on the way down.', 'Everything is back where it goes. He is taking up chess.'],
    ['Super glue', 'He was fixing a lamp. In a bathrobe. There was a sneeze.', 'Unstuck. The lamp did not make it.'],
    ['Second thoughts', 'He had the snip on Friday. It is Monday. He wants it unsnipped.', 'He slept on it, on a bag of peas, and he is fine.']
  ];
  const HOLD = ['The ER: He says he will wait. He said it two octaves higher than usual.', 'The ER: We gave him a bag of frozen peas and a magazine.', 'The ER: No problem. He is only screaming a little.'];
  const YES = {
    colin: ['Does it pair with brisket?', 'I put the last one in the smoker. Not my best work.'], sam: ['I will take ten percent of the company and one gummy.', 'Send me the deck. And the red one.'], jonny: ['Too late. I found the box.', 'Do they come in brisket?'],
    mike: ['If I take one, does the pitch stop?', 'You gave me three at breakfast.'], boris: ['You asked me that at the last gas station. And in it.', 'Put it with my other forty.'], brendan: ['Is this a snack or a sales call?', 'I just got picked up and I am already a customer.']
  };
  const PITCH = ['Hey, you want a SoulBloom?', 'Dude, you gotta take a SoulBloom gummy.', 'Can I offer you a SoulBloom?', 'You look like a SoulBloom guy. Here.', 'Quick question. Have you met my gummies?'];
  const RIDE = ['Hey, you want a SoulBloom?', 'Can I offer anybody a SoulBloom?', 'Dude, you gotta take a SoulBloom gummy.', 'I am not selling. I am sharing. There is a small fee.', 'Nobody has said SoulBloom in ten minutes. SoulBloom.', 'If the pager goes off, turn around. If Belen calls, I was never here.'];
  const WON = ['Pass. But thank you for asking in front of everyone.', 'I came here to race, man.', 'Is there a second prize?', 'My wife says yes. I say no.', 'Do I get to keep the snippers?', 'Free? What is wrong with it?'];
  const SNIP = ['These are clean. These were clean.', 'I keep a spare pair in the van. And a spare van.', 'You will feel a small pinch, then a long silence.', 'My hands only shake before.', 'Nobody has ever asked for these back.', 'I found these in the lost and found. At the airport.', 'Relax. I have only lost one. It turned up.', 'My other office has a door.'];

  const S = { wait: 55, ring: null, job: null, cut: null, last: -1, chat: 150, runs: 0, bel: 0 };
  const free = () => { const g = G(); return !(Ev.net && Ev.net.room) && g.mode === 'play' && !api().busy() && !g.cook && !g.jam && !Deals.on && !Ev.solo && !Ev.show && $('menu').hidden; };
  const tone = (f, at, d, type = 'square', v = .1, cut = 5000) => { if (Snd.ctx) Snd.note(f, Snd.ctx.currentTime + at, d, type, v, cut, Snd.out); };
  const clip = () => { tone(5200, 0, .05, 'square', .09, 9000); tone(3100, .03, .06, 'sawtooth', .07, 8000); tone(6400, .09, .05, 'square', .08, 9500); };

  // ---------- pager ----------
  function page() { let i; do i = Math.random() * CASES.length | 0; while (i === S.last); S.last = i; S.ring = { i, t: 0, next: 0 }; $('pgT').textContent = CASES[i][0]; $('pgS').textContent = CASES[i][1]; $('pager').hidden = false; $('hud').classList.add('ringing'); }
  function quiet() { S.ring = null; $('pager').hidden = true; if (!Calls.ring) $('hud').classList.remove('ringing'); }
  function skip() { quiet(); S.wait = 150 + Math.random() * 90; api().toast(next('hold', HOLD), 4); }
  function aim() {
    const g = G(), R = g.R, p = g.onFoot ? g.foot : g.van, L = R.spots.filter(s => !/^(summit|ramp|camp)$/.test(s.id)).map(s => { const q = R.nearRoad(s.x, s.z), a = Math.hypot(q.x - s.x, q.z - s.z) < 30 ? [q.x, q.z] : [s.x, s.z]; return { rid: g.rid, at: a, place: s.name, d: Math.hypot(a[0] - p.x, a[1] - p.z) }; }).sort((a, b) => a.d - b.d);
    return L.find(q => q.d > 170) || L[L.length - 1];
  }
  function go() { const i = S.ring.i; quiet(); const a = aim(); S.job = { i, ...a, left: Math.round(40 + a.d / 5.5) }; S.runs++; S.bel = S.runs % 2 ? 14 : 0; api().goal(); api().banner(CASES[i][0], `Race to the ER by ${a.place}`, 3); }
  function end(wait = 200) { S.job = null; S.wait = wait + Math.random() * 120; api().goal(); }

  // ---------- timing bar ----------
  function operate() { const j = S.job; S.cut = { i: j.i, t: 0, pos: 0, dir: 1, w: 26, at: 50, ok: 0, bad: 0, hold: .5 }; api().setBusy(true); const g = G(); g.van.vx = g.van.vz = 0; $('snT').textContent = CASES[j.i][0]; $('snip').hidden = false; aimCut(); say('Snip when the marker is in the green'); }
  const say = s => { $('snS').textContent = s; };
  function aimCut() { const c = S.cut; c.at = c.w / 2 + 6 + Math.random() * (88 - c.w); const z = $('snZ').style; z.left = c.at - c.w / 2 + '%'; z.width = c.w + '%'; $('snN').textContent = '✂'.repeat(c.ok) + '·'.repeat(3 - c.ok); }
  function cut() {
    const c = S.cut; if (!c || c.hold > 0) return; clip(); c.hold = .75;
    if (Math.abs(c.pos - c.at) < c.w / 2 + 1) { c.ok++; c.w -= 5; say(['Clean. Next one', 'Steady hands. One more', 'Beautiful work'][c.ok - 1]); tone(880, .1, .2, 'triangle', .2); } else { c.bad++; say(fresh('snip', ['That was the curtain', 'That was a shoelace', 'Those were your own scrubs', 'The nurse has left the room'])); tone(150, .08, .3, 'sawtooth', .16, 900); }
    $('snZ').className = 'hit'; setTimeout(() => { $('snZ').className = ''; }, 200); $('snN').textContent = '✂'.repeat(c.ok) + '·'.repeat(3 - c.ok);
    if (c.ok > 2 || c.bad > 2) c.over = 1.1;
  }
  function close() {
    const c = S.cut, won = c.ok > 2, a = api(); S.cut = null; $('snip').hidden = true; a.setBusy(false); end(); const pay = won ? 260 + (c.bad ? 0 : 140) : 60; a.earn(pay); Snd.jingle(won);
    a.banner(won ? c.bad ? 'Patient saved' : 'Perfect snips' : 'Second opinion', `${won ? CASES[c.i][2] : 'He has asked for a different doctor. Any doctor.'}  +$${pay}`, 4.5); setTimeout(() => { if (me() && G().mode === 'play') a.toast('Dr Shawn: Can I offer you a SoulBloom for the road?', 4); }, 5000);
  }

  // ---------- offers ----------
  function offer(id, name) { const a = api(), s = a.save, L = YES[id]; if (!L) return; a.toast(`Dr Shawn: ${next('pitch', PITCH)}`, 2.2); setTimeout(() => { a.toast(`${name}: ${next('y' + id, L)}`, 3.6); const had = Array.isArray(s.bloom) ? s.bloom : []; if (!had.includes(id)) { s.bloom = [...had, id]; a.store(); if (['colin', 'sam', 'jonny', 'mike', 'boris'].every(k => s.bloom.includes(k)) && !had.includes('all')) { s.bloom.push('all'); setTimeout(() => { a.earn(380); Snd.jingle(true); a.banner('Full bloom', 'You got all five guys to take a SoulBloom  +$380', 4.5); }, 3800); } } }, 2300); }

  // ---------- after a race ----------
  const deal = (to, i) => `<div class="talk" style="--c:#3fb0a0"><p><b>Dr Shawn</b> to ${to}: Great race. Let me offer you a free vasectomy.</p><p><b>${to}</b>: ${WON[i % WON.length]}</p></div>`;
  function raced(on) { if (!me() || on.net || on.kind !== 'race' || on.place < 2 || Ev.show || $('menu').hidden) return; const w = on.fin[0], h = $('menu').querySelector('.pay'); if (w && h) h.insertAdjacentHTML('afterend', deal(w.name, turn.won = (turn.won ?? Math.random() * 6 | 0) + 1)); }
  const online = (res, names) => { const L = res.L, w = L[0]; return w && w[2] > 0 && w[1] !== ID && L.some(q => q !== w && q[1] === ID) ? deal(names[w[0]] || 'the winner', res.n) : ''; };

  function step(dt) {
    const g = G(), a = api(); if (g.mode !== 'play' || !dt) return;
    const c = S.cut; if (c) { if (c.over) { if ((c.over -= dt) <= 0) close(); return; } if (c.hold > 0) { if ((c.hold -= dt) <= 0) aimCut(); return; } c.t += dt; c.pos += c.dir * dt * (60 + c.ok * 12); if (c.pos > 100) { c.pos = 100; c.dir = -1; } if (c.pos < 0) { c.pos = 0; c.dir = 1; } $('snM').style.left = c.pos + '%'; return; }
    if (!me()) { if (S.ring) quiet(); if (S.job) end(60); if (free() && !g.onFoot && !g.ride && g.crew[ID] && !Calls.ring && (S.chat -= dt) <= 0) { S.chat = 260 + Math.random() * 160; a.toast(`Dr Shawn: ${next('ride', RIDE)}`, 4); } return; }
    if (S.ring && !free()) { quiet(); S.wait = 40; } if (!free()) return;
    if (S.ring) { const r = S.ring; if (Calls.state.wait < 25) Calls.soon(25); if ((r.t += dt) >= r.next) { r.next += 1.5; for (const d of [0, .14, .28]) tone(1960, d, .08, 'square', .07); } if (r.t > 14) skip(); return; }
    const j = S.job; if (j) {
      if (j.rid !== g.rid) { Object.assign(j, aim()); j.left = Math.max(j.left, 40 + j.d / 5.5); a.goal(); }
      if (S.bel > 0 && (S.bel -= dt) <= 0 && !Calls.ring && !Calls.job && !Object.keys(Calls.state.D[ID] || {}).length) Calls.soon(0);
      const p = g.onFoot ? g.foot : g.van; if (!g.inside && !Calls.ring && Math.hypot(p.x - j.at[0], p.z - j.at[1]) < 15 && (g.onFoot || Math.hypot(g.van.vx, g.van.vz) < 5)) return operate();
      const s = Math.ceil(j.left); j.left -= dt; if (j.left <= 0) { a.toast('The ER: Too late. He drove himself home. Standing up.', 4.5); return end(); } if (Math.ceil(j.left) !== s) a.goal(); return;
    }
    if ((S.wait -= dt) <= 0 && !Calls.ring && !Calls.job && !Calls.state.prank && !$('ban').classList.contains('on')) page();
  }

  // ---------- look ----------
  function dress({ g, J, head, torso, h0, hz }) {
    const rims = [], glass = [], arms = [];
    for (const s of [1, -1]) {
      const sh = new T3.Shape(); sh.moveTo(-.027, .017); sh.quadraticCurveTo(0, .024, .029, .018); sh.quadraticCurveTo(.036, -.004, .023, -.022); sh.quadraticCurveTo(.006, -.034, -.014, -.024); sh.quadraticCurveTo(-.029, -.01, -.027, .017);
      const r = new T3.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: true, bevelSize: .0045, bevelThickness: .0015, bevelSegments: 2 }), l = new T3.ExtrudeGeometry(sh, { depth: .003, bevelEnabled: true, bevelSize: .0004, bevelThickness: .001, bevelSegments: 1 }); if (s < 0) for (const q of [r, l]) { q.scale(-1, 1, 1); flip(q); }
      rims.push(xf(r, s * .034, .001, .0995, .06, s * .2)); glass.push(xf(l, s * .034, .001, .1025, .06, s * .2)); arms.push(boxG(.004, .008, .1, s * .075, .011, .046, 0, s * -.1));
    }
    rims.push(boxG(.02, .005, .005, 0, .016, .1055), boxG(.016, .005, .005, 0, .004, .1055)); const e = new T3.Group(); e.add(mesh(mergeGeos(rims), M('#b87a3e', .5), false), mesh(mergeGeos(glass), M('#0b0c0f', .06, .3), false), mesh(mergeGeos(arms), M('#17171a', .4), false)); e.position.set(0, J.eye[1] - J.neck[1], J.eye[2] - .082 - J.neck[2]); e.scale.setScalar(.98); head.add(e);
    const p = g.attributes.position, z = g.attributes.zone, front = (x, y) => { let b = -1; for (let i = 0; i < p.count; i++) if (z.getX(i) <= 1 && p.getZ(i) > 0 && Math.abs(p.getX(i) - x) < .016 && Math.abs(p.getY(i) - y) < .016) b = Math.max(b, p.getZ(i)); return b; };
    const n = J.neck, side = (s, len) => { const P = []; let last = .07; for (let i = 0; i <= 9; i++) { const u = i / 9, x = s * lerp(.088, .066, u), y = n[1] - .02 - len * u, f = front(x, y); if (f > 0) last = f; P.push([x, y, last]); } for (let k = 0; k < 4; k++) for (let i = 1; i < 9; i++) P[i][2] = Math.max(P[i][2], (P[i - 1][2] + P[i + 1][2]) / 2); return P.map(q => new T3.Vector3(q[0], q[1], q[2] + .009)); };
    const L = side(1, .2), Rr = side(-1, .3), v = (x, y, q) => new T3.Vector3(x, y, q), back = [v(.09, n[1] + .004, n[2] + .012), v(.068, n[1] + .016, n[2] - .04), v(.034, n[1] + .024, n[2] - .064), v(0, n[1] + .026, n[2] - .07), v(-.034, n[1] + .024, n[2] - .064), v(-.068, n[1] + .016, n[2] - .04), v(-.09, n[1] + .004, n[2] + .012)], tube = (P, r) => new T3.TubeGeometry(new T3.CatmullRomCurve3(P), P.length * 4, r, 8);
    const end1 = L[9], end2 = Rr[9], fork = s => tube([end1, v(end1.x + s * .012, end1.y - .03, end1.z + .004), v(end1.x + s * .024, end1.y - .075, end1.z + .004), v(end1.x + s * .012, end1.y - .1, end1.z + .006)], .0032), o = new T3.Group();
    const disc = (r, h, q) => new T3.CylinderGeometry(r, r, h, 26).rotateX(Math.PI / 2 - .12).translate(end2.x, end2.y - .022, end2.z + q);
    o.add(mesh(tube([...L.slice().reverse(), ...back, ...Rr], .0062), M('#16707a', .4), false), mesh(mergeGeos([fork(1), fork(-1), disc(.025, .012, .004), new T3.CylinderGeometry(.006, .006, .03, 10).translate(end2.x, end2.y + .004, end2.z)]), M('#d5d8dc', .2, 1), false), mesh(mergeGeos([disc(.02, .003, .0115), sphG(.0065, end1.x + .012, end1.y - .103, end1.z + .006, 1, 1, 1, 10, 8), sphG(.0065, end1.x - .012, end1.y - .103, end1.z + .006, 1, 1, 1, 10, 8)]), M('#1c1e22', .5), false)); o.position.set(0, -h0, -hz); torso.add(o);
  }

  function snippers() {
    const g = new T3.Group(), half = s => {
      const h = new T3.Group(), b = new T3.Shape(); b.moveTo(-.011, -.02); b.lineTo(.012, -.02); b.quadraticCurveTo(.022, .06, .001, .15); b.lineTo(-.004, .15); b.quadraticCurveTo(-.008, .05, -.011, -.02); const bl = new T3.ExtrudeGeometry(b, { depth: .003, bevelEnabled: true, bevelSize: .0008, bevelThickness: .0008, bevelSegments: 1 }); if (s < 0) { bl.scale(-1, 1, 1); flip(bl); }
      const arm = new T3.TubeGeometry(new T3.CatmullRomCurve3([[0, -.012], [-.014, -.04], [-.03, -.065], [-.034, -.1], [-.026, -.13]].map(q => new T3.Vector3(q[0] * s, q[1], .0015))), 16, .0085, 8), ring = new T3.TorusGeometry(.021, .0065, 8, 22).translate(-.031 * s, -.088, .0015); bl.translate(0, 0, s * .002); h.add(mesh(bl, M('#dfe3e8', .16, 1), false), mesh(mergeGeos([arm, ring]), M('#d3312b', .4), false)); g.add(h); return h;
    }, a = half(1), c = half(-1); g.add(mesh(new T3.CylinderGeometry(.0075, .0075, .014, 14).rotateX(Math.PI / 2), M('#8d939b', .25, 1), false)); g.userData.open = k => { a.rotation.z = -k * .42; c.rotation.z = k * .42; }; g.userData.open(.5); return g;
  }
  let prop = null, act = 0;
  const gear = () => Gear.add(ID, { name: 'the snippers', label: 'Snip', hint: 'Dr Shawn brought the snippers. He says they are clean enough', hand: () => { prop = snippers(); const w = new T3.Group(); prop.position.y = .1; w.add(prop); return w; }, use: () => { act = .7; clip(); setTimeout(clip, 260); api().toast(`Dr Shawn: ${next('snip', SNIP)}`, 2.2); }, step: dt => { if (!prop) return; act = Math.max(0, act - dt); prop.userData.open(act ? .5 + .5 * Math.cos(act / .35 * Math.PI * 2 + Math.PI) : .45); }, stop: () => { act = 0; } });

  $('pgY').addEventListener('click', () => { Snd.blip(); if (S.ring && free()) go(); }); $('pgN').addEventListener('click', () => { Snd.blip(300); if (S.ring) skip(); });
  $('snB').addEventListener('pointerdown', e => { e.preventDefault(); cut(); });
  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (S.cut) { e.stopImmediatePropagation(); e.preventDefault(); if (!e.repeat && (k === ' ' || k === 'enter')) cut(); } else if (S.ring && !e.repeat) { if (k === 'p') $('pgY').click(); else if (k === 'o') $('pgN').click(); } }, true);
  return {
    ID, S, CASES, gear, step, dress, snippers, offer, raced, online, cut, soon: s => { S.wait = s; }, get job() { return S.job; },
    pad(hit) { if (S.cut) { if (hit.cross || hit.square || hit.r2) cut(); return true; } if (S.ring && (hit.touch || hit.create)) { $('pgY').click(); return true; } return false; },
    target: () => S.job && !S.cut && S.job.rid === G().rid ? S.job.at : null,
    goal(o) { const j = S.job; if (!j) return false; const s = Math.max(0, Math.ceil(j.left)); o.firstChild.textContent = `ER: ${CASES[j.i][0]}`; o.lastChild.textContent = `Get to ${j.place}. ${s >= 60 ? (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0') : s + ' seconds'} left`; return true; }
  };
})();
