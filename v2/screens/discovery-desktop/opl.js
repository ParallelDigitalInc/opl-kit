// OPL's round of 23 Dec on Discovery Hub, desktop, in Clearer sizes only. Not a module: app.js runs this text inside the
// prototype (window.oplRun, ports/discovery-desktop/index.html), so S, A, VIEW, IMG, I, render and toast are the prototype's own.
// The version without Clearer sizes never loads it.
//   Contacts: edit and delete each person; who can see them is Everyone, Connections or No one
//   About your business: reads as text, with Edit; Save and Cancel while you write
//   Certificates: the files you choose really upload, with progress; Edit and Delete beside each
//   Messages: + attaches a photo, a document or your catalogue
//   My business: the "..." menus edit and delete products and certificates; Add product opens the same form
//   My network: a Requests tab for the full list; accepting a request adds the business to your connections
//   Facts: the ones on Business profile (js/business.js); contacts and certificates are the same lists in both places
(() => {
  const { icon, biz, share, kit } = window.oplKit;
  const mb = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
  const plain = (t) => String(t).replace(/&amp;/g, '&');
  const focusOn = (id, all) => { const e = document.getElementById(id); if (e) { e.focus({ preventScroll: true }); if (all && e.select) e.select(); } };
  const choose = (accept, many, then) => { // the computer's own file window
    document.getElementById('oplPick')?.remove(); const i = document.createElement('input');
    Object.assign(i, { type: 'file', id: 'oplPick', accept, multiple: many, hidden: true, onchange: () => { const f = [...i.files]; i.remove(); then(f); } });
    document.body.append(i); i.click();
  };
  const fits = (files, ok, kinds) => files.filter((f) => { // says why a file can't be used, keeps the rest
    if (!ok.test(f.name)) { toast(`Choose a ${kinds}`); return false; }
    if (f.size > 5 * 1024 * 1024) { toast(`${esc(f.name)} is over 5 MB. Choose a smaller file`); return false; }
    return true;
  });

  /* ---------- The business's facts ---------- */
  const fact = Object.fromEntries([...biz.RECORDS, ...biz.INDUSTRY]);
  const YEARS_ON = `${2026 - Number(fact.Incorporated.slice(-4))} years`;
  const revenue = biz.RECORDS.find(([k]) => k.startsWith('Total revenue'));
  PF_FACTS[0][2] = YEARS_ON; PF_FACTS[2][2] = fact.Industry;
  biz.IDS.forEach(([, v, mask], i) => { ST_REG[i][2] = mask ? mask(v) : v; });
  ST_GST.splice(0, ST_GST.length, ...biz.GSTINS.map(([st, g], i) => [biz.maskGstin(g), i ? st : `${st} · Primary`]));
  S.places.forEach((p, i) => { p.a = biz.ADDRESSES[i][1]; });
  const wasHub = VIEW.hub; VIEW.hub = () => { const h = wasHub(); const end = h.indexOf('</section>'); return h.slice(0, end).replace(/(Experience[\s\S]{0,160}?)09 years/, `$1${YEARS_ON}`) + h.slice(end); }; // your own card only
  const wasRepeat = VIEW.repeat; VIEW.repeat = () => { PF_STATS[3][1] = String(NW_CONN.length); return wasRepeat(); };
  const wasMine = VIEW.mybiz; VIEW.mybiz = () => { PF_STATS[3][1] = String(NW_CONN.length); return wasMine(); };

  /* ---------- Who can see this ---------- */
  const WHO = [['public', 'Everyone'], ['conn', 'Connections'], ['none', 'No one']];
  const wasRadios = radios; radios = (key) => wasRadios(key, WHO);
  VO[1][1] = 'Connections';
  const wasVis = A.vis; A.vis = (v) => { wasVis(v); share(); };

  /* ---------- Contacts ---------- */
  const readContacts = () => { const D = biz.load(); S.contacts = [{ n: D.me.name, ph: D.me.phone, em: D.me.email, role: 'Owner', lock: true }, ...D.contacts.map((c) => ({ id: c.id, n: c.name, ph: c.phone, em: c.email, role: c.role }))]; };
  const keepContacts = () => { const D = biz.load(); const [me, ...rest] = S.contacts; D.me = { name: me.n, phone: me.ph, email: me.em }; D.contacts = rest.map((c) => ({ id: c.id, name: c.n, role: c.role || '', phone: c.ph, email: c.em || '' })); biz.save(D); };
  const fld = (id, label, v, o = {}) => `<label class="cfm__f"><span>${label}</span><input class="in" id="${id}" value="${esc(v || '')}" ${o.attrs || ''} autocomplete="off"${S.cbad?.[0] === id ? ' aria-invalid="true"' : ''}>${S.cbad?.[0] === id ? `<small class="cfm__bad" role="alert">${S.cbad[1]}</small>` : o.help ? `<small>${o.help}</small>` : ''}</label>`;
  const contactForm = (i) => { const c = S.cdraft; const own = S.contacts[i]?.lock;
    return `<div class="cfm" data-of="${i}"><div class="cfm__g">${fld('cn', 'Name', c.n)}${own ? '' : fld('cr', 'Role (optional)', c.role, { attrs: 'placeholder="For example, Accounts"' })}${fld('cp', 'Mobile number', c.ph, { attrs: `inputmode="tel"${own ? ' disabled' : ''}`, help: own ? 'You sign in with this number, so it can’t be changed here.' : '' })}${fld('ce', own ? 'Email' : 'Email (optional)', c.em, { attrs: 'type="email" inputmode="email"' })}</div>
      <div class="frow"><button class="btnS sm" data-act="cformX">Cancel</button><button class="btnP sm" data-act="cSave">${i === 'new' ? 'Add contact' : 'Save'}</button></div></div>`; };
  const contactsBox = () => `<div class="obox"><div class="clist">${S.contacts.map((p, i) => (S.cOpen === i ? `<div class="ct ct--form">${contactForm(i)}</div>` : `<div class="ct"><span class="av">${esc(p.n.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase())}</span><div class="ctx"><div class="ctn"><b>${esc(p.n)}</b>${p.role ? `<span class="bdg">${esc(p.role)}</span>` : ''}</div><div class="ctp">${esc(p.ph)}${p.lock ? `<span class="ok" aria-label="Verified">${I('check', 12)}</span>` : ''}</div>${p.em ? `<div class="cte">${esc(p.em)}</div>` : ''}</div>
      <button class="ibtn gi" data-act="cEdit" data-v="${i}" aria-label="Edit ${esc(p.n)}">${I('edit', 15)}</button>${p.lock ? '' : `<button class="ibtn gi rm" data-act="rmContact" data-v="${i}" aria-label="Delete ${esc(p.n)}">${I('trash', 15)}</button>`}</div>`)).join('')}</div>
      ${S.cOpen === 'new' ? contactForm('new') : S.cOpen != null ? '' : `<button class="dash" data-act="cform">${I('userplus', 16)}Add another contact</button>`}</div>`;
  const openForm = (i) => { S.cOpen = i; S.cbad = null; S.cdraft = i === 'new' ? {} : { ...S.contacts[i] }; render(); focusOn('cn', i !== 'new'); document.querySelector('.cfm')?.scrollIntoView({ block: 'nearest' }); };
  const shutForm = () => { const i = S.cOpen; S.cOpen = null; S.cbad = null; render(); document.querySelector(i === 'new' ? '[data-act="cform"]' : `[data-act="cEdit"][data-v="${i}"]`)?.focus({ preventScroll: true }); };
  Object.assign(A, {
    cform: () => openForm('new'), cEdit: (v) => openForm(+v), cformX: shutForm,
    cSave() {
      const c = S.cdraft; const own = S.contacts[S.cOpen]?.lock; const t = (k) => (c[k] || '').trim(); const num = t('ph').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
      S.cbad = !t('n') ? ['cn', 'Enter a name'] : !own && num.length !== 10 ? ['cp', 'Enter a 10-digit mobile number'] : (own || t('em')) && !/^\S+@\S+\.\S+$/.test(t('em')) ? ['ce', 'Enter an email, like name@business.in'] : null;
      if (S.cbad) { const id = S.cbad[0]; render(); focusOn(id); return; }
      const next = { ...c, n: t('n'), role: own ? 'Owner' : t('role'), em: t('em'), ph: own ? c.ph : `+91 ${num.slice(0, 5)} ${num.slice(5)}` };
      const add = S.cOpen === 'new'; if (add) S.contacts.push({ ...next, id: `c${Date.now()}` }); else S.contacts[S.cOpen] = next;
      keepContacts(); toast(add ? `${esc(next.n)} added` : 'Changes saved'); shutForm();
    },
    rmContact(v) { const i = +v; const [c] = S.contacts.splice(i, 1); S.cOpen = null; keepContacts(); toast(`${esc(c.n)} deleted`, () => { S.contacts.splice(i, 0, c); keepContacts(); }); render(); },
  });
  document.addEventListener('input', (e) => { const k = { cn: 'n', cr: 'role', cp: 'ph', ce: 'em' }[e.target.id]; if (k && S.cdraft && e.target.closest('.cfm')) { S.cdraft[k] = e.target.value; if (S.cbad?.[0] === e.target.id) { S.cbad = null; e.target.removeAttribute('aria-invalid'); e.target.parentNode.querySelector('.cfm__bad')?.remove(); } } });
  document.addEventListener('keydown', (e) => { if (!e.target.closest?.('.cfm input')) return; if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); A.cSave(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shutForm(); } }, true);

  /* ---------- AI Mitra in Discovery Hub (24 Dec) ----------
     Only on product upload, where it reads the file. The corner button and its question on the landing card are gone
     (css and dhHero below), and help with the description is a plain "Write it for me". */
  const wasHero = dhHero; dhHero = (...a) => wasHero(...a).replace(/<div class="dh-glass2 dh-ai">[\s\S]*?<\/div>/, '').replace(/<span class="dh-ask"[\s\S]*?<\/span>/, '')
    .replace('sub/refine.webp', 'sub/explore.webp'); // the old picture carries AI Mitra's mark

  /* ---------- The first visit (24 Dec) ----------
     As drawn (playground 8, 144:242): the promise and one action in the middle, and what being live lets people do floating at the sides.
     No steps on it: they read as work, and two of the four are optional. The pop-up lists all four. Pressing
     Connect on a business sends that request once you're live. */
  S.lgOwn ??= `${kit}assets/img/ratan-fabrics.svg`; // your own logo, as in the top bar. The prototype's was Sundar Textiles'
  const ownLogo = () => (S.lgOwn ? `<span class="dh-lg"><img src="${S.lgOwn}" alt=""></span>` : '<span class="dh-lg">RF</span>');
  const chev = '<img src="img/line/chev-r.svg" alt="">';
  // two checks and you can go live; what you sell and buy can wait
  const liveReady = () => S.done.s1 && S.done.s2;
  const liveCta = () => (liveReady() ? ['Go live', 'liveNow'] : S.done.s1 ? ['Check my locations', 'startFlow'] : ['Review and Go Live', 'startFlow']);
  const REACH = '50,000+ MSMEs'; // one number on the banner, the pop-up and the setup steps (24 Dec)
  const FIND = `Get discovered by ${REACH}`;
  // a picture, not buttons: read by no one, clicked by no one
  const float = ([k, pic, label, icon]) => `<span class="dh-float dh-float--${k}"><img src="${first}${pic}.png" alt="">${label}<i style="mask-image:url(${kit}assets/icons/${icon}.svg)"></i></span>`;
  const first = `${kit}screens/discovery-desktop/img/first/`;
  const FLOATS = [['quote', 'quote', 'Send Quotation', 'plain'], ['connect', 'connect', 'Connect', 'user-plus-broken'], ['bmr', 'bmr', 'Request BMR', 'radar'], ['cat', 'catalogue', 'Request Catalog', 'gallery']];
  let floatT0; // the page is drawn again on every action: the pills carry on from where they were instead of arriving again
  const floatAt = () => { floatT0 ??= performance.now(); return Math.round(performance.now() - floatT0); };
  const firstTop = () => { const [cta, act] = liveCta(); const add = !liveReady() ? null : !S.done.s3 ? ['s3', 'sell'] : !S.done.s4 ? ['s4', 'buy'] : null;
    const [t, why] = liveReady() ? ['You’re ready to go live', 'Your details are confirmed. Buyers can find you as soon as you do.'] : [FIND, 'Add the product/services you offer and buy to connect with relevant buyers/suppliers'];
    return `<div class="dh-row2 dh-row2--one"><section class="dh-first" aria-labelledby="dhFirst"><img class="dh-first__faces" src="${first}faces.png" alt=""><h2 id="dhFirst">${t}</h2><p>${why}</p><button type="button" class="dh-bp" data-act="${act}">${cta}${chev}</button>${add ? `<button type="button" class="dh-first__l" data-act="go" data-v="${add[0]}">Add what you ${add[1]}</button>` : ''}
      <div class="dh-first__floats" style="--at:${floatAt()}ms" aria-hidden="true">${FLOATS.map(float).join('')}</div></section></div>`; };
  // after going live the card beside the figure names the one thing missing, not "Complete your profile"
  const nextTop = (h) => { const i = PF_PRODS.findIndex((x) => !x[0]); const nm = i < 0 ? '' : PF_PRODS[i][1];
    const [t, why, cta] = nm ? ['Add a missing photo', `Buyers can’t see your ${nm.charAt(0).toLowerCase()}${nm.slice(1)} yet.`, 'Add photo'] : ['Add another product', 'Each product you list is one more way to be found.', 'Add product'];
    h = h.replace('Complete your profile', t).replace('Buyers trust businesses with a complete profile.', why).replace('data-act="go" data-v="mybizEdit">Complete profile', `data-act="topNext" data-v="${i}">${cta}`);
    return S.live ? h.replace(/<b class="dh-hero2__fig">[\s\S]*?<\/b>/, '<b class="dh-hero2__fig">Live<small>Profile views will show here</small></b>') : h; };
  // before going live the list below answers "live for what?" (24 Dec); once live it is Suggested for you again
  const wasHubPage = hubPage; hubPage = (first) => { const h = wasHubPage(first); return first ? h.replace('<h2>Suggested for you<', `<h2>Go live to connect with ${REACH}<`) : h; };
  const oldHero = dhHero; dhHero = (first, act) => (first ? firstTop() : nextTop(oldHero(first, act)));

  // which business you pressed Connect on when the page asks you to go live
  let pressed = null; let byKey = false; ['pointerdown', 'focus', 'click', 'keydown'].forEach((t) => document.addEventListener(t, (e) => { pressed = e.target; if (t !== 'focus') byKey = t === 'keydown'; }, true));
  // tabbing past the search box no longer opens the dialog, typing in it does: before, the keyboard could not reach the cards
  const wasQF = qFocus; qFocus = (el) => { if (S.screen !== 'hub' || !byKey) wasQF(el); }; const wasQI = qInput; qInput = (el) => { if (S.screen === 'hub') { pressed = el; A.openGate(); } else wasQI(el); }; Object.assign(window, { qFocus, qInput }); // the inputs call them by name
  const askFor = (el) => { const n = el?.closest?.('.dh-bp') && el.closest('.dh-card, .dh-cc')?.querySelector('.dh-id b, .dh-nm b')?.textContent; return n ? { k: 'connect', n } : null; };
  const wasOpenGate = A.openGate; const wasCloseGate = A.closeGate; const wasGo = go;
  Object.assign(A, {
    openGate(v) { S.ask = askFor(pressed); wasOpenGate(v); document.querySelector('.gate')?.focus({ preventScroll: true }); },
    closeGate(v) { S.ask = null; wasCloseGate(v); },
    liveNow() { if (!S.done.s4) S.skipped4 = true; go('live'); },
    topNext(v) { go('mybiz'); if (+v < 0) A.pmAdd(); else A.pmEdit(`p${v}`); },
  });
  go = (k) => { if (k === 'hub' && S.live) { if (/^s\d$/.test(S.screen)) k = 'repeat'; else Object.assign(S, { live: false, done: {}, progress: 0, ask: null, askSent: null }); } // the first visit starts fresh; leaving a step once live goes back to the live page
    if (k === 'live' && S.screen !== 'repeat') { hubPage(false); HB_ALL.forEach((c) => { const id = bizReg(c); S.hubAct = { [id]: 'wd', ...S.hubAct }; S.hubSaved = { [id]: false, ...S.hubSaved }; }); } // nothing sent or saved yet that you didn't do
    if (k === 'live' && S.ask?.k === 'connect') { const id = Object.keys(BIZ).find((x) => BIZ[x].n === S.ask.n); if (id) { S.hubAct = { ...S.hubAct, [id]: 'sent' }; S.askSent = S.ask.n; } } if (k === 'live') S.ask = null; wasGo(k); };
  const wasLive = liveScreen; const liveNow = () => wasLive().replace(/<img class="lv-av"[^>]*>/, S.lgOwn ? `<img class="lv-av" src="${S.lgOwn}" alt="">` : '<span class="lv-av">RF</span>').replace(/(<b>You’re live on MSME47<\/b><p>)([\s\S]*?)<\/p>/, (m, a, line) => (S.askSent ? `${a}Your request to ${S.askSent} is on its way, and buyers can now find you.</p>` : m));
  VIEW.live = liveNow; const wasLiveDone = A.liveDone; A.liveDone = (v) => { wasLiveDone(v); setTimeout(() => { if (S.screen === 'repeat') S.askSent = null; }, 400); };
  // the pop-up stays as designed: only named for screen readers here. Only the number is ours to keep in step (24 Dec). Don't rewrite it
  const wasGate = gate; gate = () => wasGate().replace('<div class="modal gate">', '<div class="modal gate" role="dialog" aria-modal="true" aria-labelledby="gateT" tabindex="-1">').replace('<div class="h" ', '<div class="h" id="gateT" ').replace('300+ garment makers', REACH);
  const wasRail = rail; rail = (k) => wasRail(k).replace('300+ garment makers', REACH);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.screen === 'gate') { e.stopPropagation(); A.closeGate(); } });
  // My network is empty until you're live, so its tab asks for that too
  const openHub = VIEW.hub; VIEW.hub = () => openHub().replace(/(<span class="dh-tab" role="tab" )data-act="go" data-v="network"/, '$1data-act="openGate"');

  /* ---------- About your business ---------- */
  const ABOUT_NEW = ABOUT_AI.replace('2017', fact.Incorporated.slice(-4));
  const aboutCard = () => { const on = S.abEd;
    return `<section class="card sec" id="sec-about" data-sec><div class="sgr"><div class="sech"><h3>About your business</h3>${on ? '' : `<button class="btnS sm" data-act="abEdit" aria-label="${S.about ? 'Edit' : 'Add'} about your business">${S.about ? 'Edit' : 'Add'}</button>`}</div>
      ${on ? `<div class="ta ${S.listening ? 'rec' : ''}"><textarea id="about" data-in="about" maxlength="300" aria-label="About your business" placeholder="What you make, where, and who you sell to">${esc(S.about)}</textarea>
        <div class="ft"><span id="cc">${S.listening ? `<span class="lis"><span class="wave">${[0, 1, 2, 3, 4, 5].map((i) => `<i style="animation-delay:${i * 0.12}s"></i>`).join('')}</span>Listening. Speak in any language.</span>` : `${S.about.length} / 300`}</span><span class="ftr"><button class="aiw tonal" data-act="aiWrite">${I('edit', 15)}Write it for me</button><button class="mic ${S.listening ? 'rec' : ''}" data-act="mic" aria-label="${S.listening ? 'Stop listening' : 'Speak instead of typing'}">${I(S.listening ? 'stop' : 'mic', 16)}</button></span></div></div>
        <div class="frow"><button class="btnS sm" data-act="abX">Cancel</button><button class="btnP sm" data-act="abSave">Save</button></div>`
      : `<div class="obox abt"><p>${S.about ? esc(S.about) : 'Tell buyers what you make, where, and who you sell to.'}</p></div>`}</div>
      ${radios('about')}</section>`; };
  const abDone = () => { clearInterval(S.tw); clearTimeout(S.mt); S.listening = false; S.abEd = false; };
  const wasNext = A.next; const wasExit = A.saveExit;
  Object.assign(A, {
    abEdit() { S.abWas = S.about; S.abEd = true; render(); const t = document.getElementById('about'); if (t) { t.focus({ preventScroll: true }); t.setSelectionRange(t.value.length, t.value.length); } },
    abX() { abDone(); S.about = S.abWas; render(); document.querySelector('[data-act="abEdit"]')?.focus({ preventScroll: true }); },
    abSave() { abDone(); S.about = S.about.trim(); S.pfAbout = S.about; toast('Changes saved'); render(); document.querySelector('[data-act="abEdit"]')?.focus({ preventScroll: true }); },
    aiWrite() { const t = document.getElementById('about'); let i = 0; S.about = ''; t.value = ''; clearInterval(S.tw); S.tw = setInterval(() => { i += 3; S.about = ABOUT_NEW.slice(0, i); t.value = S.about; syncAbout(); if (i >= ABOUT_NEW.length) clearInterval(S.tw); }, 18); },
    next(v) { if (S.abEd) { abDone(); S.pfAbout = S.about; } wasNext(v); }, // Continue keeps what you were writing
    saveExit(v) { if (S.abEd) { abDone(); S.pfAbout = S.about; } wasExit(v); },
  });

  /* ---------- Certificates and licences ---------- */
  // drawn samples in this business's own name: the prototype's two pictures were a real company's certificate and a blank form
  const SAMPLE = { iso: 'cert-iso.svg', zed: 'cert-zed.svg' };
  const files = {}; // pictures of what you uploaded, for this visit
  const readCerts = () => { S.certs = biz.load().certs.map((c) => ({ id: c.id, n: c.name, by: c.by, till: c.till, f: c.file, sz: c.size, t: (/\.(\w+)$/.exec(c.file || '')?.[1] || 'PDF').toUpperCase().replace('JPEG', 'JPG') })); };
  const showCerts = () => PF_CERTS.splice(0, PF_CERTS.length, ...S.certs.filter((x) => x.up == null).map((x) => { const k = `c_${x.id}`; const src = SAMPLE[x.id] ? `${kit}screens/discovery-desktop/img/${SAMPLE[x.id]}` : files[x.id]; if (src) { IMG[k] = src; IMG[`${k}L`] = src; } return [esc(x.n), esc(x.till || (x.f ? `${x.f} · ${x.sz}` : '')), '', esc(x.by || ''), 0, src ? k : null, x.id]; }));
  const keepCerts = () => { const D = biz.load(); D.certs = S.certs.filter((x) => x.up == null).map((x) => ({ id: x.id, name: x.n, by: x.by, till: x.till, file: x.f, size: x.sz })); biz.save(D); showCerts(); };
  const certLine = (x) => (x.f ? `${x.f} · ${x.sz}` : [x.by, x.till].filter(Boolean).join(' · '));
  const tools = (x, i) => `<button class="ibtn gi" data-act="certEdit" data-v="${i}" aria-label="Edit ${esc(x.n)}">${I('edit', 15)}</button><button class="ibtn gi rm" data-act="certRm" data-v="${i}" aria-label="Delete ${esc(x.n)}">${I('trash', 15)}</button>`;
  const going = (x) => `<div class="cup" role="progressbar" aria-label="Uploading ${esc(x.n)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${x.up}" data-up="${x.id}"><i style="width:${x.up}%"></i></div>`;
  const certRow = (x, i) => `<div class="cfr"><span class="cft ${x.t === 'PDF' ? 'pdf' : ''}">${x.t}</span><div class="ctx"><b>${esc(x.n)}</b>${x.up == null ? `<small>${esc(certLine(x))}</small>` : `<small>Uploading</small>${going(x)}`}</div>${x.up == null ? tools(x, i) : ''}</div>`;
  const wasTrust = trustCards; trustCards = () => { const h = wasTrust(); const at = h.indexOf('<section class="card sec" id="sec-bmr"'); const cs = S.certs; const hint = 'ISO, ZED, trade licence and others. PDF, JPG or PNG up to 5 MB.';
    return `<section class="card sec" id="sec-certs" data-sec><div class="sgr"><div class="sech"><h3>Certificates and licences</h3><span class="hint2">Optional</span></div>
      ${cs.length ? `<p class="hint2 csub">${hint}</p><div class="cfl" data-drop-cert>${cs.map(certRow).join('')}<button class="dash" data-act="certAdd">${I('upload', 16)}Upload another document</button></div>`
        : `<div class="cdz" data-drop-cert><img src="${IMG.certIll}" alt="" width="67" height="80"><p>${hint}</p><button class="btnO sm" data-act="certAdd">${I('upload', 16)}Upload documents</button></div>`}</div>
      ${radios('certs')}</section>${h.slice(at)}`; };
  const take = (list) => { const got = fits(list, /\.(pdf|png|jpe?g)$/i, 'PDF, JPG or PNG'); if (!got.length) { if (list.length) render(); return; }
    got.forEach((f, k) => { const id = `f${Date.now()}${k}`; if (/^image\//.test(f.type)) files[id] = URL.createObjectURL(f);
      const x = { id, n: f.name.replace(/\.\w+$/, ''), by: 'Added by you', till: '', f: f.name, sz: mb(f.size), t: f.name.split('.').pop().toUpperCase().replace('JPEG', 'JPG'), up: 0 }; S.certs.push(x);
      const tick = setInterval(() => { x.up = Math.min(100, x.up + 10); const b = document.querySelector(`[data-up="${id}"]`); if (b) { b.firstChild.style.width = `${x.up}%`; b.setAttribute('aria-valuenow', x.up); }
        if (x.up < 100) return; clearInterval(tick); delete x.up; keepCerts(); toast(got.length > 1 ? `${esc(x.n)} uploaded` : 'Document uploaded'); if (got.length === 1 && ['s1', 'mybizEdit'].includes(S.screen)) { S.certNew = true; A.certEdit(S.certs.indexOf(x)); } else render(); }, 110); });
    render(); };
  Object.assign(A, {
    certAdd: () => choose('.pdf,image/png,image/jpeg', true, take),
    certRm(v) { const i = +v; const [x] = S.certs.splice(i, 1); S.certEd = null; keepCerts(); toast(`${esc(x.n)} deleted`, () => { S.certs.splice(i, 0, x); keepCerts(); }); render(); },
    certPick(v) { const e = document.getElementById('certNm'); if (!e) return; e.value = v; app.querySelectorAll('.cpk .chip').forEach((b) => b.classList.toggle('on', b.dataset.v === v)); e.focus({ preventScroll: true }); },
    certSave(v) { const x = S.certs[+v]; const n = document.getElementById('certNm')?.value.trim(); if (x && n) x.n = n; S.certEd = null; S.certNew = false; keepCerts(); toast('Changes saved'); render(); },
  });
  certDlg = () => { const x = S.certs[S.certEd]; if (!['s1', 'mybizEdit', 'mybiz'].includes(S.screen) || S.certEd == null || !x) return ''; const nw = S.certNew;
    return `<div class="scrim cn-scrim"><div class="modal qt cn-dlg" role="dialog" aria-modal="true" aria-labelledby="cnT">
      <div class="qt-hd"><b id="cnT">${nw ? 'Name this document' : 'Edit document'}</b><button class="qt-x" data-act="certX" aria-label="Close">${I('x', 18)}</button></div>
      <div class="cn-file"><span class="cft ${x.t === 'PDF' ? 'pdf' : ''}">${x.t}</span><div><b>${esc(x.f || x.n)}</b><small>${esc(x.f ? x.sz : certLine(x))}</small></div>${nw ? `<span class="cn-ok">${I('check', 14)}Uploaded</span>` : ''}</div>
      <label class="cn-fl"><span>Document name</span><input class="in" id="certNm" value="${esc(x.n)}" placeholder="For example, ISO 9001" autocomplete="off"></label>
      <div class="cn-pk"><span>Common documents</span><div class="cpk">${CERT_TYPES.map((t) => `<button class="chip sm ${x.n === t ? 'on' : ''}" data-act="certPick" data-v="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
      <div class="qt-act"><button class="dh-bs" data-act="certX">${nw ? 'Skip' : 'Cancel'}</button><button class="dh-bp" data-act="certSave" data-v="${S.certEd}">Save</button></div></div></div>`; };
  ['dragover', 'drop'].forEach((n) => document.addEventListener(n, (e) => { if (!e.target.closest?.('[data-drop-cert]')) return; e.preventDefault(); e.stopPropagation(); if (n === 'drop') take([...e.dataTransfer.files]); }, true));
  // on My business and in Edit profile
  const wasCert = pfCert; pfCert = (c, i) => { let h = wasCert(c, i); if (!c[5]) h = h.replace(/<img src="undefined" alt="">/, `<span class="pf-cdoc">${icon('document-text', 24)}</span>`);
    if (S.screen !== 'mybizEdit') return h; const k = S.certs.findIndex((x) => x.id === c[6]); return h.replace(/<span class="pf-ib pf-tmore"[\s\S]*?<\/span>/, tools(S.certs[k], k)); };
  const wasLB = pfCertLB; pfCertLB = () => (PF_CERTS[S.pfCert]?.[5] ? wasLB() : wasLB().replace(/<img class="pf-lbi"[^>]*>/, `<div class="pf-lbdoc">${icon('document-text', 24)}<p>The document opens here</p></div>`));

  /* ---------- My business: the "..." menus, and adding or editing a product ---------- */
  // Edit and Delete only: showing and hiding a product is the switch beside it (Mobbin: Wix, Airwallex, Whop)
  const MORE = /<span class="pf-(?:ib pf-tmore|c4 pf-ib)"[^>]*><img[^>]*><\/span>/;
  const more = (k, i, name, up) => { const id = `pm:${k}${i}`; const on = S.menu === id;
    return `<span class="pmw pf-mw"><button type="button" class="pf-ib pf-tmore" data-act="pmMenu" data-v="${id}" aria-label="More for ${name}" aria-haspopup="menu" aria-expanded="${on}"><img src="${IMG.pfMore}" alt=""></button>${on ? `<div class="pop cmenu${up ? ' pf-up' : ''}" role="menu" aria-label="${name}"><button type="button" class="crw" role="menuitem" data-act="pmEdit" data-v="${k}${i}">${I('edit', 16)}Edit</button><button type="button" class="crw del" role="menuitem" data-act="pmDel" data-v="${k}${i}">${I('trash', 16)}Delete</button></div>` : ''}</span>`; };
  const pmBtn = (id) => document.querySelector(`.pf-mw [data-v="pm:${id}"]`);
  const visNow = () => PF_PRODS.map((_, i) => (S.pfVis ?? [1, 1, 1, 1, 1, 0])[i] ?? 1);
  const pmShut = () => { S.menu = null; document.querySelector('.pf-mw .cmenu')?.remove(); document.querySelector('.pf-mw [aria-expanded="true"]')?.setAttribute('aria-expanded', 'false'); };
  const isPm = () => S.screen === 'mybiz' && String(S.menu || '').startsWith('pm:');
  // Up to 8 photos a product (24 Dec): the first is the main one, the last tile adds more.
  // d.ph stays the main photo, which the lists show; d.more holds the rest.
  const PH_MAX = 8; const PH_SAMPLE = ['f2', 'f1', 'srTwill', 'shirts', 'hSa1', 'rolls', 'racks', 'f3'];
  const shRow = (s) => (s.mode === 'edit' ? S.cat.find((x) => String(x.id) === String(s.id)) : s.mode === 'upedit' ? S.up.find((x) => x.id === s.id) : s.mode === 'review' ? S.sug.find((x) => x.id === s.id) : null);
  const shAll = () => { const s = S.sheet; s.d.more ??= [...((!s.mine && shRow(s)?.more) || [])]; return [s.d.ph, ...s.d.more].filter(Boolean); };
  const shSet = (l) => { const d = S.sheet.d; if (l[0] !== d.ph) d.pos = 'center'; [d.ph = null, ...d.more] = l; };
  const shFocus = () => (document.querySelector('.phs .add') || [...document.querySelectorAll('.ph-mk')].at(-1))?.focus({ preventScroll: true });
  const shTake = (list) => { const got = fits(list, /\.(png|jpe?g)$/i, 'PNG or JPG'); if (!S.sheet) return; const have = shAll(); const room = PH_MAX - have.length;
    if (got.length > room) toast(`You can add up to ${PH_MAX} photos`);
    shSet([...have, ...got.slice(0, room).map((f, n) => { const k = `up${Date.now()}${n}`; IMG[k] = URL.createObjectURL(f); return k; })]); if (list.length) { render(); shFocus(); } };
  const shPhotos = () => { const l = shAll();
    return `<div class="fl" role="group" aria-labelledby="shPhL" data-drop-ph><span id="shPhL">Photos</span><div class="phs">${l.map((k, i) => `<span class="photo phx" style="background-image:${im(k)};background-position:${i ? 'center' : S.sheet.d.pos || 'center'}">${i ? `<button type="button" class="ph-mk" data-act="shMain" data-v="${i}" aria-label="Make photo ${i + 1} the main photo"><span>Make main</span></button>` : '<span class="ph-tag">Main photo</span>'}<button type="button" class="ibtn" data-act="shPhotoRm" data-v="${i}" aria-label="Remove ${i ? `photo ${i + 1}` : 'main photo'}">${I('x', 12)}</button></span>`).join('')}${l.length < PH_MAX ? `<button type="button" class="add" data-act="shPhoto" aria-label="Add ${l.length ? 'more photos' : 'photos'}">${I(l.length ? 'plus' : 'camera', 18)}</button>` : ''}</div><small>${!l.length ? `Buyers ask about products with photos first. ${S.sheet.mine ? 'PNG or JPG, up to 5 MB each.' : 'In the prototype this adds a sample photo.'}` : l.length === 1 ? 'Add more, such as the weave, the colours or a finished piece.' : 'Click a photo to make it the main one.'}</small></div>`; };
  const wasSheet = sheet; sheet = () => (S.sheet ? wasSheet().replace(/<div class="fl"><span>Photo<\/span>[\s\S]*?<\/small><\/div>/, shPhotos) : '');
  ['dragover', 'drop'].forEach((n) => document.addEventListener(n, (e) => { if (!e.target.closest?.('[data-drop-ph]')) return; e.preventDefault(); e.stopPropagation(); if (n === 'drop') shTake([...e.dataTransfer.files]); }, true));
  // the product form of step 3, saying what is true here: the business is live, and the photo is your own file
  const prodForm = () => (S.sheet?.mine ? sheet().replace('Buyers see this on your listing once you go live.', 'Buyers see this in your catalogue.').replace('Changes show on your listing right away.', 'Buyers see your changes right away.') : '');
  const mineSheet = (i) => { const p = PF_PRODS[i]; S.menu = null; S.sheet = { mine: true, i, mode: p ? 'edit' : 'add', d: p ? { n: plain(p[1]), p: '', u: 'm', moq: p[3], d: p[5] || '', hsn: (/HSN (\d[\d ]*)/.exec(p[2])?.[1] || '').trim(), ph: p[0], more: [...(p[6] || [])], pos: 'center' } : { n: '', p: '', u: 'm', moq: '', d: '', hsn: '', ph: null, pos: 'center' } }; render(); };
  const mineShut = () => { const { i } = S.sheet; S.sheet = null; render(); (PF_PRODS[i] ? pmBtn(`p${i}`) : document.querySelector('[data-act="pmAdd"]'))?.focus({ preventScroll: true }); };
  const wasCertHere = pfCert; pfCert = (c, i) => { const h = wasCertHere(c, i); if (S.screen !== 'mybiz') return h; const k = S.certs.findIndex((x) => x.id === c[6]); return h.replace(MORE, () => more('c', k, c[0], i && i === PF_CERTS.length - 1)); };
  const wasShelf = VIEW.mybiz; VIEW.mybiz = () => { S.pfVis = visNow();
    let h = wasShelf().replace(stAdd('Add product'), () => stAdd('Add product', 'pmAdd')).replace(/data-pi="(\d+)"[\s\S]*?<span class="pf-(?:ib pf-tmore|c4 pf-ib)"[^>]*><img[^>]*><\/span>/g, (m, i) => m.replace(MORE, () => more('p', i, PF_PRODS[i][1]))
      .replace(/<span>(<svg[\s\S]*?<\/svg>)Add photo<\/span>/, (_, cam) => `<button type="button" data-act="pmEdit" data-v="p${i}">${cam}Add photo</button>`));
    if (!PF_PRODS.length) h = h.replace(/(<div id="pfEmpty"[^>]*>)[\s\S]*?<\/div>/, '$1<b>No products yet</b><span>Add what you sell, so buyers can find you.</span></div>');
    return h + prodForm(); };
  const wasShut = A.sheetClose; const wasSheetSave = A.sheetSave; const wasLater = A.sheetLater;
  Object.assign(A, {
    pmMenu(v) { if (S.menu === v) { S.menu = null; render(); return; } S.menu = v; render(); document.querySelector('.pf-mw .cmenu button')?.focus({ preventScroll: true, focusVisible: false }); },
    pmAdd: () => mineSheet(null),
    pmEdit(v) { const i = +v.slice(1); if (v[0] === 'p') mineSheet(i); else { S.menu = null; A.certEdit(i); } },
    pmDel(v) { const i = +v.slice(1); S.menu = null; if (v[0] === 'c') { A.certRm(i); return; }
      const [p] = PF_PRODS.splice(i, 1); const [on] = S.pfVis.splice(i, 1);
      toast(`${p[1]} deleted`, () => { PF_PRODS.splice(i, 0, p); S.pfVis.splice(i, 0, on); }); render(); },
    sheetClose: () => (S.sheet?.mine ? mineShut() : wasShut()),
    shPhoto() { if (S.sheet.mine) { choose('image/png,image/jpeg', true, shTake); return; } // going live, the prototype adds a sample
      const have = shAll(); const k = PH_SAMPLE.find((x) => !have.includes(x)); if (k && have.length < PH_MAX) { shSet([...have, k]); render(); shFocus(); } },
    shPhotoRm(v) { shSet(shAll().filter((_, i) => i !== +v)); render(); shFocus(); },
    shMain(v) { const l = shAll(); const [k] = l.splice(+v, 1); shSet([k, ...l]); render(); shFocus(); },
    sheetLater() { const s = S.sheet; const r = shRow(s); const more = shAll().slice(1); wasLater(); if (!S.sheet && r) r.more = more; },
    sheetSave() { const s = S.sheet; if (!s?.mine) { const more = shAll().slice(1); wasSheetSave(); const r = S.sheet ? null : ['edit', 'upedit'].includes(s.mode) ? shRow(s) : S.cat.at(-1); if (r) r.more = more; return; } const d = s.d; if (!d.n.trim()) { shErr(); return; } moqSync();
      const hsn = String(d.hsn || '').trim(); const old = PF_PRODS[s.i]; const p = [d.ph, esc(d.n.trim()), [hsn ? `HSN ${esc(hsn)}` : 'HSN not set', d.ph ? '' : 'No photo'].filter(Boolean).join(' · '), esc(d.moq || '') || 'Not set', old ? old[4] : '0', d.d, shAll().slice(1)];
      if (old) { PF_PRODS[s.i] = p; if (!old[0] && p[0]) { S.pfVis = visNow(); S.pfVis[s.i] = 1; } } else { s.i = PF_PRODS.push(p) - 1; S.pfVis.push(1); S.pfQ = ''; S.pfF = {}; } // a new one shows, whatever was searched or filtered
      toast(old ? 'Changes saved' : `${p[1]} added`); mineShut(); if (!old) document.querySelector(`[data-pi="${s.i}"]`)?.scrollIntoView({ block: 'center' }); },
  });
  document.addEventListener('pointerdown', (e) => { if (isPm() && !e.target.closest('.pf-mw')) pmShut(); }, true);
  window.addEventListener('blur', () => { if (isPm()) pmShut(); });
  document.addEventListener('keydown', (e) => {
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (S.sheet?.mine) { const els = [...document.querySelectorAll('.sheet :is(button, input, select)')]; const at = els.indexOf(document.activeElement);
      if (e.key === 'Escape') { stop(); mineShut(); } else if (e.key === 'Tab' && (e.shiftKey ? at <= 0 : at === els.length - 1)) { stop(); els.at(e.shiftKey ? -1 : 0).focus(); } else if (e.key === 'Enter' && e.target.matches('.sheet input') && !e.isComposing) { stop(); A.sheetSave(); } return; }
    if (!isPm()) return; const rows = [...document.querySelectorAll('.pf-mw .cmenu button')]; const at = rows.indexOf(document.activeElement);
    if (e.key === 'Escape') { stop(); const b = pmBtn(S.menu.slice(3)); pmShut(); b?.focus(); } else if (e.key === 'Tab') pmShut();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); rows[(at + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % rows.length].focus(); }
  }, true);

  /* ---------- The steps and Edit profile, with those parts ---------- */
  VIEW.s1 = () => shell('s1', 'Business details', '', `<div class="pbody"><div class="form">
      <section class="card sec" id="sec-contacts" data-sec><div class="sgr"><h3>Contacts</h3>${contactsBox()}</div>${radios('contacts')}</section>
      ${aboutCard()}${S.trustAt === 's1' ? trustCards() : ''}</div>
      ${profCard('Surat, Gujarat', `<div class="facts2">${[['Industry', fact.Industry], ['Enterprise type', 'Small'], ['Experience', YEARS_ON], ['Organisation type', fact['Organisation type']]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div><div class="pab3"><span>About</span><p id="pabout">${esc(S.about)}</p></div>`)}</div>`) + nudge() + logoModal();
  const wasPanel = stPanel; stPanel = (t) => {
    const D = biz.load(); ST_PEOPLE.splice(0, ST_PEOPLE.length, ...D.people.map((p) => { const w = p.name.split(' '); return { id: p.id, i: w[0][0] + w.at(-1)[0], n: `${w[0]} ${w.at(-1)}`, r: p.role, full: p.name, pan: biz.maskPan(p.pan), dob: p.dob }; }));
    let h = wasPanel(t);
    if (t === 'certs') return h.replace(stAdd('Add certificate'), stAdd('Add certificate', 'certAdd')).replace('</div></section>', `${S.certs.filter((x) => x.up != null).map((x) => `<article class="pf-cr"><span class="pf-cdoc">${icon('document-text', 24)}</span><div class="pf-ctx"><b>${esc(x.n)}</b><span>Uploading</span>${going(x)}</div></article>`).join('')}</div></section>`);
    if (t !== 'profile') return h;
    h = h.replace(/<div class="pf-logo">[\s\S]*?<\/div><\/div><\/div>/, logoField);
    h = h.replace(/<dl class="st-kv">[\s\S]*?<\/dl>/, stKV([['Organisation type', fact['Organisation type']], ['Incorporated', fact.Incorporated], ['Employees', esc(D.own.emp)], revenue, ['Exports goods', D.own.exp], ['Location', 'Surat, Gujarat']]));
    h = h.replace('<h3>Business address</h3>', '<h3>Places of business</h3>').replace(/<div class="st-addr">[\s\S]*?<\/section>/, `<div class="st-list">${biz.ADDRESSES.map(([n, a, from]) => `<div class="st-row"><div class="st-rt"><b>${n}</b><span>${a}</span></div><span class="st-from">${from}</span></div>`).join('')}</div></section>`);
    return h.replace(/<section class="pf-grp"><div class="pf-gh3"><h3>Contact details[\s\S]*<\/section>/, `<section class="pf-grp"><h3>Contact details</h3>${contactsBox()}</section>`);
  };

  /* ---------- Where you are ---------- */
  // the breadcrumb of Loans and Subsidies (screens/loan-application/desktop.js, crumbs), in place of the round back button
  const crumbs = (items) => `<nav class="dh-crumbs" aria-label="Breadcrumb">${items.map(([label, act, v], i) => (i === items.length - 1 ? `<span aria-current="page">${label}</span>` : `<button type="button" data-act="${act}" data-v="${v}">${label}</button>${icon('alt-arrow-right', 16)}`)).join('')}</nav>`;
  const FROM = { network: 'My network', mybiz: 'My business', messages: 'Messages', search: 'Search results' };
  const HOME = ['Discovery Hub', 'go', 'repeat'];
  const step = (k) => (FROM[k] ? [[FROM[k], 'go', k]] : []);
  const HEAD = /<div class="(?:ms-head )?st-head">[\s\S]*?<\/h1><\/div>/;
  const top = (h, items) => h.replace(HEAD, () => `<div class="dh-ihead">${crumbs(items)}<h1>${items.at(-1)[0]}</h1></div>`);

  /* ---------- Search (24 Dec) ---------- */
  // As in Whop, Braintrust and Fiverr: the field stays where you typed, the title says what you searched for, and the
  // results start under it. Every filter filters, and every number counts the businesses you would get.
  SR_BIZ.push({ id: 'pr', n: 'Patel Roadlines', loc: 'Surat, Gujarat', i: 'PR', bg: '#EDF2FF', fg: '#334D99', t: 'mod', f: ['14 years', 'Small', 'Road transport'], none: 1, to: 'bizPatel' });
  const ROLE = { st: ['Sellers', 'Buyers'], ck: ['Sellers', 'Buyers'], 'vrundavan-handlooms': ['Sellers', 'Buyers'], 'navkar-trims': ['Sellers', 'Buyers'], 'laxmi-dye-house': ['Service providers'], pr: ['Service providers'] };
  const DOES = { oc: 'Trading', 'navkar-trims': 'Trading', 'laxmi-dye-house': 'Services', pr: 'Services' };
  const NO_GST = ['oc', 'navrang-fibres'];
  const HSN = [[/cotton fabric|poplin|cambric|voile/i, '5208', 'Woven cotton fabric'], [/yarn|cotspin/i, '5205', 'Cotton yarn'], [/silk/i, '5007', 'Silk fabric'], [/box|packag/i, '4819', 'Boxes and cartons'], [/button/i, '9606', 'Buttons'], [/ginning/i, '5201', 'Raw cotton']];
  const sells = (c) => [c.f[2], ...(c.m || [])].join(' ');
  const hay = (c) => [c.n, c.loc, sells(c), ...HSN.filter(([r]) => r.test(sells(c))).map((h) => `${h[1]} ${h[2]}`), DOES[c.id] === 'Services' ? 'service' : '', c.id === 'pr' ? 'transporter logistics' : ''].join(' ').toLowerCase();
  const words = (q) => q.toLowerCase().split(/[\s,·]+/).filter((w) => w && !['in', 'of', 'for', 'and', 'the', 'from'].includes(w)).map((w) => (w.length > 4 ? w.replace(/s$/, '') : w));
  const found = (q) => { const w = words(q); return srPool().filter((c) => { const h = hay(c); return w.every((x) => h.includes(x)); }); };
  const YRS = ['1+', '5+', '10+'];
  const FACETS = [
    ['Looking for', 'chk', ['Sellers', 'Buyers', 'Service providers'], (c) => ROLE[c.id] || ['Sellers']],
    ['Business activity', 'chk', ['Manufacturing', 'Trading', 'Services'], (c) => [DOES[c.id] || 'Manufacturing']],
    ['Location', 'chk', () => [...new Set(srPool().map((c) => hbState(c.loc)))].sort(), (c) => [hbState(c.loc)]],
    ['Enterprise type', 'chip', ['Micro', 'Small', 'Medium'], (c) => [c.f[1]]],
    ['BMR', 'chip', ['Excellent', 'Moderate', 'Weak'], (c) => Object.keys(SR_TIER).filter((k) => SR_TIER[k] === c.t && !c.priv)],
    ['Years in business', 'one', YRS, (c) => YRS.filter((y) => parseInt(c.f[0], 10) >= parseInt(y, 10))],
    ['More', 'tog', ['Has a catalogue', 'GST verified', 'Hide connected'], (c) => [!c.none && (!c.priv || S.catReq?.[bizReg(c)]?.st === 'shared') && 'Has a catalogue', !NO_GST.includes(c.id) && 'GST verified', bizSt(bizReg(c), c) !== 'conn' && 'Hide connected'].filter(Boolean)],
  ];
  const opts = (f) => (typeof f[2] === 'function' ? f[2]() : f[2]);
  const passes = (c, F, but) => FACETS.every((f) => { if (f === but) return true; const on = opts(f).filter((o) => F[o]); if (!on.length) return true; const has = f[3](c); return f[1] === 'tog' ? on.every((o) => has.includes(o)) : on.some((o) => has.includes(o)); });
  const query = () => (S.srQ ?? 'cotton').trim();
  srResults = () => { const F = S.srF ?? {}; return hbSorted(found(query()).filter((c) => passes(c, F)).map((c) => ({ ...c, b: c.t })), S.srSort ?? 'rel'); };
  srFilters = () => { const F = S.srF ?? {}; const all = found(query()); const any = Object.values(F).some(Boolean);
    const sec = (f) => { const [t, k] = f; const left = all.filter((c) => passes(c, F, k === 'tog' ? null : f));
      const list = opts(f).map((o) => [o, left.filter((c) => f[3](c).includes(o)).length]).filter(([o, n]) => n || F[o] || k === 'tog'); if (!list.length) return '';
      const b = k === 'chk' ? list.map(([o, n]) => `<label class="sr-ck"><input type="checkbox"${F[o] ? ' checked' : ''} data-act="srF" data-v="${o}"><i>${I('check', 12)}</i>${o}<em>${n}</em></label>`).join('')
        : k === 'tog' ? list.map(([o]) => `<div class="sr-tg">${o}<img class="pf-sw" src="${F[o] ? IMG.pfTogOn : IMG.pfTogOff}" alt="" role="switch" aria-checked="${!!F[o]}" aria-label="${o}" data-act="srF" data-v="${o}"></div>`).join('')
          : `<div class="sr-chips">${list.map(([o]) => `<button type="button" class="sr-chip${F[o] ? ' sr-on' : ''}" aria-pressed="${!!F[o]}" data-act="srF" data-v="${o}">${o}</button>`).join('')}</div>`;
      return `<div class="sr-fs" role="group" aria-label="${t}"><b>${t}</b>${b}</div>`; };
    return `<aside class="sr-flt" aria-label="Filters"><div class="sr-fh"><b>Filters</b>${any ? '<button type="button" class="sr-clr" data-act="srClear">Clear all</button>' : ''}</div>${FACETS.map(sec).join('')}</aside>`; };
  // suggestions: products, businesses, HSN codes and places, each with what it would really find
  const many = (n) => `${n} ${n === 1 ? 'business' : 'businesses'}`;
  srDD = (raw) => { const q = (raw || '').trim(); if (!q) return ''; const w = words(q); const hit = (t) => w.every((x) => t.toLowerCase().includes(x)); const pool = srPool();
    const row = (act, v, t, n) => `<div class="sr-it" role="option" data-act="${act}" data-v="${v}"><b>${t}</b><span>${n}</span></div>`;
    const part = (h, list) => (list.length ? `<h6>${h}</h6>${list.join('')}` : '');
    const things = [...new Set(pool.flatMap((c) => [...(c.m || []), c.f[2]]).map((t) => t.replace(/, .*$/, '')))].filter(hit).slice(0, 4);
    const cities = [...new Set(pool.map((c) => c.loc))].filter(hit).slice(0, 2);
    return `<div class="sr-it" role="option" data-act="srPick" data-v="biz|${esc(q)}">${icon('magnifer', 16)}<b>Search for “${esc(q)}”</b></div>`
      + part('Products and services', things.map((t) => row('srPick', `biz|${t}`, t, many(found(t).length))))
      + part('Businesses', pool.filter((c) => hit(c.n)).slice(0, 3).map((c) => row('bizOpen', bizReg(c), c.n, c.loc)))
      + part('HSN codes', HSN.filter((h) => hit(`${h[1]} ${h[2]}`)).slice(0, 2).map((h) => row('srPick', `biz|${h[1]}`, `${h[1]} · ${h[2]}`, many(found(h[1]).length))))
      + part('Places', cities.map((t) => row('srPick', `biz|${t}`, t, many(found(t).length)))); };
  const lookUp = (q) => { S.srDraft = null; S.srTyping = false; if (!q) { A.go('repeat'); return; } if (q !== S.srQ) S.srF = {}; S.srQ = q; srShow(); };
  Object.assign(A, {
    srRun: () => lookUp((S.srDraft ?? S.srQ ?? '').trim()),
    srPick: (v) => lookUp(v.split('|').slice(1).join('|').trim()), // what you picked, not the letters typed so far
    srF(v) { const F = { ...(S.srF ?? {}) }; const was = F[v]; if (YRS.includes(v)) YRS.forEach((y) => delete F[y]); if (was) delete F[v]; else F[v] = 1; S.srF = F; render(); document.querySelector(`[data-act="srF"][data-v="${v}"]`)?.focus({ preventScroll: true }); },
    srClear() { S.srF = {}; render(); },
    srEmpty() { const i = document.getElementById('srIn'); i.value = ''; i.focus(); qInput(i); },
  });
  const wasKey = window.qKey; window.qKey = (e, el) => { if (e.key === 'Enter' && el.id === 'srIn' && !el.value.trim()) { e.preventDefault(); lookUp(''); return; } if (e.key === 'Escape' && el.id === 'srIn') { el.value = query(); S.srDraft = null; el.blur(); return; } wasKey(e, el); }; // the fields' own handlers look it up on the window
  const years = (h) => h.replace(/\b0(\d years?)\b/g, '$1').replace(/\b1 years\b/g, '1 year');
  const wasCard = srBizCard; srBizCard = (c) => years(wasCard(c)).replace('<span>+12</span>', '');
  VIEW.search = () => { const q = query(); const R = srResults(); const n = R.length; const sr = S.srSort ?? 'rel'; const on = S.srSortOpen; const some = Object.values(S.srF ?? {}).some(Boolean);
    const box = qField('srIn', 'Search for businesses or a product').replace('<input ', `<input value="${esc(S.srDraft ?? q)}" `).replace('<div id="srInDD"', `<button type="button" class="sr-x" aria-label="Clear search" data-act="srEmpty" onmousedown="event.preventDefault()">${icon('close', 16)}</button><div id="srInDD"`);
    const sort = `<span class="sr-sortw"><button type="button" class="sr-sort${on ? ' sr-open' : ''}" aria-haspopup="menu" aria-expanded="${!!on}" data-act="srSortOpen">Sort: ${HB_SORT.find((x) => x[0] === sr)[1]}${I('chevD', 16)}</button>${on ? `<span class="hb-scrim sr-scrim" data-act="srSortOpen"></span><span class="sr-menu" role="menu">${HB_SORT.map(([k, l]) => `<span class="hb-mi${k === sr ? ' hb-sel' : ''}" role="menuitemradio" aria-checked="${k === sr}" data-act="srSortSet" data-v="${k}">${l}${k === sr ? I('check', 16) : ''}</span>`).join('')}</span>` : ''}</span>`;
    const none = `<div class="hb-empty"><b>${some ? 'No businesses match these filters' : `Nothing found for “${esc(q)}”`}</b><span>${some ? 'Remove a filter or two to see more.' : 'Check the spelling, or try a product, a city or an HSN code.'}</span>${some ? '<button type="button" class="dh-ob" data-act="srClear">Clear filters</button>' : '<button type="button" class="dh-ob" data-act="go" data-v="repeat">Back to Discovery Hub</button>'}</div>`;
    const bare = !found(q).length;
    return pfPage(`<div class="sr-wrap"><div class="dh-ihead">${crumbs([HOME, ...step(S.srFrom), ['Search results']])}<div class="sr-hd"><div><h1>Results for “${esc(q)}”</h1><p role="status">${many(n)}</p></div><div class="sr-tl">${box}${n > 1 ? sort : ''}</div></div></div>
      ${bare ? none : `<div class="sr-cols">${srFilters()}<div class="sr-res">${n ? `<div class="sr-g2">${R.map(srBizCard).join('')}</div>` : none}</div></div>`}</div>`); };

  /* ---------- The page scrolls inside its frame, as in every other hub ---------- */
  // the sidebar and top bar stay put; render() rebuilds the page, so it goes back to where you were on it
  const seen = new ResizeObserver(() => placeStFoot()); // the bar follows the form when it grows, or when styles arrive late
  let at = ''; const wasRender = render; render = () => { const box = () => document.querySelector('#app > .dh .dh-content');
    const now = [S.screen, S.bpCur, S.stTab, S.nwSeg, S.srQ].join(); const y = now === at ? box()?.scrollTop || 0 : 0; at = now; wasRender();
    const b = box(); if (b) { b.scrollTop = y; b.addEventListener('scroll', placeStFoot, { passive: true }); placeStFoot(); }
    seen.disconnect(); const st = document.querySelector('.st-body'); if (st) seen.observe(st); };
  placeStFoot = () => { const f = document.querySelector('#app > .st-foot'); const b = document.querySelector('.st-body'); if (!f || !b) return;
    const app = document.getElementById('app'); const k = +document.getElementById('stage').dataset.s || 1; const a = app.getBoundingClientRect(); const r = b.getBoundingClientRect();
    const natural = (r.bottom - a.top) / k - 80; const pinned = a.height / k - f.offsetHeight;
    f.style.left = `${(r.left - a.left) / k - 20}px`; f.style.width = `${b.offsetWidth + 40}px`; f.style.top = `${Math.round(Math.min(natural, pinned))}px`; f.classList.toggle('st-pinned', pinned < natural); };
  const wasBiz = bpPage; bpPage = (d) => years(wasBiz(d)).replace(/<span class="bp-ci">[\s\S]*?<\/span>/g, '').replace(/<div class="bp-back"[\s\S]*?<\/div>/, () => crumbs([HOME, ...step(S.bpFrom), [d.name]]));

  /* ---------- Edit profile: the logo, and Save at the right ---------- */
  // laid out as its neighbours are, a label and then the field (Mobbin: The Leap, Uxcel, Wix)
  const logoNow = () => (S.lgDraft === undefined ? S.lgOwn : S.lgDraft); // undefined: the one you have. null: none
  const wasAvatar = pfAvatar; pfAvatar = (ring) => { const L = ring ? S.lgOwn : logoNow(); const h = wasAvatar(ring); return L === undefined ? h : h.replace(/<img class="pf-lg"[^>]*>/, L ? `<img class="pf-lg" src="${L}" alt="">` : '<span class="pf-lg pf-ini" aria-hidden="true">RF</span>'); };
  const wasReset = stReset; stReset = () => { wasReset(); S.lgDraft = undefined; };
  const wasCommit = stCommit; stCommit = () => { wasCommit(); if (S.lgDraft !== undefined) S.lgOwn = S.lgDraft; };
  const logoField = () => { const has = logoNow() !== null;
    return `<div class="pf-lf" role="group" aria-labelledby="lgT"><b id="lgT">Business logo</b><div class="pf-lf__r">${pfAvatar(0)}<div><div class="pf-lf__b"><button type="button" class="dh-bs" data-act="lgPick">${has ? 'Change logo' : 'Upload logo'}</button>${has ? '<button type="button" class="pf-gh" data-act="lgRm">Remove</button>' : ''}</div><small>Square PNG or JPG, at least 200 × 200 px</small></div></div></div>`; };
  const setLogo = (v) => { S.toast = null; S.lgDraft = v; S.stTouched = true; S.pfDirty = true; render(); document.querySelector('[data-act="lgPick"]')?.focus({ preventScroll: true }); };
  Object.assign(A, {
    lgPick: () => choose('image/png,image/jpeg', false, (list) => {
      const [f] = fits(list, /\.(png|jpe?g)$/i, 'PNG or JPG'); if (!f) { if (list.length) render(); return; }
      const src = URL.createObjectURL(f); const im = new Image(); const no = (t) => { URL.revokeObjectURL(src); toast(t); render(); };
      im.onload = () => (Math.min(im.naturalWidth, im.naturalHeight) < 200 ? no('That picture is too small. Choose one at least 200 × 200 px') : setLogo(src));
      im.onerror = () => no('That picture didn’t open. Choose another PNG or JPG'); im.src = src;
    }),
    lgRm: () => setLogo(null),
  });
  const wasEdit = VIEW.mybizEdit; VIEW.mybizEdit = () => top(wasEdit(), [['Discovery Hub', 'pfTab', 'repeat'], ['My business', 'pfTab', 'mybiz'], ['Edit profile']])
    .replace(/<div class="st-foot">[\s\S]*?<\/div>/, `<div class="st-foot"><button type="button" class="pf-gh" data-act="pfCancel">Cancel</button><button type="button" id="stSave" class="${S.pfDirty ? 'dh-bp' : 'st-dis'} pf-bp40" aria-disabled="${!S.pfDirty}" data-act="pfSave">Save changes</button></div>`);

  /* ---------- My network: requests ---------- */
  const reqsNow = () => NW_REQ.filter((r) => !(S.nwGone ?? []).includes(r.id));
  const reqActs = (r) => { const [no, yes] = NW_REQ_ACT[r.type] || ['Ignore', 'Accept']; return `<div class="nw-ra"><span class="dh-bs nw-ign" role="button" data-act="nwIgnore" data-v="${r.id}" aria-label="${no} ${r.n}">${no}</span><span class="dh-bp nw-acc" role="button" data-act="nwAccept" data-v="${r.id}" aria-label="${yes}, ${r.n}">${yes}</span></div>`; };
  const reqRow = (r) => `<div class="nw-row nw-rq" data-n="${plain(r.n).toLowerCase()}">${nwAv(r, nwRank(r.rk))}<div class="nw-tx"><b>${r.n}</b><span>${r.s}</span>${r.note ? `<p>${r.note}</p>` : ''}</div>${reqActs(r)}</div>`;
  const RAIL = 2; // the side shows the newest two; the Requests tab has them all
  const wasNet = VIEW.network; VIEW.network = () => { const all = reqsNow(); const on = (S.nwSeg ?? 'conn') === 'req'; let h = wasNet();
    h = h.replace(/(<span class="nw-sg[^>]*data-v="saved")/, `<span class="nw-sg${on ? ' nw-sgon' : ''}" role="tab" aria-selected="${on}" data-act="nwSeg" data-v="req" data-c="${all.length}"><b>Requests</b></span>$1`);
    if (on) {
      h = h.replace('<div class="nw-cols">', '<div class="nw-cols nw-cols--req">').replace('placeholder="Search sent requests"', 'placeholder="Search requests"').replace(/<div class="nw-list[\s\S]*?<div id="nwEmpty"[\s\S]*?<\/div>/, `<div class="nw-list${S.mi === 'nwSeg' ? ' mi-fade' : ''}">${all.map(reqRow).join('')}</div><div id="nwEmpty" class="hb-empty nw-emp"${all.length ? ' hidden' : ''}><b>No requests right now</b><span>When a business wants to connect, you’ll find it here.</span></div>`);
      return h.replace(/<aside class="nw-rail">[\s\S]*?<\/aside>/, '');
    }
    if (all.length > RAIL) { let k = 0; h = h.replace(/<article class="nw-req">[\s\S]*?<\/article>/g, (a) => (k++ < RAIL ? a : '')).replace('<h2>Requests</h2>', `<div class="nw-rh2"><h2>Requests</h2><span class="dh-bs" role="button" data-act="nwSeg" data-v="req" aria-label="View all ${all.length} requests">View all ${all.length}</span></div>`); }
    return h; };
  Object.assign(A, {
    nwIgnore(v) { const r = NW_REQ.find((x) => x.id === v); const was = S.nwGone ?? []; S.nwGone = [...was, v]; toast(`${(NW_REQ_ACT[r.type] || ['Ignore'])[0] === 'Ignore' ? 'Ignored' : 'Declined'} the request from ${r.n}`, () => { S.nwGone = was; }); render(); },
    nwAccept(v) { const r = NW_REQ.find((x) => x.id === v); if (r.type === 'catalogue') { askedMine(v); return; } const was = S.nwGone ?? []; S.nwGone = [...was, v]; let row = null;
      if (r.type !== 'bmr' && !NW_CONN.some((c) => plain(c.n) === plain(r.n))) { // sharing something is not connecting
        row = { n: r.n, s: r.s, t: 'Connected just now', img: r.img, i: r.i, bg: r.bg, rk: r.rk }; NW_CONN.unshift(row); }
      if (r.type === 'message') { A.openChat(r.n); return; }
      toast(r.type === 'bmr' ? `BMR shared with ${r.n}` : `Connected with ${r.n}`, row ? () => { S.nwGone = was; NW_CONN.splice(NW_CONN.indexOf(row), 1); } : null); render(); },
  });

  /* ---------- Messages: the + button ---------- */
  const catalogue = () => ({ kind: 'catalogue', name: 'Ratan Fabrics catalogue', sub: nProds(ownList().length) });
  const pics = (f) => { const has = (S.catOut ?? []).find((x) => x.id === f.to)?.items; return ownList().filter((p) => !has || has.includes(plain(p[1]))).map((p) => IMG[p[0]]).filter(Boolean).slice(0, 3); };
  const sees = (id) => { const x = (S.catOut ?? []).find((o) => o.id === id); return x ? nProds(x.items.length) : 'No longer shared'; };
  const attIcon = (f) => (f.kind === 'photo' ? `<img src="${f.url}" alt="">` : `<span class="ms-fi">${icon(f.kind === 'catalogue' ? 'shop-2' : 'document-text', 20)}</span>`);
  const wasComp = msComp; msComp = (cur, draft) => { let h = wasComp(cur, draft); const list = S.msAtt ?? []; const open = S.menu === 'att';
    h = h.replace('<span class="ms-plus">+</span>', `<span class="ms-pw"><button class="ms-plus" data-act="msPlus" aria-label="Add a photo, document or your catalogue" aria-haspopup="menu" aria-expanded="${open}">${icon('add', 20)}</button>${open ? `<div class="pop cmenu ms-menu ms-attm" role="menu">${[['photo', 'gallery', 'Photo'], ['doc', 'document-text', 'Document'], ['catalogue', 'shop-2', 'Your catalogue']].map(([k, i, l]) => `<button class="crw" role="menuitem" data-act="msAttach" data-v="${k}">${icon(i, 18)}${l}</button>`).join('')}</div>` : ''}</span>`);
    return list.length && h.includes('ms-plus') ? `<div class="ms-tray" aria-label="Ready to send">${list.map((f, i) => `<div class="ms-att">${attIcon(f)}<div><b>${esc(f.name)}</b><span>${f.sub}</span></div><button class="ibtn gi" data-act="msAttX" data-v="${i}" aria-label="Remove ${esc(f.name)}">${I('x', 16)}</button></div>`).join('')}</div>${h}` : h; };
  const wasVoice = vbub; vbub = (v, inc, t) => { const f = v.f; if (!f) return wasVoice(v, inc, t);
    if (f.kind === 'note') return `<div class="ms-line"><div class="ms-bub ms-inb"><p>${esc(f.x)}</p><span>${t}</span></div></div>`;
    if (f.kind === 'theirs') return `<div class="ms-line"><div class="ms-bub ms-inb ms-fb"><div class="ms-cat">${f.ph.map((k) => `<i style="background-image:url(${IMG[k]})"></i>`).join('')}</div><div class="ms-doc"><div><b>${f.name}</b><span>${f.sub}</span></div><span class="dh-bs" role="button" data-act="bizOpen" data-v="${f.biz}" aria-label="View ${f.name}">View</span></div><span>${t}</span></div></div>`;
    const body = f.kind === 'photo' ? `<img class="ms-pic" src="${f.url}" alt="${esc(f.name)}">` : f.kind === 'catalogue' ? `<div class="ms-cat">${pics(f).map((p) => `<i style="background-image:url(${p})"></i>`).join('')}</div><div class="ms-doc"><div><b>${f.name}</b><span>${f.to ? sees(f.to) : f.sub}</span></div><span class="dh-bs" role="button" data-act="go" data-v="mybiz">View</span></div>` : `<div class="ms-doc">${attIcon(f)}<div><b>${esc(f.name)}</b><span>${f.sub}</span></div></div>`;
    return `<div class="ms-line ms-mine"><div class="ms-bub ms-outb ms-fb">${body}<span>${t}</span></div></div>`; };
  const wasMsgs = VIEW.messages; VIEW.messages = () => top(wasMsgs(), [HOME, ['My network', 'go', 'network'], ['Messages']]).replace(/You: Voice message · NaN:NaN/g, 'You: Sent an attachment').replace(/You: Voice message · -1:-1/g, 'You: Shared your catalogue').replace(/You: Voice message · -1:-2/g, 'Shared their catalogue').replace('You’re connected · Today', (LONE[S.msSel] || 'You’re connected') + ' · Today'); // the list only knows voice notes
  const attach = (f) => { S.msAtt = [...(S.msAtt ?? []), ...f]; render(); msAfter(true); };
  const wasSel = A.msSel; const wasSend = A.msSend;
  Object.assign(A, {
    msPlus() { S.menu = S.menu === 'att' ? null : 'att'; render(); document.querySelector(S.menu ? '.ms-attm .crw' : '.ms-plus')?.focus({ preventScroll: true }); },
    msAttach(k) { S.menu = null; render(); if (k === 'catalogue') { attach([catalogue()]); return; } const photo = k === 'photo';
      choose(photo ? 'image/png,image/jpeg' : '.pdf,.doc,.docx,.xls,.xlsx', true, (list) => { const ok = fits(list, photo ? /\.(png|jpe?g)$/i : /\.(pdf|docx?|xlsx?)$/i, photo ? 'JPG or PNG' : 'PDF, Word or Excel file'); if (ok.length) attach(ok.map((f) => ({ kind: k, name: f.name, sub: mb(f.size), url: photo ? URL.createObjectURL(f) : '' }))); else render(); }); },
    msAttX(v) { S.msAtt = S.msAtt.filter((_, i) => i !== +v); render(); msAfter(true); },
    msSel(v) { if (v !== (S.msSel ?? 'aarav')) S.msAtt = []; wasSel(v); },
    msSend() { const list = S.msAtt ?? []; if (list.length) { const sel = S.msSel ?? 'aarav'; const o = { ...(S.msOut ?? {}) }; o[sel] = [...(o[sel] || []), ...list.map((f, i) => ({ v: { id: `a${Date.now()}${i}`, dur: NaN, f }, t: 'Just now' }))]; S.msOut = o; S.msAtt = []; if (!(document.getElementById('msIn')?.value || '').trim()) { render(); msAfter(true); return; } } wasSend(); },
  });

  /* ---------- Asking for a catalogue (24 Dec, reworked the same day) ----------
     Asking: a short dialog says what you need (Faire, Fiverr), so the owner has a reason to answer.
     Answering: the owner reads that, picks the products to show, and can change or stop it later (Wrike, Semrush: "Shared with").
     After: a shared product opens, and asks for a quote. If they decline, you are told, and shown who else sells it.
     A request is { st: 'sent' | 'shared' | 'no', need, qty }. The business's page, its cards, My network → Sent and Messages
     all read the same S.catReq; the businesses that have yours are in S.catOut. */
  MS_CONVS.filter((c) => c.n === 'Sangam Cotspin').forEach((c) => { c.n = 'Sagar Yarns'; c.i = 'SY'; }); // you aren't connected with Sangam yet, so there is no old chat
  // the one asking for yours isn't a connection (Shreeji Uniforms, there before, already is one and sees it)
  Object.assign(NW_REQ.find((r) => r.type === 'catalogue'), { n: 'Vidya Uniforms', s: 'School uniforms · Nashik', i: 'VU', img: null, rk: 's', note: '“We need cotton poplin for school uniforms, about 2,000 m a month.”' });
  // sample photos that show the product: these were cardboard boxes and sewing thread
  [['Cotton poplin 60s', 'f2'], ['Uniform check shirting', 'shirts'], ['Cambric 40s', 'srTwill'], ['Grey cotton fabric', 'hSa1'], ['Printed rayon', 'rolls']].forEach(([n, ph]) => { const p = PF_PRODS.find((x) => x[1] === n); if (p) { p[0] = ph; if (n === 'Cotton poplin 60s') { p[5] ??= ''; p[6] = ['f1', 'shirts']; } } });
  const YARN = ['g_yarn', 'jSpool', 'jTeal'];
  SR_BIZ.filter((c) => /yarn/i.test(c.f[2]) && c.ph).forEach((c) => { c.ph = [...YARN, 'hSa1']; }); // yarn makers showed carrier bags and food boxes
  const LONE = {}; // chats that only exist because a catalogue was shared
  const ON_REQ = ['sangam-cotspin']; // its card says "Catalogue on request"; the others are private accounts
  const reqOf = (k) => (S.catReq ?? {})[k] || {};
  const catOf = (k) => reqOf(k).st;
  const setCat = (k, st, o = {}) => { S.catReq = { ...(S.catReq ?? {}), [k]: { ...reqOf(k), ...o, st } }; };
  const bizOf = (k) => { if (!BIZ[k]) { hubPage(false); SR_BIZ.forEach(bizReg); } const b = BIZ[k]; if (b && /spinners|cotspin/i.test(b.n)) { if (Array.isArray(b.ph)) b.ph = YARN; else if (b.cov) b.cov = YARN; } return b; };
  const pageOf = (k) => (k === 'sundar' ? BP_SUNDAR : bpFrom(k, bizOf(k)));
  const low = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const wants = (r) => esc([low(r.need || ''), r.qty].filter(Boolean).join(', '));
  const nProds = (n) => `${n} product${n === 1 ? '' : 's'}`;
  const tell = (text, act, v) => { toast(`${text} <button class="link" data-act="${act}" data-v="${esc(plain(v))}">View</button>`); clearTimeout(tt); tt = setTimeout(() => { S.toast = null; render(); }, 5000); };
  const chatOf = (n, why, who = {}) => { let c = MS_CONVS.find((x) => plain(x.n) === plain(n));
    if (!c) { const b = Object.values(BIZ).find((x) => plain(x.n) === plain(n)) || who; c = { id: `c-${plain(n).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, n: plain(n), img: b.img, i: b.i, s: '', t: 'Now', fresh: 1 }; MS_CONVS.unshift(c); LONE[c.id] = why; }
    MS_CONVS.unshift(...MS_CONVS.splice(MS_CONVS.indexOf(c), 1)); S.msGone = (S.msGone ?? []).filter((x) => x !== c.id); return c; };
  const post = (c, f, dur) => { const o = { ...(S.msOut ?? {}) }; o[c.id] = [...(o[c.id] || []), { v: { id: `k${Date.now()}${(o[c.id] || []).length}`, dur, f }, t: 'Just now' }]; S.msOut = o; };
  const say = (c, x, theirs) => { S.msOut = { ...(S.msOut ?? {}), [c.id]: [...(S.msOut?.[c.id] || []), theirs ? { v: { id: `n${Date.now()}`, dur: -2, f: { kind: 'note', x } }, t: 'Just now' } : x] }; };
  const ownList = () => PF_PRODS.filter((_, i) => visNow()[i]); // hidden products stay hidden here too

  /* the dialogs: ask, share, who has it, one product */
  const shut = (sel) => { S.catDlg = null; render(); if (sel) document.querySelector(sel)?.focus({ preventScroll: true }); };
  const openDlg = (d) => { S.menu = null; S.toast = null; const a = document.activeElement?.closest?.('[data-act]'); d.scr = S.screen; d.back = a ? `[data-act="${a.dataset.act}"][data-v="${CSS.escape(a.dataset.v || '')}"]` : ''; S.catDlg = d; render(); (document.querySelector('.cat-d .in') || document.querySelector('.cat-d input') || document.querySelector('.cat-d .qt-act .dh-bs') || document.querySelector('.cat-d .qt-x'))?.focus({ preventScroll: true, focusVisible: false }); };
  const whoRow = (c, sub, end = '') => `<div class="cat-who">${nwAv(c, c.rk || c.b || c.t ? nwRank(c.rk || { ex: 'g', mod: 's', weak: 'b' }[c.b || c.t] || 's') : '')}<div><b>${c.n}</b><span>${sub}</span></div>${end}</div>`;
  const frame = (title, body, foot, wide) => `<div class="scrim qt-scrim"><div class="modal qt cat-d${wide ? ' cat-d--w' : ''}" role="dialog" aria-modal="true" aria-labelledby="catT"><div class="qt-hd"><b id="catT">${title}</b><button type="button" class="qt-x" data-act="catX" aria-label="Close">${I('x', 18)}</button></div>${body}${foot ? `<div class="qt-act">${foot}</div>` : ''}</div></div>`;
  const cBtn = (label, act = 'catX', v = '') => `<button type="button" class="dh-bs" data-act="${act}" data-v="${v}">${label}</button>`;
  const field = (id, label, v, hint, bad) => `<label class="cfm__f"><span>${label}</span><input class="in" id="${id}" value="${esc(v || '')}" placeholder="${hint}" maxlength="80" autocomplete="off"${bad ? ' aria-invalid="true"' : ''}>${bad ? `<small class="cfm__bad" role="alert">${bad}</small>` : ''}</label>`;
  const ofs = (n) => (/s$/i.test(n) ? `${n}’` : `${n}’s`); // Megha Spinners’ catalogue, Sangam Cotspin’s catalogue
  // what people buy in this line of work, with a photo only where it shows the real thing. Never read from the locked catalogue (24 Dec)
  const HUB = '../../screens/discovery-hub/img/p/', LOAN = '../../screens/loan-application/img/sub/';
  const sugg = (trade) => (/yarn/i.test(trade) && !/viscose/i.test(trade) ? [['Cotton yarn, 30s', IMG.g_yarn], ['Cotton yarn, 40s', IMG.g_yarn, 'close'], ['Dyed cotton yarn', `${HUB}52.jpg`], ['Dyed blended yarn', `${LOAN}photo-textile.jpg`], ['Multi-ply cotton yarn', `${HUB}13.jpg`], ['Sewing thread', IMG.f3]]
    : /dye|print/i.test(trade) ? [['Fabric dyeing', IMG.f2], ['Yarn dyeing', `${HUB}52.jpg`], ['Block printing', `${LOAN}photo-rjmsme.jpg`], ['Printed cotton', IMG.rolls], ['Dyed fabric rolls', IMG.f1], ['Fabric finishing', IMG.srTwill]]
    : bpGuess(trade).map(([n]) => [n]));
  const parts = (t) => t.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const sgFits = (n, need) => { const w = parts(need); return w.every((x) => parts(n).some((y) => y.startsWith(x))); };
  // [chosen, faded] for each name: once some match what is typed, the others fade; with one chosen, or none matching, nothing does
  const sgMarks = (names, need) => { const t = need.trim().toLowerCase(); const on = names.map((n) => n.toLowerCase() === t); const hit = names.map((n) => sgFits(n, need)); const fade = !on.includes(true) && hit.includes(true); return names.map((n, i) => [on[i], fade && !hit[i]]); };
  const sgState = (d) => { const all = [...document.querySelectorAll('.cat-sg button')]; sgMarks(all.map((b) => b.dataset.v), d.need).forEach(([on, off], i) => { all[i].setAttribute('aria-pressed', on); all[i].classList.toggle('is-off', off); }); };
  const DLG = {
    ask(d) { const c = bizOf(d.k); const sg = sugg(c.f[2]); const mk = sgMarks(sg.map(([n]) => n), d.need); return frame(`Request ${ofs(c.n)} catalogue`, `<div class="cfm">${field('catNeed', 'What are you looking for?', d.need, `For example, ${low(sg[0][0]).replace(',', '')}`, d.bad)}
      <div class="cat-sgs"><span id="catSg">Common in ${low(c.f[2])}</span><div class="cat-sg" role="group" aria-labelledby="catSg">${sg.map(([n, ph, cls], i) => `<button type="button"${mk[i][1] ? ' class="is-off"' : ''} aria-pressed="${mk[i][0]}" data-act="catPick" data-v="${esc(n)}">${ph ? `<i class="${cls || ''}" style="background-image:url(${ph})"></i>` : ''}<span>${n}</span>${I('check', 18)}</button>`).join('')}</div></div>
      ${field('catQty', 'How much do you need? (optional)', d.qty, `For example, 500 ${/dye|print/i.test(c.f[2]) ? 'm' : 'kg'} a month`)}</div>
      <p class="qt-p">They’ll see your business profile with this request.</p>`, `${cBtn('Cancel')}<button type="button" class="dh-bp" data-act="catSend">Send request</button>`, 1); },
    share(d) { const n = d.on.length; const list = ownList(); const all = n === list.length; const r = d.who; // photos to pick from, as Monarch and Squarespace do (24 Dec)
      return frame(d.edit ? `What ${r.n} sees` : `Share your catalogue with ${r.n}`, `${r.note && !d.edit ? `<p class="cat-note">${r.note}</p>` : ''}
      <div class="cat-pick"><div class="cat-ph"><b>Choose what they see</b><button type="button" class="link" data-act="catAll">${all ? 'Clear all' : 'Select all'}</button></div>
      <div class="cat-list">${list.map((p) => `<label class="sr-ck cat-it"><input type="checkbox" data-cat-on="${esc(plain(p[1]))}"${d.on.includes(plain(p[1])) ? ' checked' : ''}><span class="cat-th"${p[0] ? ` style="background-image:url(${IMG[p[0]]})"` : ''}>${p[0] ? '' : 'No photo'}</span><i>${I('check', 14)}</i><span class="cat-tx"><b>${p[1]}</b><small>Minimum order ${p[3]}</small></span></label>`).join('')}</div></div>`,
      `${cBtn('Cancel')}<button type="button" class="${n ? 'dh-bp' : 'st-dis'}" data-act="catShare" aria-disabled="${!n}">${d.edit ? 'Save' : n ? `Share ${nProds(n)}` : 'Choose a product'}</button>`, 1); },
    who() { const list = S.catOut ?? []; const v = S.vis.catalogue;
      return frame('Who has your catalogue', `<div class="cat-out">${list.map((r) => whoRow(r, `${nProds(r.items.length)} · Shared today`, `${cBtn('Change', 'catEdit', r.id)}${cBtn('Stop sharing', 'catStop', r.id)}`)).join('')}</div>
      <p class="qt-p">${v === 'public' ? 'Everyone on Discovery Hub can see your catalogue too.' : v === 'none' ? 'No one else can see it.' : 'Your connections can always see it.'} <button type="button" class="link" data-act="stOpen" data-v="privacy">Privacy and visibility</button></p>`, '', 1); },
    prod(d) { const p = pageOf(d.k); const x = p.catalogue.items.find((i) => i[1] === d.n); const can = catOf(d.k) === 'shared' || p.st === 'conn'; const [hsn, moq] = x[2].split(' · ');
      const sent = p.st === 'sent' || !!(S.bpSent ?? {})[d.k];
      return frame(x[1], `<span class="cat-img" style="background-image:url(${IMG[x[0]]})" role="img" aria-label="${esc(x[1])}"></span><dl class="cat-dl"><div><dt>Minimum order</dt><dd>${moq.replace('Minimum order ', '')}</dd></div><div><dt>${/^HSN/.test(hsn) ? 'HSN code' : 'Type'}</dt><dd>${hsn.replace('HSN ', '')}</dd></div><div><dt>Sold by</dt><dd>${p.name}</dd></div></dl>
      ${can ? `<div class="cfm">${field('catQty', 'How much do you need? (optional)', d.qty, 'For example, 500 kg a month')}</div>` : `<p class="qt-p">${sent ? `You can ask for a quote once ${p.name} accepts your request.` : `Connect with ${p.name} to ask for a quote.`}</p>`}`,
      `${cBtn(can || !sent ? 'Cancel' : 'Close')}${can ? '<button type="button" class="dh-bp" data-act="catQuote">Ask for quote</button>' : sent ? '' : '<button type="button" class="dh-bp" data-act="catConn">Connect</button>'}`); },
  };
  const wasDlg = certDlg; certDlg = () => { if (S.catDlg && S.catDlg.scr !== S.screen) S.catDlg = null; return wasDlg() + (S.catDlg ? DLG[S.catDlg.t](S.catDlg) : ''); };
  document.addEventListener('input', (e) => { const d = S.catDlg; if (!d) return; const { id } = e.target;
    if (id === 'catQty') d.qty = e.target.value;
    if (id === 'catNeed') { d.need = e.target.value; if (d.bad) { d.bad = null; e.target.removeAttribute('aria-invalid'); e.target.parentNode.querySelector('.cfm__bad')?.remove(); } sgState(d); }
    const n = e.target.dataset?.catOn; if (n) { d.on = e.target.checked ? [...d.on, n] : d.on.filter((x) => x !== n); const y = document.querySelector('.cat-list').scrollTop; render(); document.querySelector('.cat-list').scrollTop = y; document.querySelector(`[data-cat-on="${CSS.escape(n)}"]`)?.focus({ preventScroll: true, focusVisible: false }); } });
  document.addEventListener('keydown', (e) => { if (!S.catDlg) return; const stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (e.key === 'Escape') { stop(); A.catX(); return; }
    if (e.key === 'Enter' && e.target.matches?.('.cat-d .in') && !e.isComposing) { stop(); document.querySelector('.cat-d .qt-act .dh-bp')?.click(); return; }
    if (e.key !== 'Tab') return; const els = [...document.querySelectorAll('.cat-d :is(button, input)')]; const at = els.indexOf(document.activeElement);
    if (e.shiftKey ? at <= 0 : at === els.length - 1 || at < 0) { stop(); els.at(e.shiftKey ? -1 : 0).focus(); } }, true);
  document.addEventListener('pointerdown', (e) => { if (S.catDlg && e.target.matches?.('.scrim')) A.catX(); });

  /* a business's page: the locked part says where the request stands; the products open */
  const wasPage = bpPage; bpPage = (d) => { const st = catOf(d.id); const r = reqOf(d.id); const open = d.priv && (st === 'shared' || d.st === 'conn');
    let h = wasPage(open ? { ...d, priv: false } : d).replace(/<button class="crw" role="menuitem"[^>]*>(?:(?!<\/button>)[\s\S])*?(?:Request catalogue|Catalogue requested)<\/button>/, '')
      .replace(/<div class="bp-prod">(<i [^>]*><\/i><div class="bp-t"><b>)(.*?)<\/b>/g, (_, a, n) => `<div class="bp-prod" role="button" aria-label="${n}" data-act="catProd" data-v="${d.id}|${n}">${a}${n}</b>`);
    if (open && st === 'shared') return h.replace('<h2>Catalogue</h2>', '<h2>Catalogue</h2><span class="nw-st">Shared with you</span>');
    if (!d.priv || open) return h;
    const [ic, t, p, btn] = st === 'sent' ? ['clock-circle', 'Catalogue requested', `${r.need ? `You asked for ${wants(r)}. ` : ''}We’ll tell you when they reply.`, ['catBack', 'Withdraw request']]
      : st === 'no' ? ['shop-2', 'They didn’t share it this time', `Other sellers may have ${r.need ? wants({ need: r.need }) : low(bizOf(d.id).f[2])}.`, ['catElse', 'See other sellers']]
      : ['lock-keyhole', ON_REQ.includes(d.id) ? 'Catalogue on request' : 'Catalogue is private', `Tell ${d.name} what you need, and they can share it with you.`, ['catAsk', 'Request catalogue']];
    return h.replace(/<div class="hb-empty bp-emp">[\s\S]*?<\/div>/, `<div class="hb-empty bp-emp cat-ask">${icon(ic, 24)}<b>${t}</b><span>${p}</span><button type="button" class="dh-bs" data-act="${btn[0]}" data-v="${d.id}">${btn[1]}</button></div>`); };

  // cards: the lock says where the request stands, and goes once the catalogue is shared
  const cardCat = (h) => h.replace(/<article [\s\S]*?<\/article>/g, (a) => { const k = a.match(/data-act="bizOpen" data-v="([^"]+)"/)?.[1]; const st = catOf(k);
    if (ON_REQ.includes(k)) a = a.replace('Private account', 'Catalogue on request');
    if (st === 'sent') return a.replace(/Private account|Catalogue on request/, 'Catalogue requested');
    return st === 'shared' ? a.replace(/<span class="(?:dh-glass|dh-dim)">[\s\S]*?<\/span>/, '').replace(/ (?:dh-priv|sr-priv)"/, '"').replace('class="dh-ph dh-bl"', 'class="dh-ph"') : a; });
  ['repeat', 'search'].forEach((k) => { const was = VIEW[k]; VIEW[k] = () => { bizOf('sangam-cotspin'); bizOf('megha-spinners'); return cardCat(was()); }; });

  const wasSent = VIEW.network; VIEW.network = () => { bizOf(''); let h = wasSent(); const mine = Object.keys(S.catReq ?? {}).filter((k) => catOf(k) === 'sent' && BIZ[k]); if (!mine.length) return h;
    h = h.replace(/(data-v="sent" data-c=")(\d+)/, (_, a, n) => a + (+n + mine.length)); if (S.nwSeg !== 'sent') return h;
    const rows = mine.map((k) => { const c = BIZ[k]; const r = reqOf(k); return `<div class="nw-row nw-open" data-act="bizOpen" data-v="${k}" data-n="${plain(c.n).toLowerCase()}">${nwAv(c, nwRank({ ex: 'g', mod: 's', weak: 'b' }[c.b || c.t] || 's'))}<div class="nw-tx"><b>${c.n}</b><span>${r.need ? `You asked for ${wants(r)}` : `${c.f[2]} · ${c.loc.split(',')[0]}`}</span></div><span class="nw-st">Catalogue request</span><span class="dh-bs nw-msg" role="button" data-act="catBack" data-v="${k}" aria-label="Withdraw the catalogue request to ${c.n}">Withdraw</span></div>`; }).join('');
    return h.replace(/<div class="nw-list[^"]*">/, (m) => m + rows).replace(/(<div id="nwEmpty" class="hb-empty nw-emp")>/, '$1 hidden>'); };
  // My business: who has it, beside Add product, once someone does
  const wasOwn = VIEW.mybiz; VIEW.mybiz = () => { const n = (S.catOut ?? []).length; const h = wasOwn(); return n ? h.replace(stAdd('Add product', 'pmAdd'), (b) => `<span class="cat-hd"><button type="button" class="dh-bs" data-act="catWho">Shared with ${n} business${n > 1 ? 'es' : ''}</button>${b}</span>`) : h; };

  const wasDock = nwDock; nwDock = () => wasDock().replace(/<em>\d+<\/em>/, () => { const n = 3 + NW_MSGS.filter((m) => m.cat && m.u).length; return `<em>${n}</em>`; });
  const wasOpen = A.openChat; const wasPick = A.msSel; const seen1 = (n) => NW_MSGS.forEach((m) => { if (m.cat && plain(m.n) === plain(n)) m.u = 0; });
  Object.assign(A, {
    catX() { shut(S.catDlg?.back); },
    catAsk(k) { bizOf(k); openDlg({ t: 'ask', k, need: S.bpFrom === 'search' && query() ? query().charAt(0).toUpperCase() + query().slice(1) : '', qty: '' }); }, // from search, it starts with what you searched for
    catPick(v) { const d = S.catDlg; d.need = d.need === v ? '' : v; d.bad = null; render(); document.querySelector(`.cat-sg [data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true, focusVisible: false }); }, // again takes it back
    catSend() { const d = S.catDlg; const need = d.need.trim(); if (!need) { d.bad = 'Tell them what you’re looking for'; render(); focusOn('catNeed'); return; }
      setCat(d.k, 'sent', { need, qty: (d.qty || '').trim() }); S.catDlg = null; tell('Request sent', 'catSent', d.k); render(); document.querySelector('.cat-ask button')?.focus({ preventScroll: true }); },
    catSent() { S.toast = null; S.nwSeg = 'sent'; go('network'); },
    catBack(k) { setCat(k, ''); toast(`Catalogue request to ${bizOf(k).n} withdrawn`, () => setCat(k, 'sent')); render(); document.querySelector('.cat-ask button')?.focus({ preventScroll: true }); },
    catElse(k) { S.toast = null; const need = (reqOf(k).need || '').replace(/[,(]?\s*\d.*$/, '').trim(); const trade = bizOf(k).f[2].split(' ').at(-1); lookUp(need && found(need).some((c) => plain(c.n) !== plain(BIZ[k].n)) ? need : trade); },
    catOpen(k) { S.toast = null; A.bizOpen(k); },
    // their answer (presenter panel): the page opens up and it arrives in Messages, or you are told they said no
    catGot(k) { const b = bizOf(k); const r = reqOf(k); setCat(k, 'shared'); const d = bpFrom(k, b); const n = plain(b.n); const c = chatOf(n, 'You asked for their catalogue');
      if (!(S.msOut?.[c.id] || []).some((m) => m.v?.f?.kind === 'theirs')) { if (r.need) say(c, `Hi, we’re looking for ${[low(r.need), r.qty].filter(Boolean).join(', ')}. Could you share your catalogue?`); post(c, { kind: 'theirs', biz: k, name: `${b.n} catalogue`, sub: nProds(d.catalogue.items.length), ph: d.catalogue.items.map((i) => i[0]) }, -2); }
      c.u = 1; S.msRead = { ...(S.msRead ?? {}), [c.id]: 0 };
      const at = NW_MSGS.findIndex((m) => plain(m.n) === n); if (at >= 0) NW_MSGS.splice(at, 1); NW_MSGS.unshift({ n: b.n, m: 'Shared their catalogue', t: 'Now', u: 1, i: b.i, img: b.img, cat: 1 });
      tell(`${b.n} shared their catalogue`, 'openChat', n); render(); },
    catNo(k) { const b = bizOf(k); setCat(k, 'no'); if (S.screen !== 'biz' || S.bpCur !== k) tell(`${b.n} didn’t share their catalogue`, 'catOpen', k); render(); }, // on their page, the page says it
    // yours: choose what they see, then change it or stop
    catShare() { const d = S.catDlg; if (!d.on.length) return; const items = ownList().map((p) => plain(p[1])).filter((n) => d.on.includes(n)); const r = d.who; S.catDlg = null;
      if (d.edit) { S.catOut = S.catOut.map((x) => (x.id === r.id ? { ...x, items } : x)); openDlg({ t: 'who' }); toast(`${r.n} now sees ${nProds(items.length)}`); render(); return; }
      S.nwGone = [...(S.nwGone ?? []), r.id]; S.catOut = [...(S.catOut ?? []).filter((x) => x.id !== r.id), { ...r, items }];
      const c = chatOf(r.n, 'They asked for your catalogue', r); if (r.note) say(c, r.note.replace(/[“”]/g, ''), 1); post(c, { ...catalogue(), to: r.id }, -1); tell(`Catalogue shared with ${r.n}`, 'openChat', r.n); render(); },
    catAll() { const d = S.catDlg; const all = ownList().map((p) => plain(p[1])); d.on = d.on.length === all.length ? [] : all; render(); document.querySelector('[data-act="catAll"]')?.focus({ preventScroll: true, focusVisible: false }); },
    catWho() { openDlg({ t: 'who' }); },
    catEdit(id) { const r = S.catOut.find((x) => x.id === id); openDlg({ t: 'share', who: r, on: [...r.items], edit: 1 }); },
    catStop(id) { const was = S.catOut; const r = was.find((x) => x.id === id); S.catOut = was.filter((x) => x.id !== id); if (!S.catOut.length) S.catDlg = null; toast(`${r.n} can’t see your catalogue any more`, () => { S.catOut = was; }); render(); },
    // a product: ask for a quote on that one
    catProd(v) { const [k, n] = v.split('|'); const p = pageOf(k).catalogue.items.find((i) => plain(i[1]) === plain(n)); openDlg({ t: 'prod', k, n: p[1], qty: plain(reqOf(k).need || '') === plain(p[1]) ? reqOf(k).qty : '' }); },
    catQuote() { const d = S.catDlg; S.catDlg = null; const q = (d.qty || '').trim(); A.openChat(pageOf(d.k).name, `Hi, could you share a quote for ${low(plain(d.n))}? ${q ? `We need ${q}, delivered to Surat.` : 'We’d need it delivered to Surat.'}`); },
    catConn() { const { k } = S.catDlg; S.catDlg = null; A.bpConnect(k); render(); },
    openChat(v, draft) { /* a click passes the button second */ seen1(v); S.toast = null; wasOpen(v, typeof draft === 'string' ? draft : ''); msAfter(); },
    msSel(v) { seen1(MS_CONVS.find((c) => c.id === v)?.n ?? ''); wasPick(v); },
  });
  const askedMine = (id) => openDlg({ t: 'share', who: NW_REQ.find((x) => x.id === id), on: ownList().map((p) => plain(p[1])) });
  // the presenter panel's steps
  window.catStep = (n) => { const k = ON_REQ[0]; const mine = NW_REQ.find((r) => r.type === 'catalogue'); const eg = { need: 'Cotton yarn, 40s', qty: '500 kg a month' }; bizOf(k); S.toast = null; S.catDlg = null;
    if (n === 'catMine') { S.nwGone = (S.nwGone ?? []).filter((x) => x !== mine.id); S.nwSeg = 'req'; go('network'); return; }
    if (n === 'catWho') { if (!(S.catOut ?? []).length) S.catOut = [{ ...mine, items: ownList().slice(0, 3).map((p) => plain(p[1])) }]; S.nwGone = [...(S.nwGone ?? []), mine.id]; go('mybiz'); A.catWho(); return; }
    if (n === 'catAsk') setCat(k, '', { need: '', qty: '' }); else setCat(k, 'sent', eg);
    if (n === 'catSent') { S.nwSeg = 'sent'; go('network'); return; }
    A.bizOpen(k); if (n === 'catGot') A.catGot(k); if (n === 'catNo') A.catNo(k); };

  readContacts(); readCerts(); showCerts();
})();
