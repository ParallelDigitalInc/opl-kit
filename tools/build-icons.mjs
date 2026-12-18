// Builds the kit's icon set from @iconify-json/solar (Solar, Linear style by default).
// Writes assets/icons/<name>.svg (for developers) and js/icons.js (inline map for prototypes).
// All icons draw in currentColor, 24 viewBox. Strokes follow Solar's own proportions at any size.
// Run: node tools/build-icons.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const set = JSON.parse(readFileSync(join(root, 'node_modules/@iconify-json/solar/icons.json'), 'utf8'));

// Names as they appear in the OPL Figma files (Solar library, Style=Linear).
const LINEAR = `play pause
unread
shield-minus alarm
double-alt-arrow-up double-alt-arrow-down

home-angle round-graph bill buildings banknote-2 banknote hand-stars pie-chart shield-star shop-2 feed
headphones-round-sound headphones-round settings bell chat-round-dots magnifer bookmark menu-dots
alt-arrow-down alt-arrow-right alt-arrow-left arrow-left arrow-right users-group-two-rounded user-plus-rounded
smile-circle widget-6 clock-circle microphone trash-bin-minimalistic upload add-circle add filter sort pen-2
verified-check gallery map global plain radar expressionless-circle sale-square stopwatch
close-circle check-circle danger-triangle danger-circle info-circle eye eye-closed lock-keyhole-minimalistic
wi-fi-router wi-fi-off refresh share download-minimalistic document-text phone letter star map-point case
user-rounded users-group-rounded layers-minimalistic alt-arrow-up bolt-circle water cpu pen-new-square document-add arrow-right-up hand-heart medal-ribbon-star link copy box question-circle hourglass user-check-rounded incognito
shield-check forbidden-circle tuning-2 close sidebar-minimalistic
widget hand-money clipboard-list wallet-money pen-2
sale gift calendar medal-ribbon
bill-list chart-2 card money-bag bolt
shop course-up case-round
maximize-square-minimalistic minimize-square-minimalistic smartphone history arrow-up like dislike
monitor cloud lightbulb plug-circle heart-pulse graph-up home-2
chart-square clipboard-check notification-lines-remove wallet-2
shield-keyhole-minimalistic stars camera routing-2 delivery diploma-verified magic-stick gallery-remove list chat-round-line user user-plus pen inbox lock-keyhole lock-keyhole-unlocked notebook card-search hamburger-menu hourglass-line box-minimalistic radar
`.trim().split(/\s+/);

// On-state variants (saved bookmark, active nav). Proposed: pending Shreya's ruling on Bold for on-states.
// Active nav tabs use the filled (Bold) style (Shreya, 11 Dec: "footer needs to be fill icon").
const BOLD = ['bookmark', 'menu-dots', 'home-angle', 'star', 'verified-check', 'check-circle', 'danger-triangle', 'info-circle', 'close-circle', 'widget', 'hand-money', 'clipboard-list', 'wallet-money', 'banknote-2', 'shop', 'course-up', 'case-round', 'chart-square', 'bill-list', 'clipboard-check', 'card', 'users-group-rounded', 'global', 'chart-2', 'document-text', 'shield-check', 'medal-ribbon-star', 'shield-minus', 'lightbulb'];

// Figma name -> Solar package name, where the package spells it differently.
const ALIAS = { magnifer: 'magnifier', 'sidebar-minimalistic': 'panel-left' };

const outDir = join(root, 'assets/icons');
mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir)) if (f.endsWith('.svg')) unlinkSync(join(outDir, f));

const map = {};
const missing = [];
const add = (name, style) => {
  const key = `${ALIAS[name] || name}-${style}`;
  const icon = set.icons[key];
  if (!icon) return missing.push(key);
  const id = style === 'linear' ? name : `${name}-${style}`;
  map[id] = icon.body;
  const w = icon.width || set.width || 24, h = icon.height || set.height || 24;
  writeFileSync(join(outDir, `${id}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none">${icon.body}</svg>\n`);
};
LINEAR.forEach((n) => add(n, 'linear'));
// Kit-made icons, built from Solar parts where Solar has no such glyph. money-bag-rupee (Shreya, 17 Dec: GST "shouldn't
// use a dollar sign… I want rupee symbol in it"): Solar money-bag outline with Solar rupee-linear's ₹ scaled 0.78 into
// the bag, same 1.5 stroke. Draft; Shreya refines it in Figma (playground 7, Shreya's Coffee Nook, 1161:5408).
const CUSTOM = { 'money-bag-rupee': '<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="M10 22H14C17.7712 22 19.6569 22 20.8284 20.8284C22 19.6569 22 17.7712 22 14C22 10.2288 22 8.34315 20.8284 7.17157C19.6569 6 17.7712 6 14 6H10C6.22876 6 4.34315 6 3.17157 7.17157C2 8.34315 2 10.2288 2 14C2 17.7712 2 19.6569 3.17157 20.8284C4.34315 22 6.22876 22 10 22Z"/><path d="M16 6C16 4.11438 16 3.17157 15.4142 2.58579C14.8284 2 13.8856 2 12 2C10.1144 2 9.17157 2 8.58579 2.58579C8 3.17157 8 4.11438 8 6"/><path d="M9.563 10.002H11.318C12.502 10.002 13.463 10.963 13.463 12.148C13.463 13.332 12.502 14.293 11.318 14.293H9.563L13.268 17.997"/><path d="M9.563 10.002H14.438"/><path d="M9.563 12.148H14.438"/></g>' };
for (const [id, b] of Object.entries(CUSTOM)) { map[id] = b; writeFileSync(join(outDir, `${id}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">${b}</svg>\n`); }
BOLD.forEach((n) => add(n, 'bold'));
// Finance Hub's own Finance tab icon (a case with a rupee, drawn for OPL, Shreya 12 Dec) lives in its app.js; the
// platform footer needs it in every hub, so it is read from there rather than copied
const fin = readFileSync(join(root, 'screens/loan-application/app.js'), 'utf8');
for (const id of ['case-rupee', 'case-rupee-bold']) {
  const m = fin.match(new RegExp(`ICONS\\['${id}'\\] = \`([^\`]+)\``));
  if (m) map[id] = m[1]; else missing.push(id);
}

const js = `// Generated by tools/build-icons.mjs from @iconify-json/solar. Do not edit by hand.
// icon('bookmark') -> inline SVG string in currentColor. Sizes follow the DS: 16, 20, 24.
export const ICONS = ${JSON.stringify(map)};
export function icon(name, size = 20, label = '') {
  const body = ICONS[name];
  if (!body) { console.warn('[opl-kit] unknown icon', name); return ''; }
  const a11y = label ? \`role="img" aria-label="\${label}"\` : 'aria-hidden="true"';
  return \`<svg class="icon" width="\${size}" height="\${size}" viewBox="0 0 24 24" fill="none" \${a11y} focusable="false">\${body}</svg>\`;
}
`;
writeFileSync(join(root, 'js/icons.js'), js);
console.log(`${Object.keys(map).length} icons written${missing.length ? `; missing: ${missing.join(', ')}` : ''}`);
