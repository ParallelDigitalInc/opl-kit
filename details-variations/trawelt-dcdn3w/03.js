// 03 · Pick a benefit: the row keeps its 3s beat, but any dimmed benefit can be clicked to bring it straight into the
// frame; pointing at the section holds the beat so a reader is never moved on mid-sentence.
import { build, FG, BG, openOnArrival, liveBadge, reduce } from './shared.js';
const { wrap, bgEl, fgEl } = build(document.getElementById('bx'));
const fg = new Swiper(fgEl, FG);
const bg = new Swiper(bgEl, BG);
const badge = liveBadge(wrap, fg);
let timer = 0, held = false;
const go = (i) => { bg.slideToLoop(i); fg.slideToLoop(i); };
const start = () => { clearInterval(timer); if (!reduce()) timer = setInterval(() => { if (!held) { bg.slideNext(); fg.slideNext(); } }, 3000); };
bgEl.addEventListener('click', (e) => { const s = e.target.closest('.swiper-slide'); if (!s) return; go(Number(s.dataset.swiperSlideIndex) % 4); start(); });
wrap.addEventListener('pointerenter', () => { held = true; });
wrap.addEventListener('pointerleave', () => { held = false; });
openOnArrival(wrap, () => { badge.show(); start(); });
