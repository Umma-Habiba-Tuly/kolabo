/* Kolabo screens: shared helpers, small components and the page frame.
   Screens run on the server. Each request sets up a fresh "UI" for one person (begin), runs at most one action,
   then draws one page as HTML. The browser never receives other people's private data. */
'use strict';
const window = require('./scope.js');
(function () {
  const K = window.Kolabo;
  const UI = window.UI = { Actions: Object.create(null), Forms: Object.create(null), routes: [], site: '', mailLive: false };

  // ---------- one request ----------
  // c: { uid, realm, lang, tab, filters, path, query, confirmed, emailConfirmed, offset }
  UI.begin = function (c) {
    UI.uid = c.uid || null; UI.realm = c.realm; UI.lang = c.lang === 'bn' ? 'bn' : 'en'; UI.tab = c.tab || {}; UI.filters = c.filters || {};
    UI.path = c.path || '/home'; UI.query = c.query || {}; UI.confirmed = !!c.confirmed; UI.emailConfirmed = c.emailConfirmed !== false; UI.offset = c.offset || 0;
    UI.out = {};
  };
  UI.me = function () { return UI.uid ? K.user(UI.uid) : null; };

  // ---------- text helpers ----------
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const h = UI.h = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  const t = UI.t = function (s) { if (UI.lang !== 'bn') return s; const d = window.KolaboBn || {}; return d[s] || s; };
  UI.money = K.money;
  UI.num = function (n) {
    if (n == null) return '';
    if (n >= 1e6) return (Math.round(n / 1e5) / 10) + 'M';
    if (n >= 1000) return (Math.round(n / 100) / 10) + 'K';
    return String(n);
  };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  UI.fmtDate = function (ts) { if (!ts) return ''; const d = new Date(ts); return d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };
  UI.fmtShort = function (ts) { if (!ts) return ''; const d = new Date(ts); return d.getDate() + ' ' + MON[d.getMonth()]; };
  UI.fmtDay = function (ts) { if (!ts) return ''; const d = new Date(ts); return DAY[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; };
  UI.fmtTime = function (ts) { const d = new Date(ts); let hr = d.getHours(); const ap = hr >= 12 ? 'pm' : 'am'; hr = hr % 12 || 12; return hr + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + ap; };
  UI.fmtDT = function (ts) { return ts ? UI.fmtDay(ts) + ', ' + UI.fmtTime(ts) : ''; };
  UI.monthYear = function (ts) { const d = new Date(ts); return MON[d.getMonth()] + ' ' + d.getFullYear(); };
  UI.span = function (ms) {
    ms = Math.abs(ms); const d = Math.floor(ms / K.D), hr = Math.floor((ms % K.D) / K.H), m = Math.floor((ms % K.H) / 60000);
    if (d >= 2) return d + ' days'; if (d === 1) return hr ? '1 day ' + hr + 'h' : '1 day'; if (hr >= 1) return hr + 'h'; return Math.max(1, m) + ' min';
  };
  UI.left = function (ts) { if (!ts) return ''; const diff = ts - K.now(); return diff > 0 ? UI.span(diff) + ' left' : 'overdue by ' + UI.span(diff); };
  UI.ago = function (ts) { if (!ts) return ''; const diff = K.now() - ts; return diff < 60000 ? 'just now' : UI.span(diff) + ' ago'; };
  UI.deadline = function (ts) { return ts ? 'by ' + UI.fmtDT(ts) + ' · ' + UI.left(ts) : ''; };
  UI.dateInput = function (ts) { const d = new Date(ts); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  UI.parseDate = function (s) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12).getTime() : NaN; };

  // ---------- icons and small components ----------
  const repeat = (n, step, body) => Array.from({length:n},(_,i)=>`<g transform="translate(${step*i} 0)">${body}</g>`).join('');
  const cup = `<path d="M5 22h32q-1 16-16 16T5 22M37 24q13-2 5 6l-7 2M2 40h40" fill="white"/><path d="M14 17c6-8-8-7 0-14m8 14c7-9-7-8 2-17m5 17c6-8-6-7 1-12"/>`;
  UI.cafe = function () {
   return `<svg class="cafe" viewBox="0 0 410 170" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
   <circle cx="303" cy="69" r="54" fill="#c7d2ff" stroke="none"/>
   <g opacity=".43"><path d="M9 136h29V91h31v-8h16v-8h15v12h12v-29h27v-7h9v10h13m158 3h21v-8h8v-8h13v8h15v40h27v43M48 91V71m-3 8h7m334 17V79m-6 5h11"/>
   ${repeat(4,8,'<path d="M44 98v5m0 6v5m0 6v5"/>')}${repeat(4,7,'<path d="M349 66v6m0 6v6m0 6v6"/>')}
   <path d="M1 63h69m-59-4q6-11 15-6 9-21 25 1 7-3 11 5m258-25h42m-36-4q2-6 7-5 8-12 15 0 5-1 8 5"/></g>
   <path d="m85 30 6 3 6-5m14-8 6 3 5-4M25 166h380M0 157h45m310 0h56"/>
   <g fill="white"><path d="M158 36h164v129H158z"/><rect x="153" y="31" width="174" height="7" rx="2"/>
   <path d="M167 49h146v105H167z" fill="#c7d2ff"/>
   <path d="M180 81h43v84h-43zM233 82h72v56h-72z" fill="white"/>
   <path d="M186 90h31v48h-31zM186 144h31v15h-31zM240 90h58v40h-58z" fill="#c7d2ff"/>
   <path d="m189 108 12-13m-10 20 15-17m70 21 15-17m-9 19 10-11" stroke="white" stroke-width="3"/>
   <path d="M212 122v7M269 90v40M256 90v12m-7 3 7-5 7 5zM231 138h77v5h-77z"/>
   <path d="M157 49h166l13 25H144z"/>
   ${repeat(6,32,'<path d="m157 49-13 25v4a8 8 0 0 0 16 0v-4l11-25" fill="currentColor" stroke="none"/><path d="M144 74v4a8 8 0 0 0 16 0v-4h16v4a8 8 0 0 1-16 0"/>')}
   <circle cx="238" cy="31" r="23"/><g transform="translate(222 15) scale(.68)" stroke-width="2.6">${cup}</g>
   <path d="M159 45h-34v15m9-15v15"/><rect x="114" y="57" width="31" height="34" rx="12"/>
   <g transform="translate(119 64) scale(.48)" stroke-width="3">${cup}</g>
   <path d="M99 146q-27-7-16-27-8-13 4-20 6-23 21-3 15 3 9 20 19 21-10 29M348 135q-24-5-11-27-8-19 6-26 7-27 20-2 18 7 8 26 16 27-14 30" fill="#c7d2ff"/>
   <path d="M101 166v-56m0 23-9-11m9 4 9-13m244 53V90m0 21-9-9m9 23 11-14M38 165q-3-26 14-20 9-20 24 1 13-1 11 19m278 0q8-34 21-17 17-2 14 17" />
   <path d="M126 166v-37m-20 0h40v4h-40zm44 37v-43h5v25h-18v4h13m-13 0-2 14M277 166v-37m-20 0h40v4h-40zm-38 37v-43h5v25h18v4h-13m13 0 2 14"/>
   <g transform="translate(270 115) scale(.35)" stroke-width="4">${cup}</g>
   <path d="m303 165 8-39h22l7 39h-5l-6-30M311 126h22l-7 40h-23zM311 157h10m-8-6h8m-7-6h8"/>
   </g></svg>`;
  };
  UI.vignette = function (home) {
   return `<svg class="scene" viewBox="0 0 140 96" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
   <circle cx="78" cy="51" r="41" fill="#c7d2ff" stroke="none"/>
   ${home?`<path d="M14 86h116M41 52V15h27v37zM45 48V19h19v29zm4-6 8-10 5 10zM94 3v14m-14 9q14-22 28 0zm10 1q4 9 8 0"/>
   <path d="M32 76V56q0-6 7-6h47q6 0 6 6v20H32zm4 0v10m52-10v10M26 76V62q0-5 5-5t5 5v5h52v-5q0-5 5-5t5 5v14z" fill="white"/>
   <path d="M59 51v16m-7-1-1-12-12 3 2 9m74 3-4-37m3 31q0-21 13-25-1 14-13 25m-1-10q-13-8-12-19 12 5 12 19m-7 16h17l-3 17h-11z" fill="white"/>`:`
   <circle cx="86" cy="27" r="12" fill="white"/><path d="m32 19 5 3 6-4m6-7 5 3 5-4M10 60h120M18 60V42h9v-7h8v8h12V29h9v-5h5v6h4v13h7v6h13v-9h8v-6h5v7h8V28h8v32" fill="white"/>
   ${repeat(3,4,'<path d="M51 34v4m0 4v4M95 47v4"/>')}
   <path d="M15 67h17m-6 7h30m15 8h39m-9-13h26M38 84h11m43 5h6M39 55q14 20 54 1-7 24-37 18zM61 59V13q23 17 26 41-13-7-26 5z" fill="white"/><path d="M59 25 40 50l19-2z" fill="currentColor"/>`}
   </svg>`;
  };
  const ICON = {
    mark: '<svg class="mark" aria-hidden="true" viewBox="0 0 36 36" fill="currentColor">' + '<rect x="1" y="2" width="10" height="32" rx="5"/><path d="M13 15 25 3a5 5 0 0 1 7 7l-8 8 8 8a5 5 0 0 1-7 7L13 21q-3-3 0-6"/>' + '</svg>',
    facebook: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" stroke="none" d="M12 1a11 11 0 0 0-1.7 21.87v-7.7H7.5v-3.16h2.8V9.6c0-2.75 1.64-4.27 4.14-4.27 1.22 0 2.48.22 2.48.22v2.7h-1.4c-1.36 0-1.79.85-1.79 1.71V12h3.05l-.49 3.16h-2.56v7.7A11 11 0 0 0 12 1"/></svg>',
    instagram: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.7" y="2.7" width="18.6" height="18.6" rx="5.4" stroke-width="2.2"/><circle cx="12" cy="12" r="4.4" stroke-width="2.2"/><circle cx="17.6" cy="6.6" r=".65"/></svg>',
    tiktok: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path fill="currentColor" stroke="none" d="M13 1h3.8c.2 3.2 2.1 5.3 5.3 5.5v3.9a10 10 0 0 1-5.4-1.7v7.4a7.15 7.15 0 1 1-8.2-7.15 8 8 0 0 1 2.1 0v4a3.3 3.3 0 1 0 2.4 3.13Z"/></svg>',
    youtube: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path stroke="none" fill="currentColor" fill-rule="evenodd" d="M23 12c0 7.8-1 8-11 8S1 19.8 1 12s1-8 11-8 11 .2 11 8ZM10 8v8l6-4z"/></svg>',
    lock: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/></svg>',
    box: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5"/></svg>',
    tick: '<svg viewBox="0 0 20 20" class="ic"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M5.8 10.4l2.7 2.7 5.6-5.9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 20 20" class="ic"><path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    clock: '<svg viewBox="0 0 20 20" class="ic"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 5.8V10l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    alert: '<svg viewBox="0 0 20 20" class="ic"><path d="M10 2.5l8.2 14.5H1.8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 8v4.2M10 14.6v.4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    dot: '<svg viewBox="0 0 20 20" class="ic"><circle cx="10" cy="10" r="5" fill="currentColor"/></svg>',
    dash: '<svg viewBox="0 0 20 20" class="ic"><path d="M5 10h10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    star: '<svg viewBox="0 0 20 20" class="ic"><path d="M10 1.8l2.5 5.3 5.7.7-4.2 4 1.1 5.7L10 14.7l-5.1 2.8L6 11.8l-4.2-4 5.7-.7z" fill="currentColor"/></svg>',
    home: '<svg viewBox="0 0 24 24" class="ic"><path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    search: '<svg viewBox="0 0 24 24" class="ic"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    deals: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="15" rx="3"/><path d="M8 6V3h8v3M3 12q9 3 18 0M12 12v3"/></svg>',
    inbox: '<svg viewBox="0 0 24 24" class="ic"><path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M3 13h5l1 3h6l1-3h5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    user: '<svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1-4.5 4-6 8-6s7 1.500 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    bell: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11a7 7 0 0 1 14 0c0 4 2 4 2 6H3c0-2 2-2 2-6ZM10 20q2 3 4 0"/></svg>',
    back: '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12H4m7-7-7 7 7 7"/></svg>',
    chev: '<svg viewBox="0 0 24 24" class="ic"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  UI.icon = function (n) { return ICON[n] || ''; };
  const TONE_ICON = { ok: 'check', wait: 'clock', bad: 'alert', info: 'dot', mute: 'dash' };
  UI.chip = function (text, tone) { tone = tone || 'mute'; return '<span class="chip chip-' + tone + '">' + ICON[TONE_ICON[tone]] + h(t(text)) + '</span>'; };
  const ST = {
    offer: { sent: ['Awaiting response', 'wait'], changes_requested: ['Changes requested', 'wait'], accepted: ['Accepted', 'ok'], declined: ['Declined', 'mute'], withdrawn: ['Withdrawn', 'mute'], expired: ['Expired', 'mute'] },
    deal: { awaiting_start: ['Not started', 'wait'], in_progress: ['In progress', 'info'], delivered: ['Submitted', 'wait'], fix_requested: ['Revision requested', 'wait'], completed: ['Completed', 'ok'], cancelled: ['Cancelled', 'mute'], disputed: ['Disputed', 'bad'] },
    pay: { due: ['Payment due', 'wait'], held: ['Paid to Kolabo', 'info'], released: ['Paid to creator', 'ok'], refunded: ['Refunded', 'ok'], split: ['Partial refund', 'ok'], paid: ['Paid', 'ok'], void: ['No payment due', 'mute'] },
    handover: { pending: ['Handover pending', 'wait'], sent: ['Sent or handed over', 'wait'], received: ['Received', 'ok'], auto_received: ['Receipt auto-confirmed', 'ok'], not_received: ['Not received', 'bad'] },
    verif: { unverified: ['Not verified', 'mute'], pending: ['Under review', 'wait'], verified: ['Verified', 'ok'], expired: ['Verification expired', 'wait'], rejected: ['Rejected', 'bad'], revoked: ['Revoked', 'bad'] },
    listing: { not_ready: ['Not listed yet', 'wait'], listed: ['Listed', 'ok'], paused: ['Paused', 'mute'], lapsed: ['Verification expired', 'bad'], hidden_by_admin: ['Hidden by Kolabo', 'bad'] },
    user: { active: ['Active', 'ok'], suspended: ['Suspended', 'bad'], removed: ['Removed', 'mute'] },
    dispute: { awaiting_response: ['Awaiting response', 'wait'], under_review: ['Under review', 'wait'], decided: ['Decided', 'ok'], withdrawn: ['Withdrawn', 'mute'] },
    compliance: { not_required: ['Nothing owed', 'mute'], pending: ['Payment pending', 'wait'], complied: ['Paid', 'ok'], complied_late: ['Paid late', 'wait'], not_complied: ['Not paid', 'bad'] },
    review: { submitted: ['Pending publication', 'wait'], published: ['Published', 'ok'], hidden: ['Hidden', 'bad'] },
    report: { open: ['Open', 'wait'], actioned: ['Action taken', 'ok'], dismissed: ['Dismissed', 'mute'] },
    vreq: { submitted: ['Waiting', 'wait'], approved: ['Approved', 'ok'], rejected: ['Rejected', 'bad'], withdrawn: ['Withdrawn', 'mute'] }
  };
  UI.st = function (kind, status) { const x = (ST[kind] || {})[status] || [status, 'mute']; return UI.chip(x[0], x[1]); };
  UI.stLabel = function (kind, status) { const x = (ST[kind] || {})[status]; return x ? t(x[0]) : status; };
  UI.initials = function (name) { const w = String(name || '?').replace(/[^A-Za-z0-9 ]/g, '').trim().split(/\s+/); return ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase(); };
  UI.avatar = function (name, color, photo, size) { return '<span class="avatar' + (size ? ' avatar-' + size : '') + (photo === false ? ' avatar-none' : '') + '" aria-hidden="true">' + h(UI.initials(name)) + '</span>'; };
  UI.userAvatar = function (uid, size) {
    const u = K.user(uid); if (!u) return UI.avatar('?', '#6B7280', false, size);
    if (u.role === 'creator') { const c = K.creator(uid); return UI.avatar(c.displayName, c.color, c.hasPhoto, size); }
    if (u.role === 'business') { const b = K.business(uid); return UI.avatar(b.businessName, b.color, b.hasLogo, size); }
    return UI.avatar(u.name, '#111827', true, size);
  };
  UI.pf = function (p) {
    const label = h(K.PLATFORMS[p].name);
    return '<span class="pf pf-' + h(p) + '" title="' + label + '" role="img" aria-label="' + label + '">' + ICON[p] + '</span>';
  };
  UI.tick = function (kind, id) { return '<button type="button" class="tickbtn" data-act="tick-info" data-kind="' + h(kind) + '" data-id="' + h(id) + '" aria-label="Verified: what this means">' + ICON.tick + '</button>'; };
  UI.stars = function (n) { return '<span class="stars">' + ICON.star + ' ' + h(n) + '</span>'; };
  UI.rating = function (r) { return r ? '<span class="stars">' + ICON.star + ' <b>' + r.stars.toFixed(1) + '</b> <span class="muted">(' + r.count + ')</span></span>' : ''; };
  UI.kv = function (rows) { return '<dl class="kv">' + rows.filter(Boolean).map(function (r) { return '<div><dt>' + h(t(r[0])) + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') + '</dl>'; };
  UI.empty = function (title, text, btn) { return '<div class="empty"><b>' + h(t(title)) + '</b><p>' + h(t(text)) + '</p>' + (btn || '') + '</div>'; };
  UI.link = function (hash, label, cls) { return '<a class="' + (cls || 'btn') + '" href="' + h(hash) + '">' + h(t(label)) + '</a>'; };
  UI.btn = function (label, act, data, cls) {
    let attrs = ''; Object.keys(data || {}).forEach(function (k) { attrs += ' data-' + k + '="' + h(data[k]) + '"'; });
    return '<button type="button" class="btn ' + (cls || '') + '" data-act="' + h(act) + '"' + attrs + '>' + h(t(label)) + '</button>';
  };
  UI.opts = function (map, sel, blank) {
    let s = blank != null ? '<option value="">' + h(blank) + '</option>' : '';
    (Array.isArray(map) ? map.map(function (x) { return [x, x]; }) : Object.keys(map).map(function (k) { return [k, typeof map[k] === 'string' ? map[k] : map[k].name]; })).forEach(function (o) { s += '<option value="' + h(o[0]) + '"' + (String(sel) === String(o[0]) ? ' selected' : '') + '>' + h(o[1]) + '</option>'; });
    return s;
  };
  UI.field = function (label, inner, hint) { return '<label class="field"><span class="lab">' + h(t(label)) + '</span>' + inner + (hint ? '<span class="hint">' + t(hint) + '</span>' : '') + '</label>'; };
  UI.tabs = function (key, items) {
    const cur = UI.tab[key] || items[0][0];
    return '<div class="tabs" role="tablist">' + items.map(function (it) { return '<button type="button" role="tab" class="tabbtn' + (cur === it[0] ? ' on' : '') + '" data-act="tab" data-key="' + h(key) + '" data-val="' + h(it[0]) + '">' + h(t(it[1])) + (it[2] ? ' <span class="count">' + it[2] + '</span>' : '') + '</button>'; }).join('') + '</div>';
  };
  UI.curTab = function (key, def) { return UI.tab[key] || def; };

  // ---------- what an action can tell the browser ----------
  const sheet = function (title, body) { return '<div class="backdrop" data-act="close-modal"></div><div class="sheet" role="dialog" aria-modal="true" aria-label="' + h(t(title)) + '"><div class="sheet-head"><b>' + h(t(title)) + '</b><button type="button" class="x" data-act="close-modal" aria-label="Close">×</button></div><div class="sheet-body">' + body + '</div></div>'; };
  UI.modal = function (title, body) { UI.out.modal = sheet(title, body); };
  UI.closeModal = function () { UI.out.close = true; };
  // Match only complete system messages. Leave saved notifications and unfamiliar text intact.
  const messages = [
    [/^(.+) asked for 1 more day\(s\)\. Answer within 48h\.$/, '{1} requested one extra day. Respond within 48 hours.'],
    [/^(.+) accepted your offer\. Pay (৳[\d,]+) to Kolabo within 72h to start the deal\. Kolabo holds it until the post is approved\.$/, '{1} accepted your offer. Pay {2} to Kolabo within 72 hours to start the deal. The creator gets paid after approval.'],
    [/^New offer from (.+)\. Answer within 72h\.$/, '{1} sent you an offer. You have 72 hours to respond.'],
    [/^(.+) updated their offer\. Answer within 72h\.$/, '{1} updated the offer. You have 72 hours to respond.'],
    [/^(.+) asked for changes to your offer\.$/, '{1} requested changes to your offer.'],
    [/^(.+) submitted the post\. Review it within 72h\.$/, '{1} submitted a post for review. You have 72 hours to respond.'],
    [/^(.+) paid (৳[\d,]+)\. Kolabo is holding it until your post is approved\.$/, '{1} paid {2} to Kolabo. You’ll receive it once your post is approved.'],
    [/^Kolabo released (৳[\d,]+) to you\.$/, 'Kolabo paid you {1}.'],
    [/^Kolabo refunded (৳[\d,]+) to you\.$/, 'You received a refund of {1}.'],
    [/^Deal completed\. Please review (.+) within 14 days\.$/, 'Deal complete. You have 14 days to leave a review for {1}.'],
    [/^(.+) asked for a fix\. Submit again within 72h\.$/, '{1} requested a revision. Submit the revised post within 72 hours.'],
    [/^(.+) asked for (\d+) more day\(s\)\. Answer within 48h\.$/, '{1} requested an extension of {2} days. Respond within 48 hours.'],
    [/^Your offer to (.+) expired without an answer\.$/, 'Your offer to {1} expired without a response.'],
    [/^Your post was auto-approved \(no answer in 72h\)\.$/, 'Your post was approved automatically after 72 hours without a response.'],
    [/^Deal cancelled: Cancelled by agreement\.$/, 'Both parties agreed to cancel the deal.'],
    [/^(.+) opened a dispute: (.+)\. Answer within 72h\.$/, '{1} opened a dispute about “{2}”. You have 72 hours to respond.'],
    [/^New verification request: (.+) \((.+)\)$/, '{1} requested verification for {2}.'],
    [/^New business verification request: (.+)$/, '{1} requested business verification.'],
    [/^Dispute ready to decide: (.+)$/, 'Ready for review · {1}'],
    [/^Dispute ready to decide \(no answer from the other side\): (.+)$/, 'Ready for review · {1}. No response was received.'],
    [/^Offer sent\. (.+) has 72h to answer\.$/, 'Offer sent. {1} has 72 hours to respond.'],
    [/^Paid\. Kolabo is holding (৳[\d,]+)\.$/, 'Kolabo received your payment of {1}.'],
    [/^Approved\. Kolabo released (৳[\d,]+) to the creator\.$/, 'Post approved. Kolabo paid the creator {1}.'],
    [/^Submitted\. The business has 72h to review it\.$/, 'Post submitted. The business has 72 hours to review it.'],
    [/^Fix request sent\.$/, 'Revision request sent.'],
    [/^Offer accepted\. The terms are locked\.$/, 'Offer accepted. The terms are now final.'],
    [/^You said no\. The deal continues\.$/, 'Request declined. The deal continues.'],
    [/^Agreed\. Kolabo has settled the money\.$/, 'Agreement confirmed. Kolabo processed the payment.'],
    [/^Done\. Added to the action record\.$/, 'Action saved in the admin log.'],
    [/^Decision recorded\. Both sides were told\.$/, 'Decision saved. Both parties have been notified.'],
    [/^We received your report\. Kolabo will look at it\.$/, 'Thanks for letting us know. Kolabo will review your report.']
  ];
  UI.message = function (text) {
    for (const [pattern, label] of messages) {
      const match = pattern.exec(text);
      if (match) return t(label).replace(/\{(\d+)\}/g, function (_, i) { return match[i]; });
    }
    return text;
  };
  UI.toast = function (text, tone) { UI.out.toast = { text: UI.message(text), tone: tone || 'ok' }; };
  UI.go = function (hash) { UI.out.go = hash; UI.setPath(hash); };
  UI.setPath = function (hash) {
    const p = String(hash || '').replace(/^#/, '').split('?'); UI.path = p[0] || '/home'; UI.query = {};
    (p[1] || '').split('&').forEach(function (x) { if (x) { const kv = x.split('='); try { UI.query[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); } catch (e) { /* bad address: ignore this part */ } } });
  };
  // Shows a question first; the browser sends the same form again with "confirmed" after "OK".
  UI.confirm = function (o, fn) {
    if (UI.confirmed) { UI.out.close = true; return fn(); }
    UI.modal(o.title || 'Please confirm', '<p class="confirm-text">' + h(o.text) + '</p>' + (o.note ? '<p class="muted small">' + h(o.note) + '</p>' : '') + '<div class="btnrow"><button type="button" class="btn ghost" data-act="close-modal">' + h(t('Go back')) + '</button><button type="button" class="btn ' + (o.danger ? 'danger' : 'primary') + '" data-act="confirm-ok">' + h(t(o.ok || 'Confirm')) + '</button></div>');
  };
  UI.fail = function (msg) { const e = new Error(msg); e.user = true; throw e; };

  // ---------- pages ----------
  UI.route = function (pattern, fn, o) { UI.routes.push({ re: new RegExp('^' + pattern.replace(/:[a-z]+/gi, '([^/]+)') + '$'), fn: fn, o: o || {} }); };
  const OPEN = ['/login', '/signup', '/forgot', '/reset', '/help'];
  UI.isOpen = function (path) { return OPEN.indexOf(path) >= 0 || /^\/c\/[^/]+$/.test(path); };
  UI.render = function () {
    const me = UI.me(), admin = !!me && me.role === 'admin';
    let path = UI.path;
    if (!me && !UI.isOpen(path)) path = '/login';
    if (me && !UI.emailConfirmed && path !== '/help') path = '/confirm';
    else if (me && ['/login', '/signup', '/forgot', '/reset', '/confirm'].indexOf(path) >= 0) path = '/home';
    if (admin && ['/home', '/profile', '/deals'].indexOf(path) >= 0) path = '/admin';
    let view = null;
    for (let i = 0; i < UI.routes.length; i += 1) {
      const r = UI.routes[i], m = r.re.exec(path);
      if (!m) continue;
      if (r.o.role && (!me || r.o.role !== me.role)) break;
      let args; try { args = m.slice(1).map(decodeURIComponent); } catch (e) { break; }
      view = r.fn.apply(null, args); break;
    }
    if (!view) view = { title: 'Not found', html: UI.empty('Page not found', 'This page does not exist, or it is not open to your account.', UI.link('#/home', 'Go home', 'btn primary')) };
    const bare = !me || !UI.emailConfirmed;
    return {
      title: (view.title ? t(view.title) + ' · ' : '') + 'Kolabo',
      html: notice() + '<div class="shell' + (admin ? ' shell-admin' : bare ? ' bare' : ' member') + '">' + (admin ? adminNav(me, path) : '') + '<div class="col">' + header(bare ? null : me, view) + '<main class="view page-' + h(path.split('/')[1]) + '">' + (me && me.status !== 'active' && !admin ? '<div class="banner banner-bad">' + ICON.alert + '<div><b>Your account is ' + h(me.status) + '.</b><br>' + h(me.statusReason || '') + '</div></div>' : '') + view.html + '</main>' + (bare || admin ? '' : bottomNav(me, view.nav, view.back)) + '</div></div>'
    };
  };
  function notice() {
    return '<div class="demobar"><div class="demobar-in"><span class="demotag">DEMO</span><span class="demonote">' + h(t('Sample people and businesses. Payments are simulated; no real money moves.')) + '</span>'
      + (UI.offset ? '<span class="democlock">' + ICON.clock + ' ' + h(UI.fmtDT(K.now())) + '</span>' : '')
      + '<span class="demobtns right"><button type="button" class="btn mini" data-act="lang">' + (UI.lang === 'bn' ? 'English' : 'বাংলা') + '</button></span></div></div>';
  }
  function header(me, view) {
    const unread = me ? K.db().notifications.filter(function (n) { return n.userId === me.id && !n.readAt; }).length : 0;
    return '<header class="top">' + (view.back ? '<a class="iconbtn" href="' + h(view.back === true ? '#/home' : view.back) + '" aria-label="Back">' + ICON.back + '</a>' : '<a class="logo" href="#/home" aria-label="Kolabo">' + ICON.mark + 'Kolabo</a>')
      + (view.titleInView ? '' : '<h1>' + h(t(view.title || '')) + '</h1>')
      + (me ? '<a class="iconbtn bellbtn" href="#/notifications" aria-label="Notifications">' + ICON.bell + '<span class="bell-title">' + h(t('Notifications')) + '</span>' + (unread ? '<span class="badge">' + unread + '</span>' : '') + '</a>' : '<span class="iconbtn"></span>') + '</header>';
  }
  function bottomNav(me, cur, back) {
    const items = me.role === 'business' ? [['home', '#/home', 'Home', 'home'], ['browse', '#/browse', 'Browse', 'search'], ['deals', '#/deals', 'Deals', 'deals'], ['profile', '#/profile', 'Profile', 'user']]
      : [['home', '#/home', 'Home', 'home'], ['offers', '#/offers', 'Offers', 'inbox'], ['deals', '#/deals', 'Deals', 'deals'], ['profile', '#/profile', 'Profile', 'user']];
    const todo = K.needsAction(me.id);
    const nOffers = todo.filter(function (x) { return x.kind === 'offer'; }).length, nDeals = todo.filter(function (x) { return x.kind === 'deal'; }).length;
    return '<nav class="bottom">' + (back ? '<span class="rail-brand">' + ICON.mark + 'Kolabo</span>' : '') + items.map(function (it) {
      const n = it[0] === 'offers' ? nOffers : it[0] === 'deals' ? (me.role === 'business' ? nDeals + nOffers : nDeals) : 0;
      return '<a href="' + it[1] + '" class="' + (cur === it[0] ? 'on' : '') + '">' + ICON[it[3]] + (n ? '<span class="badge">' + n + '</span>' : '') + '<span>' + h(t(it[2])) + '</span></a>';
    }).join('') + '<span class="rail-user">' + UI.userAvatar(me.id) + '<b>' + h(K.displayName(me.id)) + '</b></span></nav>';
  }
  function adminNav(me, path) {
    const dsh = K.dashboard(30), top = me.adminLevel === 'super_admin';
    const items = [['/admin', 'Dashboard', 0], ['/admin/verifications', 'Verification', dsh.verifWaiting], ['/admin/deals', 'Deals', 0], ['/admin/money', 'Payments', 0], ['/admin/disputes', 'Disputes', dsh.openDisputes], ['/admin/users', 'Users', 0], ['/admin/reviews', 'Reviews', 0], ['/admin/reports', 'Reports', dsh.openReports], ['/admin/actions', 'Admin log', 0]].concat(top ? [['/admin/emails', 'Emails', 0], ['/admin/tools', 'Demo tools', 0]] : []);
    return '<aside class="side"><details><summary class="side-title">' + ICON.mark + 'Kolabo admin' + ICON.chev + '</summary>' + items.map(function (it) {
      const on = it[0] === '/admin' ? path === '/admin' : path.indexOf(it[0].replace(/s$/, '')) === 0;
      return '<a href="#' + it[0] + '" class="' + (on ? 'on' : '') + '">' + h(t(it[1])) + (it[2] ? '<span class="badge">' + it[2] + '</span>' : '') + '</a>';
    }).join('') + '<a href="#/password">' + h(t('Change password')) + '</a><a href="#/login" data-act="signout">' + h(t('Sign out')) + '</a></details></aside>';
  }
})();
module.exports = window.UI;
