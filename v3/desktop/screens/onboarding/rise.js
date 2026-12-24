const MOVE = 1200; const BEAT = 450;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function rankRise({ asset }) {
  let layer = null; let badge = null;
  return {
    // Loaded one step early, so the badge is there when it's needed
    prep(shell) {
      if (layer?.isConnected || !shell) return; badge = null;
      layer = document.createElement('div'); layer.className = 'mf-rise'; layer.setAttribute('aria-hidden', 'true');
      layer.innerHTML = '<div class="mf-rise__veil"></div><div class="mf-rise__b"><canvas></canvas><img alt=""></div>'; shell.append(layer);
      const mine = layer; const cv = layer.querySelector('canvas');
      cv.addEventListener('rank-lost', () => { if (layer === mine) badge = null; });
      import('./badge3d.js').then(({ mountRank }) => mountRank(cv, asset('../landing/img/bmr3d/bmr-2.glb'))).then((b) => { if (layer !== mine) return; b.setFill(1); badge = b; }).catch(() => {});
    },
    async play(shell, alive) {
      const flat = shell.querySelector('.mf-scan__badge'); if (!badge || !layer?.isConnected || !flat) return;
      const b = layer.querySelector('.mf-rise__b'); const k = layer.getBoundingClientRect().width / layer.clientWidth; shell.inert = true;
      // 1. one camera move: the chat goes out past the left edge while the building travels to the middle
      const side = shell.querySelector('.mf-side').getBoundingClientRect(); const all = shell.getBoundingClientRect();
      shell.style.setProperty('--mid', `${((all.x + all.width / 2 - side.x - side.width / 2) / k).toFixed(1)}px`); shell.classList.add('is-rising');
      await wait(MOVE + BEAT); if (!alive()) return;
      // 2. the badge comes forward off the building, and the scene gives way to it
      const f = flat.getBoundingClientRect(); const t = b.getBoundingClientRect();
      // the hex fills 0.773 of the flat picture's height and 0.866 of the 3D stage
      const from = `translate(${(f.x + f.width * 0.497 - t.x - t.width / 2) / k}px, ${(f.y + f.height * 0.502 - t.y - t.height / 2) / k}px) scale(${(f.height * 0.773) / 0.866 / t.height})`;
      b.style.transform = from; layer.classList.add('is-up'); await wait(200); if (!alive()) return;
      flat.style.visibility = 'hidden'; shell.classList.add('is-ranking');
      b.animate([{ transform: from }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.5, 0, .15, 1)', fill: 'forwards' });
      await wait(300); if (!alive()) return; badge.reveal(true);
      await wait(1100); if (!alive()) return; badge.land(); await wait(470); if (!alive()) return;
      // a still of the last frame, so the change of page never catches an empty canvas
      const url = badge.still(); const img = layer.querySelector('img'); if (url) { img.src = url; await img.decode().catch(() => {}); layer.classList.add('is-still'); }
    },
  };
}
