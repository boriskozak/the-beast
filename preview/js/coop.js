// Driving around and doing missions together in an online room. Somebody picks a place or a mission, everybody travels there, each in their own van, and a finished mission pays the whole crew.
// There is nobody in charge. Every phone holds the same small note (the pick, what has been done so far, whether it is finished) and repeats it with its hello, about once a second. The newest pick wins and progress only ever adds up,
// so a lost message, a phone that drops out or a new scorekeeper changes nothing. Older versions of the game skip the note and just drive along.
// Your own trip is left alone: while the crew is on something, only the pay, longest air and a mission's "done" mark reach the save.
'use strict';
const Coop = (() => {
  const w = Ev.net.wire, $ = id => document.getElementById(id), NONE = -1, SKIP = [13], LEAD = 2600, HOLD = 60000, now = () => Date.now(); // SKIP: picking up Brendan changes who rides along in your own game
  let a, G, MISSIONS = []; // the game hands these over once it is there
  const FLAGS = ['bestAir', 'lastStars', 'lastMeat', 'rimAir', 'sawTD', 'jamDone', 'suited', 'gelato', 'coffee', 'cay'];
  const key = C => C.rev + '.' + C.by, room = () => w.N, C = () => { const N = room(); return N && N.C && N.out !== key(N.C) ? N.C : null; }, open = () => { const c = C(); return c && c.m >= 0 && !c.fin ? c : null; };
  const M = c => MISSIONS[c.m], ok = i => Number.isInteger(i) && i >= 0 && i < MISSIONS.length && !SKIP.includes(i), num = v => Number.isInteger(v) && v >= 0 && v < 1e9, isId = s => typeof s === 'string' && /^[a-z0-9]{8}$/.test(s);
  const who = id => id === w.N?.id ? 'You' : w.names()[id] || 'One of you', live = () => w.here(), count = o => Object.keys(o).length, stops = () => G.rid === 'louisville' && G.R.stops || [];
  let flags = null, moving = false, said = '';

  // ---------- the note, as it travels ----------
  const pack = c => [c.rev, c.by, c.m, c.rid, c.got, c.fin || 0], note = () => { const N = room(); return N && N.C ? { C: pack(N.C), F: N.F || [], W: way() } : {}; };
  // are we there yet: 1 on the way to the crew's pick, 2 there, 0 not coming (racing, stepped out or still on the title screen)
  const way = () => { const c = C(); return !c || !w.me().in || G.mode !== 'play' || racing() ? 0 : N_gone(c) ? G.rid === c.rid ? 2 : 0 : moving || room().gone !== key(c) ? 1 : 0; };
  function read(q) {
    if (!Array.isArray(q) || !num(q[0]) || !isId(q[1]) || !(q[2] === NONE || ok(q[2])) || !Object.hasOwn(REGIONS, q[3])) return null; const m = MISSIONS[q[2]]; if (m && m.r && m.r !== q[3]) return null;
    const got = {}; if (q[4] && typeof q[4] === 'object') for (const k of Object.keys(q[4]).slice(0, 24)) if (/^([a-z0-9]{8}|s[0-5])$/.test(k) && isId(q[4][k])) got[k] = q[4][k]; return { rev: q[0], by: q[1], m: q[2], rid: q[3], got, fin: isId(q[5]) ? q[5] : '' };
  }
  const newer = (x, y) => !y || x.rev > y.rev || (x.rev === y.rev && x.by > y.by);
  function take(p, d) {
    const N = room(); if (!N || !d || typeof d !== 'object') return; const c = read(d.C); p.way = [c ? key(c) : '', d.W]; if (!c) { if (!N.C) N.met = 1; return; } if (Array.isArray(d.F)) for (const f of d.F.slice(0, 4)) if (Array.isArray(f) && num(f[0]) && isId(f[1]) && ok(f[2]) && isId(f[3])) ended(f);
    const o = N.C; if (newer(c, o)) { N.C = c; fresh(c, p.id); return; } if (key(c) !== key(o)) return;
    for (const k in c.got) if (!o.got[k] || c.got[k] < o.got[k]) add(o, k, c.got[k]); if (c.fin && !o.fin) finish(o, c.fin);
  }

  // ---------- picking ----------
  function pick(m, rid) {
    const N = room(); if (!N || !(m === NONE || ok(m))) return; rid = m >= 0 && MISSIONS[m].r || rid || G.rid; if (!Object.hasOwn(REGIONS, rid)) return;
    N.C = { rev: (N.C ? N.C.rev : 0) + 1, by: N.id, m, rid, got: {}, fin: '' }; fresh(N.C, N.id); w.hello();
  }
  // back to what the crew was on, for everybody at once, with the bottles found so far
  function again() { const N = room(), o = open(); if (!o) return; N.C = { rev: o.rev + 1, by: N.id, m: o.m, rid: o.rid, got: M(o).stops ? Object.assign({}, o.got) : {}, fin: '' }; fresh(N.C, N.id); w.hello(); }
  // from here on we are in on it: what is already done is not paid again
  function share() { const N = room(), c = N.C; N.part = N.part || {}; if (!c.fin) N.part[key(c)] = Object.assign({}, c.got); }
  // a new pick, ours or theirs
  function fresh(c, from) {
    const N = room(), me = N.id, late = !N.met; N.met = 1; N.out = ''; share(); N.first = N.held = N.last = 0; N.at = now(); N.late = late && from !== me; clear(); w.draw(); if (G.mode === 'play') a.goal();
    const t = c.m >= 0 ? M(c).t : REGIONS[c.rid].name; if (Ev.on && Ev.on.net) { N.gone = key(c); return; } // in the middle of a race: it waits in the room list
    N.go = N.late || c.by === me ? 0 : now() + LEAD; if (c.by !== me && !N.late && G.mode === 'play') { if (!$('menu').hidden) a.closeMenu(); a.banner(t, `${who(c.by)} picked this one. Everybody goes`, 3); }
  }
  // the crew's mission is judged on fresh numbers, and your own get put back afterwards
  function clear() { if (!flags) { flags = {}; for (const k of FLAGS) flags[k] = G[k]; } a.crew.clean(); G.bestAir = 0; G.lastMeat = ''; }
  function restore() { if (!flags) return; for (const k of FLAGS) G[k] = flags[k]; flags = null; }

  // ---------- travelling ----------
  const others = () => live().filter(p => p.id !== w.N.id && p.st && p.st.rid === G.rid && now() - p.st.got < 5000);
  // who is still loading the place. A phone that is busy loading can be quiet for a while, so it gets longer than usual before it counts as gone. A phone on an older version never says, so nobody waits for it
  const due = c => Object.values(w.N.P).filter(p => p.id !== w.N.id && p.in && p.way && now() - p.seen < 45000 && (p.way[0] === key(c) ? p.way[1] === 1 : now() - w.N.at < 20000));
  // where the rest of the crew is right now. After a race that is the race place and not the place of the mission. Empty: nobody else around
  function crew(c) {
    const L = Object.values(w.N.P).filter(p => p.id !== w.N.id && p.in && now() - p.seen < 20000), at = L.filter(p => p.st && Object.hasOwn(REGIONS, p.st.rid)).map(p => p.st.rid);
    return L.some(p => p.way && p.way[0] === key(c) && p.way[1]) || at.includes(c.rid) ? c.rid : at.includes(G.rid) ? G.rid : at[0] || '';
  }
  // everybody lines up on the road like for a race, in their own spot, with more room between the rows because here you look around from behind your van. Whoever comes later is put on the road next to the others
  function spot(R, c, late) {
    const V = others(), room4 = (x, z, d = 8) => V.every(p => Math.hypot(p.st.x - x, p.st.z - z) > d) && !R.hit(x, z, R.def.boat ? 1.2 : 1.7), at = c.m >= 0 && M(c).at, far = at ? Math.max(at[2] + 60, 110) : 0, near = (x, z) => at && Math.hypot(x - at[0], z - at[1]) < far;
    if (!late || !V.length) { const T = Ev.path(R, c.rid), k = w.slot(w.me()); for (let back = T.s0; back > T.s0 - (T.closed ? T.L : 1); back -= 60) { if (near(...(q => [q.x, q.z])(T.at(back)))) continue; for (let i = 0; i < 8; i++) { const j = (k + i) % 8, q = T.at(back - 5 - (j >> 1) * 15, j % 2 ? 1.9 : -1.9); if (room4(q.x, q.z, 3)) return [q.x, q.z, q.a]; } break; } }
    const t = V[0] ? V[0].st : { x: REGIONS[c.rid].spawn[0], z: REGIONS[c.rid].spawn[1] }; let b = null, m = 1e9; for (const p of R.rp) { const d = Math.hypot(p.x - t.x, p.z - t.z); if (d < m && room4(p.x, p.z) && !(near(p.x, p.z) && !V.length)) { m = d; b = p; } } return b && [b.x, b.z, b.a];
  }
  const racing = () => { const N = room(), S = N && N.S; return !!(Ev.on && Ev.on.net) || !!(S && (S.ph === 'load' || S.ph === 'race') && S.run.includes(N.id) && !(w.me().fin && w.me().fin[0] === S.n)); };
  const voted = () => { const S = room().S; return !!S && S.ph === 'vote' && w.here().some(p => p.vote && p.vote[0] === S.n); }; // a race is about to start, and that comes first
  async function go(late, to) {
    const N = room(), c = C(); if (!c || moving || racing()) return; const id = key(c), rid = to || c.rid, still = () => room() === N && C() && key(C()) === id && !racing(), wait = ms => new Promise(r => setTimeout(r, ms)); moving = true;
    try {
      a.closeMenu(); if (Ev.on) Ev.stop(); a.free(); for (let i = 0; i < 200 && (a.busy() || Ev.show || G.jam); i++) await wait(100); if (!still() || a.busy() || Ev.show) return; N.gone = id; if (G.inside) a.leaveCabin();
      await a.travel(rid, R => spot(R, rid === c.rid ? c : { m: NONE, rid }, late)); if (!still()) return; if (G.rid !== rid) { w.draw(); return; } for (let i = 0; i < 50 && a.busy(); i++) await wait(100); if (still()) a.goal(true); w.hello();
    } finally { moving = false; }
  }

  // ---------- progress ----------
  function add(c, k, id) {
    const N = room(), isNew = !c.got[k]; c.got[k] = id; if (!isNew || !N) return false; const part = N.part && N.part[key(c)], m = M(c); if (!m || !m.stops || !part || part[k]) return true; part[k] = 1;
    a.earn(50); const s = stops()[+k.slice(1)]; tell(s ? s.name : 'One more bottle', `${who(id)} got it. Bottle ${count(c.got)} of 6  +$50`, 3); if (G.mode === 'play') a.goal(); return true;
  }
  const tell = (t, s, n) => { if (G.mode !== 'play') return; if (Ev.show || Ev.on || a.busy()) a.toast(`${t}. ${s}`, n); else a.banner(t, s, n); };
  function finish(c, id) { const N = room(); if (c.fin || !N) return; c.fin = id; const f = [c.rev, c.by, c.m, id]; N.F = [f, ...(N.F || []).filter(q => q[0] !== f[0] || q[1] !== f[1])].slice(0, 4); paid(f); w.hello(); w.draw(); }
  // everything is done. It counts once the last phone on the way has arrived, so nobody lands on something that is already over. One that takes too long doesn't hold up the rest
  function wrap(c, id) { const N = room(); if (!N.held) N.held = now(); if (!due(c).length || now() - N.held > (w.CFG.hold || HOLD)) finish(c, id); }
  const first = c => Object.keys(c.got).sort()[0];
  // one of the last few finished missions, from a phone that saw it end while this one was asleep or out of reach
  function ended(f) { const N = room(), id = f[0] + '.' + f[1]; if (!(N.F || []).some(q => q[0] === f[0] && q[1] === f[1])) N.F = [...(N.F || []), f].sort((x, y) => y[0] - x[0]).slice(0, 4); if (N.C && key(N.C) === id && !N.C.fin) finish(N.C, f[3]); else paid(f); }
  // pays once, and only somebody who was there while it was still open
  function paid(f) {
    const N = room(), id = f[0] + '.' + f[1]; if (!N.part || !N.part[id] || N.part[id].paid) return; N.part[id].paid = 1; const m = MISSIONS[f[2]]; a.earn(m.pay); a.crew.done(f[2]); Snd.jingle(true);
    const by = m.chk ? `${who(f[3])} did it for everybody. ` : ''; setTimeout(() => { if (room() !== N) return; tell('Mission done', `${by}${m.say}  +$${m.pay} each`, 4.5); setTimeout(() => { if (room() === N && G.mode === 'play') a.goal(); }, 4800); }, G.cook ? 4300 : 0);
  }
  // our own jump, meal or touchdown, looked at every frame like in a game on your own
  function check() { const c = open(); if (!c) return !!C(); const m = M(c); if (m.chk && !count(c.got) && w.me().in && N_gone(c) && m.chk(G)) { add(c, w.N.id, w.N.id); wrap(c, w.N.id); if (!c.fin) { tell('That counts', `Waiting for ${late(c)} to get here`, 3); w.hello(); } } return true; }
  const late = c => { const L = due(c); return L.length > 2 ? `${L.length} others` : L.map(p => who(p.id)).join(' and ') || 'the others'; };
  const N_gone = c => room().gone === key(c) && !moving;
  // where the vans are, looked at a few times a second. Everybody counts everybody, so a van on an older version or with a bad line still counts
  function places(c) {
    const m = M(c); if (G.rid !== c.rid || !N_gone(c) || Ev.on) return; if (m.chk) return count(c.got) ? wrap(c, first(c)) : 0; const N = room(), D = due(c), V = others().filter(p => !p.st.n).map(p => [p.id, p.st.x, p.st.z, Math.hypot(p.st.vx, p.st.vz)]); if (!a.busy()) V.push([N.id, G.van.x, G.van.z, Math.hypot(G.van.vx, G.van.vz)]);
    let hit = false; if (m.stops) { stops().forEach((s, i) => { if (!c.got['s' + i]) for (const v of V) if (v[3] < 11 && Math.hypot(s.x - v[1], s.z - v[2]) < 11) { add(c, 's' + i, v[0]); hit = true; break; } }); if (count(c.got) >= 6) return wrap(c, c.got.s0 || N.id); if (hit) w.hello(); return; }
    for (const v of V) if (!c.got[v[0]] && v[3] < 9 && Math.hypot(m.at[0] - v[1], m.at[1] - v[2]) < m.at[2]) { add(c, v[0], v[0]); hit = true; } if (hit) { w.hello(); a.goal(); }
    if (!count(c.got)) return; if (!N.first) { N.first = now(); if (V.length > 1 && !c.got[N.id]) a.toast('First one is there. Pull in next to them', 3); } // the rest get a while to pull in, then it counts anyway: nobody can hold the crew up
    if (D.length && now() - N.first < (w.CFG.hold || HOLD)) { N.last = now(); return; } // and that while only starts once everybody has landed
    if (V.every(v => c.got[v[0]]) || now() - (N.last || N.first) > (w.CFG.pull || 45000)) finish(c, first(c));
  }
  function beat() {
    const N = room(), c = C(); if (!c) { if (flags) restore(); return; } if (!w.me().in || G.mode !== 'play') return;
    if (N.gone !== key(c) && !moving && !racing() && !voted() && now() >= (N.go || 0)) { go(N.late || now() - N.at > 25000); }
    const o = open(); if (o) places(o); const s = text().join('|'); if (s !== said) { said = s; a.goal(); w.draw(); }
  }

  // ---------- what the game asks ----------
  const there = c => { const m = M(c), n = count(c.got), D = G.rid === c.rid && n && due(c).length ? `. Waiting for ${late(c)}` : ''; return m.stops ? ` (${n} of 6)${n >= 6 ? D : ''}` : m.chk ? n ? `. Done${D}` : '. One of you is enough' : n ? ` (${n} of ${Math.max(n, others().filter(p => !p.st.n).length + 1 + due(c).length)} there)${D}` : ''; };
  const text = () => {
    const c = C(); if (!c) return ['', '']; const o = open(), at = G.rid === c.rid ? c.rid : crew(c); if (at && at !== G.rid) return [o && at === c.rid ? M(c).t : 'The crew', `They are at ${REGIONS[at].name}. Tap here to join them`];
    return !o ? ['Driving together', 'Tap here to pick a mission for everybody'] : G.rid === c.rid ? [M(c).t, M(c).d + there(c)] : [M(c).t, `This one is at ${REGIONS[c.rid].name}. Tap here to carry on with it`];
  };
  function goal(o, fresh) { const c = C(); if (!c) return false; const [t, s] = text(); o.firstChild.textContent = t; o.lastChild.textContent = s; if (fresh && G.mode === 'play' && G.rid === c.rid) { if (open()) a.banner(M(c).t, M(c).d, 3); } return true; }
  // undefined: nothing going on together, so the game shows its own
  function target() { const c = C(); if (!c) return; const o = open(); if (!o || G.rid !== c.rid) return null; const m = M(o); if (!m.stops) return m.at || null; let b = null, d = 1e9; stops().forEach((s, i) => { const q = Math.hypot(s.x - G.van.x, s.z - G.van.z); if (!c.got['s' + i] && q < d) { d = q; b = [s.x, s.z]; } }); return b; }
  const stop = name => { const c = C(); if (!c) return; const i = stops().findIndex(s => s.name === name), o = open(); return !(o && M(o).stops) || !!o.got['s' + i]; };

  // ---------- menus ----------
  const btn = (d, t, s, k) => `<button class="opt ${k || ''}" data-ev="net:crew:${d}">${t}<small>${s}</small></button>`;
  // one button to get back together: to where the others are, or everybody back to the mission when nobody is there any more
  function join() {
    const c = room().C; if (!c) return ''; const on = C(), o = open(), at = crew(c); if (on && G.rid === c.rid) return '';
    if (at && (!on || at !== G.rid)) return btn('go', 'Go to the others', `${REGIONS[at].name}${o && at === c.rid ? '. ' + M(o).t : ''}`, 'big cur'); return o ? btn('again', 'Carry on with the mission', `${M(o).t}, ${REGIONS[o.rid].name}${M(o).stops ? there(o) : ''}. Everybody goes`, 'big cur') : '';
  }
  function menu() {
    const N = room(); if (!N || !w.me().in || (w.here().length < 2 && !C())) return false; if (a.busy() || Ev.show || G.jam || Ev.solo) return true; const c = C(), did = a.save.did, back = join();
    a.menu('<h2>Drive together</h2>', `<p>Pick one and everybody in the room goes there, each in their own van. A finished mission pays all of you.</p>${c ? `<div class="grid">${back}${btn('out', 'Back to your own trip', 'You stay in the room. The others carry on')}</div>` : ''}<h3>Missions</h3><div class="grid">${MISSIONS.map((m, i) => ok(i) ? btn('m' + i, m.t, `${m.r ? REGIONS[m.r].name : 'Anywhere'}. ${c && !c.fin && c.m === i ? 'You are on this one' : did.includes(i) ? 'Done. Play it again' : `$${m.pay} each`}`, c && !c.fin && c.m === i ? 'cur' : '') : '').join('')}</div><h3>Just drive around</h3><div class="grid">${Object.keys(REGIONS).map(r => btn('r' + r, REGIONS[r].name, r === G.rid ? 'You are here' : REGIONS[r].state)).join('')}</div>`); return true;
  }
  function click(r) { const N = room(); if (!N) return; if (!r) { if (!menu()) a.toast('Somebody else has to be here first', 3); } else if (r === 'go') { if (N.out) { N.out = ''; clear(); share(); } go(true, crew(N.C)); } else if (r === 'again') { again(); a.closeMenu(); } else if (r === 'out') { const c = C(); if (c) { N.out = key(c); delete N.part[key(c)]; } restore(); a.closeMenu(); a.goal(); w.draw(); } else if (r[0] === 'm') { pick(+r.slice(1)); a.closeMenu(); } else if (r[0] === 'r') { pick(NONE, r.slice(1)); a.closeMenu(); } }
  const part = () => { const N = room(), c = N && N.C, n = w.here().length; if (!c && n < 2) return ''; const on = C(), o = open(); return `<h3>Drive together</h3>${on ? `<p class="tip" style="margin-bottom:10px">${o ? `${M(o).t}, ${REGIONS[o.rid].name}${there(o)}` : `Driving around, ${REGIONS[on.rid].name}`}</p>` : ''}<div class="grid" style="margin-bottom:6px">${join()}${btn('', on ? 'Pick something else' : 'Pick a place or a mission', 'Everybody goes. A finished mission pays all of you', 'big')}</div>`; };
  const pill = () => { const c = C(); if (!c || G.rid === c.rid || moving || Ev.on) return ''; const at = crew(c); return at && at !== G.rid ? `The others are at ${REGIONS[at].name}` : ''; };
  return Ev.net.coop = Ev.coop = { init(api) { a = api; G = api.G; MISSIONS = api.crew.missions; }, note, take, beat, check, goal, target, stop, menu, click, part, pill, pick, go, spot, on: () => !!C(), leave: () => { restore(); said = ''; if (G.mode === 'play') a.goal(); }, get moving() { return moving; } };
})();
