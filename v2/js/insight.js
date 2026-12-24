// AI Mitra's insights, live (Shreya, 24 Dec: "it feels like static information, not exactly AI driven"). On arrival
// there are no words yet (Shreya: "how can there be text in place already"): faint lines shimmer,
// then the sentence is generated, quickly and smoothly. No dot, no "Reading…". Click the insight and
// AI Mitra opens with it, the numbers behind it and what to do next (js/insight-copy.js, js/mitra.js).
// The space is held from the start, so nothing jumps, and screen readers get the words at once. Each insight
// plays once a visit; it plays again only when a GSTIN, year or new return changes what it says or the figures it is about.
import { icon } from './icons.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('still');
const WAIT = 150; const THINK = 750; const RETHINK = 400; const SOFT = 72; // ms before it starts, ms it thinks, the same after a change, px of soft edge
const seen = new Map(); // `id|words|figures` -> when it started playing, or Infinity once it is done
const met = new Set(); // ids that have played before: their next one starts at once
const scaleOf = (el) => el.getBoundingClientRect().width / (el.offsetWidth || 1) || 1; // the presenter scales the canvas

export const explain = (insight) => dispatchEvent(new CustomEvent('opl:mitra', { detail: { insight } }));

// The insight's lines: where each starts and ends, and how far along it is if they were laid end to end
function lines(el) {
  const s = scaleOf(el); const box = el.getBoundingClientRect(); const r = document.createRange(); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const ls = [];
  while (w.nextNode()) { r.selectNodeContents(w.currentNode);
    [...r.getClientRects()].filter((c) => c.width > 1).forEach((c) => { const mid = (c.top + c.bottom) / 2; const a = (c.left - box.left) / s; const b = (c.right - box.left) / s; const l = ls.find((x) => Math.abs(x.mid - mid) < c.height / 2);
      if (l) { l.a = Math.min(l.a, a); l.b = Math.max(l.b, b); } else ls.push({ mid, a, b }); }); }
  let run = 0; ls.sort((x, y) => x.mid - y.mid).forEach((l) => { l.y = (l.mid - box.top) / s; l.run = run; run += l.b - l.a; });
  return { ls, run };
}
// Thinking: a faint line where each line of the answer will be
function bars(el, box) {
  const s = scaleOf(el); const e = el.getBoundingClientRect(); const o = box.getBoundingClientRect();
  return lines(el).ls.map((l) => { const b = document.createElement('i'); b.className = 'ins__bar'; b.setAttribute('aria-hidden', 'true');
    b.style.cssText = `left:${((e.left - o.left) / s - box.clientLeft + l.a).toFixed(1)}px;top:${((e.top - o.top) / s - box.clientTop + l.y).toFixed(1)}px;width:${(l.b - l.a).toFixed(1)}px`; box.append(b); return b; });
}
// Then the sentence, one line after the other in a single quick move, each word fading in
function write(el, at, done) {
  const { ls, run } = lines(el); if (!ls.length || !el.animate) { done(); return; }
  const px = ls.length > 1 ? (ls.at(-1).y - ls[0].y) / (ls.length - 1) : parseFloat(getComputedStyle(el).lineHeight) || el.offsetHeight;
  Object.assign(el.style, { maskImage: ls.map((l) => `linear-gradient(90deg, #000 calc(var(--ins) + ${(l.a - l.run - SOFT).toFixed(1)}px), transparent calc(var(--ins) + ${(l.a - l.run).toFixed(1)}px))`).join(','),
    maskSize: `100% ${px.toFixed(2)}px`, maskRepeat: 'no-repeat', maskPosition: ls.map((l) => `0 ${(l.y - px / 2).toFixed(2)}px`).join(',') });
  const an = el.animate([{ '--ins': '0px' }, { '--ins': `${run + SOFT}px` }], { duration: Math.min(1200, Math.max(600, run * 1.6)), easing: 'cubic-bezier(.3,.2,.4,1)', fill: 'both' });
  if (at > 0) an.currentTime = at;
  an.onfinish = () => { ['maskImage', 'maskSize', 'maskRepeat', 'maskPosition'].forEach((k) => { el.style[k] = ''; }); an.cancel(); done(); };
}
// list: [{ id, el: the words, box: what is clicked, bubble: true, from: () => [the figures it is about, to know when they change], say: () => insight }].
// A bubble has the words and Explain (no AI Mitra icon, Shreya: "overused everywhere"; no "Reading…" line either); without it, a line in a card, which only fades in.
export function liven(root, list) {
  const io = !calm && 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.filter((e) => e.isIntersecting).forEach((e) => { io.unobserve(e.target); e.target.insPlay(); }), { threshold: 0.5 }) : null;
  list.filter((x) => x.el && !x.el.insPlay).forEach((x) => {
    const { el, box, id } = x; const from = () => (x.from ? x.from() : []).filter((n) => n && n.getClientRects().length).slice(0, 8);
    const key = [id, el.textContent, ...from().map((n) => n.textContent)].join('|'); // the figures count too: another GSTIN can change them and not the words
    box.classList.add('ins', x.bubble ? 'ins--bubble' : 'ins--line'); el.classList.add('ins__w');
    box.insertAdjacentHTML('beforeend', `<button type="button" class="ins__go" aria-label="Ask AI Mitra to explain: ${el.textContent.trim().replace(/"/g, '&quot;')}">${x.bubble ? `<span>Explain</span>${icon('alt-arrow-right', 16)}` : ''}</button>`);
    box.querySelector(':scope > .ins__go').addEventListener('click', (e) => { e.stopPropagation(); explain({ ...x.say(), quote: el.innerHTML.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim() }); });
    if (!io || seen.get(key) === Infinity) { seen.set(key, Infinity); return; }
    if (!x.bubble) { // cards sit side by side, so theirs stay quiet : they fade in together, once, without the thinking lines
      box.classList.add('is-wait'); el.insPlay = () => setTimeout(() => { seen.set(key, Infinity); box.classList.remove('is-wait'); }, THINK); io.observe(el); return;
    }
    box.classList.add('is-wait');
    const think = met.has(id) ? RETHINK : THINK; const end = () => { seen.set(key, Infinity); met.add(id); box.classList.remove('is-writing'); };
    el.insPlay = () => { // a re-render part-way picks up where it was
      const t0 = seen.get(key) ?? performance.now() + (met.has(id) ? 0 : WAIT); seen.set(key, t0); const gone = performance.now() - t0;
      const clear = () => box.querySelectorAll(':scope > .ins__bar').forEach((b) => { b.classList.add('is-off'); setTimeout(() => b.remove(), 200); }); // gone before the first word lands
      const put = (at) => { if (!el.isConnected) return; box.classList.replace('is-wait', 'is-writing'); write(el, at, end); };
      if (gone >= think) { put(gone - think); return; }
      setTimeout(() => { if (!el.isConnected) return; bars(el, box); }, Math.max(0, -gone)); setTimeout(clear, think - gone - 160); setTimeout(() => put(0), think - gone);
    };
    if (seen.has(key)) el.insPlay(); else io.observe(el);
  });
}
