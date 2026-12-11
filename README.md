# Logge Media Forge

Mein Portfolio unter [lmf.logge.top](https://lmf.logge.top): Apps, Spiele, KI-Tools und Filme. Statische Seite für GitHub Pages, ohne Framework und ohne externe Bibliotheken.

`index.html`, `css/site.css` und `js/site.js` werden gebaut. Nicht von Hand ändern, sondern die Quellen.

## Befehle

```sh
npm ci && npx playwright install chromium   # einmalig, nur für Tests
npm run dev       # http://127.0.0.1:4173
npm run build     # data/ + src/ -> index.html, css/site.css, js/site.js
npm run thumbs    # kleine Bildvarianten (-640), braucht cwebp (brew install webp)
npm run gallery   # gallery/index.html aus gallery/assets/data/images.json
npm test          # Playwright-Test der gebauten Seite
```

## Projekt hinzufügen

1. Screenshot als WebP (1280×800) nach `assets/img/projects/<id>.webp` legen. Ohne Gesichter, Namen und andere private Daten.
2. In `data/portfolio.json` unter `projects` einen Eintrag ergänzen:

   ```json
   {
     "id": "mein-projekt",
     "title": "Mein Projekt",
     "kind": "apps",
     "tags": ["Web-App"],
     "year": 2026,
     "text": "Ein bis zwei Sätze, höchstens 150 Zeichen.",
     "url": "https://example.org",
     "urlLabel": "Ausprobieren",
     "repo": null,
     "image": "assets/img/projects/mein-projekt.webp",
     "alt": "Was auf dem Bild zu sehen ist",
     "youtube": null,
     "featured": null,
     "isNew": true
   }
   ```

3. `npm run thumbs && npm run build && npm test`

| Feld | Werte |
| --- | --- |
| `id` | Kleinbuchstaben und Bindestriche, einmalig. Steckt in Links wie `#p-mein-projekt`, also nicht mehr ändern. |
| `kind` | `apps` (Apps & Web), `spiele`, `ki` (KI & Tools), `filme` (nur im Film-Abschnitt) |
| `tags` | höchstens drei |
| `urlLabel` | `Ausprobieren`, `Spielen`, `Ansehen` oder `Zum Code` |
| `repo` | nur öffentliche Repos, sonst `null` |
| `featured` | `1` bis `6` für die Highlights, sonst `null`. Jede Zahl nur einmal. |

Die Reihenfolge in der Datei ist die Reihenfolge auf der Seite. Wird ein Vorschaubild ungünstig beschnitten: Ausschnitt in `FOCUS` in `src/sections/projekte.mjs` setzen.

Ein **Film** ist ein Eintrag mit `kind: "filme"` und der YouTube-ID in `youtube`. Länge, Reihe und Ähnliches stehen zusätzlich in `data/films.json` (gleiche `id`).

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `data/portfolio.json` | Projekte und Filme |
| `data/seite.json` | Texte: Über mich, Zahlen, Zeitstrahl, Partner, Kontakt |
| `data/films.json` | Zusatzdaten zu den Filmen |
| `src/` | Abschnitte, CSS, JavaScript; Regeln in [`src/CONTRACT.md`](src/CONTRACT.md) |
| `scripts/` | Build, Bildvarianten, Galerie, Dev-Server |
| `tests/` | Playwright |
| `gallery/` | Fotogalerie |

## Regeln

- Nichts erfinden: Angaben stammen aus README, Repo, Live-Seite oder `data/`.
- Projekte aus `docs/decisions.json` (`excludedProjects`, `excludedRepos`) kommen nirgends vor. `npm test` prüft das.
- Die `exclude`-Liste in `_config.yml` hält private Dateien von der Veröffentlichung fern. Nicht kürzen.
- `node scripts/strip-gps.mjs` zeigt, welche Galerie-Originale GPS-Daten enthalten. `--write` nur nach Freigabe.
