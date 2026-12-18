// Know your business · the Business tab (mobile), 17 Dec.
// OPL's Business Analytics module (opldesign.instantmseloans.in/Business-Analytics-Module.html, v0.18) is the brief for
// structure: a Business home that leads into the records (GST, ITR, Bank), and an ITR screen with Overview and Ratios.
// This is that structure in our design language: Finance Hub's sky, header, cards, tags, sheets, section footer nav and
// AI Mitra rows, Stack Sans Light titles, Manrope Regular/Medium, Solar Linear icons.
//
// Figures: OPL's sample disagreed with itself (revenue ₹6.98 vs ₹7.08 Cr; PAT ₹90.12 L in one place, ₹45.23 L in
// another; quick ratio above current ratio). Here they are one set of books for Ratan Fabrics Pvt. Ltd. (Surat, ITR-6),
// and they agree with the other hubs: Dashboard's ₹4.2 Crore sales (+12%), ₹6.1 Lakh average balance and "buyers may be
// paying you later"; Finance Hub's loans. Every ratio is worked out from the statements below, not typed in.
import * as ui from '../../js/ui.js';
import { icon } from '../../js/icons.js';
import { init } from '../../js/core.js';

init();
const app = document.getElementById('app');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STILL = /[?&]h=full/.test(location.search); // review shots: settled, no first-view motion
const asset = (p) => new URL(p, import.meta.url).href;
const FH = (p) => asset(`../loan-application/img/${p}`);
const DB = (p) => asset(`../dashboard/img/${p}`);

/* ---------------- Books (₹ Lakh) ---------------- */
// Statements as the return reports them. Everything else (profit lines, totals, ratios) is derived.
const BOOKS = {
  '2025-26': { filed: '28 Oct 2026', rev: 418.0, mat: 296.8, mfg: 41.8, emp: 24.6, adm: 13.3, dep: 9.8, int: 9.4, tax: 5.6,
    cash: 5.2, debtors: 65.3, stock: 63.1, oca: 8.0, fa: 96.4, cred: 36.2, ocl: 12.4, stb: 49.0, ltb: 12.4, nw: 128.0 },
  '2024-25': { filed: '30 Oct 2025', rev: 373.2, mat: 259.6, mfg: 35.2, emp: 22.4, adm: 17.6, dep: 8.6, int: 4.8, tax: 6.3,
    cash: 7.4, debtors: 49.1, stock: 50.1, oca: 6.5, fa: 88.1, cred: 33.1, ocl: 10.8, stb: 30.0, ltb: 15.3, nw: 112.0 },
  '2023-24': { filed: '29 Oct 2024', rev: 341.5, mat: 240.4, mfg: 32.8, emp: 21.0, adm: 17.2, dep: 7.9, int: 7.6, tax: 3.7,
    cash: 8.1, debtors: 43.0, stock: 44.9, oca: 5.8, fa: 76.2, cred: 29.9, ocl: 9.6, stb: 26.0, ltb: 18.5, nw: 94.0 },
};
const YEARS = Object.keys(BOOKS); // newest first
const prevOf = (fy) => YEARS[YEARS.indexOf(fy) + 1] || null;
const short = (fy) => `FY ${fy.slice(2)}`; // 2025-26 -> FY 25-26
const full = (fy) => `FY ${fy}`;
function book(fy) {
  const b = BOOKS[fy]; const cogs = b.mat + b.mfg; const gp = b.rev - cogs; const ebitda = gp - b.emp - b.adm; const ebit = ebitda - b.dep;
  const pbt = ebit - b.int; const pat = pbt - b.tax; const ca = b.cash + b.debtors + b.stock + b.oca; const cl = b.cred + b.ocl + b.stb; const debt = b.stb + b.ltb;
  return { ...b, cogs, gp, ebitda, ebit, pbt, pat, ca, cl, debt, ta: ca + b.fa,
    r: { gm: (gp / b.rev) * 100, om: (ebitda / b.rev) * 100, nm: (pat / b.rev) * 100, roe: (pat / b.nw) * 100, roa: (pat / (ca + b.fa)) * 100, roce: (ebit / (b.nw + debt)) * 100,
      inv: (b.stock / cogs) * 365, deb: (b.debtors / b.rev) * 365, cre: (b.cred / cogs) * 365, ccc: (b.stock / cogs) * 365 + (b.debtors / b.rev) * 365 - (b.cred / cogs) * 365,
      fat: (b.fa / b.rev) * 365, tat: ((ca + b.fa) / b.rev) * 365, eqd: (b.nw / b.rev) * 365,
      cr: ca / cl, qr: (ca - b.stock) / cl, cash: b.cash / cl, de: debt / b.nw, ic: ebit / b.int } };
}

/* Money, as the rest of the prototype writes it */
const lakh = (n, d = 1) => `₹${n.toFixed(d)} Lakh`;
const crore = (n) => `₹${(n / 100).toFixed(2)} Crore`;
const money = (n) => (n >= 100 ? crore(n) : lakh(n));
const moneyShort = (n) => (n >= 100 ? `₹${(n / 100).toFixed(2)} Cr` : `₹${n.toFixed(1)} L`);
const pct = (a, b) => ((a - b) / Math.abs(b)) * 100;

/* Ratios: what each one means in plain words, which way is better, and what a lender reads in it */
// OPL's ITR Ratios, in their groups and order (Shreya, 18 Dec: "closer to OPL's"): profit and returns, holding days,
// liquidity. Loans (debt to equity, interest cover) isn't in OPL's list; it stays because two lender checks read it.
const RGROUPS = [
  { id: 'profit', title: 'Profit and returns', unit: '%', ic: 'graph-up', keys: ['nm', 'gm', 'om', 'roe', 'roa', 'roce'] },
  { id: 'hold', title: 'Holding days', unit: 'days', ic: 'clock-circle', keys: ['inv', 'deb', 'cre', 'ccc', 'fat', 'tat', 'eqd'] },
  { id: 'liq', title: 'Liquidity', unit: 'times', ic: 'wallet-money', keys: ['cr', 'qr', 'cash'] },
  { id: 'loan', title: 'Loans', unit: 'times', ic: 'hand-money', keys: ['de', 'ic'] },
];
const RATIO = {
  gm: { name: 'Gross margin', sub: 'Left from sales after materials and making costs', good: 'up', lender: 'Shows how well your prices cover what goods cost you to make.' },
  om: { name: 'Operating margin', sub: 'Profit from running the business, before interest, depreciation and tax', good: 'up', lender: 'Lenders use it to judge whether the business itself earns well, whatever its loans.' },
  nm: { name: 'Net margin', sub: 'What you keep from every ₹100 of sales', good: 'up', lender: 'The bottom line. A falling net margin with rising sales means costs are growing faster than sales.', ask: 'Why did my profit fall?' },
  roe: { name: 'Return on equity', sub: 'Profit for every ₹100 the owners have put in', good: 'up', lender: 'Shows whether the owners’ money is working hard.' },
  roa: { name: 'Return on assets', sub: 'Profit for every ₹100 of what the business owns', good: 'up', lender: 'Shows how well machines, stock and money owed to you turn into profit.' },
  roce: { name: 'Return on capital', sub: 'Profit before interest and tax, for every ₹100 of owners’ money and loans', good: 'up', lender: 'If this is above your loan interest rate, borrowing more can pay for itself.' },
  inv: { name: 'Stock days', sub: 'How long stock sits before it’s sold', good: 'down', lender: 'More days means more cash locked in stock.' },
  deb: { name: 'Collection days', sub: 'How long buyers take to pay you', good: 'down', lender: 'When this grows, cash gets tight even when sales are up.', ask: 'How can I get buyers to pay faster?' , bench: { at: 60, max: 120, note: 'Lenders like under 60 days' } },
  cre: { name: 'Payment days', sub: 'How long you take to pay suppliers', good: null, lender: 'A little longer helps your cash. Much longer can strain suppliers, and lenders notice.' },
  ccc: { name: 'Cash cycle', sub: 'Days your cash is tied up, from paying suppliers to getting paid', good: 'down', lender: 'The shorter, the less working capital you need to borrow.', ask: 'How can I shorten my cash cycle?' },
  fat: { name: 'Machines and buildings', sub: 'Days of sales tied up in machines and buildings', good: 'down', lender: 'Fewer days means your machines earn more sales for what they cost.' },
  tat: { name: 'Everything you own', sub: 'Days of sales tied up in all you own: stock, money owed to you, cash and machines', good: 'down', lender: 'Fewer days means the business needs less money to run.' },
  eqd: { name: 'Owners’ money', sub: 'Days of sales the owners’ money covers', good: null, lender: 'Read with your loans: more owners’ money and fewer loans is safer for a lender.' },
  cr: { name: 'Current ratio', sub: 'What you can turn into cash within a year, for every ₹1 due', good: 'up', lender: 'Lenders check it before a working capital loan.' , bench: { at: 1.33, max: 2.5, note: 'Lenders look for 1.33 or more' } },
  qr: { name: 'Quick ratio', sub: 'The same, without counting stock', good: 'up', lender: 'A stricter check: can you pay what’s due without selling stock?' },
  cash: { name: 'Cash ratio', sub: 'Cash in hand and bank, for every ₹1 due within a year', good: 'up', lender: 'Small for most manufacturers. Lenders read it with your bank statements.' },
  de: { name: 'Debt to equity', sub: 'Loans for every ₹1 the owners have put in', good: 'down', lender: 'Yours leaves room to borrow more.' , bench: { at: 1, max: 2, note: 'Under 1 is comfortable' } },
  ic: { name: 'Interest cover', sub: 'How many times your profit before interest and tax covers the interest', good: 'up', lender: 'It fell this year because your loans, and so your interest, grew.', ask: 'Why did my interest cover fall?' , bench: { at: 2, max: 8, note: 'Lenders want at least 2 times' } },
};
const unitOf = (k) => RGROUPS.find((g) => g.keys.includes(k)).unit;
const fmtR = (k, v) => { const u = unitOf(k); return u === '%' ? `${v.toFixed(1)}%` : u === 'days' ? `${Math.round(v)} days` : `${v.toFixed(v < 1 ? 2 : 1)} times`; };
const fmtDelta = (k, d) => { const u = unitOf(k); const a = Math.abs(d); return u === '%' ? `${a.toFixed(1)} points` : u === 'days' ? `${Math.round(a)} ${Math.round(a) === 1 ? 'day' : 'days'}` : `${a.toFixed(2)} times`; };
const sameR = (k, d) => (unitOf(k) === 'days' ? Math.round(Math.abs(d)) === 0 : unitOf(k) === '%' ? Math.abs(d) < 0.05 : Math.abs(d) < 0.005);

/* ---------------- State and routing ---------------- */
const fresh = () => ({ route: 'home', tab: 'overview', fy: YEARS[0], sheet: null, ratio: 'deb', ui: 'default', has: true, add: null, reading: -1, open: new Set(), back: false, toast: null, pick: { gst: 11, bank: 5, itr: null } });
let S = fresh();
let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const PRESETS = {
  business: () => ({}),
  'biz-loading': () => ({ ui: 'loading' }),
  itr: () => ({ route: 'itr' }),
  'itr-statements': () => ({ route: 'itr', open: new Set(['pnl']), scrollTo: 'itr-stm' }),
  'itr-ratios': () => ({ route: 'itr', tab: 'ratios' }),
  'itr-ratio': () => ({ route: 'itr', tab: 'ratios', sheet: 'ratio', ratio: 'deb' }),
  'itr-year': () => ({ route: 'itr', sheet: 'year' }),
  'itr-first': () => ({ route: 'itr', fy: YEARS[YEARS.length - 1] }),
  'itr-none': () => ({ route: 'itr', has: false }),
  'itr-add': () => ({ route: 'itr', has: false, sheet: 'add' }),
  'itr-reading': () => ({ route: 'itr', has: false, sheet: 'add', add: 'portal', reading: 0 }),
  'itr-loading': () => ({ route: 'itr', ui: 'loading' }),
  'itr-error': () => ({ route: 'itr', ui: 'error' }),
  'itr-offline': () => ({ route: 'itr', ui: 'offline' }),
};
const currentJump = () => {
  if (S.route === 'home') return S.ui === 'loading' ? 'biz-loading' : 'business';
  if (!S.has) return S.sheet === 'add' ? (S.add ? 'itr-reading' : 'itr-add') : 'itr-none';
  if (S.ui !== 'default') return `itr-${S.ui}`;
  if (S.sheet === 'year') return 'itr-year';
  if (S.sheet === 'ratio') return 'itr-ratio';
  if (S.tab === 'ratios') return 'itr-ratios';
  if (S.fy === YEARS[YEARS.length - 1]) return 'itr-first';
  return S.open.size ? 'itr-statements' : 'itr';
};

/* ---------------- Atoms (Finance Hub's shell) ---------------- */
const status = () => '<div class="status" aria-hidden="true"><span>9:41</span><span class="status__icons"><i></i><i></i><i></i></span></div>';
const T0 = performance.now();
const drift = (period, p0) => `animation-delay:-${((p0 * period + (performance.now() - T0) / 1000) % period).toFixed(2)}s`;
const sky = () => `<div class="skytop" aria-hidden="true"><i class="cloud cloud--r" style="${drift(106, 702 / 850)}"></i><i class="cloud cloud--l" style="${drift(85, 182 / 682)}"></i></div>`;
const hbtn = (name, label, act = 'soon') => `<button type="button" class="hbtn" data-act="${act}" aria-label="${label}">${icon(name, 18)}</button>`;
const help = () => hbtn('headphones-round', 'Talk to an expert', 'help');
const btn = (label, act, o = {}) => ui.button({ label, size: o.size || 'md', variant: o.variant || 'primary', iconLeft: o.iconLeft, iconRight: o.iconRight, block: o.block, className: o.className, attrs: { 'data-act': act, ...(o.attrs || {}) } });
const mitra = () => ui.aiMitra().replace('class="ai-mitra"', 'class="ai-mitra" data-act="mitra"');
const ask = (q) => `<button type="button" class="lov-ask" data-act="mitra" data-ask="${q}" aria-label="Ask AI Mitra: ${q}"><img class="lov-ask__mark" src="${asset('../../assets/img/ai-mitra.svg')}" width="18" height="18" alt=""><span class="grow">${q}</span>${icon('arrow-right', 16)}</button>`;
const sk = (w, h = 12, c = '') => `<span class="sk ${c}" style="width:${w};height:${h}px"></span>`;
const tag = (label, tone = '', ic = '') => `<span class="tag ${tone ? `tag--${tone}` : ''} biz-tag">${ic ? icon(ic, 12) : ''}${label}</span>`;
// A change, coloured by whether it's good for the business (not by its direction): sales up is good, collection days up isn't.
const delta = (d, good, text, vs = '') => {
  const up = d > 0; const tone = good == null || text == null ? '' : (up === (good === 'up')) ? 'success' : 'warning';
  const word = tone === 'success' ? 'better' : tone === 'warning' ? 'worse' : '';
  return `<span class="tag ${tone ? `tag--${tone}` : ''} biz-tag" ${word ? `aria-label="${up ? 'Up' : 'Down'} ${text}${vs ? ` ${vs}` : ''}, ${word}"` : ''}>${icon(up ? 'arrow-up' : 'arrow-up', 12).replace('class="icon"', `class="icon ${up ? '' : 'is-down'}"`)}${text}${vs ? ` ${vs}` : ''}</span>`;
};
const NAVS = {
  main: { label: 'Main', items: [['home', 'Home', 'home-angle'], ['business', 'Business', 'shop'], ['finance', 'Finance', 'banknote-2'], ['grow', 'Grow', 'course-up']] },
  // Inside Business, the footer becomes the section's own nav (as Loans does in Finance Hub; OPL's module: Analytics / GST / ITR / Bank)
  // Labels and icons from Sanchari's section nav (playground 7, 1163:46524): Analytics is the Business home's overview
  biz: { label: 'Your business records', items: [['analytics', 'Analytics', 'chart-square'], ['gst', 'GST', 'bill-list'], ['itr', 'ITRs', 'clipboard-check'], ['bank', 'Bank', 'card']] },
};
const navbar = (kind, cur) => { const n = NAVS[kind]; const at = n.items.findIndex(([r]) => r === cur);
  return `<div class="fnav-fade" aria-hidden="true"></div><nav class="fnav glass-nav" data-nav="${kind}" data-at="${at}" style="--at:${at}" aria-label="${n.label}"><span class="fnav__blob" aria-hidden="true"></span><div class="fnav__items">${n.items.map(([r, l, i]) => `<button type="button" data-act="nav" data-to="${r}"${r === cur ? ' aria-current="page"' : ''}>${icon(r === cur ? `${i}-bold` : i, 20)}<span>${l}</span></button>`).join('')}</div></nav>`; };
const offline = () => (S.ui === 'offline' ? `<div class="section biz-offline">${ui.banner({ tone: 'warning', title: 'You’re offline', body: 'Showing your return as it was at 9:41 am. We’ll refresh when you’re back online.' })}</div>` : '');
const errorBlock = (what, act) => `<div class="state"><span class="state__icon state__icon--err">${icon('danger-circle', 28)}</span><h2>Couldn’t load ${what}</h2><p>Check your connection and try again. Your records are safe.</p>${btn('Try again', act, { variant: 'secondary' })}</div>`;
const bmrMini = () => `<span class="bmr biz-bmr__badge" aria-hidden="true"><span class="bmr__badge"><span class="bmr__crop bmr__crop--col"><img src="${FH('bmr/hex.webp')}" alt=""></span><img class="bmr__n" src="${FH('bmr/2.svg')}" alt=""><span class="bmr__w">BMR</span></span></span>`;

/* ---------------- Business home ---------------- */
// Sanchari's Analytics frame (playground 7, "After feedback" 1163:46425) is the pattern: one card per record with its
// period, two figures, a small chart, one plain-words read in blue, and a "needs a look" strip when something does.
// Monthly figures agree with Dashboard: ₹4.2 Crore sales in 12 months, March dip, ₹42 Lakh in and ₹39 Lakh out in November.
const NOW = book(YEARS[0]); const PREV = book(YEARS[1]);
const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']; // Dec 2025 to Nov 2026
const GST = { sales: [32.1, 33.4, 30.2, 27.6, 34.0, 35.2, 36.8, 35.1, 37.4, 38.9, 40.7, 38.6], buys: [23.4, 24.6, 22.8, 21.9, 24.1, 25.3, 26.9, 25.0, 27.1, 28.4, 29.6, 27.8] };
const BANK = { months: MONTHS.slice(6), inn: [36.2, 38.4, 37.1, 39.8, 43.5, 42.0], out: [34.9, 37.0, 36.3, 37.9, 41.6, 39.0] };
const sum = (a) => a.reduce((x, y) => x + y, 0);
const GLANCE = { sales: sum(GST.sales), salesUp: 12 };
// Two series as smooth lines over soft gradient washes, edge to edge, after Sanchari's Analytics card (playground 7,
// 1163:46855): the picked point gets a ringed dot, a thin rule to the baseline and, where the card's figures don't already
// say it, a white tooltip with its value. Tap or drag across to pick another point.
const CHARTS = {}; // id -> { labels, a, b, names, tip, figs(i) } so a pick can redraw just the chart and its figures
function smooth(pts) { // monotone cubic (Fritsch-Carlson): passes through every point and never bulges past it, so no false wiggles
  const n = pts.length; if (n < 2) return `M${pts[0][0]},${pts[0][1]}`;
  const dx = []; const m = []; for (let i = 0; i < n - 1; i++) { dx.push(pts[i + 1][0] - pts[i][0]); m.push((pts[i + 1][1] - pts[i][1]) / dx[i]); }
  const t = [m[0]]; for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i])); t.push(m[n - 2]);
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) { const h = dx[i] / 3; d += ` C${(pts[i][0] + h).toFixed(1)},${(pts[i][1] + t[i] * h).toFixed(1)} ${(pts[i + 1][0] - h).toFixed(1)},${(pts[i + 1][1] - t[i + 1] * h).toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`; }
  return d;
}
function areaChart(id, labels, a, b, pick, names, o = {}) {
  CHARTS[id] = { labels, a, b, names, tip: !!o.tip, inset: o.inset || 0, figs: o.figs || null };
  const W = 350; const H = o.tip ? 184 : 140; const top = o.tip ? 72 : 20; const bot = 32; const ins = o.inset || 0;
  const hi = Math.max(...a, ...b) * 1.06; const lo = Math.min(...a, ...b) - (hi - Math.min(...a, ...b)) * 0.35; // lines needn't start at ₹0; this shows the real shape
  const x = (i) => ins + (i * (W - 2 * ins)) / (labels.length - 1); const y = (v) => top + (1 - (v - lo) / (hi - lo)) * (H - top - bot);
  const P = (s2) => s2.map((v, i) => [x(i), y(v)]);
  const run = (s2) => (ins ? `M0,${y(s2[0]).toFixed(1)} L` : 'M') + smooth(P(s2)).slice(1) + (ins ? ` L${W},${y(s2[s2.length - 1]).toFixed(1)}` : ''); // flat lead-in and lead-out to the card's edges
  const area = (s2) => `${run(s2)} L${ins ? W : x(s2.length - 1)},${H - bot} L${ins ? 0 : x(0)},${H - bot} Z`;
  const px = x(pick); const py = y(a[pick]);
  const every = labels.length > 6 ? 3 : 1;
  const ticks = labels.map((m, i) => (i % every !== (labels.length > 6 ? 2 : 0) && i !== pick ? '' : `<text class="${i === pick ? 'is-on' : ''}" x="${x(i)}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'}">${m}</text>`)).join('');
  const tipX = Math.min(Math.max((px / W) * 100, 26), 74); // the tooltip stays inside the card
  return `<div class="biz-ac ${o.tip ? 'has-tip' : ''}" data-chart="${id}" data-n="${labels.length}" style="--ins:${((ins / W) * 100).toFixed(2)}%"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${names[0]} and ${names[1]}: ${labels.map((l, i) => `${l} ${lakh(a[i])} and ${lakh(b[i])}`).join('; ')}">
      <defs><linearGradient id="${id}-wa" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="biz-ac__s biz-ac__s--a0"/><stop offset="1" class="biz-ac__s biz-ac__s--a1"/></linearGradient><linearGradient id="${id}-wb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="biz-ac__s biz-ac__s--b0"/><stop offset="1" class="biz-ac__s biz-ac__s--b1"/></linearGradient></defs>
      <path d="${area(a)}" fill="url(#${id}-wa)"/><path d="${area(b)}" fill="url(#${id}-wb)"/>
      <line class="biz-ac__base" x1="0" x2="${W}" y1="${H - bot}" y2="${H - bot}"/>
      <path class="biz-ac__line biz-ac__line--b" d="${run(b)}"/><path class="biz-ac__line biz-ac__line--a" d="${run(a)}"/>
      <line class="biz-ac__rule" x1="${px}" x2="${px}" y1="${py}" y2="${H - bot}"/>
      <circle class="biz-ac__ring" cx="${px}" cy="${py}" r="7"/><circle class="biz-ac__dot" cx="${px}" cy="${py}" r="4.5"/>
      <g class="biz-ac__x">${ticks}</g></svg>
      ${o.tip ? `<span class="biz-ac__tip" style="--x:${tipX.toFixed(2)}%;--y:${(((py - 16) / H) * 100).toFixed(2)}%"><b>${lakh(a[pick])}</b><small>${names[0]}, ${labels[pick]}</small></span>` : ''}</div>`;
}
const gstFigs = (L, i = S.pick.gst) => `<div class="biz-figs" data-figs="gst">${legend('a', `Sales in ${MONTHS[i]}`, L ? sk('96px', 24) : lakh(GST.sales[i]))}${legend('b', `Purchases in ${MONTHS[i]}`, L ? sk('96px', 24) : lakh(GST.buys[i]))}</div>`;
// Money left over each month (in minus out): one bar a month, so the gap the area lines hid is the thing you see
function netBars(months, inn, out) {
  const net = inn.map((v, i) => v - out[i]); const hi = Math.max(...net);
  return `<ul class="biz-nb" aria-label="Money left over each month">${net.map((v, i) => `<li><b>${v >= 0 ? '+' : '−'}₹${Math.abs(v).toFixed(1)} L</b><span class="biz-nb__t"><i style="--h:${((Math.abs(v) / hi) * 100).toFixed(0)}%"></i></span><span>${months[i]}</span></li>`).join('')}</ul>`;
}
const legend = (tone, label, fig) => `<div class="biz-fig"><span class="biz-fig__l">${tone ? `<i class="biz-dot biz-dot--${tone}"></i>` : ''}${label}</span><b>${fig}</b></div>`;
const look = (ic, text, act, label = 'Review') => `<div class="biz-look">${icon(ic, 16)}<span class="grow">${text}</span><button type="button" class="biz-look__btn" data-act="${act}">${label}</button></div>`;
const recHead = (title, sub, act) => `<div class="biz-rec__head"><span class="grow"><h3 class="biz-rec__t">${title}</h3><span class="biz-rec__p">${sub}</span></span><button type="button" class="biz-go" data-act="${act}" aria-label="Open ${title}">${icon('alt-arrow-right', 16)}</button></div>`;
const RECS = {
  gst: (L) => `<article class="ccard biz-rec" style="--i:0">${recHead('GST returns', 'Every month · filed on time', 'open-gst')}
      ${gstFigs(L)}
      ${L ? sk('100%', 116) : `${areaChart('gst', MONTHS, GST.sales, GST.buys, S.pick.gst, ['Sales', 'Purchases'], { figs: (i) => gstFigs(false, i), inset: 12 })}<p class="biz-hint">Tap a month to see its figures</p>`}
      <p class="biz-say">Your sales dip every March. Your top 5 buyers bring in 54% of your sales.</p></article>`,
  bank: (L) => `<article class="ccard biz-rec biz-rec--look" style="--i:1">${recHead('Bank statements', '2 accounts · synced 2 days ago', 'open-bank')}
      <div class="biz-fig biz-fig--one"><span class="biz-fig__l">Left over in the last 6 months</span><b>${L ? sk('120px', 24) : lakh(sum(BANK.inn) - sum(BANK.out))}</b></div>
      ${L ? sk('100%', 96) : netBars(BANK.months, BANK.inn, BANK.out)}
      <p class="biz-say">More came in than went out every month. Your biggest payment in November was ₹18 Lakh, to Shah Yarns.</p>
      ${L ? '' : look('wallet-2', '2 cheques from buyers bounced in November', 'look-cheques', 'See cheques')}</article>`,
  itr: (L) => { const k = (NOW.pat / NOW.rev) * 100;
    return `<article class="ccard biz-rec" style="--i:2">${recHead('Income tax returns', `${full(YEARS[0])} · filed on ${NOW.filed}`, 'open-itr')}
      <div class="biz-figs">${legend('', 'Sales', L ? sk('96px', 24) : crore(NOW.rev))}${legend('', 'Net profit', L ? sk('96px', 24) : lakh(NOW.pat))}</div>
      <p class="biz-say">You kept ₹${k.toFixed(0)} of every ₹100 of sales, down from ₹${((PREV.pat / PREV.rev) * 100).toFixed(0)} the year before.</p></article>`; },
  match: (L) => { const g = GST.sales[11]; const b = BANK.inn[5]; const d = b - g;
    return `<article class="ccard biz-rec biz-rec--look" style="--i:3">${recHead('Do sales and bank match?', 'November 2026', 'open-match')}
      <div class="biz-figs">${legend('', 'GST sales', L ? sk('96px', 24) : lakh(g))}${legend('', 'Money into the bank', L ? sk('96px', 24) : lakh(b))}</div>
      <p class="biz-say">Lenders compare these two. A gap is fine when you can explain it, like an advance from a buyer.</p>
      ${L ? '' : look('notification-lines-remove', `${lakh(d)} more in the bank than in GST sales`, 'look-gap', 'Add a reason')}</article>`; },
};
function homeScreen() {
  const L = S.ui === 'loading';
  const main = S.ui === 'error' ? errorBlock('your business records', 'retry') : `
      <div class="sub-hero biz-hero">
        <p class="sub-hero__lbl">Sales in the last 12 months</p>
        <p class="sub-hero__fig" ${L ? '' : `data-count="${GLANCE.sales}"`}>${L ? sk('200px', 36) : crore(GLANCE.sales).replace('.20', '.2')}</p>
        <div class="biz-hero__sub">${L ? sk('160px', 24, 'sk--c') : delta(1, 'up', `${GLANCE.salesUp}%`, 'on last year')}</div>
      </div>
      <div class="section biz-top">
        <button type="button" class="biz-bmr" data-act="bmr" aria-label="Bharat MSME Rank 2, Excellent. See BMR insights">${bmrMini()}<span class="grow"><b>Bharat MSME Rank 2</b><small>Read from the records below, every month</small></span>${tag('Excellent', 'success')}${icon('alt-arrow-right', 16)}</button>
        ${L ? '' : ask('How is my business doing?')}
      </div>
      <div class="section biz-recs">
        <h2 class="section__title">Your records</h2>
        ${['gst', 'bank', 'itr', 'match'].map((k) => RECS[k](L)).join('')}
        <p class="biz-src">${icon('shield-check', 16)}<span>Only you and the lenders you apply to can see these. We read them; we never file or change them.</span></p>
      </div>`;
  return `<section class="screen biz biz-home ${S.back ? 'is-back' : ''} ${S.entered || STILL ? '' : 'is-entering'}">
    ${sky()}${status()}
    <header class="hdr on-sky"><div class="grow" style="min-width:0"><h1 class="hdr__title">Know your business</h1></div>${hbtn('bell', 'Notifications')}${help()}<button type="button" class="hdr__avatar" data-act="soon" aria-label="Your profile"><img src="${FH('home/avatar.jpg')}" alt=""></button></header>
    <div class="body on-sky">${main}<div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${navbar('main', 'business')}
  </section>`;
}

/* ---------------- ITR ---------------- */
const chev = icon('alt-arrow-down', 16);
function hero(B, P, loading) {
  const d = P ? pct(B.rev, P.rev) : null;
  return `<div class="sub-hero biz-hero biz-hero--itr">
      <p class="sub-hero__lbl">Sales for the year</p>
      <p class="sub-hero__fig" ${loading ? '' : `data-count="${B.rev}"`}>${loading ? sk('200px', 36) : crore(B.rev)}</p>
      <div class="biz-hero__sub">${loading ? sk('150px', 24, 'sk--c') : P ? delta(d, 'up', `${Math.abs(d).toFixed(0)}%`, `on ${short(prevOf(S.fy))}`) : '<span class="tag biz-tag">First return on OPL</span>'}</div>
      <button type="button" class="chip biz-year" data-static data-act="year" aria-haspopup="dialog" aria-label="Financial year ${S.fy}. Change">${icon('calendar', 16)}<span>${full(S.fy)}</span>${chev}</button>
      <p class="meta biz-filed">${loading ? sk('180px', 12) : `Filed on ${B.filed} · PAN ••••••689H`}</p>
    </div>`;
}
const seg = () => `<div class="biz-seg" role="tablist" aria-label="ITR views">${[['overview', 'Overview'], ['ratios', 'Ratios']].map(([id, l]) => `<button type="button" role="tab" id="tab-${id}" aria-controls="panel-${id}" aria-selected="${S.tab === id}" tabindex="${S.tab === id ? 0 : -1}" data-act="tab" data-id="${id}">${l}</button>`).join('')}<span class="biz-seg__pill" aria-hidden="true" style="--at:${S.tab === 'ratios' ? 1 : 0}"></span></div>`;

// Full statements, read top to bottom in plain words (Shreya, 17 Dec: "this is so hard to understand"; the CA's table
// had bare ₹ Lakh numbers, minus signs, two year columns and terms like Gross profit). Every line carries its ₹ and unit;
// each subtotal says what it means, with the CA's term small under it; one year, the one on screen.
// Kinds: start (what came in), less (a cost), sub (what's left), end (what you kept).
const PNL = [['start', 'You sold', 'rev', 'Revenue from sales'],
  ['less', 'Materials', 'mat'], ['less', 'Production (power, job work)', 'mfg'],
  ['sub', 'Left after making your goods', 'gp', 'Gross profit'],
  ['less', 'Staff salaries and wages', 'emp'], ['less', 'Rent, admin and selling', 'adm'],
  ['sub', 'Earned from running the business', 'ebitda', 'Operating profit (EBITDA)'],
  ['less', 'Wear on machines and buildings', 'dep', 'Depreciation'], ['less', 'Interest on loans', 'int'],
  ['sub', 'Profit before tax', 'pbt'],
  ['less', 'Income tax', 'tax'],
  ['end', 'You kept', 'pat', 'Net profit']];
const BS = [['head', 'What your business owns'], ['row', 'Cash in bank', 'cash'], ['row', 'Money buyers owe you', 'debtors'], ['row', 'Stock', 'stock'], ['row', 'Other short-term assets', 'oca'], ['row', 'Machines and buildings', 'fa'], ['sub', 'Everything it owns', 'ta', 'Total assets'],
  ['head', 'What it owes'], ['row', 'Money you owe suppliers', 'cred'], ['row', 'Short-term loans (cash credit)', 'stb'], ['row', 'Long-term loans', 'ltb'], ['row', 'Other dues', 'ocl'],
  ['end', 'Your share of the business', 'nw', 'Net worth']];
const stmList = (rows, B) => `<ul class="biz-stl">${rows.map(([kind, l, k, tech]) => (kind === 'head'
  ? `<li class="biz-stl__head">${l}</li>`
  : `<li class="biz-stl__${kind}"><span class="grow"><span class="biz-stl__l">${kind === 'less' ? '<span class="biz-stl__op" aria-hidden="true">−</span>' : ''}${l}</span>${tech ? `<small>${tech}</small>` : ''}</span><b>${kind === 'less' ? '<span class="sr-only">minus </span>' : ''}${money(B[k])}</b></li>`)).join('')}</ul>`;
const accItem = (id, title, sub, body) => `<details class="acc biz-acc" data-acc="${id}" ${S.open.has(id) ? 'open' : ''}><summary data-act="acc" data-id="${id}"><span class="grow"><b>${title}</b><small>${sub}</small></span>${icon('alt-arrow-down', 20)}</summary><div class="acc__body">${body}</div></details>`;

// Profit over the years on file, as Sanchari's line card: this year's two figures with legend dots, both lines with
// washes, and a tooltip on the tapped year (Shreya, 17 Dec: "switch to line graphs and keep it simple"). Cash in bank,
// a balance on one day rather than a year's flow, is one plain line under the chart.
function profitCard(B, P) {
  const ys = [...YEARS].reverse(); const books = ys.map(book); const i = S.pick.itr ?? ys.indexOf(S.fy);
  return `<div class="ccard biz-rec biz-profit">
      <div class="biz-rec__head biz-profit__head"><h3 class="biz-rec__t">Profit</h3><span class="biz-profit__fy">${full(S.fy)}</span></div>
      <div class="biz-figs">${legend('a', 'Operating profit', lakh(B.ebitda))}${legend('b', 'Net profit', lakh(B.pat))}</div>
      ${areaChart('itr', ys.map(short), books.map((x) => x.ebitda), books.map((x) => x.pat), i, ['Operating profit', 'Net profit'], { tip: true, inset: 12 })}
      ${S.fy === YEARS[0] ? `<p class="biz-say">Sales grew 12%, but you kept less of them. Materials and interest grew faster than sales.</p>${ask('Why did my profit fall?')}` : ''}
    </div>`;
}
// Year on year, from OPL's ITR screen (removed in the older-user pass without asking; restored 17 Dec). Change bars
// (Shreya, 18 Dec, picked B of three): one bar per figure on a shared % scale from a centre line, right and green when it
// grew, left and amber when it fell, so the biggest move reads first (cash, -30%). The % sits in its own column.
const YOY = [['rev', 'graph-up', 'Net sales'], ['ebitda', 'chart-2', 'Operating profit (EBITDA)'], ['pat', 'money-bag-rupee', 'Net profit'], ['cash', 'wallet-money', 'Cash and bank']];
function yoy(B, P) {
  const ds = YOY.map(([k]) => pct(B[k], P[k])); const max = Math.max(...ds.map(Math.abs), 1);
  return `<div class="ccard biz-yoy">
    <ul>${YOY.map(([k, ic, l], i) => { const d = ds[i]; const up = d >= 0; const w = ((Math.abs(d) / max) * 50).toFixed(1);
      return `<li aria-label="${l}: ${money(B[k])}, ${up ? 'up' : 'down'} ${Math.abs(d).toFixed(0)}% from ${money(P[k])}">
        <span class="biz-yoy__i" aria-hidden="true">${icon(ic, 20)}</span>
        <span class="grow biz-yoy__body" aria-hidden="true"><span class="biz-yoy__l">${l}</span>
          <span class="biz-yoy__line"><b>${money(B[k])}</b><span class="biz-yoy__bar"><i class="${up ? 'is-up' : 'is-down'}" style="--w:${w}%"></i></span><span class="biz-yoy__d ${up ? 'is-up' : 'is-down'}">${up ? '+' : '−'}${Math.abs(d).toFixed(0)}%</span></span></span></li>`; }).join('')}</ul>
    <div class="biz-yoy__axis" aria-hidden="true"><span>← Fell</span><span>Grew →</span></div></div>`;
}
function overview(B, P, loading) {
  if (loading) return `<div class="section"><div class="ccard biz-sum">${sk('100%', 56)}${sk('80%', 14)}${sk('60%', 14)}</div></div><div class="section"><div class="ccard">${sk('100%', 132)}</div></div>`;
  return `<div class="section">
      ${profitCard(B, P)}
    </div>
    ${P ? `<div class="section">
      <div class="biz-h"><h2 class="section__title">Year on year</h2><span class="meta">${short(prevOf(S.fy))} to ${short(S.fy)}</span></div>
      ${yoy(B, P)}
    </div>` : ''}
    ${P ? '' : `<div class="section"><div class="biz-note">${icon('info-circle', 20)}<p>This is the oldest return on OPL, so there’s no earlier year to compare with.</p></div></div>`}
    <div class="section" id="itr-stm">
      <div class="biz-h"><h2 class="section__title">Full statements</h2><span class="meta">For you or your CA</span></div>
      ${accItem('pnl', 'Profit and loss', `From sales to what you kept, ${full(S.fy)}`, stmList(PNL, B))}
      ${accItem('bs', 'Balance sheet', `What it owns and owes on 31 Mar ${S.fy.slice(0, 2)}${S.fy.slice(5)}`, stmList(BS, B))}
    </div>`;
}
// One ratio, as OPL draws it: the name, this year's value and last year's, and a bar for each year on the group's scale
const ratioRow = (k, B, P, max) => { const R = RATIO[k]; const v = B.r[k]; const w = (n) => `${((Math.max(n, 0) / max) * 100).toFixed(1)}%`;
  return `<li><button type="button" class="biz-rr" data-act="ratio" data-id="${k}" aria-label="${R.name}, ${fmtR(k, v)}${P ? `, was ${fmtR(k, P.r[k])}` : ''}. What it means">
    <span class="biz-rr__top"><span class="grow biz-rr__n">${R.name}</span><b>${fmtR(k, v)}</b>${P ? `<small>${fmtR(k, P.r[k])}</small>` : ''}</span>
    <span class="biz-rr__bars" aria-hidden="true">${P ? `<i class="is-was" style="--w:${w(P.r[k])}"></i>` : ''}<i style="--w:${w(v)}"></i></span></button></li>`; };
const ratioGroup = (g, B, P) => { const max = Math.max(...g.keys.flatMap((k) => [B.r[k], P ? P.r[k] : 0])) || 1;
  return `<div class="section biz-rgroup"><div class="biz-h"><h2 class="section__title biz-rgroup__t"><span class="biz-rgroup__i" aria-hidden="true">${icon(g.ic, 20)}</span>${g.title}</h2><span class="meta">${g.unit}</span></div>
    <ul class="ccard biz-rlist">${g.keys.map((k) => ratioRow(k, B, P, max)).join('')}</ul></div>`; };
const inRange = (k, v) => { const R = RATIO[k]; return R.good === 'up' ? v >= R.bench.at : v <= R.bench.at; };
// Ratios, read the way people read a credit score (Credit Karma's "Things you're doing well", Cleo's "Helping / Hurting",
// Lloyds' "your next best action"): never the metric first. Each check is one sentence about the owner's own money, in
// rupees and days, the ratio's name small above it, and a "Doing well" or "To watch" tag. Since 18 Dec they sit under
// OPL's full ratio list, as "What a lender checks".
const rs = (n) => `₹${n.toFixed(2)}`;
const paise = (n) => `${Math.round(n * 100)} paise`;
// Where you sit against the lender's mark, small enough for a row: the good side tinted, the mark, your dot, the mark's note
// under it (the check's longer note lives in its sheet, with the bigger chart and last year)
function zone(k, v) {
  const b = RATIO[k].bench; const at = b.at / b.max; const pos = (n) => `${(Math.min(Math.max(n / b.max, 0), 1) * 100).toFixed(1)}%`; const goodUp = RATIO[k].good === 'up';
  return `<span class="biz-zone"><span class="biz-zone__track"><i class="biz-zone__good" style="${goodUp ? `left:${pos(b.at)};right:0` : `left:0;right:calc(100% - ${pos(b.at)})`}"></i><i class="biz-zone__mark" style="left:${pos(b.at)}"></i><i class="biz-zone__dot" style="left:${pos(v)}"></i></span>
    <span class="biz-zone__l"><span style="left:${pos(b.at)};translate:${at < 0.35 ? '-8px' : at > 0.65 ? 'calc(-100% + 8px)' : '-50%'} 0">${b.note}</span></span></span>`;
}
const CHECKS = [
  { k: 'cr', ic: 'bill', label: 'Money to pay this year’s bills', say: (v) => `You have ${rs(v)} for every ₹1 you owe this year` },
  { k: 'de', ic: 'hand-money', label: 'Your loans', say: (v) => (v < 1 ? `For every ₹1 you’ve put in, you’ve borrowed ${paise(v)}` : `You’ve borrowed ${rs(v)} for every ₹1 you’ve put in`) },
  { k: 'ic', ic: 'banknote-2', label: 'Paying interest', say: (v) => `Your profit pays your interest ${Math.floor(v)} times over` },
  { k: 'deb', ic: 'clock-circle', label: 'Getting paid', say: (v, P) => `Buyers take ${Math.round(v)} days to pay you${P && Math.round(v) - Math.round(P.r.deb) > 2 ? `, ${Math.round(v) - Math.round(P.r.deb)} days longer than before` : ''}` },
];
// Doing well: inside the lender's range and not slipping fast. Keep an eye on: outside it, or close to the mark and worse than last year.
const checkTone = (k, B, P) => { const R = RATIO[k]; const v = B.r[k]; if (!inRange(k, v)) return 'watch'; if (!P) return 'ok';
  const worse = (v - P.r[k]) * (R.good === 'up' ? 1 : -1) < 0; const near = Math.abs(v - R.bench.at) / R.bench.at < 0.15; return worse && near ? 'watch' : 'ok'; };
function ratios(B, P, loading) {
  if (loading) return `<div class="section">${sk('70%', 24)}<div class="ccard">${sk('40%', 12)}${sk('100%', 24)}${sk('80%', 14)}</div><div class="ccard">${sk('40%', 12)}${sk('100%', 24)}${sk('80%', 14)}</div></div>`;
  const tones = CHECKS.map((c) => checkTone(c.k, B, P)); const ok = tones.filter((t) => t === 'ok').length; const watch = tones.length - ok;
  const order = CHECKS.map((c, i) => [c, tones[i]]).sort((x, y) => (x[1] === 'watch') - (y[1] === 'watch')); // going well first, as Credit Karma does
  return `<div class="section biz-rkey" aria-hidden="true">${P ? `<span><i class="is-was"></i>${short(prevOf(S.fy))}</span>` : ''}<span><i></i>${short(S.fy)}</span></div>
    ${RGROUPS.map((g) => ratioGroup(g, B, P)).join('')}
    <div class="section">
      <div class="biz-verdict"><h2 class="biz-verdict__t">What a lender checks</h2><p>${watch ? `${ok} going well, ${watch} to watch` : `All ${ok} going well`}, from your ITR</p></div>
      <ul class="ccard biz-checks">${order.map(([c, t]) => `<li><button type="button" class="biz-check" data-act="ratio" data-id="${c.k}" aria-label="${c.label}. ${c.say(B.r[c.k], P)}. ${RATIO[c.k].bench.note}. ${t === 'ok' ? 'Doing well' : 'To watch'}. Tap to learn more">
        <span class="biz-check__i" aria-hidden="true">${icon(c.ic, 20)}</span>
        <span class="grow biz-check__body" aria-hidden="true"><span class="biz-check__top"><span class="biz-check__l">${c.label}</span>${tag(t === 'ok' ? 'Doing well' : 'To watch', t === 'ok' ? 'success' : 'warning')}</span>
          <span class="biz-check__say">${c.say(B.r[c.k], P)}</span>${zone(c.k, B.r[c.k])}</span></button></li>`).join('')}</ul>
      ${ask(watch ? RATIO[order[order.length - 1][0].k].ask || 'What does this mean for a loan?' : 'What does this mean for a loan?')}
    </div>`;
}
function emptyItr() {
  return `<div class="section biz-empty">
      <div class="lempty"><span class="biz-empty__art" aria-hidden="true">${icon('document-add', 28)}</span>
        <h2 class="lempty__title">Add your income tax return</h2>
        <p>We read your ITR to show your profit, balance sheet and the ratios lenders check. It takes about a minute.</p>
        ${btn('Add your ITR', 'add-open', { iconLeft: 'upload' })}
      </div>
      <ul class="ccard biz-why">${[['chart-2', 'See profit, not just sales', 'Your GST shows sales. Your ITR shows what you keep.'], ['banknote', 'Get loan offers that fit', 'Lenders use your ITR to set how much they lend.'], ['round-graph', 'A truer BMR', 'Your rank reads your ITR with your GST and bank records.']].map(([ic, t, s]) => `<li><span class="itile itile--neutral">${icon(ic, 16)}</span><span><b>${t}</b><small>${s}</small></span></li>`).join('')}</ul>
    </div>`;
}
function itrScreen() {
  const loading = S.ui === 'loading'; const B = book(S.fy); const P = prevOf(S.fy) ? book(prevOf(S.fy)) : null;
  let main;
  if (S.ui === 'error') main = errorBlock('your income tax return', 'retry');
  else if (!S.has) main = emptyItr();
  else main = `${hero(B, P, loading)}${offline()}<div class="section biz-segwrap">${seg()}</div>
      <div class="biz-panel" role="tabpanel" id="panel-${S.tab}" aria-labelledby="tab-${S.tab}">${S.tab === 'ratios' ? ratios(B, P, loading) : overview(B, P, loading)}</div>`;
  return `<section class="screen biz biz-itr ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">Income tax returns</h1></div>${S.has && S.ui !== 'error' ? hbtn('download-minimalistic', 'Download this return as PDF', 'download') : ''}${help()}</header>
    <div class="body on-sky">${main}<div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${navbar('biz', 'itr')}
  </section>`;
}

/* ---------------- Sheets ---------------- */
const READ_STEPS = ['Getting your return', 'Reading profit and loss', 'Reading the balance sheet', 'Working out 18 ratios'];
// Is it in the zone lenders want? A range with the lender's mark, the good side tinted, this year and last year on it
function bullet(k, v, was) {
  const R = RATIO[k]; const b = R.bench; const pos = (n) => `${(Math.min(Math.max(n / b.max, 0), 1) * 100).toFixed(1)}%`; const goodUp = R.good === 'up';
  return `<div class="biz-bul" role="img" aria-label="${R.name} ${fmtR(k, v)}. ${b.note}.${was != null ? ` Last year ${fmtR(k, was)}.` : ''}">
    <div class="biz-bul__track"><i class="biz-bul__zone" style="${goodUp ? `left:${pos(b.at)};right:0` : `left:0;right:calc(100% - ${pos(b.at)})`}"></i><i class="biz-bul__mark" style="left:${pos(b.at)}"></i>
      ${was != null ? `<i class="biz-bul__dot biz-bul__dot--was" style="left:${pos(was)}"></i>` : ''}<i class="biz-bul__dot" style="left:${pos(v)}"></i></div>
    <div class="biz-bul__l"><span style="left:${pos(b.at)};translate:${b.at / b.max < 0.35 ? '-8px' : b.at / b.max > 0.65 ? 'calc(-100% + 8px)' : '-50%'} 0">${b.note}</span></div>
    <div class="biz-bul__key"><span><i class="biz-bul__dot is-key"></i>${short(S.fy)}</span>${was != null ? `<span><i class="biz-bul__dot biz-bul__dot--was is-key"></i>${short(prevOf(S.fy))}</span>` : ''}</div>
  </div>`;
}
const closeX = () => `<button type="button" class="biz-x" data-act="close" aria-label="Close">${icon('close', 20)}</button>`;
const SHEETS = {
  year: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Which year?</h2><p>Returns on OPL, newest first</p>${closeX()}</div>
    <ul class="biz-pick" role="radiogroup" aria-label="Financial year">${YEARS.map((y) => `<li><button type="button" role="radio" aria-checked="${y === S.fy}" data-act="pick-year" data-id="${y}"><span class="itile itile--neutral">${icon('calendar', 16)}</span><span class="grow"><b>${full(y)}</b><small>ITR-6 filed on ${BOOKS[y].filed}</small></span><span class="biz-radio" aria-hidden="true"></span></button></li>`).join('')}</ul>`,
  ratio: () => {
    const k = S.ratio; const R = RATIO[k]; const ys = [...YEARS].reverse(); const vals = ys.map((y) => book(y).r[k]); const max = Math.max(...vals) * 1.08;
    const B = book(S.fy); const P = prevOf(S.fy) ? book(prevOf(S.fy)) : null; const d = P ? B.r[k] - P.r[k] : 0;
    const change = !P ? '' : sameR(k, d) ? `The same as in ${short(prevOf(S.fy))}.` : `${d > 0 ? 'Up' : 'Down'} from ${fmtR(k, P.r[k])} in ${short(prevOf(S.fy))}${R.good ? `, which is ${(d > 0) === (R.good === 'up') ? 'better' : 'worse'} for your business` : ''}.`;
    return `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">${CHECKS.find((c) => c.k === k)?.label || R.name}</h2><p>${CHECKS.some((c) => c.k === k) ? `${R.name}: ${R.sub.charAt(0).toLowerCase()}${R.sub.slice(1)}` : R.sub}</p>${closeX()}</div>
    <div class="biz-rbig"><b>${fmtR(k, B.r[k])}</b><span>${full(S.fy)}</span></div>
    <p class="body-m">${change}</p>
    ${R.bench ? bullet(k, B.r[k], P && P.r[k]) : `<p class="lbl">Last 3 years</p>
    <ul class="biz-bars" aria-label="${R.name} by year">${ys.map((y, i) => `<li class="${y === S.fy ? 'is-on' : ''}"><span>${short(y)}</span><span class="biz-bars__t"><i style="--w:${((vals[i] / max) * 100).toFixed(1)}%"></i></span><b>${fmtR(k, vals[i])}</b></li>`).join('')}</ul>`}
    <div class="biz-note biz-note--plain">${icon('info-circle', 20)}<p><b>How lenders read it.</b> ${R.lender}</p></div>
    ${ask(R.ask || 'What does this mean for a loan?')}`;
  },
  add: () => {
    if (S.add) {
      return `<div class="sheet__grab"></div>
      <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">Reading your return</h2><p>${S.add === 'portal' ? 'From the income tax portal' : 'From the PDF you uploaded'}, ${full(YEARS[0])}</p></div>
      <ol class="biz-read-steps">${READ_STEPS.map((t, i) => `<li class="${i < S.reading ? 'is-done' : i === S.reading ? 'is-now' : ''}"><span class="biz-read-steps__dot" aria-hidden="true">${i < S.reading ? icon('check-circle-bold', 20) : ''}</span><span>${t}</span>${i === S.reading ? '<span class="sr-only">, in progress</span>' : i < S.reading ? '<span class="sr-only">, done</span>' : ''}</li>`).join('')}</ol>
      <p class="meta">You can leave this screen. We’ll let you know when it’s ready.</p>`;
    }
    return `<div class="sheet__grab"></div>
      <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">How do you want to add it?</h2><p>Your latest return, ${full(YEARS[0])}</p>${closeX()}</div>
      <ul class="biz-pick biz-pick--go">
        <li><button type="button" data-act="add-go" data-id="portal"><span class="itile">${icon('global', 16)}</span><span class="grow"><b>Fetch from the income tax portal</b><small>Fastest. You sign in on the portal and agree to share it.</small></span>${tag('Recommended', 'info')}</button></li>
        <li><button type="button" data-act="add-go" data-id="pdf"><span class="itile itile--neutral">${icon('upload', 16)}</span><span class="grow"><b>Upload the ITR PDF</b><small>The full return, or ITR-V with your computation</small></span>${icon('alt-arrow-right', 16)}</button></li>
      </ul>
      <p class="meta biz-sheet__note">${icon('lock-keyhole-minimalistic', 16)}We only read your return. We never file, change or share it without asking you.</p>`;
  },
};

/* ---------------- Render ---------------- */
let prevSheet = null; let prevRoute = null;
function render(resetTimers = true) {
  if (resetTimers) clearTimers();
  const body = app.querySelector('.body'); const keep = !resetTimers && prevRoute === S.route; const scroll = keep && body ? body.scrollTop : 0;
  let html = S.route === 'itr' ? itrScreen() : homeScreen();
  if (keep) html = html.replace('class="screen', 'class="screen is-still');
  const sh = S.sheet ? `<div class="sheet-scrim ${prevSheet === S.sheet ? 'is-still' : ''}" data-act="scrim"><div class="sheet biz-sheet" role="dialog" aria-modal="true" aria-label="${S.sheet === 'year' ? 'Choose a year' : S.sheet === 'ratio' ? RATIO[S.ratio].name : 'Add your ITR'}">${SHEETS[S.sheet]()}</div></div>` : '';
  app.innerHTML = html + sh;
  const scr = app.querySelector('.screen'); const nv = scr.querySelector('.fnav'); scr.after(...[scr.querySelector('.fnav-fade'), nv].filter(Boolean));
  if (scroll) app.querySelector('.body').scrollTop = scroll;
  prevSheet = S.sheet; prevRoute = S.route;
  renderToast();
  const cur = currentJump(); if (location.hash.slice(1) !== cur) history.replaceState(null, '', `${location.search}#${cur}`);
  document.querySelectorAll('[data-jump]').forEach((a) => { if (a.dataset.jump === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  document.querySelector('.pres')?.sync?.();
  after(resetTimers);
}
function renderToast() {
  app.querySelector('.toast-app')?.remove(); const t = S.toast; if (!t) return;
  app.insertAdjacentHTML('beforeend', `<div class="toast-app is-still" role="status"><span class="itile">${icon('check-circle', 16)}</span><span>${ui.esc(t)}</span></div>`);
  clearTimeout(renderToast.t); renderToast.t = setTimeout(() => { const el = app.querySelector('.toast-app'); if (!el) return; el.classList.add('is-leaving'); setTimeout(() => { if (S.toast === t) { S.toast = null; el.remove(); } }, 240); }, 2400);
}
const toast = (t) => { S.toast = t; renderToast(); };
function after(freshRender) {
  // the sky fades as the page scrolls, as in the other hubs
  const skyEl = app.querySelector('.skytop'); const body = app.querySelector('.body');
  if (skyEl && body) { const set = () => skyEl.style.setProperty('--fade', Math.max(0, 1 - body.scrollTop / 200).toFixed(3)); set(); body.addEventListener('scroll', set, { passive: true }); }
  if (S.scrollTo) { const t = app.querySelector(`#${S.scrollTo}`); S.scrollTo = null; if (t && body) body.scrollTop = t.offsetTop - 24; }
  if (S.route === 'home' && freshRender && !S.entered) later(() => { S.entered = true; app.querySelector('.biz-home')?.classList.remove('is-entering'); }, 1400);
  // the hero figure counts up once per page view, then stays
  const fig = app.querySelector('[data-count]'); const key = `${S.route}:${S.fy}`;
  if (fig && freshRender && !reduced && !STILL && !counted.has(key)) {
    counted.add(key); const to = +fig.dataset.count; const end = fig.textContent; const from = to * 0.6; const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 900); const v = from + (to - from) * (1 - (1 - p) ** 3); fig.textContent = p < 1 ? `₹${(v / 100).toFixed(2)} Crore` : end; if (p < 1 && fig.isConnected) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  // AI Mitra rows fill in once they're on screen (faded mono → colour, one shine), as in Finance Hub
  const rows = [...app.querySelectorAll('.screen .lov-ask:not(.is-in), .sheet .lov-ask:not(.is-in)')];
  if (rows.length) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.8 }); rows.forEach((r) => (seen.has(r.dataset.ask) || STILL ? r.classList.add('is-in', 'is-done') : io.observe(r))); rows.forEach((r) => seen.add(r.dataset.ask)); }
  bindCharts();
  if (S.add && S.reading >= 0 && S.reading < READ_STEPS.length) later(() => { S.reading += 1; if (S.reading >= READ_STEPS.length) later(finishReading, 500); render(false); }, reduced ? 300 : 900);
}
// The GST chart: tap, or drag across, to pick a month; the card's two figures follow. Only the chart and figures redraw.
function bindCharts() {
  app.querySelectorAll('.biz-ac:not([data-bound])').forEach((c) => {
    c.dataset.bound = '1'; const id = c.dataset.chart;
    const pickAt = (e) => { const C = CHARTS[id]; if (!C) return; const r = c.getBoundingClientRect(); const n = +c.dataset.n; const ins = (C.inset / 350) * r.width;
      const i = Math.round(Math.min(Math.max((e.clientX - r.left - ins) / (r.width - 2 * ins), 0), 1) * (n - 1));
      if (S.pick[id] === i) return; S.pick[id] = i;
      const box = document.createElement('div'); box.innerHTML = areaChart(id, C.labels, C.a, C.b, i, C.names, C) + (C.figs ? C.figs(i) : '');
      const nc = box.querySelector('.biz-ac'); c.querySelector('svg').replaceWith(nc.querySelector('svg'));
      const tip = nc.querySelector('.biz-ac__tip'); if (tip) c.querySelector('.biz-ac__tip')?.replaceWith(tip);
      if (C.figs) app.querySelector(`[data-figs="${id}"]`)?.replaceWith(box.querySelector('[data-figs]')); };
    c.addEventListener('pointerdown', pickAt);
    c.addEventListener('pointermove', (e) => { if (e.buttons) pickAt(e); });
  });
}
const counted = new Set(); const seen = new Set();
function finishReading() { const sc = app.querySelector('.sheet-scrim'); const done = () => { S.sheet = null; S.add = null; S.reading = -1; S.has = true; S.tab = 'overview'; S.fy = YEARS[0]; S.toast = `${full(YEARS[0])} return added`; render(); }; if (!sc || reduced) return done(); sc.classList.add('is-closing'); setTimeout(done, 220); }
function openSheet(name) { S.sheet = name; render(false); }
function closeSheet(then) { const sc = app.querySelector('.sheet-scrim'); const finish = () => { S.sheet = null; S.add = null; S.reading = -1; render(false); then?.(); }; if (!sc || reduced) { finish(); return; } sc.classList.add('is-closing'); setTimeout(finish, 220); }
function busy(el, ms, then) { if (!el) { then(); return; } el.classList.add('is-busy'); el.setAttribute('aria-busy', 'true'); el.disabled = true; setTimeout(then, reduced ? 0 : ms); }
function go(route) { S.back = route === 'home'; S.route = route; S.sheet = null; S.ui = S.ui === 'offline' ? 'offline' : 'default'; if (route === 'itr') { S.tab = 'overview'; S.fy = YEARS[0]; S.open = new Set(); } render(); app.querySelector('.body')?.scrollTo({ top: 0 }); }

/* ---------------- Actions ---------------- */
const SOON = { gst: 'GST', bank: 'Bank' };
const ACTS = {
  noop: () => {},
  soon: () => toast('Coming in the next version'),
  help: () => toast('An expert will call you within 2 hours'),
  // Footer: at the platform level Business is here and js/shell.js opens the other hubs; inside, the section's own tabs
  nav: (el) => {
    const to = el.dataset.to;
    if (to === 'business') return app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    if (to === 'itr') return app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    if (to === 'analytics') return go('home'); // the section's overview is the Business home
    if (SOON[to]) return toast(`${SOON[to]} is coming next`);
    toast('Coming in the next version');
  },
  back: () => go('home'),
  'open-itr': () => go('itr'),
  'open-gst': () => toast('GST is coming next'),
  'open-bank': () => toast('Bank is coming next'),
  'open-match': () => toast('Analytics is coming next'),
  'look-cheques': () => toast('Cheque details open in Bank, coming next'),
  'look-gap': () => toast('You can explain this gap in Analytics, coming next'),
  bmr: () => toast('BMR insights is coming next'),
  retry: (el) => busy(el, 700, () => { S.ui = 'default'; render(false); }),
  scrim: (el, e) => { if (e.target === el && !S.add) closeSheet(); },
  tab: (el) => { if (S.tab === el.dataset.id) return; S.tab = el.dataset.id; render(false); const b = app.querySelector('.body'); const w = app.querySelector('.biz-segwrap'); if (b && w && b.scrollTop > w.offsetTop) b.scrollTop = w.offsetTop - 8; },
  year: () => openSheet('year'),
  'pick-year': (el) => { const y = el.dataset.id; closeSheet(() => { if (y !== S.fy) { S.fy = y; S.pick.itr = null; S.toast = `Showing ${full(y)}`; render(); } }); },
  ratio: (el) => { S.ratio = el.dataset.id; openSheet('ratio'); },
  acc: (el, e) => { e.preventDefault(); const id = el.dataset.id; const d = el.closest('details'); if (S.open.has(id)) S.open.delete(id); else S.open.add(id); d.open = S.open.has(id); const cur = currentJump(); history.replaceState(null, '', `${location.search}#${cur}`); document.querySelectorAll('[data-jump]').forEach((a) => (a.dataset.jump === cur ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'))); },
  download: (el) => busy(el, 600, () => { el.classList.remove('is-busy'); el.disabled = false; el.removeAttribute('aria-busy'); toast(`${full(S.fy)} summary saved as PDF`); }),
  'add-open': () => openSheet('add'),
  close: () => closeSheet(),
  'add-go': (el) => busy(el, 400, () => { S.add = el.dataset.id; S.reading = 0; render(false); }),
};
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || !app.contains(el)) return;
  const fn = ACTS[el.dataset.act]; if (!fn) return; e.preventDefault(); e.stopPropagation(); fn(el, e);
});
app.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="link"][data-act]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape' && S.sheet && !S.add) closeSheet();
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.matches('.biz-seg [role="tab"]')) { e.preventDefault(); S.tab = S.tab === 'overview' ? 'ratios' : 'overview'; render(false); app.querySelector(`#tab-${S.tab}`)?.focus(); }
});

function fromHash() {
  const h = location.hash.slice(1) || 'business'; const p = (PRESETS[h] || PRESETS.business)();
  const keep = { entered: S.entered };
  const was = S.route;
  S = { ...fresh(), ...keep, ...p };
  S.back = was === 'itr' && S.route === 'home';
  render();
}
window.addEventListener('hashchange', fromHash);
document.addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (!a || location.hash.slice(1) !== a.dataset.jump) return; e.preventDefault(); fromHash(); });
document.querySelector('[data-reset]')?.addEventListener('click', () => { location.hash = '#business'; location.reload(); });

/* Presenter panel: the Finance Hub pattern (sections open and close, the current step marked; Shift+P hides it). */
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

fromHash();
