// Dashboard · desktop, "Mercury hierarchy" sample (22 Dec). ?view=desktop&layout=mercury; ?layout=current goes back.
// A second reading order for the same page: same state, data, shell and data-acts as desktop.js, on OPL's tokens. What is
// taken from Mercury's Home (Mobbin a0539f69, 77963885) is its order of importance, not its look:
//   1  one page title, then one row of actions with a single filled button
//   2  one large figure on the page (revenue). Every other figure is 20 or below
//   3  two equal columns; every card has the same anatomy: title, figures, hairline, one footer line with one link
//   4  lists are bare rows (name left, answer right), never cards in a row
//   5  what you own and owe comes before what you could get, and other businesses come last
// Type steps: 30 title and lead figure · 20 section titles and figures · 16 card titles · 14 everything read · 12 axis, table heads
let ctx; let h;
const ic = (n, s = 16) => ctx.icon(n, s);

/* ---------------- Data: the other hubs' own figures, so the page agrees with what each link opens ---------------- */
// screens/business/app.js: GST.sales (sums to ₹4.2 Crore), BANK. Left over is received minus paid, as its Bank page says it
const SALES = { m: ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'], v: [32.1, 33.4, 30.2, 27.6, 34.0, 35.2, 36.8, 35.1, 37.4, 38.9, 40.7, 38.6] };
const BANK = { m: ['June', 'July', 'August', 'September', 'October', 'November'], inn: [36.2, 38.4, 37.1, 39.8, 43.5, 42.0], out: [34.9, 37.0, 36.3, 37.9, 41.6, 39.0] };
const lakh = (v) => `₹${+v.toFixed(1)} Lakh`;
// What the rank is built from (app.js RECORDS), each answer short enough to sit at the end of its row
const RANK = [['GST returns', '3 of 28 filed late', true], ['Bank statements', 'Money left over every month'], ['Income tax returns', 'Filed on time'], ['Credit bureau report', 'Every EMI paid on time']];

let month = BANK.m.length - 1;
let point = SALES.v.length - 1;

/* ---------------- 1 · Title and actions ---------------- */
const head = () => `<div class="dsk-head dbm-head">
    <div class="dbm-head__t"><h1 class="dsk-head__title">Welcome, ${ctx.BIZ}</h1><p class="dbm-quiet">Saturday, 12 December</p></div>
    <div class="dbm-acts">${ctx.btn('Apply for a loan', 'to-finance', { size: 'sm', iconLeft: 'banknote-2', attrs: { 'data-id': 'offers' } })}${ctx.btn('Find subsidies', 'to-finance', { size: 'sm', variant: 'secondary', iconLeft: 'hand-stars', attrs: { 'data-id': 'subsidies' } })}${ctx.btn('Find buyers and suppliers', 'to-discovery', { size: 'sm', variant: 'secondary', iconLeft: 'shop-2' })}</div>
  </div>`;

/* ---------------- 2 · Revenue: the page's one large figure. The sky is the fill under the line ---------------- */
const W = 560; let BASE = 144; const TOP = 28; // BASE is taller on the 1024 canvas (mount), where the rank card beside it grows
const X = (i) => 28 + (i * (W - 56)) / (SALES.v.length - 1);
const Y = (v) => TOP + (1 - v / Math.max(...SALES.v)) * (BASE - TOP); // from ₹0, so the fill's height is honest
function line() { // monotone cubic: passes through every month and never bulges past it
  const p = SALES.v.map((v, i) => [X(i), Y(v)]); const n = p.length; const dx = X(1) - X(0);
  const m = p.slice(1).map((q, i) => (q[1] - p[i][1]) / dx);
  const t = p.map((_, i) => (i === 0 ? m[0] : i === n - 1 ? m[n - 2] : m[i - 1] * m[i] <= 0 ? 0 : (2 * m[i - 1] * m[i]) / (m[i - 1] + m[i])));
  let d = `M0,${p[0][1].toFixed(1)} L${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) d += ` C${(p[i][0] + dx / 3).toFixed(1)},${(p[i][1] + (t[i] * dx) / 3).toFixed(1)} ${(p[i + 1][0] - dx / 3).toFixed(1)},${(p[i + 1][1] - (t[i + 1] * dx) / 3).toFixed(1)} ${p[i + 1][0].toFixed(1)},${p[i + 1][1].toFixed(1)}`;
  return `${d} L${W},${p[n - 1][1].toFixed(1)}`;
}
const year = (i) => (i === 0 ? 2025 : 2026);
const chart = () => { const d = line(); return `<div class="dbm-chart" data-dbm-chart tabindex="0" role="slider" aria-label="Revenue by month" aria-valuemin="1" aria-valuemax="12" aria-valuenow="${point + 1}" aria-valuetext="${SALES.m[point]} ${year(point)}, ${lakh(SALES.v[point])}">
    <svg viewBox="0 0 ${W} ${BASE}" aria-hidden="true">
      <defs><linearGradient id="dbm-sky" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="dbm-sky0"/><stop offset="1" class="dbm-sky1"/></linearGradient><clipPath id="dbm-clip"><path d="${d} L${W},${BASE} L0,${BASE} Z"/></clipPath></defs>
      <g clip-path="url(#dbm-clip)"><rect width="${W}" height="${BASE}" fill="url(#dbm-sky)"/><image class="dbm-cloud" href="../../assets/img/cloud.webp" x="300" y="${BASE - 98}" width="248" height="107"/><image class="dbm-cloud dbm-cloud--b" href="../../assets/img/cloud.webp" x="-30" y="${BASE - 82}" width="220" height="95"/></g>
      <path class="dbm-line" d="${d}"/>
      <line class="dbm-rule" data-r x1="${X(point)}" x2="${X(point)}" y1="${Y(SALES.v[point])}" y2="${BASE}"/><circle class="dbm-dot" data-d cx="${X(point)}" cy="${Y(SALES.v[point])}" r="5"/>
    </svg><div class="dbm-ticks" aria-hidden="true">${SALES.m.map((m, i) => `<span class="dbm-tick ${i === point ? 'is-on' : ''}" style="left:${((X(i) / W) * 100).toFixed(2)}%">${m}</span>`).join('')}</div></div>`; };
const read = () => `<b>${lakh(SALES.v[point])}</b> in ${SALES.m[point]} ${year(point)}`;
const revenue = () => `<section class="dsk-card dbm-card dbm-rev" aria-labelledby="dbm-rev-t">
    <header class="dbm-card__head"><h2 class="dbm-card__t" id="dbm-rev-t">Revenue, last 12 months</h2><p class="dbm-quiet">GST returns, 10 Dec 2026</p></header>
    <p class="dbm-lead">₹4.2 Crore</p>
    <div class="dbm-rev__sub"><p class="dbm-up">${ic('alt-arrow-up', 14)}12% more than last year</p><p class="dbm-read" data-dbm-read>${read()}</p></div>
    ${chart()}
  </section>`;

/* ---------------- Bharat MSME Rank: the badge, then what it is built from (Mercury's Accounts list) ---------------- */
const rank = () => `<section class="dsk-card dbm-card dbm-rank" aria-labelledby="dbm-rank-t">
    <header class="dbm-card__head"><h2 class="dbm-card__t" id="dbm-rank-t">${ctx.ui.bmrLogo()}</h2><p class="dbm-quiet">Updated every month</p></header>
    <div class="dbm-rank__m"><div class="dbm-rank__b"><button type="button" class="dp-bmrsec__b" data-act="breakdown" aria-label="Your BMR is 1, excellent. Score breakdown">${ctx.bmrBadge()}</button></div>
    <ul class="dbm-rows">${RANK.map(([l, v, look]) => `<li><button type="button" class="dbm-row" data-act="breakdown"><span class="dbm-row__l">${l}</span><span class="dbm-row__v ${look ? 'is-look' : ''}">${v}</span></button></li>`).join('')}</ul></div>
    ${h.mitraRow('How can I improve my BMR?')}
  </section>`;

/* ---------------- 3 · To-dos: bare rows, nearest first ---------------- */
const todo = (t) => { const sent = ctx.S.sent.has(t.id); return `<li class="dbm-todo ${t.urgent && !sent ? 'is-urgent' : ''} ${sent ? 'is-sent' : ''}">
    <span class="db-todo__date"><b>${t.day}</b><small>${t.mon}</small></span>
    <span class="dbm-two"><b>${t.title}</b><small>${t.sub}</small></span>
    <span class="dbm-todo__due">${t.due}</span>
    <span class="dbm-end">${sent ? `<span class="dbm-ok">${ic('check-circle', 16)}Sent to your CA</span>` : ctx.btn('Send to CA', 'send-ca', { size: 'sm', variant: 'secondary', attrs: { 'data-id': t.id, 'aria-label': `Send ${t.title} to your CA` } })}</span>
  </li>`; };
const todos = () => { const left = ctx.TODOS.filter((t) => !ctx.S.sent.has(t.id)).length; return `<section class="dsk-sec dbd-todos" aria-labelledby="dbm-todos-t">
    <div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dbm-todos-t">To-dos${left ? `<span class="dsk-count dsk-sec__count">${left}</span>` : ''}</h2><p class="dbd-by"><img src="../../assets/img/ai-mitra.svg" width="16" height="16" alt="">By AI Mitra</p></div>
    <ul class="dbm-list">${ctx.TODOS.map(todo).join('')}</ul>
  </section>`; };

/* ---------------- 4 · Your money: bank and loans in one card anatomy (Mercury's Bill Pay and Invoicing) ---------------- */
const link = (label, attrs) => ctx.ui.button({ label, variant: 'link', iconRight: 'alt-arrow-right', className: 'dsk-viewall', attrs });
const figs = (xs) => `<dl class="dbm-figs">${xs.map(([l, v]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const foot = (l, v, a) => `<footer class="dbm-foot"><div><p>${l}</p><b>${v}</b></div>${a}</footer>`;
const step = (dir, off) => ctx.ui.iconButton({ name: `alt-arrow-${dir}`, size: 'sm', disabled: off, label: dir === 'left' ? 'Month before' : 'Month after', attrs: { 'data-dbm': dir } });
const bank = () => `<article class="dsk-card dbm-card" data-dbm-bank>
    <header class="dbm-card__head"><h3 class="dbm-card__t">Bank</h3><div class="dbm-step">${step('left', month === 0)}<p aria-live="polite">${BANK.m[month]} 2026</p>${step('right', month === BANK.m.length - 1)}</div></header>
    ${figs([['Money received', lakh(BANK.inn[month])], ['Money paid', lakh(BANK.out[month])], ['Left over', lakh(BANK.inn[month] - BANK.out[month])]])}
    ${foot('Average balance, last 6 months', '₹6.1 Lakh<span class="dbm-down">' + ic('alt-arrow-down', 14) + '8%</span>', link('View bank', { 'data-dbm': 'bank' }))}
    ${h.mitraRow('Why is my cash down when sales are up?')}
  </article>`;
const loans = () => `<article class="dsk-card dbm-card">
    <header class="dbm-card__head"><h3 class="dbm-card__t">Your loans</h3><p class="dbm-quiet">Bureau report, 25 Mar 2026</p></header>
    ${figs([['Total outstanding', '₹64.92 Lakh'], ['Monthly EMIs', '₹1,15,014'], ['Available credit', '₹15.3 Lakh']])}
    ${foot('Term loan EMI', '₹65,171<span class="dbm-down">Due today</span>', link('View my loans', { 'data-act': 'to-finance', 'data-id': 'mine' }))}
    ${h.mitraRow('Can I lower my EMI?')}
  </article>`;
const yours = () => `<section class="dsk-sec" aria-labelledby="dbm-money-t"><div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dbm-money-t">Your money</h2></div><div class="dsk-grid2">${bank()}${loans()}</div></section>`;

/* ---------------- 5 · Finance your business: Shreya's cards (art, name, amount, trust line), a step quieter ---------------- */
const fin = (f) => `<article class="dsk-card dbm-card">
    <div class="dbm-fin"><img src="img/${f.art}" height="48" alt=""><div><h3 class="dbm-card__t">${f.name === 'Loans' ? 'New loans' : f.name}</h3><p class="dbm-fin__a">${f.lbl} <b>${f.amt}</b></p></div></div>
    <footer class="dbm-foot"><p class="dbd-fin__seal"><span class="dbd-fin__logos">${f.logos.map((l) => `<img src="${l}" alt="">`).join('')}</span>${f.trust}</p>${link(f.cta, { 'data-act': 'to-finance', 'data-id': f.id })}</footer>
  </article>`;
const finance = () => `<section class="dsk-sec" aria-labelledby="dbm-fin-t"><div class="dsk-sec__head"><h2 class="dsk-sec__title" id="dbm-fin-t">Finance your business</h2></div><div class="dsk-grid2">${h.FIN().map(fin).join('')}</div></section>`;

/* ---------------- 6 · Your network: rows you can compare down a column ---------------- */
const biz = (b) => `<li class="dbm-biz" role="link" tabindex="0" data-act="open-biz" data-id="${b.id}" aria-label="${ctx.esc(b.name)}, ${ctx.esc(b.loc)}">
    <span class="dbm-biz__id"><img src="${ctx.DH(b.logo)}" alt=""><span class="dbm-two"><b>${ctx.esc(b.name)}</b><small>${ctx.esc(b.loc)}</small></span></span>
    <span class="dbm-biz__note">${b.note}</span><span>${b.sector}</span><span>${b.exp}</span>
    <span class="dbm-biz__ph">${b.covers.map((c) => `<img src="${ctx.DH(c)}" alt="">`).join('')}<small>+${b.more}</small></span>
    <span class="dbm-end">${ctx.S.asked.has(b.id) ? `<span class="dbm-ok">${ic('check-circle', 16)}Request sent</span>` : ctx.btn('Connect', 'connect', { size: 'sm', variant: 'secondary', attrs: { 'data-id': b.id, 'data-name': b.name, 'aria-label': `Connect with ${b.name}` } })}${ctx.ui.iconButton({ name: 'chat-round-line', label: `Message ${b.name}`, size: 'sm', attrs: { 'data-act': 'open-biz', 'data-id': b.id } })}</span>
  </li>`;
const network = () => `<section class="dsk-sec dbm-net" aria-labelledby="dbm-net-t">
    <div class="dsk-sec__head"><div><h2 class="dsk-sec__title" id="dbm-net-t">Your network</h2><p class="dbd-sec__sub">1,240 textile businesses in Gujarat are on MSME47. 14 could be buyers or suppliers for you.</p></div>${link('View all', { 'data-act': 'to-discovery' })}</div>
    <div class="dbm-biz dbm-biz--head" aria-hidden="true"><span>Business</span><span class="dbm-biz__note">What they do</span><span>Industry</span><span>Experience</span><span class="dbm-biz__ph">Products</span><span></span></div>
    <ul class="dbm-list">${h.NET3().map(biz).join('')}</ul>
  </section>`;

export const content = () => `<div class="dsk-page dbd-page dbm">${head()}<div class="dsk-grid2">${revenue()}${rank()}</div>${todos()}${yours()}${finance()}${network()}</div>`;

/* ---------------- The two controls of its own: the month under the pointer, and the bank month ---------------- */
function pick(i) {
  const c = ctx.app.querySelector('[data-dbm-chart]'); i = Math.max(0, Math.min(SALES.v.length - 1, i)); if (!c || i === point) return; point = i;
  const x = X(i); const y = Y(SALES.v[i]); const r = c.querySelector('[data-r]'); const d = c.querySelector('[data-d]');
  r.setAttribute('x1', x); r.setAttribute('x2', x); r.setAttribute('y1', y); d.setAttribute('cx', x); d.setAttribute('cy', y);
  c.querySelectorAll('.dbm-tick').forEach((t, k) => t.classList.toggle('is-on', k === i));
  c.setAttribute('aria-valuenow', i + 1); c.setAttribute('aria-valuetext', `${SALES.m[i]} ${year(i)}, ${lakh(SALES.v[i])}`);
  ctx.app.querySelector('[data-dbm-read]').innerHTML = read();
}
export function mount(c, helpers) {
  ctx = c; h = helpers; if (h.w < 1280) BASE = 220;
  const at = (e) => { const el = e.target.closest?.('[data-dbm-chart]'); if (!el) return; const b = el.getBoundingClientRect(); pick(Math.round((((e.clientX - b.left) / b.width) * W - 28) / (X(1) - X(0)))); };
  ctx.app.addEventListener('pointermove', at); ctx.app.addEventListener('pointerdown', at);
  ctx.app.addEventListener('keydown', (e) => { if (!e.target.matches?.('[data-dbm-chart]')) return; const to = { ArrowLeft: point - 1, ArrowDown: point - 1, ArrowRight: point + 1, ArrowUp: point + 1, Home: 0, End: 11 }[e.key]; if (to === undefined) return; e.preventDefault(); pick(to); });
  ctx.app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dbm]'); if (!b) return; const a = b.dataset.dbm;
    if (a === 'bank') { location.href = ctx.asset('../business/?view=desktop#bank'); return; }
    month = Math.max(0, Math.min(BANK.m.length - 1, month + (a === 'left' ? -1 : 1)));
    ctx.app.querySelector('[data-dbm-bank]').outerHTML = bank();
    (ctx.app.querySelector(`[data-dbm="${a}"]:not([disabled])`) || ctx.app.querySelector('.dbm-step button:not([disabled])'))?.focus();
  });
}
