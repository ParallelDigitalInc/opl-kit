// Finance Hub · Loan application flow (mobile prototype).
// Five stages (ruled 11 Dec): Application sent → Accept KFS → Lender verification → Sign sanction letter → Disbursal.
// offers → compare → amount sheet → apply sheet → sending (live progress) → track → HDFC offer ready → KFS (fetch → read → accept)
// → verifying → sanctioned (sheet) → NeSL steps (sheet) → hand-off → NeSL ×6 → confirming → signed (sheet) → disbursal → disbursed (sheet).
// SIDBI closes when the HDFC KFS is accepted. #sidbi shows a separate scenario: a lender verifying on its own platform.
// Review mode (?review or Shift+R) shows the state bar: loading, empty, error and offline (Proposed).
import * as ui from '../../js/ui.js';
import { icon, ICONS } from '../../js/icons.js';
import { init, mountStates, backToOtherHub, away } from '../../js/core.js';
import { LOANS, TODAY_D, dueOn } from '../../js/books.js';
import { explain } from '../../js/insight.js';
import { lift } from '../../js/insight-copy.js';

init();
const app = document.getElementById('app');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STILL = /[?&]h=full/.test(location.search); // review shots (&h=full) show the settled state: no first-view reveals
// View (12 Dec): ?view=desktop renders the same state, routes and actions through desktop.js (see PLAN-desktop.md).
const VIEW = new URLSearchParams(location.search).get('view') === 'desktop' ? 'desktop' : 'mobile';
document.documentElement.dataset.view = VIEW;
let desk = null; // the desktop renderer, mounted at the end of this file
// The presenter's View pills always show (Shreya, 14 Dec: "I am unable to see the switcher in the proto link when I just
// use loan application one"); before, they showed only when the URL carried ?view=.
{
  const box = document.querySelector('[data-viewswitch]'); if (box) box.hidden = false;
  document.querySelectorAll('[data-setview]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.setview === VIEW));
    b.addEventListener('click', () => { const q = new URLSearchParams(location.search); q.set('view', b.dataset.setview); location.href = `${location.pathname}?${q}${location.hash}`; });
  });
}

/* ---------------- Data ---------------- */
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const lakh = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
const emiOf = (p, rate, months) => { const r = rate / 1200; const f = (1 + r) ** months; return (p * r * f) / (f - 1); };

const L = {
  sidbi: { name: 'SIDBI', type: 'Working capital term loan', img: 'sidbi.png', upto: 48e5, rate: 8.9, apr: 9.24, fee: 0.5, tenure: 36, collateral: 'Not needed', cover: 'CGTMSE cover', days: '5–7 days', badge: ['Lowest interest', 'success'] },
  citi: { name: 'HDFC Bank', type: 'Working capital loan', img: 'hdfc.svg', upto: 50e5, rate: 9.45, apr: 10.54, fee: 1.5, tenure: 36, collateral: 'Not needed', cover: 'CGTMSE cover', days: '3–4 days', badge: ['Collateral-free', 'success'] },
  bob: { name: 'Bank of Baroda', type: 'Term loan', img: 'bob.png', upto: 50e5, rate: 9.8, apr: 10.45, fee: 1, tenure: 36, collateral: 'Needed', cover: 'Property or FD', days: '7–10 days', badge: ['Needs collateral', 'warning'] },
  sbi: { name: 'State Bank of India', type: 'Working capital loan', img: 'sbi.png', upto: 30e5, rate: 10.1, apr: 10.8, fee: 1, tenure: 36, collateral: 'Not needed', cover: 'CGTMSE cover', days: '5–7 days' },
  hsbc: { name: 'HSBC', type: 'Business loan', img: 'hsbc.png', upto: 20e5, rate: 11.25, apr: 12.6, fee: 2, tenure: 36, collateral: 'Not needed', cover: 'Unsecured', days: '2–3 days' },
};
for (const l of Object.values(L)) l.emi = emiOf(l.upto, l.rate, l.tenure);
const PICKS = ['sidbi', 'citi', 'bob'];
const ALL = ['sidbi', 'citi', 'bob', 'sbi', 'hsbc'];

// Loan amount (Nehal, 11 Dec review): after Apply now the user picks how much to ask for, up to the offer limit
// ("approved for ₹10 Lakh but needs ₹5 Lakh"). S.amount is the draft on the amount page; S.asked is what was sent.
const AMT = { min: 1e5, step: 5e4 };
// The amount sheet serves three places: Offers (S.amtFor 'offers', every lender, sets S.need, "your amount"), the step
// before Compare ('compare', the lenders being compared; Shreya: ask before comparing so it's never asked again), and
// the apply flow ('apply', the lenders being applied to). Sanchari, 11 Dec: compare at the amount you need, not at maximums.
const scope = () => (S.amtFor === 'offers' ? ALL : S.applyTo);
const amtMax = () => Math.max(...scope().map((id) => L[id].upto));
const want = (id, n = S.amount) => Math.min(n, L[id].upto); // a lender is asked for no more than its limit
const digits = (n) => Math.round(n).toLocaleString('en-IN');
const clampAmt = (n) => Math.min(Math.max(n, AMT.min), amtMax());

// Final offers (KFS). Each lender offers what was asked, up to its own cap after its credit check:
// HDFC Bank at most ₹45 Lakh at 9.45%, SIDBI at most ₹40 Lakh at 8.90%, both for 36 months. Lenders take up to 10 minutes to reply (Nehal's proto, 15 Dec); the prototype shortens the wait.
// At the default ask (₹50 Lakh) HDFC Bank's KFS is ₹45 Lakh, EMI ₹1,44,043, fee ₹67,500, net ₹44,32,500. price() fills the figures.
const K = { id: 'citi', cap: 45e5, rate: 9.45, apr: 10.54, months: 36 };
const KS = { id: 'sidbi', cap: 40e5, rate: 8.9, apr: 9.24, months: 36 };
// Every lender can be applied to (20 Dec, Shreya: "Whichever loan I apply to, that needs to show correctly and retain
// status"). The others offer up to 90% of their listed limit, at their listed rate, for their tenure.
const OFFER = { citi: K, sidbi: KS };
for (const id of ALL) if (!OFFER[id]) OFFER[id] = { id, cap: Math.round((L[id].upto * 0.9) / 1e5) * 1e5, rate: L[id].rate, apr: L[id].apr, months: L[id].tenure };
const DOCS = {
  bob: { no: 'LA-2026-12-2233', entity: 'Bank of Baroda · Public sector bank', officer: 'Nodal Officer, Bank of Baroda, Mumbai · nodal.officer@bankofbaroda.example', lsp: 'Bank of Baroda (no LSP)', bench: 'BRLLR' },
  sbi: { no: 'LA-2026-12-2234', entity: 'State Bank of India · Public sector bank', officer: 'Nodal Officer, State Bank of India, Mumbai · nodal.officer@sbi.example', lsp: 'State Bank of India (no LSP)', bench: 'EBLR' },
  hsbc: { no: 'LA-2026-12-2235', entity: 'HSBC · Private sector bank', officer: 'Nodal Officer, HSBC, Mumbai · nodal.officer@hsbc.example', lsp: 'HSBC (no LSP)', bench: 'HSBC base rate' },
  citi: { no: 'LA-2026-12-2231', entity: 'HDFC Bank Ltd. · Private sector bank', officer: 'Nodal Officer, HDFC Bank, Mumbai · nodal.officer@hdfcbank.example', lsp: 'HDFC Bank (no LSP)', bench: 'RBLR' },
  sidbi: { no: 'LA-2026-12-2232', entity: 'Small Industries Development Bank of India', officer: 'Nodal Officer, SIDBI, Mumbai · nodal.officer@sidbi.example', lsp: 'SIDBI, through its Udyam Credit Line platform', bench: 'SIDBI PLR' },
};

/* ---------------- Stage model ---------------- */
const STAGES = [
  { label: 'Application sent', done: 'Application sent', icon: 'plain', kind: 'progress' },
  { label: 'Accept KFS', done: 'KFS accepted', icon: 'document-text', kind: 'action' },
  { label: 'Lender verification', done: 'Lender verification', icon: 'buildings', kind: 'progress' },
  { label: 'Sign sanction letter', done: 'Sanction letter signed', icon: 'pen-2', kind: 'action' },
  { label: 'Disbursal', done: 'Disbursed', icon: 'banknote-2', kind: 'progress' },
];
const CITI = {
  waiting: { at: 0, now: 'Waiting for HDFC Bank’s offer', title: 'HDFC Bank is preparing your offer', sub: 'This may take up to 10 minutes', tag: ['Sending', 'info'] },
  kfs: { at: 1, now: 'Accept by 13 Dec', title: 'Your offer is ready', sub: 'Read the KFS and accept it by 13 Dec', tag: ['Accept by 13 Dec', 'warning'], cta: 'Review KFS' },
  verifying: { at: 2, now: 'In progress · about 5 to 7 working days', title: 'HDFC Bank is verifying your application', sub: 'They may call you or visit your unit', tag: ['In verification', 'info'] },
  sanctioned: { at: 3, now: 'Sign on NeSL by 13 Dec', title: 'HDFC Bank sanctioned your loan', sub: 'Sign the sanction letter to get the money', tag: ['Sign by 13 Dec', 'warning'], cta: 'Sign sanction letter' },
  disbursing: { at: 4, now: 'Expected by 16 Dec', title: 'Money on its way', sub: 'Into account •••• 4521', tag: ['Disbursal in progress', 'info'] },
  disbursed: { at: 5, now: '', title: 'Loan disbursed', sub: '', tag: ['Disbursed', 'success'], cta: 'View loan' },
};
const DONE_SUB = ['9 Dec, 11:40 am', 'Accepted on 11 Dec', 'Completed on 11 Dec', 'Signed on NeSL, 11 Dec', ''];
const stageState = (i, at) => (i < at ? 'done' : i === at ? STAGES[i].kind : 'todo');
// The lender whose KFS you accepted carries the journey to the money (20 Dec demo call, Shreya: "I'll enable that for the
// rest of the loans as well"). HDFC Bank (id citi) by default; SIDBI when you accept SIDBI instead: it verifies on its own
// platform, then sanctions, NeSL and disbursal follow here as they do for HDFC Bank.
const AFTER_KFS = ['verifying', 'lsp', 'sanctioned', 'disbursing', 'disbursed'];
const won = () => S.apps.find((id) => AFTER_KFS.includes(stageOf(id))) || S.apps[0] || 'citi';
// the other applications, named, for "closes when you accept this one" lines
const othersOf = (id) => S.apps.filter((x) => x !== id);
const WK = () => OFFER[won()];
const WN = () => L[won()].name;
const copyOf = (id, st) => { // HDFC Bank's stage copy (CITI), in another lender's name and figures
  const c = { ...CITI[st] }; if (id === 'citi') return c;
  for (const k of ['now', 'title', 'sub']) if (c[k]) c[k] = c[k].replace(/HDFC Bank/g, L[id].name);
  if (st === 'disbursed') c.sub = `${inr(OFFER[id].net)} into account •••• 4521`;
  return c;
};
const doneSubs = (id) => (id === 'citi' ? DONE_SUB : [...DONE_SUB.slice(0, 4), `${inr(OFFER[id].net)} on 11 Dec`]);

/* ---------------- State and routing ---------------- */
const S = {
  route: 'home', back: false, sheet: null, toast: null, ui: 'default',
  compare: new Set(), applyTo: [], apps: [], picked: new Set(['citi', 'sidbi']), diffOnly: false,
  consent: false, sending: 0, trackReady: false, kfsReady: false, cats: new Set(),
  stage: {}, // per lender you applied to: waiting | kfs | verifying | lsp (SIDBI, on its own platform) | sanctioned | disbursing | disbursed | closed
  kfsRead: false, kfsAgree: false, nesl: 0,
  amount: 50e5, asked: 50e5, amtLast: 50e5, amtErr: '', need: null, amtFor: 'apply',
  subFilter: null, subTrade: false, subFiltered: false, subCounted: false, subSeen: new Set(),
  homeSlide: 0, homeEntered: false, homeNudged: false, homeCounted: new Set(), homeStack: {},
};
// S.citi and S.sidbi read and write their lender's stage, as they always have; every other lender's is S.stage[id]
for (const id of ['citi', 'sidbi']) Object.defineProperty(S, id, { get: () => S.stage[id] || 'none', set: (v) => { S.stage[id] = v; }, enumerable: false });
const stageOf = (id) => S.stage[id] || 'none';
// Your applications stay with this tab: leave Loans and come back, or reload, and they are where you left them
const APPS_KEY = 'opl-loan-apps';
function saveApps() { try { sessionStorage.setItem(APPS_KEY, JSON.stringify({ apps: S.apps, stage: S.stage, sending: S.sending, asked: S.asked, amount: S.amount, nesl: S.nesl })); } catch (_) { /* private mode */ } }
const SAVED_APPS = (() => { try { return JSON.parse(sessionStorage.getItem(APPS_KEY) || 'null'); } catch (_) { return null; } })();
if (SAVED_APPS && SAVED_APPS.apps && SAVED_APPS.apps.length) Object.assign(S, { apps: SAVED_APPS.apps, stage: SAVED_APPS.stage || {}, sending: SAVED_APPS.sending ?? 4, asked: SAVED_APPS.asked ?? S.asked, amount: SAVED_APPS.amount ?? S.amount, nesl: SAVED_APPS.nesl || 0, trackReady: true });
function price() { // offer figures follow the amount asked
  for (const O of Object.values(OFFER)) {
    O.amount = Math.min(want(O.id, S.asked), O.cap);
    O.fee = Math.round((O.amount * L[O.id].fee) / 100);
    O.emi = Math.round(emiOf(O.amount, O.rate, O.months));
    O.interest = O.emi * O.months - O.amount; O.net = O.amount - O.fee; O.repay = O.amount + O.interest;
  }
  CITI.disbursed.sub = `${inr(K.net)} into account •••• 4521`;
  DONE_SUB[4] = `${inr(K.net)} on 11 Dec`;
}
price();
const stack = [];
let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const lastKey = {}; // previous stepper states per card, to animate only what changed

/* Page transitions (Shreya, 12 Dec: "when switching tabs there's a loading flicker… include some page transitions that
   make sense"; then "two pages are overlapping… relook"; then "keep a soft dissolve since elements in each screen are
   positioned a bit differently"). Tabs are peers: the whole page dissolves (both snapshots opaque, so what matches
   stays put and only what moved dissolves; no see-through dip), and the nav's selection slides. Going deeper, the whole new
   page, sky and all, slides in from the right over the old one, which eases a little left underneath; back slides the
   current page off to the right. Pages are opaque, so nothing ghosts through. View Transitions where the browser has
   them, clipped to the phone; elsewhere only the content eases in. The nav is outside the page and stays put. */
const TABS = new Set(['loans', 'offers', 'track', 'mine']);
let moveKind = null;
function move(kind, update) {
  moveKind = kind;
  if (reduced || !document.startViewTransition || document.hidden || prevRoute == null) { update(); return; }
  const root = document.documentElement; root.dataset.vt = kind;
  const t = document.startViewTransition(async () => { // render, then let new logos and photos decode (150 ms at most) so none blink in
    update(); const imgs = [...app.querySelectorAll('img')].filter((i) => !i.complete);
    if (imgs.length) await Promise.race([Promise.all(imgs.map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 150))]);
  });
  t.finished.finally(() => { if (root.dataset.vt === kind) delete root.dataset.vt; });
}
function go(route, { sheet = null, replace = false } = {}) {
  if (route === 'home' && S.route !== 'home') { S.homeEntered = false; S.homeNudged = false; S.homeNudgeUntil = 0; S.homeCounted = new Set(); }
  if (route !== 'home') S.homeNudgeUntil = 0;
  const kind = TABS.has(S.route) && TABS.has(route) ? 'tab' : route === 'home' ? 'back' : 'push';
  if (!replace && S.route !== route) { stack.push(S.route); depth += 1; }
  S.route = route; S.sheet = sheet; S.back = kind === 'back';
  move(kind, render);
}
// depth: steps taken in this hub since you arrived; at 0, back returns to the hub you came from (see core.js)
let depth = 0;
function back() { if (depth <= 0 && backToOtherHub()) return; depth = Math.max(0, depth - 1); S.route = stack.pop() || 'home'; S.sheet = null; S.back = true; S.toast = null; move('back', render); }
function openSheet(name) { S.sheet = name; S.sheetFull = false; render(false); }
function closeSheet(then) {
  const scrim = app.querySelector('.sheet-scrim');
  const finish = () => { S.sheet = null; S.sheetFull = false; render(false); then?.(); };
  if (!scrim || reduced) return finish();
  scrim.classList.add('is-closing'); setTimeout(finish, 200);
}
let toastTimer;
function toast(text, act = null, label = 'View') {
  clearTimeout(toastTimer); S.toast = { text, act, label, id: Date.now() }; render(false);
  toastTimer = setTimeout(() => { const el = app.querySelector('.toast-app'); if (el) el.classList.add('is-leaving'); setTimeout(() => { S.toast = null; render(false); }, 200); }, 4200);
}
function busy(el, ms, then) { // button loading state, then continue
  el.classList.add('is-loading'); el.setAttribute('aria-busy', 'true'); el.disabled = true;
  if (!el.querySelector('.spinner')) el.insertAdjacentHTML('beforeend', '<span class="spinner" aria-hidden="true"></span>');
  setTimeout(then, reduced ? 0 : ms);
}

// Presenter jump links (#route) set up the state each step needs.
const PRESETS = {
  loans: () => { S.compare = new Set(); if (!S.trackReady) PRESETS.track(); }, // a returning user: applications in progress
  offers: () => { S.compare = new Set(); S.need = null; },
  'your-amount': () => { S.compare = new Set(); S.need = 25e5; return ['offers', null]; },
  compare: () => { S.compare = new Set(['citi', 'sidbi']); S.picked = new Set(['citi', 'sidbi']); },
  amount: () => { S.compare = new Set(); S.need = null; S.amtFor = 'apply'; S.applyTo = ['citi']; startAmount(); return ['offers', 'amount']; },
  sending: () => { S.applyTo = ['citi', 'sidbi']; S.apps = ['citi', 'sidbi']; S.stage = {}; S.sending = 0; S.citi = 'waiting'; S.sidbi = 'waiting'; S.trackReady = true; return ['track', null]; },
  track: () => { S.applyTo = ['citi', 'sidbi']; S.apps = ['citi', 'sidbi']; S.stage = {}; S.sending = SEND_STEPS; S.citi = 'kfs'; S.sidbi = 'kfs'; S.trackReady = true; },
  kfs: () => { S.applyTo = ['citi', 'sidbi']; S.apps = ['citi', 'sidbi']; S.stage = {}; S.sending = SEND_STEPS; S.citi = 'kfs'; S.sidbi = 'kfs'; return ['citi', null]; },
  'kfs-doc': () => { S.applyTo = ['citi', 'sidbi']; S.apps = ['citi', 'sidbi']; S.stage = {}; S.sending = SEND_STEPS; S.citi = 'kfs'; S.sidbi = 'kfs'; S.docFor = 'citi'; S.kfsRead = false; S.kfsAgree = false; S.kfsReady = true; },
  verifying: () => { S.applyTo = ['citi', 'sidbi']; S.apps = ['citi', 'sidbi']; S.stage = {}; S.sending = SEND_STEPS; S.citi = 'verifying'; S.sidbi = 'closed'; return ['citi', null]; },
  sanctioned: () => { S.applyTo = ['citi', 'sidbi']; S.apps = ['citi', 'sidbi']; S.stage = {}; S.sending = SEND_STEPS; S.citi = 'sanctioned'; S.sidbi = 'closed'; return ['citi', 'sanctioned']; },
  nesl: () => { S.applyTo = ['citi', 'sidbi']; S.apps = ['citi', 'sidbi']; S.stage = {}; S.sending = SEND_STEPS; S.citi = 'sanctioned'; S.sidbi = 'closed'; S.nesl = 0; },
  disbursal: () => { S.applyTo = ['citi', 'sidbi']; S.apps = ['citi', 'sidbi']; S.stage = {}; S.sending = SEND_STEPS; S.citi = 'disbursing'; S.sidbi = 'closed'; return ['citi', null]; },
  sidbi: () => { S.applyTo = ['citi', 'sidbi']; S.apps = ['citi', 'sidbi']; S.stage = {}; S.sending = SEND_STEPS; S.sidbi = 'lsp'; S.citi = 'closed'; },
  subsidies: () => { S.subFilter = null; S.subCounted = false; S.subSeen = new Set(); S.singleGst = false; S.refine = null; S.subTrade = false; },
  // Refined (17 Dec, Gajendra; renamed 20 Dec, Shreya): Subsidy schemes becomes Refined matches, the answers show as chips, the total follows
  'sub-refined': () => { S.subFilter = null; S.subCounted = false; S.subSeen = new Set(['refine', 'explore']); S.singleGst = false; S.subTrade = false; S.refine = [...REF_DEMO]; return ['subsidies', null]; },
  // A trading unit: most schemes leave pure trading out, so the answers can leave nothing (Gajendra, 15 Dec)
  'sub-refined-none': () => { S.subFilter = null; S.subCounted = false; S.subSeen = new Set(['refine', 'explore']); S.singleGst = false; S.subTrade = true; S.refine = [...REF_DEMO]; return ['subsidies', null]; },
  // One GST registration: the state is plain text, there is nothing to pick (Shreya, 11 Dec)
  'sub-single': () => { S.subFilter = null; S.subCounted = false; S.subSeen = new Set(); S.singleGst = true; S.subState = 'Gujarat'; S.refine = null; S.subTrade = false; return ['subsidies', null]; },
  'sub-list': () => { S.listFor = null; S.listFilter = null; S.listBen = null; S.refine = null; S.subTrade = false; },
  'sub-list-capital': () => { S.listFor = null; S.listFilter = null; S.listBen = 'Capital'; S.refine = null; S.subTrade = false; return ['sub-list', null]; },
  'sub-detail-lean': () => { S.schemeId = 'lean'; S.benMore = false; S.est = null; S.estRes = null; return ['sub-detail', null]; },
  'sub-detail': () => { S.schemeId = 'textile'; S.benMore = false; S.est = null; S.estRes = null; },
  'sub-est-sheet': () => { S.schemeId = 'textile'; S.benMore = false; S.est = null; S.estRes = null; S.estDraft = estDefault(); S.estStep = 0; return ['sub-detail', 'subEst']; },
  'sub-est-details': () => { S.schemeId = 'textile'; S.benMore = false; S.est = null; S.estRes = null; S.estDraft = estDefault(); S.estStep = 1; return ['sub-detail', 'subEst']; },
  'sub-estimate': () => { S.schemeId = 'textile'; S.est = estDefault(); S.estRes = estimate(S.est); },
  'sub-detail-est': () => { S.schemeId = 'textile'; S.benMore = false; S.est = estDefault(); S.estRes = estimate(S.est); return ['sub-detail', null]; },
  'sub-detail-other': () => { S.schemeId = 'gsolar'; S.benMore = false; return ['sub-detail', null]; }, // no published details: the amount-only template
  'sub-detail-ag': () => { S.schemeId = 'agujarat'; S.benMore = false; return ['sub-detail', null]; },
  'sub-ben-all': () => { S.schemeId = 'agujarat'; S.benQ = ''; S.benFrom = null; S.sheetFull = true; return ['sub-detail', 'subBenAll']; },
  'cmr-sheet': () => { S.cmrSeen = false; S.cmrFresh = true; S.cmrLift = false; return ['loans', 'cmr']; }, // CIBIL MSME Rank (14 Dec)
  'sub-est-ag': () => { S.schemeId = 'agujarat'; S.est = null; S.estRes = null; S.estDraft = estDefault('agujarat'); S.estStep = 0; return ['sub-detail', 'subEst']; },
  'sub-estimate-ag': () => { S.schemeId = 'agujarat'; S.est = estDefault('agujarat'); S.est.ben = ['agCapital', 'agInterest', 'agSgst', 'agRent', 'agErp']; S.estRes = estimate(S.est); return ['sub-estimate', null]; },
  'sub-ben-ag': () => { S.schemeId = 'agujarat'; S.benQ = ''; S.benFrom = 'all'; S.benId = 'agErp'; return ['sub-detail', 'subBenefit']; },
  'sub-benefit-sheet': () => { S.schemeId = 'textile'; S.benMore = false; S.benId = 'capital'; S.benAct = null; S.benFrom = null; return ['sub-detail', 'subBenefit']; },
  'sub-list-new': () => { S.listFor = { state: 'Maharashtra', sector: 'Manufacturing', activity: 'Textiles', size: 'Medium', mine: false }; S.listFilter = null; S.listBen = null; return ['sub-list', null]; },
  'sub-refine-sheet': () => { S.refStep = 0; S.refDraft = S.refine ? [...S.refine] : []; return ['subsidies', 'subRefine']; },
  'sub-units': () => { S.subCounted = false; S.singleGst = false; S.statePick = S.subState || 'Gujarat'; return ['subsidies', 'subState']; },
  'sub-explore-sheet': () => { S.exploreDraft = null; return ['subsidies', 'subExplore']; },
  home: () => { S.homeSlide = 0; S.homeEntered = false; S.homeNudged = false; },
  // My loans (14 Dec): reminders not set yet; the dates check open; reminders set
  mine: () => { S.emi = null; S.emiDraft = null; S.debtSel = null; S.loanNames = null; S.loanState = null; S.loanEmi = null; S.namedLoans = false; S.unplacedDone = false; S.edit = null; S.rv = null; S.track = null; S.bureau = null; S.bureauFresh = false; S.bmrSeen = STILL; S.oweCounted = STILL; S.gaugesSeen = STILL; S.needRot = 0; },
  'mine-review': () => { PRESETS.mine(); S.rv = { ids: PORT.LOANS.map((l) => l.id), i: 0 }; S.edit = trkDraft(PORT.LOANS[0]); return ['mine', 'loanEdit']; },
  'mine-edit': () => { PRESETS.mine(); S.edit = trkDraft(PORT.LOANS[0]); return ['mine', 'loanEdit']; },
  'mine-emi': () => { S.emi = null; S.emiDraft = emiDraft(); S.debtSel = null; return ['mine', 'emiDates']; },
  'mine-set': () => { S.emi = { on: new Set(REMIND.map((l) => l.id)), day: Object.fromEntries(REMIND.map((l) => [l.id, l.day])), lead: 2 }; S.emiDraft = null; S.debtSel = null; return ['mine', null]; },
};
window.addEventListener('hashchange', fromHash);
// A step whose route shares its URL with the one on screen (e.g. Aatmanirbhar and the textile policy are both
// #sub-detail) fires no hashchange, so a presenter link to it would do nothing: run the preset directly.
let jumpAt = 0; // the presenter panel's links set the HDFC Bank and SIDBI demo up; any other way to a journey address keeps your own applications
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (a) jumpAt = performance.now(); }, true);
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (!a || location.hash.slice(1) !== a.dataset.jump) return; e.preventDefault(); fromHash(); });
let booted = false; // the first fromHash is the page you arrived on; later ones are presenter jumps
function fromHash() {
  const h = location.hash.slice(1); if (!PRESETS[h]) return;
  if (booted) away(); booted = true; depth = 0;
  if (performance.now() - jumpAt > 1500 && openSaved(h)) return;
  const r = PRESETS[h]() || [h, null];
  stack.length = 0; // Finance Hub home is the root; loan steps sit under Loan offers
  if (r[0] !== 'home') stack.push('home');
  if (r[0].startsWith('sub-')) { stack.push('subsidies'); if (r[0] === 'sub-estimate') stack.push('sub-detail'); }
  else if (!['home', 'subsidies', 'loans'].includes(r[0])) { stack.push('loans'); if (!['offers', 'mine'].includes(r[0])) stack.push('offers'); }
  if (['citi', 'kfs-doc', 'nesl'].includes(r[0])) stack.push('track');
  S.route = r[0]; S.sheet = r[1]; S.back = false; S.toast = null; S.waitSeen = false; clearTimeout(awayTimer); awayTimer = 0; render();
}

/* ---------------- Building blocks ---------------- */
const status = () => `<div class="status" aria-hidden="true"><span>9:41</span><span class="status__icons"><i></i><i></i><i></i></span></div>`;
const logo = (id, size = '') => (L[id].img ? `<img class="logo ${size && `logo--${size}`}" src="img/${L[id].img}" alt="">` : ui.avatar({ name: L[id].name, size: 'lg', accent: 'auto' }).replace('class="avatar', `class="logo ${size && `logo--${size}`} avatar`));
const backBtn = () => `<button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button>`;
const hbtn = (name, label, act = 'noop') => `<button type="button" class="hbtn" data-act="${act}" aria-label="${label}">${icon(name, 18)}</button>`; // 18px in the 40px disc (Shreya, 12 Dec); off the 16/20/24 icon steps by her call
const help = () => hbtn('headphones-round', 'Talk to an expert', 'help');
// The in-page AI Mitra question (Loans overview, 12 Dec; scheme detail, 14 Dec): Mitra's glass row with the one question
// the data on screen raises. It hands the question to AI Mitra; it doesn't answer in place.
// 14 Dec (Shreya: "make it a lil elegant / logo looks big / can do with motion"): an 18 mark, regular weight, an arrow in
// Mitra's blue; it arrives in mono and fills with colour, then one shine crosses it, once per visit (askReveal).
const mitraAsk = (q) => `<button type="button" class="lov-ask ${S.askSeen && S.askSeen.has(q) ? 'is-in is-done' : ''}" data-act="mitra" data-ask="${q}" aria-label="Ask AI Mitra: ${q}"><img class="lov-ask__mark" src="../../assets/img/ai-mitra.svg" width="18" height="18" alt=""><span class="grow">${q}</span>${icon('arrow-right', 16)}</button>`;
function askReveal() { // fill + shine when the row is mostly on screen; a re-render shows it already filled
  const rows = app.querySelectorAll('.lov-ask:not(.is-in), .dsk-mitrabar:not(.is-in)'); if (!rows.length) return; S.askSeen ||= new Set(); // desktop's bar reveals the same way
  const seen = (el) => { el.classList.add('is-in'); S.askSeen.add(el.dataset.ask); };
  if (reduced || !('IntersectionObserver' in window)) { rows.forEach((el) => { seen(el); el.classList.add('is-done'); }); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen(e.target); io.unobserve(e.target); } }), { threshold: 0.8 });
  rows.forEach((el) => io.observe(el)); }
const mitra = (cls = '') => ui.aiMitra().replace('class="ai-mitra"', `class="ai-mitra ${cls}" data-act="mitra"`);
const btn = (label, act, o = {}) => ui.button({ label, size: 'md', ...o, attrs: { 'data-act': act, ...(o.attrs || {}) } });
const tag = ([label, tone]) => `<span class="tag ${tone ? `tag--${tone}` : ''}">${label}</span>`;
const itile = (name, tone = '') => `<span class="itile ${tone ? `itile--${tone}` : ''}">${icon(name, 16)}</span>`;
// Finance tab icon (Shreya, 12 Dec: "Finance icon is not right, mine has a rupee in it"): the case with a rupee from the
// platform nav, Playground 7 137:9655, redrawn on a 24 grid. Bold: filled case, the rupee cut out in the pill's colour.
ICONS['case-rupee'] = `<path d="M3.172 7.172C4.015 6.328 5.23 6.092 7.252 6.026L8.752 6.002C9.143 6 9.559 6 10 6H14C14.441 6 14.857 6 15.248 6.002L16.748 6.026C18.77 6.092 19.985 6.328 20.828 7.172C22 8.343 22 10.229 22 14C22 17.771 22 19.657 20.828 20.828C19.657 22 17.771 22 14 22H10C6.229 22 4.343 22 3.172 20.828C2 19.657 2 17.771 2 14C2 10.229 2 8.343 3.172 7.172Z" stroke="currentColor" stroke-width="1.5"/><path d="M12.052 1.25H11.948C11.05 1.25 10.3 1.25 9.706 1.33C9.078 1.414 8.511 1.6 8.056 2.055C7.6 2.511 7.415 3.078 7.33 3.706C7.273 4.132 7.256 5.151 7.252 6.026L8.752 6.002C8.757 5.155 8.771 4.244 8.817 3.905C8.879 3.444 8.986 3.246 9.116 3.116C9.247 2.986 9.444 2.879 9.906 2.817C10.389 2.752 11.036 2.75 12 2.75C12.964 2.75 13.612 2.752 14.095 2.817C14.556 2.879 14.754 2.986 14.884 3.116C15.014 3.246 15.122 3.444 15.184 3.905C15.229 4.244 15.244 5.155 15.248 6.002L16.748 6.026C16.744 5.151 16.728 4.132 16.67 3.706C16.586 3.078 16.4 2.511 15.945 2.055C15.489 1.6 14.922 1.414 14.295 1.33C13.7 1.25 12.951 1.25 12.052 1.25Z" fill="currentColor"/><path d="M11.02 11.222H8.657C8.294 11.222 8 10.949 8 10.611C8 10.274 8.294 10 8.657 10H11.11C11.12 10 11.131 10 11.141 10H14.343C14.706 10 15 10.274 15 10.611C15 10.949 14.706 11.222 14.343 11.222H12.908C13.088 11.534 13.213 11.909 13.253 12.353H14.343C14.706 12.353 15 12.626 15 12.964C15 13.301 14.706 13.575 14.343 13.575H13.139C12.851 14.537 12.125 15.125 11.433 15.463C11.301 15.528 11.169 15.584 11.042 15.632L11.049 15.638C11.66 16.047 12.521 16.521 13.542 16.803C13.89 16.899 14.088 17.239 13.985 17.563C13.882 17.886 13.516 18.071 13.168 17.974C11.963 17.642 10.969 17.09 10.281 16.629C9.936 16.397 9.663 16.185 9.475 16.029C9.381 15.951 9.307 15.887 9.256 15.841C9.231 15.818 9.211 15.8 9.197 15.787L9.18 15.771L9.175 15.766L9.173 15.764L9.172 15.763L9.645 15.339C9.172 15.763 9.172 15.763 9.172 15.763C8.996 15.593 8.941 15.343 9.031 15.122C9.121 14.901 9.339 14.749 9.592 14.73L9.607 14.728C9.622 14.727 9.647 14.724 9.68 14.72C9.745 14.711 9.843 14.696 9.962 14.671C10.203 14.62 10.516 14.531 10.822 14.381C11.182 14.205 11.522 13.955 11.733 13.575H8.657C8.294 13.575 8 13.301 8 12.964C8 12.626 8.294 12.353 8.657 12.353H11.933C11.878 11.964 11.723 11.72 11.568 11.561C11.393 11.382 11.184 11.278 11.02 11.222Z" fill="currentColor" fill-rule="evenodd"/>`;
ICONS['case-rupee-bold'] = `<path d="M3.172 7.172C4.015 6.328 5.23 6.092 7.252 6.026L8.752 6.002C9.143 6 9.559 6 10 6H14C14.441 6 14.857 6 15.248 6.002L16.748 6.026C18.77 6.092 19.985 6.328 20.828 7.172C22 8.343 22 10.229 22 14C22 17.771 22 19.657 20.828 20.828C19.657 22 17.771 22 14 22H10C6.229 22 4.343 22 3.172 20.828C2 19.657 2 17.771 2 14C2 10.229 2 8.343 3.172 7.172Z" fill="currentColor"/><path d="M12.052 1.25H11.948C11.05 1.25 10.3 1.25 9.706 1.33C9.078 1.414 8.511 1.6 8.056 2.055C7.6 2.511 7.415 3.078 7.33 3.706C7.273 4.132 7.256 5.151 7.252 6.026L8.752 6.002C8.757 5.155 8.771 4.244 8.817 3.905C8.879 3.444 8.986 3.246 9.116 3.116C9.247 2.986 9.444 2.879 9.906 2.817C10.389 2.752 11.036 2.75 12 2.75C12.964 2.75 13.612 2.752 14.095 2.817C14.556 2.879 14.754 2.986 14.884 3.116C15.014 3.246 15.122 3.444 15.184 3.905C15.229 4.244 15.244 5.155 15.248 6.002L16.748 6.026C16.744 5.151 16.728 4.132 16.67 3.706C16.586 3.078 16.4 2.511 15.945 2.055C15.489 1.6 14.922 1.414 14.295 1.33C13.7 1.25 12.951 1.25 12.052 1.25Z" fill="currentColor"/><path d="M11.02 11.222H8.657C8.294 11.222 8 10.949 8 10.611C8 10.274 8.294 10 8.657 10H11.11C11.12 10 11.131 10 11.141 10H14.343C14.706 10 15 10.274 15 10.611C15 10.949 14.706 11.222 14.343 11.222H12.908C13.088 11.534 13.213 11.909 13.253 12.353H14.343C14.706 12.353 15 12.626 15 12.964C15 13.301 14.706 13.575 14.343 13.575H13.139C12.851 14.537 12.125 15.125 11.433 15.463C11.301 15.528 11.169 15.584 11.042 15.632L11.049 15.638C11.66 16.047 12.521 16.521 13.542 16.803C13.89 16.899 14.088 17.239 13.985 17.563C13.882 17.886 13.516 18.071 13.168 17.974C11.963 17.642 10.969 17.09 10.281 16.629C9.936 16.397 9.663 16.185 9.475 16.029C9.381 15.951 9.307 15.887 9.256 15.841C9.231 15.818 9.211 15.8 9.197 15.787L9.18 15.771L9.175 15.766L9.173 15.764L9.172 15.763L9.645 15.339C9.172 15.763 9.172 15.763 9.172 15.763C8.996 15.593 8.941 15.343 9.031 15.122C9.121 14.901 9.339 14.749 9.592 14.73L9.607 14.728C9.622 14.727 9.647 14.724 9.68 14.72C9.745 14.711 9.843 14.696 9.962 14.671C10.203 14.62 10.516 14.531 10.822 14.381C11.182 14.205 11.522 13.955 11.733 13.575H8.657C8.294 13.575 8 13.301 8 12.964C8 12.626 8.294 12.353 8.657 12.353H11.933C11.878 11.964 11.723 11.72 11.568 11.561C11.393 11.382 11.184 11.278 11.02 11.222Z" style="fill:var(--colorScheme-primaryContainer)" fill-rule="evenodd"/>`;
// Footer nav (Shreya, 12 Dec): Finance Hub sits under the platform's own footer with Finance selected; entering Loans
// swaps the same pill to the Loans section nav (Playground 7, 137:9641 and 137:10088). Both have four slots, so the
// pill stays put and morphs: render() lifts it out of the sliding screen and navMotion() animates the change.
const NAVS = {
  main: { label: 'Main', items: [['home', 'Home', 'home-angle'], ['business', 'Business', 'shop'], ['finance', 'Finance', 'case-rupee'], ['grow', 'Discover', 'global']] },
  loans: { label: 'Loans', items: [['loans', 'Overview', 'widget'], ['offers', 'Offers', 'banknote-2'], ['track', 'Applications', 'clipboard-list'], ['mine', 'My loans', 'wallet-money']] },
};
const navbar = (kind, cur) => { const n = NAVS[kind]; const at = n.items.findIndex(([r]) => r === cur);
  return `<div class="fnav-fade" aria-hidden="true"></div><nav class="fnav glass-nav" data-nav="${kind}" data-at="${at}" style="--at:${at}" aria-label="${n.label}"><span class="fnav__blob" aria-hidden="true"></span><div class="fnav__items">${n.items.map(([r, l, i]) => `<button type="button" data-act="nav" data-to="${r}"${r === cur ? ' aria-current="page"' : ''}>${icon(r === cur ? `${i}-bold` : i, 20)}<span>${l}</span></button>`).join('')}</div></nav>`; };
const fnav = (cur) => navbar('loans', cur); // inside Loans
const pnav = (cur) => navbar('main', cur); // platform level
// Clouds drift one way and loop. Each starts at its Figma position (p0 of the way across), and the
// negative delay also carries the elapsed time, so re-renders resume the drift instead of restarting it.
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
const sky = (subtle = false) => `<div class="skytop ${subtle === 'soft' ? 'skytop--soft' : subtle ? 'skytop--subtle' : ''}" aria-hidden="true"><i class="cloud cloud--r" style="${drift(106, 702 / 850)}"></i><i class="cloud cloud--l" style="${drift(85, 182 / 682)}"></i></div>`;
const trust = () => `<footer class="trust"><span class="trust__seal">${icon('shield-check', 28)}</span><p class="trust__line">Built for the MSMEs of Bharat</p><p class="meta">Made with care in India</p></footer>`;
// Milestone moment (Shreya, 11 Dec: "explore better delight… tacky and not modern"): a sky band, the mark fades in from
// grey to colour, a check draws itself, one shine sweeps the disc, and a small burst of brand-colour pieces fires once.
// No rings, no glow, no violet; everything rests under reduced motion.
const BURST = [[-118, -54, -40], [-96, 18, 25], [-70, -86, 60], [-40, 44, -20], [-20, -100, 35], [24, -96, -30], [48, 40, 15], [74, -78, -55], [98, 14, 40], [120, -46, -15], [-132, -10, 80], [134, -6, -70], [-58, 70, 45], [62, 72, -35]];
const confetti = () => `<div class="ms__burst" aria-hidden="true">${BURST.map(([x, y, r], i) => `<i style="--x:${x}px;--y:${y}px;--r:${r}deg;animation-delay:${420 + (i % 5) * 30}ms"></i>`).join('')}</div>`;
const hero = (inner) => `<div class="sheet__sky" aria-hidden="true"><i class="cloud cloud--sheet-r"></i><i class="cloud cloud--sheet-l"></i></div>
  <div class="ms">${confetti()}<div class="ms__disc">${inner}<span class="ms__shine" aria-hidden="true"></span></div><span class="ms__tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.5 12.5l3.6 3.6 7.4-8.2"/></svg></span></div>`;
const kv = (pairs) => pairs.map(([a, b]) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`).join('');
const sk = (w, h = 12, c = '') => `<span class="sk ${c}" style="width:${w};height:${h}px"></span>`;
const hdr = ({ title, lender, sub, actions = help(), plain = false, compact = false }) => `<header class="hdr ${plain ? 'hdr--plain' : 'on-sky'} ${compact ? 'hdr--compact' : ''}">${backBtn()}${lender
  ? `<div class="hdr__lender">${logo(lender, 'md')}<div><b>${L[lender].name}</b><span>${L[lender].type}</span></div></div>`
  : `<div class="grow" style="min-width:0"><h1 class="hdr__title">${title}</h1>${sub ? `<span class="hdr__sub">${sub}</span>` : ''}</div>`}${actions}</header>`;

function offerCard(id) {
  // With "your amount" set, the card quotes what this lender would lend at it: amount, EMI, fee in rupees. A lender
  // that can't lend that much says so (Sanchari, 11 Dec). Without it, the card shows the lender's maximum as before.
  const l = L[id]; const on = S.compare.has(id); const need = S.need;
  const a = need ? want(id, need) : l.upto; const short = need && l.upto < need;
  const emi = need ? emiOf(a, l.rate, l.tenure) : l.emi;
  return `<article class="lcard ${on ? 'is-picked' : ''}">
    <div class="lcard__head">${logo(id)}${l.badge ? tag(l.badge) : ''}</div>
    <div class="lcard__id"><p class="name">${l.name}</p><p class="sub">${l.type}</p></div>
    <div class="lcard__figs"><div><p class="lbl">${need ? 'Loan amount' : 'Loan up to'}</p><p class="fig">${short ? `<span class="is-short">${lakh(a)}<span class="sr-only">, this lender's limit, less than your ${lakh(need)}</span></span>` : lakh(a)}</p></div><div><p class="lbl">Interest</p><p class="fig">${l.rate.toFixed(2)}%<small>p.a.</small></p></div></div>
    <div class="lcard__rows">${kv([
      // A lender that can't lend your amount shows its limit as the loan amount, in the warning colour; no separate
      // "Lends up to" row (Shreya, 13 Dec: "instead of this, just make the amount warning color").
      ['Tenure', `${l.tenure / 12} years`], ['Est. EMI', `${inr(emi)}/mo`], ['Processing fee', need ? `${inr((a * l.fee) / 100)} · ${l.fee}%` : `${l.fee}%`]])}</div>
    <div class="lcard__acts">${ui.check({ label: 'Compare', checked: on, attrs: { 'data-act': 'compare', 'data-id': id } })}${ui.button({ label: 'Apply now', variant: 'secondary', size: 'sm', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'apply-one', 'data-id': id } })}</div>
  </article>`;
}
// "Your amount" is the first chip of the Figma sort-and-filter row (Shreya chose it over a card bar and a heading
// pill; ref Tripadvisor's dates chip). White with a hairline until set, then soft blue like any chosen chip.
// Unset, a nudge sits above the filters (Shreya: "a nudge… above filters"). Two options stay switchable from the
// presenter panel until one is ruled (Shreya, 11 Dec: "keep options for now"); both share the copy and hierarchy she
// liked: "How much do you need?" over "See your EMI with each lender". The whole nudge is one button.
//   A · refined (Figma Hand-Offs 57:996): her composition on primaryContainer, a Solar arrow in a raised dot, her money bag.
//   A · soft secondary ('a2'): the same nudge on secondaryContainer (Shreya: "keep this, but also a soft secondary").
//   B · sky + button (57:1191): the ruled cloud panel and a white raised "Set amount" pill.
const NUDGE_OPTS = ['a', 'a2', 'b'];
// The nudge is final (Shreya, 13 Dec: "No need for amount nudge anymore. We have a final… We went with a neutral"): option A,
// which renders the neutral surface (.nudge--a on surfaceContainerLow, no stroke, 12 Dec), for everyone. The presenter switch
// (whose "A · Blue" label was stale) is gone and a stored pick no longer applies. ?nudge= still previews the others.
let nudgeOpt = new URLSearchParams(location.search).get('nudge') || 'a';
if (!NUDGE_OPTS.includes(nudgeOpt)) nudgeOpt = 'a';
const amountNudge = () => (nudgeOpt !== 'b'
  ? `<button type="button" class="nudge nudge--a ${nudgeOpt === 'a2' ? 'nudge--sec' : ''}" data-act="need"><span class="nudge__text"><span class="nudge__row"><span class="nudge__t">How much do you need?</span><span class="nudge__go" aria-hidden="true">${icon('alt-arrow-right', 16)}</span></span><span class="nudge__s">See your EMI with each lender</span></span><img class="nudge__art" src="img/money-bag.webp" alt=""></button>`
  : `<button type="button" class="nudge nudge--b skypanel" data-act="need"><span class="nudge__text"><span class="nudge__t">How much do you need?</span><span class="nudge__s">See your EMI with each lender</span></span><span class="nudge__btn">Set amount</span></button>`);
function setNudge(opt) {
  nudgeOpt = opt; localStorage.setItem('opl-nudge', opt);
  document.querySelectorAll('[data-nudge]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.nudge === opt)));
  if (S.route === 'offers' && prevRoute) render(false); // not on boot: rendering here first replaced a deep-link hash with #offers
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-nudge]'); if (b) setNudge(b.dataset.nudge); });
const amountChip = () => `<button type="button" class="chip chip--amount" data-static data-act="need" aria-pressed="${S.need ? 'true' : 'false'}" aria-label="${S.need ? `Your amount, ${lakh(S.need)}. Change it` : 'Set the amount you need'}">${icon('hand-money', 16)}<span>${S.need ? lakh(S.need) : 'Set amount'}</span></button>`;
const byFit = (ids) => (S.need ? [...ids].sort((x, y) => (L[x].upto < S.need) - (L[y].upto < S.need)) : ids); // lenders that can't lend it go last


/* Compare tray: the selected lenders' logos, removable, up to 3 (old prototype 382:35963, in the new VD) */
const MAX_COMPARE = 3;
function compareTray() {
  const ids = [...S.compare];
  const slots = ids.map((id) => `<span class="ctray__slot">${logo(id, 'tray')}<button type="button" class="ctray__x" data-act="compare-x" data-id="${id}" aria-label="Remove ${L[id].name}">${icon('close', 12)}</button></span>`).join('')
    + Array.from({ length: MAX_COMPARE - ids.length }, () => `<button type="button" class="ctray__add" data-act="compare-add" aria-label="Add a loan to compare">${icon('add-circle', 20)}</button>`).join('');
  return `<div class="ctray" id="ctray"><div class="ctray__head"><p class="ctray__title">Comparing ${ids.length} of ${MAX_COMPARE} loans</p><button type="button" class="ctray__clear" data-act="clear-compare">Clear all</button></div>
    <div class="ctray__row"><div class="ctray__logos">${slots}</div>${btn('Compare', 'go-compare', { iconRight: 'alt-arrow-right', disabled: ids.length < 2 })}</div></div>`;
}

/* Key-step stepper (Track): Accept KFS → Lender verification → Sign sanction letter */
const KEY = [1, 2, 3];
const keyStates = (at) => KEY.map((k) => stageState(k, at));
function kstep(id, states) {
  const prev = lastKey[id]; lastKey[id] = states.join();
  const changed = (i) => prev && prev.split(',')[i] !== states[i];
  const node = (i) => `<span class="node node--${states[i]} ${changed(i) ? 'is-new' : ''}">${icon(STAGES[KEY[i]].icon, 16)}</span>`;
  const line = (i) => `<span class="kstep__line ${states[i] === 'done' ? 'is-done' : ''}"></span>`;
  return `<div class="kstep" aria-label="Progress"><div class="kstep__track">${node(0)}${line(0)}${node(1)}${line(1)}${node(2)}</div>
    <div class="kstep__labels">${KEY.map((k, i) => `<span class="${states[i] === 'todo' ? 'is-todo' : ''}">${STAGES[k].label}</span>`).join('')}</div></div>`;
}

/* Detail timeline: all five stages, done → current → upcoming */
function timeline(at, nowSub, doneSub = DONE_SUB, extraAt = '') {
  return `<div class="tl">${STAGES.map((s, i) => {
    const st = stageState(i, at);
    const t = st === 'done' ? s.done : s.label;
    const sub = st === 'done' ? doneSub[i] : i === at ? nowSub : '';
    return `<div class="tl__row ${st === 'done' ? 'is-done' : ''} ${st === 'todo' ? 'is-todo' : ''}"><span class="node node--${st}">${icon(s.icon, 16)}</span><div class="tl__text"><p class="tl__t">${t}</p>${sub ? `<p class="tl__s">${sub}</p>` : ''}${i === at && extraAt ? `<div class="tl__extra">${extraAt}</div>` : ''}</div></div>`;
  }).join('')}</div>`;
}
const statusCard = (title, sub, tl, foot = '') => `<section class="ccard"><div class="ccard__head"><h2 class="ccard__title">${title}</h2>${sub ? `<p class="meta">${sub}</p>` : ''}</div>${tl}${foot}</section>`;
const acc = (title, body, open = true) => `<details class="acc" ${open ? 'open' : ''}><summary>${title}${icon('alt-arrow-down', 20)}</summary><div class="acc__body">${body}</div></details>`;
const irows = (items) => items.map(([ic, t, tone]) => `<div class="irow">${itile(ic, tone)}<span>${t}</span></div>`).join('');
const contact = (domain) => acc('Branch details', `
  <div class="irow">${itile('phone')}<span><a href="tel:02612345678">0261 2345 678</a></span><button type="button" aria-label="Copy phone number" data-act="copy" data-what="Phone number">${icon('copy', 16)}</button></div>
  <div class="irow">${itile('letter')}<span><a href="mailto:ringroad.surat@${domain}">ringroad.surat@${domain}</a></span><button type="button" aria-label="Copy email" data-act="copy" data-what="Email">${icon('copy', 16)}</button></div>`, false);
// One WhatsApp updates control everywhere: WhatsApp's own mark, the label, the switch trailing; the whole row toggles (Shreya, 13 Dec)
const waSwitch = () => `<label class="switch wa"><img class="wa__logo" src="../../assets/img/whatsapp.png" width="24" height="24" alt=""><span class="wa__t">Get WhatsApp updates</span><input type="checkbox" role="switch" checked data-act="wa"><span class="switch__track"></span></label>`;
const whatsapp = () => `<div class="ccard rowcard">${waSwitch()}</div>`;
const withdrawBtn = (who) => ui.button({ label: 'Withdraw application', variant: 'ghost', size: 'md', className: 'danger-link', attrs: { 'data-act': 'withdraw', 'data-id': who } });
const figPanel = (label, value, cells, foot = '') => `<section class="ccard figcard"><div class="skypanel"><p class="lbl">${label}</p><p class="fig--xl">${value}</p></div>
  <div class="figgrid">${cells.map(([l, v]) => `<div><p class="lbl">${l}</p><p class="fig">${v}</p></div>`).join('')}</div>${foot ? `<div class="figcard__foot">${foot}</div>` : ''}</section>`;
const offline = () => (S.ui === 'offline' ? `<div class="section">${ui.banner({ tone: 'warning', title: 'You’re offline', body: 'Showing what we had at 9:41 am. We’ll refresh when you’re back online.' })}</div>` : '');
const errorBlock = (what) => `<div class="state"><span class="state__icon state__icon--err">${icon('danger-circle', 28)}</span><h2>Couldn’t load ${what}</h2><p>Check your connection and try again. Your applications are safe.</p>${btn('Try again', 'retry', { variant: 'secondary' })}</div>`;

/* ---------------- Screens ---------------- */
const SCREENS = {};

SCREENS.offers = () => `
  <section class="screen">
    ${sky()}${status()}
    ${hdr({ title: 'Loan offers', actions: hbtn('bell', 'Notifications') + help() })}
    <div class="body on-sky">
      <h2 class="section__title section__title--page">Top 3 picks</h2>
      <div class="picks">${PICKS.map(offerCard).join('')}</div>
      <div class="section section--after-picks">
        <h2 class="section__title section__title--page">All offers (${ALL.length})</h2>
        ${S.need ? '' : amountNudge()}
        <div class="chiprow" aria-label="Sort and filter">
          ${S.need ? amountChip() : ''}
          <button type="button" class="chip" data-static data-act="noop">${icon('tuning-2', 16)}<span>Filters</span></button>
          <button type="button" class="chip" data-static data-act="noop" aria-haspopup="listbox">${icon('sort', 16)}<span>Lowest interest</span>${icon('alt-arrow-down', 16)}</button>
          <span class="chiprow__div" aria-hidden="true"></span>
          ${['Working capital', 'Term loan', 'Cash credit'].map((t) => ui.chip({ label: t, selected: S.cats.has(t), attrs: { 'data-act': 'cat', 'data-id': t, 'data-static': '' } })).join('')}
        </div>
        ${byFit(ALL).map(offerCard).join('')}
      </div>
      <div class="${S.compare.size ? 'spacer-tray' : 'spacer-nav'}"></div>
    </div>
    ${S.compare.size ? compareTray() : `${mitra()}${fnav('offers')}`}
  </section>`;

SCREENS.compare = () => {
  const ids = [...S.compare].length >= 2 ? [...S.compare] : ['citi', 'sidbi'];
  const colw = ids.length <= 2 ? 131 : 112;
  const need = S.need;
  // With "your amount" set, only lenders that can lend it compete for best: a smaller loan's lower EMI isn't a better deal.
  const fair = need ? ids.filter((i) => L[i].upto >= need) : ids;
  const bestBy = (f, low = true) => { if (fair.length < 2) return new Set(); const v = fair.map(f); const t = low ? Math.min(...v) : Math.max(...v); return new Set(v.every((x) => x === v[0]) ? [] : fair.filter((i, k) => v[k] === t)); };
  const best = (key, low = true) => bestBy((i) => L[i][key], low); const at = (id) => (need ? want(id, need) : L[id].upto); // compare at "your amount" when set
  const emiFor = (id) => (need ? emiOf(at(id), L[id].rate, L[id].tenure) : L[id].emi);
  const rows = [
    { label: 'Lender', h: 76, cell: (id) => `<div class="stack gap-6">${logo(id, 'sm')}<span>${L[id].name}</span></div><button type="button" class="cell-x" aria-label="Remove ${L[id].name}" data-act="uncompare" data-id="${id}">${icon('close-circle', 16)}</button>`, cls: 'cell--lender' },
    { label: 'Loan type', cell: (id) => L[id].type, same: ids.every((i) => L[i].type === L[ids[0]].type) },
    { label: 'Loan amount', sub: need ? 'Your amount' : '', cell: (id) => (!need ? `Up to ${lakh(L[id].upto)}` : L[id].upto < need ? `<span class="is-short">${lakh(at(id))}<span class="sr-only">, this lender's limit, less than your amount</span></span>` : lakh(at(id))), best: need ? new Set() : best('upto', false) },
    { label: 'Interest', sub: 'Floating, RBLR-linked', cell: (id) => `${L[id].rate.toFixed(2)}% p.a.`, best: best('rate') },
    { label: 'APR', sub: 'Yearly cost incl. fees', cell: (id) => `${L[id].apr.toFixed(2)}%`, best: best('apr') },
    { label: 'Tenure', cell: (id) => `${L[id].tenure / 12} years`, same: true },
    { label: 'Est. EMI', sub: need ? `Per month, at ${lakh(need)}` : 'Per month, at the full amount', cell: (id) => inr(emiFor(id)), best: bestBy(emiFor) },
    { label: 'Processing fee', sub: 'One time, incl. GST', cell: (id) => (need ? `${inr((at(id) * L[id].fee) / 100)}<small>${L[id].fee}%</small>` : `${L[id].fee}%`), best: bestBy((id) => (need ? at(id) * L[id].fee : L[id].fee)) },
    { label: 'Collateral', cell: (id) => `${L[id].collateral}<small>${L[id].cover}</small>` },
    { label: 'Money in', sub: 'Estimate, after signing', cell: (id) => L[id].days },
    { label: 'Pick your loan', cell: (id) => ui.chip({ label: S.picked.has(id) ? 'Selected' : 'Select', size: 'sm', tone: 'charcoal', selected: S.picked.has(id), attrs: { 'data-act': 'pick', 'data-id': id, 'data-static': '' } }) },
  ].filter((r) => !(S.diffOnly && r.same));
  const picked = ids.filter((i) => S.picked.has(i));
  return `
  <section class="screen ${S.back ? 'is-back' : ''}">
    ${status()}${hdr({ title: 'Compare loans', sub: S.need ? `At ${lakh(S.need)}, your amount` : '', plain: true })}
    <div class="body">
      <div class="diffrow"><span class="body-m">Show differences only</span>${ui.toggle({ checked: S.diffOnly, attrs: { 'data-act': 'diff', 'aria-label': 'Show differences only' } })}</div>
      <div class="ctable">
        <div class="ctable__labels">${rows.map((r) => `<div class="cell cell--label" style="--rowh:${r.h || 56}px">${r.label}${r.sub ? `<small>${r.sub}</small>` : ''}</div>`).join('')}</div>
        <div class="ctable__cols">${ids.map((id) => `<div class="ccol" style="--colw:${colw}px">${rows.map((r) => `<div class="cell ${r.cls || ''} ${r.best?.has(id) ? 'is-best' : ''}" style="--rowh:${r.h || 56}px">${r.cell(id)}</div>`).join('')}</div>`).join('')}</div>
      </div>
      <div class="spacer-foot"></div>
    </div>
    <div class="foot">${btn(picked.length ? `Apply to ${picked.length} lender${picked.length > 1 ? 's' : ''}` : 'Pick a loan to apply', 'proceed', { disabled: !picked.length })}</div>
  </section>`;
};

/* Loan amount sheet (Shreya: "a straightforward bottom sheet"). Opens from Apply now and from Compare, in the
   apply sheet's frame; Continue turns the same sheet into the confirm step. One centred figure you can tap to type
   (Aave), a slider, and the EMI moving with it. One ask for every lender picked; a lender whose limit is lower is
   asked for its limit. */
const figW = (v) => `${Math.max((v.match(/\d/g) || []).length, 1) + (v.match(/,/g) || []).length * 0.4 + 0.1}ch`; // commas are narrow
function startAmount() { S.amount = S.need ? Math.min(S.need, amtMax()) : amtMax(); S.amtLast = S.amount; S.amtErr = ''; }
const eligLine = (n) => { const k = ALL.filter((id) => L[id].upto >= n).length; return k === ALL.length ? `All ${k} lenders lend this much` : `${k} of ${ALL.length} lenders lend this much`; };
const pctOf = (n) => ((clampAmt(n) - AMT.min) / (amtMax() - AMT.min)) * 100;
// One lender row, shared by both apply steps so Continue changes only what is around the list (Shreya: vertical over
// side-by-side cards; no carousel, since a sideways swipe would fight the slider and hide the comparison).
// Hierarchy (Shreya, 11 Dec: the row "deprioritised the original amount"): the amount and the EMI are equal figures
// (display face, 18 light), the amount under the lender name, the EMI under "Est. EMI · 36 months". A lender asked for
// less than your amount (its limit) shows that figure in the warning colour only, read out for screen readers.
function lenderRow(id, n) {
  const l = L[id]; const a = want(id, n); const capped = n > l.upto;
  const amt = capped ? `<span class="is-short">${lakh(a)}<span class="sr-only">, its limit, less than your ${lakh(n)}</span></span>` : lakh(a);
  return `<div class="lenders__row">${logo(id, 'sm')}<div class="grow"><p class="lenders__name">${l.name}</p><p class="lenders__fig">${amt}</p></div>
    <div class="lenders__emi"><p class="lenders__lbl">Est. EMI · ${l.tenure} months</p><p class="lenders__fig">${inr(emiOf(a, l.rate, l.tenure))}<small>/mo</small></p></div></div>`;
}
const lenderRows = (n) => S.applyTo.map((id) => lenderRow(id, n)).join('');
// Minimal pass (Shreya, 11 Dec: "a bit minimal… centre align"): the question, the figure, the slider, the EMI, the action.
// Cut as repeats: the limit line (the slider's end says it), the Lakh echo, the pen, rate and fee, the KFS note.
// The EMI comes back as one card per lender (second round).
// The money pile (Shreya, 12 Dec: her podium and bundle art "to elevate and add some delight" to the amount selector):
// one bundle per ₹10 Lakh asked (any part of one counts), stacked on the podium, each a step higher and nudged like her
// 3-stack. Dragging up drops a bundle on; dragging down lifts the top one off; letting go settles the top bundle.
// Coins were tried (13 Dec) and dropped: "too awkwardly symmetrical when it lands up… maybe we could skip?"
// Decorative, so hidden from readers.
const PILE_DX = [0, -7, 6, -4];
const pileCount = (n) => Math.min(8, Math.max(1, Math.ceil(n / 10e5)));
const pileB = (i, cls = '') => `<span class="amt-pile__b ${cls}" style="--i:${i};--dx:${PILE_DX[i % 4]}px;--d:${i * 90}ms"><img src="img/money/bundle.png" alt=""></span>`;
const amtPile = (n) => `<div class="amt-pile" aria-hidden="true" style="--h:${30 + (pileCount(amtMax()) - 1) * 12 + 36}px"><img class="amt-pile__pod" src="img/money/podium.webp" alt="">${Array.from({ length: pileCount(n) }, (_, i) => pileB(i)).join('')}</div>`;
function paintPile(n) {
  const pile = app.querySelector('.amt-pile'); if (!pile) return; const k = pileCount(n);
  let have = [...pile.querySelectorAll('.amt-pile__b:not(.is-leaving)')];
  while (have.length < k) { pile.insertAdjacentHTML('beforeend', pileB(have.length, reduced ? '' : 'is-drop')); have = [...pile.querySelectorAll('.amt-pile__b:not(.is-leaving)')]; }
  while (have.length > k) { const b = have.pop(); if (reduced) { b.remove(); continue; } b.classList.add('is-leaving'); b.addEventListener('animationend', () => b.remove(), { once: true }); setTimeout(() => b.remove(), 400); }
}
function settlePile() {
  const pile = app.querySelector('.amt-pile'); if (!pile || reduced) return;
  pile.classList.remove('is-settle'); void pile.offsetWidth; pile.classList.add('is-settle');
}
function amountSheet() {
  const max = amtMax(); const n = S.amount; const offers = S.amtFor === 'offers'; const toCompare = S.amtFor === 'compare';
  return `<div class="sheet__sky" aria-hidden="true"></div>
    <div class="sheet__grab sheet__grab--sky"></div>
    ${amtPile(clampAmt(n))}
    <div class="apply__head"><h2 class="sheet__title sheet__title--sm">How much do you need?</h2></div>
    <label class="amt__field" for="amt-input"><span class="amt__fig"><span class="amt__cur" aria-hidden="true">₹</span><input id="amt-input" class="amt__input" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="${digits(n)}" style="width:${figW(digits(n))}" aria-label="Loan amount in rupees" aria-describedby="amt-help"></span></label>
    <p class="amt__help" id="amt-help" aria-live="polite">${S.amtErr}</p>
    <div class="amt__slide">
      <input type="range" id="amt-range" class="range" min="${AMT.min}" max="${max}" step="${AMT.step}" value="${clampAmt(n)}" style="--p:${pctOf(n)}%" aria-label="Loan amount" aria-valuetext="${lakh(clampAmt(n))}">
      <div class="range__ends"><span class="meta">${lakh(AMT.min)}</span><span class="meta">${lakh(max)}</span></div>
    </div>
    ${offers ? `<p class="amt__elig" id="amt-elig">${eligLine(clampAmt(n))}</p>` : `<div class="lenders" id="amt-est" aria-live="off">${lenderRows(clampAmt(n))}</div>`}
    <div class="sheet__actions">${btn(offers ? 'Show offers' : toCompare ? 'Compare loans' : 'Continue', 'amount-next', { iconRight: offers ? null : 'alt-arrow-right', disabled: !!S.amtErr, attrs: { id: 'amt-next' } })}${ui.button(offers && S.need ? { label: 'Clear amount', variant: 'ghost', size: 'md', attrs: { 'data-act': 'need-clear' } } : { label: 'Cancel', variant: 'ghost', size: 'md', attrs: { 'data-act': 'close-sheet' } })}</div>`;
}
// Updates in place while dragging or typing, so the slider keeps its grip and the field keeps focus.
function paintAmount({ typing = false } = {}) {
  const n = S.amount; const c = clampAmt(n);
  const inp = app.querySelector('#amt-input'); const rng = app.querySelector('#amt-range');
  if (inp) { if (!typing) inp.value = digits(n); inp.style.width = figW(inp.value); }
  if (rng) { rng.value = c; rng.style.setProperty('--p', `${pctOf(c)}%`); rng.setAttribute('aria-valuetext', lakh(c)); }
  const help = app.querySelector('#amt-help'); if (help) help.textContent = S.amtErr;
  const est = app.querySelector('#amt-est'); if (est) est.innerHTML = lenderRows(c);
  const elig = app.querySelector('#amt-elig'); if (elig) elig.textContent = eligLine(c);
  const next = app.querySelector('#amt-next'); if (next) next.disabled = !!S.amtErr;
  paintPile(c);
}
app.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'amt-range') { S.amount = +t.value; S.amtLast = S.amount; S.amtErr = ''; paintAmount(); }
  if (t.id === 'amt-input') {
    const raw = t.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 9); const n = +raw;
    t.value = raw ? digits(n) : '';
    S.amtErr = !raw ? 'Enter an amount' : n < AMT.min ? `The least you can ask for is ${lakh(AMT.min)}` : n > amtMax() ? `The most you can ask for is ${lakh(amtMax())}` : '';
    if (raw) S.amount = n; if (raw && !S.amtErr) S.amtLast = n;
    paintAmount({ typing: true });
  }
});
app.addEventListener('change', (e) => { if (e.target.id === 'amt-range' || e.target.id === 'amt-input') settlePile(); });
app.addEventListener('focusout', (e) => { // leaving the field settles it inside the range
  if (e.target.id !== 'amt-input' || !S.amtErr) return;
  S.amount = e.target.value ? clampAmt(S.amount) : S.amtLast; S.amtLast = S.amount; S.amtErr = ''; paintAmount();
});
app.addEventListener('focusin', (e) => { // caret at the end, not select-all: the blue selection read as a glitch when the dialog focuses the field (Shreya, 13 Dec)
  if (e.target.id === 'amt-input') setTimeout(() => { const n = e.target.value.length; e.target.setSelectionRange(n, n); }, 0); });

/* Sending lives on Track (Shreya, 11 Dec: "this step is supposed to directly take you to loan applications… it's
   basically the track loan applications page"). Submit lands on Track.
   Waiting (Shreya, 15 Dec, from Nehal's call: "we should tell people they can leave and come back, we'll notify"): until
   the offers arrive there are no lender cards, only one card for the whole application. Its copy is Nehal's proto's
   (Shreya: "match this copy for wait state"): "being processed", up to 10 minutes, you can leave, and four steps
   (submitted, shared securely, lender assessment, final offer and KFS) that tick over as the lenders work; the current
   step's node carries the spinner. Leave and the offers still arrive: a toast with View, wherever you are. The prototype
   shortens the wait to a few seconds. */
const SEND_STEPS = 4;
const SEND_STEP_MS = 1500;
const applied = () => S.apps; // submitted applications (S.applyTo is the pick you are about to apply to)
const andList = (ids) => { const n = ids.map((id) => L[id].name); return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n[n.length - 1]}` : n[0]; };
const sendLine = (id, i) => { if (id === 'all') { const ids = applied(); const n = andList(ids); const v = ids.length > 1 ? 'are' : 'is';
    return [`Sending your ${ids.length > 1 ? 'applications' : 'application'}`, `Sharing your details with ${n}`, `${n} ${v} checking your profile`, `${n} ${v} preparing your ${ids.length > 1 ? 'offers' : 'offer'} and KFS`][i]; }
  const n = L[id].name; return [`Creating your application`, `Sharing your details with ${n}`, `${n} is checking your profile`, `${n} is preparing your offer and KFS`][i]; };
const sendSegs = (i) => Array.from({ length: SEND_STEPS }, (_, k) => `<i class="${k < i ? 'is-done' : k === i ? 'is-now' : ''}"></i>`).join('');
const sending = () => applied().some((id) => stageOf(id) === 'waiting') && S.sending < SEND_STEPS;
const offersIn = () => { for (const id of applied()) if (stageOf(id) === 'waiting') S.stage[id] = 'kfs'; };
const waitSteps = (ids) => { const many = ids.length > 1; return [
  ['plain', many ? 'Applications submitted' : 'Application submitted', `${ids.length} ${many ? 'applications' : 'application'} created with your consent`],
  ['shield-check', 'Details shared securely', `Your business, GST and bank details are shared with the selected ${many ? 'lenders' : 'lender'}`],
  ['user-check-rounded', 'Lender assessment', 'Each lender checks your application to prepare a final offer'],
  ['document-text', 'Final offer and KFS', 'You can review and accept one KFS']]; };
// Structure as Nehal's proto (Shreya: "also in terms of structure"): an icon, the title and what to expect centred, the
// lenders as chips, then the steps. The steps read as status updates (Shreya: "it needs to look like status updates…
// this is not how it is usually shown"; Public, Plum, Grab, Mercury, Revolut Business): one line joining the nodes, done
// in success tint, the current one live (a ring turns round its node), pending muted. No row dividers.
const waitCard = (i = S.sending) => { const ids = applied(); const many = ids.length > 1;
  const rows = waitSteps(ids).map(([ic, t, sub], k) => { const st = k < i ? 'done' : k === i ? 'progress' : 'todo';
    return `<div class="tl__row ${st === 'done' ? 'is-done' : st === 'todo' ? 'is-todo' : 'is-now'}"><span class="node node--${st}${st === 'progress' ? ' node--spin' : ''}">${icon(ic, 16)}</span><div class="tl__text"><p class="tl__t">${t}</p><p class="tl__s">${sub}</p></div></div>`; }).join('');
  return `<div class="twait" data-wait role="status" aria-live="polite">
    <span class="twait__icon" aria-hidden="true">${icon('plain', 28)}</span>
    <h2 class="twait__title">Your ${many ? 'applications are' : 'application is'} being processed</h2>
    <p class="twait__sub">This may take up to 10 minutes. You can leave this page. We’ll notify you by SMS and email once the ${many ? 'lenders respond' : 'lender responds'}.</p>
    <div class="wchips">${ids.map((id) => `<span class="wchip">${logo(id, 'sm')}<span>${L[id].name} · ${L[id].type}</span></span>`).join('')}</div>
    <div class="wsteps tl">${rows}</div>
    ${ui.button({ label: 'Back to Overview', variant: 'secondary', size: 'md', block: true, attrs: { 'data-act': 'nav', 'data-to': 'loans' } })}
  </div>`; };
let awayTimer = 0; // the offers arrive even if you've left Track (both views: a toast with View)
function arriveAway() { awayTimer = 0; if (!sending() || S.route === 'track') return;
  S.sending = SEND_STEPS; offersIn(); toast(`${andList(applied())} sent ${applied().length > 1 ? 'their offers' : 'its offer'} and KFS`, 'lov-track'); }
function stepSend() { // advance in place so segments fill; at the end both offers arrive together
  if (S.route !== 'track' || !sending() || S.ui !== 'default') return;
  S.sending++;
  const card = app.querySelector('[data-wait]'); if (card) card.outerHTML = waitCard(); // the steps tick over in place
  if (S.sending >= SEND_STEPS) { app.querySelectorAll('.send__bar i').forEach((seg) => { seg.className = 'is-done'; }); later(() => { offersIn(); toast(`${andList(applied())} sent ${applied().length > 1 ? 'their offers' : 'its offer'} and KFS`); }, 320); return; }
  const i = S.sending;
  app.querySelectorAll('[data-send]').forEach((el) => { el.querySelector('.send__t').textContent = sendLine(el.dataset.send, i); el.querySelector('.send__bar').innerHTML = sendSegs(i); });
  later(stepSend, SEND_STEP_MS);
}

/* Track */
// Any lender's application card (HDFC Bank's as drawn); SIDBI keeps its own
function citiCard() { return lenderCard(id); }
function lenderCard(id) {
  const K = OFFER[id]; const st = stageOf(id);
  if (st === 'closed') return closedCard(id, `Closed when you accepted ${L[won()].name}’s KFS`, lakh(K.amount), `${K.rate.toFixed(2)}%`);
  const c = copyOf(id, st); const pre = c.at < 1; const states = c.at >= 4 ? ['done', 'done', 'done'] : keyStates(c.at);
  const cta = c.cta ? btn(c.cta, `open-${id}`, { iconRight: 'alt-arrow-right' }) : ui.button({ label: 'View details', variant: 'secondary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': `open-${id}` } });
  return `<article class="lcard lcard--l1" data-act="open-${id}" role="button" tabindex="0" aria-label="${L[id].name} application">
    <div class="lcard__head">${logo(id)}${tag(c.tag)}</div>
    <div class="lcard__id"><p class="name">${L[id].name}</p><p class="sub">${L[id].type}</p></div>
    <div class="lcard__figs"><div><p class="lbl">${pre ? 'Applied for' : c.at >= 3 ? 'Sanctioned' : 'Offer'}</p><p class="fig">${pre ? lakh(want(id, S.asked)) : lakh(K.amount)}</p></div><div><p class="lbl">Interest</p><p class="fig">${K.rate.toFixed(2)}%<small>p.a.</small></p></div></div>
    ${kstep(id, states)}
    <div class="lcard__cta">${cta}</div>
  </article>`;
}
function closedCard(id, why, amount, rate) {
  return `<article class="lcard lcard--l1" data-act="open-${id}" role="button" tabindex="0" aria-label="${L[id].name} application">
    <div class="lcard__head">${logo(id)}${tag(['Closed', ''])}</div>
    <div class="lcard__id"><p class="name">${L[id].name}</p><p class="sub">${why}</p></div>
    <div class="lcard__figs"><div><p class="lbl">Offer</p><p class="fig">${amount}</p></div><div><p class="lbl">Interest</p><p class="fig">${rate}<small>p.a.</small></p></div></div>
    ${kstep(id, ['todo', 'todo', 'todo'])}
    <div class="lcard__cta">${ui.button({ label: 'View details', variant: 'secondary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': `open-${id}` } })}</div>
  </article>`;
}
const cardFor = (id) => (id === 'sidbi' ? sidbiCard() : lenderCard(id));
function sidbiCard() {
  if (S.sidbi === 'closed') return closedCard('sidbi', `Closed when you accepted ${L[won()].name}’s KFS`, lakh(KS.amount), '8.90%');
  const c = {
    waiting: { tag: ['Sending', 'info'], lbl: 'Applied for', fig: lakh(want('sidbi', S.asked)), states: ['todo', 'todo', 'todo'] },
    kfs: { tag: ['Accept by 13 Dec', 'warning'], lbl: 'Offer', fig: lakh(KS.amount), states: keyStates(1), cta: 'Review KFS' },
    lsp: { tag: ['In verification', 'info'], lbl: 'Offer', fig: lakh(KS.amount), states: keyStates(2) },
  }[S.sidbi] || (() => { const j = copyOf('sidbi', S.sidbi); return { tag: j.tag, lbl: 'Sanctioned', fig: lakh(KS.amount), states: j.at >= 4 ? ['done', 'done', 'done'] : keyStates(j.at), cta: j.cta === 'Sign sanction letter' ? j.cta : '' }; })();
  const cta = c.cta ? btn(c.cta, 'open-sidbi', { iconRight: 'alt-arrow-right' }) : ui.button({ label: 'View details', variant: 'secondary', size: 'md', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'open-sidbi' } });
  return `<article class="lcard lcard--l1" data-act="open-sidbi" role="button" tabindex="0" aria-label="SIDBI application">
    <div class="lcard__head">${logo('sidbi')}${tag(c.tag)}</div>
    <div class="lcard__id"><p class="name">SIDBI</p><p class="sub">${L.sidbi.type}</p></div>
    <div class="lcard__figs"><div><p class="lbl">${c.lbl}</p><p class="fig">${c.fig}</p></div><div><p class="lbl">Interest</p><p class="fig">8.90%<small>p.a.</small></p></div></div>
    ${kstep('sidbi', c.states)}
    <div class="lcard__cta">${cta}</div>
  </article>`;
}
const trackSkeleton = () => [0, 1].map(() => `<div class="skcard"><div class="row" style="justify-content:space-between">${sk('48px', 48, 'sk--c')}${sk('88px', 24, 'sk--c')}</div>${sk('40%', 16)}${sk('60%', 12)}<div class="row gap-32" style="margin-top:var(--spacing-s8)">${sk('30%', 24)}${sk('30%', 24)}</div>${sk('100%', 40, 'sk--c')}<div class="row" style="justify-content:space-between">${sk('30px', 30, 'sk--c')}${sk('30px', 30, 'sk--c')}${sk('30px', 30, 'sk--c')}</div></div>`).join('');
SCREENS.track = () => {
  const loading = S.ui === 'loading' || !S.trackReady;
  let content;
  if (S.ui === 'error') content = errorBlock('your applications');
  else if (S.ui === 'empty' || !applied().length) content = `<div class="state"><span class="state__icon">${icon('document-text', 28)}</span><h2>No applications yet</h2><p>Compare offers from up to 3 lenders and apply in one go.</p>${btn('See loan offers', 'to-offers')}</div>`;
  else content = `<div class="section">${loading ? trackSkeleton() : sending() ? waitCard() : [...applied()].sort((x, y) => (stageOf(x) === 'closed') - (stageOf(y) === 'closed')).map(cardFor).join('')}</div>`;
  const ellipsis = S.ui === 'empty' || !applied().length ? '' : ` (${applied().length})`;
  return `
  <section class="screen ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}${hdr({ title: `Track applications${ellipsis}` })}
    <div class="body on-sky">${offline()}${content}<div class="spacer-nav"></div></div>
    ${mitra()}${fnav('track')}
  </section>`;
};

/* HDFC Bank application detail (id stays `citi`: routes, state and presets key on it): one page whose content follows the stage */
// Any lender's application page (HDFC Bank's as drawn; SIDBI keeps its own, for its platform step)
function lenderPage(id) {
  const K = OFFER[id]; const nm = L[id].name; const st = stageOf(id);
  if (st === 'closed') return detailShell(id, `<div class="section" style="padding-top:var(--spacing-s4)"><section class="ccard"><div class="ccard__head"><h2 class="ccard__title">Application closed</h2><p class="meta">Closed on 11 Dec</p></div><div class="note">${itile('info-circle', 'neutral')}<span>You accepted ${L[won()].name}’s KFS, so this application closed. You can apply to ${nm} again next month.</span></div></section>${acc('Loan application details', kv([['Application no.', DOCS[id].no], ['Offer', `${inr(K.amount)} at ${K.rate}% p.a.`], ['Loan type', L[id].type]]), false)}</div>`);
  const c = copyOf(id, st);
  if (S.ui === 'error') return detailShell(id, errorBlock('this application'));
  if (S.ui === 'loading') return detailShell(id, `<div class="section">${trackSkeleton()}</div>`);
  let content = '';
  if (st === 'waiting') {
    content = `<div class="section">${acc('What to expect', irows([['clock-circle', `${nm} runs a credit check and sends its offer with the KFS, usually within 10 minutes.`], ['info-circle', 'You can accept the KFS of only one lender this month. Your other applications close when you do.']]))}
      ${acc('Loan application details', kv([['Application no.', DOCS[id].no], ['Applied for', lakh(want(id, S.asked))], ['Loan type', L[id].type]]), false)}</div>`;
  } else if (st === 'kfs') {
    content = `<div class="section"><h2 class="section__title">KFS summary</h2>
      ${figPanel('APR', `${K.apr}%`, [['Loan amount', inr(K.amount)], ['Tenure', `${K.months}<small>months</small>`], ['Interest rate', `${K.rate}%<small>p.a.</small>`], ['Monthly EMI', inr(K.emi)]], ['Floating rate', 'No collateral', '3-day cooling-off'].map((t) => tag([t, ''])).join(''))}
      <section class="ccard"><div class="stack gap-4"><p class="lbl">You repay</p><p class="fig">${inr(K.repay)}</p></div>
        <div class="bar" aria-hidden="true"><span class="c-loan" style="flex:${K.net}"></span><span class="c-int" style="flex:${K.interest};animation-delay:120ms"></span><span class="c-fee" style="flex:${K.fee * 3};animation-delay:200ms"></span></div>
        <div class="legend"><div class="kv"><span><i class="dot c-loan"></i>Final loan amount</span><b>${inr(K.net)}</b></div><div class="kv"><span><i class="dot c-int"></i>Interest</span><b>${inr(K.interest)}</b></div><div class="kv"><span><i class="dot c-fee"></i>Processing fee</span><b>${inr(K.fee)}</b></div></div></section>
      <div class="note">${itile('info-circle', 'warn')}<span>You can accept the KFS of only one lender this month.${othersOf(id).length ? ` Your ${andList(othersOf(id))} ${othersOf(id).length > 1 ? 'applications close' : 'application closes'} when you accept this one.` : ''}</span></div></div>`;
  } else if (st === 'verifying') {
    content = `<div class="section">${acc('What to expect', irows([['phone', `${nm} will call you on •••• 6789.`], ['map-point', 'They may visit your unit on Ring Road, Surat.']]))}
      ${acc('Keep these documents ready', irows([['document-text', 'Latest stock statement', 'neutral'], ['document-text', 'Partner KYC (Aadhaar, PAN)', 'neutral'], ['document-text', 'Factory rent agreement', 'neutral']]))}
      ${acc('Your accepted KFS', `${kv([['Loan amount', inr(K.amount)], ['Interest rate', `${K.rate}% p.a.`], ['APR', `${K.apr}%`], ['Monthly EMI', inr(K.emi)]])}${ui.button({ label: 'View KFS', variant: 'link', attrs: { 'data-act': 'open-doc-ro' } })}`, false)}</div>`;
  } else content = afterKfs(id);
  const foot = { kfs: btn('Review KFS', 'open-doc', { attrs: { 'data-id': id } }), sanctioned: btn('Sign sanction letter', 'sanction-sheet', { iconRight: 'arrow-right' }) }[st];
  const top = `<div class="section" style="padding-top:var(--spacing-s4)">${statusCard(c.title, c.sub, timeline(c.at, c.now, doneSubs(id)))}</div>`;
  const rest = `<div class="section">${contact(DOCS[id].officer.split('@')[1])}${whatsapp()}${c.at < 4 ? withdrawBtn(id) : ''}</div>`;
  return detailShell(id, top + content + rest, foot);
};
SCREENS.citi = () => lenderPage('citi');
for (const id of ['bob', 'sbi', 'hsbc']) SCREENS[id] = () => lenderPage(id);
// After the lender verifies: the sanction summary, then the disbursal (any lender: see won())
function afterKfs(id) {
  const K = OFFER[id]; const st = stageOf(id); let content;
  if (st === 'sanctioned') {
    content = `<div class="section"><h2 class="section__title">Sanction summary</h2>
      ${figPanel('Sanctioned amount', inr(K.amount), [['Interest rate', `${K.rate}%<small>p.a.</small>`], ['APR', `${K.apr}%`], ['Monthly EMI', inr(K.emi)], ['Tenure', `${K.months}<small>months</small>`]])}
      <div class="note">${itile('check-circle', 'ok')}<span>Same as your KFS. Nothing has changed since you accepted it.</span></div>
      ${acc('Sanction letter', kv([['Sanction letter no.', 'SL/SRT/2026/1187'], ['Sanction date', '11 Dec 2026'], ['Security', 'Collateral-free · CGTMSE cover']]), false)}</div>`;
  } else {
    const done = st === 'disbursed';
    content = `<div class="section"><h2 class="section__title">Disbursal details</h2>
      ${figPanel('Final loan amount', inr(K.net), [[done ? 'Disbursed on' : 'Expected by', done ? '11 Dec' : '16 Dec'], ['Into account', '•••• 4521'], ['Monthly EMI', inr(K.emi)], ['First EMI', '5 Jan 2027']])}
      ${done ? '' : `<div class="note">${itile('info-circle')}<span>${L[id].name} may call to confirm a few details before it sends the money.</span></div>`}
      ${acc('Documents', `<div class="list">${['Signed sanction letter', 'Key Fact Statement'].map((d) => `<button type="button" class="lrow" data-act="${d.startsWith('Key') ? 'open-doc-ro' : 'noop'}">${itile('document-text')}<span class="grow body-m">${d}</span>${icon('alt-arrow-right', 16)}</button>`).join('')}</div>`)}</div>`;
  }
  return content;
}
function detailShell(id, inner, foot = '') {
  return `
  <section class="screen ${S.back ? 'is-back' : ''} ${foot ? 'screen--foot' : ''}">
    ${sky(true)}${status()}${hdr({ lender: id })}
    <div class="body on-sky">${offline()}${inner}<div class="spacer-foot"></div></div>
    ${foot ? `<div class="foot">${foot}</div>${mitra('is-foot')}` : mitra('is-low')}
  </section>`;
}

SCREENS.sidbi = () => {
  let title, sub, body;
  if (S.sidbi === 'lsp') {
    const note = `<div class="panel stack gap-4"><p class="body-m">You continued on SIDBI’s Udyam Credit Line platform</p><p class="meta">Today, 6:01 pm</p></div>${ui.button({ label: 'Show 4 earlier updates', variant: 'link', attrs: { 'data-act': 'updates' } })}`;
    title = 'SIDBI is verifying your application'; sub = 'They may call you or visit your unit';
    body = statusCard(title, sub, timeline(2, 'In progress · about 5 to 7 working days', ['9 Dec, 11:40 am', 'Accepted on 11 Dec'], note))
      + acc('What to expect', irows([['phone', 'SIDBI will call you on •••• 6789.'], ['map-point', 'They may visit your unit on Ring Road, Surat.']]))
      + acc('Keep these documents ready', irows([['document-text', 'Latest stock statement', 'neutral'], ['document-text', 'Partner KYC (Aadhaar, PAN)', 'neutral'], ['document-text', 'Factory rent agreement', 'neutral']]));
  } else if (S.sidbi === 'kfs') {
    body = statusCard('Your offer is ready', 'Read the KFS and accept it by 13 Dec', timeline(1, 'Accept by 13 Dec'))
      + `<h2 class="section__title">KFS summary</h2>`
      + figPanel('APR', `${KS.apr}%`, [['Loan amount', inr(KS.amount)], ['Tenure', `${KS.months}<small>months</small>`], ['Interest rate', `${KS.rate}%<small>p.a.</small>`], ['Monthly EMI', inr(KS.emi)]])
      + `<div class="note">${itile('info-circle', 'warn')}<span>You can accept the KFS of only one lender this month.${othersOf('sidbi').length ? ` Your ${andList(othersOf('sidbi'))} ${othersOf('sidbi').length > 1 ? 'applications close' : 'application closes'} when you accept this one.` : ''}</span></div>`;
  } else if (['sanctioned', 'disbursing', 'disbursed'].includes(S.sidbi)) {
    const j = copyOf('sidbi', S.sidbi);
    body = statusCard(j.title, j.sub, timeline(j.at, j.now, doneSubs('sidbi'))) + afterKfs('sidbi').replace(/^<div class="section">|<\/div>$/g, '');
  } else if (S.sidbi === 'closed') {
    body = `<section class="ccard"><div class="ccard__head"><h2 class="ccard__title">Application closed</h2><p class="meta">Closed on 11 Dec</p></div><div class="note">${itile('info-circle', 'neutral')}<span>You accepted ${L[won()].name}’s KFS, so this application closed. You can apply to SIDBI again next month.</span></div></section>`;
  } else {
    body = statusCard('SIDBI is preparing your offer', 'This may take up to 10 minutes', timeline(0, 'Waiting for SIDBI’s offer'))
      + acc('What to expect', irows([['clock-circle', 'SIDBI runs a credit check and sends its offer with the KFS, usually within 10 minutes.'], ['info-circle', 'You can accept the KFS of only one lender this month. Your other applications close when you do.']]));
  }
  const details = acc('Loan application details', kv([['Application no.', 'LA-2026-12-2232'], ['Applied for', lakh(want('sidbi', S.asked))], ['Interest rate', 'Floating · 8.90% p.a.'], ['Loan type', L.sidbi.type]]), false);
  const late = ['disbursing', 'disbursed'].includes(S.sidbi);
  const rest = S.sidbi === 'closed' ? details : details + contact('sidbi.example') + whatsapp() + (late ? '' : withdrawBtn('sidbi'));
  const foot = S.sidbi === 'kfs' ? btn('Review KFS', 'open-doc', { attrs: { 'data-id': 'sidbi' } }) : S.sidbi === 'sanctioned' ? btn('Sign sanction letter', 'sanction-sheet', { iconRight: 'arrow-right' }) : '';
  return detailShell('sidbi', `<div class="section" style="padding-top:var(--spacing-s4)">${body}${rest}</div>`, foot);
};

const kfsRows = (id) => { const O = OFFER[id]; const D = DOCS[id]; return [
  ['Loan proposal / account no.', D.no], ['Type of loan', 'Working capital term loan'], ['Sanctioned loan amount', inr(O.amount)], ['Disbursal schedule', '100% upfront'],
  ['Loan term', `${O.months} months`], ['Instalments', `${O.months} EMIs of ${inr(O.emi)}`], ['First instalment due', '5 Jan 2027'], ['Interest rate (floating)', `${O.rate}% p.a.`],
  ['Reference benchmark', D.bench], ['Processing fee', `${inr(O.fee)} (incl. GST)`], ['Annual percentage rate (APR)', `${O.apr}%`], ['Total interest payable', inr(O.interest)],
]; };
const kfsPart2 = (id) => [['Recovery agents', 'Engaged only as per RBI guidelines. List on the lender’s website.'], ['Grievance redressal officer', DOCS[id].officer], ['Cooling-off / look-up period', '3 days from disbursal, no penalty'], ['Loan servicing agent', DOCS[id].lsp]];
function schedule(from, to, O = K) {
  let bal = O.amount; const r = O.rate / 1200; const out = [];
  for (let m = 1; m <= to; m++) { const int = bal * r; const prin = O.emi - int; bal -= prin; if (m >= from) out.push([m, inr(O.emi), inr(prin), inr(int), inr(Math.max(bal, 0))]); }
  return out;
}
const page = (n, inner, id = 'citi') => `<div class="page" data-page="${n}"><div class="page__head"><span>${logo(id, 'sm')}${DOCS[id].entity}</span><span>Page ${n} of 4</span></div>${inner}</div>`;
SCREENS['kfs-doc'] = () => {
  const d = S.docFor || 'citi'; const O = OFFER[d]; const nm = L[d].name;
  const ro = stageOf(d) !== 'kfs';
  if (!S.kfsReady && !ro) return `<section class="screen">${status()}${hdr({ title: 'Key Fact Statement', sub: `${nm} · Accept by 13 Dec`, plain: true, compact: true, actions: '' })}<div class="wait" style="top:112px"><div class="wait__mid"><span class="wait__icon">${icon('document-text', 28)}</span><h1>Getting your KFS</h1><p>Fetching it from ${nm}. This can take a few seconds.</p></div></div></section>`;
  const tbl = (r) => `<table>${r.map((x, i) => `<tr><td>${i + 1}</td><td>${x[0]}</td><td>${x[1]}</td></tr>`).join('')}</table>`;
  const sched = (a, b) => `<table><tr><td>#</td><td>EMI</td><td>Principal</td><td>Interest</td><td>Balance</td></tr>${schedule(a, b, O).map((r) => `<tr>${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</table>`;
  return `
  <section class="screen ${S.back ? 'is-back' : ''}">
    ${status()}${hdr({ title: 'Key Fact Statement', sub: `${nm} · ${ro ? 'Accepted on 11 Dec' : 'Accept by 13 Dec'}`, plain: true, compact: true, actions: hbtn('download-minimalistic', 'Download KFS', 'noop') })}
    <div class="body" id="docbody">
      <div class="doc">
        ${page(1, `<h3>Key Fact Statement</h3><p>Loan no. ${DOCS[d].no} · Issued 11 Dec 2026 · Valid till 13 Dec 2026</p><h4>Part 1 · Interest rate and fees/charges</h4>${tbl(kfsRows(d))}<p>APR is the yearly cost of credit to the borrower, including the interest rate and all fees and charges.</p>`, d)}
        ${page(2, `<h4>Part 2 · Other qualitative information</h4>${tbl(kfsPart2(d))}<h4>Borrower acknowledgement</h4><p>I confirm that I have read and understood this Key Fact Statement, and that its contents were explained to me in a language I understand.</p>`, d)}
        ${page(3, `<h4>Annex A · Repayment schedule (months 1 to 18)</h4>${sched(1, 18)}`, d)}
        ${page(4, `<h4>Annex A · Repayment schedule (months 19 to 36)</h4>${sched(19, 36)}<p>End of Key Fact Statement.</p>`, d)}
        <span class="counter" id="counter">1 / 4</span>
      </div>
    </div>
    ${ro ? '' : `<div class="foot"><span class="readbar" id="readbar" style="width:${S.kfsRead ? 100 : 0}%"></span>
      ${ui.check({ label: 'I have read and understood the Key Fact Statement', checked: S.kfsAgree, disabled: !S.kfsRead, attrs: { 'data-act': 'kfs-agree' } }).replace('class="check', `class="check ${S.kfsRead ? '' : 'is-locked'}`)}
      ${S.kfsRead ? '' : '<p class="foot__note">Read to the last page to accept</p>'}
      ${btn('Accept KFS', 'accept-kfs', { disabled: !S.kfsAgree })}</div>`}
  </section>`;
};

SCREENS['nesl-handoff'] = () => `<section class="screen">${status()}<div class="wait"><div class="wait__mid"><span class="wait__icon">${icon('lock-keyhole-minimalistic', 28)}</span><h1>Taking you to NeSL</h1><p>You’ll sign on NeSL’s secure site, then come back here. We never ask for your OTP.</p></div></div></section>`;
SCREENS.nesl = () => `<section class="screen is-still"><div class="nesl" data-act="nesl-next" role="button" aria-label="Continue on NeSL (prototype)"><img src="img/nesl-${S.nesl + 1}.png" alt="NeSL portal, step ${S.nesl + 1} of 6"><span class="nesl__hint">NeSL portal · tap to continue (${S.nesl + 1}/6)</span></div></section>`;
SCREENS.confirming = () => `<section class="screen">${status()}<div class="wait"><div class="wait__mid"><span class="wait__icon">${icon('pen-2', 28)}</span><h1>Confirming your signature</h1><p>Checking with NeSL. This takes a few seconds.</p></div><div class="foot" style="box-shadow:none"><p class="foot__note">Don’t go back or close the app</p></div></div></section>`;

/* ---------------- Sheets ---------------- */
const SHEETS = {};
SHEETS.amount = amountSheet;
SHEETS.proceed = () => {
  // Confirm step of the apply sheet (started from Figma "Proceed applying" 137:10563; Shreya, 11 Dec: "build context
  // from the previous screen"). The title states the decision, the lender rows carry the amount and EMI forward,
  // "Change amount" steps back with the amount kept, and the notes say what happens next. Consent stays unticked (DPDP).
  const ids = S.applyTo; const n = ids.length; const one = L[ids[0]];
  const capped = ids.some((id) => S.amount > L[id].upto);
  const title = n > 1 ? `Apply to ${n} lenders for ${capped ? 'up to ' : ''}${lakh(S.amount)}?` : `Apply to ${one.name} for ${lakh(want(ids[0]))}?`;
  const rows = lenderRows(S.amount); // the same rows as the amount step
  const notes = [`${n > 1 ? 'Each lender runs a credit check and sends its' : `${one.name} runs a credit check and sends its`} offer with the KFS, usually within 10 minutes.`,
    ...(n > 1 ? ['You can accept the KFS of only one lender this month. Your other applications close when you do.'] : [])];
  return `<div class="sheet__sky" aria-hidden="true"></div>
    <div class="sheet__grab sheet__grab--sky"></div>
    <div class="apply__head"><h2 class="sheet__title sheet__title--sm">${title}</h2>${ui.button({ label: 'Change amount', variant: 'link', attrs: { 'data-act': 'amount-back' } })}</div>
    <div class="lenders">${rows}</div>
    <div class="apply__notes">${notes.map((t) => `<p class="apply__note">${icon(t.startsWith('You can') ? 'info-circle' : 'clock-circle', 16)}<span>${t}</span></p>`).join('')}</div>
    <div class="sheet__consent">${ui.check({ label: `I agree to share my business, GST, bank and bureau details with ${ids.map((i) => L[i].name).join(' and ')} for this application.`, checked: S.consent, attrs: { 'data-act': 'consent' } })}</div>
    <div class="sheet__actions">${btn(n > 1 ? `Submit ${n} applications` : 'Submit application', 'submit', { iconRight: 'alt-arrow-right', disabled: !S.consent })}${ui.button({ label: 'Cancel', variant: 'ghost', size: 'md', attrs: { 'data-act': 'close-sheet' } })}</div>`;
};
SHEETS.sanctioned = () => `<div class="sheet__grab"></div>${hero(logo(won(), 'xl'))}
  <div class="sheet__center ms__copy"><h2 class="sheet__title">${WN()} sanctioned your loan</h2><p class="ms__amt" data-count="${WK().amount}" data-fmt="lakh">${lakh(WK().amount)}</p><p class="meta">Same terms as your KFS</p></div>
  <div class="mfacts"><div><p class="lbl">Interest</p><p class="fig">${WK().rate}%<small>p.a.</small></p></div><div><p class="lbl">APR</p><p class="fig">${WK().apr}%</p></div></div>
  <div class="note">${itile('danger-circle', 'warn')}<span>Sign the sanction letter on NeSL by 13 Dec 2026 to get the money.</span></div>
  ${btn('Sign sanction letter', 'sanction-sheet')}${ui.button({ label: 'Later', variant: 'link', attrs: { 'data-act': 'close-sheet' } })}`;
SHEETS.sanction = () => `<div class="sheet__grab"></div><h2 class="sheet__title">Sign your sanction letter on NeSL</h2>
  <p class="body-m body-m--v">NeSL is the government’s e-signing portal. It takes about 5 minutes.</p>
  <div class="stack gap-12">${['Verify OTP', 'Read the sanction letter', 'Confirm e-stamp', 'eSign with Aadhaar'].map((t, i) => `<div class="note"><span class="numstep">${i + 1}</span><span class="body-m" style="padding-top:var(--spacing-s2)">${t}</span></div>`).join('')}</div>
  <div class="note">${itile('danger-circle', 'warn')}<span>Sign by 13 Dec 2026.</span></div>
  ${btn('Continue to NeSL', 'to-nesl', { iconRight: 'arrow-right' })}${ui.button({ label: 'I’ll come back later', variant: 'link', attrs: { 'data-act': 'close-sheet' } })}`;
SHEETS.signed = () => `<div class="sheet__grab"></div>${hero(icon('pen-2', 30))}
  <div class="sheet__center"><h2 class="sheet__title">Sanction letter signed</h2><p class="body-m body-m--v">${WN()} will contact you before it disburses the money.</p></div>
  <div class="boxed stack gap-10">${kv([['Final loan amount', inr(WK().net)], ['Into account', '•••• 4521'], ['Money in', '3 to 4 working days']])}</div>
  ${btn('View application', 'close-sheet')}${ui.button({ label: 'Done', variant: 'link', attrs: { 'data-act': 'done-track' } })}`;
SHEETS.received = () => `<div class="sheet__grab"></div>${hero(icon('banknote-2', 30))}
  <div class="sheet__center"><p class="body-m body-m--v">${WN()} disbursed your loan</p><p class="fig--xl" data-count="${WK().net}">${inr(WK().net)}</p><p class="meta">Into account •••• 4521</p></div>
  <div class="boxed stack gap-10">${kv([['Monthly EMI', inr(WK().emi)], ['First EMI', '5 Jan 2027'], ['Number of EMIs', String(WK().months)]])}</div>
  ${btn('View my loan', 'close-sheet')}${ui.button({ label: 'Done', variant: 'link', attrs: { 'data-act': 'done-track' } })}`;
SHEETS.updates = () => `<div class="sheet__grab"></div><h2 class="sheet__title">Updates</h2>
  <div class="list">${[['6:01 pm', 'You continued on SIDBI’s Udyam Credit Line platform'], ['4:12 pm', 'SIDBI asked for 1 more document on its Udyam Credit Line platform'], ['10 Dec', 'You accepted the KFS'], ['9 Dec', 'Application sent to SIDBI']].map(([t, d]) => `<div class="lrow" style="align-items:flex-start"><span class="meta" style="width:56px;flex:none;padding-top:var(--spacing-s2)">${t}</span><span class="body-m">${d}</span></div>`).join('')}</div>
  ${ui.button({ label: 'Close', variant: 'secondary', size: 'md', attrs: { 'data-act': 'close-sheet' } })}`;
SHEETS.withdraw = () => { const who = S.withdrawWho || 'citi'; return `<div class="sheet__grab"></div><h2 class="sheet__title">Withdraw your ${L[who].name} application?</h2>
  <p class="body-m body-m--v">${L[who].name} will stop processing it. You can apply again next month.</p>
  ${ui.button({ label: 'Withdraw application', variant: 'destructive', size: 'md', attrs: { 'data-act': 'confirm-withdraw' } })}${ui.button({ label: 'Keep application', variant: 'link', attrs: { 'data-act': 'close-sheet' } })}`; };


/* ---------------- Subsidies (added 11 Dec) ----------------
   Same prototype, its own presenter group. Built from the team's Figma "Subsidies Home" 594:11668 (data fixed 11 Dec)
   and the flow completion section 676:4398, on kit tokens (two weights, 20 card radius, Solar Linear).
   Home → Explore listing → Scheme detail → benefit sheets → calculate (2 sheets) → your estimate → detail after estimate. */
// Schemes are matched to the GST-registered unit picked in the location sheet. Central schemes apply everywhere; each
// state adds its own. Key schemes = the two central keys + the state's key scheme. Figures past the 9 Dec set are
// stand-ins (marked), until OPL shares the scheme data.
const CENTRAL = [
  // Percentage-only (Gajendra, 15 Dec): LEAN pays 90% of the consultancy cost, no rupee ceiling; no Calculate estimate
  { id: 'lean', name: 'MSME Competitive Lean Scheme', gov: 'Central Government', upto: 0, pct: '90%', pctOf: 'of consultancy cost', photo: 'photo-lean.jpg', logo: 'logo-mcls.png', key: true },
  // Stand-in: the Figma's third key scheme repeats MSME Lean. ZED (₹5 Lakh, 9 Dec data) until OPL confirms; photo mirrored until it has its own.
  { id: 'zed', name: 'ZED Certification Scheme', gov: 'Central Government', upto: 5e5, photo: 'photo-zed.jpg', logo: 'logo-zed.png', key: true },
  { id: 'pmegp', photo: 'photo-pmegp.jpg', name: 'PMEGP · Employment Generation Programme', gov: 'Central Government', upto: 17.5e5, logo: 'logo-pmegp.png' }, // stand-in figure
  { id: 'clcss', photo: 'photo-clcss.jpg', name: 'Credit Linked Capital Subsidy', gov: 'Central Government', upto: 15e5, logo: 'logo-clcss.png' }, // stand-in figure
  { id: 'ramp', photo: 'photo-ramp.jpg', name: 'RAMP Technology Upgradation Support', gov: 'Central Government', upto: 10e5, logo: 'logo-ramp.png' }, // stand-in figure
  { id: 'mas', photo: 'photo-mas.jpg', name: 'Marketing Assistance Scheme', gov: 'Central Government', upto: 3e5, logo: 'logo-msme.png' }, // stand-in figure
];
const STATES = {
  Gujarat: { gstin: '24AAB•••1Z5', primary: true, schemes: [
    { id: 'textile', name: 'Gujarat Textile Policy 2024', gov: 'State Government', upto: 1.2e7, photo: 'photo-textile.jpg', logo: 'logo-gujarat.png', key: true },
    { id: 'agujarat', photo: 'photo-agujarat.jpg', name: 'Aatmanirbhar Gujarat Scheme', gov: 'State Government', upto: 8e6, logo: 'logo-agujarat.png' }, // stand-in figure
    { id: 'gsolar', photo: 'photo-gsolar.jpg', name: 'Gujarat Solar Power Policy 2021', gov: 'State Government', upto: 25e5, logo: 'logo-gujarat.png' } ] }, // stand-in figure
  Maharashtra: { gstin: '27AAB•••1Z3', schemes: [ // stand-in unit, schemes and figures
    { id: 'mhpsi', name: 'Maharashtra Package Scheme of Incentives 2019', gov: 'State Government', upto: 1e7, photo: 'photo-mhpsi.jpg', initials: 'MH', key: true },
    { id: 'mhtex', photo: 'photo-mhtex.jpg', name: 'Maharashtra Textile Policy 2023', gov: 'State Government', upto: 6e6, initials: 'MH' } ] },
  Rajasthan: { gstin: '08AAB•••1Z9', schemes: [ // stand-in unit, schemes and figures
    { id: 'rips', name: 'Rajasthan Investment Promotion Scheme 2024', gov: 'State Government', upto: 9e6, photo: 'photo-rips.jpg', initials: 'RJ', key: true },
    { id: 'rjmsme', photo: 'photo-rjmsme.jpg', name: 'Rajasthan MSME Policy 2022', gov: 'State Government', upto: 2e6, initials: 'RJ' } ] },
};
const allFor = (st) => [...CENTRAL, ...(STATES[st] ? STATES[st].schemes : [])]; // a state with no data yet: central schemes only
const IN_STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
// The four answers behind a listing. Each is one question in its own sheet (11 Dec): the question is the title,
// options are hairline rows, picking one applies at once (nothing to confirm for a single choice).
const CRIT = {
  state: { q: 'Where is the unit?', label: 'State' },
  sector: { q: 'Which sector is the unit in?', label: 'Sector', opts: [['Manufacturing', 'Makes or processes goods'], ['Services', 'Provides a service'], ['Trading', 'Buys and sells goods']] },
  activity: { q: 'What does the unit make?', label: 'Activity', opts: ['Textiles', 'Food processing', 'Engineering goods', 'Auto components', 'Chemicals', 'Pharmaceuticals', 'Electronics', 'Plastics and rubber', 'Leather', 'Furniture', 'Paper and packaging', 'Handicrafts'].map((x) => [x, '']) },
  // MSME limits as revised in April 2025 (investment in plant and machinery · annual turnover)
  size: { q: 'What size is the enterprise?', label: 'Enterprise size', opts: [['Micro', 'Investment up to ₹2.5 Crore · turnover up to ₹10 Crore'], ['Small', 'Investment up to ₹25 Crore · turnover up to ₹100 Crore'], ['Medium', 'Investment up to ₹125 Crore · turnover up to ₹500 Crore']] },
};
// Stand-in matching rules until OPL shares the eligibility data: textile policies need a textile unit, PMEGP is for
// micro units, the technology and certification schemes are for manufacturers.
const refOut = (x) => { const r = S.refine; if (!r) return false; // refine answers narrow the list (stand-in rules, 12 Dec; ZED and solar 17 Dec)
  return (x.id === 'clcss' && r[0] === 'No') || (['ramp', 'gsolar'].includes(x.id) && r[1] === 'No') || (x.id === 'mas' && r[2] === 'No') || (x.id === 'zed' && r[3] === 'No'); };
// Pure trading units: no scheme fits yet (stand-in, 17 Dec; Gajendra, 15 Dec: trading may get none)
const fits = (x, f) => f.sector !== 'Trading' && !(f.mine && refOut(x)) && !((/Textile/.test(x.name) && f.activity !== 'Textiles') || (x.id === 'pmegp' && f.size !== 'Micro') || (['zed', 'clcss', 'ramp'].includes(x.id) && f.sector !== 'Manufacturing'));
const showN = (f) => { const n = matchFor(f).all.length; return n ? `Show ${n} ${n === 1 ? 'subsidy' : 'subsidies'}` : 'No subsidies match'; };
const matchFor = (f) => { const all = allFor(f.state).filter((x) => fits(x, f));
  const st = all.find((x) => x.key && x.gov.startsWith('State')) || all.find((x) => x.gov.startsWith('State'));
  // Demo order (Shreya, 15 Dec): the state's key policy (most thorough), its next policy, then LEAN as the edge case
  let keys = keyOrder(all, st);
  // Refined: the strongest matches for the answers lead, so the cards and the total move with them
  if (f.mine && S.refine) keys = [...all].sort((a, b) => b.upto - a.upto).slice(0, 3);
  return { all, keys, others: all.filter((x) => !keys.includes(x)) }; };
const keyOrder = (all, st) => { const s2 = all.find((x) => x.gov.startsWith('State') && x !== st);
  return [st, s2, all.find((x) => x.id === 'lean'), all.find((x) => x.id === 'zed')].filter(Boolean).slice(0, 3); };
const keyFor = (st) => { const all = allFor(st); return keyOrder(all, all.find((x) => x.key && x.gov.startsWith('State')) || all.find((x) => x.gov.startsWith('State'))); };
// What each scheme pays for, behind the Capital / Interest / Other benefits filters (stand-in until OPL shares the data)
const SCHEME_TYPES = { lean: ['Other benefits'], zed: ['Other benefits'], pmegp: ['Capital'], clcss: ['Capital'], ramp: ['Other benefits'], mas: ['Other benefits'],
  textile: ['Capital', 'Interest', 'Other benefits'], agujarat: ['Capital', 'Interest', 'Other benefits'], gsolar: ['Capital'],
  mhpsi: ['Capital', 'Interest', 'Other benefits'], mhtex: ['Capital', 'Interest'], rips: ['Capital', 'Interest', 'Other benefits'], rjmsme: ['Capital', 'Interest'] };
const hasType = (x, t) => (SCHEME_TYPES[x.id] || []).includes(t);
const SUB = {
  get schemes() { return S.refine ? matchFor(LIST_DEFAULT()).keys : keyFor(S.subState || 'Gujarat'); },
  // Counts are the matched schemes that pay for each, so a tag opens exactly that many (17 Dec)
  get benefits() { const all = matchFor(LIST_DEFAULT()).all; return [['settings', 'Capital'], ['sale', 'Interest'], ['gift', 'Other benefits']].map(([i, t]) => [i, t, all.filter((x) => hasType(x, t)).length]); },
};
const schemeLogo = (x, cls) => (x.logo ? `<img class="${cls}" src="img/sub/${x.logo}" alt="">` : `<span class="${cls} slogo--initials" aria-hidden="true">${x.initials}</span>`);
const crore = (n) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} Crore` : lakh(n));
const amtFig = (x) => (x.pct ? `${x.pct}<span class="scard__of">${x.pctOf}</span>` : crore(x.upto));
const subAllN = () => matchFor(LIST_DEFAULT()).all.length; // the section's count is what View all opens (20 Dec)
const subTotal = () => matchFor(LIST_DEFAULT()).all.reduce((a, s) => a + s.upto, 0); // the sum of every matching scheme, as the page now lists them all (Shreya, 24 Dec; was the three key ones, 9 Dec). The Dashboard cards and AI Mitra's answer state the same figure
const subCard = (s, i = 0) => `<article class="scard" style="--i:${i}" role="button" tabindex="0" data-act="sub-scheme" data-id="${s.id}" aria-label="${s.name}, assistance up to ${s.pct ? `${s.pct} ${s.pctOf}` : crore(s.upto)}">
    <div class="scard__media"><img class="scard__photo ${s.mirror || !s.photo ? 'is-mirror' : ''}" src="img/sub/${s.photo || (s.gov.startsWith('State') ? 'photo-textile.jpg' : 'photo-lean.jpg')}" alt=""><span class="scard__gov">${s.gov}</span></div>
    <div class="scard__body">${schemeLogo(s, 'scard__logo')}<h3 class="scard__name">${s.name}</h3></div>
    <div class="scard__foot"><div><p class="scard__lbl">Assistance up to</p><p class="scard__fig">${amtFig(s)}</p></div><span class="scard__go" aria-hidden="true">${icon('alt-arrow-right', 20)}</span></div>
  </article>`;
const subCardSk = () => `<div class="scard scard--sk" aria-hidden="true"><div class="scard__media">${sk('100%', 128)}</div><div class="scard__body">${sk('40px', 40, 'sk--c')}${sk('80%', 16)}${sk('55%', 16)}</div><div class="scard__foot"><div class="stack gap-6">${sk('90px', 10)}${sk('120px', 18)}</div></div></div>`;
const subError = () => `<div class="state"><span class="state__icon state__icon--err">${icon('danger-circle', 28)}</span><h2>Couldn’t load your subsidies</h2><p>Check your connection and try again.</p>${btn('Try again', 'sub-retry', { variant: 'secondary' })}</div>`;
const subFoot = () => `<footer class="sub-foot sub-reveal ${S.subSeen.has('explore') ? 'is-in' : ''}" data-reveal="explore">
        <h3>Planning a new unit in another state, or a new product line?</h3>
        ${btn('Explore now', 'sub-explore', { size: 'sm', variant: 'secondary', iconRight: 'alt-arrow-right' })}
        <div class="sub-foot__art" aria-hidden="true"><img src="img/sub/explore.webp" alt=""></div>
        <div class="sub-foot__ground"></div>
      </footer>`;
// Refined to nothing: one block. Why in one line, Edit answers as the way on, Explore as the quiet other road
// (17 Dec: tags and a second Explore footer under it read as two stacked empty states)
const refNoneMsg = () => (S.subTrade ? 'Most schemes are for units that make goods or offer services.' : 'Change an answer to see more schemes.');
const refNone = () => `<div class="section"><div class="lempty lempty--refined"><img class="lempty__art" src="img/sub/listing-unit.png" alt=""><h2 class="lempty__title" aria-live="polite">No schemes match your answers</h2><p>${refNoneMsg()}</p>${btn('Edit answers', 'sub-refine', { size: 'sm' })}${ui.button({ label: 'Explore for a new unit', variant: 'link', className: 'btn--link-dark', attrs: { 'data-act': 'sub-explore' } })}</div></div>`;
const subEmpty = () => `<div class="state"><span class="state__icon">${icon('document-text', 28)}</span><h2>No schemes match yet</h2><p>Answer a few questions about your business and we’ll match the schemes you can use.</p>${btn('Refine your matches', 'sub-refine')}</div>`;

SCREENS.subsidies = () => {
  const loading = S.ui === 'loading';
  const n = SUB.schemes.length;
  let main;
  if (S.ui === 'error') main = subError();
  else if (S.ui === 'empty') main = subEmpty();
  else if (S.refine && !n && !loading) main = refNone();
  else main = `
      <div class="sub-hero">${loading ? `<div class="stack gap-8" style="align-items:center">${sk('180px', 16)}${sk('220px', 32)}</div>`
        : `<p class="sub-hero__lbl">Assistance up to</p><p class="sub-hero__fig" data-crore="${subTotal()}">${crore(subTotal())}</p>`}</div>
      <div class="sub-bens" aria-label="Benefits by type">${SUB.benefits.map(([ic, l, c], i) => `<button type="button" class="sub-ben" style="--i:${i}" data-act="sub-benefit" data-id="${l}">${icon(ic, 20)}<span>${l}</span><span class="sub-ben__n">${c}</span>${icon('alt-arrow-right', 16)}</button>`).join('')}</div>
      <div class="section sub-key">
        <div class="sub-key__head"><h2 class="section__title">${S.refine ? 'Refined matches' : 'Subsidy schemes'} <span class="sdet__n">${subAllN()}</span></h2>${ui.button({ label: 'View all', variant: 'link', iconRight: 'alt-arrow-right', className: 'btn--link-dark', attrs: { 'data-act': 'sub-all' } })}</div>
        <p class="sub-key__loc">${icon('map-point', 16)}<span>Based on your unit in ${S.singleGst ? `<b class="sub-key__state is-plain">Gujarat</b>` : `<button type="button" class="sub-key__state" data-act="sub-loc" aria-label="${S.subState || 'Gujarat'}. Change your unit's state">${S.subState || 'Gujarat'}</button>`}</span></p>
      </div>
      <div class="picks sub-picks ${S.subFiltered ? 'is-filtered' : ''}">${loading ? subCardSk() + subCardSk() : SUB.schemes.map((x, i) => subCard(x, i)).join('')}</div>
      <div class="section">${refineCard(`sub-reveal ${S.subSeen.has('refine') ? 'is-in' : ''}`, 'data-reveal="refine"')}</div>
      ${subFoot()}`;
  return `
  <section class="screen sub ${S.back ? 'is-back' : ''}">
    ${sky('soft')}${status()}
    <header class="hdr on-sky"><button type="button" class="hdr__back" data-act="sub-exit" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">Subsidies</h1></div>${hbtn('bell', 'Notifications')}${help()}</header>
    <div class="body on-sky">${offline()}${main}<div class="spacer-nav"></div></div>
    ${mitra('is-low')}
  </section>`;
};


/* Explore listing (team Figma "Explore subsidies" 596:10301): the summary of what the list is for, the count, key
   schemes as photo cards, then other schemes as compact rows (lighter than eight photo cards, and it scales), with
   Central / State filters. Reached from View all, the benefit chips, and the Explore sheet's Find subsidies. */
// A benefit tag from home lands here filtered; the tag shows in the bar and comes off with its ✕ (Gajendra, 15 Dec)
const benChip = () => (S.listBen ? `<button type="button" class="chip is-selected lbar__ben" data-act="list-ben-clear" aria-label="${S.listBen}. Remove this filter"><span>${S.listBen}</span>${icon('close', 16)}</button>` : '');
const noneLine = () => `No ${[S.listFilter && S.listFilter.toLowerCase(), S.listBen && S.listBen.toLowerCase()].filter(Boolean).join(' ')} schemes for this unit yet.`;
// The list's title (Gajendra, 17 Dec): your unit's matches are not "Explore"; that word is for a new unit or state
// Refined (Shreya, 20 Dec): the list keeps the home section's name, Refined matches, not All subsidies
const listTitle = (f) => (!f.mine ? 'Explore subsidies' : S.listBen ? (S.listBen === 'Other benefits' ? 'Other benefits' : `${S.listBen} subsidies`) : S.refine ? 'Refined matches' : 'All subsidies');
const LIST_DEFAULT = () => ({ state: S.subState || 'Gujarat', sector: S.subTrade ? 'Trading' : 'Manufacturing', activity: 'Textiles', size: 'Medium', mine: true });
const UNIT_CITY = { Gujarat: 'Surat', Maharashtra: 'Pune', Rajasthan: 'Jaipur' }; // from the GST registration address
const isMyUnit = (f) => { const d = LIST_DEFAULT(); return ['state', 'sector', 'activity', 'size'].every((k) => f[k] === d[k]); };
/* Refine banner. It never leaves: answered, the same banner (same place, art and button slot) says it's done and what
   the matches are based on, in words (17 Dec, Shreya: a vanished banner makes you wonder where it went). */
const refAnswers = () => (S.refine || []).filter(Boolean).length;
// Shreya's design (playground 7, 1232:5788, 17 Dec): title, what the answers say as chips (max 4, then "+N more"),
// Edit answers as the primary button with a pen, the art tucked bottom-right. Chips are the yes answers, as facts.
const REF_FACT = ['Term loan', 'New machinery', 'Exporting', 'Patents', 'Hiring', 'Industrial area'];
const refFacts = (max = 4) => { const f = REF_FACT.filter((_, i) => (S.refine || [])[i] === 'Yes'); if (!f.length) return '';
  const more = f.length - Math.min(max, f.length);
  return `<div class="sub-facts" role="group" aria-label="Your answers: ${f.join(', ')}">${f.slice(0, max).map((x) => `<span class="chip chip--sm sub-fact">${x}</span>`).join('')}${more ? `<span class="sub-more">+${more} more</span>` : ''}</div>`; };
// Clear all (Shreya, 20 Dec): the way back to unrefined matches. A quiet link beside the title (the art holds the
// bottom-right, so it can't sit by Edit answers); no confirm, the toast offers Undo
const refClear = () => ui.button({ label: 'Clear all', variant: 'link', className: 'btn--link-dark sub-refine__clear', attrs: { 'data-act': 'ref-clear', 'aria-label': 'Clear all answers' } });
const refineCard = (cls = 'is-in', attrs = '') => (S.refine
  ? `<div class="sub-refine sub-refine--done ${cls}" ${attrs}><div class="sub-refine__head"><div class="sub-refine__row"><h3>Refined by ${refAnswers()} answers</h3>${refClear()}</div>${refFacts()}</div>${btn('Edit answers', 'sub-refine', { size: 'sm', iconRight: 'pen' })}<img class="sub-refine__art" src="img/sub/refine.webp" alt=""></div>`
  : `<div class="sub-refine ${cls}" ${attrs}><div class="sub-refine__text"><h3>Refine your matches</h3><p>Answer a few questions to get more accurate subsidy matches</p>${btn('Refine now', 'sub-refine', { size: 'sm', iconRight: 'alt-arrow-right' })}</div><img class="sub-refine__art" src="img/sub/refine.webp" alt=""></div>`);
/* Your unit's place as one string: the city only for the registered unit */
const unitPlace = (f) => `${isMyUnit(f) && UNIT_CITY[f.state] ? `${UNIT_CITY[f.state]}, ` : ''}${f.state}`;
SCREENS['sub-list'] = () => {
  const f = S.listFor || LIST_DEFAULT(); const m = matchFor(f);
  const pass = (x) => (!S.listFilter || x.gov.startsWith(S.listFilter)) && (!S.listBen || hasType(x, S.listBen)); // Central / State and a benefit tag filter the whole list
  const keys = m.keys.filter(pass), others = m.others.filter(pass), n = keys.length + others.length;
  const loading = S.ui === 'loading'; const ch = S.critChanged; S.critChanged = null; const moved = ch || S.listFiltered;
  const answered = (S.refine || []).filter(Boolean).length;
  /* Approach A (12 Dec, from Klook / DoorDash / Tripadvisor): one filter bar, then a small count line. Refine is the
     bar's leading chip and carries its own state; the unit's place sits on the right of the count, pinned like home. */
  const govChips = (sz) => ['All', 'Central', 'State'].map((t) => ui.chip({ label: t, size: sz, selected: (S.listFilter || 'All') === t, attrs: { 'data-act': 'list-filter', 'data-id': t, 'data-static': '' } })).join('');
  const bar = f.mine ? `<div class="chiprow lbar" role="toolbar" aria-label="Filter subsidies">${f.mine ? `<button type="button" class="chip lbar__ref" data-act="sub-refine" aria-label="${answered ? `Refined by ${answered} answers. Edit answers` : 'Refine your matches'}">${icon('tuning-2', 16)}<span>Refine</span>${answered ? `<span class="lbar__n" aria-hidden="true">${answered}</span>` : ''}</button><span class="chiprow__div" aria-hidden="true"></span>` : ''}${benChip()}${govChips('md')}</div>` : '';
  const stat = `<div class="lstat"><p class="lstat__n ${moved ? 'is-changed' : ''}" aria-live="polite">${loading ? sk('96px', 18) : `${n} ${n === 1 ? 'match' : 'matches'}`}</p>${f.mine ? `<button type="button" class="lstat__loc" data-act="sub-basis" aria-label="${unitPlace(f)}. What these matches are based on">${icon('map-point', 16)}<span>${unitPlace(f)}</span></button>` : `<div class="chiprow lstat__f" role="toolbar" aria-label="Filter subsidies">${govChips('sm')}</div>`}</div>`;
  let main;
  if (S.ui === 'error') main = subError();
  else if (!m.all.length && !loading) main = `${f.mine ? '' : critRow(f, ch)}<div class="section lsec"><div class="lempty"><img class="lempty__art" src="img/sub/listing-unit.png" alt=""><h2 class="lempty__title" aria-live="polite">No subsidies match these answers</h2><p>Try another activity or enterprise size.</p>${btn('Change answers', 'crit-all', { variant: 'secondary', size: 'sm' })}</div></div>`;
  else main = `
      ${f.mine ? '' : critRow(f, ch)}
      <div class="section ltop">${bar}${stat}</div>
      ${keys.length || loading ? `<div class="section lsec"><h2 class="lsec__title">Key schemes</h2>
        <div class="lkeys ${moved ? 'is-filtered' : ''}">${loading ? subCardSk() : keys.map((x, i) => subCard(x, i)).join('')}</div></div>` : ''}
      ${others.length ? `<div class="section lsec"><h2 class="lsec__title">Other schemes</h2>
        <div class="lkeys ${moved ? 'is-filtered' : ''}">${others.map((x, i) => subCard(x, i)).join('')}</div></div>` : ''}
      ${!n && !loading ? `<div class="section lsec"><p class="lrows__empty">${noneLine()}</p></div>` : ''}
      ${f.mine && !answered ? `<div class="section lsec">${refineCard()}</div>` : ''}`;
  return `
  <section class="screen sub lst ${S.back ? 'is-back' : ''}">
    ${sky('soft')}${status()}
    <header class="hdr on-sky">${backBtn()}<div class="grow" style="min-width:0"><h1 class="hdr__title">${listTitle(f)}</h1></div>${help()}</header>
    <div class="body on-sky">${offline()}${main}<div class="spacer-nav"></div></div>
    ${mitra('is-low')}
  </section>`;
};
/* ---------------- Scheme detail (12 Dec): team frame 594:9847, cloud cover (Shreya, 9 Dec: "cloud cover and no image").
   Sky hero with the blue money podium, the scheme name in the app bar, "Assistance up to" and Calculate estimate; then
   operating period, policy benefits (4 + See more), documents, official links, the disclaimer, and a glass bottom bar.
   The textile policy carries the full content from the team's benefit sheets (594:8021–9532); schemes OPL hasn't shared
   details for get the team's "amount only" template (680:5008): what we know, and an expert to confirm the rest. */
const BEN = { // benefit tiles + sheets, Gujarat Textile Policy 2024 (copy from the team frames)
  capital: { icon: 'settings', tone: 'info', tile: 'Capital subsidy', val: '10–35%', unit: 'of eFCI', title: 'Capital subsidy', lbl: 'Assistance', big: '10–35%', per: 'of eFCI',
    note: 'eFCI is Eligible Fixed Capital Investment: new building, plant and machinery. Land is not counted.', ratesTitle: 'Rates and policy limits',
    acts: { 'Garments & apparel': ['Garments, apparel, made-ups and technical textiles.', [['Category 1 & PM MITRA Park', '35%', 'up to ₹100 Crore'], ['Category 2', '30%', 'up to ₹100 Crore'], ['Category 3', '20%', 'up to ₹50 Crore']]],
      'Weaving & processing': ['Weaving, knitting, dyeing and processing, texturising, twisting, embroidery and man-made fibre (MMF) spinning.', [['Category 1 & PM MITRA Park', '20%', 'up to ₹50 Crore'], ['Category 2', '18%', 'up to ₹50 Crore'], ['Category 3', '10%', 'up to ₹40 Crore']]] } },
  interest: { icon: 'sale', tone: 'success', tile: 'Interest subsidy', val: '5–7%', unit: 'on term loan', title: 'Interest subsidy', lbl: 'Assistance', big: '5–7%', per: 'interest on your term loan',
    note: 'eFCI is Eligible Fixed Capital Investment: new building, plant and machinery.', ratesTitle: 'Rates',
    acts: { 'Garments & apparel': ['Garments, apparel, made-ups and technical textiles.', [['Category 1 & PM MITRA Park', '7%', 'for 8 years, up to 3% of eFCI a year'], ['Category 2', '7%', 'for 8 years, up to 2.5% of eFCI a year'], ['Category 3', '5%', 'for 6 years, up to 2% of eFCI a year']]],
      'Weaving & processing': ['Weaving, knitting, dyeing and processing, texturising, twisting, embroidery and man-made fibre (MMF) spinning.', [['Category 1 & PM MITRA Park', '7%', 'for 7 years, up to 2% of eFCI a year'], ['Category 2', '7%', 'for 7 years, up to 2% of eFCI a year'], ['Category 3', '5%', 'for 5 years, up to 2% of eFCI a year']]] } },
  power: { icon: 'bolt-circle', tone: 'warning', tile: 'Power subsidy', val: '₹1/kWh', unit: 'per unit', title: 'Power tariff subsidy', lbl: 'Assistance', big: '₹1/kWh', per: 'per unit of power', period: '5 years from commercial production' },
  payroll: { icon: 'users-group-rounded', tone: 'highlight', tile: 'Payroll assistance', val: 'Up to ₹5,000', unit: 'per worker a month', title: 'Payroll assistance', lbl: 'Assistance up to', big: '₹5,000', per: 'per worker a month', period: '5 years from commercial production', ratesTitle: 'Rates',
    groups: [['Garment, apparel and made-ups', [['Female worker', '₹5,000', 'a month'], ['Male worker', '₹4,000', 'a month']]], ['Technical textile', [['Female worker', '₹3,000', 'a month'], ['Male worker', '₹2,000', 'a month']]]] },
  shg: { icon: 'hand-heart', tone: 'highlight', tile: 'SHG job work', val: 'Up to ₹5,000', unit: 'per member a month', title: 'SHG job work assistance', lbl: 'Assistance up to', big: '₹5,000', per: 'per member a month',
    note: 'SHG is a Self Help Group, here a group of women who take on job work for your unit.', ratesTitle: 'Rates', rows: [['Training', '₹5,000', 'per member a month, for 3 months'], ['Payroll', '25%', 'of job work value, up to ₹5,000 per member a month, for 5 years']] },
  quality: { icon: 'medal-ribbon-star', tone: 'info', tile: 'Quality certification', val: '50%', unit: 'of certification cost', title: 'Quality certification', lbl: 'Assistance', big: '50%', per: 'of certification and testing cost', cap: 'Up to ₹10 Lakh' },
  energy: { icon: 'water', tone: 'success', tile: 'Energy & water saving', val: '75%', unit: 'of audit cost', title: 'Energy & water saving', lbl: 'Assistance up to', big: '75%', per: 'of energy or water audit cost', ratesTitle: 'Rates', rows: [['Audit', '75%', 'of cost, up to ₹50,000 an audit, once'], ['Equipment', '25%', 'of cost, up to ₹20 Lakh, once']] },
  tech: { icon: 'cpu', tone: 'warning', tile: 'Technology acquisition', val: '65%', unit: 'of technology cost', title: 'Technology acquisition', lbl: 'Assistance', big: '65%', per: 'of technology cost', cap: 'Up to ₹50 Lakh, with royalty for the first 2 years' },
};
/* Aatmanirbhar Gujarat Scheme for assistance to MSMEs (Industries & Mines Department GR MIS-102022-1271(1)-I(Ch),
   5 Oct 2022; operative till 4 Oct 2027). Gajendra's multi-component case (11 Dec): the GR is 15 numbered sub-schemes
   plus an electricity duty exemption, each with its own rate, cap, deadline and approving office. No activity split;
   rates vary by taluka category. Documents: the GR's general list (6.1) covers capital, interest and SGST; every
   other benefit names its own proof, read from its conditions (to confirm with Gajendra). Copy from the GR (14 Dec). */
const CAT3 = 'Category 3 & city areas';
const AG_BEN = {
  agCapital: { icon: 'settings', tone: 'info', tile: 'Capital subsidy', val: '10–25%', unit: 'of term loan', title: 'Capital investment subsidy', lbl: 'Assistance', big: '10–25%', per: 'of your term loan', kw: 'capital investment loan micro',
    note: 'For micro units: plant and machinery up to ₹1 Crore. Your taluka’s category sets the rate.', ratesTitle: 'By taluka category',
    rows: [['Category 1', '25%', 'up to ₹35 Lakh'], ['Category 2', '20%', 'up to ₹30 Lakh'], [CAT3, '10%', 'up to ₹10 Lakh']],
    apply: 'Apply within 1 year of your first loan disbursement or commercial production, whichever is later.', common: true },
  agInterest: { icon: 'sale', tone: 'success', tile: 'Interest subsidy', val: '5–7%', unit: 'on term loan', title: 'Interest subsidy', lbl: 'Assistance', big: '5–7%', per: 'interest on your term loan', kw: 'interest loan bank',
    note: 'You pay at least 2% interest yourself. Service units get the same rates on new machinery and equipment.', ratesTitle: 'Rates',
    groups: [['By taluka category', [['Category 1', '7%', 'up to ₹35 Lakh a year, for 7 years'], ['Category 2', '6%', 'up to ₹30 Lakh a year, for 6 years'], [CAT3, '5%', 'up to ₹25 Lakh a year, for 5 years']]],
      ['On top', [['Women, differently abled or startup founders', '+1%', ''], ['Founders under 35', '+1%', 'at loan sanction']]]],
    apply: 'Apply within 1 year of your first loan disbursement or commercial production, whichever is later.', common: true },
  agSgst: { icon: 'bill-list', tone: 'warning', tile: 'SGST reimbursement', val: '80–100%', unit: 'of net SGST', title: 'Net SGST reimbursement', lbl: 'Assistance', big: '80–100%', per: 'of the net SGST you pay', kw: 'sgst gst tax',
    note: 'Net SGST is the SGST you pay in cash after using your input tax credit, on goods you make.', period: '10 years from commercial production', ratesTitle: 'By taluka category',
    rows: [['Category 1', '100%', 'up to 7.5% of eFCI a year'], ['Category 2', '90%', 'up to 6.5% of eFCI a year'], [CAT3, '80%', 'up to 5% of eFCI a year']],
    apply: 'Get an eligibility certificate within 1 year of commercial production, then claim every 3 months.', docs: [['CA certificate of SGST paid']], common: true },
  agEpf: { icon: 'users-group-rounded', tone: 'highlight', tile: 'EPF reimbursement', val: '100%', unit: 'of employer’s EPF', title: 'EPF reimbursement', lbl: 'Assistance', big: '100%', per: 'of your EPF for new employees', cap: 'Up to ₹1,800 per employee a month', kw: 'epf provident fund employees staff',
    note: 'New employees are people who had no UAN before joining you.', period: '10 years from commercial production', apply: 'Claim every 3 months.', docs: [['EPF payment receipts']] },
  agCgtmse: { icon: 'shield-check', tone: 'info', tile: 'CGTMSE fee', val: '100%', unit: 'of annual fee', title: 'CGTMSE fee reimbursement', lbl: 'Assistance', big: '100%', per: 'of the yearly guarantee fee', kw: 'cgtmse guarantee collateral loan fee',
    note: 'CGTMSE guarantees collateral-free loans up to ₹2 Crore. For micro and small manufacturing units.', period: '5 years', apply: 'Apply within 1 year of your first loan disbursement or commercial production, whichever is later.', docs: [['CGTMSE guarantee fee receipt']] },
  agRent: { icon: 'home-2', tone: 'success', tile: 'Rent assistance', val: '65%', unit: 'of rent', title: 'Rent assistance', lbl: 'Assistance', big: '65%', per: 'of your shed’s rent', cap: 'Up to ₹1 Lakh a year', kw: 'rent shed lease',
    note: 'For micro and small manufacturing units in a rented or leased shed.', period: '5 years', docs: [['Registered rent deed']] },
  agPower: { icon: 'plug-circle', tone: 'warning', tile: 'Power connection', val: '35%', unit: 'of charges', title: 'Power connection charges', lbl: 'Assistance', big: '35%', per: 'of connection charges', cap: 'Up to ₹5 Lakh', kw: 'power electricity connection load',
    note: 'For units outside GIDC estates and approved industrial parks.', apply: 'Apply within 1 year of paying the power company.', docs: [['Payment receipt from the power company']] },
  agDuty: { icon: 'bolt', tone: 'warning', tile: 'Electricity duty', val: 'Exempt', unit: 'from the duty', title: 'Electricity duty exemption', lbl: 'Assistance', big: 'Exempt', per: 'from electricity duty', cap: 'Under the Gujarat Electricity Act', kw: 'electricity duty power' },
  agErp: { icon: 'monitor', tone: 'info', tile: 'ERP software', val: '65%', unit: 'up to ₹1 Lakh', title: 'ERP assistance', lbl: 'Assistance', big: '65%', per: 'of ERP software and installation', cap: 'Up to ₹1 Lakh', kw: 'erp software accounting inventory',
    note: 'Hardware isn’t counted. For cloud ERP, the subscription counts.', docs: [['ERP invoice and installation bill']] },
  agQuality: { icon: 'medal-ribbon-star', tone: 'info', tile: 'Quality certification', val: '50%', unit: 'up to ₹10 Lakh', title: 'Quality certification', lbl: 'Assistance', big: '50%', per: 'of certification and testing cost', cap: 'Up to ₹10 Lakh', kw: 'quality certification bis isi gmp hallmark',
    note: 'BIS, ISI, WHO-GMP, Hallmark and similar. Renewals and certificates required by law aren’t covered.', apply: 'Apply within 1 year of getting the certificate.', docs: [['Quality certificate'], ['Certification fee receipts']] },
  agZed: { icon: 'verified-check', tone: 'success', tile: 'ZED certification', val: '50%', unit: 'up to ₹50,000', title: 'ZED certification', lbl: 'Assistance', big: '50%', per: 'of ZED charges, after central support', cap: 'Up to ₹50,000', kw: 'zed zero defect certification', docs: [['ZED certificate']] },
  agIct: { icon: 'cloud', tone: 'info', tile: 'ICT and cloud', val: '65%', unit: 'up to ₹5 Lakh', title: 'ICT assistance', lbl: 'Assistance', big: '65%', per: 'of networking and cloud hardware', cap: 'Up to ₹5 Lakh', kw: 'ict cloud network computer it', docs: [['ICT purchase invoices']] },
  agTech: { icon: 'cpu', tone: 'warning', tile: 'Technology acquisition', val: '65%', unit: 'up to ₹50 Lakh', title: 'Technology acquisition', lbl: 'Assistance', big: '65%', per: 'of technology cost', cap: 'Up to ₹50 Lakh, with royalty for the first 2 years', kw: 'technology licence royalty',
    note: 'From a recognised institution. Plant and machinery aren’t covered.', apply: 'Get MSME Commissionerate approval within 1 year of signing the agreement.', docs: [['Agreement with the technology provider']] },
  agPatent: { icon: 'lightbulb', tone: 'highlight', tile: 'Patent registration', val: '75%', unit: 'up to ₹25 Lakh', title: 'Patent registration', lbl: 'Assistance', big: '75%', per: 'of patent costs', cap: 'Up to ₹25 Lakh', kw: 'patent ip invention',
    note: 'Half is paid when the patent is published, the rest when it’s granted.', apply: 'Apply within 1 year of the patent’s publication.', docs: [['Patent publication']] },
  agEnergy: { icon: 'water', tone: 'success', tile: 'Energy & water saving', val: '75%', unit: 'of audit cost', title: 'Energy & water saving', lbl: 'Assistance', big: '75%', per: 'of an energy or water audit', kw: 'energy water audit saving', ratesTitle: 'Rates',
    rows: [['Audit', '75%', 'of cost, up to ₹50,000 each, once'], ['Equipment', '25%', 'of cost, up to ₹20 Lakh, once']], note: 'Equipment support needs at least a 10% saving.', docs: [['Energy or water audit report']] },
  agSme: { icon: 'graph-up', tone: 'highlight', tile: 'SME exchange listing', val: '25%', unit: 'up to ₹5 Lakh', title: 'SME exchange listing', lbl: 'Assistance', big: '25%', per: 'of the cost of listing', cap: 'Up to ₹5 Lakh, once', kw: 'sme exchange ipo listing equity',
    apply: 'Apply within 1 year of listing.', docs: [['SME exchange listing proof']] },
  agSick: { icon: 'heart-pulse', tone: 'highlight', tile: 'Sick unit rehabilitation', val: '50%', unit: 'up to ₹1 Lakh', title: 'Sick unit rehabilitation', lbl: 'Assistance', big: '50%', per: 'of a rehabilitation report', cap: 'Up to ₹1 Lakh', kw: 'sick rehabilitation revival',
    note: 'For units registered as sick by the MSME Commissioner.', docs: [['Draft rehabilitation scheme report']] },
};
Object.assign(BEN, AG_BEN);
const DETAIL = { textile: { since: '2024', ask: 'Do I get the garment or the weaving rates?', benefits: ['capital', 'interest', 'power', 'payroll', 'shg', 'quality', 'energy', 'tech'], docs: [['Udyam registration certificate'], ['GST registration certificate'], ['Term loan sanction letter'], ['CA certificate of capital investment'], ['Proof of commercial production', 'Apply within 1 year of this date']] },
  agujarat: { since: '2022', until: '2027', ask: 'Which of these 17 benefits fit my unit?',
    groups: [['Investment and running costs', ['agCapital', 'agInterest', 'agSgst', 'agEpf', 'agCgtmse', 'agRent', 'agPower', 'agDuty']],
      ['Quality and technology', ['agErp', 'agQuality', 'agZed', 'agIct', 'agTech', 'agPatent', 'agEnergy']], ['Growth and recovery', ['agSme', 'agSick']]],
    docsTitle: 'Common documents', docsLead: 'For the capital, interest and SGST benefits. The others list their own.',
    docs: [['Udyam registration certificate'], ['Land or building documents', 'Non-agricultural permission and the purchase, lease or rent deed'], ['Consent to Establish from GPCB', 'If it applies to your unit'], ['Detailed project report'], ['Term loan sanction letter', 'If you have a term loan']] } };
DETAIL.agujarat.benefits = DETAIL.agujarat.groups.flatMap(([, k]) => k);
const LONG_LIST = 8; // past this, the page shows 4 and opens the full list in a sheet with search
const COMMON_DOCS = [['Udyam registration certificate'], ['GST registration certificate']];
const schemeById = (id) => [...CENTRAL, ...Object.values(STATES).flatMap((s) => s.schemes)].find((x) => x.id === id);
const benTile = (k, i) => { const b = BEN[k]; return `<button type="button" class="btile" style="--i:${i}" data-act="sub-ben-open" data-id="${k}"><span class="btile__top"><span class="btile__ic btile__ic--${b.tone}">${icon(b.icon, 24)}</span>${icon('alt-arrow-right', 16)}</span><b>${b.tile}</b><span class="btile__fig"><span class="btile__val">${b.val}</span><span class="btile__unit">${b.unit}</span></span></button>`; };
SCREENS['sub-detail'] = () => {
  const x = schemeById(S.schemeId) || schemeById('textile'); const d = DETAIL[x.id]; const more = S.benMore;
  const est = d && S.estRes && S.estRes.at === x.id ? S.estRes : null; // after an estimate it takes the CTA's place; the policy's ceiling stays the headline (Shreya, 12 Dec: up-to is p0)
  const list = d ? d.benefits : []; const shown = more && list.length <= LONG_LIST ? list : list.slice(0, 4);
  const docs = d ? d.docs : COMMON_DOCS;
  return `
  <section class="screen sdet ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky sdet__hdr">${hbtn('alt-arrow-left', 'Back', 'back')}<div class="grow" style="min-width:0"><h1 class="hdr__title sdet__name">${x.name}</h1></div>${help()}</header>
    <div class="body on-sky">${offline()}
      <div class="sdet__hero">
        <div class="sart" data-act="sub-art" aria-hidden="true"><img class="sart__podium" src="img/sub/detail-art-podium.webp" alt=""><img class="sart__cash" src="img/sub/detail-art-cash.webp" alt=""><img class="sart__coins" src="img/sub/detail-art-coins.png" alt=""></div>
        <button type="button" class="sdet__lbl" data-act="sub-upto">Assistance up to ${icon('info-circle', 16)}</button>
        <p class="sdet__fig">${amtFig(x)}</p>
        ${est ? `<div class="sest"><button type="button" class="sest__main" data-act="sub-est-view"><span>Your estimate</span><b>${crore(est.total)}</b>${icon('alt-arrow-right', 16)}</button><button type="button" class="sest__mod" data-act="sub-calc">Modify</button></div>`
          : d && !d.noEst ? btn('Calculate estimate', 'sub-calc', { iconRight: 'alt-arrow-right' }) : ''}
      </div>
      ${d ? `<div class="section sdet__sec">
        <div class="speriod"><span class="speriod__ic">${icon('calendar', 20)}</span><span class="speriod__txt"><span>Operating period</span><b>${d.until ? `${d.since} – ${d.until}` : `Since ${d.since}`}</b></span>${d.until ? '' : tag(['Ongoing scheme', 'success'])}</div>
      </div>` : ''}
      ${d ? `<div class="section sdet__sec"><h2 class="sdet__h">Benefits <span class="sdet__n">${list.length}</span></h2>
        <div class="bgrid">${shown.map(benTile).join('')}</div>
        ${list.length > LONG_LIST ? ui.button({ label: `See all ${list.length} benefits`, variant: 'secondary', size: 'md', iconRight: 'alt-arrow-right', className: 'sdet__more', attrs: { 'data-act': 'sub-ben-all' } })
          : list.length > 4 ? ui.button({ label: more ? 'Show fewer benefits' : `See ${list.length - 4} more benefits`, variant: 'secondary', size: 'md', iconRight: more ? 'alt-arrow-up' : 'alt-arrow-down', className: 'sdet__more', attrs: { 'data-act': 'sub-ben-more', 'aria-expanded': String(!!more) } }) : ''}
        ${d.ask ? mitraAsk(d.ask) : ''}</div>`
      : `<div class="section sdet__sec"><h2 class="sdet__h">Benefits</h2>
        <div class="snote"><span class="snote__ic">${icon('info-circle', 20)}</span><p><b>Benefit details aren’t published by the department yet.</b> An expert can confirm what applies to your unit.</p></div>
        ${mitraAsk('What does this policy offer a unit like mine?')}</div>`}
      <div class="section sdet__sec"><h2 class="sdet__h">${d && d.docsTitle || 'Documents you’ll need'} <span class="sdet__n">${docs.length}</span></h2>
        ${d && d.docsLead ? `<p class="sdet__lead">${d.docsLead}</p>` : ''}<ul class="sdocs">${docs.map(([n, s]) => `<li><span class="sdocs__ic">${icon('document-text', 12)}</span><span class="sdocs__txt"><b>${n}</b>${s ? `<span>${s}</span>` : ''}</span></li>`).join('')}</ul></div>
      <div class="section sdet__sec sdet__links"><h2 class="sdet__h">Official links</h2>
        <div class="slinks">${[['global', 'Policy website', 'Read the full policy'], ['document-add', 'Application portal', `Apply online on the ${x.gov.startsWith('State') ? 'state' : 'government'} portal`]].map(([ic, t, s]) => `<button type="button" class="slink" data-act="sub-link" data-id="${t}"><span class="slink__top"><span class="slink__ic">${icon(ic, 24)}</span>${icon('arrow-right-up', 20)}</span><span class="slink__txt"><b>${t}</b><span>${s}</span></span></button>`).join('')}</div></div>
      <p class="sdet__disc">Estimates are indicative. The final amount depends on policy terms and department procedures.</p>
      <div class="spacer-foot"></div>
    </div>
    <div class="foot foot--glass foot--row">${btn('View policy', 'sub-link', { variant: 'outline', iconRight: 'arrow-right-up', attrs: { 'data-id': 'Policy website' } })}${btn('Talk to an expert', 'help', { iconLeft: 'headphones-round' })}</div>
  </section>`;
};
/* Benefit sheet (594:8021–9532): neutral hero (colour code on the icon only), an explainer where a term is unfamiliar,
   the period, and rates per activity as named chips. Talk to an expert, then the indicative line. */
SHEETS.subBenefit = () => { const b = BEN[S.benId] || BEN.capital; const act = b.acts ? (b.acts[S.benAct] ? S.benAct : Object.keys(b.acts)[0]) : null;
  const rate = ([l, v, s]) => `<div class="rrow"><span>${l}</span><span class="rrow__v"><b>${v}</b>${s ? `<small>${s}</small>` : ''}</span></div>`;
  const rates = b.acts ? `<div class="chiprow" role="group" aria-label="Activity">${Object.keys(b.acts).map((a) => ui.chip({ label: a, selected: a === act, attrs: { 'data-act': 'sub-ben-act', 'data-id': a, 'data-static': '' } })).join('')}</div><p class="bsheet__desc">${b.acts[act][0]}</p><div class="rtable">${b.acts[act][1].map(rate).join('')}</div>`
    : b.groups ? `<div class="rtable">${b.groups.map(([g, rows]) => `<p class="rtable__grp">${g}</p>${rows.map(rate).join('')}`).join('')}</div>`
    : b.rows ? `<div class="rtable">${b.rows.map(rate).join('')}</div>` : '';
  const fromAll = S.benFrom === 'all';
  return `<div class="sheet__grab"></div><div class="sheet__head">${fromAll ? ui.iconButton({ name: 'alt-arrow-left', label: 'All benefits', className: 'esh__back', attrs: { 'data-act': 'ben-all-back' } }) : ''}<h2 class="sheet__title sheet__title--sm ${fromAll ? 'esh__title' : ''}">${b.title}</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <div class="bhero"><span class="bhero__ic bhero__ic--${b.tone}">${icon(b.icon, 22)}</span><span class="bhero__txt"><span>${b.lbl}</span><b>${b.big}</b><small>${b.per}</small>${b.cap ? `<small class="bhero__cap">${b.cap}</small>` : ''}</span></div>
  ${b.period || b.note ? `<ul class="bfacts">${b.period ? `<li>${icon('calendar', 16)}<span>For ${b.period}</span></li>` : ''}${b.note ? `<li>${icon('info-circle', 16)}<span>${b.note}</span></li>` : ''}</ul>` : ''}
  ${rates ? `<h3 class="bsheet__h">${b.ratesTitle}</h3>${rates}` : ''}
  ${b.docs ? `<h3 class="bsheet__h">Documents for this</h3>${b.docs ? `<ul class="sdocs">${b.docs.map(([n]) => `<li><span class="sdocs__ic">${icon('document-text', 12)}</span><span class="sdocs__txt"><b>${n}</b></span></li>`).join('')}</ul>` : ''}` : ''}
  <div class="sheet__dock">${btn('Talk to an expert', 'help', { iconLeft: 'headphones-round' })}
  <p class="sheet__foot">Estimates are indicative. The final amount depends on policy terms and department procedures.</p></div>`; };
/* All benefits (14 Dec, for schemes past 8 benefits; Aatmanirbhar has 17): full height, a search field, the scheme's
   own groups, hairline rows with the benefit colour code. Typing filters in place (focus stays); a group hides when
   nothing in it matches. A row opens its benefit sheet, whose back arrow returns here with the search kept. */
SHEETS.subBenAll = () => { const x = schemeById(S.schemeId) || schemeById('textile'); const d = DETAIL[x.id]; const q = (S.benQ || '').toLowerCase();
  const hit = (k) => !q || `${BEN[k].tile} ${BEN[k].title} ${BEN[k].kw || ''}`.toLowerCase().includes(q);
  const row = (k) => { const b = BEN[k]; return `<button type="button" class="brow" data-act="sub-ben-open" data-id="${k}" data-name="${`${b.tile} ${b.title} ${b.kw || ''}`.toLowerCase()}" ${hit(k) ? '' : 'hidden'}><span class="erow__ic btile__ic--${b.tone}">${icon(b.icon, 22)}</span><span class="erow__txt"><b>${b.tile}</b><span>${b.val} ${b.unit}</span></span>${icon('alt-arrow-right', 18)}</button>`; };
  const groups = d.groups || [['', d.benefits]];
  const none = !groups.some(([, ks]) => ks.some(hit));
  return `<div class="sheet__grab" data-drag></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">Benefits <span class="sdet__n">${d.benefits.length}</span></h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <label class="csearch bsearch">${icon('magnifer', 20)}<input type="search" placeholder="Search benefits" aria-label="Search benefits" autocomplete="off" data-ben-q value="${S.benQ || ''}"></label>
  <div class="ball">${groups.map(([g, ks]) => `<section class="ball__grp" ${ks.some(hit) ? '' : 'hidden'}>${g ? `<h3 class="ball__h">${g}</h3>` : ''}${ks.map(row).join('')}</section>`).join('')}
    <p class="lrows__empty" data-none ${none ? '' : 'hidden'}>No benefit matches that. Try a word like rent, loan or patent.</p></div>`; };
app.addEventListener('input', (e) => { // benefit search filters in place, so typing never loses focus
  if (!e.target.matches('[data-ben-q]')) return; S.benQ = e.target.value; const q = S.benQ.trim().toLowerCase(); const list = app.querySelector('.ball'); let n = 0;
  list.querySelectorAll('.ball__grp').forEach((g) => { let m = 0; g.querySelectorAll('.brow').forEach((r) => { const on = !q || r.dataset.name.includes(q); r.hidden = !on; m += on; }); g.hidden = !m; n += m; });
  list.querySelector('[data-none]').hidden = n > 0; });
/* "Assistance up to", explained in one place: the scheme's ceiling, not your estimate */
SHEETS.subUpto = () => `<div class="sheet__grab"></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">Assistance up to</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <p class="sheet__lead">The most this scheme can give a unit, across all its benefits. What you get depends on your investment, your unit’s location and the department’s approval.</p>`; // explains the term only; no CTA (14 Dec: "No need for CTA"; Calculate estimate sits under the figure)
/* Explore for a new unit: the four answers as chips, each opening its own question */
const critRow = (f, ch) => `<div class="crow" role="group" aria-label="Showing subsidies for"><button type="button" class="chip cpill cpill--all" data-act="crit-all" aria-label="Edit all four answers">${icon('tuning-2', 18)}</button>${['state', 'sector', 'activity', 'size'].map((k) => `<button type="button" class="chip cpill ${ch && ch.includes(k) ? 'is-changed' : ''}" data-act="crit" data-id="${k}" aria-label="${CRIT[k].label}: ${f[k]}. Change"><span>${f[k]}</span>${icon('alt-arrow-down', 16)}</button>`).join('')}</div>`;
/* ---------------- Calculate estimate (12 Dec) ----------------
   Content from the 11 Dec frames (685:5328, 685:5667, 676:4513, 676:5041); the UI redone (Shreya: "heavy UI
   improvements are needed"). One sheet in two steps, with the refine sheet's step header: 1) which benefits, as one
   question with real checkboxes and neutral icon tiles, the button saying how many; 2) only the numbers those benefits
   need, amounts read back in words as you type. No subcopy, and no activity/area questions: those come from the
   unit's profile, which the user controls elsewhere, and a unit can carry both activities (Shreya, 12 Dec). The result is its own page, the delight carried by Shreya's money
   assets (img/money): one bundle drops onto the podium per benefit, and as each lands the total counts up by that
   benefit, its row and its share of the bar come in. Rates come from the policy's own tables in BEN, so every figure
   on the page can be traced to a rate the benefit sheet shows. */
// Every benefit the policy offers (Shreya, 12 Dec: "we should be showing other benefits in this list too… we do need to
// add it up where it's relevant"). Each one asks for the figure its rate applies to and adds up under its own caps.
const EST_BEN = ['capital', 'interest', 'power', 'payroll', 'shg', 'quality', 'energy', 'tech'];
const EST_AMT = ['efci', 'loan', 'kwh', 'shgValue', 'qualCost', 'auditCost', 'equipCost', 'techCost', 'sgstYear', 'rentMonth', 'powerCost', 'erpCost', 'zedCost', 'ictCost', 'patentCost', 'listCost', 'reportCost']; // grouped digits
const EST_COUNT = ['women', 'men', 'shgMembers', 'newEmp'];
const EST_ZERO_OK = ['women', 'men', 'auditCost', 'equipCost']; // one of each pair may be 0
// The headline benefit, as the benefit cards state it (Shreya, 12 Dec: "mention just the high level benefit like our card")
const EST_RULE = { capital: '10–35% of eFCI', interest: '5–7% on term loan', power: '₹1/kWh for 5 years', payroll: 'Up to ₹5,000 per worker a month', shg: 'Up to ₹5,000 per member a month', quality: '50% of certification cost', energy: '75% of audit cost', tech: '65% of technology cost' };
/* Aatmanirbhar (14 Dec, Shreya: "Yes, add it"): every benefit with a figure to work from, rates and caps from the GR.
   Electricity duty is left out: it's an exemption, with nothing to add up. Defaults fit a micro unit (plant and
   machinery up to ₹1 Crore), which the capital subsidy requires. */
const AG_EST_BEN = ['agCapital', 'agInterest', 'agSgst', 'agEpf', 'agCgtmse', 'agRent', 'agPower', 'agErp', 'agQuality', 'agZed', 'agIct', 'agTech', 'agPatent', 'agEnergy', 'agSme', 'agSick'];
const EST = {
  textile: { ben: EST_BEN, rule: (k) => EST_RULE[k],
    needs: { capital: ['efci'], interest: ['efci', 'loan', 'rate'], power: ['kwh'], payroll: (a) => (payrollOk(a) ? ['women', 'men'] : []), shg: ['shgMembers', 'shgValue'], quality: ['qualCost'], energy: ['auditCost', 'equipCost'], tech: ['techCost'] },
    def: () => ({ ben: ['capital', 'interest', 'power'], act: 'Garments & apparel', cat: 'Category 2', efci: 20000000, loan: 15000000, rate: 9.45, kwh: 240000, women: 10, men: 5, shgMembers: 20, shgValue: 15000, qualCost: 800000, auditCost: 60000, equipCost: 4000000, techCost: 3000000 }) },
  agujarat: { ben: AG_EST_BEN, rule: (k) => `${BEN[k].val}${BEN[k].unit.startsWith('up to') ? ',' : ''} ${BEN[k].unit}`,
    needs: { agCapital: ['loan'], agInterest: ['loan', 'rate'], agSgst: ['sgstYear', 'efci'], agEpf: ['newEmp'], agCgtmse: ['loan'], agRent: ['rentMonth'], agPower: ['powerCost'], agErp: ['erpCost'], agQuality: ['qualCost'], agZed: ['zedCost'], agIct: ['ictCost'], agTech: ['techCost'], agPatent: ['patentCost'], agEnergy: ['auditCost', 'equipCost'], agSme: ['listCost'], agSick: ['reportCost'] },
    def: () => ({ ben: ['agCapital', 'agInterest', 'agSgst'], cat: 'Category 2', efci: 8000000, loan: 6000000, rate: 9.45, sgstYear: 400000, newEmp: 10, rentMonth: 40000, powerCost: 300000, erpCost: 150000, qualCost: 800000, zedCost: 80000, ictCost: 400000, techCost: 3000000, patentCost: 500000, auditCost: 60000, equipCost: 4000000, listCost: 2500000, reportCost: 150000 }) },
};
const estCfg = (at) => EST[at] || EST.textile;
const estDefault = (at = 'textile') => ({ at: EST[at] ? at : 'textile', ...estCfg(at).def() });
const estCopy = (a) => ({ ...a, ben: [...a.ben] });
const amtWords = (v) => (!v ? '' : v >= 1e7 ? `${+(v / 1e7).toFixed(2)} Crore` : v >= 1e5 ? `${+(v / 1e5).toFixed(2)} Lakh` : '');
const payrollOk = (a) => a.act === 'Garments & apparel';
const estNeeds = (a) => { const n = estCfg(a.at).needs; return [...new Set(a.ben.flatMap((k) => (typeof n[k] === 'function' ? n[k](a) : n[k] || [])))]; };
const estReady = (a) => a.ben.length > 0 && estNeeds(a).every((k) => a[k] != null && (EST_ZERO_OK.includes(k) || a[k] > 0))
  && (!a.ben.includes('payroll') || !payrollOk(a) || a.women + a.men > 0) && (!a.ben.some((k) => k === 'energy' || k === 'agEnergy') || a.auditCost + a.equipCost > 0);
const estNextLabel = (n) => (n ? `Continue with ${n} benefit${n > 1 ? 's' : ''}` : 'Pick at least one benefit');
function estimate(a, at = a.at || 'textile') {
  if (at === 'agujarat') return estimateAg(a);
  const rate = (k) => BEN[k].acts[a.act][1].find((r) => r[0] === a.cat);
  const rows = EST_BEN.filter((k) => a.ben.includes(k)).map((k) => {
    if (k === 'capital') { const r = rate(k); return { k, amt: (a.efci * parseFloat(r[1])) / 100, how: `${r[1]} of ${crore(a.efci)} eFCI` }; }
    if (k === 'interest') { const r = rate(k); const sub = Math.min(a.rate, parseFloat(r[1])); const yrs = +/for (\d+) years/.exec(r[2])[1]; const capP = parseFloat(/up to ([\d.]+)%/.exec(r[2])[1]);
      const raw = (a.loan * sub) / 100; const cap = (a.efci * capP) / 100; const yr = Math.min(raw, cap);
      return { k, amt: yr * yrs, how: raw > cap ? `${crore(yr)} a year for ${yrs} years, capped at ${capP}% of eFCI` : `${sub}% of your ${crore(a.loan)} loan a year, for ${yrs} years` }; }
    if (k === 'power') return { k, amt: a.kwh * 5, how: `₹1 a unit on ${digits(a.kwh)} units a year, for 5 years` };
    if (k === 'payroll') { if (!payrollOk(a)) return { k, amt: 0, how: 'Not offered for weaving and processing' };
      return { k, amt: (a.women * 5000 + a.men * 4000) * 60, how: `${a.women} women at ₹5,000 and ${a.men} men at ₹4,000 a month, for 5 years` }; }
    const capped = (amt, cap) => [Math.min(amt, cap), amt > cap]; // the policy's limits, from the benefit sheets
    const money = (n) => (n >= 1e5 ? crore(n) : inr(n));
    if (k === 'shg') { const pay = Math.min(a.shgValue * 0.25, 5000);
      return { k, amt: a.shgMembers * (5000 * 3 + pay * 60), how: `${a.shgMembers} members: ₹5,000 a month in training for 3 months, then ${inr(pay)} a month for 5 years` }; }
    if (k === 'quality') { const [v, c] = capped(a.qualCost * 0.5, 1e6); return { k, amt: v, how: c ? `50% of ${crore(a.qualCost)}, capped at ₹10 Lakh` : `50% of ${crore(a.qualCost)}` }; }
    if (k === 'energy') { const [au, ac] = capped(a.auditCost * 0.75, 50000); const [eq, ec] = capped(a.equipCost * 0.25, 2e6);
      return { k, amt: au + eq, how: [a.auditCost ? `75% of a ${money(a.auditCost)} audit${ac ? ' (capped at ₹50,000)' : ''}` : '', a.equipCost ? `25% of ${money(a.equipCost)} equipment${ec ? ' (capped at ₹20 Lakh)' : ''}` : ''].filter(Boolean).join(' and ') }; }
    const [v, c] = capped(a.techCost * 0.65, 5e6); return { k, amt: v, how: c ? `65% of ${crore(a.techCost)}, capped at ₹50 Lakh` : `65% of ${crore(a.techCost)}` };
  });
  return { rows, total: rows.reduce((s, r) => s + r.amt, 0), at, act: a.act, cat: a.cat };
}
/* Aatmanirbhar maths, clause by clause from the GR (rates by taluka category in BEN; caps as the GR states them). */
function estimateAg(a) {
  const money = (n) => (n >= 1e5 ? crore(n) : inr(n)); const cat = (k) => BEN[k].rows || BEN[k].groups[0][1];
  const row = (k) => cat(k).find((r) => r[0] === a.cat) || cat(k)[1];
  const pct = (cost, p, cap, what, once = '') => { const raw = (cost * p) / 100; const v = Math.min(raw, cap);
    return { amt: v, how: `${p}% of ${money(cost)} ${what}${raw > cap ? `, capped at ${money(cap)}` : ''}${once}` }; };
  const calc = {
    agCapital: () => { const r = row('agCapital'); const p = parseFloat(r[1]); const cap = { '25%': 35e5, '20%': 30e5, '10%': 10e5 }[r[1]]; return pct(a.loan, p, cap, 'term loan'); },
    agInterest: () => { const r = row('agInterest'); const p = parseFloat(r[1]); const sub = Math.max(0, Math.min(p, a.rate - 2)); const yrs = +/for (\d+) years/.exec(r[2])[1]; const cap = parseFloat(/₹(\d+) Lakh/.exec(r[2])[1]) * 1e5;
      const raw = (a.loan * sub) / 100; const yr = Math.min(raw, cap);
      return { amt: yr * yrs, how: `${+sub.toFixed(2)}% of your ${money(a.loan)} loan a year, for ${yrs} years${raw > cap ? `, capped at ${money(cap)} a year` : ''}${sub < p ? ' (you keep paying 2%)' : ''}` }; },
    agSgst: () => { const r = row('agSgst'); const p = parseFloat(r[1]); const capP = parseFloat(/up to ([\d.]+)%/.exec(r[2])[1]); const raw = (a.sgstYear * p) / 100; const cap = (a.efci * capP) / 100; const yr = Math.min(raw, cap);
      return { amt: yr * 10, how: `${p}% of ${money(a.sgstYear)} SGST a year, for 10 years${raw > cap ? `, capped at ${capP}% of eFCI` : ''}` }; },
    agEpf: () => ({ amt: a.newEmp * 1800 * 120, how: `${a.newEmp} new employees at up to ₹1,800 a month, for 10 years` }),
    agCgtmse: () => (a.loan > 2e7 ? { amt: 0, how: 'Only for collateral-free loans up to ₹2 Crore' }
      : { amt: a.loan * (0.018 + 0.0085 * 4), how: `The fee on a ${money(a.loan)} loan: 1.8% in year 1, 0.85% for 4 more years` }),
    agRent: () => { const yr = Math.min(a.rentMonth * 12 * 0.65, 1e5); return { amt: yr * 5, how: `65% of ${money(a.rentMonth)} rent a month${a.rentMonth * 12 * 0.65 > 1e5 ? ', capped at ₹1 Lakh a year' : ''}, for 5 years` }; },
    agPower: () => pct(a.powerCost, 35, 5e5, 'connection charges'),
    agErp: () => pct(a.erpCost, 65, 1e5, 'ERP cost'),
    agQuality: () => pct(a.qualCost, 50, 1e6, 'certification and testing'),
    agZed: () => pct(a.zedCost, 50, 5e4, 'ZED charges'),
    agIct: () => pct(a.ictCost, 65, 5e5, 'ICT equipment'),
    agTech: () => pct(a.techCost, 65, 5e6, 'technology cost'),
    agPatent: () => pct(a.patentCost, 75, 25e5, 'patent costs'),
    agEnergy: () => { const au = Math.min(a.auditCost * 0.75, 5e4); const eq = Math.min(a.equipCost * 0.25, 2e6);
      return { amt: au + eq, how: [a.auditCost ? `75% of a ${money(a.auditCost)} audit${a.auditCost * 0.75 > 5e4 ? ' (capped at ₹50,000)' : ''}` : '', a.equipCost ? `25% of ${money(a.equipCost)} equipment${a.equipCost * 0.25 > 2e6 ? ' (capped at ₹20 Lakh)' : ''}` : ''].filter(Boolean).join(' and ') }; },
    agSme: () => pct(a.listCost, 25, 5e5, 'listing cost', ', once'),
    agSick: () => pct(a.reportCost, 50, 1e5, 'report cost'),
  };
  const rows = AG_EST_BEN.filter((k) => a.ben.includes(k)).map((k) => ({ k, ...calc[k]() }));
  return { rows, total: rows.reduce((s, r) => s + r.amt, 0), at: 'agujarat', cat: a.cat };
}
const TICK = ui.check({}).match(/<svg[\s\S]*<\/svg>/)?.[0] || '';
SHEETS.subEst = () => { const a = S.estDraft; const st = S.estStep;
  // The standard sheet header (Shreya, 13 Dec: the stepper and title treatment "not working"): the title in the
  // header row with close, as on every other sheet; step 2 adds back before it. No stepper: two steps, and the back
  // arrow and "Continue with N benefits" already say where you are.
  const head = (backAct, q) => `<div class="sheet__head esh__top">${backAct ? ui.iconButton({ name: 'alt-arrow-left', label: 'Back', className: 'esh__back', attrs: { 'data-act': backAct } }) : ''}<h2 class="sheet__title sheet__title--sm esh__title" id="esh-q">${q}</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>`;
  if (st === 0) { const n = a.ben.length; const cfg = estCfg(a.at); const d = DETAIL[a.at];
    const erow = (k) => { const b = BEN[k]; return `<label class="check erow" data-name="${`${b.tile} ${b.title} ${b.kw || ''}`.toLowerCase()}"><span class="erow__ic btile__ic--${b.tone}">${icon(b.icon, 20)}</span><span class="erow__txt"><b>${b.title}</b><span>${cfg.rule(k)}</span></span><input type="checkbox" data-est-ben="${k}" ${a.ben.includes(k) ? 'checked' : ''}><span class="check__box">${TICK}</span></label>`; };
    // A long list (Aatmanirbhar's 16) gets the all-benefits treatment: search and the scheme's own groups
    const long = cfg.ben.length > LONG_LIST && d && d.groups;
    const list = long ? `<label class="csearch bsearch">${icon('magnifer', 20)}<input type="search" placeholder="Search benefits" aria-label="Search benefits" autocomplete="off" data-est-q></label>
      <div class="ball" role="group" aria-labelledby="esh-q">${d.groups.map(([g, ks]) => { const own = ks.filter((k) => cfg.ben.includes(k)); return own.length ? `<section class="ball__grp"><h3 class="ball__h">${g}</h3><div class="erows">${own.map(erow).join('')}</div></section>` : ''; }).join('')}
      <p class="lrows__empty" data-none hidden>No benefit matches that. Try a word like rent, loan or patent.</p></div>`
      : `<div class="erows" role="group" aria-labelledby="esh-q">${cfg.ben.map(erow).join('')}</div>`;
    return `<div class="sheet__grab" data-drag></div>${head(null, 'What should we estimate?')}
    ${list}
    <div class="sheet__dock">${btn(estNextLabel(n), 'est-next', { disabled: !n, attrs: { id: 'est-next' } })}</div>`; }
  const need = estNeeds(a); const has = (k) => need.includes(k);
  const fld = (k, label, { pre = '', suf = '', help = '', half = false } = {}) => { const v = a[k]; const val = v == null ? '' : EST_AMT.includes(k) ? digits(v) : String(v);
    return `<div class="field ${half ? 'efield--half' : ''}"><label class="field__label" for="est-${k}">${label}</label><div class="field__box">${pre ? `<span class="efield__pre" aria-hidden="true">${pre}</span>` : ''}<input class="field__input" id="est-${k}" data-est="${k}" inputmode="${k === 'rate' ? 'decimal' : 'numeric'}" autocomplete="off" enterkeyhint="next" value="${val}"${help ? ` aria-describedby="est-${k}-h"` : ''}>${pre === '₹' ? `<span class="efield__suf" data-words>${amtWords(v)}</span>` : suf ? `<span class="efield__suf">${suf}</span>` : ''}</div>${help ? `<p class="field__help" id="est-${k}-h">${help}</p>` : ''}</div>`; };
  return `<div class="sheet__grab" data-drag></div>${head('est-back', 'Tell us about the project')}
    ${need.length ? `<div class="efields">
      ${has('efci') ? fld('efci', 'Building and machinery cost', { pre: '₹', help: 'This is your eFCI. Land isn’t counted.' }) : ''}
      ${has('loan') ? fld('loan', 'Term loan amount', { pre: '₹' }) : ''}
      ${has('rate') ? fld('rate', 'Interest rate on the loan', { suf: '% a year' }) : ''}
      ${has('kwh') ? fld('kwh', 'Power you’ll use in a year', { suf: 'kWh' }) : ''}
      ${has('women') ? `${fld('women', 'Women workers', { half: true })}${fld('men', 'Men workers', { half: true })}` : ''}
      ${has('shgMembers') ? fld('shgMembers', 'SHG members doing job work') : ''}
      ${has('shgValue') ? fld('shgValue', 'Job work per member, a month', { pre: '₹' }) : ''}
      ${has('qualCost') ? fld('qualCost', 'Certification and testing cost', { pre: '₹', help: 'Fees, plus testing equipment.' }) : ''}
      ${has('auditCost') ? fld('auditCost', 'Energy or water audit cost', { pre: '₹' }) : ''}
      ${has('equipCost') ? fld('equipCost', 'Saving equipment cost', { pre: '₹' }) : ''}
      ${has('techCost') ? fld('techCost', 'Technology cost', { pre: '₹', help: 'Including royalty for the first 2 years.' }) : ''}
      ${has('sgstYear') ? fld('sgstYear', 'Net SGST you pay in a year', { pre: '₹', help: 'In cash, after input tax credit.' }) : ''}
      ${has('newEmp') ? fld('newEmp', 'New employees you’ll hire') : ''}
      ${has('rentMonth') ? fld('rentMonth', 'Shed rent a month', { pre: '₹' }) : ''}
      ${has('powerCost') ? fld('powerCost', 'Power connection charges', { pre: '₹' }) : ''}
      ${has('erpCost') ? fld('erpCost', 'ERP software and installation', { pre: '₹', help: 'Hardware isn’t counted.' }) : ''}
      ${has('zedCost') ? fld('zedCost', 'ZED certification charges', { pre: '₹' }) : ''}
      ${has('ictCost') ? fld('ictCost', 'ICT and cloud equipment', { pre: '₹' }) : ''}
      ${has('patentCost') ? fld('patentCost', 'Patent costs', { pre: '₹', help: 'Attorney and registration fees.' }) : ''}
      ${has('listCost') ? fld('listCost', 'Cost of listing on an SME exchange', { pre: '₹' }) : ''}
      ${has('reportCost') ? fld('reportCost', 'Rehabilitation report cost', { pre: '₹' }) : ''}
    </div>` : ''}
    <div class="sheet__dock">${btn('See my estimate', 'est-go', { disabled: !estReady(a), attrs: { id: 'est-go' } })}</div>`; };
app.addEventListener('change', (e) => { const k = e.target.dataset?.estBen; if (!k || !S.estDraft) return; const a = S.estDraft;
  a.ben = estCfg(a.at).ben.filter((b) => (b === k ? e.target.checked : a.ben.includes(b)));
  const b = app.querySelector('#est-next'); if (b) { b.disabled = !a.ben.length; b.querySelector('span').textContent = estNextLabel(a.ben.length); } });
app.addEventListener('input', (e) => { // step 1 search (long lists): filters in place, ticks are kept
  if (!e.target.matches('[data-est-q]')) return; const q = e.target.value.trim().toLowerCase(); const list = app.querySelector('.ball'); let n = 0;
  list.querySelectorAll('.ball__grp').forEach((g) => { let m = 0; g.querySelectorAll('.erow').forEach((r) => { const on = !q || r.dataset.name.includes(q); r.hidden = !on; m += on; }); g.hidden = !m; n += m; });
  list.querySelector('[data-none]').hidden = n > 0; });
app.addEventListener('input', (e) => { const k = e.target.dataset?.est; if (!k || !S.estDraft) return; const t = e.target; let v;
  if (k === 'rate') { const s = t.value.replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 5); t.value = s; v = s === '' || s === '.' ? null : Math.min(30, parseFloat(s)); }
  else { const d = t.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, EST_COUNT.includes(k) ? 5 : 11); v = d === '' ? null : +d; t.value = d === '' ? '' : EST_AMT.includes(k) ? digits(v) : d; }
  S.estDraft[k] = v; const w = t.parentElement.querySelector('[data-words]'); if (w) w.textContent = amtWords(v);
  const g = app.querySelector('#est-go'); if (g) g.disabled = !estReady(S.estDraft); });
SCREENS['sub-estimate'] = () => { const r = S.estRes || estimate(estDefault()); const x = schemeById(r.at) || schemeById('textile'); const all = estCfg(x.id).ben;
  const got = r.rows.filter((w) => w.amt > 0); const n = got.length; const gap = n > 4 ? 300 : 460; const land = (i) => 420 + i * gap; // ms each bundle touches down; quicker when there are many
  const step = n > 4 ? 12 : 18; // px each bundle sits above the last; tighter for a tall pile
  const cum = got.map((_, i) => got.slice(0, i + 1).reduce((s, w) => s + w.amt, 0));
  const DX = [0, -10, 9, -5, 7, -8, 4, -3];
  const thud = [`sub-rise 480ms var(--motion-ease) 40ms both`, ...got.map((_, i) => `epile-thud 260ms var(--motion-ease) ${land(i)}ms`)].join(', ');
  const others = all.filter((k) => !got.some((w) => w.k === k)); 
  const end = land(Math.max(n - 1, 0)) + 360;
  const row = (w) => { const j = got.indexOf(w);
    return `<div class="ebrk__row ${w.amt ? '' : 'is-na'}" style="--d:${j >= 0 ? land(j) : end}ms"><span class="ebrk__txt"><b>${BEN[w.k].title}</b><span>${w.how}</span></span><span class="ebrk__amt">${w.amt ? (w.amt < 1e5 ? inr(Math.round(w.amt)) : crore(w.amt)) : 'Not offered'}</span></div>`; };
  return `
  <section class="screen sdet est ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky sdet__hdr">${hbtn('alt-arrow-left', 'Back', 'back')}<div class="grow" style="min-width:0"><h1 class="hdr__title">Your estimate</h1></div>${help()}</header>
    <div class="body on-sky">${offline()}
      <div class="sdet__hero">
        <div class="epile" data-act="est-pile" aria-hidden="true" style="--thud:${thud};--step:${step}px;--h:${Math.max(152, 91 + (n - 1) * step)}px"><img class="epile__pod" src="img/money/podium.webp" alt="">${got.map((w, i) => `<span class="epile__b" style="--i:${i};--dx:${DX[i]}px;--d:${land(i) - 300}ms"><img src="img/money/bundle.png" alt=""></span>`).join('')}</div>
        <p class="sdet__lbl">You could get</p>
        <p class="sdet__fig" data-est-steps="${cum.join(',')}" data-est-at="${got.map((_, i) => land(i)).join(',')}">${crore(r.total)}</p>
        <p class="est__ctx">From ${n} benefit${n === 1 ? '' : 's'} of ${x.name}</p>
      </div>
      <div class="section sdet__sec"><h2 class="sdet__h">Breakdown</h2>
        <div class="ebrk">${r.rows.map(row).join('')}
          <div class="ebrk__tot" style="--d:${end}ms"><span>Total estimate</span><b>${crore(r.total)}</b></div></div>
        <p class="est__edit">Have changes? <button type="button" class="est__link" data-act="est-edit">Edit answers</button></p></div>
      ${others.length ? `<div class="section sdet__sec"><div class="snote"><span class="snote__ic">${icon('info-circle', 20)}</span><p><b>${others.length} more benefit${others.length === 1 ? '' : 's'} could add to this,</b> like ${others.slice(0, 2).map((k) => { const t = BEN[k].tile; return /^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t; }).join(' and ')}. <button type="button" class="est__link" data-act="sub-calc">Add them</button></p></div></div>` : ''}
      <p class="sdet__disc">Estimates are indicative. The final amount depends on policy terms and department procedures.</p>
      <div class="spacer-foot"></div>
    </div>
    <div class="foot foot--glass foot--row">${btn('Back to scheme', 'back', { variant: 'outline' })}${btn('Talk to an expert', 'help', { iconLeft: 'headphones-round' })}</div>
  </section>`; };
/* Sheet drag, opt-in with [data-drag] on the grab (Shreya, 13 Dec: "it can be dragged to full screen too"). Pull the
   handle or the top row up to open the sheet to full height, down to bring it back (or close it from its normal height);
   a tap on the handle toggles. Release snaps; the sheet's own step glide animates the height. */
app.addEventListener('pointerdown', (e) => {
  const zone = e.target.closest('.sheet__grab[data-drag], .sheet .esh__top'); if (!zone || e.target.closest('button')) return;
  const sh = zone.closest('.sheet'); if (!sh?.querySelector('[data-drag]')) return;
  const y0 = e.clientY; const h0 = sh.offsetHeight; const max = sh.parentElement.offsetHeight - 44; let dy = 0;
  zone.setPointerCapture?.(e.pointerId); sh.classList.add('is-dragging');
  const move = (ev) => { dy = ev.clientY - y0;
    if (dy < 0 && !S.sheetFull) { sh.style.maxHeight = 'none'; sh.style.height = `${Math.min(max, h0 - dy)}px`; sh.style.transform = ''; }
    else { sh.style.height = ''; sh.style.maxHeight = ''; sh.style.transform = dy > 0 ? `translateY(${dy}px)` : ''; } };
  const up = () => { zone.removeEventListener('pointermove', move); sh.classList.remove('is-dragging');
    const tap = Math.abs(dy) < 4 && zone.matches('.sheet__grab');
    if ((dy < -40 && !S.sheetFull) || (tap && !S.sheetFull)) { S.sheetFull = true; S.swap = true; render(false); return; }
    if ((dy > 80 || tap) && S.sheetFull) { sh.style.transform = ''; S.sheetFull = false; S.swap = true; render(false); return; }
    if (dy > 100) { closeSheet(); return; }
    sh.style.transform = ''; sh.style.height = ''; sh.style.maxHeight = ''; };
  zone.addEventListener('pointermove', move); zone.addEventListener('pointerup', up, { once: true }); zone.addEventListener('pointercancel', up, { once: true });
});
// Counts the total up by each benefit as its bundle lands; skipped on re-renders and under reduced motion.
function estPlay() { const f = app.querySelector('.est:not(.is-still) [data-est-steps]'); if (!f || reduced) return;
  const steps = f.dataset.estSteps.split(',').map(Number); const at = f.dataset.estAt.split(',').map(Number); let shown = 0; f.textContent = crore(0);
  steps.forEach((to, i) => later(() => { const from = shown; shown = to; const t0 = performance.now();
    const tick = (t) => { if (!f.isConnected) return; const p = Math.min(1, (t - t0) / 380); f.textContent = crore(p < 1 ? from + (to - from) * (1 - (1 - p) ** 3) : to); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); }, at[i])); }

/* Explore for a new unit: the four answers prefilled as label/value rows (the Calculate pattern); Find subsidies opens
   the listing for them. A new unit defaults to another GST state. */
SHEETS.subExplore = () => { const f = S.exploreDraft || (S.exploreDraft = { state: 'Maharashtra', sector: 'Manufacturing', activity: 'Textiles', size: 'Medium' });
  return `<div class="sheet__grab"></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">Explore subsidies for a new unit</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <div class="prefill">${['state', 'sector', 'activity', 'size'].map((k) => `<button type="button" class="prefill__row" data-act="crit" data-id="${k}" data-for="explore"><span>${CRIT[k].label}</span><b>${f[k]}</b>${icon('alt-arrow-right', 18)}</button>`).join('')}</div>
  ${btn(showN(f), 'sub-find', { disabled: !matchFor(f).all.length })}`; };
/* What your matches are based on (team Figma 678:4759): the four facts, where they come from, and Edit details. Info rows
   with neutral icon tiles; editing changes the matches only, never the business profile. */
SHEETS.subBasis = () => { const f = S.listFor || LIST_DEFAULT(); const mine = isMyUnit(f);
  const rows = [['map-point', 'Unit location', `${mine && UNIT_CITY[f.state] ? `${UNIT_CITY[f.state]}, ` : ''}${f.state}`], ['buildings', 'Sector', f.sector], ['layers-minimalistic', 'Activity', f.activity === 'Textiles' && mine ? 'Textiles · garments and apparel' : f.activity], ['users-group-rounded', 'Enterprise size', f.size]];
  return `<div class="sheet__grab"></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">What your matches are based on</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <p class="sheet__lead">${mine ? 'Taken from your business profile and GST records. Change any of these and your matches update.' : 'You’ve changed these from your business profile. Your matches follow these answers.'}</p>
  <div class="basis">${rows.map(([ic, l, v]) => `<div class="basis__row"><span class="basis__tile">${icon(ic, 20)}</span><span class="basis__txt"><span>${l}</span><b>${v}</b></span></div>`).join('')}</div>
  <div class="stack gap-8">${btn('Edit details', 'crit-all')}${mine ? '' : btn('Go back to my unit', 'basis-reset', { variant: 'secondary' })}</div>
  <p class="sheet__foot">Editing here changes your matches only. Your business profile stays as it is.</p>`; };

/* Refine your matches, from the old OPL mobile prototype (opl-finance-hub-prototype, subsidy-list): one question a
   screen, starting straight on question 1 (13 Dec, Shreya: "After clicking 'try now', I don't need one more click"). Question N of 6 with a segmented progress bar, back, Yes / No as full-width choices (Not sure dropped, 17 Dec) that
   move on by themselves, Skip on every question but the last, Show my matches at the end. Answers narrow the list;
   they never touch the business profile. */
const REF_DEMO = ['Yes', 'Yes', 'No', 'No', 'Yes', 'Yes']; // the presenter's refined steps
const REF_Q = ['There are subsidies for businesses that have taken, or plan to take, a term loan. Have you?', 'Have you invested in new plant, machinery or equipment in the last 24 months?', 'Do you export, or plan to export, any part of your output?', 'Have you filed, or do you plan to file, a patent, design or trademark?', 'Are you planning to add employees over the next 12 months?', 'Is your unit in a notified industrial area, park or cluster?'];
SHEETS.subRefine = () => { const q = S.refStep; const a = S.refDraft;
  const last = q === REF_Q.length - 1;
  return `<div class="sheet__grab"></div><div class="rq">
    <div class="rq__top">${ui.iconButton({ name: 'alt-arrow-left', label: 'Previous question', disabled: q === 0, className: 'rq__back', attrs: { 'data-act': 'ref-go', 'data-id': String(q - 1) } })}<span class="rq__n" aria-live="polite">Question ${q + 1} of ${REF_Q.length}</span>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
    <div class="rq__pg" aria-hidden="true">${REF_Q.map((_, i) => `<i class="${i <= q ? 'is-on' : ''}"></i>`).join('')}</div>
    <h2 class="rq__q" id="rq-q">${REF_Q[q]}</h2>
    <div class="rq__opts" role="radiogroup" aria-labelledby="rq-q">${['Yes', 'No'].map((o) => `<button type="button" class="rch ${a[q] === o ? 'is-on' : ''}" role="radio" aria-checked="${a[q] === o}" data-act="ref-ans" data-id="${o}">${a[q] === o ? icon('check-circle', 20) : ''}<span>${o}</span></button>`).join('')}</div>
    ${last ? btn('Show my matches', 'ref-apply') : ''}
    ${S.refine ? `<div class="rq__foot">${ui.button({ label: 'Clear all answers', variant: 'link', className: 'btn--link-dark', attrs: { 'data-act': 'ref-clear' } })}${last ? '' : ui.button({ label: 'Skip', variant: 'link', className: 'btn--link-dark', attrs: { 'data-act': 'ref-go', 'data-id': String(q + 1) } })}</div>`
      : last ? '' : ui.button({ label: 'Skip', variant: 'link', className: 'btn--link-dark rq__skip', attrs: { 'data-act': 'ref-go', 'data-id': String(q + 1) } })}
  </div>`; };

/* Edit all four at once (11 Dec, from OpenTable / TheFork / Vinted): the leading sliders chip opens the answers as
   prefilled rows; each row opens its question and comes back here. Nothing applies until the button, which shows the
   live count (Woolworths / Thrive Market), so an empty result shows before it is applied. */
SHEETS.subCritAll = () => { const f = S.allDraft;
  return `<div class="sheet__grab"></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">What should we match subsidies to?</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <div class="prefill">${['state', 'sector', 'activity', 'size'].map((k) => `<button type="button" class="prefill__row" data-act="crit" data-id="${k}" data-for="all"><span>${CRIT[k].label}</span><b>${f[k]}</b>${icon('alt-arrow-right', 18)}</button>`).join('')}</div>
  ${btn(showN(f), 'crit-apply', { disabled: !matchFor(f).all.length })}`; };

/* One criterion, one question. State lists the GST registrations first (most likely answers), then every state
   and UT with a search field, since 36 rows is too many to scan. */
SHEETS.subCrit = () => { const k = S.critKey; const c = CRIT[k]; const src = S.critFor === 'explore' ? S.exploreDraft : S.critFor === 'all' ? S.allDraft : (S.listFor || LIST_DEFAULT()); const cur = src[k];
  const row = (v, sub = '') => `<button type="button" class="pick__row" role="radio" aria-checked="${v === cur}" data-act="crit-pick" data-id="${v}" data-name="${v.toLowerCase()}"><span class="pick__txt"><b>${v}</b>${sub ? `<span>${sub}</span>` : ''}</span><span class="pick__radio" aria-hidden="true"></span></button>`;
  let body;
  if (k === 'state') { const gst = S.singleGst ? ['Gujarat'] : Object.keys(STATES);
    body = `<label class="csearch">${icon('magnifer', 20)}<input type="search" placeholder="Search states and UTs" aria-label="Search states and UTs" autocomplete="off"></label>
    <div class="pick pick--tall" role="radiogroup" aria-label="${c.q}">
      <p class="pick__grp" data-grp>Your GST registrations</p>${gst.map((n) => row(n, `GSTIN ${STATES[n].gstin}`)).join('')}
      <p class="pick__grp" data-grp>All states and UTs</p>${IN_STATES.filter((n) => !gst.includes(n)).map((n) => row(n)).join('')}
      <p class="lrows__empty" data-none hidden>No state or UT by that name.</p></div>`; }
  else body = `<div class="pick" role="radiogroup" aria-label="${c.q}">${c.opts.map(([v, sub]) => row(v, sub)).join('')}</div>`;
  return `<div class="sheet__grab"></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">${c.q}</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': S.critFor === 'list' ? 'close-sheet' : 'crit-back' } })}</div>${body}`; };
app.addEventListener('input', (e) => { // state search filters rows in place, so typing never loses focus
  if (!e.target.closest('.csearch') || e.target.matches('[data-ben-q], [data-est-q]')) return; const q = e.target.value.trim().toLowerCase(); const list = app.querySelector('.pick--tall'); let n = 0;
  list.querySelectorAll('.pick__row').forEach((r) => { const on = !q || r.dataset.name.includes(q); r.hidden = !on; n += on; });
  list.querySelectorAll('[data-grp]').forEach((g) => { g.hidden = !!q; }); list.querySelector('[data-none]').hidden = n > 0; });

/* Unit location: the states where the business has a GST registration (Shreya, 11 Dec). Only for 2+ GSTINs;
   with one, the state is plain text and no sheet opens. Selection-sheet rules: the
   question is the title, hairline rows, no icon tiles; it scrolls past ~8 units. Picking one re-matches the schemes. */
SHEETS.subState = () => { const cur = S.statePick || S.subState || 'Gujarat'; const names = Object.keys(STATES);
  return `<div class="sheet__grab"></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">Which unit should we match schemes to?</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <p class="lsec__lbl">${names.length} GST registrations</p>
  <div class="pick" role="radiogroup" aria-label="GST-registered units">${names.map((n) => `<button type="button" class="pick__row" role="radio" aria-checked="${n === cur}" data-act="state-pick" data-id="${n}"><span class="pick__txt"><b>${n}${STATES[n].primary ? '<span class="tag">Primary</span>' : ''}</b><span>GSTIN ${STATES[n].gstin}</span></span><span class="pick__radio" aria-hidden="true"></span></button>`).join('')}</div>
  ${btn(cur === (S.subState || 'Gujarat') ? 'Done' : `Show schemes for ${cur}`, 'state-apply')}`; };

/* ---------------- Finance Hub home (11 Dec) ----------------
   Hand-off Figma P4g3c7eKfuXTdtQRCUhghp 46:1676 (new VD), with the interactions of the old Finance Hub prototype
   (opl-finance-hub-prototype, js/screens/home.js): a swipeable hero (Loans, Subsidies) with dots, the figure counting
   up per slide, the offer cards behind the CTA cycling, a one-time entrance, the AI Mitra nudge, and rails you can drag.
   It's the root: Explore loans → Loans overview, Explore subsidies → Subsidies home. Its footer is the platform's. */
const HOME_QUICK = [['round-graph', 'Bureau rank', 'home-cmr'], ['banknote', 'Track loans', 'home-track'], ['bill-list', 'Debt snapshot', 'home-debt'], ['hand-stars', 'Subsidies', 'home-subsidies']]; // Subsidies replaces View EMIs for now (Shreya, 14 Dec: it sits at the bottom of home); home-emis stays wired for when it returns
const HOME_LOANS = ['citi', 'sidbi', 'bob'];
// Hero preview cards take a light tint and a fading edge from each logo, as drawn (BoB orange, HDFC blue)
const tint = (top, edge) => `--hc-top:${top};--hc-edge:${edge}`;
const HCARD_TINT = { bob: tint('#FEEEE7', '#F26522'), citi: tint('#E3EEFD', '#7FB2F6'), sidbi: tint('#E4EEF9', '#7BA7DA'), sbi: tint('#E3F0FB', '#5FA8E3'), hsbc: tint('#FDECEC', '#E58A8C'),
  textile: tint('#EDF2F6', '#9DB0C4'), lean: tint('#FFF1E5', '#F0A35E'), zed: tint('#EAF4EE', '#7FBF98') };
const homeSlides = () => [
  { key: 'loans', lbl: 'Get a loan up to', amt: Math.max(...ALL.map((i) => L[i].upto)), cta: 'Explore loans', act: 'home-loans',
    cards: ['bob', 'citi', 'sidbi', 'sbi', 'hsbc'].map((id) => `<div class="hcard" style="${HCARD_TINT[id]}">${logo(id)}<div class="hcard__txt"><b>${L[id].name}</b><span>${L[id].type}</span></div></div>`) },
  { key: 'subsidies', lbl: 'Get assistance up to', amt: subTotal(), cta: 'Explore subsidies', act: 'home-subsidies',
    cards: [SUB.schemes[1], SUB.schemes[0], SUB.schemes[2]].filter(Boolean).map((x) => `<div class="hcard" style="${HCARD_TINT[x.id] || HCARD_TINT.textile}">${schemeLogo(x, 'logo')}<div class="hcard__txt"><b>${x.name}</b><span>${x.gov}</span></div></div>`) },
];
const homeFig = (n) => (n >= 1e7 ? crore(n) : `₹${+(n / 1e5).toFixed(2)} Lakh`);
const homeLoanCard = (id, i) => `<article class="mcard" style="--i:${i}" role="button" tabindex="0" data-act="home-loan" data-id="${id}" aria-label="${L[id].name}, loan up to ${lakh(L[id].upto)} at ${L[id].rate.toFixed(2)}%">
    <div class="mcard__top">${logo(id)}${L[id].badge ? tag(L[id].badge) : ''}</div>
    <div class="mcard__name"><h3>${L[id].name}</h3><p>${L[id].type}</p></div>
    <div class="mcard__figs"><div><p class="scard__lbl">Loan up to</p><p class="scard__fig">${lakh(L[id].upto)}</p></div><div><p class="scard__lbl">Interest</p><p class="scard__fig">${L[id].rate.toFixed(2)}%<small>p.a.</small></p></div></div>
  </article>`;

SCREENS.home = () => {
  const slides = homeSlides(); const enter = !S.homeEntered; const loading = S.ui === 'loading';
  const stackOf = (k, n) => S.homeStack[k] || [...Array(n).keys()]; // order[0] is the front card
  const pos = (k, j, n) => { const o = stackOf(k, n); const r = o.indexOf(j); return r === 0 ? 'front' : r === 1 ? 'back' : 'queue'; };
  // A loop (Shreya, 12 Dec: "a carousel should always be a loop… it should feel continuous"): a copy of the last slide
  // sits before the first and a copy of the first after the last, so the track always moves forward; landing on a copy
  // jumps without animation to the real slide it shows. Copies are inert and hidden from assistive tech.
  const slideHtml = (sl, k, copy = false) => `<div class="hslide ${copy ? 'is-copy' : ''}" data-slide="${k}"${copy ? ' aria-hidden="true" inert' : ''}>
      <div class="hslide__head"><p class="hslide__lbl">${sl.lbl}</p><p class="hslide__fig"${copy ? '' : ` data-fig="${sl.amt}"`}>${loading ? sk('180px', 36) : homeFig(sl.amt)}</p></div>
      <div class="hstack" data-stack="${sl.key}">${sl.cards.map((c, j) => `<div class="hstack__item" data-pos="${pos(sl.key, j, sl.cards.length)}">${c}</div>`).join('')}</div>
      <div class="hslide__cta">${btn(sl.cta, sl.act, { block: true, iconRight: 'alt-arrow-right' })}</div>
    </div>`;
  const hero = slideHtml(slides[slides.length - 1], slides.length - 1, true) + slides.map((sl, k) => slideHtml(sl, k)).join('') + slideHtml(slides[0], 0, true);
  const main = S.ui === 'error' ? `<div class="state"><span class="state__icon state__icon--err">${icon('danger-circle', 28)}</span><h2>Couldn’t load Finance Hub</h2><p>Check your connection and try again.</p>${btn('Try again', 'home-retry', { variant: 'secondary' })}</div>` : `
      <div class="htrack" aria-roledescription="carousel" aria-label="Loans and subsidies">${hero}</div>
      <div class="hdots" role="tablist" aria-label="Choose a slide">${slides.map((sl, k) => `<button type="button" role="tab" class="hdots__dot" data-act="home-dot" data-id="${k}" aria-selected="${k === S.homeSlide}" aria-label="${sl.key}"></button>`).join('')}</div>
      <div class="quick">${HOME_QUICK.map(([ic, l, a], i) => `<button type="button" class="quick__item" style="--i:${i}" data-act="${a}"><span class="quick__tile">${icon(ic, 24)}</span><span>${l}</span></button>`).join('')}</div>
      <div class="section home-sec">
        <div class="sub-key__head"><h2 class="section__title">Top loan matches</h2>${ui.button({ label: `View all ${ALL.length}`, variant: 'link', iconRight: 'alt-arrow-right', className: 'btn--link-dark', attrs: { 'data-act': 'to-offers' } })}</div>
      </div>
      <div class="picks home-picks">${loading ? subCardSk() + subCardSk() : HOME_LOANS.map(homeLoanCard).join('')}</div>
      <div class="section home-sec">
        <div class="sub-key__head"><h2 class="section__title">Top scheme matches</h2>${ui.button({ label: `View all ${matchFor(LIST_DEFAULT()).all.length}`, variant: 'link', iconRight: 'alt-arrow-right', className: 'btn--link-dark', attrs: { 'data-act': 'sub-all' } })}</div>
      </div>
      <div class="picks sub-picks home-picks">${loading ? subCardSk() + subCardSk() : SUB.schemes.map((x, i) => subCard(x, i)).join('')}</div>
      <div class="section"><div class="home-help"><div class="home-help__txt"><h3>Need help?<br>We’re here for you</h3>${btn('Request a call', 'help', { size: 'sm', iconLeft: 'phone' })}</div><img class="home-help__art" src="img/home/help.webp" alt=""></div></div>
      ${trust()}`;
  return `
  <section class="screen home ${enter ? 'is-entering' : ''} ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky"><div class="grow" style="min-width:0"><h1 class="hdr__title">Finance Hub</h1></div>${hbtn('bell', 'Notifications')}${help()}<button type="button" class="hdr__avatar" data-act="home-soon" aria-label="Your profile"><img src="img/home/avatar.jpg" alt=""></button></header>
    <div class="body on-sky">${offline()}${main}<div class="spacer-nav"></div></div>
    <div class="mitra-wrap ${Date.now() < (S.homeNudgeUntil || 0) ? 'is-nudging' : ''}"><button type="button" class="mitra-nudge" data-act="mitra" tabindex="-1"><span>Ask anything about <b>loans and subsidies</b></span></button>${mitra()}</div>
    ${pnav('finance')}
  </section>`;
};

/* ---------------- Loans overview (12 Dec) ----------------
   Playground 7, "Loans overview" 137:9669, in the new VD: the safe borrowing limit and CMR on the sky, a rail of offers
   with See all, your applications once you've applied, your borrowing, help. Explore loans lands here; its footer is
   the Loans nav with Overview selected. The borrowing figures add up (the frame's didn't): 32.40 + 18.12 + 9.70 + 4.70. */
// Debt profile, as in the earlier Finance Hub design Shreya preferred (12 Dec): what is drawn, plus the credit limit not
// yet drawn as the pale fourth segment. Free limit is not debt, so it stays out of "Total outstanding" and its share.
const lakhL = (n) => `₹${(n / 1e5).toFixed(2)} Lakh`; // Lakh in full (Shreya, 20 Dec: L and Cr only where a whole word has no room; it fits everywhere on My loans)
/* My loans portfolio (Shreya, 14 Dec): one set of figures behind every loan screen, so the Debt profile card, the
   desktop debt tiles, the repayment trend, the Term loans card and My loans all agree (the old figures didn't:
   PLAN-desktop #6). The loans as in OPL Reviews 1296:35640, re-dated to the prototype's today (12 Dec 2026).
   Confidential (Shreya, 14 Dec: "we'll not have application number and loan account number. Only the information that
   this loan exists through their statements (we're not allowed to reveal in any way"): no account or application
   number anywhere, loans told apart by type only, and no copy names where the figures come from. */
// LOANS, TODAY_D and dueOn live in js/books.js: Dashboard's My loans row reads the same list
const ord = (n) => `${n}${[, 'st', 'nd', 'rd'][(n % 100 >> 3 ^ 1 && n % 10) || 0] || 'th'}`;
// Monthly repayments, Apr 2026 to Mar 2027: EMIs plus cash-credit interest. The term loan's EMIs started in March, the
// working capital loan's in October; December is this month, later months are scheduled.
const CC_INT = [10200, 11400, 12900, 12100, 13600, 14200, 13800, 14500, 13950, 13950, 13950, 13950];
const TREND = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'].map((m, i) => [m, i < 9 ? 26 : 27, 65171 + (i >= 6 ? 49843 : 0) + CC_INT[i]]);
const PORT = (() => {
  const owed = LOANS.reduce((a, l) => a + l.owed, 0); const free = LOANS.reduce((a, l) => a + (l.limit ? l.limit - l.owed : 0), 0);
  const emis = LOANS.filter((l) => l.emi); const emi = emis.reduce((a, l) => a + l.emi, 0);
  return {
    LOANS, owed, free, emi, emis, dueOn, ord, lakhL, todayIdx: 8, trend: TREND,
    // Overview's shapes (desktop.js DEBT, TERM, TREND), kept so its cards read straight from here
    debt: [[String(LOANS.length), 'Active loans', 'debt-sanctioned'], [lakhL(owed), 'Total outstanding', 'debt-utilised'], [lakhL(free), 'Free to draw', 'debt-available']],
    term: [...emis].sort((a, b) => (a.day < TODAY_D) - (b.day < TODAY_D) || a.day - b.day).map((l) => ({ day: l.day, mon: l.day < TODAY_D ? 'Jan' : 'Dec', name: l.name, amt: inr(l.emi), per: '/mo', today: l.day === TODAY_D })),
  };
})();
// Debt profile: each loan, plus the limit not yet drawn as the pale last segment. Free limit is not debt, so it stays
// out of "Total outstanding" and its share. [name, count, amount, colour]
const BORROW = [...LOANS.map((l) => [l.name, 1, l.owed, l.c]), ['Free to draw', 0, PORT.free, 'soft']];
const FREE = BORROW.length - 1;
const LOAN_ICON = { tl: 'banknote-2', wc: 'wallet-money', cc: 'hand-money', card: 'card' };
PORT.icon = LOAN_ICON;
// A date corrected in Check your EMI dates is the date from then on (My loans shows it; reminders go by it).
PORT.dayOf = (l) => (S.emi && S.emi.day[l.id]) || l.day;
PORT.untilDue = (l) => { const d = PORT.dayOf(l); return d >= TODAY_D ? d - TODAY_D : d + 31 - TODAY_D; };
PORT.next = () => [...PORT.emis].sort((a, b) => PORT.untilDue(a) - PORT.untilDue(b))[0];

/* ---------------- Debt profile v3 (Shreya, 15 Dec) ----------------
   One story for desktop and mobile, in the order the owner asks it: where do I stand (total outstanding, monthly EMI,
   overdue, available credit; the split as one line, no chart), how do lenders see me (BMR, active accounts, on-time
   payments, new enquiries), what needs me, where my EMIs go, what I can still draw, when it ends. Loans come from the
   owner's bank statements (saying so is fine, 15 Dec); lender names and account numbers stay hidden, so loans are
   numbered by type until the owner names them, and every loan can be corrected for what happens offline (paid part
   early, closed, a new EMI). Proposed for approval: the on-time count, the enquiries and the unplaced ₹36,800. */
const LOAN_NAME = { tl: 'Term loan', wc: 'Working capital loan', cc: 'Cash credit', card: 'Credit card' }; // the masked account number tells same-type loans apart (16 Dec), so no "1"
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const monAt = (i) => { const d = new Date(2026, 2 + i, 1); return [MON3[d.getMonth()], d.getFullYear()]; }; // month 0 = Mar 2026
const TODAY_IDX = 9; // Dec 2026
PORT.emis.forEach((l) => { l.startIdx = TODAY_IDX - l.paid + (l.day >= TODAY_D ? 0 : 1); l.endIdx = l.startIdx + l.of - 1; });
PORT.name = (l) => S.loanNames?.[l.id] || LOAN_NAME[l.id];
PORT.state = (l) => S.loanState?.[l.id] || 'run';
PORT.emiOf = (l) => S.loanEmi?.[l.id] || l.emi;
PORT.lastEmi = (l) => monAt(l.endIdx).join(' ');
PORT.emiNow = () => PORT.emis.filter((l) => PORT.state(l) !== 'closed').reduce((a, l) => a + PORT.emiOf(l), 0); // follows the owner's edits
PORT.termOwed = PORT.emis.reduce((a, l) => a + l.owed, 0);
PORT.lineOwed = PORT.LOANS.filter((l) => l.limit).reduce((a, l) => a + l.owed, 0);
PORT.split = () => `<span>${lakhL(PORT.termOwed)} in ${PORT.emis.length} loans with EMIs</span><span class="dp-dot" aria-hidden="true"> · </span><span>${lakhL(PORT.lineOwed)} on ${PORT.LOANS.length - PORT.emis.length} credit lines</span>`;
const HEALTH = { onTime: PORT.emis.reduce((a, l) => a + l.paid, 0), enquiries: 2, report: '25 Sep 2026' };
const UNPLACED = { amt: 36800, on: '3 Dec' };
const ccUse = () => { const c = PORT.LOANS.find((l) => l.id === 'cc'); return Math.round((c.owed / c.limit) * 100); };

/* ---------------- OPL's planned functionality (Nehal's internal build, EOD sync 15 Dec) ----------------
   Loan details come from the bureau report; bureaus don't share lender names, so a loan shows by type until the owner
   adds its lender. The bank-statement analyser suggests the lender, amount, due day and account where it found a match
   ("Matched from your bank statement"); the owner confirms, and the loan is tracked: repayments confirmed, reminders 3
   days before each due date. The report refreshes once a calendar month, a soft pull with consent. The bureau rank is
   a quiet mention (OPL: "subtle, not highlighted"; BMR stays the hero). Shreya, 15 Dec: the statement match and masked
   account numbers may be shown, as Nehal has them; Lender replaces Name; Status (part-paid, closed) is hidden until OPL
   decides, since the bureau only reflects it the month after. */
const BUREAU = { rank: 2, age: '9 months old', asOn: '25 Mar 2026', dpdOld: 'Feb 2026', fresh: '12 Dec 2026', dpdNew: 'Nov 2026', next: '1 Jan 2027' };
const ACCTS = ['SBI ••4521', 'HDFC ••0098', 'Other account or cash'];
const LENDERS = ['State Bank of India', 'HDFC Bank', 'SIDBI', 'Bank of Baroda', 'HSBC'];
// The lender list behind the smart dropdown (Shreya, 16 Dec: "A user can type, but if it matches a lender from database, they
// can select that directly with logo"). [name, kind, logo file, short names people type]. Banks without a logo file show initials.
// OPL's shareholder lenders only (Shreya, 20 Dec: "We can only use banks from that list"); MUDRA and BOB Capital Markets
// don't lend to a business directly, so they stay out. Logos for Indian Bank, NABARD and SBI Card come from Shreya.
const LENDER_DB = [['State Bank of India', 'Public sector bank', 'sbi.png', 'sbi'], ['HDFC Bank', 'Private bank', 'hdfc.svg', ''],
  ['SIDBI', 'Development bank', 'sidbi.png', 'small industries'], ['Bank of Baroda', 'Public sector bank', 'bob.png', 'bob'],
  ['Punjab National Bank', 'Public sector bank', 'pnb.png', 'pnb'], ['Indian Bank', 'Public sector bank', '', ''], ['HSBC', 'Private bank', 'hsbc.png', 'hongkong'],
  ['NABARD', 'Development bank', '', 'national bank for agriculture'], ['SBI Card', 'Credit card company', '', 'sbi card']];
const ACCT_BANK = { SBI: 'State Bank of India', HDFC: 'HDFC Bank' }; // Paid from: the bank behind each account, for its logo (Shreya, 16 Dec: "Here also have lender logo")
const acctMark = (a) => { const bank = ACCT_BANK[a.split(' ')[0]]; return bank ? lenderMark(bank) : `<span class="dp-acct__cash">${icon('wallet-money', 16)}</span>`; };
const lenderOf = (name) => LENDER_DB.find(([n]) => n.toLowerCase() === String(name || '').trim().toLowerCase());
const lenderMark = (name, size = 'sm') => { const x = lenderOf(name); if (!x) return '';
  return x[2] ? `<img class="logo logo--${size}" src="img/${x[2]}" alt="">` : ui.avatar({ name: x[0], size, accent: 'auto' }); };
const KINDS = ['EMI', 'Interest only', 'Varies'];
const HIST_M = ['Aug', 'Sep', 'Oct', 'Nov'];
const TRACK = { // per loan: what the bureau gives, and what the statement analyser matched
  tl: { acct: '3318', sanc: 40e5, matures: 'Feb 2033', guess: 'SIDBI', kind: 'EMI', amt: 65171, due: 12, from: 'SBI ••4521', hist: ['found', 'found', 'found', 'found'] },
  wc: { acct: '5524', sanc: 15e5, matures: 'Sep 2029', guess: '', kind: 'EMI', amt: 49843, due: 0, from: '', hist: ['found', 'found', 'part', 'check'] },
  cc: { acct: '7710', matures: '10 Jan 2027', soon: true, guess: 'State Bank of India', kind: 'Interest only', amt: 13950, due: 1, from: 'SBI ••4521', hist: ['found', 'found', 'found', 'found'] },
  card: { acct: '9042', matures: 'Aug 2029', guess: 'HDFC Bank', kind: 'Varies', amt: 0, due: 20, from: 'HDFC ••0098', hist: ['found', 'found', 'found', 'found'] },
};
const lineUse = () => { const ls = PORT.LOANS.filter((l) => l.limit); return Math.round((ls.reduce((a, l) => a + l.owed, 0) / ls.reduce((a, l) => a + l.limit, 0)) * 100); }; // both credit lines, not the cash credit alone
const trk = (l) => S.track?.[l.id];
const untracked = () => PORT.LOANS.filter((l) => !trk(l));
PORT.emiOf = (l) => trk(l)?.amt || S.loanEmi?.[l.id] || l.emi;
PORT.dayOf = (l) => trk(l)?.due || (S.emi && S.emi.day[l.id]) || l.day;
const histOf = (l) => (trk(l) ? TRACK[l.id].hist.map((x) => (x === 'found' ? 'paid' : x)) : TRACK[l.id].hist); // tracking confirms what was found; it does not rewrite a part-paid or unclear month
const histStates = () => [...new Set(PORT.LOANS.flatMap(histOf))];
const histSay = (l) => { const h = histOf(l); if (h.every((x) => x === 'paid')) return 'Paid 4 of 4'; if (h.every((x) => x === 'found')) return '4 found, to confirm';
  return h.map((x, i) => (x === 'part' ? `${HIST_M[i]} in parts` : x === 'check' ? `${HIST_M[i]} unclear` : '')).filter(Boolean).join(' · '); };
const histDots = (l) => `<span class="dp-hist" role="img" aria-label="${HIST_M[0]} to ${HIST_M[3]}: ${histSay(l)}">${histOf(l).map((x) => `<i class="dp-hist__d dp-hist__d--${x}"></i>`).join('')}</span>`;
const trkOk = (d) => !!d.lender.trim() && (d.kind === 'Varies' || d.amt > 0) && d.due >= 1 && d.due <= 31 && !!d.from;
const trkDraft = (l) => { const t = trk(l); const T = TRACK[l.id]; return t ? { id: l.id, ...t } : { id: l.id, lender: T.guess, kind: T.kind, amt: T.amt, due: T.guess ? T.due : 0, from: T.guess ? T.from : '' }; }; // where the statement matched, the form opens filled: the owner confirms or corrects
const trkMissing = (d) => [!d.lender.trim() && 'the lender', d.kind !== 'Varies' && !(d.amt > 0) && 'the amount', !(d.due >= 1 && d.due <= 31) && 'the due day', !d.from && 'the account it’s paid from'].filter(Boolean);
const trkHint = (d) => { const m = trkMissing(d); return m.length ? `Add ${m.length > 1 ? `${m.slice(0, -1).join(', ')} and ${m[m.length - 1]}` : m[0]} to save.` : 'We’ll remind you 3 days before each due date.'; };
const trkMatched = (d) => { const T = TRACK[d.id]; return !!T.guess && d.lender === T.guess && d.amt === T.amt && d.due === T.due && d.from === T.from; };
// The split of what's owed, by loan type, as one slim bar (OPL: "bifurcation"); no chart
const dpSplit = () => { const parts = PORT.LOANS.map((l) => [LOAN_NAME[l.id].replace(/ 1$/, ''), Math.round((l.owed / PORT.owed) * 100), l.id]);
  return `<div class="dp-split"><div class="dp-split__bar" role="img" aria-label="Outstanding by loan type: ${parts.map(([n, v]) => `${n} ${v}%`).join(', ')}">${parts.map(([, v, id]) => `<i class="dp-sw--${id}" style="flex:${Math.max(v, 2)}"></i>`).join('')}</div>
    <ul class="dp-split__key">${parts.map(([n, v, id]) => `<li><i class="dp-sw dp-sw--${id}"></i>${n} <b>${v}%</b></li>`).join('')}</ul></div>`; };
// Where the figures come from, how old they are, and the one refresh a month
const dpSource = () => { const f = S.bureauFresh; // the report's age in words; while it is stale, Refresh is the page's one primary action
  return `<div class="dp-src"><div class="dp-src__t"><p>${f ? `Bureau report updated ${BUREAU.fresh}` : `Bureau report from ${BUREAU.asOn}`}</p><p>${f ? `Next refresh from ${BUREAU.next}` : BUREAU.age} · Bureau rank ${BUREAU.rank} of 10</p></div>
    ${ui.button({ label: f ? 'Refreshed this month' : 'Refresh', variant: f ? 'secondary' : 'primary', size: 'sm', iconLeft: 'refresh', disabled: f, attrs: { 'data-act': 'bureau-open' } })}</div>`; };
// Nehal's page as the base (Shreya, 15 Dec: "His page plus our extras"; "use Nehal's table for EMI and Credit Lines but
// better"). The hero's quiet line, the tracking count, the tracking note with the one Review action, and his table,
// once for loans with EMIs and once for credit lines, each with the columns that fit it.
const dpSub = () => `Across ${PORT.LOANS.length} active loans`; // the bureau rank sits on the source line: under the figure, beside a BMR of 2, it read as the same number
const dpTrackHead = () => ''; // the count is said once, in the note (self-review, 16 Dec: it was said three times in 60px)
const dpTrackNote = () => { const u = untracked().length;
  return u ? `<div class="dp-trkn"><p><b>${u} ${u > 1 ? 'loans need' : 'loan needs'} a lender.</b> Add ${u > 1 ? 'them' : 'it'} to confirm repayments and get due-date reminders.</p>${ui.button({ label: 'Review', variant: 'primary', size: 'sm', attrs: { 'data-act': 'rv-open' } })}</div>`
    : `<div class="dp-trkn dp-trkn--ok"><p><b>All loans tracked.</b> Reminders go out 3 days before each due date.</p></div>`; };
const dpHistKey = () => `<ul class="dp-key" aria-label="Payment marks">${[['paid', 'Paid'], ['found', 'Found, to confirm'], ['part', 'Paid in parts'], ['check', 'Unclear']].filter(([k]) => histStates().includes(k)).map(([k, t]) => `<li><i class="dp-hist__d dp-hist__d--${k}"></i>${t}</li>`).join('')}</ul>`;
const dpWho = (l) => { const t = trk(l);
  return `<span class="dp-tbl__who">${t ? `${t.lender}<button type="button" class="dp-tbl__edit" data-act="loan-edit" data-id="${l.id}" aria-label="Edit ${LOAN_NAME[l.id]}">Edit</button>` : `<button type="button" class="dp-tbl__edit" data-act="loan-edit" data-id="${l.id}" aria-label="Add lender for ${LOAN_NAME[l.id]}">Add lender</button>`}</span>`; };
const dpDue = (l) => { const t = trk(l); const T = TRACK[l.id]; const what = l.emi ? '' : T.kind === 'Varies' ? 'bill' : 'interest';
  return t ? [ord(t.due), t.from] : T.guess ? [`${ord(T.due)}${what ? `, ${what}` : ''}`, 'from statement'] : ['Not known', 'Add lender to set']; };
// The table (self-review, 16 Dec): Due has its own column, money is right-aligned, days past due is said once under it
// while it is nothing, and the whole row opens the loan
const dpTable = (kind) => { const emi = kind === 'emis'; const rows = emi ? PORT.emis : PORT.LOANS.filter((l) => l.limit);
  const cell = (b, sm = '', cls = '') => `<td${cls ? ` class="${cls}"` : ''}><b>${b}</b>${sm ? `<small>${sm}</small>` : ''}</td>`;
  return `<table class="dp-tbl" aria-label="${emi ? 'Loans with EMIs' : 'Credit lines'}">
    <thead><tr><th scope="col">${emi ? 'Loan' : 'Credit line'}</th><th scope="col" class="is-num">${emi ? 'Outstanding' : 'Used'}</th><th scope="col" class="is-num">${emi ? 'EMI' : 'Available'}</th><th scope="col">Due each month</th><th scope="col">${HIST_M[0]} to ${HIST_M[3]}</th><th scope="col">${emi ? 'Matures' : 'Renew by'}</th></tr></thead>
    <tbody>${rows.map((l) => { const T = TRACK[l.id]; const [due, dueSub] = dpDue(l);
      return `<tr data-act="loan-edit" data-id="${l.id}"><th scope="row"><span class="dp-tbl__name">${LOAN_NAME[l.id]}<span class="dp-acctno">••${T.acct}</span></span>${dpWho(l)}</th>
        ${emi ? cell(lakhL(l.owed), `of ${lakhL(T.sanc)}`, 'is-num') : cell(lakhL(l.owed), `${Math.round((l.owed / l.limit) * 100)}% of limit`, 'is-num')}
        ${emi ? cell(inr(PORT.emiOf(l)), '', 'is-num') : cell(lakhL(l.limit - l.owed), '', 'is-num')}
        ${cell(due, dueSub)}
        <td><span class="dp-tbl__hist">${histDots(l)}<small>${histSay(l)}</small></span></td>
        <td><b>${T.matures}</b>${T.soon ? tag(['Renew soon', 'warning']) : ''}</td></tr>`; }).join('')}</tbody></table>`; };
const dpPastDue = () => `<p class="dp-dpd">${icon('check-circle', 16)}<span>No payment is past due, as your lenders reported in ${S.bureauFresh ? BUREAU.dpdNew : BUREAU.dpdOld}.</span></p>`;
const dpBureauNote = () => `<div class="note dp-bnote">${itile('info-circle', 'neutral')}<span>Loan details come from your bureau report, as your lenders report them. Bureaus don’t share lender names, so loans show by type until you add the lender. The report updates once a month, so you can refresh it once every calendar month.</span></div>`;
SHEETS.bureau = () => { const b = S.bureau || { step: 'idle', consent: false };
  if (b.step === 'busy') return `<div class="sheet__grab"></div><div class="dp-wait" role="status"><div class="dp-wait__bar" aria-hidden="true"><i></i></div><p>Fetching your bureau report</p></div>`;
  if (b.step === 'done') return `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">Updated today</h2><p>Data as on ${BUREAU.fresh}. No enquiry added. Next refresh from ${BUREAU.next}.</p></div>
    <div class="sheet__actions">${ui.button({ label: 'Done', variant: 'primary', size: 'lg', block: true, attrs: { 'data-act': 'close-sheet' } })}</div>`;
  return `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">Refresh bureau report</h2><p>You can refresh once every calendar month.</p></div>
    <div class="note">${itile('shield-check', 'ok')}<span><b>Soft pull.</b> Your bureau rank doesn’t change, no enquiry is added and lenders can’t see it.</span></div>
    <div class="sheet__consent">${ui.check({ label: 'I allow MSME47 to fetch my business’s bureau report.', checked: b.consent, attrs: { 'data-act': 'bureau-consent' } })}</div>
    <div class="sheet__actions">${ui.button({ label: 'Refresh now', variant: 'primary', size: 'lg', block: true, disabled: !b.consent, attrs: { 'data-act': 'bureau-go' } })}${ui.button({ label: 'Cancel', variant: 'ghost', size: 'md', attrs: { 'data-act': 'close-sheet' } })}</div>`; };

// BMR as the mobile handoff draws it (OPL Hand-Offs 46:339, badge 46:620); replaces the CMR here (15 Dec)
const bmrBadge = (word = 'Excellent', size = '', state = '') => `<div class="bmr ${size ? `bmr--${size}` : ''} ${state}" role="img" aria-label="BMR 1, ${word.toLowerCase()}"><span class="bmr__badge"><span class="bmr__crop bmr__crop--mono"><img src="img/bmr/hex.webp" alt=""></span><span class="bmr__crop bmr__crop--col"><img src="img/bmr/hex.webp" alt=""></span><span class="bmr__shine"></span><img class="bmr__n" src="img/bmr/1.svg" alt=""><span class="bmr__w">BMR</span></span><span class="bmr__pill">${word}</span></div>`;
// Refs (Shreya, 15 Dec: CRED money): the figure is the hero, centred, with three plain stats under a dashed rule
// (CRED's Invested · Total returns · XIRR), and the analysis as three small gauge tiles with one coloured verdict
// each (CRED's "Analyse your wealth"). The arcs fill once on first view.
const GAUGES = () => [
  ['check-circle', 'On-time payments', 'Good', 'ok', 11 / 12, '11 of 12 on time'], // one of the last twelve is unclear (Working capital loan 1, Nov): the page can't say 100% beside it
  ['card', 'Credit use', 'Moderate', 'mid', lineUse() / 100, `${lineUse()}% used`],
  ['magnifer', 'New enquiries', 'Low', 'ok', 0.2, `${HEALTH.enquiries} in 90 days`],
];
// Mobile (Shreya, 15 Dec: "BMR placement is looking off. Can you make it slightly smaller, make it a 1st card in the
// insights"): the badge is the rail's first card, at the gauges' size, not a hero of its own above them.
const dpBmrCard = () => `<button type="button" class="dp-gauge dp-gauge--bmr" data-act="bmr-open" aria-label="Your BMR is 1, excellent. Score breakdown">
  <span class="dp-gauge__badge" aria-hidden="true">${bmrBadge('Excellent', '', S.bmrSeen ? '' : 'is-pending')}</span>
  <span class="dp-gauge__txt"><span class="dp-gauge__t">Your BMR</span><span class="dp-gauge__v">Excellent</span><span class="dp-gauge__s">1 on a scale of 1 to 10</span></span>
  <span class="dp-gauge__go"><span>View</span>${icon('alt-arrow-right', 14)}</span></button>`;
const dpGauges = (withBmr = false) => `<div class="dp-gauges ${S.gaugesSeen ? 'is-in' : 'is-pending'}">${withBmr ? dpBmrCard() : ''}${GAUGES().map(([ic, t, v, tone, f, sub]) => `<button type="button" class="dp-gauge dp-gauge--${tone}" data-act="bmr-open" aria-label="${t}: ${v}, ${sub}. Score breakdown">
  <span class="dp-gauge__arc" aria-hidden="true"><svg viewBox="0 0 88 48" width="88" height="48"><path class="dp-gauge__track" d="M6 44 A38 38 0 0 1 82 44" pathLength="100"/><path class="dp-gauge__fill dp-tone--${tone}" d="M6 44 A38 38 0 0 1 82 44" pathLength="100" style="--f:${Math.round(f * 100)}"/></svg><span class="dp-gauge__i">${icon(ic, 18)}</span></span>
  <span class="dp-gauge__txt"><span class="dp-gauge__t">${t}</span><span class="dp-gauge__v dp-tone--${tone}">${v}</span><span class="dp-gauge__s">${sub}</span></span>
  <span class="dp-gauge__go"><span>View</span>${icon('alt-arrow-right', 14)}</span></button>`).join('')}</div>`;
/* ---- Built from the dashboard's own elements (Shreya, 15 Dec; Playground 7 · 529:5497) ----
   "To-dos by AI Mitra" is the pattern for Needs action (mobile: a deck, one card at a time; desktop: three compact
   cards). The glance cards left with Shreya's Figma edit of 15 Dec (547:1237): two plain figures replaced them.
   Desktop and mobile are separate experiences, not one reflowed layout. */
const oweLakh = () => `₹${(PORT.owed / 1e5).toFixed(2)} Lakh`;
// The hero figure rolls into place digit by digit, once per visit (reduced motion: it just reads)
const rollFig = (txt) => (S.oweCounted || reduced ? txt : `<span class="sr-only">${txt}</span><span class="dp-rollfig" aria-hidden="true">${[...txt].map((ch, i) => (/\d/.test(ch)
  ? `<span class="dp-roll" style="--d:${ch};--i:${i}"><span>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</span></span>` : `<span>${ch === ' ' ? '&nbsp;' : ch}</span>`)).join('')}</span>`);
// Needs your input. order: "Later" sends the top card to the back (S.needRot), a done card leaves.
const needList = () => { const n = NEEDS(); const r = (S.needRot || 0) % Math.max(1, n.length); return [...n.slice(r), ...n.slice(0, r)]; };
const needCard = ([ic, t, sub, b, act, id], later, variant = 'primary') => `<span class="dp-need__i">${icon(ic, 20)}</span><span class="dp-need__t"><b>${t}</b><small>${sub}</small></span>
  <span class="dp-need__acts">${ui.button({ label: b, variant, size: 'sm', attrs: { 'data-act': act, 'data-id': id } })}${later ? ui.button({ label: 'Later', variant: 'ghost', size: 'sm', attrs: { 'data-act': 'need-later' } }) : ''}</span>`;
const dpDeck = () => { const n = needList(); return `<div class="dp-deck" data-n="${Math.min(3, n.length)}">${n.map((x, i) => `<div class="dp-need dp-deck__c" data-pos="${Math.min(i, 3)}" ${i ? 'inert' : ''}>${needCard(x, n.length > 1)}</div>`).join('')}</div>`; };
// First view: the outstanding figure counts up and the badge reveals, once per visit
function dpDelight(root) {
  const r = root || app;
  if (!S.oweCounted && r.querySelector('.dp-rollfig')) setTimeout(() => { S.oweCounted = true; }, 1800);
  // The arcs fill the first time a gauge card is on screen. Measured directly (no IntersectionObserver): on desktop
  // the wrapper has no box of its own (display: contents), so an observer on it never fired and the arcs stayed empty.
  r.querySelectorAll('.dp-gauges.is-pending').forEach((g) => {
    const fire = () => { S.gaugesSeen = true; g.classList.replace('is-pending', 'is-in'); };
    if (reduced) { fire(); return; }
    const card = g.firstElementChild || g;
    const inView = () => { const b = card.getBoundingClientRect(); return b.height > 0 && b.top < innerHeight * 0.92 && b.bottom > 0; };
    if (inView()) { setTimeout(fire, 200); return; }
    const onScroll = () => { if (!g.isConnected) { removeEventListener('scroll', onScroll, true); return; } if (inView()) { removeEventListener('scroll', onScroll, true); fire(); } };
    addEventListener('scroll', onScroll, true);
  });
  r.querySelectorAll('.bmr.is-pending').forEach((b) => {
    if (reduced) { b.classList.remove('is-pending'); S.bmrSeen = true; return; }
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); S.bmrSeen = true; b.classList.replace('is-pending', 'is-reveal'); }, { threshold: 0.6 });
    io.observe(b);
  });
}
SHEETS.bmrInfo = () => `<div class="sheet__grab"></div>
  <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">Score breakdown</h2><p>Your Bharat MSME Rank is 1. The closer to 1, the better.</p></div>
  ${dpFactors()}
  <p class="dp-src">${BMR_SRC}</p>
  ${mitraAsk('How can I improve my BMR?')}`;

// How lenders see me: three terse rows beside or under the BMR (refs: One "factors", Credit Karma, Xero/HoneyBook tiles)
const dpFactors = () => `<ul class="dp-factors">
  <li><span>On-time payments</span><b>100%</b></li>
  <li><span>New enquiries (90 days)</span><b>${HEALTH.enquiries}</b></li>
  <li><span>Active accounts</span><b>${PORT.LOANS.length}</b></li></ul>`;
const BMR_SRC = `On-time payments from your bank statements. Enquiries from your CIBIL report, ${HEALTH.report}.`;
// What needs me: each item leaves once it's done; the first visit explains the data and that it's editable
const NEEDS = () => [
  untracked().length && ['pen-2', 'Review your EMIs', `${untracked().length} of ${PORT.LOANS.length} loans not tracked yet. Add lender details to confirm repayments and get reminders`, 'Review', 'rv-open', ''],
  !S.unplacedDone && ['question-circle', 'Is this a loan EMI?', `${inr(UNPLACED.amt)} on ${UNPLACED.on}, no loan reference`, 'Review', 'unplaced-open', ''],
  !S.emi && ['bell', 'Check your EMI dates', 'Get a reminder before each one', 'Check dates', 'emi-open', ''],
].filter(Boolean);
const dpNeeds = () => `<div class="dp-needs">${untracked().length ? '<p class="dp-needs__lead">From your bureau report. Bureaus don’t share lender names, so loans show by type until you add the lender.</p>' : ''}
  <ul>${NEEDS().map(([ic, t, s, b, act, id]) => `<li><span class="dp-needs__i">${icon(ic, 18)}</span><span class="dp-needs__t"><b>${t}</b><small>${s}</small></span>${ui.button({ label: b, variant: 'secondary', size: 'sm', attrs: { 'data-act': act, 'data-id': id } })}</li>`).join('')}</ul></div>`;

// One loan: name (editable), what's due, paid vs left; a credit line: used vs limit, what's available
// One row per loan (Shreya, 15 Dec: "too busy" → option A): when it's due, which loan, how much. The date tile leads
// (amber when due today), one quiet line under the name, the figure at the right. The row opens the loan, where what's
// left, the end date and the edits live, so the bar, the status tag, "ends", "left" and the pencil leave the row.
const dpLoan = (l) => {
  const nm = PORT.name(l); const st = PORT.state(l); const closed = st === 'closed'; const t = trk(l); const T = TRACK[l.id];
  const bell = !closed && S.emi && S.emi.on.has(l.id) ? icon('bell', 14) : '';
  let tile; let sub; let amt; let unit; let say = '';
  if (l.emi) { const known = !!(t || T.guess); const day = PORT.dayOf(l); const today = known && day === TODAY_D; const mon = day >= TODAY_D ? 'Dec' : 'Jan';
    // the date leads only where the due day is known: confirmed by the owner, or matched from the statement
    tile = closed ? `<span class="dp-tile">${icon('check-circle', 20)}</span>` : known ? `<span class="dp-tile dp-tile--date ${today ? 'is-due' : ''}"><b>${day}</b><span>${mon}</span></span>` : `<span class="dp-tile">${icon(LOAN_ICON[l.id], 20)}</span>`;
    sub = closed ? 'Closed' : `${lakhL(l.owed)} left · ${l.paid} of ${l.of} paid`;
    amt = inr(PORT.emiOf(l)); unit = 'EMI'; say = closed || !known ? '' : today ? ', due today' : `, due ${day} ${mon}`; }
  else { tile = `<span class="dp-tile">${icon(LOAN_ICON[l.id], 20)}</span>`;
    const used = Math.round((l.owed / l.limit) * 100); sub = closed ? 'Closed' : `${used}% of ${lakhL(l.limit)} used`;
    amt = lakhL(l.limit - l.owed); unit = 'available'; }
  const who = `<small>${sub}${bell}</small><small class="dp-row__l3">${t ? `<em class="dp-row__who">${t.lender}</em>` : ''}<span class="dp-row__ac">••${T.acct}</span>${t ? '' : '<em class="dp-row__add">Add lender</em>'}</small>`;
  return `<li><button type="button" class="dp-row ${closed ? 'is-closed' : ''}" data-act="loan-edit" data-id="${l.id}" aria-label="${nm}, account ending ${T.acct}${say}. ${t ? `${t.lender}. ` : 'Lender not added. '}${sub}. ${amt} ${unit}. Open">
    ${tile}<span class="dp-row__t"><b>${nm}</b>${who}</span>
    <span class="dp-row__amt"><b>${amt}</b><small>${unit}</small></span>${icon('alt-arrow-right', 16)}</button></li>`;
};
const dpEmis = () => `<ul class="dp-loans">${PORT.emis.map(dpLoan).join('')}</ul>`;
const dpLines = () => `<ul class="dp-loans">${PORT.LOANS.filter((l) => l.limit).map(dpLoan).join('')}</ul>`;

// When it ends: two solid steps (paid in the loan's colour, still to pay as its tint), named where they sit
const [TLN, WCN] = PORT.emis;
// When your EMIs end, at its simplest (Shreya, 15 Dec: "very heavy. simple simpleee please", after "looks heavy" and
// "They didn't understand it's two loans firstly"). One row per loan: its name, how many EMIs are left, the month it
// ends, and one hairline-thin bar of how far along it is. No headline figures, no time scale, no axis, no hover.
const dpEnd = () => `<div class="dp-ends">${PORT.emis.map((l) => `<div class="dp-endrow dp-sw--${l.id}">
    <p class="dp-endrow__l"><span>${PORT.name(l)}<small>${l.of - l.paid} EMIs left</small></span><b>${PORT.lastEmi(l)}</b></p>
    <div class="dp-endrow__track" role="img" aria-label="${l.paid} of ${l.of} EMIs paid"><u style="width:${(l.paid / l.of) * 100}%"></u></div></div>`).join('')}</div>`;
function watchEmiEnd() {} // nothing to mount now; kept for the desktop mount's call
// Monthly repayment trend, back on My loans (Shreya, 15 Dec: "the repayment trend we had before… beside the EMIs end
// forecast"; on mobile the trend first, the forecast last). The Overview chart's look (desktop.css dsk-trend*), shared
// here so mobile draws it too: what went out each month, Apr 2026 to Mar 2027, with this month marked.
const TRW = 540; const TRH = 104; const TRTOP = 16;
const trPts = () => { const vals = PORT.trend.map((t) => t[2]); const lo = Math.min(...vals) * 0.8; const hi = Math.max(...vals);
  return PORT.trend.map((t, i) => [(i / (PORT.trend.length - 1)) * TRW, TRTOP + (1 - (t[2] - lo) / (hi - lo)) * (TRH - TRTOP - 12)]); };
const trSmooth = (pts) => { let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i]; const p1 = pts[i]; const p2 = pts[i + 1]; const p3 = pts[i + 2] || p2; const k = 6;
    d += ` C${p1[0] + (p2[0] - p0[0]) / k},${p1[1] + (p2[1] - p0[1]) / k} ${p2[0] - (p3[0] - p1[0]) / k},${p2[1] - (p3[1] - p1[1]) / k} ${p2[0]},${p2[1]}`; }
  return d; };
const dpTrend = () => { const T = PORT.trend; const now = T[PORT.todayIdx][2]; const line = trSmooth(trPts());
  return `<div class="dp-trend">
  <div class="dp-trend__fig"><p>${inr(now)}</p><p>This month: ${inr(PORT.emi)} EMIs + ${inr(now - PORT.emi)} interest</p></div>
  <div class="dsk-trend__chart" data-dp-trend tabindex="0" role="slider" aria-label="Monthly repayment" aria-valuemin="0" aria-valuemax="${T.length - 1}" aria-valuenow="${PORT.todayIdx}" aria-valuetext="">
    <svg class="dsk-trend__svg" viewBox="0 0 ${TRW} ${TRH}" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="dp-trend-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="dsk-trend__stop-a"/><stop offset="1" class="dsk-trend__stop-b"/></linearGradient></defs>
      <path class="dsk-trend__fill dp-trend__fill" d="${line} L${TRW},${TRH} L0,${TRH} Z"/><path class="dsk-trend__line" d="${line}"/></svg>
    <span class="dsk-trend__rule" aria-hidden="true"></span><span class="dsk-trend__pin" aria-hidden="true"></span>
    <span class="dsk-trend__tip" aria-hidden="true"><b></b><span></span></span>
    <div class="dsk-trend__months" aria-hidden="true">${T.map((t, i) => (i % 3 === 0 ? `<span style="left:${(i / (T.length - 1)) * 100}%">${t[0]} ’${t[1]}</span>` : '')).join('')}</div>
  </div></div>`; };
function mountDpTrend(root) {
  (root || app).querySelectorAll('[data-dp-trend]:not([data-on])').forEach((el) => { el.dataset.on = '1';
    const T = PORT.trend; const NOW = PORT.todayIdx; const pts = trPts(); const svg = el.querySelector('svg');
    const [rule, pin, tip] = ['.dsk-trend__rule', '.dsk-trend__pin', '.dsk-trend__tip'].map((q) => el.querySelector(q));
    const show = (i) => { const w = el.clientWidth; const sh = svg.clientHeight; const top = el.clientHeight - sh - 32;
      const x = (pts[i][0] / TRW) * w; const y = top + (pts[i][1] / TRH) * sh; const [m, yy, amt] = T[i]; const when = i === NOW ? 'This month' : i > NOW ? 'Scheduled' : 'Paid';
      rule.style.left = `${x}px`; rule.style.top = `${y}px`; pin.style.left = `${x}px`; pin.style.top = `${y}px`; pin.classList.toggle('is-future', i > NOW);
      tip.style.left = `${Math.min(Math.max(x, 64), w - 64)}px`; tip.style.top = `${y}px`;
      tip.querySelector('b').textContent = inr(amt); tip.querySelector('span').textContent = `${m} ’${yy} · ${when}`;
      el.setAttribute('aria-valuenow', i); el.setAttribute('aria-valuetext', `${m} 20${yy}, ${inr(amt)}, ${when.toLowerCase()}`); el.dataset.i = i; };
    const at = (e) => { const b = el.getBoundingClientRect(); const z = b.width / el.clientWidth || 1; return Math.round(((e.clientX - b.left) / z / el.clientWidth) * (T.length - 1)); };
    const clamp = (i) => Math.min(T.length - 1, Math.max(0, i));
    el.addEventListener('pointermove', (e) => show(clamp(at(e)))); el.addEventListener('pointerleave', () => show(NOW));
    el.addEventListener('keydown', (e) => { const i = +el.dataset.i; const to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: T.length - 1 }[e.key]; if (to == null) return; e.preventDefault(); show(clamp(to)); });
    show(NOW);
    new ResizeObserver(() => show(+el.dataset.i)).observe(el);
  });
}

// Loan details (OPL's "Add lender", EOD sync 15 Dec; Shreya: a pop-up on desktop, Lender replaces Name, Status hidden).
// The bureau's figures lead on the sky panel; then the last four months as found in the statement; then, where the
// analyser found a match, its suggestion, one tap to accept; then the owner's own fields. Saving tracks the loan.
// Review your EMIs walks the loans not yet tracked through this same pop-up, one at a time (S.rv).
SHEETS.loanEdit = () => { const d = S.edit; const l = PORT.LOANS.find((x) => x.id === d.id); const T = TRACK[l.id]; const done = !!trk(l); const rv = S.rv;
  const dpd = '0'; const dpdFoot = `<p class="dp-fig3__foot">Days past due as your lender reported in ${S.bureauFresh ? BUREAU.dpdNew : BUREAU.dpdOld}.</p>`; // the date sat beside the 0 and ran into the next column (Shreya, 16 Dec: "fix this")
  const panel = l.emi
    ? figPanel('Outstanding', lakhL(l.owed), [['Sanctioned', lakhL(T.sanc)], ['Matures', T.matures], ['Days past due', dpd]], dpdFoot)
    : figPanel('Outstanding', lakhL(l.owed), [['Limit', lakhL(l.limit)], [T.soon ? 'Renew by' : 'Valid till', T.matures], ['Days past due', dpd]], dpdFoot);
  const match = done ? '' : T.guess ? `<div class="note dp-nomatch">${itile('check-circle', 'ok')}<span>Filled from your bank statement, where we found this repayment in ${HIST_M[0]} to ${HIST_M[3]}. Change anything that isn’t right.</span></div>`
    : `<div class="note dp-nomatch">${itile('info-circle', 'neutral')}<span>Repayments for this loan vary, so we couldn’t match it. Add the details below.</span></div>`;
  const last = rv && rv.i + 1 >= rv.ids.length;
  return `<div class="sheet__grab"></div>
  <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">${LOAN_NAME[l.id]} <span class="dp-acctno">••${T.acct}</span></h2>${rv ? `<p aria-live="polite">${rv.i + 1} of ${rv.ids.length}</p>` : ''}</div>
  <div class="dp-fig3">${panel}</div>
  <p class="dp-histrow">${histDots(l)}<span>${HIST_M[0]} to ${HIST_M[3]} · ${histSay(l)}</span></p>
  ${match}
  <div class="dp-form">
    <div class="dp-f dp-cb"><label for="trk-lender">Lender</label>
      <div class="dp-cb__box ${lenderOf(d.lender) ? 'has-mark' : ''}"><span class="dp-cb__mark" aria-hidden="true">${lenderMark(d.lender)}</span><input id="trk-lender" class="dp-in" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="trk-lenders" value="${String(d.lender).replace(/"/g, '&quot;')}" placeholder="Search bank or NBFC" maxlength="40" autocomplete="off">${icon('alt-arrow-down', 16)}</div></div>
    <div class="dp-f"><span id="trk-kind-t">Repayment</span><div class="dp-seg" role="radiogroup" aria-labelledby="trk-kind-t">${KINDS.map((k) => `<button type="button" role="radio" aria-checked="${d.kind === k}" class="${d.kind === k ? 'is-on' : ''}" data-act="trk-kind" data-id="${k}">${k}</button>`).join('')}</div></div>
    <div class="dp-two-f"><div class="dp-f"><label for="trk-amt">Amount</label><input id="trk-amt" class="dp-in" inputmode="numeric" value="${d.amt ? `₹${digits(d.amt)}` : ''}" placeholder="${d.kind === 'Varies' ? 'Varies' : '₹'}" autocomplete="off"></div>
      <div class="dp-f"><span id="trk-due-l">Due day</span><button type="button" id="trk-due" class="dp-in dp-pick ${d.due ? '' : 'is-empty'}" data-act="due-open" aria-expanded="false" aria-controls="trk-days" aria-labelledby="trk-due-l trk-due-v"><span id="trk-due-v">${d.due ? ord(d.due) : 'Pick a day'}</span>${icon('calendar', 18)}</button></div></div>
    <div class="dp-f"><span id="trk-from-t">Paid from</span><div class="dp-accts" role="radiogroup" aria-labelledby="trk-from-t">${ACCTS.map((a) => `<button type="button" role="radio" aria-checked="${d.from === a}" class="dp-acct ${d.from === a ? 'is-on' : ''}" data-act="trk-from" data-id="${a}"><i aria-hidden="true"></i><span class="dp-acct__mark" aria-hidden="true">${acctMark(a)}</span><span>${a}</span></button>`).join('')}</div></div>
  </div>
  <div class="sheet__actions dp-stick">${ui.button({ label: rv ? (last ? 'Save and finish' : 'Save and next') : 'Save details', variant: 'primary', size: 'lg', block: true, disabled: !trkOk(d), attrs: { 'data-act': 'loan-save', id: 'trk-save' } })}${rv ? ui.button({ label: 'Skip this one', variant: 'ghost', size: 'md', attrs: { 'data-act': 'rv-skip' } }) : ''}</div>
  <p class="dp-foot" id="trk-hint" aria-live="polite">${trkHint(d)}</p>`; };
SHEETS.emiReview = SHEETS.loanEdit; // the review is this pop-up, loan by loan
// Field changes repaint in place, so the pop-up keeps its scroll and the caret
// The lender combobox: type to filter the list, pick a lender with its logo. Pick only (Shreya, 20 Dec: "In the picker also let's
// not risk it"): a name not on the list is never saved; with no match, the whole list shows under a note.
const cbMatch = (q) => { const k = q.trim().toLowerCase(); if (!k) return LENDER_DB;
  return LENDER_DB.filter(([n, , , al]) => n.toLowerCase().split(/\s+/).some((w) => w.startsWith(k)) || n.toLowerCase().includes(k) || (al && al.split(/\s+/).some((a) => a.startsWith(k)))); };
const cbList = (q) => { const found = cbMatch(q); const none = !!q.trim() && !found.length; const hits = none ? LENDER_DB : found; const cur = S.edit?.lender;
  const opts = hits.map(([n, kind], i) => `<li role="option" id="trk-lo-${i}" class="${n === cur ? 'is-on' : ''}" aria-selected="${n === cur}" data-act="trk-lender" data-id="${n.replace(/"/g, '&quot;')}">${lenderMark(n)}<span class="dp-cb__t"><b>${n}</b><small>${kind}</small></span>${n === cur ? icon('check-circle', 16) : ''}</li>`);
  if (none) opts.unshift(`<li class="dp-cb__none" role="presentation">No lender by that name. Pick one from our list.</li>`);
  return `<ul class="dp-cb__list" id="trk-lenders" role="listbox" aria-label="Lenders">${opts.join('')}</ul>`; };
const cbOpen = (all = false) => { const inp = app.querySelector('#trk-lender'); if (!inp) return; app.querySelector('#trk-lenders')?.remove();
  inp.closest('.dp-cb__box').insertAdjacentHTML('afterend', cbList(all && lenderOf(inp.value) ? '' : inp.value)); // on focus with a lender picked: the whole list, that one ticked
  app.querySelector('#trk-lenders .is-on')?.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-expanded', 'true'); inp.removeAttribute('aria-activedescendant'); };
const cbClose = () => { app.querySelector('#trk-lenders')?.remove(); const inp = app.querySelector('#trk-lender'); inp?.setAttribute('aria-expanded', 'false'); inp?.removeAttribute('aria-activedescendant'); };
const cbPaint = () => { const box = app.querySelector('.dp-cb__box'); if (!box || !S.edit) return; const m = lenderMark(S.edit.lender); box.classList.toggle('has-mark', !!m); box.querySelector('.dp-cb__mark').innerHTML = m; };
app.addEventListener('focusin', (e) => { if (e.target.id === 'trk-lender') cbOpen(true); });
// the floating day picker closes on a tap outside it or on Esc, as the lender list does
app.addEventListener('pointerdown', (e) => { if (app.querySelector('#trk-lenders') && !e.target.closest?.('.dp-cb')) cbClose(); });
app.addEventListener('pointerdown', (e) => { const g = app.querySelector('#trk-days'); if (g && !e.target.closest?.('#trk-days, #trk-due')) { g.remove(); app.querySelector('#trk-due')?.setAttribute('aria-expanded', 'false'); } });
app.addEventListener('keydown', (e) => { const g = app.querySelector('#trk-days'); if (g && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); g.remove(); const b = app.querySelector('#trk-due'); b?.setAttribute('aria-expanded', 'false'); b?.focus(); } }, true);
app.addEventListener('click', (e) => { if (e.target.id === 'trk-lender' && !app.querySelector('#trk-lenders')) cbOpen(true); }); // already focused (the sheet focuses its first field): a tap still opens the list
app.addEventListener('focusout', (e) => { if (e.target.id === 'trk-lender') setTimeout(() => { if (document.activeElement?.id !== 'trk-lender') { cbClose(); const inp = app.querySelector('#trk-lender'); if (inp && S.edit && !lenderOf(inp.value)) { S.edit.lender = S.edit.pick || S.edit.lender || ''; inp.value = S.edit.lender; trkPaint(); } } }, 0); }); // leaving with an unlisted name puts back the last pick
app.addEventListener('pointerdown', (e) => { if (e.target.closest?.('#trk-lenders')) e.preventDefault(); }); // keep focus in the field while picking
app.addEventListener('keydown', (e) => { if (e.target.id !== 'trk-lender') return; const list = app.querySelector('#trk-lenders');
  if (e.key === 'Escape' && list) { e.preventDefault(); e.stopPropagation(); cbClose(); return; }
  if (e.key === 'ArrowDown' && !list) { e.preventDefault(); cbOpen(true); return; }
  if (!list) return; const items = [...list.querySelectorAll('[role="option"]')]; if (!items.length) return;
  const at = items.findIndex((x) => x.classList.contains('is-active'));
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = e.key === 'ArrowDown' ? Math.min(items.length - 1, at + 1) : Math.max(0, at - 1);
    items.forEach((x) => x.classList.remove('is-active')); items[n].classList.add('is-active'); items[n].scrollIntoView({ block: 'nearest' }); e.target.setAttribute('aria-activedescendant', items[n].id); }
  if (e.key === 'Enter') { e.preventDefault(); const pick = items[at >= 0 ? at : 0]; if (pick) pick.click(); } });
// Due day as a day-of-month picker (Shreya, 16 Dec: "This can be a date selector no?"): the EMI falls on the same day every
// month, so the picker is the month's days, 1 to 31, not a calendar with months to page through. It opens under the field.
const dueDays = (cur) => `<div class="dp-days" id="trk-days" role="group" aria-label="Due day of the month">
  <p class="dp-days__t">Due on this day every month</p>
  <div class="dp-days__grid">${Array.from({ length: 31 }, (_, i) => i + 1).map((n) => `<button type="button" class="${n === cur ? 'is-on' : ''}" data-act="due-pick" data-id="${n}" aria-pressed="${n === cur}" aria-label="${ord(n)}">${n}</button>`).join('')}</div>
  <p class="dp-days__n">In shorter months, we use the month’s last day.</p></div>`;
function trkPaint() { const d = S.edit; if (!d) return; const q = (x) => app.querySelector(x);
  const set = (id, v) => { const el = q(id); if (el && document.activeElement !== el) el.value = v; };
  set('#trk-lender', d.lender); cbPaint(); set('#trk-amt', d.amt ? `₹${digits(d.amt)}` : ''); const dv = q('#trk-due-v'); if (dv) { dv.textContent = d.due ? ord(d.due) : 'Pick a day'; q('#trk-due').classList.toggle('is-empty', !d.due); }
  app.querySelectorAll('[data-act="trk-lender"]').forEach((c) => { const on = c.dataset.id === d.lender; c.classList.toggle('is-selected', on); c.setAttribute('aria-pressed', on); });
  app.querySelectorAll('[data-act="trk-kind"]').forEach((c) => { const on = c.dataset.id === d.kind; c.classList.toggle('is-on', on); c.setAttribute('aria-checked', on); });
  app.querySelectorAll('[data-act="trk-from"]').forEach((c) => { const on = c.dataset.id === d.from; c.classList.toggle('is-on', on); c.setAttribute('aria-checked', on); });
  const use = q('#trk-use'); if (use) { const m = trkMatched(d); use.disabled = m; use.querySelector('span').textContent = m ? 'Details added below' : 'Use these details'; }
  const amt = q('#trk-amt'); if (amt) amt.placeholder = d.kind === 'Varies' ? 'Varies' : '₹';
  const save = q('#trk-save'); if (save) save.disabled = !trkOk(d); const hint = q('#trk-hint'); if (hint) hint.textContent = trkHint(d); }
function rvStep() { const rv = S.rv; if (!rv) return;
  if (rv.i + 1 >= rv.ids.length) { closeSheet(() => { S.rv = null; S.edit = null; render(false); const n = untracked().length; toast(n ? `${n} ${n > 1 ? 'loans' : 'loan'} still to track` : 'All loans tracked. Reminders go out 3 days before each due date.'); }); return; }
  rv.i += 1; S.edit = trkDraft(PORT.LOANS.find((l) => l.id === rv.ids[rv.i])); S.swap = true; render(false); app.querySelector('.sheet')?.scrollTo?.(0, 0); }
SHEETS.unplaced = () => `<div class="sheet__grab"></div>
  <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">Is this a loan EMI?</h2><p>${inr(UNPLACED.amt)} went out of your bank account on ${UNPLACED.on} with no loan reference.</p></div>
  <div class="dp-ro"><p><span>Amount</span><b>${inr(UNPLACED.amt)}</b></p><p><span>Date</span><b>${UNPLACED.on} 2026</b></p><p><span>Same amount before</span><b>Sep, Oct, Nov</b></p></div>
  <div class="sheet__actions">${ui.button({ label: 'Yes, track it as a loan', variant: 'primary', size: 'lg', block: true, attrs: { 'data-act': 'unplaced-yes' } })}${ui.button({ label: 'No, it’s something else', variant: 'ghost', size: 'lg', block: true, attrs: { 'data-act': 'unplaced-no' } })}</div>`;
app.addEventListener('input', (e) => { // edit sheet fields keep their value across re-renders
  const t = e.target; if (!S.edit) return;
  if (t.id === 'trk-lender') { if (S.edit.pick === undefined) S.edit.pick = S.edit.lender; const hit = lenderOf(t.value)?.[0] || ''; if (hit) S.edit.pick = hit; S.edit.lender = hit; trkPaint(); cbOpen(); } // only a listed lender counts
  if (t.id === 'trk-amt') { const n = +t.value.replace(/\D/g, '').slice(0, 7); S.edit.amt = n; t.value = n ? `₹${digits(n)}` : ''; trkPaint(); }
  if (t.id === 'trk-due') { const n = Math.min(31, +t.value.replace(/\D/g, '').slice(0, 2)); S.edit.due = n; t.value = n || ''; trkPaint(); }
});

/* Check your EMI dates (Shreya, 14 Dec: the old "Confirm EMI dates" was "extremely bad, and also not great UX"; "10x
   that"). Referenced Copilot Money's recurring list (one tick per payment, detail aside), Quicken and Rocket Money's
   due-date reminders, Revolut's "Confirm · 1". The old one was three small forms (frequency dropdown, date field and a
   Confirm per loan, then Save dates): confirming twice and re-entering what we already had. Now it is a check, not data
   entry: every date we have is ticked, each reads as one line, only a wrong one needs a tap (Change → the day), one
   choice of how early, and one button that says what it does. Desktop opens it as the side drawer (DRAWERS). */
const REMIND = LOANS.filter((l) => l.day); // EMIs and the card's bill
const LEADS = [1, 2, 3];
function emiDraft() { const s = S.emi; return { day: { ...(s ? s.day : Object.fromEntries(REMIND.map((l) => [l.id, l.day]))) }, lead: s ? s.lead : 2, edit: null, pick: null }; }
const emiWhat = (l) => (l.emi ? inr(l.emi) : `${inr(l.owed)} bill`);
// Shreya, 14 Dec, on the inline day dropdown: "you need to do some referencing because this looks bad". Referenced
// Ubank's Bill reminders (one line per bill, "Monthly · $13.99", a switch; the subtitle says when you're reminded) and
// Apple Wallet / Acorns / Shopee (a monthly date is picked on its own step from a 1 to 31 day grid, with a sentence
// that confirms it). So: a list of payments, each a switch; tap a payment to change its date on a day-grid step.
// The reminders go on WhatsApp (said in the subtitle, so no separate switch); with none on, the button turns them off.
SHEETS.emiDates = () => {
  const d = S.emiDraft || (S.emiDraft = emiDraft());
  if (d.edit) { const l = LOANS.find((x) => x.id === d.edit); const pick = d.pick || d.day[l.id];
    return `<div class="sheet__grab"></div>
      <div class="sheet__head sheet__head--back">${ui.iconButton({ name: 'arrow-left', label: 'Back', attrs: { 'data-act': 'emi-edit', 'data-id': '' } })}<h2 class="sheet__title">When is it due?</h2></div>
      <p class="emi-pick__lead">${l.name} · ${emiWhat(l)}</p>
      <div class="emi-days" role="radiogroup" aria-label="Day of the month">${Array.from({ length: 31 }, (_, i) => i + 1).map((k) => `<button type="button" class="emi-day ${k === pick ? 'is-on' : ''}" role="radio" aria-checked="${k === pick}" data-act="emi-pick" data-id="${k}">${k}</button>`).join('')}</div>
      <p class="emi-pick__say" aria-live="polite">Due on the <b>${ord(pick)}</b> of every month${pick > 28 ? ', or the last day in shorter months' : ''}</p>
      <div class="sheet__actions">${ui.button({ label: 'Save date', variant: 'primary', size: 'lg', block: true, attrs: { 'data-act': 'emi-day-save' } })}</div>`; }
  const n = REMIND.length; const had = !!S.emi;
  // Shreya, 14 Dec: "Why the toggle?", "'12th of every month' is long", "Use the calendar treatment instead of using
  // redundant icons". Every payment gets a reminder (no per-row switch); each row leads with its next due date as the
  // calendar tile the EMIs card uses, then the name and amount, and a chevron to change the date.
  const row = (l) => { const day = d.day[l.id]; const mon = day >= TODAY_D ? 'Dec' : 'Jan';
    return `<li class="emi-row"><button type="button" class="emi-row__main" data-act="emi-edit" data-id="${l.id}" aria-label="${l.name}, ${emiWhat(l)}, due on the ${ord(day)} of every month. Change the date">
      <span class="emi-date" aria-hidden="true"><b>${day}</b><span>${mon}</span></span>
      <span class="emi-row__txt"><b>${l.name}</b><span class="emi-row__when">${emiWhat(l)}</span></span>${icon('alt-arrow-right', 20)}</button></li>`; };
  const acts = had ? `${ui.button({ label: 'Save changes', variant: 'primary', size: 'lg', block: true, attrs: { 'data-act': 'emi-save' } })}${ui.button({ label: 'Turn off reminders', variant: 'ghost', size: 'lg', block: true, className: 'danger-link', attrs: { 'data-act': 'emi-off' } })}`
    : ui.button({ label: `Set ${n} reminders`, variant: 'primary', size: 'lg', block: true, attrs: { 'data-act': 'emi-save' } });
  return `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">Check your payment dates</h2><p>We’ll remind you on WhatsApp before each one. Tap a date to change it.</p></div>
    <ul class="emi-list">${REMIND.map(row).join('')}</ul>
    <div class="emi-when"><p class="emi-when__t" id="emi-lead-t">Remind me</p><div class="emi-when__opts" role="radiogroup" aria-labelledby="emi-lead-t">${LEADS.map((k) => `<button type="button" class="chip ${d.lead === k ? 'is-selected' : ''}" role="radio" aria-checked="${d.lead === k}" data-act="emi-lead" data-id="${k}">${k} day${k > 1 ? 's' : ''} before</button>`).join('')}</div></div>
    <div class="sheet__actions">${acts}</div>`;
};
// Donut (Shreya, 12 Dec: "make the tertiary brighter, it's blending; slight gap between with a bit of rounding"):
// SVG sectors, 3px parallel gaps, corners rounded 2px by a same-colour 4px round-join stroke on each sector.
// Interaction (Shreya, 12 Dec: "can we also have some interaction here"): the sectors sweep in once, and a tap on a
// sector or its legend row picks that kind of borrowing: its sector lifts out along its middle, the rest dim, and the
// figure on the left becomes that amount and its share. Tap it again for the total.
function donut(parts) {
  const total = parts.reduce((a, p) => a + p.v, 0); const R = 42, r = 28, half = 3.5; // geometry inset by the 2px rounding stroke
  const at = (rad, deg) => { const t = ((deg - 90) * Math.PI) / 180; return `${(44 + rad * Math.cos(t)).toFixed(2)} ${(44 + rad * Math.sin(t)).toFixed(2)}`; };
  let run = 0;
  return `<svg class="lov-donut" viewBox="0 0 88 88" aria-hidden="true"><mask id="dn-mask" maskUnits="userSpaceOnUse" x="-8" y="-8" width="104" height="104"><circle class="lov-donut__sweep" cx="44" cy="44" r="36" pathLength="100" transform="rotate(-90 44 44)"/></mask><g mask="url(#dn-mask)">${parts.map((p, k) => {
    const a0 = (run / total) * 360; run += p.v; const a1 = (run / total) * 360; const mid = (((a0 + a1) / 2 - 90) * Math.PI) / 180;
    const ho = (half / R) * (180 / Math.PI); const hi = (half / r) * (180 / Math.PI); const big = a1 - a0 - 2 * ho > 180 ? 1 : 0;
    return `<path data-act="debt-sel" data-id="${k}" class="${S.debtSel === k ? 'is-on' : ''}" style="--c:var(--dn-${p.c});--k:${k};--dx:${(3 * Math.cos(mid)).toFixed(2)}px;--dy:${(3 * Math.sin(mid)).toFixed(2)}px" d="M ${at(R, a0 + ho)} A ${R} ${R} 0 ${big} 1 ${at(R, a1 - ho)} L ${at(r, a1 - hi)} A ${r} ${r} 0 ${big} 0 ${at(r, a0 + hi)} Z"/>`; }).join('')}</g></svg>`;
}
const debtTotal = () => BORROW.reduce((a, b, i) => (i === FREE ? a : a + b[2]), 0);
const debtText = (k) => { const t = debtTotal();
  if (k == null) return ['Total outstanding', lakhL(t)];
  const [n, c, v] = BORROW[k]; if (k === FREE) return [`${n} · not drawn`, lakhL(v)];
  return [`${n}${c > 1 ? ` (${c})` : ''} · ${Math.round((v / t) * 100)}% of debt`, lakhL(v)]; }; // two lines in both states, so nothing jumps
function borrowCard() {
  const sel = S.debtSel ?? null; const [l, f] = debtText(sel);
  const wait = !S.debtSeen && !reduced && 'IntersectionObserver' in window; // revealed once, when it scrolls into view
  return `<section class="ccard lov-debt ${sel != null ? 'has-sel' : ''} ${wait ? 'is-waiting' : ''}">
    <div class="lov-debt__top"><div class="lov-debt__sum" aria-live="polite"><p class="lbl">${l}</p><p class="fig--xl">${f}</p></div>${donut(BORROW.map(([, , v, c]) => ({ v, c })))}</div>
    <ul class="lov-debt__list">${BORROW.map(([n, k, v, c], i) => `<li><button type="button" class="lov-row" data-act="debt-sel" data-id="${i}" aria-pressed="${sel === i}"><span class="lov-dot" style="background:var(--dn-${c})"></span><span class="grow">${k > 1 ? `${n} (${k})` : n}</span><b>${lakhL(v)}</b></button></li>`).join('')}</ul>
    ${debtAsk()}
  </section>`;
}
// AI Mitra inside the card: the one question this data raises (Shreya, 12 Dec: the earlier design's "AI Mitra
// integration"). It hands the question to AI Mitra; it doesn't answer in place.
function debtAsk() { return mitraAsk(`Should I draw my free ${lakhL(BORROW[FREE][2])}?`); }
function debtSel(k) { // update in place so the sweep doesn't replay and the swap can animate
  S.debtSel = S.debtSel === k ? null : k; const card = app.querySelector('.lov-debt'); if (!card) return;
  const sel = S.debtSel; card.classList.toggle('has-sel', sel != null);
  card.querySelectorAll('.lov-donut path').forEach((p) => p.classList.toggle('is-on', +p.dataset.id === sel));
  card.querySelectorAll('.lov-row').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.id === sel)));
  const sum = card.querySelector('.lov-debt__sum'); const [l, f] = debtText(sel);
  sum.querySelector('.lbl').textContent = l; sum.querySelector('.fig--xl').textContent = f;
  if (!reduced) { sum.classList.remove('is-swap'); void sum.offsetWidth; sum.classList.add('is-swap'); }
}
// CMR chip (Shreya, 12 Dec): raised off the sky; a gauge, not a ring (a ring "looks like some loader"); minimal and
// round-edged. Referenced Credit Karma's mini score arc: one continuous half-arc with round caps, filled over a soft
// track, beside the word that interprets it. CMR-1 to CMR-10, 1 is best: CMR-2 fills 90%. No "/10": "2/10" reads as bad.
// Copy (Shreya, 12 Dec): "just say CMR-2 and the excellent thing", no "CMR rank" label.
// Like CRED, the arc and the word share the band's colour: CMR-1 to 3 success, 4 to 6 warning, 7 to 10 error.
const cmrChip = (rank, word) => `<button type="button" class="lov-cmr lov-cmr--${rank <= 3 ? 'good' : rank <= 6 ? 'mid' : 'low'}" data-act="home-cmr" aria-label="Bureau rank ${rank}, ${word}. See details">
    <svg class="lov-cmr__meter" viewBox="0 0 24 14" aria-hidden="true"><path class="lov-cmr__trk" d="M 3 12 A 9 9 0 0 1 21 12"/><path class="lov-cmr__val" pathLength="100" style="--v:${(11 - rank) * 10}" d="M 3 12 A 9 9 0 0 1 21 12"/></svg><b>Bureau rank ${rank}</b><span class="lov-cmr__word">${word}</span>${icon('alt-arrow-right', 16)}</button>`;
/* CMR sheet (14 Dec, Shreya: "build the CMR sheet"; content from the old prototype's CIBIL MSME Rank sheet, redrawn).
   Refs: Lloyds (an arc with the number and one word), One and Oura (factors as plain rows: what it is, the value, a
   coloured rating word). The old sheet's rainbow 10-segment gauge, five boxed cards that flip, and the "Biggest lift"
   card are gone: the chip's own gauge, larger; four rows; the next step is a question for AI Mitra. No account or
   application numbers anywhere (Shreya: "high confidentiality"). The factors are shared with My loans (Loan session),
   which keys its icons on the labels: keep them exact. */
const CMR = { rank: 2, word: 'Excellent', updated: '25 Sep 2026', angle: 31.8 }; // as desktop's card: needle drawn in 476:200302, degrees up from rank 1
/* The CMR gauge (Shreya, 14 Dec: "the same gauge component from desktop… why're you re-inventing"): desktop's gauge from
   the old desktop prototype (476:200254), moved here so mobile and desktop share one component. Ten ranks × two bars
   (img/desktop/cmr-bars.svg, inlined so each bar animates) sweep in, the needle springs from rank 1 to the rank, the
   figure and its tag rise in; hovering the settled gauge keeps the rank lit and steps the rest back. */
let CMR_BARS = ''; fetch('img/desktop/cmr-bars.svg').then((r) => r.text()).then((t) => { CMR_BARS = t; if (S.sheet === 'cmr' || app.querySelector('.cgauge [data-cmr-bars]:empty')) render(false); }); // any gauge on screen waiting for its bars
const CMR_POINTER = '<svg viewBox="0 0 8 11" width="8" height="11" aria-hidden="true"><path d="M4 0L8 11H0Z" fill="currentColor"/></svg>'; // narrow, so it points at the rank
const cmrGauge = (seen) => `<div class="cgauge ${seen ? 'is-in is-settled' : ''}" style="--rank-angle:${CMR.angle}deg" role="img" aria-label="Bureau rank ${CMR.rank} on a scale of 1 (lowest risk) to 10. ${CMR.word}.">
    <div class="cgauge__bars" data-cmr-bars aria-hidden="true"></div>
    <span class="cgauge__min" aria-hidden="true">01</span><span class="cgauge__max" aria-hidden="true">10</span>
    <span class="cgauge__needle" aria-hidden="true"><span class="cgauge__tri">${CMR_POINTER}</span></span>
    <div class="cgauge__read" aria-hidden="true"><p class="cgauge__rank">${CMR.rank}</p>${tag([CMR.word, 'success'])}</div></div>`;
// Fills the bars of every gauge under root and plays their sweep once. Pass the gauge's own container (the Overview card,
// the sheet or drawer) so each place keeps its own once-per-visit flag: seen() / done() read and set it.
function mountCmrGauge(root, seen, done) {
  const gs = [...(root?.querySelectorAll('.cgauge') || [])].filter((g) => g.querySelector('[data-cmr-bars]')); if (!gs.length || !CMR_BARS) return;
  gs.forEach((g) => { const host = g.querySelector('[data-cmr-bars]'); if (host.firstElementChild) return; host.innerHTML = CMR_BARS;
    host.querySelectorAll('path').forEach((p, i) => { if (Math.floor(i / 2) + 1 === CMR.rank) p.classList.add('is-rank'); p.style.setProperty('--i', i); }); });
  if (seen()) return; done();
  if (reduced) { gs.forEach((g) => g.classList.add('is-in', 'is-settled')); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => { gs.forEach((g) => g.classList.add('is-in')); setTimeout(() => gs.forEach((g) => g.classList.add('is-settled')), 20 * 34 + 600); }));
}
const CMR_FACTORS = [ // [label, value, tone ('good' | 'look'), note]
  ['Paid on time', '24 of 24', 'good', 'Every EMI paid on time in the last 2 years.'], // none late (Shreya, 20 Dec), as BMR insights says
  ['Cash credit use', '54%', 'look', 'Lenders like to see under 30% of your limit in use.'],
  ['Credit card use', '24%', 'good', 'Under 30% of your card limits.'],
  ['Credit mix', 'Balanced', 'good', 'Term loans and a credit line, both handled well.'],
];
const CMR_TONE = { good: ['Good', 'good'], look: ['Needs a look', 'look'] };
/* The factor cards and the AI insight (14 Dec, Shreya: "the cards lost their delight… we had flip kind of an interaction
   and even AI insight showing up with a nice delight"): the old sheet's flip cards and "Biggest lift", in the new VD.
   Per card: its icon, how much lenders weigh it, and what to count up (the number in the value). Keyed by the shared
   labels, so CMR_FACTORS keeps its shape for My loans. */
// Every factor has its own meter against its healthy line, as health apps show contributors (Oura, Bevel; Shreya, 14 Dec:
// "health apps and all do a good job… one more push"). meter: [fill %, healthy line %] or a count of segments.
const CMR_CARD = {
  'Paid on time': { icon: 'calendar', impact: 'High impact', meter: () => [100, 100] }, // 24 of 24
  'Cash credit use': { icon: 'wallet-money', impact: 'High impact', meter: () => [CMR_LIFT.from, CMR_LIFT.to] },
  'Credit card use': { icon: 'card', impact: 'Medium impact', meter: () => [24, 30] },
  'Credit mix': { icon: 'pie-chart', impact: 'Low impact', segs: [3, 3] }, // term loans, a credit line, a card
};
// The insight: the one move that lifts the rank most. Cash credit ₹14.70 L drawn (BORROW) of a ₹27 L limit = 54%.
// The insight, from the shared loan figures (Loan session's LOANS: cash credit ₹13.50 L drawn of ₹25 L). Until LOANS is on
// main the same figures stand in, so the sheet reads the same either way.
const CMR_CC = (typeof LOANS !== 'undefined' && LOANS.find((l) => l.id === 'cc')) || { owed: 13.5e5, limit: 25e5 };
const CMR_LIFT = (() => { const from = Math.round((CMR_CC.owed / CMR_CC.limit) * 100); const to = 30; const pay = CMR_CC.owed - (to / 100) * CMR_CC.limit;
  return { title: `Bring cash credit use under ${to}%`, short: `Pay ${lakhL(pay)} of the ${lakhL(CMR_CC.owed)} drawn on your ${lakhL(CMR_CC.limit).replace('.00 Lakh', ' Lakh')} limit.`, body: `Pay ${lakhL(pay)} of the ${lakhL(CMR_CC.owed)} you’ve drawn. Use falls from ${from}% to ${to}% of your ${lakhL(CMR_CC.limit).replace('.00 Lakh', ' Lakh')} limit.`, from, to }; })();
const cmrCard = ([l, v, t, n], i) => { const c = CMR_CARD[l] || {}; const [w, tone] = CMR_TONE[t]; const m = /^(\d+)(.*)$/.exec(v); const mt = c.meter && c.meter();
  return `<li class="cfc cfc--${tone}" style="--i:${i}"><button type="button" class="cfc__tile" data-act="cmr-flip" aria-pressed="false" aria-label="${l}: ${v}, ${w}, ${c.impact}. Flip to see why">
    <span class="cfc__card">
      <span class="cfc__face cfc__front"><span class="cfc__top">${itile(c.icon || 'info-circle', t === 'look' ? 'warn' : '')}<span class="cfc__st"><i class="cfc__dot" aria-hidden="true"></i>${w}</span></span>
        <span class="cfc__fig"><b ${m ? `data-to="${m[1]}" data-suf="${m[2]}"` : ''}>${v}</b></span>
        <span class="cfc__cap">${l}</span>
        ${mt ? `<span class="cfc__meter" style="--now:${mt[0]}%;--goal:${mt[1]}%" aria-hidden="true">${mt[1] < 100 ? '<i></i>' : ''}</span>`
          : c.segs ? `<span class="cfc__segs" aria-hidden="true">${Array.from({ length: c.segs[1] }, (_, k) => `<i class="${k < c.segs[0] ? 'is-on' : ''}"></i>`).join('')}</span>` : ''}
        <span class="cfc__foot"><span>${c.impact}</span>${icon('refresh', 14)}</span></span>
      <span class="cfc__face cfc__back" aria-hidden="true"><span class="cfc__top"><span class="cfc__imp">${c.impact}</span>${icon('refresh', 16)}</span><span class="cfc__why">${n}</span></span>
    </span></button></li>`; };
/* AI insight, redone from refs (14 Dec, Shreya: "clean this up… contrast and data viz is becoming redundant… you've such
   great refs"): Cleo's smart insight, Rocket Money's recommendation, bunq. The mark and "AI insight", one plain sentence
   at full contrast with the figure that matters picked out, and one outlined action. No bar: the cash credit card
   already draws that meter. Delight per the no-glow rule: the mark and the figure arrive grey and fill with colour, then
   one shine crosses the card. */
const cmrLift = () => `<article class="cins ${S.cmrLift ? 'is-on is-done' : ''}">
    <p class="cins__top">AI insight</p>
    <p class="cins__say">Pay <b>${lakhL(CMR_CC.owed - (CMR_LIFT.to / 100) * CMR_CC.limit)}</b> of your cash credit to bring its use from ${CMR_LIFT.from}% to under ${CMR_LIFT.to}%. It’s the quickest way to bureau rank ${Math.max(1, CMR.rank - 1)}.</p>
    ${ui.button({ label: 'Talk me through this', variant: 'outline', size: 'sm', iconRight: 'arrow-right', className: 'cins__cta', attrs: { 'data-act': 'cmr-why' } })}</article>`;
// Figures count up once per opening (fresh); the insight plays once, when it's mostly on screen. A re-render (the gauge's
// bars arriving, a flip elsewhere) keeps what has played (S.cmrLift) and watches the card that's now on screen.
const cmrCount = (el, from, to, suf, dur) => { const t0 = performance.now(); const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = `${Math.round(from + (to - from) * (1 - (1 - p) ** 3))}${suf}`; if (p < 1 && el.isConnected) requestAnimationFrame(step); }; requestAnimationFrame(step); };
let cmrIO = null;
function cmrPlay(root, fresh) { if (!root) return;
  if (fresh && !reduced) root.querySelectorAll('.cfc [data-to]').forEach((el, i) => { const to = +el.dataset.to; const suf = el.dataset.suf || ''; el.textContent = `0${suf}`; later(() => cmrCount(el, 0, to, suf, 700), 450 + i * 70); });
  cmrIO?.disconnect(); const card = root.querySelector('.cins'); if (!card || S.cmrLift) return;
  const play = () => { S.cmrLift = true; card.classList.add('is-on'); };
  if (reduced || !('IntersectionObserver' in window)) { play(); return; }
  cmrIO = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { play(); cmrIO.disconnect(); } }), { threshold: 0.6 }); cmrIO.observe(card); }
SHEETS.cmr = () => { const r = CMR.rank;
  return `<div class="sheet__grab"></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">Bureau rank</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <div class="cmrh">${cmrGauge(S.cmrSeen)}</div>
  <p class="cmrh__lead">Ranks run from 1, the lowest risk, to 10. Lenders read 1 to 3 as low risk.</p>
  <div class="cmrh__sec"><h3 class="bsheet__h">What affects your rank</h3><span class="cmrh__hint">Tap a card to see why</span></div>
  <ul class="cfcs">${CMR_FACTORS.map(cmrCard).join('')}</ul>
  <h3 class="bsheet__h">Your path to bureau rank ${Math.max(1, r - 1)}</h3>
  ${cmrLift()}
  <p class="cmrh__foot">Updated ${CMR.updated}. Checking it here doesn’t change your rank; CIBIL updates it every month.</p>
  <div class="sheet__dock">${btn(`See loans for bureau rank ${r}`, 'cmr-offers', { iconRight: 'arrow-right' })}</div>`; };
// Loan application card (Shreya, 12 Dec: "introduce a loan application card on Loan Overview… we had one in the old
// design; it can lead to tracking all loans"; Playground 7 137:9752). The lead application in its current stage, as on
// Track, but the card and its one button open Track with every application; no stage CTA, no second link.
function appsCard() {
  if (sending()) { const ids = applied(); const many = ids.length > 1; // one summary until the offers arrive, as on Track
    return `<article class="ccard" data-act="lov-track" role="button" tabindex="0" aria-label="Your ${many ? 'applications are' : 'application is'} being processed. Track loans">
      <div class="ccard__head"><h2 class="ccard__title">Your ${many ? 'applications are' : 'application is'} being processed</h2><p class="meta">This may take up to 10 minutes</p></div>
      ${ui.button({ label: 'Track loans', variant: 'secondary', size: 'md', block: true, iconRight: 'alt-arrow-right', attrs: { 'data-act': 'lov-track' } })}</article>`; }
  const lead = applied().find((id) => stageOf(id) !== 'closed') || applied()[0]; const n = applied().length;
  let html = cardFor(lead);
  const cta = `<div class="lcard__cta">${ui.button({ label: 'Track loans', variant: 'secondary', size: 'md', block: true, iconRight: 'alt-arrow-right', attrs: { 'data-act': 'lov-track' } })}</div>`;
  html = html.replace(`data-act="open-${lead}"`, 'data-act="lov-track"').replace(/aria-label="[^"]*application"/, `aria-label="Your loan applications: ${L[lead].name}${n > 1 ? ` and ${n - 1} more` : ''}. Track loans"`);
  html = /<div class="lcard__cta">/.test(html) ? html.replace(/<div class="lcard__cta">[\s\S]*?<\/div>\s*<\/article>/, `${cta}\n  </article>`) : html.replace(/<\/article>\s*$/, `${cta}</article>`);
  return html;
}
SCREENS.loans = () => {
  const limit = Math.max(...ALL.map((i) => L[i].upto)); const loading = S.ui === 'loading';
  const apps = S.ui === 'default' && applied().length ? `<div class="section lov-sec"><h2 class="section__title">Your loan applications</h2>${appsCard()}</div>` : '';
  const main = S.ui === 'error' ? errorBlock('your loans') : `
      <div class="lov-hero">
        <p class="lov-hero__lbl">Safe borrowing limit</p>
        <p class="lov-hero__fig">${loading ? sk('180px', 36) : `Up to <span data-count="${limit}" data-fmt="lakh">${lakh(limit)}</span>`}</p>
        ${cmrChip(2, 'Excellent')}
      </div>
      <div class="picks home-picks">${loading ? subCardSk() + subCardSk() : ALL.map(homeLoanCard).join('')}</div>
      <div class="section">${btn(`See all ${ALL.length} loans`, 'to-offers', { block: true, iconRight: 'alt-arrow-right' })}</div>
      ${apps}
      <div class="section lov-sec">${loading ? sk('100%', 76) : mlEntry()}</div>
      <div class="section lov-sec"><div class="home-help"><div class="home-help__txt"><h3>Need help?<br>We’re here for you</h3>${btn('Request a call', 'help', { size: 'sm', iconLeft: 'phone' })}</div><img class="home-help__art" src="img/home/help.webp" alt=""></div></div>
      ${trust()}`;
  return `
  <section class="screen lov ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    ${hdr({ title: 'Loans', actions: hbtn('bell', 'Notifications') + help() })}
    <div class="body on-sky">${offline()}${main}<div class="spacer-nav"></div></div>
    ${mitra()}${fnav('loans')}
  </section>`;
};

/* ---------------- My loans, mobile (Shreya's frame, Playground 7 708:5513, 16 Dec) ----------------
   Lighter than the page before it (the concern: "super heavy"): the total on the sky, one summary card, the CMR pill,
   then one card a loan and the bureau note. The gauges and the trend leave mobile; they stay on desktop. Rulings, 16 Dec:
   CMR-2 as drawn; the bar is the outstanding split (loans with EMIs vs credit lines), since EMIs and free limit are not
   parts of one total; every card keeps its own Review button beside the banner's. Masked account numbers and the
   statement-matched lender are shown (15 Dec); no application numbers. */
const LENDER_IMG = Object.fromEntries(LENDER_DB.filter((x) => x[2]).map(([n, , f]) => [n, f]));
const mlSplit = () => { const parts = [['EMI loans', PORT.termOwed, 'emi'], ['Credit lines', PORT.lineOwed, 'line']]; const L2 = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
  return `<div class="dp-split ml-split"><div class="dp-split__bar" role="img" aria-label="Outstanding by type: ${parts.map(([n, v]) => `${n} ${L2(v)}`).join(', ')}">${parts.map(([, v, id]) => `<i class="ml-sw--${id}" style="flex:${Math.round(v / 1e3)}"></i>`).join('')}</div>
    <ul class="dp-split__key">${parts.map(([n, v, id]) => `<li><i class="dp-sw ml-sw--${id}"></i>${n} <b>${L2(v)}</b></li>`).join('')}</ul></div>`; };
const mlSource = () => { const f = S.bureauFresh;
  return `<div class="dp-src ml-src"><p>${f ? `Bureau report updated ${BUREAU.fresh}` : `Bureau report from ${BUREAU.asOn}`}</p>${f ? `<p class="ml-src__next">Next refresh from ${BUREAU.next}</p>`
    : ui.button({ label: 'Refresh', variant: 'secondary', size: 'sm', iconRight: 'refresh', attrs: { 'data-act': 'bureau-open' } })}</div>`; };
const mlCmr = () => `<button type="button" class="lov-cmr lov-cmr--good ml-cmr" data-act="home-cmr" aria-label="Bureau rank ${CMR.rank}, ${CMR.word}. See details">
    <svg class="lov-cmr__meter" viewBox="0 0 24 14" aria-hidden="true"><path class="lov-cmr__trk" d="M 3 12 A 9 9 0 0 1 21 12"/><path class="lov-cmr__val" pathLength="100" style="--v:${(11 - CMR.rank) * 10}" d="M 3 12 A 9 9 0 0 1 21 12"/></svg><b>Bureau rank ${CMR.rank}</b>${tag([CMR.word, 'success'])}${icon('alt-arrow-right', 16)}</button>`;
const mlReview = () => { const u = untracked().length;
  return u ? `<div class="dp-trkn ml-rev"><p>Review lender and loan details for ${u} ${u > 1 ? 'loans' : 'loan'} for accurate tracking</p>${ui.button({ label: 'Add now', variant: 'primary', size: 'sm', attrs: { 'data-act': 'rv-open' } })}</div>`
    : `<div class="dp-trkn dp-trkn--ok"><p><b>All loans tracked.</b> Reminders go out 3 days before each due date.</p></div>`; };
// One card a loan. Until the owner confirms it, the lender mark and the EMI carry a small "?": amber where the bank
// statement matched (to confirm), grey where it found nothing. The due tag shows only where the day is known and says
// what is due on a credit line (interest, bill). `wide` is desktop's card: the same parts in two rows (desktop.js).
const lakS = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`; // Lakh in full on the cards too (Shreya, 20 Dec, replacing 16 Dec's L: L and Cr only where a whole word has no room)
const mlParts = (l) => { // one loan's content, said once: the card (mobile, desktop) and desktop's table both read it
  // No lender name or logo until the owner confirms it (Nehal, 16 Dec, after DP and legal): the card shows the loan type and
  // account only; the statement match is shown inside Review lender, where they confirm it.
  const t = trk(l); const T = TRACK[l.id]; const who = t ? t.lender : ''; const img = LENDER_IMG[who]; const nm = PORT.name(l);
  const mark = who ? (img ? `<img class="logo" src="img/${img}" alt="">` : ui.avatar({ name: who, size: 'lg', accent: 'auto' })) : `<span class="ml-logo__i">${icon(LOAN_ICON[l.id], 20)}</span>`;
  const tone = ' ml-q--none';
  const sub = t ? t.lender : 'Lender not confirmed';
  const day = PORT.dayOf(l) || (T.guess ? T.due : 0); const known = !!day && !!(t || T.guess); const today = day === TODAY_D;
  const what = l.emi ? 'Due' : T.kind === 'Varies' ? 'Bill due' : 'Interest due';
  const due = known ? `<span class="ml-card__due tag tag--${today ? 'warning' : 'success'}">${what} ${today ? 'today' : dueOn(day)}</span>` : '';
  const emiQ = `<button type="button" class="ml-q${tone}" data-act="loan-edit" data-id="${l.id}" aria-label="To confirm. Review">${icon('question-circle', 14)}</button>`;
  const figs = l.emi ? [['Total outstanding', lakS(l.owed)], ['Monthly EMI', inr(PORT.emiOf(l)), !t]] : [['Total outstanding', lakS(l.owed)], ['Available credit limit', lakS(l.limit - l.owed)]];
  const h = histOf(l); const ok = h.filter((x) => x === 'paid' || x === 'found').length; const word = t ? 'paid' : 'found';
  const rows = [[l.emi ? 'Total loan amount' : 'Credit limit', lakS(l.emi ? T.sanc : l.limit)], [l.emi ? 'Matures' : 'Renew by', `${T.soon ? tag(['Renew soon', 'warning']) : ''}${T.matures}`],
    [`${HIST_M[0]}–${HIST_M[3]} payments`, `${histDots(l).replace('class="dp-hist"', 'class="dp-hist dp-hist--sm"')}${ok === h.length ? `<span>${ok} ${word}</span>` : `<span class="ml-warn">${h.length - ok} to check</span>`}`]]; // the dots carry the split, so the words stay short // the dots show it (Shreya, 16 Dec: "4 found is not too clear without visuals")
  const label = t ? 'Edit details' : 'Review lender';
  return { t, T, who, nm, mark, tone, sub, due, emiQ, figs, rows, label, h, ok, pay: rows[2][1], dueDay: known ? (today ? 'Today' : dueOn(day)) : '', dueWhat: l.emi ? '' : T.kind === 'Varies' ? 'bill' : 'interest', today };
};
const mlCard = (l, wide = false) => { const { t, T, who, nm, mark, tone, sub, due, emiQ, figs, rows, label } = mlParts(l);
  const head = `<span class="ml-logo">${mark}${t ? '' : `<i class="ml-q ml-logo__q${tone}" role="img" aria-label="${who ? 'Lender to confirm' : 'Lender not found'}">${icon('question-circle', 14)}</i>`}</span>
      <div class="ml-card__name"><h3><span>${nm}</span> <span>••${T.acct}</span></h3><p>${sub}</p></div>`;
  const figsDl = `<dl class="ml-card__figs">${figs.map(([k, v, e]) => `<div><dt>${k}</dt><dd>${v}${e ? emiQ : ''}</dd></div>`).join('')}</dl>`;
  const rowsDl = `<dl class="ml-card__rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const btn = ui.button({ label, variant: 'secondary', size: 'sm', block: !wide, iconRight: 'alt-arrow-right', attrs: { 'data-act': 'loan-edit', 'data-id': l.id, 'aria-label': `${label}: ${nm}, account ending ${T.acct}` } });
  if (wide) { // desktop's card, lighter (Shreya, 16 Dec: "This card can be much cleaner. It looks very heavy right now"): two
    // figures, then one quiet line for the rest and a text action; no divider, no grey pill, the whole card opens the loan
    const of = `<small>of ${lakS(l.emi ? T.sanc : l.limit)}${l.emi ? '' : ' limit'}</small>`;
    const f2 = l.emi ? `<div><dt>Monthly EMI</dt><dd>${inr(PORT.emiOf(l))}${!t ? emiQ : ''}</dd></div>` : `<div><dt>Available credit limit</dt><dd>${lakS(l.limit - l.owed)}</dd></div>`;
    const meta = [l.emi ? `Matures ${T.matures}` : `<span class="${T.soon ? 'is-warn' : ''}">${T.soon ? 'Renew soon, by' : 'Renew by'} ${T.matures}</span>`, `${HIST_M[0]}–${HIST_M[3]} ${rows[2][1]}`].join('<i aria-hidden="true">·</i>');
    return `<li class="ml-card ml-card--wide" data-act="loan-edit" data-id="${l.id}"><div class="ml-card__head">${head}${due}</div>
      <dl class="ml-card__figs"><div><dt>Total outstanding</dt><dd>${lakS(l.owed)}${of}</dd></div>${f2}</dl>
      <div class="ml-card__foot"><p>${meta}</p><button type="button" class="ml-card__go ${t ? '' : 'is-todo'}" data-act="loan-edit" data-id="${l.id}" aria-label="${label}: ${nm}, account ending ${T.acct}">${label}${icon('alt-arrow-right', 16)}</button></div></li>`; }
  return wide ? '' // (unused: desktop returns above)
    : `<li class="ml-card">${due}<div class="ml-card__head">${head}</div>${figsDl}${rowsDl}${btn}</li>`;
};
// The breakdown, under the loans (Shreya, 16 Dec, asked three times: "make a widget below your loans for breakdown",
// "Yes, mobile too"). What makes up Total outstanding, loan by loan; the four figures add up to the hero's.
const mlBreakdown = () => { const L2 = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`; // as the Overview card: the ring, then each loan (Shreya, 16 Dec: "Ring, as Overview card")
  // Shreya, 17 Dec: "slightly cramped in mobile with redundant repeating copy": the title and the label both said Total
  // outstanding, and the hero above already shows the figure. Now the title and the ring share the top row, and the loans run
  // the full width below with each one's share, so names stay whole on a phone.
  return `<section class="ccard ml-bd" aria-labelledby="ml-bd-t">
    <div class="ml-bd__top"><h3 id="ml-bd-t">Total outstanding by loan</h3>${mlRing()}</div>
    <ul class="ml-bd__list" aria-label="Outstanding by loan">${PORT.LOANS.map((l) => `<li><span class="ml-bd__k"><i class="dp-sw dp-sw--${l.id}"></i>${PORT.name(l)}</span><span class="ml-bd__v"><b>${L2(l.owed)}</b><small>${Math.round((l.owed / PORT.owed) * 100)}%</small></span></li>`).join('')}</ul>
  </section>`; };
// The ring for the preview (Shreya, 16 Dec: "Uhh, round chart? And a proper CTA?"): one segment a loan with a small gap,
// the loan count inside. Static: the whole card is the way in, so the ring takes no taps of its own.
// A loan under ~2% of the total (the credit card) was smaller than the gap and drew as a hairline (Shreya, 16 Dec: "something
// glitched here"). Every loan now gets at least MIN of the ring; the larger loans give up that room in proportion.
const mlRing = () => { const tot = PORT.owed; const gap = 1.6; const MIN = 4.5; let run = 0;
  const raw = PORT.LOANS.map((l) => (l.owed / tot) * 100); const small = raw.map((v) => v < MIN);
  const bigSum = raw.reduce((a, v, i) => a + (small[i] ? 0 : v), 0); const room = 100 - MIN * small.filter(Boolean).length;
  const lens = raw.map((v, i) => (small[i] ? MIN : (v / bigSum) * room));
  const segs = PORT.LOANS.map((l, i) => { const d = lens[i] - gap; const seg = `<circle class="dp-sw--${l.id}" cx="50" cy="50" r="40" pathLength="100" stroke-dasharray="${d.toFixed(2)} ${(100 - d).toFixed(2)}" stroke-dashoffset="${(-run).toFixed(2)}"/>`; run += lens[i]; return seg; }).join('');
  return `<span class="ml-ring" aria-hidden="true"><svg viewBox="0 0 100 100"><g transform="rotate(-90 50 50)">${segs}</g></svg><span class="ml-ring__c"><b>${PORT.LOANS.length}</b><small>loans</small></span></span>`; };
const mlEntry = (wide = false) => { const n = PORT.next(); const today = n && PORT.untilDue(n) === 0; const u = untracked().length;
  // a preview of My loans: the total, the split by loan as a ring, each loan's amount, the one thing that needs her now, and a button in
  const L2 = (v) => `₹${+(v / 1e5).toFixed(2)} Lakh`;
  const status = today ? `<span class="ml-entry__st is-warn">EMI ${inr(PORT.emiOf(n))} due today</span>` : u ? `<span class="ml-entry__st is-warn">${u} ${u > 1 ? 'loans need' : 'loan needs'} a lender</span>` : '<span class="ml-entry__st">All loans tracked</span>';
  const key = `<ul class="ml-entry__key" aria-label="Outstanding by loan">${PORT.LOANS.map((l) => `<li><i class="dp-sw dp-sw--${l.id}"></i><span class="ml-entry__kn">${PORT.name(l)}</span><b>${L2(l.owed)}</b></li>`).join('')}</ul>`;
  const cta = ui.button({ label: 'View my loans', variant: 'secondary', size: wide ? 'md' : 'sm', block: !wide, iconRight: 'alt-arrow-right', attrs: { 'data-act': 'to-mine' } });
  return `<section class="ml-entry ${wide ? 'ml-entry--wide' : ''}" data-act="to-mine" aria-labelledby="ml-entry-t">
    <div class="ml-entry__head"><h2 id="ml-entry-t">My loans</h2>${status}</div>
    <div class="ml-entry__body">${mlRing()}<div class="ml-entry__data"><p class="ml-entry__fig"><small>Total outstanding</small><b>${oweLakh()}</b></p>${key}</div></div>
    <div class="ml-entry__cta">${cta}</div></section>`; };
// Where the loans' figures come from, under the loans (Shreya, 16 Dec: "mention it's fetched from bank statements and give an
// option to link new ones for latest data… remove the No dues thing… Same goes for Mobile"). Statements run to the end of
// November, the last month the payments show.
const STMT = { till: '30 Nov 2026', next: 'December' };
const stmtLine = () => `<p class="dp-stmt">${icon('document-text', 16)}<span>Bank statements till ${STMT.till}</span><span aria-hidden="true">·</span><button type="button" class="dp-stmt__link" data-act="stmt-link">Link ${STMT.next}</button></p>`;
const mlCardSk = () => `<li class="ml-card ml-card--sk" aria-hidden="true">${sk('56%', 22)}${sk('100%', 56)}${sk('100%', 84)}${sk('100%', 36)}</li>`;
SCREENS.mine = () => {
  const P = PORT; const loading = S.ui === 'loading';
  const main = S.ui === 'error' ? errorBlock('your loans') : `
      <div class="sub-hero dp-subhero"><p class="sub-hero__lbl ml-lbl"><span>Total outstanding</span><button type="button" class="ml-info" data-act="mine-info" aria-label="Where this figure comes from">${icon('info-circle', 16)}</button></p><p class="sub-hero__fig">${loading ? sk('200px', 36) : rollFig(oweLakh())}</p></div>
      <div class="section ml-top"><div class="ccard dp-card dp-sum">
        <div class="ml-sumtop"><div class="dp-two"><div><span>Monthly EMIs</span><b>${loading ? sk('96px', 24) : inr(P.emiNow())}</b></div><div><span>Available credit limit</span><b>${loading ? sk('96px', 24) : inr(P.free)}</b></div></div></div>${mlSource()}</div>
        ${mlCmr()}</div>
      <div class="section lov-sec" id="mine-loans"><div class="ml-head"><h2 class="section__title">Your loans</h2>${loading ? '' : tag([String(P.LOANS.length)])}</div>
        ${loading ? '' : mlReview()}
        <ul class="ml-cards">${loading ? mlCardSk() + mlCardSk() : P.LOANS.map((l) => mlCard(l)).join('')}</ul>
        ${loading ? '' : mlBreakdown()}
        <div id="mine-note">${dpBureauNote()}</div></div>`;
  return `
  <section class="screen lov mine ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    ${hdr({ title: 'My loans', actions: hbtn('bell', 'Notifications') + help() })}
    <div class="body on-sky">${offline()}${main}<div class="spacer-nav ml-end"></div></div>
    ${mitra()}${fnav('mine')}
  </section>`;
};

/* Home behaviour (from the old prototype): carousel dots + parallax, count-up per slide, stack cycle, nudge, mouse drag */
function homeAfter(fresh) {
  const track = app.querySelector('.htrack'); if (!track) return;
  const panes = [...track.children]; const slides = panes.filter((p) => !p.classList.contains('is-copy')); const n = slides.length;
  const dots = [...app.querySelectorAll('.hdots__dot')];
  const count = (k, delay = 0) => {
    const el = slides[k]?.querySelector('[data-fig]'); if (!el || S.homeCounted.has(k) || S.ui !== 'default') return;
    S.homeCounted.add(k); if (reduced) return;
    const to = +el.dataset.fig; const big = to >= 1e7; const from = to * 0.5;
    setTimeout(() => { const t0 = performance.now(); const step = (t) => { const p = Math.min(1, (t - t0) / 1000); const v = from + (to - from) * (1 - (1 - p) ** 3);
      el.textContent = big ? `₹${(v / 1e7).toFixed(2)} Crore` : `₹${Math.round(v / 1e5)} Lakh`; if (p < 1) requestAnimationFrame(step); else el.textContent = homeFig(to); }; requestAnimationFrame(step); }, delay);
  };
  // Smooth carousel: every frame of the swipe drives depth (parallax, fade, a little scale) and the dots stretch with
  // the finger, so slides cross-fade instead of sliding as flat panels. Work is batched to one update per frame.
  let raf = 0;
  const paint = () => {
    raf = 0; const w = track.clientWidth || 1; const vx = track.scrollLeft / w; // visual position, copies included
    panes.forEach((sl, k) => { const p = k - vx; sl.style.setProperty('--p', p.toFixed(3)); sl.style.setProperty('--ap', Math.min(1, Math.abs(p)).toFixed(3)); });
    const x = (((vx - 1) % n) + n) % n; // the real slide position, wrapping round
    dots.forEach((d, k) => { const dist = Math.min(Math.abs(x - k), n - Math.abs(x - k)); const f = Math.max(0, 1 - dist); d.style.width = `${(6 + 14 * f).toFixed(1)}px`; d.style.setProperty('--f', f.toFixed(3)); });
    const i = Math.round(x) % n;
    if (i !== S.homeSlide) { S.homeSlide = i; dots.forEach((d, k) => d.setAttribute('aria-selected', String(k === i))); count(i); restartAuto(); }
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
  track.scrollLeft = (S.homeSlide + 1) * track.clientWidth; paint();
  // Settled on a copy: jump to the real slide it shows. scrollend where supported, a short quiet timer otherwise.
  let quiet = 0;
  const settle = () => { if (track.dataset.gliding) return; const w = track.clientWidth || 1; const v = Math.round(track.scrollLeft / w);
    if (v === 0 || v === n + 1) { track.style.scrollSnapType = 'none'; track.scrollLeft = (v === 0 ? n : 1) * w; void track.offsetWidth; track.style.scrollSnapType = ''; }
    paint(); };
  track.addEventListener('scroll', () => { onScroll(); clearTimeout(quiet); quiet = setTimeout(settle, 140); }, { passive: true });
  track.addEventListener('scrollend', settle, { passive: true });
  dragScroll(track); app.querySelectorAll('.picks').forEach(dragScroll);
  count(S.homeSlide, fresh ? 300 : 0);
  if (!S.homeEntered) later(() => { S.homeEntered = true; app.querySelector('.home')?.classList.remove('is-entering'); }, 2600);
  // Auto-advance (Shreya, 11 Dec: "It needs to auto switch"): every 5 s, the active dot fills as a progress bar.
  // Pauses while a finger is down, the tab is hidden or a sheet is open; a manual swipe restarts the count.
  const AUTO_MS = 5000; let autoT = 0; let autoHeld = false;
  function restartAuto() {
    clearTimeout(autoT); if (S.ui !== 'default') return;
    const box = app.querySelector('.hdots'); box?.classList.remove('is-run'); void box?.offsetWidth; box?.classList.add('is-run');
    autoT = setTimeout(function next() {
      if (S.route !== 'home' || !app.contains(track)) return;
      if (autoHeld || document.hidden || S.sheet) { autoT = setTimeout(next, 600); return; }
      homeGlide(S.homeSlide + 2); // the next visual pane: always forward, onto the copy after the last
    }, AUTO_MS);
    timers.push(autoT);
  }
  const box = app.querySelector('.hdots'); box?.style.setProperty('--auto', `${AUTO_MS}ms`);
  track.addEventListener('pointerdown', () => { autoHeld = true; box?.classList.add('is-paused'); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => track.addEventListener(t, () => { if (!autoHeld) return; autoHeld = false; box?.classList.remove('is-paused'); restartAuto(); }));
  restartAuto();
  // Offer cards behind the CTA trade places every 3.2 s on the visible slide, paused while a finger is down
  let held = false; track.addEventListener('pointerdown', () => { held = true; }); ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => track.addEventListener(t, () => { held = false; }));
  if (!reduced) {
    const tick = () => {
      if (held || document.hidden || S.route !== 'home' || S.sheet) return later(tick, 3200);
      const k = S.homeSlide; const key = ['loans', 'subsidies'][k]; const box = slides[k]?.querySelector('.hstack'); if (!box) return;
      const items = [...box.children]; const order = S.homeStack[key] || items.map((_, j) => j);
      const leaving = items[order[0]]; leaving.dataset.pos = 'leave'; order.push(order.shift()); S.homeStack[key] = order;
      items[order[0]].dataset.pos = 'front';
      if (items.length > 2) items[order[1]].dataset.pos = 'back'; // the next lender rises in behind
      setTimeout(() => { leaving.classList.add('is-instant'); leaving.dataset.pos = 'queue'; void leaving.offsetWidth; leaving.classList.remove('is-instant');
        if (items.length === 2) leaving.dataset.pos = 'back'; }, 700); // with two, the old front re-enters as the back card
      later(tick, 3200);
    };
    later(tick, fresh ? 3400 : 3200);
  }
  // AI Mitra nudge: slides out once after the entrance and tucks back after ~4 s, or as soon as you scroll or tap.
  // Visibility is a deadline, not a flag, so a re-render or a cleared timer can never leave it stuck open.
  const hideNudge = () => { S.homeNudgeUntil = 0; app.querySelector('.mitra-wrap')?.classList.remove('is-nudging'); };
  app.querySelector('.body')?.addEventListener('scroll', hideNudge, { passive: true });
  app.querySelector('.body')?.addEventListener('pointerdown', hideNudge, { passive: true });
  const left = (S.homeNudgeUntil || 0) - Date.now();
  if (left > 0) setTimeout(() => { if (Date.now() >= S.homeNudgeUntil) hideNudge(); }, left + 20);
  if (!S.homeNudged && !reduced && S.ui === 'default') {
    S.homeNudged = true;
    setTimeout(() => { if (S.route !== 'home') return; S.homeNudgeUntil = Date.now() + 4200; app.querySelector('.mitra-wrap')?.classList.add('is-nudging');
      setTimeout(() => { if (Date.now() >= S.homeNudgeUntil) hideNudge(); }, 4220); }, 2000);
  }
}
function homeGlide(v) { // tween to visual pane v (copies at 0 and n+1) with ease-in-out, then settle off a copy
  const t = app.querySelector('.htrack'); if (!t) return; const w = t.clientWidth; const n = t.querySelectorAll('.hslide:not(.is-copy)').length;
  const to = v * w; const from = t.scrollLeft;
  const land = () => { delete t.dataset.gliding; t.style.scrollSnapType = 'none'; if (v === 0 || v === n + 1) t.scrollLeft = (v === 0 ? n : 1) * w; void t.offsetWidth; t.style.scrollSnapType = ''; t.dispatchEvent(new Event('scroll')); };
  if (reduced || from === to) { t.scrollLeft = to; land(); return; }
  t.dataset.gliding = '1'; t.style.scrollSnapType = 'none'; const t0 = performance.now(); const dur = 720;
  const step = (now) => { const q = Math.min(1, (now - t0) / dur); const e = q < 0.5 ? 4 * q * q * q : 1 - (-2 * q + 2) ** 3 / 2; t.scrollLeft = from + (to - from) * e;
    if (q < 1) requestAnimationFrame(step); else land(); };
  requestAnimationFrame(step);
}
const homeDot = (k) => { const n = app.querySelectorAll('.htrack .hslide:not(.is-copy)').length; homeGlide(S.homeSlide + 1 + ((k - S.homeSlide + n) % n)); }; // forward to the dot's slide
function dragScroll(el) { // drag rails with a mouse when presenting on a laptop; a drag doesn't count as a tap
  if (el.dataset.drag) return; el.dataset.drag = '1';
  let down = false; let sx = 0; let sl = 0; let moved = false;
  el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = el.scrollLeft; el.style.scrollSnapType = 'none'; });
  window.addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; el.scrollLeft = sl - dx; });
  window.addEventListener('pointerup', () => { if (!down) return; down = false; el.style.scrollSnapType = ''; if (moved) el.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); }, { capture: true, once: true }); });
}

/* ---------------- Render ---------------- */
let prevRoute = null; let prevSheet = null; let prevToast = null;
function render(resetTimers = true) {
  if (resetTimers) clearTimers();
  saveApps();
  const swapH = S.swap ? app.querySelector('.sheet')?.offsetHeight || 0 : 0; // a step swap animates from this height
  const still = !resetTimers && prevRoute === S.route;
  const scroll = still && app.querySelector('.body')?.scrollTop;
  let html = desk ? desk.screen(S.route) : SCREENS[S.route]();
  const kind = still ? null : moveKind; moveKind = null;
  if (still) html = html.replace('class="screen', 'class="screen is-still');
  else if (document.documentElement.dataset.vt) html = html.replace('class="screen', 'class="screen is-vt'); // the view transition moves it; no second fade after
  else if (kind === 'tab') html = html.replace('class="screen', 'class="screen is-tab');
  const t = S.toast ? `<div class="toast-app ${prevToast === S.toast.id ? 'is-still' : ''}" role="status">${itile('check-circle')}<span>${S.toast.text}</span>${S.toast.act ? `<button type="button" data-act="${S.toast.act}">${S.toast.label || 'View'}</button>` : ''}</div>` : '';
  const sh = S.sheet && desk ? desk.overlay(S.sheet) : S.sheet ? `<div class="sheet-scrim ${prevSheet === S.sheet || S.swap ? 'is-still' : ''}" data-act="scrim"><div class="sheet ${S.swap ? 'is-swap' : ''} ${S.sheetFull ? 'is-full' : ''} ${['amount', 'proceed'].includes(S.sheet) ? 'sheet--apply' : ''}" role="dialog" aria-modal="true">${SHEETS[S.sheet]()}</div></div>` : '';
  S.swap = false;
  const was = app.querySelector(':scope > .fnav'); // the nav that's on screen now, to morph from
  const prevNav = was && { kind: was.dataset.nav, at: +was.dataset.at, items: was.querySelector('.fnav__items').innerHTML };
  document.documentElement.style.setProperty('--clock', `${-Math.round(performance.now())}ms`); // looping motion keys off one page clock, so a re-render resumes it in phase instead of restarting it
  app.innerHTML = html + t + sh;
  liftNav(prevNav, still);
  if (swapH && !reduced) { // glide from the old step's height to the new one's
    const el = app.querySelector('.sheet'); const to = el?.offsetHeight;
    if (el && to !== swapH) {
      el.style.height = `${swapH}px`; void el.offsetHeight; el.classList.add('is-sizing'); el.style.height = `${to}px`;
      const done = () => { el.classList.remove('is-sizing'); el.style.height = ''; };
      el.addEventListener('transitionend', done, { once: true }); setTimeout(done, 450); // fallback if no transitionend
    }
  }
  if (scroll) { const bd = app.querySelector('.body'); bd.scrollTop = scroll; fadeSky(bd); }
  prevRoute = S.route; prevSheet = S.sheet; prevToast = S.toast?.id ?? null;
  if (PRESETS[S.route] && location.hash.slice(1) !== S.route) window.history.replaceState(null, '', `${location.search}#${S.route}`);
  if (resetTimers) after();
  countUp();
  if (S.sheet === 'cmr') { mountCmrGauge(app.querySelector('.cmrh'), () => S.cmrSeen, () => { S.cmrSeen = true; }); // both views: the sheet, or desktop's drawer
    cmrPlay(app.querySelector('.cmrh')?.parentElement, S.cmrFresh); S.cmrFresh = false; }
  if (desk) desk.after(resetTimers);
  else {
    dockShade(); estPlay(); askReveal();
    if (S.route === 'compare') compareEdges();
    if (S.route === 'subsidies') subAfter();
    if (S.route === 'loans' || S.route === 'mine') debtAfter();
    if (S.route === 'mine') { watchEmiEnd(app); dpDelight(app); mountDpTrend(app); }
    if (S.route === 'mine' && S.mineTo) { const to = app.querySelector(`#mine-${S.mineTo}`); S.mineTo = null; if (to) setTimeout(() => to.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }), reduced ? 0 : 420); } // View EMIs from home: after the push settles
    if (S.route === 'home') homeAfter(resetTimers);
  }
  markJump();
}

/* The footer nav lives on the device, not in the screen, so it stays still while screens slide under it. Between the
   platform nav and the Loans nav (Shreya, 12 Dec: "the change of footer should be evident… liquid, like Apple") the
   pill squishes like a drop, the selection stretches across to its new slot, and the old items blur out as the new
   ones blur in. Within one nav, the selection slides with the same stretch. Under reduced motion it simply swaps. */
function liftNav(prev, still) {
  const scr = app.querySelector('.screen'); const nav = scr?.querySelector('.fnav'); if (!nav) return;
  scr.after(...[scr.querySelector('.fnav-fade'), nav].filter(Boolean));
  const at = +nav.dataset.at; const blob = nav.querySelector('.fnav__blob');
  if (!prev) { if (!still) nav.classList.add('is-arriving'); return; }
  if (reduced || (prev.kind === nav.dataset.nav && prev.at === at)) return;
  const x = (i) => `translateX(${i * 100}%)`;
  if (prev.at >= 0 && at >= 0 && prev.at !== at) { // the selection travels and stretches like a drop
    const span = Math.min(Math.abs(at - prev.at), 3);
    blob.animate([{ transform: `${x(prev.at)} scale(1, 1)`, easing: 'cubic-bezier(.5, 0, .7, .6)' },
      { transform: `${x((prev.at + at) / 2)} scale(${1 + span * 0.32}, .84)`, offset: 0.42, easing: 'cubic-bezier(.2, .6, .35, 1)' },
      { transform: `${x(at)} scale(.94, 1.06)`, offset: 0.78, easing: 'ease-out' },
      { transform: `${x(at)} scale(1, 1)` }], { duration: 600, easing: 'linear' });
  } else if (at >= 0) blob.animate([{ transform: `${x(at)} scale(.4)`, opacity: 0 }, { transform: `${x(at)} scale(1)`, opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2, .9, .3, 1.2)' });
  if (prev.kind === nav.dataset.nav) return;
  nav.animate([{ transform: 'scale(1, 1)' }, { transform: 'scale(.96, 1.08)', offset: 0.3 }, { transform: 'scale(1.02, .97)', offset: 0.62 }, { transform: 'scale(1, 1)' }],
    { duration: 620, easing: 'ease-in-out' });
  const ghost = document.createElement('div'); ghost.className = 'fnav__items fnav__ghost'; ghost.setAttribute('aria-hidden', 'true'); ghost.innerHTML = prev.items;
  nav.append(ghost);
  const out = [...ghost.children].map((b, i) => b.animate([{ opacity: 1, filter: 'blur(0)', transform: 'none' }, { opacity: 0, filter: 'blur(6px)', transform: 'translateY(-10px) scale(.78)' }],
    { duration: 260, delay: i * 30, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' }));
  [...nav.querySelector('.fnav__items:not(.fnav__ghost)').children].forEach((b, i) => b.animate([{ opacity: 0, filter: 'blur(6px)', transform: 'translateY(10px) scale(.78)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }],
    { duration: 420, delay: 160 + i * 40, easing: 'cubic-bezier(.2, .9, .3, 1.25)', fill: 'backwards' }));
  Promise.all(out.map((a) => a.finished)).then(() => ghost.remove(), () => ghost.remove());
}

/* Subsidies micro-interactions: the hero figure counts up once per visit (from half, in Crore, so the unit never
   jumps), and the two illustrated cards rise in once as they scroll into view. Nothing moves under reduced motion. */
let subIO = null;
// Debt profile reveal (Shreya, 12 Dec: "a microinteraction when it appears while scrolling"): once the chart is fully in
// view, the donut sweeps in clockwise with a small turn and the total counts up beside it. Once per visit; never on re-render.
let debtIO = null;
function debtAfter() {
  debtIO?.disconnect(); const card = app.querySelector('.lov-debt.is-waiting'); const body = app.querySelector('.body'); if (!card || !body) return;
  debtIO = new IntersectionObserver(([en]) => { if (!en.isIntersecting) return; debtIO.disconnect(); S.debtSeen = true; card.classList.replace('is-waiting', 'is-in');
    const fig = card.querySelector('.lov-debt__sum .fig--xl'); const to = debtTotal(); const t0 = performance.now(); const dur = 900;
    const step = (t) => { if (S.debtSel != null || !fig.isConnected) return; const p = Math.min(1, (t - t0) / dur); fig.textContent = lakhL(to * (0.6 + 0.4 * (1 - (1 - p) ** 3))); if (p < 1) requestAnimationFrame(step); else fig.textContent = lakhL(to); };
    requestAnimationFrame(step); }, { root: body, threshold: 1 });
  debtIO.observe(card.querySelector('.lov-debt__top'));
}
function subAfter() {
  const fig = app.querySelector('[data-crore]');
  if (fig && !S.subCounted && S.ui === 'default') {
    S.subCounted = true;
    if (!reduced) { const to = +fig.dataset.crore; const t0 = performance.now(); const dur = 1100;
      const step = (t) => { const p = Math.min(1, (t - t0) / dur); const e = 1 - (1 - p) ** 3; fig.textContent = p < 1 ? `₹${((to * (0.5 + 0.5 * e)) / 1e7).toFixed(2)} Crore` : crore(to); if (p < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step); }
  }
  subIO?.disconnect();
  const body = app.querySelector('.body'); const els = app.querySelectorAll('.sub-reveal:not(.is-in)');
  if (!els.length || !body) return;
  if (reduced || !('IntersectionObserver' in window)) { els.forEach((el) => { el.classList.add('is-in'); S.subSeen.add(el.dataset.reveal); }); return; }
  subIO = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('is-in'); S.subSeen.add(en.target.dataset.reveal); subIO.unobserve(en.target); } }), { root: body, threshold: 0.35 });
  els.forEach((el) => subIO.observe(el));
}
// Presenter panel: mark the step on screen (the jump list follows the flow, not only the last link clicked).
function currentJump() {
  if (S.route === 'offers') return S.sheet === 'amount' ? 'amount' : S.need ? 'your-amount' : 'offers';
  if (S.route === 'sub-list') return S.listFor && !S.listFor.mine ? 'sub-list-new' : S.listBen === 'Capital' ? 'sub-list-capital' : 'sub-list';
  if (S.sheet === 'cmr') return 'cmr-sheet';
  if (S.route === 'sub-detail' && S.schemeId === 'lean' && !S.sheet) return 'sub-detail-lean';
  if (S.route === 'sub-detail' && S.schemeId === 'agujarat') return S.sheet === 'subBenAll' ? 'sub-ben-all' : S.sheet === 'subBenefit' ? 'sub-ben-ag' : S.sheet === 'subEst' ? 'sub-est-ag' : 'sub-detail-ag';
  if (S.route === 'sub-estimate' && S.estRes && S.estRes.at === 'agujarat') return 'sub-estimate-ag';
  if (S.route === 'sub-detail') return S.sheet === 'subBenefit' ? 'sub-benefit-sheet' : S.sheet === 'subEst' ? (S.estStep ? 'sub-est-details' : 'sub-est-sheet') : S.schemeId && S.schemeId !== 'textile' ? 'sub-detail-other' : S.estRes ? 'sub-detail-est' : 'sub-detail';
  if (S.route === 'subsidies') return S.sheet === 'subRefine' ? 'sub-refine-sheet' : S.sheet === 'subState' ? 'sub-units' : S.sheet === 'subExplore' ? 'sub-explore-sheet' : S.singleGst ? 'sub-single' : S.refine ? (S.subTrade ? 'sub-refined-none' : 'sub-refined') : 'subsidies';
  if (S.route === 'citi') return { kfs: 'kfs', verifying: 'verifying', sanctioned: 'sanctioned', disbursing: 'disbursal', disbursed: 'disbursal' }[S.citi] || 'track';
  if (['nesl', 'nesl-handoff', 'confirming'].includes(S.route)) return 'nesl';
  if (S.route === 'track') return sending() ? 'sending' : 'track';
  return S.route;
}
function markJump() {
  const cur = currentJump();
  document.querySelectorAll('[data-jump]').forEach((a) => { if (a.dataset.jump === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  document.querySelector('.pres')?.sync?.(); // opens the current step's section in the presenter panel
}
document.querySelector('[data-reset]')?.addEventListener('click', () => { location.hash = '#home'; location.reload(); });

/* Presenter panel, tidied and collapsible (Shreya, 13 Dec: "an option to hide/unhide… needs to be neat"; then "Keep
   mobile and desktop switchers on the top. No need for subtext… clean up how the contents are organized coz it's
   overcrowded and hard to navigate"). Built from index.html's markup at load, so step links other sessions add keep
   working. Head: title, reset and hide; the Mobile | Desktop switch under it. Steps: Home as a row, every other group a
   section that opens on click (one at a time, with its step count); the current step's section opens by itself. Hidden, a round button at the far left brings the
   panel back; Shift+P toggles; remembered. The desktop canvas refits to the room. */
(function presPanel() {
  const pres = document.querySelector('.pres'); const stage = document.querySelector('.stage'); if (!pres || !stage) return;
  const KEY = 'opl-pres-hidden';
  const head = pres.querySelector('.pres__head'); head.querySelector('.pres__sub')?.remove();
  const title = head.querySelector('.pres__title');
  const top = document.createElement('div'); top.className = 'pres__top'; title.replaceWith(top); top.append(title);
  const tools = document.createElement('div'); tools.className = 'pres__tools'; top.append(tools);
  const reset = pres.querySelector('[data-reset]');
  if (reset) { reset.className = 'iconbtn iconbtn--ghost iconbtn--sm'; reset.innerHTML = icon('refresh', 16); reset.setAttribute('aria-label', 'Reset prototype'); reset.title = 'Reset prototype'; tools.append(reset); }
  tools.insertAdjacentHTML('beforeend', ui.iconButton({ name: 'sidebar-minimalistic', label: 'Hide steps (Shift+P)', size: 'sm', attrs: { 'data-pres': 'hide' } }));
  const view = pres.querySelector('[data-viewswitch]');
  if (view) { view.querySelector('.pres__label')?.remove(); view.classList.add('pres__view'); head.append(view); }
  const steps = document.createElement('div'); steps.className = 'pres__steps';
  [...pres.children].forEach((n) => { if (n !== head) steps.append(n); });
  pres.append(steps);
  // Each group becomes a section: its label is the toggle, its rows the panel. A one-row group (Home) stays a plain row.
  steps.querySelectorAll(':scope > .pres__group').forEach((g, k) => {
    const label = g.querySelector(':scope > .pres__label'); const rows = [...g.children].filter((n) => n !== label);
    if (g.matches('nav') && rows.length === 1) { label?.remove(); g.classList.add('is-single'); return; }
    const n = g.querySelectorAll('[data-jump]').length; const id = `pres-sec-${k}`;
    const body = document.createElement('div'); body.className = 'pres__items'; body.id = id; rows.forEach((r) => body.append(r));
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pres__sec'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', id);
    btn.innerHTML = `<span>${label?.textContent || ''}</span>${n ? `<span class="pres__count">${n}</span>` : ''}${icon('alt-arrow-down', 16)}`;
    label?.remove();
    g.append(btn, body);
  });
  const open = (g) => steps.querySelectorAll('.pres__sec').forEach((b) => b.setAttribute('aria-expanded', String(b.parentElement === g)));
  steps.addEventListener('click', (e) => { const b = e.target.closest('.pres__sec'); if (!b) return; const was = b.getAttribute('aria-expanded') === 'true';
    steps.querySelectorAll('.pres__sec').forEach((x) => x.setAttribute('aria-expanded', 'false')); b.setAttribute('aria-expanded', String(!was)); });
  let curGroup = null; // the section holding the current step opens when the step moves into it
  pres.sync = () => { const cur = steps.querySelector('[aria-current="step"]'); const g = cur?.closest('.pres__group');
    if (g && g !== curGroup) { curGroup = g; if (g.querySelector(':scope > .pres__sec')) open(g); cur.scrollIntoView({ block: 'nearest' }); } };
  stage.insertAdjacentHTML('afterbegin', `<button type="button" class="pres-show" data-pres="show" aria-label="Show steps (Shift+P)" title="Show steps (Shift+P)">${icon('sidebar-minimalistic', 20)}</button>`);
  const set = (hide, save = true) => {
    document.documentElement.toggleAttribute('data-pres-hidden', hide);
    if (save) { try { localStorage.setItem(KEY, hide ? '1' : '0'); } catch (_) { /* private mode */ } }
    window.dispatchEvent(new Event('resize'));
  };
  let saved = false; try { saved = localStorage.getItem(KEY) === '1'; } catch (_) { /* private mode */ }
  set(saved, false);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-pres]'); if (!b) return;
    set(b.dataset.pres === 'hide'); (b.dataset.pres === 'hide' ? stage.querySelector('.pres-show') : pres.querySelector('[data-pres="hide"]'))?.focus({ preventScroll: true }); });
  document.addEventListener('keydown', (e) => { if (e.shiftKey && e.key === 'P' && !e.target.closest?.('input, textarea, [contenteditable]')) set(!document.documentElement.hasAttribute('data-pres-hidden')); });
})();

function countUp() {
  const el = app.querySelector('[data-count]:not([data-done])'); if (!el || reduced) return;
  el.dataset.done = '1'; const to = +el.dataset.count; const t0 = performance.now(); const dur = 900;
  const fmt = el.dataset.fmt === 'lakh' ? (v) => `₹${Math.round(v / 1e5)} Lakh` : inr; const from = el.dataset.fmt === 'lakh' ? to * 0.4 : 0;
  const step = (t) => { const p = Math.min(1, (t - t0) / dur); el.textContent = fmt(from + (to - from) * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(step); else el.textContent = el.dataset.fmt === 'lakh' ? lakh(to) : inr(to); };
  requestAnimationFrame(step);
}

// Demo timing: lender events arrive on their own, so the flow can be presented without a back office.
function after() {
  if (S.route === 'track' && !S.trackReady && S.ui === 'default') later(() => { S.trackReady = true; render(false); scheduleOffer(); }, 700);
  else if (S.route === 'track') scheduleOffer();
  // The offers follow you only if you saw the wait start on Track and then left. The state starts as "waiting" for every
  // preset, so without this the toast fired on any page 6 s after it opened (seen in a Figma capture of My loans, 16 Dec).
  if (S.route === 'track' && sending()) S.waitSeen = true;
  if (S.route !== 'track' && S.waitSeen && sending() && !awayTimer) awayTimer = setTimeout(arriveAway, reduced ? 0 : 6000);
  if (S.route === 'kfs-doc' && !S.kfsReady && stageOf(S.docFor || 'citi') === 'kfs') later(() => { S.kfsReady = true; prevRoute = null; render(false); }, 1100);
  // Verifying gets a moment of its own (Shreya, 11 Dec: "before one can even absorb that screen it happens"): about 7 s,
  // and never while you're scrolling (it waits for 2 quiet seconds). Then the timeline ticks over to sanctioned, and the
  // celebration sheet follows 1.5 s later so the step is seen completing first.
  // SIDBI verifying on its own platform (lsp) moves on the same way.
  const W = won(); const VER = W === 'sidbi' ? 'lsp' : 'verifying';
  if (S.route === W && stageOf(W) === VER && S.ui === 'default') {
    let lastScroll = 0; app.querySelector('.body')?.addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
    const settle = () => {
      if (S.route !== W || stageOf(W) !== VER || S.sheet) return;
      if (performance.now() - lastScroll < 2000 || document.querySelector('.mi.is-open')) return later(settle, 600); // and not while AI Mitra is open
      S.stage[W] = 'sanctioned'; S.toast = null; render(false); later(() => { if (S.route === W && stageOf(W) === 'sanctioned' && !S.sheet) openSheet('sanctioned'); }, 1500);
    };
    later(settle, 7000);
  }
  if (S.route === 'nesl-handoff') later(() => go('nesl', { replace: true }), 1300);
  if (S.route === 'compare') comparePeek();
  if (S.route === 'confirming') later(() => { const w = won(); S.stage[w] = 'disbursing'; S.route = w; S.sheet = 'signed'; S.toast = null; render(); }, 2200);
}
function scheduleOffer() { if (sending() && S.ui === 'default') later(stepSend, SEND_STEP_MS); }

// Compare: the fixed column casts its edge shadow once lenders scroll under it, and a right fade shows there's more.
// The first time a table overflows, the columns peek left and back once so the sideways scroll is discoverable.
function compareEdges() {
  const cols = app.querySelector('.ctable__cols'); const t = app.querySelector('.ctable'); if (!cols || !t) return;
  t.classList.toggle('is-scrolled', cols.scrollLeft > 2);
  t.classList.toggle('has-more', cols.scrollLeft + cols.clientWidth < cols.scrollWidth - 2);
}
app.addEventListener('scroll', (e) => { if (e.target.classList?.contains('ctable__cols')) compareEdges(); }, { capture: true, passive: true });
let peeked = false;
function comparePeek() {
  compareEdges(); const cols = app.querySelector('.ctable__cols');
  if (peeked || reduced || !cols || cols.scrollWidth <= cols.clientWidth + 2) return;
  peeked = true;
  later(() => { cols.scrollTo({ left: 48, behavior: 'smooth' }); later(() => cols.scrollTo({ left: 0, behavior: 'smooth' }), 520); }, 450);
}

// Sky fades to white as a listing scrolls (Shreya, 11 Dec).
// Sticky sheet dock (Shreya, 12 Dec: "Talk to an expert should be a sticky footer"): a hairline over it only while
// content is scrolled under it, so a short sheet reads as one piece.
function dockShade() { const sh = app.querySelector('.sheet'); if (!sh || !sh.querySelector('.sheet__dock')) return;
  const set = () => sh.classList.toggle('is-under', sh.scrollTop + sh.clientHeight < sh.scrollHeight - 2);
  set(); sh.addEventListener('scroll', set, { passive: true }); }
function fadeSky(body) { const sky = body?.parentElement?.querySelector(':scope > .skytop'); if (sky) sky.style.setProperty('--fade', Math.max(0, 1 - body.scrollTop / 260).toFixed(3)); }
app.addEventListener('scroll', (e) => { if (e.target.classList?.contains('body')) fadeSky(e.target); }, { capture: true, passive: true });

// KFS reading progress: delegated, so it survives re-renders.
app.addEventListener('scroll', (e) => {
  const body = e.target; if (body.id !== 'docbody') return;
  const max = body.scrollHeight - body.clientHeight; const p = max > 0 ? body.scrollTop / max : 1;
  const pages = [...body.querySelectorAll('.page')]; const mid = body.scrollTop + body.clientHeight / 2;
  const cur = pages.findIndex((pg) => pg.offsetTop + pg.offsetHeight > mid);
  app.querySelector('#counter').textContent = `${(cur < 0 ? 3 : cur) + 1} / 4`;
  const bar = app.querySelector('#readbar'); if (bar && !S.kfsRead) bar.style.width = `${Math.round(p * 100)}%`;
  if (p > 0.98 && !S.kfsRead && stageOf(S.docFor || 'citi') === 'kfs') { S.kfsRead = true; render(false); const nb = app.querySelector('#docbody'); nb.scrollTop = nb.scrollHeight; }
}, { capture: true, passive: true });

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act; const id = el.dataset.id;
  if (act === 'scrim' && e.target !== el) return;
  if (el.closest('.lcard') && el.matches('.lcard') && e.target.closest('button, .check, a')) return; // inner controls handle themselves
  switch (act) {
    case 'back': back(); break;
    case 'nav': { const to = el.dataset.to;
      if (['loans', 'offers', 'track', 'mine'].includes(to)) { if (S.route !== to) go(to); } else if (to === 'finance') { if (S.route !== 'home') go('home'); }
      else toast(`${el.textContent.trim()} is outside this prototype`); break; }
    case 'to-offers': S.ui = 'default'; go('offers'); break;
    case 'retry': S.ui = 'loading'; render(false); setTimeout(() => { S.ui = 'default'; S.trackReady = true; render(false); }, 900); break;
    case 'compare': e.preventDefault();
      if (!S.compare.has(id) && S.compare.size >= MAX_COMPARE) { const t = app.querySelector('#ctray'); t?.classList.remove('is-full'); void t?.offsetWidth; t?.classList.add('is-full'); toast('You can compare up to 3 loans'); break; }
      S.compare.has(id) ? S.compare.delete(id) : S.compare.add(id); render(false); break;
    case 'compare-x': S.compare.delete(id); render(false); break;
    case 'compare-add': app.querySelector('.section--after-picks')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); break;
    case 'cat': S.cats.has(id) ? S.cats.delete(id) : S.cats.add(id); render(false); break;
    case 'clear-compare': S.compare.clear(); render(false); break;
    // Compare asks for the amount first when it isn't set, scoped to the lenders being compared, so Compare and Apply
    // both run at it and nobody chooses it twice.
    case 'go-compare': S.picked = new Set(S.compare);
      if (S.need) go('compare'); else { S.applyTo = [...S.compare]; S.amtFor = 'compare'; startAmount(); openSheet('amount'); }
      break;
    case 'uncompare': S.compare.delete(id); S.picked.delete(id); if (S.compare.size < 2) back(); else render(false); break;
    case 'pick': S.picked.has(id) ? S.picked.delete(id) : S.picked.add(id); render(false); break;
    case 'diff': S.diffOnly = !S.diffOnly; render(false); break;
    // Apply: with "your amount" set it goes straight to the confirm step (Change amount is there); otherwise amount first.
    case 'proceed': case 'apply-one': S.applyTo = act === 'proceed' ? [...S.picked] : [id]; S.amtFor = 'apply'; startAmount(); S.consent = false; openSheet(S.need ? 'proceed' : 'amount'); break;
    case 'need': S.amtFor = 'offers'; startAmount(); openSheet('amount'); break;
    case 'need-clear': closeSheet(() => { S.need = null; render(false); }); break;
    case 'amount-next': if (S.amtErr) break;
      if (S.amtFor === 'offers') { closeSheet(() => { S.need = S.amount; render(false); }); break; }
      if (S.amtFor === 'compare') { closeSheet(() => { S.need = S.amount; go('compare'); }); break; }
      S.need = S.amount; S.consent = false; S.sheet = 'proceed'; S.swap = true; render(false); break; // same sheet, next step
    case 'amount-back': S.amount = Math.min(S.amount, amtMax()); S.sheet = 'amount'; S.swap = true; render(false); break; // back a step, the amount kept
    case 'consent': { // in place: a re-render replayed the desktop dialog's entrance on every tick (Shreya, 13 Dec: "flickering when I check and uncheck")
      e.preventDefault(); S.consent = !S.consent;
      setTimeout(() => { // after the click settles, or preventDefault would undo the tick
        app.querySelectorAll('[data-act="consent"]').forEach((c) => { c.checked = S.consent; });
        app.querySelectorAll('[data-act="submit"]').forEach((b) => { b.disabled = !S.consent; });
      }, 0);
      break; }
    case 'submit': busy(el, 700, () => { S.asked = S.amount; price(); S.apps = [...S.applyTo]; S.sending = 0; S.stage = Object.fromEntries(applied().map((x) => [x, 'waiting'])); S.trackReady = true; S.sheet = null; stack.length = 0; stack.push('offers'); go('track', { replace: true }); }); break;
    case 'toast-citi': S.toast = null; go('citi'); break;
    case 'open-citi': case 'open-sidbi': case 'open-bob': case 'open-sbi': case 'open-hsbc': { const who = act.slice(5); if (stageOf(who) === 'sanctioned' && S.route === 'track') go(who, { sheet: 'sanctioned' }); else go(who); break; }
    case 'open-doc': S.docFor = el.dataset.id || 'citi'; S.kfsRead = false; S.kfsAgree = false; S.kfsReady = false; go('kfs-doc'); break;
    case 'open-doc-ro': S.docFor = ALL.includes(S.route) ? S.route : won(); go('kfs-doc'); break;
    case 'kfs-agree': e.preventDefault(); if (S.kfsRead) { S.kfsAgree = !S.kfsAgree; const top = app.querySelector('#docbody').scrollTop; render(false); const nb = app.querySelector('#docbody'); nb.scrollTop = top; nb.dispatchEvent(new Event('scroll')); } break;
    case 'accept-kfs': busy(el, 800, () => {
      stack.pop(); S.sheet = null; S.back = true;
      // the one you accept moves on (SIDBI verifies on its own platform); the others close
      const d = S.docFor || won(); const rest = othersOf(d);
      for (const x of applied()) S.stage[x] = x === d ? (d === 'sidbi' ? 'lsp' : 'verifying') : 'closed';
      S.route = d; render(); toast(rest.length ? `KFS accepted. Your ${andList(rest)} ${rest.length > 1 ? 'applications are' : 'application is'} now closed.` : 'KFS accepted.');
    }); break;
    case 'sanction-sheet': openSheet('sanction'); break;
    case 'to-nesl': closeSheet(() => go('nesl-handoff')); break;
    case 'nesl-next': if (S.nesl < 5) { S.nesl++; render(false); } else go('confirming', { replace: true }); break;
    case 'done-track': closeSheet(() => { stack.length = 0; stack.push('offers'); go('track', { replace: true }); }); break;
    case 'updates': openSheet('updates'); break;
    case 'copy': toast(`${el.dataset.what} copied`); break;
    case 'withdraw': S.withdrawWho = id; openSheet('withdraw'); break;
    case 'confirm-withdraw': closeSheet(() => toast('Withdraw isn’t part of this demo, so nothing changed')); break;
    case 'help': toast('Calling an MSME47 expert is outside this prototype'); break;
    case 'home-loans': if (!S.trackReady) PRESETS.track(); go('loans'); break; // the overview shows applications in progress (as home's Track loans assumes)
    case 'lov-track': go('track'); break;
    case 'home-subsidies': S.subFilter = null; S.subCounted = false; S.subSeen = new Set(); go('subsidies'); break;
    case 'home-loan': go('offers'); break;
    case 'home-track': PRESETS.track(); go('track'); break;
    case 'home-cmr': S.cmrSeen = false; S.cmrFresh = true; S.cmrLift = false; openSheet('cmr'); break;
    case 'cmr-flip': { const li = el.closest('.cfc'); const on = li.classList.toggle('is-flipped'); el.setAttribute('aria-pressed', String(on)); li.querySelector('.cfc__back').setAttribute('aria-hidden', String(!on)); break; } // in place: no re-render
    case 'cmr-why': { const pay = lakhL(CMR_CC.owed - (CMR_LIFT.to / 100) * CMR_CC.limit); const x = { ...lift({ pay, owed: lakhL(CMR_CC.owed), limit: lakhL(CMR_CC.limit).replace('.00 Lakh', ' Lakh'), from: CMR_LIFT.from, to: CMR_LIFT.to, rank: Math.max(1, CMR.rank - 1) }), quote: el.closest('.cins').querySelector('.cins__say').textContent }; if (app.closest('.device--desktop') || app.querySelector('.dsk-drawer-scrim')) closeSheet(() => explain(x)); else explain(x); break; } // the insight's own explanation, not AI Mitra's start screen
    case 'cmr-offers': closeSheet(() => { if (S.route !== 'offers') go('offers'); }); break;
    case 'home-soon': toast('Outside this prototype'); break;
    case 'debt-sel': debtSel(+id); break;
    case 'to-mine': case 'home-debt': go('mine'); break;
    case 'home-emis': S.mineTo = 'loans'; go('mine'); break;
    case 'emi-open': S.emiDraft = emiDraft(); openSheet('emiDates'); break;
    // Debt profile v3 (15 Dec): edit a loan, place an unmatched repayment
    case 'loan-edit': { const l = PORT.LOANS.find((x) => x.id === id); S.rv = null; S.edit = trkDraft(l); openSheet('loanEdit'); break; }
    case 'trk-use': { if (!S.edit) break; const T = TRACK[S.edit.id]; Object.assign(S.edit, { lender: T.guess, kind: T.kind, amt: T.amt, due: T.due, from: T.from }); trkPaint(); break; }
    case 'trk-lender': if (S.edit) { S.edit.lender = id; S.edit.pick = id; const inp = app.querySelector('#trk-lender'); if (inp) inp.value = id; trkPaint(); cbClose(); } break;
    case 'trk-kind': if (S.edit) { S.edit.kind = id; trkPaint(); } break;
    case 'trk-from': if (S.edit) { S.edit.from = id; trkPaint(); } break;
    case 'loan-save': { const d = S.edit; if (!d || !trkOk(d)) break;
      const commit = () => { S.track = { ...S.track, [d.id]: { lender: d.lender.trim(), kind: d.kind, amt: d.kind === 'Varies' ? 0 : d.amt, due: d.due, from: d.from } }; };
      if (S.rv) { commit(); rvStep(); break; }
      busy(el, 500, () => closeSheet(() => { commit(); S.edit = null; render(false); toast(`${LOAN_NAME[d.id]} is now tracked`); })); break; }
    case 'rv-open': { const ids = untracked().map((l) => l.id); if (!ids.length) break; S.rv = { ids, i: 0 }; S.edit = trkDraft(PORT.LOANS.find((l) => l.id === ids[0])); openSheet('loanEdit'); break; }
    case 'rv-skip': rvStep(); break;
    case 'bureau-open': if (!S.bureauFresh) { S.bureau = { step: 'idle', consent: false }; openSheet('bureau'); } break;
    case 'bureau-consent': if (S.bureau) { S.bureau.consent = !S.bureau.consent; render(false); } break;
    case 'bureau-go': if (S.bureau?.consent) { S.bureau.step = 'busy'; render(false); later(() => { S.bureauFresh = true; S.bureau.step = 'done'; render(false); }, reduced ? 0 : 1800); } break;
    case 'unplaced-open': openSheet('unplaced'); break;
    case 'dp-jump': { const to = app.querySelector(`#mine-${id}, #dsk-dp-${id}`); if (to) (to.closest('.dsk-dp') || to).scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }); break; }
    case 'need-later': { const deck = el.closest('.dp-deck'); const cards = deck ? [...deck.children] : []; if (cards.length < 2) break; S.needRot = (S.needRot || 0) + 1;
      cards.forEach((c) => { const p = +c.dataset.pos; const np = p === 0 ? cards.length - 1 : p - 1; c.dataset.pos = Math.min(np, 3); c.toggleAttribute('inert', np !== 0); if (p === 0) c.classList.add('is-leaving'); });
      setTimeout(() => { cards.forEach((c) => c.classList.remove('is-leaving')); deck.querySelector('[data-pos="0"] .btn')?.focus({ preventScroll: true }); }, 320); break; }
    case 'bmr-open': openSheet('bmrInfo'); break;
    case 'stmt-link': toast(`Linking your ${STMT.next} bank statement is outside this prototype`); break;
    case 'due-open': { const open = app.querySelector('#trk-days'); const btn = app.querySelector('#trk-due');
      if (open) { open.remove(); btn.setAttribute('aria-expanded', 'false'); break; }
      btn.closest('.dp-two-f').insertAdjacentHTML('beforeend', dueDays(S.edit?.due)); btn.setAttribute('aria-expanded', 'true'); // floats over the form (Shreya, 16 Dec: "right now it's moving all other elements with it")
      const g = app.querySelector('#trk-days'); (g.querySelector('.is-on') || g.querySelector('button')).focus({ preventScroll: true }); g.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' }); break; }
    case 'due-pick': if (S.edit) { S.edit.due = +id; app.querySelector('#trk-days')?.remove(); const btn = app.querySelector('#trk-due'); btn?.setAttribute('aria-expanded', 'false'); trkPaint(); btn?.focus({ preventScroll: true }); } break;
    case 'loan-view': S.loanView = id; render(false); app.querySelector(`.dsk-vsw [data-id="${id}"]`)?.focus({ preventScroll: true }); break; // desktop My loans: cards or table
    case 'mine-info': { const n = app.querySelector('#mine-note'); if (n) { n.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); n.classList.remove('is-flash'); void n.offsetWidth; n.classList.add('is-flash'); } break; }
    case 'unplaced-yes': closeSheet(() => { S.unplacedDone = true; render(false); toast(`We’ll track ${inr(UNPLACED.amt)} as an EMI from January`); }); break;
    case 'unplaced-no': closeSheet(() => { S.unplacedDone = true; render(false); toast('Got it. We’ll leave it out'); }); break;
    case 'emi-edit': if (S.emiDraft) { S.emiDraft.edit = id || null; S.emiDraft.pick = null; render(false); } break;
    case 'emi-pick': if (S.emiDraft) { S.emiDraft.pick = +id; render(false); } break;
    case 'emi-day-save': { const d = S.emiDraft; if (!d || !d.edit) break; if (d.pick) d.day[d.edit] = d.pick; d.edit = null; d.pick = null; render(false); break; }
    case 'emi-lead': if (S.emiDraft) { S.emiDraft.lead = +id; render(false); } break;
    case 'emi-save': { const d = S.emiDraft; if (!d) break; const n = REMIND.length; const had = !!S.emi;
      busy(el, 600, () => closeSheet(() => { S.emi = { on: new Set(REMIND.map((l) => l.id)), day: { ...d.day }, lead: d.lead }; S.emiDraft = null; render(false); toast(had ? 'Reminders updated' : `${n} reminders set. We’ll message you on WhatsApp ${d.lead} day${d.lead > 1 ? 's' : ''} before each one.`); })); break; }
    case 'emi-off': closeSheet(() => { S.emi = null; S.emiDraft = null; render(false); toast('Reminders turned off'); }); break;
    case 'home-retry': S.ui = 'loading'; render(false); setTimeout(() => { S.ui = 'default'; render(false); }, 900); break;
    case 'home-dot': homeDot(+id); break;
    case 'sub-exit': if (stack.includes('home')) back(); else go('home'); break;
    case 'sub-filter': S.subFilter = id === 'All' || S.subFilter === id ? null : id; S.subFiltered = true; render(false); S.subFiltered = false;
      document.querySelector(`[data-act="sub-filter"][data-id="${id}"]`)?.focus({ preventScroll: true }); break; // the keyboard stays on the chip
    case 'sub-retry': S.ui = 'loading'; render(false); setTimeout(() => { S.ui = 'default'; render(false); }, 900); break;
    case 'sub-scheme': S.schemeId = id; S.benMore = false; go('sub-detail'); break;
    case 'sub-ben-more': S.benMore = !S.benMore; render(false); break;
    // Hero art (layers from Playground 7, 337:29599): a tap bounces the cash and clinks the coins, then the float resumes.
    case 'sub-art': if (reduced) break; el.classList.remove('is-tap'); void el.offsetWidth; el.classList.add('is-tap');
      el.querySelector('.sart__coins')?.addEventListener('animationend', () => { el.classList.add('is-rest'); el.classList.remove('is-tap'); }, { once: true }); break;
    case 'sub-ben-open': S.benId = id; S.benAct = null; if (S.sheet === 'subBenAll') { S.benFrom = 'all'; S.swap = true; S.sheet = 'subBenefit'; S.sheetFull = false; render(false); } else { S.benFrom = null; openSheet('subBenefit'); } break;
    case 'sub-ben-all': S.benQ = ''; S.benFrom = null; S.sheet = 'subBenAll'; S.sheetFull = true; render(false); break;
    case 'ben-all-back': S.swap = true; S.sheet = 'subBenAll'; S.sheetFull = true; render(false); break;
    case 'sub-ben-act': S.benAct = id; render(false); break;
    case 'sub-upto': openSheet('subUpto'); break;
    case 'sub-calc': { const at = S.schemeId || 'textile'; S.estDraft = estCopy(S.est && S.est.at === at ? S.est : estDefault(at)); S.estStep = 0; openSheet('subEst'); break; }
    case 'est-next': S.estStep = 1; S.swap = true; render(false); break;
    case 'est-back': S.estStep = 0; S.swap = true; render(false); break;
    case 'est-go': { el.disabled = true; el.querySelector('span').textContent = 'Working it out';
      setTimeout(() => closeSheet(() => { S.est = estCopy(S.estDraft); S.estRes = estimate(S.est);
        if (S.route === 'sub-estimate') { prevRoute = null; render(false); } else go('sub-estimate'); }), 1100); break; }
    case 'sub-est-view': go('sub-estimate'); break;
    case 'est-edit': S.estDraft = estCopy(S.est || estDefault(S.schemeId)); S.estStep = 1; openSheet('subEst'); break;
    case 'est-pile': if (reduced || !el.querySelector('.epile__b')) break; el.classList.remove('is-tap'); void el.offsetWidth; el.classList.add('is-tap');
      el.querySelector('.epile__b:last-of-type')?.addEventListener('animationend', () => { el.classList.add('is-rest'); el.classList.remove('is-tap'); }, { once: true }); break;
    case 'sub-link': toast(`${id} opens on the official site`); break;
    case 'sub-refine': S.refStep = 0; S.refDraft = S.refine ? [...S.refine] : []; openSheet('subRefine'); break;
    case 'ref-go': if (+id >= 0) { S.refStep = +id; render(false); } break;
    case 'ref-ans': { const q = S.refStep; S.refDraft[q] = id; render(false);
      if (q < REF_Q.length - 1) setTimeout(() => { if (S.sheet === 'subRefine' && S.refStep === q) { S.refStep = q + 1; render(false); } }, 380); break; }
    case 'ref-apply': { el.disabled = true; el.querySelector('span').textContent = 'Matching';
      setTimeout(() => closeSheet(() => { S.refine = S.refDraft.some(Boolean) ? [...S.refDraft] : null; if (!S.listFor || !S.listFor.mine) S.listFor = LIST_DEFAULT();
        const n = matchFor(S.listFor).all.length;
        // Home stays home (Gajendra, 15 Dec): the cards re-deal and the total counts again
        if (S.route === 'subsidies') { S.subCounted = false; S.subFiltered = true; render(false); S.subFiltered = false; toast(n ? `${n} ${n === 1 ? 'scheme matches' : 'schemes match'} your answers` : 'No schemes match your answers'); return; }
        S.critChanged = ['refine'];
        if (S.route === 'sub-list') render(false); else go('sub-list'); toast(`Showing ${n} refined ${n === 1 ? 'match' : 'matches'}`); }), 1200); break; }
    // Clear all answers: back to the unrefined matches, from the banner or the open questions; Undo puts them back
    case 'ref-clear': { const was = S.refine; if (!was) break;
      const clear = () => { S.refine = null; S.refUndo = was;
        if (S.route === 'subsidies') { S.subCounted = false; S.subFiltered = true; render(false); S.subFiltered = false; }
        else { S.critChanged = ['refine']; render(false); }
        toast('Answers cleared', 'ref-undo', 'Undo'); };
      if (S.sheet === 'subRefine') closeSheet(clear); else clear(); break; }
    case 'ref-undo': if (S.refUndo) { S.refine = S.refUndo; S.refUndo = null; S.toast = null; clearTimeout(toastTimer);
      if (S.route === 'subsidies') { S.subCounted = false; S.subFiltered = true; render(false); S.subFiltered = false; } else { S.critChanged = ['refine']; render(false); } } break;
    case 'sub-basis': openSheet('subBasis'); break;
    case 'basis-reset': closeSheet(() => { S.listFor = LIST_DEFAULT(); S.critChanged = ['state', 'sector', 'activity', 'size']; render(false); }); break;
    case 'sub-all': case 'sub-benefit': S.listFor = LIST_DEFAULT(); S.listFilter = null; S.listBen = act === 'sub-benefit' ? id : null; go('sub-list'); break; // your unit; a benefit tag opens it filtered
    case 'list-ben-clear': S.listBen = null; S.listFiltered = true; render(false); S.listFiltered = false; break;
    case 'sub-explore': S.exploreDraft = S.route === 'sub-list' && S.listFor ? { ...S.listFor } : null; openSheet('subExplore'); break;
    case 'sub-find': { const d = S.exploreDraft || { state: 'Maharashtra', sector: 'Manufacturing', activity: 'Textiles', size: 'Medium' };
      closeSheet(() => { S.listFor = { ...d, mine: false }; S.listFilter = null; S.listBen = null; if (S.route === 'sub-list') render(); else go('sub-list'); }); break; }
    case 'crit': S.critKey = id; S.critFor = el.dataset.for || 'list'; if (S.critFor === 'list' && !S.listFor) S.listFor = LIST_DEFAULT(); openSheet('subCrit'); break;
    case 'crit-back': openSheet(S.critFor === 'all' ? 'subCritAll' : 'subExplore'); break;
    case 'crit-all': if (!S.listFor) S.listFor = LIST_DEFAULT(); S.allDraft = { ...S.listFor }; openSheet('subCritAll'); break; // from the chip row or from Edit details
    case 'crit-apply': { const was = S.listFor; const d = { ...S.allDraft }; const moved = Object.keys(d).filter((k) => d[k] !== was[k]);
      closeSheet(() => { if (moved.length) { S.listFor = d; S.listFilter = null; S.critChanged = moved; render(false); } }); break; }
    case 'crit-pick': { const k = S.critKey; el.setAttribute('aria-checked', 'true'); app.querySelectorAll('.pick__row[aria-checked="true"]').forEach((r) => { if (r !== el) r.setAttribute('aria-checked', 'false'); });
      setTimeout(() => { // let the radio fill land before the sheet goes
        if (S.critFor === 'explore') { S.exploreDraft[k] = id; openSheet('subExplore'); return; }
        if (S.critFor === 'all') { S.allDraft[k] = id; openSheet('subCritAll'); return; }
        const was = S.listFor[k]; closeSheet(() => { if (id !== was) { S.listFor = { ...S.listFor, [k]: id }; S.listFilter = null; S.critChanged = [k]; render(false); } }); }, 180); break; }
    case 'sub-loc': S.statePick = S.subState || 'Gujarat'; openSheet('subState'); break;
    case 'state-pick': S.statePick = id; render(false); break;
    case 'state-apply': { const st = S.statePick; const was = S.subState || 'Gujarat';
      closeSheet(() => { if (st && st !== was) { S.subState = st; S.subCounted = false; S.homeCounted = new Set(); render(); toast(`Matched to your ${st} unit`); } }); break; }
    case 'list-filter': S.listFilter = id === 'All' || S.listFilter === id ? null : id; S.listFiltered = true; render(false); S.listFiltered = false; break;
    case 'mitra': toast('AI Mitra is outside this prototype'); break;
    case 'scrim': case 'close-sheet': {
      const was = S.sheet;
      const w = won(); closeSheet(() => { if (was === 'signed' && S.route === w && stageOf(w) === 'disbursing') later(() => { S.stage[w] = 'disbursed'; render(false); later(() => openSheet('received'), 600); }, 3200); });
      break;
    }
    default: break;
  }
});
app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'amt-input') e.target.blur(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && S.sheet) closeSheet(); });

// Review states (Proposed): only visible with ?review or Shift+R.
mountStates([
  { id: 'default', label: 'Default' }, { id: 'loading', label: 'Loading', proposed: true }, { id: 'empty', label: 'Empty (Track)', proposed: true },
  { id: 'error', label: 'Error', proposed: true }, { id: 'offline', label: 'Offline', proposed: true },
], (st) => { S.ui = st; if (prevRoute) render(false); });

setNudge(nudgeOpt);
if (VIEW === 'desktop') desk = (await import(`./desktop.js${/[?&]h=full/.test(location.search) ? `?v=${Date.now()}` : ''}`)).mount( // review shots (&h=full) always load it fresh
  { app, S, L, PICKS, ALL, OFFER, CITI, won, copyOf, doneSubs, applied, othersOf, andList, stageOf, STAGES, SCREENS, SHEETS, PRESETS, inr, lakh, ui, icon,
  go, render, toast, offerCard, compareTray, logo, tag, sk, offline, STATES, CENTRAL, DOCS, kfsRows, kfsPart2, schedule, DONE_SUB, want, waSwitch,
  // Subsidies, for the desktop screens (13 Dec)
  SUB, listTitle, refAnswers, refFacts, refClear, refNoneMsg, amtFig, hasType, benChip, noneLine, subCard, subCardSk, crore, subTotal, subAllN, matchFor, LIST_DEFAULT, unitPlace, critRow, BEN, DETAIL, COMMON_DOCS, schemeById, schemeLogo, benTile, CRIT, REF_Q, estimate, estDefault, estPlay, LONG_LIST, estCfg, askReveal, subAfter,
  // CMR (14 Dec): one gauge for both views, the sheet's data
  cmrGauge, mountCmrGauge, CMR, CMR_FACTORS,
  mlCard, mlParts, mlSplit, BUREAU, HIST_M, histDots, TRACK, mlEntry, stmtLine, mlRing, // My loans: the loan card and the two-part split, shared with desktop (16 Dec)
  // My loans (14 Dec): the shared portfolio, the debt donut and its in-place pick
  PORT, BORROW, FREE, donut, debtText, mitraAsk, itile,
  // Debt profile v3 (15 Dec): one story for both views
  dpFactors, bmrBadge, BMR_SRC, HEALTH, dpDelight, dpGauges, rollFig, oweLakh, dpTrend, mountDpTrend, sending, applied, andList, sendLine, waitCard, untracked, dpSplit, dpSource, dpBureauNote, dpSub, dpTrackHead, dpTrackNote, dpHistKey, dpTable, dpPastDue, dpNeeds, NEEDS, dpEmis, dpLines, dpEnd, watchEmiEnd, ccUse, LOAN_NAME });
// Arriving with applications of your own (saved for this tab), a journey address opens them as they are, not the
// presenter's HDFC Bank and SIDBI demo; the presenter panel's links still set that demo up
const JOURNEY = ['sending', 'track', 'kfs', 'kfs-doc', 'verifying', 'sanctioned', 'nesl', 'disbursal', 'sidbi'];
function openSaved(h) {
  if (!applied().length || !(JOURNEY.includes(h) || ALL.includes(h))) return false;
  S.route = applied().includes(h) ? h : 'track'; S.sheet = null; stack.length = 0; stack.push('home', 'loans', 'offers'); if (S.route !== 'track') stack.push('track'); render(); return true;
}
const h0 = location.hash.slice(1);
if (SAVED_APPS && openSaved(h0)) { /* your own applications */ } else if (h0 && PRESETS[h0]) fromHash(); else render();
