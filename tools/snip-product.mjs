// Snapshot real product cards from the kit's hubs into the landing page, exactly as the product draws them.
// Each card is cloned with its final computed styles inlined (and its ::before/::after as small rules), so it renders the
// same on the landing page with no hub CSS and no clash with the landing's own classes. Run it again whenever a hub's
// cards change:  node tools/snip-product.mjs http://localhost:4193   (a kit server must be running)
// To refresh only some keys and keep the rest as they are:  node tools/snip-product.mjs http://localhost:4193 bmr-sub,bmr-rank
// Writes screens/landing/product-snips.js: export const SNIPS = { key: html }.
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync, mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.argv[2] || 'http://localhost:4193').replace(/\/$/, '');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const D = { w: 1440, h: 900, dpr: 1 }; const M = { w: 390, h: 844, dpr: 1 };
// key: [viewport, url, [selector, index, before?, wait?] list]. Several pieces sit side by side in the order given. A piece's
// optional `before` is a script run in the hub first (awaited if it returns a promise; then `wait` ms, default 1200), so one
// key can hold a card before and after a real tap.
const JOBS = {
  // Loans (Shreya, 18 Dec): SBI's offer card -> tap Apply now -> the apply sheet the hub opens for SBI -> money on its way.
  // A 4th entry is a script run in the hub before the snapshot (a real tap, so the sheet is the product's own).
  'loans-1-m': [M, '/screens/loan-application/#offers', [['.lcard:has(img[src*="sbi"])', 0]]],
  'loans-2-m': [M, '/screens/loan-application/#offers', [['.sheet--apply', 0]], `document.querySelector('[data-act="apply-one"][data-id="sbi"]').click()`],
  'loans-3-m': [M, '/screens/loan-application/#disbursal', [['section.ccard', 0]]],
  // Subsidies (18 Dec, second pass): the key schemes as a deck -> the picked scheme and its benefits -> the estimate
  'subs-1-m': [M, '/screens/loan-application/#subsidies', [['article.scard', 0], ['article.scard', 1], ['article.scard', 2]]],
  'subs-2-m': [M, '/screens/loan-application/#sub-detail', [['.sdet__hero', 0], ['.bgrid', 0]]],
  'subs-3-m': [M, '/screens/loan-application/#sub-estimate', [['.sdet__hero', 0], ['.ebrk', 0]]],
  // Buyers and suppliers (Discovery Hub, 18 Dec): the businesses suggested for you (Sundar Textiles on top) -> Sundar's profile,
  // Connect tapped, request sent -> Sundar accepts -> Ask for quote: the enquiry, sent. Every state is the hub's own, after real taps.
  // Dashboard (18 Dec, Shreya: "use graphs and charts we have"): the Analytics charts, GST returns and bank statements
  'dash-1-m': [M, '/screens/business/#analytics', [['article.ccard.biz-rec', 0]]],
  'dash-2-m': [M, '/screens/business/#analytics', [['article.ccard.biz-rec', 1]]],
  // Dashboard step 3, "Get alerts before compliance deadlines pass" (20 Dec): BMR insights' GST card, late fees and the late returns
  'dash-3-m': [M, '/screens/business/#bmr', [['.biz-srcstack', 0]]],
  // Dashboard step 2, "Spot your strengths and risk areas early" (Shreya, 21 Dec: "use my SWOT analysis idea"): the business hub's
  // SWOT screen, its Strengths and Weaknesses cards
  'dash-swot-m': [M, '/screens/business/#swot', [['article.biz-swot__c', 0], ['article.biz-swot__c', 1]]],
  // Shreya, 21 Dec ("had this for swot"): her sticky-note SWOT board from BMR insights on desktop (Intelligence desktop
  // build, opl-kit-intelligence-desktop, port 4206 while it is unmerged): run with that server as the base for this key
  'dash-swot-d': [D, '/screens/business/?view=desktop#bmr', [['.bizd-board', 0]]],
  // BMR section cards (Shreya's Figma 73:12962, 20 Dec): the Subsidies hub's Gujarat Textile Policy card, and the bureau rank
  // sheet's "What affects your rank" with its four factor cards (final values: the snapshot runs with reduced motion)
  'bmr-sub': [M, '/screens/loan-application/#subsidies', [['article.scard', 0]]],
  'bmr-rank': [M, '/screens/loan-application/#cmr-sheet', [['.cmrh__sec', 0], ['ul.cfcs', 0]]],
  // Buyers and suppliers, "Who's looking for you" (21 Dec): each business card from the hub's home rails on its own, so the
  // landing can deal the ones that match a chip. Order = the rails' order on the hub's home.
  'biz-sundar': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 0]]],
  'biz-ambica': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 1]]],
  'biz-patel': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 2]]],
  'biz-kaveri': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 3]]],
  'biz-sachin': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 4]]],
  'biz-ambicadye': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 5]]],
  'biz-aarti': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 6]]],
  'biz-sangam': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 7]]],
  'biz-navrang': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 8]]],
  'mkt-1-m': [M, '/screens/discovery-hub/#home', [['.dh-rail .dh-card', 0], ['.dh-rail .dh-card', 2], ['.dh-rail .dh-card', 3]]],
  'mkt-2-m': [M, '/screens/discovery-hub/#profile', [['section.dh-pv__id', 0], ['.dh-actionbar .btn', 0],
    ['.dh-actionbar .btn', 0, `document.querySelector('.dh-actionbar [data-act="connect"]').click()`, 1500], ['.toast-app', 0, '', 0]]],
  'mkt-3-m': [M, '/screens/discovery-hub/#enquiry-ready', [['.sheet', 0], ['.toast-app', 0, `document.querySelector('.sheet [data-act="enq-send"]').click();
    new Promise((r) => { const t = setInterval(() => { if (document.querySelector('.toast-app')) { clearInterval(t); r(); } }, 100); })`, 700]]],
};

// runs in the hub page: returns the inlined HTML of one element
const SNAP = String(function snap(sel, idx, pre) {
  const el = document.querySelectorAll(sel)[idx]; if (!el) return null;
  document.getAnimations().forEach((an) => { try { an.finish(); } catch (_) { an.cancel(); } }); // final states, not mid-flip
  const fr = document.createElement('iframe'); fr.style.cssText = 'position:absolute;width:0;height:0;border:0'; document.body.append(fr);
  const dd = fr.contentDocument; const defs = new Map();
  const SKIP = /^(--|transition|animation|will-change|cursor|pointer-events|user-select|-webkit-user|-webkit-tap|caret|outline|scroll|overscroll|touch-action|margin-block|margin-inline|padding-block|padding-inline|inset-block|inset-inline|border-block|border-inline|block-size|inline-size|min-block|min-inline|max-block|max-inline|contain-intrinsic|view-transition|anchor|position-try|x$|y$|r$|cx$|cy$|d$)/;
  const INH = new Set(['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant', 'font-feature-settings', 'font-variation-settings', 'font-kerning', 'font-optical-sizing', 'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-transform', 'text-indent', 'white-space', 'white-space-collapse', 'text-wrap', 'text-wrap-mode', 'text-wrap-style', 'visibility', 'direction', 'list-style-type', 'list-style-position', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'font-synthesis', '-webkit-font-smoothing', 'text-rendering', 'hyphens', 'overflow-wrap', 'word-break', 'tab-size', 'quotes', 'font-stretch', 'text-underline-position']);
  const def = (tag, ns) => { const k = ns + tag; if (defs.has(k)) return defs.get(k);
    const e = ns ? dd.createElementNS(ns, tag) : dd.createElement(tag); (ns ? (dd.body.querySelector('svg') || dd.body.appendChild(dd.createElementNS(ns, 'svg'))) : dd.body).append(e);
    const cs = getComputedStyle(e); const o = {}; for (let i = 0; i < cs.length; i++) o[cs[i]] = cs.getPropertyValue(cs[i]); defs.set(k, o); return o; };
  const rules = []; let n = 0;
  const decl = (cs, d, parent) => { let s = ''; for (let i = 0; i < cs.length; i++) { const p = cs[i]; if (SKIP.test(p)) continue; const v = cs.getPropertyValue(p);
    if (v === d[p]) continue; if (parent && INH.has(p) && parent.getPropertyValue(p) === v) continue; s += `${p}:${v};`; } return s; };
  const walk = (src, pcs) => {
    if (src.nodeType === 3) return document.createTextNode(src.textContent);
    if (src.nodeType !== 1) return null;
    const ns = src.namespaceURI === 'http://www.w3.org/2000/svg' ? src.namespaceURI : '';
    const tag = src.localName; if (tag === 'script' || tag === 'style') return null;
    const cs = getComputedStyle(src); if (cs.display === 'none') return null;
    const out = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
    for (const a of src.attributes) { if (a.name === 'id' || a.name === 'class' || a.name === 'style' || a.name.startsWith('data-act') || a.name === 'tabindex') continue; out.setAttribute(a.name, a.value); }
    if (tag === 'img' && src.currentSrc) out.setAttribute('src', new URL(src.currentSrc, location.href).pathname);
    if (tag === 'img') out.removeAttribute('srcset');
    let st = decl(cs, def(tag, ns), pcs);
    if (!pcs) st += `margin:0;width:${cs.width};height:${tag === 'button' ? cs.height : 'auto'};min-height:0;`; // the card hugs its content (no row-stretched height); a button keeps its own
    out.setAttribute('style', st);
    for (const pe of ['::before', '::after']) { const p = getComputedStyle(src, pe); const c = p.getPropertyValue('content');
      if (!c || c === 'none' || c === 'normal') continue; const k = `${pre}${n++}`; out.classList.add(k);
      rules.push(`.${k}${pe}{${decl(p, def('span', ''), cs)}content:${c};}`); }
    for (const c of src.childNodes) { const w = walk(c, cs); if (w) out.append(w); }
    return out;
  };
  const root = walk(el, null);
  [...root.querySelectorAll('*')].filter((n) => /^Into account/.test(n.textContent.trim()) && n.textContent.trim().length < 40).forEach((n) => n.remove());
  const html = root.outerHTML; fr.remove();
  return { html, css: rules.join('') };
});

const prof = mkdtempSync(join(tmpdir(), 'snip-')); const PORT = 9341;
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 50; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(200); } }
const ONLY = process.argv[3] ? new Set(process.argv[3].split(',')) : null;
const OUT = join(ROOT, 'screens/landing/product-snips.js');
const SNIPS = ONLY && existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8').replace(/^[\s\S]*?export const SNIPS = /, '').replace(/;\s*$/, '')) : {};
for (const [key, [vp, path, pieces, pre]] of Object.entries(JOBS)) {
  if (ONLY && !ONLY.has(key)) continue;
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const pend = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d.result); pend.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const k = ++id; pend.set(k, r); ws.send(JSON.stringify({ id: k, method, params })); });
  await send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: vp.dpr, mobile: vp.w < 600 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); // final states, no mid-animation
  await send('Page.navigate', { url: BASE + '/' }); await sleep(500);
  await send('Runtime.evaluate', { expression: "sessionStorage.setItem('opl-present','1')" });
  await send('Page.navigate', { url: BASE + path }); await sleep(4500);
  if (pre) { await send('Runtime.evaluate', { expression: pre }); await sleep(2500); }
  const parts = [];
  for (const [sel, idx, before, wait] of pieces) {
    if (before) { await send('Runtime.evaluate', { expression: before, awaitPromise: true }); await sleep(wait ?? 1200); }
    const r = await send('Runtime.evaluate', { expression: `(${SNAP})(${JSON.stringify(sel)}, ${idx}, ${JSON.stringify(key.replace(/[^a-z0-9]/g, '') + parts.length + 'p')})`, returnByValue: true });
    const v = r.result.value; if (!v) { console.error('missing', key, sel); continue; } parts.push(v);
  }
  SNIPS[key] = parts.map((p) => `<div class="fr-snip__part">${p.css ? `<style>${p.css}</style>` : ''}${p.html}</div>`).join('');
  console.log(key, Math.round(SNIPS[key].length / 1024) + ' KB');
  ws.close(); await fetch(`http://127.0.0.1:${PORT}/json/close/${t.id}`);
}
chrome.kill(); await sleep(300); rmSync(prof, { recursive: true, force: true });
// paths relative to screens/landing/, so they load on GitHub Pages (the site lives under /opl-kit/) as well as locally
for (const k of Object.keys(SNIPS)) if (!ONLY || ONLY.has(k)) SNIPS[k] = SNIPS[k].replaceAll('src="/', 'src="../../').replaceAll(`${BASE}/`, '../../');
writeFileSync(OUT, `// Generated by tools/snip-product.mjs from the kit's hubs. Do not edit by hand: change the hub, then run it again.\nexport const SNIPS = ${JSON.stringify(SNIPS)};\n`);
