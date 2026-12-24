// The opening: clouds, then the hero (Shreya, 23 Dec). The head script decides whether it plays and sets html.is-intro;
// this waits for what the first screen needs (sky, clouds, type), parts the clouds and hands over to the hero's entrance.
// About 2.6 s from the clouds to the headline on a warm load; a slow one holds on the clouds, never past HOLD_MAX.
const root = document.documentElement;
const HOLD_MIN = 1000; // long enough to read the logo
const HOLD_MAX = 2600; // a slow connection stops waiting here
const PART = 1500; // the clouds leaving, as in intro.css

if (root.classList.contains('is-intro')) {
  const box = document.querySelector('.intro');
  const fly = box.querySelector('.intro__fly');
  const timers = [];
  const at = (ms, fn) => timers.push(setTimeout(fn, ms));
  let done = false;
  const inputs = ['wheel', 'touchmove', 'pointerdown', 'keydown'];

  const end = () => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    inputs.forEach((e) => removeEventListener(e, skip));
    removeEventListener('scroll', onScroll);
    root.classList.remove('is-intro', 'intro-hold', 'intro-go', 'intro-menu', 'intro-skip');
    box.remove();
  };
  function skip() { root.classList.remove('intro-hold'); root.classList.add('intro-skip', 'intro-menu'); setTimeout(end, 240); }
  function onScroll() { if (scrollY > 8) skip(); }
  inputs.forEach((e) => addEventListener(e, skip, { passive: true, once: true }));
  addEventListener('scroll', onScroll, { passive: true });

  const go = () => {
    if (done || root.classList.contains('intro-skip')) return;
    // the words and the tile, not the link: on desktop the link stretches across a third of the bar
    const parts = [...document.querySelector('.lp-nav .lp-logo').children].map((e) => e.getBoundingClientRect());
    const mark = parts[parts.length - 1];
    const to = { left: parts[0].left, top: mark.top, height: mark.height, width: mark.right - parts[0].left };
    const from = fly.getBoundingClientRect();
    const k = to.width / from.width;
    fly.animate(
      [{ transform: 'none' }, { transform: `translate(${to.left - from.left}px, ${to.top + to.height / 2 - from.top - (from.height * k) / 2}px) scale(${k})` }],
      { duration: 1150, delay: 60, easing: 'cubic-bezier(.65, 0, .2, 1)', fill: 'both' },
    );
    root.classList.add('intro-go');
    at(480, () => root.classList.remove('intro-hold')); // the headline rises through the gap
    at(900, () => root.classList.add('intro-menu'));
    at(PART + 40, end);
  };

  const imgs = [...box.querySelectorAll('img'), document.querySelector('.hs-sky')].filter(Boolean);
  const ready = Promise.all([document.fonts.ready, ...imgs.map((i) => i.decode().catch(() => {}))]);
  const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
  Promise.race([Promise.all([ready, wait(HOLD_MIN)]), wait(HOLD_MAX)]).then(go);
}
