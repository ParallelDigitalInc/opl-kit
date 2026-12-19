// Onboarding · desktop view (?view=desktop), 19 Dec. Built from Playground 8 (cHL6iFaeQQcdJHMNe8dyw9), page
// Onboarding, section 29:1122: Shreya's sign in (60:11118) and the value split, a form on white beside a sky that
// shows a piece of the product the record powers. Two ways through: the form ("Value · NN") and AI Mitra ("AI · NN").
//
// Desktop and mobile are separate experiences (Shreya, 15 Dec), so this module draws its own screens; it shares the
// kit's tokens, components and the record art with mobile, and its data (business, GSTINs, accounts, addresses).
// Rulings carried from main: identifiers read back to the owner are masked (OPL, 19 Dec); Account Aggregator, not a
// named aggregator (OPL, 19 Dec); no "N of M" counters in subtitles (18 Dec).
// The product pieces on the sky are 2x exports of Shreya's Figma panels (img/dsk); headings stay live text.
import * as ui from '../../js/ui.js';
import { icon } from '../../js/icons.js';
import { init } from '../../js/core.js';

init();
const app = document.getElementById('app');
app.classList.add('device--desktop');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = ui.esc;
const asset = (p) => new URL(p, import.meta.url).href;
const IMG = (n) => asset(`img/dsk/${n}.webp`);
const MARK = asset('../../assets/img/ai-mitra.svg');
const BMR = (p) => asset(`../../ports/bmr-intro/assets/${p}`);

/* ---------------- Canvas: the 1440 frame, zoomed to fit beside the presenter panel ---------------- */
const q = new URLSearchParams(location.search);
const CANVAS = { w: 1440, h: 900 };
function fit() {
  const pres = document.querySelector('.pres');
  const room = innerWidth - (pres && getComputedStyle(pres).display !== 'none' && !document.documentElement.hasAttribute('data-pres-hidden') ? pres.offsetWidth : 0) - 112;
  app.style.setProperty('--dsk-fit', String(Math.max(0.4, Math.min(1, room / CANVAS.w, (innerHeight - 48) / CANVAS.h))));
}
fit(); addEventListener('resize', fit);
new MutationObserver(fit).observe(document.documentElement, { attributes: true, attributeFilter: ['data-pres-hidden', 'data-present'] });

/* ---------------- Data (the same business as mobile) ---------------- */
const maskPan = (p) => `${p.slice(0, 5)}••••${p.slice(-1)}`;
const maskGstin = (g) => `${g.slice(0, 7)}••••${g.slice(11)}`;
const RECORDS = [
  ['udyam', 'Udyam', 'Business identity and category'],
  ['pan', 'PAN', 'From your Udyam registration'],
  ['gst', 'GST', 'Returns for each GSTIN you add'],
  ['itr', 'Income tax', 'ITR files you upload'],
  ['bank', 'Bank statements', 'Through Account Aggregator or PDF'],
  ['credit', 'Credit bureau', 'Loans and repayment history'],
];
const REC = (k) => asset(`img/rec/${k}.png`);
const DETAILS = [['PAN', maskPan('AABCR1234F')], ['Constitution', 'Private Limited'], ['Incorporated', '12 Mar 2016'], ['Enterprise type', 'Manufacturing'], ['Owner', 'Ankit Shah'], ['Udyam number', 'UDYAM-GJ-22-0012345']];
const GSTINS = [['24AABCR1234F1Z5', 'Gujarat'], ['27AABCR1234F1Z3', 'Maharashtra'], ['08AABCR1234F1Z9', 'Rajasthan'], ['09AABCR1234F1Z7', 'Uttar Pradesh']]; // the four on the Figma frame
const GST_USER = ['ratanfabrics_gj', 'ratanfabrics_mh', 'ratanfabrics_rj', 'ratanfabrics_up', 'ratanfabrics_tn'];
const ACCOUNTS = [['sbi', 'SBI', '4821', 'Current account'], ['bob', 'Bank of Baroda', '0937', 'Current account'], ['sbi', 'SBI', '1150', 'Cash credit']];
const LOGO = (k) => asset(`../loan-application/img/${k}.png`);
const ITR_YEARS = [['AY 2026-27', 'itr_2026-27.json'], ['AY 2025-26', 'itr_2025-26.json'], ['AY 2024-25', 'itr_2024-25.json']];
const STATEMENTS = [['SBI ••4821', 'statement_sbi.pdf'], ['Bank of Baroda ••0937', 'statement_bob.pdf'], ['SBI ••1150', 'statement_sbi_cc.pdf']];
const ADDRS = [
  ['Ring Road, Surat', '12, Textile Market, Ring Road, Surat, Gujarat 395002', 'Registered office'],
  ['Sachin GIDC, Surat', 'Plot 214, Sachin GIDC, Surat, Gujarat 394230'],
  ['Bhiwandi, Thane', 'Gala 7, Kalher, Bhiwandi, Maharashtra 421302'],
];

/* ---------------- Routes ----------------
   Form: signin → otp → consent → udyam → udyam-otp → business → gst → itr → bank → accounts | upload → address → building
   AI Mitra: ai-start → ai-udyam → ai-business → ai-gst → ai-itr → ai-bank → ai-address → building */
const STEP = { consent: 1, udyam: 2, 'udyam-otp': 2, business: 2, gst: 3, itr: 4, bank: 5, accounts: 5, upload: 5, address: 6,
  'ai-start': 1, 'ai-udyam': 2, 'ai-business': 2, 'ai-gst': 3, 'ai-itr': 4, 'ai-bank': 5, 'ai-address': 6 };
const SECTION = ['', 'Allow access', 'Udyam and PAN', 'GST', 'Income tax', 'Bank statements', 'Business address'];
// Switching modes keeps your place: each screen's partner in the other mode
const TO_AI = { consent: 'ai-start', udyam: 'ai-udyam', 'udyam-otp': 'ai-udyam', business: 'ai-business', gst: 'ai-gst', itr: 'ai-itr', bank: 'ai-bank', accounts: 'ai-bank', upload: 'ai-bank', address: 'ai-address', signin: 'ai-start', otp: 'ai-start' };
const TO_FORM = { 'ai-start': 'consent', 'ai-udyam': 'udyam-otp', 'ai-business': 'business', 'ai-gst': 'gst', 'ai-itr': 'itr', 'ai-bank': 'bank', 'ai-address': 'address' };

/* ---------------- State ---------------- */
const fresh = () => ({
  route: 'signin', tab: 0, agree: true, phone: '98765 43210', udyam: 'UDYAM-GJ-22-0012345',
  gstOn: new Set([0, 1, 2]), gstOk: new Set([0]), gstOpen: 1, itrs: [0, 1], bank: 'aa', acc: new Set([0, 1, 2]), stm: [0, 1], addr: 0,
  aiFile: false, guide: false, guided: false, viaAi: false, asked: {}, toast: null, build: 0,
});
let S = fresh();
const stack = [];
let timers = [];
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

/* ---------------- Atoms ---------------- */
const btn = (label, variant, act, o = {}) => ui.button({ label, variant, size: o.size || 'md', iconRight: o.right, iconLeft: o.left, disabled: o.disabled, block: o.block, className: o.cls, attrs: { 'data-act': act, ...(o.attrs || {}) } });
const primary = (label, act, o = {}) => btn(label, 'primary', act, { right: 'alt-arrow-right', ...o });
const mitraMark = (s = 24, cls = '') => `<img class="dob-mark ${cls}" src="${MARK}" width="${s}" height="${s}" alt="">`;
const tick = (on) => `<span class="dob-box ${on ? 'is-on' : ''}" aria-hidden="true">${on ? '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</span>`;
const radio = (on) => `<span class="dob-radio ${on ? 'is-on' : ''}" aria-hidden="true"></span>`;
const head = (title, sub) => `<div class="dob-head"><h1 class="dob-title">${title}</h1>${sub ? `<p class="dob-sub">${sub}</p>` : ''}</div>`;
const field = (label, key, value, o = {}) => ui.textField({ label, value, placeholder: o.ph || '', help: o.help, attrs: { 'data-input': key, autocomplete: 'off', spellcheck: 'false', ...(o.mode ? { inputmode: o.mode } : {}) } });
const otpBoxes = (code = '482910') => `<div class="dob-otp" role="group" aria-label="One-time password">${[...code].map((d) => `<span class="dob-otp__b">${d}</span>`).join('')}</div><p class="dob-meta">Resend OTP in 0:24</p>`;
const actions = (inner) => `<div class="dob-actions">${inner}</div>`;
const skip = (act = 'next') => btn('Skip for now', 'ghost', act);
const fileRow = (t, s, act, i) => `<div class="dob-file"><span class="dob-file__tx"><b>${esc(t)}</b><span>${esc(s)}</span></span><button type="button" class="dob-file__rm" data-act="${act}" data-i="${i}" aria-label="Remove ${esc(t)}">${icon('trash-bin-minimalistic', 20)}</button></div>`;
const drop = (label, note, act) => `<div class="dob-drop">${btn(label, 'secondary', act, { size: 'sm', right: 'upload' })}<p>${esc(note)}</p></div>`;

/* App bar: back + section · step on the left; actions on the right; a 3px line as the only divider */
const appbar = () => {
  const n = STEP[S.route]; const ai = S.route.startsWith('ai-');
  const name = n ? SECTION[n] : 'Back';
  return `<header class="dob-bar"><div class="dob-bar__row">
      <div class="dob-bar__l"><button type="button" class="iconbtn iconbtn--ghost iconbtn--sm" data-act="back" aria-label="Back">${icon('alt-arrow-left', 20)}</button>
        <span class="dob-bar__name">${esc(name)}</span>${n ? `<span class="dob-bar__dot" aria-hidden="true">·</span><span class="dob-bar__step">Step ${n}/6</span>` : ''}</div>
      ${n ? `<div class="dob-bar__r">${ai ? btn('Switch to manual', 'ghost', 'to-form', { size: 'sm' }) : ''}${btn('Save and exit', 'secondary', 'save', { size: 'sm' })}</div>` : ''}
    </div><div class="dob-line" role="progressbar" aria-label="Onboarding progress" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${n || 0}"><i style="--p:${(n || 0) / 6}"></i></div>
    ${ai && S.guide ? `<div class="dob-guide" role="note"><p>You can switch to the manual form any time. Your answers stay.</p>${btn('Got it', 'link', 'guide-ok')}</div>` : ''}</header>`;
};
// The way into AI Mitra from every form screen (Shreya's bar); sign in says "Quick onboard"
const mitraBar = (label = 'Continue onboarding with AI Mitra') => `<button type="button" class="dob-mitrabar" data-act="to-ai">${mitraMark(24)}<span>${label.replace('AI Mitra', '<b>AI Mitra</b>')}</span><span class="dob-mitrabar__go">${icon('alt-arrow-right', 16)}</span></button>`;

/* ---------------- Right side: the sky and what this record powers ---------------- */
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
const clouds = () => `<i class="cloud dob-cloud dob-cloud--a" style="${drift(106, 0.4)}"></i><i class="cloud dob-cloud dob-cloud--b" style="${drift(85, 0.2)}"></i><i class="cloud dob-cloud dob-cloud--c" style="${drift(120, 0.7)}"></i>`;
// Each product piece is a 2x export with 40px of room for its shadow, so it sits 40px outside its box
const snip = (n, w, cls = '') => `<img class="dob-snip ${cls}" src="${IMG(n)}" alt="" style="--w:${w}px" draggable="false">`;
const PANELS = {
  schemes: { pill: 'Did you know?', h: 'Your Udyam category opens up schemes', s: 'Central and state schemes, matched to your business.', img: ['udyam-schemes', 509] },
  profile: { pill: 'Did you know?', h: 'Your Udyam is used to build your profile', s: 'These details help buyers and suppliers discover you.', img: ['business-profile', 509] },
  gst: { h: 'GST returns show how your sales move', s: 'AI Mitra turns them into insights like this one.', img: ['gst-itc', 502] },
  itr: { pill: 'Quick tip', h: 'Go to e-file and download pre-filled JSON', s: 'Visit the income tax e-filing website to get your JSON.', img: ['itr-tip', 668], bleed: true },
  bank: { h: 'See how your money moves', s: 'AI Mitra reads your statements and flags what changed.', img: ['bank-insight', 509] },
  rank: { h: 'Next, your Bharat MSME Rank', s: 'Built from every record you’ve added.', img: ['rank-preview', 509] },
};
const PANEL_OF = { udyam: 'schemes', 'udyam-otp': 'schemes', business: 'profile', gst: 'gst', itr: 'itr', bank: 'bank', accounts: 'bank', upload: 'bank', address: 'rank',
  'ai-udyam': 'schemes', 'ai-business': 'profile', 'ai-gst': 'gst', 'ai-itr': 'itr', 'ai-bank': 'bank', 'ai-address': 'rank' };
const TABS = [['Loans', 'signin-loans', 549], ['Subsidies', 'signin-subsidies', 549], ['Business analytics', 'signin-analytics', 500], ['Buyers & Suppliers', 'signin-buyers', 549]];
const showcase = () => `<aside class="dob-sky dob-sky--town" aria-label="What MSME47 does">
    <img class="dob-sky__bg" src="${IMG('signin-bg')}" alt="" draggable="false">
    <div class="dob-tabs" role="tablist" aria-label="MSME47">${TABS.map(([t], i) => `<button type="button" role="tab" class="dob-tab" aria-selected="${i === S.tab}" data-act="tab" data-i="${i}">${t}</button>`).join('')}</div>
    <div class="dob-show" data-show>${TABS.map(([, n, w], i) => `<div class="dob-show__p ${i === S.tab ? 'is-on' : ''}" role="tabpanel" aria-hidden="${i !== S.tab}">${snip(n, w)}</div>`).join('')}</div>
  </aside>`;
const panel = () => {
  const p = PANELS[PANEL_OF[S.route]]; if (!p) return showcase();
  return `<aside class="dob-sky" aria-label="What this record powers">${clouds()}
    <div class="dob-panel ${p.bleed ? 'is-bleed' : ''}">
      <div class="dob-panel__head">${p.pill ? `<span class="dob-pill">${p.pill}</span>` : ''}<h2 class="dob-panel__h">${p.h}</h2><p class="dob-panel__s">${p.s}</p></div>
      ${snip(p.img[0], p.img[1], 'dob-rise')}
    </div></aside>`;
};

/* ---------------- Form screens ---------------- */
const page = (body, o = {}) => `<section class="screen dob ${o.cls || ''}"><div class="dob-left">${o.bar === false ? '' : appbar()}<div class="dob-col">${body}</div>${o.mitra === false ? '' : mitraBar(o.mitraLabel)}</div>${o.right ?? panel()}</section>`;
const agreeRow = () => `<button type="button" class="dob-agree" data-act="agree" role="checkbox" aria-checked="${S.agree}">${tick(S.agree)}<span>I agree to the <a href="#signin" data-act="terms">Terms</a> and <a href="#signin" data-act="terms">Privacy policy</a></span></button>`;
const SCREENS = {
  signin: () => page(`<div class="dob-auth">
      <h1 class="dob-title dob-title--hello">Welcome to MSME<b>47</b></h1><p class="dob-sub">Log in or create an account.</p>
      <div class="dob-fields">${field('Mobile number', 'phone', `+91 ${S.phone}`, { mode: 'tel' })}</div>
      ${agreeRow()}
      ${primary('Continue', 'next', { block: true, disabled: !S.agree })}</div>`, { bar: false, cls: 'is-auth', mitraLabel: 'Quick onboard with AI Mitra' }),
  otp: () => page(`<div class="dob-auth">
      ${head('Enter the OTP sent to<br>+91 •••••• 3210')}
      ${otpBoxes()}
      ${agreeRow()}
      ${primary('Continue', 'next', { block: true, disabled: !S.agree })}</div>`, { cls: 'is-auth' }),
  consent: () => page(`${head('Allow MSME47 to read your records', 'We use them to build your Bharat MSME Rank.')}
      <div class="dob-card dob-recs">${RECORDS.map(([k, t, s]) => `<div class="dob-rec"><img src="${REC(k)}" alt="" width="28" height="28"><span><b>${t}</b><span>${s}</span></span></div>`).join('')}</div>
      <p class="dob-note">${icon('shield-check', 16)}We only read your records. We never file or change anything.</p>
      ${actions(primary('Agree and continue', 'next'))}`),
  udyam: () => page(`${head('Enter your Udyam registration number', 'We’ll send an OTP to the number on your Udyam registration.')}
      <div class="dob-fields">${field('Udyam registration number', 'udyam', S.udyam, { ph: 'UDYAM-XX-00-0000000' })}</div>
      <div class="dob-actions dob-actions--split">${btn('Where can I find my Udyam number?', 'link', 'help-udyam')}${primary('Send OTP', 'next')}</div>`),
  'udyam-otp': () => page(`${head('Enter the OTP', 'Sent to ••••• 43210, the number on your Udyam registration.')}
      <div class="dob-tonal"><span><b>${esc(S.udyam)}</b><span>Udyam registration number</span></span>${btn('Change', 'link', 'back')}</div>
      <div class="dob-otpblock"><p class="dob-label">OTP</p>${otpBoxes()}</div>
      ${actions(primary('Verify', 'next'))}`),
  business: () => page(`${head('Check your business details', 'From your Udyam registration.')}
      ${bizCard()}
      <div class="dob-actions">${btn('Not your PAN? Correct it on Udyam', 'link', 'pan-wrong')}${primary('Yes, details are correct', 'next')}</div>`),
  gst: () => page(`${head('Verify your GSTINs', 'Pick the GSTINs you want to add on MSME47.<br>Each needs an OTP from the GST portal.')}
      <div class="dob-card dob-gst">${GSTINS.map(gstRow).join('')}</div>
      ${actions(skip() + primary('Continue', 'next', { disabled: ![...S.gstOn].some((i) => S.gstOk.has(i)) }))}`),
  itr: () => page(`${head('Upload your income tax returns', 'The JSON file from the income tax portal. Up to 3 years.')}
      ${S.itrs.length ? `<div class="dob-card dob-files">${S.itrs.map((y, i) => fileRow(ITR_YEARS[y][0], ITR_YEARS[y][1], 'itr-rm', i)).join('')}</div>` : ''}
      ${S.itrs.length < 3 ? drop('Choose files', 'or drag and drop JSON files here (up to 25 MB)', 'itr-add') : ''}
      ${actions(skip() + primary('Continue', 'next', { disabled: !S.itrs.length }))}`),
  bank: () => page(`${head('Add your bank statements', 'The last 12 months show us your cash flow.')}
      <div class="dob-card dob-opts">${[['aa', 'Fetch from Account Aggregator', 'Approve with an OTP. No passwords shared.'], ['pdf', 'Upload PDF statements', 'From net banking, the last 12 months for each account.']].map(([v, t, s]) => `<button type="button" class="dob-opt ${S.bank === v ? 'is-on' : ''}" data-act="bank" data-v="${v}" role="radio" aria-checked="${S.bank === v}">${radio(S.bank === v)}<span><b>${t}</b><span>${s}</span></span></button>`).join('')}</div>
      ${actions(skip('to-address') + primary('Continue', 'bank-go'))}`),
  accounts: () => page(`${head('Pick your bank accounts', 'Found through Account Aggregator using your PAN.')}
      <div class="dob-card dob-accs">${ACCOUNTS.map(([lg, n, no, t], i) => `<button type="button" class="dob-acc" data-act="acc" data-i="${i}" role="checkbox" aria-checked="${S.acc.has(i)}">${tick(S.acc.has(i))}<img src="${LOGO(lg)}" alt="" width="32" height="32"><span><b>${n} ••${no}</b><span>${t}</span></span></button>`).join('')}</div>
      ${btn('Upload PDFs instead', 'secondary', 'to-upload', { size: 'sm', right: 'upload', block: true, cls: 'dob-alt' })}
      ${actions(skip('to-address') + primary('Approve on Account Aggregator', 'to-address', { disabled: !S.acc.size }))}`),
  upload: () => page(`${head('Upload bank statements', 'PDFs from net banking, the last 12 months for each account.')}
      ${S.stm.length ? `<div class="dob-card dob-files">${S.stm.map((k, i) => fileRow(STATEMENTS[k][0], `${STATEMENTS[k][1]} · Dec 2025 – Nov 2026`, 'stm-rm', i)).join('')}</div>` : ''}
      ${S.stm.length < 3 ? drop('Add another account', 'or drop PDFs here · not password-protected', 'stm-add') : ''}
      ${actions(skip('to-address') + primary('Continue', 'to-address', { disabled: !S.stm.length }))}`),
  address: () => page(`${head('Lastly, choose your business address', 'Buyers and lenders will see this one.')}
      <div class="dob-card dob-addrs">${ADDRS.map(([t, a, tag], i) => `<div class="dob-addr ${S.addr === i ? 'is-on' : ''}"><button type="button" class="dob-addr__pick" data-act="addr" data-i="${i}" role="radio" aria-checked="${S.addr === i}">${radio(S.addr === i)}<span><b>${t}${tag ? ` <span class="dob-tag">${tag}</span>` : ''}</b><span>${a}</span></span></button>${S.addr === i ? btn('Edit', 'link', 'soon') : ''}</div>`).join('')}
        <div class="dob-addr__add">${btn('Add another address', 'link', 'soon')}</div></div>
      ${actions(skip('build') + primary('Finish and get Bharat MSME Rank', 'build'))}`),
  building: () => building(),
};
const bizCard = () => `<div class="dob-card dob-biz"><div class="dob-biz__top"><b>Ratan Fabrics Pvt. Ltd.</b><span>Surat, Gujarat</span></div>
    <dl class="dob-biz__grid">${DETAILS.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
const gstRow = ([g, st], i) => {
  const on = S.gstOn.has(i); const ok = S.gstOk.has(i); const open = on && !ok && S.gstOpen === i;
  return `<div class="dob-gstrow ${open ? 'is-open' : ''}">
      <div class="dob-gstrow__top"><button type="button" class="dob-gstrow__pick" data-act="gst" data-i="${i}" role="checkbox" aria-checked="${on}">${tick(on)}<span><b>${maskGstin(g)}</b><span>${st}</span></span></button>
        ${ok ? ui.badge({ label: 'Verified', tone: 'success' }) : on && !open ? btn('Verify', 'link', 'gst-open', { attrs: { 'data-i': i } }) : ''}</div>
      ${open ? `<div class="dob-gstrow__form">${field('GST portal username', `gu${i}`, GST_USER[i])}
        <div class="dob-otprow">${field('OTP', `go${i}`, '729414', { mode: 'numeric', help: 'Resend OTP in 0:24' })}${btn('Verify', 'outline', 'gst-verify', { attrs: { 'data-i': i } })}</div></div>` : ''}
    </div>`;
};

/* ---------------- Building your rank (Proposed motion, 40:1898 → 40:1970) ---------------- */
const BUILD = [['udyam', 'Udyam'], ['pan', 'PAN'], ['gst', 'GST'], ['itr', 'Income tax'], ['bank', 'Bank statements'], ['credit', 'Credit bureau']];
const READING = ['Udyam record', 'PAN', 'GST returns', 'income tax returns', 'bank statements', 'credit report'];
const readingOf = (n) => (n < 6 ? `Reading your ${READING[n]} · about a minute left` : 'Almost ready');
const statOf = (i, n) => (i < n ? `<span class="dob-chip__s is-ok">${icon('check-circle', 14)}Read</span>` : i === n ? '<span class="dob-chip__s is-run">Reading…</span>' : '<span class="dob-chip__s">Waiting</span>');
const building = () => {
  const n = S.build; // records read so far, 0–6
  const stat = (i) => statOf(i, n);
  const reading = readingOf(n);
  return `<section class="screen dob dob-build" style="--fill:${(n / 6).toFixed(3)}">${clouds()}<i class="cloud dob-cloud dob-cloud--d"></i>
    <div class="dob-orbit">${BUILD.map(([k, t], i) => `<div class="dob-chip dob-chip--${i} ${i < n ? 'is-read' : ''}"><img src="${REC(k)}" alt="" width="32" height="32"><span><b>${t}</b>${stat(i)}</span></div>`).join('')}
      <div class="dob-shield" aria-hidden="true"><img class="dob-shield__mono" src="${BMR('d_badge.png')}" alt=""><img class="dob-shield__col" src="${BMR('d_badge.png')}" alt=""></div></div>
    <div class="dob-build__tx"><h1 class="dob-title">Building your Bharat MSME Rank</h1><p class="dob-sub" aria-live="polite">${reading}</p>${btn('Go to dashboard', 'outline', 'dash')}</div>
    <button type="button" class="dob-ask" data-act="ask">${mitraMark(20)}<span>Ask AI Mitra</span></button></section>`;
};
// Each record turns Read in place (no re-render, so the chips don't land again); the shield fills from the bottom
function buildAfter() {
  const tick1 = () => {
    if (S.route !== 'building') return;
    const scr = app.querySelector('.dob-build'); if (!scr) return;
    if (S.build >= 6) { later(toDashboard, reduced ? 600 : 2400); return; }
    S.build += 1; const n = S.build;
    scr.style.setProperty('--fill', (n / 6).toFixed(3));
    scr.querySelectorAll('.dob-chip').forEach((c, i) => { c.classList.toggle('is-read', i < n); c.querySelector('.dob-chip__s').outerHTML = statOf(i, n); });
    scr.querySelector('.dob-build__tx .dob-sub').textContent = readingOf(n);
    later(tick1, reduced ? 250 : 1300);
  };
  later(tick1, reduced ? 250 : 1300);
}
function toDashboard() { try { sessionStorage.setItem('opl-bmr-revealed', '1'); } catch (_) { /* private mode */ } location.href = `${asset('../dashboard/')}?view=desktop#home`; }

/* ---------------- AI Mitra mode ---------------- */
// Earlier turns read in onSurfaceVariant; the newest turn and the question card are full strength. OTPs never echo.
const said = (lines) => `<div class="dob-ai">${mitraMark(24)}<div>${lines.map((l) => `<p>${l}</p>`).join('')}</div></div>`;
const me = (t) => `<div class="dob-me"><p>${esc(t)}</p></div>`;
const done = (t) => `<p class="dob-done">${icon('check-circle', 16)}${esc(t)}</p>`;
const past = (inner) => `<div class="dob-past">${inner}</div>`;
const qcard = (title, body, foot, o = {}) => `<div class="dob-q ${o.dashed ? 'is-dashed' : ''}"><p class="dob-q__t">${title}</p>${body}${foot ? `<div class="dob-q__foot">${foot}</div>` : ''}</div>`;
const chips = (list) => (list.length ? `<div class="dob-chips">${list.map(([q]) => `<button type="button" class="dob-qchip" data-act="ask-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>` : '');
const composer = (off) => `<form class="dob-compose ${off ? 'is-off' : ''}" data-compose><input data-input="msg" placeholder="${off ? 'Agree to start chatting with AI Mitra' : 'Ask AI Mitra anything'}" aria-label="Ask AI Mitra"${off ? ' disabled' : ''} autocomplete="off"><button type="submit" class="dob-send" aria-label="Send"${off ? ' disabled' : ''}>${icon('alt-arrow-right', 20)}</button></form>`;
// The step's likely snag, answered in the thread when tapped
const SNAGS = {
  'ai-udyam': [['I didn’t get the OTP', 'No problem. I’ve sent a new OTP to ••••• 43210. It can take up to a minute to arrive.']],
  'ai-business': [['Why do you need my PAN?', 'Your GST and income tax records are linked to your PAN, so I use it to find them. I only read them.']],
  'ai-gst': [['What if a GSTIN isn’t mine?', 'Leave it unticked. I only add the GSTINs you pick.']],
  'ai-itr': [['How do I get the JSON file?', 'On the income tax e-filing website, open e-File, then Income Tax Returns, then Download pre-filled data. Pick the year and save the JSON.']],
  'ai-bank': [['Can I upload PDFs instead?', 'Yes. Pick “Upload PDF statements” below and add the last 12 months for each account.']],
  'ai-address': [['Can I change this later?', 'Yes. You can change your business address in your profile any time.']],
};
const asked = () => (S.asked[S.route] || []).map(([q, a]) => me(q) + said([a])).join('');
const chat = (history, now, card, o = {}) => page(`<div class="dob-chat"><div class="dob-thread" data-thread>${history ? past(history) : ''}${now}${asked()}</div>
    <div class="dob-dock">${card}${chips((SNAGS[S.route] || []).filter(([q]) => !(S.asked[S.route] || []).some(([x]) => x === q)))}${composer(o.off)}</div></div>`, { mitra: false, cls: 'is-chat' });
const AI = {
  'ai-start': () => chat(done('Signed in as +91 •••••• 3210') + me('Quick onboard with AI Mitra'),
    said(['Hi Ankit, I’m AI Mitra. I’ll set up MSME47 with you in about 5 minutes.']),
    qcard('Can I read these records?', `<div class="dob-recs dob-recs--q">${RECORDS.map(([k, t, s]) => `<div class="dob-rec"><img src="${REC(k)}" alt="" width="24" height="24"><span><b>${t}</b><span>${s}</span></span></div>`).join('')}</div>
      <p class="dob-note">${icon('shield-check', 16)}We only read your records. We never file or change anything.</p>
      <p class="dob-note">${icon('shield-check', 16)}AI Mitra saves this chat to your account. You can delete it any time.</p>`, primary('Agree and continue', 'next')), { off: true }),
  'ai-udyam': () => chat(said(['Hi Ankit, I’m AI Mitra. I’ll set up MSME47 with you in about 5 minutes.', 'First, I need your permission to read your business records.']) + me('Agree and continue') + done('Allowed access to 6 records')
      + said(['What’s your Udyam registration number? It starts with UDYAM and is on your Udyam certificate.']) + me(S.udyam),
    said(['I’ve sent an OTP to the mobile number on your Udyam, ending 43210.']),
    qcard('Verify your Udyam', `<div class="dob-fields">${field('OTP', 'uotp', '729414', { mode: 'numeric', help: 'Resend OTP in 0:24' })}</div>`, btn('Change Udyam number', 'link', 'soon') + primary('Verify', 'next'))),
  'ai-business': () => chat(said(['I’ve sent an OTP to the mobile number on your Udyam, ending 43210.']) + me('OTP entered'),
    done('Read your Udyam record') + said(['Found your business. Do these details look right?']),
    `<div class="dob-q dob-q--biz">${bizCard()}<div class="dob-q__foot">${btn('Not your PAN? Correct it on Udyam', 'link', 'pan-wrong')}${primary('Yes, details are correct', 'next')}</div></div>`),
  'ai-gst': () => chat(said(['Your Udyam lists 4 GSTINs. Which ones should I add?']) + me('Added 3 GSTINs') + said(['Gujarat is verified. Maharashtra is next.']) + me('Where do I find my GST username?'),
    said(['It’s the username you use to sign in on gst.gov.in. If you’ve forgotten it, use “Forgot username” there, then come back to me.']),
    qcard(`Verify Maharashtra · ${maskGstin(GSTINS[1][0])}`, `<div class="dob-2col">${field('GST portal username', 'agu', GST_USER[1])}${field('OTP', 'ago', '318205', { mode: 'numeric', help: 'Resend OTP in 0:24' })}</div>`, skip() + primary('Verify', 'next'))),
  'ai-itr': () => chat(done('Udyam and PAN done') + done('GST done · 3 GSTINs verified'),
    said([S.viaAi ? 'Picking up where you left off in the form.' : 'GST is done.', 'Next is income tax.']),
    qcard('Upload your income tax returns', S.aiFile ? `<div class="dob-files dob-files--q">${fileRow(ITR_YEARS[0][0], ITR_YEARS[0][1], 'ai-file-rm', 0)}</div>` : `<div class="dob-drop dob-drop--q">${btn('Choose files', 'secondary', 'ai-file', { size: 'sm', right: 'upload' })}<p>or drop JSON files here · up to 25 MB each</p></div>`,
      skip() + primary('Continue', 'next', { disabled: !S.aiFile }), { dashed: !S.aiFile })),
  'ai-bank': () => chat(said(['Next is income tax. Upload your returns as JSON files from the income tax portal, up to 3 years.']) + me(S.aiFile ? 'Uploaded 1 file' : 'Skipped for now') + done(S.aiFile ? 'Income tax done · 1 year added' : 'Income tax skipped'),
    said(['Next: your bank statements for the last 12 months. They show lenders your cash flow.']) + me('Is sharing my statements safe?')
      + said(['Yes. An RBI-licensed Account Aggregator shares a read-only copy once, and you can withdraw consent any time.']),
    qcard('How should I get your statements?', `<div class="dob-opts">${[['aa', 'Fetch from Account Aggregator', 'Approve with an OTP. No passwords shared.'], ['pdf', 'Upload PDF statements', 'From net banking, for each account.']].map(([v, t, s]) => `<button type="button" class="dob-opt ${S.bank === v ? 'is-on' : ''}" data-act="bank" data-v="${v}" role="radio" aria-checked="${S.bank === v}">${radio(S.bank === v)}<span><b>${t}</b><span>${s}</span></span></button>`).join('')}</div>`, skip() + primary('Continue', 'next'))),
  // Not drawn in Figma: the address step in chat, built like the others (Proposed)
  'ai-address': () => chat(said(['Next: your bank statements for the last 12 months.']) + me(S.bank === 'aa' ? 'Fetch from Account Aggregator' : 'Upload PDF statements') + done('Bank statements done · 3 accounts'),
    said(['Last one. Which address should buyers and lenders see?']),
    qcard('Choose your business address', `<div class="dob-addrs dob-addrs--q">${ADDRS.map(([t, a, tag], i) => `<div class="dob-addr ${S.addr === i ? 'is-on' : ''}"><button type="button" class="dob-addr__pick" data-act="addr" data-i="${i}" role="radio" aria-checked="${S.addr === i}">${radio(S.addr === i)}<span><b>${t}${tag ? ` <span class="dob-tag">${tag}</span>` : ''}</b><span>${a}</span></span></button></div>`).join('')}</div>`,
      skip('build') + primary('Finish and get my rank', 'build'))),
};
Object.assign(SCREENS, AI);

/* ---------------- Flow ---------------- */
const FORM = ['signin', 'otp', 'consent', 'udyam', 'udyam-otp', 'business', 'gst', 'itr', 'bank', 'accounts', 'address', 'building'];
const AIFLOW = ['ai-start', 'ai-udyam', 'ai-business', 'ai-gst', 'ai-itr', 'ai-bank', 'ai-address', 'building'];
function nextOf(r) {
  if (r === 'otp') return S.wantAi ? 'ai-start' : 'consent';
  if (r === 'accounts' || r === 'upload') return 'address';
  const list = r.startsWith('ai-') ? AIFLOW : FORM; return list[list.indexOf(r) + 1] || 'building';
}
function go(route, { replace = false } = {}) {
  if (route === S.route) return;
  if (!replace) stack.push(S.route);
  if (route.startsWith('ai-') && !S.route.startsWith('ai-') && !S.guided) { S.guide = true; S.guided = true; }
  if (!route.startsWith('ai-')) S.guide = false;
  if (route === 'building') S.build = 0;
  S.route = route; move(render);
}
function back() { const r = stack.pop(); if (!r) return; S.route = r; move(render); }
function move(update) {
  if (reduced || !document.startViewTransition || document.hidden) { update(); return; }
  const t = document.startViewTransition(update); t.ready.catch(() => {}); t.finished.catch(() => {}); // quick clicks skip a transition; that's fine
}
function toast(text) {
  app.querySelector('.dob-toast')?.remove();
  app.insertAdjacentHTML('beforeend', `<div class="dob-toast toast" role="status">${esc(text)}</div>`);
  const el = app.querySelector('.dob-toast'); setTimeout(() => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 240); }, 2400);
}

/* ---------------- Render ---------------- */
let showTimer = null;
function render(reset = true) {
  if (reset) clearTimers();
  const keep = app.querySelector('[data-thread]')?.scrollTop;
  app.innerHTML = (SCREENS[S.route] || SCREENS.signin)();
  const th = app.querySelector('[data-thread]'); if (th) th.scrollTop = reset ? th.scrollHeight : (keep ?? th.scrollHeight);
  syncHash();
  if (S.route === 'building') buildAfter();
  autoShow();
}
// Sign-in showcase: the four tabs take turns (4 s, paused while the pointer is over the sky); a click picks one
function autoShow() {
  clearInterval(showTimer); const sky = app.querySelector('[data-show]'); if (!sky || reduced) return;
  let hold = false; const box = sky.closest('.dob-sky'); box.addEventListener('pointerenter', () => { hold = true; }); box.addEventListener('pointerleave', () => { hold = false; });
  showTimer = setInterval(() => { if (!app.querySelector('[data-show]')) { clearInterval(showTimer); return; } if (!hold && !document.hidden) setTab((S.tab + 1) % TABS.length); }, 4000);
}
function setTab(i) {
  S.tab = i;
  app.querySelectorAll('.dob-tab').forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
  app.querySelectorAll('.dob-show__p').forEach((p, k) => { p.classList.toggle('is-on', k === i); p.setAttribute('aria-hidden', String(k !== i)); });
}

/* ---------------- Actions ---------------- */
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const a = el.dataset.act; const i = +el.dataset.i;
  if (el.tagName === 'A') e.preventDefault();
  switch (a) {
    case 'next': go(nextOf(S.route)); break;
    case 'back': back(); break;
    case 'agree': if (e.target.closest('[data-act="terms"]')) return; S.agree = !S.agree; render(false); break;
    case 'terms': toast('Terms and Privacy policy open here in the product'); break;
    case 'save': toast('Saved. Pick up where you left off any time.'); break;
    case 'to-ai':
      if (S.route === 'signin') { S.wantAi = true; go('otp'); break; }
      if (S.route === 'otp') { go('ai-start'); break; }
      S.viaAi = true; go(TO_AI[S.route] || 'ai-start'); break;
    case 'to-form': S.viaAi = false; go(TO_FORM[S.route] || 'consent'); break;
    case 'guide-ok': S.guide = false; render(false); break;
    case 'tab': setTab(i); break;
    case 'help-udyam': toast('It’s on your Udyam certificate, and in the SMS you got when you registered.'); break;
    case 'pan-wrong': toast('This opens the Udyam portal, where you can correct your PAN'); break;
    case 'gst': if (S.gstOn.has(i)) S.gstOn.delete(i); else { S.gstOn.add(i); if (!S.gstOk.has(i)) S.gstOpen = i; } render(false); break;
    case 'gst-open': S.gstOpen = i; render(false); break;
    case 'gst-verify': S.gstOk.add(i); S.gstOpen = [...S.gstOn].sort((x, y) => x - y).find((k) => !S.gstOk.has(k)) ?? -1; render(false); break;
    case 'itr-rm': S.itrs.splice(i, 1); render(false); break;
    case 'itr-add': { const y = [0, 1, 2].find((k) => !S.itrs.includes(k)); if (y != null) S.itrs.push(y); render(false); break; }
    case 'stm-rm': S.stm.splice(i, 1); render(false); break;
    case 'stm-add': { const k = [0, 1, 2].find((x) => !S.stm.includes(x)); if (k != null) S.stm.push(k); render(false); break; }
    case 'bank': S.bank = el.dataset.v; render(false); break;
    case 'bank-go': go(S.bank === 'aa' ? 'accounts' : 'upload'); break;
    case 'acc': if (S.acc.has(i)) S.acc.delete(i); else S.acc.add(i); render(false); break;
    case 'to-upload': go('upload'); break;
    case 'to-address': go('address'); break;
    case 'addr': S.addr = i; render(false); break;
    case 'build': go('building'); break;
    case 'dash': toDashboard(); break;
    case 'ask': toast('AI Mitra on desktop opens here once it’s built'); break;
    case 'ai-file': S.aiFile = true; render(false); break;
    case 'ai-file-rm': S.aiFile = false; render(false); break;
    case 'ask-chip': { const q = el.dataset.q; const hit = (SNAGS[S.route] || []).find(([x]) => x === q); (S.asked[S.route] ||= []).push([q, hit ? hit[1] : '']); render(); break; }
    case 'soon': toast('Not part of this prototype yet'); break;
    default: break;
  }
});
app.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-compose]'); if (!f) return; e.preventDefault();
  const v = f.querySelector('input').value.trim(); if (!v) return;
  (S.asked[S.route] ||= []).push([v, 'Good question. In this prototype I can answer the questions in the chips above; the full AI Mitra answers anything about your onboarding.']);
  render();
});
app.addEventListener('input', (e) => {
  const k = e.target.dataset.input; if (!k) return;
  if (k === 'phone') S.phone = e.target.value.replace(/^\+91\s*/, ''); else if (k === 'udyam') S.udyam = e.target.value;
  if (k === 'msg') e.target.closest('form')?.classList.toggle('is-typing', !!e.target.value.trim());
});
app.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('[data-input="phone"], [data-input="udyam"]')) { e.preventDefault(); app.querySelector('.dob-col [data-act="next"]')?.click(); } });

/* ---------------- Hash and presenter panel ---------------- */
const ALL = Object.keys(SCREENS);
function syncHash() {
  if (location.hash.slice(1) !== S.route) history.replaceState(null, '', `${location.search}#${S.route}`);
  document.querySelectorAll('[data-jump]').forEach((x) => { if (x.dataset.jump === S.route) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current'); });
  document.querySelector('.pres')?.sync?.();
}
// Arriving on a screen from the panel sets up the state that screen shows
function fromHash() {
  const r = location.hash.slice(1); if (!ALL.includes(r)) { render(); return; }
  S = { ...fresh(), tab: S.tab };
  // The one-time guide shows where someone first arrives in AI Mitra: the start, and income tax joined from the form
  if (r.startsWith('ai-')) { S.guided = true; S.guide = r === 'ai-start' || r === 'ai-itr'; S.viaAi = r === 'ai-itr'; }
  stack.length = 0; const list = r.startsWith('ai-') ? AIFLOW : FORM; const at = list.indexOf(r);
  if (at > 0) stack.push(...list.slice(0, at)); else if (['upload'].includes(r)) stack.push(...FORM.slice(0, FORM.indexOf('accounts')));
  if (r.startsWith('ai-')) stack.unshift('signin', 'otp');
  S.route = r; render();
}
addEventListener('hashchange', () => { if (location.hash.slice(1) !== S.route) fromHash(); });
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (!a || location.hash.slice(1) !== a.dataset.jump) return; e.preventDefault(); fromHash(); });

(function presPanel() {
  const pres = document.querySelector('.pres'); const stage = document.querySelector('.stage'); if (!pres || !stage) return;
  // Desktop has its own steps (the form and the AI Mitra way through)
  const GROUPS = [
    ['Sign in', [['signin', 'Sign in · what MSME47 does'], ['otp', 'OTP']]],
    ['The form', [['consent', 'Allow access', 1], ['udyam', 'Udyam number', 2], ['udyam-otp', 'Udyam OTP'], ['business', 'Business details'], ['gst', 'GSTINs', 3], ['itr', 'Income tax returns', 4], ['bank', 'Bank statements', 5], ['accounts', 'Accounts · Account Aggregator'], ['upload', 'Upload PDF statements'], ['address', 'Business address', 6]]],
    ['With AI Mitra', [['ai-start', 'Start · allow access', 1], ['ai-udyam', 'Udyam OTP', 2], ['ai-business', 'Business details'], ['ai-gst', 'GST, with a question', 3], ['ai-itr', 'Income tax · from the form', 4], ['ai-bank', 'Bank statements', 5], ['ai-address', 'Business address · proposed', 6]]],
    ['Rank', [['building', 'Building your rank']]],
  ];
  pres.querySelectorAll(':scope > .pres__group').forEach((g) => g.remove());
  const reset = pres.querySelector('[data-reset]');
  pres.insertAdjacentHTML('beforeend', GROUPS.map(([label, rows]) => `<nav class="pres__group" aria-label="${label}"><p class="pres__label">${label}</p>${rows.map(([r, t, n], k) => `<a class="pres__link ${n || k === 0 ? '' : 'pres__link--sub'}" href="#${r}" data-jump="${r}">${n ? `<span class="pres__n">${n}</span>` : ''}${t}</a>`).join('')}</nav>`).join(''));
  if (reset) pres.append(reset);
  const KEY = 'opl-pres-hidden';
  const headEl = pres.querySelector('.pres__head'); const title = headEl.querySelector('.pres__title');
  const top = document.createElement('div'); top.className = 'pres__top'; title.replaceWith(top); top.append(title);
  const tools = document.createElement('div'); tools.className = 'pres__tools'; top.append(tools);
  if (reset) { reset.className = 'iconbtn iconbtn--ghost iconbtn--sm'; reset.innerHTML = icon('refresh', 16); reset.setAttribute('aria-label', 'Reset prototype'); reset.title = 'Reset prototype'; tools.append(reset); reset.addEventListener('click', () => { location.hash = '#signin'; location.reload(); }); }
  tools.insertAdjacentHTML('beforeend', ui.iconButton({ name: 'sidebar-minimalistic', label: 'Hide steps (Shift+P)', size: 'sm', attrs: { 'data-pres': 'hide' } }));
  const steps = document.createElement('div'); steps.className = 'pres__steps';
  [...pres.children].forEach((n) => { if (n !== headEl) steps.append(n); }); pres.append(steps);
  steps.querySelectorAll(':scope > .pres__group').forEach((g, k) => {
    const label = g.querySelector(':scope > .pres__label'); const rows = [...g.children].filter((n) => n !== label);
    const n = g.querySelectorAll('[data-jump]').length; const id = `pres-sec-${k}`;
    const body = document.createElement('div'); body.className = 'pres__items'; body.id = id; rows.forEach((r) => body.append(r));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pres__sec'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', id);
    b.innerHTML = `<span>${label?.textContent || ''}</span>${n ? `<span class="pres__count">${n}</span>` : ''}${icon('alt-arrow-down', 16)}`; label?.remove(); g.append(b, body);
  });
  const open = (g) => steps.querySelectorAll('.pres__sec').forEach((b) => b.setAttribute('aria-expanded', String(b.parentElement === g)));
  steps.addEventListener('click', (e) => { const b = e.target.closest('.pres__sec'); if (!b) return; const was = b.getAttribute('aria-expanded') === 'true'; steps.querySelectorAll('.pres__sec').forEach((x) => x.setAttribute('aria-expanded', 'false')); b.setAttribute('aria-expanded', String(!was)); });
  let curGroup = null;
  pres.sync = () => { const cur = steps.querySelector('[aria-current="step"]'); const g = cur?.closest('.pres__group'); if (g && g !== curGroup) { curGroup = g; open(g); cur.scrollIntoView({ block: 'nearest' }); } };
  stage.insertAdjacentHTML('afterbegin', `<button type="button" class="pres-show" data-pres="show" aria-label="Show steps (Shift+P)" title="Show steps (Shift+P)">${icon('sidebar-minimalistic', 20)}</button>`);
  const set = (hide, save = true) => { document.documentElement.toggleAttribute('data-pres-hidden', hide); if (save) { try { localStorage.setItem(KEY, hide ? '1' : '0'); } catch (_) { /* private mode */ } } };
  let saved = false; try { saved = localStorage.getItem(KEY) === '1'; } catch (_) { /* private mode */ }
  set(saved, false);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-pres]'); if (b) set(b.dataset.pres === 'hide'); });
  document.addEventListener('keydown', (e) => { if (e.shiftKey && e.key === 'P' && !e.target.closest?.('input, textarea, [contenteditable]')) set(!document.documentElement.hasAttribute('data-pres-hidden')); });
})();

if (q.get('w')) CANVAS.w = +q.get('w');
if (location.hash && ALL.includes(location.hash.slice(1))) fromHash(); else render();
