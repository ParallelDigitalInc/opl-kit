// MSME47 landing · live product cards.
// Each card is the product's own markup, not a screenshot, so it stays sharp at any size and its insides can move:
//   offer, loanStack, scheme ← screens/loan-application/app.js (offerCard, the Finance Hub home hero, subCard)
//   todos, subsidies, network ← the BMR home prototype (shreyatembe-parallel.github.io/opl-bmr-home-prototype):
//                               its to-do stack, "Finance your business" subsidies card and Your Network card,
//                               with that prototype's own SVGs (caret, wallet, user-plus, chat-call) in img/ui.
// Data is copied from those sources as they stood on 15 Dec. Cards are illustrations: inert, hidden from assistive tech
// (the section copy carries the meaning), and they rest in their final state under reduced motion.
import { button, check } from '../../js/ui.js';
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

export function offer() {
  const l = L.sidbi;
  return `<article class="lcard">
    <div class="lcard__head">${logo('sidbi')}${tag(l.badge)}</div>
    <div class="lcard__id"><p class="name">${l.name}</p><p class="sub">${l.type}</p></div>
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

export const CARDS = { offer, loanStack, scheme, todos, subsidies, network };
