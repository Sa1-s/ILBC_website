#!/usr/bin/env python3
"""I Love Being Catholic v2 — generates the 7 pages. Copy comes from the brochure (sentence case headings)."""
import os
OUT = '/home/claude/v2'
import time
V = str(int(time.time()))

def svg(inner, extra='fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"'):
    return f'<svg viewBox="0 0 24 24" {extra} aria-hidden="true">{inner}</svg>'
BOLD = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"'
ARROW = svg('<path d="M5 12h14M13 6l6 6-6 6"/>', BOLD)
UP = svg('<path d="M12 19V5M6 11l6-6 6 6"/>', BOLD)
BACK = svg('<path d="M19 12H5M11 6l-6 6 6 6"/>', BOLD)
I_CAL = svg('<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17.5h2"/>')
I_HOUSE = svg('<path d="M3 21V10.5L12 3l9 7.5V21zM9.5 21v-6.5h5V21"/>')
I_FLAME = svg('<path d="M12 2.5c.5 3.2 4.8 5.2 4.8 10a4.8 4.8 0 0 1-9.6 0c0-2 .9-3.3 2.2-4.4.1 1.7.9 2.6 1.9 2.8C11.8 8.6 11.2 5.6 12 2.5z"/><path d="M9 21.5h6"/>')
I_BOOK = svg('<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v15H6a2 2 0 0 0-2 2zM4 20v1.5h15M9 7.5h6"/>')
I_COMPASS = svg('<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-2 5.6-5.6 2 2-5.6z"/>')
I_PENCIL = svg('<path d="M4 20h4.2L19.5 8.7a2 2 0 0 0 0-2.8l-1.4-1.4a2 2 0 0 0-2.8 0L4 15.8zM13.5 6.3l4.2 4.2"/>')
I_PHONES = svg('<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><path d="M4 15h3.2v5H5.5A1.5 1.5 0 0 1 4 18.5zM20 15h-3.2v5h1.7a1.5 1.5 0 0 0 1.5-1.5z"/>')
I_NET = svg('<circle cx="12" cy="4" r="2"/><circle cx="20" cy="10" r="2"/><circle cx="17" cy="19.5" r="2"/><circle cx="7" cy="19.5" r="2"/><circle cx="4" cy="10" r="2"/><path d="M13.7 5.2l4.6 3.6M19.4 11.9l-1.7 5.7M15 19.5h-6M6.3 17.6L4.6 11.9M5.7 8.8l4.6-3.6M12 6v4.2M12 10.2l6 .1M12 10.2L6 10.2M12 10.2l4 7.6M12 10.2l-4 7.6"/>')
I_PIN = svg('<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')
I_PHONE = svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>')
I_MAIL = svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3.5 7.5l8.5 6 8.5-6"/>')
I_GLOBE = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>')

NAV = [('index.html', 'Home'), ('invitation.html', 'The Invitation'), ('units.html', 'The Five Units'),
       ('settings.html', 'Settings'), ('resources.html', 'Resources'), ('beginning.html', 'Pathway')]
SITE = 'I love being Catholic'

def header(cur):
    AC = ' aria-current="page"'
    items = ''.join(f'<li><a href="{h}"{AC if h == cur else ""}>{t}</a></li>' for h, t in NAV)
    return f'''<a class="skip" href="#main">Skip to content</a><div class="progress" aria-hidden="true"></div>
<header class="header"><div class="bar">
<a class="brand" href="index.html" aria-label="{SITE} — home"><img src="assets/img/sacred-heart-3d.webp" alt="" width="46" height="46"><b>{SITE}</b></a>
<button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="nav"><span></span><span></span><span></span></button>
<nav class="nav" id="nav" aria-label="Main"><ul>{items}<li><a class="cta" href="get-started.html"{AC if cur == 'get-started.html' else ''}>Get Started</a></li></ul></nav>
</div></header>'''

I_MAIL = svg('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m3.5 7 8.5 6.5L20.5 7"/>')
I_PHONE = svg('<path d="M5 3.5h3.5l1.8 4.5-2.2 1.4a11 11 0 0 0 5.5 5.5l1.4-2.2 4.5 1.8V18a2 2 0 0 1-2 2A15 15 0 0 1 3 5.5a2 2 0 0 1 2-2z"/>')
I_GLOBE = svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9S14.6 18.4 12 21c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>')
I_PIN = svg('<path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>')
I_HEART = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.800-8 11-8 11z"/></svg>'

def footer():
    links = ''.join(f'<li><a href="{h}">{t}</a></li>' for h, t in NAV + [('get-started.html', 'Get Started')])
    return f'''<footer class="foot"><div class="foot-glow" aria-hidden="true"></div>
<div class="wrap foot-grid">
<div class="foot-brand"><div class="fb"><img src="assets/img/sacred-heart-3d.webp" alt="" width="72" height="72"><b>{SITE}</b></div>
<p>Five connected units. One welcoming invitation.</p>
<div class="foot-ico"><a href="mailto:liguori@liguori.org" aria-label="Email Liguori Publications">{I_MAIL}</a><a href="tel:+18003259521" aria-label="Call Liguori Publications">{I_PHONE}</a><a href="https://www.liguori.org" target="_blank" rel="noopener" aria-label="Visit liguori.org">{I_GLOBE}</a></div></div>
<div><h4>Explore</h4><ul class="foot-list">{links}</ul></div>
<div><h4>Contact</h4><ul class="foot-contact">
<li>{I_PIN}<span>200 Liguori Drive, Liguori, MO 63057</span></li>
<li>{I_PHONE}<a href="tel:+18003259521">800-325-9521</a></li>
<li>{I_MAIL}<a href="mailto:liguori@liguori.org">liguori@liguori.org</a></li>
<li>{I_GLOBE}<a href="https://www.liguori.org" target="_blank" rel="noopener">liguori.org</a></li></ul></div>
<div class="foot-pub"><h4>Publisher</h4><img class="lg" src="assets/img/liguori-logo.png" alt="Liguori Publications, A Redemptorist Ministry" width="200" height="94"></div>
</div>
<div class="foot-bar"><div class="wrap">
<div class="fb-left"><span class="copy">&copy; I Love Being Catholic</span><button type="button" class="cookie-manage">Manage cookies</button><a class="ed-lock" href="admin/" aria-label="Site admin sign in" title="Site admin"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></a></div>
<div class="credit"><span>Developed by Six Jars Global (OPC) Private Limited</span></div>
</div></div></footer>
<div class="cookie" id="cookie" role="dialog" aria-labelledby="ck-t" aria-live="polite" hidden>
<div><b id="ck-t">Cookies and storage</b><p>This site uses only essential browser storage to remember your progress, checklists and cookie choice. It does not use advertising or tracking cookies.</p></div>
<div class="ck-btns"><button type="button" class="btn small" data-ck="all">Accept</button><button type="button" class="btn light small" data-ck="essential">Essential only</button></div></div>
<a class="to-prev" href="index.html" aria-label="Previous page">{BACK}<span class="pv-t">Back</span></a>
<a class="to-next" href="invitation.html" aria-label="Next page"><span class="nx-t">Next</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>
<button class="to-top" aria-label="Back to top">{UP}</button>'''

def cta(title='An invitation to begin', text='Gather adults who want to understand their faith more fully, even those unsure where to begin. Choose a setting and make room for their questions.',
        b1=('get-started.html', 'Plan Your Next Step'), b2=('units.html', 'Explore the Five Units')):
    return f'''<section class="cta on-ink"><div class="wrap"><img class="s" src="assets/img/sacred-heart-3d.webp" alt="" width="110" height="110" data-reveal="zoom">
<h2 data-reveal>{title}</h2><p data-reveal style="--d:.1s">{text}</p>
<div class="btns" data-reveal style="--d:.2s"><a class="btn gold" href="{b1[0]}">{b1[1]}{ARROW}</a><a class="btn light" href="{b2[0]}">{b2[1]}</a></div></div></section>'''

def page(fname, title, desc, body, cta_html=None, band_start=0):
    import re as _re
    _n = [band_start]
    def _band(m):
        _n[0] += 1
        return '<section class="section ' + ('band-w' if _n[0] % 2 else 'band-m') + ' acc' + str(_n[0] % 3 + 1) + (' on-ink' if 'on-ink' in m.group(0) else '')
    body = _re.sub(r'<section class="section(?: s[1-5])?(?: on-ink)?', _band, body)
    html = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light"><meta name="format-detection" content="telephone=no"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="default"><meta name="apple-mobile-web-app-title" content="ILBC">
<title>{title}</title><meta name="description" content="{desc}"><meta name="theme-color" content="#a20e2b">
<meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:type" content="website">
<link rel="icon" type="image/png" href="assets/img/favicon.png"><link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
<link rel="preload" href="assets/fonts/crimson-pro-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/style.css?v={V}"><link rel="stylesheet" href="assets/css/parish-scroll.css?v={V}"></head><body>
{header(fname)}
<main id="main">
{body}
{cta_html if cta_html is not None else cta()}
</main>
{footer()}
<script src="assets/js/main.js?v={V}"></script>
</body></html>'''
    open(os.path.join(OUT, fname), 'w', encoding='utf-8').write(html)

# Licensed Cathopic photographs (Liguori Publications licence; for this project only). key: (focal point, description)
PHOTOS = {
 'angel-christmas': ('50% 36%', 'A Christmas angel ornament holding a Gloria banner among red baubles'),
 'book-hands': ('30% 62%', 'Hands holding an open liturgical book'),
 'st-peter-icon': ('45% 22%', 'A painted icon of Saint Peter holding the keys and an open book'),
 'baptism-family': ('45% 40%', 'A priest baptizing a baby as the family gathers close'),
 'elevation': ('55% 30%', 'A priest elevating the host above the chalice'),
 'pope-leo': ('50% 40%', 'The Holy Father in white vestments, hands joined'),
 'pope-leo-waving': ('45% 55%', 'The Holy Father smiling and waving'),
 'baptism-font': ('45% 45%', 'A priest pouring water over a baby at the baptismal font'),
 'holy-spirit-dove': ('50% 52%', 'A painted dove of the Holy Spirit surrounded by angels'),
 'altar-rail-prayer': ('60% 50%', 'Parishioners praying at the altar rail'),
 'praying-together': ('50% 6%', 'Women praying together at Mass with open hands, one holding a rosary'),
 'pope-leo-praying': ('32% 45%', 'The Holy Father with hands joined in prayer'),
 'rosary-hands': ('50% 40%', 'Hands holding a wooden rosary'),
 'confession': ('55% 45%', 'A man kneeling at the confessional in a stone church'),
 'priest-at-altar': ('42% 50%', 'A priest in green vestments praying at the altar'),
 'two-priests-talking': ('50% 30%', 'A priest and a young cleric talking outdoors'),
 'pews-prayer': ('55% 55%', 'Two people praying in the pews before the altar'),
 'blessing-silhouette': ('50% 40%', 'A priest blessing a child, seen in silhouette against warm light'),
 'bishop-blessing': ('55% 35%', 'A bishop in red vestments laying his hand on a boy’s head'),
 'communion-hands': ('55% 55%', 'Hands receiving Holy Communion'),
 'priest-listening': ('50% 32%', 'A priest listening closely to a young woman on a stone bench'),
}
import json as _json
WIDTHS = _json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'photo_widths.json')))
# where a tall phone screen needs a different crop from a wide screen (x% y%)
PORTRAIT_POS = {}
# where a very short, wide screen (phone held sideways) needs the crop higher, to keep faces in view
SHORT_POS = {'pope-leo': '50% 20%', 'st-peter-icon': '45% 10%', 'two-priests-talking': '50% 18%', 'baptism-font': '45% 32%', 'bishop-blessing': '55% 28%', 'elevation': '55% 18%'}
def _srcset(k):
    return ', '.join(f'assets/img/cathopic/{k}-{w}.webp {w}w' for w in WIDTHS[k])
def _src(k):
    ws = WIDTHS[k]; return f'assets/img/cathopic/{k}-{[w for w in ws if w <= 1024][-1]}.webp'
def _pos(k):
    pos = PHOTOS[k][0]; pp = PORTRAIT_POS.get(k)
    ps = SHORT_POS.get(k)
    return f'--pos:{pos}' + (f';--pos-p:{pp}' if pp else '') + (f';--pos-s:{ps}' if ps else '')
LAZY = ' loading="lazy"'
def pimg(k, cls='', lazy=True, sizes=None):
    pos, alt = PHOTOS[k]
    c = f' class="{cls}"' if cls else ''
    if cls == 'sc-photo' and not sizes:   # full-bleed scene: on tall screens the photo is cropped to the height, so it needs more pixels
        from PIL import Image as _I
        _w, _h = _I.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'assets/img/cathopic/{k}-640.webp')).size
        sizes = f'(max-aspect-ratio: 1/1) {round(_w / _h * 80)}vh, 100vw'
    sizes = sizes or '(max-width: 860px) 100vw, 50vw'
    eager = '' if lazy else ' fetchpriority="high"'
    return f'<img{c} src="{_src(k)}" srcset="{_srcset(k)}" sizes="{sizes}" alt="{alt}"{LAZY if lazy else ""}{eager} decoding="async" style="{_pos(k)}">'

def phero(crumb, h1, sub, bg):
    pos, alt = PHOTOS[bg]
    return f'''<section class="page-hero ph2"><div class="wrap ph-text"><div class="panel"><div class="crumbs"><a href="index.html">Home</a> &nbsp;/&nbsp; {crumb}</div><h1>{h1}</h1><p>{sub}</p></div></div>
<div class="ph-img"><div class="bg">{pimg(bg, 'ph-photo', False, '100vw')}</div></div></section>'''

def head(eyebrow, h2, p='', center=False):
    pp = f'<p class="lead" data-reveal style="--d:.1s">{p}</p>' if p else ''
    return f'<div class="sec-head{" center" if center else ""}"><span class="eyebrow" data-reveal>{eyebrow}</span><h2 data-reveal style="--d:.05s">{h2}</h2>{pp}</div>'

UNITS = [
 ('The Magisterium and the Deposit of Faith', 'How does the Church receive and hand on the faith?',
  'The deposit of faith and the Magisterium: how Scripture and Tradition hand on the one apostolic faith, and how the Church’s teaching office serves the Word of God.',
  'The relationship among Scripture, Tradition, and the Church’s teaching, and why it matters when reading the Bible, celebrating the sacraments, or considering a Catholic practice.'),
 ('The Catechism as a Guide to the Faith', 'The Catechism of the Catholic Church offers a coherent account of what Catholics believe, celebrate, live, and pray.',
  'Learn to use the Catechism as a guide, following a question from Scripture to Church teaching to daily life.',
  'How to find a teaching, read it in context, and recognize its connections with worship, moral life, and prayer.'),
 ('Sacred Scripture Whole and Entire', 'The Bible is received and read within the Church’s living Tradition.',
  'Ways of reading Scripture that attend to literary form, history and the unity of the Bible, so a passage heard at Mass opens up.',
  'How to read a passage in context, recognize the limits of an isolated quotation, and connect the Word proclaimed in the liturgy with doctrine and sacramental life.'),
 ('The Sacraments as Encounters with Christ', 'The seven sacraments are encounters with Jesus Christ, who acts through these effective signs of grace.',
  'The signs and words of each sacrament and its place in Catholic life, with Christ as their source.',
  'The seven sacraments, their relationship to Christ’s action, and the connections among Scripture, the Church’s teaching, sacramental celebration, and daily discipleship.'),
 ('The Smells and the Bells', 'Catholic life engages the senses through prayer, ritual, disciplines, and customs.',
  'Liturgy, sacramentals, devotions and the Church year, and how they nourish prayer, charity and everyday discipleship.',
  'The distinction among a sacrament, a sacramental, and a devotion, and the difference between the Church’s shared faith and customs that can vary across times and places.'),
]
SHORT = ['Magisterium', 'Catechism', 'Scripture', 'Sacraments', 'Smells & bells']

# ================= HOME =================
orbit = ''.join(f'<div class="slot" style="--a:{i*72}deg"><span class="sticker{" gold" if i%2==0 else ""}">{n}</span></div>' for i, n in enumerate(SHORT))
ucards = ''.join(f'''<a class="card ucard" href="units.html#u{i+1}"><span class="num">{i+1}</span><h3>{t}</h3><p>{d}</p><span class="more">Explore {ARROW}</span></a>''' for i, (t, d, *_ ) in enumerate(UNITS))
ticker = ''.join(f'<span><b>I love being Catholic because of</b> {x}</span>' for x in ['the Magisterium and the Deposit of Faith', 'the Catechism', 'Sacred Scripture', 'the Sacraments', 'the Smells and Bells'] * 2)
HOOK = [
    ('the Magisterium and the Deposit of Faith', 'priest.jpg', 'A priest talking with parishioners outside the church'),
    ('the Catechism', 'discussion.jpg', 'Adults talking together around a table with books and coffee'),
    ('Sacred Scripture', 'scripture.jpg', 'Three people reading the Bible on a garden bench'),
    ('the Sacraments', 'baptism.jpg', 'A priest baptising a baby while the family looks on'),
    ('the Smells and Bells', 'congregation.jpg', 'A congregation at Mass in a church with stained glass'),
]
hook_cards = ''.join(f'<figure class="hk3-card" style="--i:{i}"><img src="assets/img/{img}" alt="{alt}" width="1800" height="600" loading="{"eager" if i < 2 else "lazy"}" decoding="async"><figcaption class="hk3-cap">{w}</figcaption></figure>' for i, (w, img, alt) in enumerate(HOOK))
hook_words = ''.join(f'<span class="hk3-word{" on" if i == 0 else ""}" data-i="{i}">{w}</span>' for i, (w, _, _) in enumerate(HOOK))
hook_dots = ''.join(f'<li><button type="button" class="hk3-dot{" on" if i == 0 else ""}" data-i="{i}" aria-label="{w}"></button></li>' for i, (w, _, _) in enumerate(HOOK))
CHEV_L = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
CHEV_R = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>'
hook_html = f"""<div class="sc" id="hook"><a class="sc-skip" href="#sc-after">Skip to the page</a>
<section id="sc-journey" aria-label="I love being Catholic because of: six scenes"><div class="sc-sticky">
<div class="sc-head"><div class="sc-intro"><p class="sc-name">I Love Being <strong>Catholic</strong></p><p class="sc-sub">An invitation to parish adult formation</p><p class="sc-launch">Coming Pentecost Sunday, May 16, 2027.</p><div class="sc-btns"><a class="btn" href="units.html">Explore the Five Units{ARROW}</a><a class="btn light" href="get-started.html">Plan Your Parish’s Next Step</a></div></div><div class="sc-because"><p class="sc-kicker">I love being <strong>Catholic</strong> because of</p><div class="sc-titles"><h2 class="sc-title" data-i="0">the Magisterium and the Deposit of Faith</h2><h2 class="sc-title" data-i="1">Sacred Scripture</h2><h2 class="sc-title" data-i="2">the Catechism</h2><h2 class="sc-title" data-i="3">the Sacraments</h2><h2 class="sc-title" data-i="4">the Smells and Bells</h2><h2 class="sc-title" data-i="5"><em>Above all,</em> Jesus Christ</h2></div></div></div>
<div class="sc-stage"><figure class="sc-scene" data-i="0">{pimg('pope-leo', 'sc-photo', False)}</figure><figure class="sc-scene" data-i="1">{pimg('st-peter-icon', 'sc-photo', True)}</figure><figure class="sc-scene" data-i="2">{pimg('two-priests-talking', 'sc-photo', True)}</figure><figure class="sc-scene" data-i="3">{pimg('baptism-font', 'sc-photo', True)}</figure><figure class="sc-scene" data-i="4">{pimg('bishop-blessing', 'sc-photo', True)}</figure><figure class="sc-scene" data-i="5">{pimg('elevation', 'sc-photo', True)}</figure></div>
</div></section>
<section id="sc-after" class="sc-after"><p class="sc-small">One heart, a living faith.</p><h2 class="sc-close">A faith that lives in all of us.</h2></section></div>"""
home = f'''
{hook_html}
<section class="section video-sec" id="welcome-video"><div class="wrap vs-grid">
<div class="vs-text" data-reveal><span class="eyebrow">About the program</span><h2>A welcome to I Love Being <span class="hl">Catholic</span></h2><p>A short introduction to the program and why it matters for your parish.</p></div>
<div class="vf" data-reveal style="--d:.1s"><span class="vf-badge" aria-hidden="true"><img src="assets/img/sacred-heart-3d.webp" alt="" width="34" height="34">Watch</span>
<div class="vf-screen"><video controls playsinline preload="metadata" poster="assets/video/ilbc-welcome-poster.jpg" aria-label="Welcome to I Love Being Catholic (video)"><source src="assets/video/ilbc-welcome.mp4" type="video/mp4">Your browser can’t play this video. <a href="assets/video/ilbc-welcome.mp4">Download the video</a>.</video></div></div>
<div class="vs-about" data-reveal><p>From the pastoral team that brought you <em>Journey of Faith</em> comes <em>I Love Being Catholic</em>, a program that complements <em>Journey of Faith</em> and finds a home in the parish well beyond OCIA. It is designed for Catholics in the pews who want to understand and appreciate their faith more fully.</p>
<p>There is a real appetite in the Church today for learning more about our faith. People are looking for something they can understand and identify with, material that has been pastorally developed for them in the way Liguori and the Redemptorists have been contributing to the growth of the Church for more than a hundred years.</p>
<p class="vs-trust">You can count on Liguori to be Catholic, pastoral, and trusted.</p></div>
</div></section>
<section class="hero" id="intro"><div class="blob a"></div><div class="blob b"></div><div class="wrap">
<div><span class="eyebrow hero-line">Parish adult formation</span>
<h1 class="hero-line" style="--i:1">I Love Being <span class="hl">Catholic</span></h1>
<p class="sub hero-line" style="--i:2">An invitation to parish adult formation</p>
<p class="hero-line" style="--i:3">Discover how Church teaching, Sacred Scripture, the sacraments, and everyday Catholic life belong together in Jesus Christ. I Love Being Catholic is a five-unit formation program for adults, designed to help parishes welcome questions, deepen understanding, and renew love for the faith.</p>
<strong class="tagline hero-line" style="--i:4">Coming Pentecost Sunday, May 16, 2027.</strong>
<div class="btns hero-line" style="--i:5"><a class="btn" href="units.html">Explore the Five Units{ARROW}</a><a class="btn light" href="get-started.html">Plan Your Parish’s Next Step</a></div></div>
<div class="stage hero-line" style="--i:3"><div class="orbit"></div><div class="orbit-wrap">{orbit}</div>
<div class="seal"><img src="assets/img/sacred-heart-3d.webp" alt="I Love Being Catholic Sacred Heart emblem: cross, flame and crown of thorns" width="300" height="300"></div>
</div>
</div></section>


<section class="section s3"><div class="wrap split">
<div>{head('The invitation', 'A familiar gesture can open the door to a fuller faith')}
<p data-reveal>A familiar gesture, a passage heard at Mass, or a question about Church teaching can open the door to a deeper faith. No prior study is required; all adults are welcome.</p>
<a class="link-arrow" data-reveal href="invitation.html">Read the Invitation {ARROW}</a></div>
<div class="photo" style="--rot:2deg" data-reveal="right">{pimg('book-hands')}</div>
</div></section>

<section class="section s1"><div class="wrap">
{head('Explore the faith', 'Five connected units', 'Each unit begins with the invitation “I love being Catholic because of” and explores one part of the faith in relationship to the whole.')}
<div class="scroller" data-reveal tabindex="0" aria-label="The five units">{ucards}</div></div></section>

<section class="section s5"><div class="wrap">
{head('Choose a setting', 'A place within parish life', 'Choose a setting that suits your parish: five Sundays, a retreat weekend, or a five-night parish mission.', center=True)}
<div class="arches">
<article class="card res-card" data-reveal><div class="ic">{I_CAL}</div><span class="sticker">Five Sundays</span><h3>A parish preaching event</h3><p>Introduce one unit each week through the bulletin and the homily, then gather in small groups after Mass.</p><a class="link-arrow" href="settings.html#sundays">Learn more {ARROW}</a></article>
<article class="card res-card" data-reveal style="--d:.1s"><div class="ic">{I_HOUSE}</div><span class="sticker">One weekend</span><h3>A parish retreat weekend</h3><p>Five presentations with discussion, from Friday evening to Sunday, in your own parish.</p><a class="link-arrow" href="settings.html#retreat">Learn more {ARROW}</a></article>
<article class="card res-card" data-reveal style="--d:.2s"><div class="ic">{I_FLAME}</div><span class="sticker">Five nights</span><h3>A parish mission</h3><p>A missionary presents one subject each night within a service of hymns, music, and prayers.</p><a class="link-arrow" href="settings.html#mission">Learn more {ARROW}</a></article>
</div></div></section>

<section class="section s4"><div class="wrap split">
<div>{head('What the program includes', 'Resources for leaders and participants', 'Four coordinated resources help participants, leaders, and listeners explore the same five units.')}
<a class="btn light" data-reveal href="resources.html">See all resources{ARROW}</a></div>
<div class="honey" data-reveal="right"><div class="row a">
<a class="hexwrap" href="resources.html"><div class="hex"><span class="ic">{I_BOOK}</span><h3>Narrative guide</h3><p>The main account of the faith</p></div></a>
<a class="hexwrap" href="resources.html"><div class="hex"><span class="ic">{I_COMPASS}</span><h3>Leader guide</h3><p>Equips each gathering’s leader</p></div></a></div>
<div class="row b">
<a class="hexwrap" href="resources.html"><div class="hex"><span class="ic">{I_PENCIL}</span><h3>Participant guide</h3><p>Key ideas, notes, reflection</p></div></a>
<a class="hexwrap" href="resources.html"><div class="hex"><span class="ic">{I_PHONES}</span><h3>Podcast companion</h3><p>Short episodes with transcripts</p></div></a></div></div>
</div></section>

<section class="section on-ink"><div class="wrap split">
<div>{head('A beginning, not an ending', 'More than a five-unit experience')}
<p data-reveal>The five-unit introduction opens the way to further twelve-week studies for ongoing parish formation.</p>
<a class="btn gold" data-reveal href="beginning.html">See the pathway{ARROW}</a></div>
<div class="photo" style="--rot:-2deg" data-reveal="right">{pimg('rosary-hands')}</div></div></section>
'''
page('index.html', 'I love being Catholic — An invitation to parish adult formation', 'Five connected units. One welcoming invitation. A parish adult formation program from Liguori Publications.', home,
     cta('Bring I Love Being Catholic to your parish', 'The program is planned for launch on Pentecost Sunday, May 16, 2027. Explore the five units and talk with us about bringing it to your parish.'), band_start=-1)

# ================= INVITATION =================
kit = [('Five connected units', I_NET), ('A narrative guide', I_BOOK), ('A leader guide', I_COMPASS), ('A participant guide', I_PENCIL), ('Companion podcasts with transcripts', I_PHONES)]
aims = ['Connect belief with worship and daily life', 'Find reliable sources for further learning', 'Understand more clearly the meaning of Catholic practices']
inv = f'''{phero('The Invitation', 'The Invitation', 'A welcoming five-unit Catholic adult formation program, designed for parishes and adults who want to deepen their understanding of the faith.', 'pews-prayer')}
<section class="section s5"><div class="wrap split">
<div>{head('Why bring it', 'Why Bring This Program to Your Parish?')}
<p class="lead" data-reveal>Faith is part of daily parish life. Beginning with familiar Catholic practices and questions, the program helps adults connect belief, worship, prayer, and daily choices. The coordinated materials support leaders in guiding thoughtful conversation.</p></div>
<div class="photo" style="--rot:2deg" data-reveal="right">{pimg('baptism-family')}</div></div></section>

<section class="section s3"><div class="wrap split rev">
<div class="photo" style="--rot:-2deg" data-reveal="left">{pimg('priest-listening')}</div>
<div>{head('A welcome', 'A welcome for adults with questions')}
<p data-reveal>No prior study is needed. Longtime parishioners and adults seeking a fresh understanding are welcome to bring their questions, including difficult ones, in an atmosphere of respect and honest reflection.</p></div></div></section>

<section class="section s1"><div class="wrap">
{head('Learning aims', 'The learning aims are practical', 'Prayer and guided conversation help participants consider how what they learn takes shape beyond the gathering.', center=True)}
<div class="grid g3 aims-flow">{''.join(f'<article class="card" data-reveal style="--d:{i*.1:.1f}s"><span class="step-no">Step {i+1}</span><h3 style="margin-top:18px">{t}</h3></article>' for i,t in enumerate(aims))}</div></div></section>

<section class="section on-ink"><div class="wrap">
{head('Looking ahead', 'What Your Parish Can Look Forward To', 'The program will bring together five connected units, a narrative guide, a leader guide, a participant guide, and companion podcasts with transcripts. The planned launch is Pentecost Sunday, May 16, 2027.')}
<div class="kitrow">{''.join(f'<a class="kit" data-reveal style="--d:{i*.08:.2f}s" href="{h}"><span class="kit-ic">{ic}</span><span class="kit-t">{t}</span></a>' for i,((t,ic),h) in enumerate(zip(kit,['units.html','resources.html','resources.html','resources.html','resources.html'])))}</div>
<div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:36px" data-reveal><a class="btn gold" href="settings.html">Choose a Setting{ARROW}</a><a class="btn light" href="resources.html">View the Resources</a></div></div></section>
'''
page('invitation.html', 'The invitation — I love being Catholic', 'Why bring I Love Being Catholic to your parish: a welcome for adults with questions. Planned launch: Pentecost Sunday, May 16, 2027.', inv)

# ================= SETTINGS =================
def dots(labels): return '<div class="sched">' + ''.join(f'<div class="dot" style="--k:{i}"><i>{i+1}</i>{l}</div>' for i, l in enumerate(labels)) + '</div>'
def fmt(fid, kicker, title, text, extra, img, alt, rot):
    return f'''<div class="fmt-panel" data-f="{fid}" id="{fid}" role="tabpanel"><div class="split"><div><span class="sticker gold" style="--rot:-2deg">{kicker}</span><h3 style="font-size:clamp(1.6rem,3vw,2.3rem);margin-top:16px">{title}</h3><p>{text}</p>{extra}</div>
<div class="photo" style="--rot:{rot}deg">{pimg(img)}</div></div></div>'''
settings = f'''{phero('Settings', 'Choose a Setting', 'Bring the same five units into the rhythm of your parish: five Sundays, a retreat weekend, or a five-night parish mission.', 'priest-at-altar')}
<section class="section s5" style="padding-bottom:30px"><div class="wrap"><div class="sec-head">{head('A place within parish life', 'A place within parish life')}</div>
<p class="lead" data-reveal style="max-width:70ch">A resource for ongoing adult formation that complements existing parish programs. It does not replace OCIA or sacramental preparation.</p></div></section>

<section class="section s3"><div class="wrap split">
<div>{head('Not sure yet?', 'Find a starting point in three questions')}<p data-reveal>A quick way to think it through with your parish team. It is a prompt for conversation, not a rule. Every setting covers the same five units.</p></div>
<div class="quiz" data-reveal="right"><div class="quiz-body"></div></div></div></section>

<section class="section s5"><div class="wrap">
<div class="fmt-tabs" role="tablist" aria-label="Settings"><button class="fmt-tab" role="tab" data-f="sundays">1 · Five Sundays</button><button class="fmt-tab" role="tab" data-f="retreat">2 · Retreat weekend</button><button class="fmt-tab" role="tab" data-f="mission">3 · Five-night mission</button></div>
{fmt('sundays', 'Over five consecutive Sundays', 'A parish preaching event over five Sundays', 'One unit each Sunday for five weeks, introduced in the bulletin and in the homily. After Mass, small groups meet to discuss it.', dots(['Sunday 1','Sunday 2','Sunday 3','Sunday 4','Sunday 5']) + '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="sticker">Bulletin insert</span><span class="sticker">Homily tied to the lectionary</span><span class="sticker">After-Mass small groups</span></div>', 'communion-hands', 'A congregation at Mass', 2)}
{fmt('retreat', 'One weekend, in your own parish', 'A parish retreat weekend', 'All five units in one retreat weekend: Friday evening, three sessions on Saturday and a closing session on Sunday, in your own parish.', '<div class="wk"><div><b>1</b><small>Friday evening</small></div><div class="hi"><b>3</b><small>Saturdays</small></div><div><b>1</b><small>Sunday (concluding)</small></div></div>', 'altar-rail-prayer', 'Parishioners in discussion around a table', -2)}
{fmt('mission', 'Five nights with a missionary', 'A parish mission over five nights', 'A missionary leads one theme each night for five nights, within a service of hymns, music and prayer, with written and discussion materials.', dots(['Night 1','Night 2','Night 3','Night 4','Night 5']) + '<div style="display:flex;gap:8px;flex-wrap:wrap"><span class="sticker">Written material</span><span class="sticker">Discussion material</span><span class="sticker">Participant material</span></div>', 'blessing-silhouette', 'Parishioners seated in the pews in prayer, with a statue of Mary behind them', 2)}
</div></section>

<section class="section s1"><div class="wrap"><div class="ocia" data-reveal><div class="txt"><span class="eyebrow" >Other settings</span><h3 style="font-size:clamp(1.5rem,2.6vw,2.1rem)">Parish groups and families accompanying OCIA</h3>
<p>Existing parish groups, such as the Knights of Columbus, offer another setting for the program.</p>
<p>It can also serve the Catholic spouses and families of OCIA catechumens, giving them a parallel track of learning and reflection.</p>
<div style="display:flex;gap:10px;flex-wrap:wrap"><span class="sticker gold">Knights of Columbus</span><span class="sticker">OCIA families</span></div></div><div class="img" role="img" aria-label="A family gathered around a baptism"></div></div></div></section>
'''
page('settings.html', 'Choose a setting — I love being Catholic', 'Three ways to bring I Love Being Catholic to your parish: a five-Sunday preaching event, a retreat weekend, or a five-night mission.', settings,
     cta('Not Sure Which Setting Fits?', 'Talk with your parish team about when adults can gather and what kind of experience will best serve them. Every setting covers the same five units.', ('get-started.html', 'Plan Your Next Step'), ('resources.html', 'View the Resources')))

# ================= UNITS =================
btns = ''
for i, (t, *_ ) in enumerate(UNITS):
    if i == 0: btns += '<span class="step-group">Five connected units</span>'
    if i == 3: btns += '<span class="step-group">Faith celebrated and lived</span>'
    btns += f'<button class="step-btn" role="tab" data-u="{i+1}" aria-selected="false"><span class="n">{i+1}</span><span>{t}</span></button>'
UNIT_PHOTOS = ['pope-leo-waving', 'pope-leo-praying', 'st-peter-icon', 'confession', 'angel-christmas']
panels = ''
for i, (t, q, body, ex) in enumerate(UNITS):
    nxt = f'<button class="btn small" type="button" data-next-unit="{i+2}">Next unit{ARROW}</button>' if i < 4 else f'<a class="btn small" href="#glimpse">See a glimpse of the experience{ARROW}</a>'
    panels += f'''<article class="unit-panel" data-u="{i+1}" role="tabpanel" id="u{i+1}"{'' if i == 0 else ' hidden'}><div class="unit-photo">{pimg(UNIT_PHOTOS[i])}</div><span class="sticker" style="--rot:-2deg">Unit {i+1} of 5</span><h2 style="font-size:clamp(1.6rem,3vw,2.4rem);margin-top:14px">{t}</h2>
<p class="q">{q}</p><p>{body}</p><div class="callout"><b>What participants explore</b>{ex}</div><div style="margin-top:24px">{nxt}</div></article>'''
badges = ''.join(f'<span class="badge" data-u="{i+1}" title="Unit {i+1}">{i+1}</span>' for i in range(5))
units = f'''{phero('The Five Units', 'The Five Units', 'Five connected units explore how the Church receives, teaches, celebrates, and lives the faith. Each starts with the simple invitation, “I love being Catholic because of…”', 'holy-spirit-dove')}
<section class="section s4"><div class="wrap">
<div class="units-board"><div class="step-list" role="tablist" aria-label="Units">{btns}</div><div>{panels}</div></div></div></section>

<section class="section on-ink" id="glimpse"><div class="wrap glimpse">
<div class="cross-box" aria-hidden="true"><svg viewBox="0 0 100 130"><path d="M50 6 L50 124"/><path d="M16 42 L84 42"/></svg><span class="lbl">The sign of the cross</span></div>
<div><span class="eyebrow">A glimpse of the experience</span><h2>Begin with a familiar gesture</h2>
<p>Begin with the sign of the cross: its roots in Scripture and Baptism, its link to the Creed, and what it means to pray with the body each day.</p>
<p>A gathering can include:</p>
<ol class="flow"><li>Prayer and Scripture</li><li>A short teaching</li><li>Guided conversation</li><li>Practical application</li><li>A closing reflection</li></ol>
<div class="time-pill"><b>60–75</b> minutes — a useful starting point for planning, rather than a fixed requirement.</div>
<p style="margin-top:20px">The pace should leave room for understanding and participation and can be adjusted to the setting.</p></div></div></section>
'''
page('units.html', 'The five connected units — I love being Catholic', 'Five connected units: the Magisterium, the Catechism, Sacred Scripture, the Sacraments, and the Smells and Bells of Catholic life.', units,
     cta('See How the Units Fit Your Parish', 'Choose a setting that suits your community and makes room for questions and conversation.', ('settings.html', 'Choose a Setting'), ('resources.html', 'View the Resources')))

# ================= RESOURCES =================
R = [
 (I_BOOK, 'The narrative guide', 'The program’s main account of the faith in a warm, readable voice, grounded in Scripture with examples from Catholic life.',
  ['Five narratives, one for each unit', 'Scripture and authoritative sources', 'Concrete examples from Catholic life', 'References for continued learning', 'Connections among the units keep the whole program in view']),
 (I_COMPASS, 'The leader guide', 'Equips a priest, formation director, spiritual director, or prepared lay facilitator to lead each gathering.',
  ['The unit’s purpose', 'Essential readings', 'A suggested sequence', 'Discussion questions', 'Optional activities', 'Help with common misunderstandings', 'Identifies questions that call for further research or the care of a priest or trained pastoral professional']),
 (I_PENCIL, 'The participant guide', 'Key ideas, Scripture and Catechism references, room for notes, reflection questions, and invitations to practice between gatherings.',
  ['Key ideas', 'Scripture and Catechism references', 'Room for notes', 'Reflection questions', 'Invitations to practice between gatherings', 'Printable materials and readable digital versions — no smartphone or social media account needed']),
 (I_PHONES, 'The podcast companion', 'Short audio episodes that introduce or revisit each unit, for preparing before a gathering or reflecting after.',
  ['Short audio episodes for each unit', 'Explanation and conversation', 'Transcripts accompany the audio', 'Source notes accompany the audio']),
]
rc = ''.join(f'''<article class="card res-card" data-reveal style="--d:{i%2*.1:.1f}s"><div class="ic">{ic}</div><h3>{t}</h3><p>{p}</p><button class="tog" type="button" aria-expanded="false">Learn more</button><div class="more"><div><ul>{''.join(f"<li>{x}</li>" for x in items)}</ul></div></div></article>''' for i, (ic, t, p, items) in enumerate(R))
resources = f'''{phero('Resources', 'Resources for Leaders and Participants', 'The program brings together four resources that share one structure: a narrative guide, a leader guide, a participant guide, and companion podcasts with transcripts.', 'praying-together')}
<section class="section s5"><div class="wrap">{head('Coming Pentecost Sunday, May 16, 2027', 'Four resources, one structure', 'Every resource follows the same units and aims, so readers, leaders and listeners all meet one consistent explanation of the faith.')}
<div class="grid g2">{rc}</div>
<p style="margin-top:36px" data-reveal>The materials work together while allowing your parish to choose the setting and pace that best fit its community.</p></div></section>'''
page('resources.html', 'Resources for leaders and participants — I love being Catholic', 'The narrative guide, leader guide, participant guide and podcast companion for I Love Being Catholic.', resources,
     cta('A complete resource for your parish', 'These coordinated resources are designed to help parish leaders prepare gatherings and give adults ways to learn, reflect, and pray. The program is planned for launch on May 16, 2027. Contact Liguori for further details as you plan.', ('get-started.html', 'Plan Your Next Step'), ('beginning.html', 'See the Pathway')))

# ================= BEGINNING =================
steps = [('1', '', 'The five-unit introduction', 'Five connected units that welcome adults with questions into a fuller understanding of the faith. Planned launch: May 16, 2027.'),
         ('2', '', 'Two twelve-week studies', 'A study of the Catechism of the Catholic Church and a study of the Second Vatican Council, part of the forthcoming formation pathway.'),
         ('3', 'dev', 'Three further studies in development', 'Sacred Scripture, the Sacraments, and the Smells and Bells of Catholicism. Release dates will be confirmed by Liguori Publications.'),
         ('∞', '', 'A continuing pathway', 'A parish can begin with the five-unit introduction and then choose the twelve-week studies that best serve its people as they become available.')]
path = '<div class="path"><div class="path-line" aria-hidden="true"><i></i></div>' + ''.join(f'<div class="pstep" data-reveal><div class="pin {c}">{n}</div><div><h3>{t}</h3><p>{d}</p></div></div>' for n, c, t, d in steps) + '</div>'
studies = [('The Catechism of the Catholic Church', ''), ('The Second Vatican Council', ''), ('Sacred Scripture', 'dev'), ('The Sacraments', 'dev'), ('The Smells and Bells of Catholicism', 'dev')]
def _study_pill(d):
    return ''
sh = ''.join(f'<div class="study {d}" data-reveal style="--d:{i*.08:.2f}s"><div class="w">12<small>weeks</small></div><h4>{t}</h4>{_study_pill(d)}</div>' for i, (t, d) in enumerate(studies))
beginning = f'''{phero('Pathway', 'A Beginning, Not an Ending', 'I Love Being Catholic is more than a five-unit experience. It opens the way to ongoing discovery, conversation, and growth in faith.', 'baptism-font')}
<section class="section s5" style="padding-bottom:30px"><div class="wrap" style="max-width:900px"><figure class="pullquote" data-reveal><span class="pq-mark" aria-hidden="true">“</span><blockquote>I Love Being Catholic is more than a five-unit experience. It is <em>an invitation to begin an ongoing journey</em> of discovery, conversation, and growth in faith.</blockquote><span class="pq-rule" aria-hidden="true"></span></figure></div></section>
<section class="section s4"><div class="wrap split" style="align-items:start">
<div>{head('The pathway', 'Begin with Five Units, Then Go Deeper', 'Five additional twelve-week studies are designed to continue the journey, each with narratives, participant guides, and leader guides.')}
<div class="callout" data-reveal><b>Not just a single program</b>I Love Being Catholic offers a continuing pathway for parish adult formation.</div></div>
<div>{path}</div></div></section>
<section class="section s1"><div class="wrap">{head('The twelve-week studies', 'Five studies to continue', center=True)}<div class="studies">{sh}</div></div></section>
<section class="section s5"><div class="wrap split rev">
<div class="photo" style="--rot:-2deg" data-reveal="left">{pimg('two-priests-talking')}</div>
<div>{head('Additional support', 'Faithful teaching and thoughtful conversation')}
<p data-reveal>The curriculum draws on:</p>
<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:20px" data-reveal><span class="sticker gold">Sacred Scripture</span><span class="sticker gold">The Church’s living Tradition</span><span class="sticker gold">The Catechism of the Catholic Church</span></div>
<p data-reveal>The saints and ordinary believers show how faith is lived: its lived reception, not a new source of revelation.</p>
<p data-reveal>Teaching and conversation belong together. Leaders welcome questions, use the sources provided and know when a question needs pastoral care rather than a group answer.</p></div></div></section>'''
page('beginning.html', 'A beginning, not an ending — I love being Catholic', 'Beyond the five-unit introduction: five twelve-week studies to continue parish formation. Planned launch of the introduction: Pentecost Sunday, May 16, 2027.', beginning,
     cta('Begin the journey', 'Begin with the five-unit introduction, then choose the longer studies that best serve your parish as they become available.', ('get-started.html', 'Plan Your Next Step'), ('units.html', 'Explore the Five Units')))

# ================= GET STARTED =================
def chk(items): return '<ul class="checks">' + ''.join(f'<li><label><input type="checkbox" data-k="{k}"><span>{x}</span></label></li>' for k, x in items) + '</ul>'
gs = f'''{phero('Get Started', 'Plan Your Parish’s Next Step', 'The planned launch of I Love Being Catholic is Pentecost Sunday, May 16, 2027. In the meantime, explore the program and begin planning with your parish team.', 'altar-rail-prayer')}
<section class="section s5"><div class="wrap">{head('Your next step', 'Bring the program to your parish', 'Work through these four steps with your parish team. Your ticks are saved on this device.', center=True)}
<div class="meter-row" data-checks-meter style="justify-content:center"><div class="bar-meter" style="max-width:420px"><i></i></div><span class="mtxt">0 of 8 ready</span></div>
<div class="steps4">
<article class="card" data-n="1" data-reveal><h3>Choose a Parish Setting</h3><p>Start by choosing a setting: five Sundays, a retreat weekend or a five-night mission. Each brings the five units into a gathering for discussion.</p><p>The materials also suit a deeper series on one unit, or personal reading with reflection questions and audio.</p><a class="link-arrow" href="settings.html">Compare the Settings {ARROW}</a></article>
<article class="card" data-n="2" data-reveal style="--d:.1s"><h3>Preparing your parish to participate</h3><p>Invite a leader or formation team to review the materials and choose a workable schedule and setting.</p>
{chk([('a1','Review the program preview with your formation team'),('a2','Identify the adults you hope to reach'),('a3','Choose a workable schedule and setting'),('a4','Discuss teaching approach, reading level, and accessibility needs'),('a5','Plan the preparation a facilitator will need')])}
<p>As the materials become available, allow time for leaders to read the narrative, review the leader guide and choose the questions that suit the group.</p></article>
<article class="card" data-n="3" data-reveal><h3>Plan for the Resources</h3><p>The program will include narratives, leader and participant guides, podcasts, and supporting materials. Before distributing them, confirm ordering details, copying permissions, and digital access arrangements with Liguori Publications.</p>
{chk([('b1','The applicable ordering details'),('b2','Copying permissions'),('b3','Digital access arrangements')])}<a class="link-arrow" href="resources.html">See the resources {ARROW}</a></article>
<article class="card" data-n="4" data-reveal style="--d:.1s"><h3>An invitation to begin</h3><p>Identify the adults you hope to reach, invite them warmly, and make room for their questions. Contact us as you prepare for the Pentecost 2027 launch.</p><a class="link-arrow" href="#contact">Contact Liguori {ARROW}</a></article>
</div></div></section>
<section class="section s3" id="contact"><div class="wrap">{head('Get in touch', 'Talk with Liguori Publications', 'Tell us about your parish and the setting you are considering. We can share further details as we prepare for the launch.')}
<div class="contact"><div class="contact-card" data-reveal="left"><img class="logo" src="assets/img/liguori-logo.png" alt="Liguori Publications — A Redemptorist Ministry" width="230" height="108">
<ul><li>{I_PIN}<span>200 Liguori Drive, Liguori, MO 63057</span></li><li>{I_PHONE}<span><a href="tel:+18003259521">800-325-9521</a></span></li><li>{I_MAIL}<span><a href="mailto:liguori@liguori.org">liguori@liguori.org</a></span></li><li>{I_GLOBE}<span><a href="https://www.liguori.org" target="_blank" rel="noopener">liguori.org</a><br>ilovebeingcatholic.com</span></li></ul></div>
<form class="compose card" data-reveal="right" data-to="liguori@liguori.org" aria-label="Inquiry form">
<div class="row"><label>Your name<input name="name" required autocomplete="name"></label><label>Your parish<input name="parish" required></label></div>
<label>Email address<input type="email" name="email" required autocomplete="email"></label>
<label>Setting of interest<select name="format"><option>Five-Sunday preaching event</option><option>Parish retreat weekend</option><option>Five-night parish mission</option><option>A deeper series on one unit</option><option>Personal reading and audio</option><option>Not sure yet</option></select></label>
<label>Your message<textarea name="message" placeholder="Tell us about your parish and the adults you hope to reach."></textarea></label>
<button class="btn" type="submit">Prepare Inquiry Email{ARROW}</button><p class="form-note">This opens your email app with the message ready to send to Liguori Publications.</p></form></div></div></section>'''
page('get-started.html', 'Get Started — Plan your parish’s next step with I Love Being Catholic', 'Choose a parish setting, prepare your team, and contact Liguori Publications as you plan for the Pentecost Sunday, May 16, 2027 launch.', gs,
     cta('An invitation to begin', 'We invite your parish to make I Love Being Catholic an essential part of its adult formation.', ('#contact', 'Contact Liguori'), ('index.html', 'Back to home')))
print('built', sorted(f for f in os.listdir(OUT) if f.endswith('.html')))

# ======================================================================
# Content pass — makes every text block and image editable from /admin.
#  * Tags text blocks with data-k (a stable key from the original text, so the
#    same nav/footer text shares one key across all pages) and data-km (rich|plain).
#  * Tags images / photo backgrounds with data-img ("<page>|<src>|<n>", or
#    "*|<src>|<n>" for header/footer images shared by every page).
#  * Applies saved edits from content/content.json, so a rebuild never loses
#    what the admin published.
#  * Writes assets/img/manifest.json for the admin media library.
# ======================================================================
import json as _json, hashlib as _hl, re
from bs4 import BeautifulSoup as _BS, NavigableString as _NS, Tag as _Tag

_RICH_OK = {'b','strong','i','em','a','br','span','small','u','sup','sub','mark'}
_SKIP = {'script','style','svg','noscript','select','option','textarea','title','head','template'}
_NOEDIT_SEL = '.to-next, .to-prev, .to-top, .jbtn, .jpanel, .toast, .skip, .ed-lock, .marquee .track > :nth-child(n+%d)'

def _norm(s): return ' '.join(s.split())
def _direct_text(el): return ''.join(str(c) for c in el.children if isinstance(c, _NS) and not isinstance(c, type(None)))
def _is_rich(el):
    return all(d.name in _RICH_OK for d in el.descendants if isinstance(d, _Tag))
def _key(mode, content): return _hl.sha1((mode + '|' + _norm(content)).encode()).hexdigest()[:12]

def _content_of(el, mode):
    if mode == 'rich': return el.decode_contents()
    return _norm(''.join(c for c in el.children if isinstance(c, _NS) and c.__class__.__name__ == 'NavigableString'))

def _set_content(el, mode, value, soup):
    if mode == 'rich':
        el.clear()
        frag = _BS(value, 'html.parser')
        for c in list(frag.contents): el.append(c)
    else:
        texts = [c for c in el.children if isinstance(c, _NS) and c.__class__.__name__ == 'NavigableString' and c.strip()]
        if texts:
            lead = ' ' if texts[0].startswith(' ') else ''
            trail = ' ' if texts[0].endswith(' ') else ''
            texts[0].replace_with(lead + value + trail)
            for t in texts[1:]: t.replace_with('')

def _content_pass(out_dir):
    cpath = os.path.join(out_dir, 'content', 'content.json')
    store = {'version': 1, 'text': {}, 'img': {}, 'alt': {}, 'meta': {}, 'orig': {}}
    if os.path.exists(cpath):
        try: store.update(_json.load(open(cpath, encoding='utf-8')))
        except Exception as e: print('content.json unreadable, ignoring:', e)
    index = {'pages': {}}
    for fname in sorted(f for f in os.listdir(out_dir) if f.endswith('.html')):
        path = os.path.join(out_dir, fname)
        soup = _BS(open(path, encoding='utf-8').read(), 'html.parser')
        body = soup.body
        noedit = set()
        for el in body.select('.to-next, .to-prev, .to-top, .jbtn, .toast, .skip, .ed-lock, [data-noedit]'):
            noedit.add(id(el)); [noedit.add(id(d)) for d in el.descendants if isinstance(d, _Tag)]
        tracks = body.select('.marquee .track')
        nfields = 0
        # --- text blocks: outermost element with its own visible text
        for el in body.find_all(True):
            if el.name in _SKIP or id(el) in noedit: continue
            if any(isinstance(a, _Tag) and (a.has_attr('data-k') or a.name in _SKIP) for a in el.parents): continue
            own = ''.join(c for c in el.children if isinstance(c, _NS) and c.__class__.__name__ == 'NavigableString')
            if not own.strip(): continue
            mode = 'rich' if _is_rich(el) else 'plain'
            if el.has_attr('data-k'):
                k = el['data-k']; mode = el.get('data-km', mode)
            else:
                shared = any(isinstance(a, _Tag) and a.name in ('header', 'footer') for a in el.parents) or el.name in ('header', 'footer')
                k = _key(mode, ('*' if shared else fname) + '|' + _content_of(el, mode))
                el['data-k'] = k; el['data-km'] = mode
            nfields += 1
            if k in store['text']: _set_content(el, mode, store['text'][k], soup)
        # --- images and photo backgrounds
        counts = {}
        for el in body.find_all(True):
            src = None
            if el.name == 'img' and el.get('src'): src = el['src']
            elif el.has_attr('style') and 'background-image' in el['style']:
                m = re.search(r"url\(['\"]?([^'\")]+)", el['style']); src = m.group(1) if m else None
            if not src or id(el) in noedit: continue
            shared = any(isinstance(a, _Tag) and a.name in ('header', 'footer') for a in el.parents)
            scope = '*' if shared else fname
            base = el.get('data-img-orig') or src
            n = counts.get((scope, base), 0); counts[(scope, base)] = n + 1
            k = el.get('data-img') or f'{scope}|{base}|{n}'
            el['data-img'] = k; el['data-img-orig'] = base
            if k in store['img']:
                new = store['img'][k]
                if el.name == 'img':
                    el['src'] = new
                    if el.has_attr('srcset'): del el['srcset']
                else:
                    el['style'] = re.sub(r"url\(['\"]?[^'\")]+['\"]?\)", f"url({new})", el['style'])
            if k in store.get('alt', {}) and el.name == 'img': el['alt'] = store['alt'][k]
        # --- page title / description
        meta = store['meta'].get(fname, {})
        if meta.get('title') and soup.title: soup.title.string = meta['title']
        if meta.get('description'):
            d = soup.find('meta', attrs={'name': 'description'})
            if d: d['content'] = meta['description']
        open(path, 'w', encoding='utf-8').write(str(soup))
        index['pages'][fname] = {'fields': nfields}
    # --- media manifest
    imgdir = os.path.join(out_dir, 'assets', 'img'); files = []
    for root, _, fs in os.walk(imgdir):
        for f in fs:
            if re.search(r'\.(jpe?g|png|webp|gif|svg)$', f, re.I) and not f.startswith(('favicon', 'apple-touch')):
                rel = os.path.relpath(os.path.join(root, f), out_dir).replace(os.sep, '/')
                files.append({'src': rel, 'bytes': os.path.getsize(os.path.join(root, f))})
    _json.dump({'images': sorted(files, key=lambda x: x['src'])}, open(os.path.join(imgdir, 'manifest.json'), 'w'), indent=1)
    os.makedirs(os.path.dirname(cpath), exist_ok=True)
    if not os.path.exists(cpath): _json.dump(store, open(cpath, 'w', encoding='utf-8'), indent=1)
    print('content pass:', {k: v['fields'] for k, v in index['pages'].items()}, '| saved edits:', len(store['text']), 'text,', len(store['img']), 'images')

_content_pass(OUT)
