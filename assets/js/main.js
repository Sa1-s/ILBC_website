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

  /* ---- Landing-page hook: parish scroll journey (one Sacred Heart through six scenes) ---- */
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
      { key: 'jesus', title: 'Jesus Christ', short: 'Above all · Jesus Christ', heart: [53.2, 43.2], heartSize: 130, focus: 49, alt: 'Jesus Christ welcoming the people gathered before him' }
    ];
    var LAST = scenes.length - 1, TOTAL = scenes.length * 3, IMG = 'assets/img/parish/';
    var journey = q('#ps-journey'), heart = q('#ps-heart'), frameEl = q('.ps-frame'), heading = q('.ps-heading'), title = q('#ps-title');
    var clamp = function (v, a, b) { a = a == null ? 0 : a; b = b == null ? 1 : b; return Math.max(a, Math.min(b, v)); };
    var smooth = function (v) { v = clamp(v); return v * v * (3 - 2 * v); };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var alive = true, current = -1, queued = false, playing = false, raf = 0, last = 0;
    var sceneBox = q('#ps-scenes'), chapters = q('#ps-chapters');
    sceneBox.innerHTML = ''; chapters.innerHTML = '';
    var images = scenes.map(function (sc, i) {
      var im = new Image(); im.className = 'ps-scene'; im.src = IMG + sc.key + '.webp'; im.alt = sc.alt; im.decoding = 'async'; sceneBox.appendChild(im);
      var b = document.createElement('button'); b.type = 'button'; b.textContent = sc.short; b.onclick = function () { stop(); go(i * 3 + .55); }; chapters.appendChild(b);
      return im;
    });
    var hand = new Image(); hand.src = IMG + 'jesus.webp'; hand.className = 'ps-jesus-hand-occluder'; hand.alt = ''; hand.setAttribute('aria-hidden', 'true'); root.appendChild(hand);
    function position() { var r = journey.getBoundingClientRect(); return clamp(-r.top / Math.max(1, journey.offsetHeight - innerHeight)) * TOTAL; }
    function jTop() { return journey.getBoundingClientRect().top + scrollY; }
    function sceneState(p, j) {
      var enter = j === 0 ? 1 : smooth((p - (j * 3 - .9)) / 1.2);
      var exit = j === LAST ? 0 : smooth((p - ((j + 1) * 3 - .9)) / 1.2);
      return { opacity: enter * (1 - exit), y: reduce ? 0 : (1 - enter) * 16 - exit * 16 };
    }
    function render() {
      queued = false; if (!alive) return;
      var p = position();
      var active = Math.min(LAST, Math.max(0, Math.floor((p + .3) / 3)));
      var states = images.map(function (im, j) { var st = sceneState(p, j); im.style.opacity = st.opacity; im.setAttribute('aria-hidden', j !== active ? 'true' : 'false'); return st; });
      if (active !== current) {
        current = active; title.textContent = scenes[active].title;
        heading.classList.toggle('ps-above-all', active === LAST); q('#ps-above-all').hidden = active !== LAST;
        q('#ps-count').textContent = '0' + (active + 1) + ' / 06';
        Array.prototype.forEach.call(chapters.children, function (b, j) { if (j === active) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      }
      var box = frameEl.getBoundingClientRect(), ratio = 1672 / 941;
      title.style.fontSize = '';
      var size = parseFloat(getComputedStyle(title).fontSize);
      while (heading.offsetHeight > box.height * .25 && size > 23) { size -= 1; title.style.fontSize = size + 'px'; }
      var portrait = box.width < 600 && box.height > box.width;
      var fgTop = Math.ceil(box.height * (portrait ? .23 : .20));
      frameEl.style.setProperty('--foreground-top', fgTop + 'px');
      var planeH = Math.max(1, box.height - fgTop);
      var rW = Math.max(box.width, planeH * ratio), rH = rW / ratio;
      var left = function (j) { return portrait ? box.width / 2 - scenes[j].focus / 100 * rW : (box.width - rW) / 2; };
      images.forEach(function (im, j) { im.style.width = rW + 'px'; im.style.height = rH + 'px'; im.style.left = left(j) + 'px'; im.style.top = '0px'; im.style.transform = 'translateY(' + (states[j].y / 100 * planeH) + 'px)'; });
      var anchor = function (j) { return { x: box.left + scenes[j].heart[0] / 100 * rW + left(j), y: box.top + scenes[j].heart[1] / 100 * rH + fgTop + states[j].y / 100 * planeH }; };
      var from = Math.min(LAST, Math.floor(p / 3)), t = 0;
      for (var j = 0; j < LAST; j++) { var s0 = (j + 1) * 3 - .9; if (p >= s0 && p <= s0 + 1.2) { from = j; t = smooth((p - s0) / 1.2); break; } }
      var to = Math.min(LAST, from + 1), a = anchor(from), b = anchor(to);
      var x = lerp(a.x, b.x, t), y = lerp(a.y, b.y, t);
      var hs = lerp(scenes[from].heartSize, scenes[to].heartSize, t) * rW / 1672;
      if (p < 1.05) {
        var r = q('#ps-heart-start').getBoundingClientRect(), o = { x: r.left + r.width / 2, y: r.top + r.height * .65, size: r.width * 1.8 }, tg = anchor(0), u = smooth(p / 1.05);
        x = lerp(o.x, tg.x, u); y = lerp(o.y, tg.y, u); hs = lerp(o.size, scenes[0].heartSize * rW / 1672, u);
      }
      hand.style.width = rW + 'px'; hand.style.height = rH + 'px'; hand.style.left = (box.left + left(LAST)) + 'px'; hand.style.top = (box.top + fgTop + states[LAST].y / 100 * planeH) + 'px'; hand.style.opacity = states[LAST].opacity;
      /* the travelling heart only shows while the journey is on screen */
      var jr = journey.getBoundingClientRect(), on = jr.bottom > innerHeight * .5 && jr.top < innerHeight;
      heart.style.left = x + 'px'; heart.style.top = y + 'px'; heart.style.setProperty('--heart-size', hs + 'px');
      heart.style.opacity = on ? 1 : 0; hand.style.visibility = on ? '' : 'hidden';
      heart.style.scale = String(1 + Math.sin(t * Math.PI) * .08);
      q('#ps-progress').style.width = (p / TOTAL * 100) + '%';
      var label = p < 1.05 ? 'Follow the heart into our parish' : (t > 0 && t < 1 ? 'One heart, carried into the next scene.' : 'One heart. A living faith.');
      var st = q('#ps-status'); if (st.textContent !== label) st.textContent = label;
      document.documentElement.classList.toggle('in-hook', jr.top <= 1 && jr.bottom >= innerHeight - 1);
    }
    function schedule() { if (!queued) { queued = true; requestAnimationFrame(render); } }
    function go(p) { scrollTo({ top: jTop() + clamp(p / TOTAL) * (journey.offsetHeight - innerHeight), behavior: reduce ? 'auto' : 'smooth' }); }
    function stop() { playing = false; cancelAnimationFrame(raf); var b = q('#ps-play'); b.textContent = 'Play preview'; b.setAttribute('aria-pressed', 'false'); }
    function tick(now) {
      if (!playing || !alive) return; if (!last) last = now;
      var dt = Math.min(now - last, 60); last = now; var p = position() + dt / 4200;
      if (p >= TOTAL) { scrollTo({ top: q('#ps-after').getBoundingClientRect().top + scrollY, behavior: reduce ? 'auto' : 'smooth' }); stop(); return; }
      scrollTo({ top: jTop() + p / TOTAL * (journey.offsetHeight - innerHeight), behavior: 'auto' }); raf = requestAnimationFrame(tick);
    }
    q('#ps-play').onclick = function () { if (playing) { stop(); return; } if (position() > TOTAL - .1) go(0); playing = true; last = 0; this.textContent = 'Pause preview'; this.setAttribute('aria-pressed', 'true'); raf = requestAnimationFrame(tick); };
    var stops = []; scenes.forEach(function (_, i) { stops.push(i * 3 + .55, i * 3 + 1.65, i * 3 + 2.65); });
    q('#ps-next').onclick = function () { stop(); var pos = position(), tgt = stops.filter(function (s) { return s > pos + .12; })[0]; if (tgt === undefined) scrollTo({ top: q('#ps-after').getBoundingClientRect().top + scrollY, behavior: 'smooth' }); else go(tgt); };
    q('#ps-previous').onclick = function () { stop(); var pos = position(), tgt = stops.filter(function (s) { return s < pos - .12; }).pop(); go(tgt === undefined ? 0 : tgt); };
    q('#ps-replay').onclick = function () { stop(); go(0); };
    function onUser() { if (playing) stop(); }
    addEventListener('scroll', schedule, { passive: true }); addEventListener('resize', schedule);
    ['wheel', 'touchstart', 'keydown'].forEach(function (ty) { addEventListener(ty, onUser, { passive: true }); });
    Promise.all(images.map(function (im) { return im.decode().catch(function () { im.dataset.error = 'true'; }); })).then(function () {
      if (!alive) return; var ld = q('#ps-loading');
      if (images.some(function (im) { return im.dataset.error; })) ld.textContent = 'Some scene images could not load. Please reload the page.'; else ld.hidden = true;
      render();
    });
    render();
    hookCleanup = function () {
      alive = false; stop(); removeEventListener('scroll', schedule); removeEventListener('resize', schedule);
      ['wheel', 'touchstart', 'keydown'].forEach(function (ty) { removeEventListener(ty, onUser); });
      if (hand.parentNode) hand.parentNode.removeChild(hand); document.documentElement.classList.remove('in-hook');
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
