// Discovery Hub, desktop: the go-live v2 prototype (ports/discovery-desktop), driven from the kit panel.
// Its own bar (jump to screen, Restart, Notes) stays in it, hidden: the panel uses its jump list; its notes for the
// screen on show sit under the panel's steps.
import { mountPort, openHub } from '../../js/port.js';
import { icon } from '../../js/icons.js';
import * as ui from '../../js/ui.js';

// The sidebar is the kit's (18 Dec, "the side nav was old"): the same groups, Solar icons, business switcher and current
// row as Finance Hub's and the Dashboard's desktop (screens/loan-application/desktop.css, .dsk-nav). The prototype draws
// its own sidebar on each screen; the kit swaps in this markup and the sidebar rules, so all desktop hubs show one sidebar.
const NAV = [
  ['Know your business', [['home-angle', 'Dashboard'], ['round-graph', 'BMR insights'], ['money-bag-rupee', 'GST'], ['bill', 'ITR'], ['buildings', 'Bank']]],
  ['Get financing', [['banknote-2', 'Loans'], ['hand-stars', 'Subsidies'], ['pie-chart', 'Equity'], ['shield-star', 'Insurance']]],
  ['Grow business', [['shop-2', 'Discovery Hub'], ['feed', 'News']]],
];
const navItem = ([icn, label]) => `<button type="button" class="dsk-nav__item" data-side="${label}" ${label === 'Discovery Hub' ? 'aria-current="page"' : ''}>${icon(icn, 18)}<span class="dsk-nav__txt">${label}</span></button>`;
const SIDEBAR = `<aside class="dh-side dsk-nav" aria-label="Main">
    <div class="dsk-nav__head"><span class="dsk-brand" role="img" aria-label="MSME47"><span class="dsk-brand__mark" aria-hidden="true">47</span><span class="dsk-brand__name" aria-hidden="true">MSME47</span></span></div>
    ${NAV.map(([label, items]) => `<nav class="dsk-nav__group" aria-label="${label}"><p class="dsk-nav__label">${label}</p>${items.map(navItem).join('')}</nav>`).join('')}
    <div class="dsk-nav__foot">${navItem(['headphones-round', 'Help & Support'])}${navItem(['settings', 'Settings'])}</div>
  </aside>`;
// the owner's business sits at the right end of the prototype's top bar, as in the other desktop hubs (20 Dec)
const ACCT = `<button type="button" class="dsk-acct" aria-label="Switch business. Ratan Fabrics Pvt. Ltd.">${ui.avatar({ name: 'Ratan Fabrics', size: 'sm', src: '../../assets/img/ratan-fabrics.svg' })}<span class="dsk-acct__name">Ratan Fabrics</span>${icon('alt-arrow-down', 16)}</button>`;
const KIT = new URL('../../', import.meta.url);
// the kit's sidebar rules, read from Finance Hub's desktop.css and the kit components (avatar, icons), as they are
async function sidebarCss() {
  const [dsk, comp] = await Promise.all([fetch(new URL('screens/loan-application/desktop.css', KIT)).then((r) => r.text()), fetch(new URL('css/components.css', KIT)).then((r) => r.text())]);
  // comments out first: a comment above a rule would hide it from the selector test (the avatar's base rule was lost)
  const pick = (css, re) => (css.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+\{[^{}]*\}/g) || []).filter((r) => re.test(r.split('{')[0])).join('\n');
  return `${pick(dsk, /\.dsk-(nav|brand|acct)/)}\n${pick(comp, /^\s*\.(avatar|icon)\b/)}
    .dh-side.dsk-nav { width: 229px; flex: none; background: var(--colorScheme-surfaceContainerLow); font-family: var(--ui); }
    .dsk-nav button { font-family: inherit; cursor: pointer; border: 0; background: none; }
    .dsk-acct { font-family: inherit; cursor: pointer; border: 0; }
    .dsk-nav__item[aria-current="page"] { background: var(--colorScheme-primaryContainer); }`;
}

const sel = (doc) => doc.getElementById('jump');

mountPort({
  src: 'ports/discovery-desktop/index.html',
  desktop: true,
  css: `
    #bar, #notes { display: none !important; }
    #wrap { height: 100% !important; }
    #sizer { margin: 0 auto !important; }
    /* edge to edge in the link (17 Dec): the 1024-tall flow screens take the frame's height instead of shrinking into it */
    .ob, .ms-pg, #app > div[style*="height:1024px"] { height: 100vh !important; }
    .ms-pg { min-height: 0 !important; }
    /* Messages (20 Dec, "Unable to scroll"): the chat was 840px for a 1024px page, so in the frame its thread and composer
       ran off the bottom with nothing to scroll; it now fills the height left, and the thread scrolls inside it */
    .ms-pg .ms-content { min-height: 0 !important; }
    .ms-pg .ms-cols { flex: 1 1 0 !important; min-height: 0 !important; display: flex !important; flex-direction: column !important; box-sizing: border-box; padding-bottom: 24px !important; }
    .ms-pg .ms-chat { flex: 1 1 0 !important; height: auto !important; min-height: 0 !important; }
    /* the Messages dock sits left of AI Mitra's corner button (88px = the button and its 24px margin) */
    .nw-dkw { transform: translateX(-72px); }`,
  watch: (doc) => doc.getElementById('app'),
  ready: async (w, doc) => {
    const tokens = doc.createElement('link'); tokens.rel = 'stylesheet'; tokens.href = new URL('css/tokens.css', KIT).href; doc.head.append(tokens);
    const st = doc.createElement('style'); st.textContent = await sidebarCss(); doc.head.append(st);
    // the prototype redraws its screens often: swap its old sidebar for the kit's whenever one appears
    const swap = () => doc.querySelectorAll('aside.dh-side:not(.dsk-nav)').forEach((a) => { a.outerHTML = SIDEBAR; });
    const acct = () => doc.querySelectorAll('.dh-top .dh-acts:not(:has(.dsk-acct))').forEach((a) => a.insertAdjacentHTML('beforeend', ACCT));
    // AI Mitra (js/shell.js, css/mitra.css) floats just above the Messages dock wherever the dock sits at this frame's
    // height (Shreya, 20 Dec: the button landed on the dock); while the dock is open as a chat, the button steps aside
    const app = document.getElementById('app'); const frame = app.querySelector('iframe');
    const lift = () => {
      const dk = doc.querySelector('.nw-dk'); const fh = frame?.clientHeight || 0;
      // on Messages the corner is the chat's Send button: the button sits just above the composer there
      if (doc.querySelector('.ms-pg')) { app.style.setProperty('--mi-lift', '104px'); app.classList.remove('mi-dock-open'); return; }
      if (!dk || !fh || !dk.getClientRects().length) { app.style.setProperty('--mi-lift', '24px'); app.classList.remove('mi-dock-open'); return; }
      // AI Mitra keeps its corner, as on every other page (Mallika, 23 Dec: "not aligned, out of place"); the Messages
      // dock moves left to make room for it (css above), and the button only steps aside while the dock is open as a chat
      const above = fh - dk.getBoundingClientRect().top; // frame bottom to the dock's top
      app.style.setProperty('--mi-lift', '24px'); app.classList.toggle('mi-dock-open', above > fh * 0.4);
    };
    swap(); acct(); lift(); new w.MutationObserver(() => { swap(); acct(); lift(); }).observe(doc.getElementById('app'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    doc.addEventListener('transitionend', lift); doc.addEventListener('scroll', lift, { capture: true, passive: true }); // the dock sits on the page, so it moves as it scrolls w.addEventListener('resize', lift); addEventListener('resize', lift);
  },
  // go live is four steps (Shreya, 17 Dec): who sees what is set in each section; the prototype's step-5 variant stays out of the panel
  current: (w, doc) => sel(doc).value || null,
  jump: (w, doc, step) => { const s = sel(doc); s.value = step; s.dispatchEvent(new Event('change')); },
  note: (w, doc) => {
    const n = doc.getElementById('notes'); const h = n?.querySelector('h3'); if (!h) return null;
    return { title: h.textContent, text: n.querySelector('p')?.textContent || '' };
  },
  // The sidebar: Loans and Subsidies open Finance Hub's desktop view, in this link
  links: (t) => {
    const nav = t.closest('.dsk-nav__item, .dh-nav'); if (!nav) return false;
    const label = nav.dataset.side || nav.textContent.trim();
    if (label === 'Dashboard') { openHub('home', '', 'desktop'); return true; }
    if (label === 'Loans') { openHub('finance', 'home', 'desktop'); return true; }
    if (label === 'Subsidies' || label === 'Govt. subsidies') { openHub('finance', 'subsidies', 'desktop'); return true; }
    return false;
  },
});
