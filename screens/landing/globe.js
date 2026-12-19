// MSME47 landing · Buyers and suppliers globe (21 Dec, Shreya: "a globe… location pins with the business's profile card
// popping up"; ref Stripe's partial globe, "general, without a map"). Zoomed in: the rim curves across the top and India fills
// the panel. Land is loose dots only (globe-dots.js), never borders or outlines, drifting from MSME47 blue to the section's
// violet. A slow sway; pins on the Discovery Hub's cities; an arc draws from one pin to the next. Canvas 2D, paused off screen;
// under reduced motion it holds still.
import { LAND } from './globe-dots.js';

const RAD = Math.PI / 180;
const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const rgb = (hex) => { const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.replace(/./g, '$&$&') : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

export function mountGlobe(canvas, pins, { reduce = false } = {}) {
  const ctx = canvas.getContext('2d');
  const INK = rgb(css('--colorScheme-onSurfaceVariant') || '#525252');
  const BLUE = rgb(css('--colorScheme-primary') || '#2F7FE0');
  const VIOLET = rgb(css('--appColors-highlight') || '#7A5FC4');
  const NAVY = rgb(css('--colorScheme-secondary') || '#1E2A44');
  const EDGE = css('--colorScheme-outlineVariant') || '#E5E5E5';
  const LAT0 = -6 * RAD; // the view centre sits south of India, so India rides high and the rim shows at the top
  let W = 0, H = 0, dpr = 1, R = 0, cx = 0, cy = 0, lon0 = 78 * RAD;
  let lit = null, raf = 0, running = false, t0 = performance.now();
  const pulses = new Map(); // pin id -> start time
  const arcs = []; // { a, b, t }
  const size = () => {
    const r = canvas.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    W = Math.round(r.width * dpr); H = Math.round(r.height * dpr); canvas.width = W; canvas.height = H;
    R = H * 0.92; cx = W * 0.5; cy = H * 0.97; // zoomed in and set low, as Stripe's: only the top of the globe shows
  };
  // orthographic projection about (LAT0, lon0): screen x, y and how much the point faces us (0 at the rim, 1 at the centre)
  const proj = (lat, lon) => {
    const p = lat * RAD, l = lon * RAD - lon0;
    const cosc = Math.sin(LAT0) * Math.sin(p) + Math.cos(LAT0) * Math.cos(p) * Math.cos(l);
    return { x: cx + R * Math.cos(p) * Math.sin(l), y: cy - R * (Math.cos(LAT0) * Math.sin(p) - Math.sin(LAT0) * Math.cos(p) * Math.cos(l)), z: cosc };
  };
  const byId = new Map(pins.map((p) => [p.id, p]));
  // a fixed scatter per dot (seeded, so it never shimmers): up to a third of a degree each way, and a size from 0.6 to 1.4
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const JIT = new Float32Array(LAND.length).map(() => (rnd() - 0.5) * 0.7);
  const SZ = new Float32Array(LAND.length / 2).map(() => 0.6 + rnd() * 0.8);
  const draw = (now) => {
    const t = (now - t0) / 1000;
    lon0 = (76 + (reduce ? 0 : 6 * Math.sin(t / 7))) * RAD; // India in the middle, with a slow sway either side
    ctx.clearRect(0, 0, W, H);
    // the sphere: white into the palest blue at its rim, a hairline edge
    const g = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.85, 'rgba(255,255,255,0.9)'); g.addColorStop(1, `rgba(${VIOLET.join(',')},0.06)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = EDGE; ctx.lineWidth = dpr; ctx.stroke();
    // land dots, loose rather than gridded (a fixed jitter and size per dot), blue drifting to violet across the panel,
    // fading toward the rim
    for (let i = 0, j = 0; i < LAND.length; i += 2, j++) {
      const q = proj(LAND[i] / 10 + JIT[j * 2], LAND[i + 1] / 10 + JIT[j * 2 + 1]); if (q.z <= 0.02) continue;
      const m = Math.min(1, Math.max(0, q.x / W)); const c = [0, 1, 2].map((n) => Math.round(BLUE[n] + (VIOLET[n] - BLUE[n]) * m));
      // lighter than first drawn (Shreya, 21 Dec): every dot, but softer and a touch smaller
      ctx.fillStyle = `rgba(${c.join(',')},${(0.1 + 0.42 * q.z * SZ[j]).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(q.x, q.y, SZ[j] * 1.0 * dpr, 0, Math.PI * 2); ctx.fill();
    }
    // arcs: draw in over 0.9 s, hold, fade by 2.6 s
    for (let i = arcs.length - 1; i >= 0; i--) {
      const a = arcs[i]; const k = (now - a.t) / 1000; if (k > 2.6) { arcs.splice(i, 1); continue; }
      const p = proj(a.a.lat, a.a.lon), q = proj(a.b.lat, a.b.lon); if (p.z <= 0 || q.z <= 0) continue;
      const mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, dx = mx - cx, dy = my - cy, L = Math.hypot(dx, dy) || 1, lift = Math.hypot(q.x - p.x, q.y - p.y) * 0.45;
      const c1 = { x: mx + (dx / L) * lift, y: my + (dy / L) * lift - lift * 0.4 };
      const prog = Math.min(1, k / 0.9), alpha = k < 1.6 ? 1 : 1 - (k - 1.6);
      ctx.strokeStyle = `rgba(${BLUE.join(',')},${(0.85 * alpha).toFixed(3)})`; ctx.lineWidth = 1.5 * dpr; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(p.x, p.y);
      const N = 28; for (let s = 1; s <= Math.round(N * prog); s++) { const u = s / N; const x = (1 - u) ** 2 * p.x + 2 * (1 - u) * u * c1.x + u * u * q.x; const y = (1 - u) ** 2 * p.y + 2 * (1 - u) * u * c1.y + u * u * q.y; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // pins: a blue dot with a white ring; a pulse ring when a card pops; the unmatched fade when a chip is picked
    for (const pin of pins) {
      const q = proj(pin.lat, pin.lon); pin.sx = q.x / dpr; pin.sy = q.y / dpr; pin.vis = q.z > 0.05; if (!pin.vis) continue;
      const on = !lit || pin.k === lit; const a = on ? 1 : 0.25;
      const st = pulses.get(pin.id);
      if (st != null) { const k = (now - st) / 1400; if (k >= 1) pulses.delete(pin.id); else { ctx.strokeStyle = `rgba(${BLUE.join(',')},${(0.6 * (1 - k)).toFixed(3)})`; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(q.x, q.y, (5 + 16 * k) * dpr, 0, Math.PI * 2); ctx.stroke(); } }
      // Stripe's ringed pin: a white disc, a blue ring, a navy centre
      const big = lit && on ? 1.25 : 1;
      ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath(); ctx.arc(q.x, q.y, 7 * big * dpr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = `rgba(${BLUE.join(',')},${a})`; ctx.lineWidth = 2 * dpr; ctx.beginPath(); ctx.arc(q.x, q.y, 5.5 * big * dpr, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(${NAVY.join(',')},${a})`; ctx.beginPath(); ctx.arc(q.x, q.y, 2.4 * big * dpr, 0, Math.PI * 2); ctx.fill();
    }
  };
  const loop = (now) => { draw(now); if (running) raf = requestAnimationFrame(loop); };
  const api = {
    start() { if (running || reduce) { draw(performance.now()); return; } running = true; raf = requestAnimationFrame(loop); },
    stop() { running = false; cancelAnimationFrame(raf); },
    setLit(k) { lit = k; if (!running) draw(performance.now()); },
    pulse(id) { pulses.set(id, performance.now()); },
    arc(fromId, toId) { const a = byId.get(fromId), b = byId.get(toId); if (a && b && a !== b) arcs.push({ a, b, t: performance.now() }); },
    pin: (id) => byId.get(id),
    resize() { size(); draw(performance.now()); },
  };
  size(); draw(performance.now());
  return api;
}
