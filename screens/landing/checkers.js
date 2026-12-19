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
      $('[data-only="Manufacturing"]', form).hidden = f.sector !== 'Manufacturing';
      const fig = out('total');
      fig.classList.toggle('is-none', !n); fig.parentElement.classList.toggle('is-none', !n);
      if (n) { countTo(fig, shown ?? m.total, m.total, money, 500); shown = m.total; } else { cancelAnimationFrame(tweens.get(fig)); fig.textContent = 'No schemes match yet'; shown = 0; }
      out('count').textContent = n ? `${n} ${n === 1 ? 'subsidy matches' : 'subsidies match'} your unit${n > 1 ? ` · ${n - 1} unlock after sign-up` : ''}` : (f.sector === 'Trading' ? 'Most schemes are for units that make goods or offer services.' : 'Change an answer to see more schemes.');
      // the peek (21 Dec): the strongest match as the hub's scheme card, two stacked behind, the rest locked
      const top = [...m.all].sort((x, y) => y.upto - x.upto); const lead = top[0];
      out('peek').innerHTML = n ? `<div class="speek__deck ${n === 1 ? 'is-one' : ''}"><article class="speek__card">
          <img class="speek__ph" src="${IMG}${lead.photo}" alt=""><span class="speek__t"><span class="speek__gov">${lead.gov}</span><span class="speek__name">${lead.name}</span>
          <span class="speek__fig"><span>Assistance up to </span>${lead.pct ? `${lead.pct} ${lead.pctOf}` : money(lead.upto)}</span></span></article></div>
` : '';
      const go = out('go'); $('span', go).textContent = n ? `See all ${n} ${n === 1 ? 'subsidy' : 'subsidies'}` : 'See all subsidies';
    };
    const seg = (key) => { const g = $(`[data-in="${key}"]`, form); const bs = $$('button', g);
      const pick = (b) => { f[key] = b.dataset.v; bs.forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); x.tabIndex = on ? 0 : -1; }); paint(); };
      bs.forEach((b) => { b.tabIndex = b.classList.contains('is-on') ? 0 : -1; b.addEventListener('click', () => pick(b)); });
      g.addEventListener('keydown', (ev) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[ev.key]; if (!d) return;
        ev.preventDefault(); const i = bs.findIndex((x) => x.classList.contains('is-on')); const b = bs[(i + d + bs.length) % bs.length]; pick(b); b.focus(); }); };
    seg('sector'); seg('size');
    stateIn.addEventListener('change', () => { f.state = stateIn.value; paint(); });
    actIn.addEventListener('change', () => { f.activity = actIn.value; paint(); });
    form.addEventListener('submit', (ev) => ev.preventDefault());
    paint();
  }
}

/* ---------------- Buyers and suppliers: "Who's looking for you" (21 Dec) ----------------
   A dotted globe (globe.js) rests on India with pins on the Discovery Hub's cities. Every few seconds one business pops up
   over its pin in the hub's row (avatar, name, city, BMR pill), with an arc drawn in from the last one. A chip (the hub's own
   suggestion words) stops the pops, lights the matching pins and lifts the top match out as the hub's full card (snapshots
   biz-*). Connect turns to the hub's "Request sent" with its toast and the next match comes forward. The same chip again puts
   the card back and the pops resume. */
{
  const root = $('[data-bchk]');
  if (root) {
    const HUB = '../discovery-hub/img/';
    // the hub's businesses (screens/discovery-hub/app.js, B): id, name, city, BMR tier, logo photo or initials, the chip it answers
    const WALL = [["kaveri", "Kaveri Yarn Mills", "Coimbatore, Tamil Nadu", "Excellent", 18, null, "yarn"], ["sachin", "Sachin Packaging Works", "Surat, Gujarat", "Excellent", 19, null, "pack"], ["cottonking", "Cotton King Mills", "Ahmedabad, Gujarat", "Excellent", 3, null, ""], ["patel", "Patel Roadlines", "Surat, Gujarat", "Excellent", null, "PR", "move"], ["aarti", "Aarti Spinners", "Rajkot, Gujarat", "Excellent", 21, null, "yarn"], ["krishna", "Krishna Tex Prints", "Surat, Gujarat", "Excellent", 7, null, ""], ["ambicadye", "Ambica Dyeing Works", "Surat, Gujarat", "Moderate", 20, null, "dye"], ["shreeji", "Shreeji Uniforms", "Vadodara, Gujarat", "Excellent", 26, null, ""], ["omcotsyn", "Om Cotsyn", "Surat, Gujarat", "Excellent", 11, null, "yarn"], ["gupta", "Gupta Buttons & Zips", "New Delhi, Delhi", "Moderate", null, "GB", ""], ["sundar", "Sundar Textiles Co.", "Mumbai, Maharashtra", "Excellent", 17, null, ""], ["ambica", "Shree Ambica Packaging", "Vapi, Gujarat", "Moderate", 18, null, "pack"], ["anand", "Anand Exports", "Tiruppur, Tamil Nadu", "Excellent", 27, null, ""], ["sangam", "Sangam Cotspin", "Ahmedabad, Gujarat", "Moderate", 22, null, "yarn"], ["nandini", "Nandini Kurtis", "Ahmedabad, Gujarat", "Excellent", 11, null, ""], ["patil", "Patil Transport Co.", "Surat, Gujarat", "Excellent", null, "PT", "move"], ["gujcotfab", "Gujarat Cotfab", "Ahmedabad, Gujarat", "Excellent", 15, null, ""], ["shreehari", "Shree Hari Cotton", "Rajkot, Gujarat", "Moderate", 7, null, ""], ["aarav", "Aarav Ethnic Wear", "Jaipur, Rajasthan", "Excellent", 25, null, ""], ["navrang", "Navrang Fibres", "Indore, Madhya Pradesh", "Moderate", null, "NF", ""]];
    const SETS = { // the matches that have the hub's full card, in the order they come forward
      yarn: [['kaveri', 'Kaveri Yarn Mills'], ['aarti', 'Aarti Spinners'], ['sangam', 'Sangam Cotspin']],
      pack: [['sachin', 'Sachin Packaging Works'], ['ambica', 'Shree Ambica Packaging']],
      dye: [['ambicadye', 'Ambica Dyeing Works']],
      move: [['patel', 'Patel Roadlines']],
    };
    // the line under the stage: the hub's own count where it has one (its search suggestions: "cotton yarn 40s · 42 sellers")
    const LINE = { yarn: '42 sellers of cotton yarn 40s on MSME47', pack: 'Packaging suppliers on MSME47', dye: 'Dyeing units on MSME47', move: 'Transporters on MSME47' };
    const stage = $('[data-stage]', root), deck = $('[data-deck]', root), countEl = $('[data-n]', root), toast = $('[data-toast]', root);
    const row = ([id, name, loc, tier, logo, ini, k]) => `<div class="bwr" data-k="${k}"><span class="bwr__av">${logo != null ? `<img src="${HUB}p/${String(logo).padStart(2, '0')}.jpg" alt="" loading="lazy">` : ini}</span>
      <span class="bwr__t"><span class="bwr__name">${name}</span><span class="bwr__loc">${loc}</span></span><img class="bwr__bmr" src="${HUB}${tier === 'Moderate' ? 'bmr4' : 'bmr2'}.svg" alt=""></div>`;
    // the hub's cities (latitude, longitude)
    const CITY = { Coimbatore: [11.02, 76.96], Surat: [21.17, 72.83], Ahmedabad: [23.02, 72.57], Rajkot: [22.3, 70.8], Vadodara: [22.31, 73.18], 'New Delhi': [28.61, 77.21],
      Mumbai: [19.08, 72.88], Vapi: [20.37, 72.9], Tiruppur: [11.11, 77.34], Jaipur: [26.91, 75.79], Indore: [22.72, 75.86] };
    const PINS = WALL.map(([id, , loc, , , , k]) => { const c = CITY[loc.split(',')[0]]; return { id, k, lat: c[0], lon: c[1] }; });
    const pop = $('[data-pop]', stage); let globe = null, popT = 0, popI = 0, popAt = null, last = null;
    const placePop = () => { const pin = popAt && globe?.pin(popAt);
      if (pin) { const half = pop.offsetWidth / 2, x = Math.min(stage.clientWidth - half - 8, Math.max(half + 8, pin.sx)); // kept inside the panel; the stem still finds its pin
        pop.style.left = `${x}px`; pop.style.top = `${pin.sy}px`; pop.style.setProperty('--stem', `${pin.sx - x}px`); }
      requestAnimationFrame(() => { if (popAt) placePop(); }); };
    const ORDER = [0, 4, 3, 12, 1, 7, 13, 2, 9, 5, 16, 10, 6, 14, 18, 8, 11, 15, 17, 19]; // a spread across cities, not all of Surat in a row
    const popNext = () => {
      if (key || !globe) return;
      const b = WALL[ORDER[popI++ % ORDER.length]]; const [id] = b;
      pop.classList.remove('is-on');
      setTimeout(() => {
        if (key) return;
        pop.innerHTML = row(b); popAt = id; placePop();
        if (last) globe.arc(last, id); globe.pulse(id); last = id;
        pop.classList.add('is-on');
      }, 280);
      popT = setTimeout(popNext, 3200);
    };
    let SNIPS = null, key = null, order = [], sent = new Set(), toastT = 0;
    const CLOCK = icon('clock-circle', 16);
    const fit = () => $$('.bchk__card', deck).forEach((c) => { c.style.setProperty('--bz', '1'); const r = c.getBoundingClientRect(); const k = Math.min(1.05, (deck.clientWidth - 16) / (r.width || 1), (stage.clientHeight - 32) / (r.height || 1)); c.style.setProperty('--bz', k.toFixed(3)); });
    const place = () => order.forEach((el, i) => { el.dataset.pos = String(Math.min(i, 3)); el.setAttribute('aria-hidden', String(i !== 0)); el.inert = i !== 0; });
    const markSent = (btn) => { btn.innerHTML = `${CLOCK}<span>Request sent</span>`; btn.style.background = 'var(--colorScheme-surfaceContainer)'; btn.style.color = 'var(--colorScheme-onSurface)'; btn.style.webkitTextFillColor = 'currentColor'; btn.style.boxShadow = 'none'; btn.setAttribute('aria-disabled', 'true'); /* the hub's secondary button; the snapshot carried the primary's white text fill */ };
    const say = (t) => { clearTimeout(toastT); toast.textContent = t; toast.classList.add('is-on'); toastT = setTimeout(() => toast.classList.remove('is-on'), 2200); };
    const clearDeck = () => { $$('.bchk__card', deck).forEach((c) => { c.classList.add('is-out'); setTimeout(() => c.remove(), 260); }); order = []; };
    const deal = (k) => {
      key = k; clearDeck();
      globe?.setLit(k); clearTimeout(popT);
      if (k) { pop.classList.remove('is-on'); popAt = null; } else if (!reduce) popT = setTimeout(popNext, 600);
      stage.classList.toggle('has-card', !!k);
      countEl.textContent = k ? LINE[k] : '';
      if (!k || !SNIPS) return;
      setTimeout(() => {
        if (key !== k) return;
        order = SETS[k].map(([id, name], i) => {
          const el = document.createElement('div'); el.className = 'bchk__card is-in'; el.style.setProperty('--d', String(i)); el.dataset.id = id; el.dataset.name = name;
          el.innerHTML = SNIPS[`biz-${id}`] || '';
          $$('*', el).forEach((x) => { const t = x.textContent.trim(); if (!x.children.length && t && t.length <= 48) x.style.whiteSpace = 'nowrap'; });
          const btn = [...el.querySelectorAll('button, a, span')].find((n) => n.textContent.trim() === 'Connect');
          const host = btn?.closest('button') || btn;
          if (host) { host.dataset.connect = ''; host.setAttribute('role', 'button'); host.tabIndex = 0; host.setAttribute('aria-label', `Connect with ${name}`); if (sent.has(id)) markSent(host); }
          deck.append(el); return el;
        });
        place(); requestAnimationFrame(fit);
      }, reduce ? 0 : 420); // the matches light up first, then the top one lifts out
    };
    const connect = (host) => {
      const card = host.closest('.bchk__card'); if (!card || card !== order[0] || sent.has(card.dataset.id)) return;
      sent.add(card.dataset.id); markSent(host); say(`Request sent to ${card.dataset.name}`);
      if (order.length > 1) setTimeout(() => { order.push(order.shift()); place(); }, reduce ? 300 : 1100); // the next one comes forward
    };
    deck.addEventListener('click', (ev) => { const h = ev.target.closest('[data-connect]'); if (h) connect(h); });
    deck.addEventListener('keydown', (ev) => { const h = ev.target.closest('[data-connect]'); if (h && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); connect(h); } });
    const chips = $$('.bchk__chips .chip', root);
    chips.forEach((c) => c.addEventListener('click', () => {
      const on = c.getAttribute('aria-pressed') !== 'true';
      chips.forEach((x) => x.setAttribute('aria-pressed', String(on && x === c)));
      deal(on ? c.dataset.k : null);
    }));
    addEventListener('resize', fit);
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect();
      import('./product-snips.js?v=21').then((m) => { SNIPS = m.SNIPS; if (key) deal(key); });
      import('./globe.js').then(({ mountGlobe }) => {
        globe = mountGlobe($('[data-globe]', stage), PINS, { reduce });
        globe.setLit(key);
        addEventListener('resize', () => globe.resize());
        // the globe turns and the pops run only while the section is on screen
        new IntersectionObserver(([v]) => { if (v.isIntersecting) { globe.start(); if (!key && !popT && !reduce) popNext(); } else { globe.stop(); clearTimeout(popT); popT = 0; } }, { threshold: 0.2 }).observe(stage);
        if (reduce) { const b = WALL[0]; pop.innerHTML = row(b); popAt = b[0]; placePop(); pop.classList.add('is-on'); }
      });
    }, { rootMargin: '600px 0px' }).observe(root);
  }
}
