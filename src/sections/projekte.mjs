// Abschnitt „Projekte“. Vertrag: src/CONTRACT.md. Klassen-Präfix .pr-, äußeres Element id="projekte".
// Reihenfolge unter „Alle“: Datenreihenfolge, die Highlights (direkt darüber schon groß zu sehen)
// hinten. Gefiltert stellt projekte.js wieder die Datenreihenfolge her (data-i).
import { KIND_LABEL } from '../lib.mjs';

const LIMIT = 12; // Rasterplätze im eingeklappten Zustand, die Sammelkarte belegt zwei
const GROUP_AT = 4; // Stelle der Sammelkarte: Anfang der zweiten Reihe, ohne Lücke bei 4, 3 und 2 Spalten

// Bildausschnitt, wo die Vorschau beschnitten wird (schmale Zeilen, Sammelkarte): object-position.
const FOCUS = {
  'bomberman-web': '45% 50%',
  'codex-quota-widget': '8% 50%',
  'coop-sudoku': '6% 50%',
  'corona-board': '22% 50%',
  'crowdsec-dashboard': '10% 50%',
  'flow-and-fire': '55% 50%',
  'immich-federation': '0% 50%',
  'jet-loop-reactor': '46% 50%',
  kniffel: '4% 50%',
  lautstaerkeampel: '4% 50%',
  'learn-ai': '38% 50%',
  loggerythm: '45% 50%',
  melodai: '40% 50%',
  nachtplan: '72% 50%',
  oilbert: '0% 50%',
  'palatina-films-website': '78% 50%',
  'poolparty-website': '41% 50%',
  'powerpoint-karaoke': '40% 50%',
  setlist: '4% 50%',
  'sharex-afterimage': '0% 50%',
  'sharex-capture-engine': '0% 50%',
  'sharex-win98': '55% 50%',
  'spotify-viz': '12% 50%',
  'turbo-roformer': '0% 50%',
  'voll-o-meter': '10% 50%',
  'voxel-blitz': '62% 50%',
};

export default function render(ctx) {
  const { esc, img, icon, extern, tabHint, cards, counts, seite } = ctx;

  const picture = (p, options) =>
    img(p.image, {
      alt: p.alt,
      style: FOCUS[p.id] ? `--pr-pos:${FOCUS[p.id]}` : undefined,
      ...options,
    }) || `<span class="pr-noimg" aria-hidden="true">${esc(p.title)}</span>`;

  // vh: Zusatz für Screenreader, damit „Spielen“ und „Code“ eindeutig sind.
  const link = (url, cls, text, vh, ic = '') =>
    `<a class="${cls}" href="${esc(url)}"${extern(url)}>${esc(text)}<span class="vh">${esc(vh)}</span>${tabHint(url)}${ic}</a>`;

  // „6,7-mal“ nicht am Bindestrich umbrechen.
  const prose = (text) => esc(text).replace(/\d+(?:,\d+)?-mal/g, '<span class="pr-nowrap">$&</span>');

  const code = (p, name) =>
    p.repo && p.repo !== p.url ? link(p.repo, 'link above pr-code', 'Code', ` zu ${name}`) : '';

  const single = (c) => `<div class="pr-media">${picture(c, {
    // Mobil ist die Vorschau rund 120 px breit; so lädt auch ein 3x-Display die 640er-Datei.
    sizes: '(max-width: 619px) 31vw, (max-width: 819px) 320px, (max-width: 1099px) 31vw, 313px',
  })}${c.isNew ? '<span class="pr-new">Neu</span>' : ''}</div>
<div class="pr-body">
<h3 class="pr-title">${esc(c.title)}</h3>
<p class="pr-text">${prose(c.text)}</p>
<div class="pr-acts">
${link(c.url, 'pr-go stretch', c.urlLabel, `: ${c.title}`, icon('right'))}
${code(c, c.title)}
<span class="pr-year">${esc(c.year)}</span>
</div>
</div>`;

  const group = (c) => `<div class="pr-sx-head">
<h3 class="pr-title">${esc(c.title)}</h3>
<span class="pr-year">${esc(c.year)}</span>
<p class="pr-text">${prose(c.text)}</p>
</div>
<ul class="pr-sx-list">
${c.items
  .map(
    (p) => `<li class="pr-sx-item" id="p-${esc(p.id)}">
<div class="pr-sx-media">${picture(p, { sizes: '(max-width: 619px) 200px, 280px' })}</div>
<div class="pr-sx-acts">
${link(p.url, 'pr-go stretch', p.label, `: ${p.urlLabel}`, icon('right'))}
${code(p, p.title)}
</div>
</li>`,
  )
  .join('\n')}
</ul>`;

  /* ---------- Reihenfolge und Plätze ---------- */

  const top = cards
    .filter((c) => !c.group && Number.isInteger(c.featured))
    .sort((a, b) => a.featured - b.featured);
  const ordered = cards.filter((c) => !top.includes(c));
  const sharex = ordered.findIndex((c) => c.group);
  if (sharex >= 0) ordered.splice(GROUP_AT, 0, ...ordered.splice(sharex, 1));
  ordered.push(...top);

  let slots = 0;
  const items = ordered.map((c) => {
    const slot = slots;
    slots += c.group ? 2 : 1;
    const extra = slots > LIMIT;
    const delay = (slot % 4) * 70;
    return `<li class="pr-card${c.group ? ' pr-sx' : ''}${extra ? ' pr-extra' : ''}" id="p-${esc(c.id)}" data-kind="${esc(c.kind)}" data-i="${cards.indexOf(c)}" data-reveal${delay ? ` style="--rv-delay:${delay}ms"` : ''}>
${c.group ? group(c) : single(c)}
</li>`;
  });

  // Schlichter Link unter dem Raster, eingeklappt ausgeblendet.
  const github = seite.contacts.find((c) => /^https:\/\/github\.com\//.test(c.url ?? ''))?.url;
  const more = github
    ? `<p class="pr-gh${slots > LIMIT ? ' pr-extra' : ''}"><a class="link" href="${esc(github)}"${extern(github)}>Mehr auf GitHub${tabHint(github)}${icon('arrow')}</a></p>`
    : '';

  /* ---------- Filter ---------- */

  const chips = [
    ['alle', 'Alle', counts.alle],
    ...['spiele', 'apps', 'ki'].map((kind) => [kind, KIND_LABEL[kind], counts[kind]]),
  ]
    .filter(([, , n]) => n > 0)
    .map(
      ([key, label, n]) =>
        `<button class="pr-chip" type="button" data-filter="${key}" aria-pressed="${key === 'alle'}"><span>${esc(label)} <span class="pr-n">${n}</span></span></button>`,
    )
    .join('\n');

  return `<section id="projekte" class="section section--cont pr" aria-labelledby="h-projekte">
<div class="wrap">
<div class="section-head">
<h2 id="h-projekte">Projekte</h2>
<div class="pr-filter" role="group" aria-label="Projekte filtern">
${chips}
</div>
</div>
<p class="vh pr-status" role="status"></p>
<ul class="pr-grid" id="pr-grid">
${items.join('\n')}
</ul>
${more}
${
  slots > LIMIT
    ? `<div class="pr-foot">
<button class="btn pr-toggle" type="button" aria-expanded="false" aria-controls="pr-grid"><span class="pr-t-more">Alle ${counts.projekte} Projekte zeigen</span><span class="pr-t-less">Weniger zeigen</span>${icon('down')}</button>
</div>`
    : ''
}
</div>
</section>`;
}
