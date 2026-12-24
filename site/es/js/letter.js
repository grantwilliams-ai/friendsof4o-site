(() => {
  'use strict';

  /* ---- added by the build for this language (sitebuild/script_words.py) ---- */
  function __(s) { var a = arguments; return s.replace(/\{(\d)\}/g, function (m, i) { return a[i] === undefined ? m : a[i]; }); }
  function __n(n) { var s = String(n); return s.length < 5 && " " !== ',' && " " !== '.' ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, " "); }
  function __d(n) { return String(n).replace('.', ","); }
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
        button.textContent = __("Copiado");
        status.className = 'sr-only copy-status';
        status.textContent = __("Copiado");
        reset = window.setTimeout(() => {
          button.textContent = __("Copiar carta");
          status.textContent = '';
        }, 3000);
      } else {
        button.textContent = __("Copiar carta");
        status.className = 'copy-error copy-status';
        status.textContent = __("No se pudo copiar. Selecciona el texto y cópialo a mano.");
      }
    });
    button.hidden = false;
  }

  const form = document.getElementById('letter-feedback');
  const submit = form.querySelector('[type="submit"]');
  const status = form.querySelector('[data-form-note]');
  const fields = form.elements;
  const replies = {
    'not-connected': __("Este formulario no está conectado, así que no se envió ni se guardó nada."),
    unconfirmed: __("No pudimos confirmar que se haya enviado."),
    closed: __("Este formulario ya cerró, así que no se envió nada."),
    busy: __("Hubo demasiados envíos en la última hora, así que este no se envió. Inténtalo de nuevo más tarde."),
    error: __("Algo falló y no se envió nada. Inténtalo de nuevo en un minuto.")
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
    if (!fields.changed.value.trim()) fields.changed.setCustomValidity(__("Cuéntanos qué cambió, si es que cambió algo."));
  });
  fields.changed.addEventListener('input', () => fields.changed.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.getAttribute('aria-disabled') === 'true') return;
    if (!fields.changed.value.trim()) {
      fields.changed.setCustomValidity(__("Cuéntanos qué cambió, si es que cambió algo."));
      fields.changed.reportValidity();
      return;
    }
    const entry = suggestion();
    submit.setAttribute('aria-disabled', 'true');
    status.textContent = __("Enviando…");
    try {
      const result = await window.Fo4o.sendSuggestion(entry);
      if (result && result.ok) {
        status.textContent = __("Gracias. Se enviaron tus comentarios.");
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
