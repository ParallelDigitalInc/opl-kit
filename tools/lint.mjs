// Kit lint: the self-check step of the learning loop (LEARNING.md).
// Scans the kit CSS and every screen (screens/**/*.css|html) for drift from DESIGN.md:
//   colour      no raw hex/rgb/hsl outside tokens.css: use colorScheme/appColors roles
//   palette     no --palette-* in components or screens: go through a role
//   radius      only var(--radius-*), 0, inherit or 50%
//   shadow      only named shadows (elevation/shadow/effects/stroke/focusRing); bare shadows must be 0-blur strokes
//   type        font / font-family / font-size only through textTheme, appText or --font-*
//   spacing     padding/margin/gap/inset in px must sit on the DS spacing scale
// Run: node tools/lint.mjs [extra files...]   Exit code 1 on errors.
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, extname } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCALE = new Set([0, 1, 2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 56, 64, 80, 96, 120]);
// 56+ are layout multiples of 8 for page gutters; components stay on the DS steps.

const walk = (d) => (existsSync(d) ? readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; }) : []);
const files = [
  ...walk(join(root, 'css')).filter((f) => f.endsWith('.css') && !f.endsWith('tokens.css')),
  // third-party files in a vendor/ folder (e.g. Swiper's stylesheet) are not held to the DS rules
  ...walk(join(root, 'screens')).filter((f) => ['.css', '.html'].includes(extname(f)) && !/[\\/]vendor[\\/]/.test(f)),
  ...process.argv.slice(2),
];

const findings = [];
const report = (file, line, rule, msg) => findings.push({ file: relative(root, file), line, rule, msg });

const stripVars = (v) => { let s = v, prev; do { prev = s; s = s.replace(/var\([^()]*(\([^()]*\))?[^()]*\)/g, ''); } while (s !== prev); return s; };
const splitTop = (v) => { const out = []; let depth = 0, cur = ''; for (const ch of v) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map((s) => s.trim()).filter(Boolean); };

function lintCss(file, css, lineOffset = 0) {
  css.split('\n').forEach((raw, i) => {
    const ln = i + 1 + lineOffset;
    const line = raw.replace(/\/\*.*?\*\//g, '');
    if (/\/\*\s*lint-ignore\s*\*\//.test(raw)) return;
    for (const m of line.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)/g)) {
      const [, prop, value] = m;
      if (prop.startsWith('--')) continue;
      const bare = stripVars(value);
      if (/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(bare)) report(file, ln, 'colour', `${prop}: raw colour. Use a colorScheme/appColors role.`);
      if (/--palette-/.test(value)) report(file, ln, 'palette', `${prop}: palette step used directly. Use a role.`);
      if (prop === 'border-radius' && !/^\s*(var\(--radius-[a-z]+\)|0|inherit|50%)(\s+(var\(--radius-[a-z]+\)|0))*\s*$/.test(value))
        report(file, ln, 'radius', `border-radius: ${value.trim()}. Use the radius scale (cards: --radius-card).`);
      if (prop === 'box-shadow' && value.trim() !== 'none') {
        for (const part of splitTop(value)) {
          if (/^var\(--(elevation|shadow|effects|stroke)-[a-zA-Z0-9]+\)$|^var\(--focusRing\)$/.test(part)) continue;
          const nums = stripVars(part).replace('inset', '').trim().split(/\s+/).filter(Boolean).map(parseFloat);
          if (nums.length >= 3 && nums[2] > 0) report(file, ln, 'shadow', `box-shadow part "${part}" is an ad-hoc shadow. Use elevation or a named shadow-* token.`);
        }
      }
      if (prop === 'font' && !/^\s*(var\(--(textTheme|appText)-[a-zA-Z]+\)|inherit)\s*$/.test(value)) report(file, ln, 'type', `font: ${value.trim()}. Use a textTheme slot.`);
      if (prop === 'font-family' && !/var\(--font-(ui|display)\)|inherit|monospace/.test(value)) report(file, ln, 'type', `font-family: ${value.trim()}. Use --font-ui or --font-display.`);
      if (prop === 'font-size') report(file, ln, 'type', `font-size set directly. Use a textTheme slot.`);
      if (/^(padding|margin|gap|row-gap|column-gap|inset|top|right|bottom|left)(-|$)/.test(prop) && !/^(top|right|bottom|left)$/.test(prop)) {
        for (const px of bare.matchAll(/(-?\d*\.?\d+)px/g)) {
          const n = Math.abs(parseFloat(px[1]));
          if (!SCALE.has(n)) report(file, ln, 'spacing', `${prop}: ${px[0]} is off the spacing scale.`);
        }
      }
    }
  });
}

for (const f of files) {
  const src = readFileSync(f, 'utf8');
  if (f.endsWith('.css')) lintCss(f, src);
  else {
    for (const m of src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) lintCss(f, m[1], src.slice(0, m.index).split('\n').length - 1);
    src.split('\n').forEach((l, i) => {
      for (const m of l.matchAll(/style="([^"]*)"/g)) lintCss(f, m[1], i);
      if (/phosphor|ph-[a-z]|streamline|material-icons|lucide/i.test(l)) report(f, i + 1, 'icons', 'Non-Solar icon set referenced. Use icon() from js/icons.js.');
      if (/fonts\.googleapis/.test(l)) report(f, i + 1, 'fonts', 'Google Fonts link. Fonts ship locally in assets/fonts.');
    });
  }
}

const byRule = findings.reduce((a, f) => ((a[f.rule] = (a[f.rule] || 0) + 1), a), {});
for (const f of findings) console.log(`${f.file}:${f.line}  [${f.rule}] ${f.msg}`);
console.log(`\nkit lint: ${files.length} files, ${findings.length} finding(s)${findings.length ? ' · ' + Object.entries(byRule).map(([k, v]) => `${k} ${v}`).join(', ') : ''}`);
process.exit(findings.length ? 1 : 0);
