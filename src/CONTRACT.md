# Vertrag für die Abschnitte

Lies zusätzlich `work/neu/BRIEF.md` und `work/neu/DESIGN.md`. Jeder Abschnitt gehört einem Agenten und besteht aus drei Dateien. Nur diese drei ändern:

| Name | Anker (`id`) | CSS-Präfix | Dateien |
|---|---|---|---|
| hero | `start` | `.hero`, `.hero-` | `src/sections/hero.mjs`, `src/css/hero.css`, `src/js/hero.js` |
| highlights | `highlights` | `.hl`, `.hl-` | `src/{sections,css,js}/highlights.*` |
| projekte | `projekte` | `.pr`, `.pr-` | `src/{sections,css,js}/projekte.*` |
| filme | `filme` | `.fi`, `.fi-` | `src/{sections,css,js}/filme.*` |
| ueber | `ueber` | `.ue`, `.ue-` | `src/{sections,css,js}/ueber.*` |
| kontakt | `kontakt` | `.ko`, `.ko-` | `src/{sections,css,js}/kontakt.*` |

`src/lib.mjs`, `src/layout.mjs`, `base.css`, `base.js` und `scripts/` sind gemeinsam: nicht ändern, Bedarf melden. Navigation und Footer kommen aus `layout.mjs`.

## Bauen

```sh
node scripts/build.mjs --preview <dein-name>   # schreibt NUR preview-<dein-name>.html (CSS, JS, Schriften inline)
```

- Nie ohne `--preview` bauen. `index.html`, `css/site.css`, `js/site.js` baut der Hauptagent.
- Die Vorschau enthält alle Abschnitte. Ist ein fremder gerade kaputt, wird er mit Warnung übersprungen. Warnungen zu deinem Abschnitt beheben (auch fehlende Dateien und doppelte IDs werden gemeldet).
- Screenshots: `@playwright/test` aus `node_modules`, `chromium.launch({ executablePath: '<HOME>/Library/Caches/ms-playwright/chromium_headless_shell-1234/chrome-headless-shell-mac-arm64/chrome-headless-shell' })`. Eigene Skripte und Bilder ins Scratchpad, Dateinamen mit deinem Abschnittsnamen.

## Abschnittsmodul

```js
export default function render(ctx) {          // darf auch async sein
  const { esc, img, cards } = ctx;             // oder: import { … } from '../lib.mjs'
  return `<section id="projekte" class="section section--cont pr" aria-labelledby="h-projekte">
  <div class="wrap">
    <div class="section-head"><h2 id="h-projekte">Projekte</h2></div>
    …
  </div>
</section>`;
}
```

Ein äußeres `<section>` mit der `id` aus der Tabelle. Alle Daten durch `esc()` (`img()` maskiert selbst). `ctx` ist für jeden Abschnitt eine frische Kopie.

## ctx

| Feld | Inhalt |
|---|---|
| `portfolio` / `projects` | `data/portfolio.json` bzw. dessen `projects` (Schema in BRIEF.md) |
| `seite` | `{ name, claim, intro, about[], facts[{value,label}], timeline[{year,text}], partners[{name,text,url,logo}], contacts[{label,value,url}] }` aus `data/seite.json`; bis es sie gibt aus `work/neu/seite.fixture.json`. `logo` kann `null` sein. Nichts davon fest in den Abschnitt schreiben. |
| `cards` | wie `cards(data)` |
| `featured` | wie `featured(data)` |
| `films` | wie `films(data)` |
| `counts` | wie `counts(data)` |
| `preview` | `true` in der Vorschau |
| `esc, img, icon, logo, extern, tabHint` | Helfer |

## Helfer (`src/lib.mjs`)

- `esc(text)`: HTML-maskiert, `null` ergibt `''`.
- `img(src, { alt, sizes, lazy = true, small, cls, priority, style })`: `<img>` mit `width`/`height` und `srcset` (640w + Original), wenn es `<name>-640.webp` gibt. `sizes` immer angeben. `small: true` lädt nur die 640er (Wand, kleine Kacheln). `lazy: false` im ersten Bildschirm. Fehlt die Datei oder ist `src` leer: `''` (dann selbst einen Ersatz zeigen). Pfade ohne führenden `/`.
- `cards(data)`: alle Nicht-Film-Projekte in Datenreihenfolge (Highlights inklusive). Die drei `sharex-*` sind eine Karte: `{ id: 'sharex', title: 'ShareX: drei Designs', kind: 'apps', group: true, items: [{ id, label, title, text, url, urlLabel, repo, image, alt }] }`, `repo` der Gruppe ist `null`. Sonst `group: false, items: null`.
- `featured(data)`: die Projekte mit `featured` 1–6, sortiert.
- `films(data)`: Filme in Datenreihenfolge, zusätzlich `duration`, `uploaded`, `series`, `location`, `aspect`, `stillFocus`, `parts` (Selantis: `[{title,duration,url,…}]`), `roles`, `playlist` (Listen-ID oder `null`). Werte können `null` sein.
- `counts(data)`: `{ projekte, alle, spiele, apps, ki, filme }`. Passt zu `cards` (ShareX zählt einmal). Überall diese Zahlen verwenden, nie selbst zählen.
- `KIND_LABEL`: `{ spiele: 'Spiele', apps: 'Apps & Web', ki: 'KI & Tools', filme: 'Filme' }` (nur per `import`).
- `extern(url)`: ` target="_blank" rel="noopener"` für http(s), sonst `''`. `tabHint(url)`: unsichtbares „(neuer Tab)“, in den Linktext setzen.
- `icon(name)`: `arrow` (↗), `right`, `down`, `prev`, `next`, `play`, `pause`.
- `logo({ cls })`: LMF-Logo in `currentColor`.
- `imageSize(src)`, `smallVariant(src)` (nur per `import`).

## CSS

Nur Selektoren mit eigenem Präfix; Basisklassen höchstens im eigenen Bereich überschreiben (`.hl .btn { … }`). Auch `@keyframes` mit Präfix. Keine Regeln auf nackte Elemente. Assets als `url("../assets/…")`.

**Tokens** (immer die Variablen nehmen, sie wechseln mit der Fläche): `--bg --bg2 --card --card-hover --line --line2 --ink --soft --dim --red --red-hover --red2 --focus --paper`, `--font --mono`, `--fs-meta(13px) --fs-small(14) --fs-body(15) --fs-lead --fs-h3 --fs-h2`, `--wrap(1312px) --pad --gap --sec-y --r(14px) --r-lg(18px) --r-pill --nav-h --nav-top --ease`.

`--red` ist immer das Logo-Rot (Flächen, Knöpfe). `--red2` ist die Akzentfarbe für Text und Rahmen auf der jeweiligen Fläche.

**Klassen aus `base.css`**

| Klasse | Zweck |
|---|---|
| `.wrap` | Inhaltsbreite mit Seitenrand |
| `.section` | Abschnitt (Innenabstand `--sec-y` oben und unten) |
| `.section--cont` | ohne Abstand oben, wenn dieselbe Fläche weiterläuft (projekte) |
| `.section--light` | Off-White (ueber): Tokens werden dunkel auf hell |
| `.section--red` | rote Fläche (kontakt): Tokens weiß auf Rot |
| `.section-head` | Abschnittskopf: `h2` (mit rotem Balken) + optional `p` |
| `.btn`, `.btn--primary`, `.btn--s` | Knöpfe (52 px, klein 44 px) |
| `.link` | unterstrichener Textlink mit 44-px-Ziel (z. B. „Code“) |
| `.icon-btn` | runder 44-px-Knopf |
| `.ic` | Symbolgröße (kommt mit `icon()`) |
| `.meta` | Mono-Zeile in Versalien |
| `.vh` | nur für Screenreader |
| `.stretch` / `.above` | ganze Kachel klickbar (Kachel `position:relative`) / weitere Links darüber |

`[hidden]` blendet immer aus. `.js` steht auf `<html>`, sobald JavaScript läuft: Bedienelemente, die ohne JS sinnlos sind, erst mit `.js .pr-…` zeigen; Zuklappen nur unter `.js`.

**Navigation**: fest über der Seite. Breit 64 px (`--nav-h` = `--nav-top`). Bis 560 px Breite ganz oben 96 px (`--nav-top`), beim Scrollen 48 px (`--nav-h`). Der Hero liegt darunter und braucht oben mindestens `--nav-top` Abstand für Text.

## JavaScript

Klassisches Script (kein `import`/`export`), läuft mit `defer` nach `base.js` in eigener IIFE. Ohne JavaScript muss alles lesbar und jedes Ziel erreichbar sein.

- **Einblenden**: Attribut `data-reveal` an ein Element, optional `style="--rv-delay:80ms"`. `base.js` versteckt nur, was unter dem sichtbaren Bereich liegt. Nicht an Elemente, die selbst die Eigenschaft `translate` nutzen.
- **Reduzierte Bewegung**: `base.css` stoppt Animationen und Übergänge. Skripte prüfen `matchMedia('(prefers-reduced-motion: reduce)')` selbst (Scrollen, Autoplay).
- **IDs und alte Links** (`base.js` verarbeitet `#werk/<id>` und `#p-<id>`):
  - projekte: jede Karte `id="p-<id>"` (Gruppe: `id="p-sharex"`, die Vorschauen darin dürfen `id="p-sharex-…"` haben). Diese IDs vergibt nur projekte.
  - projekte.js: `document.addEventListener('lmf:show-project', (e) => …)`, `e.detail = { id, el }`. Sofort (synchron) Filter auf „Alle“ und aufklappen, falls `el` sonst unsichtbar ist. Scrollen und Markieren (`.is-target`) macht `base.js`.
  - filme: je Film genau ein Element mit `data-film="<id>"`. filme.js: `lmf:show-film` (`e.detail = { id, el }`) wählt den Film aus.
- Kein Aufruf zu YouTube vor einem Klick (auch keine Vorschaubilder von dort); Einbetten über `youtube-nocookie.com`.

## Regeln

- Schrift nie unter 13 px. Klickziele mindestens 44 px. Kein horizontales Scrollen von 320 bis 1920 px.
- Bilder mit `width`/`height`, `lazy` außer im ersten Bildschirm.
- Höhen als Richtwerte, damit die Seite unter 6000 px (1440×900) und 10000 px (390×844) bleibt:

| | hero | highlights | projekte (zugeklappt) | filme | ueber | kontakt |
|---|---|---|---|---|---|---|
| 1440×900 | 790 | 1250 | 1350 | 1050 | 800 | 600 |
| 390×844 | 750 | 2500 | 1900 | 900 | 1300 | 750 |
