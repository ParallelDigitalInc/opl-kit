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
// OPL's ITR Ratios, in their groups and order (Shreya, 18 Dec: "closer to OPL's", then "stick to original proto"):
// profit and returns, holding days, liquidity. Nothing beyond OPL's 16.
const RGROUPS = [
  { id: 'profit', title: 'Profit and returns', unit: '%', ic: 'graph-up', keys: ['nm', 'gm', 'om', 'roe', 'roa', 'roce'] },
  { id: 'hold', title: 'Holding days', unit: 'days', ic: 'clock-circle', keys: ['inv', 'deb', 'cre', 'ccc', 'fat', 'tat', 'eqd'] },
  { id: 'liq', title: 'Liquidity', unit: 'times', ic: 'wallet-money', keys: ['cr', 'qr', 'cash'] },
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
};
const unitOf = (k) => RGROUPS.find((g) => g.keys.includes(k)).unit;
const fmtR = (k, v) => { const u = unitOf(k); return u === '%' ? `${v.toFixed(1)}%` : u === 'days' ? `${Math.round(v)} days` : `${v.toFixed(v < 1 ? 2 : 1)} times`; };
const fmtDelta = (k, d) => { const u = unitOf(k); const a = Math.abs(d); return u === '%' ? `${a.toFixed(1)} points` : u === 'days' ? `${Math.round(a)} ${Math.round(a) === 1 ? 'day' : 'days'}` : `${a.toFixed(2)} times`; };
const sameR = (k, d) => (unitOf(k) === 'days' ? Math.round(Math.abs(d)) === 0 : unitOf(k) === '%' ? Math.abs(d) < 0.05 : Math.abs(d) < 0.005);

/* ---------------- State and routing ---------------- */
const fresh = () => ({ route: 'home', tab: 'overview', fy: YEARS[0], sheet: null, ratio: 'deb', ui: 'default', has: true, add: null, reading: -1, open: new Set(), back: false, toast: null, pick: { gst: 11, bank: 2, itr: null }, read: 0, acct: 'all', per: 3, stale: false });
let S = fresh();
let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const PRESETS = {
  business: () => ({}),
  'biz-loading': () => ({ ui: 'loading' }),
  itr: () => ({ route: 'itr' }),
  'itr-statements': () => ({ route: 'itr', tab: 'statements', open: new Set(['pnl']) }),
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
  bank: () => ({ route: 'bank' }),
  'bank-acct': () => ({ route: 'bank', sheet: 'acct' }),
  'bank-per': () => ({ route: 'bank', sheet: 'per' }),
  'bank-cash': () => ({ route: 'bank', sheet: 'cash' }),
  'bank-stale': () => ({ route: 'bank', stale: true }),
  'bank-update': () => ({ route: 'bank', stale: true, sheet: 'update' }),
  'bank-loading': () => ({ route: 'bank', ui: 'loading' }),
};
const currentJump = () => {
  if (S.route === 'home') return S.ui === 'loading' ? 'biz-loading' : 'business';
  if (S.route === 'bank') return S.ui === 'loading' ? 'bank-loading' : S.sheet ? `bank-${S.sheet}` : S.stale ? 'bank-stale' : 'bank';
  if (!S.has) return S.sheet === 'add' ? (S.add ? 'itr-reading' : 'itr-add') : 'itr-none';
  if (S.ui !== 'default') return `itr-${S.ui}`;
  if (S.sheet === 'year') return 'itr-year';
  if (S.sheet === 'ratio') return 'itr-ratio';
  if (S.tab === 'ratios') return 'itr-ratios';
  if (S.fy === YEARS[YEARS.length - 1]) return 'itr-first';
  return S.tab === 'statements' ? 'itr-statements' : 'itr';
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
  // Inside ITR its own views take the footer, as GST's Sales / ITC / Compliance do in the Intelligence Hub frames (1236:52924)
  itr: { label: 'Income tax return', items: [['t-overview', 'Overview', 'chart-square'], ['t-ratios', 'Ratios', 'chart-2'], ['t-statements', 'Statements', 'document-text']] },
};
const navbar = (kind, cur) => { const n = NAVS[kind]; const at = n.items.findIndex(([r]) => r === cur);
  return `<div class="fnav-fade" aria-hidden="true"></div><nav class="fnav glass-nav" data-nav="${kind}" data-at="${at}" style="--at:${at}" aria-label="${n.label}"><span class="fnav__blob" aria-hidden="true"></span><div class="fnav__items">${n.items.map(([r, l, i]) => `<button type="button" data-act="nav" data-to="${r}"${r === cur ? ' aria-current="page"' : ''}>${icon(r === cur ? `${i}-bold` : i, 20)}<span>${l}</span></button>`).join('')}</div></nav>`; };
const offline = () => (S.ui === 'offline' ? `<div class="section biz-offline">${ui.banner({ tone: 'warning', title: 'You’re offline', body: 'Showing your return as it was at 9:41 am. We’ll refresh when you’re back online.' })}</div>` : '');
const errorBlock = (what, act) => `<div class="state"><span class="state__icon state__icon--err">${icon('danger-circle', 28)}</span><h2>Couldn’t load ${what}</h2><p>Check your connection and try again. Your records are safe.</p>${btn('Try again', act, { variant: 'secondary' })}</div>`;
const bmrBig = () => `<div class="bmr biz-kyb__bmr" role="img" aria-label="BMR 2, excellent"><span class="bmr__badge"><span class="bmr__crop bmr__crop--col"><img src="${FH('bmr/hex.webp')}" alt=""></span><img class="bmr__n" src="${FH('bmr/2.svg')}" alt=""><span class="bmr__w">BMR</span></span><span class="bmr__pill">Excellent</span></div>`;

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
const legend = (tone, label, fig) => `<div class="biz-fig"><span class="biz-fig__l">${tone ? `<i class="biz-dot biz-dot--${tone}"></i>` : ''}${label}</span><b>${fig}</b></div>`;
const look = (ic, text, act, label = 'Review') => `<div class="biz-look">${icon(ic, 16)}<span class="grow">${text}</span><button type="button" class="biz-look__btn" data-act="${act}">${label}</button></div>`;
const recHead = (title, sub, act) => `<div class="biz-rec__head"><span class="grow"><h3 class="biz-rec__t">${title}</h3><span class="biz-rec__p">${sub}</span></span><button type="button" class="biz-go" data-act="${act}" aria-label="Open ${title}">${icon('alt-arrow-right', 16)}</button></div>`;
// A figure with its change on last year, as the KYB home draws it: a double arrow, the %, "from FY 24-25"
// The change on last year, as one small pill: arrow and whole % (Shreya, 18 Dec, option A: "heavy subtext and labels")
const trend = (d, vs) => `<span class="tag ${d >= 0 ? 'tag--success' : 'tag--warning'} biz-tag" aria-label="${d >= 0 ? 'Up' : 'Down'} ${Math.round(Math.abs(d))}% from ${vs}">${icon('arrow-up', 12).replace('class="icon"', `class="icon ${d >= 0 ? '' : 'is-down'}"`)}${Math.round(Math.abs(d))}%</span>`;
const kv = (label, fig, extra = '') => `<div class="biz-kv">${label ? `<span class="biz-kv__l">${label}</span>` : ''}<span class="biz-kv__row"><b>${fig}</b>${extra}</span></div>`;
// AI Mitra's read keeps its weight: the card's one sentence, full size, in the teal-to-blue sheen
const insight = (t) => `<p class="biz-insight">${t}</p>`;
// GST's three reads, one at a time; the dots say where you are
const GST_READS = ['Your top 5 buyers bring in 54% of your sales.', 'Your sales dip every March, then pick up by May.', `You bought ${crore(sum(GST.buys))} of goods, 73% of what you sold.`];
const QTR = { inn: sum(BANK.inn.slice(3)), out: sum(BANK.out.slice(3)) }; // Sep to Nov
const RECS = {
  analytics: () => `<article class="ccard biz-rec biz-rec--entry" style="--i:0">${recHead('Analytics', 'Sales, profit and cash flow · synced 2 days ago', 'open-analytics')}</article>`,
  gst: (L) => `<article class="ccard biz-rec" style="--i:1">${recHead('GST returns', 'Sales, last 12 months', 'open-gst')}
      <div class="biz-rec__body">${kv('', L ? sk('120px', 28) : crore(GLANCE.sales).replace('.20', '.2'), L ? '' : trend(GLANCE.salesUp, 'last year'))}
      ${L ? sk('100%', 44) : `<button type="button" class="biz-reads" data-act="read" aria-label="${GST_READS[S.read]} Read ${S.read + 1} of ${GST_READS.length}. Next">${insight(GST_READS[S.read])}
        <span class="biz-pager" aria-hidden="true"><span class="biz-pager__dots">${GST_READS.map((_, i) => `<i class="${i === S.read ? 'is-on' : ''}"></i>`).join('')}</span></span></button>`}</div></article>`,
  itr: (L) => { const d = pct(NOW.rev, PREV.rev); const less = PREV.pat - NOW.pat;
    return `<article class="ccard biz-rec" style="--i:2">${recHead('Income tax returns', `Sales, ${full(YEARS[0])}`, 'open-itr')}
      <div class="biz-rec__body">${kv('', L ? sk('120px', 28) : crore(NOW.rev), L ? '' : trend(d, short(YEARS[1])))}
      ${L ? sk('100%', 44) : insight(`You kept ${lakh(NOW.pat)} after tax, ${lakh(less, 0)} less than in ${short(YEARS[1])}.`)}</div></article>`; },
  bank: (L) => `<article class="ccard biz-rec biz-rec--look" style="--i:3">${recHead('Bank statements', 'Sep to Nov', 'open-bank')}
      <div class="biz-rec__body"><div class="biz-kvs">${kv('Money in', L ? sk('96px', 28) : crore(QTR.inn))}${kv('Money out', L ? sk('96px', 28) : crore(QTR.out))}</div>
      ${L ? sk('100%', 44) : insight(`${lakh(QTR.inn - QTR.out)} more came in than went out.`)}</div>
      ${L ? '' : look('wallet-2', '2 cheques bounced in November', 'look-cheques')}</article>`,
};
// KYB home (Shreya's Figma, playground 7, Intelligence Hub 1367:30141): the rank leads, then one card per record with
// its figure, its change and AI Mitra's one read. Charts live a tap away, in the records' own screens.
function homeScreen() {
  const L = S.ui === 'loading';
  const main = S.ui === 'error' ? errorBlock('your business records', 'retry') : `
      <div class="biz-kyb">
        <p class="biz-kyb__l">Bharat MSME Rank</p>
        <p class="biz-kyb__n">Ratan Fabrics Pvt. Ltd.</p>
        ${bmrBig()}
        <p class="biz-kyb__date">Assessed 13 Oct 2026</p>
        ${btn('View BMR insights', 'bmr', { iconRight: 'alt-arrow-right', block: true, className: 'biz-kyb__cta' })}
      </div>
      <div class="section biz-recs">
        <h2 class="section__title">Your business data</h2>
        ${['analytics', 'gst', 'itr', 'bank'].map((k) => RECS[k](L)).join('')}
      </div>`;
  return `<section class="screen biz biz-home ${S.back ? 'is-back' : ''} ${S.entered || STILL ? '' : 'is-entering'}">
    ${sky()}${status()}
    <header class="hdr on-sky"><div class="grow" style="min-width:0"><h1 class="hdr__title">Know your business</h1></div>${hbtn('bell', 'Notifications')}${help()}</header>
    <div class="body on-sky">${main}<div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${navbar('main', 'business')}
  </section>`;
}

/* ---------------- ITR ---------------- */
// The headline, as the GST screen draws it (1236:52954): what it is, the year to change, the figure, then one read in a
// bubble that points up at it
function heroRead(B, P) {
  if (!P) return 'This is your oldest return on OPL, so there’s no earlier year to compare with.';
  if (S.fy === YEARS[0]) return 'Sales grew 12%, but you kept less of them. Materials and interest grew faster than sales.';
  const d = pct(B.rev, P.rev); const kept = B.pat >= P.pat;
  return `Sales ${d >= 0 ? 'grew' : 'fell'} ${Math.abs(d).toFixed(0)}% on ${short(prevOf(S.fy))}, ${kept ? 'and you kept more of them.' : 'but you kept less of them.'}`;
}
function hero(B, P, loading) {
  return `<div class="biz-head">
      <p class="biz-head__l">Sales for the year</p>
      <button type="button" class="biz-head__pick" data-act="year" aria-haspopup="dialog" aria-label="Financial year ${S.fy}. Change"><span>${full(S.fy)}</span>${icon('alt-arrow-down', 16)}</button>
      <p class="biz-head__fig" ${loading ? '' : `data-count="${B.rev}"`}>${loading ? sk('200px', 40) : crore(B.rev)}</p>
    </div>
    <div class="section"><div class="biz-bubble">${loading ? sk('100%', 48) : `<p class="biz-insight biz-insight--lg">${heroRead(B, P)}</p>`}</div></div>`;
}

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
      <div class="biz-rec__head biz-profit__head"><h3 class="biz-rec__t">Operating and net profit</h3><span class="biz-profit__fy">${full(S.fy)}</span></div><hr class="biz-rule">
      <div class="biz-figs">${legend('a', 'Operating profit', lakh(B.ebitda))}${legend('b', 'Net profit', lakh(B.pat))}</div>
      ${areaChart('itr', ys.map(short), books.map((x) => x.ebitda), books.map((x) => x.pat), i, ['Operating profit', 'Net profit'], { tip: true, inset: 12 })}
      ${S.fy === YEARS[0] ? ask('Why did my profit fall?') : ''}
    </div>`;
}
// Year on year, from OPL's ITR screen (restored 17 Dec). Change bars (Shreya, 18 Dec, option B) on one shared % scale
// from a centre mark: right and green when it grew, left and amber when it fell. Since 18 Dec each figure is its own
// card in a 2 by 2 grid, for breathing room ("The VD is good, but overall needs some breathing room").
const YOY = [['rev', 'graph-up', 'Net sales'], ['ebitda', 'chart-2', 'Operating profit (EBITDA)'], ['pat', 'money-bag-rupee', 'Net profit'], ['cash', 'wallet-money', 'Cash and bank']];
function yoy(B, P) {
  const ds = YOY.map(([k]) => pct(B[k], P[k])); const max = Math.max(...ds.map(Math.abs), 1);
  return `<ul class="biz-yoy">${YOY.map(([k, ic, l], i) => { const d = ds[i]; const up = d >= 0; const w = ((Math.abs(d) / max) * 50).toFixed(1);
    return `<li class="ccard biz-yoy__c" aria-label="${l}: ${money(B[k])}, ${up ? 'up' : 'down'} ${Math.abs(d).toFixed(0)}% from ${money(P[k])}">
      <span class="biz-yoy__top" aria-hidden="true"><span class="biz-yoy__i">${icon(ic, 20)}</span><span class="biz-yoy__d ${up ? 'is-up' : 'is-down'}">${up ? '+' : '−'}${Math.abs(d).toFixed(0)}%</span></span>
      <span class="biz-yoy__l" aria-hidden="true">${l}</span>
      <b class="biz-yoy__v" aria-hidden="true">${money(B[k])}</b>
      <span class="biz-yoy__bar" aria-hidden="true"><i class="${up ? 'is-up' : 'is-down'}" style="--w:${w}%"></i></span></li>`; }).join('')}</ul>`;
}
function overview(B, P, loading) {
  if (loading) return `<div class="section"><div class="ccard">${sk('40%', 16)}${sk('100%', 132)}</div></div><div class="section"><div class="ccard">${sk('100%', 132)}</div></div>`;
  return `<div class="section">
      <h2 class="section__title">Profit</h2>
      ${profitCard(B, P)}
    </div>
    ${P ? `<div class="section">
      <div class="biz-h"><h2 class="section__title">Year on year</h2><span class="meta">${short(prevOf(S.fy))} to ${short(S.fy)}</span></div>
      ${yoy(B, P)}
    </div>` : ''}`;
}
// Full statements, their own view: the plain-words P&L and balance sheet, the return's filing, and its PDF
function statements(B, loading) {
  if (loading) return `<div class="section"><div class="ccard">${sk('60%', 16)}${sk('100%', 14)}</div></div>`;
  return `<div class="section" id="itr-stm">
      <div class="biz-h"><h2 class="section__title">Full statements</h2><span class="meta">For you or your CA</span></div>
      ${accItem('pnl', 'Profit and loss', `From sales to what you kept, ${full(S.fy)}`, stmList(PNL, B))}
      ${accItem('bs', 'Balance sheet', `What it owns and owes on 31 Mar ${S.fy.slice(0, 2)}${S.fy.slice(5)}`, stmList(BS, B))}
      <p class="meta biz-filed">ITR-6 filed on ${B.filed} · PAN ••••••689H</p>
      ${btn('Download this return', 'download', { variant: 'secondary', iconLeft: 'download-minimalistic', block: true })}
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
// Ratios as OPL's original prototype draws them: the two-year key, then each group's ratios with a bar per year
function ratios(B, P, loading) {
  if (loading) return `<div class="section"><div class="ccard">${sk('40%', 16)}${sk('100%', 12)}${sk('100%', 12)}${sk('80%', 12)}</div></div>`;
  return `<div class="section biz-rkey" aria-hidden="true">${P ? `<span><i class="is-was"></i>${short(prevOf(S.fy))}</span>` : ''}<span><i></i>${short(S.fy)}</span></div>
    ${RGROUPS.map((g) => ratioGroup(g, B, P)).join('')}`;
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
  else main = `${hero(B, P, loading)}${offline()}
      <div class="biz-panel">${S.tab === 'ratios' ? ratios(B, P, loading) : S.tab === 'statements' ? statements(B, loading) : overview(B, P, loading)}</div>`;
  return `<section class="screen biz biz-itr ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">Income tax returns</h1></div>${hbtn('bell', 'Notifications')}${help()}</header>
    <div class="body on-sky">${main}<div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${S.has && S.ui !== 'error' ? navbar('itr', `t-${S.tab}`) : navbar('biz', 'itr')}
  </section>`;
}

/* ---------------- Bank ---------------- */
// From the team's bank prototype (bank-prototype-sigma, "Approach 3"), in our VD and on our books: the head as ITR's
// (what it is, the account and the period as blue pickers, the figure, AI Mitra's read in a bubble), then money in and
// out, balance, cheques and cash, one card each. Figures agree with the home card and Dashboard (₹6.1 Lakh average).
const BAL = [5.4, 6.0, 5.8, 6.6, 6.9, 5.9]; // month-end balance, Jun to Nov, ₹ Lakh
const CHQ = { got: [18, 20, 19, 21, 22, 18], bounced: [0, 0, 0, 0, 0, 2] }; // cheques from buyers
const CASH = { dep: [1.2, 1.4, 1.1, 1.5, 1.6, 1.3], wd: [1.0, 1.1, 1.0, 1.2, 1.4, 1.2] };
const ACCTS = {
  all: { name: 'All accounts', sub: 'HDFC and SBI together', k: 1, chip: 'All accounts' },
  hdfc: { name: 'HDFC Bank', sub: 'Current account ••6897', k: 0.7, chip: 'HDFC ••6897', logo: 'hdfc.svg', bounces: true },
  sbi: { name: 'State Bank of India', sub: 'Current account ••2035', k: 0.3, chip: 'SBI ••2035', logo: 'sbi.png' },
};
const PERIODS = { 3: { label: 'Sep to Nov', long: 'Sep to Nov 2026', name: 'Last 3 months' }, 6: { label: 'Jun to Nov', long: 'Jun to Nov 2026', name: 'Last 6 months' } };
function bankView() {
  const a = ACCTS[S.acct]; const n = S.per; const cut = (arr) => arr.slice(-n); const k = a.k;
  const months = cut(BANK.months); const inn = cut(BANK.inn).map((v) => v * k); const out = cut(BANK.out).map((v) => v * k); const bal = cut(BAL).map((v) => v * k);
  const got = Math.round(sum(cut(CHQ.got)) * k); const bounced = S.acct === 'sbi' ? 0 : sum(cut(CHQ.bounced));
  return { a, months, inn, out, bal, got, bounced, dep: cut(CASH.dep).map((v) => v * k), wd: cut(CASH.wd).map((v) => v * k), In: sum(inn), Out: sum(out) };
}
const rows = (list) => `<ul class="biz-rows">${list.map(([l, v, cls = '']) => `<li class="${cls}"><span>${l}</span><b>${v}</b></li>`).join('')}</ul>`;
function bankScreen() {
  const loading = S.ui === 'loading'; const V = bankView(); const left = V.In - V.Out; const p = PERIODS[S.per];
  const read = `${left >= 0 ? `${lakh(left)} more came in than went out.` : `${lakh(-left)} more went out than came in.`}${V.bounced ? ` ${V.bounced} cheques from buyers bounced in November.` : ''}`;
  const pick = Math.min(S.pick.bank, V.months.length - 1);
  const balHi = Math.max(...V.bal); const balLo = Math.min(...V.bal);
  const main = S.ui === 'error' ? errorBlock('your bank statements', 'retry') : `
      <div class="biz-head">
        <p class="biz-head__l">Money in</p>
        <span class="biz-head__picks"><button type="button" class="biz-head__pick" data-act="bank-acct" aria-haspopup="dialog" aria-label="Account: ${V.a.name}. Change"><span>${V.a.chip}</span>${icon('alt-arrow-down', 16)}</button><span class="biz-head__dot" aria-hidden="true"></span><button type="button" class="biz-head__pick" data-act="bank-per" aria-haspopup="dialog" aria-label="Period: ${p.long}. Change"><span>${p.label}</span>${icon('alt-arrow-down', 16)}</button></span>
        <p class="biz-head__fig">${loading ? sk('200px', 40) : money(V.In)}</p>
      </div>
      <div class="section"><div class="biz-bubble">${loading ? sk('100%', 48) : `<p class="biz-insight biz-insight--lg">${read}</p>`}</div>
        ${S.stale && !loading ? look('refresh', 'Statements last shared 8 months ago', 'bank-update', 'Update') : ''}</div>
      ${offline()}
      <div class="biz-panel">${loading ? `<div class="section"><div class="ccard">${sk('60%', 16)}${sk('100%', 120)}</div></div>` : `
        <div class="section">
          <h2 class="section__title">Money in and out</h2>
          <div class="ccard biz-rec">
            <div class="biz-figs biz-figs--3">${legend('a', 'Money in', money(V.In))}${legend('b', 'Money out', money(V.Out))}${legend('', 'Left over', `${left >= 0 ? '+' : '−'}${lakh(Math.abs(left))}`)}</div>
            ${areaChart('bank', V.months, V.inn, V.out, pick, ['Money in', 'Money out'], { tip: true, inset: 12 })}
          </div>
        </div>
        <div class="section">
          <h2 class="section__title">Bank balance</h2>
          <div class="ccard biz-rec">${kv('Average balance', lakh(sum(V.bal) / V.bal.length))}
            ${rows([[`Highest, ${V.months[V.bal.indexOf(balHi)]}`, lakh(balHi)], [`Lowest, ${V.months[V.bal.indexOf(balLo)]}`, lakh(balLo)]])}</div>
        </div>
        <div class="section" id="bank-chq">
          <h2 class="section__title">Cheques from buyers</h2>
          <div class="ccard biz-rec">${kv('Bounced', V.bounced ? `${V.bounced} of ${V.got}` : `None of ${V.got}`)}
            <span class="biz-split" aria-hidden="true"><i class="is-bad" style="--w:${((V.bounced / V.got) * 100).toFixed(1)}%"></i><i style="--w:${(((V.got - V.bounced) / V.got) * 100).toFixed(1)}%"></i></span>
            ${rows([...(V.bounced ? [['<i class="biz-dot biz-dot--bad"></i>Bounced, not enough money', V.bounced]] : []), ['<i class="biz-dot biz-dot--ok"></i>Cleared', V.got - V.bounced]])}</div>
        </div>
        <div class="section">
          <h2 class="section__title">Cash</h2>
          <div class="ccard biz-rec"><div class="biz-kvs">${kv('Deposited', lakh(sum(V.dep)))}${kv('Withdrawn', lakh(sum(V.wd)))}</div>
            ${btn('See month by month', 'bank-cash', { variant: 'secondary', block: true })}</div>
        </div>`}</div>`;
  return `<section class="screen biz biz-bank ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">Bank statements</h1></div>${hbtn('bell', 'Notifications')}${help()}</header>
    <div class="body on-sky">${main}<div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${navbar('biz', 'bank')}
  </section>`;
}

/* ---------------- Sheets ---------------- */
const READ_STEPS = ['Getting your return', 'Reading profit and loss', 'Reading the balance sheet', 'Working out 16 ratios'];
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
  acct: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Select bank account</h2>${closeX()}</div>
    <ul class="biz-pick" role="radiogroup" aria-label="Bank account">${Object.entries(ACCTS).map(([id, a]) => `<li><button type="button" role="radio" aria-checked="${id === S.acct}" data-act="pick-acct" data-id="${id}">${a.logo ? `<span class="biz-logo"><img src="${FH(a.logo)}" alt=""></span>` : `<span class="itile itile--neutral">${icon('card', 16)}</span>`}<span class="grow"><b>${a.name}</b><small>${a.sub}</small></span><span class="biz-radio" aria-hidden="true"></span></button></li>`).join('')}
      <li><button type="button" data-act="soon"><span class="itile">${icon('add-circle', 16)}</span><span class="grow"><b>Add bank account</b></span></button></li></ul>`,
  per: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Select period</h2>${closeX()}</div>
    <ul class="biz-pick" role="radiogroup" aria-label="Period">${Object.entries(PERIODS).map(([n, p]) => `<li><button type="button" role="radio" aria-checked="${+n === S.per}" data-act="pick-per" data-id="${n}"><span class="itile itile--neutral">${icon('calendar', 16)}</span><span class="grow"><b>${p.name}</b><small>${p.long}</small></span><span class="biz-radio" aria-hidden="true"></span></button></li>`).join('')}</ul>`,
  update: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Update your statements</h2><p>${S.acct === 'all' ? 'HDFC and SBI' : ACCTS[S.acct].chip}, up to today. It takes about a minute.</p>${closeX()}</div>
    <ul class="biz-pick biz-pick--go">
      <li><button type="button" data-act="bank-go" data-id="aa"><span class="itile">${icon('shield-check', 16)}</span><span class="grow"><b>Share through Account Aggregator</b><small>OneMoney fetches them from your bank, with your consent</small>${tag('Recommended', 'info')}</span>${icon('alt-arrow-right', 16)}</button></li>
      <li><button type="button" data-act="bank-go" data-id="pdf"><span class="itile itile--neutral">${icon('upload', 16)}</span><span class="grow"><b>Upload a PDF statement</b><small>Download it from net banking first</small></span>${icon('alt-arrow-right', 16)}</button></li>
    </ul>
    <p class="meta biz-sheet__note">${icon('lock-keyhole-minimalistic', 16)}We only read your statements. We never move money or share them without asking you.</p>`,
  cash: () => { const V = bankView();
    return `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Cash by month</h2><p>${PERIODS[S.per].long}</p>${closeX()}</div>
    <ul class="biz-pick biz-cashm">${V.months.map((m, i) => { const d = V.dep[i] - V.wd[i]; return `<li><div class="biz-cashm__r"><span class="grow"><b>${m} 2026</b><small>Deposited ${lakh(V.dep[i])} · withdrawn ${lakh(V.wd[i])}</small></span><b class="${d >= 0 ? 'is-up' : 'is-down'}">${d >= 0 ? '+' : '−'}${lakh(Math.abs(d))}</b></div></li>`; }).join('')}</ul>`; },
  year: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Select Financial Year</h2>${closeX()}</div>
    <ul class="biz-pick" role="radiogroup" aria-label="Financial year">${YEARS.map((y) => `<li><button type="button" role="radio" aria-checked="${y === S.fy}" data-act="pick-year" data-id="${y}"><span class="itile itile--neutral">${icon('calendar', 16)}</span><span class="grow"><b>${full(y)}</b><small>ITR-6 filed on ${BOOKS[y].filed}</small></span><span class="biz-radio" aria-hidden="true"></span></button></li>`).join('')}</ul>`,
  ratio: () => {
    const k = S.ratio; const R = RATIO[k]; const ys = [...YEARS].reverse(); const vals = ys.map((y) => book(y).r[k]); const max = Math.max(...vals) * 1.08;
    const B = book(S.fy); const P = prevOf(S.fy) ? book(prevOf(S.fy)) : null; const d = P ? B.r[k] - P.r[k] : 0;
    const change = !P ? '' : sameR(k, d) ? `The same as in ${short(prevOf(S.fy))}.` : `${d > 0 ? 'Up' : 'Down'} from ${fmtR(k, P.r[k])} in ${short(prevOf(S.fy))}${R.good ? `, which is ${(d > 0) === (R.good === 'up') ? 'better' : 'worse'} for your business` : ''}.`;
    return `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">${R.name}</h2><p>${R.sub}</p>${closeX()}</div>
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
        <li><button type="button" data-act="add-go" data-id="portal"><span class="itile">${icon('global', 16)}</span><span class="grow"><b>Fetch from the income tax portal</b><small>Fastest. You sign in on the portal and agree to share it.</small>${tag('Recommended', 'info')}</span>${icon('alt-arrow-right', 16)}</button></li>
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
  let html = S.route === 'itr' ? itrScreen() : S.route === 'bank' ? bankScreen() : homeScreen();
  if (keep) html = html.replace('class="screen', 'class="screen is-still');
  const sh = S.sheet ? `<div class="sheet-scrim ${prevSheet === S.sheet ? 'is-still' : ''}" data-act="scrim"><div class="sheet biz-sheet" role="dialog" aria-modal="true" aria-label="${S.sheet === 'year' ? 'Select Financial Year' : S.sheet === 'acct' ? 'Select bank account' : S.sheet === 'per' ? 'Select period' : S.sheet === 'update' ? 'Update your statements' : S.sheet === 'cash' ? 'Cash by month' : S.sheet === 'ratio' ? RATIO[S.ratio].name : 'Add your ITR'}">${SHEETS[S.sheet]()}</div></div>` : '';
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
function go(route) { S.back = route === 'home'; S.route = route; S.sheet = null; S.ui = S.ui === 'offline' ? 'offline' : 'default'; if (route === 'itr') { S.tab = 'overview'; S.fy = YEARS[0]; S.open = new Set(); } if (route === 'bank') S.pick.bank = S.per - 1; render(); app.querySelector('.body')?.scrollTo({ top: 0 }); }

/* ---------------- Actions ---------------- */
const SOON = { gst: 'GST' };
const ACTS = {
  noop: () => {},
  soon: () => toast('Coming in the next version'),
  help: () => toast('An expert will call you within 2 hours'),
  // Footer: at the platform level Business is here and js/shell.js opens the other hubs; inside, the section's own tabs
  nav: (el) => {
    const to = el.dataset.to;
    if (to === 'business') return app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    if (to === 'itr' || to === 'bank') return S.route === to ? app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }) : go(to);
    if (to.startsWith('t-')) { const t = to.slice(2); if (S.tab !== t) { S.tab = t; render(false); } return app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }
    if (to === 'analytics') return go('home'); // the section's overview is the Business home
    if (SOON[to]) return toast(`${SOON[to]} is coming next`);
    toast('Coming in the next version');
  },
  back: () => go('home'),
  'open-itr': () => go('itr'),
  'open-gst': () => toast('GST is coming next'),
  'open-bank': () => go('bank'),
  'bank-acct': () => openSheet('acct'),
  'bank-per': () => openSheet('per'),
  'bank-cash': () => openSheet('cash'),
  'bank-update': () => openSheet('update'),
  'pick-acct': (el) => { const a = el.dataset.id; closeSheet(() => { if (a !== S.acct) { S.acct = a; S.toast = `Showing ${ACCTS[a].name}`; render(); } }); },
  'pick-per': (el) => { const n = +el.dataset.id; closeSheet(() => { if (n !== S.per) { S.per = n; S.pick.bank = n - 1; S.toast = `Showing ${PERIODS[n].long}`; render(); } }); },
  'bank-go': (el) => busy(el, 900, () => closeSheet(() => { S.stale = false; S.toast = 'Statements updated, up to today'; render(); })),
  'open-analytics': () => toast('Analytics is coming next'),
  read: () => { S.read = (S.read + 1) % GST_READS.length; render(false); },
  'look-cheques': () => { go('bank'); const c = app.querySelector('#bank-chq'); const b = app.querySelector('.body'); if (c && b) b.scrollTop = c.offsetTop - 24; },
  bmr: () => toast('BMR insights is coming next'),
  retry: (el) => busy(el, 700, () => { S.ui = 'default'; render(false); }),
  scrim: (el, e) => { if (e.target === el && !S.add) closeSheet(); },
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
