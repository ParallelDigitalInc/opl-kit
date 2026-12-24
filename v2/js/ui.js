// OPL kit · component functions. Props in, HTML string out. No state, no DOM access.
// Screens compose these; behaviour lives in js/core.js. Class names match css/components.css.
import { icon } from './icons.js';

export const esc = (v = '') => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cls = (...xs) => xs.flat().filter(Boolean).join(' ');
const attrs = (o = {}) => Object.entries(o).filter(([, v]) => v !== false && v != null).map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join('');

/** Button. variant: primary|secondary|outline|ghost|link|destructive. size: lg|md|sm. state: hover|focus|pressed (library only). */
export function button({ label, variant = 'primary', size = 'md', iconLeft, iconRight, disabled, loading, block, href, state, attrs: a = {}, className } = {}) {
  const tag = href ? 'a' : 'button';
  const iconSize = size === 'sm' ? 16 : 20;
  const inner = [
    iconLeft && icon(iconLeft, iconSize),
    `<span>${esc(label)}</span>`,
    iconRight && icon(iconRight, iconSize),
    loading && '<span class="spinner" aria-hidden="true"></span>',
  ].filter(Boolean).join('');
  const c = cls('btn', `btn--${variant}`, variant !== 'link' && `btn--${size}`, block && 'btn--block', loading && 'is-loading', state && `is-${state}`, className);
  const extra = href ? { href, 'aria-disabled': disabled ? 'true' : null } : { type: a.type || 'button', disabled: !!disabled };
  return `<${tag} class="${c}"${attrs({ ...extra, 'aria-busy': loading ? 'true' : null, ...a })}>${inner}</${tag}>`;
}

/** Icon button. variant: outline|tonal|ghost|primary|raised. label is required (screen readers). */
export function iconButton({ name, label, variant = 'ghost', size = 'md', disabled, dot, selected, state, attrs: a = {}, className } = {}) {
  const c = cls('iconbtn', `iconbtn--${variant}`, `iconbtn--${size}`, selected && 'is-selected', state && `is-${state}`, className);
  return `<button type="button" class="${c}"${attrs({ 'aria-label': label, title: label, disabled: !!disabled, 'aria-pressed': selected == null ? null : String(!!selected), ...a })}>${icon(name, size === 'sm' ? 16 : 20)}${dot ? '<span class="dot" aria-hidden="true"></span>' : ''}</button>`;
}

/** Chip (filter / toggle). tone: blue (default, primaryContainer) | charcoal (inverseSurface). */
export function chip({ label, selected = false, size = 'md', tone = 'blue', iconLeft, count, disabled, state, attrs: a = {}, className } = {}) {
  const c = cls('chip', size === 'sm' && 'chip--sm', tone === 'charcoal' && 'chip--charcoal', selected && 'is-selected', state && `is-${state}`, className);
  return `<button type="button" class="${c}"${attrs({ 'aria-pressed': String(selected), disabled: !!disabled, ...a })}>${iconLeft ? icon(iconLeft, 16) : ''}<span>${esc(label)}</span>${count != null ? `<span class="chip__count">${esc(count)}</span>` : ''}</button>`;
}

/** Badge. tone: neutral|success|warning|error|info|highlight|brand. */
export function badge({ label, tone = 'neutral', iconLeft, className } = {}) {
  return `<span class="${cls('badge', tone !== 'neutral' && `badge--${tone}`, className)}">${iconLeft ? icon(iconLeft, 14) : ''}${esc(label)}</span>`;
}

export const proposed = (note = 'Proposed') => `<span class="proposed" title="Invented state: needs Shreya's approval">${esc(note)}</span>`;

let fieldSeq = 0;
/** Text field. state: default|hover|focus|error|disabled. */
export function textField({ label, value = '', placeholder = '', size = 'md', type = 'text', iconLeft, iconRight, help, error, required, disabled, state, multiline, name, id, attrs: a = {} } = {}) {
  const fid = id || `f${++fieldSeq}`;
  const st = disabled ? 'disabled' : error ? 'error' : state;
  const c = cls('field', size !== 'md' && `field--${size}`, st && `is-${st}`);
  const msg = error || help;
  const describedBy = msg ? `${fid}-help` : null;
  const common = { id: fid, name, placeholder, disabled: !!disabled, required: !!required, 'aria-invalid': error ? 'true' : null, 'aria-describedby': describedBy, ...a };
  const input = multiline
    ? `<textarea class="field__input"${attrs(common)}>${esc(value)}</textarea>`
    : `<input class="field__input"${attrs({ type, value, ...common })}>`;
  return `<div class="${c}">
    ${label ? `<label class="field__label" for="${fid}">${esc(label)}${required ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>` : ''}
    <div class="${cls('field__box', multiline && 'field__box--area')}">${iconLeft ? icon(iconLeft, size === 'sm' ? 16 : 20) : ''}${input}${iconRight ? icon(iconRight, size === 'sm' ? 16 : 20) : ''}</div>
    ${msg ? `<p class="field__help" id="${describedBy}">${error ? icon('danger-circle', 14) : ''}${esc(msg)}</p>` : ''}
  </div>`;
}

const TICK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
/** Checkbox / radio. type: checkbox|radio. */
export function check({ label, sub, type = 'checkbox', checked, disabled, name, value, state, attrs: a = {} } = {}) {
  const c = cls('check', type === 'radio' && 'check--radio', state && `is-${state}`);
  return `<label class="${c}"><input${attrs({ type, name, value, checked: !!checked, disabled: !!disabled, ...a })}><span class="check__box">${type === 'checkbox' ? TICK : ''}</span>${label ? `<span class="check__text"><span>${esc(label)}</span>${sub ? `<span class="check__sub">${esc(sub)}</span>` : ''}</span>` : ''}</label>`;
}

export function toggle({ label, checked, disabled, name, state, attrs: a = {} } = {}) {
  return `<label class="${cls('switch', state && `is-${state}`)}"><input${attrs({ type: 'checkbox', role: 'switch', name, checked: !!checked, disabled: !!disabled, ...a })}><span class="switch__track"></span>${label ? `<span>${esc(label)}</span>` : ''}</label>`;
}

/** Tabs. items: [{ id, label, count?, icon? }]. */
export function tabs({ items, selected, label = 'Sections', state = {} } = {}) {
  return `<div class="tabs" role="tablist" aria-label="${esc(label)}">${items.map((t) => {
    const on = t.id === selected;
    return `<button type="button" role="tab" class="${cls('tab', state[t.id] && `is-${state[t.id]}`)}" id="tab-${esc(t.id)}" data-tab="${esc(t.id)}" aria-selected="${on}" tabindex="${on ? 0 : -1}">${t.icon ? icon(t.icon, 16) : ''}<span>${esc(t.label)}</span>${t.count != null ? `<span class="tab__count">${esc(t.count)}</span>` : ''}</button>`;
  }).join('')}</div>`;
}

export const AVATAR_ACCENTS = ['blue', 'navy', 'teal', 'blueStrong', 'navyStrong', 'tealStrong'];
const hashName = (str) => [...str].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
/** Avatar: a photo/logo (src) or initials on a brand accent. Never plain white, never a shadow.
 *  accent: 'auto' (stable pick from the name) or one of AVATAR_ACCENTS. */
export function avatar({ name = '', src, size = 'md', accent = 'auto' } = {}) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const tone = accent === 'auto' ? AVATAR_ACCENTS[hashName(name) % AVATAR_ACCENTS.length] : accent;
  const c = cls('avatar', size !== 'md' && `avatar--${size}`, src ? 'avatar--photo' : `avatar--${tone}`);
  return `<span class="${c}"${src ? '' : ` aria-label="${esc(name)}" role="img"`}>${src ? `<img src="${esc(src)}" alt="${esc(name)}">` : esc(initials)}</span>`;
}

/** Banner. tone: info|success|warning|error|neutral. */
export function banner({ title, body, tone = 'info', action, dismissible } = {}) {
  const ic = { info: 'info-circle', success: 'check-circle', warning: 'danger-triangle', error: 'danger-circle', neutral: 'info-circle' }[tone];
  return `<div class="${cls('banner', tone !== 'info' && `banner--${tone}`)}" role="${tone === 'error' ? 'alert' : 'status'}">${icon(ic, 20)}<div class="banner__body">${title ? `<p class="banner__title">${esc(title)}</p>` : ''}${body ? `<p>${esc(body)}</p>` : ''}</div>${action || ''}${dismissible ? iconButton({ name: 'close', label: 'Dismiss', size: 'sm', variant: 'ghost', attrs: { 'data-dismiss': '' } }) : ''}</div>`;
}

export function toast({ text, action } = {}) {
  return `<div class="toast" role="status">${esc(text)}${action ? button({ label: action, variant: 'link', attrs: { 'data-toast-action': '' } }) : ''}</div>`;
}

export function empty({ iconName = 'magnifer', title, body, action = '' } = {}) {
  return `<div class="empty"><span class="empty__icon">${icon(iconName, 24)}</span><p class="empty__title">${esc(title)}</p>${body ? `<p class="empty__body">${esc(body)}</p>` : ''}${action}</div>`;
}

/** Skeleton line set: widths in %, e.g. [60, 90, 40]. */
export const skeleton = (widths = [60, 90, 40]) => widths.map((w, i) => `<span class="skel ${i === 0 ? 'skel--title' : 'skel--text'}" style="width:${w}%"></span>`).join('');

// The AI Mitra mark (four petals) exported from Figma "AI Mitra mark", Offers 137:9883. Not a Solar icon.
// The Bharat MSME Rank logo, top left of a BMR card on desktop in place of the typed title. Swap the file or this line to change it everywhere.
const BMR_LOGO = new URL('../assets/img/bmr-logo.svg', import.meta.url).href;
export const bmrLogo = (cls = '') => `<img class="bmr-logo ${cls}" src="${BMR_LOGO}" width="101" height="39" alt="Bharat MSME Rank">`;
const MITRA_MARK = new URL('../assets/img/ai-mitra.svg', import.meta.url).href;
export function aiMitra({ label = 'Ask AI Mitra' } = {}) {
  return `<button type="button" class="ai-mitra" aria-label="${esc(label)}"><img class="ai-mitra__mark" src="${MITRA_MARK}" width="24" height="24" alt=""></button>`;
}

export function dialog({ title, body, actions = '', id = 'dlg' } = {}) {
  return `<div class="scrim" data-dialog="${esc(id)}"><div class="dialog" role="dialog" aria-modal="true" aria-labelledby="${esc(id)}-t"><div class="dialog__head"><h2 class="dialog__title" id="${esc(id)}-t">${esc(title)}</h2>${iconButton({ name: 'close', label: 'Close', size: 'sm', attrs: { 'data-close': '' } })}</div><div class="dialog__body">${body}</div>${actions ? `<div class="dialog__foot">${actions}</div>` : ''}</div></div>`;
}
