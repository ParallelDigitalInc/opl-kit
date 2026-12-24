// MSME47 landing · Viksit Bharat 2047 riverfront (section 2). Shreya's Panorama-Final set (23 Dec), which replaces the art of the
// 18 Dec Viksit-Bharat-Parallax-Kit and keeps its loop: nine depth layers, a five-car train on its own clock, five turbines turning a
// whole number of times per loop, so the loop is seamless.
//   · the camera follows the page scroll (near layers travel further than far ones) instead of the pointer;
//   · the canvas covers its box (21:9 on desktop, a taller centre crop on phones);
//   · it loads only near the viewport, runs only while on screen, and has a pause control;
//   · under reduced motion it paints one still frame and never moves.
// Every layer was drawn in one 4096 × 1754 frame and is stored cut to its own box (img/panorama, -l 2880 wide, -s 2048 wide). Boxes
// below are fractions of the frame's width: x, y, w, h. The camera gate is 1764 × 756; the frame is a little larger, so layers can move.

const CONFIG = {
  duration: 12, // the scenery's loop, in seconds
  // 23 Dec (Shreya: "make the train pass a bit frequently, but slowly"; it was 2 s across, every 12 s): the train has its own clock,
  // in seconds. It starts mid-crossing, which is also what the reduced-motion still shows
  trainEvery: 8, trainCross: 5, trainStart: 2.5,
};
const GATE_W = 1764, GATE_H = 756, FRAME_W = 1836;
const BOX = {
  dawn: [0, 0, 1, 0.42822], harbour: [0, 0.09595, 1, 0.33228], town: [0, 0.15112, 1, 0.2771], masts: [0.01587, 0.09961, 0.1167, 0.10522],
  viaduct: [0, 0.35181, 1, 0.07642], rail: [0, 0.34912, 1, 0.01636], clouds: [0, 0.32642, 1, 0.10181], train: [0.06958, 0.32788, 0.86084, 0.02783],
};
// hub x, hub y, radius (of the frame's width); then the rotor's square in the strip (x, size, of the strip's 1000 px); turns per loop
const ROTORS = [
  [0.08311, 0.10356, 0.04736, 0, 388, 1], [0.02138, 0.12905, 0.0271, 388, 222, 2], [0.12939, 0.14478, 0.02124, 610, 174, 1],
  [0.10884, 0.1713, 0.01538, 784, 126, 2], [0.04664, 0.1569, 0.01099, 910, 90, 2],
];
const NAMES = [...Object.keys(BOX), 'rotors'];
const TAU = Math.PI * 2;
const mod = (x) => x - Math.floor(x);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function mountRiverfront(root) {
  const canvas = root.querySelector('canvas');
  const toggle = root.querySelector('[data-river-toggle]');
  const ctx = canvas.getContext('2d');
  const base = new URL('img/panorama/', import.meta.url);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const assets = {};
  let loaded = null, ready = false, visible = false, paused = reduce.matches, ticking = false;
  let elapsed = 0, last = 0, scroll = 0, scrollGoal = 0;
  const focusX = () => (innerWidth < 760 ? 0.42 : 0.5); // phones: keep the turbines and the bridge in the crop

  function load() {
    const size = canvas.getBoundingClientRect().width * Math.min(devicePixelRatio || 1, 2) > 2100 ? 'l' : 's';
    loaded ??= Promise.all(NAMES.map(async (n) => {
      const im = new Image();
      im.src = new URL(`${n}-${size}.webp`, base).href;
      await im.decode(); assets[n] = im;
    })).then(() => { ready = true; });
    return loaded;
  }

  function resize() {
    const b = canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2); // the art is sharp enough for 2x since 23 Dec
    const w = Math.min(2880, Math.round(b.width * dpr)), h = Math.round((b.height * w) / Math.max(1, b.width));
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
    const place = (id) => { const [x, y, w, h] = BOX[id]; ctx.drawImage(assets[id], x * FRAME_W, y * FRAME_W, w * FRAME_W, h * FRAME_W); };
    stage(2, () => place('dawn'));
    stage(6, () => place('harbour'));
    stage(14, () => {
      place('town'); place('masts');
      const strip = assets.rotors, k = strip.naturalWidth / 1000;
      for (const [x, y, rad, sx, d, turns] of ROTORS) {
        const R = rad * FRAME_W;
        ctx.save(); ctx.translate(x * FRAME_W, y * FRAME_W); ctx.rotate(a * turns);
        ctx.drawImage(strip, sx * k, 0, d * k, Math.min(d * k, strip.naturalHeight), -R, -R, 2 * R, 2 * R); ctx.restore();
      }
    });
    stage(27, () => { place('viaduct'); train(p * CONFIG.duration); place('rail'); });
    stage(51, () => { place('clouds'); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-60, 784, FRAME_W + 120, 80); }); // the clouds end on white, also when they lift
  }

  function train(seconds) {
    const [, y, w, h] = BOX.train.map((v) => v * FRAME_W);
    const t = mod((seconds + CONFIG.trainStart) / CONFIG.trainEvery) * CONFIG.trainEvery;
    const nose = -32 + (t / CONFIG.trainCross) * (1900 + w);
    if (nose < -5 || nose - w > 1840) return;
    ctx.drawImage(assets.train, nose - w, y, w, h);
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
