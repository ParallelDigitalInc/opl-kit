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

import * as merc from './mercury.js';
import { liven } from '../../js/insight.js';
import * as say from '../../js/insight-copy.js';
import { BOOKS, book, prevOf, money as rupees, lakh, pct, GBASE, BUYERS, BAL, CHQ, CREDIT, LOANS, TODAY_D, dueOn } from '../../js/books.js';

const q = new URLSearchParams(location.search);
// Hierarchy variations for review (22 Dec): js/hier.js reads ?layout=; sizes and order keep this page's own sections
const LAYOUT = window.OPL_LAYOUT || 'current';
const HIER = ['sizes', 'order'].includes(LAYOUT);
const CANVAS = { w: [1024, 1280, 1440].includes(+q.get('w')) ? +q.get('w') : 1440, h: 900, full: q.get('h') === 'full' }; // ?w=1280 and ?h=full for review shots
let ctx;
const ic = (n, s = 16) => ctx.icon(n, s);

/* ---------------- Shell (Finance Hub's, desktop.js) ---------------- */
const NAV = [
  ['Know your business', [['home-angle', 'Dashboard', 'home'], ['round-graph', 'BMR insights'], ['money-bag-rupee', 'GST'], ['bill', 'ITR'], ['buildings', 'Bank']]],
  ['Get financing', [['banknote-2', 'Loans', 'loans'], ['hand-stars', 'Subsidies', 'subsidies'], ['pie-chart', 'Equity'], ['shield-star', 'Insurance']]],
  ['Grow business', [['shop-2', 'Discovery Hub', 'discovery'], ['feed', 'News']]],
];
// Dashboard is this page; Loans and Subsidies open Finance Hub's desktop; Discovery Hub opens through the shell
// (js/shell.js, by data-side); the rest answer as they do in Finance Hub.
const navItem = ([icn, label, key]) => `<button type="button" class="dsk-nav__item" data-act="side" data-to="${key || ''}" data-side="${label}" ${key === 'home' ? 'aria-current="page"' : ''}>${ic(icn, 18)}<span class="dsk-nav__txt">${label}</span></button>`;
const navToggle = () => ctx.ui.iconButton({ name: 'sidebar-minimalistic', size: 'sm', className: 'dsk-navtog', label: ctx.S.dskNav ? 'Show sidebar' : 'Hide sidebar', attrs: { 'data-dact': 'nav-toggle' } });
const sidebar = () => `<aside class="dsk-nav" aria-label="Main">
    <div class="dsk-nav__head"><span class="dsk-brand" role="img" aria-label="MSME47"><span class="dsk-brand__mark" aria-hidden="true">47</span><span class="dsk-brand__name" aria-hidden="true">MSME47</span></span>${ctx.S.dskNav ? '' : navToggle()}</div>
    ${NAV.map(([label, items]) => `<nav class="dsk-nav__group" aria-label="${label}"><p class="dsk-nav__label">${label}</p>${items.map(navItem).join('')}</nav>`).join('')}
    <div class="dsk-nav__foot">${navItem(['headphones-round', 'Help & Support'])}${navItem(['settings', 'Settings'])}</div>
  </aside>`;

/* Search window (⌘K / Ctrl K), Finance Hub's: recent first, then Pages, Businesses, To-dos and Help */
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KEY = MAC ? '⌘K' : 'Ctrl K';
let pal = { q: '', i: 0 };
const searchIndex = () => [
  ...[FRAME ? ['BMR insights', 'round-graph', 'bmr'] : ['Score breakdown', 'round-graph', 'breakdown'], ['Loans overview', 'banknote-2', 'loans'], ['Loan offers', 'banknote-2', 'offers'], ['Subsidies', 'hand-stars', 'subsidies'], ['Discovery Hub', 'shop-2', 'discovery']]
    .map(([t, icon, act]) => ({ g: 'Pages', t, icon, act })),
  ...NET3().map((b) => ({ g: 'Businesses', t: b.name, sub: `${b.sector} · ${b.loc}`, img: ctx.DH(b.logo), act: 'biz', id: b.id })),
  ...(FRAME ? DO.map((t) => ({ g: 'Needs action', t: t.title, sub: t.when, icon: 'calendar', act: 'todo' })) : ctx.TODOS.map((t) => ({ g: 'To-dos', t: t.title, sub: `${t.day} ${t.mon} · ${t.due}`, icon: 'calendar', act: 'todo' }))),
  { g: 'Help', t: 'Talk to an MSME47 expert', icon: 'headphones-round', act: 'help' },
];
const RECENT = ['BMR insights', 'Score breakdown', 'Sundar Textiles Co.', 'Loan offers'];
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
  else if (x.act === 'bmr') location.href = ctx.hub('business', 'bmr');
  else if (x.act === 'loans' || x.act === 'offers' || x.act === 'subsidies') location.href = ctx.hub('loan-application', x.act);
  else if (x.act === 'discovery') location.href = ctx.discovery('repeat');
  else if (x.act === 'biz') location.href = ctx.discovery(x.id === 'sundar' ? 'bizSundar' : 'repeat');
  else if (x.act === 'todo') ctx.app.querySelector('.dbd-todos')?.scrollIntoView({ block: 'nearest', behavior: ctx.reduced ? 'auto' : 'smooth' });
  else ctx.toast('Calling an MSME47 expert is outside this prototype');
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
// Your BMR: Finance Hub Overview's card (desktop.js mineBmr), same parts and classes. In Clearer sizes it opens BMR insights, not the
// Score breakdown drawer (Shreya, 23 Dec: "for something as important… not at all visual, redirect to BMR insights"), and the (i)
// says what the rank means on hover or focus: the drawer's one line the page doesn't lead with
const rankAct = () => (FRAME ? 'data-act="open-rec" data-id="bmr"' : 'data-act="breakdown"');
const rankInfo = () => (FRAME ? `<button type="button" class="dsk-info" data-act="tip" aria-label="What the rank means" aria-describedby="dbd-bmr-tip">${ic('info-circle', 16)}</button>` : `<button type="button" class="dsk-info" data-act="breakdown" aria-label="Score breakdown">${ic('info-circle', 16)}</button>`);
const rankTip = () => (FRAME ? '<span class="dsk-tip dbd-bmr__tip" role="tooltip" id="dbd-bmr-tip">1 is the best rank, 10 is the lowest.</span>' : '');
const bmrCard = () => `<section class="dsk-cmr dsk-dp-bmrcard dbd-bmr"${FRAME ? ` ${rankAct()}` : ''} aria-labelledby="dbd-bmr-t">
    <header class="dsk-cmr__head"><h2 class="dsk-cmr__title" id="dbd-bmr-t">${ctx.ui.bmrLogo()}${rankInfo()}</h2>${rankTip()}${LAYOUT === 'sizes' ? '' : '<p class="dsk-cmr__date">Updated every month</p>'}</header>
    <div class="dsk-cmr__body"><button type="button" class="dp-bmrsec__b" ${rankAct()} aria-label="Your BMR is 1, excellent. ${FRAME ? 'Open BMR insights' : 'Score breakdown'}">${ctx.bmrBadge()}</button></div>
    ${mitraRow('How can I improve my BMR?')}
  </section>`;

/* ---------------- Shreya's dashboard frame (Figma, 23 Dec): the hero's figures and Business at a glance ----------------
   Drawn in Clearer sizes only, so Current stays as it was to compare. The frame's layout and art; one size per job from
   css/hierarchy.css. Every figure is worked out from js/books.js, the books GST, ITR and Bank show. Styles: glance.css. */
const FRAME = LAYOUT === 'sizes';
const FYS = ['2025-26', '2024-25']; // the years with both a tax return and GST returns
let fy = FYS[0]; // one year for the page: either picker changes both
let fyOpen = null; // which year picker is open: 'hero' or 'glance'
// Solar's filled arrow, as in the frame. Colour says whether the change is good for the business, the arrow which way it went
const change = ([dir, v, good]) => `<span class="dbd-chg ${good ? 'is-good' : 'is-watch'}"><svg class="${dir === 'down' ? 'is-down' : ''}" width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M7.21607 4.76283L10.9667 8.63061C11.2008 8.87195 11.0589 9.33333 10.7507 9.33333H3.24934C2.9411 9.33333 2.79924 8.87195 3.03327 8.63061L6.78393 4.76283C6.90826 4.63461 7.09174 4.63461 7.21607 4.76283Z"/></svg><span class="sr-only">${dir === 'up' ? 'Up ' : 'Down '}</span>${v}</span>`;
const yearPick = (id, what) => { const on = fyOpen === id; return `<div class="dsk-popwrap dbd-fy dbd-fy--${id}"><button type="button" class="dbd-fy__b" data-dact="fy" data-id="${id}" aria-haspopup="listbox" aria-expanded="${on}" aria-label="Financial year for ${what}: FY ${fy}. Change"><span>FY ${fy}</span>${ic('alt-arrow-down')}</button>${on ? `<div class="dsk-pop" role="listbox" aria-label="Financial year">${FYS.map((y) => `<button type="button" role="option" class="dsk-pop__opt" data-dact="fy-set" data-id="${y}" aria-selected="${y === fy}">FY ${y}${y === fy ? ic('check-circle-bold') : ''}</button>`).join('')}</div>` : ''}</div>`; };
const total = (a) => a.reduce((x, y) => x + y, 0);
const moved = (now, was) => { const d = Math.round(pct(now, was)); return [d < 0 ? 'down' : 'up', `${Math.abs(d)}%`, d >= 0]; };
// Margin is itself a %, so its change is in points: 5.0% to 4.0% is 1 point
const points = (now, was) => { const d = Math.abs(now - was).toFixed(1).replace(/\.0$/, ''); return [now < was ? 'down' : 'up', `${d} ${d === '1' ? 'point' : 'points'}`, now >= was]; };
// Revenue, margin and assets are the tax return's for the year picked. The balance is the bank's last six months, whichever year is on
const facts2 = (B, P) => [['Net profit margin', `${B.r.nm.toFixed(1)}%`, points(B.r.nm, P.r.nm)], ['6-month average balance', lakh(total(BAL) / BAL.length), ['down', '8%', false]], ['Total assets', rupees(B.ta), moved(B.ta, P.ta)]];
const hero2 = () => { const B = book(fy); const P = book(prevOf(fy)); return `<section class="dsk-hero dbd-hero dbd-hero2" aria-labelledby="dbd-hero-t">
    <div class="dbd-hero2__sky" aria-hidden="true"><div class="dsk-hero__drift" style="${drift(100, 0)}">${'<span><img src="img/cloud-left.webp" alt=""><img src="img/cloud-right.webp" alt=""></span>'.repeat(3)}</div></div>
    <div class="dsk-hero__head dbd-hero2__head"><div><p class="dsk-hero__lbl" id="dbd-hero-t">Total revenue</p><p class="dsk-hero__fig">${rupees(B.rev)}${change(moved(B.rev, P.rev))}</p></div>${yearPick('hero', 'total revenue')}</div>
    <div class="dsk-hero__glass">
      <div class="dsk-hero__facts">${facts2(B, P).map(([l, v, d]) => `<div class="dsk-fact"><div><p class="dsk-fact__lbl">${l}</p><p class="dsk-fact__val">${v}${change(d)}</p></div></div>`).join('')}</div>
      ${mitraRow('Why is my cash down when sales are up?')}
    </div>
  </section>`; };
// No pictures here or in My loans (Shreya, 23 Dec: "refrain from the busy icons"): cards that report a figure are plain, and only
// cards that offer something (Subsidies, Loans) keep their art, as Mercury, QuickBooks and Shopify do.
// Each card: what it is, its one figure, what AI Mitra reads in it, then the question that figure raises, answered in AI Mitra
// A small visual beside each figure (Shreya, 23 Dec: "a bit flat"), drawn from the same books and saying what the card says:
// pale marks with one picked out, as in Revolut's analytics cards. No axis or labels, so it reads as a shape, not a chart to study.
let drawn = false; // the marks grow in once, on the first look
// Point at a part, tap it, or use the arrow keys, and the card's own figure becomes that part's (Shreya: "more interactive? I like
// minimal though"): no tooltip, axis or extra control. PARTS holds, per card, each part's [label, figure, change] and its share.
const PARTS = {};
const viz = (id, kind, name, at, parts, inner) => { PARTS[id] = parts; return `<span class="dbd-viz dbd-viz--${kind} ${drawn ? '' : 'is-in'}" data-viz="${id}" data-home="${at}" role="slider" tabindex="0" aria-label="${name}" aria-valuemin="1" aria-valuemax="${parts.length}" aria-valuenow="${at + 1}" aria-valuetext="${partText(parts[at])}">${inner}</span>`; };
const partText = ([l, f, d]) => `${l}, ${f}${d ? `, ${d[0]} ${d[1]}` : ''}`;
function peek(el, i) { // i: the part to show, or -1 for the card's own figure
  const head = el.closest('.dbd-gl__head'); const on = i >= 0; const p = PARTS[el.dataset.viz][i]; const was = el.dataset.at; if (String(i) === was) return;
  el.dataset.at = i; el.classList.toggle('is-live', on); head.classList.toggle('is-peek', on);
  el.querySelectorAll('[data-i]').forEach((m) => m.classList.toggle('is-hot', +m.dataset.i === i));
  const n = on ? i : +el.dataset.home; el.setAttribute('aria-valuenow', n + 1); el.setAttribute('aria-valuetext', partText(PARTS[el.dataset.viz][n]));
  if (on) head.querySelector('.dbd-gl__peek').innerHTML = `<p class="dbd-gl__t">${p[0]}</p><p class="dbd-gl__fig">${p[1]}${p[2] ? change(p[2]) : ''}</p>`;
}
// Which part is under the pointer: the nearest month, or the slice at that angle, so nobody has to hit a thin shape exactly
function partAt(el, x, y) {
  const r = el.getBoundingClientRect(); const n = PARTS[el.dataset.viz].length;
  if (!el.matches('.dbd-viz--ring')) return +[...el.querySelectorAll('[data-i]')].filter((m) => m.offsetWidth).map((m) => { const b = m.getBoundingClientRect(); return [Math.abs(x - b.x - b.width / 2), m.dataset.i]; }).sort((p, q) => p[0] - q[0])[0][1];
  let a = Math.atan2(y - r.y - r.height / 2, x - r.x - r.width / 2) / (2 * Math.PI) + 0.25; if (a < 0) a += 1;
  let sum = 0; return PARTS[el.dataset.viz].findIndex((p, i) => { sum += p[3]; return a <= sum || i === n - 1; });
}
function mountViz(app) {
  const at = (e) => e.target.closest?.('.dbd-viz'); const homeAll = (but) => app.querySelectorAll('.dbd-viz.is-live').forEach((v) => { if (v !== but) peek(v, -1); });
  app.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const v = at(e); homeAll(v); if (v) peek(v, partAt(v, e.clientX, e.clientY)); });
  app.addEventListener('pointerleave', () => homeAll());
  app.addEventListener('click', (e) => { const v = at(e); if (!v) { homeAll(); return; } // a tap shows the part; a mouse click opens the record, like the rest of the card
    if (e.pointerType === 'touch') { homeAll(v); peek(v, partAt(v, e.clientX, e.clientY)); } else v.closest('.dbd-gl').querySelector('.dbd-gl__open').click(); });
  app.addEventListener('focusin', (e) => { const v = at(e); homeAll(v); if (v?.matches(':focus-visible')) peek(v, +v.dataset.home); });
  app.addEventListener('focusout', (e) => { const v = at(e); if (v) peek(v, -1); });
  app.addEventListener('keydown', (e) => { const v = at(e); if (!v) return; const n = PARTS[v.dataset.viz].length; const i = v.classList.contains('is-live') ? +v.dataset.at : +v.dataset.home;
    const to = { ArrowLeft: i - 1, ArrowDown: i - 1, ArrowRight: i + 1, ArrowUp: i + 1, Home: 0, End: n - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); peek(v, Math.max(0, Math.min(n - 1, to))); });
}
// Sales by month as a line, the GST page's own months. This year only: last year in pale under it was not understood (Shreya: "what's the other line")
const FYM = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];
const vizSales = () => { const of = (y) => GBASE.map((v) => Math.round(v * (BOOKS[y].rev / BOOKS[FYS[0]].rev) * 10) / 10); const now = of(fy);
  const top = Math.max(...now); const low = Math.min(...now); const n = now.length; const X = (i) => (i / (n - 1)) * 100; const Y = (v) => 5 + ((top - v) / (top - low)) * 90; const r2 = (v) => +v.toFixed(2);
  const path = (a) => a.map((v, i) => { if (!i) return `M0 ${r2(Y(v))}`; const m = r2((X(i - 1) + X(i)) / 2); return `C${m} ${r2(Y(a[i - 1]))} ${m} ${r2(Y(v))} ${r2(X(i))} ${r2(Y(v))}`; }).join('');
  const [y1, y2] = [fy.slice(0, 4), `20${fy.slice(5)}`];
  return viz('sales', 'line', 'Total sales by month', n - 1, now.map((v, i) => [`${FYM[i]} ${i < 9 ? y1 : y2}`, lakh(v)]), `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="dbd-viz__now" d="${path(now)}"/></svg>${now.map((v, i) => `<b data-i="${i}" style="left:${r2(X(i))}%;top:${r2(Y(v))}%"></b>`).join('')}`); };
// The year's credit: claimed in blue, unclaimed in amber: the strong part can still be claimed, the pale part is blocked or too late
const vizCredit = () => { const c = 2 * Math.PI * 18; const arc = (i, cls, from, part) => `<circle data-i="${i}" class="${cls}" cx="22" cy="22" r="18" stroke-dasharray="${(part * c).toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-from * c).toFixed(2)}"/>`; const k = BOOKS[fy].rev / BOOKS[FYS[0]].rev; const lost = CREDIT.avail - CREDIT.claimed - CREDIT.open;
  let from = 0; const parts = [['Claimed', CREDIT.claimed, 'is-on'], ['Can still be claimed', CREDIT.open, 'is-watch'], ['Can’t be claimed', lost, 'is-lost']].map(([l, v, cls]) => ({ l, v, cls, w: v / CREDIT.avail }));
  return viz('credit', 'ring', 'GST credit for the year', 1, parts.map((p) => [p.l, lakh(p.v * k), null, p.w]), `<svg viewBox="0 0 44 44"><g transform="rotate(-90 22 22)">${parts.map((p, i) => { const a = arc(i, p.cls, from + 0.012, p.w - 0.024); from += p.w; return a; }).join('')}</g></svg>`); };
// Bank statements has no chart: bars, then month ticks, both needed explaining (Shreya). It is one event, so a tag
// says when and the line below says why (the business's own cheques, account short of money: the Bank page's own reason)
// One spoken sentence each, adding what the figure above leaves out (Shreya: "write human sentences, this is robotic")
const cards2 = () => { const B = book(fy); const up = moved(B.rev, book(prevOf(fy)).rev); const bounced = total(CHQ.bounced);
  return [
    // as in the frame (Shreya, 23 Dec: "I kinda like OG one"), after trying "54% from 5 buyers" here
    { t: 'Total sales', to: 'gst', viz: vizSales(), fig: rupees(B.rev), d: up, say: `A good year, but ${total(BUYERS.slice(0, 5).map((b) => b[1]))}% of sales came from just 5 buyers.`, ask: 'How can I grow my sales?' },
    // the year's credit scales with its sales, as on the GST page. "Unclaimed" (Shreya's word) is the GST page's ₹3.2 Lakh; half of it can still be claimed
    { t: 'Input tax credit', to: 'gst-itc', viz: vizCredit(), fig: lakh(CREDIT.uncl * (B.rev / BOOKS[FYS[0]].rev)), unit: 'unclaimed', say: `You can still claim ${lakh(CREDIT.open * (B.rev / BOOKS[FYS[0]].rev))} of this through your CA.`, ask: 'How can I claim my tax credit?' },
    { t: 'Bank statements', to: 'bank', viz: '<span class="dbd-chg dbd-gl__when is-watch">November</span>', fig: `${bounced}`, unit: 'cheques bounced', say: `Your account didn’t have enough money to clear them.`, ask: 'How can I avoid bounces?' },
  ]; };
const glanceCard2 = (g) => `<article class="dsk-card dbd-gl">
    <div class="dbd-gl__head"><div class="dbd-gl__own"><h3 class="dbd-gl__t"><button type="button" class="dbd-gl__open" data-act="open-rec" data-id="${g.to}">${g.t}</button></h3><p class="dbd-gl__fig">${g.fig}${g.unit ? ` ${g.unit}` : ''}${g.d ? change(g.d) : ''}</p></div><div class="dbd-gl__peek" aria-hidden="true"></div>${g.viz}</div>
    <p class="dbd-gl__say" data-ins="${g.to}"><span>${g.say}</span></p>
    <button type="button" class="dbd-gl__ask" data-act="mitra" data-ask="${g.ask}" aria-label="Ask AI Mitra: ${g.ask}"><img src="../../assets/img/ai-mitra.svg" width="16" height="16" alt=""><span>${g.ask}</span>${ic('alt-arrow-right')}</button>
  </article>`;
const glance = () => `<section class="dsk-sec dbd-glance" aria-labelledby="dbd-gl-t">
    <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dbd-gl-t">Business at a glance</h2>${yearPick('glance', 'Business at a glance')}</div>
    <div class="dsk-grid3">${cards2().map(glanceCard2).join('')}</div>
  </section>`;
function fySet(id) { // open one picker, or close; focus goes to the menu, then back to its button
  const was = fyOpen; fyOpen = id; ctx.render(false);
  ctx.app.querySelector(id ? '.dbd-fy .dsk-pop [aria-selected="true"]' : `[data-dact="fy"][data-id="${was}"]`)?.focus({ preventScroll: true });
}

/* ---------------- To-dos by AI Mitra: the third column beside Finance your business (Shreya, 18 Dec, layout L1) ----------------
   Compact rows so they fit one grid column under Your BMR: date tile, title, time left, and the one action. Sent rows stay in
   the list, marked, so the owner can see what went to the CA. */
// Clearer sizes (Shreya, 24 Dec: "the most AI", "not liking how busy", then "keep it simple: a KFS needs to be signed, GST returns
// need to be uploaded, bank statement is due for update… not overcrowded"): three jobs the owner does inside MSME47. Three equal lines
// stretched down the card read as unfinished ("what even is this ugly thing"), so the one due first leads, built like Subsidies and
// Loans beside it (label, line, button), and the other two are quiet rows. Each opens the screen where it gets done.
// Each shows the document it is about ("use some logo, some VD to indicate the to do item"): the KFS carries HDFC Bank's logo and a
// line to sign, which signs itself when the pointer is on the button; the bank statement carries SBI's. The dates are placeholders.
// Each has its own button ("this needs an action too"), so the title names the document and the button says what to do with it.
// GST's row opens the GST page, where the first visit's toast and the amber line add the missing returns.
const DO = [
  { title: 'Sign your KFS', when: 'Due tomorrow', cta: 'Review and sign', act: 'to-finance', id: 'kfs-doc' },
  { title: 'GST returns', when: 'Due 20 Dec', cta: 'Upload', doc: 'gst', act: 'open-rec', id: 'gst' },
  { title: 'Bank statement', when: 'Due 31 Dec', cta: 'Update', doc: 'bank', act: 'open-rec', id: 'bank-update' },
];
// the logo files carry white space round the mark, so each is cropped to it
const mark = (file, x, y, size, crop) => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${crop}"><image href="${ctx.FH(file)}" width="144" height="144"/></svg>`;
const doRow = (t) => `<li class="dbd-do" data-act="${t.act}" data-id="${t.id}">
    <svg class="dbd-doc dbd-doc--sm" width="36" height="44" viewBox="0 0 36 44" aria-hidden="true"><path class="dbd-doc__p" d="M5 .5h18.5l12 12V39a4.500 4.500 0 0 1-4.500 4.500H5A4.500 4.500 0 0 1 .5 39V5A4.500 4.500 0 0 1 5 .5Z"/><path class="dbd-doc__fold" d="M23.500 .5v8a4 4 0 0 0 4 4h8Z"/>
      ${t.doc === 'gst' ? '<text class="dbd-doc__w" x="18" y="27.500" text-anchor="middle">GST</text>' : mark('bob.png', 10, 14, 16, '26 26 92 92')}<path class="dbd-doc__l" d="M8 36h20"/></svg>
    <span class="dbd-do__tx"><b class="dbd-do__t">${t.title}</b><span class="dbd-do__when">${t.when}</span></span>
    ${ctx.btn(t.cta, t.act, { size: 'sm', variant: 'secondary', attrs: { 'data-id': t.id, 'aria-label': `${t.cta} ${t.title}` } })}
  </li>`;
const doNext = (t) => `<div class="dbd-next"><div class="dbd-next__tx"><p class="dbd-next__when">${t.when}</p><h3 class="dbd-next__t">${t.title}</h3></div>
    ${ctx.btn(t.cta, t.act, { size: 'sm', variant: 'secondary', iconRight: 'alt-arrow-right', attrs: { 'data-id': t.id } })}
    <svg class="dbd-doc dbd-next__doc" width="84" height="102" viewBox="0 0 84 102" role="img" aria-label="Key Fact Statement from HDFC Bank"><path class="dbd-doc__p" d="M8 .5h55.500l20 20V94a7.500 7.500 0 0 1-7.500 7.500H8A7.500 7.500 0 0 1 .5 94V8A7.500 7.500 0 0 1 8 .5Z"/><path class="dbd-doc__fold" d="M63.500 .5v14a6 6 0 0 0 6 6h14Z"/>
      ${mark('hdfc.svg', 11, 11, 22, '35 35 74 74')}
      <path class="dbd-doc__l" d="M11 45h62M11 54h62M11 63h38"/><rect class="dbd-doc__box" x="8" y="72" width="68" height="22" rx="4"/><path class="dbd-doc__line" d="M14 88.500h56"/><path class="dbd-doc__sign" pathLength="1" d="M17 85c3-9 7-11 7-6s-4 8-2 7 6-9 8-8-2 7 1 7 4-6 7-6 0 6 3 6 5-7 8-6 0 5 4 5 6-2 10-4"/></svg></div>`;
const todoList = () => ctx.TODOS;
const todoRow = (t) => { const sent = ctx.S.sent.has(t.id); return `<li class="dbd-todo ${t.urgent && !sent ? 'is-urgent' : ''} ${sent ? 'is-sent' : ''}">
    <span class="db-todo__date"><b>${t.day}</b><small>${t.mon}</small></span>
    <span class="dbd-todo__t"><b>${t.title}</b><small class="${sent ? 'is-sent' : t.urgent ? 'is-urgent' : ''}">${sent ? 'Sent to your CA' : t.due}</small></span>
    ${sent ? '' : ctx.btn('Send to CA', 'send-ca', { size: 'sm', variant: HIER && t.urgent ? 'primary' : 'secondary', attrs: { 'data-id': t.id, 'aria-label': `Send ${t.title} to your CA` } })}
  </li>`; };
const todos = () => { const left = FRAME ? 0 : todoList().filter((t) => !ctx.S.sent.has(t.id)).length; return `<section class="dsk-sec dbd-todos" aria-labelledby="dbd-todos-t">
    <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dbd-todos-t">${FRAME ? 'Needs action' : 'To-dos'}${left ? `<span class="dsk-count dsk-sec__count">${left}</span>` : ''}</h2>
      ${FRAME ? '' : `<p class="dbd-by"><img src="../../assets/img/ai-mitra.svg" width="16" height="16" alt="">By AI Mitra</p>`}</div>
    <div class="dsk-card dbd-todos__card">${FRAME ? doNext(DO[0]) : ''}<ul class="dbd-todos__list">${FRAME ? DO.slice(1).map(doRow).join('') : todoList().map(todoRow).join('')}</ul></div>
  </section>`; };

/* ---------------- Finance your business (was Money for your business): Shreya's card (Figma 1399:4330, 18 Dec) plus a trust line and a CTA ----------------
   3D art, name, label, amount; the trust line is the logos (who stands behind the money) and a count in words; then the one CTA. */
const FIN = () => [
  { name: 'Subsidies', lbl: 'Get assistance up to', amt: '₹2.58 Crore', art: 'banner-bank.png', artW: 50, trust: '10 official government subsidies', logos: ['img/logo-gsem.png', ctx.FH('sub/logo-msme.png'), ctx.FH('sub/logo-agujarat.png')], more: 7, cta: 'See all subsidies', id: 'subsidies' },
  { name: 'Loans', lbl: 'Borrow up to', amt: '₹50 Lakh', art: 'banner-cash.png', artW: 48, trust: 'Public & Private Sector Banks', logos: [ctx.FH('sidbi.png'), ctx.FH('hdfc.svg'), ctx.FH('bob.png'), ctx.FH('sbi.png')], more: 1, cta: 'See all offers', id: 'offers' },
];
const finCard = (f) => `<article class="dsk-card dbd-fin"${FRAME ? ` data-act="to-finance" data-id="${f.id}"` : ''}>
    <img class="dbd-fin__art" src="img/${f.art}" width="${f.artW}" height="40" alt="">
    <h3 class="dbd-fin__t">${f.name}</h3>
    <div class="dbd-fin__amt"><p>${f.lbl}</p><b>${f.amt}</b></div>
    <div class="dbd-fin__foot"><p class="dbd-fin__seal"><span class="dbd-fin__logos">${f.logos.map((l) => `<img src="${l}" alt="">`).join('')}</span>${f.trust}</p>${ctx.btn(f.cta, 'to-finance', { size: 'sm', variant: 'secondary', iconRight: 'alt-arrow-right', attrs: { 'data-id': f.id } })}</div>
  </article>`;
const money = () => `<section class="dsk-sec dbd-money" aria-labelledby="dbd-money-t">
    <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dbd-money-t">Finance your business</h2></div>
    <div class="dsk-grid2">${FIN().map(finCard).join('')}</div>
  </section>`;

/* ---------------- My loans (Shreya, 23 Dec: "missing… My Loans entry point"): what the business already owes, above what it
   could borrow next. One card of three facts, as in the hero; labels and figures are My loans' own (js/books.js). ---------------- */
const myLoans = () => {
  const owed = total(LOANS.map((l) => l.owed)); const free = total(LOANS.map((l) => (l.limit ? l.limit - l.owed : 0)));
  const next = LOANS.filter((l) => l.emi).sort((a, b) => (a.day < TODAY_D) - (b.day < TODAY_D) || a.day - b.day)[0]; const due = dueOn(next.day);
  const inLakh = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
  // Active loans leads the row (Shreya, 24 Dec), so the title drops its count: the same number twice
  const facts = [['Active loans', LOANS.filter((l) => l.owed > 0).length], ['Total outstanding', inLakh(owed)], ['Next EMI', `₹${next.emi.toLocaleString('en-IN')}`, due === 'Today' ? 'Due today' : `Due ${due}`], ['Available credit limit', inLakh(free)]];
  return `<section class="dsk-sec dbd-ml-sec" aria-labelledby="dbd-ml-t">
    <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dbd-ml-t">My loans</h2><button type="button" class="btn btn--link dsk-viewall" data-act="to-finance" data-id="mine" aria-label="View all my loans"><span>View all</span>${ic('alt-arrow-right')}</button></div>
    <div class="dsk-card dbd-ml" data-act="to-finance" data-id="mine">${facts.map(([l, v, d]) => `<div class="dbd-ml__f"><p class="dbd-ml__l">${l}</p><p class="dbd-ml__v">${v}${d ? `<span class="dbd-chg dbd-ml__due is-watch">${d}</span>` : ''}</p></div>`).join('')}</div>
  </section>`; };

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
    <div class="dsk-sec__head"><div><h2 class="dsk-sec__title" id="dbd-net-t">Your network</h2><p class="dbd-sec__sub">1,240 textile businesses in Gujarat are on MSME47. 14 could be buyers or suppliers for you.</p></div>${`<button type="button" class="btn btn--link dsk-viewall" data-act="to-discovery"><span>View all</span>${ic('alt-arrow-right')}</button>`}</div>
    <div class="dsk-grid3">${NET3().map(netCard).join('')}</div>
  </section>`;

/* ---------------- Clearer order (22 Dec, for review): To-dos and the rank swap places ----------------
   Same cards on the same grid. Each takes the title style of the row it moves to: in the card beside the hero, above it below. */
const todosTop = () => { const left = ctx.TODOS.filter((t) => !ctx.S.sent.has(t.id)).length; return `<section class="dsk-cmr dbd-todos dbd-todos--top dbd-todos__card" aria-labelledby="dbd-todos-t">
    <header class="dsk-cmr__head"><h2 class="dsk-cmr__title" id="dbd-todos-t">To-dos${left ? `<span class="dsk-count">${left}</span>` : ''}</h2><p class="dbd-by"><img src="../../assets/img/ai-mitra.svg" width="16" height="16" alt="">By AI Mitra</p></header>
    <ul class="dbd-todos__list">${ctx.TODOS.map(todoRow).join('')}</ul>
  </section>`; };
const rankSec = () => `<section class="dsk-sec dbd-rank-sec" aria-labelledby="dbd-bmr-t">
    <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dbd-bmr-t">${ctx.ui.bmrLogo()}<button type="button" class="dsk-info" data-act="breakdown" aria-label="Score breakdown">${ic('info-circle', 16)}</button></h2></div>
    <div class="dbd-rank">${bmrCard().replace(/<header[\s\S]*?<\/header>/, '').replace('<section', '<div').replace('</section>', '</div>').replace(' aria-labelledby="dbd-bmr-t"', '').replace('</button></div>', '</button><p class="dsk-cmr__date">Updated every month</p></div>')}</div>
  </section>`;

/* ---------------- Page ---------------- */
function page() {
  const { S } = ctx;
  return `<section class="screen dsk dbd ${S.dskNav ? 'is-collapsed' : ''}">
    ${sidebar()}
    <div class="dsk-main body">
      ${topbar()}
      ${LAYOUT === 'mercury' ? merc.content() : `<div class="dsk-page dbd-page ${FRAME ? 'dbd-page--frame' : ''}">
        ${FRAME ? `<h1 class="dsk-head__title">Welcome, ${ctx.BIZ}</h1>` : `<div class="dsk-head dbd-head"><p class="dbd-head__date">Saturday, 12 December</p><h1 class="dsk-head__title">Welcome, ${ctx.BIZ}</h1></div>`}
        ${LAYOUT === 'order' ? `<div class="dsk-row">${hero()}${todosTop()}</div>
        <div class="dbd-pair">${money()}${rankSec()}</div>` : `<div class="dsk-row">${FRAME ? hero2() : hero()}${bmrCard()}</div>${FRAME ? glance() + myLoans() : ''}
        <div class="dbd-pair">${money()}${todos()}</div>`}
        ${network()}
      </div>`}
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
  if (!drawn) setTimeout(() => { drawn = true; }, 900);
  const B = book(fy); const TELL = { gst: () => say.sales({ fy, total: B.rev }), 'gst-itc': () => say.credit({ fy, k: B.rev / BOOKS[FYS[0]].rev }), bank: () => say.bounces({ n: total(CHQ.bounced), wrote: total(CHQ.got) }) };
  liven(ctx.app, [...ctx.app.querySelectorAll('.dbd-gl__say')].map((el) => ({ id: el.dataset.ins, el, box: el, say: TELL[el.dataset.ins] })));
  const m = ctx.app.querySelector('.dsk-modal');
  if (!m) modalFor = null; else if (modalFor !== ctx.S.sheet) { modalFor = ctx.S.sheet; m.focus({ preventScroll: true }); }
  shownSheet = ctx.S.sheet || null;
}

/* ---------------- Desktop-only controls ---------------- */
function onClick(e) {
  const el = e.target.closest('[data-dact]'); if (!el) { if (fyOpen && !e.target.closest('.dsk-pop')) { fyOpen = null; ctx.render(false); } return; }
  const act = el.dataset.dact;
  if (act === 'pal-open') palOpen();
  else if (act === 'pal-close') { if (e.target === el) palClose(); }
  else if (act === 'pal-go') palGo(+el.dataset.id);
  else if (act === 'nav-toggle') { ctx.S.dskNav = !ctx.S.dskNav; ctx.render(false); }
  else if (act === 'fy') fySet(fyOpen === el.dataset.id ? null : el.dataset.id);
  else if (act === 'fy-set') { fy = el.dataset.id; fySet(null); }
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
  if (fyOpen) { // the year menu: arrows move, Escape and Tab close
    const os = [...ctx.app.querySelectorAll('.dbd-fy .dsk-pop__opt')]; const i = os.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fySet(null); } else if (e.key === 'Tab') fySet(null);
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); os[(i + (e.key === 'ArrowDown' ? 1 : os.length - 1)) % os.length]?.focus(); }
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
  if (FRAME) {
    mountViz(ctx.app); document.querySelectorAll('.pres a:is([data-jump="breakdown"], [data-jump="done"])').forEach((a) => a.setAttribute('hidden', '')); // no drawer and nothing sent to a CA here, so no steps for them
    ctx.app.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target.matches('.dbd-bmr .dsk-info')) e.target.blur(); }); // Esc hides the tip
  }
  ctx.app.addEventListener('input', (e) => { if (e.target.matches('[data-pal-input]')) { pal.q = e.target.value; pal.i = 0; palRefresh(); } });
  document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (ctx.S.dskPal) palClose(); else palOpen(); } });
  if (LAYOUT === 'mercury') merc.mount(ctx, { mitraRow, FIN, NET3, w: CANVAS.w });
  fit(); window.addEventListener('resize', fit);
  return { screen: page, overlay, after };
}
