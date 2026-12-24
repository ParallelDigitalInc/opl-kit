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
const DH = (n) => asset(`../discovery-desktop/img/hub/p/${String(n).padStart(2, '0')}.webp`);
let desk = null; // the desktop renderer, mounted at the end of this file
// Other hubs in the same link, in the view on screen (Finance Hub has both views; Discovery's desktop is its own page)
const hub = (h, hash) => `${asset(`../${h}/`)}#${hash}`;
const discovery = (hash) => (asset(`../discovery-desktop/#${hash}`));

/* ---------------- Data ---------------- */
const BIZ = 'Ratan Fabrics';
const TIPS = [['bill-list', 'File every GST return by its due date'], ['wallet-money', 'Keep a steady cash flow'], ['calendar', 'Keep paying your EMIs on time']];
const TODOS = [
  { id: 'tax', day: '15', mon: 'Dec', title: 'Pay advance tax', sub: '3rd instalment · interest if late', due: 'Due in 3 days', urgent: true },
  { id: 'licence', day: '31', mon: 'Dec', title: 'Renew trade licence', sub: 'Renewal costs more after the due date', due: 'In 19 days' },
  { id: 'gstr1', day: '11', mon: 'Jan', title: 'File GSTR-1', sub: 'Filing late adds a fine for every day', due: 'In 30 days' },
];
// Discovery Hub's businesses (screens/discovery-hub, B): the first is its demo profile
const NET = [
  { id: 'sundar', name: 'Sundar Textiles Co.', loc: 'Mumbai, Maharashtra', exp: '9 years', sector: 'Silk weaving', logo: 17, covers: [49, 36, 52], more: 4, note: 'Sells silk fabric across Gujarat and Maharashtra.' },
  { id: 'cottonking', name: 'Cotton King Mills', loc: 'Ahmedabad, Gujarat', exp: '18 years', sector: 'Cotton fabric', logo: 3, covers: [0, 1, 2], more: 6, note: 'Makes cotton fabric in Ahmedabad, 260 km from your unit.' },
];
const RECORDS = [['bill-list', 'GST returns', '3 of 28 returns filed late this year', false], ['buildings', 'Bank statements', 'More money in than out, 6 months running', true], ['document-text', 'Income tax returns', 'Filed on time', true], ['round-graph', 'Credit bureau report', 'Every EMI paid on time', true]];

/* ---------------- State and routing ---------------- */
// the BMR badge fills in once per tab, on the first view; coming back to the Dashboard doesn't play it again
const seenReveal = () => { try { return sessionStorage.getItem('opl-bmr-revealed') === '1'; } catch (_) { return false; } };
const fresh = () => ({ route: 'home', sheet: null, tipsOpen: false, tip: 0, todo: 0, sent: new Set(), asked: new Set(), revealed: seenReveal(), toast: null });
let S = fresh();
let timers = [];
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const PRESETS = {
  home: () => ({}),
  reveal: () => ({ revealed: false }),
  breakdown: () => ({ sheet: 'breakdown' }),
  done: () => ({ sent: new Set(TODOS.map((t) => t.id)) }), // all sent to the CA: the caught-up state
};
PRESETS.breakdown = () => ({}); PRESETS.done = () => ({}); // Clearer sizes has no breakdown drawer: the rank opens BMR insights
const currentJump = () => (S.sheet === 'breakdown' ? 'breakdown' : S.sheet === 'todos' ? 'todos' : S.sent.size === TODOS.length ? 'done' : 'home'); // the tips are open on arrival (the original's bubble), so they're part of home

/* ---------------- Atoms (Finance Hub's shell) ---------------- */
const T0 = performance.now();
const btn = (label, act, o = {}) => ui.button({ label, size: o.size || 'md', variant: o.variant || 'primary', iconLeft: o.iconLeft, iconRight: o.iconRight, block: o.block, className: o.className, attrs: { 'data-act': act, ...(o.attrs || {}) } });
const bmrBadge = () => `<div class="bmr ${S.revealed || reduced ? '' : 'is-pending'}" role="img" aria-label="BMR 1, excellent"><span class="bmr__badge"><span class="bmr__crop bmr__crop--mono"><img src="${FH('bmr/hex.webp')}" alt=""></span><span class="bmr__crop bmr__crop--col"><img src="${FH('bmr/hex.webp')}" alt=""></span><span class="bmr__shine"></span><img class="bmr__n" src="${FH('bmr/1.svg')}" alt=""><span class="bmr__w">BMR</span></span><span class="bmr__pill">Excellent</span></div>`;

/* ---------------- Sections ---------------- */
const netCard = (b) => `<article class="db-net" role="link" tabindex="0" data-act="open-biz" data-id="${b.id}" aria-label="${esc(b.name)}, ${esc(b.loc)}">
    <div class="db-net__id"><img src="${b.logoSrc || DH(b.logo)}" alt=""><span><b>${esc(b.name)}</b><small>${esc(b.loc)}</small></span></div>
    <div class="db-net__figs"><span><small>Experience</small><b>${b.exp}</b></span><span><small>Industry</small><b>${b.sector}</b></span></div>
    <div class="db-net__ph">${(b.photos || b.covers.map(DH)).map((c) => `<img src="${c}" alt="">`).join('')}<span>+${b.more}</span></div>
    <p class="db-net__note">${b.note}</p>
    <div class="db-net__acts">${S.asked.has(b.id) ? btn('Request sent', 'noop', { variant: 'secondary', iconLeft: 'check-circle', className: 'grow' }) : btn('Connect', 'connect', { iconLeft: 'user-plus', attrs: { 'data-id': b.id }, className: 'grow' })}<button type="button" class="db-net__msg" data-act="open-biz" data-id="${b.id}" aria-label="Message ${esc(b.name)}">${icon('chat-round-line', 18)}</button></div>
  </article>`;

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

/* ---------------- Render ---------------- */
let prevSheet = null;
function render(resetTimers = true) {
  if (!desk) return; // desktop.js is still on its way: the first draw comes right after it
  if (resetTimers) clearTimers();
  const body = app.querySelector('.body'); const scroll = !resetTimers && body ? body.scrollTop : 0;
  const rails = [...app.querySelectorAll('.db-rail')].map((r) => r.scrollLeft);
  let html = desk.screen();
  if (!resetTimers) html = html.replace('class="screen', 'class="screen is-still');
  const sh = S.sheet ? desk.overlay(S.sheet) : '';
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
 
function after(freshRender) {
  // first view: the badge fills in once it's on screen (the kit's reveal), then stays filled
  const b = app.querySelector('.bmr.is-pending');
  if (b) { const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); S.revealed = true; try { sessionStorage.setItem('opl-bmr-revealed', '1'); } catch (_) { /* private mode */ } b.classList.replace('is-pending', 'is-reveal'); }, { threshold: 0.6 }); io.observe(b); }
  desk?.after();
  const TELL = { Revenue: say.dip, 'Bank summary': say.paid, 'Average balance': say.slower }; // the glance cards' lines are AI Mitra's (js/insight.js)
  liven(app, [...app.querySelectorAll('.db-glance__ins')].map((el) => { const t = el.closest('.db-glance').querySelector('.db-glance__tag').textContent; return { id: t, el, box: el, say: TELL[t] }; }));
  return;
}
function openSheet(name) { S.sheet = name; render(false); }
function closeSheet(then) { const sc = app.querySelector('.sheet-scrim'); const finish = () => { S.sheet = null; render(false); then?.(); }; if (!sc || reduced) { finish(); return; } sc.classList.add('is-closing'); setTimeout(finish, 220); }
function busy(el, ms, then) { if (!el) { then(); return; } el.classList.add('is-busy'); el.setAttribute('aria-busy', 'true'); el.disabled = true; setTimeout(then, reduced ? 0 : ms); }

/* ---------------- Actions ---------------- */
const ACTS = {
  noop: () => {},
  soon: () => toast('Outside this prototype'),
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
  breakdown: () => openSheet('breakdown'),
  todos: () => openSheet('todos'),
  glance: (el) => { toast('Know your business is on mobile in this prototype'); },
  'send-ca': (el) => busy(el, 700, () => { const id = el.dataset.id; S.sent.add(id); const t = TODOS.find((x) => x.id === id); S.todo = 0; S.toast = `${t.title} sent to your CA`; render(false); }),
  // Into the other hubs, inside the same link
  'open-rec': (el) => { location.href = hub('business', el.dataset.id); }, // a glance card opens its record: GST sales, GST credit, Bank
  'to-finance': (el) => { location.href = hub('loan-application', el.dataset.id); },
  'open-biz': (el) => { location.href = discovery(el.dataset.id === 'sundar' ? 'bizSundar' : 'repeat'); },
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

desk = (await import('./desktop.js')).mount({
    app, icon, ui, esc, asset, FH, DH, hub, discovery, reduced, BIZ, TIPS, NET, SHEETS, bmrBadge, btn, netCard, render, toast, openSheet,
    get S() { return S; },
  });
fromHash();
