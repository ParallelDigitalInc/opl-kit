/* OPL shell boot: runs in <head>, before the first paint, on every hub page (classic script, tiny, cached).
   - Present mode, and the hidden panel are on before anything draws, so arriving from another hub never
     flashes the docked panel.
   - A hub opened from another hub (a cross-document view transition, or a page the shell had ready in the background)
     is marked data-hubswitch for its first frames: css/shell.css then skips the hub's entrance, so it reads as the same app
     changing tabs, not a page loading. */
(function () {
  var d = document.documentElement;
  function apply() {
    try {
      d.toggleAttribute('data-present', sessionStorage.getItem('opl-present') === '1'); // per tab, as js/shell.js
      d.toggleAttribute('data-pres-hidden', localStorage.getItem('opl-pres-hidden') === '1');
    } catch (e) { /* private mode */ }
  }
  apply();
  addEventListener('pagereveal', function (e) {
    apply(); // a page readied in the background may have been built before the presenter changed these
    var from = window.navigation && navigation.activation && navigation.activation.from;
    if (e.viewTransition && from && from.url && /\/onboarding\//.test(new URL(from.url).pathname)) d.dataset.from = 'onboarding';
    var nav = performance.getEntriesByType('navigation')[0];
    var readied = !!(nav && nav.activationStart > 0);
    d.dataset.arrival = e.viewTransition ? 'transition' : readied ? 'readied' : 'load'; // how this hub arrived, for checking switches
    if (e.viewTransition) e.viewTransition.ready.catch(function () { d.dataset.arrival = 'transition skipped'; });
    if (e.viewTransition || readied) {
      d.dataset.hubswitch = '';
      var done = function () {
        var t0 = Date.now();
        (function check() {
          if (!document.querySelector('.is-entering') || Date.now() - t0 > 4000) {
            // the footer keeps .is-arriving for good: take it off first, so lifting the skip can't fade it in again
            Array.prototype.forEach.call(document.querySelectorAll('.is-arriving'), function (n) { n.classList.remove('is-arriving'); });
            document.querySelectorAll('.is-entering').forEach(function (n) { n.classList.remove('is-entering'); });
            delete d.dataset.hubswitch; return;
          }
          setTimeout(check, 100);
        })();
      };
      if (e.viewTransition) e.viewTransition.finished.then(done, done); else done();
    }
  });
})();
