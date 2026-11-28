// Native disclosures work with scripts off. Keep deep links usable across a page load,
// a hash change, and a second click on a hash whose disclosure has since been closed.
(() => {
  function reveal(hash) {
    if (!hash) return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target) return;
    const entry = target.querySelector(':scope > details[data-fragment-fold]');
    if (entry) entry.open = true;
    let fold = target.closest('details');
    while (fold) {
      fold.open = true;
      fold = fold.parentElement?.closest('details');
    }
    if (entry || target.closest('details')) target.scrollIntoView({ block: 'start' });
  }
  reveal(location.hash);
  window.addEventListener('hashchange', () => reveal(location.hash));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link && link.hash && link.origin === location.origin &&
        link.pathname === location.pathname && link.search === location.search) {
      reveal(link.hash);
    }
  });
})();

// The archive reader, game, comparison and ballot insert verbatim answer tables
// after load. Use their own column headings for the narrow-screen card labels.
(() => {
  const tools = document.querySelector('.cassette-tool');
  if (!tools || !window.MutationObserver) return;
  function label(table) {
    const headings = table.tHead?.rows[0]?.cells;
    if (!headings) return;
    for (const body of table.tBodies) {
      for (const row of body.rows) {
        for (const cell of row.cells) {
          const heading = headings[cell.cellIndex];
          if (heading) cell.dataset.th = heading.textContent.trim();
        }
      }
    }
  }
  const tables = '.answer-text table';
  tools.querySelectorAll(tables).forEach(label);
  new MutationObserver(records => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        if (node.matches(tables)) label(node);
        node.querySelectorAll(tables).forEach(label);
      }
    }
  }).observe(tools, { subtree: true, childList: true });
})();
