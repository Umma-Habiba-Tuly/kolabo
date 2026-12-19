/* Kolabo sample data. Every person and business here is invented.
   The data is produced by replaying scripted deals through the real rules in core.js
   over a simulated 100 days that end at the moment the data is created. */
(function (root) {
  'use strict';
  const K = (typeof module !== 'undefined' && module.exports) ? require('./core.js') : root.Kolabo;

  function build(NOW) {
    const D = K.D;
    const db = K.load(K.empty());
    K.setNow(NOW - 101 * D);
    const steps = [], U = {}, A = {};
    let refN = 0;
    function at(t, fn) { if (t < 0) throw new Error('Seed step in the future'); steps.push({ t: t, i: steps.length, fn: fn }); }
    for (let t = 100; t >= 0; t -= 0.25) at(t, function () {}); // the deadline job runs every 6 hours of history

    function views(m) { return [0.55, 0.7, 0.85, 0.95, 1, 1.1, 1.3, 1.7, 2.4].map(function (f) { return Math.round(m * f / 10) * 10; }); }

    // ----- admins -----
    db.users.push({ id: 'admin1', role: 'admin', adminLevel: 'super_admin', email: 'admin@kolabo.demo', name: 'Kolabo Admin', phone: '', dob: '1992-01-01', locale: 'en', status: 'active', statusReason: '', createdAt: NOW - 101 * D, termsAcceptedAt: NOW - 101 * D });
    db.users.push({ id: 'admin2', role: 'admin', adminLevel: 'admin', email: 'support@kolabo.demo', name: 'Kolabo Support', phone: '', dob: '1995-01-01', locale: 'en', status: 'active', statusReason: '', createdAt: NOW - 101 * D, termsAcceptedAt: NOW - 101 * D });
    const AD1 = 'admin1', AD2 = 'admin2';

    // ----- businesses -----
    function biz(t, key, o) {
      at(t, function () {
        const u = K.signUp({ role: 'business', email: key + '@kolabo.demo', name: o.person, dob: '1988-06-12', consent: true, businessName: o.name, category: o.cat, area: o.area });
        U[key] = u.id;
        K.updateBusiness(u.id, { address: o.address || '', pageUrl: o.page || '', website: o.web || '', description: o.desc || '', contactPerson: o.person, phone: o.phone || '', hasLogo: o.logo !== false, hideName: !!o.hide });
        if (o.color) K.business(u.id).color = o.color;
      });
      if (o.verify) {
        const vt = o.verify.t == null ? t - 0.5 : o.verify.t; let v;
        at(vt, function () { v = K.requestBusinessVerification(U[key], o.verify.method || 'code_in_bio'); });
        if (o.verify.result === 'approve') at(vt - 0.5, function () { K.decideVerification(o.verify.admin || AD1, v.id, { approve: true, reason: o.verify.method === 'phone_call' ? 'Confirmed by a call to the number on the page.' : 'Code found in the page description.' }); });
        if (o.verify.result === 'reject') at(vt - 0.5, function () { K.decideVerification(AD2, v.id, { approve: false, rejection: o.verify.rejection, note: o.verify.note || '', reason: 'Checked the page and the code was not there.' }); });
      }
    }
    biz(98, 'chaa', { name: 'Chaa Adda Café', cat: 'Restaurant or café', area: 'Dhanmondi', person: 'Imran Kabir', phone: '01711-555001', page: 'facebook.com/chaaadda.demo', address: 'Road 27, Dhanmondi, Dhaka', desc: 'A tea-and-snacks café for students and families. Known for malai chaa, loaded fuchka and weekend live music.', color: '#B45309', verify: { result: 'approve' } });
    biz(90, 'kacchi', { name: 'Kacchi Kotha', cat: 'Restaurant or café', area: 'Old Dhaka', person: 'Sharif Mollah', phone: '01711-555002', page: 'facebook.com/kacchikotha.demo', address: 'Nazimuddin Road, Old Dhaka', desc: 'Old Dhaka style kacchi and borhani, cooked in small batches every afternoon.', color: '#B91C1C', verify: { result: 'approve', method: 'phone_call' } });
    biz(85, 'rong', { name: 'Rongdhonu Boutique', cat: 'Clothing', area: 'Banani', person: 'Farzana Haque', phone: '01711-555003', page: 'facebook.com/rongdhonu.demo', web: 'rongdhonu.example', desc: 'Hand-embroidered kurtis, sarees and matching family sets. Online orders across Dhaka.', color: '#BE185D', verify: { result: 'approve' } });
    biz(75, 'fitnest', { name: 'FitNest Studio', cat: 'Services (salon, gym, studio)', area: 'Gulshan', person: 'Rakib Chowdhury', phone: '01711-555004', page: 'facebook.com/fitnest.demo', address: 'Gulshan Avenue, Dhaka', desc: 'A small gym and yoga studio with morning and evening batches.', color: '#1D4ED8', verify: { result: 'approve' } });
    biz(60, 'gadget', { name: 'Gadget Goli', cat: 'Electronics and gadgets', area: 'Mirpur', person: 'Sabbir Rahman', phone: '01711-555005', page: 'facebook.com/gadgetgoli.demo', desc: 'Phone accessories, earbuds and smart watches with a 7-day replacement promise.', color: '#4338CA', verify: { t: 0.5, method: 'phone_call', result: 'wait' } });
    biz(40, 'glow', { name: 'Glow Ghor', cat: 'Cosmetics and beauty', area: 'Uttara', person: 'Tania Sultana', phone: '01711-555006', page: 'facebook.com/glowghor.demo', desc: 'Authentic skin care and make-up, sold from a Facebook page with home delivery.', color: '#7C3AED' });
    biz(30, 'nokshi', { name: 'Nokshi Home', cat: 'Home and lifestyle goods', area: 'Bashundhara', person: 'Mahfuz Alam', phone: '01711-555007', page: 'facebook.com/nokshihome.demo', desc: 'Nakshi kantha throws, cushion covers and table runners.', color: '#0E7490', verify: { t: 28, result: 'reject', rejection: 'cannot_confirm_control', note: 'The code was not on the page and nobody answered the phone number on it.' } });
    biz(20, 'bhojon', { name: 'Bhojon Bari Kitchen', cat: 'Home-made food', area: 'Mohammadpur', person: 'Shirin Akter', phone: '01711-555008', page: 'facebook.com/bhojonbari.demo', desc: 'Home-cooked lunch boxes and frozen snacks, made to order.', color: '#15803D', hide: true });
    biz(2, 'burger', { name: 'Burger Bondhu', cat: 'Restaurant or café', area: 'Uttara', person: 'Naim Hossain', phone: '', page: '', desc: '', logo: false, color: '#A16207' });

    // ----- creators -----
    function creator(t, key, o) {
      at(t, function () {
        const u = K.signUp({ role: 'creator', email: key + '@kolabo.demo', name: o.person, dob: o.dob || '1999-03-20', consent: true, displayName: o.name });
        U[key] = u.id;
        K.updateCreator(u.id, { hasPhoto: o.photo !== false, summary: o.summary || '', area: o.area || '', categories: o.cats || [], acceptsBarter: !!o.barter, minCashOffer: o.minCash == null ? null : o.minCash, phone: o.phone || '', payoutMethod: o.phone ? (o.payout || 'bkash') : '', payoutNumber: o.phone ? o.phone.replace('555', '556') : '', language: o.lang || 'bn' });
        if (o.color) K.creator(u.id).color = o.color;
        (o.accounts || []).forEach(function (a) { const acc = K.addAccount(u.id, { platform: a.p, handle: a.h, followers: a.self }); A[key + '.' + a.p] = acc.id; });
        (o.prices || []).forEach(function (p) { K.setPrice(u.id, p[0], p[1], p[2]); });
        (o.past || []).forEach(function (p) { K.addPortfolio(u.id, { title: p[0], brand: p[1], url: '' }); });
      });
      (o.accounts || []).forEach(function (a) {
        if (!a.v) return;
        const vt = a.v.t == null ? t - 0.4 : a.v.t; let v;
        at(vt, function () { v = K.requestVerification(U[key], A[key + '.' + a.p], { insights: !!a.v.aud }); });
        const wait = a.v.wait == null ? 0.6 : a.v.wait;
        if (a.v.result === 'reject') at(vt - wait, function () { K.decideVerification(a.v.admin || AD2, v.id, { approve: false, rejection: a.v.rejection, note: a.v.note || '', reason: 'Checked the public profile.' }); });
        else if (a.v.result !== 'wait') at(vt - wait, function () { K.decideVerification(a.v.admin || AD1, v.id, { approve: true, followers: a.v.followers, views: views(a.v.views), reason: 'Code found in bio. Numbers read from the public profile.', topCity: 'Dhaka', cityPct: a.v.aud ? a.v.aud[0] : null, femalePct: a.v.aud ? a.v.aud[1] : null }); });
      });
    }
    creator(80, 'tasnia', { name: "Tasnia's Table", person: 'Tasnia Rahman', area: 'Dhanmondi', cats: ['Food', 'Lifestyle'], phone: '01811-555101', minCash: 3000, color: '#0F766E',
      summary: 'Honest food reviews from Dhanmondi and beyond. I film the kitchen, the plate and the bill, so viewers know what they will actually pay.',
      accounts: [{ p: 'facebook', h: 'tasniastable', self: 48000, v: { followers: 46900, views: 11800 } }, { p: 'instagram', h: 'tasnias.table', self: 31000, v: { followers: 31450, views: 8600, aud: [71, 64] } }, { p: 'tiktok', h: 'tasniastable', self: 9800 }],
      prices: [['facebook', 'short_video', 6000], ['facebook', 'photo_post', 3500], ['instagram', 'short_video', 5000], ['instagram', 'story', 1500]],
      past: [['Iftar platter review', 'A Dhanmondi restaurant'], ['Winter pitha fair vlog', 'A food festival']] });
    creator(78, 'fahim', { name: 'Foodie Fahim', person: 'Fahim Ahmed', area: 'Mirpur', cats: ['Food', 'Comedy and entertainment'], phone: '01811-555102', barter: true, color: '#B45309',
      summary: 'Street food, big bites and bad jokes. Short videos that make people hungry at midnight. Happy to take a meal as part of the deal.',
      accounts: [{ p: 'tiktok', h: 'foodiefahim', self: 90000, v: { followers: 92300, views: 34500 } }, { p: 'youtube', h: 'FoodieFahim', self: 22000, v: { followers: 21700, views: 6200 } }],
      prices: [['tiktok', 'short_video', 8000], ['youtube', 'long_video', 15000], ['youtube', 'short_video', 5000]] });
    creator(76, 'samira', { name: 'Style by Samira', person: 'Samira Islam', area: 'Banani', cats: ['Fashion', 'Beauty'], phone: '01811-555103', barter: true, color: '#BE185D',
      summary: 'Everyday outfits on a student budget. I style local brands and show how one piece works three ways. Product-only deals welcome.',
      accounts: [{ p: 'instagram', h: 'stylebysamira', self: 19000, v: { followers: 18900, views: 5400 } }],
      prices: [['instagram', 'short_video', 3000], ['instagram', 'photo_post', 1800], ['instagram', 'story', 800]] });
    creator(74, 'nusrat', { name: 'Glam with Nusrat', person: 'Nusrat Jahan', area: 'Uttara', cats: ['Beauty'], phone: '01811-555104', payout: 'nagad', color: '#7C3AED',
      summary: 'Make-up tutorials and skin-care routines tested for Dhaka weather. Honest about what works and what does not.',
      accounts: [{ p: 'instagram', h: 'glamwithnusrat', self: 65000, v: { followers: 64200, views: 19800, aud: [58, 88] } }, { p: 'tiktok', h: 'glamwithnusrat', self: 118000, v: { followers: 120500, views: 41000 } }],
      prices: [['instagram', 'short_video', 10000], ['tiktok', 'short_video', 12000], ['instagram', 'story', 2500]] });
    creator(79, 'hashir', { name: 'Hashir Haat', person: 'Hasibul Karim', area: 'Old Dhaka', cats: ['Comedy and entertainment'], phone: '01811-555105', minCash: 15000, color: '#B91C1C',
      summary: 'Comedy sketches in Old Dhaka dialect. Brands get written into the joke, not stuck on at the end.',
      accounts: [{ p: 'tiktok', h: 'hashirhaat', self: 180000, v: { followers: 184000, views: 72000 } }, { p: 'facebook', h: 'hashirhaat', self: 95000, v: { followers: 96500, views: 30500 } }],
      prices: [['tiktok', 'short_video', 25000], ['facebook', 'short_video', 18000]] });
    creator(100, 'farhan', { name: 'Fit with Farhan', person: 'Farhan Kabir', area: 'Uttara', cats: ['Fitness and health'], phone: '01811-555106', barter: true, color: '#15803D',
      summary: 'Home workouts and realistic meal prep for office-goers. No supplements, no shortcuts.',
      accounts: [{ p: 'instagram', h: 'fitwithfarhan', self: 15000, v: { t: 96.5, wait: 0.5, followers: 15300, views: 3900 } }, { p: 'tiktok', h: 'fitwithfarhan', self: 21000, v: { t: 70, followers: 22100, views: 7400 } }],
      prices: [['tiktok', 'short_video', 4500], ['instagram', 'short_video', 4000]] });
    creator(65, 'limon', { name: 'Lens by Limon', person: 'Limon Sarkar', area: 'Badda', cats: ['Travel', 'Lifestyle'], phone: '01811-555107', barter: true, color: '#0E7490',
      summary: 'Weekend trips around Bangladesh, shot on a phone. Travel gear, resorts and cafés.',
      accounts: [{ p: 'instagram', h: 'lensbylimon', self: 25000, v: { followers: 24600, views: 6100 } }],
      prices: [['instagram', 'short_video', 4000], ['instagram', 'photo_post', 2500]] });
    creator(60, 'tuhin', { name: 'Tech Tuhin', person: 'Tuhin Mahmud', area: 'Mirpur', cats: ['Tech and gadgets', 'Education'], phone: '01811-555108', barter: true, lang: 'en', color: '#4338CA',
      summary: 'Budget phone and gadget reviews in Bangla. Long, detailed videos with real battery and camera tests.',
      accounts: [{ p: 'youtube', h: 'TechTuhin', self: 38000, v: { followers: 38400, views: 14200 } }],
      prices: [['youtube', 'long_video', 20000], ['youtube', 'short_video', 6000]] });
    creator(55, 'rumana', { name: "Rumana's Rannaghor", person: 'Rumana Begum', area: 'Motijheel', cats: ['Food', 'Home and decor'], phone: '01811-555109', barter: true, dob: '1984-09-02', color: '#A16207',
      summary: 'Home cooking for busy families: one-pot recipes, tiffin ideas and kitchen product reviews.',
      accounts: [{ p: 'facebook', h: 'rumanasrannaghor', self: 33000, v: { followers: 33100, views: 9700 } }],
      prices: [['facebook', 'short_video', 4500], ['facebook', 'photo_post', 2500]] });
    creator(50, 'mim', { name: "Mim's Mom Life", person: 'Mim Chowdhury', area: 'Bashundhara', cats: ['Parenting and family', 'Home and decor'], phone: '01811-555110', barter: true, dob: '1993-11-15', color: '#1D4ED8',
      summary: 'A working mother of two sharing what actually helps: kids products, school lunch ideas and small-home organising.',
      accounts: [{ p: 'facebook', h: 'mimsmomlife', self: 28000, v: { followers: 27800, views: 7300 } }, { p: 'instagram', h: 'mims.momlife', self: 6200, v: { t: 1, result: 'wait' } }],
      prices: [['facebook', 'short_video', 4000], ['facebook', 'photo_post', 2000]] });
    creator(45, 'arif', { name: 'Arif Vlogs', person: 'Arif Hossain', area: 'Gulshan', cats: ['Lifestyle', 'Comedy and entertainment'], phone: '01811-555111', color: '#4B5563',
      summary: 'Daily vlogs, challenges and city life. Open to any brand that wants reach.',
      accounts: [{ p: 'youtube', h: 'ArifVlogsBD', self: 52000, v: { followers: 52000, views: 1900 } }],
      prices: [['youtube', 'short_video', 7000], ['youtube', 'long_video', 16000]] });
    creator(25, 'sadia', { name: 'Sadia Styles', person: 'Sadia Afrin', area: 'Badda', cats: ['Fashion'], phone: '01811-555112', barter: true, color: '#BE185D',
      summary: 'Modest fashion and hijab styling for university and office. New here and ready to work.',
      accounts: [{ p: 'instagram', h: 'sadia.styles', self: 11200, v: { t: 24.5, wait: 1.5, result: 'reject', rejection: 'code_not_found', note: 'We looked at your bio on two different days and the code was not there. Add it and ask again.' } }],
      prices: [['instagram', 'short_video', 2500], ['instagram', 'photo_post', 1200]] });
    creator(14, 'rafi', { name: 'Dhaka Diaries by Rafi', person: 'Rafiul Islam', area: 'Gulshan', cats: ['Travel', 'Lifestyle'], phone: '01811-555113', barter: true, color: '#0F766E',
      summary: 'Hidden corners of Dhaka: rooftop cafés, old bookshops, river rides. Short Facebook reels with a calm voice-over.',
      accounts: [{ p: 'facebook', h: 'dhakadiariesbyrafi', self: 12000, v: { t: 13, wait: 1, followers: 12400, views: 4100 } }],
      prices: [['facebook', 'short_video', 2500], ['facebook', 'photo_post', 1200]] });
    creator(8, 'lamia', { name: 'Ghor Sajai by Lamia', person: 'Lamia Tabassum', area: 'Mohammadpur', cats: ['Home and decor', 'Lifestyle'], phone: '01811-555114', barter: true, color: '#A16207',
      summary: 'Small-flat decor on a small budget. Before-and-after corners, plants and local handicrafts.',
      accounts: [{ p: 'instagram', h: 'ghorsajai.lamia', self: 8500, v: { t: 7, wait: 1, followers: 8700, views: 2600 } }],
      prices: [['instagram', 'short_video', 2000], ['instagram', 'photo_post', 1000], ['instagram', 'story', 500]] });
    creator(3, 'priom', { name: 'Poralekha with Priom', person: 'Priom Saha', area: 'Farmgate', cats: ['Education'], phone: '01811-555115', color: '#1D4ED8',
      summary: 'Study tips, admission-test strategy and honest reviews of courses, books and apps for HSC and university students.',
      accounts: [{ p: 'youtube', h: 'PoralekhaWithPriom', self: 14000, v: { t: 2.5, result: 'wait', aud: [1, 1] } }, { p: 'facebook', h: 'poralekhawithpriom', self: 5600, v: { t: 0.4, result: 'wait' } }],
      prices: [['youtube', 'long_video', 5000], ['facebook', 'photo_post', 1000]] });
    creator(1, 'nabil', { name: 'Nabil Eats', person: 'Nabil Hasan', area: '', cats: [], phone: '', photo: false, summary: '', color: '#6B7280',
      accounts: [{ p: 'instagram', h: 'nabil.eats', self: 800, v: { t: 0.3, result: 'wait' } }] });

    // ----- offers and deals -----
    const LINK = { facebook: 'https://www.facebook.com/reel/demo', instagram: 'https://www.instagram.com/reel/demo', tiktok: 'https://www.tiktok.com/@demo/video/', youtube: 'https://www.youtube.com/watch?v=demo' };
    function mk(t) {
      const comp = t.comp || 'cash';
      return { deliverables: t.d.map(function (a) { return { platform: a[0], format: a[1], note: a[2] || '' }; }), promoted: t.promoted, compType: comp, cash: t.cash || 0, barterDesc: t.bdesc || '', barterValue: t.bval || 0, barterMethod: t.method || '', dueDate: K.now() + (t.due || 7) * D, keepLive: t.keep || 30, repost: t.repost !== false, disclosure: true, promoCode: t.promo || '', brief: t.brief };
    }
    function deliver(x, c) {
      const links = {};
      K.deliverables(x.offer.id).forEach(function (dv) { refN += 1; links[dv.id] = LINK[dv.platform] + (1000 + refN * 37); });
      K.submitDelivery(U[c], x.deal.id, { links: links, receivedBarter: true, labelled: true });
    }
    // One deal from offer to review. s = days ago it was sent; every other number is days after that.
    function flow(b, c, s, terms, o) {
      o = o || {}; const x = {};
      const T = function (off) { const t = s - off; if (t < 0) throw new Error('Seed step in the future: ' + b + ' x ' + c); return t; };
      at(s, function () { x.offer = K.sendOffer(U[b], U[c], mk(terms)); });
      if (o.stop === 'sent') return x;
      const r = o.respond == null ? 0.3 : o.respond;
      if (o.response) { at(T(r), function () { K.respondOffer(U[c], x.offer.id, o.response); }); return x; }
      at(T(r), function () { x.deal = K.respondOffer(U[c], x.offer.id, { action: 'accept' }); });
      if (o.stop === 'accepted') return x;
      if (terms.comp !== 'barter') at(T(o.pay == null ? r + 0.2 : o.pay), function () { K.pay(U[b], K.curPay(x.deal.id, 'deal').id, { method: o.method || 'bkash' }); });
      if (terms.method === 'courier') {
        const st = o.sendAt == null ? r + 0.3 : o.sendAt;
        at(T(st), function () { refN += 1; K.markSent(U[b], x.deal.id, { note: 'Sundarban Courier, tracking SCS' + (48000 + refN * 13), proof: true }); });
        if (o.stop === 'product_sent') return x;
        at(T(o.recvAt == null ? st + 1 : o.recvAt), function () { K.answerHandover(U[c], x.deal.id, true); });
      }
      if (o.stop === 'started') return x;
      at(T(o.deliver), function () { deliver(x, c); });
      if (o.stop === 'delivered') return x;
      let ap = o.approve == null ? o.deliver + 0.4 : o.approve;
      if (o.fix) {
        at(T(o.fix.at), function () { K.requestFix(U[b], x.deal.id, o.fix.note); });
        if (o.stop === 'fix') return x;
        at(T(o.fix.redeliver), function () { deliver(x, c); }); ap = o.fix.redeliver + 0.4;
      }
      if (o.autoApprove) ap = o.deliver + 3.3; else at(T(ap), function () { K.approveDelivery(U[b], x.deal.id); });
      if (o.rb) at(T(ap + (o.rb[2] || 1)), function () { K.submitReview(U[b], x.deal.id, o.rb[0], o.rb[1]); });
      if (o.rc) at(T(ap + (o.rc[2] || 1.3)), function () { K.submitReview(U[c], x.deal.id, o.rc[0], o.rc[1]); });
      if (o.reply) at(T(ap + 2.5), function () {
        const who = U[o.reply[0] === 'b' ? b : c];
        const rv = db.reviews.find(function (q) { return q.dealId === x.deal.id && q.subjectId === who; });
        K.replyReview(who, rv.id, o.reply[1]);
      });
      return x;
    }
    const REST = 'Restaurant or café', CLOTH = 'Clothing', COSM = 'Cosmetics and beauty', ELEC = 'Electronics and gadgets', HOME = 'Home and lifestyle goods', SERV = 'Services (salon, gym, studio)', HFOOD = 'Home-made food';
    const B = {
      cafe: 'Show the malai chaa being poured and the loaded fuchka plate. Mention the Dhanmondi location and that we are open till 11pm. Keep it honest, no script.',
      cafe2: 'Feature our new winter menu: bhapa pitha, hot chocolate and chicken momo. Show the prices on screen and the seating area.',
      kacchi: 'Film the kacchi being served from the deg at lunch time. Mention the half-plate price and the borhani. Please tag our page.',
      cloth: 'Style two pieces from the new collection in everyday settings. Mention that we deliver across Dhaka and show the fabric close up.',
      beauty: 'Show the product in a real routine, not just unboxing. Say honestly how it felt after a week. Mention that all products are authentic.',
      gym: 'Film one full morning batch session and say who it suits. Mention the free trial class and the Gulshan location.',
      gadget: 'Review the earbuds for one week: battery, call quality and fit. Mention the 7-day replacement promise and the price.',
      home: 'Show the cushion covers and table runner in a real living room. Mention that each piece is hand-stitched in Jamalpur.',
      hfood: 'Show a lunch box being opened at an office desk. Mention the weekly subscription price and the delivery areas.'
    };

    // Tasnia's Table: the main demo creator
    flow('chaa', 'tasnia', 70, { d: [['facebook', 'short_video', '30 to 45 seconds']], promoted: REST, cash: 6000, brief: B.cafe }, { deliver: 5, rb: [5, 'Clear, on time, and the reel brought in weekend customers who mentioned her by name.'], rc: [5, 'Paid the same day I accepted and the brief was clear. Easy to work with.'] });
    flow('kacchi', 'tasnia', 58, { d: [['instagram', 'short_video'], ['instagram', 'story', 'On the same day']], promoted: REST, cash: 6500, brief: B.kacchi }, { deliver: 6, approve: 8.6, method: 'nagad', rb: [5, 'Lovely video. She asked good questions before filming.'], rc: [4, 'Good people. They took two days to approve the post, but it went fine.'], reply: ['b', 'Thank you. We now check new posts every evening, so approval will be quicker next time.'] });
    flow('fitnest', 'tasnia', 55, { d: [['instagram', 'short_video']], promoted: SERV, cash: 5000, due: 5, brief: B.gym }, { deliver: 6.3, rb: [4, 'Good video, posted one day after the agreed date.'], rc: [4, 'Fine to work with. The brief changed once before filming.'] });
    flow('chaa', 'tasnia', 40, { d: [['facebook', 'photo_post'], ['instagram', 'story']], promoted: REST, cash: 5000, promo: 'TASNIA10', brief: B.cafe2 }, { deliver: 4.5, rb: [5, 'Second time working together. Same quality, zero follow-up needed.'], rc: [5, 'My favourite client. Quick to pay and quick to approve, every time.'] });
    flow('rong', 'tasnia', 30, { d: [['instagram', 'short_video']], promoted: CLOTH, cash: 5500, brief: B.cloth }, { deliver: 6, rb: [5, 'Not her usual topic, but she made it feel natural.'], rc: [5, 'Sent the clothes early and trusted my idea.'] });
    flow('rong', 'tasnia', 9, { d: [['instagram', 'short_video'], ['instagram', 'story']], promoted: CLOTH, cash: 6500, brief: B.cloth }, { deliver: 5, approve: 5.4, rc: [5, 'Smooth again. Approved within hours and the money came the same day.', 0.5] });
    flow('bhojon', 'tasnia', 19, { d: [['facebook', 'photo_post']], promoted: HFOOD, cash: 3000, brief: B.hfood }, { respond: 0.6, response: { action: 'decline', reason: 'price_too_low' } });
    flow('chaa', 'tasnia', 3, { d: [['facebook', 'short_video', 'Evening crowd, 30 to 45 seconds'], ['instagram', 'story', 'On the same day']], promoted: REST, cash: 7500, promo: 'ADDA15', brief: B.cafe2 }, { stop: 'started' });
    flow('kacchi', 'tasnia', 1, { d: [['facebook', 'photo_post', 'Three photos and a caption']], promoted: REST, cash: 3500, brief: B.kacchi }, { respond: 0.2, stop: 'accepted' });
    const nokshiTasnia = flow('nokshi', 'tasnia', 12, { d: [['instagram', 'photo_post']], promoted: HOME, cash: 3500, due: 14, brief: B.home }, { stop: 'started' });
    at(1, function () { K.openDisputeBy(U.tasnia, nokshiTasnia.deal.id, 'asked_for_extra_work', 'After I accepted one photo post, the business asked on WhatsApp for two extra reels and a giveaway for the same price. I am willing to do the one post that was agreed.', 2); });
    flow('glow', 'tasnia', 0.2, { d: [['instagram', 'short_video', 'A week-long skin-care routine']], promoted: COSM, cash: 4000, brief: B.beauty }, { stop: 'sent' });

    // Foodie Fahim
    flow('kacchi', 'fahim', 60, { d: [['tiktok', 'short_video']], promoted: REST, cash: 8000, brief: B.kacchi }, { deliver: 5, rb: [5, 'Funny and fast. The video did well with students.'], rc: [5, 'Great food, and the money was held before I even started filming.'] });
    flow('chaa', 'fahim', 50, { d: [['tiktok', 'short_video']], promoted: REST, comp: 'cash_and_barter', cash: 6000, bdesc: 'Dinner for four from the full menu', bval: 3000, method: 'creator_visit', brief: B.cafe }, { deliver: 4, rb: [5, 'Came with his friends, filmed in one take and posted the same night.'], rc: [5, 'The meal was exactly what the offer said, and the cash came on approval.'] });
    flow('fitnest', 'fahim', 42, { d: [['youtube', 'short_video']], promoted: SERV, cash: 5000, brief: B.gym }, { deliver: 6, autoApprove: true, rb: [4, 'Good energy. A food creator in a gym was a fun idea.'], rc: [3, 'Never looked at the post. Kolabo approved it by itself after three days.'] });
    const kacchiFahim = flow('kacchi', 'fahim', 8, { d: [['youtube', 'short_video']], promoted: REST, cash: 5000, brief: B.kacchi }, { deliver: 6.5, stop: 'delivered' });
    at(1, function () { K.proposeCancel(U.kacchi, kacchiFahim.deal.id, 2000, 'The half-plate price and the borhani are missing from the video. We would like part of the money back.'); });
    flow('chaa', 'fahim', 0.6, { d: [['tiktok', 'short_video', 'Late-night adda with friends']], promoted: REST, comp: 'cash_and_barter', cash: 6000, bdesc: 'Dinner for two (set menu)', bval: 2500, method: 'creator_visit', brief: B.cafe2 }, { respond: 0.2, stop: 'accepted' });

    // Style by Samira
    flow('rong', 'samira', 60, { d: [['instagram', 'short_video'], ['instagram', 'photo_post']], promoted: CLOTH, comp: 'cash_and_barter', cash: 2500, bdesc: 'Two kurtis from the new collection', bval: 3200, method: 'courier', brief: B.cloth }, { deliver: 7, rb: [5, 'Exactly our customer. The reel is still bringing in orders.'], rc: [5, 'Product arrived in two days and matched the photos.'] });
    flow('rong', 'samira', 35, { d: [['instagram', 'short_video']], promoted: CLOTH, comp: 'barter', bdesc: 'One saree from the Eid collection', bval: 4500, method: 'courier', brief: B.cloth }, { deliver: 6, rb: [5, 'Third piece she has styled for us. Always on time.'], rc: [4, 'Beautiful saree. The courier took four days.'] });
    flow('bhojon', 'samira', 12, { d: [['instagram', 'photo_post']], promoted: HFOOD, cash: 1800, brief: B.hfood }, { stop: 'accepted' }); // never paid: cancelled by itself
    flow('chaa', 'samira', 9, { d: [['instagram', 'short_video', 'Outfit of the day at the café']], promoted: REST, cash: 3000, brief: B.cafe }, { deliver: 7.5, approve: 8 });
    const glowSamira = flow('glow', 'samira', 4, { d: [['instagram', 'short_video']], promoted: COSM, comp: 'cash_and_barter', cash: 2000, bdesc: 'Skin-care gift box (cleanser, toner, moisturiser)', bval: 1500, method: 'courier', due: 6, brief: B.beauty }, { sendAt: 0.5, recvAt: 1.5, stop: 'started' });
    at(0.3, function () { K.requestExtension(U.samira, glowSamira.deal.id, 3); });

    // Glam with Nusrat
    flow('rong', 'nusrat', 65, { d: [['instagram', 'short_video']], promoted: CLOTH, cash: 10000, brief: B.cloth }, { deliver: 6, rb: [5, 'Professional from start to finish.'], rc: [5, 'Paid within the hour. I could start the same evening.'] });
    flow('fitnest', 'nusrat', 50, { d: [['instagram', 'story']], promoted: SERV, cash: 2500, brief: B.gym }, { deliver: 3, rb: [4, 'Short and clear.'], rc: [4, 'Fine. Brief was a little vague.'] });
    flow('rong', 'nusrat', 45, { d: [['tiktok', 'short_video']], promoted: CLOTH, cash: 12000, brief: B.cloth }, { deliver: 5, rb: [5, 'Our best-performing video so far.'], rc: [5, 'A repeat client who knows what they want.'] });
    flow('glow', 'nusrat', 30, { d: [['instagram', 'story'], ['instagram', 'story']], promoted: COSM, cash: 5000, brief: B.beauty }, { deliver: 4, rb: [5, 'Honest review. She told viewers what she did not like too, and it still sold.'], rc: [5, 'New page, but paid at once and sent real products.'] });
    flow('rong', 'nusrat', 5, { d: [['instagram', 'short_video']], promoted: CLOTH, cash: 10000, brief: B.cloth }, { deliver: 3.5, fix: { at: 4, note: 'The brief asked to show the fabric close up and mention Dhaka delivery. Both are missing from the reel.' }, stop: 'fix' });
    flow('chaa', 'nusrat', 4.5, { d: [['instagram', 'story']], promoted: REST, cash: 2500, brief: B.cafe }, { respond: 0.5, response: { action: 'decline', reason: 'too_busy' } });

    // Tech Tuhin: a decision the business paid late
    const gadgetTuhin = flow('gadget', 'tuhin', 58, { d: [['youtube', 'short_video']], promoted: ELEC, comp: 'cash_and_barter', cash: 3000, bdesc: 'One pair of wireless earbuds', bval: 3500, method: 'courier', due: 9, brief: B.gadget }, { deliver: 6, approve: 6.4 });
    at(46, function () { K.openDisputeBy(U.tuhin, gadgetTuhin.deal.id, 'product_not_as_described', 'The right earbud stopped charging after four days. The shop promises a 7-day replacement but did not answer my messages.', 2); });
    at(44, function () { K.answerDispute(U.gadget, K.disputes(gadgetTuhin.deal.id)[0].id, 'We had no stock of that model that week. We agree the pair was faulty and will pay for it.', 0); });
    at(41, function () { K.decideDispute(AD1, K.disputes(gadgetTuhin.deal.id)[0].id, { note: 'The earbuds were faulty within the 7-day replacement promise and the business agrees. The business pays their agreed value.', finding: 'upheld', outcome: 'complete', amount: 3500, owedBy: U.gadget, fault: 'business' }); });
    at(30, function () { K.pay(U.gadget, K.curPay(gadgetTuhin.deal.id, 'settlement').id, { method: 'bkash' }); });
    flow('gadget', 'tuhin', 20, { d: [['youtube', 'long_video', 'Full review, 8 to 10 minutes']], promoted: ELEC, cash: 20000, due: 10, brief: B.gadget }, { deliver: 9, rb: [5, 'Detailed and fair. He listed the weak points and buyers trusted it.'], rc: [4, 'Better this time. Paid on the day and approved quickly.'] });
    const rongTuhin = flow('rong', 'tuhin', 15, { d: [['youtube', 'short_video']], promoted: CLOTH, cash: 6000, brief: B.cloth }, { stop: 'sent' });
    at(14, function () { K.withdrawOffer(U.rong, rongTuhin.offer.id); });
    flow('chaa', 'tuhin', 10, { d: [['youtube', 'short_video']], promoted: REST, cash: 6000, brief: B.cafe }, { stop: 'sent' });

    // Hashir Haat
    flow('fitnest', 'hashir', 65, { d: [['tiktok', 'short_video']], promoted: SERV, cash: 25000, brief: B.gym }, { deliver: 6, rb: [5, 'Half the new sign-ups that month said they saw the sketch.'], rc: [4, 'Good brief. A little slow to answer questions.'] });
    flow('rong', 'hashir', 55, { d: [['facebook', 'short_video']], promoted: CLOTH, cash: 18000, brief: B.cloth }, { deliver: 6, method: 'bank', rb: [4, 'Very funny, though the product was on screen for only a few seconds.'], rc: [5, 'Approved the first version. No drama.'] });
    flow('chaa', 'hashir', 45, { d: [['tiktok', 'short_video']], promoted: REST, cash: 25000, brief: B.cafe }, { deliver: 5, rb: [5, 'Expensive for us, but the café was full for two weekends.'], rc: [5, 'They let me write the joke my way.'] });
    const kacchiHashir = flow('kacchi', 'hashir', 30, { d: [['tiktok', 'short_video']], promoted: REST, cash: 25000, brief: B.kacchi }, { stop: 'started' }); // refund agreed, split
    at(27, function () { K.proposeCancel(U.kacchi, kacchiHashir.deal.id, 20000, 'Our kitchen has to close for repairs, so the date no longer works. Please keep 5,000 for the script you already wrote.'); });
    at(26.5, function () { K.answerCancelProposal(U.hashir, kacchiHashir.deal.id, true); });
    const glowHashir = flow('glow', 'hashir', 20, { d: [['facebook', 'short_video']], promoted: COSM, cash: 18000, brief: B.beauty }, { stop: 'started' }); // creator cancels: full refund
    at(17, function () { K.cancelDeal(U.hashir, glowHashir.deal.id); });
    at(15, function () { K.submitReview(U.glow, glowHashir.deal.id, 3, 'He cancelled three days in. Kolabo refunded the full amount the same minute, so at least we lost nothing.'); });
    flow('gadget', 'hashir', 8, { d: [['facebook', 'short_video']], promoted: ELEC, cash: 18000, due: 5, brief: B.gadget }, { stop: 'started' });
    flow('bhojon', 'hashir', 8.5, { d: [['facebook', 'short_video']], promoted: HFOOD, cash: 15000, brief: B.hfood }, { stop: 'sent' });
    flow('chaa', 'hashir', 1.5, { d: [['tiktok', 'short_video', 'A sketch set in the café']], promoted: REST, cash: 16000, brief: B.cafe2 }, { respond: 0.5, response: { action: 'changes', note: 'A sketch needs two actors and a half-day shoot. I can do it for 20,000, and I need two more days.', counterCash: 20000 } });

    // Fit with Farhan: a decision the business still has not paid
    const fitFarhan = flow('fitnest', 'farhan', 45, { d: [['tiktok', 'short_video']], promoted: SERV, comp: 'cash_and_barter', cash: 3000, bdesc: 'Three-month gym membership', bval: 4500, method: 'creator_visit', brief: B.gym }, { deliver: 5, approve: 5.5 });
    at(38, function () { K.openDisputeBy(U.farhan, fitFarhan.deal.id, 'product_not_as_described', 'The membership stopped working after one week. The front desk says it was only ever a trial pass.', 2); });
    at(29, function () { K.decideDispute(AD1, K.disputes(fitFarhan.deal.id)[0].id, { note: 'The offer promised a three-month membership and the creator got one week. The business did not answer. It pays the value of the missing time.', finding: 'upheld', outcome: 'complete', amount: 4000, owedBy: U.fitnest, fault: 'business' }); });
    at(27, function () { K.submitReview(U.farhan, fitFarhan.deal.id, 1, 'Promised three months of gym, cancelled it after a week, then stopped answering. Kolabo decided in my favour and it is still unpaid.'); });
    const chaaFarhan = flow('chaa', 'farhan', 25, { d: [['tiktok', 'short_video']], promoted: REST, cash: 4500, brief: B.cafe }, { stop: 'started' });
    at(22, function () { K.proposeCancel(U.chaa, chaaFarhan.deal.id, 4500, 'We changed the menu and a workout video no longer fits. Sorry for the trouble.'); });
    at(21.7, function () { K.answerCancelProposal(U.farhan, chaaFarhan.deal.id, true); });
    flow('glow', 'farhan', 18, { d: [['tiktok', 'short_video']], promoted: COSM, cash: 4500, brief: B.beauty }, { deliver: 6, rb: [4, 'Different audience for us, and it worked.'], rc: [5, 'Paid on the day. Clear about what they wanted.'] });

    // Lens by Limon: took the product, cancelled, and never paid for it or returned it
    flow('kacchi', 'limon', 62, { d: [['instagram', 'short_video']], promoted: REST, cash: 4000, brief: B.kacchi }, { deliver: 6, rb: [4, 'Nice shots of the old town.'], rc: [5, 'Paid on time.'] });
    flow('fitnest', 'limon', 58, { d: [['instagram', 'photo_post']], promoted: SERV, cash: 2500, brief: B.gym }, { deliver: 5, rb: [4, 'Good photos.'], rc: [4, 'Okay to work with.'] });
    const rongLimon = flow('rong', 'limon', 50, { d: [['instagram', 'short_video']], promoted: CLOTH, comp: 'cash_and_barter', cash: 3000, bdesc: 'Linen shirt and travel pouch set', bval: 2500, method: 'courier', brief: B.cloth }, { stop: 'started' });
    at(46, function () { K.cancelDeal(U.limon, rongLimon.deal.id); });
    at(35, function () { K.decideDispute(AD1, K.disputes(rongLimon.deal.id)[0].id, { note: 'The creator received the product, cancelled, and neither paid for it nor returned it. The cash was already refunded. The creator pays the agreed product value.', finding: 'upheld', outcome: 'cancel', amount: 2500, owedBy: U.limon, fault: 'creator' }); });
    at(34.5, function () { K.submitReview(U.rong, rongLimon.deal.id, 1, 'Took the shirt, cancelled three days later and has not paid for it or sent it back.'); });
    let limonReport;
    at(34, function () { limonReport = K.reportAbuse(U.limon, 'user', U.rong, 'harassment', 'This business keeps telling people I owe them money.'); });
    at(33, function () { K.handleReport(AD2, limonReport.id, 'dismissed', 'This is about an unpaid Kolabo decision, which is shown on the profile by rule. It is not harassment.'); });

    // Mim's Mom Life
    flow('rong', 'mim', 28, { d: [['facebook', 'short_video']], promoted: CLOTH, comp: 'cash_and_barter', cash: 2500, bdesc: 'Mother-and-daughter matching set', bval: 2800, method: 'courier', brief: B.cloth }, { deliver: 6, rb: [5, 'Warm, natural video. Parents shared it a lot.'], rc: [5, 'The set fitted both of us and the cash came on approval.'] });
    const gadgetMim = flow('gadget', 'mim', 10, { d: [['facebook', 'photo_post']], promoted: ELEC, cash: 2000, brief: B.gadget }, { deliver: 5, stop: 'delivered' });
    at(4.5, function () { K.openDisputeBy(U.gadget, gadgetMim.deal.id, 'not_as_agreed', 'The brief asked for a one-week review that mentions the replacement promise and the price. The post is a single photo with a one-line caption and mentions neither.', 2); });
    at(3.5, function () { K.answerDispute(U.mim, K.disputes(gadgetMim.deal.id)[0].id, 'The offer says one photo post. I used the earbuds for a week and wrote what I found. I can add the price and the replacement promise to the caption today.', 1); });
    flow('chaa', 'mim', 6, { d: [['facebook', 'short_video', 'Family evening at the café']], promoted: REST, cash: 4000, brief: B.cafe2 }, { deliver: 5.5, stop: 'delivered' });

    // Rumana's Rannaghor (now paused)
    flow('chaa', 'rumana', 35, { d: [['facebook', 'short_video']], promoted: REST, cash: 4500, brief: B.cafe }, { deliver: 5, rb: [5, 'Her followers are exactly the families we want.'], rc: [5, 'Welcoming staff and a quick approval.'] });
    flow('nokshi', 'rumana', 25, { d: [['facebook', 'photo_post']], promoted: HOME, cash: 2500, brief: B.home }, { deliver: 6, approve: 8.8, rb: [4, 'Nice photos of the table runner.'], rc: [2, 'Asked for extra photos that were not in the offer and took almost three days to approve.'] });
    at(5, function () { K.updateCreator(U.rumana, { paused: true }); });

    // Arif Vlogs: suspended after an arranged review
    const fitArif = flow('fitnest', 'arif', 42, { d: [['youtube', 'short_video']], promoted: SERV, cash: 7000, brief: B.gym }, { deliver: 4, rb: [5, 'Best creator ever!!! 10/10, hire him now!!!'], rc: [5, 'Best gym ever!!!'] });
    flow('glow', 'arif', 32, { d: [['youtube', 'short_video']], promoted: COSM, cash: 7000, brief: B.beauty }, { deliver: 6, rb: [2, 'The video was fine, but it got about 1,500 views from a channel showing 52,000 subscribers.'], rc: [4, 'Paid on time.'] });
    let arifReport;
    at(11, function () { const rv = db.reviews.find(function (q) { return q.dealId === fitArif.deal.id && q.subjectId === U.arif; }); arifReport = K.reportAbuse(U.glow, 'review', rv.id, 'fake_review', 'The gym owner and this creator are cousins. The review was arranged.'); });
    at(10, function () {
      const rv = db.reviews.find(function (q) { return q.dealId === fitArif.deal.id && q.subjectId === U.arif; });
      K.hideReview(AD2, rv.id, 'fake_or_arranged_deal', 'Both sides confirmed they are family and the deal was arranged to add a review.');
      K.handleReport(AD2, arifReport.id, 'actioned', 'Review hidden and the creator suspended while the channel numbers are checked.');
      K.setUserStatus(AD1, U.arif, 'suspended', 'Arranged review, and views that do not fit the subscriber count. Suspended while we check.');
    });

    // New creators: Lamia and Rafi
    flow('chaa', 'lamia', 5.5, { d: [['instagram', 'story', 'The window corner with the plants']], promoted: REST, comp: 'barter', bdesc: 'Cake and coffee for two', bval: 800, method: 'creator_visit', due: 3, brief: B.cafe }, { deliver: 2.5, approve: 2.9, rc: [5, 'Friendly staff, and the offer was exactly what I got.', 0.6] });
    flow('rong', 'lamia', 1.5, { d: [['instagram', 'photo_post']], promoted: HOME, comp: 'barter', bdesc: 'Hand-embroidered cushion covers (set of 2)', bval: 1800, method: 'courier', brief: B.home }, { sendAt: 1, stop: 'product_sent' });
    const rongRafi = flow('rong', 'rafi', 7, { d: [['facebook', 'short_video', 'The panjabi on a rooftop evening']], promoted: CLOTH, comp: 'barter', bdesc: 'Block-print panjabi', bval: 2200, method: 'courier', brief: B.cloth }, { stop: 'started' }); // has the product, cancelled: value is owed now
    at(2, function () { K.cancelDeal(U.rafi, rongRafi.deal.id); });
    flow('chaa', 'rafi', 0.4, { d: [['facebook', 'short_video', 'A quiet-morning reel']], promoted: REST, cash: 2500, brief: B.cafe }, { stop: 'sent' });
    flow('bhojon', 'rafi', 0.3, { d: [['facebook', 'photo_post']], promoted: HFOOD, cash: 1200, brief: B.hfood }, { stop: 'sent' });
    flow('bhojon', 'lamia', 0.2, { d: [['instagram', 'story']], promoted: HFOOD, cash: 500, brief: B.hfood }, { stop: 'sent' });
    flow('bhojon', 'mim', 0.1, { d: [['facebook', 'photo_post']], promoted: HFOOD, cash: 2000, brief: B.hfood }, { stop: 'sent' });

    // Tasnia's Facebook recheck, and open abuse reports for the admin queue
    let recheck;
    at(18, function () { recheck = K.requestVerification(U.tasnia, A['tasnia.facebook']); });
    at(17.5, function () { K.decideVerification(AD2, recheck.id, { approve: true, followers: 48200, views: views(12400), reason: 'Recheck. Numbers read again from the public profile.' }); });
    at(8, function () { K.reportAbuse(U.samira, 'user', U.bhojon, 'scam_or_fraud', 'Accepted terms with me, then never paid and asked me to post first and take the money "after results".'); });
    at(2, function () { K.reportAbuse(U.lamia, 'user', U.sadia, 'pretending_to_be_someone_else', 'This profile uses photos from another creator I follow.'); });
    at(0.8, function () { K.reportAbuse(U.tasnia, 'user', U.nokshi, 'harassment', 'Messaging me late at night on WhatsApp, demanding extra free posts.'); });

    // ----- run the history -----
    steps.sort(function (a, b) { return b.t - a.t || a.i - b.i; });
    steps.forEach(function (s) { K.setNow(NOW - s.t * D); K.sweep(); s.fn(); });
    K.setNow(NOW); K.sweep();

    // profile views for the last 14 days, and older notifications marked as read
    const weight = { tasnia: 9, fahim: 7, samira: 5, nusrat: 8, hashir: 10, farhan: 3, limon: 1, tuhin: 4, mim: 4, rafi: 3, lamia: 3 };
    Object.keys(weight).forEach(function (k, n) {
      for (let i = 0; i < 14; i += 1) { const day = new Date(NOW - i * D).toISOString().slice(0, 10); db.views.push({ creatorId: U[k], day: day, views: Math.max(0, Math.round(weight[k] * (0.5 + ((i * 7 + n * 3) % 10) / 10))) }); }
    });
    db.notifications.forEach(function (n) { if (n.at < NOW - 1.5 * D) n.readAt = n.at + 3600e3; });
    db.meta.keys = U;
    db.meta.seededAt = NOW;
    return db;
  }

  const Seed = { build: build };
  if (typeof module !== 'undefined' && module.exports) module.exports = Seed;
  else root.KolaboSeed = Seed;
})(typeof window !== 'undefined' ? window : globalThis);
