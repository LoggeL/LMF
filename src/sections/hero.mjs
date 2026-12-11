// Start: Name, ein Satz, zwei Knöpfe, zwei Zahlen. Dahinter eine schräge, laufende Wand aus
// echten Screenshots. Titel und Bilder kommen aus data/portfolio.json, hier steht nur die Anordnung.

// Von links nach rechts. Am breiten Bildschirm sind Spalte 1 (rechts vom Namen) und 2 am besten zu
// sehen. Beim Laden liegen die ersten zwei Kacheln einer Spalte noch über dem Fenster: Die Bilder,
// die man sofort erkennt, stehen deshalb ab Platz drei.
const WALL = [
  ['nachtplan', 'sharex-afterimage', 'voxel-blitz', 'melodai', 'selantis-rpg', 'bomberman-web', 'lautstaerkeampel'],
  ['powerpoint-karaoke', 'geo-game', 'bulli-drive', 'sharex-win98', 'poolparty-website', 'flow-and-fire', 'crowdsec-dashboard'],
  ['learn-ai', 'jet-loop-reactor', 'loggerythm', 'setlist', 'arcanum', 'coop-sudoku', 'transcripator'],
  ['theater-website', 'beatguessr', 'kniffel', 'sharex-capture-engine', 'immich-federation', 'voll-o-meter', 'oilbert'],
];

/** Fehlt ein Projekt aus der Anordnung, rückt ein noch nicht gezeigtes nach. */
function wallColumns(projects) {
  const pool = new Map(projects.filter((p) => p.kind !== 'filme' && p.image).map((p) => [p.id, p]));
  const placed = new Set(WALL.flat());
  const spare = [...pool.values()].filter((p) => !placed.has(p.id));
  return WALL.map((ids) => ids.map((id) => pool.get(id) ?? spare.shift()).filter(Boolean));
}

/** Einzelne Buchstaben (für den Auftritt und den Randausgleich der zweiten Zeile). */
const letters = (word) =>
  [...word].map((c, i) => (c === ' ' ? '<span class="hero-gap"> </span>' : `<span style="--i:${i}">${c}</span>`)).join('');

export default function render({ projects, seite, counts, esc, img, icon }) {
  const column = (items, index) => {
    const tiles = items
      .map((p) => {
        // Die vierte Spalte ist am Handy ausgeblendet; lazy spart dort die Downloads.
        const shot = img(p.image, { alt: '', small: true, lazy: index === 3 });
        return shot ? `<div class="hero-tile">${shot}<span class="hero-tag">${esc(p.title)}</span></div>` : '';
      })
      .join('\n');
    // Zweimal dieselbe Folge: Die Spalte läuft um die halbe Höhe und beginnt nahtlos von vorn.
    return `<div class="hero-col"><div class="hero-track">\n${tiles}\n${tiles}\n</div></div>`;
  };

  const stat = (target, value, label) =>
    `<li><a href="#${target}"><b>${esc(value)}</b> <span>${label}</span></a></li>`;

  return `<section id="start" class="hero" aria-label="Start">
<div class="hero-wall" aria-hidden="true">
<div class="hero-plane">
${wallColumns(projects).map(column).join('\n')}
</div>
</div>
<div class="hero-shade" aria-hidden="true"></div>
<div class="wrap hero-copy">
<h1 class="hero-name" aria-label="Logge Media Forge">
<span class="hero-n1" aria-hidden="true">${letters('Logge')}</span>
<span class="hero-n2" aria-hidden="true">${letters('Media Forge')}</span>
</h1>
<p class="hero-claim">${esc(seite.claim)}</p>
<p class="hero-cta">
<a class="btn btn--primary" href="#highlights">Highlights ansehen</a>
<a class="btn" href="#filme">Filme ansehen</a>
</p>
</div>
<div class="wrap hero-foot">
<ul class="hero-stats">
${stat('projekte', counts.projekte, 'Projekte')}
${stat('filme', counts.filme, 'Filme')}
</ul>
<button class="icon-btn hero-pause" type="button" aria-label="Bewegung anhalten" title="Bewegung anhalten">${icon('pause')}${icon('play')}</button>
</div>
</section>`;
}
