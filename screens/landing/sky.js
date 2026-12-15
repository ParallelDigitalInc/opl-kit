// MSME47 landing · clouds drawn in code.
// Fractal value noise shaped into a cloud bank or a single puff, rendered once to a small canvas and shown scaled up,
// so every edge is feathered and the body stays translucent: the clouds melt into the sky instead of sitting on it.
// Shadows take the sky's own blue (never grey). Deterministic: a seed gives the same cloud every load.
//   <img data-cloud="bank|puff|puff-wide" data-seed="3">   gets a generated cloud
//   --cloud-floor on :root                                  a bank for CSS backgrounds (the product panels' floors)

// Colours as RGB (canvas pixels, not CSS): lit white and a sky-blue shade sampled from the sky gradient.
const LIT = [255, 255, 255];
const SHADE = [205, 222, 247];

function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a += 0x6D2B79F5; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function noise2(seed) {
  const r = rng(seed); const p = new Uint8Array(512); const v = new Float32Array(256);
  const base = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  for (let i = 0; i < 256; i++) v[i] = r();
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x, y) => {
    const xi = Math.floor(x); const yi = Math.floor(y); const xf = x - xi; const yf = y - yi;
    const X = xi & 255; const Y = yi & 255;
    const a = v[p[p[X] + Y]]; const b = v[p[p[X + 1] + Y]]; const c = v[p[p[X] + Y + 1]]; const d = v[p[p[X + 1] + Y + 1]];
    const u = fade(xf); const w = fade(yf);
    return (a + (b - a) * u) * (1 - w) + (c + (d - c) * u) * w;
  };
}
function fbm(n, x, y, oct = 5) {
  let s = 0; let amp = 0.5; let f = 1; let norm = 0;
  for (let o = 0; o < oct; o++) { s += amp * n(x * f, y * f); norm += amp; amp *= 0.5; f *= 2.03; }
  return s / norm;
}
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// A cloud is a handful of soft spheres (cumulus heads) on a flat base, roughened by noise at the edges.
// Each returns [density 0..1, shade 0 lit .. 1 underside] for a point in height units (X across, Y down, 0..1).
function heads(seed, count, span, baseY, rMin, rMax) {
  const r = rng(seed); const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const mid = 1 - Math.abs(t - 0.5) * 2; // taller in the middle
    const rad = rMin + (rMax - rMin) * (0.35 + 0.65 * mid) * (0.75 + 0.5 * r());
    out.push({ x: span[0] + (span[1] - span[0]) * (t + (r() - 0.5) * 0.12), y: baseY - rad * (0.55 + 0.3 * r()), r: rad });
  }
  return out;
}
function field(spheres, X, Y, jitter) {
  let f = 0; let sh = 0; let wsum = 0;
  for (const s of spheres) {
    const d = (Math.hypot(X - s.x, Y - s.y) + jitter) / s.r;
    if (d >= 1) continue;
    const w = (1 - d * d) ** 2; f += w;
    sh += w * clamp((Y - (s.y - s.r)) / (2 * s.r)); wsum += w;
  }
  return [f, wsum ? sh / wsum : 0];
}
function cloud(spheres, baseY, floorFrom) {
  return (n, m, X, Y) => {
    const edge = fbm(m, X * 6, Y * 6, 4);
    const [f, sh] = field(spheres, X, Y, (edge - 0.5) * 0.07);
    const tex = fbm(n, X * 7, Y * 7);
    const base = smooth(baseY + 0.05, baseY - 0.03, Y + (edge - 0.5) * 0.05); // soft flat bottom
    let d = smooth(0.02, 0.75, f) * (0.72 + 0.4 * tex) * (floorFrom ? 1 : base);
    let shade = smooth(0.3, 1, sh) * (0.55 + 0.6 * (1 - tex));
    if (floorFrom) { const fl = smooth(floorFrom, 0.98, Y + (edge - 0.5) * 0.12); d = 1 - (1 - d) * (1 - fl); shade *= 1 - fl; }
    return [d, clamp(shade)];
  };
}
// layer two clouds: the one in front wins where it is dense
const over = (back, front, k = 0.7) => (n, m, X, Y) => {
  const [db, sb] = back(n, m, X, Y); const [df, sf] = front(n, m, X, Y);
  const d = 1 - (1 - db * k) * (1 - df);
  return [d, d ? (sb * db * k * (1 - df) + sf * df) / Math.max(d, 1e-3) : 0];
};
const SHAPES = {
  // a rolling bank: a tall, fainter row of heads behind a lower, brighter one, both running into a white floor
  bank: (seed, A) => over(
    cloud(heads(seed + 1, 9, [-0.08 * A, 1.08 * A], 0.8, 0.26, 0.46), 0.8, 0.5),
    cloud(heads(seed, 15, [-0.06 * A, 1.06 * A], 0.92, 0.16, 0.32), 0.92, 0.5),
  ),
  puff: (seed, A) => cloud(heads(seed, 5, [0.32 * A, 0.68 * A], 0.74, 0.18, 0.3), 0.74),
  'puff-wide': (seed, A) => cloud(heads(seed, 6, [0.27 * A, 0.73 * A], 0.76, 0.18, 0.28), 0.76),
};

const SIZE = { bank: [660, 220], puff: [300, 170], 'puff-wide': [420, 170] }; // small on purpose: shown scaled up, which keeps them soft

export function drawCloud(kind = 'bank', seed = 1) {
  const [W, H] = SIZE[kind]; const shape = SHAPES[kind](seed * 31 + 7, W / H);
  const n = noise2(seed * 7 + 1); const m = noise2(seed * 13 + 5);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(W, H); const px = img.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const [d, s] = shape(n, m, x / H, y / H);
      const a = Math.pow(clamp(d), 1.2);
      const i = (y * W + x) * 4;
      px[i] = LIT[0] + (SHADE[0] - LIT[0]) * s; px[i + 1] = LIT[1] + (SHADE[1] - LIT[1]) * s; px[i + 2] = LIT[2] + (SHADE[2] - LIT[2]) * s;
      px[i + 3] = a * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

const cache = new Map();
export function cloudURL(kind, seed) {
  const k = `${kind}:${seed}`;
  if (!cache.has(k)) cache.set(k, new Promise((res) => drawCloud(kind, seed).toBlob((b) => res(URL.createObjectURL(b)), 'image/png')));
  return cache.get(k);
}

const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 1500 }) : setTimeout(fn, 200));
async function paint(el) {
  el.src = await cloudURL(el.dataset.cloud, Number(el.dataset.seed || 1));
  el.classList.add('is-drawn');
}
// The hero's clouds first; the rest (and the panels' cloud floor) one at a time when the browser is idle.
export async function paintSky(root = document) {
  const all = [...root.querySelectorAll('img[data-cloud]')];
  await Promise.all(all.filter((el) => !el.hasAttribute('data-later')).map(paint));
  const queue = [...all.filter((el) => el.hasAttribute('data-later')), 'floor'];
  const next = () => idle(async () => {
    const it = queue.shift(); if (!it) return;
    if (it === 'floor') document.documentElement.style.setProperty('--cloud-floor', `url("${await cloudURL('bank', 9)}")`);
    else await paint(it);
    next();
  });
  next();
}
