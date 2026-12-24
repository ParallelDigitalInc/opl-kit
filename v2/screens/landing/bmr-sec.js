// MSME47 landing · "Know your business health." (Proposed motion, 16 Dec; storyboard v2 in Figma playground 7, 988:5401).
// Ported from the Next.js prototype (Documents/OPL/msme47-bmr-3d) to the kit's vendored three.js.
// The section pins for a few screens of scroll: the copy steps through three beats while the stage plays
//   documents stacking up → a 3D gauge loading and sweeping to the rank → two swift turns that hand over to Shreya's
//   BMR badge (same model and studio shader as bmr3d.js) when the gauge passes edge-on → one shimmer across the badge.
// The spin plays in time once you pass it (and reverses if you scroll back); everything else follows the scroll.
// It opens on a reveal (17 Dec; ref HiKeys: one object alone on a white stage, its name set large): played once, on its
// own clock, not scrubbed — the badge rises in mono with no numeral, colour fills it, one shine, "Bharat MSME Rank" fades
// up beneath; scrolling on clears it and the documents start. The visitor's own rank only arrives at the end.
// Reduced motion: no pin, no reveal, the final badge and all three beats. No WebGL: the badge poster stands in.
import { VERT, FRAG } from './bmr3d.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => t * t * (3 - 2 * t);
const easeOutCubic = (t) => 1 - (1 - t) ** 3;
const easeOutBack = (t, c = 1.05) => 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
const ease5 = (t) => (t < 0.5 ? 16 * t ** 5 : 1 - (-2 * t + 2) ** 5 / 2);

const RANK = 2; // sample, illustrative (as on the current page)
const A0 = 140, SPAN = 260, SEG = SPAN / 10, GAP = 1.6; // the gauge, in bmr.js terms (SVG degrees, y down)
const BAND = (k) => (k <= 3 ? 'ex' : k <= 7 ? 'mod' : 'work');
const LABEL = { ex: 'Excellent', mod: 'Moderate', work: 'Needs work' };
const DOT = { ex: '#69D4DC', mod: '#FAD978', work: '#F7C9B5' };        // the product's rank colours (as bmr.css)
// gauge segments are lit by the badge's own studio shader: each tone is a [shadow, highlight] pair, like the badge's
// polished teal (0.008,0.423,0.428 → 0.58,0.951,0.898). Excellent uses exactly the badge's teal, so the hand-over matches.
const TONE = {
  track: [[0.52, 0.57, 0.61], [0.93, 0.95, 0.96]],
  ex: [[0.008, 0.423, 0.428], [0.58, 0.951, 0.898]],
  mod: [[0.80, 0.56, 0.06], [1.0, 0.93, 0.62]],
  work: [[0.82, 0.42, 0.27], [1.0, 0.86, 0.76]],
};
const LIT = { ex: '#14A39B', mod: '#E0A21C', work: '#E07A52' };        // the knob's ring
const knobAngle = (s) => A0 + SPAN + (A0 + (RANK - 1) * SEG - (A0 + SPAN)) * s;
const rankAt = (s) => Math.max(RANK, Math.min(10, Math.ceil((knobAngle(s) - A0) / SEG - 1e-6)));

// scroll map, 0–1 of the pinned run
const P = { exit: [0.03, 0.09], docsIn: [0.06, 0.1], docs: [0.08, 0.32], collapse: [0.32, 0.4], appear: [0.35, 0.45], sweep: [0.45, 0.63], spinOn: 0.67, spinOff: 0.63, beat2: 0.38, beat3: 0.71 };
// the reveal's clock, in ms from its start: an empty beat, the rise, the colour, one shine, the name
const RV = { rise: [400, 1000], color: [1000, 1500], shine: [1450, 2100], name: [1600, 2100] };
const SPIN_MS = 1150, SWAP = 450, TURN = 720;
const spinYaw = (k) => -TURN * easeOutBack(ease5(clamp(k)), 0.9);

// the shimmer: a soft band, a bright core and a fainter trailing line, swept diagonally across every badge material
const SHINE_FRAG = FRAG
  .replace('float bell(float x, float radius) {', 'uniform float uShine;\nuniform float uShineAmt;\nuniform float uMono;\nuniform float uFlat;\nfloat bell(float x, float radius) {')
  // the reveal shows the idea of BMR, not a rank: the enamel's baked numeral is evened out to plain teal
  .replace('c=linearToOutputTexel(texture2D(enamel,vUv)).rgb;', 'c=mix(linearToOutputTexel(texture2D(enamel,vUv)).rgb,vec3(0.10,0.35,0.35),uFlat);')
  .replace('  gl_FragColor=vec4(clamp(c,0.,1.),1.);', `  float sd=0.84*p.x-p.y;
  float sh=0.42*bell(sd-uShine,0.34)+0.62*bell(sd-uShine,0.06)+0.26*bell(sd-uShine+0.32,0.035);
  c=mix(c,vec3(dot(c,vec3(0.3,0.59,0.11)))*vec3(0.97,0.99,1.0),uMono);
  c+=vec3(0.86,1.0,0.97)*sh*uShineAmt;
  gl_FragColor=vec4(clamp(c,0.,1.),1.);`);

// the gauge's shader: the badge's studio lighting (studio(), bell(), satinNoise() from FRAG), one tone per segment
const GAUGE_FRAG = FRAG.slice(0, FRAG.indexOf('void main(){')) + `
uniform vec3 uDark;
uniform vec3 uLight;
uniform float uOpacity;
void main(){
  vec3 n=normalize(vNormal);
  vec3 v=normalize(vEye);
  vec3 r=reflect(-v,n);
  float light=studio(r);
  float key=clamp(0.60+0.40*dot(n,normalize(vec3(-0.5,0.85,0.68))),0.0,1.0);
  float f=clamp((light-0.07)*0.56,0.,1.);
  vec3 c=mix(uDark,uLight,f);
  c+=0.20*vec3(1.0,0.95,0.92)*smoothstep(1.58,2.34,light);
  c*=0.82+0.18*key;
  c+=vec3(0.05)*satinNoise(vLocal.xy*1.6);
  gl_FragColor=vec4(clamp(c,0.,1.),uOpacity);
}
`;

const sway = (t, k = 0.55) => {
  const a = t * Math.PI * 2;
  return { yaw: -k * (29 * Math.cos(a) - Math.cos(3 * a)), pitch: -14 - k * (6 * Math.sin(a + 0.6) + 1.5 * Math.sin(2 * a)), roll: -k * (6 * Math.cos(a - 0.5) + 1.75 * Math.sin(2 * a + 0.1)) };
};

// shared state: the scroll loop writes, the 3D loop reads
const S = { p: 0, appear: 0, sweep: 0, spin: 0, shine: -9, shineAmt: 0, settled: 0, px: 0, py: 0, one: [0, 0], ten: [0, 0], rv: 0, rvMono: 1, rvExit: 0 };

async function openStage(canvas, src) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('./vendor/three/addons/loaders/GLTFLoader.js');
  const { RoomEnvironment } = await import('./vendor/three/addons/environments/RoomEnvironment.js');
  const rad = THREE.MathUtils.degToRad;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(20, 1, 1, 30);
  camera.position.z = 10;
  scene.add(new THREE.AmbientLight(0xffffff, 0.45));
  const key = new THREE.DirectionalLight(0xffffff, 1.25); key.position.set(-3, 4, 5); scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 0.35); fill.position.set(4, -2, 3); scene.add(fill);

  // gauge: ten extruded segments, a puck for the knob
  const R = 1.42, W = 0.2, DEPTH = 0.16, th = (a) => rad(-a);
  const V3 = (a) => new THREE.Vector3(...a);
  const TRACK = TONE.track.map(V3), TEAL = TONE.ex.map(V3);
  const gauge = new THREE.Group(); scene.add(gauge);
  const segs = [];
  for (let k = 1; k <= 10; k++) {
    const a1 = A0 + (k - 1) * SEG + GAP / 2, a2 = A0 + k * SEG - GAP / 2;
    const s = new THREE.Shape();
    s.absarc(0, 0, R + W / 2, th(a1), th(a2), true);
    s.absarc(0, 0, R - W / 2, th(a2), th(a1), false);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 4, curveSegments: 18 });
    geo.translate(0, 0, -DEPTH / 2);
    const mat = new THREE.ShaderMaterial({ uniforms: { uDark: { value: TRACK[0].clone() }, uLight: { value: TRACK[1].clone() }, uOpacity: { value: 0 } }, vertexShader: VERT, fragmentShader: GAUGE_FRAG, transparent: true });
    const mesh = new THREE.Mesh(geo, mat); gauge.add(mesh);
    segs.push({ k, mesh, mat, band: TONE[BAND(k)].map(V3), mid: A0 + (k - 0.5) * SEG });
  }
  const knob = new THREE.Group(); gauge.add(knob);
  const puckMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 0.6 });
  const ringMat = new THREE.MeshPhysicalMaterial({ color: LIT.work, roughness: 0.3, clearcoat: 1, envMapIntensity: 0.5 });
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 40), puckMat); puck.rotation.x = Math.PI / 2; knob.add(puck);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.03, 16, 48), ringMat); ring.position.z = 0.051; knob.add(ring);

  // badge: Shreya's model with the studio shader, plus the shimmer uniforms
  const uniforms = { uShine: { value: -9 }, uShineAmt: { value: 0 }, uMono: { value: 0 }, uFlat: { value: 0 } };
  const badge = new THREE.Group(); scene.add(badge);
  const model = (await new GLTFLoader().loadAsync(src)).scene;
  const mats = new Map();
  model.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material; const k = m.name.toUpperCase();
    if (!mats.has(k)) mats.set(k, new THREE.ShaderMaterial({ name: m.name, defines: { [k]: 1 }, uniforms: { enamel: { value: m.map }, ...uniforms }, vertexShader: VERT, fragmentShader: SHINE_FRAG }));
    o.material = mats.get(k);
  });
  const numeral = []; // the rank's mesh: hidden while the badge is only the idea of BMR (the reveal)
  model.traverse((o) => { if (o.isMesh && /rank/i.test(o.name + ' ' + (o.parent?.name || ''))) numeral.push(o); });
  badge.add(model);

  const euler = new THREE.Euler(0, 0, 0, 'ZXY');
  const v = new THREE.Vector3();
  const cur = { x: 0, y: 0 };
  let w = 1, h = 1;
  return {
    resize(cw, ch) {
      w = Math.max(1, cw); h = Math.max(1, ch);
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
    },
    draw(t) {
      cur.x += (S.px - cur.x) * 0.06; cur.y += (S.py - cur.y) * 0.06;
      const yaw = spinYaw(S.spin), yawAbs = Math.abs(yaw), onBadge = yawAbs >= SWAP;
      // gauge
      gauge.visible = !onBadge && S.appear > 0.001;
      euler.set(rad(-16 + 3 * Math.sin(t * 0.5) - cur.y * 6), rad(yaw + 5 * Math.sin(t * 0.4) + cur.x * 10), 0);
      gauge.rotation.copy(euler);
      gauge.scale.setScalar(1 - 0.24 * smooth(clamp(yawAbs / SWAP)));
      const a = knobAngle(S.sweep), toTeal = clamp(yawAbs / 360);
      for (const s of segs) {
        const ap = smooth(clamp((S.appear - ((10 - s.k) / 9) * 0.45) / 0.55)); // load up from the back, 10 first
        s.mesh.scale.setScalar(0.72 + 0.28 * ap);
        const lit = clamp((s.mid - a) / (SEG * 0.6) + 0.5);                 // lights once the knob passes its middle
        s.mesh.position.z = -0.6 * (1 - ap) + 0.05 * Math.sin(Math.PI * lit);
        const u = s.mat.uniforms; u.uOpacity.value = ap;
        u.uDark.value.copy(TRACK[0]).lerp(s.band[0], lit).lerp(TEAL[0], toTeal);
        u.uLight.value.copy(TRACK[1]).lerp(s.band[1], lit).lerp(TEAL[1], toTeal);
      }
      const tk = th(a);
      knob.position.set(R * Math.cos(tk), R * Math.sin(tk), DEPTH / 2 + 0.05);
      knob.scale.setScalar(0.001 + clamp((S.appear - 0.55) / 0.3) * (1 - clamp(yawAbs / 120)));
      ringMat.color.set(LIT[BAND(rankAt(S.sweep))]);
      gauge.updateMatrixWorld();
      const end = (ang, out) => {
        const t2 = th(ang);
        v.set((R + 0.02) * Math.cos(t2), (R + 0.02) * Math.sin(t2) - 0.34, 0).applyMatrix4(gauge.matrixWorld).project(camera);
        out[0] = (v.x * 0.5 + 0.5) * w; out[1] = (-v.y * 0.5 + 0.5) * h;
      };
      end(A0 + SEG * 0.5, S.one); end(A0 + SEG * 9.5, S.ten);
      // badge: the reveal (before the documents), or the result (after the spin)
      const revealing = !onBadge && S.rv > 0.001 && S.rvExit < 0.999;
      badge.visible = onBadge || revealing;
      numeral.forEach((m) => { m.visible = !revealing; });
      const idle = sway(t / 6), st = S.settled;
      if (revealing) {
        const rise = easeOutCubic(S.rv), out = smooth(S.rvExit), calm = sway(t / 9, 0.22);
        badge.position.y = 0.12 - 0.32 * (1 - rise) + 0.18 * out;
        euler.set(rad(-8 + calm.pitch * 0.4 - cur.y * 6), rad(calm.yaw + cur.x * 10), rad(calm.roll));
        badge.scale.setScalar((0.96 + 0.04 * rise) * (1 - 0.9 * out) * (0.001 + 0.999 * clamp(S.rv * 4)));
        uniforms.uMono.value = S.rvMono; uniforms.uFlat.value = 1;
      } else {
        badge.position.y = 0.12;
        euler.set(rad(-14 * (1 - st) + idle.pitch * st - cur.y * 8), rad(yaw + idle.yaw * st + cur.x * 14), rad(idle.roll * st));
        badge.scale.setScalar(1 + 0.22 * (1 - easeOutBack(clamp((yawAbs - SWAP) / 270), 0.6)));
        uniforms.uMono.value = 0; uniforms.uFlat.value = 0;
      }
      badge.rotation.copy(euler);
      uniforms.uShine.value = S.shine; uniforms.uShineAmt.value = S.shineAmt;
      renderer.render(scene, camera);
    },
  };
}

export function mountBmrSection(sec) {
  const $ = (s) => sec.querySelector(s);
  const stage = $('.bms__stage'), canvas = $('.bms__canvas');
  const num = $('.bms__num'), band = $('.bms__band'), one = $('.bms__end--1'), ten = $('.bms__end--10');
  const stack = $('.bms__docs'), cards = [...sec.querySelectorAll('.bms__doc')], status = $('.bms__status'), after = $('.bms__after');
  const beats = [...sec.querySelectorAll('.bms__beat')], prog = [...sec.querySelectorAll('.bms__progress i')];
  const name = $('.bms__name');
  let rvT0 = 0, rvSkip = false; // the reveal plays once per visit
  let gl = null, loading = false, raf = 0, inView = false;
  let spinTarget = 0, spinFrom = 0, spinT0 = 0, doneAt = 0, shineT0 = -1, lastBeat = -1;

  const fit = () => { if (gl) { const r = canvas.getBoundingClientRect(); gl.resize(r.width, r.height); } };
  const load = async () => {
    if (loading) return; loading = true;
    try { gl = await openStage(canvas, 'img/bmr3d/bmr-2.glb'); fit(); sec.classList.add('is-3d'); }
    catch (e) { sec.classList.add('is-static'); }
  };

  const setBeat = (b) => {
    if (b === lastBeat) return; lastBeat = b;
    beats.forEach((el, i) => { el.dataset.on = reduce.matches || i === b ? '1' : '0'; el.toggleAttribute('inert', !reduce.matches && i !== b); });
    prog.forEach((el, i) => { el.dataset.on = i <= b ? '1' : '0'; });
  };

  const tick = (now) => {
    raf = 0;
    if (!inView) return;
    raf = requestAnimationFrame(tick);
    let p = 1;
    if (!reduce.matches) { const r = sec.getBoundingClientRect(); p = clamp(-r.top / Math.max(1, r.height - innerHeight)); }
    S.p = p;

    // the reveal: starts as the section settles into its pin; skipped if you arrive already past it
    if (!rvT0 && !rvSkip && !reduce.matches) {
      const top = sec.getBoundingClientRect().top;
      if (p > 0.05) rvSkip = true; else if (gl && top <= innerHeight * 0.2) rvT0 = now; // waits for the model
    }
    const rk = rvT0 ? now - rvT0 : 0, seg = ([a, b]) => clamp((rk - a) / (b - a));
    S.rv = rvT0 ? seg(RV.rise) : 0;
    S.rvMono = 1 - smooth(seg(RV.color));
    S.rvExit = rvT0 ? smooth(clamp((p - P.exit[0]) / (P.exit[1] - P.exit[0]))) : 1;
    if (name) name.style.opacity = String(rvT0 ? smooth(seg(RV.name)) * (1 - S.rvExit) : 0);
    const docsIn = rvSkip || reduce.matches ? 1 : smooth(clamp((p - P.docsIn[0]) / (P.docsIn[1] - P.docsIn[0])));

    // documents: three uploads, then the stack collapses into the gauge
    const u = clamp((p - P.docs[0]) / (P.docs[1] - P.docs[0])) * 3, front = Math.min(2, Math.floor(u));
    let done = 0;
    cards.forEach((c, i) => {
      const d = clamp(u - i), depth = front - i;
      if (d >= 1) done++;
      c.dataset.state = depth < 0 ? 'queued' : d >= 1 ? 'done' : 'up';
      c.dataset.depth = String(Math.max(-1, depth));
      c.style.transform = depth < 0 ? 'translateY(116px)' : `translateY(${-18 * depth}px) scale(${1 - 0.06 * depth})`;
      c.style.opacity = depth < -1 ? '0' : '1';
      c.style.zIndex = String(10 - Math.max(0, depth));
      c.style.setProperty('--up', d);
    });
    status.textContent = done >= 3 ? '3 of 3 read' : `Reading your business · ${done} of 3`;
    const col = smooth(clamp((p - P.collapse[0]) / (P.collapse[1] - P.collapse[0])));
    stack.style.transform = `translateY(${col * 30}px) scale(${1 - 0.45 * col})`;
    stack.style.opacity = String(docsIn * (1 - col));

    // gauge
    S.appear = smooth(clamp((p - P.appear[0]) / (P.appear[1] - P.appear[0])));
    S.sweep = easeOutCubic(clamp((p - P.sweep[0]) / (P.sweep[1] - P.sweep[0])));

    // spin: in time, forward past spinOn, back below spinOff
    const want = reduce.matches ? 1 : p >= P.spinOn ? 1 : p < P.spinOff ? 0 : spinTarget;
    if (want !== spinTarget) { spinFrom = S.spin; spinTarget = want; spinT0 = now; if (!want) { doneAt = 0; shineT0 = -1; } }
    if (reduce.matches) S.spin = 1;
    else { const span = Math.abs(spinTarget - spinFrom) * SPIN_MS; S.spin = spinFrom + (spinTarget - spinFrom) * (span ? clamp((now - spinT0) / span) : 1); }
    if (spinTarget === 1 && S.spin >= 1 && !doneAt) { doneAt = now; shineT0 = reduce.matches ? -1 : now - 120; }
    S.settled = doneAt && !reduce.matches ? smooth(clamp((now - doneAt) / 900)) : 0;
    if (shineT0 > 0) {
      const k = clamp((now - shineT0) / 1250);
      S.shine = -2.4 + 4.8 * easeOutCubic(k); S.shineAmt = Math.sin(Math.PI * k);
      if (k >= 1) shineT0 = -1;
    } else if (rvT0 && rk < RV.shine[1] && S.rvExit < 1) {
      const k = seg(RV.shine); // the reveal's one shine
      S.shine = -2.4 + 4.8 * easeOutCubic(k); S.shineAmt = Math.sin(Math.PI * k) * (1 - S.rvExit);
    } else S.shineAmt = 0;

    // number, band and the scale ends over the gauge
    const fade = clamp(S.spin / 0.22), rank = rankAt(S.sweep), b = BAND(rank);
    num.textContent = String(rank);
    num.style.opacity = String(S.appear * (1 - fade));
    num.style.transform = `translate(-50%, -50%) scale(${1 - 0.25 * fade})`;
    band.lastChild.textContent = LABEL[b]; band.firstChild.style.background = DOT[b];
    band.style.opacity = String(clamp((S.appear - 0.6) / 0.4) * (1 - fade));
    const eo = String(clamp((S.appear - 0.7) / 0.3) * (1 - fade));
    one.style.transform = `translate(${S.one[0]}px, ${S.one[1]}px) translate(-50%, -50%)`; one.style.opacity = eo;
    ten.style.transform = `translate(${S.ten[0]}px, ${S.ten[1]}px) translate(-50%, -50%)`; ten.style.opacity = eo;
    after.dataset.on = (reduce.matches || S.settled > 0.15) ? '1' : '0';

    setBeat(p < P.beat2 ? 0 : p < P.beat3 ? 1 : 2);
    if (gl) gl.draw(now / 1000);
  };
  const kick = () => { if (!raf && inView) raf = requestAnimationFrame(tick); };

  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) { load(); kick(); } }, { rootMargin: '300px' }).observe(sec);
  // 18 Dec (lag): build the 3D stage while the browser is idle after load, so the ~300 ms of setup never lands mid-scroll
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 6000 }) : setTimeout(fn, 2500));
  if (document.readyState === 'complete') idle(load); else addEventListener('load', () => idle(load), { once: true });
  new ResizeObserver(fit).observe(canvas);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; sec.classList.remove('is-3d'); sec.classList.add('is-static'); });
  stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(); S.px = ((e.clientX - r.left) / r.width) * 2 - 1; S.py = ((e.clientY - r.top) / r.height) * 2 - 1; });
  stage.addEventListener('pointerleave', () => { S.px = 0; S.py = 0; });
  stage.addEventListener('pointerenter', () => { if (doneAt && !reduce.matches && shineT0 < 0) shineT0 = performance.now(); }); // hover replays the shimmer
  reduce.addEventListener('change', () => { lastBeat = -1; sec.classList.toggle('is-reduced', reduce.matches); kick(); });
  sec.classList.toggle('is-reduced', reduce.matches);
  setBeat(0);
}
