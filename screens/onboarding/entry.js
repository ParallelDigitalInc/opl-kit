// Onboarding: one page, two prototypes. The view is set before anything draws (js/boot.js reads ?view=desktop);
// mobile runs app.js as before, desktop runs desktop.js (Playground 8, Onboarding 29:1122, 19 Dec).
if (document.documentElement.dataset.view === 'desktop') await import('./desktop.js');
else await import('./app.js');
