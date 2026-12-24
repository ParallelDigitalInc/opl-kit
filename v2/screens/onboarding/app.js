// Onboarding · mobile prototype (17 Dec).
// Figma: Playground 7 (1Dw5LVosea98IGxNHyn7aB), section "onboarding // 17 dec" 1264:12954 — frames 117/89/90 (intro),
// 69–84 (sign in → address), 1372:13423 (consent visual) and 119/120 (generating, lock states).
// Copy follows the frames; the top screens were tightened (Mallika, 17 Dec) and only the PAN-is-correct path is shown.
// The shell (stage, presenter, sky clouds, page transitions) is shared with ../loan-application and ../discovery-hub.
import * as ui from '../../js/ui.js';
import { icon } from '../../js/icons.js';
import { init } from '../../js/core.js';

init();
const app = document.getElementById('app');
// Zoom the 390 × 844 phone to fit the window (see app.css), so nothing is cropped or squeezed on shorter screens.
const fitPhone = () => { const small = matchMedia('(max-width: 640px)').matches; const z = small ? Math.min(innerWidth / 390, innerHeight / 844) : Math.min(1, (innerHeight - 48) / 844); document.documentElement.style.setProperty('--ob-z', z.toFixed(4)); };
fitPhone(); addEventListener('resize', fitPhone);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = ui.esc;
const asset = (p) => new URL(p, import.meta.url).href;
const DH = (p) => asset(`../discovery-hub/img/${p}`);
const LA = (p) => asset(`../loan-application/img/${p}`);
const BMR = (p) => asset(`../../ports/bmr-intro/assets/${p}`);

/* ---------------- Data ---------------- */
const RECORDS = [
  ['buildings', 'Udyam', 'Business identity and category'],
  ['card', 'PAN', 'Linked from your Udyam account'],
  ['document-text', 'GST', 'Returns and filings, for each GSTIN'],
  ['bill-list', 'ITR', 'Income tax returns, you upload'],
  ['banknote', 'Bank statements', 'Through an Account Aggregator'],
  ['card-search', 'Credit bureau', 'Loans and repayment history'],
];
// Identifiers read back to the owner are masked (OPL feedback, 19 Dec: PII was visible in onboarding). Enough stays to
// recognise them, as banks show them: PAN AABCR••••F, the GSTIN with the same PAN digits hidden, the mobile's last 4.
// (This replaces the 18 Dec "PAN in full" on business details.) Fields the owner types into show what they type.
const maskPan = (p) => `${p.slice(0, 5)}••••${p.slice(-1)}`;
const maskGstin = (g) => `${g.slice(0, 7)}••••${g.slice(11)}`;
const maskPhone = (p) => `•••••• ${String(p).replace(/\D/g, '').slice(-4)}`;
const DETAILS = [['PAN', 'AABCR1234F'], ['Constitution', 'Private Limited'], ['Incorporated', '12 Mar 2016'], ['Enterprise type', 'Manufacturing'], ['Owner', 'Ankit Shah']];
const GSTINS = [['24AABCR1234F1Z5', 'Gujarat'], ['27AABCR1234F1Z3', 'Maharashtra'], ['08AABCR1234F1Z9', 'Rajasthan'], ['09AABCR1234F1Z7', 'Uttar Pradesh'], ['33AABCR1234F1Z1', 'Tamil Nadu']];
// Meeting decision (16 Dec): only SBI and Bank of Baroda logos/labels.
const ACCOUNTS = [['sbi', 'SBI', '4821', 'Current account'], ['bob', 'Bank of Baroda', '0937', 'Current account'], ['sbi', 'SBI', '1150', 'Cash credit']];
const ADDR0 = () => [
  { t: 'Ring Road, Surat', a: '12, Textile Market, Ring Road, Surat, Gujarat 395002', tag: 'Registered office', f: ['12, Textile Market', 'Ring Road', 'Surat', 'Gujarat', '395002'] },
  { t: 'Sachin GIDC, Surat', a: 'Plot 214, Sachin GIDC, Surat, Gujarat 394230', f: ['Plot 214', 'Sachin GIDC', 'Surat', 'Gujarat', '394230'] },
  { t: 'Bhiwandi, Thane', a: 'Gala 7, Kalher, Bhiwandi, Maharashtra 421302', f: ['Gala 7', 'Kalher, Bhiwandi', 'Thane', 'Maharashtra', '421302'] },
];
const ADDR_FIELDS = ['Building, street', 'Area', 'City', 'State', 'PIN code'];

// Flow order and the step each screen fills on the progress track (8 steps; the track never reads "done" before the rank).
// The ending (Shreya, 18 Dec): unlock, the rank reveal, what BMR does (the intro slides), then the Dashboard home
const FLOW = ['mobile', 'consent', 'udyam', 'udyam-otp', 'business', 'gstins', 'gst-user', 'gst-otp', 'itr', 'bank', 'accounts', 'address', 'generating', 'bmr'];
const STEP = { mobile: 1, consent: 2, udyam: 3, 'udyam-otp': 3, business: 4, gstins: 5, 'gst-user': 5, 'gst-otp': 5, itr: 6, bank: 7, accounts: 7, upload: 7, address: 8, 'address-edit': 8 };

/* ---------------- State ---------------- */
const fresh = () => ({
  route: 'intro', slide: 0, toast: null,
  phone: '98765 43210', otp: '', sent: false, agree: false, udyam: 'UDYAM-GJ-22-0012345', uotp: '', gstUser: null, gotp: '', gi: 0,
  gst: new Set([0, 1, 2]), itrs: [], bank: 'aa', acc: new Set([0, 1]), upl: 0, addr: 0, addrs: ADDR0(), draft: null,
});
let S = fresh();
const stack = [];
let timers = [];
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

/* ---------------- Atoms ---------------- */
const status = () => `<div class="status" aria-hidden="true"><span>9:41</span><img class="ob-status" src="${DH('status.svg')}" alt="" width="68" height="22"></div>`;
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
const clouds = () => `<i class="cloud cloud--r" style="${drift(106, 702 / 850)}"></i><i class="cloud cloud--l" style="${drift(85, 182 / 682)}"></i>`;
// The track moves one notch on every screen (Mallika, 18 Dec), growing from where the last screen left it.
const ORDER = ['mobile', 'consent', 'udyam', 'udyam-otp', 'business', 'gstins', 'gst-user', 'gst-otp', 'itr', 'bank', 'accounts', 'address', 'address-edit'];
const progOf = (r) => { const i = ORDER.indexOf(r === 'upload' ? 'accounts' : r); return i < 0 ? 0 : (i + 1) / (ORDER.length + 1); };
const bar = (o = {}) => {
  const p = progOf(S.route);
  return `<header class="ob-bar"><button type="button" class="ob-back" data-act="back" aria-label="Back">${icon('alt-arrow-left', 20)}</button>
    <div class="ob-prog" role="progressbar" aria-valuemin="0" aria-valuemax="8" aria-valuenow="${STEP[S.route] || 0}"><i style="--p:${p.toFixed(3)};--p0:${(o.from ?? p).toFixed(3)}"></i></div>
    ${o.skip === false ? '<span class="ob-skip" aria-hidden="true"></span>' : '<button type="button" class="ob-skip" data-act="skip">Skip</button>'}</header>`;
};
const head = (title, sub) => `<div class="ob-head"><h1 class="ob-title">${esc(title)}</h1>${sub ? `<p class="ob-sub">${esc(sub)}</p>` : ''}</div>`;
const cta = (label, act, o = {}) => `<button type="button" class="btn btn--primary btn--lg btn--block ob-cta" data-act="${act}"${o.busy ? ` data-busy="${o.busy}"` : ''}${o.disabled ? ' disabled' : ''}${o.attrs || ''}><span>${esc(label)}</span>${icon('alt-arrow-right', 16)}<span class="spinner" aria-hidden="true"></span></button>`;
const sec = (label, act, ic, trail) => `<button type="button" class="btn btn--secondary btn--lg btn--block ob-sec" data-act="${act}">${ic ? icon(ic, 16) : ''}<span>${esc(label)}</span>${trail ? icon(trail, 16) : ''}</button>`;
const foot = (inner) => `<footer class="ob-foot">${inner}</footer>`;
const screen = (cls, inner) => `<section class="screen ob ${cls}">${inner}</section>`;
const check = (on) => `<span class="ob-check ${on ? 'is-on' : ''}" aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
const radio = (on) => `<span class="ob-radio ${on ? 'is-on' : ''}" aria-hidden="true"></span>`;
const field = (o) => `<label class="ob-field ${o.cls || ''}">${o.label ? `<span class="ob-field__l">${esc(o.label)}</span>` : ''}<span class="ob-field__box">${o.pre ? `<span class="ob-field__pre">${esc(o.pre)}</span>` : ''}<input ${o.input ? `data-input="${o.input}"` : ''}${o.disabled ? ' disabled' : ''} value="${esc(o.value || '')}" placeholder="${esc(o.ph || '')}" ${o.mode ? `inputmode="${o.mode}"` : ''} aria-label="${esc(o.label || o.ph || '')}" autocomplete="off" spellcheck="false"></span>${o.help ? `<span class="ob-field__h">${o.help}</span>` : ''}</label>`;

/* OTP: boxes over one real input, so typing, paste and the auto-fill all go through the same path. */
const otp = (key, n, note = '') => {
  const v = S[key];
  const boxes = Array.from({ length: n }, (_, i) => `<span class="ob-otp__b ${i < v.length ? 'is-full' : ''} ${i === Math.min(v.length, n - 1) && v.length < n ? 'is-focus' : ''}">${esc(v[i] || '')}</span>`).join('');
  return `<div class="ob-otp" data-otp="${key}" data-n="${n}"><div class="ob-otp__row">${boxes}</div><input class="ob-otp__in" data-input="${key}" inputmode="numeric" maxlength="${n}" value="${esc(v)}" aria-label="One-time password" autocomplete="one-time-code"></div>
    <div class="ob-otp__meta"><span data-resend>Resend OTP in 0:24</span>${note}</div>`;
};

/* ---------------- Sound (Mallika, 18 Dec) ----------------
   Only the unlock (a soft click and chime) and the rank reveal's own swoosh play; the intro and OTP are silent.
   Browsers allow sound only after the first tap or key press. Mute with the speaker in the presenter panel or M. */
const SOUND_KEY = 'opl-ob-muted';
let muted = false; try { muted = localStorage.getItem(SOUND_KEY) === '1'; } catch (_) { /* private mode */ }
let actx = null;
const unlockAudio = () => { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (_) { /* no audio */ } };
addEventListener('pointerdown', unlockAudio, { capture: true }); addEventListener('keydown', unlockAudio, { capture: true });
// One soft note: sine through a low-pass, quick attack, short tail. Everything stays very quiet.
function tone(freq, vol, { dur = 0.16, drop = 0.5, at = 0, lp = 2400 } = {}) {
  if (muted || reduced || !actx || actx.state !== 'running' || document.hidden) return;
  const t = actx.currentTime + at; const o = actx.createOscillator(); const g = actx.createGain(); const f = actx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = lp;
  o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * drop, t + dur * 0.7);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.02);
}
// Unlock: a soft latch click, then a gentle two-note chime.
function unlockSound() {
  if (muted || reduced || !actx || actx.state !== 'running') return;
  const t = actx.currentTime; const len = Math.floor(actx.sampleRate * 0.03); const buf = actx.createBuffer(1, len, actx.sampleRate); const ch = buf.getChannelData(0);
  for (let k = 0; k < len; k += 1) ch[k] = (Math.random() * 2 - 1) * (1 - k / len) ** 4;
  const src = actx.createBufferSource(); src.buffer = buf; const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 2; const g = actx.createGain(); g.gain.value = 0.05;
  src.connect(bp).connect(g).connect(actx.destination); src.start(t);
  tone(784, 0.02, { dur: 0.7, drop: 1, at: 0.06, lp: 2000 }); tone(1175, 0.014, { dur: 0.9, drop: 1, at: 0.16, lp: 2600 });
}
const SPK_ON = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></g></svg>';
const SPK_OFF = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="m16 10 4 4m0-4-4 4"/></g></svg>';
function setMuted(m, quiet = false) { muted = m; try { localStorage.setItem(SOUND_KEY, m ? '1' : '0'); } catch (_) { /* private mode */ } const b = document.querySelector('[data-sound]'); if (b) { b.innerHTML = m ? SPK_OFF : SPK_ON; b.setAttribute('aria-label', m ? 'Sound off (M)' : 'Sound on (M)'); b.title = b.getAttribute('aria-label'); b.setAttribute('aria-pressed', String(!m)); } if (!m && !quiet) unlockAudio(); const f = app.querySelector('.ob-bmr__frame'); syncPortMute(f); }

/* ---------------- Intro carousel (117 · 89 · 90) ---------------- */
const chip = (ic, label, x, y, d) => `<button type="button" class="ob-chip" data-act="chip" style="left:${x}px;top:${y}px;--cd:${d}"><span class="ob-chip__i">${icon(ic, 16)}</span><span>${esc(label)}</span></button>`;
const dhCard = () => `<div class="ob-card ob-dh" style="left:82px;top:${240 - 47}px"><div class="ob-dh__in">
    <div class="ob-dh__covers"><img src="${DH('p/30.jpg')}" alt=""><img src="${DH('p/46.jpg')}" alt=""><span class="ob-dh__last"><img src="${DH('p/47.jpg')}" alt=""><b>+12</b></span><span class="ob-dh__save">${icon('bookmark', 16)}</span></div>
    <span class="ob-dh__logo"><img src="${DH('p/25.jpg')}" alt=""><img class="ob-dh__rank" src="${DH('rank.svg')}" alt=""></span>
    <div class="ob-dh__row"><div><p class="ob-dh__name">Sundar Textiles Co.</p><p class="ob-dh__loc">Mumbai, Maharashtra</p></div><span class="ob-dh__bmr"><img src="${DH('bmr2.svg')}" alt="BMR 2">Excellent</span></div>
    <div class="ob-dh__meta"><div><span>Enterprise type</span><b>Micro</b></div><div><span>Sector</span><b>Silk weaving</b></div></div>
  </div></div>`;
const revCard = () => `<div class="ob-card ob-rev" style="left:42px;top:${237 - 47}px">
    <div class="ob-rev__box"><p class="ob-rev__l">Revenue</p>
    <p class="ob-rev__v"><span data-rev>₹4.2 Crore</span><span class="ob-rev__up">${icon('alt-arrow-up', 16)}12%</span></p>
    <p class="ob-rev__s">Last 12 months · from GST returns</p></div>
    <img class="ob-rev__art" src="${asset('../landing/img/hero/revenue.png')}" alt=""></div>`;
// Subsidy card at 4/5 (Mallika, 18 Dec): same width as the Discovery Hub card (224) and higher, clear of the welcome text.
const subCard = () => `<div class="ob-card ob-subc" style="left:83px;top:${176 - 47}px"><div class="ob-subc__in">
    <div class="ob-subc__photo"><img src="${LA('sub/photo-lean.jpg')}" alt=""><span class="ob-subc__tag">Central Government</span></div>
    <span class="ob-subc__logo"><img src="${LA('sub/logo-msme.png')}" alt=""></span>
    <p class="ob-subc__name">MSME Competitive Lean Scheme</p>
    <div class="ob-subc__foot"><div><p class="ob-subc__k">Estimated assistance</p><p class="ob-subc__v">Up to ₹2.4 Lakh</p></div><span class="ob-subc__go">${icon('alt-arrow-right', 16)}</span></div></div></div>`;
const SLIDES = [
  () => dhCard() + chip('notebook', 'Request catalogue', 38, 263 - 47, 0) + chip('bill-list', 'Send quotation', 226, 382 - 47, 1),
  () => revCard() + chip('hand-money', 'Loan offers', 262, 305 - 47, 0) + chip('document-text', 'File GST returns', 24, 402 - 47, 1),
  () => subCard() + chip('headphones-round', 'Talk to an expert', 24, 198 - 47, 0) + chip('wallet-money', 'Explore subsidies', 222, 258 - 47, 1),
];
function intro() {
  return screen('ob-intro', `<div class="skytop ob-sky" aria-hidden="true">${clouds()}<i class="cloud ob-cloud3" style="${drift(70, 0.3)}"></i></div>
    ${status()}
    <div class="ob-stage">
      <div class="ob-hero" data-hero aria-roledescription="carousel" aria-label="What OPL does">
        ${SLIDES.map((s, i) => `<div class="ob-slide ${i === S.slide ? 'is-on' : ''}" data-slide="${i}" aria-hidden="${i !== S.slide}">${s()}</div>`).join('')}
      </div>
      <div class="ob-welcome">
        <h1 class="ob-welcome__t">Welcome to OPL</h1>
        <p class="ob-welcome__s">Log in or create an account to get your business finance-ready.</p>
        <p class="ob-welcome__n">${icon('hourglass', 16)}Needs about 5–8 mins</p>
      </div>
    </div>
    ${foot(cta('Get started', 'start'))}`);
}
let slideTimer = null; let slidePaused = false;
function showSlide(n, dir = 1) {
  const slides = app.querySelectorAll('.ob-slide'); if (!slides.length) return;
  const next = (n + 3) % 3; if (next === S.slide) return;
  const cur = slides[S.slide]; const nx = slides[next];
  cur.classList.remove('is-on'); cur.classList.add(dir > 0 ? 'is-out' : 'is-out-r'); cur.setAttribute('aria-hidden', 'true');
  setTimeout(() => cur.classList.remove('is-out', 'is-out-r'), 520);
  nx.classList.remove('is-out', 'is-out-r'); nx.style.setProperty('--from', dir > 0 ? '40px' : '-40px'); void nx.offsetWidth; nx.classList.add('is-on'); nx.setAttribute('aria-hidden', 'false');
  if (next === 1) countRev();
  S.slide = next; syncHash();
}
// Revenue counts up as its card lands.
function countRev() {
  const el = app.querySelector('[data-rev]'); if (!el || reduced) return; const t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0 - 250) / 800); const e = k < 0 ? 0 : 1 - (1 - k) ** 3; el.textContent = `₹${(4.2 * e).toFixed(1)} Crore`; if (k < 1 && el.isConnected) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function autoSlides() {
  clearInterval(slideTimer); if (reduced) return;
  slideTimer = setInterval(() => { if (S.route !== 'intro') { clearInterval(slideTimer); return; } if (!slidePaused && !document.hidden) showSlide(S.slide + 1, 1); }, 3600);
  const hero = app.querySelector('[data-hero]'); if (!hero) return;
  let x0 = null;
  hero.addEventListener('pointerdown', (e) => { x0 = e.clientX; slidePaused = true; });
  const up = (e) => { slidePaused = false; if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 36) { showSlide(S.slide + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); autoSlides(); } };
  hero.addEventListener('pointerup', up); hero.addEventListener('pointercancel', () => { x0 = null; slidePaused = false; }); hero.addEventListener('pointerleave', () => { slidePaused = false; });
}

/* ---------------- Sign in (69 · 70) ---------------- */
// One sign-in screen (OPL, 18 Dec: mobile number and OTP on one screen). The Terms tick box comes before the OTP is sent
// (17 Dec ruling). Once sent, the number and the tick lock (Change number frees them) and the OTP opens below.
const agree = () => `<div class="ob-agree">
      <button type="button" class="ob-agree__box" data-act="agree" role="checkbox" aria-checked="${S.agree}" aria-label="I agree to OPL’s Terms and Privacy policy"${S.sent ? ' disabled' : ''}>${check(S.agree)}</button>
      <p ${S.sent ? '' : 'data-act="agree"'}>I agree to OPL’s <a href="#mobile" data-act="terms">Terms</a> and <a href="#mobile" data-act="terms">Privacy policy</a>.</p></div>`;
const sendReady = () => S.agree && digits(S.phone).length === 10;
const mobile = () => screen('ob-form', `${status()}${bar({ skip: false })}<div class="body">
    ${head('Sign in with your mobile number', S.sent ? 'We sent a 6-digit OTP to this number.' : 'Use the number linked to your Udyam registration.')}
    <div class="ob-fields">${field({ input: 'phone', pre: '+91', value: S.phone, ph: '98765 43210', mode: 'tel', label: 'Mobile number', cls: 'ob-field--nolabel', disabled: S.sent })}</div>
    ${agree()}
    ${S.sent ? `<div class="ob-otpblock"><p class="ob-field__l">Enter the OTP</p>${otp('otp', 6, '<button type="button" class="ob-link" data-act="change-number">Change number</button>')}</div>` : ''}</div>
    ${foot(S.sent ? cta('Verify', 'verify-otp', { busy: 800, disabled: S.otp.length < 6, attrs: ' data-send' }) : cta('Send OTP', 'send-otp', { busy: 700, disabled: !sendReady(), attrs: ' data-send' }))}`);
const digits = (v) => v.replace(/\D/g, '');

/* ---------------- Consent (71 · 1372:13423) ---------------- */
const recCard = (k) => { const [ic, t, sub] = RECORDS[k]; return `<span class="ob-rec__i">${icon(ic, 20)}</span><span class="ob-rec__tx"><b>${t}</b><span>${sub}</span></span>`; };
// Frame 71 (updated 18 Dec): six record cards in a 2-column grid over a "These build your Bharat MSME Rank" note.
// Animation (Mallika): the cards land one by one, then all six fly into the centre and become the BMR shield; the
// shield holds, fades, and the cards land again, on a loop until they continue.
const REC_ART = ['udyam', 'pan', 'gst', 'itr', 'bank', 'credit'];
const consent = () => screen('ob-form ob-consent', `${status()}${bar()}<div class="body">
    ${head('Allow OPL to fetch your records', 'We fetch these records to build your Bharat MSME Rank. You can skip any step later.')}
    <div class="ob-recgrid" data-recs>
      ${RECORDS.map(([, t, sub], i) => `<div class="ob-reccard" style="--i:${i}"><img src="${asset(`img/rec/${REC_ART[i]}.png`)}" alt="" width="32"><span class="ob-reccard__tx"><b>${t}</b><span>${sub}</span></span></div>`).join('')}
      <div class="ob-recshield" aria-hidden="true"><i class="ob-recshield__glow"></i><img src="${BMR('d_badge.png')}" alt=""><img class="ob-recshield__n" src="${BMR('n2.png')}" alt=""></div>
    </div>
    <p class="ob-recnote">These build your Bharat MSME Rank</p></div>
    ${foot(cta('Allow and continue', 'next', { busy: 600 }))}`);
function consentAfter() {
  const box = app.querySelector('[data-recs]'); if (!box || reduced) return;
  const cards = [...box.querySelectorAll('.ob-reccard')];
  // each card's way to the centre of the grid
  const aim = () => { const b = box.getBoundingClientRect(); cards.forEach((c) => { const r = c.getBoundingClientRect(); c.style.setProperty('--tx', `${(b.left + b.width / 2) - (r.left + r.width / 2)}px`); c.style.setProperty('--ty', `${(b.top + b.height / 2) - (r.top + r.height / 2)}px`); }); };
  const loop = () => {
    if (!box.isConnected) return;
    cards.forEach((c) => { c.style.transition = 'none'; c.style.animation = 'none'; }); box.classList.remove('is-merge', 'is-shield', 'is-fade'); void box.offsetWidth; cards.forEach((c) => { c.style.transition = ''; c.style.animation = ''; });
    later(() => { cards.forEach((c) => { c.style.animation = 'none'; }); aim(); void box.offsetWidth; box.classList.add('is-merge'); }, 2200); // after the six have landed (≈ 1.4 s) and a short hold
    later(() => box.classList.add('is-shield'), 2750);
    later(() => box.classList.add('is-fade'), 4900);
    later(loop, 5300);
  };
  loop();
}

/* ---------------- Udyam (72 · 73) ---------------- */
const udyam = () => screen('ob-form', `${status()}${bar({ skip: false })}<div class="body">
    ${head('Enter your Udyam registration number', 'We’ll send an OTP to the mobile number on your Udyam registration.')}
    <div class="ob-fields">${field({ input: 'udyam', label: 'Udyam registration number', value: S.udyam, ph: 'UDYAM-XX-00-0000000', help: 'You’ll find it on your Udyam certificate.' })}</div></div>
    ${foot(cta('Send OTP', 'next', { busy: 700 }))}`);
const udyamOtp = () => screen('ob-form', `${status()}${bar({ skip: false })}<div class="body">
    ${head('Enter the OTP from Udyam', 'Sent to ••••• 43210, the number on your Udyam registration.')}
    ${otp('uotp', 6)}
    <p class="ob-note">${icon('info-circle', 16)}<span>After you verify, we fetch your Udyam details and the PAN linked to it.</span></p></div>
    ${foot(cta('Verify', 'next', { busy: 900, disabled: S.uotp.length < 6, attrs: ' data-send' }))}`);

/* ---------------- Business found (74) · PAN-correct path only ---------------- */
const business = () => screen('ob-form', `${status()}${bar()}<div class="body">
    ${head('Check your business details', 'We fetched these from your Udyam registration.')}
    <div class="ob-biz ob-rise"><div class="ob-biz__sky">${clouds()}</div><span class="ob-biz__av">${icon('buildings', 20)}</span>
      <div class="ob-biz__row"><div><p class="ob-biz__n">Ratan Fabrics Pvt. Ltd.</p><p class="ob-biz__l">Surat, Gujarat</p></div><span class="ob-pill ob-pill--ok">${icon('verified-check-bold', 16)}Udyam verified</span></div>
      <div class="ob-biz__list">
        <div class="ob-kv ob-kv--pan" style="--d:1"><div class="ob-kv__top"><span>PAN</span><b>${maskPan(DETAILS[0][1])}</b></div>
          <p class="ob-kv__why">Your GST and tax records come from this PAN.</p>
          <button type="button" class="ob-link" data-act="pan-wrong">Not your PAN? Correct it on Udyam${icon('alt-arrow-right', 16)}</button></div>
        ${DETAILS.slice(1).map(([k, v], i) => `<div class="ob-kv" style="--d:${i + 2}"><span>${k}</span><b>${v}</b></div>`).join('')}</div></div></div>
    ${foot(cta('Yes, details are correct', 'next', { busy: 600 }))}`);

/* ---------------- GST (76 · 77 · 78) ---------------- */
const gstins = () => { const all = S.gst.size === GSTINS.length;
  return screen('ob-form', `${status()}${bar()}<div class="body">
    ${head('Select the GSTINs to verify', `We found ${GSTINS.length} on your PAN. Verifying them powers your rank and loan matches.`)}
    <div class="ob-box"><div class="ob-box__hr"><p class="ob-box__h">GSTINs on your PAN</p><button type="button" class="ob-link" data-act="gst-all">${all ? 'Clear all' : 'Select all'}</button></div>
      ${GSTINS.map(([g, st], i) => `<button type="button" class="ob-row ob-row--sel" data-act="gst" data-i="${i}" role="checkbox" aria-checked="${S.gst.has(i)}"><span class="ob-row__tx"><b>${maskGstin(g)}</b><span>${st}</span></span>${check(S.gst.has(i))}</button>`).join('')}</div>
    <p class="ob-count">${S.gst.size ? `${S.gst.size} of ${GSTINS.length} selected · you verify each with an OTP` : 'Select at least one GSTIN, or skip for now'}</p></div>
    ${foot(cta('Continue', 'next', { disabled: !S.gst.size }))}`); };
// The selected GSTINs, in order; each is verified in turn (Shreya, 18 Dec review: the list said "you verify each")
const picked = () => [...S.gst].sort((a, b) => a - b);
const curGst = () => GSTINS[picked()[S.gi] ?? picked()[0] ?? 0];
const GST_USER = { Gujarat: 'ratanfabrics_gj', Maharashtra: 'ratanfabrics_mh', Rajasthan: 'ratanfabrics_rj', 'Uttar Pradesh': 'ratanfabrics_up', 'Tamil Nadu': 'ratanfabrics_tn' };
const gstUserVal = () => S.gstUser ?? GST_USER[curGst()[1]];
const gstUser = () => screen('ob-form', `${status()}${bar({ skip: false })}<div class="body">
    ${head(`Verify your ${curGst()[1]} GSTIN`, 'Enter your GST portal username. We’ll send an OTP.')}
    <div class="ob-fields">${field({ input: 'gstUser', label: 'GST portal username', value: gstUserVal(), ph: 'Username', help: `GSTIN ${maskGstin(curGst()[0])}` })}</div>
    <p class="ob-note">${icon('shield-check', 16)}<span>We only read your returns. We can’t file or change anything on the GST portal.</span></p></div>
    ${foot(cta('Send OTP', 'next', { busy: 700 }))}`);
const gstOtp = () => screen('ob-form', `${status()}${bar({ skip: false })}<div class="body">
    ${head('Enter the OTP from the GST portal', `Sent to the mobile number on your ${curGst()[1]} GSTIN.`)}
    ${otp('gotp', 6)}</div>
    ${foot(cta('Verify', 'gst-verified', { busy: 900, disabled: S.gotp.length < 6, attrs: ' data-send' }))}`);

/* ---------------- ITR (79) ---------------- */
// Upload box and file rows as in frame 79 (18 Dec): the box stays on top until the limit; files list under it.
const dropzone = (kind) => `<div class="ob-drop" data-act="${kind}-up" role="button" tabindex="0"><span class="ob-drop__i">${icon('document-text', 16)}</span><span class="ob-drop__tx"><b>${kind === 'itr' ? 'JSON from the income tax portal' : 'PDF from net banking'}</b><span>Up to 25 MB each</span></span><span class="btn btn--outline btn--sm ob-drop__btn">${icon('upload', 16)}<span>Choose files</span></span></div>`;
const fileRow = (ext, t, s, st, act, i = 0) => `<div class="ob-file ${st === 1 ? 'is-up' : ''}"><span class="ob-file__ic">${icon(ext === 'PDF' ? 'document-text' : 'bill-list', 24)}</span><span class="ob-file__tx"><b>${t}</b><span>${st === 1 ? 'Uploading…' : s}</span>${st === 1 ? '<i class="ob-file__bar"><i></i></i>' : ''}</span>${st === 2 ? `<button type="button" class="ob-file__rm" data-act="${act}" data-i="${i}">${icon('trash-bin-minimalistic', 16)}Remove</button>` : ''}</div>`;
const ITR_MAX = 3;
const ITR_YEARS = [['FY 2025-26 · AY 2026-27', 'itr_2026-27.json'], ['FY 2024-25 · AY 2025-26', 'itr_2025-26.json'], ['FY 2023-24 · AY 2024-25', 'itr_2024-25.json']];
const itrReady = () => S.itrs.length > 0 && S.itrs.every((f) => f.st === 2);
const itr = () => screen('ob-form', `${status()}${bar()}<div class="body ob-col">
    ${head('Upload your income tax returns', 'Add the JSON file from the income tax portal.')}
    ${S.itrs.length < ITR_MAX ? dropzone('itr') : `<p class="ob-count">You can add up to ${ITR_MAX} files.</p>`}
    ${S.itrs.length ? `<div class="ob-files">${S.itrs.map((f, i) => fileRow('JSON', ITR_YEARS[f.y][0], `Uploaded ${ITR_YEARS[f.y][1]}`, f.st, 'itr-rm', i)).join('')}</div>` : ''}
    <span class="ob-grow" aria-hidden="true"></span>
    <button type="button" class="ob-video" data-act="video"><span class="ob-video__img"><img src="${asset('img/itr-video.jpg')}" alt="" width="340" height="106"></span><span class="ob-video__tx"><b>Watch how to upload JSON file</b><span>Watch a 40-sec how-to.</span></span></button></div>
    ${foot(cta('Verify', 'next', { busy: 800, disabled: !itrReady() }))}`);

/* ---------------- Bank (80 · 81 · 82) ---------------- */
const bank = () => screen('ob-form', `${status()}${bar()}<div class="body">
    ${head('Next, add your bank statements', 'Choose how to share the last 6–12 months. This shows us your cash flow.')}
    <div class="ob-opts">
      <button type="button" class="ob-opt ${S.bank === 'aa' ? 'is-on' : ''}" data-act="bank" data-v="aa" role="radio" aria-checked="${S.bank === 'aa'}">
        <span class="ob-opt__top"><span class="ob-opt__i">${icon('bolt', 20)}</span><span class="ob-opt__tx"><b>Fetch through Account Aggregator</b><span>We find accounts linked to your PAN and you approve with an OTP.</span></span>${radio(S.bank === 'aa')}</span>
        <span class="ob-opt__strip">${icon('shield-check', 16)}<span>You choose what to share, through an RBI-licensed Account Aggregator.</span></span></button>
      <button type="button" class="ob-opt ${S.bank === 'pdf' ? 'is-on' : ''}" data-act="bank" data-v="pdf" role="radio" aria-checked="${S.bank === 'pdf'}">
        <span class="ob-opt__top"><span class="ob-opt__i">${icon('document-add', 20)}</span><span class="ob-opt__tx"><b>Upload PDF statements</b><span>6–12 months for each account, downloaded from net banking.</span></span>${radio(S.bank === 'pdf')}</span></button>
    </div></div>
    ${foot(cta('Continue', 'bank-go'))}`);
const accounts = () => screen('ob-form', `${status()}${bar()}<div class="body ob-col">
    ${head('Connect your bank accounts', 'Through an RBI-licensed Account Aggregator. Only the last 12 months of statements are shared.')}
    <div class="ob-list">${ACCOUNTS.map(([lg, n, no, t], i) => `<button type="button" class="ob-row ob-row--acc ob-rise" style="--d:${i}" data-act="acc" data-i="${i}" role="checkbox" aria-checked="${S.acc.has(i)}"><span class="ob-logo"><img src="${LA(`${lg}.png`)}" alt=""></span><span class="ob-row__tx"><b>${n} ••${no}</b><span>${t}</span></span>${check(S.acc.has(i))}</button>`).join('')}</div>
    <p class="ob-note ob-note--end">${icon('shield-check', 16)}<span>You’ll approve with an OTP from the Account Aggregator. No passwords are shared.</span></p></div>
    ${foot(sec('Upload PDF statements instead', 'to-upload', 'upload') + cta('Approve with OTP', 'approve', { busy: 1300, disabled: !S.acc.size }))}`);
const UPL = [['PDF', 'SBI ••4821', 'Apr–Nov 2026 · statement_sbi.pdf'], ['PDF', 'Bank of Baroda ••0937', 'Apr–Nov 2026 · statement_bob.pdf']];
const upload = () => screen('ob-form', `${status()}${bar()}<div class="body">
    ${head('Upload bank statements', 'PDFs from net banking, 6–12 months for each account.')}
    ${S.upl ? `<div class="ob-files">${UPL.map(([e, t, s]) => fileRow(e, t, s, S.upl, 'upl-rm')).join('')}</div><button type="button" class="ob-add" data-act="soon">${icon('add-circle', 16)}Add another account</button>` : dropzone('upl')}
    <p class="ob-note">${icon('info-circle', 16)}<span>Don’t upload password-protected PDFs.</span></p></div>
    ${foot(cta('Continue', 'upl-go', { busy: 700, disabled: S.upl !== 2 }))}`);

/* ---------------- Address (83 · 84) ---------------- */
const address = () => screen('ob-form', `${status()}${bar()}<div class="body">
    ${head('Choose your business address', 'We found these in your Udyam and GST records. Pick the one buyers and lenders will see.')}
    <div class="ob-box"><div class="ob-box__hr"><p class="ob-box__h">Places of business</p><button type="button" class="ob-link" data-act="edit-addr">${icon('pen', 16)}Edit address</button></div>
      ${S.addrs.map((a, i) => `<button type="button" class="ob-row ob-row--addr" data-act="addr" data-i="${i}" role="radio" aria-checked="${S.addr === i}">${radio(S.addr === i)}<span class="ob-row__tx"><b>${esc(a.t)}${a.tag ? ` <span class="ob-tag">${a.tag}</span>` : ''}</b><span>${esc(a.a)}</span></span></button>`).join('')}
      <button type="button" class="ob-add ob-add--row" data-act="soon">${icon('add', 16)}Add another address</button></div></div>
    ${foot(cta('Continue', 'next', { busy: 700 }))}`);
const addressEdit = () => { const d = S.draft || S.addrs[S.addr].f;
  return screen('ob-form', `${status()}${bar({ skip: false })}<div class="body">
    ${head('Edit your business address', 'This changes the address on your OPL profile. Your Udyam and GST records stay as they are.')}
    <div class="ob-fields">${ADDR_FIELDS.map((l, i) => i === 3 ? '' : i === 2 ? `<div class="ob-2col">${field({ input: `a${i}`, label: l, value: d[i] })}${field({ input: 'a3', label: ADDR_FIELDS[3], value: d[3] })}</div>` : field({ input: `a${i}`, label: l, value: d[i], mode: i === 4 ? 'numeric' : '' })).join('')}</div></div>
    ${foot(cta('Save address', 'save-addr', { busy: 600 }))}`); };

/* ---------------- Generating your BMR (119 · 120) ---------------- */
const generating = (reveal = false) => screen(`ob-gen ${reveal ? 'is-reveal' : ''}`, `<div class="skytop ob-gensky" aria-hidden="true">${clouds()}</div>${status()}
    <header class="ob-bar ob-bar--plain"><button type="button" class="ob-back" data-act="back" aria-label="Back">${icon('alt-arrow-left', 20)}</button></header>
    <div class="body ob-gen__body">
      <div class="ob-lock" data-lock aria-hidden="true"><i class="ob-lock__glow"></i><img class="ob-lock__c" src="${asset('img/lock-closed.png')}" alt=""><img class="ob-lock__o" src="${asset('img/lock-open.png')}" alt=""></div>
      <div class="ob-genbar" role="progressbar" aria-label="Generating your rank"><i data-genbar></i></div>
      <h1 class="ob-gen__t">Generating your Bharat MSME Rank</h1>
      <p class="ob-gen__s">This can take 1–2 minutes. You can go to your dashboard and we’ll let you know when it’s ready.</p>
    </div>
    <iframe class="ob-bmr__frame" title="Your Bharat MSME Rank" src="${asset('../../ports/bmr-intro/index.html')}" tabindex="-1"></iframe>`);
// The bar fills and the lock wiggles twice, then it shakes open at 4.7 s with a soft click and chime (Mallika, 18 Dec).
// It stays open for 5 s, then the rank reveal (Shreya, 18 Dec: unlock, reveal, what BMR does, then the dashboard).
function genAfter() {
  const lock = app.querySelector('[data-lock]'); if (!lock) return;
  const ready = portReady();
  if (reduced) lock.classList.add('is-open'); else lock.classList.add('is-run');
  later(() => { lock.classList.add('is-open'); unlockSound(); }, reduced ? 0 : 4700);
  later(() => ready.then((w) => { if (S.route !== 'generating' || !lock.isConnected) return; stack.push('generating'); S.route = 'bmr'; S.bmrReveal = true; hookPort(w); showReveal(w, true); syncHash(); }), (reduced ? 0 : 4700) + 5000);
}

// After the last slide, the real Dashboard home, with the rank already shown (its first-visit reveal is done)
function toDashboard() { try { sessionStorage.setItem('opl-bmr-revealed', '1'); } catch (_) { /* private mode */ } location.href = `${asset('../dashboard/')}#home`; }

/* ---------------- BMR intro and reveal (ports/bmr-intro) ----------------
   The existing BMR prototype, in a frame over the phone. It loads hidden while the lock runs and fades in on its first
   screen (#intro-1, "A health score for your business"); its own Next walks the four intro screens, then the number
   rolls 10 → 2 and the page settles into the dashboard (Mallika, 18 Dec). Its top bar and notes stay hidden. */
const PORT_CSS = `html, body { background: #fff !important; } body { display: block !important; padding: 0 !important; min-height: 0 !important; overflow: hidden !important; }
  .bar, .note { display: none !important; } .shell { transform: none !important; width: 390px !important; height: 844px !important; } .stage { border-radius: 0 !important; box-shadow: none !important; background: #fff !important; }`;
const bmr = () => generating(true);
function syncPortMute(f) { const doc = f?.contentDocument; const b = doc?.getElementById('mute'); if (!b) return; const on = b.textContent === 'Sound on'; if (on === muted) b.click(); }
function portReady() {
  const f = app.querySelector('.ob-bmr__frame'); if (!f) return new Promise(() => {});
  return new Promise((resolve) => {
    const init = () => {
      const w = f.contentWindow; const doc = f.contentDocument; if (!doc?.getElementById('dash')) return false;
      if (!doc.getElementById('ob-port-css')) { const st = doc.createElement('style'); st.id = 'ob-port-css'; st.textContent = PORT_CSS; doc.head.append(st); }
      // the port's mute button toggles and plays a sample when turned on, so only touch it to turn sound off
      if (muted) { const b = doc.getElementById('mute'); if (b && b.textContent === 'Sound on') b.click(); }
      const imgs = [...doc.querySelectorAll('#dash img')].map((i) => i.decode().catch(() => {}));
      Promise.race([Promise.all(imgs), new Promise((r) => setTimeout(r, 2000))]).then(() => resolve(w));
      return true;
    };
    if (!(f.contentDocument?.readyState === 'complete' && init())) f.addEventListener('load', init, { once: true });
  });
}
// Start the port on its first intro screen (replaying that screen's entrance), or straight on the reveal.
// The reveal is the port's own (number roll, confetti, "Great rank"); its last timer, the settle onto the port's dashboard,
// is cancelled: the reveal holds, then the intro slides follow (Shreya, 18 Dec: unlock, reveal, what BMR does, dashboard).
const REVEAL_HOLD = 3600;
function showSlides(w) { const doc = w.document; doc.getElementById('restart')?.click(); const sl = doc.querySelector('.slide.on'); if (sl) { sl.classList.remove('anim'); void sl.offsetWidth; sl.classList.add('anim'); } }
function showReveal(w, reveal = false) {
  const scr = app.querySelector('.ob-gen');
  if (reveal && w.runDash) {
    const ids = []; const st = w.setTimeout;
    w.setTimeout = (fn, ms) => { const id = st.call(w, fn, ms); ids.push(id); return id; };
    try { w.runDash(); } finally { w.setTimeout = st; }
    w.clearTimeout(ids[ids.length - 1]);
    later(() => { if (S.route !== 'bmr' || !S.bmrReveal) return; S.bmrReveal = false; showSlides(w); syncHash(); }, reduced ? 1200 : REVEAL_HOLD);
  } else showSlides(w);
  requestAnimationFrame(() => scr?.classList.add('is-reveal'));
}
// The port's intro slides only: its Next on the last slide (and the right arrow there) goes to the Dashboard home
function hookPort(w) {
  const doc = w.document; if (doc.documentElement.dataset.obHooked) return; doc.documentElement.dataset.obHooked = '1';
  const onLast = () => { const sl = [...doc.querySelectorAll('.slide')]; return sl.length && sl[sl.length - 1].classList.contains('on'); };
  doc.getElementById('next')?.addEventListener('click', (e) => { if (!onLast()) return; e.stopImmediatePropagation(); toDashboard(); }, true);
  doc.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' && onLast()) { e.stopImmediatePropagation(); toDashboard(); } }, true);
}
function bmrAfter() { portReady().then((w) => { if (S.route !== 'bmr') return; hookPort(w); showReveal(w, S.bmrReveal); }); }

/* ---------------- Routing and render ---------------- */
const SCREENS = { bmr, intro, mobile, consent, udyam, 'udyam-otp': udyamOtp, business, gstins, 'gst-user': gstUser, 'gst-otp': gstOtp, itr, bank, accounts, upload, address, 'address-edit': addressEdit, generating };
let prevRoute = null; let moveKind = null; let prevP = 0;
function move(kind, update) {
  moveKind = kind;
  if (reduced || !document.startViewTransition || document.hidden || prevRoute == null) { update(); return; }
  const root = document.documentElement; root.dataset.vt = kind;
  const t = document.startViewTransition(() => update());
  t.finished.finally(() => { if (root.dataset.vt === kind) delete root.dataset.vt; });
}
function go(route, { replace = false } = {}) { if (!replace && S.route !== route) stack.push(S.route); S.route = route; S.toast = null; move('push', render); }
function back() { if (S.route === 'address-edit') S.draft = null; if (S.route === 'gst-user' && S.gi > 0) { S.gi -= 1; S.gstUser = null; } S.route = stack.pop() || 'intro'; S.toast = null; move('back', render); }
function nextOf(r) { if (r === 'accounts' || r === 'upload') return 'address'; if (r === 'bank') return S.bank === 'aa' ? 'accounts' : 'upload'; const i = FLOW.indexOf(r); return FLOW[i + 1] || 'generating'; }
function render(resetTimers = true) {
  if (resetTimers) { clearTimers(); clearInterval(slideTimer); }
  const still = !resetTimers && prevRoute === S.route;
  const body = app.querySelector('.body'); const scroll = still && body ? body.scrollTop : 0;
  let html = SCREENS[S.route]();
  const kind = still ? null : moveKind; moveKind = null;
  if (still) html = html.replace('class="screen', 'class="screen is-still');
  else if (document.documentElement.dataset.vt) html = html.replace('class="screen', 'class="screen is-vt');
  else if (kind === 'back') html = html.replace('class="screen', 'class="screen is-back');
  // The progress fill grows from the previous step's length on arrival.
  if (!still) html = html.replace(/--p0:[\d.]+/, `--p0:${prevP.toFixed(3)}`);
  app.innerHTML = html;
  if (scroll) app.querySelector('.body').scrollTop = scroll;
  if (!still) prevP = progOf(S.route);
  prevRoute = S.route;
  renderToast(true);
  syncHash();
  after(resetTimers);
}
function syncHash() { const cur = currentJump(); if (location.hash.slice(1) !== cur) history.replaceState(null, '', `${location.search}#${cur}`); markJump(cur); }
function renderToast(keep = false) {
  app.querySelector('.toast-app')?.remove(); const t = S.toast; if (!t) return;
  app.insertAdjacentHTML('beforeend', `<div class="toast-app ${keep ? 'is-still' : ''}" role="status"><span class="itile">${icon('check-circle', 16)}</span><span>${esc(t.text)}</span></div>`);
  clearTimeout(renderToast.t); renderToast.t = setTimeout(() => { const el = app.querySelector('.toast-app'); if (!el) return; el.classList.add('is-leaving'); setTimeout(() => { if (S.toast === t) { S.toast = null; el.remove(); } }, 240); }, 2400);
}
const toast = (text) => { S.toast = { text, id: Date.now() }; renderToast(); };

/* OTP auto-fill on arrival (as if read from SMS), and the resend countdown. */
const CODES = { otp: '482910', uotp: '482913', gotp: '729414' };
function otpAfter(fresh) {
  const box = app.querySelector('[data-otp]'); if (!box) return;
  const key = box.dataset.otp; const n = +box.dataset.n;
  let left = 24; const res = app.querySelector('[data-resend]');
  const tick = () => { if (!res?.isConnected) return; left -= 1; if (left <= 0) { res.outerHTML = '<button type="button" class="ob-link" data-act="resend">Resend OTP</button>'; return; } res.textContent = `Resend OTP in 0:${String(left).padStart(2, '0')}`; later(tick, 1000); };
  later(tick, 1000);
  if (fresh && !S[key]) autoFill(key, n);
}
function autoFill(key, n) { const code = CODES[key]; for (let i = 1; i <= n; i += 1) later(() => { S[key] = code.slice(0, i); paintOtp(); }, 700 + i * 130); }
function paintOtp() {
  const box = app.querySelector('[data-otp]'); if (!box) return; const key = box.dataset.otp; const n = +box.dataset.n; const v = S[key];
  box.querySelectorAll('.ob-otp__b').forEach((b, i) => { const full = i < v.length; if (full && !b.classList.contains('is-full')) { b.classList.add('is-pop'); setTimeout(() => b.classList.remove('is-pop'), 260); } b.classList.toggle('is-full', full); b.textContent = v[i] || ''; b.classList.toggle('is-focus', v.length < n && i === v.length); });
  const inp = box.querySelector('input'); if (inp.value !== v) inp.value = v;
  const send = app.querySelector('[data-send]'); if (send) send.disabled = v.length < n;
}
function after(fresh) {
  if (S.route === 'intro') autoSlides();
  if (S.route === 'consent') consentAfter();
  if (S.route === 'generating') genAfter();
  if (S.route === 'bmr') bmrAfter();
  otpAfter(fresh);
  if (S.route === 'itr' && S.itrs.some((f) => f.st === 1)) later(() => { S.itrs.forEach((f) => { f.st = 2; }); render(false); }, 1400);
  if (S.route === 'upload' && S.upl === 1) later(() => { S.upl = 2; render(false); }, 1500);
}

/* ---------------- Actions ---------------- */
function busy(el, ms, then) { if (!ms || reduced) { then(); return; } el.classList.add('is-loading'); el.setAttribute('aria-busy', 'true'); later(then, ms); }
const ACT = {
  noop: () => {},
  back: () => back(),
  start: () => go('mobile'),
  skip: () => go(nextOf(S.route)),
  next: (el) => busy(el, +el.dataset.busy || 0, () => go(nextOf(S.route))),
  // sent: the OTP opens on this screen (no entrance replay), then fills as if read from the SMS
  'send-otp': (el) => busy(el, 700, () => { S.sent = true; S.otp = ''; clearTimers(); render(false); autoFill('otp', 6); app.querySelector('.ob-otpblock')?.classList.add('ob-rise'); }),
  'change-number': () => { S.sent = false; S.otp = ''; clearTimers(); render(false); const i = app.querySelector('[data-input="phone"]'); i?.focus(); i?.select(); },
  agree: () => { if (S.sent) return; S.agree = !S.agree; render(false); },
  'verify-otp': (el) => busy(el, 800, () => go('consent')),
  resend: () => { const k = app.querySelector('[data-otp]')?.dataset.otp; if (k) S[k] = ''; render(true); toast('New OTP sent'); },
  chip: (el) => { el.classList.remove('is-tap'); void el.offsetWidth; el.classList.add('is-tap'); slidePaused = true; setTimeout(() => { slidePaused = false; }, 1600); },
  gst: (el) => { const i = +el.dataset.i; S.gst.has(i) ? S.gst.delete(i) : S.gst.add(i); render(false); },
  'gst-all': () => { S.gst = S.gst.size === GSTINS.length ? new Set() : new Set(GSTINS.map((_, i) => i)); render(false); },
  'itr-up': () => { if (S.itrs.length >= ITR_MAX) return; const used = new Set(S.itrs.map((f) => f.y)); const y = [0, 1, 2].find((v) => !used.has(v)); S.itrs.push({ y, st: 1 }); render(false); },
  'itr-rm': (el) => { S.itrs.splice(+el.dataset.i, 1); render(false); },
  'pan-wrong': () => toast('Opens the Udyam portal to correct your PAN'),
  // After each GSTIN's OTP, the next selected GSTIN; after the last, ITR
  'gst-verified': (el) => busy(el, 900, () => { const n = picked().length; const name = curGst()[1];
    if (S.gi + 1 < n) { S.gi += 1; S.gstUser = null; S.gotp = ''; go('gst-user', { replace: false }); toast(`${name} GSTIN verified`); } else { S.gi = 0; go('itr'); toast(n > 1 ? `${n} GSTINs verified` : `${name} GSTIN verified`); } }),
  soon: () => toast('Coming in the next version'),
  terms: () => toast('Opens OPL’s terms and privacy policy'),
  video: () => toast('The 40-second how-to plays here'),
  bank: (el) => { S.bank = el.dataset.v; render(false); },
  'bank-go': () => go(S.bank === 'aa' ? 'accounts' : 'upload'),
  acc: (el) => { const i = +el.dataset.i; S.acc.has(i) ? S.acc.delete(i) : S.acc.add(i); render(false); },
  'to-upload': () => go('upload'),
  approve: (el) => busy(el, 1300, () => { go('address'); toast(`Statements fetched from ${S.acc.size} account${S.acc.size > 1 ? 's' : ''}`); }),
  'upl-up': () => { S.upl = 1; render(false); },
  'upl-rm': () => { S.upl = 0; render(false); },
  'upl-go': (el) => busy(el, 700, () => go('address')),
  addr: (el) => { S.addr = +el.dataset.i; render(false); },
  'edit-addr': () => { S.draft = [...S.addrs[S.addr].f]; go('address-edit'); },
  'save-addr': (el) => busy(el, 600, () => { const d = S.draft; const a = S.addrs[S.addr]; a.f = d; a.a = `${d[0]}, ${d[1]}, ${d[2]}, ${d[3]} ${d[4]}`; a.t = `${d[1].split(',').pop().trim()}, ${d[2]}`; S.draft = null; back(); toast('Address updated'); }),
};
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || !app.contains(el)) return;
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  if (el.tagName === 'A') e.preventDefault();
  const fn = ACT[el.dataset.act]; if (fn) fn(el, e);
});
app.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="button"]:not(button)')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Enter' && e.target.matches('input')) app.querySelector('.ob-cta:not([disabled])')?.click();
});
app.addEventListener('input', (e) => {
  const k = e.target.dataset.input; if (!k) return; const v = e.target.value;
  if (k === 'otp' || k === 'uotp' || k === 'gotp') { S[k] = digits(v).slice(0, 6); paintOtp(); return; }
  if (k === 'phone') { const d = digits(v).slice(0, 10); S.phone = d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d; if (e.target.value !== S.phone) e.target.value = S.phone; const b = app.querySelector('[data-send]'); if (b) b.disabled = !sendReady(); return; }
  if (k === 'udyam' || k === 'gstUser') { S[k] = v; return; }
  if (/^a\d$/.test(k)) { if (!S.draft) S.draft = [...S.addrs[S.addr].f]; S.draft[+k[1]] = v; }
});

/* ---------------- Presenter jumps ---------------- */
const PRESETS = {
  intro: () => ({ route: 'intro' }), 'intro-2': () => ({ route: 'intro', slide: 1 }), 'intro-3': () => ({ route: 'intro', slide: 2 }),
  mobile: () => ({ route: 'mobile' }), otp: () => ({ route: 'mobile', sent: true }), consent: () => ({ route: 'consent' }),
  udyam: () => ({ route: 'udyam' }), 'udyam-otp': () => ({ route: 'udyam-otp' }), business: () => ({ route: 'business' }),
  gstins: () => ({ route: 'gstins' }), 'gst-user': () => ({ route: 'gst-user' }), 'gst-otp': () => ({ route: 'gst-otp' }),
  itr: () => ({ route: 'itr' }), 'itr-done': () => ({ route: 'itr', itrs: [{ y: 0, st: 2 }] }),
  bank: () => ({ route: 'bank' }), accounts: () => ({ route: 'accounts' }), upload: () => ({ route: 'upload', bank: 'pdf' }),
  address: () => ({ route: 'address' }), 'address-edit': () => ({ route: 'address-edit' }), generating: () => ({ route: 'generating' }), reveal: () => ({ route: 'bmr', bmrReveal: true }), bmr: () => ({ route: 'bmr' }), 'bmr-reveal': () => ({ route: 'bmr', bmrReveal: true }),
};
function fromHash() {
  const id = location.hash.slice(1) || 'intro'; const p = PRESETS[id]; if (!p) return;
  S = fresh(); const o = p(); stack.length = 0;
  S.route = o.route; if (o.slide) S.slide = o.slide; if (o.itrs) S.itrs = o.itrs; if (o.bank) S.bank = o.bank; if (o.bmrReveal) S.bmrReveal = true; if (o.sent) { S.sent = true; S.agree = true; }
  // A believable back stack: everything before this screen in the flow.
  const i = FLOW.indexOf(S.route === 'upload' ? 'accounts' : S.route === 'address-edit' ? 'address' : S.route);
  if (S.route !== 'intro') { stack.push('intro', ...FLOW.slice(0, Math.max(0, i))); if (S.route === 'upload') stack.splice(stack.indexOf('accounts'), 1); if (S.route === 'address-edit') stack.push('address'); }
  prevRoute = null; prevP = progOf(S.route); render();
}
function currentJump() {
  if (S.route === 'intro') return ['intro', 'intro-2', 'intro-3'][S.slide];
  if (S.route === 'itr' && S.itrs.length) return 'itr-done';
  if (S.route === 'bmr' && S.bmrReveal) return 'reveal';
  if (S.route === 'mobile' && S.sent) return 'otp';
  return S.route;
}
function markJump(cur) { document.querySelectorAll('[data-jump]').forEach((a) => { if (a.dataset.jump === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); }); document.querySelector('.pres')?.sync?.(); }
window.addEventListener('hashchange', () => { if (location.hash.slice(1) !== currentJump()) fromHash(); });
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (!a || location.hash.slice(1) !== a.dataset.jump) return; e.preventDefault(); fromHash(); });
document.querySelector('[data-reset]')?.addEventListener('click', () => { location.hash = '#intro'; location.reload(); });

/* Presenter panel: same pattern as Finance Hub and Discovery Hub (sections open one at a time; Shift+P hides it). */
(function presPanel() {
  const pres = document.querySelector('.pres'); const stage = document.querySelector('.stage'); if (!pres || !stage) return;
  const KEY = 'opl-pres-hidden';
  const headEl = pres.querySelector('.pres__head'); const title = headEl.querySelector('.pres__title');
  const top = document.createElement('div'); top.className = 'pres__top'; title.replaceWith(top); top.append(title);
  const tools = document.createElement('div'); tools.className = 'pres__tools'; top.append(tools);
  const reset = pres.querySelector('[data-reset]');
  if (reset) { reset.className = 'iconbtn iconbtn--ghost iconbtn--sm'; reset.innerHTML = icon('refresh', 16); reset.setAttribute('aria-label', 'Reset prototype'); reset.title = 'Reset prototype'; tools.append(reset); }
  tools.insertAdjacentHTML('beforeend', `<button type="button" class="iconbtn iconbtn--ghost iconbtn--sm" data-sound></button>`);
  tools.querySelector('[data-sound]').addEventListener('click', () => setMuted(!muted)); setMuted(muted, true);
  document.addEventListener('keydown', (e) => { if ((e.key === 'm' || e.key === 'M') && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.target.closest?.('input, textarea, [contenteditable]')) setMuted(!muted); });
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

if (location.hash && PRESETS[location.hash.slice(1)]) fromHash(); else render();
