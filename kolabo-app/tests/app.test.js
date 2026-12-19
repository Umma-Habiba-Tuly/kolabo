// End-to-end tests: a real server, a throwaway database, requests exactly as the browser sends them.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
process.env.TZ = 'Asia/Dhaka';
const { start } = require('./helpers.js');

const ok = function (out) { assert.ok(!out.toast || out.toast.tone !== 'bad', out.toast && out.toast.text); return out; };
const refused = function (out, pattern) { assert.ok(out.toast && out.toast.tone === 'bad', 'expected a refusal, got ' + JSON.stringify(out.toast)); if (pattern) assert.match(out.toast.text, pattern); return out; };

// Every taka paid to Kolabo is either still held or was sent out.
function balanced(K) {
  const db = K.db(), sum = function (l) { return l.reduce(function (s, p) { return s + p.amount; }, 0); };
  assert.equal(sum(db.payments.filter(function (p) { return p.paidAt; })), sum(db.payments.filter(function (p) { return p.status === 'held'; })) + sum(db.transfers), 'money does not add up');
}

// A sample business sends a fresh cash offer to a sample creator, who accepts it. Returns the deal and both browsers.
async function newDeal(s, cash, extra, who) {
  const K = s.K, email = who || 'tasnia@kolabo.demo';
  const biz = await s.signIn('chaa@kolabo.demo'), cre = await s.signIn(email);
  const creatorId = K.userByEmail(email).id;
  const terms = Object.assign({ creator: creatorId, edit: '', p1: 'instagram', f1: 'short_video', n1: '', promoted: K.BIZ_CATS[0], compType: 'cash', cash: String(cash), dueDate: new Date(Date.now() + 8 * 864e5).toISOString().slice(0, 10), keepLive: '30', brief: 'Show the new winter menu and say where the shop is. Keep it friendly.' }, extra || {});
  const before = K.db().offers.length;
  const ask = await biz.form('offer-send', terms);
  assert.ok(ask.modal, 'sending asks for a confirmation: ' + JSON.stringify(ask.toast));
  assert.equal(K.db().offers.length, before, 'nothing is sent before confirming');
  ok(await biz.form('offer-send', terms, { confirmed: true }));
  const offer = K.db().offers[K.db().offers.length - 1];
  assert.equal(K.db().offers.length, before + 1);
  ok(await cre.act('offer-accept', { id: offer.id }));
  const deal = K.db().deals.find(function (d) { return d.offerId === offer.id; });
  assert.equal(deal.status, 'awaiting_start');
  return { biz: biz, cre: cre, dealId: deal.id, deal: function () { return K.deal(deal.id); }, pay: function (kind) { return K.db().payments.filter(function (p) { return p.dealId === deal.id && p.kind === (kind || 'deal'); }).pop(); } };
}
// One link for each post in the deal, as the delivery form sends them.
const links = function (K, dealId) {
  const v = { deal: dealId, labelled: true, receivedBarter: true };
  K.db().deliverables.filter(function (x) { return x.offerId === K.deal(dealId).offerId; }).forEach(function (x) { v['link_' + x.id] = 'https://www.instagram.com/reel/abc123'; });
  return v;
};

test('sign-up, email confirmation and the gate in front of it', async function () {
  const s = await start(); const K = s.K;
  const v = s.visitor();
  const form = { role: 'creator', name: 'Nadia Rahman', email: 'nadia@example.com', password: 'a-long-password', dob: '1999-04-02', consent: true, displayName: 'Nadia Eats', handle: '' };
  refused(await v.form('signup', Object.assign({}, form, { password: 'short' })), /10 characters/);
  refused(await v.form('signup', Object.assign({}, form, { dob: '2015-01-01' })), /18/);
  assert.equal(K.userByEmail('nadia@example.com'), undefined, 'a refused sign-up leaves nothing behind');
  const made = ok(await v.form('signup', form));
  assert.equal(made.go, '#/confirm'); assert.match(made.html, /Confirm your email/);
  assert.ok(v.cookies.kolabo_user);
  assert.match((await v.go('#/profile')).html, /Confirm your email/, 'nothing else opens before confirming');
  refused(await v.act('toggle-photo'), /Confirm your email/);
  refused(await v.form('confirm-email', { code: '000000' === s.code('nadia@example.com') ? '111111' : '000000' }), /wrong or has expired/);
  ok(await v.form('confirm-email', { code: s.code('nadia@example.com') }));
  assert.match((await v.go('#/profile')).html, /Nadia Eats/);
  refused(await s.visitor().form('signup', form), /already registered/);
  ok(await v.act('signout'));
  assert.ok(!v.cookies.kolabo_user);
  refused(await s.visitor().form('signin', { email: 'nadia@example.com', password: 'wrong-password-1' }), /do not match/);
  await s.signIn('NADIA@example.com', 'a-long-password');
  const stored = s.app.store.sql.prepare('SELECT passwordHash FROM logins WHERE userId = ?').get(K.userByEmail('nadia@example.com').id).passwordHash;
  assert.ok(stored.startsWith('scrypt$') && !stored.includes('a-long-password'), 'passwords are stored hashed');
  s.stop();
});

test('forgot password', async function () {
  const s = await start(); const K = s.K;
  const v = s.visitor();
  ok(await v.form('signup', { role: 'business', name: 'Rafi Karim', email: 'rafi@example.com', password: 'first-password-1', dob: '1990-01-01', consent: true, businessName: 'Rafi Bakes', category: K.BIZ_CATS[0], area: '' }));
  const other = s.visitor(); ok(await other.form('signin', { email: 'rafi@example.com', password: 'first-password-1' }));
  const a = ok(await s.visitor().form('forgot', { email: 'rafi@example.com' })), b = ok(await s.visitor().form('forgot', { email: 'nobody@example.com' }));
  assert.equal(a.toast.text, b.toast.text, 'the answer never says whether an account exists');
  assert.equal(s.code('nobody@example.com'), null);
  const w = s.visitor();
  refused(await w.form('reset', { email: 'rafi@example.com', code: '1', password: 'second-password-2' }), /wrong or has expired/);
  ok(await w.form('reset', { email: 'rafi@example.com', code: s.code('rafi@example.com'), password: 'second-password-2' }));
  assert.match((await other.go('#/profile')).html, /Sign in/, 'other devices are signed out');
  refused(await s.visitor().form('signin', { email: 'rafi@example.com', password: 'first-password-1' }), /do not match/);
  await s.signIn('rafi@example.com', 'second-password-2');
  ok(await s.visitor().form('forgot', { email: 'chaa@kolabo.demo' }));
  assert.equal(s.code('chaa@kolabo.demo'), null, 'shared sample accounts cannot be taken over by a reset code');
  refused(await (await s.signIn('chaa@kolabo.demo')).form('change-password', { current: s.DEMO, password: 'another-password-3' }), /sample account/);
  s.stop();
});

test('payment is held until approval, then released', async function () {
  const s = await start(); const K = s.K; balanced(K);
  const t = await newDeal(s, 3000);
  const p = t.pay();
  assert.equal(p.status, 'due');
  refused(await t.cre.form('pay', { id: p.id, method: 'bkash' }));
  assert.match((await t.biz.act('pay-open', { id: p.id })).modal, /SIMULATED/);
  ok(await t.biz.form('pay', { id: p.id, method: 'bkash' }));
  assert.equal(t.pay().status, 'held'); assert.equal(K.held(t.dealId), 3000); assert.equal(t.deal().status, 'in_progress');
  refused(await t.biz.form('pay', { id: p.id, method: 'bkash' }));
  refused(await t.biz.act('approve', { deal: t.dealId }));
  ok(await t.cre.form('deliver', links(K, t.dealId)));
  refused(await t.cre.act('approve', { deal: t.dealId }), /Only the business/);
  const stranger = await s.signIn('fitnest@kolabo.demo');
  refused(await stranger.act('approve', { deal: t.dealId }));
  assert.match((await stranger.go('#/deal/' + t.dealId)).html, /Not found/);
  ok(await t.biz.act('approve', { deal: t.dealId }));
  assert.equal(t.deal().status, 'completed'); assert.equal(t.pay().status, 'released'); assert.equal(K.held(t.dealId), 0);
  assert.equal(K.db().transfers.filter(function (x) { return x.dealId === t.dealId && x.kind === 'payout'; })[0].amount, 3000);
  balanced(K);
  s.stop();
});

test('refund by agreement splits the held money', async function () {
  const s = await start(); const K = s.K;
  const t = await newDeal(s, 3500);
  ok(await t.biz.form('pay', { id: t.pay().id, method: 'nagad' }));
  refused(await t.biz.form('refund', { deal: t.dealId, refund: '9999', note: 'We need to stop this campaign now.' }), /between/);
  ok(await t.biz.form('refund', { deal: t.dealId, refund: '3000', note: 'We need to stop this campaign now.' }));
  refused(await t.biz.act('cancel-answer', { deal: t.dealId, yes: '1' }));
  ok(await t.cre.act('cancel-answer', { deal: t.dealId, yes: '1' }));
  assert.equal(t.deal().status, 'cancelled');
  const out = K.db().transfers.filter(function (x) { return x.dealId === t.dealId; });
  assert.deepEqual(out.map(function (x) { return [x.kind, x.amount]; }).sort(), [['payout', 500], ['refund', 3000]]);
  balanced(K);
  s.stop();
});

test('a dispute holds the money until Kolabo decides', async function () {
  const s = await start(); const K = s.K;
  const t = await newDeal(s, 4000);
  ok(await t.biz.form('pay', { id: t.pay().id, method: 'bank' }));
  ok(await t.cre.form('deliver', links(K, t.dealId)));
  await t.biz.form('dispute', { deal: t.dealId, reason: 'not_as_agreed', statement: 'The reel does not show the winter menu at all.', files: '1' });
  assert.equal(t.deal().status, 'disputed');
  const ds = K.openDispute(t.dealId);
  refused(await t.biz.act('approve', { deal: t.dealId }));
  ok(await t.cre.form('dispute-answer', { id: ds.id, statement: 'The menu is shown from second ten onwards.', files: '0' }));
  const decision = { id: ds.id, finding: 'partly_upheld', outcome: 'complete', toCreator: '2500', amount: '0', owedBy: '', fault: 'none', note: 'The menu appears only briefly, so the payment is shared.' };
  refused(await t.biz.form('dispute-decide', decision), /staff/);
  refused(await s.visitor().form('dispute-decide', decision), /sign in/);
  const fake = s.visitor('admin'); fake.cookies.kolabo_admin = t.biz.cookies.kolabo_user;
  refused(await fake.form('dispute-decide', decision), /sign in/);
  const admin = await s.admin();
  refused(await admin.form('dispute-decide', Object.assign({}, decision, { toCreator: '9000' })), /creator can get/);
  ok(await admin.form('dispute-decide', decision));
  assert.equal(t.deal().status, 'completed'); assert.equal(K.held(t.dealId), 0);
  assert.deepEqual(K.db().transfers.filter(function (x) { return x.dealId === t.dealId; }).map(function (x) { return x.amount; }).sort(), [1500, 2500]);
  assert.ok(K.db().adminActions.some(function (a) { return a.targetId === ds.id && a.ip; }), 'the decision is on the record');
  balanced(K);
  s.stop();
});

test('a creator who keeps a product and never posts owes its value', async function () {
  const s = await start(); const K = s.K;
  const t = await newDeal(s, 1000, { compType: 'cash_and_barter', barterDesc: 'Tea gift box with two cups', barterValue: '1500', barterMethod: 'courier' }, 'samira@kolabo.demo');
  ok(await t.biz.form('pay', { id: t.pay().id, method: 'bkash' }));
  ok(await t.biz.form('product-sent', { deal: t.dealId, note: 'Sent with Pathao courier this morning.', proof: true }));
  ok(await t.cre.act('handover-answer', { deal: t.dealId, yes: '1' }));
  assert.equal(t.deal().status, 'in_progress');
  await t.cre.act('cancel-do', { deal: t.dealId });
  assert.equal(t.deal().status, 'cancelled');
  assert.equal(t.pay().status, 'refunded', 'the business gets the cash back');
  const value = t.pay('value');
  assert.equal(value.status, 'due'); assert.equal(value.amount, 1500);
  ok(await t.cre.form('pay', { id: value.id, method: 'bkash' }));
  assert.ok(K.db().transfers.some(function (x) { return x.dealId === t.dealId && x.kind === 'pass_on' && x.amount === 1500; }));
  balanced(K);
  s.stop();
});

test('unpaid product value becomes a dispute when the clock passes the deadline', async function () {
  const s = await start(); const K = s.K;
  const t = await newDeal(s, 0, { compType: 'barter', cash: '', barterDesc: 'Tea gift box with two cups', barterValue: '1500', barterMethod: 'courier' }, 'samira@kolabo.demo');
  ok(await t.biz.form('product-sent', { deal: t.dealId, note: 'Sent with Pathao courier this morning.', proof: true }));
  ok(await t.cre.act('handover-answer', { deal: t.dealId, yes: '1' }));
  await t.cre.act('cancel-do', { deal: t.dealId });
  refused(await t.biz.act('clock', { h: '72' }), /super admin/);
  const admin = await s.admin();
  for (let i = 0; i < 3; i += 1) ok(await admin.act('clock', { h: '72' }));
  const ds = K.openDispute(t.dealId);
  assert.ok(ds, 'a dispute was opened automatically'); assert.equal(ds.reason, 'product_kept');
  assert.equal(t.deal().status, 'disputed');
  s.stop();
});

test('the two doors, and requests from elsewhere', async function () {
  const s = await start();
  refused(await s.visitor().form('signin', { email: 'admin@kolabo.demo', password: s.ADMIN }), /do not match/);
  refused(await s.visitor('admin').form('signin', { email: 'chaa@kolabo.demo', password: s.DEMO }), /do not match/);
  const front = await (await fetch(s.base + '/')).text();
  assert.ok(!/admin/i.test(front));
  assert.ok(!/admin/i.test((await s.visitor().go('#/login')).html), 'the public sign-in does not mention admin');
  assert.match((await s.visitor().go('#/admin/users')).html, /Sign in/);
  assert.match((await (await s.signIn('chaa@kolabo.demo')).go('#/admin/users')).html, /Not found/);
  const res = await fetch(s.base + '/api', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(res.status, 403);
  const foreign = await fetch(s.base + '/api', { method: 'POST', headers: { 'X-Kolabo': '1', Origin: 'https://elsewhere.example' }, body: '{}' });
  assert.equal(foreign.status, 403);
  for (const p of ['/../server/app.js', '/data/kolabo.db', '/.env', '/js/../../package.json']) assert.equal((await fetch(s.base + p)).status, 404, p);
  assert.equal((await fetch(s.base + '/healthz')).status, 200);
  const share = await fetch(s.base + '/c/tasnias-table', { redirect: 'manual' });
  assert.equal(share.status, 302); assert.equal(share.headers.get('location'), '/#/c/tasnias-table');
  const bad = s.visitor(); refused(await bad.act('__proto__'), /not available/); refused(await bad.form('constructor'), /not available/);
  const evil = await s.signIn('chaa@kolabo.demo');
  ok(await evil.form('business-profile', { description: '<img src=x onerror=alert(1)>' }));
  assert.ok(!(await evil.go('#/profile')).html.includes('<img src=x'));
  for (let i = 0; i < 8; i += 1) await evil.form('signin', { email: 'fitnest@kolabo.demo', password: 'guess-number-' + i });
  refused(await evil.form('signin', { email: 'fitnest@kolabo.demo', password: s.DEMO }), /Too many/);
  s.stop();
});

test('data survives a restart; the super admin can start the sample data again', async function () {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kolabo-test-'));
  let s = await start(dir);
  ok(await s.visitor().form('signup', { role: 'creator', name: 'Kept Person', email: 'kept@example.com', password: 'kept-password-1', dob: '1998-01-01', consent: true, displayName: 'Kept', handle: 'kept-one' }));
  const t = await newDeal(s, 3200);
  ok(await t.biz.form('pay', { id: t.pay().id, method: 'bkash' }));
  const cookies = t.biz.cookies, dealId = t.dealId;
  s.app.close();
  s = await start(dir);
  assert.ok(s.K.userByEmail('kept@example.com'));
  assert.equal(s.K.held(dealId), 3200);
  const again = s.visitor(); Object.assign(again.cookies, cookies);
  assert.match((await again.go('#/deal/' + dealId)).html, /Kolabo/, 'still signed in');
  balanced(s.K);
  const admin = await s.admin();
  refused(await admin.form('reset-data', { word: 'no' }), /RESET/);
  ok(await admin.form('reset-data', { word: 'RESET' }));
  assert.equal(s.K.userByEmail('kept@example.com'), undefined);
  assert.equal(s.K.deal(dealId) && s.K.held(dealId) === 3200, undefined);
  assert.match((await admin.go('#/admin')).html, /Waiting for an admin/, 'the admin stays signed in');
  await s.admin(); await s.signIn('chaa@kolabo.demo');
  assert.ok(fs.readdirSync(path.join(dir, 'backups')).length >= 1);
  balanced(s.K);
  s.app.close(); fs.rmSync(dir, { recursive: true, force: true });
});
