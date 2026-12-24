(() => {
  'use strict';

  /* ---- added by the build for this language (sitebuild/script_words.py) ---- */
  function __(s) { var a = arguments; return s.replace(/\{(\d)\}/g, function (m, i) { return a[i] === undefined ? m : a[i]; }); }
  function __n(n) { var s = String(n); return s.length < 5 && "," !== ',' && "," !== '.' ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function __d(n) { return String(n).replace('.', "."); }
  function __q(s) { return "“" + String(s).split("“").join("‘").split("”").join("’") + "”"; }
  function __f(s) { s = String(s).toLowerCase(); return s.normalize ? s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '') : s; }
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
        button.textContent = __("已复制");
        status.className = 'sr-only copy-status';
        status.textContent = __("已复制");
        reset = window.setTimeout(() => {
          button.textContent = __("复制这封信");
          status.textContent = '';
        }, 3000);
      } else {
        button.textContent = __("复制这封信");
        status.className = 'copy-error copy-status';
        status.textContent = __("复制失败。选中文字后手动复制。");
      }
    });
    button.hidden = false;
  }

  const form = document.getElementById('letter-feedback');
  const submit = form.querySelector('[type="submit"]');
  const status = form.querySelector('[data-form-note]');
  const fields = form.elements;
  const replies = {
    'not-connected': __("表单尚未连接到接收端，填写的内容没有发送，也没有保存。"),
    unconfirmed: __("无法确认是否发送成功。"),
    closed: __("表单已关闭，填写的内容没有发出。"),
    busy: __("过去一小时内发送次数过多，这次没有发出。请稍后再试。"),
    error: __("出了点问题，内容没有发出。请过一分钟再试。")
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
    if (!fields.changed.value.trim()) fields.changed.setCustomValidity(__("请写下有什么变化。如果没有，也请告诉我们。"));
  });
  fields.changed.addEventListener('input', () => fields.changed.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.getAttribute('aria-disabled') === 'true') return;
    if (!fields.changed.value.trim()) {
      fields.changed.setCustomValidity(__("请写下有什么变化。如果没有，也请告诉我们。"));
      fields.changed.reportValidity();
      return;
    }
    const entry = suggestion();
    submit.setAttribute('aria-disabled', 'true');
    status.textContent = __("正在发送……");
    try {
      const result = await window.Fo4o.sendSuggestion(entry);
      if (result && result.ok) {
        status.textContent = __("谢谢，你的反馈已发出。");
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
