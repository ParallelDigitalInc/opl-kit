// MSME47 landing page behaviour.
// Motion rules: the hero enters once on load; each section has at most one moment, triggered when it comes into view;
// loops run only while on screen; everything rests in its final state under reduced motion.
import { icon } from '../../js/icons.js';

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

// ---------- Hero headline: word-by-word rise ----------
$$('[data-words]').forEach((h) => {
  const words = h.textContent.trim().split(/\s+/);
  h.setAttribute('aria-label', h.textContent.trim());
  h.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
});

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
// Buyer card: Connect -> Request sent -> back again (DesignBookmark "Loading to success").
const buyer = $('.buyer');
if (buyer) {
  let timer;
  whileVisible(buyer, () => {
    clearInterval(timer);
    timer = setInterval(() => buyer.classList.toggle('is-sent'), 2600);
  }, () => clearInterval(timer));
  if (reduce) buyer.classList.add('is-sent');
}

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
$$('[data-mitra]').forEach((b) => b.addEventListener('click', () => {
  pop.hidden = false;
  pop.closest('.lp-bmr__stage').classList.add('has-pop');
  pop.style.animation = 'none';
  void pop.offsetWidth;
  pop.style.animation = '';
  stream($('.mitra-a__text', pop));
}));

// ---------- Schemes: one-question match ----------
const quiz = $('#quiz');
if (quiz) {
  const go = $('[type="submit"]', quiz);
  const first = $('[data-step="1"]', quiz);
  const done = $('[data-step="done"]', quiz);
  quiz.addEventListener('change', () => { go.disabled = !quiz.kind.value; });
  quiz.addEventListener('submit', (e) => {
    e.preventDefault();
    $('[data-kind]', quiz).textContent = quiz.kind.value;
    first.hidden = true;
    done.hidden = false;
    done.classList.add('is-on');
    $('a', done).focus({ preventScroll: true });
  });
  $('[data-again]', quiz).addEventListener('click', () => {
    quiz.reset();
    go.disabled = true;
    done.hidden = true;
    first.hidden = false;
  });
}

// ---------- Mobile: sticky CTA once the hero has scrolled away ----------
const dock = $('#dock');
const hero = $('.lp-hero');
const close = $('#start');
let heroGone = false, closeShown = false;
const setDock = () => {
  const on = heroGone && !closeShown;
  dock.classList.toggle('is-on', on);
  dock.setAttribute('aria-hidden', String(!on));
  $('a', dock).tabIndex = on ? 0 : -1;
};
new IntersectionObserver(([e]) => { heroGone = !e.isIntersecting; setDock(); }, { threshold: 0.05 }).observe(hero);
new IntersectionObserver(([e]) => { closeShown = e.isIntersecting; setDock(); }, { threshold: 0.2 }).observe(close);
