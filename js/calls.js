// Phone calls: an incoming call card, a short choice, an errand and its timers.
'use strict';
const Calls = (() => {
  // say: one per call, in turn. n = how many calls so far. Each choice: [label, price, reply, 0 to 2]
  const CALLERS = {
    colin: { name: 'Reg', col: '#a8324a', say: [n => `You said you would be home for dinner. It has been ${n + 3} days, Colin.`, n => `Dinner is still on the table. ${n + 3} days. It has started to look back at me.`, n => `Quick question. When you said "home for dinner", did you mean this year? We are on day ${n + 3}.`],
      fix: 'Buy her something nice', no: ['Ignore it', '"Sorry Reg, going through a tunnel." There is no tunnel.'],
      gifts: [['A meat thermometer, gift wrapped', 40, 'This is for you. You bought yourself a thermometer.', 0], ['Flowers, and dinner out with your phone off', 180, 'Flowers AND a table? Who is this? Fine. Drive safe.', 1], ['A spa weekend. The whole weekend', 450, 'A spa weekend! Take your time out there. Really. No rush.', 2]],
      prank: ['card', 'Reg bought herself something nice. On your card.'] },
    sam: { name: 'Jacque', col: '#2f6f8f', say: [() => 'You missed pickup, Sam. The kids are fine. I am the one you should worry about.', () => 'Pickup was at three. You closed two deals and zero car doors.', () => 'Missed pickup again? The crossing guard asked if you were a real person.'],
      fix: 'Make it up to her', no: ['Ignore it', '"Let me circle back to you on that, Jacque."'],
      gifts: [['A mug that says World\'s Okayest Driver', 35, 'You got yourself a mug. Bold move.', 0], ['Takeout tonight, and you do pickup all week', 160, 'All week? I am getting that in writing. With a closing date.', 1], ['A day off for her. You run the house', 420, 'A whole day? Sold. No contingencies.', 2]],
      prank: ['honk', 'Jacque gave the whole pickup line your number. They are honking.'] },
    boris: { name: 'Hillary', col: '#5a4a9c', say: [() => 'You missed the piano lesson, Boris. I clapped for both of us.', () => `The piano lesson was today. There was an empty chair with your name on it. I wrote the name.`, () => `Another piano lesson, another empty chair, Boris. The chair is getting better reviews than you.`],
      fix: 'Make it right', no: ['Ignore it', '"Hillary? Hello? The snow is eating the signal."'],
      gifts: [['A kazoo', 25, 'A second instrument. A louder one. Thank you so much.', 0], ['Flowers, and front row at the next lesson', 170, 'Front row. I am saving you the squeaky chair.', 1], ['A weekend away, with a piano in the lobby', 480, 'A weekend away? You may miss exactly one more thing. Choose well.', 2]],
      prank: ['piano', 'Hillary sent you the scales. All of them. On repeat.'] },
    mike: { name: 'Lisa', col: '#2f7d5b', say: [() => 'You went to take the trash out, Mike. That was Saturday. The trash is still here. You are not.', () => 'The trash says hi. We are on a first-name basis now.', () => 'Funny thing, Mike. Other people take the trash out and come back the same day.'],
      fix: 'Make it right', no: ['Ignore it', '"Lisa, I am SO close to the curb right now."'],
      gifts: [['A new trash can', 30, 'You bought me a trash can. Wow. It even has a lid.', 0], ['Flowers, and trash duty for a month', 150, 'Flowers and a month of trash? Okay. The old bag stays until you get here.', 1], ['A fancy dinner, nowhere near the kitchen', 430, 'Somewhere with cloth napkins? Trash? What trash?', 2]],
      prank: ['boost', 'Lisa reported the gas card lost. No boost for a bit.'] },
    jonny: { name: 'Nicole', col: '#b0602a', say: [() => 'You said you would hang one shelf, Jonny. I count eleven holes and no shelf.', () => 'The shelf is on the floor. The level is on the shelf. The level says you are in trouble.', () => 'I looked through one of your shelf holes today, Jonny. I can see the neighbors. They waved.'],
      fix: 'Make it right', no: ['Ignore it', '"Can\'t hear you, Nicole, the mullet is over the phone."'],
      gifts: [['One more wall anchor', 20, 'Hole number twelve. How romantic.', 0], ['Flowers, and someone who can hang a shelf', 190, 'Flowers AND a professional? You finally know your limits.', 1], ['A weekend away while the wall gets fixed', 460, 'A hotel with finished walls? I am already packed.', 2]],
      prank: ['disco', 'Nicole found the app that runs Beast\'s lights.'] }
  };
  const FREE = ['A pinecone with a bow on it', 0, 'It is a pinecone.', 0];
  const $ = id => document.getElementById(id), D = {}; // D[who]: state for each character this session
  let wait = 75, ring = null, talk = null, sweet = 0, prank = null, heard = {}, lastWho = '', roomed = false;
  const api = () => Ev.api, G = () => Ev.api.G, who = () => Ev.api.save.who, caller = () => CALLERS[who()], book = () => { const s = api().save; if (!s.calls || typeof s.calls !== 'object') s.calls = {}; return s.calls[who()] = s.calls[who()] || { n: 0, snub: 0 }; };
  const room = () => !!(Ev.net && Ev.net.room); // in an online race room: lobby, vote, loading, race and driving around while waiting
  const free = () => { const g = G(); return !room() && g.mode === 'play' && !api().busy() && !g.cook && !g.jam && !Deals.on && !Ev.solo && !Ev.show && $('menu').hidden; };
  const job = () => { const d = D[who()]; return d && d.at && !room() ? d : null; }, sayIt = (s, d = 5) => api().toast(`${caller().name}: ${s}`, d);

  function start(again) { const w = caller(); ring = { t: 0, next: 0, who: who(), again }; const c = $('call'); c.style.setProperty('--c', w.col); $('caName').textContent = w.name; $('caPic').textContent = w.name[0]; $('caSub').textContent = again ? 'is calling. Again.' : 'is calling'; c.hidden = false; $('hud').classList.add('ringing'); }
  function drop() { ring = null; $('call').hidden = true; $('hud').classList.remove('ringing'); }
  function rest(k = 1) { wait = (300 + Math.random() * 180) * k; }
  function answer() {
    if (!ring || !free()) return; const w = caller(), b = book(); drop(); heard[who()] = 1; talk = 'call';
    const line = w.say[b.n % w.say.length](b.n); api().menu(`<h2>${w.name}</h2>`, `<div class="talk" style="--c:${w.col}">${b.snub ? '<p>Oh good, you do have a phone.</p>' : ''}<p>${line}</p></div><div class="grid"><button class="opt big cur" data-call="fix">${w.fix}<small>There is a gift stop close by</small></button><button class="opt" data-call="no">${w.no[0]}<small>${w.no[1]}</small></button></div>`); b.n++; api().store();
  }
  function snub(quiet) { const b = book(); b.snub = 1; api().store(); heard[who()] = 1; D[who()] = { due: 25 + Math.random() * 20 }; rest(); api().goal(); if (!quiet) api().toast(`You ignored ${caller().name}. That will be fine. Probably.`, 4); }
  function aim() { // the closest spot over 60 m away, moved onto the road
    const g = G(), R = g.R, L = R.spots.filter(s => !/^(summit|ramp|camp)$/.test(s.id)).map(s => { const p = R.nearRoad(s.x, s.z); return [Math.hypot(p.x - s.x, p.z - s.z) < 30 ? [p.x, p.z] : [s.x, s.z], s.name]; }).map(q => [...q, Math.hypot(q[0][0] - g.van.x, q[0][1] - g.van.z)]).sort((a, b) => a[2] - b[2]), s = L.find(q => q[2] > 60) || L[L.length - 1]; return { rid: g.rid, at: s[0], place: s[1] };
  }
  function fix() { D[who()] = { left: 300, ...aim() }; rest(); api().goal(); api().banner('Something nice', `Drive to the gift stop for ${caller().name}`, 3); }
  function shop() {
    const w = caller(), cash = api().save.cash, L = w.gifts.map((g, i) => [g, i]); if (cash < w.gifts[1][1]) L.unshift([FREE, 9]); talk = 'shop';
    api().menu('<h2>Gift stop</h2>', `<p>What does ${w.name} get? You have $${cash.toLocaleString('en-US')}.</p><div class="grid">${L.map(([g, i]) => `<button class="opt" data-call="g${i}"${cash < g[1] ? ' disabled' : ''}>${g[0]}<small>${g[1] ? '$' + g[1] : 'Free'}${cash < g[1] ? ', more than you have' : ''}</small></button>`).join('')}</div>`);
  }
  function give(i) {
    const w = caller(), g = i === 9 ? FREE : w.gifts[i], a = api(); if (!g || a.save.cash < g[1]) return; talk = null; a.closeMenu(); delete D[who()]; if (g[1]) a.earn(-g[1]); const b = book(); b.snub = 0; a.store(); a.goal();
    if (g[3]) { sweet = g[3] > 1 ? 240 : 90; G().boost = 100; rest(g[3] > 1 ? 1.6 : 1); } Snd.jingle(!!g[3]); a.banner(g[3] > 1 ? 'Legend' : g[3] ? 'Off the hook' : 'Nice try', `${w.name}: ${g[2]}`, 5); if (g[3]) setTimeout(() => a.toast(`Happy wife: boost refills fast for ${g[3] > 1 ? 'four minutes' : 'a minute and a half'}`, 4), 5200);
  }
  function payback() {
    const [kind, line] = caller().prank, a = api(); let extra = ''; prank = { kind, t: 0, i: 0, who: who(), lights: G().lights };
    if (kind === 'card') { const n = Math.min(300, Math.round(a.save.cash * .4)); if (n) a.earn(-n); extra = n ? `  -$${n}` : ' It was declined. Now you are both annoyed.'; } Snd.jingle(false); a.banner('You ignored her', line + extra, 4.5);
  }
  const TUNE = [0, 2, 4, 5, 7, 9, 10, 12, 12, 11, 9, 7, 5, 4, 1, 0]; // semitones above C
  function mischief(dt) {
    const p = prank, g = G(); p.t += dt; const every = (s, n, f) => { while (p.i < n && p.t > 1 + p.i * s) f(p.i++); return p.i >= n && p.t > 1 + n * s; }; let done = false;
    if (p.kind === 'honk') done = every(.42, 22, i => Snd.horn(i % 2 ? 0 : 1)); else if (p.kind === 'piano') done = every(.48, 32, i => { if (!Snd.ctx) return; const f = 261.6 * 2 ** (TUNE[i % 16] / 12), t = Snd.ctx.currentTime; Snd.note(f, t, .9, 'triangle', .3, 4200, Snd.out); Snd.note(f * 2, t, .4, 'sine', .08, 5000, Snd.out); });
    else if (p.kind === 'disco') done = every(.3, 40, i => { g.lights = i % 2 === 0; api().G.hud(); }); else if (p.kind === 'boost') { g.boost = 0; done = p.t > 20; } else done = true;
    if (done) calm();
  }
  function calm() { if (!prank) return; if (prank.kind === 'honk') Snd.horn(0); if (prank.kind === 'disco') { G().lights = prank.lights; G().hud(); } prank = null; }

  function step(dt) { // only runs while the game is not paused
    const g = G(); if (g.mode !== 'play') return; if (!dt) return;
    if (talk) { const was = talk; talk = null; if (was === 'call') { if (!room()) snub(); } else { const d = D[who()]; if (d) d.near = 1; } } // the screen was closed without a choice
    if (prank && (prank.who !== who() || !free())) calm();
    if (ring && (ring.who !== who() || !free())) { drop(); wait = 45; }
    if (roomed !== room()) { roomed = !roomed; api().goal(); }
    if (!caller()) return; if (lastWho !== who()) { lastWho = who(); wait = Math.min(wait, heard[lastWho] ? 1e9 : 75); if (g.goal) g.goal(); } if (!free()) return;
    if (prank) mischief(dt); if (sweet > 0) { sweet -= dt; g.boost = Math.min(100, g.boost + dt * 9); }
    if (ring) { ring.t += dt; if (ring.t >= ring.next) { ring.next += 2.4; if (Snd.ctx) for (const d of [0, .12, .24, .36, .8, .92, 1.04, 1.16]) Snd.note(d * 100 % 24 ? 1318 : 1046, Snd.ctx.currentTime + d, .11, 'triangle', .11, 5000, Snd.out); } if (ring.t > 13) { const again = ring.again; drop(); if (again) { api().toast(`Two missed calls from ${caller().name}. Bold.`, 4); snub(true); } else { D[who()] = { back: 40 }; api().toast(`Missed call: ${caller().name}`, 3); } } return; }
    const d = D[who()];
    if (d && d.back) { if ((d.back -= dt) <= 0) { delete D[who()]; start(true); } return; }
    if (d && d.due) { if ((d.due -= dt) <= 0) { delete D[who()]; payback(); } return; }
    if (d && d.at) {
      if (d.rid !== g.rid) { Object.assign(d, aim(), { near: 0 }); api().goal(); } const p = g.onFoot ? g.foot : g.van, r = Math.hypot(p.x - d.at[0], p.z - d.at[1]), v = g.onFoot ? 0 : Math.hypot(g.van.vx, g.van.vz); if (r > 22) d.near = 0; if (!d.near && r < 13 && v < 3 && !g.inside) return shop();
      if ((d.left -= dt) <= 0) { api().toast(`You forgot ${caller().name}'s gift. ${caller().name} did not.`, 4); snub(true); } return;
    }
    if (!prank && (wait -= dt) <= 0 && !$('ban').classList.contains('on')) start(false);
  }
  $('caYes').addEventListener('click', () => { Snd.blip(); answer(); }); $('caNo').addEventListener('click', () => { Snd.blip(300); if (ring) { drop(); snub(); } });
  $('menu').addEventListener('click', e => { const b = e.target.closest('[data-call]'); if (!b || b.disabled) return; const k = b.dataset.call; Snd.blip(); if (k === 'fix') { talk = null; api().closeMenu(); fix(); } else if (k === 'no') { talk = null; api().closeMenu(); snub(); } else if (k[0] === 'g') give(+k.slice(1)); });
  addEventListener('keydown', e => { if (!ring || e.repeat) return; const k = e.key.toLowerCase(); if (k === 'p') $('caYes').click(); else if (k === 'o') $('caNo').click(); });
  return {
    CALLERS, step, answer, get ring() { return ring; }, get job() { return job(); }, get state() { return { D, wait, ring, talk, sweet, prank }; }, soon(s = 0) { wait = s; },
    target: () => { const d = job(); return d && d.rid === G().rid ? d.at : null; },
    goal(o) { const d = job(); if (!d) return false; o.firstChild.textContent = `Something nice for ${caller().name}`; o.lastChild.textContent = `Stop at the gift stop: ${d.place}`; return true; }
  };
})();
