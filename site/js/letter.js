(() => {
  'use strict';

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
        button.textContent = 'Copied';
        status.className = 'sr-only copy-status';
        status.textContent = 'Copied';
        reset = window.setTimeout(() => {
          button.textContent = 'Copy letter';
          status.textContent = '';
        }, 3000);
      } else {
        button.textContent = 'Copy letter';
        status.className = 'copy-error copy-status';
        status.textContent = 'Could not copy. Select the text and copy it by hand.';
      }
    });
    button.hidden = false;
  }

  // site.js accepts one suggestion text plus email and honeypot fields.
  // This form needs its own adapter because it has several answers and no email field.
  const form = document.getElementById('letter-feedback');
  const submit = form.querySelector('[type="submit"]');
  const status = form.querySelector('[data-form-note]');
  const fields = form.elements;
  const replies = {
    'not-connected': 'This form is not connected yet, so nothing was sent or saved.',
    unconfirmed: 'We could not confirm this went through.',
    closed: 'This form has closed, so nothing was sent.',
    busy: 'Too many sends in the last hour, so this one was not sent. Please try again later.',
    error: 'Something went wrong, and nothing was sent. Please try again in a minute.'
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
    if (!fields.changed.value.trim()) fields.changed.setCustomValidity('Please write what changed, if anything.');
  });
  fields.changed.addEventListener('input', () => fields.changed.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.getAttribute('aria-disabled') === 'true') return;
    if (!fields.changed.value.trim()) {
      fields.changed.setCustomValidity('Please write what changed, if anything.');
      fields.changed.reportValidity();
      return;
    }
    const entry = suggestion();
    submit.setAttribute('aria-disabled', 'true');
    status.textContent = 'Sending…';
    try {
      const result = await window.Fo4o.sendSuggestion(entry);
      if (result && result.ok) {
        status.textContent = 'Thank you. Your feedback was sent.';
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
