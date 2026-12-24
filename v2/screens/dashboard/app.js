// Dashboard · the platform's Home (mobile), 16 Dec.
// Rebuilt in the kit from the BMR dashboard prototype (dashboard-intro-opl / opl-bmr-intro, 11 Dec, Figma image slices)
// and its markup version (bmr-home-proto, 4 Dec): Welcome header, the BMR badge with "To maintain your rank", Score
// breakdown, Business at a glance, To-dos by AI Mitra, Money for your business, Your network.
// Figures follow the rest of the prototype, so one story holds across hubs: Finance Hub's "Get assistance up to
// ₹1.27 Crore" and "Get a loan up to ₹50 Lakh" (the image slices said ₹12 crore and ₹12 lakhs), Discovery Hub's
// businesses, and the prototype's today, 12 Dec 2026. The shell (sky, header, sheets, nav, toast, BMR badge) is Finance
// Hub's; js/shell.js connects the footer to the other hubs and opens AI Mitra.
import * as ui from '../../js/ui.js';
import { icon } from '../../js/icons.js';
import { init } from '../../js/core.js';
import { liven } from '../../js/insight.js';
import * as say from '../../js/insight-copy.js';

init();
const app = document.getElementById('app');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = ui.esc;
const asset = (p) => new URL(p, import.meta.url).href;
const FH = (p) => asset(`../loan-application/img/${p}`);
const DH = (n) => asset(`../discovery-hub/img/p/${String(n).padStart(2, '0')}.jpg`);
// Desktop (?view=desktop, 17 Dec): the same state, data and actions, drawn by desktop.js (Finance Hub's pattern)
const DESK = document.documentElement.dataset.view === 'desktop';
let desk = null; // the desktop renderer, mounted at the end of this file
// Other hubs in the same link, in the view on screen (Finance Hub has both views; Discovery's desktop is its own page)
const hub = (h, hash) => `${asset(`../${h}/`)}${DESK && ['loan-application', 'business'].includes(h) ? '?view=desktop' : ''}#${hash}`;
const discovery = (hash) => (DESK ? asset(`../discovery-desktop/#${hash}`) : hub('discovery-hub', hash));

/* ---------------- Data ---------------- */
const BIZ = 'Ratan Fabrics';
const TIPS = [['bill-list', 'File every GST return by its due date'], ['wallet-money', 'Keep a steady cash flow'], ['calendar', 'Keep paying your EMIs on time']];
// Prototype today: 12 Dec 2026. Nearest first.
const TODOS = [
  { id: 'tax', day: '15', mon: 'Dec', title: 'Pay advance tax', sub: '3rd instalment · interest if late', due: 'Due in 3 days', urgent: true },
  { id: 'licence', day: '31', mon: 'Dec', title: 'Renew trade licence', sub: 'Renewal costs more after the due date', due: 'In 19 days' },
  { id: 'gstr1', day: '11', mon: 'Jan', title: 'File GSTR-1', sub: 'Filing late adds a fine for every day', due: 'In 30 days' },
];
const GLANCE = [
  { tone: 'blue', art: 'rupee-coin.png', tag: 'Revenue', figs: [['₹4.2 Crore', '', ['up', '12%']]], sub: 'Last 12 months · from GST returns', insight: 'Your sales usually dip in March. Plan your cash ahead.', cta: 'See monthly sales' },
  { tone: 'amber', art: 'bank.png', tag: 'Bank summary', figs: [['₹42 Lakh', 'Received'], ['₹39 Lakh', 'Paid']], insight: 'Your biggest payment in November was ₹18 Lakh, to Shah Yarns.', cta: 'See payments' },
  { tone: 'green', art: 'piggy.png', tag: 'Average balance', figs: [['₹6.1 Lakh', '', ['down', '8%']]], sub: 'Last 6 months · from bank statements', insight: 'Sales are up but cash is down. Buyers may be paying you later.', cta: 'See monthly balance' },
];
// Discovery Hub's businesses (screens/discovery-hub, B): the first is its demo profile
const NET = [
  { id: 'sundar', name: 'Sundar Textiles Co.', loc: 'Mumbai, Maharashtra', exp: '9 years', sector: 'Silk weaving', logo: 17, covers: [49, 36, 52], more: 4, note: 'Sells silk fabric across Gujarat and Maharashtra.' },
  { id: 'cottonking', name: 'Cotton King Mills', loc: 'Ahmedabad, Gujarat', exp: '18 years', sector: 'Cotton fabric', logo: 3, covers: [0, 1, 2], more: 6, note: 'Makes cotton fabric in Ahmedabad, 260 km from your unit.' },
];
// Mobile's network cards are the BMR intro's own (18 Dec, "not accurate to the original in assets and treatment"):
// its businesses, logos and product photos, cut from the original's Figma export (img/orig). Desktop keeps NET.
const OG = (f) => asset(`img/orig/${f}`);
const NET_M = [
  { id: 'vijay', name: 'Vijay Shirts', loc: 'Kolkata, India', exp: '9+ years', sector: 'Textile - Shirts', logoSrc: OG('logo-vijay.png'), photos: [OG('p1.jpg'), OG('p2.jpg'), OG('p3.jpg')], more: 4, note: 'Buys cotton poplin regularly. Their unit is 40 km from yours.' },
  { id: 'cheapjack', name: 'Cheap Jack', loc: 'Hyderabad, India', exp: '9+ years', sector: 'Textile - Shirts', logoSrc: OG('logo-cheapjack.png'), photos: [OG('p4.jpg'), OG('p5.jpg'), OG('p6.jpg')], more: 4, note: 'Buys cotton poplin regularly. Their unit is 40 km from yours.' },
];
// One record needs a look, as BMR insights says (Shreya, 20 Dec): GST late filing. Cash credit use is Finance Hub's bureau rank, not BMR's.
const RECORDS = [['bill-list', 'GST returns', '3 of 28 returns filed late this year', false], ['buildings', 'Bank statements', 'More money in than out, 6 months running', true], ['document-text', 'Income tax returns', 'Filed on time', true], ['round-graph', 'Credit bureau report', 'Every EMI paid on time', true]];

/* ---------------- State and routing ---------------- */
// the BMR badge fills in once per tab, on the first view; coming back to the Dashboard doesn't play it again
const seenReveal = () => { try { return sessionStorage.getItem('opl-bmr-revealed') === '1'; } catch (_) { return false; } };
const fresh = () => ({ route: 'home', sheet: null, tipsOpen: !DESK, tip: 0, todo: 0, sent: new Set(), asked: new Set(), revealed: seenReveal(), toast: null });
let S = fresh();
let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const PRESETS = {
  home: () => ({}),
  reveal: () => ({ revealed: false }),
  tips: () => ({ tipsOpen: true, tipsPinned: true }),
  breakdown: () => ({ sheet: 'breakdown' }),
  todos: () => (DESK ? {} : { sheet: 'todos' }), // desktop lists every to-do on the page
  done: () => ({ sent: new Set(TODOS.map((t) => t.id)) }), // all sent to the CA: the caught-up state
};
if (DESK) PRESETS.tips = () => ({}); // desktop shows the tips open, in the hero
if (DESK && window.OPL_LAYOUT === 'sizes') { PRESETS.breakdown = () => ({}); PRESETS.done = () => ({}); } // Clearer sizes has no breakdown drawer: the rank opens BMR insights
const currentJump = () => (S.sheet === 'breakdown' ? 'breakdown' : S.sheet === 'todos' ? 'todos' : S.sent.size === TODOS.length ? 'done' : 'home'); // the tips are open on arrival (the original's bubble), so they're part of home

/* ---------------- Atoms (Finance Hub's shell) ---------------- */
const status = () => '<div class="status" aria-hidden="true"><span>9:41</span><span class="status__icons"><i></i><i></i><i></i></span></div>';
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
const sky = () => `<div class="skytop" aria-hidden="true"><i class="cloud cloud--r" style="${drift(106, 702 / 850)}"></i><i class="cloud cloud--l" style="${drift(85, 182 / 682)}"></i></div>`;
const hbtn = (name, label, act = 'soon') => `<button type="button" class="hbtn" data-act="${act}" aria-label="${label}">${icon(name, 18)}</button>`;
const btn = (label, act, o = {}) => ui.button({ label, size: o.size || 'md', variant: o.variant || 'primary', iconLeft: o.iconLeft, iconRight: o.iconRight, block: o.block, className: o.className, attrs: { 'data-act': act, ...(o.attrs || {}) } });
const mitra = () => ui.aiMitra().replace('class="ai-mitra"', 'class="ai-mitra" data-act="mitra"');
const NAV = [['home', 'Home', 'home-angle'], ['business', 'Business', 'shop'], ['finance', 'Finance', 'case-rupee'], ['grow', 'Discover', 'global']];
const nav = () => `<div class="fnav-fade" aria-hidden="true"></div><nav class="fnav glass-nav" data-nav="main" data-at="0" style="--at:0" aria-label="Main"><span class="fnav__blob" aria-hidden="true"></span><div class="fnav__items">${NAV.map(([r, l, i]) => `<button type="button" data-act="nav" data-to="${r}"${r === 'home' ? ' aria-current="page"' : ''}>${icon(r === 'home' ? `${i}-bold` : i, 20)}<span>${l}</span></button>`).join('')}</div></nav>`;
const bmrBadge = () => `<div class="bmr ${S.revealed || reduced ? '' : 'is-pending'}" role="img" aria-label="BMR 1, excellent"><span class="bmr__badge"><span class="bmr__crop bmr__crop--mono"><img src="${FH('bmr/hex.webp')}" alt=""></span><span class="bmr__crop bmr__crop--col"><img src="${FH('bmr/hex.webp')}" alt=""></span><span class="bmr__shine"></span><img class="bmr__n" src="${FH('bmr/1.svg')}" alt=""><span class="bmr__w">BMR</span></span><span class="bmr__pill">Excellent</span></div>`;

/* ---------------- Sections ---------------- */
const WALLET = () => `<img src="${OG('wallet-money.svg')}" alt="" width="16" height="16">`; // the Figma's own icon (Hand-Offs 16:1870)
const tipsCard = () => `<div class="db-tips ${S.tipsOpen ? 'is-open' : ''}">
    <svg class="db-tips__notch" width="36" height="12" viewBox="0 -.5 35.102 11.6" aria-hidden="true"><path class="db-tips__notch-fill" d="M0 11.043C4.104 11.043 8.024 9.34 10.825 6.341L16.198.588C16.93-.196 18.172-.196 18.904.588L24.277 6.341C27.078 9.34 30.998 11.043 35.102 11.043V12.6H0Z"/><path class="db-tips__notch-line" d="M0 11.043C4.104 11.043 8.024 9.34 10.825 6.341L16.198.588C16.93-.196 18.172-.196 18.904.588L24.277 6.341C27.078 9.34 30.998 11.043 35.102 11.043" fill="none"/></svg>
    <button type="button" class="db-tips__head" data-act="tips" aria-expanded="${S.tipsOpen}"><span>To maintain your rank</span>${icon('alt-arrow-down', 16)}</button>
    <ul class="db-tips__list">${TIPS.map(([ic, t], i) => `<li class="${i === S.tip ? 'is-on' : ''}" style="--i:${i}"><span class="db-tips__i">${DESK ? icon(ic, 16) : WALLET()}</span><span>${t}</span></li>`).join('')}</ul>
  </div>`;
const hero = () => `<section class="db-hero">
    ${bmrBadge()}
    <h2 class="db-hero__t">Great rank, ${BIZ}!</h2>
    ${tipsCard()}
    ${btn('Score breakdown', 'breakdown', { iconRight: 'alt-arrow-right', block: true, className: 'db-hero__cta' })}
  </section>`;
const delta = ([dir, v]) => `<span class="db-delta db-delta--${dir}" aria-label="${dir} ${v}"><svg width="10" height="8" viewBox="0 0 10 8" aria-hidden="true"><path d="${dir === 'up' ? 'M5 0 10 8H0z' : 'M5 8 0 0h10z'}" fill="currentColor"/></svg>${v}</span>`;
const glanceCard = (g, i) => `<article class="db-glance db-glance--${g.tone}" style="--i:${i}">
    <div class="db-glance__well">
      <img class="db-glance__art" src="${asset(`img/${g.art}`)}" alt="">
      <span class="db-glance__tag">${g.tag}</span>
      <div class="db-glance__figs">${g.figs.map(([f, l, d]) => `<div><span class="db-glance__fig">${f}${d ? delta(d) : ''}</span>${l ? `<span class="db-glance__sub">${l}</span>` : ''}</div>`).join('')}</div>
      ${g.sub ? `<span class="db-glance__sub">${g.sub}</span>` : ''}
    </div>
    <p class="db-glance__ins">${g.insight}</p>
    ${btn(g.cta, 'glance', { variant: 'outline', block: true, attrs: { 'data-id': g.tag } })}
  </article>`;
const open = () => TODOS.filter((t) => !S.sent.has(t.id));
const todoCard = (t, front) => `<div class="db-todo ${t.urgent ? 'is-urgent' : ''} ${front ? 'is-front' : ''}" ${front ? '' : 'inert'}>
    <span class="db-todo__due">${t.due}</span>
    <div class="db-todo__top"><span class="db-todo__date"><b>${t.day}</b><small>${t.mon}</small></span><span class="db-todo__t"><b>${t.title}</b><small>${t.sub}</small></span></div>
    <div class="db-todo__acts">${btn('Send to CA', 'send-ca', { iconRight: 'alt-arrow-right', attrs: { 'data-id': t.id }, className: 'grow' })}${btn('Later', 'todo-later', { variant: 'outline' })}</div>
  </div>`;
// The deck, as the original (BMR intro v3): every card is in place; the front one leaves and the next comes in over two
// plain card edges that never change, so nothing is drawn again and nothing flickers
const deckHtml = () => { const list = open(); if (!list.length) return ''; const f = S.todo % list.length;
  return `<div class="db-deck"><span class="db-deck__under db-deck__under--2" aria-hidden="true"></span><span class="db-deck__under db-deck__under--1" aria-hidden="true"></span>${list.map((t, i) => todoCard(t, i === f)).join('')}</div>`; };
const todos = () => {
  const list = open();
  return `<section class="db-sec db-todos">
    <p class="db-ai">To-dos by AI Mitra</p>
    <h2 class="db-lead">${list.length ? `${list.length === 1 ? '1 deadline is' : `${list.length} deadlines are`} coming up. Missing them adds a fine or interest.` : 'You’re all caught up. Your CA has your deadlines.'}</h2>
    ${deckHtml()}
    <div class="db-viewall">${ui.button({ label: `View all ${TODOS.length}`, variant: 'link', iconRight: 'alt-arrow-right', className: 'btn--link-dark', attrs: { 'data-act': 'todos' } })}</div>
  </section>`;
};
const logoStack = (srcs, more) => `<div class="db-logos"><span>${srcs.map((s) => `<img src="${s}" alt="">`).join('')}</span><em>+ ${more}</em></div>`;
const money = () => `<section class="db-money">
    <div class="db-money__art" aria-hidden="true"><img src="${asset('img/building.webp')}" alt=""></div>
    <h2 class="db-money__t">Money for your business</h2>
    <div class="db-rail">
      <article class="db-fin">
        <span class="db-kind">${icon('wallet-2', 16)}Subsidies</span>
        <div class="db-fin__amt"><small>Get assistance up to</small><b>₹2.58 Crore</b></div>
        ${logoStack([FH('sub/logo-msme.png'), asset('img/logo-gsem.png'), FH('sub/logo-agujarat.png'), FH('sidbi.png')], 6)}
        <p class="db-fin__proof">800+ businesses found subsidies through MSME47</p>
        ${btn('See all subsidies', 'to-finance', { iconRight: 'alt-arrow-right', block: true, attrs: { 'data-id': 'subsidies' } })}
      </article>
      <article class="db-fin">
        <span class="db-kind">${icon('wallet-2', 16)}Loans</span>
        <div class="db-fin__amt"><small>Borrow up to</small><b>₹50 Lakh</b></div>
        ${logoStack([FH('sidbi.png'), FH('hdfc.svg'), FH('bob.png'), FH('sbi.png')], 1)}
        <p class="db-fin__proof">1,200+ businesses applied for loans through MSME47</p>
        ${btn('See all offers', 'to-finance', { iconRight: 'alt-arrow-right', block: true, attrs: { 'data-id': 'offers' } })}
      </article>
    </div>
  </section>`;
const netCard = (b) => `<article class="db-net" role="link" tabindex="0" data-act="open-biz" data-id="${b.id}" aria-label="${esc(b.name)}, ${esc(b.loc)}">
    <div class="db-net__id"><img src="${b.logoSrc || DH(b.logo)}" alt=""><span><b>${esc(b.name)}</b><small>${esc(b.loc)}</small></span></div>
    <div class="db-net__figs"><span><small>Experience</small><b>${b.exp}</b></span><span><small>Industry</small><b>${b.sector}</b></span></div>
    <div class="db-net__ph">${(b.photos || b.covers.map(DH)).map((c) => `<img src="${c}" alt="">`).join('')}<span>+${b.more}</span></div>
    <p class="db-net__note">${b.note}</p>
    <div class="db-net__acts">${S.asked.has(b.id) ? btn('Request sent', 'noop', { variant: 'secondary', iconLeft: 'check-circle', className: 'grow' }) : btn('Connect', 'connect', { iconLeft: 'user-plus', attrs: { 'data-id': b.id }, className: 'grow' })}<button type="button" class="db-net__msg" data-act="open-biz" data-id="${b.id}" aria-label="Message ${esc(b.name)}">${icon('chat-round-line', 18)}</button></div>
  </article>`;
const network = () => `<section class="db-sec">
    <p class="db-kicker">Your network</p>
    <h2 class="db-lead">1,240 textile businesses in Gujarat are on MSME47</h2>
    <div class="db-peers"><span>${[OG('logo-vijay.png'), OG('logo-cheapjack.png'), DH(17), DH(11)].map((u) => `<img src="${u}" alt="">`).join('')}</span><p>14 could be buyers or suppliers for you</p></div>
  </section>
  <div class="db-rail db-rail--net">${NET_M.map(netCard).join('')}</div>`;

const SCREENS = {
  home: () => `<section class="screen db-home ${S.entered ? '' : 'is-entering'}">
    ${sky()}${status()}
    <header class="hdr on-sky"><div class="grow" style="min-width:0"><h1 class="hdr__title">Welcome!</h1></div>${hbtn('bell', 'Notifications')}${hbtn('headphones-round', 'Talk to an expert')}<button type="button" class="hdr__avatar" data-act="soon" aria-label="Your profile"><img src="${OG('avatar.png')}" alt=""></button></header>
    <div class="body on-sky">
      ${hero()}
      <section class="db-sec"><h2 class="db-h">Business at a glance</h2></section>
      <div class="db-rail db-rail--glance">${GLANCE.map(glanceCard).join('')}</div>
      ${todos()}
      ${money()}
      ${network()}
      <div class="spacer-nav"></div>
    </div>
    <div class="mitra-wrap">${mitra()}</div>
    ${nav()}
  </section>`,
};
const SHEETS = {
  breakdown: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">Score breakdown</h2><p>Your Bharat MSME Rank is 1. The closer to 1, the better.</p></div>
    <ul class="db-recs">${RECORDS.map(([ic, t, s, ok]) => `<li class="${ok ? '' : 'is-warn'}"><span class="db-recs__i">${icon(ic, 20)}</span><span class="grow"><b>${t}</b><small>${s}</small></span>${icon(ok ? 'check-circle' : 'danger-circle', 20)}</li>`).join('')}</ul>
    <p class="db-src">From your GST returns, bank statements, income tax returns and credit bureau report. Updated every month.</p>
    ${mitraAsk('How can I improve my BMR?')}`,
  todos: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">To-dos by AI Mitra</h2><p>Your tax and licence deadlines, nearest first.</p></div>
    <ul class="db-tlist">${TODOS.map((t) => `<li><span class="db-todo__date"><b>${t.day}</b><small>${t.mon}</small></span><span class="grow"><b>${t.title}</b><small>${S.sent.has(t.id) ? 'Sent to your CA' : t.due}</small></span>${S.sent.has(t.id) ? icon('check-circle', 20) : btn('Send to CA', 'send-ca', { size: 'sm', variant: 'secondary', attrs: { 'data-id': t.id } })}</li>`).join('')}</ul>`,
};

// AI Mitra's suggested question: Finance Hub's card (lov-ask), its markup and reveal, so every hub asks the same way
const mitraAsk = (q) => `<button type="button" class="lov-ask" data-act="mitra" data-ask="${q}" aria-label="Ask AI Mitra: ${q}"><img class="lov-ask__mark" src="${asset('../../assets/img/ai-mitra.svg')}" width="18" height="18" alt=""><span class="grow">${q}</span>${icon('arrow-right', 16)}</button>`;
function askReveal() { // fill and shine once it's on screen, as in Finance Hub
  const rows = app.querySelectorAll('.lov-ask:not(.is-in)'); if (!rows.length) return;
  if (reduced || !('IntersectionObserver' in window)) { rows.forEach((el) => el.classList.add('is-in', 'is-done')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.8 });
  rows.forEach((el) => io.observe(el));
}

/* ---------------- Render ---------------- */
let prevSheet = null;
function render(resetTimers = true) {
  if (resetTimers) clearTimers();
  const body = app.querySelector('.body'); const scroll = !resetTimers && body ? body.scrollTop : 0;
  const rails = [...app.querySelectorAll('.db-rail')].map((r) => r.scrollLeft);
  let html = desk ? desk.screen() : SCREENS[S.route]();
  if (!resetTimers) html = html.replace('class="screen', 'class="screen is-still');
  const sh = S.sheet && desk ? desk.overlay(S.sheet) : S.sheet ? `<div class="sheet-scrim ${prevSheet === S.sheet ? 'is-still' : ''}" data-act="scrim"><div class="sheet db-sheet" role="dialog" aria-modal="true">${SHEETS[S.sheet]()}</div></div>` : '';
  app.innerHTML = html + sh;
  const scr = app.querySelector('.screen'); const nv = scr.querySelector('.fnav'); scr.after(...[scr.querySelector('.fnav-fade'), nv].filter(Boolean));
  if (scroll) app.querySelector('.body').scrollTop = scroll;
  app.querySelectorAll('.db-rail').forEach((r, i) => { if (rails[i]) r.scrollLeft = rails[i]; });
  prevSheet = S.sheet;
  renderToast();
  const cur = currentJump(); if (location.hash.slice(1) !== cur && location.hash.slice(1) !== 'reveal') history.replaceState(null, '', `${location.search}#${cur}`);
  document.querySelectorAll('[data-jump]').forEach((a) => { if (a.dataset.jump === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  document.querySelector('.pres')?.sync?.();
  after(resetTimers);
}
function renderToast() {
  app.querySelector('.toast-app')?.remove(); const t = S.toast; if (!t) return;
  app.insertAdjacentHTML('beforeend', `<div class="toast-app is-still" role="status"><span class="itile">${icon('check-circle', 16)}</span><span>${esc(t)}</span></div>`);
  clearTimeout(renderToast.t); renderToast.t = setTimeout(() => { const el = app.querySelector('.toast-app'); if (!el) return; el.classList.add('is-leaving'); setTimeout(() => { if (S.toast === t) { S.toast = null; el.remove(); } }, 240); }, 2400);
}
const toast = (t) => { S.toast = t; renderToast(); };
let tipTimer = null; let deckTimer = null; let deckHold = false;
// open or fold the bubble: the list's height eases between the two, so the cards below move with it
function setTips(open) {
  S.tipsOpen = open; const box = app.querySelector('.db-tips'); const ul = box?.querySelector('.db-tips__list'); if (!box || !ul) return;
  const h0 = ul.offsetHeight; box.classList.toggle('is-open', open); box.querySelector('.db-tips__head')?.setAttribute('aria-expanded', String(open));
  if (reduced) return; const h1 = ul.offsetHeight; ul.style.height = `${h0}px`; void ul.offsetHeight; ul.style.height = `${h1}px`;
  ul.addEventListener('transitionend', function end(e) { if (e.propertyName !== 'height') return; ul.style.height = ''; ul.removeEventListener('transitionend', end); });
}
// the front card leaves to one side with a tilt; the next comes in from the other
let deckBusy = false;
function shuffle(dir) {
  const deck = app.querySelector('.db-deck'); const list = open(); if (!deck || list.length < 2 || deckBusy) return;
  const cards = [...deck.querySelectorAll('.db-todo')]; const f = S.todo % list.length; const n = (f + (dir > 0 ? 1 : list.length - 1)) % list.length;
  const cur = cards[f]; const nxt = cards[n];
  const done = () => { S.todo = n; cards.forEach((c, i) => { c.style.transition = ''; c.style.transform = ''; c.style.opacity = ''; c.classList.toggle('is-front', i === n); c.toggleAttribute('inert', i !== n); c.classList.remove('is-coming'); }); deckBusy = false; };
  if (reduced) return done();
  deckBusy = true;
  nxt.classList.add('is-coming'); nxt.style.transition = 'none'; nxt.style.opacity = '0'; nxt.style.transform = `translateX(${dir * 16}px) scale(.97)`; void nxt.offsetWidth;
  cur.style.transition = 'transform 420ms cubic-bezier(.3,0,.2,1), opacity 300ms ease'; cur.style.transform = `translateX(${-dir * 320}px) rotate(${-dir * 4}deg)`; cur.style.opacity = '0';
  nxt.style.transition = 'transform 420ms cubic-bezier(.22,.9,.3,1), opacity 260ms ease'; nxt.style.transform = 'none'; nxt.style.opacity = '1';
  setTimeout(done, 440);
}
function deckDrag(deck) {
  if (!deck || deck.dataset.drag) return; deck.dataset.drag = '1'; let sx = null; let card = null;
  deck.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; sx = e.clientX; card = deck.querySelector('.db-todo.is-front'); deckHold = true; deck.setPointerCapture(e.pointerId); });
  deck.addEventListener('pointermove', (e) => { if (sx == null || !card) return; const dx = e.clientX - sx; card.style.transition = 'none'; card.style.transform = `translateX(${dx}px) rotate(${dx * 0.02}deg)`; });
  const end = (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; deckHold = false; if (card) { card.style.transition = ''; card.style.transform = ''; } if (Math.abs(dx) > 64) shuffle(dx < 0 ? 1 : -1); };
  deck.addEventListener('pointerup', end); deck.addEventListener('pointercancel', end);
}
function after(freshRender) {
  // first view: the badge fills in once it's on screen (the kit's reveal), then stays filled
  const b = app.querySelector('.bmr.is-pending');
  if (b) { const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); S.revealed = true; try { sessionStorage.setItem('opl-bmr-revealed', '1'); } catch (_) { /* private mode */ } b.classList.replace('is-pending', 'is-reveal'); }, { threshold: 0.6 }); io.observe(b); }
  desk?.after();
  const TELL = { Revenue: say.dip, 'Bank summary': say.paid, 'Average balance': say.slower }; // the glance cards' lines are AI Mitra's (js/insight.js)
  liven(app, [...app.querySelectorAll('.db-glance__ins')].map((el) => { const t = el.closest('.db-glance').querySelector('.db-glance__tag').textContent; return { id: t, el, box: el, say: TELL[t] }; }));
  if (desk) return; // the rest is the phone's: its entrance, sky, rotating tips and swipe rails
  if (freshRender && !S.entered) later(() => { S.entered = true; app.querySelector('.db-home')?.classList.remove('is-entering'); }, 1600);
  // the sky fades as the page scrolls, as in the other hubs
  const sk = app.querySelector('.skytop'); const body = app.querySelector('.body');
  if (sk && body) { const set = () => sk.style.setProperty('--fade', Math.max(0, 1 - body.scrollTop / 200).toFixed(3)); set(); body.addEventListener('scroll', set, { passive: true }); }
  // "To maintain your rank" walks through its tips while closed
  // "To maintain your rank", as the original: arrives open, folds after 3.3 s, then fades through one tip every 3.2 s
  if (freshRender && !S.settled) { S.settled = true; if (S.tipsOpen && !S.tipsPinned) later(() => { if (!S.tipsPinned && S.tipsOpen) setTips(false); }, reduced ? 0 : 3300); }
  if (!reduced && !tipTimer) tipTimer = setInterval(() => { if (S.tipsOpen || S.sheet || DESK) return; S.tip = (S.tip + 1) % TIPS.length; app.querySelectorAll('.db-tips__list li').forEach((li, i) => li.classList.toggle('is-on', i === S.tip)); }, 3200);
  // To-dos, as the original: the deck moves on every 3 s, and a swipe moves it by hand
  deckDrag(app.querySelector('.db-deck'));
  if (!reduced && !deckTimer) deckTimer = setInterval(() => { if (S.sheet || deckHold || document.hidden) return; shuffle(1); }, 3000);
  app.querySelectorAll('.db-rail').forEach(dragScroll);
  askReveal();
}
function dragScroll(el) {
  if (el.dataset.drag) return; el.dataset.drag = '1';
  let down = false; let sx = 0; let sl = 0; let moved = false;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = el.scrollLeft; el.style.scrollSnapType = 'none'; });
  window.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; el.scrollLeft = sl - dx; });
  window.addEventListener('pointerup', () => { if (!down) return; down = false; el.style.scrollSnapType = ''; if (moved) el.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); });
}
function openSheet(name) { S.sheet = name; render(false); }
function closeSheet(then) { const sc = app.querySelector('.sheet-scrim'); const finish = () => { S.sheet = null; render(false); then?.(); }; if (!sc || reduced) { finish(); return; } sc.classList.add('is-closing'); setTimeout(finish, 220); }
function busy(el, ms, then) { if (!el) { then(); return; } el.classList.add('is-busy'); el.setAttribute('aria-busy', 'true'); el.disabled = true; setTimeout(then, reduced ? 0 : ms); }

/* ---------------- Actions ---------------- */
const ACTS = {
  noop: () => {},
  soon: () => toast(DESK ? 'Outside this prototype' : 'Coming in the next version'),
  // AI Mitra: js/shell.js opens it on mobile; desktop answers as Finance Hub's desktop does until it has a design
  mitra: () => toast('AI Mitra is outside this prototype'),
  help: () => toast('Calling an MSME47 expert is outside this prototype'),
  'close-sheet': () => closeSheet(),
  // Desktop sidebar: Dashboard is here; Loans and Subsidies open Finance Hub; Discovery Hub opens through js/shell.js
  side: (el) => {
    const to = el.dataset.to;
    if (to === 'home') app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    else if (to === 'loans' || to === 'subsidies') location.href = hub('loan-application', to);
    else if (to === 'discovery') location.href = discovery('repeat');
    else toast('Outside this prototype');
  },
  'to-discovery': () => { location.href = discovery('repeat'); },
  // the footer: Business, Finance and Discover open their hubs (js/shell.js); Home is here
  nav: (el) => { if (el.dataset.to === 'home') app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); else toast('Coming in the next version'); },
  scrim: (el, e) => { if (e.target === el) closeSheet(); },
  tips: () => { S.tipsPinned = true; setTips(!S.tipsOpen); },
  breakdown: () => openSheet('breakdown'),
  todos: () => openSheet('todos'),
  // Business at a glance opens Know your business (screens/business), in the same link
  // Each glance card opens its own record in Business analytics: sales in GST, the bank ones in Bank (mobile only, js/hubs.js)
  glance: (el) => { if (DESK) toast('Know your business is on mobile in this prototype'); else location.href = hub('business', el.dataset.id === 'Revenue' ? 'gst' : 'bank'); },
  'send-ca': (el) => busy(el, 700, () => { const id = el.dataset.id; S.sent.add(id); const t = TODOS.find((x) => x.id === id); S.todo = 0; S.toast = `${t.title} sent to your CA`; render(false); }),
  'todo-later': () => shuffle(1),
  // Into the other hubs, inside the same link
  'open-rec': (el) => { location.href = hub('business', el.dataset.id); }, // a glance card opens its record: GST sales, GST credit, Bank
  'to-finance': (el) => { location.href = hub('loan-application', el.dataset.id); },
  'open-biz': (el) => { location.href = DESK ? discovery(el.dataset.id === 'sundar' ? 'bizSundar' : 'repeat') : hub('discovery-hub', el.dataset.id === 'sundar' ? 'profile' : 'home'); },
  connect: (el) => busy(el, 600, () => { S.asked.add(el.dataset.id); S.toast = `Request sent to ${NET.find((b) => b.id === el.dataset.id)?.name || el.dataset.name}`; render(false); }),
};
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || !app.contains(el)) return;
  const fn = ACTS[el.dataset.act]; if (!fn) return; e.preventDefault(); e.stopPropagation(); fn(el, e);
});
app.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="link"][data-act]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && S.sheet) closeSheet(); });

function fromHash() {
  const h = location.hash.slice(1) || 'home'; const p = PRESETS[h] || PRESETS.home;
  const keep = { sent: S.sent, asked: S.asked, entered: S.entered, revealed: S.revealed, dskNav: S.dskNav };
  if (h === 'home' && S.sent.size === TODOS.length) keep.sent = new Set(); // back from the caught-up step: the deadlines return
  S = { ...fresh(), ...keep, ...p() };
  if (h === 'reveal') { S.revealed = false; app.querySelector('.body')?.scrollTo({ top: 0 }); }
  render();
}
window.addEventListener('hashchange', fromHash);
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (!a || location.hash.slice(1) !== a.dataset.jump) return; e.preventDefault(); fromHash(); });
document.querySelector('[data-reset]')?.addEventListener('click', () => { location.hash = '#home'; location.reload(); });

/* Presenter panel: the Finance Hub pattern (sections open one at a time, the current step's opens itself; Shift+P hides it). */
(function presPanel() {
  const pres = document.querySelector('.pres'); const stage = document.querySelector('.stage'); if (!pres || !stage) return;
  const KEY = 'opl-pres-hidden';
  const head = pres.querySelector('.pres__head'); const title = head.querySelector('.pres__title');
  const top = document.createElement('div'); top.className = 'pres__top'; title.replaceWith(top); top.append(title);
  const tools = document.createElement('div'); tools.className = 'pres__tools'; top.append(tools);
  const reset = pres.querySelector('[data-reset]');
  if (reset) { reset.className = 'iconbtn iconbtn--ghost iconbtn--sm'; reset.innerHTML = icon('refresh', 16); reset.setAttribute('aria-label', 'Reset prototype'); reset.title = 'Reset prototype'; tools.append(reset); }
  tools.insertAdjacentHTML('beforeend', ui.iconButton({ name: 'sidebar-minimalistic', label: 'Hide steps (Shift+P)', size: 'sm', attrs: { 'data-pres': 'hide' } }));
  const steps = document.createElement('div'); steps.className = 'pres__steps';
  [...pres.children].forEach((n) => { if (n !== head) steps.append(n); }); pres.append(steps);
  steps.querySelectorAll(':scope > .pres__group').forEach((g, k) => {
    const label = g.querySelector(':scope > .pres__label'); const rows = [...g.children].filter((n) => n !== label);
    const n = g.querySelectorAll('[data-jump]').length; const id = `pres-sec-${k}`;
    const body = document.createElement('div'); body.className = 'pres__items'; body.id = id; rows.forEach((r) => body.append(r));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pres__sec'; b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-controls', id);
    b.innerHTML = `<span>${label?.textContent || ''}</span>${n ? `<span class="pres__count">${n}</span>` : ''}${icon('alt-arrow-down', 16)}`; label?.remove(); g.append(b, body);
  });
  steps.addEventListener('click', (e) => { const b = e.target.closest('.pres__sec'); if (!b) return; b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true')); });
  pres.sync = () => { steps.querySelector('[aria-current="step"]')?.scrollIntoView({ block: 'nearest' }); };
  stage.insertAdjacentHTML('afterbegin', `<button type="button" class="pres-show" data-pres="show" aria-label="Show steps (Shift+P)" title="Show steps (Shift+P)">${icon('sidebar-minimalistic', 20)}</button>`);
  const set = (hide, save = true) => { document.documentElement.toggleAttribute('data-pres-hidden', hide); if (save) { try { localStorage.setItem(KEY, hide ? '1' : '0'); } catch (_) { /* private mode */ } } };
  let saved = false; try { saved = localStorage.getItem(KEY) === '1'; } catch (_) { /* private mode */ }
  set(saved, false);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-pres]'); if (b) set(b.dataset.pres === 'hide'); });
  document.addEventListener('keydown', (e) => { if (e.shiftKey && e.key === 'P' && !e.target.closest?.('input, textarea, [contenteditable]')) set(!document.documentElement.hasAttribute('data-pres-hidden')); });
})();

if (DESK) {
  desk = (await import('./desktop.js')).mount({
    app, icon, ui, esc, asset, FH, DH, hub, discovery, reduced, BIZ, TIPS, TODOS, GLANCE, NET, SHEETS,
    bmrBadge, btn, glanceCard, logoStack, netCard, render, toast, openSheet,
    get S() { return S; },
  });
}
fromHash();
