// Rank story (24 Dec, Shreya: "create some anticipation and excitement around the Bharat MSME rank"). Desktop, ?story=rank.
//   1. After sign in the picture shows one place: the owner's business, an established factory already at work.
//   2. Each record that comes in moves the view to the part it's about: Udyam the main building, GST the goods going out,
//      income tax the second building, bank statements the whole site. The business never looks small or half built
//      (24 Dec, Shreya: "would this BG make sense or would it downsell").
//   3. One thing to look at at a time ("I don't know where to look"): while a step asks for something the picture has no
//      words on it. When a record lands, one message says what it told us. Then the form has the floor again.
//   4. The check: the view opens to the whole screen and a scan crosses it, naming the five checks one by one.
//   5. A pause, then the reveal: the badge rises from behind the factory, turns once, and the rank lands.
// The number is never hinted at before the reveal. After it, flow.js hands the badge over to the dashboard as before.
// It's one picture (factory.webp) under one camera, so every move is a single transform.
import { BAL, book, crore, lakh } from '../../js/books.js';

const NAMES = { gst: 'GST', itr: 'Income tax', bank: 'Bank statements' };
const RANK = 1;
const W = 1280; const H = 1680; const SKY = 720; // the picture's size in its own units; SKY is the extra sky on top
// The camera beside the form: the middle, how much width it takes in, and where the ground is cut
const CAM = { none: [530, 500, 770], udyam: [570, 700, 850], gst: [985, 590, 850], itr: [300, 600, 850], bank: [690, 1080, 960] };
const ROOF = 405; // the main building's roofline: on the full screen it sits below the middle of the sky, where the badge comes up
// The five checks, in order, and the record each one reads
const CHECKS = [['Consistency', 'all'], ['Cash flow', 'bank'], ['Financial strength', 'itr'], ['Business activity', 'gst'], ['Credit behaviour', 'credit']];
const EACH_MS = 1150; const SCAN_MS = EACH_MS * CHECKS.length;
const WIDEN_MS = 1800;

export function rankStory(k) {
  const { app, state, FORM, formOf, VALID, SCENE, btn, primary, later, replay, reduced } = k;
  const year = book('2025-26');
  // What each record told us (the demo business's own figures, as its dashboard shows them) and which part of the rank it is
  const FACT = {
    udyam: ['In business since 2016', 'This is where your Bharat MSME Rank starts.'],
    gst: [`${crore(year.rev)} in sales`, 'This is the business activity part of your Bharat MSME Rank.'],
    itr: [`${lakh(year.pat)} net profit`, 'This is the financial strength part of your Bharat MSME Rank.'],
    bank: [`${lakh(BAL[BAL.length - 1])} balance`, 'This is the cash flow part of your Bharat MSME Rank.'],
  };
  const FOUND = { all: 'your details match', bank: FACT.bank[0], itr: FACT.itr[0], gst: FACT.gst[0], credit: 'report found' };

  /* ---------------- Which records are in ---------------- */
  // 'in' | 'skipped' | 'now' (this step asks for it) | 'todo'
  const recordState = () => {
    const S = state(); const form = formOf(); const at = form === 'building' ? 99 : FORM.indexOf(form === 'upload' ? 'accounts' : form);
    const st = {}; const i = (r) => FORM.indexOf(r);
    st.udyam = at >= i('business') ? 'in' : at >= i('udyam') ? 'now' : 'todo';
    st.pan = st.udyam;
    st.credit = at > i('business') ? 'in' : 'todo'; // the bureau report needs a confirmed PAN
    [['gst', 'gst', 'gst'], ['itr', 'itr', 'itr'], ['bank', 'bank', 'accounts']].forEach(([r, from, to]) => {
      if (at > i(to)) st[r] = S.skipped.has(r) ? 'skipped' : 'in';
      else if (at >= i(from)) st[r] = (form === 'gst' && VALID.gst() && S.route !== 'ai') || (form === 'itr' && VALID.itr()) ? 'in' : 'now';
      else st[r] = 'todo';
    });
    return st;
  };
  const GROWS = ['udyam', 'gst', 'itr', 'bank'];
  const newest = (st) => GROWS.filter((r) => st[r] === 'in').pop();
  const missing = (st) => Object.keys(NAMES).filter((r) => st[r] === 'skipped').map((r, i) => (i ? NAMES[r].replace(/^[IB]/, (c) => c.toLowerCase()) : NAMES[r]));
  const list = (a) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);

  /* ---------------- The place and the camera ---------------- */
  const pic = (n = '') => `<img class="dsc" src="${SCENE(n)}" alt="" draggable="false">`;
  // Where the picture sits for a view: beside the form by record, or 'wide' on the whole screen
  const view = (w, h, at) => {
    if (at === 'wide') { const z = Math.max(w / W, h / H); return [(w - W * z) / 2, -Math.max(0, Math.min(SKY + ROOF - 0.42 * h / z, H - h / z)) * z, z]; }
    const [cx, cw, ground] = CAM[at]; const z = Math.max(w / cw, h / H); const x = Math.min(Math.max(cx - w / z / 2, 0), W - w / z);
    return [-x * z, -Math.max(0, ground + SKY - h / z) * z, z];
  };
  const aim = (box, [x, y, z]) => box.querySelectorAll('.dsc').forEach((el) => { el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${z.toFixed(4)})`; });
  // Move without the glide: the first placing, and when the window changes size
  const cut = (box, v) => { box.classList.add('is-cut'); aim(box, v); void box.offsetWidth; box.classList.remove('is-cut'); };
  const watch = (box, at) => { let seen = false; new ResizeObserver((_, o) => { if (!box.isConnected) { if (seen) o.disconnect(); return; } if (seen) cut(box, view(box.offsetWidth, box.offsetHeight, at())); seen = true; }).observe(box); };

  /* ---------------- Beside the form ---------------- */
  // The step a record lands on: its message belongs there, and leaves with it
  const LANDS = { business: 'udyam', gst: 'gst', itr: 'itr', address: 'bank' };
  const message = (st) => {
    const form = formOf(); const r = LANDS[form]; const out = missing(st);
    if (form === 'consent') return ['Your Bharat MSME Rank', 'A health score for your business, from 1 to 10. 1 is the healthiest.'];
    if (r && st[r] === 'in') return FACT[r];
    if (form === 'address' && out.length) return ['You can add the rest later', `${list(out)} ${out.length > 1 || out[0].endsWith('statements') ? 'are' : 'is'} not added yet.`];
    return null;
  };
  const words2 = (m) => (m ? `<h2 class="dob-panel__h">${m[0]}</h2><p class="dob-panel__s">${m[1]}</p>` : '');
  const panel = () => `<aside class="dob-sky dst" data-panel="story" aria-label="Your Bharat MSME Rank"><div class="dsw" aria-hidden="true">${pic()}</div><div class="dst-tx" aria-live="polite"></div></aside>`;
  const sync = () => {
    const el = app.querySelector('.dst:not(.dob-sky--out)'); if (!el) return;
    const st = recordState(); const box = el.querySelector('.dsw'); const at = newest(st) || 'none'; const first = !el.dataset.cam;
    if (el.dataset.cam !== at) { el.dataset.cam = at; const v = view(box.offsetWidth, box.offsetHeight, at); if (first) { cut(box, v); watch(box, () => el.dataset.cam); } else { void box.offsetWidth; aim(box, v); } }
    const m = message(st); const key = m ? m.join('|') : ''; const tx = el.querySelector('.dst-tx');
    if (el.dataset.msg === key) return; el.dataset.msg = key;
    if (first) { tx.innerHTML = words2(m); return; }
    // the old words go first, the camera sets off, then the new words arrive as it settles
    tx.classList.add('is-out');
    setTimeout(() => { if (el.dataset.msg !== key) return; tx.innerHTML = words2(m); tx.classList.remove('is-out'); if (m) replay(tx, 'dst-in'); }, reduced ? 0 : m ? 900 : 240);
  };
  const mount = () => sync();

  /* ---------------- The check, the pause and the reveal ---------------- */
  const scale = () => `<div class="dst-scale"><ol role="img" aria-label="Scale from 1 to 10. Your rank is ${RANK}. 1 is the healthiest, 10 needs the most attention.">${Array.from({ length: 10 }, (_, i) => `<li data-n="${i + 1}"><i></i><span>${i + 1}</span></li>`).join('')}</ol><p><span>Healthiest</span><span>Needs most attention</span></p></div>`;
  const has = (st, r) => r === 'all' || st[r] !== 'skipped';
  const words = (at) => (at === 'scan' ? '<h1 class="dob-title">Checking your business</h1><p class="dob-sub" data-now>Five checks for your Bharat MSME Rank.</p>'
    : at === 'ready' ? `<h1 class="dob-title">Your Bharat MSME Rank is ready</h1><p class="dob-sub">It runs from 1 to 10. 1 is the healthiest.</p>${primary('Reveal my rank', 'story-reveal')}` : '');
  const result = () => `<div class="dst-result"><div><h1 class="dob-title">Your Bharat MSME Rank is ${RANK}</h1><p class="dob-sub">Excellent. Your business is in very good financial health.</p></div>${scale()}${primary('Go to dashboard', 'dash')}</div>`;
  // The factory once more, above the badge, so the badge can come up from behind it
  const front = () => `<div class="dsw dsw--front" aria-hidden="true">${pic()}</div>`;
  const CONFETTI = Array.from({ length: 44 }, (_, i) => { const a = (i * 137.5) % 360; const far = 210 + ((i * 53) % 260); return `<i style="--x:${Math.round(Math.cos(a) * far)}px;--y:${Math.round(-90 - ((i * 71) % 190))}px;--r:${(i * 97) % 720}deg;--d:${(i * 37) % 260}ms"></i>`; }).join('');
  const check = () => { const { at } = state();
    return `<section class="screen dob dob-build dst-build" data-at="${at}"><div class="dsw" aria-hidden="true">${pic()}${at === 'scan' ? `<div class="dsc-scan"><div>${pic('-grey')}</div></div>` : ''}</div>
      <div class="dob-orbit" aria-hidden="true"><div class="dob-rank"><canvas class="dob-rank__canvas"></canvas><img class="dst-shield" src="${k.SHIELD}" alt=""><b class="dst-num">${RANK}</b><img class="dob-rank__poster" alt=""></div></div>
      ${front()}<div class="dst-bits" aria-hidden="true">${CONFETTI}</div><i class="dob-out" aria-hidden="true"></i>
      <div class="dob-build__tx" aria-live="polite">${words(at)}</div><div class="dst-end" aria-live="polite">${at === 'shown' ? result() : ''}</div>
      ${btn('Skip', 'secondary', 'story-skip', { cls: 'dst-skip' })}
      <button type="button" class="dob-ask" data-act="ask">${k.mitraMark(20)}<span>Ask AI Mitra</span></button></section>`; };
  const scr = () => app.querySelector('.dst-build');
  const setAt = (at) => { const s = scr(); state().at = at; s.dataset.at = at; const tx = s.querySelector('.dob-build__tx'); tx.innerHTML = words(at); replay(tx, 'dst-in'); k.syncHash(); return s; };
  const mark = (s) => s.querySelector(`.dst-scale li[data-n="${RANK}"]`)?.classList.add('is-you');
  const verdict = (st, [name, r]) => `${name}: ${has(st, r) ? FOUND[r] : `${NAMES[r].replace(/^[IB]/, (c) => c.toLowerCase())} not added`}`;
  const load = async (s) => {
    const canvas = s.querySelector('.dob-rank__canvas'); const lost = () => { s.classList.remove('is-3d'); s.classList.add('is-flat'); s.dob = null; };
    canvas.addEventListener('rank-lost', lost, { once: true });
    try {
      const { mountRank } = await import('./badge3d.js'); const b = await mountRank(canvas, k.GLB);
      if (!canvas.isConnected) return;
      s.dob = b; b.setFill(1); s.classList.add('is-3d'); if (state().at === 'shown') b.reveal();
    } catch (_) { lost(); /* no WebGL: the flat badge stands in */ }
  };

  function run() {
    const s = scr(); if (!s) return; const S = state(); const st = recordState();
    const [box, over] = s.querySelectorAll('.dsw'); const wide = () => view(s.offsetWidth, s.offsetHeight, 'wide');
    load(s); cut(over, wide()); watch(over, () => 'wide');
    if (S.at !== 'scan' || reduced) cut(box, wide());
    if (S.at === 'shown') { s.classList.add('is-done', 'is-up'); watch(box, () => 'wide'); later(() => mark(s), 300); k.readyDashboard(); return; }
    if (S.at === 'ready') { watch(box, () => 'wide'); return; }
    const on = () => s.isConnected && state().at === 'scan';
    if (!reduced) {
      // start on exactly what the form's picture was showing, then open it out to the whole screen
      const w = s.offsetWidth; const left = 807 + (w - 1440) / 2; const [x, y, z] = view(w - left, s.offsetHeight, newest(st) || 'none');
      box.style.clipPath = `inset(0 0 0 ${left}px)`; cut(box, [x + left, y, z]);
      later(() => { box.style.clipPath = 'inset(0 0 0 0px)'; aim(box, wide()); }, 60);
      later(() => { if (s.isConnected) { box.style.clipPath = ''; watch(box, () => 'wide'); } }, WIDEN_MS + 200);
    }
    later(() => {
      if (!on()) return; s.classList.add('is-scanning');
      CHECKS.forEach((c, i) => later(() => { const p = on() && s.querySelector('[data-now]'); if (p) { p.textContent = verdict(st, c); replay(p, 'dst-in'); } }, i * EACH_MS + 150));
      later(ready, SCAN_MS + 500);
    }, reduced ? 0 : WIDEN_MS + 700);
  }
  function ready() {
    const s = scr(); if (!s || state().at !== 'scan') return;
    const box = s.querySelector('.dsw'); box.style.clipPath = ''; aim(box, view(s.offsetWidth, s.offsetHeight, 'wide'));
    s.classList.add('is-scanning'); setAt('ready');
  }
  function reveal() {
    const s = scr(); if (!s || state().at !== 'ready') return;
    state().at = 'shown'; s.dataset.at = 'turning'; s.classList.add('is-done'); k.readyDashboard();
    // the sky clears, the badge comes up from behind the factory turning, and the words follow when the number lands
    later(() => { s.classList.add('is-up'); s.dob?.reveal(); }, 350);
    later(() => { s.classList.add('is-landed'); setAt('shown'); s.querySelector('.dst-end').innerHTML = result(); later(() => mark(s), 700); }, reduced ? 0 : 1900);
  }
  // three.js and the model load while the owner fills the form, so the badge is there when it's wanted
  Promise.all([import('./badge3d.js'), import('three'), import('../landing/vendor/three/addons/loaders/GLTFLoader.js'), fetch(k.GLB)]).catch(() => {});
  return { panel, mount, sync, check, run, ready, reveal };
}
