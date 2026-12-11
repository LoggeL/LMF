#!/usr/bin/env node
/**
 * Erzeugt gallery/index.html (ohne JavaScript) aus gallery/assets/data/images.json.
 *
 *   node scripts/build-gallery.mjs            (npm run gallery)
 *
 * Reihenfolge wie in images.json. Datum und Uhrzeit stammen aus den Dateinamen
 * (IMG_YYYYMMDD_HHMMSS), eine Aufnahme vor 12:00 zählt zum Vorabend. Pro Nacht eine
 * <section> mit <div class="photo-grid">, jedes Foto hat den Anker „foto-NN“.
 * Verlinkt wird die große Version aus assets/img/large/, nie das Original.
 */
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NAV, SITE_URL } from '../src/layout.mjs';
import { ROOT, esc, imageSize, logo } from '../src/lib.mjs';

const GALLERY = path.join(ROOT, 'gallery');
const WEEKDAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const pad = (n) => String(n).padStart(2, '0');

function parseName(name) {
  const m = /^IMG_(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})?$/.exec(name);
  if (!m) throw new Error(`Unerwarteter Dateiname: ${name}`);
  return { date: `${m[1]}-${m[2]}-${m[3]}`, hour: Number(m[4]), time: `${m[4]}:${m[5]}` };
}

/** Datum der Nacht: Aufnahmen vor 12:00 gehören zum Vorabend. */
function nightOf({ date, hour }) {
  if (hour >= 12) return date;
  return new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
}

const german = (iso) => iso.split('-').reverse().join('.');
const dayMonth = (iso) => `${iso.slice(8)}.${iso.slice(5, 7)}.`;
const weekday = (iso) => WEEKDAYS[new Date(`${iso}T00:00:00Z`).getUTCDay()];

/** Bilddatei der Galerie (relativ zu gallery/) mit Maßen. Fehlt sie, bricht der Bau ab. */
function photoFile(size, name, ext) {
  const rel = `assets/img/${size}/${name}.${ext}`;
  if (!existsSync(path.join(GALLERY, rel))) throw new Error(`Bild fehlt: gallery/${rel}`);
  return { rel, ...imageSize(`gallery/${rel}`) };
}

const images = JSON.parse(await readFile(path.join(GALLERY, 'assets/data/images.json'), 'utf8'));

const photos = images.map((entry, i) => {
  const name = typeof entry === 'string' ? entry : entry.name;
  const taken = parseName(name);
  return {
    nn: pad(i + 1),
    ...taken,
    night: nightOf(taken),
    small: photoFile('small', name, 'webp'),
    medium: photoFile('medium', name, 'webp'),
    large: photoFile('large', name, 'jpg'),
    largeWebp: photoFile('large', name, 'webp'),
  };
});

const nights = [...new Set(photos.map((p) => p.night))].sort();
const dates = photos.map((p) => p.date).sort();
const first = dates[0];
const last = dates.at(-1);
const autumn = first.slice(0, 4) === last.slice(0, 4) && first.slice(5) >= '09-22' && last.slice(5) <= '12-21';
const lead = `Nachts mit dem Handy${autumn ? `, Herbst ${first.slice(0, 4)}` : ''}. ${photos.length} Aufnahmen aus ${nights.length} Nächten.`;

function frame(p, eager) {
  const ar = p.small.width / p.small.height;
  // Breite in der Reihe = Seitenverhältnis × Zeilenhöhe (siehe .frame in gallery.css).
  const sizes = ar > 1 ? '(max-width: 560px) 92vw, 440px' : '(max-width: 560px) 45vw, 190px';
  const srcset = [p.small, p.medium, p.largeWebp].map((f) => `${f.rel} ${f.width}w`).join(', ');
  return `<a id="foto-${p.nn}" class="frame" href="${p.large.rel}" style="--ar:${ar.toFixed(3)}" target="_blank" rel="noopener noreferrer"><img src="${p.small.rel}" srcset="${srcset}" sizes="${sizes}" alt="Nachtfoto vom ${german(p.date)}" width="${p.small.width}" height="${p.small.height}"${eager ? '' : ' loading="lazy"'} decoding="async"><span class="frame-time"><span class="vh">, aufgenommen um </span><time datetime="${p.date}T${p.time}">${p.time}</time></span><span class="vh"> (neuer Tab)</span></a>`;
}

let count = 0;
const sections = nights.map((night, n) => {
  const list = photos.filter((p) => p.night === night);
  const nn = pad(n + 1);
  const times = list.length === 1 ? list[0].time : `${list[0].time}–${list.at(-1).time}`;
  return `<section class="night" aria-labelledby="nacht-${nn}">
<header class="night-head">
<h2 id="nacht-${nn}"><span class="night-no">Nacht ${nn}</span> · ${weekday(night)}, ${german(night)}</h2>
<p class="night-meta">${list.length} ${list.length === 1 ? 'Aufnahme' : 'Aufnahmen'} · ${times} Uhr</p>
</header>
<div class="photo-grid">
${list.map((p) => frame(p, count++ < 8)).join('\n')}
</div>
</section>`;
});

const index = nights
  .map((night, n) => `<li><a href="#nacht-${pad(n + 1)}"><span class="vh">Nacht ${pad(n + 1)}, </span>${dayMonth(night)}</a></li>`)
  .join('\n');

const title = 'Fotos · Logge Media Forge';
const url = `${SITE_URL}gallery/`;

const page = `<!doctype html>
<!-- Erzeugt von scripts/build-gallery.mjs aus gallery/assets/data/images.json. Nicht von Hand ändern. -->
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(lead)}">
<meta name="theme-color" content="#07070a">
<meta name="color-scheme" content="dark">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Logge Media Forge">
<meta property="og:locale" content="de_DE">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(lead)}">
<meta property="og:image" content="${SITE_URL}assets/img/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.ico" sizes="32x32">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<link rel="manifest" href="../site.webmanifest">
<link rel="preload" href="../assets/fonts/Montserrat-var.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/gallery.css">
</head>
<body>
<a class="skip" href="#main">Zum Inhalt springen</a>
<header class="g-nav" id="top">
<div class="wrap g-nav-in">
<a class="brand" href="../">${logo({ cls: 'brand-logo' })}<span>Logge Media Forge</span><span class="vh">, zur Startseite</span></a>
<nav class="g-links" aria-label="Hauptnavigation">
<ul>
${NAV.map(([id, label]) => `<li><a href="../#${id}">${esc(label)}</a></li>`).join('\n')}
</ul>
</nav>
</div>
</header>
<main id="main">
<div class="wrap g-intro">
<h1>Fotos</h1>
<p class="g-lead">${esc(lead)}</p>
<p class="g-hint">Ein Klick öffnet die große Version.</p>
</div>
<nav class="g-index" aria-label="Nächte">
<ol class="wrap">
${index}
</ol>
</nav>
<div class="wrap">
${sections.join('\n')}
</div>
</main>
<footer class="g-foot">
<div class="wrap g-foot-in">
<a href="../">Zur Startseite</a>
<a href="#top">Nach oben</a>
</div>
</footer>
</body>
</html>
`;

if (page.includes('img/original/')) throw new Error('Die Seite darf nicht auf gallery/assets/img/original/ verlinken');

await writeFile(path.join(GALLERY, 'index.html'), page);
console.log(`gallery/index.html: ${photos.length} Fotos, ${nights.length} Nächte, ${(page.length / 1024).toFixed(1)} KB`);
