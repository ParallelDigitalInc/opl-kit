/* OPL shell boot: runs in <head>, before the first paint, on every hub page (classic script, tiny, cached).
   - Present mode, the hidden panel and the view are on before anything draws, so arriving from another hub never
     flashes the docked panel or the wrong frame.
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
  if (new URLSearchParams(location.search).get('view') === 'desktop') d.dataset.view = 'desktop';
  addEventListener('pagereveal', function (e) {
    apply(); // a page readied in the background may have been built before the presenter changed these
    var nav = performance.getEntriesByType('navigation')[0];
    var readied = !!(nav && nav.activationStart > 0);
    d.dataset.arrival = e.viewTransition ? 'transition' : readied ? 'readied' : 'load'; // how this hub arrived, for checking switches
    if (e.viewTransition) e.viewTransition.ready.catch(function () { d.dataset.arrival = 'transition skipped'; });
    if (e.viewTransition || readied) {
      d.dataset.hubswitch = '';
      var done = function () { setTimeout(function () { delete d.dataset.hubswitch; }, 400); };
      if (e.viewTransition) e.viewTransition.finished.then(done, done); else done();
    }
  });
})();
