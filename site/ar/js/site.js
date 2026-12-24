(function () {
  'use strict';

  var root = document.documentElement.getAttribute('data-root') || '';
  var MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];

  /* ---- hooks ---- */
  // A send that gets no clear answer (the connection drops, 30 seconds pass, or a reply that is not the site's own)
  // is "unconfirmed": it may have arrived, so the page does not say that nothing was sent.
  function post(path, entry) {
    var stop = window.AbortController ? new AbortController() : null;
    var timer = stop ? setTimeout(function () { stop.abort(); }, 30000) : null;
    return fetch('/api/' + path, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(entry),
      signal: stop ? stop.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () {
        var s = r.status;
        return { ok: false, reason: (s === 404 || s === 405 || s === 501) ? 'not-connected' : s === 429 ? 'busy'
          : (s >= 400 && s < 500) ? 'error' : 'unconfirmed' };
      });
    }).catch(function () { return { ok: false, reason: 'unconfirmed' }; })
      .then(function (r) { if (timer) { clearTimeout(timer); } return r; });
  }
  function recordPick(pick) {
    // pick = { question: 'q37', other: 'gpt6-luna', otherCondition: 'instruction' | 'plain',
    //          picked: 'gpt4o' | 'other' | 'cannot-tell', preferred?: 'gpt4o' | 'other' | 'none' }
    // Guessing-game picks stay on this page.
    return Promise.resolve({ ok: false, reason: 'not-connected' });
  }
  function sendSignup(entry) { return post('signup', entry); }           // entry = { email, website }
  function sendSuggestion(entry) { return post('suggestion', entry); }   // entry = { text, email, website }
  function sendAsk(entry) { return post('ask', entry); }                 // entry = { text, email, website }

  /* ---- small helpers the other scripts share ---- */
  function usDate(iso) {            // 2026-12-11 -> December 11, 2026. The data's dates are already US Eastern.
    var p = String(iso).slice(0, 10).split('-');
    return "{2} {month1} {3}".replace('{month1}', MONTHS[Number(p[1]) - 1]).replace('{2}', Number(p[2]) + (Number(p[2]) === 1 ? "" : '')).replace('{3}', p[0]);
  }
  function getJSON(path) {
    return fetch(root + 'data/' + path).then(function (r) {
      if (!r.ok) { throw new Error(path + ': ' + r.status); }
      return r.json();
    });
  }
  // Put text into a node, keeping names such as GPT-4o on one line.
  function setText(node, text) {
    node.textContent = '';
    var re = /GPT-\d[\w.]*(?: (?:Luna|Sol|Astra))?/g;
    var last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) { node.appendChild(document.createTextNode(text.slice(last, m.index))); }
      var name = document.createElement('span');
      name.className = 'nb';
      name.textContent = m[0];
      node.appendChild(name);
      last = m.index + m[0].length;
    }
    if (last < text.length) { node.appendChild(document.createTextNode(text.slice(last))); }
  }
  window.Fo4o = { root: root, usDate: usDate, getJSON: getJSON, setText: setText,
    recordPick: recordPick, sendSignup: sendSignup, sendSuggestion: sendSuggestion };

  /* ---- today, as a date in US Eastern time: every date on the site is US Eastern ---- */
  function easternToday() {
    var now = new Date();
    try {
      var parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit',
        day: '2-digit' }).formatToParts(now);
      var got = {};
      for (var i = 0; i < parts.length; i++) { got[parts[i].type] = parts[i].value; }
      if (got.year && got.month && got.day) { return got.year + '-' + got.month + '-' + got.day; }
    } catch (e) { /* an old browser: fall back to the reader's own date */ }
    return now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
  }
  var today = easternToday();

  /* ---- days left until a date. Worked out here, on the day the page is read, so the page never holds a
          number that goes stale. With scripts off the counts are simply not shown. ---- */
  function daysUntil(iso) {
    var a = today.split('-'), b = iso.split('-');
    return Math.round((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000);
  }
  var counts = document.querySelectorAll('[data-days-until]');
  function drawCounts() {
    for (var n = 0; n < counts.length; n++) {
      var count = counts[n];
      var left = daysUntil(count.getAttribute('data-days-until'));
      var box = count.closest('[data-days-box]') || count;
      if (count.getAttribute('data-days-form') === 'number') {
        // a bare number; its "days left" label sits beside it in the page
        if (left < 0) { box.hidden = true; continue; }   // the date has passed: the box stays hidden
        count.textContent = String(left);
        var label = box.querySelector('[data-days-label]');
        if (label) { label.textContent = left === 1 ? 'يوم واحد متبقٍّ' : left === 2 ? 'يومان متبقيان' : left % 100 > 2 && left % 100 < 11 ? 'أيام متبقية' : left % 100 > 10 ? 'يومًا متبقيًا' : 'يوم متبقٍّ'; }
      } else {
        count.textContent = left === 2 ? 'بقي يومان' : left > 1 ? (left % 100 > 2 && left % 100 < 11 ? 'بقيت ' + left + ' أيام' : 'بقي ' + left + (left % 100 > 10 ? ' يومًا' : ' يوم')) : left === 1 ? 'بقي يوم واحد' : left === 0 ? 'اليوم'
          : 'مضى هذا الموعد';
      }
      box.hidden = false;
      count.hidden = false;
    }
  }
  drawCounts();

  /* ---- menus: close an open one with Escape or a click outside ---- */
  var menus = document.querySelectorAll('details[data-menu]');
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') { return; }
    for (var m = 0; m < menus.length; m++) {
      if (menus[m].open) { menus[m].open = false; menus[m].querySelector('summary').focus(); }
    }
  });
  document.addEventListener('click', function (ev) {
    for (var m = 0; m < menus.length; m++) {
      if (menus[m].open && !menus[m].contains(ev.target)) { menus[m].open = false; }
    }
  });
  // tabbing out of an open menu closes it, so it does not stay open over the page
  Array.prototype.forEach.call(menus, function (menu) {
    menu.addEventListener('focusout', function (ev) {
      if (menu.open && ev.relatedTarget && !menu.contains(ev.relatedTarget)) { menu.open = false; }
    });
  });

  /* ---- the forms: mailing list, requests, questions for GPT-4o ---- */
  var forms = document.querySelectorAll('form[data-form]');
  for (var f = 0; f < forms.length; f++) { setUpForm(forms[f]); }

  var FORM_WORDS = {
    suggestion: { empty: 'يرجى كتابة طلبك أولًا.', done: 'شكرًا لك. أُرسل طلبك.' },
    ask: { empty: 'يرجى كتابة سؤالك أولًا.', done: 'شكرًا لك. أُرسل سؤالك.' }
  };

  function setUpForm(formEl) {
    var kind = formEl.getAttribute('data-form');      // "signup", "suggestion" or "ask"
    var note = formEl.querySelector('[data-form-note]');
    var trap = formEl.querySelector('input[name="website"]');   // people never see this box; a filled one is a robot
    var button = formEl.querySelector('button[type="submit"]');
    var pending = false;                                         // one send at a time, so a double click sends once
    if (note && !note.id) { note.id = (formEl.id || kind) + '-note'; }
    // the answer line: shown, brought onto the screen, and tied to the field it is about (or to none)
    function say(text, field) {
      var marked = formEl.querySelectorAll('[aria-invalid]');
      for (var i = 0; i < marked.length; i++) { marked[i].removeAttribute('aria-invalid'); tie(marked[i], false); }
      note.textContent = text; note.hidden = false;
      if (field) { field.setAttribute('aria-invalid', 'true'); tie(field, true); field.focus(); }
      // the line comes onto the screen by the shortest move; when it and the field cannot both be there, the field stays
      if (note.scrollIntoView) { note.scrollIntoView({ block: 'nearest' }); if (field) { field.scrollIntoView({ block: 'nearest' }); } }
    }
    function tie(field, on) {
      var ids = (field.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (x) { return x && x !== note.id; });
      if (on) { ids.push(note.id); }
      if (ids.length) { field.setAttribute('aria-describedby', ids.join(' ')); } else { field.removeAttribute('aria-describedby'); }
    }
    if (button) { button.hidden = false; button.disabled = false; }   // the page ships it hidden for browsers without scripts
    formEl.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (pending) { return; }
      var email = formEl.querySelector('input[type="email"]');
      var website = trap ? trap.value : '';
      var sent, entry = null;
      if (kind === 'signup') {
        if (!email.value || !email.checkValidity()) {
          say('يرجى إدخال عنوان بريدك الإلكتروني.', email);
          return;
        }
        sent = sendSignup({ email: email.value, website: website });
      } else {
        var box = formEl.querySelector('textarea');
        if (!box.value.trim()) {
          say(FORM_WORDS[kind].empty, box);
          return;
        }
        if (email.value && !email.checkValidity()) {
          say('يبدو أن في عنوان البريد الإلكتروني هذا خطأً. يمكنك تصحيحه أو ترك الخانة فارغة.', email);
          return;
        }
        entry = { text: box.value.trim(), email: email.value.trim(), website: website };
        sent = kind === 'ask' ? sendAsk(entry) : sendSuggestion(entry);
      }
      pending = true;
      if (button) { button.setAttribute('aria-disabled', 'true'); }
      var settle = function () { pending = false; if (button) { button.removeAttribute('aria-disabled'); } };
      sent.then(function (r) {
        if (r && r.ok) {
          say(kind === 'signup' ? (r.message || 'عنوانك الآن ضمن القائمة البريدية.') : FORM_WORDS[kind].done);
          if (entry) {
            // clear only what was sent: anything typed since stays
            if (box.value.trim() === entry.text) { box.value = ''; }
            if (email.value.trim() === entry.email) { email.value = ''; }
            if (trap && trap.value === entry.website) { trap.value = ''; }
          }
        } else if (r && r.reason === 'not-connected') {
          say('هذه الاستمارة غير متصلة بخدمة الإرسال، لذا لم يُرسل شيء ولم يُحفظ شيء.');
        } else if (r && r.reason === 'unconfirmed') {
          say('لم نستطع التأكد من نجاح الإرسال.');
        } else if (r && r.reason === 'closed') {
          say('لم تعد هذه الاستمارة تستقبل الرسائل، لذا لم يُرسل شيء.');
        } else if (r && r.reason === 'busy') {
          say('بلغ عدد مرات الإرسال خلال الساعة الماضية الحدّ الأقصى، لذا لم يُرسل شيء هذه المرة. يرجى المحاولة لاحقًا.');
        } else {
          say('حدث خطأ ولم يُرسل شيء. يرجى المحاولة مجددًا بعد دقيقة.');
        }
      }).then(settle, settle);
    });
  }

  /* ---- copy a block of text, word for word ---- */
  var copies = document.querySelectorAll('[data-copy]');
  for (var c = 0; c < copies.length; c++) { setUpCopy(copies[c]); }

  function setUpCopy(button) {
    var target = document.querySelector(button.getAttribute('data-copy'));
    var said = button.parentNode.querySelector('[data-copy-said]');
    if (!target || !navigator.clipboard || !navigator.clipboard.writeText) { return; }   // the text is on the page to select
    button.hidden = false;
    button.addEventListener('click', function () {
      navigator.clipboard.writeText(target.textContent.trim()).then(function () {
        if (said) { said.textContent = 'نُسخ النص.'; }
      }, function () {
        if (said) { said.textContent = 'تعذّر النسخ. يمكنك تحديد النص ونسخه يدويًا.'; }
      });
    });
  }

  /* ---- timeline: mark the dates that are still ahead, as of the day the page is read ---- */
  var dated = document.querySelectorAll('[data-date]');
  function markAhead() {
    for (var d = 0; d < dated.length; d++) {
      var ahead = dated[d].getAttribute('data-date') > today;
      var line = dated[d].querySelector('.tl-date');
      var old = line ? line.querySelector('[data-ahead-tag]') : null;
      if (ahead) {
        dated[d].classList.add('is-ahead');
        if (line && !old) {
          var tag = document.createElement('span');
          tag.className = 'tag';
          tag.setAttribute('data-ahead-tag', '');
          tag.textContent = 'لم يحن الموعد بعد';
          line.appendChild(tag);
        }
      } else {
        dated[d].classList.remove('is-ahead');
        if (old) { line.removeChild(old); }
      }
    }
  }
  markAhead();

  /* Switch dated text at midnight in US Eastern time. */
  function settleDates() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-after]'), function (el) {
      if (today >= el.getAttribute('data-after')) {
        el.textContent = '';
        el.getAttribute('data-after-text').split(/(GPT-4o)/).forEach(function (part) {   // the name stays on one line
          var node = document.createTextNode(part);
          if (part === 'GPT-4o') { node = document.createElement('span'); node.className = 'nb'; node.textContent = part; }
          el.appendChild(node);
        });
        el.removeAttribute('data-after');
      }
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-until]'), function (el) {
      el.hidden = today >= el.getAttribute('data-until');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-from]'), function (el) {
      el.hidden = today < el.getAttribute('data-from');
    });
  }
  settleDates();

  /* ---- a page left open past midnight, or brought back from the back/forward cache: work the days out again ---- */
  function refreshDays() {
    var now = easternToday();
    if (now === today) { return; }
    today = now;
    drawCounts();
    markAhead();
    settleDates();
  }
  window.addEventListener('pageshow', refreshDays);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') { refreshDays(); }
  });

  /* ---- reading pages: keep the question in view while its answer is being read (narrow screens) ---- */
  var bar = document.querySelector('[data-keep-bar]');
  var readings = document.querySelectorAll('[data-reading]');
  if (bar && readings.length) {
    var barText = bar.querySelector('[data-keep-text]');
    var waiting = false;
    var update = function () {
      waiting = false;
      var current = null;
      for (var r = 0; r < readings.length; r++) {
        var question = readings[r].querySelector('[data-question]');
        if (question.getBoundingClientRect().bottom < 0 && readings[r].getBoundingClientRect().bottom > 160) {
          current = question;
        }
      }
      if (current) {
        if (barText.textContent !== current.textContent) { barText.textContent = current.textContent; }
        bar.setAttribute('data-on', '');
      } else {
        bar.removeAttribute('data-on');
      }
    };
    window.addEventListener('scroll', function () {
      if (!waiting) { waiting = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }
})();
