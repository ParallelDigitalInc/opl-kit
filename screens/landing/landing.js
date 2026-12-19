// MSME47 landing page behaviour.
// Motion rules: the hero enters once on load; each section has at most one moment, triggered when it comes into view;
// loops run only while on screen; everything rests in its final state under reduced motion.
import { icon } from '../../js/icons.js';
import { CARDS, TODOS, todoCard, sentHTML } from './cards.js';
import { paintSky } from './sky.js';
import { mountRank } from './bmr.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// Solar Linear "Hamburger Menu" (not in the kit's generated set yet).
const HAMBURGER = '<svg class="icon" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 7H4M20 12H4M20 17H4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

// ---------- Icons ----------
$$('[data-icon]').forEach((el) => {
  const name = el.dataset.icon;
  el.outerHTML = name === 'hamburger' ? HAMBURGER : icon(name, Number(el.dataset.size || 20));
});

// ---------- Live product cards (cards.js): the product's own markup in place of screenshots ----------
$$('[data-card]').forEach((el) => { el.innerHTML = CARDS[el.dataset.card](); });
// the desktop window draws a 1280px-wide product at whatever width the window has
const win = $('.lp-window');
if (win) new ResizeObserver(([e]) => win.style.setProperty('--dz', (e.contentRect.width / 1280).toFixed(4))).observe(win);

// ---------- Clouds: drawn in code (sky.js) ----------
paintSky();
document.querySelectorAll("[data-rank]").forEach(mountRank);

// ---------- Hero headline: word-by-word rise ----------
$$('[data-words]').forEach((h) => {
  // lines (.l) keep their own break; words rise one after another across lines
  const lines = h.querySelector('.l') ? $$('.l', h) : [h];
  h.setAttribute('aria-label', h.textContent.trim().replace(/\s+/g, ' '));
  let i = 0;
  lines.forEach((line) => {
    const words = line.textContent.trim().split(/\s+/);
    line.innerHTML = words.map((w) => `<span class="w" aria-hidden="true"><span style="--i:${i++}">${w}</span></span>`).join(' ');
  });
});

// ---------- Hero: the 1440 frame scales down between 1081 and 1439 ----------
const fitHero = () => document.documentElement.style.setProperty('--hz', Math.min(1, innerWidth / 1440).toFixed(4));
fitHero(); addEventListener('resize', fitHero, { passive: true });

// ---------- Nav: clear over the hero sky, a soft lift once the page scrolls under it ----------
const nav = $('#nav');
const lift = () => nav.classList.toggle('is-scrolled', scrollY > 40);
lift(); addEventListener('scroll', lift, { passive: true });

// ---------- Nav: text size, menu, shadow on scroll ----------
$$('.lp-size button').forEach((b) => b.addEventListener('click', () => {
  $$('.lp-size button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  document.body.dataset.text = b.dataset.size;
}));
const menuBtn = $('.lp-nav__menu');
const menu = $('#menu');
menuBtn.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') !== 'true';
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menu.hidden = !open;
});
$$('a', menu).forEach((a) => a.addEventListener('click', () => { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }));

// ---------- Moments: once, when the object comes into view ----------
const moments = {
  numbers(el) { $$('[data-count]', el).forEach(odometer); },
};
const seen = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    moments[e.target.dataset.moment]?.(e.target);
    seen.unobserve(e.target);
  });
}, { threshold: 0.3 });
$$('[data-moment]').forEach((el) => seen.observe(el));

// Odometer: each digit rolls to its value (DesignBookmark "Odometer").
function odometer(el) {
  const value = el.dataset.count;
  const sfx = el.dataset.suffix || '';
  el.setAttribute('aria-label', `${value}${sfx}`);
  el.innerHTML = [...value].map((d, k) => `<span class="d" aria-hidden="true"><i>${d}</i><span style="--k:${k}">${'0123456789'.split('').map((n) => `<span>${n}</span>`).join('')}</span></span>`).join('')
    + (sfx ? `<span class="sfx" aria-hidden="true">${sfx.trim()}</span>` : '');
  const cols = $$('.d > span', el);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    [...value].forEach((d, k) => { cols[k].style.transform = `translateY(-${Number(d)}em)`; });
  }));
}

// ---------- Loops that run only while visible ----------
function whileVisible(el, start, stop) {
  if (reduce) return;
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.4 }).observe(el);
}
// ---------- Live cards: what each one does while it is on screen (the product's own behaviour) ----------
const lakhOf = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
function countUp(el, to, fmt, ms = 1100) {
  if (reduce) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const tick = (t) => { const p = Math.min(1, (t - t0) / ms); el.textContent = fmt(to * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const arrive = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (!e.isIntersecting) return;
  const pc = e.target; pc.classList.add('is-live'); arrive.unobserve(pc);
  const fig = $('.hslide__fig', pc); if (fig) countUp(fig, 50e5, (n) => lakhOf(Math.round(n / 1e5) * 1e5));
  const cr = $('.figure i', pc); if (cr) countUp(cr, 12, (n) => String(Math.round(n)));
  // hero window: the rank counts down to 2 as the badge fills with colour (the BMR moment, in short)
  const rank = $('.dh-bmr__badge .num b', pc);
  if (rank && !reduce) { let n = 10; rank.textContent = n; const t = setInterval(() => { rank.textContent = --n; if (n <= 2) clearInterval(t); }, 110); }
}), { threshold: 0.4 });
$$('.pc').forEach((pc) => arrive.observe(pc));

// Finance Hub hero: the front lender card drops away and the next comes forward (app.js home stack)
$$('.pc [data-cycle]').forEach((box) => {
  let order = [...box.children].map((_, j) => j); let timer;
  const step = () => {
    const items = [...box.children];
    items[order[0]].dataset.pos = 'leave'; order.push(order.shift());
    items[order[0]].dataset.pos = 'front'; items[order[1]].dataset.pos = 'back';
    const gone = items[order[order.length - 1]];
    setTimeout(() => { gone.classList.add('is-instant'); gone.dataset.pos = 'queue'; void gone.offsetWidth; gone.classList.remove('is-instant'); }, 700);
  };
  whileVisible(box, () => { timer = setInterval(step, 2600); }, () => clearInterval(timer));
});

// To-dos by AI Mitra: Send to CA presses, the tick draws, the card flies off and tucks in at the back (BMR home)
$$('.pc [data-todos]').forEach((stack) => {
  const cards = TODOS.map((_, i) => $(`.tc[data-i="${i}"]`, stack));
  let order = [0, 1, 2]; let timer;
  const layout = () => order.forEach((ci, pos) => { cards[ci].dataset.pos = pos; });
  const step = () => {
    const ci = order[0]; const el = cards[ci]; const t = TODOS[ci];
    const send = $('.send', el); send.classList.add('is-press');
    setTimeout(() => {
      send.outerHTML = sentHTML(t.urgent); el.classList.add('sent'); $('.due', el).textContent = 'Sent to CA';
      setTimeout(() => {
        el.classList.add('out-r'); order.push(order.shift()); order.slice(0, 2).forEach((c, pos) => { cards[c].dataset.pos = pos; });
        setTimeout(() => {
          el.classList.add('instant'); el.classList.remove('out-r', 'sent'); el.innerHTML = todoCard(t);
          el.dataset.pos = 2; void el.offsetWidth; el.classList.remove('instant'); layout();
        }, 380);
      }, 950);
    }, 180);
  };
  whileVisible(stack, () => { timer = setInterval(step, 3600); }, () => clearInterval(timer));
});

// Offer card: Compare ticks on, then off again
$$('.pc .lcard').forEach((card) => {
  const box = $('.check input', card); let timer;
  whileVisible(card, () => { timer = setInterval(() => { box.checked = !box.checked; card.classList.toggle('is-picked', box.checked); }, 2400); }, () => clearInterval(timer));
});

// ---------- BMR: "Ask AI Mitra" opens a small chat that streams its answer ----------
let streamTimer;
function stream(el) {
  const full = el.dataset.stream;
  clearInterval(streamTimer);
  if (reduce) { el.textContent = full; return; }
  const words = full.split(' ');
  let i = 0;
  el.textContent = '';
  el.classList.add('is-streaming');
  setTimeout(() => {
    streamTimer = setInterval(() => {
      el.textContent = words.slice(0, ++i).join(' ');
      if (i >= words.length) { clearInterval(streamTimer); el.classList.remove('is-streaming'); }
    }, 70);
  }, 350);
}
const pop = $('#mitra-pop');
if (pop) $$('[data-mitra]').forEach((b) => b.addEventListener('click', () => {
  pop.hidden = false;
  pop.closest('.lp-bmr__stage').classList.add('has-pop');
  pop.style.animation = 'none';
  void pop.offsetWidth;
  pop.style.animation = '';
  stream($('.mitra-a__text', pop));
}));

// ---------- Hero horizon video: plays on its loop; rests on its poster under reduced motion ----------
const horizon = $('video.hs-horizon');
if (horizon && !reduce) horizon.play().catch(() => {});

// ---------- Hero sky: layers drift at their own depth as you scroll ----------
// Positive depth lags behind (sky, clouds, objects on clouds); negative runs ahead (cards, the cloud bank rising over the phone).
const layers = $$('.lp-hero [data-depth]');
if (!reduce && layers.length) {
  const hero = $('.lp-hero');
  let ticking = false;
  const drift = () => {
    ticking = false;
    const y = Math.min(scrollY, hero.offsetHeight);
    layers.forEach((l) => { l.style.translate = `0 ${(y * Number(l.dataset.depth)).toFixed(1)}px`; });
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(drift); } }, { passive: true });
  drift();
}

// ---------- Mobile: sticky CTA, from the moment the hero's own buttons scroll away; hidden at the closing CTA and the footer ----------
const dock = $('#dock');
const close = $('#start');
let heroShown = true, closeShown = false, footShown = false, bmrShown = false;
const setDock = () => {
  const on = !heroShown && !closeShown && !footShown && !bmrShown;
  dock.classList.toggle('is-on', on);
  dock.setAttribute('aria-hidden', String(!on));
  $('a', dock).tabIndex = on ? 0 : -1;
};
setDock();
const heroActs = $('.hx-actions');
if (heroActs) new IntersectionObserver(([e]) => { heroShown = e.isIntersecting || e.boundingClientRect.top > 0; setDock(); }).observe(heroActs);
else heroShown = false;
if (close) new IntersectionObserver(([e]) => { closeShown = e.isIntersecting; setDock(); }, { threshold: 0.2 }).observe(close); // the About page has no closing section
new IntersectionObserver(([e]) => { footShown = e.isIntersecting; setDock(); }).observe($('.lp-foot'));
// the pinned BMR section carries its own CTA at the bottom of the screen, so the dock steps aside there
// the BMR section's own button (20 Dec): the dock steps aside so two dark buttons never stack
const bmpClose = $('.bmp__close');
if (bmpClose) new IntersectionObserver(([e]) => { bmrShown = e.isIntersecting; setDock(); }).observe(bmpClose);
const bms = $('[data-bms]');
if (bms) new IntersectionObserver(([e]) => { bmrShown = e.isIntersecting && e.intersectionRect.height > innerHeight * 0.6; setDock(); }, { threshold: [0, 0.05, 0.1, 0.2, 0.4, 0.6, 0.8, 1] }).observe(bms);
