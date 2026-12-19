// MSME47 landing · section moments (16 Dec, from the options board's recommended set).
// Rules: every animation moves between two real product states; loops run only while on screen, never in sync, and
// restart on hover; the page's one long scroll moment is the dashboard; under reduced motion everything rests on its
// final, readable state.
import { icon } from '../../js/icons.js';
import { mountBadge } from './bmr3d.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (p) => 1 - (1 - p) ** 3;
const lakh = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;

// count a figure up once (never down: a rate or a rank never "improves" on screen)
function count(el, to, fmt, ms = 1200) {
  if (!el) return;
  const id = (el._count = (el._count || 0) + 1);
  if (reduce) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (t) => {
    if (id !== el._count) return;
    const p = Math.min(1, (t - t0) / ms);
    el.textContent = fmt(to * easeOut(p));
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// A short timeline that loops while its element is on screen: reset → play, every `period` ms.
// `lag` offsets the first play so neighbouring cards never pulse together; hover restarts it.
// `once: true` plays a single time when the element first arrives, then rests on its final state (no replays).
function loop(root, { reset, play, end }, { period = 6000, lag = 0, threshold = 0.4, once: single = false } = {}) {
  if (!root) return;
  reset();
  if (reduce) { end(); return; }
  let timers = [], every, on = false;
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  const clear = () => { timers.forEach(clearTimeout); timers = []; clearInterval(every); };
  const run = () => { timers.forEach(clearTimeout); timers = []; reset(); play(at); };
  const start = (delay) => { clear(); at(delay, () => { run(); every = setInterval(run, period); }); };
  if (single) {
    new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); at(lag, run); } }, { threshold }).observe(root);
    return;
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; start(lag); }
    else if (!e.isIntersecting && on) { on = false; clear(); }
  }, { threshold }).observe(root);
  root.addEventListener('mouseenter', () => { if (on) start(0); });
}

const once = (el, fn, threshold = 0.3) => {
  if (!el) return;
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { fn(); io.disconnect(); } }, { threshold }).observe(el);
};

// ---------- Who it's for: the photo fills to colour, then follows the highlight through the chips ----------
// One pass per arrival (5 chips x 3 s), then it rests on the first; hovering a chip shows its photo; the pointer over
// the photo holds the current one.
{
  const root = $('[data-who]'), ph = $('[data-who-ph]');
  if (root && ph) {
    const imgs = $$('img', ph), chips = $$('[data-who-i]', root);
    let cur = 0, timer = 0, held = false;
    // the photo on screen becomes the one underneath; the new one wipes in over it
    const show = (i) => {
      if (i === cur && imgs[i].classList.contains('is-on')) return;
      const prev = imgs.find((im) => im.classList.contains('is-on'));
      imgs.forEach((im) => im.classList.remove('is-prev', 'is-on'));
      if (prev) prev.classList.add('is-prev');
      imgs[i].classList.add('is-on'); cur = i;
      chips.forEach((c, k) => c.classList.toggle('is-on', k === i));
    };
    const stop = () => { clearTimeout(timer); timer = 0; };
    const step = (left) => {
      timer = setTimeout(() => {
        if (held) return step(left);
        if (left === 0) { show(0); timer = 0; return; }
        show((cur + 1) % imgs.length); step(left - 1);
      }, 3000);
    };
    if (reduce) show(0);
    else {
      // empty frame until the strip arrives, then the first photo wipes in
      imgs.forEach((im) => im.classList.remove('is-on'));
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { if (!timer) { show(0); step(imgs.length - 1); } }
        else stop();
      }, { threshold: 0.35 }).observe(root);
      chips.forEach((c, k) => c.addEventListener('mouseenter', () => { stop(); show(k); }));
      ph.addEventListener('mouseenter', () => { held = true; });
      ph.addEventListener('mouseleave', () => { held = false; });
    }
  }
}

// ---------- Benefits: in-card loops ----------
const lag = (el) => Number(el.style.getPropertyValue('--lag') || 0) * 1300;
{
  const card = $('[data-loop="health"]');
  if (card) {
    const rows = $$('.bbr__src li', card);
    const badge = mountBadge($('[data-b3d]', card), { tilt: card });
    const done = () => { card.classList.add('is-done'); badge.reveal(); };
    loop(card, {
      reset: () => { rows.forEach((r) => r.classList.remove('is-on')); card.classList.remove('is-done'); },
      play: (at) => {
        rows.forEach((r, i) => at(400 + i * 500, () => r.classList.add('is-on')));
        at(1900, done);
      },
      end: () => { rows.forEach((r) => r.classList.add('is-on')); done(); },
    }, { lag: lag(card) / 3, once: true });
  }
}
{
  const card = $('[data-loop="schemes"]');
  if (card) {
    const fig = $('.scard__fig', card);
    loop(card, {
      reset: () => { card.classList.remove('is-in'); fig._count++; fig.textContent = '₹0 Lakh'; },
      play: (at) => {
        at(200, () => card.classList.add('is-in'));
        at(900, () => count(fig, 2.4, (n) => `₹${n.toFixed(1)} Lakh`, 1100));
      },
      end: () => { card.classList.add('is-in'); fig.textContent = '₹2.4 Lakh'; },
    }, { lag: lag(card) / 3, once: true });
  }
}
{
  const card = $('[data-loop="connect"]');
  if (card) {
    const pc = $('.pc', card);
    const foot = $('.ncard .foot', card);
    const html = foot.innerHTML;
    loop(card, {
      reset: () => { pc.classList.remove('is-live'); foot.innerHTML = html; },
      play: (at) => {
        at(200, () => pc.classList.add('is-live'));
        at(2300, () => $('.pbtn', foot).classList.add('is-press'));
        at(2480, () => { $('.pbtn', foot).outerHTML = `<span class="pbtn is-sent"><span class="ok"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg>Request sent</span></span>`; });
      },
      end: () => pc.classList.add('is-live'),
    }, { lag: lag(card) / 3, once: true });
  }
}

// ---------- How it works: each card's UI plays when the card is on screen ----------
{
  const sheet = $('[data-consent]');
  if (sheet) {
    const rows = $$('.csheet__rows li', sheet);
    const btn = $('.csheet__btn', sheet);
    loop(sheet, {
      reset: () => { rows.forEach((r) => r.classList.remove('is-on')); btn.classList.remove('is-press', 'is-done'); },
      play: (at) => {
        rows.forEach((r, i) => at(500 + i * 450, () => r.classList.add('is-on')));
        at(2400, () => btn.classList.add('is-press'));
        at(2600, () => { btn.classList.remove('is-press'); btn.classList.add('is-done'); });
      },
      end: () => { rows.forEach((r) => r.classList.add('is-on')); btn.classList.add('is-done'); },
    }, { period: 7000, threshold: 0.6 });
  }
  const list = $('[data-offers]');
  if (list) {
    loop(list, {
      reset: () => list.classList.remove('is-in'),
      play: (at) => at(250, () => list.classList.add('is-in')),
      end: () => list.classList.add('is-in'),
    }, { period: 7000, threshold: 0.6 });
  }
}

// ---------- BMR (18 Dec): Shreya's video plays once when half on screen, then rests on the badge ----------
// It starts loading as it nears the screen (2.5 MB, so not on page load). Reduced motion: the last frame, still.
{
  const v = $('[data-bmp-video]');
  if (v) {
    const rest = () => { const go = () => { v.currentTime = Math.max(0, v.duration - 0.05); }; if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', go, { once: true }); };
    new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); v.preload = 'auto'; if (reduce) rest(); }, { rootMargin: '800px 0px' }).observe(v);
    if (!reduce) new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); v.play().catch(rest); }, { threshold: 0.5 }).observe(v);
  }
}

// ---------- BMR cards: each product card rises into its panel once as the row arrives, one after another ----------
{
  const row = $('[data-bmp-cards]');
  if (row) once(row, () => row.classList.add('is-in'), 0.35);
  // cards 2 and 3 are the hub's own (tools/snip-product.mjs: bmr-sub, bmr-rank), loaded once the section is near
  const holes = $$('[data-bmp-snip]');
  if (holes.length) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect();
    import('./product-snips.js?v=21').then(({ SNIPS }) => { holes.forEach((h) => { h.innerHTML = SNIPS[h.dataset.bmpSnip] || '';
      $$('*', h).forEach((x) => { const t = x.textContent.trim(); if (!x.children.length && t && t.length <= 48) x.style.whiteSpace = 'nowrap'; }); }); /* short labels on one line, as in the hub */
      requestAnimationFrame(fitBmp); });
  }, { rootMargin: '800px 0px' }).observe(holes[0]);
  // each card takes the share of its well's width it has in her frame (subsidy card 341 of 368, rank card 299 of 368)
  // the subsidy card also keeps its figure inside the well (its photo runs taller than in the frame)
  const fitBmp = () => holes.forEach((h) => { const well = h.parentElement; if (!well.clientWidth) return; h.style.setProperty('--bz', '1');
    const r = h.getBoundingClientRect(); const sub = h.dataset.bmpSnip === 'bmr-sub';
    let k = ((sub ? 341 : 299) / 368) * well.clientWidth / (r.width || 1);
    if (sub) k = Math.min(k, (well.clientHeight - 32) / (r.height || 1));
    h.style.setProperty('--bz', k.toFixed(3)); });
  addEventListener('resize', fitBmp);
}

// ---------- Dashboard section (21 Dec): its three cards hold the Business analytics hub's own cards, fitted to each well ----------
{
  const row = $('[data-dsec-cards]');
  if (row) {
    once(row, () => row.classList.add('is-in'), 0.35);
    const holes = $$('[data-dsec-snip]', row);
    const fit = () => holes.forEach((h) => { const well = h.parentElement; if (!well.clientWidth) return; h.style.setProperty('--bz', '1');
      const r = h.getBoundingClientRect(); const k = Math.min((0.86 * well.clientWidth) / (r.width || 1), 1.1); h.style.setProperty('--bz', k.toFixed(3)); });
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect();
      import('./product-snips.js?v=21').then(({ SNIPS }) => { holes.forEach((h) => { h.innerHTML = SNIPS[h.dataset.dsecSnip] || '';
        $$('*', h).forEach((x) => { const t = x.textContent.trim(); if (!x.children.length && t && t.length <= 48) x.style.whiteSpace = 'nowrap'; }); });
        requestAnimationFrame(fit); });
    }, { rootMargin: '800px 0px' }).observe(row);
    addEventListener('resize', fit);
  }
}

// ---------- 2047: the paragraph reads itself (21 Dec, ref Integrated Biosciences, Shreya's pick) ----------
// The paragraph pins mid-screen for a short scroll (0.8 of a screen; 0.6 on phones) and the letters light up in
// reading order: lit letters are full ink, unread ones wait faint, with a soft edge four letters wide. It finishes at 70% of
// the pin, so the full paragraph rests on screen before it moves on; scrolling back empties it again. OPL's opening clause
// (data-key) is marked (tw-k) for styling; it is ink like the rest (21 Dec). Screen readers get the plain sentence. Reduced motion: no pin, the text shown in full, in ink.
{
  const el = $('[data-type]');
  const pin = $('[data-type-pin]');
  const key = el?.dataset.key || '';
  const text = el ? el.textContent.trim().replace(/\s+/g, ' ') : '';
  if (el && pin && !reduce) {
    let n = 0;
    const words = text.split(' ').map((w) => `<span class="tw-w">${[...w].map((ch) => `<span class="tw-c${n++ < key.replace(/\s/g, '').length ? ' tw-k' : ''}">${ch}</span>`).join('')}</span>`);
    el.innerHTML = `<span class="sr-only">${text}</span><span aria-hidden="true">${words.join(' ')}</span>`;
    el.classList.add('is-tw');
    const chars = $$('.tw-c', el);
    const read = $('.v47__read', pin);
    const N = chars.length, EDGE = 4, FLOOR = 0.16;
    let raf = 0, last = -1;
    const size = () => { // pin the block centred under the nav, or just under the nav when it is taller than the space
      const h = read.offsetHeight; const top = Math.max(88, (innerHeight - h) / 2);
      pin.style.setProperty('--read-h', `${h}px`); pin.style.setProperty('--read-top', `${Math.round(top)}px`); pin.classList.add('is-pin'); last = -1; };
    const paint = () => {
      raf = 0;
      const b = pin.getBoundingClientRect(); const top = parseFloat(pin.style.getPropertyValue('--read-top')) || 96;
      const p = clamp((top - b.top) / Math.max(1, b.height - read.offsetHeight));
      const head = Math.min(1, p / 0.7) * (N + EDGE);
      if (Math.abs(head - last) < 0.05) return;
      last = head;
      chars.forEach((c, i) => { c.style.opacity = (FLOOR + (1 - FLOOR) * clamp((head - i) / EDGE)).toFixed(3); });
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(paint); };
    size(); paint();
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', () => { size(); kick(); });
    document.fonts?.ready.then(() => { size(); kick(); });
  }
}

// ---------- 2047: the number reel follows the scroll ----------
{
  const reel = $('[data-reel]');
  if (reel && !reduce) {
    reel.classList.add('is-reel');
    const track = $('[data-reel-track]', reel);
    const n = $('[data-reel-n]', reel);
    const labels = $$('[data-reel-labels] p', reel);
    const next = $('[data-reel-next]', reel);
    const last = labels.length - 1;
    let shown = -1, ticking = false;
    const progress = () => {
      const total = reel.offsetHeight - innerHeight;
      return total > 0 ? clamp(-reel.getBoundingClientRect().top / total) : 0;
    };
    const update = () => {
      ticking = false;
      const f = progress() * last;
      const seg = Math.min(last - 1, Math.floor(f));
      const pos = seg + smooth(clamp((f - seg - 0.3) / 0.4)); // each figure holds, then rolls to the next
      track.style.setProperty('--pos', pos.toFixed(4));
      const i = Math.round(pos);
      if (i !== shown) {
        shown = i;
        n.textContent = String(i + 1).padStart(2, '0');
        labels.forEach((l, k) => l.classList.toggle('is-on', k === i));
        next.hidden = i === last;
      }
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
    next.addEventListener('click', () => {
      const total = reel.offsetHeight - innerHeight;
      const target = Math.min(last, shown + 1) / last;
      scrollTo({ top: reel.offsetTop + target * total + 2, behavior: 'smooth' });
    });
  }
}

// ---------- Feature panels (18 Dec, ref Teamway): each panel plays its three steps in turn while on screen ----------
// The active step's bar fills over --fr-dur, then the next step and its product snip come up; after the third it starts
// again. A click on a step shows it and restarts the timing. Off screen it stops. Reduced motion: no autoplay, steps by click.
// Live product cards (tools/snip-product.mjs): loaded once a live panel is near, each sized to fit its panel
let snipsP = null;
const fitLive = (el) => { const box = el.closest('.fr__cards'); if (!box || !box.clientWidth) return; el.style.setProperty('--fz', '1');
  const k = Math.min(+(el.dataset.grow || 1), (box.clientWidth - 8) / el.scrollWidth, (box.clientHeight - 16) / el.scrollHeight); /* data-grow: a card set a size up where it fits */ el.style.setProperty('--fz', k.toFixed(3)); };
const fillLive = (sec) => { if (sec.dataset.live) return; sec.dataset.live = '1';
  (snipsP ||= import('./product-snips.js?v=21')).then(({ SNIPS }) => {
    $$('[data-snip]', sec).forEach((el) => { el.innerHTML = SNIPS[el.dataset.snip] || ''; markUnits(el); });
    $$('.fr__cards', sec).forEach((box) => box.prepend(Object.assign(document.createElement('i'), { className: 'fr__shell' })));
    requestAnimationFrame(() => { $$('[data-snip]', sec).forEach(fitLive); shellSoon(sec); sec.dispatchEvent(new Event('fr:filled')); });
  }); };
// the shell takes the size of the card on show, in each view's box
const shellTo = (sec) => $$('.fr__cards', sec).forEach((box) => { const sh = $('.fr__shell', box); box.classList.toggle('is-deck', !!$('.fr__stage.is-on :is(.fr__deck, .fr__live--stack)', box)); const on = $('.fr__stage.is-on .fr__live--col', box) || $('.fr__stage.is-on .fr-snip__part', box); if (!sh || !on) return;
  const r = on.getBoundingClientRect(); if (!r.width) return; sh.style.setProperty('--sw', `${r.width}px`); sh.style.setProperty('--sh', `${r.height}px`); });
const shellSoon = (sec) => { shellTo(sec); setTimeout(() => shellTo(sec), 500); setTimeout(() => shellTo(sec), 1200); }; // again once photos and fonts settle
addEventListener('resize', () => { $$('.fr--live [data-snip]').forEach(fitLive); $$('.fr--live').forEach(shellTo); });

// ---- Loans as a flow (Shreya, 18 Dec): "user clicks Apply, changes the amount they need, clicks Continue" ----
// Each card's parts arrive one after another; then the step acts like a person using it.
const markUnits = (el) => { $$('*', el).forEach((x) => { const t = x.textContent.trim(); if (!x.children.length && t && t.length <= 48) x.style.whiteSpace = 'nowrap'; }); /* short labels stay on one line as in the hub; sentences wrap */
  const root = $('.fr-snip__part > :not(style)', el); if (!root) return; const H = root.getBoundingClientRect().height || 1;
  let units = [...root.children]; units = units.flatMap((u) => (u.children.length > 1 && u.getBoundingClientRect().height > H * 0.45 ? [...u.children] : [u]));
  units.forEach((u, i) => { u.classList.add('fr-u'); u.style.setProperty('--i', i); }); };
const leaf = (root, re) => [...root.querySelectorAll('*')].find((n) => !n.children.length && re.test(n.textContent.trim()));
const btnText = (root, t) => [...root.querySelectorAll('button, a, span')].find((n) => n.textContent.trim() === t && n.getBoundingClientRect().height > 20);
const lakhs = (n) => `₹${Math.round(n / 1e5)} Lakh`;
const emiOf = (p, rate, months) => { const r = rate / 1200; const f = (1 + r) ** months; return (p * r * f) / (f - 1); }; // as the Finance Hub
const tap = (btn, at, timers) => { if (!btn) return; timers.push(setTimeout(() => {
  const part = btn.closest('.fr-snip__part'); const z = parseFloat(getComputedStyle(btn.closest('.fr__live')).zoom) || 1;
  const a = btn.getBoundingClientRect(), b = part.getBoundingClientRect();
  const dot = Object.assign(document.createElement('i'), { className: 'fr-tap' }); dot.style.left = `${(a.left - b.left + a.width / 2) / z}px`; dot.style.top = `${(a.top - b.top + a.height / 2) / z}px`;
  part.append(dot); btn.classList.add('fr-press'); setTimeout(() => { btn.classList.remove('fr-press'); dot.remove(); }, 650); }, at)); };
const tween = (ms, f, timers, at = 0) => timers.push(setTimeout(() => { const t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / ms); f(k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }, at));
const flows = new WeakMap();
function liveFlow(sec, stage, i, dur) {
  (flows.get(sec) || []).forEach(clearTimeout); const timers = []; flows.set(sec, timers);
  const root = $('.fr-snip__part > :not(style)', stage); if (!root || reduce) return;
  const n = $$('.fr-u', stage).length; const settle = 450 + n * 70;
  if (sec.id === 'dashboard') { // the charts: figures count up, the lines draw in, the areas fill after them
    countUp(stage);
    $$('svg path, svg polyline', stage).forEach((p) => { const cs = getComputedStyle(p);
      if (cs.stroke !== 'none' && (cs.fill === 'none' || cs.fill === 'rgba(0, 0, 0, 0)') && p.getTotalLength) { const L = p.getTotalLength();
        p.style.strokeDasharray = `${L}`; p.style.strokeDashoffset = `${L}`; p.style.transition = 'none'; void p.getBoundingClientRect();
        p.style.transition = 'stroke-dashoffset 1400ms cubic-bezier(.65, 0, .35, 1) 300ms'; p.style.strokeDashoffset = '0'; }
      else { p.style.opacity = '0'; p.style.transition = 'none'; void p.getBoundingClientRect(); p.style.transition = 'opacity 700ms ease 1100ms'; p.style.opacity = ''; } });
    return;
  }
  if (sec.id === 'market') { // the businesses suggested for you -> Sundar Textiles picked -> Connect -> an enquiry, sent
    const parts = $$('.fr-snip__part', stage);
    if (i === 0) {
      const deck = stage.querySelector('.fr__deck'); deck.classList.remove('is-picked', 'is-fanned');
      timers.push(setTimeout(() => deck.classList.add('is-fanned'), 480));
      tap(leaf(root, /^Sundar Textiles/), dur - 1700, timers);
      timers.push(setTimeout(() => deck.classList.add('is-picked'), dur - 1450));
    } else if (i === 1) { // the profile; Connect is tapped, becomes "Request sent", and the hub's toast arrives
      // the hub's cloud layer belongs to its screen-wide sky; inside this card it reads as a clipped box: the card's sky stays
      $$('*', parts[0] || stage).forEach((el) => { if (/url\(/.test(getComputedStyle(el).backgroundImage)) el.style.backgroundImage = 'none';
        ['::before', '::after'].forEach((pe) => { if (/url\(/.test(getComputedStyle(el, pe).backgroundImage)) el.classList.add('fr-nopseudo'); }); });
      $$('img[src*="cloud"], img[src*="sky"]', parts[0] || stage).forEach((im) => { im.style.display = 'none'; });
      const [, btn, sent, toast] = parts; [sent, toast].forEach((p) => p && p.classList.remove('is-in')); if (btn) btn.classList.remove('is-out');
      tap(btn && btn.querySelector(':scope > :not(style)'), 1500, timers);
      timers.push(setTimeout(() => { if (btn) btn.classList.add('is-out'); if (sent) sent.classList.add('is-in'); }, 1700));
      timers.push(setTimeout(() => toast && toast.classList.add('is-in'), 2100));
    } else { // the enquiry: Send enquiry is tapped and the hub's toast confirms it
      const [sheet, toast] = parts; if (toast) toast.classList.remove('is-in');
      tap(sheet && btnText(sheet, 'Send enquiry'), 1600, timers);
      timers.push(setTimeout(() => toast && toast.classList.add('is-in'), 1900));
    }
    return;
  }
  if (sec.id === 'schemes') { // Shreya, 18 Dec: a stack of schemes, one picked, its benefits, then the delight of the estimate
    if (i === 0) { // the deck deals in and fans; the top scheme is tapped, lifts, the others fall away
      const deck = stage.querySelector('.fr__deck'); deck.classList.remove('is-picked', 'is-fanned');
      timers.push(setTimeout(() => deck.classList.add('is-fanned'), 480)); // once the step is fully in, so nothing deals see-through
      tap(leaf(root, /^Gujarat Textile Policy/), dur - 1700, timers);
      timers.push(setTimeout(() => deck.classList.add('is-picked'), dur - 1450));
    } else if (i === 1) { // the scheme: its assistance counts up, benefits arrive, Calculate estimate is tapped
      countUp(stage); tap(btnText(stage, 'Calculate estimate'), dur - 1100, timers);
    } else { // the estimate on the sky: each breakdown row arrives with its bundle, and the total counts up by it (as the hub)
      const pod = $('img[src*="podium"]', root); const pile = pod && pod.parentElement;
      const bs = pile ? [...pile.children].filter((c) => c !== pod && c.querySelector('img')) : [];
      const brk = $$('.fr-snip__part > :not(style)', stage)[1]; const rows = brk ? [...brk.children] : [];
      // less data (Shreya, 18 Dec): each row is the benefit and its amount; the working lines under the names go
      rows.forEach((r) => [...r.querySelectorAll('*')].filter((x) => !x.children.length && !/^₹[\d.,]+ (Lakh|Crore)$/.test(x.textContent.trim()) && /\d/.test(x.textContent)).forEach((x) => { x.style.display = 'none'; }));
      const fig = leaf(root, /^₹[\d.]+ (Crore|Lakh)$/);
      const parts = [60, 40, 12]; let sum = 0; // the hub's breakdown for Gujarat Textile Policy 2024, in lakh
      const fmt = (l) => (l < 100 ? `₹${Math.round(l)} Lakh` : `₹${(l / 100).toFixed(2).replace(/\.?0+$/, '')} Crore`);
      bs.forEach((b) => { b.classList.remove('fr-drop'); b.style.opacity = '0'; }); rows.forEach((r) => r.classList.add('fr-row')); rows.forEach((r) => r.classList.remove('is-in'));
      if (fig) fig.textContent = fmt(0);
      parts.forEach((p, k) => timers.push(setTimeout(() => { if (bs[k]) bs[k].classList.add('fr-drop'); if (rows[k]) rows[k].classList.add('is-in');
        const from = sum; sum += p; const to = sum; tween(520, (e) => { if (fig) fig.textContent = fmt(from + (to - from) * e); }, timers, 160); }, 600 + k * 700)));
      timers.push(setTimeout(() => rows.slice(parts.length).forEach((r) => r.classList.add('is-in')), 600 + parts.length * 700));
    }
    return;
  }
  if (i === 0) { // the SBI offer: figures count up, then Apply now is tapped
    countUp(stage); tap(btnText(root, 'Apply now'), dur - 1100, timers);
  } else if (i === 1) { // the apply sheet: the amount slides from SBI's ₹30 Lakh to ₹20 Lakh, EMI follows, then Continue
    const range = $('input[type="range"]', root), amt = $('input:not([type="range"]):not([type="checkbox"])', root);
    const lim = leaf(root, /^₹[\d.]+ Lakh$/) && [...root.querySelectorAll('*')].filter((x) => !x.children.length && /^₹[\d.]+ Lakh$/.test(x.textContent.trim())).pop();
    // the EMI sits with its "/mo" unit in one element: change only the text that holds the figure
    const emiBox = [...root.querySelectorAll('*')].filter((x) => /^₹[\d,]+\s*\/mo$/.test(x.textContent.trim())).pop();
    const emi = emiBox && (() => { const w = document.createTreeWalker(emiBox, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode())) if (/₹?[\d,]{3,}/.test(t.textContent)) return t; return null; })();
    const from = 30e5, to = 20e5, min = 1e5;
    // the money pile, as the hub draws it: a bundle on the podium for every ₹10 Lakh asked (1 to 8), centred; going down
    // lifts the top bundle off (screens/loan-application: pileCount, .amt-pile, pile-lift)
    const pod = $('img[src*="podium"]', root), pile = pod && pod.parentElement, bsrc = pile && $('img[src*="bundle"]', pile)?.getAttribute('src');
    const DX = [0, -7, 6, -4]; const pileCount = (v) => Math.min(8, Math.max(1, Math.ceil(v / 10e5)));
    const setPile = (k, anim) => { if (!pile || !bsrc) return; const bs = $$('.fr-pile__b:not(.is-leaving)', pile);
      while (bs.length < k) { const b = document.createElement('span'); const j = bs.length; b.className = `fr-pile__b${anim ? ' is-drop' : ''}`;
        b.style.cssText = `left:calc(50% - 40px + ${DX[j % 4]}px);bottom:${30 + j * 12}px`; b.innerHTML = `<img src="${bsrc}" alt="">`; pile.append(b); bs.push(b); }
      while (bs.length > k) { const b = bs.pop(); if (anim) { b.classList.add('is-leaving'); setTimeout(() => b.remove(), 300); } else b.remove(); } };
    if (pile) { pile.classList.add('fr-pile'); [...pile.children].forEach((c) => { if (c !== pod) c.remove(); }); pod.classList.add('fr-pile__pod'); setPile(pileCount(from), false); }
    const paint = (v) => { if (range) { range.value = String(v); range.style.setProperty('--p', `${((v - min) / (from - min)) * 100}%`); }
      if (amt) amt.value = v.toLocaleString('en-IN'); setPile(pileCount(v), true); if (lim) lim.textContent = lakhs(v); if (emi) emi.textContent = emi.textContent.replace(/[\d,]{3,}/, Math.round(emiOf(v, 10.1, 36)).toLocaleString('en-IN')); };
    paint(from);
    tween(1300, (k) => paint(Math.round((from - (from - to) * k) / 1e5) * 1e5), timers, settle + 200);
    tap(btnText(root, 'Continue'), dur - 1100, timers);
  }
}
// figures count up the way the hub counts them: the first number in the text runs from 0, prefix and unit stay
const countUp = (stage) => { if (reduce) return; [...$$('[data-count]', stage), ...$$('.fr__live *', stage).filter((x) => !x.children.length && /^₹[\d,.]+( Lakh| Crore)?$|^[\d.]+%$/.test(x.textContent.trim()) && parseFloat(getComputedStyle(x).fontSize) >= 18)].forEach((el) => {
  const txt = el.dataset.txt || (el.dataset.txt = el.textContent); const m = txt.match(/[\d.,]+/); if (!m) return;
  const to = parseFloat(m[0].replace(/,/g, '')); const dec = (m[0].split('.')[1] || '').length; const t0 = performance.now();
  const tick = (t) => { const k = Math.min(1, (t - t0) / 900); const v = to * (1 - (1 - k) ** 3);
    el.textContent = txt.replace(m[0], v.toLocaleString('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec })); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick); }); };
$$('.fr--live').forEach((sec) => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { fillLive(sec); o.disconnect(); } }, { rootMargin: '800px 0px' }).observe(sec));

$$('[data-fr]').forEach((sec) => {
  const steps = $$('[data-fr-step]', sec), stages = $$('[data-fr-stage]', sec), snip = $('.fr__snip', sec);
  const DUR = 4800;
  const N = steps.length || new Set(stages.map((st) => st.dataset.frStage)).size; // a panel with no steps still plays its stages
  let at = 0, timer = 0, visible = false;
  const show = (i) => {
    at = i;
    steps.forEach((b, k) => { b.classList.toggle('is-on', k === i); b.setAttribute('aria-current', k === i ? 'step' : 'false'); });
    stages.forEach((st) => st.classList.toggle('is-on', +st.dataset.frStage === i)); // one set in the browser window, one in the phone
    if (sec.classList.contains('fr--live')) { shellSoon(sec); stages.filter((st) => +st.dataset.frStage === i).forEach((st) => liveFlow(sec, st, i, DUR)); }
    const bar = $('.fr__bar', steps[i]); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; }
    $$('.fr__shot--2', sec).forEach((im) => { im.style.animation = 'none'; void im.offsetWidth; im.style.animation = ''; });
    if (snip && !reduce) { snip.classList.remove('is-shine'); void snip.offsetWidth; snip.classList.add('is-shine'); }
  };
  const play = () => { clearInterval(timer); if (reduce || !visible || N < 2) return; /* one card: nothing to cycle */ sec.classList.add('is-playing'); timer = setInterval(() => show((at + 1) % N), DUR); };
  steps.forEach((b, i) => b.addEventListener('click', () => { show(i); play(); }));
  sec.addEventListener('fr:filled', () => show(at)); // the cards arrived: run the step on show again with them
  show(0);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { sec.classList.add('is-in'); show(at); play(); } else { clearInterval(timer); sec.classList.remove('is-playing'); }
  }, { threshold: 0.35 }).observe(sec);
});


// ---------- Loans: one offer settles into a row of three ----------
{
  const row = $('[data-lrow]');
  once(row, () => {
    row.classList.add('is-in');
    setTimeout(() => {
      $$('[data-up]', row).forEach((s) => count(s, Number(s.dataset.up), (v) => String(Math.round(v))));
      count($('.lcard__figs .fig', row), 48e5, (v) => lakh(Math.round(v / 1e5) * 1e5), 1300);
    }, reduce ? 0 : 500);
  });
}

// ---------- Subsidies: a live grid of the search working ----------
{
  const ask = $('[data-ask]');
  if (ask) {
    const opts = $$('.qopt', ask);
    const go = $('.qcard__go', ask);
    let k = 0;
    loop(ask, {
      reset: () => { opts.forEach((o) => o.classList.remove('is-on')); go.classList.remove('is-press', 'is-ready'); },
      play: (at) => {
        const pick = opts[k++ % opts.length];
        at(700, () => pick.classList.add('is-on'));
        at(1100, () => go.classList.add('is-ready'));
        at(2000, () => go.classList.add('is-press'));
        at(2180, () => go.classList.remove('is-press'));
      },
      end: () => { opts[0].classList.add('is-on'); go.classList.add('is-ready'); },
    }, { period: 4200, lag: 0 });
  }
  const m = $('[data-matches]');
  if (m) {
    const num = $('[data-n]', m);
    loop(m, {
      reset: () => { m.classList.remove('is-in'); num._count++; num.textContent = '0'; },
      play: (at) => {
        at(300, () => m.classList.add('is-in'));
        at(300, () => count(num, 8, (v) => String(Math.round(v)), 1000));
      },
      end: () => { m.classList.add('is-in'); num.textContent = '8'; },
    }, { period: 5200, lag: 900 });
  }
  const swap = $('[data-tile="swap"] .scard');
  if (swap && !reduce) {
    const S = [
      ['photo-lean.jpg', 'MSME Competitive Lean Scheme', '₹2.4 Lakh'],
      ['photo-zed.jpg', 'ZED Certification Scheme', '₹5 Lakh'],
    ];
    let i = 0, every;
    const flip = () => {
      swap.classList.add('is-flip');
      setTimeout(() => {
        i = (i + 1) % S.length;
        $('.scard__photo', swap).src = `../loan-application/img/sub/${S[i][0]}`;
        $('.scard__name', swap).textContent = S[i][1];
        $('.scard__fig', swap).textContent = S[i][2];
        swap.classList.remove('is-flip');
      }, 450);
    };
    new IntersectionObserver(([e]) => { clearInterval(every); if (e.isIntersecting) every = setInterval(flip, 3000); }, { threshold: 0.4 }).observe(swap);
  }
}

// ---------- Dashboard: the heading nearest the middle of the screen picks the panel's state ----------
{
  const dash = $('[data-dash]');
  if (dash) {
    const texts = $$('[data-step]', dash);
    const states = $$('[data-state]', dash);
    const set = (i) => {
      texts.forEach((t, k) => t.classList.toggle('is-on', k === i));
      states.forEach((s, k) => s.classList.toggle('is-on', k === i));
    };
    set(0);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) set(Number(e.target.dataset.step)); });
    }, { rootMargin: '-45% 0px -45% 0px' });
    texts.forEach((t) => io.observe(t));
    // the revenue figure counts each time its state comes up
    const glance = $('[data-state="1"]', dash);
    const fig = $('.gcard .figure', glance);
    new MutationObserver(() => {
      if (glance.classList.contains('is-on')) count(fig, 4.2, (v) => `₹${v.toFixed(1)} crore`, 1100);
    }).observe(glance, { attributes: true, attributeFilter: ['class'] });
  }
}

// ---------- Buyers and suppliers: your profile, a line to the best match, the cards deal in ----------
{
  const mk = $('[data-market]');
  if (mk) {
    once(mk, () => mk.classList.add('is-in'), 0.25);
    const best = $('.mcard.is-best', mk);
    loop(best, {
      reset: () => best.classList.remove('is-sent'),
      play: (at) => at(2200, () => best.classList.add('is-sent')),
      end: () => {},
    }, { period: 5000, lag: 1800 });
  }
}

// ---------- Trust: a live consent log, permissions you can revoke, shareholders in colour ----------
{
  const log = $('[data-log]');
  const KIND = {
    share: ['check-circle', 'is-share'],
    revoke: ['forbidden-circle', 'is-revoke'],
    view: ['eye', 'is-view'],
  };
  const POOL = [
    ['share', 'GST returns shared with SIDBI'],
    ['view', 'ITR viewed by Bank of Baroda'],
    ['revoke', 'Bank statements access revoked for HDFC Bank'],
    ['share', 'Bank statements shared with State Bank of India'],
    ['view', 'GST returns viewed by SIDBI'],
    ['revoke', 'ITR access expired for Axis Bank'],
  ];
  let clock = 10 * 60 + 36, p = 0;
  const time = () => `${String(Math.floor(clock / 60)).padStart(2, '0')}:${String(clock % 60).padStart(2, '0')}`;
  const add = ([kind, text], fresh = true) => {
    clock += 1 + (p % 3);
    const li = document.createElement('li');
    if (fresh) li.className = 'is-new';
    li.innerHTML = `<span class="tlog__ic ${KIND[kind][1]}">${icon(KIND[kind][0], 16)}</span><span class="tlog__t"><b>${text}</b><span>Today, ${time()}</span></span>`;
    log.prepend(li);
    while (log.children.length > 5) log.lastElementChild.remove();
  };
  if (log) {
    for (let i = 0; i < 4; i++) add(POOL[p++ % POOL.length], false);
    let every;
    if (!reduce) {
      new IntersectionObserver(([e]) => {
        clearInterval(every);
        if (e.isIntersecting) every = setInterval(() => add(POOL[p++ % POOL.length]), 1800);
      }, { threshold: 0.4 }).observe(log);
    }
  }
  // Revoke is a real control: it changes the status and writes to the log.
  $$('[data-perms] li').forEach((li) => {
    const btn = $('[data-revoke]', li);
    if (!btn) return;
    const status = $('[data-status]', li);
    const was = status.textContent;
    const doc = li.dataset.doc;
    btn.addEventListener('click', () => {
      const revoked = li.classList.toggle('is-revoked');
      status.textContent = revoked ? 'Revoked for all lenders' : was;
      btn.textContent = revoked ? 'Undo' : 'Revoke';
      btn.setAttribute('aria-label', revoked ? `Undo revoking ${doc}` : `Revoke ${doc}`);
      if (log) add(revoked ? ['revoke', `${doc} access revoked for all lenders`] : ['share', `${doc} access restored`]);
    });
    btn.setAttribute('aria-label', `Revoke ${doc}`);
  });
  const shw = $('[data-shw]');
  $$('li img', shw).forEach((img, i) => img.style.setProperty('--i', i));
  once(shw, () => shw.classList.add('is-in'), 0.35);
}

// ---------- Closing: lender discs orbit the BMR badge; the pill names who has which document ----------
{
  const orb = $('[data-orbit]');
  if (orb) {
    const discs = $$('.orb__disc', orb);
    const text = $('[data-orbit-text]', orb);
    const STATES = [
      'GST returns shared with SIDBI',
      'ITR shared with HDFC Bank',
      'Bank statements shared with Bank of Baroda',
      'GST returns shared with State Bank of India',
      'ITR shared with Axis Bank',
    ];
    // slots round the hub: the first is the one in focus (front, largest)
    const SLOTS = [[50, 94, 1.25], [10, 62, 0.9], [22, 12, 0.75], [78, 12, 0.75], [90, 62, 0.9]];
    let at = 0, every;
    const lay = () => {
      discs.forEach((d, i) => {
        const [x, y, s] = SLOTS[(i - at + discs.length) % discs.length];
        d.style.setProperty('--x', `${x}%`); d.style.setProperty('--y', `${y}%`); d.style.setProperty('--s', s);
        d.classList.toggle('is-focus', (i - at + discs.length) % discs.length === 0);
      });
    };
    const step = () => {
      at = (at + 1) % discs.length;
      lay();
      text.classList.add('is-out');
      setTimeout(() => { text.textContent = STATES[at]; text.classList.remove('is-out'); }, 300);
    };
    lay();
    if (!reduce) new IntersectionObserver(([e]) => { clearInterval(every); if (e.isIntersecting) every = setInterval(step, 2200); }, { threshold: 0.3 }).observe(orb);
  }
}

// ---------- Hero (18 Dec, Shreya's frame 1548:46579): one white pill keeps switching between three promises ----------
// Ref: Notion's word pill (2.5 s a line; the label's width morphs over 300ms on cubic-bezier(.86,0,.07,1)). Lines and icons
// are hers (the pill plus the two she set beside the frame); each links to its section. Reduced motion: loans, still.
{
  const pill = $('[data-pill]');
  const w = $('[data-pill-w]');
  const m = $('[data-pill-m]');
  const ic = $('[data-pill-ic]');
  if (pill && w && m && ic) {
    const STEPS = [
      ['Explore Loans from Public & Private Banks', 'banknote', '#loans'],
      ['Discover Government Subsidies', 'hand-stars', '#schemes'],
      ['Connect with Buyers & Suppliers', 'global', '#market'],
    ];
    const esc = (t) => t.replace(/&/g, '&amp;');
    const words = (t, cls = '') => t.split(' ').map((x, i, a) => `<span class="${cls}" style="--i:${i}">${esc(x)}${i < a.length - 1 ? ' ' : ''}</span>`).join('');
    // phones: the longest line needs two lines, so the pill wraps and the width morph is off
    const narrow = matchMedia('(max-width: 720px)');
    const fit = (t) => { if (narrow.matches) { w.style.width = ''; return; } m.textContent = t; w.style.width = `${m.offsetWidth}px`; };
    let cur = 0;
    const show = (i) => {
      if (i === cur) return;
      cur = i;
      const [label, name, href] = STEPS[i];
      const old = $$('span', w);
      old.forEach((x) => x.classList.add('is-out'));
      ic.classList.add('is-out');
      pill.href = href;
      fit(label);
      setTimeout(() => {
        w.innerHTML = words(label, 'is-pre');
        ic.innerHTML = icon(name, 24);
        void w.offsetWidth;
        $$('span', w).forEach((x) => x.classList.remove('is-pre'));
        ic.classList.remove('is-out');
      }, 200 + old.length * 12);
    };
    w.innerHTML = words(STEPS[0][0]);
    const settle = () => fit(STEPS[cur][0]);
    if (document.fonts) document.fonts.ready.then(settle); else settle();
    addEventListener('resize', settle);
    if (!reduce) {
      // keeps switching, as in Notion (2.5 s a line), but only while the hero is on screen
      const HOLD = 2500;
      let timer = 0;
      const start = () => { clearInterval(timer); timer = setInterval(() => show((cur + 1) % STEPS.length), HOLD); };
      new IntersectionObserver(([e]) => { if (e.isIntersecting) start(); else clearInterval(timer); }, { threshold: 0.2 }).observe($('.lp-hero'));
      document.addEventListener('visibilitychange', () => { if (document.hidden) clearInterval(timer); else start(); });
    }
  }
}

// ---------- Hero stage: her frame's 1440 design space, zoomed to the viewport (window and cards keep their places) ----------
{
  const stage = $('[data-stage]');
  if (stage) {
    const fitStage = () => {
      const vw = document.documentElement.clientWidth;
      const full = vw > 1080; // tablets show the window alone
      const z = full ? Math.min(1, vw / 1440) : Math.min(1, (vw - 48) / 980);
      stage.style.setProperty('--hz', z.toFixed(4));
    };
    fitStage();
    addEventListener('resize', fitStage);
  }
}

// ---------- Hero screen: sunk in the landscape and tilted back; scrolling lifts it to face front (Shreya, 18 Dec) ----------
// Ref: Fora (product set into a landscape, near ground in front). --lp eases toward the scroll target, so the lift feels
// soft rather than glued to the wheel. Reduced motion: CSS holds it at the front-facing pose.
{
  const lift = $('[data-lift]');
  const hero = $('.lp-hero');
  if (lift && hero && !reduce) {
    let now = 0, goal = 0, raf = 0;
    const target = () => easeOut(clamp(scrollY / (innerHeight * 0.5)));
    const tick = () => {
      now += (goal - now) * 0.12;
      if (Math.abs(goal - now) < 0.001) now = goal;
      hero.style.setProperty('--lp', now.toFixed(4));
      raf = now === goal ? 0 : requestAnimationFrame(tick);
    };
    const kick = () => { goal = target(); if (!raf) raf = requestAnimationFrame(tick); };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick);
    kick();
  }
}

// ---------- Trust (17 Dec): the figure under the pointer comes forward (ref: Stripe stat row) ----------
{
  const row = $('[data-tstat]');
  if (row) {
    const items = $$('li', row);
    items.forEach((li, k) => {
      li.style.setProperty('--k', k);
      li.addEventListener('pointerenter', () => { row.classList.add('is-hover'); items.forEach((x) => x.classList.toggle('is-on', x === li)); row.style.setProperty('--at', k); });
    });
    row.addEventListener('pointerleave', () => { row.classList.remove('is-hover'); items.forEach((x) => x.classList.remove('is-on')); row.style.setProperty('--at', 0); });
    once(row, () => row.classList.add('is-in'), 0.35);
  }
}

// ---------- Close (17 Dec): product cards fan out from behind the statement as you arrive (ref: INK Games) ----------
{
  const fan = $('[data-fan]');
  if (fan) {
    const cards = $$('.cfan__card', fan);
    const v = (el, n) => parseFloat(getComputedStyle(el).getPropertyValue(n)) || 0;
    const spec = cards.map((c) => ({ fx: v(c, '--fx'), fy: v(c, '--fy'), fr: v(c, '--fr') }));
    let px = 0, py = 0, cx = 0, cy = 0, ticking = false;
    const lay = () => {
      ticking = false;
      const r = fan.getBoundingClientRect();
      const e = reduce ? 1 : easeOut(clamp((innerHeight - r.top) / (innerHeight * 0.85)));
      const phone = innerWidth <= 820;
      const dx = phone ? Math.min(56, innerWidth * 0.13) : Math.min(480, innerWidth * 0.34);
      const dy = phone ? 0 : Math.min(190, innerHeight * 0.22);
      cx += (px - cx) * 0.12; cy += (py - cy) * 0.12;
      cards.forEach((c, i) => {
        const s = spec[i], depth = 10 + 6 * (i % 2);
        c.style.transform = `translate(${(s.fx * dx * e + cx * depth).toFixed(1)}px, ${(s.fy * dy * e + cy * depth).toFixed(1)}px) rotate(${(s.fr * e).toFixed(2)}deg) scale(${(0.7 + 0.22 * e).toFixed(3)})`;
        c.style.opacity = clamp(e * 1.6).toFixed(3);
      });
      if (Math.abs(px - cx) > 0.002 || Math.abs(py - cy) > 0.002) kick();
    };
    const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(lay); } };
    addEventListener('scroll', kick, { passive: true });
    addEventListener('resize', kick);
    if (!reduce) {
      fan.addEventListener('pointermove', (ev) => { const r = fan.getBoundingClientRect(); px = (ev.clientX - r.left) / r.width - 0.5; py = (ev.clientY - r.top) / r.height - 0.5; kick(); });
      fan.addEventListener('pointerleave', () => { px = 0; py = 0; kick(); });
    }
    lay();
  }
}
