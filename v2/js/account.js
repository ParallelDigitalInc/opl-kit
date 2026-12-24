// The account menu: what the business pill (top right, every desktop hub) opens (Shreya, 24 Dec: "the missing profile
// page when you click the top right corner to switch accounts").
//   On top: the business you're in, and its Business profile (screens/business-profile)
//   Switch business: another on the same sign-in, and Add a business
//   Settings, Log out
// OPL's prototype has View profile, Settings and Log out here. The list of businesses is ours, as in Shreya's 9 Dec talk
// with OPL (one profile per business; whether two can share a mobile number is still with them).
// One file for all hubs, so no hub's own code changes. Opened by js/shell.js, and by Discovery Hub from inside its frame.
import { icon } from './icons.js';
import { avatar } from './ui.js';
import { toast } from './core.js';
import { openHub } from './port.js';

const CSS = new URL('../css/account.css', import.meta.url).href;
const at = (p) => new URL(`../${p}`, import.meta.url).href; // full addresses, so they also work inside Discovery's frame
let open = null; // { menu, pill, doc, off }

export function ready(doc) { // its styles, once per document; Discovery Hub is a document of its own
  const have = doc.querySelector('link[data-acct]'); if (have) return have.done;
  const l = doc.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; l.dataset.acct = '';
  l.done = new Promise((ok) => { l.onload = ok; l.onerror = ok; }); doc.head.append(l);
  return l.done;
}

const row = (act, lead, label, sub = '') => `<button type="button" role="menuitem" data-acct="${act}"><span class="acct__lead">${lead}</span><span class="acct__t">${label}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
const html = () => `<div class="acct" role="menu" aria-label="Your account">
    <div class="acct__now"><div class="acct__id">${avatar({ name: 'Ratan Fabrics', size: 'lg', src: at('assets/img/ratan-fabrics.svg') })}<p><b>Ratan Fabrics Pvt. Ltd.</b><span>Surat, Gujarat</span></p></div>
      <button type="button" class="acct__cta" role="menuitem" data-acct="profile">View business profile</button></div>
    <div class="acct__group" role="group" aria-labelledby="acct-l"><p class="acct__label" id="acct-l">Switch business</p>
      ${row('switch', avatar({ name: 'Shah Home Linen', size: 'sm', src: at('assets/img/shah-home-linen.svg') }), 'Shah Home Linen', 'Surat, Gujarat')}
      ${row('add', `<span class="acct__add">${icon('add', 16)}</span>`, 'Add a business')}</div>
    <div class="acct__group acct__group--line" role="group" aria-label="Account">
      ${row('settings', icon('settings', 20), 'Settings')}
      ${row('logout', icon('logout-2', 20), 'Log out')}</div>
  </div>`;

const GO = {
  profile: () => (/\/business-profile\//.test(location.pathname) ? (location.hash = 'overview') : openHub('profile', 'overview', 'desktop')),
  add: () => openHub('onboarding', '', 'desktop'),
  logout: () => openHub('landing', '', 'desktop'),
  switch: () => toast('Switching business is outside this prototype'),
  settings: () => (/\/business-profile\//.test(location.pathname) ? (location.hash = 'settings') : openHub('profile', 'settings', 'desktop')),
};

export function close(back = false) {
  if (!open) return; const { menu, pill, off } = open; open = null;
  off(); menu.remove(); pill.setAttribute('aria-expanded', 'false'); if (back) pill.focus();
}

export async function toggle(pill) {
  if (open?.pill === pill && open.menu.isConnected) { close(); return; }
  close(); const doc = pill.ownerDocument; await ready(doc);
  const box = pill.parentElement; box.classList.add('acct-at'); box.insertAdjacentHTML('beforeend', html());
  const menu = box.lastElementChild; const rows = [...menu.querySelectorAll('button')];
  pill.setAttribute('aria-haspopup', 'menu'); pill.setAttribute('aria-expanded', 'true');
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-acct]'); if (!b) return; e.stopPropagation(); close(true); GO[b.dataset.acct]?.(); });
  const outside = (e) => { if (!menu.contains(e.target) && !pill.contains(e.target)) close(); };
  const key = (e) => {
    const i = rows.indexOf(doc.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); } else if (e.key === 'Tab') close();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); rows[(i + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus(); }
  };
  const docs = [...new Set([doc, document])]; // a click on either side of Discovery Hub's frame closes it
  docs.forEach((d) => { d.addEventListener('pointerdown', outside, true); d.addEventListener('keydown', key, true); });
  open = { menu, pill, doc, off: () => docs.forEach((d) => { d.removeEventListener('pointerdown', outside, true); d.removeEventListener('keydown', key, true); }) };
  rows[0].focus({ preventScroll: true, focusVisible: false });
}
