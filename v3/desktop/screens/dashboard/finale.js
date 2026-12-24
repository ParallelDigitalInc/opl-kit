const RUN = 1500; const FLIP = 760; const HOLD = 4300; const FLY = 1050; const FLAG = 'opl-bmr-finale'; const STILL = 'opl-bmr-still';
const HEX = 0.866;
const SAY = `<div class="dbd-fin8__words"><h2>Your Bharat MSME Rank is 1</h2><p>That’s the best there is. File your GST returns and pay your EMIs on time to stay here.</p></div>
  <div class="dbd-fin8__scale" role="img" aria-label="On a scale from 1, the healthiest, to 10, with the most room to grow">${Array.from({ length: 10 }, (_, i) => `<b><i>${i + 1}</i></b>`).join('')}<span>Healthiest</span><span>Room to grow</span></div>`;
const sp = new URLSearchParams(location.search);
const flag = () => { try { return sessionStorage.getItem(FLAG) || ''; } catch (_) { return ''; } };
const used = () => { try { sessionStorage.removeItem(FLAG); sessionStorage.removeItem(STILL); } catch (_) { /* private mode */ } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/* One burst of paper from behind the badge, in the page's own blues and teals: up and out, then it
   flutters down either side and is gone. It sits under the badge, and clears before it reaches the words. */
function confetti(cv, at) {
  const css = getComputedStyle(cv); const ink = ['--colorScheme-primary', '--colorScheme-inversePrimary', '--palette-teal400', '--palette-teal500'].map((n) => css.getPropertyValue(n).trim()).filter(Boolean);
  const k = Math.min(2, devicePixelRatio || 1); const W = cv.clientWidth; const H = cv.clientHeight; cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d');
  const bits = Array.from({ length: 72 }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 3.5; const v = 700 + Math.random() * 950;
    return { x: at.x, y: at.y, o: 1, vx: Math.cos(a) * v * 1.45, vy: Math.sin(a) * v, w: 13 + Math.random() * 9, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 9, f: Math.random() * 6.3, vf: 5 + Math.random() * 8, c: ink[i % ink.length], hex: i % 4 === 0 }; });
  const t0 = performance.now(); let last = t0;
  const frame = (now) => {
    const dt = Math.min(0.034, (now - last) / 1000); last = now; const t = (now - t0) / 1000; if (!cv.isConnected) return;
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); const all = Math.min(1, Math.max(0, (3.6 - t) / 0.9)); if (t > 3.6) return;
    for (const b of bits) {
      const drag = Math.exp(-2.3 * dt); b.vx *= drag; b.vy = b.vy * drag + 560 * dt; b.f += b.vf * dt; b.r += b.vr * dt * 0.5; b.x += (b.vx + Math.sin(b.f * 0.6) * 34) * dt; b.y += b.vy * dt;
      if (b.vy > 0 && b.y > at.y + 60 && Math.abs(b.x - at.x) < 350) b.o = Math.max(0, b.o - 5 * dt); if (!b.o) continue;
      g.globalAlpha = all * b.o; g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.scale(1, Math.cos(b.f)); g.fillStyle = b.c; g.beginPath();
      if (b.hex) { for (let i = 0; i < 6; i += 1) { const a = Math.PI / 6 + (i * Math.PI) / 3; g.lineTo(Math.cos(a) * b.w * 0.6, Math.sin(a) * b.w * 0.6); } } else g.roundRect(-b.w / 2, -b.w * 0.32, b.w, b.w * 0.64, 1.5);
      g.fill(); g.restore();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* Mounts over the finished page. `from=rank` builds it while Chrome has this page ready in the background; it plays only
   when the onboarding has just asked for it, so a reload or a second visit opens the dashboard as usual.
   `finale=1` plays it directly, for review from the presenter panel. */
export function finale({ app, asset, reduced, bmrBadge }) {
  const review = sp.get('finale') === '1';
  if (!review && !(sp.get('from') === 'rank' && (document.prerendering || flag()))) return;
  const el = document.createElement('div'); el.className = 'dbd-fin8'; el.innerHTML = `<div class="dbd-fin8__veil"></div><div class="dbd-fin8__sky"></div><canvas class="dbd-fin8__paper"></canvas>
    <div class="dbd-fin8__fly"><div class="dbd-fin8__drop"><i class="dbd-fin8__ring"></i><i class="dbd-fin8__ring"></i><div class="dbd-fin8__badge"><img alt="" decoding="sync"><canvas></canvas></div></div></div>
    <div class="dbd-fin8__tx" role="status"></div>`;
  const flat = bmrBadge().replace('is-pending', ''); // no 3D here: the card's own badge
  const $ = (s) => el.querySelector(s); let badge = null; let over = false; let leaving = false;
  const blank = () => !reduced && (review || flag() !== 'shown'); let none = blank();
  // the badge's last frame from the onboarding holds the place until the live one is drawing
  const still = () => { try { const s = sessionStorage.getItem(STILL); if (s) $('img').src = s; } catch (_) { /* private mode */ } };
  if (!document.prerendering) still(); document.documentElement.dataset.finale = 'on'; app.append(el);
  const ready = import('../onboarding/badge3d.js').then(({ mountRank }) => mountRank($('.dbd-fin8__badge canvas'), asset('../landing/img/bmr3d/bmr-2.glb')))
    .then((b) => { if (el.classList.contains('is-flat')) return; badge = b; b.hold(none); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-3d'))); }).catch(() => {});
  const end = () => { if (over) return; over = true; delete document.documentElement.dataset.finale; removeEventListener('keydown', skip, true); el.remove(); };
  const skip = (e) => { if (e.type === 'keydown') { if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Shift') return; e.preventDefault(); e.stopPropagation(); } leave(); };
  function leave() {
    if (leaving || over) return; leaving = true;
    const card = app.querySelector('.dbd-bmr'); const to = card?.querySelector('.bmr__badge')?.getBoundingClientRect();
    el.classList.add('is-leaving');
    if (reduced || !to?.width) { document.documentElement.dataset.finale = 'landed'; setTimeout(end, 320); return; }
    const box = el.getBoundingClientRect(); const k = box.width / el.clientWidth; const b = $('.dbd-fin8__drop').getBoundingClientRect();
    const dx = (to.x + to.width / 2 - b.x - b.width / 2) / k; const dy = (to.y + to.height / 2 - b.y - b.height / 2) / k;
    el.style.setProperty('--x', `${((to.x + to.width / 2 - box.x) / k).toFixed(1)}px`); el.style.setProperty('--y', `${((to.y + to.height / 2 - box.y) / k).toFixed(1)}px`);
    badge?.turn(FLY);
    // across and down on their own curves, so it travels on an arc and not a ruled line
    const o = { duration: FLY, fill: 'forwards' };
    $('.dbd-fin8__fly').animate([{ transform: 'none' }, { transform: `translateX(${dx}px)` }], { ...o, easing: 'cubic-bezier(.5, 0, .2, 1)' });
    $('.dbd-fin8__drop').animate([{ transform: 'none' }, { transform: `translateY(${dy}px)` }], { ...o, easing: 'cubic-bezier(.62, -.12, .3, 1)' });
    const land = $('.dbd-fin8__badge').animate([{ transform: 'none' }, { transform: `scale(${(to.height * 0.986) / HEX / b.height})` }], { ...o, easing: 'cubic-bezier(.45, 0, .15, 1)' });
    land.finished.then(() => { if (over) return; document.documentElement.dataset.finale = 'landed'; el.classList.add('is-landed'); setTimeout(end, 700); });
  }
  // the light: ten hops on one slowing curve, so the last ones are waited for
  async function run() {
    const row = [...el.querySelectorAll('.dbd-fin8__scale b')].reverse(); const at = (i) => RUN * (1 - Math.sqrt(1 - i / 9));
    for (let i = 0; i < 10; i += 1) { await wait(i ? at(i) - at(i - 1) : 0); if (leaving || over) return; row[i - 1]?.classList.remove('is-lit'); row[i].classList.add(i < 9 ? 'is-lit' : 'is-you'); }
  }
  const play = async () => {
    if (!review && !flag()) { end(); return; }
    none = blank(); badge?.hold(none);
    used(); addEventListener('keydown', skip, true); el.addEventListener('click', skip);
    if (review) history.replaceState(null, '', location.href.replace(/[?&]finale=1/, (m) => (m[0] === '?' ? '?' : '')));
    // the badge's last frame is already in place, so the overlay opens at once and the live badge takes over when it's here
    const here = async () => { await Promise.race([ready, wait(2500)]); if (!badge && !over) { el.classList.add('is-flat'); $('.dbd-fin8__badge').innerHTML = flat; } };
    if (!$('img').src || reduced) await here(); if (over || leaving) return;
    await wait(review ? 500 : 120); if (over || leaving) return;
    $('.dbd-fin8__tx').innerHTML = SAY; el.classList.add('is-open');
    if (reduced) { el.querySelector('.dbd-fin8__scale b').classList.add('is-you'); el.classList.add('is-hit'); await wait(HOLD); leave(); return; }
    await wait(650); await run(); if (over || leaving) return;
    await here(); if (over || leaving) return;
    if (none) badge?.flip(FLIP); await wait(none ? 300 : 0); if (over || leaving) return;
    el.classList.add('is-hit'); const d = $('.dbd-fin8__fly'); confetti($('.dbd-fin8__paper'), { x: el.clientWidth / 2, y: d.offsetTop });
    await wait(HOLD); leave();
  };
  if (document.prerendering) document.addEventListener('prerenderingchange', () => { still(); play(); }, { once: true }); else play();
}
