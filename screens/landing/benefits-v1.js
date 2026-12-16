// MSME47 landing · benefits section, two designs in one link (Shreya, 16 Dec).
// "Current" is the page as built and stays the default. "Option 1" is Scroll steps from the Trawelt options
// (details-variations/trawelt-dcdn3w/01): the section pins, the heading reads as one sentence and parts to make a frame,
// then each quarter of the scroll brings the next benefit in, "Check business health" first with the live 3D badge.
// The presenter panel switches between them; ?benefits=option-1 in the address opens straight on Option 1.
// Swiper and GSAP (the reference's own libraries) load only the first time Option 1 is shown.
import { framedBadge } from './bmr3d.js';

const $ = (s, r = document) => r.querySelector(s);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Content is the client's, unchanged: the section heading frames the card; each slide is a benefit's title, picture and
// sentence, as in the current section. The row repeats the four three times so the loop fills wide screens.
const BENEFITS = [
  { title: 'Check business health', text: 'Check your business credit health and find out how to improve it.', img: 'img/bmr3d/poster.webp', bmr: true },
  { title: 'Get government support', text: 'Find central government schemes and subsidies meant for your business, and apply in a few simple steps.', img: 'img/hero/scheme-photo.jpg' },
  { title: 'Find new customers', text: 'Meet trusted buyers and suppliers and explore new markets in India.', img: 'img/f-textile.jpg' },
  { title: 'Grow together', text: 'Connect with other business owners and experts, learn from each other and do business together.', img: 'img/f-together.jpg' },
];
const slide = (b, fg) => `<div class="swiper-slide${b.bmr ? ' is-bmr' : ''}"><h3 class="bx__slide-title">${b.title}</h3><div class="bx__media"><img src="${b.img}" alt=""></div>${fg ? `<p class="bx__slide-text">${b.text}</p>` : ''}</div>`;
const slides = (fg) => Array.from({ length: 3 }, () => BENEFITS.map((b) => slide(b, fg)).join('')).join('');

const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
const loadCss = (href) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); };
let libs;
const loadLibs = () => libs || (libs = (loadCss('vendor/swiper/swiper-bundle.min.css'), Promise.all([
  loadScript('vendor/swiper/swiper-bundle.min.js'),
  loadScript('vendor/gsap/gsap.min.js').then(() => loadScript('vendor/gsap/CustomEase.min.js')),
])));

// ---------- Option 1 ----------
let built = false;
let S = 1;   // the frame's fit-to-screen scale; measured rects are divided by it to get local pixels
async function buildOption1() {
  if (built) return; built = true;
  await loadLibs();
  const root = $('#bv1');
  root.innerHTML = `
  <h2 class="bx__sr">From business health to business growth</h2>
  <div class="bx__outside"><div class="bx__wrap js-wrap">
    <div class="bx__bg swiper js-bg" aria-hidden="true"><div class="swiper-wrapper">${slides(false)}</div></div>
    <div class="bx__overlay" aria-hidden="true">
      <div class="bx__ov-top"><div class="bx__ov-top-wrap"><p class="bx__frame-t js-ta">From business health</p></div></div>
      <span class="bx__ov-body"></span>
      <div class="bx__ov-bottom"><p class="bx__frame-t js-tb">to business growth.</p></div>
    </div>
    <div class="bx__fg swiper js-fg"><div class="swiper-wrapper">${slides(true)}</div></div>
    <div class="bx__b3d" aria-hidden="true"><canvas></canvas></div>
    <p class="bx__intro" aria-hidden="true"><span class="js-ia">From business health</span> <span class="js-ib">to business growth.</span></p>
  </div></div>`;
  const wrap = $('.js-wrap', root);
  // the reference's slider settings (Trawelt bundle.js 212-232)
  const fg = new window.Swiper($('.js-fg', root), { slidesPerView: 'auto', spaceBetween: 30, loop: true, centeredSlides: true, speed: 600, allowTouchMove: false });
  const bg = new window.Swiper($('.js-bg', root), { slidesPerView: 'auto', spaceBetween: 0, loop: true, centeredSlides: true, speed: 600, allowTouchMove: false });
  const bxEl = $('#bv1');
  fitFrame(bxEl);
  const badge = liveBadge(wrap, fg);
  const tl = opening(wrap);
  addEventListener('resize', () => fitFrame(bxEl));
  const pin = $('#bv1-pin');
  let current = 0, opened = false;
  const update = () => {
    if ($('#features-v1').hidden) return;
    const r = pin.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
    tl.progress(Math.min(1, p / 0.25));                     // first quarter: the heading parts and the frame opens
    const isOpen = p >= 0.25;
    if (isOpen !== opened) { opened = isOpen; if (isOpen && current === 0) badge.show(); else if (!isOpen) badge.hide(); }
    const i = isOpen ? Math.min(3, Math.floor((p - 0.25) / 0.75 * 4)) : 0;   // then one benefit per step, back on the way up
    if (i !== current) { current = i; bg.slideToLoop(i); fg.slideToLoop(i); }
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}

// centre the frame in the space below the nav while pinned, and scale it down on short windows so it always fits
function fitFrame(bx) {
  bx.style.transform = '';
  const stage = bx.closest('.pin__stage');
  const o = bx.querySelector('.bx__overlay').getBoundingClientRect();
  const st = stage.getBoundingClientRect();
  const bar = $('#nav .lp-nav__bar');
  const navBottom = bar ? bar.getBoundingClientRect().bottom : 0;   // the nav is fixed; pinned, the stage starts at the top
  const room = stage.clientHeight - navBottom;
  S = Math.min(1, (room - 48) / o.height);
  const centre = o.top - st.top + o.height / 2;            // the frame's centre now
  const target = navBottom + room / 2;                     // the middle of the space below the nav
  bx.style.transformOrigin = `50% ${centre - (bx.getBoundingClientRect().top - st.top)}px`;
  bx.style.transform = `translateY(${target - centre}px) scale(${S})`;
}

// the opening: one sentence, then it parts and the frame opens between the halves (one GSAP timeline, scrubbed)
function opening(wrap) {
  const { gsap, CustomEase } = window;
  gsap.registerPlugin(CustomEase);
  if (!CustomEase.get('customEase')) CustomEase.create('customEase', '0.33, 0.00, 0.00, 1.00');
  const q = (s) => $(s, wrap);
  const ia = q('.js-ia'), ib = q('.js-ib'), ta = q('.js-ta'), tb = q('.js-tb');
  const top = q('.bx__ov-top'), bottom = q('.bx__ov-bottom'), body = q('.bx__ov-body'), intro = q('.bx__intro');
  const bg = q('.js-bg'), fg = q('.js-fg');
  gsap.set(wrap, { autoAlpha: 1, scale: 1 });
  const W = wrap.getBoundingClientRect();
  const rel = (el) => { const r = el.getBoundingClientRect(); return { x: (r.left - W.left) / S, y: (r.top - W.top) / S, w: r.width / S, h: r.height / S }; };
  const fa = rel(ta), fb = rel(tb);
  const bodyH = body.offsetHeight;
  intro.style.top = `${(fa.y + fb.y + fb.h) / 2}px`;
  const sa = rel(ia), sb = rel(ib);
  const ratio = parseFloat(getComputedStyle(ta).fontSize) / parseFloat(getComputedStyle(ia).fontSize);
  const bgDim = parseFloat(getComputedStyle(bg).opacity) || 1;
  gsap.set([ta, tb, top, bottom], { autoAlpha: 0 });
  gsap.set(body, { height: 0, autoAlpha: 0 });
  gsap.set([fg, bg], { autoAlpha: 0, y: 24 });
  gsap.set([ia, ib], { x: 0, y: 0, scale: 1, autoAlpha: 1, transformOrigin: '0 0' });
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'customEase' } });
  tl.to({}, { duration: 0.9 })
    .addLabel('part')
    .to(ia, { x: fa.x - sa.x, y: fa.y - sa.y, scale: ratio, duration: 1 }, 'part')
    .to(ib, { x: fb.x - sb.x, y: fb.y - sb.y, scale: ratio, duration: 1 }, 'part')
    .to(body, { height: bodyH, autoAlpha: 1, duration: 1 }, 'part')
    .to([top, bottom], { autoAlpha: 1, duration: 0.5 }, 'part+=0.45')
    .set([ta, tb], { autoAlpha: 1 }, 'part+=1')
    .set([ia, ib], { autoAlpha: 0 }, 'part+=1')
    .to(fg, { autoAlpha: 1, y: 0, duration: 0.5 }, 'part+=0.75')
    .to(bg, { autoAlpha: bgDim, y: 0, duration: 0.6 }, 'part+=0.9');
  if (reduce()) tl.progress(1);
  return tl;
}

// the live badge over the BMR card's picture while that card is in the frame
function liveBadge(wrap, fg) {
  const el = $('.bx__b3d', wrap);
  const badge = framedBadge(el, { tilt: wrap });
  const place = () => {
    const img = fg.slides[fg.activeIndex] && fg.slides[fg.activeIndex].querySelector('.bx__media img');
    if (!img) return;
    const W = wrap.getBoundingClientRect(), r = img.getBoundingClientRect();
    const w = r.width / S, h = r.height / S, s = Math.min(w, h) - 12;
    Object.assign(el.style, { left: `${(r.left - W.left) / S + (w - s) / 2}px`, top: `${(r.top - W.top) / S + (h - s) / 2}px`, width: `${s}px`, height: `${s}px` });
  };
  const show = () => { if (fg.realIndex !== 0) return; place(); badge.show(); };
  fg.on('slideChangeTransitionStart', () => badge.hide());
  fg.on('slideChangeTransitionEnd', show);
  addEventListener('resize', () => fg.realIndex === 0 && place());
  return { show, hide: () => badge.hide() };
}

// ---------- the presenter toggle ----------
const current = $('#features'), option1 = $('#features-v1');
const pills = [...document.querySelectorAll('[data-benefits]')];
function choose(which, { remember = true } = {}) {
  const v1 = which === 'option-1';
  current.hidden = v1; option1.hidden = !v1;
  pills.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.benefits === which)));
  if (remember) {
    const url = new URL(location.href);
    if (v1) url.searchParams.set('benefits', 'option-1'); else url.searchParams.delete('benefits');
    history.replaceState(null, '', url);
  }
  if (v1) buildOption1();
}
pills.forEach((b) => b.addEventListener('click', () => choose(b.dataset.benefits)));
choose(new URL(location.href).searchParams.get('benefits') === 'option-1' ? 'option-1' : 'current', { remember: false });

// hide the panel for a clean look; a small round button brings it back
const pres = $('.lp-pres'), show = $('.lp-pres-show');
$('.lp-pres__hide').addEventListener('click', () => { pres.hidden = true; show.hidden = false; show.focus(); });
show.addEventListener('click', () => { pres.hidden = false; show.hidden = true; });
// phones: start folded to the round button, so the panel never sits over the headline or the frame
if (matchMedia('(max-width: 720px)').matches) { pres.hidden = true; show.hidden = false; }
