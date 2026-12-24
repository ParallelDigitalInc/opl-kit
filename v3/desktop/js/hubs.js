export const HUBS = [
  { id: 'landing', label: 'Landing page', icon: 'global', path: 'screens/landing-frame/', also: ['screens/landing/'], views: ['desktop'], ahead: false },
  { id: 'onboarding', label: 'Onboarding', icon: 'user-plus-rounded', path: 'screens/onboarding/', views: ['desktop'] },
  { id: 'home', label: 'Dashboard', icon: 'widget', path: 'screens/dashboard/', views: ['desktop'], side: 'Dashboard' },
  { id: 'intelligence', label: 'Business analytics', icon: 'chart-2', path: 'screens/business/', views: ['desktop'], side: 'BMR insights',
    sides: { 'BMR insights': 'bmr', GST: 'gst', ITR: 'itr', Bank: 'bank' } },
  { id: 'finance', label: 'Finance Hub', icon: 'banknote-2', path: 'screens/loan-application/', views: ['desktop'] },
  { id: 'discovery', label: 'Discovery Hub', icon: 'users-group-rounded', path: 'screens/discovery-desktop/', views: ['desktop'], side: 'Discovery Hub' },
  { id: 'profile', label: 'Business profile', icon: 'buildings', path: 'screens/business-profile/', views: ['desktop'], ahead: false,
    sides: { Settings: 'settings' } },
];

export const ready = (h) => !!(h.path || h.url);

export const PORTS = ['screens/discovery-desktop/', 'screens/landing-frame/'];

/** Every page of a hub, from the kit root. */
export const pagesOf = (h) => [h.path, ...(h.also || [])].filter(Boolean);

/** A hub's address from the prototype's root. */
export function hubUrl(h, root, view, hash = '') {
  if (!h.path) return h.url;
  const u = new URL(h.path, root);
  if (hash) u.hash = hash;
  return u.href;
}
