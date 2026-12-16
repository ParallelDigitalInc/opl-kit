// The OPL platform: every hub in the one prototype link, in presenting order. js/shell.js reads this list for the hub
// menu in the presenter panel, the platform nav (mobile footer, desktop sidebar) and /app/, the link OPL gets.
//
// To add a hub: build it in screens/<folder>/ on the kit, add the shell to its index.html
// (<link rel="stylesheet" href="../../css/shell.css"> and <script type="module" src="../../js/shell.js"></script>),
// then add or fill its entry here. An entry with no `path` is not ready: it stays out of the menu, and the hubs'
// own "outside this prototype" toast still answers for it.
//
//   id       stable key, used in URLs and storage
//   label    as the presenter menu shows it
//   icon     Solar Linear name from js/icons.js
//   path     folder from the kit root, with a trailing slash; null until the hub is ready
//   url      instead of path, for a hub that still lives outside the kit (its own site): the nav opens it there
//   views    the views it is built for: 'mobile', 'desktop' or both. Desktop is the same page with ?view=desktop.
//   nav      the mobile platform-nav key that opens it (Home / Business / Finance / Grow footer: data-to)
//   side     the desktop sidebar row that opens it (Finance desktop .dsk-nav__item title)
//   panel    false for pages with no presenter panel (the landing page)
//   start    the hub /app/ opens on
export const HUBS = [
  { id: 'landing', label: 'Landing page', icon: 'global', path: 'screens/landing/', views: ['desktop'], panel: false },
  { id: 'onboarding', label: 'Onboarding', icon: 'user-plus-rounded', path: null, views: ['mobile'] },
  // For now (Shreya, 16 Dec): the BMR dashboard prototype, outside the kit. It opens on its intro, then the dashboard.
  // Swap url for path when the dashboard is built in the kit.
  { id: 'home', label: 'Dashboard', icon: 'widget', path: null, url: 'https://dashboard-intro-opl.vercel.app/', views: ['mobile', 'desktop'], nav: 'home', side: 'Dashboard' },
  { id: 'intelligence', label: 'Intelligence Hub', icon: 'round-graph', path: null, views: ['mobile'], nav: 'business', side: 'BMR insights' },
  { id: 'finance', label: 'Finance Hub', icon: 'banknote-2', path: 'screens/loan-application/', views: ['mobile', 'desktop'], nav: 'finance', start: true },
  { id: 'discovery', label: 'Discovery Hub', icon: 'course-up', path: 'screens/discovery-hub/', views: ['mobile'], nav: 'grow', side: 'Discovery Hub' },
];

export const ready = (h) => !!(h.path || h.url);

/** A hub's address from the kit root, in `view` when the hub has it, else in the view it has. */
export function hubUrl(h, root, view = 'mobile', hash = '') {
  if (!h.path) return h.url;
  const u = new URL(h.path, root);
  if (h.views.length > 1 && h.views.includes(view) && view === 'desktop') u.searchParams.set('view', 'desktop');
  if (hash) u.hash = hash;
  return u.href;
}
