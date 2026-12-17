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

// ---------- Who it's for: chips rise one by one as the row arrives ----------
$$('[data-faces] .fchip').forEach((c, i) => c.style.setProperty('--i', i));
once($('[data-faces]'), () => $('[data-faces]').classList.add('is-in'), 0.25);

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

// ---------- Hero (18 Dec): the pill cycles OPL's four promises once, the matching card comes out beside the screen ----------
// Ref: Notion's word pill (2.5s hold, label width morphs over 300ms on cubic-bezier(.86,0,.07,1)). One pass, resting on
// business health; it runs again when the hero comes back into view. Reduced motion: the first promise, still.
{
  const pill = $('[data-pill]');
  const w = $('[data-pill-w]');
  const m = $('[data-pill-m]');
  const stage = $('.hx-stage');
  if (pill && w && m && stage) {
    const STEPS = [
      ['health', 'Assess your business health', 'var(--colorScheme-tertiary)'],
      ['loans', 'Explore loan options', 'var(--colorScheme-primary)'],
      ['subsidies', 'Discover government subsidies', 'var(--appColors-warning)'],
      ['capital', 'Access capital and trusted networks', 'var(--appColors-success)'],
    ];
    const words = (t, cls = '') => t.split(' ').map((x, i, a) => `<span class="${cls}" style="--i:${i}">${x}${i < a.length - 1 ? ' ' : ''}</span>`).join('');
    const fit = (t) => { m.textContent = t; w.style.width = `${m.offsetWidth}px`; };
    const focus = (k) => $$('.hx-card', stage).forEach((el) => el.classList.toggle('is-focus', el.dataset.focus === k));
    let cur = 0;
    const show = (i) => {
      if (i === cur) return;
      cur = i;
      const [k, label, c] = STEPS[i];
      const old = $$('span', w);
      old.forEach((s) => s.classList.add('is-out'));
      pill.style.setProperty('--c', c);
      focus(k);
      fit(label);
      setTimeout(() => {
        w.innerHTML = words(label, 'is-pre');
        void w.offsetWidth;
        $$('span', w).forEach((s) => s.classList.remove('is-pre'));
      }, 200 + old.length * 12);
    };
    w.innerHTML = words(STEPS[0][1]);
    const settle = () => fit(STEPS[cur][1]);
    if (document.fonts) document.fonts.ready.then(settle); else settle();
    addEventListener('resize', settle);
    if (!reduce) {
      const HOLD = 2600;
      let timers = [];
      const run = (delay) => {
        timers.forEach(clearTimeout);
        timers = [1, 2, 3, 0].map((i, j) => setTimeout(() => show(i), delay + HOLD * j));
      };
      run(2600);
      let away = false;
      new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) { away = true; timers.forEach(clearTimeout); show(0); }
        else if (away) { away = false; run(900); }
      }, { threshold: 0.35 }).observe($('.lp-hero'));
    }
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

// ---------- Hero ground: the near landscape redrawn from the horizon video, in front of the screen ----------
// One video, so the two layers never drift apart. The canvas is the video's own box; it draws each frame over the hero's
// ground colour at the video's 24% opacity, desaturated like it, and CSS masks it to the hills and below. Draws only while the hero shows.
{
  const cv = $('[data-front]');
  const vid = $('video.hs-horizon');
  const hero = $('.lp-hero');
  if (cv && vid && hero) {
    const ctx = cv.getContext('2d');
    const GROUND = '#FFFFFF'; /* lint-ignore */
    const size = () => {
      const r = cv.getBoundingClientRect();
      const d = Math.min(devicePixelRatio || 1, 1.25);
      cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    };
    // until the video has frames (or when it never plays), the poster stands in, so the ground is always in front
    const still = new Image();
    const draw = () => {
      const src = vid.readyState >= 2 && vid.videoWidth ? vid : (still.naturalWidth ? still : null);
      if (!src || !cv.width) return;
      const W = cv.width, H = cv.height;
      ctx.globalAlpha = 1; ctx.fillStyle = GROUND; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 0.6;
      ctx.filter = 'saturate(0.85)';
      ctx.drawImage(src, 0, 0, W, H);
      ctx.globalAlpha = 1; ctx.filter = 'none';
      // only the hills: below them the frame turns to clean white (the port and warehouses read as noise when faded)
      const g = ctx.createLinearGradient(0, H * 0.74, 0, H * 0.84);
      g.addColorStop(0, 'rgba(255,255,255,0)'); /* lint-ignore */
      g.addColorStop(1, 'rgba(255,255,255,1)'); /* lint-ignore */
      ctx.fillStyle = g; ctx.fillRect(0, H * 0.74, W, H * 0.26);
    };
    let on = true, loop = 0;
    const frame = () => {
      loop = 0;
      draw();
      if (!on || reduce) return;
      loop = vid.requestVideoFrameCallback ? vid.requestVideoFrameCallback(frame) : requestAnimationFrame(frame);
    };
    const start = () => { if (!loop) frame(); };
    size();
    still.onload = draw;
    still.src = vid.poster;
    addEventListener('resize', () => { size(); draw(); });
    vid.addEventListener('loadeddata', start);
    vid.addEventListener('seeked', draw);
    if (vid.readyState >= 2) start();
    new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) start(); }).observe(hero);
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
