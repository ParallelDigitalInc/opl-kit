const W = 1024; const H = 1536;
const PARTS = {
  sales: { box: [594, 866], pts: [[641, 611], [753, 594], [916, 672], [919, 712], [914, 718], [914, 800], [899, 806], [899, 842], [868, 851], [846, 846], [824, 848], [822, 860], [780, 862], [752, 846], [728, 848], [728, 665]] },
  profit: { box: [736, 1034], pts: [[94, 738], [106, 748], [268, 846], [728, 778], [728, 838], [746, 868], [742, 884], [560, 912], [470, 930], [362, 946], [366, 960], [346, 986], [352, 1000], [420, 1002], [424, 1022], [318, 1034], [180, 922], [62, 822], [58, 762], [78, 738]] },
  cash: { box: [574, 850], pts: [[94, 644], [570, 574], [641, 611], [730, 660], [730, 778], [268, 846], [106, 748], [94, 738]] },
};
const CHECKS = [['cash', 'Cash flow', [250, 694]], ['sales', 'Business activity', [800, 720]], ['profit', 'Financial strength', [250, 852]], ['credit', 'Credit behaviour', [800, 935]]];
const ASKING = { gst: 'sales', itr: 'profit', bank: 'cash', address: 'credit' }; // whose label is up while its record is asked for
const pc = (n, of) => `${((n / of) * 100).toFixed(2)}%`;
const FROM = '35.5%'; const TO = '70.5%'; // just above the roof, just below the plot
const PASS = 6000; const LAST = 2600;

const FOUR = 'Your rank looks at four parts of your business';
const SAY = {
  phone: 'Know your Bharat MSME Rank.\nGrow your business.', consent: 'See your business the way a bank sees it', udyam: FOUR, business: FOUR,
  gst: 'GST returns filed on time show an active business', itr: 'Steady profits show a financially strong business', bank: 'Money coming in regularly shows healthy cash flow', address: 'EMIs paid on time show good credit behaviour',
};
const END = { all: 'That’s everything we need for your rank', calc: 'Calculating your\nBharat MSME Rank…', check: 'Checking your records…', ready: 'Hang tight, almost there…', short: 'Add bank statements to finish your health check' };

export function healthScan({ reduced, IMG, BADGE, icon }) {
  const pic = (n) => `<img src="${IMG(n)}" alt="" width="${W}" height="${H}" draggable="false">`;
  const root = document.createElement('div'); root.className = 'mf-scan';
  root.innerHTML = `<p class="mf-scan__h">${SAY.phone}</p>
    <div class="mf-scan__pic" aria-hidden="true">${pic('health-outside')}<div class="mf-scan__in">${pic('health-scan')}</div>
      ${Object.entries(PARTS).map(([k, p]) => `<div class="mf-scan__part is-${k}" style="clip-path:polygon(${p.pts.map(([x, y]) => `${pc(x, W)} ${pc(y, H)}`).join(',')});--y0:${pc(p.box[0], H)};--y1:${pc(p.box[1], H)}"><div>${pic('health-outside')}</div></div>`).join('')}
      <div class="mf-scan__all">${pic('health-outside')}</div>
      <i class="mf-scan__line"></i>
      <img class="mf-scan__badge" src="${BADGE}" alt="" width="388" height="432" draggable="false">
      <ul class="mf-scan__checks">${CHECKS.map(([k, t, [x, y]], i) => `<li class="is-${k}" style="--i:${i};--x:${pc(x, W)};--y:${pc(y, H)}"><b></b><span><i>${icon('check-circle', 20)}</i>${t}</span></li>`).join('')}</ul></div>`;
  root.querySelectorAll('img').forEach((i) => i.decode?.().catch(() => {})); // ready before the line first shows them
  const box = root.querySelector('.mf-scan__pic'); const is = (c, on) => root.classList.toggle(c, on); const has = (c) => root.classList.contains(c);
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
  let line = null; let turn = 0; let hurry = false; let restT = 0; let glideF = 0;

  // One sentence gives way to the next in the same place
  const head = root.querySelector('.mf-scan__h'); let said = SAY.phone;
  function say(t, instant) {
    if (!t || t === said) return; said = t; head.getAnimations().forEach((a) => a.cancel());
    if (instant || reduced) { head.textContent = t; return; }
    head.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' }).finished.then((a) => { head.textContent = said; a.cancel(); head.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,.8,.24,1)' }); }, () => {});
  }

  const run = (o) => { line?.cancel(); line = reduced ? null : box.animate([{ '--l': FROM }, { '--l': TO }], { easing: 'cubic-bezier(.45,0,.55,1)', ...o }); };
  const sweep = (at = 0) => { run({ duration: PASS, iterations: Infinity, direction: 'alternate' }); if (line) line.currentTime = at; };
  // Slows to a stop and picks up again, never a jolt
  function glide(to) { cancelAnimationFrame(glideF); const l = line; const step = () => { if (!l || l !== line) return; const r = l.playbackRate + (to - l.playbackRate) * 0.14; l.playbackRate = Math.abs(to - r) < 0.02 ? to : r; if (l.playbackRate !== to) glideF = requestAnimationFrame(step); }; step(); }
  // The line runs on down to the end of its pass, so the walls only clear where it has been
  async function open(me, instant) {
    if (has('is-open')) return true;
    if (!instant && line) {
      const t = line.currentTime % (PASS * 2); const down = t > PASS ? PASS * 2 - t : t; hurry = true; cancelAnimationFrame(glideF); line.currentTime = down; line.playbackRate = 3;
      await wait((PASS - down) / 3); if (me !== turn) return false; hurry = false; line.playbackRate = 1;
    }
    is('is-open', true); return true;
  }
  const clearEnd = () => { const ended = has('is-last'); ['is-last', 'is-gone', 'is-whole', 'is-ranked', 'is-short'].forEach((c) => is(c, false)); return ended; };

  return {
    mount(aside) { if (aside && root.parentNode !== aside) aside.replaceChildren(root); },
    // on: they've agreed. parts: true came in, false skipped, null not asked yet
    async set(on, parts, step, instant = false) {
      say(SAY[step], instant);
      is('is-hello', !on); root.dataset.ask = (on && ASKING[step]) || ''; // before they agree: the building and one line, nothing else
      const me = ++turn; hurry = false; const ended = clearEnd(); is('has-credit', false); is('is-now', instant); const keys = Object.keys(PARTS); const any = keys.some((k) => parts[k] !== null);
      if (!on) { is('is-on', false); is('is-open', false); keys.forEach((k) => is(`has-${k}`, false)); line?.cancel(); line = null; return; }
      if (!has('is-on') || !line || ended) { if (!has('is-on') || ended) sweep(); is('is-on', true); } else line.playbackRate = 1;
      if (!any && has('is-open')) { is('is-open', false); sweep(PASS); } // gone back before the first record: the walls return with the line
      keys.forEach((k) => { if (!parts[k]) is(`has-${k}`, false); });
      if (any && !(await open(me, instant))) return;
      keys.forEach((k) => { if (parts[k]) is(`has-${k}`, true); });
    },
    rest() { if (!line || hurry || has('is-last')) return; clearTimeout(restT); glide(0); restT = setTimeout(() => { if (!hurry && !has('is-last')) glide(1); }, 1500); },
    // One last scan, top to bottom. With every record in, the whole place comes back in colour behind the line
    async finish(ranked, hold = 2200) {
      const me = ++turn; clearTimeout(restT); cancelAnimationFrame(glideF); hurry = false; is('is-now', false); is('is-open', true); is('is-last', true); is('is-gone', true); root.dataset.ask = ''; say(ranked ? END.all : END.check);
      // The fourth check fills in under "That's everything we need", so the records close before the rank is worked out
      if (ranked) { is('has-credit', true); await wait(1900); if (me === turn) say(END.calc); }
      await wait(280); if (me !== turn) return false;
      run({ duration: LAST, fill: 'forwards' }); is('is-gone', false); is('has-credit', true); is('is-whole', Object.keys(PARTS).every((k) => has(`has-${k}`)));
      await wait(LAST); if (me !== turn) return false;
      is(ranked ? 'is-ranked' : 'is-short', true); say(ranked ? END.ready : END.short); await wait(ranked ? hold : 500); return me === turn;
    },
  };
}
