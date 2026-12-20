// MSME47 landing · 3D Bharat MSME Rank badge.
// Ported from Shreya's BMR viewer (BMR-viewer.html, 16 Dec): the same model (img/bmr3d/bmr-2.glb), the same studio
// shader (copied verbatim below), camera, pose maths and 6s sway. Added here: it waits for reveal() (the card's sources
// tick first), turns in from edge-on, then sways; the pointer tilts it a little. three.js loads only when the card is
// near the screen. Before that, if WebGL fails, and under reduced motion, the viewer's own poster stands in.
export const VERT = `
centroid varying vec3 vLocal;
centroid varying vec3 vNormal;
centroid varying vec3 vEye;
centroid varying vec2 vUv;
void main() {
  vLocal = position;
  vNormal = normalMatrix * normal;
  vUv = uv;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  vEye = -p.xyz;
  gl_Position = projectionMatrix * p;
}
`;
export const FRAG = `
centroid varying vec3 vLocal;
centroid varying vec3 vNormal;
centroid varying vec3 vEye;
centroid varying vec2 vUv;
#ifdef LAKE
uniform sampler2D enamel;
#endif

float bell(float x, float radius) {
  float t = x / radius;
  return exp(-t*t);
}
float panel(float pos, float center, float hw, float blur) {
  return 1.0-smoothstep(hw-blur, hw+blur, abs(pos-center));
}
// Narrow soft-boxes on either side, overhead strip, dark flags below.
float studio(vec3 r) {
  float h=r.y+0.22*r.x;
  float f=r.x+0.32*r.z-0.20*r.y;
  float g=r.z-0.35*r.x+0.15*r.y;
  return 0.09+0.22*(h+1.0)
    +1.1*panel(h,0.76,0.11,0.085)
    +0.50*bell(h+0.75,0.12)
    +1.36*panel(f,-0.68,0.11,0.09)
    +0.96*bell(f-0.68,0.19)
    +1.30*panel(g,0.30,0.055,0.047)
    +0.80*bell(g+0.84,0.14);
}
float hash21(vec2 p) {
  vec3 p3=fract(vec3(p.xyx)*vec3(0.1031,0.11369,0.13787));
  p3+=dot(p3,p3.yzx+19.19);
  return fract((p3.x+p3.y)*p3.z);
}
float satinNoise(vec2 p) {
  // Faint hairline grain, faded out at small display sizes.
  p = mat2(0.91355,0.40674,-0.40674,0.91355)*p;
  vec2 grid=p*vec2(5.0,490.0);
  vec2 i=floor(grid), f=smoothstep(vec2(0.0),vec2(1.0),fract(grid));
  float a=mix(hash21(i),hash21(i+vec2(1.0,0.0)),f.x);
  float b=mix(hash21(i+vec2(0.0,1.0)),hash21(i+1.0),f.x);
  return (mix(a,b,f.y)-0.5)*(1.0-smoothstep(0.42,2.1,fwidth(grid.y)));
}
void main(){
  vec3 p=vLocal;
  vec3 n=normalize(vNormal);
  vec3 v=normalize(vEye);
  vec3 r=reflect(-v,n);
  float grazing=1.0-clamp(dot(n,v),0.0,1.0);
  float light=studio(r);
  float key=clamp(0.60+0.40*dot(n,normalize(vec3(-0.5,0.85,0.68))),0.0,1.0);
  float x=p.x-0.54*p.y;
  float u=x+0.56*r.x-0.43*r.y;
  vec3 c=vec3(1.);
  #ifdef SATIN
    // Broad turquoise face, brighter reflections where the strip light crosses.
    float q=0.51+0.18*p.y+0.05*p.x+0.095*r.y-0.058*r.x
      +0.37*bell(u+0.66,0.43)-0.245*bell(u+0.08,0.39)
      +0.43*bell(u-0.65,0.34)-0.27*bell(u-1.14,0.3)
      +0.24*bell(u-1.58,0.35);
    c=mix(vec3(0.012,0.47,0.455),vec3(0.356,0.90,0.815),clamp(q,0.0,1.0));
    c+=vec3(0.34,0.134,0.161)*(bell(u+0.68,0.26)+0.78*bell(u-0.56,0.155));
    c+=vec3(0.105,0.055,0.066)*bell(u+1.56,0.15);
    c+=vec3(0.053,0.046,0.04)*satinNoise(p.xy);
    c+=vec3(0.09,0.046,0.055)*bell(u-0.46,0.072);
    c-=vec3(0.048,0.078,0.066)*bell(u+0.33,0.16);
    c+=vec3(0.24,0.12,0.15)*grazing*grazing;
  #endif
  #ifdef POLISHED
    float f=clamp((light-0.07)*0.56,0.,1.);
    c=mix(vec3(0.008,0.423,0.428),vec3(0.58,0.951,0.898),f);
    c+=0.23*vec3(1.0,0.54,0.55)*smoothstep(1.58,2.34,light);
    c+=vec3(0.30,0.162,0.158)*smoothstep(0.092,0.105,p.z)*key;
  #endif
  #ifdef LIP
    float l=clamp(light*0.54-0.10,0.0,1.0);
    c=mix(vec3(0.0,0.304,0.304),vec3(0.42,0.93,0.837),l);
    c+=vec3(0.38,0.17,0.21)*smoothstep(1.62,2.66,light);
    c*=0.80+0.2*smoothstep(0.082,0.10,p.z);
  #endif
  #ifdef SIDE
    float a=p.z/0.105;
    float t=0.32+0.04*a+0.12*p.y+0.04*p.x+0.20*key
          +0.36*bell(r.x+0.35*r.y+0.67,0.24)
          +0.16*bell(r.y-0.52,0.15)
          -0.20*bell(r.x+0.33*r.z+0.25,0.26);
    float l=clamp((light-0.46)*0.35,0.,1.);
    c=mix(vec3(0.0,0.282,0.29),vec3(0.0,0.705,0.653),t);
    c+=vec3(0.255,0.29,0.281)*l;
    float sideSweep=(p.y+0.18*p.x-0.07*a)+0.62*r.x-0.2*r.y;
    c+=vec3(0.13,0.173,0.16)*bell(sideSweep-0.18,0.30)
       +vec3(0.075,0.10,0.094)*bell(sideSweep-0.12,0.068)
       -vec3(0.01,0.053,0.051)*bell(sideSweep+0.38,0.28);
    c+=vec3(0.11,0.13,0.137)*bell(sideSweep+0.91,0.19);
    c+=vec3(0.07,0.055,0.052)*bell(a+0.81,0.063);
    c*=0.9+0.10*smoothstep(-0.95,0.35,a);
    c+=0.016*satinNoise(vec2(p.x+p.y,p.z));
  #endif
  #ifdef REVERSE
    c=mix(vec3(0.024,0.45,0.435),vec3(0.207,0.785,0.73),
       0.45+0.19*p.y+0.24*bell(u-0.15,0.58)-0.15*bell(u+0.64,0.41));
    c+=vec3(0.11,0.115,0.105)*bell(u+0.95,0.29)+0.033*satinNoise(p.xy);
  #endif
  #ifdef LAKE
    // Read the embedded sRGB albedo in display space to preserve the source hues.
    c=linearToOutputTexel(texture2D(enamel,vUv)).rgb;
    c*=0.942+0.080*key+0.068*r.y;
    float diag=0.84*p.x-p.y-0.036;
    float sweep=diag+0.74*r.x-0.46*r.y;
    float stripe=0.036*bell(sweep+0.73,0.51)+0.035*bell(sweep-0.7,0.52);
    stripe+=0.061*bell(sweep+0.31,0.22);
    stripe+=0.022*smoothstep(-0.003,0.,diag)*bell(diag,0.33);
    c+=vec3(0.68,0.91,0.93)*stripe;
    c+=vec3(0.09,0.14,0.15)*grazing*grazing;
  #endif
  #ifdef PEARL
    float f=clamp(0.26+0.18*key+0.23*light+0.12*n.y+0.11*p.z,0.,1.);
    c=mix(vec3(0.36,0.69,0.67),vec3(0.985,1.,1.),f);
  #endif
  #ifdef PORCELAIN
    float f=clamp(0.923+0.067*p.y+0.055*bell(u+0.2,0.35)+0.064*key,0.0,1.);
    c=vec3(0.977,0.999,1.0)*f;
    c+=vec3(0.048)*bell(u-0.32,0.3);
    c=mix(c,vec3(0.68,0.85,0.84)+0.11*light,clamp(0.80-key,0.,1.));
  #endif
  gl_FragColor=vec4(clamp(c,0.,1.),1.);
}
`;

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const LIFTED = { yaw: 0, pitch: -24, roll: 0 };
// the viewer's sway (one cycle per `duration` seconds)
const sway = (t, k = 1) => {
  const a = t * Math.PI * 2;
  return {
    yaw: -k * (29 * Math.cos(a) - Math.cos(3 * a)),
    pitch: -14 - k * (6 * Math.sin(a + 0.6) + 1.5 * Math.sin(2 * a)),
    roll: -k * (6 * Math.cos(a - 0.5) + 1.75 * Math.sin(2 * a + 0.1)),
  };
};
const mix = (a, b, t) => ({ yaw: a.yaw + (b.yaw - a.yaw) * t, pitch: a.pitch + (b.pitch - a.pitch) * t, roll: a.roll + (b.roll - a.roll) * t });
const easeOutBack = (t) => { const c = 1.25; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

// Rank 1, not 2 (20 Dec demo call: a 2 read as the top score; the closer to 1, the better). The model's numeral is a 2
// (node "Rank 2": Pearl sides, a Porcelain face). It is swapped for a 1 in the same box, depth and materials; the 2's
// contact shadow baked into the enamel is filled from the enamel either side (as onboarding's badge does before its reveal).
export const ENAMEL_NO_TWO = `{
    vec3 t0 = linearToOutputTexel(texture2D(enamel, vUv)).rgb;
    vec3 tl = linearToOutputTexel(texture2D(enamel, vec2(0.30, vUv.y))).rgb;
    vec3 tr = linearToOutputTexel(texture2D(enamel, vec2(0.71, vUv.y))).rgb;
    vec3 fillc = mix(tl, tr, clamp((vUv.x - 0.30) / 0.41, 0., 1.));
    float inX = smoothstep(0.29, 0.32, vUv.x) * (1.0 - smoothstep(0.69, 0.72, vUv.x));
    float inY = smoothstep(0.24, 0.29, vUv.y) * (1.0 - smoothstep(0.74, 0.79, vUv.y));
    c = mix(t0, fillc, inX * inY);
  }`;
export const FRAG_ONE = FRAG.replace('c=linearToOutputTexel(texture2D(enamel,vUv)).rgb;', ENAMEL_NO_TWO);
export function rankOne(THREE, node) {
  const meshes = []; node.traverse((o) => { if (o.isMesh) meshes.push(o); });
  if (!meshes.length) return node;
  const box = new THREE.Box3(); meshes.forEach((m) => { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); });
  const mat = (name) => meshes.map((m) => m.material).find((x) => x.name === name) || meshes[0].material;
  // the 1, in the 2's own drawing box (19.53 × 26.14, y down), mapped onto its mesh
  const W = 19.5321, H = 26.1402; const sx = (box.max.x - box.min.x) / W, sy = (box.max.y - box.min.y) / H;
  const P = (x, y) => [box.min.x + x * sx, box.max.y - y * sy];
  const one = new THREE.Shape();
  one.moveTo(...P(9.6, 0)); one.lineTo(...P(15.15, 0)); one.lineTo(...P(15.15, H)); one.lineTo(...P(9.6, H)); one.lineTo(...P(9.6, 6.2));
  one.lineTo(...P(4.4, 6.2)); one.lineTo(...P(4.4, 2.3)); one.bezierCurveTo(...P(7.4, 2.3), ...P(9.2, 1.6), ...P(9.6, 0));
  const bevel = 0.003; const depth = Math.max(0.005, box.max.z - box.min.z - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(one, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10 });
  g.translate(0, 0, box.min.z + bevel);
  const mesh = new THREE.Mesh(g, [mat('Porcelain'), mat('Pearl')]); mesh.name = 'Rank 1';
  mesh.position.copy(node.position); mesh.quaternion.copy(node.quaternion); mesh.scale.copy(node.scale);
  node.parent.add(mesh); node.parent.remove(node);
  return mesh;
}

async function openStudio(canvas, src) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('./vendor/three/addons/loaders/GLTFLoader.js');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20, 1, 1, 18);
  camera.position.z = 7.2;
  const model = (await new GLTFLoader().loadAsync(src)).scene;
  const mats = new Map(); const maps = new Set(); const geos = new Set();
  model.traverse((o) => {
    if (!o.isMesh) return;
    geos.add(o.geometry);
    const m = o.material; const key = m.name.toUpperCase();
    if (m.map) maps.add(m.map);
    if (!mats.has(key)) mats.set(key, new THREE.ShaderMaterial({ name: m.name, defines: { [key]: 1 }, uniforms: { enamel: { value: m.map } }, vertexShader: VERT, fragmentShader: FRAG_ONE }));
    o.material = mats.get(key); m.dispose();
  });
  let two = null; model.traverse((o) => { if (!two && /rank[\s_]*2/i.test(o.name)) two = o; });
  if (two) geos.add(rankOne(THREE, two).geometry);
  scene.add(model);
  const euler = new THREE.Euler(0, 0, 0, 'ZXY');
  const rad = THREE.MathUtils.degToRad;
  return {
    resize(px) { const s = Math.max(1, Math.round(px)); if (canvas.width !== s || canvas.height !== s) renderer.setSize(s, s, false); },
    draw({ yaw, pitch, roll }) { euler.set(rad(pitch), rad(yaw), rad(roll)); model.rotation.copy(euler); renderer.render(scene, camera); },
    dispose() { maps.forEach((t) => t.dispose()); mats.forEach((m) => m.dispose()); geos.forEach((g) => g.dispose()); renderer.dispose(); },
  };
}

export function mountBadge(root, { src = 'img/bmr3d/bmr-2.glb', duration = 6, strength = 1, tilt = root } = {}) {
  const canvas = root.querySelector('canvas');
  let studio = null, loading = false, revealed = false, inView = false, raf = 0, last = 0, phase = 0, t0 = 0;
  const aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  const fit = () => studio && studio.resize(Math.min(2048, canvas.clientWidth * Math.min(2.5, Math.max(2, devicePixelRatio || 1))));

  const frame = (now) => {
    raf = 0;
    if (!studio || !revealed || document.hidden || !inView) return;
    if (reduce.matches) { studio.draw(LIFTED); return; }
    if (last) phase = (phase + (now - last) / (duration * 1000)) % 1;
    last = now;
    cur.x += (aim.x - cur.x) * 0.08; cur.y += (aim.y - cur.y) * 0.08;
    let pose = sway(phase, strength);
    const intro = Math.min(1, (now - t0) / 1400);
    if (intro < 1) pose = mix({ yaw: -100, pitch: -14, roll: 0 }, pose, easeOutBack(intro));
    studio.draw({ yaw: pose.yaw + cur.x * 16, pitch: pose.pitch - cur.y * 10, roll: pose.roll });
    raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

  async function load() {
    if (loading) return; loading = true;
    try { studio = await openStudio(canvas, src); fit(); if (revealed) show(); }
    catch (e) { root.classList.add('is-static'); }
  }
  function show() {
    root.classList.add('is-3d');
    t0 = performance.now(); phase = 0; kick();
  }

  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView && !reduce.matches) { load(); kick(); } }, { rootMargin: '200px' }).observe(root);
  new ResizeObserver(() => { fit(); if (studio && revealed) { if (reduce.matches) studio.draw(LIFTED); kick(); } }).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); root.classList.remove('is-3d'); root.classList.add('is-static'); });
  tilt.addEventListener('pointermove', (e) => { const r = tilt.getBoundingClientRect(); aim.x = (e.clientX - r.left) / r.width * 2 - 1; aim.y = (e.clientY - r.top) / r.height * 2 - 1; });
  tilt.addEventListener('pointerleave', () => { aim.x = 0; aim.y = 0; });

  return {
    reveal() {
      if (revealed) return; revealed = true;
      root.classList.add('is-on');
      if (studio) show();
    },
  };
}

// One badge per view, laid over the picture slot of the "Check business health" card while that card is in the frame.
// show(): takes over from the still image at the same pose (lifted), turns once all the way round, then sways and
// tilts towards the pointer. hide(): hands back to the still image so the card can slide away with it.
export function framedBadge(root, { src = 'img/bmr3d/bmr-2.glb', tilt = root, duration = 6 } = {}) {
  const canvas = root.querySelector('canvas');
  let studio = null, loading = null, on = false, raf = 0, last = 0, phase = 0, t0 = 0;
  const aim = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  const fit = () => studio && studio.resize(Math.min(2048, canvas.clientWidth * Math.min(2.5, Math.max(2, devicePixelRatio || 1))));
  const SPIN = 1700;
  const frame = (now) => {
    raf = 0;
    if (!studio || !on || document.hidden) return;
    const k = Math.min(1, (now - t0) / SPIN);
    if (last && k >= 1) phase = (phase + (now - last) / (duration * 1000)) % 1;
    last = now;
    cur.x += (aim.x - cur.x) * 0.08; cur.y += (aim.y - cur.y) * 0.08;
    let pose;
    if (k < 1) {
      // from the still image's pose: -360° is the same view, so the turn starts seamlessly and eases to rest
      const base = mix(LIFTED, sway(0), k);
      pose = { ...base, yaw: base.yaw - 360 * (1 - easeOutBack(k)) };
    } else pose = sway(phase);
    studio.draw({ yaw: pose.yaw + cur.x * 16, pitch: pose.pitch - cur.y * 10, roll: pose.roll });
    raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };
  const load = () => loading || (loading = openStudio(canvas, src).then((s) => { studio = s; fit(); return s; }).catch(() => null));
  new ResizeObserver(fit).observe(canvas);
  document.addEventListener('visibilitychange', kick);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); studio = null; root.classList.remove('is-on'); });
  tilt.addEventListener('pointermove', (e) => { const r = tilt.getBoundingClientRect(); aim.x = (e.clientX - r.left) / r.width * 2 - 1; aim.y = (e.clientY - r.top) / r.height * 2 - 1; });
  tilt.addEventListener('pointerleave', () => { aim.x = 0; aim.y = 0; });
  if (!reduce.matches) load();
  return {
    async show() {
      if (reduce.matches) return;
      on = true;
      const s = await load(); if (!s || !on) return;
      studio.draw(LIFTED);              // first frame matches the still image exactly
      root.classList.add('is-on');
      t0 = performance.now(); phase = 0; kick();
    },
    hide() { on = false; root.classList.remove('is-on'); },
  };
}
