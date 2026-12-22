(() => {
  const root = document.querySelector('.tt-example');
  if (!root) return;
  const swap = root.querySelector('#tt-swap');
  const cards = root.querySelector('#tt-cards');
  const controls = root.querySelector('.tt-switch');
  const buttons = [...controls.querySelectorAll('[data-voice]')];
  const readings = [...root.querySelectorAll('.tt-story')];
  let order = 'c16u_c00u';
  let voice = 'feb';
  function show() {
    for (const article of readings) {
      const active = article.dataset.order === order && article.dataset.edition === voice;
      article.hidden = !active;
      if (!active) article.querySelector('details').open = false;
    }
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.voice === voice));
  }
  swap.addEventListener('click', () => {
    order = order === 'c16u_c00u' ? 'c00u_c16u' : 'c16u_c00u';
    cards.append(cards.firstElementChild);
    show();
  });
  for (const b of buttons) b.addEventListener('click', () => {
    voice = b.dataset.voice;
    show();
  });
  show();
  root.setAttribute('data-interactive', '');
  controls.hidden = false;
  swap.hidden = false;
})();
