// 04 · Depth arc: the dimmed row bends into an arc behind the frame (coverflow), so benefits turn towards the reader as
// they approach the card and away as they leave; the frame stays flat and still. Same 3s beat, same 600ms.
import { build, FG, BG, openOnArrival, liveBadge, reduce } from './shared.js';
const { wrap, bgEl, fgEl } = build(document.getElementById('bx'));
const fg = new Swiper(fgEl, FG);
const bg = new Swiper(bgEl, { ...BG, effect: 'coverflow', coverflowEffect: { rotate: 32, stretch: 0, depth: 220, modifier: 1, slideShadows: false } });
const badge = liveBadge(wrap, fg);
openOnArrival(wrap, () => { badge.show(); if (!reduce()) setInterval(() => { bg.slideNext(); fg.slideNext(); }, 3000); });
