/* Sign-in: passwords, sessions, email codes and limits on guessing.
   Two separate doors ("realms"): "user" for creators and businesses, "admin" for Kolabo staff. Each has its own
   cookie, and the front door never says that an email belongs to an admin. */
'use strict';
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const K = require('../rules/core.js');

const MIN = 60e3, DAY = 864e5, COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const SESSION_MS = { user: 14 * DAY, admin: 12 * 60 * MIN };
const sha = function (s) { return crypto.createHash('sha256').update(s).digest('hex'); };
function fail(msg) { const e = new Error(msg); e.user = true; throw e; }

async function hashPassword(pw) { const salt = crypto.randomBytes(16); return 'scrypt$' + salt.toString('base64') + '$' + (await scrypt(pw.normalize('NFKC'), salt, 32, COST)).toString('base64'); }
async function checkPassword(pw, stored) {
  const p = String(stored).split('$'), want = Buffer.from(p[2], 'base64');
  return crypto.timingSafeEqual(await scrypt(String(pw).normalize('NFKC'), Buffer.from(p[1], 'base64'), 32, COST), want);
}
function passwordProblem(pw, email) {
  pw = String(pw || '');
  if (pw.length < 10) return 'Use a password of at least 10 characters.';
  if (pw.length > 200) return 'That password is too long.';
  if (/^(.)\1+$/.test(pw) || /^(1234567890|0123456789|password\d*|qwertyuiop)/i.test(pw)) return 'That password is too easy to guess.';
  if (email && pw.toLowerCase() === String(email).toLowerCase()) return 'Do not use your email as your password.';
  return '';
}

// Limits how often something can be tried, in memory.
function limiter() {
  const hits = new Map();
  return {
    take: function (key, max, ms) {
      const now = Date.now(), list = (hits.get(key) || []).filter(function (t) { return t > now - ms; });
      if (list.length >= max) fail('Too many tries. Wait ' + Math.max(1, Math.ceil((list[0] + ms - now) / MIN)) + ' minute(s) and try again.');
      list.push(now); hits.set(key, list);
      if (hits.size > 20000) hits.forEach(function (v, k) { if (v[v.length - 1] < now - 60 * MIN) hits.delete(k); });
    },
    clear: function (key) { hits.delete(key); }
  };
}

module.exports = function (store, mail) {
  const sql = store.sql, limit = limiter();
  const S = {}; // statements are prepared again after "reset sample data" rebuilds the tables
  function prep() {
    S.login = sql.prepare('SELECT * FROM logins WHERE userId = ?');
    S.addLogin = sql.prepare('INSERT INTO logins (userId, passwordHash, emailConfirmedAt, isSample) VALUES (?, ?, ?, ?)');
    S.setPw = sql.prepare('UPDATE logins SET passwordHash = ?, emailConfirmedAt = coalesce(emailConfirmedAt, ?) WHERE userId = ?');
    S.confirm = sql.prepare('UPDATE logins SET emailConfirmedAt = ? WHERE userId = ?');
    S.addSession = sql.prepare('INSERT INTO sessions (tokenHash, userId, realm, expiresAt) VALUES (?, ?, ?, ?)');
    S.session = sql.prepare('SELECT * FROM sessions WHERE tokenHash = ? AND realm = ?');
    S.endSession = sql.prepare('DELETE FROM sessions WHERE tokenHash = ?');
    S.endAll = sql.prepare('DELETE FROM sessions WHERE userId = ?');
    S.old = sql.prepare('DELETE FROM sessions WHERE expiresAt < ?');
    S.putCode = sql.prepare('INSERT INTO email_codes (userId, purpose, codeHash, expiresAt, tries, sentAt) VALUES (?, ?, ?, ?, 0, ?) ON CONFLICT (userId, purpose) DO UPDATE SET codeHash = excluded.codeHash, expiresAt = excluded.expiresAt, tries = 0, sentAt = excluded.sentAt');
    S.code = sql.prepare('SELECT * FROM email_codes WHERE userId = ? AND purpose = ?');
    S.tryCode = sql.prepare('UPDATE email_codes SET tries = tries + 1 WHERE userId = ? AND purpose = ?');
    S.endCode = sql.prepare('DELETE FROM email_codes WHERE userId = ? AND purpose = ?');
  }
  prep();
  let dummy; hashPassword('not a real password').then(function (h) { dummy = h; });

  const auth = { prep: prep, passwordProblem: passwordProblem, hashPassword: hashPassword };
  const realmOf = function (u) { return u.role === 'admin' ? 'admin' : 'user'; };

  auth.startSession = function (userId, realm) {
    const token = crypto.randomBytes(32).toString('base64url');
    S.old.run(Date.now()); S.addSession.run(sha(token), userId, realm, Date.now() + SESSION_MS[realm]);
    return { token: token, maxAge: SESSION_MS[realm] / 1000 };
  };
  auth.userOf = function (token, realm) {
    if (!token) return null;
    const s = S.session.get(sha(token), realm); if (!s || s.expiresAt < Date.now()) return null;
    const u = K.user(s.userId); return u && u.status !== 'removed' && realmOf(u) === realm ? u : null;
  };
  auth.signOut = function (token) { if (token) S.endSession.run(sha(token)); };
  auth.info = function (userId) { const l = S.login.get(userId); return { confirmed: !!(l && l.emailConfirmedAt), sample: !!(l && l.isSample) }; };
  auth.addLogin = function (userId, hash, confirmed, sample) { S.addLogin.run(userId, hash, confirmed ? Date.now() : null, sample ? 1 : 0); };

  auth.signIn = async function (v, realm, ip) {
    const email = String(v.email || '').trim().toLowerCase();
    limit.take('in:' + ip, 40, 15 * MIN); limit.take('in:' + ip + ':' + email, 8, 15 * MIN); limit.take('in:' + email, 30, 60 * MIN);
    const u = K.userByEmail(email), l = u && S.login.get(u.id);
    const good = await checkPassword(v.password || '', l ? l.passwordHash : dummy || await hashPassword('x'));
    if (!good || !u || !l || u.status === 'removed' || realmOf(u) !== realm) fail('That email and password do not match.');
    limit.clear('in:' + ip + ':' + email);
    return u;
  };

  function sendCode(u, purpose) {
    const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    S.putCode.run(u.id, purpose, sha(u.id + purpose + code), Date.now() + 30 * MIN, Date.now());
    const line = purpose === 'confirm' ? ['Your Kolabo code: ' + code, 'Enter this code on Kolabo to confirm your email address:'] : ['Reset your Kolabo password', 'Enter this code on Kolabo to choose a new password:'];
    mail.send(u.email, line[0], 'Hello ' + u.name + ',\n\n' + line[1] + '\n\n    ' + code + '\n\nThe code works for 30 minutes. If you did not ask for it, you can ignore this email.\n\nKolabo');
  }
  function useCode(u, purpose, code) {
    const c = u && S.code.get(u.id, purpose);
    if (!c || c.expiresAt < Date.now() || c.tries >= 5) fail('That code is wrong or has expired. Ask for a new one.');
    S.tryCode.run(u.id, purpose);
    if (!crypto.timingSafeEqual(Buffer.from(c.codeHash), Buffer.from(sha(u.id + purpose + String(code || '').replace(/\D/g, ''))))) fail('That code is wrong or has expired. Ask for a new one.');
    S.endCode.run(u.id, purpose);
  }
  auth.limitSignUp = function (ip) { limit.take('up:' + ip, 10, 60 * MIN); };
  auth.sendConfirm = function (u, ip) { if (ip) { limit.take('code:' + u.id, 4, 60 * MIN); } sendCode(u, 'confirm'); };
  auth.confirmEmail = function (u, code) { useCode(u, 'confirm', code); S.confirm.run(Date.now(), u.id); };
  // Same answer whether or not the email exists, so nobody can use it to find out who has an account.
  auth.forgot = function (email, realm, ip) {
    email = String(email || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) fail('Enter a valid email.');
    limit.take('forgot:' + ip, 10, 60 * MIN); limit.take('forgot:' + email, 4, 60 * MIN);
    const u = K.userByEmail(email);
    if (u && u.status !== 'removed' && realmOf(u) === realm && !auth.info(u.id).sample) sendCode(u, 'reset');
  };
  auth.reset = async function (v, realm, ip) {
    limit.take('reset:' + ip, 20, 60 * MIN);
    const bad = passwordProblem(v.password, v.email); if (bad) fail(bad);
    const found = K.userByEmail(v.email), u = found && realmOf(found) === realm ? found : null;
    const hash = await hashPassword(v.password);
    useCode(u, 'reset', v.code);
    S.setPw.run(hash, Date.now(), u.id); S.endAll.run(u.id);
    return u;
  };
  auth.changePassword = async function (u, v) {
    limit.take('change:' + u.id, 8, 15 * MIN);
    if (!await checkPassword(v.current || '', S.login.get(u.id).passwordHash)) fail('Your current password is not right.');
    const bad = passwordProblem(v.password, u.email); if (bad) fail(bad);
    S.setPw.run(await hashPassword(v.password), Date.now(), u.id); S.endAll.run(u.id);
  };
  return auth;
};
