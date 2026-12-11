// Highlights: die Projekte mit featured 1–6.
// Jede Kachel zeigt den vollständigen 16:10-Screenshot, darunter Text und Aktionen.
// Alle sechs gleich groß: breit drei nebeneinander, damit jede klar größer ist als eine Projektkarte.

const WORDS = ['', 'Ein', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs'];

const CODE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m8.5 7-5 5 5 5M15.5 7l5 5-5 5"/></svg>';

// Weiche Trennstellen für lange Komposita in großen Überschriften.
const soften = (title) => String(title).replace(/(?<=\p{L}{6})(?=schlaufen|reaktor)/giu, '­');

export default function render(ctx) {
  const { esc, img, icon, logo, extern, tabHint, featured } = ctx;

  const tiles = featured.map((p, i) => {
    const [tag, tag2] = p.tags ?? [];
    // Der zweite Tag fällt in sehr schmalen Kacheln weg, damit die Zeile nicht umbricht.
    const meta = [
      tag && esc(tag),
      tag2 && `<span class="hl-tag2">${esc(tag2)}</span>`,
      p.year && esc(p.year),
    ].filter(Boolean).join(' <span class="hl-dot" aria-hidden="true">·</span> ');
    const picture = img(p.image, {
      alt: p.alt ?? '',
      sizes: '(max-width: 700px) 100vw, (max-width: 1119px) 50vw, 424px',
    });
    const main = p.url ?? p.repo;
    const code = p.repo && p.repo !== main
      ? `<a class="hl-code above" href="${esc(p.repo)}"${extern(p.repo)}>${CODE_ICON}Code<span class="vh"> von ${esc(p.title)} auf GitHub (neuer Tab)</span></a>`
      : '';
    // In der Reihe nacheinander einblenden.
    const delay = (i % 3) * 80;

    return `<li class="hl-tile" data-reveal${delay ? ` style="--rv-delay:${delay}ms"` : ''}>
<div class="hl-body">
<p class="meta hl-meta">${meta}</p>
<h3 class="hl-title">${esc(soften(p.title))}</h3>
<p class="hl-text">${esc(p.text)}</p>
<div class="hl-acts">${main ? `<a class="hl-go stretch" href="${esc(main)}"${extern(main)}>${esc(p.urlLabel || 'Ansehen')}<span class="vh"> – ${esc(p.title)}</span>${tabHint(main)}${icon('arrow')}</a>` : ''}${code}</div>
</div>
<div class="hl-shot">${picture || logo({ cls: 'hl-ph' })}</div>
</li>`;
  });

  const count = WORDS[tiles.length] ?? String(tiles.length);

  return `<section id="highlights" class="section hl" aria-labelledby="h-highlights">
<div class="wrap">
<div class="section-head">
<h2 id="h-highlights">Highlights</h2>
<p>Meine ${count.toLowerCase()} wichtigsten Projekte.</p>
</div>
<ul class="hl-grid">
${tiles.join('\n')}
</ul>
</div>
</section>`;
}
