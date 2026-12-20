// MSME47 landing · Viksit Bharat 2047 riverfront (section 2). Layers and loop from Shreya's Viksit-Bharat-Parallax-Kit
// (18 Dec): nine depth layers, a five-car train crossing every 12 s, five turbines turning a whole number of times per
// loop, so the loop is seamless. Adapted from the kit's riverfront.js:
//   · the camera follows the page scroll (near layers travel further than far ones) instead of the pointer;
//   · the canvas covers its box (21:9 on desktop, a taller centre crop on phones);
//   · it loads only near the viewport, runs only while on screen, and has a pause control;
//   · under reduced motion it paints one still frame and never moves.
// All layout numbers are in the kit's 1764 × 756 camera gate.

const CONFIG = {
  // 20 Dec (Shreya: "make it go really swiftly since it's a bullet train"): the train sprints across in `sprint` of the
  // 12 s loop (about 2 s) instead of the whole loop; a reduced-motion still shows it mid-crossing (startPhase)
  duration: 12, startPhase: 0.14, sprint: 0.18, carCount: 5, carWidth: 309, railY: 654, entryHold: 0.05,
  turbines: [
    { x: 73.6, y: 255, r: 49, turns: 2, angle: -26 },
    { x: 119.8, y: 302, r: 19, turns: 2, angle: -10 },
    { x: 182.4, y: 211, r: 86, turns: 1, angle: -23 },
    { x: 231.4, y: 326, r: 27, turns: 2, angle: -12 },
    { x: 264, y: 283, r: 40, turns: 1, angle: -25 },
  ],
};
const GATE_W = 1764, GATE_H = 756;
const NAMES = ['dawn', 'harbour', 'town', 'masts', 'rotor', 'bridge', 'cab', 'coach', 'fence', 'canopy'];
const TAU = Math.PI * 2;
const mod = (x) => x - Math.floor(x);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function mountRiverfront(root) {
  const canvas = root.querySelector('canvas');
  const toggle = root.querySelector('[data-river-toggle]');
  const ctx = canvas.getContext('2d');
  const base = new URL('img/riverfront/', import.meta.url);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const assets = {};
  let loaded = null, ready = false, visible = false, paused = reduce.matches, ticking = false;
  let elapsed = 0, last = 0, scroll = 0, scrollGoal = 0;
  const focusX = () => (innerWidth < 760 ? 0.42 : 0.5); // phones: keep the turbines and the bridge in the crop

  function load() {
    loaded ??= Promise.all(NAMES.map(async (n) => {
      const im = new Image();
      im.src = new URL(n + (n === 'masts' || n === 'rotor' ? '.svg' : '.webp'), base).href;
      await im.decode(); assets[n] = im;
    })).then(() => {
      // 18 Dec (Shreya): the dawn sky a touch softer. Filtered once into its own canvas, never per frame (that cost 15+ ms a frame)
      const d = assets.dawn, c = document.createElement('canvas');
      c.width = d.naturalWidth; c.height = d.naturalHeight;
      const x = c.getContext('2d');
      x.filter = 'saturate(.78) brightness(1.05)'; x.drawImage(d, 0, 0);
      if (x.filter === 'none' || x.filter === undefined) x.drawImage(d, 0, 0); // no canvas filter support: plain dawn
      assets.dawnSoft = c;
      ready = true;
    });
    return loaded;
  }

  function resize() {
    const b = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5); // the scene is soft art; 1.5x is sharp enough and far cheaper than 2x
    const w = Math.min(2160, Math.round(b.width * dpr)), h = Math.round((b.height * w) / Math.max(1, b.width));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }

  // scroll: -1 when the scene's centre is a viewport below the screen's centre, +1 a viewport above
  function readScroll() {
    const b = root.getBoundingClientRect();
    scrollGoal = clamp((innerHeight / 2 - (b.top + b.height / 2)) / innerHeight, -1, 1);
  }

  function paint(p, sy) {
    const { width, height } = canvas;
    const s = Math.max(width / GATE_W, height / GATE_H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
    ctx.translate((width - GATE_W * s) * focusX(), (height - GATE_H * s) / 2);
    ctx.scale(s, s);
    ctx.translate(-36, -27);
    // a closed camera orbit over the loop (the kit's), plus the page scroll for depth
    const a = TAU * mod(p);
    const dx = Math.sin(a) * 0.6, dy = Math.cos(a) * 0.5 * 0.28;
    const stage = (z, fn) => { ctx.save(); ctx.translate(dx * z, dy * z - sy * z * 1.1); fn(); ctx.restore(); };
    const place = (id, x, y, w, h) => ctx.drawImage(assets[id], x, y, w, h);
    // 18 Dec (Shreya): the dawn sky a touch softer, so the page's white holds above it
    stage(2, () => place('dawnSoft', 0, 0, 1836, 470));
    stage(6, () => place('harbour', 0, 190, 1836, 410));
    stage(14, () => place('town', 0, 275, 1836, 581));
    stage(14, () => place('masts', 0, 0, 340, 400));
    stage(14, () => {
      for (const { x, y, r, turns, angle } of CONFIG.turbines) {
        ctx.save(); ctx.translate(x, y); ctx.scale(0.91, 1); ctx.rotate(a * turns + (angle * TAU) / 360);
        place('rotor', -r, -r, 2 * r, 2 * r); ctx.restore();
      }
    });
    const y = CONFIG.railY;
    stage(27, () => place('bridge', 0, y - 13, 1836, 175));
    stage(27, () => train(p, y));
    stage(27, () => place('fence', 0, y - 13, 1836, 36));
    stage(51, () => place('canopy', -81, 646, 1998, 169));
  }

  function train(p, y) {
    const { carWidth: cw, carCount: n, entryHold: hold } = CONFIG;
    const stride = cw * 0.976, len = cw + (n - 1) * stride;
    const t = mod(p + CONFIG.startPhase);
    const nose = -32 + ((t - hold) * (1900 + len)) / CONFIG.sprint;
    if (nose < -5 || nose - len > 1840) return;
    const left = nose - len;
    // contact shadow (canvas pixels, not CSS: the kit's own values)
    const sh = ctx.createLinearGradient(left, 0, nose, 0);
    for (const [off, al] of [[0, 0], [0.022, 0.48], [0.98, 0.48], [1, 0]]) sh.addColorStop(off, `rgba(25,17,12,${al})`);
    ctx.fillStyle = sh; ctx.fillRect(left, y - 2.9, len, 4.7);
    for (let j = n - 1; j >= 0; j--) {
      const x = nose - cw - j * stride;
      if (x + cw < -1 || x > 1837) continue;
      const lastCar = j === n - 1, end = j === 0 || lastCar;
      ctx.save(); ctx.translate(lastCar ? x + cw : x, y + 0.45); if (lastCar) ctx.scale(-1, 1);
      const h = ((end ? 339 : 328) / 2086) * cw;
      ctx.drawImage(assets[end ? 'cab' : 'coach'], 0, -h, cw, h);
      if (end) { // head and tail lamps
        const cx = cw * 0.976, cy = -cw * 0.069, d = cw * 0.036;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, d);
        const c = lastCar ? '255,33,10' : '255,239,193';
        g.addColorStop(0, `rgba(${c},.94)`); g.addColorStop(0.26, `rgba(${c},.36)`); g.addColorStop(1, `rgba(${c},0)`);
        ctx.fillStyle = g; ctx.fillRect(cx - d, cy - d, d * 2, d * 2);
      }
      ctx.restore();
    }
  }

  function frame(now) {
    if (!visible) { ticking = false; return; }
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    if (!paused) elapsed += dt;
    if (!reduce.matches) scroll += (scrollGoal - scroll) * (1 - Math.exp(-dt * 8));
    paint(elapsed / CONFIG.duration, scroll);
    const settled = Math.abs(scrollGoal - scroll) < 0.0005;
    if (paused && settled) { ticking = false; return; } // nothing moving: stop drawing until the next scroll or play
    requestAnimationFrame(frame);
  }
  function kick() { if (ticking || !ready || !visible) return; ticking = true; last = 0; requestAnimationFrame(frame); }

  function setPaused(v) {
    paused = v;
    root.classList.toggle('is-paused', v);
    if (toggle) {
      toggle.setAttribute('aria-pressed', String(v));
      toggle.setAttribute('aria-label', v ? 'Play the riverfront animation' : 'Pause the riverfront animation');
    }
    kick();
  }

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) load().then(() => { root.classList.add('is-ready'); resize(); readScroll(); scroll = scrollGoal; paint(elapsed / CONFIG.duration, reduce.matches ? 0 : scroll); kick(); });
  }, { rootMargin: '50% 0px' });
  io.observe(root);

  addEventListener('scroll', () => { if (reduce.matches) return; readScroll(); kick(); }, { passive: true });
  new ResizeObserver(() => { if (!ready) return; resize(); readScroll(); if (!ticking) paint(elapsed / CONFIG.duration, reduce.matches ? 0 : scroll); }).observe(canvas);
  toggle?.addEventListener('click', () => setPaused(!paused));
  reduce.addEventListener('change', (e) => { if (e.matches) { scroll = scrollGoal = 0; setPaused(true); } });
  setPaused(paused);
}
