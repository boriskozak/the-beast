// Keeps the game up to date: the reload buttons, a look now and then for a newer release, and the way back to where the player was.
// BUILD in index.html says which release this page is and gives every file a short code, so a changed file is always fetched again. version.json names the newest one.
window.Upd = (() => {
  const B = window.BUILD || { v: 0, f: {} }, $ = id => document.getElementById(id), KEY = 'beast.upd', BACK = 'beast.back', MIN = 60000, now = () => Date.now();
  const hosted = B.v > 0 && /(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname), kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return { bad: 1 }; } }, keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } };
  const game = () => window.G && G.mode === 'play' ? Ev : null, shown = id => { const e = $(id); return !!e && !e.hidden; };
  let next = 0, last = 0, left = 0, going = false, warned = 0, pill = null;
  // what must not be interrupted: a race, a trip on the map, a call, a mini game
  const tied = () => { const E = game(); if (!E) return false; const N = E.net && E.net.room; return !!(E.on || E.solo || E.show || E.hold || E.api.busy() || G.cook || G.jam || shown('call') || shown('pager') || shown('deal') || shown('cook') || shown('jam') || shown('snip') || (N && N.S && (N.S.ph === 'load' || N.S.ph === 'race'))); };
  const free = () => !game() || !(tied() || game().net?.room);
  function mark() { const E = game(); if (!E) return; try { E.api.store(); const at = E.on || E.solo || E.show || E.api.busy() ? null : E.api.spot(); sessionStorage.setItem(BACK, JSON.stringify({ t: now(), rid: G.rid, at })); } catch (e) { } }
  const words = t => { for (const b of document.querySelectorAll('[data-upd]')) { const w = b.querySelector('span') || b.firstChild; if (t) { b.dataset.was = b.dataset.was || w.textContent; w.textContent = t; } else if (b.dataset.was) { w.textContent = b.dataset.was; b.dataset.was = ''; } } };
  // fetch the page itself fresh first: with no connection it is better to stay in the game than to end up on an error page
  async function page() { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); try { const r = await fetch(location.pathname + location.search, { cache: 'reload', signal: c.signal }); return r.ok ? await r.text() : ''; } catch (e) { return ''; } finally { clearTimeout(t); } }
  async function reload() {
    if (going) return; going = true; mark(); words('Reloading'); if (!hosted) return location.reload();
    const h = await page(); if (!h && now() - warned > 15000) { going = false; warned = now(); words('No connection, tap again'); if (game()) Ev.api.toast('No connection. Try again in a moment', 3); setTimeout(() => { if (!going) words(); }, 6000); return; }
    if (next) keep({ v: next, t: now() }); mark(); location.reload();
  }
  // by itself: once for each release, and only when the server really hands out the new page
  async function auto() { const k = kept(); if (going || k.bad || k.v === next) return; going = true; const h = await page(); going = false; if (!h.includes('BUILD={v:' + next + ',') || !safe()) return; if (!keep({ v: next, t: now() })) return; going = true; mark(); words('Updating'); location.reload(); }
  let back = 0; const safe = () => !document.hidden && (!game() || (back && now() - back < 20000 && free()));
  async function check(force) { if (!hosted || going || document.hidden || (!force && now() - last < 30000)) return; last = now(); try { const r = await fetch('version.json?t=' + last, { cache: 'no-store' }), v = r.ok && +(await r.json()).v; if (v > B.v && v < 1e13) next = v; } catch (e) { return; } if (next && safe()) auto(); show(); }
  function show() { const on = !!next && !!game() && !tied() && !going && now() - (kept().v === next ? kept().t || 0 : 0) > 3 * MIN; if (!pill) { if (!on) return; pill = document.createElement('button'); pill.id = 'updPill'; pill.dataset.upd = 1; pill.textContent = 'New version, tap to update'; $('tl').append(pill); } pill.hidden = !on; }
  document.addEventListener('click', e => { if (e.target.closest?.('[data-upd]')) { e.preventDefault(); reload(); } });
  const seen = () => { if (document.hidden) { left = left || now(); return; } back = left && now() - left > 5 * MIN && free() ? now() : 0; left = 0; check(); }; document.addEventListener('visibilitychange', seen); addEventListener('pageshow', e => e.persisted && seen());
  if (hosted) { check(true); setInterval(check, 5 * MIN); setInterval(show, 1000); }
  return {
    url: f => B.f[f] ? f + '?h=' + B.f[f] : f, v: B.v, get next() { return next; }, check, reload,
    // the game has just started: back to the place the player reloaded from
    started() { let b = null; try { b = JSON.parse(sessionStorage.getItem(BACK)); sessionStorage.removeItem(BACK); } catch (e) { } if (!b || now() - b.t > 15 * MIN || /^#race=/.test(location.hash) || !REGIONS[b.rid]) return; if (b.at && !b.at.every(isFinite)) b.at = null; const here = b.rid === G.rid; if (here && !b.at) return; Ev.api.travel(b.rid, b.at || undefined); },
    button: () => `<button class="opt${next ? ' cur' : ''}" data-upd="1"><span>${next ? 'Update the game' : 'Reload the game'}</span><small>${next ? 'A new version is out. Saves first' : 'Saves first, then gets the newest version'}</small></button>`
  };
})();
