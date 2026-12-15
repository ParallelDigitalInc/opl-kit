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
  steps(el) { typeInto($('[data-type]', el)); setTimeout(() => { const c = $('.mini-consent__input', el); if (c) c.checked = true; }, reduce ? 0 : 1300); },
};
const seen = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    moments[e.target.dataset.moment]?.(e.target);
    seen.unobserve(e.target);
  });
}, { threshold: 0.35 });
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

// Typed value (GST number) for the "Verify" step.
function typeInto(el) {
  if (!el) return;
  const text = el.dataset.type;
  if (reduce) { el.textContent = text; return; }
  let i = 0;
  const t = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(t); }, 55);
}

// ---------- Loops that run only while visible ----------
function whileVisible(el, start, stop) {
  if (reduce) return;
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.4 }).observe(el);
}
// Buyer card: Connect -> Request sent -> reset (DesignBookmark "Loading to success").
const buyer = $('.buyer');
if (buyer) {
  let timer;
  whileVisible(buyer, () => {
    clearInterval(timer);
    timer = setInterval(() => buyer.classList.toggle('is-sent'), 2600);
  }, () => clearInterval(timer));
  if (reduce) buyer.classList.add('is-sent');
}

// ---------- Product tour: tab pill with a sliding indicator ----------
const tablist = $('.lp-pills');
const tabsEls = $$('[role="tab"]', tablist);
const ind = $('.lp-pills__ind', tablist);
const screens = $$('.app--tour');
function placeIndicator(tab) {
  ind.style.setProperty('--x', `${tab.offsetLeft}px`);
  ind.style.setProperty('--w', `${tab.offsetWidth}px`);
}
function selectTab(tab, focus) {
  tabsEls.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  });
  const id = tab.id.replace('t-', '');
  screens.forEach((s) => s.classList.toggle('is-on', s.dataset.screen === id));
  placeIndicator(tab);
  if (focus) tab.focus();
  tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  if (id === 'mitra') stream($('.mitra-a__text'));
}
tabsEls.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t));
  t.addEventListener('keydown', (e) => {
    const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (k) { e.preventDefault(); selectTab(tabsEls[(i + k + tabsEls.length) % tabsEls.length], true); }
    if (e.key === 'Home') { e.preventDefault(); selectTab(tabsEls[0], true); }
    if (e.key === 'End') { e.preventDefault(); selectTab(tabsEls.at(-1), true); }
  });
});
const firstTab = tabsEls.find((t) => t.getAttribute('aria-selected') === 'true');
document.fonts.ready.then(() => placeIndicator(firstTab));
addEventListener('resize', () => placeIndicator(tabsEls.find((t) => t.getAttribute('aria-selected') === 'true')));

// AI Mitra answer streams in word by word (DesignBookmark "Streaming reply").
let streamTimer;
function stream(el) {
  const full = el.dataset.stream;
  const card = el.closest('.mitra-a');
  clearInterval(streamTimer);
  card.classList.remove('is-done');
  if (reduce) { el.textContent = full; card.classList.add('is-done'); return; }
  const words = full.split(' ');
  let i = 0;
  el.textContent = '';
  el.classList.add('is-streaming');
  setTimeout(() => {
    streamTimer = setInterval(() => {
      el.textContent = words.slice(0, ++i).join(' ');
      if (i >= words.length) { clearInterval(streamTimer); el.classList.remove('is-streaming'); card.classList.add('is-done'); }
    }, 70);
  }, 450);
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
