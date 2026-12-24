import { icon } from '../../js/icons.js';
import { healthScan } from './health.js?v=64';
import { rankRise } from './rise.js?v=64';

const EASE = 'cubic-bezier(.22,.8,.24,1)';

export function mitraFirst(k) {
  const { asset, ready, app, state, SAMPLE, RECORDS, REC_ICON, DETAILS, SNAGS, FAQ, digits, fmtPhone, maskPhone, UDYAM_RE, esc, mitraMark, agreeRow, appbar, reduced, syncHash, toHome, done, toast, GSTINS, GST_USER, ACCOUNTS, ITR_YEARS, STATEMENTS, ADDRS, maskGstin, TICK, LOGO, IMG, BADGE, dash } = k;
  let run = 0; let mode = ''; let timers = []; let ended = false; const health = healthScan({ reduced, IMG, BADGE, icon }); const rank = rankRise({ asset });
  const all = (s) => [...app.querySelectorAll(s)];
  const $ = (s) => all(s).pop() || null; // the newest one: finished steps stay in the page above it
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? Math.min(ms, 80) : ms));
  const zoomOf = (el) => el.currentCSSZoom || 1;
  const link = (label, act) => `<button type="button" class="mf-link" data-m="${act}">${label}</button>`;

  /* ---------------- Rows on the soft panel: ticks, one-of-many, files ---------------- */
  const oneLine = (a) => a.replace(/, [^,]+ (\d{6})$/, ' $1'); // the PIN code already says which state, so each address fits one line
  const row = (kind, i, on, lead, title, sub, end = '') => `<button type="button" class="mf-row" data-m="${kind}" data-i="${i}" role="${kind === 'addr' ? 'radio' : 'checkbox'}" aria-checked="${on}">${kind === 'addr' ? '<span class="mf-radio" aria-hidden="true"></span>' : `<span class="mf-tick" aria-hidden="true">${TICK}</span>`}${lead}<span class="mf-row__tx"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</span>${end}</button>`;
  const names = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0] || '');
  const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
  // Files: one panel that starts as the drop area and becomes the list
  const FILES = {
    itr: { list: () => state().aiFile, max: 3, more: 'Add another year', note: 'or drop JSON files here, up to 3 years', next: () => [0, 1, 2].filter((y) => !state().aiFile.some((f) => f.y === y)).slice(0, state().aiFile.length ? 1 : 2).map((y) => ({ y })), name: (f) => ITR_YEARS[f.y] },
    upload: { list: () => state().stm, max: 3, more: 'Add another account', note: 'or drop PDFs here, without a password', next: () => [0, 1, 2, 3].filter((x) => !state().stm.some((f) => f.k === x)).slice(0, state().stm.length ? 1 : 2).map((x) => ({ k: x })), name: (f) => STATEMENTS[f.k] },
  };
  const filesHtml = (s) => { const F = FILES[s]; const l = F.list();
    if (!l.length) return `<div class="mf-list mf-drop" data-drop>${icon('upload', 24)}<button type="button" class="mf-pick" data-m="add">Choose files</button><p>${F.note}</p></div>`;
    return `<div class="mf-list mf-files" data-drop>${l.map((f, i) => { const [t, n] = F.name(f); return `<div class="mf-row mf-file ${f.st === 1 ? 'is-up' : ''}">${icon('document-text', 20)}<span class="mf-row__tx"><b>${esc(t)}</b><span>${f.st === 1 ? 'Uploading' : esc(n)}</span></span>${f.st === 1 ? '<span class="spinner" aria-hidden="true"></span>' : `<button type="button" class="mf-x" data-m="rm" data-i="${i}" aria-label="Remove ${esc(t)}">${icon('trash-bin-minimalistic', 20)}</button>`}</div>`; }).join('')}
      ${l.length < F.max ? `<button type="button" class="mf-row mf-more" data-m="add">${icon('add-circle', 20)}${F.more}</button>` : ''}</div>`; };
  const howTo = (key, title, time = '') => `<button type="button" class="mf-how" data-m="how" data-k="${key}"><span class="mf-how__img"><img src="${IMG(`how-${key}`)}" alt=""><i class="mf-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="10" height="10"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></i></span><b>${title}${time ? `<span class="mf-how__t">${time}</span>` : ''}</b></button>`;
  const skipLink = (label = 'Skip for now') => link(label, 'skip');

  /* ---------------- What each step asks, and what the box is while it asks ---------------- */
  const STEPS = {
    phone: { q: ['What’s your mobile number?'], s: () => 'Use the one linked to your Udyam registration.',
      box: { mode: 'field', label: 'Mobile number', ph: '00000 00000', pre: '+91', type: 'tel' },
      value: () => state().phone, set: (v) => { state().phone = /[a-z?]/i.test(v) ? v : fmtPhone(v); return state().phone; },
      ok: () => digits(state().phone).length === 10, bad: 'Enter a 10-digit mobile number.',
      saved: [SAMPLE.phone, `+91 ${SAMPLE.phone}`, 'Saved on this device', 'phone'], under: () => agreeRow() },
    otp: { of: 'phone', code: 'otp', label: 'Enter the OTP sent to this number', busy: 'Signing you in' },
    consent: { q: ['Can I read these for your Bharat MSME Rank?'], s: () => '',
      body: () => `<ul class="mf-recs">${RECORDS.map(([r, t], i) => `<li style="--d:${i}">${icon(REC_ICON[r], 20)}${t}</li>`).join('')}</ul>`,
      box: { mode: 'go', label: 'Agree and continue' },
      under: () => `<p class="mf-note mf-note--safe">${icon('shield-check', 16)}<span>Your data is never shared without your consent.<br>We only read your records, never change them.</span></p>` },
    udyam: { q: ['What’s your Udyam number?'], s: () => '',
      box: { mode: 'field', label: 'Udyam registration number', ph: 'UDYAM-XX-00-0000000', type: 'text' },
      value: () => state().udyam, set: (v) => { state().udyam = udyamText(v); return state().udyam; },
      ok: () => UDYAM_RE.test(state().udyam), bad: 'That doesn’t look complete. It should read like UDYAM-GJ-22-0012345.',
      saved: [SAMPLE.udyam, SAMPLE.udyam, 'Ratan Fabrics · from your last visit', 'document-text'] },
    uotp: { of: 'udyam', code: 'uotp', label: 'Enter the OTP sent to ••••• 43210', busy: 'Reading your Udyam registration' },
    business: { q: ['Is this your business?'], s: () => '',
      body: () => `<div class="mf-biz"><div class="mf-biz__top"><b>Ratan Fabrics Pvt. Ltd.</b><span>Surat, Gujarat</span></div>
        <dl>${DETAILS.filter(([t]) => t !== 'Udyam number').map(([t, v], i) => `<div style="--d:${i}"><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl></div>`,
      box: { mode: 'go', label: 'Yes, details are correct' },
      under: () => '<p class="mf-note"><button type="button" class="mf-link" data-act="pan-wrong">Not your PAN? Correct it on Udyam</button></p>' },
    gstPick: { q: ['Which GSTINs should I add?'], s: () => '',
      body: () => `<div class="mf-list">${GSTINS.map(([g, st], i) => row('gst', i, state().gstOn.has(i), '', st, maskGstin(g), state().gstOk.has(i) ? `<span class="mf-ok">${icon('check-circle', 16)}Verified</span>` : '')).join('')}</div>`,
      box: { mode: 'go', label: () => (state().gstOn.size ? `Add ${count(state().gstOn.size, 'GSTIN')}` : 'Add GSTINs') }, can: () => state().gstOn.size > 0, under: () => skipLink() },
    itr: { q: ['Can you add your income tax returns?'], s: () => '',
      body: () => `<div class="mf-up"><div data-files>${filesHtml('itr')}</div>${howTo('itr', 'How to download your JSON files', '0:40')}</div>`,
      box: { mode: 'go', label: 'Continue' }, can: () => filesIn('itr'), under: () => skipLink() },
    // Two ways on, so choosing one is the answer: no button to press after it
    bank: { q: ['How should I get your bank statements?'], s: () => '',
      body: () => `<div class="mf-list mf-ways">${[['aa', 'Fetch with Account Aggregator', 'buildings'], ['pdf', 'Upload PDFs', 'document-text']].map(([v, t, i]) => `<button type="button" class="mf-row" data-m="bank" data-v="${v}">${icon(i, 20)}<span class="mf-row__tx" data-way>${t}</span>${icon('alt-arrow-right', 20)}<span class="spinner" aria-hidden="true"></span></button>`).join('')}</div>`,
      box: { mode: 'pick', label: '' }, under: () => skipLink() },
    accounts: { q: ['Which accounts should I read?'], s: () => '',
      body: () => `<div class="mf-list">${ACCOUNTS.map(([lg, n, no, t], i) => row('acc', i, state().acc.has(i), `<img src="${LOGO(lg)}" alt="" width="32" height="32">`, `${n} ••${no}`, t)).join('')}</div>`,
      box: { mode: 'go', label: 'Approve on Account Aggregator' }, can: () => state().acc.size > 0, ms: 1500, under: () => link('Upload PDFs instead', 'pdf') },
    upload: { q: ['Can you add 12 months of bank statements?'], s: () => '',
      body: () => `<div class="mf-up"><div data-files>${filesHtml('upload')}</div>${howTo('bank', 'How to download your statements')}</div>`,
      box: { mode: 'go', label: 'Continue' }, can: () => filesIn('upload'), under: () => skipLink() },
    address: { q: ['Which address should buyers and lenders see?'], s: () => '',
      body: () => `<div class="mf-list mf-addrs" role="radiogroup" aria-label="Business address">${ADDRS.map(([, a, tag], i) => row('addr', i, state().addr === i, '', oneLine(a), '', tag ? `<span class="badge badge--info">${tag}</span>` : '')).join('')}</div>`,
      box: { mode: 'go', label: () => (ended ? 'Go to dashboard' : 'Finish and get my rank') }, ms: 600, under: () => (ended ? link('Add bank statements', 'to:bank') : skipLink()) },
  };
  // The how-to beside these already answers the first question, so it's only answered if you type it; the next one is suggested
  const ASK = { ...SNAGS,
    gst: [[...SNAGS.gstVerify[0], true], ['What if I’ve forgotten it?', 'Use “Forgot username” on gst.gov.in, then come back here. You can also skip this GSTIN and add it later.']],
    itr: [[...SNAGS.itr[0], true], ['What if I don’t have all 3 years?', 'Add the ones you have. You can add the rest from your profile any time.']] };
  // Each GSTIN you add: its GST portal username, then its OTP in the same place
  const gstOf = (s) => (/^gst\d/.test(s) ? +s[3] : -1);
  const SMS = { ...SAMPLE };
  GSTINS.forEach(([, st], i) => {
    STEPS[`gst${i}`] = { q: [`What’s your GST username for ${st}?`], s: () => '',
      box: { mode: 'field', label: `GST portal username for ${st}`, ph: 'Username', type: 'text' },
      value: () => state().gstUser[i] || '', set: (v) => { state().gstUser[i] = v; return v; },
      ok: () => /^[a-z0-9_.]{4,}$/i.test((state().gstUser[i] || '').trim()), bad: 'Enter the username you sign in with on gst.gov.in.',
      saved: [GST_USER[i], GST_USER[i], 'Used on gst.gov.in', 'user-rounded'], under: () => `${howTo('gst', 'How to find your username')}${skipLink('Skip this GSTIN')}` };
    STEPS[`gst${i}otp`] = { of: `gst${i}`, code: `gotp${i}`, label: 'Enter the OTP from the GST portal', busy: `Verifying ${st}` };
    SMS[`gotp${i}`] = '318205'; ASK[`gst${i}`] = ASK.gst; ASK[`gst${i}otp`] = [['I didn’t get the OTP', 'I’ve asked the GST portal for a new one. It goes to the mobile number on this GSTIN and can take up to a minute.']];
  });
  const filesIn = (s) => { const l = FILES[s].list(); return l.length > 0 && l.every((f) => f.st === 2); };
  // The steps ahead depend on what you ticked: one per GSTIN that needs verifying, and one way of getting bank statements
  const skipped = (r) => state().skipped.has(r);
  const noBank = () => skipped('bank') && !skipped('upload'); // skipped before choosing how
  const order = () => ['phone', 'otp', 'consent', 'udyam', 'uotp', 'business', 'gstPick',
    ...(skipped('gst') ? [] : [...state().gstOn].filter((i) => i !== 0).sort().flatMap((i) => [`gst${i}`, `gst${i}otp`])),
    'itr', 'bank', ...(noBank() ? [] : [state().bank === 'aa' ? 'accounts' : 'upload']), 'address'];
  const bases = () => order().filter((s) => !STEPS[s].of);
  const nextOf = (s) => { const o = order(); let j = o.indexOf(s) + 1; while (gstOf(o[j] || '') >= 0 && (state().gstOk.has(gstOf(o[j])) || state().gstSkip.has(gstOf(o[j])))) j += 1; return o[j]; };
  const go = (s) => { const n = nextOf(s); if (n) show(n); else finish(); };
  const banked = () => !noBank() && !skipped('upload');
  // The right side follows along: what has come in once you're past it, what was skipped, and nothing before you agree
  function follow(s, instant) {
    if (s === 'address' && !reduced) rank.prep(app.querySelector('.mf-shell'));
    const o = order(); const at = o.indexOf(baseOf(s)); const past = (x) => at > o.indexOf(x); const S = state();
    health.set(past('consent'), { sales: at >= o.indexOf('itr') ? !skipped('gst') && [...S.gstOn].some((i) => S.gstOk.has(i)) : null, profit: past('itr') ? !skipped('itr') : null, cash: s === 'address' ? banked() : null }, gstOf(s) >= 0 || s === 'gstPick' ? 'gst' : s === 'accounts' || s === 'upload' ? 'bank' : baseOf(s), instant);
  }
  // The end: one full scan on the right, then the rank. Without bank statements there's no rank yet, so the card offers them instead
  async function finish() {
    const me = ++run; const s = state().ai; const ranked = banked(); busy(true); $('[data-mchips]').inert = true;
    if (ranked) ready();
    if (!(await health.finish(ranked, 1300)) || me !== run) return;
    if (ranked) { if (!reduced) await rank.play(app.querySelector('.mf-shell'), () => me === run); if (me === run) done(); return; }
    ended = true; busy(false); $('[data-mchips]').inert = false; $('[data-under]').innerHTML = underHtml(s); paintGo(s); $('[data-status]').textContent = 'Add bank statements to finish your health check.';
  }
  const RECORD = { gstPick: 'gst', itr: 'itr', bank: 'bank', upload: 'bank', address: 'address' };
  const baseOf = (s) => STEPS[s]?.of || s; // an OTP belongs to the question above it
  // UDYAM-GJ-22-0012345 however it's typed (gj220012345, udyam gj 22 …); anything else is left alone, it may be a question
  function udyamText(v) {
    const m = v.toUpperCase().replace(/[\s-]/g, '').match(/^(?:UDYAM)?([A-Z]{2})(\d{1,2})(\d{0,7})\d*$/);
    return m ? `UDYAM-${m[1]}-${m[2]}${m[3] ? `-${m[3]}` : ''}` : v;
  }
  // A finished step, condensed: AI Mitra's question, what you asked about it, your answer
  const HELLO = `<div class="mf-re mf-hello">${mitraMark(16)}<p>Hi, I’m AI Mitra.<span>I’ll set up MSME47 with you in about 5 minutes.</span></p></div>`;
  const PAST = {
    phone: ['What’s your mobile number?', '', () => `${icon('check-circle', 16)}${esc(maskPhone(state().phone || SAMPLE.phone))}`, 'Change number'],
    consent: ['Can I read these for your Bharat MSME Rank?', 'Udyam, PAN, GST, income tax, bank statements and credit bureau', () => 'Agreed'],
    udyam: ['What’s your Udyam number?', '', () => `${icon('check-circle', 16)}${esc(state().udyam || SAMPLE.udyam)}`, 'Change Udyam number'],
    business: ['Is this your business?', 'Ratan Fabrics Pvt. Ltd., Surat', () => 'Yes, details are correct'],
    gstPick: ['', '', () => orSkipped('gst', () => names([...state().gstOn].sort().map((i) => GSTINS[i][1]))), 'Change GSTINs'],
    itr: ['', '', () => orSkipped('itr', () => `${icon('check-circle', 16)}${count(state().aiFile.length || 2, 'year')} added`), 'Change income tax returns'],
    bank: ['', '', () => (noBank() ? 'Skipped for now' : state().bank === 'aa' ? 'Account Aggregator' : 'Upload PDFs'), 'Change how to get bank statements'],
    accounts: ['', '', () => `${icon('check-circle', 16)}${count(state().acc.size, 'account')} approved`, 'Change accounts'],
    upload: ['', '', () => orSkipped('upload', () => `${icon('check-circle', 16)}${count(state().stm.length || 2, 'statement')} added`), 'Change bank statements'],
  };
  GSTINS.forEach((g, i) => { PAST[`gst${i}`] = ['', '', () => (state().gstSkip.has(i) ? 'Skipped for now' : `${icon('check-circle', 16)}${esc(state().gstUser[i] || GST_USER[i])}`)]; });
  const orSkipped = (r, f) => (skipped(r) ? 'Skipped for now' : f());
  const talks = {}; // what was asked in each step; it follows the step wherever it goes
  const talkOf = (b) => { if (!talks[b]) { talks[b] = document.createElement('div'); talks[b].className = 'mf-talk'; talks[b].dataset.talk = ''; talks[b].setAttribute('aria-live', 'polite'); } return talks[b]; };
  // Messages that move with their step have already arrived: they don't come in a second time
  const settled = (b) => { const t = talkOf(b); t.querySelectorAll('.is-new').forEach((e) => e.classList.remove('is-new')); t.querySelectorAll('.mf-re:not(.is-thinking) p').forEach((e) => { e.textContent = e.textContent; }); return t; };
  function pastEl(b) {
    const [q0, sub, a, edit] = PAST[b]; const q = q0 || STEPS[b].q.join(' '); const add = b === 'bank' ? noBank() : skipped(b === 'gstPick' ? 'gst' : b); const el = document.createElement('section'); el.className = 'mf-past'; el.dataset.past = b;
    el.innerHTML = `<div class="mf-re">${mitraMark(16)}<p>${q}${sub ? `<span>${sub}</span>` : ''}</p></div><div class="mf-ans">${edit ? (add ? `<button type="button" class="mf-link" data-m="to:${b}" aria-label="${edit.replace('Change', 'Add')}">Add</button>` : `<button type="button" class="mf-edit" data-m="to:${b}" aria-label="${edit}" title="${edit}">${icon('pen', 16)}</button>`) : ''}<p class="mf-me">${a()}</p></div>`;
    el.firstElementChild.after(settled(b)); return el;
  }

  /* ---------------- Pieces ---------------- */
  // Words come in one after the other, but the line has its full size from the start, so nothing below it moves
  const words = (t, from = 0) => t.split(' ').map((w, i) => `<span class="mf-w" style="--i:${from + i}">${esc(w)}</span>`).join(' ');
  const sayHtml = (st) => { let n = 0; return `<h1 class="mf-q">${st.q.map((l) => { const h = `<span class="mf-l">${words(l, n)}</span>`; n += l.split(' ').length; return h; }).join('')}</h1>${st.s() ? `<p class="mf-s" style="--i:${n}">${st.s()}</p>` : ''}`; };
  const chipsHtml = (s) => (ASK[s] || []).filter(([q, , quiet]) => !quiet && !state().asked.has(q)).map(([q]) => `<button type="button" class="mf-chip" data-m="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('');
  const otpMeta = () => '<p class="mf-meta" data-meta><span data-sms>Waiting for your SMS</span><span data-count></span></p>';
  const underHtml = (s) => { const st = STEPS[s]; return `${st.code ? otpMeta() : ''}<p class="mf-err" role="alert" data-err></p>${st.under?.() || ''}`; };
  function stepEl(b) {
    const el = document.createElement('section'); el.className = `mf-step ${{ go: 'is-go', pick: 'is-go is-pick' }[STEPS[b].box.mode] || ''}`; el.dataset.step = b;
    el.innerHTML = `<div class="mf-say" aria-live="polite">${sayHtml(STEPS[b])}</div>
      <div class="mf-body">${STEPS[b].body?.() || ''}</div>
      <div class="mf-act"><form class="mf-box" data-box novalidate>
        <div class="mf-lay mf-lay--field"><span class="mf-pre" data-pre></span><input data-m-in autocomplete="off" spellcheck="false"><button type="submit" class="mf-send" aria-label="Send">${icon('alt-arrow-right', 20)}<span class="spinner" aria-hidden="true"></span></button><button type="button" class="mf-edit mf-change" data-m="to:">${icon('pen', 16)}</button></div>
        <button type="submit" class="mf-lay mf-lay--go"><span data-go></span><span class="spinner" aria-hidden="true"></span></button>
        <div class="mf-saved" data-saved></div>
      </form></div>
      <div class="mf-code" data-code hidden><label class="mf-code__l" for="mf-otp" data-codel></label><div class="mf-code__box">${'<i class="mf-d"></i>'.repeat(6)}<input id="mf-otp" data-m-otp inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div></div>
      <div class="mf-under" data-under></div>`;
    return el;
  }
  const page = () => `<section class="screen dob mf-shell mf"><div class="dob-left">${appbar('signin', true)}
      <div class="mf-view"><div class="mf-now"></div></div>
      <div class="mf-dock"><div class="mf-chips" data-mchips></div><div class="mf-panel"><i class="mf-panel__bg" aria-hidden="true"></i><div class="mf-slot"></div></div>
        <form class="mf-ask" data-ask><input data-m-ask aria-label="Ask AI Mitra" placeholder="Ask AI Mitra anything" autocomplete="off"><button type="submit" class="mf-send" aria-label="Send">${icon('alt-arrow-right', 20)}</button></form><p class="sr-only" role="status" data-status></p></div></div><aside class="mf-side" data-panel="mf"></aside></section>`;

  /* ---------------- The box ---------------- */
  function setBox(s) {
    const own = STEPS[s]; const st = STEPS[baseOf(s)]; const b = $('[data-box]'); if (!b) return;
    const m = (own.code ? 'otp' : st.box.mode); mode = m; const locked = m === 'otp'; b.dataset.mode = m === 'go' || m === 'pick' ? 'go' : 'field'; b.classList.toggle('is-locked', locked); b.classList.remove('is-busy', 'is-done', 'is-bad');
    const inp = $('[data-m-in]'); const otp = $('[data-m-otp]');
    if (b.dataset.mode === 'field') {
      const f = st.box;
      inp.placeholder = f.ph; inp.setAttribute('aria-label', f.label); inp.inputMode = f.type; inp.value = st.value(); $('[data-pre]').textContent = f.pre || '';
      $('[data-saved]').innerHTML = m === 'field' && st.saved ? `<button type="button" data-m="saved">${icon(st.saved[3], 20)}<span><b>${esc(st.saved[1])}</b><span>${esc(st.saved[2])}</span></span></button>` : '';
    } else $('[data-saved]').innerHTML = '';
    inp.readOnly = locked; inp.tabIndex = locked ? -1 : 0; $('.mf-box .mf-send').hidden = locked; $('.mf-change').hidden = !locked; $('.mf-change').dataset.m = `to:${baseOf(s)}`; $('.mf-change').setAttribute('aria-label', `Change ${st.box.label}`);
    const code = $('[data-code]'); const opening = locked && code.hidden; code.hidden = !locked; code.classList.remove('is-done');
    if (locked) { $('[data-codel]').textContent = own.label; otp.value = state()[own.code] || ''; paintOtp(s); }
    if (opening && !reduced) rise(code, 24, 80);
    paintGo(s);
    $('.mf-step').querySelectorAll('.mf-lay').forEach((l) => { l.inert = !l.classList.contains(`mf-lay--${b.dataset.mode}`); });
    paintSend();
  }
  // The button says what it will do, and waits until there's something to do it with
  function paintGo(s) { const st = STEPS[s]; if (st.box?.mode !== 'go') return; const on = !st.can || st.can(); $('[data-go]').textContent = typeof st.box.label === 'function' ? st.box.label() : st.box.label; $('.mf-lay--go').disabled = !on; $('[data-box]').classList.toggle('is-off', !on); }
  const focusBox = () => { const el = mode === 'otp' ? $('[data-m-otp]') : mode === 'go' || mode === 'pick' ? null : $('[data-m-in]'); el?.focus({ preventScroll: true }); $('[data-box]')?.classList.remove('is-saved'); };
  const paintSend = () => { const st = STEPS[baseOf(state().ai)]; const v = $('[data-m-in]')?.value.trim(); $('.mf-box .mf-send')?.classList.toggle('is-on', mode === 'field' && (st.ok() || isQuestion(v))); };
  const isQuestion = (v) => !!v && (/\?/.test(v) || (/[a-z]{3,}/i.test(v) && /\s/.test(v)));
  function paintOtp(s) { const v = state()[STEPS[s].code] || ''; $('.mf-step').querySelectorAll('.mf-d').forEach((d, i) => { d.textContent = v[i] || ''; d.classList.toggle('is-full', i < v.length); d.classList.toggle('is-next', i === v.length); }); }
  const err = (t = '') => { const e = $('[data-err]'); if (!e || e.textContent === t) return; move(() => { e.textContent = t; $('[data-box]').classList.toggle('is-bad', !!t); }); }; // the card grows for it, and the conversation moves up with it
  const busy = (on) => { $('[data-box]')?.classList.toggle('is-busy', on);  };

  /* ---------------- Movement: one change, one glide, always up ---------------- */
  const DUR = 560; let lifts = [];
  const top = (el) => el.getBoundingClientRect().top;
  const rise = (el, y, delay = 0) => el.animate([{ transform: `translateY(${y}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay, easing: EASE, fill: 'backwards' });
  const pieces = () => [...($('.mf-now')?.children || []), ...($('.mf-step')?.children || [])];
  const toEnd = () => { const v = $('.mf-view'); v.scrollTop = v.scrollHeight; };
  // Make the change and land at the end of the conversation in one go, then show it as one glide: the panel grows or shrinks from
  // its bottom edge, and everything above goes with it
  function move(update, back = false) {
    const panel = $('.mf-panel'); const h0 = panel.offsetHeight; const was = new Map(pieces().filter((el) => el.offsetHeight).map((el) => [el, top(el)])); lifts.forEach((a) => a.cancel()); lifts = [];
    const now = $('.mf-now'); now.style.paddingBottom = ''; const more = update() || []; toEnd();
    // a shorter card would let the conversation drop: it stays where it was instead, and the next message uses that room
    const drop = Math.max(0, ...[...now.children].flatMap((el) => [el, ...el.children]).filter((el) => was.has(el)).map((el) => (top(el) - was.get(el)) / zoomOf(panel)), ...more.map(([el, from]) => (el.closest('.mf-now') && el.matches('.mf-talk') ? (top(el) - from) / zoomOf(panel) : 0)));
    if (drop > 0.5 && !back) { now.style.paddingBottom = `${parseFloat(getComputedStyle(now).paddingBottom) + drop}px`; toEnd(); }
    if (reduced) return;
    const z = zoomOf(panel); const h1 = panel.offsetHeight; const o = { duration: DUR, easing: EASE };
    if (h0 !== h1) lifts.push($('.mf-panel__bg').animate([{ height: `${h0}px` }, { height: `${h1}px` }], o));
    pieces().filter((el) => was.has(el)).map((el) => [el, was.get(el)]).concat(more).forEach(([el, from]) => {
      const d = (from - top(el)) / z; if (Math.abs(d) > 0.5) lifts.push(el.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], o));
    });
  }
  // What has to be true to be on this step, however you got here
  function arrive(s) {
    const S = state(); const i = gstOf(s);
    if (RECORD[s]) S.skipped.delete(RECORD[s]); if (RECORD[s] === 'bank') S.skipped.delete('upload');
    if (s === 'gstPick') S.gstSkip.clear();
    if (i >= 0) { S.gstOn.add(i); S.gstSkip.delete(i); }
    if (s === 'accounts') { S.bank = 'aa'; S.accLoaded = true; }
    if (s === 'upload') { S.bank = 'pdf'; S.accLoaded = false; }
    S.itrs = S.aiFile; // the form shows the same files
  }
  function show(s) {
    const me = ++run; timers.forEach(clearTimeout); timers = [];
    const S = state(); S.route = 'ai'; S.ai = s; S.guide = false; ended = false; arrive(s); if (STEPS[s].code) S[STEPS[s].code] = '';
    const fresh = !$('.mf'); if (fresh) { app.innerHTML = page(); $('.mf-now').innerHTML = HELLO; health.mount($('.mf-side')); } $('[data-status]').textContent = ''; follow(s, fresh);
    const thread = $('.mf-now'); const b = baseOf(s); const old = $('.mf-step'); const same = old?.dataset.step === b; const line = bases(); const at = line.indexOf(b); syncHash();
    all('.mf-ghost').forEach((g) => g.remove());
    const fill = () => { $('.mf-step').classList.toggle('is-otp', !!STEPS[s].code); $('[data-under]').innerHTML = underHtml(s); $('[data-mchips]').innerHTML = chipsHtml(s); $('[data-mchips]').inert = false; setBox(s); busy(false); };
    if (same) move(fill); // the OTP opens under its number: the panel grows
    else {
      const next = stepEl(b); const fromPanel = old ? top(old) : 0; const oldTalk = old && talkOf(old.dataset.step); const talkFrom = oldTalk?.childElementCount ? top(oldTalk) : null;
      move(() => {
        if (old) { // what you just finished fades where it is, while its short version joins the conversation
          if (reduced) old.remove(); else { old.className = `mf-ghost ${old.classList.contains('is-go') ? 'is-go' : ''}`; old.inert = true; old.setAttribute('aria-hidden', 'true'); old.removeAttribute('data-step'); old.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id')); old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }).finished.then(() => old.remove(), () => old.remove()); }
        }
        const more = []; all('.mf-past').forEach((p) => { const i = line.indexOf(p.dataset.past); if (i < 0 || i >= at) p.remove(); });
        line.slice(0, at).forEach((x) => { if (app.querySelector(`[data-past="${x}"]`)) return; const p = pastEl(x); thread.append(p); if (!old) return;
          const asked = talkFrom !== null && talks[x] === oldTalk; // what you asked glides on from where it was; your answer comes up from the panel
          more.push([p.firstElementChild, asked ? talkFrom : fromPanel], [p.lastElementChild, fromPanel]); if (asked) more.push([oldTalk, talkFrom]); });
        thread.append(settled(b)); $('.mf-slot').append(next); thread.classList.toggle('is-first', at === 0); fill(); return more;
      }, !!old && at < line.indexOf(old.dataset.step));
      if (!fresh && !reduced) [...next.children].forEach((el, i) => rise(el, 16, 120 + i * 40));
    }
    if (!$('[data-m-ask]').value && !(same && document.activeElement?.matches('[data-m-ask]'))) focusBox(); // never take the cursor from someone mid-question
    if (STEPS[s].code) sms(s, me);
  }
  addEventListener('resize', () => { if ($('.mf-step')) requestAnimationFrame(() => { if ($('.mf-step')) toEnd(); }); });
  // The SMS: the OTP arrives, fills digit by digit and verifies itself. The resend count runs from the start
  function sms(s, me, delay = 2200) {
    const key = STEPS[s].code; let n = 24;
    const count = () => { const c = $('[data-count]'); if (me !== run || !c) return; c.innerHTML = n > 0 ? `Resend in 0:${String(n).padStart(2, '0')}` : link('Resend OTP', 'resend'); if (n > 0) { n -= 1; later(count, 1000); } };
    count();
    later(async () => {
      for (let i = 1; i <= 6; i += 1) { if (me !== run || !$('[data-code]') || state()[key].length >= 6 || (i > 1 && state()[key].length !== i - 1)) return; state()[key] = SMS[key].slice(0, i); $('[data-m-otp]').value = state()[key]; paintOtp(s); await wait(85); }
      const t = $('[data-sms]'); if (t) t.textContent = 'Filled from your SMS'; verify(s);
    }, reduced ? 600 : delay);
  }
  async function verify(s) {
    const me = ++run; timers.forEach(clearTimeout);  $('[data-code]').classList.add('is-done'); $('.mf-change').hidden = true; $('[data-m-otp]').readOnly = true;
    const m = $('[data-meta]'); if (m) m.innerHTML = `<span class="mf-doing">${STEPS[s].busy}</span>`; $('[data-mchips]').inert = true;
    await wait(s === 'uotp' ? 1500 : 900); if (me !== run) return; if (gstOf(s) >= 0) state().gstOk.add(gstOf(s)); go(s);
  }
  async function submit() {
    const s = state().ai; const st = STEPS[s]; const v = $('[data-m-in]').value.trim(); if (mode === 'otp' || $('[data-box]').classList.contains('is-busy')) return;
    if (mode === 'field') {
      if (isQuestion(v)) { answer(v); state()[s] = ''; $('[data-m-in]').value = ''; paintSend(); return; }
      if (!st.ok()) { err(st.bad); return; }
      if (s === 'phone' && !state().agree) { err('Agree to the Terms and Privacy policy to continue.'); return; }
    }
    if (ended) { dash(); return; }
    const me = ++run; err(); busy(true); await wait(st.ms || (mode === 'go' ? 450 : 650)); if (me !== run) return;
    go(s);
  }
  // Ticks change in place. Files come and go in the panel, and the card grows upwards to hold them
  const paintFiles = (s, glide) => { if (state().ai !== s) return; const fill = () => { $('[data-files]').innerHTML = filesHtml(s); paintGo(s); }; if (glide) move(fill); else fill(); };
  function addFiles(s) {
    const F = FILES[s]; const got = F.next().map((f) => ({ ...f, st: 1 })); if (!got.length) return; F.list().push(...got); paintFiles(s, true); $('.mf-more')?.focus({ preventScroll: true });
    got.forEach((f, i) => setTimeout(() => { f.st = 2; paintFiles(s); }, reduced ? 100 : 1200 + i * 500));
  }
  function toggle(el, s) {
    const S = state(); const i = +el.dataset.i; const kind = el.dataset.m;
    if (kind === 'addr') { S.addr = i; $('.mf-list').querySelectorAll('.mf-row').forEach((x, n) => x.setAttribute('aria-checked', String(n === i))); return; }
    const set = kind === 'gst' ? S.gstOn : S.acc; if (set.has(i)) set.delete(i); else set.add(i); el.setAttribute('aria-checked', String(set.has(i))); paintGo(s);
  }
  async function pickBank(el, s) {
    const me = ++run; const S = state(); S.bank = el.dataset.v; el.classList.add('is-on'); $('.mf-list').inert = true; busy(true);
    if (S.bank === 'aa') el.querySelector('[data-way]').textContent = 'Finding your accounts';
    await wait(S.bank === 'aa' ? 1300 : 250); if (me === run) go(s);
  }
  function skip(s) { const S = state(); const i = gstOf(s); run += 1; if (i >= 0) S.gstSkip.add(i); else S.skipped.add(RECORD[s]); if (s === 'upload') S.skipped.add('upload'); go(s); }

  /* ---------------- Questions: a short exchange in the conversation. The panel with the step doesn't move ---------------- */
  const about = (q, own) => { const text = own.join(' ').toLowerCase(); return (q.toLowerCase().match(/[a-z]{3,}/g) || []).some((w) => !/^(the|and|you|your|why|what|how|where|when|does|did|can|this|that|for|are|need|will|with|have)$/.test(w) && text.includes(w)); };
  async function answer(q, a) {
    const s = state().ai; const own = (ASK[s] || []).find((x) => about(q, x)); const talk = talkOf(baseOf(s));
    const text = a || FAQ.find(([re]) => re.test(q))?.[1] || (own ? own[1] : 'I can’t answer that here. Ask me about this step, your data or your rank.');
    state().asked.add(q); const chip = document.activeElement?.matches('[data-m=chip]'); if (!document.activeElement?.matches('[data-m-ask]')) focusBox(); if (chip && mode === 'go' && !$('.mf-lay--go').disabled) $('.mf-lay--go').focus({ preventScroll: true });
    move(() => { $('[data-mchips]').innerHTML = chipsHtml(s); talk.insertAdjacentHTML('beforeend', `<p class="mf-me is-new">${esc(q)}</p><div class="mf-re is-new is-thinking">${mitraMark(16, 'is-think')}<p><span class="dob-shimmer">Thinking</span></p></div>`); });
    if (STEPS[s].code) { timers.forEach(clearTimeout); run += 1; }
    const re = talk.lastElementChild; await wait(900); if (!re.isConnected) return; if (state().ai !== s) { re.classList.remove('is-thinking'); re.querySelector('.dob-mark').classList.remove('is-think'); re.querySelector('p').textContent = text; return; } // you moved on: the reply is there when you scroll up
    move(() => { re.classList.remove('is-thinking'); re.querySelector('.dob-mark').classList.remove('is-think'); re.querySelector('p').innerHTML = words(text); });
    if (STEPS[s].code && state()[STEPS[s].code].length < 6) { timers.forEach(clearTimeout); sms(s, ++run, 5000); } // time to read the reply before the OTP lands
  }

  app.addEventListener('submit', (e) => { if (e.target.matches('[data-box]')) { e.preventDefault(); submit(); } if (e.target.matches('[data-ask]')) { e.preventDefault(); const i = $('[data-m-ask]'); const v = i.value.trim(); if (!v || !$('[data-talk]') || $('[data-code]').classList.contains('is-done')) return; i.value = ''; i.nextElementSibling.classList.remove('is-on'); answer(v); } });
  app.addEventListener('input', (e) => {
    if (e.target.closest('.mf-shell')) health.rest(); // typing: the right side holds still
    const s = state().ai;
    if (e.target.matches('[data-m-ask]')) e.target.nextElementSibling.classList.toggle('is-on', !!e.target.value.trim());
    if (e.target.matches('[data-m-in]')) { if (mode === 'field') e.target.value = STEPS[s].set(e.target.value); $('[data-box]').classList.toggle('is-saved', mode === 'field' && !e.target.value); err(); paintSend(); }
    if (e.target.matches('[data-m-otp]')) { const key = STEPS[s].code; state()[key] = digits(e.target.value).slice(0, 6); e.target.value = state()[key]; paintOtp(s); if (state()[key].length === 6) verify(s); }
  });
  app.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="agree"]') && $('.mf')) { err(); return; }
    const box = $('[data-box]'); if (!box) return;
    if (e.target.matches('[data-m-in]')) { box.classList.toggle('is-saved', mode === 'field' && !e.target.value); return; }
    const el = e.target.closest('[data-m]'); if (!el) { box.classList.remove('is-saved'); return; }
    const a = el.dataset.m; const s = state().ai;
    if (a.startsWith('to:')) show(a.slice(3));
    else if (a === 'saved') { $('[data-m-in]').value = STEPS[s].set(STEPS[s].saved[0]); err(); paintSend(); focusBox(); }
    else if (a === 'chip') answer(el.dataset.q, (ASK[s] || []).find(([q]) => q === el.dataset.q)?.[1]);
    else if (a === 'resend') show(s);
    else if (a === 'how') toast(el.dataset.k === 'itr' ? 'The 40-second how-to plays here' : 'This how-to plays here once it’s made');
    else if (box.classList.contains('is-busy')) return; // the step is on its way
    else if (a === 'gst' || a === 'acc' || a === 'addr') toggle(el, s);
    else if (a === 'bank') pickBank(el, s);
    else if (a === 'pdf') { state().bank = 'pdf'; show('upload'); }
    else if (a === 'add') addFiles(s);
    else if (a === 'rm') { FILES[s].list().splice(+el.dataset.i, 1); paintFiles(s, true); }
    else if (a === 'skip') skip(s);
  });
  // Files can be dropped anywhere on the card
  ['dragover', 'dragleave', 'drop'].forEach((t) => app.addEventListener(t, (e) => { if (!FILES[state().ai] || !e.target.closest?.('.mf-panel')) return; e.preventDefault(); $('[data-drop]').classList.toggle('is-over', t === 'dragover'); if (t === 'drop') addFiles(state().ai); }));
  app.addEventListener('keydown', (e) => { if (!$('.mf')) return; if (e.key === 'Escape') $('[data-box]').classList.remove('is-saved'); if (e.key === 'ArrowDown' && e.target.matches('[data-m-in]')) { e.preventDefault(); $('[data-saved] button')?.focus(); } });
  app.addEventListener('focusout', (e) => { if (e.target.closest?.('[data-box]')) setTimeout(() => { const b = $('[data-box]'); if (b && !b.contains(document.activeElement)) b.classList.remove('is-saved'); }, 120); });

  return {
    has: (s) => !!STEPS[s], show,
    // The form has the same right side
    side: (r) => { const el = app.querySelector('.mf-side'); const s = { signin: 'phone', 'udyam-otp': 'uotp', gst: 'gstPick' }[r] || r; if (!el || !STEPS[s]) return; const fresh = !el.firstElementChild; health.mount(el); follow(s, fresh); },
    stop: () => { run += 1; timers.forEach(clearTimeout); },
    reset: () => Object.keys(talks).forEach((b) => delete talks[b]),
    // Back goes to the question before this one; a verified GSTIN isn't asked again, so that's the list you picked from
    back: () => { const s = state().ai; const l = bases(); let j = l.indexOf(baseOf(s)); if (baseOf(s) === s) do { j -= 1; } while (gstOf(l[j] || '') >= 0); if (l[j]) show(l[j]); else toHome(); },
  };
}
