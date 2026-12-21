// Know your business · desktop view (?view=desktop), 20 Dec. app.js keeps the state, books, sheets and every data-act;
// this module only draws, as Dashboard's and Finance Hub's desktop.js do, so the two views tell one story.
//
// Source: Sanchari's desktop frames (playground 7, "Intelligence hub - Desktop" 1642:30752: KYB home, BMR insights,
// Analytics, GST Sales / ITC / Compliance). Kept from them: the sidebar's own rows for each record, the sky band with the
// figure on the left and AI Mitra's read in a bubble on the right, the GSTIN and year pickers on the title's line,
// Sales / ITC / Compliance as tabs, and every card's content. Raised to our desktop calls (Finance Hub, the reference hub,
// and the desktop Dashboard):
//   - Row 1 is Finance Hub's composition: the sky hero (2 of 3 columns) with its supporting figures as facts in the white
//     glass and one quiet AI Mitra question, beside one card (1 of 3). Then small section titles and cards in rows.
//   - KYB home, BMR insights and Analytics drew the same four records three times. On desktop they are one page, BMR
//     insights: the rank and its read, then one card per record with its figure and what it does to the rank. Charts
//     live on the records' own pages (older owners, low load: one answer first, two charts at most). Analytics' one card
//     no other page had, GST sales vs money in, moved to Bank. Mobile keeps all three screens.
//   - The sidebar takes the place of the back links; pickers are popovers, not sheets; the longer sheets open as Finance
//     Hub's side drawer with the same content and actions.
//   - Figures are our books (Ratan Fabrics, ITR-6, FY 2025-26), the same as mobile, Dashboard and Finance Hub; the frames'
//     sample figures (₹1 Crore sales, 5 GSTINs) disagree with them.

const q = new URLSearchParams(location.search);
const CANVAS = { w: [1024, 1280, 1440].includes(+q.get('w')) ? +q.get('w') : 1440, h: 900, full: q.get('h') === 'full' };
let ctx;
const ic = (n, s = 16) => ctx.icon(n, s);
const esc = (t) => ctx.ui.esc(String(t));

/* ---------------- Shell (Finance Hub's) ---------------- */
// The four rows of "Know your business" are this hub's (Shreya, 20 Dec: keep the sidebar as it was, flat rows).
// Analytics Insights opens from BMR insights; Where you stand (SWOT) is a card on BMR insights with its drawer.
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
const RECENT = ['GST · Compliance', 'Mehta Garments', 'Collection days'];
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
  else if (what === 'swot') { ctx.S.scrollTo = 'bizd-swot-t'; ctx.go('bmr'); }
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
// The hero: Sanchari's sky band (figure left, AI Mitra's read in a bubble right) over Finance Hub's glass of facts and AI row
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
const secondary = (label, act, attrs = {}, o = {}) => ctx.btn(label, act, { size: 'sm', variant: 'secondary', iconRight: o.noArrow ? undefined : 'alt-arrow-right', iconLeft: o.iconLeft, attrs });
const linkBtn = (label, act, attrs = '') => `<button type="button" class="biz-link" data-act="${act}" ${attrs}>${label}${ic('alt-arrow-right', 16)}</button>`;
const skCard = (h = 180) => card(`${sk('40%', 16)}${sk('100%', h)}`, 'bizd-card--sk');
const warnBand = (icn, text, act, label) => `<div class="bizd-band" role="status">${ic(icn, 20)}<p>${text}</p>${ctx.btn(label, act, { size: 'sm', variant: 'secondary' })}</div>`;

/* Pickers: popovers on the title's line (Finance Hub's sort and filter chips), not sheets */
const POPS = {
  gstin: () => [['all', 'All GSTINs', `${ctx.GSTINS.length} registrations together`], ...ctx.GSTINS.map(([st, id, f]) => [st, st, `${id} · ${f}`])].map(([v, l, s]) => [v, l, s, v === ctx.S.gstin, 'pick-gstin']),
  gfy: () => ctx.GFYKEYS.map((y) => [y, ctx.full(y), `Apr ${y.slice(0, 4)} to Mar ${+y.slice(0, 4) + 1}`, y === ctx.S.gfy, 'pick-gfy']),
  year: () => ctx.YEARS.map((y) => [y, ctx.full(y), `Filed on ${ctx.book(y).filed}`, y === ctx.S.fy, 'pick-year']),
  acct: () => Object.entries(ctx.ACCTS).map(([id, a]) => [id, a.name, a.sub, id === ctx.S.acct, 'pick-acct']),
  per: () => Object.entries(ctx.PERIODS).map(([n, p]) => [n, p.name, p.long, +n === ctx.S.per, 'pick-per']),
  series: () => Object.entries(ctx.SERIES).map(([k, [l]]) => [k, l, '', k === ctx.S.series, 'pick-series']),
};
const POP_LABEL = { gstin: 'GSTIN', gfy: 'Financial year', year: 'Financial year', acct: 'Bank account', per: 'Period', series: 'Show in the chart' };
const pop = (id) => `<div class="dsk-pop bizd-pop" role="listbox" aria-label="${POP_LABEL[id]}">${POPS[id]().map(([v, l, s, on, act]) => `<button type="button" role="option" class="dsk-pop__opt bizd-pop__opt" data-act="${act}" data-id="${v}" aria-selected="${on}"><span class="bizd-pop__t"><span>${l}</span>${s ? `<small>${s}</small>` : ''}</span>${on ? ic('check-circle-bold') : ''}</button>`).join('')}${id === 'acct' ? `<button type="button" class="dsk-pop__opt bizd-pop__opt bizd-pop__add" data-act="soon"><span class="bizd-pop__t"><span>${ic('add-circle')}Add bank account</span></span></button>` : ''}</div>`;
const chipPick = (id, label, value) => `<div class="dsk-popwrap"><button type="button" class="chip bizd-chip" data-dact="pop" data-id="${id}" aria-haspopup="listbox" aria-expanded="${ctx.S.dpop === id}" aria-label="${label}: ${esc(value)}. Change"><span>${value}</span>${ic('alt-arrow-down')}</button>${ctx.S.dpop === id ? pop(id) : ''}</div>`;

/* Page header: title and when it was last read, the pickers on the right (Sanchari's frames), then the tabs */
const head = (title, meta, right = '', tabs = '') => `<div class="dsk-head bizd-head">
    <div class="bizd-head__row"><div class="bizd-head__t"><h1 class="dsk-head__title">${title}</h1>${meta ? `<p class="bizd-head__m">${meta}</p>` : ''}</div>${right ? `<div class="bizd-head__acts">${right}</div>` : ''}</div>
    ${tabs}
  </div>`;
const tabs = (label, items, cur) => ctx.ui.tabs({ label, selected: cur, items: items.map(([id, l, icon]) => ({ id, label: l, icon })) });

/* ---------------- BMR insights: Shreya's Figma base (1818:25646, 20 Dec), ported ----------------
   Her base: the sky hero beside the "Your BMR" card (Dashboard's), then one section per record with its findings as a row
   of cards (headline in colour, one sentence, a full-width action) and the record's update strip under the row, then the
   SWOT as the sticky-note board (Option C, 1822:25699). Ported with:
   - the hero's data made the rank's own (she: "the data inside blue can also improve"; "AI Mitra insight disappear
     kinda"): AI Mitra's read is the hero's headline, as on mobile, and its facts are the three things the rank is built on;
   - every card's content real (her Bank and ITR rows held copies of GST's), and Credit bureau added so all four show;
   - the update strip on every record, quiet when current, amber with its action when not. */
const SW_TONE = { ok: 'success', watch: 'warning', info: 'info', risk: 'risk' };
/* Data snippets in the finding cards (Shreya, 20 Dec: "Some data visualization snippet would be god-bless"). Each answers
   only its card's headline, at the card's width, with the card's figure still the number to read (dataviz skill: thin marks,
   4px data-ends, a 2px surface gap, a key for two series, a title tip on every mark; one-zero scales, no truncated axes). */
const vzMarks = (items, key) => `<div class="bizd-vz"><ul class="bizd-vz__marks" role="img" aria-label="${items.length} marks: ${key.replace(/<[^>]+>/g, '')}">${items.map(([c, t]) => `<li class="${c}" title="${t}"></li>`).join('')}</ul><p class="bizd-vz__k">${key}</p></div>`;
const vzDumbbell = (was, now, wasL, nowL, fmt) => { const hi = Math.max(was, now) * 1.06; const x = (v) => `${((v / hi) * 100).toFixed(1)}%`;
  return `<div class="bizd-vz" role="img" aria-label="${wasL} ${fmt(was)}, ${nowL} ${fmt(now)}"><div class="bizd-vz__db"><i class="bizd-vz__db-line" style="left:${x(Math.min(was, now))};right:calc(100% - ${x(Math.max(was, now))})"></i><i class="bizd-vz__db-was" style="left:${x(was)}" title="${wasL}: ${fmt(was)}"></i><i class="bizd-vz__db-now" style="left:${x(now)}" title="${nowL}: ${fmt(now)}"></i></div>
    <p class="bizd-vz__ends"><span><i class="is-was"></i>${wasL} <b>${fmt(was)}</b></span><span><i class="is-now"></i>${nowL} <b>${fmt(now)}</b></span></p></div>`; };
const vzBars = (rows, note = '') => { const hi = Math.max(...rows.map((r) => r[1]));
  return `<div class="bizd-vz"><ul class="bizd-vz__bars" role="img" aria-label="${rows.map(([l, v, , t]) => `${l} ${t}`).join(', ')}">${rows.map(([l, v, c, t]) => `<li><span class="bizd-vz__bl">${l}</span><span class="bizd-vz__bt"><i class="${c}" style="--w:${((v / hi) * 100).toFixed(1)}%" title="${l}: ${t}"></i></span><b>${t}</b></li>`).join('')}</ul>${note ? `<p class="bizd-vz__k">${note}</p>` : ''}</div>`; };
const vzPairs = (months, a, b) => { const hi = Math.max(...a, ...b);
  return `<div class="bizd-vz"><ul class="bizd-vz__pairs" role="img" aria-label="${months.map((m, i) => `${m}: in ${ctx.lakh(a[i])}, out ${ctx.lakh(b[i])}`).join('; ')}">${months.map((m, i) => `<li><span class="bizd-vz__pc"><i class="is-a" style="--h:${((a[i] / hi) * 100).toFixed(1)}%" title="${m} money in: ${ctx.lakh(a[i])}"></i><i class="is-b" style="--h:${((b[i] / hi) * 100).toFixed(1)}%" title="${m} money out: ${ctx.lakh(b[i])}"></i></span><span>${m}</span></li>`).join('')}</ul>
    <p class="bizd-vz__k"><span><i class="is-a"></i>Money in</span><span><i class="is-b"></i>Money out</span></p></div>`; };
const vzScale = (at) => `<div class="bizd-vz" role="img" aria-label="Rank ${at} on a scale of 1 to 10, where 1 is best. Ranks 1 to 3 can get loans without collateral"><ol class="bizd-vz__scale">${Array.from({ length: 10 }, (_, k) => `<li class="${k < 3 ? 'is-band' : ''} ${k + 1 === at ? 'is-you' : ''}" title="Rank ${k + 1}${k < 3 ? ', collateral-free' : ''}">${k + 1 === at ? '<b>You</b>' : ''}<span>${k + 1}</span></li>`).join('')}</ol>
    <p class="bizd-vz__k"><span><i class="is-band"></i>Collateral-free, ranks 1 to 3</span><span>1 is the best rank</span></p></div>`;
// A small line over the years (Shreya, 20 Dec: the turnover card "can be line chart"): one series as a 2px line with dots,
// a second as rings on the same points; ends labelled; the scale isn't zero-based (a line reads change, not size)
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
    { id: 'gst', title: 'GST returns', open: 'open-gst', fresh: ['Updated 10 Dec 2026'], cards: [
      [`${ctx.rupees(G.FEES)} in late fees`, 'watch', `${G.LATE_N} of ${G.FILINGS.length} GST returns were filed after the due date this year.`, ['Set a reminder', 'reminder', 'bell'],
        vzMarks(G.FILINGS.map((f) => [f.late ? 'is-late' : '', `${f.st} · ${f.period}: ${f.late ? `${f.late} days late, ${ctx.rupees(f.fee)} fee` : 'on time'}`]), `<span><i class="is-late"></i>${G.LATE_N} late</span><span><i></i>${G.FILINGS.length - G.LATE_N} on time</span>`)],
      [`Sales up ${G.GROWTH}% this year`, 'ok', 'Steady growth with no sharp jumps. Lenders read that as a business doing well.', ['Monthly sales', 'open-gst'], vzDumbbell(P.rev, N.rev, 'FY 24-25', 'FY 25-26', ctx.moneyShort)],
      [`${ctx.crore(G.GT.sales)} turnover reported`, 'ok', 'It matches your income tax return, which gives lenders a clear picture of your size.', ['Sales breakdown', 'gst-sheet', null, { 'data-id': 'trade' }],
        vzLine([...ctx.YEARS].reverse().map(ctx.short), [...ctx.YEARS].reverse().map((y) => ctx.book(y).rev), [...ctx.YEARS].reverse().map((y) => (ctx.GFYS[y] ? 418 * ctx.GFYS[y].k : null)), 'ITR turnover', 'GST sales', ctx.moneyShort)]] },
    { id: 'bank', title: 'Bank statements', open: 'open-bank', fresh: S.stale ? ['Last shared 8 months ago', 'Update', 'bank-update'] : ['Updated 12 Dec 2026'], cards: [
      ['More in than out, 6 months running', 'ok', 'More money came into your bank than went out, every month from June to November.', ['Money in and out', 'open-bank'], vzPairs(ctx.BANK.months, ctx.BANK.inn, ctx.BANK.out)],
      [`${ctx.lakh(ctx.QTR.inn - ctx.QTR.out)} left over`, 'ok', 'From September to November, across your SBI and Bank of Baroda accounts.', ['Cash by month', 'bank-cash'],
        vzBars([['In', ctx.QTR.inn, 'is-a', ctx.moneyShort(ctx.QTR.inn)], ['Out', ctx.QTR.out, 'is-b', ctx.moneyShort(ctx.QTR.out)]])]] },
    { id: 'itr', title: 'Income tax returns', open: 'open-itr', fresh: [`ITR-6 filed ${N.filed}`], cards: [
      [`Operating profit up ${ctx.pct(N.ebitda, P.ebitda).toFixed(0)}%`, 'ok', 'Running the business earned more before interest and tax than last year.', ['See your ITR', 'open-itr'], vzDumbbell(P.ebitda, N.ebitda, 'FY 24-25', 'FY 25-26', ctx.moneyShort)],
      [`₹${cover.toFixed(2)} of assets for every ₹1 you owe`, 'ok', 'The business owns well over what it owes. Lenders read this as cover.', ['Download balance sheet', 'dl', null, { 'data-id': 'bs' }],
        vzBars([['Owns', N.ta, 'is-a', ctx.moneyShort(N.ta)], ['Owes', N.cl + N.ltb, 'is-c', ctx.moneyShort(N.cl + N.ltb)]])]] },
    { id: 'cb', title: 'Credit bureau', open: 'to-loans', fresh: ['Report from 1 Dec 2026'], cards: [
      ['All EMIs paid on time', 'ok', '24 of 24 EMIs, on every loan, in the last 2 years. This holds your rank up most.', ['See your loans', 'to-loans'],
        vzMarks(Array.from({ length: 24 }, (_, k) => ['is-ok', `EMI ${k + 1} of 24: on time`]), '<span><i class="is-ok"></i>24 on time</span><span>Last 24 months</span>')],
      ['Collateral-free loans open to you', 'ok', 'A rank of 2 and a clean EMI record let lenders offer loans without collateral.', ['See loan offers', 'to-offers'], vzScale(2)]] },
  ];
};
const findCard = ([h, tone, t, [label, act, icn, attrs], viz]) => `<article class="dsk-card bizd-fc"><p class="biz-srch is-${tone}">${L() ? sk('60%', 28) : h}</p><p class="bizd-fc__t">${t}</p>${viz && !L() ? viz : ''}
    ${ctx.btn(label, act, { size: 'sm', variant: 'secondary', block: true, iconRight: icn || 'alt-arrow-right', attrs: attrs || {} })}</article>`;
const recSection = (r) => { const [ft, fAct, fGo] = r.fresh;
  return sec(`bizd-r-${r.id}`, r.title, `<div class="dsk-grid3 bizd-fcs">${r.cards.map(findCard).join('')}</div>
    <p class="bizd-strip ${fAct ? 'is-stale' : ''}">${ic(fAct ? 'danger-triangle' : 'check-circle', 16)}<span>${ft}</span>${fAct ? `<button type="button" class="bizd-strip__go" data-act="${fGo}">${fAct}</button>` : ''}</p>`,
    `<button type="button" class="btn btn--link dsk-viewall" data-act="${r.open}"><span>View all</span>${ic('alt-arrow-right')}</button>`, 'bizd-rsec'); };
// SWOT as the sticky-note board (Option C): the 2×2 with its axes, every point a short note, worded as an analyst's factor
// (20 Dec, Shreya: their old demo said "banking conduct", "concentration risk"; ours can be sharper but not name sections). No record tags on the notes
// (20 Dec, Dishika: "avoid mentioning terms like GST, BMR, etc., that redirect towards a specific segment"); a note still opens its record
const SRC_OF = { gst: ['money-bag-rupee', 'GST', 'open-gst'], bank: ['buildings', 'Bank', 'open-bank'], itr: ['bill', 'ITR', 'open-itr'], cb: ['shield-check', 'Credit bureau', 'to-loans'], bmr: ['round-graph', 'BMR', 'bmr'] };
const BOARD = [
  ['tl', 'Strengths', 'success', 'What’s working', [['Top-band business health', 'bmr'], ['Every repayment on time', 'cb'], ['Sales up 12% this year', 'itr'], ['Steady cash surplus, 6 months running', 'bank'], ['Timely tax compliance in your main unit', 'gst']]],
  ['tr', 'Weaknesses', 'warning', 'What needs fixing', [['A few late tax filings this year', 'gst'], ['Margins under pressure, profit down 11%', 'itr'], ['Slow collections, 57 days to get paid', 'itr'], ['Occasional bounced cheques', 'bank'], ['Weaker compliance in one unit', 'gst']]],
  ['bl', 'Opportunities', 'info', 'What you could gain', [['Unclaimed tax credit worth ₹1.6 Lakh', 'gst'], ['Credit balance can cut cash tax', 'gst'], ['Faster collections could free ₹11 Lakh', 'itr'], ['Room to grow exports', 'gst'], ['Collateral-free credit within reach', 'cb']]],
  ['br', 'Threats', 'risk', 'What could hurt you', [['One buyer is 21% of sales', 'gst'], ['Customer concentration risk', 'gst'], ['Heavy reliance on one supplier', 'gst'], ['Costs rising faster than sales', 'itr'], ['Bank inflows ahead of reported sales', 'bank']]],
];
const board = () => `<div class="bizd-board">
    ${BOARD.map(([pos, t, tone, q, pts]) => `<div class="bizd-zone bizd-zone--${pos}"><p class="bizd-zone__h is-${tone}"><b>${t}</b></p>
      <ul class="bizd-notes">${pts.map(([x, s]) => `<li><button type="button" class="bizd-note" data-act="${SRC_OF[s][2]}" aria-label="${x}. Open"><span>${x}</span></button></li>`).join('')}</ul></div>`).join('')}
    <span class="bizd-board__row" style="top:22px">Inside your business</span>
    <span class="bizd-board__row" style="bottom:14px">Outside your business: buyers, suppliers, market</span>
    <div class="bizd-board__hub" aria-hidden="true"><span class="s">${ic('medal-ribbon-star-bold', 18)}</span><span class="w">${ic('shield-minus-bold', 18)}</span><span class="o">${ic('lightbulb-bold', 18)}</span><span class="t">${ic('danger-triangle-bold', 18)}</span></div>
  </div>`;
function bmrPage() {
  const G = ctx.G; const on = G.FILINGS.length - G.LATE_N;
  const heroB = `<section class="dsk-hero bizd-hero bizd-mread" aria-labelledby="bizd-mread-t">
      ${skyLayer()}
      <div class="bizd-mread__top">
        <p class="bizd-mread__by"><img src="${ctx.asset('../../assets/img/ai-mitra.svg')}" width="20" height="20" alt="">AI Mitra’s read</p>
        <h2 class="bizd-mread__h" id="bizd-mread-t">${L() ? sk('360px', 36) : `You’re in good shape to borrow.<br>${G.LATE_N} GST returns filed late`}</h2>
      </div>
      <div class="dsk-hero__glass">
        <div class="dsk-hero__facts">${[['bill-list', 'GST filed on time', `${on} of ${G.FILINGS.length}`, 'is-watch'], ['calendar', 'EMIs paid on time', '24 of 24'], ['hand-money', 'Money left over', '6 of 6 months']].map(([i, l, v, c]) => `<div class="dsk-fact ${c || ''}"><span class="dsk-fact__icon">${ic(i, 24)}</span><div class="bizd-fact"><p class="dsk-fact__lbl">${l}</p><p class="dsk-fact__val">${L() ? sk('80px', 24) : v}</p></div></div>`).join('')}</div>
        <div class="bizd-askrow">${mitraRow('Why do late GST returns pull my rank down?')}</div>
      </div>
    </section>`;
  const bmrCard = `<section class="dsk-cmr dsk-dp-bmrcard bizd-bmrcard" aria-labelledby="bizd-bmr-t">
      <header class="dsk-cmr__head"><h2 class="dsk-cmr__title" id="bizd-bmr-t">Bharat MSME Rank</h2><p class="dsk-cmr__date">Updated every month</p></header>
      <div class="dsk-cmr__body">${ctx.bmrBig()}</div>
      ${mitraRow('How can I improve my BMR?')}
    </section>`;
  return `${head('Bharat MSME Rank insights', '', '', bmrTabs()).replace('class="dsk-head bizd-head"', 'class="dsk-head bizd-head is-pinned"')}
    <div class="dsk-row">${heroB}${bmrCard}</div>
    ${sec('bizd-swot-t', 'Your SWOT analysis', board(), `<p class="bizd-hint">From your tax, bank and credit records</p>`)}
    ${RECORDS().map(recSection).join('')}`; // SWOT straight under the hero (Shreya's Figma edit, 20 Dec)
}

/* BMR insights: quick links to each section (20 Dec demo call, Jinand: "you can go to that segment directly or in scrolling
   also it comes ... just like how you have done in the homepage"). The page stays one scroll; a tab glides to its section,
   and scrolling moves the selected tab. The header stays pinned under the top bar. */
const BMR_TABS = [['top', 'Overview', 'round-graph'], ['bizd-swot-t', 'SWOT analysis', 'chart-2'], ['bizd-r-gst', 'GST', 'money-bag-rupee'], ['bizd-r-bank', 'Bank', 'buildings'], ['bizd-r-itr', 'ITR', 'bill'], ['bizd-r-cb', 'Credit bureau', 'shield-check']];
const bmrTabs = () => tabs('BMR insights', BMR_TABS, ctx.S.btab || 'top');
const bmrScroller = () => ctx.app.querySelector('.dsk-main');
const pinBottom = () => { const h = ctx.app.querySelector('.bizd-head.is-pinned'); return h ? h.getBoundingClientRect().bottom : 0; };
function bmrSel(id) {
  ctx.S.btab = id;
  ctx.app.querySelectorAll('.bizd-head.is-pinned [data-tab]').forEach((t) => { const on = t.dataset.tab === id; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
}
function bmrJump(id) {
  const box = bmrScroller(); if (!box) return;
  bmrSel(id); bmrLock = performance.now() + 900; // the glide doesn't flicker the tabs on its way past
  if (id === 'top') { box.scrollTo({ top: 0, behavior: ctx.reduced ? 'auto' : 'smooth' }); return; }
  const sec = document.getElementById(id)?.closest('section'); if (!sec) return;
  const z = parseFloat(getComputedStyle(ctx.app).zoom) || 1;
  const y = box.scrollTop + (sec.getBoundingClientRect().top - pinBottom()) / z - 16;
  box.scrollTo({ top: Math.max(0, y), behavior: ctx.reduced ? 'auto' : 'smooth' });
}
let bmrLock = 0;
function bmrSpy() {
  if (ctx.S.route !== 'bmr' || performance.now() < bmrLock) return;
  const box = bmrScroller(); if (!box) return;
  const line = pinBottom() + 40; let cur = 'top';
  for (const [id] of BMR_TABS.slice(1)) { const sec = document.getElementById(id)?.closest('section'); if (sec && sec.getBoundingClientRect().top <= line) cur = id; }
  if (box.scrollTop + box.clientHeight >= box.scrollHeight - 4) cur = BMR_TABS[BMR_TABS.length - 1][0]; // the last section can't reach the line
  if (cur !== (ctx.S.btab || 'top')) bmrSel(cur);
}

/* ---------------- GST returns ---------------- */
const gstTabs = () => tabs('GST returns', [['sales', 'Sales', 'chart-square'], ['itc', 'Input tax credit', 'wallet-money'], ['comp', 'Compliance', 'shield-check']], ctx.S.gtab);
function gstHead() {
  const latest = ctx.S.gtab === 'comp';
  const right = `${chipPick('gstin', 'GSTIN', ctx.gstinLabel())}${latest ? `<span class="bizd-fytag">Latest year · ${ctx.gfyLabel()}</span>` : chipPick('gfy', 'Financial year', ctx.gfyLabel())}`;
  return head('GST returns', '', right, gstTabs());
}
/* ---------- GST returns, rebuilt to Sanchari's frames (20 Dec; Shreya: "We've data for GST Returns. I think you've skewed it")
   Sales 1706:30516, ITC 1718:30570, Compliance 1722:30604: her structure, our books. Each tab opens with her band (the
   figure left, AI Mitra's read in the bubble right) and her data strip, then her cards in her arrangement. Refined: kit
   cards and type, Secondary block actions, blue text links, tags for shares, hairline gridlines, and tooltips that show
   on hover and keyboard focus without re-drawing the page. */
const gBand = (id, label, fig, figX, read) => `<section class="dsk-hero bizd-gband" aria-labelledby="${id}">${skyLayer()}
    <div class="bizd-gband__l"><p class="dsk-hero__lbl" id="${id}">${label}</p><p class="dsk-hero__fig">${L() ? sk('220px', 40) : fig}</p>${figX && !L() ? `<p class="bizd-hero__x">${figX}</p>` : ''}</div>
    <div class="bizd-bubble bizd-gband__r">${L() ? sk('100%', 48) : `<p class="biz-insight">${read}</p>`}</div></section>`;
const gStrip = () => `<p class="bizd-strip">${ic('check-circle', 16)}<span>All returns up to date, ${ctx.gstinLabel() === 'All GSTINs' ? `${ctx.GSTINS.length} GSTINs` : ctx.gstinLabel()} · Updated 10 Dec 2026</span></p>`;
const gCard = (inner, cls = '') => `<article class="dsk-card bizd-g ${cls}">${inner}</article>`;
const gHead = (title, right = '') => `<div class="bizd-g__head"><h3 class="bizd-g__t">${title}</h3>${right}</div>`;
const gKv = (label, val, extra = '', cls = '') => `<div class="bizd-g__kv ${cls}"><p class="bizd-g__l">${label}</p><p class="bizd-g__v">${val}${extra}</p></div>`;
const gBtn = (label, act, attrs = {}) => ctx.btn(label, act, { size: 'sm', variant: 'secondary', block: true, attrs });
const gLink = (label, act, attrs = '') => `<button type="button" class="biz-link" data-act="${act}" ${attrs}>${label}${ic('alt-arrow-right', 14)}</button>`;
const pillTag = (t, tone = 'info') => `<span class="tag tag--${tone} biz-tag">${t}</span>`;
// a clean axis: 0 and two round steps above the data, in the money form the rest of the page uses
function ticks(max, fmt) { const raw = (max * 1.05) / 2; const mag = 10 ** Math.floor(Math.log10(raw)); const step = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * mag).find((v) => v >= raw); return { top: step * 2, labels: [step * 2, step, 0].map((v) => (v ? fmt(v) : '₹0')) }; }
// ₹ in Lakh below one Crore, in Crore above: the axis speaks the same money as the figures
const axisL = (v) => (v >= 100 ? `₹${+(v / 100).toFixed(1)} Cr` : `₹${+v.toFixed(1)} L`);
const tipHtml = (title, rows) => `<span class="bizd-tip" role="tooltip"><b>${title}</b>${rows.map(([dot, l, v]) => `<span>${dot ? `<i class="${dot}"></i>` : ''}${l}<b>${v}</b></span>`).join('')}</span>`;
// columns, stacked columns and grouped columns share one frame: gridlines with labels, a column per label, a tip on hover
const colChart = (cls, labels, groups, top, tickL, tipOf, sel = -1, mark = false) => `<div class="bizd-cc ${cls}"><div class="bizd-cc__grid">${tickL.map((t) => `<span><em>${t}</em></span>`).join('')}</div>
    <ul class="bizd-cc__cols" style="--n:${labels.length}">${labels.map((l, i) => { const stack = cls.includes('--q'); const hb = stack ? groups[i].reduce((m, [v]) => m + v, 0) : Math.max(...groups[i].map(([v]) => v)); const side = i >= labels.length / 2 ? 'is-left' : '';
      return `<li tabindex="0" class="${mark && i === sel ? 'is-mark' : ''} ${side}" style="--top:${Math.min(hb / top, 1).toFixed(3)}"><span class="bizd-cc__bars">${groups[i].map(([v, c]) => `<i class="${c}" style="--h:${Math.max((v / top) * 100, 0.6).toFixed(2)}%"></i>`).join('')}</span><span class="bizd-cc__x">${l}</span>${tipOf(i)}</li>`; }).join('')}</ul></div>`;

// Sales: the band; Sales overview (key metrics and sales by type, left; the monthly chart, right); buyers and suppliers;
// where you trade
function gstSales() {
  const { lakh, money, short, full, prevOf, moneyShort } = ctx; const G = ctx.G; const S = ctx.S;
  const ser = ctx.SERIES[S.series]; const vals = G.GFY[ser[1]]; const inv = S.series === 'invoices';
  const fmtV = inv ? (v) => `${Math.round(v)}` : (v) => lakh(v); const fmtT = inv ? (v) => `${Math.round(v)}` : axisL;
  const b2b = G.GT.sales - G.GT.exports; const bp = Math.round((b2b / G.GT.sales) * 1000) / 10;
  const metrics = gCard(`${gHead('Key metrics', `<button type="button" class="biz-link" data-act="gst-sheet" data-id="metrics">Edit selection</button>`)}
      <div class="bizd-g__kvs" style="--n:${S.metrics.length}">${S.metrics.map((k) => gKv(ctx.METRICS[k][0], ctx.METRICS[k][1]())).join('')}</div>`);
  const byType = gCard(`${gHead('Sales by type')}
      <span class="biz-split bizd-split" aria-hidden="true"><i class="is-a" style="--w:${bp}%"></i><i class="is-b" style="--w:${(100 - bp).toFixed(1)}%"></i></span>
      <ul class="bizd-g__rows"><li><span><i class="biz-dot biz-dot--a"></i>Business buyers (B2B)</span><b>${money(b2b)}</b>${pillTag(`${bp}%`)}</li><li><span><i class="biz-dot biz-dot--b"></i>Exports</span><b>${lakh(G.GT.exports)}</b>${pillTag(`${(100 - bp).toFixed(1)}%`, 'success')}</li></ul>`);
  const tk = ticks(Math.max(...vals), fmtT); const last = vals.length - 1;
  const monthly = gCard(`${gHead(`<span class="dsk-popwrap"><button type="button" class="bizd-g__drop" data-dact="pop" data-id="series" aria-haspopup="listbox" aria-expanded="${S.dpop === 'series'}">${ser[0]}${ic('alt-arrow-down')}</button>${S.dpop === 'series' ? pop('series') : ''}</span>`)}
      ${gKv(ser[2], inv ? G.GT.invoices.toLocaleString('en-IN') : S.series === 'sales' ? money(G.GT.sales) : lakh(G.GT[ser[1]]), S.series === 'sales' ? ctx.vsLast(G.GROWTH, short(prevOf(G.GYR))) : '', 'is-lg')}
      ${colChart('bizd-cc--month', ctx.FYM, vals.map((v) => [[v, 'is-a']]), tk.top, tk.labels, (i) => tipHtml(`${ctx.FYM[i]} ${ctx.yrOf(i)}`, [['', ser[2].replace('Annual total', 'Sales').replace('Annual ', '').replace('Invoices in the year', 'Invoices').replace(/^./, (c) => c.toUpperCase()), fmtV(vals[i])]]), last, true)}`, 'bizd-g--tall');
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
      <div class="bizd-g__trader"><p class="bizd-vz__k"><span><i class="is-a"></i>Sales</span><span><i class="is-b"></i>Purchases</span></p>
        ${colChart('bizd-cc--trade', T.map((r) => r[0]), T.map(([, a, b]) => [[a, 'is-a'], [b, 'is-b']]), tt.top, tt.labels, (i) => tipHtml(T[i][0], [['is-a', 'Sales', lakh(T[i][1])], ['is-b', 'Purchases', lakh(T[i][2])]]))}</div></div>`);
  return `${gBand('bizd-gs-t', 'Total sales', money(G.GT.sales), ctx.vsLast(G.GROWTH, short(prevOf(G.GYR))), `Sales grew ${G.GROWTH}% on ${full(prevOf(G.GYR))}. Your top 5 buyers bring in 54% of your sales.`)}
    ${gStrip()}
    ${sec('bizd-gso-t', 'Sales overview', `<div class="bizd-g2"><div class="bizd-gcol">${metrics}${byType}</div>${monthly}</div>`)}
    ${sec('bizd-gbs-t', 'Buyers and suppliers', `<div class="bizd-g2">${share('buyers', 54, [[ctx.BUYERS[0][0], 21, 'a'], ['Next 4 buyers', 33, 'a2'], ['Remaining buyers (38)', 46, 'c']], 'buyers')}${share('suppliers', 61, [[ctx.SUPPLIERS[0][0], 24, 'b'], ['Next 4 suppliers', 37, 'b2'], ['Remaining suppliers (14)', 39, 'c']], 'suppliers')}</div>`)}
    ${sec('bizd-gwt-t', 'Where you trade', trade)}`;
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
  const tq = ticks(Math.max(...I.q.map(([c, u]) => c + u)), axisL);
  const quarters = gCard(`${gKv('Unclaimed credit', lakh(I.uncl), I.unclPrev ? ctx.vsLast(pct(I.uncl, I.unclPrev), short(prevOf(G.GYR))).replace('is-down', 'is-up is-good') : '', 'is-lg')}
      <p class="bizd-vz__k"><span><i class="is-a"></i>Claimed</span><span><i class="is-warn"></i>Unclaimed</span></p>
      ${colChart('bizd-cc--q', ['Q1', 'Q2', 'Q3', 'Q4'], I.q.map(([c, u]) => [[c, 'is-a'], [u, 'is-warn']]), tq.top, tq.labels, (i) => tipHtml(`Q${i + 1} · ${['Apr–Jun', 'Jul–Sep', 'Oct–Dec', 'Jan–Mar'][i]}`, [['is-a', 'Claimed', rupees(I.q[i][0] * 1e5)], ['is-warn', 'Unclaimed', rupees(I.q[i][1] * 1e5)]]))}`, 'bizd-g--tall bizd-g--q');
  return `${gBand('bizd-gi-t', 'Net credit claimed', lakh(net), '', `You claimed ${pc}% of your available credit. Unclaimed credit was highest in ${ctx.unclQ()}.`)}
    ${gStrip()}
    <div class="bizd-g2">
      <div class="bizd-gcol">${sec('bizd-gitc-t', 'Input tax credit', itc)}${sec('bizd-grev-t', 'Net credit and reversals', rev)}</div>
      ${sec('bizd-gq-t', 'Quarterly breakdown', quarters, '', 'bizd-gsec--fill')}
    </div>`;
}
// Compliance: the band; Filing & compliance | Score by GSTIN; GSTR-1 vs GSTR-3B | GST payments; Ledger balances
function gstComp() {
  const { lakh, rupees, full } = ctx; const G = ctx.G; const S = ctx.S; const F = ctx.GFYS[G.GYR];
  const prevY = ctx.GFYKEYS[1]; const prevL = ctx.lateOf(prevY);
  const filing = gCard(`<div class="bizd-g__kvs" style="--n:2">${gKv('Late returns', `${G.LATE_N} of ${G.FILINGS.length}`, '', 'is-lg')}${gKv('Late fees', rupees(G.FEES), prevL.fee ? `<small class="bizd-g__was">${full(prevY)}: ${rupees(prevL.fee)}</small>` : '', 'is-lg')}</div>
      <p class="bizd-vz__k"><span><i></i>Filed on time</span><span><i class="is-late"></i>Filed late</span></p>
      <ul class="bizd-ticks" aria-label="${G.FILINGS.length} returns, ${G.LATE_N} late">${G.FILINGS.map((f) => `<li tabindex="0" class="${f.late ? 'is-late' : ''}"><i></i>${tipHtml(`${f.late ? `${f.late} days late · ${rupees(f.fee)}` : 'On time'}`, [['', `${f.st} · ${f.period}`, '']])}</li>`).join('')}</ul>
      ${gBtn('View filing history', 'gst-sheet', { 'data-id': 'filing' })}`);
  const gstins = gCard(`<ul class="bizd-gstins">${[...ctx.GSTINS].sort((a, b) => F.scores[a[0]] - F.scores[b[0]]).map(([st, id, f]) => `<li class="${G.GFIL === st ? 'is-on' : ''}"><button type="button" class="bizd-gstins__row" data-act="pick-gstin" data-id="${st}" aria-label="${st}, score ${F.scores[st]}. Show only ${st}"><span class="bizd-gstins__t"><b>${st}</b><small>${id} · ${f}</small></span><b class="bizd-gstins__s ${F.scores[st] < 85 ? 'is-watch' : ''}">${F.scores[st]}</b>${ic('alt-arrow-right')}</button></li>`).join('')}</ul>
      ${G.GFIL !== 'all' ? gBtn('Show all GSTINs', 'pick-gstin', { 'data-id': 'all' }) : ''}`, 'bizd-g--list');
  const d = ctx.dsum(); const DIFF = G.DIFF;
  const diffs = gCard(`${gKv('Net difference', `<span class="${d ? 'is-watch' : ''}">${d ? rupees(d) : 'None'}</span>`, '', 'is-lg')}
      <div class="bizd-g__kvs" style="--n:2">${gKv('GSTR-1 sales', ctx.money(G.GT.sales))}${gKv('GSTR-3B sales', ctx.money(G.GT.sales + d / 1e5))}</div>
      <p class="bizd-vz__k"><span><i></i>Match</span><span><i class="is-late"></i>Mismatch</span></p>
      <ul class="bizd-mm">${ctx.FYM.map((m, k) => `<li tabindex="0" class="${DIFF[m] ? 'is-diff' : ''}"><i></i><span>${m}</span>${tipHtml(`${m} ${ctx.yrOf(k)}`, [['', DIFF[m] ? `${rupees(DIFF[m])} higher in GSTR-3B` : 'Both returns match', '']])}</li>`).join('')}</ul>
      ${gBtn('View monthly differences', 'gst-sheet', { 'data-id': 'diffs' })}`);
  const P = G.PAY; const cp = Math.round((P.credit / P.total) * 100);
  const pay = gCard(`<div class="bizd-g__share">${gKv('Total GST paid', lakh(P.total / 1e5, 2), '', 'is-lg')}${ctx.donut([[cp, 'a'], [100 - cp, 'b']])}</div>
      <ul class="bizd-g__rows"><li><span><i class="biz-dot biz-dot--a"></i>From credit</span><b>${lakh(P.credit / 1e5, 2)}</b>${pillTag(`${cp}%`)}</li><li><span><i class="biz-dot biz-dot--b"></i>In cash</span><b>${lakh(P.cash / 1e5, 2)}</b>${pillTag(`${100 - cp}%`, 'success')}</li>
        <li class="is-watch"><span>${ic('info-circle', 16)}Includes interest and late fees</span><b>${rupees(P.rows[2][2] + G.FEES)}</b></li></ul>
      ${gBtn('View payment breakdown', 'gst-sheet', { 'data-id': 'pay' })}`);
  const ledger = gCard(`<div class="bizd-g__ledger"><div>${gKv('Credit ledger', lakh(1.2 * G.GK), '', 'is-lg')}${gLink('Closing balance', 'soon')}</div><div>${gKv('Cash ledger', rupees(42000 * G.GK), '', 'is-lg')}${gLink('Closing balance', 'soon')}</div></div>`);
  return `${gBand('bizd-gc-t', 'Compliance score', `${G.SCORE} <small class="bizd-of">/ 100</small><button type="button" class="dsk-info bizd-info" data-act="gst-sheet" data-id="howscore" aria-label="How the score works">${ic('info-circle', 20)}</button>`, '', ctx.compRead())}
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
const itrTabs = () => tabs('Income tax return', [['overview', 'Overview', 'chart-square'], ['ratios', 'Ratios', 'chart-2']], ctx.S.tab);
function itrOverview(B, P) {
  const { lakh, crore, money, pct, short, prevOf, full, YEARS } = ctx; const S = ctx.S;
  const dl = (k) => (P ? ctx.vsLast(pct(B[k], P[k]), short(prevOf(S.fy))) : '');
  const per = (v) => (v / B.rev) * 100; const r2 = (v) => `₹${per(v).toFixed(2)}`;
  // Where each ₹100 of sales went, cost by cost, down to what you kept (the P&L, read per ₹100)
  const went = [['Materials', B.mat], ['Production (power, job work)', B.mfg], ['Staff salaries and wages', B.emp], ['Rent, admin and selling', B.adm], ['Machines wear and loan interest', B.dep + B.int], ['Income tax', B.tax]];
  const keptCard = card(`${cardHead('What you kept', `Of every ₹100 of sales, ${full(S.fy)}`)}
      <ul class="bizd-went">${went.map(([l, v]) => `<li><span>${l}</span><b>${r2(v)}</b></li>`).join('')}
        <li class="is-kept"><span>You kept</span><b>${r2(B.pat)}</b></li></ul>
      ${mitraRow('How do I keep more of each sale?')}`, 'bizd-keptcard');
  const ys = [...YEARS].reverse(); const books = ys.map(ctx.book); const i = S.pick.itr ?? ys.indexOf(S.fy);
  const profit = card(`${cardHead('Profit over the years', `Operating and net profit, ${short(ys[0])} to ${short(ys[ys.length - 1])}`)}
      <div class="biz-figs" data-figs="itrd">${ctx.legend('a', `Operating profit, ${short(ys[i])}`, lakh(books[i].ebitda))}${ctx.legend('b', `Net profit, ${short(ys[i])}`, lakh(books[i].pat))}</div>
      ${ctx.areaChart('itrd', ys.map(short), books.map((b) => b.ebitda), books.map((b) => b.pat), i, ['Operating profit', 'Net profit'], { inset: 0, w: 680, h: 240,
        figs: (k) => `<div class="biz-figs" data-figs="itrd">${ctx.legend('a', `Operating profit, ${short(ys[k])}`, lakh(books[k].ebitda))}${ctx.legend('b', `Net profit, ${short(ys[k])}`, lakh(books[k].pat))}</div>` })}`, 'bizd-chartcard bizd-profcard');
  const ask = P ? (B.pat < P.pat ? 'Why did my profit fall?' : 'What made my profit grow?') : 'How do lenders read my profit?';
  // The hero takes the full width (its read and three figures need the room); profit and what you kept share the row below
  return `${hero({ id: 'bizd-itr-t', label: 'Sales for the year', fig: crore(B.rev), figX: dl('rev'), read: ctx.heroRead(B, P),
      facts: [['chart-2', 'Operating profit', lakh(B.ebitda), dl('ebitda')], ['money-bag-rupee', 'Net profit', lakh(B.pat), dl('pat')], ['wallet-money', 'Cash in bank', lakh(B.cash), dl('cash')]], ask })}
    <div class="dsk-row bizd-itrrow">${profit}${keptCard}</div>`;
}
function itrRatios(B, P) {
  const { short, prevOf, fmtR } = ctx; const S = ctx.S;
  const group = (g) => { const max = Math.max(...g.keys.flatMap((k) => [B.r[k], P ? P.r[k] : 0])) || 1; const w = (n) => `${((Math.max(n, 0) / max) * 100).toFixed(1)}%`;
    return card(`${cardHead(`<span class="bizd-rg__i">${ic(g.ic, 18)}</span>${g.title}`, `In ${g.unit}`)}
      <ul class="bizd-rlist">${g.keys.map((k) => { const R = ctx.RATIO[k]; const v = B.r[k];
        return `<li><button type="button" class="biz-rr" data-act="ratio" data-id="${k}" aria-label="${R.name}, ${fmtR(k, v)}${P ? `, was ${fmtR(k, P.r[k])}` : ''}. What it means">
          <span class="biz-rr__top"><span class="grow biz-rr__n">${R.name}</span><b>${fmtR(k, v)}</b>${P ? `<small>${fmtR(k, P.r[k])}</small>` : ''}</span>
          <span class="biz-rr__bars" aria-hidden="true">${P ? `<i class="is-was" style="--w:${w(P.r[k])}"></i>` : ''}<i style="--w:${w(v)}"></i></span></button></li>`; }).join('')}</ul>`, 'bizd-rg'); };
  // The short group (Liquidity) is a strip of three figures across the top, like GST's Key metrics card: name, the
  // figure, last year's beside it, and the two bars under each; the long groups sit side by side below it
  const strip = (g) => { const max = Math.max(...g.keys.flatMap((k) => [B.r[k], P ? P.r[k] : 0])) || 1; const w = (n) => `${((Math.max(n, 0) / max) * 100).toFixed(1)}%`;
    return card(`${cardHead(`<span class="bizd-rg__i">${ic(g.ic, 18)}</span>${g.title}`, `In ${g.unit}`)}
      <ul class="bizd-rstrip">${g.keys.map((k) => { const R = ctx.RATIO[k]; const v = B.r[k];
        return `<li><button type="button" class="bizd-rcell" data-act="ratio" data-id="${k}" aria-label="${R.name}, ${fmtR(k, v)}${P ? `, was ${fmtR(k, P.r[k])}` : ''}. What it means">
          <span class="bizd-rcell__n">${R.name}</span><b class="bizd-rcell__v">${fmtR(k, v)}</b>${P ? `<small>${short(prevOf(S.fy))}: ${fmtR(k, P.r[k])}</small>` : ''}
          <span class="biz-rr__bars" aria-hidden="true">${P ? `<i class="is-was" style="--w:${w(P.r[k])}"></i>` : ''}<i style="--w:${w(v)}"></i></span></button></li>`; }).join('')}</ul>`, 'bizd-rg bizd-rg--strip'); };
  const gs = [...ctx.RGROUPS]; const kS = gs.reduce((m, x, j) => (x.keys.length < gs[m].keys.length ? j : m), 0);
  return `<div class="bizd-rkey" aria-hidden="true">${P ? `<span><i class="is-was"></i>${short(prevOf(S.fy))}</span>` : ''}<span><i></i>${short(S.fy)}</span><span class="bizd-rkey__h">Click a ratio to see what it means and how lenders read it</span></div>
    <div class="bizd-rgrid">${strip(gs[kS])}${gs.filter((_, j) => j !== kS).map(group).join('')}</div>`;
}
// The statements are not a tab on desktop (Shreya, 20 Dec): they are files, so they live in the Download menu
const DL = [['itr', 'Full return (ITR-6)', 'As filed, with your computation'], ['pnl', 'Profit and loss', 'From sales to what you kept'], ['bs', 'Balance sheet', 'What the business owns and owes on 31 Mar']];
const dlMenu = () => { const S = ctx.S; const on = S.dpop === 'dl';
  return `<div class="dsk-popwrap">${ctx.ui.button({ label: 'Download', size: 'sm', variant: 'secondary', iconLeft: 'download-minimalistic', iconRight: 'alt-arrow-down', attrs: { 'data-dact': 'pop', 'data-id': 'dl', 'aria-haspopup': 'menu', 'aria-expanded': String(on) } })}
    ${on ? `<div class="dsk-pop bizd-pop bizd-pop--dl" role="menu" aria-label="Download, ${ctx.full(S.fy)}">${DL.map(([id, l, sub]) => `<button type="button" role="menuitem" class="dsk-pop__opt bizd-pop__opt" data-act="dl" data-id="${id}"><span class="bizd-pop__i">${ic('document-text')}</span><span class="bizd-pop__t"><span>${l}</span><small>${sub}</small></span></button>`).join('')}
      <p class="bizd-pop__foot">PDF files for ${ctx.full(S.fy)} · PAN ••••••689H</p></div>` : ''}</div>`; };
function itrPage() {
  const S = ctx.S; const B = ctx.book(S.fy); const P = ctx.prevOf(S.fy) ? ctx.book(ctx.prevOf(S.fy)) : null;
  if (!S.has) {
    return `${head('Income tax returns', 'Not added yet')}
      <div class="dsk-row bizd-emptyrow"><div class="dsk-state bizd-empty"><span class="dsk-state__art bizd-empty__art" aria-hidden="true">${ic('document-add', 28)}</span><h2 class="dsk-state__t">Add your income tax return</h2><p class="dsk-state__s">We read your ITR to show your profit, balance sheet and the ratios lenders check. It takes about a minute.</p>${ctx.btn('Add your ITR', 'add-open', { iconLeft: 'upload' })}</div>
        <section class="dsk-card bizd-card bizd-whycard" aria-labelledby="bizd-why-t"><header class="bizd-card__head"><div class="bizd-card__ts"><h2 class="bizd-card__t" id="bizd-why-t">Why add it</h2></div></header>
          <ul class="bizd-why">${[['chart-2', 'See profit, not just sales', 'Your GST shows sales. Your ITR shows what you keep.'], ['banknote', 'Get loan offers that fit', 'Lenders use your ITR to set how much they lend.'], ['round-graph', 'A truer BMR', 'Your rank reads your ITR with your GST and bank records.']].map(([i, t, s]) => `<li><span class="bizd-why__i">${ic(i, 18)}</span><span><b>${t}</b><small>${s}</small></span></li>`).join('')}</ul></section></div>`;
  }
  if (S.tab === 'statements') S.tab = 'overview'; // the mobile tab has no desktop page
  const right = `${chipPick('year', 'Financial year', ctx.full(S.fy))}${dlMenu()}`;
  const body = S.ui === 'error' ? stateErr('your income tax return') : S.tab === 'ratios' ? itrRatios(B, P) : itrOverview(B, P);
  return `${head('Income tax returns', `Filed on ${B.filed}`, right, itrTabs())}${offlineBand()}${body}`;
}

/* ---------------- Bank statements ---------------- */
function bankPage() {
  const { lakh, money, sum, crore } = ctx; const S = ctx.S; const V = ctx.bankView(); const left = V.In - V.Out; const p = ctx.PERIODS[S.per];
  const read = `${left >= 0 ? `${lakh(left)} more came in than went out.` : `${lakh(-left)} more went out than came in.`}${V.bounced ? ` ${V.bounced} cheques from buyers bounced in November.` : ''}`;
  const pick = Math.min(S.pick.bank, V.months.length - 1);
  const balHi = Math.max(...V.bal); const balLo = Math.min(...V.bal); const avg = sum(V.bal) / V.bal.length;
  const right = `${chipPick('acct', 'Account', V.a.chip)}${chipPick('per', 'Period', p.label)}`;
  const chq = `<section class="dsk-cmr bizd-side" id="bank-chq" aria-labelledby="bizd-chq-t">
      <header class="dsk-cmr__head"><h2 class="dsk-cmr__title" id="bizd-chq-t">Cheques from buyers</h2><p class="dsk-cmr__date">${p.label}</p></header>
      <div class="bizd-side__body">
        <div class="biz-kv bizd-big"><span class="biz-kv__l">Bounced</span><span class="biz-kv__row"><b class="${V.bounced ? 'is-watch' : ''}">${V.bounced ? `${V.bounced} of ${V.got}` : `None of ${V.got}`}</b></span></div>
        <span class="biz-split" aria-hidden="true"><i class="is-bad" style="--w:${((V.bounced / V.got) * 100).toFixed(1)}%"></i><i class="is-c" style="--w:${(((V.got - V.bounced) / V.got) * 100).toFixed(1)}%"></i></span>
        ${ctx.rows([...(V.bounced ? [['<i class="biz-dot biz-dot--bad"></i>Bounced, not enough money', V.bounced]] : []), ['<i class="biz-dot biz-dot--ok"></i>Cleared', V.got - V.bounced]])}
      </div>
      ${mitraRow('Which buyer’s cheques bounced?')}
    </section>`;
  const W = 750;
  const chart = card(`${cardHead('Money in and out', `${p.long} · hover a month`)}
      <div class="biz-figs biz-figs--key">${ctx.legend('a', 'Money in', '')}${ctx.legend('b', 'Money out', '')}</div>
      ${ctx.areaChart('bankd', V.months, V.inn, V.out, pick, ['Money in', 'Money out'], { tip: true, inset: 40, w: W, h: 210 })}`, 'bizd-chartcard');
  const balance = card(`${cardHead('Bank balance', 'At the end of each month')}
      ${ctx.rows([[`Highest, ${V.months[V.bal.indexOf(balHi)]}`, lakh(balHi)], [`Lowest, ${V.months[V.bal.indexOf(balLo)]}`, lakh(balLo)]])}`);
  const cash = card(`${cardHead('Cash', p.long)}
      <div class="bizd-ledg">${ctx.kv('Deposited', lakh(sum(V.dep)))}${ctx.kv('Withdrawn', lakh(sum(V.wd)))}</div>
      <div class="bizd-card__foot">${secondary('See month by month', 'bank-cash')}</div>`);
  const body = S.ui === 'error' ? stateErr('your bank statements') : `
    ${S.stale && !L() ? warnBand('refresh', 'Your statements were last shared 8 months ago, so these figures may be out of date.', 'bank-update', 'Update statements') : ''}
    <div class="dsk-row">${hero({ id: 'bizd-bank-t', label: 'Money in', fig: money(V.In), read,
      facts: [['card', 'Money out', money(V.Out)], ['hand-money', 'Left over', `${left >= 0 ? '+' : '−'}${lakh(Math.abs(left))}`], ['wallet-money', 'Average balance', lakh(avg)]], ask: 'Why is my balance down?' })}${chq}</div>
    ${sec('bizd-io-t', 'Month by month', `<div class="bizd-io">${chart}<div class="bizd-stack">${balance}${cash}</div></div>`)}`;
  return `${head('Bank statements', '', right)}${body}`;
}

/* ---------------- Analytics Insights: each record's picture in one place (Sanchari's Financial overview, 1695:30500) ----------------
   Four cards in a 2 × 2 grid, each with its figures, its chart and one read, opening the record's own page */
function gvbCard() {
  const { crore, lakh } = ctx; const G = ctx.GVB; const gap = G.b - G.g;
  return card(`<div class="bizd-gvb">
      <div class="bizd-gvb__l">${cardHead('GST sales vs money in', 'Jun to Nov 2026, all accounts', ctx.ui.iconButton({ name: 'alt-arrow-right', size: 'sm', label: 'Open Bank statements', attrs: { 'data-act': 'open-gvb' } }))}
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
  const V = { inn: BANK.inn.slice(3), out: BANK.out.slice(3), m: BANK.months.slice(3) };
  const open = (label, act) => ctx.ui.iconButton({ name: 'alt-arrow-right', size: 'sm', label: `Open ${label}`, attrs: { 'data-act': act } });
  const gst = card(`${cardHead('GST returns', full(YEARS[0]), open('GST returns', 'open-gst'))}
      <div class="biz-figs" data-figs="ag">${ctx.legend('a', 'Sales', crore(G.GT.sales))}${ctx.legend('b', 'Purchases', crore(G.GT.buys))}</div>
      ${ctx.areaChart('ag', ctx.FYM, G.GFY.sales, G.GFY.buys, S.pick.ag, ['Sales', 'Purchases'], { tip: true, inset: 24, w: 560, h: 200 })}
      ${ctx.insight('Your top 5 buyers bring in 54% of sales. Most of what you buy comes from Gujarat.')}
      ${G.LATE_N ? ctx.look('alarm', `${G.LATE_N} returns filed late this year`, 'look-late') : ''}`, 'bizd-an');
  const bank = card(`${cardHead('Bank statements', 'Sep to Nov 2026', open('Bank statements', 'open-bank'))}
      <div class="biz-figs">${ctx.legend('a', 'Money in', crore(sum(V.inn)))}${ctx.legend('b', 'Money out', crore(sum(V.out)))}</div>
      ${ctx.areaChart('ab', V.m, V.inn, V.out, S.pick.ab, ['Money in', 'Money out'], { tip: true, inset: 40, w: 560, h: 200 })}
      ${ctx.insight(`${lakh(sum(V.inn) - sum(V.out))} more came in than went out.`)}
      ${ctx.look('wallet-2', '2 cheques from buyers bounced in November', 'look-cheques')}`, 'bizd-an');
  const kept = (NOW.pat / NOW.rev) * 100;
  const itr = card(`${cardHead('Income tax returns', full(YEARS[0]), open('Income tax returns', 'open-itr'))}
      <div class="biz-figs">${ctx.legend('', 'Revenue', crore(NOW.rev))}${ctx.legend('', 'Profit after tax', lakh(NOW.pat))}</div>
      <div class="biz-pat" role="img" aria-label="Profit after tax is ${Math.round(kept)}% of revenue" style="--w:${Math.max(4, kept).toFixed(1)}%"><span class="biz-pat__track"><i></i></span><p class="biz-pat__k"><span>Revenue</span><span>Profit after tax</span></p></div>
      ${ctx.insight(`You kept ₹${kept.toFixed(2)} in profit after tax for every ₹100 of revenue.`)}`, 'bizd-an');
  return `<nav class="dsk-crumbs bizd-crumbs" aria-label="Breadcrumb"><button type="button" data-act="bmr">BMR insights</button>${ic('alt-arrow-right')}<span aria-current="page">Analytics Insights</span></nav>
    ${head('Analytics Insights', 'Your GST, bank and income tax records side by side · Updated 10 Dec 2026')}
    <div class="dsk-grid2 bizd-angrid">${gst}${bank}${itr}${gvbCard()}</div>`;
}

/* ---------------- States ---------------- */
const stateErr = (what) => `<div class="dsk-state"><span class="dsk-state__art bizd-err" aria-hidden="true">${ic('danger-circle', 28)}</span><h2 class="dsk-state__t">Couldn’t load ${what}</h2><p class="dsk-state__s">Check your connection and try again. Your records are safe.</p>${ctx.btn('Try again', 'retry', { variant: 'secondary' })}</div>`;
const offlineBand = () => (ctx.S.ui === 'offline' ? `<div class="bizd-band bizd-band--quiet" role="status">${ic('wi-fi-off', 20)}<p>You’re offline. Showing your return as it was at 9:41 am. We’ll refresh when you’re back online.</p></div>` : '');

/* ---------------- Page ---------------- */
const POPSHEETS = new Set(['gstin', 'gfy', 'year', 'acct', 'per', 'series', 'dl']);
function screen() {
  const S = ctx.S;
  // a picker step from the presenter panel (a sheet on mobile) opens as its popover here
  if (POPSHEETS.has(S.sheet)) { S.dpop = S.sheet; S.sheet = null; }
  if (S.route === 'swot') { S.route = 'bmr'; S.scrollTo = 'bizd-swot-t'; } // Where you stand is a section on BMR insights
  const PAGE = { gst: gstPage, itr: itrPage, bank: bankPage, analytics: analyticsPage };
  return `<section class="screen dsk biz bizd ${S.dskNav ? 'is-collapsed' : ''}">
    ${sidebar()}
    <div class="dsk-main body">
      ${topbar()}
      <div class="dsk-page bizd-page">${(PAGE[S.route] || bmrPage)()}</div>
    </div>
    ${palette()}
  </section>`;
}

/* The longer sheets open as Finance Hub's side drawer: the mobile sheet's content and data-acts, a desktop head
   (DESIGN.md §2: title and sub on the left, ✕ on the right, no Cancel) */
const SWOT_SHEET = () => `<div class="sheet__head"><h2 class="sheet__title">Where you stand</h2><p>From your tax, bank and credit records</p></div>
  ${ctx.SWOT.map(([t, icn, tone, pts], k) => `<section class="bizd-swotd" id="swot-${k}" aria-labelledby="swot-${k}-t"><h3 class="bizd-quad__h is-${SW_TONE[tone]}" id="swot-${k}-t">${ic(`${icn}-bold`, 20)}${t}</h3><ol class="biz-swot__l">${pts.map((x) => `<li>${x}</li>`).join('')}</ol></section>`).join('')}`;
let shownSheet = null;
function overlay(id) {
  const t = document.createElement('template'); t.innerHTML = id === 'swot' ? SWOT_SHEET() : ctx.SHEETS[id]();
  const f = t.content; f.querySelector('.sheet__grab')?.remove(); f.querySelectorAll('.biz-x').forEach((x) => x.remove());
  const h = f.querySelector('.sheet__title'); let hd = '';
  if (h) { const box = h.closest('.sheet__head') || h; h.id = 'dsk-modal-t'; h.classList.add('dsk-modal__title'); hd = `<div class="dsk-modal__titles">${[...box.children].map((n) => n.outerHTML).join('')}</div>`; box.remove(); }
  // AI is subtle on desktop: the sheet's tinted ask row becomes Finance Hub's quiet AI row
  f.querySelectorAll('.lov-ask').forEach((n) => { const x = document.createElement('template'); x.innerHTML = mitraRow(n.textContent.trim()); n.replaceWith(x.content); });
  const body = [...f.childNodes].map((n) => n.outerHTML ?? n.textContent).join('').trim();
  const still = shownSheet === id ? 'is-still' : '';
  const reading = id === 'add' && ctx.S.add; // no ✕ while a return is being read
  return `<div class="sheet-scrim dsk-scrim dsk-scrim--drawer ${still}" data-act="scrim"><div class="sheet dsk-modal dsk-modal--drawer bizd-drawer bizd-drawer--${id}" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="dsk-modal-t">
    <div class="dsk-modal__head">${hd}${reading ? '' : ctx.ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close' } })}</div>
    <div class="dsk-modal__body">${body}</div>
  </div></div>`;
}
let modalFor = null; let popByKey = false; // a popover opened from the keyboard takes focus; one opened by mouse doesn't
function after() {
  const m = ctx.app.querySelector('.dsk-modal');
  if (!m) modalFor = null; else if (modalFor !== ctx.S.sheet) { modalFor = ctx.S.sheet; m.focus({ preventScroll: true }); }
  shownSheet = ctx.S.sheet || null;
  // Where you stand opened from one row: the drawer starts at that quadrant
  if (m && ctx.S.sheet === 'swot' && ctx.S.swotAt != null) { m.querySelector(`#swot-${ctx.S.swotAt}`)?.scrollIntoView({ block: 'start' }); ctx.S.swotAt = null; }
  if (ctx.S.dpop && popByKey) ctx.app.querySelector('.dsk-pop [aria-selected="true"], .dsk-pop button')?.focus({ preventScroll: true });
  popByKey = false;
}

/* ---------------- Desktop-only controls ---------------- */
function onClick(e) {
  const S = ctx.S;
  // a pick closes its popover first; the pick itself is app.js's (pick-gstin, pick-year …)
  if (S.dpop && e.target.closest('[data-act^="pick-"], [data-act="dl"]')) S.dpop = null;
  const tab = e.target.closest('[data-tab]');
  if (tab) {
    const id = tab.dataset.tab;
    if (S.route === 'gst' && S.gtab !== id) { S.gtab = id; S.pick.q = null; S.pick.mk = null; S.pick.ms = null; S.dpop = null; ctx.render(false); }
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
  else if (act === 'nav-toggle') { S.dskNav = !S.dskNav; ctx.render(false); }
  else if (act === 'pop') { const id = el.dataset.id; popByKey = e.detail === 0; S.dpop = S.dpop === id ? null : id; ctx.render(false); }
  else if (act === 'swot') { S.swotAt = +el.dataset.i; ctx.openSheet('swot'); }
  else if (act === 'side') {
    const to = el.dataset.to;
    if (ROW_OF[to] === to) { if (ROW_OF[S.route] === to) ctx.app.querySelector('.body')?.scrollTo({ top: 0, behavior: ctx.reduced ? 'auto' : 'smooth' }); else { if (to === 'gst') S.gnext = 'sales'; ctx.go(to); } }
    else if (to === 'loans' || to === 'subsidies') location.href = `${ctx.asset('../loan-application/')}?view=desktop#${to}`;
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
  // bars and marks you can click are reachable by keyboard too
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('li[data-act]')) { e.preventDefault(); e.target.click(); return; }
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
  ctx.app.addEventListener('click', onClick, true);
  ctx.app.addEventListener('keydown', onKey, true);
  document.addEventListener('scroll', bmrSpy, { capture: true, passive: true }); // BMR insights: the tab follows the scroll
  ctx.app.addEventListener('input', (e) => { if (e.target.matches('[data-pal-input]')) { pal.q = e.target.value; pal.i = 0; palRefresh(); } });
  document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (ctx.S.dskPal) palClose(); else palOpen(); } });
  fit(); window.addEventListener('resize', fit);
  return { screen, overlay, after };
}
