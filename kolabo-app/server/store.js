/* The database. One SQLite file with one real table per kind of record.
   The rules in rules/core.js work on plain objects in memory. After every request, commit() writes
   exactly the rows that changed, in one transaction. If a rule refuses an action, rollback() puts the
   memory back to what the database holds, so nothing is ever half done.
   One server process owns the file. Moving to several servers later means moving this file to Postgres. */
'use strict';
const { DatabaseSync } = require('node:sqlite');
const K = require('../rules/core.js');

// t = text, n = number, b = true/false, j = list or small object, u = reference to users(id)
const TABLES = {
  users: { key: ['id'], cols: { id: 't', role: 't', adminLevel: 't', email: 't', name: 't', phone: 't', dob: 't', locale: 't', status: 't', statusReason: 't', createdAt: 'n', termsAcceptedAt: 'n', lastActiveAt: 'n' } },
  creators: { key: ['userId'], cols: { userId: 'u', handle: 't', displayName: 't', color: 't', hasPhoto: 'b', summary: 't', city: 't', area: 't', categories: 'j', language: 't', acceptsBarter: 'b', minCashOffer: 'n', payoutMethod: 't', payoutNumber: 't', paused: 'b', listedAt: 'n' } },
  businesses: { key: ['userId'], cols: { userId: 'u', businessName: 't', color: 't', hasLogo: 'b', category: 't', city: 't', area: 't', address: 't', pageUrl: 't', website: 't', description: 't', contactPerson: 't', hideName: 'b', verification: 't', verifiedAt: 'n', verificationExpiresAt: 'n' } },
  accounts: { name: 'platform_accounts', key: ['id'], cols: { id: 't', creatorId: 'u', platform: 't', handle: 't', url: 't', followersSelf: 'n', followersChecked: 'n', typicalViews: 'n', audCity: 't', audCityPct: 'n', audFemalePct: 'n', audCheckedAt: 'n', state: 't', checkedAt: 'n', checkExpiresAt: 'n', ownershipAt: 'n', firstVerifiedAt: 'n', rejection: 't', rejectionNote: 't' } },
  prices: { key: ['id'], cols: { id: 't', creatorId: 'u', platform: 't', format: 't', price: 'n' } },
  portfolio: { key: ['id'], cols: { id: 't', creatorId: 'u', source: 't', dealId: 't', title: 't', brand: 't', url: 't', at: 'n' } },
  verifs: { name: 'verification_requests', key: ['id'], cols: { id: 't', subjectType: 't', accountId: 't', businessId: 'u', creatorId: 'u', requestType: 't', method: 't', code: 't', insights: 'b', status: 't', rejection: 't', adminNote: 't', followers: 'n', views: 'j', typicalViews: 'n', topCity: 't', cityPct: 'n', femalePct: 'n', reviewedBy: 'u', reviewedAt: 'n', submittedAt: 'n', prevState: 't' } },
  offers: { key: ['id'], cols: { id: 't', businessId: 'u', creatorId: 'u', version: 'n', status: 't', promoted: 't', compType: 't', cash: 'n', barterDesc: 't', barterValue: 'n', barterMethod: 't', dueDate: 'n', keepLive: 'n', repost: 'b', disclosure: 'b', promoCode: 't', brief: 't', counterCash: 'n', counterDue: 'n', counterNote: 't', declineReason: 't', createdAt: 'n', sentAt: 'n', expiresAt: 'n', respondedAt: 'n', lockedAt: 'n', copiedFrom: 't' } },
  deliverables: { key: ['id'], cols: { id: 't', offerId: 'offers', position: 'n', platform: 't', format: 't', note: 't', postUrl: 't', screenshot: 'b', submittedAt: 'n', submissions: 'n', results: 'j' } },
  deals: { key: ['id'], cols: { id: 't', offerId: 'offers', businessId: 'u', creatorId: 'u', status: 't', statusBeforeDispute: 't', dueDate: 'n', stageAt: 'n', lateNotified: 'b', extension: 'j', bizExtCount: 'n', fixUsed: 'b', fixNote: 't', fixNotMade: 'b', cancelProposal: 'j', refundAsksBusiness: 'n', refundAsksCreator: 'n', acceptedAt: 'n', startedAt: 'n', firstDeliveredAt: 'n', firstDeliveredOnTime: 'b', approvedAt: 'n', approvalType: 't', completedAt: 'n', cancelledAt: 'n', cancelledBy: 't', cancelReason: 't', fault: 't', endedAt: 'n', reviewsClosed: 'b' } },
  payments: { key: ['id'], cols: { id: 't', dealId: 'deals', disputeId: 't', kind: 't', payerId: 'u', payeeId: 'u', amount: 'n', dueAt: 'n', method: 't', reference: 't', status: 't', paidAt: 'n', onTime: 'b', toCreator: 'n', toBusiness: 'n', settledAt: 'n' } },
  transfers: { key: ['id'], cols: { id: 't', dealId: 'deals', paymentId: 'payments', kind: 't', toId: 'u', amount: 'n', method: 't', reference: 't', at: 'n' }, forever: true },
  handovers: { key: ['id'], cols: { id: 't', dealId: 'deals', method: 't', status: 't', sentNote: 't', sentProof: 'b', sentAt: 'n', respondedAt: 'n', resendUsed: 'b', resendHandled: 'b' } },
  reviews: { key: ['id'], cols: { id: 't', dealId: 'deals', authorId: 'u', subjectId: 'u', stars: 'n', text: 't', status: 't', submittedAt: 'n', publishedAt: 'n', replyText: 't', replyAt: 'n', hiddenReason: 't', hiddenBy: 'u', hiddenAt: 'n' } },
  disputes: { key: ['id'], cols: { id: 't', dealId: 'deals', openedBy: 'u', bySystem: 'b', claimantId: 'u', respondentId: 'u', reason: 't', statement: 't', responseStatement: 't', responseDueAt: 'n', respondedAt: 'n', status: 't', decisionTargetAt: 'n', finding: 't', dealOutcome: 't', newDueDate: 'n', fault: 't', heldToCreator: 'n', heldToBusiness: 'n', amountOwed: 'n', owedBy: 'u', complyBy: 'n', decisionNote: 't', compliance: 't', decidedBy: 'u', decidedAt: 'n', markCleared: 'b', createdAt: 'n' } },
  evidence: { key: ['id'], cols: { id: 't', disputeId: 'disputes', by: 'u', note: 't', at: 'n' } },
  reports: { name: 'abuse_reports', key: ['id'], cols: { id: 't', reporterId: 'u', targetType: 't', targetId: 't', reason: 't', note: 't', status: 't', handledBy: 'u', handledAt: 'n', resolutionNote: 't', at: 'n' } },
  blocks: { key: ['id'], cols: { id: 't', blockerId: 'u', blockedId: 'u', at: 'n' } },
  notifications: { key: ['id'], cols: { id: 't', userId: 'u', text: 't', link: 't', email: 'b', readAt: 'n', at: 'n' } },
  timeline: { name: 'timeline_events', key: ['id'], cols: { id: 't', offerId: 'offers', dealId: 't', actorId: 'u', role: 't', type: 't', note: 't', data: 'j', at: 'n' }, forever: true },
  adminActions: { name: 'admin_actions', key: ['id'], cols: { id: 't', adminId: 'u', type: 't', targetType: 't', targetId: 't', reason: 't', before: 'j', after: 'j', ip: 't', at: 'n' }, forever: true },
  views: { name: 'profile_views', key: ['creatorId', 'day'], cols: { creatorId: 'u', day: 't', views: 'n' } }
};
const SQLTYPE = { n: 'REAL', b: 'INTEGER' };
const q = function (s) { return '"' + s + '"'; };

function open(file) {
  const sql = new DatabaseSync(file);
  sql.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  const T = Object.keys(TABLES).map(function (coll) { const t = TABLES[coll]; return { coll: coll, name: t.name || coll, key: t.key, cols: t.cols, names: Object.keys(t.cols), forever: !!t.forever, rows: new Map() }; });

  function createTables() {
    T.forEach(function (t) {
      const refs = { u: 'users', offers: 'offers', deals: 'deals', payments: 'payments', disputes: 'disputes' };
      const cols = t.names.map(function (c) { const k = t.cols[c], ref = refs[k]; return q(c) + ' ' + (SQLTYPE[k] || 'TEXT') + (ref ? ' REFERENCES ' + q(ref) + ' DEFERRABLE INITIALLY DEFERRED' : ''); });
      sql.exec('CREATE TABLE IF NOT EXISTS ' + q(t.name) + ' (' + cols.join(', ') + ', PRIMARY KEY (' + t.key.map(q).join(', ') + '))');
      if (t.forever) ['UPDATE', 'DELETE'].forEach(function (op) { sql.exec('CREATE TRIGGER IF NOT EXISTS ' + q(t.name + '_no_' + op.toLowerCase()) + ' BEFORE ' + op + ' ON ' + q(t.name) + " BEGIN SELECT RAISE(ABORT, 'these records can never be changed'); END"); });
    });
    sql.exec('CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (lower(email)); CREATE UNIQUE INDEX IF NOT EXISTS creators_handle ON creators (handle);');
    sql.exec('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS logins (userId TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED, passwordHash TEXT NOT NULL, emailConfirmedAt REAL, isSample INTEGER NOT NULL DEFAULT 0)');
    sql.exec('CREATE TABLE IF NOT EXISTS sessions (tokenHash TEXT PRIMARY KEY, userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED, realm TEXT NOT NULL, expiresAt REAL NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS email_codes (userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED, purpose TEXT NOT NULL, codeHash TEXT NOT NULL, expiresAt REAL NOT NULL, tries INTEGER NOT NULL DEFAULT 0, sentAt REAL NOT NULL, PRIMARY KEY (userId, purpose))');
    sql.exec('CREATE TABLE IF NOT EXISTS outbox (id INTEGER PRIMARY KEY, toEmail TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL, status TEXT NOT NULL, at REAL NOT NULL)');
  }

  const toSql = function (t, row) {
    Object.keys(row).forEach(function (c) { if (!t.cols[c]) throw new Error('No column for ' + t.name + '.' + c); });
    return t.names.map(function (c) { const v = row[c], k = t.cols[c]; return v === undefined || v === null ? null : k === 'b' ? (v ? 1 : 0) : k === 'j' ? JSON.stringify(v) : v; });
  };
  const fromSql = function (t, r) {
    const o = {}; t.names.forEach(function (c) { const v = r[c], k = t.cols[c]; o[c] = v === null ? null : k === 'b' ? v === 1 : k === 'j' ? JSON.parse(v) : v; }); return o;
  };
  const keyOf = function (t, row) { return t.key.map(function (k) { return row[k]; }).join('|'); };
  let metaText = '';

  function prepare() {
    T.forEach(function (t) {
      const set = t.names.filter(function (c) { return t.key.indexOf(c) < 0; }).map(function (c) { return q(c) + ' = excluded.' + q(c); }).join(', ');
      t.put = sql.prepare('INSERT INTO ' + q(t.name) + ' (' + t.names.map(q).join(', ') + ') VALUES (' + t.names.map(function () { return '?'; }).join(', ') + ')' + (t.forever ? '' : ' ON CONFLICT (' + t.key.map(q).join(', ') + ') DO UPDATE SET ' + set));
      t.del = sql.prepare('DELETE FROM ' + q(t.name) + ' WHERE ' + t.key.map(function (k) { return q(k) + ' = ?'; }).join(' AND '));
    });
  }
  function tx(fn) { sql.exec('BEGIN IMMEDIATE'); try { const r = fn(); sql.exec('COMMIT'); return r; } catch (e) { try { sql.exec('ROLLBACK'); } catch (e2) { /* already rolled back */ } throw e; } }

  const store = { sql: sql, version: 1, tx: tx };
  // Fill memory from the database.
  store.load = function () {
    const db = K.empty();
    sql.prepare('SELECT key, value FROM meta').all().forEach(function (m) { db.meta[m.key] = JSON.parse(m.value); });
    T.forEach(function (t) { t.rows = new Map(); db[t.coll] = sql.prepare('SELECT * FROM ' + q(t.name) + ' ORDER BY rowid').all().map(function (r) { const o = fromSql(t, r); t.rows.set(keyOf(t, o), JSON.stringify(o)); return o; }); });
    metaText = JSON.stringify(Object.assign({}, db.meta, { now: 0 }));
    K.load(db); store.version += 1;
  };
  store.rollback = function () {
    const db = K.empty(); db.meta = Object.assign(JSON.parse(metaText), { now: K.now() });
    T.forEach(function (t) { db[t.coll] = Array.from(t.rows.values(), function (s) { return JSON.parse(s); }); });
    K.load(db);
  };
  // Write every row that changed since the last commit. "also" runs inside the same transaction.
  store.commit = function (also) {
    const db = K.db(), changes = [];
    T.forEach(function (t) {
      const seen = new Set();
      db[t.coll].forEach(function (row) { const k = keyOf(t, row), s = JSON.stringify(row); seen.add(k); if (t.rows.get(k) !== s) changes.push({ t: t, k: k, s: s, vals: toSql(t, row) }); });
      if (seen.size !== t.rows.size) t.rows.forEach(function (s, k) { if (!seen.has(k)) changes.push({ t: t, k: k, gone: JSON.parse(s) }); });
    });
    const meta = JSON.stringify(Object.assign({}, db.meta, { now: 0 })), metaChanged = meta !== metaText;
    if (!changes.length && !metaChanged && !also) return 0;
    try {
      tx(function () {
        changes.forEach(function (c) { if (c.gone) c.t.del.run.apply(c.t.del, c.t.key.map(function (k) { return c.gone[k]; })); else c.t.put.run.apply(c.t.put, c.vals); });
        if (metaChanged) { const put = sql.prepare('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value'); const m = JSON.parse(meta); Object.keys(m).forEach(function (k) { put.run(k, JSON.stringify(m[k])); }); }
        if (also) also();
      });
    } catch (e) { store.rollback(); throw e; }
    changes.forEach(function (c) { if (c.gone) c.t.rows.delete(c.k); else c.t.rows.set(c.k, c.s); });
    metaText = meta; if (changes.length) store.version += 1;
    return changes.length;
  };
  store.isEmpty = function () { return sql.prepare('SELECT count(*) AS n FROM users').get().n === 0; };
  store.backup = function (to) { sql.prepare('VACUUM INTO ?').run(to); };
  // Empties everything. Only used by "reset sample data", after a backup.
  store.wipe = function () {
    sql.exec('PRAGMA foreign_keys = OFF');
    tx(function () { ['outbox', 'email_codes', 'sessions', 'logins', 'meta'].concat(T.map(function (t) { return t.name; })).forEach(function (n) { sql.exec('DROP TABLE ' + q(n)); }); createTables(); });
    sql.exec('PRAGMA foreign_keys = ON'); prepare(); store.load();
  };
  store.close = function () { sql.close(); };

  createTables(); prepare(); store.load();
  return store;
}
module.exports = { open: open, TABLES: TABLES };
