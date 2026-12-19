/* Kolabo screens: the business area and the creator area. */
'use strict';
const window = require('./scope.js');
(function () {
  const K = window.Kolabo, UI = window.UI, V = window.KolaboViews;
  const h = UI.h, t = UI.t, money = UI.money, A = UI.Actions, F = UI.Forms;
  const db = function () { return K.db(); };
  const lc = function (s) { return s.charAt(0).toLowerCase() + s.slice(1); };

  function progress(cp) {
    return '<div class="card"><div class="row"><b>' + h(t('Profile')) + ' ' + cp.percent + '%</b><span class="grow"></span>' + (cp.percent === 100 ? UI.chip('Complete', 'ok') : '') + '</div><div class="bar"><i style="width:' + cp.percent + '%"></i></div>'
      + (cp.next ? '<a class="nextstep" href="' + h(cp.next.link) + '"><span class="grow"><span class="muted small">' + h(t('Next step')) + '</span><br><b>' + h(cp.next.label) + '</b></span>' + UI.icon('chev') + '</a>' : '') + '</div>';
  }

  // ---------- home ----------
  UI.route('/home', function () {
    const me = UI.me();
    return me.role === 'business' ? bizHome(me) : creatorHome(me);
  });
  function bizHome(me) {
    const b = K.business(me.id), cp = K.businessCompleteness(me.id), L = K.offerLimits(me.id), rec = K.businessRecord(me.id);
    const active = db().deals.filter(function (d) { return d.businessId === me.id && ['completed', 'cancelled'].indexOf(d.status) < 0; }).length;
    const fresh = K.newCreators().slice(0, 3);
    return { title: b.businessName, titleInView: true, nav: 'home', html: V.marks(me.id)
      + (cp.percent < 100 ? progress(cp) : '')
      + (!cp.canOffer ? '<div class="banner banner-wait">' + UI.icon('clock') + '<div>' + h(t('To send offers, add a phone number and either a page link or an address.')) + '</div></div>' : '')
      + '<section class="overview"><h1>' + h(b.businessName) + '</h1>' + UI.cafe()
      + '<div class="stats">' + V.stat(L.open + ' of ' + L.openMax, 'Open offers') + V.stat(active, 'Active deals') + V.stat(rec.completed, 'Completed deals') + V.stat(rec.paidY ? rec.paidX + ' of ' + rec.paidY : '–', 'Paid on time') + '</div></section>'
      + '<div class="action-title"><h3 class="sect">' + h(t('Next steps')) + ' <span class="action-count">' + K.needsAction(me.id).length + '</span></h3>'
      + '<a class="btn primary" href="#/browse">' + UI.icon('search') + h(t('Browse creators')) + '</a></div>' + V.todoList(me)
      + (b.verification !== 'verified' ? '<a class="card row" href="#/profile">' + UI.icon('tick') + '<span class="grow"><b>' + h('Verify your business') + '</b><br><span class="muted small">' + h(t('Verification raises your limit from 3 to 10 open offers.')) + '</span></span>' + UI.icon('chev') + '</a>' : '')
      + (fresh.length ? '<h3 class="sect">' + h(t('New on Kolabo')) + '</h3><p class="muted small">' + h(t('Meet verified creators with fewer than three completed deals on Kolabo.')) + '</p><div class="discover">' + fresh.map(V.creatorCard).join('') + '</div>' : '') };
  }
  function heldFor(uid) { return db().deals.filter(function (d) { return d.creatorId === uid; }).reduce(function (s, d) { return s + K.held(d.id); }, 0); }
  function creatorHome(me) {
    const c = K.creator(me.id), cp = K.creatorCompleteness(me.id), l = K.listing(me.id), rec = K.creatorRecord(me.id);
    const msg = { listed: 'Businesses can find you and send offers.', not_ready: 'Complete these steps to appear in search.', paused: 'Your listing is paused. Resume it to receive new offers.', lapsed: 'Your verification expired after 90 days. Request a new check to appear in search again.', hidden_by_admin: 'Kolabo has hidden your profile.' }[l.status];
    return { title: c.displayName, nav: 'home', html: V.marks(me.id)
      + (cp.percent < 100 ? progress(cp) : '')
      + '<h3 class="sect">' + h(t('Next steps')) + '</h3>' + V.todoList(me)
      + '<div class="card listing"><div class="row"><b>' + h(t('Your listing')) + '</b><span class="grow"></span>' + UI.st('listing', l.status) + '</div><p>' + h(t(msg)) + '</p>' + (l.missing.length && l.status !== 'paused' ? '<ul class="missing">' + l.missing.map(function (m) { return '<li>' + h(m) + '</li>'; }).join('') + '</ul>' : '') + (l.status === 'listed' ? '<div class="sharebox"><span class="mono">' + h(UI.site.replace(/^https?:\/\//, '') + '/c/' + c.handle) + '</span>' + UI.btn('Copy link', 'copy-link', { text: UI.site + '/c/' + c.handle }, 'small') + '</div><p class="muted small">' + h(t('Share this link with clients. They’ll see your verified stats and reviews. Your prices stay private.')) + '</p>' : '') + '</div>'
      + '<h3 class="sect">' + h(t('Your private stats')) + '</h3><div class="stats card">' + V.stat(money(rec.earned), 'Paid to you') + V.stat(money(heldFor(me.id)), 'Pending earnings') + V.stat(K.profileViews14(me.id), 'Profile views (14 days)') + V.stat(rec.completed, 'Completed deals') + V.stat(rec.onTimeY ? rec.onTimeX + ' of ' + rec.onTimeY : '–', 'Delivered on time') + '</div>'
      + '<p class="muted small center">' + h(t('Pending earnings are payments Kolabo has received but hasn’t paid out yet. Businesses can’t see these amounts.')) + '</p>'
      + '<div class="mainaction">' + UI.link('#/creator/' + me.id, 'Preview profile', 'btn block') + '</div>' };
  }

  // ---------- browse ----------
  UI.route('/browse', function () {
    const f = UI.filters, list = K.browse(f);
    const any = Object.keys(f).some(function (k) { return f[k] && k !== 'sort'; });
    return { title: 'Browse creators', nav: 'browse', html: '<form data-form="browse" data-auto="1" class="card filters"><input name="q" type="search" placeholder="' + h(t('Search by name, topic or area')) + '" value="' + h(f.q || '') + '">'
      + '<div class="grid2"><select name="category" aria-label="Category">' + UI.opts(K.CONTENT_CATS, f.category, t('Any category')) + '</select><select name="area" aria-label="Area">' + UI.opts(K.AREAS, f.area, t('Any area')) + '</select>'
      + '<select name="platform" aria-label="Platform">' + UI.opts(K.PLATFORMS, f.platform, t('Any platform')) + '</select><select name="maxPrice" aria-label="Budget">' + UI.opts({ 2000: 'Up to ৳2,000', 5000: 'Up to ৳5,000', 10000: 'Up to ৳10,000', 20000: 'Up to ৳20,000' }, f.maxPrice, t('Any budget')) + '</select>'
      + '<select name="minFollowers" aria-label="Followers">' + UI.opts({ 5000: '5K+ followers', 20000: '20K+ followers', 50000: '50K+ followers', 100000: '100K+ followers' }, f.minFollowers, t('All audiences')) + '</select><select name="sort" aria-label="Sort">' + UI.opts({ rating: 'Highest rated', price: 'Lowest price', followers: 'Most followers' }, f.sort, t('Recently active')) + '</select></div>'
      + '<label class="check"><input type="checkbox" name="barter"' + (f.barter ? ' checked' : '') + '><span>' + h(t('Accepts products or services as payment')) + '</span></label></form>'
      + '<p class="muted small">' + h(list.length + ' ' + t(list.length === 1 ? 'creator' : 'creators') + ' · ' + t('A tick means Kolabo verified the follower count.')) + (any ? ' <button type="button" class="linkbtn" data-act="clear-filters">' + h(t('Clear filters')) + '</button>' : '') + '</p>'
      + (list.length ? list.map(V.creatorCard).join('') : UI.empty('No matching creators', 'Try a different area or budget, or clear your filters.', UI.btn('Clear filters', 'clear-filters', {}, 'primary'))) };
  }, { role: 'business' });
  F.browse = function (v) { UI.filters = v; };
  A['clear-filters'] = function () { UI.filters = {}; };

  // ---------- offer builder ----------
  function builder(creatorId, pre, editId) {
    const me = UI.me(), c = K.creator(creatorId);
    if (!c) return { title: 'Send offer', back: '#/browse', html: UI.empty('Not found', 'This creator is not on Kolabo.') };
    const vp = {}; K.verifiedAccounts(creatorId).forEach(function (a) { vp[a.platform] = K.PLATFORMS[a.platform].name; });
    const prices = K.prices(creatorId), min = K.minCash(creatorId);
    pre = pre || { deliverables: [{ platform: Object.keys(vp)[0], format: 'short_video', note: '' }], promoted: K.business(me.id).category, compType: 'cash', cash: '', dueDate: K.now() + 7 * K.D, keepLive: 30, repost: true, brief: '', promoCode: '', barterDesc: '', barterValue: '', barterMethod: 'courier' };
    if (!c.acceptsBarter) pre.compType = 'cash';
    let rows = '';
    for (let i = 1; i <= 5; i += 1) {
      const d = pre.deliverables[i - 1] || {};
      rows += '<div class="postrow"><span class="n">' + i + '</span><select name="p' + i + '" aria-label="Platform">' + UI.opts(vp, d.platform, i === 1 ? null : '— ' + t('no post') + ' —') + '</select><select name="f' + i + '" aria-label="Format">' + UI.opts(K.FORMATS, d.format || 'short_video') + '</select><input name="n' + i + '" maxlength="200" placeholder="' + h(t('Note (optional)')) + '" value="' + h(d.note || '') + '"></div>';
    }
    return { title: editId ? 'Update offer' : 'Send offer', back: editId ? '#/offer/' + editId : '#/creator/' + creatorId, nav: 'browse', html: '<div class="card row">' + UI.avatar(c.displayName, c.color, c.hasPhoto, 'lg') + '<div class="grow"><div class="name">' + h(c.displayName) + '</div><div class="small muted">' + prices.map(function (p) { return UI.pf(p.platform) + ' ' + h(lc(K.FORMATS[p.format]) + ' ' + money(p.price)); }).join(' · ') + '</div><div class="small">' + (c.acceptsBarter ? UI.chip('Accepts barter', 'ok') : UI.chip('Cash only', 'mute')) + ' ' + h('Minimum ' + money(min)) + '</div></div></div>'
      + '<form data-form="offer-send" data-comp="' + h(pre.compType) + '" class="stack"><input type="hidden" name="creator" value="' + h(creatorId) + '"><input type="hidden" name="edit" value="' + h(editId || '') + '"><input type="hidden" name="from" value="' + h(UI.query.from || '') + '">'
      + '<div class="card"><h3>1. ' + h(t('Posts')) + '</h3><p class="muted small">' + h(t('Choose 1 to 5 posts on the creator’s verified platforms.')) + '</p>' + rows + '</div>'
      + '<div class="card stack"><h3>2. ' + h(t('Campaign details')) + '</h3>' + UI.field('What are you promoting?', '<select name="promoted">' + UI.opts(K.BIZ_CATS, pre.promoted) + '</select>') + UI.field('Brief', '<textarea name="brief" rows="4" maxlength="1000" placeholder="' + h('What should the post show and say? 20 to 1,000 characters.') + '">' + h(pre.brief) + '</textarea>', 'You can only request a revision for something covered in the brief.') + UI.field('Promo code (optional)', '<input name="promoCode" maxlength="30" value="' + h(pre.promoCode || '') + '">') + '</div>'
      + '<div class="card stack"><h3>3. ' + h(t('Payment')) + '</h3><div class="seg three"><label><input type="radio" name="compType" value="cash" data-toggle="comp"' + (pre.compType === 'cash' ? ' checked' : '') + '><span>' + h(t('Cash')) + '</span></label><label><input type="radio" name="compType" value="cash_and_barter" data-toggle="comp"' + (pre.compType === 'cash_and_barter' ? ' checked' : '') + (c.acceptsBarter ? '' : ' disabled') + '><span>' + h(t('Cash + product')) + '</span></label><label><input type="radio" name="compType" value="barter" data-toggle="comp"' + (pre.compType === 'barter' ? ' checked' : '') + (c.acceptsBarter ? '' : ' disabled') + '><span>' + h(t('Product only')) + '</span></label></div>'
      + (c.acceptsBarter ? '' : '<p class="muted small">' + h(t('This creator accepts cash only.')) + '</p>')
      + '<div class="needs-cash stack">' + UI.field('Cash amount (৳)', '<input name="cash" type="number" min="300" max="500000" step="50" value="' + h(pre.cash || '') + '" placeholder="' + min + '">', "This creator's minimum is " + money(min) + '.') + '<p class="muted small">' + h(t('Pay Kolabo once the creator accepts. Kolabo pays the creator after approval. If the creator cancels or never posts, you get a full refund.')) + '</p>' + '</div>'
      + '<div class="needs-barter stack">' + UI.field('Product or service', '<input name="barterDesc" maxlength="200" value="' + h(pre.barterDesc || '') + '" placeholder="e.g. Dinner for two from the full menu">') + UI.field('Agreed value (৳)', '<input name="barterValue" type="number" min="300" step="50" value="' + h(pre.barterValue || '') + '">', 'If the creator receives the product but doesn’t post, they must return it or pay this amount.') + UI.field('Delivery method', '<select name="barterMethod">' + UI.opts({ courier: 'By courier, before work starts', creator_visit: 'Given when the creator visits', pickup: 'Creator collects it' }, pre.barterMethod || 'courier') + '</select>') + '</div></div>'
      + '<div class="card stack"><h3>4. ' + h(t('Posting terms')) + '</h3>' + UI.field('Post by', '<input name="dueDate" type="date" value="' + UI.dateInput(pre.dueDate) + '" min="' + UI.dateInput(K.now() + 3 * K.D) + '" max="' + UI.dateInput(K.now() + 60 * K.D) + '">', '3 to 60 days from today.') + UI.field('Keep the post live for', '<select name="keepLive">' + UI.opts({ 7: '7 days', 30: '30 days', 90: '90 days' }, pre.keepLive) + '</select>') + '<label class="check"><input type="checkbox" name="repost"' + (pre.repost ? ' checked' : '') + '><span>' + h(t('Our business can share the post on its own pages.')) + '</span></label><p class="muted small">' + h(t('Each post needs a paid partnership label. You can request one revision. The offer expires in 72 hours.')) + '</p></div>'
      + '<div class="mainaction"><button class="btn primary block">' + h(t(editId ? 'Review and send update' : 'Review and send')) + '</button></div></form>' };
  }
  UI.route('/offer-new/:cid', function (cid) {
    let pre = null; const from = UI.query.from ? K.offer(UI.query.from) : null;
    if (from && from.businessId === UI.uid) { pre = K.offerTerms(from); pre.dueDate = K.now() + 7 * K.D; }
    return builder(cid, pre, null);
  }, { role: 'business' });
  UI.route('/offer-edit/:oid', function (oid) {
    const o = K.offer(oid); if (!o || o.businessId !== UI.uid) return { title: 'Update offer', back: '#/deals', html: UI.empty('Not found', 'This offer is not yours.') };
    const pre = K.offerTerms(o); if (o.counterCash) pre.cash = o.counterCash; if (o.counterDue) pre.dueDate = o.counterDue;
    if (pre.dueDate < K.now() + 3 * K.D) pre.dueDate = K.now() + 5 * K.D;
    const view = builder(o.creatorId, pre, oid);
    if (o.counterNote) view.html = '<div class="banner banner-wait">' + UI.icon('clock') + '<div><b>' + h(K.displayName(o.creatorId) + ' asked:') + '</b><br>' + h(o.counterNote) + '<br><span class="small">' + h(t('Review the creator’s suggestions and edit the terms before sending the updated offer.')) + '</span></div></div>' + view.html;
    return view;
  }, { role: 'business' });
  F['offer-send'] = function (v) {
    const ds = []; for (let i = 1; i <= 5; i += 1) if (v['p' + i]) ds.push({ platform: v['p' + i], format: v['f' + i], note: v['n' + i] });
    const terms = { deliverables: ds, promoted: v.promoted, compType: v.compType || 'cash', cash: v.cash, barterDesc: v.barterDesc, barterValue: v.barterValue, barterMethod: v.barterMethod, dueDate: UI.parseDate(v.dueDate), keepLive: v.keepLive, repost: v.repost, disclosure: true, promoCode: v.promoCode, brief: v.brief, copiedFrom: v.from || null };
    const c = K.creator(v.creator); if (!c) UI.fail('This creator is not on Kolabo.');
    const cash = Number(terms.cash) || 0;
    const line = terms.compType === 'cash' ? money(cash) : terms.compType === 'barter' ? 'product worth ' + money(Number(terms.barterValue) || 0) : money(cash) + ' + product worth ' + money(Number(terms.barterValue) || 0);
    UI.confirm({ title: v.edit ? 'Send the updated offer?' : 'Send this offer?', text: c.displayName + ' · ' + ds.length + ' ' + t(ds.length === 1 ? 'post' : 'posts') + ' · ' + line + ' · ' + t('Post by') + ' ' + (isNaN(terms.dueDate) ? '?' : UI.fmtDate(terms.dueDate)), note: t('The creator has 72 hours to respond. You can withdraw the offer before they respond.') + (terms.compType !== 'barter' ? ' ' + t('If they accept, pay {amount} to Kolabo within 72 hours.').replace('{amount}', money(cash)) : ''), ok: v.edit ? 'Send update' : 'Send offer' }, function () {
      const o = v.edit ? K.updateOffer(UI.uid, v.edit, terms) : K.sendOffer(UI.uid, v.creator, terms);
      UI.toast('Offer sent. ' + c.displayName + ' has 72h to answer.'); UI.go('#/offer/' + o.id, true); return false;
    });
    return false;
  };

  // ---------- business profile ----------
  function bizProfile(me) {
    const b = K.business(me.id), L = K.offerLimits(me.id);
    const vr = db().verifs.filter(function (x) { return x.businessId === me.id; }).pop();
    let ver = '';
    if (b.verification === 'verified') ver = '<p>' + UI.chip('Verified business', 'ok') + ' ' + h('Checked ' + UI.fmtDate(b.verifiedAt) + '. Valid until ' + UI.fmtDate(b.verificationExpiresAt) + '.') + '</p>';
    else if (b.verification === 'pending') ver = '<p>' + UI.st('verif', 'pending') + '</p>' + (vr.method === 'code_in_bio' ? '<p>' + h('Put this code in your page bio or intro:') + '</p><div class="codebox">' + h(vr.code) + '</div>' : '<p>' + h('Kolabo will call the number shown on your page and ask you to read this code:') + '</p><div class="codebox">' + h(vr.code) + '</div>') + '<p class="muted small">' + h('Kolabo usually checks within 48 hours.') + '</p>';
    else ver = (b.verification === 'rejected' && vr ? '<div class="banner banner-bad">' + UI.icon('alert') + '<div>' + h('Not verified: ' + K.REJECT_BUSINESS[vr.rejection]) + (vr.adminNote ? '<br>' + h(vr.adminNote) : '') + '</div></div>' : '') + (b.verification === 'expired' ? '<p>' + UI.st('verif', 'expired') + '</p>' : '') + '<p>' + h(t('Verification is optional. A verified badge shows creators you manage this page. You can also have 10 open offers instead of 3.')) + '</p><div class="btnrow">' + UI.btn('Verify with a code', 'biz-verify', { method: 'code_in_bio' }, 'primary') + UI.btn('Verify by phone', 'biz-verify', { method: 'phone_call' }) + '</div>';
    return { title: 'Profile', nav: 'profile', html: V.marks(me.id) + '<div class="card">' + V.businessHead(b) + '<div class="btnrow">' + UI.link('#/business/' + me.id, 'Preview profile', 'btn small') + UI.btn(b.hasLogo ? 'Remove logo' : 'Add a logo (simulated)', 'toggle-logo', {}, 'small') + '</div></div>'
      + '<div class="card"><h3>' + h(t('Verification')) + '</h3>' + ver + '</div>'
      + '<div class="card"><h3>' + h(t('Offer limits and fees')) + '</h3>' + UI.kv([['Open offers', L.open + ' of ' + L.openMax], ['New offers today', L.today + ' of ' + L.dayMax], ['Fees', money(0) + ' · ' + h(t('No fees in this version'))]]) + '</div>'
      + '<div class="card"><h3>' + h(t('Track record')) + '</h3>' + V.businessRecordStats(me.id) + '</div>'
      + '<form data-form="business-profile" class="card stack"><h3>' + h(t('Edit profile')) + '</h3>' + UI.field('Business name', '<input name="businessName" value="' + h(b.businessName) + '">') + UI.field('Category', '<select name="category">' + UI.opts(K.BIZ_CATS, b.category) + '</select>') + UI.field('Area', '<select name="area">' + UI.opts(K.AREAS, b.area, 'Choose') + '</select>') + UI.field('Facebook or Instagram page', '<input name="pageUrl" value="' + h(b.pageUrl) + '" placeholder="facebook.com/yourpage">') + UI.field('Website (optional)', '<input name="website" value="' + h(b.website) + '">') + UI.field('Address (optional)', '<input name="address" value="' + h(b.address) + '">') + UI.field('About the business', '<textarea name="description" rows="3" maxlength="500">' + h(b.description) + '</textarea>') + UI.field('Contact person', '<input name="contactPerson" value="' + h(b.contactPerson) + '">', 'Creators see this after they accept your offer.') + UI.field('Phone', '<input name="phone" value="' + h(me.phone) + '" placeholder="01XXX-XXXXXX">', 'Creators see this after they accept your offer.') + '<label class="check"><input type="checkbox" name="hideName"' + (b.hideName ? ' checked' : '') + '><span>' + h("Don't show my business name in creators' past work.") + '</span></label><button class="btn primary block">' + h(t('Save')) + '</button></form>'
      + '<div class="card"><h3>' + h(t('Reviews about you')) + '</h3>' + V.reviewList(me.id, true) + '</div>'
      + UI.link('#/help', 'How Kolabo works', 'btn block') + UI.link('#/password', 'Change password', 'btn block') + UI.btn('Sign out', 'signout', {}, 'ghost block') };
  }
  F['business-profile'] = function (v) { K.updateBusiness(UI.uid, v); UI.toast('Saved.'); };
  A['biz-verify'] = function (d) { K.requestBusinessVerification(UI.uid, d.method); UI.toast('Request sent. Follow the steps shown.'); };
  A['toggle-logo'] = function () { const b = K.business(UI.uid); K.updateBusiness(UI.uid, { hasLogo: !b.hasLogo }); };

  // ---------- creator: offers ----------
  UI.route('/offers', function () {
    const me = UI.me();
    const all = db().offers.filter(function (o) { return o.creatorId === me.id; }).sort(function (a, b) { return b.sentAt - a.sentAt; });
    const fresh = all.filter(function (o) { return o.status === 'sent'; }), waiting = all.filter(function (o) { return o.status === 'changes_requested'; }), past = all.filter(function (o) { return ['sent', 'changes_requested'].indexOf(o.status) < 0; });
    const cur = UI.curTab('offers', 'new');
    const list = cur === 'new' ? fresh : cur === 'waiting' ? waiting : past;
    const l = K.listing(me.id);
    return { title: 'Offers', nav: 'offers', html: UI.tabs('offers', [['new', 'New offers', fresh.length], ['waiting', 'Changes requested', waiting.length], ['past', 'Past', 0]])
      + (list.length ? list.map(function (o) { return V.offerCard(o, me); }).join('') : UI.empty(cur === 'new' ? 'No new offers' : cur === 'waiting' ? 'No change requests' : 'No past offers', cur === 'new' ? (l.status === 'listed' ? 'New offers appear here. You have 72 hours to respond.' : 'Your profile needs to be listed before you can receive offers.') : cur === 'waiting' ? 'Offers appear here when you ask a business to change the terms.' : 'Accepted, declined and expired offers are kept here.', l.status === 'listed' ? '' : UI.link('#/home', 'Check listing requirements', 'btn primary'))) };
  }, { role: 'creator' });

  // ---------- creator: profile ----------
  UI.route('/profile', function () {
    const me = UI.me();
    if (me.role === 'business') return bizProfile(me);
    const c = K.creator(me.id), l = K.listing(me.id);
    const menu = function (href, title, sub, icons) { return '<a class="menurow" href="' + href + '"><span class="grow"><b>' + h(t(title)) + '</b><br><span class="muted small">' + (icons || h(t(sub))) + '</span></span>' + UI.icon('chev') + '</a>'; };
    const accs = K.accounts(me.id);
    return { title: 'Profile', nav: 'profile', html: V.marks(me.id) + '<div class="card"><div class="row">' + UI.avatar(c.displayName, c.color, c.hasPhoto, 'xl') + '<div class="grow"><div class="name big">' + h(c.displayName) + '</div><div>' + UI.st('listing', l.status) + '</div></div></div><div class="btnrow">' + UI.link('#/creator/' + me.id, 'Preview profile', 'btn small') + UI.btn(c.hasPhoto ? 'Remove photo' : 'Add a photo (simulated)', 'toggle-photo', {}, 'small') + '</div></div>'
      + '<div class="card flush">' + menu('#/accounts', 'Platform accounts and verification', 'Add your first account', accs.map(function (a) { return '<span class="account-state">' + UI.pf(a.platform) + ' ' + h(lc(UI.stLabel('verif', a.state))) + '</span>'; }).join(' ')) + menu('#/prices', 'Prices', K.prices(me.id).length ? t(K.prices(me.id).length === 1 ? '1 price listed · From {price}' : '{count} prices listed · From {price}').replace('{count}', K.prices(me.id).length).replace('{price}', money(K.startingPrice(me.id))) : 'Add your first price') + menu('#/record', 'Work history and reviews', 'See your stats, past work and reviews') + '</div>'
      + '<form data-form="creator-profile" class="card stack"><h3>' + h(t('Edit profile')) + '</h3>' + UI.field('Display name', '<input name="displayName" maxlength="60" value="' + h(c.displayName) + '">') + UI.field('Profile link', '<input name="handle" maxlength="30" value="' + h(c.handle) + '" autocapitalize="none" autocomplete="off">', h(UI.site.replace(/^https?:\/\//, '') + '/c/' + c.handle + ' · ' + t('Changing this link stops previously shared links from working.'))) + UI.field('Summary', '<textarea name="summary" rows="3" maxlength="300" placeholder="' + h(t('Describe your content and audience in at least 40 characters.')) + '">' + h(c.summary) + '</textarea>') + UI.field('Area', '<select name="area">' + UI.opts(K.AREAS, c.area, 'Choose') + '</select>')
      + '<div class="field"><span class="lab">' + h(t('Content categories (up to 3)')) + '</span><div class="checks">' + K.CONTENT_CATS.map(function (x) { return '<label class="pill"><input type="checkbox" name="categories[]" value="' + h(x) + '"' + (c.categories.indexOf(x) >= 0 ? ' checked' : '') + '><span>' + h(x) + '</span></label>'; }).join('') + '</div></div>'
      + UI.field('Content language', '<select name="language">' + UI.opts({ bn: 'Bangla', en: 'English' }, c.language) + '</select>')
      + '<label class="check"><input type="checkbox" name="acceptsBarter"' + (c.acceptsBarter ? ' checked' : '') + '><span>' + h('I accept products or services as payment (barter).') + '</span></label>'
      + UI.field('Minimum cash offer (৳)', '<input name="minCashOffer" type="number" min="300" step="100" value="' + h(c.minCashOffer == null ? '' : c.minCashOffer) + '" placeholder="' + h(K.startingPrice(me.id) || 300) + '">', 'This is the lowest cash offer you’ll accept. Leave it blank to use your lowest listed price.')
     
      + '<h4>' + h(t('Private details')) + '</h4>' + UI.field('Phone', '<input name="phone" value="' + h(me.phone) + '" placeholder="01XXX-XXXXXX">', 'Shown to a business only after you accept its offer.') + '<div class="grid2">' + UI.field('Payout method', '<select name="payoutMethod">' + UI.opts({ bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', bank: 'Bank transfer' }, c.payoutMethod, 'Choose') + '</select>') + UI.field('Account number', '<input name="payoutNumber" value="' + h(c.payoutNumber) + '">', 'Kolabo sends your payouts here. Businesses can’t see this number.') + '</div>'
      + '<label class="check"><input type="checkbox" name="paused"' + (c.paused ? ' checked' : '') + '><span>' + h(t('Pause new offers. My current deals will continue.')) + '</span></label><button class="btn primary block">' + h(t('Save')) + '</button></form>'
      + UI.link('#/help', 'How Kolabo works', 'btn block') + UI.link('#/password', 'Change password', 'btn block') + UI.btn('Sign out', 'signout', {}, 'ghost block') };
  });
  F['creator-profile'] = function (v) {
    v.categories = v.categories || []; v.minCashOffer = v.minCashOffer === '' ? null : Number(v.minCashOffer);
    if (!v.displayName || v.displayName.trim().length < 2) { const e = new Error('Enter your display name.'); e.user = true; throw e; }
    K.updateCreator(UI.uid, v); UI.toast('Saved.');
  };
  A['toggle-photo'] = function () { const c = K.creator(UI.uid); K.updateCreator(UI.uid, { hasPhoto: !c.hasPhoto }); };

  // ---------- creator: accounts ----------
  UI.route('/accounts', function () {
    const me = UI.me(), accs = K.accounts(me.id);
    const cards = accs.map(function (a) {
      const vr = db().verifs.filter(function (x) { return x.accountId === a.id; }).pop();
      let body = '<div class="row">' + UI.pf(a.platform) + '<div class="grow"><b>' + h(K.PLATFORMS[a.platform].name) + '</b> <span class="muted">@' + h(a.handle) + '</span><br>' + V.followers(a) + '</div>' + UI.st('verif', a.state) + '</div>';
      if (a.state === 'verified') body += UI.kv([a.typicalViews ? ['Typical views', 'about ' + UI.num(a.typicalViews) + ' a video'] : null, ['Checked', h(UI.fmtDate(a.checkedAt))], ['Valid until', h(UI.fmtDate(a.checkExpiresAt)) + ' <span class="muted small">(' + h(UI.left(a.checkExpiresAt)) + ')</span>'], a.audCityPct != null ? ['Audience', a.audCityPct + '% in ' + h(a.audCity) + ' · ' + a.audFemalePct + '% women'] : null]) + UI.btn('Request a recheck', 'verify-open', { account: a.id }, 'small');
      else if (a.state === 'pending') body += (vr && vr.code ? '<p>' + h('Put this code anywhere in your ' + K.PLATFORMS[a.platform].name + ' bio. You can remove it after the check.') + '</p><div class="codebox">' + h(vr.code) + '</div>' : '<p>' + h('Recheck requested. No code is needed this time.') + '</p>') + '<p class="muted small">' + h('Sent ' + UI.ago(vr.submittedAt) + '. Kolabo usually checks within 48 hours.') + '</p>';
      else if (a.state === 'expired') body += '<div class="banner banner-wait">' + UI.icon('clock') + '<div>' + h(t('Verification expired after 90 days. Request a recheck to update your follower count.')) + '</div></div>' + UI.btn('Request a recheck', 'verify-open', { account: a.id }, 'primary block');
      else body += (a.state === 'rejected' ? '<div class="banner banner-bad">' + UI.icon('alert') + '<div>' + h(K.REJECT_ACCOUNT[a.rejection] || 'Not verified.') + (a.rejectionNote ? '<br><span class="small">' + h(a.rejectionNote) + '</span>' : '') + '</div></div>' : (a.state === 'revoked' ? '<div class="banner banner-bad">' + UI.icon('alert') + '<div>' + h('Kolabo removed the verification of this account.') + '</div></div>' : '<p class="muted small">' + h(t('Businesses can see your unverified follower count. They can send offers for this platform once it’s verified.')) + '</p>')) + UI.btn(a.state === 'rejected' ? 'Try again' : 'Get verified', 'verify-open', { account: a.id }, 'primary block');
      return '<div class="card">' + body + '</div>';
    }).join('');
    const left = Object.keys(K.PLATFORMS).filter(function (p) { return !accs.some(function (a) { return a.platform === p; }); });
    const lf = {}; left.forEach(function (p) { lf[p] = K.PLATFORMS[p].name; });
    return { title: 'Platform accounts', back: '#/profile', nav: 'profile', html: '<p class="muted">' + h(t('To appear in search, you need a verified account with at least 1,000 followers. A tick means Kolabo confirmed you manage the account and checked your public follower count.')) + '</p>' + (cards || UI.empty('No accounts yet', 'Add the account where you post most.')) + (left.length ? '<form data-form="account-add" class="card stack"><h3>' + h(t('Add an account')) + '</h3><div class="grid2">' + UI.field('Platform', '<select name="platform">' + UI.opts(lf) + '</select>') + UI.field('Account name', '<input name="handle" placeholder="without @" autocomplete="off">') + '</div>' + UI.field('Current follower count', '<input name="followers" type="number" min="0" step="1">', 'This number appears as unverified until Kolabo checks it.') + '<button class="btn block">' + h(t('Add account')) + '</button></form>' : '') };
  }, { role: 'creator' });
  F['account-add'] = function (v) { K.addAccount(UI.uid, { platform: v.platform, handle: (v.handle || '').replace(/^@/, '').trim(), followers: v.followers }); UI.toast('Account added. Now get it verified.'); };
  A['verify-open'] = function (d) {
    const a = db().accounts.find(function (x) { return x.id === d.account; }), recheck = a.state === 'verified' || a.state === 'expired';
    UI.modal(recheck ? 'Request a recheck' : 'Get verified', '<form data-form="verify" class="stack"><input type="hidden" name="account" value="' + h(a.id) + '">' + (recheck ? '<p>' + h('Kolabo will read your follower count and the views of your last 9 videos again. No code is needed because your account was confirmed within the last 12 months.') + '</p>' : '<ol class="plain"><li>' + h(t('Get a verification code from Kolabo.')) + '</li><li>' + h(t('Add the code to your {platform} bio.').replace('{platform}', K.PLATFORMS[a.platform].name)) + '</li><li>' + h(t('An admin checks the code, your public follower count and views on your last 9 videos.')) + '</li><li>' + h('You can remove the code after the check. Kolabo never asks for your password.') + '</li></ol>') + '<label class="check"><input type="checkbox" name="insights"><span>' + h(t('Include a simulated recording of my audience insights to show audience locations on my profile.')) + '</span></label><button class="btn primary block">' + h(t(recheck ? 'Request a recheck' : 'Get my code')) + '</button></form>'); return false;
  };
  F.verify = function (v) { const r = K.requestVerification(UI.uid, v.account, { insights: v.insights }); UI.closeModal(); UI.toast(r.code ? 'Your code is ' + r.code + '. Put it in your bio.' : 'Recheck requested.'); };

  // ---------- creator: prices ----------
  UI.route('/prices', function () {
    const me = UI.me(), ps = K.prices(me.id), accs = K.accounts(me.id);
    const pf = {}; accs.forEach(function (a) { pf[a.platform] = K.PLATFORMS[a.platform].name; });
    return { title: 'Prices', back: '#/profile', nav: 'profile', html: '<p class="muted">' + h(t('Businesses see your starting price in search. It’s the lowest price you list here.')) + '</p>'
      + (ps.length ? '<div class="card flush">' + ps.map(function (p) { return '<div class="menurow">' + UI.pf(p.platform) + '<span class="grow"><b>' + h(K.FORMATS[p.format]) + '</b><br><span class="muted small">' + h(K.PLATFORMS[p.platform].name) + '</span></span><b>' + money(p.price) + '</b>' + UI.btn('Remove', 'price-remove', { id: p.id }, 'small ghost') + '</div>'; }).join('') + '</div>' : UI.empty('No prices yet', 'List at least one price to appear in search.'))
      + (accs.length ? '<form data-form="price-set" class="card stack"><h3>' + h(t('Add or update a price')) + '</h3><div class="grid2">' + UI.field('Platform', '<select name="platform">' + UI.opts(pf) + '</select>') + UI.field('Format', '<select name="format">' + UI.opts(K.FORMATS) + '</select>') + '</div>' + UI.field('Price (৳)', '<input name="price" type="number" min="300" step="100">') + '<button class="btn primary block">' + h(t('Save price')) + '</button></form>' : '<div class="card">' + h('Add a platform account first.') + ' ' + UI.link('#/accounts', 'Add an account', 'btn small') + '</div>') };
  }, { role: 'creator' });
  F['price-set'] = function (v) { K.setPrice(UI.uid, v.platform, v.format, v.price); UI.toast('Price saved.'); };
  A['price-remove'] = function (d) { K.removePrice(UI.uid, d.id); };

  // ---------- creator: record ----------
  UI.route('/record', function () {
    const me = UI.me(), rec = K.creatorRecord(me.id);
    const pf = db().portfolio.filter(function (p) { return p.creatorId === me.id; }).sort(function (a, b) { return b.at - a.at; });
    return { title: 'Track record', back: '#/profile', nav: 'profile', html: '<div class="card"><h3>' + h(t('What businesses see')) + '</h3><p class="muted small">' + h(t('Kolabo calculates these stats from your deals. No one can edit them manually.')) + '</p><div class="stats">' + V.stat(rec.completed, 'Completed deals') + V.stat(rec.onTimeY ? rec.onTimeX + ' of ' + rec.onTimeY : '–', 'Delivered on time') + V.stat(rec.repeatClients, 'Repeat clients') + V.stat(rec.cancelledByCreator, 'Cancelled by you') + '</div><p class="small">' + (rec.rating ? UI.rating(rec.rating) : UI.chip('New on Kolabo', 'info') + ' ' + h(t('This badge appears until you complete 3 deals.'))) + (rec.reply ? ' · ' + h('Usually answers ' + rec.reply) : '') + '</p></div>'
      + '<div class="card"><h3>' + h(t('Past work')) + '</h3>' + (pf.length ? pf.map(function (p) { return '<div class="pastitem"><b>' + h(p.title) + '</b> <span class="muted">' + h(p.brand) + '</span><br>' + (p.source === 'kolabo_deal' ? '<span class="checked small">' + UI.icon('tick') + ' ' + h(t('Completed on Kolabo')) + '</span>' : '<span class="selfrep small">' + h(t('Outside Kolabo · Unverified')) + '</span>') + '</div>'; }).join('') : '<p class="muted">' + h('Deals you complete on Kolabo are added here automatically.') + '</p>') + '</div>'
      + '<form data-form="portfolio-add" class="card stack"><h3>' + h(t('Add work from outside Kolabo')) + '</h3>' + UI.field('Title', '<input name="title" maxlength="80">') + UI.field('Brand or client (optional)', '<input name="brand" maxlength="80">') + UI.field('Link (optional)', '<input name="url" placeholder="https://…">') + '<p class="muted small">' + h(t('This work appears on your profile as unverified.')) + '</p><button class="btn block">' + h(t('Add')) + '</button></form>'
      + '<div class="card"><h3>' + h(t('Reviews about you')) + '</h3>' + V.reviewList(me.id, true) + '</div>' };
  }, { role: 'creator' });
  F['portfolio-add'] = function (v) { K.addPortfolio(UI.uid, v); UI.toast('Added to your past work.'); };
})();
