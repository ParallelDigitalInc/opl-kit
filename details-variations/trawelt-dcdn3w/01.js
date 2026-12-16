// 01 · Scroll steps: the section pins and the scroll drives everything: the first quarter of the pinned distance parts
// the heading and opens the frame, each further quarter brings the next benefit in (BMR first), scrolling back reverses.
import { build, FG, BG, opening, liveBadge } from './shared.js';
const { wrap, bgEl, fgEl } = build(document.getElementById('bx'));
const fg = new Swiper(fgEl, FG);
const bg = new Swiper(bgEl, BG);
const badge = liveBadge(wrap, fg);
const tl = opening(wrap);
const pin = document.getElementById('pin');
let current = 0, opened = false;
const update = () => {
  const r = pin.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  tl.progress(Math.min(1, p / 0.25));
  const isOpen = p >= 0.25;
  if (isOpen !== opened) { opened = isOpen; isOpen && current === 0 ? badge.show() : !isOpen && badge.hide(); }
  const i = isOpen ? Math.min(3, Math.floor((p - 0.25) / 0.75 * 4)) : 0;
  if (i !== current) { current = i; bg.slideToLoop(i); fg.slideToLoop(i); }
};
addEventListener('scroll', update, { passive: true });
update();
