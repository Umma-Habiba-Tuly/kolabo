/* Kolabo in the browser. It only shows what the server sends and passes clicks and forms back.
   All rules and all private data stay on the server. */
(function () {
  'use strict';
  const realm = document.body.getAttribute('data-realm');
  const app = document.getElementById('app'), modal = document.getElementById('modal'), toastEl = document.getElementById('toast');
  const store = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } } };
  let lang = store.get('kolaboLang') === 'bn' ? 'bn' : 'en';
  let tab = {}, filters = {}, asked = null, lastHtml = '', dirty = false, queue = Promise.resolve(), busy = 0, toastTimer = null;

  const esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  const address = function () { return location.hash || (realm === 'admin' ? '#/admin' : '#/home'); };
  function toast(text, tone) {
    toastEl.textContent = text; toastEl.className = 'show ' + (tone || 'ok');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.className = ''; }, tone === 'bad' ? 6000 : 3500);
  }
  function closeModal() { modal.innerHTML = ''; modal.className = ''; asked = null; }
  function openModal(html) { modal.innerHTML = html; modal.className = 'open'; const first = modal.querySelector('input:not([type=hidden]), textarea, select'); if (first) first.focus(); }

  // Admin navigation is a disclosure on phones. Keep desktop navigation expanded.
  const desktop = window.matchMedia('(min-width: 901px)');
  function sizeMenu() {
    const menu = app.querySelector('.side details');
    if (menu) menu.open = desktop.matches;
  }
  desktop.addEventListener('change', sizeMenu);
  function formatAdmin() {
    sizeMenu();
    // Reuse translated column headings in the phone layout.
    app.querySelectorAll('table.table').forEach(function (table) {
      const titles = table.querySelectorAll('thead th');
      table.querySelectorAll('tbody td').forEach(function (cell) {
        const heading = titles[cell.cellIndex];
        if (!heading || !heading.textContent) return;
        const label = document.createElement('div');
        label.className = 'cell-label';
        label.setAttribute('aria-hidden', 'true');
        label.textContent = heading.textContent;
        cell.prepend(label);
      });
    });
  }

  function show(html, moved) {
    if (html === lastHtml && !moved && !dirty) return;
    const on = document.activeElement, name = !moved && on && app.contains(on) ? on.getAttribute('name') : null;
    const form = name && on.form ? on.form.getAttribute('data-form') : null;
    app.innerHTML = html; lastHtml = html; dirty = false;
    if (realm === 'admin') formatAdmin();
    if (form) { const el = app.querySelector('form[data-form="' + form + '"] [name="' + name + '"]'); if (el) { el.focus(); if (el.type === 'search') el.setSelectionRange(el.value.length, el.value.length); } }
    if (moved) window.scrollTo(0, 0);
  }

  function apply(j, sent) {
    let moved = sent.nav === true;
    if (j.go && j.go !== location.hash) { history.pushState(null, '', j.go); moved = true; }
    if (j.filters) filters = j.filters;
    if (j.close || j.go) closeModal();
    if (j.html != null) show(j.html, moved);
    if (j.title) document.title = j.title;
    if (j.modal) openModal(j.modal);
    if (j.toast) toast(j.toast.text, j.toast.tone);
  }

  // Requests go one at a time, so answers can never arrive in the wrong order.
  function send(what, quiet) {
    const body = Object.assign({ realm: realm, hash: address(), lang: lang, tab: tab, filters: filters }, what);
    busy += 1;
    queue = queue.then(function () {
      return fetch('/api', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Kolabo': '1' }, body: JSON.stringify(body) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!(quiet && (dirty || modal.className || body.hash !== address()))) apply(j, body); })
        .catch(function () { if (!quiet) toast('No connection to Kolabo. Check your internet and try again.', 'bad'); })
        .then(function () { busy -= 1; });
    });
    return queue;
  }
  const page = function (nav) { return send({ kind: 'page', nav: !!nav }); };
  function run(kind, name, data) {
    if (busy) return; // ignore a second click while the first is still being saved
    const what = { kind: kind, name: name, data: data };
    asked = what; send(what);
  }

  function values(f) {
    const v = {};
    Array.prototype.forEach.call(f.elements, function (el) {
      if (!el.name || el.disabled) return;
      if (el.type === 'checkbox') { if (/\[\]$/.test(el.name)) { const k = el.name.slice(0, -2); v[k] = v[k] || []; if (el.checked) v[k].push(el.value); } else v[el.name] = el.checked; }
      else if (el.type === 'radio') { if (el.checked) v[el.name] = el.value; }
      else v[el.name] = el.value;
    });
    return v;
  }

  // Things that only change what this browser shows.
  const local = {
    'close-modal': closeModal,
    lang: function () { lang = lang === 'bn' ? 'en' : 'bn'; store.set('kolaboLang', lang); document.documentElement.lang = lang; page(); },
    tab: function (el) { tab[el.getAttribute('data-key')] = el.getAttribute('data-val'); page(); },
    'show-password': function (el) { const i = el.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; },
    'copy-link': function (el) {
      const text = el.getAttribute('data-text');
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Link copied.'); }, function () { toast(text); });
      else toast(text);
    },
    'fake-links': function (el) {
      const base = { facebook: 'https://www.facebook.com/reel/', instagram: 'https://www.instagram.com/reel/', tiktok: 'https://www.tiktok.com/@sample/video/', youtube: 'https://www.youtube.com/watch?v=' };
      Array.prototype.forEach.call(el.closest('form').querySelectorAll('input[data-pf]'), function (i) { i.value = base[i.getAttribute('data-pf')] + Math.floor(10000 + Math.random() * 89999); });
    },
    'confirm-ok': function () {
      if (asked && !busy) { const what = Object.assign({ confirmed: true }, asked); closeModal(); send(what); }
    }
  };

  document.addEventListener('click', function (e) {
    const el = e.target.closest('[data-act]'); if (!el) return;
    e.preventDefault();
    const act = el.getAttribute('data-act');
    if (Object.prototype.hasOwnProperty.call(local, act)) return local[act](el);
    const data = Object.assign({}, el.dataset); delete data.act;
    if (data.confirm) {
      const ask = { kind: 'act', name: act, data: data };
      const copy = el.querySelector('template.prompt');
      const parts = copy && copy.content.children;
      const note = parts ? parts[2].textContent : data.note;
      openModal('<div class="backdrop" data-act="close-modal"></div><div class="sheet" role="dialog" aria-modal="true"><div class="sheet-head"><b>' + esc(parts ? parts[0].textContent : 'Please confirm') + '</b><button type="button" class="x" data-act="close-modal" aria-label="Close">×</button></div><div class="sheet-body"><p class="confirm-text">' + esc(parts ? parts[1].textContent : data.confirm) + '</p>' + (note ? '<p class="muted small">' + esc(note) + '</p>' : '') + '<div class="btnrow"><button type="button" class="btn ghost" data-act="close-modal">' + esc(parts ? parts[4].textContent : 'Go back') + '</button><button type="button" class="btn ' + (data.danger === '1' ? 'danger' : 'primary') + '" data-act="confirm-ok">' + esc(parts ? parts[3].textContent : data.ok || 'Confirm') + '</button></div></div></div>');
      asked = ask;
      return;
    }
    run('act', act, data);
  });
  document.addEventListener('submit', function (e) {
    const f = e.target.closest('form[data-form]'); if (!f) return;
    e.preventDefault();
    const name = f.getAttribute('data-form'); if (name !== 'none') run('form', name, values(f));
  });
  document.addEventListener('input', function (e) { if (app.contains(e.target)) dirty = true; });
  document.addEventListener('change', function (e) {
    const el = e.target, key = el.getAttribute && el.getAttribute('data-toggle');
    if (key && el.form) {
      el.form.setAttribute('data-' + key, el.value);
      if (key === 'role') Array.prototype.forEach.call(document.querySelectorAll('[data-follows="role"]'), function (x) { x.setAttribute('data-role', el.value); });
    }
    if (el.form && el.form.getAttribute('data-auto') === '1') send({ kind: 'form', name: el.form.getAttribute('data-form'), data: values(el.form) });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });
  window.addEventListener('hashchange', function () { closeModal(); page(true); });
  // Picks up what the other side did, without disturbing anything being typed.
  setInterval(function () { if (document.visibilityState === 'visible' && !dirty && !modal.className && !busy) send({ kind: 'page' }, true); }, 20000);
  page(true);
})();
