/* Ported prototypes: pieces OPL has already seen, brought into the one link as they were built.
   The prototype itself sits untouched in ports/<name>/ (its own CSS and script, off the kit lint). Its hub page in
   screens/<name>/ is a kit page: the presenter panel, the phone or desktop frame, js/shell.js (hub menu, footer and
   sidebar to the other hubs, Present mode). The prototype runs in a frame inside the device, so its own styles can't
   leak into the kit, and this file drives it from the kit panel:
     - its own bar, notes and panel are hidden; the kit panel's steps jump it, and the step on screen is marked
     - its links out (Home, Loans, the footer) open the other hubs in this link
     - Shift+F, Shift+P and PageUp/PageDown still reach the shell when the prototype has focus
   Each hub page's app.js calls mountPort() with what its prototype needs. */
import { HUBS, hubUrl } from './hubs.js';
import { icon } from './icons.js';
import * as ui from './ui.js';

const ROOT = new URL('../', import.meta.url);
const html = document.documentElement;
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* private mode */ } },
};

/** Open another hub (by id) in this link, in `view` (defaults to the view this page is in). */
export function openHub(id, hash = '', view = html.dataset.view === 'desktop' ? 'desktop' : 'mobile') {
  const h = HUBS.find((x) => x.id === id);
  if (h) location.href = hubUrl(h, ROOT, h.views.includes(view) ? view : h.views[0], hash);
}

/* Presenter panel: the Finance Hub pattern (tools on the title row, sections that fold, Shift+P hides it). */
export function presPanel() {
  const pres = document.querySelector('.pres'); const stage = document.querySelector('.stage'); if (!pres || !stage) return null;
  const head = pres.querySelector('.pres__head'); const title = head.querySelector('.pres__title');
  const top = document.createElement('div'); top.className = 'pres__top'; title.replaceWith(top); top.append(title);
  const tools = document.createElement('div'); tools.className = 'pres__tools'; top.append(tools);
  const reset = pres.querySelector('[data-reset]');
  if (reset) { reset.className = 'iconbtn iconbtn--ghost iconbtn--sm'; reset.innerHTML = icon('refresh', 16); reset.setAttribute('aria-label', 'Reset prototype'); reset.title = 'Reset prototype'; tools.append(reset); }
  tools.insertAdjacentHTML('beforeend', ui.iconButton({ name: 'sidebar-minimalistic', label: 'Hide steps (Shift+P)', size: 'sm', attrs: { 'data-pres': 'hide' } }));
  const steps = document.createElement('div'); steps.className = 'pres__steps';
  [...pres.children].forEach((n) => { if (n !== head) steps.append(n); }); pres.append(steps);
  steps.querySelectorAll(':scope > .pres__group:not(.pres__opts)').forEach((g, k) => {
    const label = g.querySelector(':scope > .pres__label'); const rows = [...g.children].filter((n) => n !== label);
    const n = g.querySelectorAll('[data-jump]').length; const id = `pres-sec-${k}`;
    const body = document.createElement('div'); body.className = 'pres__items'; body.id = id; rows.forEach((r) => body.append(r));
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pres__sec'; b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-controls', id);
    b.innerHTML = `<span>${label?.textContent || ''}</span>${n ? `<span class="pres__count">${n}</span>` : ''}${icon('alt-arrow-down', 16)}`; label?.remove(); g.append(b, body);
  });
  steps.addEventListener('click', (e) => { const b = e.target.closest('.pres__sec'); if (b) b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true')); });
  stage.insertAdjacentHTML('afterbegin', `<button type="button" class="pres-show" data-pres="show" aria-label="Show steps (Shift+P)" title="Show steps (Shift+P)">${icon('sidebar-minimalistic', 20)}</button>`);
  const set = (hide, save = true) => { html.toggleAttribute('data-pres-hidden', hide); if (save) store.set('opl-pres-hidden', hide ? '1' : '0'); };
  set(store.get('opl-pres-hidden') === '1', false);
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-pres]'); if (b) set(b.dataset.pres === 'hide'); });
  document.addEventListener('keydown', (e) => { if (e.shiftKey && e.key === 'P' && !e.target.closest?.('input, textarea, [contenteditable]')) set(!html.hasAttribute('data-pres-hidden')); });
  return pres;
}

/**
 * @param {object} cfg
 *   src       the prototype's address from the kit root (ports/<name>/…)
 *   desktop   true for a 1440 desktop prototype
 *   css       styles put into the prototype: hide its own bar, panel and notes; fit it to the frame
 *   current   (win, doc) => the panel step on screen, or null
 *   jump      (win, doc, step) => show that step
 *   watch     (doc) => the node whose changes mean the step may have moved (default: its body)
 *   note      (win, doc) => { kicker, title, text, open } for the panel's note card, or null
 *   options   [{ label, values: [[value, label]], get(win, doc), set(win, doc, value), when?(win, doc) }]: pill switches in
 *             the panel (`when`: only while it applies)
 *   links     (target, win, doc) => true when the tap was handled (opens another hub)
 *   ready     (win, doc) => anything else once the prototype has loaded
 */
export function mountPort(cfg) {
  const app = document.getElementById('app');
  const pres = presPanel();
  const frame = document.createElement('iframe');
  frame.className = 'port__frame'; frame.title = document.title.split(' · ')[0];
  const first = location.hash.slice(1);
  frame.src = new URL(cfg.src, ROOT).href;
  app.append(frame);

  // Mobile: the real 390 × 844 phone, zoomed to the window's height (Present mode zooms it the shell's way)
  // Desktop: the 1440 canvas, zoomed to fit beside the panel, as Finance Hub's desktop view
  const fit = () => {
    if (cfg.desktop) {
      const room = window.innerWidth - (pres && getComputedStyle(pres).display !== 'none' ? pres.offsetWidth : 0) - 112;
      html.style.setProperty('--port-dz', String(Math.max(0.4, Math.min(1, room / 1440, (window.innerHeight - 48) / 900))));
    } else if (matchMedia('(max-width: 640px)').matches) html.style.setProperty('--port-z', String(Math.min(window.innerWidth / 390, window.innerHeight / 844)));
    else html.style.setProperty('--port-z', String(Math.min(1, (window.innerHeight - 48) / 844)));
  };
  fit(); window.addEventListener('resize', fit);
  new MutationObserver(fit).observe(html, { attributes: true, attributeFilter: ['data-pres-hidden'] });

  // Options: pill switches, like the View switch in Finance Hub
  const opts = (cfg.options || []).map((o, k) => {
    const g = document.createElement('div'); g.className = 'pres__group pres__opts';
    g.innerHTML = `<p class="pres__label">${o.label}</p><div class="pres__seg" role="group" aria-label="${o.label}">${o.values.map(([v, l]) => `<button type="button" data-opt="${k}" data-v="${v}" aria-pressed="false">${l}</button>`).join('')}</div>`;
    pres?.querySelector('.pres__steps')?.append(g);
    return g;
  });
  const note = document.createElement('div'); note.className = 'pres__note'; note.hidden = true;
  if (cfg.note) pres?.append(note);

  let win = null; let doc = null; let last = null;
  const sync = () => {
    if (!doc) return;
    const cur = cfg.current?.(win, doc) ?? null;
    document.querySelectorAll('.pres [data-jump]').forEach((a) => { if (a.dataset.jump === cur) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
    if (cur && cur !== last && document.querySelector(`.pres [data-jump="${cur}"]`)) {
      const a = document.querySelector(`.pres [data-jump="${cur}"]`);
      const sec = a?.closest('.pres__group')?.querySelector('.pres__sec'); if (sec) sec.setAttribute('aria-expanded', 'true');
      a?.scrollIntoView({ block: 'nearest' });
      history.replaceState(null, '', `${location.search}#${cur}`);
    }
    last = cur;
    (cfg.options || []).forEach((o, k) => { opts[k].hidden = o.when ? !o.when(win, doc) : false; const v = String(o.get(win, doc)); opts[k].querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))); });
    if (cfg.note) {
      const n = cfg.note(win, doc); note.hidden = !n;
      if (n) note.innerHTML = `${n.kicker ? `<p class="pres__note-kicker">${n.kicker}</p>` : ''}<p class="pres__note-title">${n.title}</p>${n.text ? `<p>${n.text}</p>` : ''}${n.open ? `<p class="pres__note-open">${n.open}</p>` : ''}`;
    }
  };

  frame.addEventListener('load', () => {
    win = frame.contentWindow; doc = frame.contentDocument; if (!doc) return;
    html.dataset.portEmbed = '';
    const st = doc.createElement('style'); st.textContent = cfg.css || ''; doc.head.append(st);
    // its taps that lead out of it open the other hubs, here
    doc.addEventListener('click', (e) => { if (cfg.links?.(e.target, win, doc, e)) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    // a tap in the prototype closes the hub menu, as a tap anywhere else on the page does
    doc.addEventListener('pointerdown', () => { const m = document.querySelector('.shell-menu'); if (m && !m.hidden) document.querySelector('.shell-hub')?.click(); });
    // the shell's keys still work while the prototype has focus
    win.addEventListener('keydown', (e) => {
      if (e.target.closest?.('input, textarea, select, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.shiftKey && (e.key === 'F' || e.key === 'P')) || e.key === 'PageDown' || e.key === 'PageUp') {
        e.preventDefault(); document.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, shiftKey: e.shiftKey, bubbles: true }));
      }
    });
    let t = 0; new MutationObserver(() => { clearTimeout(t); t = setTimeout(sync, 60); }).observe(cfg.watch?.(doc) || doc.body, { subtree: true, childList: true, attributes: true, characterData: true });
    cfg.ready?.(win, doc);
    if (first && document.querySelector(`.pres [data-jump="${first}"]`)) cfg.jump(win, doc, first);
    sync();
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest('.pres a[data-jump]');
    if (a) { e.preventDefault(); if (doc) { cfg.jump(win, doc, a.dataset.jump); setTimeout(sync, 80); } return; }
    const b = e.target.closest('.pres [data-opt]');
    if (b && doc) { cfg.options[+b.dataset.opt].set(win, doc, b.dataset.v); setTimeout(sync, 80); }
  });
  document.querySelector('[data-reset]')?.addEventListener('click', () => { history.replaceState(null, '', location.pathname + location.search); location.reload(); });
  return { frame, sync };
}
