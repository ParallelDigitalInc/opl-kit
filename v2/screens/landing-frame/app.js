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
  if (away(w)) return null;
  const line = w.innerHeight / 3; let on = IDS[0];
  IDS.forEach((id) => { const s = doc.getElementById(id); if (s && !s.hidden && s.getBoundingClientRect().top <= line) on = id; });
  if (w.innerHeight + w.scrollY >= doc.documentElement.scrollHeight - 2) on = IDS[IDS.length - 1]; // the last section can't reach the line
  return on;
};

// Section jumps glide (Shreya, 20 Dec: "Redirection to specific sections on the page doesn't happen smoothly"): the page's
// own menu snapped, and the browser's smooth scroll paused, then lurched over the long page. One eased glide for the
// menu, the footer and the panel's steps: it arrives over the last 800px, re-aims each frame as images load, and a
// scroll of your own takes over. Reduced motion jumps.
let glide = null;
const go = (doc, id, smooth) => {
  const w = doc.defaultView; const el = id === 'top' ? null : doc.getElementById(id); if (!el && id !== 'top') return false;
  // where it rests (Shreya, 20 Dec: "not centrally aligned properly"): below the floating menu bar, centred in the room
  // left (above the mobile early-access bar) when it fits, else starting just under the bar; the pinned full-screen
  // stories (BMR, Viksit Bharat, the benefits reel) start at the very top, as they are drawn
  const rest = () => {
    if (!el) return 0;
    const r = el.getBoundingClientRect(); const top = r.top + w.scrollY;
    if (el.querySelector('.bms__pin, .pin__stage, .v47__pin')) return top;
    const bar = doc.querySelector('.lp-nav')?.getBoundingClientRect().bottom || 0;
    const dock = doc.querySelector('.lp-dock'); const below = dock && w.getComputedStyle(dock).display !== 'none' ? dock.offsetHeight : 0;
    const gap = 16; const room = w.innerHeight - bar - below - 2 * gap;
    return top - (r.height <= room ? bar + gap + (room - r.height) / 2 : bar + gap);
  };
  const target = () => Math.max(0, Math.min(rest(), doc.documentElement.scrollHeight - w.innerHeight));
  if (glide) glide.stop();
  if (!smooth || matchMedia('(prefers-reduced-motion: reduce)').matches) { w.scrollTo(0, target()); return true; }
  // a long way: start the glide 800px short, so the sections in between (3D, video, reveals) aren't all drawn on the way
  // and the scroll doesn't stall; you see a smooth arrival at the section
  const far = target() - w.scrollY; if (Math.abs(far) > 1100) w.scrollTo(0, target() - Math.sign(far) * 800);
  const from = w.scrollY; const dur = Math.min(900, 380 + Math.abs(target() - from) * 0.25); const t0 = w.performance.now();
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  let raf = 0; const stop = () => { w.cancelAnimationFrame(raf); ['wheel', 'touchstart', 'keydown'].forEach((e) => w.removeEventListener(e, stop)); glide = null; };
  ['wheel', 'touchstart', 'keydown'].forEach((e) => w.addEventListener(e, stop, { passive: true }));
  const step = (now) => { const p = Math.min(1, (now - t0) / dur); w.scrollTo(0, from + (target() - from) * ease(p)); if (p < 1) raf = w.requestAnimationFrame(step); else stop(); };
  raf = w.requestAnimationFrame(step); glide = { stop }; return true;
};
let t = 0;
let opening = false; // true only while a page is loading into the frame
const away = (w) => /about\.html$/.test(w.location.pathname); // the About page, which has none of the panel's sections
let arrive = ''; // a section link followed from the About page: the page opens on it, not on the panel's first step
const port = mountPort({
  src: 'screens/landing/index.html',
  desktop: DESK,
  current,
  jump: (w, doc, id) => (away(w) ? !opening && w.location.assign(new URL(`./#${id}`, w.location.href).href) : arrive && doc.getElementById(arrive) ? go(doc, arrive, false) : go(doc, id, !matchMedia('(prefers-reduced-motion: reduce)').matches)),
  watch: (doc) => doc.querySelector('.lp-nav') || doc.body,
  ready: (w, doc) => {
    arrive = w.location.hash.slice(1); opening = true; setTimeout(() => { arrive = ''; opening = false; });
    w.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => port.sync(), 80); }, { passive: true });
    // the section you were on: the shell puts it back in the address once the page is up (a switch of view, or coming
    // back from another hub), which is after this page read it, so pick it up here, without the scroll animation
    const at = location.hash.slice(1); if (arrive && doc.getElementById(arrive)) go(doc, arrive, false); else if (at && at !== 'top' && IDS.includes(at)) go(doc, at, false);
    // a question tapped on the landing page opened by itself (?ask=…, landing.js): open AI Mitra on it, once
    const url = new URL(location.href);
    if (url.searchParams.has('ask')) {
      const ask = url.searchParams.get('ask'); url.searchParams.delete('ask'); history.replaceState(null, '', url);
      dispatchEvent(new CustomEvent('opl:mitra', { detail: { guest: true, ask } }));
    }
  },
  // Get early access and Log in lead to Onboarding: open it as its hub, at the screen the link names (Log in: #mobile),
  // or its first screen, not inside the landing page's frame
  links: (target, w, doc, e) => {
    // the page's Ask AI Mitra buttons (the floating one, the FAQ one) open AI Mitra over the page (Shreya, 20 Dec)
    if (target.closest?.('.lp-mitra-fab, .lp-mitra-btn')) { dispatchEvent(new CustomEvent('opl:mitra', { detail: { guest: true } })); return true; }
    // its question rows ("How can I improve my BMR?") and Check your BMR open AI Mitra on that question; they went to Onboarding (22 Dec review)
    const q = target.closest?.('[data-mitra-q]');
    if (q) { dispatchEvent(new CustomEvent('opl:mitra', { detail: { guest: true, ask: q.dataset.mitraQ } })); return true; }
    const a = target.closest?.('a[href]');
    if (!a) return false;
    const h = a.getAttribute('href'); // a section of this page (the menu, the footer): glide to it
    // only the browser's jump is cancelled: the page's own listeners still run (the mobile menu closes itself)
    if (h && h.startsWith('#') && h.length > 1) { if (go(w.document, h.slice(1), true)) e?.preventDefault(); return false; }
    const u = new URL(a.href); // resolved by the page (its <base> in the offline file, where w.location is the frame's own)
    // Dashboard demo in the footer skips onboarding straight to the Dashboard hub (Shreya, 20 Dec)
    if (/\/screens\/dashboard\/$/.test(u.pathname)) { openHub('home', u.hash.slice(1)); return true; }
    if (!/\/screens\/onboarding\/$/.test(u.pathname)) return false;
    openHub('onboarding', u.hash.slice(1) || 'intro');
    return true;
  },
});
