// OPL's round of 23 Dec on Discovery Hub, desktop, in Clearer sizes only. Not a module: app.js runs this text inside the
// prototype (window.oplRun, ports/discovery-desktop/index.html), so S, A, VIEW, IMG, I, render and toast are the prototype's own.
// The version without Clearer sizes never loads it.
//   Contacts: edit and delete each person; who can see them is Everyone, Connections or No one
//   About your business: reads as text, with Edit; Save and Cancel while you write
//   Certificates: the files you choose really upload, with progress; Edit and Delete beside each
//   Messages: + attaches a photo, a document or your catalogue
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
  const openForm = (i) => { S.cOpen = i; S.cbad = null; S.cdraft = i === 'new' ? {} : { ...S.contacts[i] }; render(); focusOn('cn', i !== 'new'); };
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

  /* ---------- About your business ---------- */
  const ABOUT_NEW = ABOUT_AI.replace('2017', fact.Incorporated.slice(-4));
  const aboutCard = () => { const on = S.abEd;
    return `<section class="card sec" id="sec-about" data-sec><div class="sgr"><div class="sech"><h3>About your business</h3>${on ? '' : `<button class="btnS sm" data-act="abEdit" aria-label="${S.about ? 'Edit' : 'Add'} about your business">${S.about ? 'Edit' : 'Add'}</button>`}</div>
      ${on ? `<div class="ta ${S.listening ? 'rec' : ''}"><textarea id="about" data-in="about" maxlength="300" aria-label="About your business" placeholder="What you make, where, and who you sell to">${esc(S.about)}</textarea>
        <div class="ft"><span id="cc">${S.listening ? `<span class="lis"><span class="wave">${[0, 1, 2, 3, 4, 5].map((i) => `<i style="animation-delay:${i * 0.12}s"></i>`).join('')}</span>Listening. Speak in any language.</span>` : `${S.about.length} / 300`}</span><span class="ftr"><button class="aiw tonal" data-act="aiWrite">${AIG}Write with AI Mitra</button><button class="mic ${S.listening ? 'rec' : ''}" data-act="mic" aria-label="${S.listening ? 'Stop listening' : 'Speak instead of typing'}">${I(S.listening ? 'stop' : 'mic', 16)}</button></span></div></div>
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
  certDlg = () => { const x = S.certs[S.certEd]; if (!['s1', 'mybizEdit'].includes(S.screen) || S.certEd == null || !x) return ''; const nw = S.certNew;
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
  const wasSearch = VIEW.search; VIEW.search = () => top(wasSearch(), [HOME, ...step(S.srFrom), ['Search results']]);
  const wasBiz = bpPage; bpPage = (d) => wasBiz(d).replace(/<div class="bp-back"[\s\S]*?<\/div>/, () => crumbs([HOME, ...step(S.bpFrom), [d.name]]));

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
    nwAccept(v) { const r = NW_REQ.find((x) => x.id === v); const was = S.nwGone ?? []; S.nwGone = [...was, v]; let row = null;
      if (!NW_CONN.some((c) => plain(c.n) === plain(r.n))) { row = { n: r.n, s: r.s, t: 'Connected just now', img: r.img, i: r.i, bg: r.bg, rk: r.rk }; NW_CONN.unshift(row); }
      if (r.type === 'message') { A.openChat(r.n); return; }
      toast(r.type === 'catalogue' ? `Catalogue shared with ${r.n}` : r.type === 'bmr' ? `BMR shared with ${r.n}` : `Connected with ${r.n}`, row ? () => { S.nwGone = was; NW_CONN.splice(NW_CONN.indexOf(row), 1); } : null); render(); },
  });

  /* ---------- Messages: the + button ---------- */
  const catalogue = () => ({ kind: 'catalogue', name: 'Ratan Fabrics catalogue', sub: `${PF_PRODS.length} products` });
  const pics = PF_PRODS.map((p) => IMG[p[0]]).filter(Boolean).slice(0, 3);
  const attIcon = (f) => (f.kind === 'photo' ? `<img src="${f.url}" alt="">` : `<span class="ms-fi">${icon(f.kind === 'catalogue' ? 'shop-2' : 'document-text', 20)}</span>`);
  const wasComp = msComp; msComp = (cur, draft) => { let h = wasComp(cur, draft); const list = S.msAtt ?? []; const open = S.menu === 'att';
    h = h.replace('<span class="ms-plus">+</span>', `<span class="ms-pw"><button class="ms-plus" data-act="msPlus" aria-label="Add a photo, document or your catalogue" aria-haspopup="menu" aria-expanded="${open}">${icon('add', 20)}</button>${open ? `<div class="pop cmenu ms-menu ms-attm" role="menu">${[['photo', 'gallery', 'Photo'], ['doc', 'document-text', 'Document'], ['catalogue', 'shop-2', 'Your catalogue']].map(([k, i, l]) => `<button class="crw" role="menuitem" data-act="msAttach" data-v="${k}">${icon(i, 18)}${l}</button>`).join('')}</div>` : ''}</span>`);
    return list.length && h.includes('ms-plus') ? `<div class="ms-tray" aria-label="Ready to send">${list.map((f, i) => `<div class="ms-att">${attIcon(f)}<div><b>${esc(f.name)}</b><span>${f.sub}</span></div><button class="ibtn gi" data-act="msAttX" data-v="${i}" aria-label="Remove ${esc(f.name)}">${I('x', 16)}</button></div>`).join('')}</div>${h}` : h; };
  const wasVoice = vbub; vbub = (v, inc, t) => { const f = v.f; if (!f) return wasVoice(v, inc, t);
    const body = f.kind === 'photo' ? `<img class="ms-pic" src="${f.url}" alt="${esc(f.name)}">` : f.kind === 'catalogue' ? `<div class="ms-cat">${pics.map((p) => `<i style="background-image:url(${p})"></i>`).join('')}</div><div class="ms-doc"><div><b>${f.name}</b><span>${f.sub}</span></div><span class="dh-bs" role="button" data-act="go" data-v="mybiz">View</span></div>` : `<div class="ms-doc">${attIcon(f)}<div><b>${esc(f.name)}</b><span>${f.sub}</span></div></div>`;
    return `<div class="ms-line ms-mine"><div class="ms-bub ms-outb ms-fb">${body}<span>${t}</span></div></div>`; };
  const wasMsgs = VIEW.messages; VIEW.messages = () => top(wasMsgs(), [HOME, ['My network', 'go', 'network'], ['Messages']]).replace(/You: Voice message · NaN:NaN/g, 'You: Sent an attachment'); // the list only knows voice notes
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

  readContacts(); readCerts(); showCerts();
})();
