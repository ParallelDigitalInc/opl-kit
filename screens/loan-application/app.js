// Finance Hub · Loan application flow (mobile prototype).
// Flow (Figma "Loan Application Process", refreshed 11 Dec):
// offers → compare → proceed sheet → sending (4 states) → track applications
// → Citi approved (sheet) → review KFS → KFS document → sanction steps (sheet) → NeSL (6, third party)
// → confirming → signed (sheet) → disbursal → money received (sheet).  Side path: SIDBI verifying + updates.
import * as ui from '../../js/ui.js';
import { icon } from '../../js/icons.js';
import { init } from '../../js/core.js';

init();
const app = document.getElementById('app');

/* ---------------- Data ---------------- */
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const lakh = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
const emiOf = (p, rate, months) => { const r = rate / 1200; const f = (1 + r) ** months; return (p * r * f) / (f - 1); };

const L = {
  sidbi: { name: 'SIDBI', type: 'Working capital term loan', img: 'sidbi.png', upto: 48e5, rate: 8.9, apr: 9.24, fee: 0.5, tenure: 36, collateral: 'Not needed', cover: 'CGTMSE cover', days: '5–7 days', kind: 'Government', badge: ['Lowest interest', 'success'] },
  citi: { name: 'Citi Bank', type: 'Working capital loan', img: 'citi.png', upto: 50e5, rate: 9.45, apr: 10.54, fee: 1.5, tenure: 36, collateral: 'Not needed', cover: 'CGTMSE cover', days: '3–4 days', kind: 'Bank', badge: ['Collateral-free', 'success'] },
  bob: { name: 'Bank of Baroda', type: 'Term loan', img: 'bob.png', upto: 50e5, rate: 9.8, apr: 10.45, fee: 1, tenure: 36, collateral: 'Needed', cover: 'Property or FD', days: '7–10 days', kind: 'Bank', badge: ['Needs collateral', 'warning'] },
  ubi: { name: 'Union Bank of India', type: 'Working capital loan', upto: 30e5, rate: 10.1, apr: 10.8, fee: 1, tenure: 36, collateral: 'Not needed', cover: 'CGTMSE cover', days: '5–7 days', kind: 'Bank' },
  tata: { name: 'Tata Capital', type: 'Business loan', upto: 20e5, rate: 11.25, apr: 12.6, fee: 2, tenure: 36, collateral: 'Not needed', cover: 'Unsecured', days: '2–3 days', kind: 'NBFC' },
};
for (const l of Object.values(L)) l.emi = emiOf(l.upto, l.rate, l.tenure);
const PICKS = ['sidbi', 'citi', 'bob'];
const ALL = ['sidbi', 'citi', 'bob', 'ubi', 'tata'];

// Citi final offer (KFS): ₹45 Lakh at 9.45% for 36 months.
const K = { amount: 45e5, rate: 9.45, apr: 10.54, months: 36, fee: 67500 };
K.emi = Math.round(emiOf(K.amount, K.rate, K.months)); // 1,44,043
K.interest = K.emi * K.months - K.amount; // 6,85,548
K.net = K.amount - K.fee; // 44,32,500
K.repay = K.amount + K.interest; // 51,85,548

/* ---------------- State and routing ---------------- */
const S = {
  route: 'offers', back: false, sheet: null,
  compare: new Set(), applyTo: ['citi', 'sidbi'], picked: new Set(['citi', 'sidbi']), diffOnly: false,
  consent: false, sending: 0,
  citi: 'verifying', // verifying → approved → kfs-accepted → signed → disbursing → received
  kfsRead: false, kfsAgree: false, nesl: 0, toast: null,
};
const stack = [];
let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

function go(route, { sheet = null, replace = false } = {}) {
  if (!replace && S.route !== route) stack.push(S.route);
  S.route = route; S.sheet = sheet; S.back = false; S.toast = null;
  render();
}
function back() { S.route = stack.pop() || 'offers'; S.sheet = null; S.back = true; S.toast = null; render(); }
function sheet(name) { S.sheet = name; render(false); }

// Presenter jump links (#route) set up the state each step needs.
const PRESETS = {
  offers: () => { S.compare = new Set(); },
  compare: () => { S.compare = new Set(['citi', 'sidbi']); },
  sending: () => { S.applyTo = ['citi', 'sidbi']; },
  track: () => { S.citi = 'verifying'; },
  approved: () => { S.citi = 'approved'; return ['track', 'approved']; },
  kfs: () => { S.citi = 'approved'; },
  'kfs-doc': () => { S.citi = 'approved'; S.kfsRead = false; S.kfsAgree = false; },
  nesl: () => { S.citi = 'kfs-accepted'; S.nesl = 0; },
  disbursal: () => { S.citi = 'disbursing'; },
  sidbi: () => {},
};
window.addEventListener('hashchange', fromHash);
function fromHash() {
  const h = location.hash.slice(1); if (!PRESETS[h]) return;
  const r = PRESETS[h]() || [h, null];
  stack.length = 0; if (r[0] !== 'offers') stack.push('offers');
  S.route = r[0]; S.sheet = r[1]; S.back = false; render();
}

/* ---------------- Building blocks ---------------- */
const status = () => `<div class="status" aria-hidden="true"><span>9:41</span><span class="status__icons"><i></i><i></i><i></i></span></div>`;
const logo = (id, size = '') => (L[id].img ? `<img class="logo ${size && `logo--${size}`}" src="img/${L[id].img}" alt="">` : ui.avatar({ name: L[id].name, size: size === 'sm' ? 'sm' : 'md', accent: 'auto' }).replace('class="avatar', `class="logo ${size && `logo--${size}`} avatar`));
const back$ = (variant = 'ghost') => ui.iconButton({ name: 'arrow-left', label: 'Back', variant, attrs: { 'data-act': 'back' } });
const help$ = (variant = 'ghost') => ui.iconButton({ name: 'headphones-round', label: 'Talk to an expert', variant, attrs: { 'data-act': 'help' } });
const mitra = (cls = '') => ui.aiMitra().replace('class="ai-mitra"', `class="ai-mitra ${cls}" data-act="mitra"`);
const btn = (label, act, o = {}) => ui.button({ label, size: 'md', ...o, attrs: { 'data-act': act, ...(o.attrs || {}) } });
const fnav = (cur) => `<nav class="fnav glass-nav" aria-label="Loans">${[
  ['overview', 'Overview', 'widget-6'], ['offers', 'Offers', 'sale-square'], ['track', 'Applications', 'document-text'], ['loans', 'My loans', 'banknote-2'],
].map(([r, l, i]) => `<button type="button" data-act="nav" data-to="${r}"${r === cur ? ' aria-current="page"' : ''}>${icon(i, 20)}<span>${l}</span></button>`).join('')}</nav>`;
const sky = (subtle = false) => `<div class="skytop sky sky--clouds ${subtle ? 'skytop--subtle' : ''}" aria-hidden="true"></div>`;
const trust = () => `<footer class="trust"><span class="trust__seal">${icon('shield-check', 24)}</span><p class="trust__line">Built for the MSMEs of Bharat</p><p class="meta">Made with care in India</p></footer>`;
const confetti = () => `<div class="confetti" aria-hidden="true">${[[18, 22, -20], [72, 12, 25], [84, 58, -35], [12, 70, 40], [26, 46, 10], [78, 80, -15], [62, 30, 50], [36, 84, -45], [90, 34, 15]].map(([x, y, r], i) => `<i style="left:${x}%;top:${y}%;transform:rotate(${r}deg);animation-delay:${i * 40}ms"></i>`).join('')}</div>`;
const hero = (inner) => `<div class="hero">${confetti()}<div class="hero__ring"><div class="hero__core">${inner}<span class="hero__tick">${icon('check-circle', 16)}</span></div></div></div>`;
const tile = (name, tone = '', lg = false) => `<span class="tile ${tone && `tile--${tone}`} ${lg ? 'tile--lg' : ''}">${icon(name, 16)}</span>`;

function offerCard(id, { inPicks = false } = {}) {
  const l = L[id]; const on = S.compare.has(id);
  return `<article class="card offer ${on ? 'is-picked' : ''}">
    <div class="offer__top">${logo(id)}${l.badge ? ui.badge({ label: l.badge[0], tone: l.badge[1] }) : ''}</div>
    <div><p class="name">${l.name}</p><p class="meta">${l.type}</p></div>
    <div class="offer__figs"><div><p class="lbl">Loan up to</p><p class="fig">${lakh(l.upto)}</p></div><div><p class="lbl">Interest</p><p class="fig">${l.rate.toFixed(2)}%<small>p.a.</small></p></div></div>
    <div class="stack gap-6">
      <div class="kv"><span>Tenure</span><b>${l.tenure / 12} years</b></div>
      <div class="kv"><span>Est. EMI</span><b>${inr(l.emi)}/month</b></div>
      <div class="kv"><span>Processing fee</span><b>${l.fee}%</b></div>
    </div>
    <div class="offer__foot">${ui.check({ label: 'Compare', checked: on, attrs: { 'data-act': 'compare', 'data-id': id } })}${ui.button({ label: 'Apply now', variant: 'secondary', size: 'sm', iconRight: 'alt-arrow-right', attrs: { 'data-act': 'apply-one', 'data-id': id } })}</div>
  </article>`;
}

/* ---------------- Screens ---------------- */
const SCREENS = {};

SCREENS.offers = () => `
  <section class="screen ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky">${back$('raised')}<h1 class="hdr__title">Loan offers</h1>${ui.iconButton({ name: 'bell', label: 'Notifications', variant: 'raised' })}${help$('raised')}</header>
    <div class="body on-sky">
      <h2 class="section__title pad">Top 3 picks</h2>
      <div class="picks">${PICKS.map((id) => offerCard(id, { inPicks: true })).join('')}</div>
      <div class="section">
        <h2 class="section__title">All offers (${ALL.length})</h2>
        <div class="chiprow">${ui.chip({ label: 'Filters', iconLeft: 'tuning-2', size: 'sm', attrs: { 'data-static': '' } })}${ui.chip({ label: 'Lowest interest', iconLeft: 'sort', size: 'sm', selected: true, attrs: { 'data-static': '' } })}${ui.chip({ label: 'Working capital', size: 'sm', attrs: { 'data-static': '' } })}${ui.chip({ label: 'Collateral-free', size: 'sm', attrs: { 'data-static': '' } })}</div>
        ${ALL.map((id) => offerCard(id)).join('')}
      </div>
      ${trust()}
      <div class="spacer-nav"></div>
    </div>
    ${S.compare.size ? `<div class="tray"><div class="grow"><p class="body-m">${S.compare.size} selected</p><button type="button" class="meta c-link" data-act="clear-compare">Clear</button></div>${btn(S.compare.size < 2 ? 'Pick one more' : `Compare ${S.compare.size}`, 'go-compare', { disabled: S.compare.size < 2 })}</div>` : `${mitra()}${fnav('offers')}`}
  </section>`;

SCREENS.compare = () => {
  const ids = [...S.compare].length >= 2 ? [...S.compare] : ['citi', 'sidbi'];
  const n = ids.length; const colw = n <= 2 ? 131 : 112;
  const best = (key, low = true) => { const v = ids.map((i) => L[i][key]); const t = low ? Math.min(...v) : Math.max(...v); return new Set(v.every((x) => x === v[0]) ? [] : ids.filter((i) => L[i][key] === t)); };
  const rows = [
    { label: 'Lender', h: 72, cell: (id) => `<div class="stack">${logo(id, 'sm')}<span>${L[id].name}</span></div><button type="button" class="cell-x" aria-label="Remove ${L[id].name}" data-act="uncompare" data-id="${id}">${icon('close-circle', 16)}</button>`, cls: 'cell--lender' },
    { label: 'Loan type', cell: (id) => L[id].type, same: ids.every((i) => L[i].type === L[ids[0]].type) },
    { label: 'Loan amount', cell: (id) => `Up to ${lakh(L[id].upto)}`, best: best('upto', false) },
    { label: 'Interest', sub: 'Floating, RBLR-linked', cell: (id) => `${L[id].rate.toFixed(2)}% p.a.`, best: best('rate') },
    { label: 'APR', sub: 'Yearly cost incl. fees', cell: (id) => `${L[id].apr.toFixed(2)}%`, best: best('apr') },
    { label: 'Tenure', cell: (id) => `${L[id].tenure / 12} years`, same: true },
    { label: 'Est. EMI', sub: 'Per month, at the full amount', cell: (id) => inr(L[id].emi), best: best('emi') },
    { label: 'Processing fee', sub: 'One time, incl. GST', cell: (id) => `${L[id].fee}%`, best: best('fee') },
    { label: 'Collateral', cell: (id) => `${L[id].collateral}<small>${L[id].cover}</small>` },
    { label: 'Money in', sub: 'Estimate, after signing', cell: (id) => L[id].days, best: new Set(['citi'].filter((i) => ids.includes(i))) },
    { label: 'Pick your loan', cell: (id) => ui.chip({ label: S.picked.has(id) ? 'Selected' : 'Select', size: 'sm', tone: 'charcoal', selected: S.picked.has(id), attrs: { 'data-act': 'pick', 'data-id': id, 'data-static': '' } }) },
  ].filter((r) => !(S.diffOnly && r.same));
  const picked = ids.filter((i) => S.picked.has(i));
  return `
  <section class="screen ${S.back ? 'is-back' : ''}">
    ${status()}
    <header class="hdr hdr--task">${back$()}<h1 class="hdr__title">Compare loans</h1>${help$()}</header>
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

SCREENS.sending = () => {
  const steps = [
    ['Sending your applications', `${S.applyTo.length} applications are being created with your consent.`],
    ['Sharing your details securely', 'Your business, GST, bank and bureau details go to each lender.'],
    ['Lenders are checking your profile', 'Each lender runs its own credit check to prepare an offer.'],
    ['Waiting for final offer', 'We will tell you as soon as a final offer and KFS is ready.'],
  ];
  const [t, p] = steps[S.sending];
  return `
  <section class="screen">
    <div class="wait">
      ${sky()}${status()}
      <div class="wait__mid">
        <div class="logo-pair">${S.applyTo.map((id) => logo(id, 'lg')).join('')}</div>
        <h1>${t}</h1><p>${p}</p>
        <div class="wait__steps" aria-label="Step ${S.sending + 1} of 4">${steps.map((_, i) => `<i class="${i <= S.sending ? 'is-on' : ''}"></i>`).join('')}</div>
      </div>
      <div class="foot" style="border-top:0">
        <p class="foot__note">Usually done in about 2 minutes. You can leave this page; we will notify you by SMS and email.</p>
        ${btn('Go to loan applications', 'to-track', { iconRight: 'alt-arrow-right' })}
      </div>
    </div>
  </section>`;
};

function hstep(states, labels) {
  // states: 'done' | 'now' | 'todo'. Track row (tile — line — tile — line — tile), labels underneath.
  const ic = { done: ['check-circle', 'ok'], now: ['clock-circle', 'now'], todo: ['hourglass', ''] };
  const line = (i) => `<span class="hstep__line ${states[i] !== 'todo' ? 'is-done' : ''}"></span>`;
  return `<div class="hstep"><div class="hstep__track">${tile(...ic[states[0]])}${line(1)}${tile(...ic[states[1]])}${line(2)}${tile(...ic[states[2]])}</div>
    <div class="hstep__labels">${labels.map((l) => `<span>${l}</span>`).join('')}</div></div>`;
}
function trackCard(id) {
  const l = L[id];
  if (id === 'citi') {
    const ap = S.citi !== 'verifying';
    const st = { verifying: ['done', 'now', 'todo'], approved: ['done', 'done', 'now'], 'kfs-accepted': ['done', 'done', 'now'] }[S.citi] || ['done', 'done', 'done'];
    const cta = { approved: 'Review KFS', 'kfs-accepted': 'Sign sanction letter', signed: 'View application', disbursing: 'Track disbursal', received: 'View loan' }[S.citi];
    return `<article class="card offer" data-act="open-citi" role="button" tabindex="0">
      <div class="offer__top">${logo(id)}${ap && S.citi !== 'received' ? ui.badge({ label: S.citi === 'approved' ? '2 days left' : 'Approved', tone: S.citi === 'approved' ? 'warning' : 'success' }) : ''}</div>
      <div><p class="name">${l.name}</p><p class="meta">${l.type}</p></div>
      <div class="offer__figs"><div><p class="lbl">${ap ? 'Final offer' : 'Applied for up to'}</p><p class="fig">${ap ? '₹45 Lakh' : '₹50 Lakh'}</p></div><div><p class="lbl">Interest</p><p class="fig">9.45%<small>p.a.</small></p></div></div>
      ${hstep(st, ['Application sent', 'Lender verification', 'Review and sign KFS'])}
      ${cta ? btn(cta, 'open-citi', { iconRight: 'alt-arrow-right', block: true }) : ''}
    </article>`;
  }
  return `<article class="card offer" data-act="open-sidbi" role="button" tabindex="0">
    <div class="offer__top">${logo(id)}${ui.badge({ label: 'In verification', tone: 'info' })}</div>
    <div><p class="name">${l.name}</p><p class="meta">${l.type}</p></div>
    <div class="offer__figs"><div><p class="lbl">Applied for up to</p><p class="fig">₹48 Lakh</p></div><div><p class="lbl">Interest</p><p class="fig">8.90%<small>p.a.</small></p></div></div>
    ${hstep(['done', 'done', 'now'], ['Application sent', 'Review and sign KFS', 'Lender verification'])}
    ${ui.button({ label: 'View details', variant: 'secondary', size: 'md', block: true, iconRight: 'alt-arrow-right', attrs: { 'data-act': 'open-sidbi' } })}
  </article>`;
}
SCREENS.track = () => `
  <section class="screen ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky">${back$('raised')}<h1 class="hdr__title">Track applications (2)</h1>${help$('raised')}</header>
    <div class="body on-sky"><div class="section">${trackCard('citi')}${trackCard('sidbi')}</div><div class="spacer-nav"></div></div>
    ${S.toast ? `<div class="toast-app" role="status">${tile('check-circle')}<span>${S.toast}</span><button type="button" data-act="toast-view">View</button></div>` : ''}
    ${mitra()}${fnav('track')}
  </section>`;

// Citi application detail: one screen whose status card follows the application.
function citiStatus() {
  const done = (t, s, ic) => `<div class="vstep__item is-done">${tile(ic, 'ok')}<div><p class="vstep__t">${t}</p><p class="vstep__s">${s}</p></div></div>`;
  const now = (t, s, ic) => `<div class="vstep__item">${tile(ic, 'now')}<div><p class="vstep__t">${t}</p><p class="vstep__s">${s}</p></div></div>`;
  const a = done('Sent to Citi Bank', '9 Dec, 11:40 am', 'plain');
  const b = done('Lender verification', 'Verified on 11 Dec', 'buildings');
  if (['approved', 'kfs-accepted'].includes(S.citi)) return ['Review KFS and sanction letter', `${a}${b}${now('Review KFS and sanction letter', S.citi === 'approved' ? 'Accept by 13 Dec 2026' : 'KFS accepted · sign on NeSL next', 'document-text')}`];
  const c = done('Review KFS and sanction letter', 'Signed on NeSL, 11 Dec', 'document-text');
  if (S.citi === 'received') return ['Money received', `${a}${b}${c}${done('Money disbursed', 'Into account •••• 4521, 11 Dec', 'banknote-2')}`];
  return ['Money on its way', `${a}${b}${c}${now('Money disbursal', 'Citi Bank is processing the disbursal', 'banknote-2')}`];
}
const contactCard = (domain) => `<details class="card acc" open><summary>Branch details ${icon('alt-arrow-down', 20)}</summary><div class="acc__body">
  <div class="contact">${tile('phone', 'info')}<a href="tel:02612345678">0261 2345 678</a><button type="button" aria-label="Copy phone number" data-act="copy">${icon('copy', 16)}</button></div>
  <div class="contact">${tile('letter', 'info')}<a href="mailto:ringroad.surat@${domain}">ringroad.surat@${domain}</a><button type="button" aria-label="Copy email" data-act="copy">${icon('copy', 16)}</button></div></div></details>`;
const whatsapp = () => `<div class="card rowcard"><span class="row gap-8 body-m">${tile('chat-round-dots', 'ok')}Get WhatsApp updates</span>${ui.toggle({ checked: true, attrs: { 'aria-label': 'Get WhatsApp updates' } })}</div>`;

SCREENS.kfs = () => {
  const [title, steps] = citiStatus();
  const disb = ['signed', 'disbursing', 'received'].includes(S.citi);
  const summary = `
    <div class="section"><h2 class="section__title">KFS summary</h2>
      <div class="card card--flush">
        <div class="skypanel sky sky--clouds"><p class="body-m">APR</p><p class="fig--xl">${K.apr}%</p></div>
        <div class="figgrid"><div><p class="lbl">Loan amount</p><p class="fig">${inr(K.amount)}</p></div><div><p class="lbl">Tenure</p><p class="fig">${K.months}<small>months</small></p></div><div><p class="lbl">Interest rate</p><p class="fig">${K.rate}%<small>p.a.</small></p></div><div><p class="lbl">Monthly EMI</p><p class="fig">${inr(K.emi)}</p></div></div>
      </div>
      <div class="card stack gap-12"><div><p class="lbl">You repay</p><p class="fig">${inr(K.repay)}</p></div>
        <div class="bar" aria-hidden="true"><span class="c-loan" style="flex:${K.net}"></span><span class="c-int" style="flex:${K.interest}"></span><span class="c-fee" style="flex:${K.fee * 3}"></span></div>
        <div class="legend"><div class="kv kv--m"><span><i class="dot c-loan"></i>Final loan amount</span><b>${inr(K.net)}</b></div><div class="kv kv--m"><span><i class="dot c-int"></i>Interest</span><b>${inr(K.interest)}</b></div><div class="kv kv--m"><span><i class="dot c-fee"></i>Processing fee</span><b>${inr(K.fee)}</b></div></div>
      </div>
      <div class="row gap-8 wrap">${['Floating rate', 'No collateral', '3-day cooling-off'].map((t) => ui.badge({ label: t })).join('')}</div>
    </div>`;
  const disbursal = `
    <div class="section"><h2 class="section__title">Disbursal details</h2>
      <div class="card card--flush">
        <div class="skypanel sky sky--clouds"><p class="body-m">Final loan amount</p><p class="fig--xl">${inr(K.net)}</p></div>
        <div class="figgrid"><div><p class="lbl">${S.citi === 'received' ? 'Credited on' : 'Expected by'}</p><p class="fig">${S.citi === 'received' ? '11 Dec' : '16 Dec'}</p></div><div><p class="lbl">Into account</p><p class="fig">•••• 4521</p></div><div><p class="lbl">Monthly EMI</p><p class="fig">${inr(K.emi)}</p></div><div><p class="lbl">First EMI</p><p class="fig">5 Jan 2027</p></div></div>
      </div>
      ${S.citi === 'received' ? '' : `<div class="note">${tile('info-circle', 'info')}<span>Citi Bank may call you to confirm details before it disburses the final loan amount.</span></div>`}
    </div>`;
  const docs = disb ? `<details class="card acc" open><summary>Documents ${icon('alt-arrow-down', 20)}</summary><div class="acc__body list">${['Signed sanction letter', 'Key Fact Statement'].map((d) => `<button type="button" class="lrow" data-act="${d.startsWith('Key') ? 'open-doc-ro' : 'noop'}">${tile('document-text', 'info')}<span class="grow body-m" style="text-align:left">${d}</span>${icon('alt-arrow-right', 16)}</button>`).join('')}</div></details>` : '';
  const cta = { approved: btn('Review full KFS and accept', 'open-doc'), 'kfs-accepted': btn('Sign sanction letter on NeSL', 'sanction-sheet', { iconRight: 'arrow-right' }) }[S.citi];
  return `
  <section class="screen screen--detail ${S.back ? 'is-back' : ''}">
    ${sky(true)}${status()}
    <header class="hdr on-sky">${back$('raised')}<div class="hdr__lender">${logo('citi')}<div><b>Citi Bank</b><span>${L.citi.type}</span></div></div>${help$('raised')}</header>
    <div class="body on-sky">
      <div class="section" style="padding-top:var(--spacing-s8)"><div class="card stack gap-16"><h2 class="name">${title}</h2><div class="vstep">${steps}</div></div></div>
      ${disb ? disbursal : summary}
      <div class="section">${docs}${contactCard('citi.example')}${whatsapp()}${S.citi === 'received' ? '' : ui.button({ label: 'Withdraw application', variant: 'ghost', size: 'md', className: 'danger-link', attrs: { 'data-act': 'withdraw' } })}</div>
      <div class="spacer-foot"></div>
    </div>
    ${cta ? `<div class="foot">${cta}</div>${mitra('is-foot')}` : mitra('is-low')}
  </section>`;
};

const KFS_ROWS = [
  ['Loan proposal / account no.', 'LA-2026-12-2231'], ['Type of loan', 'Working capital term loan'], ['Sanctioned loan amount', inr(K.amount)], ['Disbursal schedule', '100% upfront'],
  ['Loan term', `${K.months} months`], ['Instalments', `${K.months} EMIs of ${inr(K.emi)}`], ['First instalment due', '5 Jan 2027'], ['Interest rate (floating)', `${K.rate}% p.a.`],
  ['Reference benchmark', 'RBLR'], ['Processing fee', `${inr(K.fee)} (incl. GST)`], ['Annual percentage rate (APR)', `${K.apr}%`], ['Total interest payable', inr(K.interest)],
];
const KFS_PART2 = [['Recovery agents', 'Engaged only as per RBI guidelines. List on the lender’s website.'], ['Grievance redressal officer', 'Nodal Officer, Citi Bank, Mumbai · nodal.officer@citi.example'], ['Cooling-off / look-up period', '3 days from disbursal, no penalty'], ['Loan servicing agent', 'Citi Bank (no LSP)']];
function schedule(from, to) {
  let bal = K.amount; const r = K.rate / 1200; const out = [];
  for (let m = 1; m <= to; m++) { const int = bal * r; const prin = K.emi - int; bal -= prin; if (m >= from) out.push([m, inr(K.emi), inr(prin), inr(int), inr(Math.max(bal, 0))]); }
  return out;
}
const page = (n, inner) => `<div class="page" data-page="${n}"><div class="page__head"><span>${logo('citi', 'sm')}Citi Bank N.A. · Commercial Bank</span><span>Page ${n} of 4</span></div>${inner}</div>`;
SCREENS['kfs-doc'] = () => {
  const ro = S.citi !== 'approved';
  const tbl = (rows) => `<table>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>`;
  const sched = (a, b) => `<table><tr><td>#</td><td>EMI</td><td>Principal</td><td>Interest</td><td>Balance</td></tr>${schedule(a, b).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
  return `
  <section class="screen ${S.back ? 'is-back' : ''}">
    ${status()}
    <header class="hdr hdr--task">${back$()}<div class="grow"><h1 class="name">Citi Bank Key Fact Statement</h1><span class="hdr__sub">${ro ? 'Accepted on 11 Dec' : 'Step 1 of 2 · Accept KFS'}</span></div>${ui.iconButton({ name: 'download-minimalistic', label: 'Download KFS' })}</header>
    <div class="body" id="docbody">
      <div class="doc">
        ${page(1, `<h3>Key Fact Statement</h3><p>Loan no. LA-2026-12-2231 · Issued 11 Dec 2026 · Valid till 13 Dec 2026</p><h4>Part 1 · Interest rate and fees/charges</h4>${tbl(KFS_ROWS)}<p>APR is the yearly cost of credit to the borrower, including the interest rate and all fees and charges. Figures are computed on the sanctioned amount.</p>`)}
        ${page(2, `<h4>Part 2 · Other qualitative information</h4>${tbl(KFS_PART2)}<h4>Borrower acknowledgement</h4><p>I confirm that I have read and understood this Key Fact Statement, and that its contents were explained to me in a language I understand.</p>`)}
        ${page(3, `<h4>Annex A · Repayment schedule (months 1–18)</h4>${sched(1, 18)}`)}
        ${page(4, `<h4>Annex A · Repayment schedule (months 19–36)</h4>${sched(19, 36)}<p>End of Key Fact Statement.</p>`)}
        <span class="counter" id="counter">1 / 4</span>
      </div>
    </div>
    ${ro ? '' : `<div class="foot"><span class="readbar" id="readbar" style="width:${S.kfsRead ? 100 : 0}%"></span>
      ${ui.check({ label: 'I have read and understood the Key Fact Statement', checked: S.kfsAgree, disabled: !S.kfsRead, attrs: { 'data-act': 'kfs-agree' } }).replace('class="check', `class="check ${S.kfsRead ? '' : 'is-locked'}`)}
      ${S.kfsRead ? '' : '<p class="foot__note">Read to the last page to accept</p>'}
      ${btn('Accept KFS', 'accept-kfs', { disabled: !S.kfsAgree })}</div>`}
  </section>`;
};

SCREENS.nesl = () => `<section class="screen"><div class="nesl" data-act="nesl-next" role="button" aria-label="Continue on NeSL (prototype)"><img src="img/nesl-${S.nesl + 1}.png" alt="NeSL portal, step ${S.nesl + 1} of 6"><span class="nesl__hint">NeSL portal · tap to continue (${S.nesl + 1}/6)</span></div></section>`;

SCREENS.confirming = () => `<section class="screen">${status()}<div class="wait"><div class="wait__mid"><span class="spinner" aria-hidden="true"></span><h1>Confirming your signature</h1><p>Checking with NeSL. This takes a few seconds.</p></div><div class="foot" style="border-top:0"><p class="foot__note">Do not press back or close the app</p></div></div></section>`;

SCREENS.sidbi = () => `
  <section class="screen screen--detail ${S.back ? 'is-back' : ''}">
    ${sky(true)}${status()}
    <header class="hdr on-sky">${back$('raised')}<div class="hdr__lender">${logo('sidbi')}<div><b>SIDBI</b><span>${L.sidbi.type}</span></div></div>${help$('raised')}</header>
    <div class="body on-sky">
      <div class="section" style="padding-top:var(--spacing-s8)"><div class="card stack gap-16"><h2 class="name">SIDBI is verifying your application</h2><div class="vstep">
        <div class="vstep__item is-done">${tile('plain', 'ok')}<div><p class="vstep__t">Sent to SIDBI</p><p class="vstep__s">9 Dec, 11:40 am</p></div></div>
        <div class="vstep__item is-done">${tile('document-text', 'ok')}<div><p class="vstep__t">Review and sign KFS</p><p class="vstep__s">10 Dec, 4:12 pm</p></div></div>
        <div class="vstep__item">${tile('buildings', 'now')}<div><p class="vstep__t">Lender verification</p><p class="vstep__s">In progress · Takes about 5 to 7 working days</p></div>
          <div class="vstep__extra panel stack gap-4"><p class="body-m">You continued on SIDBI – Udyam Credit Line’s platform</p><p class="meta">Today, 6:01 pm</p></div></div>
      </div>${ui.button({ label: 'Show 4 earlier updates', variant: 'link', attrs: { 'data-act': 'updates' } })}</div></div>
      <div class="section">
        <details class="card acc" open><summary>What to expect ${icon('alt-arrow-down', 20)}</summary><div class="acc__body"><div class="note">${tile('info-circle', 'info')}<span>SIDBI will call you on •••• 6789.</span></div><div class="note">${tile('map-point', 'info')}<span>They may visit your unit on Ring Road, Surat.</span></div></div></details>
        <details class="card acc" open><summary>Keep these documents ready ${icon('alt-arrow-down', 20)}</summary><div class="acc__body">${['Latest stock statement', 'Partner KYC (Aadhaar, PAN)', 'Factory rent agreement'].map((d) => `<div class="note">${tile('document-text')}<span>${d}</span></div>`).join('')}</div></details>
        ${contactCard('sidbi.example')}
        <details class="card acc"><summary>Loan application details ${icon('alt-arrow-down', 20)}</summary><div class="acc__body">${[['Application no.', 'LA-2026-12-2232'], ['Loan amount', 'Up to ₹48 Lakh'], ['Interest rate', 'Floating · 8.90%'], ['Loan type', 'Working capital term loan']].map(([a, b]) => `<div class="kv kv--m"><span>${a}</span><b>${b}</b></div>`).join('')}</div></details>
        ${whatsapp()}
        ${ui.button({ label: 'Withdraw application', variant: 'ghost', size: 'md', className: 'danger-link', attrs: { 'data-act': 'withdraw' } })}
      </div>
      <div class="spacer-foot"></div>
    </div>
    ${mitra('is-low')}
  </section>`;

/* ---------------- Sheets ---------------- */
const SHEETS = {};
SHEETS.proceed = () => {
  const ids = S.applyTo; const n = ids.length;
  return `<div class="sheet__grab"></div><h2 class="sheet__title">Proceed applying to ${n} lender${n > 1 ? 's' : ''}?</h2>
    <div class="card card--flat list" style="padding:0 var(--spacing-s16)">${ids.map((id) => `<div class="lrow">${logo(id, 'sm')}<div class="grow"><p class="body-m">${L[id].name}</p><p class="meta">${L[id].type}</p></div><p class="body-m">Up to ${lakh(L[id].upto)}</p></div>`).join('')}</div>
    <div class="stack gap-12"><div class="note">${tile('info-circle')}<span>Each lender runs a full credit check and verification.</span></div>${n > 1 ? `<div class="note">${tile('info-circle')}<span>A separate application goes to each lender at the same time. You can accept the KFS of only one of them this month.</span></div>` : ''}</div>
    <div class="divider"></div>
    ${ui.check({ label: `I agree to share my business, GST, bank and bureau details with ${ids.map((i) => L[i].name).join(' and ')} for this application.`, checked: S.consent, attrs: { 'data-act': 'consent' } })}
    ${btn(`Submit ${n} application${n > 1 ? 's' : ''}`, 'submit', { iconRight: 'alt-arrow-right', disabled: !S.consent })}
    ${ui.button({ label: 'Cancel', variant: 'link', attrs: { 'data-act': 'close-sheet' } })}`;
};
SHEETS.approved = () => `<div class="sheet__grab"></div>${hero(logo('citi', 'xl'))}
  <div class="sheet__center"><h2 class="sheet__title">Citi Bank approved your loan</h2><p class="body-m body-m--v">Your final offer is ready. Read the Key Fact Statement, then accept the offer to sign.</p></div>
  <div class="card card--flat stack gap-12"><div class="row gap-12">${logo('citi', 'sm')}<div><p class="body-m">Citi Bank</p><p class="meta">${L.citi.type}</p></div></div><div class="offer__figs" style="grid-template-columns:1fr 1fr 1fr"><div><p class="lbl">Final offer</p><p class="fig">₹45 Lakh</p></div><div><p class="lbl">Interest</p><p class="fig">9.45%<small>p.a.</small></p></div><div><p class="lbl">APR</p><p class="fig">10.54%</p></div></div></div>
  <div class="note">${tile('danger-circle', 'warn')}<span>Accept and sign before 13 Dec 2026.</span></div>
  ${btn('Review KFS', 'to-kfs')}${ui.button({ label: 'Later', variant: 'link', attrs: { 'data-act': 'close-sheet' } })}`;
SHEETS.sanction = () => `<div class="sheet__grab"></div><h2 class="sheet__title">Sign your sanction letter on NeSL</h2>
  <p class="body-m body-m--v">KFS accepted. Step 2 of 2 happens on NeSL, the government’s e-signing portal.</p>
  <div class="stack gap-12">${['Verify OTP', 'Read the sanction letter', 'Confirm e-stamp', 'eSign with Aadhaar'].map((t, i) => `<div class="note"><span class="numstep">${i + 1}</span><span class="body-m">${t}</span></div>`).join('')}</div>
  <div class="note">${tile('danger-circle', 'warn')}<span>Sign the sanction letter before 13 Dec 2026.</span></div>
  ${btn('Continue to NeSL', 'to-nesl', { iconRight: 'arrow-right' })}${ui.button({ label: 'I’ll come back later', variant: 'link', attrs: { 'data-act': 'sanction-later' } })}`;
SHEETS.signed = () => `<div class="sheet__grab"></div>${hero(`<span style="color:var(--colorScheme-primary)">${icon('pen-2', 32)}</span>`)}
  <div class="sheet__center"><h2 class="sheet__title">Sanction letter signed</h2><p class="body-m body-m--v">Citi Bank will reach out to you about the next steps for disbursal.</p></div>
  <div class="card card--flat stack gap-8"><div class="kv kv--m"><span>Final loan amount</span><b>${inr(K.net)}</b></div><div class="kv kv--m"><span>Into account</span><b>•••• 4521</b></div><div class="kv kv--m"><span>Money in</span><b>3–4 working days</b></div></div>
  ${btn('View application', 'to-disbursal')}${ui.button({ label: 'Done', variant: 'link', attrs: { 'data-act': 'done-track' } })}`;
SHEETS.received = () => `<div class="sheet__grab"></div>${hero(`<span style="color:var(--colorScheme-primary)">${icon('banknote-2', 32)}</span>`)}
  <div class="sheet__center"><p class="body-m body-m--v">Money disbursed to your account</p><p class="fig--xl">${inr(K.net)}</p></div>
  <div class="card card--flat stack gap-8"><div class="kv kv--m"><span>Monthly EMI</span><b>${inr(K.emi)}</b></div><div class="kv kv--m"><span>First EMI</span><b>5 Jan 2027</b></div><div class="kv kv--m"><span>Number of EMIs</span><b>${K.months}</b></div></div>
  ${btn('View my loan', 'close-sheet')}${ui.button({ label: 'Done', variant: 'link', attrs: { 'data-act': 'done-track' } })}`;
SHEETS.updates = () => `<div class="sheet__grab"></div><h2 class="sheet__title">Updates</h2>
  <div class="list">${[['6:01 pm', 'You continued on SIDBI – Udyam Credit Line’s platform'], ['4:12 pm', 'SIDBI – Udyam Credit Line asked for 1 more document on its platform'], ['10 Dec', 'You accepted the KFS'], ['9 Dec', 'Application sent to SIDBI']].map(([t, d]) => `<div class="lrow" style="align-items:flex-start"><span class="meta" style="width:56px;flex:none">${t}</span><span class="body-m">${d}</span></div>`).join('')}</div>
  ${ui.button({ label: 'Close', variant: 'secondary', size: 'md', attrs: { 'data-act': 'close-sheet' } })}`;

/* ---------------- Render and behaviour ---------------- */
function render(resetTimers = true) {
  if (resetTimers) clearTimers();
  const scroll = !resetTimers && app.querySelector('.body')?.scrollTop;
  app.innerHTML = SCREENS[S.route]() + (S.sheet ? `<div class="sheet-scrim" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true">${SHEETS[S.sheet]()}</div></div>` : '');
  if (scroll) app.querySelector('.body').scrollTop = scroll;
  if (location.hash.slice(1) !== S.route && PRESETS[S.route]) window.history.replaceState(null, '', `#${S.route}`);
  if (resetTimers) after();
}

function after() {
  if (S.route === 'sending') {
    const tick = () => { if (S.route !== 'sending') return; if (S.sending < 3) { S.sending++; render(false); later(tick, 1500); } };
    later(tick, 1500);
  }
  if (S.route === 'track' && S.citi === 'verifying') {
    later(() => { S.citi = 'approved'; S.toast = 'Citi Bank has approved your application'; render(false); }, 2200);
  }
  if (S.route === 'confirming') later(() => { S.citi = 'signed'; go('kfs', { sheet: 'signed', replace: true }); }, 2400);
  if (S.route === 'kfs' && S.citi === 'disbursing') later(() => { S.citi = 'received'; S.sheet = 'received'; render(false); }, 3500);
}


// KFS reading progress: delegated, so it survives re-renders.
app.addEventListener('scroll', (e) => {
  const body = e.target; if (body.id !== 'docbody') return;
  const max = body.scrollHeight - body.clientHeight; const p = max > 0 ? body.scrollTop / max : 1;
  const pages = [...body.querySelectorAll('.page')]; const mid = body.scrollTop + body.clientHeight / 2;
  const cur = pages.findIndex((pg) => pg.offsetTop + pg.offsetHeight > mid);
  app.querySelector('#counter').textContent = `${(cur < 0 ? 3 : cur) + 1} / 4`;
  const bar = app.querySelector('#readbar'); if (bar && !S.kfsRead) bar.style.width = `${Math.round(p * 100)}%`;
  if (p > 0.98 && !S.kfsRead) { S.kfsRead = true; render(false); const nb = app.querySelector('#docbody'); nb.scrollTop = nb.scrollHeight; }
}, { capture: true, passive: true });

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const act = el.dataset.act; const id = el.dataset.id;
  if (act === 'scrim' && e.target !== el) return;
  switch (act) {
    case 'back': back(); break;
    case 'nav': if (el.dataset.to === 'offers') go('offers'); else if (el.dataset.to === 'track') go('track'); break;
    case 'compare': e.preventDefault(); S.compare.has(id) ? S.compare.delete(id) : S.compare.add(id); render(false); break;
    case 'clear-compare': S.compare.clear(); render(false); break;
    case 'go-compare': S.picked = new Set(S.compare); go('compare'); break;
    case 'uncompare': S.compare.delete(id); S.picked.delete(id); if (S.compare.size < 2) back(); else render(false); break;
    case 'pick': S.picked.has(id) ? S.picked.delete(id) : S.picked.add(id); render(false); break;
    case 'diff': S.diffOnly = !S.diffOnly; render(false); break;
    case 'proceed': S.applyTo = [...S.picked].filter((i) => [...S.compare].includes(i) || S.compare.size < 2); S.consent = false; sheet('proceed'); break;
    case 'apply-one': S.applyTo = [id]; S.consent = false; sheet('proceed'); break;
    case 'consent': e.preventDefault(); S.consent = !S.consent; render(false); break;
    case 'submit': S.sending = 0; S.citi = 'verifying'; go('sending'); break;
    case 'to-track': go('track'); break;
    case 'toast-view': case 'open-citi':
      if (S.citi === 'verifying') break;
      if (S.citi === 'approved' && S.route === 'track') sheet('approved'); else go('kfs');
      break;
    case 'open-sidbi': go('sidbi'); break;
    case 'to-kfs': go('kfs'); break;
    case 'open-doc': S.kfsRead = false; S.kfsAgree = false; go('kfs-doc'); break;
    case 'open-doc-ro': go('kfs-doc'); break;
    case 'kfs-agree': e.preventDefault(); if (S.kfsRead) { S.kfsAgree = !S.kfsAgree; const top = app.querySelector('#docbody').scrollTop; render(false); const nb = app.querySelector('#docbody'); nb.scrollTop = top; nb.dispatchEvent(new Event('scroll')); } break;
    case 'accept-kfs': S.citi = 'kfs-accepted'; sheet('sanction'); break;
    case 'sanction-sheet': sheet('sanction'); break;
    case 'sanction-later': S.sheet = null; if (S.route === 'kfs-doc') { stack.pop(); S.route = 'kfs'; } render(false); break;
    case 'to-nesl': S.nesl = 0; go('nesl'); break;
    case 'nesl-next': if (S.nesl < 5) { S.nesl++; render(false); } else go('confirming', { replace: true }); break;
    case 'to-disbursal': S.citi = 'disbursing'; S.sheet = null; render(); break;
    case 'done-track': stack.length = 0; stack.push('offers'); go('track', { replace: true }); break;
    case 'updates': sheet('updates'); break;
    case 'scrim': case 'close-sheet': S.sheet = null; render(false); break;
    default: break;
  }
});
app.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"][data-act]')) { e.preventDefault(); e.target.click(); } if (e.key === 'Escape' && S.sheet) { S.sheet = null; render(false); } });

if (location.hash.slice(1) && PRESETS[location.hash.slice(1)]) fromHash(); else render();
