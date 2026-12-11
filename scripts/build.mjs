#!/usr/bin/env node
// Baut die Seite ohne Abhängigkeiten.
//   node scripts/build.mjs                  index.html, css/site.css, js/site.js
//   node scripts/build.mjs --preview name   nur preview-name.html (CSS, JS, Schriften inline)
// Ohne --preview wird bei jedem Problem, das die Seite beschädigen würde, nichts geschrieben (Exit 1).
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

const ROOT = path.resolve(import.meta.dirname, '..');
const at = (...parts) => path.join(ROOT, ...parts);

const SECTIONS = [
  // [Dateiname, Anker-ID]
  ['hero', 'start'],
  ['highlights', 'highlights'],
  ['projekte', 'projekte'],
  ['filme', 'filme'],
  ['ueber', 'ueber'],
  ['kontakt', 'kontakt'],
];

function usage(message) {
  console.error(`${message}\nAufruf: node scripts/build.mjs [--preview <name>]`);
  process.exit(2);
}

// Unbekannte Argumente brechen ab, damit ein Tippfehler nie index.html überschreibt.
let preview = null;
const args = process.argv.slice(2);
if (args.length) {
  const [flag, name, ...rest] = args[0].startsWith('--preview=') ? ['--preview', args[0].slice(10), ...args.slice(1)] : args;
  if (flag !== '--preview' || rest.length || !/^[\w-]+$/.test(name ?? '')) usage(`Ungültige Argumente: ${args.join(' ')}`);
  preview = name;
}

let warnings = 0;
let errors = 0; // Probleme, die eine beschädigte Seite ergäben
const warn = (message) => {
  warnings++;
  console.warn(`WARNUNG: ${message}`);
};
const fail = (message) => {
  errors++;
  warn(message);
};

let lib;
let layout;
try {
  lib = await import(pathToFileURL(at('src/lib.mjs')).href);
  layout = (await import(pathToFileURL(at('src/layout.mjs')).href)).default;
} catch (error) {
  console.error(`FEHLER: src/lib.mjs oder src/layout.mjs lässt sich nicht laden: ${error.message}`);
  process.exit(1);
}

/* ---------- Daten ---------- */

const readJson = async (file) => JSON.parse(await readFile(at(file), 'utf8'));

let portfolio;
try {
  portfolio = await readJson('data/portfolio.json');
  if (!Array.isArray(portfolio.projects)) throw new Error('"projects" fehlt');
} catch (error) {
  console.error(`FEHLER: data/portfolio.json: ${error.message}`);
  process.exit(1);
}

// Die Platzhalter-Texte der Fixture gibt es nur in der Vorschau.
let seite;
for (const file of preview ? ['data/seite.json', 'work/neu/seite.fixture.json'] : ['data/seite.json']) {
  try {
    seite = await readJson(file);
    if (file !== 'data/seite.json') warn(`data/seite.json nicht nutzbar, verwende ${file}`);
    break;
  } catch (error) {
    fail(`${file}: ${error.message}`);
  }
}
seite = { name: 'Logge', claim: '', intro: '', about: [], facts: [], timeline: [], partners: [], contacts: [], ...seite };

/** Jeder Abschnitt bekommt frische Kopien, damit Sortieren/Ändern andere nicht trifft. */
function makeCtx() {
  const data = structuredClone(portfolio);
  return {
    portfolio: data,
    projects: data.projects,
    seite: structuredClone(seite),
    cards: lib.cards(data),
    featured: lib.featured(data),
    films: lib.films(data),
    counts: lib.counts(data),
    esc: lib.esc,
    img: lib.img,
    icon: lib.icon,
    logo: lib.logo,
    extern: lib.extern,
    tabHint: lib.tabHint,
    preview: Boolean(preview),
  };
}

/* ---------- Abschnitte ---------- */

const parts = [];
for (const [name, anchor] of SECTIONS) {
  try {
    const file = at('src/sections', `${name}.mjs`);
    if (!existsSync(file)) throw new Error(`src/sections/${name}.mjs fehlt`);
    const { default: render } = await import(pathToFileURL(file).href);
    if (typeof render !== 'function') throw new Error('kein "export default function render(ctx)"');
    const html = await render(makeCtx());
    if (typeof html !== 'string' || !html.trim()) throw new Error('render() liefert keinen HTML-String');
    if (!html.includes(`id="${anchor}"`)) fail(`${name}: id="${anchor}" fehlt, Navigation und Anker zeigen ins Leere`);
    parts.push(html.trim());
  } catch (error) {
    const where = error.stack?.split('\n').find((line) => line.includes('/src/'))?.trim() ?? '';
    fail(`Abschnitt ${name} übersprungen: ${error.message} ${where}`);
  }
}

/* ---------- CSS und JS bündeln ---------- */

/** base zuerst, dann in Abschnittsreihenfolge, dann der Rest alphabetisch. */
async function sources(dir, ext) {
  const order = ['base', ...SECTIONS.map(([name]) => name)];
  const rank = (file) => {
    const i = order.indexOf(path.basename(file, ext));
    return i < 0 ? order.length : i;
  };
  const files = (await readdir(at(dir)).catch(() => [])).filter((f) => f.endsWith(ext) && !f.startsWith('.'));
  files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  for (const [name] of SECTIONS) if (!files.includes(name + ext)) fail(`${dir}/${name}${ext} fehlt`);
  return Promise.all(files.map(async (file) => ({ file: `${dir}/${file}`, code: await readFile(at(dir, file), 'utf8') })));
}

/** Grobe Prüfung, damit eine halb geschriebene Datei nicht alle folgenden Regeln zerstört. */
function checkCss(code) {
  let depth = 0;
  let quote = '';
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (c === '\\') i++;
    else if (quote) {
      if (c === quote) quote = '';
      else if (c === '\n') return 'Zeichenkette nicht geschlossen';
    } else if (c === '/' && code[i + 1] === '*') {
      const end = code.indexOf('*/', i + 2);
      if (end < 0) return 'Kommentar nicht geschlossen';
      i = end + 1;
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth < 0) return 'eine "}" zu viel';
  }
  if (quote) return 'Zeichenkette nicht geschlossen';
  return depth ? `${depth} "}" fehlt` : null;
}

let css = '';
for (const { file, code } of await sources('src/css', '.css')) {
  const problem = checkCss(code);
  if (problem) fail(`${file} übersprungen: ${problem}`);
  else css += `/* === ${file} === */\n${code.trimEnd()}\n`;
}

let js = '';
for (const { file, code } of await sources('src/js', '.js')) {
  try {
    new vm.Script(`(function () {\n${code}\n})`, { filename: file });
  } catch (error) {
    fail(`${file} übersprungen: ${error.message}`);
    continue;
  }
  // Eigene IIFE je Datei; ein Laufzeitfehler stoppt die anderen Dateien nicht.
  js += `/* === ${file} === */\n;(() => { try { (() => {\n${code.trimEnd()}\n})(); } catch (error) { console.error(${JSON.stringify(file)}, error); } })();\n`;
}

/* ---------- Seite schreiben und prüfen ---------- */

const body = parts.join('\n\n');
const hash = (text) => createHash('sha1').update(text).digest('hex').slice(0, 8);

// Vorschau: Das CSS steht im HTML im Wurzelordner (../ entfällt), und die Schriften werden
// eingebettet, weil Browser sie bei file:// sonst blockieren.
async function previewCss() {
  let out = css.replace(/url\(\s*(["']?)\.\.\//g, 'url($1');
  for (const [match, file] of [...out.matchAll(/url\(["']?(assets\/fonts\/[\w.-]+\.woff2)["']?\)/g)]) {
    const data = await readFile(at(file)).catch(() => null);
    if (data) out = out.replace(match, () => `url("data:font/woff2;base64,${data.toString('base64')}")`);
  }
  return out;
}

const html = preview
  ? layout({ ctx: makeCtx(), body, css: await previewCss(), js, preview: true })
  : layout({ ctx: makeCtx(), body, cssHref: `css/site.css?v=${hash(css)}`, jsHref: `js/site.js?v=${hash(js)}` });

const ids = [...html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').matchAll(/\sid="([^"]*)"/g)].map((m) => m[1]);
const doubled = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
if (doubled.length) fail(`Doppelte IDs: ${doubled.join(', ')}`);

const refs = new Set();
for (const [, attr, value] of body.matchAll(/\s(src|srcset|href|poster|data-src)="([^"]*)"/g)) {
  const urls = attr === 'srcset' ? value.split(',').map((v) => v.trim().split(/\s+/)[0]) : [value];
  for (const url of urls) if (url && !/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(url)) refs.add(url.split(/[?#]/)[0]);
}
for (const [, url] of css.matchAll(/url\(\s*["']?(?!data:|https?:|#)([^"')?#]+)/g)) refs.add(path.posix.join('css', url));
for (const ref of refs) {
  let file = ref;
  try { file = decodeURI(ref); } catch { /* so lassen */ }
  if (file.startsWith('/') || file.startsWith('..')) fail(`Pfad muss relativ zum Repo-Wurzelordner sein: ${ref}`);
  else if (!existsSync(at(file))) fail(`Verweis auf fehlende Datei: ${ref}`);
}
if (lib.missingImages.size) fail(`Fehlende Bilder: ${[...lib.missingImages].join(', ')}`);

if (preview) {
  await writeFile(at(`preview-${preview}.html`), html);
  console.log(`preview-${preview}.html: ${parts.length}/${SECTIONS.length} Abschnitte, Warnungen: ${warnings}`);
} else {
  if (errors) {
    console.error(`FEHLER: ${errors} Problem(e), nichts geschrieben.`);
    process.exit(1);
  }
  const images = await readdir(at('assets/img/projects')).catch(() => []);
  const stale = [];
  for (const file of images.filter((f) => f.endsWith('.webp') && !f.endsWith('-640.webp'))) {
    const small = file.replace(/\.webp$/, '-640.webp');
    const [a, b] = await Promise.all([stat(at('assets/img/projects', file)), stat(at('assets/img/projects', small)).catch(() => null)]);
    if (!b || b.mtimeMs < a.mtimeMs) stale.push(file);
  }
  if (stale.length) warn(`-640-Varianten fehlen oder sind veraltet (node scripts/thumbs.mjs): ${stale.join(', ')}`);

  await mkdir(at('css'), { recursive: true });
  await mkdir(at('js'), { recursive: true });
  await writeFile(at('css/site.css'), css);
  await writeFile(at('js/site.js'), js);
  await writeFile(at('index.html'), html);
  console.log(`index.html, css/site.css, js/site.js: ${parts.length}/${SECTIONS.length} Abschnitte, Warnungen: ${warnings}`);
}
