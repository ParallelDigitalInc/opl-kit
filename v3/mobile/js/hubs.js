export const HUBS = [
  { id: 'landing', label: 'Landing page', icon: 'global', path: 'screens/landing-frame/', also: ['screens/landing/'], views: ['mobile'], ahead: false },
  { id: 'onboarding', label: 'Onboarding', icon: 'user-plus-rounded', path: 'screens/onboarding/', views: ['mobile'] },
  { id: 'home', label: 'Dashboard', icon: 'widget', path: 'screens/dashboard/', also: ['screens/bmr-intro/'], views: ['mobile'], nav: 'home' },
  { id: 'intelligence', label: 'Business analytics', icon: 'chart-2', path: 'screens/business/', views: ['mobile'], nav: 'business' },
  { id: 'finance', label: 'Finance Hub', icon: 'banknote-2', path: 'screens/loan-application/', views: ['mobile'], nav: 'finance' },
  { id: 'discovery', label: 'Discovery Hub', icon: 'users-group-rounded', path: 'screens/discovery-hub/', views: ['mobile'], nav: 'grow' },
];

export const ready = (h) => !!(h.path || h.url);

export const PORTS = ['screens/bmr-intro/', 'screens/landing-frame/'];

/** Every page of a hub, from the kit root. */
export const pagesOf = (h) => [h.path, ...(h.also || [])].filter(Boolean);

/** A hub's address from the prototype's root. */
export function hubUrl(h, root, view, hash = '') {
  if (!h.path) return h.url;
  const u = new URL(h.path, root);
  if (hash) u.hash = hash;
  return u.href;
}
