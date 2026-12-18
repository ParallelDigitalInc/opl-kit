// Dashboard, first visit: the BMR intro and rank reveal, v3 (ports/bmr-intro), driven from the kit panel.
// The prototype's own bar (Back, Replay, Sound, Start over, ranks) stays in it, hidden: the panel taps those buttons.
import { mountPort, openHub } from '../../js/port.js';

const tap = (doc, sel) => doc.querySelector(sel)?.click();
const onDash = (doc) => doc.getElementById('dash').classList.contains('on');
// Its artwork is image slices, and its first screen animates before they have all arrived on a cold load: play that
// screen again once the frame has loaded (images included), and hold a jump to the reveal until its art is decoded
let loaded = null;
// The reveal ends on OUR Dashboard home (Shreya, 18 Dec: "it's taking to some other dashboard and not ours"). The port
// settles into its own dashboard with a timer it names toDashboard; that timer now opens the kit's Dashboard instead,
// a beat later so the rank holds on screen, with the Dashboard's own first-visit badge reveal marked as done.
const REVEAL_HOLD = 1600;
function goHome() { try { sessionStorage.setItem('opl-bmr-revealed', '1'); } catch (_) { /* private mode */ } openHub('home', 'home'); }
function ownDashboardOff(w) {
  if (w.__oplHome) return; w.__oplHome = true;
  const st = w.setTimeout;
  w.setTimeout = (fn, ms, ...a) => (typeof fn === 'function' && fn.name === 'toDashboard' ? st.call(w, goHome, (ms || 0) + REVEAL_HOLD) : st.call(w, fn, ms, ...a));
}
const replay = (doc) => { const s = doc.querySelector('.slide.on'); if (!s || s.id === 'sl4') return; s.classList.remove('anim'); void s.offsetWidth; s.classList.add('anim'); };

mountPort({
  src: 'ports/bmr-intro/index.html',
  css: `
    html, body { background: #fff !important; }
    body { display: block !important; padding: 0 !important; min-height: 0 !important; overflow: hidden !important; }
    .bar, .note { display: none !important; }
    .shell { transform: none !important; width: 390px !important; height: 844px !important; }
    .stage { border-radius: 0 !important; box-shadow: none !important; }`,
  watch: (doc) => doc.getElementById('stage'),
  ready: (w, doc) => {
    ownDashboardOff(w);
    replay(doc);
    // (decode waits for a painted frame: a background tab never paints, so it gives up after 1.5s)
    loaded = Promise.race([Promise.all([...doc.querySelectorAll('#dash img')].map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 1500))]);
  },
  current: (w, doc) => {
    if (onDash(doc)) return 'reveal';
    const k = [...doc.querySelectorAll('.slide')].findIndex((s) => s.classList.contains('on'));
    return k < 0 ? null : `intro-${k + 1}`;
  },
  jump: (w, doc, step) => {
    if (step === 'reveal') { (loaded || Promise.resolve()).then(() => w.runDash()); return; }
    const n = +step.split('-')[1];
    tap(doc, '#restart'); // back to the first intro screen, from the intro or the dashboard
    for (let k = 1; k < n; k += 1) tap(doc, '#next');
  },
  options: [
    { label: 'Rank', values: [['2', 'BMR 2'], ['4', '4'], ['6', '6'], ['10', '10']], get: (w, doc) => doc.querySelector('.rank.on')?.dataset.rank, set: (w, doc, v) => tap(doc, `.rank[data-rank="${v}"]`) },
    { label: 'Sound', values: [['on', 'On'], ['off', 'Off']], get: (w, doc) => (doc.getElementById('mute').textContent === 'Sound on' ? 'on' : 'off'), set: (w, doc, v) => { if ((doc.getElementById('mute').textContent === 'Sound on' ? 'on' : 'off') !== v) tap(doc, '#mute'); } },
  ],
  // The dashboard it settles into: taps on its footer pill open the hubs (Home is the full dashboard). The footer art is
  // a 220-tall image whose top is a fade (and the AI Mitra button), and it's click-through, so only the pill counts:
  // y from 769, tabs centred at 67, 162, 258 and 353 in the 390 screen. Business waits for the Intelligence Hub.
  links: (t, w, doc, e) => {
    if (!onDash(doc) || !doc.getElementById('dScroll').classList.contains('live') || e.clientY < 769) return false;
    const to = e.clientX < 115 ? 'home' : e.clientX < 210 ? null : e.clientX < 305 ? 'finance' : 'discovery';
    if (to) openHub(to, 'home');
    return true;
  },
});
