// MSME47 landing · India in 2047, by the river (section 2). Every landmark of the 23 Dec panorama (img/panorama, untouched) in its place,
// relit and refocused as one photograph: clean morning air, one sun from the left, the workshops lit and sharp, the city soft and far,
// leaves out of focus right by the camera.
// Five aligned layers (img/riverfront-2047, -l 2880 wide, -s 2048 wide), a five-car train on its own clock and five turbines turning a
// whole number of times per loop, so the loop is seamless.
//   · parallax, moved by the scroll alone: as the scene rises (sections.js), the near layers start lower and come up
//     faster, and all meet in the finished picture; as it leaves, the far ones lag. Only the train and the blades run on their own;
//   · the canvas covers its box (21:9 on desktop, a taller centre crop on phones);
//   · it loads only near the viewport, runs only while on screen, and has a pause control;
//   · under reduced motion it paints one still frame and never moves.
// Boxes below are fractions of the frame's width: x, y, w, h. The camera gate is 1764 × 756; the frame is a little larger, so layers can move.

const CONFIG = {
  duration: 12, // the scenery's loop, in seconds
  // the train passes often but slowly, on its own clock,
  // in seconds. It starts mid-crossing, which is also what the reduced-motion still shows
  trainEvery: 8, trainCross: 5, trainStart: 2.5,
  part: 3, // how much lower a near layer starts, for each step of depth
  lag: 2.3, // how far a far layer trails as the scene leaves
};
const NEAR = 60; // the depth of the leaves, the layer that stays with the page
const GATE_W = 1764, GATE_H = 756, FRAME_W = 1836;
const BOX = {
  sky: [0, -0.07083, 1, 0.33785], far: [0, 0.11007, 1, 0.32049], town: [0, 0.09896, 1, 0.34479],
  viaduct: [0, 0.35069, 1, 0.09306], leaves: [0, 0.27674, 1, 0.16701], train: [0.06758, 0.3297, 0.86484, 0.02983],
};
// hub x, hub y, radius (of the frame's width); then the rotor's square in the strip (x, size, of the strip's 1000 px); turns per loop
const ROTORS = [
  [0.0830, 0.1044, 0.0474, 0, 388, 1], [0.0222, 0.1298, 0.0271, 388, 222, 2], [0.1295, 0.1460, 0.0212, 610, 174, 1],
  [0.1109, 0.1711, 0.0088, 784, 126, 2], [0.0481, 0.1559, 0.0105, 910, 90, 2],
];
const NAMES = [...Object.keys(BOX), 'rotors'];
const TAU = Math.PI * 2;
const mod = (x) => x - Math.floor(x);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function mountRiverfront(root) {
  const canvas = root.querySelector('canvas');
  const toggle = root.querySelector('[data-river-toggle]');
  const ctx = canvas.getContext('2d');
  const base = new URL('img/riverfront-2047/', import.meta.url);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const assets = {};
  let loaded = null, ready = false, visible = false, paused = reduce.matches, ticking = false;
  let elapsed = 0, last = 0, seen = '', still = 0;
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

  // where the scroll has brought the scene: read = the story above it, rise = the scene coming up, leave = going out at the top (each 0 to 1)
  const NOW = { read: 1, rise: 1, leave: 0 };
  function readScroll() {
    const b = root.getBoundingClientRect(), st = root.story;
    NOW.read = st ? st.read : 1;
    NOW.rise = st ? st.rise : clamp((innerHeight - b.top) / Math.max(1, b.height), 0, 1);
    NOW.leave = clamp((innerHeight - b.bottom) / innerHeight, 0, 1);
    const key = `${NOW.read.toFixed(4)} ${NOW.rise.toFixed(4)} ${NOW.leave.toFixed(4)}`;
    const moved = key !== seen; seen = key; return moved;
  }

  function paint(p) {
    const { width, height } = canvas;
    const s = Math.max(width / GATE_W, height / GATE_H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
    ctx.translate((width - GATE_W * s) * focusX(), (height - GATE_H * s) / 2);
    ctx.scale(s, s);
    ctx.translate(-36, -27);
    const a = TAU * mod(p);
    const far = 1 - NOW.rise, wait = 1 - NOW.read;
    const stage = (z, fn) => { ctx.save(); ctx.translate(0, far * z * CONFIG.part + wait * Math.min(z, 26) + NOW.leave * (NEAR - z) * CONFIG.lag); fn(); ctx.restore(); };
    const place = (id) => { const [x, y, w, h] = BOX[id]; ctx.drawImage(assets[id], x * FRAME_W, y * FRAME_W, w * FRAME_W, h * FRAME_W); };
    stage(2, () => place('sky'));
    stage(8, () => place('far'));
    stage(26, () => {
      place('town');
      const strip = assets.rotors, k = strip.naturalWidth / 1000;
      for (const [x, y, rad, sx, d, turns] of ROTORS) {
        const R = rad * FRAME_W;
        ctx.save(); ctx.translate(x * FRAME_W, y * FRAME_W); ctx.rotate(a * turns);
        ctx.drawImage(strip, sx * k, 0, d * k, Math.min(d * k, strip.naturalHeight), -R, -R, 2 * R, 2 * R); ctx.restore();
      }
    });
    stage(42, () => { train(p * CONFIG.duration); place('viaduct'); }); // the train runs behind the near railing
    stage(NEAR, () => place('leaves'));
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
    still = !reduce.matches && readScroll() ? 0 : still + 1;
    paint(elapsed / CONFIG.duration);
    if (paused && still > 45) { ticking = false; return; } // nothing moving: stop drawing until the next scroll or play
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
    if (visible) load().then(() => { root.classList.add('is-ready'); resize(); if (!reduce.matches) readScroll(); paint(elapsed / CONFIG.duration); kick(); });
  }, { rootMargin: '50% 0px' });
  io.observe(root);

  addEventListener('scroll', () => { if (reduce.matches) return; still = 0; kick(); }, { passive: true });
  new ResizeObserver(() => { if (!ready) return; resize(); if (!reduce.matches) readScroll(); if (!ticking) paint(elapsed / CONFIG.duration); }).observe(canvas);
  toggle?.addEventListener('click', () => setPaused(!paused));
  reduce.addEventListener('change', (e) => { if (e.matches) { Object.assign(NOW, { read: 1, rise: 1, leave: 0 }); setPaused(true); } });
  setPaused(paused);
}
