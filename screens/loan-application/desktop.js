// Finance Hub · desktop view (?view=desktop). Plan: PLAN-desktop.md · numbers: DESKTOP-SPEC.md (Figma 240:206743).
// app.js keeps the state, routes, presets and every data-act handler; this module only renders. Desktop markup
// emits the same data-act values, so one click handler drives both views and the flow can never fork.
// Phase 0 (12 Dec): the canvas, the View switch and the "not on desktop yet" fallback. Screens land phase by phase.

const CANVAS = { w: 1440, h: 900 }; // the 240:206743 frame width; height is the presenter viewport

let ctx;
const D = {}; // desktop screens, keyed by the mobile route name (filled from Phase 1)

// A route with no desktop screen yet keeps the canvas and offers the mobile view, as the old desktop prototype did.
function fallback(route) {
  const mobile = `${location.pathname}#${route}`;
  return `<div class="screen dsk-fallback"><div class="dsk-fallback__card">
    <p class="dsk-fallback__title">Not on desktop yet</p>
    <p class="dsk-fallback__body">This step is built for mobile. The desktop version comes in a later phase.</p>
    <a class="btn btn--secondary btn--md" href="${mobile}">Open in mobile view</a>
  </div></div>`;
}

// The 1440 canvas is zoomed to fit next to the presenter panel, so the layout keeps its real pixel sizes.
function fit() {
  const pres = document.querySelector('.pres');
  const room = window.innerWidth - (pres && getComputedStyle(pres).display !== 'none' ? pres.offsetWidth : 0) - 112;
  const z = Math.min(1, room / CANVAS.w, (window.innerHeight - 48) / CANVAS.h);
  ctx.app.style.setProperty('--dsk-fit', String(Math.max(0.4, z)));
}

export function mount(c) {
  ctx = c;
  ctx.app.classList.add('device--desktop');
  fit();
  window.addEventListener('resize', fit);
  return {
    screen: (route) => (D[route] ? D[route]() : fallback(route)),
    // Sheets become popovers, modals or drawers per the translation table (PLAN-desktop.md §3). Until each one is
    // translated, the mobile sheet content sits in a centred modal so the flow keeps working end to end.
    overlay: (id) => `<div class="sheet-scrim dsk-scrim" data-act="scrim"><div class="sheet dsk-modal" role="dialog" aria-modal="true">${ctx.SHEETS[id]()}</div></div>`,
    after: () => {},
  };
}
