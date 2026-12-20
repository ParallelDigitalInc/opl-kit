#!/usr/bin/env node
/* One offline HTML of the whole prototype (Shreya, 18 Dec: "One single HTML I can share with them").
   It opens from disk with no server and no internet: every page, script, style, image, font, model and video of the
   committed prototype is inside the file, and a small loader inside it stands in for the web server.

   How it works
   - Build time (this script): takes the committed tree (git archive of HEAD, so nothing local or uncommitted gets in),
     bundles each page's modules into one script (esbuild), vendors the two things that came from the internet
     (Lottie, the fonts), and writes every file into one JSON inside the HTML.
   - Open time (the loader in the HTML): each page runs in a frame built from its HTML (srcdoc). Files are handed out
     as blob URLs. The pages see their own address as https://opl.invalid/<path> (a name that never resolves), so the
     shell's views, last screens, hub links and Present mode work as on the live link: `location` and
     `history.replaceState` in the pages' scripts point at a stand-in for that address (esbuild `define`), and the
     places that load files (img/src, innerHTML, styles, fetch, XHR, Audio, iframes) are given blob URLs.

   Use:  npm i --no-save esbuild   (or ESBUILD_DIR=<folder with node_modules/esbuild>)
         node tools/build-offline.mjs [out.html]
   Default out: offline/OPL-prototype-offline.html (not committed). */
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.resolve(process.argv[2] || path.join(REPO, 'offline', 'OPL-prototype-offline.html'));
const req = createRequire(process.env.ESBUILD_DIR ? path.join(process.env.ESBUILD_DIR, 'x.js') : path.join(REPO, 'x.js'));
const esbuild = req('esbuild');
const V = 'https://opl.invalid';
const ROOTS = ['app', 'screens', 'ports', 'js', 'css', 'assets'];
const LOTTIE = 'https://cdnjs.cloudflare.com/ajax/libs/lottie-web/5.12.2/lottie.min.js';

// ---------- the committed tree ----------
const SRC = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'opl-offline-'))); // real path: macOS tmp is a symlink
execSync(`git -C "${REPO}" archive HEAD ${ROOTS.join(' ')} | tar -x -C "${SRC}"`);
const walk = (d) => fs.readdirSync(path.join(SRC, d), { withFileTypes: true }).flatMap((e) => {
  const p = `${d}/${e.name}`;
  if (/ \d+(\.|$)/.test(e.name) || e.name.startsWith('.') || /\.md$/.test(e.name)) return []; // Finder duplicates, notes
  return e.isDirectory() ? walk(p) : [p];
});
const files = ROOTS.filter((r) => fs.existsSync(path.join(SRC, r))).flatMap(walk);
const read = (p) => fs.readFileSync(path.join(SRC, p));
const TEXT = /\.(html|css|js|mjs|json|svg|txt)$/;
const MIME = { html: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', wav: 'audio/wav', glb: 'model/gltf-binary', gltf: 'model/gltf+json', hdr: 'application/octet-stream', txt: 'text/plain', ico: 'image/x-icon' };
const mimeOf = (p) => MIME[p.split('.').pop().toLowerCase()] || 'application/octet-stream';

const vfs = {}; // path -> [mime, 't' | 'b', text | base64]
const putText = (p, t, mime = mimeOf(p)) => { vfs[p] = [mime, 't', t]; };
const putBin = (p, buf, mime = mimeOf(p)) => { vfs[p] = [mime, 'b', Buffer.from(buf).toString('base64')]; };

// Every asset goes in, except an original kept beside a copy that the pages use instead (a .png whose .webp the code
// names, while nothing names the .png), so those don't double the file. Files named by number in code (p/38.jpg) stay.
const corpus = files.filter((p) => /\.(html|css|js|json)$/.test(p) && !p.includes('/vendor/')).map((p) => read(p).toString()).join('\n');
let skipped = 0;
// Lighter file (Shreya, 20 Dec: "make the loading lighter"): photos are re-saved for the screen (JPEG quality 75, at most
// 1600px on the long side) and PNGs over 1600px are scaled down, with macOS sips, in this file only; the sources keep
// their full quality. Same format and name, so nothing that points at them changes; a smaller result is used only.
const slimmed = { before: 0, after: 0, n: 0 };
function slim(p) {
  const buf = read(p); const ext = path.extname(p).toLowerCase();
  if (!/^\.(jpe?g|png)$/.test(ext) || buf.length < 80000 || process.platform !== 'darwin') return buf;
  const src = path.join(SRC, p); const out = path.join(os.tmpdir(), `opl-slim-${process.pid}${ext}`);
  try {
    const dims = execSync(`sips -g pixelWidth -g pixelHeight "${src}"`).toString().match(/\d+/g).slice(-2).map(Number);
    const big = Math.max(...dims) > 1600;
    if (ext === '.png' && !big) return buf;
    execSync(`sips ${ext === '.png' ? '' : '-s formatOptions 75'} ${big ? '-Z 1600' : ''} "${src}" --out "${out}"`, { stdio: 'ignore' });
    const small = fs.readFileSync(out); fs.rmSync(out, { force: true });
    if (small.length >= buf.length) return buf;
    slimmed.before += buf.length; slimmed.after += small.length; slimmed.n += 1; return small;
  } catch (_) { return buf; }
}
for (const p of files) {
  if (/\.(html|js|mjs)$/.test(p)) continue; // pages and scripts are rebuilt below
  if (p.endsWith('.css') || p.endsWith('.json')) { putText(p, read(p).toString()); continue; }
  const stem = p.replace(/\.[^./]+$/, '');
  const replaced = !corpus.includes(path.basename(p)) && files.some((q) => q !== p && q.replace(/\.[^./]+$/, '') === stem && corpus.includes(path.basename(q)));
  if (replaced) { skipped += 1; continue; }
  if (TEXT.test(p)) putText(p, read(p).toString()); else putBin(p, slim(p));
}
console.log(`images: ${(slimmed.before / 1048576).toFixed(1)} MB -> ${(slimmed.after / 1048576).toFixed(1)} MB in this file (${slimmed.n} slimmed)`);

// fonts: the desktop Discovery port asked Google Fonts for the kit's two families; the kit has them locally
const base = read('css/base.css').toString();
putText('css/__fonts-offline.css', (base.match(/@font-face\s*{[^}]*}/g) || []).join('\n'));
// Lottie, for the BMR intro's confetti
const lottie = await fetch(LOTTIE).then((r) => { if (!r.ok) throw new Error(`Lottie: ${r.status}`); return r.text(); });
putText('ports/bmr-intro/__vendor/lottie.min.js', lottie);

// ---------- scripts ----------
const DEFINE = { location: '__loc', 'window.location': '__loc', 'document.location': '__loc', 'history.replaceState': '__hist.replaceState', 'history.pushState': '__hist.pushState' };
const rel = (from, to) => path.posix.normalize(path.posix.join(path.posix.dirname(from), to));
const own = (p) => p.replace(/[?#].*$/, '');
// Plain scripts are left as written (re-printing older-style scripts can change them), apart from `location.` and
// `window.location.`, which point at the page's address on the prototype; history is handled in the frame itself.
const classic = async (code) => code.replace(/(^|[^\w$.'"])(?:window\.)?location(?=\s*\.)/g, '$1__loc');

// a module's own address (import.meta.url) is its address on the prototype; a cache-buster on a dynamic import goes
const prep = (code, vp) => code.replace(/\bimport\.meta\.url\b/g, JSON.stringify(`${V}/${vp}`))
  .replace(/\bimport\(`(\.{1,2}\/[^`$?]+)(?:\?[^`$]*)?\$\{[^`]*?\}`\)/g, (m, p) => `import(${JSON.stringify(p)})`); // and its ?v= (shell.js MITRA_V, 20 Dec)

async function bundle(page, mods, importmap) {
  const virt = new Map(); // inline module scripts
  const entry = mods.map((m, k) => { if (m.code != null) { const id = `${page}#inline${k}.js`; virt.set(id, m.code); return `import ${JSON.stringify(`virt:${id}`)};`; } return `import ${JSON.stringify(`/${m.src}`)};`; }).join('\n');
  const plugin = {
    name: 'opl',
    setup(b) {
      b.onResolve({ filter: /^virt:/ }, (a) => ({ path: a.path.slice(5), namespace: 'virt' }));
      b.onLoad({ filter: /.*/, namespace: 'virt' }, (a) => ({ contents: prep(virt.get(a.path), page), loader: 'js', resolveDir: path.join(SRC, path.posix.dirname(page)) }));
      b.onResolve({ filter: /^[^./]/ }, (a) => { if (a.kind === 'entry-point' || !importmap[a.path]) return undefined; return { path: path.join(SRC, rel(page, importmap[a.path])) }; });
      b.onResolve({ filter: /^\/[^/]/ }, (a) => (a.path.startsWith(SRC) ? undefined : { path: path.join(SRC, a.path) }));
      b.onLoad({ filter: /\.m?js$/ }, (a) => {
        const vp = path.relative(SRC, a.path).split(path.sep).join('/');
        return { contents: prep(fs.readFileSync(a.path, 'utf8'), vp), loader: 'js' };
      });
    },
  };
  const r = await esbuild.build({ stdin: { contents: entry, resolveDir: SRC, sourcefile: `${page}.entry.js`, loader: 'js' }, bundle: true, format: 'esm', platform: 'browser', target: 'esnext', write: false, define: DEFINE, plugins: [plugin], logLevel: 'error', legalComments: 'none' });
  return r.outputFiles[0].text;
}

// ---------- pages ----------
// the landing's About us page too (20 Dec demo call: About showed "This page is not in the offline copy")
const PAGES = files.filter((p) => /^(app|screens\/[^/]+|ports\/[^/]+)\/index\.html$/.test(p) || p === 'screens/landing/about.html');
const fileTok = (p) => `@@FILE:${p}@@`;
const local = (page, u) => { if (!u || /^(https?:|data:|blob:|#|mailto:|tel:|javascript:|\$\{)/i.test(u) || u.includes('${')) return null; const p = own(rel(page, u)); return vfs[p] ? p : null; };
const urls = (page, css) => css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, q, u) => { const p = local(page, u); return p ? `url(${fileTok(p)})` : m; });

for (const page of PAGES) {
  let html = read(page).toString();
  let importmap = {};
  const mods = [];
  let placed = false;
  const out = [];
  // split into script elements and the markup between them; markup gets its files swapped, scripts are rebuilt
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let last = 0; let m;
  const fixMarkup = (s) => urls(page, s
    .replace(/<link\b[^>]*>/gi, (tag) => {
      const relAttr = (tag.match(/\srel=["']?([^"'\s>]+)/i) || [])[1] || ''; const href = (tag.match(/\shref=["']([^"']+)["']/i) || [])[1] || '';
      if (/preload|prefetch|preconnect|modulepreload|dns-prefetch/i.test(relAttr)) return '';
      if (/stylesheet/i.test(relAttr)) { if (/fonts\.googleapis/.test(href)) return `<link rel="stylesheet" href="${fileTok('css/__fonts-offline.css')}">`; const p = local(page, href); return p ? tag.replace(href, fileTok(p)) : tag; }
      const p = local(page, href); return p ? tag.replace(href, fileTok(p)) : tag;
    })
    .replace(/(<(?!a\b|area\b)[a-z][^>]*?\s(?:src|poster)=)(["'])([^"']+)\2/gi, (all, pre, q, u) => { const hash = u.includes('#') ? u.slice(u.indexOf('#')) : ''; const p = local(page, u); return p ? `${pre}${q}${fileTok(p)}${hash}${q}` : all; })
    .replace(/(\ssrcset=)(["'])([^"']+)\2/gi, (all, pre, q, list) => pre + q + list.split(',').map((s) => { const t = s.trim().split(/\s+/); const p = local(page, t[0]); if (p) t[0] = fileTok(p); return t.join(' '); }).join(', ') + q));
  while ((m = re.exec(html))) {
    out.push(fixMarkup(html.slice(last, m.index))); last = re.lastIndex;
    const attrs = m[1]; const body = m[2];
    const type = ((attrs.match(/\stype=["']?([^"'\s>]+)/i) || [])[1] || '').toLowerCase();
    const src = (attrs.match(/\ssrc=["']([^"']+)["']/i) || [])[1];
    if (type === 'importmap') { importmap = JSON.parse(body).imports || {}; continue; }
    if (type === 'speculationrules') continue;
    if (type === 'module') {
      mods.push(src ? { src: own(rel(page, src)) } : { code: body });
      if (!placed) { out.push(`<script type="module" src="${fileTok(`__bundle/${page}.js`)}"></script>`); placed = true; }
      continue;
    }
    if (type && !/javascript|text\/javascript/.test(type)) { out.push(m[0]); continue; } // JSON data blocks and the like
    if (src) {
      if (src === LOTTIE) { out.push(`<script src="${fileTok('ports/bmr-intro/__vendor/lottie.min.js')}"></script>`); continue; }
      const p = own(rel(page, src)); const key = `__classic/${p}`;
      if (!vfs[key]) putText(key, await classic(read(p).toString()), 'text/javascript');
      out.push(`<script src="${fileTok(key)}"></script>`); continue;
    }
    out.push(`<script>${await classic(body)}</script>`);
  }
  out.push(fixMarkup(html.slice(last)));
  html = out.join('');
  if (mods.length) putText(`__bundle/${page}.js`, await bundle(page, mods, importmap), 'text/javascript');
  html = /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (h) => `${h}<script>@@BOOT@@</script>`) : `<script>@@BOOT@@</script>${html}`;
  putText(`__page/${page}`, html, 'text/html');
}

// ---------- the loader ----------
const LOADER = String.raw`(function () {
'use strict';
const V = ${JSON.stringify(V)};
const tag = document.getElementById('opl-files');
const RAW = JSON.parse(tag.textContent); tag.remove();
const BASEDIR = location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '');
const HOST = location.href.replace(/[#?].*$/, '');
const has = (p) => Object.prototype.hasOwnProperty.call(RAW, p);
const cache = new Map();
const bytes = (b) => { const s = atob(b); const a = new Uint8Array(s.length); for (let i = 0; i < s.length; i += 1) a[i] = s.charCodeAt(i); return a; };
const text = (p) => { const e = RAW[p]; return e[1] === 't' ? e[2] : new TextDecoder().decode(bytes(e[2])); };
const URLRE = /url\(\s*(['"]?)([^'")]+)\1\s*\)/g;
function toPath(u, base) {
  if (typeof u !== 'string' || !u || /^(data:|blob:|#|about:|javascript:|mailto:|tel:)/i.test(u)) return null;
  if (u.startsWith(BASEDIR)) u = u.slice(BASEDIR.length);
  let x; try { x = new URL(u, base); } catch (_) { return null; }
  if (x.origin !== V) return null;
  let p = decodeURIComponent(x.pathname.slice(1)); if (!p || p.endsWith('/')) p += 'index.html';
  return p;
}
function css(p) { const at = V + '/' + p; return text(p).replace(URLRE, (m, q, u) => { const r = toPath(u, at); return r && has(r) ? 'url(' + blob(r) + ')' : m; }); }
function blob(p) {
  if (cache.has(p)) return cache.get(p);
  const e = RAW[p];
  const b = e[0] === 'text/css' ? new Blob([css(p)], { type: 'text/css' }) : new Blob([e[1] === 't' ? e[2] : bytes(e[2])], { type: e[0] });
  const u = URL.createObjectURL(b); cache.set(p, u); return u;
}
const missing = new Set();
function map(u, base) {
  const p = toPath(u, base);
  if (!p || p.endsWith('.html')) return u;
  if (!has(p)) { if (!missing.has(p)) { missing.add(p); console.warn('[OPL offline] not in this file:', p); } return u; }
  let h = ''; try { h = new URL(u.startsWith(BASEDIR) ? u.slice(BASEDIR.length) : u, base).hash; } catch (_) { /* no hash */ }
  return blob(p) + h;
}
function page(href) {
  const x = new URL(href, V + '/');
  const p = toPath(x.href, V + '/');
  const key = '__page/' + p;
  if (!has(key)) { console.warn('[OPL offline] no page:', p); return '<p style="font:16px system-ui;padding:24px">This page is not in the offline copy.</p>'; }
  const boot = '(function(){top.__OPL.frame(window,' + JSON.stringify(x.origin + x.pathname + x.search) + ',' + JSON.stringify(x.hash) + ');})();';
  // the page's base is its address on the prototype, so its links, a.href, img.src and new URL(x, document.baseURI)
  // resolve as on the live link (a frame would otherwise resolve them against this file's own address)
  return text(key).replace(/@@FILE:([^@]+)@@/g, (m, q) => (has(q) ? blob(q) : (console.warn('[OPL offline] not in this file:', q), m)))
    .replace('<script>@@BOOT@@<\/script>', () => '<script>' + boot + '<\/script><base href="' + x.origin + x.pathname + x.search + '">');
}
const navs = new WeakMap();
function load(fr, href) { fr.__vurl = href; fr.srcdoc = page(href); }
function nav(win, url, force) {
  navs.set(win, (navs.get(win) || 0) + 1);
  let u = String(url);
  if (u.startsWith(HOST)) u = u.slice(HOST.length); // this file's own address (+#section): the page itself
  let x; try { x = new URL(u, win.__loc.href); } catch (_) { return; }
  if (x.origin !== V) { window.open(x.href, '_blank', 'noopener'); return; }
  const cur = new URL(win.__loc.href);
  if (!force && x.pathname === cur.pathname && x.search === cur.search && x.hash) { if (x.hash !== win.location.hash) win.location.hash = x.hash; return; }
  load(win.frameElement, x.href);
}

function frame(win, base0, hash0) {
  let base = base0;
  const L = win.location;
  // (a frame's relative URLs resolve against the file's address, so the frame's own is given whole)
  if (hash0) win.history.replaceState(null, '', 'about:srcdoc' + hash0);
  const vu = () => new URL(base);
  const loc = {
    get href() { return base + L.hash; }, set href(v) { nav(win, v); },
    get hash() { return L.hash; }, set hash(v) { L.hash = v; },
    get pathname() { return vu().pathname; }, get search() { return vu().search; },
    get origin() { return V; }, get host() { return vu().host; }, get hostname() { return vu().hostname; }, get protocol() { return 'https:'; }, get port() { return ''; },
    assign(v) { nav(win, v); }, replace(v) { nav(win, v); }, reload() { nav(win, base + L.hash, true); }, toString() { return this.href; },
  };
  const H = win.history;
  const state = (fn) => function (s, t, url) {
    if (url == null) return fn.call(H, s, t);
    const x = new URL(String(url), loc.href);
    if (x.origin !== V) return fn.call(H, s, t);
    base = x.origin + x.pathname + x.search;
    return fn.call(H, s, t, 'about:srcdoc' + x.hash);
  };
  win.__loc = loc;
  const rs = H.replaceState; const ps = H.pushState;
  H.replaceState = state(rs); H.pushState = state(ps); // however a page spells it (history., window.history.)
  win.__hist = H;
  const pf = win.performance; const byType = pf.getEntriesByType.bind(pf);
  const first = [{ name: base0 + hash0, entryType: 'navigation', type: 'navigate', activationStart: 0, startTime: 0 }];
  pf.getEntriesByType = (t) => (t === 'navigation' ? first : byType(t));
  patch(win, () => loc.href);
}

// (url() is written without quotes: it may sit inside a style="…" attribute, and blob URLs need none)
function patch(W, here) {
  const set = (o, k, wrap) => { const d = o && Object.getOwnPropertyDescriptor(o, k); if (!d || !d.set) return; Object.defineProperty(o, k, Object.assign({}, d, { set(v) { d.set.call(this, wrap.call(this, v)); } })); };
  const m = (v) => (typeof v === 'string' ? map(v, here()) : v);
  const mset = (v) => (typeof v === 'string' ? v.split(',').map((s) => { const t = s.trim().split(/\s+/); t[0] = map(t[0], here()); return t.join(' '); }).join(', ') : v);
  const murl = (v) => (typeof v === 'string' && v.includes('url(') ? v.replace(URLRE, (s, q, u) => { const r = map(u, here()); return r === u ? s : 'url(' + r + ')'; }) : v);
  const linkHref = (el, v) => { if (typeof v !== 'string') return v; if (/prefetch|preload|prerender|modulepreload/i.test(el.rel || '')) { const p = toPath(v, here()); if (p && !has(p)) return 'data:,'; } return map(v, here()); };
  [W.HTMLImageElement, W.HTMLSourceElement, W.HTMLMediaElement, W.HTMLScriptElement, W.HTMLEmbedElement, W.HTMLInputElement, W.HTMLTrackElement].forEach((C) => C && set(C.prototype, 'src', m));
  set(W.HTMLImageElement.prototype, 'srcset', mset); set(W.HTMLSourceElement.prototype, 'srcset', mset);
  set(W.HTMLVideoElement.prototype, 'poster', m);
  set(W.HTMLLinkElement.prototype, 'href', function (v) { return linkHref(this, v); });
  const ifr = Object.getOwnPropertyDescriptor(W.HTMLIFrameElement.prototype, 'src');
  Object.defineProperty(W.HTMLIFrameElement.prototype, 'src', Object.assign({}, ifr, {
    set(v) { const p = toPath(String(v), here()); if (p && has('__page/' + p)) load(this, new URL(String(v), here()).href); else ifr.set.call(this, v); },
    get() { return this.__vurl || ifr.get.call(this); },
  }));
  const sa = W.Element.prototype.setAttribute;
  W.Element.prototype.setAttribute = function (n, v) {
    const k = String(n).toLowerCase();
    if (typeof v === 'string') {
      if (k === 'src' && this instanceof W.HTMLIFrameElement) { this.src = v; return undefined; }
      if (k === 'src' || k === 'poster') v = m(v);
      else if (k === 'srcset') v = mset(v);
      else if ((k === 'href' || k === 'xlink:href') && !(this instanceof W.HTMLAnchorElement) && !(this instanceof W.HTMLAreaElement)) v = this instanceof W.HTMLLinkElement ? linkHref(this, v) : m(v);
      else if (k === 'style') v = murl(v);
    }
    return sa.call(this, n, v);
  };
  const fixHTML = (s) => (typeof s !== 'string' || s.length < 5 ? s : murl(s
    .replace(/(<iframe\b[^>]*?)\ssrc\s*=\s*(["'])([^"']*)\2/gi, (a, pre, q, u) => pre + ' data-opl-src=' + q + u + q)
    .replace(/(\s(?:src|poster)\s*=\s*)(["'])([^"']*)\2/gi, (a, pre, q, u) => pre + q + map(u, here()) + q)
    .replace(/(\ssrcset\s*=\s*)(["'])([^"']*)\2/gi, (a, pre, q, u) => pre + q + mset(u) + q)
    .replace(/(<(?!a\b|area\b)[a-z][\w-]*\b[^>]*?\s(?:xlink:)?href\s*=\s*)(["'])([^"']*)\2/gi, (a, pre, q, u) => pre + q + map(u, here()) + q)));
  const frames = (root) => { if (root && root.querySelectorAll) root.querySelectorAll('iframe[data-opl-src]').forEach((f) => { const u = f.getAttribute('data-opl-src'); f.removeAttribute('data-opl-src'); f.src = u; }); };
  const ih = Object.getOwnPropertyDescriptor(W.Element.prototype, 'innerHTML');
  Object.defineProperty(W.Element.prototype, 'innerHTML', Object.assign({}, ih, { set(v) { ih.set.call(this, this instanceof W.HTMLStyleElement ? murl(v) : this instanceof W.HTMLScriptElement ? v : fixHTML(v)); frames(this); } }));
  const sh = W.ShadowRoot && Object.getOwnPropertyDescriptor(W.ShadowRoot.prototype, 'innerHTML');
  if (sh) Object.defineProperty(W.ShadowRoot.prototype, 'innerHTML', Object.assign({}, sh, { set(v) { sh.set.call(this, fixHTML(v)); frames(this); } }));
  const oh = Object.getOwnPropertyDescriptor(W.Element.prototype, 'outerHTML');
  Object.defineProperty(W.Element.prototype, 'outerHTML', Object.assign({}, oh, { set(v) { const p = this.parentNode; oh.set.call(this, fixHTML(v)); frames(p); } }));
  const iah = W.Element.prototype.insertAdjacentHTML;
  W.Element.prototype.insertAdjacentHTML = function (pos, s) { const r = iah.call(this, pos, fixHTML(s)); frames(this.parentNode || this); return r; };
  const tc = Object.getOwnPropertyDescriptor(W.Node.prototype, 'textContent');
  Object.defineProperty(W.Node.prototype, 'textContent', Object.assign({}, tc, { set(v) { tc.set.call(this, this instanceof W.HTMLStyleElement ? murl(v) : v); } }));
  const CS = W.CSSStyleDeclaration.prototype; const sp = CS.setProperty;
  CS.setProperty = function (n, v, pr) { return sp.call(this, n, murl(v), pr); };
  ['cssText', 'background', 'backgroundImage', 'maskImage', 'webkitMaskImage', 'mask', 'webkitMask', 'listStyleImage', 'borderImage', 'content'].forEach((k) => set(CS, k, murl));
  const f0 = W.fetch.bind(W);
  W.fetch = function (input, init) { const u = typeof input === 'string' ? input : input instanceof W.URL ? input.href : input && input.url; const p = toPath(u, here()); return p && has(p) ? f0(blob(p), init) : f0(input, init); };
  const xo = W.XMLHttpRequest.prototype.open;
  W.XMLHttpRequest.prototype.open = function (meth, url) { const a = [].slice.call(arguments); a[1] = m(String(url)); return xo.apply(this, a); };
  const A = W.Audio;
  if (A) { W.Audio = function (src) { const a = new A(); if (src != null) a.src = src; return a; }; W.Audio.prototype = A.prototype; }
  // links to other pages of the prototype open here; a page that handles the tap itself (preventDefault) keeps it
  const pd = W.Event.prototype.preventDefault;
  W.Event.prototype.preventDefault = function () { this.__oplHandled = true; return pd.call(this); };
  W.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute('href'); if (!href || /^(javascript|mailto|tel):/i.test(href) || (a.target && a.target !== '_self')) return;
    let x; try { x = new URL(href, here()); } catch (_) { return; }
    if (x.origin !== V) return;
    pd.call(e); const n = navs.get(W) || 0;
    setTimeout(() => { if (e.__oplHandled || (navs.get(W) || 0) !== n) return; nav(W, x.href); }, 0);
  }, true);
  // anything else that would leave the page (a script setting the real location, a form): kept in the file
  if (W.navigation) W.navigation.addEventListener('navigate', (e) => {
    let d; try { d = new URL(e.destination.url); } catch (_) { return; }
    if (d.protocol === 'about:' || d.protocol === 'blob:' || d.protocol === 'javascript:' || d.protocol === 'data:') return;
    if (d.origin !== V && !d.href.startsWith(HOST)) return;
    if (!e.cancelable) return;
    e.preventDefault(); setTimeout(() => nav(W, d.href), 0);
  });
}

window.__OPL = { frame: frame, map: map };
const view = document.getElementById('opl-view');
// opened as it is, the file starts on the landing page in the desktop view (Shreya, 20 Dec)
load(view, V + '/app/' + (location.search || '?hub=landing&view=desktop') + location.hash);
view.addEventListener('load', () => { document.getElementById('opl-wait')?.remove(); try { view.contentWindow.focus(); } catch (_) { /* fine */ } });
})();`;

// ---------- write ----------
const json = JSON.stringify(vfs).replace(/</g, '\\u003c');
const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>OPL prototype</title>
<style>
html, body { margin: 0; height: 100%; background: #f4f6fb; }
#opl-view { position: fixed; inset: 0; width: 100%; height: 100%; border: 0; display: block; }
#opl-wait { position: fixed; inset: 0; display: grid; place-items: center; font: 15px/1.4 system-ui, sans-serif; color: #4a5568; }
</style>
</head>
<body>
<div id="opl-wait">Opening the OPL prototype…</div>
<iframe id="opl-view" title="OPL prototype" allow="fullscreen; autoplay; clipboard-write"></iframe>
<script type="application/json" id="opl-files">${json}</script>
<script>${LOADER}</script>
</body>
</html>
`;
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, doc);
fs.rmSync(SRC, { recursive: true, force: true });
const mb = (n) => `${(n / 1048576).toFixed(1)} MB`;
console.log(`${path.relative(REPO, OUT)}: ${mb(doc.length)} · ${PAGES.length} pages · ${Object.keys(vfs).length} files · ${skipped} unreferenced files left out`);
