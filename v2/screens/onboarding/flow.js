// Onboarding · desktop view (?view=desktop). Built from Playground 8 (cHL6iFaeQQcdJHMNe8dyw9), page Onboarding,
// section 29:1122: Shreya's sign in (60:11118) and the value split, a form on white beside a sky that shows a piece of
// the product the record powers. Two ways through: the form ("Value · NN") and AI Mitra ("AI · NN").
//
// 20 Dec (Shreya: "Interactions are missing … the AI is not AI-ing"):
//   - The form asks: every field starts empty and waits for you (a saved-details suggestion fills it in one tap),
//     OTPs arrive and fill like an SMS, buttons work (spinner, then the next screen), uploads and checks take a moment.
//   - AI Mitra is one conversation, from the first screen: it thinks, types its reply, then asks with a card. Your
//     answers land in the thread, the sky follows the step, and you can type an answer or a question in the composer.
//
// Desktop and mobile are separate experiences (Shreya, 15 Dec), so this module draws its own screens; it shares the
// kit's tokens, components, the record art and the business data with mobile.
// Rulings carried from main: identifiers read back to the owner are masked (OPL, 19 Dec); Account Aggregator, not a
// named aggregator (OPL, 19 Dec); no "N of M" counters (18 Dec).
// The product pieces on the sky are 2x exports of Shreya's Figma panels (img/dsk); headings stay live text.
import * as ui from '../../js/ui.js';
import { icon } from '../../js/icons.js';
import { init } from '../../js/core.js';
import { rankStory } from './story.js';

init();
const app = document.getElementById('app');
// One flow, two views (Shreya, 20 Dec: rebuild mobile from desktop). The phone keeps Mallika's merged number + OTP
// screen (OPL, 18 Dec) and her welcome's place at the start; desktop's steps, copy, cards and AI Mitra run on both.
const PHONE = document.documentElement.dataset.view !== 'desktop';
if (!PHONE) app.classList.add('device--desktop'); else app.classList.add('dob-phone');
// Rank story (24 Dec, for review): ?story=rank. Each record moves the view across the owner's factory, and it ends in a
// reveal the owner taps. Desktop only; without the parameter everything below is as it was.
const RANK_STORY = !PHONE && new URLSearchParams(location.search).get('story') === 'rank';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = ui.esc;
const asset = (p) => new URL(p, import.meta.url).href;
const IMG = (n) => asset(`img/dsk/${n}.webp`);
const MARK = asset('../../assets/img/ai-mitra.svg');
const BMR = (p) => asset(`../../ports/bmr-intro/assets/${p}`);
const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 120) : ms));

/* ---------------- Canvas: the 1440 frame, zoomed to fit beside the presenter panel ---------------- */
const CANVAS = { w: 1440, h: 1024 }; // the Figma frame, 1440 × 1024
function fit() {
  if (PHONE) { const small = matchMedia('(max-width: 640px)').matches; const z = small ? Math.min(innerWidth / 390, innerHeight / 844) : Math.min(1, (innerHeight - 48) / 844); document.documentElement.style.setProperty('--ob-z', z.toFixed(4)); return; }
  const pres = document.querySelector('.pres');
  const room = innerWidth - (pres && getComputedStyle(pres).display !== 'none' && !document.documentElement.hasAttribute('data-pres-hidden') ? pres.offsetWidth : 0) - 112;
  app.style.setProperty('--dsk-fit', String(Math.max(0.4, Math.min(1, room / CANVAS.w, (innerHeight - 48) / CANVAS.h))));
}
fit(); addEventListener('resize', fit);
new MutationObserver(fit).observe(document.documentElement, { attributes: true, attributeFilter: ['data-pres-hidden', 'data-present'] });

/* ---------------- Data (the same business as mobile) ---------------- */
const SAMPLE = { phone: '98765 43210', udyam: 'UDYAM-GJ-22-0012345', otp: '482910', uotp: '729414' };
const maskPan = (p) => `${p.slice(0, 5)}••••${p.slice(-1)}`;
const maskGstin = (g) => `${g.slice(0, 7)}••••${g.slice(11)}`;
const digits = (v) => String(v || '').replace(/\D/g, '');
const maskPhone = (p) => `+91 •••••• ${digits(p).slice(-4)}`;
const fmtPhone = (v) => { const d = digits(v).replace(/^91(?=\d{10}$)/, '').slice(0, 10); return d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d; };
const UDYAM_RE = /^UDYAM-[A-Z]{2}-\d{2}-\d{7}$/;
const RECORDS = [
  ['udyam', 'Udyam', 'Business identity and category'],
  ['pan', 'PAN', 'From your Udyam registration'],
  ['gst', 'GST', 'Returns for each GSTIN you add'],
  ['itr', 'Income tax', 'ITR files you upload'],
  ['bank', 'Bank statements', 'Through Account Aggregator or PDF'],
  ['credit', 'Credit bureau', 'Loans and repayment history'],
];
const REC = (k) => asset(`img/rec/${k}.png`);
const DETAILS = [['PAN', maskPan('AABCR1234F')], ['Constitution', 'Private Limited'], ['Incorporated', '12 Mar 2016'], ['Enterprise type', 'Manufacturing'], ['Owner', 'Ankit Shah'], ['Udyam number', SAMPLE.udyam]];
const GSTINS = [['24AABCR1234F1Z5', 'Gujarat'], ['27AABCR1234F1Z3', 'Maharashtra'], ['08AABCR1234F1Z9', 'Rajasthan'], ['09AABCR1234F1Z7', 'Uttar Pradesh'], ['33AABCR1234F1Z1', 'Tamil Nadu']]; // the five on the Figma frame
const GST_USER = ['ratanfabrics_gj', 'ratanfabrics_mh', 'ratanfabrics_rj', 'ratanfabrics_up', 'ratanfabrics_tn'];
const ACCOUNTS = [['sbi', 'SBI', '4821', 'Current account'], ['bob', 'Bank of Baroda', '0937', 'Current account'], ['sbi', 'SBI', '1150', 'Cash credit']];
const LOGO = (k) => asset(`../loan-application/img/${k}.png`);
const ITR_YEARS = [['AY 2026-27', 'itr_2026-27.json'], ['AY 2025-26', 'itr_2025-26.json'], ['AY 2024-25', 'itr_2024-25.json']];
const STATEMENTS = [['SBI ••4821', 'statement_sbi.pdf'], ['Bank of Baroda ••0937', 'statement_bob.pdf'], ['SBI ••1150', 'statement_sbi_cc.pdf'], ['HDFC Bank ••2207', 'statement_hdfc.pdf']];
// a PDF is for an account you haven't ticked on Account Aggregator (statements 0–2 are its three accounts; HDFC Bank isn't on it)
const nextStatement = () => [0, 1, 2, 3].find((x) => !S.stm.some((f) => f.k === x) && !(S.accLoaded && S.acc.has(x)));
const ADDRS = [
  ['Ring Road, Surat', '12, Textile Market, Ring Road, Surat, Gujarat 395002', 'Registered office'],
  ['Sachin GIDC, Surat', 'Plot 214, Sachin GIDC, Surat, Gujarat 394230'],
  ['Bhiwandi, Thane', 'Gala 7, Kalher, Bhiwandi, Maharashtra 421302'],
];

/* ---------------- State ---------------- */
const fresh = () => ({
  route: PHONE ? 'welcome' : 'signin', tab: 0, sent: false,
  phone: '', agree: false, otp: '', udyam: '', uotp: '',
  gstOn: new Set([0, 1, 2]), gstOk: new Set([0]), gstOpen: 1, gstSent: new Set(), gstUser: {}, gstOtp: {},
  itrs: [], bank: 'aa', accLoaded: false, acc: new Set([0, 1, 2]), stm: [], addr: 0,
  // AI Mitra
  ai: null, thread: [], asked: new Set(), guide: false, guided: false, aiFile: [], editing: null, resume: null,
  build: 0, skipped: new Set(), at: 'scan', demo: null, // skipped, at and demo: the rank story
});
let S = fresh();
const stack = [];
let timers = [];
const later = (fn, ms) => { const t = setTimeout(fn, reduced ? Math.min(ms, 150) : ms); timers.push(t); return t; };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

/* ---------------- Atoms ---------------- */
const btn = (label, variant, act, o = {}) => ui.button({ label, variant, size: o.size || 'md', iconRight: o.right, iconLeft: o.left, disabled: o.disabled, block: o.block, className: o.cls, attrs: { 'data-act': act, ...(o.busy ? { 'data-busy': o.busy } : {}), ...(o.attrs || {}) } });
const primary = (label, act, o = {}) => btn(label, 'primary', act, { right: 'alt-arrow-right', ...o, cls: `dob-go ${o.cls || ''}` });
const mitraMark = (s = 24, cls = '') => `<img class="dob-mark ${cls}" src="${MARK}" width="${s}" height="${s}" alt="">`;
const TICK = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const tick = (on) => `<span class="dob-box ${on ? 'is-on' : ''}" aria-hidden="true">${on ? TICK : ''}</span>`;
const radio = (on) => `<span class="dob-radio ${on ? 'is-on' : ''}" aria-hidden="true"></span>`;
const head = (title, sub) => `<div class="dob-head"><h1 class="dob-title">${title}</h1>${sub ? `<p class="dob-sub">${sub}</p>` : ''}</div>`;
// A field that asks: empty, with the browser-style saved suggestion under it while it's empty and focused
const field = (label, key, value, o = {}) => `<div class="dob-field" data-field="${key}">${ui.textField({ label, value, size: o.size || 'md', placeholder: o.ph || '', help: o.help, attrs: { 'data-input': key, autocomplete: 'off', spellcheck: 'false', ...(o.mode ? { inputmode: o.mode } : {}), ...(o.max ? { maxlength: o.max } : {}) } })}
    ${o.suggest ? `<div class="dob-suggest" role="listbox" aria-label="Saved details"><button type="button" role="option" data-act="suggest" data-k="${key}" data-v="${esc(o.suggest[0])}">${icon(o.suggest[2] || 'user-rounded', 16)}<span><b>${esc(o.suggest[1] || o.suggest[0])}</b><span>${esc(o.suggest[3] || 'Saved on this device')}</span></span></button></div>` : ''}</div>`;
// OTP: six boxes over one real input, so typing, paste and the SMS fill all go the same way
const otpBox = (key) => { const v = S[key] || '';
  return `<div class="dob-otpwrap"><div class="dob-otp" data-otp="${key}">${Array.from({ length: 6 }, (_, i) => `<span class="dob-otp__b ${i < v.length ? 'is-full' : ''} ${i === v.length ? 'is-focus' : ''}">${esc(v[i] || '')}</span>`).join('')}
      <input class="dob-otp__in" data-input="${key}" inputmode="numeric" maxlength="6" value="${esc(v)}" aria-label="One-time password" autocomplete="one-time-code"></div>
    <p class="dob-meta" data-resend="${key}"><span data-sms></span><span data-count>Resend OTP in 0:24</span></p></div>`; };
const actions = (inner) => `<div class="dob-actions">${inner}</div>`;
// the ticked GSTINs still to verify, named, so a disabled Continue says why
const gstLeft = () => { const left = [...S.gstOn].sort((a, b) => a - b).filter((i) => !S.gstOk.has(i)).map((i) => GSTINS[i][1]);
  if (!left.length) return ''; const n = left.length > 1 ? `${left.slice(0, -1).join(', ')} and ${left[left.length - 1]}` : left[0];
  return `<p class="dob-left-note" role="status">Verify ${n} to continue, or untick ${left.length > 1 ? 'them' : 'it'}.</p>`; };
const skip = (act = 'skip') => btn('Skip for now', 'ghost', act);
const fileRow = (t, s, act, i, st = 2) => `<div class="dob-file ${st === 1 ? 'is-up' : ''}"><span class="dob-file__tx"><b>${esc(t)}</b><span>${st === 1 ? 'Uploading…' : esc(s)}</span>${st === 1 ? '<i class="dob-file__bar"><i></i></i>' : ''}</span>${st === 2 ? `<button type="button" class="dob-file__rm" data-act="${act}" data-i="${i}" aria-label="Remove ${esc(t)}">${icon('trash-bin-minimalistic', 20)}</button>` : ''}</div>`;
// The upload area: big, tonal, an icon on top, a white button so it stands out on the fill (Shreya, 20 Dec: "not noticeable at all")
const drop = (label, note, act) => `<div class="dob-drop" data-act="${act}" role="button" tabindex="0"><span class="dob-drop__i" aria-hidden="true">${icon('upload', 24)}</span>${btn(label, 'outline', act, { size: 'sm' })}<p>${esc(note)}</p></div>`;

const status = () => (PHONE ? `<div class="status" aria-hidden="true"><span>9:41</span><img class="ob-status" src="${asset('../discovery-hub/img/status.svg')}" alt="" width="68" height="22"></div>` : '');

/* ---------------- Steps: one list both modes share ----------------
   The form has a screen for each; AI Mitra asks for each in the chat. Switching keeps your place. */
const STEP = { signin: 0, otp: 0, consent: 1, udyam: 2, 'udyam-otp': 2, business: 2, gst: 3, itr: 4, bank: 5, accounts: 5, upload: 5, address: 6 };
const SECTION = ['Sign in', 'Allow access', 'Udyam and PAN', 'GST', 'Income tax', 'Bank statements', 'Business address'];
const PANEL_OF = { udyam: 'schemes', 'udyam-otp': 'schemes', business: 'profile', gst: 'gst', itr: 'itr', bank: 'bank', accounts: 'bank', upload: 'bank', address: 'rank' };
const FORM = ['signin', 'otp', 'consent', 'udyam', 'udyam-otp', 'business', 'gst', 'itr', 'bank', 'accounts', 'address'];

/* App bar: back + section · step on the left; actions on the right; a 3px line as the only divider */
// Desktop (Mallika, 23 Dec): the bar says what this is ("Set up your account", then the section), no "Step n/6", and one
// Manual | AI Mitra switch in the same place on every screen (it was a bar at the bottom of the form and a button at the
// top of the chat). The tip points at the switch each time you change mode.
const modeSwitch = (ai) => `<span class="dob-guidewrap">${ai ? `<button type="button" class="dob-modebtn" data-act="to-form">${icon('pen-2', 16)}Fill in manually</button>` : `<button type="button" class="dob-modebtn is-ai" data-act="to-ai">${mitraMark(16)}Fill with AI Mitra</button>`}${ai && S.guide ? `<span class="dob-guide" role="note"><span class="dob-guide__p">You’re filling this in with AI Mitra. Switch to the manual form here any time; your answers stay.</span>${btn('Got it', 'link', 'guide-ok')}</span>` : ''}</span>`;
const appbar = (step, ai) => {
  const n = STEP[step];
  if (!PHONE) return `<header class="dob-bar dob-bar--dsk" data-bar><div class="dob-bar__row">
      <div class="dob-bar__l ${ai ? 'is-chat' : ''}">${ai ? '' : `<button type="button" class="iconbtn iconbtn--ghost iconbtn--sm" data-act="back" aria-label="Back">${icon('alt-arrow-left', 20)}</button>`}
        <span class="dob-bar__name">${step === 'signin' || step === 'otp' ? 'Create your MSME47 account' : 'Set up your account'}</span>${n ? `<span class="dob-bar__dot" aria-hidden="true">·</span><span class="dob-bar__step">${esc(SECTION[n])}</span>` : ''}</div>
      <div class="dob-bar__r">${modeSwitch(ai)}${n ? btn('Save and exit', 'secondary', 'save', { size: 'sm' }) : ''}</div>
    </div><div class="dob-line" role="progressbar" aria-label="Onboarding progress" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${n || 0}"><i style="--p:${(n || 0) / 6}"></i></div>
  </header>`;
  return `<header class="dob-bar" data-bar><div class="dob-bar__row">
      <div class="dob-bar__l ${ai ? 'is-chat' : ''}">${ai ? '' : `<button type="button" class="iconbtn iconbtn--ghost iconbtn--sm" data-act="back" aria-label="Back">${icon('alt-arrow-left', 20)}</button>`}
        <span class="dob-bar__name">${n ? esc(SECTION[n]) : step === 'signin' && !PHONE ? 'Home' : ai || PHONE ? 'Sign in' : 'Back'}</span>${n && !PHONE ? `<span class="dob-bar__dot" aria-hidden="true">·</span><span class="dob-bar__step">Step ${n}/6</span>` : ''}</div>
      <div class="dob-bar__r">${ai ? `<span class="dob-guidewrap">${btn('Switch to manual', 'ghost', 'to-form', { size: 'sm' })}${S.guide ? `<span class="dob-guide" role="note"><span class="dob-guide__p">You can switch to the manual form any time. Your answers stay.</span>${btn('Got it', 'link', 'guide-ok')}</span>` : ''}</span>` : ''}${n && !(PHONE && ai) ? btn('Save and exit', 'secondary', 'save', { size: 'sm' }) : ''}</div>
    </div><div class="dob-line" role="progressbar" aria-label="Onboarding progress" aria-valuemin="0" aria-valuemax="6" aria-valuenow="${n || 0}"><i style="--p:${(n || 0) / 6}"></i></div>
  </header>`;
};
// The way into AI Mitra from every form screen (Shreya's bar); sign in says "Quick onboard"
const mitraBar = (label = 'Continue onboarding with AI Mitra') => `<button type="button" class="dob-mitrabar" data-act="to-ai">${mitraMark(20)}<span>${label.replace('AI Mitra', '<b>AI Mitra</b>')}</span><span class="dob-mitrabar__go">${icon('alt-arrow-right', 20)}</span></button>`;

/* ---------------- Right side: the sky and what this record powers ---------------- */
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
const clouds = () => `<i class="cloud dob-cloud dob-cloud--a" style="${drift(106, 0.4)}"></i><i class="cloud dob-cloud dob-cloud--b" style="${drift(85, 0.2)}"></i><i class="cloud dob-cloud dob-cloud--c" style="${drift(120, 0.7)}"></i>`;
// Export sizes (2x), so each piece holds its place before it loads and the centred sky never jumps
const SNIP_PX = { 'udyam-schemes': [1018, 657], 'business-profile': [1018, 918], 'gst-itc': [1003, 923], 'itr-tip': [1336, 1132], 'bank-insight': [1018, 608], 'rank-preview': [1018, 688], 'signin-loans': [1098, 1026], 'signin-subsidies': [1098, 1180], 'signin-analytics': [1000, 1258], 'signin-buyers': [1098, 1122] };
const snip = (n, w, cls = '') => `<img class="dob-snip ${cls}" src="${IMG(n)}" alt="" width="${SNIP_PX[n][0] / 2}" height="${SNIP_PX[n][1] / 2}" style="--w:${w}px" draggable="false">`;
// Welcome on the phone (Mallika, 22 Dec): the main card holds the middle and the rest floats around it, as in the first
// intro. The card is cut from the same export (k = scale from its 2x pixels); the floats are small cards of their own.
const cut = (n, [x, y, w, h], k, cls = '') => `<span class="dob-cut ${cls}" style="width:${Math.round(w * k)}px;height:${Math.round(h * k)}px"><img src="${IMG(n)}" alt="" draggable="false" style="width:${Math.round(SNIP_PX[n][0] * k)}px;left:${-Math.round(x * k)}px;top:${-Math.round(y * k)}px"></span>`;
// Floats sit off the card's corners (offsets from its edges), each on its own diagonal, and slide in from their side
const flt = (pos, d, inner, cls = '') => `<div class="dob-flt__f ${cls}" style="${pos};--d:${d};--fx:${/left/.test(pos) ? -1 : 1}">${inner}</div>`;
const fltRow = (logo, t, sub) => `${logo}<span><b>${t}</b>${sub ? `<span>${sub}</span>` : ''}</span>`;
const K = 0.33;
const FLOAT = {
  // Each float sits on a logo, a picture or empty space, never on the card's figures or names, and clear of the other
  'signin-loans': () => `<div class="dob-flt">${cut('signin-loans', [123, 83, 851, 451], K, 'dob-flt__main')}
    ${flt('left:-24px;top:-22px', 0, fltRow(cut('signin-loans', [162, 808, 96, 96], 0.33, 'is-logo'), 'Punjab National Bank', 'Working capital overdraft'))}
    ${flt('right:-24px;top:52px', 1, fltRow(cut('signin-loans', [162, 604, 96, 96], 0.33, 'is-logo'), 'Bank of Baroda', 'Working capital loans'))}</div>`,
  'signin-subsidies': () => `<div class="dob-flt">${cut('signin-subsidies', [211, 83, 676, 721], K, 'dob-flt__main')}
    ${flt('left:-32px;top:34px', 0, fltRow(cut('signin-subsidies', [242, 858, 96, 96], 0.33, 'is-logo'), 'Atmanirbhar Gujarat Scheme', ''))}
    ${flt('right:-24px;top:92px', 1, '<span><b>140+ Govt. Schemes · 80+ Industries</b></span>', 'is-pill')}</div>`,
  'signin-analytics': () => `<div class="dob-flt">${cut('signin-analytics', [83, 83, 834, 942], 0.3, 'dob-flt__main')}
    ${flt('right:-24px;top:-50px', 0, `${mitraMark(16)}<span><b>Ways to improve my Bharat MSME Rank?</b></span>`, 'is-pill')}</div>`,
  'signin-buyers': () => `<div class="dob-flt">${cut('signin-buyers', [191, 83, 716, 678], K, 'dob-flt__main')}
    ${flt('left:-32px;top:10px', 0, fltRow(cut('signin-buyers', [214, 814, 62, 62], 0.5, 'is-logo'), 'Request catalogue', ''))}
    ${flt('right:-24px;top:-50px', 1, fltRow(cut('signin-buyers', [214, 953, 62, 62], 0.5, 'is-logo'), 'Send a quotation', ''))}</div>`,
};
const PANELS = {
  schemes: { pill: 'Did you know?', h: 'Your Udyam category opens up schemes', s: 'Central and state schemes, matched to your business.', img: ['udyam-schemes', 509] },
  profile: { pill: 'Did you know?', h: 'Your Udyam is used to build your profile', s: 'These details help buyers and suppliers discover you.', img: ['business-profile', 509] },
  gst: { h: 'GST returns show how your sales move', s: 'AI Mitra turns them into insights like this one.', img: ['gst-itc', 502] },
  itr: { pill: 'Quick tip', h: 'Go to e-file and download pre-filled JSON', s: 'Visit the income tax e-filing website to get your JSON.', img: ['itr-tip', 668], bleed: true },
  bank: { h: 'See how your money moves', s: 'AI Mitra reads your statements and flags what changed.', img: ['bank-insight', 509] },
  rank: { h: 'Next, your Bharat MSME Rank', s: 'Built from every record you’ve added.', img: ['rank-preview', 509] },
};
const TABS = [['Loans', 'signin-loans', 549], ['Subsidies', 'signin-subsidies', 549], ['Business analytics', 'signin-analytics', 500], ['Buyers & Suppliers', 'signin-buyers', 549]];
const sky = (key) => {
  if (PHONE) return '';
  if (key === 'story') return story.panel();
  const p = PANELS[key];
  if (!p) return `<aside class="dob-sky dob-sky--town" data-panel="show" aria-label="What MSME47 does">
    <img class="dob-sky__bg" src="${IMG('signin-bg')}" alt="" draggable="false">
    <div class="dob-tabs" role="tablist" aria-label="MSME47">${TABS.map(([t], i) => `<button type="button" role="tab" class="dob-tab" aria-selected="${i === S.tab}" data-act="tab" data-i="${i}">${t}</button>`).join('')}</div>
    <div class="dob-show" data-show>${TABS.map(([, n, w], i) => `<div class="dob-show__p ${i === S.tab ? 'is-on' : ''}" role="tabpanel" aria-hidden="${i !== S.tab}">${snip(n, w)}${INDICATIVE}</div>`).join('')}</div>
  </aside>`;
  return `<aside class="dob-sky" data-panel="${key}" aria-label="What this record powers">${clouds()}
    <div class="dob-panel ${p.bleed ? 'is-bleed' : ''}">
      <div class="dob-panel__head">${p.pill ? `<span class="dob-pill">${p.pill}</span>` : ''}<h2 class="dob-panel__h">${p.h}</h2><p class="dob-panel__s">${p.s}</p></div>
      ${snip(p.img[0], p.img[1], 'dob-rise')}
    </div></aside>`;
};
// Swap the sky only when the step's piece changes, with a crossfade (AI Mitra steps don't redraw the whole screen)
function setSky(key) {
  if (PHONE) return;
  const cur = app.querySelector('[data-panel]'); if (!cur || cur.dataset.panel === (key || 'show')) { story?.sync(); return; }
  cur.insertAdjacentHTML('afterend', sky(key)); const nx = cur.nextElementSibling; nx.classList.add('dob-sky--in');
  cur.classList.add('dob-sky--out'); setTimeout(() => cur.remove(), reduced ? 0 : 420); autoShow(); story?.mount();
}

// Which piece the sky shows: with the rank story on, one place for every step after sign in
const panelOf = (form) => (RANK_STORY && STEP[form] ? 'story' : PANEL_OF[form]);
const panelOfAi = (s) => (RANK_STORY && STEP[AI[s]?.form] ? 'story' : AI[s]?.panel);

/* ---------------- Form screens ---------------- */
const page = (body, o = {}) => `<section class="screen dob ${PHONE ? 'is-phone' : ''} ${o.cls || ''}">${status()}<div class="dob-left">${o.bar === false ? '' : appbar(S.route, false)}<div class="dob-col">${body}</div>${o.mitra === false || !PHONE ? '' : mitraBar(o.mitraLabel)}</div>${sky(panelOf(S.route))}</section>`;
const agreeRow = (act = 'agree') => `<button type="button" class="dob-agree" data-act="${act}" role="checkbox" aria-checked="${S.agree}">${tick(S.agree)}<span>I agree to the <a href="#signin" data-act="terms">Terms</a> and <a href="#signin" data-act="terms">Privacy policy</a></span></button>`;
const phoneField = () => field('Mobile number', 'phone', S.phone ? `+91 ${S.phone}` : '', { size: 'lg', ph: '+91 00000 00000', mode: 'tel', suggest: [SAMPLE.phone, `+91 ${SAMPLE.phone}`, 'phone', 'Ankit Shah · saved on this device'] });
const udyamField = () => field('Udyam registration number', 'udyam', S.udyam, { size: 'lg', ph: 'UDYAM-XX-00-0000000', suggest: [SAMPLE.udyam, SAMPLE.udyam, 'document-text', 'Ratan Fabrics · from your last visit'] });
const VALID = {
  signin: () => (PHONE && S.sent ? S.otp.length === 6 : digits(S.phone).length === 10 && S.agree),
  otp: () => S.otp.length === 6,
  udyam: () => UDYAM_RE.test(S.udyam.trim().toUpperCase()),
  'udyam-otp': () => S.uotp.length === 6,
  // every GSTIN you tick is verified before you continue (20 Dec, Shreya: "we're able to proceed without verifying the remaining two")
  gst: () => S.gstOn.size > 0 && [...S.gstOn].every((i) => S.gstOk.has(i)),
  itr: () => S.itrs.length > 0 && S.itrs.every((f) => f.st === 2),
  accounts: () => S.accLoaded && S.acc.size > 0,
  // the AA accounts you ticked and the PDFs together (20 Dec, Shreya: uploading PDFs made the Account Aggregator accounts disappear)
  upload: () => S.stm.every((f) => f.st === 2) && (S.stm.length > 0 || (S.accLoaded && S.acc.size > 0)),
};
const PHONE_SCREENS = {
  // Welcome: the desktop sign-in's sky, its four tabs and their product cards, scaled for the phone
  // Welcome (20 Dec, after Mobbin: Revolut Business, Rocket Money, Zopa, N26). Story bars for the four things MSME47
  // does, one plain headline each, the hub's real card on the sky at a readable size fading into white, then one
  // primary and AI Mitra as the second way in. Tap the right or left half to move; it moves on its own every 4.5 s.
  welcome: () => `<section class="screen dob is-phone is-welcome" style="--story:${STORY_MS}ms">${clouds()}${status()}
    <div class="dob-welnav"><button type="button" class="iconbtn iconbtn--ghost iconbtn--sm dob-welback" data-act="home" aria-label="Back to the homepage">${icon('alt-arrow-left', 20)}</button><p>Welcome to MSME<b>47</b></p></div>
    <h1 class="dob-weltitle" aria-live="polite" data-welh>${STORY[S.tab]}</h1>
    <div class="dob-welstage" data-show>${TABS.map(([, n, w], i) => `<div class="dob-show__p ${FLOAT[n] ? 'is-flt' : ''} ${i === S.tab ? 'is-on' : ''}" aria-hidden="${i !== S.tab}">${FLOAT[n] ? FLOAT[n]() : snip(n, w)}</div>`).join('')}
      <button type="button" class="dob-welstage__tap is-prev" data-act="story-prev" aria-label="Previous"></button><button type="button" class="dob-welstage__tap is-next" data-act="story-next" aria-label="Next"></button></div>
    <div class="dob-wel">${INDICATIVE}${primary('Get started', 'next', { block: true })}${mitraBar('Quick onboard with AI Mitra')}</div></section>`,
  // One screen for the number and the OTP (Mallika's, OPL 18 Dec): Terms before the OTP; once sent, the OTP opens below
  signin: () => page(`${head('Sign in with your mobile number', S.sent ? `We sent a 6-digit OTP to ${maskPhone(S.phone)}.` : 'Use the number linked to your Udyam registration.')}
      <div class="dob-fields">${S.sent ? `<div class="dob-tonal"><span><b>+91 ${esc(S.phone)}</b><span>Mobile number</span></span>${btn('Change', 'link', 'change-number')}</div>` : phoneField()}</div>
      ${S.sent ? `<div class="dob-otpblock"><p class="dob-label">OTP</p>${otpBox('otp')}</div>` : agreeRow()}
      ${actions(primary(S.sent ? 'Verify' : 'Send OTP', 'next', { busy: S.sent ? 800 : 700, disabled: !VALID.signin() }))}`, { mitraLabel: 'Quick onboard with AI Mitra' }),
};
// One plain line per story (no figures we can't stand behind)
const STORY = ['Loan offers matched to your business', 'The government subsidies you qualify for', 'See how your business is really doing', 'Meet buyers and suppliers across India'];
const STORY_MS = 4500;
// the sign-in sky without its frame
const sky0 = () => `<img class="dob-sky__bg" src="${IMG('signin-bg')}" alt="" draggable="false">
    <div class="dob-welstage"><div class="dob-tabs" role="tablist" aria-label="MSME47">${TABS.map(([t], i) => `<button type="button" role="tab" class="dob-tab" aria-selected="${i === S.tab}" data-act="tab" data-i="${i}">${t}</button>`).join('')}</div>
    <div class="dob-show" data-show>${TABS.map(([, n, w], i) => `<div class="dob-show__p ${i === S.tab ? 'is-on' : ''}" role="tabpanel" aria-hidden="${i !== S.tab}">${snip(n, w)}</div>`).join('')}</div></div>`;
// 20 Dec demo call: the loan and other figures on the sign-in pictures are samples
const INDICATIVE = '<p class="dob-indic">Figures are indicative only.</p>';
const SCREENS = {
  signin: () => page(`<div class="dob-auth">
      <h1 class="dob-title dob-title--hello">Welcome to MSME<b>47</b></h1><p class="dob-sub">Log in or create an account.</p>
      <div class="dob-fields">${phoneField()}</div>
      ${agreeRow()}
      ${primary('Continue', 'next', { block: true, busy: 700, disabled: !VALID.signin() })}</div>`, { cls: 'is-auth', mitraLabel: 'Quick onboard with AI Mitra' }),
  otp: () => page(`<div class="dob-auth">
      ${head(`Enter the OTP sent to<br>${maskPhone(S.phone || SAMPLE.phone)}`)}
      ${otpBox('otp')}
      ${primary('Verify and continue', 'next', { block: true, busy: 800, disabled: !VALID.otp() })}
      ${btn('Change number', 'link', 'back', { cls: 'dob-change' })}</div>`, { cls: 'is-auth' }),
  consent: () => page(`${RANK_STORY ? head('Find out how healthy your business is', 'Allow MSME47 to read these records. We use them for your Bharat MSME Rank.') : head('Allow MSME47 to read your records', 'We use them to build your Bharat MSME Rank.')}
      <div class="dob-card dob-recs">${RECORDS.map(([k, t, s], i) => `<div class="dob-rec" style="--d:${i}"><img src="${REC(k)}" alt="" width="32" height="32"><span><b>${t}</b><span>${s}</span></span></div>`).join('')}</div>
      <p class="dob-note">${icon('shield-check', 16)}We only read your records. We never file or change anything.</p>
      ${actions(primary('Agree and continue', 'next', { busy: 500 }))}`),
  udyam: () => page(`${head('Enter your Udyam registration number', 'We’ll send an OTP to the number on your Udyam registration.')}
      <div class="dob-fields">${udyamField()}</div>
      <div class="dob-actions dob-actions--split">${btn('Where can I find my Udyam number?', 'link', 'help-udyam')}${primary('Send OTP', 'next', { busy: 700, disabled: !VALID.udyam() })}</div>`),
  'udyam-otp': () => page(`${head('Enter the OTP', 'Sent to ••••• 43210, the number on your Udyam registration.')}
      <div class="dob-tonal"><span><b>${esc(S.udyam || SAMPLE.udyam)}</b><span>Udyam registration number</span></span>${btn('Change', 'link', 'back')}</div>
      <div class="dob-otpblock"><p class="dob-label">OTP</p>${otpBox('uotp')}</div>
      ${actions(primary('Verify', 'next', { busy: 1400, disabled: !VALID['udyam-otp']() }))}`),
  business: () => page(`${head('Check your business details', 'From your Udyam registration.')}
      ${bizCard(true)}
      <div class="dob-actions">${btn('Not your PAN? Correct it on Udyam', 'link', 'pan-wrong')}${primary('Yes, details are correct', 'next', { busy: 500 })}</div>`),
  gst: () => page(`${head('Verify your GSTINs', 'Pick the GSTINs you want to add on MSME47.<br>Each needs an OTP from the GST portal.')}
      <div class="dob-card dob-gst">${GSTINS.map(gstRow).join('')}</div>
      ${gstLeft()}${actions(skip() + primary('Continue', 'next', { busy: 500, disabled: !VALID.gst() }))}`),
  itr: () => page(`${head('Upload your income tax returns', 'The JSON file from the income tax portal. Up to 3 years.')}
      ${S.itrs.length ? `<div class="dob-card dob-files">${S.itrs.map((f, i) => fileRow(ITR_YEARS[f.y][0], ITR_YEARS[f.y][1], 'itr-rm', i, f.st)).join('')}</div>` : ''}
      ${S.itrs.length < 3 ? drop('Choose files', 'or drag and drop JSON files here (up to 25 MB)', 'itr-add') : ''}
      ${howTo()}
      ${actions(skip() + primary('Continue', 'next', { busy: 500, disabled: !VALID.itr() }))}`),
  bank: () => page(`${head('Add your bank statements', 'The last 12 months show us your cash flow.')}
      <div class="dob-card dob-opts">${bankOpts()}</div>
      ${actions(skip() + primary('Continue', 'bank-go', { busy: 400 }))}`),
  accounts: () => page(`${head('Pick your bank accounts', 'Found through Account Aggregator using your PAN.')}
      <div class="dob-card dob-accs">${S.accLoaded ? accRows() : `<div class="dob-finding" role="status">${icon('magnifer', 16)}Finding accounts linked to your PAN…</div>${'<div class="dob-skel"><i></i><span><i></i><i></i></span></div>'.repeat(3)}`}</div>
      ${btn('Add PDF statements', 'secondary', 'to-upload', { size: 'sm', right: 'upload', block: true, cls: 'dob-alt' })}
      ${actions(skip() + primary('Approve on Account Aggregator', 'next', { busy: 1500, disabled: !VALID.accounts() }))}`),
  upload: () => { const aa = S.accLoaded; return page(`${head(aa ? 'Add PDF statements' : 'Upload bank statements', aa ? 'For accounts not on Account Aggregator. PDFs from net banking, the last 12 months.' : 'PDFs from net banking, the last 12 months for each account.')}
      ${aa ? `<p class="dob-label">Through Account Aggregator</p><div class="dob-card dob-accs">${accRows()}</div><p class="dob-label">PDF statements</p>` : ''}
      ${S.stm.length ? `<div class="dob-card dob-files">${S.stm.map((f, i) => fileRow(STATEMENTS[f.k][0], `${STATEMENTS[f.k][1]} · Dec 2025 – Nov 2026`, 'stm-rm', i, f.st)).join('')}</div>` : ''}
      ${S.stm.length < 3 ? drop(S.stm.length ? 'Add another account' : 'Choose files', 'or drop PDFs here · not password-protected', 'stm-add') : ''}
      ${actions(skip() + primary(aa && S.acc.size ? 'Approve on Account Aggregator' : 'Continue', 'next', { busy: aa && S.acc.size ? 1500 : 500, disabled: !VALID.upload() }))}`); },
  address: () => page(`${head('Lastly, choose your business address', 'Buyers and lenders will see this one.')}
      <div class="dob-card dob-addrs">${addrRows(true)}<div class="dob-addr__add">${btn('Add another address', 'link', 'soon')}</div></div>
      ${actions(skip('build') + primary('Finish and get Bharat MSME Rank', 'build', { busy: 700 }))}`),
  building: () => (RANK_STORY ? story.check() : building()),
};
if (PHONE) Object.assign(SCREENS, PHONE_SCREENS);
// The ITR how-to video (Figma frame 79), at the foot of the phone screen (Mallika, 22 Dec: it had gone missing)
const howTo = () => !PHONE ? `<button type="button" class="dob-vrow" data-act="video"><span class="dob-vrow__i">${icon('play', 18)}</span><span class="dob-vrow__tx"><b>Watch how to upload the JSON file</b><span>${RANK_STORY ? 'On the portal: e-File, Income Tax Returns, Download Pre-Filled Data' : '40-second video, step by step'}</span></span>${icon('alt-arrow-right', 20)}</button>` : `<button type="button" class="dob-video" data-act="video"><span class="dob-video__img"><img src="${asset('img/itr-video.jpg')}" alt="" width="340" height="106"></span><span class="dob-video__tx"><b>Watch how to upload JSON file</b><span>Watch a 40-sec how-to.</span></span></button>`;
const bizCard = (rise) => `<div class="dob-card dob-biz ${rise ? 'dob-rise' : ''}"><div class="dob-biz__top"><b>Ratan Fabrics Pvt. Ltd.</b><span>Surat, Gujarat</span></div>
    <dl class="dob-biz__grid">${DETAILS.map(([k, v], i) => `<div style="--d:${i}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`;
const bankOpts = () => [['aa', 'Fetch from Account Aggregator', 'Approve with an OTP. No passwords shared.'], ['pdf', 'Upload PDF statements', 'From net banking, the last 12 months for each account.']].map(([v, t, s]) => `<button type="button" class="dob-opt ${S.bank === v ? 'is-on' : ''}" data-act="bank" data-v="${v}" role="radio" aria-checked="${S.bank === v}">${radio(S.bank === v)}<span><b>${t}</b><span>${s}</span></span></button>`).join('');
const accRows = () => ACCOUNTS.map(([lg, n, no, t], i) => `<button type="button" class="dob-acc dob-rise" style="animation-delay:${i * 70}ms" data-act="acc" data-i="${i}" role="checkbox" aria-checked="${S.acc.has(i)}">${tick(S.acc.has(i))}<img src="${LOGO(lg)}" alt="" width="40" height="40"><span><b>${n} ••${no}</b><span>${t}</span></span></button>`).join('');
const addrRows = (edit) => ADDRS.map(([t, a, tag], i) => `<div class="dob-addr ${S.addr === i ? 'is-on' : ''}"><button type="button" class="dob-addr__pick" data-act="addr" data-i="${i}" role="radio" aria-checked="${S.addr === i}">${radio(S.addr === i)}<span><b>${t}${tag && !PHONE ? ` <span class="dob-tag">${tag}</span>` : ''}</b>${tag && PHONE ? `<span class="dob-addr__k">${tag}</span>` : ''}<span>${a}</span></span></button>${edit && S.addr === i ? btn('Edit', 'link', 'soon') : ''}</div>`).join('');
// GST, one row at a time: username → Send OTP → the OTP arrives → Verify
const gstRow = ([g, st], i) => {
  const on = S.gstOn.has(i); const ok = S.gstOk.has(i); const open = on && !ok && S.gstOpen === i; const sent = S.gstSent.has(i);
  return `<div class="dob-gstrow ${open ? 'is-open' : ''}" data-row="${i}">
      <div class="dob-gstrow__top"><button type="button" class="dob-gstrow__pick" data-act="gst" data-i="${i}" role="checkbox" aria-checked="${on}">${tick(on)}<span><b>${maskGstin(g)}</b><span>${st}</span></span></button>
        ${ok ? `<span class="dob-pop">${ui.badge({ label: 'Verified', tone: 'success' })}</span>` : on && !open ? btn('Verify', 'link', 'gst-open', { attrs: { 'data-i': i } }) : ''}</div>
      ${open ? `<div class="dob-gstrow__form">${PHONE && sent ? `<p class="dob-gstuser"><span>Username</span><b>${esc(S.gstUser[i] || '')}</b></p>` : field('GST portal username', `gu${i}`, S.gstUser[i] || '', { ph: 'Username', suggest: [GST_USER[i], GST_USER[i], 'user-rounded', 'Used on gst.gov.in'] })}
        ${sent ? `<div class="dob-otprow">${field('OTP', `go${i}`, S.gstOtp[i] || '', { mode: 'numeric', max: 6, ph: '6-digit OTP', help: 'Resend OTP in 0:24' })}${btn('Verify', 'outline', 'gst-verify', { busy: 900, disabled: (S.gstOtp[i] || '').length < 6, attrs: { 'data-i': i } })}</div>`
          : btn('Send OTP', 'outline', 'gst-send', { busy: 700, disabled: !(S.gstUser[i] || '').trim(), attrs: { 'data-i': i } })}</div>` : ''}
    </div>`;
};

/* ---------------- Building your rank (Proposed motion, 40:1898 → 40:1970) ---------------- */
const BUILD = [['udyam', 'Udyam'], ['pan', 'PAN'], ['gst', 'GST'], ['itr', 'Income tax'], ['bank', 'Bank statements'], ['credit', 'Credit bureau']];
const READING = ['Udyam record', 'PAN', 'GST returns', 'income tax returns', 'bank statements', 'credit report'];
const BUILD_MS = [1100, 900, 1700, 1400, 1600, 1200]; // GST and bank take longest, so they read longest
// What each record told us, from this session's answers: the wait shows real findings, not a bare tick
const FOUND = () => (PHONE ? ['Since 2016', 'Matched', `${S.gstOn.size || 1} GSTIN${S.gstOn.size === 1 ? '' : 's'}`, `${S.itrs.length || ITR_YEARS.length} years`, '12 months', 'Found'] : ['Manufacturing · since 2016', 'Matches your Udyam', `${S.gstOn.size || 1} GSTIN${S.gstOn.size === 1 ? '' : 's'} · 36 months`,
  `${S.itrs.length || ITR_YEARS.length} years of returns`, S.bank === 'aa' ? `${S.acc.size || 1} account${S.acc.size === 1 ? '' : 's'} · 12 months` : '12 months of statements', 'Report found']); // the phone keeps them short so the chips clear the shield
const readingOf = (n) => (n < 6 ? `Reading your ${READING[n]}` : 'Putting it together');
const statOf = (i, n) => (i < n ? `<span class="dob-chip__s is-ok">${icon('check-circle', 14)}${FOUND()[i]}</span>` : i === n ? '<span class="dob-chip__s is-run">Reading…</span>' : '<span class="dob-chip__s">Waiting</span>');
// Fog over the sky while the records are read (the landing's clouds drawn in code, sky.js): it thins as the badge fills,
// and when the rank lands the clouds part, the fog lifts and the sky deepens behind the badge
const FOG = [['tl', 'puff', 3], ['tr', 'puff', 21], ['l', 'puff-wide', 7], ['r', 'puff-wide', 12], ['b', 'bank', 9]];
const chipState = (i, n) => (i < n ? 'is-read' : i === n ? 'is-run' : '');
const building = () => `<section class="screen dob dob-build ${PHONE ? 'is-phone' : ''}" style="--fill:${(S.build / 6).toFixed(3)}">${status()}${clouds()}<i class="cloud dob-cloud dob-cloud--d"></i>
    <div class="dob-fog" aria-hidden="true"><i class="dob-fog__deep"></i><i class="dob-fog__veil"></i>${FOG.map(([k, kind, seed]) => `<img class="dob-fog__c dob-fog__c--${k}" data-cloud="${kind}" data-seed="${seed}" alt="">`).join('')}</div>
    <i class="dob-out" aria-hidden="true"></i>
    <div class="dob-orbit"><svg class="dob-wires" aria-hidden="true"></svg>${BUILD.map(([k, t], i) => `<div class="dob-chip dob-chip--${i} ${chipState(i, S.build)}" style="--i:${i}"><img src="${REC(k)}" alt="" width="40" height="40"><span><b>${PHONE && k === 'bank' ? 'Bank' : t}</b>${statOf(i, S.build)}</span></div>`).join('')}
      <div class="dob-shield" aria-hidden="true"><img class="dob-shield__mono" src="${BMR('d_badge.png')}" alt=""><img class="dob-shield__col" src="${BMR('d_badge.png')}" alt=""></div>
      <div class="dob-rank" aria-hidden="true"><canvas class="dob-rank__canvas"></canvas>${PHONE ? '' : `<img class="dob-rank__poster" src="${asset('../landing/img/bmr3d/poster.webp')}" alt="">`}</div></div>
    <div class="dob-build__tx"><h1 class="dob-title">Building your Bharat MSME Rank</h1><p class="dob-sub" aria-live="polite">${readingOf(S.build)}</p>${btn('Go to dashboard', 'outline', 'dash')}</div>
    <button type="button" class="dob-ask" data-act="ask">${mitraMark(20)}<span>Ask AI Mitra</span></button></section>`;
// A dotted wire runs from every record into the badge from the start; dots flow along the one being read,
// and a read record's wire stays, a little stronger. The chips hold still, so the wires stay attached.
function drawWires(scr) {
  const orbit = scr.querySelector('.dob-orbit'), svg = orbit.querySelector('.dob-wires');
  const W = orbit.offsetWidth, H = orbit.offsetHeight, cx = W / 2, cy = H / 2, r = scr.querySelector('.dob-rank').offsetWidth * 0.4; // the hex is ~79% of its stage wide
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = [...orbit.querySelectorAll('.dob-chip')].map((c, i) => {
    const left = c.offsetLeft + c.offsetWidth / 2 < cx, x0 = left ? c.offsetLeft + c.offsetWidth + 10 : c.offsetLeft - 10, y0 = c.offsetTop + c.offsetHeight / 2;
    const a = Math.atan2(y0 - cy, x0 - cx), x1 = cx + Math.cos(a) * r, y1 = cy + Math.sin(a) * r;
    const mx = (x0 + x1) / 2;
    return `<path class="dob-wire" d="M${x0.toFixed(1)} ${y0.toFixed(1)} C${mx.toFixed(1)} ${y0.toFixed(1)} ${mx.toFixed(1)} ${y1.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}"/>`;
  }).join('');
}
const replay = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
// Each record lights up in turn (mono → colour) and its finding replaces Reading…; only the two records that change
// are touched, so nothing already on screen restarts. The 3D badge fills with colour as the records come in.
// Desktop finale: the badge turns once and the 2 lands, then what the rank means. Phone: ready, then bmr-intro.
function buildAfter() {
  const scr = app.querySelector('.dob-build'); if (!scr) return;
  drawWires(scr);
  import('../landing/sky.js').then(({ paintSky }) => paintSky(scr)).catch(() => {});
  const chips = [...scr.querySelectorAll('.dob-chip')], wires = [...scr.querySelectorAll('.dob-wire')];
  const paint = (n, only) => {
    chips.forEach((c, i) => {
      if (only && !only.includes(i)) return;
      c.classList.remove('is-run', 'is-read'); const st = chipState(i, n); if (st) c.classList.add(st);
      c.querySelector('.dob-chip__s').outerHTML = statOf(i, n);
      wires[i]?.classList.toggle('is-on', i === n); wires[i]?.classList.toggle('is-done', i < n);
    });
    const sub = scr.querySelector('.dob-build__tx .dob-sub'); sub.textContent = readingOf(n); replay(sub, 'dob-swap');
  };
  paint(S.build);
  let badge = null;
  import('./badge3d.js').then(({ mountRank }) => mountRank(scr.querySelector('.dob-rank__canvas'), asset('../landing/img/bmr3d/bmr-2.glb')))
    .then((b) => { if (!scr.isConnected) return; badge = b; scr.dob = b; b.setFill(S.build / 6); scr.classList.add('is-3d'); })
    .catch(() => {});
  scr.addEventListener('rank-lost', () => { scr.classList.remove('is-3d'); badge = null; });
  const step = () => {
    if (S.route !== 'building' || !scr.isConnected) return;
    S.build += 1; const n = S.build;
    scr.style.setProperty('--fill', (n / 6).toFixed(3)); badge?.setFill(n / 6);
    paint(n, [n - 1, n]);
    if (n < 6) { later(step, BUILD_MS[n]); return; }
    later(() => {
      scr.classList.add('is-done');
      const tx = scr.querySelector('.dob-build__tx');
      if (PHONE) {
        // the phone's rank lands in bmr-intro (intro slides, then Discover my BMR), so this only says it's ready
        tx.innerHTML = `<h1 class="dob-title">Your Bharat MSME Rank is ready</h1><p class="dob-sub" aria-live="polite">Six records read. Let’s see where you stand.</p>${primary('See my rank', 'dash')}`;
        replay(tx, 'dob-rise'); later(toDashboard, 2900); return;
      }
      badge?.reveal(); readyDashboard();
      later(() => {
        tx.innerHTML = `<h1 class="dob-title">Your Bharat MSME Rank is 1</h1><p class="dob-sub" aria-live="polite">Excellent. Here’s what your rank means.</p>`;
        replay(tx, 'dob-rise');
      }, badge ? 900 : 0);
      later(() => {
        tx.insertAdjacentHTML('beforeend', `<ul class="dob-means">${MEANS.map(([ic, t, d], i) => `<li style="--i:${i}"><span class="dob-means__ic">${icon(ic, 20)}</span><b>${t}</b><span>${d}</span></li>`).join('')}</ul>${primary('Go to dashboard', 'dash', { cls: 'dob-means__go' })}`);
      }, badge ? 2300 : 1400);
    }, 600);
  };
  later(step, BUILD_MS[S.build] || 1200);
}
// What your rank means: the phone's four intro slides (bmr-intro), as one short row under the badge on desktop
const MEANS = [
  ['heart-pulse', 'A health score for your business', 'It shows how financially healthy your business is.'],
  ['medal-ribbon-star', 'The closer to 1, the better', 'Businesses are ranked 1 to 10. 1 is the strongest.'],
  ['graph-up', 'A strong rank helps you grow', 'Better interest rates, easier loans and more trust from buyers.'],
  ['refresh', 'Your records shape it', 'It updates every month. We’ll show you how to improve it.'],
];
// Desktop, rank shown: hand over instead of cutting. The canvas eases to the dashboard's frame (1440 × 900, fitted the
// dashboard's way), the words and the sky fade to the dashboard's background, and the badge settles face-on exactly
// where the dashboard's BMR card shows it; then the dashboard crossfades in around it.
const DASH = { w: 1440, h: 900, badge: { x: 1224.5, y: 308.75, h: 97.5 } }; // measured on dashboard ?view=desktop#home
function handoff() {
  const scr = app.querySelector('.dob-build');
  if (PHONE || reduced || !scr || !scr.classList.contains('is-done')) { toDashboard(); return; }
  if (scr.classList.contains('is-leaving')) return;
  if (!document.documentElement.hasAttribute('data-present')) {
    const pres = document.querySelector('.pres');
    const room = innerWidth - (pres && getComputedStyle(pres).display !== 'none' ? pres.offsetWidth : 0) - 112;
    app.style.setProperty('--dsk-fit', String(Math.max(0.4, Math.min(1, room / DASH.w, (innerHeight - 48) / DASH.h))));
    app.classList.add('is-handoff');
  }
  // the badge's hex fills 86.6% of its stage (camera fov 20°, z 7.2, badge 2.2 tall), so this stage size matches
  const rank = scr.querySelector('.dob-rank'), stage = rank.offsetWidth, ox = rank.offsetLeft + rank.offsetParent.offsetLeft - rank.offsetParent.offsetWidth / 2, oy = rank.offsetTop + rank.offsetParent.offsetTop;
  rank.style.setProperty('--to', `translate(calc(-50% + ${(DASH.badge.x - ox).toFixed(1)}px), calc(-50% + ${(DASH.badge.y - oy).toFixed(1)}px)) scale(${(DASH.badge.h / 0.866 / stage).toFixed(4)})`);
  scr.classList.add('is-leaving'); scr.dob?.land();
  // just before leaving, the badge becomes a still of its last frame, so the crossfade never catches an empty canvas
  later(() => {
    const url = scr.dob?.still(), img = scr.querySelector('.dob-rank__poster');
    if (url && img) { img.onload = () => { scr.classList.add('is-still'); toDashboard(); }; img.onerror = toDashboard; img.src = url; } else toDashboard();
  }, 470);
}
// The dashboard, built in the background the moment the rank lands (it reads "revealed" then, so it opens with the
// badge already in place); its own address, so Chrome uses this copy and not one the shell built before the rank existed
const DASH_URL = () => `${asset('../dashboard/')}?view=desktop&from=rank#home`;
function readyDashboard() {
  try { sessionStorage.setItem('opl-bmr-revealed', '1'); } catch (_) { /* private mode */ }
  if (document.querySelector('script[data-ready="dash"]') || !HTMLScriptElement.supports?.('speculationrules')) return;
  // the shell asked Chrome to build every other hub ahead, and Chrome builds only so many: here the only way on is
  // the dashboard, so withdraw those and ask for this one
  document.querySelectorAll('script[type="speculationrules"]:not([data-ready])').forEach((x) => x.remove());
  const r = document.createElement('script'); r.type = 'speculationrules'; r.dataset.ready = 'dash';
  r.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: [DASH_URL()], eagerness: 'immediate' }] });
  document.head.append(r);
}
// Desktop opens its dashboard; the phone goes on to Mallika's rank reveal and the What is BMR slides (bmr-intro), as before
function toDashboard() {
  if (PHONE) { location.href = `${asset('../bmr-intro/')}#reveal`; return; }
  try { sessionStorage.setItem('opl-bmr-revealed', '1'); } catch (_) { /* private mode */ } location.href = DASH_URL();
}

/* =====================================================================================================
   AI Mitra: one conversation. Each step: Mitra thinks, types what it needs, then a card asks for it.
   Your answer lands in the thread as a bubble (OTPs never echo), a status line notes what Mitra did, and the
   next step starts. The sky and the app bar follow the step. You can type an answer or a question at any time.
   ===================================================================================================== */
const AI = {
  phone: { form: 'signin', panel: null,
    say: () => ['Hi, I’m AI Mitra. I’ll set up MSME47 with you in about 5 minutes.', 'First, what’s your mobile number? Use the one linked to your Udyam registration.'],
    card: () => qcard('Your mobile number', `<div class="dob-fields">${phoneField()}</div>${agreeRow()}`, primary('Send OTP', 'ai-go', { busy: 700, disabled: !VALID.signin() })),
    text: (v) => (digits(v).length >= 10 ? (S.phone = fmtPhone(v), S.agree = true, S.agreeSaid = true, true) : false) },
  otp: { form: 'otp', panel: null,
    say: () => [...(S.agreeSaid ? ['By continuing, you agree to MSME47’s Terms and Privacy policy.'] : []), `I’ve sent a 6-digit OTP to ${maskPhone(S.phone || SAMPLE.phone)}.`],
    card: () => qcard('Enter the OTP', otpBox('otp'), btn('Change number', 'link', 'ai-redo', { attrs: { 'data-s': 'phone' } }) + primary('Verify', 'ai-go', { busy: 800, disabled: !VALID.otp() })),
    text: (v) => (digits(v).length === 6 ? (S.otp = digits(v), true) : false) },
  consent: { form: 'consent', panel: null,
    say: () => ['You’re in, Ankit.', 'To build your Bharat MSME Rank, I need to read a few of your business records. Can I?'],
    // Cleaner (Shreya, 20 Dec): names only in a 3 × 2 grid, one line of reassurance beside the button
    card: () => qcard('Can I read these records?', `<div class="dob-recgrid">${RECORDS.map(([k, t]) => `<span class="dob-recchip"><img src="${REC(k)}" alt="" width="24" height="24">${t}</span>`).join('')}</div>`,
      `<p class="dob-note dob-note--foot">${icon('shield-check', 16)}<span>Read-only. We never file or change anything.<br>This chat is saved to your account; delete it any time.</span></p>${primary('Agree and continue', 'ai-go', { busy: 400 })}`) },
  udyam: { form: 'udyam', panel: 'schemes',
    say: () => ['What’s your Udyam registration number? It starts with UDYAM and is on your Udyam certificate.'],
    card: () => qcard('Your Udyam number', `<div class="dob-fields">${udyamField()}</div>`, primary('Send OTP', 'ai-go', { busy: 700, disabled: !VALID.udyam() })),
    text: (v) => (UDYAM_RE.test(v.trim().toUpperCase()) ? (S.udyam = v.trim().toUpperCase(), true) : false) },
  uotp: { form: 'udyam-otp', panel: 'schemes',
    say: () => ['I’ve sent an OTP to the mobile number on your Udyam, ending 43210.'],
    card: () => qcard('Verify your Udyam', otpBox('uotp'), btn('Change Udyam number', 'link', 'ai-redo', { attrs: { 'data-s': 'udyam' } }) + primary('Verify', 'ai-go', { busy: 700, disabled: !VALID['udyam-otp']() })),
    text: (v) => (digits(v).length === 6 ? (S.uotp = digits(v), true) : false) },
  business: { form: 'business', panel: 'profile',
    say: () => ['Found your business. Do these details look right?'],
    card: () => `<div class="dob-q dob-q--biz">${bizCard()}<div class="dob-q__foot">${btn('Not your PAN? Correct it on Udyam', 'link', 'pan-wrong')}${primary('Yes, details are correct', 'ai-go', { busy: 400 })}</div></div>` },
  gstPick: { form: 'gst', panel: 'gst',
    say: () => ['Your PAN has 5 GSTINs. Which ones should I add?', 'Gujarat is already verified.'],
    card: () => qcard('Pick your GSTINs', `<div class="dob-picks">${GSTINS.map(([g, st], i) => `<button type="button" class="dob-acc" data-act="gst-pick" data-i="${i}" role="checkbox" aria-checked="${S.gstOn.has(i)}">${tick(S.gstOn.has(i))}<span><b>${maskGstin(g)}</b><span>${st}${S.gstOk.has(i) ? ' · verified' : ''}</span></span></button>`).join('')}</div>`,
      skip() + primary(`Add ${S.gstOn.size} GSTIN${S.gstOn.size === 1 ? '' : 's'}`, 'ai-go', { busy: 400, disabled: !S.gstOn.size })) },
  gstVerify: { form: 'gst', panel: 'gst',
    say: () => { const i = nextGst(); return [`${GSTINS[i][1]} is next. What’s your GST portal username for it? I’ll send an OTP to the number on that GSTIN.`]; },
    card: () => { const i = nextGst(); const sent = S.gstSent.has(i);
      return qcard(`Verify ${GSTINS[i][1]} · ${maskGstin(GSTINS[i][0])}`, `<div class="dob-2col">${field('GST portal username', `gu${i}`, S.gstUser[i] || '', { ph: 'Username', suggest: [GST_USER[i], GST_USER[i], 'user-rounded', 'Used on gst.gov.in'] })}
        ${sent ? field('OTP', `go${i}`, S.gstOtp[i] || '', { mode: 'numeric', max: 6, ph: '6-digit OTP', help: 'Resend OTP in 0:24' }) : `<div class="dob-sendcol">${btn('Send OTP', 'outline', 'gst-send', { busy: 700, disabled: !(S.gstUser[i] || '').trim(), attrs: { 'data-i': i } })}</div>`}</div>`,
      skip() + primary('Verify', 'ai-go', { busy: 900, disabled: !sent || (S.gstOtp[i] || '').length < 6 })); },
    text: (v) => { const i = nextGst(); if (!S.gstSent.has(i) && /^[a-z0-9_.]{4,}$/i.test(v.trim())) { S.gstUser[i] = v.trim(); gstSend(i, true); return 'keep'; } return false; } },
  itr: { form: 'itr', panel: 'itr',
    say: () => ['Next is income tax. Upload your returns as JSON files from the income tax portal, up to 3 years.'],
    card: () => qcard('Upload your income tax returns', `${S.aiFile.length ? `<div class="dob-files dob-files--q">${S.aiFile.map((f, i) => fileRow(ITR_YEARS[f.y][0], ITR_YEARS[f.y][1], 'ai-file-rm', i, f.st)).join('')}</div>` : ''}
      ${S.aiFile.length < 3 ? `<div class="dob-drop dob-drop--q" data-act="ai-file" role="button" tabindex="0"><span class="dob-drop__i" aria-hidden="true">${icon('upload', 24)}</span>${btn(S.aiFile.length ? 'Add another year' : 'Choose files', 'outline', 'ai-file', { size: 'sm' })}<p>or drop JSON files here · up to 25 MB each</p></div>` : ''}`,
      skip() + primary('Continue', 'ai-go', { busy: 400, disabled: !(S.aiFile.length && S.aiFile.every((f) => f.st === 2)) }), { dashed: !S.aiFile.length }) },
  bank: { form: 'bank', panel: 'bank',
    say: () => ['Next: your bank statements for the last 12 months. They show lenders your cash flow.', 'How should I get them?'],
    card: () => qcard('How should I get your statements?', `<div class="dob-opts">${bankOpts()}</div>`, skip() + primary('Continue', 'ai-go', { busy: 400 })) },
  accounts: { form: 'accounts', panel: 'bank',
    say: () => ['I found 3 accounts linked to your PAN. Which ones should I fetch?'],
    card: () => qcard('Pick your accounts', `<div class="dob-picks">${accRows()}</div>`, btn('Upload PDFs instead', 'ghost', 'ai-redo', { attrs: { 'data-s': 'bank', 'data-v': 'pdf' } }) + primary('Approve on Account Aggregator', 'ai-go', { busy: 1500, disabled: !S.acc.size })) },
  upload: { form: 'upload', panel: 'bank',
    say: () => ['Upload the PDFs from net banking, the last 12 months for each account. Not password-protected, please.'],
    card: () => qcard('Upload bank statements', `${S.stm.length ? `<div class="dob-files dob-files--q">${S.stm.map((f, i) => fileRow(STATEMENTS[f.k][0], STATEMENTS[f.k][1], 'stm-rm', i, f.st)).join('')}</div>` : ''}
      ${S.stm.length < 3 ? `<div class="dob-drop dob-drop--q" data-act="stm-add" role="button" tabindex="0"><span class="dob-drop__i" aria-hidden="true">${icon('upload', 24)}</span>${btn(S.stm.length ? 'Add another account' : 'Choose files', 'outline', 'stm-add', { size: 'sm' })}<p>or drop PDFs here</p></div>` : ''}`,
      skip() + primary('Continue', 'ai-go', { busy: 400, disabled: !VALID.upload() }), { dashed: !S.stm.length }) },
  address: { form: 'address', panel: 'rank',
    say: () => ['Last one. I found 3 places of business in your Udyam and GST records.', 'Which address should buyers and lenders see?'],
    card: () => qcard('Choose your business address', `<div class="dob-addrs dob-addrs--q">${addrRows(false)}</div>`, skip() + primary('Finish and get my rank', 'ai-go', { busy: 600 })) },
};
const AI_ORDER = ['phone', 'otp', 'consent', 'udyam', 'uotp', 'business', 'gstPick', 'gstVerify', 'itr', 'bank', 'accounts', 'upload', 'address'];
const FORM_TO_AI = { signin: 'phone', otp: 'otp', consent: 'consent', udyam: 'udyam', 'udyam-otp': 'uotp', business: 'business', gst: 'gstPick', itr: 'itr', bank: 'bank', accounts: 'accounts', upload: 'upload', address: 'address' };
const nextGst = () => [...S.gstOn].sort((a, b) => a - b).find((i) => !S.gstOk.has(i)) ?? -1;
// What each answered step leaves in the thread (also used to seed it when you join mid-way)
const SUMMARY = {
  phone: () => [['me', `+91 ${S.phone || SAMPLE.phone}`]],
  otp: () => [['me', 'OTP entered'], ['done', `Signed in as ${maskPhone(S.phone || SAMPLE.phone)}`]],
  consent: () => [['me', 'Agree and continue'], ['done', 'Allowed access to 6 records']],
  udyam: () => [['me', S.udyam || SAMPLE.udyam]],
  uotp: () => [['me', 'OTP entered'], ['done', 'Read your Udyam record']],
  business: () => [['me', 'Yes, details are correct'], ['done', 'Udyam and PAN done']],
  gstPick: () => [['me', `Add ${S.gstOn.size} GSTINs`]],
  gstVerify: () => [['me', 'OTP entered']],
  itr: () => [['me', S.aiFile.length ? `Uploaded ${S.aiFile.length} file${S.aiFile.length === 1 ? '' : 's'}` : 'Skip for now'], ['done', S.aiFile.length ? `Income tax done · ${S.aiFile.length} year${S.aiFile.length === 1 ? '' : 's'} added` : 'Income tax skipped']],
  bank: () => [['me', S.bank === 'aa' ? 'Fetch from Account Aggregator' : 'Upload PDF statements']],
  accounts: () => [['me', `Approve ${S.acc.size} accounts`], ['done', `Bank statements done · ${S.acc.size} accounts`]],
  upload: () => [['me', `Uploaded ${S.stm.length} statements`], ['done', 'Bank statements done']],
  address: () => [['me', ADDRS[S.addr][0]]],
};
// The step's likely snags, and what Mitra says
const SNAGS = {
  phone: [['Why do you need my number?', 'It’s how you sign in, and it helps me find your Udyam registration. I never share it with lenders without asking you.']],
  otp: [['I didn’t get the OTP', 'I’ve sent a new one. SMS can take up to a minute; check the number ends in ' + digits(SAMPLE.phone).slice(-4) + '.']],
  consent: [['Is my data safe?', 'Yes. I only read your records to build your rank. I can’t file, pay or change anything, and you can withdraw access any time.']],
  udyam: [['Where do I find it?', 'It’s on your Udyam certificate, and in the SMS you got when you registered. It looks like UDYAM-GJ-22-0012345.']],
  uotp: [['I didn’t get the OTP', 'No problem. I’ve sent a new OTP to ••••• 43210. It can take up to a minute to arrive.']],
  business: [['Why do you need my PAN?', 'Your GST and income tax records are linked to your PAN, so I use it to find them. I only read them.']],
  gstPick: [['What if a GSTIN isn’t mine?', 'Leave it unticked. I only add the GSTINs you pick.']],
  gstVerify: [['Where do I find my GST username?', 'It’s the username you use to sign in on gst.gov.in. If you’ve forgotten it, use “Forgot username” there, then come back to me.']],
  itr: [['How do I get the JSON file?', 'On the income tax e-filing website, open e-File, then Income Tax Returns, then Download pre-filled data. Pick the year and save the JSON.']],
  bank: [['Is sharing my statements safe?', 'Yes. An RBI-licensed Account Aggregator shares a read-only copy once, and you can withdraw consent any time.']],
  accounts: [['Can I add another bank?', 'Yes. Any account linked to your PAN shows up here. For others, upload PDF statements instead.']],
  upload: [['Why 12 months?', 'Lenders look at a full year of cash flow, so 12 months gives the clearest picture.']],
  address: [['Can I change this later?', 'Yes. You can change your business address in your profile any time.']],
};
// Typed questions get a fitting answer (keywords), else the step's own help
const FAQ = [
  [/safe|secure|privacy|data|share/i, 'Your records are only read to build your Bharat MSME Rank. I never file, pay or change anything, and you can withdraw access any time.'],
  [/skip|later|don.?t have/i, 'You can skip this for now. Your rank uses fewer records, and you can add this any time from your profile.'],
  [/rank|bmr|score/i, 'Your Bharat MSME Rank goes from 1 to 10, closer to 1 is better. Lenders and buyers use it to see how healthy your business is.'],
  [/time|long|minutes/i, 'About 5 minutes in all. Every step saves as you go, so you can stop and come back.'],
  [/loan|lender|credit/i, 'Once your rank is ready, Finance Hub matches you with loan offers sized to your numbers.'],
];

// Thread items: [kind, text, step, edited]. 'ai' Mitra · 'me' you · 'done' what Mitra did.
// In a chat you don't go back, you edit (Shreya, 20 Dec): hover one of your answers for the pencil; that step's card
// opens in its place; Save and Mitra re-asks only what depends on it (Jasper, Basecamp; ChatGPT's edit-and-rerun).
const EDITABLE = new Set(['udyam', 'gstPick', 'itr', 'bank', 'accounts', 'upload', 'address']);
const ITEM = {
  ai: (t, step, edited, cont) => `<div class="dob-ai ${cont ? 'is-cont' : ''}">${cont ? '<span class="dob-ai__gap" aria-hidden="true"></span>' : mitraMark(20)}<div><p>${esc(t)}</p></div></div>`,
  me: (t, step, edited) => `<div class="dob-me">${EDITABLE.has(step) ? `<button type="button" class="dob-me__edit" data-act="edit" aria-label="Edit this answer" title="Edit">${icon('pen', 16)}</button>` : ''}<p>${esc(t)}</p></div>${edited ? '<span class="dob-me__ed">Edited</span>' : ''}`,
  done: (t) => `<p class="dob-done">${icon('check-circle', 16)}${esc(t)}</p>`,
};
// Mitra's mark shows once per turn (Shreya, 20 Dec: "too many logos"): on its first line since your last answer
const markedSince = (i) => { for (let j = i - 1; j >= 0; j -= 1) { const k = S.thread[j][0]; if (k === 'me') return false; if (k === 'ai') return true; } return false; };
const itemHtml = ([k, t, step, edited], i, past, animate) => `<div class="dob-item ${past ? 'is-past' : ''} ${animate ? 'is-new' : ''} ${k === 'me' ? 'is-me' : ''}" data-i="${i}">${ITEM[k](t, step, edited, k === 'ai' && markedSince(i))}</div>`;
const qcard = (title, body, foot, o = {}) => `<div class="dob-q ${o.dashed ? 'is-dashed' : ''}"><p class="dob-q__t">${title}</p>${body}${foot ? `<div class="dob-q__foot">${foot}</div>` : ''}</div>`;
const chips = (s) => { const list = (SNAGS[s] || []).filter(([q]) => !S.asked.has(q)); return list.length ? list.map(([q]) => `<button type="button" class="dob-qchip" data-act="ask-chip" data-q="${esc(q)}">${esc(q)}</button>`).join('') : ''; };
const formStepOf = (s) => AI[s]?.form || 'consent';
const aiPage = () => `<section class="screen dob is-chat ${PHONE ? 'is-phone' : ''}">${status()}<div class="dob-left">${appbar(formStepOf(S.ai), true)}<div class="dob-col"><div class="dob-chat">
    <div class="dob-thread" data-thread>${S.thread.map((it, i) => itemHtml(it, i, i < S.thread.length - 4, false)).join('')}</div>
    <div class="dob-dock"><div data-card></div><div class="dob-chips" data-chips></div>
      <form class="dob-compose" data-compose><input data-input="msg" placeholder="Ask AI Mitra anything" aria-label="Ask AI Mitra or type your answer" autocomplete="off"><button type="submit" class="dob-send" aria-label="Send">${icon('alt-arrow-right', 20)}</button></form></div>
  </div></div></div>${sky(panelOfAi(S.ai))}</section>`;

let RUN = 0; // a newer run cancels the one in flight (you switched, or jumped from the panel)
const threadEl = () => app.querySelector('[data-thread]');
const scrollDown = () => { const t = threadEl(); if (t) t.scrollTo({ top: t.scrollHeight, behavior: reduced ? 'auto' : 'smooth' }); };
function push(k, t, animate = true, step = null) {
  S.thread.push([k, t, step, false]); const th = threadEl(); if (!th) return null;
  th.insertAdjacentHTML('beforeend', itemHtml(S.thread[S.thread.length - 1], S.thread.length - 1, false, animate));
  const items = th.querySelectorAll('.dob-item[data-i]'); items.forEach((el, i) => el.classList.toggle('is-past', i < items.length - 4));
  scrollDown(); return th.lastElementChild;
}
// Mitra thinks (the mark turns, "Thinking…"), then types the reply word by word
async function say(lines, run) {
  for (const line of lines) {
    if (run !== RUN) return false;
    const th = threadEl(); if (!th) return false;
    const cont = markedSince(S.thread.length); const head = cont ? headMark() : null;
    th.insertAdjacentHTML('beforeend', `<div class="dob-item is-new dob-thinking"><div class="dob-ai ${cont ? 'is-cont' : ''}">${cont ? '<span class="dob-ai__gap" aria-hidden="true"></span>' : mitraMark(20, 'is-think')}<div><p class="dob-shimmer">Thinking…</p></div></div></div>`);
    head?.classList.add('is-think'); scrollDown();
    await wait(lines.indexOf(line) === 0 ? 750 : 350);
    head?.classList.remove('is-think');
    if (run !== RUN) return false;
    th.querySelector('.dob-thinking')?.remove();
    const el = push('ai', line); const p = el?.querySelector('p'); if (!p) return false;
    if (!reduced) {
      const words = line.split(' '); p.textContent = ''; p.classList.add('is-typing');
      for (let i = 0; i < words.length; i += 1) { if (run !== RUN) return false; p.textContent = words.slice(0, i + 1).join(' '); if (i % 6 === 0) scrollDown(); await wait(28); }
      p.classList.remove('is-typing');
    }
  }
  return true;
}
// Mitra working on something (reading a record, finding accounts): a spinner line that turns into a status
// The work takes thinking (Shreya, 20 Dec: "it's not magical"): each step reads out under the turning mark
const headMark = () => { const items = [...(threadEl()?.querySelectorAll('.dob-item[data-i]') || [])]; for (let j = items.length - 1; j >= 0; j -= 1) { if (items[j].classList.contains('is-me')) return null; const m = items[j].querySelector('.dob-ai:not(.is-cont) > .dob-mark'); if (m) return m; } return null; };
async function work(steps, doneText, run) {
  const th = threadEl(); if (!th) return false;
  const list = typeof steps === 'string' ? [[steps, 1200]] : steps;
  th.insertAdjacentHTML('beforeend', `<div class="dob-item is-new dob-working"><div class="dob-work">${mitraMark(20, 'is-think')}<div><p class="dob-shimmer" data-step>${esc(list[0][0])}</p><ul class="dob-work__did"></ul></div></div></div>`); scrollDown();
  const row = th.querySelector('.dob-working'); const did = row.querySelector('.dob-work__did'); const cur = row.querySelector('[data-step]');
  for (let k = 0; k < list.length; k += 1) {
    if (run !== RUN) return false;
    cur.textContent = list[k][0];
    await wait(list[k][1]); if (run !== RUN) return false;
    if (k < list.length - 1) { did.insertAdjacentHTML('beforeend', `<li>${icon('check-circle', 14)}${esc(list[k][0].replace(/…$/, ''))}</li>`); scrollDown(); }
  }
  row.remove(); if (doneText) push('done', doneText);
  return true;
}
// What Mitra does after each answer, step by step, and the line it leaves
const WORK = {
  otp: [[['Checking the OTP…', 600], ['Signing you in…', 700]]],
  consent: [[['Setting up read-only access…', 900]]],
  udyam: [[['Looking up your Udyam registration…', 900], ['Sending an OTP to the number on it…', 700]], 'Found your Udyam registration'],
  uotp: [[['Checking the OTP…', 600], ['Reading your Udyam record…', 900], ['Fetching the PAN linked to it…', 800]], 'Read your Udyam record · PAN linked'],
  business: [[['Looking up GSTINs on your PAN…', 1000]], 'Found 5 GSTINs on your PAN'],
  itr: [[['Reading your returns…', 900], ['Checking sales and profit…', 800]]],
  accounts: [[['Waiting for your approval on Account Aggregator…', 1200], ['Reading 12 months of statements…', 1000]]],
  upload: [[['Reading your statements…', 1000], ['Checking the months are complete…', 700]]],
  address: [[['Saving your address…', 600]]],
};
function showCard(s, animate = true) {
  const box = app.querySelector('[data-card]'); if (!box) return;
  box.innerHTML = AI[s].card(); box.classList.toggle('is-new', animate);
  if (animate) { box.classList.remove('is-in'); void box.offsetWidth; box.classList.add('is-in'); }
  app.querySelector('[data-chips]').innerHTML = chips(s);
  afterMount(box);
  // the card takes room from the thread: keep the latest turn in view
  requestAnimationFrame(() => { const th = threadEl(); if (th) th.scrollTop = th.scrollHeight; });
}
function hideCard() { const box = app.querySelector('[data-card]'); if (box) box.innerHTML = ''; const c = app.querySelector('[data-chips]'); if (c) c.innerHTML = ''; }
function updateBar(s) { const bar = app.querySelector('[data-bar]'); if (bar) bar.outerHTML = appbar(formStepOf(s), true); armGuide(); }
// The tip under Switch to manual says its piece, then leaves on its own after 6 s (Shreya, 20 Dec)
let guideT = null;
function armGuide() {
  clearTimeout(guideT); if (!S.guide) return;
  guideT = setTimeout(() => { S.guide = false; const g = app.querySelector('.dob-guide'); if (!g) return; g.classList.add('is-leaving'); setTimeout(() => g.remove(), 300); }, reduced ? 4000 : 6000);
}
// Start a step: the bar and sky follow, Mitra says it, then the card asks
async function ask(s, { intro = [] } = {}) {
  const run = ++RUN; S.ai = s; syncHash();
  updateBar(s); setSky(panelOfAi(s)); hideCard();
  if (!(await say([...intro, ...AI[s].say()], run))) return;
  await wait(150); if (run !== RUN) return;
  showCard(s);
}
// You answered: your bubble and Mitra's status, then the next step
async function answer(s) {
  const run = ++RUN; hideCard(); S.skipped.delete(recordOf(AI[s]?.form));
  if (S.guide) { S.guide = false; app.querySelector('.dob-guide')?.remove(); } // the tip has done its job once you answer
  for (const [k, t] of SUMMARY[s]()) { if (k === 'done') continue; push(k, t, true, s); }
  await wait(250); if (run !== RUN) return;
  const dn = SUMMARY[s]().filter(([k]) => k === 'done').map(([, t]) => t);
  // GST: each GSTIN in turn, then GST is done
  if (s === 'gstPick' || s === 'gstVerify') {
    if (s === 'gstVerify' && !(await work([['Checking the OTP…', 600], [`Verifying ${GSTINS[S.lastGst][1]} on the GST portal…`, 1000]], `${GSTINS[S.lastGst][1]} verified`, run))) return;
    if (nextGst() >= 0) { ask('gstVerify'); return; }
    push('done', `GST done · ${[...S.gstOn].filter((i) => S.gstOk.has(i)).length} GSTINs verified`);
    if (S.resume) { resume(); return; } ask('itr'); return;
  }
  if (s === 'bank' && S.bank === 'aa') { if (!(await work([['Finding accounts linked to your PAN…', 1300]], null, run))) return; S.accLoaded = true; }
  else if (WORK[s]) { const [steps, line] = WORK[s]; if (!(await work(steps, line || dn[0], run))) return; if (line) dn.slice(1).forEach((t) => push('done', t)); else dn.slice(1).forEach((t) => push('done', t)); }
  else dn.forEach((t) => push('done', t));
  if (S.resume && ['uotp', 'accounts', 'upload'].includes(s)) { resume(); return; }
  const nx = s === 'bank' ? (S.bank === 'aa' ? 'accounts' : 'upload') : s === 'accounts' || s === 'upload' ? 'address' : s === 'address' ? null : AI_ORDER[AI_ORDER.indexOf(s) + 1];
  if (!nx) { await wait(500); if (run === RUN) go('building'); return; }
  ask(nx);
}
// Back to the step you were on before an edit sent you round again
async function resume() {
  const r = S.resume; S.resume = null; const run = ++RUN; S.ai = r; syncHash();
  updateBar(r); setSky(panelOfAi(r));
  if (!(await say(['Back to where we were.'], run))) return;
  await wait(150); if (run === RUN) showCard(r);
}
const gstPicks = () => `<div class="dob-picks">${GSTINS.map(([g, st], i) => `<button type="button" class="dob-acc" data-act="gst-pick" data-i="${i}" role="checkbox" aria-checked="${S.gstOn.has(i)}">${tick(S.gstOn.has(i))}<span><b>${maskGstin(g)}</b><span>${st}${S.gstOk.has(i) ? ' · verified' : ''}</span></span></button>`).join('')}</div>`;
const itrBody = () => `${S.aiFile.length ? `<div class="dob-files dob-files--q">${S.aiFile.map((f, i) => fileRow(ITR_YEARS[f.y][0], ITR_YEARS[f.y][1], 'ai-file-rm', i, f.st)).join('')}</div>` : ''}
      ${S.aiFile.length < 3 ? `<div class="dob-drop dob-drop--q" data-act="ai-file" role="button" tabindex="0"><span class="dob-drop__i" aria-hidden="true">${icon('upload', 24)}</span>${btn(S.aiFile.length ? 'Add another year' : 'Choose files', 'outline', 'ai-file', { size: 'sm' })}<p>or drop JSON files here · up to 25 MB each</p></div>` : ''}`;
const stmBody = () => `${S.stm.length ? `<div class="dob-files dob-files--q">${S.stm.map((f, i) => fileRow(STATEMENTS[f.k][0], STATEMENTS[f.k][1], 'stm-rm', i, f.st)).join('')}</div>` : ''}
      ${S.stm.length < 3 ? `<div class="dob-drop dob-drop--q" data-act="stm-add" role="button" tabindex="0"><span class="dob-drop__i" aria-hidden="true">${icon('upload', 24)}</span>${btn(S.stm.length ? 'Add another account' : 'Choose files', 'outline', 'stm-add', { size: 'sm' })}<p>or drop PDFs here</p></div>` : ''}`;
const filesDone = (l) => l.length > 0 && l.every((f) => f.st === 2);
// What each answer opens as when you edit it, what Mitra says after, and what has to be asked again
const EDIT = {
  udyam: { t: 'Your Udyam number', body: () => `<div class="dob-fields">${udyamField()}</div>`, ok: () => VALID.udyam(), changed: (o) => o.udyam !== S.udyam,
    ack: () => ['Updated your Udyam number.'], deps: () => { S.uotp = ''; return ['uotp']; } },
  gstPick: { t: 'Your GSTINs', body: gstPicks, ok: () => S.gstOn.size > 0, changed: (o) => [...o.gstOn].sort().join() !== [...S.gstOn].sort().join(),
    ack: () => [nextGst() >= 0 ? 'Updated your GSTINs. The new one needs an OTP from the GST portal.' : 'Updated your GSTINs.'], deps: () => (nextGst() >= 0 ? ['gstVerify'] : []) },
  itr: { t: 'Your income tax returns', body: itrBody, ok: () => filesDone(S.aiFile), changed: (o) => o.aiFile.length !== S.aiFile.length, ack: () => ['Updated your income tax returns.'], deps: () => [] },
  bank: { t: 'How should I get your statements?', body: () => `<div class="dob-opts">${bankOpts()}</div>`, ok: () => true, changed: (o) => o.bank !== S.bank,
    ack: () => [S.bank === 'aa' ? 'Switched to Account Aggregator.' : 'Switched to PDF statements.'], deps: () => [S.bank === 'aa' ? 'accounts' : 'upload'] },
  accounts: { t: 'Your accounts', body: () => `<div class="dob-picks">${accRows()}</div>`, ok: () => S.acc.size > 0, changed: (o) => [...o.acc].sort().join() !== [...S.acc].sort().join(), ack: () => ['Updated the accounts I’ll fetch.'], deps: () => [] },
  upload: { t: 'Your bank statements', body: stmBody, ok: () => filesDone(S.stm), changed: (o) => o.stm.length !== S.stm.length, ack: () => ['Updated your bank statements.'], deps: () => [] },
  address: { t: 'Your business address', body: () => `<div class="dob-addrs dob-addrs--q">${addrRows(false)}</div>`, ok: () => true, changed: (o) => o.addr !== S.addr, ack: () => ['Updated your business address. Buyers and lenders will see this one.'], deps: () => [] },
};
const snapshot = () => ({ udyam: S.udyam, uotp: S.uotp, gstOn: new Set(S.gstOn), gstOk: new Set(S.gstOk), aiFile: S.aiFile.map((f) => ({ ...f })), bank: S.bank, acc: new Set(S.acc), stm: S.stm.map((f) => ({ ...f })), addr: S.addr });
const editCard = () => { const e = EDIT[S.editing.s];
  return `<div class="dob-editcard"><p class="dob-q__t">${e.t}</p>${e.body()}<div class="dob-q__foot">${btn('Cancel', 'ghost', 'edit-cancel')}${btn('Save', 'primary', 'edit-save', { busy: 400, disabled: !e.ok(), cls: 'dob-go' })}</div></div>`; };
const editEl = () => (S.editing ? threadEl()?.querySelector(`.dob-item[data-i="${S.editing.i}"]`) : null);
function paintEdit() { const el = editEl(); if (!el) return; el.innerHTML = editCard(); afterMount(el); }
function startEdit(item) {
  if (!item) return; if (S.editing) cancelEdit();
  const i = +item.dataset.i; const step = S.thread[i]?.[2]; if (!EDITABLE.has(step)) return;
  S.editing = { i, s: step, snap: snapshot() };
  item.classList.add('is-editing'); paintEdit();
  app.querySelector('.dob-dock')?.classList.add('is-editing');
  item.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
}
function closeEdit() { const el = editEl(); const { i } = S.editing; S.editing = null; if (el) el.outerHTML = itemHtml(S.thread[i], i, false, false); app.querySelector('.dob-dock')?.classList.remove('is-editing'); }
function cancelEdit() { Object.assign(S, S.editing.snap); closeEdit(); }
async function saveEdit() {
  const { s, snap, i } = S.editing; const e = EDIT[s];
  const wasSkipped = S.thread[i][1] === 'Skip for now'; // answering a skipped step later counts as a change
  if (!wasSkipped && !e.changed(snap)) { closeEdit(); return; }
  const text = SUMMARY[s]().find(([k]) => k === 'me')?.[1]; if (text) { S.thread[i][1] = text; S.thread[i][3] = true; }
  closeEdit(); S.skipped.delete(recordOf(AI[s]?.form));
  const run = ++RUN; const cur = S.ai; hideCard();
  if (!(await say(e.ack(), run))) return;
  const deps = e.deps();
  // if you were already on the step the edit sends you to, carry on from there; otherwise come back afterwards
  if (deps.length) { S.resume = deps.includes(cur) || (cur === 'gstPick' && deps[0] === 'gstVerify') ? null : cur; ask(deps[0]); return; }
  await wait(150); if (run === RUN) showCard(cur);
}

const recordOf = (form) => ({ gst: 'gst', itr: 'itr', bank: 'bank', accounts: 'bank', upload: 'bank' })[form];
async function skipStep(s) {
  if (recordOf(AI[s]?.form)) S.skipped.add(recordOf(AI[s].form));
  const run = ++RUN; hideCard(); push('me', 'Skip for now', true, s === 'gstVerify' ? 'gstPick' : s);
  const name = { gstPick: 'GST', gstVerify: 'GST', itr: 'Income tax', bank: 'Bank statements', accounts: 'Bank statements', upload: 'Bank statements', address: 'Address' }[s] || 'This step';
  push('done', `${name} skipped · you can add it later`);
  await wait(300); if (run !== RUN) return;
  const nx = { gstPick: 'itr', gstVerify: 'itr', itr: 'bank', bank: 'address', accounts: 'address', upload: 'address' }[s];
  if (!nx) { go('building'); return; } ask(nx);
}
async function reply(q, a) {
  const run = ++RUN; push('me', q); S.asked.add(q);
  const c = app.querySelector('[data-chips]'); if (c) c.innerHTML = chips(S.ai);
  const card = app.querySelector('[data-card]'); card?.classList.add('is-dim');
  await say([a], run); card?.classList.remove('is-dim'); scrollDown();
}
// Enter AI Mitra at a step. Joining from the form, the thread starts with what's already done
function enterAi(s, { fromForm = false } = {}) {
  if (!S.guided || !PHONE) { S.guide = true; S.guided = true; }
  if (!S.thread.length) {
    const before = AI_ORDER.slice(0, AI_ORDER.indexOf(s)).filter((k) => !(k === 'accounts' && S.bank !== 'aa') && !(k === 'upload' && S.bank === 'aa') && !(k === 'gstVerify'));
    S.thread = before.flatMap((k) => SUMMARY[k]()).filter(([k]) => k === 'done');
  }
  S.route = 'ai'; S.ai = s; RUN += 1;
  swap(aiPage()); afterMount(app); armGuide(); story?.mount();
  const th = threadEl(); if (th) th.scrollTop = th.scrollHeight;
  ask(s, { intro: fromForm && S.thread.length ? ['Picking up where you left off in the form.'] : [] });
}

/* ---------------- Flow and render ---------------- */
function nextOf(r) {
  if (PHONE && r === 'welcome') return 'signin';
  if (PHONE && r === 'signin') return 'consent';
  if (r === 'bank') return S.bank === 'aa' ? 'accounts' : 'upload';
  if (r === 'accounts' || r === 'upload') return 'address';
  return FORM[FORM.indexOf(r) + 1] || 'building';
}
function go(route, { replace = false } = {}) {
  if (route === S.route) return;
  if (!replace) stack.push(S.route === 'ai' ? `ai:${S.ai}` : S.route);
  RUN += 1; S.route = route; S.guide = false;
  if (route === 'building') { S.build = 0; S.at = 'scan'; }
  move(render);
}
// 20 Dec demo call (Jinand): sign in needs a way back to the homepage. Back on sign in (nothing behind it) goes to the landing page.
const LANDING_URL = () => `${asset('../landing-frame/')}?view=${PHONE ? 'mobile' : 'desktop'}`;
function toHome() { location.href = LANDING_URL(); }
function back() {
  const r = stack.pop(); if (!r) { if (S.route === 'signin') toHome(); return; }
  if (r.startsWith('ai:')) { S.route = 'ai'; RUN += 1; swap(aiPage()); story?.mount(); ask(r.slice(3)); return; }
  if (S.route === 'ai') S.thread = [];
  RUN += 1; S.route = r; move(render);
}
function move(update) {
  if (reduced || !document.startViewTransition || document.hidden) { update(); return; }
  const t = document.startViewTransition(update); t.ready.catch(() => {}); t.finished.catch(() => {}); // quick clicks skip a transition; that's fine
}
function toast(text) {
  app.querySelector('.dob-toast')?.remove();
  app.insertAdjacentHTML('beforeend', `<div class="dob-toast toast" role="status">${esc(text)}</div>`);
  const el = app.querySelector('.dob-toast'); setTimeout(() => { el.classList.add('is-leaving'); setTimeout(() => el.remove(), 240); }, 2400);
}
let showTimer = null;
// `always` is the form's own redraw; elsewhere only the rank story's scene is carried over, so it never restarts
function swap(html, always = false) {
  const keep = app.querySelector('aside[data-panel]:not(.dob-sky--out)');
  // The rank story's picture may be mid-move: moveBefore carries it over without stopping it (older browsers: it jumps to the end)
  if (keep?.dataset.panel === 'story' && app.moveBefore) {
    const old = [...app.children]; app.insertAdjacentHTML('beforeend', html);
    const next = [...app.querySelectorAll('aside[data-panel="story"]')].find((el) => el !== keep);
    // reading the style on both sides of the hand-over is what keeps the move running
    const settle = () => keep.querySelectorAll('.dsc').forEach((el) => void getComputedStyle(el).transform);
    if (next) { settle(); next.parentNode.moveBefore(keep, next); settle(); next.remove(); }
    old.forEach((el) => el.remove()); return;
  }
  app.innerHTML = html;
  const next = keep && (always || keep.dataset.panel === 'story') && app.querySelector('aside[data-panel]');
  if (next && next.dataset.panel === keep.dataset.panel) { keep.classList.remove('dob-sky--in'); next.replaceWith(keep); }
}
function render(reset = true) {
  if (reset) clearTimers();
  if (S.route === 'ai') { swap(aiPage()); showCard(S.ai, false); story?.mount(); return; }
  const focus = document.activeElement?.dataset?.input; const pos = document.activeElement?.selectionStart;
  // The sky stays put when the next screen shows the same piece: redrawing it re-ran its rise and reloaded the picture,
  // a flicker on every step, tick and keystroke (20 Dec: "image on the side... keeps refreshing itself with a flicker")
  swap((SCREENS[S.route] || SCREENS.signin)(), true);
  if (focus && !reset) { const el = app.querySelector(`[data-input="${focus}"]`); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) { /* not a text field */ } } }
  syncHash();
  if (reset) afterMount(app);
  if (S.route === 'building') { if (RANK_STORY) story.run(); else buildAfter(); } else story?.mount();
  // Accounts: the search runs once the screen is on (a timer set before render was cleared by it: the screen stuck on "Finding…")
  if (reset && S.route === 'accounts' && !S.accLoaded) later(() => { S.accLoaded = true; if (S.route === 'accounts') render(false); }, 1300);
  autoShow();
}
// What a screen does once it's on: OTPs arrive like an SMS and fill, the resend count runs, the first field takes focus
function afterMount(root) {
  root.querySelectorAll('[data-otp]').forEach((box) => {
    const key = box.dataset.otp; const meta = root.querySelector(`[data-resend="${key}"]`);
    let n = 24; const tickDown = () => { const c = meta?.querySelector('[data-count]'); if (!c || !c.isConnected) return; n -= 1; c.textContent = n > 0 ? `Resend OTP in 0:${String(n).padStart(2, '0')}` : ''; if (n <= 0) { c.innerHTML = ''; c.insertAdjacentHTML('beforeend', btn('Resend OTP', 'link', 'resend', { attrs: { 'data-k': key } })); return; } later(tickDown, 1000); };
    later(tickDown, 1000);
    if (S[key]) return;
    later(() => { if (!box.isConnected || S[key]) return; const sms = meta?.querySelector('[data-sms]'); if (sms) sms.innerHTML = `${icon('chat-round-dots', 14)}Reading the OTP from your SMS…`; }, 1100);
    later(() => fillOtp(key, SAMPLE[key]), 2000);
  });
  const first = root.querySelector('.dob-col input:not([disabled]), [data-card] input:not([disabled])');
  if (first && !first.value && !first.closest('.dob-otp')) first.focus({ preventScroll: true });
  else root.querySelector('.dob-otp__in')?.focus({ preventScroll: true });
}
async function fillOtp(key, code) {
  for (let i = 1; i <= code.length; i += 1) {
    const box = app.querySelector(`[data-otp="${key}"]`); if (!box || S[key].length >= code.length) return;
    S[key] = code.slice(0, i); paintOtp(key); await wait(70);
  }
  const meta = app.querySelector(`[data-resend="${key}"] [data-sms]`); if (meta) meta.innerHTML = `${icon('check-circle', 14)}Filled from your SMS`;
}
function paintOtp(key) {
  const box = app.querySelector(`[data-otp="${key}"]`); if (!box) return; const v = S[key];
  box.querySelectorAll('.dob-otp__b').forEach((b, i) => { b.textContent = v[i] || ''; b.classList.toggle('is-full', i < v.length); b.classList.toggle('is-focus', i === v.length); });
  const inp = box.querySelector('input'); if (inp.value !== v) inp.value = v;
  refresh();
}
// Enable the step's primary button as its fields fill (no redraw, so typing never loses focus)
function refresh() {
  if (S.editing) { const b = editEl()?.querySelector('.dob-go'); if (b && !b.classList.contains('is-loading')) b.disabled = !EDIT[S.editing.s].ok(); return; }
  const s = S.route === 'ai' ? AI[S.ai]?.form : S.route;
  const ok = s === 'gst' && S.route === 'ai' ? true : VALID[s] ? VALID[s]() : true;
  const scope = S.route === 'ai' ? app.querySelector('[data-card]') : app.querySelector('.dob-col');
  const b = scope?.querySelector('.dob-go'); if (b && !b.classList.contains('is-loading')) b.disabled = !ok;
  if (S.route === 'ai' && S.ai === 'gstVerify') { const i = nextGst(); const v = app.querySelector('[data-card] .dob-go'); if (v) v.disabled = !S.gstSent.has(i) || (S.gstOtp[i] || '').length < 6; }
}
// Sign-in showcase: the four tabs take turns (4 s, paused while the pointer is over the sky); a click picks one
function autoShow() {
  clearInterval(showTimer); const show = app.querySelector('[data-show]'); if (!show || reduced) return;
  const box = show.closest('.dob-sky, .dob-welsky, .dob-welstage');
  // a kept sky (render reuses it) is wired once
  if (!box.dataset.hold) { box.dataset.hold = '0'; box.addEventListener('pointerenter', () => { box.dataset.hold = '1'; }); box.addEventListener('pointerleave', () => { box.dataset.hold = '0'; }); }
  showTimer = setInterval(() => { if (!app.querySelector('[data-show]')) { clearInterval(showTimer); return; } if (box.dataset.hold !== '1' && !document.hidden) setTab((S.tab + 1) % TABS.length); }, PHONE ? STORY_MS : 4000);
}
function setTab(i) {
  S.tab = i;
  const h = app.querySelector('[data-welh]'); if (h) { h.textContent = STORY[i]; h.classList.remove('is-in'); void h.offsetWidth; h.classList.add('is-in'); }
  app.querySelectorAll('.dob-story__bar').forEach((b, k) => { b.classList.toggle('is-done', k < i); b.classList.remove('is-on'); if (k === i) { void b.offsetWidth; b.classList.add('is-on'); } b.setAttribute('aria-selected', String(k === i)); });
  app.querySelectorAll('.dob-tab').forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
  app.querySelectorAll('.dob-show__p').forEach((p, k) => { p.classList.toggle('is-on', k === i); p.setAttribute('aria-hidden', String(k !== i)); });
}
// A button that takes a moment: spinner for its data-busy time, then the action
function busy(el, fn) {
  const ms = +el.dataset.busy; if (!ms) { fn(); return; }
  el.classList.add('is-loading'); el.setAttribute('aria-busy', 'true'); el.disabled = true;
  if (!el.querySelector('.spinner')) el.insertAdjacentHTML('beforeend', '<span class="spinner" aria-hidden="true"></span>');
  later(() => { el.classList.remove('is-loading'); el.removeAttribute('aria-busy'); el.disabled = false; fn(); }, ms);
}
function uploadInto(list, item, rerender) { list.push({ ...item, st: 1 }); rerender(); later(() => { const f = list.find((x) => x === list[list.length - 1] && x.st === 1) || list.find((x) => x.st === 1); if (f) f.st = 2; rerender(); }, 1400); }
const rerenderHere = () => (S.editing ? paintEdit() : S.route === 'ai' ? showCard(S.ai, false) : render(false));
function gstSend(i, fromText = false) {
  S.gstSent.add(i); rerenderHere();
  if (fromText) push('me', S.gstUser[i]);
  later(() => { S.gstOtp[i] = '318205'; rerenderHere(); const f = app.querySelector(`[data-input="go${i}"]`); f?.closest('.dob-field')?.classList.add('is-filled'); }, 1800);
}

/* ---------------- Actions ---------------- */
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || el.disabled) return;
  const a = el.dataset.act; const i = +el.dataset.i;
  if (el.tagName === 'A') e.preventDefault();
  switch (a) {
    case 'next':
      if (PHONE && S.route === 'signin' && !S.sent) { busy(el, () => { S.sent = true; S.otp = ''; render(); }); break; }
      busy(el, () => { S.skipped.delete(recordOf(S.route)); go(nextOf(S.route)); }); break;
    case 'change-number': S.sent = false; S.otp = ''; render(); break;
    case 'back': back(); break;
    case 'home': toHome(); break;
    case 'agree': if (e.target.closest('[data-act="terms"]')) return; S.agree = !S.agree; el.setAttribute('aria-checked', String(S.agree)); el.querySelector('.dob-box').outerHTML = tick(S.agree); refresh(); break;
    case 'terms': toast('Terms and Privacy policy open here in the product'); break;
    case 'save': toast('Saved. Pick up where you left off any time.'); break;
    case 'suggest': { const k = el.dataset.k; const v = el.dataset.v; const inp = app.querySelector(`[data-input="${k}"]`); if (inp) { inp.value = k === 'phone' ? `+91 ${v}` : v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); } el.closest('.dob-field')?.classList.remove('is-suggest'); break; }
    case 'resend': { const k = el.dataset.k; S[k] = ''; paintOtp(k); toast('New OTP sent'); const meta = el.closest('[data-resend]'); el.remove(); if (meta) { meta.querySelector('[data-count]').textContent = 'Resend OTP in 0:24'; } later(() => fillOtp(k, SAMPLE[k]), 1800); break; }
    case 'to-ai': if (S.route === 'ai') break; enterAi(FORM_TO_AI[S.route] || 'phone', { fromForm: !['welcome', 'signin', 'otp'].includes(S.route) }); break;
    case 'to-form': { if (S.route !== 'ai') break; RUN += 1; const r = AI[S.ai]?.form || 'consent'; S.thread = []; S.route = r; stack.length = 0; stack.push(...FORM.slice(0, Math.max(0, FORM.indexOf(r)))); move(() => render()); break; }
    case 'guide-ok': S.guide = false; app.querySelector('.dob-guide')?.remove(); break;
    case 'tab': setTab(i); autoShow(); break;
    case 'story-next': setTab((S.tab + 1) % TABS.length); autoShow(); break;
    case 'story-prev': setTab((S.tab + TABS.length - 1) % TABS.length); autoShow(); break;
    case 'help-udyam': toast('It’s on your Udyam certificate, and in the SMS you got when you registered.'); break;
    case 'pan-wrong': toast('This opens the Udyam portal, where you can correct your PAN'); break;
    case 'gst': if (S.gstOn.has(i)) S.gstOn.delete(i); else { S.gstOn.add(i); if (!S.gstOk.has(i)) S.gstOpen = i; } render(false); break;
    case 'gst-pick': if (S.gstOn.has(i)) S.gstOn.delete(i); else S.gstOn.add(i); rerenderHere(); break;
    case 'gst-open': S.gstOpen = i; render(false); break;
    case 'gst-send': busy(el, () => gstSend(i)); break;
    case 'gst-verify': busy(el, () => { S.gstOk.add(i); S.gstOpen = nextGst(); render(false); }); break;
    case 'itr-rm': S.itrs.splice(i, 1); render(false); break;
    case 'itr-add': { const y = [0, 1, 2].find((k) => !S.itrs.some((f) => f.y === k)); if (y != null) uploadInto(S.itrs, { y }, () => render(false)); break; }
    case 'stm-rm': S.stm.splice(i, 1); rerenderHere(); break;
    case 'stm-add': { const k = nextStatement(); if (k != null) uploadInto(S.stm, { k }, rerenderHere); break; }
    case 'bank': S.bank = el.dataset.v; rerenderHere(); break;
    case 'bank-go': busy(el, () => go(S.bank === 'aa' ? 'accounts' : 'upload')); break;
    case 'acc': if (S.acc.has(i)) S.acc.delete(i); else S.acc.add(i); rerenderHere(); break;
    case 'to-upload': go('upload'); break;
    case 'skip': if (S.route === 'ai') skipStep(S.ai); else { S.skipped.add(recordOf(S.route)); go(S.route === 'gst' ? 'itr' : S.route === 'itr' ? 'bank' : 'address'); } break;
    case 'addr': S.addr = i; rerenderHere(); break;
    case 'build': busy(el, () => go('building')); break;
    case 'dash': handoff(); break;
    case 'story-skip': story.ready(); break;
    case 'story-reveal': story.reveal(); break;
    case 'ask': toast('AI Mitra on desktop opens here once it’s built'); break;
    case 'ai-go': busy(el, () => {
      if (S.ai === 'gstVerify') { S.lastGst = nextGst(); S.gstOk.add(S.lastGst); }
      if (S.ai === 'phone') S.otp = '';
      answer(S.ai);
    }); break;
    case 'ai-redo': { const s = el.dataset.s; if (el.dataset.v) S.bank = el.dataset.v; if (s === 'phone') S.phone = ''; if (s === 'udyam') S.uotp = ''; hideCard(); push('me', s === 'bank' ? 'Upload PDFs instead' : 'Change it'); ask(s === 'bank' && el.dataset.v === 'pdf' ? 'upload' : s); break; }
    case 'ai-file': { const y = [0, 1, 2].find((k) => !S.aiFile.some((f) => f.y === k)); if (y != null) uploadInto(S.aiFile, { y }, rerenderHere); break; }
    case 'ai-file-rm': S.aiFile.splice(i, 1); rerenderHere(); break;
    case 'edit': startEdit(el.closest('.dob-item')); break;
    case 'edit-cancel': cancelEdit(); break;
    case 'edit-save': busy(el, saveEdit); break;
    case 'ask-chip': { const q = el.dataset.q; const hit = (SNAGS[S.ai] || []).find(([x]) => x === q); reply(q, hit ? hit[1] : ''); break; }
    case 'soon': toast('Not part of this prototype yet'); break;
    case 'video': toast('The 40-second how-to plays here'); break;
    default: break;
  }
});
// The composer: an answer when it fits the step (a number, a Udyam number, an OTP, a username), else a question
app.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-compose]'); if (!f) return; e.preventDefault();
  const inp = f.querySelector('input'); const v = inp.value.trim(); if (!v) return; inp.value = ''; f.classList.remove('is-typing');
  const step = AI[S.ai];
  const took = step?.text ? step.text(v) : false;
  if (took === 'keep') return;
  if (took) { if (S.ai === 'otp' || S.ai === 'uotp') { answer(S.ai); return; } answer(S.ai); return; }
  const hit = FAQ.find(([re]) => re.test(v));
  const own = (SNAGS[S.ai] || [])[0];
  reply(v, hit ? hit[1] : own ? `Here’s what helps at this step: ${own[1].charAt(0).toLowerCase()}${own[1].slice(1)}` : 'I can help with anything about your onboarding. Ask me about this step, your data or your rank.');
});
app.addEventListener('input', (e) => {
  const t = e.target; const k = t.dataset.input; if (!k) return;
  if (k === 'msg') { t.closest('form')?.classList.toggle('is-typing', !!t.value.trim()); return; }
  if (k === 'phone') { const d = fmtPhone(t.value); S.phone = d; t.value = d ? `+91 ${d}` : ''; }
  else if (k === 'udyam') { S.udyam = t.value.toUpperCase(); t.value = S.udyam; }
  else if (k === 'otp' || k === 'uotp') { S[k] = digits(t.value).slice(0, 6); paintOtp(k); return; }
  else if (/^gu\d$/.test(k)) { S.gstUser[+k[2]] = t.value; const b = t.closest('.dob-gstrow, .dob-q')?.querySelector('[data-act="gst-send"]'); if (b) b.disabled = !t.value.trim(); }
  else if (/^go\d$/.test(k)) { const i = +k[2]; S.gstOtp[i] = digits(t.value).slice(0, 6); t.value = S.gstOtp[i]; const b = t.closest('.dob-gstrow')?.querySelector('[data-act="gst-verify"]'); if (b) b.disabled = S.gstOtp[i].length < 6; }
  t.closest('.dob-field')?.classList.toggle('is-suggest', !t.value);
  refresh();
});
app.addEventListener('focusin', (e) => { const f = e.target.closest('.dob-field'); if (f && f.querySelector('.dob-suggest') && !e.target.value) f.classList.add('is-suggest'); });
app.addEventListener('focusout', (e) => { const f = e.target.closest('.dob-field'); if (f) setTimeout(() => { if (!f.contains(document.activeElement)) f.classList.remove('is-suggest'); }, 150); });
app.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.matches('.dob-col input, [data-card] input') || e.target.closest('[data-compose]')) return;
  e.preventDefault(); const scope = S.editing && e.target.closest('.dob-editcard') ? editEl() : S.route === 'ai' ? app.querySelector('[data-card]') : app.querySelector('.dob-col');
  scope?.querySelector('.dob-go:not([disabled])')?.click();
});

/* ---------------- Hash and presenter panel ---------------- */
const AI_HASH = (s) => `ai-${s}`;
const hashNow = () => (S.route === 'ai' ? AI_HASH(S.ai) : RANK_STORY && S.route === 'building' ? { ready: 'rank-ready', shown: 'rank-shown' }[S.at] || S.demo || 'building' : S.route);
function syncHash() {
  const h = hashNow();
  if (location.hash.slice(1) !== h) history.replaceState(null, '', `${location.search}#${h}`);
  document.querySelectorAll('[data-jump]').forEach((x) => { if (x.dataset.jump === h) x.setAttribute('aria-current', 'step'); else x.removeAttribute('aria-current'); });
  document.querySelector('.pres')?.sync?.();
}
// Arriving on a screen from the panel sets up what that screen shows: earlier steps are done, this one asks
function fromHash() {
  const h = location.hash.slice(1); RUN += 1; clearTimers();
  S = { ...fresh(), tab: S.tab }; stack.length = 0;
  const ai = h.startsWith('ai-') ? h.slice(3) : null;
  let target = ai && AI[ai] ? AI[ai].form : SCREENS[h] ? h : PHONE ? 'welcome' : 'signin';
  if (S.demo && h !== S.demo) { S.demo = null; S.skipped.delete('gst'); }
  if (RANK_STORY && /^rank-(ready|shown|skipped)$/.test(h)) { target = 'building'; S.at = h === 'rank-ready' ? 'ready' : h === 'rank-shown' ? 'shown' : 'scan'; if (h === 'rank-skipped') { S.skipped.add('gst'); S.demo = h; } }
  if (PHONE && target === 'otp' && !ai) { target = 'signin'; S.sent = true; S.phone = SAMPLE.phone; S.agree = true; }
  const at = FORM.indexOf(target === 'upload' ? 'bank' : target);
  // everything before this step is filled in, as if you'd done it
  if (at > 0) { S.phone = SAMPLE.phone; S.agree = true; }
  if (at > 1) S.otp = SAMPLE.otp;
  if (at > 3) S.udyam = SAMPLE.udyam;
  if (at > 4) S.uotp = SAMPLE.uotp;
  if (at > 6) { S.gstOk = new Set([0, 1, 2]); S.itrs = []; }
  if (at > 7) { S.itrs = [{ y: 0, st: 2 }, { y: 1, st: 2 }]; S.aiFile = [{ y: 0, st: 2 }, { y: 1, st: 2 }]; }
  if (target === 'upload') S.bank = 'pdf';
  if (ai && AI[ai]) {
    if (ai === 'gstVerify') S.gstOk = new Set([0]);
    stack.push(...(PHONE ? ['welcome'] : []), ...FORM.slice(0, Math.max(0, at)).filter((r) => !PHONE || r !== 'otp'));
    S.guided = !(ai === 'phone' || ai === 'consent' || ai === 'itr');
    enterAi(ai, { fromForm: ai === 'itr' });
    return;
  }
  stack.push(...(PHONE ? ['welcome', ...FORM.slice(0, Math.max(0, at)).filter((r) => r !== 'otp')] : FORM.slice(0, Math.max(0, at))));
  if (PHONE && target === 'welcome') stack.length = 0;
  if (target === 'accounts') S.accLoaded = false;
  S.route = target;
  render();
}
addEventListener('hashchange', () => { const h = hashNow(); if (location.hash.slice(1) !== h) fromHash(); });
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (!a) return; e.preventDefault(); history.replaceState(null, '', `${location.search}#${a.dataset.jump}`); fromHash(); });

(function presPanel() {
  const pres = document.querySelector('.pres'); const stage = document.querySelector('.stage'); if (!pres || !stage) return;
  // Desktop has its own steps (the form and the AI Mitra conversation)
  const GROUPS = [
    PHONE ? ['Welcome', [['welcome', 'Welcome · what MSME47 does'], ['signin', 'Mobile number and OTP']]] : ['Sign in', [['signin', 'Sign in · what MSME47 does'], ['otp', 'OTP']]],
    ['The form', [['consent', 'Allow access', 1], ['udyam', 'Udyam number', 2], ['udyam-otp', 'Udyam OTP'], ['business', 'Business details'], ['gst', 'GSTINs', 3], ['itr', 'Income tax returns', 4], ['bank', 'Bank statements', 5], ['accounts', 'Accounts · Account Aggregator'], ['upload', 'Upload PDF statements'], ['address', 'Business address', 6]]],
    ['With AI Mitra', [['ai-phone', 'From the start · mobile number'], ['ai-consent', 'Allow access', 1], ['ai-udyam', 'Udyam number', 2], ['ai-business', 'Business details'], ['ai-gstPick', 'GSTINs', 3], ['ai-itr', 'Income tax · joined from the form', 4], ['ai-bank', 'Bank statements', 5], ['ai-address', 'Business address · proposed', 6]]],
    ['Rank', RANK_STORY ? [['building', 'Business check'], ['rank-ready', 'Rank ready'], ['rank-shown', 'Rank revealed'], ['rank-skipped', 'Business check · GST skipped']] : [['building', 'Building your rank']]],
  ];
  pres.querySelectorAll(':scope > .pres__group').forEach((g) => g.remove());
  const reset = pres.querySelector('[data-reset]');
  pres.insertAdjacentHTML('beforeend', GROUPS.map(([label, rows]) => `<nav class="pres__group" aria-label="${label}"><p class="pres__label">${label}</p>${rows.map(([r, t, n], k) => `<a class="pres__link ${n || k === 0 ? '' : 'pres__link--sub'}" href="#${r}" data-jump="${r}">${n ? `<span class="pres__n">${n}</span>` : ''}${t}</a>`).join('')}</nav>`).join(''));
  if (!PHONE) {
    const to = (on) => { const q = new URLSearchParams(location.search); if (on) q.set('story', 'rank'); else q.delete('story'); return `?${q}#consent`; };
    pres.querySelector(':scope > .pres__group')?.insertAdjacentHTML('beforebegin', `<nav class="pres__group" aria-label="Version"><p class="pres__label">Version</p>${[['Current', false], ['Rank story', true]].map(([t, on]) => `<a class="pres__link" href="${to(on)}" ${on === RANK_STORY ? 'aria-current="true"' : ''}>${t}</a>`).join('')}</nav>`);
  }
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

// The rank story's own screens live in story.js; it reads this file's state and parts
const story = RANK_STORY ? rankStory({ app, state: () => S, FORM, formOf: () => (S.route === 'ai' ? AI[S.ai]?.form : S.route), VALID, SCENE: (n) => IMG(`factory${n}`), SHIELD: BMR('d_badge.png'), GLB: asset('../landing/img/bmr3d/bmr-2.glb'), btn, primary, mitraMark, later, replay, reduced, readyDashboard, syncHash }) : null;
if (location.hash && location.hash.length > 1) fromHash(); else render();
