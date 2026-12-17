// Discovery Hub, desktop: the go-live v2 prototype (ports/discovery-desktop), driven from the kit panel.
// Its own bar (jump to screen, Restart, Notes) stays in it, hidden: the panel uses its jump list; its notes for the
// screen on show sit under the panel's steps.
import { mountPort, openHub } from '../../js/port.js';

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
    .ms-pg { min-height: 0 !important; }`,
  watch: (doc) => doc.getElementById('app'),
  ready: (w, doc) => {
    // step 5 has no row in its own jump list
    if (!sel(doc).querySelector('option[value="s5"]')) sel(doc).querySelector('option[value="s4"]').insertAdjacentHTML('afterend', '<option value="s5">5 · Review privacy and visibility</option>');
  },
  current: (w, doc) => sel(doc).value || null,
  jump: (w, doc, step) => { const s = sel(doc); s.value = step; s.dispatchEvent(new Event('change')); },
  note: (w, doc) => {
    const n = doc.getElementById('notes'); const h = n?.querySelector('h3'); if (!h) return null;
    return { title: h.textContent, text: n.querySelector('p')?.textContent || '' };
  },
  // The sidebar: Loans and Subsidies open Finance Hub's desktop view, in this link
  links: (t) => {
    const nav = t.closest('.dh-nav'); if (!nav) return false;
    const label = nav.textContent.trim();
    if (label === 'Loans') { openHub('finance', 'home', 'desktop'); return true; }
    if (label === 'Subsidies' || label === 'Govt. subsidies') { openHub('finance', 'subsidies', 'desktop'); return true; }
    return false;
  },
});
