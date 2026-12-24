// MSME47 landing page behaviour.
// Motion rules: the hero enters once on load; each section has at most one moment, triggered when it comes into view;
// loops run only while on screen; everything rests in its final state under reduced motion.
import { icon } from '../../js/icons.js';
import { paintSky } from './sky.js';
import { mountRank } from './bmr.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Solar Linear "Hamburger Menu" (not in the kit's generated set yet).
const HAMBURGER = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><g stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M20 7H4"/><path d="M20 12H4"/><path d="M20 17H4"/></g></svg>';

// ---------- Icons ----------
$$('[data-icon]').forEach((el) => {
  const name = el.dataset.icon;
  el.outerHTML = name === 'hamburger' ? HAMBURGER : icon(name, Number(el.dataset.size || 20));
});

// the desktop window draws a 1280px-wide product at whatever width the window has
const win = $('.lp-window');
if (win) new ResizeObserver(([e]) => win.style.setProperty('--dz', (e.contentRect.width / 1280).toFixed(4))).observe(win);

// ---------- Clouds: drawn in code (sky.js) ----------
paintSky();
document.querySelectorAll("[data-rank]").forEach(mountRank);

// ---------- Hero headline: word-by-word rise ----------
$$('[data-words]').forEach((h) => {
  // lines (.l) keep their own break; words rise one after another across lines
  const lines = h.querySelector('.l') ? $$('.l', h) : [h];
  h.setAttribute('aria-label', h.textContent.trim().replace(/\s+/g, ' '));
  let i = 0;
  lines.forEach((line) => {
    const words = line.textContent.trim().split(/\s+/);
    line.innerHTML = words.map((w) => `<span class="w" aria-hidden="true"><span style="--i:${i++}">${w}</span></span>`).join(' ');
  });
});

// ---------- Hero: the 1440 frame scales down between 1081 and 1439 ----------
const fitHero = () => document.documentElement.style.setProperty('--hz', Math.min(1, innerWidth / 1440).toFixed(4));
fitHero(); addEventListener('resize', fitHero, { passive: true });

// ---------- Nav: clear over the hero sky, a soft lift once the page scrolls under it ----------
const nav = $('#nav');
// over the hero's blue sky the menu stays white; it turns dark as the first light thing, the hero button, reaches it
const skyEnd = $('.hs-sky') && $('.hx-pill, [data-sky-end]'); // About has no button there, so a marker in the paling clouds does it
const endSky = $('.end__dawn'); // the ending fades from white; past it the sky is blue
const midSky = $('.dsec'); // the Dashboard sits on the same sky, mid-page (chapters.css)
const midCards = midSky?.querySelector('.dsec__cards');
const onMid = (y) => !!midCards && midSky.getBoundingClientRect().top < y && midCards.getBoundingClientRect().top > y; // only its deep blue top; the white menu suits the cards and pale clouds below
const lift = () => {
  nav.classList.toggle('is-scrolled', scrollY > 40);
  const h = nav.firstElementChild.offsetHeight;
  nav.classList.toggle('is-mid', onMid(h / 2)); // the white pill passes under it here, so its blue holds firmer
  nav.classList.toggle('is-sky', (!!skyEnd && skyEnd.getBoundingClientRect().top > h) || onMid(h / 2) || (!!endSky && endSky.getBoundingClientRect().bottom - 80 < h)); // and white again over the ending's sky
};
lift(); addEventListener('scroll', lift, { passive: true });

// ---------- Nav: text size, menu, shadow on scroll ----------
$$('.lp-size button').forEach((b) => b.addEventListener('click', () => {
  $$('.lp-size button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.body.dataset.text = b.dataset.size;
}));
const menuBtn = $('.lp-nav__menu');
const menu = $('#menu');
// it opens and closes in one short movement, its lines turn into a cross, and Escape or a tap anywhere else closes it
// (that tap only closes: it used to land on whatever was under it)
let menuTimer = 0;
const menuOpen = () => menuBtn.getAttribute('aria-expanded') === 'true';
const setMenu = (open) => {
  if (open === menuOpen()) return;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  clearTimeout(menuTimer);
  if (open) { menu.hidden = false; void menu.offsetWidth; menu.classList.add('is-open'); } else { menu.classList.remove('is-open'); menuTimer = setTimeout(() => { menu.hidden = true; }, 200); }
};
menuBtn.addEventListener('click', () => setMenu(!menuOpen()));
$$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen()) { setMenu(false); menuBtn.focus(); } });
addEventListener('click', (e) => { if (menuOpen() && !nav.contains(e.target)) { e.preventDefault(); e.stopImmediatePropagation(); setMenu(false); } }, true);
matchMedia('(min-width: 1081px)').addEventListener('change', () => setMenu(false));

// ---------- Moments: once, when the object comes into view ----------
const moments = {
  numbers(el) { $$('[data-count]', el).forEach(odometer); },
};
const seen = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    moments[e.target.dataset.moment]?.(e.target);
    seen.unobserve(e.target);
  });
}, { threshold: 0.3 });
$$('[data-moment]').forEach((el) => seen.observe(el));

// Odometer: each digit rolls to its value (DesignBookmark "Odometer").
function odometer(el) {
  const value = el.dataset.count;
  const sfx = el.dataset.suffix || '';
  el.setAttribute('aria-label', `${value}${sfx}`);
  el.innerHTML = [...value].map((d, k) => `<span class="d" aria-hidden="true"><i>${d}</i><span style="--k:${k}">${'0123456789'.split('').map((n) => `<span>${n}</span>`).join('')}</span></span>`).join('')
    + (sfx ? `<span class="sfx" aria-hidden="true">${sfx.trim()}</span>` : '');
  const cols = $$('.d > span', el);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    [...value].forEach((d, k) => { cols[k].style.transform = `translateY(-${Number(d)}em)`; });
  }));
}

// ---------- BMR: "Ask AI Mitra" opens a small chat that streams its answer ----------
let streamTimer;
function stream(el) {
  const full = el.dataset.stream;
  clearInterval(streamTimer);
  if (reduce) { el.textContent = full; return; }
  const words = full.split(' ');
  let i = 0;
  el.textContent = '';
  el.classList.add('is-streaming');
  setTimeout(() => {
    streamTimer = setInterval(() => {
      el.textContent = words.slice(0, ++i).join(' ');
      if (i >= words.length) { clearInterval(streamTimer); el.classList.remove('is-streaming'); }
    }, 70);
  }, 350);
}
const pop = $('#mitra-pop');
if (pop) $$('[data-mitra]').forEach((b) => b.addEventListener('click', () => {
  pop.hidden = false;
  pop.closest('.lp-bmr__stage').classList.add('has-pop');
  pop.style.animation = 'none';
  void pop.offsetWidth;
  pop.style.animation = '';
  stream($('.mitra-a__text', pop));
}));

// ---------- Hero horizon video: plays on its loop; rests on its poster under reduced motion ----------
const horizon = $('video.hs-horizon');
if (horizon && !reduce) horizon.play().catch(() => {});

// ---------- Hero sky: layers drift at their own depth as you scroll ----------
// Positive depth lags behind (sky, clouds, objects on clouds); negative runs ahead (cards, the cloud bank rising over the phone).
const layers = $$('.lp-hero [data-depth]');
if (!reduce && layers.length) {
  const hero = $('.lp-hero');
  let ticking = false;
  const drift = () => {
    ticking = false;
    const y = Math.min(scrollY, hero.offsetHeight);
    layers.forEach((l) => { l.style.translate = `0 ${(y * Number(l.dataset.depth)).toFixed(1)}px`; });
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
  drift();
}

// ---------- Mobile: sticky CTA, from the moment the hero's own buttons scroll away; hidden at the closing CTA and the footer ----------
const dock = $('#dock');
const close = $('#start');
let heroShown = true, closeShown = false, footShown = false, bmrShown = false;
const setDock = () => {
  const on = !heroShown && !closeShown && !footShown && !bmrShown;
  dock.classList.toggle('is-on', on);
  dock.setAttribute('aria-hidden', String(!on));
  $('a', dock).tabIndex = on ? 0 : -1;
};
setDock();
const heroActs = $('.hx-actions');
if (heroActs) new IntersectionObserver(([e]) => { heroShown = e.isIntersecting || e.boundingClientRect.top > 0; setDock(); }).observe(heroActs);
else heroShown = false;
if (close) new IntersectionObserver(([e]) => { closeShown = e.isIntersecting; setDock(); }, { threshold: 0.2 }).observe(close); // the About page has no closing section
new IntersectionObserver(([e]) => { footShown = e.isIntersecting; setDock(); }).observe($('.lp-foot'));
// the pinned BMR section carries its own CTA at the bottom of the screen, so the dock steps aside there
// the BMR section's own button (20 Dec): the dock steps aside so two dark buttons never stack
const bmpClose = $('.bmp__close');
if (bmpClose) new IntersectionObserver(([e]) => { bmrShown = e.isIntersecting; setDock(); }).observe(bmpClose);
const bms = $('[data-bms]');
if (bms) new IntersectionObserver(([e]) => { bmrShown = e.isIntersecting && e.intersectionRect.height > innerHeight * 0.6; setDock(); }, { threshold: [0, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1] }).observe(bms);

// ---------- AI Mitra: every question opens AI Mitra with that question asked (Shreya, 23 Dec). In the kit frame landing-frame/app.js
// opens it over the page. This page has no AI Mitra of its own, so opened by itself it goes to the framed page, at the same section ----------
const sectionOf = (el) => (el.closest('section[id]') || $$('section[id]').filter((s) => s.getBoundingClientRect().top <= innerHeight / 3).pop())?.id || 'top';
const mitraUrl = (el, ask = '') => `../landing-frame/${matchMedia('(max-width: 720px)').matches ? '?' : '?view=desktop&'}ask=${encodeURIComponent(ask)}#${sectionOf(el)}`;
$$('[data-mitra-q]').forEach((a) => { a.href = mitraUrl(a, a.dataset.mitraQ); });
if (window.parent === window) $$('.lp-mitra-fab, .lp-mitra-btn').forEach((b) => b.addEventListener('click', () => { location.href = mitraUrl(b); }));

// ---------- Onboarding opens in its desktop view (Shreya, 21 Dec: "make the default … desktop view, onboarding from landing
// page"); on a phone-sized screen the links open the mobile onboarding instead, since the desktop canvas does not fit a phone ----------
if (matchMedia('(max-width: 720px)').matches) {
  document.querySelectorAll('a[href*="onboarding/?view=desktop"]').forEach((a) => { a.href = a.getAttribute('href').replace('?view=desktop#signin', '#mobile').replace('?view=desktop', ''); });
  document.querySelectorAll('a[href="../dashboard/?view=desktop"]').forEach((a) => { a.href = '../dashboard/'; }); // Dashboard demo too
}
