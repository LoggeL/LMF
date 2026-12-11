// Seitengerüst: head, Navigation, Footer, Cloudflare-Snippet. Abschnitte liefert build.mjs.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ROOT, esc, extern, imageSize, logo, tabHint } from './lib.mjs';

export const SITE_URL = 'https://lmf.logge.top/';

export const NAV = [
  ['highlights', 'Highlights'],
  ['projekte', 'Projekte'],
  ['filme', 'Filme'],
  ['ueber', 'Über mich'],
  ['kontakt', 'Kontakt'],
];

const CLOUDFLARE = `<!-- Cloudflare Web Analytics -->
<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"70ed6e9a6e6f43789b76df86d69f110a","spa":false}'></script>`;

/** Vorschaubild für geteilte Links: assets/img/og.jpg|png (1200×630), sonst das Logo-Icon.
    og.jpg entsteht aus scripts/og/og.html (node scripts/og/shot.mjs). */
function shareImage() {
  const wide = ['assets/img/og.jpg', 'assets/img/og.png'].find((f) => existsSync(path.join(ROOT, f)));
  const file = wide ?? 'android-chrome-512x512.png';
  const alt = wide ? 'Logge Media Forge: Apps, Spiele, KI und Filme, daneben Screenshots der Projekte' : 'Logge Media Forge';
  return { file, alt, card: wide ? 'summary_large_image' : 'summary', ...imageSize(file) };
}

function head(ctx, assets, preview) {
  const title = 'Logge Media Forge · Apps, Spiele, KI und Filme';
  const claim = ctx.seite.claim || 'Ich baue Apps, Spiele und KI-Tools und drehe Filme.';
  const intro = /^ich bin logge/i.test(claim) ? claim : `Ich bin Logge. ${claim}`;
  const description = `${intro} Hier sind ${ctx.counts.projekte} Projekte und ${ctx.counts.filme} Filme.`;
  const og = shareImage();

  return `<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#07070a">
<meta name="color-scheme" content="dark">${preview ? '\n<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${SITE_URL}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Logge Media Forge">
<meta property="og:locale" content="de_DE">
<meta property="og:url" content="${SITE_URL}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE_URL}${og.file}">
<meta property="og:image:width" content="${og.width}">
<meta property="og:image:height" content="${og.height}">
<meta property="og:image:alt" content="${esc(og.alt)}">
<meta name="twitter:card" content="${og.card}">
<link rel="icon" href="favicon.ico" sizes="32x32">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
${preview ? '' : '<link rel="preload" href="assets/fonts/Montserrat-var.woff2" as="font" type="font/woff2" crossorigin>\n'}<script>document.documentElement.classList.add("js")</script>
${assets}
</head>`;
}

const brand = () => `<a class="brand" href="#start">${logo({ cls: 'brand-logo' })}<span>Logge Media Forge</span></a>`;

function nav() {
  return `<header class="nav">
<div class="wrap nav-in">
${brand()}
<nav class="nav-links" aria-label="Hauptnavigation">
<ul>
${NAV.map(([id, label]) => `<li><a href="#${id}">${label}</a></li>`).join('\n')}
</ul>
</nav>
</div>
</header>`;
}

function footer(ctx) {
  const github = ctx.seite.contacts.find((c) => /^https:\/\/github\.com\//.test(c.url ?? ''))?.url ?? 'https://github.com/LoggeL';
  return `<footer class="foot">
<div class="wrap foot-in">
${brand()}
<nav aria-label="Fußzeile">
<ul class="foot-links">
<li><a href="gallery/">Fotogalerie</a></li>
<li><a href="${esc(github)}"${extern(github)}>GitHub${tabHint(github)}</a></li>
<li><a href="#start">Nach oben</a></li>
</ul>
</nav>
</div>
</footer>`;
}

/**
 * ctx: wie für die Abschnitte. body: HTML aller Abschnitte.
 * Endgültige Seite: cssHref/jsHref. Vorschau (preview): css/js als Text, ohne Cloudflare.
 */
export default function layout({ ctx, body, cssHref, jsHref, css, js, preview = false }) {
  const assets = preview
    ? `<style>\n${css.replace(/<\/style/gi, '<\\/style')}</style>`
    : `<link rel="stylesheet" href="${cssHref}">\n<script defer src="${jsHref}"></script>`;
  const tail = preview ? `<script>\n${js.replace(/<\/script/gi, '<\\/script')}</script>` : CLOUDFLARE;

  return `<!doctype html>
<html lang="de">
${head(ctx, assets, preview)}
<body>
<a class="skip" href="#main">Zum Inhalt springen</a>
${nav()}
<main id="main">
${body}
</main>
${footer(ctx)}
${tail}
</body>
</html>
`;
}
