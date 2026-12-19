'use strict';
// Starts a real Kolabo server on a throwaway database and drives it the way the browser does.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp, config } = require('../server/app.js');
const K = require('../rules/core.js');

const DEMO = 'demo-password-1', ADMIN = 'admin-password-1';

async function start(dir) {
  const own = !dir; dir = dir || fs.mkdtempSync(path.join(os.tmpdir(), 'kolabo-test-'));
  const cfg = config({ DATA_DIR: dir, DEMO_PASSWORD: DEMO, ADMIN_PASSWORD: ADMIN, SITE_URL: 'http://localhost:3999' });
  const app = await createApp(cfg);
  await new Promise(function (ok) { app.server.listen(0, '127.0.0.1', ok); });
  const base = 'http://127.0.0.1:' + app.server.address().port;
  let n = 0;

  // One browser: keeps its own cookies and address.
  function visitor(realm) {
    const jar = {}; const ip = '10.0.0.' + (n += 1);
    const v = {
      realm: realm || 'user', hash: '#/home', ip: ip,
      async send(what) {
        const res = await fetch(base + '/api', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Kolabo': '1', Cookie: Object.entries(jar).map(function (e) { return e[0] + '=' + e[1]; }).join('; ') },
          body: JSON.stringify(Object.assign({ realm: v.realm, hash: v.hash, lang: 'en', tab: {}, filters: {} }, what))
        });
        const set = res.headers.get('set-cookie');
        if (set) { const m = /^([^=]+)=([^;]*)/.exec(set); if (m[2]) jar[m[1]] = m[2]; else delete jar[m[1]]; }
        const out = await res.json(); if (out.go) v.hash = out.go;
        return out;
      },
      go(hash, extra) { v.hash = hash; return v.send(Object.assign({ kind: 'page', nav: true }, extra)); },
      act(name, data, extra) { return v.send(Object.assign({ kind: 'act', name: name, data: data || {} }, extra)); },
      form(name, data, extra) { return v.send(Object.assign({ kind: 'form', name: name, data: data || {} }, extra)); },
      cookies: jar
    };
    return v;
  }
  async function signIn(email, password, realm) {
    const v = visitor(realm);
    const out = await v.form('signin', { email: email, password: password || (realm === 'admin' ? ADMIN : DEMO) });
    if (out.toast && out.toast.tone === 'bad') throw new Error(email + ': ' + out.toast.text);
    return v;
  }
  return {
    app: app, base: base, dir: dir, K: K, visitor: visitor, signIn: signIn, DEMO: DEMO, ADMIN: ADMIN,
    admin: function () { return signIn('admin@kolabo.demo', ADMIN, 'admin'); },
    // The newest code emailed to an address (email is off in tests, so messages wait in the outbox).
    code: function (email) { const row = app.store.sql.prepare('SELECT body FROM outbox WHERE toEmail = ? ORDER BY id DESC LIMIT 1').get(email); return row && /\b\d{6}\b/.exec(row.body)[0]; },
    stop: function () { app.close(); if (own) fs.rmSync(dir, { recursive: true, force: true }); }
  };
}
module.exports = { start: start };
