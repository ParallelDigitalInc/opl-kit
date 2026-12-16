// 05 · Drag the row: the row and the card can be dragged or swiped; the one you drag leads and the other follows it,
// and the shared 3s beat waits four seconds after the last drag before it picks up again.
import { build, FG, BG, openOnArrival, liveBadge, reduce } from './shared.js';
const { wrap, bgEl, fgEl } = build(document.getElementById('bx'));
const fg = new Swiper(fgEl, { ...FG, allowTouchMove: true });
const bg = new Swiper(bgEl, { ...BG, allowTouchMove: true });
const badge = liveBadge(wrap, fg);
let lead = null, last = -Infinity;
[bg, fg].forEach((s) => {
  const other = s === bg ? fg : bg;
  s.on('touchStart', () => { lead = s; });
  s.on('slideChange', () => { if (lead === s) other.slideToLoop(s.realIndex); });
  s.on('touchEnd', () => { last = performance.now(); setTimeout(() => { if (lead === s) lead = null; }, 700); });
});
openOnArrival(wrap, () => { badge.show(); if (!reduce()) setInterval(() => { if (performance.now() - last > 4000) { bg.slideNext(); fg.slideNext(); } }, 3000); });
