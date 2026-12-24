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
//   views    the views it is built for: 'mobile', 'desktop' or both. Desktop is the same page with ?view=desktop,
//            or the page at `dpath` when desktop is its own prototype
//   dpath    the desktop page, when it isn't the mobile page with ?view=desktop (a ported prototype)
//   also     other pages that belong to the hub (the presenter menu marks the hub on them)
//   nav      the mobile platform-nav key that opens it (Home / Business / Finance / Discover footer: data-to)
//   side     the desktop sidebar row that opens it (Finance desktop .dsk-nav__item data-side)
//   sides    more sidebar rows that open it, each at its own screen: { label: hash }
//   panel    false for pages with no presenter panel
//   ahead    false: not built ahead in the background from the other hubs (the landing page: 15 MB of imagery and 3D,
//            opened only from the hub menu)
//   start    the hub /app/ opens on (in the desktop view, the first hub built for desktop when the start hub isn't)
export const HUBS = [
  { id: 'landing', label: 'Landing page', icon: 'global', path: 'screens/landing-frame/', also: ['screens/landing/'], views: ['mobile', 'desktop'], ahead: false },
  // Onboarding (17 Dec): mobile prototype built from the "onboarding // 17 dec" frames. Desktop 19 Dec (?view=desktop,
  // screens/onboarding/desktop.js): Playground 8 Onboarding 29:1122, the form and the AI Mitra way through.
  { id: 'onboarding', label: 'Onboarding', icon: 'user-plus-rounded', path: 'screens/onboarding/', views: ['mobile', 'desktop'] },
  // Home, built in the kit: mobile 16 Dec, desktop 17 Dec (?view=desktop, screens/dashboard/desktop.js).
  // The BMR intro and first rank reveal (v3, 15 Dec, ported: ports/bmr-intro) is the dashboard's first visit.
  { id: 'home', label: 'Dashboard', icon: 'widget', path: 'screens/dashboard/', also: ['screens/bmr-intro/'], views: ['mobile', 'desktop'], nav: 'home', side: 'Dashboard', start: true },
  // Business analytics (Know your business), built in the kit 17 Dec from OPL's Business Analytics module: Business home
  // and Income tax returns (Overview, Ratios). GST, Bank, Analytics and BMR insights follow. Mobile only for now.
  // Desktop 20 Dec (?view=desktop, screens/business/desktop.js): BMR insights (with Analytics Insights), GST, ITR (was Taxes; client, 20 Dec) and Bank. `sides` opens it from the other
  // hubs' sidebars at the record each row names.
  { id: 'intelligence', label: 'Business analytics', icon: 'chart-2', path: 'screens/business/', views: ['mobile', 'desktop'], nav: 'business', side: 'BMR insights',
    sides: { 'BMR insights': 'bmr', GST: 'gst', ITR: 'itr', Bank: 'bank' } },
  { id: 'finance', label: 'Finance Hub', icon: 'banknote-2', path: 'screens/loan-application/', views: ['mobile', 'desktop'], nav: 'finance' },
  // Desktop: the go-live v2 prototype (15 Dec), with My network, Messages and My business (ported: ports/discovery-desktop)
  { id: 'discovery', label: 'Discovery Hub', icon: 'users-group-rounded', path: 'screens/discovery-hub/', dpath: 'screens/discovery-desktop/', views: ['mobile', 'desktop'], nav: 'grow', side: 'Discovery Hub' },
  // The business's own facts for the whole platform, opened from the account menu (js/account.js) in every desktop hub (24 Dec)
  { id: 'profile', label: 'Business profile', icon: 'buildings', path: 'screens/business-profile/', views: ['desktop'], ahead: false,
    // Settings is a page of its own there (24 Dec). Clearer sizes only: without them the sidebar row still says it's outside the prototype
    sides: globalThis.document?.documentElement.dataset.hier ? { Settings: 'settings' } : {} },
];

export const ready = (h) => !!(h.path || h.url);

/** Pages that run a ported prototype (js/port.js). Since 18 Dec their images are files, not text inside the page
 *  (desktop Discovery went from 2.6 MB to 425 KB), so they're built in the background like the other hubs; the shell
 *  opens them at the screen you left them on. */
export const PORTS = ['screens/bmr-intro/', 'screens/discovery-desktop/', 'screens/landing-frame/'];

/** Every page of a hub, from the kit root. */
export const pagesOf = (h) => [h.path, h.dpath, ...(h.also || [])].filter(Boolean);

/** A hub's address from the kit root, in `view` when the hub has it, else in the view it has. */
export function hubUrl(h, root, view = 'mobile', hash = '') {
  if (!h.path) return h.url;
  const u = new URL(view === 'desktop' && h.dpath ? h.dpath : h.path, root);
  // a hub whose desktop is its own page needs no ?view (the page is the view), so every link to it is the same address
  if (h.views.length > 1 && h.views.includes(view) && view === 'desktop' && !h.dpath) u.searchParams.set('view', 'desktop');
  if (hash) u.hash = hash;
  return u.href;
}
