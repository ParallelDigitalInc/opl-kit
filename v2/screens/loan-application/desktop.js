// Finance Hub · desktop view (?view=desktop). Plan: PLAN-desktop.md · numbers: DESKTOP-SPEC.md (Figma 240:206743).
// app.js keeps the state, routes, presets and every data-act handler; this module only renders. Desktop markup emits
// the same data-act values, so one click handler drives both views and the flow can never fork. Desktop-only
// controls (sidebar toggle, sort and filter popovers, page tabs) are handled here and only change view state.
// Phase 1 (12 Dec): the shell (sidebar, top bar, page header + tabs) and Loans overview.

const q = new URLSearchParams(location.search);
const CANVAS = { w: [1024, 1280, 1440].includes(+q.get('w')) ? +q.get('w') : 1440, h: 900, full: q.get('h') === 'full' }; // ?w=1280 and ?h=full for review shots

let ctx;
const D = {}; // desktop screens, keyed by the mobile route name
const OVERVIEW = ['loans', 'home']; // desktop has no Finance Hub home: both show Loans overview

/* ---------------- Fallback and helpers ---------------- */
function fallback(route) {
  return page(route, `<div class="dsk-fallback"><div class="dsk-fallback__card">
    <p class="dsk-fallback__title">Not on desktop yet</p>
    <p class="dsk-fallback__body">This step is built for mobile. The desktop version comes in a later phase.</p>
    <a class="btn btn--secondary btn--md" href="${location.pathname}#${route}">Open in mobile view</a>
  </div></div>`);
}
const ic = (n, s = 16) => ctx.icon(n, s);
// AI prompt (Shreya, 12 Dec: the orb row read noisy): the bare four-petal mark, the question in quiet text, and an arrow
// that appears on hover. No orb, no glow, no band of its own (DESIGN.md: AI is subtle, no background).
const mitraRow = (question) => `<button type="button" class="dsk-ask" data-act="mitra" aria-label="Ask AI Mitra: ${question}"><img class="dsk-ask__mark" src="../../assets/img/ai-mitra.svg" width="16" height="16" alt=""><span class="dsk-ask__q">${question}</span>${ic('arrow-right')}</button>`;
const viewAll = (label, act, attrs = '') => `<button type="button" class="btn btn--link dsk-viewall" data-act="${act}" ${attrs}><span>${label}</span>${ic('alt-arrow-right')}</button>`;

/* ---------------- Shell: sidebar, top bar, page header + tabs ---------------- */
const NAV = [
  ['Know your business', [['home-angle', 'Dashboard'], ['round-graph', 'BMR insights'], ['money-bag-rupee', 'GST'], ['bill', 'ITR'], ['buildings', 'Bank']]],
  ['Get financing', [['banknote-2', 'Loans', 'loans'], ['hand-stars', 'Subsidies', 'subsidies'], ['pie-chart', 'Equity'], ['shield-star', 'Insurance']]],
  ['Grow business', [['shop-2', 'Discovery Hub'], ['feed', 'News']]],
];
const section = (route) => (route === 'subsidies' || route.startsWith('sub-') ? 'subsidies' : 'loans');
function navItem([icn, label, key], cur) {
  const act = key === 'loans' ? 'data-act="nav" data-to="loans"' : key === 'subsidies' ? 'data-act="home-subsidies"' : 'data-act="home-soon"';
  return `<button type="button" class="dsk-nav__item" ${act} ${key && key === cur ? 'aria-current="page"' : ''} data-side="${label}">${ic(icn, 18)}<span class="dsk-nav__txt">${label}</span></button>`;
}
// Sidebar (17 Dec, refs Mercury, Attio, Linear; 20 Dec): MSME47 on top with the hide button beside it; the owner's
// business moved to the right end of the top bar (short name; the legal name lives in its menu). Folded, the button moves to the top bar.
const navToggle = () => ctx.ui.iconButton({ name: 'sidebar-minimalistic', size: 'sm', className: 'dsk-navtog', label: ctx.S.dskNav ? 'Show sidebar' : 'Hide sidebar', attrs: { 'data-dact': 'nav-toggle' } });
const sidebar = (route) => `<aside class="dsk-nav" aria-label="Main">
    <div class="dsk-nav__head"><span class="dsk-brand" role="img" aria-label="MSME47"><span class="dsk-brand__mark" aria-hidden="true">47</span><span class="dsk-brand__name" aria-hidden="true">MSME47</span></span>${ctx.S.dskNav ? '' : navToggle()}</div>
    ${NAV.map(([label, items]) => `<nav class="dsk-nav__group" aria-label="${label}"><p class="dsk-nav__label">${label}</p>${items.map((it) => navItem(it, section(route))).join('')}</nav>`).join('')}
    <div class="dsk-nav__foot">${navItem(['headphones-round', 'Help & Support'])}${navItem(['settings', 'Settings'])}</div>
  </aside>`;
/* ---------------- Global search (Shreya, 12 Dec: the corner pill, kept over a sidebar row) ----------------
   A compact pill beside the sidebar toggle opens the search window (⌘K / Ctrl K): recent items first, then results
   grouped as Pages, Lenders, Schemes and Help. The window is proposed. */
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KEY = MAC ? '⌘K' : 'Ctrl K';
function searchIndex() {
  const { L, ALL, STATES, CENTRAL } = ctx;
  const schemes = [...(STATES?.Gujarat?.schemes || []), ...(CENTRAL || [])];
  return [
    ...[['Loans overview', 'widget', 'loans'], ['Loan offers', 'banknote-2', 'offers'], ['Compare loans', 'sidebar-minimalistic', 'compare'], ['Applications', 'clipboard-list', 'track'], ['Subsidies', 'hand-stars', 'subsidies']]
      .map(([t, icon, to]) => ({ g: 'Pages', t, icon, to })),
    ...ALL.map((id) => ({ g: 'Lenders', t: L[id].name, sub: `${L[id].type} · from ${L[id].rate.toFixed(2)}%`, img: `img/${L[id].img}`, to: 'offers' })),
    ...schemes.map((x) => ({ g: 'Schemes', t: x.name, sub: x.gov, icon: 'hand-stars', to: 'subsidies' })),
    ...[['Talk to an MSME47 expert', 'headphones-round', 'help'], ['How loan offers are matched', 'question-circle', 'help']].map(([t, icon, act]) => ({ g: 'Help', t, icon, act })),
  ];
}
const RECENT = ['SIDBI', 'Gujarat Textile Policy 2024', 'Loan offers'];
let pal = { q: '', i: 0 };
function palResults() {
  const all = searchIndex(); const q = pal.q.trim().toLowerCase();
  if (!q) return RECENT.map((t) => all.find((x) => x.t === t)).filter(Boolean).map((x) => ({ ...x, kind: { Pages: 'Page', Lenders: 'Lender', Schemes: 'Scheme', Help: 'Help' }[x.g], g: 'Recent' }));
  return all.filter((x) => `${x.t} ${x.sub || ''}`.toLowerCase().includes(q)).slice(0, 12);
}
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const hl = (t) => { const q = pal.q.trim(); if (!q) return esc(t); const i = t.toLowerCase().indexOf(q.toLowerCase()); return i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + q.length))}</mark>${esc(t.slice(i + q.length))}`; };
function palList() {
  const rs = palResults();
  if (!rs.length) return `<div class="dsk-pal__empty"><p>No matches for “${esc(pal.q)}”</p><span>Try a lender, a scheme or a page name.</span></div>`;
  let last = ''; pal.i = Math.min(pal.i, rs.length - 1);
  return rs.map((x, k) => {
    const head = x.g !== last ? `<p class="dsk-pal__group">${x.g}</p>` : ''; last = x.g;
    return `${head}<button type="button" class="dsk-pal__row" role="option" id="pal-${k}" data-dact="pal-go" data-id="${k}" aria-selected="${k === pal.i}">${x.img ? `<img class="dsk-pal__logo" src="${x.img}" alt="">` : `<span class="dsk-pal__icon">${ic(x.icon)}</span>`}<span class="dsk-pal__t"><span class="dsk-pal__name">${hl(x.t)}</span>${x.sub ? `<span class="dsk-pal__sub">${esc(x.sub)}</span>` : ''}</span>${k === pal.i ? `<span class="dsk-pal__enter" aria-hidden="true">↵</span>` : x.g === 'Recent' ? `<span class="dsk-pal__kind">${x.kind}</span>` : ''}</button>`;
  }).join('');
}
const palette = () => (ctx.S.dskPal ? `<div class="dsk-pal-scrim" data-dact="pal-close"><div class="dsk-pal" role="dialog" aria-modal="true" aria-label="Search">
    <label class="dsk-pal__field"><span class="dsk-pal__lead" aria-hidden="true">${ic('magnifer', 20)}</span><input type="text" placeholder="Search loans, lenders, schemes and pages" value="${esc(pal.q)}" data-pal-input role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant="pal-${pal.i}" autocomplete="off"><kbd class="dsk-kbd">Esc</kbd></label>
    <div class="dsk-pal__list" id="pal-list" role="listbox">${palList()}</div>
    <div class="dsk-pal__foot"><span><kbd class="dsk-kbd">↑</kbd><kbd class="dsk-kbd">↓</kbd> to move</span><span><kbd class="dsk-kbd">↵</kbd> to open</span></div>
  </div></div>` : '');
function palRefresh() { const l = ctx.app.querySelector('.dsk-pal__list'); if (l) l.innerHTML = palList(); ctx.app.querySelector('[data-pal-input]')?.setAttribute('aria-activedescendant', `pal-${pal.i}`); ctx.app.querySelector(`#pal-${pal.i}`)?.scrollIntoView({ block: 'nearest' }); }
function palOpen() { pal = { q: '', i: 0 }; ctx.S.dskPal = true; ctx.render(false); ctx.app.querySelector('[data-pal-input]')?.focus(); }
function palClose() { ctx.S.dskPal = false; ctx.render(false); }
function palGo(k) {
  const x = palResults()[k]; if (!x) return; ctx.S.dskPal = false;
  if (x.act === 'help') { ctx.render(false); ctx.toast('Calling an MSME47 expert is outside this prototype'); return; }
  if (x.to === 'compare') ctx.S.picked = new Set(ctx.S.compare);
  if (ctx.S.route === x.to) ctx.render(false); else ctx.go(x.to);
}

const topbar = () => `<header class="dsk-top">
    <div class="dsk-top__start">${ctx.S.dskNav ? navToggle() : ''}
    ${`<button type="button" class="dsk-searchpill" data-dact="pal-open" aria-keyshortcuts="${MAC ? 'Meta+K' : 'Control+K'}">${ic('magnifer')}<span>Search</span><kbd class="dsk-kbd">${KEY}</kbd></button>`}</div>
    <div class="dsk-top__acts">
      ${ctx.ui.iconButton({ name: 'headphones-round', label: 'Help & Support', attrs: { 'data-act': 'help' } })}
      ${ctx.ui.iconButton({ name: 'bell', label: 'Notifications', dot: true, attrs: { 'data-act': 'home-soon' } })}
      ${ctx.ui.iconButton({ name: 'chat-round-dots', label: 'Messages', dot: true, attrs: { 'data-act': 'home-soon' } })}
      <div class="dsk-lang" role="group" aria-label="Language"><button type="button" aria-pressed="true">EN</button><button type="button" aria-pressed="false" lang="hi" data-act="home-soon">हिं</button></div>
      <button type="button" class="dsk-acct" data-act="home-soon" aria-label="Switch business. Ratan Fabrics Pvt. Ltd.">${ctx.ui.avatar({ name: 'Ratan Fabrics', size: 'sm', src: '../../assets/img/ratan-fabrics.svg' })}<span class="dsk-acct__name">Ratan Fabrics</span>${ic('alt-arrow-down')}</button>
    </div>
  </header>`;
const TABS = [['overview', 'Overview', 'widget'], ['offers', 'Loan offers', 'banknote-2'], ['compare', 'Compare', 'sidebar-minimalistic'], ['track', 'Applications', 'clipboard-list'], ['loans', 'My loans', 'wallet-money']];
const tabOf = (route) => ({ home: 'overview', loans: 'overview', offers: 'offers', compare: 'compare', mine: 'loans' }[route] || (['track', 'citi', 'kfs-doc', 'nesl', 'nesl-handoff', 'confirming', 'sidbi', 'bob', 'sbi', 'hsbc'].includes(route) ? 'track' : null));
const tabs = (route) => ctx.ui.tabs({ label: 'Loans', selected: tabOf(route), items: TABS.map(([id, label, icon]) => ({ id, label, icon })) });

const tray = (route) => ctx.S.compare.size > 0 && ['home', 'loans', 'offers'].includes(route) && !['loading', 'error'].includes(ctx.S.ui);
// The shell never moves between routes; only the page content crossfades (old desktop rule, kept).
function page(route, body, { title = section(route) === 'loans' ? 'Loans' : 'Subsidies', cls = '', overlay = '' } = {}) {
  return `<section class="screen dsk ${cls} ${ctx.S.dskNav ? 'is-collapsed' : ''}">
    ${sidebar(route)}
    <div class="dsk-main body">
      ${topbar()}
      <div class="dsk-page ${tray(route) ? 'has-tray' : ''}">
        ${title ? `<div class="dsk-head"><h1 class="dsk-head__title">${title}</h1>${section(route) === 'loans' ? tabs(route) : ''}</div>` : ''}
        ${ctx.offline()}${body}
      </div>
    </div>
    ${tray(route) ? `<div class="dsk-tray">${ctx.compareTray()}</div>` : ''}
    ${palette()}${route === 'compare' ? drawer() : ''}${overlay}
  </section>`;
}

/* ---------------- Loans overview (Figma 240:206743) ---------------- */
const CATS = [['Collateral-free', (l) => l.collateral === 'Not needed'], ['Working capital', (l) => /working capital/i.test(l.type)], ['Term loan', (l) => /term loan/i.test(l.type)], ['Fee under 1%', (l) => l.fee < 1]];
const days = (l) => parseInt(l.days, 10);
const SORTS = [['rate', 'Lowest interest', (a, b) => a.rate - b.rate], ['amount', 'Highest amount', (a, b) => b.upto - a.upto], ['fee', 'Lowest fee', (a, b) => a.fee - b.fee], ['speed', 'Fastest money', (a, b) => days(a) - days(b)]];
const sortOf = () => SORTS.find(([k]) => k === (ctx.S.dsort || 'rate'));
function matches() {
  const { L, ALL, S } = ctx;
  const on = CATS.filter(([label]) => S.cats.has(label));
  return ALL.filter((id) => on.every(([, f]) => f(L[id]))).sort((a, b) => sortOf()[2](L[a], L[b]));
}

// Hero copy and icons as Shreya fixed them in Figma 321:23726 (12 Dec); sentence case per the copy rules.
// The figures come from the offers themselves, so they stay true when a lender changes (20 Dec: they still said 9.45% and
// "less than 1%" after SIDBI at 8.90% and fees up to 2% came in).
const HERO = { get amount() { return `Up to ${ctx.lakh(Math.max(...ctx.ALL.map((id) => ctx.L[id].upto)))}`; },
  get facts() { const v = ctx.ALL.map((id) => ctx.L[id]); const days = v.map((l) => l.days).sort((x, y) => parseInt(x, 10) - parseInt(y, 10))[0];
    return [['banknote', 'Processing fee', `From ${Math.min(...v.map((l) => l.fee))}%`], ['sale', 'Lowest interest', `From ${Math.min(...v.map((l) => l.rate)).toFixed(2)}%`], ['bolt', 'Fastest money', `In ${days.replace('–', ' to ')}`]]; } };
const card = (id) => ctx.offerCard(id);
// Hierarchy variations for review (22 Dec, js/hier.js): the first match carries the page's one filled button; 'order' moves My loans above the matches
const LAYOUT = window.OPL_LAYOUT || 'current';
const HIER = ['sizes', 'order'].includes(LAYOUT);
const leadCard = (id) => card(id).replace('btn--secondary', 'btn--primary');
// Top picks on Loan offers (Shreya, 13 Dec, Figma 349:29628: "such a treatment to build continuity with the pattern on the
// overview page… the same gradient from there"). The shared card, its lender head set on the Overview hero's sky (same
// gradient, same 35% veil, the same colour-dodge clouds, still here), inset 4 in the white card.
const pickCard = (id) => card(id)
  .replace('class="lcard ', 'class="lcard dsk-pick ')
  .replace('<div class="lcard__head">', '<div class="dsk-pick__body"><div class="dsk-pick__sky" aria-hidden="true"><i class="dsk-hero__cloud dsk-pick__cloud--a"></i><i class="dsk-hero__cloud dsk-pick__cloud--b"></i></div><div class="lcard__head">')
  .replace('<div class="lcard__figs">', '</div><div class="lcard__figs">'); // the shared mobile card (no "Lends up to" row since 5dd91a6)
const loading = () => ctx.S.ui === 'loading';
const skCard = () => `<article class="lcard dsk-skcard" aria-hidden="true">${ctx.sk('48px', 48, 'sk--round')}${ctx.sk('40%', 16)}${ctx.sk('60%', 12)}<div class="dsk-skcard__figs">${ctx.sk('30%', 24)}${ctx.sk('30%', 24)}</div>${ctx.sk('100%', 12)}${ctx.sk('100%', 12)}${ctx.sk('100%', 12)}</article>`;

// The cloud layer starts at the top of its loop, where the second pair sits on the Figma spots, and keeps the elapsed time, so a re-render resumes
// the drift instead of restarting it. Same approach as the mobile sky.
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
function hero() {
  return `<section class="dsk-hero" aria-labelledby="dsk-hero-t">
    <div class="dsk-hero__sky" aria-hidden="true"><div class="dsk-hero__drift" style="${drift(100, 0)}"><i class="dsk-hero__cloud dsk-hero__cloud--a"></i><i class="dsk-hero__cloud dsk-hero__cloud--b"></i><i class="dsk-hero__cloud dsk-hero__cloud--a2"></i><i class="dsk-hero__cloud dsk-hero__cloud--b2"></i></div></div>
    <div class="dsk-hero__head"><p class="dsk-hero__lbl" id="dsk-hero-t">Get a loan</p><p class="dsk-hero__fig">${loading() ? ctx.sk('200px', 36) : HERO.amount}</p></div>
    <div class="dsk-hero__glass">
      <div class="dsk-hero__facts">${HERO.facts.map(([icn, l, v]) => `<div class="dsk-fact"><span class="dsk-fact__icon">${ic(icn, 24)}</span><div><p class="dsk-fact__lbl">${l}</p><p class="dsk-fact__val">${loading() ? ctx.sk('96px', 20) : v}</p></div></div>`).join('')}</div>
      ${mitraRow('How do working capital loans work?')}
    </div>
  </section>`;
}
// CIBIL MSME Rank: the old desktop prototype's gauge (476:200254), kept with its microinteraction (Shreya, 12 Dec).
// Ten ranks × two bars sweep in, the needle springs from rank 1 to the rank, then the figure and label rise in.
// Hover on the settled gauge keeps the business's rank lit and steps the rest of the scale back.
// The rank gauge is shared with mobile (app.js cmrGauge / mountCmrGauge, 14 Dec: Shreya, "same gauge component from
// desktop. Why're you re-inventing"): one markup, one sweep, on the Overview card, My loans and the CMR sheet or drawer.
const cmr = () => {
  const seen = ctx.S.dskGauge; // the sweep plays once per visit to Overview; re-renders show it settled
  return `<section class="dsk-cmr" aria-labelledby="dsk-cmr-t">
    <header class="dsk-cmr__head"><h2 class="dsk-cmr__title" id="dsk-cmr-t">Bureau rank<button type="button" class="dsk-info" data-act="home-cmr" aria-label="Bureau rank details">${ic('info-circle')}</button></h2><p class="dsk-cmr__date">Updated 25 Sep 2026</p></header>
    <div class="dsk-cmr__body">${loading() ? ctx.sk('180px', 118) : ctx.cmrGauge(seen).replace('class="cgauge ', 'data-act="home-cmr" class="cgauge ')}</div>
    ${HIER ? '' : mitraRow('How can I improve my bureau rank?')}
  </section>`;
};
function mountGauge() { // the card's own once-per-visit sweep (S.dskGauge); called by after() on Overview and My loans
  const card = ctx.app.querySelector('.dsk-cmr'); if (!card?.querySelector('.cgauge')) return; // Overview's card is the BMR badge now
  ctx.mountCmrGauge(card, () => ctx.S.dskGauge, () => { ctx.S.dskGauge = true; });
}

function popover(kind) {
  const { S } = ctx;
  if (kind === 'sort') {
    return `<div class="dsk-pop" role="listbox" aria-label="Sort loans">${SORTS.map(([k, label]) => `<button type="button" role="option" class="dsk-pop__opt" data-dact="sort" data-id="${k}" aria-selected="${(S.dsort || 'rate') === k}"><span>${label}</span>${(S.dsort || 'rate') === k ? ic('check-circle-bold') : ''}</button>`).join('')}</div>`;
  }
  return `<div class="dsk-pop dsk-pop--filter" role="group" aria-label="Filter loans">
    <p class="dsk-pop__lbl">Loan type</p>${CATS.slice(1, 3).map(([l]) => ctx.ui.check({ label: l, checked: S.cats.has(l), attrs: { 'data-act': 'cat', 'data-id': l } })).join('')}
    <p class="dsk-pop__lbl">Terms</p>${[CATS[0], CATS[3]].map(([l]) => ctx.ui.check({ label: l, checked: S.cats.has(l), attrs: { 'data-act': 'cat', 'data-id': l } })).join('')}
    <div class="dsk-pop__foot"><button type="button" class="btn btn--ghost btn--sm" data-dact="cats-clear" ${S.cats.size ? '' : 'disabled'}><span>Clear all</span></button><span class="dsk-pop__count">${matches().length} of ${ctx.ALL.length} loans</span></div>
  </div>`;
}
// Clearer sizes: the Filters menu goes, it holds the same four choices as the chips beside it
function filterRow(lead = '') { // quick filters left (an amount chip leads on Loan offers), Filters then Sort right
  const { S } = ctx; const n = S.cats.size;
  return `<div class="dsk-filters">
      <div class="dsk-filters__chips">${lead}${CATS.map(([l]) => ctx.ui.chip({ label: l, selected: S.cats.has(l), attrs: { 'data-act': 'cat', 'data-id': l } })).join('')}</div>
      <div class="dsk-filters__menus">
        ${HIER ? '' : `<div class="dsk-popwrap"><button type="button" class="chip ${n ? 'is-selected' : ''}" data-dact="pop" data-id="filter" aria-haspopup="dialog" aria-expanded="${S.dpop === 'filter'}">${ic('filter')}<span>Filters${n ? ` · ${n}` : ''}</span>${ic('alt-arrow-down')}</button>${S.dpop === 'filter' ? popover('filter') : ''}</div>`}
        <div class="dsk-popwrap"><button type="button" class="chip" data-dact="pop" data-id="sort" aria-haspopup="listbox" aria-expanded="${S.dpop === 'sort'}">${ic('sort')}<span><span class="dsk-dim">Sort by</span> <b>${sortOf()[1]}</b></span>${ic('alt-arrow-down')}</button>${S.dpop === 'sort' ? popover('sort') : ''}</div>
      </div>
    </div>`;
}
function matchesSection() {
  // Clearer sizes (22 Dec): no filter row here. Five loans need no filters, and Loan offers has them; so the overview always
  // shows the three lowest rates, whatever is picked on Loan offers
  const { S, L, ALL } = ctx; const ids = HIER ? [...ALL].sort((a, b) => L[a].rate - L[b].rate) : matches(); const n = HIER ? 0 : S.cats.size;
  const empty = S.ui === 'empty' || (!ids.length && !loading());
  const grid = loading() ? skCard() + skCard() + skCard()
    : empty ? `<div class="dsk-empty">${ctx.ui.empty({ iconName: 'magnifer', title: S.ui === 'empty' ? 'No loan offers yet' : 'No loans match these filters', body: S.ui === 'empty' ? 'We’ll show offers here once lenders have looked at your business profile.' : 'Try removing a filter to see more lenders.', action: S.ui === 'empty' ? '' : ctx.ui.button({ label: 'Clear filters', variant: 'secondary', size: 'sm', attrs: { 'data-dact': 'cats-clear' } }) })}</div>`
    : ids.slice(0, 3).map((id, i) => (HIER && !i ? leadCard(id) : card(id))).join('');
  return `<section class="dsk-sec" aria-labelledby="dsk-matches-t">
    <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dsk-matches-t">Top loan matches<span class="dsk-count dsk-sec__count">${n ? ids.length : ALL.length}</span></h2>${viewAll('View all', 'nav', 'data-to="offers"')}</div>
    ${HIER ? '' : filterRow()}
    <div class="dsk-grid3 ${empty ? 'is-empty' : ''}">${grid}</div>
  </section>`;
}

// Debt profile, repayment trend and term loans: figures as drawn in 240:206743 (debt figures await a ruling, PLAN §6.6).
// Debt profile: the three blocks, neutral surfaceContainerLow (Shreya, 12 Dec). Figures as drawn in 240:206743.
// Debt profile, Term loans and the repayment trend read the shared portfolio (app.js PORT, 14 Dec), so they agree with
// My loans; same shapes as before. Set in mount().
let DEBT = [];
// Term loans (Shreya, 12–13 Dec): the tile is the due date (the Figma layer is named "date"), every row is a monthly EMI
// ("/mo"; no "Monthly EMI" line, the loan detail says that), and a payment due today is flagged in warning.
let TERM = [];
// Monthly repayment trend: proposed sample data, Apr 2026 to Mar 2027, in rupees per month. Dec 2026 is today's (12 Dec, as on mobile):
// ₹65,171 (as drawn); later months are scheduled EMIs. Hover, drag or use the arrow keys to read a month.
let TREND = [];
let TODAY = 8;
const TW = 540; const TH = 104; const TTOP = 16; // viewBox; the line stays TTOP below the top so the peak is never clipped
function trendPoints() {
  const vals = TREND.map((t) => t[2]); const lo = Math.min(...vals) * 0.8; const hi = Math.max(...vals);
  return TREND.map((t, i) => [(i / (TREND.length - 1)) * TW, TTOP + (1 - (t[2] - lo) / (hi - lo)) * (TH - TTOP - 12)]);
}
function smooth(pts) { // Catmull-Rom to cubic Bézier, gentle tension
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]; const p1 = pts[i]; const p2 = pts[i + 1]; const p3 = pts[i + 2] || p2; const k = 6;
    d += ` C${p1[0] + (p2[0] - p0[0]) / k},${p1[1] + (p2[1] - p0[1]) / k} ${p2[0] - (p3[0] - p1[0]) / k},${p2[1] - (p3[1] - p1[1]) / k} ${p2[0]},${p2[1]}`;
  }
  return d;
}
const trendChart = () => {
  const pts = trendPoints(); const line = smooth(pts);
  return `<div class="dsk-trend__chart" tabindex="0" role="slider" aria-label="Monthly repayment" aria-valuemin="0" aria-valuemax="${TREND.length - 1}" aria-valuenow="${TODAY}" aria-valuetext="">
    <svg class="dsk-trend__svg" viewBox="0 0 ${TW} ${TH}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="dsk-trend-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="dsk-trend__stop-a"/><stop offset="1" class="dsk-trend__stop-b"/></linearGradient></defs>
      <path class="dsk-trend__fill" d="${line} L${TW},${TH} L0,${TH} Z"/><path class="dsk-trend__line" d="${line}"/>
    </svg>
    <span class="dsk-trend__rule" aria-hidden="true"></span><span class="dsk-trend__pin" aria-hidden="true"></span>
    <span class="dsk-trend__tip" aria-hidden="true"><b></b><span></span></span>
    <div class="dsk-trend__months" aria-hidden="true">${TREND.map((t, i) => (i % 3 === 0 || i === TREND.length - 1 ? `<span style="left:${(i / (TREND.length - 1)) * 100}%">${t[0]} ’${t[1]}</span>` : '')).join('')}</div>
  </div>`;
};
function mountTrend() {
  const el = ctx.app.querySelector('.dsk-trend__chart[role="slider"]'); if (!el || el.dataset.on) return;
  el.dataset.on = '1';
  const pts = trendPoints(); const svg = el.querySelector('svg');
  const [rule, pin, tip] = ['.dsk-trend__rule', '.dsk-trend__pin', '.dsk-trend__tip'].map((q2) => el.querySelector(q2));
  const show = (i) => {
    const w = el.clientWidth; const sh = svg.clientHeight; const top = el.clientHeight - sh - 32; // 32: the month band
    const x = (pts[i][0] / TW) * w; const y = top + (pts[i][1] / TH) * sh;
    const [m, yy, amt] = TREND[i]; const when = i === TODAY ? 'This month' : i > TODAY ? 'Scheduled' : 'Paid';
    rule.style.left = `${x}px`; rule.style.top = `${y}px`; pin.style.left = `${x}px`; pin.style.top = `${y}px`;
    pin.classList.toggle('is-future', i > TODAY);
    tip.style.left = `${Math.min(Math.max(x, 56), w - 56)}px`; tip.style.top = `${y}px`; // kept inside the card
    tip.querySelector('b').textContent = ctx.inr(amt); tip.querySelector('span').textContent = `${m} ’${yy} · ${when}`;
    el.setAttribute('aria-valuenow', i); el.setAttribute('aria-valuetext', `${m} 20${yy}, ${ctx.inr(amt)}, ${when.toLowerCase()}`);
    el.dataset.i = i;
  };
  const at = (e) => { const r = el.getBoundingClientRect(); const z = r.width / el.clientWidth || 1; return Math.round(((e.clientX - r.left) / z / el.clientWidth) * (TREND.length - 1)); };
  el.addEventListener('pointermove', (e) => show(Math.min(TREND.length - 1, Math.max(0, at(e)))));
  el.addEventListener('pointerleave', () => show(TODAY));
  el.addEventListener('keydown', (e) => {
    const i = +el.dataset.i; const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: TREND.length - 1 }[e.key];
    if (to == null) return; e.preventDefault(); show(Math.min(TREND.length - 1, Math.max(0, to)));
  });
  show(TODAY);
}
// Debt profile on Overview (EOD sync, 15 Dec: Nehal, "monthly repayment plan aap idhar bhi dikha rahe ho"; Shreya, "out of
// context here… the most important numbers, then View all"). Only My loans' own summary figures (the same PORT values,
// so the two pages agree) and View all. The repayment trend and the Term loans list live on My loans.
const debtSection = () => { const P = ctx.PORT; const active = P.LOANS.filter((l) => P.state(l) !== 'closed').length;
  const figs = [[ctx.oweLakh(), 'Total outstanding'], [active, 'Active loans'], [ctx.inr(P.emiNow()), 'Monthly EMIs'], [ctx.inr(P.free), 'Available credit limit']];
  return `<section class="dsk-sec" aria-labelledby="dsk-debt-t">
    <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dsk-debt-t">Debt profile</h2>${viewAll('View all', 'to-mine')}</div>
    <div class="dsk-grid4">${figs.map(([v, l]) => `<button type="button" class="dsk-debt dsk-debt--plain" data-act="to-mine"><span><span class="dsk-debt__fig">${loading() ? ctx.sk('80px', 24) : v}</span><span class="dsk-debt__lbl">${l}</span></span></button>`).join('')}</div>
  </section>`; };

const owed = () => (loading() ? ctx.sk('100%', 72) : ctx.mlEntry(true));
D.loans = () => page('loans', ctx.S.ui === 'error'
  ? `<div class="state dsk-state"><span class="state__icon state__icon--err">${ic('danger-circle', 28)}</span><h2>Couldn’t load your loans</h2><p>Check your connection and try again.</p>${ctx.ui.button({ label: 'Try again', variant: 'secondary', attrs: { 'data-act': 'home-retry' } })}</div>`
  : `<div class="dsk-row">${hero()}${mineBmr(true)}</div>${LAYOUT === 'order' ? `${owed()}${matchesSection()}` : `${matchesSection()}${owed()}`}`); // the Debt profile widget repeated My loans; a small entry point instead (16 Dec) // BMR beside the hero, not the CIBIL MSME Rank card (EOD sync, 15 Dec: "yahan BMR karna hai"; OPL wants BMR highlighted)

/* ---------------- My loans (14 Dec) ----------------
   Shreya, 14 Dec: "We haven't build the debt profile page I remembered (My Loans page)… Let's start with desktop".
   Order as in OPL Reviews 1296:35640 (her: "I like the page layout"): what you owe and your CMR, the reminder card,
   all loans, then EMIs, limits and what affects your CMR, in today's DS. It reads the shared portfolio (ctx.PORT), the
   same figures as Overview's Debt profile, Term loans and repayment trend, and reuses Overview's sky card, CMR gauge
   and trend chart, so the dashboard's graph connects back here. No account or application numbers (confidential). */
// Debt profile v3 (Shreya, 15 Dec): the story in order, on the blocks mobile uses (app.js dpHealth, dpNeeds, dpEmis,
// dpLines, dpEnd), so both views tell it the same way. Where I stand → how lenders see me → what needs me → EMIs →
// credit lines → when it ends. The hero carries the split as one line (no chart) and the source behind the ⓘ.
// The hero is the Loans / Subsidies hero (Shreya, 15 Dec: "Use our layout from Loans / subsidies for this part (without
// icon)"): the sky card, label and figure, and the white facts row. Desktop has the room for four facts.
// Slimmed (Shreya, 16 Dec: "No need to say 9 months old, bureau rank… Refresh can be kept somewhere else. Card height needs
// to reduce quite a bit. We've so much going on"): the bureau date and Refresh sit quietly at the top right of the sky,
// the grey band is gone. Then: "Remove across 4 active loans… The line chart visualization can be kept only for Monthly
// EMIs and available like we're doing in mobile": the two-part bar runs under the two figures with its key on their
// columns, as mobile's summary card. About 426px before, about 290 now.
const mineSource = () => { const f = ctx.S.bureauFresh; const B = ctx.BUREAU;
  return `<div class="dsk-hero__src"><p>${f ? `Bureau report updated ${B.fresh}` : `Bureau report from ${B.asOn}`}</p>${f ? `<p>Next refresh from ${B.next}</p>`
    : ctx.ui.button({ label: 'Refresh', variant: 'secondary', size: 'sm', iconLeft: 'refresh', attrs: { 'data-act': 'bureau-open' } })}</div>`; };
const mineHero = () => { const P = ctx.PORT;
  const facts = [['Monthly EMIs', ctx.inr(P.emiNow())], ['Available credit limit', HIER ? `₹${+(P.free / 1e5).toFixed(2)} Lakh` : ctx.inr(P.free)]];
  return `<section class="dsk-hero dsk-hero--dp" aria-labelledby="dsk-owe-t">
    <div class="dsk-hero__sky" aria-hidden="true"><div class="dsk-hero__drift" style="${drift(100, 0)}"><i class="dsk-hero__cloud dsk-hero__cloud--a"></i><i class="dsk-hero__cloud dsk-hero__cloud--b"></i><i class="dsk-hero__cloud dsk-hero__cloud--a2"></i><i class="dsk-hero__cloud dsk-hero__cloud--b2"></i></div></div>
    <div class="dsk-hero__head dsk-hero__head--row"><div class="dsk-hero__headl"><p class="dsk-hero__lbl" id="dsk-owe-t">Total outstanding</p><p class="dsk-hero__fig">${loading() ? ctx.sk('200px', 36) : ctx.rollFig(ctx.oweLakh())}</p></div>${mineSource()}</div>
    <div class="dsk-hero__glass"><div class="dsk-hero__facts">${facts.map(([l, v]) => `<div class="dsk-fact"><div><p class="dsk-fact__lbl">${l}</p><p class="dsk-fact__val">${loading() ? ctx.sk('96px', 20) : v}</p></div></div>`).join('')}</div>
      ${mitraRow('How is my total outstanding worked out?')}</div>
  </section>`; };
const dpCard = (id, title, body, extra = '') => `<section class="dsk-card dsk-dp" aria-labelledby="dsk-dp-${id}"><div class="dsk-dp__head"><h2 class="dsk-dp__t" id="dsk-dp-${id}">${title}</h2>${extra}</div>${body}</section>`;
// BMR beside Total outstanding, as the CIBIL MSME Rank card sits beside the hero on Loans (Shreya, 15 Dec): the same
// card (title band, the mark, one AI question), with the BMR badge where the gauge was.
// On My loans the card also holds the three insights (Shreya, 16 Dec: "u dun find issues in the space...?": the card was a
// badge in a mostly empty column, and BMR came back as its own section lower down). One place for BMR: the badge, what
// shapes it, the question for AI Mitra. Overview keeps the plain card (its hero row is shorter).
const mineBmr = (settled = false, insights = false) => `<section class="dsk-cmr dsk-dp-bmrcard ${insights ? 'dsk-dp-bmrcard--full' : ''}" aria-labelledby="dsk-bmr-t">
    <header class="dsk-cmr__head"><h2 class="dsk-cmr__title" id="dsk-bmr-t">${ctx.ui.bmrLogo()}<button type="button" class="dsk-info" data-act="bmr-open" aria-label="Score breakdown">${ic('info-circle', 16)}</button></h2></header>
    <div class="dsk-cmr__body"><button type="button" class="dp-bmrsec__b" data-act="bmr-open" aria-label="Your BMR is 1, excellent. Score breakdown">${ctx.bmrBadge('Excellent', '', settled || ctx.S.bmrSeen ? '' : 'is-pending')}</button></div>
    ${insights ? `<div class="dsk-dp-bmrlist" aria-label="What shapes your BMR">${ctx.dpGauges()}</div>` : ''}
    ${mitraRow(HIER ? 'How do I keep it?' : 'How can I improve it?')}
  </section>`;
// One nudge in place of the Needs action panel (Shreya, 15 Dec): "Review your EMIs", one CTA. The review goes through
// the EMIs one at a time (SHEETS.emiReview); the nudge leaves once it's done.
const mineNudge = () => { const n = ctx.untracked().length; return n ? `<section class="dsk-card dsk-mine-remind dsk-dp-nudge" aria-labelledby="dsk-nudge-t">
    <span class="dsk-mine-remind__i" aria-hidden="true">${ic('pen-2', 20)}</span>
    <div class="dsk-mine-remind__txt"><h2 class="dsk-dp__t" id="dsk-nudge-t">Review your EMIs</h2><p>${n} of ${ctx.PORT.LOANS.length} loans not tracked yet. Add lender details to confirm repayments and get due-date reminders.</p></div>
    <div class="dsk-dp-nudge__acts">${ctx.ui.button({ label: 'Review', variant: 'primary', size: 'md', attrs: { 'data-act': 'rv-open' } })}</div>
  </section>` : ''; };
// 16 Dec (Shreya): "Remove BMR for now… Keep CMR on the side like we had before, but subtle… AI Mitra option to be added
// for being able to ask questions on my loan in the top section… an option for card view vs table view for the EMIs and
// Credit Lines". A first pass put an AI Mitra card and a CMR pill beside the hero: "This looks really off… Use CMR widget
// we previously had no". So the side is the CIBIL MSME Rank card as on Overview (cmr()), and AI Mitra is one question
// row inside the hero, as Overview's hero has. mineBmr stays for Overview.
const loanView = () => ctx.S.loanView || 'cards';
const viewSwitch = () => `<div class="dp-seg dsk-vsw" role="radiogroup" aria-label="Show loans as">${[['cards', 'Cards', 'widget'], ['table', 'Table', 'hamburger-menu']].map(([id, t, i]) => `<button type="button" role="radio" aria-checked="${loanView() === id}" class="${loanView() === id ? 'is-on' : ''}" data-act="loan-view" data-id="${id}">${ic(i)}<span>${t}</span></button>`).join('')}</div>`;
// The table view (Shreya, 16 Dec: "Make a minimal table view of this. Clean I need"): the cards' content, one line a
// loan. No payment dots, no sub-labels under the figures, no row dividers: one hairline under the header, the row lights
// on hover and opens the loan. Both tables share column widths, so EMIs and credit lines line up.
// The table view, on the Discovery Hub table (OPL Reviews, "What you sell" 229:1636; Shreya, 16 Dec: "This is the crappiest
// table with zero delight. We literally have a table component as well in Discovery Hub"): a bordered card, a 36px header,
// 60px rows with hairlines, the logo with title and subtext, the figure with a small unit, a status pill with a dot, the
// row's overflow, and a summary footer in place of the pager. One table for all four loans (no "EMIs" / "Credit lines"
// labels): each column holds both kinds, the small unit says which. SemiBold in the Figma is Medium here (two weights).
const mineTable = () => { const P = ctx.PORT; const lak = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
  // Final clean-up (Shreya, 16 Dec): outstanding and the sanctioned amount in their own columns; no interest figure, no
  // "Renew soon"; the payment dots under the count, quiet; "Confirm lender"; "–" where a value isn't known.
  const status = (x) => x.t ? ['Tracked', 'ok'] : ['Confirm lender', 'warn']; // no hint of a statement match until the owner opens the loan
  const rows = P.LOANS.map((l) => { const x = ctx.mlParts(l); const T = x.T; const [st, tone] = status(x);
    const pay = l.emi ? `<b class="dsk-dt__n">${ctx.inr(ctx.PORT.emiOf(l))}</b>` : T.kind === 'Varies' ? '<span class="dsk-dt__soft">Varies</span>' : '<span class="dsk-dt__soft">–</span>';
    const due = !x.dueDay ? '<span class="dsk-dt__soft">–</span>' : x.today ? '<span class="dsk-dt__warn">Today</span>' : `<span>${x.dueDay}</span>`;
    const left = x.h.length - x.ok;
    const hist = `<span class="dsk-dt__hist">${left ? `<span class="dsk-dt__warn">${left} to check</span>` : `<span>${x.ok} ${x.t ? 'paid' : 'found'}</span>`}${ctx.histDots(l).replace('class="dp-hist"', 'class="dp-hist dp-hist--quiet"')}</span>`;
    return `<tr data-act="loan-edit" data-id="${l.id}">
      <th scope="row"><span class="dsk-dt__who"><span class="dsk-dt__mark">${x.mark}</span><span class="dsk-dt__name"><b><span class="dsk-dt__nm">${x.nm}</span><span class="dsk-dt__ac">••${T.acct}</span></b>${x.t ? `<small>${x.t.lender}</small>` : HIER ? '' : '<small>Lender not confirmed</small>'}</span></span></th>
      <td class="is-num"><b class="dsk-dt__n">${lak(l.owed)}</b></td><td class="is-num"><span class="dsk-dt__reg">${lak(l.emi ? T.sanc : l.limit)}</span></td><td class="is-num">${pay}</td><td>${due}</td><td><span class="dsk-dt__reg">${T.matures}</span></td><td>${hist}</td><td><span class="dsk-dt__st dsk-dt__st--${tone}">${st}</span></td>
      <td class="is-act"><button type="button" class="dsk-dt__more" data-act="loan-edit" data-id="${l.id}" aria-label="${x.label}: ${x.nm}, account ending ${T.acct}">${ic('alt-arrow-right')}</button></td></tr>`; }).join('');
  return `<div class="dsk-dt">
    <div class="dsk-dt__scroll"><table class="dsk-dt__t" aria-label="Your loans">
      <colgroup><col><col class="dsk-dt__c-o"><col class="dsk-dt__c-s"><col class="dsk-dt__c-m"><col class="dsk-dt__c-due"><col class="dsk-dt__c-end"><col class="dsk-dt__c-hist"><col class="dsk-dt__c-st"><col class="dsk-dt__c-act"></colgroup>
      <thead><tr><th scope="col">Loan</th><th scope="col" class="is-num">Outstanding</th><th scope="col" class="is-num">Sanctioned</th><th scope="col" class="is-num">Monthly</th><th scope="col">Due</th><th scope="col">Ends</th><th scope="col">${ctx.HIST_M[0]}–${ctx.HIST_M[3]}</th><th scope="col">Status</th><th scope="col"><span class="sr-only">Open</span></th></tr></thead>
      <tbody>${rows}</tbody></table></div>
  </div>`; };
// Clearer sizes, My loans (23 Dec). Shreya: "Page looks AI made". What did it: one kit (icon circle, label over value, tag,
// arrow) repeated in full-width boxes. Redrawn on what real debt pages share (Rocket Money, Copilot, Mercury): one plain
// list with the amount at the right, and a side column for the to-do and the split.
const mineRow = (l) => { const x = ctx.mlParts(l); const T = x.T; const lak = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`; const left = x.h.length - x.ok;
  // the platform's own labels and figures, not sentences (Shreya, 23 Dec: "that's not how we write")
  const [lbl, val] = l.emi ? ['Monthly EMI', ctx.inr(ctx.PORT.emiOf(l))] : ['Available credit limit', lak(l.limit - l.owed)];
  // one short label and value for what needs attention next, in its own column
  const [dl, dv, warn] = x.today ? ['Due', 'Today', 1] : left ? [left > 1 ? 'Payments' : 'Payment', `${left} to check`, 1] : T.soon ? ['Renew by', T.matures.replace(/ \d{4}$/, ''), 1]
    : x.dueDay ? [{ bill: 'Bill due', interest: 'Interest due' }[x.dueWhat] || 'Due', x.dueDay, 0] : ['Due', '–', 0];
  const fact = (a, b, c = '') => `<div><p class="mlist__lbl">${a}</p><p class="mlist__val ${c}">${b}</p></div>`;
  return `<li class="mlist__row">
      <div><h3><button type="button" class="mlist__open" data-act="loan-edit" data-id="${l.id}">${x.nm}</button></h3><p>${x.t ? `${x.t.lender} ` : ''}••${T.acct}</p></div>
      ${fact(lbl, val)}${fact(dl, dv, warn ? 'is-warn' : '')}
      <p class="mlist__amt">${lak(l.owed)}</p></li>`; };
const mineList = () => { const P = ctx.PORT; const n = ctx.untracked().length;
  // no List/Table switch: the list already reads as the table did (Shreya, 23 Dec); the extra columns are in each loan's panel
  // the nudge is about these loans, so it sits on their list (Shreya, 23 Dec: "Add / Review nudge is correlated to the loan listing no")
  const todo = `<div class="mtodo ${n ? '' : 'is-ok'}"><p>${n ? `<b>${n} ${n > 1 ? 'loans need' : 'loan needs'} a lender.</b> Add ${n > 1 ? 'them' : 'it'} to get due-date reminders.` : '<b>All loans tracked.</b> Reminders go out 3 days before each due date.'}</p>${n ? ctx.ui.button({ label: 'Review', variant: 'primary', size: 'sm', attrs: { 'data-act': 'rv-open' } }) : ''}</div>`;
  const list = `<section class="dsk-card mlist" aria-labelledby="dsk-dp-loans"><div class="dsk-dp__head"><h2 class="dsk-dp__t" id="dsk-dp-loans">Your loans</h2></div>
        ${todo}
        <div class="mlist__cols" aria-hidden="true"><span>Loan</span><span>Outstanding</span></div>
        <ul>${P.LOANS.map(mineRow).join('')}</ul></section>`;
  const split = `<section class="dsk-card msplit" aria-labelledby="dsk-bd-t"><h2 class="dsk-dp__t" id="dsk-bd-t">Total outstanding by loan</h2><div class="msplit__body">${ctx.mlRing()}
      <ul>${P.LOANS.map((l) => `<li><i class="dp-sw dp-sw--${l.id}" aria-hidden="true"></i><span>${P.name(l)}</span><b>${Math.round((l.owed / P.owed) * 100)}%</b></li>`).join('')}</ul></div></section>`;
  return `<div class="mgrid">${list}<div class="mside">${split}</div></div>`; };
const mineLoans = () => { const P = ctx.PORT; const cards = loanView() === 'cards';
  // "Your loans as a title will be outside the table too" (Shreya, 16 Dec): in both views the title, the switch and the
  // nudge sit on the page; the cards, or the one table, carry the surface.
  return `<section class="dsk-dp-loans dsk-dp-loans--open" aria-labelledby="dsk-dp-loans">
        <div class="dsk-dp__head"><h2 class="dsk-dp__t" id="dsk-dp-loans">Your loans</h2>${viewSwitch()}</div>
        ${ctx.dpTrackNote()}
        ${cards ? `<ul class="ml-cards dsk-lcards">${P.LOANS.map((l) => ctx.mlCard(l, true)).join('')}</ul>` : mineTable()}
      </section>`; };
// The breakdown, as its own widget under Your loans (Shreya, 16 Dec: "math's not mathing. Keep it simple, limited to two
// metrics. If needed, make a widget below your loans for breakdown. Remove money repayment thing"). The hero keeps Monthly
// EMIs and Available credit limit only; here, what makes up the total outstanding, loan by loan, adding up to the hero's
// figure. The repayment trend left the page.
const mineBreakdown = () => { const P = ctx.PORT; const lak = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
  // the ring, as on the Overview card (Shreya, 16 Dec: "Ring, as Overview card"); desktop has room for each loan's account and share.
  // No total here: the hero shows it, and the title and a label both said Total outstanding (Shreya, 17 Dec: "redundant repeating copy").
  return `<section class="dsk-card dsk-bd" aria-labelledby="dsk-bd-t">
    <h2 class="dsk-dp__t" id="dsk-bd-t">Total outstanding by loan</h2>
    <div class="dsk-bd__body">${ctx.mlRing()}
      <ul class="dsk-bd__list">${P.LOANS.map((l) => { const pct = Math.round((l.owed / P.owed) * 100); return `<li><span class="dsk-bd__k"><i class="dp-sw dp-sw--${l.id}"></i>${P.name(l)} <span>••${ctx.TRACK[l.id].acct}</span></span><span class="dsk-bd__v"><b>${lak(l.owed)}</b><small>${pct}%</small></span></li>`; }).join('')}</ul></div>
  </section>`; };

D.mine = () => page('mine', ctx.S.ui === 'error'
  ? `<div class="state dsk-state"><span class="state__icon state__icon--err">${ic('danger-circle', 28)}</span><h2>Couldn’t load your loans</h2><p>Check your connection and try again.</p>${ctx.ui.button({ label: 'Try again', variant: 'secondary', attrs: { 'data-act': 'retry' } })}</div>`
  : `<div class="dsk-mine">
      <div class="dsk-row">${mineHero()}${cmr()}</div>
      ${HIER ? mineList() : `${mineLoans()}${mineBreakdown()}`}
      ${ctx.dpBureauNote()}
    </div>`);

/* ---------------- Compare (Figma 1440:74936 empty · 1440:75096 one · 1440:75317 drawer · 1440:75655 three) ----------------
   Arrangement from the hand-off frames, tokens from the DS, and the mobile nuance kept: you pick one or more columns
   ("Pick your loan") and one bar applies to all of them at once, through the shared amount and confirm steps. */
const pickedIds = () => [...ctx.S.compare].filter((id) => ctx.S.picked.has(id));
const daysOf = (l) => `≈ ${l.days.replace(/days?$/, 'working days')}`;
function cmpRows(ids) {
  const { L, S } = ctx; const need = S.need;
  const at = (id) => (need ? Math.min(need, L[id].upto) : L[id].upto);
  const fair = need ? ids.filter((i) => L[i].upto >= need) : ids;
  const low = (f) => { if (fair.length < 2) return new Set(); const v = fair.map(f); const m = Math.min(...v); return v.every((x) => x === v[0]) ? new Set() : new Set(fair.filter((_, k) => v[k] === m)); };
  const emiFor = (id) => emi(at(id), L[id].rate, L[id].tenure);
  const feeFor = (id) => (at(id) * L[id].fee) / 100;
  return [
    // What a row means is said once, under its label in the fixed column (Shreya, 13 Dec: "subcopy … on the left fixed
    // column"); a column keeps only its own figures.
    { label: 'Interest', sub: 'Floating · RBLR-linked', best: low((i) => L[i].rate), cell: (id) => [`${L[id].rate.toFixed(2)}% p.a.`], val: (id) => L[id].rate },
    { label: 'APR', sub: 'Yearly cost incl. fees', best: low((i) => L[i].apr), cell: (id) => [`${L[id].apr.toFixed(2)}%`], val: (id) => L[id].apr },
    { label: 'Tenure', cell: (id) => [`${L[id].tenure / 12} years`], val: (id) => L[id].tenure },
    { label: 'Monthly cost', sub: need ? `Est. EMI at your amount` : 'Est. EMI at the full amount', best: low(emiFor), cell: (id) => [`${ctx.inr(emiFor(id))} / month`], val: (id) => Math.round(emiFor(id)) },
    { label: 'Processing fee', sub: 'One time, incl. GST', best: low(feeFor), cell: (id) => [`${ctx.inr(feeFor(id))}<span class="dsk-cmp__aux">${L[id].fee}%</span>`], val: (id) => feeFor(id) },
    { label: 'Collateral', cell: (id) => [L[id].collateral === 'Not needed' ? `Collateral-free · ${L[id].cover.replace(/ cover$/, '')}` : L[id].cover], val: (id) => L[id].collateral + L[id].cover },
    { label: 'Money in', sub: 'Estimate, after signing', cell: (id) => [daysOf(L[id])], val: (id) => L[id].days },
  ];
}
function cmpColumn(id, rows) {
  const { L, S } = ctx; const l = L[id]; const need = S.need; const amt = need ? Math.min(need, l.upto) : l.upto; const short = need && l.upto < need;
  const picked = S.picked.has(id);
  return `<div class="dsk-cmp__col ${picked ? 'is-picked' : ''}">
    <div class="dsk-cmp__cell dsk-cmp__lender">${ctx.logo(id, 'md')}<div class="dsk-cmp__who"><p class="dsk-cmp__name">${l.name}</p><p class="dsk-cmp__type">${l.type}</p></div>${ctx.ui.iconButton({ name: 'close', label: `Remove ${l.name}`, size: 'sm', attrs: { 'data-dact': 'cmp-remove', 'data-id': id } })}</div>
    <div class="dsk-cmp__cell dsk-cmp__amount"><p class="dsk-cmp__lbl">${need ? 'Your amount' : 'Loan up to'}</p><p class="dsk-cmp__fig">${short ? `<span class="is-short">${ctx.lakh(amt)}<span class="sr-only">, the most it lends, less than your ${ctx.lakh(need)}</span></span>` : ctx.lakh(amt)}</p></div>
    <div class="dsk-cmp__cell dsk-cmp__pick"><button type="button" class="btn btn--md btn--outline dsk-cmp__pickbtn" data-act="pick" data-id="${id}" aria-pressed="${picked}">${ic(picked ? 'check-circle-bold' : 'add-circle')}<span>${picked ? 'Selected to apply' : 'Select to apply'}</span></button></div>
    ${rows.map((r, k) => { const [main, sub] = r.cell(id); return `<div class="dsk-cmp__cell dsk-cmp__val ${k === 0 ? 'is-first' : ''} ${k === rows.length - 1 ? 'is-last' : ''}"><div class="dsk-cmp__vtop"><p class="dsk-cmp__main">${main}</p>${r.best?.has(id) ? ctx.tag(['Lowest', 'success']) : ''}</div>${sub ? `<p class="dsk-cmp__sub">${sub}</p>` : ''}</div>`; }).join('')}
  </div>`;
}
/* Empty slot (Figma 1440:75096, Shreya 13 Dec: "we had these things in the old one… we downgraded slightly"; earlier
   "repeat the suggestions in all 3"). Each empty column is one dashed column: a plus tile and "Add an offer" with the line
   that says why, a Browse all pill, then "Suggested for you" as plain rows (Shreya: "do these need to be boxy boxy? container inside container
   inside container is a bad principle"): the whole row is the button, a plus on the right drops the lender into the table. Same column in every empty slot. */
function cmpSlot() {
  const { L, ALL, S } = ctx;
  const sug = ALL.filter((id) => !S.compare.has(id)).sort((a, b) => L[a].rate - L[b].rate).slice(0, 3);
  return `<div class="dsk-cmp__slot">
    <div class="dsk-cmp__add"><button type="button" class="dsk-cmp__plus" data-dact="drawer-open" aria-label="Add an offer to compare">${ic('add', 24)}</button>
      <p class="dsk-cmp__addt">Add an offer</p><p class="dsk-cmp__adds">Compare up to 3 side by side</p>
      ${ctx.ui.button({ label: `Browse all ${ALL.length} offers`, variant: 'outline', size: 'sm', iconRight: 'arrow-right', attrs: { 'data-dact': 'drawer-open' } })}</div>
    ${sug.length ? `<div class="dsk-cmp__sug"><p class="dsk-cmp__sugt">Suggested for you</p><ul class="dsk-cmp__suglist">${sug.map((id) => `<li><button type="button" class="dsk-cmp__sugrow" data-dact="cmp-add" data-id="${id}" aria-label="Add ${L[id].name} to compare">${ctx.logo(id, 'sm')}<span class="dsk-cmp__who"><span class="dsk-cmp__sname">${L[id].name}</span><span class="dsk-cmp__type">${L[id].rate.toFixed(2)}% · up to ${ctx.lakh(L[id].upto)}</span></span><span class="dsk-cmp__sugadd" aria-hidden="true">${ic('add', 20)}</span></button></li>`).join('')}</ul></div>` : ''}
  </div>`;
}
/* AI Mitra, as an action you can see (Figma 1440:74936 / 75655): a raised bar with the question on the left and
   "Ask AI Mitra" on the right, the one way it reads as clickable. Above the table when it's empty, below it once there's
   something to weigh. */
// Same reveal as mobile's Ask row (Shreya, 14 Dec: "Make it a lil elegant / Logo of AI Mitra looks big / Can do with
// motion"): an 18px mark that arrives in mono and fills with colour, then one shine, once per visit (ctx.askReveal).
const mitraBar = (question) => `<button type="button" class="dsk-mitrabar ${ctx.S.askSeen && ctx.S.askSeen.has(question) ? 'is-in is-done' : ''}" data-act="mitra" data-ask="${question}" aria-label="Ask AI Mitra: ${question}"><img class="dsk-mitrabar__mark" src="../../assets/img/ai-mitra.svg" width="18" height="18" alt=""><span class="dsk-mitrabar__q">${question}</span><span class="dsk-mitrabar__cta">Ask AI Mitra ${ic('arrow-right')}</span></button>`;
D.compare = () => {
  const { S } = ctx; const ids = [...S.compare].slice(0, 3);
  let rows = cmpRows(ids);
  if (S.diffOnly && ids.length > 1) rows = rows.filter((r) => new Set(ids.map((id) => String(r.val(id)))).size > 1);
  const labels = [['Lender'], ['Loan amount'], ['Pick your loan'], ...rows.map((r) => [r.label, r.sub])];
  // Placement (Shreya, 13 Dec): your amount and "Show differences only" sit together on top, the two ways to set up the
  // table before reading it (the amount as the same chip as on Loan offers); Apply and Send to my CA close it at the bottom, the
  // decision after the comparison ("apply should be at the bottom, and send to my CA also"). No floating bar on Compare.
  const diffToggle = ctx.ui.toggle({ label: 'Show differences only', checked: !!S.diffOnly, attrs: { 'data-act': 'diff' } });
  const slots = Array.from({ length: 3 - ids.length }, () => cmpSlot()).join('');
  const body = `<section class="dsk-sec" aria-labelledby="dsk-cmp-t">
      <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dsk-cmp-t">Compare offers<span class="dsk-cmp__count">${ids.length} of 3 added</span></h2>
        <div class="dsk-cmp__tools">${ids.length ? amountChip().replace(/<span class="dsk-filters__div".*$/, '').replace('data-act="need"', 'data-act="need" data-dact="cmp-need"') : ''}${ids.length > 1 ? diffToggle : ''}</div></div>
      ${ids.length ? '' : mitraBar('Not sure where to start? AI Mitra can pick offers for your business')}
      <div class="dsk-cmp" style="--rows:${3 + rows.length}">
        <div class="dsk-cmp__labels">${labels.map(([l, sub], k) => `<div class="dsk-cmp__cell dsk-cmp__label ${k > 2 ? 'is-val' : ''}"><span>${l}</span>${sub ? `<small class="dsk-cmp__lsub">${sub}</small>` : ''}</div>`).join('')}</div>
        ${ids.map((id) => cmpColumn(id, rows)).join('')}${slots}
        ${ids.length ? cmpFoot() : ''}
      </div>
      ${ids.length > 1 ? mitraBar('Which of these costs me least over the full tenure?') : ''}
      <p class="dsk-cmp__legal">MSME47 is a loan marketplace, not a lender. Rates are floating and can change; the lender confirms final terms in the KFS.</p>
    </section>`;
  return page('compare', body);
};
function cmpFoot() {
  const ids = pickedIds(); const n = ids.length; const names = ids.map((id) => ctx.L[id].name);
  const said = !n ? 'Select the loans you want to apply to' : `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]} selected`;
  return `<div class="dsk-cmp__foot"><p class="dsk-cmp__said">${said}</p>
    ${ctx.ui.button({ label: 'Send to my CA', variant: 'outline', size: 'md', iconLeft: 'user-rounded', attrs: { 'data-act': 'home-soon' } })}
    ${ctx.ui.button({ label: n ? `Apply to ${n} lender${n > 1 ? 's' : ''}` : 'Pick a loan to apply', variant: 'primary', size: 'md', iconRight: n ? 'arrow-right' : null, disabled: !n, attrs: { 'data-act': 'proceed' } })}</div>`;
}
const TICK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; // the kit's check tick
const DCATS = [['All', () => true], ['Term loan', (l) => /term loan/i.test(l.type)], ['Working capital', (l) => /working capital/i.test(l.type)], ['Collateral-free', (l) => l.collateral === 'Not needed']];
function drawerRows() {
  const { L, ALL, S } = ctx; const q = (S.dQ || '').trim().toLowerCase(); const f = DCATS.find(([c]) => c === (S.dCat || 'All'))[1];
  const ids = ALL.filter((id) => f(L[id]) && (!q || `${L[id].name} ${L[id].type}`.toLowerCase().includes(q)));
  if (!ids.length) return `<p class="dsk-drawer__none">No offers match “${(S.dQ || '').replace(/[<>&"]/g, '')}”</p>`;
  const full = S.dDraft.size >= 3;
  return ids.map((id) => { const on = S.dDraft.has(id); const off = !on && full; const l = L[id];
    return `<button type="button" class="dsk-drawer__row ${on ? 'is-on' : ''}" data-dact="drawer-pick" data-id="${id}" role="checkbox" aria-checked="${on}" ${off ? 'disabled' : ''}><span class="check__box dsk-drawer__box" aria-hidden="true">${TICK}</span>${ctx.logo(id, 'md')}<span class="dsk-drawer__who"><b>${l.name}</b><span>${S.compare.has(id) ? 'Already in compare' : l.type}</span></span><span class="dsk-drawer__rate">${l.rate.toFixed(2)}% p.a.</span><span class="dsk-drawer__amt"><b>${ctx.lakh(l.upto)}</b><span>${l.tenure / 12} years</span></span></button>`; }).join('');
}
function drawer() {
  const { S } = ctx; if (!S.dDrawer) return '';
  const n = S.dDraft.size;
  const still = shownDrawer === 'compare' ? 'is-still' : '';
  return `<div class="dsk-drawer-scrim ${still}" data-dact="drawer-close"><aside class="dsk-drawer ${still}" role="dialog" aria-modal="true" aria-labelledby="dsk-drawer-t">
    <div class="dsk-modal__head"><div class="dsk-modal__titles"><h2 class="dsk-modal__title" id="dsk-drawer-t">Add offers to compare</h2><p class="dsk-drawer__sub">${n} of 3 picked</p></div>${ctx.ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-dact': 'drawer-close' } })}</div>
    <div class="dsk-drawer__tools"><label class="dsk-drawer__search">${ic('magnifer')}<input type="text" placeholder="Search lender or loan type" value="${(S.dQ || '').replace(/"/g, '&quot;')}" data-drawer-q autocomplete="off" aria-label="Search lender or loan type"></label>
      <div class="dsk-drawer__chips">${DCATS.map(([c]) => ctx.ui.chip({ label: c, selected: (S.dCat || 'All') === c, size: 'sm', attrs: { 'data-dact': 'drawer-cat', 'data-id': c } })).join('')}</div></div>
    <div class="dsk-drawer__list">${drawerRows()}</div>
    <div class="dsk-modal__foot">${ctx.ui.button({ label: n ? `Compare ${n} offer${n > 1 ? 's' : ''}` : 'Pick an offer', variant: 'primary', size: 'md', disabled: !n, attrs: { 'data-dact': 'drawer-done' } })}</div>
  </aside></div>`;
}

/* ---------------- Applications (Shreya, 13 Dec: "stitch these two together") ----------------
   Sequence and states are mobile's, unchanged: send → both KFS → accept one (the other closes) → lender verification →
   sanction → NeSL → disbursal, or SIDBI's own platform. Layouts are the old desktop's (Figma U4qbHETO3ayJTZyUeuVmnq
   2289:324505): a list of compact application cards (2289:326018), a loan details page per lender with a right rail
   (2289:326976, 326788, 334520), the KFS as a document viewer with the accept on the right (2289:326311, 326575), and
   NeSL over the page (2289:333365). In the current VD; card heads share the Top picks sky. */
const appState = (id) => ctx.stageOf(id); // any lender you applied to (20 Dec)
const APP_AT = { waiting: 0, kfs: 1, verifying: 2, lsp: 2, sanctioned: 3, disbursing: 4, disbursed: 5 };
// the lender whose KFS you accepted, and the line about the applications that close when you accept this one
const wonName = () => ctx.L[ctx.won()].name;
const closesLine = (id) => { const o = ctx.othersOf(id); return o.length ? ` Your ${ctx.andList(o)} ${o.length > 1 ? 'applications close' : 'application closes'} when you accept this one.` : ''; };
const pa = (n) => `${n}<small>p.a.</small>`;
const sky = () => '<div class="dsk-pick__sky" aria-hidden="true"><i class="dsk-hero__cloud dsk-pick__cloud--a"></i><i class="dsk-hero__cloud dsk-pick__cloud--b"></i></div>';
const figRow = (cells) => `<div class="dsk-afigs">${cells.map(([l, v, s]) => `<div class="dsk-afig"><p class="dsk-afig__l">${l}</p><p class="dsk-afig__v">${v}</p>${s ? `<p class="dsk-afig__s">${s}</p>` : ''}</div>`).join('')}</div>`;
const infoRows = (items) => `<ul class="dsk-notes">${items.map(([i, t, tone]) => `<li class="${tone || ''}"><span class="dsk-notes__i">${ic(i)}</span><span>${t}</span></li>`).join('')}</ul>`;
// The figures an application shows at each stage (mobile's card and detail figures)
function appFigs(id) {
  const { OFFER, S } = ctx; const O = OFFER[id]; const st = appState(id);
  if (st === 'waiting') return [['Applied for', ctx.lakh(ctx.want(id, S.asked))], ['Interest', pa(`${O.rate.toFixed(2)}%`)], ['Tenure', `${O.months}<small>months</small>`]];
  const emi = ['Monthly EMI', `${ctx.inr(O.emi)}<small>/ month</small>`];
  if (st === 'sanctioned') return [['Sanctioned', ctx.lakh(O.amount)], ['Interest', pa(`${O.rate.toFixed(2)}%`)], ['APR', `${O.apr}%`], emi];
  if (st === 'disbursing' || st === 'disbursed') return [['Final loan amount', ctx.inr(O.net)], ['Interest', pa(`${O.rate.toFixed(2)}%`)], ['APR', `${O.apr}%`], emi];
  return [['Offer', ctx.lakh(O.amount)], ['Interest', pa(`${O.rate.toFixed(2)}%`)], ['APR', `${O.apr}%`], emi];
}
const appTag = (id) => ({ waiting: ['Sending', 'info'], kfs: ['Accept by 13 Dec', 'warning'], verifying: ['In verification', 'info'], lsp: ['In verification', 'info'], sanctioned: ['Sign by 13 Dec', 'warning'], disbursing: ['Disbursal in progress', 'info'], disbursed: ['Disbursed', 'success'], closed: ['Closed', ''] }[appState(id)]);
// Three key steps on the card (mobile's kstep: Accept KFS → Lender verification → Sign sanction letter)
function keySteps(id) {
  const { STAGES } = ctx; const st = appState(id); const at = APP_AT[st] ?? 0;
  const sub = (k, s) => (s === 'done' ? { 1: 'Accepted on 11 Dec', 2: 'Completed on 11 Dec', 3: 'Signed on NeSL, 11 Dec' }[k] : s === 'now' ? { 1: 'Accept by 13 Dec', 2: 'About 5 to 7 working days', 3: 'Sign by 13 Dec' }[k] : { 1: 'Read the offer and its KFS', 2: 'A call or a visit to your unit', 3: 'On NeSL, about 5 minutes' }[k]);
  // The deadline sits on its step as a tag, not twice (head tag + note) (Shreya, 13 Dec: "make the note a bit like a tag so it's clear and not distant")
  const due = (k, s) => s === 'now' && (k === 1 || k === 3);
  return `<ol class="dsk-ksteps" aria-label="Progress">${[1, 2, 3].map((k) => { const s = k < at ? 'done' : k === at ? 'now' : 'todo';
    return `<li class="dsk-kstep is-${s}" ${s === 'now' ? 'aria-current="step"' : ''}><span class="dsk-kstep__node">${ic(s === 'done' ? 'check-circle-bold' : STAGES[k].icon)}</span><span class="dsk-kstep__line" aria-hidden="true"></span><span class="dsk-kstep__t">${s === 'done' ? STAGES[k].done : STAGES[k].label}</span>${due(k, s) ? `<span class="tag tag--warning dsk-kstep__due">${sub(k, s)}</span>` : `<span class="dsk-kstep__s">${sub(k, s)}</span>`}</li>`; }).join('')}</ol>`;
}
function sendBlock(id) {
  const { S, L } = ctx; const nm = L[id].name; const i = Math.min(S.sending, 3);
  const line = [`Creating your application`, `Sharing your details with ${nm}`, `${nm} is checking your profile`, `${nm} is preparing your offer and KFS`][i];
  return `<div class="send dsk-send" data-send="${id}" role="status"><p class="send__t">${line}</p><div class="send__bar" aria-hidden="true">${Array.from({ length: 4 }, (_, k) => `<i class="${k < i ? 'is-done' : k === i ? 'is-now' : ''}"></i>`).join('')}</div><p class="send__s">This may take up to 10 minutes</p></div>`;
}
function appCard(id) {
  const { S, L } = ctx; const st = appState(id); const l = L[id];
  if (st === 'closed') return `<article class="dsk-app is-closed"><div class="dsk-app__head">${ctx.logo(id, 'md')}<div class="dsk-app__who"><p class="dsk-app__name">${l.name}</p><p class="dsk-app__sub">Closed on 11 Dec, when you accepted ${wonName()}’s KFS</p></div>${ctx.tag(appTag(id))}</div></article>`;
  const sending = st === 'waiting' && S.sending < 4;
  const cta = st === 'kfs' ? ctx.ui.button({ label: 'Review KFS', variant: 'primary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': `open-${id}` } })
    : st === 'sanctioned' ? ctx.ui.button({ label: 'Sign sanction letter', variant: 'primary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': `open-${id}` } })
      : ctx.ui.button({ label: 'View details', variant: 'outline', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': `open-${id}` } });
  return `<article class="dsk-app">
    <div class="dsk-app__head">${sky()}${ctx.logo(id, 'md')}<div class="dsk-app__who"><p class="dsk-app__name">${l.name}</p><p class="dsk-app__sub">${l.type}</p></div>${st === 'kfs' || st === 'sanctioned' ? '' : ctx.tag(appTag(id))}</div>
    <div class="dsk-app__body"><div class="dsk-app__row">${figRow(appFigs(id))}${sending ? '' : cta}</div>${sending ? sendBlock(id) : keySteps(id)}</div>
  </article>`;
}
// Waiting for offers (Shreya, 15 Dec: "Yes, match desktop"; "I told in the other chat to match"). Until the offers
// arrive Track has no lender cards: mobile's wait state as it is (app.js waitCard: icon, title, what to expect, lender
// chips, the steps as status updates, Back to Overview), in a centred column. Shared markup, so stepSend ticks the
// steps over in place on both views and the two can't drift apart again.
const waitApp = () => `<div class="dsk-wait">${ctx.waitCard()}</div>`;
const skApp = () => `<div class="dsk-app is-sk"><div class="dsk-app__head">${ctx.sk('40px', 40, 'sk--c')}<div class="dsk-app__who">${ctx.sk('30%', 16)}${ctx.sk('20%', 12)}</div></div><div class="dsk-app__body">${ctx.sk('60%', 40)}${ctx.sk('100%', 48)}</div></div>`;
const stateBlock = (iconName, t, s, action = '') => `<div class="dsk-state">${ic(iconName, 24)}<p class="dsk-state__t">${t}</p><p class="dsk-state__s">${s}</p>${action}</div>`;
D.track = () => {
  const { S } = ctx; const ui = S.ui;
  const order = [...ctx.applied()].sort((a, b) => (appState(a) === 'closed') - (appState(b) === 'closed'));
  const open = order.some((id) => appState(id) === 'kfs');
  let content;
  if (ui === 'error') content = stateBlock('danger-circle', 'Couldn’t load your applications', 'Check your connection and try again. Your applications are safe.', ctx.ui.button({ label: 'Try again', variant: 'outline', size: 'md', attrs: { 'data-act': 'retry' } }));
  else if (ui === 'empty' || !order.length) content = stateBlock('document-text', 'No applications yet', 'Compare offers from up to 3 lenders and apply in one go.', ctx.ui.button({ label: 'See loan offers', variant: 'primary', size: 'md', iconRight: 'arrow-right', attrs: { 'data-act': 'to-offers' } }));
  else if (ui === 'loading' || !S.trackReady) content = skApp() + skApp();
  else if (ctx.sending()) content = waitApp();
  else content = order.map(appCard).join('') + (open || order.every((id) => appState(id) === 'waiting') ? infoRows([['info-circle', 'You can accept the KFS of only one lender this month. When you accept one, your other applications close.']]) : '');
  const n = ui === 'empty' ? 0 : order.length;
  return page('track', `<section class="dsk-sec" aria-labelledby="dsk-apps-t">
      <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dsk-apps-t">Your applications${n ? `<span class="dsk-count dsk-sec__count">${n}</span>` : ''}</h2>
        <div class="dsk-cmp__tools">${ctx.waSwitch()}</div></div>
      <div class="dsk-apps">${content}</div>
    </section>`);
};

/* Loan details (2289:326976 / 326788 / 334520): main column + right rail */
const crumbs = (items) => `<nav class="dsk-crumbs" aria-label="Breadcrumb">${items.map(([label, attrs], i) => (i === items.length - 1 ? `<span aria-current="page">${label}</span>` : `<button type="button" ${attrs}>${label}</button>${ic('alt-arrow-right')}`)).join('')}</nav>`;
function vTimeline(id) {
  const { STAGES } = ctx; const st = appState(id); const at = APP_AT[st] ?? 0;
  const now = { waiting: 'This may take up to 10 minutes', kfs: 'Accept by 13 Dec', verifying: 'In progress · about 5 to 7 working days', lsp: 'In progress on SIDBI’s platform · about 5 to 7 working days', sanctioned: 'Sign on NeSL by 13 Dec', disbursing: 'Expected by 16 Dec' }[st] || '';
  return `<ol class="dsk-tl">${STAGES.map((s, i) => { const k = i < at ? 'done' : i === at ? 'now' : 'todo';
    const sub = k === 'done' ? (i === 0 ? '9 Dec, 11:40 am' : ctx.doneSubs(id)[i]) : k === 'now' ? now : '';
    return `<li class="dsk-tl__row is-${k}" ${k === 'now' ? 'aria-current="step"' : ''}><span class="dsk-tl__node">${ic(k === 'done' ? 'check-circle-bold' : s.icon)}</span><div><p class="dsk-tl__t">${k === 'done' ? s.done : s.label}</p>${sub ? `<p class="dsk-tl__s">${sub}</p>` : ''}</div></li>`; }).join('')}</ol>`;
}
function repayCard(id) {
  const O = ctx.OFFER[id];
  return `<section class="dsk-card dsk-repay"><p class="dsk-repay__l">Total repayment amount</p><p class="dsk-repay__v">${ctx.inr(O.repay)}</p>
    <div class="dsk-repay__bar" aria-hidden="true"><span class="is-loan" style="flex:${O.net}"></span><span class="is-int" style="flex:${O.interest}"></span><span class="is-fee" style="flex:${O.fee * 3}"></span></div>
    <dl class="dsk-repay__legend">${[['is-loan', 'Final loan amount', O.net], ['is-int', 'Interest', O.interest], ['is-fee', 'Processing fee', O.fee]].map(([c, k, v]) => `<div><dt><i class="${c}"></i>${k}</dt><dd>${ctx.inr(v)}</dd></div>`).join('')}</dl></section>`;
}
const railCard = (title, body) => `<section class="dsk-card dsk-rail__card"><h3 class="dsk-rail__t">${title}</h3>${body}</section>`;
const railRow = (iconName, label, act) => `<div class="dsk-rail__row"><span class="dsk-rail__i">${ic(iconName)}</span><span class="dsk-rail__v">${label}</span>${act || ''}</div>`;
const copyBtn = (what) => `<button type="button" class="dsk-rail__copy" data-act="copy" data-what="${what}" aria-label="Copy ${what.toLowerCase()}">${ic('copy')}</button>`;
D.citi = () => appPage('citi');
D.sidbi = () => appPage('sidbi');
D.bob = () => appPage('bob');
D.sbi = () => appPage('sbi');
D.hsbc = () => appPage('hsbc');
function appPage(id) {
  const { S, L, CITI, OFFER, DOCS } = ctx; const st = appState(id); const nm = L[id].name; const O = OFFER[id];
  const back = crumbs([['Loans', 'data-act="nav" data-to="loans"'], ['Applications', 'data-dact="to-track"'], [`Loan details · ${nm}`]]);
  const headCard = `<section class="dsk-card dsk-dhead"><div class="dsk-dhead__band">${sky()}${ctx.logo(id)}<div class="dsk-app__who"><h2 class="dsk-dhead__name">${nm}</h2><p class="dsk-app__sub">${L[id].type}</p></div><p class="dsk-dhead__id">Application ID <b>${DOCS[id].no}</b></p></div>${st === 'closed' ? '' : figRow(appFigs(id))}</section>`;
  let main;
  if (st === 'closed') {
    main = `<section class="dsk-card dsk-stagecard"><div class="dsk-stagecard__head"><h3 class="dsk-stagecard__t">Application closed</h3>${ctx.tag(['Closed on 11 Dec', ''])}</div>${infoRows([['info-circle', `You accepted ${wonName()}’s KFS, so this application closed. You can apply to ${nm} again next month.`]])}</section>`;
  } else {
    const c = id !== 'sidbi' ? ctx.copyOf(id, st) : ({ waiting: { title: 'SIDBI is preparing your offer' }, kfs: { title: 'Your offer is ready' }, lsp: { title: 'SIDBI is verifying your application' } }[st] || ctx.copyOf(id, st));
    const cta = st === 'kfs' ? ctx.ui.button({ label: 'Review KFS', variant: 'primary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'open-doc', 'data-id': id } })
      : st === 'sanctioned' ? ctx.ui.button({ label: 'Sign sanction letter', variant: 'primary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'sanction-sheet' } })
        : st === 'disbursed' ? ctx.ui.button({ label: 'Go to my loan', variant: 'primary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'home-soon' } }) : '';
    const expect = {
      waiting: ['What to expect', [['clock-circle', `${nm} runs a credit check and sends its offer with the KFS, usually within 10 minutes.`], ['info-circle', 'You can accept the KFS of only one lender this month. Your other applications close when you do.']]],
      kfs: ['Before you accept', [['danger-circle', 'Accept the KFS by 13 Dec 2026.', 'is-warn'], ['info-circle', `You can accept the KFS of only one lender this month.${closesLine(id)}`]]],
      verifying: ['What to expect', [['phone', `${nm} will call you on •••• 6789.`], ['map-point', 'They may visit your unit on Ring Road, Surat.']]],
      lsp: ['What to expect', [['info-circle', 'You continued on SIDBI’s Udyam Credit Line platform today, 6:01 pm.'], ['phone', 'SIDBI will call you on •••• 6789.'], ['map-point', 'They may visit your unit on Ring Road, Surat.']]],
      sanctioned: ['Before you sign', [['check-circle', 'Same terms as your KFS. Nothing has changed since you accepted it.', 'is-ok'], ['danger-circle', 'Sign the sanction letter on NeSL by 13 Dec 2026 to get the money.', 'is-warn']]],
      disbursing: ['What to expect', [['clock-circle', `Expected in your account •••• 4521 by 16 Dec.`], ['info-circle', `${nm} may call to confirm a few details before it sends the money.`]]],
      disbursed: ['Done', [['check-circle', `${ctx.inr(O.net)} reached your account •••• 4521 on 11 Dec. Your first EMI is on 5 Jan 2027.`, 'is-ok']]],
    }[st];
    main = `<section class="dsk-card dsk-stagecard"><div class="dsk-stagecard__head"><h3 class="dsk-stagecard__t">${c.title}</h3>${cta}</div>
      ${st === 'waiting' && S.sending < 4 ? sendBlock(id) : ''}${vTimeline(id)}
      <div class="dsk-stagecard__foot"><p class="dsk-stagecard__k">${expect[0]}</p>${infoRows(expect[1])}${st === 'lsp' ? ctx.ui.button({ label: 'Show 4 earlier updates', variant: 'link', attrs: { 'data-act': 'updates' } }) : ''}</div></section>
      ${st === 'sanctioned' ? `<section class="dsk-card"><h3 class="dsk-rail__t">Sanction letter</h3><dl class="dsk-akv">${[['Sanction letter no.', 'SL/SRT/2026/1187'], ['Sanction date', '11 Dec 2026'], ['Security', 'Collateral-free · CGTMSE cover'], ['Upfront deduction', `${ctx.inr(O.fee)} · fee incl. GST`], ['Net amount to your account', ctx.inr(O.net)], ['Money in', '3 to 4 working days after signing']].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>` : ''}
      ${['kfs', 'verifying', 'sanctioned', 'disbursing', 'disbursed'].includes(st) ? repayCard(id) : ''}`;
  }
  const docs = ['verifying', 'lsp', 'sanctioned', 'disbursing', 'disbursed'].includes(st)
    ? railCard('Documents', ['sanctioned', 'verifying', 'lsp'].includes(st) ? `<button type="button" class="dsk-rail__doc" data-dact="kfs-ro" data-id="${id}">${ic('document-text')}<span>Accepted KFS</span>${ic('alt-arrow-right')}</button>`
      : `<button type="button" class="dsk-rail__doc" data-act="noop">${ic('document-text')}<span>Signed sanction letter</span>${ic('alt-arrow-right')}</button><button type="button" class="dsk-rail__doc" data-dact="kfs-ro" data-id="${id}">${ic('document-text')}<span>Key Fact Statement</span>${ic('alt-arrow-right')}</button>`) : '';
  const keep = ['verifying', 'lsp'].includes(st) ? railCard('Keep these documents ready', ['Latest stock statement', 'Partner KYC (Aadhaar, PAN)', 'Factory rent agreement'].map((d) => railRow('document-text', d)).join('')) : '';
  const rail = `<aside class="dsk-rail">
      ${st === 'closed' ? '' : railCard('Branch details', railRow('phone', '0261 2345 678', copyBtn('Phone number')) + railRow('letter', `ringroad.surat@${DOCS[id].officer.split('@')[1]}`, copyBtn('Email')))}
      ${keep}${docs}
      ${st === 'closed' ? '' : `<section class="dsk-card dsk-rail__card dsk-rail__wa">${ctx.waSwitch()}</section>`}
      ${(APP_AT[st] ?? 9) < 4 ? `<button type="button" class="dsk-rail__withdraw" data-act="withdraw" data-id="${id}">Withdraw application</button>` : ''}
    </aside>`;
  return page(id, `<div class="dsk-detail">${back}<div class="dsk-detail__grid"><div class="dsk-detail__main">${headCard}${main}</div>${rail}</div></div>`, { title: '' }) + neslOverlay();
}
// NeSL over the page (2289:333365): handoff and confirm are the same modal's first and last moments; the four portal steps
// are the old desktop's NeSL screens.
function neslOverlay() {
  const r = ctx.S.route; if (!['nesl', 'nesl-handoff', 'confirming'].includes(r)) return '';
  const step = Math.min(ctx.S.nesl || 0, 3);
  const inner = r === 'nesl-handoff'
    ? `<div class="dsk-portal__wait">${ic('lock-keyhole-minimalistic', 24)}<p class="dsk-portal__t">Taking you to NeSL</p><p class="dsk-portal__s">You’ll sign on NeSL’s secure site, then come back here. We never ask for your OTP.</p></div>`
    : r === 'confirming'
      ? `<div class="dsk-portal__wait">${ic('pen-2', 24)}<p class="dsk-portal__t">Confirming your signature</p><p class="dsk-portal__s">Checking with NeSL. This takes a few seconds. Don’t close this tab.</p></div>`
      : `<button type="button" class="dsk-portal__shot" data-dact="nesl-step" aria-label="Continue on NeSL (prototype), step ${step + 1} of 4"><img src="img/desktop/nesl-${step + 1}.jpg" alt="NeSL portal, step ${step + 1} of 4" width="1054" height="515"></button><p class="dsk-portal__hint">NeSL portal · click to continue (${step + 1}/4)</p>`;
  return `<div class="dsk-portal-scrim"><div class="dsk-portal" role="dialog" aria-modal="true" aria-label="NeSL signing">${inner}</div></div>`;
}
// over the page of the lender whose KFS you accepted (HDFC Bank, or SIDBI instead)
D['nesl-handoff'] = () => appPage(ctx.won());
D.nesl = () => appPage(ctx.won());
D.confirming = () => appPage(ctx.won());

/* KFS (2289:326311 / 326575): the document in a viewer on the left (file bar, page progress, four pages, page counter),
   the offer and the accept on the right. Mobile's rule holds: read to the last page to accept; read-only once accepted. */
D['kfs-doc'] = () => {
  const { S, L, OFFER, DOCS } = ctx; const d = S.docFor || 'citi'; const O = OFFER[d]; const nm = L[d].name;
  const ro = appState(d) !== 'kfs';
  const top = `${crumbs([['Loans', 'data-act="nav" data-to="loans"'], ['Applications', 'data-dact="to-track"'], [`Loan details · ${nm}`, `data-act="open-${d}"`], ['Key Fact Statement']])}
    <div class="dsk-kfs__head"><button type="button" class="dsk-kfs__back" data-act="open-${d}" aria-label="Back to ${nm} loan details">${ic('arrow-left', 20)}</button><h2 class="dsk-kfs__title">${nm} Key Fact Statement</h2>
      ${ctx.ui.button({ label: 'Download PDF', variant: 'outline', size: 'sm', iconRight: 'download-minimalistic', attrs: { 'data-act': 'noop' } })}</div>
    ${ro ? '' : `<div class="dsk-steps" aria-label="Where you are"><span class="dsk-steps__s is-now">${ic('document-text')}Now · Accept KFS</span><span class="dsk-steps__s">${ic('buildings')}Next · ${nm} verifies your details</span></div>`}`;
  if (!S.kfsReady && !ro) return page('kfs-doc', `<div class="dsk-detail">${top}${stateBlock('document-text', 'Getting your KFS', `Fetching it from ${nm}. This can take a few seconds.`)}</div>`, { title: '' });
  const tbl = (r) => `<table class="dsk-doc__tbl">${r.map((x, i) => `<tr><td>${i + 1}</td><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</table>`;
  const sched = (a, b) => `<table class="dsk-doc__tbl is-num"><tr><th>#</th><th>EMI</th><th>Principal</th><th>Interest</th><th>Balance</th></tr>${ctx.schedule(a, b, O).map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
  const pg = (n, inner) => `<div class="dsk-doc__page" data-page="${n}"><div class="dsk-doc__phead"><span>${ctx.logo(d, 'sm')}${DOCS[d].entity}</span><span>Page ${n} of 4</span></div>${inner}</div>`;
  const docHtml = `<div class="dsk-pdf"><div class="dsk-pdf__bar"><span>${nm.replace(/ /g, '_')}_KFS_${DOCS[d].no}.pdf</span><span id="dsk-pdf-pg">Page 1 of 4</span><i class="dsk-pdf__prog" id="dsk-pdf-prog" style="width:${ro || S.kfsRead ? 100 : 25}%"></i></div>
    <div class="dsk-pdf__body" id="dsk-pdf">
      ${pg(1, `<h3>Key Fact Statement</h3><p class="dsk-doc__meta">Loan no. ${DOCS[d].no} · Issued 11 Dec 2026 · Valid till 13 Dec 2026</p><h4>Part 1 · Interest rate and fees/charges</h4>${tbl(ctx.kfsRows(d))}<p class="dsk-doc__fine">APR is the yearly cost of credit to the borrower, including the interest rate and all fees and charges.</p>`)}
      ${pg(2, `<h4>Annex A · Repayment schedule (months 1 to 18)</h4>${sched(1, 18)}`)}
      ${pg(3, `<h4>Annex A · Repayment schedule (months 19 to 36)</h4>${sched(19, 36)}`)}
      ${pg(4, `<h4>Part 2 · Other qualitative information</h4>${tbl(ctx.kfsPart2(d))}<div class="dsk-doc__ack"><h4>Borrower acknowledgement</h4><p>I confirm that I have read and understood this Key Fact Statement, and that its contents were explained to me in a language I understand.</p></div>`)}
      <p class="dsk-pdf__end">End of Key Fact Statement</p></div><span class="dsk-pdf__count" id="dsk-pdf-count">1 / 4</span></div>`;
  const side = `<aside class="dsk-rail">
      <section class="dsk-card dsk-kfsum"><div class="dsk-kfsum__apr">${sky()}<p class="dsk-kfsum__l">APR</p><p class="dsk-kfsum__v">${O.apr}%</p></div>
        <div class="dsk-kfsum__grid">${[['Loan amount', ctx.inr(O.amount)], ['Tenure', `${O.months}<small>months</small>`], ['Interest rate', pa(`${O.rate}%`)], ['Monthly EMI', ctx.inr(O.emi)]].map(([k, v]) => `<div><p class="dsk-afig__l">${k}</p><p class="dsk-kfsum__fig">${v}</p></div>`).join('')}</div></section>
      ${repayCard(d).replace('Total repayment amount', 'You repay')}
      <div class="dsk-kfs__tags">${['Floating rate', 'No collateral', '3-day cooling-off'].map((t) => ctx.tag([t, ''])).join('')}</div>
      ${ro ? `<p class="dsk-kfs__done">${ic('check-circle')}<span>You accepted this KFS on 11 Dec</span></p>`
    : `<section class="dsk-card dsk-consent">${ctx.ui.check({ label: 'I have read and understood the Key Fact Statement', checked: !!S.kfsAgree, disabled: !S.kfsRead, attrs: { 'data-dact': 'kfs-agree', id: 'dsk-kfs-agree' } })}
        ${ctx.ui.button({ label: 'Accept KFS', variant: 'primary', size: 'md', block: true, iconRight: 'alt-arrow-right', disabled: !S.kfsAgree, attrs: { 'data-act': 'accept-kfs' } })}
        <p class="dsk-consent__gate" id="dsk-kfs-gate" ${S.kfsRead ? 'hidden' : ''}>Read to the last page to accept</p></section>`}
    </aside>`;
  return page('kfs-doc', `<div class="dsk-detail">${top}<div class="dsk-detail__grid">${docHtml}${side}</div></div>`, { title: '' });
};
// Reading the KFS: page counter and progress follow the scroll; the last page unlocks the accept in place (no re-render).
function mountPdf() {
  const b = ctx.app.querySelector('#dsk-pdf'); if (!b) return;
  if (ctx.S.dPdfTop) { b.scrollTop = ctx.S.dPdfTop; ctx.S.dPdfTop = 0; }
  const pages = [...b.querySelectorAll('.dsk-doc__page')];
  const onScroll = () => {
    const mid = b.scrollTop + b.clientHeight / 3; let n = 1;
    pages.forEach((p, i) => { if (p.offsetTop <= mid) n = i + 1; });
    const end = b.scrollTop + b.clientHeight >= b.scrollHeight - 24;
    if (end) n = 4;
    ctx.app.querySelector('#dsk-pdf-pg').textContent = `Page ${n} of 4`; ctx.app.querySelector('#dsk-pdf-count').textContent = `${n} / 4`;
    const prog = ctx.app.querySelector('#dsk-pdf-prog'); const pct = Math.max(25, Math.round(((b.scrollTop + b.clientHeight) / b.scrollHeight) * 100));
    if (!ctx.S.kfsRead) prog.style.width = `${pct}%`;
    if (end && !ctx.S.kfsRead && appState(ctx.S.docFor || 'citi') === 'kfs') {
      ctx.S.kfsRead = true; prog.style.width = '100%';
      const box = ctx.app.querySelector('#dsk-kfs-agree'); if (box) { box.disabled = false; box.closest('.check')?.classList.remove('is-disabled'); }
      ctx.app.querySelector('#dsk-kfs-gate')?.setAttribute('hidden', '');
    }
  };
  b.addEventListener('scroll', onScroll, { passive: true }); onScroll();
}


/* ---------------- Govt. subsidies (Phase 5, 13 Dec) ----------------
   Mobile's sequence, data and handlers (app.js Subsidies block: SUB, matchFor, BEN, DETAIL, estimate, every sub-/crit-/
   est- data-act); desktop only lays it out. No desktop frames exist for Subsidies (Subsidies session, 13 Dec), so these
   compose from the Loans desktop parts: Overview's hero + side card, the 3-up card grid, and the Applications detail
   page (breadcrumb, main column, 360 rail). Mobile sheets open as desktop dialogs. */
const SUB_BEN_TONE = { Capital: 'info', Interest: 'success', 'Other benefits': 'highlight' };
// The benefit tiles say "4 schemes" in full: the Refine card beside the hero is narrower so they fit (Shreya, 20 Dec)
function subHero() {
  const { SUB, crore, subTotal, S } = ctx; const n = SUB.schemes.length;
  return `<section class="dsk-hero dsk-shero" aria-labelledby="dsk-shero-t">
    <div class="dsk-hero__sky" aria-hidden="true"><div class="dsk-hero__drift" style="${drift(100, 0)}"><i class="dsk-hero__cloud dsk-hero__cloud--a"></i><i class="dsk-hero__cloud dsk-hero__cloud--b"></i><i class="dsk-hero__cloud dsk-hero__cloud--a2"></i><i class="dsk-hero__cloud dsk-hero__cloud--b2"></i></div></div>
    <div class="dsk-hero__head"><p class="dsk-hero__lbl" id="dsk-shero-t">Assistance up to</p><p class="dsk-hero__fig" ${loading() ? '' : `data-crore="${subTotal()}"`}>${loading() ? ctx.sk('200px', 36) : crore(subTotal())}</p></div>
    <div class="dsk-hero__glass">
      <div class="dsk-hero__facts">${SUB.benefits.map(([icn, l, c]) => `<button type="button" class="dsk-fact dsk-sben" data-act="sub-benefit" data-id="${l}" aria-label="${l}, ${c} ${c === 1 ? 'scheme' : 'schemes'}"><span class="dsk-fact__icon btile__ic--${SUB_BEN_TONE[l]}">${ic(icn, 24)}</span><div><p class="dsk-fact__lbl">${l}</p><p class="dsk-fact__val">${loading() ? ctx.sk('96px', 20) : `${c} ${c === 1 ? 'scheme' : 'schemes'}`}</p></div>${ic('alt-arrow-right', 20)}</button>`).join('')}</div>
      ${mitraRow('Which subsidy fits my unit best?')}
    </div>
  </section>`;
}
// Refine: the side card beside the hero (the CIBIL card's place on Loans). Answered, it says so and offers Edit answers.
// Answered: Shreya's refined banner (1232:5788) in the side card: title, the answers as chips, Edit answers with a pen
const subRefineCard = (wide) => { const { S, ui } = ctx;
  if (S.refine) return `<section class="dsk-card dsk-sref is-done ${wide ? 'is-wide' : ''}" aria-labelledby="dsk-sref-t"><div class="dsk-sref__txt"><div class="sub-refine__row"><h2 class="dsk-sref__t" id="dsk-sref-t">Refined by ${ctx.refAnswers()} answers</h2>${ctx.refClear()}</div>${ctx.refFacts()}</div>${ui.button({ label: 'Edit answers', size: 'md', iconRight: 'pen', attrs: { 'data-act': 'sub-refine' } })}<img class="dsk-sref__art" src="img/sub/refine.webp" alt=""></section>`;
  return `<section class="dsk-card dsk-sref ${wide ? 'is-wide' : ''}" aria-labelledby="dsk-sref-t"><div class="dsk-sref__txt"><h2 class="dsk-sref__t" id="dsk-sref-t">Refine your matches</h2><p class="dsk-sref__s">Answer a few questions to get more accurate subsidy matches</p>${ui.button({ label: 'Refine now', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'sub-refine' } })}</div><img class="dsk-sref__art" src="img/sub/refine.webp" alt=""></section>`; };
const subLoc = () => { const { S } = ctx; const st = S.subState || 'Gujarat';
  return `<p class="sub-key__loc dsk-sloc">${ic('map-point')}<span>Based on your unit in ${S.singleGst ? `<b class="sub-key__state is-plain">${st}</b>` : `<button type="button" class="sub-key__state" data-act="sub-loc" aria-label="${st}. Change your unit's state">${st}</button>`}</span></p>`; };
const subGrid = (list, moved) => `<div class="dsk-grid3 dsk-sgrid ${moved ? 'is-filtered' : ''}">${list.map((x, i) => ctx.subCard(x, i)).join('')}</div>`;
const subErr = () => `<div class="state dsk-state"><span class="state__icon state__icon--err">${ic('danger-circle', 28)}</span><h2>Couldn’t load your subsidies</h2><p>Check your connection and try again.</p>${ctx.ui.button({ label: 'Try again', variant: 'secondary', attrs: { 'data-act': 'sub-retry' } })}</div>`;
D.subsidies = () => {
  const { S, SUB } = ctx;
  if (S.ui === 'error') return page('subsidies', subErr());
  if (S.ui === 'empty') return page('subsidies', `<div class="state dsk-state"><span class="state__icon">${ic('document-text', 28)}</span><h2>No schemes match yet</h2><p>Answer a few questions about your business and we’ll match the schemes you can use.</p>${ctx.ui.button({ label: 'Refine your matches', attrs: { 'data-act': 'sub-refine' } })}</div>`);
  const n = SUB.schemes.length;
  // Refined to nothing (a trading unit): why, the answers, Edit answers; Explore stays below
  if (S.refine && !n && !loading()) return page('subsidies', `<div class="state dsk-state"><img class="dsk-state__art" src="img/sub/listing-unit.png" alt=""><h2 aria-live="polite">No schemes match your answers</h2><p>${ctx.refNoneMsg()}</p>${ctx.ui.button({ label: 'Edit answers', attrs: { 'data-act': 'sub-refine' } })}${ctx.ui.button({ label: 'Explore for a new unit', variant: 'link', className: 'btn--link-dark', attrs: { 'data-act': 'sub-explore' } })}</div>`);
  if (HIER) return page('subsidies', `<div class="dsk-row dsk-row--sub">${subHero()}${subRefineCard()}</div>${subAllSec()}`);
  return page('subsidies', `<div class="dsk-row dsk-row--sub">${subHero()}${subRefineCard()}</div>
    <section class="dsk-sec" aria-labelledby="dsk-skey-t">
      <div class="dsk-sec__head"><div><h2 class="dsk-sec__title" id="dsk-skey-t">${S.refine ? 'Refined matches' : 'Subsidy schemes'}<span class="dsk-count dsk-sec__count">${ctx.subAllN()}</span></h2>${subLoc()}</div>${viewAll('View all', 'sub-all')}</div>
      ${loading() ? `<div class="dsk-grid3">${ctx.subCardSk().repeat(3)}</div>` : subGrid(SUB.schemes, S.subFiltered)}
    </section>
    ${subExpCard()}`);
};
// Every match on the page, no View all (internal review with Robin, 24 Dec: eight schemes don't need a second page). The key
// schemes lead, then the rest by amount; All, Central and State sit where View all was.
const subAllSec = () => { const { S, ui } = ctx; const m = ctx.matchFor(ctx.LIST_DEFAULT());
  const list = [...m.keys, ...[...m.others].sort((a, b) => b.upto - a.upto)].filter((x) => !S.subFilter || x.gov.startsWith(S.subFilter));
  const gov = ['All', 'Central', 'State'].map((t) => ui.chip({ label: t, selected: (S.subFilter || 'All') === t, attrs: { 'data-act': 'sub-filter', 'data-id': t, 'data-static': '' } })).join('');
  return `<section class="dsk-sec" aria-labelledby="dsk-skey-t">
      <div class="dsk-sec__head"><div><h2 class="dsk-sec__title" id="dsk-skey-t">${S.refine ? 'Refined matches' : 'Subsidy schemes'}<span class="dsk-count dsk-sec__count" aria-live="polite">${list.length}</span></h2>${subLoc()}</div><div class="dsk-sgov" role="toolbar" aria-label="Filter subsidies">${gov}</div></div>
      ${loading() ? `<div class="dsk-grid3">${ctx.subCardSk().repeat(6)}</div>` : `<div class="dsk-grid3 dsk-sgrid ${S.subFiltered ? 'is-filtered' : ''}">${list.map((x, i) => ctx.subCard(x, i)).join('')}${list.length ? '' : `<p class="dsk-snone">No ${S.subFilter.toLowerCase()} schemes for this unit yet.</p>`}${subNewUnit(list.length)}</div>`}
    </section>`; };
// Planning a new unit: the big banner is now the grid's last card. It takes the places the schemes leave open in their
// last row (one or two), and is a slim strip under them when the row is full.
const subNewUnit = (n) => `<section class="dsk-snew ${['is-strip', 'is-two', 'is-one'][n % 3]}" aria-labelledby="dsk-snew-t">${sky()}
      <div class="dsk-snew__art" aria-hidden="true"><img src="img/sub/explore.webp" alt=""></div>
      <div class="dsk-snew__txt"><h3 class="dsk-snew__t" id="dsk-snew-t">Planning a new unit?</h3><p class="dsk-snew__s">See the schemes you could get in another state, or for a new product line.</p></div>
      ${ctx.ui.button({ label: 'Explore now', variant: 'outline', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'sub-explore' } })}
    </section>`;
const subExpCard = () => `<section class="dsk-card dsk-sexp" aria-labelledby="dsk-sexp-t">
      ${sky()}<div class="dsk-sexp__txt"><h2 class="dsk-sexp__t" id="dsk-sexp-t">Planning a new unit in another state, or a new product line?</h2><p class="dsk-sexp__s">See the schemes a new unit could get, by state, sector and size.</p>
        ${ctx.ui.button({ label: 'Explore now', variant: 'outline', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'sub-explore' } })}</div>
      <div class="dsk-sexp__art" aria-hidden="true"><img src="img/sub/explore.webp" alt=""></div>
    </section>`;

/* Explore listing: one toolbar row (Refine + All / Central / State on the left, the count and the unit's place on the
   right), then Key schemes and Other schemes on the 3-up grid. Exploring a new unit swaps the toolbar's left side for
   the four answer chips (mobile's crit row). */
// Exploring a new unit: the four answers as one card of label/value fields with the factory art, as the old desktop
// Explore frame 2289:331249 (each field opens its question, the shared crit data-act).
const critCard = (f, ch) => `<section class="dsk-card dsk-scrit" aria-label="Showing subsidies for">${['state', 'sector', 'activity', 'size'].map((k) => `<button type="button" class="dsk-scrit__f ${ch && ch.includes(k) ? 'is-changed' : ''}" data-act="crit" data-id="${k}" aria-label="${ctx.CRIT[k].label}: ${f[k]}. Change"><span>${ctx.CRIT[k].label}</span><b>${f[k]}${ic('alt-arrow-down')}</b></button>`).join('')}<div class="dsk-scrit__art" aria-hidden="true"><img src="img/sub/explore.webp" alt=""></div></section>`;
const subCrumbs = (last, mid) => crumbs([['Subsidies', 'data-act="home-subsidies"'], ...(mid ? [mid] : []), [last]]);
D['sub-list'] = () => {
  const { S, ui } = ctx; const f = S.listFor || ctx.LIST_DEFAULT(); const m = ctx.matchFor(f);
  const pass = (x) => (!S.listFilter || x.gov.startsWith(S.listFilter)) && (!S.listBen || ctx.hasType(x, S.listBen));
  const keys = m.keys.filter(pass), others = m.others.filter(pass), n = keys.length + others.length;
  const ch = S.critChanged; S.critChanged = null; const moved = ch || S.listFiltered;
  const answered = (S.refine || []).filter(Boolean).length;
  const gov = ['All', 'Central', 'State'].map((t) => ui.chip({ label: t, selected: (S.listFilter || 'All') === t, attrs: { 'data-act': 'list-filter', 'data-id': t, 'data-static': '' } })).join('');
  const left = f.mine ? `<button type="button" class="chip lbar__ref" data-act="sub-refine" aria-label="${answered ? `Refined by ${answered} answers. Edit answers` : 'Refine your matches'}">${ic('tuning-2')}<span>Refine</span>${answered ? `<span class="lbar__n" aria-hidden="true">${answered}</span>` : ''}</button><span class="chiprow__div" aria-hidden="true"></span>${ctx.benChip()}${gov}`
    : gov;
  const right = `<p class="lstat__n ${moved ? 'is-changed' : ''}" aria-live="polite">${loading() ? ctx.sk('96px', 18) : `${n} ${n === 1 ? 'match' : 'matches'}`}</p>${f.mine ? `<button type="button" class="lstat__loc" data-act="sub-basis" aria-label="${ctx.unitPlace(f)}. What these matches are based on">${ic('map-point')}<span>${ctx.unitPlace(f)}</span></button>` : ''}`;
  let body;
  if (S.ui === 'error') body = subErr();
  else if (!m.all.length && !loading()) body = `${f.mine ? '' : critCard(f, ch)}<div class="state dsk-state"><img class="dsk-state__art" src="img/sub/listing-unit.png" alt=""><h2 aria-live="polite">No subsidies match these answers</h2><p>Try another activity or enterprise size.</p>${ui.button({ label: 'Change answers', variant: 'secondary', attrs: { 'data-act': 'crit-all' } })}</div>`;
  else body = `${f.mine ? '' : critCard(f, ch)}<div class="dsk-sbar" role="toolbar" aria-label="Filter subsidies"><div class="dsk-sbar__l">${left}</div><div class="dsk-sbar__r">${right}</div></div>
    <div class="dsk-slist">${keys.length || loading() ? `<section class="dsk-sec"><h2 class="dsk-sec__title">Key schemes</h2>${loading() ? `<div class="dsk-grid3">${ctx.subCardSk().repeat(3)}</div>` : subGrid(keys, moved)}</section>` : ''}
    ${others.length ? `<section class="dsk-sec"><h2 class="dsk-sec__title">Other schemes</h2>${subGrid(others, moved)}</section>` : ''}
    ${!n && !loading() ? `<p class="dsk-snone">${ctx.noneLine()}</p>` : ''}
    ${f.mine && !answered ? subRefineCard(true) : ''}</div>`;
  return page('sub-list', `<div class="dsk-detail">${subCrumbs(f.mine ? ctx.listTitle(f) : 'Explore for a new unit')}<h2 class="dsk-dtitle">${f.mine ? ctx.listTitle(f) : 'Explore subsidies for a new unit'}</h2>${body}</div>`, { title: '' });
};

/* Scheme detail, laid out as the old desktop frame 2289:331605 (Shreya, 13 Dec: "older screens for subsidies"): the scheme's
   logo and name as the page title, a sky hero with "Assistance up to" (P0, mobile ruling) and Calculate estimate, the
   operating period in its glass strip; the first four benefits as tiles, the rest as compact rows under "Other
   benefits"; documents. The rail: expert help and the official links. Content is mobile's (no How to apply until
   mobile has it; no expert photo, it would be a stand-in person). */
const subDisc = '<p class="dsk-sdisc">Estimates are indicative. The final amount depends on policy terms and department procedures.</p>';
const benRow = (k) => { const b = ctx.BEN[k]; return `<button type="button" class="dsk-sbrow" data-act="sub-ben-open" data-id="${k}"><span class="btile__ic btile__ic--${b.tone}">${ic(b.icon, 20)}</span><span class="dsk-sbrow__t"><b>${b.tile}</b><span>${b.val} ${b.unit}</span></span>${ic('alt-arrow-right')}</button>`; };
// Shreya's expert banner (20 Dec, Figma playground 8, 88:14326): a real person and the MSME47 verified seal
const expertCard = () => `<section class="dsk-card dsk-rail__card dsk-sexpert"><h3 class="dsk-sexpert__t">Get help from our<br><span>subsidy experts</span></h3>
  <img class="dsk-sexpert__seal" src="img/sub/msme47-verified.svg" width="42" height="42" alt=""><img class="dsk-sexpert__ph" src="img/sub/expert.webp" width="133" height="190" alt="An MSME47 subsidy expert">
  ${ctx.ui.button({ label: 'Talk to an expert', variant: 'secondary', size: 'sm', iconLeft: 'headphones-round', attrs: { 'data-act': 'help' } })}</section>`;
function subDetail(overlay = '') {
  const { S, ui, crore } = ctx; const x = ctx.schemeById(S.schemeId) || ctx.schemeById('textile'); const d = ctx.DETAIL[x.id];
  const est = d && S.estRes && S.estRes.at === x.id ? S.estRes : null;
  const list = d ? d.benefits : []; const docs = d ? d.docs : ctx.COMMON_DOCS;
  const cta = est ? `<div class="sest dsk-sest"><button type="button" class="sest__main" data-act="sub-est-view"><span>Your estimate</span><b>${crore(est.total)}</b>${ic('alt-arrow-right')}</button><button type="button" class="sest__mod" data-act="sub-calc">Modify</button></div>`
    : d && !d.noEst ? ui.button({ label: 'Calculate estimate', variant: 'primary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'sub-calc' } }) : ''; // noEst: the estimate covers the textile policy for now
  const title = `<div class="dsk-stitle">${ctx.schemeLogo(x, 'dsk-stitle__logo')}<div><h2 class="dsk-dtitle">${x.name}</h2><p class="dsk-stitle__s">${x.gov}</p></div></div>`;
  // The tooltip sits outside the hero, which clips its sky; the wrapper anchors it under the label.
  const hero = `<div class="dsk-sdwrap"><section class="dsk-hero dsk-sdhero" aria-label="Assistance">
    <div class="dsk-hero__sky" aria-hidden="true"><div class="dsk-hero__drift" style="${drift(100, 0)}"><i class="dsk-hero__cloud dsk-hero__cloud--a"></i><i class="dsk-hero__cloud dsk-hero__cloud--b"></i><i class="dsk-hero__cloud dsk-hero__cloud--a2"></i><i class="dsk-hero__cloud dsk-hero__cloud--b2"></i></div></div>
    <div class="dsk-sdhero__top"><div class="dsk-hero__head"><button type="button" class="dsk-hero__lbl dsk-sdhero__lbl" aria-describedby="dsk-upto-tip">Assistance up to ${ic('info-circle')}</button><p class="dsk-hero__fig">${ctx.amtFig(x)}</p>${cta ? `<div class="dsk-sdhero__cta">${cta}</div>` : ''}</div>
      <div class="sart dsk-sart" data-act="sub-art" aria-hidden="true"><img class="sart__podium" src="img/sub/detail-art-podium.webp" alt=""><img class="sart__cash" src="img/sub/detail-art-cash.webp" alt=""><img class="sart__coins" src="img/sub/detail-art-coins.png" alt=""></div></div>
    ${d ? `<div class="dsk-hero__glass"><div class="dsk-speriod"><span class="dsk-fact__icon">${ic('calendar', 20)}</span><div><p class="dsk-fact__lbl">Operating period</p><p class="dsk-speriod__v">${d.until ? `${d.since} – ${d.until}` : `Since ${d.since}`}</p></div>${d.until ? '' : ctx.tag(['Ongoing scheme', 'success'])}</div></div>` : ''}
  </section><span class="dsk-tip" role="tooltip" id="dsk-upto-tip">The most this scheme can give a unit, across all its benefits. What you get depends on your investment, your unit's location and the department's approval.</span></div>`;
  // A long list (past ctx.LONG_LIST, e.g. Aatmanirbhar's 17) shows 4 tiles and opens the rest in the searchable drawer
  // (mobile's subBenAll, as a drawer), instead of 13 inline rows.
  const main4 = list.slice(0, 4), rest = list.slice(4); const long = list.length > ctx.LONG_LIST;
  const bens = d ? `<section class="dsk-sec"><h2 class="dsk-sec__title dsk-sec__title--sm">Benefits<span class="dsk-count dsk-sec__count">${list.length}</span></h2><div class="bgrid dsk-bgrid">${main4.map(ctx.benTile).join('')}</div>${long ? `<div class="dsk-sall">${ui.button({ label: `See all ${list.length} benefits`, variant: 'secondary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'sub-ben-all' } })}</div>` : ''}</section>
      ${rest.length && !long ? `<section class="dsk-sec"><h2 class="dsk-sec__title dsk-sec__title--xs">Other benefits<span class="dsk-count dsk-sec__count">${rest.length}</span></h2><div class="dsk-sbrows">${rest.map(benRow).join('')}</div></section>` : ''}`
    : `<section class="dsk-sec"><h2 class="dsk-sec__title dsk-sec__title--sm">Benefits</h2><div class="snote"><span class="snote__ic">${ic('info-circle', 20)}</span><p><b>Benefit details aren’t published by the department yet.</b> An expert can confirm what applies to your unit.</p></div></section>`;
  // One AI Mitra nudge about this policy, under the benefits (Shreya, 14 Dec: "reusing one of our AI nudge to ask AI Mitra
  // about the policy might be a value addition in both mobile and desktop"). Same questions as mobile's mitraAsk.
  const ask = d ? d.ask : 'What does this policy offer a unit like mine?';
  // Documents sit in the rail on desktop (Shreya, 13 Dec: "Documents you need can move to the right panel in the desktop version no?")
  const docsCard = `<section class="dsk-card dsk-rail__card"><h3 class="dsk-rail__t">${d && d.docsTitle || 'Documents you’ll need'}<span class="dsk-count dsk-sec__count">${docs.length}</span></h3>${d && d.docsLead ? `<p class="dsk-rail__p">${d.docsLead}</p>` : ''}<ul class="dsk-sdocs">${docs.map(([nm, sub]) => `<li class="dsk-rail__row"><span class="dsk-rail__i">${ic('document-text')}</span><span class="dsk-sdocs__t"><b>${nm}</b>${sub ? `<small>${sub}</small>` : ''}</span></li>`).join('')}</ul></section>`;
  const links = `<section class="dsk-card dsk-rail__card">${[['global', 'Policy website', 'Read the full policy'], ['document-add', 'Application portal', `Apply online on the ${x.gov.startsWith('State') ? 'state' : 'government'} portal`]].map(([icn, t, sub]) => `<button type="button" class="dsk-rail__doc dsk-slink" data-act="sub-link" data-id="${t}"><span class="dsk-rail__i">${ic(icn)}</span><span><b>${t}</b><small>${sub}</small></span>${ic('arrow-right-up')}</button>`).join('')}</section>`;
  const rail = `<aside class="dsk-rail">${expertCard()}${docsCard}${links}</aside>`;
  return page(S.route, `<div class="dsk-detail">${subCrumbs(x.name)}${title}<div class="dsk-detail__grid"><div class="dsk-detail__main">${hero}${bens}${ask ? mitraBar(ask) : ''}${subDisc}</div>${rail}</div></div>`, { title: '', cls: overlay ? 'est' : 'sdet', overlay });
}
D['sub-detail'] = () => subDetail();

/* Your estimate opens as a side drawer over the scheme (Shreya, 13 Dec: "Your estimate shouldn't be a separate page. It
   needs to be a side drawer kinda thing"). The route stays sub-estimate, so mobile's flow and handlers are unchanged:
   See my estimate and the estimate pill open it, close / the scrim / Esc go back to the scheme. Inside: mobile's money
   pile and count-up (estPlay, called from after()), the breakdown, what more could add, and the actions. */
D['sub-estimate'] = () => {
  const { S, crore, BEN } = ctx; const r = S.estRes || ctx.estimate(ctx.estDefault()); const x = ctx.schemeById(r.at) || ctx.schemeById('textile'); const all = ctx.estCfg(x.id).ben; // what the estimator covers for this scheme, same as mobile
  if (!S.schemeId) S.schemeId = x.id;
  const got = r.rows.filter((w) => w.amt > 0); const n = got.length; const gap = n > 4 ? 300 : 460; const land = (i) => 420 + i * gap;
  const step = n > 4 ? 12 : 18; const cum = got.map((_, i) => got.slice(0, i + 1).reduce((t, w) => t + w.amt, 0));
  const DX = [0, -10, 9, -5, 7, -8, 4, -3];
  const thud = ['sub-rise 480ms var(--motion-ease) 40ms both', ...got.map((_, i) => `epile-thud 260ms var(--motion-ease) ${land(i)}ms`)].join(', ');
  const others = all.filter((k) => !got.some((w) => w.k === k)); const end = land(Math.max(n - 1, 0)) + 360;
  const row = (w) => { const j = got.indexOf(w); return `<div class="ebrk__row ${w.amt ? '' : 'is-na'}" style="--d:${j >= 0 ? land(j) : end}ms"><span class="ebrk__txt"><b>${BEN[w.k].title}</b><span>${w.how}</span></span><span class="ebrk__amt">${w.amt ? (w.amt < 1e5 ? ctx.inr(w.amt) : crore(w.amt)) : 'Not offered'}</span></div>`; };
  const lower = (k) => { const t = BEN[k].tile; return /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; };
  const still = shownDrawer === 'est' ? 'is-still' : '';
  const drawerHtml = `<div class="dsk-drawer-scrim ${still}" data-act="back" aria-hidden="true"></div>
    <aside class="dsk-drawer dsk-edrawer ${still}" role="dialog" aria-modal="true" aria-labelledby="dsk-edrawer-t" tabindex="-1">
      <div class="dsk-modal__head"><div class="dsk-modal__titles"><h2 class="dsk-modal__title" id="dsk-edrawer-t">Your estimate</h2><p>${x.name}</p></div>${ctx.ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'back' } })}</div>
      <div class="dsk-edrawer__body">
        <div class="dsk-ehero">${sky()}
          <div class="epile" data-act="est-pile" aria-hidden="true" style="--thud:${thud};--step:${step}px;--h:${Math.max(152, 91 + (n - 1) * step)}px"><img class="epile__pod" src="img/money/podium.webp" alt="">${got.map((w, i) => `<span class="epile__b" style="--i:${i};--dx:${DX[i]}px;--d:${land(i) - 300}ms"><img src="img/money/bundle.png" alt=""></span>`).join('')}</div>
          <p class="dsk-ehero__lbl">You could get</p>
          <p class="dsk-ehero__fig" data-est-steps="${cum.join(',')}" data-est-at="${got.map((_, i) => land(i)).join(',')}">${crore(r.total)}</p>
          <p class="dsk-ehero__ctx">From ${n} benefit${n === 1 ? '' : 's'}</p>
        </div>
        <div class="dsk-edrawer__sec"><div class="dsk-edrawer__h"><h3 class="dsk-rail__t">Breakdown</h3>${ctx.ui.button({ label: 'Edit answers', variant: 'link', iconLeft: 'pen-2', attrs: { 'data-act': 'est-edit' } })}</div>
          <div class="ebrk dsk-ebrk">${r.rows.map(row).join('')}<div class="ebrk__tot" style="--d:${end}ms"><span>Total estimate</span><b>${crore(r.total)}</b></div></div></div>
        ${others.length ? `<div class="snote"><span class="snote__ic">${ic('info-circle', 20)}</span><p><b>${others.length} more benefit${others.length === 1 ? '' : 's'} could add to this,</b> like ${others.slice(0, 2).map(lower).join(' and ')}. <button type="button" class="est__link" data-act="sub-calc">Add them</button></p></div>` : ''}
        ${subDisc}
      </div>
      <div class="dsk-modal__foot dsk-edrawer__foot">${ctx.ui.button({ label: 'Done', variant: 'primary', size: 'md', attrs: { 'data-act': 'back' } })}${ctx.ui.button({ label: 'Talk to an expert', variant: 'outline', size: 'md', iconLeft: 'headphones-round', attrs: { 'data-act': 'help' } })}</div>
    </aside>`;
  return subDetail(drawerHtml);
};

/* Refine your matches, desktop (Shreya, 13 Dec: "It's bad… After clicking 'try now', I don't need one more click. Start
   away"). No intro step: Try now / Edit answers land on question 1. One head row (title, "Question N of 6", close), a thin
   progress bar, the question, then Yes / No as mobile's choice buttons (17 Dec; the radio rows read odd here); picking one
   moves on (mobile's ref-ans). Back on the left of the footer, Skip or Show my matches on the right. */
function refineSheet() {
  const { S, REF_Q, ui } = ctx; if (S.refStep < 0) S.refStep = 0; const q = S.refStep; const a = S.refDraft || (S.refDraft = []);
  const last = q === REF_Q.length - 1;
  // Answers as mobile's choice buttons (Shreya, 17 Dec: "like buttons for Yes, No… similar to mobile. The radio button's weird").
  const opts = ['Yes', 'No'].map((o) => `<button type="button" class="rch ${a[q] === o ? 'is-on' : ''}" role="radio" aria-checked="${a[q] === o}" data-act="ref-ans" data-id="${o}">${a[q] === o ? ctx.icon('check-circle', 20) : ''}<span>${o}</span></button>`).join('');
  // Editing applied answers: Clear all answers sits with Back on the left (Shreya, 20 Dec)
  const clr = S.refine ? ui.button({ label: 'Clear all answers', variant: 'link', className: 'btn--link-dark dsk-rq__clear', attrs: { 'data-act': 'ref-clear' } }) : '';
  const back = q > 0 || clr ? `<div class="dsk-modal__alt">${q > 0 ? ui.button({ label: 'Back', variant: 'ghost', size: 'md', iconLeft: 'alt-arrow-left', attrs: { 'data-act': 'ref-go', 'data-id': String(q - 1) } }) : ''}${clr}</div>` : '';
  const next = last ? ui.button({ label: 'Show my matches', variant: 'primary', size: 'md', attrs: { 'data-act': 'ref-apply' } })
    : ui.button({ label: 'Skip', variant: 'ghost', size: 'md', attrs: { 'data-act': 'ref-go', 'data-id': String(q + 1) } });
  return `<div class="sheet__head"><h2 class="sheet__title">Refine your matches</h2><p aria-live="polite">Question ${q + 1} of ${REF_Q.length}</p></div>
    <div class="dsk-rq__pg" aria-hidden="true">${REF_Q.map((_, i) => `<i class="${i < q ? 'is-done' : i === q ? 'is-on' : ''}"></i>`).join('')}</div>
    <p class="dsk-rq__q" id="rq-q">${REF_Q[q]}</p>
    <div class="rq__opts dsk-rq__opts" role="radiogroup" aria-labelledby="rq-q">${opts}</div>
    <div class="sheet__actions">${next}${back}</div>`;
}

/* ---------------- Desktop dialog (from a mobile sheet) ---------------- */
function dialog(id) {
  let html;
  try { html = id === 'subRefine' ? refineSheet() : ctx.SHEETS[id](); } catch (err) { // a sheet that throws must not freeze the page (13 Dec: a pile crash blocked every click)
    console.error(err);
    html = `<h2 class="sheet__title">Something went wrong</h2><p class="body-m body-m--v">This step couldn’t open. Close it and try again.</p><div class="sheet__actions">${ctx.ui.button({ label: 'Close', variant: 'secondary', attrs: { 'data-act': 'close-sheet' } })}</div>`;
  }
  const t = document.createElement('template'); t.innerHTML = html;
  const f = t.content;
  const celebrate = !!f.querySelector('.ms, .sheet__center'); // milestone sheets keep their centred moment and sky
  f.querySelectorAll(celebrate ? '.sheet__grab' : '.sheet__grab, .sheet__sky').forEach((n) => n.remove());
  const h = f.querySelector('.sheet__title');
  let head = ''; let alt = '';
  if (h && !celebrate) {
    const box = h.closest('.apply__head, .sheet__head') || h;
    box.querySelectorAll('[data-act="close-sheet"]').forEach((n) => n.remove());
    h.id = 'dsk-modal-t'; h.classList.add('dsk-modal__title');
    // Dialog standard (DESIGN.md, desktop dialogs): the head holds the title and at most a one-line description, never
    // an action. A button there (e.g. the apply step's "Change amount") becomes the footer's back action, at the left.
    const others = box === h ? [] : [...box.children].filter((n) => n !== h);
    others.filter((n) => n.matches('button, .btn')).forEach((b) => { alt = ctx.ui.button({ label: b.textContent.trim() || b.getAttribute('aria-label') || 'Back', variant: 'ghost', size: 'md', iconLeft: 'alt-arrow-left', attrs: { 'data-act': b.dataset.act } }); });
    const extras = others.filter((n) => !n.matches('button, .btn')).map((n) => n.outerHTML).join('');
    head = `<div class="dsk-modal__titles">${h.outerHTML}${extras}</div>`;
    box.remove();
  }
  f.querySelectorAll('[data-act="close-sheet"].iconbtn').forEach((n) => n.remove());
  // Calculate estimate opens as a side drawer, like Your estimate (Shreya, 14 Dec: "This whole calculate estimate flow is a
  // side drawer"): same 520 panel from the right; the step's dock becomes the drawer's footer. A benefit's rates open the
  // same way (Shreya, 14 Dec, on Capital subsidy: "Open these also as a side drawer").
  const drawer = DRAWERS.includes(id);
  f.querySelectorAll('.sdet__n').forEach((n) => { n.className = 'dsk-count dsk-sec__count'; }); // the desktop count pill
  // A benefit's own documents use the rail's document rows (icon tile, name, note), not mobile's boxed list.
  f.querySelectorAll('ul.sdocs').forEach((ul) => { ul.className = 'dsk-sdocs'; ul.querySelectorAll('li').forEach((li) => { const nm = li.querySelector('b')?.textContent || ''; const sub = li.querySelector('.sdocs__txt > span')?.textContent || ''; li.className = 'dsk-rail__row'; li.innerHTML = `<span class="dsk-rail__i">${ic('document-text')}</span><span class="dsk-sdocs__t"><b>${nm}</b>${sub ? `<small>${sub}</small>` : ''}</span>`; }); });
  if (drawer) f.querySelectorAll('.sheet__dock').forEach((d) => { d.classList.replace('sheet__dock', 'sheet__actions'); d.querySelectorAll('.sheet__foot').forEach((p) => { p.classList.add('dsk-sdisc'); f.insertBefore(p, d); }); });
  const actions = f.querySelector('.sheet__actions');
  // No Cancel on desktop (Shreya, 13 Dec: "Do we need cancel if we have a close button?"): the ✕ closes. A Close button
  // stays only when it is the dialog's sole action (the error dialog).
  const closers = actions ? [...actions.querySelectorAll('[data-act="close-sheet"]')] : [];
  if (actions && actions.querySelectorAll('.btn').length > closers.length) closers.forEach((n) => n.remove());
  const foot = actions ? `<div class="dsk-modal__foot">${actions.innerHTML}${alt ? `<div class="dsk-modal__alt">${alt}</div>` : ''}</div>` : '';
  actions?.remove();
  const body = [...f.childNodes].map((n) => n.outerHTML ?? n.textContent).join('').trim();
  const close = ctx.ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } });
  // A dialog that is already open re-renders still: its scrim and scale-in play once, on open (Shreya, 13 Dec: "There's
  // flicker problem whenever moving from one question to another in refine matches"). Mobile does the same with is-still.
  const still = shownSheet === id || (drawer && DRAWERS.includes(shownSheet)) ? 'is-still' : ''; // drawer to drawer (all benefits ⇄ one benefit) swaps in place
  return `<div class="sheet-scrim dsk-scrim ${drawer ? 'dsk-scrim--drawer' : ''} ${still}" data-act="scrim"><div class="sheet dsk-modal dsk-modal--${id} ${drawer ? 'dsk-modal--drawer' : ''} ${celebrate ? 'is-celebrate' : ''}" role="dialog" aria-modal="true" tabindex="-1" ${head ? 'aria-labelledby="dsk-modal-t"' : 'aria-label="Dialog"'}>
    <div class="dsk-modal__head">${head}${close}</div>
    <div class="dsk-modal__body">${body}</div>${foot}
  </div></div>`;
}
let shownSheet = null; // the dialog on screen after the last render
const DRAWERS = ['subEst', 'subBenefit', 'subBenAll', 'cmr', 'emiDates', 'unplaced', 'bmrInfo', 'loanEdit']; // loanEdit is a side drawer again: it carries OPL's whole lender form now (EOD sync: "lender confirmation via side drawer") // sheets that open as the right side drawer on desktop (cmr: the rank card's details, 14 Dec; emiDates: Check your payment dates, 14 Dec)
// Side drawers slide in once, when they open. A re-render underneath (picking an offer, Edit answers opening the
// calculator over Your estimate) keeps them still (14 Dec, the Subsidies session's "flicker in the BG" fix, same rule).
let shownDrawer = null;
let modalFor = null; // focus moves into a dialog once, when it opens
function focusModal() {
  const m = ctx.app.querySelector('.dsk-modal');
  if (!m) { modalFor = null; return; }
  if (modalFor === ctx.S.sheet) return;
  modalFor = ctx.S.sheet;
  // The dialog itself takes focus, not a field (Shreya, 13 Dec, via the Loan session: "Can you not keep this in default
  // focus everytime when it opens up? Desktop mein"). Keyboard and screen readers land in the dialog; Tab reaches the
  // first control; clicking the amount puts the caret at the end (app.js focusin).
  m.focus({ preventScroll: true });
}
function trapTab(e) { // Tab stays inside an open dialog
  const m = ctx.app.querySelector('.dsk-modal'); if (!m || e.key !== 'Tab') return false;
  const els = [...m.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent);
  if (!els.length) return false;
  const i = els.indexOf(document.activeElement);
  if (e.shiftKey && (i <= 0)) { e.preventDefault(); els[els.length - 1].focus(); return true; }
  if (!e.shiftKey && i === els.length - 1) { e.preventDefault(); els[0].focus(); return true; }
  return false;
}

D.home = () => D.loans();

/* ---------------- Loan offers (Phase 2) ----------------
   Mobile order, desktop form: the amount prompt until an amount is set, Top 3 picks (the Overview card), then All offers
   as comparison rows (old desktop 357:102436 / 507:84666) with the shared quick filters, Filters and Sort. With an amount
   set, every figure is quoted at that amount, and a lender that can't lend it shows its limit in warning and sorts last. */
const emi = (p, rate, months) => { const r = rate / 1200; const f = (1 + r) ** months; return (p * r * f) / (f - 1); };
const offersList = () => { const ids = matches(); const need = ctx.S.need; return need ? [...ids].sort((x, y) => (ctx.L[x].upto < need) - (ctx.L[y].upto < need)) : ids; };
// "How much do you need?" lives in the filter row as its lead chip (Shreya, 13 Dec: the banner was awkward; the mobile
// ruling put "your amount" first in the sort-and-filter row). Unset it asks; set it shows the amount and reopens the dialog.
const amountChip = () => (ctx.S.need
  ? `<button type="button" class="chip is-selected dsk-amtchip" data-act="need" aria-label="Your amount, ${ctx.lakh(ctx.S.need)}. Change it">${ic('hand-money')}<span>${ctx.lakh(ctx.S.need)}</span>${ic('pen-2')}</button>`
  : `<button type="button" class="chip dsk-amtchip" data-act="need" aria-label="Set the amount you need, to see your EMI with each lender">${ic('hand-money')}<span>How much do you need?</span>${ic('alt-arrow-down')}</button>`) + '<span class="dsk-filters__div" aria-hidden="true"></span>';
// Offer row (Shreya, 13 Dec: "what about those rows", Figma U4qbHETO3ayJTZyUeuVmnq 1440:74705 "All 7 offers"; "current DS
// is the rule"). One white card per lender: logo 40, name over "type · cover", tags at the far right; then four figures
// (label over value) and Compare + Apply now at the end of that line. Arrangement from the frame, tokens from the DS.
function offerRow(id) {
  const { L, S } = ctx; const l = L[id]; const need = S.need; const on = S.compare.has(id);
  const amt = need ? Math.min(need, l.upto) : l.upto; const short = need && l.upto < need;
  const fig = (lbl, v) => `<div class="dsk-orow__fig"><p class="dsk-orow__lbl">${lbl}</p><p class="dsk-orow__val">${v}</p></div>`;
  const cover = l.cover.replace(/ cover$/, '');
  return `<article class="dsk-orow ${on ? 'is-picked' : ''}">
    <div class="dsk-orow__lender">${ctx.logo(id, 'md')}<div class="dsk-orow__who"><p class="dsk-orow__name">${l.name}</p><p class="dsk-orow__type">${l.type} · ${cover}</p></div>${l.badge ? `<div class="dsk-orow__tags">${ctx.tag(l.badge)}</div>` : ''}</div>
    <div class="dsk-orow__figs">
      ${fig(need ? 'Your amount' : 'Amount', short ? `<span class="is-short">${ctx.lakh(amt)}<span class="sr-only">, the most it lends, less than your ${ctx.lakh(need)}</span></span>` : ctx.lakh(amt))}
      ${fig('Interest', `${l.rate.toFixed(2)}%<small>p.a.</small>`)}
      ${fig('Tenure', `${l.tenure / 12} years`)}
      ${fig('Processing fee', need ? `${ctx.inr((amt * l.fee) / 100)}` : `${l.fee}%`)}
      <div class="dsk-orow__acts">${ctx.ui.check({ label: 'Compare', checked: on, attrs: { 'data-act': 'compare', 'data-id': id } })}${ctx.ui.button({ label: 'Apply now', variant: 'secondary', size: 'sm', iconRight: 'arrow-right', attrs: { 'data-act': 'apply-one', 'data-id': id } })}</div>
    </div>
  </article>`;
}
const skRow = () => `<article class="dsk-orow" aria-hidden="true"><div class="dsk-orow__lender">${ctx.sk('40px', 40, 'sk--round')}<div class="stack gap-6">${ctx.sk('140px', 16)}${ctx.sk('200px', 12)}</div></div><div class="dsk-orow__figs">${ctx.sk('72px', 44)}${ctx.sk('72px', 44)}${ctx.sk('72px', 44)}${ctx.sk('72px', 44)}</div></article>`;
D.offers = () => {
  const { S, ALL, PICKS } = ctx; const ids = offersList(); const n = S.cats.size;
  const empty = S.ui === 'empty' || (!ids.length && !loading());
  const list = loading() ? skRow() + skRow() + skRow()
    : empty ? `<div class="dsk-empty">${ctx.ui.empty({ iconName: 'magnifer', title: S.ui === 'empty' ? 'No loan offers yet' : 'No loans match these filters', body: S.ui === 'empty' ? 'We’ll show offers here once lenders have looked at your business profile.' : 'Try removing a filter to see more lenders.', action: S.ui === 'empty' ? '' : ctx.ui.button({ label: 'Clear filters', variant: 'secondary', size: 'sm', attrs: { 'data-dact': 'cats-clear' } }) })}</div>`
    : ids.map(offerRow).join('');
  const body = S.ui === 'error'
    ? `<div class="state dsk-state"><span class="state__icon state__icon--err">${ic('danger-circle', 28)}</span><h2>Couldn’t load loan offers</h2><p>Check your connection and try again.</p>${ctx.ui.button({ label: 'Try again', variant: 'secondary', attrs: { 'data-act': 'retry' } })}</div>`
    : `${S.ui === 'empty' ? '' : `<section class="dsk-sec" aria-labelledby="dsk-picks-t">
        <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dsk-picks-t">Top 3 picks</h2></div>
        <div class="dsk-grid3">${loading() ? skCard() + skCard() + skCard() : PICKS.map((id) => pickCard(id)).join('')}</div>
      </section>`}
      <section class="dsk-sec" aria-labelledby="dsk-all-t">
        <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dsk-all-t">All offers<span class="dsk-count dsk-sec__count">${n ? ids.length : ALL.length}</span></h2></div>
        ${filterRow(loading() ? '' : amountChip())}
        <div class="dsk-orows ${empty ? 'is-empty' : ''}">${list}</div>
      </section>`;
  return page('offers', body);
}; // mobile's Finance Hub home has no desktop twin

/* ---------------- Desktop-only controls ---------------- */
function onClick(e) {
  const { S } = ctx;
  const tab = e.target.closest('[data-tab]');
  if (tab) {
    const id = tab.dataset.tab;
    if (id === 'overview') { if (!OVERVIEW.includes(ctx.S.route)) ctx.go('loans'); }
    else if (id === 'offers') ctx.go('offers');
    else if (id === 'track') ctx.go('track');
    else if (id === 'compare') { if (ctx.S.route !== 'compare') { S.picked = new Set(S.compare); ctx.go('compare'); } }
    else if (id === 'loans') { if (ctx.S.route !== 'mine') ctx.go('mine'); }
    return;
  }
  const el = e.target.closest('[data-dact]');
  if (!el) { if (S.dpop && !e.target.closest('.dsk-pop')) { S.dpop = null; ctx.render(false); } return; }
  const act = el.dataset.dact; const id = el.dataset.id;
  if (act === 'pal-open') { palOpen(); return; }
  if (act === 'kfs-agree') { e.preventDefault(); if (S.kfsRead) { S.kfsAgree = !S.kfsAgree; S.dPdfTop = ctx.app.querySelector('#dsk-pdf')?.scrollTop || 0; ctx.render(false); } return; }
  if (act === 'kfs-ro') { S.docFor = id; ctx.go('kfs-doc'); return; }
  if (act === 'to-track') { ctx.go('track'); return; }
  if (act === 'nesl-step') { if ((S.nesl || 0) < 3) { S.nesl = (S.nesl || 0) + 1; ctx.render(false); } else ctx.go('confirming', { replace: true }); return; }
  if (act === 'cmp-need') { if (S.sheet === 'amount') { S.amtFor = 'compare'; ctx.render(false); } return; } // the shared 'need' opened the amount sheet for Offers; on Compare its button reads Compare loans and lands back here
  if (act === 'cmp-remove') { S.compare.delete(id); S.picked.delete(id); ctx.render(false); return; }
  if (act === 'cmp-add') { if (S.compare.size < 3) { S.compare.add(id); S.picked.add(id); } ctx.render(false); return; }
  if (act === 'drawer-open') { S.dDraft = new Set(S.compare); S.dQ = ''; S.dCat = 'All'; S.dDrawer = true; ctx.render(false); ctx.app.querySelector('.dsk-drawer input')?.focus(); return; }
  if (act === 'drawer-close') { if (e.target === el || !el.classList.contains('dsk-drawer-scrim')) { S.dDrawer = false; ctx.render(false); } return; }
  if (act === 'drawer-pick') { const d = S.dDraft; if (d.has(id)) d.delete(id); else if (d.size < 3) d.add(id); ctx.render(false); return; }
  if (act === 'drawer-cat') { S.dCat = id; ctx.render(false); return; }
  if (act === 'drawer-done') { S.compare = new Set(S.dDraft); S.picked = new Set([...S.picked].filter((x) => S.compare.has(x)).concat([...S.compare].filter((x) => !S.picked.has(x)))); S.dDrawer = false; ctx.render(false); return; }
  if (act === 'pal-close') { if (e.target === el) palClose(); return; }
  if (act === 'pal-go') { palGo(+id); return; }
  if (act === 'nav-toggle') { S.dskNav = !S.dskNav; ctx.render(false); }
  else if (act === 'pop') { S.dpop = S.dpop === id ? null : id; ctx.render(false); }
  else if (act === 'sort') { S.dsort = id; S.dpop = null; ctx.render(false); }
  else if (act === 'cats-clear') { S.cats.clear(); ctx.render(false); }
}
function onGlobalKey(e) { // ⌘K / Ctrl K opens search from anywhere on the desktop view
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (ctx.S.dskPal) palClose(); else palOpen(); }
}
function onPalKey(e) {
  if (!ctx.S.dskPal) return false;
  const n = palResults().length;
  if (e.key === 'Escape') { e.preventDefault(); palClose(); return true; }
  if (e.key === 'ArrowDown') { e.preventDefault(); pal.i = (pal.i + 1) % Math.max(n, 1); palRefresh(); return true; }
  if (e.key === 'ArrowUp') { e.preventDefault(); pal.i = (pal.i - 1 + n) % Math.max(n, 1); palRefresh(); return true; }
  if (e.key === 'Enter') { e.preventDefault(); palGo(pal.i); return true; }
  return false;
}
function onKey(e) {
  if (onPalKey(e)) return;
  if (ctx.S.dDrawer && e.key === 'Escape') { e.preventDefault(); ctx.S.dDrawer = false; ctx.render(false); return; }
  if (e.key === 'Escape' && document.activeElement?.matches?.('.dsk-sdhero__lbl')) { document.activeElement.blur(); return; }
    if (!ctx.S.sheet && ctx.S.route === 'sub-estimate' && e.key === 'Escape') { e.preventDefault(); ctx.app.querySelector('.dsk-edrawer [data-act="back"]')?.click(); return; }
  if (ctx.S.sheet && e.key === 'Escape') { e.preventDefault(); ctx.app.querySelector('.dsk-modal__head [data-act="close-sheet"]')?.click(); return; }
  if (ctx.S.sheet && trapTab(e)) return;
  if (e.key === 'Escape' && ctx.S.dpop) { ctx.S.dpop = null; ctx.render(false); }
}

// The canvas is zoomed to fit next to the presenter panel, so the layout keeps its real pixel sizes.
function fit() {
  const pres = document.querySelector('.pres');
  const room = window.innerWidth - (pres && getComputedStyle(pres).display !== 'none' ? pres.offsetWidth : 0) - 112;
  const z = Math.min(1, room / CANVAS.w, (window.innerHeight - 48) / CANVAS.h);
  ctx.app.style.setProperty('--dsk-fit', String(Math.max(0.4, z)));
  ctx.app.style.setProperty('--dsk-w', `${CANVAS.w}px`);
  if (CANVAS.full) { ctx.app.classList.add('is-full'); ctx.app.style.setProperty('--dsk-fit', '1'); ctx.S.dskGauge = true; } // review shots show the gauge settled
}

export function mount(c) {
  ctx = c;
  ({ debt: DEBT, term: TERM, trend: TREND, todayIdx: TODAY } = ctx.PORT);
  ctx.S.dskNav = CANVAS.w < 1280; // the sidebar folds to icons below 1280
  ctx.app.classList.add('device--desktop');
  // Desktop-only Compare states (Figma 1440:74936 empty, 1440:75096 one offer, 1440:75317 drawer), as presenter steps
  Object.assign(ctx.PRESETS, {
    'compare-empty': () => { ctx.S.compare = new Set(); ctx.S.picked = new Set(); ctx.S.dDrawer = false; return ['compare', null]; },
    'compare-one': () => { ctx.S.compare = new Set(['sidbi']); ctx.S.picked = new Set(['sidbi']); ctx.S.dDrawer = false; return ['compare', null]; },
    'compare-drawer': () => { ctx.S.compare = new Set(['sidbi']); ctx.S.picked = new Set(['sidbi']); ctx.S.dDraft = new Set(['sidbi', 'citi']); ctx.S.dQ = ''; ctx.S.dCat = 'All'; ctx.S.dDrawer = true; return ['compare', null]; },
  });
  const _cmp = ctx.PRESETS.compare; ctx.PRESETS.compare = () => { ctx.S.dDrawer = false; return _cmp(); };
  document.querySelectorAll('[data-deskonly]').forEach((a) => { a.hidden = false; });
  ctx.app.addEventListener('click', onClick);
  ctx.app.addEventListener('keydown', onKey);
  ctx.app.addEventListener('input', (e) => {
    if (e.target.matches('[data-pal-input]')) { pal.q = e.target.value; pal.i = 0; palRefresh(); }
    if (e.target.matches('[data-drawer-q]')) { ctx.S.dQ = e.target.value; const l = ctx.app.querySelector('.dsk-drawer__list'); if (l) l.innerHTML = drawerRows(); }
  });
  document.addEventListener('keydown', onGlobalKey);
  fit(); window.addEventListener('resize', fit);
  return {
    screen: (route) => (D[route] ? D[route]() : fallback(route)),
    // Sheets become desktop dialogs (Shreya, 12 Dec: "this is not how modals look in desktop"): no drag handle or sky,
    // the title left in a header with a close button, the body scrolls, and the actions sit bottom right with the
    // primary last. The sheet content and its data-acts are reused, so the flow and its handlers stay shared.
    overlay: (id) => dialog(id),
    after: () => {
      focusModal();
      ctx.askReveal();
      shownSheet = ctx.S.sheet || null;
      shownDrawer = ctx.S.route === 'compare' && ctx.S.dDrawer ? 'compare' : ctx.S.route === 'sub-estimate' ? 'est' : null;
      if (ctx.S.sheet === 'subRefine' && !ctx.app.querySelector('.dsk-modal')?.contains(document.activeElement)) ctx.app.querySelector('.dsk-rq__opt[aria-checked="true"], .dsk-rq__opt')?.focus({ preventScroll: true }); // each question re-renders; keyboard stays on the answers
      if (ctx.S.route === 'kfs-doc') mountPdf();
      if (ctx.S.route === 'sub-estimate') { ctx.estPlay(); const dr = ctx.app.querySelector('.screen:not(.is-still) .dsk-edrawer'); if (dr && !ctx.S.sheet) dr.focus({ preventScroll: true }); }
      if (ctx.S.route === 'subsidies') ctx.subAfter();
      if (![...OVERVIEW, 'mine'].includes(ctx.S.route)) ctx.S.dskGauge = false; // the sweep replays on the next visit to Overview or My loans
      else { mountGauge(); if (OVERVIEW.includes(ctx.S.route)) mountTrend(); }
      if (ctx.S.route === 'mine') { ctx.watchEmiEnd(ctx.app); ctx.dpDelight(ctx.app); }
      ctx.app.querySelector('.dsk-pop')?.querySelector('button, input')?.focus({ preventScroll: true });
    },
  };
}
