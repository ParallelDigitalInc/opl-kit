// MSME47 landing · live product cards.
// Each card is the product's own markup, not a screenshot, so it stays sharp at any size and its insides can move:
//   offer, loanStack, scheme ← screens/loan-application/app.js (offerCard, the Finance Hub home hero, subCard)
//   todos, subsidies, network ← the BMR home prototype (shreyatembe-parallel.github.io/opl-bmr-home-prototype):
//                               its to-do stack, "Finance your business" subsidies card and Your Network card,
//                               with that prototype's own SVGs (caret, wallet, user-plus, chat-call) in img/ui.
// Data is copied from those sources as they stood on 15 Dec. Cards are illustrations: inert, hidden from assistive tech
// (the section copy carries the meaning), and they rest in their final state under reduced motion.
import { button, check, iconButton, avatar } from '../../js/ui.js';
import { icon } from '../../js/icons.js';

const LA = '../loan-application/img/';
const UI = 'img/ui/';
const lakh = (n) => `₹${+(n / 1e5).toFixed(2)} Lakh`;
const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const emiOf = (p, rate, months) => { const r = rate / 1200; const f = (1 + r) ** months; return (p * r * f) / (f - 1); };
const tag = ([label, tone]) => `<span class="tag ${tone ? `tag--${tone}` : ''}">${label}</span>`;
const kv = (pairs) => pairs.map(([a, b]) => `<div class="kv"><span>${a}</span><b>${b}</b></div>`).join('');

// ---------- loan-application: lenders (app.js L, 15 Dec: HDFC Bank replaced Citi) ----------
const L = {
  sidbi: { name: 'SIDBI', type: 'Working capital term loan', img: 'sidbi.png', upto: 48e5, rate: 8.9, fee: 0.5, tenure: 36, badge: ['Lowest interest', 'success'] },
  hdfc: { name: 'HDFC Bank', type: 'Working capital loan', img: 'hdfc.svg', upto: 50e5 },
  bob: { name: 'Bank of Baroda', type: 'Term loan', img: 'bob.png', upto: 50e5 },
  sbi: { name: 'State Bank of India', type: 'Working capital loan', img: 'sbi.png', upto: 30e5 },
  axis: { name: 'Axis Bank', type: 'Business loan', img: 'axis.png', upto: 20e5 },
};
const logo = (id) => `<img class="logo" src="${LA}${L[id].img}" alt="">`;
// Hero preview tints, as drawn (app.js HCARD_TINT)
const TINT = { bob: ['#FEEEE7', '#F26522'], hdfc: ['#E3EEFD', '#7FB2F6'], sidbi: ['#E4EEF9', '#7BA7DA'], sbi: ['#E3F0FB', '#5FA8E3'], axis: ['#FBE8EE', '#D9839F'] }; /* lint-ignore */

// Landing: no lender is named outside the shareholders row (16 Dec), so the offer reads as a loan type with a neutral
// mark. Figures stay Finance Hub's (app.js L.sidbi).
export function offer() {
  const l = L.sidbi;
  return `<article class="lcard">
    <div class="lcard__head"><span class="logo logo--mark">${icon('buildings', 24)}</span>${tag(['Collateral free', 'success'])}</div>
    <div class="lcard__id"><p class="name">${l.type}</p><p class="sub">From a public sector lender</p></div>
    <div class="lcard__figs"><div><p class="lbl">Loan up to</p><p class="fig">${lakh(l.upto)}</p></div><div><p class="lbl">Interest</p><p class="fig">${l.rate.toFixed(2)}%<small>p.a.</small></p></div></div>
    <div class="lcard__rows">${kv([['Tenure', `${l.tenure / 12} years`], ['Est. EMI', `${inr(emiOf(l.upto, l.rate, l.tenure))}/mo`], ['Processing fee', `${l.fee}%`]])}</div>
    <div class="lcard__acts">${check({ label: 'Compare' })}${button({ label: 'Apply now', variant: 'secondary', size: 'sm', iconRight: 'alt-arrow-right' })}</div>
  </article>`;
}

export function loanStack() {
  const ids = ['bob', 'hdfc', 'sidbi', 'sbi', 'axis'];
  const top = Math.max(...Object.values(L).map((x) => x.upto));
  const card = (id) => `<div class="hcard" style="--hc-top:${TINT[id][0]};--hc-edge:${TINT[id][1]}">${logo(id)}<div class="hcard__txt"><b>${L[id].name}</b><span>${L[id].type}</span></div></div>`;
  return `<div class="hslide">
    <div class="hslide__head"><p class="hslide__lbl">Get a loan up to</p><p class="hslide__fig" data-count="${top}">${lakh(top)}</p></div>
    <div class="hstack" data-cycle>${ids.map((id, j) => `<div class="hstack__item" data-pos="${j === 0 ? 'front' : j === 1 ? 'back' : 'queue'}">${card(id)}</div>`).join('')}</div>
    <div class="hslide__cta">${button({ label: 'Explore loans', block: true, iconRight: 'alt-arrow-right' })}</div>
  </div>`;
}

// BMR section card 3 (18 Dec, Shreya: "an actual loan cards stack, a mix of loans and subsidies"): Finance Hub's home stack
// (hcard), its lenders and tints, with government schemes from its subsidies data woven in. Cycles while on screen (landing.js).
const SUB = {
  lean: { name: 'MSME Competitive Lean', type: 'Subsidy · Central Government', img: 'sub/logo-msme.png' },
  guj: { name: 'Aatmanirbhar Gujarat', type: 'Subsidy · State Government', img: 'sub/logo-gujarat.png' },
};
const SUB_TINT = ['#E6F4EC', '#3F9B6B']; /* lint-ignore */
export function bmrMix() {
  const loan = (id) => `<div class="hcard" style="--hc-top:${TINT[id][0]};--hc-edge:${TINT[id][1]}">${logo(id)}<div class="hcard__txt"><b>${L[id].name}</b><span>${L[id].type} · up to ${lakh(L[id].upto)}</span></div></div>`;
  const sub = (k2) => `<div class="hcard" style="--hc-top:${SUB_TINT[0]};--hc-edge:${SUB_TINT[1]}"><img class="logo" src="${LA}${SUB[k2].img}" alt=""><div class="hcard__txt"><b>${SUB[k2].name}</b><span>${SUB[k2].type}</span></div></div>`;
  const items = [loan('bob'), sub('lean'), loan('hdfc'), sub('guj'), loan('sidbi')];
  return `<div class="hstack bmx" data-cycle>${items.map((c, j) => `<div class="hstack__item" data-pos="${j === 0 ? 'front' : j === 1 ? 'back' : 'queue'}">${c}</div>`).join('')}</div>`;
}

// Benefits card: what the BMR is built from (Proposed 16 Dec; the sources follow the content doc). The badge beside
// it is the 3D badge (bmr3d.js).
export function benBmr() {
  const src = [['document-text', 'GST returns'], ['bill', 'ITR'], ['buildings', 'Bank statements']];
  return `<article class="bbr">
    <div class="bbr__src"><p class="bbr__k">Your BMR, built from</p><ul>${src.map(([ic, t]) => `<li><span class="bbr__ic">${icon(ic, 16)}</span><span class="bbr__t">${t}</span><i class="bbr__ok"></i></li>`).join('')}</ul></div>
  </article>`;
}

export function scheme() {
  return `<article class="scard">
    <div class="scard__media"><img class="scard__photo" src="${LA}sub/photo-lean.jpg" alt=""><span class="scard__gov">Central Government</span></div>
    <div class="scard__body"><img class="scard__logo" src="${LA}sub/logo-msme.png" alt=""><h3 class="scard__name">MSME Competitive Lean Scheme</h3></div>
    <div class="scard__foot"><div><p class="scard__lbl">Assistance up to</p><p class="scard__fig">₹2.4 Lakh</p></div><span class="scard__go">${icon('alt-arrow-right', 20)}</span></div>
  </article>`;
}

// ---------- BMR home prototype ----------
const caret = `<img src="${UI}caret-right.svg" width="16" height="16" alt="">`;
const tickSvg = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg>';
export const TODOS = [
  { urgent: true, day: '6', mon: 'DEC', title: 'File GSTR-1', sub: 'Filing late adds a fine for every day', due: 'Due in 4 days' },
  { urgent: false, day: '15', mon: 'DEC', title: 'Pay advance tax', sub: '3rd instalment · interest if late', due: 'In 13 days' },
  { urgent: false, day: '31', mon: 'DEC', title: 'Renew trade licence', sub: 'Renewal costs more after the due date', due: 'In 27 days' },
];
export const todoCard = (t) => `<div class="row"><span class="date"><b>${t.day}</b><span>${t.mon}</span></span><div class="tt"><b>${t.title}</b><span>${t.sub}</span></div></div>
  <span class="due">${t.due}</span>
  <div class="acts">${t.urgent ? `<span class="pbtn send">Send to CA ${caret}</span>` : '<span class="ghost send">Send to CA</span>'}<span class="ghost later">Later</span></div>`;
export const sentHTML = (urgent) => `<span class="${urgent ? 'pbtn' : 'ghost'} send"><span class="ok">${tickSvg}Sent to CA</span></span>`;
export function todos() {
  return `<div class="tstack" data-todos>${TODOS.map((t, i) => `<article class="tc ${t.urgent ? 'urgent' : 'calm'}" data-i="${i}" data-pos="${i}">${todoCard(t)}</article>`).reverse().join('')}</div>`;
}

const govLogo = (mark) => `<span class="logo"><img class="cover" src="${UI}logo-a-bg.png" alt=""><img class="la" src="${UI}logo-a.png" alt="">${mark ? `<img class="lm" src="${UI}logo-a-mark.png" alt="">` : ''}</span>`;
export function subsidies() {
  return `<article class="fcard">
    <span class="kind"><img src="${UI}wallet-dark.svg" width="16" height="16" alt="">Subsidies</span>
    <div class="amt"><span class="sub">Get assistance</span><span class="figure">Up to ₹<i data-count="12">12</i> crore</span></div>
    <i class="hr"></i>
    <div class="logos"><span class="st">${govLogo(false)}${govLogo(true)}${govLogo(false)}${govLogo(true)}</span><em>+ 12</em></div>
    <p class="proof">800+ businesses found subsidies<br>through OPL</p>
    <span class="pbtn">See all subsidies ${caret}</span>
  </article>`;
}

export function network() {
  return `<article class="ncard">
    <div class="well"></div>
    <div class="id"><span class="logo"><img class="cover" src="${UI}logo-net-1.png" alt=""></span><div><b>Vijay Shirts</b><span>Kolkata, India</span></div></div>
    <div class="figs"><div><span>Experience</span><b>9+ years</b></div><div><span>Industry</span><b>Textile - Shirts</b></div></div>
    <div class="phs">${[1, 2, 3, 4].map((n) => `<span class="ph ${n === 4 ? 'more' : ''}" style="--i:${n - 1}"><img src="${UI}prod-${n}.png" alt=""></span>`).join('')}<span class="plus">+4</span></div>
    <i class="hr"></i>
    <p class="ai-text">Buys cotton poplin regularly. Their unit is located 40km from your unit.</p>
    <div class="foot"><span class="pbtn"><img src="${UI}user-plus.svg" width="16" height="16" alt="">Connect</span><span class="call"><img src="${UI}chat-call.svg" width="16" height="16" alt=""></span></div>
  </article>`;
}

// ---------- Desktop home (Proposed, 15 Dec) ----------
// There is no new-VD desktop dashboard yet, so the desktop hero composes one from pieces that exist, on Shreya's call:
// the Finance Hub desktop shell (loan-application/desktop.js: sidebar, search pill, top bar) around the mobile home's
// own sections (BMR hero, To-dos by AI Mitra, Business at a glance, Finance your business) from the BMR home prototype.
// Data is that prototype's, except the loans figure, which follows Finance Hub (₹50 Lakh, its real lenders).
const NAV = [
  ['Know your business', [['home-angle', 'Dashboard', true], ['round-graph', 'BMR insights'], ['money-bag-rupee', 'GST'], ['bill', 'Taxes'], ['buildings', 'Bank']]],
  ['Get financing', [['banknote-2', 'Loans'], ['hand-stars', 'Subsidies'], ['pie-chart', 'Equity'], ['shield-star', 'Insurance']]],
  ['Grow business', [['shop-2', 'Discovery Hub'], ['feed', 'News']]],
];
const navItem = ([ic, label, on]) => `<span class="dsk-nav__item" ${on ? 'aria-current="page"' : ''}>${icon(ic, 20)}<span>${label}</span></span>`;
const TIPS = [['wallet-money', 'Keep filing GST on time every month'], ['wallet-money', 'Maintain a steady cash flow'], ['wallet-money', 'Continue paying your EMIs on time']];
const GLANCE = [
  { tag: 'Revenue', ink: 'navy', icon: 'wallet-navy.svg', art: 'rupee-coin.png', fig: '₹4.2 crore', delta: ['↑ 12%', 'up'], sub: 'Last 12 months · from GST returns', ins: 'Your sales usually dip in March. Plan your cash ahead.', cta: 'See monthly sales' },
  { tag: 'Bank Summary', ink: 'brown', icon: 'book-brown.svg', art: 'bank.png', pair: [['₹42 lakh', 'Received'], ['₹39 lakh', 'Paid']], ins: 'Your biggest payment in November was ₹18 lakh, to Shah Yarns', cta: 'See payments' },
  { tag: 'Average balance', ink: 'olive', icon: 'book-olive.svg', art: 'piggy.png', fig: '₹6.1 lakh', delta: ['↓ 8%', 'down'], sub: 'Last 6 months · from bank statements', ins: 'Sales are up but cash is down. Buyers may be paying you later', cta: 'See monthly balance' },
];
const gcard = (g) => `<article class="gcard">
    <div class="well"></div>
    <div class="tagwrap"><div class="tg"><img class="notch" src="${UI}tag-notch.svg" alt=""><span class="gtag gtag--${g.ink}"><img src="${UI}${g.icon}" width="16" height="16" alt="">${g.tag}</span></div><img class="notch" src="${UI}tag-notch.svg" alt=""></div>
    <img class="art" src="${UI}${g.art}" alt="">
    <div class="val">${g.pair
    ? `<div class="pair">${g.pair.map(([f, l]) => `<div><span class="figure">${f}</span><span class="sub">${l}</span></div>`).join('')}</div>`
    : `<div class="figrow"><span class="figure">${g.fig}</span><span class="delta delta--${g.delta[1]}">${g.delta[0]}</span></div><span class="sub">${g.sub}</span>`}</div>
    <p class="ai-text insight">${g.ins}</p>
    <span class="ghost wide">${g.cta}</span>
  </article>`;
const loansFcard = () => `<article class="fcard">
    <span class="kind"><img src="${UI}wallet-dark.svg" width="16" height="16" alt="">Loans</span>
    <div class="amt"><span class="sub">Borrow up to</span><span class="figure">Up to ₹50 Lakh</span></div>
    <i class="hr"></i>
    <div class="logos"><span class="st">${['sidbi', 'hdfc', 'bob', 'sbi'].map((id) => `<span class="logo"><img class="cover" src="${LA}${L[id].img}" alt=""></span>`).join('')}</span><em>+ 1</em></div>
    <p class="proof">1200+ businesses applied for loans<br>through OPL</p>
    <span class="pbtn">See all offers ${caret}</span>
  </article>`;

export function desktopHome() {
  return `<div class="dh">
    <aside class="dsk-nav">
      <span class="dsk-biz">${avatar({ name: 'Ratan Fabrics', size: 'sm', src: '../../assets/img/ratan-fabrics.svg' })}<span class="dsk-biz__name">Ratan Fabrics Pvt. Ltd.</span>${icon('alt-arrow-down', 20)}</span>
      ${NAV.map(([label, items]) => `<div class="dsk-nav__group"><p class="dsk-nav__label">${label}</p>${items.map(navItem).join('')}</div>`).join('')}
      <div class="dsk-nav__foot">${navItem(['headphones-round', 'Help & Support'])}${navItem(['settings', 'Settings'])}</div>
    </aside>
    <div class="dh__main">
      <header class="dsk-top">
        <div class="dsk-top__start">${iconButton({ name: 'sidebar-minimalistic', label: 'Hide sidebar' })}<span class="dsk-searchpill">${icon('magnifer', 20)}<span>Search</span><kbd class="dsk-kbd">⌘K</kbd></span></div>
        <div class="dsk-top__acts">${iconButton({ name: 'headphones-round', label: 'Help' })}${iconButton({ name: 'bell', label: 'Notifications', dot: true })}${iconButton({ name: 'chat-round-dots', label: 'Messages', dot: true })}<span class="dsk-lang"><span aria-pressed="true">EN</span><span>हिं</span></span></div>
      </header>
      <div class="dh__body">
        <div class="dh__row">
          <section class="dh-bmr">
            <img class="dh-bmr__cloud dh-bmr__cloud--a" data-cloud="puff-wide" data-seed="21" alt="">
            <img class="dh-bmr__cloud dh-bmr__cloud--b" data-cloud="puff" data-seed="23" alt="">
            <div class="dh-bmr__badge"><span class="bmrb"><img src="${UI}d_badge.png" alt=""><i class="shine"></i></span><span class="num"><b>2</b></span></div>
            <div class="dh-bmr__msg">
              <span class="pill">Excellent</span>
              <p class="dh-bmr__title">Great rank, Ratan Fabrics!</p>
              <p class="dh-bmr__meta">Bharat MSME Rank · 1 is the best, 10 needs work</p>
              <div class="dh-bmr__tips"><p class="kick">To maintain your rank</p>${TIPS.map(([ic, t]) => `<div class="tip"><span class="dot"><img src="${UI}${ic}.svg" width="16" height="16" alt=""></span><span>${t}</span></div>`).join('')}</div>
              <span class="pbtn">Score breakdown ${caret}</span>
            </div>
          </section>
          <section class="dh-todos">
            <p class="ai-text dh-todos__h">To-dos by AI Mitra</p>
            <p class="dh-todos__lead">2 tax deadlines are coming up. Missing them adds a fine or interest.</p>
            ${todos()}
          </section>
        </div>
        <p class="dh-h">Business at a glance</p>
        <div class="dh__grid">${GLANCE.map(gcard).join('')}</div>
        <p class="dh-h">Finance your business</p>
        <div class="dh__grid">${subsidies()}${loansFcard()}${network()}</div>
      </div>
    </div>
  </div>`;
}

// Benefits: one Business at a glance card from the same home (Revenue, with its insight)
export function glance() { return gcard(GLANCE[0]); }


// ---------- How it works ----------
const tick16 = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5l3 3 6-7"/></svg>';
// Consent sheet (Proposed: no consent screen exists in the prototypes yet). Sources and periods follow the home's own cards.
export function consent() {
  const rows = [['document-text', 'GST returns', 'Last 12 months'], ['bill', 'ITR', 'Latest return'], ['buildings', 'Bank statements', 'Last 6 months'], ['shield-check', 'Bureau data', 'Credit report']];
  return `<article class="csheet" data-consent>
    <div class="csheet__head"><span class="csheet__ic">${icon('lock-keyhole-minimalistic', 20)}</span><div><b>Share data with MSME47</b><span>To calculate your Bharat MSME Rank</span></div></div>
    <ul class="csheet__rows">${rows.map(([ic, t, s]) => `<li><span class="csheet__ric">${icon(ic, 20)}</span><span class="csheet__t"><b>${t}</b><span>${s}</span></span><span class="csheet__box">${tick16}</span></li>`).join('')}</ul>
    <p class="csheet__note">${icon('info-circle', 16)}Used only for your BMR. Revoke access any time.</p>
    <span class="csheet__btn"><span class="a">Allow access</span><span class="b">${tick16}Shared with consent</span></span>
  </article>`;
}
// Offers matched to the rank: lenders and figures from Finance Hub (app.js L).
export function offers() {
  const row = (id, fig, sub, tagged) => `<li class="orow">${logo(id)}<span class="orow__t"><b>${L[id].name}</b><span>${L[id].type}</span></span><span class="orow__f"><b>${fig}</b><span>${sub}</span></span>${tagged ? `<span class="orow__tag">${tag(L[id].badge)}</span>` : ''}</li>`;
  return `<article class="olist" data-offers>
    <div class="olist__h"><b>Loan offers for you</b><span class="olist__rank">BMR 2 · Excellent</span></div>
    <ul>${row('sidbi', lakh(48e5), '8.90% p.a.', true)}${row('hdfc', lakh(50e5), 'Up to')}${row('bob', lakh(50e5), 'Up to')}${row('sbi', lakh(30e5), 'Up to')}</ul>
    <p class="olist__foot">${icon('stopwatch', 16)}Digital approval within 30 minutes</p>
  </article>`;
}

// ---------- Subsidies grid (Finance Hub schemes data, app.js) ----------
// The question card is Proposed UI: the answers drive the match card beside it.
export function askBiz() {
  const opts = ['Manufacturing', 'Trading', 'Services'];
  return `<article class="qcard" data-ask>
    <p class="qcard__step">Question 1 of 3</p>
    <p class="qcard__q">What does your business do?</p>
    <div class="qcard__opts">${opts.map((o) => `<span class="qopt">${o}<i>${tick16}</i></span>`).join('')}</div>
    <span class="pbtn qcard__go">Next ${caret}</span>
  </article>`;
}
const SCHEMES = [['photo-lean.jpg', 'MSME Competitive Lean Scheme', 'Central Government'], ['photo-zed.jpg', 'ZED Certification Scheme', 'Central Government'], ['photo-mas.jpg', 'Marketing Assistance Scheme', 'Central Government']];
export function matches() {
  return `<article class="mcount" data-matches>
    <p class="mcount__h"><span class="mcount__n" data-n>0</span><span>schemes match your business</span></p>
    <ul>${SCHEMES.map(([p, n, g]) => `<li><img src="${LA}sub/${p}" alt=""><span><b>${n}</b><span>${g}</span></span></li>`).join('')}</ul>
  </article>`;
}

// ---------- Dashboard states (BMR home prototype) ----------
// One white card on the panel's sky (no sky card inside a sky panel, no cloud behind text). Tips from the BMR home.
export function dashBmr() {
  const tips = [['document-text', 'Keep filing GST on time every month'], ['wallet-money', 'Maintain a steady cash flow'], ['calendar', 'Continue paying your EMIs on time']];
  return `<article class="dsb">
    <div class="dsb__top">
      <span class="dsb__badge"><img src="${UI}d_badge.png" alt=""><i class="shine"></i><b>2</b></span>
      <div class="dsb__id"><span class="pill">Excellent</span><p class="dsb__title">Great rank, Ratan Fabrics!</p><p class="dsb__meta">Bharat MSME Rank · 1 is the best, 10 needs work</p></div>
    </div>
    <p class="dsb__kick">To maintain your rank</p>
    <ul class="dsb__tips">${tips.map(([ic, t]) => `<li><span class="dsb__ic">${icon(ic, 20)}</span>${t}</li>`).join('')}</ul>
  </article>`;
}
export function dashGlance() { return `<div class="dsh-pair">${gcard(GLANCE[0])}${gcard(GLANCE[2])}</div>`; }
export function dashTodos() {
  return `<div class="dsh-todos"><p class="ai-text dh-todos__h">To-dos by AI Mitra</p><p class="dh-todos__lead">2 tax deadlines are coming up. Missing them adds a fine or interest.</p>${todos()}</div>`;
}
// Proposed: a monthly sales chart behind the home's own insight ("Your sales usually dip in March"). Shape only, no axis figures.
const SALES = [62, 66, 70, 64, 72, 78, 74, 80, 84, 88, 52, 76];
const MONTHS = ['A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D', 'J', 'F', 'M'];
export function dashSales() {
  return `<article class="sales">
    <div class="sales__head"><span class="gtag gtag--navy"><img src="${UI}wallet-navy.svg" width="16" height="16" alt="">Revenue</span><span class="sales__fig">₹4.2 crore <span class="delta delta--up">↑ 12%</span></span></div>
    <div class="sales__bars">${SALES.map((v, i) => `<span class="${i === 11 ? 'is-dip' : ''}" style="--h:${v}%;--i:${i}"><i></i><em>${MONTHS[i]}</em></span>`).join('')}</div>
    <p class="ai-text sales__ins">Your sales usually dip in March. Plan your cash ahead.</p>
    <span class="pbtn">Plan with AI Mitra ${caret}</span>
  </article>`;
}

// ---------- Buyers and suppliers (Discovery Hub prototype) ----------
export function meCard() {
  return `<article class="me"><span class="me__av">RF</span><span><b>Ratan Fabrics Pvt. Ltd.</b><span>Your profile · Cotton poplin</span></span><span class="me__live">${icon('radar', 16)}Matching</span></article>`;
}
const MATCHES = [
  { name: 'Vijay Shirts', place: 'Kolkata, West Bengal', img: 'logo-net-1.png', exp: '9+ years', ind: 'Textile - Shirts', rank: null, kind: 'Buyer', why: 'Buys cotton poplin regularly. Their unit is located 40km from your unit.', best: true },
  { name: 'Sundar Textiles Co.', place: 'Mumbai, Maharashtra', av: 'ST', exp: '9 years', ind: 'Silk weaving', rank: [2, 'Excellent', 'ex'], kind: 'Buyer', why: 'Looks for cotton blends to pair with silk for festive wear.' },
  { name: 'Shree Ambica Packaging', place: 'Vapi, Gujarat', av: 'SA', exp: '6 years', ind: 'Corrugated packaging', rank: [4, 'Moderate', 'mod'], kind: 'Supplier', why: 'Makes corrugated boxes sized for fabric rolls.' },
];
export function matchRow() {
  return MATCHES.map((m, i) => `<article class="mcard${m.best ? ' is-best' : ''}" style="--i:${i}">
    <div class="mcard__top"><span class="mcard__logo">${m.img ? `<img src="${UI}${m.img}" alt="">` : m.av}</span><span class="mcard__id"><b>${m.name}</b><span>${m.place}</span></span></div>
    <div class="mcard__figs"><div><span>Match</span><b>${m.kind}</b></div><div><span>BMR</span>${m.rank ? `<b class="mcard__rank mcard__rank--${m.rank[2]}"><i>${m.rank[0]}</i>${m.rank[1]}</b>` : '<b>Not shared</b>'}</div><div><span>Industry</span><b>${m.ind}</b></div></div>
    <p class="ai-text mcard__why">${m.why}</p>
    <span class="mcard__cta"><span class="pbtn a"><img src="${UI}user-plus.svg" width="16" height="16" alt="">Connect</span><span class="sent b">${tick16}Request sent</span></span>
  </article>`).join('');
}

export const CARDS = { offer, loanStack, bmrMix, scheme, todos, subsidies, network, desktopHome, glance, benBmr, consent, offers, askBiz, matches, dashBmr, dashGlance, dashTodos, dashSales, meCard, matchRow };
