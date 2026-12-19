/* Kolabo: data and rules. No screen, network or storage code here.
   Rule numbers (BR-xx) refer to Fable's PLAN.md section 13. docs/DECISIONS.md lists what changed since then. */
(function (root) {
  'use strict';

  const H = 3600e3, D = 24 * H;

  const BR = {
    offerValidH: 72,                 // BR-01
    openOffers: { unverified: 3, verified: 10 }, // BR-02
    dailyOffers: { unverified: 3, verified: 10 },
    cooldownD: 7,                    // BR-03
    cashMin: 300, cashMax: 500000,   // BR-04
    maxDeliverables: 5,              // BR-05
    dueMinD: 3, dueMaxD: 60, acceptMinH: 48, // BR-06
    startH: 72,                      // BR-09
    resendH: 48,                     // BR-11
    handoverD: 7,                    // BR-11
    extMaxD: 7, extAnswerH: 48, bizExtMaxD: 14, bizExtMax: 3, // BR-13
    lateCancelH: 48, autoCancelD: 14, // BR-14
    reviewH: 72,                     // BR-15
    fixH: 72, fixNoteMin: 20,        // BR-16
    valueD: 7,                       // days to pay for, or return, a product
    refundAskMax: 2, refundGraceH: 24, // refund requests per side; time to dispute after a "no"
    cancelProposalH: 48,             // BR-20
    disputeAnswerH: 72, complyD: 7, disputeAfterDoneD: 14, // BR-21
    reviewD: 14,                     // BR-22
    newDeals: 3, newRowD: 30,        // BR-24
    minFollowers: 1000,              // BR-26
    checkValidD: 90, lapseD: 14,     // BR-27
    bizVerifD: 365,                  // BR-28
    reasonMin: 10, decisionNoteMin: 30 // BR-35
  };

  const PLATFORMS = {
    facebook: { name: 'Facebook', short: 'FB' },
    instagram: { name: 'Instagram', short: 'IG' },
    tiktok: { name: 'TikTok', short: 'TT' },
    youtube: { name: 'YouTube', short: 'YT' }
  };
  const FORMATS = { short_video: 'Short video', photo_post: 'Photo post', story: 'Story', long_video: 'Long video' };
  const CONTENT_CATS = ['Food', 'Fashion', 'Beauty', 'Lifestyle', 'Tech and gadgets', 'Travel', 'Parenting and family', 'Fitness and health', 'Comedy and entertainment', 'Education', 'Home and decor'];
  const BIZ_CATS = ['Restaurant or café', 'Home-made food', 'Clothing', 'Cosmetics and beauty', 'Electronics and gadgets', 'Home and lifestyle goods', 'Services (salon, gym, studio)', 'Other'];
  const AREAS = ['Dhanmondi', 'Gulshan', 'Banani', 'Uttara', 'Mirpur', 'Mohammadpur', 'Bashundhara', 'Badda', 'Motijheel', 'Old Dhaka', 'Khilgaon', 'Farmgate', 'Other'];
  const PAY_METHODS = { bkash: 'bKash', nagad: 'Nagad', rocket: 'Rocket', bank: 'Bank transfer' };
  const DECLINE_REASONS = { price_too_low: 'Price too low', not_my_content: 'Not my kind of content', too_busy: 'Too busy', deadline_too_soon: 'Deadline too soon', no_barter: "I don't take barter", not_comfortable: 'Not comfortable with this business', other: 'Other' };
  const DISPUTE_REASONS = {
    refund_refused: 'Refund refused or not answered', product_kept: 'Creator kept the product', value_not_owed: "I don't owe the product value",
    not_delivered: 'Post not delivered', not_as_agreed: 'Post is not as agreed', unfair_fix_request: 'Unfair fix request',
    asked_for_extra_work: 'Asked for extra work', product_not_received: 'Product not received',
    product_not_as_described: 'Product not as described', post_removed_early: 'Post removed early', other: 'Other'
  };
  const REJECT_ACCOUNT = {
    code_not_found: "We couldn't find the code in your bio.",
    profile_not_public: "Your account is private or doesn't show a follower count.",
    link_broken: "The link doesn't open your account.",
    under_min_followers: 'This account has fewer than 1,000 followers.',
    impersonation_suspected: "We couldn't confirm this account is yours.",
    numbers_look_inauthentic: "The followers and views on this account don't fit together. You can add an insights recording and ask again.",
    prohibited_content: "This account mainly promotes things Kolabo doesn't allow.",
    under_18: 'Kolabo is for people aged 18 or over.',
    other: 'Other'
  };
  const REJECT_BUSINESS = { page_not_found: "We couldn't find the page.", cannot_confirm_control: "We couldn't confirm you control this page.", prohibited_category: "Kolabo doesn't allow this kind of promotion.", duplicate_account: 'This business already has an account.', other: 'Other' };
  const HIDE_REASONS = { abusive_language: 'Abusive or hateful language', private_information: 'Private information', threat_or_demand: 'A threat or a demand', not_about_this_deal: 'Not about this deal', fake_or_arranged_deal: 'Fake or arranged deal' };
  const REPORT_REASONS = { harassment: 'Harassment', pretending_to_be_someone_else: 'Pretending to be someone else', scam_or_fraud: 'Scam or fraud', under_18: 'Under 18', banned_promotion: 'Banned promotion', fake_review: 'Fake review', spam: 'Spam', other: 'Other' };
  const CANCEL_REASONS = { not_started: 'Business did not start', changed_mind: 'Changed mind', cannot_meet_deadline: 'Cannot meet the deadline', not_delivered: 'Post not delivered', by_agreement: 'Cancelled by agreement', dispute_decision: 'Kolabo decision', admin_decision: 'Cancelled by Kolabo', user_removed: 'User removed', other: 'Other' };
  const ALLOWED_LINK_HOSTS = ['facebook.com', 'fb.watch', 'instagram.com', 'tiktok.com', 'youtube.com', 'youtu.be'];

  [PLATFORMS, FORMATS, PAY_METHODS, DECLINE_REASONS, DISPUTE_REASONS, REJECT_ACCOUNT, REJECT_BUSINESS, HIDE_REASONS, REPORT_REASONS, CANCEL_REASONS].forEach(function (m) { Object.setPrototypeOf(m, null); });

  let db = null;
  const K = { H, D, BR, PLATFORMS, FORMATS, CONTENT_CATS, BIZ_CATS, AREAS, PAY_METHODS, DECLINE_REASONS, DISPUTE_REASONS, REJECT_ACCOUNT, REJECT_BUSINESS, HIDE_REASONS, REPORT_REASONS, CANCEL_REASONS };

  K.empty = function () {
    return {
      meta: { version: 3, now: 0, seq: 0 },
      users: [], creators: [], businesses: [], accounts: [], prices: [], portfolio: [], verifs: [],
      offers: [], deliverables: [], deals: [], payments: [], handovers: [], reviews: [], disputes: [],
      evidence: [], reports: [], blocks: [], transfers: [], notifications: [], timeline: [], adminActions: [], views: []
    };
  };
  K.load = function (d) { db = d; return db; };
  K.db = function () { return db; };
  K.now = function () { return db.meta.now; };
  K.setNow = function (t) { db.meta.now = t; };

  function nid(p) { db.meta.seq += 1; return p + db.meta.seq; }
  function fail(msg) { const e = new Error(msg); e.user = true; throw e; }
  function by(arr, id) { return arr.find(function (x) { return x.id === id; }); }
  function money(n) { return '৳' + Number(n || 0).toLocaleString('en-US'); }
  function endOfDay(ts) { const d = new Date(ts); d.setHours(23, 59, 0, 0); return d.getTime(); }
  K.money = money; K.endOfDay = endOfDay;

  // ---------- lookups ----------
  K.user = function (id) { return by(db.users, id); };
  K.creator = function (uid) { return db.creators.find(function (c) { return c.userId === uid; }); };
  K.business = function (uid) { return db.businesses.find(function (b) { return b.userId === uid; }); };
  K.offer = function (id) { return by(db.offers, id); };
  K.deal = function (id) { return by(db.deals, id); };
  K.dealOfOffer = function (offerId) { return db.deals.find(function (d) { return d.offerId === offerId; }); };
  K.deliverables = function (offerId) { return db.deliverables.filter(function (x) { return x.offerId === offerId; }).sort(function (a, b) { return a.position - b.position; }); };
  K.accounts = function (uid) { return db.accounts.filter(function (a) { return a.creatorId === uid; }); };
  K.prices = function (uid) { return db.prices.filter(function (p) { return p.creatorId === uid; }); };
  K.payments = function (dealId) { return db.payments.filter(function (p) { return p.dealId === dealId; }); };
  K.handover = function (dealId) { return db.handovers.find(function (h) { return h.dealId === dealId; }); };
  K.openDispute = function (dealId) { return db.disputes.find(function (d) { return d.dealId === dealId && (d.status === 'awaiting_response' || d.status === 'under_review'); }); };
  K.disputes = function (dealId) { return db.disputes.filter(function (d) { return d.dealId === dealId; }); };
  K.timelineOf = function (offerId) { return db.timeline.filter(function (e) { return e.offerId === offerId; }); };
  K.displayName = function (uid) {
    const u = K.user(uid); if (!u) return 'Former Kolabo user';
    if (u.role === 'creator') { const c = K.creator(uid); return c ? c.displayName : u.name; }
    if (u.role === 'business') { const b = K.business(uid); return b ? b.businessName : u.name; }
    return u.name;
  };

  // ---------- records ----------
  function ev(offerId, dealId, actorId, role, type, note, data) {
    db.timeline.push({ id: nid('ev'), offerId: offerId, dealId: dealId || null, actorId: actorId || null, role: role, type: type, note: note || '', data: data || null, at: K.now() });
  }
  function notify(userId, text, link, email) {
    if (!userId) return;
    db.notifications.push({ id: nid('n'), userId: userId, text: text, link: link || '', email: !!email, readAt: null, at: K.now() });
  }
  function notifyAdmins(text, link) {
    db.users.forEach(function (u) { if (u.role === 'admin' && u.status === 'active') notify(u.id, text, link, true); });
  }
  function logAdmin(adminId, type, targetType, targetId, reason, before, after) {
    db.adminActions.push({ id: nid('aa'), adminId: adminId, type: type, targetType: targetType, targetId: targetId, reason: reason, before: before === undefined ? null : before, after: after === undefined ? null : after, ip: '203.0.113.' + (10 + (db.meta.seq % 80)), at: K.now() });
  }
  function needAdmin(adminId, reason, min) {
    const u = K.user(adminId);
    if (!u || u.role !== 'admin' || u.status !== 'active') fail('Only an admin can do this.');
    if (!reason || String(reason).trim().length < (min || BR.reasonMin)) fail('Write a reason of at least ' + (min || BR.reasonMin) + ' characters.');
    return u;
  }
  function needUser(uid, role) {
    const u = K.user(uid);
    if (!u || u.status === 'removed') fail('Please sign in again.');
    if (role && u.role !== role) fail('Only a ' + role + ' can do this.');
    return u;
  }
  function needActive(uid, role) {
    const u = needUser(uid, role);
    if (u.status !== 'active') fail('This account is suspended, so it cannot send or accept offers.');
    return u;
  }
  function dealParty(uid, dealId) {
    const d = K.deal(dealId); if (!d) fail('Deal not found.');
    if (d.businessId !== uid && d.creatorId !== uid) fail('This is not your deal.');
    return d;
  }
  function other(d, uid) { return d.businessId === uid ? d.creatorId : d.businessId; }
  function roleIn(d, uid) { return d.businessId === uid ? 'business' : 'creator'; }
  function dealLink(d) { return '#/deal/' + d.id; }

  // ---------- sign-up and profiles ----------
  function age(dob, now) { if (!dob) return 0; const b = new Date(dob), n = new Date(now); let a = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) a -= 1; return a; }
  function slug(s) { return String(s).toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'creator'; }
  const COLORS = ['#0F766E', '#B45309', '#7C3AED', '#BE185D', '#1D4ED8', '#15803D', '#B91C1C', '#0E7490', '#A16207', '#4338CA'];

  const RESERVED = ['admin', 'kolabo', 'support', 'help', 'login', 'signup', 'api'];
  function checkHandle(h, uid) {
    h = String(h || '').trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(h)) fail('Your link name needs 3 to 30 letters, numbers or dashes.');
    if (RESERVED.indexOf(h) >= 0 || db.creators.some(function (c) { return c.handle === h && c.userId !== uid; })) fail('That link name is taken. Try another.');
    return h;
  }
  K.creatorByHandle = function (h) { return db.creators.find(function (c) { return c.handle === h; }); };
  K.userByEmail = function (email) { email = String(email || '').trim().toLowerCase(); return db.users.find(function (u) { return u.email.toLowerCase() === email; }); };
  const short = function (v, max, label) { v = String(v == null ? '' : v).trim(); if (v.length > max) fail(label + ' can be up to ' + max + ' characters.'); return v; };

  K.signUp = function (o) {
    if (o.role !== 'creator' && o.role !== 'business') fail('Choose creator or business.');
    const email = String(o.email || '').trim();
    if (!/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(email) || email.length > 200) fail('Enter a valid email.');
    if (K.userByEmail(email)) fail('That email is already registered. Sign in instead.');
    const name = short(o.name, 80, 'Your name'); if (name.length < 2) fail('Enter your name.');
    if (!o.consent) fail('Please tick the box to continue.');
    if (!(age(o.dob, K.now()) >= 18)) fail('Kolabo is for people aged 18 or over.');
    const shown = short(o.role === 'creator' ? o.displayName : o.businessName, 60, 'The name');
    if (shown.length < 2) fail(o.role === 'creator' ? 'Enter your display name.' : 'Enter your business name.');
    if (o.role === 'business' && BIZ_CATS.indexOf(o.category) < 0) fail('Choose a business category.');
    let h = '';
    if (o.role === 'creator') {
      if (o.handle) h = checkHandle(o.handle, null);
      else { const base = slug(shown).length >= 3 ? slug(shown) : 'creator'; let n = 1; h = base; while (RESERVED.indexOf(h) >= 0 || K.creatorByHandle(h)) { n += 1; h = base.slice(0, 26) + '-' + n; } }
    }
    const u = { id: nid('u'), role: o.role, adminLevel: 'none', email: email, name: name, phone: '', dob: o.dob, locale: o.locale || 'en', status: 'active', statusReason: '', createdAt: K.now(), termsAcceptedAt: K.now(), lastActiveAt: K.now() };
    db.users.push(u);
    const color = COLORS[db.users.length % COLORS.length];
    if (o.role === 'creator') db.creators.push({ userId: u.id, handle: h, displayName: shown, color: color, hasPhoto: false, summary: '', city: 'Dhaka', area: '', categories: [], language: 'bn', acceptsBarter: false, minCashOffer: null, payoutMethod: '', payoutNumber: '', paused: false, listedAt: null });
    else db.businesses.push({ userId: u.id, businessName: shown, color: color, hasLogo: false, category: o.category, city: 'Dhaka', area: AREAS.indexOf(o.area) >= 0 ? o.area : '', address: '', pageUrl: '', website: '', description: '', contactPerson: '', hideName: false, verification: 'unverified', verifiedAt: null, verificationExpiresAt: null });
    notify(u.id, 'Welcome to Kolabo. Finish your profile to get started.', '#/profile', false);
    return u;
  };

  K.updateCreator = function (uid, patch) {
    needUser(uid, 'creator'); const c = K.creator(uid), u = K.user(uid);
    if (patch.displayName !== undefined) { patch.displayName = short(patch.displayName, 60, 'Your display name'); if (patch.displayName.length < 2) fail('Enter your display name.'); }
    if (patch.summary !== undefined) patch.summary = short(patch.summary, 300, 'Your summary');
    if (patch.categories) { if (patch.categories.length > 3) fail('Choose up to 3 categories.'); if (patch.categories.some(function (x) { return CONTENT_CATS.indexOf(x) < 0; })) fail('Choose categories from the list.'); }
    if (patch.area && AREAS.indexOf(patch.area) < 0) fail('Choose an area from the list.');
    if (patch.payoutMethod && !PAY_METHODS[patch.payoutMethod]) fail('Choose how you want to be paid.');
    if (patch.minCashOffer != null && !(Number.isInteger(patch.minCashOffer) && patch.minCashOffer >= BR.cashMin && patch.minCashOffer <= BR.cashMax)) fail('Enter a minimum offer from ' + money(BR.cashMin) + '.');
    if (patch.payoutNumber !== undefined) patch.payoutNumber = short(patch.payoutNumber, 40, 'The payment number');
    if (patch.phone !== undefined) patch.phone = short(patch.phone, 20, 'The phone number');
    if (patch.handle !== undefined) patch.handle = checkHandle(patch.handle, uid);
    ['handle', 'displayName', 'summary', 'area', 'categories', 'language', 'acceptsBarter', 'minCashOffer', 'payoutMethod', 'payoutNumber', 'paused', 'hasPhoto'].forEach(function (k) { if (patch[k] !== undefined) c[k] = patch[k]; });
    if (patch.phone !== undefined) u.phone = patch.phone;
    K.refreshListing(uid);
    return c;
  };
  K.updateBusiness = function (uid, patch) {
    needUser(uid, 'business'); const b = K.business(uid), u = K.user(uid);
    if (patch.businessName !== undefined) { patch.businessName = short(patch.businessName, 60, 'The business name'); if (patch.businessName.length < 2) fail('Enter your business name.'); }
    if (patch.category !== undefined && BIZ_CATS.indexOf(patch.category) < 0) fail('Choose a business category.');
    if (patch.area && AREAS.indexOf(patch.area) < 0) fail('Choose an area from the list.');
    ['address', 'pageUrl', 'website', 'contactPerson'].forEach(function (k) { if (patch[k] !== undefined) patch[k] = short(patch[k], 200, 'This field'); });
    if (patch.description !== undefined) patch.description = short(patch.description, 500, 'The description');
    if (patch.phone !== undefined) patch.phone = short(patch.phone, 20, 'The phone number');
    ['businessName', 'category', 'area', 'address', 'pageUrl', 'website', 'description', 'contactPerson', 'hideName', 'hasLogo'].forEach(function (k) { if (patch[k] !== undefined) b[k] = patch[k]; });
    if (patch.phone !== undefined) u.phone = patch.phone;
    return b;
  };

  K.addAccount = function (uid, o) {
    needUser(uid, 'creator');
    if (!PLATFORMS[o.platform]) fail('Choose a platform.');
    if (K.accounts(uid).some(function (a) { return a.platform === o.platform; })) fail('You already added a ' + PLATFORMS[o.platform].name + ' account.');
    if (!/^[A-Za-z0-9._-]{2,60}$/.test(o.handle || '')) fail('Enter your account name, without spaces.');
    const f = parseInt(o.followers, 10); if (!(f >= 0)) fail('Enter your follower count.');
    const a = { id: nid('ac'), creatorId: uid, platform: o.platform, handle: o.handle, url: o.url || ('https://www.' + o.platform + '.com/' + o.handle), followersSelf: f, followersChecked: null, typicalViews: null, audCity: '', audCityPct: null, audFemalePct: null, audCheckedAt: null, state: 'unverified', checkedAt: null, checkExpiresAt: null, ownershipAt: null, rejection: '', rejectionNote: '' };
    db.accounts.push(a); return a;
  };
  K.setPrice = function (uid, platform, format, price) {
    needUser(uid, 'creator');
    const p = parseInt(price, 10);
    if (!(p >= BR.cashMin && p <= BR.cashMax)) fail('Enter a price from ' + money(BR.cashMin) + '.');
    if (!PLATFORMS[platform] || !FORMATS[format]) fail('Choose a platform and a format.');
    let row = db.prices.find(function (x) { return x.creatorId === uid && x.platform === platform && x.format === format; });
    if (row) row.price = p; else { row = { id: nid('pr'), creatorId: uid, platform: platform, format: format, price: p }; db.prices.push(row); }
    K.refreshListing(uid); return row;
  };
  K.removePrice = function (uid, priceId) {
    db.prices = db.prices.filter(function (p) { return !(p.id === priceId && p.creatorId === uid); });
    K.refreshListing(uid);
  };
  K.addPortfolio = function (uid, o) {
    needUser(uid, 'creator');
    if (!o.title || !o.title.trim()) fail('Enter a title.');
    if (o.title.length > 80 || (o.brand || '').length > 80 || (o.url || '').length > 500) fail('That is too long.');
    db.portfolio.push({ id: nid('pf'), creatorId: uid, source: 'outside', dealId: null, title: o.title, brand: o.brand || '', url: o.url || '', at: K.now() });
  };

  // ---------- calculated figures ----------
  K.startingPrice = function (uid) { const ps = K.prices(uid); return ps.length ? Math.min.apply(null, ps.map(function (p) { return p.price; })) : null; };
  K.minCash = function (uid) { const c = K.creator(uid); return c.minCashOffer != null ? c.minCashOffer : (K.startingPrice(uid) || BR.cashMin); };
  K.verifiedAccounts = function (uid) { return K.accounts(uid).filter(function (a) { return a.state === 'verified'; }); };
  K.shownAccounts = function (uid) { return K.accounts(uid).filter(function (a) { return a.state === 'verified' || (a.state === 'expired' && a.followersChecked != null) || (a.state === 'pending' && a.followersChecked != null); }); };
  K.mainAccount = function (uid) {
    const v = K.verifiedAccounts(uid); const pool = v.length ? v : K.accounts(uid).filter(function (a) { return a.followersChecked != null; });
    return pool.slice().sort(function (a, b) { return (b.followersChecked || 0) - (a.followersChecked || 0); })[0] || null;
  };
  K.blockedByDecision = function (uid) { return db.disputes.filter(function (d) { return d.owedBy === uid && d.compliance === 'not_complied'; }); };
  K.paidLateMarks = function (uid) { return db.disputes.filter(function (d) { return d.owedBy === uid && d.compliance === 'complied_late'; }); };

  K.listing = function (uid) {
    const c = K.creator(uid), u = K.user(uid), missing = [];
    if (!c || !u) return { status: 'not_ready', missing: ['profile'] };
    if (!c.hasPhoto) missing.push('Add a profile photo');
    if (!c.summary || c.summary.length < 40) missing.push('Write a summary of at least 40 characters');
    if (!c.area) missing.push('Choose your area');
    if (!c.categories.length) missing.push('Choose a content category');
    if (!K.accounts(uid).length) missing.push('Add a platform account');
    if (!K.prices(uid).length) missing.push('Add a price');
    if (!u.phone || !c.payoutMethod || !c.payoutNumber) missing.push('Add your phone and payment number');
    const now = K.now();
    const ok = K.accounts(uid).some(function (a) {
      if ((a.followersChecked || 0) < BR.minFollowers) return false;
      if (a.state === 'verified') return true;
      if (a.state === 'expired' && now < a.checkExpiresAt + BR.lapseD * D) return true; // 14 days of grace
      return false;
    });
    const pendingRecheck = db.verifs.some(function (v) { return v.creatorId === uid && v.status === 'submitted' && v.requestType === 'recheck'; });
    const hadVerified = K.accounts(uid).some(function (a) { return a.state === 'expired'; });
    if (u.status !== 'active') return { status: 'hidden_by_admin', missing: missing };
    if (missing.length) return { status: 'not_ready', missing: missing };
    if (!ok && !pendingRecheck) { if (hadVerified) return { status: 'lapsed', missing: ['Ask for a recheck of your account'] }; return { status: 'not_ready', missing: ['Get one account verified (at least 1,000 followers)'] }; }
    if (c.paused) return { status: 'paused', missing: [] };
    return { status: 'listed', missing: [] };
  };
  K.refreshListing = function (uid) {
    const c = K.creator(uid); if (!c) return;
    const l = K.listing(uid);
    if (l.status === 'listed' && !c.listedAt) { c.listedAt = K.now(); notify(uid, "You're visible to businesses. Share your Kolabo link with clients you already work with.", '#/home', true); }
  };

  K.creatorCompleteness = function (uid) {
    const c = K.creator(uid), u = K.user(uid), acc = K.accounts(uid);
    const items = [
      ['Add a profile photo', 10, !!c.hasPhoto, '#/profile'],
      ['Write a summary (at least 40 characters)', 10, (c.summary || '').length >= 40, '#/profile'],
      ['Choose your area and a category', 10, !!c.area && c.categories.length > 0, '#/profile'],
      ['Add a platform account', 10, acc.length > 0, '#/accounts'],
      ['Add a price', 10, K.prices(uid).length > 0, '#/prices'],
      ['Add your phone and payment number', 10, !!u.phone && !!c.payoutMethod && !!c.payoutNumber, '#/profile'],
      ['Get one account verified', 20, acc.some(function (a) { return a.state === 'verified'; }), '#/accounts'],
      ['Add past work', 8, db.portfolio.some(function (p) { return p.creatorId === uid; }), '#/record'],
      ['Add audience proof to an account', 7, acc.some(function (a) { return a.audCityPct != null; }), '#/accounts'],
      ['Add a second platform account', 5, acc.length > 1, '#/accounts']
    ];
    let pct = 0; items.forEach(function (i) { if (i[2]) pct += i[1]; });
    const next = items.find(function (i) { return !i[2]; });
    return { percent: pct, items: items, next: next ? { label: next[0], link: next[3] } : null };
  };
  K.businessCompleteness = function (uid) {
    const b = K.business(uid), u = K.user(uid);
    const items = [
      ['Name, category and area', 40, !!b.businessName && !!b.category && !!b.area, '#/profile'],
      ['Add your phone number', 20, !!u.phone, '#/profile'],
      ['Add your page link, website or address', 20, !!(b.pageUrl || b.website || b.address), '#/profile'],
      ['Verify your business', 10, b.verification === 'verified', '#/profile'],
      ['Add a logo', 5, !!b.hasLogo, '#/profile'],
      ['Add a description', 5, !!b.description, '#/profile']
    ];
    let pct = 0; items.forEach(function (i) { if (i[2]) pct += i[1]; });
    const next = items.find(function (i) { return !i[2]; });
    return { percent: pct, items: items, next: next ? { label: next[0], link: next[3] } : null, canOffer: items[0][2] && items[1][2] && items[2][2] };
  };

  K.rating = function (uid) { // BR-23
    const rs = db.reviews.filter(function (r) { return r.subjectId === uid && r.status === 'published'; }).sort(function (a, b) { return b.publishedAt - a.publishedAt; });
    const seen = {}, used = [];
    rs.forEach(function (r) { if (!seen[r.authorId]) { seen[r.authorId] = 1; used.push(r); } });
    if (!used.length) return null;
    const mean = used.reduce(function (s, r) { return s + r.stars; }, 0) / used.length;
    return { stars: Math.round(mean * 10) / 10, count: used.length };
  };
  K.reviewsAbout = function (uid) { return db.reviews.filter(function (r) { return r.subjectId === uid && r.status === 'published'; }).sort(function (a, b) { return b.publishedAt - a.publishedAt; }); };

  K.creatorRecord = function (uid) {
    const ds = db.deals.filter(function (d) { return d.creatorId === uid; });
    const done = ds.filter(function (d) { return d.status === 'completed'; });
    const due = ds.filter(function (d) { return d.firstDeliveredAt || d.cancelReason === 'not_delivered'; });
    const onTime = due.filter(function (d) { return d.firstDeliveredOnTime; });
    const perBiz = {}; done.forEach(function (d) { perBiz[d.businessId] = (perBiz[d.businessId] || 0) + 1; });
    const answered = db.offers.filter(function (o) { return o.creatorId === uid && o.respondedAt && o.respondedAt > K.now() - 90 * D && o.status !== 'withdrawn'; });
    let reply = null;
    if (answered.length >= 3) {
      const hrs = answered.map(function (o) { return (o.respondedAt - o.sentAt) / H; }).sort(function (a, b) { return a - b; });
      const med = hrs[Math.floor(hrs.length / 2)];
      reply = med <= 6 ? 'within a few hours' : med <= 24 ? 'within a day' : 'within 3 days';
    }
    let earned = 0; // what Kolabo paid out to this creator, minus decisions they had to pay back
    db.transfers.forEach(function (t) { if (t.toId === uid) earned += t.amount; });
    db.payments.forEach(function (p) { if (p.payerId === uid && p.kind === 'settlement' && p.status === 'paid') earned -= p.amount; });
    return {
      completed: done.length, onTimeX: onTime.length, onTimeY: due.length,
      repeatClients: Object.keys(perBiz).filter(function (k) { return perBiz[k] >= 2; }).length,
      reply: reply, cancelledByCreator: ds.filter(function (d) { return d.status === 'cancelled' && d.fault === 'creator'; }).length,
      marks: K.blockedByDecision(uid), lateMarks: K.paidLateMarks(uid), isNew: done.length < BR.newDeals, rating: K.rating(uid), earned: earned
    };
  };
  K.businessRecord = function (uid) {
    const ds = db.deals.filter(function (d) { return d.businessId === uid; });
    const done = ds.filter(function (d) { return d.status === 'completed'; });
    const perCr = {}; done.forEach(function (d) { perCr[d.creatorId] = (perCr[d.creatorId] || 0) + 1; });
    const owed = db.payments.filter(function (p) { return p.payerId === uid && p.status !== 'void' && (p.paidAt || p.dueAt <= K.now()); });
    const paidOnTime = owed.filter(function (p) { return p.onTime; });
    return {
      completed: done.length, creatorsHired: Object.keys(perCr).length,
      paidX: paidOnTime.length, paidY: owed.length,
      neverStarted: ds.filter(function (d) { return d.cancelReason === 'not_started'; }).length,
      cancelledByBusiness: ds.filter(function (d) { return d.status === 'cancelled' && d.fault === 'business' && d.cancelReason !== 'not_started'; }).length,
      marks: K.blockedByDecision(uid), lateMarks: K.paidLateMarks(uid), isNew: done.length < BR.newDeals, rating: K.rating(uid)
    };
  };

  // ---------- browse ----------
  K.isNewCreator = function (uid) {
    const firstCheck = Math.min.apply(null, K.accounts(uid).filter(function (a) { return a.ownershipAt; }).map(function (a) { return a.firstVerifiedAt || a.ownershipAt; }).concat([Infinity]));
    return firstCheck > K.now() - BR.newRowD * D && K.creatorRecord(uid).completed < BR.newDeals;
  };
  K.browse = function (f) {
    f = f || {};
    let list = db.creators.filter(function (c) { return K.listing(c.userId).status === 'listed'; });
    if (f.q) { const q = f.q.toLowerCase(); list = list.filter(function (c) { return (c.displayName + ' ' + c.summary + ' ' + c.categories.join(' ') + ' ' + c.area).toLowerCase().indexOf(q) >= 0; }); }
    if (f.category) list = list.filter(function (c) { return c.categories.indexOf(f.category) >= 0; });
    if (f.area) list = list.filter(function (c) { return c.area === f.area; });
    if (f.platform) list = list.filter(function (c) { return K.verifiedAccounts(c.userId).some(function (a) { return a.platform === f.platform; }); });
    if (f.maxPrice) list = list.filter(function (c) { const s = K.startingPrice(c.userId); return s != null && s <= Number(f.maxPrice); });
    if (f.barter) list = list.filter(function (c) { return c.acceptsBarter; });
    if (f.minFollowers) list = list.filter(function (c) { const m = K.mainAccount(c.userId); return m && m.followersChecked >= Number(f.minFollowers); });
    const key = {
      rating: function (c) { const r = K.rating(c.userId); return -(r ? r.stars : 0); },
      price: function (c) { return K.startingPrice(c.userId) || 0; },
      followers: function (c) { const m = K.mainAccount(c.userId); return -(m ? m.followersChecked : 0); }
    }[f.sort];
    if (key) return list.slice().sort(function (a, b) { return key(a) - key(b); });
    // BR-25 default: recent activity, with every 4th place given to a new creator (BR-24)
    const act = function (c) { const u = K.user(c.userId); return -(u.lastActiveAt || u.createdAt); };
    const sorted = list.slice().sort(function (a, b) { return act(a) - act(b); });
    const fresh = sorted.filter(function (c) { return K.isNewCreator(c.userId); }), rest = sorted.filter(function (c) { return !K.isNewCreator(c.userId); });
    const out = [];
    while (rest.length || fresh.length) {
      if ((out.length + 1) % 4 === 0 && fresh.length) out.push(fresh.shift());
      else if (rest.length) out.push(rest.shift());
      else out.push(fresh.shift());
    }
    return out;
  };
  K.newCreators = function () { return db.creators.filter(function (c) { return K.listing(c.userId).status === 'listed' && K.isNewCreator(c.userId); }); };
  K.countView = function (creatorId, viewerId) {
    const u = K.user(viewerId); if (!u || u.role !== 'business') return;
    const day = new Date(K.now()).toISOString().slice(0, 10);
    let row = db.views.find(function (v) { return v.creatorId === creatorId && v.day === day; });
    if (!row) { row = { creatorId: creatorId, day: day, views: 0 }; db.views.push(row); }
    row.views += 1;
  };
  K.profileViews14 = function (creatorId) { const from = new Date(K.now() - 14 * D).toISOString().slice(0, 10); return db.views.filter(function (v) { return v.creatorId === creatorId && v.day >= from; }).reduce(function (s, v) { return s + v.views; }, 0); };

  // ---------- verification ----------
  const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function makeCode() { let s = '', x = db.meta.seq * 7919 + 13; for (let i = 0; i < 4; i += 1) { x = (x * 31 + 17) % 100003; s += CODE_CHARS[x % CODE_CHARS.length]; } return 'KOLABO-' + s; }

  K.requestVerification = function (uid, accountId, o) {
    needUser(uid, 'creator'); o = o || {};
    const a = by(db.accounts, accountId); if (!a || a.creatorId !== uid) fail('Account not found.');
    if (a.state === 'pending') fail('A request for this account is already waiting.');
    const recent = db.verifs.filter(function (v) { return v.accountId === accountId && v.submittedAt > K.now() - 30 * D; });
    if (recent.length >= 3) fail('You can ask 3 times in 30 days for one account. Try again later.');
    const recheck = (a.state === 'verified' || a.state === 'expired') && a.ownershipAt && a.ownershipAt > K.now() - 365 * D;
    if (recheck && recent.some(function (v) { return v.status === 'approved'; }) && !o.force) fail('You can ask for a recheck once every 30 days.');
    const v = { id: nid('vr'), subjectType: 'platform_account', accountId: accountId, businessId: null, creatorId: uid, requestType: recheck ? 'recheck' : 'first', method: 'code_in_bio', code: recheck ? '' : makeCode(), insights: !!o.insights, status: 'submitted', rejection: '', adminNote: '', followers: null, views: [], typicalViews: null, topCity: '', cityPct: null, femalePct: null, reviewedBy: null, reviewedAt: null, submittedAt: K.now(), prevState: a.state };
    db.verifs.push(v); a.state = 'pending';
    notifyAdmins('New verification request: ' + K.displayName(uid) + ' (' + PLATFORMS[a.platform].name + ')', '#/admin/verification/' + v.id);
    return v;
  };
  K.requestBusinessVerification = function (uid, method) {
    needUser(uid, 'business'); const b = K.business(uid);
    if (b.verification === 'pending') fail('A request is already waiting.');
    if (!b.pageUrl && !b.website) fail('Add your page link or website first.');
    const v = { id: nid('vr'), subjectType: 'business', accountId: null, businessId: uid, creatorId: null, requestType: b.verifiedAt ? 'recheck' : 'first', method: method === 'phone_call' ? 'phone_call' : 'code_in_bio', code: makeCode(), insights: false, status: 'submitted', rejection: '', adminNote: '', reviewedBy: null, reviewedAt: null, submittedAt: K.now(), prevState: b.verification };
    db.verifs.push(v); b.verification = 'pending';
    notifyAdmins('New business verification request: ' + b.businessName, '#/admin/verification/' + v.id);
    return v;
  };
  function median(arr) { const s = arr.slice().sort(function (a, b) { return a - b; }); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); }

  K.decideVerification = function (adminId, reqId, o) {
    needAdmin(adminId, o.reason);
    const v = by(db.verifs, reqId); if (!v || v.status !== 'submitted') fail('This request has already been decided.');
    v.reviewedBy = adminId; v.reviewedAt = K.now();
    if (v.subjectType === 'platform_account') {
      const a = by(db.accounts, v.accountId);
      if (o.approve) {
        const f = parseInt(o.followers, 10); if (!(f >= 0)) fail('Enter the follower count.');
        if (f < BR.minFollowers) fail('This account has fewer than 1,000 followers. Reject it with that reason.');
        const views = (o.views || []).map(Number).filter(function (n) { return n >= 0; });
        v.status = 'approved'; v.followers = f; v.views = views; v.typicalViews = views.length >= 3 ? median(views) : null;
        a.state = 'verified'; a.followersChecked = f; a.typicalViews = v.typicalViews; a.checkedAt = K.now(); a.checkExpiresAt = K.now() + BR.checkValidD * D; a.rejection = ''; a.rejectionNote = '';
        if (v.requestType === 'first') { a.ownershipAt = K.now(); if (!a.firstVerifiedAt) a.firstVerifiedAt = K.now(); }
        if (v.insights && o.cityPct) { v.topCity = o.topCity || 'Dhaka'; v.cityPct = Number(o.cityPct); v.femalePct = Number(o.femalePct || 0); a.audCity = v.topCity; a.audCityPct = v.cityPct; a.audFemalePct = v.femalePct; a.audCheckedAt = K.now(); }
        logAdmin(adminId, 'verification_approved', 'platform_account', a.id, o.reason, { state: v.prevState }, { state: 'verified', followers: f, typicalViews: v.typicalViews });
        notify(a.creatorId, 'Your ' + PLATFORMS[a.platform].name + ' account is verified. You can remove the code from your bio.', '#/accounts', true);
      } else {
        if (!REJECT_ACCOUNT[o.rejection]) fail('Choose a rejection reason.');
        v.status = 'rejected'; v.rejection = o.rejection; v.adminNote = o.note || '';
        a.state = v.requestType === 'recheck' ? v.prevState : 'rejected'; a.rejection = o.rejection; a.rejectionNote = o.note || '';
        logAdmin(adminId, 'verification_rejected', 'platform_account', a.id, o.reason, { state: v.prevState }, { state: a.state, rejection: o.rejection });
        notify(a.creatorId, 'We could not verify your ' + PLATFORMS[a.platform].name + ' account: ' + REJECT_ACCOUNT[o.rejection], '#/accounts', true);
      }
      K.refreshListing(a.creatorId);
    } else {
      const b = K.business(v.businessId);
      if (o.approve) {
        v.status = 'approved'; b.verification = 'verified'; b.verifiedAt = K.now(); b.verificationExpiresAt = K.now() + BR.bizVerifD * D;
        logAdmin(adminId, 'verification_approved', 'business', b.userId, o.reason, { state: v.prevState }, { state: 'verified' });
        notify(b.userId, 'Your business is verified. You can now have 10 open offers.', '#/profile', true);
      } else {
        if (!REJECT_BUSINESS[o.rejection]) fail('Choose a rejection reason.');
        v.status = 'rejected'; v.rejection = o.rejection; v.adminNote = o.note || ''; b.verification = 'rejected';
        logAdmin(adminId, 'verification_rejected', 'business', b.userId, o.reason, { state: v.prevState }, { state: 'rejected', rejection: o.rejection });
        notify(b.userId, 'We could not verify your business: ' + REJECT_BUSINESS[o.rejection], '#/profile', true);
      }
    }
    return v;
  };
  K.revokeVerification = function (adminId, targetType, targetId, reason) {
    needAdmin(adminId, reason);
    if (targetType === 'platform_account') { const a = by(db.accounts, targetId); const before = a.state; a.state = 'revoked'; logAdmin(adminId, 'verification_revoked', targetType, targetId, reason, { state: before }, { state: 'revoked' }); notify(a.creatorId, 'The verification of your ' + PLATFORMS[a.platform].name + ' account was removed by Kolabo.', '#/accounts', true); K.refreshListing(a.creatorId); }
    else { const b = K.business(targetId); const before = b.verification; b.verification = 'revoked'; logAdmin(adminId, 'verification_revoked', 'business', targetId, reason, { state: before }, { state: 'revoked' }); notify(targetId, 'Your business verification was removed by Kolabo.', '#/profile', true); }
  };

  // ---------- offers ----------
  function sharePhone(aId, bId) {
    const a = K.user(aId), b = K.user(bId), c = K.creator(bId);
    const nums = [a.phone].filter(Boolean);
    return nums.some(function (n) { return n === b.phone || (c && n === c.payoutNumber); });
  }
  K.isBlocked = function (aId, bId) { return db.blocks.some(function (x) { return (x.blockerId === aId && x.blockedId === bId) || (x.blockerId === bId && x.blockedId === aId); }); };
  K.openOffers = function (bizId) { return db.offers.filter(function (o) { return o.businessId === bizId && (o.status === 'sent' || o.status === 'changes_requested'); }); };
  K.offerLimits = function (bizId) {
    const b = K.business(bizId), tier = b.verification === 'verified' ? 'verified' : 'unverified';
    return { tier: tier, openMax: BR.openOffers[tier], open: K.openOffers(bizId).length, dayMax: BR.dailyOffers[tier], today: db.offers.filter(function (o) { return o.businessId === bizId && o.createdAt > K.now() - D; }).length };
  };

  function checkTerms(bizId, creatorId, t) {
    const c = K.creator(creatorId);
    const ds = t.deliverables || [];
    if (ds.length < 1 || ds.length > BR.maxDeliverables) fail('Add 1 to 5 posts.');
    const vp = K.verifiedAccounts(creatorId).map(function (a) { return a.platform; });
    ds.forEach(function (d) {
      if (!PLATFORMS[d.platform] || !FORMATS[d.format]) fail('Choose a platform and a format for each post.');
      if (vp.indexOf(d.platform) < 0) fail(c.displayName + ' has no verified ' + PLATFORMS[d.platform].name + ' account.');
    });
    if (BIZ_CATS.indexOf(t.promoted) < 0) fail('Choose what is being promoted.');
    if (['cash', 'barter', 'cash_and_barter'].indexOf(t.compType) < 0) fail('Choose how you will pay.');
    const cash = t.compType === 'barter' ? 0 : parseInt(t.cash, 10);
    const bv = t.compType === 'cash' ? 0 : parseInt(t.barterValue, 10);
    const min = K.minCash(creatorId);
    if (t.compType !== 'cash') {
      if (!c.acceptsBarter) fail("This creator doesn't take barter.");
      if (!t.barterDesc || t.barterDesc.trim().length < 5) fail('Describe the product you will give.');
      if (!(bv >= BR.cashMin && bv <= BR.cashMax)) fail('State the product value, from ' + money(BR.cashMin) + '.');
      if (['courier', 'creator_visit', 'pickup'].indexOf(t.barterMethod) < 0) fail('Choose how the product reaches the creator.');
    }
    if (t.compType !== 'barter') {
      if (!(cash >= BR.cashMin && cash <= BR.cashMax)) fail('Enter a cash amount from ' + money(BR.cashMin) + ' to ' + money(BR.cashMax) + '.');
    }
    if (t.compType === 'cash' && cash < min) fail("This creator's minimum is " + money(min) + '.');
    if (t.compType === 'cash_and_barter' && cash + bv < min) fail("Cash plus product value must be at least this creator's minimum of " + money(min) + '.');
    const due = endOfDay(t.dueDate);
    if (!(due >= K.now() + BR.dueMinD * D - D && due <= K.now() + BR.dueMaxD * D + D)) fail('Choose a "post by" date 3 to 60 days from today.');
    if ([7, 30, 90].indexOf(Number(t.keepLive)) < 0) fail('Choose how long the post stays up.');
    if (!t.brief || t.brief.trim().length < 20 || t.brief.length > 1000) fail('Write a brief of 20 to 1,000 characters.');
    if (t.promoCode && t.promoCode.length > 30) fail('The promo code can be up to 30 characters.');
    return { cash: cash, barterValue: bv, dueDate: due };
  }

  K.canSendOffer = function (bizId, creatorId) {
    try { K._preOffer(bizId, creatorId); return { ok: true }; } catch (e) { return { ok: false, reason: e.message }; }
  };
  K._preOffer = function (bizId, creatorId, ignoreOfferId) {
    needActive(bizId, 'business');
    if (!K.businessCompleteness(bizId).canOffer) fail('Add your phone number and your page link or address before sending offers.');
    if (K.blockedByDecision(bizId).length) fail('You cannot send offers until you settle a Kolabo decision.');
    const cu = K.user(creatorId);
    if (!cu || cu.role !== 'creator' || K.listing(creatorId).status !== 'listed') fail("This creator isn't taking offers right now.");
    if (K.blockedByDecision(creatorId).length) fail("This creator can't take offers until they settle a Kolabo decision.");
    if (K.isBlocked(bizId, creatorId)) fail("You can't send an offer to this creator.");
    if (sharePhone(bizId, creatorId)) fail('An offer cannot be sent between accounts that share a phone or payment number.');
    const pair = db.offers.filter(function (o) { return o.businessId === bizId && o.creatorId === creatorId && o.id !== ignoreOfferId; });
    if (pair.some(function (o) { return o.status === 'sent' || o.status === 'changes_requested'; })) fail('You already have an open offer with this creator.');
    const cool = pair.find(function (o) { return (o.status === 'declined' || o.status === 'expired') && (o.respondedAt || o.expiresAt) > K.now() - BR.cooldownD * D; });
    if (cool) fail('This creator ' + (cool.status === 'declined' ? 'declined' : "didn't answer") + ' your last offer. You can offer again 7 days after that.');
    if (!ignoreOfferId) {
      const L = K.offerLimits(bizId);
      if (L.open >= L.openMax) fail('You have ' + L.open + ' open offers. Wait for an answer' + (L.tier === 'unverified' ? ' or verify your business to send more.' : '.'));
      if (L.today >= L.dayMax) fail('You have reached today\'s limit of ' + L.dayMax + ' new offers.');
    }
  };

  function writeDeliverables(offerId, list) {
    db.deliverables = db.deliverables.filter(function (x) { return x.offerId !== offerId; });
    list.forEach(function (d, i) { db.deliverables.push({ id: nid('dv'), offerId: offerId, position: i + 1, platform: d.platform, format: d.format, note: (d.note || '').slice(0, 200), postUrl: '', screenshot: false, submittedAt: null, submissions: 0, results: null }); });
  }

  K.sendOffer = function (bizId, creatorId, t) {
    K._preOffer(bizId, creatorId);
    const v = checkTerms(bizId, creatorId, t);
    const o = { id: nid('of'), businessId: bizId, creatorId: creatorId, version: 1, status: 'sent', promoted: t.promoted, compType: t.compType, cash: v.cash, barterDesc: t.compType === 'cash' ? '' : t.barterDesc.trim(), barterValue: v.barterValue, barterMethod: t.compType === 'cash' ? '' : t.barterMethod, dueDate: v.dueDate, keepLive: Number(t.keepLive), repost: t.repost !== false, disclosure: t.disclosure !== false, promoCode: t.promoCode || '', brief: t.brief.trim(), counterCash: null, counterDue: null, counterNote: '', declineReason: '', createdAt: K.now(), sentAt: K.now(), expiresAt: K.now() + BR.offerValidH * H, respondedAt: null, lockedAt: null, copiedFrom: t.copiedFrom || null };
    db.offers.push(o); writeDeliverables(o.id, t.deliverables);
    K.user(bizId).lastActiveAt = K.now();
    ev(o.id, null, bizId, 'business', 'offer_sent');
    notify(creatorId, 'New offer from ' + K.displayName(bizId) + '. Answer within 72h.', '#/offer/' + o.id, true);
    return o;
  };
  K.updateOffer = function (bizId, offerId, t) {
    const o = K.offer(offerId); if (!o || o.businessId !== bizId) fail('Offer not found.');
    if (o.status !== 'changes_requested') fail('You can update an offer only after the creator asks for changes.');
    K._preOffer(bizId, o.creatorId, o.id);
    const v = checkTerms(bizId, o.creatorId, t);
    Object.assign(o, { version: o.version + 1, status: 'sent', promoted: t.promoted, compType: t.compType, cash: v.cash, barterDesc: t.compType === 'cash' ? '' : t.barterDesc.trim(), barterValue: v.barterValue, barterMethod: t.compType === 'cash' ? '' : t.barterMethod, dueDate: v.dueDate, keepLive: Number(t.keepLive), repost: t.repost !== false, disclosure: t.disclosure !== false, promoCode: t.promoCode || '', brief: t.brief.trim(), counterCash: null, counterDue: null, counterNote: '', sentAt: K.now(), expiresAt: K.now() + BR.offerValidH * H, respondedAt: null });
    writeDeliverables(o.id, t.deliverables);
    ev(o.id, null, bizId, 'business', 'offer_updated');
    notify(o.creatorId, K.displayName(bizId) + ' updated their offer. Answer within 72h.', '#/offer/' + o.id, true);
    return o;
  };
  K.withdrawOffer = function (bizId, offerId) {
    const o = K.offer(offerId); if (!o || o.businessId !== bizId) fail('Offer not found.');
    if (o.status !== 'sent' && o.status !== 'changes_requested') fail('This offer can no longer be withdrawn.');
    o.status = 'withdrawn'; ev(o.id, null, bizId, 'business', 'offer_withdrawn');
    notify(o.creatorId, K.displayName(bizId) + ' withdrew their offer.', '#/offer/' + o.id, true);
  };
  K.offerTerms = function (o) { // for "Offer again" and updates
    return { deliverables: K.deliverables(o.id).map(function (d) { return { platform: d.platform, format: d.format, note: d.note }; }), promoted: o.promoted, compType: o.compType, cash: o.cash, barterDesc: o.barterDesc, barterValue: o.barterValue, barterMethod: o.barterMethod, dueDate: o.dueDate, keepLive: o.keepLive, repost: o.repost, disclosure: o.disclosure, promoCode: o.promoCode, brief: o.brief };
  };

  K.respondOffer = function (creatorId, offerId, r) {
    const o = K.offer(offerId); if (!o || o.creatorId !== creatorId) fail('Offer not found.');
    if (o.status !== 'sent') fail(o.status === 'expired' ? 'This offer has expired.' : 'This offer has already been answered.');
    needUser(creatorId, 'creator');
    o.respondedAt = K.now(); K.user(creatorId).lastActiveAt = K.now();
    if (r.action === 'decline') {
      if (!DECLINE_REASONS[r.reason]) { o.respondedAt = null; fail('Choose a reason.'); }
      o.status = 'declined'; o.declineReason = r.reason;
      ev(o.id, null, creatorId, 'creator', 'offer_declined', DECLINE_REASONS[r.reason]);
      notify(o.businessId, K.displayName(creatorId) + ' declined your offer: ' + DECLINE_REASONS[r.reason], '#/offer/' + o.id, true);
      return o;
    }
    if (r.action === 'changes') {
      if (!r.note || r.note.trim().length < 5) { o.respondedAt = null; fail('Write a short note about what you would like changed.'); }
      o.status = 'changes_requested'; o.counterNote = r.note.trim(); o.counterCash = r.counterCash ? parseInt(r.counterCash, 10) : null; o.counterDue = r.counterDue ? endOfDay(r.counterDue) : null; o.expiresAt = K.now() + BR.offerValidH * H;
      ev(o.id, null, creatorId, 'creator', 'changes_requested', o.counterNote, { counterCash: o.counterCash, counterDue: o.counterDue });
      notify(o.businessId, K.displayName(creatorId) + ' asked for changes to your offer.', '#/offer/' + o.id, true);
      return o;
    }
    // accept
    try {
      needActive(creatorId, 'creator'); needActive(o.businessId, 'business');
      if (K.listing(creatorId).status !== 'listed') fail('Your profile is not listed, so you cannot accept offers right now.');
      if (K.blockedByDecision(creatorId).length) fail('You cannot accept offers until you settle a Kolabo decision.');
      if (K.blockedByDecision(o.businessId).length) fail('This business cannot make deals until it settles a Kolabo decision.');
      if (K.isBlocked(creatorId, o.businessId)) fail('You have blocked this business.');
      if (o.dueDate - K.now() < BR.acceptMinH * H) fail('The date is less than 48h away. Ask for a new date.');
    } catch (e) { o.respondedAt = null; throw e; }
    o.status = 'accepted'; o.lockedAt = K.now();
    const d = { id: nid('d'), offerId: o.id, businessId: o.businessId, creatorId: creatorId, status: 'awaiting_start', statusBeforeDispute: '', dueDate: o.dueDate, stageAt: K.now(), lateNotified: false, extension: { status: 'none', days: 0, at: null }, bizExtCount: 0, fixUsed: false, fixNote: '', fixNotMade: false, cancelProposal: { status: 'none', by: '', refund: 0, note: '', at: null, answeredAt: null }, refundAsksBusiness: 0, refundAsksCreator: 0, acceptedAt: K.now(), startedAt: null, firstDeliveredAt: null, firstDeliveredOnTime: false, approvedAt: null, approvalType: '', completedAt: null, cancelledAt: null, cancelledBy: '', cancelReason: '', fault: 'none', endedAt: null, reviewsClosed: false };
    db.deals.push(d);
    ev(o.id, d.id, creatorId, 'creator', 'offer_accepted');
    if (o.cash > 0) { db.payments.push(newPayment(d, 'deal', d.businessId, d.creatorId, o.cash, K.now() + BR.startH * H)); ev(o.id, d.id, null, 'system', 'payment_due', money(o.cash) + ' to Kolabo'); }
    if (o.compType !== 'cash') db.handovers.push({ id: nid('ho'), dealId: d.id, method: o.barterMethod, status: 'pending', sentNote: '', sentProof: false, sentAt: null, respondedAt: null, resendUsed: false });
    notify(o.businessId, K.displayName(creatorId) + ' accepted your offer.' + (o.cash > 0 ? ' Pay ' + money(o.cash) + ' to Kolabo within 72h to start the deal. Kolabo holds it until the post is approved.' : ''), dealLink(d), true);
    checkStart(d);
    return d;
  };

  // ---------- money ----------
  // Kolabo is the middleman. The business pays Kolabo, Kolabo holds the money, and it goes to the creator
  // when the post is approved or back to the business as a refund. In this version every payment is simulated.
  //   payments  = money owed or paid TO Kolabo:   deal (held), value (product value), settlement (a decision)
  //   transfers = money Kolabo sent OUT:          payout, refund, pass_on
  function newPayment(d, kind, payer, payee, amount, dueAt, extra) {
    return Object.assign({ id: nid('p'), dealId: d.id, disputeId: null, kind: kind, payerId: payer, payeeId: payee, amount: amount, dueAt: dueAt, method: '', reference: '', status: 'due', paidAt: null, onTime: null, toCreator: 0, toBusiness: 0, settledAt: null }, extra || {});
  }
  const KIND = { deal: 'Deal payment', value: 'Product value', settlement: 'Decision payment' };
  K.kindName = function (k) { return KIND[k]; };
  function curPay(dealId, kind) { const ps = db.payments.filter(function (p) { return p.dealId === dealId && p.kind === kind && p.status !== 'void'; }); return ps[ps.length - 1] || null; }
  K.curPay = curPay;
  function heldPay(dealId) { return db.payments.find(function (p) { return p.dealId === dealId && p.kind === 'deal' && p.status === 'held'; }) || null; }
  K.held = function (dealId) { const p = heldPay(dealId); return p ? p.amount : 0; };
  K.transfers = function (dealId) { return db.transfers.filter(function (t) { return t.dealId === dealId; }); };
  function simRef(prefix) { let x = db.meta.seq * 48271 + 11, s = ''; const ch = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; for (let i = 0; i < 8; i += 1) { x = (x * 69621 + 7) % 2147483647; s += ch[x % ch.length]; } return prefix + s; }
  function sendOut(d, p, kind, toId, amount) {
    if (!(amount > 0)) return;
    const c = K.creator(toId);
    db.transfers.push({ id: nid('t'), dealId: d.id, paymentId: p.id, kind: kind, toId: toId, amount: amount, method: c ? c.payoutMethod : (kind === 'refund' ? p.method : ''), reference: simRef('SIM-OUT-'), at: K.now() });
  }
  // Splits the held money: toCreator goes out as a payout, the rest goes back as a refund.
  function settleHeld(d, toCreator) {
    const p = heldPay(d.id); if (!p) return;
    const back = p.amount - toCreator;
    p.toCreator = toCreator; p.toBusiness = back; p.settledAt = K.now(); p.status = back === 0 ? 'released' : toCreator === 0 ? 'refunded' : 'split';
    if (toCreator > 0) { sendOut(d, p, 'payout', d.creatorId, toCreator); ev(d.offerId, d.id, null, 'system', 'payment_released', money(toCreator) + ' to ' + K.displayName(d.creatorId)); notify(d.creatorId, 'Kolabo released ' + money(toCreator) + ' to you.', dealLink(d), true); }
    if (back > 0) { sendOut(d, p, 'refund', d.businessId, back); ev(d.offerId, d.id, null, 'system', 'payment_refunded', money(back) + ' to ' + K.displayName(d.businessId)); notify(d.businessId, 'Kolabo refunded ' + money(back) + ' to you.', dealLink(d), true); }
  }

  // One simulated checkout for everything that is paid to Kolabo.
  K.pay = function (uid, paymentId, o) {
    const p = by(db.payments, paymentId); if (!p || p.payerId !== uid) fail('Payment not found.');
    const d = K.deal(p.dealId); o = o || {};
    if (p.status !== 'due') fail('This payment has already been made.');
    if (d.status === 'disputed' && p.kind !== 'settlement') fail('This deal is with Kolabo for a decision.');
    if (!PAY_METHODS[o.method]) fail('Choose how you want to pay.');
    p.method = o.method; p.reference = simRef('SIM-IN-'); p.paidAt = K.now(); p.onTime = K.now() <= p.dueAt;
    if (p.kind === 'deal') {
      p.status = 'held';
      ev(d.offerId, d.id, uid, 'business', 'payment_held', money(p.amount) + ' by ' + PAY_METHODS[p.method] + ' · ' + p.reference);
      notify(d.creatorId, K.displayName(uid) + ' paid ' + money(p.amount) + '. Kolabo is holding it until your post is approved.', dealLink(d), true);
      checkStart(d); return p;
    }
    p.status = 'paid'; p.settledAt = K.now();
    sendOut(d, p, 'pass_on', p.payeeId, p.amount);
    ev(d.offerId, d.id, uid, roleIn(d, uid), 'payment_paid', KIND[p.kind] + ' ' + money(p.amount) + ' · passed on to ' + K.displayName(p.payeeId));
    notify(p.payeeId, K.displayName(uid) + ' paid ' + money(p.amount) + ' (' + KIND[p.kind].toLowerCase() + '). Kolabo passed it on to you.', dealLink(d), true);
    const ds = p.kind === 'settlement' ? by(db.disputes, p.disputeId) : null;
    if (ds) { const late = ds.compliance === 'not_complied'; ds.compliance = late ? 'complied_late' : 'complied'; ev(d.offerId, d.id, null, 'system', 'decision_complied', late ? 'Paid late after a Kolabo decision' : ''); }
    return p;
  };

  // ---------- deals ----------
  function checkStart(d) {
    if (d.status !== 'awaiting_start') return;
    const o = K.offer(d.offerId), h = K.handover(d.id);
    const payOk = o.cash === 0 || !!heldPay(d.id);
    const hoOk = !h || h.method !== 'courier' || h.status === 'received' || h.status === 'auto_received';
    if (payOk && hoOk) {
      d.status = 'in_progress'; d.startedAt = K.now(); d.stageAt = K.now();
      ev(o.id, d.id, null, 'system', 'deal_started');
      notify(d.creatorId, 'Your deal with ' + K.displayName(d.businessId) + ' has started. Post by ' + new Date(d.dueDate).toDateString() + '.', dealLink(d), false);
      notify(d.businessId, 'Your deal with ' + K.displayName(d.creatorId) + ' has started.', dealLink(d), false);
    }
  }
  const LIVE = ['awaiting_start', 'in_progress', 'delivered', 'fix_requested'];
  K.isLive = function (d) { return LIVE.indexOf(d.status) >= 0; };
  function productGiven(d) { const h = K.handover(d.id); return !!h && ['sent', 'received', 'auto_received'].indexOf(h.status) >= 0; }

  K.markSent = function (bizId, dealId, o) {
    const d = dealParty(bizId, dealId), h = K.handover(dealId);
    if (!h) fail('This deal has no product.');
    if (d.businessId !== bizId) fail('Only the business can do this.');
    if (!K.isLive(d)) fail('This deal is not active.');
    if (h.status === 'not_received') { if (h.resendUsed) fail('You have already sent the product again once.'); h.resendUsed = true; }
    else if (h.status !== 'pending') fail('The product is already recorded as given.');
    if (!o.note || o.note.trim().length < 3) fail(h.method === 'courier' ? 'Enter the courier name and tracking number.' : 'Write when and where it was given.');
    h.status = 'sent'; h.sentNote = o.note.trim().slice(0, 200); h.sentProof = !!o.proof; h.sentAt = K.now();
    ev(d.offerId, d.id, bizId, 'business', 'handover_sent', h.sentNote);
    notify(d.creatorId, K.displayName(bizId) + (h.method === 'courier' ? ' sent the product. Confirm when it arrives.' : ' recorded that you were given the product. Please confirm.'), dealLink(d), true);
  };
  K.answerHandover = function (creatorId, dealId, received) {
    const d = dealParty(creatorId, dealId), h = K.handover(dealId);
    if (d.creatorId !== creatorId) fail('Only the creator can do this.');
    if (!h || h.status !== 'sent') fail('Nothing to confirm yet.');
    if (!K.isLive(d)) fail('This deal is not active.');
    h.respondedAt = K.now();
    if (received) { h.status = 'received'; ev(d.offerId, d.id, creatorId, 'creator', 'handover_received'); notify(d.businessId, K.displayName(creatorId) + ' received the product.', dealLink(d), true); checkStart(d); }
    else {
      h.status = 'not_received'; ev(d.offerId, d.id, creatorId, 'creator', 'handover_not_received');
      if (h.resendUsed) systemDispute(d, 'product_not_received', creatorId, d.businessId, 'The creator said the product did not arrive, twice.');
      else notify(d.businessId, K.displayName(creatorId) + ' says the product did not arrive. Send it again within 48h.', dealLink(d), true);
    }
  };

  function validLink(url) {
    try { const u = new URL(url); if (u.protocol !== 'https:' && u.protocol !== 'http:') return false; const h = u.hostname.replace(/^(www|m|vm|web)\./, ''); return ALLOWED_LINK_HOSTS.some(function (a) { return h === a || h.endsWith('.' + a); }); } catch (e) { return false; }
  }
  K.submitDelivery = function (creatorId, dealId, o) {
    const d = dealParty(creatorId, dealId);
    if (d.creatorId !== creatorId) fail('Only the creator can submit delivery.');
    if (d.status !== 'in_progress' && d.status !== 'fix_requested') fail('This step has already been done.');
    const list = K.deliverables(d.offerId), h = K.handover(d.id), offer = K.offer(d.offerId);
    list.forEach(function (dv) { const url = (o.links || {})[dv.id]; if (!url || url.length > 500 || !validLink(url)) fail('Add a link to each post on Facebook, Instagram, TikTok or YouTube.'); });
    if (h && h.method !== 'courier' && (h.status === 'pending' || h.status === 'sent')) {
      if (!o.receivedBarter) fail('Tick the box to confirm you received what was promised, or report a problem.');
      h.status = 'received'; h.respondedAt = K.now(); ev(d.offerId, d.id, creatorId, 'creator', 'handover_received');
    }
    if (offer.disclosure && !o.labelled) fail('Tick the box to confirm the post is labelled as a paid partnership.');
    list.forEach(function (dv) { const prev = dv.postUrl; dv.postUrl = o.links[dv.id]; dv.screenshot = true; dv.submittedAt = K.now(); dv.submissions += 1; if (prev && prev !== dv.postUrl) ev(d.offerId, d.id, null, 'system', 'delivery_submitted', 'Earlier link: ' + prev); });
    if (!d.firstDeliveredAt) { d.firstDeliveredAt = K.now(); d.firstDeliveredOnTime = K.now() <= d.dueDate; }
    d.status = 'delivered'; d.stageAt = K.now();
    ev(d.offerId, d.id, creatorId, 'creator', 'delivery_submitted', d.fixUsed ? 'After a fix request' : '');
    notify(d.businessId, K.displayName(creatorId) + ' submitted the post. Review it within 72h.', dealLink(d), true);
  };

  function approve(d, type, actorId) {
    const o = K.offer(d.offerId);
    d.approvedAt = K.now(); d.approvalType = type; d.stageAt = K.now();
    if (d.cancelProposal.status === 'proposed') d.cancelProposal.status = 'declined';
    ev(o.id, d.id, actorId || null, type === 'business' ? 'business' : type === 'admin' ? 'admin' : 'system', type === 'auto' ? 'delivery_auto_approved' : 'delivery_approved');
    notify(d.creatorId, type === 'auto' ? 'Your post was auto-approved (no answer in 72h).' : 'Your post was approved.', dealLink(d), true);
    if (type !== 'business') notify(d.businessId, 'The post was ' + (type === 'auto' ? 'auto-approved because 72h passed.' : 'marked completed by Kolabo.'), dealLink(d), true);
    settleHeld(d, K.held(d.id));
    complete(d);
  }
  function complete(d) {
    const o = K.offer(d.offerId);
    d.status = 'completed'; if (!d.completedAt) d.completedAt = K.now(); if (!d.endedAt) d.endedAt = K.now(); d.stageAt = K.now();
    ev(o.id, d.id, null, 'system', 'deal_completed');
    if (!db.portfolio.some(function (p) { return p.dealId === d.id; })) {
      const b = K.business(d.businessId);
      K.deliverables(o.id).forEach(function (dv) { db.portfolio.push({ id: nid('pf'), creatorId: d.creatorId, source: 'kolabo_deal', dealId: d.id, title: PLATFORMS[dv.platform].name + ' ' + FORMATS[dv.format].toLowerCase(), brand: b && !b.hideName ? b.businessName : 'A Kolabo business', url: dv.postUrl, at: K.now() }); });
    }
    [d.businessId, d.creatorId].forEach(function (u) { notify(u, 'Deal completed. Please review ' + K.displayName(other(d, u)) + ' within 14 days.', dealLink(d), true); });
  }

  K.approveDelivery = function (bizId, dealId) {
    const d = dealParty(bizId, dealId);
    if (d.businessId !== bizId) fail('Only the business can approve.');
    if (d.status !== 'delivered') fail('This step has already been done.');
    approve(d, 'business', bizId);
  };
  K.requestFix = function (bizId, dealId, note) {
    const d = dealParty(bizId, dealId);
    if (d.businessId !== bizId) fail('Only the business can ask for a fix.');
    if (d.status !== 'delivered') fail('This step has already been done.');
    if (d.fixUsed) fail('One fix request is included in a deal. You can approve, ask for a refund or report a problem.');
    if (!note || note.trim().length < BR.fixNoteMin) fail('Explain the fix in at least 20 characters, referring to the brief.');
    d.fixUsed = true; d.fixNote = note.trim().slice(0, 500); d.status = 'fix_requested'; d.stageAt = K.now();
    ev(d.offerId, d.id, bizId, 'business', 'fix_requested', d.fixNote);
    notify(d.creatorId, K.displayName(bizId) + ' asked for a fix. Submit again within 72h.', dealLink(d), true);
  };
  K.requestExtension = function (creatorId, dealId, days) {
    const d = dealParty(creatorId, dealId); days = parseInt(days, 10);
    if (d.creatorId !== creatorId || d.status !== 'in_progress') fail('You can ask for more time only while the deal is in progress.');
    if (d.extension.status !== 'none') fail('You can ask for more time once per deal.');
    if (K.now() > d.dueDate) fail('The due date has passed. Ask the business to extend it.');
    if (!(days >= 1 && days <= BR.extMaxD)) fail('Ask for 1 to 7 days.');
    d.extension = { status: 'requested', days: days, at: K.now() };
    ev(d.offerId, d.id, creatorId, 'creator', 'extension_requested', days + ' more day(s)');
    notify(d.businessId, K.displayName(creatorId) + ' asked for ' + days + ' more day(s). Answer within 48h.', dealLink(d), true);
  };
  K.answerExtension = function (bizId, dealId, yes) {
    const d = dealParty(bizId, dealId);
    if (d.businessId !== bizId || d.extension.status !== 'requested') fail('Nothing to answer.');
    if (yes) { const old = d.dueDate; d.dueDate = endOfDay(d.dueDate + d.extension.days * D); d.extension.status = 'approved'; d.lateNotified = false; ev(d.offerId, d.id, bizId, 'business', 'extension_approved', '', { from: old, to: d.dueDate }); }
    else { d.extension.status = 'declined'; ev(d.offerId, d.id, bizId, 'business', 'extension_declined'); }
    notify(d.creatorId, 'Your request for more time was ' + (yes ? 'approved.' : 'declined.'), dealLink(d), true);
  };
  K.extendDue = function (bizId, dealId, days) {
    const d = dealParty(bizId, dealId); days = parseInt(days, 10);
    if (d.businessId !== bizId) fail('Only the business can extend the due date.');
    if (d.status !== 'in_progress' && d.status !== 'awaiting_start') fail('The due date can be extended only before delivery.');
    if (d.bizExtCount >= BR.bizExtMax) fail('You have already extended this deal 3 times.');
    if (!(days >= 1 && days <= BR.bizExtMaxD)) fail('Extend by 1 to 14 days.');
    const old = d.dueDate; d.dueDate = endOfDay(Math.max(d.dueDate, K.now()) + days * D); d.bizExtCount += 1; d.lateNotified = false;
    ev(d.offerId, d.id, bizId, 'business', 'due_date_extended', days + ' day(s)', { from: old, to: d.dueDate });
    notify(d.creatorId, K.displayName(bizId) + ' extended the due date by ' + days + ' day(s).', dealLink(d), true);
  };

  function voidOpenPayments(d) {
    db.payments.forEach(function (p) { if (p.dealId === d.id && p.status === 'due' && p.kind !== 'settlement') { p.status = 'void'; ev(d.offerId, d.id, null, 'system', 'payment_voided', KIND[p.kind] + ' ' + money(p.amount)); } });
  }
  // Ends a deal early. Held money is split (toCreator, rest to the business). If the creator is at fault and
  // already has the product, Kolabo asks the creator for its agreed value.
  function cancel(d, by_, reason, fault, toCreator, actorId) {
    const o = K.offer(d.offerId);
    voidOpenPayments(d);
    d.status = 'cancelled'; d.cancelledAt = K.now(); d.cancelledBy = by_; d.cancelReason = reason; d.fault = fault; d.stageAt = K.now();
    if (d.startedAt && !d.endedAt) d.endedAt = K.now();
    if (d.extension.status === 'requested') d.extension.status = 'declined';
    if (d.cancelProposal.status === 'proposed') d.cancelProposal.status = 'declined';
    ev(o.id, d.id, actorId || null, by_ === 'system' ? 'system' : by_ === 'admin' ? 'admin' : by_, 'deal_cancelled', CANCEL_REASONS[reason] + (fault !== 'none' ? ' · fault: ' + fault : ''));
    [d.businessId, d.creatorId].forEach(function (u) { notify(u, 'Deal cancelled: ' + CANCEL_REASONS[reason] + '.', dealLink(d), true); });
    settleHeld(d, toCreator || 0);
    if (fault === 'creator' && productGiven(d) && o.barterValue > 0) {
      db.payments.push(newPayment(d, 'value', d.creatorId, d.businessId, o.barterValue, K.now() + BR.valueD * D));
      ev(o.id, d.id, null, 'system', 'product_value_asked', money(o.barterValue) + ' for: ' + o.barterDesc);
      notify(d.creatorId, 'You have the product but the deal was not finished. Pay its agreed value of ' + money(o.barterValue) + ' within 7 days, or return it.', dealLink(d), true);
      notify(d.businessId, 'Kolabo asked ' + K.displayName(d.creatorId) + ' to pay ' + money(o.barterValue) + ' for the product, or return it, within 7 days.', dealLink(d), true);
    }
  }
  K.productReturned = function (bizId, dealId) {
    const d = dealParty(bizId, dealId), p = curPay(dealId, 'value');
    if (d.businessId !== bizId) fail('Only the business can confirm this.');
    if (!p || p.status !== 'due' || d.status !== 'cancelled') fail('There is no product to return on this deal.');
    p.status = 'void'; p.settledAt = K.now();
    ev(d.offerId, d.id, bizId, 'business', 'product_returned', 'Nothing more is owed for the product');
    notify(d.creatorId, K.displayName(bizId) + ' confirmed the product came back. You owe nothing for it.', dealLink(d), true);
  };
  K.cancelOutcome = function (uid, dealId) { // what would happen: used by the screen before confirming
    const d = dealParty(uid, dealId), role = roleIn(d, uid), held = K.held(d.id), o = K.offer(d.offerId), given = productGiven(d);
    const back = held ? ' Kolabo refunds the full ' + money(held) + ' to the business.' : '';
    const value = given ? ' ' + (role === 'creator' ? 'You have' : 'The creator has') + ' 7 days to pay the product value of ' + money(o.barterValue) + ' or return the product.' : '';
    if (['awaiting_start', 'in_progress'].indexOf(d.status) < 0) return { allowed: false, text: 'After delivery a deal cannot be cancelled by one side. ' + (role === 'business' ? 'Approve, ask for a fix, ask for a refund, or report a problem.' : 'You can offer a refund below, or report a problem.') };
    if (role === 'business') {
      if (d.status === 'in_progress' && K.now() >= d.dueDate + BR.lateCancelH * H) return { allowed: true, reason: 'not_delivered', fault: 'creator', text: 'The post is more than 48h late, so you can cancel for non-delivery.' + back + value };
      if (d.status === 'in_progress' && held) return { allowed: false, text: 'Work has started, so you cannot cancel on your own. Ask for a refund below. If the creator says no or does not answer, report a problem and Kolabo decides.' };
      if (d.status === 'in_progress' || held || given) return { allowed: true, reason: 'changed_mind', fault: 'business', text: 'The deal is cancelled.' + back + (given ? ' The creator keeps the product.' : '') + ' This counts as a deal cancelled by you.' };
      return { allowed: true, reason: 'changed_mind', fault: 'none', text: 'The deal is cancelled. Nothing has been paid, so nothing is owed.' };
    }
    if (held || given || d.status === 'in_progress') return { allowed: true, reason: 'cannot_meet_deadline', fault: 'creator', text: 'The deal is cancelled.' + back + value + ' This counts as a deal cancelled by you.' };
    return { allowed: true, reason: 'changed_mind', fault: 'none', text: 'The deal is cancelled. Nothing has been paid, so nothing is owed.' };
  };
  K.cancelDeal = function (uid, dealId) {
    const d = dealParty(uid, dealId), out = K.cancelOutcome(uid, dealId);
    if (!out.allowed) fail(out.text);
    cancel(d, roleIn(d, uid), out.reason, out.fault, 0, uid);
  };
  // Refund request (business) or refund offer (creator). If the other side agrees, the deal ends with no fault.
  K.proposeCancel = function (uid, dealId, refund, note) {
    const d = dealParty(uid, dealId), role = roleIn(d, uid), held = K.held(d.id), key = role === 'business' ? 'refundAsksBusiness' : 'refundAsksCreator';
    refund = parseInt(refund, 10) || 0;
    if (!K.isLive(d)) fail('This deal has ended or is with Kolabo. Report a problem instead.');
    if (d.cancelProposal.status === 'proposed') fail('A refund request is already waiting for an answer.');
    if (d[key] >= BR.refundAskMax) fail('You have already asked ' + BR.refundAskMax + ' times on this deal. Report a problem and Kolabo will decide.');
    if (refund < 0 || refund > held) fail('The refund must be between ' + money(0) + ' and ' + money(held) + '.');
    if (!note || note.trim().length < 10) fail('Write the reason in at least 10 characters.');
    d[key] += 1;
    d.cancelProposal = { status: 'proposed', by: role, refund: refund, note: note.trim().slice(0, 500), at: K.now(), answeredAt: null };
    ev(d.offerId, d.id, uid, role, 'refund_requested', 'Refund ' + money(refund) + ' · ' + d.cancelProposal.note);
    notify(other(d, uid), K.displayName(uid) + (role === 'business' ? ' asks for a refund of ' : ' offers to cancel with a refund of ') + money(refund) + '. Answer within 48h.', dealLink(d), true);
  };
  K.answerCancelProposal = function (uid, dealId, yes) {
    const d = dealParty(uid, dealId), p = d.cancelProposal;
    if (p.status !== 'proposed' || p.by === roleIn(d, uid) || !K.isLive(d)) fail('Nothing to answer.');
    if (!yes) { declineProposal(d, uid, ''); return; }
    p.status = 'accepted'; p.answeredAt = K.now();
    ev(d.offerId, d.id, uid, roleIn(d, uid), 'refund_accepted', money(p.refund));
    cancel(d, 'both', 'by_agreement', 'none', K.held(d.id) - Math.min(p.refund, K.held(d.id)), uid);
  };
  function declineProposal(d, uid, note) {
    const p = d.cancelProposal, asker = p.by === 'business' ? d.businessId : d.creatorId;
    p.status = 'declined'; p.answeredAt = K.now();
    ev(d.offerId, d.id, uid, uid ? roleIn(d, uid) : 'system', 'refund_declined', note);
    notify(asker, (uid ? 'Your refund request was declined.' : 'Your refund request was not answered in 48h.') + ' The deal continues. If you do not agree, report a problem and Kolabo will decide.', dealLink(d), true);
  }

  // ---------- disputes ----------
  K.disputeReasonsFor = function (uid, dealId) {
    const d = K.deal(dealId); if (!d || (d.businessId !== uid && d.creatorId !== uid)) return [];
    if (K.openDispute(dealId)) return [];
    const role = roleIn(d, uid), s = d.status, out = [], now = K.now(), o = K.offer(d.offerId), h = K.handover(d.id);
    const value = curPay(d.id, 'value'), valueDue = !!value && value.status === 'due';
    const recent = (s === 'completed' && now <= d.completedAt + BR.disputeAfterDoneD * D) || (s === 'cancelled' && now <= d.cancelledAt + BR.disputeAfterDoneD * D);
    const active = LIVE.indexOf(s) >= 0;
    if (role === 'creator') {
      if (s === 'fix_requested') out.push('unfair_fix_request');
      if (['in_progress', 'delivered', 'fix_requested'].indexOf(s) >= 0) out.push('asked_for_extra_work');
      if (h && (active || (s === 'completed' && recent))) { out.push('product_not_received'); out.push('product_not_as_described'); }
      if (s === 'cancelled' && valueDue) out.push('value_not_owed');
    } else {
      if (s === 'in_progress' && now > d.dueDate) out.push('not_delivered');
      if (s === 'delivered' || s === 'fix_requested' || (s === 'completed' && recent)) out.push('not_as_agreed');
      if (active && d.cancelProposal.by === 'business' && d.cancelProposal.status === 'declined') out.push('refund_refused');
      if (s === 'completed' && d.firstDeliveredAt && now <= d.firstDeliveredAt + o.keepLive * D) out.push('post_removed_early');
      if (s === 'cancelled' && h && h.status !== 'not_received' && (valueDue || recent) && !(value && value.status === 'paid')) out.push('product_kept');
    }
    if (active || recent) out.push('other');
    return out;
  };
  function startDispute(d, reason, claimant, respondent, statement, system) {
    const ds = { id: nid('ds'), dealId: d.id, openedBy: system ? null : claimant, bySystem: !!system, claimantId: claimant, respondentId: respondent, reason: reason, statement: statement, responseStatement: '', responseDueAt: K.now() + BR.disputeAnswerH * H, respondedAt: null, status: 'awaiting_response', decisionTargetAt: null, finding: '', dealOutcome: '', newDueDate: null, fault: 'none', heldToCreator: 0, heldToBusiness: 0, amountOwed: 0, owedBy: null, complyBy: null, decisionNote: '', compliance: 'not_required', decidedBy: null, decidedAt: null, markCleared: false, createdAt: K.now() };
    db.disputes.push(ds);
    d.statusBeforeDispute = d.status; d.status = 'disputed';
    ev(d.offerId, d.id, system ? null : claimant, system ? 'system' : roleIn(d, claimant), 'dispute_opened', DISPUTE_REASONS[reason]);
    notify(respondent, (system ? 'Kolabo opened' : K.displayName(claimant) + ' opened') + ' a dispute: ' + DISPUTE_REASONS[reason] + '. Answer within 72h.', dealLink(d), true);
    if (system) notify(claimant, 'Kolabo opened a dispute for you: ' + DISPUTE_REASONS[reason] + '.', dealLink(d), true);
    notifyAdmins('New dispute: ' + DISPUTE_REASONS[reason] + ' (' + K.displayName(d.businessId) + ' and ' + K.displayName(d.creatorId) + ')', '#/admin/dispute/' + ds.id);
    return ds;
  }
  function systemDispute(d, reason, claimant, respondent, statement) { if (K.openDispute(d.id)) return null; return startDispute(d, reason, claimant, respondent, statement, true); }
  K.openDisputeBy = function (uid, dealId, reason, statement, files) {
    const d = dealParty(uid, dealId);
    if (K.disputeReasonsFor(uid, dealId).indexOf(reason) < 0) fail('Choose a reason.');
    if (!statement || statement.trim().length < 10) fail('Describe the problem in at least 10 characters.');
    if (statement.length > 1000) fail('Your statement can be up to 1,000 characters.');
    const ds = startDispute(d, reason, uid, other(d, uid), statement.trim(), false);
    for (let i = 0; i < Math.min(5, files || 0); i += 1) db.evidence.push({ id: nid('evd'), disputeId: ds.id, by: uid, note: 'Evidence file ' + (i + 1) + ' (simulated)', at: K.now() });
    return ds;
  };
  K.answerDispute = function (uid, disputeId, statement, files) {
    const ds = by(db.disputes, disputeId); if (!ds || ds.respondentId !== uid) fail('Dispute not found.');
    if (ds.status !== 'awaiting_response') fail('This dispute is already with Kolabo.');
    if (!statement || statement.trim().length < 10) fail('Write your side in at least 10 characters.');
    const d = K.deal(ds.dealId);
    ds.responseStatement = statement.trim().slice(0, 1000); ds.respondedAt = K.now(); ds.status = 'under_review'; ds.decisionTargetAt = K.now() + BR.disputeAnswerH * H;
    for (let i = 0; i < Math.min(5, files || 0); i += 1) db.evidence.push({ id: nid('evd'), disputeId: ds.id, by: uid, note: 'Evidence file ' + (i + 1) + ' (simulated)', at: K.now() });
    ev(d.offerId, d.id, uid, roleIn(d, uid), 'dispute_answered');
    notify(ds.claimantId, K.displayName(uid) + ' answered the dispute. Kolabo will decide.', dealLink(d), false);
    notifyAdmins('Dispute ready to decide: ' + DISPUTE_REASONS[ds.reason], '#/admin/dispute/' + ds.id);
  };
  function resume(d, newDue) {
    d.status = d.statusBeforeDispute === 'disputed' || !d.statusBeforeDispute ? 'in_progress' : d.statusBeforeDispute;
    d.stageAt = K.now();
    if (newDue) { d.dueDate = endOfDay(newDue); d.lateNotified = false; }
    db.payments.forEach(function (p) { if (p.dealId === d.id && p.status === 'due' && p.kind !== 'settlement') p.dueAt = K.now() + (p.kind === 'value' ? BR.valueD * D : BR.startH * H); });
  }
  K.withdrawDispute = function (uid, disputeId) {
    const ds = by(db.disputes, disputeId); if (!ds || ds.claimantId !== uid || ds.bySystem) fail('Only the person who opened a dispute can withdraw it.');
    if (ds.status !== 'awaiting_response' && ds.status !== 'under_review') fail('This dispute has already been decided.');
    const d = K.deal(ds.dealId);
    ds.status = 'withdrawn'; resume(d, null);
    ev(d.offerId, d.id, uid, roleIn(d, uid), 'dispute_withdrawn');
    notify(ds.respondentId, K.displayName(uid) + ' withdrew the dispute. The deal continues.', dealLink(d), true);
  };
  K.decideDispute = function (adminId, disputeId, o) {
    needAdmin(adminId, o.note, BR.decisionNoteMin);
    const ds = by(db.disputes, disputeId); if (!ds || (ds.status !== 'awaiting_response' && ds.status !== 'under_review')) fail('This dispute has already been decided.');
    const d = K.deal(ds.dealId);
    if (adminId === d.businessId || adminId === d.creatorId) fail('You cannot decide a dispute you are part of.');
    if (['upheld', 'partly_upheld', 'rejected', 'no_fault'].indexOf(o.finding) < 0) fail('Choose a finding.');
    if (['complete', 'cancel', 'resume'].indexOf(o.outcome) < 0) fail('Choose what happens to the deal.');
    const amount = parseInt(o.amount, 10) || 0, held = K.held(d.id);
    if (amount < 0 || amount > BR.cashMax) fail('Enter an amount from ' + money(0) + ' to ' + money(BR.cashMax) + '.');
    const toCreator = o.toCreator === undefined || o.toCreator === null || o.toCreator === '' ? (o.outcome === 'complete' ? held : 0) : parseInt(o.toCreator, 10);
    if (o.outcome !== 'resume' && !(toCreator >= 0 && toCreator <= held)) fail('The creator can get between ' + money(0) + ' and the held ' + money(held) + '.');
    if (['none', 'business', 'creator'].indexOf(o.fault || 'none') < 0) fail('Choose who is at fault.');
    if (amount > 0 && o.owedBy !== d.businessId && o.owedBy !== d.creatorId) fail('Choose who owes.');
    if (o.outcome === 'resume' && ['completed', 'cancelled'].indexOf(d.statusBeforeDispute) >= 0) fail('This deal had already ended. Choose "complete" or "cancel".');
    ds.status = 'decided'; ds.finding = o.finding; ds.dealOutcome = o.outcome; ds.decisionNote = o.note.trim(); ds.decidedBy = adminId; ds.decidedAt = K.now(); ds.fault = o.fault || 'none';
    ev(d.offerId, d.id, adminId, 'admin', 'dispute_decided', ds.decisionNote);
    if (o.outcome === 'resume') resume(d, o.newDueDate || (d.statusBeforeDispute === 'in_progress' && K.now() > d.dueDate - D ? K.now() + 3 * D : null));
    else {
      voidOpenPayments(d); ds.heldToCreator = toCreator; ds.heldToBusiness = held - toCreator; settleHeld(d, toCreator);
      if (o.outcome === 'complete') { d.status = 'completed'; if (!d.completedAt) d.completedAt = K.now(); if (!d.endedAt) d.endedAt = K.now(); d.stageAt = K.now(); if (!d.approvalType) d.approvalType = 'admin'; ev(d.offerId, d.id, null, 'system', 'deal_completed', 'By Kolabo decision'); }
      else { if (d.statusBeforeDispute !== 'cancelled') { d.cancelledAt = K.now(); d.cancelledBy = 'admin'; d.cancelReason = 'dispute_decision'; d.fault = ds.fault; } d.status = 'cancelled'; d.stageAt = K.now(); if (d.startedAt && !d.endedAt) d.endedAt = K.now(); ev(d.offerId, d.id, null, 'system', 'deal_cancelled', 'By Kolabo decision'); }
    }
    if (amount > 0) {
      ds.amountOwed = amount; ds.owedBy = o.owedBy; ds.complyBy = K.now() + BR.complyD * D; ds.compliance = 'pending';
      db.payments.push(newPayment(d, 'settlement', o.owedBy, other(d, o.owedBy), amount, ds.complyBy, { disputeId: ds.id }));
      ev(d.offerId, d.id, null, 'system', 'payment_due', 'Decision payment ' + money(amount) + ' owed by ' + K.displayName(o.owedBy));
    }
    logAdmin(adminId, 'dispute_decided', 'dispute', ds.id, ds.decisionNote, { status: 'under_review' }, { finding: o.finding, outcome: o.outcome, heldToCreator: o.outcome === 'resume' ? null : toCreator, amount: amount, owedBy: amount ? o.owedBy : null });
    [d.businessId, d.creatorId].forEach(function (u) { notify(u, 'Kolabo decided the dispute.' + (amount > 0 ? ' ' + (u === o.owedBy ? 'You owe ' : K.displayName(o.owedBy) + ' owes ') + money(amount) + ', to be paid within 7 days.' : ''), dealLink(d), true); });
    return ds;
  };
  K.clearMark = function (adminId, disputeId, reason) {
    needAdmin(adminId, reason);
    const ds = by(db.disputes, disputeId); if (!ds || ds.compliance !== 'not_complied') fail('There is no mark to clear.');
    ds.compliance = 'complied_late'; ds.markCleared = true;
    logAdmin(adminId, 'dispute_mark_cleared', 'dispute', ds.id, reason, { compliance: 'not_complied' }, { compliance: 'complied_late' });
    notify(ds.owedBy, 'Kolabo recorded that you have settled the decision. You can send and accept offers again.', '#/home', true);
  };

  // ---------- reviews ----------
  K.canReview = function (uid, dealId) {
    const d = K.deal(dealId); if (!d || (d.businessId !== uid && d.creatorId !== uid)) return false;
    if (!d.startedAt || !d.endedAt || ['completed', 'cancelled'].indexOf(d.status) < 0) return false;
    if (K.now() > d.endedAt + BR.reviewD * D) return false;
    return !db.reviews.some(function (r) { return r.dealId === dealId && r.authorId === uid; });
  };
  K.submitReview = function (uid, dealId, stars, text) {
    if (!K.canReview(uid, dealId)) fail('The time for reviewing this deal has passed, or you have already reviewed it.');
    stars = parseInt(stars, 10); if (!(stars >= 1 && stars <= 5)) fail('Choose 1 to 5 stars.');
    if (text && text.length > 500) fail('Your review can be up to 500 characters.');
    const d = K.deal(dealId);
    const r = { id: nid('rv'), dealId: dealId, authorId: uid, subjectId: other(d, uid), stars: stars, text: (text || '').trim(), status: 'submitted', submittedAt: K.now(), publishedAt: null, replyText: '', replyAt: null, hiddenReason: '', hiddenBy: null, hiddenAt: null };
    db.reviews.push(r);
    ev(d.offerId, d.id, uid, roleIn(d, uid), 'review_submitted');
    const both = db.reviews.filter(function (x) { return x.dealId === dealId; });
    if (both.length === 2) publishReviews(d);
    return r;
  };
  function publishReviews(d) {
    let n = 0;
    db.reviews.forEach(function (r) { if (r.dealId === d.id && r.status === 'submitted') { r.status = 'published'; r.publishedAt = K.now(); n += 1; notify(r.subjectId, K.displayName(r.authorId) + ' reviewed your deal.', dealLink(d), false); } });
    if (n) ev(d.offerId, d.id, null, 'system', 'reviews_published');
  }
  K.replyReview = function (uid, reviewId, text) {
    const r = by(db.reviews, reviewId); if (!r || r.subjectId !== uid) fail('Review not found.');
    if (r.status !== 'published') fail('You can reply once the review is published.');
    if (r.replyText) fail('You have already replied.');
    if (!text || !text.trim() || text.length > 500) fail('Write a reply of up to 500 characters.');
    r.replyText = text.trim(); r.replyAt = K.now();
    notify(r.authorId, K.displayName(uid) + ' replied to your review.', '#/deal/' + r.dealId, false);
  };
  K.hideReview = function (adminId, reviewId, reasonCode, reason) {
    needAdmin(adminId, reason);
    const r = by(db.reviews, reviewId); if (!r || r.status !== 'published') fail('Only a published review can be hidden.');
    if (!HIDE_REASONS[reasonCode]) fail('Choose one of the allowed reasons.');
    const d = K.deal(r.dealId); if (adminId === d.businessId || adminId === d.creatorId) fail('You cannot act on a review you are part of.');
    r.status = 'hidden'; r.hiddenReason = reasonCode; r.hiddenBy = adminId; r.hiddenAt = K.now();
    logAdmin(adminId, 'review_hidden', 'review', r.id, reason, { status: 'published' }, { status: 'hidden', hiddenReason: reasonCode });
    [r.authorId, r.subjectId].forEach(function (u) { notify(u, 'A review was hidden by Kolabo: ' + HIDE_REASONS[reasonCode] + '.', '#/deal/' + r.dealId, true); });
  };
  K.unhideReview = function (adminId, reviewId, reason) {
    needAdmin(adminId, reason);
    const r = by(db.reviews, reviewId); if (!r || r.status !== 'hidden') fail('This review is not hidden.');
    r.status = 'published';
    logAdmin(adminId, 'review_unhidden', 'review', r.id, reason, { status: 'hidden' }, { status: 'published' });
  };

  // ---------- abuse reports and blocking ----------
  K.reportAbuse = function (uid, targetType, targetId, reason, note) {
    needUser(uid);
    if (!REPORT_REASONS[reason]) fail('Choose a reason.');
    const r = { id: nid('ar'), reporterId: uid, targetType: targetType, targetId: targetId, reason: reason, note: (note || '').slice(0, 500), status: 'open', handledBy: null, handledAt: null, resolutionNote: '', at: K.now() };
    db.reports.push(r);
    notify(uid, 'We received your report. Kolabo will look at it.', '', false);
    notifyAdmins('New abuse report: ' + REPORT_REASONS[reason], '#/admin/reports');
    return r;
  };
  K.handleReport = function (adminId, reportId, action, note) {
    needAdmin(adminId, note);
    const r = by(db.reports, reportId); if (!r || r.status !== 'open') fail('This report has already been handled.');
    r.status = action === 'actioned' ? 'actioned' : 'dismissed'; r.handledBy = adminId; r.handledAt = K.now(); r.resolutionNote = note;
    logAdmin(adminId, 'abuse_report_' + r.status, 'abuse_report', r.id, note, { status: 'open' }, { status: r.status });
    notify(r.reporterId, 'Your report was reviewed: ' + (r.status === 'actioned' ? 'Kolabo took action.' : 'no action was needed.'), '', false);
  };
  K.block = function (uid, otherId) {
    needUser(uid);
    if (!db.blocks.some(function (b) { return b.blockerId === uid && b.blockedId === otherId; })) db.blocks.push({ id: nid('bl'), blockerId: uid, blockedId: otherId, at: K.now() });
    db.offers.forEach(function (o) { if ((o.status === 'sent' || o.status === 'changes_requested') && ((o.businessId === otherId && o.creatorId === uid) || (o.businessId === uid && o.creatorId === otherId))) { o.status = o.creatorId === uid ? 'declined' : 'withdrawn'; o.respondedAt = K.now(); o.declineReason = o.creatorId === uid ? 'not_comfortable' : ''; ev(o.id, null, uid, K.user(uid).role, o.status === 'declined' ? 'offer_declined' : 'offer_withdrawn', 'Blocked'); } });
  };

  // ---------- admin actions on users and deals ----------
  K.setUserStatus = function (adminId, uid, status, reason) {
    const admin = needAdmin(adminId, reason);
    const u = K.user(uid); if (!u) fail('User not found.');
    if (u.role === 'admin' && admin.adminLevel !== 'super_admin') fail('Only a super admin can change an admin account.');
    if (u.id === adminId) fail('You cannot change your own account.');
    if (['active', 'suspended', 'removed'].indexOf(status) < 0) fail('Unknown status.');
    if (status === 'removed') { const open = db.deals.filter(function (d) { return (d.businessId === uid || d.creatorId === uid) && ['completed', 'cancelled'].indexOf(d.status) < 0; }).length; if (open) fail('This user has ' + open + ' open deal(s). End them first, so that held money goes to the right person.'); }
    const before = u.status; u.status = status; u.statusReason = status === 'active' ? '' : reason;
    logAdmin(adminId, status === 'active' ? 'user_reinstated' : status === 'suspended' ? 'user_suspended' : 'user_removed', 'user', uid, reason, { status: before }, { status: status });
    if (status === 'removed') {
      db.offers.forEach(function (o) { if ((o.status === 'sent' || o.status === 'changes_requested') && (o.businessId === uid || o.creatorId === uid)) { o.status = o.businessId === uid ? 'withdrawn' : 'declined'; ev(o.id, null, null, 'system', o.status === 'withdrawn' ? 'offer_withdrawn' : 'offer_declined', 'User removed'); } });
    }
    notify(uid, status === 'active' ? 'Your account is active again.' : 'Your account was ' + status + ' by Kolabo: ' + reason, '#/home', true);
    if (u.role === 'creator') K.refreshListing(uid);
  };
  K.adminExtend = function (adminId, dealId, days, reason) {
    needAdmin(adminId, reason); const d = K.deal(dealId); days = parseInt(days, 10);
    if (adminId === d.businessId || adminId === d.creatorId) fail('You cannot act on a deal you are part of.');
    if (!(days >= 1 && days <= 30)) fail('Extend by 1 to 30 days.');
    if (['awaiting_start', 'in_progress'].indexOf(d.status) < 0) fail('The due date can be extended only before delivery.');
    const old = d.dueDate; d.dueDate = endOfDay(Math.max(d.dueDate, K.now()) + days * D); d.lateNotified = false;
    ev(d.offerId, d.id, adminId, 'admin', 'admin_override', 'Due date extended by ' + days + ' day(s): ' + reason, { from: old, to: d.dueDate });
    logAdmin(adminId, 'deal_due_date_extended', 'deal', d.id, reason, { dueDate: old }, { dueDate: d.dueDate });
    [d.businessId, d.creatorId].forEach(function (u) { notify(u, 'Kolabo extended the due date by ' + days + ' day(s).', dealLink(d), true); });
  };
  K.adminCancel = function (adminId, dealId, fault, reason, toCreator) {
    needAdmin(adminId, reason); const d = K.deal(dealId);
    if (adminId === d.businessId || adminId === d.creatorId) fail('You cannot act on a deal you are part of.');
    if (['completed', 'cancelled'].indexOf(d.status) >= 0) fail('This deal has already ended.');
    if (['none', 'business', 'creator'].indexOf(fault) < 0) fail('Choose who is at fault.');
    const before = d.status, held = K.held(d.id); toCreator = parseInt(toCreator, 10) || 0;
    if (toCreator < 0 || toCreator > held) fail('The creator can get between ' + money(0) + ' and the held ' + money(held) + '.');
    if (K.openDispute(d.id)) fail('This deal has an open dispute. Decide the dispute instead.');
    cancel(d, 'admin', 'admin_decision', fault, toCreator, adminId);
    ev(d.offerId, d.id, adminId, 'admin', 'admin_override', 'Cancelled: ' + reason);
    logAdmin(adminId, 'deal_cancelled', 'deal', d.id, reason, { status: before }, { status: 'cancelled', fault: fault, toCreator: toCreator, refunded: held - toCreator });
  };
  K.adminComplete = function (adminId, dealId, reason) {
    needAdmin(adminId, reason); const d = K.deal(dealId);
    if (adminId === d.businessId || adminId === d.creatorId) fail('You cannot act on a deal you are part of.');
    if (d.status !== 'delivered' && d.status !== 'fix_requested') fail('A deal can be marked completed only after delivery.');
    const before = d.status;
    approve(d, 'admin', adminId);
    ev(d.offerId, d.id, adminId, 'admin', 'admin_override', 'Marked completed: ' + reason);
    logAdmin(adminId, 'deal_marked_completed', 'deal', d.id, reason, { status: before }, { status: d.status });
  };

  // A waiting refund request stops the auto-approval, so held money is never released while it is being discussed.
  K.autoApproveAt = function (d) {
    const p = d.cancelProposal, normal = d.stageAt + BR.reviewH * H;
    if (p.by === 'business' && p.status === 'proposed') return Math.max(normal, p.at + (BR.cancelProposalH + BR.refundGraceH) * H);
    if (p.by === 'business' && p.answeredAt) return Math.max(normal, p.answeredAt + BR.refundGraceH * H);
    return normal;
  };

  // ---------- the deadline job ----------
  K.sweep = function () {
    let guard = 0, changed = true;
    while (changed && guard < 50) { changed = sweepOnce(); guard += 1; }
  };
  function sweepOnce() {
    const now = K.now(); let ch = false;
    db.offers.forEach(function (o) {
      if ((o.status === 'sent' || o.status === 'changes_requested') && now >= o.expiresAt) {
        o.status = 'expired'; ch = true; ev(o.id, null, null, 'system', 'offer_expired');
        notify(o.businessId, 'Your offer to ' + K.displayName(o.creatorId) + ' expired without an answer.', '#/offer/' + o.id, false);
        notify(o.creatorId, 'An offer from ' + K.displayName(o.businessId) + ' expired.', '#/offer/' + o.id, false);
      }
    });
    db.handovers.forEach(function (h) {
      const d = K.deal(h.dealId); if (!K.isLive(d)) return;
      if (h.status === 'sent' && now >= h.sentAt + BR.handoverD * D) { h.status = 'auto_received'; h.respondedAt = now; ch = true; ev(d.offerId, d.id, null, 'system', 'handover_auto_received'); checkStart(d); }
      else if (h.status === 'not_received' && !h.resendHandled && now >= h.respondedAt + BR.resendH * H) { h.resendHandled = true; ch = true; systemDispute(d, 'product_not_received', d.creatorId, d.businessId, 'The business did not send the product again within 48h.'); }
    });
    db.deals.forEach(function (d) {
      const o = K.offer(d.offerId);
      if (d.status === 'awaiting_start' && now >= d.stageAt + BR.startH * H) {
        const p = curPay(d.id, 'deal'), h = K.handover(d.id);
        const notRecorded = (p && p.status === 'due') || (h && h.method === 'courier' && h.status === 'pending');
        if (notRecorded) { cancel(d, 'system', 'not_started', 'business', 0); ch = true; }
      }
      if (d.status === 'in_progress') {
        if (d.extension.status === 'requested' && now >= d.extension.at + BR.extAnswerH * H) { d.extension.status = 'declined'; ch = true; ev(o.id, d.id, null, 'system', 'extension_declined', 'No answer in 48h'); notify(d.creatorId, 'Your request for more time was not answered, so the due date stands.', dealLink(d), true); }
        if (now > d.dueDate && !d.lateNotified) { d.lateNotified = true; ch = true; ev(o.id, d.id, null, 'system', 'marked_late'); [d.businessId, d.creatorId].forEach(function (u) { notify(u, 'The post is late. It was due ' + new Date(d.dueDate).toDateString() + '.', dealLink(d), true); }); }
        if (now >= d.dueDate + BR.autoCancelD * D) { cancel(d, 'system', 'not_delivered', 'creator', 0); ch = true; }
      }
      if (d.cancelProposal.status === 'proposed' && now >= d.cancelProposal.at + BR.cancelProposalH * H) { if (K.isLive(d)) { declineProposal(d, null, 'No answer in 48h'); ch = true; } }
      if (d.status === 'delivered' && now >= K.autoApproveAt(d)) { approve(d, 'auto'); ch = true; }
      if (d.status === 'fix_requested' && now >= d.stageAt + BR.fixH * H) { d.status = 'delivered'; d.fixNotMade = true; d.stageAt = now; ch = true; ev(o.id, d.id, null, 'system', 'fix_not_made'); notify(d.businessId, 'The creator did not make the fix. Approve the post or report a problem within 72h.', dealLink(d), true); }
      if (d.status === 'cancelled') { const p = curPay(d.id, 'value'); if (p && p.status === 'due' && now >= p.dueAt && systemDispute(d, 'product_kept', d.businessId, d.creatorId, 'The product value of ' + money(p.amount) + ' was not paid within 7 days and the product was not returned.')) ch = true; }
      if (d.endedAt && !d.reviewsClosed && ['completed', 'cancelled'].indexOf(d.status) >= 0 && now >= d.endedAt + BR.reviewD * D) { d.reviewsClosed = true; publishReviews(d); ch = true; }
    });
    db.disputes.forEach(function (ds) {
      const d = K.deal(ds.dealId);
      if (ds.status === 'awaiting_response' && now >= ds.responseDueAt) { ds.status = 'under_review'; ds.decisionTargetAt = now + BR.disputeAnswerH * H; ch = true; notifyAdmins('Dispute ready to decide (no answer from the other side): ' + DISPUTE_REASONS[ds.reason], '#/admin/dispute/' + ds.id); }
      if (ds.status === 'decided' && ds.compliance === 'pending' && now >= ds.complyBy) {
        const p = db.payments.filter(function (x) { return x.disputeId === ds.id; }).pop();
        if (!p || p.status === 'due') {
          ds.compliance = 'not_complied'; ch = true; ev(d.offerId, d.id, null, 'system', 'decision_not_complied');
          notify(ds.owedBy, 'You did not pay ' + money(ds.amountOwed) + ' decided by Kolabo. This now shows on your profile, and you cannot send or accept offers until it is settled.', dealLink(d), true);
        }
      }
    });
    db.accounts.forEach(function (a) { if (a.state === 'verified' && now >= a.checkExpiresAt) { a.state = 'expired'; ch = true; notify(a.creatorId, 'The check of your ' + PLATFORMS[a.platform].name + ' account is more than 90 days old. Ask for a recheck.', '#/accounts', true); } });
    db.businesses.forEach(function (b) { if (b.verification === 'verified' && b.verificationExpiresAt && now >= b.verificationExpiresAt) { b.verification = 'expired'; ch = true; notify(b.userId, 'Your business verification has expired. Verify again to keep the tick.', '#/profile', true); } });
    return ch;
  }
  K.advance = function (hours) { db.meta.now += hours * H; K.sweep(); };

  // ---------- what happens now (for the deal banner and "needs action" lists) ----------
  K.dealState = function (d) {
    const o = K.offer(d.offerId), now = K.now();
    const r = { turn: 'none', tone: 'wait', text: '', until: null, auto: '' };
    const pay = curPay(d.id, 'deal'), h = K.handover(d.id), prop = d.cancelProposal;
    function owes(p, text) { r.tone = 'wait'; r.turn = p.payerId === d.businessId ? 'business' : 'creator'; r.text = text; r.until = p.dueAt; return r; }
    if (prop.status === 'proposed' && K.isLive(d)) { r.also = prop.by === 'business' ? 'creator' : 'business'; r.alsoText = 'Answer the refund request of ' + money(prop.refund) + '.'; r.alsoUntil = prop.at + BR.cancelProposalH * H; }
    if (d.status === 'awaiting_start') {
      if (pay && pay.status === 'due') { r.turn = 'business'; r.text = 'Pay ' + money(pay.amount) + ' to Kolabo. Kolabo holds it until the post is approved.'; r.until = d.stageAt + BR.startH * H; r.auto = 'If this is not done in time, the deal is cancelled.'; return r; }
      if (h && h.method === 'courier') {
        if (h.status === 'pending') { r.turn = 'business'; r.text = 'Send the product by courier and record it.'; r.until = d.stageAt + BR.startH * H; r.auto = 'If this is not done in time, the deal is cancelled.'; return r; }
        if (h.status === 'sent') { r.turn = 'creator'; r.text = 'Confirm when the product arrives.'; r.until = h.sentAt + BR.handoverD * D; r.auto = 'With no answer it will be marked as received.'; return r; }
        if (h.status === 'not_received') { r.turn = 'business'; r.tone = 'bad'; r.text = 'The creator says the product did not arrive. Send it again.'; r.until = h.respondedAt + BR.resendH * H; return r; }
      }
      r.text = 'Getting started.'; return r;
    }
    if (d.status === 'in_progress') {
      r.turn = 'creator'; r.until = d.dueDate;
      if (now > d.dueDate) { r.tone = 'bad'; r.text = 'The post is late. It was due ' + new Date(d.dueDate).toDateString() + '.'; r.until = d.dueDate + BR.autoCancelD * D; r.auto = 'If nothing is delivered by then, the deal is cancelled for non-delivery.'; }
      else r.text = 'Publish the post' + (K.deliverables(o.id).length > 1 ? 's' : '') + ' and submit the link' + (K.deliverables(o.id).length > 1 ? 's' : '') + '.';
      if (d.extension.status === 'requested' && !r.also) { r.also = 'business'; r.alsoText = 'Answer the request for more time.'; r.alsoUntil = d.extension.at + BR.extAnswerH * H; }
      return r;
    }
    if (d.status === 'delivered') { r.turn = 'business'; r.text = 'Review the post: approve it' + (d.fixUsed ? '' : ' or ask for one fix') + '.'; r.until = K.autoApproveAt(d); r.auto = K.held(d.id) ? 'Approving releases the held ' + money(K.held(d.id)) + ' to the creator. With no answer it is approved automatically.' : 'With no answer it will be approved automatically.'; return r; }
    if (d.status === 'fix_requested') { r.turn = 'creator'; r.text = 'Make the fix and submit the post again.'; r.until = d.stageAt + BR.fixH * H; r.auto = 'If it is not resubmitted, the business decides on the first version.'; return r; }
    if (d.status === 'completed' || d.status === 'cancelled') {
      const st = db.payments.find(function (p) { return p.dealId === d.id && p.kind === 'settlement' && p.status === 'due'; }), v = curPay(d.id, 'value');
      if (st) return owes(st, 'Pay the decision payment of ' + money(st.amount) + ' through Kolabo.');
      if (v && v.status === 'due') return owes(v, 'Pay the product value of ' + money(v.amount) + ', or return the product.');
      if (d.status === 'completed') { r.tone = 'ok'; r.text = 'Deal completed.'; } else { r.tone = 'bad'; r.text = 'Deal cancelled: ' + CANCEL_REASONS[d.cancelReason] + '.'; }
      return r;
    }
    if (d.status === 'disputed') {
      const ds = K.openDispute(d.id); r.tone = 'bad';
      if (ds && ds.status === 'awaiting_response') { r.turn = ds.respondentId === d.businessId ? 'business' : 'creator'; r.text = 'Dispute: ' + DISPUTE_REASONS[ds.reason] + '. Waiting for the other side to answer.'; r.until = ds.responseDueAt; r.auto = 'After that Kolabo decides on the evidence given.'; }
      else { r.turn = 'admin'; r.text = 'Dispute: ' + (ds ? DISPUTE_REASONS[ds.reason] : '') + '. Kolabo is deciding.'; r.until = ds ? ds.decisionTargetAt : null; }
      return r;
    }
    return r;
  };
  K.needsAction = function (uid) {
    const u = K.user(uid); if (!u) return [];
    const out = [];
    db.deals.forEach(function (d) {
      if (d.businessId !== uid && d.creatorId !== uid) return;
      const role = roleIn(d, uid), st = K.dealState(d);
      if (st.also === role) out.push({ kind: 'deal', deal: d, text: st.alsoText, until: st.alsoUntil, tone: 'wait' });
      else if (st.turn === role) out.push({ kind: 'deal', deal: d, text: st.text, until: st.until, tone: st.tone });
      else if (K.canReview(uid, d.id)) out.push({ kind: 'deal', deal: d, text: 'Review ' + K.displayName(other(d, uid)) + '.', until: d.endedAt + BR.reviewD * D, tone: 'ok' });
    });
    db.offers.forEach(function (o) {
      if (u.role === 'creator' && o.creatorId === uid && o.status === 'sent') out.push({ kind: 'offer', offer: o, text: 'Answer the offer from ' + K.displayName(o.businessId) + '.', until: o.expiresAt, tone: 'wait' });
      if (u.role === 'business' && o.businessId === uid && o.status === 'changes_requested') out.push({ kind: 'offer', offer: o, text: K.displayName(o.creatorId) + ' asked for changes. Update your offer.', until: o.expiresAt, tone: 'wait' });
    });
    return out.sort(function (a, b) { return (a.until || Infinity) - (b.until || Infinity); });
  };

  // ---------- admin dashboard figures (PLAN 12.1) ----------
  function sumOut(kind, from) { return db.transfers.filter(function (t) { return t.kind === kind && t.at >= from; }).reduce(function (s, t) { return s + t.amount; }, 0); }
  K.dashboard = function (days) {
    const from = K.now() - days * D, inP = function (t) { return t && t >= from; };
    const listed = db.creators.filter(function (c) { return K.listing(c.userId).status === 'listed'; });
    const hired = listed.filter(function (c) { return db.offers.some(function (o) { return o.creatorId === c.userId && o.status === 'accepted' && inP(o.lockedAt); }); });
    const st = function (s) { return db.offers.filter(function (o) { return o.status === s && inP(s === 'accepted' ? o.lockedAt : (o.respondedAt || o.expiresAt || o.sentAt)); }).length; };
    const acc = st('accepted'), dec = st('declined'), exp = st('expired');
    const stages = {}; ['awaiting_start', 'in_progress', 'delivered', 'fix_requested', 'disputed'].forEach(function (s) { stages[s] = db.deals.filter(function (d) { return d.status === s; }).length; });
    const waiting = db.verifs.filter(function (v) { return v.status === 'submitted'; });
    const openDs = db.disputes.filter(function (d) { return d.status === 'awaiting_response' || d.status === 'under_review'; });
    const pubR = db.reviews.filter(function (r) { return r.status === 'published' && inP(r.publishedAt); });
    return {
      newCreators: db.users.filter(function (u) { return u.role === 'creator' && inP(u.createdAt); }).length,
      newBusinesses: db.users.filter(function (u) { return u.role === 'business' && inP(u.createdAt); }).length,
      listed: listed.length, hired: hired.length, notHired: listed.length - hired.length,
      verifWaiting: waiting.length, verifOldestH: waiting.length ? Math.round((K.now() - Math.min.apply(null, waiting.map(function (v) { return v.submittedAt; }))) / H) : 0,
      offersSent: db.offers.filter(function (o) { return inP(o.createdAt); }).length, accepted: acc, declined: dec, expired: exp, withdrawn: st('withdrawn'),
      acceptRate: acc + dec + exp ? Math.round(100 * acc / (acc + dec + exp)) : null,
      stages: stages,
      completed: db.deals.filter(function (d) { return d.status === 'completed' && inP(d.completedAt); }).length,
      cancelled: db.deals.filter(function (d) { return d.status === 'cancelled' && inP(d.cancelledAt); }).length,
      lateNow: db.deals.filter(function (d) { return d.status === 'in_progress' && K.now() > d.dueDate; }).length,
      heldNow: db.payments.filter(function (p) { return p.status === 'held'; }).reduce(function (s, p) { return s + p.amount; }, 0),
      released: sumOut('payout', from), refunded: sumOut('refund', from), passedOn: sumOut('pass_on', from),
      paymentsOverdue: db.payments.filter(function (p) { return p.status === 'due' && K.now() > p.dueAt; }).length,
      openDisputes: openDs.length, disputesOldestH: openDs.length ? Math.round((K.now() - Math.min.apply(null, openDs.map(function (d) { return d.createdAt; }))) / H) : 0,
      unpaidDecisions: db.disputes.filter(function (d) { return d.compliance === 'not_complied'; }).length,
      openReports: db.reports.filter(function (r) { return r.status === 'open'; }).length,
      reviewsPublished: pubR.length, reviewsHidden: db.reviews.filter(function (r) { return r.status === 'hidden'; }).length,
      avgStars: pubR.length ? Math.round(10 * pubR.reduce(function (s, r) { return s + r.stars; }, 0) / pubR.length) / 10 : null,
      overdueVerifs: waiting.filter(function (v) { return K.now() - v.submittedAt > 48 * H; }).length,
      overdueDisputes: openDs.filter(function (d) { return d.status === 'under_review' && d.decisionTargetAt && K.now() > d.decisionTargetAt; }).length
    };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = K;
  else root.Kolabo = K;
})(typeof window !== 'undefined' ? window : globalThis);
