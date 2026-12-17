// Dashboard · desktop view (?view=desktop), 17 Dec. app.js keeps the state, presets and every data-act handler; this
// module only renders, as Finance Hub's desktop.js does, so the two views share one story and can't fork.
//
// Desktop and mobile are separate experiences (Shreya, 15 Dec), built from the dashboard's own elements: the BMR hero,
// To-dos by AI Mitra, Business at a glance (3D art popping out), Money for your business (the building on its green
// hill) and Your network. Same data and copy as mobile; the layout is desktop's own: a wide band you scan, cards in a
// row, hover on what you can open.
//
// The shell (sidebar, top bar, page header, search window, dialogs and drawers) is Finance Hub's, the reference hub
// (Shreya, 17 Dec): same classes from ../loan-application/desktop.css, same rules. Numbers: DESKTOP-SPEC.md.
//   Row 1 (8 + 4 cols): the BMR hero on the sky · To-dos by AI Mitra
//   Business at a glance: three cards
//   Money for your business: the hill band, Subsidies and Loans side by side
//   Your network: the intro on the left, two businesses on the right

const q = new URLSearchParams(location.search);
const CANVAS = { w: [1024, 1280, 1440].includes(+q.get('w')) ? +q.get('w') : 1440, h: 900, full: q.get('h') === 'full' }; // ?w=1280 and ?h=full for review shots
let ctx;
const ic = (n, s = 16) => ctx.icon(n, s);

/* ---------------- Shell (Finance Hub's, desktop.js) ---------------- */
const NAV = [
  ['Know your business', [['home-angle', 'Dashboard', 'home'], ['round-graph', 'BMR insights'], ['money-bag-rupee', 'GST'], ['bill', 'Taxes'], ['buildings', 'Bank']]],
  ['Get financing', [['banknote-2', 'Loans', 'loans'], ['hand-stars', 'Subsidies', 'subsidies'], ['pie-chart', 'Equity'], ['shield-star', 'Insurance']]],
  ['Grow business', [['shop-2', 'Discovery Hub', 'discovery'], ['feed', 'News']]],
];
// Dashboard is this page; Loans and Subsidies open Finance Hub's desktop; Discovery Hub opens through the shell
// (js/shell.js, by data-side); the rest answer as they do in Finance Hub.
const navItem = ([icn, label, key]) => `<button type="button" class="dsk-nav__item" data-act="side" data-to="${key || ''}" data-side="${label}" ${key === 'home' ? 'aria-current="page"' : ''}>${ic(icn, 18)}<span class="dsk-nav__txt">${label}</span></button>`;
const navToggle = () => ctx.ui.iconButton({ name: 'sidebar-minimalistic', size: 'sm', className: 'dsk-navtog', label: ctx.S.dskNav ? 'Show sidebar' : 'Hide sidebar', attrs: { 'data-dact': 'nav-toggle' } });
const sidebar = () => `<aside class="dsk-nav" aria-label="Main">
    <div class="dsk-nav__head">
      <button type="button" class="dsk-biz" data-act="soon" aria-label="Switch business. Ratan Fabrics Pvt. Ltd.">
        ${ctx.ui.avatar({ name: 'Ratan Fabrics', size: 'sm', accent: 'teal' })}<span class="dsk-biz__name">Ratan Fabrics</span>${ic('alt-arrow-down')}
      </button>${ctx.S.dskNav ? '' : navToggle()}
    </div>
    ${NAV.map(([label, items]) => `<nav class="dsk-nav__group" aria-label="${label}"><p class="dsk-nav__label">${label}</p>${items.map(navItem).join('')}</nav>`).join('')}
    <div class="dsk-nav__foot">${navItem(['headphones-round', 'Help & Support'])}${navItem(['settings', 'Settings'])}</div>
  </aside>`;

/* Search window (⌘K / Ctrl K), Finance Hub's: recent first, then Pages, Businesses, To-dos and Help */
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KEY = MAC ? '⌘K' : 'Ctrl K';
let pal = { q: '', i: 0 };
const searchIndex = () => [
  ...[['Score breakdown', 'round-graph', 'breakdown'], ['Loans overview', 'banknote-2', 'loans'], ['Loan offers', 'banknote-2', 'offers'], ['Subsidies', 'hand-stars', 'subsidies'], ['Discovery Hub', 'shop-2', 'discovery']]
    .map(([t, icon, act]) => ({ g: 'Pages', t, icon, act })),
  ...NET3().map((b) => ({ g: 'Businesses', t: b.name, sub: `${b.sector} · ${b.loc}`, img: ctx.DH(b.logo), act: 'biz', id: b.id })),
  ...ctx.TODOS.map((t) => ({ g: 'To-dos', t: t.title, sub: `${t.day} ${t.mon} · ${t.due}`, icon: 'calendar', act: 'todo' })),
  { g: 'Help', t: 'Talk to an OPL expert', icon: 'headphones-round', act: 'help' },
];
const RECENT = ['Score breakdown', 'Sundar Textiles Co.', 'Loan offers'];
function palResults() {
  const all = searchIndex(); const s = pal.q.trim().toLowerCase();
  if (!s) return RECENT.map((t) => all.find((x) => x.t === t)).filter(Boolean).map((x) => ({ ...x, kind: { Pages: 'Page', Businesses: 'Business', 'To-dos': 'To-do', Help: 'Help' }[x.g], g: 'Recent' }));
  return all.filter((x) => `${x.t} ${x.sub || ''}`.toLowerCase().includes(s)).slice(0, 12);
}
const esc = (t) => ctx.esc(t);
const hl = (t) => { const s = pal.q.trim(); if (!s) return esc(t); const i = t.toLowerCase().indexOf(s.toLowerCase()); return i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + s.length))}</mark>${esc(t.slice(i + s.length))}`; };
function palList() {
  const rs = palResults();
  if (!rs.length) return `<div class="dsk-pal__empty"><p>No matches for “${esc(pal.q)}”</p><span>Try a page, a business or a deadline.</span></div>`;
  let last = ''; pal.i = Math.min(pal.i, rs.length - 1);
  return rs.map((x, k) => {
    const head = x.g !== last ? `<p class="dsk-pal__group">${x.g}</p>` : ''; last = x.g;
    return `${head}<button type="button" class="dsk-pal__row" role="option" id="pal-${k}" data-dact="pal-go" data-id="${k}" aria-selected="${k === pal.i}">${x.img ? `<img class="dsk-pal__logo" src="${x.img}" alt="">` : `<span class="dsk-pal__icon">${ic(x.icon)}</span>`}<span class="dsk-pal__t"><span class="dsk-pal__name">${hl(x.t)}</span>${x.sub ? `<span class="dsk-pal__sub">${esc(x.sub)}</span>` : ''}</span>${k === pal.i ? '<span class="dsk-pal__enter" aria-hidden="true">↵</span>' : x.g === 'Recent' ? `<span class="dsk-pal__kind">${x.kind}</span>` : ''}</button>`;
  }).join('');
}
const palette = () => (ctx.S.dskPal ? `<div class="dsk-pal-scrim" data-dact="pal-close"><div class="dsk-pal" role="dialog" aria-modal="true" aria-label="Search">
    <label class="dsk-pal__field"><span class="dsk-pal__lead" aria-hidden="true">${ic('magnifer', 20)}</span><input type="text" placeholder="Search pages, businesses and deadlines" value="${esc(pal.q)}" data-pal-input role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant="pal-${pal.i}" autocomplete="off"><kbd class="dsk-kbd">Esc</kbd></label>
    <div class="dsk-pal__list" id="pal-list" role="listbox">${palList()}</div>
    <div class="dsk-pal__foot"><span><kbd class="dsk-kbd">↑</kbd><kbd class="dsk-kbd">↓</kbd> to move</span><span><kbd class="dsk-kbd">↵</kbd> to open</span></div>
  </div></div>` : '');
function palRefresh() { const l = ctx.app.querySelector('.dsk-pal__list'); if (l) l.innerHTML = palList(); ctx.app.querySelector('[data-pal-input]')?.setAttribute('aria-activedescendant', `pal-${pal.i}`); ctx.app.querySelector(`#pal-${pal.i}`)?.scrollIntoView({ block: 'nearest' }); }
function palOpen() { pal = { q: '', i: 0 }; ctx.S.dskPal = true; ctx.render(false); ctx.app.querySelector('[data-pal-input]')?.focus(); }
function palClose() { ctx.S.dskPal = false; ctx.render(false); }
function palGo(k) {
  const x = palResults()[k]; if (!x) return; ctx.S.dskPal = false; ctx.render(false);
  if (x.act === 'breakdown') ctx.openSheet('breakdown');
  else if (x.act === 'loans' || x.act === 'offers' || x.act === 'subsidies') location.href = ctx.hub('loan-application', x.act);
  else if (x.act === 'discovery') location.href = ctx.discovery('repeat');
  else if (x.act === 'biz') location.href = ctx.discovery(x.id === 'sundar' ? 'bizSundar' : 'repeat');
  else if (x.act === 'todo') ctx.app.querySelector('.dbd-todos')?.scrollIntoView({ block: 'nearest', behavior: ctx.reduced ? 'auto' : 'smooth' });
  else ctx.toast('Calling an OPL expert is outside this prototype');
}

const topbar = () => `<header class="dsk-top">
    <div class="dsk-top__start">${ctx.S.dskNav ? navToggle() : ''}
    <button type="button" class="dsk-searchpill" data-dact="pal-open" aria-keyshortcuts="${MAC ? 'Meta+K' : 'Control+K'}">${ic('magnifer')}<span>Search</span><kbd class="dsk-kbd">${KEY}</kbd></button></div>
    <div class="dsk-top__acts">
      ${ctx.ui.iconButton({ name: 'headphones-round', label: 'Help & Support', attrs: { 'data-act': 'help' } })}
      ${ctx.ui.iconButton({ name: 'bell', label: 'Notifications', dot: true, attrs: { 'data-act': 'soon' } })}
      ${ctx.ui.iconButton({ name: 'chat-round-dots', label: 'Messages', dot: true, attrs: { 'data-act': 'soon' } })}
      <div class="dsk-lang" role="group" aria-label="Language"><button type="button" aria-pressed="true">EN</button><button type="button" aria-pressed="false" lang="hi" data-act="soon">हिं</button></div>
    </div>
  </header>`;
// AI prompt, Finance Hub's: the bare mark, the question in quiet text, an arrow on hover
const mitraRow = (question) => `<button type="button" class="dsk-ask" data-act="mitra" aria-label="Ask AI Mitra: ${question}"><img class="dsk-ask__mark" src="../../assets/img/ai-mitra.svg" width="16" height="16" alt=""><span class="dsk-ask__q">${question}</span>${ic('arrow-right')}</button>`;

/* ---------------- Row 1 (8 + 4 cols), Finance Hub Overview's composition: the sky hero · Your BMR ----------------
   Not a translation of mobile's column (Shreya, 17 Dec: "It needn't be exact translation of mobile… we have taken some
   conscious decisions" on desktop). The calls carried from Finance Hub desktop:
   - the hero is a figure on the sky, with the supporting figures as facts in the glass and one quiet AI question;
   - BMR sits beside the hero as the same "Your BMR" card (EOD sync, 15 Dec: OPL wants BMR highlighted);
   - figures are plain (Shreya's 15 Dec edit on My loans: plain figures replaced the illustrated glance cards);
   - sections are a small title, then cards in a row; actions are Secondary sm; View all in navy;
   - AI is one quiet row per card, never a card or a tinted band of its own. */
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
// Business at a glance, as one answer: revenue first, then what came in, went out and stayed (mobile's three cards)
const FACTS = [['hand-money', 'Money received', '₹42 Lakh'], ['card', 'Money paid', '₹39 Lakh'], ['wallet-money', 'Average balance', '₹6.1 Lakh', ['down', '8%']]];
const delta = ([dir, v]) => `<span class="dbd-delta dbd-delta--${dir}">${ic(dir === 'up' ? 'alt-arrow-up' : 'alt-arrow-down', 14)}${v}<span class="sr-only">${dir === 'up' ? ' up' : ' down'}</span></span>`;
const hero = () => `<section class="dsk-hero dbd-hero" aria-labelledby="dbd-hero-t">
    <div class="dsk-hero__sky" aria-hidden="true"><div class="dsk-hero__drift" style="${drift(100, 0)}"><i class="dsk-hero__cloud dsk-hero__cloud--a"></i><i class="dsk-hero__cloud dsk-hero__cloud--b"></i><i class="dsk-hero__cloud dsk-hero__cloud--a2"></i><i class="dsk-hero__cloud dsk-hero__cloud--b2"></i></div></div>
    <div class="dsk-hero__head"><p class="dsk-hero__lbl" id="dbd-hero-t">Revenue, last 12 months</p><p class="dsk-hero__fig">₹4.2 Crore${delta(['up', '12%'])}</p></div>
    <div class="dsk-hero__glass">
      <div class="dsk-hero__facts">${FACTS.map(([icn, l, v, d]) => `<div class="dsk-fact"><span class="dsk-fact__icon">${ic(icn, 24)}</span><div><p class="dsk-fact__lbl">${l}</p><p class="dsk-fact__val">${v}${d ? delta(d) : ''}</p></div></div>`).join('')}</div>
      ${mitraRow('Why is my cash down when sales are up?')}
    </div>
  </section>`;
// Your BMR: Finance Hub Overview's card (desktop.js mineBmr), same parts and classes
const bmrCard = () => `<section class="dsk-cmr dsk-dp-bmrcard dbd-bmr" aria-labelledby="dbd-bmr-t">
    <header class="dsk-cmr__head"><h2 class="dsk-cmr__title" id="dbd-bmr-t">Your BMR<button type="button" class="dsk-info" data-act="breakdown" aria-label="Score breakdown">${ic('info-circle', 16)}</button></h2><p class="dsk-cmr__date">Updated every month</p></header>
    <div class="dsk-cmr__body"><button type="button" class="dp-bmrsec__b" data-act="breakdown" aria-label="Your BMR is 2, excellent. Score breakdown">${ctx.bmrBadge()}</button></div>
    ${mitraRow('How can I improve my BMR?')}
  </section>`;

/* ---------------- To-dos by AI Mitra: the deck becomes one card of rows ----------------
   References (Deel "For you today", Xero Tasks, Expensify To-dos, Bonsai My tasks): a home's to-dos are short rows in one
   card, nearest first, each with its one action. Every deadline shows at once; "Later" reordered the deck, so it stays
   on mobile. Sent rows stay in the list, marked, so the owner can see what went to the CA. */
const todoRow = (t) => { const sent = ctx.S.sent.has(t.id); return `<li class="dbd-todo ${t.urgent && !sent ? 'is-urgent' : ''} ${sent ? 'is-sent' : ''}">
    <span class="db-todo__date"><b>${t.day}</b><small>${t.mon}</small></span>
    <span class="dbd-todo__t"><b>${t.title}</b><small>${t.sub}</small></span>
    <span class="tag ${sent ? 'tag--success' : t.urgent ? 'tag--warning' : ''}">${sent ? 'Sent to your CA' : t.due}</span>
    <span class="dbd-todo__act">${sent ? '' : ctx.btn('Send to CA', 'send-ca', { size: 'sm', variant: 'secondary', attrs: { 'data-id': t.id, 'aria-label': `Send ${t.title} to your CA` } })}</span>
  </li>`; };
const todos = () => { const left = ctx.TODOS.filter((t) => !ctx.S.sent.has(t.id)).length; return `<section class="dsk-card dbd-todos" aria-labelledby="dbd-todos-t">
    <header class="dbd-todos__head"><div><h2 class="dsk-sec__title" id="dbd-todos-t">To-dos${left ? `<span class="dsk-count dsk-sec__count">${left}</span>` : ''}</h2>
      <p class="dbd-sec__sub">${left ? `${left === 1 ? '1 deadline is' : `${left} deadlines are`} coming up. Missing them adds a fine or interest.` : 'You’re all caught up. Your CA has your deadlines.'}</p></div>
      <p class="dbd-by"><img src="../../assets/img/ai-mitra.svg" width="16" height="16" alt="">By AI Mitra</p></header>
    <ul class="dbd-todos__list">${ctx.TODOS.map(todoRow).join('')}</ul>
  </section>`; };

/* ---------------- Money for your business: Shreya's card (Figma 1399:4330, 18 Dec) plus a trust line and a CTA ----------------
   3D art, name, label, amount with the logos on the amount line; the footer names who stands behind the money and holds the one CTA. */
const FIN = () => [
  { name: 'Subsidies', lbl: 'Get assistance up to', amt: '₹2 Crore', art: 'banner-bank.png', artW: 50, trust: 'Official government schemes', logos: [ctx.FH('sub/logo-gujarat.png'), ctx.FH('sub/logo-msme.png')], more: 7, cta: 'See all subsidies', id: 'subsidies' },
  { name: 'Loans', lbl: 'Borrow up to', amt: '₹50 Lakh', art: 'banner-cash.png', artW: 48, trust: 'RBI-regulated lenders only', logos: [ctx.FH('sidbi.png'), ctx.FH('hdfc.svg'), ctx.FH('bob.png'), ctx.FH('sbi.png')], more: 1, cta: 'See all offers', id: 'offers' },
];
const finCard = (f) => `<article class="dsk-card dbd-fin">
    <img class="dbd-fin__art" src="img/${f.art}" width="${f.artW}" height="40" alt="">
    <h3 class="dbd-fin__t">${f.name}</h3>
    <div class="dbd-fin__amt"><div><p>${f.lbl}</p><b>${f.amt}</b></div>${ctx.logoStack(f.logos, f.more)}</div>
    <div class="dbd-fin__foot"><p class="dbd-fin__seal">${ic('shield-check', 16)}${f.trust}</p>${ctx.btn(f.cta, 'to-finance', { size: 'sm', variant: 'secondary', iconRight: 'alt-arrow-right', attrs: { 'data-id': f.id } })}</div>
  </article>`;
const money = () => `<section class="dsk-sec" aria-labelledby="dbd-money-t">
    <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dbd-money-t">Money for your business</h2></div>
    <div class="dsk-grid2">${FIN().map(finCard).join('')}</div>
  </section>`;

/* ---------------- Your network: three businesses in a row ---------------- */
// Mobile's two (app.js NET), plus a third from Discovery Hub's list (Aarti Spinners) so the row fills the grid
const NET3 = () => [...ctx.NET, { id: 'aarti', name: 'Aarti Spinners', loc: 'Rajkot, Gujarat', exp: '15 years', sector: 'Cotton yarn', logo: 21, covers: [34, 55, 56], more: 3, note: 'Spins cotton yarn in Rajkot, a short drive from your unit.' }];
const netCard = (b) => `<article class="dsk-card dbd-biz" role="link" tabindex="0" data-act="open-biz" data-id="${b.id}" aria-label="${esc(b.name)}, ${esc(b.loc)}">
    <div class="dbd-biz__id"><img src="${ctx.DH(b.logo)}" alt=""><span><b>${esc(b.name)}</b><small>${esc(b.loc)}</small></span></div>
    <div class="dbd-biz__figs"><span><small>Industry</small><b>${b.sector}</b></span><span><small>Experience</small><b>${b.exp}</b></span></div>
    <div class="dbd-biz__ph">${b.covers.map((c) => `<img src="${ctx.DH(c)}" alt="">`).join('')}<span>+${b.more}</span></div>
    <p class="dbd-biz__note">${b.note}</p>
    <div class="dbd-biz__acts">${ctx.S.asked.has(b.id) ? `<span class="dbd-todo__done">${ic('check-circle', 16)}Request sent</span>` : ctx.btn('Connect', 'connect', { size: 'sm', variant: 'secondary', iconLeft: 'user-plus', attrs: { 'data-id': b.id, 'data-name': b.name } })}${ctx.ui.iconButton({ name: 'chat-round-line', label: `Message ${b.name}`, size: 'sm', attrs: { 'data-act': 'open-biz', 'data-id': b.id } })}</div>
  </article>`;
const network = () => `<section class="dsk-sec" aria-labelledby="dbd-net-t">
    <div class="dsk-sec__head"><div><h2 class="dsk-sec__title" id="dbd-net-t">Your network</h2><p class="dbd-sec__sub">1,240 textile businesses in Gujarat are on OPL. 14 could be buyers or suppliers for you.</p></div>${`<button type="button" class="btn btn--link dsk-viewall" data-act="to-discovery"><span>View all</span>${ic('alt-arrow-right')}</button>`}</div>
    <div class="dsk-grid3">${NET3().map(netCard).join('')}</div>
  </section>`;

/* ---------------- Page ---------------- */
function page() {
  const { S } = ctx;
  return `<section class="screen dsk dbd ${S.dskNav ? 'is-collapsed' : ''}">
    ${sidebar()}
    <div class="dsk-main body">
      ${topbar()}
      <div class="dsk-page dbd-page">
        <div class="dsk-head dbd-head"><p class="dbd-head__date">Saturday, 12 December</p><h1 class="dsk-head__title">Welcome, ${ctx.BIZ}</h1></div>
        <div class="dsk-row">${hero()}${bmrCard()}</div>
        ${money()}
        ${todos()}
        ${network()}
      </div>
    </div>
    ${palette()}
  </section>`;
}

/* Score breakdown opens as Finance Hub's side drawer (its rank details open the same way: DRAWERS 'cmr', 'bmrInfo').
   The mobile sheet's content and data-acts are reused; the head follows the desktop dialog standard (DESIGN.md §2). */
let shownSheet = null;
function overlay(id) {
  const t = document.createElement('template'); t.innerHTML = ctx.SHEETS[id]();
  const f = t.content; f.querySelector('.sheet__grab')?.remove();
  const h = f.querySelector('.sheet__title'); let head = '';
  if (h) { const box = h.closest('.sheet__head') || h; h.id = 'dsk-modal-t'; h.classList.add('dsk-modal__title'); head = `<div class="dsk-modal__titles">${[...box.children].map((n) => n.outerHTML).join('')}</div>`; box.remove(); }
  // "To maintain your rank" lives here on desktop: the BMR card stays as slim as Finance Hub's
  const src = f.querySelector('.db-src');
  if (src) { const t = document.createElement('template'); t.innerHTML = `<section class="dbd-keep" aria-labelledby="dbd-keep-t"><h3 id="dbd-keep-t">To maintain your rank</h3><ul>${ctx.TIPS.map(([icn, x]) => `<li><span class="dbd-keep__i">${ic(icn, 16)}</span>${x}</li>`).join('')}</ul></section>`; src.before(t.content); }
  // AI is subtle on desktop (DESIGN.md §2): the sheet's tinted ask row becomes Finance Hub's quiet AI row
  f.querySelectorAll('.db-ask').forEach((n) => { const t = document.createElement('template'); t.innerHTML = mitraRow(n.textContent.trim()); n.replaceWith(t.content); });
  const body = [...f.childNodes].map((n) => n.outerHTML ?? n.textContent).join('').trim();
  const still = shownSheet === id ? 'is-still' : '';
  return `<div class="sheet-scrim dsk-scrim dsk-scrim--drawer ${still}" data-act="scrim"><div class="sheet dsk-modal dsk-modal--drawer dbd-drawer" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="dsk-modal-t">
    <div class="dsk-modal__head">${head}${ctx.ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
    <div class="dsk-modal__body">${body}</div>
  </div></div>`;
}
let modalFor = null;
function after() {
  const m = ctx.app.querySelector('.dsk-modal');
  if (!m) modalFor = null; else if (modalFor !== ctx.S.sheet) { modalFor = ctx.S.sheet; m.focus({ preventScroll: true }); }
  shownSheet = ctx.S.sheet || null;
}

/* ---------------- Desktop-only controls ---------------- */
function onClick(e) {
  const el = e.target.closest('[data-dact]'); if (!el) return;
  const act = el.dataset.dact;
  if (act === 'pal-open') palOpen();
  else if (act === 'pal-close') { if (e.target === el) palClose(); }
  else if (act === 'pal-go') palGo(+el.dataset.id);
  else if (act === 'nav-toggle') { ctx.S.dskNav = !ctx.S.dskNav; ctx.render(false); }
}
function onKey(e) {
  if (ctx.S.dskPal) {
    const n = palResults().length;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); palClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); pal.i = (pal.i + 1) % Math.max(n, 1); palRefresh(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); pal.i = (pal.i - 1 + n) % Math.max(n, 1); palRefresh(); }
    else if (e.key === 'Enter') { e.preventDefault(); palGo(pal.i); }
    return;
  }
  const m = ctx.app.querySelector('.dsk-modal'); // Tab stays inside an open drawer
  if (m && e.key === 'Tab') {
    const els = [...m.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent);
    if (!els.length) return; const i = els.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); els[els.length - 1].focus(); } else if (!e.shiftKey && i === els.length - 1) { e.preventDefault(); els[0].focus(); }
  }
}
// The canvas is zoomed to fit next to the presenter panel, so the layout keeps its real pixel sizes (Finance Hub's fit)
function fit() {
  const pres = document.querySelector('.pres');
  const room = window.innerWidth - (pres && getComputedStyle(pres).display !== 'none' ? pres.offsetWidth : 0) - 112;
  const z = Math.min(1, room / CANVAS.w, (window.innerHeight - 48) / CANVAS.h);
  ctx.app.style.setProperty('--dsk-fit', String(Math.max(0.4, z)));
  ctx.app.style.setProperty('--dsk-w', `${CANVAS.w}px`);
  if (CANVAS.full) { ctx.app.classList.add('is-full'); ctx.app.style.setProperty('--dsk-fit', '1'); }
}

export function mount(c) {
  ctx = c;
  ctx.S.dskNav = CANVAS.w < 1280; // the sidebar folds to icons below 1280, as in Finance Hub
  ctx.app.classList.add('device--desktop');
  ctx.app.addEventListener('click', onClick);
  ctx.app.addEventListener('keydown', onKey, true);
  ctx.app.addEventListener('input', (e) => { if (e.target.matches('[data-pal-input]')) { pal.q = e.target.value; pal.i = 0; palRefresh(); } });
  document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (ctx.S.dskPal) palClose(); else palOpen(); } });
  fit(); window.addEventListener('resize', fit);
  return { screen: page, overlay, after };
}
