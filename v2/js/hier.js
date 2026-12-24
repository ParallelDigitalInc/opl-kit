/* Hierarchy variations for review (22 Dec), desktop only: ?layout=current | sizes | order | mercury (Dashboard only).
   Runs in <head> before the first paint. The choice stays for the tab, so moving between hubs keeps the same variation.
     sizes: the same page, one lead figure, clearer steps between sizes, one filled button (css/hierarchy.css)
     order: the same sizes, with one block moved up (the hubs read window.OPL_LAYOUT) */
(function () {
  var d = document.documentElement; var all = ['current', 'sizes', 'order', 'mercury'];
  var l = new URLSearchParams(location.search).get('layout');
  try { if (all.indexOf(l) >= 0) sessionStorage.setItem('opl-layout', l); else l = sessionStorage.getItem('opl-layout'); } catch (e) { /* private mode */ }
  if (d.dataset.view !== 'desktop') l = 'current'; else if (all.indexOf(l) < 0) l = 'sizes'; // V2 opens on Clearer sizes
  // Discovery Hub has no 'order' variation: it shows the same sizes
  if (l === 'order' && /\/discovery-desktop\//.test(location.pathname)) l = 'sizes';
  window.OPL_LAYOUT = l;
  if (l === 'sizes' || l === 'order') d.dataset.hier = l;
  addEventListener('DOMContentLoaded', function () {
    var links = [].slice.call(document.querySelectorAll('[data-layout]'));
    var cur = links.some(function (a) { return a.dataset.layout === l; }) ? l : 'current';
    links.forEach(function (a) { if (a.dataset.layout === cur) a.setAttribute('aria-current', 'step'); });
  });
})();
