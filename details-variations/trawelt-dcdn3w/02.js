// 02 · Rise into frame: the dimmed row still slides sideways, but inside the frame each benefit rises up from below
// and the last one lifts out of the top, so the card is refilled rather than passed along. Same 3s beat, same 600ms.
import { build, FG, BG, openOnArrival, liveBadge, reduce } from './shared.js';
const { wrap, bgEl, fgEl } = build(document.getElementById('bx'));
const fg = new Swiper(fgEl, { ...FG, direction: 'vertical', slidesPerView: 1, spaceBetween: 40, centeredSlides: false });
const bg = new Swiper(bgEl, BG);
const badge = liveBadge(wrap, fg);
openOnArrival(wrap, () => { badge.show(); if (!reduce()) setInterval(() => { bg.slideNext(); fg.slideNext(); }, 3000); });
