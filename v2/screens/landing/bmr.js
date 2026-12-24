// BMR moment (Proposed): a rank gauge reads GST returns, ITR and bank statements, settles on 2,
// then bends into the BMR badge, which fills from faded mono to colour and shines.
// Scale and colours are the product's own (BMR intro: 1 to 10, Excellent 1–3, Moderate 4–7, Needs work 8–10).
// References: CRED Compass (arc, gripped handle, rolling number, floating chips),
// Swiggy DineCash (the hexagon draws, fills and shines), badge unlock (sparkles, the ribbon pops in last).
import { icon } from '../../js/icons.js';

const NS = 'http://www.w3.org/2000/svg';
const C = 200, R = 150;            // gauge centre and radius (viewBox 400)
const A0 = 140, SPAN = 260;        // arc from bottom-left (rank 1) over the top to bottom-right (rank 10)
const SEG = SPAN / 10, GAP = 1.6;
const BADGE_R = 112;               // hexagon circumradius: the badge's rim
const RANK = 2;
// thresholds on the eased sweep, so the chips arrive evenly in time
const CHIPS = [[0.04, 'GST returns'], [0.5, 'ITR'], [0.96, 'Bank statements']];
const BAND = (k) => (k <= 3 ? 'ex' : k <= 7 ? 'mod' : 'work');
const BAND_TEXT = { ex: 'Excellent', mod: 'Moderate', work: 'Needs work' };

const rad = (d) => (d * Math.PI) / 180;
const pt = (a, r = R) => [C + r * Math.cos(rad(a)), C + r * Math.sin(rad(a))];
const f = (n) => n.toFixed(2);
const arc = (a1, a2, r = R) => { const [x1, y1] = pt(a1, r), [x2, y2] = pt(a2, r); return `M${f(x1)} ${f(y1)}A${r} ${r} 0 ${a2 - a1 > 180 ? 1 : 0} 1 ${f(x2)} ${f(y2)}`; };
// Pointy-top hexagon in polar form; capping the radius rounds the corners like the badge's.
const hexR = (a) => { const t = ((((a + 90) % 60) + 60) % 60) - 30; return Math.min((BADGE_R * Math.cos(rad(30))) / Math.cos(rad(t)), BADGE_R * 0.955); };
const mix = (a, b, t) => a + (b - a) * t;
const inOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v)); parent?.appendChild(n); return n; };

export function mountRank(root) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.innerHTML = `
    <svg class="rk__svg" viewBox="0 0 400 400" aria-hidden="true"><g class="rk__track"></g><g class="rk__fill"></g><path class="rk__morph"></path><g class="rk__knob"><circle r="17"></circle><path d="M-4 -6v12M0 -6v12M4 -6v12"></path></g></svg>
    <p class="rk__end rk__end--best">1</p><p class="rk__end rk__end--work">10</p>
    <div class="rk__float">
      <img class="rk__badge" src="img/ui/d_badge.webp" width="257" height="286" alt="">
      <i class="rk__shine"></i>
      ${[0, 1, 2, 3, 4].map((i) => `<svg class="rk__spark rk__spark--${i}" viewBox="0 0 24 24"><path d="M12 0C12.9 7.2 16.8 11.1 24 12C16.8 12.9 12.9 16.8 12 24C11.1 16.8 7.2 12.9 0 12C7.2 11.1 11.1 7.2 12 0Z"/></svg>`).join('')}
      <p class="rk__num"><span>10</span></p>
    </div>
    <p class="rk__band"><i></i><span>Needs work</span></p>
    <div class="rk__chips"></div>
    <p class="rk__pill">${icon('medal-ribbon-star', 16)}Excellent</p>`;

  const svg = root.querySelector('svg');
  const track = svg.querySelector('.rk__track'), fill = svg.querySelector('.rk__fill');
  const segs = [];
  for (let k = 1; k <= 10; k++) {
    const a1 = A0 + (k - 1) * SEG + GAP / 2, a2 = A0 + k * SEG - GAP / 2;
    el('path', { d: arc(a1, a2) }, track);
    segs[k] = el('path', { d: arc(a1, a2), class: `is-${BAND(k)}` }, fill);
  }
  const morph = svg.querySelector('.rk__morph'), knob = svg.querySelector('.rk__knob');
  const num = root.querySelector('.rk__num span'), bandEl = root.querySelector('.rk__band');
  const chips = root.querySelector('.rk__chips');
  let shown = 10, chipAt = 0;

  const setNum = (n) => {
    if (n === shown) return;
    shown = n; num.textContent = n;
    num.classList.remove('is-tick'); void num.offsetWidth; num.classList.add('is-tick');
    const b = BAND(n); root.dataset.band = b; bandEl.querySelector('span').textContent = BAND_TEXT[b];
  };
  // p: 0 at rank 10's outer edge, 1 at rank 2's inner edge (a touch past 1 springs back)
  const sweep = (p) => {
    const a = mix(A0 + SPAN, A0 + (RANK - 1) * SEG, p);
    const [x, y] = pt(a);
    knob.setAttribute('transform', `translate(${f(x)} ${f(y)})`);
    for (let k = 1; k <= 10; k++) segs[k].classList.toggle('is-on', A0 + (k - 0.5) * SEG >= a);
    setNum(Math.max(RANK, Math.min(10, Math.ceil((a - A0) / SEG))));
    while (chipAt < CHIPS.length && p >= CHIPS[chipAt][0]) {
      chips.querySelectorAll('.rk__chip').forEach((old) => old.classList.add('is-out'));
      const c = document.createElement('span');
      c.className = 'rk__chip';
      c.innerHTML = `${icon('check-circle-bold', 16)}${CHIPS[chipAt][1]}`;
      c.addEventListener('animationend', (ev) => { if (ev.animationName === 'rk-chip' || ev.animationName === 'rk-chip-out') c.remove(); });
      chips.appendChild(c); chipAt++;
    }
  };
  // m: 0 is the open arc, 1 the closed badge rim
  const fold = (m) => {
    const span = mix(SPAN, 360, m), start = 270 - span / 2, n = 160, pts = [];
    for (let i = 0; i <= n; i++) { const a = start + (span * i) / n; pts.push(pt(a, mix(R, hexR(a), m))); }
    morph.setAttribute('d', `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}${m > 0.999 ? 'Z' : ''}`);
    morph.style.strokeWidth = mix(20, 8, m);
  };

  let run = 0;
  const tween = (ms, fn, id, ease = inOut) => new Promise((done) => {
    const t0 = performance.now();
    const step = (t) => { if (id !== run) return done(); const p = Math.min(1, (t - t0) / ms); fn(ease(p)); p < 1 ? requestAnimationFrame(step) : done(); };
    requestAnimationFrame(step);
  });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const reset = () => {
    run++; chipAt = 0; chips.textContent = '';
    root.classList.remove('is-run', 'is-fold', 'is-badge');
    shown = 0; setNum(10); num.classList.remove('is-tick'); sweep(0); fold(0);
  };
  const finish = () => { chipAt = CHIPS.length; sweep(1); fold(1); root.classList.add('is-run', 'is-fold', 'is-badge'); };
  const play = async () => {
    reset(); const id = run;
    root.classList.add('is-run');
    await wait(400); if (id !== run) return;
    await tween(2300, sweep, id);
    await tween(420, (p) => sweep(1 + 0.035 * Math.sin(p * Math.PI)), id, (p) => p);
    await wait(380); if (id !== run) return;
    root.classList.add('is-fold');
    await wait(220); if (id !== run) return;
    await tween(900, fold, id);
    if (id !== run) return;
    root.classList.add('is-badge');
  };

  reset();
  if (reduce) { finish(); return; }
  let away = true;
  new IntersectionObserver(([e]) => {
    if (e.intersectionRatio >= 0.5 && away) { away = false; play(); }
    else if (!e.isIntersecting && !away) { away = true; reset(); } // replays when it comes back into view
  }, { threshold: [0, 0.55] }).observe(root);
}
