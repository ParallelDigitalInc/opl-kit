// Reference: the original mechanism rebuilt (bundle.js 212-235): two looping, centred Swipers share the slides and a
// single 3s timer calls slideNext() on both, so the framed card and the dimmed row move together. Opening and the
// live BMR badge are shared (shared.js); the timer starts once the frame has opened.
import { build, FG, BG, openOnArrival, liveBadge, reduce } from './shared.js';
const { wrap, bgEl, fgEl } = build(document.getElementById('bx'));
const fg = new Swiper(fgEl, FG);
const bg = new Swiper(bgEl, BG);
const badge = liveBadge(wrap, fg);
openOnArrival(wrap, () => { badge.show(); if (!reduce()) setInterval(() => { bg.slideNext(); fg.slideNext(); }, 3000); });
