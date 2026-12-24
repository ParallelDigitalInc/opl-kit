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
let desk = null; // the desktop renderer, mounted at the end of this file

/* ---------------- Data ---------------- */
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const lakh = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
const emiOf = (p, rate, months) => { const r = rate / 1200; const f = (1 + r) ** months; return (p * r * f) / (f - 1); };

const L = {
  sidbi: { name: 'SIDBI', type: 'Working capital term loan', img: 'sidbi.webp', upto: 48e5, rate: 8.9, apr: 9.24, fee: 0.5, tenure: 36, collateral: 'Not needed', cover: 'CGTMSE cover', days: '5–7 days', badge: ['Lowest interest', 'success'] },
  citi: { name: 'HDFC Bank', type: 'Working capital loan', img: 'hdfc.svg', upto: 50e5, rate: 9.45, apr: 10.54, fee: 1.5, tenure: 36, collateral: 'Not needed', cover: 'CGTMSE cover', days: '3–4 days', badge: ['Collateral-free', 'success'] },
  bob: { name: 'Bank of Baroda', type: 'Term loan', img: 'bob.webp', upto: 50e5, rate: 9.8, apr: 10.45, fee: 1, tenure: 36, collateral: 'Needed', cover: 'Property or FD', days: '7–10 days', badge: ['Needs collateral', 'warning'] },
  sbi: { name: 'State Bank of India', type: 'Working capital loan', img: 'sbi.webp', upto: 30e5, rate: 10.1, apr: 10.8, fee: 1, tenure: 36, collateral: 'Not needed', cover: 'CGTMSE cover', days: '5–7 days' },
  hsbc: { name: 'HSBC', type: 'Business loan', img: 'hsbc.webp', upto: 20e5, rate: 11.25, apr: 12.6, fee: 2, tenure: 36, collateral: 'Not needed', cover: 'Unsecured', days: '2–3 days' },
};
for (const l of Object.values(L)) l.emi = emiOf(l.upto, l.rate, l.tenure);
const PICKS = ['sidbi', 'citi', 'bob'];
const ALL = ['sidbi', 'citi', 'bob', 'sbi', 'hsbc'];

const AMT = { min: 1e5, step: 5e4 };
const scope = () => (S.amtFor === 'offers' ? ALL : S.applyTo);
const amtMax = () => Math.max(...scope().map((id) => L[id].upto));
const want = (id, n = S.amount) => Math.min(n, L[id].upto); // a lender is asked for no more than its limit
const digits = (n) => Math.round(n).toLocaleString('en-IN');
const clampAmt = (n) => Math.min(Math.max(n, AMT.min), amtMax());

const K = { id: 'citi', cap: 45e5, rate: 9.45, apr: 10.54, months: 36 };
const KS = { id: 'sidbi', cap: 40e5, rate: 8.9, apr: 9.24, months: 36 };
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
  offers: () => { S.compare = new Set(); S.need = null; if (S.factCat) { S.cats.clear(); S.factCat = null; S.dsort = 'rate'; } }, // the full page, not the list a hero fact opened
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
  'sub-refined': () => { S.subFilter = null; S.subCounted = false; S.subSeen = new Set(['refine', 'explore']); S.singleGst = false; S.subTrade = false; S.refine = [...REF_DEMO]; return ['subsidies', null]; },
  'sub-refined-none': () => { S.subFilter = null; S.subCounted = false; S.subSeen = new Set(['refine', 'explore']); S.singleGst = false; S.subTrade = true; S.refine = [...REF_DEMO]; return ['subsidies', null]; },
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
  'cmr-sheet': () => { S.cmrSeen = false; S.cmrFresh = true; S.cmrLift = false; return ['loans', 'cmr']; },
  'sub-est-ag': () => { S.schemeId = 'agujarat'; S.est = null; S.estRes = null; S.estDraft = estDefault('agujarat'); S.estStep = 0; return ['sub-detail', 'subEst']; },
  'sub-estimate-ag': () => { S.schemeId = 'agujarat'; S.est = estDefault('agujarat'); S.est.ben = ['agCapital', 'agInterest', 'agSgst', 'agRent', 'agErp']; S.estRes = estimate(S.est); return ['sub-estimate', null]; },
  'sub-ben-ag': () => { S.schemeId = 'agujarat'; S.benQ = ''; S.benFrom = 'all'; S.benId = 'agErp'; return ['sub-detail', 'subBenefit']; },
  'sub-benefit-sheet': () => { S.schemeId = 'textile'; S.benMore = false; S.benId = 'capital'; S.benAct = null; S.benFrom = null; return ['sub-detail', 'subBenefit']; },
  'sub-list-new': () => { S.listFor = { state: 'Maharashtra', sector: 'Manufacturing', activity: 'Textiles', size: 'Medium', mine: false }; S.listFilter = null; S.listBen = null; return ['sub-list', null]; },
  'sub-refine-sheet': () => { S.refStep = 0; S.refDraft = S.refine ? [...S.refine] : []; return ['subsidies', 'subRefine']; },
  'sub-units': () => { S.subCounted = false; S.singleGst = false; S.statePick = S.subState || 'Gujarat'; return ['subsidies', 'subState']; },
  'sub-explore-sheet': () => { S.exploreDraft = null; return ['subsidies', 'subExplore']; },
  home: () => { S.homeSlide = 0; S.homeEntered = false; S.homeNudged = false; },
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
const hbtn = (name, label, act = 'noop') => `<button type="button" class="hbtn" data-act="${act}" aria-label="${label}">${icon(name, 18)}</button>`;
const help = () => hbtn('headphones-round', 'Talk to an expert', 'help');
const mitraAsk = (q) => `<button type="button" class="lov-ask ${S.askSeen && S.askSeen.has(q) ? 'is-in is-done' : ''}" data-act="mitra" data-ask="${q}" aria-label="Ask AI Mitra: ${q}"><img class="lov-ask__mark" src="../../assets/img/ai-mitra.svg" width="18" height="18" alt=""><span class="grow">${q}</span>${icon('arrow-right', 16)}</button>`;
function askReveal() { // fill + shine when the row is mostly on screen; a re-render shows it already filled
  const rows = app.querySelectorAll('.lov-ask:not(.is-in), .dsk-mitrabar:not(.is-in)'); if (!rows.length) return; S.askSeen ||= new Set(); // desktop's bar reveals the same way
  const seen = (el) => { el.classList.add('is-in'); S.askSeen.add(el.dataset.ask); };
  if (reduced || !('IntersectionObserver' in window)) { rows.forEach((el) => { seen(el); el.classList.add('is-done'); }); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen(e.target); io.unobserve(e.target); } }), { threshold: 0.8 });
  rows.forEach((el) => io.observe(el)); }
const btn = (label, act, o = {}) => ui.button({ label, size: 'md', ...o, attrs: { 'data-act': act, ...(o.attrs || {}) } });
const tag = ([label, tone]) => `<span class="tag ${tone ? `tag--${tone}` : ''}">${label}</span>`;
const itile = (name, tone = '') => `<span class="itile ${tone ? `itile--${tone}` : ''}">${icon(name, 16)}</span>`;
ICONS['case-rupee'] = `<path d="M3.172 7.172C4.015 6.328 5.23 6.092 7.252 6.026L8.752 6.002C9.143 6 9.559 6 10 6H14C14.441 6 14.857 6 15.248 6.002L16.748 6.026C18.77 6.092 19.985 6.328 20.828 7.172C22 8.343 22 10.229 22 14C22 17.771 22 19.657 20.828 20.828C19.657 22 17.771 22 14 22H10C6.229 22 4.343 22 3.172 20.828C2 19.657 2 17.771 2 14C2 10.229 2 8.343 3.172 7.172Z" stroke="currentColor" stroke-width="1.5"/><path d="M12.052 1.25H11.948C11.05 1.25 10.3 1.25 9.706 1.33C9.078 1.414 8.511 1.6 8.056 2.055C7.6 2.511 7.415 3.078 7.33 3.706C7.273 4.132 7.256 5.151 7.252 6.026L8.752 6.002C8.757 5.155 8.771 4.244 8.817 3.905C8.879 3.444 8.986 3.246 9.116 3.116C9.247 2.986 9.444 2.879 9.906 2.817C10.389 2.752 11.036 2.75 12 2.75C12.964 2.75 13.612 2.752 14.095 2.817C14.556 2.879 14.754 2.986 14.884 3.116C15.014 3.246 15.122 3.444 15.184 3.905C15.229 4.244 15.244 5.155 15.248 6.002L16.748 6.026C16.744 5.151 16.728 4.132 16.67 3.706C16.586 3.078 16.4 2.511 15.945 2.055C15.489 1.6 14.922 1.414 14.295 1.33C13.7 1.25 12.951 1.25 12.052 1.25Z" fill="currentColor"/><path d="M11.02 11.222H8.657C8.294 11.222 8 10.949 8 10.611C8 10.274 8.294 10 8.657 10H11.11C11.12 10 11.131 10 11.141 10H14.343C14.706 10 15 10.274 15 10.611C15 10.949 14.706 11.222 14.343 11.222H12.908C13.088 11.534 13.213 11.909 13.253 12.353H14.343C14.706 12.353 15 12.626 15 12.964C15 13.301 14.706 13.575 14.343 13.575H13.139C12.851 14.537 12.125 15.125 11.433 15.463C11.301 15.528 11.169 15.584 11.042 15.632L11.049 15.638C11.66 16.047 12.521 16.521 13.542 16.803C13.89 16.899 14.088 17.239 13.985 17.563C13.882 17.886 13.516 18.071 13.168 17.974C11.963 17.642 10.969 17.09 10.281 16.629C9.936 16.397 9.663 16.185 9.475 16.029C9.381 15.951 9.307 15.887 9.256 15.841C9.231 15.818 9.211 15.8 9.197 15.787L9.18 15.771L9.175 15.766L9.173 15.764L9.172 15.763L9.645 15.339C9.172 15.763 9.172 15.763 9.172 15.763C8.996 15.593 8.941 15.343 9.031 15.122C9.121 14.901 9.339 14.749 9.592 14.73L9.607 14.728C9.622 14.727 9.647 14.724 9.68 14.72C9.745 14.711 9.843 14.696 9.962 14.671C10.203 14.62 10.516 14.531 10.822 14.381C11.182 14.205 11.522 13.955 11.733 13.575H8.657C8.294 13.575 8 13.301 8 12.964C8 12.626 8.294 12.353 8.657 12.353H11.933C11.878 11.964 11.723 11.72 11.568 11.561C11.393 11.382 11.184 11.278 11.02 11.222Z" fill="currentColor" fill-rule="evenodd"/>`;
ICONS['case-rupee-bold'] = `<path d="M3.172 7.172C4.015 6.328 5.23 6.092 7.252 6.026L8.752 6.002C9.143 6 9.559 6 10 6H14C14.441 6 14.857 6 15.248 6.002L16.748 6.026C18.77 6.092 19.985 6.328 20.828 7.172C22 8.343 22 10.229 22 14C22 17.771 22 19.657 20.828 20.828C19.657 22 17.771 22 14 22H10C6.229 22 4.343 22 3.172 20.828C2 19.657 2 17.771 2 14C2 10.229 2 8.343 3.172 7.172Z" fill="currentColor"/><path d="M12.052 1.25H11.948C11.05 1.25 10.3 1.25 9.706 1.33C9.078 1.414 8.511 1.6 8.056 2.055C7.6 2.511 7.415 3.078 7.33 3.706C7.273 4.132 7.256 5.151 7.252 6.026L8.752 6.002C8.757 5.155 8.771 4.244 8.817 3.905C8.879 3.444 8.986 3.246 9.116 3.116C9.247 2.986 9.444 2.879 9.906 2.817C10.389 2.752 11.036 2.75 12 2.75C12.964 2.75 13.612 2.752 14.095 2.817C14.556 2.879 14.754 2.986 14.884 3.116C15.014 3.246 15.122 3.444 15.184 3.905C15.229 4.244 15.244 5.155 15.248 6.002L16.748 6.026C16.744 5.151 16.728 4.132 16.67 3.706C16.586 3.078 16.4 2.511 15.945 2.055C15.489 1.6 14.922 1.414 14.295 1.33C13.7 1.25 12.951 1.25 12.052 1.25Z" fill="currentColor"/><path d="M11.02 11.222H8.657C8.294 11.222 8 10.949 8 10.611C8 10.274 8.294 10 8.657 10H11.11C11.12 10 11.131 10 11.141 10H14.343C14.706 10 15 10.274 15 10.611C15 10.949 14.706 11.222 14.343 11.222H12.908C13.088 11.534 13.213 11.909 13.253 12.353H14.343C14.706 12.353 15 12.626 15 12.964C15 13.301 14.706 13.575 14.343 13.575H13.139C12.851 14.537 12.125 15.125 11.433 15.463C11.301 15.528 11.169 15.584 11.042 15.632L11.049 15.638C11.66 16.047 12.521 16.521 13.542 16.803C13.89 16.899 14.088 17.239 13.985 17.563C13.882 17.886 13.516 18.071 13.168 17.974C11.963 17.642 10.969 17.09 10.281 16.629C9.936 16.397 9.663 16.185 9.475 16.029C9.381 15.951 9.307 15.887 9.256 15.841C9.231 15.818 9.211 15.8 9.197 15.787L9.18 15.771L9.175 15.766L9.173 15.764L9.172 15.763L9.645 15.339C9.172 15.763 9.172 15.763 9.172 15.763C8.996 15.593 8.941 15.343 9.031 15.122C9.121 14.901 9.339 14.749 9.592 14.73L9.607 14.728C9.622 14.727 9.647 14.724 9.68 14.72C9.745 14.711 9.843 14.696 9.962 14.671C10.203 14.62 10.516 14.531 10.822 14.381C11.182 14.205 11.522 13.955 11.733 13.575H8.657C8.294 13.575 8 13.301 8 12.964C8 12.626 8.294 12.353 8.657 12.353H11.933C11.878 11.964 11.723 11.72 11.568 11.561C11.393 11.382 11.184 11.278 11.02 11.222Z" style="fill:var(--colorScheme-primaryContainer)" fill-rule="evenodd"/>`;
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
const sky = (subtle = false) => `<div class="skytop ${subtle === 'soft' ? 'skytop--soft' : subtle ? 'skytop--subtle' : ''}" aria-hidden="true"><i class="cloud cloud--r" style="${drift(106, 702 / 850)}"></i><i class="cloud cloud--l" style="${drift(85, 182 / 682)}"></i></div>`;
const BURST = [[-118, -54, -40], [-96, 18, 25], [-70, -86, 60], [-40, 44, -20], [-20, -100, 35], [24, -96, -30], [48, 40, 15], [74, -78, -55], [98, 14, 40], [120, -46, -15], [-132, -10, 80], [134, -6, -70], [-58, 70, 45], [62, 72, -35]];
const confetti = () => `<div class="ms__burst" aria-hidden="true">${BURST.map(([x, y, r], i) => `<i style="--x:${x}px;--y:${y}px;--r:${r}deg;animation-delay:${420 + (i % 5) * 30}ms"></i>`).join('')}</div>`;
const hero = (inner) => `<div class="sheet__sky" aria-hidden="true"><i class="cloud cloud--sheet-r"></i><i class="cloud cloud--sheet-l"></i></div>
  <div class="ms">${confetti()}<div class="ms__disc">${inner}<span class="ms__shine" aria-hidden="true"></span></div><span class="ms__tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.5 12.5l3.6 3.6 7.4-8.2"/></svg></span></div>`;
const kv = (pairs) => pairs.map(([a, b]) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`).join('');
const sk = (w, h = 12, c = '') => `<span class="sk ${c}" style="width:${w};height:${h}px"></span>`;

function offerCard(id) {
  const l = L[id]; const on = S.compare.has(id); const need = S.need;
  const a = need ? want(id, need) : l.upto; const short = need && l.upto < need;
  const emi = need ? emiOf(a, l.rate, l.tenure) : l.emi;
  return `<article class="lcard ${on ? 'is-picked' : ''}">
    <div class="lcard__head">${logo(id)}${l.badge ? tag(l.badge) : ''}</div>
    <div class="lcard__id"><p class="name">${l.name}</p><p class="sub">${l.type}</p></div>
    <div class="lcard__figs"><div><p class="lbl">${need ? 'Loan amount' : 'Loan up to'}</p><p class="fig">${short ? `<span class="is-short">${lakh(a)}<span class="sr-only">, this lender's limit, less than your ${lakh(need)}</span></span>` : lakh(a)}</p></div><div><p class="lbl">Interest</p><p class="fig">${l.rate.toFixed(2)}%<small>p.a.</small></p></div></div>
    <div class="lcard__rows">${kv([
      ['Tenure', `${l.tenure / 12} years`], ['Est. EMI', `${inr(emi)}/mo`], ['Processing fee', need ? `${inr((a * l.fee) / 100)} · ${l.fee}%` : `${l.fee}%`]])}</div>
    <div class="lcard__acts">${ui.check({ label: 'Compare', checked: on, attrs: { 'data-act': 'compare', 'data-id': id } })}${ui.button({ label: 'Apply now', variant: 'secondary', size: 'sm', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'apply-one', 'data-id': id } })}</div>
  </article>`;
}
const NUDGE_OPTS = ['a', 'a2', 'b'];
let nudgeOpt = new URLSearchParams(location.search).get('nudge') || 'a';
if (!NUDGE_OPTS.includes(nudgeOpt)) nudgeOpt = 'a';
function setNudge(opt) {
  nudgeOpt = opt; localStorage.setItem('opl-nudge', opt);
  document.querySelectorAll('[data-nudge]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.nudge === opt)));
  if (S.route === 'offers' && prevRoute) render(false); // not on boot: rendering here first replaced a deep-link hash with #offers
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-nudge]'); if (b) setNudge(b.dataset.nudge); });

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

/* Detail timeline: all five stages, done → current → upcoming */
const waSwitch = () => `<label class="switch wa"><img class="wa__logo" src="../../assets/img/whatsapp.webp" width="24" height="24" alt=""><span class="wa__t">Get WhatsApp updates</span><input type="checkbox" role="switch" checked data-act="wa"><span class="switch__track"></span></label>`;
const figPanel = (label, value, cells, foot = '') => `<section class="ccard figcard"><div class="skypanel"><p class="lbl">${label}</p><p class="fig--xl">${value}</p></div>
  <div class="figgrid">${cells.map(([l, v]) => `<div><p class="lbl">${l}</p><p class="fig">${v}</p></div>`).join('')}</div>${foot ? `<div class="figcard__foot">${foot}</div>` : ''}</section>`;
const offline = () => (S.ui === 'offline' ? `<div class="section">${ui.banner({ tone: 'warning', title: 'You’re offline', body: 'Showing what we had at 9:41 am. We’ll refresh when you’re back online.' })}</div>` : '');

/* ---------------- Screens ---------------- */

const figW = (v) => `${Math.max((v.match(/\d/g) || []).length, 1) + (v.match(/,/g) || []).length * 0.4 + 0.1}ch`; // commas are narrow
function startAmount() { S.amount = S.need ? Math.min(S.need, amtMax()) : amtMax(); S.amtLast = S.amount; S.amtErr = ''; }
const eligLine = (n) => { const k = ALL.filter((id) => L[id].upto >= n).length; return k === ALL.length ? `All ${k} lenders lend this much` : `${k} of ${ALL.length} lenders lend this much`; };
const pctOf = (n) => ((clampAmt(n) - AMT.min) / (amtMax() - AMT.min)) * 100;
function lenderRow(id, n) {
  const l = L[id]; const a = want(id, n); const capped = n > l.upto;
  const amt = capped ? `<span class="is-short">${lakh(a)}<span class="sr-only">, its limit, less than your ${lakh(n)}</span></span>` : lakh(a);
  return `<div class="lenders__row">${logo(id, 'sm')}<div class="grow"><p class="lenders__name">${l.name}</p><p class="lenders__fig">${amt}</p></div>
    <div class="lenders__emi"><p class="lenders__lbl">Est. EMI · ${l.tenure} months</p><p class="lenders__fig">${inr(emiOf(a, l.rate, l.tenure))}<small>/mo</small></p></div></div>`;
}
const lenderRows = (n) => S.applyTo.map((id) => lenderRow(id, n)).join('');
const PILE_DX = [0, -7, 6, -4];
const pileCount = (n) => Math.min(8, Math.max(1, Math.ceil(n / 10e5)));
const pileB = (i, cls = '') => `<span class="amt-pile__b ${cls}" style="--i:${i};--dx:${PILE_DX[i % 4]}px;--d:${i * 90}ms"><img src="img/money/bundle.webp" alt=""></span>`;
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
app.addEventListener('focusin', (e) => {
  if (e.target.id === 'amt-input') setTimeout(() => { const n = e.target.value.length; e.target.setSelectionRange(n, n); }, 0); });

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

/* HDFC Bank application detail (id stays `citi`: routes, state and presets key on it): one page whose content follows the stage */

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

/* ---------------- Sheets ---------------- */
const SHEETS = {};
SHEETS.amount = amountSheet;
SHEETS.proceed = () => {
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

const CENTRAL = [
  { id: 'lean', name: 'MSME Competitive Lean Scheme', gov: 'Central', upto: 0, pct: '90%', pctOf: 'of consultancy cost', photo: 'photo-lean.webp', logo: 'logo-mcls.webp', key: true },
  { id: 'zed', name: 'ZED Certification Scheme', gov: 'Central', upto: 5e5, photo: 'photo-zed.webp', logo: 'logo-zed.webp' },
  { id: 'pmegp', photo: 'photo-pmegp.webp', name: 'PMEGP · Employment Generation Programme', gov: 'Central', upto: 17.5e5, logo: 'logo-pmegp.webp' }, // stand-in figure
  { id: 'clcss', photo: 'photo-clcss.webp', name: 'Credit Linked Capital Subsidy', gov: 'Central', upto: 15e5, logo: 'logo-clcss.webp' }, // stand-in figure
  { id: 'ramp', photo: 'photo-ramp.webp', name: 'RAMP Technology Upgradation Support', gov: 'Central', upto: 10e5, logo: 'logo-ramp.webp' }, // stand-in figure
  { id: 'mas', photo: 'photo-mas.webp', name: 'Marketing Assistance Scheme', gov: 'Central', upto: 3e5, logo: 'logo-msme.webp' }, // stand-in figure
];
const STATES = {
  Gujarat: { gstin: '24AAB•••1Z5', primary: true, schemes: [
    { id: 'textile', name: 'Gujarat Textile Policy 2024', gov: 'State', upto: 1.2e7, photo: 'photo-textile.webp', logo: 'logo-gujarat.webp', key: true },
    { id: 'agujarat', photo: 'photo-agujarat.webp', name: 'Aatmanirbhar Gujarat Scheme', gov: 'State', upto: 8e6, logo: 'logo-agujarat.webp', key: true }, // stand-in figure
    { id: 'gsolar', photo: 'photo-gsolar.webp', name: 'Gujarat Solar Power Policy 2021', gov: 'State', upto: 25e5, logo: 'logo-gujarat.webp', portal: false } ] }, // stand-in figure
  Maharashtra: { gstin: '27AAB•••1Z3', schemes: [ // stand-in unit, schemes and figures
    { id: 'mhpsi', name: 'Maharashtra Package Scheme of Incentives 2019', gov: 'State', upto: 1e7, photo: 'photo-mhpsi.webp', initials: 'MH', key: true },
    { id: 'mhtex', photo: 'photo-mhtex.webp', name: 'Maharashtra Textile Policy 2023', gov: 'State', upto: 6e6, initials: 'MH', key: true } ] },
  Rajasthan: { gstin: '08AAB•••1Z9', schemes: [ // stand-in unit, schemes and figures
    { id: 'rips', name: 'Rajasthan Investment Promotion Scheme 2024', gov: 'State', upto: 9e6, photo: 'photo-rips.webp', initials: 'RJ', key: true },
    { id: 'rjmsme', photo: 'photo-rjmsme.webp', name: 'Rajasthan MSME Policy 2022', gov: 'State', upto: 2e6, initials: 'RJ', key: true } ] },
};
const allFor = (st) => [...CENTRAL, ...(STATES[st] ? STATES[st].schemes : [])]; // a state with no data yet: central schemes only
const IN_STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
const CRIT = {
  state: { q: 'Where is the unit?', label: 'State' },
  sector: { q: 'Which sector is the unit in?', label: 'Sector', opts: [['Manufacturing', 'Makes or processes goods'], ['Services', 'Provides a service'], ['Trading', 'Buys and sells goods']] },
  activity: { q: 'What does the unit make?', label: 'Activity', opts: ['Textiles', 'Food processing', 'Engineering goods', 'Auto components', 'Chemicals', 'Pharmaceuticals', 'Electronics', 'Plastics and rubber', 'Leather', 'Furniture', 'Paper and packaging', 'Handicrafts'].map((x) => [x, '']) },
  // MSME limits as revised in April 2025 (investment in plant and machinery · annual turnover)
  size: { q: 'What size is the enterprise?', label: 'Enterprise size', opts: [['Micro', 'Investment up to ₹2.5 Crore · turnover up to ₹10 Crore'], ['Small', 'Investment up to ₹25 Crore · turnover up to ₹100 Crore'], ['Medium', 'Investment up to ₹125 Crore · turnover up to ₹500 Crore']] },
};
// Stand-in matching rules until OPL shares the eligibility data: textile policies need a textile unit, PMEGP is for
// micro units, the technology and certification schemes are for manufacturers.
const refOut = (x) => { const r = S.refine; if (!r) return false;
  return (x.id === 'clcss' && r[0] === 'No') || (['ramp', 'gsolar'].includes(x.id) && r[1] === 'No') || (x.id === 'mas' && r[2] === 'No') || (x.id === 'zed' && r[3] === 'No'); };
const fits = (x, f) => f.sector !== 'Trading' && !(f.mine && refOut(x)) && !((/Textile/.test(x.name) && f.activity !== 'Textiles') || (x.id === 'pmegp' && f.size !== 'Micro') || (['zed', 'clcss', 'ramp'].includes(x.id) && f.sector !== 'Manufacturing'));
const showN = (f) => { const n = matchFor(f).all.length; return n ? `Show ${n} ${n === 1 ? 'subsidy' : 'subsidies'}` : 'No subsidies match'; };
const matchFor = (f) => { const all = allFor(f.state).filter((x) => fits(x, f));
  const st = all.find((x) => x.key && x.gov.startsWith('State')) || all.find((x) => x.gov.startsWith('State'));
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
  get benefits() { const all = matchFor(LIST_DEFAULT()).all; return [['settings', 'Capital'], ['sale', 'Interest'], ['gift', 'Other benefits']].map(([i, t]) => [i, t, all.filter((x) => hasType(x, t)).length]); },
};
const schemeLogo = (x, cls) => (x.logo ? `<img class="${cls}" src="img/sub/${x.logo}" alt="">` : `<span class="${cls} slogo--initials" aria-hidden="true">${x.initials}</span>`);
const crore = (n) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} Crore` : lakh(n));
const amtFig = (x) => (x.pct ? `${x.pct}<span class="scard__of">${x.pctOf}</span>` : crore(x.upto));
const SUB_NOTE = 'An estimate from your business profile. The final amount can differ.';
const subTotal = () => matchFor(LIST_DEFAULT()).all.reduce((a, s) => a + s.upto, 0);
const KEY_TAG = 'Key scheme';
// One list everywhere: the key schemes lead, then the rest by amount. Refined, the strongest matches lead instead.
const subOrder = (m) => [...m.keys, ...[...m.others].sort((a, b) => b.upto - a.upto)];
const subCard = (s, i = 0) => `<article class="scard" style="--i:${i}" role="button" tabindex="0" data-act="sub-scheme" data-id="${s.id}" aria-label="${s.name}, ${s.gov.toLowerCase()} scheme${s.key ? `, ${KEY_TAG.toLowerCase()}` : ''}, assistance up to ${s.pct ? `${s.pct} ${s.pctOf}` : crore(s.upto)}">
    <div class="scard__media"><img class="scard__photo ${s.mirror || !s.photo ? 'is-mirror' : ''}" src="img/sub/${s.photo || (s.gov.startsWith('State') ? 'photo-textile.webp' : 'photo-lean.webp')}" alt=""><span class="scard__gov">${s.gov}</span>${s.key ? `<span class="scard__gov scard__key">${KEY_TAG}</span>` : ''}</div>
    <div class="scard__body">${schemeLogo(s, 'scard__logo')}<h3 class="scard__name">${s.name}</h3></div>
    <div class="scard__foot"><div><p class="scard__lbl">Assistance up to</p><p class="scard__fig">${amtFig(s)}</p></div><span class="scard__go" aria-hidden="true">${icon('alt-arrow-right', 20)}</span></div>
  </article>`;
const subCardSk = () => `<div class="scard scard--sk" aria-hidden="true"><div class="scard__media">${sk('100%', 128)}</div><div class="scard__body">${sk('40px', 40, 'sk--c')}${sk('80%', 16)}${sk('55%', 16)}</div><div class="scard__foot"><div class="stack gap-6">${sk('90px', 10)}${sk('120px', 18)}</div></div></div>`;
const refNoneMsg = () => (S.subTrade ? 'Most schemes are for units that make goods or offer services.' : 'Change an answer to see more schemes.');

const benChip = () => (S.listBen ? `<button type="button" class="chip is-selected lbar__ben" data-act="list-ben-clear" aria-label="${S.listBen}. Remove this filter"><span>${S.listBen}</span>${icon('close', 16)}</button>` : '');
const noneLine = () => `No ${[S.listFilter && S.listFilter.toLowerCase(), S.listBen && S.listBen.toLowerCase()].filter(Boolean).join(' ')} schemes for this unit yet.`;
const listTitle = (f) => (!f.mine ? 'Explore subsidies' : S.listBen ? (S.listBen === 'Other benefits' ? 'Other benefits' : `${S.listBen} subsidies`) : S.refine ? 'Refined matches' : 'All subsidies');
const LIST_DEFAULT = () => ({ state: S.subState || 'Gujarat', sector: S.subTrade ? 'Trading' : 'Manufacturing', activity: 'Textiles', size: 'Medium', mine: true });
const UNIT_CITY = { Gujarat: 'Surat', Maharashtra: 'Pune', Rajasthan: 'Jaipur' }; // from the GST registration address
const isMyUnit = (f) => { const d = LIST_DEFAULT(); return ['state', 'sector', 'activity', 'size'].every((k) => f[k] === d[k]); };
const refAnswers = () => (S.refine || []).filter(Boolean).length;
const REF_FACT = ['Term loan', 'New machinery', 'Exporting', 'Patents', 'Hiring', 'Industrial area'];
const refFacts = (max = 4) => { const f = REF_FACT.filter((_, i) => (S.refine || [])[i] === 'Yes'); if (!f.length) return '';
  const more = f.length - Math.min(max, f.length);
  return `<div class="sub-facts" role="group" aria-label="Your answers: ${f.join(', ')}">${f.slice(0, max).map((x) => `<span class="chip chip--sm sub-fact">${x}</span>`).join('')}${more ? `<span class="sub-more">+${more} more</span>` : ''}</div>`; };
const refClear = () => ui.button({ label: 'Clear all', variant: 'link', className: 'btn--link-dark sub-refine__clear', attrs: { 'data-act': 'ref-clear', 'aria-label': 'Clear all answers' } });
/* Your unit's place as one string: the city only for the registered unit */
const unitPlace = (f) => `${isMyUnit(f) && UNIT_CITY[f.state] ? `${UNIT_CITY[f.state]}, ` : ''}${f.state}`;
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
const subLinks = (x) => [x.site !== false && ['global', 'Policy website', 'Read the full policy'], x.portal !== false && ['document-add', 'Application portal', `Apply online on the ${x.gov === 'State' ? 'state' : 'government'} portal`]].filter(Boolean);
const COMMON_DOCS = [['Udyam registration certificate'], ['GST registration certificate']];
const schemeById = (id) => [...CENTRAL, ...Object.values(STATES).flatMap((s) => s.schemes)].find((x) => x.id === id);
const benTile = (k, i) => { const b = BEN[k]; return `<button type="button" class="btile" style="--i:${i}" data-act="sub-ben-open" data-id="${k}"><span class="btile__top"><span class="btile__ic btile__ic--${b.tone}">${icon(b.icon, 24)}</span>${icon('alt-arrow-right', 16)}</span><b>${b.tile}</b><span class="btile__fig"><span class="btile__val">${b.val}</span><span class="btile__unit">${b.unit}</span></span></button>`; };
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
  <p class="sheet__lead">The most this scheme can give a unit, across all its benefits. What you get depends on your investment, your unit’s location and the department’s approval.</p>`;
/* Explore for a new unit: the four answers as chips, each opening its own question */
const EST_BEN = ['capital', 'interest', 'power', 'payroll', 'shg', 'quality', 'energy', 'tech'];
const EST_AMT = ['efci', 'loan', 'kwh', 'shgValue', 'qualCost', 'auditCost', 'equipCost', 'techCost', 'sgstYear', 'rentMonth', 'powerCost', 'erpCost', 'zedCost', 'ictCost', 'patentCost', 'listCost', 'reportCost']; // grouped digits
const EST_COUNT = ['women', 'men', 'shgMembers', 'newEmp'];
const EST_ZERO_OK = ['women', 'men', 'auditCost', 'equipCost']; // one of each pair may be 0
const EST_RULE = { capital: '10–35% of eFCI', interest: '5–7% on term loan', power: '₹1/kWh for 5 years', payroll: 'Up to ₹5,000 per worker a month', shg: 'Up to ₹5,000 per member a month', quality: '50% of certification cost', energy: '75% of audit cost', tech: '65% of technology cost' };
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
SHEETS.subBasis = () => { const f = S.listFor || LIST_DEFAULT(); const mine = isMyUnit(f);
  const rows = [['map-point', 'Unit location', `${mine && UNIT_CITY[f.state] ? `${UNIT_CITY[f.state]}, ` : ''}${f.state}`], ['buildings', 'Sector', f.sector], ['layers-minimalistic', 'Activity', f.activity === 'Textiles' && mine ? 'Textiles · garments and apparel' : f.activity], ['users-group-rounded', 'Enterprise size', f.size]];
  return `<div class="sheet__grab"></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">What your matches are based on</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <p class="sheet__lead">${mine ? 'Taken from your business profile and GST records. Change any of these and your matches update.' : 'You’ve changed these from your business profile. Your matches follow these answers.'}</p>
  <div class="basis">${rows.map(([ic, l, v]) => `<div class="basis__row"><span class="basis__tile">${icon(ic, 20)}</span><span class="basis__txt"><span>${l}</span><b>${v}</b></span></div>`).join('')}</div>
  <div class="stack gap-8">${btn('Edit details', 'crit-all')}${mine ? '' : btn('Go back to my unit', 'basis-reset', { variant: 'secondary' })}</div>
  <p class="sheet__foot">Editing here changes your matches only. Your business profile stays as it is.</p>`; };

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

SHEETS.subState = () => { const cur = S.statePick || S.subState || 'Gujarat'; const names = Object.keys(STATES);
  return `<div class="sheet__grab"></div><div class="sheet__head"><h2 class="sheet__title sheet__title--sm">Which unit should we match schemes to?</h2>${ui.iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close-sheet' } })}</div>
  <p class="lsec__lbl">${names.length} GST registrations</p>
  <div class="pick" role="radiogroup" aria-label="GST-registered units">${names.map((n) => `<button type="button" class="pick__row" role="radio" aria-checked="${n === cur}" data-act="state-pick" data-id="${n}"><span class="pick__txt"><b>${n}${STATES[n].primary ? '<span class="tag">Primary</span>' : ''}</b><span>GSTIN ${STATES[n].gstin}</span></span><span class="pick__radio" aria-hidden="true"></span></button>`).join('')}</div>
  ${btn(cur === (S.subState || 'Gujarat') ? 'Done' : `Show schemes for ${cur}`, 'state-apply')}`; };

const lakhL = (n) => `₹${(n / 1e5).toFixed(2)} Lakh`;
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

const LOAN_NAME = { tl: 'Term loan', wc: 'Working capital loan', cc: 'Cash credit', card: 'Credit card' };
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

const BUREAU = { rank: 2, age: '9 months old', asOn: '25 Mar 2026', dpdOld: 'Feb 2026', fresh: '12 Dec 2026', dpdNew: 'Nov 2026', next: '1 Jan 2027' };
const ACCTS = ['SBI ••4521', 'HDFC ••0098', 'Other account or cash'];
const LENDER_DB = [['State Bank of India', 'Public sector bank', 'sbi.webp', 'sbi'], ['HDFC Bank', 'Private bank', 'hdfc.svg', ''],
  ['SIDBI', 'Development bank', 'sidbi.webp', 'small industries'], ['Bank of Baroda', 'Public sector bank', 'bob.webp', 'bob'],
  ['Punjab National Bank', 'Public sector bank', 'pnb.webp', 'pnb'], ['Indian Bank', 'Public sector bank', '', ''], ['HSBC', 'Private bank', 'hsbc.webp', 'hongkong'],
  ['NABARD', 'Development bank', '', 'national bank for agriculture'], ['SBI Card', 'Credit card company', '', 'sbi card']];
const ACCT_BANK = { SBI: 'State Bank of India', HDFC: 'HDFC Bank' };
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
const histSay = (l) => { const h = histOf(l); if (h.every((x) => x === 'paid')) return 'Paid 4 of 4'; if (h.every((x) => x === 'found')) return '4 found, to confirm';
  return h.map((x, i) => (x === 'part' ? `${HIST_M[i]} in parts` : x === 'check' ? `${HIST_M[i]} unclear` : '')).filter(Boolean).join(' · '); };
const histDots = (l) => `<span class="dp-hist" role="img" aria-label="${HIST_M[0]} to ${HIST_M[3]}: ${histSay(l)}">${histOf(l).map((x) => `<i class="dp-hist__d dp-hist__d--${x}"></i>`).join('')}</span>`;
const trkOk = (d) => !!d.lender.trim() && (d.kind === 'Varies' || d.amt > 0) && d.due >= 1 && d.due <= 31 && !!d.from;
const trkDraft = (l) => { const t = trk(l); const T = TRACK[l.id]; return t ? { id: l.id, ...t } : { id: l.id, lender: T.guess, kind: T.kind, amt: T.amt, due: T.guess ? T.due : 0, from: T.guess ? T.from : '' }; }; // where the statement matched, the form opens filled: the owner confirms or corrects
const trkMissing = (d) => [!d.lender.trim() && 'the lender', d.kind !== 'Varies' && !(d.amt > 0) && 'the amount', !(d.due >= 1 && d.due <= 31) && 'the due day', !d.from && 'the account it’s paid from'].filter(Boolean);
const trkHint = (d) => { const m = trkMissing(d); return m.length ? `Add ${m.length > 1 ? `${m.slice(0, -1).join(', ')} and ${m[m.length - 1]}` : m[0]} to save.` : 'We’ll remind you 3 days before each due date.'; };
const trkMatched = (d) => { const T = TRACK[d.id]; return !!T.guess && d.lender === T.guess && d.amt === T.amt && d.due === T.due && d.from === T.from; };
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

const bmrBadge = (word = 'Excellent', size = '', state = '') => `<div class="bmr ${size ? `bmr--${size}` : ''} ${state}" role="img" aria-label="BMR 1, ${word.toLowerCase()}"><span class="bmr__badge"><span class="bmr__crop bmr__crop--mono"><img src="img/bmr/hex.webp" alt=""></span><span class="bmr__crop bmr__crop--col"><img src="img/bmr/hex.webp" alt=""></span><span class="bmr__shine"></span><img class="bmr__n" src="img/bmr/1.svg" alt=""><span class="bmr__w">BMR</span></span><span class="bmr__pill">${word}</span></div>`;
const GAUGES = () => [
  ['check-circle', 'On-time payments', 'Good', 'ok', 11 / 12, '11 of 12 on time'], // one of the last twelve is unclear (Working capital loan 1, Nov): the page can't say 100% beside it
  ['card', 'Credit use', 'Moderate', 'mid', lineUse() / 100, `${lineUse()}% used`],
  ['magnifer', 'New enquiries', 'Low', 'ok', 0.2, `${HEALTH.enquiries} in 90 days`],
];
const dpBmrCard = () => `<button type="button" class="dp-gauge dp-gauge--bmr" data-act="bmr-open" aria-label="Your BMR is 1, excellent. Score breakdown">
  <span class="dp-gauge__badge" aria-hidden="true">${bmrBadge('Excellent', '', S.bmrSeen ? '' : 'is-pending')}</span>
  <span class="dp-gauge__txt"><span class="dp-gauge__t">Your BMR</span><span class="dp-gauge__v">Excellent</span><span class="dp-gauge__s">1 on a scale of 1 to 10</span></span>
  <span class="dp-gauge__go"><span>View</span>${icon('alt-arrow-right', 14)}</span></button>`;
const dpGauges = (withBmr = false) => `<div class="dp-gauges ${S.gaugesSeen ? 'is-in' : 'is-pending'}">${withBmr ? dpBmrCard() : ''}${GAUGES().map(([ic, t, v, tone, f, sub]) => `<button type="button" class="dp-gauge dp-gauge--${tone}" data-act="bmr-open" aria-label="${t}: ${v}, ${sub}. Score breakdown">
  <span class="dp-gauge__arc" aria-hidden="true"><svg viewBox="0 0 88 48" width="88" height="48"><path class="dp-gauge__track" d="M6 44 A38 38 0 0 1 82 44" pathLength="100"/><path class="dp-gauge__fill dp-tone--${tone}" d="M6 44 A38 38 0 0 1 82 44" pathLength="100" style="--f:${Math.round(f * 100)}"/></svg><span class="dp-gauge__i">${icon(ic, 18)}</span></span>
  <span class="dp-gauge__txt"><span class="dp-gauge__t">${t}</span><span class="dp-gauge__v dp-tone--${tone}">${v}</span><span class="dp-gauge__s">${sub}</span></span>
  <span class="dp-gauge__go"><span>View</span>${icon('alt-arrow-right', 14)}</span></button>`).join('')}</div>`;
const oweLakh = () => `₹${(PORT.owed / 1e5).toFixed(2)} Lakh`;
// The hero figure rolls into place digit by digit, once per visit (reduced motion: it just reads)
const rollFig = (txt) => (S.oweCounted || reduced ? txt : `<span class="sr-only">${txt}</span><span class="dp-rollfig" aria-hidden="true">${[...txt].map((ch, i) => (/\d/.test(ch)
  ? `<span class="dp-roll" style="--d:${ch};--i:${i}"><span>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</span></span>` : `<span>${ch === ' ' ? '&nbsp;' : ch}</span>`)).join('')}</span>`);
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

function watchEmiEnd() {} // nothing to mount now; kept for the desktop mount's call
 

SHEETS.loanEdit = () => { const d = S.edit; const l = PORT.LOANS.find((x) => x.id === d.id); const T = TRACK[l.id]; const done = !!trk(l); const rv = S.rv;
  const dpd = '0'; const dpdFoot = `<p class="dp-fig3__foot">Days past due as your lender reported in ${S.bureauFresh ? BUREAU.dpdNew : BUREAU.dpdOld}.</p>`;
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

const REMIND = LOANS.filter((l) => l.day); // EMIs and the card's bill
const LEADS = [1, 2, 3];
function emiDraft() { const s = S.emi; return { day: { ...(s ? s.day : Object.fromEntries(REMIND.map((l) => [l.id, l.day]))) }, lead: s ? s.lead : 2, edit: null, pick: null }; }
const emiWhat = (l) => (l.emi ? inr(l.emi) : `${inr(l.owed)} bill`);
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
const debtTotal = () => BORROW.reduce((a, b, i) => (i === FREE ? a : a + b[2]), 0);
const debtText = (k) => { const t = debtTotal();
  if (k == null) return ['Total outstanding', lakhL(t)];
  const [n, c, v] = BORROW[k]; if (k === FREE) return [`${n} · not drawn`, lakhL(v)];
  return [`${n}${c > 1 ? ` (${c})` : ''} · ${Math.round((v / t) * 100)}% of debt`, lakhL(v)]; }; // two lines in both states, so nothing jumps
function debtSel(k) { // update in place so the sweep doesn't replay and the swap can animate
  S.debtSel = S.debtSel === k ? null : k; const card = app.querySelector('.lov-debt'); if (!card) return;
  const sel = S.debtSel; card.classList.toggle('has-sel', sel != null);
  card.querySelectorAll('.lov-donut path').forEach((p) => p.classList.toggle('is-on', +p.dataset.id === sel));
  card.querySelectorAll('.lov-row').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.id === sel)));
  const sum = card.querySelector('.lov-debt__sum'); const [l, f] = debtText(sel);
  sum.querySelector('.lbl').textContent = l; sum.querySelector('.fig--xl').textContent = f;
  if (!reduced) { sum.classList.remove('is-swap'); void sum.offsetWidth; sum.classList.add('is-swap'); }
}
const CMR = { rank: 2, word: 'Excellent', updated: '25 Sep 2026', angle: 31.8 };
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
  ['Paid on time', '24 of 24', 'good', 'Every EMI paid on time in the last 2 years.'],
  ['Cash credit use', '54%', 'look', 'Lenders like to see under 30% of your limit in use.'],
  ['Credit card use', '24%', 'good', 'Under 30% of your card limits.'],
  ['Credit mix', 'Balanced', 'good', 'Term loans and a credit line, both handled well.'],
];
const CMR_TONE = { good: ['Good', 'good'], look: ['Needs a look', 'look'] };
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

const LENDER_IMG = Object.fromEntries(LENDER_DB.filter((x) => x[2]).map(([n, , f]) => [n, f]));
// One card a loan. Until the owner confirms it, the lender mark and the EMI carry a small "?": amber where the bank
// statement matched (to confirm), grey where it found nothing. The due tag shows only where the day is known and says
// what is due on a credit line (interest, bill). `wide` is desktop's card: the same parts in two rows (desktop.js).
const lakS = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
const mlParts = (l) => {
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
    [`${HIST_M[0]}–${HIST_M[3]} payments`, `${histDots(l).replace('class="dp-hist"', 'class="dp-hist dp-hist--sm"')}${ok === h.length ? `<span>${ok} ${word}</span>` : `<span class="ml-warn">${h.length - ok} to check</span>`}`]];
  const label = t ? 'Edit details' : 'Review lender';
  return { t, T, who, nm, mark, tone, sub, due, emiQ, figs, rows, label, h, ok, pay: rows[2][1], dueDay: known ? (today ? 'Today' : dueOn(day)) : '', dueWhat: l.emi ? '' : T.kind === 'Varies' ? 'bill' : 'interest', today };
};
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
const STMT = { till: '30 Nov 2026', next: 'December' };

/* Home behaviour (from the old prototype): carousel dots + parallax, count-up per slide, stack cycle, nudge, mouse drag */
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

/* ---------------- Render ---------------- */
let prevRoute = null; let prevSheet = null; let prevToast = null;
function render(resetTimers = true) {
  if (!desk) return; // desktop.js is still on its way: the first draw comes right after it
  if (resetTimers) clearTimers();
  saveApps();
  const swapH = S.swap ? app.querySelector('.sheet')?.offsetHeight || 0 : 0; // a step swap animates from this height
  const still = !resetTimers && prevRoute === S.route;
  const scroll = still && app.querySelector('.body')?.scrollTop;
  let html = desk.screen(S.route);
  const kind = still ? null : moveKind; moveKind = null;
  if (still) html = html.replace('class="screen', 'class="screen is-still');
  else if (document.documentElement.dataset.vt) html = html.replace('class="screen', 'class="screen is-vt'); // the view transition moves it; no second fade after
  else if (kind === 'tab') html = html.replace('class="screen', 'class="screen is-tab');
  const t = S.toast ? `<div class="toast-app ${prevToast === S.toast.id ? 'is-still' : ''}" role="status">${itile('check-circle')}<span>${S.toast.text}</span>${S.toast.act ? `<button type="button" data-act="${S.toast.act}">${S.toast.label || 'View'}</button>` : ''}</div>` : '';
  const sh = S.sheet ? desk.overlay(S.sheet) : '';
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
  desk.after(resetTimers);
  markJump();
}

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
  if (S.route === 'track' && sending()) S.waitSeen = true;
  if (S.route !== 'track' && S.waitSeen && sending() && !awayTimer) awayTimer = setTimeout(arriveAway, reduced ? 0 : 6000);
  if (S.route === 'kfs-doc' && !S.kfsReady && stageOf(S.docFor || 'citi') === 'kfs') later(() => { S.kfsReady = true; prevRoute = null; render(false); }, 1100);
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
    case 'consent': {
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
      btn.closest('.dp-two-f').insertAdjacentHTML('beforeend', dueDays(S.edit?.due)); btn.setAttribute('aria-expanded', 'true');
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
document.addEventListener('opl:asked', () => { if (S.sheet) { S.sheet = null; S.sheetFull = false; render(false); } }); // AI Mitra asked from a drawer (js/shell.js): it closes at once
app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'amt-input') e.target.blur(); if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && S.sheet) closeSheet(); });

// Review states (Proposed): only visible with ?review or Shift+R.
mountStates([
  { id: 'default', label: 'Default' }, { id: 'loading', label: 'Loading', proposed: true }, { id: 'empty', label: 'Empty (Track)', proposed: true },
  { id: 'error', label: 'Error', proposed: true }, { id: 'offline', label: 'Offline', proposed: true },
], (st) => { S.ui = st; if (prevRoute) render(false); });

setNudge(nudgeOpt);
desk = (await import(`./desktop.js${/[?&]h=full/.test(location.search) ? `?v=${Date.now()}` : ''}`)).mount( // review shots (&h=full) always load it fresh
  {
    app, S, L, PICKS, ALL, OFFER, CITI, won, copyOf, doneSubs, applied, othersOf, andList, stageOf, STAGES, SHEETS, PRESETS, inr, lakh, ui, icon, go,
    render, toast, offerCard, compareTray, logo, tag, sk, offline, STATES, CENTRAL, DOCS, kfsRows, kfsPart2, schedule, want, waSwitch, SUB, listTitle,
    refAnswers, refFacts, refClear, refNoneMsg, amtFig, hasType, benChip, noneLine, subCard, subCardSk, crore, subTotal, subOrder, KEY_TAG, subLinks,
    SUB_NOTE, matchFor, LIST_DEFAULT, unitPlace, BEN, DETAIL, COMMON_DOCS, schemeById, schemeLogo, benTile, CRIT, REF_Q, estimate, estDefault,
    estPlay, LONG_LIST, estCfg, askReveal, subAfter, cmrGauge, mountCmrGauge, mlParts, BUREAU, mlEntry, mlRing, PORT, bmrBadge, dpDelight, dpGauges,
    rollFig, oweLakh, sending, waitCard, untracked, dpBureauNote, watchEmiEnd,
  });
// Arriving with applications of your own (saved for this tab), a journey address opens them as they are, not the
// presenter's HDFC Bank and SIDBI demo; the presenter panel's links still set that demo up
const JOURNEY = ['sending', 'track', 'kfs', 'kfs-doc', 'verifying', 'sanctioned', 'nesl', 'disbursal', 'sidbi'];
function openSaved(h) {
  if (!applied().length || !(JOURNEY.includes(h) || ALL.includes(h))) return false;
  S.route = applied().includes(h) ? h : 'track'; S.sheet = null; stack.length = 0; stack.push('home', 'loans', 'offers'); if (S.route !== 'track') stack.push('track'); render(); return true;
}
const h0 = location.hash.slice(1);
if (SAVED_APPS && openSaved(h0)) { /* your own applications */ } else if (h0 && PRESETS[h0]) fromHash(); else render();
