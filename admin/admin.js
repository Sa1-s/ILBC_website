/* I Love Being Catholic — admin panel.
   A static admin for a static site:
   - Every text block and image on the site carries a data-k / data-img key (added at build time).
   - Edits are kept as a draft in this browser until you press Publish.
   - Publish writes content/content.json, any uploaded images, and the updated pages to the
     GitHub repository in ONE commit, using the editor's own GitHub token. GitHub Pages then
     redeploys the site (usually within a minute or two).
   - With HELPER set, sign-in is checked by the publish helper on Google Cloud, which holds the
     GitHub token and makes the commit; editors never see a token. Without it, each editor adds
     their own GitHub token in Settings. */
(function () {
  'use strict';

  var REPO = 'Sa1-s/ILBC_website', BRANCH = 'main';
  var CONTENT_PATH = 'content/content.json', MANIFEST_PATH = 'assets/img/manifest.json', UPLOAD_DIR = 'assets/img/uploads/';
  var CRED_HASH = 'c1a9787e3fb4c58d62d22891480cf4c6bd731cc79625007f88a30e666b8ae474'; /* sha256(lowercase email + '|' + password) */
  var K_SESSION = 'ilbc-admin-session', K_TOKEN = 'ilbc-gh-token', K_DRAFT = 'ilbc-admin-draft', K_HSESS = 'ilbc-helper-session';
  /* Publish helper (Google Cloud). When set, sign-in and publishing go through it and nobody needs a GitHub token.
     Leave empty to use the per-editor token in Settings instead. */
  var HELPER = 'https://ilbc-publish-1060340763791.asia-south1.run.app';
  var PAGES = [
    { f: 'index.html', name: 'Home' }, { f: 'invitation.html', name: 'Welcome' }, { f: 'settings.html', name: 'Formats' },
    { f: 'units.html', name: 'Lessons' }, { f: 'resources.html', name: 'Library' }, { f: 'beginning.html', name: 'Pathway' },
    { f: 'get-started.html', name: 'Get started' }
  ];
  var RICH_TAGS = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, A: 1, BR: 1, SPAN: 1, SMALL: 1, SUP: 1, SUB: 1, MARK: 1 };

  /* ---------------- helpers ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function store(k, v, sess) { var S = sess ? sessionStorage : localStorage; try { if (v === undefined) return S.getItem(k); if (v === null) S.removeItem(k); else S.setItem(k, v); } catch (e) { return null; } }
  function textOf(html) { var d = document.createElement('div'); d.innerHTML = html; return (d.textContent || '').replace(/\s+/g, ' ').trim(); }
  function clip(s, n) { s = s || ''; return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function fmtBytes(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB'; }
  function ago(d) { var s = (Date.now() - new Date(d)) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return Math.floor(s / 86400) + ' d ago'; }
  function toast(msg, kind) { var t = $('#toast'); t.textContent = msg; t.className = 'toast show ' + (kind || ''); clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = 'toast'; }, 3600); }
  async function sha256(s) { var b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return Array.from(new Uint8Array(b)).map(function (x) { return x.toString(16).padStart(2, '0'); }).join(''); }
  function pageName(f) { var p = PAGES.find(function (x) { return x.f === f; }); return p ? p.name : f; }
  function siteUrl(path) { return '../' + path; }

  /* ---------------- state ---------------- */
  var published = { version: 1, text: {}, img: {}, alt: {}, meta: {}, orig: {} };
  var draft = loadDraft();
  var site = { pages: {}, loaded: false };     /* f -> {doc, fields:[{k,mode,html,shared,label}], images:[{k,src,alt,shared}], title, desc} */
  var manifest = [];

  function blankDraft() { return { text: {}, img: {}, alt: {}, meta: {}, uploads: {}, orig: {} }; }
  function loadDraft() { try { var d = JSON.parse(store(K_DRAFT) || 'null'); if (d && d.text) return Object.assign(blankDraft(), d); } catch (e) {} return blankDraft(); }
  function saveDraft() { try { store(K_DRAFT, JSON.stringify(draft)); } catch (e) { toast('This browser could not save the draft (image too large?). Publish soon.', 'bad'); } refreshPending(); }
  function pendingCount() { return Object.keys(draft.text).length + Object.keys(draft.img).length + Object.keys(draft.alt).length + Object.keys(draft.meta).length; }
  function refreshPending() {
    var n = pendingCount(), pill = $('#pendingPill');
    pill.hidden = !n; pill.textContent = n + ' unpublished change' + (n === 1 ? '' : 's');
    $('#publishBtn').disabled = !n; $('#discardBtn').hidden = !n;
  }
  function curText(k, fallback) { if (k in draft.text) return draft.text[k]; return fallback; }
  function curImg(k, fallback) { if (k in draft.img) return draft.img[k]; if (k in published.img) return published.img[k]; return fallback; }
  function curAlt(k, fallback) { if (k in draft.alt) return draft.alt[k]; if (k in published.alt) return published.alt[k]; return fallback; }
  function previewSrc(src) { return draft.uploads[src] ? draft.uploads[src].data : src; }

  /* ---------------- sanitising rich text ---------------- */
  function sanitize(html) {
    var box = document.createElement('div'); box.innerHTML = html;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) return;
        if (c.nodeType !== 1) { c.remove(); return; }
        walk(c);
        var tag = c.tagName;
        if (tag === 'DIV' || tag === 'P') { var frag = document.createDocumentFragment(); while (c.firstChild) frag.appendChild(c.firstChild); if (c.previousSibling) node.insertBefore(document.createElement('br'), c); node.replaceChild(frag, c); return; }
        if (!RICH_TAGS[tag]) { while (c.firstChild) node.insertBefore(c.firstChild, c); c.remove(); return; }
        Array.prototype.slice.call(c.attributes).forEach(function (a) {
          if (tag === 'A' && a.name === 'href' && /^(https?:|mailto:|tel:|#|[a-z0-9._\-\/]+(\.html)?(#.*)?$)/i.test(a.value.trim())) return;
          if (tag === 'A' && (a.name === 'target' || a.name === 'rel')) return;
          c.removeAttribute(a.name);
        });
        if (tag === 'SPAN' && !c.attributes.length) { while (c.firstChild) node.insertBefore(c.firstChild, c); c.remove(); }
      });
    })(box);
    return box.innerHTML.replace(/(<br>\s*)+$/, '').trim();
  }

  /* ---------------- applying content to a page document ---------------- */
  function setPlain(el, value) {
    var texts = Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); });
    if (!texts.length) { el.insertBefore(document.createTextNode(value), el.firstChild); return; }
    var t0 = texts[0].nodeValue, lead = /^\s/.test(t0) ? ' ' : '', trail = /\s$/.test(t0) ? ' ' : '';
    texts[0].nodeValue = lead + value + trail; texts.slice(1).forEach(function (n) { n.nodeValue = ''; });
  }
  function getPlain(el) { return Array.prototype.filter.call(el.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.nodeValue; }).join('').replace(/\s+/g, ' ').trim(); }
  function applyText(el, value) { if ((el.getAttribute('data-km') || 'rich') === 'rich') el.innerHTML = value; else setPlain(el, value); }
  function applyImg(el, src, forPreview) {
    var s = forPreview ? previewSrc(src) : src;
    if (el.tagName === 'IMG') { el.setAttribute('src', s); el.removeAttribute('srcset'); }
    else el.style.backgroundImage = 'url("' + s + '")';
  }
  /* layer: which edits to apply (published+draft for publishing, draft only for preview of fresh pages) */
  function applyAll(doc, f, layer, forPreview) {
    var n = 0;
    $$('[data-k]', doc).forEach(function (el) {
      var k = el.getAttribute('data-k'); if (!(k in layer.text)) return;
      var before = el.innerHTML; applyText(el, layer.text[k]); if (el.innerHTML !== before) n++;
    });
    $$('[data-img]', doc).forEach(function (el) {
      var k = el.getAttribute('data-img'), before = el.outerHTML;
      if (k in layer.img) applyImg(el, layer.img[k], forPreview);
      if (k in layer.alt && el.tagName === 'IMG') el.setAttribute('alt', layer.alt[k]);
      if (el.outerHTML !== before) n++;
    });
    var m = layer.meta[f];
    if (m) {
      if (m.title != null && doc.title !== m.title) { doc.title = m.title; n++; }
      var d = doc.querySelector('meta[name="description"]'); if (d && m.description != null && d.getAttribute('content') !== m.description) { d.setAttribute('content', m.description); n++; }
    }
    return n;
  }

  /* ---------------- reading the live site ---------------- */
  function labelFor(el) {
    var t = el.tagName.toLowerCase(), c = el.className && typeof el.className === 'string' ? el.className : '';
    if (/^h[1-6]$/.test(t)) return 'Heading';
    if (c.indexOf('eyebrow') > -1) return 'Section label';
    if (c.indexOf('sticker') > -1) return 'Tag';
    if (c.indexOf('btn') > -1) return 'Button';
    if (t === 'a') return el.closest('.nav') ? 'Menu link' : el.closest('footer') ? 'Footer link' : 'Link';
    if (t === 'li') return 'List item';
    if (t === 'button') return 'Button / tab';
    if (t === 'label') return 'Form label';
    if (t === 'blockquote') return 'Quote';
    if (t === 'p') return 'Paragraph';
    return 'Text';
  }
  function readDoc(f, doc) {
    var seen = {}, fields = [], images = [];
    $$('[data-k]', doc).forEach(function (el) {
      var k = el.getAttribute('data-k'); if (seen[k]) return; seen[k] = 1;
      var mode = el.getAttribute('data-km') || 'rich';
      fields.push({ k: k, mode: mode, html: mode === 'rich' ? el.innerHTML.trim() : getPlain(el), shared: !!el.closest('header, footer'), label: labelFor(el) });
    });
    var iseen = {};
    $$('[data-img]', doc).forEach(function (el) {
      var k = el.getAttribute('data-img'); if (iseen[k]) return; iseen[k] = 1;
      var src = el.tagName === 'IMG' ? el.getAttribute('src') : ((/url\(["']?([^"')]+)/.exec(el.getAttribute('style') || '') || [])[1] || '');
      images.push({ k: k, src: src, alt: el.getAttribute('alt') || el.getAttribute('aria-label') || '', shared: k.charAt(0) === '*', isImg: el.tagName === 'IMG' });
    });
    var d = doc.querySelector('meta[name="description"]');
    return { fields: fields, images: images, title: doc.title, desc: d ? d.getAttribute('content') : '' };
  }
  async function loadSite(force) {
    if (site.loaded && !force) return;
    var bust = '?t=' + Date.now();
    var results = await Promise.all(PAGES.map(function (p) { return fetch(siteUrl(p.f) + bust).then(function (r) { return r.text(); }).catch(function () { return ''; }); }));
    results.forEach(function (html, i) { var doc = new DOMParser().parseFromString(html, 'text/html'); site.pages[PAGES[i].f] = readDoc(PAGES[i].f, doc); });
    try { published = Object.assign({ version: 1, text: {}, img: {}, alt: {}, meta: {}, orig: {} }, await (await fetch(siteUrl(CONTENT_PATH) + bust)).json()); } catch (e) {}
    try { manifest = ((await (await fetch(siteUrl(MANIFEST_PATH) + bust)).json()).images) || []; } catch (e) { manifest = []; }
    site.loaded = true;
  }

  /* ---------------- GitHub ---------------- */
  function token() { return HELPER ? (store(K_HSESS, undefined, true) || '') : (store(K_TOKEN) || ''); }
  async function gh(path, opts) {
    opts = opts || {};
    var headers = Object.assign({ Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }, opts.headers || {});
    var r;
    if (HELPER) {
      r = await fetch(HELPER + '/gh', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-ILBC-Session': token() }, body: JSON.stringify({ path: path, method: opts.method || 'GET', body: opts.body, accept: headers.Accept }) });
      if (r.status === 401) { store(K_SESSION, null, true); store(K_HSESS, null, true); toast('Your session ended. Please sign in again — your draft is kept.', 'bad'); setTimeout(function () { location.reload(); }, 1800); }
    } else {
      if (token()) headers.Authorization = 'Bearer ' + token();
      r = await fetch('https://api.github.com' + path, { method: opts.method || 'GET', headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    }
    if (!r.ok) { var msg = r.status + ''; try { msg += ' ' + (await r.json()).message; } catch (e) {} var err = new Error(msg); err.status = r.status; throw err; }
    return opts.raw ? r.text() : r.json();
  }
  async function ghFile(path) { return gh('/repos/' + REPO + '/contents/' + path + '?ref=' + BRANCH, { headers: { Accept: 'application/vnd.github.raw' }, raw: true }); }
  function b64utf8(s) { return btoa(unescape(encodeURIComponent(s))); }

  async function publish() {
    if (!token()) { if (HELPER) { toast('Please sign in again before publishing.', 'bad'); return; } toast('Add your GitHub token in Settings before publishing.', 'bad'); location.hash = '#settings'; return; }
    var btn = $('#publishBtn'); btn.disabled = true; btn.textContent = 'Publishing…';
    try {
      /* 1. merge the draft onto what is published now (fetched fresh from GitHub) */
      var live = published;
      try { live = Object.assign({ version: 1, text: {}, img: {}, alt: {}, meta: {}, orig: {} }, JSON.parse(await ghFile(CONTENT_PATH))); } catch (e) { if (e.status && e.status !== 404) throw e; }
      var merged = JSON.parse(JSON.stringify(live));
      ['text', 'img', 'alt', 'orig'].forEach(function (s) { merged[s] = merged[s] || {}; Object.keys(draft[s] || {}).forEach(function (k) { if (s === 'orig' && k in merged.orig) return; merged[s][k] = draft[s][k]; }); });
      Object.keys(draft.meta).forEach(function (f) { merged.meta[f] = Object.assign({}, merged.meta[f] || {}, draft.meta[f]); });
      merged.updated = new Date().toISOString();

      /* 2. rewrite each page from its current source on GitHub */
      var files = [];
      for (var i = 0; i < PAGES.length; i++) {
        var f = PAGES[i].f, src = await ghFile(f);
        var doc = new DOMParser().parseFromString(src, 'text/html');
        if (applyAll(doc, f, merged, false)) files.push({ path: f, content: '<!DOCTYPE html>\n' + doc.documentElement.outerHTML });
      }
      /* 3. uploaded images that are actually used */
      var used = {}; Object.keys(merged.img).forEach(function (k) { used[merged.img[k]] = 1; });
      var newImgs = Object.keys(draft.uploads).filter(function (p) { return used[p]; });
      newImgs.forEach(function (p) { files.push({ path: p, b64: draft.uploads[p].data.split(',')[1] }); });
      if (newImgs.length) {
        var man = manifest.slice(); newImgs.forEach(function (p) { if (!man.some(function (m) { return m.src === p; })) man.push({ src: p, bytes: draft.uploads[p].bytes }); });
        man.sort(function (a, b) { return a.src < b.src ? -1 : 1; });
        files.push({ path: MANIFEST_PATH, content: JSON.stringify({ images: man }, null, 1) });
      }
      files.push({ path: CONTENT_PATH, content: JSON.stringify(merged, null, 1) });

      /* 4. one commit via the Git Data API */
      var ref = await gh('/repos/' + REPO + '/git/ref/heads/' + BRANCH);
      var head = await gh('/repos/' + REPO + '/git/commits/' + ref.object.sha);
      var tree = [];
      for (var j = 0; j < files.length; j++) {
        var fl = files[j];
        var blob = await gh('/repos/' + REPO + '/git/blobs', { method: 'POST', body: { content: fl.b64 || b64utf8(fl.content), encoding: 'base64' } });
        tree.push({ path: fl.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
      var newTree = await gh('/repos/' + REPO + '/git/trees', { method: 'POST', body: { base_tree: head.tree.sha, tree: tree } });
      var n = pendingCount();
      var commit = await gh('/repos/' + REPO + '/git/commits', { method: 'POST', body: { message: 'Admin: update site content (' + n + ' change' + (n === 1 ? '' : 's') + ')', tree: newTree.sha, parents: [head.sha] } });
      await gh('/repos/' + REPO + '/git/refs/heads/' + BRANCH, { method: 'PATCH', body: { sha: commit.sha } });

      published = merged; newImgs.forEach(function (p) { manifest.push({ src: p, bytes: draft.uploads[p].bytes }); });
      draft = blankDraft(); saveDraft();
      toast('Published. The live site updates in a minute or two.', 'ok');
      render();
    } catch (e) {
      console.error(e);
      toast(e.status === 401 || e.status === 403 || e.status === 404 ? 'GitHub refused the change — check your token in Settings (' + e.message + ').' : 'Publish failed: ' + e.message, 'bad');
    } finally { btn.textContent = 'Publish'; refreshPending(); }
  }

  /* ---------------- uploads ---------------- */
  function readImage(file) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type)) return rej(new Error('Please choose an image file.'));
      var fr = new FileReader();
      fr.onload = function () {
        if (/svg/.test(file.type)) return res({ data: fr.result, ext: 'svg' });
        var im = new Image();
        im.onload = function () {
          var max = 2000, w = im.naturalWidth, h = im.naturalHeight, s = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
          var png = /png|gif|webp/.test(file.type);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          res({ data: c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.86), ext: png ? 'png' : 'jpg' });
        };
        im.onerror = function () { rej(new Error('That image could not be read.')); };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  async function addUpload(file) {
    var r = await readImage(file);
    var base = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'image';
    var path = UPLOAD_DIR + base + '-' + Date.now().toString(36) + '.' + r.ext;
    draft.uploads[path] = { data: r.data, bytes: Math.round(r.data.length * 0.75) };
    saveDraft(); return path;
  }

  /* ---------------- media picker ---------------- */
  function allMedia() {
    var list = Object.keys(draft.uploads).map(function (p) { return { src: p, bytes: draft.uploads[p].bytes, isNew: true }; });
    return list.concat(manifest.filter(function (m) { return !draft.uploads[m.src]; }));
  }
  function mediaTile(m) {
    return '<button type="button" class="mi' + (m.isNew ? ' new' : '') + '" data-src="' + esc(m.src) + '"><div class="ph"><img loading="lazy" src="' + esc(m.isNew ? draft.uploads[m.src].data : siteUrl(m.src)) + '" alt=""></div><div class="cap">' + esc(m.src.split('/').pop()) + '<small>' + (m.isNew ? 'New — publish to save' : fmtBytes(m.bytes || 0)) + '</small></div></button>';
  }
  function pickMedia() {
    return new Promise(function (resolve) {
      var dlg = $('#mediaDlg'), grid = $('#dlgGrid'), filt = $('#mediaFilter'), up = $('#dlgUpload');
      function draw() { var q = filt.value.toLowerCase(); grid.innerHTML = allMedia().filter(function (m) { return m.src.toLowerCase().indexOf(q) > -1; }).map(mediaTile).join('') || '<p class="empty">No images found.</p>'; }
      function done(v) { dlg.close(); cleanup(); resolve(v); }
      function onGrid(e) { var b = e.target.closest('.mi'); if (b) done(b.getAttribute('data-src')); }
      async function onUp() { if (!up.files[0]) return; try { var p = await addUpload(up.files[0]); up.value = ''; done(p); } catch (e) { toast(e.message, 'bad'); } }
      function onClose() { cleanup(); resolve(null); }
      function cleanup() { grid.removeEventListener('click', onGrid); filt.removeEventListener('input', draw); up.removeEventListener('change', onUp); dlg.removeEventListener('close', onClose); }
      grid.addEventListener('click', onGrid); filt.addEventListener('input', draw); up.addEventListener('change', onUp); dlg.addEventListener('close', onClose);
      filt.value = ''; draw(); dlg.showModal();
    });
  }

  /* ---------------- views ---------------- */
  var view = $('#view');
  function setNav(name) { $$('.side-nav a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-view') === name); }); $('#app').classList.remove('nav-open'); }
  function crumb(t) { $('#crumb').innerHTML = 'I Love Being Catholic <span>›</span> <b>' + esc(t) + '</b>'; }

  async function render() {
    var h = (location.hash || '#dashboard').slice(1), parts = h.split('/');
    var name = parts[0] || 'dashboard';
    if (name === 'edit') { setNav('pages'); return viewEditor(parts[1] || 'index.html'); }
    setNav(name);
    view.innerHTML = '<p class="hint">Loading…</p>';
    await loadSite();
    ({ dashboard: viewDashboard, pages: viewPages, media: viewMedia, activity: viewActivity, settings: viewSettings, search: viewSearch }[name] || viewDashboard)();
  }

  function counts() {
    var keys = {}, imgs = {};
    PAGES.forEach(function (p) { var pg = site.pages[p.f]; if (!pg) return; pg.fields.forEach(function (x) { keys[x.k] = 1; }); pg.images.forEach(function (x) { imgs[x.k] = 1; }); });
    return { text: Object.keys(keys).length, imgs: Object.keys(imgs).length };
  }
  function editsOn(f) {
    var pg = site.pages[f]; if (!pg) return 0; var n = 0;
    pg.fields.forEach(function (x) { if (x.k in published.text || x.k in draft.text) n++; });
    pg.images.forEach(function (x) { if (x.k in published.img || x.k in draft.img) n++; });
    return n;
  }

  async function recentCommits(n) {
    try { var c = await gh('/repos/' + REPO + '/commits?sha=' + BRANCH + '&per_page=' + n); return c; } catch (e) { return null; }
  }
  function actRows(c) {
    if (!c) return '<p class="empty">Activity could not be loaded (GitHub may be rate-limiting — add a token in Settings).</p>';
    if (!c.length) return '<p class="empty">No activity yet.</p>';
    return '<div class="act">' + c.map(function (x) {
      return '<div class="row"><span class="dot"></span><div><b>' + esc(x.commit.message.split('\n')[0]) + '</b><small>' + esc(x.commit.author.name) + '</small></div><small>' + ago(x.commit.author.date) + '</small></div>';
    }).join('') + '</div>';
  }

  function viewDashboard() {
    crumb('Dashboard');
    var c = counts(), n = pendingCount();
    var maxE = Math.max.apply(null, PAGES.map(function (p) { return site.pages[p.f] ? site.pages[p.f].fields.length : 0; })) || 1;
    view.innerHTML =
      '<div class="v-head"><div><h1>Dashboard</h1><p>Welcome back. Here is what you can manage on your website.</p></div><a class="btn ghost sm" href="../index.html" target="_blank" rel="noopener">Open live site ↗</a></div>' +
      '<div class="stats">' +
      stat('c1', '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5"/>', PAGES.length, 'Pages') +
      stat('c2', '<path d="M4 6h16M4 12h16M4 18h10"/>', c.text, 'Editable text blocks') +
      stat('c3', '<rect x="3" y="4" width="18" height="16" rx="1"/><circle cx="9" cy="10" r="2"/><path d="m21 17-5-5-9 8"/>', c.imgs, 'Images') +
      stat('c4', '<path d="M12 8v4l3 2"/><circle cx="12" cy="12" r="9"/>', n, 'Unpublished changes') +
      '</div>' +
      '<div class="grid2">' +
      '<div class="card"><h3>Pages</h3><div class="bars">' + PAGES.map(function (p) {
        var pg = site.pages[p.f], tot = pg ? pg.fields.length : 0, ed = editsOn(p.f);
        return '<div class="b"><a href="#edit/' + p.f + '">' + esc(p.name) + '</a><i><em style="width:' + Math.round(tot / maxE * 100) + '%"></em></i><span class="muted">' + tot + '</span></div>';
      }).join('') + '</div><p class="muted small" style="margin:12px 0 0">Bar length = number of editable text blocks on each page.</p></div>' +
      '<div class="card"><h3>Quick management</h3><div class="list">' +
      '<a href="#edit/index.html">Edit the home page <span>↗</span></a><a href="#pages">Edit any page <span>↗</span></a><a href="#media">Upload or browse images <span>↗</span></a><a href="#search">Find text anywhere on the site <span>↗</span></a><a href="#settings">Publishing settings <span>↗</span></a></div></div>' +
      '</div>' +
      '<div class="card" style="margin-top:16px"><h3>Recent activity</h3><div id="dashAct"><p class="muted">Loading…</p></div></div>';
    recentCommits(6).then(function (c) { var el = $('#dashAct'); if (el) el.innerHTML = actRows(c); });
  }
  function stat(cls, icon, num, label) { return '<div class="stat ' + cls + '"><div class="si"><svg viewBox="0 0 24 24">' + icon + '</svg></div><div><b>' + num + '</b><span>' + esc(label) + '</span></div></div>'; }

  function viewPages() {
    crumb('Pages');
    view.innerHTML = '<div class="v-head"><div><h1>Page management</h1><p>Edit the text, images and page details of every page on the site.</p></div></div>' +
      '<table class="tbl"><thead><tr><th>Page</th><th>Address</th><th>Text blocks</th><th>Images</th><th>Edits</th><th></th></tr></thead><tbody>' +
      PAGES.map(function (p) {
        var pg = site.pages[p.f] || { fields: [], images: [] }, ed = editsOn(p.f);
        var pend = pg.fields.some(function (x) { return x.k in draft.text; }) || pg.images.some(function (x) { return x.k in draft.img; }) || !!draft.meta[p.f];
        return '<tr><td><b>' + esc(p.name) + '</b><br><span class="muted small">' + esc(clip(pg.title, 60)) + '</span></td><td><code>/' + p.f + '</code></td><td>' + pg.fields.length + '</td><td>' + pg.images.length + '</td><td>' + (pend ? '<span class="tag warn">Unpublished</span> ' : '') + (ed ? '<span class="tag ok">' + ed + ' edited</span>' : '<span class="tag">Original</span>') + '</td><td style="text-align:right"><a class="btn primary sm" href="#edit/' + p.f + '">Edit</a></td></tr>';
      }).join('') + '</tbody></table>' +
      '<p class="note">Shared text — the menu, footer and contact details — appears on every page. Editing it on one page updates it everywhere.</p>';
  }

  function viewMedia() {
    crumb('Media Library');
    view.innerHTML = '<div class="v-head"><div><h1>Media library</h1><p>Images available to use on the site. New uploads are saved when you publish.</p></div><label class="btn primary sm upl">Upload image<input type="file" accept="image/*" id="mUp" hidden multiple></label></div>' +
      '<input type="search" id="mFilter" placeholder="Search images…" style="max-width:360px;margin-bottom:14px"><div class="media-grid" id="mGrid"></div>';
    function usedOn(src) { var on = []; PAGES.forEach(function (p) { var pg = site.pages[p.f]; if (pg && pg.images.some(function (x) { return curImg(x.k, x.src) === src || x.src === src; })) on.push(p.name); }); return on; }
    function draw() {
      var q = $('#mFilter').value.toLowerCase();
      $('#mGrid').innerHTML = allMedia().filter(function (m) { return m.src.toLowerCase().indexOf(q) > -1; }).map(function (m) {
        var u = usedOn(m.src); return mediaTile(m).replace('</small></div></button>', ' · ' + (u.length ? 'used on ' + esc(u.join(', ')) : 'not used') + '</small></div></button>');
      }).join('') || '<p class="empty">No images found.</p>';
    }
    $('#mFilter').addEventListener('input', draw);
    $('#mGrid').addEventListener('click', function (e) { var b = e.target.closest('.mi'); if (b) { navigator.clipboard && navigator.clipboard.writeText(b.getAttribute('data-src')); toast('To use an image, open a page, click a photo, then choose it from the library.'); } });
    $('#mUp').addEventListener('change', async function () { for (var i = 0; i < this.files.length; i++) { try { await addUpload(this.files[i]); } catch (e) { toast(e.message, 'bad'); } } this.value = ''; draw(); toast('Uploaded. Use it on a page, then Publish to save it.'); });
    draw();
  }

  async function viewActivity() {
    crumb('Activity');
    view.innerHTML = '<div class="v-head"><div><h1>Activity</h1><p>Every published change, newest first.</p></div><a class="btn ghost sm" href="https://github.com/' + REPO + '/commits/' + BRANCH + '" target="_blank" rel="noopener">Full history on GitHub ↗</a></div><div class="card" id="actBox"><p class="muted">Loading…</p></div>';
    var c = await recentCommits(30); $('#actBox').innerHTML = actRows(c);
  }

  function viewSearch() {
    crumb('Find content');
    view.innerHTML = '<div class="v-head"><div><h1>Find content</h1><p>Search every page for a word or phrase, then jump straight to it.</p></div></div><input type="search" id="q" placeholder="e.g. Catechism, retreat, Liguori…" style="max-width:520px" autofocus><div class="search-res" id="res" style="margin-top:14px"></div>';
    function run() {
      var q = $('#q').value.trim().toLowerCase(), out = [];
      if (q.length < 2) { $('#res').innerHTML = '<p class="muted">Type at least two letters.</p>'; return; }
      PAGES.forEach(function (p) { var pg = site.pages[p.f]; if (!pg) return; pg.fields.forEach(function (x) { var t = textOf(curText(x.k, x.html)); var i = t.toLowerCase().indexOf(q); if (i > -1 && !(x.shared && out.some(function (o) { return o.k === x.k; }))) out.push({ p: p, k: x.k, t: t, i: i, shared: x.shared }); }); });
      $('#res').innerHTML = out.length ? out.slice(0, 80).map(function (o) {
        var s = Math.max(0, o.i - 50), t = o.t.slice(s, o.i + q.length + 70);
        var hi = esc(t).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), function (m) { return '<mark>' + m + '</mark>'; });
        return '<a class="r" href="#edit/' + o.p.f + '/' + o.k + '"><small>' + esc(o.shared ? 'Every page (menu/footer)' : o.p.name) + '</small><div>' + (s ? '…' : '') + hi + '…</div></a>';
      }).join('') : '<p class="muted">No matches.</p>';
    }
    $('#q').addEventListener('input', run); run();
  }

  function viewSettings() {
    crumb('Settings');
    if (HELPER) { viewSettingsHelper(); return; }
    var has = !!token();
    view.innerHTML = '<div class="v-head"><div><h1>Settings</h1><p>Publishing connection for this device.</p></div></div>' +
      '<div class="set">' +
      '<div class="card"><h3>GitHub publishing token</h3>' +
      '<p class="muted">Publishing saves your changes to the website\'s GitHub repository. Each editor uses their own token, stored only in this browser.</p>' +
      '<label>Token<input type="password" id="tok" placeholder="github_pat_…" value="' + (has ? '••••••••••••••••' : '') + '" autocomplete="off"></label>' +
      '<div class="actions"><button class="btn primary sm" id="tokSave">Save &amp; test</button>' + (has ? '<button class="btn ghost sm danger" id="tokForget">Forget token</button>' : '') + '<span class="status" id="tokStatus">' + (has ? 'Token saved on this device.' : 'No token yet.') + '</span></div></div>' +
      '<div class="card"><h3>How to get a token (one time)</h3><ol>' +
      '<li>Ask the site owner to add your GitHub account as a collaborator on <b>' + REPO + '</b>.</li>' +
      '<li>On GitHub, open <b>Settings → Developer settings → Personal access tokens → Fine-grained tokens</b> and choose <b>Generate new token</b>.</li>' +
      '<li>Repository access: <b>Only select repositories</b> → <b>' + REPO + '</b>.</li>' +
      '<li>Permissions → Repository permissions → <b>Contents: Read and write</b>. Nothing else is needed.</li>' +
      '<li>Generate, copy the token, paste it above and press <b>Save &amp; test</b>.</li></ol>' +
      '<p class="muted small">Published changes appear on the live site after GitHub Pages redeploys, usually within one to two minutes.</p></div>' +
      '<div class="card"><h3>Draft on this device</h3><p class="muted">Unpublished edits are kept in this browser until you publish or discard them.</p><div class="actions"><span class="tag ' + (pendingCount() ? 'warn' : '') + '">' + pendingCount() + ' unpublished</span></div></div>' +
      '</div>';
    $('#tokSave').addEventListener('click', async function () {
      var v = $('#tok').value.trim(), st = $('#tokStatus');
      if (v && v.indexOf('•') < 0) store(K_TOKEN, v);
      if (!token()) { st.textContent = 'Paste a token first.'; st.className = 'status bad'; return; }
      st.textContent = 'Testing…'; st.className = 'status';
      try { var r = await gh('/repos/' + REPO); var ok = r.permissions && (r.permissions.push || r.permissions.admin); st.textContent = ok ? '✓ Connected — this token can publish.' : 'Connected, but this token cannot write to the repository.'; st.className = 'status ' + (ok ? 'ok' : 'bad'); }
      catch (e) { st.textContent = 'GitHub rejected this token (' + e.message + ').'; st.className = 'status bad'; }
    });
    var fg = $('#tokForget'); if (fg) fg.addEventListener('click', function () { store(K_TOKEN, null); viewSettings(); toast('Token removed from this device.'); });
  }

  function viewSettingsHelper() {
    view.innerHTML = '<div class="v-head"><div><h1>Settings</h1><p>Publishing connection.</p></div></div>' +
      '<div class="set">' +
      '<div class="card"><h3>Publishing</h3><p class="muted">This admin publishes through the parish publishing service. No GitHub account or token is needed — signing in is enough.</p>' +
      '<div class="actions"><button class="btn primary sm" id="hTest">Test connection</button><span class="status" id="hStatus"></span></div>' +
      '<p class="muted small">Published changes appear on the live site within one to two minutes. You stay signed in for up to 12 hours.</p></div>' +
      '<div class="card"><h3>Draft on this device</h3><p class="muted">Unpublished edits are kept in this browser until you publish or discard them.</p><div class="actions"><span class="tag ' + (pendingCount() ? 'warn' : '') + '">' + pendingCount() + ' unpublished</span></div></div>' +
      '</div>';
    $('#hTest').addEventListener('click', async function () {
      var st = $('#hStatus'); st.textContent = 'Testing…'; st.className = 'status';
      try { var r = await gh('/repos/' + REPO); var ok = r.permissions && (r.permissions.push || r.permissions.admin); st.textContent = ok ? '✓ Connected — ready to publish.' : 'Connected, but publishing is not allowed. Ask the site developer to check the helper’s GitHub token.'; st.className = 'status ' + (ok ? 'ok' : 'bad'); }
      catch (e) { st.textContent = 'Could not reach the publishing service (' + e.message + ').'; st.className = 'status bad'; }
    });
  }

  /* ---------------- page editor ---------------- */
  var ed = null; /* {f, frame, doc, sel:{type,k}, interact} */
  async function viewEditor(f, focusKey) {
    if (!PAGES.some(function (p) { return p.f === f; })) f = 'index.html';
    var parts = (location.hash || '').split('/'); focusKey = parts[2] || null;
    crumb('Pages › ' + pageName(f));
    await loadSite();
    view.innerHTML = '<div class="ed"><div class="ed-l"><div class="ed-bar">' +
      '<select id="pgSel">' + PAGES.map(function (p) { return '<option value="' + p.f + '"' + (p.f === f ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>' +
      '<div class="seg" id="dev"><button data-d="" class="on" title="Desktop">Desktop</button><button data-d="tab" title="Tablet">Tablet</button><button data-d="mob" title="Phone">Phone</button></div>' +
      '<a class="btn ghost sm" href="../' + f + '" target="_blank" rel="noopener">Open ↗</a>' +
      '<label class="sw" title="Turn on to click tabs and buttons in the preview (e.g. to reach other formats or units)"><input type="checkbox" id="interact"> Interact with page</label></div>' +
      '<div class="frame-wrap" id="fw"><iframe id="frame" title="Page preview" src="../' + f + '?edit=1&t=' + Date.now() + '"></iframe></div></div>' +
      '<div class="ed-r"><div class="ed-tabs"><button data-t="insp" class="on">Edit</button><button data-t="fields">All content</button><button data-t="meta">Page details</button></div><div class="ed-body" id="edBody"></div></div></div>';
    ed = { f: f, frame: $('#frame'), doc: null, sel: null, tab: 'insp', interact: false, focusKey: focusKey };
    $('#pgSel').addEventListener('change', function () { location.hash = '#edit/' + this.value; });
    $('#dev').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; $$('#dev button').forEach(function (x) { x.classList.toggle('on', x === b); }); $('#fw').className = 'frame-wrap ' + b.getAttribute('data-d'); });
    $('#interact').addEventListener('change', function () { ed.interact = this.checked; if (ed.doc) ed.doc.documentElement.classList.toggle('adm-select', !ed.interact); });
    $$('.ed-tabs button').forEach(function (b) { b.addEventListener('click', function () { ed.tab = b.getAttribute('data-t'); $$('.ed-tabs button').forEach(function (x) { x.classList.toggle('on', x === b); }); drawPanel(); }); });
    ed.frame.addEventListener('load', onFrame);
    drawPanel();
  }

  var FRAME_CSS = '[data-reveal]{opacity:1!important;transform:none!important;transition:none!important;animation:none!important}' +
    '.to-next,.to-prev,.to-top,.jbtn,.jpanel,.cookie,.toast{display:none!important}' +
    'html.adm-select [data-k],html.adm-select [data-img]{cursor:pointer}' +
    'html.adm-select [data-k]:hover,html.adm-select [data-img]:hover{outline:2px dashed #d99719!important;outline-offset:3px}' +
    '[data-adm-sel]{outline:3px solid #9c122b!important;outline-offset:3px}' +
    '[data-adm-chg]{box-shadow:inset 0 -2px 0 rgba(217,151,25,.9)}';

  function onFrame() {
    var doc = ed.frame.contentDocument; if (!doc) return; ed.doc = doc;
    var st = doc.createElement('style'); st.textContent = FRAME_CSS; doc.head.appendChild(st);
    doc.documentElement.classList.toggle('adm-select', !ed.interact);
    applyAll(doc, ed.f, draft, true);
    markChanged();
    doc.addEventListener('click', function (e) {
      if (ed.interact) return;
      e.preventDefault(); e.stopPropagation();
      var imgEl = e.target.closest('[data-img]'), txtEl = e.target.closest('[data-k]');
      if (e.target.tagName === 'IMG' && imgEl) return select('img', imgEl.getAttribute('data-img'));
      if (txtEl) return select('text', txtEl.getAttribute('data-k'));
      if (imgEl) return select('img', imgEl.getAttribute('data-img'));
    }, true);
    doc.addEventListener('submit', function (e) { e.preventDefault(); }, true);
    if (ed.focusKey) { var k = ed.focusKey; ed.focusKey = null; setTimeout(function () { select('text', k, true); }, 200); }
  }
  function markChanged() {
    if (!ed || !ed.doc) return;
    $$('[data-adm-chg]', ed.doc).forEach(function (el) { el.removeAttribute('data-adm-chg'); });
    $$('[data-k]', ed.doc).forEach(function (el) { if (el.getAttribute('data-k') in draft.text) el.setAttribute('data-adm-chg', ''); });
  }
  function frameEls(type, k) { return ed && ed.doc ? $$(type === 'img' ? '[data-img="' + k + '"]' : '[data-k="' + k + '"]', ed.doc) : []; }
  function select(type, k, scroll) {
    ed.sel = { type: type, k: k };
    if (ed.doc) { $$('[data-adm-sel]', ed.doc).forEach(function (x) { x.removeAttribute('data-adm-sel'); }); var els = frameEls(type, k); els.forEach(function (x) { x.setAttribute('data-adm-sel', ''); }); if (scroll && els[0]) els[0].scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    if (ed.tab !== 'insp') { ed.tab = 'insp'; $$('.ed-tabs button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-t') === 'insp'); }); }
    drawPanel();
  }
  function fieldInfo(k) { var pg = site.pages[ed.f]; return pg && pg.fields.find(function (x) { return x.k === k; }); }
  function imgInfo(k) { var pg = site.pages[ed.f]; return pg && pg.images.find(function (x) { return x.k === k; }); }

  function drawPanel() {
    var body = $('#edBody'); if (!body) return;
    if (ed.tab === 'fields') return drawFields(body);
    if (ed.tab === 'meta') return drawMeta(body);
    if (!ed.sel) { body.innerHTML = '<div class="hint"><svg viewBox="0 0 24 24"><path d="M9 3 4 21l5-5 4 7 3-2-4-7h7z"/></svg>Click any text or image in the preview to edit it.<br><br>Or open <b>All content</b> to see everything on this page, including text in tabs that are not showing.</div>'; return; }
    if (ed.sel.type === 'text') drawTextEditor(body); else drawImgEditor(body);
  }

  function drawTextEditor(body) {
    var k = ed.sel.k, info = fieldInfo(k) || { mode: 'rich', html: '', label: 'Text', shared: false };
    var live = frameEls('text', k)[0];
    var mode = live ? (live.getAttribute('data-km') || 'rich') : info.mode;
    var cur = live ? (mode === 'rich' ? live.innerHTML.trim() : getPlain(live)) : curText(k, info.html);
    var shared = live ? !!live.closest('header, footer') : info.shared;
    var origKnown = (k in published.orig) || (k in draft.orig);
    body.innerHTML = '<p class="insp-h">' + esc(info.label || 'Text') + '</p><p class="insp-t">' + esc(clip(textOf(cur), 70) || '(empty)') + '</p>' +
      (shared ? '<p class="note shared">This text is in the menu or footer, so the change applies on every page.</p>' : '') +
      (mode === 'rich'
        ? '<div class="rte"><div class="rte-bar"><button type="button" data-c="bold" title="Bold"><b>B</b></button><button type="button" data-c="italic" title="Italic"><i>I</i></button><button type="button" data-c="link" title="Add link">🔗</button><button type="button" data-c="unlink" title="Remove link">⛓</button><button type="button" data-c="removeFormat" title="Clear formatting">⌫</button></div><div class="rte-area" id="rte" contenteditable="true">' + sanitize(cur) + '</div></div>'
        : '<textarea id="plain" rows="4">' + esc(cur) + '</textarea><p class="note">This item has an icon or a form field attached, so it is edited as plain text.</p>') +
      '<div class="actions">' + ((k in draft.text) ? '<button class="btn ghost sm" id="undoDraft">Undo unpublished edit</button>' : '') + (origKnown ? '<button class="btn ghost sm" id="restoreOrig">Restore original wording</button>' : '') + '</div>' +
      '<p class="muted small" style="margin-top:14px">Changes show in the preview straight away and are kept as a draft until you press <b>Publish</b>.</p>';
    function commit(v) {
      if (!(k in published.orig) && !(k in draft.orig)) draft.orig[k] = info.html;
      draft.text[k] = v; frameEls('text', k).forEach(function (el) { applyText(el, v); }); saveDraft(); markChanged();
    }
    if (mode === 'rich') {
      var area = $('#rte');
      area.addEventListener('input', function () { commit(sanitize(area.innerHTML)); });
      area.addEventListener('paste', function (e) { e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, t); });
      $$('.rte-bar button').forEach(function (b) { b.addEventListener('mousedown', function (e) { e.preventDefault(); }); b.addEventListener('click', function () {
        var c = b.getAttribute('data-c'); area.focus();
        if (c === 'link') { var u = prompt('Link address (https://…, mailto:…, or a page like units.html):', 'https://'); if (u) document.execCommand('createLink', false, u.trim()); }
        else document.execCommand(c, false, null);
        commit(sanitize(area.innerHTML));
      }); });
    } else {
      $('#plain').addEventListener('input', function () { commit(this.value.replace(/\s+/g, ' ').trim()); });
    }
    var u = $('#undoDraft'); if (u) u.addEventListener('click', function () {
      var orig = (k in published.text) ? published.text[k] : (draft.orig[k] != null ? draft.orig[k] : info.html);
      delete draft.text[k]; if (!(k in published.orig)) delete draft.orig[k];
      frameEls('text', k).forEach(function (el) { applyText(el, orig); }); saveDraft(); markChanged(); drawPanel();
    });
    var r = $('#restoreOrig'); if (r) r.addEventListener('click', function () { var o = (k in published.orig) ? published.orig[k] : draft.orig[k]; commit(o); drawPanel(); });
  }

  function drawImgEditor(body) {
    var k = ed.sel.k, info = imgInfo(k) || { src: '', alt: '', shared: k.charAt(0) === '*', isImg: true };
    var el = frameEls('img', k)[0];
    var src = curImg(k, info.src), alt = el ? (el.getAttribute('alt') || '') : curAlt(k, info.alt), isImg = el ? el.tagName === 'IMG' : info.isImg;
    body.innerHTML = '<p class="insp-h">' + (isImg ? 'Image' : 'Banner photo') + '</p><p class="insp-t">' + esc(src.split('/').pop()) + '</p>' +
      (info.shared ? '<p class="note shared">This image is in the menu or footer, so the change applies on every page.</p>' : '') +
      '<div class="img-prev"><img src="' + esc(draft.uploads[src] ? draft.uploads[src].data : siteUrl(src)) + '" alt=""></div><p class="path">' + esc(src) + '</p>' +
      '<div class="actions"><button class="btn primary sm" id="chooseImg">Choose from library</button><label class="btn ghost sm upl">Upload new<input type="file" accept="image/*" id="upImg" hidden></label>' + ((k in draft.img) ? '<button class="btn ghost sm" id="undoImg">Undo</button>' : '') + '</div>' +
      (isImg ? '<label style="margin-top:16px">Description for screen readers (alt text)<textarea id="altTxt" rows="2">' + esc(alt) + '</textarea></label>' : '<p class="note">Banner photos sit under the page title. Pick a wide image with space at the top; faces are kept clear of text automatically because the title sits above the photo.</p>');
    function setSrc(p) { draft.img[k] = p; frameEls('img', k).forEach(function (x) { applyImg(x, p, true); }); saveDraft(); drawPanel(); }
    $('#chooseImg').addEventListener('click', async function () { var p = await pickMedia(); if (p) setSrc(p); });
    $('#upImg').addEventListener('change', async function () { if (!this.files[0]) return; try { setSrc(await addUpload(this.files[0])); toast('Image added. Publish to save it.'); } catch (e) { toast(e.message, 'bad'); } });
    var un = $('#undoImg'); if (un) un.addEventListener('click', function () { delete draft.img[k]; var back = (k in published.img) ? published.img[k] : info.src; frameEls('img', k).forEach(function (x) { applyImg(x, back, true); }); saveDraft(); drawPanel(); });
    var at = $('#altTxt'); if (at) at.addEventListener('input', function () { draft.alt[k] = at.value.trim(); frameEls('img', k).forEach(function (x) { x.setAttribute('alt', draft.alt[k]); }); saveDraft(); });
  }

  function drawFields(body) {
    var pg = site.pages[ed.f] || { fields: [], images: [] };
    body.innerHTML = '<div class="fields"><input type="search" id="ff" placeholder="Filter this page…">' +
      '<p class="insp-h" style="margin-top:6px">Images</p>' +
      pg.images.map(function (x) { var s = curImg(x.k, x.src); return '<button class="fld' + ((x.k in draft.img) ? ' chg' : '') + '" data-type="img" data-k="' + esc(x.k) + '"><small>' + (x.shared ? 'Every page' : (x.isImg ? 'Image' : 'Banner photo')) + '</small><span class="th"><img src="' + esc(draft.uploads[s] ? draft.uploads[s].data : siteUrl(s)) + '" alt="">' + esc(s.split('/').pop()) + '</span></button>'; }).join('') +
      '<p class="insp-h" style="margin-top:10px">Text</p>' +
      pg.fields.map(function (x) { var t = textOf(curText(x.k, x.html)); return '<button class="fld' + ((x.k in draft.text) ? ' chg' : '') + '" data-type="text" data-k="' + esc(x.k) + '" data-s="' + esc(t.toLowerCase()) + '"><small>' + esc((x.shared ? 'Every page · ' : '') + x.label) + '</small>' + esc(clip(t, 110) || '(empty)') + '</button>'; }).join('') + '</div>';
    $('#ff').addEventListener('input', function () { var q = this.value.toLowerCase(); $$('.fld[data-type=text]', body).forEach(function (b) { b.hidden = q && b.getAttribute('data-s').indexOf(q) < 0; }); });
    body.addEventListener('click', function (e) { var b = e.target.closest('.fld'); if (b) select(b.getAttribute('data-type'), b.getAttribute('data-k'), true); });
  }

  function drawMeta(body) {
    var pg = site.pages[ed.f] || {}, m = draft.meta[ed.f] || {};
    var t = m.title != null ? m.title : pg.title, d = m.description != null ? m.description : pg.desc;
    body.innerHTML = '<p class="insp-h">Search & sharing</p><p class="insp-t">' + esc(pageName(ed.f)) + '</p>' +
      '<label>Page title (browser tab and Google)<input id="mt" value="' + esc(t) + '"></label>' +
      '<label style="margin-top:12px">Description (shown under the title in search results)<textarea id="md" rows="4">' + esc(d) + '</textarea></label>' +
      '<p class="muted small"><span id="mdc"></span> characters — aim for about 150.</p>';
    function upd() { draft.meta[ed.f] = { title: $('#mt').value.trim(), description: $('#md').value.trim() }; $('#mdc').textContent = $('#md').value.length; saveDraft(); }
    $('#mt').addEventListener('input', upd); $('#md').addEventListener('input', upd); $('#mdc').textContent = d.length;
  }

  /* ---------------- auth & boot ---------------- */
  var fails = 0, lockUntil = 0;
  $('#loginForm').addEventListener('submit', async function (e) {
    e.preventDefault(); var err = $('#lgErr');
    if (Date.now() < lockUntil) { err.textContent = 'Too many attempts. Try again in a minute.'; return; }
    if (HELPER) {
      try {
        var lr = await fetch(HELPER + '/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: $('#lgEmail').value, password: $('#lgPass').value }) });
        var lj = await lr.json().catch(function () { return {}; });
        if (lr.ok && lj.session) { store(K_HSESS, lj.session, true); store(K_SESSION, '1', true); boot(); }
        else { err.textContent = lj.message || 'That email and password do not match.'; $('#lgPass').value = ''; }
      } catch (x) { err.textContent = 'Could not reach the sign-in service. Check your internet connection and try again.'; }
      return;
    }
    var h = await sha256($('#lgEmail').value.trim().toLowerCase() + '|' + $('#lgPass').value);
    if (h === CRED_HASH) { store(K_SESSION, '1', true); fails = 0; boot(); }
    else { fails++; if (fails >= 5) { lockUntil = Date.now() + 60000; fails = 0; } err.textContent = 'That email and password do not match.'; $('#lgPass').value = ''; }
  });
  $('#signOut').addEventListener('click', function (e) { e.preventDefault(); store(K_SESSION, null, true); store(K_HSESS, null, true); location.hash = ''; location.reload(); });
  $('#publishBtn').addEventListener('click', function () { if (confirm('Publish ' + pendingCount() + ' change(s) to the live website?')) publish(); });
  $('#discardBtn').addEventListener('click', function () { if (!confirm('Discard all unpublished changes?')) return; draft = blankDraft(); saveDraft(); render(); toast('Unpublished changes discarded.'); });
  $('#sideToggle').addEventListener('click', function () { $('#app').classList.toggle('nav-open'); });
  window.addEventListener('beforeunload', function (e) { if (pendingCount()) { e.preventDefault(); e.returnValue = ''; } });
  window.addEventListener('hashchange', function () { if (store(K_SESSION, undefined, true)) render(); });

  function boot() {
    if (!store(K_SESSION, undefined, true)) { $('#login').hidden = false; $('#app').hidden = true; $('#lgEmail').focus(); return; }
    $('#login').hidden = true; $('#app').hidden = false; refreshPending(); render();
  }
  boot();
})();
