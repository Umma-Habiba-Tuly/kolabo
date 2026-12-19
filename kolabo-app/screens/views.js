/* Kolabo screens shared by every role: help, notifications, profiles, the offer page and the deal page. */
'use strict';
const window = require('./scope.js');
(function () {
  const K = window.Kolabo, UI = window.UI;
  const h = UI.h, t = UI.t, money = UI.money, A = UI.Actions, F = UI.Forms;
  const V = window.KolaboViews = {};
  const db = function () { return K.db(); };
  const lc = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); };

  // ---------- small shared pieces ----------
  const barterHow = { courier: 'By courier', creator_visit: 'When the creator visits', pickup: 'Creator collects it' };
  V.payLine = function (o) { if (o.compType === 'cash') return money(o.cash); if (o.compType === 'barter') return 'Product worth ' + money(o.barterValue); return money(o.cash) + ' + product worth ' + money(o.barterValue); };
  V.postsLine = function (o) { return K.deliverables(o.id).map(function (d) { return K.PLATFORMS[d.platform].name + ' ' + lc(K.FORMATS[d.format]); }).join(', '); };
  V.followers = function (a) {
    if (a.state === 'verified') return '<b>' + UI.num(a.followersChecked) + '</b> followers <span class="checked">' + UI.icon('tick') + ' checked ' + h(UI.fmtShort(a.checkedAt)) + '</span>';
    if (a.followersChecked != null) return '<span class="selfrep"><b>' + UI.num(a.followersChecked) + '</b> followers · last checked ' + h(UI.fmtDate(a.checkedAt)) + '</span>';
    return '<span class="selfrep">' + UI.num(a.followersSelf) + ' ' + h(t('followers · unverified count')) + '</span>';
  };
  V.marks = function (uid) {
    let s = '';
    K.blockedByDecision(uid).forEach(function (ds) { s += '<div class="banner banner-bad">' + UI.icon('alert') + '<div><b>' + h(t('Overdue settlement') + ' · ' + money(ds.amountOwed) + ' · ' + t('Decision') + ' · ' + UI.fmtDate(ds.decidedAt)) + '</b><br>' + h(t('New offers are blocked until this amount is paid.')) + '</div></div>'; });
    K.paidLateMarks(uid).forEach(function (ds) { if (ds.decidedAt > K.now() - 365 * K.D) s += '<div class="banner banner-wait">' + UI.icon('clock') + '<div>' + h(t('Settlement paid late') + ' · ' + money(ds.amountOwed) + ' · ' + t('Decision') + ' · ' + UI.fmtDate(ds.decidedAt)) + '</div></div>'; });
    return s;
  };
  V.creatorCard = function (c) {
    const uid = c.userId, main = K.mainAccount(uid), rec = K.creatorRecord(uid), sp = K.startingPrice(uid);
    const verified = K.verifiedAccounts(uid);
    const others = verified.filter(function (a) { return !main || a.id !== main.id; });
    return '<a class="card ccard" href="#/creator/' + h(uid) + '"><div class="row">' + UI.avatar(c.displayName, c.color, c.hasPhoto, 'lg') + '<div class="grow"><div class="name">' + h(c.displayName) + (verified.length ? ' <span class="tickmark" title="Verified account">' + UI.icon('tick') + '</span>' : '') + '</div><div class="muted small">' + h(c.categories.slice(0, 2).concat([c.area]).filter(Boolean).join(' · ')) + '</div></div>'
      + (c.categories.includes('Travel') || c.categories.includes('Home and decor') ? UI.vignette(c.categories.includes('Home and decor')) : '') + '</div><div class="rating-line">' + (rec.rating ? UI.rating(rec.rating) : '') + (rec.isNew ? UI.chip('New on Kolabo', 'info') : '') + '</div>'
      + (main ? '<div class="nums">' + UI.pf(main.platform) + ' ' + V.followers(main) + (main.typicalViews ? '<span class="muted"> · about ' + UI.num(main.typicalViews) + ' views per video</span>' : '') + '</div>' : '')
      + '<div class="row wrap gap"><span class="price">' + (sp ? 'From ' + money(sp) : 'No price yet') + '</span>' + (c.acceptsBarter ? UI.chip('Accepts barter', 'ok') : UI.chip('Cash only', 'mute'))
      + (rec.completed ? '<span class="muted small">' + rec.completed + ' deal' + (rec.completed > 1 ? 's' : '') + ' · ' + rec.onTimeX + ' of ' + rec.onTimeY + ' on time</span>' : '') + (others.length ? '<span class="pfs">' + others.map(function (a) { return UI.pf(a.platform); }).join('') + '</span>' : '') + '</div>'
      + (rec.marks.length ? '<div class="small bad">' + UI.icon('alert') + ' ' + h(t('Overdue settlement')) + '</div>' : '')
      + '<p class="summary">' + h(c.summary.length > 80 ? c.summary.slice(0, 80) + '…' : c.summary) + '</p></a>';
  };
  V.reviewList = function (uid, canReply) {
    const rs = K.reviewsAbout(uid);
    if (!rs.length) return '<p class="muted">' + h(t('No reviews yet. Only people who worked together on a deal can review each other once it ends.')) + '</p>';
    return rs.map(function (r) {
      return '<div class="review"><div class="row"><span class="stars">' + stars(r.stars) + '</span><span class="grow"></span><span class="muted small">' + h(UI.fmtDate(r.publishedAt)) + '</span></div>'
        + (r.text ? '<p>' + h(r.text) + '</p>' : '') + '<div class="muted small">' + h(K.displayName(r.authorId)) + '</div>'
        + (r.replyText ? '<div class="reply"><b>' + h('Reply from ' + K.displayName(r.subjectId)) + '</b><br>' + h(r.replyText) + '</div>' : (canReply ? '<form data-form="review-reply" class="replyform"><input type="hidden" name="id" value="' + h(r.id) + '"><input name="text" maxlength="500" placeholder="' + h(t('One reply only. You can’t edit it later.')) + '"><button class="btn small">' + h(t('Reply')) + '</button></form>' : '')) + '</div>';
    }).join('');
  };
  function stars(n) { let s = ''; for (let i = 1; i <= 5; i += 1) s += '<span class="' + (i <= n ? 'on' : 'off') + '">' + UI.icon('star') + '</span>'; return s + '<span class="sr"> ' + n + ' of 5</span>'; }
  V.stars = stars;

  UI.route('/help', function () {
    const li = function (a) { return '<ul class="plain">' + a.map(function (x) { return '<li>' + t(x) + '</li>'; }).join('') + '</ul>'; };
    return { title: 'How Kolabo works', back: UI.me() ? true : '#/login', html: '<div class="card"><h3>' + h(t('From offer to payment')) + '</h3><ol class="plain">' + [
      'A business chooses a creator and sends an offer with the posts, payment and deadline. A tick means <b>Kolabo checked the follower count</b>.',
      'The creator has 72 hours to accept, decline or ask for changes. Once accepted, the terms are final.',
      'For cash offers, the business pays <b>Kolabo</b> in full. The creator waits for payment confirmation before starting work.',
      'The creator publishes the post and submits the link. The business can approve it or request one revision based on the brief.',
      'Kolabo pays the creator on approval. If the business doesn’t respond by the review deadline, normally 72 hours, the post is approved automatically.',
      'Both parties can leave a review. Kolabo updates their track records automatically.'
    ].map(function (x) { return '<li>' + t(x) + '</li>'; }).join('') + '</ol></div>'
      + '<div class="card"><h3>' + h(t('Refunds and disputes')) + '</h3>' + li([
      '<b>Refunds.</b> If the creator cancels or never posts, the business gets a full refund. Once work starts, the business can request a full or partial refund. The creator has 48 hours to respond.',
      '<b>Disputes.</b> Either party can report a problem. Payments stay with Kolabo while the other party has 72 hours to respond. An admin then reviews the evidence and decides how to split the payment.',
      '<b>Barter.</b> If the creator receives a product and then cancels or never posts, they have 7 days to return it or pay the agreed value. Otherwise, a dispute opens automatically.',
      '<b>Overdue settlements.</b> If a payment ordered by Kolabo is still unpaid after 7 days, the profile is flagged and new deals are blocked until payment.'
    ]) + '</div>'
      + '<div class="card"><h3>' + h(t('What’s simulated in this demo')) + '</h3>' + li([
      '<b>Payments.</b> No real money moves. The demo simulates payments, payouts and refunds.',
      '<b>Sample data.</b> The example accounts, reviews and stats are fictional.',
      '<b>Files.</b> Checkboxes stand in for photo and screenshot uploads.'
    ]) + '</div>' };
  });

  // ---------- notifications ----------
  UI.route('/notifications', function () {
    const me = UI.me();
    const list = db().notifications.filter(function (n) { return n.userId === me.id; }).sort(function (a, b) { return b.at - a.at; }).slice(0, 60);
    const html = list.length ? '<div class="card flush">' + list.map(function (n) {
      const inner = '<span class="grow"><span class="' + (n.readAt ? '' : 'unread') + '">' + h(UI.message(n.text)) + '</span><span class="muted small">' + h(UI.ago(n.at)) + (n.email ? ' · ' + h(t('Email notification')) : '') + '</span></span>' + (n.link ? UI.icon('chev') : '');
      return n.link ? '<a class="noti" href="' + h(n.link) + '">' + inner + '</a>' : '<div class="noti">' + inner + '</div>';
    }).join('') + '</div>' : UI.empty('No notifications yet', 'Updates about offers, payments, deadlines and reviews appear here.');
    list.forEach(function (n) { if (!n.readAt) n.readAt = K.now(); });
    return { title: 'Notifications', back: true, html: html };
  });

  // ---------- creator profile (as a business sees it) ----------
  UI.route('/creator/:uid', function (uid) {
    const me = UI.me();
    if (!K.creator(uid) || (me.role === 'creator' && me.id !== uid)) return { title: 'Creator', back: true, html: UI.empty('Not found', 'This creator profile is unavailable.') };
    return creatorPage(uid, me);
  });
  UI.route('/c/:handle', function (handle) {
    const c = K.creatorByHandle(handle);
    if (!c || K.listing(c.userId).status !== 'listed') return { title: 'Creator', html: UI.empty('Not found', 'This creator page is not available.') };
    return creatorPage(c.userId, { id: '', role: 'visitor' });
  });
  function creatorPage(uid, me) {
    const c = K.creator(uid), u = K.user(uid), visitor = me.role === 'visitor';
    if (me.role === 'business' && UI.drawing) K.countView(uid, me.id);
    const rec = K.creatorRecord(uid), l = K.listing(uid), accs = K.accounts(uid), verified = K.verifiedAccounts(uid), main = K.mainAccount(uid);
    const own = me.id === uid, admin = me.role === 'admin';
    let top = '';
    if (l.status !== 'listed') top += '<div class="banner banner-wait">' + UI.icon('clock') + '<div>' + h(own ? 'Your profile is not visible to businesses right now: ' + lc(UI.stLabel('listing', l.status)) + '.' : 'This creator is not taking offers right now (' + lc(UI.stLabel('listing', l.status)) + ').') + '</div></div>';
    if (own) top += '<div class="banner banner-info">' + UI.icon('dot') + '<div>' + h(t('This is what businesses see. Your phone number, payout details, earnings and past deal prices stay private.')) + '</div></div>';
    const head = '<div class="card"><div class="row">' + UI.avatar(c.displayName, c.color, c.hasPhoto, 'xl') + '<div class="grow"><div class="name big">' + h(c.displayName) + (verified.length ? ' ' + (visitor ? '<span class="tickmark">' + UI.icon('tick') + '</span>' : UI.tick('account', main.id)) : '') + '</div><div class="muted">' + h(c.categories.concat([c.area]).filter(Boolean).join(' · ')) + '</div><div>' + (rec.rating ? UI.rating(rec.rating) + ' ' : '') + (rec.isNew ? UI.chip('New on Kolabo', 'info') : '') + '</div></div></div>'
      + (main ? '<div class="nums">' + UI.pf(main.platform) + ' ' + V.followers(main) + (main.typicalViews ? '<br><span class="muted">about ' + UI.num(main.typicalViews) + ' views per video (median of the last 9, checked)</span>' : '') + '</div>' : '')
      + (visitor ? '</div>' : '<div class="row wrap gap"><span class="price">' + (K.startingPrice(uid) ? 'From ' + money(K.startingPrice(uid)) : 'No price yet') + '</span>' + (c.acceptsBarter ? UI.chip('Accepts barter', 'ok') : UI.chip('Cash only', 'mute')) + '</div></div>');
    const record = '<div class="card"><h3>' + h(t('Track record')) + '</h3><p class="muted small">' + h(t('Kolabo calculates these stats from this creator’s deals.')) + '</p>' + (rec.completed || rec.onTimeY || rec.cancelledByCreator ? '<div class="stats">'
      + stat(rec.completed, 'Completed deals') + stat(rec.onTimeY ? rec.onTimeX + ' of ' + rec.onTimeY : '–', 'Delivered on time') + stat(rec.repeatClients, 'Repeat clients') + stat(rec.cancelledByCreator, 'Cancelled by creator', rec.cancelledByCreator ? 'bad' : '') + '</div>' : '<p>' + UI.chip('New on Kolabo', 'info') + ' ' + h(t('No deal history yet.')) + '</p>')
      + (rec.reply ? '<p class="small">' + h('Usually answers offers ' + rec.reply + '.') + '</p>' : '') + '</div>';
    const platforms = '<div class="card"><h3>' + h(t('Platforms')) + '</h3>' + accs.map(function (a) {
      return '<div class="plat">' + UI.pf(a.platform) + '<div class="grow"><b>' + h(K.PLATFORMS[a.platform].name) + '</b> <span class="muted">@' + h(a.handle) + '</span> ' + (a.state === 'verified' && !visitor ? UI.tick('account', a.id) : '') + '<br>' + V.followers(a) + (a.typicalViews && a.state === 'verified' ? '<br><span class="small">about ' + UI.num(a.typicalViews) + ' views per video <span class="checked">' + UI.icon('tick') + ' checked</span></span>' : '') + '</div></div>';
    }).join('') + '</div>';
    const aud = accs.filter(function (a) { return a.audCityPct != null; }).map(function (a) { return '<div class="card"><h3>' + h(t('Audience')) + ' · ' + h(K.PLATFORMS[a.platform].name) + '</h3><div class="stats">' + stat(a.audCityPct + '%', 'in ' + a.audCity) + stat(a.audFemalePct + '%', 'women') + stat((100 - a.audFemalePct) + '%', 'men') + '</div><p class="muted small">' + h("From the creator's own insights, checked " + UI.fmtDate(a.audCheckedAt) + '.') + '</p></div>'; }).join('');
    const prices = visitor ? '' : '<div class="card"><h3>' + h(t('Prices')) + '</h3><p class="muted small">' + h(t('The creator sets these prices.')) + '</p><table class="plaintable">' + K.prices(uid).map(function (p) { return '<tr><td>' + UI.pf(p.platform) + ' ' + h(K.FORMATS[p.format]) + '</td><td class="num">' + money(p.price) + '</td></tr>'; }).join('') + '</table></div>';
    const how = visitor ? '' : '<div class="card"><h3>' + h(t('Work preferences')) + '</h3>' + UI.kv([['Barter', c.acceptsBarter ? 'Accepts products or services as payment' : 'Cash only'], ['Minimum cash offer', money(K.minCash(uid))], ['Content language', c.language === 'en' ? 'English' : 'Bangla']]) + '</div>';
    const about = '<div class="card"><h3>' + h(t('About')) + '</h3><p>' + h(c.summary || 'No summary yet.') + '</p></div>';
    const pf = db().portfolio.filter(function (p) { return p.creatorId === uid; }).sort(function (a, b) { return b.at - a.at; });
    const past = '<div class="card"><h3>' + h(t('Past work')) + '</h3>' + (pf.length ? pf.slice(0, 12).map(function (p) { return '<div class="pastitem"><b>' + h(p.title) + '</b> <span class="muted">' + h(p.brand) + '</span><br>' + (p.source === 'kolabo_deal' ? '<span class="checked small">' + UI.icon('tick') + ' ' + h(t('Completed on Kolabo')) + '</span> <span class="muted small">' + h(UI.fmtDate(p.at)) + '</span>' : '<span class="selfrep small">' + h(t('Outside Kolabo · Unverified')) + '</span>') + '</div>'; }).join('') : '<p class="muted">' + h('No past work yet.') + '</p>') + '</div>';
    const reviews = '<div class="card"><h3>' + h(t('Reviews')) + '</h3>' + V.reviewList(uid, own) + '</div>';
    const foot = '<p class="muted small center">' + h('Member since ' + UI.monthYear(u.createdAt)) + (me.role === 'business' ? ' · <button type="button" class="linkbtn" data-act="report-open" data-type="user" data-id="' + h(uid) + '">' + h(t('Report')) + '</button> · <button type="button" class="linkbtn" data-act="block" data-uid="' + h(uid) + '" data-confirm="' + h('Block ' + c.displayName + '? You will not be able to send offers to each other.') + '" data-danger="1">' + h(t('Block')) + '</button>' : '') + '</p>';
    let main2 = '';
    if (me.role === 'business') { const can = K.canSendOffer(me.id, uid); main2 = '<div class="mainaction">' + (can.ok ? UI.link('#/offer-new/' + uid, 'Send offer', 'btn primary block') : '<div class="blocked">' + h(can.reason) + '</div>') + '</div>'; }
    if (visitor) main2 = '<div class="mainaction"><a class="btn primary block" href="/#/signup?role=business">' + h('Send an offer on Kolabo') + '</a></div>';
    if (admin) main2 = '<div class="mainaction">' + UI.link('#/admin/user/' + uid, 'Open in admin', 'btn block') + '</div>';
    return { title: c.displayName, back: visitor ? false : me.role === 'business' ? '#/browse' : true, nav: me.role === 'business' ? 'browse' : 'profile', html: top + V.marks(uid)
      + '<div class="creator-columns"><div>' + head + main2 + record + about + how + '</div>'
      + '<div>' + platforms + prices + aud + past + reviews + '</div></div>' + foot };
  }
  function stat(v, label, tone) { return '<div class="stat' + (tone ? ' ' + tone : '') + '"><b>' + h(v) + '</b><span>' + h(t(label)) + '</span></div>'; }
  V.stat = stat;

  // ---------- business profile (as a creator sees it) ----------
  V.businessHead = function (b, link) {
    const rec = K.businessRecord(b.userId);
    return '<div class="row">' + UI.avatar(b.businessName, b.color, b.hasLogo, 'lg') + '<div class="grow"><div class="name">' + (link ? '<a href="#/business/' + h(b.userId) + '">' + h(b.businessName) + '</a>' : h(b.businessName)) + (b.verification === 'verified' ? ' ' + UI.tick('business', b.userId) : '') + '</div><div class="muted small">' + h(b.category + ' · ' + b.area) + '</div><div>' + (b.verification === 'verified' ? UI.chip('Verified business', 'ok') : UI.chip('Not verified yet', 'mute')) + ' ' + (rec.rating ? UI.rating(rec.rating) + ' ' : '') + (rec.isNew ? UI.chip('New on Kolabo', 'info') : '') + '</div></div></div>';
  };
  V.businessRecordStats = function (uid) {
    const rec = K.businessRecord(uid);
    if (!rec.completed && !rec.paidY && !rec.neverStarted && !rec.cancelledByBusiness) return '<p>' + UI.chip('New on Kolabo', 'info') + ' ' + h(t('No deal history yet.')) + '</p>';
    return '<div class="stats">' + stat(rec.completed, 'Completed deals') + stat(rec.creatorsHired, 'Creators hired') + stat(rec.paidY ? rec.paidX + ' of ' + rec.paidY : '–', 'Paid on time', rec.paidY && rec.paidX < rec.paidY ? 'wait' : '') + stat(rec.neverStarted, 'Accepted, never started', rec.neverStarted ? 'bad' : '') + stat(rec.cancelledByBusiness, 'Cancelled by business', rec.cancelledByBusiness ? 'bad' : '') + '</div>';
  };
  UI.route('/business/:uid', function (uid) {
    const me = UI.me(), b = K.business(uid), u = K.user(uid);
    const own = me.id === uid, admin = me.role === 'admin';
    const linked = db().offers.some(function (o) { return o.businessId === uid && o.creatorId === me.id; });
    if (!b || (!own && !admin && !linked)) return { title: 'Business', back: true, html: UI.empty('Not found', 'You can view this profile once the business sends you an offer.') };
    const inDeal = db().deals.some(function (d) { return d.businessId === uid && d.creatorId === me.id; });
    return { title: b.businessName, back: true, html: (own ? '<div class="banner banner-info">' + UI.icon('dot') + '<div>' + h(t('This is what creators see in your offer. They’ll see your phone number and contact name once they accept.')) + '</div></div>' : '') + V.marks(uid)
      + '<div class="card">' + V.businessHead(b) + '</div>'
      + '<div class="card"><h3>' + h(t('Track record')) + '</h3><p class="muted small">' + h(t('Kolabo calculates these stats from this business’s deals and payments.')) + '</p>' + V.businessRecordStats(uid) + '</div>'
      + '<div class="card"><h3>' + h(t('Reviews')) + '</h3>' + V.reviewList(uid, own) + '</div>'
      + '<div class="card"><h3>' + h(t('About')) + '</h3><p>' + h(b.description || 'No description yet.') + '</p>' + UI.kv([b.pageUrl ? ['Page', '<span class="mono">' + h(b.pageUrl) + '</span>'] : null, b.website ? ['Website', '<span class="mono">' + h(b.website) + '</span>'] : null, b.address ? ['Address', h(b.address)] : null, (inDeal || admin) && u.phone ? ['Phone', h(u.phone) + ' <span class="muted small">(shown after acceptance)</span>'] : null]) + '</div>'
      + '<p class="muted small center">' + h('Member since ' + UI.monthYear(u.createdAt)) + (!own && !admin ? ' · <button type="button" class="linkbtn" data-act="report-open" data-type="user" data-id="' + h(uid) + '">' + h(t('Report')) + '</button> · <button type="button" class="linkbtn" data-act="block" data-uid="' + h(uid) + '" data-confirm="' + h('Block ' + b.businessName + '? Their open offers to you will be declined.') + '" data-danger="1">' + h(t('Block')) + '</button>' : '') + '</p>'
      + (admin ? '<div class="mainaction">' + UI.link('#/admin/user/' + uid, 'Open in admin', 'btn block') + '</div>' : '') };
  });
  A['tick-info'] = function (d) {
    let text = '';
    if (d.kind === 'business') { const b = K.business(d.id); if (!b || !b.verifiedAt) UI.fail('Nothing to show.'); text = 'Kolabo checked on ' + UI.fmtDate(b.verifiedAt) + ' that this business controls its page. Kolabo does not guarantee how it will behave.'; }
    else { const a = db().accounts.find(function (x) { return x.id === d.id; }); if (!a || a.followersChecked == null) UI.fail('Nothing to show.'); text = 'Kolabo checked on ' + UI.fmtDate(a.checkedAt) + ' that this creator controls this ' + K.PLATFORMS[a.platform].name + ' account and that it showed ' + a.followersChecked.toLocaleString('en-US') + ' followers. Kolabo does not guarantee that followers are real people.'; }
    UI.modal('What the tick means', '<p>' + h(text) + '</p><div class="btnrow"><button type="button" class="btn primary" data-act="close-modal">OK</button></div>'); return false;
  };
  A['report-open'] = function (d) {
    UI.modal('Report', '<form data-form="report" class="stack"><input type="hidden" name="type" value="' + h(d.type) + '"><input type="hidden" name="id" value="' + h(d.id) + '">' + UI.field('Reason', '<select name="reason">' + UI.opts(K.REPORT_REASONS, '', 'Choose') + '</select>') + UI.field('What happened?', '<textarea name="note" maxlength="500" rows="3"></textarea>', 'Only Kolabo admins see this.') + '<button class="btn primary block">' + h(t('Send report')) + '</button></form>'); return false;
  };
  F.report = function (v) { K.reportAbuse(UI.uid, v.type, v.id, v.reason, v.note); UI.closeModal(); UI.toast('We received your report. Kolabo will look at it.'); };
  A.block = function (d) { K.block(UI.uid, d.uid); UI.toast('Blocked. You will not get offers from each other.'); };
  F['review-reply'] = function (v) { K.replyReview(UI.uid, v.id, v.text); UI.toast('Your reply was published.'); };

  // Localized dialog copy stays separate from the original action payload.
  function promptCopy(title, text, note, ok) {
    return '<template class="prompt"><b>' + h(t(title)) + '</b><p>' + h(text) + '</p><small>' + h(note) + '</small><span>' + h(t(ok)) + '</span><span>' + h(t('Go back')) + '</span></template>';
  }

  // ---------- offer ----------
  V.termsCard = function (o, title) {
    const ds = K.deliverables(o.id);
    return '<div class="card terms"><h3>' + h(t(title || 'The terms')) + (o.lockedAt ? ' <span class="chip chip-ok">' + UI.icon('check') + h('Locked ' + UI.fmtDate(o.lockedAt)) + '</span>' : '') + '</h3>'
      + '<ol class="posts">' + ds.map(function (d) { return '<li>' + UI.pf(d.platform) + ' <b>' + h(K.FORMATS[d.format]) + '</b> on ' + h(K.PLATFORMS[d.platform].name) + (d.note ? '<br><span class="muted small">' + h(d.note) + '</span>' : '') + '</li>'; }).join('') + '</ol>'
      + UI.kv([
        ['Promoting', h(o.promoted)],
        o.compType !== 'barter' ? ['Cash', '<b>' + money(o.cash) + '</b><br><span class="muted small">' + h(t('The business pays Kolabo once the creator accepts. Kolabo pays the creator after the post is approved.')) + '</span>'] : null,
        o.compType !== 'cash' ? ['Product', h(o.barterDesc) + ' · worth <b>' + money(o.barterValue) + '</b> (agreed value)<br><span class="muted small">' + h({ courier: 'Sent by courier before work starts', creator_visit: 'Given when the creator visits', pickup: 'Creator collects it' }[o.barterMethod]) + '</span>'] : null,
        ['Post by', '<b>' + h(UI.fmtDate(o.dueDate)) + '</b>'],
        ['Time online', o.keepLive + ' days'],
        ['Business may repost', o.repost ? 'Yes, on its own pages' : 'No'],
        ['Disclosure', 'The post must be labelled as a paid partnership'],
        o.promoCode ? ['Promo code', '<span class="mono">' + h(o.promoCode) + '</span>'] : null
      ]) + '<div class="brief"><span class="lab">' + h(t('Brief')) + '</span><p>' + h(o.brief) + '</p></div></div>';
  };
  UI.route('/offer/:id', function (id) {
    const me = UI.me(), o = K.offer(id);
    if (!o || (me.role !== 'admin' && o.businessId !== me.id && o.creatorId !== me.id)) return { title: 'Offer', back: true, html: UI.empty('Not found', 'This offer is unavailable.') };
    const role = me.role, b = K.business(o.businessId), c = K.creator(o.creatorId), deal = K.dealOfOffer(o.id);
    const open = o.status === 'sent' || o.status === 'changes_requested';
    let banner = '', actions = '';
    if (o.status === 'sent') banner = bannerBox('wait', role === 'creator' ? t('Next step') : t('Waiting for {name}').replace('{name}', function () { return c.displayName; }), role === 'creator' ? t('Accept, decline or ask for changes.') : t('The creator can accept, decline or ask for changes.'), o.expiresAt, t('The offer expires if the creator doesn’t respond in time.'));
    if (o.status === 'changes_requested') banner = bannerBox('wait', role === 'business' ? t('Next step') : t('Waiting for {name}').replace('{name}', function () { return b.businessName; }), role === 'business' ? t('Update the offer or withdraw it.') : t('The business can update the offer or withdraw it.'), o.expiresAt, t('The offer expires if the business doesn’t update it in time.'));
    if (o.status === 'declined') banner = bannerBox('mute', t('Declined'), 'Reason: ' + (K.DECLINE_REASONS[o.declineReason] || 'not given') + '.');
    if (o.status === 'expired') banner = bannerBox('mute', t('Expired'), t('The 72-hour response window has closed.'));
    if (o.status === 'withdrawn') banner = bannerBox('mute', t('Withdrawn'), t('The business withdrew this offer.'));
    if (o.status === 'accepted' && deal) banner = bannerBox('ok', t('Accepted'), t('The deal has started. The agreed terms are now final.')) + UI.link('#/deal/' + deal.id, 'View deal', 'btn primary block');
    if (o.status === 'changes_requested') banner += '<div class="card"><h3>' + h(c.displayName + ' asked for changes') + '</h3><p>' + h(o.counterNote) + '</p>' + UI.kv([o.counterCash ? ['Proposed payment', '<b>' + money(o.counterCash) + '</b> instead of ' + money(o.cash)] : null, o.counterDue ? ['Proposed date', h(UI.fmtDate(o.counterDue))] : null]) + '</div>';
    if (role === 'creator' && o.status === 'sent') {
      actions = '<div class="mainaction stackbtns"><button type="button" class="btn primary block" data-act="offer-accept" data-id="' + h(o.id) + '" data-confirm="' + h('Accept this offer from ' + b.businessName + '? ' + V.payLine(o) + ', post by ' + UI.fmtDate(o.dueDate) + '. The terms will be locked.') + '" data-note="' + h((o.cash ? 'The business then has 72h to pay ' + money(o.cash) + ' to Kolabo. Do not start before you are told the money is held.' : 'Work starts when you have the product.') + (o.compType !== 'cash' ? ' If you take the product and do not post, you pay its value of ' + money(o.barterValue) + ' or return it.' : '')) + '" data-ok="Accept offer">' + h(t('Accept offer')) + promptCopy('Accept this offer?', b.businessName + ' · ' + V.payLine(o) + ' · ' + t('Post by') + ' ' + UI.fmtDate(o.dueDate), t('Accepting makes the terms final.') + ' ' + (o.cash ? t('The business has 72 hours to pay {amount} to Kolabo. Wait for payment confirmation before you start.').replace('{amount}', money(o.cash)) : t('Start work once you receive the product.')) + (o.compType !== 'cash' ? ' ' + t('If you receive the product but don’t post, return it or pay {amount}.').replace('{amount}', money(o.barterValue)) : ''), 'Accept offer') + '</button><div class="btnrow">' + UI.btn('Ask for changes', 'offer-changes-open', { id: o.id }) + UI.btn('Decline', 'offer-decline-open', { id: o.id }, 'ghost') + '</div></div>';
    }
    if (role === 'business' && open) actions = '<div class="mainaction stackbtns">' + (o.status === 'changes_requested' ? UI.link('#/offer-edit/' + o.id, 'Update offer', 'btn primary block') : '') + '<button type="button" class="btn ghost block" data-act="offer-withdraw" data-id="' + h(o.id) + '" data-confirm="' + h('Withdraw this offer to ' + c.displayName + '?') + '" data-danger="1" data-ok="Withdraw">' + h(t('Withdraw offer')) + promptCopy('Withdraw this offer?', c.displayName, t('The creator will no longer be able to accept it.'), 'Withdraw offer') + '</button></div>';
    if (role === 'business' && (o.status === 'declined' || o.status === 'expired' || o.status === 'withdrawn')) { const can = K.canSendOffer(me.id, o.creatorId); actions = '<div class="mainaction">' + (can.ok ? UI.link('#/offer-new/' + o.creatorId + '?from=' + o.id, 'Send a new offer', 'btn primary block') : '<div class="blocked">' + h(can.reason) + '</div>') + '</div>'; }
    const who = role === 'business' ? '<a class="card row" href="#/creator/' + h(c.userId) + '">' + UI.avatar(c.displayName, c.color, c.hasPhoto, 'lg') + '<div class="grow"><div class="name">' + h(c.displayName) + '</div><div class="muted small">' + h(c.categories.join(' · ')) + '</div></div>' + UI.icon('chev') + '</a>'
      : '<div class="card">' + V.businessHead(b, true) + V.businessRecordStats(b.userId) + '</div>' + V.marks(b.userId);
    return { title: 'Offer', back: role === 'creator' ? '#/offers' : role === 'admin' ? '#/admin/deals' : '#/deals', nav: role === 'creator' ? 'offers' : 'deals', html: '<div class="row gap">' + UI.st('offer', o.status) + '<span class="muted small">' + h('Sent ' + UI.fmtDT(o.sentAt) + (o.version > 1 ? ' · version ' + o.version : '')) + '</span></div>' + who + '<div class="offer-columns"><div>' + banner + actions + '</div><div>' + V.termsCard(o, 'Offer details') + timeline(o.id) + '</div></div>' };
  });
  // Adapt only system-authored deal instructions. Preserve the amount, deadline and original fallback.
  function dealInstruction(text, waiting) {
    const payment = /^Pay (৳[\d,]+) to Kolabo\. Kolabo holds it until the post is approved\.$/.exec(text);
    if (payment) return t(waiting ? 'The business needs to pay {amount} to Kolabo before work starts.' : 'Pay {amount} to Kolabo. The creator gets paid after the post is approved.').replace('{amount}', payment[1]);
    const approval = /^Approving releases the held (৳[\d,]+) to the creator\. With no answer it is approved automatically\.$/.exec(text);
    if (approval) return t('Kolabo pays the creator {amount} on approval. If the business doesn’t respond by the deadline, the post is approved automatically.').replace('{amount}', approval[1]);
    const settlement = /^Pay the decision payment of (৳[\d,]+) through Kolabo\.$/.exec(text);
    if (settlement) return t(waiting ? 'A settlement of {amount} is due through Kolabo.' : 'Pay the {amount} settlement through Kolabo.').replace('{amount}', settlement[1]);
    const refund = /^Answer the refund request of (৳[\d,]+)\.$/.exec(text);
    if (refund) return t('Respond to the refund request for {amount}.').replace('{amount}', refund[1]);
    const product = /^Pay the product value of (৳[\d,]+), or return the product\.$/.exec(text);
    if (product) return t(waiting ? 'The creator needs to return the product or pay {amount}.' : 'Return the product or pay its agreed value of {amount}.').replace('{amount}', product[1]);
    const messages = {
      'The creator says the product did not arrive. Send it again.': waiting ? 'The business needs to resend the missing delivery.' : 'The creator hasn’t received the product. Please send it again.',
      'If nothing is delivered by then, the deal is cancelled for non-delivery.': 'If the creator doesn’t submit the post by this deadline, the deal is cancelled.',
      'Review the post: approve it or ask for one fix.': waiting ? 'The business can approve the post or request one revision.' : 'Approve the post or request one revision.',
      'Review the post: approve it.': waiting ? 'The post is awaiting approval.' : 'Review the post for approval.',
      'Publish the post and submit the link.': waiting ? 'The creator needs to publish the post and share the link.' : 'Publish your post and share the link.',
      'Publish the posts and submit the links.': waiting ? 'The creator needs to publish the posts and share the links.' : 'Publish your posts and share the links.',
      'Send the product by courier and record it.': waiting ? 'The business needs to send the product by courier.' : 'Ship the product and add the tracking details.',
      'Confirm when the product arrives.': waiting ? 'The creator needs to confirm delivery.' : 'Confirm delivery once the product arrives.',
      'Make the fix and submit the post again.': waiting ? 'The creator needs to submit a revised post.' : 'Submit the revised post.',
      'Answer the request for more time.': 'Respond to the extension request.',
      'If this is not done in time, the deal is cancelled.': 'If this step isn’t completed in time, the deal is cancelled.',
      'With no answer it will be approved automatically.': 'The post is approved automatically if the business doesn’t respond in time.',
      'With no answer it will be marked as received.': 'If the creator doesn’t respond, delivery is confirmed automatically.',
      'If it is not resubmitted, the business decides on the first version.': 'If the deadline passes without a revision, the business reviews the original post.',
      'After that Kolabo decides on the evidence given.': 'Kolabo will then review the evidence and make a decision.'
    };
    return t(messages[text] || text);
  }

  function bannerBox(tone, who, text, until, auto) {
    return '<div class="banner banner-' + tone + ' big">' + UI.icon({ ok: 'check', wait: 'clock', bad: 'alert', mute: 'dash', info: 'dot' }[tone]) + '<div><b>' + h(who) + '</b><br>' + h(text) + (until ? '<br><span class="dl">' + h(t('Deadline') + ' · ' + UI.fmtDT(until) + ' · ' + UI.left(until)) + '</span>' : '') + (auto ? '<br><span class="small">' + h(auto) + '</span>' : '') + '</div></div>';
  }
  V.bannerBox = bannerBox;
  A['offer-accept'] = function (d) { const deal = K.respondOffer(UI.uid, d.id, { action: 'accept' }); UI.toast('Offer accepted. The terms are locked.'); UI.go('#/deal/' + deal.id, true); return false; };
  A['offer-withdraw'] = function (d) { K.withdrawOffer(UI.uid, d.id); UI.toast('Offer withdrawn.'); };
  A['offer-decline-open'] = function (d) { UI.modal('Decline offer', '<form data-form="offer-decline" class="stack"><input type="hidden" name="id" value="' + h(d.id) + '">' + UI.field('Reason', '<select name="reason">' + UI.opts(K.DECLINE_REASONS, '', 'Choose a reason') + '</select>', 'The business will see your reason.') + '<button class="btn danger block">' + h(t('Decline offer')) + '</button></form>'); return false; };
  F['offer-decline'] = function (v) { K.respondOffer(UI.uid, v.id, { action: 'decline', reason: v.reason }); UI.closeModal(); UI.toast('Offer declined.'); };
  A['offer-changes-open'] = function (d) {
    const o = K.offer(d.id); if (!o || o.creatorId !== UI.uid) UI.fail('Offer not found.');
    UI.modal('Ask for changes', '<form data-form="offer-changes" class="stack"><input type="hidden" name="id" value="' + h(d.id) + '">' + UI.field('What would you like changed?', '<textarea name="note" rows="3" maxlength="500" required></textarea>') + (o.compType !== 'barter' ? UI.field('Proposed cash amount (optional)', '<input name="counterCash" type="number" min="300" step="100" placeholder="' + h(o.cash) + '">') : '') + UI.field('Proposed posting date (optional)', '<input name="counterDue" type="date" min="' + UI.dateInput(K.now() + 3 * K.D) + '">') + '<p class="muted small">' + h(t('The business has 72 hours to update the offer. The terms are only final once you accept.')) + '</p><button class="btn primary block">' + h(t('Send request')) + '</button></form>'); return false;
  };
  F['offer-changes'] = function (v) { K.respondOffer(UI.uid, v.id, { action: 'changes', note: v.note, counterCash: v.counterCash, counterDue: v.counterDue ? UI.parseDate(v.counterDue) : null }); UI.closeModal(); UI.toast('Your request was sent to the business.'); };

  // ---------- timeline ----------
  const EV = { offer_sent: 'Offer sent', offer_updated: 'Offer updated', offer_withdrawn: 'Offer withdrawn', offer_declined: 'Offer declined', offer_expired: 'Offer expired after 72 hours', changes_requested: 'Changes requested', offer_accepted: 'Offer accepted. Terms confirmed.', payment_due: 'Payment requested', payment_held: 'Kolabo received the payment', payment_released: 'Creator paid', payment_refunded: 'Payment refunded', payment_paid: 'Paid through Kolabo', payment_voided: 'No payment due', product_value_asked: 'Product return or payment requested', product_returned: 'Product returned to business', deal_started: 'Deal started', handover_sent: 'Product sent or given', handover_received: 'Product received', handover_auto_received: 'Delivery confirmed automatically', handover_not_received: 'Product reported as not received', delivery_submitted: 'Post submitted', delivery_approved: 'Post approved', delivery_auto_approved: 'Post approved automatically', fix_requested: 'Revision requested', fix_not_made: 'Revision deadline missed', extension_requested: 'Extension requested', extension_approved: 'Extension approved', extension_declined: 'Extension declined', due_date_extended: 'Due date extended', marked_late: 'Post overdue', refund_requested: 'Refund requested', refund_accepted: 'Refund approved', refund_declined: 'Refund declined', deal_cancelled: 'Deal cancelled', deal_completed: 'Deal completed', dispute_opened: 'Dispute opened', dispute_answered: 'Dispute answered', dispute_withdrawn: 'Dispute withdrawn', dispute_decided: 'Kolabo resolved the dispute', decision_complied: 'Settlement paid', decision_not_complied: 'Settlement overdue after 7 days', review_submitted: 'Review submitted', reviews_published: 'Reviews published', admin_override: 'Action by Kolabo' };
  V.EV = EV;
  function timeline(offerId) {
    const evs = K.timelineOf(offerId);
    return '<div class="card"><h3>' + h(t('Timeline')) + '</h3><p class="muted small">' + h(t('This history is permanent. Entries can’t be edited or deleted.')) + '</p><ol class="timeline">' + evs.map(function (e) {
      const who = e.role === 'system' ? 'Automatic' : e.role === 'admin' ? 'Kolabo' : K.displayName(e.actorId);
      const tone = /not_received|late|dispute_opened|not_complied|cancelled|not_made|refund_declined|value_asked/.test(e.type) ? 'bad' : /held|released|refunded|_paid|returned|approved|completed|received|accepted|started|complied|published/.test(e.type) ? 'ok' : '';
      return '<li class="' + tone + '"><b>' + h(t(EV[e.type] || e.type)) + '</b>' + (e.note && e.type !== 'dispute_decided' ? '<span class="tnote">' + h(e.note) + '</span>' : '') + '<span class="muted small">' + h(UI.fmtDT(e.at) + ' · ' + who) + '</span></li>';
    }).join('') + '</ol></div>';
  }
  V.timeline = timeline;

  // ---------- deal ----------
  function payCard(p, me, d) {
    const mine = p.payerId === me.id, biz = K.displayName(d.businessId), cr = K.displayName(d.creatorId);
    const why = { deal: 'From ' + biz + ', for ' + cr, value: 'From ' + cr + ', because they kept the product without posting', settlement: 'From ' + K.displayName(p.payerId) + ' to ' + K.displayName(p.payeeId) + ', decided by Kolabo' }[p.kind];
    let s = '<div class="payrow"><div class="row"><b>' + h(t(K.kindName(p.kind))) + '</b><span class="grow"></span><b>' + money(p.amount) + '</b></div><div class="row wrap gap">' + UI.st('pay', p.status) + '<span class="muted small">' + h(why) + '</span></div>';
    if (p.paidAt) s += '<div class="small">' + h('Paid ' + UI.fmtDT(p.paidAt) + ' by ' + K.PAY_METHODS[p.method] + ' · ' + p.reference) + (p.onTime === false ? ' · <span class="bad">' + h(t('Paid late')) + '</span>' : '') + '</div>';
    else if (p.status === 'due') s += '<div class="small muted">' + h('Due ' + UI.deadline(p.dueAt)) + '</div>';
    if (p.status === 'held') s += '<div class="small">' + h(t(me.id === d.creatorId ? 'Kolabo received the payment. You’ll be paid once the post is approved.' : 'The payment stays with Kolabo until the post is approved, a refund is issued or a dispute is resolved.')) + '</div>';
    K.transfers(d.id).filter(function (x) { return x.paymentId === p.id; }).forEach(function (x) { s += '<div class="small">' + UI.icon('check') + ' ' + h(money(x.amount) + ({ payout: ' released to ', refund: ' refunded to ', pass_on: ' passed on to ' }[x.kind]) + K.displayName(x.toId) + ' · ' + UI.fmtDT(x.at) + ' · ' + x.reference) + '</div>'; });
    let action = '';
    if (mine && p.status === 'due' && (d.status !== 'disputed' || p.kind === 'settlement')) action = '<strong class="pay-amount">' + money(p.amount) + '</strong><button type="button" class="btn primary block" data-act="pay-open" data-id="' + h(p.id) + '">' + UI.icon('lock') + h(t(p.kind === 'deal' ? 'Pay {amount} to Kolabo' : 'Pay {amount}').replace('{amount}', money(p.amount))) + '</button>';
    if (p.kind === 'value' && p.status === 'due' && me.id === d.businessId && d.status === 'cancelled') s += '<button type="button" class="btn block" data-act="product-returned" data-deal="' + h(d.id) + '" data-confirm="' + h('Confirm that the product came back? ' + cr + ' then owes nothing for it.') + '" data-ok="Yes, it came back">' + h(t('Confirm product return')) + '</button>';
    return { detail: s + '</div>', action: action };
  }
  A['pay-open'] = function (d) {
    const p = db().payments.find(function (x) { return x.id === d.id; }); if (!p || p.payerId !== UI.uid || p.status !== 'due') UI.fail('There is nothing to pay here.');
    const b = { deal: t('Kolabo pays {creator} after the post is approved. If the creator cancels or doesn’t post, you get a full refund.').replace('{creator}', function () { return K.displayName(p.payeeId); }), value: 'This is the product value both sides agreed in the offer. Kolabo passes it on to ' + K.displayName(p.payeeId) + '.', settlement: 'This was decided by Kolabo. It is passed on to ' + K.displayName(p.payeeId) + '.' }[p.kind];
    UI.modal(t('Pay {amount}').replace('{amount}', money(p.amount)), '<p>' + h(b) + '</p><div class="simbox"><span class="demotag">SIMULATED</span><p>' + h(t('This is a simulated payment. No money will move, and you don’t need a card or wallet.')) + '</p></div>'
      + '<form data-form="pay" class="stack"><input type="hidden" name="id" value="' + h(p.id) + '"><div><span class="lab">' + h(t('Pay with')) + '</span><div class="seg">' + Object.keys(K.PAY_METHODS).map(function (m, i) { return '<label><input type="radio" name="method" value="' + m + '"' + (i === 0 ? ' checked' : '') + '><span>' + h(K.PAY_METHODS[m]) + '</span></label>'; }).join('') + '</div></div>'
      + '<button class="btn primary block">' + h(t('Pay {amount} (simulated)').replace('{amount}', money(p.amount))) + '</button></form>');
  };
  F.pay = function (v) { const p = K.pay(UI.uid, v.id, { method: v.method }); UI.closeModal(); UI.toast(p.kind === 'deal' ? 'Paid. Kolabo is holding ' + money(p.amount) + '.' : 'Paid. Kolabo passed it on to ' + K.displayName(p.payeeId) + '.'); };
  A['product-returned'] = function (d) { K.productReturned(UI.uid, d.deal); UI.toast('Recorded. Nothing more is owed for the product.'); };
  A['sent-open'] = function (d) {
    const ho = K.handover(d.deal), courier = !ho || ho.method === 'courier';
    UI.modal(courier ? 'Confirm shipment' : 'Confirm handover', '<form data-form="product-sent" class="stack"><input type="hidden" name="deal" value="' + h(d.deal) + '">' + UI.field(courier ? 'Courier and tracking number' : 'When and where did you hand it over?', '<input name="note" maxlength="200" placeholder="' + h(courier ? 'e.g. Sundarban Courier, tracking SCS48213' : 'e.g. Friday evening at the café') + '">') + '<label class="check"><input type="checkbox" name="proof" checked><span>' + h('Attach a photo (simulated)') + '</span></label><button class="btn primary block">' + h(t('Save')) + '</button></form>');
  };
  F['product-sent'] = function (v) { K.markSent(UI.uid, v.deal, { note: v.note, proof: v.proof }); UI.closeModal(); UI.toast('Recorded. The creator is asked to confirm.'); };
  A['handover-answer'] = function (d) { K.answerHandover(UI.uid, d.deal, d.yes === '1'); UI.toast(d.yes === '1' ? 'Product marked as received.' : 'Reported as not received.', d.yes === '1' ? 'ok' : 'bad'); };
  A['deliver-open'] = function (d) {
    const deal = K.deal(d.deal); if (!deal || deal.creatorId !== UI.uid) UI.fail('Deal not found.');
    const o = K.offer(deal.offerId), ho = K.handover(deal.id);
    UI.modal('Submit the post', '<form data-form="deliver" class="stack"><input type="hidden" name="deal" value="' + h(deal.id) + '">' + K.deliverables(o.id).map(function (dv) { return UI.field(K.PLATFORMS[dv.platform].name + ' ' + lc(K.FORMATS[dv.format]) + ': link to the post', '<input name="link_' + h(dv.id) + '" data-pf="' + h(dv.platform) + '" value="' + h(dv.postUrl || '') + '" placeholder="https://…" autocomplete="off">'); }).join('')
      + '<button type="button" class="btn small" data-act="fake-links">' + h(t('Use demo links')) + '</button><p class="muted small">' + h(t('Demo accounts can use sample links. Kolabo saves a simulated screenshot of each post with the deal.')) + '</p>'
      + '<label class="check"><input type="checkbox" name="labelled"><span>' + h('The post is labelled as a paid partnership.') + '</span></label>'
      + (ho && ho.method !== 'courier' && (ho.status === 'pending' || ho.status === 'sent') ? '<label class="check"><input type="checkbox" name="receivedBarter"><span>' + h('I received what was promised: ' + o.barterDesc + '.') + '</span></label>' : '')
      + '<p class="muted small">' + h(t('The business has 72 hours to review your post and can request one revision per deal. If the review deadline passes without a response, the post is approved automatically.')) + '</p><button class="btn primary block">' + h(t('Submit')) + '</button></form>'); return false;
  };
  F.deliver = function (v) { const links = {}; Object.keys(v).forEach(function (k) { if (k.indexOf('link_') === 0) links[k.slice(5)] = v[k].trim(); }); K.submitDelivery(UI.uid, v.deal, { links: links, labelled: v.labelled, receivedBarter: v.receivedBarter }); UI.closeModal(); UI.toast('Submitted. The business has 72h to review it.'); };
  A.approve = function (d) { const held = K.held(d.deal); K.approveDelivery(UI.uid, d.deal); UI.toast(held ? 'Approved. Kolabo released ' + money(held) + ' to the creator.' : 'Post approved.'); };
  A['fix-open'] = function (d) { UI.modal('Request a revision', '<form data-form="fix" class="stack"><input type="hidden" name="deal" value="' + h(d.deal) + '"><p>' + h(t('You can request one revision per deal. Explain which part of the brief the post doesn’t meet.')) + '</p>' + UI.field('What should change?', '<textarea name="note" rows="3" minlength="20" maxlength="500" placeholder="Refer to the brief"></textarea>') + '<p class="muted small">' + h(t('The creator has 72 hours to submit the revised post.')) + '</p><button class="btn primary block">' + h(t('Send revision request')) + '</button></form>'); return false; };
  F.fix = function (v) { K.requestFix(UI.uid, v.deal, v.note); UI.closeModal(); UI.toast('Fix request sent.'); };
  A['ext-open'] = function (d) { UI.modal('Ask for more time', '<form data-form="ext" class="stack"><input type="hidden" name="deal" value="' + h(d.deal) + '"><p>' + h(t('Before the due date, you can request up to 7 extra days. You can do this once per deal.')) + '</p>' + UI.field('How many more days?', '<select name="days">' + UI.opts(['1', '2', '3', '4', '5', '6', '7'], '2') + '</select>') + '<button class="btn primary block">' + h(t('Request extension')) + '</button></form>'); return false; };
  F.ext = function (v) { K.requestExtension(UI.uid, v.deal, v.days); UI.closeModal(); UI.toast('Request sent. The business has 48h to answer.'); };
  A['ext-answer'] = function (d) { K.answerExtension(UI.uid, d.deal, d.yes === '1'); UI.toast(d.yes === '1' ? 'More time approved.' : 'Request declined.'); };
  A['extend-open'] = function (d) { UI.modal('Extend the due date', '<form data-form="extend" class="stack"><input type="hidden" name="deal" value="' + h(d.deal) + '">' + UI.field('Extend by', '<select name="days">' + UI.opts({ 1: '1 day', 2: '2 days', 3: '3 days', 5: '5 days', 7: '7 days', 14: '14 days' }, '3') + '</select>', 'You can extend a deal up to 3 times.') + '<button class="btn primary block">' + h(t('Extend')) + '</button></form>'); return false; };
  F.extend = function (v) { K.extendDue(UI.uid, v.deal, v.days); UI.closeModal(); UI.toast('Due date extended.'); };
  A['cancel-open'] = function (d) {
    const out = K.cancelOutcome(UI.uid, d.deal);
    UI.modal('Cancel this deal', '<p>' + h(out.text) + '</p>' + (out.allowed ? '<button type="button" class="btn danger block" data-act="cancel-do" data-deal="' + h(d.deal) + '">' + h(t('Cancel the deal')) + '</button>' : '')
      + '<button type="button" class="btn block" data-act="refund-open" data-deal="' + h(d.deal) + '">' + h(t(K.user(UI.uid).role === 'business' ? 'Request a refund instead' : 'Propose ending the deal instead')) + '</button>');
  };
  A['cancel-do'] = function (d) { K.cancelDeal(UI.uid, d.deal); UI.closeModal(); UI.toast('The deal was cancelled.', 'bad'); };
  A['refund-open'] = function (d) {
    const deal = K.deal(d.deal); if (!deal || (deal.businessId !== UI.uid && deal.creatorId !== UI.uid)) UI.fail('Deal not found.');
    const held = K.held(deal.id), biz = deal.businessId === UI.uid, who = K.displayName(biz ? deal.creatorId : deal.businessId), ho = K.handover(deal.id);
    UI.modal(biz ? 'Request a refund' : 'Propose ending the deal', '<p>' + h(held ? t('Paid to Kolabo') + ' · ' + money(held) + '. ' + t(biz ? 'Request a full or partial refund. The creator receives the remaining balance.' : 'Choose how much to refund to the business. You receive the remaining balance.') : t('There’s no payment to refund. If you both agree, the deal ends.')) + '</p><p class="muted small">' + h(t('{name} has 48 hours to respond. If you both agree, the deal ends without fault.').replace('{name}', function () { return who; }) + ' ' + t(biz ? 'If they decline or don’t respond, you can ask Kolabo to resolve the issue.' : 'If they decline or don’t respond, the deal continues.') + (ho && ho.status !== 'pending' ? ' ' + t('The creator keeps the product. If you disagree, report a problem instead.') : '')) + '</p>'
      + '<form data-form="refund" class="stack"><input type="hidden" name="deal" value="' + h(deal.id) + '">' + (held ? UI.field('Refund to the business (৳)', '<input name="refund" type="number" min="0" max="' + held + '" step="1" value="' + held + '">', 'Between ' + money(0) + ' and ' + money(held) + '.') : '<input type="hidden" name="refund" value="0">') + UI.field('Reason', '<textarea name="note" rows="3" maxlength="500"></textarea>', 'Both of you can see this reason. Use at least 10 characters.') + '<button class="btn primary block">' + h(t(biz ? 'Send refund request' : 'Send proposal')) + '</button></form>');
  };
  F.refund = function (v) { K.proposeCancel(UI.uid, v.deal, v.refund, v.note); UI.closeModal(); UI.toast('Sent. The other side has 48h to answer.'); };
  A['cancel-answer'] = function (d) { K.answerCancelProposal(UI.uid, d.deal, d.yes === '1'); UI.toast(d.yes === '1' ? 'Agreed. Kolabo has settled the money.' : 'You said no. The deal continues.'); };
  A['dispute-open'] = function (d) {
    const reasons = {}; K.disputeReasonsFor(UI.uid, d.deal).forEach(function (r) { reasons[r] = K.DISPUTE_REASONS[r]; });
    UI.modal('Report a problem', '<form data-form="dispute" class="stack"><input type="hidden" name="deal" value="' + h(d.deal) + '"><p>' + h(t('Opening a dispute pauses any pending payout. The other party has 72 hours to respond. Kolabo then reviews the agreed terms and timeline to make a decision.')) + '</p>' + UI.field('What is the problem?', '<select name="reason">' + UI.opts(reasons, '', 'Choose') + '</select>') + UI.field('What happened?', '<textarea name="statement" rows="4" maxlength="1000"></textarea>') + UI.field('Evidence files (simulated)', '<select name="files">' + UI.opts({ 0: 'None', 1: '1 screenshot', 2: '2 screenshots', 3: '3 screenshots' }, '1') + '</select>') + '<button class="btn danger block">' + h(t('Open dispute')) + '</button></form>'); return false;
  };
  F.dispute = function (v) { K.openDisputeBy(UI.uid, v.deal, v.reason, v.statement, Number(v.files)); UI.closeModal(); UI.toast('Dispute opened. The other side has 72h to answer.', 'bad'); };
  A['dispute-answer-open'] = function (d) { UI.modal('Respond to dispute', '<form data-form="dispute-answer" class="stack"><input type="hidden" name="id" value="' + h(d.id) + '">' + UI.field('Your response', '<textarea name="statement" rows="4" maxlength="1000"></textarea>') + UI.field('Evidence files (simulated)', '<select name="files">' + UI.opts({ 0: 'None', 1: '1 screenshot', 2: '2 screenshots', 3: '3 screenshots' }, '1') + '</select>') + '<button class="btn primary block">' + h(t('Send response')) + '</button></form>'); return false; };
  F['dispute-answer'] = function (v) { K.answerDispute(UI.uid, v.id, v.statement, Number(v.files)); UI.closeModal(); UI.toast('Your answer was sent. Kolabo will decide.'); };
  A['dispute-withdraw'] = function (d) { K.withdrawDispute(UI.uid, d.id); UI.toast('Dispute withdrawn. The deal continues.'); };
  F.review = function (v) { K.submitReview(UI.uid, v.deal, v.stars, v.text); UI.toast('Thank you. Your review was saved.'); };

  function disputeCard(ds, me, d) {
    const ev = db().evidence.filter(function (e) { return e.disputeId === ds.id; });
    let s = '<div class="card dispute"><h3>' + h('Dispute: ' + K.DISPUTE_REASONS[ds.reason]) + '</h3><div class="row gap wrap">' + UI.st('dispute', ds.status) + '<span class="muted small">' + h('Opened ' + UI.fmtDT(ds.createdAt) + ' by ' + (ds.bySystem ? 'Kolabo (automatic)' : K.displayName(ds.claimantId))) + '</span></div>'
      + '<div class="statement"><b>' + h(K.displayName(ds.claimantId)) + (ds.bySystem ? ' ' + h('(opened automatically on their behalf)') : '') + '</b><p>' + h(ds.statement) + '</p></div>'
      + (ds.responseStatement ? '<div class="statement"><b>' + h(K.displayName(ds.respondentId)) + '</b><p>' + h(ds.responseStatement) + '</p></div>' : (ds.status === 'awaiting_response' ? '<p class="muted small">' + h(K.displayName(ds.respondentId) + ' can answer ' + UI.deadline(ds.responseDueAt) + '.') + '</p>' : '<p class="muted small">' + h(K.displayName(ds.respondentId) + ' did not answer.') + '</p>'))
      + (ev.length ? '<p class="small muted">' + h(t('Evidence files (simulated)') + ' · ' + ev.length) + '</p>' : '');
    if (ds.status === 'decided') s += '<div class="decision"><b>' + h("Kolabo's decision · " + UI.fmtDate(ds.decidedAt)) + '</b><p>' + h(ds.decisionNote) + '</p>' + UI.kv([['Finding', h({ upheld: 'Upheld', partly_upheld: 'Partly upheld', rejected: 'Rejected', no_fault: 'No fault' }[ds.finding])], ['The deal', h({ complete: 'Marked completed', cancel: 'Cancelled', resume: 'Continues' }[ds.dealOutcome])], ds.heldToCreator || ds.heldToBusiness ? ['Payment breakdown', h([ds.heldToCreator ? money(ds.heldToCreator) + ' to the creator' : '', ds.heldToBusiness ? money(ds.heldToBusiness) + ' back to the business' : ''].filter(Boolean).join(', '))] : null, ds.amountOwed ? ['Owed', '<b>' + money(ds.amountOwed) + '</b> by ' + h(K.displayName(ds.owedBy)) + ', ' + h(UI.deadline(ds.complyBy).replace(/ · .*/, '')) + ' ' + UI.st('compliance', ds.compliance)] : null]) + '</div>';
    if (ds.status === 'awaiting_response' && ds.respondentId === me.id) s += UI.btn('Respond to dispute', 'dispute-answer-open', { id: ds.id }, 'primary block');
    if ((ds.status === 'awaiting_response' || ds.status === 'under_review') && ds.claimantId === me.id && !ds.bySystem) s += '<button type="button" class="btn ghost block" data-act="dispute-withdraw" data-id="' + h(ds.id) + '" data-confirm="Withdraw this dispute? The deal continues from where it stopped.">' + h(t('Withdraw dispute')) + '</button>';
    if (me.role === 'admin' && ds.status !== 'withdrawn') s += UI.link('#/admin/dispute/' + ds.id, ds.status === 'decided' ? 'View decision' : 'Decide this dispute', 'btn primary block');
    return s + '</div>';
  }
  V.disputeCard = disputeCard;

  UI.route('/deal/:id', function (id) {
    const me = UI.me(), d = K.deal(id);
    if (!d || (me.role !== 'admin' && d.businessId !== me.id && d.creatorId !== me.id)) return { title: 'Deal', back: true, html: UI.empty('Not found', 'This deal does not exist, or it is not yours.') };
    const admin = me.role === 'admin', role = admin ? 'admin' : (d.businessId === me.id ? 'business' : 'creator');
    const o = K.offer(d.offerId), b = K.business(d.businessId), c = K.creator(d.creatorId);
    const otherId = role === 'business' ? d.creatorId : d.businessId, st = K.dealState(d), ho = K.handover(d.id), pays = K.payments(d.id);
    const turnName = st.turn === 'business' ? b.businessName : st.turn === 'creator' ? c.displayName : st.turn === 'admin' ? 'Kolabo' : '';
    const myTurn = st.turn === role, alsoMe = st.also === role;
    const banner = (alsoMe ? bannerBox('wait', t('Next step'), dealInstruction(st.alsoText), st.alsoUntil) : '') + bannerBox(st.tone === 'ok' ? 'ok' : st.tone === 'bad' ? 'bad' : 'wait', st.turn === 'none' ? UI.stLabel('deal', d.status) : (myTurn ? t('Next step') : t('Waiting for {name}').replace('{name}', function () { return turnName; })), dealInstruction(st.text, !myTurn), st.until, dealInstruction(st.auto));
    const steps = [['Accepted', true], o.cash ? ['Funded', !!(K.curPay(d.id, 'deal') && K.curPay(d.id, 'deal').paidAt)] : null, ['In progress', !!d.startedAt], ['Submitted', !!d.firstDeliveredAt], ['Completed', d.status === 'completed']].filter(Boolean);
    const stepper = '<ol class="stepper">' + steps.map(function (s) { return '<li class="' + (s[1] ? 'done' : '') + '"><span>' + (s[1] ? UI.icon('check') : '') + '</span>' + h(t(s[0])) + '</li>'; }).join('') + '</ol>';
    const head = '<div class="deal-head"><div class="row">' + (admin ? UI.userAvatar(d.businessId) + UI.userAvatar(d.creatorId) : V.networkAvatar(otherId, o.id)) + '<div class="grow"><div class="name">' + (admin ? '<a href="#/business/' + h(d.businessId) + '">' + h(b.businessName) + '</a> × <a href="#/creator/' + h(d.creatorId) + '">' + h(c.displayName) + '</a>' : '<a href="#/' + (role === 'business' ? 'creator' : 'business') + '/' + h(otherId) + '">' + h(K.displayName(otherId)) + '</a>') + '</div><div class="muted small">' + h(V.postsLine(o)) + '</div></div>' + UI.st('deal', d.status) + '</div><div class="deal-value"><b>' + h(V.payLine(o)) + '</b> <span>' + h(t('Post by') + ' ' + UI.fmtDate(d.dueDate)) + '</span></div>' + stepper + '</div>';

    // actions for the signed-in side
    let act = '';
    const live = K.isLive(d);
    if (!admin) {
      if (ho && role === 'business' && live && (ho.status === 'pending' || (ho.status === 'not_received' && !ho.resendUsed))) act += UI.btn(ho.method === 'courier' ? (ho.status === 'pending' ? 'Confirm shipment' : 'Confirm reshipment') : 'Confirm handover', 'sent-open', { deal: d.id }, st.turn === 'business' && ho.method === 'courier' && !(K.curPay(d.id, 'deal') && K.curPay(d.id, 'deal').status === 'due') ? 'primary block' : 'block');
      if (ho && ho.status === 'sent' && role === 'creator' && live) act += '<div class="card"><b>' + h(t(ho.method === 'courier' ? 'Has the product arrived?' : 'Did you receive the product?')) + '</b><p class="small">' + h(ho.sentNote) + '<br>' + h(t('If you don’t respond by {date}, delivery is confirmed automatically.').replace('{date}', UI.fmtDT(ho.sentAt + K.BR.handoverD * K.D)) + ' · ' + UI.left(ho.sentAt + K.BR.handoverD * K.D)) + '</p><div class="btnrow"><button type="button" class="btn primary" data-act="handover-answer" data-deal="' + h(d.id) + '" data-yes="1" data-confirm="' + h('Confirm that you received: ' + o.barterDesc + '?') + '" data-ok="Yes, received">' + h(t('Received')) + '</button><button type="button" class="btn danger" data-act="handover-answer" data-deal="' + h(d.id) + '" data-yes="0" data-confirm="Report that the product did not arrive?" data-danger="1" data-ok="Not received">' + h(t('Not received')) + '</button></div></div>';
      if (role === 'creator' && (d.status === 'in_progress' || d.status === 'fix_requested')) {
        if (d.status === 'fix_requested') act += '<div class="card"><b>' + h(t('Requested revision')) + '</b><p>' + h(d.fixNote) + '</p></div>';
        act += UI.btn(d.status === 'fix_requested' ? 'Submit revised post' : 'Submit the post', 'deliver-open', { deal: d.id }, 'primary block');
        if (d.status === 'in_progress' && d.extension.status === 'none' && K.now() <= d.dueDate) act += UI.btn('Ask for more time', 'ext-open', { deal: d.id }, 'block');
      }
      if (role === 'business' && d.extension.status === 'requested' && d.status === 'in_progress') act += '<div class="card"><b>' + h(c.displayName + ' · ' + t('Extra days requested') + ' · ' + d.extension.days) + '</b><p class="small">' + h(t('Deadline') + ' · ' + UI.fmtDT(d.extension.at + K.BR.extAnswerH * K.H) + ' · ' + UI.left(d.extension.at + K.BR.extAnswerH * K.H) + '. ' + t('The due date stays the same unless you approve.')) + '</p><div class="btnrow">' + UI.btn('Approve', 'ext-answer', { deal: d.id, yes: 1 }, 'primary') + UI.btn('Decline', 'ext-answer', { deal: d.id, yes: 0 }) + '</div></div>';
      if (role === 'creator' && d.extension.status === 'requested') act += '<p class="muted small center">' + h(t('Extra days requested') + ' · ' + d.extension.days + ' · ' + t('Waiting for the business')) + '</p>';
      if (role === 'business' && d.status === 'delivered') {
        act += (d.fixNotMade ? '<div class="banner banner-wait">' + UI.icon('clock') + '<div>' + h(t('The revision deadline has passed. Review the original post below.')) + '</div></div>' : '')
          + '<button type="button" class="btn primary block" data-act="approve" data-deal="' + h(d.id) + '" data-confirm="' + h('Approve this post from ' + c.displayName + '?' + (K.held(d.id) ? ' Kolabo releases ' + money(K.held(d.id)) + ' to them. This cannot be undone.' : '')) + '" data-ok="Approve">' + h(t('Approve the post')) + promptCopy('Approve this post?', c.displayName, (K.held(d.id) ? t('Kolabo will pay the creator {amount}.').replace('{amount}', money(K.held(d.id))) + ' ' : '') + t('You can’t undo this approval.'), 'Approve the post') + '</button>' + (d.fixUsed ? '' : UI.btn('Request a revision', 'fix-open', { deal: d.id }, 'block'));
      }
      const pr = d.cancelProposal;
      if (pr.status === 'proposed' && live) {
        const rest = K.held(d.id) - pr.refund;
        if (pr.by !== role) act += '<div class="card"><b>' + h(K.displayName(otherId) + (pr.by === 'business' ? ' asks for a refund of ' : ' offers to end the deal with a refund of ') + money(pr.refund)) + '</b><p>' + h(pr.note) + '</p><p class="small">' + h((rest > 0 ? (role === 'creator' ? 'You would still get ' : 'The creator would get ') + money(rest) + '. ' : '') + 'The deal would end with no fault on either side. Answer ' + UI.deadline(pr.at + K.BR.cancelProposalH * K.H) + '.') + '</p><div class="btnrow">' + UI.btn('Agree', 'cancel-answer', { deal: d.id, yes: 1, confirm: 'End this deal with a refund of ' + money(pr.refund) + ' to the business' + (rest > 0 ? ' and ' + money(rest) + ' to the creator' : '') + '? This cannot be undone.', danger: 1, ok: 'Agree' }, 'danger') + UI.btn('Decline', 'cancel-answer', { deal: d.id, yes: 0 }) + '</div></div>';
        else act += '<p class="muted small center">' + h('You asked to end the deal with a refund of ' + money(pr.refund) + '. Waiting for an answer.') + '</p>';
      }
    }
    // payments
    const payments = pays.map(function (p) { return payCard(p, me, d); });
    const payActions = payments.map(function (p) { return p.action; }).join('');
    const payHtml = pays.length ? '<div class="card"><h3>' + UI.icon('lock') + ' ' + h(t('Payment details')) + '</h3><p class="muted small">' + h(t('Always pay through Kolabo. Payments made outside Kolabo aren’t protected.')) + '</p>' + payments.map(function (p) { return p.detail; }).join('') + '</div>' : (o.compType === 'barter' ? '' : '');
    const hoHtml = ho ? '<div class="card"><h3>' + UI.icon('box') + ' ' + h(t('Product handover')) + '</h3>' + UI.kv([['Product', h(o.barterDesc) + ' · worth ' + money(o.barterValue)], ['Delivery method', h(barterHow[ho.method])], ['Status', UI.st('handover', ho.status)], ho.sentNote ? [ho.method === 'courier' ? 'Sent' : 'Given', h(ho.sentNote + ' · ' + UI.fmtDT(ho.sentAt))] : null]) + (ho.method !== 'courier' && ho.status === 'pending' ? '<p class="muted small">' + h(t('The creator confirms receipt when they submit the post.')) + '</p>' : '') + '</div>' : '';
    const dvs = K.deliverables(o.id);
    const delivHtml = d.firstDeliveredAt ? '<div class="card"><h3>' + h(t('Submitted posts')) + '</h3>' + dvs.map(function (dv) { return '<div class="plat">' + UI.pf(dv.platform) + '<div class="grow"><b>' + h(K.FORMATS[dv.format]) + '</b><br><span class="mono small">' + h(dv.postUrl) + '</span><br><span class="small muted">' + h('Submitted ' + UI.fmtDT(dv.submittedAt) + ' · screenshot kept' + (dv.submissions > 1 ? ' · ' + t('Revised post') : '')) + '</span></div></div>'; }).join('') + (d.firstDeliveredAt ? '<p class="small">' + (d.firstDeliveredOnTime ? '<span class="checked">' + UI.icon('tick') + ' ' + h(t('First submission on time')) + '</span>' : '<span class="bad">' + UI.icon('alert') + ' ' + h(t('First submission late')) + '</span>') + '</p>' : '') + '</div>' : '';
    // contact, shown only to the two sides
    const bu = K.user(d.businessId), cu = K.user(d.creatorId);
    const contact = '<div class="card"><h3>' + h(t('Contact')) + '</h3><p class="muted small">' + h(t('Only the business and creator can see these details after the offer is accepted.')) + '</p>' + UI.kv(role === 'creator' ? [['Contact person', h(b.contactPerson || bu.name)], ['Phone', h(bu.phone || 'not given')]] : role === 'business' ? [['Phone', h(cu.phone)]] : [['Business', h((b.contactPerson || bu.name) + ' · ' + bu.phone)], ['Creator', h(cu.name + ' · ' + cu.phone + ' · pays to ' + (K.PAY_METHODS[c.payoutMethod] || '') + ' ' + c.payoutNumber)]]) + '</div>';
    // reviews
    const revs = db().reviews.filter(function (r) { return r.dealId === d.id; });
    let revHtml = '';
    if (!admin && K.canReview(me.id, d.id)) revHtml += '<form data-form="review" class="card stack"><h3>' + h('Review ' + K.displayName(otherId)) + '</h3><input type="hidden" name="deal" value="' + h(d.id) + '"><div class="starpick">' + [5, 4, 3, 2, 1].map(function (n) { return '<input type="radio" name="stars" id="st' + n + '" value="' + n + '"><label for="st' + n + '" title="' + n + ' stars">' + UI.icon('star') + '</label>'; }).join('') + '</div>' + UI.field('What should others know? (optional)', '<textarea name="text" rows="3" maxlength="500"></textarea>') + '<p class="muted small">' + h('Neither side sees the other\'s review until both have written one, or until ' + UI.fmtDate(d.endedAt + K.BR.reviewD * K.D) + '. A review cannot be edited afterwards.') + '</p><button class="btn primary block">' + h(t('Submit review')) + '</button></form>';
    revs.forEach(function (r) {
      const mine = r.authorId === me.id;
      if (r.status === 'submitted') { if (mine) revHtml += '<div class="card"><h3>' + h('Your review is saved') + '</h3><div class="stars">' + stars(r.stars) + '</div><p>' + h(r.text) + '</p><p class="muted small">' + h('It will be published when ' + K.displayName(r.subjectId) + ' also reviews, or on ' + UI.fmtDate(d.endedAt + K.BR.reviewD * K.D) + ', whichever comes first.') + '</p></div>'; else if (admin) revHtml += '<div class="card"><p class="muted small">' + h(K.displayName(r.authorId) + ' has submitted a review. It is not published yet.') + '</p></div>'; else revHtml += '<div class="card"><p class="muted small">' + h(K.displayName(r.authorId) + ' has reviewed you. You will see it after you review them, or on ' + UI.fmtDate(d.endedAt + K.BR.reviewD * K.D) + '.') + '</p></div>'; }
      else if (r.status === 'hidden') revHtml += '<div class="card"><p class="muted small">' + h('A review by ' + K.displayName(r.authorId) + ' was hidden by Kolabo: ' + K.HIDE_REASONS[r.hiddenReason] + '.') + '</p></div>';
      else revHtml += '<div class="card"><h3>' + h(K.displayName(r.authorId) + ' reviewed ' + K.displayName(r.subjectId)) + '</h3><div class="review"><span class="stars">' + stars(r.stars) + '</span>' + (r.text ? '<p>' + h(r.text) + '</p>' : '') + (r.replyText ? '<div class="reply"><b>' + h('Reply from ' + K.displayName(r.subjectId)) + '</b><br>' + h(r.replyText) + '</div>' : (r.subjectId === me.id ? '<form data-form="review-reply" class="replyform"><input type="hidden" name="id" value="' + h(r.id) + '"><input name="text" maxlength="500" placeholder="' + h('Write one reply') + '"><button class="btn small">' + h(t('Reply')) + '</button></form>' : '')) + '</div></div>';
    });
    // secondary actions
    let more = '';
    if (!admin) {
      const reasons = K.disputeReasonsFor(me.id, d.id);
      const canCancel = ['awaiting_start', 'in_progress'].indexOf(d.status) >= 0, canAsk = live && d.cancelProposal.status !== 'proposed' && d[role === 'business' ? 'refundAsksBusiness' : 'refundAsksCreator'] < K.BR.refundAskMax;
      more = '<div class="card morecard"><h3>' + h(t('Other options')) + '</h3>'
        + (role === 'business' && (d.status === 'in_progress' || d.status === 'awaiting_start') ? UI.btn('Extend the due date', 'extend-open', { deal: d.id }, 'block') : '')
        + (canAsk ? UI.btn(role === 'business' ? 'Request a refund' : 'Propose a refund and cancellation', 'refund-open', { deal: d.id }, 'block') : '')
        + (canCancel ? UI.btn('Cancel the deal', 'cancel-open', { deal: d.id }, 'block') : '')
        + (reasons.length ? UI.btn('Report a problem', 'dispute-open', { deal: d.id }, 'block dangerline') : '')
        + (role === 'business' && d.status === 'completed' && K.canSendOffer(me.id, d.creatorId).ok ? UI.link('#/offer-new/' + d.creatorId + '?from=' + o.id, 'Offer again with the same terms', 'btn block') : '')
        + (role === 'business' && !canAsk && !canCancel && !reasons.length && d.status !== 'completed' ? '<p class="muted small">' + h(t('There are no further actions for this deal.')) + '</p>' : '') + '</div>';
    } else more = window.KolaboAdmin ? window.KolaboAdmin.dealActions(d) : '';
    const dsHtml = K.disputes(d.id).slice().reverse().map(function (ds) { return disputeCard(ds, me, d); }).join('');
    return { title: 'Deal', back: admin ? '#/admin/deals' : '#/deals', nav: 'deals', html: head
      + '<div class="deal-columns"><div><div class="turn-panel">' + banner + payActions + '</div>'
      + act + dsHtml + hoHtml + delivHtml + revHtml + V.termsCard(o, 'Agreed terms') + '</div>'
      + '<div>' + payHtml + contact + timeline(o.id) + more + '</div></div>' };
  });

  // ---------- lists ----------
  V.dealCard = function (d, me) {
    const o = K.offer(d.offerId), otherId = me.role === 'business' ? d.creatorId : d.businessId, st = K.dealState(d), role = me.role;
    const mine = st.turn === role || st.also === role; if (st.also === role) { st.text = st.alsoText; st.until = st.alsoUntil; }
    return '<a class="card dcard" href="#/deal/' + h(d.id) + '"><div class="row">' + V.networkAvatar(otherId, o.id) + '<div class="grow"><div class="name">' + h(K.displayName(otherId)) + '</div><div class="muted small">' + h(V.postsLine(o)) + ' · ' + h(V.payLine(o)) + '</div></div>' + UI.st('deal', d.status) + '</div>'
      + (['completed', 'cancelled'].indexOf(d.status) < 0 || st.turn !== 'none' ? '<div class="next ' + (mine ? 'mine' : '') + ' ' + st.tone + '">' + (mine ? '<b>' + h(t('Next step')) + ':</b> ' : '') + h(dealInstruction(st.text, !mine)) + (st.until ? ' <span class="dl">' + h(UI.left(st.until)) + '</span>' : '') + '</div>' : '<div class="muted small">' + h((d.status === 'completed' ? 'Completed ' : 'Cancelled ') + UI.fmtDate(d.completedAt || d.cancelledAt)) + (K.canReview(me.id, d.id) ? ' · <b class="teal">' + h(t('Leave a review')) + '</b>' : '') + '</div>') + '</a>';
  };
  V.offerCard = function (o, me) {
    const otherId = me.role === 'business' ? o.creatorId : o.businessId, b = K.business(o.businessId);
    const deal = K.dealOfOffer(o.id);
    return '<a class="card dcard" href="' + (deal ? '#/deal/' + h(deal.id) : '#/offer/' + h(o.id)) + '"><div class="row">' + V.networkAvatar(otherId, o.id) + '<div class="grow"><div class="name">' + h(K.displayName(otherId)) + (me.role === 'creator' && b.verification === 'verified' ? ' <span class="tickmark">' + UI.icon('tick') + '</span>' : '') + '</div><div class="muted small">' + h(V.postsLine(o)) + '</div><div class="small"><b>' + h(V.payLine(o)) + '</b> · ' + h(t('Post by') + ' ' + UI.fmtShort(o.dueDate)) + '</div></div>' + UI.st('offer', o.status) + '</div>'
      + (o.status === 'sent' || o.status === 'changes_requested' ? '<div class="next ' + ((o.status === 'sent') === (me.role === 'creator') ? 'mine' : '') + ' wait">' + h(t(o.status === 'sent' ? (me.role === 'creator' ? 'Respond to offer' : 'Waiting for the creator') : (me.role === 'business' ? 'Update your offer' : 'Waiting for the business'))) + ' <span class="dl">' + h(UI.left(o.expiresAt)) + '</span></div>' : (o.status === 'declined' ? '<div class="muted small">' + h('Reason: ' + (K.DECLINE_REASONS[o.declineReason] || '')) + '</div>' : '')) + '</a>';
  };
  V.networkAvatar = function (uid, offerId) {
    const platforms = Array.from(new Set(K.deliverables(offerId).map(function (post) { return post.platform; })));
    return '<span class="network-avatar">' + UI.userAvatar(uid) + '<span class="pfs">' + platforms.map(UI.pf).join('') + '</span></span>';
  };
  function taskText(item, otherId) {
    const name = K.displayName(otherId);
    if (item.text === 'Review ' + name + '.') return t('Leave a review for this deal.');
    if (item.text === 'Answer the offer from ' + name + '.') return t('Review and respond to the offer.');
    if (item.text === name + ' asked for changes. Update your offer.') return t('Review the requested changes and update your offer.');
    return dealInstruction(item.text);
  }
  V.todoList = function (me) {
    const todo = K.needsAction(me.id);
    if (!todo.length) return '<div class="card"><p class="muted">' + h(t('You’re all caught up.')) + '</p></div>';
    return '<div class="card tasks">' + todo.map(function (x) {
      const href = x.kind === 'deal' ? '#/deal/' + x.deal.id : '#/offer/' + x.offer.id, otherId = x.kind === 'deal' ? (me.role === 'business' ? x.deal.creatorId : x.deal.businessId) : (me.role === 'business' ? x.offer.creatorId : x.offer.businessId);
      const offerId = x.kind === 'deal' ? x.deal.offerId : x.offer.id;
      return '<a class="todo ' + x.tone + '" href="' + h(href) + '">' + V.networkAvatar(otherId, offerId)
        + '<b>' + h(K.displayName(otherId)) + '</b><span class="task">' + h(taskText(x, otherId)) + '</span>'
        + '<span class="due">' + (x.until ? UI.icon('clock') + ' ' + h(UI.left(x.until)) : '') + '</span>' + UI.icon('chev') + '</a>';
    }).join('') + '</div>';
  };
  UI.route('/deals', function () {
    const me = UI.me();
    if (me.role === 'admin') return { title: 'Deals', html: '' };
    const deals = db().deals.filter(function (d) { return d.businessId === me.id || d.creatorId === me.id; }).sort(function (a, b) { return b.stageAt - a.stageAt; });
    const active = deals.filter(function (d) { return ['completed', 'cancelled'].indexOf(d.status) < 0; }), past = deals.filter(function (d) { return ['completed', 'cancelled'].indexOf(d.status) >= 0; });
    const offers = me.role === 'business' ? db().offers.filter(function (o) { return o.businessId === me.id && o.status !== 'accepted'; }).sort(function (a, b) { return b.sentAt - a.sentAt; }) : [];
    const openOffers = offers.filter(function (o) { return o.status === 'sent' || o.status === 'changes_requested'; });
    const items = [['active', 'Active', active.length]].concat(me.role === 'business' ? [['offers', 'Offers', openOffers.length]] : []).concat([['past', 'Past', 0]]);
    const cur = UI.curTab('deals', 'active');
    let body = '';
    if (cur === 'active') body = active.length ? active.map(function (d) { return V.dealCard(d, me); }).join('') : UI.empty('No active deals', me.role === 'business' ? 'A deal starts when a creator accepts your offer.' : 'A deal starts when you accept an offer.', me.role === 'business' ? UI.link('#/browse', 'Browse creators', 'btn primary') : UI.link('#/offers', 'See your offers', 'btn primary'));
    if (cur === 'offers') body = offers.length ? offers.map(function (o) { return V.offerCard(o, me); }).join('') : UI.empty('No offers yet', 'Track offers you’ve sent and see the creator’s response here.', UI.link('#/browse', 'Browse creators', 'btn primary'));
    if (cur === 'past') body = past.length ? past.map(function (d) { return V.dealCard(d, me); }).join('') : UI.empty('No past deals', 'Completed and cancelled deals appear here.');
    return { title: 'Deals', nav: 'deals', html: UI.tabs('deals', items) + body };
  });
})();
