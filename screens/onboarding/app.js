// Onboarding: round 4 (ports/onboarding), driven from the kit panel. Its own panel (story, switches, jump list) stays
// in the prototype, hidden: the kit panel taps its buttons and reads its story.
import { mountPort, openHub } from '../../js/port.js';

const box = (doc, id) => doc.getElementById(id);
const toggle = (id, label, on, off) => ({
  label,
  values: [['1', on], ['0', off]],
  get: (w, doc) => (box(doc, id).checked ? '1' : '0'),
  set: (w, doc, v) => { const c = box(doc, id); if (c.checked === (v === '1')) return; c.checked = v === '1'; c.dispatchEvent(new Event('change')); },
});

mountPort({
  src: 'ports/onboarding/index.html',
  css: `
    html, body { background: #fff !important; overflow: hidden !important; }
    .app { display: block !important; padding: 0 !important; min-height: 0 !important; }
    .panel, .hint { display: none !important; }
    #pw { padding: 0 !important; width: 390px !important; height: 844px !important; }
    .phone { transform: none !important; border-radius: 0 !important; box-shadow: none !important; }`,
  watch: (doc) => doc.querySelector('.app'),
  current: (w, doc) => doc.querySelector('.jump button.cur')?.dataset.id.toLowerCase() || null,
  jump: (w, doc, step) => { [...doc.querySelectorAll('.jump button')].find((b) => b.dataset.id.toLowerCase() === step)?.click(); },
  note: (w, doc) => {
    const t = box(doc, 'title').textContent; if (!t) return null;
    const open = box(doc, 'open');
    return { kicker: box(doc, 'rung').textContent, title: `“${box(doc, 'q').textContent}”`, text: box(doc, 'we').innerHTML, open: open.hidden ? '' : open.innerHTML };
  },
  options: [
    toggle('cont', 'Flow', 'Continuous', 'Home between'),
    toggle('aa', 'GST through OneMoney', 'Yes', 'GST portal'),
    toggle('bmr', 'BMR on Udyam and GST', 'Full rank', 'Preview'),
    toggle('showhs', 'Tap areas', 'Show', 'Hide'),
    { label: 'Waiting for the CA', values: [['go', 'Pretend the CA approved']], get: () => '', set: (w, doc) => box(doc, 'simca').click(), when: (w, doc) => !box(doc, 'simca').hidden },
  ],
  // the end card's Back to Home: the platform's home is the Dashboard
  links: (t) => { if (t.closest('#endHome')) { openHub('home', 'home'); return true; } return false; },
});
