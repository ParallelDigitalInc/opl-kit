/* MSME47 landing · microinteractions that need a hand (the rest is micro.css). */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Links to a section glide there ----------
// Opened by itself, the page jumped thousands of pixels in one frame. Same glide as the framed page (landing-frame/app.js `go`,
// which handles its own and cancels the click first): a long way starts 800px short, it re-aims as sections load, your own scroll takes over
let stop = null;
const glide = (el) => {
  const rest = () => {
    if (!el) return 0;
    const r = el.getBoundingClientRect(); const top = r.top + scrollY;
    if (el.querySelector('.bms__pin, .pin__stage, .v47__pin')) return top;
    const bar = document.querySelector('.lp-nav__bar').getBoundingClientRect().bottom;
    const dock = document.querySelector('.lp-dock'); const below = dock && getComputedStyle(dock).display !== 'none' ? dock.offsetHeight : 0;
    const gap = 16, room = innerHeight - bar - below - 2 * gap;
    return top - (r.height <= room ? bar + gap + (room - r.height) / 2 : bar + gap);
  };
  const target = () => Math.max(0, Math.min(rest(), document.documentElement.scrollHeight - innerHeight));
  stop?.();
  if (reduce.matches) { scrollTo(0, target()); return; }
  const far = target() - scrollY; if (Math.abs(far) > 1100) scrollTo(0, target() - Math.sign(far) * 800);
  const from = scrollY, t0 = performance.now(), dur = Math.min(900, 380 + Math.abs(target() - from) * 0.25);
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
  let raf = 0;
  const halt = () => { cancelAnimationFrame(raf); ['wheel', 'touchstart', 'keydown'].forEach((e) => removeEventListener(e, halt)); stop = null; };
  ['wheel', 'touchstart', 'keydown'].forEach((e) => addEventListener(e, halt, { passive: true }));
  stop = halt;
  const step = (now) => { const p = Math.min(1, Math.max(0, (now - t0) / dur)); scrollTo(0, from + (target() - from) * ease(p)); if (p < 1) raf = requestAnimationFrame(step); else halt(); };
  raf = requestAnimationFrame(step);
};
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const id = a.getAttribute('href').slice(1); const el = id === 'top' ? null : document.getElementById(id); if (!el && id !== 'top') return;
  if (!e.defaultPrevented) { e.preventDefault(); if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`); glide(el); }
  // followed from the keyboard: the next Tab carries on from that section
  if (e.detail === 0) { const to = el || document.getElementById('main'); if (!to.hasAttribute('tabindex')) to.tabIndex = -1; to.focus({ preventScroll: true }); }
});

// ---------- FAQ: a row opens and closes in one movement, and can be turned back halfway ----------
document.querySelectorAll('.lp-faq__list details').forEach((d) => {
  const s = d.querySelector('summary'); let run = null;
  s.addEventListener('click', (e) => {
    if (reduce.matches) return; // the browser's own open and close
    e.preventDefault();
    const opening = !d.open || d.classList.contains('is-closing');
    const from = d.offsetHeight; run?.cancel();
    d.classList.toggle('is-closing', !opening); d.open = true;
    const to = opening ? d.offsetHeight : s.offsetHeight;
    run = d.animate({ height: [`${from}px`, `${to}px`] }, { duration: 320, easing: 'cubic-bezier(0.2, 0, 0, 1)' }); // --motion-slow, --motion-ease
    run.onfinish = () => { run = null; if (!opening) { d.open = false; d.classList.remove('is-closing'); } };
  });
});
