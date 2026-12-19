/* Email. With SMTP settings, messages are really sent and only the subject is kept.
   Without them, nothing leaves the server: the full message waits in the admin's "Emails" screen instead,
   so sign-up and password reset can still be shown in a presentation. */
'use strict';
module.exports = function (store, cfg) {
  const live = !!cfg.smtpUrl;
  const transport = live ? require('nodemailer').createTransport(cfg.smtpUrl) : null;
  let add, mark;
  const mail = {
    live: live,
    prep: function () {
      add = store.sql.prepare('INSERT INTO outbox (toEmail, subject, body, status, at) VALUES (?, ?, ?, ?, ?)');
      mark = store.sql.prepare('UPDATE outbox SET status = ? WHERE id = ?');
    },
    list: function () { return store.sql.prepare('SELECT * FROM outbox ORDER BY id DESC LIMIT 60').all(); },
    send: function (to, subject, body) {
      const kept = live ? subject.replace(/\d{6}/, '••••••') : subject;
      const id = Number(add.run(to, kept, live ? '' : body, live ? 'sending' : 'not sent', Date.now()).lastInsertRowid);
      store.sql.exec('DELETE FROM outbox WHERE id <= (SELECT max(id) - 500 FROM outbox)');
      if (!live) return;
      transport.sendMail({ from: cfg.mailFrom, to: to, subject: subject, text: body }).then(function () { mark.run('sent', id); }, function (e) { console.error('Email failed:', e.message); mark.run('failed', id); });
    }
  };
  mail.prep();
  return mail;
};
