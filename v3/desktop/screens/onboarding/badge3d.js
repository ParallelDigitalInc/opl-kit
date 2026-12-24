import { VERT, FRAG, rankOne } from '../landing/bmr3d.js';

// The enamel texture has the 2's contact shadow baked in. Until the reveal (uHide = 1) that patch is filled from the
// enamel either side of it, so the face reads blank; the shadow fades back in as the 2 rises.
const ENAMEL = `{
    vec3 t0 = linearToOutputTexel(texture2D(enamel, vUv)).rgb;
    vec3 tl = linearToOutputTexel(texture2D(enamel, vec2(0.30, vUv.y))).rgb;
    vec3 tr = linearToOutputTexel(texture2D(enamel, vec2(0.71, vUv.y))).rgb;
    vec3 fillc = mix(tl, tr, clamp((vUv.x - 0.30) / 0.41, 0., 1.));
    float inX = smoothstep(0.29, 0.32, vUv.x) * (1.0 - smoothstep(0.69, 0.72, vUv.x));
    float inY = smoothstep(0.24, 0.29, vUv.y) * (1.0 - smoothstep(0.74, 0.79, vUv.y));
    c = mix(t0, fillc, uHide * inX * inY);
  }`;
const FRAG_FILL = `uniform float uFill;
uniform float uMinY;
uniform float uMaxY;
uniform float uHide;
${FRAG.replace('c=linearToOutputTexel(texture2D(enamel,vUv)).rgb;', ENAMEL).replace('gl_FragColor=vec4(clamp(c,0.,1.),1.);', `{
    float lum = dot(c, vec3(0.299, 0.587, 0.114));
    vec3 mono = mix(vec3(lum), vec3(0.93, 0.95, 0.97), 0.5);
    float h = (vLocal.y - uMinY) / (uMaxY - uMinY);
    float edge = uFill * 1.24;
    c = mix(c, mono, smoothstep(edge - 0.24, edge, h));
  }
  gl_FragColor=vec4(clamp(c,0.,1.),1.);`)}`;

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const sway = (t, k = 1) => {
  const a = t * Math.PI * 2;
  return {
    yaw: -k * (29 * Math.cos(a) - Math.cos(3 * a)),
    pitch: -14 - k * (6 * Math.sin(a + 0.6) + 1.5 * Math.sin(2 * a)),
    roll: -k * (6 * Math.cos(a - 0.5) + 1.75 * Math.sin(2 * a + 0.1)),
  };
};
const mix = (a, b, t) => ({ yaw: a.yaw + (b.yaw - a.yaw) * t, pitch: a.pitch + (b.pitch - a.pitch) * t, roll: a.roll + (b.roll - a.roll) * t });
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const easeOutBack = (t) => { const c = 1.4; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };
const easeInOut = (t) => t * t * (3 - 2 * t);
const SPIN = 1800;

export async function mountRank(canvas, src) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('../landing/vendor/three/addons/loaders/GLTFLoader.js');
  // preserveDrawingBuffer: the last frame stays in the canvas, so it can be kept as a still for the page hand-over
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power', preserveDrawingBuffer: true });
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 1, 18);
  camera.position.z = 7.2;
  const model = (await new GLTFLoader().loadAsync(src)).scene;
  const box = new THREE.Box3().setFromObject(model);
  const uniforms = { uFill: { value: 0 }, uHide: { value: 1 }, uMinY: { value: box.min.y }, uMaxY: { value: box.max.y } };
  const mats = new Map();
  let two = null;
  model.traverse((o) => {
    if (!two && /rank[\s_]*2/i.test(o.name)) two = o;
    if (!o.isMesh) return;
    const m = o.material; const key = m.name.toUpperCase();
    if (!mats.has(key)) mats.set(key, new THREE.ShaderMaterial({ name: m.name, defines: { [key]: 1 }, uniforms: { enamel: { value: m.map }, ...uniforms }, vertexShader: VERT, fragmentShader: FRAG_FILL }));
    o.material = mats.get(key);
  });
  if (two) { two = rankOne(THREE, two); two.visible = false; }
  scene.add(model);
  const euler = new THREE.Euler(0, 0, 0, 'ZXY');
  const rad = THREE.MathUtils.degToRad;

  let blank = false, flipAt = 0, flipFor = 0, calm = 0, turnAt = 0, turnFor = 0, turnFrom = null, fill = 0, aim = 0, phase = 0, last = 0, raf = 0, spinAt = 0, revealed = false, now0 = { yaw: 0, pitch: -14, roll: 0 }, from = now0, cur = now0, landAt = 0, landFrom = now0;
  const show = (none) => { blank = none; if (two) { two.visible = !none; two.scale.setScalar(1); } };
  const fit = () => { const s = Math.min(2048, Math.round(canvas.clientWidth * Math.min(2.5, Math.max(2, devicePixelRatio || 1)))); if (s && (canvas.width !== s || canvas.height !== s)) renderer.setSize(s, s, false); };
  const draw = (p) => { euler.set(rad(p.pitch), rad(p.yaw), rad(p.roll)); model.rotation.copy(euler); renderer.render(scene, camera); };

  const frame = (now) => {
    raf = 0;
    if (!canvas.isConnected) { renderer.dispose(); return; }
    const dt = last ? Math.min(64, now - last) : 16; last = now;
    fill += (aim - fill) * (1 - Math.exp(-dt / 260));
    uniforms.uFill.value = fill;
    let pose;
    if (reduce.matches) pose = { yaw: 0, pitch: -24, roll: 0 };
    else {
      // while reading: a slow, small sway (it is working, not performing); after the reveal: the viewer's full sway
      phase = (phase + dt / ((revealed ? 6 : 9) * 1000)) % 1;
      pose = sway(phase, revealed ? 1 : 0.45);
      if (calm) { // the dashboard's welcome: starts facing front, as the rank screen left it, and eases into a small sway
        pose = mix({ yaw: 0, pitch: 0, roll: 0 }, sway(phase, 0.45), easeInOut(clamp01((now - calm) / 1400)));
        if (flipAt) { // over like a coin: the blank face goes round and comes back with the rank on it
          const k = clamp01((now - flipAt) / flipFor); const e = easeOutBack(k);
          pose = { ...pose, yaw: pose.yaw - 360 * (1 - e) }; if (e > 0.5) show(false); if (k >= 1) flipAt = 0;
        }
        if (turnAt) { const k = clamp01((now - turnAt) / turnFor); pose = mix(turnFrom, { yaw: 360, pitch: 0, roll: 0 }, easeInOut(k)); }
      } else if (landAt) {
        // handing over to the dashboard: ease to face front, as the dashboard's flat badge does, and hold
        const k = clamp01((now - landAt) / 440);
        pose = mix(landFrom, { yaw: 0, pitch: 0, roll: 0 }, easeInOut(k));
      } else if (spinAt) {
        const k = clamp01((now - spinAt) / SPIN);
        const base = mix(from, sway(phase, 1), easeInOut(k));
        pose = { ...base, yaw: base.yaw - 360 * (1 - easeOutBack(k)) };
        const rise = clamp01((k - 0.45) / 0.45);
        if (two) two.scale.setScalar(Math.max(0.001, easeOutBack(rise)));
        // uHide stays 1: the enamel keeps the 2's baked shadow filled, since a 1 lands there now
        if (k >= 1) spinAt = 0;
      }
    }
    if (!spinAt && !landAt && !turnAt && !flipAt) now0 = pose;
    cur = pose; draw(pose);
    raf = requestAnimationFrame(frame);
  };
  fit(); new ResizeObserver(fit).observe(canvas);
  // drawn once with its number before anyone sees it, so the number's first appearance never holds up a frame
  if (two) { two.visible = true; two.scale.setScalar(1); draw(now0); two.visible = false; draw(now0); }
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; canvas.dispatchEvent(new CustomEvent('rank-lost', { bubbles: true })); });
  raf = requestAnimationFrame(frame);

  return {
    setFill(v) { aim = clamp01(v); },
    // the current frame as an image (for the hand-over: a page snapshot can catch a WebGL canvas blank)
    still() { try { return canvas.toDataURL('image/png'); } catch (_) { return null; } },
    land() {
      show(blank);
      aim = 1; spinAt = 0; landFrom = { ...cur, yaw: ((cur.yaw + 540) % 360) - 180 }; // from wherever it is, the short way round
      landAt = performance.now();
    },
    // The dashboard's welcome (../dashboard/finale.js): the badge as the onboarding left it, blank or with
    // its rank; flip() puts the rank on it; turn() is one turn that ends facing front
    hold(none = false) { show(none); aim = 1; fill = 1; revealed = true; phase = 0.25; calm = performance.now(); },
    flip(ms) { if (reduce.matches) { show(false); return; } flipFor = ms; flipAt = performance.now(); },
    turn(ms) { show(false); flipAt = 0; turnFrom = now0; turnFor = ms; turnAt = performance.now(); },
    // none: the same turn, but the face stays blank (the rank itself lands on the dashboard)
    reveal(none = false) {
      if (revealed) return; revealed = true; aim = 1; blank = none;
      if (two && !none) { two.visible = true; two.scale.setScalar(reduce.matches ? 1 : 0.001); }
      if (!reduce.matches) { from = now0; phase = 0; spinAt = performance.now(); }
    },
  };
}
