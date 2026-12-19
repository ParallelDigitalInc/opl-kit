// MSME47 landing · the two checkers in the growth section (Shreya, 20 Dec: "make the Loans and Subsidies part interactive
// to check eligibility… map ours with the product's design language and elements").
//   Loans: OPL's old prototype's eligibility (turnover, years in business, EMIs paid now → an amount and a rate band), drawn
//   with the Finance Hub's amount sheet (21 Dec): its podium and money bundles (one per ₹10 Lakh, eight at most, dropping in
//   and lifting off as the amount moves), the figure on its hairline and the line under it. Indicative, Proposed.
//   Subsidies: the Subsidies hub's own matching (its four questions, schemes and stand-in rules, screens/loan-application/
//   app.js: CRIT, CENTRAL, STATES, fits, keyOrder, SCHEME_TYPES), asked one question at a time as in its Refine sheet;
//   the answer is its "Assistance up to" figure, the Capital / Interest / Other benefits counts and the lead scheme.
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
    const paintPile = (v) => { const k = Math.min(8, Math.max(v < 1e5 ? 0 : 1, Math.ceil(v / 10e5)));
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
      const k = Math.min(8, Math.max(1, Math.ceil(shown / 10e5)));
      for (let i = 0; i < k; i++) setTimeout(() => paintPile(Math.min(shown, (i + 1) * 10e5)), reduce ? 0 : 200 + i * 90);
    }, { threshold: 0.5 }).observe(pile);
  }
}

/* ---------------- Subsidies ---------------- */
{
  const root = $('[data-schk]');
  if (root) {
    const body = $('[data-schk-body]', root);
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

    let f = {}, at = 0;
    const steps = () => (f.sector === 'Manufacturing' || !f.sector ? ['sector', 'activity', 'state', 'size'] : ['sector', 'state', 'size']);
    const top = (n, of) => `<div class="schk__top">
        <button type="button" class="schk__back" data-act="back" aria-label="Previous question" ${n === 0 ? 'disabled' : ''}>${icon('alt-arrow-left', 20)}</button>
        <span class="schk__n" aria-live="polite">Question ${n + 1} of ${of}</span><span class="schk__back" aria-hidden="true"></span></div>
      <div class="schk__pg" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i class="${i <= n ? 'is-on' : ''}"></i>`).join('')}</div>`;
    const ask = (focus) => {
      const list = steps(); const k = list[at]; const c = Q[k];
      let opts;
      if (k === 'state') {
        opts = `<label class="sr-only" for="schk-state">State or union territory</label>
          <div class="schk__sel"><select id="schk-state" data-act="state"><option value="">Choose a state</option>${IN_STATES.map((s) => `<option ${f.state === s ? 'selected' : ''}>${s}</option>`).join('')}</select>${icon('alt-arrow-down', 20)}</div>
          <button type="button" class="btn btn--primary btn--md btn--block" data-act="next" ${f.state ? '' : 'disabled'}><span>Continue</span></button>`;
      } else {
        const chips = k === 'activity';
        opts = `<div class="schk__opts ${chips ? 'schk__opts--chips' : ''}" role="radiogroup" aria-labelledby="schk-q">${c.opts.map(([o, sub]) => `<button type="button" class="rch ${f[k] === o ? 'is-on' : ''}" role="radio" aria-checked="${f[k] === o}" data-act="pick" data-v="${o}"><span class="rch__t">${o}</span>${sub ? `<span class="rch__s">${sub}</span>` : ''}</button>`).join('')}</div>`;
      }
      body.innerHTML = `${top(at, list.length)}<p class="schk__q" id="schk-q">${c.q}</p>${opts}`;
      body.dataset.k = k;
      if (focus) ($('.rch.is-on', body) || $('.rch, select', body))?.focus({ preventScroll: true });
    };
    const result = () => {
      const m = match(f); const n = m.all.length;
      if (!n) {
        body.dataset.k = 'none';
        body.innerHTML = `<div class="schk__none"><img class="schk__art" src="${IMG}listing-unit.png" alt="">
          <p class="schk__nt" tabindex="-1">No schemes match your answers</p>
          <p class="schk__ns">${f.sector === 'Trading' ? 'Most schemes are for units that make goods or offer services.' : 'Change an answer to see more schemes.'}</p>
          <button type="button" class="btn btn--secondary btn--md" data-act="again"><span>Edit answers</span></button></div>`;
        $('.schk__nt', body).focus({ preventScroll: true });
        return;
      }
      const lead = m.keys[0];
      const ben = [['settings', 'Capital'], ['sale', 'Interest'], ['gift', 'Other benefits']].map(([ic, t]) => [ic, t, m.all.filter((x) => (TYPES[x.id] || []).includes(t)).length]);
      const place = f.state; // a state the hub has no data for yet gets its central schemes only, as in the hub
      body.dataset.k = 'done';
      body.innerHTML = `<div class="schk__res">
          <div class="schk__hero"><p class="chk__lbl">Assistance up to</p><p class="chk__fig schk__fig" tabindex="-1" data-total="${m.total}">${money(m.total)}</p>
            <p class="schk__for">${n} ${n === 1 ? 'subsidy matches' : 'subsidies match'} your unit in ${place}</p></div>
          <div class="schk__bens">${ben.filter((b) => b[2]).map(([ic, t, c], i) => `<span class="sub-ben" data-id="${t}" style="--i:${i}">${icon(ic, 20)}<span>${t}</span><span class="sub-ben__n">${c}</span></span>`).join('')}</div>
          <div class="schk__lead"><img class="schk__ph" src="${IMG}${lead.photo}" alt=""><span class="schk__lt"><span class="schk__ln">${lead.name}</span><span class="schk__lg">${lead.gov}</span></span>
            <span class="schk__la"><span class="schk__ll">Assistance up to</span><b>${lead.pct ? lead.pct : money(lead.upto)}</b></span></div>
          <a class="btn btn--primary btn--md btn--block" href="../onboarding/"><span>See all ${n} ${n === 1 ? 'subsidy' : 'subsidies'}</span>${icon('alt-arrow-right', 20)}</a>
          <button type="button" class="schk__again" data-act="again">${icon('pen', 16)}<span>Edit answers</span></button>
        </div>`;
      const fig = $('.schk__fig', body); fig.focus({ preventScroll: true });
      countTo(fig, 0, m.total, money, 700);
    };
    const go = (i, focus = true) => { const list = steps(); if (i >= list.length) { result(); return; } at = Math.max(0, i); ask(focus); };
    body.addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-act]'); if (!b || b.disabled) return;
      const k = steps()[at];
      if (b.dataset.act === 'pick') {
        f[k] = b.dataset.v;
        if (k === 'sector' && f.sector !== 'Manufacturing') delete f.activity;
        $$('.rch', body).forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
        if (k === 'sector' && f.sector === 'Trading') { setTimeout(result, reduce ? 0 : 260); return; } // the hub: no scheme fits a pure trading unit yet
        setTimeout(() => go(at + 1), reduce ? 0 : 260); // a choice moves on by itself, as in the hub's sheet
      } else if (b.dataset.act === 'next') go(at + 1);
      else if (b.dataset.act === 'back') go(at - 1);
      else if (b.dataset.act === 'again') go(0);
    });
    body.addEventListener('change', (ev) => { if (ev.target.matches('select')) { f.state = ev.target.value || undefined; const nb = $('[data-act="next"]', body); if (nb) nb.disabled = !f.state; } });
    body.addEventListener('keydown', (ev) => { // radio groups: arrows move between choices
      const r = ev.target.closest('.rch'); if (!r) return; const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d) return;
      ev.preventDefault(); const bs = $$('.rch', body); bs[(bs.indexOf(r) + d + bs.length) % bs.length].focus(); });
    go(0, false);
  }
}
