// Filme: großer Player mit Beschreibung, darunter die Leiste mit allen Filmen.
// Vertrag: src/CONTRACT.md. Klassen-Präfix .fi-, äußeres Element id="filme".
// Ohne JavaScript sind Poster, Teile und Leisten-Einträge normale Links zu YouTube; Texte und
// Teile der übrigen Filme stehen dann (per <noscript>) unter ihrem Leisten-Eintrag.

// Lage des Play-Knopfs je Vorschaubild, damit er keine Schrift und möglichst kein Motiv
// verdeckt; zoom schneidet Ränder weg. Ohne Eintrag: ganzes Bild, Knopf in der Mitte.
const LOOK = {
  exception: { play: 'ecke' },
  infected: { play: 'ecke' },
  'skiing-2024-epic': { zoom: 1.02, play: 'ecke' }, // schmale schwarze Ränder
  'skiing-2024-fun': { play: 'ecke' },
  'skiing-2023': { play: 'ecke' },
  'skiing-2020': { play: 'ecke' },
  'skiing-2019': { play: 'ecke' },
};

const isStory = (f) => Boolean(f.parts) || f.series === 'kurzfilm';

const byDate = (a, b) => b.year - a.year || String(b.uploaded ?? '').localeCompare(String(a.uploaded ?? ''));

/**
 * Vorausgewählt ist der Mehrteiler (sonst der erste Film im Querformat): Er füllt die große Bühne.
 * Danach der neueste Film, die übrigen Spielfilme und die Aftermovies nach Jahr.
 */
function inOrder(films) {
  const lead = films.find((f) => f.parts) ?? [...films].sort(byDate).find((f) => f.aspect !== '9:16');
  const others = films.filter((f) => f !== lead);
  const newest = [...others].sort(byDate)[0];
  const rest = others.filter((f) => f !== newest);
  return [lead, newest, ...rest.filter(isStory), ...rest.filter((f) => !isStory(f)).sort(byDate)].filter(Boolean);
}

const trilogy = (f) => Boolean(f.parts) && f.tags?.includes('Trilogie');
const shortKind = (f) => (trilogy(f) ? 'Trilogie' : f.tags?.[0] ?? 'Film');
const longKind = (f) => (trilogy(f) ? `${f.tags[0]}-Trilogie` : f.tags?.[0] ?? 'Film');

const dotted = (...values) => values.filter(Boolean).join(' · ');

/** Mehrteiler, die über Jahre entstanden sind: „2015–2020“ (Jahr bis letzter Teil online). */
function span(f) {
  const last = Math.max(0, ...(f.parts ?? []).map((p) => Number(String(p.uploaded ?? '').slice(0, 4)) || 0));
  return last > f.year ? `${f.year}–${last}` : f.year;
}

/** In der Leiste nur nach dem Trennpunkt umbrechen, nicht mitten in „Portes du Soleil“. */
const unbroken = (title) => (title.includes(' · ')
  ? title.split(' · ').map((s) => s.replaceAll(' ', '\u00a0')).join('\u00a0· ')
  : title);

const videoId = (url) => String(url ?? '').match(/(?:[?&]v=|youtu\.be\/|\/embed\/)([\w-]{6,})/)?.[1] ?? '';

/** „Aftermovies, Kurzfilme und eine Fantasy-Trilogie, 2015 bis 2026.“ aus den Daten. */
function summary(films) {
  const kinds = [];
  if (films.some((f) => f.tags?.[0] === 'Aftermovie')) kinds.push('Aftermovies');
  if (films.some((f) => f.tags?.[0] === 'Kurzfilm')) kinds.push('Kurzfilme');
  const long = films.find(trilogy);
  if (long) kinds.push(`eine ${longKind(long)}`);
  const text = kinds.length > 1 ? `${kinds.slice(0, -1).join(', ')} und ${kinds.at(-1)}` : kinds[0] ?? 'Filme';
  const years = films.map((f) => f.year).filter(Boolean);
  const [from, to] = [Math.min(...years), Math.max(...years)];
  return `${text}, ${from === to ? from : `${from} bis ${to}`}.`;
}

export default function render(ctx) {
  const { esc, img, icon, extern, tabHint } = ctx;
  const films = inOrder(ctx.films);
  const first = films[0];
  // Hinweis „(neuer Tab)“ nur ohne JavaScript: mit Skript wird direkt auf der Seite abgespielt.
  const hint = (url) => tabHint(url).replace('class="vh"', 'class="vh fi-nojs"');

  const look = (f) => LOOK[f.id] ?? {};
  const frame = (f) => {
    const { zoom } = look(f);
    return zoom ? ` style="--fi-zoom:${esc(zoom)}"` : '';
  };

  const poster = (f) => {
    // alt leer: Der Name des Knopfs soll mit Titel und „abspielen“ beginnen.
    const picture = img(f.image, { alt: '', sizes: '(max-width: 980px) 100vw, 840px' });
    return `<a class="fi-poster fi-poster--${look(f).play ?? 'mitte'}" href="${esc(f.url)}"${extern(f.url)} data-poster="${esc(f.id)}" data-title="${esc(f.title)}" data-yt="${esc(f.youtube ?? videoId(f.url))}"${f.playlist ? ` data-list="${esc(f.playlist)}"` : ''}${f.aspect === '9:16' ? ' data-hoch' : ''}${frame(f)}${f === first ? '' : ' hidden'}>
          ${picture || `<span class="fi-noimg">${esc(f.title)}</span>`}
          <span class="fi-play" aria-hidden="true">${icon('play')}</span>
          <span class="vh">${esc(f.title)} abspielen<span class="fi-nojs"> (öffnet YouTube in neuem Tab)</span></span>
        </a>`;
  };

  const parts = (f) => {
    if (!f.parts?.length) return '';
    return `
          <ol class="fi-parts" aria-label="Teile">
            ${f.parts.map((p, i) => `<li><a href="${esc(p.url)}"${extern(p.url)} data-part="${esc(videoId(p.url))}"><span class="fi-part-no">Teil ${i + 1}</span> <span class="fi-part-title">${esc(p.title)}</span>${p.duration ? ` <span class="fi-part-time">${esc(p.duration)}</span>` : ''}${hint(p.url)}</a></li>`).join('\n            ')}
          </ol>`;
  };

  // „Ski 2026 · Portes du Soleil“: zweiter Teil als eigene Zeile, der Punkt bleibt für Screenreader.
  const heading = (title) => {
    const [main, ...rest] = title.split(' · ');
    return rest.length ? `${esc(main)}<span class="vh"> · </span><span class="fi-title-sub">${esc(rest.join(' · '))}</span>` : esc(main);
  };

  const panel = (f) => {
    const label = f.playlist ? 'Playlist auf YouTube' : 'Auf YouTube ansehen';
    return `<div class="fi-panel" data-panel="${esc(f.id)}"${f === first ? '' : ' hidden'}>
          <p class="fi-kicker">${esc(dotted(longKind(f), span(f), f.duration))}</p>
          <h3 class="fi-title">${heading(f.title)}</h3>
          <p class="fi-text">${esc(f.text)}</p>${parts(f)}
          <a class="btn btn--s fi-yt" href="${esc(f.url)}"${extern(f.url)}>${label}${icon('arrow')}${tabHint(f.url)}</a>
        </div>`;
  };

  const item = (f) => {
    const thumb = img(f.image, { alt: '', small: true, sizes: '220px' });
    return `<li><a class="fi-item" data-film="${esc(f.id)}" href="${esc(f.url)}"${extern(f.url)}${f === first ? ' aria-current="true"' : ''}>
        <span class="fi-thumb"${frame(f)}>${thumb || `<span class="fi-noimg">${esc(f.title)}</span>`}<span class="fi-live" aria-hidden="true">Läuft</span></span>
        <span class="fi-name">${esc(unbroken(f.title))}</span>
        <span class="fi-sub">${esc(dotted(shortKind(f), span(f), f.duration))}</span>${hint(f.url)}
      </a>${f === first ? '' : `<noscript><p class="fi-more">${esc(f.text)}</p>${parts(f)}</noscript>`}</li>`;
  };

  if (!first) return '<section id="filme" class="section fi" aria-labelledby="h-filme"><div class="wrap"><div class="section-head"><h2 id="h-filme">Filme</h2></div></div></section>';

  return `<section id="filme" class="section fi" aria-labelledby="h-filme">
  <div class="wrap">
    <div class="section-head" data-reveal>
      <h2 id="h-filme">Filme</h2>
      <p>${esc(summary(films))}</p>
    </div>
    <div class="fi-theater" data-reveal>
      <div class="fi-screen">
        <div class="fi-glow" aria-hidden="true">${img(first.image, { alt: '', small: true, sizes: '320px' })}</div>
        <div class="fi-stage">
        ${films.map(poster).join('\n        ')}
        </div>
      </div>
      <div class="fi-info" aria-live="polite">
        ${films.map(panel).join('\n        ')}
        <p class="fi-note">YouTube lädt erst beim Abspielen.</p>
      </div>
    </div>
  </div>
  <div class="fi-reel" data-reveal style="--rv-delay:80ms">
    <div class="wrap fi-reel-head">
      <h3 id="h-fi-alle">Alle ${films.length} Filme</h3>
      <div class="fi-arrows">
        <button type="button" class="icon-btn" data-dir="-1" aria-label="Zurückblättern" aria-controls="fi-strip" aria-disabled="true">${icon('prev')}</button>
        <button type="button" class="icon-btn" data-dir="1" aria-label="Weiterblättern" aria-controls="fi-strip">${icon('next')}</button>
      </div>
    </div>
    <ul class="fi-strip" id="fi-strip" aria-labelledby="h-fi-alle">
      ${films.map(item).join('\n      ')}
    </ul>
  </div>
</section>`;
}
