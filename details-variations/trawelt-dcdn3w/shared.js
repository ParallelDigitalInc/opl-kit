// MSME47 · "From business health to business growth", the four benefits as the reference's framed row.
// Content is the client's, unchanged: the section heading frames the card, each slide carries a benefit's title,
// picture and sentence. The BMR card leads (slide 0). The row repeats the four three times so the loop fills wide screens.
// Shared by every view: the opening (the heading reads as one sentence, then parts to make the frame) and the live
// 3D BMR badge that takes the picture slot whenever "Check business health" is in the frame.
import { framedBadge } from './badge.js';

export const BENEFITS = [
  { title: 'Check business health', text: 'Check your business credit health and find out how to improve it.', img: 'media/bmr.webp', kind: 'bmr' },
  { title: 'Get government support', text: 'Find central government schemes and subsidies meant for your business, and apply in a few simple steps.', img: 'media/support.jpg' },
  { title: 'Find new customers', text: 'Meet trusted buyers and suppliers and explore new markets in India.', img: 'media/customers.jpg' },
  { title: 'Grow together', text: 'Connect with other business owners and experts, learn from each other and do business together.', img: 'media/together.jpg' },
];
const SETS = 3;
const slide = (b, fg) => `<div class="swiper-slide${b.kind === 'bmr' ? ' is-bmr' : ''}">
  <h3 class="bx__slide-title">${b.title}</h3>
  <div class="bx__media"><img src="${b.img}" alt=""></div>
  ${fg ? `<p class="bx__slide-text">${b.text}</p>` : ''}
</div>`;
const slides = (fg) => Array.from({ length: SETS }, () => BENEFITS.map((b) => slide(b, fg)).join('')).join('');

export function build(root) {
  root.innerHTML = `
  <h2 class="bx__sr">From business health to business growth</h2>
  <div class="bx__outside">
    <div class="bx__wrap js-wrap">
      <div class="bx__bg swiper js-bg" aria-hidden="true"><div class="swiper-wrapper">${slides(false)}</div></div>
      <div class="bx__overlay" aria-hidden="true">
        <div class="bx__ov-top"><div class="bx__ov-top-wrap"><p class="bx__frame-t js-ta">From business health</p></div></div>
        <span class="bx__ov-body"></span>
        <div class="bx__ov-bottom"><p class="bx__frame-t js-tb">to business growth.</p></div>
      </div>
      <div class="bx__fg swiper js-fg"><div class="swiper-wrapper">${slides(true)}</div></div>
      <div class="bx__b3d" aria-hidden="true"><canvas></canvas></div>
      <p class="bx__intro" aria-hidden="true"><span class="js-ia">From business health</span> <span class="js-ib">to business growth.</span></p>
    </div>
  </div>`;
  const q = (s) => root.querySelector(s);
  return { root, wrap: q('.js-wrap'), bgEl: q('.js-bg'), fgEl: q('.js-fg') };
}

// The reference's slider settings (bundle.js 212-232): both loop, centred, auto width, 600ms, no touch.
export const FG = { slidesPerView: 'auto', spaceBetween: 30, loop: true, centeredSlides: true, speed: 600, allowTouchMove: false };
export const BG = { slidesPerView: 'auto', spaceBetween: 0, loop: true, centeredSlides: true, speed: 600, allowTouchMove: false };
export const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the opening: one sentence, then it parts and the frame opens between the halves ----------
// Built as one GSAP timeline (the reference's own library and its customEase), so a view can play it on arrival or
// scrub it with the scroll. Positions are measured from the finished layout, so each half lands exactly on its line.
export function opening(wrap) {
  const { gsap, CustomEase } = window;
  gsap.registerPlugin(CustomEase);
  if (!CustomEase.get('customEase')) CustomEase.create('customEase', '0.33, 0.00, 0.00, 1.00');
  const $ = (s) => wrap.querySelector(s);
  const ia = $('.js-ia'), ib = $('.js-ib'), ta = $('.js-ta'), tb = $('.js-tb');
  const top = $('.bx__ov-top'), bottom = $('.bx__ov-bottom'), body = $('.bx__ov-body'), intro = $('.bx__intro');
  const bg = $('.js-bg'), fg = $('.js-fg');
  gsap.set(wrap, { autoAlpha: 1, scale: 1 });

  // measure the finished frame
  const W = wrap.getBoundingClientRect();
  const rel = (el) => { const r = el.getBoundingClientRect(); return { x: r.left - W.left, y: r.top - W.top, w: r.width, h: r.height }; };
  const fa = rel(ta), fb = rel(tb);
  const bodyH = body.offsetHeight;
  // the sentence sits centred between where its halves will land
  intro.style.top = `${(fa.y + fb.y + fb.h) / 2}px`;
  const sa = rel(ia), sb = rel(ib);
  const ratio = parseFloat(getComputedStyle(ta).fontSize) / parseFloat(getComputedStyle(ia).fontSize);

  // start state: only the sentence shows; set outside the timeline so it holds before arrival and on the way back
  gsap.set([ta, tb, top, bottom], { autoAlpha: 0 });
  gsap.set(body, { height: 0, autoAlpha: 0 });
  const bgDim = parseFloat(getComputedStyle(bg).opacity) || 1;   // the row keeps its own dim (the reference's 40%)
  gsap.set([fg, bg], { autoAlpha: 0, y: 24 });
  gsap.set([ia, ib], { x: 0, y: 0, scale: 1, autoAlpha: 1, transformOrigin: '0 0' });

  const tl = gsap.timeline({ paused: true, defaults: { ease: 'customEase' } });
  tl.to({}, { duration: 0.9 })                       // read it as one sentence first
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

// play the opening once, when the frame comes on screen, then hand over to the view's mechanism
export function openOnArrival(wrap, then) {
  const tl = opening(wrap);
  if (reduce()) { then && then(); return tl; }
  tl.eventCallback('onComplete', () => then && then());
  // the row runs far past both edges, so the frame is what has to be on screen
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); tl.play(); } }, { threshold: 0.5 });
  io.observe(wrap.querySelector('.bx__overlay'));
  return tl;
}

// ---------- the live badge: over the BMR card's picture while that card is in the frame ----------
export function liveBadge(wrap, fg) {
  const el = wrap.querySelector('.bx__b3d');
  const badge = framedBadge(el, { tilt: wrap });
  const place = () => {
    const img = fg.slides[fg.activeIndex] && fg.slides[fg.activeIndex].querySelector('.bx__media img');
    if (!img) return;
    const W = wrap.getBoundingClientRect(), r = img.getBoundingClientRect();
    // the still image is contained with 6px padding, so the badge square is the smaller side less 12
    const s = Math.min(r.width, r.height) - 12;
    Object.assign(el.style, { left: `${r.left - W.left + (r.width - s) / 2}px`, top: `${r.top - W.top + (r.height - s) / 2}px`, width: `${s}px`, height: `${s}px` });
  };
  const live = () => fg.realIndex === 0;
  const show = () => { if (!live()) return; place(); wrap.classList.add('is-b3d'); badge.show(); };
  const hide = () => { badge.hide(); wrap.classList.remove('is-b3d'); };
  fg.on('slideChangeTransitionStart', hide);
  fg.on('slideChangeTransitionEnd', show);
  addEventListener('resize', () => live() && place());
  return { show, hide };
}
