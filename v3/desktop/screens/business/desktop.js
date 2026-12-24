const q = new URLSearchParams(location.search);
const CANVAS = { w: [1024, 1280, 1440].includes(+q.get('w')) ? +q.get('w') : 1440, h: 900, full: q.get('h') === 'full' };
let ctx;
const ic = (n, s = 16) => ctx.icon(n, s);
const esc = (t) => ctx.ui.esc(String(t));

/* ---------------- Shell (Finance Hub's) ---------------- */
const ROW_OF = { home: 'bmr', bmr: 'bmr', swot: 'bmr', analytics: 'bmr', gst: 'gst', itr: 'itr', bank: 'bank' };
const NAV = [
  ['Know your business', [['home-angle', 'Dashboard'], ['round-graph', 'BMR insights', 'bmr'], ['money-bag-rupee', 'GST', 'gst'], ['bill', 'ITR', 'itr'], ['buildings', 'Bank', 'bank']]],
  ['Get financing', [['banknote-2', 'Loans', 'loans'], ['hand-stars', 'Subsidies', 'subsidies'], ['pie-chart', 'Equity'], ['shield-star', 'Insurance']]],
  ['Grow business', [['shop-2', 'Discovery Hub'], ['feed', 'News']]],
];
const navItem = ([icn, label, to]) => `<button type="button" class="dsk-nav__item" data-dact="side" data-to="${to || ''}" data-side="${label}" ${to && to === ROW_OF[ctx.S.route] ? 'aria-current="page"' : ''}>${ic(icn, 18)}<span class="dsk-nav__txt">${label}</span></button>`;
const navToggle = () => ctx.ui.iconButton({ name: 'sidebar-minimalistic', size: 'sm', className: 'dsk-navtog', label: ctx.S.dskNav ? 'Show sidebar' : 'Hide sidebar', attrs: { 'data-dact': 'nav-toggle' } });
const sidebar = () => `<aside class="dsk-nav" aria-label="Main">
    <div class="dsk-nav__head"><span class="dsk-brand" role="img" aria-label="MSME47"><span class="dsk-brand__mark" aria-hidden="true">47</span><span class="dsk-brand__name" aria-hidden="true">MSME47</span></span>${ctx.S.dskNav ? '' : navToggle()}</div>
    ${NAV.map(([label, items]) => `<nav class="dsk-nav__group" aria-label="${label}"><p class="dsk-nav__label">${label}</p>${items.map(navItem).join('')}</nav>`).join('')}
    <div class="dsk-nav__foot">${navItem(['headphones-round', 'Help & Support'])}${navItem(['settings', 'Settings'])}</div>
  </aside>`;

/* Search window (⌘K / Ctrl K), Finance Hub's: recent first, then pages, records and people you trade with */
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KEY = MAC ? '⌘K' : 'Ctrl K';
let pal = { q: '', i: 0 };
const searchIndex = () => [
  ...[['BMR insights', 'round-graph', 'bmr'], ['GST · Sales', 'chart-square', 'gst:sales'], ['GST · Input tax credit', 'wallet-money', 'gst:itc'], ['GST · Compliance', 'shield-check', 'gst:comp'],
    ['Income tax returns', 'bill', 'itr:overview'], ['Ratios', 'chart-2', 'itr:ratios'], ['Download profit and loss, balance sheet', 'download-minimalistic', 'itr:dl'], ['Bank statements', 'buildings', 'bank'], ['Where you stand (SWOT)', 'medal-ribbon-star', 'swot'], ['Analytics Insights', 'chart-square', 'analytics']]
    .map(([t, icon, act]) => ({ g: 'Pages', t, icon, act })),
  ...ctx.BUYERS.slice(0, 5).map(([n, p]) => ({ g: 'Buyers', t: n, sub: `${p}% of your sales`, icon: 'users-group-rounded', act: 'sheet:buyers' })),
  ...ctx.SUPPLIERS.slice(0, 5).map(([n, p]) => ({ g: 'Suppliers', t: n, sub: `${p}% of your purchases`, icon: 'delivery', act: 'sheet:suppliers' })),
  ...Object.entries(ctx.RATIO).map(([k, r]) => ({ g: 'Ratios', t: r.name, sub: r.sub, icon: 'chart-2', act: `ratio:${k}` })),
];
const RECENT = ['GST · Compliance', 'Mehta Garments', 'Receivable days'];
function palResults() {
  const all = searchIndex(); const s = pal.q.trim().toLowerCase();
  if (!s) return RECENT.map((t) => all.find((x) => x.t === t)).filter(Boolean).map((x) => ({ ...x, kind: { Pages: 'Page', Buyers: 'Buyer', Suppliers: 'Supplier', Ratios: 'Ratio' }[x.g], g: 'Recent' }));
  return all.filter((x) => `${x.t} ${x.sub || ''}`.toLowerCase().includes(s)).slice(0, 12);
}
const hl = (t) => { const s = pal.q.trim(); if (!s) return esc(t); const i = t.toLowerCase().indexOf(s.toLowerCase()); return i < 0 ? esc(t) : `${esc(t.slice(0, i))}<mark>${esc(t.slice(i, i + s.length))}</mark>${esc(t.slice(i + s.length))}`; };
function palList() {
  const rs = palResults();
  if (!rs.length) return `<div class="dsk-pal__empty"><p>No matches for “${esc(pal.q)}”</p><span>Try a page, a buyer or a ratio.</span></div>`;
  let last = ''; pal.i = Math.min(pal.i, rs.length - 1);
  return rs.map((x, k) => {
    const head = x.g !== last ? `<p class="dsk-pal__group">${x.g}</p>` : ''; last = x.g;
    return `${head}<button type="button" class="dsk-pal__row" role="option" id="pal-${k}" data-dact="pal-go" data-id="${k}" aria-selected="${k === pal.i}"><span class="dsk-pal__icon">${ic(x.icon)}</span><span class="dsk-pal__t"><span class="dsk-pal__name">${hl(x.t)}</span>${x.sub ? `<span class="dsk-pal__sub">${esc(x.sub)}</span>` : ''}</span>${k === pal.i ? '<span class="dsk-pal__enter" aria-hidden="true">↵</span>' : x.g === 'Recent' ? `<span class="dsk-pal__kind">${x.kind}</span>` : ''}</button>`;
  }).join('');
}
const palette = () => (ctx.S.dskPal ? `<div class="dsk-pal-scrim" data-dact="pal-close"><div class="dsk-pal" role="dialog" aria-modal="true" aria-label="Search">
    <label class="dsk-pal__field"><span class="dsk-pal__lead" aria-hidden="true">${ic('magnifer', 20)}</span><input type="text" placeholder="Search pages, buyers and ratios" value="${esc(pal.q)}" data-pal-input role="combobox" aria-expanded="true" aria-controls="pal-list" aria-activedescendant="pal-${pal.i}" autocomplete="off"><kbd class="dsk-kbd">Esc</kbd></label>
    <div class="dsk-pal__list" id="pal-list" role="listbox">${palList()}</div>
    <div class="dsk-pal__foot"><span><kbd class="dsk-kbd">↑</kbd><kbd class="dsk-kbd">↓</kbd> to move</span><span><kbd class="dsk-kbd">↵</kbd> to open</span></div>
  </div></div>` : '');
function palRefresh() { const l = ctx.app.querySelector('.dsk-pal__list'); if (l) l.innerHTML = palList(); ctx.app.querySelector('[data-pal-input]')?.setAttribute('aria-activedescendant', `pal-${pal.i}`); ctx.app.querySelector(`#pal-${pal.i}`)?.scrollIntoView({ block: 'nearest' }); }
function palOpen() { pal = { q: '', i: 0 }; ctx.S.dskPal = true; ctx.render(false); ctx.app.querySelector('[data-pal-input]')?.focus(); }
function palClose() { ctx.S.dskPal = false; ctx.render(false); }
function palGo(k) {
  const x = palResults()[k]; if (!x) return; ctx.S.dskPal = false;
  const [what, arg] = x.act.split(':');
  if (what === 'gst') { ctx.S.gnext = arg; ctx.go('gst'); } else if (what === 'itr') { ctx.go('itr'); if (arg === 'dl') { ctx.S.tab = 'overview'; ctx.S.dpop = 'dl'; } else ctx.S.tab = arg; ctx.render(false); }
  else if (what === 'bmr' || what === 'bank') ctx.go(what);
  else if (what === 'analytics') ctx.go(what);
  else if (what === 'swot') { ctx.S.swotAll = true; ctx.go('bmr'); }
  else if (what === 'sheet') { ctx.go('gst'); ctx.openSheet(arg); }
  else if (what === 'ratio') { ctx.go('itr'); ctx.S.tab = 'ratios'; ctx.S.ratio = arg; ctx.openSheet('ratio'); }
}

const topbar = () => `<header class="dsk-top">
    <div class="dsk-top__start">${ctx.S.dskNav ? navToggle() : ''}
    <button type="button" class="dsk-searchpill" data-dact="pal-open" aria-keyshortcuts="${MAC ? 'Meta+K' : 'Control+K'}">${ic('magnifer')}<span>Search</span><kbd class="dsk-kbd">${KEY}</kbd></button></div>
    <div class="dsk-top__acts">
      ${ctx.ui.iconButton({ name: 'headphones-round', label: 'Help & Support', attrs: { 'data-act': 'help' } })}
      ${ctx.ui.iconButton({ name: 'bell', label: 'Notifications', dot: true, attrs: { 'data-act': 'soon' } })}
      ${ctx.ui.iconButton({ name: 'chat-round-dots', label: 'Messages', dot: true, attrs: { 'data-act': 'soon' } })}
      <div class="dsk-lang" role="group" aria-label="Language"><button type="button" aria-pressed="true">EN</button><button type="button" aria-pressed="false" lang="hi" data-act="soon">हिं</button></div>
      <button type="button" class="dsk-acct" data-act="soon" aria-label="Switch business. Ratan Fabrics Pvt. Ltd.">${ctx.ui.avatar({ name: 'Ratan Fabrics', size: 'sm', src: '../../assets/img/ratan-fabrics.svg' })}<span class="dsk-acct__name">Ratan Fabrics</span>${ic('alt-arrow-down')}</button>
    </div>
  </header>`;

/* ---------------- Parts ---------------- */
// AI prompt, Finance Hub's: the bare mark, the question in quiet text, an arrow on hover
const mitraRow = (question) => `<button type="button" class="dsk-ask" data-act="mitra" data-ask="${esc(question)}" aria-label="Ask AI Mitra: ${esc(question)}"><img class="dsk-ask__mark" src="${ctx.asset('../../assets/img/ai-mitra.svg')}" width="16" height="16" alt=""><span class="dsk-ask__q">${question}</span>${ic('arrow-right')}</button>`;
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
const skyLayer = () => `<div class="dsk-hero__sky" aria-hidden="true"><div class="dsk-hero__drift" style="${drift(100, 0)}"><i class="dsk-hero__cloud dsk-hero__cloud--a"></i><i class="dsk-hero__cloud dsk-hero__cloud--b"></i><i class="dsk-hero__cloud dsk-hero__cloud--a2"></i><i class="dsk-hero__cloud dsk-hero__cloud--b2"></i></div></div>`;
const L = () => ctx.S.ui === 'loading';
const sk = (w, h) => ctx.sk(w, h);
// Facts in the hero's white glass: icon, label, figure, and a change when there is one
const fact = ([icn, label, val, extra = '']) => `<div class="dsk-fact"><span class="dsk-fact__icon">${ic(icn, 24)}</span><div class="bizd-fact"><p class="dsk-fact__lbl">${label}</p><p class="dsk-fact__val">${L() ? sk('96px', 24) : val}</p>${extra && !L() ? `<p class="bizd-fact__x">${extra}</p>` : ''}</div></div>`;
const hero = ({ id, label, fig, figX = '', read, facts = [], ask, extra = '', top = '' }) => `<section class="dsk-hero bizd-hero" aria-labelledby="${id}">
    ${skyLayer()}
    <div class="bizd-hero__top">
      <div class="bizd-hero__fig">${top}<p class="dsk-hero__lbl" id="${id}">${label}</p><p class="dsk-hero__fig">${L() ? sk('220px', 40) : fig}</p>${figX && !L() ? `<p class="bizd-hero__x">${figX}</p>` : ''}</div>
      ${read ? `<div class="bizd-bubble">${L() ? sk('100%', 56) : `<p class="biz-insight">${read}</p>`}</div>` : ''}
    </div>
    <div class="dsk-hero__glass">
      ${facts.length ? `<div class="dsk-hero__facts" style="grid-template-columns:repeat(${facts.length}, minmax(0, 1fr))">${facts.map(fact).join('')}</div>` : ''}
      ${ask ? `<div class="bizd-askrow">${mitraRow(ask)}${extra}</div>` : ''}
    </div>
  </section>`;
const card = (inner, cls = '', attrs = '') => `<article class="dsk-card bizd-card ${cls}" ${attrs}>${inner}</article>`;
const cardHead = (title, sub = '', right = '') => `<header class="bizd-card__head"><div class="bizd-card__ts"><h3 class="bizd-card__t">${title}</h3>${sub ? `<p class="bizd-card__s">${sub}</p>` : ''}</div>${right}</header>`;
const sec = (id, title, inner, right = '', cls = '') => `<section class="dsk-sec ${cls}" aria-labelledby="${id}"><div class="dsk-sec__head"><h2 class="dsk-sec__title" id="${id}">${title}</h2>${right}</div>${inner}</section>`;
const linkBtn = (label, act, attrs = '') => `<button type="button" class="biz-link" data-act="${act}" ${attrs}>${label}${ic('alt-arrow-right', 16)}</button>`;
const skCard = (h = 180) => card(`${sk('40%', 16)}${sk('100%', h)}`, 'bizd-card--sk');

/* Pickers: popovers on the title's line (Finance Hub's sort and filter chips), not sheets */
const POPS = {
  gstin: () => [['all', 'All GSTINs', `${ctx.GSTINS.length} registrations together`], ...ctx.GSTINS.map(([st, id, f]) => [st, st, `${id} · ${f}`])].map(([v, l, s]) => [v, l, s, v === ctx.S.gstin, 'pick-gstin']),
  gfy: () => ctx.GFYKEYS.map((y, i) => [y, ctx.full(y), !i && ctx.gstDue() ? '<span class="bizd-pop__due">8 of 12 months added</span>' : `Apr ${y.slice(0, 4)} to Mar ${+y.slice(0, 4) + 1}`, y === ctx.S.gfy, 'pick-gfy']),
  year: () => ctx.YEARS.map((y, i) => (!i && ctx.S.idue ? [y, ctx.full(y), '<span class="bizd-pop__due">Not added yet</span>', false, 'add-open'] : [y, ctx.full(y), `Filed on ${ctx.book(y).filed}`, y === ctx.S.fy, 'pick-year'])),
  acct: () => Object.entries(ctx.ACCTS).map(([id, a]) => [id, a.name, id === 'bob' && ctx.bobDue() ? `${a.sub}<span class="bizd-pop__due"> · November not added</span>` : a.sub, id === ctx.S.acct, 'pick-acct']),
  per: () => ctx.perMenu().flatMap(([g, list]) => [['@g', g], ...list.map(([n, l, r]) => [n, l, r, n === ctx.S.per, 'pick-per'])]),
  series: () => Object.entries(ctx.SERIES).map(([k, [l]]) => [k, l, '', k === ctx.S.series, 'pick-series']),
};
const LINE = {
  gstin: ([v, , s]) => (v === 'all' ? '' : s.split(' · ')[0]),
  gfy: ([, , s]) => (s.includes('added') ? '8 of 12 months' : ''),
  year: ([v, , s]) => (s.includes('Not added') ? s : s.replace('Filed on', 'Filed')),
  acct: ([v]) => (v === 'all' ? '' : ctx.ACCTS[v].sub.replace(/^\D+(?=••)/, '')),
};
const bankMark = (v) => { const g = ctx.ACCTS[v].logo; return `<span class="bizd-pop__logo" aria-hidden="true">${g ? `<img src="../loan-application/img/${g}" alt="">` : ic('buildings', 20)}</span>`; };
const popRows = (id) => (LINE[id] ? POPS[id]().map((x) => [x[0], x[1], LINE[id](x), x[3], x[4]]) : POPS[id]());
const POP_LABEL = { gstin: 'GSTIN', gfy: 'Financial year', year: 'Financial year', acct: 'Bank account', per: 'Period', series: 'Show in the chart' };
// Adding is never in a menu on Clearer sizes: Add GSTIN and Add account sit beside it, and the line under the page's lead adds what's missing
const popAdd = (id) => { const [t, act] = [];
  return t ? `<button type="button" class="dsk-pop__opt bizd-pop__opt bizd-pop__add" data-act="${act}"><span class="bizd-pop__t"><span>${ic('add-circle')}${t}</span></span></button>` : ''; };
const pop = (id) => `<div class="dsk-pop bizd-pop ${id === 'per' ? 'bizd-pop--per' : ''}" role="listbox" aria-label="${POP_LABEL[id]}">${popRows(id).map(([v, l, s, on, act]) => v === '@g' ? `<p class="bizd-pop__g" role="presentation">${l}</p>` : `<button type="button" role="option" class="dsk-pop__opt bizd-pop__opt" data-act="${act}" data-id="${v}" aria-selected="${on}"><span class="bizd-pop__t"><span>${id === 'acct' ? bankMark(v) : ''}${l}</span>${s ? `<small>${s}</small>` : ''}</span>${on ? ic('unread') : ''}</button>`).join('')}${popAdd(id)}</div>`;
/* Key metrics, OPL's own way (their GST Analysis, Sales Overview → Filter): a small menu under the button, each tick shows
   or hides the figure at once, no limit and no Save. One always stays on, so the card is never empty. */
let popStill = false; // ticking keeps the menu open, so it doesn't play its entrance again
const metricPop = () => { const on = ctx.S.metrics;
  return `<div class="dsk-pop bizd-pop bizd-mpop ${popStill ? 'is-still' : ''}" role="group" aria-label="Key metrics to show">${Object.entries(ctx.METRICS).map(([k, [l]]) => { const c = on.includes(k);
    return `<button type="button" role="checkbox" class="dsk-pop__opt" data-dact="metric" data-id="${k}" aria-checked="${c}" ${c && on.length === 1 ? 'aria-disabled="true"' : ''}><span class="biz-cb" aria-hidden="true">${c ? ic('unread', 14) : ''}</span><span>${l}</span></button>`; }).join('')}</div>`; };
const perPop = (what) => { const P = ctx.perPick(what); const row = (x) => { const due = x.n < x.of ? `${x.n}/${x.of}` : '';
    return x.off ? `<div class="dsk-pop__opt bizd-pop__opt is-off" role="option" aria-disabled="true" aria-selected="false"><span class="bizd-pop__t"><span>${x.label}</span><small>${x.off}</small></span></div>`
      : `<button type="button" role="option" class="dsk-pop__opt bizd-pop__opt" data-act="${x.act}" data-id="${x.id}" aria-selected="${!!x.on}"><span class="bizd-pop__t"><span>${x.label}</span><small>${x.note ? `${x.note}<span class="bizd-pop__go">${x.go}</span>` : `${x.sub}${due ? `<span class="bizd-chip__n">${due}<span class="sr-only"> months added</span></span>` : ''}`}</small></span>${x.on ? ic('unread') : ''}</button>`; };
  return `<div class="dsk-pop bizd-pop bizd-pop--per ${popStill ? 'is-still' : ''}" role="group" aria-label="Period">
    <div class="dsk-lang bizd-yrs" role="group" aria-label="Financial year">${P.years.map((y) => `<button type="button" data-dact="pyear" data-id="${y}" aria-pressed="${y === P.year}">${ctx.full(y)}</button>`).join('')}</div>
    <div class="bizd-pop__set" role="listbox" aria-label="${ctx.full(P.year)}">${P.rows.map(row).join('')}</div>
    ${P.recent.length ? `<div class="bizd-pop__set" role="listbox" aria-label="Recent months"><hr class="bizd-pop__hr">${P.recent.map(row).join('')}</div>` : ''}</div>`; };
const perPick = (id, what, value, n = 0, of = 0, extra = '') => { const open = ctx.S.dpop === id; const due = n < of;
  return `<div class="dsk-popwrap"><button type="button" class="chip bizd-chip ${due ? 'is-due' : ''}" data-dact="pop" data-id="${id}" aria-haspopup="true" aria-expanded="${open}" aria-label="Period: ${value}${due ? `, ${n} of ${of} months added` : ''}. Change"><span>${value}</span>${due ? `<span class="bizd-chip__n">${n}/${of}</span>` : ''}${ic('alt-arrow-down')}</button>${open ? perPop(what) : extra}</div>`; };
const gstinPop = () => { const S = ctx.S; const all = S.gstin === 'all'; const n = ctx.gIds().length; const row = (id, l, sub, c, off) => `<button type="button" role="checkbox" class="dsk-pop__opt" data-dact="gpick" data-id="${id}" aria-checked="${c}" ${off ? 'aria-disabled="true"' : ''}><span class="biz-cb" aria-hidden="true">${c ? ic('unread', 14) : ''}</span><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
  return `<div class="dsk-pop bizd-pop bizd-mpop bizd-mpop--g ${popStill ? 'is-still' : ''}" role="group" aria-label="GSTINs to show">${row('all', 'All GSTINs', '', all, all)}<hr class="bizd-pop__hr">${ctx.GSTINS.map(([st, id]) => { const c = ctx.gIn(st); return row(st, st, id, c, c && n === 1); }).join('')}</div>`; };
const gstinPick = () => { const open = ctx.S.dpop === 'gstin'; const v = ctx.gstinLabel();
  return `<div class="dsk-popwrap"><button type="button" class="chip bizd-chip" data-dact="pop" data-id="gstin" aria-haspopup="true" aria-expanded="${open}" aria-label="GSTIN: ${v}. Change"><span>${v}</span>${ic('alt-arrow-down')}</button>${open ? gstinPop() : ''}</div>`; };
const metricPick = () => `<span class="dsk-popwrap"><button type="button" class="biz-link" data-dact="pop" data-id="metrics" aria-expanded="${ctx.S.dpop === 'metrics'}">Change metrics${ic('alt-arrow-down', 16)}</button>${ctx.S.dpop === 'metrics' ? metricPop() : ''}</span>`;
const chipPick = (id, label, value) => `<div class="dsk-popwrap"><button type="button" class="chip bizd-chip" data-dact="pop" data-id="${id}" aria-haspopup="listbox" aria-expanded="${ctx.S.dpop === id}" aria-label="${label}: ${esc(value)}. Change"><span>${value}</span>${ic('alt-arrow-down')}</button>${ctx.S.dpop === id ? pop(id) : ''}</div>`;

const head = (title, meta, right = '', tabs = '') => `<div class="dsk-head bizd-head">
    <div class="bizd-head__row"><div class="bizd-head__t"><h1 class="dsk-head__title">${title}</h1>${meta ? `<p class="bizd-head__m">${meta}</p>` : ''}</div>${right ? `<div class="bizd-head__acts">${right}</div>` : ''}</div>
    ${tabs}
  </div>`;
const tabs = (label, items, cur) => ctx.ui.tabs({ label, selected: cur, items: items.map(([id, l, icon]) => ({ id, label: l, icon })) });

const SW_TONE = { ok: 'success', watch: 'warning', info: 'info', risk: 'risk' };
const vzKey = (...k) => `<p class="bizd-vz__k bizd-vz__k--b">${k.map(([c, l]) => `<span><i class="${c}"></i>${l}</span>`).join('')}</p>`;
const vzMarks = (items, key) => `<div class="bizd-vz"><ul class="bizd-vz__marks" role="img" aria-label="${items.length} marks: ${key.replace(/<[^>]+>/g, '')}">${items.map(([c, t]) => `<li class="${c}" title="${t}"></li>`).join('')}</ul><p class="bizd-vz__k">${key}</p></div>`;
const vzDumbbell = (was, now, wasL, nowL, fmt) => { const hi = Math.max(was, now) * 1.06; const x = (v) => `${((v / hi) * 100).toFixed(1)}%`;
  return `<div class="bizd-vz" role="img" aria-label="${wasL} ${fmt(was)}, ${nowL} ${fmt(now)}"><div class="bizd-vz__db"><i class="bizd-vz__db-line" style="left:${x(Math.min(was, now))};right:calc(100% - ${x(Math.max(was, now))})"></i><i class="bizd-vz__db-was" style="left:${x(was)}" title="${wasL}: ${fmt(was)}"></i><i class="bizd-vz__db-now" style="left:${x(now)}" title="${nowL}: ${fmt(now)}"></i></div>
    <p class="bizd-vz__ends"><span><i class="is-was"></i>${wasL} <b>${fmt(was)}</b></span><span><i class="is-now"></i>${nowL} <b>${fmt(now)}</b></span></p></div>`; };
const vzBars = (rows, note = '') => { const hi = Math.max(...rows.map((r) => r[1]));
  return `<div class="bizd-vz"><ul class="bizd-vz__bars" role="img" aria-label="${rows.map(([l, v, , t]) => `${l} ${t}`).join(', ')}">${rows.map(([l, v, c, t]) => `<li><span class="bizd-vz__bl">${l}</span><span class="bizd-vz__bt"><i class="${c}" style="--w:${((v / hi) * 100).toFixed(1)}%" title="${l}: ${t}"></i></span><b>${t}</b></li>`).join('')}</ul>${note ? `<p class="bizd-vz__k">${note}</p>` : ''}</div>`; };
const vzPairs = (months, a, b) => { const hi = Math.max(...a, ...b);
  return `<div class="bizd-vz"><ul class="bizd-vz__pairs" role="img" aria-label="${months.map((m, i) => `${m}: in ${ctx.lakh(a[i])}, out ${ctx.lakh(b[i])}`).join('; ')}">${months.map((m, i) => `<li><span class="bizd-vz__pc"><i class="is-a" style="--h:${((a[i] / hi) * 100).toFixed(1)}%" title="${m} money credited: ${ctx.lakh(a[i])}"></i><i class="is-b" style="--h:${((b[i] / hi) * 100).toFixed(1)}%" title="${m} money debited: ${ctx.lakh(b[i])}"></i></span><span>${m}</span></li>`).join('')}</ul>
    <p class="bizd-vz__k"><span><i class="is-a"></i>Money credited</span><span><i class="is-b"></i>Money debited</span></p></div>`; };
const vzScale = (at) => `<div class="bizd-vz" role="img" aria-label="Rank ${at} on a scale of 1 to 10, where 1 is best. Ranks 1 to 3 can get loans without collateral"><ol class="bizd-vz__scale">${Array.from({ length: 10 }, (_, k) => `<li class="${k < 3 ? 'is-band' : ''} ${k + 1 === at ? 'is-you' : ''}" title="Rank ${k + 1}${k < 3 ? ', collateral-free' : ''}">${k + 1 === at ? '<b>You</b>' : ''}<span>${k + 1}</span></li>`).join('')}</ol>
    <p class="bizd-vz__k"><span><i class="is-band"></i>Collateral-free, ranks 1 to 3</span><span>1 is the best rank</span></p></div>`;
const vzLine = (labels, a, b, nameA, nameB, fmt) => {
  const W = 300; const H = 70; const top = 18; const bot = 20; const all = [...a, ...b.filter((v) => v != null)];
  const lo = Math.min(...all) * 0.9; const hi = Math.max(...all) * 1.04;
  const x = (i) => 12 + (i * (W - 24)) / (labels.length - 1); const y = (v) => top + (1 - (v - lo) / (hi - lo)) * (H - top - bot);
  const path = a.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return `<div class="bizd-vz"><svg class="bizd-vz__line" viewBox="0 0 ${W} ${H}" role="img" aria-label="${labels.map((l, i) => `${l}: ${nameA} ${fmt(a[i])}${b[i] != null ? `, ${nameB} ${fmt(b[i])}` : ''}`).join('; ')}">
      <line class="bizd-vz__base" x1="0" x2="${W}" y1="${H - bot}" y2="${H - bot}"/>
      <path class="bizd-vz__path" d="${path}"/>
      ${a.map((v, i) => `<circle class="bizd-vz__dot" cx="${x(i)}" cy="${y(v)}" r="4"><title>${labels[i]} · ${nameA}: ${fmt(v)}</title></circle>`).join('')}
      ${b.map((v, i) => (v == null ? '' : `<circle class="bizd-vz__ring" cx="${x(i)}" cy="${y(v)}" r="7"><title>${labels[i]} · ${nameB}: ${fmt(v)}</title></circle>`)).join('')}
      <text class="bizd-vz__end" x="${x(a.length - 1)}" y="${y(a[a.length - 1]) - 11}" text-anchor="end">${fmt(a[a.length - 1])}</text>
      ${labels.map((l, i) => `<text class="bizd-vz__tick" x="${x(i)}" y="${H - 4}" text-anchor="${i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}">${l}</text>`).join('')}
    </svg>
    <p class="bizd-vz__k"><span><i class="is-a"></i>${nameA}</span><span><i class="is-ring"></i>${nameB}</span><span>${ic('check-circle', 14)}The two match</span></p></div>`;
};
const RECORDS = () => {
  const G = ctx.G; const S = ctx.S; const N = ctx.NOW; const P = ctx.PREV; const cover = N.ta / (N.cl + N.ltb);
  return [
    { id: 'gst', title: 'GST returns', open: 'open-gst', fresh: ctx.gstLeft().length ? ['Some GST returns aren’t in yet', 'Add returns', 'gst-add'] : ['Updated today'], cards: [
      [`${ctx.rupees(G.FEES)} in late fees`, 'watch', `${G.LATE_N} of ${G.FILINGS.length} GST returns were filed after the due date this year.`, ['Set a reminder', 'reminder', 'bell'],
        vzMarks(G.FILINGS.map((f) => [f.late ? 'is-late' : '', `${f.st} · ${f.period}: ${f.late ? `${f.late} days late, ${ctx.rupees(f.fee)} fee` : 'on time'}`]), `<span><i class="is-late"></i>${G.LATE_N} late</span><span><i></i>${G.FILINGS.length - G.LATE_N} on time</span>`)],
      [`Sales up ${G.GROWTH}% this year`, 'ok', 'Steady growth with no sharp jumps. Lenders read that as a business doing well.', ['Monthly sales', 'open-gst'], vzDumbbell(P.rev, N.rev, 'FY 24-25', 'FY 25-26', ctx.moneyShort)],
      [`${ctx.crore(G.GT.sales)} turnover reported`, 'ok', 'It matches your income tax return, which gives lenders a clear picture of your size.', ['Sales breakdown', 'gst-sheet', null, { 'data-id': 'trade' }],
        vzLine([...ctx.YEARS].reverse().map(ctx.short), [...ctx.YEARS].reverse().map((y) => ctx.book(y).rev), [...ctx.YEARS].reverse().map((y) => (ctx.GFYS[y] ? 418 * ctx.GFYS[y].k : null)), 'ITR turnover', 'GST sales', ctx.moneyShort)]] },
    { id: 'bank', title: 'Bank statements', open: 'open-bank', fresh: ctx.bobDue() ? ['Bank of Baroda’s November isn’t in yet', 'Add statement', 'bank-update'] : ['Updated today'], cards: [
      ['More in than out, 6 months running', 'ok', 'More money came into your bank than went out, every month from June to November.', ['Credits and debits', 'open-bank'], vzPairs(ctx.BANK.months, ctx.bankSum(ctx.BANK.inn), ctx.bankSum(ctx.BANK.out))],
      [`${ctx.lakh(ctx.QTR.inn - ctx.QTR.out)} net cash flow`, 'ok', `From September to November, across ${ctx.S.blink.length ? 'all your accounts' : 'your SBI and Bank of Baroda accounts'}.`, ['Cash by month', 'bank-cash'],
        vzBars([['In', ctx.QTR.inn, 'is-a', ctx.moneyShort(ctx.QTR.inn)], ['Out', ctx.QTR.out, 'is-b', ctx.moneyShort(ctx.QTR.out)]])]] },
    { id: 'itr', title: 'Income tax returns', open: 'open-itr', fresh: S.idue ? ['Your FY 2025-26 return isn’t in yet', 'Add return', 'add-open'] : [S.iup.has(ctx.YEARS[0]) ? 'Updated today' : `Updated ${N.filed}`], cards: [
      [`Operating profit up ${ctx.pct(N.ebitda, P.ebitda).toFixed(0)}%`, 'ok', 'Running the business earned more before interest and tax than last year.', ['See your ITR', 'open-itr'], vzDumbbell(P.ebitda, N.ebitda, 'FY 24-25', 'FY 25-26', ctx.moneyShort)],
      [`₹${cover.toFixed(2)} of assets for every ₹1 you owe`, 'ok', 'The business owns well over what it owes. Lenders read this as cover.', ['Download balance sheet', 'dl', null, { 'data-id': 'bs' }],
        vzBars([['Owns', N.ta, 'is-a', ctx.moneyShort(N.ta)], ['Owes', N.cl + N.ltb, 'is-c', ctx.moneyShort(N.cl + N.ltb)]])]] },
    { id: 'cb', title: 'Credit bureau', open: 'to-loans', fresh: ['Report from 1 Dec 2026'], cards: [
      ['All EMIs paid on time', 'ok', '24 of 24 EMIs, on every loan, in the last 2 years. This holds your rank up most.', ['See your loans', 'to-loans'],
        vzMarks(Array.from({ length: 24 }, (_, k) => ['is-ok', `EMI ${k + 1} of 24: on time`]), '<span><i class="is-ok"></i>24 on time</span><span>Last 24 months</span>')],
      ['Collateral-free loans open to you', 'ok', 'A rank of 1 and a clean EMI record let lenders offer loans without collateral.', ['See loan offers', 'to-offers'], vzScale(1)]] },
  ];
};
function bmrPage() {
  return bmrX();
}

// Balance and cheques over the six months Dashboard uses, whatever Bank's own filters are on
const bank6 = () => { const S = ctx.S; const was = [S.acct, S.per]; S.acct = 'all'; S.per = 6; const V = ctx.bankView(); [S.acct, S.per] = was; return V; };
const go6 = (id) => ({ 'data-dact': 'rec', 'data-id': id });
function recsX(V) {
  const N = ctx.NOW; const P = ctx.PREV; const R = Object.fromEntries(RECORDS().map((r) => [r.id, r]));
  const old = ctx.gstLeft(); const miss = old.length && ctx.guMonths(old[0]).filter((m) => m.endsWith('2025')).length; // April to July
  return [
    { id: 'bank', title: 'Bank statements', sub: 'Last 6 months', two: [
      [`Bank balance fell by ${Math.abs(V.vs.avg).toFixed(0)}%`, 'watch', ['View monthly balance', 'noop', go6('bbal')]],
      [`${V.bounced} cheques bounced in November`, 'watch', ['View cheques', 'noop', go6('bchq')]]] },
    { id: 'gst', title: 'GST returns', sub: 'Last financial year', two: [
      [`${ctx.rupees(ctx.G.FEES)} paid in late fees`, 'watch', ['Set a reminder', 'reminder']],
      miss ? [`${miss} months of GST returns missing`, 'watch', ['Add returns', 'gst-add']] : [R.gst.cards[1][0], 'ok', ['View monthly sales', 'open-gst']]] },
    { id: 'itr', title: 'Income tax returns', sub: 'Last financial year', two: [
      [R.itr.cards[1][0], 'ok', ['View balance sheet', 'noop', go6('bs')]],
      [`Net profit fell ${Math.abs(ctx.pct(N.pat, P.pat)).toFixed(1)}%`, 'watch', ['View profit and loss', 'noop', go6('pnl')]]] },
    { id: 'cb', title: 'Credit bureau', sub: 'Last 2 years', two: [
      ['All loan EMIs paid on time', 'ok', ['View loans', 'to-loans']],
      [`${ctx.REPORT.enquiries} loan enquiries, which is high`, 'watch', ['View credit report', 'gst-sheet', { 'data-id': 'report' }]]] },
  ];
}
const linkX = ([label, act, attrs = {}]) => linkBtn(label, act, Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' '));
const swotHead = (t, id) => { const [, icn, tone] = ctx.SWOT.find((q) => q[0] === t); return `<header class="bizd-g__head bizd-swh is-${SW_TONE[tone]}"><i aria-hidden="true">${ic(`${icn}-bold`, 20)}</i><div><h3 class="bizd-swh__t" id="${id}">${t}</h3><p class="bizd-recx__s">${SW_SUB[t]}</p></div></header>`; };
const cardX = (r) => `<article class="dsk-card bizd-g bizd-recx" aria-labelledby="bizd-x-${r.id}">${r.part ? swotHead(r.title, `bizd-x-${r.id}`) : `<header class="bizd-g__head"><div><h3 class="bizd-g__t" id="bizd-x-${r.id}">${r.title}</h3><p class="bizd-recx__s">${r.sub}</p></div></header>`}
  <div class="bizd-pair">${r.two.map(([h, tone, link]) => `<div class="bizd-pair__i"><p class="bizd-pair__h ${tone ? `is-${tone}` : ''}">${L() ? sk('80%', 28) : h}</p>${linkX(link)}</div>`).join('')}</div>${r.more ? moreX(r.more) : ''}</article>`;
function bmrX() {
  const V = bank6(); const top5 = ctx.sum(ctx.BUYERS.slice(0, 5).map((b) => b[1]));
  const lead = `<section class="dsk-hero bizd-lead" aria-labelledby="bizd-lead-t">${skyLayer()}
      <div class="bizd-lead__t"><p class="dsk-hero__lbl">Affecting your rank the most</p><h2 class="dsk-hero__fig" id="bizd-lead-t">${L() ? sk('320px', 36) : `Your bank balance fell ${Math.abs(V.vs.avg).toFixed(0)}%`}</h2></div>
      <div class="bizd-bubble">${L() ? sk('100%', 56) : `<p class="biz-insight" data-ins="bmrbal">You kept less in the bank than last year. A higher balance helps you hold your rank at 1.</p>${linkX(['See monthly balance', 'noop', go6('bbal')])}`}</div>
    </section>`;
  const rank = `<section class="dsk-cmr dsk-dp-bmrcard bizd-bmrcard" aria-labelledby="bizd-bmr-t">
      <header class="dsk-cmr__head"><h2 class="dsk-cmr__title" id="bizd-bmr-t">${ctx.ui.bmrLogo()}</h2></header>
      <div class="dsk-cmr__body">${ctx.bmrBig()}</div>${mitraRow('How can I improve my BMR?')}
    </section>`;
  const late = ctx.S.stale && ctx.bobDue() ? lateBand(ctx.S.bdue, lateSay(ctx.S.bdue, 'bank', 'Bank of Baroda', ctx.S.bdue === 'over' ? 'Add your November 2026 statement' : 'Add your November 2026 Bank of Baroda statement', 'to bring your cash flow up to date'), 'Add statement', 'bank-update') : '';
  const all = ctx.S.swotAll; const V2 = swv(); const swot = swotX(top5); const parts = all ? swot : swot.slice(0, 2);
  return `${head('Bharat MSME Rank insights', L() ? '' : 'Updated 10 Dec 2026')}<div class="dsk-row">${lead}${rank}</div>${late}
    ${sec('bizd-aff-t', 'What affects your rank', `<div class="bizd-g2">${recsX(V).map(cardX).join('')}</div>`)}
    <section class="dsk-sec" aria-labelledby="bizd-sw-t"><div class="dsk-sec__head bizd-nxhead"><div><h2 class="dsk-sec__title" id="bizd-sw-t">SWOT analysis</h2><p class="bizd-nxhead__s">From your GST, ITR, bank and credit records</p></div>${V2 === 'turn' ? '' : `<button type="button" class="btn btn--link dsk-viewall bizd-swall" data-dact="swotall" aria-expanded="${!!all}" aria-controls="bizd-sw-g"><span>${all ? 'Show less' : 'View all'}</span><span class="sr-only"> SWOT insights</span>${ic('alt-arrow-down')}</button>`}</div>
      ${V2 && (!all || V2 === 'turn') ? SW_VIEW[V2](swotFaces(swot)) : `<div class="bizd-g2 ${all ? 'is-all' : ''}" id="bizd-sw-g">${parts.map((r) => cardX({ ...r, more: all ? r.more : null })).join('')}</div>`}</section>`;
}
const SW_SUB = { Opportunities: 'Ways to grow', Threats: 'Things to watch', Strengths: 'What’s working', Weaknesses: 'What needs fixing' };
const swotX = (top5) => { const G = ctx.G; const N = ctx.NOW; const P = ctx.PREV; const say = (t, i) => ctx.SWOT.find((q) => q[0] === t)[3][i]; const sheet = (id) => ['gst-sheet', { 'data-id': id }]; const rec = (id) => ['noop', go6(id)];
  return [
    { id: 'opp', title: 'Opportunities', part: true, two: [
      [`${ctx.lakh(ctx.CREDIT.now)} of tax credit you can still claim`, '', ['View tax credit', ...rec('itc')]],
      [`${ctx.lakh(G.LED.cr.close / 1e5)} of GST credit ready to use`, '', ['View credit ledger', ...rec('lcr')]]],
    more: [[say('Opportunities', 2), 'ratio', { 'data-id': 'deb' }], [say('Opportunities', 3), 'open-gst'], [say('Opportunities', 4), 'to-offers']] },
    { id: 'thr', title: 'Threats', part: true, two: [
      [`${ctx.BUYERS[0][1]}% of sales come from one buyer`, '', ['View your buyers', ...sheet('buyers')]],
      [`${top5}% of sales come from 5 buyers`, '', ['Find new buyers', ...rec('find')]]],
    more: [[say('Threats', 2), ...sheet('suppliers')], [say('Threats', 3), ...rec('pnl')], [say('Threats', 4), 'open-bank']] },
    { id: 'str', title: 'Strengths', part: true, two: [
      [`Sales grew ${G.GROWTH}% this year`, '', ['View monthly sales', 'open-gst']],
      ['More money in than out, 6 months running', '', ['View cash flow', ...rec('bmoney')]]],
    more: [[say('Strengths', 0), 'mitra', { 'data-ask': 'What affects my BMR?' }], [say('Strengths', 1), 'to-loans'], [say('Strengths', 4), ...sheet('filing')]] },
    { id: 'wea', title: 'Weaknesses', part: true, two: [
      [`${G.LATE_N} of ${G.FILINGS.length} tax returns filed late`, '', ['View filing history', ...sheet('filing')]],
      ['Buyers take 57 days to pay you', '', ['View collection days', 'ratio', { 'data-id': 'deb' }]]],
    more: [[`Net profit fell ${Math.abs(ctx.pct(N.pat, P.pat)).toFixed(1)}%, to ${ctx.lakh(N.pat)}.`, ...rec('pnl')], [say('Weaknesses', 3), ...rec('bchq')], [say('Weaknesses', 4), ...sheet('filing')]] }];
};
const SW_LINK = (/[?&]swot=(decks|one|turn)\b/.exec(location.search) || [])[1];
const swv = () => { const v = ctx.S.swv || SW_LINK; return SW_VIEW[v] ? v : null; }; // null: the boxes
const swotFaces = (parts) => {
  const T = { opp: [[(t) => t.replace('Collecting', 'Collect').replace('would free', 'to free'), 'View collection days'], [(t) => t.split(', so')[0], 'View sales'], [() => 'Your rank opens up collateral-free loans', 'View loan offers']],
    thr: [[(t) => t, 'View your suppliers'], [(t) => t.replace(' last year', ''), 'View profit and loss'], [(t) => t.replace('Your bank', 'Bank').replace(/the sales you reported in.*/, 'reported sales'), 'View bank statements']],
    str: [[(t) => t, 'See what affects it'], [(t) => t.replace(', across all your loans', ''), 'View loans'], [(t) => t.replace(', your main unit,', ''), 'View filing history']],
    wea: [[(t) => t, 'View profit and loss'], [(t) => t.replace(' of your', ''), 'View cheques'], [(t) => t.replace(/ is your weakest unit at \d+, with (\d+ of \d+) returns late/, ' filed $1 returns late'), 'View filing history']] };
  return ['str', 'wea', 'opp', 'thr'].map((id) => { const p = parts.find((x) => x.id === id); const [, icn, tone] = ctx.SWOT.find((q) => q[0] === p.title);
    return { id, title: p.title, sub: SW_SUB[p.title], icn, tone: SW_TONE[tone], list: [...p.two.map(([t, , link]) => ({ t, link })), ...p.more.map(([t, act, attrs], i) => ({ t: T[id][i][0](t.replace(/\.$/, '')), link: [T[id][i][1], act, attrs] }))] }; });
};
const swAt = (id) => (ctx.S.swAt ||= {})[id] || 0;
const swNav = (p, k) => `<div class="bizd-swf__nav"><span class="bizd-swf__n">${k + 1} of ${p.list.length}</span>${[[-1, 'left', 'Previous'], [1, 'right', 'Next']].map(([d, i, l]) => `<button type="button" class="bizd-swf__go" data-dact="swgo" data-id="${p.id}" data-d="${d}" aria-label="${l} in ${p.title}">${ic(`alt-arrow-${i}`, 16)}</button>`).join('')}</div>`;
const swLine = (x) => `<p class="bizd-swf__t">${x.t}</p>${linkX(x.link)}`;
const SW_VIEW = {
  // A deck for each part, all four in view, one insight on top of each
  decks: (P) => `<div class="bizd-swfs">${P.map((p) => { const k = swAt(p.id); return `<article class="bizd-deck" aria-labelledby="bizd-x-${p.id}"><div class="dsk-card bizd-deck__c">${swotHead(p.title, `bizd-x-${p.id}`)}
      <div class="bizd-swf__say" aria-live="polite">${p.list.map((x, i) => `<div class="bizd-swf__f ${i === k ? 'is-on' : ''}" ${i === k ? '' : 'inert aria-hidden="true"'}>${swLine(x)}</div>`).join('')}</div>${swNav(p, k)}</div></article>`; }).join('')}</div>`,
  // One card at a time: pick a part on the left, read one big line on the right; Next carries on into the next part
  one: (P) => { const p = P.find((x) => x.id === (ctx.S.swOn || 'str')); const k = swAt(p.id);
    return `<div class="dsk-card bizd-one"><div class="bizd-one__l" role="group" aria-label="SWOT parts">${P.map((x) => `<button type="button" class="bizd-one__p is-${x.tone}" data-dact="swpick" data-id="${x.id}" aria-pressed="${x.id === p.id}"><i aria-hidden="true">${ic(`${x.icn}-bold`, 20)}</i><span><b>${x.title}</b><span class="bizd-recx__s">${x.sub}</span></span></button>`).join('')}</div>
      <div class="bizd-one__c is-${p.tone}" aria-live="polite"><div class="bizd-one__f">${swLine(p.list[k])}</div>${swNav(p, k)}</div></div>`; },
  // Four faces; a click turns one over to its five insights, and turns the last one back
  turn: (P) => `<div class="bizd-swfs">${P.map((p) => { const on = ctx.S.swTurn === p.id; return `<article class="bizd-turn is-${p.tone} ${on ? 'is-on' : ''}" data-part="${p.id}"><div class="bizd-turn__in">
      <button type="button" class="bizd-turn__a" data-dact="swturn" data-id="${p.id}" aria-expanded="${on}" ${on ? 'inert' : ''}><span class="bizd-turn__h"><i aria-hidden="true">${ic(`${p.icn}-bold`, 20)}</i><span><b>${p.title}</b><span>${p.sub}</span></span></span><span class="bizd-turn__t">${p.list[0].t}</span><span class="bizd-turn__m">See all ${p.list.length}${ic('alt-arrow-right', 16)}</span></button>
      <div class="bizd-turn__b" ${on ? '' : 'inert'}><header><h3>${p.title}</h3><button type="button" class="bizd-swf__go" data-dact="swturn" data-id="${p.id}" aria-label="Turn ${p.title} back">${ic('close', 16)}</button></header>
        <ul>${p.list.map((x) => `<li><button type="button" data-act="${x.link[1]}" ${Object.entries(x.link[2] || {}).map(([a, v]) => `${a}="${esc(v)}"`).join(' ')}>${x.t}</button></li>`).join('')}</ul></div></div></article>`; }).join('')}</div>`,
};
function swGo(el) {
  const S = ctx.S; const order = ['str', 'wea', 'opp', 'thr']; const d = +el.dataset.d; let { id } = el.dataset; let k = swAt(id) + d;
  if (swv() === 'one' && (k < 0 || k > 4)) { id = order[(order.indexOf(id) + d + 4) % 4]; S.swOn = id; }
  S.swAt[id] = (k + 5) % 5; ctx.render(false);
  ctx.app.querySelector(`.bizd-swf__go[data-id="${id}"][data-d="${el.dataset.d}"]`)?.focus({ preventScroll: true });
  swIn(swv() === 'one' ? '.bizd-one__f' : `.bizd-deck:has([data-id="${id}"]) .bizd-swf__f.is-on`, d);
}
const swIn = (q, d) => { if (!ctx.reduced) ctx.app.querySelector(q)?.animate([{ opacity: 0, transform: `translateX(${d * 16}px)` }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2, 0, 0, 1)' }); };
function swTurn(id) {
  const S = ctx.S; S.swTurn = S.swTurn === id ? null : id;
  ctx.app.querySelectorAll('.bizd-turn').forEach((c) => { const on = c.dataset.part === S.swTurn; c.classList.toggle('is-on', on); c.querySelector('.bizd-turn__a').inert = on; c.querySelector('.bizd-turn__a').ariaExpanded = on; c.querySelector('.bizd-turn__b').inert = !on; });
  ctx.app.querySelector(`.bizd-turn[data-part="${id}"] ${S.swTurn ? '.bizd-turn__b .bizd-swf__go' : '.bizd-turn__a'}`)?.focus({ preventScroll: true });
}
// The rest of a part's insights: one more grey box of plain rows, so opening the section only adds, nothing moves
const moreX = (list) => `<ul class="bizd-more">${list.map(([t, act, attrs = {}]) => `<li><button type="button" data-act="${act}" ${Object.entries(attrs).map(([k, v]) => `${k}="${esc(v)}"`).join(' ')}><span>${t}</span>${ic('alt-arrow-right', 16)}</button></li>`).join('')}</ul>`;
function swotAll() {
  const S = ctx.S; S.swotAll = !S.swotAll; ctx.render(false);
  const btn = ctx.app.querySelector('.bizd-swall'); btn?.focus({ preventScroll: true }); if (!btn || ctx.reduced) { if (S.swotAll) btn?.closest('section').scrollIntoView({ block: 'start' }); return; }
  if (!S.swotAll) return;
  ctx.app.querySelectorAll('#bizd-sw-g .bizd-more, #bizd-sw-g > :nth-child(n + 3)').forEach((el) => el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' }));
  btn.closest('section').scrollIntoView({ block: 'start', behavior: 'smooth' });
}
const REC_GO = {
  bbal: () => { ctx.S.acct = 'all'; ctx.S.per = 6; ctx.openSheet('bbal'); }, bchq: () => { ctx.S.acct = 'all'; ctx.S.per = 6; ctx.openSheet('bchq'); }, bmoney: () => { ctx.S.acct = 'all'; ctx.S.per = 6; ctx.openSheet('bmoney'); },
  bs: () => { ctx.S.fy = ctx.YEARS[0]; ctx.openSheet('bs'); }, pnl: () => { ctx.S.fy = ctx.YEARS[0]; ctx.openSheet('pnl'); }, lcr: () => ctx.openSheet('lcr'),
  itc: () => { ctx.S.gfy = '2026-27'; ctx.S.gper = 'fy'; ctx.S.gnext = 'itc'; // the credit that can still be claimed is this year's
    ctx.go('gst'); }, find: () => { location.href = ctx.asset('../discovery-desktop/#repeat'); },
};

const bmrScroller = () => ctx.app.querySelector('.dsk-main');
const pinBottom = () => { const h = ctx.app.querySelector('.bizd-head.is-pinned'); return h ? h.getBoundingClientRect().bottom : 0; };
// Income tax returns on Clearer sizes works the same way: its tabs name the heading they glide to
const spyTabs = () => (ctx.S.route === 'bmr' ? (null) : ctx.S.route === 'itr' && ctx.S.has ? ITR_TABS : null);
const stopOf = (id) => { const T = spyTabs() || []; return id === T[0]?.[0] ? '' : T.find((t) => t[0] === id)?.[3] || id; };
function bmrSel(id) {
  if (ctx.S.route === 'itr') ctx.S.tab = id; else ctx.S.btab = id;
  ctx.app.querySelectorAll('.bizd-head.is-pinned [data-tab]').forEach((t) => { const on = t.dataset.tab === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
}
function bmrJump(id, glide = true) {
  const box = bmrScroller(); if (!box) return;
  bmrSel(id); bmrLock = performance.now() + 900; // the glide doesn't flicker the tabs on its way past
  const behavior = glide && !ctx.reduced ? 'smooth' : 'auto'; const at = stopOf(id);
  if (!at) { box.scrollTo({ top: 0, behavior }); return; }
  const sec = document.getElementById(at)?.closest('section'); if (!sec) return;
  const z = parseFloat(getComputedStyle(ctx.app).zoom) || 1;
  const y = box.scrollTop + (sec.getBoundingClientRect().top - pinBottom()) / z - 16;
  box.scrollTo({ top: Math.max(0, y), behavior });
}
let bmrLock = 0;
function bmrSpy() {
  const T = spyTabs(); if (!T || performance.now() < bmrLock) return;
  const box = bmrScroller(); if (!box) return;
  const line = pinBottom() + 40; let cur = T[0][0];
  for (const [id] of T.slice(1)) { const sec = document.getElementById(stopOf(id))?.closest('section'); if (sec && sec.getBoundingClientRect().top <= line) cur = id; }
  if (box.scrollTop + box.clientHeight >= box.scrollHeight - 4) cur = T[T.length - 1][0]; // the last section can't reach the line
  if (cur !== (ctx.S.route === 'itr' ? ctx.S.tab : ctx.S.btab || 'top')) bmrSel(cur);
}

/* ---------------- GST returns ---------------- */
const gstTabs = () => tabs('GST returns', [['sales', 'Sales', 'chart-square'], ['itc', 'Input tax credit', 'wallet-money'], ['comp', 'Compliance', 'shield-check']], ctx.S.gtab);
const GX = true;
const DUE_KEY = 'opl-gst-toast'; let dueShown = false;
const store = { get: () => { try { return sessionStorage.getItem(DUE_KEY); } catch (e) { return null; } }, set: () => { try { sessionStorage.setItem(DUE_KEY, '1'); } catch (e) { /* private mode */ } }, clear: () => { try { sessionStorage.removeItem(DUE_KEY); } catch (e) { /* private mode */ } } };
const dueSeen = () => { ctx.S.gtoast = false; store.set(); };
const dueToast = () => { const still = dueShown ? 'is-still' : ''; dueShown = true;
  return `<div class="bizd-due ${still}" role="status"><p>Your April to July 2025 returns are missing.<span> Add them to see all months.</span></p><button type="button" class="bizd-due__go" data-act="gst-add">Add returns</button><button type="button" class="bizd-due__x" data-dact="due-x" aria-label="Close">${ic('close', 16)}</button></div>`; };
function gfyPick() {
  const S = ctx.S; const G = ctx.G;
  if (G.MISS && S.gtoast === undefined) S.gtoast = !store.get();
  return perPick('gfy', 'gst', G.GP ? G.GP.name : ctx.gfyLabel(), G.GP ? G.GP.n : 12 - G.MISS, G.GP ? G.GP.of : 12, G.MISS && S.gtoast && !S.sheet && !S.dpop ? dueToast() : '');
}
const gMeta = () => (L() ? '' : !ctx.gstDue() ? `${ic('check-circle', 16)}All returns up to date · Updated today` : 'Updated 10 Dec 2026');
const DUE = { ready: ['calendar', 'is-ready'], due: ['danger-triangle', ''], over: ['danger-circle', 'is-over'] };
const LATE_BY = { gst: 9, bank: 11, itr: 42 };
const lateSay = (late, id, name, add, why) => (late === 'over' ? `<b>Your ${name} update is overdue by ${LATE_BY[id]} days.</b> ${add} ${why}.` : `<b>${add}</b> ${why}.`);
const lateBand = (late, text, label, act, variant = 'primary') => { const [icn, cls] = DUE[late]; return `<div class="bizd-band bizd-band--due ${cls}">${ic(icn, 20)}<p>${text}</p>${ctx.btn(label, act, { size: 'sm', variant })}</div>`; };
const dueBand = () => { if (!ctx.gstDue() || L()) return ''; const S = ctx.S; const nov = ctx.novDue();
  const what = { itc: 'tax credit data', comp: 'filing record' }[S.gtab] || 'sales data'; const left = ctx.gstLeft().filter((st) => ctx.gIn(st));
  const say = nov ? lateSay(S.gdue, 'gst', 'GST', `Add your November 2026 ${S.gdue === 'over' ? '' : 'GST '}returns`, `to bring your ${what} up to date`) : `<b>Add your April to July 2025 GST returns for ${left.join(' and ')}</b> to see the full year.`;
  return lateBand(nov ? S.gdue : 'due', say, 'Add returns', 'gst-add'); };
// the months a month-by-month comparison covers
const gSpan = (t) => (ctx.G.MISS ? `${t}, Aug to Mar` : t);
function gstHead() {
  const latest = !GX; // Clearer sizes: the period filter is on every tab, as in OPL's build
  const right = `${ctx.gstOpen().length ? ctx.btn('Add GSTIN', 'gst-link', { size: 'sm', variant: 'ghost', iconLeft: 'add' }) : ''}${gstinPick()}${latest ? `<span class="bizd-fytag">Latest year · ${ctx.gfyLabel()}${ctx.G.MISS ? `, ${12 - ctx.G.MISS} of 12 months` : ''}</span>` : gfyPick()}${dlMenu('gst')}`;
  return head('GST returns', gMeta(), right, gstTabs());
}
const gBand = (id, label, fig, figX, read) => `<section class="dsk-hero bizd-gband" aria-labelledby="${id}">${skyLayer()}
    <div class="bizd-gband__l"><p class="dsk-hero__lbl" id="${id}">${label}</p><p class="dsk-hero__fig">${L() ? sk('220px', 40) : fig}</p>${figX && !L() ? `<p class="bizd-hero__x">${figX}</p>` : ''}</div>
    <div class="bizd-bubble bizd-gband__r">${L() ? sk('100%', 48) : `<p class="biz-insight">${read}</p>`}</div></section>`;
const gStrip = () => (dueBand());
const gCard = (inner, cls = '') => `<article class="dsk-card bizd-g ${cls}">${inner}</article>`;
const gHead = (title, right = '') => `<div class="bizd-g__head"><h3 class="bizd-g__t">${title}</h3>${right}</div>`;
// Change on last year, as the Dashboard's chip (its change() in dashboard/desktop.js): a solid triangle on green or amber.
// good: a fall that is good news (less credit left unclaimed). bare: just the chip, where the year is said beside it
const gVs = (d, vs, { good = d >= 0, bare = false } = {}) => {
  const v = Math.abs(d).toFixed(1).replace(/\.0$/, '');
  return `<span class="bizd-chg ${good ? 'is-good' : 'is-watch'}"><svg class="${d < 0 ? 'is-down' : ''}" width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M7.21607 4.76283L10.9667 8.63061C11.2008 8.87195 11.0589 9.33333 10.7507 9.33333H3.24934C2.9411 9.33333 2.79924 8.87195 3.03327 8.63061L6.78393 4.76283C6.90826 4.63461 7.09174 4.63461 7.21607 4.76283Z"/></svg><span class="sr-only">${d < 0 ? 'Down' : 'Up'} </span>${v}%${bare ? `<span class="sr-only"> from ${vs}</span>` : ''}</span>${bare ? '' : `<span class="bizd-chg__y">from ${vs}</span>`}`; };
const gKv = (label, val, extra = '', cls = '') => `<div class="bizd-g__kv ${cls}"><p class="bizd-g__l">${label}</p><p class="bizd-g__v">${val}${extra}</p></div>`;
const gBtn = (label, act, attrs = {}) => ctx.btn(label, act, { size: 'sm', variant: 'secondary', block: true, attrs });
const gLink = (label, act, attrs = '') => `<button type="button" class="biz-link" data-act="${act}" ${attrs}>${label}${ic('alt-arrow-right', 14)}</button>`;
const pillTag = (t, tone = 'info') => `<span class="tag tag--${tone} biz-tag">${t}</span>`;
// a clean axis: 0 and two round steps above the data, in the money form the rest of the page uses
function ticks(max, fmt, zero = '₹0') { const raw = (max * 1.05) / 2; const mag = 10 ** Math.floor(Math.log10(raw)); const step = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * mag).find((v) => v >= raw); return { top: step * 2, labels: [step * 2, step, 0].map((v) => (v ? fmt(v) : zero)) }; }
// ₹ in Lakh below one Crore, in Crore above: the axis speaks the same money as the figures
const axisL = (v) => (v >= 100 ? `₹${+(v / 100).toFixed(1)} Cr` : `₹${+v.toFixed(1)} L`);
const tipHtml = (title, rows) => `<span class="bizd-tip" role="tooltip"><b>${title}</b>${rows.map(([dot, l, v]) => `<span>${dot ? `<i class="${dot}"></i>` : ''}${l}<b>${v}</b></span>`).join('')}</span>`;
// columns, stacked columns and grouped columns share one frame: gridlines with labels, a column per label, a tip on hover
// miss: how many months at the start aren't in, or, for a period, which ones: 'none' or 'part' a column
const colChart = (cls, labels, groups, top, tickL, tipOf, sel = -1, mark = false, miss = 0, note = 'Not added yet') => `<div class="bizd-cc ${cls}">${miss && !Array.isArray(miss) ? `<p class="bizd-cc__none ${ctx.G.PART && !cls.includes('--q') ? 'is-part' : ''}" style="--k:${miss};--n:${labels.length}" aria-hidden="true">${note}</p>` : ''}<div class="bizd-cc__grid">${tickL.map((t) => `<span><em>${t}</em></span>`).join('')}</div>
    <ul class="bizd-cc__cols" style="--n:${labels.length}">${labels.map((l, i) => { const stack = cls.includes('--q'); const hb = stack ? groups[i].reduce((m, [v]) => m + v, 0) : Math.max(...groups[i].map(([v]) => v)); const side = i >= labels.length / 2 ? 'is-left' : '';
      if (miss[i] === 'none') return `<li tabindex="0" class="is-none ${side}" style="--top:0"><span class="bizd-cc__bars"></span><span class="bizd-cc__x">${l}</span>${tipOf(i)}</li>`;
      if (i < miss && !groups[i].some(([v]) => v > 0)) return `<li tabindex="0" class="is-none" style="--top:0"><span class="bizd-cc__bars"></span><span class="bizd-cc__x">${l}</span>${tipHtml(l === 'Q1' ? 'Q1 · Apr–Jun' : `${l} ${ctx.yrOf(i)}`, [['', 'Return not added yet', '']])}</li>`;
      return `<li tabindex="0" class="${mark && i === sel ? 'is-mark' : ''} ${i < miss || miss[i] === 'part' ? 'is-some' : ''} ${side}" style="--top:${Math.min(hb / top, 1).toFixed(3)}"><span class="bizd-cc__bars">${groups[i].map(([v, c, say]) => `<i class="${c}" style="--h:${Math.max((v / top) * 100, 0.6).toFixed(2)}%">${say ? `<em>${say}</em>` : ''}</i>`).join('')}</span><span class="bizd-cc__x">${l}</span>${tipOf(i)}</li>`; }).join('')}</ul></div>`;

// Sales: the band; Sales overview (key metrics and sales by type, left; the monthly chart, right); buyers and suppliers;
// where you trade
function gstSales() {
  const { lakh, money, short, full, prevOf, moneyShort } = ctx; const G = ctx.G; const S = ctx.S;
  const ser = ctx.SERIES[S.series]; const vals = G.GFY[ser[1]]; const inv = S.series === 'invoices';
  const fmtV = inv ? (v) => `${Math.round(v)}` : (v) => lakh(v); const fmtT = inv ? (v) => `${Math.round(v)}` : axisL;
  const b2b = G.GT.sales - G.GT.exports; const bp = Math.round((b2b / G.GT.sales) * 1000) / 10;
  const metrics = gCard(`${gHead('Key metrics', metricPick())}
      <div class="bizd-g__kvs" style="--n:${S.metrics.length > 3 ? (S.metrics.length === 4 ? 2 : 3) : S.metrics.length}">${S.metrics.map((k) => gKv(ctx.METRICS[k][0], ctx.METRICS[k][1]())).join('')}</div>`);
  const byType = gCard(`${gHead('Sales by type')}
      <span class="biz-split bizd-split" aria-hidden="true"><i class="is-a" style="--w:${bp}%"></i><i class="is-b" style="--w:${(100 - bp).toFixed(1)}%"></i></span>
      <ul class="bizd-g__rows"><li><span><i class="biz-dot biz-dot--a"></i>Business buyers (B2B)</span><b>${money(b2b)}</b>${pillTag(`${bp}%`)}</li><li><span><i class="biz-dot biz-dot--b"></i>Exports</span><b>${lakh(G.GT.exports)}</b>${pillTag(`${(100 - bp).toFixed(1)}%`, 'success')}</li></ul>`);
  const tk = ticks(Math.max(...vals), fmtT, inv ? '0' : '₹0'); const GP = G.GP; const last = GP ? GP.mon.map((m) => !!m.got).lastIndexOf(true) : vals.length - 1;
  const what = GP ? { sales: 'Total sales', exports: 'Exports', invoices: 'Invoices', nil: 'Nil-rated sales' }[S.series] : ser[2]; const ago = GP ? 'last year' : short(prevOf(G.GYR));
  const gap = GP ? GP.mon.map((m) => (!m.got ? 'none' : m.left.length ? 'part' : '')) : G.MISS;
  const tip = GP ? (i) => { const m = GP.mon[i]; return tipHtml(`${m.m} ${m.y}`, m.got ? [['', what.replace('Total sales', 'Sales'), fmtV(vals[i])], ...(m.left.length ? [['', `${m.left.join(' and ')} not added yet`, '']] : [])] : [['', 'Return not added yet', '']]); } : null;
  const monthly = gCard(`${gHead(`<span class="dsk-popwrap"><button type="button" class="bizd-g__drop" data-dact="pop" data-id="series" aria-haspopup="listbox" aria-expanded="${S.dpop === 'series'}">${ser[0]}${ic('alt-arrow-down')}</button>${S.dpop === 'series' ? pop('series') : ''}</span>`)}
      ${gKv(what, inv ? G.GT.invoices.toLocaleString('en-IN') : S.series === 'sales' ? money(G.GT.sales) : lakh(G.GT[ser[1]]), S.series === 'sales' ? gVs(G.GROWTH, ago) : '', 'is-lg')}
      ${colChart('bizd-cc--month', GP ? GP.mon.map((m) => m.m) : ctx.FYM, vals.map((v) => [[v, 'is-a']]), tk.top, tk.labels, tip || ((i) => tipHtml(`${ctx.FYM[i]} ${ctx.yrOf(i)}`, [['', ser[2].replace('Annual total', 'Sales').replace('Annual ', '').replace('Invoices in the year', 'Invoices').replace(/^./, (c) => c.toUpperCase()), fmtV(vals[i])], ...(G.PART && i < G.MISS ? [['', `${ctx.gstLeft().join(' and ')} not added yet`, '']] : [])])), last, true, gap, `<b>${inv ? G.GAP.invoices.toLocaleString('en-IN') : ctx.money(G.GAP[ser[1]])}</b> not added yet`)}`, 'bizd-g--tall');
  const share = (who, pct, list, act) => gCard(`<div class="bizd-g__share"><div>${gKv(`Top 5 ${who}`, `${pct}% of ${who === 'buyers' ? 'sales' : 'purchases'}`, '', 'is-lg')}</div>${ctx.donut(list.map(([, p, t]) => [p, t]))}</div>
      <ul class="bizd-g__rows">${list.map(([l, p, t]) => `<li><span><i class="biz-dot biz-dot--${t}"></i>${l}</span><b>${p}%</b></li>`).join('')}</ul>
      ${gBtn(`View all ${who}`, 'gst-sheet', { 'data-id': act })}`);
  const T = ctx.TRADE(); const tt = ticks(Math.max(...T.flatMap(([, a, b]) => [a, b])), axisL);
  const topSale = [...T].sort((x, y) => y[1] - x[1])[0]; const topBuy = [...T].sort((x, y) => y[2] - x[2])[0];
  const totS = T.reduce((m, r) => m + r[1], 0); const totB = T.reduce((m, r) => m + r[2], 0);
  const trade = gCard(`<div class="bizd-g__trade"><div class="bizd-g__tradel">
        ${gKv('Highest sales', topSale[0], pillTag(`${Math.round((topSale[1] / totS) * 100)}% of sales`), 'is-lg')}
        ${gKv('Highest purchases', topBuy[0], pillTag(`${Math.round((topBuy[2] / totB) * 100)}% of purchases`, 'success'), 'is-lg')}
        ${gBtn('View breakdown', 'gst-sheet', { 'data-id': 'trade' })}</div>
      <div class="bizd-g__trader">${colChart('bizd-cc--trade', T.map((r) => r[0]), T.map(([, a, b]) => [[a, 'is-a'], [b, 'is-b']]), tt.top, tt.labels, (i) => tipHtml(T[i][0], [['is-a', 'Sales', lakh(T[i][1])], ['is-b', 'Purchases', lakh(T[i][2])]]))}
        ${vzKey(['is-a', 'Sales'], ['is-b', 'Purchases'])}</div></div>`);
  return `${gBand('bizd-gs-t', 'Total sales', money(G.GT.sales), gVs(G.GROWTH, ago, { bare: true }), `Sales ${G.GROWTH < 0 ? 'fell' : 'grew'} ${Math.abs(G.GROWTH)}% on ${GP ? 'the same months last year' : full(prevOf(G.GYR))}. <br>Your top 5 buyers bring in 54% of&nbsp;your&nbsp;sales.`)}
    ${gStrip()}
    ${sec('bizd-gso-t', 'Sales overview', `<div class="bizd-g2"><div class="bizd-gcol">${metrics}${byType}</div>${monthly}</div>`)}
    ${sec('bizd-gbs-t', 'Buyers and suppliers', `<div class="bizd-g2">${share('buyers', 54, [[ctx.BUYERS[0][0], 21, 'a'], ['Next 4 buyers', 33, 'a2'], ['Remaining buyers (38)', 46, 'c']], 'buyers')}${share('suppliers', 61, [[ctx.SUPPLIERS[0][0], 24, 'b'], ['Next 4 suppliers', 37, 'b2'], ['Remaining suppliers (14)', 39, 'c']], 'suppliers')}</div>`)}
    ${sec('bizd-gwt-t', 'Trade by state', trade)}`;
}
// ITC: the band; Input tax credit and Net credit & reversals (left); Quarterly breakdown (right)
function gstItc() {
  const { lakh, rupees, pct, short, prevOf } = ctx; const G = ctx.G; const I = G.ITC;
  const pc = ((I.claimed / I.avail) * 100).toFixed(1);
  const itc = gCard(`${gKv('Available in GSTR-2B', lakh(I.avail), '', 'is-lg is-first')}
      <span class="biz-split bizd-split" aria-hidden="true"><i class="is-a" style="--w:${((I.claimed / I.avail) * 100).toFixed(1)}%"></i><i class="is-warn" style="--w:${((I.uncl / I.avail) * 100).toFixed(1)}%"></i></span>
      <div class="bizd-g__kvs" style="--n:2"><div>${gKv('Claimed', lakh(I.claimed))}${gLink('View by type', 'gst-sheet', 'data-id="bytype"')}</div><div>${gKv('Unclaimed', lakh(I.uncl))}${gLink('View details', 'gst-sheet', 'data-id="uncl"')}</div></div>`);
  const net = I.claimed - I.rev;
  const rev = gCard(`<div class="bizd-g__kvs" style="--n:2">${gKv('Net credit', lakh(net), '', 'is-lg')}${gKv('ITC reversed', lakh(I.rev), '', 'is-lg')}</div>
      <div class="biz-gvb bizd-g__gvb" role="img" aria-label="${lakh(I.claimed)} claimed: ${lakh(net)} net credit and ${lakh(I.rev)} reversed">
        <p class="biz-gvb__k"><span class="is-a">Net credit</span><span class="is-gap">Reversed</span></p>
        <span class="biz-gvb__bar"><i class="is-a" style="--w:${((net / I.claimed) * 100).toFixed(1)}%"></i><i class="is-gap"></i></span>
        <span class="biz-gvb__br"><span>${lakh(I.claimed)} claimed</span></span></div>
      ${gBtn('View reversal breakdown', 'gst-sheet', { 'data-id': 'rev' })}`);
  const GP = G.GP; const cs = GP?.cols; const byM = cs && GP.per !== 'fy'; const top = cs && [...cs].sort((a, b) => b.u - a.u)[0]; const upNow = I.unclPrev ? pct(I.uncl, I.unclPrev) : 0;
  const tq = ticks(Math.max(...I.q.map(([c, u]) => c + u)), axisL);
  const quarters = gCard(`${gKv('Unclaimed credit', lakh(I.uncl), I.unclPrev ? gVs(upNow, GP ? 'last year' : short(prevOf(G.GYR)), { good: upNow <= 0 }) : '', 'is-lg')}
      ${colChart(`bizd-cc--q ${byM && cs.length > 4 ? 'is-many' : ''}`, cs ? cs.map((c) => c.l) : ['Q1', 'Q2', 'Q3', 'Q4'], I.q.map(([c, u]) => [[c, 'is-a'], [u, 'is-warn']]), tq.top, tq.labels, cs ? (i) => tipHtml(cs[i].t, cs[i].got ? [['is-a', 'Claimed', rupees(cs[i].c * 1e5)], ['is-warn', 'Unclaimed', rupees(cs[i].u * 1e5)], ...(cs[i].part ? [['', 'Not every return is added yet', '']] : [])] : [['', 'Return not added yet', '']]) : (i) => tipHtml(`Q${i + 1} · ${['Apr–Jun', G.MISS ? 'Aug–Sep' : 'Jul–Sep', 'Oct–Dec', 'Jan–Mar'][i]}`, [['is-a', 'Claimed', rupees(I.q[i][0] * 1e5)], ['is-warn', 'Unclaimed', rupees(I.q[i][1] * 1e5)]]), -1, false, cs ? cs.map((c) => (!c.got ? 'none' : c.part ? 'part' : '')) : G.MISS ? 1 : 0, G.PART ? 'Not complete yet' : undefined)}
      ${vzKey(['is-a', 'Claimed'], ['is-warn', 'Unclaimed'])}`, 'bizd-g--tall bizd-g--q');
  return `${gBand('bizd-gi-t', 'Net credit claimed', lakh(net), '', `You haven’t claimed ${lakh(I.uncl).replace(' ', '&nbsp;')} of your tax credit. <br>${cs ? `The largest part is from ${top.say}.` : `Most of it is from ${ctx.unclQ().replace(/Q\d/g, (q) => QWORDS[q])}.`}`)}
    ${gStrip()}
    <div class="bizd-g2">
      <div class="bizd-gcol">${sec('bizd-gitc-t', 'Input tax credit', itc)}${sec('bizd-grev-t', 'Net credit and reversals', rev)}</div>
      ${sec('bizd-gq-t', byM ? 'Monthly breakdown' : 'Quarterly breakdown', quarters, '', 'bizd-gsec--fill')}
    </div>`;
}
// The bubble beside the score: what was late, then how the two sales returns compare, each in one plain sentence
function compSay() {
  const G = ctx.G; const n = G.LATE_N; const one = G.GFIL !== 'all' && !G.GFIL.includes('+') && G.GFIL; const d = ctx.dsum();
  const by = {}; G.FILINGS.forEach((f) => { if (f.late) by[f.st] = (by[f.st] || 0) + 1; }); const [st, k] = Object.entries(by).sort((a, b) => b[1] - a[1])[0] || [];
  if (!G.FILINGS.length) return `No return is due yet. <br>Your October to December return is due by 22 January 2027.`;
  const whose = one || !n ? '' : n === 1 ? `, for ${st}` : k === n ? `, ${n === 2 ? 'both' : 'all'} for ${st}` : k > 1 ? `, ${k} of them for ${st}` : '';
  return `${n ? `You filed ${n} ${one ? `${one} ` : ''}return${n > 1 ? 's' : ''} late${whose}.` : `You filed every ${one ? `${one} ` : ''}return on time.`} <br>${d ? `Your GSTR-\u20603B shows ${ctx.rupees(d)} more sales than GSTR-\u20601.` : 'Your GSTR-\u20601 and GSTR-\u20603B show the same sales.'}`; // the word joiner keeps GSTR-1 on one line
}
const daysLate = (n) => `${n} ${n === 1 ? 'day' : 'days'} late`;
function lateTable() {
  const { rupees } = ctx; const late = ctx.G.FILINGS.filter((f) => f.late);
  if (!late.length) return `<p class="bizd-lt__none">${ctx.G.FILINGS.length ? 'Every return was filed on time.' : 'No return is due in this period yet.'}</p>`;
  return `<table class="bizd-stm bizd-lt"><caption class="sr-only">Returns filed late</caption><thead><tr><th scope="col">Return</th><th scope="col">Due</th><th scope="col">Filed</th><th scope="col">Late fee</th></tr></thead>
    <tbody>${late.map((f) => `<tr><th scope="row"><b>${f.st}</b><small>${f.period.length > 3 ? f.period.replace('–', ' to ').replace(', ', ' · ') : ctx.FULLM[f.m]}</small></th><td>${f.due}</td><td>${f.filed}<small class="is-watch">${daysLate(f.late)}</small></td><td>${rupees(f.fee)}</td></tr>`).join('')}</tbody></table>`;
}
function scoreRows() {
  const G = ctx.G; const at = (st) => G.SC[st] ?? 101; const rows = ctx.GSTINS.filter(([st]) => ctx.gIn(st, G.GFIL)).sort((x, y) => at(x[0]) - at(y[0]));
  return `<ul class="bizd-gs">${rows.map(([st, id, fr]) => { const fs = G.FILINGS.filter((f) => f.st === st); const ok = fs.filter((f) => !f.late).length; const v = G.SC[st]; const due = v == null; // quarterly, and its quarter isn't over
    return `<li class="${!due && v < 85 ? 'is-watch' : ''}"><button type="button" class="bizd-gs__n" data-act="pick-gstin" data-id="${st}" aria-label="Show only ${st}">${st}</button><b class="bizd-gs__v">${due ? '–<span class="sr-only">No score yet</span>' : `${v}<span class="sr-only"> out of 100</span>`}</b>
      <i class="bizd-gs__bar" aria-hidden="true"><i style="--w:${v || 0}%"></i></i><span>${due ? 'Next return due 22 Jan 2027' : `${ok} of ${fs.length} ${fs.length === 1 ? 'return' : 'returns'} on time`}</span><span>${id} · ${fr}</span></li>`; }).join('')}</ul>`;
}
/* The ledgers and the payment breakdown. A table row is a label and its figures; tot marks the row that adds up. */
const gTable = (cols, rows) => `<table class="bizd-stm bizd-gtb"><thead><tr>${cols.map((c, i) => `<th scope="col">${i || c ? c : '<span class="sr-only">Line</span>'}</th>`).join('')}</tr></thead><tbody>${rows.map(([l, vs, tot]) => `<tr class="${tot ? 'is-tot' : ''}"><th scope="row">${l}</th>${vs.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const gMove = (rows) => `<table class="bizd-stm bizd-gmv"><tbody>${rows.map(([op, l, v, tot]) => `<tr class="${tot ? 'is-tot' : ''}"><th scope="row"><span class="bizd-stm__op"><span class="sr-only">${SIGN[op] || ''}</span><span aria-hidden="true">${op}</span></span>${l}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
const LEDN = { lcr: ['Credit ledger', 'cr', 'Credit claimed', 'Used and reversed'], lcash: ['Cash ledger', 'cash', 'Money added', 'Used for tax, interest and fees'] };
const gPanel = (title, inner) => `<section class="dsk-card bizd-gpan"><h3 class="bizd-gpan__t">${title}</h3>${inner}</section>`;
const gDl = (id) => ctx.btn('Download PDF', 'dl', { variant: 'secondary', iconLeft: 'download-minimalistic', attrs: { 'data-id': id } });
const QTRS = ['Q1 · Apr to Jun', 'Q2 · Jul to Sep', 'Q3 · Oct to Dec', 'Q4 · Jan to Mar'];
function ledSheet(id) {
  const { rupees } = ctx; const [t, k, inn] = LEDN[id]; const l = ctx.G.LED[k];
  return `<div class="sheet__head"><h2 class="sheet__title">${t}</h2><p>${ctx.full(ctx.GFYKEYS[0])} · ${ctx.gstinLabel()}</p></div>
    ${gPanel(`Balance on 31 March ${+ctx.GFYKEYS[0].slice(0, 4) + 1}`, gMove([['', 'Opening balance', rupees(l.open)], ['+', inn, rupees(l.add)], ...l.outs.map(([n, v]) => ['−', n, rupees(v)]), ['=', 'Closing balance', rupees(l.close), true]]))}
    ${gPanel('By tax', gTable(['', 'Opening', 'Added', 'Used', 'Closing'], l.tax.map(([n, ...v]) => [n, v.map(rupees)])))}
    ${gPanel('By quarter', gTable(['', id === 'lcr' ? 'Claimed' : 'Added', id === 'lcr' ? 'Used' : 'Reverse charge', id === 'lcr' ? 'Reversed' : 'Other'], QTRS.map((q, i) => [q, l.q.map((c) => rupees(c[i]))])))}
    ${gDl(id)}`;
}
function unclSheet() {
  const { claimBy } = ctx; const exact = (v) => ctx.rupees(Math.round(v * 1e5)); const money = (v) => (v < 1 ? exact(v) : ctx.money(v)); // under a Lakh, to the rupee: never "₹0.0 Lakh"
  const G = ctx.G; const I = G.ITC; const now = ctx.GYS[0]; const up = I.unclPrev ? ctx.pct(I.uncl, I.unclPrev) : 0; const by = ctx.unclBy(); const open = G.OPEN || ctx.openNow();
  const pc = (v) => Math.round((v / I.uncl) * 100); const [o, l] = [pc(G.OPEN), pc(G.LATE)];
  const rows = [['b', 'Can still be claimed', `Claim it by ${claimBy(now)}`, G.OPEN, o], ['warn', 'Past the deadline', `The last date was ${claimBy(G.GYR === now ? ctx.GYS[1] : G.GYR)}`, G.LATE, l], ['c', 'Blocked credit', 'GST gives no credit on vehicles, food or staff welfare', I.uncl - G.OPEN - G.LATE, 100 - o - l]].filter((r) => r[3]);
  return `<div class="sheet__head"><h2 class="sheet__title">Unclaimed credit</h2><p>${ctx.gfyLabel()} · ${ctx.gstinLabel()}</p></div>
    <section class="dsk-card bizd-share bizd-uncl"><div class="bizd-uncl__sum">${gKv('Total unclaimed', money(I.uncl), I.unclPrev ? gVs(up, G.GP ? 'last year' : ctx.short(ctx.prevOf(G.GYR)), { good: up <= 0 }) : '', 'is-lg')}</div>
      <ul class="bizd-slist">${rows.map(([tone, t, d, v, p]) => `<li class="is-${tone}"><span>${t}</span><small>${p}%</small><b>${exact(v)}</b><i style="--w:${p}%" aria-hidden="true"></i><em>${d}</em></li>`).join('')}</ul></section>
    <section class="bizd-uncl__next"><h3>${G.OPEN ? `Claim ${money(open)} in your next GSTR-3B` : `You can still claim ${money(open)}`}</h3>
      <p>${G.OPEN ? 'Ask your CA to match your GSTR-2B with your purchase bills first.' : `It’s from your ${ctx.full(now)} purchases. Claim it by ${claimBy(now)}.`}</p>${G.OPEN ? '' : ctx.btn(`View ${ctx.full(now)}`, 'noop', { size: 'sm', variant: 'secondary', attrs: { 'data-dact': 'unclnow' } })}</section>
    ${by.length > 1 ? shareCard('By GSTIN', '', by.map(([st, v]) => shareRow(st, pc(v), v, 0, exact)).join(''), 'a') : ''}
    ${gDl('uncl')}`;
}
function paySheet() {
  const { rupees } = ctx; const { PAY: P } = ctx.G; const [cr, cash] = [ctx.byTax(P.credit, 0.45), ctx.byTax(P.cash, 0.32)]; const row = (c, k) => [rupees(c), rupees(k), rupees(c + k)];
  return `<div class="sheet__head"><h2 class="sheet__title">Payment breakdown</h2><p>${ctx.gfyLabel()} · ${ctx.gstinLabel()}</p></div>
    ${gPanel('By type', gTable(['', 'Credit', 'Cash', 'Total'], [...P.rows.map(([l, c, k]) => [l, row(c, k)]), ['Total GST paid', row(P.credit, P.cash), true]]))}
    ${gPanel('By tax', gTable(['', 'Credit', 'Cash', 'Total'], [...ctx.G.LED.cr.tax.map(([n], i) => [n, row(cr[i], cash[i])]), ['Total GST paid', row(P.credit, P.cash), true]]))}
    ${gDl('pay')}`;
}
function gstComp() {
  const { lakh, rupees, full } = ctx; const G = ctx.G; const S = ctx.S; const F = ctx.GFYS[G.GYR];
  const prevY = ctx.GFYKEYS[1]; const prevL = ctx.lateOf(prevY);
  const filing = gCard(`<div class="bizd-g__kvs" style="--n:2">${gKv('Late returns', `${G.LATE_N} of ${G.FILINGS.length}`, '', 'is-lg')}${gKv('Late fees', rupees(G.FEES), prevL.fee ? `<small class="bizd-g__was">${full(prevY)}: ${rupees(prevL.fee)}</small>` : '', 'is-lg')}</div>
      <ul class="bizd-ticks" aria-label="${G.FILINGS.length} returns, ${G.LATE_N} late">${G.FILINGS.map((f) => `<li tabindex="0" class="${f.late ? 'is-late' : ''}"><i></i>${tipHtml(`${f.late ? `${f.late} days late · ${rupees(f.fee)}` : 'On time'}`, [['', `${f.st} · ${f.period}`, '']])}</li>`).join('')}</ul>
      ${vzKey(['', 'Filed on time'], ['is-late', 'Filed late'])}
      ${gBtn('View filing history', 'gst-sheet', { 'data-id': 'filing' })}`);
  const gstins = gCard(`<ul class="bizd-gstins">${[...ctx.GSTINS].sort((a, b) => F.scores[a[0]] - F.scores[b[0]]).map(([st, id, f]) => `<li class="${G.GFIL === st ? 'is-on' : ''}"><button type="button" class="bizd-gstins__row" data-act="pick-gstin" data-id="${st}" aria-label="${st}, score ${F.scores[st]}. Show only ${st}"><span class="bizd-gstins__t"><b>${st}</b><small>${id} · ${f}</small></span><b class="bizd-gstins__s ${F.scores[st] < 85 ? 'is-watch' : ''}">${F.scores[st]}</b>${ic('alt-arrow-right')}</button></li>`).join('')}</ul>
      ${G.GFIL !== 'all' ? gBtn('Show all GSTINs', 'pick-gstin', { 'data-id': 'all' }) : ''}`, 'bizd-g--list');
  const d = ctx.dsum(); const DIFF = G.DIFF;
  const diffs = gCard(`${gKv(gSpan('Net difference'), `<span class="${d ? 'is-watch' : ''}">${d ? rupees(d) : 'None'}</span>`, '', 'is-lg')}
      <div class="bizd-g__kvs" style="--n:2">${gKv('GSTR-1 sales', ctx.money(G.GT.sales - G.GAPM.sales))}${gKv('GSTR-3B sales', ctx.money(G.GT.sales - G.GAPM.sales + d / 1e5))}</div>
      <ul class="bizd-mm" style="--n:${ctx.gMs().length}">${ctx.gMs().map(({ m, y, none, left }) => `<li tabindex="0" class="${none ? 'is-none' : DIFF[m] ? 'is-diff' : ''}"><i></i><span>${m}</span>${tipHtml(`${m} ${y}`, [['', none ? (left.length ? `${left.join(' and ')} not added yet` : 'Return not added yet') : DIFF[m] ? `${rupees(DIFF[m])} higher in GSTR-3B` : 'Both returns match', '']])}</li>`).join('')}</ul>
      ${vzKey(['', 'Match'], ['is-late', 'Mismatch'], ...(ctx.gMs().some((x) => x.none) ? [['is-none', ctx.gMs().some((x) => x.left.length) ? 'Not complete yet' : 'Not added yet']] : []))}
      ${gBtn('View monthly differences', 'gst-sheet', { 'data-id': 'diffs' })}`);
  const P = G.PAY; const cp = Math.round((P.credit / P.total) * 100);
  const pay = gCard(`<div class="bizd-g__share">${gKv('Total GST paid', lakh(P.total / 1e5, 2), '', 'is-lg')}${ctx.donut([[cp, 'a'], [100 - cp, 'b']])}</div>
      <ul class="bizd-g__rows"><li><span><i class="biz-dot biz-dot--a"></i>From credit</span><b>${lakh(P.credit / 1e5, 2)}</b>${pillTag(`${cp}%`)}</li><li><span><i class="biz-dot biz-dot--b"></i>In cash</span><b>${lakh(P.cash / 1e5, 2)}</b>${pillTag(`${100 - cp}%`, 'success')}</li>
        <li class="is-watch"><span>${ic('info-circle', 16)}Includes interest and late fees</span><b>${rupees(P.rows[2][2] + G.FEES)}</b></li></ul>
      ${gBtn('View payment breakdown', 'gst-sheet', { 'data-id': 'pay' })}`);
  const ledger = gCard(`<div class="bizd-g__ledger"><div>${gKv('Credit ledger', lakh(1.2 * G.GB), '', 'is-lg')}${gLink('Closing balance', 'soon')}</div><div>${gKv('Cash ledger', rupees(42000 * G.GB), '', 'is-lg')}${gLink('Closing balance', 'soon')}</div></div>`);
  {
    const one = G.GFIL !== 'all'; const off = ctx.gMs().filter((x) => DIFF[x.m]); const none = G.FILINGS.length ? '' : 'None due'; const miss = G.GP ? G.GP.mon.filter((x) => x.left.length).map((x) => x.at) : []; const LD = G.LED; const card = (id) => { const [t, k, inn, out] = LEDN[id]; const l = LD[k];
      return gCard(`${gHead(t)}${gMove([['', 'Opening balance', rupees(l.open)], ['+', inn, rupees(l.add)], ['−', out, rupees(l.used)], ['=', 'Closing balance', rupees(l.close), true]])}${gBtn(`View ${t.toLowerCase()}`, 'gst-sheet', { 'data-id': id })}`, 'bizd-stmc'); };
    const fil = gCard(`<div class="bizd-g__kvs" style="--n:2">${gKv('Late returns', none || `${G.LATE_N} of ${G.FILINGS.length}`, '', 'is-lg')}${gKv('Late fees', rupees(G.FEES), prevL.fee && !G.GP && G.GYR !== prevY ? `<small class="bizd-g__was">${full(prevY)}: ${rupees(prevL.fee)}</small>` : '', 'is-lg')}</div>
      ${lateTable()}
      ${none ? '' : gBtn('View filing history', 'gst-sheet', { 'data-id': 'filing' })}`, 'bizd-g--fil');
    const scores = gCard(`${scoreRows()}
      ${one ? gBtn('Show all GSTINs', 'pick-gstin', { 'data-id': 'all' }) : (G.MISS || miss.length) && ctx.gstDue() ? `<div class="bizd-gs__add"><p>${miss.length ? `${ctx.gSpanOf(miss).replace(/^[A-Z][a-z]{2}(?= \d{4}$)/, (m) => ctx.FULLM[m])}` : 'April to July'} returns aren’t counted yet.</p>${ctx.btn('Add returns', 'gst-add', { size: 'sm', variant: 'secondary' })}</div>` : ''}`, 'bizd-g--gs');
    const diffX = off.length ? `<ul class="bizd-g__rows">${off.map(({ m, y }) => `<li><span>${ctx.FULLM[m]} ${y}</span><b>${rupees(DIFF[m])} more in GSTR-3B</b></li>`).join('')}</ul>` : '';
    const small = P.rows.slice(3).reduce((n, r) => n + r[1] + r[2], 0);
    const payX = gCard(`<div class="bizd-g__share">${gKv('Total GST paid', lakh(P.total / 1e5, 2), '', 'is-lg')}</div>
      <div class="bizd-paybar"><span class="biz-split bizd-split" aria-hidden="true"><i class="is-a" style="--w:${cp}%"></i><i class="is-b" style="--w:${100 - cp}%"></i></span>
        <p class="bizd-vz__k"><span><i class="is-a"></i>From credit, ${lakh(P.credit / 1e5, 2)}</span><span><i class="is-b"></i>In cash, ${lakh(P.cash / 1e5, 2)}</span></p></div>
      <ul class="bizd-g__rows">${P.rows.slice(0, 3).map(([l, c, k]) => `<li><span>${l}</span><b>${rupees(c + k)}</b></li>`).join('')}<li class="${small ? 'is-watch' : ''}"><span>Interest, late fees and penalty</span><b>${rupees(small)}</b></li></ul>
      ${gBtn('View payment breakdown', 'gst-sheet', { 'data-id': 'pay' })}`);
    return `${gBand('bizd-gc-t', 'Compliance score', none ? 'No score yet' : `${G.SCORE} <small class="bizd-of">/ 100</small><button type="button" class="dsk-info bizd-info" data-act="gst-sheet" data-id="howscore" aria-label="How the score works">${ic('info-circle', 20)}</button>`, '', compSay())}
    ${gStrip()}
    <div class="bizd-g2">${sec('bizd-gfc-t', 'Filing and compliance', fil)}${sec('bizd-ggs-t', 'Score by GSTIN', scores)}</div>
    <div class="bizd-g2">${sec('bizd-g13-t', 'GSTR-1 vs GSTR-3B', diffs.replace('</p>\n      <button', `</p>${diffX}\n      <button`))}${sec('bizd-gpay-t', 'GST payments', payX)}</div>
    ${sec('bizd-gled-t', 'Credit and cash ledgers', `<div class="bizd-g2">${card('lcr')}${card('lcash')}</div>`, `<span class="bizd-fytag">Latest balance, 31 March ${+ctx.GFYKEYS[0].slice(0, 4) + 1}</span>`)}`;
  }
  return `${gBand('bizd-gc-t', 'Compliance score', `${G.SCORE} <small class="bizd-of">/ 100</small><button type="button" class="dsk-info bizd-info" data-act="gst-sheet" data-id="howscore" aria-label="How the score works">${ic('info-circle', 20)}</button>`, '', compSay())}
    ${gStrip()}
    <div class="bizd-g2">${sec('bizd-gfc-t', 'Filing and compliance', filing)}${sec('bizd-ggs-t', 'Score by GSTIN', gstins)}</div>
    <div class="bizd-g2">${sec('bizd-g13-t', 'GSTR-1 vs GSTR-3B', diffs)}${sec('bizd-gpay-t', 'GST payments', pay)}</div>
    ${sec('bizd-gled-t', 'Ledger balances', ledger)}`;
}
function gstPage() {
  const S = ctx.S;
  const body = S.ui === 'error' ? stateErr('your GST returns') : S.gtab === 'itc' ? gstItc() : S.gtab === 'comp' ? gstComp() : gstSales();
  return `${gstHead()}${body}`;
}

/* ---------------- Income tax returns (Taxes) ---------------- */
const DL = [['itr', 'Full return (ITR-6)', 'As filed, with your computation'], ['pnl', 'Profit and loss', 'Revenue, expenses and net profit'], ['bs', 'Balance sheet', 'Assets, liabilities and net worth']];
const DLS = { itr: DL, gst: [['gsales', 'Sales'], ['gitc', 'Input tax credit'], ['gcomp', 'Compliance']], bank: [['bmoney', 'Monthly cash flow'], ['bbal', 'Bank balance'], ['bchq', 'Cheques'], ['cash', 'Cash transactions']] };
const dlMenu = (what = 'itr') => { const S = ctx.S; const on = S.dpop === 'dl';
  return `<div class="dsk-popwrap">${ctx.ui.button({ label: 'Download', size: 'sm', variant: 'secondary', iconLeft: 'download-minimalistic', iconRight: 'alt-arrow-down', attrs: { 'data-dact': 'pop', 'data-id': 'dl', 'aria-haspopup': 'menu', 'aria-expanded': String(on) } })}
    ${on ? `<div class="dsk-pop bizd-pop bizd-pop--dl" role="menu" aria-label="Download${what === 'itr' ? `, ${ctx.full(S.fy)}` : ''}">${DLS[what].map(([id, l, sub]) => (`<button type="button" role="menuitem" class="dsk-pop__opt bizd-pop__opt" data-act="dl" data-id="${id}"><span class="bizd-pop__t"><span>${l}</span></span></button>`)).join('')}
      </div>` : ''}</div>`; };
const ITR_TABS = [['overview', 'Overview', 'chart-square'], ['ratios', 'Lender view', 'chart-2', 'bizd-ratios-t'], ['statements', 'Statements', 'document-text', 'bizd-stm-t']];
const itrFact = (icn, label, v, k, B, P) => [icn, label, `${v}${P && !L() ? gVs(ctx.pct(B[k], P[k]), ctx.short(ctx.prevOf(ctx.S.fy)), { bare: true }) : ''}`];
function itrSay(B, P) { // the year it is compared with is on the chip beside it
  if (!P) return ctx.heroRead(B, P);
  const d = ctx.pct(B.rev, P.rev); const up = B.pat >= P.pat; const more = d >= 0;
  const first = `Revenue ${more ? 'grew' : 'fell'} ${Math.abs(d).toFixed(0)}%, ${more === up ? 'and' : 'but'} net profit ${up ? 'rose' : 'fell'}${more === up ? ' too' : ''}.`;
  return `${first}${ctx.S.fy === ctx.YEARS[0] ? ' <br>Material and interest costs rose faster than revenue.' : ''}`;
}
// whole-number shares that always add up to 100
function shares(vals, total) {
  const raw = vals.map((v) => (v / total) * 100); const out = raw.map(Math.floor); let left = 100 - out.reduce((m, v) => m + v, 0);
  raw.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) out[i] += 1; }); return out;
}
function itrX(B, P) {
  const S = ctx.S; const { lakh, crore, money, pct, short, full, prevOf, YEARS, fmtR } = ctx; const py = P ? short(prevOf(S.fy)) : '';
  const top = hero({ id: 'bizd-itr-t', label: 'Total revenue', read: itrSay(B, P), ask: P ? (B.pat < P.pat ? 'Why did my profit fall?' : 'What made my profit grow?') : 'How do lenders read my profit?',
    fig: `${crore(B.rev)}${P ? gVs(pct(B.rev, P.rev), py) : ''}`,
    facts: [itrFact('chart-2', 'Operating profit (EBITDA)', lakh(B.ebitda), 'ebitda', B, P), itrFact('money-bag-rupee', 'Net profit', lakh(B.pat), 'pat', B, P), itrFact('wallet-money', 'Balance', lakh(B.cash), 'cash', B, P)] });
  if (L()) return `${top}<div class="bizd-g2">${skCard(260)}${skCard(260)}</div>`;
  // the next instalment belongs to this year, so only the latest return carries it
  const due = S.fy === YEARS[0] ? `<div class="bizd-band bizd-band--due">${ic('danger-triangle', 20)}<p><b>Your advance tax is due on 15 December.</b> Pay it on time to avoid interest.</p>${ctx.btn('Pay advance tax', 'soon', { size: 'sm', variant: 'primary' })}</div>` : '';

  // One bar per row, longest first, all from the same starting line: a row is its own label, so there is no legend to match up
  const went = [...[['Materials', B.mat], ['Manufacturing expenses', B.mfg], ['Salaries and wages', B.emp], ['Admin and selling expenses', B.adm], ['Depreciation and interest', B.dep + B.int], ['Income tax', B.tax]].sort((x, y) => y[1] - x[1]), ['Net profit', B.pat]];
  const sh = shares(went.map((r) => r[1]), B.rev); const shMax = Math.max(...sh);
  const spent = gCard(`${gHead('Expenses and profit')}
      <ul class="bizd-went2"><li class="is-head"><span>Expense</span><small>% of revenue</small><b>Amount</b></li>${went.map(([l, v], i) => `<li class="${l === 'Net profit' ? 'is-kept' : ''}"><span>${l}</span><span class="bizd-went2__bar" style="--w:${(sh[i] / shMax).toFixed(3)}"><i aria-hidden="true"></i>${sh[i]}%</span><b>${lakh(v)}</b></li>`).join('')}</ul>
      ${mitraRow('How can I reduce my costs?')}`);
  const ys = [...YEARS].reverse(); const bk = ys.map(ctx.book);
  const at = S.pick.itr ?? ys.indexOf(S.fy); const figs = (k) => `<div class="biz-figs" data-figs="itr">${ctx.legend('', 'Operating profit', lakh(bk[k].ebitda))}${ctx.legend('', 'Net profit', lakh(bk[k].pat))}</div>`;
  const profit = gCard(`${gHead('Profit trend')}
      ${figs(at)}
      ${ctx.areaChart('itr', ys.map(short), bk.map((b) => b.ebitda), bk.map((b) => b.pat), at, ['Operating profit', 'Net profit'], { tip: true, inset: 24, w: 430, h: 240, fit: true, figs })}
      ${vzKey(['is-a', 'Operating profit'], ['is-b', 'Net profit'])}`, 'bizd-trend');

  // What a lender wants to know, as three questions: your answer, a verdict, and where it sits against what they look for
  const up = (k) => P && B.r[k] > P.r[k]; const near = B.r.deb > 54;
  const asks = [
    { k: 'cr', q: 'Can you pay your dues?', fig: `₹${B.r.cr.toFixed(2)}`, of: 'for every ₹1 due', at: 1.33, max: 2.66, more: true, note: 'Lenders look for ₹1.33 or more', ok: B.r.cr >= 1.33, say: B.r.cr >= 1.33 ? 'Good' : 'Low' },
    { k: 'nm', q: 'How much profit do you keep?', fig: `${B.r.nm.toFixed(1)}%`, of: 'of your sales', at: P?.r.nm, max: (P?.r.nm || 0) * 2, more: true, note: P ? `Last year ${P.r.nm.toFixed(1)}%` : 'No earlier year to compare', ok: up('nm'), say: P ? (up('nm') ? 'Better than last year' : 'Lower than last year') : '' },
    { k: 'deb', q: 'How fast do buyers pay you?', fig: `${Math.round(B.r.deb)} days`, of: 'on average', at: 60, max: 120, more: false, note: 'Lenders look for under 60 days', ok: !near, say: B.r.deb > 60 ? 'Slow' : near ? 'Close to the limit' : 'Good' }];
  const pc = (v, m) => `${(Math.min(Math.max(v / m, 0.03), 0.97) * 100).toFixed(1)}%`;
  const lender = `<div class="bizd-lv">${asks.map((x) => `<button type="button" class="dsk-card bizd-g bizd-lv__c" data-act="ratio" data-id="${x.k}" aria-label="${x.q} ${x.fig} ${x.of}. ${x.say ? `${x.say}. ` : ''}${x.note}. See ${ctx.RATIO[x.k].name.toLowerCase()} explained">
        <span class="bizd-lv__q">${x.q}</span><span class="bizd-lv__a"><b>${x.fig}</b> ${x.of}</span>${x.say ? pillTag(x.say, x.ok ? 'success' : 'warning') : ''}
        <span class="bizd-lv__s" aria-hidden="true">${x.at ? `<span class="biz-bul__track"><i class="biz-bul__zone" style="${x.more ? `left:${pc(x.at, x.max)};right:0` : `left:0;right:calc(100% - ${pc(x.at, x.max)})`}"></i><i class="biz-bul__mark" style="left:${pc(x.at, x.max)}"></i><i class="biz-bul__dot" style="left:${pc(B.r[x.k], x.max)}"></i></span>` : ''}<small class="${x.at ? '' : 'is-none'}">${x.note}</small></span></button>`).join('')}</div>`;
  const allR = `<button type="button" class="btn btn--link dsk-viewall" data-act="noop" data-dact="stm" data-id="rall"><span>View all ratios</span>${ic('alt-arrow-right')}</button>`;

  const short3 = (id) => gCard(`${gHead(STM[id].t)}${stmTable(STM[id].short, B, P, money)}${gBtn('View full statement', 'noop', { 'data-dact': 'stm', 'data-id': id, 'aria-label': `View full ${STM[id].t.toLowerCase()}` })}`, 'bizd-stmc');
  return `<div class="bizd-itrtop">${top}${itBand()}${due}</div>
    ${sec('bizd-prof-t', 'Profit overview', `<div class="bizd-g2 bizd-g2--exp">${spent}${profit}</div>`)}
    ${sec('bizd-ratios-t', 'Lender view', lender, allR)}
    ${sec('bizd-stm-t', 'Statements', `<div class="bizd-g2">${short3('pnl')}${short3('bs')}</div>`)}`;
}
/* Ratios as rows: the name, this year, last year. A row opens the ratio explained */
const ratioRows = (keys, B, P) => { const { RATIO, fmtR, short, prevOf } = ctx; const fy = ctx.S.fy;
  return `<ul class="bizd-rows ${P ? '' : 'is-one'}"><li class="is-head" aria-hidden="true"><span>Ratio</span><b>${short(fy)}</b>${P ? `<small>${short(prevOf(fy))}</small>` : ''}</li>${keys.map((k) => `<li><button type="button" data-act="ratio" data-id="${k}" aria-label="${RATIO[k].name}, ${fmtR(k, B.r[k])}${P ? `, was ${fmtR(k, P.r[k])}` : ''}. What it means"><span>${RATIO[k].name}</span><b>${fmtR(k, B.r[k])}</b>${P ? `<small>${fmtR(k, P.r[k])}</small>` : ''}${ic('alt-arrow-right', 16)}</button></li>`).join('')}</ul>`; };
function ratiosSheet() {
  const S = ctx.S; const p = ctx.prevOf(S.fy); const B = ctx.book(S.fy); const P = p ? ctx.book(p) : null; const by = Object.fromEntries(ctx.RGROUPS.map((g) => [g.id, g]));
  return `<div class="sheet__head"><h2 class="sheet__title">All ratios</h2><p>${ctx.full(S.fy)}</p></div>${['liq', 'profit', 'hold'].map((id) => `<section class="dsk-card bizd-rset"><h3>${by[id].title}</h3>${ratioRows(by[id].keys, B, P)}${id === 'profit' ? mitraRow('How can I improve my margins?') : ''}</section>`).join('')}`;
}
/* The statements. short: what's on the page, three lines that add up. rows: every line, for the panel.
   A row: sign, name, how it is worked out, kind (tot = a total), whether growth is good news (null = say nothing) */
const cost = (b) => b.rev - b.pat; const owed = (b) => b.ta - b.nw;
const STM = {
  pnl: { t: 'Profit and loss', sub: (fy) => ctx.full(fy),
    short: [['', 'Revenue', (b) => b.rev, 'tot', true], ['−', 'Total expenses and tax', cost, '', false], ['=', 'Net profit', (b) => b.pat, 'tot', true]],
    rows: [['', 'Revenue', (b) => b.rev, 'tot', true], ['−', 'Materials', (b) => b.mat], ['−', 'Manufacturing expenses', (b) => b.mfg], ['−', 'Salaries and wages', (b) => b.emp], ['−', 'Admin and selling expenses', (b) => b.adm],
      ['=', 'Operating profit (EBITDA)', (b) => b.ebitda, 'tot', true], ['−', 'Depreciation', (b) => b.dep], ['−', 'Loan interest', (b) => b.int], ['=', 'Profit before tax', (b) => b.pbt, 'tot', true], ['−', 'Income tax', (b) => b.tax], ['=', 'Net profit', (b) => b.pat, 'tot', true]] },
  bs: { t: 'Balance sheet', sub: (fy) => `On 31 March ${+fy.slice(0, 4) + 1}`,
    short: [['', 'Total assets', (b) => b.ta, 'tot', true], ['−', 'Total liabilities', owed, '', false], ['=', 'Net worth', (b) => b.nw, 'tot', true]],
    rows: [['', 'Total assets', (b) => b.ta, 'tot', true], ['', 'Fixed assets', (b) => b.fa], ['', 'Receivables', (b) => b.debtors], ['', 'Inventory', (b) => b.stock], ['', 'Other current assets', (b) => b.oca], ['', 'Cash', (b) => b.cash],
      ['−', 'Total liabilities', owed, 'tot', false], ['', 'Short-term loans', (b) => b.stb], ['', 'Long-term loans', (b) => b.ltb], ['', 'Payables', (b) => b.cred], ['', 'Other current liabilities', (b) => b.ocl], ['=', 'Net worth', (b) => b.nw, 'tot', true]] },
};
const SIGN = { '−': 'minus ', '=': 'equals ' };
function stmTable(rows, B, P, fmt, unit = '') {
  const fy = ctx.S.fy; const chg = (f, good) => { const d = ctx.pct(f(B), f(P)); if (good === undefined) { const v = Math.abs(d).toFixed(1).replace(/\.0$/, ''); return `<span class="bizd-stm__d">${v === '0' ? 'Same' : `${d < 0 ? '−' : '+'}${v}%`}</span>`; } return gVs(d, ctx.short(ctx.prevOf(fy)), { bare: true, good: good === d >= 0 }); };
  return `<table class="bizd-stm"><thead><tr><th scope="col">${unit || '<span class="sr-only">Line</span>'}</th><th scope="col">${ctx.short(fy)}</th>${P ? `<th scope="col">${ctx.short(ctx.prevOf(fy))}</th><th scope="col">Change</th>` : ''}</tr></thead>
    <tbody>${rows.map(([op, l, f, kind = '', good]) => `<tr class="${kind ? `is-${kind}` : ''}"><th scope="row"><span class="bizd-stm__op" ${op ? '' : 'hidden'}><span class="sr-only">${SIGN[op] || ''}</span><span aria-hidden="true">${op}</span></span>${l}</th><td>${fmt(f(B))}</td>${P ? `<td>${fmt(f(P))}</td><td>${chg(f, good)}</td>` : ''}</tr>`).join('')}</tbody></table>`;
}
function stmSheet(id) {
  const S = ctx.S; const s = STM[id]; const p = ctx.prevOf(S.fy);
  return `<div class="sheet__head"><h2 class="sheet__title">${s.t}</h2><p>${s.sub(S.fy)}</p></div>
    <section class="dsk-card bizd-stmf">${stmTable(s.rows, ctx.book(S.fy), p ? ctx.book(p) : null, (v) => v.toFixed(1), 'In ₹ Lakh')}</section>
    ${ctx.btn('Download PDF', 'dl', { variant: 'secondary', iconLeft: 'download-minimalistic', attrs: { 'data-id': id } })}`;
}
// ITR's dates: when we last read that year's return. Each year's filing date is in the year menu.
const itMeta = (B) => { const S = ctx.S; return `${S.idue ? '' : ic('check-circle', 16)}Updated ${S.iup.has(S.fy) ? 'today' : B.filed}`; };
const itBand = () => (!ctx.S.idue ? '' : lateBand(ctx.S.idue, lateSay(ctx.S.idue, 'itr', 'ITR', `Add your FY 2025-26 ${ctx.S.idue === 'over' ? 'return' : 'ITR'}`, 'to bring your financials up to date'), 'Add return', 'add-open'));

function itrPage() {
  const S = ctx.S; const B = ctx.book(S.fy); const P = ctx.prevOf(S.fy) ? ctx.book(ctx.prevOf(S.fy)) : null;
  if (!S.has) {
    return `${head('Income tax returns', 'Not added yet')}
      <div class="dsk-row bizd-emptyrow"><div class="dsk-state bizd-empty"><span class="dsk-state__art bizd-empty__art" aria-hidden="true">${ic('document-add', 28)}</span><h2 class="dsk-state__t">Add your income tax return</h2><p class="dsk-state__s">We read your ITR to show your profit, balance sheet and the ratios lenders check. It takes about a minute.</p>${ctx.btn('Add your ITR', 'add-open', { iconLeft: 'upload' })}</div>
        <section class="dsk-card bizd-card bizd-whycard" aria-labelledby="bizd-why-t"><header class="bizd-card__head"><div class="bizd-card__ts"><h2 class="bizd-card__t" id="bizd-why-t">Why add it</h2></div></header>
          <ul class="bizd-why">${[['chart-2', 'See profit, not just sales', 'Your GST shows sales. Your ITR shows what you keep.'], ['banknote', 'Get loan offers that fit', 'Lenders use your ITR to set how much they lend.'], ['round-graph', 'A truer BMR', 'Your rank reads your ITR with your GST and bank records.']].map(([i, t, s]) => `<li><span class="bizd-why__i">${ic(i, 18)}</span><span><b>${t}</b><small>${s}</small></span></li>`).join('')}</ul></section></div>`;
  }
  return `${head('Income tax returns', L() ? '' : itMeta(B), `${chipPick('year', 'Financial year', ctx.full(S.fy))}${S.idue ? '' : ctx.btn('Update ITR', 'add-open', { size: 'sm', variant: 'secondary', iconLeft: 'upload' })}${dlMenu()}`, tabs('Income tax returns', ITR_TABS, S.tab)).replace('class="dsk-head bizd-head"', 'class="dsk-head bizd-head is-pinned"')}${offlineBand()}${S.ui === 'error' ? stateErr('your income tax return') : itrX(B, P)}`;
}

/* ---------------- Bank statement analysis ---------------- */
const bankTabs = (id) => { const [t, parts] = ctx.BTAB[id](ctx.bankView());
  return `<div class="sheet__head"><h2 class="sheet__title">${t}</h2><p>${ctx.ACCTS[ctx.S.acct].chip} · ${ctx.perSay()}</p></div>
    ${parts.map(([h, cols, list, foot]) => gPanel(h, gTable(['', ...cols], [...list, ...(foot ? [[...foot, true]] : [])]))).join('')}
    ${gDl(id)}`; };
function bankX() {
  const { lakh, money, sum } = ctx; const S = ctx.S; const V = ctx.bankView(); const left = V.In - V.Out; const p = ctx.PERIODS[S.per]; const n = V.months.length;
  const pick = Math.min(S.pick.bank, n - 1); const many = n > 6 ? 'is-many' : '';
  const [hiAt, hi] = ctx.peak(V.hi, n); const [loAt, lo] = ctx.peak(V.lo, n, Math.min);
  const right = `${!S.blink.length ? ctx.btn('Add account', 'bank-link', { size: 'sm', variant: 'ghost', iconLeft: 'add' }) : ''}${chipPick('acct', 'Account', V.a.chip)}${perPick('per', 'bank', ctx.perChip(), S.per === 7 ? 4 : 0, S.per === 7 ? 12 : 0)}${dlMenu('bank')}`;
  const late = ctx.bobDue() && ['all', 'bob'].includes(S.acct);
  const more = (id) => gBtn('View monthly breakdown', 'bank-tab', { 'data-id': id });
  // the card says what went wrong when something did: its title is the news, not the record's name
  const chq = card(`${cardHead(V.bounced ? 'Cheques bounced' : 'Cheques issued', '', gLink('View breakdown', 'bank-tab', 'data-id="bchq"'))}
        <div class="biz-kv bizd-big"><span class="biz-kv__row"><b class="${V.bounced ? 'is-watch' : ''}">${V.bounced || V.got}</b><span class="biz-of">${V.bounced ? `of ${V.got} you issued` : 'None bounced'}</span></span></div>
        <span class="biz-split" aria-hidden="true"><i class="is-bad" style="--w:${((V.bounced / V.got) * 100).toFixed(1)}%"></i><i class="is-c" style="--w:${(((V.got - V.bounced) / V.got) * 100).toFixed(1)}%"></i></span>
        ${ctx.rows([...(V.bounced ? [['<i class="biz-dot biz-dot--bad"></i>Insufficient funds', V.bounced], ['<i class="biz-dot biz-dot--off"></i>Technical issue', 'None']] : []), ['<i class="biz-dot biz-dot--ok"></i>Cleared', V.got - V.bounced]])}
        ${mitraRow(V.bounced ? 'Why did my cheques bounce?' : 'How can I avoid bounces?')}`, 'bizd-chq', 'id="bank-chq"');
  const chart = card(`${cardHead('Monthly cash flow', V.long, gLink('View breakdown', 'bank-tab', 'data-id="bmoney"'))}
      ${ctx.areaChart('bankd', V.months, V.inn, V.out, pick, ['Money credited', 'Money debited'], { tip: true, inset: 40, w: 750, h: 244 })}
      ${vzKey(['is-a', 'Money credited'], ['is-b', 'Money debited'])}`, 'bizd-chartcard');
  // high or low against the same months last year, as on ITR; debits are amber when they grew faster than credits
  const vs = (k, good = V.vs?.[k] >= 0) => (V.vs && !L() ? gVs(V.vs[k], 'last year', { good, bare: k !== 'inn' }) : '');
  // beside Money credited: what the money debited was for
  const spent = `<section class="dsk-cmr bizd-side" aria-labelledby="bizd-went-t">
      <header class="dsk-cmr__head"><h2 class="dsk-cmr__title" id="bizd-went-t">Expenses</h2></header>
      <div class="bizd-side__body">${L() ? `${sk('100%', 8)}${sk('100%', 140)}` : `
        ${ctx.wentCard(V)}`}
      </div>
      ${mitraRow('How can I reduce my costs?')}
    </section>`;
  const axS = (v) => (v < 0.1 ? ctx.lakhS(v) : axisL(v)); const tb = ticks(Math.max(...V.hi), axS); const tc = ticks(Math.max(...V.dep, ...V.wd), axS);
  const when = (i) => ` <span class="biz-of">in ${ctx.FULLM[V.months[i]]}</span>`;
  const balance = gCard(`${gHead('Bank balance')}
      <div class="bizd-g__kvs" style="--n:2">${gKv('Highest balance', ctx.lakhS(hi), when(hiAt), 'is-lg')}${gKv('Lowest balance', ctx.lakhS(lo), when(loAt), 'is-lg')}</div>
      ${colChart(`bizd-cc--trade ${many}`, V.months, V.months.map((_, i) => [[V.hi[i], 'is-a'], [V.bal[i], 'is-l'], [V.lo[i], 'is-b']]), tb.top, tb.labels, (i) => tipHtml(V.months[i], [['is-a', 'Highest', ctx.lakhS(V.hi[i])], ['is-l', 'Average', ctx.lakhS(V.bal[i])], ['is-b', 'Lowest', ctx.lakhS(V.lo[i])]]))}
      ${vzKey(['is-a', 'Highest'], ['is-l', 'Average'], ['is-b', 'Lowest'])}
      ${more('bbal')}`);
  const cash = gCard(`${gHead('Cash transactions')}
      <div class="bizd-g__kvs" style="--n:2">${gKv('Deposited', ctx.lakhS(sum(V.dep)), '', 'is-lg')}${gKv('Withdrawn', ctx.lakhS(sum(V.wd)), '', 'is-lg')}</div>
      ${colChart(`bizd-cc--trade ${many}`, V.months, V.months.map((_, i) => [[V.dep[i], 'is-a'], [V.wd[i], 'is-b']]), tc.top, tc.labels, (i) => tipHtml(V.months[i], [['is-a', 'Deposited', ctx.lakhS(V.dep[i])], ['is-b', 'Withdrawn', ctx.lakhS(V.wd[i])]]))}
      ${vzKey(['is-a', 'Deposited'], ['is-b', 'Withdrawn'])}
      ${more('cash')}`);
  const band = !late || L() ? '' : lateBand(S.bdue, S.bdue === 'over' ? lateSay('over', 'bank', 'Bank of Baroda', 'Add your November 2026 statement', 'to bring your cash flow up to date') : lateSay(S.bdue, 'bank', '', 'Add your November 2026 Bank of Baroda statement', 'to bring your cash flow up to date'), 'Add statement', 'bank-update');
  const meta = L() ? '' : late ? (S.acct === 'bob' ? `Updated ${ctx.READ_ON.bob}` : `Updated ${ctx.READ_ON.bank}`) : `${ic('check-circle', 16)}${S.acct === 'all' ? 'All accounts up to date' : 'Up to date'} · Updated ${S.bin || S.acct === 'hdfc' ? 'today' : ctx.READ_ON.bank}`;
  return `${head('Bank statement analysis', meta, right)}${S.ui === 'error' ? stateErr('your bank statements') : `
    <div class="dsk-row">${hero({ id: 'bizd-bank-t', label: 'Money credited', fig: money(V.In), figX: vs('inn'), read: ctx.bankRead(V),
      facts: [['card', 'Money debited', `${money(V.Out)}${vs('out', V.vs?.out <= V.vs?.inn)}`], ['hand-money', 'Net cash flow', `${left >= 0 ? '+' : '−'}${lakh(Math.abs(left))}${vs('net')}`], ['wallet-money', 'Average balance', `${lakh(V.avg)}${vs('avg')}`]], ask: 'Why is my balance down?' })}${spent}</div>${band}
    ${L() ? sec('bizd-io-t', 'Transactions', skCard()) : `${sec('bizd-io-t', 'Transactions', `<div class="bizd-io">${chart}${chq}</div>`)}
    ${sec('bizd-bc-t', 'Balance and cash', `<div class="bizd-g2">${balance}${cash}</div>`)}`}`}`;
}
function bankPage() {
  return bankX();
}

function gvbCard() {
  const { crore, lakh } = ctx; const G = ctx.GVB; const gap = G.b - G.g;
  return card(`<div class="bizd-gvb">
      <div class="bizd-gvb__l">${cardHead('GST sales vs money in', `${G.span}, all accounts`, ctx.ui.iconButton({ name: 'alt-arrow-right', size: 'sm', label: 'Open Bank statements', attrs: { 'data-act': 'open-gvb' } }))}
        <div class="bizd-ledg">${ctx.kv('GST sales', crore(G.g))}${ctx.kv('Bank deposits', crore(G.b))}</div></div>
      <div class="bizd-gvb__r">
        <div class="biz-gvb" role="img" aria-label="Bank deposits ${crore(G.b)}: GST sales ${crore(G.g)} and a ${lakh(gap)} difference">
          <p class="biz-gvb__k"><span class="is-a">GST sales</span><span class="is-gap">Difference</span></p>
          <span class="biz-gvb__bar"><i class="is-a" style="--w:${((G.g / G.b) * 100).toFixed(1)}%"></i><i class="is-gap"></i></span>
          <span class="biz-gvb__br"><span>Bank deposits</span></span></div>
        ${ctx.look('wallet-2', `${lakh(gap)} more came into the bank than GST shows you sold. Lenders ask about gaps like this.`, 'look-gap', 'Add a reason')}
      </div></div>`, 'bizd-gvbcard');
}
function analyticsPage() {
  const { crore, lakh, sum, full, YEARS, NOW, BANK } = ctx; const G = ctx.G; const S = ctx.S;
  const V = { inn: ctx.bankSum(BANK.inn).slice(3), out: ctx.bankSum(BANK.out).slice(3), m: BANK.months.slice(3) };
  const open = (label, act) => ctx.ui.iconButton({ name: 'alt-arrow-right', size: 'sm', label: `Open ${label}`, attrs: { 'data-act': act } });
  const gst = card(`${cardHead('GST returns', full(YEARS[0]), open('GST returns', 'open-gst'))}
      <div class="biz-figs" data-figs="ag">${ctx.legend('', 'Sales', crore(G.GT.sales))}${ctx.legend('', 'Purchases', crore(G.GT.buys))}</div>
      ${ctx.areaChart('ag', ctx.FYM, G.GFY.sales, G.GFY.buys, S.pick.ag, ['Sales', 'Purchases'], { tip: true, inset: 24, w: 560, h: 200 })}
      ${vzKey(['is-a', 'Sales'], ['is-b', 'Purchases'])}
      ${ctx.insight('Your top 5 buyers bring in 54% of sales. Most of what you buy comes from Gujarat.', 'sales')}
      ${G.LATE_N ? ctx.look('alarm', `${G.LATE_N} returns filed late this year`, 'look-late') : ''}`, 'bizd-an');
  const bank = card(`${cardHead('Bank statements', `Sep to Nov 2026${ctx.bobDue() ? ' · <span class="bizd-pop__due">November is missing Bank of Baroda</span>' : ''}`, open('Bank statements', 'open-bank'))}
      <div class="biz-figs">${ctx.legend('', 'Money credited', crore(sum(V.inn)))}${ctx.legend('', 'Money debited', crore(sum(V.out)))}</div>
      ${ctx.areaChart('ab', V.m, V.inn, V.out, S.pick.ab, ['Money credited', 'Money debited'], { tip: true, inset: 40, w: 560, h: 200 })}
      ${vzKey(['is-a', 'Money credited'], ['is-b', 'Money debited'])}
      ${ctx.insight(`${lakh(sum(V.inn) - sum(V.out))} more came in than went out.`, 'bank3')}
      ${ctx.look('wallet-2', '2 of your cheques bounced in November', 'look-cheques')}`, 'bizd-an');
  const kept = (NOW.pat / NOW.rev) * 100;
  const itr = card(`${cardHead('Income tax returns', full(YEARS[0]), open('Income tax returns', 'open-itr'))}
      <div class="biz-figs">${ctx.legend('', 'Revenue', crore(NOW.rev))}${ctx.legend('', 'Profit after tax', lakh(NOW.pat))}</div>
      <div class="biz-pat" role="img" aria-label="Profit after tax is ${Math.round(kept)}% of revenue" style="--w:${Math.max(4, kept).toFixed(1)}%"><span class="biz-pat__track"><i></i></span><p class="biz-pat__k"><span>Revenue</span><span>Profit after tax</span></p></div>
      ${ctx.insight(`You kept ₹${kept.toFixed(2)} in profit after tax for every ₹100 of revenue.`, 'itr0')}`, 'bizd-an');
  return `<nav class="dsk-crumbs bizd-crumbs" aria-label="Breadcrumb"><button type="button" data-act="bmr">BMR insights</button>${ic('alt-arrow-right')}<span aria-current="page">Analytics Insights</span></nav>
    ${head('Analytics Insights', 'Your GST, bank and income tax records side by side · Updated 10 Dec 2026')}
    <div class="dsk-grid2 bizd-angrid">${gst}${bank}${itr}${gvbCard()}</div>`;
}

/* ---------------- States ---------------- */
const stateErr = (what) => `<div class="dsk-state"><span class="dsk-state__art bizd-err" aria-hidden="true">${ic('danger-circle', 28)}</span><h2 class="dsk-state__t">Couldn’t load ${what}</h2><p class="dsk-state__s">Check your connection and try again. Your records are safe.</p>${ctx.btn('Try again', 'retry', { variant: 'secondary' })}</div>`;
const offlineBand = () => (ctx.S.ui === 'offline' ? `<div class="bizd-band bizd-band--quiet" role="status">${ic('wi-fi-off', 20)}<p>You’re offline. Showing your return as it was at 9:41 am. We’ll refresh when you’re back online.</p></div>` : '');

/* ---------------- Page ---------------- */
const POPSHEETS = new Set(['gstin', 'gfy', 'year', 'acct', 'per', 'series', 'dl', ...(['metrics'])]);
function screen() {
  const S = ctx.S;
  if (S.gtoast && (S.route !== 'gst' || S.sheet)) dueSeen(); // it has done its job: opened, or left behind
  if (POPSHEETS.has(S.sheet)) { S.dpop = S.sheet; S.sheet = null; }
  if (S.route === 'swot') { S.route = 'bmr'; S.swotAll = true; } // Where you stand is a section on BMR insights
  const PAGE = { gst: gstPage, itr: itrPage, bank: bankPage, analytics: analyticsPage };
  return `<section class="screen dsk biz bizd ${S.dskNav ? 'is-collapsed' : ''} ${S.route === 'gst' ? 'is-gstx' : S.route === 'itr' && S.has ? 'is-gstx is-itrx' : S.route === 'bank' ? 'is-gstx is-bankx' : S.route === 'bmr' ? 'is-gstx is-bmrx' : ''}">
    ${sidebar()}
    <div class="dsk-main body">
      ${topbar()}
      <div class="dsk-page bizd-page">${(PAGE[S.route] || bmrPage)()}</div>
    </div>
    ${palette()}
  </section>`;
}

const SWOT_SHEET = () => `<div class="sheet__head"><h2 class="sheet__title">Where you stand</h2><p>From your tax, bank and credit records</p></div>
  ${ctx.SWOT.map(([t, icn, tone, pts], k) => `<section class="bizd-swotd" id="swot-${k}" aria-labelledby="swot-${k}-t"><h3 class="bizd-quad__h is-${SW_TONE[tone]}" id="swot-${k}-t">${ic(`${icn}-bold`, 20)}${t}</h3><ol class="biz-swot__l">${pts.map((x) => `<li>${x}</li>`).join('')}</ol></section>`).join('')}`;
const QWORDS = { Q1: 'April to June', Q2: 'July to September', Q3: 'October to December', Q4: 'January to March' };
const SHARE_N = { buyers: 43, suppliers: 19 };
const shareRow = (name, p, amt, w, fmt = ctx.money) => `<li><span>${name}</span><small>${p}%</small><b>${fmt(amt)}</b>${w ? `<i style="--w:${w.toFixed(1)}%" aria-hidden="true"></i>` : ''}</li>`;
const shareCard = (t, sum, rows, tone) => `<section class="dsk-card bizd-share is-${tone}"><h3>${t} <span>${sum}</span></h3><ul class="bizd-slist">${rows}</ul></section>`;
// Trade by state (was Where you trade): sales by state, then purchases by state, as OPL's own page splits them; the leftover states always last
function tradeSheet() {
  const T = ctx.TRADE(); const card = (t, c, tone) => { const rows = T.map((r) => [r[0], r[c]]); const total = rows.reduce((m, r) => m + r[1], 0); const max = Math.max(...rows.map((r) => r[1]));
    rows.sort((a, b) => (a[0] === 'Others') - (b[0] === 'Others') || b[1] - a[1]);
    return shareCard(t, ctx.money(total), rows.map(([n, v]) => shareRow(n === 'Others' ? 'Other states' : n, Math.round((v / total) * 100), v, (v / max) * 100)).join(''), tone); };
  return `<div class="sheet__head"><h2 class="sheet__title">Trade by state</h2><p>${ctx.gfyLabel()} · ${ctx.gstinLabel()}</p></div>${card('Sales', 1, 'a')}${card('Purchases', 2, 'b')}`;
}
function shareSheet(who) {
  const list = who === 'buyers' ? ctx.BUYERS : ctx.SUPPLIERS; const of = who === 'buyers' ? 'sales' : 'purchases'; const total = who === 'buyers' ? ctx.G.GT.sales : ctx.G.GT.buys;
  const add = (l) => l.reduce((m, r) => m + r[1], 0); const top = list.slice(0, 5); const n = SHARE_N[who] - list.length;
  const tone = who === 'buyers' ? 'a' : 'b'; const li = ([name, p], bar) => shareRow(name, p, total * p / 100, bar ? (p / top[0][1]) * 100 : 0);
  return `<div class="sheet__head"><h2 class="sheet__title">Your ${who}</h2><p>${ctx.gfyLabel()} · ${ctx.gstinLabel()}</p></div>
    ${shareCard(`Top 5 ${who}`, `${add(top)}% of ${of}`, top.map((r) => li(r, true)).join(''), tone)}
    ${shareCard(`${SHARE_N[who] - 5} others`, `${100 - add(top)}% of ${of}`, [...list.slice(5), [`${n} more, under 3% each`, 100 - add(list)]].map((r) => li(r)).join(''), tone)}`;
}
// The credit report: the three things lenders read first, each in the page's own grey box
const reportSheet = () => { const C = ctx.REPORT; return `<div class="sheet__head"><h2 class="sheet__title">Credit report</h2><p>Credit bureau report from ${C.on}</p></div>
  ${[['Payment history', 'Excellent', `${C.onTime}% paid on time`, 'ok', 'You paid all 24 EMIs on time in the last 2 years.'],
    ['Credit age', 'Good', `${C.years} years`, 'ok', 'How long you’ve been using credit. A longer record gives lenders more to go on.'],
    ['Enquiries', 'Needs a look', `${C.enquiries} in the last 2 years`, 'watch', 'A lender checks your report each time you apply. Too many checks can look like you’re short of cash, so apply only where you mean to borrow.'],
  ].map(([t, word, fig, tone, say], k) => `<section class="bizd-swx" aria-labelledby="bizd-rp-${k}"><h3 class="bizd-g__t" id="bizd-rp-${k}">${t}</h3><p class="bizd-recx__s">${word}</p><div class="bizd-pair__i"><p class="bizd-pair__h is-${tone}">${fig}</p><p>${say}</p></div></section>`).join('')}`; };
let shownSheet = null; const isTask = (id) => id === 'gadd' || (['add', 'bup'].includes(id)); // a short task: a dialog, not a drawer
function overlay(id) {
  const t = document.createElement('template'); t.innerHTML = id === 'swot' ? SWOT_SHEET() : id === 'report' ? reportSheet() : SHARE_N[id] ? shareSheet(id) : id === 'trade' ? tradeSheet() : id === 'rall' ? ratiosSheet() : STM[id] ? stmSheet(id) : LEDN[id] ? ledSheet(id) : id === 'pay' ? paySheet() : id === 'uncl' ? unclSheet() : ctx.BTAB[id] ? bankTabs(id) : ctx.SHEETS[id]();
  const f = t.content; f.querySelector('.sheet__grab')?.remove(); f.querySelectorAll('.biz-x').forEach((x) => x.remove());
  const h = f.querySelector('.sheet__title'); let hd = '';
  if (h) { const box = h.closest('.sheet__head') || h; h.id = 'dsk-modal-t'; h.classList.add('dsk-modal__title'); hd = `<div class="dsk-modal__titles">${[...box.children].map((n) => n.outerHTML).join('')}</div>`; box.remove(); }
  // AI is subtle on desktop: the sheet's tinted ask row becomes Finance Hub's quiet AI row
  f.querySelectorAll('.lov-ask').forEach((n) => { const x = document.createElement('template'); x.innerHTML = mitraRow(n.textContent.trim()); n.replaceWith(x.content); });
  const ft = f.querySelector('.bizd-foot'); ft?.remove(); // a short task's one button, under its content
  const sky = f.querySelector('.bizd-scene'); sky?.remove();
  // the panel's question for AI Mitra: right under what it's about, and kept in view when the panel is long
  const q = id === 'ratio' ? f.querySelector('.dsk-ask')?.dataset.ask : id === 'uncl' && ctx.G.OPEN ? 'How can I claim my tax credit?' : ctx.PANEL_ASK[id]; if (q) f.querySelector('.dsk-ask')?.remove();
  const body = [...f.childNodes].map((n) => n.outerHTML ?? n.textContent).join('').trim();
  const still = shownSheet === id ? 'is-still' : '';
  const reading = (id === 'add' && ctx.S.add) || ctx.S.gu?.step === 'get'; // no ✕ while a return is being read
  if (isTask(id)) return `<div class="sheet-scrim dsk-scrim ${still}" data-act="scrim"><div class="sheet dsk-modal bizd-dialog" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="dsk-modal-t">${sky?.outerHTML || ''}
    <div class="dsk-modal__head">${hd}${reading ? '' : ctx.ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close' } })}</div>
    ${body ? `<div class="dsk-modal__body">${body}</div>` : ''}${ft ? `<div class="dsk-modal__foot">${ft.innerHTML}</div>` : ''}
  </div></div>`;
  return `<div class="sheet-scrim dsk-scrim dsk-scrim--drawer ${still}" data-act="scrim"><div class="sheet dsk-modal dsk-modal--drawer bizd-drawer bizd-drawer--${id}" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="dsk-modal-t">
    <div class="dsk-modal__head">${id === 'ratio' && ctx.S.rfrom ? ctx.ui.iconButton({ name: 'arrow-left', label: 'All ratios', attrs: { 'data-dact': 'stm', 'data-id': 'rall' } }) : ''}${hd}${reading ? '' : ctx.ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close' } })}</div>
    <div class="dsk-modal__body">${body}${q ? `<div class="bizd-drawer__ask">${mitraRow(q)}</div>` : ''}</div>
  </div></div>`;
}
// The month sheets travel: each render redraws them, so they start from where they last stood
let retAt = null;
function moveSheets(m) {
  const els = [...(m?.querySelectorAll('.bizd-ret') || [])]; if (!els.length) { retAt = null; return; }
  const now = new Map(els.map((el) => { const c = getComputedStyle(el); return [el.dataset.m, { transform: c.transform, opacity: c.opacity }]; }));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) els.forEach((el, i) => {
    const to = now.get(el.dataset.m); const was = retAt?.get(el.dataset.m);
    if (was && was.transform === to.transform && was.opacity === to.opacity) return;
    const from = was || { transform: `translateY(48px) ${to.transform}`, opacity: 0 };
    el.animate([from, to], { duration: 480, delay: was ? 0 : (retAt ? 0 : 120 + i * 60), easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' });
  });
  retAt = now;
}
let modalFor = null; let popByKey = false; // a popover opened from the keyboard takes focus; one opened by mouse doesn't
function after(fresh) {
  if (fresh && ctx.S.route === 'itr' && ctx.S.tab !== 'overview') bmrJump(ctx.S.tab, false); // a link or a new year lands on the part you were in
  if (fresh && ctx.S.route === 'bmr' && (ctx.S.swotAll || ctx.S.swJump)) ctx.app.querySelector('#bizd-sw-t')?.closest('section').scrollIntoView({ block: 'start' }); // a link to SWOT lands on it, open
  const m = ctx.app.querySelector('.dsk-modal');
  if (!m) modalFor = null; else if (modalFor !== ctx.S.sheet) { modalFor = ctx.S.sheet; (m.querySelector('[data-gufocus]') || m).focus({ preventScroll: true }); }
  shownSheet = ctx.S.sheet || null; moveSheets(m);
  // Where you stand opened from one row: the drawer starts at that quadrant
  if (m && ctx.S.sheet === 'swot' && ctx.S.swotAt != null) { m.querySelector(`#swot-${ctx.S.swotAt}`)?.scrollIntoView({ block: 'start' }); ctx.S.swotAt = null; }
  if (ctx.S.dpop && popByKey) (ctx.app.querySelector('.dsk-pop button[aria-selected="true"]') || ctx.app.querySelector('.dsk-pop button'))?.focus({ preventScroll: true });
  popByKey = false;
}

/* ---------------- Desktop-only controls ---------------- */
function onClick(e) {
  const S = ctx.S;
  // a pick closes its popover first; the pick itself is app.js's (pick-gstin, pick-year …)
  if (S.dpop && e.target.closest('[data-act^="pick-"], [data-act="dl"], .dsk-pop [data-act]')) S.dpop = null;
  const tab = e.target.closest('[data-tab]');
  if (tab) {
    const id = tab.dataset.tab;
    if (S.route === 'gst' && S.gtab !== id) { S.gtab = id; S.pick.q = null; S.pick.mk = null; S.pick.ms = null; S.dpop = null; ctx.render(false); }
    else if (S.route === 'itr') bmrJump(id);
    else if (S.route === 'itr' && S.tab !== id) { S.tab = id; S.dpop = null; ctx.render(false); }
    else if (S.route === 'bmr') bmrJump(id);
    return;
  }
  const el = e.target.closest('[data-dact]');
  if (!el) { if (S.dpop && !e.target.closest('.dsk-pop')) { S.dpop = null; ctx.render(false); } return; }
  const act = el.dataset.dact;
  if (act === 'pal-open') palOpen();
  else if (act === 'pal-close') { if (e.target === el) palClose(); }
  else if (act === 'pal-go') palGo(+el.dataset.id);
  else if (act === 'due-x') { dueSeen(); ctx.render(false); ctx.app.querySelector('[data-dact="pop"][data-id="gfy"]')?.focus({ preventScroll: true }); }
  else if (act === 'nav-toggle') { S.dskNav = !S.dskNav; ctx.render(false); }
  else if (act === 'pop') { const id = el.dataset.id; popByKey = e.detail === 0; S.dpop = S.dpop === id ? null : id; ctx.render(false); }
  else if (act === 'metric') {
    const k = el.dataset.id; const on = S.metrics.includes(k); if (on && S.metrics.length === 1) return;
    S.metrics = Object.keys(ctx.METRICS).filter((x) => (x === k ? !on : S.metrics.includes(x)));
    popStill = true; ctx.render(false); popStill = false; ctx.app.querySelector(`[data-dact="metric"][data-id="${k}"]`)?.focus({ preventScroll: true });
  }
  else if (act === 'unclnow') { ctx.S.gfy = ctx.GYS[0]; ctx.S.gper = 'fy'; ctx.S.pick.q = null; ctx.S.pick.gm = null; ctx.render(false); const m = ctx.app.querySelector('.bizd-drawer--uncl'); m?.querySelector('.dsk-modal__body')?.scrollTo(0, 0); m?.focus({ preventScroll: true }); } // the panel stays, now on this year
  else if (act === 'pyear') { const y = el.dataset.id; ctx.perYear(S.route, y); popStill = true; ctx.render(false); popStill = false; ctx.app.querySelector(`[data-dact="pyear"][data-id="${y}"]`)?.focus({ preventScroll: true }); }
  else if (act === 'gpick') {
    const id = el.dataset.id; const on = ctx.gIds(); const all = ctx.GSTINS.map(([st]) => st); if (id === 'all' ? S.gstin === 'all' : on.length === 1 && on[0] === id) return;
    const now = id === 'all' ? all : all.filter((st) => (st === id ? !on.includes(st) : on.includes(st))); S.gstin = now.length === all.length ? 'all' : now.join('+'); S.flash = true; S.pick.ms = null;
    popStill = true; ctx.render(false); popStill = false; ctx.app.querySelector(`[data-dact="gpick"][data-id="${id}"]`)?.focus({ preventScroll: true });
  }
  else if (act === 'stm') ctx.openSheet(el.dataset.id);
  else if (act === 'rec') REC_GO[el.dataset.id]();
  else if (act === 'swotall') swotAll();
  else if (act === 'swgo') swGo(el);
  else if (act === 'swpick') { S.swOn = el.dataset.id; ctx.render(false); ctx.app.querySelector(`.bizd-one__p[data-id="${S.swOn}"]`)?.focus({ preventScroll: true }); swIn('.bizd-one__f', 1); }
  else if (act === 'swturn') swTurn(el.dataset.id);
  else if (act === 'swot') { S.swotAt = +el.dataset.i; ctx.openSheet('swot'); }
  else if (act === 'side') {
    const to = el.dataset.to;
    if (ROW_OF[to] === to) { if (ROW_OF[S.route] === to) ctx.app.querySelector('.body')?.scrollTo({ top: 0, behavior: ctx.reduced ? 'auto' : 'smooth' }); else { if (to === 'gst') S.gnext = 'sales'; ctx.go(to); } }
    else if (to === 'loans' || to === 'subsidies') location.href = `${ctx.asset('../loan-application/')}#${to}`;
    else ctx.toast('Outside this prototype'); // Dashboard and Discovery Hub open through js/shell.js before this runs
  }
}
function onKey(e) {
  const S = ctx.S;
  if (S.dskPal) {
    const n = palResults().length;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); palClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); pal.i = (pal.i + 1) % Math.max(n, 1); palRefresh(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); pal.i = (pal.i - 1 + n) % Math.max(n, 1); palRefresh(); }
    else if (e.key === 'Enter') { e.preventDefault(); palGo(pal.i); }
    return;
  }
  if (S.dpop && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const id = S.dpop; S.dpop = null; ctx.render(false); ctx.app.querySelector(`[data-dact="pop"][data-id="${id}"]`)?.focus(); return; }
  if (S.gtoast && e.key === 'Escape' && !S.sheet && S.route === 'gst') { dueSeen(); ctx.render(false); return; }
  // bars and marks you can click are reachable by keyboard too
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('li[data-act]')) { e.preventDefault(); e.target.click(); return; }
  const m = ctx.app.querySelector('.dsk-modal'); // Tab stays inside an open drawer
  if (m && e.key === 'Tab') {
    const els = [...m.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent);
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
  // the toast is for the first visit in this tab; reloading the page counts as a first visit again, for demos
  if (performance.getEntriesByType('navigation')[0]?.type === 'reload') store.clear();
  window.addEventListener('pagehide', () => { if (ctx.S.gtoast) store.set(); });
  ctx.S.dskNav = CANVAS.w < 1280; // the sidebar folds to icons below 1280, as in Finance Hub
  ctx.app.classList.add('device--desktop');
  ctx.app.addEventListener('click', onClick, true);
  ctx.app.addEventListener('keydown', onKey, true);
  document.addEventListener('scroll', bmrSpy, { capture: true, passive: true }); // BMR insights: the tab follows the scroll
  ctx.app.addEventListener('input', (e) => { if (e.target.matches('[data-pal-input]')) { pal.q = e.target.value; pal.i = 0; palRefresh(); } });
  document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (ctx.S.dskPal) palClose(); else palOpen(); } });
  fit(); window.addEventListener('resize', fit);
  return { screen, overlay, after };
}
