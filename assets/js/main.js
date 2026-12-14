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
  if (toTop) toTop.addEventListener('click', function () { scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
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

  /* ---- Landing-page hook: parish mosaic journey (zoom from a grid of six scenes into each one) ---- */
  var hookCleanup = null;
  function initHook() {
    if (hookCleanup) { hookCleanup(); hookCleanup = null; }
    var root = document.getElementById('hook');
    if (!root || !root.classList.contains('ps')) return;
    var q = function (s) { return root.querySelector(s); };
    var scenes = [
      { key: 'pope', title: 'the Magisterium and the Deposit of Faith', short: 'Magisterium', heart: [55.2, 52.0], heartSize: 132, focus: 50, alt: 'Pope Leo teaching parishioners from beside his cathedral chair' },
      { key: 'reader', title: 'Sacred Scripture', short: 'Sacred Scripture', heart: [42.5, 42.0], heartSize: 114, focus: 40, alt: 'A lay minister reading from the ambo with the priest and congregation listening' },
      { key: 'nun', title: 'the Catechism', short: 'Catechism', heart: [49.8, 49.2], heartSize: 132, focus: 45, alt: 'A sister teaching catechism to six children' },
      { key: 'priest', title: 'the Sacraments', short: 'Sacraments', heart: [48.1, 48.7], heartSize: 120, focus: 43, alt: 'A priest elevating the host at Mass with the congregation in prayer' },
      { key: 'server', title: 'the Smells and Bells', short: 'Smells & Bells', heart: [44.1, 41.4], heartSize: 120, focus: 41, alt: 'An altar server carrying incense, followed by the crossbearer and parish procession' },
      { key: 'jesus', title: 'Jesus Christ', short: 'Jesus Christ', heart: [53.2, 43.2], heartSize: 130, focus: 49, alt: 'Jesus Christ welcoming the people gathered before him' }
    ];
    var N = scenes.length, LAST = N - 1, LEAD = 1, SPAN = 4, ZIN = 1.3, HOLD_END = 2.7, ZOUT = 1.1;
    var TOTAL = LEAD + LAST * SPAN + 3.2, IMG = 'assets/img/parish/', RATIO = 1672 / 941;
    var journey = q('#ps-journey'), heart = q('#ps-heart'), frameEl = q('.ps-frame'), heading = q('.ps-heading'), title = q('#ps-title');
    var clamp = function (v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.max(a, Math.min(b, v)); };
    var smooth = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };
    var ease = function (v) { v = clamp(v); return v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var alive = true, current = -1, queued = false, cur = null;
    var box = q('#ps-scenes'); box.innerHTML = '';
    var veil = document.createElement('div'); veil.className = 'ps-veil'; box.appendChild(veil);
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
    /* Jesus' hand sits in front of the heart: a clipped copy of his layer, above the heart */
    var occ = document.createElement('div'); occ.className = 'ps-occ'; occ.setAttribute('aria-hidden', 'true');
    var occIn = document.createElement('div'); occIn.className = 'ps-card-in';
    var hand = mkImg(IMG + 'jesus.webp', 'ps-jesus-hand-occluder'); occIn.appendChild(hand); occ.appendChild(occIn); root.appendChild(occ);

    function position() { var r = journey.getBoundingClientRect(); return clamp(-r.top / Math.max(1, journey.offsetHeight - innerHeight)) * TOTAL; }
    function jTop() { return journey.getBoundingClientRect().top + scrollY; }
    function zoomOf(p, j) {
      var b = LEAD + j * SPAN;
      var zin = smooth((p - b) / ZIN), zout = j === LAST ? 0 : smooth((p - (b + HOLD_END)) / ZOUT);
      return { z: ease(zin) * (1 - ease(zout)), hold: clamp((p - b - ZIN) / (HOLD_END - ZIN)) * (1 - zout) };
    }
    function render() {
      queued = false; if (!alive) return;
      var target = position();
      if (cur === null || reduce || Math.abs(target - cur) > 6) cur = target; else cur += (target - cur) * 0.12;
      if (Math.abs(target - cur) < 0.002) cur = target; else schedule();
      var p = cur;
      var active = Math.min(LAST, Math.max(0, Math.floor((p - LEAD + .4) / SPAN)));
      if (active !== current) {
        current = active;
        if (active === LAST) title.innerHTML = '<span class="ps-pre">Above all,</span> ' + scenes[active].title; else title.textContent = scenes[active].title;
        heading.classList.toggle('ps-above-all', active === LAST);
        title.classList.remove('ps-swap'); void title.offsetWidth; title.classList.add('ps-swap');
        cards.forEach(function (c, j) { c.el.classList.toggle('ps-next', j === active); });
      }
      var fr = frameEl.getBoundingClientRect(), W = fr.width, H = fr.height;
      title.style.fontSize = '';
      var size = parseFloat(getComputedStyle(title).fontSize);
      while (heading.offsetHeight > H * .25 && size > 23) { size -= 1; title.style.fontSize = size + 'px'; }
      var portrait = W < 700 && H > W;
      /* full-frame composition (same framing as before) */
      var fgTop = Math.ceil(H * (portrait ? .23 : .20)), planeH = Math.max(1, H - fgTop);
      var rW = Math.max(W, planeH * RATIO), rH = rW / RATIO;
      var left = function (j) { return portrait ? W / 2 - scenes[j].focus / 100 * rW : (W - rW) / 2; };
      /* overview grid below the heading */
      var cols = portrait ? 2 : 3, rows = Math.ceil(N / cols), gap = portrait ? 8 : 14, pad = portrait ? 10 : Math.max(18, W * .03);
      var gTop = Math.min(H * .42, heading.offsetTop + heading.offsetHeight + (portrait ? 6 : 10));
      var tw = (W - pad * 2 - gap * (cols - 1)) / cols, th = (H - gTop - pad - gap * (rows - 1)) / rows;
      var maxZ = 0, hs = [];
      cards.forEach(function (c, j) {
        var zs = zoomOf(p, j), z = zs.z, e = z; if (z > maxZ) maxZ = z;
        var tx0 = pad + (j % cols) * (tw + gap), ty0 = gTop + Math.floor(j / cols) * (th + gap);
        /* gentle float in the grid */
        var fl = reduce ? 0 : Math.sin(p * 1.6 + j * 1.3) * 4 * (1 - z);
        var x = lerp(tx0, 0, e), y = lerp(ty0 + fl, 0, e), w = lerp(tw, W, e), h = lerp(th, H, e);
        var hx = left(j) + scenes[j].heart[0] / 100 * rW, hy = fgTop + scenes[j].heart[1] / 100 * rH;
        var s = Math.max(w / W, h / H) * (1 + (reduce ? 0 : .05 * smooth(zs.hold)));
        var fx = hx, fy = hy - H * .08;
        var ox = clamp(w / 2 - fx * s, w - W * s, 0), oy = clamp(h / 2 - fy * s, h - H * s, 0);
        var ce = c.el.style;
        ce.transform = 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px)'; ce.width = w.toFixed(2) + 'px'; ce.height = h.toFixed(2) + 'px';
        ce.zIndex = z > .001 ? 20 : 1; ce.borderRadius = (portrait ? 10 : 16) * (1 - z) + 'px';
        var dim = maxZ > 0 && z < .001 ? 1 : 0;
        c.inner.style.transform = 'translate(' + ox.toFixed(2) + 'px,' + oy.toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
        c.inner.style.width = W + 'px'; c.inner.style.height = H + 'px';
        var fg = c.fg.style; fg.width = rW + 'px'; fg.height = rH + 'px'; fg.left = left(j) + 'px'; fg.top = fgTop + 'px';
        c.cap.style.opacity = clamp(1 - z * 4);
        c.el.setAttribute('aria-hidden', j === active ? 'false' : 'true');
        hs.push({ x: fr.left + x + ox + hx * s, y: fr.top + y + oy + hy * s, size: scenes[j].heartSize * rW / 1672 * s, rect: [x, y, w, h], ox: ox, oy: oy, s: s });
      });
      veil.style.opacity = (1 - maxZ).toFixed(3);
      /* one heart travels: from the kicker, then from scene to scene */
      var hx, hy, hsz, pulse = 0;
      if (p < LEAD + ZIN) {
        var r = q('#ps-heart-start').getBoundingClientRect(), u = ease(p / (LEAD + ZIN));
        hx = lerp(r.left + r.width / 2, hs[0].x, u); hy = lerp(r.top + r.height * .65, hs[0].y, u); hsz = lerp(r.width * 1.8, hs[0].size, u); pulse = Math.sin(u * Math.PI);
      } else {
        var from = Math.min(LAST, Math.floor((p - LEAD) / SPAN)), t = 0;
        if (from < LAST) { var st = LEAD + from * SPAN + HOLD_END; t = ease((p - st) / (SPAN - HOLD_END + ZIN)); }
        var a = hs[from], b = hs[Math.min(LAST, from + 1)];
        hx = lerp(a.x, b.x, t); hy = lerp(a.y, b.y, t) - Math.sin(t * Math.PI) * H * .06; hsz = lerp(a.size, b.size, t); pulse = Math.sin(t * Math.PI);
      }
      heart.style.left = hx + 'px'; heart.style.top = hy + 'px'; heart.style.setProperty('--heart-size', Math.max(18, hsz) + 'px');
      heart.style.scale = String(1 + pulse * .25);
      var jr = journey.getBoundingClientRect(), on = jr.bottom > innerHeight * .5 && jr.top < innerHeight;
      heart.style.opacity = on ? 1 : 0;
      /* hand copy for Jesus */
      var J = hs[LAST];
      occ.style.left = (fr.left + J.rect[0]) + 'px'; occ.style.top = (fr.top + J.rect[1]) + 'px'; occ.style.width = J.rect[2] + 'px'; occ.style.height = J.rect[3] + 'px';
      occ.style.borderRadius = cards[LAST].el.style.borderRadius; occ.style.zIndex = 26;
      occIn.style.width = W + 'px'; occIn.style.height = H + 'px'; occIn.style.transform = cards[LAST].inner.style.transform;
      hand.style.width = rW + 'px'; hand.style.height = rH + 'px'; hand.style.left = left(LAST) + 'px'; hand.style.top = fgTop + 'px';
      occ.style.visibility = on && zoomOf(p, LAST).z > .02 ? '' : 'hidden';
      document.documentElement.classList.toggle('in-hook', jr.top <= 1 && jr.bottom >= innerHeight - 1);
    }
    function schedule() { if (!queued) { queued = true; requestAnimationFrame(render); } }
    function go(pp) { scrollTo({ top: jTop() + clamp(pp / TOTAL) * (journey.offsetHeight - innerHeight), behavior: reduce ? 'auto' : 'smooth' }); }
    q('#ps-replay').onclick = function () { go(0); };
    cards.forEach(function (c, j) { c.el.addEventListener('click', function () { go(LEAD + j * SPAN + ZIN + .4); }); });
    addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule);
    Promise.all(loads.map(function (im) { return im.decode().catch(function () { im.dataset.error = 'true'; }); })).then(function () {
      if (!alive) return; var ld = q('#ps-loading');
      if (loads.some(function (im) { return im.dataset.error; })) ld.textContent = 'Some scene images could not load. Please reload the page.'; else ld.hidden = true;
      schedule();
    });
    render();
    hookCleanup = function () {
      alive = false; removeEventListener('scroll', schedule); removeEventListener('resize', schedule);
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
