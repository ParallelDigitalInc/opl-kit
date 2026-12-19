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

/* ---------------- Buyers and suppliers: discover a profile (21 Dec) ----------------
   The Discovery Hub's own business card (its snapshot where the hub shows the business on its home, else its card filled with
   that business's details, photos and logo), with Show another to deal a new one at random. "By state" / "By industry"
   switches what the chips filter by; each chip shows how many the hub has. Connect turns to the hub's "Request sent" with its
   toast. The hub's businesses with catalogue photos only, so every card has its pictures. */
{
  const root = $('[data-bchk]');
  if (root) {
    const PIC = (n) => `../../screens/discovery-hub/img/p/${String(n).padStart(2, '0')}.jpg`;
    // the hub's businesses (screens/discovery-hub/app.js, B): id, name, city, enterprise type, sector, BMR tier, catalogue photos, logo, industry
    // left out: Cotton King Mills, Shree Hari Cotton and Om Cotsyn, whose hub photos are placeholders that don't fit them (pens, packaging, bags)
    const BIZ = [["sundar", "Sundar Textiles Co.", "Mumbai, Maharashtra", "Micro", "Silk weaving", "Excellent", [49, 36, 52], 17, "fabric"], ["ambica", "Shree Ambica Packaging", "Vapi, Gujarat", "Small", "Packaging", "Moderate", [31, 33, 37], 18, "pack"], ["patel", "Patel Roadlines", "Surat, Gujarat", "Small", "Logistics", "Excellent", [36, 44, 50], null, "move"], ["kaveri", "Kaveri Yarn Mills", "Coimbatore, Tamil Nadu", "Small", "Cotton yarn", "Excellent", [46, 52, 14], 18, "yarn"], ["sachin", "Sachin Packaging Works", "Surat, Gujarat", "Micro", "Packaging", "Excellent", [32, 53, 54], 19, "pack"], ["ambicadye", "Ambica Dyeing Works", "Surat, Gujarat", "Small", "Dyeing", "Moderate", [33, 38, 39], 20, "dye"], ["aarti", "Aarti Spinners", "Rajkot, Gujarat", "Medium", "Cotton yarn", "Excellent", [34, 55, 56], 21, "yarn"], ["sangam", "Sangam Cotspin", "Ahmedabad, Gujarat", "Small", "Cotton yarn", "Moderate", [35, 38, 39], 22, "yarn"], ["gujcotfab", "Gujarat Cotfab", "Ahmedabad, Gujarat", "Small", "Cotton fabric", "Excellent", [12, 13, 14], 15, "fabric"], ["aarav", "Aarav Ethnic Wear", "Jaipur, Rajasthan", "Small", "Ethnic wear", "Excellent", [37, 38, 39], 25, "wear"]];
    const STATES = ['Gujarat', 'Maharashtra', 'Tamil Nadu', 'Rajasthan'];
    const INDS = [['yarn', 'Yarn'], ['fabric', 'Fabric'], ['pack', 'Packaging'], ['dye', 'Dyeing'], ['move', 'Transport'], ['wear', 'Garments']];
    const stateOf = (b) => b[2].split(', ')[1];
    const deck = $('[data-deck]', root), chipsEl = $('[data-chips]', root), countEl = $('[data-n]', root), toast = $('[data-toast]', root), next = $('[data-next]', root);
    next.insertAdjacentHTML('afterbegin', icon('refresh', 16));
    let SNIPS = null, mode = 'state', val = 'Gujarat', cur = null, seen = [], sent = new Set(), toastT = 0;
    const CLOCK = icon('clock-circle', 16);
    const pool = () => BIZ.filter((b) => (mode === 'state' ? stateOf(b) === val : b[8] === val));
    const markSent = (btn) => { btn.innerHTML = `${CLOCK}<span>Request sent</span>`; btn.style.background = 'var(--colorScheme-surfaceContainer)'; btn.style.color = 'var(--colorScheme-onSurface)'; btn.style.webkitTextFillColor = 'currentColor'; btn.style.boxShadow = 'none'; btn.setAttribute('aria-disabled', 'true'); /* the hub's secondary button; the snapshot carried the primary's white text fill */ };
    const say = (t) => { clearTimeout(toastT); toast.textContent = t; toast.classList.add('is-on'); toastT = setTimeout(() => toast.classList.remove('is-on'), 2200); };
    // the hub's card for one business: its own snapshot, or the snapshot of a card with the same BMR tier, filled in
    const cardHTML = (b) => {
      const [id, name, loc, ent, sector, tier, covers, logo] = b;
      if (SNIPS[`biz-${id}`]) return SNIPS[`biz-${id}`];
      const tpl = SNIPS[tier === 'Moderate' ? 'biz-sangam' : 'biz-kaveri']; const t = document.createElement('div'); t.innerHTML = tpl;
      const art = $('article', t); art.dataset.id = id; art.setAttribute('aria-label', `${name}, ${loc}`);
      const imgs = $$('img', art).filter((im) => /\/img\/p\//.test(im.getAttribute('src')));
      imgs.slice(0, 3).forEach((im, i) => im.setAttribute('src', PIC(covers[i])));
      if (imgs[3]) imgs[3].setAttribute('src', PIC(logo));
      const set = (sel, v) => { const el = $(sel, art); if (el) el.textContent = v; };
      set('h3', name); set('h3 + p', loc); const bs = $$('b', art); if (bs[0]) bs[0].textContent = ent; if (bs[1]) bs[1].textContent = sector;
      $$('[aria-label]', art).forEach((x) => { const l = x.getAttribute('aria-label'); if (/Kaveri Yarn Mills|Sangam Cotspin/.test(l)) x.setAttribute('aria-label', l.replace(/Kaveri Yarn Mills|Sangam Cotspin/, name)); });
      return t.innerHTML;
    };
    const fit = (el) => { el.style.setProperty('--bz', '1'); const r = el.getBoundingClientRect(); const k = Math.min(1.05, (deck.clientWidth - 16) / (r.width || 1), (deck.clientHeight - 32) / (r.height || 1)); el.style.setProperty('--bz', k.toFixed(3)); deck.style.setProperty('--cw', `${r.width * k}px`); };
    const show = (b) => {
      cur = b; const old = $('.bchk__card:not(.is-out)', deck);
      if (old) { old.classList.remove('is-in'); old.classList.add('is-out'); setTimeout(() => old.remove(), 260); }
      const el = document.createElement('div'); el.className = 'bchk__card is-in'; el.dataset.id = b[0]; el.dataset.name = b[1];
      el.innerHTML = cardHTML(b);
      $$('*', el).forEach((x) => { const t = x.textContent.trim(); if (!x.children.length && t && t.length <= 48) x.style.whiteSpace = 'nowrap'; });
      const btn = [...el.querySelectorAll('button, span')].find((n) => n.textContent.trim() === 'Connect'); const host = btn?.closest('button') || btn;
      if (host) { host.dataset.connect = ''; host.tabIndex = 0; host.setAttribute('aria-label', `Connect with ${b[1]}`); if (sent.has(b[0])) markSent(host); }
      deck.append(el); requestAnimationFrame(() => fit(el));
      const n = pool().length; const where = mode === 'state' ? `in ${val}` : `in ${INDS.find(([k]) => k === val)[1].toLowerCase()}`;
      countEl.textContent = `${seen.length} of ${n} ${where} on MSME47`;
      next.disabled = n < 2;
    };
    // a new one at random, never the one on show, and every one before any repeats
    const deal = () => { const p = pool(); let left = p.filter((b) => !seen.includes(b[0])); if (!left.length) { seen = cur ? [cur[0]] : []; left = p.filter((b) => !seen.includes(b[0])); }
      const pick = left[Math.floor(Math.random() * left.length)] || p[0]; seen.push(pick[0]); show(pick); };
    const chips = () => {
      const opts = mode === 'state' ? STATES.map((x) => [x, x]) : INDS;
      chipsEl.innerHTML = opts.map(([k, label]) => { const n = BIZ.filter((b) => (mode === 'state' ? stateOf(b) === k : b[8] === k)).length;
        return `<button type="button" class="chip" role="radio" aria-checked="${k === val}" data-k="${k}">${label}<span>${n}</span></button>`; }).join('');
    };
    const setVal = (k) => { val = k; seen = []; chips(); if (SNIPS) deal(); };
    $$('[data-mode] button', root).forEach((m) => m.addEventListener('click', () => {
      $$('[data-mode] button', root).forEach((x) => { const on = x === m; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', String(on)); });
      mode = m.dataset.v; setVal(mode === 'state' ? 'Gujarat' : 'yarn');
    }));
    chipsEl.addEventListener('click', (ev) => { const c = ev.target.closest('.chip'); if (c && c.dataset.k !== val) setVal(c.dataset.k); });
    next.addEventListener('click', deal);
    deck.addEventListener('click', (ev) => { const h = ev.target.closest('[data-connect]'); if (!h || !cur || sent.has(cur[0])) return; sent.add(cur[0]); markSent(h); say(`Request sent to ${cur[1]}`); });
    deck.addEventListener('keydown', (ev) => { const h = ev.target.closest('[data-connect]'); if (h && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); h.click(); } });
    addEventListener('resize', () => { const el = $('.bchk__card:not(.is-out)', deck); if (el) fit(el); });
    chips();
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect();
      import('./product-snips.js?v=21').then((m) => { SNIPS = m.SNIPS; deal(); });
    }, { rootMargin: '600px 0px' }).observe(root);
  }
}
