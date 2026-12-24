// MSME47 landing · the two checkers in the growth section (Shreya, 20 Dec: "make the Loans and Subsidies part interactive
// to check eligibility… map ours with the product's design language and elements").
//   Loans: OPL's old prototype's eligibility (turnover, years in business, EMIs paid now → an amount and a rate band), drawn
//   with the Finance Hub's amount sheet (21 Dec): its podium and money bundles (one per ₹10 Lakh, five at most, dropping in
//   and lifting off as the amount moves), the figure on its hairline and the line under it. Indicative, Proposed.
//   Subsidies: the Subsidies hub's own matching (its four questions, schemes and stand-in rules, screens/loan-application/
//   app.js: CRIT, CENTRAL, STATES, fits, SCHEME_TYPES), answered in place and live (21 Dec, same pattern as Loans): its
//   "Assistance up to" figure, how many match, and a peek: the strongest match as its scheme card, the rest locked.
// Keep the scheme data in step with the hub until OPL shares the eligibility data.
import { icon } from '../../js/icons.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const trim = (n, d) => String(+n.toFixed(d));
// the hub's money words: ₹48 Lakh, ₹1.2 Crore
const money = (rupees) => (rupees >= 1e7 ? `₹${trim(rupees / 1e7, 2)} Crore` : `₹${trim(rupees / 1e5, 2)} Lakh`);
// a figure that counts to its new value (the hub's data-count), or just changes under reduced motion
const tweens = new WeakMap();
const countTo = (el, from, to, fmt, ms = 450) => { // on the way it moves in whole Lakhs; it lands on the exact figure
  cancelAnimationFrame(tweens.get(el)); if (reduce || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / ms); const e = 1 - (1 - k) ** 3; el.textContent = fmt(k < 1 ? Math.round((from + (to - from) * e) / 1e5) * 1e5 : to); if (k < 1) tweens.set(el, requestAnimationFrame(step)); };
  tweens.set(el, requestAnimationFrame(step));
};

/* ---------------- Loans ---------------- */
{
  const form = $('[data-lchk]');
  if (form) {
    const turnIn = $('[data-in="turn"]', form), emiIn = $('[data-in="emi"]', form), seg = $('[data-in="yrs"]', form);
    const out = (k) => $(`[data-o="${k}"]`, form);
    const RATE = ['13–16% p.a.', '11–13.5% p.a.', '9.5–11.5% p.a.']; // by years in business (old prototype)
    const VF = [0.45, 0.8, 1];
    let yrs = 2, shown = null;
    // turnover runs ₹10 Lakh to ₹50 Crore on a log scale, so small businesses get most of the track
    const turnover = () => Math.round(10 * 500 ** (turnIn.value / 100)) * 1e5;
    const emi = () => +emiIn.value * 25000; // ₹25,000 steps up to ₹10 Lakh a month
    const fill = (r) => r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min)) * 100}%`);
    const amtText = (v) => (v < 1e5 ? 'Under ₹1 Lakh' : money(v >= 1e7 ? v : Math.round(v / 1e5) * 1e5));
    // the hub's money pile (screens/loan-application/app.js: pileCount, pileB, paintPile)
    const pile = $('[data-pile]', form); const DX = [0, -7, 6, -4]; let pileTimer = 0, seen = false;
    const pileB = (i, cls = '') => `<span class="amt-pile__b ${cls}" style="--i:${i};--dx:${DX[i % 4]}px"><img src="../loan-application/img/money/bundle.png" alt=""></span>`;
    const paintPile = (v) => { const k = Math.min(5, Math.max(v < 1e5 ? 0 : 1, Math.ceil(v / 10e5)));
      let have = $$('.amt-pile__b:not(.is-leaving)', pile);
      while (have.length < k) { pile.insertAdjacentHTML('beforeend', pileB(have.length, reduce ? '' : 'is-drop')); have = $$('.amt-pile__b:not(.is-leaving)', pile); }
      while (have.length > k) { const b = have.pop(); if (reduce) { b.remove(); continue; } b.classList.add('is-leaving'); setTimeout(() => b.remove(), 300); } };
    const paint = () => {
      const t = turnover(), e = emi();
      const amt = Math.max(0, t * 0.2 * VF[yrs] - e * 6);
      const tt = t >= 1e7 ? `₹${trim(t / 1e7, 1)} Crore` : money(t);
      out('turn').textContent = tt; turnIn.setAttribute('aria-valuetext', tt);
      const et = e ? (e < 1e5 ? `₹${e.toLocaleString('en-IN')}` : money(e)) : 'None';
      out('emi').textContent = et; emiIn.setAttribute('aria-valuetext', et);
      fill(turnIn); fill(emiIn);
      countTo(out('amt'), shown ?? amt, amt, amtText);
      shown = amt;
      if (seen) { clearTimeout(pileTimer); pileTimer = setTimeout(() => paintPile(amt), 60); } // bundles follow once the hand pauses, not every pixel
      out('rate').textContent = `Interest ${RATE[yrs]}`;
    };
    [turnIn, emiIn].forEach((r) => r.addEventListener('input', paint));
    const pick = (b) => { yrs = +b.dataset.v; $$('button', seg).forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; }); paint(); };
    $$('button', seg).forEach((b) => b.addEventListener('click', () => pick(b)));
    seg.addEventListener('keydown', (ev) => { // a radio group: arrows move the choice
      const bs = $$('button', seg); const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d) return;
      ev.preventDefault(); const b = bs[(yrs + d + bs.length) % bs.length]; pick(b); b.focus(); });
    form.addEventListener('submit', (ev) => ev.preventDefault());
    $$('button', seg).forEach((x) => { x.tabIndex = x.classList.contains('is-on') ? 0 : -1; });
    paint();
    // the bundles drop onto the podium the first time the card comes into view, one after another, as in the hub's sheet
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); seen = true;
      const k = Math.min(5, Math.max(1, Math.ceil(shown / 10e5)));
      for (let i = 0; i < k; i++) setTimeout(() => paintPile(Math.min(shown, (i + 1) * 10e5)), reduce ? 0 : 200 + i * 90);
    }, { threshold: 0.5 }).observe(pile);
  }
}

/* ---------------- Subsidies ---------------- */
{
  const root = $('[data-schk]');
  if (root) {
    const IMG = '../loan-application/img/sub/';
    // the hub's schemes (screens/loan-application/app.js, CENTRAL and STATES; figures past the 9 Dec set are its stand-ins)
    const CENTRAL = [
      { id: 'lean', name: 'MSME Competitive Lean Scheme', gov: 'Central Government', upto: 0, pct: '90%', pctOf: 'of consultancy cost', photo: 'photo-lean.jpg', key: true },
      { id: 'zed', name: 'ZED Certification Scheme', gov: 'Central Government', upto: 5e5, photo: 'photo-zed.jpg', key: true },
      { id: 'pmegp', name: 'PMEGP · Employment Generation Programme', gov: 'Central Government', upto: 17.5e5, photo: 'photo-pmegp.jpg' },
      { id: 'clcss', name: 'Credit Linked Capital Subsidy', gov: 'Central Government', upto: 15e5, photo: 'photo-clcss.jpg' },
      { id: 'ramp', name: 'RAMP Technology Upgradation Support', gov: 'Central Government', upto: 10e5, photo: 'photo-ramp.jpg' },
      { id: 'mas', name: 'Marketing Assistance Scheme', gov: 'Central Government', upto: 3e5, photo: 'photo-mas.jpg' },
    ];
    const STATES = {
      Gujarat: [
        { id: 'textile', name: 'Gujarat Textile Policy 2024', gov: 'State Government', upto: 1.2e7, photo: 'photo-textile.jpg', key: true },
        { id: 'agujarat', name: 'Aatmanirbhar Gujarat Scheme', gov: 'State Government', upto: 8e6, photo: 'photo-agujarat.jpg' },
        { id: 'gsolar', name: 'Gujarat Solar Power Policy 2021', gov: 'State Government', upto: 25e5, photo: 'photo-gsolar.jpg' }],
      Maharashtra: [
        { id: 'mhpsi', name: 'Maharashtra Package Scheme of Incentives 2019', gov: 'State Government', upto: 1e7, photo: 'photo-mhpsi.jpg', key: true },
        { id: 'mhtex', name: 'Maharashtra Textile Policy 2023', gov: 'State Government', upto: 6e6, photo: 'photo-mhtex.jpg' }],
      Rajasthan: [
        { id: 'rips', name: 'Rajasthan Investment Promotion Scheme 2024', gov: 'State Government', upto: 9e6, photo: 'photo-rips.jpg', key: true },
        { id: 'rjmsme', name: 'Rajasthan MSME Policy 2022', gov: 'State Government', upto: 2e6, photo: 'photo-rjmsme.jpg' }],
    };
    const TYPES = { lean: ['Other benefits'], zed: ['Other benefits'], pmegp: ['Capital'], clcss: ['Capital'], ramp: ['Other benefits'], mas: ['Other benefits'],
      textile: ['Capital', 'Interest', 'Other benefits'], agujarat: ['Capital', 'Interest', 'Other benefits'], gsolar: ['Capital'],
      mhpsi: ['Capital', 'Interest', 'Other benefits'], mhtex: ['Capital', 'Interest'], rips: ['Capital', 'Interest', 'Other benefits'], rjmsme: ['Capital', 'Interest'] };
    const IN_STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];
    // the hub's four questions (CRIT), in the order a person knows the answers
    const Q = {
      sector: { q: 'Which sector is the unit in?', opts: [['Manufacturing', 'Makes or processes goods'], ['Services', 'Provides a service'], ['Trading', 'Buys and sells goods']] },
      activity: { q: 'What does the unit make?', opts: ['Textiles', 'Food processing', 'Engineering goods', 'Auto components', 'Chemicals', 'Pharmaceuticals', 'Electronics', 'Plastics and rubber', 'Leather', 'Furniture', 'Paper and packaging', 'Handicrafts'].map((x) => [x, '']) },
      state: { q: 'Where is the unit?' },
      size: { q: 'What size is the enterprise?', opts: [['Micro', 'Investment up to ₹2.5 Crore · turnover up to ₹10 Crore'], ['Small', 'Investment up to ₹25 Crore · turnover up to ₹100 Crore'], ['Medium', 'Investment up to ₹125 Crore · turnover up to ₹500 Crore']] },
    };
    // the hub's stand-in rules: textile policies need a textile unit, PMEGP is for micro units, the technology and
    // certification schemes are for manufacturers, and pure trading units get none yet
    const fits = (x, f) => f.sector !== 'Trading' && !((/Textile/.test(x.name) && f.activity !== 'Textiles') || (x.id === 'pmegp' && f.size !== 'Micro') || (['zed', 'clcss', 'ramp'].includes(x.id) && f.sector !== 'Manufacturing'));
    // answered questions are the hub's refined path: the three strongest matches lead, and the hero is their sum (ruled 9 Dec)
    const match = (f) => {
      const all = [...CENTRAL, ...(STATES[f.state] || [])].filter((x) => fits(x, f));
      const keys = [...all].sort((a, b) => b.upto - a.upto).slice(0, 3);
      return { all, keys, total: keys.reduce((a, x) => a + x.upto, 0) };
    };

    // the card's answers, prefilled with the hub's demo unit (Gujarat, a medium textile manufacturer)
    const f = { state: 'Gujarat', sector: 'Manufacturing', activity: 'Textiles', size: 'Medium' };
    const form = root; const out = (k) => $(`[data-o="${k}"]`, form);
    const stateIn = $('[data-in="state"]', form), actIn = $('[data-in="activity"]', form);
    stateIn.innerHTML = IN_STATES.map((x) => `<option ${x === f.state ? 'selected' : ''}>${x}</option>`).join('');
    actIn.innerHTML = Q.activity.opts.map(([x]) => `<option ${x === f.activity ? 'selected' : ''}>${x}</option>`).join('');
    let shown = null;
    const paint = () => {
      const m = match({ ...f, activity: f.sector === 'Manufacturing' ? f.activity : undefined }); const n = m.all.length;
      const fig = out('total');
      fig.classList.toggle('is-none', !n); fig.parentElement.classList.toggle('is-none', !n);
      if (n) { countTo(fig, shown ?? m.total, m.total, money, 500); shown = m.total; } else { cancelAnimationFrame(tweens.get(fig)); fig.textContent = 'No schemes match yet'; shown = 0; }
      out('count').textContent = n ? `${n} ${n === 1 ? 'subsidy matches' : 'subsidies match'} your unit` : (f.sector === 'Trading' ? 'Most schemes are for units that make goods or offer services.' : 'Change an answer to see more schemes.');
      // the peek (21 Dec): the strongest match as the hub's scheme card. Locked state (Shreya, 21 Dec: "they're showing locked
      // state of subsidies at the end", OPL's old prototype): the next two matches sit under it as the same card, blurred, with
      // a lock line, and the button asks to sign up, in the old prototype's words
      // 21 Dec (Shreya): the card always leads with Gujarat Textile Policy 2024, shown by its logo; the locked rows carry real
      // scheme logos (Aatmanirbhar Gujarat, CGTMSE) with a lock; the number still to unlock is higher: the matches plus the
      // schemes checked against your records after sign-up (EXTRA, Proposed, a stand-in until OPL shares the real count)
      const EXTRA = 12; const all = n ? n + EXTRA : 0;
      const LOGO = 'img/schemes/';
      const lock = (logo, label) => `<div class="speek__card speek__card--lock"><img class="speek__logo" src="${LOGO}${logo}" alt="${label}"><span class="speek__t" aria-hidden="true"><i></i><i></i></span>${icon('lock-keyhole-minimalistic', 18)}</div>`;
      if (n) out('count').textContent = `${all} subsidies match your unit`;
      out('peek').innerHTML = n ? `<article class="speek__card">
          <img class="speek__logo" src="${LOGO}gujarat-textile-2024.webp" alt=""><span class="speek__t"><span class="speek__gov">State Government</span><span class="speek__name">Gujarat Textile Policy 2024</span>
          <span class="speek__fig"><span>Assistance up to </span>${money(1.2e7)}</span></span></article>
        <div class="speek__locked">${lock('aatmanirbhar-gujarat.webp', 'Aatmanirbhar Gujarat Scheme, locked')}${lock('cgtmse.webp', 'CGTMSE, locked')}<p class="speek__lock">${icon('lock-keyhole-minimalistic', 16)}${all - 1} more subsidies unlock after sign-up</p></div>` : '';
      const go = out('go'); $('span', go).textContent = n ? `Sign up to see all ${all} subsidies` : 'Sign up to see your subsidies';
    };
    const seg = (key) => { const g = $(`[data-in="${key}"]`, form); const bs = $$('button', g);
      const pick = (b) => { f[key] = b.dataset.v; bs.forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; }); paint(); };
      bs.forEach((b) => b.addEventListener('click', () => setTimeout(next, reduce ? 0 : 260)));
      bs.forEach((b) => { b.tabIndex = b.classList.contains('is-on') ? 0 : -1; b.addEventListener('click', () => pick(b)); });
      g.addEventListener('keydown', (ev) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d) return;
        ev.preventDefault(); const i = bs.findIndex((x) => x.classList.contains('is-on')); const b = bs[(i + d + bs.length) % bs.length]; pick(b); b.focus(); }); };
    // one question at a time (21 Dec): the questions in order (what it makes only for manufacturing), then the matches
    const steps = $$('.schk__f', form); const bar = $('[data-bar]', form); const back = $('[data-back]', form); const nextB = $('[data-next]', form);
    const peek = out('peek'); const goB = out('go'); let at = 0;
    const live = () => steps.filter((x) => x.dataset.only !== 'Manufacturing' || f.sector === 'Manufacturing');
    const show = (focus) => { const L = live(); at = Math.min(at, L.length); const done = at === L.length;
      steps.forEach((x) => { x.hidden = x !== L[at]; });
      peek.hidden = !done; goB.hidden = !done; nextB.hidden = done; back.classList.toggle('is-off', at === 0); back.disabled = at === 0;
      bar.innerHTML = L.map((_, k) => `<i class="${k < at || done ? 'is-on' : k === at ? 'is-at' : ''}"></i>`).join('');
      if (focus) { const t = done ? goB : (L[at].querySelector('.is-on, select, button')); t?.focus({ preventScroll: true }); } };
    function next() { if (at < live().length) { at += 1; root.dataset.dir = 'next'; show(true); } }
    nextB.addEventListener('click', next);
    back.addEventListener('click', () => { if (at > 0) { at -= 1; root.dataset.dir = 'back'; show(true); } });
    seg('sector'); seg('size');
    stateIn.addEventListener('change', () => { f.state = stateIn.value; paint(); });
    actIn.addEventListener('change', () => { f.activity = actIn.value; paint(); });
    form.addEventListener('submit', (ev) => ev.preventDefault());
    paint(); show(false);
  }
}

/* ---------------- Buyers and suppliers: the desktop hub's go-live animation (21 Dec) ----------------
   Its markup (journey.js) goes in when the section is near; it plays on its own (CSS, journey.css). Fitted to the column. */
{
  const host = $('[data-journey]');
  if (host) {
    const fit = () => { const col = host.parentElement.clientWidth; host.style.setProperty('--jz', Math.min(1.12, (col - 8) / 452).toFixed(3)); };
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect();
      import('./journey.js').then(({ JOURNEY }) => { host.innerHTML = `<div class="bjy">${JOURNEY}</div>`; fit(); });
    }, { rootMargin: '600px 0px' }).observe(host);
    addEventListener('resize', fit);
  }
}

// AI Mitra rows (21 Dec): the mark fills with colour once its row is on screen, as Finance Hub's Ask AI Mitra card does
{ const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: 0.8 });
  document.querySelectorAll('.mask').forEach((r) => io.observe(r)); }
