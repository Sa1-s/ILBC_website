/* I Love Being Catholic: publish helper (Google Cloud Run function).
   The admin page signs in here with the admin email and password and gets a short-lived session.
   With that session it can ask this helper to read and write the site's GitHub repository.
   The GitHub token lives only in Secret Manager and is never sent to the browser.

   Settings (set by deploy.sh):
     GITHUB_TOKEN    secret: fine-grained token, this repo only, Contents read and write
     SESSION_KEY     secret: random text used to sign sessions
     ADMIN_HASH      sha256(lowercase email + "|" + password), same as the admin page
     REPO            e.g. Sa1-s/ILBC_website
     ALLOWED_ORIGINS comma-separated, e.g. https://sa1-s.github.io */
const functions = require('@google-cloud/functions-framework');
const crypto = require('crypto');

const REPO = process.env.REPO || 'Sa1-s/ILBC_website';
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://sa1-s.github.io').split(',').map(s => s.trim()).filter(Boolean);
const SESSION_HOURS = 12;

/* Only the GitHub calls the admin page actually makes, and only on this one repository. */
const R = '/repos/' + REPO;
const ALLOW = [
  ['GET', new RegExp('^' + esc(R) + '$')],
  ['GET', new RegExp('^' + esc(R) + '/contents/[^?]+(\\?ref=[\\w.-]+)?$')],
  ['GET', new RegExp('^' + esc(R) + '/commits(\\?[\\w=&%.-]*)?$')],
  ['GET', new RegExp('^' + esc(R) + '/git/ref/heads/[\\w.-]+$')],
  ['GET', new RegExp('^' + esc(R) + '/git/commits/[0-9a-f]{40}$')],
  ['POST', new RegExp('^' + esc(R) + '/git/(blobs|trees|commits)$')],
  ['PATCH', new RegExp('^' + esc(R) + '/git/refs/heads/[\\w.-]+$')]
];
function esc(s) { return s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&'); }

function b64u(buf) { return Buffer.from(buf).toString('base64url'); }
function sign(data) { return b64u(crypto.createHmac('sha256', process.env.SESSION_KEY || '').update(data).digest()); }
function makeSession() { const p = b64u(JSON.stringify({ exp: Date.now() + SESSION_HOURS * 3600e3, n: crypto.randomBytes(8).toString('hex') })); return p + '.' + sign(p); }
function checkSession(s) {
  if (!s || s.indexOf('.') < 0) return false;
  const [p, sig] = s.split('.');
  const good = sign(p);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  try { return JSON.parse(Buffer.from(p, 'base64url').toString()).exp > Date.now(); } catch (e) { return false; }
}

/* Slow down password guessing (per running instance). */
const fails = new Map();
function tooMany(ip) { const f = fails.get(ip); return f && f.n >= 5 && Date.now() - f.t < 60e3; }
function failed(ip) { const f = fails.get(ip) || { n: 0, t: 0 }; if (Date.now() - f.t > 60e3) f.n = 0; f.n++; f.t = Date.now(); fails.set(ip, f); }

functions.http('api', async (req, res) => {
  const origin = req.get('origin') || '';
  if (ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Headers', 'Content-Type, X-ILBC-Session');
    res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.set('Access-Control-Max-Age', '3600');
  }
  if (req.method === 'OPTIONS') return res.status(204).send('');
  if (req.method !== 'POST') return res.status(405).json({ message: 'Use POST.' });
  const route = (req.path || '/').replace(/\/+$/, '') || '/';
  const ip = (req.get('x-forwarded-for') || req.ip || '').split(',')[0].trim();

  if (route === '/login') {
    if (tooMany(ip)) return res.status(429).json({ message: 'Too many attempts. Try again in a minute.' });
    const { email = '', password = '' } = req.body || {};
    const h = crypto.createHash('sha256').update(String(email).trim().toLowerCase() + '|' + String(password)).digest('hex');
    const want = String(process.env.ADMIN_HASH || '');
    if (want.length === h.length && crypto.timingSafeEqual(Buffer.from(h), Buffer.from(want))) return res.json({ session: makeSession(), hours: SESSION_HOURS });
    failed(ip);
    return res.status(401).json({ message: 'That email and password do not match.' });
  }

  if (route === '/gh') {
    if (!checkSession(req.get('x-ilbc-session'))) return res.status(401).json({ message: 'Signed out. Please sign in again.' });
    const { path = '', method = 'GET', body, accept } = req.body || {};
    const m = String(method).toUpperCase();
    if (!ALLOW.some(([am, re]) => am === m && re.test(path))) return res.status(403).json({ message: 'That request is not allowed.' });
    let r;
    try { r = await fetch('https://api.github.com' + path, {
      method: m,
      headers: {
        Accept: accept === 'application/vnd.github.raw' ? accept : 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
        'User-Agent': 'ilbc-publish-helper',
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : undefined
    }); } catch (e) { return res.status(502).json({ message: 'Could not reach GitHub.' }); }
    res.status(r.status).set('Content-Type', r.headers.get('content-type') || 'application/json');
    return res.send(Buffer.from(await r.arrayBuffer()));
  }

  res.status(404).json({ message: 'Not found.' });
});
