// Über mich: heller Abschnitt. Text, Zahlen, Fotogalerie, Zeitstrahl, Partner.
// Inhalte kommen aus ctx.seite; die Fotoanzahl aus den Daten der Galerie.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib.mjs';

// Vorschaubilder der Galerie: hell genug, um sie klein zu erkennen, ohne Personen und ohne EXIF-Daten.
const SHOTS = [
  'IMG_20200928_232738',
  'IMG_20201026_215521',
  'IMG_20200924_233029',
];

function photoCount() {
  try {
    const list = JSON.parse(readFileSync(path.join(ROOT, 'gallery/assets/data/images.json'), 'utf8'));
    return Array.isArray(list) && list.length ? list.length : null;
  } catch {
    return null;
  }
}

const initials = (name) => String(name ?? '').trim().split(/\s+/).slice(0, 2).map((w) => w[0] ?? '').join('').toUpperCase();

export default function render(ctx) {
  const { esc, img, icon, extern, tabHint, seite } = ctx;
  const [lead, ...more] = seite.about ?? [];
  const facts = (seite.facts ?? []).slice(0, 4);
  const timeline = seite.timeline ?? [];
  const partners = seite.partners ?? [];
  const photos = photoCount();
  const shots = SHOTS.map((n) => img(`gallery/assets/img/small/${n}.webp`, { sizes: '(max-width: 640px) 30vw, 180px' })).join('');

  const factList = facts.length
    ? `<dl class="ue-facts" data-n="${facts.length}">
${facts.map((f) => `          <div class="ue-fact"><dt class="ue-label">${esc(f.label)}</dt><dd class="ue-value">${esc(f.value)}</dd></div>`).join('\n')}
        </dl>`
    : '';

  // Zweispaltig (mittlere Breiten): erste Spalte bis „half“, dort endet und beginnt die Linie neu.
  const half = Math.ceil(timeline.length / 2);
  const brk = (i) => (i === half - 1 ? ' ue-step--end' : i === half ? ' ue-step--start' : '');

  const steps = timeline.length
    ? `<div class="ue-time">
      <h3 class="vh">Zeitstrahl</h3>
      <ol class="ue-tl" style="--cols:${timeline.length};--half:${half}">
${timeline.map((t, i) => `        <li class="ue-step${brk(i)}" style="--col:${i + 1};--i:${i}"><span class="ue-year">${esc(t.year)}</span><p>${esc(t.text)}</p></li>`).join('\n')}
      </ol>
    </div>`
    : '';

  const partner = (p) => {
    const logo = p.logo ? img(p.logo, { sizes: '64px' }) : '';
    const inner = `<span class="ue-logo" aria-hidden="true">${logo || `<span class="ue-mono">${esc(initials(p.name))}</span>`}</span>
          <span class="ue-pname">${esc(p.name)}</span>
          <span class="ue-ptext">${esc(p.text)}</span>`;
    return p.url
      ? `<li><a class="ue-partner" href="${esc(p.url)}"${extern(p.url)}>
          ${inner}${tabHint(p.url)}
        </a></li>`
      : `<li><div class="ue-partner">
          ${inner}
        </div></li>`;
  };

  const partnerList = partners.length
    ? `<div class="ue-partners" data-reveal>
      <h3 class="meta ue-sub">Partner</h3>
      <ul class="ue-plist">
        ${partners.map(partner).join('\n        ')}
      </ul>
    </div>`
    : '';

  return `<section id="ueber" class="section section--light ue" aria-labelledby="h-ueber">
  <div class="wrap">
    <div class="ue-top">
      <div class="ue-intro" data-reveal>
        <div class="section-head ue-head">
          <h2 id="h-ueber">Über mich</h2>
        </div>
        ${lead ? `<p class="ue-lead">${esc(lead)}</p>` : ''}
        ${more.map((t) => `<p class="ue-text">${esc(t)}</p>`).join('\n        ')}
      </div>
      <div class="ue-side" data-reveal style="--rv-delay:90ms">
        ${factList}
        <a class="ue-gallery" href="gallery/">
          <span class="ue-shots" aria-hidden="true">${shots}</span>
          <span class="ue-gline">
            <span class="ue-gtitle">Fotogalerie</span>
            ${photos ? `<span class="ue-gmeta">${photos} Fotos, nachts mit dem Handy</span>` : ''}
            ${icon('right')}
          </span>
        </a>
      </div>
    </div>
    ${steps}
    ${partnerList}
  </div>
</section>`;
}
