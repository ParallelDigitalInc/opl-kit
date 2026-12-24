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
import { liven } from '../../js/insight.js';
import * as say from '../../js/insight-copy.js';
import { BOOKS, YEARS, prevOf, short, full, book, lakh, crore, money, moneyShort, pct, GBASE, BUYERS, BAL, CHQ, CREDIT, REPORT } from '../../js/books.js';
import { init, backToOtherHub, away } from '../../js/core.js';

init();
const app = document.getElementById('app');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STILL = /[?&]h=full/.test(location.search); // review shots: settled, no first-view motion
// Desktop (?view=desktop, 20 Dec): the same state, books, sheets and actions, drawn by desktop.js (Dashboard's and Finance
// Hub's pattern), so the two views tell one story and can't fork
const DESK = document.documentElement.dataset.view === 'desktop';
// GST with returns still to add (Shreya's frame 2117:54586, 24 Dec): desktop, Clearer sizes only. Added in the page: S.gadd.
const GDUE = DESK && window.OPL_LAYOUT === 'sizes';
// Each GSTIN is updated on its own (OPL's prototype and Nehal, 21 Dec): S.gup holds the ones done, S.gadd means all are.
// S.gdue is how late the latest return is, which colours the line on the page: ready, due (after 2 days), over (after 7).
const gstDue = (g = S.gstin) => GDUE && !S.gadd && !S.gup.has(g);
const novDue = () => GDUE && !S.gadd && GSTINS.some(([st, , f]) => f === 'Monthly' && !S.gup.has(st) && (S.gstin === 'all' || S.gstin === st));
// The same for the other two records. Bank: each account is updated on its own, and Bank of Baroda's November isn't in yet
// (S.bin: it is; S.blink: accounts added in the page; S.bdue: how late). ITR: one file a year (S.idue: the latest is due;
// S.iup: the years updated today). Dates are when we last read each record.
const bobDue = () => GDUE && !S.bin;
const READ_ON = { gst: '10 Dec 2026', bank: '2 Dec 2026', bob: '3 Nov 2026' };
const gstLeft = () => GSTINS.map(([st]) => st).filter((st) => !S.gadd && !S.gup.has(st));
let desk = null; // the desktop renderer, mounted at the end of this file
const asset = (p) => new URL(p, import.meta.url).href;
const FH = (p) => asset(`../loan-application/img/${p}`);
const DB = (p) => asset(`../dashboard/img/${p}`);

// The books (statements, monthly sales, credit, balances, cheques) live in js/books.js, so Dashboard reads the same ones

/* Ratios: what each one means in plain words, which way is better, and what a lender reads in it */
// OPL's ITR Ratios, in their groups and order (Shreya, 18 Dec: "closer to OPL's", then "stick to original proto"):
// profit and returns, holding days, liquidity. Nothing beyond OPL's 16.
const RGROUPS = [
  { id: 'profit', title: 'Profitability', unit: '%', ic: 'graph-up', keys: ['nm', 'gm', 'om', 'roe', 'roa', 'roce'] },
  { id: 'hold', title: 'Working capital days', unit: 'days', ic: 'clock-circle', keys: ['inv', 'deb', 'cre', 'ccc', 'fat', 'tat', 'eqd'] },
  { id: 'liq', title: 'Liquidity', unit: 'times', ic: 'wallet-money', keys: ['cr', 'qr', 'cash'] },
];
const RATIO = {
  gm: { name: 'Gross margin', sub: 'Left from sales after materials and making costs', good: 'up', lender: 'Shows how well your prices cover what goods cost you to make.' },
  om: { name: 'Operating margin', sub: 'Profit from running the business, before interest, depreciation and tax', good: 'up', lender: 'Lenders use it to judge whether the business itself earns well, whatever its loans.' },
  nm: { name: 'Net margin', sub: GDUE ? 'Your profit after every cost, as a share of sales' : 'What you keep from every ₹100 of sales', good: 'up', lender: 'The bottom line. A falling net margin with rising sales means costs are growing faster than sales.', ask: 'Why did my profit fall?' },
  roe: { name: 'Return on equity', sub: 'Profit for every ₹100 the owners have put in', good: 'up', lender: 'Shows whether the owners’ money is working hard.' },
  roa: { name: 'Return on assets', sub: 'Profit for every ₹100 of what the business owns', good: 'up', lender: 'Shows how well machines, stock and money owed to you turn into profit.' },
  roce: { name: 'Return on capital', sub: 'Profit before interest and tax, for every ₹100 of owners’ money and loans', good: 'up', lender: 'If this is above your loan interest rate, borrowing more can pay for itself.' },
  inv: { name: 'Inventory days', sub: 'How long stock sits before it’s sold', good: 'down', lender: 'More days means more cash locked in stock.' },
  deb: { name: 'Receivable days', sub: 'How long buyers take to pay you', good: 'down', lender: 'When this grows, cash gets tight even when sales are up.', ask: 'How much of my money is with buyers?', bench: { at: 60, max: 120, note: 'Lenders like under 60 days' } },
  cre: { name: 'Payable days', sub: 'How long you take to pay suppliers', good: null, lender: 'A little longer helps your cash. Much longer can strain suppliers, and lenders notice.' },
  ccc: { name: 'Cash cycle', sub: 'Days your cash is tied up, from paying suppliers to getting paid', good: 'down', lender: 'The shorter, the less working capital you need to borrow.', ask: 'How can I shorten my cash cycle?' },
  fat: { name: 'Fixed asset days', sub: 'Days of sales tied up in machines and buildings', good: 'down', lender: 'Fewer days means your machines earn more sales for what they cost.' },
  tat: { name: 'Total asset days', sub: 'Days of sales tied up in all you own: stock, money owed to you, cash and machines', good: 'down', lender: 'Fewer days means the business needs less money to run.' },
  eqd: { name: 'Net worth days', sub: 'Days of sales the owners’ money covers', good: null, lender: 'Read with your loans: more owners’ money and fewer loans is safer for a lender.' },
  cr: { name: 'Current ratio', sub: 'What you can turn into cash within a year, for every ₹1 due', good: 'up', lender: 'Lenders check it before a working capital loan.' , bench: { at: 1.33, max: 2.5, note: 'Lenders look for 1.33 or more' } },
  qr: { name: 'Quick ratio', sub: 'The same, without counting stock', good: 'up', lender: 'A stricter check: can you pay what’s due without selling stock?' },
  cash: { name: 'Cash ratio', sub: 'Cash in hand and bank, for every ₹1 due within a year', good: 'up', lender: 'Small for most manufacturers. Lenders read it with your bank statements.' },
};
const unitOf = (k) => RGROUPS.find((g) => g.keys.includes(k)).unit;
const fmtR = (k, v) => { const u = unitOf(k); return u === '%' ? `${v.toFixed(1)}%` : u === 'days' ? `${Math.round(v)} days` : `${v.toFixed(v < 1 || GDUE ? 2 : 1)} times`; };
const fmtDelta = (k, d) => { const u = unitOf(k); const a = Math.abs(d); return u === '%' ? `${a.toFixed(1)} points` : u === 'days' ? `${Math.round(a)} ${Math.round(a) === 1 ? 'day' : 'days'}` : `${a.toFixed(2)} times`; };
const sameR = (k, d) => (unitOf(k) === 'days' ? Math.round(Math.abs(d)) === 0 : unitOf(k) === '%' ? Math.abs(d) < 0.05 : Math.abs(d) < 0.005);

/* ---------------- State and routing ---------------- */
const fresh = () => ({ route: 'home', tab: 'overview', fy: YEARS[0], sheet: null, ratio: 'deb', ui: 'default', has: true, add: null, reading: -1, open: new Set(), back: false, toast: null, pick: { gst: 11, bank: 2, itr: null, ag: 11, ab: 2, q: null, ms: null }, read: 0, acct: 'all', per: 3, stale: false, gadd: false, gup: new Set(), glink: [], gdue: 'due', bin: false, bdue: 'due', blink: [], idue: null, iup: new Set(), gu: null, gtab: 'sales', gstin: 'all', gfy: YEARS[0], series: 'sales', metrics: ['avg', 'exports', 'invoices'], mdraft: [], bread: 0, bopen: new Set(['gst']), swot: new Set(), swotAll: false, swv: null, swJump: false });
let S = fresh();
let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const PRESETS = {
  business: () => ({}),
  'biz-loading': () => ({ ui: 'loading' }),
  itr: () => ({ route: 'itr' }),
  'itr-statements': () => ({ route: 'itr', tab: 'statements', open: new Set(['pnl']) }),
  'itr-pnl': () => ({ route: 'itr', tab: 'statements', sheet: GDUE ? 'pnl' : null }),
  'itr-bs': () => ({ route: 'itr', tab: 'statements', sheet: GDUE ? 'bs' : null }),
  'itr-update': () => ({ route: 'itr', sheet: GDUE ? 'add' : null }),
  'itr-due': () => ({ route: 'itr', ...(GDUE ? { idue: 'due', fy: YEARS[1] } : {}) }),
  'itr-over': () => ({ route: 'itr', ...(GDUE ? { idue: 'over', fy: YEARS[1] } : {}) }),
  'itr-done': () => ({ route: 'itr', ...(GDUE ? { sheet: 'add', iup: new Set([YEARS[0]]), gu: { ...itNew(YEARS[0]), step: 'done' } } : {}) }),
  'itr-fail': () => ({ route: 'itr', ...(GDUE ? { sheet: 'add', gu: { ...itNew(YEARS[0]), step: 'fail' } } : {}) }),
  'itr-download': () => ({ route: 'itr', sheet: 'dl' }),
  'itr-ratios': () => ({ route: 'itr', tab: 'ratios' }),
  'itr-rall': () => ({ route: 'itr', tab: 'ratios', sheet: GDUE ? 'rall' : null }),
  'itr-ratio': () => ({ route: 'itr', tab: 'ratios', sheet: 'ratio', ratio: 'deb' }),
  'itr-year': () => ({ route: 'itr', sheet: 'year' }),
  'itr-first': () => ({ route: 'itr', fy: YEARS[YEARS.length - 1] }),
  'itr-none': () => ({ route: 'itr', has: false }),
  'itr-add': () => ({ route: 'itr', has: false, sheet: 'add' }),
  'itr-reading': () => ({ route: 'itr', has: false, sheet: 'add', ...(GDUE ? { gu: { ...itNew(YEARS[0]), step: 'get', n: 0 } } : { add: 'pdf', reading: 0 }) }),
  'itr-loading': () => ({ route: 'itr', ui: 'loading' }),
  'itr-error': () => ({ route: 'itr', ui: 'error' }),
  'itr-offline': () => ({ route: 'itr', ui: 'offline' }),
  analytics: () => ({ route: 'analytics' }),
  bmr: () => ({ route: 'bmr' }),
  // SWOT on BMR insights, four layouts to compare (24 Dec: keep them all). The pick holds while you move around.
  ...Object.fromEntries(['boxes', 'decks', 'one', 'turn'].map((v) => [`swot-${v}`, () => ({ route: 'bmr', swv: v, swJump: true })])),
  'bmr-stale': () => ({ route: 'bmr', stale: true, ...(GDUE ? { bdue: 'over' } : {}) }), // desktop: a record out of date shows on its tile
  swot: () => ({ route: 'swot' }),
  gst: () => ({ route: 'gst' }),
  'gst-gadd': () => ({ route: 'gst', sheet: GDUE ? 'gadd' : null }),
  'gst-gotp': () => ({ route: 'gst', sheet: GDUE ? 'gadd' : null, gu: { st: 'Gujarat', step: 'otp', user: GUSER.Gujarat, otp: '' } }),
  'gst-gone': () => ({ route: 'gst', sheet: GDUE ? 'gadd' : null, gup: new Set(['Gujarat']), gu: { st: 'Gujarat', step: 'done' } }),
  'gst-gfail': () => ({ route: 'gst', sheet: GDUE ? 'gadd' : null, gu: { st: 'Gujarat', step: 'fail', user: GUSER.Gujarat, otp: '' } }),
  'gst-link': () => ({ route: 'gst', sheet: GDUE ? 'gadd' : null, gu: lkNew([]) }),
  'gst-lotp': () => ({ route: 'gst', sheet: GDUE ? 'gadd' : null, gu: { ...lkNew([]), step: 'otp', user: 'ratanfabrics_ka' } }),
  'gst-linked': () => ({ route: 'gst', sheet: GDUE ? 'gadd' : null, glink: ['Karnataka'], gup: new Set(['Karnataka']), gu: { ...lkNew([]), step: 'done' } }),
  'gst-lfail': () => ({ route: 'gst', sheet: GDUE ? 'gadd' : null, gu: { ...lkNew([]), step: 'fail', user: 'ratanfabrics_ka' } }),
  'gst-ready': () => ({ route: 'gst', gdue: 'ready' }),
  'gst-over': () => ({ route: 'gst', gdue: 'over' }),
  'gst-added': () => ({ route: 'gst', gadd: true }),
  'gst-gstin': () => ({ route: 'gst', sheet: 'gstin' }),
  'gst-gfy': () => ({ route: 'gst', sheet: 'gfy' }),
  'gst-metrics': () => ({ route: 'gst', sheet: 'metrics', mdraft: ['avg', 'exports', 'invoices'] }),
  'gst-series': () => ({ route: 'gst', sheet: 'series' }),
  'gst-buyers': () => ({ route: 'gst', sheet: 'buyers' }),
  'gst-suppliers': () => ({ route: 'gst', sheet: 'suppliers' }),
  'gst-trade': () => ({ route: 'gst', sheet: 'trade' }),
  'gst-itc': () => ({ route: 'gst', gtab: 'itc' }),
  'gst-bytype': () => ({ route: 'gst', gtab: 'itc', sheet: 'bytype' }),
  'gst-uncl': () => ({ route: 'gst', gtab: 'itc', sheet: 'uncl' }),
  'gst-rev': () => ({ route: 'gst', gtab: 'itc', sheet: 'rev' }),
  'gst-comp': () => ({ route: 'gst', gtab: 'comp' }),
  'gst-howscore': () => ({ route: 'gst', gtab: 'comp', sheet: 'howscore' }),
  'gst-filing': () => ({ route: 'gst', gtab: 'comp', sheet: 'filing' }),
  'gst-diffs': () => ({ route: 'gst', gtab: 'comp', sheet: 'diffs' }),
  'gst-pay': () => ({ route: 'gst', gtab: 'comp', sheet: 'pay' }),
  'gst-lcr': () => ({ route: 'gst', gtab: 'comp', sheet: GDUE ? 'lcr' : null }),
  'gst-lcash': () => ({ route: 'gst', gtab: 'comp', sheet: GDUE ? 'lcash' : null }),
  bank: () => ({ route: 'bank' }),
  'bank-acct': () => ({ route: 'bank', sheet: 'acct' }),
  'bank-per': () => ({ route: 'bank', sheet: 'per' }),
  'bank-cash': () => ({ route: 'bank', sheet: 'cash' }),
  'bank-bmoney': () => ({ route: 'bank', sheet: 'bmoney' }),
  'bank-bbal': () => ({ route: 'bank', sheet: 'bbal' }),
  'bank-bchq': () => ({ route: 'bank', sheet: 'bchq' }),
  'bank-stale': () => ({ route: 'bank', ...(GDUE ? { bdue: 'over' } : { stale: true }) }),
  'bank-ready': () => ({ route: 'bank', bdue: 'ready' }),
  'bank-update': () => ({ route: 'bank', ...(GDUE ? { sheet: 'bup', gu: bkNew() } : { stale: true, sheet: 'update' }) }),
  'bank-pdf': () => ({ route: 'bank', ...(GDUE ? { sheet: 'bup', gu: { ...bkNew(), how: 'pdf', step: 'in' } } : {}) }),
  'bank-otp': () => ({ route: 'bank', ...(GDUE ? { sheet: 'bup', gu: { ...bkNew(), step: 'otp' } } : {}) }),
  'bank-done': () => ({ route: 'bank', ...(GDUE ? { sheet: 'bup', bin: true, gu: { ...bkNew(), step: 'done' } } : {}) }),
  'bank-fail': () => ({ route: 'bank', ...(GDUE ? { sheet: 'bup', gu: { ...bkNew(), step: 'fail' } } : {}) }),
  'bank-added': () => ({ route: 'bank', bin: true }),
  'bank-link': () => ({ route: 'bank', ...(GDUE ? { sheet: 'bup', gu: bkNew(true) } : {}) }),
  'bank-found': () => ({ route: 'bank', ...(GDUE ? { sheet: 'bup', gu: { ...bkNew(true), step: 'found' } } : {}) }),
  'bank-linked': () => ({ route: 'bank', ...(GDUE ? { sheet: 'bup', blink: ['hdfc'], gu: { ...bkNew(true), step: 'done' } } : {}) }),
  'bank-loading': () => ({ route: 'bank', ui: 'loading' }),
};
// a desktop picker is a popover, not a sheet: the step it stands for is still marked
const currentJump = () => { if (!S.dpop) return jump0(); const t = S.sheet; S.sheet = S.dpop; const r = jump0(); S.sheet = t; return r; };
const jump0 = () => {
  if (S.route === 'home') return S.ui === 'loading' ? 'biz-loading' : 'business';
  if (GDUE && S.route === 'bmr' && S.swJump) return `swot-${S.swv}`;
  if (S.route === 'bmr' && S.swotAll) return 'swot';
  if (S.route === 'bmr' && S.stale) return 'bmr-stale';
  if (['analytics', 'bmr', 'swot'].includes(S.route)) return S.route;
  if (S.route === 'gst') return S.sheet ? (S.sheet === 'gadd' && (S.gu?.link ? { pick: 'gst-link', otp: 'gst-lotp', done: 'gst-linked', fail: 'gst-lfail' } : { otp: 'gst-gotp', done: 'gst-gone', fail: 'gst-gfail' })[S.gu?.step]) || `gst-${S.sheet}` : S.gtab === 'sales' ? (GDUE && S.gadd ? 'gst-added' : GDUE && S.gdue !== 'due' ? `gst-${S.gdue}` : 'gst') : `gst-${S.gtab}`;
  if (S.route === 'bank' && S.sheet === 'bup') { const g = S.gu || {}; return g.link ? { found: 'bank-found', done: 'bank-linked' }[g.step] || 'bank-link' : { otp: 'bank-otp', done: 'bank-done', fail: 'bank-fail' }[g.step] || (g.step === 'in' && g.how === 'pdf' ? 'bank-pdf' : 'bank-update'); }
  if (S.route === 'bank' && GDUE && !S.sheet && S.ui !== 'loading') return S.bin ? 'bank-added' : { ready: 'bank-ready', over: 'bank-stale' }[S.bdue] || 'bank';
  if (S.route === 'itr' && GDUE && S.sheet === 'add' && S.gu) { const k = { get: 'itr-reading', done: 'itr-done', fail: 'itr-fail' }[S.gu.step]; if (k) return k; }
  if (S.route === 'itr' && GDUE && S.has && S.idue && !S.sheet) return `itr-${S.idue}`;
  if (S.route === 'bank') return S.ui === 'loading' ? 'bank-loading' : S.sheet ? `bank-${S.sheet}` : S.stale ? 'bank-stale' : 'bank';
  if (!S.has) return S.sheet === 'add' ? (S.add ? 'itr-reading' : 'itr-add') : 'itr-none';
  if (S.ui !== 'default') return `itr-${S.ui}`;
  if (S.sheet === 'year') return 'itr-year';
  if (S.sheet === 'ratio') return 'itr-ratio';
  if (GDUE && ['pnl', 'bs', 'rall'].includes(S.sheet)) return `itr-${S.sheet}`;
  if (GDUE && S.sheet === 'add') return 'itr-update';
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
const btn = (label, act, o = {}) => ui.button({ label, size: o.size || 'md', variant: o.variant || 'primary', iconLeft: o.iconLeft, iconRight: o.iconRight, block: o.block, className: o.className, disabled: o.disabled, attrs: { 'data-act': act, ...(o.attrs || {}) } });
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
  gst: { label: 'GST returns', items: [['g-sales', 'Sales', 'chart-square'], ['g-itc', 'ITC', 'wallet-money'], ['g-comp', 'Compliance', 'shield-check']] },
  itr: { label: 'Income tax return', items: [['t-overview', 'Overview', 'chart-square'], ['t-ratios', 'Ratios', 'chart-2'], ['t-statements', 'Statements', 'document-text']] },
};
const navbar = (kind, cur) => { const n = NAVS[kind]; const at = n.items.findIndex(([r]) => r === cur);
  return `<div class="fnav-fade" aria-hidden="true"></div><nav class="fnav glass-nav" data-nav="${kind}" data-at="${at}" style="--at:${at}" aria-label="${n.label}"><span class="fnav__blob" aria-hidden="true"></span><div class="fnav__items">${n.items.map(([r, l, i]) => `<button type="button" data-act="nav" data-to="${r}"${r === cur ? ' aria-current="page"' : ''}>${icon(r === cur ? `${i}-bold` : i, 20)}<span>${l}</span></button>`).join('')}</div></nav>`; };
const offline = () => (S.ui === 'offline' ? `<div class="section biz-offline">${ui.banner({ tone: 'warning', title: 'You’re offline', body: 'Showing your return as it was at 9:41 am. We’ll refresh when you’re back online.' })}</div>` : '');
const errorBlock = (what, act) => `<div class="state"><span class="state__icon state__icon--err">${icon('danger-circle', 28)}</span><h2>Couldn’t load ${what}</h2><p>Check your connection and try again. Your records are safe.</p>${btn('Try again', act, { variant: 'secondary' })}</div>`;
const bmrBig = () => `<div class="bmr biz-kyb__bmr" role="img" aria-label="BMR 1, excellent"><span class="bmr__badge"><span class="bmr__crop bmr__crop--col"><img src="${FH('bmr/hex.webp')}" alt=""></span><img class="bmr__n" src="${FH('bmr/1.svg')}" alt=""><span class="bmr__w">BMR</span></span><span class="bmr__pill">Excellent</span></div>`;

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
  CHARTS[id] = { labels, a, b, names, tip: !!o.tip, inset: o.inset || 0, figs: o.figs || null, w: o.w || 350, h: o.h || 0, fit: !!o.fit };
  const W = o.w || 350; const H = o.h || (o.tip ? 184 : 140); const top = o.tip ? 72 : 20; const bot = 32; const ins = o.inset || 0;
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
// A chart's legend: always under the chart (Shreya, 24 Dec)
const chartKey = (...k) => `<p class="biz-ckey">${k.map(([tone, l]) => `<span><i class="biz-dot biz-dot--${tone}"></i>${l}</span>`).join('')}</p>`;
const legend = (tone, label, fig) => `<div class="biz-fig"><span class="biz-fig__l">${tone ? `<i class="biz-dot biz-dot--${tone}"></i>` : ''}${label}</span><b>${fig}</b></div>`;
// When a record was last read, under its figure, with the way to update it (mobile; desktop says it under the page title)
const readOn = (date, act = '', label = '') => `<p class="biz-head__up">Updated ${date}${act ? `<button type="button" class="biz-head__pick is-up" data-act="${act}" aria-label="${label}">Update</button>` : ''}</p>`;
const look = (ic, text, act, label = 'Review') => `<div class="biz-look">${icon(ic, 16)}<span class="grow">${text}</span><button type="button" class="biz-look__btn" data-act="${act}">${label}</button></div>`;
const recHead = (title, sub, act, meta = '') => `<div class="biz-rec__head"><span class="grow"><h3 class="biz-rec__t">${title}</h3>${sub ? `<span class="biz-rec__p">${sub}</span>` : ''}${meta ? `<span class="biz-rec__m">${meta}</span>` : ''}</span><button type="button" class="biz-go" data-act="${act}" aria-label="Open ${title}">${icon('alt-arrow-right', 16)}</button></div>`;
// A figure with its change on last year, as the KYB home draws it: a double arrow, the %, "from FY 24-25"
// The change on last year, as one small pill: arrow and whole % (Shreya, 18 Dec, option A: "heavy subtext and labels")
const trend = (d, vs) => `<span class="tag ${d >= 0 ? 'tag--success' : 'tag--warning'} biz-tag" aria-label="${d >= 0 ? 'Up' : 'Down'} ${Math.round(Math.abs(d))}% from ${vs}">${icon('arrow-up', 12).replace('class="icon"', `class="icon ${d >= 0 ? '' : 'is-down'}"`)}${Math.round(Math.abs(d))}%</span>`;
// The change on last year as the KYB home frame draws it (Shreya, 18 Dec, 1367:30141): double arrow and % in green
// (or amber when it fell), then "from FY 24-25" in grey
const vsLast = (d, vs) => { const v = Math.abs(d).toFixed(1).replace(/\.0$/, ''); return `<span class="biz-vs ${d >= 0 ? 'is-up' : 'is-down'}" aria-label="${d >= 0 ? 'Up' : 'Down'} ${v}% from ${vs}">${icon(d >= 0 ? 'double-alt-arrow-up' : 'double-alt-arrow-down', 14)}<b>${v}%</b><span>from ${vs}</span></span>`; };
const kv = (label, fig, extra = '') => `<div class="biz-kv">${label ? `<span class="biz-kv__l">${label}</span>` : ''}<span class="biz-kv__row"><b>${fig}</b>${extra}</span></div>`;
// AI Mitra's read keeps its weight: the card's one sentence, full size, in the teal-to-blue sheen
const insight = (t, id = '') => `<p class="biz-insight"${id ? ` data-ins="${id}"` : ''}>${t}</p>`;
// A row of slides that swipes (Sanchari, 18 Dec: "not even scrolling"): drag or swipe, or tap a dot; "1 of 3" and the
// dots under them say where you are. key names the state field that remembers the slide (S.read, S.bread).
const swipe = (key, slides, label) => `<div class="biz-swipe" data-swipe="${key}" role="group" aria-roledescription="carousel" aria-label="${label}">
    <div class="biz-swipe__track">${slides.map((sl, i) => `<div class="biz-swipe__slide" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">${sl}</div>`).join('')}</div>
    <div class="biz-pager"><span class="biz-pager__n" aria-hidden="true">${S[key] + 1} of ${slides.length}</span><span class="biz-pager__dots">${slides.map((_, i) => `<button type="button" class="${i === S[key] ? 'is-on' : ''}" data-act="swipe-to" data-i="${i}" aria-label="Show ${i + 1} of ${slides.length}"></button>`).join('')}</span></div></div>`;
// GST's three reads, side by side; the dots say where you are
// Each account's share of the money, and which months it has. What isn't in is left out of every total, on every page, until it's added
const SHARE = { sbi: 0.7, bob: 0.3, hdfc: 0.04 };
const acctIds = () => ['sbi', 'bob', ...S.blink];
const isIn = (id, i) => !(id === 'bob' && i === 5 && bobDue());
const bankSum = (arr, ids = acctIds()) => arr.map((v, i) => sum(ids.filter((id) => isIn(id, i)).map((id) => v * SHARE[id])));
const QTR = { get inn() { return sum(bankSum(BANK.inn).slice(3)); }, get out() { return sum(bankSum(BANK.out).slice(3)); } }; // Sep to Nov
const RECS = {
  analytics: () => `<article class="ccard biz-rec biz-rec--entry" style="--i:0">${recHead('Analytics', 'See sales, profit, and cash flow', 'open-analytics')}<p class="biz-rec__m">Updated 10 Dec 2026</p></article>`,
  gst: (L) => `<article class="ccard biz-rec" style="--i:1">${recHead('GST returns', 'FY 2025-26', 'open-gst')}<hr class="biz-rule">
      <div class="biz-rec__body">${L ? `${kv('Total sales', sk('120px', 28))}${sk('100%', 44)}` : swipe('read', HOME_GST.map(([l, fig, tr, t, id]) => `${kv(l, fig(), tr())}${insight(t(), id)}`), 'GST returns')}</div>
      ${L || !LATE_N ? '' : look('alarm', `${LATE_N} returns filed late`, 'look-late')}</article>`,
  itr: (L) => { const d = pct(NOW.rev, PREV.rev);
    return `<article class="ccard biz-rec" style="--i:2">${recHead('Income Tax Returns', full(YEARS[0]), 'open-itr')}<hr class="biz-rule">
      <div class="biz-rec__body">${kv('Revenue', L ? sk('120px', 28) : crore(NOW.rev), L ? '' : vsLast(d, short(YEARS[1])))}
      ${L ? sk('100%', 44) : insight(`You kept ₹${(NOW.pat / NOW.rev * 100).toFixed(2)} in profit after tax for every ₹100 of revenue.`, 'itr0')}</div></article>`; },
  bank: (L) => `<article class="ccard biz-rec biz-rec--look" style="--i:3">${recHead('Bank Statements', 'Latest quarter', 'open-bank')}<hr class="biz-rule">
      <div class="biz-rec__body"><div class="biz-kvs">${kv('Credit', L ? sk('96px', 28) : crore(QTR.inn))}${kv('Debit', L ? sk('96px', 28) : crore(QTR.out))}</div>
      ${L ? sk('100%', 44) : insight(`You received ${lakh(QTR.inn - QTR.out)} more than you paid out this quarter.`, 'bank3')}</div>
</article>`,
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
      <div class="section biz-swotentry"><article class="ccard biz-rec biz-rec--entry">${recHead('SWOT analysis', 'What’s working, what needs fixing', 'open-swot')}</article></div>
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
  if (!P) return 'This is your oldest return on MSME47, so there’s no earlier year to compare with.';
  if (S.fy === YEARS[0]) return 'Revenue grew 12%, but net profit fell. Material and interest costs rose faster than revenue.';
  const d = pct(B.rev, P.rev); const kept = B.pat >= P.pat;
  return `Revenue ${d >= 0 ? 'grew' : 'fell'} ${Math.abs(d).toFixed(0)}% from ${short(prevOf(S.fy))}, ${(d >= 0) === kept ? 'and' : 'but'} net profit ${kept ? 'rose' : 'fell'}${(d >= 0) === kept ? ' too' : ''}.`;
}
function hero(B, P, loading) {
  return `<div class="biz-head">
      <p class="biz-head__l">Total revenue</p>
      <button type="button" class="biz-head__pick" data-act="year" aria-haspopup="dialog" aria-label="Financial year ${S.fy}. Change"><span>${full(S.fy)}</span>${icon('alt-arrow-down', 16)}</button>
      <p class="biz-head__fig" ${loading ? '' : `data-count="${B.rev}"`}>${loading ? sk('200px', 40) : crore(B.rev)}</p>
      ${loading ? '' : readOn(S.iup.has(S.fy) ? 'today' : B.filed, S.fy === YEARS[0] ? 'add-open' : '', 'Update your ITR')}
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
const BS = [['head', 'What your business owns'], ['row', 'Cash', 'cash'], ['row', 'Money buyers owe you', 'debtors'], ['row', 'Stock', 'stock'], ['row', 'Other short-term assets', 'oca'], ['row', 'Machines and buildings', 'fa'], ['sub', 'Everything it owns', 'ta', 'Total assets'],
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
      <div class="biz-figs">${legend('', 'Operating profit', lakh(B.ebitda))}${legend('', 'Net profit', lakh(B.pat))}</div>
      ${areaChart('itr', ys.map(short), books.map((x) => x.ebitda), books.map((x) => x.pat), i, ['Operating profit', 'Net profit'], { tip: true, inset: 12 })}${chartKey(['a', 'Operating profit'], ['b', 'Net profit'])}
      ${S.fy === YEARS[0] ? ask('Why did my profit fall?') : ''}
    </div>`;
}
// Year on year, from OPL's ITR screen (restored 17 Dec). Change bars (Shreya, 18 Dec, option B) on one shared % scale
// from a centre mark: right and green when it grew, left and amber when it fell. Since 18 Dec each figure is its own
// card in a 2 by 2 grid, for breathing room ("The VD is good, but overall needs some breathing room").
const YOY = [['rev', 'graph-up', 'Revenue'], ['ebitda', 'chart-2', 'Operating profit (EBITDA)'], ['pat', 'money-bag-rupee', 'Net profit'], ['cash', 'wallet-money', 'Balance']];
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
const CASH = { dep: [1.2, 1.4, 1.1, 1.5, 1.6, 1.3], wd: [1.0, 1.1, 1.0, 1.2, 1.4, 1.2] };
const ACCTS = {
  all: { name: 'All accounts', sub: 'SBI and Bank of Baroda together', chip: 'All accounts' },
  sbi: { name: 'State Bank of India', sub: 'Current account ••4821', chip: 'SBI ••4821', logo: 'sbi.png', bounces: true },
  bob: { name: 'Bank of Baroda', sub: 'Current account ••0937', chip: 'BoB ••0937', logo: 'bob.png' },
};
const HDFC = { name: 'HDFC Bank', sub: 'Current account ••6897', chip: 'HDFC ••6897', logo: 'hdfc.svg' }; // the one Add account finds
function syncBank() {
  if (S.blink.includes('hdfc')) ACCTS.hdfc = HDFC; else delete ACCTS.hdfc;
  ACCTS.all.sub = S.blink.length ? `${acctIds().length} accounts together` : 'SBI and Bank of Baroda together';
  SWOT[3][3][4] = `Your bank deposits are ${lakh(GVB.b - GVB.g)} above the sales you reported in ${GVB.n} months.`;
}
// Twelve months for the longer periods, and what OPL's own page shows that ours didn't (their Bank Statement Analysis, 24 Dec):
// how many payments, the largest one in, and the highest and lowest balance of each month. The last six months are BANK, BAL,
// CHQ and CASH as before; the six before them are only here. Stand-in figures until OPL shares the data.
const BK12 = {
  inn: [34.1, 36.9, 35.6, 28.8, 33.9, 35.2, ...BANK.inn], out: [33.0, 35.4, 34.6, 30.2, 32.6, 34.0, ...BANK.out],
  bal: [5.2, 5.7, 6.1, 4.9, 5.1, 5.3, ...BAL], hi: [9.3, 9.9, 10.5, 8.6, 9.0, 9.4, 9.8, 10.4, 10.1, 11.6, 12.2, 10.7], lo: [1.9, 2.4, 2.6, 1.4, 1.8, 2.0, 2.1, 2.6, 2.3, 2.9, 3.1, 0.6],
  nin: [36, 39, 37, 31, 35, 38, 38, 41, 39, 44, 46, 40], nout: [48, 51, 50, 44, 47, 51, 52, 55, 53, 58, 61, 54], top: [6.0, 6.6, 6.3, 5.1, 6.1, 6.4, 6.6, 7.0, 6.7, 7.3, 8.2, 7.6],
  got: [17, 19, 18, 16, 17, 19, ...CHQ.got], bad: [0, 0, 0, 0, 0, 0, ...CHQ.bounced], dep: [1.1, 1.3, 1.2, 1.0, 1.2, 1.3, ...CASH.dep], wd: [1.0, 1.1, 1.1, 1.2, 1.0, 1.1, ...CASH.wd],
};
// How far each month is from the same month last year, in % (Shreya, 24 Dec: "bring in some nuance of high or low amounts"). Credits
// follow the 12% growth in sales, debits grew a little faster, so the balance fell 8%, as AI Mitra says. Stand-in, like the rest.
const BK_LY = { inn: [11, 12, 12, 11, 12, 12, 12, 12, 11, 12, 13, 12], out: [11.8, 12.6, 12.4, 12, 12.7, 12.8, 12.8, 13, 11.8, 12.7, 13.9, 13], bal: [-7, -7, -8, -9, -8, -8, -8, -8, -7, -7, -8, -9] };
const TOP_OF = { sbi: 1, bob: 0.42, hdfc: 0.08 }; // the largest payment in, account by account
// from and to count into MONTHS (Dec 2025 to Nov 2026)
// Two groups, each said one way (Shreya, 24 Dec: "poor data grouping"): recent spans with their dates, then the quarters, newest
// first, as Q1 to Q4 ("people understand faster"). label is the row, sub sits beside it, chip is what the picker shows, long is the dates in full.
const PERIODS = {
  3: { label: 'Last 3 months', sub: 'Sep to Nov', long: 'Sep to Nov 2026', from: 9, to: 12 }, 6: { label: 'Last 6 months', sub: 'Jun to Nov', long: 'Jun to Nov 2026', from: 6, to: 12 },
  12: { label: 'Last 12 months', sub: 'Dec 2025 to Nov 2026', long: 'Dec 2025 to Nov 2026', from: 0, to: 12 },
  8: { label: 'FY 2026-27', sub: 'Apr to Nov', long: 'Apr to Nov 2026', from: 4, to: 12 }, 1: { label: 'Q1', sub: 'Apr to Jun', chip: 'Q1 · Apr to Jun', long: 'Apr to Jun 2026', from: 4, to: 7 },
  2: { label: 'Q2', sub: 'Jul to Sep', chip: 'Q2 · Jul to Sep', long: 'Jul to Sep 2026', from: 7, to: 10 }, 10: { label: 'Q3', sub: 'Oct to Nov', chip: 'Q3 · Oct to Nov', long: 'Oct to Nov 2026', from: 10, to: 12 },
  4: { label: 'Q4', sub: 'Jan to Mar, FY 2025-26', chip: 'Q4 · Jan to Mar', long: 'Jan to Mar 2026', from: 1, to: 4 },
};
const PER_G = [['Recent', [3, 6, 12, 8]], ['Quarters', [10, 2, 1, 4]]];
const perIn = (n) => PERIODS[n].to - PERIODS[n].from - (S.acct === 'bob' && bobDue() && PERIODS[n].to === 12 ? 1 : 0); // months this account has in it
const PER_IDS = () => PER_G.flatMap(([, ids]) => ids).filter((n) => perIn(n) > 1 && (S.acct !== 'hdfc' || PERIODS[n].from > 5)); // HDFC Bank is read for 6 months only
const perMenu = () => PER_G.map(([g, ids]) => [g, ids.filter((n) => PER_IDS().includes(n)).map((n) => [n, PERIODS[n].label, PERIODS[n].sub || ''])]).filter(([, list]) => list.length);
const perLast = () => PERIODS[S.per].to - PERIODS[S.per].from - 1;
const perSay = () => PERIODS[S.per].long;
// whole numbers that still add up to their total
const ints = (arr) => { let c = 0; return arr.map((v) => { const was = Math.round(c); c += v; return Math.round(c) - was; }); };
function bankView() {
  const a = ACCTS[S.acct]; const all = S.acct === 'all'; const ids = all ? acctIds() : [S.acct]; const { from, to } = PERIODS[S.per]; const nov = to === 12;
  const lone = S.acct === 'bob' && bobDue() && nov; const part = all && bobDue() && nov; // November not in: the account stops at October; all accounts show the others'
  const at = MONTHS.map((_, i) => i).slice(from, lone ? to - 1 : to); const has = (id, i) => (id !== 'hdfc' || i > 5) && isIn(id, i - 6);
  const cut = (arr) => at.map((i) => sum(ids.filter((id) => has(id, i)).map((id) => arr[i] * SHARE[id]))); const months = at.map((i) => MONTHS[i]);
  const inn = cut(BK12.inn); const out = cut(BK12.out); const bal = cut(BK12.bal);
  // each account's average is over the months it has
  const avg = sum(ids.map((id) => { const v = at.filter((i) => has(id, i)).map((i) => BK12.bal[i] * SHARE[id]); return sum(v) / v.length; }));
  // the change from the same months last year, like for like: only the accounts and months that are in. HDFC Bank has no last year yet
  const old = ids.filter((id) => id !== 'hdfc'); const both = (k) => [false, true].map((ly) => (id) => at.filter((i) => has(id, i)).map((i) => (BK12[k][i] / (ly ? 1 + BK_LY[k][i] / 100 : 1)) * SHARE[id]));
  const [[i1, i0], [o1, o0]] = ['inn', 'out'].map((k) => both(k).map((f) => sum(old.flatMap(f)))); const [b1, b0] = both('bal').map((f) => sum(old.map((id) => sum(f(id)) / f(id).length)));
  const vs = old.length ? { inn: pct(i1, i0), out: pct(o1, o0), net: pct(i1 - o1, i0 - o0), avg: pct(b1, b0) } : null;
  const whole = part ? bal.slice(0, -1) : bal; const span = `${months[0]}${from ? '' : ' 2025'} to ${months[months.length - 1]}`;
  const issued = ints(cut(BK12.got)); const bad = at.map((i) => (all || a.bounces ? BK12.bad[i] : 0)); const got = sum(issued); const bounced = sum(bad);
  const nin = ints(cut(BK12.nin)); const nout = ints(cut(BK12.nout)); const top = at.map((i) => Math.max(...ids.filter((id) => has(id, i)).map((id) => BK12.top[i] * TOP_OF[id])));
  return { a, months, inn, out, bal, whole, avg, vs, part, span, got, bounced, issued, bad, nin, nout, top, hi: cut(BK12.hi), lo: cut(BK12.lo), dep: cut(BK12.dep), wd: cut(BK12.wd), In: sum(inn), Out: sum(out) };
}
// The figures under the page's charts, month by month: one table each, with a PDF to keep
const peak = (arr, n, f = Math.max) => { const v = f(...arr.slice(0, n)); return [arr.indexOf(v), v]; };
const perPay = (lakhs, n) => rupees(Math.round((lakhs * 1e5) / n / 10) * 10);
const lakhS = (v) => (v < 0.1 ? rupees(Math.round(v * 1e3) * 100) : lakh(v)); // a small account's ₹2,400 is not ₹0.0 Lakh
const BTAB = {
  bmoney: (V) => ['Monthly cash flow', [['By month', ['Money credited', 'Money debited'], V.months.map((m, i) => [m, [lakh(V.inn[i]), lakh(V.out[i])]]), ['Total', [money(V.In), money(V.Out)]]],
    ['Payments received', ['Number', 'Average', 'Largest'], V.months.map((m, i) => [m, [V.nin[i], perPay(V.inn[i], V.nin[i]), lakh(V.top[i])]]), ['Total', [sum(V.nin), perPay(V.In, sum(V.nin)), lakh(Math.max(...V.top))]]],
    ['Payments made', ['Number', 'Average'], V.months.map((m, i) => [m, [V.nout[i], perPay(V.out[i], V.nout[i])]]), ['Total', [sum(V.nout), perPay(V.Out, sum(V.nout))]]]]],
  bbal: (V) => ['Bank balance', [['By month', ['Highest', 'Average', 'Lowest'], V.months.map((m, i) => [m, [lakhS(V.hi[i]), lakhS(V.bal[i]), lakhS(V.lo[i])]])]]],
  bchq: (V) => ['Cheques', [['By month', ['Issued', 'Insufficient funds', 'Technical issue'], V.months.map((m, i) => [m, [V.issued[i], V.bad[i] || 'None', 'None']]), ['Total', [V.got, V.bounced || 'None', 'None']]]]],
  cash: (V) => ['Cash transactions', [['By month', ['Deposited', 'Withdrawn'], V.months.map((m, i) => [m, [lakhS(V.dep[i]), lakhS(V.wd[i])]]), ['Total', [lakhS(sum(V.dep)), lakhS(sum(V.wd))]]]]],
};
const btabSheet = (id) => { const [t, parts] = BTAB[id](bankView());
  return `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">${t}</h2><p>${ACCTS[S.acct].chip}, ${perSay()}</p>${closeX()}</div>
    ${parts.map(([h, cols, list, foot]) => `<section class="biz-btab">${parts.length > 1 ? `<h3>${h}</h3>` : ''}<table><thead><tr><th scope="col">Month</th>${cols.map((c) => `<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${[...list, ...(foot ? [foot] : [])].map(([l, vs]) => `<tr class="${foot && l === foot[0] ? 'is-tot' : ''}"><th scope="row">${l}</th>${vs.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`).join('')}
    ${btn('Download PDF', 'dl', { variant: 'secondary', iconLeft: 'download-minimalistic', attrs: { 'data-id': id } })}`; };
// Where the money went, largest first (Shreya, 24 Dec, instead of payment counts and then days of cash, which felt gimmicky). It adds up to
// Money out. EMIs are My loans' own, from SBI, for the months each was paid; the rest follows the return's costs. Stand-in until OPL shares the data.
const EMI_IN = MONTHS.map((_, i) => (i > 2 ? 0.65171 : 0) + (i > 9 ? 0.49843 : 0)); // term loan since March, working capital loan since October
const WENT = [['Suppliers', 0.76], ['Power and job work', 0.105], ['Wages', 0.062]];
const went = (V) => { const r1 = (v) => Math.round(v * 10) / 10; const { from, to } = PERIODS[S.per]; const emi = ['all', 'sbi'].includes(S.acct) ? sum(EMI_IN.slice(from, to)) : 0; const rest = V.Out - emi;
  const list = [...WENT.map(([l, k]) => [l, rest * k]), ...(emi ? [['Loan EMIs', emi]] : [])]; const r = V.Out < 5 ? (v) => v : r1; const top = list.map(([l, v]) => [l, r(v)]);
  return [...top, ['Taxes and other', r(V.Out) - sum(top.map(([, v]) => v))]]; };
const wentCard = (V) => { const list = went(V); return `<span class="biz-split biz-went" aria-hidden="true">${list.map(([, v], i) => `<i class="is-w${i}" style="--w:${((v / V.Out) * 100).toFixed(1)}%"></i>`).join('')}</span>
  ${rows(list.map(([l, v], i) => [`<i class="biz-dot biz-dot--w${i}"></i>${l}`, v >= 100 ? money(v) : lakhS(v)]))}`; };
// AI Mitra's read: bounced cheques come first when there are any (Shreya, 24 Dec); if not, whether more came in than went out
const bankRead = (V) => { const left = V.In - V.Out;
  return V.bounced ? `${V.bounced} cheques bounced in November due to low balance.` : left >= 0 ? `${lakh(left)} more was credited than debited.` : `${lakh(-left)} more was debited than credited.`; };
const rows = (list) => `<ul class="biz-rows">${list.map(([l, v, cls = '']) => `<li class="${cls}"><span>${l}</span><b>${v}</b></li>`).join('')}</ul>`;
function bankScreen() {
  const loading = S.ui === 'loading'; const V = bankView(); const left = V.In - V.Out; const p = PERIODS[S.per];
  const read = bankRead(V);
  const pick = Math.min(S.pick.bank, V.months.length - 1);
  const [hiAt, balHi] = peak(V.hi, V.months.length); const [loAt, balLo] = peak(V.lo, V.months.length, Math.min);
  const chq = `<div class="section" id="bank-chq">
          <h2 class="section__title">${V.bounced ? 'Cheques bounced' : 'Cheques issued'}</h2>
          <div class="ccard biz-rec">${V.bounced ? kv('', `<span class="is-watch">${V.bounced}</span>`, `<span class="biz-of">of ${V.got} you issued</span>`) : kv('', V.got, '<span class="biz-of">None bounced</span>')}
            <span class="biz-split" aria-hidden="true"><i class="is-bad" style="--w:${((V.bounced / V.got) * 100).toFixed(1)}%"></i><i style="--w:${(((V.got - V.bounced) / V.got) * 100).toFixed(1)}%"></i></span>
            ${rows([...(V.bounced ? [['<i class="biz-dot biz-dot--bad"></i>Insufficient funds', V.bounced], ['<i class="biz-dot biz-dot--off"></i>Technical issue', 'None']] : []), ['<i class="biz-dot biz-dot--ok"></i>Cleared', V.got - V.bounced]])}
            ${btn('View monthly breakdown', 'bank-tab', { variant: 'secondary', block: true, attrs: { 'data-id': 'bchq' } })}</div>
        </div>`;
  const main = S.ui === 'error' ? errorBlock('your bank statements', 'retry') : `
      <div class="biz-head">
        <p class="biz-head__l">Money credited</p>
        <span class="biz-head__picks"><button type="button" class="biz-head__pick" data-act="bank-acct" aria-haspopup="dialog" aria-label="Account: ${V.a.name}. Change"><span>${V.a.chip}</span>${icon('alt-arrow-down', 16)}</button><span class="biz-head__dot" aria-hidden="true"></span><button type="button" class="biz-head__pick" data-act="bank-per" aria-haspopup="dialog" aria-label="Period: ${p.long}. Change"><span>${p.chip || p.label}</span>${icon('alt-arrow-down', 16)}</button></span>
        <p class="biz-head__fig">${loading ? sk('200px', 40) : money(V.In)}</p>
        ${loading || !V.vs ? '' : `<p class="biz-head__vs">${vsLast(V.vs.inn, 'last year')}</p>`}
        ${loading || S.stale ? '' : readOn(S.bin ? 'today' : READ_ON.bank, 'bank-update', 'Update your statements')}
      </div>
      <div class="section"><div class="biz-bubble">${loading ? sk('100%', 48) : `<p class="biz-insight biz-insight--lg">${read}</p>`}</div>
        ${S.stale && !loading ? look('refresh', 'Statements last shared 8 months ago', 'bank-update', 'Update') : ''}</div>
      ${offline()}
      <div class="biz-panel">${loading ? `<div class="section"><div class="ccard">${sk('60%', 16)}${sk('100%', 120)}</div></div>` : `
        <div class="section">
          <h2 class="section__title">Expenses</h2>
          <div class="ccard biz-rec">${wentCard(V)}</div>
        </div>
        <div class="section">
          <h2 class="section__title">Monthly cash flow</h2>
          <div class="ccard biz-rec">
            <div class="biz-figs biz-figs--3">${legend('', 'Money credited', money(V.In))}${legend('', 'Money debited', money(V.Out))}${legend('', 'Net cash flow', `${left >= 0 ? '+' : '−'}${lakh(Math.abs(left))}`)}</div>
            ${areaChart('bank', V.months, V.inn, V.out, pick, ['Money credited', 'Money debited'], { tip: true, inset: 12 })}${chartKey(['a', 'Money credited'], ['b', 'Money debited'])}
            ${btn('View monthly breakdown', 'bank-tab', { variant: 'secondary', block: true, attrs: { 'data-id': 'bmoney' } })}
          </div>
        </div>
        ${chq}
        <div class="section">
          <h2 class="section__title">Bank balance</h2>
          <div class="ccard biz-rec">${kv('Average balance', lakh(V.avg))}
            ${rows([[`Highest in ${FULLM[V.months[hiAt]]}`, lakhS(balHi)], [`Lowest in ${FULLM[V.months[loAt]]}`, lakhS(balLo)]])}
            ${btn('View monthly breakdown', 'bank-tab', { variant: 'secondary', block: true, attrs: { 'data-id': 'bbal' } })}</div>
        </div>
        <div class="section">
          <h2 class="section__title">Cash</h2>
          <div class="ccard biz-rec"><div class="biz-kvs">${kv('Deposited', lakh(sum(V.dep)))}${kv('Withdrawn', lakh(sum(V.wd)))}</div>
            ${btn('View monthly breakdown', 'bank-cash', { variant: 'secondary', block: true })}</div>
        </div>`}</div>`;
  return `<section class="screen biz biz-bank ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">Bank statement analysis</h1></div>${hbtn('bell', 'Notifications')}${help()}</header>
    <div class="body on-sky">${main}<div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${navbar('biz', 'bank')}
  </section>`;
}

// A sheet that lists names with their share, and one that breaks a figure into parts with a bar
const sheetList = (title, sub, list, tone, what) => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">${title}</h2><p>${sub}</p>${closeX()}</div>
    <ul class="biz-pick">${list.map(([n, p], k) => `<li><div class="biz-cashm__r"><span class="biz-rank ${k < 5 ? `is-${tone}` : ''}">${k + 1}</span><span class="grow"><b>${n}</b></span><b>${p}%</b></div></li>`).join('')}</ul>
    <p class="meta biz-sheet__note">Your top 5 ${what} are highlighted. The rest each have under 3%.</p>`;
const panel = (title, sub, bar, items, top = '') => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">${title}</h2><p>${sub}</p>${closeX()}</div>
    ${top}<span class="biz-split" aria-hidden="true">${bar.map(([w, t]) => `<i class="is-${t}" style="--w:${w}%"></i>`).join('')}</span>
    <ul class="biz-pick">${items.map(([t, l, d, v, p]) => (t === '@g' ? `<li class="biz-pick__g">${l}</li>` : `<li><div class="biz-cashm__r"><i class="biz-dot biz-dot--${t}"></i><span class="grow"><b>${l}</b><small>${d}</small></span><span class="biz-vr"><b>${v}</b><small>${p}</small></span></div></li>`)).join('')}</ul>`;
/* ---------------- GST returns ---------------- */
// From the team's Know your business prototype (Intelligence Hub frames: GST - Sales, ITC, Compliance), in our VD and on
// Ratan Fabrics' books, FY 2025-26: sales match the ITR (₹4.18 Crore), the three GSTINs are the ones Subsidies lists.
const FYM = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
// The two filters at the top of GST, a GSTIN and a year, reshape everything under them: money scales by the GSTIN's share
// of the business and the year's size; filings, differences and the score are the GSTIN's own.
const GSTINS = [['Gujarat', '24AAB•••1Z5', 'Monthly'], ['Maharashtra', '27AAB•••1Z3', 'Monthly'], ['Rajasthan', '08AAB•••1Z9', 'Quarterly']];
const GSH = { all: 1, Gujarat: 0.62, Maharashtra: 0.27, Rajasthan: 0.11, Karnataka: 0.06, Delhi: 0.03 };
// On the same PAN but not linked yet (OPL's Add GSTIN: 5 found, 3 linked). S.glink holds the ones linked here; each brings
// its own sales, so the totals grow by its share. Desktop, Clearer sizes only: elsewhere S.glink stays empty.
const GOPEN = [['Karnataka', '29AAB•••1Z1', 'Monthly'], ['Delhi', '07AAB•••1Z6', 'Quarterly']]; const GBASE_N = GSTINS.length;
const gstOpen = (done = S.glink) => GOPEN.filter(([st]) => !done.includes(st));
const syncGstins = () => { GSTINS.length = GBASE_N; GSTINS.push(...GOPEN.filter(([st]) => S.glink.includes(st))); GSH.all = 1 + sum(S.glink.map((st) => GSH[st])); };
const GFYS = {
  '2025-26': { k: 1, growth: 12, all: 92, scores: { Gujarat: 98, Maharashtra: 90, Rajasthan: 78, Karnataka: 95, Delhi: 93 }, unclPrev: 5.1,
    late: { 'Sep:Rajasthan': [6, 300], 'Nov:Maharashtra': [3, 150], 'Dec:Rajasthan': [4, 200] }, diff: { Aug: [30000, 'Gujarat'], Dec: [12000, 'Maharashtra'] } },
  '2024-25': { k: 373.2 / 418, growth: 9, all: 89, scores: { Gujarat: 96, Maharashtra: 88, Rajasthan: 74, Karnataka: 94, Delhi: 92 }, unclPrev: null,
    late: { 'Aug:Gujarat': [1, 50], 'Jun:Rajasthan': [5, 250], 'Dec:Rajasthan': [8, 400], 'Jan:Maharashtra': [2, 100] }, diff: { Mar: [18000, 'Gujarat'] } },
};
const GFYKEYS = Object.keys(GFYS);
const QTR_OF = { Jun: 'Q1, Apr–Jun', Sep: 'Q2, Jul–Sep', Dec: 'Q3, Oct–Dec', Mar: 'Q4, Jan–Mar' };
const nextM = (m) => FYM[(FYM.indexOf(m) + 1) % 12];
const rupees = (n) => `₹${Math.round(n).toLocaleString('en-IN')}`;
let MISS = 0; let PART = 0; let GAPM; let GAP; let GB; let GK; let GFIL; let GYR; let GROWTH; let GFY; let GT; let ITC; let FILINGS; let LATE_N; let FEES; let DIFF; let PAY; let SCORE; let LED;
const yrOf = (i) => +GYR.slice(0, 4) + (i < 9 ? 0 : 1); // the calendar year of the i-th month of the FY
// The credit and cash ledgers: opening + added - used = closing, by tax and by quarter. A year opens on what the year before
// closed with; what was used is the GST payments above; credit added is the credit claimed on the Input tax credit tab.
const LEDY = { '2025-26': { cr: 120000, open: 36400, cash: 42000, s: { cr: 0.35, cash: 0.34 } }, '2024-25': { cr: 240000, open: 35000, cash: 36400, s: { cr: 0.42, cash: 0.3408 } } };
const TAXES = ['IGST', 'CGST', 'SGST', 'Cess'];
const byTax = (v, s) => { let i = Math.round(v * s); if ((v - i) % 2) i += 1; return [i, (v - i) / 2, (v - i) / 2, 0]; }; // CGST and SGST are always equal
const byQ = (v, w) => { const q = w.slice(0, 3).map((x) => Math.round((v * x) / sum(w))); return [...q, v - sum(q)]; };
function ledgers(fy) {
  const Y = LEDY[fy]; const R = Math.round; const make = (open, add, outs, close, s) => { const used = sum(outs.map((o) => o[1])); const o = byTax(open, s.open); const a = byTax(add, s.add); const u = byTax(used, s.used);
    return { open, add, outs, used, close, tax: TAXES.map((t, i) => [t, o[i], a[i], u[i], o[i] + a[i] - u[i]]) }; };
  const crOuts = [['Used to pay GST', PAY.credit - PAY.rows[1][1], [22, 24.5, 25, 28.5]], ['Reversed', PAY.rows[1][1], [2, 3, 2, 3]]]; const crClose = R(Y.cr * GB); const claimed = R(ITC.claimed * 1e5);
  const rcm = PAY.rows[2][2]; const cashOuts = [['Reverse charge', rcm, [25, 28, 23, 24]], ['Tax, interest and fees', PAY.cash - rcm, [23, 25, 24, 28]]]; const open = R(Y.open * GB); const close = R(Y.cash * GB);
  const cr = make(crClose + PAY.credit - claimed, claimed, crOuts, crClose, { open: Y.s.cr, add: 0.44, used: 0.45 }); cr.q = [byQ(claimed, [3.4, 3.9, 3.6, 4.4]), ...crOuts.map(([, v, w]) => byQ(v, w))];
  const cash = make(open, close + PAY.cash - open, cashOuts, close, { open: Y.s.cash, add: 0.32, used: 0.32 }); cash.q = [byQ(cash.add, [24, 25, 25, 26]), ...cashOuts.map(([, v, w]) => byQ(v, w))];
  return { cr, cash };
}
function gstView(g = 'all', fy = YEARS[0]) {
  syncGstins(); const F = GFYS[fy]; GFIL = g; GYR = fy; GROWTH = F.growth;
  // The year's totals are the books', the same ones Dashboard shows, whether or not every monthly return is added (Shreya,
  // 24 Dec: match Dashboard). April to July not added yet only empties those months; GAP is their share: the year less the months added
  MISS = S.route === 'gst' && gstDue() && fy === YEARS[0] ? 4 : 0; PART = MISS && g === 'all' ? sum([...S.gup].map((st) => GSH[st])) / GSH.all : 0; GB = GSH[g] * F.k; GK = GB;
  const sales = GBASE.map((v) => Math.round(v * GB * 10) / 10);
  GFY = { sales, buys: sales.map((v) => Math.round(v * 73) / 100), exports: sales.map((v) => Math.round(v * 6) / 100), nil: sales.map((v) => Math.round(v * 0.45) / 100), invoices: sales.map((v) => Math.round(v * 3)) };
  GT = { sales: sum(GFY.sales), buys: sum(GFY.buys), exports: sum(GFY.exports), nil: sum(GFY.nil), invoices: sum(GFY.invoices) };
  GFY = Object.fromEntries(Object.entries(GFY).map(([k, v]) => [k, v.map((x, i) => (i < MISS ? (k === 'invoices' ? Math.round(x * PART) : Math.round(x * PART * 10) / 10) : x))]));
  // GAP: what is still to add. GAPM: the months that aren't complete for every GSTIN, which the return-by-return checks leave out
  GAP = Object.fromEntries(Object.keys(GT).map((k) => [k, GT[k] - sum(GFY[k])])); GAPM = Object.fromEntries(Object.keys(GT).map((k) => [k, GT[k] - sum(GFY[k].slice(MISS))]));
  // ITC, FY 2025-26 (20 Dec, to Sanchari's ITC frame's proportions on our books): ₹18.5 L available, 83% claimed, ₹3.2 L
  // unclaimed (most in Q2 and Q4), ₹1.8 L reversed; unclaimed was ₹5.1 L the year before
  ITC = { avail: CREDIT.avail * GK, claimed: CREDIT.claimed * GK, uncl: CREDIT.uncl * GK, rev: CREDIT.rev * GK, q: [[3.4, 0.6], [3.9, 1.0], [3.6, 0.5], [4.4, 1.1]].map(([c, u]) => [c * GK, u * GK]), unclPrev: F.unclPrev && F.unclPrev * GSH[g] };
  if (MISS) ITC.q = ITC.q.map(([c, u], i) => (i === 0 ? [0, 0] : i === 1 ? [(c * 2) / 3, (u * 2) / 3] : [c, u])); // Q2 is August and September only
  FILINGS = FYM.flatMap((m, i) => GSTINS.filter(([st, , f]) => (i >= MISS || S.gup?.has(st)) && (g === 'all' || st === g) && (f === 'Monthly' || QTR_OF[m])).map(([st, , f]) => { const l = F.late[`${m}:${st}`]; const due = f === 'Monthly' ? 20 : 22;
    return { m, st, period: f === 'Monthly' ? m : QTR_OF[m], due: `${due} ${nextM(m)}`, filed: `${l ? due + l[0] : due - 2} ${nextM(m)}`, late: l ? l[0] : 0, fee: l ? l[1] : 0 }; }));
  LATE_N = FILINGS.filter((f) => f.late).length; FEES = sum(FILINGS.map((f) => f.fee));
  DIFF = Object.fromEntries(Object.entries(F.diff).filter(([, [, st]]) => g === 'all' || st === g).map(([m, [v]]) => [m, v]));
  SCORE = g === 'all' ? F.all : F.scores[g];
  PAY = { rows: [['Forward charge', 1470000 * GK, 581110 * GK], ['Reverse charge', 0, 38000 * GK], ['Interest', 0, 1240 * GK], ['Late fees', 0, FEES]] };
  // Every payment type OPL's own build lists (24 Dec: Shreya found gaps against it), and the split of each by tax. Clearer sizes only
  if (GDUE) PAY.rows = [['Tax on your sales', ...PAY.rows[0].slice(1)], ['Credit reversed', CREDIT.rev * 1e5 * GK, 0], ...PAY.rows.slice(1), ['Penalty', 0, 0]].map(([l, c, k]) => [l, Math.round(c), Math.round(k)]);
  PAY.credit = sum(PAY.rows.map((r) => r[1])); PAY.cash = sum(PAY.rows.map((r) => r[2])); PAY.total = PAY.credit + PAY.cash;
  if (GDUE) LED = ledgers(fy);
}
gstView();
const METRICS = { total: ['Total sales', () => money(GT.sales)], growth: ['Sales growth', () => `+${GROWTH}%`], avg: ['Avg / month', () => lakh(GT.sales / 12)], exports: ['Exports', () => lakh(GT.exports)], nil: ['Nil-rated sales', () => lakh(GT.nil)], invoices: ['Invoices', () => GT.invoices.toLocaleString('en-IN')] };
const SERIES = { sales: ['Monthly sales', 'sales', 'Annual total'], exports: ['Monthly exports', 'exports', 'Annual exports'], invoices: ['Monthly invoices', 'invoices', 'Invoices in the year'], nil: ['Monthly nil-rated sales', 'nil', 'Annual nil-rated sales'] };
const SUPPLIERS = [['Shah Yarns', 24], ['Ganesh Dyeing Works', 12], ['Laxmi Polyfab', 10], ['Jai Ambe Chemicals', 8], ['Om Packaging', 7], ['Bharat Thread Co.', 5], ['Kiran Machinery Spares', 4]];
const TRADE0 = [['Gujarat', 192.3, 207.4], ['Maharashtra', 129.6, 54.9], ['Rajasthan', 50.2, 27.5], ['Others', 45.9, 15.3]];
const TRADE = () => TRADE0.map(([st, a, b]) => [st, a * GK, b * GK]);
const gfyLabel = () => full(GYR);
const gstinLabel = () => (GFIL === 'all' ? 'All GSTINs' : GFIL);

// Small charts in our tokens: monthly bars, stacked quarterly bars, a donut, and grouped bars by state
function monthBars(id, vals, fmt) {
  const hi = Math.max(...vals) * 1.1; const i = S.pick[id] ?? vals.length - 1;
  return `<div class="biz-mb" data-mb="${id}"><div class="biz-mb__tip" style="--x:${Math.min(Math.max(((i + 0.5) / vals.length) * 100, 14), 86).toFixed(1)}%"><b>${fmt(vals[i])}</b><small>${FYM[i]} ${yrOf(i)}</small></div>
    <ul role="img" aria-label="${vals.map((v, k) => `${FYM[k]} ${fmt(v)}`).join(', ')}">${vals.map((v, k) => `<li class="${k === i ? 'is-on' : ''}" data-act="mb" data-id="${id}" data-i="${k}"><i style="--h:${((v / hi) * 100).toFixed(1)}%"></i><span>${FYM[k].slice(0, 1)}</span></li>`).join('')}</ul></div>`;
}
function donut(parts) { // parts: [[pct, tone]], tones: a b c
  let at = 0; const r = 26; const c = 2 * Math.PI * r;
  return `<svg class="biz-donut" viewBox="0 0 72 72" aria-hidden="true">${parts.map(([p, t]) => { const len = (p / 100) * c; const s = `<circle class="biz-donut__${t}" cx="36" cy="36" r="${r}" stroke-dasharray="${Math.max(len - 2, 0.1).toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-at).toFixed(2)}"/>`; at += len; return s; }).join('')}</svg>`;
}
const shareRows = (list) => `<ul class="biz-rows">${list.map(([l, v, t]) => `<li><span><i class="biz-dot biz-dot--${t}"></i>${l}</span><b>${v}%</b></li>`).join('')}</ul>`;
const gstHead = (label, fig, read, extra = '', latest = false) => `<div class="biz-head">
      <p class="biz-head__l">${label}</p>
      <span class="biz-head__picks"><button type="button" class="biz-head__pick" data-act="gst-sheet" data-id="gstin" aria-haspopup="dialog" aria-label="GSTIN: ${gstinLabel()}. Change"><span>${gstinLabel()}</span>${icon('alt-arrow-down', 16)}</button><span class="biz-head__dot" aria-hidden="true"></span>${latest ? `<span class="biz-head__pick biz-head__pick--fixed">${gfyLabel()}</span>` : `<button type="button" class="biz-head__pick" data-act="gst-sheet" data-id="gfy" aria-haspopup="dialog" aria-label="Year: ${gfyLabel()}. Change"><span>${gfyLabel()}</span>${icon('alt-arrow-down', 16)}</button>`}</span>
      <p class="biz-head__fig">${fig}</p>
      ${S.ui === 'loading' ? '' : readOn(READ_ON.gst)}
    </div>
    <div class="section"><div class="biz-bubble"><p class="biz-insight biz-insight--lg">${read}</p></div>${extra}</div>`;
function gstSales() {
  const ser = SERIES[S.series]; const vals = GFY[ser[1]]; const fmt = S.series === 'invoices' ? (v) => `${v}` : (v) => lakh(v);
  const b2b = GT.sales - GT.exports;
  return `${gstHead('Total sales', money(GT.sales), `Sales grew ${GROWTH}% on ${full(prevOf(GYR))}. Your top 5 buyers bring in 54% of your sales.`)}
    <div class="biz-panel">
      <div class="section">
        <h2 class="section__title">Sales overview</h2>
        <div class="ccard biz-rec"><div class="biz-rec__head"><h3 class="biz-rec__t grow">Key metrics</h3><button type="button" class="biz-link" data-act="gst-sheet" data-id="metrics">Edit selection</button></div><hr class="biz-rule">
          <div class="biz-kvs biz-kvs--n" style="--n:${S.metrics.length}">${S.metrics.map((k) => kv(METRICS[k][0], METRICS[k][1]())).join('')}</div></div>
        <div class="ccard biz-rec"><div class="biz-rec__head"><button type="button" class="biz-drop" data-act="gst-sheet" data-id="series">${ser[0]}${icon('alt-arrow-down', 16)}</button></div><hr class="biz-rule">
          ${kv(ser[2], S.series === 'invoices' ? GT.invoices.toLocaleString('en-IN') : S.series === 'sales' ? money(GT.sales) : lakh(GT[ser[1]]), S.series === 'sales' ? trend(GROWTH, short(prevOf(GYR))) : '')}
          ${monthBars('gm', vals, fmt)}</div>
      </div>
      <div class="section">
        <h2 class="section__title">Sales by type</h2>
        <div class="ccard biz-rec">${kv('Annual total', money(GT.sales))}
          <span class="biz-split" aria-hidden="true"><i class="is-a" style="--w:${((b2b / GT.sales) * 100).toFixed(1)}%"></i><i class="is-b" style="--w:${((GT.exports / GT.sales) * 100).toFixed(1)}%"></i></span>
          ${rows([['<i class="biz-dot biz-dot--a"></i>Business buyers (B2B)', `${money(b2b)} · ${Math.round((b2b / GT.sales) * 100)}%`], ['<i class="biz-dot biz-dot--b"></i>Exports', `${lakh(GT.exports)} · ${Math.round((GT.exports / GT.sales) * 100)}%`]])}</div>
      </div>
      <div class="section">
        <h2 class="section__title">Buyers and suppliers</h2>
        <div class="ccard biz-rec"><div class="biz-share">${kv('Top 5 buyers', '54% of sales')}${donut([[21, 'a'], [33, 'a2'], [46, 'c']])}</div>
          ${shareRows([[BUYERS[0][0], 21, 'a'], ['Next 4 buyers', 33, 'a2'], ['Remaining buyers (38)', 46, 'c']])}
          ${btn('View all buyers', 'gst-sheet', { variant: 'secondary', block: true, attrs: { 'data-id': 'buyers' } })}</div>
        <div class="ccard biz-rec"><div class="biz-share">${kv('Top 5 suppliers', '61% of purchases')}${donut([[24, 'b'], [37, 'b2'], [39, 'c']])}</div>
          ${shareRows([[SUPPLIERS[0][0], 24, 'b'], ['Next 4 suppliers', 37, 'b2'], ['Remaining suppliers (14)', 39, 'c']])}
          ${btn('View all suppliers', 'gst-sheet', { variant: 'secondary', block: true, attrs: { 'data-id': 'suppliers' } })}</div>
      </div>
      <div class="section">
        <h2 class="section__title">Where you trade</h2>
        <div class="ccard biz-rec"><div class="biz-kvs">${kv('Most sales', 'Gujarat', tag('46% of sales', 'info'))}${kv('Most purchases', 'Gujarat', tag('68% of purchases', 'success'))}</div>
          <ul class="biz-gb" role="img" aria-label="${TRADE().map(([st, s, p]) => `${st}: sales ${lakh(s)}, purchases ${lakh(p)}`).join('; ')}">${TRADE().map(([st, s, p]) => `<li><span class="biz-gb__bars"><i class="is-a" style="--h:${((s / (210 * GK)) * 100).toFixed(1)}%"></i><i class="is-b" style="--h:${((p / (210 * GK)) * 100).toFixed(1)}%"></i></span><span>${st}</span></li>`).join('')}</ul>
          ${chartKey(['a', 'Sales'], ['b', 'Purchases'])}
          ${btn('View breakdown', 'gst-sheet', { variant: 'secondary', block: true, attrs: { 'data-id': 'trade' } })}</div>
      </div>
    </div>`;
}
function gstItc() {
  const pc = Math.round((ITC.claimed / ITC.avail) * 100); const hi = 6 * GK; // the tallest quarter (Q4, ₹5.5 L) fits
  return `${gstHead('Net credit claimed', lakh(ITC.claimed - ITC.rev), `You claimed ${pc}% of the credit available to you. ${lakh(CREDIT.open * GK)} is still claimable.`, look('wallet-2', `${lakh(CREDIT.open * GK)} of credit is still claimable`, 'gst-sheet-uncl', 'Review'))}
    <div class="biz-panel">
      <div class="section">
        <h2 class="section__title">Input tax credit</h2>
        <div class="ccard biz-rec">${kv('Available in GSTR-2B', lakh(ITC.avail))}
          <span class="biz-split" aria-hidden="true"><i class="is-a" style="--w:${((ITC.claimed / ITC.avail) * 100).toFixed(1)}%"></i><i class="is-warn" style="--w:${((ITC.uncl / ITC.avail) * 100).toFixed(1)}%"></i></span>
          <div class="biz-kvs">${kv('Claimed', lakh(ITC.claimed))}${kv('Unclaimed', lakh(ITC.uncl))}</div>
          <div class="biz-kvs"><button type="button" class="biz-link" data-act="gst-sheet" data-id="bytype">View by type${icon('alt-arrow-right', 14)}</button><button type="button" class="biz-link" data-act="gst-sheet" data-id="uncl">View details${icon('alt-arrow-right', 14)}</button></div></div>
      </div>
      <div class="section">
        <h2 class="section__title">Quarterly breakdown</h2>
        <div class="ccard biz-rec">${kv('Unclaimed credit', lakh(ITC.uncl), ITC.unclPrev ? trend(pct(ITC.uncl, ITC.unclPrev), short(prevOf(GYR))).replace('tag--warning', 'tag--success') : '')}
          <ul class="biz-qb">${ITC.q.map(([c, u], k) => `<li class="${S.pick.q === k ? 'is-on' : ''}" data-act="qb" data-i="${k}"><span class="biz-qb__col"><i class="is-warn" style="--h:${((u / hi) * 100).toFixed(1)}%"></i><i class="is-a" style="--h:${((c / hi) * 100).toFixed(1)}%"></i></span><span>Q${k + 1}</span>${S.pick.q === k ? `<span class="biz-qb__tip"><b>Q${k + 1}</b><small>Claimed ${lakh(c)}</small><small>Unclaimed ${lakh(u)}</small></span>` : ''}</li>`).join('')}</ul>
          ${chartKey(['a', 'Claimed'], ['warn', 'Unclaimed'])}
          <p class="biz-hint">Tap a quarter to see its figures</p></div>
      </div>
      <div class="section">
        <h2 class="section__title">Net credit and reversals</h2>
        <div class="ccard biz-rec"><div class="biz-kvs">${kv('Net credit', lakh(ITC.claimed - ITC.rev))}${kv('Reversed', lakh(ITC.rev))}</div>
          <span class="biz-split" aria-hidden="true"><i class="is-a" style="--w:${(((ITC.claimed - ITC.rev) / ITC.claimed) * 100).toFixed(1)}%"></i><i class="is-warn" style="--w:${((ITC.rev / ITC.claimed) * 100).toFixed(1)}%"></i></span>
          <p class="meta">${lakh(ITC.claimed)} claimed in all</p>
          ${btn('View reversal breakdown', 'gst-sheet', { variant: 'secondary', block: true, attrs: { 'data-id': 'rev' } })}</div>
      </div>
    </div>`;
}
const dsum = () => sum(Object.values(DIFF));
function compRead() {
  const late = {}; FILINGS.forEach((f) => { late[f.st] = late[f.st] || [0, 0]; late[f.st][1] += 1; if (f.late) late[f.st][0] += 1; });
  const worst = Object.entries(late).sort((a, b) => b[1][0] - a[1][0])[0];
  const first = !LATE_N ? `${GFIL === 'all' ? 'Every GSTIN' : GFIL} filed every return on time.` : `${worst[0]} filed ${worst[1][0]} of ${worst[1][1]} returns late.`;
  const span = MISS ? 'from August to March' : 'for the year';
  return `${first} ${dsum() ? `Your two GST returns differ by ${rupees(dsum())} ${span}.` : `Your two GST returns match ${span}.`}`;
}
// late returns and fees in a financial year, for the GSTIN on screen (late fees may show their history; the score may not)
const lateOf = (y) => { const ls = Object.entries(GFYS[y].late).filter(([k]) => GFIL === 'all' || k.endsWith(`:${GFIL}`)).map(([, l]) => l); return { n: ls.length, fee: sum(ls.map((l) => l[1])) }; };
function gstComp() {
  const lateF = FILINGS.filter((f) => f.late);
  return `${gstHead('Compliance score', `${SCORE} <small>/ 100</small><button type="button" class="biz-info" data-act="gst-sheet" data-id="howscore" aria-label="How the score works">${icon('info-circle', 20)}</button>`, compRead(), '', true)}
    <div class="biz-panel">
      <div class="section">
        <h2 class="section__title">Filing</h2>
        <div class="ccard biz-rec"><div class="biz-kvs">${kv('Late returns', `${LATE_N} of ${FILINGS.length}`)}${kv('Late fees', rupees(FEES))}</div>
          ${lateF.length ? rows(lateF.map((f) => [`${f.st}, ${f.period.replace('–', ' to ')}`, `${f.late} ${f.late === 1 ? 'day' : 'days'} late`])) : '<p class="biz-hint">Every return was filed on time.</p>'}
          ${btn('View filing history', 'gst-sheet', { variant: 'secondary', block: true, attrs: { 'data-id': 'filing' } })}</div>
      </div>
      <div class="section">
        <h2 class="section__title">Late fees by year</h2>
        <div class="ccard biz-rlist"><ul class="biz-rows">${GFYKEYS.map((y) => { const l = lateOf(y); return `<li><span class="biz-rows__2"><b>${full(y)}</b><small>${l.n ? `${l.n} return${l.n > 1 ? 's' : ''} filed late` : 'Every return on time'}</small></span><b class="${l.fee ? 'is-watch' : 'is-ok'}">${l.fee ? rupees(l.fee) : 'None'}</b></li>`; }).join('')}</ul></div>
      </div>
      <div class="section">
        <h2 class="section__title">Score by GSTIN</h2>
        <div class="ccard biz-rlist"><ul class="biz-rows biz-rows--gstin">${[...GSTINS].sort((a, b) => GFYS[GYR].scores[a[0]] - GFYS[GYR].scores[b[0]]).map(([st, id, f]) => `<li class="${GFIL !== 'all' && GFIL !== st ? 'is-dim' : ''}"><span class="biz-rows__2"><b>${st}</b><small>${id} · ${f}</small></span><b class="${GFYS[GYR].scores[st] < 85 ? 'is-watch' : ''}">${GFYS[GYR].scores[st]}</b></li>`).join('')}</ul></div>
      </div>
      <div class="section">
        <h2 class="section__title">GSTR-1 vs GSTR-3B</h2>
        <div class="ccard biz-rec">${kv('Net difference', `<span class="${dsum() ? 'is-watch' : 'is-ok'}">${dsum() ? rupees(dsum()) : 'None'}</span>`)}
          <div class="biz-kvs">${kv('GSTR-1 sales', rupees(GT.sales * 1e5))}${kv('GSTR-3B sales', rupees(GT.sales * 1e5 + dsum()))}</div>
          <ul class="biz-ms">${FYM.map((m, k) => `<li class="${DIFF[m] ? 'is-diff' : ''} ${S.pick.ms === k ? 'is-on' : ''}" data-act="ms" data-i="${k}"><i></i><span>${m}</span></li>`).join('')}</ul>
          ${chartKey(['c', 'Match'], ['warn', 'Differ'])}
          ${S.pick.ms != null ? `<p class="biz-marktip ${DIFF[FYM[S.pick.ms]] ? '' : 'is-ok'}">${icon(DIFF[FYM[S.pick.ms]] ? 'danger-triangle' : 'check-circle', 16)}<span><b>${FYM[S.pick.ms]}</b> · ${DIFF[FYM[S.pick.ms]] ? `${rupees(DIFF[FYM[S.pick.ms]])} higher in GSTR-3B` : 'Both returns match'}</span></p>` : '<p class="biz-hint">Tap a month to see it</p>'}
          ${btn('View monthly differences', 'gst-sheet', { variant: 'secondary', block: true, attrs: { 'data-id': 'diffs' } })}</div>
      </div>
      <div class="section">
        <h2 class="section__title">GST payments</h2>
        <div class="ccard biz-rec"><div class="biz-share">${kv('Total GST paid', lakh(PAY.total / 1e5, 2))}${donut([[Math.round((PAY.credit / PAY.total) * 100), 'a'], [100 - Math.round((PAY.credit / PAY.total) * 100), 'b']])}</div>
          ${rows([['<i class="biz-dot biz-dot--a"></i>From credit', `${lakh(PAY.credit / 1e5, 2)} · ${Math.round((PAY.credit / PAY.total) * 100)}%`], ['<i class="biz-dot biz-dot--b"></i>In cash', `${lakh(PAY.cash / 1e5, 2)} · ${Math.round((PAY.cash / PAY.total) * 100)}%`], [`${icon('info-circle', 16)}Includes interest and late fees`, rupees(PAY.rows[2][2] + FEES), 'is-watch']])}
          ${btn('View payment breakdown', 'gst-sheet', { variant: 'secondary', block: true, attrs: { 'data-id': 'pay' } })}</div>
      </div>
      <div class="section">
        <h2 class="section__title">Ledger balances</h2>
        <div class="ccard biz-rec"><div class="biz-kvs">${kv('Credit ledger', lakh(1.2 * GK))}${kv('Cash ledger', rupees(42000 * GK))}</div><p class="meta">Closing balances on 31 Mar ${yrOf(11)}. Credit left over pays future tax before cash.</p></div>
      </div>
    </div>`;
}
function gstScreen() {
  const body = S.ui === 'error' ? errorBlock('your GST returns', 'retry') : S.gtab === 'itc' ? gstItc() : S.gtab === 'comp' ? gstComp() : gstSales();
  return `<section class="screen biz biz-gst ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">GST returns</h1></div>${hbtn('bell', 'Notifications')}${help()}</header>
    <div class="body on-sky">${body}<div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${navbar('gst', `g-${S.gtab}`)}
  </section>`;
}

/* ---------------- Analytics ---------------- */
// "Financial overview" (Intelligence Hub, Analytics): each record's picture in one place, with its chart and one read,
// on the same figures as the records' own screens
// GST sales vs money into the bank, Jun to Nov; to October while November isn't in for every account, so like meets like
const GVB = { get n() { return bobDue() ? 5 : 6; }, get g() { return sum(GST.sales.slice(6, 6 + this.n)); }, get b() { return sum(bankSum(BANK.inn).slice(0, this.n)); }, get span() { return `Jun to ${bobDue() ? 'Oct' : 'Nov'} 2026`; } };
function analyticsScreen() {
  const V = { inn: BANK.inn.slice(3), out: BANK.out.slice(3), m: BANK.months.slice(3) };
  const gap = GVB.b - GVB.g;
  return `<section class="screen biz biz-an ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">Analytics</h1></div>${hbtn('bell', 'Notifications')}${help()}</header>
    <div class="body on-sky">
      <div class="biz-pagehead"><h2>Financial overview</h2><p>Updated 10 Dec 2026</p></div>
      <div class="section biz-recs">
        <article class="ccard biz-rec">${recHead('GST returns', 'FY 2025-26', 'open-gst')}<hr class="biz-rule">
          <div class="biz-figs" data-figs="ag">${legend('', 'Sales', crore(GT.sales))}${legend('', 'Purchases', crore(GT.buys))}</div>
          ${areaChart('ag', FYM, GFY.sales, GFY.buys, S.pick.ag, ['Sales', 'Purchases'], { tip: true, inset: 12 })}${chartKey(['a', 'Sales'], ['b', 'Purchases'])}
          ${insight('Your top 5 buyers bring in 54% of sales. Most of what you buy comes from Gujarat.', 'sales')}</article>
        <article class="ccard biz-rec biz-rec--look">${recHead('Bank statements', 'Sep to Nov', 'open-bank')}<hr class="biz-rule">
          <div class="biz-figs">${legend('', 'Money credited', crore(sum(V.inn)))}${legend('', 'Money debited', crore(sum(V.out)))}</div>
          ${areaChart('ab', V.m, V.inn, V.out, S.pick.ab, ['Money credited', 'Money debited'], { tip: true, inset: 12 })}${chartKey(['a', 'Money credited'], ['b', 'Money debited'])}
          ${insight(`${lakh(sum(V.inn) - sum(V.out))} more was credited than debited.`)}
          ${look('wallet-2', '2 cheques bounced in Nov', 'look-cheques')}</article>
        <article class="ccard biz-rec">${recHead('Income Tax Returns', full(YEARS[0]), 'open-itr')}<hr class="biz-rule">
          <div class="biz-figs">${legend('', 'Revenue', crore(NOW.rev))}${legend('', 'Profit after tax', lakh(NOW.pat))}</div>
          <div class="biz-pat" role="img" aria-label="Profit after tax is ${Math.round((NOW.pat / NOW.rev) * 100)}% of revenue" style="--w:${Math.max(4, (NOW.pat / NOW.rev) * 100).toFixed(1)}%">
            <span class="biz-pat__track"><i></i></span><p class="biz-pat__k"><span>Revenue</span><span>Profit after tax</span></p></div></article>
        <article class="ccard biz-rec biz-rec--look">${recHead('GST sales vs money credited', '', 'open-gvb')}<hr class="biz-rule">
          <div class="biz-figs">${legend('', 'GST sales', crore(GVB.g))}${legend('', 'Bank deposits', crore(GVB.b))}</div>
          <div class="biz-gvb" role="img" aria-label="Bank deposits ${crore(GVB.b)}: GST sales ${crore(GVB.g)} and a ${lakh(gap)} difference">
            <p class="biz-gvb__k"><span class="is-a">GST sales</span><span class="is-gap">Difference</span></p>
            <span class="biz-gvb__bar"><i class="is-a" style="--w:${((GVB.g / GVB.b) * 100).toFixed(1)}%"></i><i class="is-gap"></i></span>
            <span class="biz-gvb__br"><span>Bank deposits</span></span></div>
          ${look('wallet-2', `${lakh(gap)} difference`, 'look-gap', 'Review')}</article>
      </div>
      <div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${navbar('biz', 'analytics')}
  </section>`;
}

/* ---------------- BMR insights ---------------- */
// What holds the rank where it is, source by source: GST (three reads, one at a time), bank, ITR and credit bureau
const BMR_GST = [
  { h: `${rupees(FEES)} in late fees`, tone: 'watch', t: `${LATE_N} of ${FILINGS.length} GST returns were filed after the due date this year.`, go: ['Set a reminder', 'reminder'] },
  { h: 'Sales up 12% in a year', tone: 'ok', t: 'Steady growth with no sharp jumps. Lenders read that as a business that’s growing well.', go: ['See monthly sales', 'open-gst'] },
  { h: `${crore(GT.sales)} turnover reported`, tone: 'ok', t: 'It matches your income tax return, which gives lenders a clear picture of your size.', go: ['See sales breakdown', 'open-gst'] },
];
// One source needs a look (Shreya, 20 Dec): GST. Bank and ITR lead with what's going well; their weaker numbers stay on
// their own screens and in the SWOT, which reads the whole business, not only the rank.
const BMR_SRC = [
  ['bank', 'Bank statements', 'Jun to Nov', 'More in than out, 6 months running', 'ok', 'More money came into your bank than went out, every month from June to November.', ['See bank statements', 'open-bank']],
  ['itr', 'Income Tax Returns', full(YEARS[0]), `Operating profit up ${pct(NOW.ebitda, PREV.ebitda).toFixed(0)}%`, 'ok', `Running the business earned ${lakh(NOW.ebitda)} before interest and tax, up from ${lakh(PREV.ebitda)}.`, ['See your ITR', 'open-itr']],
  ['cb', 'Credit Bureau', 'Last 24 months', 'All EMIs paid on time', 'ok', 'No missed payments on any of your loans. This holds your rank up most.', null],
];
function bmrScreen() {
  const r = BMR_GST[S.bread];
  // The source cards as Shreya's BMR insights frame draws them (1347:29195): the source's name, then what it says in
  // colour; GST, open, names its year and swipes its three reads below a hairline, with its strip tucked under the card
  const link = (go) => (go ? `<button type="button" class="biz-link" data-act="${go[1]}">${go[0]}${icon('alt-arrow-right', 16)}</button>` : '');
  const gslides = BMR_GST.map((x) => `<div class="biz-srcbody" data-h="${x.h}" data-tone="${x.tone}"><p class="biz-srch is-${x.tone}">${x.h}</p><p class="biz-src__d">${x.t}</p>${link(x.go)}</div>`);
  const card = (id, title, sub, h, tone, body) => `<details class="ccard biz-src biz-src--${id}" ${S.bopen.has(id) ? 'open' : ''}><summary data-act="bsrc" data-id="${id}"><span class="grow"><span class="biz-src__t">${title}</span>${sub ? `<span class="biz-src__p">${sub}</span>` : ''}<b class="biz-srch is-${tone}"${id === 'gst' ? ' data-swipe-h="bread"' : ''}>${h}</b></span>${icon('alt-arrow-down', 24)}</summary>${body}</details>`;
  const read = (t, go) => `<div class="biz-srcbody"><p class="biz-src__d">${t}</p>${link(go)}</div>`;
  return `<section class="screen biz biz-bmrs ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">Bharat MSME Rank insights</h1></div>${hbtn('bell', 'Notifications')}${help()}</header>
    <div class="body on-sky">
      <div class="biz-kyb biz-kyb--sm"><p class="biz-kyb__l">Bharat MSME Rank</p><p class="biz-kyb__n">Ratan Fabrics Pvt. Ltd.</p>
        <span class="biz-rankpill" role="img" aria-label="BMR 1, excellent"><span class="biz-minibmr" aria-hidden="true"><span class="biz-minibmr__hex"><img src="${FH('bmr/hex.webp')}" alt=""></span><img class="biz-minibmr__n" src="${FH('bmr/1.svg')}" alt=""></span><span aria-hidden="true">Excellent</span></span></div>
      <div class="section"><div class="biz-bubble"><p class="biz-insight biz-insight--lg">You’re in good shape to borrow. One thing holds your rank back: ${LATE_N} GST returns were filed late.</p></div></div>
      <div class="section biz-recs">
        <h2 class="section__title">What affects your rank</h2>
        <div class="biz-srcstack">${card('gst', 'GST returns', 'FY 2025-26', r.h, r.tone, `<div class="biz-srcwrap">${swipe('bread', gslides, 'GST returns')}</div>`)}
          ${LATE_N ? look('alarm', `${LATE_N} returns filed late`, 'look-late') : ''}</div>
        ${BMR_SRC.map(([id, t, , h, tone, d, go]) => card(id, t, '', h, tone, read(d, go))).join('')}
      </div>
      <div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${navbar('biz', '')}
  </section>`;
}

/* ---------------- SWOT ---------------- */
const SWOT = [
  ['Strengths', 'medal-ribbon-star', 'ok', ['Your rank is 1 of 10, in the Excellent band.', 'Every EMI paid on time, across all your loans.', `Sales grew 12% in FY 2025-26, to ${crore(NOW.rev)}.`, 'More money came in than went out, every month for 6 months.', 'Gujarat, your main unit, scores 98 of 100 for filing on time.']],
  ['Weaknesses', 'shield-minus', 'watch', [`${LATE_N} of ${FILINGS.length} tax returns were filed late, costing ${rupees(FEES)} in fees.`, `Net profit fell 11%, to ${lakh(NOW.pat)}.`, 'Buyers take 57 days to pay you, 9 days longer than last year.', '2 of your cheques bounced in November.', 'Rajasthan is your weakest unit at 78, with 2 of 4 returns late.']],
  ['Opportunities', 'lightbulb', 'info', ['₹1.6 Lakh of tax credit on your purchases can still be claimed.', '₹1.2 Lakh in your credit ledger can pay future tax instead of cash.', 'Collecting 10 days sooner would free about ₹11 Lakh.', 'Exports are only 6% of sales, so there is room to grow them.', 'A top rank and a clean EMI record open up collateral-free loans.']],
  ['Threats', 'danger-triangle', 'risk', ['Mehta Garments alone is 21% of your sales.', 'Your top 5 buyers are 54% of sales, so losing one hurts.', 'Shah Yarns supplies 24% of what you buy.', 'Materials and interest grew faster than sales last year.', '']],
];
function swotScreen() {
  return `<section class="screen biz biz-swot ${S.back ? 'is-back' : ''}">
    ${sky()}${status()}
    <header class="hdr on-sky"><button type="button" class="hdr__back" data-act="back" aria-label="Back">${icon('arrow-left', 24)}</button><div class="grow" style="min-width:0"><h1 class="hdr__title">SWOT analysis</h1></div>${hbtn('bell', 'Notifications')}${help()}</header>
    <div class="body on-sky">
      <div class="biz-pagehead"><h2>Where you stand</h2><p>From your GST, ITR, bank and credit records</p></div>
      <div class="section biz-recs">${SWOT.map(([t, ic, tone, pts], k) => { const all = S.swot.has(k);
        // Sanchari's SWOT card (18 Dec, "look at this"): the bold icon and the title in the quadrant's colour, a hairline,
        // then the points numbered; "Show N more" opens the rest
        return `<article class="ccard biz-rec biz-swot__c"><div class="biz-swot__h is-${tone}">${icon(`${ic}-bold`, 24)}<h3 class="biz-swot__t">${t}</h3></div><hr class="biz-rule">
          <ol class="biz-swot__l">${(all ? pts : pts.slice(0, 2)).map((p) => `<li>${p}</li>`).join('')}</ol>
          <button type="button" class="biz-link" data-act="swot-more" data-i="${k}" aria-expanded="${all}">${all ? 'Show less' : `Show ${pts.length - 2} more`}</button></article>`; }).join('')}</div>
      <div class="spacer-nav"></div></div>
    <div class="mitra-wrap">${mitra()}</div>
    ${navbar('biz', '')}
  </section>`;
}

// The home's GST card: three figures, one at a time, each opening its own GST view
// Each read says what happened, then why it matters (Sanchari's two-part reads), from the same books as the GST screens
const peakM = () => FYM[GFY.sales.indexOf(Math.max(...GFY.sales))];
const FULLM = { Apr: 'April', May: 'May', Jun: 'June', Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December', Jan: 'January', Feb: 'February', Mar: 'March' };
const unclQ = () => ITC.q.map(([, u], i) => [u, i + 1]).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, q]) => q).sort().map((q) => `Q${q}`).join(' and ');
const HOME_GST = [['Total sales', () => crore(GT.sales), () => vsLast(GROWTH, short(YEARS[1])), () => `Sales peaked in ${FULLM[peakM()]}. Your top 5 buyers bring in 54% of your sales.`, 'sales'],
  ['Net credit claimed', () => lakh(ITC.claimed - ITC.rev), () => '', () => `You claimed ${Math.round(ITC.claimed / ITC.avail * 100)}% of your credit. Most unclaimed sits in ${unclQ()}.`, 'itc'],
  ['Compliance score', () => `${SCORE} / 100`, () => '', () => { const n = Object.keys(DIFF).length; return `${compRead().split('.')[0]}.${n ? ` Totals differ in ${n} month${n > 1 ? 's' : ''}.` : ''}`; }, 'comp']];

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
const SHEET_T = { bup: 'Update your statements', gstin: 'Select GSTIN', gfy: 'Select Financial Year', year: 'Select Financial Year', add: 'Your ITR', acct: 'Select bank account', per: 'Select period', update: 'Update your statements', gadd: 'Add your GST returns', cash: 'Cash transactions', bmoney: 'Monthly cash flow', bbal: 'Bank balance', bchq: 'Cheques', metrics: 'Key metrics', series: 'Show in the chart', buyers: 'Your buyers', suppliers: 'Your suppliers', trade: 'Where you trade', bytype: 'Credit by type', uncl: 'Unclaimed credit', rev: 'Reversals', howscore: 'How the score works', filing: 'Filing history', diffs: 'Monthly differences', pay: 'Payment breakdown' };
// Every side panel ends with one question for AI Mitra (Shreya, 24 Dec): what an owner would ask their CA or banker about it.
// The answers are in js/mitra.js. The ratio panel has its own
const PANEL_ASK = {
  uncl: 'Why can’t I claim the full credit?', bytype: 'Is my reverse charge credit fully claimed?', rev: 'How much reversed credit can I get back?',
  lcr: 'Is my tax credit being used fully?', lcash: 'How much should I keep in my cash ledger?', pay: 'Why am I still paying GST in cash?',
  buyers: 'How much do I depend on my top 5 buyers?', suppliers: 'Which supplier should I renegotiate with first?', trade: 'Is my business too dependent on Gujarat?',
  howscore: 'What is holding my score back?', filing: 'What did late filing cost me?', get diffs() { return dsum() ? 'Can this mismatch bring a GST notice?' : 'What is holding my score back?'; },
  rall: 'Which ratios will a lender check first?', pnl: 'Which costs grew faster than my sales?', bs: 'Is my borrowing at a safe level?',
  bmoney: 'Where is most of my money going?', bbal: 'How much balance should I keep?', bchq: 'Will bounced cheques affect my loan application?', cash: 'Do cash deposits raise questions with lenders?',
};
const SHEETS = {
  gstin: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Select GSTIN</h2>${closeX()}</div>
    <ul class="biz-pick" role="radiogroup" aria-label="GSTIN">${[['all', 'All GSTINs', `${GSTINS.length} registrations together`], ...GSTINS.map(([st, id, f]) => [st, st, `${id} · ${f}`])].map(([v, l, sub]) => `<li><button type="button" role="radio" aria-checked="${v === S.gstin}" data-act="pick-gstin" data-id="${v}"><span class="itile itile--neutral">${icon(v === 'all' ? 'buildings' : 'map-point', 16)}</span><span class="grow"><b>${l}</b><small>${sub}</small></span><span class="biz-radio" aria-hidden="true"></span></button></li>`).join('')}</ul>`,
  gfy: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Select Financial Year</h2>${closeX()}</div>
    <ul class="biz-pick" role="radiogroup" aria-label="Financial year">${GFYKEYS.map((y) => `<li><button type="button" role="radio" aria-checked="${y === S.gfy}" data-act="pick-gfy" data-id="${y}"><span class="itile itile--neutral">${icon('calendar', 16)}</span><span class="grow"><b>${full(y)}</b><small>Apr ${y.slice(0, 4)} to Mar ${+y.slice(0, 4) + 1}</small></span><span class="biz-radio" aria-hidden="true"></span></button></li>`).join('')}</ul>`,
  metrics: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Key metrics</h2><p>Pick up to 3</p>${closeX()}</div>
    <ul class="biz-pick">${Object.entries(METRICS).map(([k, [l]]) => { const on = S.mdraft.includes(k); const full = !on && S.mdraft.length >= 3;
      return `<li><button type="button" role="checkbox" aria-checked="${on}" ${full ? 'aria-disabled="true"' : ''} data-act="metric" data-id="${k}"><span class="grow"><b>${l}</b></span><span class="biz-cb" aria-hidden="true">${on ? icon('unread', 14) : ''}</span></button></li>`; }).join('')}</ul>
    ${S.mdraft.length >= 3 ? '<p class="meta biz-sheet__note">You can show 3 at a time. Turn one off to add another.</p>' : ''}
    ${btn('Save', 'metrics-save', { block: true })}`,
  series: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Show in the chart</h2>${closeX()}</div>
    <ul class="biz-pick" role="radiogroup" aria-label="Chart">${Object.entries(SERIES).map(([k, [l]]) => `<li><button type="button" role="radio" aria-checked="${k === S.series}" data-act="pick-series" data-id="${k}"><span class="grow"><b>${l}</b></span><span class="biz-radio" aria-hidden="true"></span></button></li>`).join('')}</ul>`,
  buyers: () => sheetList('Your buyers', `${gfyLabel()} · ${gstinLabel()} · share of sales`, BUYERS, 'a', 'buyers'),
  suppliers: () => sheetList('Your suppliers', `${gfyLabel()} · ${gstinLabel()} · share of purchases`, SUPPLIERS, 'b', 'suppliers'),
  trade: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Where you trade</h2><p>${gfyLabel()} · ${gstinLabel()} · by state</p>${closeX()}</div>
    <ul class="biz-pick">${TRADE().map(([st, s, p]) => `<li><div class="biz-cashm__r"><span class="grow"><b>${st}</b><small>Sales ${lakh(s)} · purchases ${lakh(p)}</small></span><b>${Math.round((s / GT.sales) * 100)}%</b></div></li>`).join('')}</ul>
    <p class="meta biz-sheet__note">The % is each state's share of your sales.</p>`,
  bytype: () => panel('Credit by type', `${gfyLabel()} · ${lakh(ITC.claimed)} claimed`, [[96, 'a'], [2.5, 'b'], [1.5, 'warn']],
    [['a', 'Regular purchases', 'Credit from your normal supplier bills', lakh(14.69 * GK), '96%'], ['b', 'Reverse charge', 'Purchases where you paid the GST, not the supplier', rupees(38000 * GK), '2.5%'], ['warn', 'Imported goods', 'IGST paid on goods brought into India', rupees(23000 * GK), '1.5%'], ['c', 'Imported services', 'Reverse charge on services from outside India', '₹0', '0%'], ['c', 'From head office', 'Credit passed on by an ISD registration', '₹0', '0%']]),
  uncl: () => panel('Unclaimed credit', `${gfyLabel()} · ${lakh(ITC.uncl)}`, [[50, 'b'], [50, 'warn']],
    [['@g', 'Can still be claimed'], ['b', 'Available in GSTR-2B', 'Not yet taken. Claim it in any later GSTR-3B.', lakh(CREDIT.open * GK), '50%'], ['@g', 'Cannot be claimed'], ['warn', 'Blocked credit', 'Section 17(5): vehicles, food, staff welfare', lakh(0.9 * GK), '28%'], ['warn', 'Past the deadline', 'The Section 16(4) cut-off has passed', lakh(0.7 * GK), '22%']]),
  rev: () => panel('Reversals', `${gfyLabel()} · ${lakh(ITC.rev)} reversed`, [[60, 'warn'], [40, 'c']],
    [['warn', 'Blocked or apportioned', 'Rules 38, 42 and 43, and Section 17(5)', lakh(1.08 * GK), '60%'], ['c', 'Other reversals', 'Mostly bills your supplier hasn’t uploaded', lakh(0.72 * GK), '40%']],
    rows([['Claimed', lakh(ITC.claimed)], ['Reversed', `− ${lakh(ITC.rev)}`], ['Net credit', lakh(ITC.claimed - ITC.rev), 'is-total']])),
  howscore: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">How the score works</h2>${closeX()}</div>
    <p class="biz-big">${SCORE} <small>/ 100</small></p><p class="body-m">A higher score means you file your GST returns on time more consistently.</p>
    <div class="ccard biz-rec biz-rec--flat"><p class="meta">Filing history · ${gstinLabel()} · ${gfyLabel()}</p>${rows([['<i class="biz-dot biz-dot--b"></i>Filed on time', `${FILINGS.length - LATE_N} ${FILINGS.length - LATE_N === 1 ? 'return' : 'returns'}`], ['<i class="biz-dot biz-dot--warn"></i>Filed late', `${LATE_N} ${LATE_N === 1 ? 'return' : 'returns'}`]])}</div>
    <ol class="biz-steps">${[['How we work it out', 'Each return’s filing date against its due date, for every GSTIN. Recent months count more.'], ['Why it isn’t your on-time rate', `You filed ${Math.round(((FILINGS.length - LATE_N) / FILINGS.length) * 100)}% on time. The score also weighs how late the rest were.`], ['What it affects', 'File late and your buyers can’t claim their credit that month. Lenders use it to set your rate and limit.']].map(([t, d]) => `<li><b>${t}</b><span>${d}</span></li>`).join('')}</ol>`,
  filing: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Filing history</h2><p>GSTR-3B · ${gstinLabel()} · ${gfyLabel()}</p>${closeX()}</div>
    <div class="biz-kvs">${kv('Late returns', `${LATE_N} of ${FILINGS.length}`)}${kv('Late fees', rupees(FEES))}</div>
    <div class="biz-accs">${FYM.filter((m) => FILINGS.some((f) => f.m === m)).reverse().map((m) => { const fs = FILINGS.filter((f) => f.m === m); const late = fs.filter((f) => f.late).length;
      return `<details class="biz-mini" ${late ? 'open' : ''}><summary><b>${m} ${yrOf(FYM.indexOf(m))}</b><span class="${late ? 'is-watch' : 'is-ok'}">${late ? `${late} late` : 'All on time'}</span>${icon('alt-arrow-down', 16)}</summary>
        <ul class="biz-rows">${fs.map((f) => `<li><span class="biz-rows__2"><b>${f.st}</b><small>${f.period} · due ${f.due} · filed ${f.filed}</small></span><b class="${f.late ? 'is-watch' : 'is-ok'}">${f.late ? `${f.late} days late · ${rupees(f.fee)}` : 'On time'}</b></li>`).join('')}</ul></details>`; }).join('')}</div>`,
  diffs: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Monthly differences</h2><p>GSTR-1 vs GSTR-3B · ${gstinLabel()} · ${gfyLabel()}</p>${closeX()}</div>
    <div class="biz-kvs">${kv('Net difference', dsum() ? rupees(dsum()) : 'None')}${kv('Higher in', dsum() ? 'GSTR-3B' : '—')}</div>
    <div class="biz-accs">${FYM.map((m, k) => { if (k < MISS) return ''; const g1 = GFY.sales[k] * 1e5; const d = DIFF[m] || 0;
      return `<details class="biz-mini" ${d ? 'open' : ''}><summary><b>${m} ${yrOf(k)}</b><span class="${d ? 'is-watch' : 'is-ok'}">${d ? `${rupees(d)} higher in 3B` : 'Matched'}</span>${icon('alt-arrow-down', 16)}</summary>
        ${rows([['GSTR-1 sales', rupees(g1)], ['GSTR-3B sales', rupees(g1 + d)], ['Exports', rupees(GFY.exports[k] * 1e5)]])}</details>`; }).join('')}</div>`,
  pay: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Payment breakdown</h2><p>${gfyLabel()} · ${lakh(PAY.total / 1e5, 2)} paid</p>${closeX()}</div>
    <div class="biz-kvs">${legend('a', 'From credit', lakh(PAY.credit / 1e5, 2))}${legend('b', 'In cash', lakh(PAY.cash / 1e5, 2))}</div>
    <table class="biz-tbl"><thead><tr><th>Payment</th><th>Credit</th><th>Cash</th></tr></thead><tbody>${PAY.rows.map(([l, c, k]) => `<tr><td>${l}</td><td>${rupees(c)}</td><td>${rupees(k)}</td></tr>`).join('')}</tbody></table>`,
  acct: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Select bank account</h2>${closeX()}</div>
    <ul class="biz-pick" role="radiogroup" aria-label="Bank account">${Object.entries(ACCTS).map(([id, a]) => `<li><button type="button" role="radio" aria-checked="${id === S.acct}" data-act="pick-acct" data-id="${id}">${a.logo ? `<span class="biz-logo"><img src="${FH(a.logo)}" alt=""></span>` : `<span class="itile itile--neutral">${icon('card', 16)}</span>`}<span class="grow"><b>${a.name}</b><small>${a.sub}</small></span><span class="biz-radio" aria-hidden="true"></span></button></li>`).join('')}
      <li><button type="button" data-act="soon"><span class="itile">${icon('add-circle', 16)}</span><span class="grow"><b>Add bank account</b></span></button></li></ul>`,
  per: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Select period</h2>${closeX()}</div>
    <ul class="biz-pick biz-pick--per" role="radiogroup" aria-label="Period">${perMenu().map(([g, list]) => `<li class="biz-pick__g">${g}</li>${list.map(([n, l, r]) => `<li><button type="button" role="radio" aria-checked="${n === S.per}" data-act="pick-per" data-id="${n}"><span class="grow"><b>${l}</b></span>${r ? `<small>${r}</small>` : ''}<span class="biz-radio" aria-hidden="true"></span></button></li>`).join('')}`).join('')}</ul>`,
  update: () => `<div class="sheet__grab"></div>
    <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">Update your statements</h2><p>${S.acct === 'all' ? 'SBI and Bank of Baroda' : ACCTS[S.acct].chip}, up to today. It takes about a minute.</p>${closeX()}</div>
    <ul class="biz-pick biz-pick--go">
      <li><button type="button" data-act="bank-go" data-id="aa"><span class="itile">${icon('shield-check', 16)}</span><span class="grow"><b>Share through Account Aggregator</b><small>Fetched from your bank by an RBI-licensed aggregator, with your consent</small>${tag('Recommended', 'info')}</span>${icon('alt-arrow-right', 16)}</button></li>
      <li><button type="button" data-act="bank-go" data-id="pdf"><span class="itile itile--neutral">${icon('upload', 16)}</span><span class="grow"><b>Upload a PDF statement</b><small>Download it from net banking first</small></span>${icon('alt-arrow-right', 16)}</button></li>
    </ul>
    <p class="meta biz-sheet__note">${icon('lock-keyhole-minimalistic', 16)}We only read your statements. We never move money or share them without asking you.</p>`,
  // Adding missing GST returns, to OPL's own flow: pick a GSTIN, its portal username, the OTP, then only the missing
  // months come in. One GSTIN at a time; the ones done move to the foot of the list (Nehal, 21 Dec).
  gadd: () => { const g = gu(); return g.link ? lkScene(g) + (LK_STEPS[g.step] || GU_STEPS[g.step])(g) : guScene(g) + GU_STEPS[g.step](g); },
  // Bank and ITR, the same way as GST: one short dialog, a sheet a month (or a year) on top, and it's ticked when it's in
  bup: () => { S.gu ||= bkNew(); return bkScene(S.gu) + BK_STEPS[S.gu.step](S.gu); },
  cash: () => btabSheet('cash'), bmoney: () => btabSheet('bmoney'), bbal: () => btabSheet('bbal'), bchq: () => btabSheet('bchq'),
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
    if (GDUE) { S.gu ||= itNew(); return itScene(S.gu) + IT_STEPS[S.gu.step](S.gu); }
    if (S.add) {
      return `<div class="sheet__grab"></div>
      <div class="sheet__head sheet__head--stack"><h2 class="sheet__title">Reading your return</h2><p>From the file you uploaded, ${full(YEARS[0])}</p></div>
      <ol class="biz-read-steps">${READ_STEPS.map((t, i) => `<li class="${i < S.reading ? 'is-done' : i === S.reading ? 'is-now' : ''}"><span class="biz-read-steps__dot" aria-hidden="true">${i < S.reading ? icon('check-circle-bold', 20) : ''}</span><span>${t}</span>${i === S.reading ? '<span class="sr-only">, in progress</span>' : i < S.reading ? '<span class="sr-only">, done</span>' : ''}</li>`).join('')}</ol>
      <p class="meta">You can leave this screen. We’ll let you know when it’s ready.</p>`;
    }
    // upload only: ITR has no fetch from the portal (OPL's prototype, and Nehal, 21 Dec)
    return `<div class="sheet__grab"></div>
      <div class="sheet__head sheet__head--stack biz-shead"><h2 class="sheet__title">${S.has ? 'Update' : 'Add'} your ITR</h2><p>${S.has ? 'It replaces the one we have for PAN ••••689H.' : 'The return must be for PAN ••••689H.'}</p>${closeX()}</div>
      <ul class="biz-pick biz-pick--go">
        <li><button type="button" data-act="add-go" data-id="pdf"><span class="itile">${icon('upload', 16)}</span><span class="grow"><b>Choose your ${full(YEARS[0])} return</b><small>The JSON file, or the PDF with your computation</small></span>${icon('alt-arrow-right', 16)}</button></li>
      </ul>
      <p class="meta biz-sheet__note">${icon('lock-keyhole-minimalistic', 16)}We can only read your return. We never file or change it.</p>`;
  },
};

/* ---------------- Render ---------------- */
let prevSheet = null; let prevRoute = null;
// GST figures that a GSTIN or year pick changes, mobile and desktop, in reading order down the page
const FLASH = '.biz-head__fig, .dsk-hero__fig, .bizd-hero__x, .bizd-strip, .biz-kv__row, .bizd-g__v, .biz-rows b, .bizd-g__rows b';
function flashFigures() {
  if (reduced || S.route !== 'gst') return;
  [...app.querySelectorAll(FLASH)].filter((el) => !el.closest('.sheet-scrim, .dsk-pop, .bizd-pop') && el.getBoundingClientRect().height > 0)
    .forEach((el, i) => { el.style.setProperty('--d', `${Math.min(i, 11) * 26}ms`); el.classList.add('is-refreshed'); });
}
function render(resetTimers = true) {
  if (resetTimers) clearTimers();
  syncBank();
  const body = app.querySelector('.body'); const keep = !resetTimers && prevRoute === S.route; const scroll = keep && body ? body.scrollTop : 0;
  // Compliance shows the latest year only: no history of the score, only the last filing timeline (OPL, 19 Dec: a
  // score history reads like a bureau rank). Late fees keep their history, by year, on that tab.
  gstView(S.route === 'gst' ? S.gstin : 'all', S.route === 'gst' && S.gtab !== 'comp' ? S.gfy : GFYKEYS[0]);
  const SCREEN = { itr: itrScreen, bank: bankScreen, gst: gstScreen, analytics: analyticsScreen, bmr: bmrScreen, swot: swotScreen };
  let html = desk ? desk.screen() : (SCREEN[S.route] || homeScreen)();
  if (keep) html = html.replace('class="screen', 'class="screen is-still');
  const sh = desk ? (S.sheet ? desk.overlay(S.sheet) : '') : S.sheet ? `<div class="sheet-scrim ${prevSheet === S.sheet ? 'is-still' : ''}" data-act="scrim"><div class="sheet biz-sheet" role="dialog" aria-modal="true" aria-label="${S.sheet === 'ratio' ? RATIO[S.ratio].name : SHEET_T[S.sheet] || 'Sheet'}">${SHEETS[S.sheet]()}${PANEL_ASK[S.sheet] ? ask(PANEL_ASK[S.sheet]) : ''}</div></div>` : '';
  app.innerHTML = html + sh;
  const scr = app.querySelector('.screen'); const nv = scr.querySelector('.fnav'); scr.after(...[scr.querySelector('.fnav-fade'), nv].filter(Boolean));
  if (scroll) app.querySelector('.body').scrollTop = scroll;
  prevSheet = S.sheet; prevRoute = S.route;
  renderToast();
  if (S.flash) { S.flash = false; flashFigures(); }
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
function wireSwipes() {
  app.querySelectorAll('[data-swipe]').forEach((w) => {
    const key = w.dataset.swipe; const tr = w.querySelector('.biz-swipe__track'); const n = tr.children.length;
    tr.scrollLeft = S[key] * tr.clientWidth;
    const sync = () => {
      const i = Math.max(0, Math.min(n - 1, Math.round(tr.scrollLeft / tr.clientWidth))); if (i === S[key]) return; S[key] = i;
      w.querySelector('.biz-pager__n').textContent = `${i + 1} of ${n}`;
      w.querySelectorAll('.biz-pager__dots button').forEach((d, k) => d.classList.toggle('is-on', k === i));
      const h = app.querySelector(`[data-swipe-h="${key}"]`); const sl = tr.children[i].querySelector('[data-h]');
      if (h && sl) { h.textContent = sl.dataset.h; h.className = `biz-srch is-${sl.dataset.tone}`; }
    };
    tr.addEventListener('scroll', sync, { passive: true });
    // a mouse drags it too (the presenter's laptop); a touch swipes natively
    let x0 = null; let s0 = 0; let moved = false;
    tr.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; x0 = e.clientX; s0 = tr.scrollLeft; moved = false; tr.classList.add('is-drag'); });
    tr.addEventListener('pointermove', (e) => { if (x0 == null) return; const dx = e.clientX - x0; if (Math.abs(dx) > 4) moved = true; tr.scrollLeft = s0 - dx; });
    const up = () => { if (x0 == null) return; x0 = null; tr.classList.remove('is-drag'); tr.scrollTo({ left: Math.round(tr.scrollLeft / tr.clientWidth) * tr.clientWidth, behavior: reduced ? 'auto' : 'smooth' }); };
    tr.addEventListener('pointerup', up); tr.addEventListener('pointerleave', up);
    tr.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });
}
// AI Mitra's insights: which one each is, the figures on the page it is about (when they change, it is generated again), and what AI Mitra explains when it's clicked
const INS = {
  sales: ['.dsk-hero__fig, .biz-head__fig, .bizd-gcol .bizd-g__v, .bizd-g__kv.is-lg .bizd-g__v', () => say.sales({ fy: GYR, total: GT.sales })],
  itc: ['.dsk-hero__fig, .biz-head__fig, .bizd-gcol .bizd-g__v, .bizd-g--q .is-lg .bizd-g__v', () => say.credit({ fy: GYR, k: GK })],
  comp: ['.dsk-hero__fig, .biz-head__fig, .bizd-g--fil .bizd-g__v, .bizd-lt .is-watch', () => say.filing({ fy: GYR, n: FILINGS.length, late: FILINGS.filter((f) => f.late), fees: FEES, diff: Object.entries(DIFF).map(([m, v]) => [m, v]), name: (m) => FULLM[m] })],
  itr: ['.dsk-hero__fig, .dsk-fact__val, .biz-head__fig, .bizd-went2 b', () => say.profit({ fy: S.fy, latest: S.fy === YEARS[0] })],
  itr0: ['', () => say.profit({ fy: YEARS[0], latest: true })],
  bank: ['.dsk-hero__fig, .dsk-fact__val, .biz-head__fig, .bizd-big b', () => { const V = bankView();
    if (V.bounced) return { ...say.bounces({ n: V.bounced, wrote: V.got }), txt: `You issued <b>${V.got} cheques</b> from ${V.span} 2026 and <b>${V.bounced} bounced</b>, both in November. Your SBI account ••4821 didn’t have enough money on the days they came in.` };
    return say.bank({ months: V.months, inn: V.inn, out: V.out, bounced: V.bounced, period: `${V.span} 2026`, part: V.part }); }],
  bank3: ['', () => say.bank({ months: BANK.months.slice(3), inn: bankSum(BANK.inn).slice(3), out: bankSum(BANK.out).slice(3), bounced: sum(CHQ.bounced.slice(3)), period: PERIODS[3].long, part: bobDue() })],
  bmrbal: ['.bizd-lead .dsk-hero__fig', () => { const was = [S.acct, S.per]; S.acct = 'all'; S.per = 6; const V = bankView(); [S.acct, S.per] = was; const n = V.whole.length; return say.balance({ avg: V.avg, was: V.avg / (1 + V.vs.avg / 100), months: V.months.slice(0, n), bal: V.whole, part: V.part }); }],
  bmr: ['.dsk-fact__val, .biz-swipe__slide:first-child .biz-srch', () => say.rank({ n: FILINGS.length, late: LATE_N })],
};
function liveInsights() {
  const here = S.route === 'gst' ? S.gtab : S.route;
  liven(app, [...app.querySelectorAll('.biz-insight, .bizd-mread__h')].filter((el) => !el.querySelector('.skel, .sk')).map((el) => {
    const id = el.dataset.ins || here; const X = INS[id]; if (!X) return {}; const bubble = el.closest('.biz-bubble, .bizd-bubble, .bizd-mread__top'); const [from, tell] = X;
    if (!bubble) return { id: `${id}-line`, el, box: el, say: tell };
    return { id, el, box: bubble, bubble: true, from: () => [...app.querySelectorAll(from)].filter((n) => !n.closest('.dsk-modal, .sheet')), say: tell };
  }));
}
function after(freshRender) {
  liveInsights();
  desk?.after(freshRender);
  wireSwipes();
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
    const pickAt = (e) => { const C = CHARTS[id]; if (!C) return; const r = c.getBoundingClientRect(); const n = +c.dataset.n; const ins = (C.inset / C.w) * r.width;
      pickI(Math.round(Math.min(Math.max((e.clientX - r.left - ins) / (r.width - 2 * ins), 0), 1) * (n - 1))); };
    const pickI = (i) => { const C = CHARTS[id]; if (!C || S.pick[id] === i) return; S.pick[id] = i; draw(i); };
    const draw = (i) => { const C = CHARTS[id];
      const box = document.createElement('div'); box.innerHTML = areaChart(id, C.labels, C.a, C.b, i, C.names, C) + (C.figs ? C.figs(i) : '');
      const nc = box.querySelector('.biz-ac'); c.querySelector('svg').replaceWith(nc.querySelector('svg'));
      const tip = nc.querySelector('.biz-ac__tip'); if (tip) c.querySelector('.biz-ac__tip')?.replaceWith(tip);
      if (C.figs) app.querySelector(`[data-figs="${id}"]`)?.replaceWith(box.querySelector('[data-figs]')); };
    // fit: drawn at the size its card gives it, so the line stays thin and the labels stay 12px at any width
    if (CHARTS[id]?.fit) new ResizeObserver(() => { const C = CHARTS[id]; const w = c.clientWidth; const h = c.clientHeight; if (!C || !w || (C.w === w && C.h === h)) return; C.w = w; C.h = h; C.inset = parseFloat(getComputedStyle(c.parentElement).paddingLeft) || C.inset; draw(S.pick[id] ?? C.labels.indexOf(c.querySelector('.is-on')?.textContent)); }).observe(c);
    c.addEventListener('pointerdown', pickAt);
    // a mouse picks by pointing (desktop); touch still taps or drags. Arrow keys step through the years or months.
    c.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') pickAt(e); });
    c.tabIndex = 0;
    c.addEventListener('keydown', (e) => { const n = +c.dataset.n; const cur = S.pick[id] ?? n - 1;
      const to = { ArrowLeft: cur - 1, ArrowRight: cur + 1, Home: 0, End: n - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); pickI(Math.min(Math.max(to, 0), n - 1)); });
  });
}
const counted = new Set(); const seen = new Set();
function finishReading() { const sc = app.querySelector('.sheet-scrim'); const done = () => { const had = S.has; S.sheet = null; S.add = null; S.gu = null; S.reading = -1; S.has = true; S.iup.add(YEARS[0]); S.tab = 'overview'; S.fy = YEARS[0]; S.toast = `${full(YEARS[0])} return ${had ? 'updated' : 'added'}`; render(); }; if (!sc || reduced) return done(); sc.classList.add('is-closing'); setTimeout(done, 220); }
/* ---------- Add your GST returns, one step at a time ---------- */
const GUSER = { Gujarat: 'ratanfabrics_gj', Maharashtra: 'ratanfabrics_mh', Rajasthan: 'ratanfabrics_rj' }; // from onboarding
const GU_OTP = '318205'; const monthly = (st) => GSTINS.find(([x]) => x === st)[2] === 'Monthly';
// a quarterly filer's November goes in with the October to December return, due in January
const guMonths = (st) => ['April 2025', 'May 2025', 'June 2025', 'July 2025', ...(monthly(st) ? ['November 2026'] : [])];
const guSpan = (st) => `April to July 2025${monthly(st) ? ' and November 2026' : ''}`;
const guSales = (st) => sum(GBASE.slice(0, 4).map((v) => Math.round(v * GSH[st] * 10) / 10));
const gu = () => { if (!S.gu) { const left = gstLeft(); const st = left.includes(S.gstin) ? S.gstin : left[0] || 'Gujarat'; S.gu = { st, step: 'pick', user: GUSER[st], otp: '' }; } return S.gu; };
const guHead = (title, sub) => `<div class="sheet__head"><h2 class="sheet__title">${title}</h2><p>${sub}</p></div>`;
const guFoot = (main, alt = '') => `<div class="bizd-foot">${main}${alt ? `<div class="dsk-modal__alt">${alt}</div>` : ''}</div>`;
// The sky on top carries the missing returns, one sheet a month (art: BMR intro): they gather behind the lock for the
// OTP and are ticked as they come in. desktop.js moves them from one step to the next.
const guScene = (g) => { const ms = guMonths(g.st); const inN = g.step === 'get' ? g.n : g.step === 'done' ? ms.length : 0;
  return `<div class="bizd-scene is-${g.step}" aria-hidden="true"><div class="bizd-scene__sky"><div class="dsk-hero__drift" style="${drift(100, 0)}">${'<span><img src="../dashboard/img/cloud-left.webp" alt=""><img src="../dashboard/img/cloud-right.webp" alt=""></span>'.repeat(3)}</div></div>
    ${ms.map((m, i) => { const [mo, y] = m.split(' '); return `<span class="bizd-ret ${i < inN ? 'is-in' : ''}" data-m="${m}" style="--o:${i - (ms.length - 1) / 2}"><b>${mo.slice(0, 3)}</b><small>${y}</small>${i < inN ? icon('check-circle-bold', 24) : ''}</span>`; }).join('')}
    ${g.step === 'otp' ? `<span class="bizd-scene__lock">${icon('lock-keyhole', 24)}</span>` : ''}</div>`; };
const userErr = (v) => (/\s/.test(v.trim()) ? 'A username can’t have spaces.' : '');
const GU_STEPS = {
  pick: (g) => `${guHead('Add your GST returns', 'Pick a GSTIN and we’ll bring in the months it’s missing.')}
    <ul class="bizd-gu" role="radiogroup" aria-label="GSTIN">${gstLeft().map((st) => `<li><button type="button" role="radio" aria-checked="${st === g.st}" data-act="gu-pick" data-id="${st}"><span class="biz-radio" aria-hidden="true"></span><span class="bizd-gu__t"><b>${st}</b>${GSTINS.find(([x]) => x === st)[1]}</span><span class="bizd-gu__n">${guMonths(st).length} missing<span class="sr-only">, ${guSpan(st)}</span></span></button></li>`).join('')}
      ${[...S.gup].map((st) => `<li class="is-done">${icon('check-circle-bold', 20)}<span class="bizd-gu__t"><b>${st}</b>${GSTINS.find(([x]) => x === st)[1]}</span><span class="bizd-gu__n">Up to date</span></li>`).join('')}</ul>
    ${ui.textField({ label: `Your gst.gov.in username for ${g.st}`, value: g.user, error: userErr(g.user), id: 'gu-user', attrs: { 'data-gu': 'user', autocomplete: 'off', spellcheck: 'false' } })}
    ${guFoot(btn('Send OTP', 'gu-send', { disabled: !g.user.trim() || !!userErr(g.user) }), `<p class="bizd-foot__note">${icon('lock-keyhole-minimalistic', 16)}We can only read your returns.</p>`)}`,
  otp: (g) => `${guHead('Enter the OTP', g.bank ? `The Account Aggregator sent it to ${g.phone}.` : `We sent it to the mobile number on your ${g.st} GSTIN.`)}
    <div class="bizd-otpw ${g.err ? 'is-error' : ''}"><div class="bizd-otp">${otpBoxes(g.otp)}<input class="bizd-otp__in" id="gu-otp" data-gu="otp" data-gufocus inputmode="numeric" maxlength="6" autocomplete="one-time-code" value="${g.otp}" aria-label="6-digit OTP" ${g.err ? 'aria-invalid="true" aria-describedby="gu-otp-e"' : ''}></div>
      ${g.err ? `<p class="field__help" id="gu-otp-e" role="alert">${icon('danger-circle', 14)}${g.err}</p>` : ''}<p class="bizd-otp__re" data-resend>${resendTx(g)}</p></div>
    ${guFoot(btn('Verify', 'gu-verify', { disabled: g.otp.length < 6 }), btn('Back', 'gu-back', { variant: 'ghost', iconLeft: 'alt-arrow-left' }))}`,
  get: (g) => guHead(`Getting your ${g.st} returns`, `<span aria-live="polite">${g.n} of ${guMonths(g.st).length} months added</span>`),
  done: (g) => { const left = gstLeft(); const next = left[0]; const sales = `${lakh(guSales(g.st))} of sales added to FY 2025-26.`;
    return `${next ? guHead(`${g.st} is up to date`, `${sales} ${left.length === 1 ? `Only ${next} is left.` : `${left.length} GSTINs are left.`}`) : guHead('All your GST returns are in', 'FY 2025-26 now has all 12 months, for every GSTIN.')}
    ${guFoot(next ? btn(`Add ${next}`, 'gu-next', { attrs: { 'data-gufocus': '' } }) : btn('See your GST returns', 'close', { attrs: { 'data-gufocus': '' } }), next ? btn('Do the rest later', 'close', { variant: 'ghost' }) : '')}`; },
  fail: (g) => `${guHead('The GST portal didn’t respond', `Nothing was added for ${g.st}. Try again in a few minutes.`)}
    ${guFoot(btn('Try again', 'gu-send', { attrs: { 'data-gufocus': '' } }), btn('Close', 'close', { variant: 'ghost' }))}`,
};
/* ---------- Add a GSTIN: OPL's three steps (pick one on your PAN, OTP, fetch) in the dialog above. The OTP step is shared ---------- */
const lkNew = (done = S.glink) => ({ link: true, st: gstOpen(done)[0]?.[0], step: 'pick', user: '', otp: '' });
const LK_QS = [['Q1', 'Apr–Jun'], ['Q2', 'Jul–Sep'], ['Q3', 'Oct–Dec'], ['Q4', 'Jan–Mar']];
const lkSales = (st) => money(sum(GBASE.map((v) => Math.round(v * GSH[st] * 10) / 10)));
// The same sheets: one a GSTIN (its state code and state) while you pick, then one a quarter as its returns come in
const lkScene = (g) => { const inN = g.step === 'get' ? g.n : LK_QS.length;
  const its = ['get', 'done'].includes(g.step) ? LK_QS.map(([a, b], i) => [a, b, i < inN]) : [...GSTINS.map((x) => [...x, true]), ...gstOpen()].map(([st, id, , on]) => [id.slice(0, 2), st, on, st === g.st]);
  return `<div class="bizd-scene is-${g.step} is-link" aria-hidden="true"><div class="bizd-scene__sky"><div class="dsk-hero__drift" style="${drift(100, 0)}">${'<span><img src="../dashboard/img/cloud-left.webp" alt=""><img src="../dashboard/img/cloud-right.webp" alt=""></span>'.repeat(3)}</div></div>
    ${its.map(([a, b, on, up], i) => `<span class="bizd-ret ${on ? 'is-in' : ''} ${up ? 'is-up' : ''}" data-m="${a}${b}" style="--o:${i - (its.length - 1) / 2}"><b>${a}</b><small>${b}</small>${on ? icon('check-circle-bold', 24) : ''}</span>`).join('')}
    ${g.step === 'otp' ? `<span class="bizd-scene__lock">${icon('lock-keyhole', 24)}</span>` : ''}</div>`; };
const LK_STEPS = {
  pick: (g) => `${guHead('Add a GSTIN', `Your PAN has ${GBASE_N + GOPEN.length} GSTINs, and ${GSTINS.length} are already linked.`)}
    <ul class="bizd-gu" role="radiogroup" aria-label="GSTIN">${gstOpen().map(([st, id]) => `<li><button type="button" role="radio" aria-checked="${st === g.st}" data-act="gu-pick" data-id="${st}"><span class="biz-radio" aria-hidden="true"></span><span class="bizd-gu__t"><b>${st}</b>${id}</span><span class="bizd-gu__n is-open">Not linked</span></button></li>`).join('')}
      ${GSTINS.map(([st, id]) => `<li class="is-done">${icon('check-circle-bold', 20)}<span class="bizd-gu__t"><b>${st}</b>${id}</span><span class="bizd-gu__n">Linked</span></li>`).join('')}</ul>
    ${ui.textField({ label: `Your gst.gov.in username for ${g.st}`, value: g.user, error: userErr(g.user), help: 'We’ll send an OTP to the mobile number on this GSTIN.', id: 'gu-user', attrs: { 'data-gu': 'user', autocomplete: 'off', spellcheck: 'false' } })}
    ${guFoot(btn('Send OTP', 'gu-send', { disabled: !g.user.trim() || !!userErr(g.user) }), `<p class="bizd-foot__note">${icon('lock-keyhole-minimalistic', 16)}We can only read your returns.</p>`)}`,
  get: (g) => guHead(`Getting your ${g.st} returns`, `<span aria-live="polite">${g.n * 3} of 12 months added</span>`),
  done: (g) => { const [next] = gstOpen();
    return `${guHead(`${g.st} is linked`, `${lkSales(g.st)} of sales added to FY 2025-26.`)}
    ${guFoot(btn(`See ${g.st} returns`, 'lk-see', { attrs: { 'data-gufocus': '' } }), next ? btn(`Add ${next[0]}`, 'gu-next', { variant: 'ghost' }) : '')}`; },
  fail: (g) => `${guHead('The GST portal didn’t respond', `${g.st} isn’t linked yet. Try again in a few minutes.`)}
    ${guFoot(btn('Try again', 'gu-send', { attrs: { 'data-gufocus': '' } }), btn('Close', 'close', { variant: 'ghost' }))}`,
};
const otpBoxes = (v) => Array.from({ length: 6 }, (_, i) => `<span class="bizd-otp__b ${i < v.length ? 'is-full' : ''} ${i === Math.min(v.length, 5) ? 'is-focus' : ''}" aria-hidden="true">${v[i] || ''}</span>`).join('');
const resendTx = (g) => (g.wait > 0 || g.wait === undefined ? `Resend OTP in 0:${String(g.wait ?? 30).padStart(2, '0')}` : '<button type="button" class="biz-link" data-act="gu-send">Resend OTP</button>');
const guGo = (step, more = {}) => { Object.assign(S.gu, { err: '' }, more, { step }); render(false); app.querySelector('[data-gufocus]')?.focus({ preventScroll: true }); };
function guTick(g) { // the resend countdown, written in place so typing isn't interrupted
  if (S.gu !== g || g.step !== 'otp') return; g.wait -= 1; const el = app.querySelector('[data-resend]'); if (el) el.innerHTML = resendTx(g); if (g.wait > 0) later(() => guTick(g), 1000);
}
function guOtp(v) { const g = S.gu; g.otp = v.replace(/\D/g, '').slice(0, 6); const box = app.querySelector('.bizd-otp'); if (!box) return;
  box.querySelectorAll('.bizd-otp__b').forEach((b) => b.remove()); box.insertAdjacentHTML('afterbegin', otpBoxes(g.otp)); const f = box.querySelector('input'); if (f.value !== g.otp) f.value = g.otp;
  if (g.err) { g.err = ''; const w = box.closest('.bizd-otpw'); w.classList.remove('is-error'); w.querySelector('#gu-otp-e')?.remove(); f.removeAttribute('aria-invalid'); }
  app.querySelector('[data-act="gu-verify"]').disabled = g.otp.length < 6; }
const guCount = (g) => (g.itr ? READ_STEPS.length : g.bank ? (g.link ? 3 : BK_READ.length) : g.link ? LK_QS.length : guMonths(g.st).length);
function guFetch() { if (S.gu.link && S.gu.bank && S.gu.how === 'aa' && S.gu.step === 'otp') { guGo('found'); return; } guGo('get', { n: 0 }); guRun(); }
function guRun() { const g = S.gu; const all = guCount(g); const slow = g.itr || g.bank; // reading a file takes a beat longer than a month arriving
  const step = () => { if (S.gu !== g) return; g.n += 1; if (g.n < all) { render(false); later(step, reduced ? 150 : slow ? 800 : 520); return; }
    render(false); later(() => { if (S.gu !== g) return; guDone(g); S.flash = true; guGo('done'); }, 420); };
  later(step, reduced ? 150 : 700); }
function guDone(g) {
  if (g.itr) { S.iup.add(g.fy); if (g.fy === YEARS[0]) S.idue = null; S.has = true; S.fy = g.fy; S.tab = 'overview'; return; }
  if (g.bank) { if (g.link) S.blink = ['hdfc']; else S.bin = true; S.pick.bank = perLast(); return; }
  S.gup.add(g.st); if (g.link) { S.glink = [...S.glink, g.st]; syncGstins(); } if (!gstLeft().length || S.gup.size === GSTINS.length) S.gadd = true;
}
/* ---------- Bank statements and ITR, in the same dialog. OPL's own steps (their prototype, 24 Dec): bank by account
   aggregator (no aggregator is named: OPL, 19 Dec) or by PDF, one account at a time; ITR by file only, for one year, on your PAN ---------- */
const skyBand = () => `<div class="bizd-scene__sky"><div class="dsk-hero__drift" style="${drift(100, 0)}">${'<span><img src="../dashboard/img/cloud-left.webp" alt=""><img src="../dashboard/img/cloud-right.webp" alt=""></span>'.repeat(3)}</div></div>`;
// its: [top line, second line, in yet, stands out, bank logo]
const scene = (g, its, cls = '') => `<div class="bizd-scene is-${g.step === 'in' ? 'pick' : g.step} is-link ${cls}" aria-hidden="true">${skyBand()}
    ${its.map(([a, b, on, up, logo], i) => `<span class="bizd-ret ${on ? 'is-in' : ''} ${up ? 'is-up' : ''}" data-m="${a}${b}" style="--o:${i - (its.length - 1) / 2}">${logo ? `<span class="bizd-ret__logo">${logo === '+' ? icon('add', 16) : `<img src="${FH(logo)}" alt="">`}</span>` : ''}<b>${a}</b><small>${b}</small>${on ? icon('check-circle-bold', 24) : ''}</span>`).join('')}
    ${g.step === 'otp' ? `<span class="bizd-scene__lock">${icon('lock-keyhole', 24)}</span>` : ''}</div>`;
// The file, before and after it's picked. The prototype doesn't open the computer's own picker: it stands in a sample file
const fileBox = (g, title, hint, name) => (g.file ? `<div class="bizd-file is-on">${icon('document-text', 20)}<span class="bizd-file__t"><b>${name}</b><small>Ready to add</small></span>${ui.iconButton({ name: 'close', size: 'sm', label: 'Remove this file', attrs: { 'data-act': 'up-clear' } })}</div>`
  : `<button type="button" class="bizd-file" data-act="up-file" data-gufocus>${icon('upload', 20)}<span class="bizd-file__t"><b>${title}</b><small>${hint}</small></span></button>`);
const pickRow = (act, id, on, title, sub, side, open = false) => `<li><button type="button" role="radio" aria-checked="${on}" data-act="${act}" data-id="${id}"><span class="biz-radio" aria-hidden="true"></span><span class="bizd-gu__t"><b>${title}</b>${sub}</span><span class="bizd-gu__n ${open ? 'is-open' : ''}">${side}</span></button></li>`;
const doneRow = (title, sub, side) => `<li class="is-done">${icon('check-circle-bold', 20)}<span class="bizd-gu__t"><b>${title}</b>${sub}</span><span class="bizd-gu__n">${side}</span></li>`;
const footNote = (text) => `<p class="bizd-foot__note">${icon('lock-keyhole-minimalistic', 16)}${text}</p>`;
const retry = (act = 'gu-retry', label = 'Try again') => guFoot(btn(label, act, { attrs: { 'data-gufocus': '' } }), btn('Close', 'close', { variant: 'ghost' }));

const BK_READ = ['Opening your November statement', 'Adding up credits and debits'];
const bkNew = (link = false) => ({ bank: true, link, how: 'aa', step: 'pick', phone: '98765 43210', otp: '', pw: '', file: false });
const phoneOk = (v) => v.replace(/\D/g, '').length === 10;
const bkScene = (g) => { const inN = g.step === 'done' || (g.step === 'get' && g.n >= guCount(g));
  if (g.link) { const found = ['found', 'get', 'done'].includes(g.step); return scene(g, [['SBI', '••4821', true, false, 'sbi.png'], ['BoB', '••0937', true, false, 'bob.png'], found ? ['HDFC', '••6897', inN, true, 'hdfc.svg'] : ['New', 'account', false, true, '+']], 'is-few'); }
  return scene(g, [['Aug', '2026', true], ['Sep', '2026', true], ['Oct', '2026', true], ['Nov', '2026', inN, true]].map((x) => [x[0], x[1], x[2], x[3], 'bob.png'])); };
const BK_STEPS = {
  // one thing at a time (Shreya, 24 Dec: "split into two steps"): how to add it, then the number or the file
  pick: (g) => `${g.link ? guHead('Add a bank account', 'We’ll read its last 6 months.') : guHead('Update Bank of Baroda', 'Add your November statement.')}
    <ul class="bizd-gu" role="radiogroup" aria-label="How to add it">${pickRow('bk-how', 'aa', g.how === 'aa', 'Fetch from Account Aggregator', '', '')}${pickRow('bk-how', 'pdf', g.how === 'pdf', g.link ? 'Upload PDF statements' : 'Upload PDF statement', '', '')}</ul>
    ${guFoot(btn('Continue', 'bk-in'), footNote('We can only read your statements.'))}`,
  in: (g) => `${g.how === 'aa' ? `${guHead('Enter your mobile number', `Use the one linked to ${g.link ? 'the account you’re adding' : 'your Bank of Baroda account'}.`)}
    ${ui.textField({ label: 'Mobile number', value: g.phone, id: 'gu-phone', attrs: { 'data-gu': 'phone', 'data-gufocus': '', inputmode: 'numeric', autocomplete: 'off' } })}`
      : `${guHead('Upload your statement', 'Download the PDF from your bank’s website or app first.')}
    <div class="bizd-filew">${fileBox(g, g.link ? 'Choose your statement' : 'Choose your November statement', g.link ? 'A PDF of the last 6 months' : 'The PDF for account ••0937', g.link ? 'HDFC_Jun-Nov-2026.pdf' : 'BoB_0937_Nov-2026.pdf')}
      ${g.file ? ui.textField({ label: 'PDF password, if it has one', type: 'password', value: g.pw, id: 'gu-pw', attrs: { 'data-gu': 'pw', autocomplete: 'off' } }) : ''}</div>`}
    ${guFoot(g.how === 'aa' ? btn('Send OTP', 'gu-send', { disabled: !phoneOk(g.phone) }) : btn('Add statement', 'up-go', { disabled: !g.file }), btn('Back', 'bk-back', { variant: 'ghost', iconLeft: 'alt-arrow-left' }))}`,
  otp: (g) => GU_STEPS.otp(g),
  found: () => `${guHead('We found your HDFC account', 'Add it to see its money with your other accounts.')}
    <ul class="bizd-gu" aria-label="Accounts on this number"><li class="is-new">${acctLogo('hdfc.svg')}<span class="bizd-gu__t"><b>HDFC Bank</b>••6897</span><span class="bizd-gu__n is-open">Not added</span></li>${doneRow('State Bank of India', '••4821', 'Added')}${doneRow('Bank of Baroda', '••0937', 'Added')}</ul>
    ${guFoot(btn('Add HDFC Bank', 'bk-add', { attrs: { 'data-gufocus': '' } }), btn('Not now', 'close', { variant: 'ghost' }))}`,
  get: (g) => (g.link ? guHead('Getting your HDFC statements', `<span aria-live="polite">${g.n * 2} of 6 months added</span>`) : guHead('Reading your statement', `<span aria-live="polite">${BK_READ[Math.min(g.n, BK_READ.length - 1)]}</span>`)),
  done: (g) => { const k = g.link ? sum(BANK.inn) * SHARE.hdfc : BANK.inn[5] * SHARE.bob;
    return `${g.link ? guHead('HDFC Bank is added', `${lakh(k)} came in over the last 6 months.`) : guHead('Bank of Baroda is up to date', `${lakh(k)} came in during November.`)}
    ${guFoot(btn(g.link ? 'See this account' : 'See your statements', g.link ? 'bk-see' : 'close', { attrs: { 'data-gufocus': '' } }))}`; },
  fail: (g) => (g.how === 'pdf' ? `${guHead('We couldn’t open this PDF', 'Check the password, or download the statement again.')}${retry()}` : `${guHead('The bank didn’t respond', 'Nothing was added. Try again in a few minutes, or upload the PDF.')}${retry()}`),
};
const acctLogo = (src) => `<span class="biz-logo bizd-gu__logo"><img src="${FH(src)}" alt=""></span>`;

const itNew = (fy = YEARS[0]) => ({ itr: true, step: 'pick', fy, file: false });
const itOn = (y) => S.has && !(S.idue && y === YEARS[0]); // is that year's return in?
const itScene = (g) => scene(g, [...YEARS].reverse().map((y) => { const it = y === g.fy; return [short(y), 'ITR-6', g.step === 'done' ? itOn(y) : it ? g.step === 'get' && g.n >= READ_STEPS.length : itOn(y), it]; }), 'is-few');
const IT_STEPS = {
  pick: (g) => { const late = S.idue; const fresh = !S.has;
    return `${fresh || late ? guHead('Add your ITR', 'The return must be for PAN ••••689H.') : guHead('Update your ITR', 'It replaces the one we have for PAN ••••689H.')}
    <ul class="bizd-gu" role="radiogroup" aria-label="Financial year">${YEARS.map((y) => pickRow('it-fy', y, y === g.fy, full(y), '', itOn(y) ? `Filed on ${BOOKS[y].filed}` : 'Not added yet', !itOn(y))).join('')}</ul>
    ${fileBox(g, `Choose your ${full(g.fy)} return`, 'The JSON file, or the PDF with your computation', `ITR-6_FY${g.fy}.pdf`)}
    ${guFoot(btn(fresh || !itOn(g.fy) ? 'Add return' : 'Update return', 'up-go', { disabled: !g.file }), footNote('We can only read your return.'))}`; },
  get: (g) => guHead(`Reading your ${full(g.fy)} return`, `<span aria-live="polite">${READ_STEPS[Math.min(g.n, READ_STEPS.length - 1)]}</span>`),
  done: (g) => { const B = book(g.fy); return `${guHead(`${full(g.fy)} is up to date`, `Sales of ${crore(B.rev)} and a net profit of ${lakh(B.pat)}.`)}
    ${guFoot(btn('See your return', 'close', { attrs: { 'data-gufocus': '' } }))}`; },
  fail: () => `${guHead('This return is for another PAN', 'Choose the one for ••••689H. Nothing was changed.')}${retry('gu-retry', 'Choose another file')}`,
};

function openSheet(name) { S.sheet = name; render(false); }
function closeSheet(then) { const sc = app.querySelector('.sheet-scrim'); const finish = () => { S.sheet = null; S.add = null; S.gu = null; S.reading = -1; render(false); then?.(); }; if (!sc || reduced) { finish(); return; } sc.classList.add('is-closing'); setTimeout(finish, 220); }
function busy(el, ms, then) { if (!el) { then(); return; } el.classList.add('is-busy'); el.setAttribute('aria-busy', 'true'); el.disabled = true; setTimeout(then, reduced ? 0 : ms); }
// Back follows where you have been (20 Dec: it always went to Know your business). Home clears the trail; with nothing
// behind you, back returns to the hub you came from (core.js), else to Know your business.
const stack = [];
function goBack() {
  if (!stack.length) { if (backToOtherHub()) return; go('home'); return; }
  go(stack.pop(), { push: false });
}
function go(route, { push = true } = {}) { if (DESK && route === 'home') route = 'bmr';
  if (route === 'home' || route === 'bmr' && DESK) stack.length = 0; else if (push && route !== S.route) stack.push(S.route);
  S.back = route === 'home' || !push; S.route = route; S.sheet = null; S.swJump = false; S.ui = S.ui === 'offline' ? 'offline' : 'default'; if (route === 'itr') { S.tab = 'overview'; S.fy = S.idue ? YEARS[1] : YEARS[0]; S.open = new Set(); } if (route === 'bank') S.pick.bank = perLast(); if (route === 'gst') { S.gtab = S.gnext || 'sales'; S.gnext = null; S.pick.q = null; S.pick.ms = null; } render(); app.querySelector('.body')?.scrollTo({ top: 0 }); }

/* ---------------- Actions ---------------- */
const SOON = {};
const ACTS = {
  noop: () => {},
  soon: () => toast(DESK ? 'Outside this prototype' : 'Coming in the next version'),
  help: () => toast('An expert will call you within 2 hours'),
  // AI Mitra: js/shell.js opens it on mobile; desktop answers as the other hubs' desktops do until it has a design
  mitra: () => toast('AI Mitra is outside this prototype'),
  // Footer: at the platform level Business is here and js/shell.js opens the other hubs; inside, the section's own tabs
  nav: (el) => {
    const to = el.dataset.to;
    if (to === 'business') return app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    if (to.startsWith('g-')) { const t = to.slice(2); if (S.gtab !== t) { S.gtab = t; S.pick.q = null; S.pick.ms = null; render(false); } return app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }
    if (to === 'analytics' || to === 'gst') return S.route === to ? app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }) : go(to);
    if (to === 'itr' || to === 'bank') return S.route === to ? app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }) : go(to);
    if (to.startsWith('t-')) { const t = to.slice(2); if (S.tab !== t) { S.tab = t; render(false); } return app.querySelector('.body')?.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); }
    if (SOON[to]) return toast(`${SOON[to]} is coming next`);
    toast('Coming in the next version');
  },
  back: () => goBack(),
  'open-itr': () => go('itr'),
  'open-gst': (el) => { S.gnext = el.closest('.biz-home') ? HOME_GST[S.read][4] : 'sales'; go('gst'); },
  'open-swot': () => go('swot'),
  'open-gvb': () => go('bank'),
  'gst-sheet': (el) => { if (el.dataset.id === 'metrics') S.mdraft = [...S.metrics]; openSheet(el.dataset.id); },
  'gst-sheet-uncl': () => openSheet('uncl'),
  'gst-add': () => openSheet('gadd'),
  'gst-link': () => { S.gu = lkNew(); openSheet('gadd'); },
  'lk-see': () => ACTS['pick-gstin']({ dataset: { id: S.gu.st } }),
  'gu-pick': (el) => { const st = el.dataset.id; if (st === S.gu.st) return; Object.assign(S.gu, { st, user: S.gu.link ? '' : GUSER[st] }); render(false); app.querySelector(`[data-act="gu-pick"][data-id="${st}"]`)?.focus({ preventScroll: true }); },
  'gu-send': (el) => { const g = S.gu; busy(el, 700, () => { if (S.gu !== g) return; guGo('otp', { otp: '', wait: 30 }); later(() => guTick(g), 1000); later(() => { if (S.gu === g && g.step === 'otp' && !g.otp && !g.err) guOtp(GU_OTP); }, 2600); }); },
  'gu-back': () => guGo(S.gu.bank ? 'in' : 'pick', { otp: '' }),
  'gu-retry': () => guGo(S.gu.bank ? 'in' : 'pick', { file: false, pw: '', otp: '' }),
  'bk-in': () => guGo('in'),
  'bk-back': () => { guGo('pick', { file: false, pw: '' }); app.querySelector('[data-act="bk-how"][aria-checked="true"]')?.focus({ preventScroll: true }); },
  'bk-how': (el) => { const how = el.dataset.id; if (how !== S.gu.how) { S.gu.how = how; render(false); } app.querySelector(`[data-act="bk-how"][data-id="${how}"]`)?.focus({ preventScroll: true }); },
  'bk-add': () => { S.gu.step = 'get'; guFetch(); },
  'bk-see': () => ACTS['pick-acct']({ dataset: { id: 'hdfc' } }),
  'bank-link': () => { S.gu = bkNew(true); openSheet('bup'); },
  'it-fy': (el) => { const y = el.dataset.id; if (y !== S.gu.fy) { Object.assign(S.gu, { fy: y, file: false }); render(false); } app.querySelector(`[data-act="it-fy"][data-id="${y}"]`)?.focus({ preventScroll: true }); },
  'up-file': () => { S.gu.file = true; render(false); (app.querySelector('#gu-pw') || app.querySelector('[data-act="up-go"]'))?.focus({ preventScroll: true }); },
  'up-clear': () => { Object.assign(S.gu, { file: false, pw: '' }); render(false); app.querySelector('[data-act="up-file"]')?.focus({ preventScroll: true }); },
  'up-go': (el) => { const g = S.gu; busy(el, 600, () => { if (S.gu === g) guFetch(); }); },
  'gu-verify': (el) => { const g = S.gu; busy(el, 900, () => { if (S.gu !== g) return; if (g.otp === GU_OTP) guFetch(); else guGo('otp', { otp: '', err: 'That OTP isn’t right. Check it and try again.' }); }); },
  'gu-next': () => { S.gu = S.gu.link ? lkNew() : null; gu(); render(false); app.querySelector('[data-act="gu-pick"]')?.focus({ preventScroll: true }); },
  'pick-gstin': (el) => { const v = el.dataset.id; closeSheet(() => { if (v !== S.gstin) { S.gstin = v; S.flash = true; S.pick.q = null; S.pick.ms = null; S.pick.gm = null; S.toast = `Showing ${v === 'all' ? 'all GSTINs' : v}`; render(); } }); },
  'pick-gfy': (el) => { const v = el.dataset.id; closeSheet(() => { if (v !== S.gfy) { S.gfy = v; S.flash = true; S.pick.q = null; S.pick.ms = null; S.pick.gm = null; S.toast = `Showing ${full(v)}`; render(); } }); },
  metric: (el) => { const k = el.dataset.id; if (S.mdraft.includes(k)) S.mdraft = S.mdraft.filter((x) => x !== k); else if (S.mdraft.length < 3) S.mdraft = [...S.mdraft, k]; render(false); },
  'metrics-save': () => { const m = S.mdraft; closeSheet(() => { if (m.length) { S.metrics = m; render(false); } }); },
  'pick-series': (el) => { const k = el.dataset.id; closeSheet(() => { S.series = k; S.pick.gm = null; render(false); }); },
  mb: (el) => { S.pick[el.dataset.id] = +el.dataset.i; render(false); },
  qb: (el) => { const i = +el.dataset.i; S.pick.q = S.pick.q === i ? null : i; render(false); },
  ms: (el) => { const i = +el.dataset.i; S.pick.ms = S.pick.ms === i ? null : i; render(false); },
  bsrc: (el, e) => { e.preventDefault(); const id = el.dataset.id; if (S.bopen.has(id)) S.bopen.delete(id); else S.bopen.add(id); el.closest('details').open = S.bopen.has(id); },
  reminder: () => toast('We’ll remind you 3 days before each GST due date'),
  'swot-more': (el) => { const k = +el.dataset.i; if (S.swot.has(k)) S.swot.delete(k); else S.swot.add(k); render(false); },
  'look-gap': () => toast('You can add a reason for lenders here, in the next version'),
  'open-bank': () => go('bank'),
  // Credit bureau → Finance Hub's My loans, in the view on screen
  // BMR insights' factor tiles (desktop), Finance Hub's flip: in place, no re-render
  'cmr-flip': (el) => { const li = el.closest('.cfc'); const on = li.classList.toggle('is-flipped'); const fr = li.querySelector('.cfc__front'); li.querySelector('.bizd-cfc__hit')?.setAttribute('aria-pressed', String(on)); fr.inert = on; li.querySelector('.cfc__back').inert = !on; (on ? li.querySelector('.bizd-cfc__flip') : li.querySelector('.bizd-cfc__hit'))?.focus({ preventScroll: true }); },
  'itr-tab': (el) => { go('itr'); S.tab = el.dataset.id; render(false); },
  'to-offers': () => { location.href = `${asset('../loan-application/')}${DESK ? '?view=desktop' : ''}#offers`; },
  'to-loans': () => { location.href = `${asset('../loan-application/')}${DESK ? '?view=desktop' : ''}#mine`; },
  'bank-acct': () => openSheet('acct'),
  'bank-per': () => openSheet('per'),
  'bank-cash': () => openSheet('cash'),
  'bank-tab': (el) => openSheet(el.dataset.id),
  'bank-update': () => { if (GDUE) { S.gu = bkNew(); openSheet('bup'); } else openSheet('update'); },
  'pick-acct': (el) => { const a = el.dataset.id; closeSheet(() => { if (a !== S.acct) { S.acct = a; if (!PER_IDS().includes(S.per)) { S.per = 6; S.pick.bank = perLast(); } S.toast = `Showing ${ACCTS[a].name}`; render(); } }); },
  'pick-per': (el) => { const n = +el.dataset.id; closeSheet(() => { if (n !== S.per) { S.per = n; S.pick.bank = perLast(); S.toast = `Showing ${perSay()}`; render(); } }); },
  'bank-go': (el) => busy(el, 900, () => closeSheet(() => { S.stale = false; S.bin = true; S.toast = 'Statements updated, up to today'; render(); })),
  'open-analytics': () => go('analytics'),
  'swipe-to': (el) => { const w = el.closest('[data-swipe]'); const tr = w?.querySelector('.biz-swipe__track'); if (tr) tr.scrollTo({ left: +el.dataset.i * tr.clientWidth, behavior: reduced ? 'auto' : 'smooth' }); },
  'look-late': () => { S.gnext = 'comp'; go('gst'); },
  'look-cheques': () => { go('bank'); const c = app.querySelector('#bank-chq'); const b = app.querySelector('.body'); if (c && c.matches('.bizd-chq')) c.scrollIntoView({ block: 'center' }); else if (c && b) b.scrollTop = c.offsetTop - 24; },
  bmr: () => go('bmr'),
  retry: (el) => busy(el, 700, () => { S.ui = 'default'; render(false); }),
  scrim: (el, e) => { if (e.target === el && !S.add && S.gu?.step !== 'get') closeSheet(); },
  year: () => openSheet('year'),
  'pick-year': (el) => { const y = el.dataset.id; closeSheet(() => { if (y !== S.fy) { S.fy = y; S.pick.itr = null; S.toast = `Showing ${full(y)}`; render(); } }); },
  ratio: (el) => { S.ratio = el.dataset.id; S.rfrom = S.sheet === 'rall'; // opened from All ratios: the panel offers the way back
    openSheet('ratio'); },
  acc: (el, e) => { e.preventDefault(); const id = el.dataset.id; const d = el.closest('details'); if (S.open.has(id)) S.open.delete(id); else S.open.add(id); d.open = S.open.has(id); const cur = currentJump(); history.replaceState(null, '', `${location.search}#${cur}`); document.querySelectorAll('[data-jump]').forEach((a) => (a.dataset.jump === cur ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'))); },
  // desktop's Download menu: one file of the return, saved as a PDF
  dl: (el) => { const n = { itr: 'Your ITR-6', pnl: 'Profit and loss', bs: 'Balance sheet', pay: 'Payment breakdown', lcr: 'Credit ledger', lcash: 'Cash ledger', bmoney: 'Monthly cash flow', bbal: 'Bank balance', bchq: 'Cheques', cash: 'Cash transactions' }[el.dataset.id] || 'Your return'; S.dpop = null; render(false); toast(`${n}, ${S.route === 'gst' ? gfyLabel() : S.route === 'bank' ? perSay() : full(S.fy)}, saved as PDF`); },
  download: (el) => busy(el, 600, () => { el.classList.remove('is-busy'); el.disabled = false; el.removeAttribute('aria-busy'); toast(`${full(S.fy)} summary saved as PDF`); }),
  'add-open': () => { if (GDUE) S.gu = itNew(S.has && !S.idue ? S.fy : YEARS[0]); openSheet('add'); },
  close: () => closeSheet(),
  'add-go': (el) => busy(el, 400, () => { S.add = el.dataset.id; S.reading = 0; render(false); }),
};
document.addEventListener('opl:asked', () => { if (S.sheet) closeSheet(); }); // js/shell.js: a side panel makes way for AI Mitra's answer
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el || !app.contains(el)) return;
  const fn = ACTS[el.dataset.act]; if (!fn) return; e.preventDefault(); e.stopPropagation(); fn(el, e);
});
app.addEventListener('input', (e) => { const k = e.target.dataset?.gu; if (!k || !S.gu) return; if (k === 'otp') { guOtp(e.target.value); return; }
  if (k === 'pw') { S.gu.pw = e.target.value; return; }
  if (k === 'phone') { S.gu.phone = e.target.value; app.querySelector('[data-act="gu-send"]').disabled = !phoneOk(e.target.value); return; }
  const was = userErr(S.gu.user); S.gu.user = e.target.value; const now = userErr(S.gu.user);
  if (was !== now) { const at = e.target.selectionStart; render(false); const f = app.querySelector('#gu-user'); f.focus({ preventScroll: true }); f.setSelectionRange(at, at); } else app.querySelector('[data-act="gu-send"]').disabled = !S.gu.user.trim() || !!now; });
app.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[role="link"][data-act]')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Escape' && S.sheet && !S.add && S.gu?.step !== 'get') closeSheet();
  if (e.key === 'Enter' && e.target.dataset?.gu) app.querySelector(e.target.dataset.gu === 'otp' ? '[data-act="gu-verify"]' : e.target.dataset.gu === 'pw' ? '[data-act="up-go"]' : '[data-act="gu-send"]')?.click();
});

let booted = false; // the first fromHash is the page you arrived on; later ones are presenter jumps
function fromHash() {
  if (booted) away(); booted = true; stack.length = 0;
  const h = location.hash.slice(1) || 'business'; const p = (PRESETS[h] || PRESETS.business)();
  const keep = { entered: S.entered, swv: S.swv };
  const was = S.route;
  S = { ...fresh(), ...keep, ...p };
  S.back = was === 'itr' && S.route === 'home';
  if (DESK && S.route === 'home') S.route = 'bmr'; // desktop has no Business home: BMR Analytics leads Intelligence
  render(); if (S.gu?.step === 'get') guRun();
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

if (DESK) {
  desk = (await import('./desktop.js')).mount({
    app, icon, ui, asset, FH, DB, reduced, STILL, render, toast, openSheet, closeSheet, go, busy,
    book, YEARS, prevOf, short, full, lakh, crore, money, moneyShort, pct, rupees, sum,
    RATIO, RGROUPS, fmtR, sameR, PNL, BS, stmList, NOW, PREV, GST, BANK, MONTHS, QTR, GVB, BAL, CHQ, CASH, ACCTS, PERIODS, perMenu, perSay, bankView, bankRead, peak, wentCard, lakhS, FULLM, BTAB, PANEL_ASK,
    FYM, GSTINS, GFYS, GFYKEYS, METRICS, SERIES, BUYERS, SUPPLIERS, TRADE, gfyLabel, gstinLabel, lateOf, compRead, dsum, yrOf, peakM, FULLM, unclQ,
    bobDue, bankSum, READ_ON, gstDue, novDue, gstLeft, gstOpen, guMonths, CREDIT, REPORT, BMR_GST, BMR_SRC, SWOT, SHEETS, SHEET_T, RECS, heroRead,
    areaChart, monthBars, donut, kv, legend, insight, look, vsLast, trend, rows, shareRows, tag, btn, sk, bmrBig, bullet,
    get S() { return S; },
    // GST figures for the GSTIN and year on screen (gstView recomputes them on every render)
    get G() { return { MISS, PART, GAPM, GAP, GB, GK, GFIL, GYR, GROWTH, GFY, GT, ITC, FILINGS, LATE_N, FEES, DIFF, PAY, SCORE, LED }; },
  });
}
fromHash();
