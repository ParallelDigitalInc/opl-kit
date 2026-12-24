/* AI Mitra: one sheet over every screen of the OPL prototype.
   Ported on 16 Dec from Tarun's AI Mitra prototype, Approach 12 "One AI Mitra sheet" only
   (opl-ai-mitra-motion.vercel.app/final). His copy ran over an old snapshot of Finance Hub; here it opens over the live
   hubs, so it is about the screen you are on.

   - Opens as a half sheet from the AI Mitra button, the home nudge or any "Ask AI Mitra: …" row; any question, typing or
     an answer with a card takes it full screen. Drag the handle: up for full, down to close.
   - Inside a flow it names what you're looking at and offers that screen's questions; on home and in Discovery it offers
     the three starters.
   - Thinking: the mark turns, "Thinking…" shimmers, the DS teal + blue gradient rises behind the composer. Stop with ■.
   - Answers: plain text first, then a card (lender cards, scheme cards, compare table, BMR badge, Gujarat Textile Policy
     figures), feedback row, follow-up chips. Cards lead into the live flows.
   - + adds a photo (it stays on this device, nothing is uploaded); the clock opens chat history.
   - Desktop (20 Dec): the same sheet as a floating panel at the bottom right of the canvas, opened by the glassy button
     js/shell.js puts there or by any "Ask AI Mitra: …" row; no scrim, no drag, the page stays usable beside it.
   Copy and numbers are Tarun's 15–17 Dec copy, with figures matched to the live screens on 16 Dec (KFS ₹45 Lakh,
   SIDBI offer ₹40 Lakh, My loans). Mounted by js/shell.js; styles in css/mitra.css. Kit tokens and Solar icons;
   the four-petal mark is the Figma export (1770:29033), drawn inline so it can move. */
import { icon } from './icons.js';

const KIT = new URL('../', import.meta.url);
const FH = new URL('screens/loan-application/', KIT).href; // Finance Hub: its images, and the flows the cards open
const cssReady = new Promise((res) => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL(`css/mitra.css${new URL(import.meta.url).search}`, KIT).href; // the shell's version tag, so the CSS matches
  l.onload = res; l.onerror = res; document.head.append(l);
});
// Desktop: a floating panel at the bottom right of the canvas, the page usable beside it (Shreya, 20 Dec; css/mitra.css .mi--desk)
const DESK = document.documentElement.dataset.view === 'desktop';
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, s = 20) => icon(n, s);

/* ---------- the mark ---------- */
let gid = 0;
function mark(size, mood = 'idle') {
  const k = ++gid;
  const g = (id, x1, y1, x2, y2, c1, c2) => `<linearGradient id="mi${id}${k}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse"><stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  return `<span class="mi-mark" data-mood="${mood}" style="--s:${size}px"><svg viewBox="0 0 24 24" aria-hidden="true"><defs>${g('t', '16.08', '0', '16.08', '15.83', '#2DD0BB', '#077160')}${g('l', '5', '0', '15.83', '7.92', '#2F7FE0', '#3858E5')}${g('r', '19', '24', '8.17', '16.08', '#2F7FE0', '#3858E5')}${g('b', '7.91', '24', '7.91', '8.17', '#2DD0BB', '#077160')}</defs>
  <g class="mi-body"><path class="mi-part" fill="url(#mil${k})" style="transform-origin:5px 7.9px;--ox:-1px;--oy:0px;--ix:.6px;--iy:.33px" d="M7.9146 0.00088501C5.81552 0.00088501 3.80241 0.834742 2.31813 2.31902C0.833857 3.80329 0 5.8164 0 7.91548C0 10.0146 0.833857 12.0277 2.31813 13.5119C3.80241 14.9962 5.81551 15.8301 7.9146 15.8301V7.91548V0.00088501Z"/>
  <path class="mi-part" fill="url(#mit${k})" style="transform-origin:16.1px 5px;--ox:0px;--oy:-1px;--ix:-.33px;--iy:.6px" d="M23.9991 7.9146C23.9991 5.81552 23.1653 3.80241 21.681 2.31813C20.1967 0.833857 18.1836 0 16.0845 0C13.9854 0 11.9723 0.833856 10.4881 2.31813C9.00378 3.80241 8.16992 5.81551 8.16992 7.9146H16.0845H23.9991Z"/>
  <path class="mi-part" fill="url(#mir${k})" style="transform-origin:19px 16.1px;--ox:1px;--oy:0px;--ix:-.6px;--iy:-.33px" d="M16.0845 23.9991C18.1836 23.9991 20.1967 23.1653 21.681 21.681C23.1653 20.1967 23.9991 18.1836 23.9991 16.0845C23.9991 13.9854 23.1653 11.9723 21.681 10.4881C20.1967 9.00378 18.1836 8.16992 16.0846 8.16992L16.0845 16.0845V23.9991Z"/>
  <path class="mi-part" fill="url(#mib${k})" style="transform-origin:7.9px 19px;--ox:0px;--oy:1px;--ix:.33px;--iy:-.6px" d="M15.8292 16.0854C15.8292 18.1845 14.9953 20.1976 13.5111 21.6819C12.0268 23.1661 10.0137 24 7.9146 24C5.81552 24 3.80241 23.1661 2.31813 21.6819C0.833857 20.1976 0 18.1845 0 16.0854H7.9146H15.8292Z"/></g></svg></span>`;
}


/* ---------- data: the kit's lenders and the live screens' figures ---------- */
const LND = {
  citi: { name: 'HDFC Bank', sub: 'Working capital loan', rate: 9.45, n: 36, fee: 1.5, coll: 'No collateral', upto: 50e5, apr: 10.54, days: '3–4 days', badge: ['Collateral-free', 'ok'], img: 'hdfc.svg' },
  sidbi: { name: 'SIDBI', sub: 'Working capital term loan', rate: 8.9, n: 36, fee: 0.5, coll: 'No collateral', upto: 48e5, apr: 9.24, days: '5–7 days', badge: ['Lowest interest', 'ok'], img: 'sidbi.png' },
  bob: { name: 'Bank of Baroda', sub: 'Term loan', rate: 9.8, n: 36, fee: 1, coll: 'Needs collateral', upto: 50e5, apr: 10.45, days: '7–10 days', badge: ['Needs collateral', 'wn'], img: 'bob.png' },
  sbi: { name: 'State Bank of India', sub: 'Working capital loan', rate: 10.1, n: 36, fee: 1, coll: 'No collateral', upto: 30e5, apr: 10.8, days: '5–7 days', badge: ['Collateral-free', 'ok'], img: 'sbi.png' },
  hsbc: { name: 'HSBC', sub: 'Business loan', rate: 11.25, n: 36, fee: 2, coll: 'No collateral', upto: 20e5, apr: 12.6, days: '2–3 days', badge: ['Fastest payout', 'ok'], img: 'hsbc.png' },
};
const LOGO = (id) => `${FH}img/${LND[id].img}`;
const SUBIMG = `${FH}img/sub/`;
const inr = (v) => `₹${Math.round(v).toLocaleString('en-IN')}`;
const lakh = (v) => { const l = v / 1e5; return `₹${Number.isInteger(l) ? l : l.toFixed(1).replace(/\.0$/, '')} Lakh`; };
const emiOf = (A, r, n) => { const i = r / 1200; return A * i * (1 + i) ** n / ((1 + i) ** n - 1); };
// The live flow: HDFC Bank KFS for ₹45 Lakh; the SIDBI offer is ₹40 Lakh (Track, 16 Dec)
const OFFER = { citi: 45e5, sidbi: 40e5 };
const KS = { id: 'citi', cur: null };
function kvals() {
  const L = LND[KS.id]; const A = OFFER[KS.id] || L.upto; const e = emiOf(A, L.rate, L.n); const fee = A * L.fee / 100;
  return { NAME: L.name, RATE: L.rate.toFixed(2), N: L.n, AL: lakh(A), AFULL: inr(A), EMI: inr(e), APR: L.apr.toFixed(2), FINAL: inr(A - fee), FEE: inr(fee) };
}

/* ---------- answer cards ---------- */
const bmrBadge = () => `<div class="mi-bmr"><div class="bmr" role="img" aria-label="BMR 1, excellent"><span class="bmr__badge"><span class="bmr__crop bmr__crop--mono"><img src="${FH}img/bmr/hex.webp" alt=""></span><span class="bmr__crop bmr__crop--col"><img src="${FH}img/bmr/hex.webp" alt=""></span><span class="bmr__shine"></span><img class="bmr__n" src="${FH}img/bmr/1.svg" alt=""><span class="bmr__w">BMR</span></span><span class="bmr__pill">Excellent</span></div><p class="mi-bmr__t">Great rank, Ratan Fabrics!</p></div>`;
const loanCards = (ids = ['citi', 'sidbi', 'bob']) => `<div class="mi-hs">${ids.map((id) => { const L = LND[id]; return `<button type="button" class="mi-lcd" data-l="${id}"><span class="mi-lcd__hd"><img src="${LOGO(id)}" alt="" draggable="false"><em class="${L.badge[1]}">${L.badge[0]}</em></span><b>${L.name}</b><span class="mi-lcd__t">${L.sub}</span><span class="mi-lcd__st"><span><small>Loan up to</small><strong>${lakh(L.upto)}</strong></span><span><small>Interest</small><strong>${L.rate.toFixed(2)}%<sub> p.a.</sub></strong></span></span><span class="mi-lcd__ft"><span><small>Est. EMI</small><strong>${inr(emiOf(L.upto, L.rate, L.n))}<sub> a month</sub></strong></span>${ic('alt-arrow-right', 16)}</span></button>`; }).join('')}</div>`;
// The Finance Hub home's "Top scheme matches", in its order
const SCHEMES = [['textile', 'Gujarat Textile Policy 2024', 'State Government', '₹1.2 Crore', 'photo-textile.jpg', 'logo-gujarat.png'], ['agujarat', 'Aatmanirbhar Gujarat Scheme', 'State Government', '₹80 Lakh', 'photo-agujarat.jpg', 'logo-gujarat.png'], ['lean', 'MSME Competitive Lean Scheme', 'Central Government', '90%', 'photo-lean.jpg', 'logo-mcls.png']]; // home order, 17 Dec
const schemeCards = () => `<div class="mi-hs">${SCHEMES.map(([id, n, g, a, ph, lg]) => `<button type="button" class="mi-scd" data-s="${id}"><span class="mi-scd__ph"><img src="${SUBIMG + ph}" alt="" draggable="false"><em>${g}</em></span><img class="mi-scd__lg" src="${SUBIMG + lg}" alt="" draggable="false"><b>${n}</b><span class="mi-scd__ft"><span><small>Assistance up to</small><strong>${a}</strong></span>${ic('alt-arrow-right', 20)}</span></button>`).join('')}</div>`;
function ktable(head, rows, foot = '') {
  const c = (x, cls = '') => `<div class="mi-kt__c ${cls}">${x}</div>`;
  return `<div class="mi-card mi-kt"><div class="mi-kt__g">${c(head.label, 'l hd')}${head.cells.map((x) => c(x, 'hd')).join('')}${rows.map(([lb, sub, v, b]) => c(lb + (sub ? `<small>${sub}</small>` : ''), 'l') + v.map((x, k) => c(x, b && b[k] ? 'b' : '')).join('')).join('')}</div>${foot ? `<div class="mi-kt__ft">${foot}</div>` : ''}</div>`;
}
const COVER = { citi: 'CGTMSE cover', sidbi: 'CGTMSE cover', bob: 'Property or FD', sbi: 'CGTMSE cover', hsbc: 'Unsecured' };
const primary = (label, attrs) => `<button type="button" class="btn btn--primary btn--md mi-wide" ${attrs}><span>${label}</span>${ic('alt-arrow-right', 16)}</button>`;
let CMP = ['citi', 'sidbi'];
const LNAME = { citi: /hdfc|citi/, sidbi: /sidbi/, bob: /baroda|\bbob\b/, sbi: /\bsbi\b|state bank/, hsbc: /hsbc/ };
function cmpPair(t) {
  t = t.toLowerCase(); const f = Object.keys(LNAME).map((id) => [id, t.search(LNAME[id])]).filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
  if (f.length >= 2) return f.slice(0, 2); if (f.length === 1) return [f[0], f[0] === 'sidbi' ? 'citi' : 'sidbi']; return ['citi', 'sidbi'];
}
function cmpText() {
  const [a, b] = CMP.map((id) => LND[id]); const [c, o] = a.rate <= b.rate ? [a, b] : [b, a]; const amt = Math.min(c.upto, o.upto);
  const diff = Math.round(Math.abs(emiOf(amt, o.rate, 36) - emiOf(amt, c.rate, 36))); const money = (v) => (v >= 1e5 ? lakh(v) : inr(v)); const fd = Math.round(amt * Math.abs(o.fee - c.fee) / 100);
  const fee = c.fee < o.fee ? `, and a ${c.fee}% fee against ${o.fee}%, so you save <b>${money(fd)}</b> upfront` : c.fee > o.fee ? `, though its fee is higher (${c.fee}% against ${o.fee}%)` : '';
  let t = `<b>${c.name}</b> costs less: <b>${c.rate.toFixed(2)}%</b> interest against ${o.rate.toFixed(2)}%${fee}. On the same ${lakh(amt)}, your EMI is also <b>${inr(diff)}</b> less a month, about <b>${money(diff * 36)}</b> over 3 years.`;
  const plus = []; if (o.upto > c.upto) plus.push(`lends more (${lakh(o.upto)} against ${lakh(c.upto)})`); if (parseInt(o.days, 10) < parseInt(c.days, 10)) plus.push(`pays out faster (${o.days} against ${c.days})`); if (o.coll === 'No collateral' && c.coll !== 'No collateral') plus.push('needs no collateral');
  t += plus.length ? ` <b>${o.name}</b> ${plus.join(' and ')}.` : '';
  t += a.coll === 'No collateral' && b.coll === 'No collateral' ? ' Neither needs collateral.' : a.coll !== 'No collateral' && b.coll !== 'No collateral' ? ' Both need collateral.' : c.coll !== 'No collateral' ? ` ${c.name} needs collateral.` : ` ${o.name} needs collateral.`;
  return t;
}
function cmpCard() {
  const L = CMP.map((id) => LND[id]); const best = (v, lo) => { const m = lo ? Math.min(...v) : Math.max(...v); return v[0] === v[1] ? [0, 0] : v.map((y) => y === m); };
  const em = L.map((l) => Math.round(emiOf(l.upto, l.rate, l.n)));
  return ktable({ label: 'Lender', cells: CMP.map((id, i) => `<img src="${LOGO(id)}" alt=""><span>${L[i].name}</span>`) }, [
    ['Loan type', '', L.map((l) => l.sub)],
    ['Loan amount', '', L.map((l) => `Up to ${lakh(l.upto)}`), best(L.map((l) => l.upto))],
    ['Interest', 'Floating, RBLR-linked', L.map((l) => `${l.rate.toFixed(2)}% p.a.`), best(L.map((l) => l.rate), 1)],
    ['APR', 'Yearly cost incl. fees', L.map((l) => `${l.apr.toFixed(2)}%`), best(L.map((l) => l.apr), 1)],
    ['Tenure', '', L.map((l) => `${l.n / 12} years`)],
    ['Est. EMI', 'Per month, at the full amount', em.map(inr), best(em, 1)],
    ['Processing fee', 'One time, incl. GST', L.map((l) => `${l.fee}%`), best(L.map((l) => l.fee), 1)],
    ['Collateral', '', CMP.map((id, i) => `${L[i].coll === 'No collateral' ? 'Not needed' : 'Needed'}<small>${COVER[id]}</small>`)],
    ['Money in', 'Estimate, after signing', L.map((l) => l.days)]],
  primary('Apply to 2 lenders', 'data-mi-go="compare"'));
}
function cmpFu() {
  const third = ['citi', 'sidbi', 'bob'].find((id) => !CMP.includes(id)); const c = LND[CMP[0]].rate <= LND[CMP[1]].rate ? CMP[0] : CMP[1];
  return [third ? `Compare ${LND[c].name} and ${LND[third].name}` : 'Which loans can I get?', 'How can I improve my BMR?'];
}

/* ---------- scripted answers (Approach 12 copy) ---------- */
const F = {
  loan: { done: 'Checked 5 lenders', txt: 'These 3 lenders are most likely to approve you, based on your <b>BMR 1</b> rank and <b>₹1.2 Crore</b> yearly turnover. SIDBI has the lowest interest, and HDFC Bank lends the most with no collateral.', body: () => loanCards(), fu: ['Compare HDFC Bank and SIDBI', 'View all 5 offers'] },
  compare: { txt: '<b>SIDBI</b> is the cheapest: <b>8.90%</b> interest and a 0.5% fee. <b>HDFC Bank</b> lends the most, up to <b>₹50 Lakh</b>, and pays out fastest, in 3 to 4 days. <b>Bank of Baroda</b> needs collateral. All three run for 3 years.', fu: ['Which loans can I get?', 'How can I improve my BMR?'] },
  cmr: { done: 'Read your business records', txt: 'Your Bharat MSME Rank (BMR) is <b>1, Excellent</b>. It’s a health score for your business from 1 to 10, and the closer to 1, the better. At BMR 1, lenders see a strong business, so you get faster approvals and better interest rates.', body: bmrBadge, fu: ['What affects my rank?', 'How can I improve my BMR?', 'Which loans can I get?'] },
  affects: { done: 'Read your business records', txt: 'Your BMR comes from <b>4 records</b>:<ul><li><b>Bank statements</b>: your balance is down <b>8%</b> from last year, and 2 cheques bounced in November</li><li><b>GST returns</b>: 3 of 28 were filed late last financial year</li><li><b>Credit bureau report</b>: all 24 EMIs were paid on time, but <b>13 loan enquiries</b> is high</li><li><b>Income tax returns</b>: filed on time, nothing to fix</li></ul>Your bank balance affects your rank most right now. You’re still at <b>BMR 1, Excellent</b>.', fu: ['How can I improve my BMR?', 'Which loans can I get?'] },
  improve: { done: 'Read your business records', txt: 'You’re already at <b>BMR 1</b>, the best rank. Three things help you stay there:<ul><li><b>Keep more money in the bank.</b> You kept ₹6.1 Lakh on average over the last 6 months, 8% less than last year</li><li><b>Leave enough in the account for your cheques.</b> 2 bounced in November</li><li><b>File GST returns by the due date.</b> 3 of 28 were late last financial year</li></ul>Keep paying your EMIs on time too. Your BMR updates every month.', fu: ['What affects my rank?', 'Which loans can I get?'] },
  sub: { done: 'Checked 40+ government subsidies', txt: 'You qualify for <b>8 schemes</b>, worth up to <b>₹2.58 Crore</b> together, based on your Udyam and GST details. The biggest is the <b>Gujarat Textile Policy 2024</b>, at up to <b>₹1.2 Crore</b>. Tap a scheme to see how much you could get.', body: schemeCards, fu: ['Tell me about Gujarat Textile Policy', 'What documents do I need?'] },
  apply: { txt: 'It takes about 10 minutes:<ol><li>Confirm your Udyam and GST details.</li><li>Upload the quotation for your machine.</li><li>MSME47 sends it to the scheme office and tracks it for you.</li></ol>', fu: ['What documents do I need?'] },
  docs: { txt: 'Keep these ready:<ol><li>Udyam certificate</li><li>GST returns for the last 12 months</li><li>Quotation for the machine</li><li>Bank statements for the last 6 months</li></ol>', fu: ['How do I apply?'] },
  photo: { done: 'Read your photo', txt: 'Thanks, I can see your photo. In the full app, AI Mitra reads documents like <b>bank statements</b>, <b>GST returns</b> and <b>invoices</b>, pulls out the key numbers, and tells you what they mean for your loans and schemes.', fu: ['Which loans can I get?', 'Which subsidies can I get?'] },
  // EMIs and lowering them: the My loans figures (his copy had sample EMIs that no longer match the prototype)
  emi: { done: 'Checked 4 active loans', txt: 'Your EMIs come to <b>₹1,15,014</b> a month across your loans. The next one, <b>₹65,171</b> on your term loan, is due today. You owe <b>₹64.92 Lakh</b> in all.', fu: ['Can I lower my EMI?', 'Which loans can I get?'] },
  lower: { txt: 'Two ways that usually work:<ol><li>Move your term loan to a longer tenure, so each EMI is smaller.</li><li>Pay off your costliest loan early, starting with the one with the highest interest.</li></ol>', fu: ['Which loans can I get?'] },
  all5: { done: 'Checked 5 lenders', txt: 'All <b>5 lenders</b> that match your <b>BMR 1</b>, cheapest first. <b>SIDBI</b> has the lowest interest, <b>HDFC Bank</b> and Bank of Baroda lend the most, and <b>HSBC</b> pays out fastest, in 2 to 3 days.', body: () => loanCards(['sidbi', 'citi', 'bob', 'sbi', 'hsbc']), fu: ['Why are SBI and HSBC lower?', 'Compare HDFC Bank and SIDBI'] },
  low5: { done: 'Compared 5 lenders', txt: 'They cost more. <b>SBI</b> charges <b>10.10%</b> and lends up to ₹30 Lakh. <b>HSBC</b> charges <b>11.25%</b> with a 2% fee and lends up to ₹20 Lakh, but pays out in 2 to 3 days.', fu: ['Compare SBI and HSBC', 'Compare HDFC Bank and SIDBI'] },
  cmp2: { done: 'Compared 2 loans', txt: () => cmpText(), body: () => cmpCard(), fu: () => cmpFu() },
  other: { txt: 'I can help with loans, your BMR and government subsidies. Try one of these:', fu: ['Which loans can I get?', 'Which subsidies can I get?', 'What does my BMR mean?'] },
};
const CHIP = { 'View all 5 offers': 'all5', 'Why are SBI and HSBC lower?': 'low5', 'What affects my rank?': 'affects', 'Can I lower my EMI?': 'lower', 'Which loans can I get?': 'loan', 'How do I apply?': 'apply', 'Which subsidies can I get?': 'sub', 'What does my BMR mean?': 'cmr', 'How can I improve my BMR?': 'improve', 'What documents do I need?': 'docs' };

/* Gujarat Textile Policy 2024, from the policy document. The unit = the prototype's estimate defaults: garments
   (Activity 1), Category 2 taluka, ₹2 Crore eFCI, ₹1.5 Crore term loan, 2,40,000 units of power a year -> ₹1.12 Crore */
const estBtn = primary('Calculate estimate', 'data-mi-go="estimate"');
const gsrc = (sec) => `<p class="mi-src">From the Gujarat Textile Policy 2024, ${sec}.</p>`;
const GTPQ = [
  ['What does this policy give me?', 'For a garment unit like yours, three benefits add up to about <b>₹1.12 Crore</b>. The capital subsidy is the biggest, at <b>₹60 Lakh</b>.',
    `<div class="mi-card mi-gtp"><div class="mi-lb">For your garment unit</div>
    <div class="mi-rw"><span>Capital subsidy<small>30% of your ₹2 Crore eFCI, paid over 5 years</small></span><b>₹60 Lakh</b></div>
    <div class="mi-rw"><span>Interest subsidy<small>₹5 Lakh a year for 8 years</small></span><b>₹40 Lakh</b></div>
    <div class="mi-rw"><span>Power subsidy<small>₹1 off each unit, for 5 years</small></span><b>₹12 Lakh</b></div>
    <div class="mi-rw mi-tot"><span>Total estimate</span><b>₹1.12 Crore</b></div>
    <div class="mi-hr"></div><div class="mi-lb">Also in the policy</div>
    <div class="mi-also"><span>Payroll: ₹5,000 a month for each woman worker, ₹4,000 for each man</span><span>Quality certification: half the cost, up to ₹10 Lakh</span><span>New technology: 65% of the cost, up to ₹50 Lakh</span></div><div class="mi-kt__ft">${estBtn}</div></div>${gsrc('section 5')}`],
  ['Do I get the garment or the weaving rates?', '<b>The garment rates.</b> Your unit makes garments, which the policy calls Activity 1. It gets higher rates than weaving, knitting and dyeing, which are Activity 2.',
    `${ktable({ label: 'Activity', cells: ['Garments<small>Your unit</small>', 'Weaving<small>And knitting, dyeing</small>'] }, [
      ['Capital subsidy', '% of eFCI', ['30%', '18%'], [1, 0]], ['Capital cap', '', ['₹100 Crore', '₹50 Crore'], [1, 0]],
      ['Interest subsidy', 'On your term loan', ['7% for 8 years', '7% for 7 years'], [1, 0]], ['Interest cap', 'A year, % of eFCI', ['2.5%', '2%'], [1, 0]]])}${gsrc('sections 4, 5.1 and 5.2')}`],
  ['What could stop my claim?', 'Five rules to watch:<ol><li>Your unit must be <b>outside a Municipal Corporation</b> area.</li><li>You need a <b>term loan</b>, sanctioned within 1 year of starting production.</li><li>Apply within <b>1 year of starting production</b>.</li><li>At least <b>85% of your staff</b> must be from Gujarat.</li><li>Keep producing: below 50% of your capacity, the subsidy is cut.</li></ol>', gsrc('sections 3.17, 5.1.2, 5.10 and 8.1')],
  ['How is my subsidy worked out?', 'It starts from your <b>eFCI</b>: what you spend on building and machines. Land, working capital and second-hand Indian machines don’t count. Your eFCI is <b>₹2 Crore</b>, and garment units in your taluka get <b>30%</b>, so your capital subsidy is <b>₹60 Lakh</b>. It’s paid in 5 equal parts of ₹12 Lakh a year, once production starts. Use your own numbers to check it.', `<div class="mi-kbw">${estBtn}</div>${gsrc('sections 3.11, 3.12 and 5.1')}`],
  ['Where and when do I apply?', 'Apply to the <b>District Industries Centre</b> in your district, since your investment is under ₹10 Crore. Do it within <b>1 year of starting production</b>. The policy runs from <b>1 Oct 2024 to 30 Sep 2029</b>.', gsrc('sections 2 and 8.1')],
];
GTPQ.forEach(([l, t, b], i) => {
  F[`gtp${i}`] = { done: 'Read the Gujarat Textile Policy 2024', txt: t, body: b ? () => b : null, fu: () => GTPQ.filter((_, j) => j !== i).map((x) => x[0]).filter((x) => !asked(x)).slice(0, 2) };
  CHIP[l] = `gtp${i}`;
});
CHIP['Tell me about Gujarat Textile Policy'] = 'gtp0';

// The kit's own "Ask AI Mitra: …" rows, answered as asked (20 Dec, desktop: several fell to the "I can help with…" reply or
// matched a nearby question). Figures are the screens' own: Dashboard, Know your business books, My loans, the schemes.
const PAYQ = 'Buyers now take <b>57 days</b> to pay you, 9 days longer than last year. That ties up about <b>₹10 Lakh</b>. Three things help:<ul><li>Offer 1 to 2% off for payment within 15 days</li><li>Send reminders a week before each due date</li><li>Ask your slowest buyers for part payment up front</li></ul>';
const CASHQ = 'Sales are up <b>12%</b> to ₹4.2 Crore in the last 12 months, but buyers now take <b>57 days</b> to pay you, 9 days longer than last year. That ties up about <b>₹10 Lakh</b>, so your average balance fell <b>8%</b> to ₹6.1 Lakh.';
const ASKED = [
  ['Why is my cash down when sales are up?', { done: 'Read your bank and GST records', txt: CASHQ, fu: ['How much of my money is with buyers?', 'How is my business doing?'] }],
  ['Why is my balance down?', { done: 'Read your bank statements', txt: CASHQ, fu: ['How much of my money is with buyers?'] }],
  ['How can I get buyers to pay faster?', { done: 'Read your income tax return', txt: PAYQ, fu: ['Why is my cash down when sales are up?'] }],
  ['How can I improve my BMR?', F.improve],
  ['How do working capital loans work?', { done: 'Checked 5 lenders', txt: 'A working capital loan pays for day-to-day costs, like stock, raw material and wages, while you wait for buyers to pay. You either repay it in monthly EMIs over 1 to 3 years, or draw what you need from a cash credit limit and pay interest only on what you use.<br><br>At <b>BMR 1</b>, you can borrow up to <b>₹50 Lakh</b> without collateral.', fu: ['Which loans can I get?'] }],
  ['Not sure where to start? AI Mitra can pick offers for your business', F.loan],
  ['How is my total outstanding worked out?', { done: 'Checked 4 active loans', txt: 'It’s what your bureau report shows as still unpaid on each loan, added up: <b>₹64.92 Lakh</b>.<ul><li>Term loan: ₹36.50 Lakh</li><li>Working capital term loan: ₹13.72 Lakh</li><li>Cash credit: ₹13.50 Lakh</li><li>Business credit card: ₹1.20 Lakh</li></ul>The ₹15.30 Lakh you can still draw on your cash credit and card isn’t counted.', fu: ['Can I lower my EMI?'] }],
  ['Which subsidy fits my unit best?', { done: 'Checked 40+ government subsidies', txt: 'The <b>Gujarat Textile Policy 2024</b>, up to <b>₹1.2 Crore</b> for a textile unit like yours. Open it to work out your own amount.', fu: ['Tell me about Gujarat Textile Policy', 'Which subsidies can I get?'] }],
  ['What does this policy offer a unit like mine?', { done: 'Checked the scheme rules', txt: () => `The department hasn’t published the benefit details of <b>${SUBX.scheme || 'this policy'}</b> yet. Your Udyam and GST details match it${SUBX.upto ? `, and it gives up to <b>${SUBX.upto}</b>` : ''}. Talk to an expert to confirm what applies to your unit before you apply.`, fu: ['Which subsidies can I get?'] }],
  ['Which of these 17 benefits fit my unit?', { done: 'Checked the scheme rules', txt: 'For a medium textile unit buying machines with a loan, these usually apply:<ul><li><b>Capital subsidy</b> on your machines</li><li><b>Interest subsidy</b> on your term loan</li><li>Help with <b>power costs</b> and <b>quality certification</b></li></ul>Tap <b>Calculate estimate</b>, pick them, and I’ll add them up.', fu: ['Which subsidies can I get?'] }],
  ['Why do late GST returns pull my rank down?', { done: 'Read your GST returns', txt: '3 of your GST returns this year were filed after the due date, with <b>₹650</b> in late fees. Your BMR reads your filing record as a sign of how well your books are kept, so each late return pulls it down a little.<br><br>You’re still at <b>BMR 1, Excellent</b>. File every return by its due date and it stays there.', fu: ['How can I improve my BMR?'] }],
  ['How do I keep more of each sale?', { done: 'Read your income tax return', txt: 'You kept <b>₹16.7 Lakh</b> of ₹4.18 Crore in sales, about ₹4 in every ₹100. Two costs grew faster than sales: materials and making costs, up 15%, and interest, up from ₹4.8 Lakh to ₹9.4 Lakh. Three things help:<ul><li>Agree prices with your main suppliers for the year</li><li>Bring cash credit use under 30% to cut interest</li><li>Review prices on your lowest-margin orders</li></ul>', fu: ['Why did my profit fall?'] }],
  ['How can I reduce my costs?', { done: 'Read your income tax return', txt: 'Three costs grew faster than your sales this year: <b>materials</b>, up 14% to ₹2.97 Crore, <b>power and job work</b>, up 19% to ₹41.8 Lakh, and <b>loan interest</b>, up from ₹4.8 Lakh to ₹9.4 Lakh. Three things help:<ul><li>Agree prices with your main suppliers for the year</li><li>Bring cash credit use under 30% to cut interest</li><li>Get a second quote for power and job work</li></ul>', fu: ['Why did my profit fall?'] }],
  ['How can I improve my margins?', { done: 'Read your income tax return', txt: 'Your net margin is <b>4.0%</b>, down from 5.0% in FY 2024-25. Materials and loan interest grew faster than your sales. Three things help:<ul><li>Agree prices with your main suppliers for the year</li><li>Review prices on your lowest-margin orders</li><li>Bring cash credit use under 30% to cut interest</li></ul>', fu: ['How can I reduce my costs?', 'Why did my profit fall?'] }],
  ['Why did my cheques bounce?', { done: 'Read your bank statements', txt: 'Both were from your <b>SBI account ••4821</b>, in November. There wasn’t enough money in it on the day each cheque came in, so the bank sent them back. If either one is still unpaid, send the money by bank transfer.', fu: ['Why is my balance down?'] }],
  // Dashboard, Business at a glance (Shreya's frame, 23 Dec; wording Proposed)
  ['How can I grow my sales?', { done: 'Read your GST returns', txt: 'Your sales grew <b>12%</b> to ₹4.18 Crore in FY 2025-26, but <b>5 buyers</b> bring in 54% of them. If one stops buying, you feel it. Three things help:<ul><li>Add new buyers: 14 businesses near you on MSME47 could be a fit</li><li>Offer your 5 big buyers a yearly order plan</li><li>Show your smaller buyers more of your range</li></ul>', fu: ['How much of my money is with buyers?', 'Which loans can I get?'] }],
  ['How can I claim my tax credit?', { done: 'Read your GST returns', txt: 'You can still claim <b>₹1.6 Lakh</b> of GST credit from FY 2025-26. It’s in your GSTR-2B, but you haven’t taken it yet. Ask your CA to do two things:<ul><li>Match it with your purchase bills</li><li>Claim it in your next GSTR-3B</li></ul>Another ₹1.6 Lakh is blocked or past its deadline, so it can’t be claimed.', fu: ['How is my business doing?'] }],
  ['How can I avoid bounces?', { done: 'Read your bank statements', txt: '<b>2 of the 118</b> cheques you wrote since June bounced, both in November, because your account was short of money. Three things help:<ul><li>Keep the money in your account until the cheque clears</li><li>Date your cheques for after your buyers pay you</li><li>Pay by bank transfer or UPI when money is tight</li></ul>', fu: ['How much of my money is with buyers?'] }],
  // Know your business, the side panels (Shreya, 24 Dec: "keep an AI Mitra entry", then "frame it a bit mature"): what an owner
  // would ask their CA or banker, answered from that panel's own figures. Wording Proposed
  ['Why can’t I claim the full credit?', { done: 'Read your GST returns', txt: 'Of the <b>₹3.2 Lakh</b> unclaimed, half can’t be recovered:<ul><li><b>₹0.9 Lakh</b> is blocked. GST gives no credit on vehicles, food and staff welfare</li><li><b>₹0.7 Lakh</b> crossed the claim deadline</li></ul>The other <b>₹1.6 Lakh</b> is in your GSTR-2B. To stop losing credit to deadlines, have your CA match GSTR-2B with your purchase bills every month, before filing GSTR-3B.', fu: ['How can I claim my tax credit?'] }],
  ['Is my reverse charge credit fully claimed?', { done: 'Read your GST returns', txt: 'Yes. You paid <b>₹38,000</b> of GST yourself under reverse charge in FY 2025-26, on services like goods transport, and claimed the same amount back as credit. Nothing is pending here.', fu: ['Why can’t I claim the full credit?'] }],
  ['How much reversed credit can I get back?', { done: 'Read your GST returns', txt: 'Up to <b>₹0.7 Lakh</b> of the ₹1.8 Lakh. It was reversed mostly because suppliers haven’t uploaded their bills. Once they file them in GSTR-1, you can claim that credit again.<br><br>The other <b>₹1.1 Lakh</b> is on blocked or part-business items, so it stays reversed.', fu: ['Why can’t I claim the full credit?'] }],
  ['Is my tax credit being used fully?', { done: 'Read your GST returns', txt: 'Almost. You used <b>₹16.5 Lakh</b> of credit in FY 2025-26, and <b>₹1.2 Lakh</b> was left on 31 March 2026. Some cash payment is unavoidable, because CGST credit can’t pay SGST and reverse charge is always paid in cash.<br><br>Ask your CA to confirm that IGST credit is used up first, as the rules need.', fu: ['Why am I still paying GST in cash?'] }],
  ['How much should I keep in my cash ledger?', { done: 'Read your GST returns', txt: 'About one month’s need. You paid <b>₹6.2 Lakh</b> of GST in cash in FY 2025-26, or around <b>₹52,000</b> a month. Your balance on 31 March 2026 was <b>₹42,000</b>, so it’s at a sensible level. Anything much higher is working capital lying idle.', fu: ['Why am I still paying GST in cash?'] }],
  ['Why am I still paying GST in cash?', { done: 'Read your GST returns', txt: 'You paid <b>₹6.21 Lakh</b> in cash in FY 2025-26, for three reasons:<ul><li><b>₹5.81 Lakh</b>: tax on your sales that your credit didn’t cover</li><li><b>₹38,000</b>: reverse charge, which is always paid in cash</li><li><b>₹1,890</b>: interest and late fees, which you can avoid</li></ul>The <b>₹1.6 Lakh</b> of credit you haven’t claimed yet would bring the first one down.', fu: ['How can I claim my tax credit?'] }],
  ['How much do I depend on my top 5 buyers?', { done: 'Read your GST returns', txt: 'They brought in <b>54%</b> of your sales in FY 2025-26, about <b>₹2.26 Crore</b>. <b>Mehta Garments</b> alone is 21%, or ₹87.8 Lakh, so losing them would cost you about 2.5 months of sales. To lower the risk:<ul><li>Agree a yearly order commitment with Mehta Garments</li><li>Set a limit on how much any one buyer can owe you</li><li>Grow mid-sized buyers like Kapoor Exports and Surat Saree House</li></ul>', fu: ['How much of my money is with buyers?'] }],
  ['Which supplier should I renegotiate with first?', { done: 'Read your GST returns', txt: '<b>Shah Yarns</b>. They’re 24% of your purchases, about <b>₹73 Lakh</b> in FY 2025-26, so even a 2% better rate saves around <b>₹1.5 Lakh</b> a year. You can offer a yearly order in return.<br><br>Ganesh Dyeing Works is next, at 12%.', fu: ['Which costs grew faster than my sales?'] }],
  ['Is my business too dependent on Gujarat?', { done: 'Read your GST returns', txt: 'For sales, no. Gujarat is <b>46%</b> of your sales, and Maharashtra is a healthy 31%. For purchases, it’s higher: <b>68%</b> comes from Gujarat, so a supply problem there would hit you directly.<br><br>Keep a second supplier ready in Maharashtra, where you already buy about ₹55 Lakh a year.', fu: ['Which supplier should I renegotiate with first?'] }],
  ['What is holding my score back?', { done: 'Read your GST returns', txt: 'Late filing in <b>Rajasthan</b>. Your score there is 78, against 98 in Gujarat and 90 in Maharashtra. Of the <b>3 late returns</b> in FY 2025-26, 2 were for Rajasthan, 4 and 6 days late.<br><br>Recent returns count more, so filing the next two Rajasthan quarters by the 22nd should lift it.', fu: ['What did late filing cost me?'] }],
  ['What did late filing cost me?', { done: 'Read your GST returns', txt: '<b>₹650</b> in late fees and <b>₹1,240</b> in interest in FY 2025-26. The money is small, but the record matters more: lenders and your BMR both read late GST returns as a warning sign.<br><br>2 of the 3 late returns were for Rajasthan, so start there.', fu: ['What is holding my score back?'] }],
  ['Can this mismatch bring a GST notice?', { done: 'Read your GST returns', txt: 'The risk is low. Notices usually go out when GSTR-1 is higher than GSTR-3B, because tax looks unpaid. Yours is the other way: GSTR-3B is <b>₹42,000</b> higher in FY 2025-26, so the tax is already paid.<br><br>Still, correct it. If a bill is missing from GSTR-1, your buyer can’t claim credit on it. Check August for Gujarat (₹30,000) and December for Maharashtra (₹12,000).', fu: ['What is holding my score back?'] }],
  ['Which ratios will a lender check first?', { done: 'Read your income tax return', txt: 'Usually these three, from your FY 2025-26 return:<ul><li><b>Current ratio, 1.45</b>: above the 1.33 lenders look for</li><li><b>Receivable days, 57</b>: just inside their 60-day comfort level, up from 48</li><li><b>Net margin, 4.0%</b>: down from 5.0%, so expect a question on it</li></ul>', fu: ['Which costs grew faster than my sales?', 'How much of my money is with buyers?'] }],
  ['Which costs grew faster than my sales?', { done: 'Read your income tax return', txt: 'Sales grew <b>12%</b> in FY 2025-26. Three costs grew faster:<ul><li><b>Materials</b>: up 14% to ₹2.97 Crore</li><li><b>Power and job work</b>: up 19% to ₹41.8 Lakh</li><li><b>Loan interest</b>: up from ₹4.8 Lakh to ₹9.4 Lakh</li></ul>Materials matter most. They took ₹71 of every ₹100 you sold, against ₹69.60 the year before, which cost you about <b>₹6 Lakh</b> of profit.', fu: ['Which supplier should I renegotiate with first?'] }],
  ['Is my borrowing at a safe level?', { done: 'Read your income tax return', txt: 'Yes. On 31 March 2026 you owed <b>₹61.4 Lakh</b> against a net worth of <b>₹1.28 Crore</b>, or ₹0.48 for every ₹1 of your own.<br><br>Keep an eye on short-term loans, which rose from ₹30 Lakh to ₹49 Lakh in a year. Your profit now covers interest 3.4 times, down from 6.2 times.', fu: ['Which ratios will a lender check first?'] }],
  ['Where is most of my money going?', { done: 'Read your bank statements', txt: 'To suppliers. From September to November 2026, they took <b>₹78.9 Lakh</b> of the ₹1.07 Crore debited, or 74%. Power and job work came next at ₹10.9 Lakh, then wages at ₹6.4 Lakh and loan EMIs at ₹3.0 Lakh.<br><br>So better supplier rates or longer payment terms will help your cash more than any other cut.', fu: ['Which supplier should I renegotiate with first?'] }],
  ['How much balance should I keep?', { done: 'Read your bank statements', txt: 'Enough to cover what is already committed: your EMIs of <b>₹1,15,014</b> a month, the week’s wages, and every cheque you’ve issued that hasn’t cleared.<br><br>Keep it in <b>SBI ••4821</b>. That’s the account that ran short in November, when 2 cheques bounced.', fu: ['Will bounced cheques affect my loan application?'] }],
  ['Will bounced cheques affect my loan application?', { done: 'Read your bank statements', txt: 'They can. Lenders usually read your last 6 months of statements, and yours show <b>2 bounced cheques</b> in November, both for low balance in SBI ••4821. That’s 2 of 118 since June, so it’s easy to explain.<br><br>Keep proof that both payments were made later, and avoid another bounce before you apply.', fu: ['How much balance should I keep?'] }],
  ['Do cash deposits raise questions with lenders?', { done: 'Read your bank statements', txt: 'Only when they’re large or irregular. Yours are under <b>4%</b> of the money credited and steady every month, so most of your sales are visible in your statements. Keep the bills for any month with a higher deposit.', fu: ['Will bounced cheques affect my loan application?'] }],
  ['How much of my money is with buyers?', { done: 'Read your income tax return', txt: '<b>₹65.3 Lakh</b> on 31 March 2026, up from ₹49.1 Lakh a year before. Buyers took 57 days to pay, 9 days longer, and those 9 days alone hold up about <b>₹10 Lakh</b>. What works in practice:<ul><li>Write the credit days on every order and bill</li><li>Hold new supply to anyone past 60 days</li><li>For large buyers, get bills paid early through TReDS, the RBI-licensed platforms for this</li></ul>', fu: ['How much do I depend on my top 5 buyers?'] }],
];
ASKED.forEach(([l, a], i) => { F[`asked${i}`] = a; CHIP[l] = `asked${i}`; });

// A visitor on the landing page (Shreya, 20 Dec: "there's no Ratan Fabrics yet since the user hasn't even registered"):
// general answers about MSME47, no business's rank, figures or name, no bank named; Get early access where it helps.
const JOIN = () => primary('Get early access', 'data-mi-go="signup"');
const GF = {
  cmr: { done: 'About BMR', txt: 'Bharat MSME Rank (BMR) is a health score for a business, from 1 to 10. The closer to 1, the better. It reads four records: GST returns, bank statements, income tax returns and the credit bureau report.<br><br>A good rank tells lenders the business is strong, which helps with faster approvals and better interest rates. Register to see your own BMR.', body: JOIN, fu: ['What affects a BMR?', 'Which loans could my business get?'] },
  affects: { done: 'About BMR', txt: 'Four records shape it:<ul><li><b>GST returns</b>, filed on time</li><li><b>Bank statements</b>, with a steady balance</li><li><b>Income tax returns</b></li><li><b>Credit bureau report</b>, with EMIs paid on time</li></ul>', fu: ['How can a business improve its BMR?'] },
  improve: { done: 'About BMR', txt: 'File GST returns by the due date, keep a steady balance in the bank, pay every EMI on time, and keep cash credit use under 30% of the limit. The rank updates every month.', body: JOIN, fu: ['Which loans could my business get?'] },
  loan: { done: 'About loans on MSME47', txt: 'MSME47 matches your business with loan offers from Private &amp; Public Banks &amp; NBFCs, based on your BMR, turnover and years in business. You compare interest, fees and how soon the money arrives, and can apply to more than one lender at a time.<br><br>Register to see the offers your business can get.', body: JOIN, fu: ['What is a BMR?', 'Which subsidies could I get?'] },
  sub: { done: 'About subsidies on MSME47', txt: 'MSME47 tracks 140+ central and state government subsidies and checks them against your Udyam and GST details. You see the ones your unit qualifies for and how much assistance each could give, for machines, interest, power and more.<br><br>Register to see your matches.', body: JOIN, fu: ['What do I need to register?', 'Which loans could my business get?'] },
  docs: { done: 'About registering', txt: 'Your mobile number and GSTIN are enough to start. With your consent, MSME47 fetches your business details from Udyam and GST, so there is little to type.', body: JOIN, fu: ['What is a BMR?'] },
  apply: { done: 'About registering', txt: 'Register with your mobile number and GSTIN, confirm your business details, and MSME47 shows your BMR, loan offers and subsidy matches. You apply from there.', body: JOIN, fu: ['What do I need to register?'] },
  // the landing page's own questions for Buyers and suppliers and the Dashboard (23 Dec; wording Proposed)
  buyers: { done: 'About buyers and suppliers', txt: 'Create your profile and MSME47 shows you verified buyers and suppliers for your trade and city. You can send a request, look through a catalogue, message them and ask for a quote.<br><br>Register to see the businesses that fit yours.', body: JOIN, fu: ['What do I need to register?', 'What is a BMR?'] },
  cash: { done: 'About the dashboard', txt: 'Sales can go up while cash goes down when buyers pay late, stock is bought early, or EMIs and tax fall in the same month. The dashboard puts your sales and your bank balance side by side, so you can see which one it is.<br><br>Register to see yours.', body: JOIN, fu: ['What do I need to register?', 'What is a BMR?'] },
  photo: F.photo,
  other: { txt: 'I can explain BMR, loans and government subsidies on MSME47. Try one of these:', fu: ['What is a BMR?', 'Which loans could my business get?', 'Which subsidies could I get?'] },
};
const guestKey = (k) => (/^(cmp2|all5|low5|emi|lower|loan)/.test(k) ? 'loan' : /^(sub|gtp)/.test(k) ? 'sub' : GF[k] ? k : 'other');
Object.assign(CHIP, { 'What is a BMR?': 'cmr', 'What affects a BMR?': 'affects', 'How can a business improve its BMR?': 'improve', 'Which loans could my business get?': 'loan', 'Which subsidies could I get?': 'sub', 'What do I need to register?': 'docs' });

function route(t) {
  t = t.toLowerCase();
  if (GUEST && /buyer|supplier/.test(t)) return 'buyers'; if (GUEST && /cash.*(down|low)/.test(t)) return 'cash';
  if (/gujarat|textile|garment|weav|efci|power tariff|payroll/.test(t)) {
    if (/apply|when|where|deadline|last date|submit/.test(t)) return 'gtp4'; if (/garment|weav|activity|which rate/.test(t)) return 'gtp1';
    if (/stop|reject|eligib|qualif|condition|rule|lose|cancel/.test(t)) return 'gtp2'; if (/how much|work|calculat|efci|capital|amount/.test(t)) return 'gtp3'; return 'gtp0';
  }
  if (/(all|every|other|more)\s+(\d\s+)?(loan\s+)?(offers?|lenders?|banks?)|all the (offers|lenders|banks)/.test(t)) return 'all5';
  if (/compar|\bvs\b|versus/.test(t) || Object.values(LNAME).filter((x) => x.test(t)).length >= 2) return `cmp2:${cmpPair(t).join(',')}`;
  if (/improve|better|increase/.test(t)) return 'improve'; if (/document|papers/.test(t)) return 'docs'; if (/apply/.test(t)) return 'apply';
  if (/lower|reduce/.test(t) && /emi/.test(t)) return 'lower'; if (/emi|repay|due|instal|outstanding|debt/.test(t)) return 'emi';
  if (/bmr|cmr|rank|score/.test(t) && /affect|why|holding|records|behind|depend|based on/.test(t)) return 'affects';
  if (/bmr|bharat msme|cmr|score|cibil|rank|credit report/.test(t)) return 'cmr'; if (/subsid|scheme|grant|government/.test(t)) return 'sub';
  if (/loan|lend|borrow|finance|money|credit/.test(t)) return 'loan'; return 'other';
}

/* ---------- screen contexts: the questions for what you're looking at ---------- */
let SUBX = {}; // the scheme on screen, read from the page
function subQs() {
  const x = SUBX; const nm = x.scheme || 'this scheme';
  return {
    'sub:subsidies': [['Which scheme gives me the most?', 'The <b>Gujarat Textile Policy 2024</b>, up to <b>₹1.2 Crore</b> for a textile unit like yours. Open it to work out your own amount.'],
      ['Do I have to pay a subsidy back?', 'No. A subsidy is money the government gives you for things like machines, interest or power. You only have to follow the scheme rules, like keeping the unit running.'],
      ['How long until I get the money?', 'Usually 3 to 6 months after you apply, once the scheme office checks your claim. Interest subsidy comes every year with your loan.']],
    'sub:sub-list': [['Which of these fit my unit?', 'All of them match your Udyam details as a medium textile unit in Gujarat. Start with the ones marked as key schemes.'],
      ['Can I get more than one scheme?', 'Yes. You can combine central and state schemes, as long as you don’t claim the same cost twice.'],
      ['Do I have to pay a subsidy back?', 'No. You only have to follow the scheme rules, like keeping the unit running.']],
    'sub:sub-detail': /textile/i.test(nm) ? GTPQ : [['Am I eligible for this scheme?', `Yes, based on your Udyam and GST details. ${nm} gives up to <b>${x.upto || 'the amount shown'}</b>. Tap <b>Calculate estimate</b> to see what you could get.`],
      ['What is eFCI?', 'eFCI (Eligible Fixed Capital Investment) is what you spend on plant, machinery and building. Most subsidies are a share of it, so a higher eFCI means a bigger subsidy.'],
      ['What documents do I need?', 'Your Udyam certificate, GST returns, machine invoices and a bank loan sanction letter, if you’re taking a loan.']],
    'sub:est': [['Which benefits should I pick?', 'Pick the ones you’ll actually use. Capital and interest subsidies suit most units buying machines with a loan. The power subsidy helps if your electricity bill is high.'],
      ['What is eFCI?', 'eFCI (Eligible Fixed Capital Investment) is what you spend on plant, machinery and building. Your capital subsidy is a share of it.'],
      ['Is this amount final?', 'No, it’s an estimate. The final amount is decided by the scheme office after they check your claim.']],
    'sub:sub-estimate': [['How is my estimate worked out?', `You could get <b>${x.total || 'this amount'}</b> from ${x.n || 'these'} benefits of ${nm}. Each line in the breakdown shows how it’s worked out from your eFCI, loan and power use.`],
      ['Can I use this with a loan?', 'Yes. The interest subsidy pays part of your loan interest every year, so a loan from HDFC Bank at 9.45% would cost you much less.'],
      ['What should I do next?', 'Talk to an expert to start your claim, or save this estimate and apply once you’ve bought your machines. I’ll remind you before the deadline.']],
  }[KS.cur];
}
// Finance Hub's bureau rank sheet: that rank is 2, and cash credit use is what lifts it. BMR is a different rank, at 1
const BMRQ = [['How do I reach bureau rank 1?', 'You’re at <b>bureau rank 2, Excellent</b>. The one thing to fix is cash credit: you’re using <b>54%</b> of your limit, and lenders like to see under 30%. Pay back about <b>₹6 Lakh</b> and keep it there. CIBIL updates your rank every month, so you could reach <b>rank 1</b> in a month or two.'],
  ['Why does cash credit use matter?', 'When you use most of your limit, lenders worry you’re short of cash. Keeping it under 30% shows you have money to spare, and your rank improves.'],
  ['What records shape my BMR?', 'Four: your <b>GST returns</b>, <b>bank statements</b>, <b>income tax returns</b> and <b>credit bureau report</b>. Filing on time and keeping a steady cash flow keep your rank strong.']];
// Know your business (screens/business): its Business home and ITR steps. Figures are that hub's books for FY 2025-26.
const PROFITQ = ['Why did my profit fall?', 'Sales grew <b>12%</b> to ₹4.18 Crore, but net profit fell <b>11%</b> to ₹16.7 Lakh. Two costs grew faster than sales:<ul><li>Materials and making costs, up 15%</li><li>Interest, up from ₹4.8 Lakh to ₹9.4 Lakh as your loans grew</li></ul>So your net margin fell from 5.0% to 4.0%.'];
const BIZQ = {
  'biz:home': [['How is my business doing?', 'Sales are up <b>12%</b> to ₹4.2 Crore in the last 12 months. But net profit fell <b>11%</b> last year and your average bank balance is down 8%, because buyers are paying you later. Collecting faster would help most.'],
    PROFITQ,
    ['What records shape my BMR?', 'Four: your <b>GST returns</b>, <b>bank statements</b>, <b>income tax returns</b> and <b>credit bureau report</b>. Filing on time and keeping a steady cash flow keep your rank strong.']],
  'biz:itr': [PROFITQ,
    ['How much of my money is with buyers?', '<b>₹65.3 Lakh</b> on 31 March 2026, up from ₹49.1 Lakh a year before. Buyers took 57 days to pay, 9 days longer, and those 9 days alone hold up about <b>₹10 Lakh</b>. What works in practice:<ul><li>Write the credit days on every order and bill</li><li>Hold new supply to anyone past 60 days</li><li>For large buyers, get bills paid early through TReDS, the RBI-licensed platforms for this</li></ul>'],
    ['What will lenders see in my ITR?', 'Three things: sales growing <b>12%</b>, operating profit that covers interest <b>3.4 times</b>, and loans at <b>0.48</b> of your net worth. All three are healthy. The weak spot is cash: buyers pay later, so your cash cycle grew to 86 days.']],
};
BIZQ['biz:itr'].push(['How can I shorten my cash cycle?', 'Your cash is tied up for <b>86 days</b>, 17 more than last year: stock sits 68 days and buyers take 57 days to pay. Collecting 10 days sooner would free about <b>₹11 Lakh</b>.'],
  ['Why did my interest cover fall?', 'Interest nearly doubled, from ₹4.8 Lakh to ₹9.4 Lakh, as your loans grew, while operating profit rose only 6%. At <b>3.4 times</b> you’re still above the 2 times lenders look for.'],
  ['What does this mean for a loan?', 'Lenders read your ratios together. Yours show steady sales, comfortable debt and enough profit to cover interest. Slower collections are the one thing they may ask about.']);
// a tapped row gets its own answer, wherever it sits
Object.values(BIZQ).flat().filter(([l]) => !CHIP[l]).forEach(([l, a], i) => { const k = `bizq${i}`; F[k] = { done: 'Read your business records', txt: a }; CHIP[l] = k; });
function lnQs() {
  const [a, b] = CMP.map((id) => LND[id]);
  if (KS.cur === 'ln:mine') return [
    ['What do I owe right now?', 'You owe <b>₹64.92 Lakh</b> in all:<ul><li>Term loan: ₹36.50 Lakh</li><li>Working capital term loan: ₹13.72 Lakh</li><li>Cash credit: ₹13.50 Lakh</li><li>Business credit card: ₹1.20 Lakh</li></ul>Your EMIs come to <b>₹1,15,014</b> a month. The next one, <b>₹65,171</b> on your term loan, is due today.'],
    ['Should I draw my free ₹15.30 Lakh?', 'Only if you need it for a short gap, like paying suppliers before a customer pays you. Cash credit charges interest only on what you use. Right now you use <b>54%</b> of your ₹25 Lakh limit. Using much more can pull your BMR down. For a big or long-term spend, a term loan suits better: your offers start at <b>8.90%</b> with SIDBI.'],
    ['What is the ₹36,800 payment on 3 Dec?', 'It went out of your account with no loan reference, so it isn’t linked to any of your loans yet. If it’s a loan EMI, tap <b>Review</b> and pick the loan, so your monthly EMIs add up correctly. If it isn’t, tap <b>Later</b>.']];
  if (KS.cur === 'ln:track') {
    const eh = emiOf(OFFER.citi, LND.citi.rate, 36); const es = emiOf(OFFER.sidbi, LND.sidbi.rate, 36);
    return [
      ['How do my 2 offers compare?', `<b>HDFC Bank</b> offers <b>${lakh(OFFER.citi)}</b> at 9.45%, an EMI of ${inr(eh)} a month. <b>SIDBI</b> offers <b>${lakh(OFFER.sidbi)}</b> at 8.90%, an EMI of ${inr(es)}, and its fee is lower: ${inr(OFFER.sidbi * 0.005)} against ${inr(OFFER.citi * 0.015)}. HDFC Bank lends more and pays out faster, in 3 to 4 days against 5 to 7. You can accept only one, so pick before 13 Dec.`],
      ['What is a KFS?', 'The KFS (Key Fact Statement) is a one-page summary of your loan: the amount, interest, fees, EMI and total cost. Every lender must give you one, so you can compare offers fairly. Accept yours by 13 Dec.'],
      ['What happens after I accept?', 'The lender checks your documents and may call you, usually in 5 to 7 working days. Then you sign the sanction letter online with an OTP, and the money is sent.']];
  }
  if (KS.cur === 'ln:compare') return [['How do these loans compare?', cmpText()],
    ['What is APR?', 'APR is the yearly cost of a loan with the fees added, not just the interest. It’s the fairest way to compare two offers: the lower one costs you less.'],
    ['Can I apply to both?', `Yes. Tap <b>Apply to 2 lenders</b> and both ${a.name} and ${b.name} get your application. When their offers arrive, you pick one. Each application adds a check on your credit bureau report, so two is fine, but avoid many at once.`]];
  const keep = CMP; CMP = ['citi', 'sidbi'];
  const q = [['Which offer is the cheapest?', '<b>SIDBI</b>, at <b>8.90%</b> with a 0.5% fee. Look at the APR too: it adds the fees, so it shows the real yearly cost. SIDBI’s is 9.24%, the lowest of the 5.'],
    ['How do HDFC Bank and SIDBI compare?', cmpText(), cmpCard()],
    ['Why do these lenders fit me?', 'They all lend to businesses with BMR 1 to 3, so your BMR 1 qualifies for each one.']];
  CMP = keep; return q;
}
function flowQs() {
  const v = kvals();
  return {
    sending: [['What happens now?', `${v.NAME} is checking your details and preparing your offer. It comes with a KFS, a one-page summary of the loan, usually in under a minute.`],
      ['How long will it take?', 'Usually under a minute. We’ll also SMS and email you when the offer arrives.'],
      ['What did I share with the bank?', 'Your business, GST, bank and credit bureau details, only for this application. You agreed to this on the last step.']],
    kfs: [['What does my KFS say?', `You get <b>${v.AL}</b> for ${v.N / 12} years at ${v.RATE}% and pay <b>${v.EMI} a month</b>. After the ${v.FEE} fee, <b>${v.FINAL}</b> reaches your account. The APR of ${v.APR}% includes fees, so it’s the real yearly cost. Use it to compare lenders.`],
      ['Is this a good offer for me?', `Yes. ${v.RATE}% is among the lowest of your matches, and the EMI is comfortable for a business with your turnover.`],
      ['What if I don’t accept by 13 Dec?', 'The offer expires and you’d need to apply again. Nothing is charged if you let it lapse.']],
    kfsdoc: [['What should I check in the KFS?', `Check 4 things: the amount (${v.AFULL}), the EMI (${v.EMI}), the APR (${v.APR}%) and the processing fee (${v.FEE}). If they match what you expected, you can accept.`],
      ['What is RBLR?', `RBLR is the bank’s Repo Based Lending Rate. Your ${v.RATE}% rate is linked to it, so if RBI changes the repo rate, your rate can change too.`],
      ['What is the cooling-off period?', 'For 3 days after the money reaches you, you can return the loan with no penalty. You only pay interest for the days you had it.']],
    verifying: [['What will the bank check?', `${v.NAME} confirms your business details and documents. They may call you or visit your unit.`],
      ['How long does it take?', 'Usually 5 to 7 working days. We’ll keep you updated by SMS and WhatsApp.'],
      ['What documents should I keep ready?', 'Your latest stock statement, partner KYC (Aadhaar and PAN) and your factory rent agreement.']],
    sanctioned: [['What does sanctioned mean?', `${v.NAME} has formally approved your loan of <b>${v.AL}</b>, on the same terms as your KFS.`],
      ['Has anything changed from my KFS?', `No. The rate (${v.RATE}%), APR (${v.APR}%) and EMI (${v.EMI}) are the same as the KFS you accepted.`],
      ['How do I sign the sanction letter?', 'Tap <b>Sign sanction letter</b> and enter the OTP sent to your Aadhaar-linked mobile. It takes about 2 minutes.']],
    disbursal: [['When will I get my money?', `<b>${v.FINAL}</b> reaches your account ending 4521 by 16 Dec.`],
      ['When is my first EMI?', `On 5 Jan 2027, for <b>${v.EMI}</b>. I’ll remind you 3 days before.`],
      ['Can I repay early?', 'Yes, part or all of it. Check the prepayment terms in your KFS first, as some lenders charge a small fee.']],
  }[KS.cur];
}
const contextQs = () => (KS.cur?.startsWith('biz:') ? BIZQ[KS.cur] : KS.cur?.startsWith('ln:') ? lnQs() : KS.cur?.startsWith('sub:') ? subQs() : KS.cur === 'cmr' ? BMRQ : flowQs());
const LSCR = { sending: 'Your application', kfs: 'KFS summary', kfsdoc: 'Key Fact Statement', verifying: 'Lender verification', sanctioned: 'Sanctioned loan', disbursal: 'Money on its way' };
function mctx() {
  const c = KS.cur || '';
  if (c === 'cmr') return { icon: 'round-graph', t: 'Bureau rank', sub: 'your bureau rank', done: 'Read your bureau report' };
  if (c === 'biz:home') return { icon: 'chart-2', t: 'Know your business', sub: 'your business records', done: 'Read your GST, ITR and bank records' };
  if (c === 'biz:itr') return { icon: 'document-text', t: 'Income tax returns', sub: 'your ITR', done: 'Read your ITR for FY 2025-26' };
  if (c.startsWith('ln:')) return { icon: 'banknote', t: { 'ln:mine': 'My loans', 'ln:compare': 'Compare loans', 'ln:track': 'Track applications' }[c] || 'Loan offers', sub: { 'ln:mine': 'your loans and EMIs', 'ln:compare': `${LND[CMP[0]].name} and ${LND[CMP[1]].name}`, 'ln:track': 'your HDFC Bank and SIDBI applications' }[c] || 'your loan offers', done: 'Read your loan offers' };
  if (c.startsWith('sub:')) {
    const nm = SUBX.scheme || 'Gujarat Textile Policy 2024'; const list = c === 'sub:subsidies' || c === 'sub:sub-list'; const est = /est/.test(c);
    return { img: SUBIMG + (list ? 'logo-msme.png' : /gujarat|textile/i.test(nm) ? 'logo-gujarat.png' : /lean/i.test(nm) ? 'logo-mcls.png' : /zed/i.test(nm) ? 'logo-zed.png' : /ramp/i.test(nm) ? 'logo-ramp.png' : /pmegp|employment generation/i.test(nm) ? 'logo-pmegp.png' : /credit linked|clcss/i.test(nm) ? 'logo-clcss.png' : 'logo-msme.png'), t: list ? 'Schemes for your unit' : nm, sub: list ? 'these schemes' : est ? 'your estimate' : `the ${nm.replace(/ \d{4}$/, '')}`, done: 'Checked the scheme rules' };
  }
  const v = kvals();
  return { img: LOGO(KS.id), t: v.NAME, sub: { sending: `your ${v.NAME} application`, kfs: `your ${v.NAME} KFS`, kfsdoc: `your ${v.NAME} KFS`, verifying: `your ${v.NAME} verification` }[c] || `your ${v.NAME} loan`, k: LSCR[c], done: `Read your ${v.NAME} offer` };
}

// Finance Hub's presenter steps (and routes) -> the context AI Mitra opens with. Anything else opens the starters.
const STEP = {
  'cmr-sheet': 'cmr', loans: 'ln:offers', offers: 'ln:offers', 'your-amount': 'ln:offers', amount: 'ln:offers',
  compare: 'ln:compare', 'compare-empty': 'ln:compare', 'compare-one': 'ln:compare', 'compare-drawer': 'ln:compare',
  track: 'ln:track', sidbi: 'ln:track', mine: 'ln:mine', 'mine-review': 'ln:mine', 'mine-edit': 'ln:mine', 'mine-emi': 'ln:mine', 'mine-set': 'ln:mine',
  sending: 'sending', kfs: 'kfs', 'kfs-doc': 'kfsdoc', verifying: 'verifying', sanctioned: 'sanctioned', nesl: 'sanctioned', disbursal: 'disbursal',
  subsidies: 'sub:subsidies', 'sub-units': 'sub:subsidies', 'sub-single': 'sub:subsidies', 'sub-refine-sheet': 'sub:subsidies',
  'sub-list': 'sub:sub-list', 'sub-list-new': 'sub:sub-list', 'sub-explore-sheet': 'sub:sub-list',
  'sub-detail': 'sub:sub-detail', 'sub-detail-est': 'sub:sub-detail', 'sub-detail-other': 'sub:sub-detail', 'sub-detail-ag': 'sub:sub-detail', 'sub-benefit-sheet': 'sub:sub-detail', 'sub-ben-all': 'sub:sub-detail', 'sub-ben-ag': 'sub:sub-detail',
  business: 'biz:home', 'biz-loading': 'biz:home', 'bmr': 'biz:home', 'swot': 'biz:home', 'analytics': 'biz:home', 'gst': 'biz:home', 'gst-gstin': 'biz:home', 'gst-gfy': 'biz:home', 'gst-metrics': 'biz:home', 'gst-series': 'biz:home', 'gst-buyers': 'biz:home', 'gst-suppliers': 'biz:home', 'gst-trade': 'biz:home', 'gst-itc': 'biz:home', 'gst-bytype': 'biz:home', 'gst-uncl': 'biz:home', 'gst-rev': 'biz:home', 'gst-comp': 'biz:home', 'gst-howscore': 'biz:home', 'gst-filing': 'biz:home', 'gst-diffs': 'biz:home', 'gst-pay': 'biz:home', bank: 'biz:home', 'bank-acct': 'biz:home', 'bank-per': 'biz:home', 'bank-cash': 'biz:home', 'bank-stale': 'biz:home', 'bank-update': 'biz:home', 'bank-loading': 'biz:home', itr: 'biz:itr', 'itr-statements': 'biz:itr', 'itr-ratios': 'biz:itr', 'itr-ratio': 'biz:itr', 'itr-year': 'biz:itr', 'itr-first': 'biz:itr', 'itr-offline': 'biz:itr',
  'sub-est-sheet': 'sub:est', 'sub-est-details': 'sub:est', 'sub-est-ag': 'sub:est', 'sub-estimate': 'sub:sub-estimate', 'sub-estimate-ag': 'sub:sub-estimate',
};
const currentStep = () => document.querySelector('.pres [aria-current="step"]')?.dataset.jump || location.hash.slice(1) || 'home';
function readScreen(app) {
  const step = currentStep();
  KS.cur = STEP[step] || null; KS.id = 'citi'; SUBX = {}; CMP = ['citi', 'sidbi'];
  const scr = app.querySelector('.screen'); const text = (scr?.innerText || '').replace(/\s+/g, ' ');
  // the lender on a loan step's header (Track -> SIDBI -> KFS is SIDBI's)
  const lender = app.querySelector('.hdr__lender b')?.textContent.trim(); const lid = Object.keys(LND).find((id) => LND[id].name === lender); if (lid) KS.id = lid;
  if (KS.cur === 'ln:compare') { // the two lenders on the Compare screen, in order
    const on = Object.keys(LND).map((id) => [id, text.indexOf(LND[id].name)]).filter((x) => x[1] >= 0).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    if (on.length >= 2) CMP = on.slice(0, 2);
  }
  if (KS.cur?.startsWith('sub:')) {
    const name = app.querySelector('.sdet__name, .hdr__title, .dsk-dtitle')?.textContent.trim();
    if (name && !/subsidies|estimate/i.test(name)) SUBX.scheme = name; // a page title, not a scheme (Aatmanirbhar Gujarat Scheme, ZED Certification Scheme are schemes)
    const up = text.match(/up to (₹[\d.,]+ (?:Lakh|Crore))/i); if (up) SUBX.upto = up[1];
    // Your estimate counts up from ₹0: read where it lands, not what's showing
    const fig = app.querySelector('[data-est-steps]'); const ctx = app.querySelector('.est__ctx')?.textContent.match(/From (\d+) benefits? of (.+)/i);
    if (fig) { const end = +fig.dataset.estSteps.split(',').pop(); if (end) SUBX.total = end >= 1e7 ? `₹${+(end / 1e7).toFixed(2)} Crore` : lakh(end); }
    if (ctx) { SUBX.n = ctx[1]; SUBX.scheme = ctx[2].trim(); }
  }
}

/* ---------- the sheet ---------- */
let host; let app; let thread; let fups; let q; let comp; let sheet;
let run = null; let spacer = null; let MCTX = null; let attURL = null; let menuOn = false;
const HIST = [];
const SAMPLE = [['Today', [['loan', 'Which loans can I get?', '3 loans matched'], ['cmr', 'What does my BMR mean?', 'You’re at BMR 1, Excellent']]],
  ['Yesterday', [['sub', 'Which subsidies can I get?', '8 schemes matched'], ['docs', 'What documents do I need?', 'For the machine subsidy']]],
  ['Last week', [['improve', 'How can I improve my BMR?', '3 tips to stay at BMR 1'], ['photo', 'Bank statement photo', 'You shared a photo']]]];
const asked = (l) => [...thread.querySelectorAll('.mi-turn > .mi-u')].some((u) => u.textContent.trim() === l);
const $ = (s) => host.querySelector(s);
const el = (tag, cls, html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; e.innerHTML = html; return e; };
const iconBtn = (name, label, attrs = '') => `<button type="button" class="iconbtn iconbtn--ghost iconbtn--md" aria-label="${label}" title="${label}" ${attrs}>${ic(name, 20)}</button>`;

function build(appEl) {
  app = appEl;
  host = el('div', DESK ? 'mi mi--desk' : 'mi');
  host.innerHTML = `<div class="mi-scrim" data-mi="close"></div>
  <section class="mi-sheet is-start" tabindex="-1" role="dialog" aria-modal="${!DESK}" aria-label="AI Mitra">
    <div class="mi-status" aria-hidden="true"></div>
    <div class="mi-grab" aria-hidden="true"></div>
    <header class="mi-hd"><span class="mi-hd__mark">${mark(24)}</span><b>AI Mitra</b>${iconBtn('history', 'Chat history', 'data-mi="hist"')}${iconBtn('close', 'Close', 'data-mi="close"')}</header>
    <div class="mi-thread"></div>
    <div class="mi-glow" aria-hidden="true"></div>
    <div class="mi-comp">
      <div class="mi-att"><img alt="Photo to send"><button type="button" aria-label="Remove photo" data-mi="att-x">${ic('close', 12)}</button></div>
      <div class="mi-fups"></div>
      <div class="mi-bar">
        <div class="mi-field"><button type="button" class="mi-tool" data-mi="plus" aria-label="Add a photo">${ic('add', 22)}</button><input class="mi-q" placeholder="Ask anything…" autocomplete="off" enterkeyhint="send" aria-label="Ask AI Mitra"><button type="button" class="mi-stop" data-mi="stop" aria-label="Stop"><i></i></button></div>
        <button type="button" class="mi-go" data-mi="send" aria-label="Send">${ic('arrow-up', 22)}</button>
      </div>
    </div>
    <div class="mi-dim" data-mi="menu-x"></div>
    <div class="mi-menu" role="menu">
      <button type="button" role="menuitem" data-mi="cam"><span class="mi-ci">${ic('camera', 20)}</span><span><b>Click a photo</b><small>Use your camera</small></span></button>
      <button type="button" role="menuitem" data-mi="gal"><span class="mi-ci">${ic('gallery', 20)}</span><span><b>Upload from gallery</b><small>Pick an image from your phone</small></span></button>
    </div>
    <input type="file" class="mi-fcam" accept="image/*" capture="environment" hidden><input type="file" class="mi-fgal" accept="image/*" hidden>
    <section class="mi-hist" aria-label="Chat history">
      <header class="mi-hd">${iconBtn('alt-arrow-left', 'Back', 'data-mi="hist-back"')}<b>Chat history</b></header>
      <div class="mi-hlist"></div>
      <div class="mi-hnew">${primary('Start a new chat', 'data-mi="hist-new"').replace(ic('alt-arrow-right', 16), '')}</div>
    </section>
    <div class="mi-toast" role="status"></div>
  </section>`;
  sheet = $('.mi-sheet'); thread = $('.mi-thread'); fups = $('.mi-fups'); q = $('.mi-q'); comp = $('.mi-comp');
  // the hubs re-render #app; keep the sheet in it while it's open (closed, it leaves, so hub code never finds its parts)
  let lastTop = 0; thread.addEventListener('scroll', () => { lastTop = thread.scrollTop; }, { passive: true });
  new MutationObserver(() => {
    if (host.isConnected || !host.classList.contains('is-open')) return;
    if (currentStep() !== host.step) { host.classList.remove('is-open'); app.classList.remove('mi-on'); close(); return; } // you moved on (panel, PageDown): it closes
    const typing = q.dataset.f === '1';
    host.classList.add('is-still'); app.append(host); thread.scrollTop = lastTop; if (typing) q.focus({ preventScroll: true });
    requestAnimationFrame(() => requestAnimationFrame(() => host.classList.remove('is-still')));
  }).observe(app, { childList: true });
  q.addEventListener('focus', () => { q.dataset.f = '1'; }); q.addEventListener('blur', () => { if (host.isConnected) q.dataset.f = ''; });
  // the hub never sees the sheet's clicks and keys
  ['click', 'keydown', 'input', 'pointerdown'].forEach((t) => host.addEventListener(t, (e) => e.stopPropagation()));
  host.addEventListener('click', onClick);
  q.addEventListener('input', () => { setGo(); grow(); });
  q.addEventListener('focus', grow);
  $('.mi-field').addEventListener('pointerdown', (e) => { if (!e.target.closest('button, input')) { e.preventDefault(); q.focus(); } });
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
  host.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); if (menuOn) menu(false); else if ($('.mi-hist').classList.contains('is-on')) $('.mi-hist').classList.remove('is-on'); else close(); } });
  ['.mi-fcam', '.mi-fgal'].forEach((s) => $(s).addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    attURL = URL.createObjectURL(f); $('.mi-att img').src = attURL; $('.mi-att').classList.add('is-on'); setGo(); q.focus();
  }));
  if (!DESK) drag(); // the panel on desktop doesn't drag
  new ResizeObserver(() => { if (run?.turn?.isConnected) { fitSpacer(run.turn); thread.scrollTo({ top: scrollPos(run.turn) }); } }).observe(thread);
}

function onClick(e) {
  const t = e.target;
  const b = t.closest('[data-mi]');
  if (b) {
    const a = b.dataset.mi;
    if (a === 'close') return close();
    if (a === 'stop') return stop();
    if (a === 'send') return send();
    if (a === 'plus') return menu(!menuOn);
    if (a === 'menu-x') return menu(false);
    if (a === 'cam' || a === 'gal') { menu(false); $(a === 'cam' ? '.mi-fcam' : '.mi-fgal').click(); return; }
    if (a === 'att-x') return clearAtt();
    if (a === 'hist') { menu(false); renderHist(); $('.mi-hist').classList.add('is-on'); return; }
    if (a === 'hist-back') return $('.mi-hist').classList.remove('is-on');
    if (a === 'hist-new') { $('.mi-hist').classList.remove('is-on'); if (run?.busy) stop(true); startView(); setGo(); return; }
  }
  const st = t.closest('.mi-st'); if (st) { const i = +st.dataset.i; if (st.dataset.k) ask(st.dataset.k, st.dataset.l); else askM(i); return; }
  const fu = t.closest('.mi-fu'); if (fu) return chip(fu.textContent);
  const hr = t.closest('.mi-hrow'); if (hr) { const r = histGroups()[+hr.dataset.g][1][+hr.dataset.i]; $('.mi-hist').classList.remove('is-on'); if (r.m) F._m = r.m; startView(); ask(r.key, r.text, r.img, true); return; }
  const fb = t.closest('.mi-afb [data-fb]'); if (fb) return feedback(fb);
  // cards lead into the live flows
  const lcd = t.closest('.mi-lcd'); if (lcd && !dragged(e)) return toFlow('offers', `[data-act="apply-one"][data-id="${lcd.dataset.l}"]`);
  const scd = t.closest('.mi-scd'); if (scd && !dragged(e)) return scd.dataset.s === 'textile' ? toFlow('sub-detail') : toFlow('home', `[data-act="sub-scheme"][data-id="${scd.dataset.s}"]`);
  const go = t.closest('[data-mi-go]'); if (go) return go.dataset.miGo === 'signup' ? join() : toFlow(go.dataset.miGo === 'estimate' ? 'sub-est-sheet' : 'compare');
}
let downX = 0; addEventListener('pointerdown', (e) => { downX = e.clientX; }, true);
const dragged = (e) => Math.abs(e.clientX - downX) > 8;

// A visitor's Get early access: Onboarding, in this view (as the landing page's own Get early access)
function join() { close(); location.href = new URL(`screens/onboarding/${DESK ? '?view=desktop' : ''}`, KIT).href; }

// Into a Finance Hub flow: here, by its route; from another hub, by opening Finance Hub there.
function toFlow(route, thenClick) {
  close();
  if (!location.pathname.includes('/screens/loan-application/')) { try { if (thenClick) sessionStorage.setItem('opl-mitra-then', thenClick); } catch (_) { /* private mode */ } location.href = `${FH}${DESK ? '?view=desktop' : ''}#${route}`; return; }
  if (location.hash.slice(1) === route) window.dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = route;
  if (thenClick) setTimeout(() => app.querySelector(thenClick)?.click(), 450);
}

function toast(m) { const t = $('.mi-toast'); t.textContent = m; t.classList.add('is-on'); clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove('is-on'), 1900); }
function feedback(b) {
  const row = b.parentElement; const k = b.dataset.fb;
  if (k === 'copy') {
    const a = row.parentElement.querySelector('.mi-atxt'); navigator.clipboard?.writeText(a ? a.innerText.trim() : '').catch(() => {});
    b.innerHTML = ic('check-circle', 18); b.classList.add('is-on'); toast('Copied'); setTimeout(() => { b.innerHTML = ic('copy', 18); b.classList.remove('is-on'); }, 1600); return;
  }
  const on = b.getAttribute('aria-pressed') !== 'true';
  row.querySelectorAll('[data-fb=up],[data-fb=down]').forEach((x) => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', String(on));
  if (on) toast(k === 'up' ? 'Thanks for the feedback' : 'Thanks, this helps AI Mitra improve');
}
const fbRow = () => `<div class="mi-afb"><button type="button" data-fb="up" aria-label="Helpful" aria-pressed="false">${ic('like', 18)}</button><button type="button" data-fb="down" aria-label="Not helpful" aria-pressed="false">${ic('dislike', 18)}</button><button type="button" data-fb="copy" aria-label="Copy answer">${ic('copy', 18)}</button></div>`;

function startView() {
  sheet.classList.add('is-start'); thread.innerHTML = ''; fups.innerHTML = ''; spacer = null;
  const hello = `<div class="mi-hello"><span class="mi-orb">${mark(34)}</span><h2>${GUEST ? 'Hi there' : 'Hi Ratan Fabrics'}</h2><p>${GUEST ? 'Ask about MSME47, loans or government subsidies.' : MCTX ? `Ask about ${MCTX.sub}, or anything else.` : 'What would you like to know today?'}</p></div>`;
  const row = (i, label, ico, k = '') => `<button type="button" class="mi-st" data-i="${i}" ${k ? `data-k="${k}" data-l="${esc(label)}"` : ''}><span class="mi-ci">${ic(ico, 20)}</span><span class="mi-st__t">${label}</span>${ic('alt-arrow-right', 18)}</button>`;
  const rows = MCTX
    ? MCTX.qs.slice(0, 3).map(([l], i) => row(i, l, KS.cur === 'cmr' ? 'round-graph' : KS.cur?.startsWith('sub:') ? 'hand-stars' : KS.cur?.startsWith('biz:') ? 'chart-2' : 'banknote')).join('')
    : (GUEST ? [['cmr', 'What is a BMR?', 'round-graph'], ['loan', 'Which loans could my business get?', 'banknote'], ['sub', 'Which subsidies could I get?', 'hand-stars']]
      : [['cmr', 'What does my BMR mean?', 'round-graph'], ['loan', 'Which loans can I get?', 'banknote'], ['sub', 'Which subsidies can I get?', 'hand-stars']]).map(([k, l, i2], i) => row(i, l, i2, k)).join('');
  thread.innerHTML = `<div class="mi-startv">${hello}<div class="mi-starters">${rows}</div></div>`;
}
function setGo() {
  const typed = q.value.trim().length > 0 || !!attURL;
  $('.mi-go').hidden = !typed;
  const t = $('.mi-tool'); t.classList.toggle('is-x', menuOn); t.setAttribute('aria-label', menuOn ? 'Close' : 'Add a photo');
}
function setFups(list) {
  fups.innerHTML = '';
  const done = new Set([...thread.querySelectorAll('.mi-turn')].map((t) => t.dataset.k));
  list.filter((l) => { const k = CHIP[l] || route(l); return k === 'other' || k === '_m' || !done.has(k); })
    .forEach((l, i) => { const b = el('button', 'chip mi-fu', esc(l)); b.type = 'button'; b.style.animationDelay = `${i * 60}ms`; fups.append(b); });
}
function chip(l) {
  if (MCTX) { const j = MCTX.qs.findIndex((x) => x[0] === l); if (j >= 0) return askM(j); }
  if (l.startsWith('Try again')) return ask(run?.key || 'loan', run?.text);
  ask(CHIP[l] || route(l), l);
}

const settled = (t) => run && !run.busy && run.turn === t;
const endPos = (t) => Math.max(0, Math.min(t.offsetTop - 8, t.offsetTop + t.offsetHeight + 12 - thread.clientHeight));
function fitSpacer(turn) { // room for the newest question to scroll up, as chat apps do
  if (!spacer) { spacer = el('div', 'mi-spacer'); }
  thread.append(spacer);
  if (!settled(turn)) { spacer.style.height = `${Math.max(0, thread.clientHeight - turn.offsetHeight - 24)}px`; return; }
  const v = Math.max(12, endPos(turn) + thread.clientHeight - turn.offsetTop - turn.offsetHeight);
  if (v >= spacer.offsetHeight) spacer.style.height = `${v}px`;
  else setTimeout(() => { if (settled(turn)) spacer.style.height = `${Math.max(12, endPos(turn) + thread.clientHeight - turn.offsetTop - turn.offsetHeight)}px`; }, 500);
}
// A follow-up sits mid-screen with the end of the last answer still in view; the answer then scrolls only as far as it needs
function scrollPos(t) {
  if (settled(t)) return endPos(t);
  if (!t.previousElementSibling?.classList.contains('mi-turn')) return t.offsetTop - 8;
  return Math.max(0, t.offsetTop - Math.round(thread.clientHeight * 0.42));
}
const toTop = (t) => thread.scrollTo({ top: scrollPos(t), behavior: reduced() ? 'auto' : 'smooth' });
function markIn() { // the mark spins into the header, then the name slides in beside it
  if (reduced()) return; const m = $('.mi-hd__mark'); const t = m.nextElementSibling;
  m.animate([{ opacity: 0, transform: 'scale(.3) rotate(-200deg)' }, { opacity: 1, transform: 'scale(1.18) rotate(12deg)', offset: 0.65 }, { opacity: 1, transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
  t.animate([{ opacity: 0, transform: 'translateX(-12px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 220, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
}

function ask(key, text, imgURL, instant) {
  if (run?.busy) stop(true); menu(false);
  let fk = key; if (/^cmp2:/.test(key)) { CMP = key.slice(5).split(','); fk = 'cmp2'; }
  const f = GUEST ? GF[guestKey(fk)] : (fk === '_m' && !F._m ? null : F[fk]) || F.other; text = text || key;
  if (sheet.classList.contains('is-start')) {
    sheet.classList.remove('is-start'); if (!instant) markIn(); thread.innerHTML = ''; spacer = null;
    if (!instant) HIST.unshift({ key, text, sub: f.done || 'Just now', img: imgURL, m: key === '_m' ? F._m : null });
  }
  q.value = ''; setGo(); fups.innerHTML = '';
  const turn = el('div', 'mi-turn'); turn.dataset.k = key;
  if (imgURL) { const im = el('img', 'mi-uimg'); im.src = imgURL; im.alt = 'Your photo'; turn.append(im); }
  sheet.classList.add('is-full'); // any question takes the sheet full screen, the same on every screen
  if (MCTX) { // tag the topic once; again only when the question comes from another screen
    const last = [...thread.querySelectorAll('.mi-uctx')].pop();
    if (!last || last.dataset.t !== MCTX.t) { const u = el('div', 'mi-uctx', `${MCTX.img ? `<span class="mi-lg"><img src="${MCTX.img}" alt=""></span>` : `<span class="mi-lg">${ic(MCTX.icon, 14)}</span>`}<span>${esc(MCTX.t)}</span>`); u.dataset.t = MCTX.t; turn.append(u); }
  }
  if (f.quote) turn.append(el('div', 'mi-u mi-u--ins', `<span>${esc(f.quote)}</span>${esc(text)}`)); else turn.append(el('div', 'mi-u', esc(text)));
  const resp = el('div', 'mi-resp'); turn.append(resp);
  const think = el('div', 'mi-think', `${mark(24, 'thinking')}<span class="mi-stp">${f.think || 'Thinking…'}</span>`); resp.append(think);
  thread.insertBefore(turn, spacer || null); fitSpacer(turn);
  requestAnimationFrame(() => toTop(turn));
  comp.classList.add('is-busy');
  const timers = [];
  timers.push(setTimeout(() => { const m = think.querySelector('.mi-mark'); if (m) m.dataset.mood = 'pop'; }, 1450));
  timers.push(setTimeout(finish, 1800));
  run = { key, text, busy: true, timers, resp, turn, think };
  if (instant) { timers.forEach(clearTimeout); finish(); return; }
  function finish() { run.busy = false; comp.classList.remove('is-busy'); if (instant) render(); else run.timers.push(setTimeout(render, 240)); } // the thinking gradient fades before the answer
  function render() {
    if (!run || run.turn !== turn || !turn.isConnected) return;
    think.remove();
    resp.append(el('div', 'mi-atxt', typeof f.txt === 'function' ? f.txt() : f.txt));
    if (f.body) resp.insertAdjacentHTML('beforeend', f.body());
    resp.insertAdjacentHTML('beforeend', fbRow());
    setFups((typeof f.fu === 'function' ? f.fu() : f.fu) || []); fitSpacer(turn); toTop(turn);
    resp.querySelectorAll('img').forEach((im) => im.complete || im.addEventListener('load', () => { fitSpacer(turn); toTop(turn); }, { once: true }));
  }
}
function stop(silent) {
  if (!run) return; run.timers.forEach(clearTimeout); if (!run.busy) return; run.busy = false; comp.classList.remove('is-busy'); run.think.remove();
  if (!silent) { run.resp.append(el('div', 'mi-stopped', 'You stopped this answer.')); setFups(['Try again']); }
  fitSpacer(run.turn); toTop(run.turn);
}
function askM(i, typed) {
  const qs = MCTX.qs; const [l, a] = qs[i] || ['', 'I can help with loans, your BMR and government subsidies. Try one of these, or tap the headphones icon at the top to talk to an expert.'];
  const bd = qs[i] && qs[i][2];
  F._m = { done: MCTX.done, txt: a, body: bd ? () => bd : null, fu: qs.filter((_, j) => j !== i).map((x) => x[0]).filter((x) => !asked(x)) };
  ask('_m', typed || l);
}
// An insight on the page, clicked (js/insight.js): it is quoted as the question, and the answer shows the figures behind it
const insTable = ({ cols, rows, foot }) => `<div class="mi-card mi-it"><table><thead><tr>${cols.map((c) => `<th scope="col">${c || '<span class="sr-only">Detail</span>'}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>${foot ? `<tfoot><tr><th scope="row">${foot[0]}</th>${foot.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`;
function askIns(x) {
  const old = x.like ? F[CHIP[x.like]] || {} : {}; const y = { ...old, ...x };
  if (MCTX) MCTX = { ...MCTX, img: null, icon: x.icon, t: x.title };
  F._m = { quote: x.quote, think: y.think, done: y.done, txt: y.txt, fu: y.fu, body: y.table || y.next ? () => `${y.table ? insTable(y.table) : ''}${y.next ? `<div class="mi-atxt">${y.next}</div>` : ''}` : null };
  ask('_m', 'Explain this insight');
}
const STOP = ['what', 'when', 'where', 'which', 'will', 'would', 'does', 'this', 'that', 'with', 'have', 'about', 'your', 'mine', 'there', 'they', 'then', 'than', 'from', 'into', 'should', 'could', 'tell', 'explain', 'mean', 'means', 'the', 'and', 'can', 'for', 'you', 'how', 'why', 'are', 'was', 'get', 'any', 'all', 'its', 'our', 'not', 'but', 'has', 'did', 'who', 'may', 'now', 'she', 'her', 'his', 'him', 'yes'];
function matchQ(qs, t) { // a word in the row's question counts 2, one only in its answer counts 1; under 2 it isn't about this screen
  const w = t.toLowerCase().split(/\W+/).filter((x) => x.length >= 3 && !STOP.includes(x)); let best = -1; let sc = 0;
  qs.forEach(([qq, a], i) => { const Q = qq.toLowerCase(); const A = String(a).toLowerCase(); const n = w.reduce((m, x) => m + (Q.includes(x) ? 2 : A.includes(x) ? 1 : 0), 0); if (n > sc) { sc = n; best = i; } });
  return sc >= 2 ? best : -1;
}
function sayTyped(t) { if (GUEST) return ask(CHIP[t] && guestKey(CHIP[t]) !== 'other' ? CHIP[t] : route(t), t); if (/^asked\d/.test(CHIP[t] || '')) return ask(CHIP[t], t); if (MCTX) { const j = matchQ(MCTX.qs, t); if (j >= 0) return askM(j, t); } if (/^bizq/.test(CHIP[t] || '')) return ask(CHIP[t], t); const k = route(t); if (k !== 'other' || !MCTX) return ask(k, t); return askM(-1, t); }
function send() {
  const t = q.value.trim(); if (run?.busy) return;
  if (attURL) { const u = attURL; attURL = null; $('.mi-att').classList.remove('is-on'); ask('photo', t || 'What does this photo show?', u); } else if (t) sayTyped(t);
}
function grow() { sheet.classList.add('is-full'); }
function menu(on) { menuOn = on; if (on) $('.mi-menu').style.bottom = `${comp.offsetHeight - 4}px`; $('.mi-menu').classList.toggle('is-on', on); $('.mi-dim').classList.toggle('is-on', on); setGo(); }
function clearAtt() { attURL = null; $('.mi-att').classList.remove('is-on'); setGo(); }
function histGroups() {
  if (GUEST) return HIST.length ? [['Today', HIST]] : []; // a visitor sees only what they asked, not Ratan Fabrics' chats
  const groups = SAMPLE.map(([g, r]) => [g, r.map(([key, text, sub]) => ({ key, text, sub }))]);
  if (HIST.length) { const seen = new Set(HIST.map((x) => x.text)); groups.forEach((g) => { g[1] = g[1].filter((r) => !seen.has(r.text)); }); groups[0][1] = HIST.concat(groups[0][1]); }
  return groups;
}
function renderHist() {
  $('.mi-hlist').innerHTML = histGroups().map(([g, rows], gi) => `<h3>${g}</h3>${rows.map((r, i) => `<button type="button" class="mi-hrow" data-g="${gi}" data-i="${i}"><span><b>${esc(r.text)}</b><small>${esc(r.sub)}</small></span>${ic('alt-arrow-right', 18)}</button>`).join('')}`).join('');
}
function drag() { // up opens it full; down goes back to half, or closes
  let y0 = null; let h0 = 0;
  const down = (e) => { y0 = e.clientY; h0 = sheet.offsetHeight; sheet.classList.add('is-drag'); e.target.setPointerCapture?.(e.pointerId); };
  const move = (e) => { if (y0 == null) return; const z = parseFloat(getComputedStyle(app).zoom) || 1; const d = (e.clientY - y0) / z; if (d < 0) sheet.style.height = `${Math.min(app.offsetHeight, h0 - d)}px`; else sheet.style.transform = `translateY(${d}px)`; };
  const up = (e) => {
    if (y0 == null) return; const z = parseFloat(getComputedStyle(app).zoom) || 1; const d = (e.clientY - y0) / z; y0 = null; sheet.classList.remove('is-drag'); sheet.style.height = ''; sheet.style.transform = '';
    if (d < -50) sheet.classList.add('is-full'); else if (d > 70) { if (sheet.classList.contains('is-full') && sheet.classList.contains('is-start')) sheet.classList.remove('is-full'); else close(); }
  };
  [$('.mi-grab'), $('.mi-hd')].forEach((x) => x.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) down(e); }));
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}

/* ---------- open / close ---------- */
let GUEST = false; // opened from the landing page: a visitor, not Ratan Fabrics
export async function open(appEl, { ask: question, insight, guest = false } = {}) {
  GUEST = guest;
  await cssReady;
  if (!host) build(appEl);
  clearTimeout(host.leave); if (!host.isConnected) { app.append(host); void host.offsetWidth; }
  if (run) { run.timers.forEach(clearTimeout); if (run.busy) stop(true); } run = null;
  readScreen(app); host.step = currentStep(); if (GUEST) KS.cur = null; // a visitor: no product screen to ask about (the landing's Loans section is not the Loans screen)
  const qs = KS.cur ? contextQs() : null;
  MCTX = qs ? { ...mctx(), qs } : null;
  $('.mi-status').innerHTML = app.querySelector('.status')?.outerHTML || '';
  menu(false); clearAtt(); $('.mi-hist').classList.remove('is-on');
  startView(); setGo();
  sheet.classList.remove('is-full');
  host.classList.add('is-open'); app.classList.add('mi-on');
  clearTimeout(host.askT); if (question) host.askT = setTimeout(() => sayTyped(question), 450); // the kit's own "Ask AI Mitra: …" rows: open and answer that question
  if (insight) host.askT = setTimeout(() => askIns(insight), 450);
  setTimeout(() => sheet.focus?.({ preventScroll: true }), 50);
}
export function close() {
  if (!host) return;
  clearTimeout(host.askT); if (run) { run.timers.forEach(clearTimeout); if (run.busy) stop(true); } run = null; menu(false); clearAtt(); $('.mi-hist').classList.remove('is-on');
  host.classList.remove('is-open'); app.classList.remove('mi-on'); MCTX = null;
  sheet.classList.remove('is-full');
  host.leave = setTimeout(() => host.remove(), 500);
}
export const isOpen = () => !!host?.classList.contains('is-open');
