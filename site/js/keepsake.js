/* The keepsakes' pages: the small example with two sides, and the Tarot's offline copy. */
(() => {
  'use strict';
  const id = (x) => document.getElementById(x);
  const swap = id('swap'), stage = id('stage');
  if (swap && stage) {
    const picks = [...stage.querySelectorAll('[data-pick]')];
    let side = 'a';
    const turn = (to) => {
      side = to;
      stage.classList.toggle('swapped', side === 'b');
      for (const el of document.querySelectorAll('[data-view]')) el.hidden = el.dataset.view !== side;
      for (const el of stage.querySelectorAll('[data-side]')) el.setAttribute('aria-hidden', String(el.dataset.side !== side));   // the painting underneath
      for (const el of picks) el.setAttribute('aria-pressed', String(el.dataset.pick === side));
    };
    swap.hidden = false;
    swap.addEventListener('click', () => turn(side === 'a' ? 'b' : 'a'));
    for (const el of picks) el.addEventListener('click', () => turn(el.dataset.pick));
  }

  // The Tarot's one file is larger than the host allows, so it is put together here from the deck's own files.
  const get = document.querySelector('button#get');
  if (!get) return;
  const AT = '/keepsakes/tarot/', NAME = 'The-GPT-4o-Tarot.html';
  const again = id('saveAgain');
  const show = (what) => { for (const el of document.querySelectorAll('[data-save]')) el.hidden = el.dataset.save !== what; };
  const encode = (arr) => {
    const a = [];
    for (let n = 0; n < arr.length; n += 24576) a.push(btoa(String.fromCharCode(...arr.subarray(n, n + 24576))));
    return a.join('');
  };
  get.hidden = false;
  get.addEventListener('click', async () => {
    if (again.href) { again.click(); return; }
    if (get.disabled) return;
    const abort = new AbortController();
    get.disabled = true;
    id('saveShare').textContent = '';
    show('busy');
    try {
      const r = await fetch(AT + 'download/parts.json', { signal: abort.signal });
      if (!r.ok) throw Error();
      const { seed, sizes, bytes } = await r.json();
      const data = Uint8Array.from(atob(seed), (c) => c.charCodeAt(0));
      const shell = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
      const tag = '<script id="bundle" type="application/json">';
      const page = shell.replace('@@deckTemplate@@', seed);
      const start = page.indexOf(tag + 'null');
      if (start < 0) throw Error();
      const keys = Object.keys(sizes), items = new Array(keys.length);
      let index = 0, total = 0;
      await Promise.all(Array.from({ length: 6 }, async () => {
        while (index < keys.length) {
          const i = index++, key = keys[i];
          const res = await fetch(AT + 'play/assets/' + key, { signal: abort.signal });
          if (!res.ok) throw Error();
          const arr = new Uint8Array(await res.arrayBuffer());
          if (arr.byteLength !== sizes[key]) throw Error();
          items[i] = new Blob([i ? ',' : '', JSON.stringify(key), ':"', encode(arr), '"']);
          const pct = Math.floor(++total / keys.length * 100);
          if (pct % 10 === 0) id('saveShare').textContent = pct + '%';
        }
      }));
      const out = new Blob([page.slice(0, start + tag.length), '{', ...items, '}', page.slice(start + tag.length + 4)], { type: 'text/html;charset=utf-8' });
      if (out.size !== bytes) throw Error();
      again.href = URL.createObjectURL(out);
      again.download = NAME;
      show('ready');
      again.click();
    } catch {
      abort.abort();
      show('failed');
    } finally { get.disabled = false; }
  });
})();
