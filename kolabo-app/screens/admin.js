/* Kolabo screens: the admin area. Every action here needs a written reason and lands in the action record. */
'use strict';
const window = require('./scope.js');
(function () {
  const K = window.Kolabo, UI = window.UI, V = window.KolaboViews;
  const h = UI.h, t = UI.t, money = UI.money, A = UI.Actions, F = UI.Forms;
  const db = function () { return K.db(); };
  const AD = window.KolaboAdmin = {};
  const R = { role: 'admin' };
  const lc = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); };
  function userLink(uid) { const u = K.user(uid); return u ? '<a href="#/admin/user/' + h(uid) + '">' + h(K.displayName(uid)) + '</a>' : 'Former user'; }
  function table(head, rows, empty) { return rows.length ? '<div class="tablewrap"><table class="table"><thead><tr>' + head.map(function (x) { return '<th>' + h(t(x)) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>' : '<div class="card"><p class="muted">' + h(t(empty)) + '</p></div>'; }
  function tile(v, label, href, tone, sub) { return '<a class="tile ' + (tone || '') + '" href="' + h(href || '#/admin') + '"><b>' + h(v) + '</b><span>' + h(t(label)) + '</span>' + (sub ? '<i>' + h(t(sub)) + '</i>' : '') + '</a>'; }

  // ---------- dashboard ----------
  UI.route('/admin', function () {
    const days = Number(UI.curTab('period', '30')), x = K.dashboard(days);
    const stageRows = Object.keys(x.stages).map(function (s) { return '<tr><td>' + UI.st('deal', s) + '</td><td class="num">' + x.stages[s] + '</td></tr>'; });
    return { title: 'Dashboard', html: '<h3 class="sect">' + h(t('Waiting for an admin')) + '</h3><div class="tiles">'
      + tile(x.verifWaiting, 'Verification requests', '#/admin/verifications', x.overdueVerifs ? 'bad' : x.verifWaiting ? 'wait' : '', x.verifWaiting ? 'oldest ' + x.verifOldestH + 'h' + (x.overdueVerifs ? ' · ' + x.overdueVerifs + ' over 48h' : '') : 'none waiting')
      + tile(x.openDisputes, 'Open disputes', '#/admin/disputes', x.overdueDisputes ? 'bad' : x.openDisputes ? 'wait' : '', x.openDisputes ? 'oldest ' + x.disputesOldestH + 'h' + (x.overdueDisputes ? ' · ' + x.overdueDisputes + ' past target' : '') : 'none open')
      + tile(x.openReports, 'Abuse reports', '#/admin/reports', x.openReports ? 'wait' : '')
      + tile(x.unpaidDecisions, 'Overdue settlements', '#/admin/disputes', x.unpaidDecisions ? 'bad' : '', 'New offers are blocked until payment')
      + tile(x.lateNow, 'Overdue posts', '#/admin/deals', x.lateNow ? 'wait' : '')
      + tile(x.paymentsOverdue, 'Overdue payments', '#/admin/money', x.paymentsOverdue ? 'wait' : '') + tile(money(x.heldNow), 'Balance at Kolabo', '#/admin/money', 'ok', 'Pending approval, refund or dispute resolution') + '</div>'
      + '<h3 class="sect">' + h(t('Activity')) + '</h3>' + UI.tabs('period', [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']])
      + '<div class="tiles">' + tile(x.newCreators, 'New creators', '#/admin/users') + tile(x.newBusinesses, 'New businesses', '#/admin/users') + tile(x.listed, 'Listed creators', '#/admin/users', '', x.hired + ' ' + t('hired') + ' · ' + x.notHired + ' ' + t('not hired'))
      + tile(x.offersSent, 'Offers sent', '#/admin/deals', '', x.accepted + ' accepted · ' + x.declined + ' declined · ' + x.expired + ' expired') + tile(x.acceptRate == null ? '–' : x.acceptRate + '%', 'Offers accepted', '#/admin/deals') + tile(x.completed, 'Deals completed', '#/admin/deals', 'ok', x.cancelled + ' cancelled')
      + tile(money(x.released), 'Paid to creators', '#/admin/money', '', money(x.refunded) + ' refunded to businesses') + tile(x.avgStars == null ? '–' : x.avgStars, 'Average rating', '#/admin/reviews', '', x.reviewsPublished + ' published · ' + x.reviewsHidden + ' hidden') + tile(money(0), 'Kolabo fees', '#/admin', '', 'No fees in this version') + '</div>'
      + '<div class="card"><h3>' + h(t('Deals by stage')) + '</h3><table class="plaintable">' + stageRows.join('') + '</table></div>'
      + '<div class="card"><h3>' + h(t('Admin permissions')) + '</h3><ul class="plain"><li>' + h(t('You can verify accounts, resolve disputes, allocate payments, extend deadlines and cancel or complete deals. You can also suspend or remove users and hide reviews for one of the five listed reasons.')) + '</li><li>' + h(t('You can’t change agreed terms or amounts, edit reviews, timelines or stats, or intervene in your own deals.')) + '</li><li>' + h(t('Each action needs a written reason. The admin log is permanent.')) + '</li></ul></div>' };
  }, R);

  // ---------- verification ----------
  UI.route('/admin/verifications', function () {
    const cur = UI.curTab('verifs', 'waiting');
    const all = db().verifs.slice().sort(function (a, b) { return cur === 'waiting' ? a.submittedAt - b.submittedAt : b.submittedAt - a.submittedAt; });
    const list = all.filter(function (v) { return cur === 'waiting' ? v.status === 'submitted' : v.status !== 'submitted'; }).slice(0, 60);
    const rows = list.map(function (v) {
      const acc = v.accountId ? db().accounts.find(function (a) { return a.id === v.accountId; }) : null, who = v.creatorId || v.businessId;
      const wait = K.now() - v.submittedAt, over = v.status === 'submitted' && wait > 48 * K.H;
      return '<tr><td>' + userLink(who) + '</td><td>' + (acc ? UI.pf(acc.platform) + ' @' + h(acc.handle) : h('Business page')) + '</td><td>' + h(v.requestType === 'recheck' ? 'Recheck' : 'First check') + (v.insights ? ' · ' + h('insights') : '') + '</td><td>' + (acc ? UI.num(acc.followersSelf) + ' <span class="muted small">' + h('self-reported') + '</span>' : h(v.method === 'phone_call' ? 'Phone call' : 'Code on page')) + '</td><td class="' + (over ? 'bad' : '') + '">' + h(v.status === 'submitted' ? UI.span(wait) + (over ? ' · over 48h' : '') : UI.fmtDate(v.reviewedAt)) + '</td><td>' + (v.status === 'submitted' ? UI.link('#/admin/verification/' + v.id, 'Check', 'btn small primary') : UI.st('vreq', v.status)) + '</td></tr>';
    });
    return { title: 'Verification', html: UI.tabs('verifs', [['waiting', 'Waiting', db().verifs.filter(function (v) { return v.status === 'submitted'; }).length], ['done', 'Decided', 0]]) + table(['Name', 'Account', 'Type', 'Followers or method', cur === 'waiting' ? 'Waiting' : 'Decided', ''], rows, 'No verification requests in this tab.') };
  }, R);
  UI.route('/admin/verification/:id', function (id) {
    const v = db().verifs.find(function (x) { return x.id === id; });
    if (!v) return { title: 'Verification', back: '#/admin/verifications', html: UI.empty('Not found', 'This request does not exist.') };
    const acc = v.accountId ? db().accounts.find(function (a) { return a.id === v.accountId; }) : null, who = v.creatorId || v.businessId, b = v.businessId ? K.business(v.businessId) : null;
    const facts = UI.kv([['Name', userLink(who)], acc ? ['Account', UI.pf(acc.platform) + ' ' + h(K.PLATFORMS[acc.platform].name) + ' @' + h(acc.handle)] : ['Page', '<span class="mono">' + h(b.pageUrl || b.website) + '</span>'], ['Request', h((v.requestType === 'recheck' ? 'Recheck' : 'First check') + ' · sent ' + UI.fmtDT(v.submittedAt) + ' · ' + UI.ago(v.submittedAt))], v.code ? ['Code to find', '<span class="codebox inline">' + h(v.code) + '</span> ' + h(v.method === 'phone_call' ? 'Call the number shown on the page and ask them to read it.' : acc ? 'Look for it in the public bio.' : 'Look for it in the page bio or intro.')] : ['Code', h('Not needed: ownership was confirmed within the last 12 months.')], acc ? ['Reported followers', UI.num(acc.followersSelf) + ' followers'] : null, acc && acc.followersChecked != null ? ['Last checked', UI.num(acc.followersChecked) + ' on ' + h(UI.fmtDate(acc.checkedAt))] : null, v.insights ? ['Insights', h('A screen recording of the audience screen is attached (simulated).')] : null]);
    if (v.status !== 'submitted') return { title: 'Verification', back: '#/admin/verifications', html: '<div class="card">' + facts + '<p>' + UI.st('vreq', v.status) + ' ' + h('by ' + K.displayName(v.reviewedBy) + ' on ' + UI.fmtDT(v.reviewedAt)) + '</p>' + (v.status === 'approved' && acc ? UI.kv([['Verified count', UI.num(v.followers)], v.typicalViews ? ['Typical views', UI.num(v.typicalViews)] : null]) : '') + (v.rejection ? '<p>' + h((acc ? K.REJECT_ACCOUNT : K.REJECT_BUSINESS)[v.rejection]) + '</p>' : '') + '</div>' };
    const form = '<form data-form="verif-decide" data-dec="approve" class="card stack"><input type="hidden" name="id" value="' + h(v.id) + '"><div class="seg"><label><input type="radio" name="dec" value="approve" data-toggle="dec" checked><span>' + h(t('Approve')) + '</span></label><label><input type="radio" name="dec" value="reject" data-toggle="dec"><span>' + h(t('Reject')) + '</span></label></div>'
      + '<div class="only-approve stack">' + (acc ? UI.field('Followers shown on the public profile', '<input name="followers" type="number" min="0">', 'Enter the public follower count. Reject requests with fewer than 1,000 followers.') + UI.field('Views of the last 9 public videos', '<input name="views" placeholder="e.g. 5200, 6100, 4800, 7000, 5500, 9100, 4300, 6600, 5900">', 'Separate counts with commas. Kolabo shows the median as typical views. Leave blank for fewer than 3 videos.') + (v.insights ? '<div class="grid2">' + UI.field('Top city share (%)', '<input name="cityPct" type="number" min="0" max="100">') + UI.field('Women (%)', '<input name="femalePct" type="number" min="0" max="100">') + '</div>' : '') : '<p>' + h(v.method === 'phone_call' ? 'Approve only if the person on the public number read the code correctly.' : 'Approve only if the code is visible on the page.') + '</p>') + '</div>'
      + '<div class="only-reject stack">' + UI.field('Reason shown to the user', '<select name="rejection">' + UI.opts(acc ? K.REJECT_ACCOUNT : K.REJECT_BUSINESS, '', 'Choose') + '</select>') + UI.field('Extra note to the user (optional)', '<input name="note" maxlength="200">') + '</div>'
      + UI.field('Reason for decision', '<input name="reason" value="" placeholder="e.g. Code found in bio. Numbers read from the public profile.">', 'Use at least 10 characters. This goes in the admin log.') + '<button class="btn primary block">' + h(t('Save decision')) + '</button></form>';
    return { title: 'Review verification request', back: '#/admin/verifications', html: '<div class="card">' + facts + '</div>' + form + '<div class="card"><p class="muted small">' + h('What the tick will say: "Kolabo checked on ' + UI.fmtDate(K.now()) + ' that this ' + (acc ? 'creator controls this account and that it showed … followers. Kolabo does not guarantee that followers are real people."' : 'business controls its page. Kolabo does not guarantee how it will behave."')) + '</p></div>' };
  }, R);
  F['verif-decide'] = function (v) {
    const approve = v.dec !== 'reject';
    K.decideVerification(UI.uid, v.id, { approve: approve, reason: v.reason, followers: v.followers, views: String(v.views || '').split(/[,\s]+/).filter(Boolean).map(Number), topCity: 'Dhaka', cityPct: v.cityPct, femalePct: v.femalePct, rejection: v.rejection, note: v.note });
    UI.toast(approve ? 'Approved. The tick is now shown.' : 'Rejected. The user was told why.'); UI.go('#/admin/verifications', true); return false;
  };

  // ---------- deals ----------
  UI.route('/admin/deals', function () {
    const cur = UI.curTab('adeals', 'attention'), now = K.now();
    const late = function (d) { return d.status === 'in_progress' && now > d.dueDate; };
    const overdue = function (d) { return K.payments(d.id).some(function (p) { return p.status === 'due' && now > p.dueAt; }); };
    let list = db().deals.slice().sort(function (a, b) { return b.stageAt - a.stageAt; });
    const att = list.filter(function (d) { return d.status === 'disputed' || late(d) || overdue(d); });
    if (cur === 'attention') list = att;
    if (cur === 'active') list = list.filter(function (d) { return ['completed', 'cancelled'].indexOf(d.status) < 0; });
    if (cur === 'ended') list = list.filter(function (d) { return ['completed', 'cancelled'].indexOf(d.status) >= 0; });
    const rows = list.slice(0, 80).map(function (d) {
      const o = K.offer(d.offerId);
      return '<tr><td>' + h(K.displayName(d.businessId)) + '</td><td>' + h(K.displayName(d.creatorId)) + '</td><td>' + h(V.payLine(o)) + '</td><td>' + UI.st('deal', d.status) + (late(d) ? ' ' + UI.chip('Late', 'bad') : '') + (overdue(d) ? ' ' + UI.chip('Payment overdue', 'wait') : '') + '</td><td>' + h(UI.fmtDate(d.dueDate)) + '</td><td>' + h(UI.ago(d.stageAt)) + '</td><td>' + UI.link('#/deal/' + d.id, 'Open', 'btn small') + '</td></tr>';
    });
    const offers = db().offers.filter(function (o) { return o.status === 'sent' || o.status === 'changes_requested'; });
    return { title: 'Deals', html: UI.tabs('adeals', [['attention', 'Needs attention', att.length], ['active', 'Active', 0], ['ended', 'Ended', 0], ['all', 'All', 0]]) + table(['Business', 'Creator', 'Value', 'Stage', 'Post by', 'In this stage', ''], rows, 'No deals in this tab.')
      + '<h3 class="sect">' + h(t('Open offers')) + ' (' + offers.length + ')</h3>' + table(['Business', 'Creator', 'Value', 'Status', 'Expires', ''], offers.map(function (o) { return '<tr><td>' + h(K.displayName(o.businessId)) + '</td><td>' + h(K.displayName(o.creatorId)) + '</td><td>' + h(V.payLine(o)) + '</td><td>' + UI.st('offer', o.status) + '</td><td>' + h(UI.left(o.expiresAt)) + '</td><td>' + UI.link('#/offer/' + o.id, 'Open', 'btn small') + '</td></tr>'; }), 'No open offers.') };
  }, R);
  AD.dealActions = function (d) {
    const ended = ['completed', 'cancelled'].indexOf(d.status) >= 0;
    return '<div class="card morecard"><h3>' + h(t('Admin actions')) + '</h3><p class="muted small">' + h(t('Each action and its reason appear in the timeline and admin log. The agreed terms and amounts stay the same.')) + '</p>'
      + (['awaiting_start', 'in_progress'].indexOf(d.status) >= 0 ? UI.btn('Extend the due date', 'reason-open', { kind: 'deal-extend', id: d.id, title: 'Extend the due date' }, 'block') : '')
      + (d.status === 'delivered' || d.status === 'fix_requested' ? UI.btn('Mark completed', 'reason-open', { kind: 'deal-complete', id: d.id, title: 'Mark this deal completed' }, 'block') : '')
      + (d.status === 'disputed' ? '<p class="muted small">' + h(t('Resolve the open dispute before ending this deal.')) + '</p>' : !ended ? UI.btn('Cancel the deal', 'reason-open', { kind: 'deal-cancel', id: d.id, title: 'Cancel this deal' }, 'block dangerline') : '<p class="muted small">' + h(t('This deal has ended and is now read-only.')) + '</p>') + '</div>';
  };

  // ---------- disputes ----------
  UI.route('/admin/disputes', function () {
    const cur = UI.curTab('adisp', 'open');
    const list = db().disputes.slice().sort(function (a, b) { return b.createdAt - a.createdAt; }).filter(function (ds) { const open = ds.status === 'awaiting_response' || ds.status === 'under_review'; return cur === 'open' ? open : cur === 'unpaid' ? ds.compliance === 'not_complied' || ds.compliance === 'pending' : !open; });
    const rows = list.map(function (ds) {
      const over = ds.status === 'under_review' && ds.decisionTargetAt && K.now() > ds.decisionTargetAt;
      return '<tr><td>' + h(K.DISPUTE_REASONS[ds.reason]) + (ds.bySystem ? ' <span class="muted small">' + h('(automatic)') + '</span>' : '') + '</td><td>' + userLink(ds.claimantId) + '</td><td>' + userLink(ds.respondentId) + '</td><td>' + UI.st('dispute', ds.status) + (over ? ' ' + UI.chip('Past 72h target', 'bad') : '') + '</td><td>' + (ds.amountOwed ? money(ds.amountOwed) + ' ' + UI.st('compliance', ds.compliance) : '<span class="muted">–</span>') + '</td><td>' + h(UI.ago(ds.createdAt)) + '</td><td>' + UI.link('#/admin/dispute/' + ds.id, ds.status === 'decided' || ds.status === 'withdrawn' ? 'Open' : 'Decide', 'btn small' + (ds.status === 'under_review' ? ' primary' : '')) + '</td></tr>';
    });
    return { title: 'Disputes', html: UI.tabs('adisp', [['open', 'Open', db().disputes.filter(function (d) { return d.status === 'awaiting_response' || d.status === 'under_review'; }).length], ['unpaid', 'Settlements', db().disputes.filter(function (d) { return d.compliance === 'not_complied'; }).length], ['closed', 'Closed', 0]]) + table(['Problem', 'Raised by', 'Against', 'Status', 'Owed', 'Opened', ''], rows, 'No disputes here.') };
  }, R);
  UI.route('/admin/dispute/:id', function (id) {
    const ds = db().disputes.find(function (x) { return x.id === id; });
    if (!ds) return { title: 'Dispute', back: '#/admin/disputes', html: UI.empty('Not found', 'This dispute does not exist.') };
    const d = K.deal(ds.dealId), o = K.offer(d.offerId), me = UI.me();
    const pays = K.payments(d.id);
    const facts = '<div class="card"><h3>' + h(t('Deal details')) + '</h3>' + UI.kv([['Deal', '<a href="#/deal/' + h(d.id) + '">' + h(K.displayName(d.businessId) + ' × ' + K.displayName(d.creatorId)) + '</a> · ' + h(V.payLine(o))], ['Stage when opened', UI.st('deal', d.statusBeforeDispute || d.status)], ['Post by', h(UI.fmtDate(d.dueDate)) + (d.firstDeliveredAt ? ' · ' + h('first delivered ' + UI.fmtDate(d.firstDeliveredAt) + (d.firstDeliveredOnTime ? ' (on time)' : ' (late)')) : ' · ' + h('nothing delivered'))], ['Balance at Kolabo', '<b>' + money(K.held(d.id)) + '</b>'], o.compType !== 'cash' ? ['Product', h(o.barterDesc) + ' · agreed value ' + money(o.barterValue) + ' ' + UI.st('handover', K.handover(d.id).status)] : null, ['Payments', pays.map(function (p) { return h(K.kindName(p.kind) + ' ' + money(p.amount)) + ' ' + UI.st('pay', p.status); }).join('<br>') || '–']]) + '</div>';
    let form = '';
    if (ds.status === 'awaiting_response' || ds.status === 'under_review') {
      const ended = ['completed', 'cancelled'].indexOf(d.statusBeforeDispute) >= 0, held = K.held(d.id);
      const value = pays.find(function (p) { return p.kind === 'value' && p.status === 'due'; });
      const parties = {}; parties[d.businessId] = K.displayName(d.businessId) + ' (business)'; parties[d.creatorId] = K.displayName(d.creatorId) + ' (creator)';
      form = (ds.status === 'awaiting_response' ? '<div class="banner banner-wait">' + UI.icon('clock') + '<div>' + h(K.displayName(ds.respondentId) + ' can still answer ' + UI.deadline(ds.responseDueAt) + '. You may decide now only if the facts are already clear.') + '</div></div>' : '')
        + '<form data-form="dispute-decide" class="card stack"><h3>' + h(t('Decision')) + '</h3><input type="hidden" name="id" value="' + h(ds.id) + '"><div class="grid2">' + UI.field('Finding', '<select name="finding">' + UI.opts({ upheld: 'Upheld (the claim is right)', partly_upheld: 'Partly upheld', rejected: 'Rejected (the claim is wrong)', no_fault: 'No fault on either side' }, '', 'Choose') + '</select>') + UI.field('Deal outcome', '<select name="outcome">' + UI.opts(ended ? { complete: 'Stays or becomes completed', cancel: 'Stays or becomes cancelled' } : { resume: 'Continues from where it stopped', complete: 'Marked completed', cancel: 'Cancelled' }, '', 'Choose') + '</select>') + (held ? UI.field('Creator’s share (৳)', '<input name="toCreator" type="number" min="0" max="' + held + '" step="1" placeholder="' + h('0 to ' + held) + '">', h(t('Balance at Kolabo') + ' · ' + money(held) + '. ' + t('The business gets the rest. Leave blank to pay the full balance to the creator on completion or refund it to the business on cancellation.'))) : '') + UI.field('Additional payment (৳, 0 if none)', '<input name="amount" type="number" min="0" step="1" value="' + (value ? value.amount : 0) + '">', value ? h('Filled in with the agreed product value.') : h('For a product, or for money already released.')) + UI.field('Owed by', '<select name="owedBy">' + UI.opts(parties, value ? d.creatorId : '', 'Nobody') + '</select>') + UI.field('Fault recorded against', '<select name="fault">' + UI.opts({ none: 'Nobody', business: 'The business', creator: 'The creator' }, 'none') + '</select>') + UI.field('New due date (if the deal continues)', '<input name="newDueDate" type="date" min="' + UI.dateInput(K.now() + K.D) + '">') + '</div>'
        + UI.field('Reason for decision', '<textarea name="note" rows="4" minlength="30" maxlength="1000" placeholder="Both sides read this. Say what you found in the written terms and the timeline, and what must happen now."></textarea>', 'Use at least 30 characters. Both parties will see this explanation. It also appears in the admin log.') + '<p class="muted small">' + h(t('Recording this decision distributes the balance immediately. Any additional payment is due through Kolabo within 7 days. A missed payment flags the profile and blocks new deals until it’s paid.')) + '</p><button class="btn primary block">' + h(t('Record decision')) + '</button></form>';
    } else if (ds.compliance === 'not_complied') form = '<div class="card"><h3>' + h(t('Overdue settlement')) + '</h3><p>' + h(K.displayName(ds.owedBy) + ' did not pay ' + money(ds.amountOwed) + ' within 7 days. The mark is on the profile and offers are blocked. It clears by itself when the payment is made.') + '</p>' + UI.btn('Remove flag', 'reason-open', { kind: 'clear-mark', id: ds.id, title: 'Clear the unpaid mark' }, 'block') + '</div>';
    return { title: 'Dispute', back: '#/admin/disputes', html: V.disputeCard(ds, { id: '', role: 'viewer' }, d) + facts + form + V.termsCard(o, 'Agreed terms') + V.timeline(o.id) };
  }, R);
  F['dispute-decide'] = function (v) {
    K.decideDispute(UI.uid, v.id, { note: v.note, finding: v.finding, outcome: v.outcome, toCreator: v.toCreator, amount: v.amount, owedBy: v.owedBy || null, fault: v.fault, newDueDate: v.newDueDate ? UI.parseDate(v.newDueDate) : null });
    UI.toast('Decision recorded. Both sides were told.'); UI.go('#/admin/disputes', true); return false;
  };

  // ---------- users ----------
  UI.route('/admin/users', function () {
    const cur = UI.curTab('ausers', 'all'), q = (UI.filters.uq || '').toLowerCase();
    let list = db().users.filter(function (u) { return cur === 'all' || u.role === cur || (cur === 'flagged' && (u.status !== 'active' || K.blockedByDecision(u.id).length)); });
    if (q) list = list.filter(function (u) { return (K.displayName(u.id) + ' ' + u.name + ' ' + u.email).toLowerCase().indexOf(q) >= 0; });
    const rows = list.map(function (u) {
      let state = '', done = '';
      if (u.role === 'creator') { state = UI.st('listing', K.listing(u.id).status); done = K.creatorRecord(u.id).completed; }
      if (u.role === 'business') { const b = K.business(u.id); state = b.verification === 'verified' ? UI.chip('Verified business', 'ok') : UI.st('verif', b.verification); done = K.businessRecord(u.id).completed; }
      if (u.role === 'admin') state = UI.chip(u.adminLevel === 'super_admin' ? 'Super admin' : 'Admin', 'info');
      return '<tr><td><div class="row">' + UI.userAvatar(u.id, 'sm') + userLink(u.id) + '</div></td><td>' + h(u.role) + '</td><td>' + UI.st('user', u.status) + (K.blockedByDecision(u.id).length ? ' ' + UI.chip('Overdue settlement', 'bad') : '') + '</td><td>' + state + '</td><td class="num">' + h(done) + '</td><td>' + h(UI.fmtDate(u.createdAt)) + '</td></tr>';
    });
    return { title: 'Users', html: UI.tabs('ausers', [['all', 'All', 0], ['creator', 'Creators', 0], ['business', 'Businesses', 0], ['flagged', 'Flagged', db().users.filter(function (u) { return u.status !== 'active' || K.blockedByDecision(u.id).length; }).length]]) + '<form data-form="user-search" data-auto="1" class="filters"><input name="uq" type="search" placeholder="' + h(t('Search by name or email')) + '" value="' + h(UI.filters.uq || '') + '"></form>' + table(['Name', 'Role', 'Account', 'State', 'Completed deals', 'Joined'], rows, 'No matching users. Try a different name or email.') };
  }, R);
  F['user-search'] = function (v) { UI.filters.uq = v.uq; };
  UI.route('/admin/user/:id', function (id) {
    const u = K.user(id), me = UI.me();
    if (!u) return { title: 'User', back: '#/admin/users', html: UI.empty('Not found', 'This user does not exist.') };
    const c = K.creator(id), b = K.business(id);
    let body = '<div class="card"><div class="row">' + UI.userAvatar(id, 'lg') + '<div class="grow"><div class="name big">' + h(K.displayName(id)) + '</div><div class="muted">' + h(u.role + (u.role === 'admin' ? ' · ' + u.adminLevel : '')) + '</div></div>' + UI.st('user', u.status) + '</div>' + (u.statusReason ? '<p class="bad small">' + h(u.statusReason) + '</p>' : '')
      + '<h4>' + h(t('Private details (admins only)')) + '</h4>' + UI.kv([['Name', h(u.name)], ['Email', h(u.email)], ['Phone', h(u.phone || 'not given')], ['Date of birth', h(u.dob || '')], c && c.payoutNumber ? ['Payout account', h((K.PAY_METHODS[c.payoutMethod] || '') + ' ' + c.payoutNumber)] : null, ['Joined', h(UI.fmtDate(u.createdAt))], ['Terms accepted', h(UI.fmtDate(u.termsAcceptedAt))]]) + '</div>' + V.marks(id);
    if (c) {
      const rec = K.creatorRecord(id), l = K.listing(id);
      body += '<div class="card"><h3>' + h(t('Creator')) + '</h3>' + UI.kv([['Listing', UI.st('listing', l.status) + (l.missing.length ? ' <span class="muted small">' + h(l.missing.join('; ')) + '</span>' : '')], ['Record', rec.completed + ' completed · ' + rec.onTimeX + ' of ' + rec.onTimeY + ' on time · ' + rec.cancelledByCreator + ' cancelled by creator'], ['Rating', rec.rating ? rec.rating.stars.toFixed(1) + ' from ' + rec.rating.count : '–'], ['Paid to creator', money(rec.earned)]]) + UI.link('#/creator/' + id, 'Open public profile', 'btn small') + '</div>'
        + '<div class="card"><h3>' + h(t('Platform accounts')) + '</h3>' + (K.accounts(id).map(function (a) { return '<div class="plat">' + UI.pf(a.platform) + '<div class="grow"><b>@' + h(a.handle) + '</b> ' + UI.st('verif', a.state) + '<br>' + V.followers(a) + '</div>' + (a.state === 'verified' ? UI.btn('Revoke', 'reason-open', { kind: 'revoke-account', id: a.id, title: 'Revoke this verification' }, 'small dangerline') : '') + '</div>'; }).join('') || '<p class="muted">' + h('None.') + '</p>') + '</div>';
    }
    if (b) {
      const rec = K.businessRecord(id), L = K.offerLimits(id);
      body += '<div class="card"><h3>' + h(t('Business')) + '</h3>' + UI.kv([['Verification', UI.st('verif', b.verification) + (b.verification === 'verified' ? ' ' + UI.btn('Revoke', 'reason-open', { kind: 'revoke-business', id: id, title: 'Revoke this verification' }, 'small dangerline') : '')], ['Category', h(b.category + ' · ' + b.area)], ['Page', '<span class="mono">' + h(b.pageUrl || b.website || 'none') + '</span>'], ['Record', rec.completed + ' completed · paid ' + rec.paidX + ' of ' + rec.paidY + ' on time · ' + rec.neverStarted + ' never started · ' + rec.cancelledByBusiness + ' cancelled'], ['Open offers', L.open + ' of ' + L.openMax]]) + UI.link('#/business/' + id, 'Open public profile', 'btn small') + '</div>';
    }
    const deals = db().deals.filter(function (d) { return d.businessId === id || d.creatorId === id; }).sort(function (a, b2) { return b2.stageAt - a.stageAt; }).slice(0, 8);
    if (deals.length) body += '<div class="card"><h3>' + h(t('Recent deals')) + '</h3>' + deals.map(function (d) { return '<a class="menurow" href="#/deal/' + h(d.id) + '"><span class="grow">' + h(K.displayName(d.businessId) + ' × ' + K.displayName(d.creatorId)) + '</span>' + UI.st('deal', d.status) + '</a>'; }).join('') + '</div>';
    const acts = db().adminActions.filter(function (a) { return a.targetId === id || (c && K.accounts(id).some(function (x) { return x.id === a.targetId; })); });
    if (acts.length) body += '<div class="card"><h3>' + h(t('Account history')) + '</h3>' + acts.map(function (a) { return '<p class="small"><b>' + h(a.type.replace(/_/g, ' ')) + '</b> · ' + h(UI.fmtDT(a.at) + ' · ' + K.displayName(a.adminId)) + '<br>' + h(a.reason) + '</p>'; }).join('') + '</div>';
    let actions = '';
    if (u.id !== me.id && (u.role !== 'admin' || me.adminLevel === 'super_admin')) {
      actions = '<div class="card morecard"><h3>' + h(t('Account actions')) + '</h3>' + (u.status === 'active' ? UI.btn('Suspend', 'reason-open', { kind: 'suspend', id: id, title: 'Suspend ' + K.displayName(id) }, 'block dangerline') : '') + (u.status === 'suspended' ? UI.btn('Reinstate', 'reason-open', { kind: 'reinstate', id: id, title: 'Reinstate ' + K.displayName(id) }, 'block') : '') + (u.status !== 'removed' ? UI.btn('Remove', 'reason-open', { kind: 'remove', id: id, title: 'Remove ' + K.displayName(id) }, 'block dangerline') : '<p class="muted small">' + h(t('Account removed. Its deals, payments and reviews remain on record.')) + '</p>') + '</div>';
    } else actions = '<div class="card"><p class="muted small">' + h(u.id === me.id ? 'You cannot change your own account.' : 'Only a super admin can change an admin account.') + '</p></div>';
    return { title: 'User', back: '#/admin/users', html: body + actions };
  }, R);

  // ---------- reviews ----------
  UI.route('/admin/reviews', function () {
    const cur = UI.curTab('arev', 'published');
    const list = db().reviews.filter(function (r) { return r.status === cur; }).sort(function (a, b) { return (b.publishedAt || b.submittedAt) - (a.publishedAt || a.submittedAt); }).slice(0, 80);
    const rows = list.map(function (r) {
      return '<tr><td>' + h(UI.fmtDate(r.publishedAt || r.submittedAt)) + '</td><td>' + userLink(r.authorId) + '<br><span class="muted small">' + h('about') + '</span> ' + userLink(r.subjectId) + '</td><td><span class="stars">' + V.stars(r.stars) + '</span></td><td class="wide">' + (cur === 'submitted' ? '<span class="muted">' + h(t('Private until both parties leave a review or 14 days pass.')) + '</span>' : h(r.text || '')) + (r.replyText ? '<br><span class="muted small">' + h('Reply: ' + r.replyText) + '</span>' : '') + (r.status === 'hidden' ? '<br><span class="bad small">' + h('Hidden: ' + K.HIDE_REASONS[r.hiddenReason]) + '</span>' : '') + '</td><td>' + (r.status === 'published' ? UI.btn('Hide', 'reason-open', { kind: 'hide-review', id: r.id, title: 'Hide this review' }, 'small dangerline') : r.status === 'hidden' ? UI.btn('Show again', 'reason-open', { kind: 'unhide-review', id: r.id, title: 'Show this review again' }, 'small') : '') + ' ' + UI.link('#/deal/' + r.dealId, 'Deal', 'btn small') + '</td></tr>';
    });
    return { title: 'Reviews', html: '<p class="muted">' + h(t('You can hide a review only for one of the five listed reasons. A low rating alone doesn’t qualify. Reviews can’t be edited or deleted.')) + '</p>' + UI.tabs('arev', [['published', 'Published', 0], ['hidden', 'Hidden', db().reviews.filter(function (r) { return r.status === 'hidden'; }).length], ['submitted', 'Pending', 0]]) + table(['Date', 'Name', 'Stars', 'Text', ''], rows, 'No reviews in this tab.') };
  }, R);

  // ---------- abuse reports ----------
  UI.route('/admin/reports', function () {
    const cur = UI.curTab('arep', 'open');
    const list = db().reports.filter(function (r) { return cur === 'open' ? r.status === 'open' : r.status !== 'open'; }).sort(function (a, b) { return b.at - a.at; });
    const cards = list.map(function (r) {
      let target = '';
      if (r.targetType === 'user') target = userLink(r.targetId);
      else if (r.targetType === 'review') { const rv = db().reviews.find(function (x) { return x.id === r.targetId; }); target = rv ? h('Review by ') + userLink(rv.authorId) + h(' about ') + userLink(rv.subjectId) + ': <i>' + h(rv.text) + '</i>' : h('A review'); }
      else target = h(r.targetType);
      return '<div class="card"><div class="row gap wrap"><b>' + h(K.REPORT_REASONS[r.reason]) + '</b>' + UI.st('report', r.status) + '<span class="grow"></span><span class="muted small">' + h(UI.ago(r.at)) + '</span></div>' + UI.kv([['Reported by', userLink(r.reporterId)], ['About', target], ['Report details', h(r.note || '–')], r.resolutionNote ? ['Outcome', h(r.resolutionNote) + ' <span class="muted small">' + h('· ' + K.displayName(r.handledBy) + ', ' + UI.fmtDate(r.handledAt)) + '</span>'] : null]) + (r.status === 'open' ? '<div class="btnrow">' + UI.btn('Action taken', 'reason-open', { kind: 'report-action', id: r.id, title: 'Close as "action taken"' }, 'primary') + UI.btn('Dismiss', 'reason-open', { kind: 'report-dismiss', id: r.id, title: 'Dismiss this report' }) + '</div><p class="muted small">' + h(t('Closing a report leaves the account and review unchanged. If needed, suspend the user or hide the review before closing.')) + '</p>' : '') + '</div>';
    }).join('');
    return { title: 'Abuse reports', html: UI.tabs('arep', [['open', 'Open', db().reports.filter(function (r) { return r.status === 'open'; }).length], ['closed', 'Closed', 0]]) + (cards || '<div class="card"><p class="muted">' + h(t('No reports in this tab.')) + '</p></div>') };
  }, R);

  // ---------- action record ----------
  UI.route('/admin/actions', function () {
    const rows = db().adminActions.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 120).map(function (a) {
      const show = function (o) { return o ? h(Object.keys(o).map(function (k) { return k + ': ' + o[k]; }).join(', ')) : '–'; };
      return '<tr><td>' + h(UI.fmtDT(a.at)) + '</td><td>' + h(K.displayName(a.adminId)) + '</td><td><b>' + h(a.type.replace(/_/g, ' ')) + '</b><br><span class="muted small">' + h(a.targetType.replace(/_/g, ' ') + ' ' + a.targetId) + '</span></td><td class="wide">' + h(a.reason) + '</td><td class="small">' + show(a.before) + ' → ' + show(a.after) + '</td></tr>';
    });
    return { title: 'Admin log', html: '<p class="muted">' + h(t('See who made each change, when and why, along with the previous and new values. No one can edit or delete these entries.')) + '</p>' + table(['When', 'Admin', 'Action', 'Reason', 'Before → after'], rows, 'No actions yet.') };
  }, R);

  // ---------- money ----------
  UI.route('/admin/money', function () {
    const ps = db().payments, sum = function (l) { return l.reduce(function (s, p) { return s + p.amount; }, 0); };
    const held = ps.filter(function (p) { return p.status === 'held'; }), due = ps.filter(function (p) { return p.status === 'due'; }), out = db().transfers;
    const paidIn = sum(ps.filter(function (p) { return p.paidAt; })), of = function (k) { return sum(out.filter(function (x) { return x.kind === k; })); };
    const ok = paidIn === sum(held) + sum(out), cur = UI.curTab('amoney', 'held');
    const row = function (p) { const d = K.deal(p.dealId); return '<tr><td>' + h(t(K.kindName(p.kind))) + '</td><td>' + userLink(p.payerId) + '</td><td>' + userLink(p.payeeId) + '</td><td class="num">' + money(p.amount) + '</td><td>' + UI.st('pay', p.status) + (p.status === 'due' && K.now() > p.dueAt ? ' ' + UI.chip('Overdue', 'bad') : '') + '</td><td>' + UI.st('deal', d.status) + '</td><td>' + UI.link('#/deal/' + d.id, 'Deal', 'btn small') + '</td></tr>'; };
    let body;
    if (cur === 'out') body = table(['When', 'Type', 'To', 'Amount', 'Reference', ''], out.slice().sort(function (a, b) { return b.at - a.at; }).slice(0, 100).map(function (x) { return '<tr><td>' + h(UI.fmtDT(x.at)) + '</td><td>' + h(t({ payout: 'Paid to creator', refund: 'Refund to the business', pass_on: 'Other transfers' }[x.kind])) + '</td><td>' + userLink(x.toId) + '</td><td class="num">' + money(x.amount) + '</td><td class="mono small">' + h(x.reference) + '</td><td>' + UI.link('#/deal/' + x.dealId, 'Deal', 'btn small') + '</td></tr>'; }), 'No payouts or refunds yet.');
    else body = table(['Type', 'From', 'For', 'Amount', 'Status', 'Deal', ''], (cur === 'held' ? held : due).map(row), cur === 'held' ? 'No payments are waiting at Kolabo.' : 'No payments are due.');
    return { title: 'Payments', html: '<p class="muted">' + h(t('These payments are simulated. Track what’s due, what’s with Kolabo and what’s been paid out.')) + '</p><div class="tiles">' + tile(money(paidIn), 'Paid to Kolabo') + tile(money(sum(held)), 'Balance at Kolabo', '#/admin/money', 'ok') + tile(money(of('payout')), 'Paid to creators') + tile(money(of('refund')), 'Refunded to businesses') + tile(money(of('pass_on')), 'Other transfers', '#/admin/money', '', 'Product values and settlements') + tile(ok ? 'Yes' : 'No', 'Totals match', '#/admin/money', ok ? 'ok' : 'bad', 'Received = balance + paid out') + '</div>'
      + UI.tabs('amoney', [['held', 'At Kolabo', held.length], ['due', 'Due', due.length], ['out', 'Paid out', 0]]) + body };
  }, R);

  // ---------- one shared "reason" dialog ----------
  A['reason-open'] = function (d) {
    let extra = '';
    if (d.kind === 'hide-review') extra = UI.field('Allowed reason', '<select name="code">' + UI.opts(K.HIDE_REASONS, '', 'Choose') + '</select>');
    if (d.kind === 'deal-extend') extra = UI.field('Extend by (days)', '<input name="days" type="number" min="1" max="30" value="3">');
    if (d.kind === 'deal-cancel') extra = UI.field('Fault recorded against', '<select name="fault">' + UI.opts({ none: 'Nobody', business: 'The business', creator: 'The creator (owes the product value if they have it)' }, 'none') + '</select>') + (K.held(d.id) ? UI.field('Creator’s share (৳)', '<input name="toCreator" type="number" min="0" max="' + K.held(d.id) + '" step="1" value="0">', h(t('Balance at Kolabo') + ' · ' + money(K.held(d.id)) + '. ' + t('The business gets the rest.'))) : '');
    UI.modal(d.title || 'Reason', '<form data-form="admin-reason" class="stack"><input type="hidden" name="kind" value="' + h(d.kind) + '"><input type="hidden" name="id" value="' + h(d.id) + '">' + extra + UI.field('Reason', '<textarea name="reason" rows="3" minlength="10" maxlength="500"></textarea>', t('Use at least 10 characters. This goes in the admin log.') + (/suspend|remove|reinstate|revoke|hide/.test(d.kind) ? ' ' + t('The user will see this reason.') : '')) + '<button class="btn primary block">' + h(t('Confirm')) + '</button></form>'); return false;
  };
  F['admin-reason'] = function (v) {
    const me = UI.uid, k = v.kind;
    if (k === 'suspend') K.setUserStatus(me, v.id, 'suspended', v.reason);
    else if (k === 'reinstate') K.setUserStatus(me, v.id, 'active', v.reason);
    else if (k === 'remove') K.setUserStatus(me, v.id, 'removed', v.reason);
    else if (k === 'revoke-account') K.revokeVerification(me, 'platform_account', v.id, v.reason);
    else if (k === 'revoke-business') K.revokeVerification(me, 'business', v.id, v.reason);
    else if (k === 'hide-review') K.hideReview(me, v.id, v.code, v.reason);
    else if (k === 'unhide-review') K.unhideReview(me, v.id, v.reason);
    else if (k === 'report-action') K.handleReport(me, v.id, 'actioned', v.reason);
    else if (k === 'report-dismiss') K.handleReport(me, v.id, 'dismissed', v.reason);
    else if (k === 'deal-extend') K.adminExtend(me, v.id, v.days, v.reason);
    else if (k === 'deal-cancel') K.adminCancel(me, v.id, v.fault, v.reason, v.toCreator);
    else if (k === 'deal-complete') K.adminComplete(me, v.id, v.reason);
    else if (k === 'clear-mark') K.clearMark(me, v.id, v.reason);
    UI.closeModal(); UI.toast('Done. Added to the action record.');
  };
})();
