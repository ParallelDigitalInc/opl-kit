// Business profile, desktop (24 Dec): the business's own facts for the whole platform, opened from the account menu on
// the pill at the top right (js/account.js).
//   Content: OPL's internal prototype, My Profile > Business Profile (Overview, Registration, Industry, People,
//     Communication, Certificates).
//   Structure: Discovery Hub's Edit profile (a list of sections on the left, one section at a time). Shreya, 20 Dec:
//     Registration, Industry and People belong to the larger profile, not to Discovery's.
//   One place to change each thing: records from the government are read only; what the owner added is edited here in a
//     drawer; the public page (description, catalogue) stays in Discovery Hub. Who sees what
//     is here too, not a link away (Shreya, 24 Dec), and is the same setting in both places (js/privacy.js).
//     Its description isn't repeated here (Shreya, 24 Dec: it felt odd); "Places of business" is theirs too, GST's own term.
// Facts are in js/business.js: onboarding's (screens/onboarding/app.js) and the books (js/books.js). PAN and GSTINs are masked, as there
// (OPL, 19 Dec: PII was visible); Show numbers reveals them.
import { check, button, iconButton, textField, avatar, badge, toggle, esc } from '../../js/ui.js';
import { icon } from '../../js/icons.js';
import { toast } from '../../js/core.js';
import { openHub, presPanel } from '../../js/port.js';
import * as privacy from '../../js/privacy.js';
import { RECORDS, ADDRESSES, IDS, GSTINS, INDUSTRY, HSN, maskPan, maskGstin, fresh, load, save, clear } from '../../js/business.js';

const app = document.getElementById('app');
const q = new URLSearchParams(location.search);
const W = [1024, 1280, 1440].includes(+q.get('w')) ? +q.get('w') : 1440; // ?w= for review shots, as in the other hubs
const LOGO = '../../assets/img/ratan-fabrics.svg';
const later = (what) => toast(`${what} outside this prototype`);

/* ---------------- Data: js/business.js, shared with Discovery Hub ---------------- */
let D = load();
const keep = () => save(D);
const ROLES = ['Director', 'Partner', 'Proprietor', 'Authorised signatory'];
const SOCIAL = ['General', 'OBC', 'SC', 'ST'];
const YESNO = ['Yes', 'No'];
const S = { tab: 'overview', nums: false, sheet: null, nav: W < 1280, pal: null };

/* ---------------- Shell: Finance Hub's desktop classes, as every hub's ---------------- */
const NAV = [
  ['Know your business', [['home-angle', 'Dashboard'], ['round-graph', 'BMR insights'], ['money-bag-rupee', 'GST'], ['bill', 'ITR'], ['buildings', 'Bank']]],
  ['Get financing', [['banknote-2', 'Loans'], ['hand-stars', 'Subsidies'], ['pie-chart', 'Equity'], ['shield-star', 'Insurance']]],
  ['Grow business', [['shop-2', 'Discovery Hub'], ['feed', 'News']]],
];
const navItem = ([i, label]) => `<button type="button" class="dsk-nav__item" data-act="side" data-side="${label}"${label === 'Settings' && S.tab === 'settings' ? ' aria-current="page"' : ''}>${icon(i, 18)}<span class="dsk-nav__txt">${label}</span></button>`;
const navToggle = () => iconButton({ name: 'sidebar-minimalistic', size: 'sm', className: 'dsk-navtog', label: S.nav ? 'Show sidebar' : 'Hide sidebar', attrs: { 'data-act': 'nav' } });
const sidebar = () => `<aside class="dsk-nav" aria-label="Main">
    <div class="dsk-nav__head"><span class="dsk-brand" role="img" aria-label="MSME47"><span class="dsk-brand__mark" aria-hidden="true">47</span><span class="dsk-brand__name" aria-hidden="true">MSME47</span></span>${S.nav ? '' : navToggle()}</div>
    ${NAV.map(([l, items]) => `<nav class="dsk-nav__group" aria-label="${l}"><p class="dsk-nav__label">${l}</p>${items.map(navItem).join('')}</nav>`).join('')}
    <div class="dsk-nav__foot">${navItem(['headphones-round', 'Help & Support'])}${navItem(['settings', 'Settings'])}</div>
  </aside>`;
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
const KBD = MAC ? '⌘K' : 'Ctrl K';
const topbar = () => `<header class="dsk-top">
    <div class="dsk-top__start">${S.nav ? navToggle() : ''}<button type="button" class="dsk-searchpill" data-act="pal" aria-keyshortcuts="${MAC ? 'Meta+K' : 'Control+K'}">${icon('magnifer', 16)}<span>Search</span><kbd class="dsk-kbd">${KBD}</kbd></button></div>
    <div class="dsk-top__acts">
      ${iconButton({ name: 'headphones-round', label: 'Help & Support', attrs: { 'data-act': 'later', 'data-what': 'Help is' } })}
      ${iconButton({ name: 'bell', label: 'Notifications', dot: true, attrs: { 'data-act': 'later', 'data-what': 'Notifications are' } })}
      ${iconButton({ name: 'chat-round-dots', label: 'Messages', dot: true, attrs: { 'data-act': 'messages' } })}
      <div class="dsk-lang" role="group" aria-label="Language"><button type="button" aria-pressed="true">EN</button><button type="button" aria-pressed="false" lang="hi" data-act="later" data-what="Hindi is">हिं</button></div>
      <button type="button" class="dsk-acct" aria-haspopup="menu" aria-label="Your account. Ratan Fabrics Pvt. Ltd.">${avatar({ name: 'Ratan Fabrics', size: 'sm', src: LOGO })}<span class="dsk-acct__name">Ratan Fabrics</span>${icon('alt-arrow-down', 16)}</button>
    </div>
  </header>`;

/* Search window, Finance Hub's: this page's sections and the other pages */
const PAGES = () => [...TABS.map(([id, l]) => ['Business profile', l, () => go(id)]),
  ['Pages', 'Settings', () => go('settings')], ['Pages', 'Dashboard', () => openHub('home')], ['Pages', 'Loans', () => openHub('finance', 'home')], ['Pages', 'Subsidies', () => openHub('finance', 'subsidies')], ['Pages', 'My business, Discovery Hub', () => openHub('discovery', 'mybiz')]];
const palHits = () => PAGES().filter(([, l]) => l.toLowerCase().includes(S.pal.q.trim().toLowerCase()));
const palList = () => { let last = ''; const r = palHits(); return r.length ? r.map(([g, l], k) => { const h = g === last ? '' : `<p class="dsk-pal__group">${g}</p>`; last = g; return `${h}<button type="button" class="dsk-pal__row" role="option" id="pal-${k}" data-act="pal-go" data-id="${k}" aria-selected="${k === S.pal.i}"><span class="dsk-pal__t"><span class="dsk-pal__name">${l}</span></span></button>`; }).join('') : `<div class="dsk-pal__empty"><p>No matches for “${esc(S.pal.q)}”</p><span>Try a page or a part of your profile.</span></div>`; };
const palette = () => `<div class="dsk-pal-scrim" data-act="pal-close"><div class="dsk-pal" role="dialog" aria-modal="true" aria-label="Search">
    <label class="dsk-pal__field"><span class="dsk-pal__lead" aria-hidden="true">${icon('magnifer', 20)}</span><input type="text" placeholder="Search your profile and pages" value="${esc(S.pal.q)}" data-pal role="combobox" aria-expanded="true" aria-controls="pal-list" autocomplete="off"><kbd class="dsk-kbd">Esc</kbd></label>
    <div class="dsk-pal__list" id="pal-list" role="listbox">${palList()}</div></div></div>`;

/* ---------------- Parts ---------------- */
const from = (t) => `<span class="bp-from">${icon('lock-keyhole', 14)}From ${t}</span>`;
const edit = (sheet, id = '', what = '') => button({ label: 'Edit', variant: 'secondary', size: 'sm', attrs: { 'data-act': 'sheet', 'data-id': sheet, 'data-of': id, 'aria-label': what ? `Edit ${what}` : null } });
const add = (label, sheet) => button({ label, variant: 'secondary', size: 'sm', iconLeft: 'add', attrs: { 'data-act': 'sheet', 'data-id': sheet } });
const sec = (title, right, body, sub = '') => `<section class="bp-sec"><div class="bp-sec__head"><div><h3 class="dsk-sec__title">${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${right}</div>${body}</section>`;
const facts = (rows) => `<dl class="dsk-card bp-facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd${v ? '' : ' class="is-none"'}>${v ? esc(v) : 'Not added'}</dd></div>`).join('')}</dl>`;
const list = (rows) => `<ul class="dsk-card bp-list">${rows.join('')}</ul>`;
const row = ({ lead = '', t, tag = '', s = '', more = '', end = '' }) => `<li class="bp-row${more ? ' bp-row--more' : ''}">${lead}<div class="bp-row__t"><p><b>${t}</b>${tag}</p>${s ? `<span>${s}</span>` : ''}${more}</div>${end}</li>`;
const first2 = (n) => { const w = n.trim().split(/\s+/); return w.length > 2 ? `${w[0]} ${w[w.length - 1]}` : n; };
const num = (label, v, mask) => row({ t: label, s: `<span class="bp-num">${mask && !S.nums ? mask(v) : v}</span>`, end: iconButton({ name: 'copy', label: `Copy ${label}`, size: 'sm', attrs: { 'data-act': 'copy', 'data-id': v, 'data-what': label } }) });
// A mobile number or an email: one click copies it and says so in place, as on a business's page in Discovery Hub (Shreya, 24 Dec)
const ways = (x) => `<div class="bp-ways">${[[x.phone, 'mobile number'], [x.email, 'email']].filter(([v]) => v).map(([v, what]) => `<button type="button" class="bp-way" data-act="grab" data-id="${esc(v)}" aria-label="Copy ${what}, ${esc(v)}"><span>${esc(v)}</span>${icon('copy', 16)}</button>`).join('')}</div>`;
const reveal = () => button({ label: S.nums ? 'Hide numbers' : 'Show numbers', variant: 'ghost', size: 'sm', iconLeft: S.nums ? 'eye-closed' : 'eye', attrs: { 'data-act': 'nums', 'aria-pressed': String(S.nums) } });

const PANEL = {
  overview: () => sec('Added by you', edit('own', '', 'what you added'), facts([['Employees', D.own.emp], ['Operations started', D.own.ops], ['Exports goods', D.own.exp], ['Company valuation', D.own.val]]))
    + sec('Places of business', from('Udyam and GST'), list(ADDRESSES.map(([t, a, by]) => row({ t, s: a, end: `<span class="bp-row__end">${by}</span>` })))),
  registration: () => sec('Registration numbers', reveal(), list([...IDS.map(([l, v, m]) => num(l, v, m)),
      D.dpiit ? num('DPIIT recognition number', D.dpiit) : row({ t: 'DPIIT recognition number', s: 'Only for recognised startups', end: add('Add', 'dpiit') })]), 'Read from Udyam, PAN and company records.')
    + sec('GSTINs', button({ label: 'Add GSTIN', variant: 'secondary', size: 'sm', iconLeft: 'add', attrs: { 'data-act': 'gstin' } }), list(GSTINS.map(([st, g]) => num(st, g, maskGstin))), 'Linked with your GST login. New ones are added in GST.'),
  industry: () => sec('Industry', from('Udyam'), facts(INDUSTRY))
    + sec('HSN codes', from('GST returns'), list(HSN.map(([c, d], i) => row({ t: c, tag: i ? '' : badge({ label: 'Primary' }), s: d })))),
  people: () => sec('Key people', add('Add person', 'person'), list(D.people.map((p) => row({ lead: avatar({ name: first2(p.name), accent: 'blue' }), t: esc(first2(p.name)), s: esc(p.role), end: edit('person', p.id, first2(p.name)) }))), 'Named on loan and subsidy forms. They can’t sign in to MSME47.')
    + sec('Special categories', edit('special', '', 'special categories'), facts([['Owner with a disability', D.special.dis], ['Agniveer', D.special.agni], ['Minority community', D.special.min]]), 'Some loans and subsidies give these owners priority.'),
  contact: () => sec('Your details', edit('me', '', 'your details'), list([row({ lead: avatar({ name: D.me.name, accent: 'blue' }), t: esc(D.me.name), tag: badge({ label: 'Owner' }), more: ways(D.me) })]), 'You sign in with this mobile number.')
    + sec('Other contacts', add('Add contact', 'contact'), D.contacts.length ? list(D.contacts.map((c) => row({ lead: avatar({ name: c.name, accent: 'blue' }), t: esc(c.name), s: esc(c.role || ''), more: ways(c), end: `${edit('contact', c.id, c.name)}${bin('contacts', c)}` }))) : '<div class="dsk-card bp-none"><p>No other contacts yet</p></div>', 'People a lender or buyer can call about this business.'),
  certificates: () => sec('Certificates', button({ label: 'Upload certificate', variant: 'secondary', size: 'sm', iconLeft: 'upload', attrs: { 'data-act': 'upload' } }), D.certs.length ? list(D.certs.map((c) => row({ lead: c.img ? `<img class="bp-cert" src="${c.img}" alt="">` : `<span class="bp-cert">${icon('document-text', 20)}</span>`, t: esc(c.name), s: [c.by, c.till].filter(Boolean).map(esc).join(' · '), end: `${button({ label: 'View', variant: 'secondary', size: 'sm', attrs: { 'data-act': 'sheet', 'data-id': 'cert', 'data-of': c.id, 'aria-label': `View ${c.name}` } })}${bin('certs', c)}` }))) : '<div class="dsk-card bp-none"><p>No certificates yet</p></div>', 'ISO, ZED, trade licence and others. PDF, JPG or PNG up to 5 MB.'),
};
// Privacy and visibility: Discovery Hub's own settings. Each one saves as you choose it, and says so
const BLOCKED = [['QuickTrade Exports', 'Exporter · Mumbai', 'b20946e2f1'], ['GreenLeaf Organics', 'Organic cotton · Indore', '057035b8b8'], ['BrightFuture Tech', 'Textile machinery · Ludhiana', '8558372b8b']];
const flip = (k, t, s, on) => row({ t, s, end: toggle({ checked: on, attrs: { 'data-flip': k, 'aria-label': t } }) });
PANEL.privacy = () => {
  const p = privacy.read(); const left = BLOCKED.filter(([n]) => !p.unblocked.includes(n));
  const who = ([k, l, sen]) => row({ t: l, tag: sen ? badge({ label: 'Sensitive' }) : '', end: `<span class="bp-who"><select data-who="${k}" aria-label="Who can see ${l}"${p.priv ? ' disabled' : ''}>${privacy.whoFor(k).map(([v, o]) => `<option value="${v}"${v === p.vis[k] ? ' selected' : ''}>${o}</option>`).join('')}</select>${icon('alt-arrow-down', 16)}</span>` });
  return sec('Discovery Hub', '', list([flip('listed', 'Show my business on Discovery Hub', p.listed ? 'Buyers and sellers can find your profile and catalogue in search.' : 'Hidden from search. You can still message your connections.', p.listed),
      flip('priv', 'Private account', 'Only your name, city and industry are visible. Everything else needs your approval.', p.priv)]))
    + sec('Who can see each section', '', list(privacy.SECTIONS.map(who)), p.priv ? 'Your account is private, so these don’t apply right now.' : 'Connections are the businesses in your network.')
    + sec('Blocked businesses', '', left.length ? list(left.map(([n, s, img]) => row({ lead: avatar({ name: n, src: `../../ports/discovery-desktop/img/${img}.svg` }), t: n, s, end: button({ label: 'Unblock', variant: 'secondary', size: 'sm', attrs: { 'data-act': 'unblock', 'data-id': n, 'aria-label': `Unblock ${n}` } }) }))) : '<div class="dsk-card bp-none"><p>You haven’t blocked anyone</p></div>', 'They can’t see your profile or catalogue, or message you.');
};
// Settings (24 Dec): only what an owner can really choose. OPL's list also had a weekly digest, sharing with lenders, credit report
// refresh, applying to schemes for you, and layout density; Shreya left those out
const alertRow = (k, t, s, off) => row({ t, s, end: toggle({ checked: D.alerts[k] && !off, disabled: off, attrs: { 'data-alert': k, 'aria-label': t } }) });
PANEL.settings = () => { const none = !D.alerts.due && !D.alerts.match;
  return sec('Alerts', '', list([alertRow('due', 'Due dates', 'Loan EMIs, GST returns and income tax returns, before they’re due'),
      alertRow('match', 'New matches', 'When a new loan or subsidy fits your business'),
      alertRow('wa', 'Send them on WhatsApp too', none ? 'Turn on an alert first' : `To ${esc(D.me.phone)}`, none)]), 'You’ll find these under the bell on every page.')
    + sec('Language', '', `<div class="dsk-card bp-list bp-langs" role="radiogroup" aria-label="Language">${check({ type: 'radio', name: 'lang', value: 'en', label: 'English', checked: true })}${check({ type: 'radio', name: 'lang', value: 'hi', label: 'हिंदी (Hindi)' })}</div>`); };
const bin = (from, x) => iconButton({ name: 'trash-bin-minimalistic', label: `Delete ${x.name}`, size: 'sm', attrs: { 'data-act': 'del', 'data-from': from, 'data-id': x.id } });
const TABS = [['overview', 'Overview'], ['registration', 'Registration'], ['industry', 'Industry'], ['people', 'Key people'], ['contact', 'Contact details'], ['certificates', 'Certificates'], ['privacy', 'Privacy and visibility']];

/* ---------------- Drawers: one way to edit everything here ---------------- */
const field = (name, label, value, o = {}) => textField({ label, value, name, ...o });
const pick = (name, label, value, opts) => `<div class="field"><label class="field__label" for="bp-${name}">${label}</label><div class="field__box bp-pick"><select class="field__input" id="bp-${name}" name="${name}">${opts.map((o) => `<option${o === value ? ' selected' : ''}>${o}</option>`).join('')}</select>${icon('alt-arrow-down', 16)}</div></div>`;
const SHEET = {
  own: () => ({ t: 'Edit what you added', b: pick('emp', 'Employees', D.own.emp, ['1–10', '11–50', '50–100', '101–250', 'More than 250']) + field('ops', 'Year operations started', D.own.ops, { attrs: { inputmode: 'numeric', maxlength: 4 } }) + pick('exp', 'Exports goods', D.own.exp, YESNO) + field('val', 'Company valuation (optional)', D.own.val, { placeholder: 'For example, ₹2 Crore' }),
    ok: (f) => (/^(19|20)\d\d$/.test(f.ops) && +f.ops <= 2026 ? null : ['ops', 'Enter a year, like 2016']), save: (f) => { D.own = f; } }),
  dpiit: () => ({ t: 'Add DPIIT number', s: 'You get this when Startup India recognises your business.', b: field('n', 'DPIIT recognition number', '', { placeholder: 'For example, DIPP12345' }), ok: (f) => (f.n.trim().length > 5 ? null : ['n', 'Enter the number on your certificate']), save: (f) => { D.dpiit = f.n.trim().toUpperCase(); } }),
  special: () => ({ t: 'Edit special categories', s: 'Say yes if it is true for an owner of this business.', b: pick('dis', 'Owner with a disability', D.special.dis, YESNO) + pick('agni', 'Agniveer', D.special.agni, YESNO) + pick('min', 'Minority community', D.special.min, YESNO), save: (f) => { D.special = f; } }),
  person: (id) => { const p = D.people.find((x) => x.id === id); return { t: p ? `Edit ${first2(p.name)}` : 'Add a person', b: field('name', 'Full name, as on PAN', p?.name || '') + pick('role', 'Designation', p?.role || ROLES[0], ROLES)
      + (p ? field('pan', 'PAN', maskPan(p.pan), { disabled: true, help: 'From company records. It can’t be changed here.' }) : field('pan', 'PAN', '', { placeholder: 'ABCDE1234F', attrs: { maxlength: 10 } })) + field('dob', 'Date of birth', p?.dob || '', { placeholder: '14 Aug 1984' }) + pick('soc', 'Social category', p?.soc || SOCIAL[0], SOCIAL),
    ok: (f) => (!f.name.trim() ? ['name', 'Enter their full name'] : !p && !/^[A-Z]{5}\d{4}[A-Z]$/i.test(f.pan || '') ? ['pan', 'Enter a 10-character PAN'] : null),
    save: (f) => { if (p) Object.assign(p, f, { pan: p.pan }); else D.people.push({ ...f, pan: f.pan.toUpperCase(), id: `p${Date.now()}` }); } }; },
  me: () => ({ t: 'Edit your details', b: field('name', 'Name', D.me.name) + field('phone', 'Mobile number', D.me.phone, { disabled: true, help: 'You sign in with this number, so it can’t be changed here.' }) + field('email', 'Email', D.me.email, { type: 'email' }), ok: mail, save: (f) => { D.me = { ...D.me, ...f }; } }),
  contact: (id) => { const c = D.contacts.find((x) => x.id === id); return { t: c ? `Edit ${c.name}` : 'Add a contact', b: field('name', 'Name', c?.name || '') + field('role', 'Role', c?.role || '', { placeholder: 'For example, Accounts' }) + field('phone', 'Mobile number', c?.phone || '', { type: 'tel', attrs: { inputmode: 'tel' } }) + field('email', 'Email (optional)', c?.email || '', { type: 'email' }),
    ok: (f) => (!f.name.trim() ? ['name', 'Enter a name'] : f.phone.replace(/\D/g, '').length < 10 ? ['phone', 'Enter a 10-digit mobile number'] : f.email ? mail(f) : null), save: (f) => { if (c) Object.assign(c, f); else D.contacts.push({ ...f, id: `c${Date.now()}` }); } }; },
  cert: (id) => { const c = D.certs.find((x) => x.id === id); return { t: c.name, s: [c.by, c.till].filter(Boolean).join(' · '), view: true, b: c.blob && !/pdf/i.test(c.type) ? `<img class="bp-certbig" src="${c.blob}" alt="${esc(c.name)}">` : `<div class="bp-none bp-none--doc">${icon('document-text', 24)}<p>The document opens here</p></div>` }; },
};
function mail(f) { return /^\S+@\S+\.\S+$/.test(f.email) ? null : ['email', 'Enter an email, like name@business.in']; }
const drawer = () => { const x = SHEET[S.sheet.id](S.sheet.of); return `<div class="sheet-scrim dsk-scrim dsk-scrim--drawer" data-act="scrim"><form class="sheet dsk-modal dsk-modal--drawer" role="dialog" aria-modal="true" tabindex="-1" aria-labelledby="bp-dt" novalidate>
    <div class="dsk-modal__head"><div class="dsk-modal__titles"><h2 class="dsk-modal__title" id="bp-dt">${esc(x.t)}</h2>${x.s ? `<p>${esc(x.s)}</p>` : ''}</div>${iconButton({ name: 'close', label: 'Close', attrs: { 'data-act': 'close' } })}</div>
    <div class="dsk-modal__body">${x.b}</div>
    ${x.view ? '' : `<div class="dsk-modal__foot">${button({ label: 'Save', disabled: true, attrs: { type: 'submit' } })}${button({ label: 'Cancel', variant: 'ghost', attrs: { 'data-act': 'close' } })}</div>`}
  </form></div>`; };

/* ---------------- Page ---------------- */
// The business on the sky, as the Dashboard and Loans open (Shreya, 24 Dec: "leverage our blue BG gradient"): who it is, then
// the facts its records give, in the white panel. It stays put while the sections below change.
const HOME = '../dashboard/img/';
const hero = () => `<section class="dsk-hero bp-hero" aria-labelledby="bp-name">
    <div class="bp-hero__sky" aria-hidden="true"><img src="${HOME}cloud-left.webp" alt=""><img src="${HOME}cloud-right.webp" alt=""></div>
    <div class="bp-id">${avatar({ name: 'Ratan Fabrics', size: 'xl', src: LOGO })}<div><h2 id="bp-name">Ratan Fabrics Pvt. Ltd.</h2><p>Surat, Gujarat</p></div>${badge({ label: 'Udyam verified', tone: 'success', iconLeft: 'verified-check' })}</div>
    <div class="dsk-hero__glass"><dl class="bp-hero__facts">${RECORDS.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <p class="bp-hero__from">${icon('lock-keyhole', 16)}From Udyam, PAN and ITR, so these can’t be changed here</p></div>
  </section>`;
const page = () => `<section class="screen dsk bp ${S.nav ? 'is-collapsed' : ''}">
    ${sidebar()}
    <div class="dsk-main body">${topbar()}
      ${S.tab === 'settings' ? `<div class="dsk-page bp-page"><h1 class="dsk-head__title bp-title">Settings</h1><div class="bp-body">${PANEL.settings()}</div></div>` : `<div class="dsk-page bp-page">
        <h1 class="dsk-head__title bp-title">Business profile</h1>
        ${hero()}
        <div class="bp-cols">
            <nav class="bp-nav" aria-label="Business profile sections">${TABS.map(([id, l]) => `<button type="button" data-act="tab" data-id="${id}"${id === S.tab ? ' aria-current="page"' : ''}>${l}</button>`).join('')}</nav>
          <div class="bp-body">
            ${PANEL[S.tab]()}
          </div>
        </div>
      </div>`}
    </div>
    ${S.sheet ? drawer() : ''}${S.pal ? palette() : ''}
  </section>`;
let back = null; // where focus goes when a drawer closes
function render(top = false) {
  const y = top ? 0 : app.querySelector('.dsk-main')?.scrollTop || 0; const had = !!app.querySelector('.screen'); const old = !!app.querySelector('.dsk-modal');
  const mitra = app.querySelector(':scope > .mi-launch'); app.querySelector('.screen')?.remove(); app.insertAdjacentHTML('afterbegin', page()); if (mitra) app.append(mitra);
  const scr = app.querySelector('.screen'); if (had) scr.classList.add('is-still'); app.querySelector('.dsk-main').scrollTop = y;
  if (S.sheet && !old) app.querySelector('.dsk-modal').focus({ preventScroll: true });
  if (S.pal) { const i = app.querySelector('[data-pal]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  mark();
}
const refocus = () => { if (back) app.querySelector(back)?.focus({ preventScroll: true }); back = null; };
function shut() { S.sheet = null; render(); refocus(); }
function go(id) { S.tab = id; S.sheet = null; S.pal = null; put(id); render(true); }
const put = (h) => history.replaceState(history.state, '', `${location.search}#${h}`);

/* ---------------- Presenter panel ---------------- */
let step = '';
const mark = () => document.querySelectorAll('.pres [data-jump]').forEach((a) => { if (a.dataset.jump === step) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
function fromHash() {
  const h = location.hash.slice(1) || 'overview'; const [t, sub] = h === 'menu' ? ['overview'] : h.split('-');
  if (!PANEL[t]) return; S.tab = t; S.pal = null; step = h;
  document.title = `${t === 'settings' ? 'Settings' : 'Business profile'} · OPL prototype`;
  S.sheet = sub === 'add' && t === 'people' ? { id: 'person' } : sub === 'edit' ? (t === 'people' ? { id: 'person', of: 'as' } : { id: 'own' }) : null;
  render(true); import('../../js/account.js').then((m) => { m.close(); if (h === 'menu') m.toggle(app.querySelector('.dsk-acct')); });
}

/* ---------------- Actions ---------------- */
const values = (f) => Object.fromEntries([...f.querySelectorAll('[name]:not(:disabled)')].map((n) => [n.name, n.value]));
const ACT = {
  side: (el) => { const l = el.dataset.side; if (l === 'Loans') openHub('finance', 'home'); else if (l === 'Subsidies') openHub('finance', 'subsidies'); else if (l === 'Help & Support') later('Help is'); else if (l === 'Settings') { step = 'settings'; go('settings'); } },
  nav: () => { S.nav = !S.nav; render(); app.querySelector('.dsk-navtog')?.focus(); },
  later: (el) => later(el.dataset.what),
  messages: () => openHub('discovery', 'messages'),
  tab: (el) => { const id = el.dataset.id; step = id; go(id); app.querySelector(`.bp-nav [data-id="${id}"]`)?.focus({ preventScroll: true }); },
  unblock: (el) => { const p = privacy.read(); const n = el.dataset.id; privacy.write({ ...p, unblocked: [...p.unblocked, n] }); render(); toast(`${n} unblocked`, { action: 'Undo', onAction: () => { privacy.write(p); render(); } }); },
  gstin: () => openHub('intelligence', 'gst-link'),
  nums: () => { S.nums = !S.nums; render(); app.querySelector('[data-act="nums"]')?.focus({ preventScroll: true }); },
  grab: (el) => {
    navigator.clipboard?.writeText(el.dataset.id).catch(() => {}); if (el.classList.contains('is-done')) return;
    const h = el.innerHTML; el.style.minWidth = `${el.offsetWidth}px`; el.classList.add('is-done'); el.innerHTML = `${icon('check-circle', 16)}<span role="status">Copied</span>`;
    setTimeout(() => { el.innerHTML = h; el.classList.remove('is-done'); el.style.minWidth = ''; }, 1400);
  },
  copy: (el) => { navigator.clipboard?.writeText(el.dataset.id).catch(() => {}); toast(`${el.dataset.what} copied`); },
  sheet: (el) => { back = `[data-act="sheet"][data-id="${el.dataset.id}"]${el.dataset.of ? `[data-of="${el.dataset.of}"]` : ''}`; S.sheet = { id: el.dataset.id, of: el.dataset.of }; render(); },
  close: shut,
  scrim: (el, e) => { if (e.target === el) shut(); },
  del: (el) => { const k = el.dataset.from; const i = D[k].findIndex((x) => x.id === el.dataset.id); const [x] = D[k].splice(i, 1); keep(); render(); toast(`${x.name} deleted`, { action: 'Undo', onAction: () => { D[k].splice(i, 0, x); keep(); render(); } }); },
  upload: () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.pdf,image/png,image/jpeg'; i.onchange = () => took(i.files[0]); i.click(); },
  pal: () => { S.pal = { q: '', i: 0 }; render(); },
  'pal-close': (el, e) => { if (e.target === el) { S.pal = null; render(); } },
  'pal-go': (el) => palGo(+el.dataset.id),
};
const palGo = (k) => { const h = palHits()[k]; if (!h) return; S.pal = null; render(); h[2](); };
function took(f) { // a file picked with Upload certificate
  if (!f) return; if (!/\.(pdf|png|jpe?g)$/i.test(f.name)) { toast('Choose a PDF, JPG or PNG'); return; } if (f.size > 5 * 1024 * 1024) { toast('That file is over 5 MB. Choose a smaller one'); return; }
  const url = URL.createObjectURL(f); D.certs.push({ id: `f${Date.now()}`, name: f.name.replace(/\.\w+$/, ''), by: 'Added by you', till: '', blob: url, type: f.type, img: /pdf/i.test(f.type) ? null : url }); render(); toast('Certificate added');
}
app.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && ACT[el.dataset.act]) ACT[el.dataset.act](el, e); });
app.addEventListener('input', (e) => {
  if (e.target.matches('[data-pal]')) { S.pal.q = e.target.value; S.pal.i = 0; app.querySelector('#pal-list').innerHTML = palList(); return; }
  const f = e.target.closest('.dsk-modal'); if (!f) return; const b = f.querySelector('[type="submit"]'); if (b) b.disabled = false;
  const box = e.target.closest('.field'); if (box?.classList.contains('is-error')) { box.classList.remove('is-error'); box.querySelector('.field__help')?.remove(); e.target.removeAttribute('aria-invalid'); }
});
app.addEventListener('change', (e) => {
  const a = e.target.dataset.alert;
  if (a) { D.alerts = { ...D.alerts, [a]: e.target.checked }; keep(); render(); app.querySelector(`[data-alert="${a}"]`)?.focus({ preventScroll: true }); toast('Changes saved'); return; }
  if (e.target.name === 'lang') { app.querySelector('[name="lang"][value="en"]').checked = true; later('Hindi is'); return; }
  const k = e.target.dataset.flip; const w = e.target.dataset.who; if (!k && !w) return; const p = privacy.read();
  if (w) { privacy.write({ ...p, vis: { ...p.vis, [w]: e.target.value } }); toast('Changes saved'); return; }
  privacy.write({ ...p, [k]: e.target.checked }); render(); app.querySelector(`[data-flip="${k}"]`)?.focus({ preventScroll: true });
  toast(k === 'listed' ? (p.listed ? 'Hidden from Discovery Hub' : 'Showing on Discovery Hub') : 'Changes saved', { action: 'Undo', onAction: () => { privacy.write(p); render(); } });
});
app.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target; const x = SHEET[S.sheet.id](S.sheet.of); const v = values(f); const bad = x.ok?.(v);
  if (bad) { const i = f.querySelector(`[name="${bad[0]}"]`); const box = i.closest('.field'); box.classList.add('is-error'); box.querySelector('.field__help')?.remove(); box.insertAdjacentHTML('beforeend', `<p class="field__help" id="bp-err">${icon('danger-circle', 14)}${bad[1]}</p>`); i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', 'bp-err'); i.focus(); return; }
  x.save(v); keep(); shut(); toast('Changes saved');
});
document.addEventListener('keydown', (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (S.pal) { S.pal = null; render(); } else ACT.pal(); return; }
  if (S.pal) { const n = Math.max(palHits().length, 1); if (e.key === 'Escape') { S.pal = null; render(); } else if (e.key === 'Enter') { e.preventDefault(); palGo(S.pal.i); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); S.pal.i = (S.pal.i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; app.querySelector('#pal-list').innerHTML = palList(); } return; }
  if (!S.sheet) return;
  if (e.key === 'Escape') { e.preventDefault(); shut(); }
  if (e.key === 'Tab') { const els = [...app.querySelectorAll('.dsk-modal :is(button, input, select):not(:disabled)')]; const i = els.indexOf(document.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); els.at(-1).focus(); } else if (!e.shiftKey && i === els.length - 1) { e.preventDefault(); els[0].focus(); } }
});

/* ---------------- Start ---------------- */
presPanel();
app.classList.add('device--desktop');
const fit = () => { // the 1440 canvas, zoomed to fit beside the panel (Finance Hub's fit)
  const pres = document.querySelector('.pres'); const room = innerWidth - (pres && getComputedStyle(pres).display !== 'none' ? pres.offsetWidth : 0) - 112;
  app.style.setProperty('--dsk-fit', String(Math.max(0.4, Math.min(1, room / W, (innerHeight - 48) / 900)))); app.style.setProperty('--dsk-w', `${W}px`);
};
fit(); addEventListener('resize', fit);
fromHash(); addEventListener('hashchange', fromHash);
document.querySelector('.pres').addEventListener('click', (e) => { const a = e.target.closest('a[data-jump]'); if (a && location.hash === a.getAttribute('href')) { e.preventDefault(); fromHash(); } });
document.querySelector('[data-reset]')?.addEventListener('click', () => { clear(); privacy.clear(); D = fresh(); S.nums = false; put('overview'); fromHash(); });
