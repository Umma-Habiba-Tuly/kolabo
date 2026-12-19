/* Kolabo web server. One Node process serves the page, runs the rules and keeps the database.
   Start with: node server/app.js   (settings come from environment variables, see .env.example) */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..');
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch (e) { /* no .env file: use the real environment */ }
process.env.TZ = process.env.TZ || 'Asia/Dhaka';

const K = require('../rules/core.js');
const Seed = require('../rules/seed.js');
const window = require('../screens/scope.js');
const UI = require('../screens/ui.js');
require('../screens/bn.js');
require('../screens/views.js');
require('../screens/views2.js');
const names = function () { return Object.keys(UI.Actions).map(function (k) { return 'act:' + k; }).concat(Object.keys(UI.Forms).map(function (k) { return 'form:' + k; })); };
const open_ = new Set(names());
require('../screens/admin.js');
const ADMIN_ONLY = new Set(names().filter(function (k) { return !open_.has(k); }));
require('../screens/auth.js');

const openStore = require('./store.js').open;
const makeAuth = require('./auth.js');
const makeMail = require('./mail.js');

function config(env) {
  const siteUrl = String(env.SITE_URL || 'http://localhost:' + (env.PORT || 3000)).replace(/\/+$/, '');
  return {
    port: Number(env.PORT || 3000), host: env.HOST || '127.0.0.1', siteUrl: siteUrl,
    dataDir: path.resolve(ROOT, env.DATA_DIR || 'data'), smtpUrl: env.SMTP_URL || '', mailFrom: env.MAIL_FROM || 'Kolabo <no-reply@localhost>',
    demoPassword: env.DEMO_PASSWORD || '', adminEmail: String(env.ADMIN_EMAIL || '').trim().toLowerCase(), adminPassword: env.ADMIN_PASSWORD || '',
    trustProxy: env.TRUST_PROXY === '1'
  };
}

// Only plain values travel from the browser into the rules.
function clean(o, depth) {
  const out = {};
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  Object.keys(o).slice(0, 80).forEach(function (k) {
    if (k.length > 60 || k === '__proto__' || k === 'constructor' || k === 'prototype') return;
    const v = o[k];
    if (typeof v === 'string') out[k] = v.slice(0, 5000);
    else if (typeof v === 'boolean') out[k] = v;
    else if (Array.isArray(v)) out[k] = v.slice(0, 40).filter(function (x) { return typeof x === 'string'; }).map(function (x) { return x.slice(0, 500); });
    else if (v && typeof v === 'object' && !depth) out[k] = clean(v, 1);
  });
  return out;
}

const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'], '/admin': ['admin.html', 'text/html; charset=utf-8'],
  '/css/app.css': ['css/app.css', 'text/css; charset=utf-8'], '/js/app.js': ['js/app.js', 'text/javascript; charset=utf-8']
};
// Web fonts are served from here because the page may not load anything from other sites.
fs.readdirSync(path.join(ROOT, 'public', 'fonts')).forEach(function (f) { if (f.endsWith('.woff2')) FILES['/fonts/' + f] = ['fonts/' + f, 'font/woff2']; });

async function createApp(cfg) {
  fs.mkdirSync(path.join(cfg.dataDir, 'backups'), { recursive: true });
  const store = openStore(path.join(cfg.dataDir, 'kolabo.db'));
  const mail = makeMail(store, cfg);
  const auth = makeAuth(store, mail);
  const secure = cfg.siteUrl.startsWith('https://');
  UI.site = cfg.siteUrl; UI.mailLive = mail.live; UI.mailList = mail.list;

  const tick = function () { K.setNow(Date.now() + (K.db().meta.offset || 0)); };

  // Keeps a generated password where only the server's owner can read it.
  function secretFile(name, value) {
    const file = path.join(cfg.dataDir, name);
    fs.writeFileSync(file, value + '\n', { mode: 0o600 });
    console.log('A password was generated and saved in ' + file);
  }

  async function demoHash() {
    let pw = cfg.demoPassword;
    if (!pw) { pw = 'kolabo-' + crypto.randomBytes(5).toString('hex'); secretFile('demo-password.txt', pw); }
    const bad = auth.passwordProblem(pw); if (bad) throw new Error('DEMO_PASSWORD: ' + bad);
    return auth.hashPassword(pw);
  }
  async function adminHash() {
    let pw = cfg.adminPassword;
    if (!pw) { pw = crypto.randomBytes(12).toString('base64url'); secretFile('admin-password.txt', pw); }
    const bad = auth.passwordProblem(pw); if (bad) throw new Error('ADMIN_PASSWORD: ' + bad);
    return auth.hashPassword(pw);
  }

  // Fills an empty database with the sample people and deals. admins: [{ id, hash }]
  function seed(sampleHash, admins) {
    Seed.build(Date.now());
    if (cfg.adminEmail) K.user('admin1').email = cfg.adminEmail;
    store.commit(function () {
      K.db().users.forEach(function (u) { if (u.role !== 'admin') auth.addLogin(u.id, sampleHash, true, true); });
      admins.forEach(function (a) { if (K.user(a.id)) auth.addLogin(a.id, a.hash, true, false); });
    });
  }

  if (store.isEmpty()) {
    seed(await demoHash(), [{ id: 'admin1', hash: await adminHash() }]);
    console.log('Sample data created. Admin sign-in: ' + K.user('admin1').email);
  } else if (cfg.demoPassword) {
    // A changed DEMO_PASSWORD applies to the sample people on the next start.
    store.sql.prepare('UPDATE logins SET passwordHash = ? WHERE isSample = 1').run(await demoHash());
  }

  // Notifications marked for email also go out by email (never to the invented sample addresses).
  function mailNew(from) {
    K.db().notifications.slice(from).forEach(function (n) {
      if (!n.email) return;
      const u = K.user(n.userId); if (!u) return;
      const i = auth.info(u.id); if (i.sample || !i.confirmed) return;
      mail.send(u.email, 'Kolabo: ' + (n.text.length > 70 ? n.text.slice(0, 70) + '…' : n.text), n.text + '\n\n' + cfg.siteUrl + '/' + n.link + '\n\nKolabo');
    });
  }
  function commit(noted, also) { store.commit(also); mailNew(noted); }
  function sweep() {
    tick(); const noted = K.db().notifications.length;
    try { K.sweep(); commit(noted); } catch (e) { store.rollback(); console.error('Deadline job failed:', e); }
  }
  function backup() {
    const dir = path.join(cfg.dataDir, 'backups');
    store.backup(path.join(dir, 'kolabo-' + new Date().toISOString().replace(/[:.]/g, '-') + '.db'));
    fs.readdirSync(dir).filter(function (f) { return f.endsWith('.db'); }).sort().slice(0, -20).forEach(function (f) { fs.unlinkSync(path.join(dir, f)); });
  }

  // ---------- sessions ----------
  const cookieName = function (realm) { return 'kolabo_' + realm; };
  function readCookie(req, name) {
    const m = new RegExp('(?:^|; )' + name + '=([^;]*)').exec(req.headers.cookie || '');
    return m ? m[1] : '';
  }
  const cookie = function (realm, value, maxAge) { return cookieName(realm) + '=' + value + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + Math.floor(maxAge) + (secure ? '; Secure' : ''); };
  function startSession(ctx, u) {
    const s = auth.startSession(u.id, ctx.realm);
    ctx.setCookie = cookie(ctx.realm, s.token, s.maxAge); ctx.token = s.token; ctx.uid = u.id;
  }
  function endSession(ctx) { auth.signOut(ctx.token); ctx.setCookie = cookie(ctx.realm, '', 0); ctx.token = ''; ctx.uid = null; }

  // ---------- sign-in actions (they need passwords, so they live here and not in the screens) ----------
  // Each may do slow work first and returns the quick part, which runs against the screens' state.
  const signedIn = function (ctx) { const u = ctx.uid && K.user(ctx.uid); if (!u) UI.fail('Please sign in again.'); return u; };
  const superAdmin = function (ctx) { const u = signedIn(ctx); if (u.role !== 'admin' || u.adminLevel !== 'super_admin') UI.fail('Only the super admin can do this.'); return u; };
  const home = function (realm) { return realm === 'admin' ? '#/admin' : '#/home'; };
  const SPECIAL = {
    'form:signin': async function (v, ctx) {
      const u = await auth.signIn(v, ctx.realm, ctx.ip);
      return function () { endSession(ctx); startSession(ctx, u); UI.go(home(ctx.realm)); };
    },
    'form:signup': async function (v, ctx) {
      if (ctx.realm !== 'user') UI.fail('Staff accounts are not created here.');
      auth.limitSignUp(ctx.ip);
      const bad = auth.passwordProblem(v.password, v.email); if (bad) UI.fail(bad);
      const hash = await auth.hashPassword(v.password);
      return function () {
        tick(); const noted = K.db().notifications.length;
        const u = K.signUp({ role: v.role, email: v.email, name: v.name, dob: v.dob, consent: v.consent === true, businessName: v.businessName, category: v.category, area: v.area, displayName: v.displayName, handle: v.handle, locale: ctx.lang });
        commit(noted, function () { auth.addLogin(u.id, hash, false, false); });
        endSession(ctx); startSession(ctx, u); auth.sendConfirm(u);
        UI.go('#/confirm'); UI.toast('Account created. Enter the code to confirm your email.');
      };
    },
    'form:confirm-email': function (v, ctx) { return function () { auth.confirmEmail(signedIn(ctx), v.code); UI.go('#/profile'); UI.toast('Email confirmed. Now finish your profile.'); }; },
    'act:resend-code': function (v, ctx) { return function () { auth.sendConfirm(signedIn(ctx), ctx.ip); UI.toast('A new code was sent.'); }; },
    'form:forgot': function (v, ctx) {
      return function () { auth.forgot(v.email, ctx.realm, ctx.ip); UI.go('#/reset?email=' + encodeURIComponent(String(v.email).trim())); UI.toast('If the account exists, a code was sent.'); };
    },
    'form:reset': async function (v, ctx) {
      await auth.reset(v, ctx.realm, ctx.ip);
      return function () { endSession(ctx); UI.go('#/login'); UI.toast('Password saved. Sign in with it.'); };
    },
    'form:change-password': async function (v, ctx) {
      const u = signedIn(ctx);
      if (auth.info(u.id).sample) UI.fail('This is a shared sample account, so its password cannot be changed here.');
      await auth.changePassword(u, v);
      return function () { startSession(ctx, u); UI.go(u.role === 'admin' ? '#/admin' : '#/profile'); UI.toast('Password changed.'); };
    },
    'act:signout': function (v, ctx) { return function () { endSession(ctx); UI.go('#/login'); }; },
    'act:clock': function (v, ctx) {
      return function () {
        superAdmin(ctx);
        const h = Number(v.h); if ([6, 24, 72].indexOf(h) < 0) UI.fail('Choose how far to move the clock.');
        K.db().meta.offset = (K.db().meta.offset || 0) + h * K.H; tick();
        const noted = K.db().notifications.length; K.sweep(); commit(noted);
        UI.toast('The clock moved ' + (h < 24 ? h + ' hours' : h / 24 + ' day(s)') + ' forward.');
      };
    },
    'form:reset-data': async function (v, ctx) {
      superAdmin(ctx);
      if (String(v.word).trim() !== 'RESET') UI.fail('Type RESET to confirm.');
      const sample = await demoHashKept();
      return function () {
        const me = superAdmin(ctx);
        const admins = store.sql.prepare('SELECT userId AS id, passwordHash AS hash FROM logins WHERE isSample = 0').all().filter(function (a) { const u = K.user(a.id); return u && u.role === 'admin'; });
        backup(); store.wipe(); auth.prep(); mail.prep(); seed(sample, admins);
        startSession(ctx, K.user(me.id)); UI.go('#/admin'); UI.toast('The sample data started again.');
      };
    }
  };
  // On reset the sample people keep the password they have now.
  async function demoHashKept() {
    const row = store.sql.prepare('SELECT passwordHash FROM logins WHERE isSample = 1 LIMIT 1').get();
    return row ? row.passwordHash : demoHash();
  }

  // ---------- one request from the browser ----------
  async function api(req, body, ip) {
    const realm = body.realm === 'admin' ? 'admin' : 'user';
    const ctx = { realm: realm, ip: ip, lang: body.lang === 'bn' ? 'bn' : 'en', token: readCookie(req, cookieName(realm)), uid: null, setCookie: '' };
    const data = clean(body.data);
    const key = (body.kind === 'act' || body.kind === 'form') ? body.kind + ':' + String(body.name || '').slice(0, 40) : '';
    let later = null, error = '';
    const found = auth.userOf(ctx.token, realm); ctx.uid = found ? found.id : null;
    if (key && SPECIAL[key]) {
      try { later = await SPECIAL[key](data, ctx); } catch (e) { if (!e.user) console.error(e); error = e.user ? e.message : 'Something went wrong. Try again.'; }
      // Someone may have signed out or been removed while the slow part ran.
      if (ctx.uid && !auth.userOf(ctx.token, realm) && key !== 'form:reset' && key !== 'form:change-password') ctx.uid = null;
    }

    // Everything from here on runs without waiting, so two people can never see each other's screen state.
    tick();
    const u = ctx.uid ? K.user(ctx.uid) : null;
    UI.begin({ uid: u ? u.id : null, realm: realm, lang: ctx.lang, tab: clean(body.tab), filters: clean(body.filters), confirmed: body.confirmed === true, emailConfirmed: u ? auth.info(u.id).confirmed : true, offset: K.db().meta.offset || 0 });
    UI.setPath(String(body.hash || '').slice(0, 300));
    if (error) UI.toast(error, 'bad');
    else if (key) {
      try {
        if (later) later();
        else {
          const fn = body.kind === 'act' ? UI.Actions[String(body.name)] : UI.Forms[String(body.name)];
          if (!fn) UI.fail('That action is not available.');
          if (!u) UI.fail('Please sign in again.');
          if (!UI.emailConfirmed) UI.fail('Confirm your email first.');
          if (ADMIN_ONLY.has(key) && u.role !== 'admin') UI.fail('Only Kolabo staff can do this.');
          const noted = K.db().notifications.length, recorded = K.db().adminActions.length;
          K.sweep(); fn(data); K.sweep();
          K.db().adminActions.slice(recorded).forEach(function (a) { a.ip = ip; });
          commit(noted);
        }
      } catch (e) {
        store.rollback();
        if (!e.user) console.error(e);
        UI.out = {}; UI.toast(e.user ? e.message : 'Something went wrong. Nothing was changed.', 'bad');
        if (e.message === 'Please sign in again.') { UI.uid = null; UI.go('#/login'); }
        else error = e.message;
      }
    }

    // Draw the page. An error or a question in a dialog leaves the page as it is, so nothing typed is lost.
    const out = Object.assign({}, UI.out);
    const keep = !!error || (!!out.modal && !out.go);
    if (!keep) {
      const me = ctx.uid ? K.user(ctx.uid) : null;
      UI.uid = me ? me.id : null; UI.emailConfirmed = me ? auth.info(me.id).confirmed : true;
      UI.drawing = body.nav === true || !!out.go;
      try { const page = UI.render(); out.title = page.title; out.html = page.html; commit(K.db().notifications.length); }
      finally { UI.drawing = false; }
      out.filters = UI.filters;
    }
    return { out: out, setCookie: ctx.setCookie };
  }

  // ---------- HTTP ----------
  const headers = {
    'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'X-Robots-Tag': 'noindex'
  };
  if (secure) headers['Strict-Transport-Security'] = 'max-age=15552000';
  function send(res, code, type, body, extra) {
    res.writeHead(code, Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-store' }, headers, extra || {}));
    res.end(body);
  }
  function readBody(req) {
    return new Promise(function (resolve, reject) {
      let size = 0; const parts = [];
      req.on('data', function (c) { size += c.length; if (size > 65536) { reject(new Error('too large')); req.destroy(); } else parts.push(c); });
      req.on('end', function () { resolve(Buffer.concat(parts).toString('utf8')); });
      req.on('error', reject);
    });
  }
  const server = http.createServer(async function (req, res) {
    try {
      const url = req.url.split('?')[0];
      const forwarded = cfg.trustProxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim();
      const ip = forwarded || req.socket.remoteAddress || '';
      if (req.method === 'POST' && url === '/api') {
        // A page on another site cannot send this header without permission, which is never given.
        const origin = req.headers.origin;
        if (req.headers['x-kolabo'] !== '1' || (origin && origin !== new URL(cfg.siteUrl).origin && origin !== 'http://' + req.headers.host)) return send(res, 403, 'text/plain', 'Refused');
        let body; try { body = JSON.parse(await readBody(req)); } catch (e) { return send(res, 400, 'text/plain', 'Bad request'); }
        if (!body || typeof body !== 'object') return send(res, 400, 'text/plain', 'Bad request');
        const r = await api(req, body, ip);
        return send(res, 200, 'application/json; charset=utf-8', JSON.stringify(r.out), r.setCookie ? { 'Set-Cookie': r.setCookie } : null);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'text/plain', 'Not allowed');
      if (url === '/healthz') { store.sql.prepare('SELECT 1').get(); return send(res, 200, 'text/plain', 'ok'); }
      const share = /^\/c\/([a-z0-9-]{1,40})\/?$/.exec(url);
      if (share) return send(res, 302, 'text/plain', '', { Location: '/#/c/' + share[1] });
      const file = Object.prototype.hasOwnProperty.call(FILES, url) ? FILES[url] : null;
      if (!file) return send(res, 404, 'text/plain', 'Not found');
      const keep = file[1] === 'font/woff2' ? { 'Cache-Control': 'public, max-age=2592000' } : null;
      return send(res, 200, file[1], fs.readFileSync(path.join(ROOT, 'public', file[0])), keep);
    } catch (e) {
      console.error(e);
      try { store.rollback(); } catch (e2) { console.error(e2); }
      if (!res.headersSent) send(res, 500, 'application/json', JSON.stringify({ toast: { text: 'Something went wrong on the server.', tone: 'bad' } }));
    }
  });

  sweep(); backup();
  const timers = [setInterval(sweep, 60e3), setInterval(function () { try { backup(); } catch (e) { console.error('Backup failed:', e); } }, 864e5)];
  timers.forEach(function (t) { t.unref(); });

  return {
    server: server, store: store, auth: auth,
    close: function () { timers.forEach(clearInterval); server.close(); server.closeAllConnections(); store.close(); }
  };
}

// node server/app.js --reset-admin   sets the admin's password from ADMIN_PASSWORD (if you are locked out).
async function resetAdmin(cfg) {
  const app = await createApp(cfg);
  const bad = app.auth.passwordProblem(cfg.adminPassword);
  if (bad) throw new Error('Set ADMIN_PASSWORD first. ' + bad);
  app.store.sql.prepare('UPDATE logins SET passwordHash = ? WHERE userId = ?').run(await app.auth.hashPassword(cfg.adminPassword), 'admin1');
  app.store.sql.prepare('DELETE FROM sessions WHERE userId = ?').run('admin1');
  app.close();
  console.log('Admin password changed for ' + K.user('admin1').email);
}

module.exports = { createApp: createApp, config: config };

if (require.main === module) {
  const cfg = config(process.env);
  if (process.argv.includes('--reset-admin')) resetAdmin(cfg).catch(function (e) { console.error(e.message); process.exit(1); });
  else createApp(cfg).then(function (app) {
    app.server.listen(cfg.port, cfg.host, function () { console.log('Kolabo is running at ' + cfg.siteUrl + ' (listening on ' + cfg.host + ':' + cfg.port + ')'); });
    ['SIGINT', 'SIGTERM'].forEach(function (s) { process.on(s, function () { app.close(); process.exit(0); }); });
  }).catch(function (e) { console.error(e); process.exit(1); });
}
