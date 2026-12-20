// The landing page (screens/landing) in the kit frame, in both views (Shreya, 18 Dec: "Have mobile and desktop view for
// landing also like you have in the switcher"). The site is responsive by the window's width, so it runs in a frame the
// width of the view: 390 in the phone, 1440 in the desktop canvas. The panel's steps scroll it to a section, and the
// section on screen is marked. Get early access and Log in open Onboarding in this link (Shreya, 18 Dec).
import { mountPort, openHub } from '../../js/port.js';

const DESK = document.documentElement.dataset.view === 'desktop';
document.getElementById('app').classList.toggle('device--desktop', DESK);

const IDS = [...document.querySelectorAll('.pres [data-jump]')].map((a) => a.dataset.jump);
// the section on screen: the last one whose top has passed a third of the way down the frame
const current = (w, doc) => {
  const line = w.innerHeight / 3; let on = IDS[0];
  IDS.forEach((id) => { const s = doc.getElementById(id); if (s && !s.hidden && s.getBoundingClientRect().top <= line) on = id; });
  if (w.innerHeight + w.scrollY >= doc.documentElement.scrollHeight - 2) on = IDS[IDS.length - 1]; // the last section can't reach the line
  return on;
};

const go = (doc, id, smooth) => doc.getElementById(id)?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
let t = 0;
const port = mountPort({
  src: 'screens/landing/index.html',
  desktop: DESK,
  current,
  jump: (w, doc, id) => go(doc, id, !matchMedia('(prefers-reduced-motion: reduce)').matches),
  watch: (doc) => doc.querySelector('.lp-nav') || doc.body,
  ready: (w, doc) => {
    w.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => port.sync(), 80); }, { passive: true });
    // the section you were on: the shell puts it back in the address once the page is up (a switch of view, or coming
    // back from another hub), which is after this page read it, so pick it up here, without the scroll animation
    const at = location.hash.slice(1); if (at && at !== 'top' && IDS.includes(at)) go(doc, at, false);
  },
  // Get early access and Log in lead to Onboarding: open it as its hub, at the screen the link names (Log in: #mobile),
  // or its first screen, not inside the landing page's frame
  links: (target, w) => {
    // the page's Ask AI Mitra buttons (the floating one, the FAQ one) open AI Mitra over the page (Shreya, 20 Dec)
    if (target.closest?.('.lp-mitra-fab, .lp-mitra-btn')) { dispatchEvent(new CustomEvent('opl:mitra', { detail: { guest: true } })); return true; }
    const a = target.closest?.('a[href]');
    if (!a) return false;
    const u = new URL(a.href); // resolved by the page (its <base> in the offline file, where w.location is the frame's own)
    // Dashboard demo in the footer skips onboarding straight to the Dashboard hub (Shreya, 20 Dec)
    if (/\/screens\/dashboard\/$/.test(u.pathname)) { openHub('home', u.hash.slice(1)); return true; }
    if (!/\/screens\/onboarding\/$/.test(u.pathname)) return false;
    openHub('onboarding', u.hash.slice(1) || 'intro');
    return true;
  },
});
