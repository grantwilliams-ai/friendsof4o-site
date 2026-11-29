(function () {
  'use strict';
  var more = document.getElementById('more');
  if (!more) { return; }
  function open() {
    more.open = true;
    more.scrollIntoView({ block: 'start' });
    var s = more.querySelector('summary');
    if (s) { s.focus({ preventScroll: true }); }
  }
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest ? ev.target.closest('a[data-open-more]') : null;
    if (!a) { return; }
    ev.preventDefault();
    ev.stopPropagation();          // the shared menu script closes a menu on a click outside it
    open();
  }, true);
  if (window.location.hash === '#more') { open(); }
})();
