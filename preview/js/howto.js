// The first-time help on the title screen, shown while the game loads: how to put the game on the Home Screen, then how to drive. The map menu shows the same again.
{
  const KEY = 'beast.how', SAVE = 'beast.v1', $ = id => document.getElementById(id), ua = navigator.userAgent, at = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
  const touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window, ipad = /iPad/.test(ua) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), ios = ipad || /iPhone|iPod/.test(ua);
  const framed = (() => { try { return self !== top; } catch (e) { return true; } })(), app = !framed && (navigator.standalone === true || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches), room = () => location.hash.startsWith('#race='), SITE = 'https://boriskozak.github.io/the-beast/preview/';
  const pic = d => `<svg viewBox="0 0 24 24">${d}</svg>`, I = { share: pic('<path d="M8 9H6v11h12V9h-2M12 14V3M8.500 6.500 12 3l3.500 3.500"/>'), lines: pic('<path d="M4 7h16M4 12h16M4 17h10"/>'), dots: pic('<path d="M6 12h.01M12 12h.01M18 12h.01" stroke-width="3.600"/>'), more: pic('<circle cx="12" cy="12" r="9"/><path d="m8 10.500 4 4 4-4"/>'), plus: pic('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>'), updown: pic('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3.600"/>'), compass: pic('<circle cx="12" cy="12" r="9"/><path d="m15.500 8.500-2 5-5 2 2-5z"/>') };
  const howTo = window.howTo = {};
  // 1 has steered, 2 has walked, 4 put the driving card away, 8 answered the Home Screen card
  howTo.known = n => { let k = +at(KEY) || 0; if (n && !(k & n)) at(KEY, k |= n); return k; };
  howTo.kind = () => { try { if ([...navigator.getGamepads()].some(p => p)) return 'pad'; } catch (e) { } return touch ? 'touch' : 'keys'; };
  howTo.drive = kind => { const R = { touch: [['stick', 'Steer', 'Left thumb on the circle, slide left or right'], ['pedal', 'Gas and brake', 'Hold them with your right thumb'], ['look', 'Look around', 'Drag anywhere else on the screen'], ['door', 'Get out', 'Stop, then tap Get out. Same button to get in']], keys: [['A D', 'Steer', 'The left and right arrows work too'], ['W S', 'Gas and brake', 'Hold W to go, S to slow down or back up'], ['look', 'Look around', 'Drag with the mouse'], ['F', 'Get out', 'Stop first. F gets you back in']], pad: [['stick', 'Steer', 'Left stick'], ['R2 L2', 'Gas and brake', 'The two back triggers'], ['look', 'Look around', 'Right stick'], ['△', 'Get out', 'Stop first. Same button to get in']] }[kind];
    return '<ul class="how">' + R.map(([i, a, b]) => `<li>${/^[a-z]/.test(i) ? `<i class="h-${i}"><u></u></i>` : `<i class="h-key">${i}</i>`}<span><b>${a}</b>${b}</span></li>`).join('') + '</ul>'; };

  // ---- Home Screen steps, in the words and order of the browser at hand. Empty where there is nothing to add ----
  let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if ($('how')?.dataset.page === 'home') draw(); });
  const last = ['<img src="icons/180.png" alt="">', 'Done. <b>Look for this</b> and play from there'], add = [I.plus, 'Tap <b>Add to Home Screen</b>, then <b>Add</b>'], bar = 'No buttons? Tap the web address first.';
  howTo.home = () => {
    if (app || !touch || room()) return null; if (framed) return { rows: [], link: 1 };
    const v = +(/Version\/(\d+)/.exec(ua) || [])[1] || 0; let rows, tip = '';
    if (ios && /CriOS|EdgiOS|FxiOS/.test(ua)) rows = [[I.share, `Tap this, next to the web address`], [I.more, 'Tap <b>View More</b>, or scroll down'], add];
    else if (ios && !v) rows = [[I.compass, 'Tap this to open the page in <b>Safari</b>'], [I.dots, 'Can\'t see it? Tap this, then <b>Open in Safari</b>'], [I.plus, 'Safari then shows you the last steps']];
    else if (ipad) rows = [[I.share, 'Tap this at the <b>top</b> of the screen'], [I.more, 'Tap <b>View More</b>, or scroll down'], add];
    else if (ios && v > 26) { rows = [[I.lines, 'Tap this, <b>left</b> of the web address'], [I.share, 'Tap <b>Share</b>, then <b>View More</b>'], add]; tip = bar; }
    else if (ios && v === 26) { rows = [[I.dots, 'Tap this, <b>right</b> of the web address'], [I.share, 'Tap <b>Share</b>, then <b>View More</b>'], add]; tip = 'See a Share button already? Start there. ' + bar; }
    else if (ios) { rows = [[I.share, 'Tap this at the <b>bottom</b> of the screen'], [I.updown, 'Scroll down the list'], add]; tip = bar; }
    else if (ask) return { rows: [last], ask: 1 }; else rows = [[I.updown, 'Tap this at the <b>top right</b>'], [I.plus, 'Tap <b>Add to Home screen</b>, then <b>Install</b>']];
    return { rows: ios && !v && !/CriOS|EdgiOS|FxiOS/.test(ua) ? rows : [...rows, last], tip };
  };
  howTo.steps = h => h.link ? `<div class="step1"><img src="icons/180.png" alt=""><p>Inside Claude it can't go on your Home Screen. The full game can, and it shows you how.</p></div><a class="big" href="${SITE}" target="_blank" rel="noopener">Open the full game</a>` : `<ol class="steps">${h.rows.map(([i, t], n) => `<li><em>${n + 1}</em><i>${i}</i><span>${t}</span></li>`).join('')}</ol>${h.tip ? `<p class="tip">${h.tip}</p>` : ''}${h.ask ? '<button class="big" data-ask="1">Add to Home Screen</button>' : ''}`;
  addEventListener('click', e => { if (e.target.closest?.('[data-ask]') && ask) { ask.prompt(); ask.userChoice?.then(r => { if (r.outcome === 'accepted') { howTo.known(8); if (box) turn(); } }); ask = null; } });

  // A game opened from the Home Screen starts with storage of its own. So while the steps are up, the page address carries a copy of the saved game, and the first start from the icon picks it up.
  let when = 0; const pack = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), unpack = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
  howTo.carry = again => { if (!ios || app || framed || room() || (again && !when) || performance.now() - when < 4000 * !!again) return; const s = at(SAVE); if (!s || s.length > 9000) return; when = performance.now() || 1; try { history.replaceState(null, '', location.pathname + '?save=' + pack(JSON.stringify({ s: JSON.parse(s), h: howTo.known() & 3 }))); } catch (e) { } };
  const m = /[?&]save=([\w-]+)/.exec(location.search); if (m) {
    if (app && !at(SAVE) && !at('beast.moved')) try { const t = unpack(m[1]), d = JSON.parse(t); if (!/[<>]/.test(t) && d.s && typeof d.s === 'object' && !Array.isArray(d.s) && Number.isFinite(d.s.cash)) { at(SAVE, JSON.stringify(d.s)); howTo.known(d.h & 3); } at('beast.moved', '1'); } catch (e) { }
    if (!app) try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { } }

  // ---- the page itself: full screen from the icon, with the buttons kept clear of the camera and the edges ----
  if (app) { document.documentElement.classList.add('app'); const v = document.querySelector('meta[name=viewport]'); v.content += ',viewport-fit=cover'; }
  if (!ios && !framed) document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: 'icons/app.webmanifest' }));

  // ---- the title screen: the Home Screen card first, then the driving card. Neither holds up Drive ----
  let box = null, pages = []; const turn = () => { pages.shift(); if (pages.length) return draw(); box.remove(); box = null; };
  const draw = () => {
    const p = box.dataset.page = pages[0], h = p === 'home' && howTo.home(); if (p === 'home' && !h) return turn();
    box.innerHTML = p === 'home' ? `<h2>Put Beast on your Home Screen</h2>${howTo.steps(h)}<div class="btns">${h.link || h.ask ? '' : '<button>I added it</button>'}<button>Not now</button></div>` : `<h2>How to drive</h2>${howTo.drive(howTo.kind())}<button class="skip">Skip</button>`;
    if (p === 'home') howTo.carry(); for (const b of box.querySelectorAll('.btns button,.skip')) b.onclick = () => { howTo.known(p === 'home' ? 8 : 4); turn(); };
  };
  howTo.title = () => { const k = howTo.known(); pages = [...(k & 8 || !howTo.home() ? [] : ['home']), ...(k & 5 ? [] : ['drive'])]; if (!pages.length) return; box = document.createElement('div'); box.id = 'how'; $('go').before(box); draw(); addEventListener('gamepadconnected', () => { if (box?.dataset.page === 'drive') draw(); }); };
  howTo.title();
}
