import { HUBS, PORTS, ready, hubUrl, pagesOf } from './hubs.js';
import { icon } from './icons.js';
import * as ui from './ui.js';

const ROOT = new URL('../', import.meta.url);
// The page you leave from, noted for back across hubs (js/core.js backToOtherHub); every hub page loads the shell
addEventListener('pagehide', () => { try { if (/\/screens\//.test(location.pathname)) sessionStorage.setItem('opl-from', location.href); } catch (_) { /* private mode */ } });
const html = document.documentElement;
const tab = {
  get: (k) => { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
  set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (_) { /* private mode */ } },
};
const typing = (t) => !!t?.closest?.('input, textarea, select, [contenteditable]');

/* ---------- Where we are ---------- */
const under = (p) => location.pathname.startsWith(new URL(p, ROOT).pathname);
const cur = HUBS.find((h) => pagesOf(h).some(under)) || null;
const view = 'desktop';

/* ---------- Where you were: each page's screen, kept for this tab ----------
   Leaving a hub keeps its screen (the hash every hub keeps in step with what's on screen); coming back opens it there,
   not on the hub's home. Hubs built ahead in the background open at their plain address and move to the kept screen
   as they're shown; a ported prototype (never built ahead) is opened at the kept screen directly. */
const spotKey = (u) => `opl-spot:${new URL(u, location.href).pathname}`;
const keepSpot = () => { if (cur && location.hash.length > 1) tab.set(spotKey(location.href), location.hash.slice(1)); };
addEventListener('pagehide', keepSpot);
const isPortUrl = (u) => PORTS.some((p) => new URL(u).pathname.startsWith(new URL(p, ROOT).pathname));
const addressOf = (h, hash) => { const u = hubUrl(h, ROOT, view); return hash ? hubUrl(h, ROOT, view, hash) : isPortUrl(u) ? hubUrl(h, ROOT, view, tab.get(spotKey(u)) || '') : u; };
const go = (h, hash) => { keepSpot(); location.href = addressOf(h, hash); };
// Only when you came without a screen in the address: the hub itself writes its home screen into the hash on load, so
// the address you navigated to decides, not the one on show now
const cameWithScreen = () => { const n = performance.getEntriesByType('navigation')[0]; return !!(n && new URL(n.name).hash.length > 1); };
const resumeSpot = () => {
  if (!cur || cameWithScreen()) return;
  const s = tab.get(spotKey(location.href)); if (!s || location.hash.slice(1) === s) return;
  history.replaceState(null, '', `${location.pathname}${location.search}#${s}`);
  dispatchEvent(new HashChangeEvent('hashchange'));
};
// a hub built ahead restores as it's shown; one loaded now restores once its own script is listening
if (document.prerendering) document.addEventListener('prerenderingchange', resumeSpot, { once: true });
else if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(resumeSpot)); else setTimeout(resumeSpot);

/* ---------- Platform nav: other hubs open from the footer and the sidebar ---------- */
// Capture phase, so it answers before the hub's own handler (which would toast "outside this prototype").
window.addEventListener('click', (e) => {
  const el = e.target.closest?.('.dsk-nav__item[data-side]');
  if (!el) return;
  const { side } = el.dataset; const h = HUBS.find((x) => x.side === side || x.sides?.[side]); // a sidebar row answers by its label
  if (!h || !ready(h) || h === cur) return; // a hub outside the kit opens as it is
  e.preventDefault(); e.stopImmediatePropagation();
  go(h, side && h.sides?.[side]);
}, true);

if (html.dataset.hier) {
  const account = import('./account.js'); account.then((m) => m.ready(document));
  window.addEventListener('click', (e) => {
    const pill = e.target.closest?.('#app .dsk-acct'); if (!pill) return;
    e.preventDefault(); e.stopImmediatePropagation(); account.then((m) => m.toggle(pill));
  }, true);
}

const MITRA_V = '24dec-6';
const mitra = () => import(`./mitra.js?v=${MITRA_V}`);
const askOf = (el) => el.dataset.ask || (el.getAttribute('aria-label') || '').match(/^Ask AI Mitra: (.+)$/)?.[1];
window.addEventListener('click', (e) => {
  const el = e.target.closest?.('#app [data-act="mitra"]');
  if (!el || !deskMitra) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (el.closest('.bizd-drawer, .biz-sheet, .dsk-modal--subBenefit')) document.dispatchEvent(new Event('opl:asked')); // asked from a side panel: the page closes it, so the answer isn't behind it
  mitra().then((m) => (el.classList.contains('mi-launch') && m.isOpen() ? m.close() : m.open(document.getElementById('app'), { ask: askOf(el) })));
}, true);
const deskMitra = (!!cur) && cur.panel !== false && cur.id !== 'onboarding' && cur.id !== 'landing'; // the landing page has its own Ask AI Mitra buttons
// A page in a frame (the landing page's Ask AI Mitra) asks for AI Mitra with an opl:mitra event: { ask, guest }
addEventListener('opl:mitra', (e) => { mitra().then((m) => m.open(document.getElementById('app'), e.detail || {})); });
if (deskMitra) { // the launcher stays on the canvas through the hub's re-renders
  const app = document.getElementById('app');
  const put = () => { if (app && !app.querySelector(':scope > .mi-launch')) app.insertAdjacentHTML('beforeend', ui.aiMitra().replace('class="ai-mitra"', 'class="ai-mitra mi-launch" data-act="mitra"')); };
  if (app) { put(); new MutationObserver(put).observe(app, { childList: true }); }
}
// A card in AI Mitra on another hub opened Finance Hub: finish its tap here (e.g. Apply on that lender)
try {
  const then = sessionStorage.getItem('opl-mitra-then');
  if (then) { sessionStorage.removeItem('opl-mitra-then'); setTimeout(() => document.querySelector(`#app ${then}`)?.click(), 700); }
} catch (_) { /* private mode */ }

/* ---------- Presenter panel: hub menu and Present button ---------- */
const pres = document.querySelector('.pres');
const head = pres?.querySelector('.pres__head');
const title = pres?.querySelector('.pres__title');
if (pres && head && title) {
  const hubs = HUBS.filter(ready);
  const row = (h) => `<a class="shell-menu__row" role="menuitem" href="${hubUrl(h, ROOT, view)}"${h === cur ? ' aria-current="page"' : ''}>${icon(h.icon, 16)}<span>${h.label}</span>${h === cur ? icon('check-circle', 16) : ''}</a>`;
  const label = title.textContent.trim();
  title.innerHTML = `<button type="button" class="shell-hub" aria-haspopup="menu" aria-expanded="false" aria-controls="shell-menu"><span>${label}</span>${icon('alt-arrow-down', 16)}</button>`;
  head.insertAdjacentHTML('beforeend', `<div class="shell-menu" id="shell-menu" role="menu" aria-label="Hubs" hidden><p class="shell-menu__label">OPL platform</p>${hubs.map(row).join('')}</div>`);
  const btn = title.querySelector('.shell-hub'); const menu = head.querySelector('.shell-menu');
  const openMenu = (on) => { menu.hidden = !on; btn.setAttribute('aria-expanded', String(on)); if (on) menu.querySelector('[aria-current]')?.focus({ preventScroll: true }); };
  btn.addEventListener('click', () => openMenu(menu.hidden));
  document.addEventListener('click', (e) => { if (!menu.hidden && !e.target.closest('.shell-menu, .shell-hub')) openMenu(false); });
  menu.addEventListener('keydown', (e) => {
    const rows = [...menu.querySelectorAll('.shell-menu__row')]; const i = rows.indexOf(document.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); openMenu(false); btn.focus(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); rows[(i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length]?.focus(); }
  });

  const withTools = (tools) => {
  const hide = tools?.querySelector('[data-pres="hide"]');
  const presentBtn = ui.iconButton({ name: 'maximize-square-minimalistic', label: 'Present (Shift+F)', size: 'sm', attrs: { 'data-shell': 'present' } });
  if (hide) hide.insertAdjacentHTML('beforebegin', presentBtn); else tools?.insertAdjacentHTML('beforeend', presentBtn);
  // Reset moves into this menu, so the title row has room for the hub's name beside Present and Hide
  const rs = tools?.querySelector('[data-reset]');
  if (rs) {
    rs.className = 'shell-menu__row'; rs.setAttribute('role', 'menuitem'); rs.removeAttribute('title'); rs.removeAttribute('aria-label');
    rs.innerHTML = `${icon('refresh', 16)}<span>Reset prototype</span>`;
    menu.insertAdjacentHTML('beforeend', '<p class="shell-menu__label">This prototype</p>'); menu.append(rs);
  }
  };
  const now = pres.querySelector('.pres__tools');
  if (now) withTools(now);
  else {
    const mo = new MutationObserver(() => { const t = pres.querySelector('.pres__tools'); if (t) { mo.disconnect(); withTools(t); } });
    mo.observe(pres, { childList: true, subtree: true });
  }
}

/* ---------- Present mode ---------- */
const app = document.getElementById('app');
function fit() {
  const W = window.innerWidth; const H = window.innerHeight;
  const cw = parseFloat(app && getComputedStyle(app).getPropertyValue('--dsk-w')) || 1440;
  const ch = parseFloat(app && getComputedStyle(app).getPropertyValue('--dsk-h')) || 0;
  let zd = W / cw;
  if (ch && H / zd < ch) zd = H / ch;
  html.style.setProperty('--present-d', zd.toFixed(4));
  html.style.setProperty('--present-dh', `${(H / zd).toFixed(2)}px`);
  html.style.setProperty('--present-dw', `${(W / zd).toFixed(2)}px`);
}
let hintTimer = 0;
function hint() {
  let el = document.querySelector('.shell-hint');
  if (!el) { document.body.insertAdjacentHTML('beforeend', '<div class="shell-hint" role="status"></div>'); el = document.querySelector('.shell-hint'); }
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  el.innerHTML = `<span>Present mode</span><span>Steps: left edge or Shift+P</span><span>Leave: Shift+F</span><span>Full screen: ${mac ? '⌃⌘F' : 'F11'}</span>`;
  el.classList.add('is-on'); clearTimeout(hintTimer); hintTimer = setTimeout(() => el.classList.remove('is-on'), 3200);
}
function setPresent(on, { save = true, announce = true } = {}) {
  html.toggleAttribute('data-present', on);
  if (save) tab.set('opl-present', on ? '1' : '0');
  pres?.classList.remove('is-peek');
  const b = pres?.querySelector('[data-shell="present"]');
  if (b) { b.setAttribute('aria-pressed', String(on)); b.innerHTML = icon(on ? 'minimize-square-minimalistic' : 'maximize-square-minimalistic', 16); const t = on ? 'Leave present mode (Shift+F)' : 'Present (Shift+F)'; b.title = t; b.setAttribute('aria-label', t); }
  fit();
  window.dispatchEvent(new Event('resize')); // the desktop canvas refits
  if (on && announce) hint();
}
fit(); window.addEventListener('resize', fit);
// a hub that sets its desktop canvas up after load (Onboarding) is measured again once it does
if (app) new MutationObserver(fit).observe(app, { attributes: true, attributeFilter: ['class'] });
setPresent(tab.get('opl-present') === '1', { save: false, announce: false });
document.addEventListener('click', (e) => { if (e.target.closest('[data-shell="present"]')) setPresent(!html.hasAttribute('data-present')); });

// The panel as an overlay while presenting: it slides in from the left edge, and out once the pointer leaves it.
if (pres) {
  document.body.insertAdjacentHTML('beforeend', '<div class="shell-edge" aria-hidden="true"></div>');
  const peek = (on) => { pres.classList.toggle('is-peek', on); if (!on) head?.querySelector('.shell-menu')?.setAttribute('hidden', ''); };
  let leave = 0;
  document.querySelector('.shell-edge').addEventListener('pointerenter', () => { clearTimeout(leave); peek(true); });
  pres.addEventListener('pointerenter', () => clearTimeout(leave));
  pres.addEventListener('pointerleave', () => { if (html.hasAttribute('data-present')) leave = setTimeout(() => peek(false), 280); });
  // Shift+P opens and closes the overlay while presenting (the hub's own Shift+P hides the docked panel otherwise).
  window.addEventListener('keydown', (e) => {
    if (!(e.shiftKey && e.key === 'P') || typing(e.target) || !html.hasAttribute('data-present')) return;
    e.preventDefault(); e.stopImmediatePropagation(); peek(!pres.classList.contains('is-peek'));
  }, true);
}

/* ---------- Keys ---------- */
const steps = () => [...document.querySelectorAll('.pres a[data-jump]')].filter((a) => !a.hidden && !a.closest('[hidden]'));
window.addEventListener('keydown', (e) => {
  if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.shiftKey && e.key === 'F') { e.preventDefault(); setPresent(!html.hasAttribute('data-present')); return; }
  if (e.key === 'PageDown' || e.key === 'PageUp') {
    const list = steps(); if (!list.length) return;
    const i = list.findIndex((a) => a.getAttribute('aria-current') === 'step');
    const next = list[e.key === 'PageDown' ? Math.min(list.length - 1, i + 1) : Math.max(0, i - 1)];
    if (next && next !== list[i]) { e.preventDefault(); next.click(); }
  }
});

/* ---------- The other hubs, ready in the background so changing hub is instant ----------
   The files are fetched once this hub has settled. Point at a hub in the footer, sidebar or menu and Chrome builds that one. */
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200));
const settled = (f) => { const later = () => setTimeout(() => idle(f), 1500); if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true }); };
if (!document.prerendering) settled(() => {
  if (document.querySelector('#app [data-act="mitra"]')) mitra(); // ready before the first tap
  const isPort = isPortUrl;
  const next = HUBS.filter((h) => h.path && h !== cur && h.panel !== false && h.ahead !== false).map((h) => hubUrl(h, ROOT, view));
  // and the files themselves, for browsers (or settings) that don't build pages ahead (a port: its page only)
  next.forEach((u) => (isPort(u) ? [''] : ['', 'app.css', /\/onboarding\//.test(u) ? 'flow.js' : 'app.js']).forEach((f) => {
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = new URL(f, u).href; document.head.append(l);
  }));
});
const built = new Set();
const buildAhead = (e) => {
  const el = e.target.closest?.('.dsk-nav__item[data-side], nav[data-nav="main"] [data-to], .shell-menu__row[href]'); if (!el || !HTMLScriptElement.supports?.('speculationrules')) return;
  const { side, to } = el.dataset; const h = HUBS.find((x) => (side ? x.side === side || x.sides?.[side] : to ? x.nav === to : el.href === hubUrl(x, ROOT, view)));
  if (!h || !ready(h) || h === cur || h.panel === false || h.ahead === false) return;
  const url = el.href || addressOf(h, side && h.sides?.[side]); if (built.has(url)) return; built.add(url);
  const r = document.createElement('script'); r.type = 'speculationrules'; r.textContent = JSON.stringify({ prerender: [{ source: 'list', urls: [url], eagerness: 'immediate' }] }); document.head.append(r);
};
['pointerover', 'pointerdown', 'focusin'].forEach((t) => addEventListener(t, buildAhead, { capture: true, passive: true }));
// A hub readied in the background was built before you arrived: catch it up with what the presenter changed since
addEventListener('pagereveal', () => { setPresent(tab.get('opl-present') === '1', { save: false, announce: false }); });
