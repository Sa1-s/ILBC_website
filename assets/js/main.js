/* I Love Being Catholic v2 — navigation without reloads, journey tracker, interactions. No dependencies. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- safe storage (works even when localStorage is blocked) ---------- */
  var mem = {};
  function load() { try { return JSON.parse(localStorage.getItem('ilbc.journey') || '{}'); } catch (e) { return mem; } }
  function save(s) { mem = s; try { localStorage.setItem('ilbc.journey', JSON.stringify(s)); } catch (e) {} }
  var state = load();
  state.pages = state.pages || {}; state.units = state.units || []; state.setting = !!state.setting; state.checks = state.checks || {}; state.done = !!state.done;

  /* ---------- journey quests ---------- */
  var QUESTS = [
    ['hello', 'Say hello on the home page', function () { return state.pages.index; }, 'index.html'],
    ['invite', 'Read the invitation', function () { return state.pages.invitation; }, 'invitation.html'],
    ['units', 'Explore all five units', function () { return state.units.length >= 5; }, 'units.html'],
    ['setting', 'Pick a setting for your parish', function () { return state.setting; }, 'settings.html'],
    ['resources', 'See the resources', function () { return state.pages.resources; }, 'resources.html'],
    ['pathway', 'Follow the pathway', function () { return state.pages.beginning; }, 'beginning.html'],
    ['start', 'Plan your next step', function () { return state.pages['get-started']; }, 'get-started.html']
  ];
  var jbtn, jpanel, ring, toastEl;
  function buildJourney() {
    jbtn = document.createElement('button'); jbtn.className = 'jbtn'; jbtn.setAttribute('aria-expanded', 'false'); jbtn.setAttribute('aria-controls', 'jpanel');
    jbtn.innerHTML = '<span class="ring" data-t="0"></span><span class="t">Your journey</span>';
    jpanel = document.createElement('div'); jpanel.className = 'jpanel'; jpanel.id = 'jpanel'; jpanel.setAttribute('role', 'dialog'); jpanel.setAttribute('aria-label', 'Your journey');
    toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status');
    document.body.appendChild(jbtn); document.body.appendChild(jpanel); document.body.appendChild(toastEl);
    ring = $('.ring', jbtn);
    jbtn.addEventListener('click', function () { var o = !jpanel.classList.contains('open'); jpanel.classList.toggle('open', o); jbtn.setAttribute('aria-expanded', o); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { jpanel.classList.remove('open'); jbtn.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('click', function (e) { if (!jpanel.contains(e.target) && !jbtn.contains(e.target)) { jpanel.classList.remove('open'); jbtn.setAttribute('aria-expanded', 'false'); } });
    jpanel.addEventListener('click', function (e) {
      if (e.target.closest('a')) { jpanel.classList.remove('open'); jbtn.setAttribute('aria-expanded', 'false'); }
      if (e.target.closest('.reset')) { state = { pages: {}, units: [], setting: false, checks: {}, done: false }; save(state); markPage(); renderJourney(); refreshPageUI(); }
    });
  }
  function toast(msg) {
    /* Announce for screen readers, and show the note inside the Journey pill so it never covers page text. */
    toastEl.textContent = msg; var t = $('.t', jbtn);
    if (!toast.orig) toast.orig = t.textContent;
    t.textContent = msg.length > 34 ? 'Journey complete' : msg; jbtn.classList.add('flash');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.textContent = toast.orig; jbtn.classList.remove('flash'); }, 3000);
  }
  function confetti() {
    if (reduce) return;
    var cols = ['#a20e2b', '#d4a73f', '#efd0c6', '#f5e4cb', '#fcf5e6', '#241a1b'];
    for (var i = 0; i < 46; i++) {
      var c = document.createElement('i'); c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = cols[i % cols.length];
      c.style.borderRadius = i % 3 === 0 ? '50%' : '3px';
      c.style.setProperty('--x', (Math.random() * 240 - 120) + 'px'); c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      c.style.setProperty('--t', (1.6 + Math.random() * 1.6) + 's');
      document.body.appendChild(c); setTimeout(function (n) { n.remove(); }.bind(null, c), 3600);
    }
  }
  function renderJourney() {
    var done = QUESTS.filter(function (q) { return q[2](); }).length, pct = Math.round(done / QUESTS.length * 100);
    ring.style.setProperty('--p', pct); ring.setAttribute('data-t', done + '/' + QUESTS.length);
    jpanel.innerHTML = '<h4>Your journey</h4><p>' + (done === QUESTS.length ? 'You have seen it all. Your parish is ready to begin.' : 'Explore the site, one stop at a time. Progress stays on this device only.') + '</p><ol>' +
      QUESTS.map(function (q, i) { var d = q[2](); return '<li class="' + (d ? 'done' : '') + '"><a href="' + q[3] + '"><i>' + (d ? '✓' : i + 1) + '</i><span>' + q[1] + '</span></a></li>'; }).join('') +
      '</ol>' + (done === QUESTS.length ? '<a class="btn small" href="get-started.html#contact">Contact Liguori</a> ' : '') + '<button class="reset" type="button">Start over</button>';
    if (done === QUESTS.length && !state.done) { state.done = true; save(state); confetti(); toast('Journey complete — you are ready to bring this to your parish.'); }
    if (done < QUESTS.length && state.done) { state.done = false; save(state); }
  }
  function progress(msg) { save(state); renderJourney(); if (msg) toast(msg); }
  function pageKey() { var f = location.pathname.split('/').pop().replace('.html', ''); return f || 'index'; }
  function markPage() { var k = pageKey(); if (!state.pages[k]) { state.pages[k] = 1; save(state); } }

  /* ---------- persistent: header, scroll progress, burger ---------- */
  var header = $('.header'), bar = $('.progress'), toTop = $('.to-top'), burger = $('.burger'), nav = $('.nav');
  var lastY = 0, ticking = false;
  function onScroll() {
    var y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    if (toTop) toTop.classList.toggle('show', y > 700); if (toNext) toNext.classList.toggle('show', y > 300); if (toPrev) toPrev.classList.toggle('show', y > 300);
    if (header && !(nav && nav.classList.contains('open'))) header.classList.toggle('hide', y > lastY && y > 260 && !document.getElementById('ps-journey'));
    lastY = y;
    if (!reduce) $$('[data-parallax]').forEach(function (el) { var r = el.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) el.style.setProperty('--py', (y * 0.16).toFixed(1) + 'px'); });
    updatePath(); ticking = false;
  }
  addEventListener('scroll', function () { if (!ticking) { requestAnimationFrame(onScroll); ticking = true; } }, { passive: true });
  var ORDER = ['index.html', 'invitation.html', 'settings.html', 'units.html', 'resources.html', 'beginning.html', 'get-started.html'];
  var NAMES = ['Home', 'Welcome', 'Formats', 'Lessons', 'Library', 'Pathway', 'Get started'];
  var toNext = $('.to-next'), toPrev = $('.to-prev');
  function setNext() {
    if (!toNext) return; var f = location.pathname.split('/').pop() || 'index.html', i = ORDER.indexOf(f);
    if (i < 0) i = 0;
    var last = i === ORDER.length - 1, k = last ? 0 : i + 1;
    toNext.setAttribute('href', ORDER[k]); toNext.setAttribute('aria-label', (last ? 'Back to ' : 'Next page: ') + NAMES[k]);
    $('.nx-t', toNext).textContent = (last ? 'Back to ' : 'Next: ') + NAMES[k];
  }
  function setPrev() {
    if (!toPrev) return; var f = location.pathname.split('/').pop() || 'index.html', i = ORDER.indexOf(f);
    if (i < 0) i = 0;
    var first = i === 0, k = first ? ORDER.length - 1 : i - 1;
    toPrev.setAttribute('href', ORDER[k]); toPrev.setAttribute('aria-label', 'Previous page: ' + NAMES[k]);
    $('.pv-t', toPrev).textContent = NAMES[k];
  }
  setNext(); setPrev(); window.addEventListener('popstate', function () { setNext(); setPrev(); });
  if (toTop) toTop.addEventListener('click', function () { if (window.ILBC_jump) window.ILBC_jump(0); else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  function setNav(o) { if (!nav) return; nav.classList.toggle('open', o); document.body.classList.toggle('nav-on', o); burger.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; header.classList.remove('hide'); }
  var scrim = document.createElement('div'); scrim.className = 'nav-scrim'; document.body.appendChild(scrim);
  scrim.addEventListener('click', function () { setNav(false); });
  if (nav) nav.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  if (burger) { burger.addEventListener('click', function () { setNav(!nav.classList.contains('open')); }); document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setNav(false); }); }

  /* ---------- per-page ---------- */
  var observers = [];
  function updatePath() { var p = $('.path'), f = $('.path-line i'); if (!p || !f) return; var r = p.getBoundingClientRect(); f.style.setProperty('--h', Math.max(0, Math.min(1, (innerHeight * 0.6 - r.top) / r.height)) * 100 + '%'); }
  function countUp(el) { var end = +el.getAttribute('data-count'), t0 = null; if (reduce) { el.textContent = end; return; } (function s(t) { if (!t0) t0 = t; var p = Math.min((t - t0) / 1400, 1); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(s); })(performance.now()); }

  function refreshPageUI() {
    var meter = $('[data-units-meter]'); if (meter) {
      var n = state.units.length; $('.bar-meter', meter).style.setProperty('--w', n / 5 * 100 + '%'); $('.mtxt', meter).textContent = n + ' of 5 units explored';
      $$('.badge').forEach(function (b) { b.classList.toggle('on', state.units.indexOf(+b.getAttribute('data-u')) > -1); });
      $$('.step-btn').forEach(function (b) { b.classList.toggle('done', state.units.indexOf(+b.getAttribute('data-u')) > -1); });
    }
    $$('.checks input').forEach(function (i) { i.checked = !!state.checks[i.getAttribute('data-k')]; });
    var cm = $('[data-checks-meter]'); if (cm) { var all = $$('.checks input'), c = all.filter(function (i) { return i.checked; }).length; $('.bar-meter', cm).style.setProperty('--w', c / all.length * 100 + '%'); $('.mtxt', cm).textContent = c + ' of ' + all.length + ' ready'; }
  }

  /* ---- Landing-page hook: parish collage journey (zoom from a scattered collage into each scene) ---- */
  var hookCleanup = null;
  function initHook() {
    if (hookCleanup) { hookCleanup(); hookCleanup = null; }
    window.ILBC_jump = null;
    var root = document.getElementById('hook');
    if (!root || !root.classList.contains('ps')) return;
    var q = function (s) { return root.querySelector(s); };
    var scenes = [
      { key: 'pope', title: 'the Magisterium and the Deposit of Faith', short: 'Magisterium', heart: [55.2, 52.0], heartSize: 132, alt: 'Pope Leo teaching parishioners from beside his cathedral chair' },
      { key: 'reader', title: 'Sacred Scripture', short: 'Sacred Scripture', heart: [42.5, 42.0], heartSize: 114, alt: 'A lay minister reading from the ambo with the priest and congregation listening' },
      { key: 'nun', title: 'the Catechism', short: 'Catechism', heart: [49.8, 49.2], heartSize: 132, alt: 'A sister teaching catechism to six children' },
      { key: 'priest', title: 'the Sacraments', short: 'Sacraments', heart: [48.1, 48.7], heartSize: 120, alt: 'A priest elevating the host at Mass with the congregation in prayer' },
      { key: 'server', title: 'the Smells and Bells', short: 'Smells & Bells', heart: [44.1, 41.4], heartSize: 120, alt: 'An altar server carrying incense, followed by the crossbearer and parish procession' },
      { key: 'jesus', title: 'Jesus Christ', short: 'Jesus Christ', heart: [53.2, 43.2], heartSize: 130, alt: 'Jesus Christ welcoming the people gathered before him' }
    ];
    /* scattered collage: centre x/y (share of the area), width share, tilt */
    var WIDE = [[.17, .25, .26, -5], [.50, .22, .29, 3], [.83, .26, .26, 6], [.18, .77, .27, 4], [.51, .76, .26, -3], [.82, .76, .28, -6]];
    var TALL = [[.28, .15, .5, -4], [.72, .18, .48, 5], [.28, .5, .5, 3], [.72, .52, .5, -5], [.28, .85, .5, -3], [.72, .86, .48, 4]];
    var N = scenes.length, LAST = N - 1, LEAD = 1, SPAN = 3.6, ZIN = 1.1, HOLD_END = 2.3, ZOUT = 1.0;
    var TOTAL = LEAD + LAST * SPAN + 2.6, START = LEAD + HOLD_END - .5, IMG = 'assets/img/parish/', RATIO = 1672 / 941;
    var journey = q('#ps-journey'), heart = q('#ps-heart'), frameEl = q('.ps-frame'), heading = q('.ps-heading'), title = q('#ps-title');
    var hdr = document.querySelector('.header');
    var clamp = function (v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.max(a, Math.min(b, v)); };
    var smooth = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };
    var ease = function (v) { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
    var back = function (v) { v = clamp(v); var c = 1.5; return 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var alive = true, current = -2, queued = false, cur = null, t0 = performance.now();
    var box = q('#ps-scenes'); box.innerHTML = '';
    var veil = document.createElement('div'); veil.className = 'ps-veil'; box.appendChild(veil);
    var cue = document.createElement('div'); cue.className = 'ps-cue'; cue.innerHTML = 'Scroll to begin<i aria-hidden="true"></i>'; heading.appendChild(cue);
    var loads = [];
    function mkImg(src, cls, alt) { var im = new Image(); im.className = cls; im.src = src; im.alt = alt || ''; im.decoding = 'async'; loads.push(im); return im; }
    var cards = scenes.map(function (sc) {
      var c = document.createElement('div'); c.className = 'ps-card';
      var inner = document.createElement('div'); inner.className = 'ps-card-in';
      var bg = mkImg(IMG + 'church.webp', 'ps-card-bg'); bg.setAttribute('aria-hidden', 'true');
      var fg = mkImg(IMG + sc.key + '.webp', 'ps-card-fg', sc.alt);
      var cap = document.createElement('span'); cap.className = 'ps-cap'; cap.textContent = sc.short;
      inner.appendChild(bg); inner.appendChild(fg); c.appendChild(inner); c.appendChild(cap); box.appendChild(c);
      return { el: c, inner: inner, fg: fg, cap: cap };
    });
    var occ = document.createElement('div'); occ.className = 'ps-occ'; occ.setAttribute('aria-hidden', 'true');
    var occIn = document.createElement('div'); occIn.className = 'ps-card-in';
    var hand = mkImg(IMG + 'jesus.webp', 'ps-jesus-hand-occluder'); occIn.appendChild(hand); occ.appendChild(occIn); root.appendChild(occ);

    /* the page opens already inside the first scene (zoomed in), so scrolling starts from there */
    function position() { var r = journey.getBoundingClientRect(); return START + clamp(-r.top / Math.max(1, journey.offsetHeight - innerHeight)) * (TOTAL - START); }
    function jTop() { return journey.getBoundingClientRect().top + scrollY; }
    function zoomOf(p, j) {
      var b = LEAD + j * SPAN;
      var zin = (p - b) / ZIN, zout = j === LAST ? 0 : ease((p - (b + HOLD_END)) / ZOUT);
      return ease(zin) * (1 - zout);
    }
    function render(now) {
      queued = false; if (!alive) return;
      now = now || performance.now();
      var target = position(), more = false;
      if (cur === null || reduce || Math.abs(target - cur) > 4) cur = target; else cur += (target - cur) * 0.12;
      if (Math.abs(target - cur) < 0.002) cur = target; else more = true;
      var p = cur;
      var idle = false;
      var active = idle ? -1 : Math.min(LAST, Math.max(0, Math.floor((p - LEAD + .4) / SPAN)));
      if (active !== current) {
        current = active;
        root.classList.toggle('ps-idle', idle);
        if (active >= 0) {
          if (active === LAST) title.innerHTML = '<span class="ps-pre">Above all,</span> ' + scenes[active].title; else title.textContent = scenes[active].title;
          heading.classList.toggle('ps-above-all', active === LAST);
          title.classList.remove('ps-swap'); void title.offsetWidth; title.classList.add('ps-swap');
        }
      }
      var fr = frameEl.getBoundingClientRect(), W = fr.width, H = fr.height, HH = hdr ? hdr.offsetHeight : 0, VH = H - HH;
      title.style.fontSize = '';
      var size = parseFloat(getComputedStyle(title).fontSize);
      while (title.offsetHeight > VH * .2 && size > 23) { size -= 1; title.style.fontSize = size + 'px'; }
      var portrait = W < 700 && H > W;
      /* full-screen framing of each scene (below the nav) */
      var fgTop = HH + Math.ceil(VH * (portrait ? .23 : .20)), planeH = Math.max(1, H - fgTop);
      var rW = Math.max(W, planeH * RATIO), rH = rW / RATIO;
      var left = function (j) { return portrait ? W / 2 - (scenes[j].heart[0] - 2) / 100 * rW : (W - rW) / 2; };
      /* collage area below the heading */
      var L = portrait ? TALL : WIDE, asp = portrait ? .82 : 1.32;
      var gTop = heading.offsetTop + heading.offsetHeight + (portrait ? 8 : 14), pad = portrait ? 14 : Math.max(24, W * .035);
      var Aw = W - pad * 2, Ah = Math.max(120, H - gTop - pad - (portrait ? 6 : 10));
      var maxZ = 0, hs = [], intro = 0;
      cards.forEach(function (c, j) { maxZ = Math.max(maxZ, zoomOf(p, j)); });
      cards.forEach(function (c, j) {
        var z = zoomOf(p, j);
        /* the open scene never plays the drop-in, so nothing shows behind it */
        var k = (reduce || z > .001) ? 1 : clamp((now - t0 - 250 - j * 110) / 900); if (k < 1) intro = 1;
        var ki = back(k);
        /* tidy grid: 3 across (2 on phones), photos fill the space evenly */
        var cols = portrait ? 2 : 3, rows = Math.ceil(N / cols), gp = portrait ? 14 : Math.max(22, W * .022);
        var tw = (Aw - gp * (cols - 1)) / cols, th = (Ah - gp * (rows - 1)) / rows;
        var drift = reduce ? 0 : Math.sin(now / 1400 + j * 1.7) * 3, sway = 0;
        var tx0 = pad + (j % cols) * (tw + gp), ty0 = gTop + Math.floor(j / cols) * (th + gp) + drift;
        var spec = [0, 0, 0, (j % 2 ? 1.2 : -1.2)];
        var x = lerp(tx0, 0, z), y = lerp(ty0, 0, z), w = lerp(tw, W, z), h = lerp(th, H, z);
        var rot = (spec[3] + sway) * (1 - z) + (1 - ki) * (j % 2 ? 14 : -14);
        var sc = .55 + .45 * ki, dy = (1 - ki) * 80;
        var hx = left(j) + scenes[j].heart[0] / 100 * rW, hy = fgTop + scenes[j].heart[1] / 100 * rH;
        var s = Math.max(w / W, h / H);
        var ox = clamp(w / 2 - hx * s, w - W * s, 0), oy = clamp(h / 2 - (hy - H * .06) * s, h - H * s, 0);
        var tf = 'translate(' + x.toFixed(2) + 'px,' + (y + dy).toFixed(2) + 'px) rotate(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(3) + ')';
        var ce = c.el.style;
        ce.transform = tf; ce.width = w.toFixed(2) + 'px'; ce.height = h.toFixed(2) + 'px'; ce.opacity = clamp(k * 1.6); ce.visibility = (maxZ > .995 && z < .995) ? 'hidden' : '';
        ce.zIndex = z > .001 ? 20 : (j === active ? 3 : 1);
        var bw = (portrait ? 5 : 8) * (1 - z), glow = j === active && z < .999 ? ',0 0 0 ' + (bw + 3).toFixed(1) + 'px #db980d' : '';
        ce.boxShadow = '0 0 0 ' + bw.toFixed(1) + 'px #fff' + glow + ',0 ' + (18 * (1 - z)).toFixed(1) + 'px ' + (40 * (1 - z)).toFixed(1) + 'px rgba(73,30,20,' + (.28 * (1 - z)).toFixed(3) + ')';
        c.inner.style.transform = 'translate(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
        c.inner.style.width = W + 'px'; c.inner.style.height = H + 'px';
        var fg = c.fg.style; fg.width = rW + 'px'; fg.height = rH + 'px'; fg.left = left(j) + 'px'; fg.top = fgTop + 'px';
        c.cap.style.opacity = clamp(1 - z * 4);
        c.el.setAttribute('aria-hidden', j === active ? 'false' : 'true');
        /* where this scene's chest lands on screen, through translate/rotate/scale */
        var rad = rot * Math.PI / 180, dx = ox + hx * s - w / 2, dyy = oy + hy * s - h / 2;
        var cx = fr.left + x + w / 2, cy = fr.top + y + dy + h / 2;
        hs.push({ x: cx + sc * (dx * Math.cos(rad) - dyy * Math.sin(rad)), y: cy + sc * (dx * Math.sin(rad) + dyy * Math.cos(rad)), size: scenes[j].heartSize * rW / 1672 * s * sc, tf: tf, w: w, h: h, inner: c.inner.style.transform });
      });
      veil.style.opacity = (1 - maxZ).toFixed(3);
      var hx, hy, hsz, pulse = 0;
      if (p < LEAD + ZIN) {
        var r = q('#ps-heart-start').getBoundingClientRect(), u = ease(p / (LEAD + ZIN));
        hx = lerp(r.left + r.width / 2, hs[0].x, u); hy = lerp(r.top + r.height * .65, hs[0].y, u) - Math.sin(u * Math.PI) * H * .08; hsz = lerp(r.width * 1.8, hs[0].size, u); pulse = Math.sin(u * Math.PI);
      } else {
        var from = Math.min(LAST, Math.floor((p - LEAD) / SPAN)), t = 0;
        if (from < LAST) { var st = LEAD + from * SPAN + HOLD_END; t = ease((p - st) / (SPAN - HOLD_END + ZIN)); }
        var a = hs[from], b = hs[Math.min(LAST, from + 1)];
        hx = lerp(a.x, b.x, t); hy = lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * H * .08; hsz = lerp(a.size, b.size, t); pulse = Math.sin(t * Math.PI);
      }
      heart.style.left = hx + 'px'; heart.style.top = hy + 'px'; heart.style.setProperty('--heart-size', Math.max(18, hsz) + 'px');
      heart.style.scale = String(1 + pulse * .3);
      var jr = journey.getBoundingClientRect(), on = jr.bottom > innerHeight * .5 && jr.top < innerHeight;
      heart.style.opacity = on ? 1 : 0;
      var J = hs[LAST];
      occ.style.left = fr.left + 'px'; occ.style.top = fr.top + 'px'; occ.style.width = J.w + 'px'; occ.style.height = J.h + 'px'; occ.style.transform = J.tf;
      occIn.style.width = W + 'px'; occIn.style.height = H + 'px'; occIn.style.transform = J.inner;
      hand.style.width = rW + 'px'; hand.style.height = rH + 'px'; hand.style.left = left(LAST) + 'px'; hand.style.top = fgTop + 'px';
      occ.style.visibility = on && zoomOf(p, LAST) > .02 ? '' : 'hidden';
      document.documentElement.classList.toggle('in-hook', jr.top <= 1 && jr.bottom >= innerHeight - 1);
      /* keep animating while the collage is on screen (gentle drift), while easing, or during the intro */
      if (more || intro || (on && maxZ < .999 && !reduce)) schedule();
    }
    function schedule() { if (!queued) { queued = true; requestAnimationFrame(render); } }
    /* jumps (tile click, replay, back to top) skip straight there: a quick fade, no fly-through */
    function jump(y) {
      root.classList.add('ps-jumping');
      setTimeout(function () {
        scrollTo({ top: y, behavior: 'instant' }); cur = null; render();
        requestAnimationFrame(function () { root.classList.remove('ps-jumping'); });
      }, reduce ? 0 : 220);
    }
    function jumpTo(pp) { jump(jTop() + clamp((pp - START) / (TOTAL - START)) * (journey.offsetHeight - innerHeight)); }
    window.ILBC_jump = jump;
    q('#ps-replay').onclick = function () { jumpTo(0); };
    cards.forEach(function (c, j) { c.el.addEventListener('click', function () { jumpTo(LEAD + j * SPAN + ZIN + .3); }); });
    addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule);
    Promise.all(loads.map(function (im) { return im.decode().catch(function () { im.dataset.error = 'true'; }); })).then(function () {
      if (!alive) return; var ld = q('#ps-loading');
      if (loads.some(function (im) { return im.dataset.error; })) ld.textContent = 'Some scene images could not load. Please reload the page.'; else ld.hidden = true;
      t0 = performance.now(); schedule();
    });
    render();
    hookCleanup = function () {
      alive = false; window.ILBC_jump = null; removeEventListener('scroll', schedule); removeEventListener('resize', schedule);
      if (occ.parentNode) occ.parentNode.removeChild(occ); document.documentElement.classList.remove('in-hook');
    };
  }

  function initPage() {
    initHook();
    observers.forEach(function (o) { o.disconnect(); }); observers = [];
    markPage(); renderJourney();
    var rev = $$('[data-reveal],.cross-box');
    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
      rev.forEach(function (e) { io.observe(e); }); observers.push(io);
    } else rev.forEach(function (e) { e.classList.add('in'); });
    var cs = $$('[data-count]');
    if ('IntersectionObserver' in window) { var co = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); co.unobserve(e.target); } }); }, { threshold: .6 }); cs.forEach(function (c) { co.observe(c); }); observers.push(co); } else cs.forEach(function (c) { c.textContent = c.getAttribute('data-count'); });
    $$('.cross-box path').forEach(function (p) { try { p.style.setProperty('--len', Math.ceil(p.getTotalLength()) + 2); } catch (e) {} });

    /* units stepper */
    var sb = $$('.step-btn');
    function pick(u, fromUser) {
      sb.forEach(function (b) { b.setAttribute('aria-selected', +b.getAttribute('data-u') === u); });
      $$('.unit-panel').forEach(function (p) { var on = +p.getAttribute('data-u') === u; p.hidden = !on; p.classList.toggle('show', on && fromUser !== 'init'); });
      if (state.units.indexOf(u) < 0) { state.units.push(u); progress(fromUser === 'init' ? null : (state.units.length === 5 ? 'All five units explored!' : 'Unit ' + u + ' explored')); }
      refreshPageUI();
    }
    sb.forEach(function (b) { b.addEventListener('click', function () { pick(+b.getAttribute('data-u'), true); }); });
    if (sb.length) { var h = /^#u(\d)$/.exec(location.hash); pick(h ? +h[1] : 1, 'init'); }
    $$('[data-next-unit]').forEach(function (b) { b.addEventListener('click', function () { pick(+b.getAttribute('data-next-unit'), true); $('.units-board').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }); });

    /* format tabs + quiz */
    var ft = $$('.fmt-tab');
    function pickFmt(f, user) {
      ft.forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-f') === f); });
      $$('.fmt-panel').forEach(function (p) { var on = p.getAttribute('data-f') === f; p.hidden = !on; p.classList.toggle('show', on); });
      if (user && !state.setting) { state.setting = true; progress('Setting picked'); }
    }
    ft.forEach(function (t) { t.addEventListener('click', function () { pickFmt(t.getAttribute('data-f'), true); }); });
    if (ft.length) pickFmt('sundays', false);
    var quiz = $('.quiz');
    if (quiz) initQuiz(quiz, pickFmt);

    /* resource toggles */
    $$('.tog').forEach(function (b) { b.addEventListener('click', function () { var m = b.nextElementSibling, o = !m.classList.contains('open'); m.classList.toggle('open', o); b.setAttribute('aria-expanded', o); b.innerHTML = o ? 'Show less' : 'Learn more'; }); });

    /* checklists */
    $$('.checks input').forEach(function (i) { i.addEventListener('change', function () { state.checks[i.getAttribute('data-k')] = i.checked; save(state); refreshPageUI(); }); });
    refreshPageUI();

    /* countdown */
    $$('[data-countdown]').forEach(function (el) { var d = Math.ceil((new Date(el.getAttribute('data-countdown') + 'T00:00:00') - new Date()) / 864e5); el.textContent = d > 0 ? d : 0; });

    /* contact form -> email app */
    var f = $('form.compose');
    if (f) f.addEventListener('submit', function (e) { e.preventDefault(); var d = new FormData(f); location.href = 'mailto:' + f.getAttribute('data-to') + '?subject=' + encodeURIComponent('I Love Being Catholic — parish enquiry') + '&body=' + encodeURIComponent('Name: ' + d.get('name') + '\nParish: ' + d.get('parish') + '\nEmail: ' + d.get('email') + '\nFormat of interest: ' + d.get('format') + '\n\n' + d.get('message')); });
    onScroll();
  }

  function initQuiz(root, pickFmt) {
    var Q = [
      ['When can your people gather most easily?', [['After Sunday Mass', 'sundays'], ['Over one weekend', 'retreat'], ['Weekday evenings', 'mission']]],
      ['What sounds most like your parish?', [['Learning that grows out of Mass and the homily', 'sundays'], ['A weekend away from routine, close to home', 'retreat'], ['An evening of hymns, music and prayer', 'mission']]],
      ['Who would lead it?', [['Our priest, with small-group hosts', 'sundays'], ['A parish formation team', 'retreat'], ['A visiting missionary', 'mission']]]
    ];
    var NAMES = { sundays: 'A parish preaching event over five Sundays', retreat: 'A parish retreat weekend', mission: 'A parish mission over five nights' };
    var i = 0, score = {};
    var box = $('.quiz-body', root);
    function render() {
      if (i >= Q.length) {
        var best = Object.keys(score).sort(function (a, b) { return score[b] - score[a]; })[0];
        box.innerHTML = '<div class="result"><span class="sticker gold" style="--rot:-2deg">Your match</span><h3 style="margin-top:14px">' + NAMES[best] + '</h3><p>A starting point for the conversation with your parish team. Every format covers the same five units.</p><div style="display:flex;gap:12px;flex-wrap:wrap"><button class="btn small" type="button" data-show="' + best + '">See this format</button><button class="btn light small" type="button" data-again>Try again</button></div></div>';
        state.setting = true; progress('Setting picked'); return;
      }
      box.innerHTML = '<div class="q-progress">' + Q.map(function (_, k) { return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div><div class="q-step">Question ' + (i + 1) + ' of ' + Q.length + '</div><h3>' + Q[i][0] + '</h3><div class="opts">' + Q[i][1].map(function (o) { return '<button class="opt" type="button" data-v="' + o[1] + '">' + o[0] + '</button>'; }).join('') + '</div>';
    }
    box.addEventListener('click', function (e) {
      var o = e.target.closest('.opt'), s = e.target.closest('[data-show]'), a = e.target.closest('[data-again]');
      if (o) { score[o.getAttribute('data-v')] = (score[o.getAttribute('data-v')] || 0) + 1; i++; render(); }
      if (s) { pickFmt(s.getAttribute('data-show'), true); $('.fmt-tabs').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }); }
      if (a) { i = 0; score = {}; render(); }
    });
    render();
  }

  /* ---------- navigation without reloads ---------- */
  var cache = {}, busy = false;
  function key(u) { return u.origin + u.pathname + u.search; }
  function fetchPage(u) { var k = key(u); if (!cache[k]) { cache[k] = fetch(k).then(function (r) { if (!r.ok) throw 0; return r.text(); }); cache[k].catch(function () { delete cache[k]; }); } return cache[k]; }
  function internal(a) { if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return false; var u = new URL(a.href, location.href); return u.origin === location.origin && location.protocol !== 'file:' && /(\.html?$|\/$)/.test(u.pathname); }
  function setActive(u) { var f = u.pathname.split('/').pop() || 'index.html'; $$('.nav a').forEach(function (a) { var g = new URL(a.href, location.href).pathname.split('/').pop() || 'index.html'; if (g === f) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
  function swap(u, push) {
    if (busy) return; busy = true; setNav(false); jpanel.classList.remove('open');
    var main = $('#main'); if (!reduce) main.classList.add('is-leaving');
    Promise.all([fetchPage(u), new Promise(function (r) { setTimeout(r, reduce ? 0 : 240); })]).then(function (r) {
      var doc = new DOMParser().parseFromString(r[0], 'text/html'), nm = doc.getElementById('main'); if (!nm) throw 0;
      document.title = doc.title; var md = doc.querySelector('meta[name=description]'), cd = $('meta[name=description]'); if (md && cd) cd.setAttribute('content', md.getAttribute('content'));
      main.innerHTML = nm.innerHTML; if (push) history.pushState({}, '', u.href); setActive(u); setNext(); setPrev(); scrollTo(0, 0); header.classList.remove('hide');
      main.classList.remove('is-leaving'); if (!reduce) { main.classList.remove('is-entering'); void main.offsetWidth; main.classList.add('is-entering'); }
      initPage(); if (u.hash && !/^#u\d$/.test(u.hash)) setTimeout(function () { var t = $(u.hash); if (t) t.scrollIntoView(); }, 80);
      main.focus({ preventScroll: true }); busy = false;
    }).catch(function () { busy = false; location.href = u.href; });
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a'); if (!internal(a)) return;
    var u = new URL(a.href, location.href), same = u.pathname === location.pathname;
    e.preventDefault();
    if (same) { setNav(false); if (u.hash) { var t = $(u.hash); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); history.pushState({}, '', u.href); } else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); setNav(false); return; }
    swap(u, true);
  });
  function pre(e) { var a = e.target.closest && e.target.closest('a'); if (internal(a)) { try { fetchPage(new URL(a.href, location.href)); } catch (x) {} } }
  document.addEventListener('mouseover', pre); document.addEventListener('touchstart', pre, { passive: true });
  addEventListener('popstate', function () { swap(new URL(location.href), false); });
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  buildJourney(); var m0 = $('#main'); if (m0) m0.setAttribute('tabindex', '-1'); initPage();

  // cookie notice: only essential storage is used; the choice is remembered
  (function () {
    var box = document.getElementById('cookie'); if (!box) return;
    var KEY = 'ilbc-cookie';
    function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
    function show() { box.hidden = false; requestAnimationFrame(function () { box.classList.add('on'); }); }
    function hide() { box.classList.remove('on'); setTimeout(function () { box.hidden = true; }, 350); }
    if (!get()) setTimeout(show, 900);
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-ck]'); if (!b) return; set(b.getAttribute('data-ck')); hide(); });
    document.addEventListener('click', function (e) { if (e.target.closest('.cookie-manage')) show(); });
  })();
  /* tap the ticker to pause or resume it */
  document.addEventListener('click', function (e) { var m = e.target.closest && e.target.closest('.marquee'); if (m) m.classList.toggle('paused'); });
})();
