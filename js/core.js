// OPL kit · behaviour. Wires up kit markup with event delegation, so screens only call init() once.
import { toast as toastHtml } from './ui.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function init(root = document) {
  // Tabs: click + arrow keys (roving tabindex). Emits "tabchange" with detail.id.
  root.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) selectTab(tab);
    const chip = e.target.closest('.chip[aria-pressed]:not([data-static])');
    const press = (c, on) => { c.setAttribute('aria-pressed', String(on)); c.classList.toggle('is-selected', on); };
    if (chip && !chip.disabled && !chip.closest('[data-single]')) press(chip, chip.getAttribute('aria-pressed') !== 'true');
    if (chip && !chip.disabled && chip.closest('[data-single]')) {
      $$('.chip', chip.closest('[data-single]')).forEach((c) => press(c, c === chip));
    }
    if (chip) chip.dispatchEvent(new CustomEvent('chipchange', { bubbles: true, detail: { pressed: chip.getAttribute('aria-pressed') === 'true' } }));
    if (e.target.closest('[data-dismiss]')) e.target.closest('.banner')?.remove();
    if (e.target.closest('[data-close]') || e.target.matches('.scrim')) closeDialog(e.target.closest('.scrim'));
  });
  root.addEventListener('keydown', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      const list = $$('[role="tab"]', tab.closest('[role="tablist"]'));
      const i = list.indexOf(tab);
      const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: list.length - 1 }[e.key];
      const t = list[(next + list.length) % list.length];
      t.focus(); selectTab(t); e.preventDefault();
    }
    if (e.key === 'Escape') { const open = $$('.scrim').pop(); if (open) closeDialog(open); }
  });
  // Review mode shows "Proposed" markers: add ?review to the URL, or press Shift+R.
  if (new URLSearchParams(location.search).has('review')) document.documentElement.classList.add('review');
  document.addEventListener('keydown', (e) => {
    if (e.shiftKey && e.key === 'R' && !e.target.closest('input, textarea')) document.documentElement.classList.toggle('review');
  });
}

function selectTab(tab) {
  const list = tab.closest('[role="tablist"]');
  $$('[role="tab"]', list).forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
  list.dispatchEvent(new CustomEvent('tabchange', { bubbles: true, detail: { id: tab.dataset.tab } }));
}

let lastFocus = null;
export function openDialog(html) {
  lastFocus = document.activeElement;
  document.body.insertAdjacentHTML('beforeend', html);
  const scrim = $$('.scrim').pop();
  const target = ['input:not([disabled])', 'textarea', '.dialog__foot .btn--primary', 'button'].map((q) => scrim.querySelector(q)).find(Boolean);
  (target || scrim).focus();
  return scrim;
}
export function closeDialog(scrim) { if (!scrim) return; scrim.remove(); lastFocus?.focus?.(); }

export function toast(text, { action, onAction, ms = 4000 } = {}) {
  let region = $('.toast-region');
  if (!region) { region = document.createElement('div'); region.className = 'toast-region'; region.setAttribute('aria-live', 'polite'); document.body.append(region); }
  region.insertAdjacentHTML('beforeend', toastHtml({ text, action }));
  const el = region.lastElementChild;
  el.querySelector('[data-toast-action]')?.addEventListener('click', () => { onAction?.(); el.remove(); });
  setTimeout(() => el.remove(), ms);
}

/**
 * State switcher for reviewing a screen in every state (DESIGN.md §5).
 * states: [{ id, label, proposed? }]. Reads/writes ?state= so a state can be linked.
 * onChange(id) re-renders the screen. Hidden unless review mode is on.
 */
export function mountStates(states, onChange) {
  const url = new URL(location.href);
  let current = url.searchParams.get('state') || states[0].id;
  const bar = document.createElement('nav');
  bar.className = 'state-bar';
  bar.setAttribute('aria-label', 'Screen states (review only)');
  const draw = () => {
    bar.innerHTML = `<span class="state-bar__label">State</span>${states.map((s) => `<button type="button" class="chip chip--sm" data-static aria-pressed="${s.id === current}" data-state="${s.id}">${s.label}${s.proposed ? ' *' : ''}</button>`).join('')}<span class="state-bar__hint">* Proposed · Shift+R hides</span>`;
  };
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-state]'); if (!b) return;
    current = b.dataset.state; url.searchParams.set('state', current); history.replaceState(null, '', url);
    draw(); onChange(current);
  });
  draw(); document.body.append(bar); onChange(current);
  return { get: () => current };
}

/* Back across hubs (20 Dec, Shreya: "check the back on everything… in many places it's random"). A hub page you reached
   from another hub's page goes back to that page when there is nothing behind it in this hub, instead of to this hub's
   home. The hub keeps its own history for everything after that. `away()` stops it, e.g. after a presenter jump. */
// The page you left from, exactly (its address and step), noted as you leave it: the referrer drops the step, and a hub
// that adds its own address step on arrival would put that between you and the page you came from.
const FROM_KEY = 'opl-from';
let arrivedFrom = (() => {
  try {
    const u = sessionStorage.getItem(FROM_KEY); if (!u) return null;
    const r = new URL(u);
    return r.origin === location.origin && r.pathname !== location.pathname && /\/screens\//.test(r.pathname) ? r.href : null;
  } catch (_) { return null; }
})();
addEventListener('pagehide', () => { try { if (/\/screens\//.test(location.pathname)) sessionStorage.setItem(FROM_KEY, location.href); } catch (_) { /* private mode */ } });
export const away = () => { arrivedFrom = null; };
export function backToOtherHub() {
  if (!arrivedFrom) return false;
  location.href = arrivedFrom;
  return true;
}
