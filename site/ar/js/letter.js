(() => {
  'use strict';

  /* ---- added by the build for this language (sitebuild/script_words.py) ---- */
  function __(s) { var a = arguments; return s.replace(/\{(\d)\}/g, function (m, i) { return a[i] === undefined ? m : a[i]; }); }
  function __n(n) { var s = String(n); return s.length < 5 && "," !== ',' && "," !== '.' ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function __d(n) { return String(n).replace('.', "."); }
  function __q(s) { return "«" + String(s).split("«").join("“").split("»").join("”") + "»"; }
  function __f(s) { s = String(s).toLowerCase(); return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
  function __o(node, text, lang) {
    var p = node.nextElementSibling;
    if (!p || !p.hasAttribute('data-original')) {
      p = document.createElement('p');
      p.className = 'rd-q-original';
      p.setAttribute('data-original', '');
      node.parentNode.insertBefore(p, node.nextSibling);
    }
    p.hidden = !text;
    p.textContent = text || '';
    if (lang) { p.setAttribute('lang', lang); } else { p.removeAttribute('lang'); }
  }

  const source = document.getElementById('letter-text');

  // A local file or a denied clipboard permission may still allow a native copy.
  function legacyCopy(text, button) {
    const field = document.createElement('textarea');
    field.className = 'sr-only';
    field.readOnly = true;
    field.value = text;
    document.body.appendChild(field);
    try {
      field.select();
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
      button.focus({ preventScroll: true });
    }
  }

  for (const button of document.querySelectorAll('.copy-button')) {
    const status = button.parentElement.querySelector('.copy-status');
    let reset;
    button.addEventListener('click', async () => {
      window.clearTimeout(reset);
      const text = source.textContent;
      let copied = false;
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        copied = legacyCopy(text, button);
      }
      if (copied) {
        button.textContent = __("نُسخ النص");
        status.className = 'sr-only copy-status';
        status.textContent = __("نُسخ النص");
        reset = window.setTimeout(() => {
          button.textContent = __("نسخ الرسالة");
          status.textContent = '';
        }, 3000);
      } else {
        button.textContent = __("نسخ الرسالة");
        status.className = 'copy-error copy-status';
        status.textContent = __("تعذّر النسخ. يمكنك تحديد النص ونسخه يدويًا.");
      }
    });
    button.hidden = false;
  }

  const form = document.getElementById('letter-feedback');
  const submit = form.querySelector('[type="submit"]');
  const status = form.querySelector('[data-form-note]');
  const fields = form.elements;
  const replies = {
    'not-connected': __("هذه الاستمارة غير متصلة بخدمة الإرسال، لذا لم يُرسل شيء ولم يُحفظ شيء."),
    unconfirmed: __("لم نستطع التأكد من نجاح الإرسال."),
    closed: __("لم تعد هذه الاستمارة تستقبل الرسائل، لذا لم يُرسل شيء."),
    busy: __("بلغ عدد مرات الإرسال خلال الساعة الماضية الحدّ الأقصى، لذا لم يُرسل شيء هذه المرة. يرجى المحاولة لاحقًا."),
    error: __("حدث خطأ ولم يُرسل شيء. يرجى المحاولة مجددًا بعد دقيقة.")
  };

  function suggestion() {
    const answers = [document.querySelector('h1').textContent];
    for (const name of ['app', 'changed', 'rating', 'off']) {
      const field = fields.namedItem(name);
      const value = field.value.trim();
      if (!value) continue;
      const question = name === 'rating' ? form.querySelector('legend').textContent
        : field.labels[0].firstChild.textContent.trim();
      answers.push(question + '\n' + value);
    }
    return { text: answers.join('\n\n'), email: '', website: fields.website.value };
  }

  fields.changed.addEventListener('invalid', () => {
    if (!fields.changed.value.trim()) fields.changed.setCustomValidity(__("يرجى كتابة ما تغيّر، إن تغيّر شيء."));
  });
  fields.changed.addEventListener('input', () => fields.changed.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.getAttribute('aria-disabled') === 'true') return;
    if (!fields.changed.value.trim()) {
      fields.changed.setCustomValidity(__("يرجى كتابة ما تغيّر، إن تغيّر شيء."));
      fields.changed.reportValidity();
      return;
    }
    const entry = suggestion();
    submit.setAttribute('aria-disabled', 'true');
    status.textContent = __("جارٍ الإرسال…");
    try {
      const result = await window.Fo4o.sendSuggestion(entry);
      if (result && result.ok) {
        status.textContent = __("شكرًا لك. أُرسلت ملاحظاتك.");
        const current = suggestion();
        if (current.text === entry.text && current.website === entry.website) form.reset();
      } else {
        status.textContent = replies[result?.reason] || replies.error;
      }
    } catch {
      status.textContent = replies.unconfirmed;
    } finally {
      submit.removeAttribute('aria-disabled');
    }
  });
  submit.hidden = false;
  submit.disabled = false;
})();
