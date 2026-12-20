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
  // Which view a page is: ?view=desktop, or a hub's own desktop page (…-desktop/)
  function viewOf(u) { try { u = new URL(u, location.href); return u.searchParams.get('view') === 'desktop' || /-desktop\//.test(u.pathname) ? 'desktop' : 'mobile'; } catch (_) { return null; } }
  addEventListener('pagereveal', function (e) {
    apply(); // a page readied in the background may have been built before the presenter changed these
    // Mobile to desktop (or back) is not the same app changing tabs: the phone and the desktop canvas share a
    // transition name, so the old phone was stretched over the new desktop while it faded (18 Dec, "previous mobile
    // screen overlaps on desktop"). A change of view appears at once; hub to hub in one view keeps its transition.
    var from = window.navigation && navigation.activation && navigation.activation.from;
    if (e.viewTransition && from && from.url && viewOf(from.url) !== viewOf(location.href)) { e.viewTransition.ready.catch(function () {}); e.viewTransition.skipTransition(); d.dataset.arrival = 'view change'; return; }
    // Onboarding hands its badge over to the dashboard (flow.js handoff): a slower crossfade so it reads as one move
    if (e.viewTransition && from && from.url && /\/onboarding\//.test(new URL(from.url).pathname)) d.dataset.from = 'onboarding';
    var nav = performance.getEntriesByType('navigation')[0];
    var readied = !!(nav && nav.activationStart > 0);
    d.dataset.arrival = e.viewTransition ? 'transition' : readied ? 'readied' : 'load'; // how this hub arrived, for checking switches
    if (e.viewTransition) e.viewTransition.ready.catch(function () { d.dataset.arrival = 'transition skipped'; });
    if (e.viewTransition || readied) {
      d.dataset.hubswitch = '';
      // Lift the skip only once the hub has ended its entrance (no .is-entering left). Lifting it while the
      // hub still marks itself as entering switched those animations back on and they started again from nothing: the
      // page looked like it loaded a second time (18 Dec, "it refreshes itself once again").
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
