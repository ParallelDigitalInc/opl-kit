// Discovery Hub, desktop: the go-live v2 prototype (ports/discovery-desktop), driven from the kit panel.
// Its own bar (jump to screen, Restart, Notes) stays in it, hidden: the panel uses its jump list; its notes for the
// screen on show sit under the panel's steps.
import { mountPort, openHub } from '../../js/port.js';
import { icon } from '../../js/icons.js';
import * as ui from '../../js/ui.js';
import * as account from '../../js/account.js';
import * as privacy from '../../js/privacy.js';
import * as biz from '../../js/business.js';
import { HUBS } from '../../js/hubs.js';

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

// Clearer sizes (22 Dec, js/hier.js): the landing in the hubs' new sizes (css/hierarchy-discovery.css), and what a first
// visit can't have yet put right: before going live nobody can have sent a request, saved a business or got a message
const HIER = !!document.documentElement.dataset.hier;
const setText = (el, v) => { if (el.textContent !== v) el.textContent = v; };
// My network's lists: icon, name and how many are in it, after Airbnb's chips (Shreya, 23 Dec)
const LIST_ICONS = { conn: 'users-group-rounded', req: 'user-plus-rounded', saved: 'bookmark', sent: 'plain' };
function listChips(doc) {
  doc.querySelectorAll('.nw-sg[data-c]:not(:has(.icon))').forEach((c) => {
    c.insertAdjacentHTML('afterbegin', icon(LIST_ICONS[c.dataset.v], 18)); c.insertAdjacentHTML('beforeend', `<i>${c.dataset.c}</i>`);
  });
}
// My network opens on the sky, like the landing and My business (Shreya, 24 Dec: "looks so boring right now"): how many
// businesses you're connected with, and whose they are. Both are read off the Connections list, so they always match it.
function netSky(doc) {
  const cols = doc.querySelector('.nw-cols'); const chip = cols?.querySelector('.nw-sg[data-v="conn"]'); if (!chip) return;
  const faces = doc.defaultView.oplRun('NW_CONN.slice(0, 5).map((c) => nwAv(c)).join("")'); // whichever list is open
  let sky = doc.querySelector('.nw-sky');
  if (!sky) { cols.insertAdjacentHTML('beforebegin', '<section class="nw-sky" aria-label="Your network"><div><p class="nw-sky__l">Your network</p><p class="nw-sky__n"></p></div><div class="nw-sky__f" aria-hidden="true"></div></section>'); sky = doc.querySelector('.nw-sky'); }
  const n = +chip.dataset.c; setText(sky.querySelector('.nw-sky__n'), `${n} ${n === 1 ? 'connection' : 'connections'}`);
  const f = sky.querySelector('.nw-sky__f'); const more = n - 5; const want = faces + (more > 0 ? `<span class="nw-av nw-sky__m"><b>+${more}</b></span>` : '');
  if (f.dataset.k !== String(want.length) + n) { f.dataset.k = String(want.length) + n; f.innerHTML = want; }
}
// Privacy and visibility: the same choices as Business profile's (js/privacy.js), in OPL's words: Everyone, Connections, No one
function takePrivacy(w) { // what was set there, before the first look here
  const S = w.oplRun('S'); const p = privacy.read();
  S.unlisted = !p.listed; S.stPriv = p.priv; Object.assign(S.vis, p.vis); S.stBlocked = w.oplRun('ST_BLOCK0').filter(([n]) => !p.unblocked.includes(n));
}
function savePrivacy(w) {
  const S = w.oplRun('S'); if (!S.stBlocked) return;
  const ok = (k) => (privacy.whoFor(k).some(([v]) => v === S.vis[k]) ? S.vis[k] : 'none');
  const now = { listed: !S.unlisted, priv: !!S.stPriv, vis: Object.fromEntries(privacy.SECTIONS.map(([k]) => [k, ok(k)])), unblocked: w.oplRun('ST_BLOCK0').map(([n]) => n).filter((n) => !S.stBlocked.some((b) => b[0] === n)) };
  if (JSON.stringify(now) !== JSON.stringify(privacy.read())) privacy.write(now);
}
function sharePrivacy(w, doc) {
  const S = w.oplRun('S');
  doc.querySelectorAll('select.st-pill[data-k]:not([data-who])').forEach((s) => {
    s.dataset.who = ''; const k = s.dataset.k; const v = S.stVisD?.[k] ?? S.vis[k];
    s.innerHTML = privacy.whoFor(k).map(([o, l]) => `<option value="${o}"${o === v ? ' selected' : ''}>${l}</option>`).join('');
    const row = privacy.SECTIONS.find(([id]) => id === k); if (row) { setText(s.closest('.st-row').querySelector('b'), row[1]); s.setAttribute('aria-label', `Who can see ${row[1]}`); }
  });
  savePrivacy(w);
}
function tidy(doc) {
  listChips(doc); netSky(doc);
  // the badges' pictures carried a hard shadow, cut off at its edge: a black dashed line. The same pictures without it
  const badge = { c464f3f283: 'gold', fe61ef8b13: 'fe61ef8b13', '1d64ed9108': '1d64ed9108', '462cf33c5b': '462cf33c5b', 'c23bed6230': 'c23bed6230', 'cc43b0d9b5': 'cc43b0d9b5' };
  doc.querySelectorAll(':is(.dh-rk, .bp-rk, .nw-rk, .pf-rk) img').forEach((i) => { const k = badge[/([0-9a-f]+)\.svg$/.exec(i.src)?.[1]]; if (k && !i.src.includes('badge-')) i.src = new URL(`screens/discovery-desktop/img/badge-${k}.svg`, KIT).href; });
  const top = doc.querySelector('.dh-top #tbQ'); if (top && top.placeholder !== 'Search') top.placeholder = 'Search'; // as in the other hubs
  const row = doc.querySelector('.dh-row2'); doc.documentElement.toggleAttribute('data-landing', !!row);
  if (!row) { if (/^(network|messages|search|biz|mybiz)/.test(doc.defaultView.oplRun('S.screen'))) doc.documentElement.removeAttribute('data-first'); return; } // these are only there once you're live
  const first = doc.defaultView.oplRun('S.screen') !== 'repeat'; // asked of the prototype, not read off the row's looks, which Mallika's newer top section changes
  doc.documentElement.toggleAttribute('data-first', first);
  doc.querySelectorAll('.dh-fig b, .dh-cf b, .dh-fact__v').forEach((b) => { const v = b.textContent.replace(/^0(\d years?)/, '$1').replace(/^1 years$/, '1 year'); setText(b, v); if (b.title && b.title !== v) b.title = v; });
  const ask = row.querySelector('.dh-ai__c'); if (ask) setText(ask, 'How can I get more enquiries?');
  if (!first) return;
  const connect = [...doc.querySelectorAll('.dh-card .dh-bp, .dh-cc .dh-bp')].find((b) => b.textContent.trim() === 'Connect');
  if (connect) doc.querySelectorAll('.dh-card .dh-bx, .dh-cc .dh-bx').forEach((x) => { x.outerHTML = connect.outerHTML; });
  // a request to answer or a quote to ask for also needs a connection first
  if (connect) doc.querySelectorAll('.dh-card .dh-bp, .dh-cc .dh-bp').forEach((b) => { if (b.textContent.trim() !== 'Connect') { b.parentElement.querySelectorAll('.dh-bs').forEach((x) => x.remove()); b.outerHTML = connect.outerHTML; } });
  const off = doc.querySelector('.dh-card .dh-save:not(.dh-on)');
  doc.querySelectorAll('.dh-save.dh-on').forEach((s) => { s.classList.remove('dh-on'); s.setAttribute('aria-pressed', 'false'); s.setAttribute('aria-label', 'Save'); if (off) s.innerHTML = off.innerHTML; });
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
    if (HIER) {
      doc.documentElement.dataset.hier = 'sizes';
      const h = doc.createElement('link'); h.rel = 'stylesheet'; h.href = new URL('css/hierarchy-discovery.css', KIT).href; doc.head.append(h);
      account.ready(doc); document.querySelector('[data-reset]')?.addEventListener('click', () => { privacy.clear(); biz.clear(); }, true);
      // OPL's round of 23 Dec, added to the prototype's own screens (opl.js beside this file)
      w.oplKit = { icon, biz, kit: KIT.href, share: () => savePrivacy(w) };
      const round = await fetch(new URL('opl.js', import.meta.url)).then((r) => r.text()); takePrivacy(w); w.oplRun(round); w.oplRun('render()');
    }
    // the prototype redraws its screens often: swap its old sidebar for the kit's whenever one appears
    const swap = () => doc.querySelectorAll('aside.dh-side:not(.dsk-nav)').forEach((a) => { a.outerHTML = SIDEBAR; });
    const acct = () => doc.querySelectorAll('.dh-top .dh-acts:not(:has(.dsk-acct))').forEach((a) => a.insertAdjacentHTML('beforeend', ACCT));
    // AI Mitra (js/shell.js, css/mitra.css) floats just above the Messages dock wherever the dock sits at this frame's
    // height (Shreya, 20 Dec: the button landed on the dock); while the dock is open as a chat, the button steps aside
    const app = document.getElementById('app'); const frame = app.querySelector('iframe');
    const lift = () => {
      if (HIER && doc.querySelector('.scrim')) { app.classList.add('mi-dock-open'); return; } // a dialog has the page: the button waits (24 Dec)
      const dk = doc.querySelector('.nw-dk'); const fh = frame?.clientHeight || 0;
      // on Messages the corner is the chat's Send button: the button sits just above the composer there
      if (doc.querySelector('.ms-pg')) { app.style.setProperty('--mi-lift', '104px'); app.classList.remove('mi-dock-open'); return; }
      // the go-live steps keep Continue and Go live in a bar along the bottom: the button sits just above it (24 Dec)
      if (doc.querySelector('.ob .pfoot')) { app.style.setProperty('--mi-lift', '88px'); app.classList.remove('mi-dock-open'); return; }
      // the product form keeps Cancel and Save in a bar along the bottom, and so does Edit profile: the button sits just above it (24 Dec)
      if (HIER && doc.querySelector('.sheet, #app > .st-foot')) { app.style.setProperty('--mi-lift', '88px'); app.classList.remove('mi-dock-open'); return; }
      if (!dk || !fh || !dk.getClientRects().length) { app.style.setProperty('--mi-lift', '24px'); app.classList.remove('mi-dock-open'); return; }
      // AI Mitra keeps its corner, as on every other page (Mallika, 23 Dec: "not aligned, out of place"); the Messages
      // dock moves left to make room for it (css above), and the button only steps aside while the dock is open as a chat
      const above = fh - dk.getBoundingClientRect().top; // frame bottom to the dock's top
      app.style.setProperty('--mi-lift', '24px'); app.classList.toggle('mi-dock-open', !HIER && above > fh * 0.4); // in Clearer sizes the two sit on one line, so it stays
    };
    // a few dialogs set their type size inline: clear it, so css/hierarchy-discovery.css sizes them like the rest (24 Dec)
    const INLINE = '#skT, .modal .h, .modal .link, .modal label.card span > span, .modal button.card span > span, .modal :is(div, small)[style*="font-size:11"], .modal div[style*="font-size:12.5"]';
    const unsize = () => doc.querySelectorAll(INLINE).forEach((e) => { if (!/font(-size)?\s*:/.test(e.getAttribute('style') || '')) return; e.style.removeProperty('font'); e.style.removeProperty('font-size'); if (e.matches('div:not(#skT):not(.h), small')) e.classList.add('is-read'); });
    const fix = () => { if (HIER) { tidy(doc); sharePrivacy(w, doc); unsize(); } };
    swap(); acct(); fix(); lift(); new w.MutationObserver(() => { swap(); acct(); fix(); lift(); }).observe(doc.getElementById('app'), { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    doc.addEventListener('transitionend', lift); doc.addEventListener('scroll', lift, { capture: true, passive: true }); // the dock sits on the page, so it moves as it scrolls w.addEventListener('resize', lift); addEventListener('resize', lift);
  },
  // go live is four steps (Shreya, 17 Dec): who sees what is set in each section; the prototype's step-5 variant stays out of the panel
  current: (w, doc) => sel(doc).value || null,
  // privacy: Edit profile on its Privacy and visibility part, the same choices as on Business profile (24 Dec)
  jump: (w, doc, step) => {
    if (step.startsWith('cat')) { // asking for a catalogue (opl.js, Clearer sizes only; on a direct link it may still be loading)
      const go = () => (w.catStep ? w.catStep(step) : setTimeout(go, 100)); if (HIER) go(); return;
    }
    const s = sel(doc); s.value = step === 'privacy' ? 'mybizEdit' : step; s.dispatchEvent(new Event('change'));
    if (step === 'privacy') doc.querySelector('[data-act="stTab"][data-v="privacy"]')?.click();
  },
  note: (w, doc) => {
    const n = doc.getElementById('notes'); const h = n?.querySelector('h3'); if (!h) return null;
    return { title: h.textContent, text: n.querySelector('p')?.textContent || '' };
  },
  // The sidebar: Loans and Subsidies open Finance Hub's desktop view, in this link
  links: (t) => {
    const pill = HIER && t.closest('.dsk-acct'); if (pill) { account.toggle(pill); return true; } // the account menu, as in every hub
    const nav = t.closest('.dsk-nav__item, .dh-nav'); if (!nav) return false;
    const label = nav.dataset.side || nav.textContent.trim();
    if (label === 'Dashboard') { openHub('home', '', 'desktop'); return true; }
    if (label === 'Loans') { openHub('finance', 'home', 'desktop'); return true; }
    if (label === 'Subsidies' || label === 'Govt. subsidies') { openHub('finance', 'subsidies', 'desktop'); return true; }
    const side = HUBS.find((h) => h.sides?.[label]); if (side) { openHub(side.id, side.sides[label], 'desktop'); return true; } // BMR insights, GST, ITR, Bank
    return false;
  },
});
