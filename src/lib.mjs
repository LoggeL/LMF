// Gemeinsame Helfer für alle Abschnitte. Beschreibung: src/CONTRACT.md
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const KIND_LABEL = { spiele: 'Spiele', apps: 'Apps & Web', ki: 'KI & Tools', filme: 'Filme' };

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Text für HTML-Inhalt und Attributwerte maskieren. null/undefined ergibt ''. */
export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);
}

/* ---------- Links und Symbole ---------- */

export const isExternal = (url) => /^https?:\/\//i.test(url ?? '');

/** Attribute für fremde Seiten (neuer Tab). Interne Links bekommen nichts. */
export const extern = (url) => (isExternal(url) ? ' target="_blank" rel="noopener"' : '');

/** Hinweis für Screenreader, in den Linktext zu setzen. */
export const tabHint = (url) => (isExternal(url) ? '<span class="vh"> (neuer Tab)</span>' : '');

const ICONS = {
  arrow: '<path d="M7 17 17 7M8 7h9v9"/>',
  right: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  down: '<path d="M12 4v15M6 13l6 6 6-6"/>',
  prev: '<path d="m15 5-7 7 7 7"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  play: '<path d="M8 5v14l11-7z"/>',
  pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/>',
};
const SOLID = new Set(['play', 'pause']);

/** Inline-SVG: arrow, right, down, prev, next, play, pause. */
export function icon(name) {
  const body = ICONS[name];
  if (!body) throw new Error(`icon(): unbekanntes Symbol "${name}"`);
  const solid = SOLID.has(name) ? ' ic--solid' : '';
  return `<svg class="ic ic--${name}${solid}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
}

let logoPaths;
/** LMF-Logo als Inline-SVG in currentColor (Farbe über CSS `color` setzen). */
export function logo({ cls = 'logo' } = {}) {
  logoPaths ??= readFileSync(path.join(ROOT, 'assets/svg/logo.svg'), 'utf8').match(/<path\b[^>]*\/>/g).join('');
  return `<svg class="${esc(cls)}" viewBox="0 0 2510 1500" fill="currentColor" aria-hidden="true" focusable="false">${logoPaths}</svg>`;
}

/* ---------- Bilder ---------- */

const sizeCache = new Map();

function readSize(buf, ext) {
  if (ext === '.svg') {
    const tag = buf.toString('utf8').match(/<svg\b[^>]*>/i)?.[0] ?? '';
    const box = tag.match(/\bviewBox\s*=\s*["']\s*([^"']+)["']/i)?.[1].trim().split(/[\s,]+/).map(Number);
    if (box?.length === 4) return { width: Math.round(box[2]), height: Math.round(box[3]) };
    const w = parseFloat(tag.match(/\swidth\s*=\s*["']([\d.]+)/i)?.[1]);
    const h = parseFloat(tag.match(/\sheight\s*=\s*["']([\d.]+)/i)?.[1]);
    return w && h ? { width: Math.round(w), height: Math.round(h) } : null;
  }
  if (buf.length < 30) return null;
  if (buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') {
    const chunk = buf.toString('latin1', 12, 16);
    if (chunk === 'VP8X') return { width: buf.readUIntLE(24, 3) + 1, height: buf.readUIntLE(27, 3) + 1 };
    if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    if (chunk === 'VP8L') {
      const bits = buf.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
    }
    return null;
  }
  if (buf.toString('latin1', 1, 4) === 'PNG') return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  if (buf.toString('latin1', 0, 3) === 'GIF') return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker === 0xff) { i++; continue; }
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      }
      i += 2 + (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9) ? 0 : buf.readUInt16BE(i + 2));
    }
    return null;
  }
  const ispe = buf.indexOf('ispe'); // AVIF
  if (ispe > 0) return { width: buf.readUInt32BE(ispe + 8), height: buf.readUInt32BE(ispe + 12) };
  return null;
}

/** Maße einer Bilddatei (Pfad relativ zum Repo) oder null. */
export function imageSize(src) {
  const file = path.resolve(ROOT, src);
  if (!sizeCache.has(file)) {
    let size = null;
    try { size = readSize(readFileSync(file), path.extname(file).toLowerCase()); } catch { /* fehlt */ }
    sizeCache.set(file, size);
  }
  return sizeCache.get(file);
}

/** Pfad der kleinen Variante (<name>-640.webp), falls sie existiert, sonst null. */
export function smallVariant(src) {
  if (!src || /-640\.webp$/i.test(src)) return null;
  const small = src.replace(/\.(webp|png|jpe?g|avif)$/i, '-640.webp');
  return small !== src && existsSync(path.resolve(ROOT, small)) ? small : null;
}

/** Bilder, die img() nicht gefunden hat. build.mjs bricht darauf ab. */
export const missingImages = new Set();

/**
 * <img> mit width/height aus der Datei und srcset aus der -640-Variante.
 * src: Pfad relativ zum Repo ("assets/img/projects/x.webp"). Fehlt die Datei: ''.
 * Optionen: alt, sizes, lazy (Standard true), cls, small (nur 640er laden),
 * priority (fetchpriority=high), style.
 */
export function img(src, { alt = '', sizes, lazy = true, cls, small = false, priority = false, style } = {}) {
  if (!src) return '';
  if (!existsSync(path.resolve(ROOT, src))) {
    missingImages.add(src);
    console.warn(`WARNUNG: Bild fehlt: ${src}`);
    return '';
  }
  const variant = smallVariant(src);
  const use = small && variant ? variant : src;
  const dim = imageSize(use);
  const attrs = [`src="${esc(encodeURI(use))}"`];
  if (!small && variant) {
    const vw = imageSize(variant)?.width;
    if (vw && dim && vw < dim.width) {
      attrs.push(`srcset="${esc(encodeURI(variant))} ${vw}w, ${esc(encodeURI(src))} ${dim.width}w"`);
      attrs.push(`sizes="${esc(sizes ?? '100vw')}"`);
    }
  }
  if (dim) attrs.push(`width="${dim.width}"`, `height="${dim.height}"`);
  attrs.push(`alt="${esc(alt)}"`);
  if (cls) attrs.push(`class="${esc(cls)}"`);
  if (style) attrs.push(`style="${esc(style)}"`);
  if (lazy) attrs.push('loading="lazy"');
  if (priority) attrs.push('fetchpriority="high"');
  attrs.push('decoding="async"');
  return `<img ${attrs.join(' ')}>`;
}

/* ---------- Daten ---------- */

/** Nimmt portfolio ({ projects }), ctx ({ portfolio }) oder direkt ein Array. */
function projectsOf(data) {
  const list = Array.isArray(data) ? data : (data?.projects ?? data?.portfolio?.projects);
  if (!Array.isArray(list)) throw new Error('Keine Projektliste in den Daten');
  return list;
}

const SHAREX = /^sharex-/;
const NUMBER = { 2: 'Zwei', 3: 'Drei', 4: 'Vier' };

function sharexGroup(list) {
  const items = list.map((p) => ({
    id: p.id,
    label: p.title.split('·').pop().trim(),
    title: p.title,
    text: p.text,
    url: p.url,
    urlLabel: p.urlLabel,
    repo: p.repo ?? null,
    image: p.image ?? null,
    alt: p.alt ?? '',
  }));
  const labels = items.map((i) => i.label);
  const n = NUMBER[items.length] ?? String(items.length);
  return {
    id: 'sharex',
    title: `ShareX: ${n.toLowerCase()} Designs`,
    kind: 'apps',
    tags: ['Designkonzept'],
    year: Math.max(...list.map((p) => p.year)),
    text: `${n} inoffizielle Konzepte für die ShareX-Website: ${labels.slice(0, -1).join(', ')} und ${labels.at(-1)}.`,
    url: items[0].url,
    urlLabel: 'Ansehen',
    repo: null,
    image: items[0].image,
    alt: items[0].alt,
    youtube: null,
    featured: null,
    isNew: list.some((p) => p.isNew),
    group: true,
    items,
  };
}

/** Projektkarten ohne Filme in Datenreihenfolge; die sharex-* sind eine Gruppenkarte (group: true, items). */
export function cards(data) {
  const list = projectsOf(data).filter((p) => p.kind !== 'filme');
  const sharex = list.filter((p) => SHAREX.test(p.id));
  if (sharex.length < 2) return list.map((p) => ({ ...p, group: false, items: null }));
  const out = [];
  for (const p of list) {
    if (!SHAREX.test(p.id)) out.push({ ...p, group: false, items: null });
    else if (p === sharex[0]) out.push(sharexGroup(sharex));
  }
  return out;
}

/** Die Highlights: Projekte mit featured 1 bis 6, danach sortiert. */
export function featured(data) {
  return projectsOf(data)
    .filter((p) => Number.isInteger(p.featured) && p.kind !== 'filme')
    .sort((a, b) => a.featured - b.featured)
    .map((p) => ({ ...p }));
}

let filmMeta;
function readFilmMeta() {
  try {
    filmMeta ??= JSON.parse(readFileSync(path.join(ROOT, 'data/films.json'), 'utf8'));
  } catch {
    filmMeta = [];
  }
  return filmMeta;
}

/** Filme in Datenreihenfolge, ergänzt um Dauer, Teile usw. aus data/films.json. */
export function films(data, meta = readFilmMeta()) {
  const byId = new Map(meta.map((m) => [m.id, m]));
  return projectsOf(data)
    .filter((p) => p.kind === 'filme')
    .map((p) => {
      const m = byId.get(p.id) ?? {};
      return {
        ...p,
        duration: m.duration ?? null,
        uploaded: m.uploaded ?? null,
        series: m.series ?? null,
        location: m.location ?? null,
        aspect: m.aspect ?? null,
        stillFocus: m.stillFocus ?? null,
        parts: m.parts ?? null,
        roles: m.roles ?? [],
        playlist: String(p.url ?? '').match(/[?&]list=([\w-]+)/)?.[1] ?? null,
      };
    });
}

/** Zahlen passend zu den Karten: Die ShareX-Gruppe zählt als ein Projekt. */
export function counts(data) {
  const list = cards(data);
  const of = (kind) => list.filter((c) => c.kind === kind).length;
  return {
    projekte: list.length,
    alle: list.length,
    spiele: of('spiele'),
    apps: of('apps'),
    ki: of('ki'),
    filme: projectsOf(data).filter((p) => p.kind === 'filme').length,
  };
}
