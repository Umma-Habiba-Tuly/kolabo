/* Kolabo screens: sign-in, sign-up, email confirmation, forgot password, change password, and the super admin's tools.
   The forms here are handled in server/app.js, because passwords are checked there. */
'use strict';
const window = require('./scope.js');
(function () {
  const K = window.Kolabo, UI = window.UI, h = UI.h, t = UI.t;
  const pw = function (label, name, auto, hint) { return UI.field(label, '<span class="inline"><input name="' + name + '" type="password" required autocomplete="' + auto + '"' + (auto === 'new-password' ? ' minlength="10"' : '') + '><button type="button" class="btn small" data-act="show-password">' + h(t('Show')) + '</button></span>', hint); };
  const email = function (v) { return UI.field('Email', '<input name="email" type="email" required autocomplete="username" placeholder="you@example.com" value="' + h(v || '') + '">'); };
  const noMail = function () { return UI.mailLive ? '' : '<p class="muted small">' + h(t('This demo doesn’t send emails. Ask a Kolabo admin for your code.')) + '</p>'; };
  const roleSeg = function (role) { return '<div class="seg"><label><input type="radio" name="role" value="business" data-toggle="role"' + (role === 'business' ? ' checked' : '') + '><span>' + h(t('I am a business')) + '</span></label><label><input type="radio" name="role" value="creator" data-toggle="role"' + (role === 'creator' ? ' checked' : '') + '><span>' + h(t('I am a creator')) + '</span></label></div>'; };
  const roleOf = function () { return UI.query.role === 'creator' ? 'creator' : 'business'; };

  UI.route('/login', function () {
    if (UI.realm === 'admin') return { title: 'Staff sign-in', html: '<form data-form="signin" class="card stack"><p class="muted">' + h(t('Sign in with your Kolabo staff account.')) + '</p>' + email() + pw('Password', 'password', 'current-password') + '<button class="btn primary block">' + h(t('Sign in')) + '</button><p class="center small"><a href="#/forgot">' + h(t('Forgot password?')) + '</a></p></form>' };
    const role = roleOf();
    return { title: 'Sign in', html: '<section class="hero"><p class="promise">From the first offer to the final post.</p><p class="promise bn">প্রথম অফার থেকে চূড়ান্ত পোস্ট পর্যন্ত।</p><p class="muted">' + h(t('Dhaka businesses and creators agree on the work and price up front. Kolabo pays the creator once the post is approved.')) + '</p>' + UI.cafe() + '</section>'
      + '<form data-form="signin" data-role="' + role + '" class="card stack">' + roleSeg(role) + email() + pw('Password', 'password', 'current-password') + '<button class="btn primary block">' + h(t('Sign in')) + '</button><p class="center small"><a href="#/forgot">' + h(t('Forgot password?')) + '</a></p></form>'
      + '<form data-form="none" data-role="' + role + '" class="card center" data-follows="role"><p>' + h(t('New to Kolabo?')) + '</p><a class="btn block only-business" href="#/signup?role=business">' + h(t('Create a business account')) + '</a><a class="btn block only-creator" href="#/signup?role=creator">' + h(t('Create a creator account')) + '</a></form>'
      + '<p class="center small"><a href="#/help">' + h(t('How Kolabo works')) + '</a></p>' };
  });

  UI.route('/signup', function () {
    if (UI.realm === 'admin') return { title: 'Staff sign-in', back: '#/login', html: UI.empty('Staff accounts', 'Staff accounts are not created here.') };
    const role = roleOf();
    return { title: 'Create account', back: '#/login', html: '<form data-form="signup" data-role="' + role + '" class="card stack">' + roleSeg(role)
      + UI.field('Your name', '<input name="name" required maxlength="80" autocomplete="name">') + email() + pw('Password', 'password', 'new-password', h('At least 10 characters.'))
      + UI.field('Date of birth', '<input name="dob" type="date" required>', 'You must be at least 18 to join Kolabo.')
      + '<div class="only-creator stack">' + UI.field('Display name', '<input name="displayName" maxlength="60" placeholder="The name businesses will see">') + UI.field('Profile link (optional)', '<input name="handle" maxlength="30" autocapitalize="none" autocomplete="off" placeholder="e.g. tasnias-table">', h(UI.site.replace(/^https?:\/\//, '') + '/c/your-name · ' + t('Leave this blank to use your display name.'))) + '</div>'
      + '<div class="only-business stack">' + UI.field('Business name', '<input name="businessName" maxlength="60">') + UI.field('Category', '<select name="category">' + UI.opts(K.BIZ_CATS, '', 'Choose') + '</select>') + UI.field('Area', '<select name="area">' + UI.opts(K.AREAS, '', 'Choose') + '</select>') + '</div>'
      + '<label class="check"><input type="checkbox" name="consent"><span>' + h(t('I agree to the terms and privacy notice. Kolabo stores my details to display my profile and deals and never sells my information.')) + '</span></label>'
      + '<button class="btn primary block">' + h(t('Create account')) + '</button></form>' };
  });

  const codeField = function () { return UI.field('6-digit code', '<input name="code" required inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="123456">'); };
  UI.route('/confirm', function () {
    const me = UI.me();
    return { title: 'Confirm your email', html: '<form data-form="confirm-email" class="card stack"><p>' + h(t('Enter the 6-digit code for {email} to confirm your account.').replace('{email}', function () { return me.email; })) + '</p>' + noMail() + codeField() + '<button class="btn primary block">' + h(t('Confirm')) + '</button></form><div class="btnrow">' + UI.btn('Send a new code', 'resend-code') + UI.btn('Sign out', 'signout', {}, 'ghost') + '</div>' };
  });
  UI.route('/forgot', function () {
    return { title: 'Forgot password', back: '#/login', html: '<form data-form="forgot" class="card stack"><p>' + h(t('Enter your account email to request a password reset code.')) + '</p>' + email() + '<button class="btn primary block">' + h(t('Send code')) + '</button></form>' };
  });
  UI.route('/reset', function () {
    return { title: 'New password', back: '#/forgot', html: '<form data-form="reset" class="card stack"><p>' + h(t('If this email matches an account, you can reset your password with a code. The code expires in 30 minutes.')) + '</p>' + noMail() + email(UI.query.email) + codeField() + pw('New password', 'password', 'new-password', h('At least 10 characters.')) + '<button class="btn primary block">' + h(t('Save new password')) + '</button></form>' };
  });
  UI.route('/password', function () {
    return { title: 'Change password', back: UI.realm === 'admin' ? '#/admin' : '#/profile', nav: 'profile', html: '<form data-form="change-password" class="card stack">' + pw('Current password', 'current', 'current-password') + pw('New password', 'password', 'new-password', h(t('Use at least 10 characters. Saving signs you out on all other devices.'))) + '<button class="btn primary block">' + h(t('Save new password')) + '</button></form>' };
  });

  // ---------- super admin only ----------
  const isTop = function () { const me = UI.me(); return !!me && me.role === 'admin' && me.adminLevel === 'super_admin'; };
  UI.isTop = isTop;
  const refuse = { title: 'Not found', html: UI.empty('Page not found', 'This page is only for the super admin.') };
  UI.route('/admin/emails', function () {
    if (!isTop()) return refuse;
    const list = UI.mailList();
    return { title: 'Emails', html: '<p class="muted">' + h(t(UI.mailLive ? 'Email delivery is on. Only subject lines are saved here, with codes hidden.' : 'Email delivery is off. Preview messages and verification codes here. Nothing is sent.')) + '</p>' + (list.length ? list.map(function (m) { return '<div class="card"><div class="row gap wrap"><b>' + h(m.subject) + '</b>' + UI.chip(m.status, m.status === 'sent' ? 'ok' : m.status === 'failed' ? 'bad' : 'mute') + '<span class="grow"></span><span class="muted small">' + h(UI.fmtDT(m.at)) + '</span></div><div class="muted small">' + h('To ' + m.toEmail) + '</div>' + (m.body ? '<pre class="mailbody">' + h(m.body) + '</pre>' : '') + '</div>'; }).join('') : UI.empty('No emails yet', 'Sign-up codes, password codes and deal updates are listed here.')) };
  }, { role: 'admin' });
  UI.route('/admin/tools', function () {
    if (!isTop()) return refuse;
    return { title: 'Demo tools', html: '<div class="card"><h3>' + h(t('Advance demo time')) + '</h3><p>' + h(t('Skip ahead to see what happens at a deadline, such as automatic post approval. This changes the time for everyone in the demo.')) + '</p><p><b>' + h(UI.fmtDT(K.now())) + '</b>' + (UI.offset ? ' <span class="muted">' + h(UI.span(UI.offset) + ' ahead of the real time') + '</span>' : '') + '</p><div class="btnrow">' + UI.btn('+6 hours', 'clock', { h: 6 }) + UI.btn('+1 day', 'clock', { h: 24 }) + UI.btn('+3 days', 'clock', { h: 72 }) + '</div></div>'
      + '<div class="card"><h3>' + h(t('Reset demo data')) + '</h3><p>' + h(t('Restore the original sample accounts, deals and reviews with dates based on today. The demo clock returns to the current time.')) + '</p><p class="bad">' + h(t('This deletes all accounts and deals created during the demo. The server saves a full backup first.')) + '</p><form data-form="reset-data" class="stack">' + UI.field('Type RESET to confirm', '<input name="word" autocomplete="off" maxlength="10">') + '<button class="btn danger block">' + h(t('Reset demo data')) + '</button></form></div>' };
  }, { role: 'admin' });
})();
