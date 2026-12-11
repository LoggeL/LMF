// Rauchtest der gebauten Seite (index.html, css/site.css, js/site.js). Vorher: npm run build.
import { test, expect } from "@playwright/test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SITE = "https://lmf.logge.top/";
const read = (file) => readFileSync(path.join(ROOT, file), "utf8");
const json = (file) => JSON.parse(read(file));

/* ---------- Erwartungen aus den Daten (ShareX ist eine Karte) ---------- */

const { projects } = json("data/portfolio.json");
const FILMS = projects.filter((p) => p.kind === "filme");
const WORKS = projects.filter((p) => p.kind !== "filme");
const SHAREX = WORKS.filter((p) => p.id.startsWith("sharex-"));
const CARDS = WORKS.length - (SHAREX.length > 1 ? SHAREX.length - 1 : 0);
const OF_KIND = Object.fromEntries(
  ["spiele", "apps", "ki"].map((kind) => [
    kind,
    WORKS.filter((p) => p.kind === kind).length - (kind === "apps" && SHAREX.length > 1 ? SHAREX.length - 1 : 0),
  ]),
);

/**
 * Tests gehen nie ins Netz: fremde Anfragen werden leer beantwortet und mitgeschrieben.
 * Der Cloudflare-Beacon gehört zur Seite und zählt nicht als fremd.
 */
async function offline(page) {
  const external = [];
  await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, (route) => {
    const url = route.request().url();
    if (url.startsWith("https://static.cloudflareinsights.com/")) {
      return route.fulfill({ contentType: "text/javascript", body: "" });
    }
    external.push(url);
    return route.fulfill({ contentType: "text/html", body: "<!doctype html><title>blockiert</title>" });
  });
  return external;
}

function watchErrors(page) {
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("requestfailed", (r) => errors.push(`requestfailed: ${r.url()}`));
  page.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()}: ${r.url()}`));
  return errors;
}

/* ---------- Laden ---------- */

for (const [name, viewport] of [["Desktop", { width: 1440, height: 900 }], ["Handy", { width: 390, height: 844 }]]) {
  test(`lädt ohne Konsolenfehler und ohne fremde Anfragen (${name})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const errors = watchErrors(page);
    const external = await offline(page);
    for (const url of ["/", "/gallery/"]) {
      await page.goto(url);
      // Einmal ganz durchscrollen, damit Einblenden, Navigation und Nachladen laufen.
      await page.evaluate(async () => {
        for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        }
      });
      const broken = await page.evaluate(async () => {
        const images = [...document.images];
        await Promise.all(images.map((i) => ((i.loading = "eager"), i.decode().catch(() => {}))));
        return images.filter((i) => !i.naturalWidth).map((i) => i.getAttribute("src"));
      });
      expect(broken, `kaputte Bilder auf ${url}`).toEqual([]);
    }
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });
}

/* ---------- Projekte ---------- */

test("Filter zeigt je Art genau die Projekte, deren Zahl auf dem Knopf steht", async ({ page }) => {
  await offline(page);
  await page.goto("/");
  const visible = page.locator(".pr-card:visible");
  const chip = (kind) => page.locator(`.pr-chip[data-filter="${kind}"]`);
  const collapsed = await visible.count();

  await expect(chip("alle").locator(".pr-n")).toHaveText(String(CARDS));
  expect(OF_KIND.spiele + OF_KIND.apps + OF_KIND.ki).toBe(CARDS);

  for (const [kind, count] of Object.entries(OF_KIND)) {
    await chip(kind).click();
    await expect(chip(kind)).toHaveAttribute("aria-pressed", "true");
    await expect(chip(kind).locator(".pr-n")).toHaveText(String(count));
    await expect(visible).toHaveCount(count);
    expect(await visible.evaluateAll((els) => [...new Set(els.map((el) => el.dataset.kind))])).toEqual([kind]);
    await expect(page.locator(".pr-toggle")).toBeHidden();
  }

  await chip("alle").click();
  await expect(chip("alle")).toHaveAttribute("aria-pressed", "true");
  await expect(visible).toHaveCount(collapsed);
});

test("Aufklappen zeigt alle Projekte und lässt sich wieder schließen", async ({ page }) => {
  await offline(page);
  await page.goto("/");
  const visible = page.locator(".pr-card:visible");
  const toggle = page.locator(".pr-toggle");
  await expect(page.locator(".pr-card")).toHaveCount(CARDS);
  const collapsed = await visible.count();
  expect(collapsed).toBeLessThan(CARDS);
  await expect(toggle).toHaveText(`Alle ${CARDS} Projekte zeigen`, { useInnerText: true });

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(visible).toHaveCount(CARDS);
  await expect(toggle).toHaveText("Weniger zeigen", { useInnerText: true });

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(visible).toHaveCount(collapsed);
});

test("alte Links #werk/<id> führen zur Karte, auch wenn sie eingeklappt war", async ({ page }) => {
  await offline(page);
  await page.goto("/");
  const hidden = await page.locator(".pr-card.pr-extra:not(.pr-sx)").first().getAttribute("id");
  const card = page.locator(`#${hidden}`);
  await expect(card).toBeHidden();

  await page.goto("about:blank");
  await page.goto(`/#werk/${hidden.slice(2)}`);
  await expect(card).toBeVisible();
  await expect(card).toBeInViewport();

  await page.goto("about:blank");
  await page.goto("/#lager");
  await expect(page.locator("#h-projekte")).toBeInViewport();
});

/* ---------- Filme ---------- */

test("Filmwahl wechselt Poster und Text, YouTube lädt erst beim Abspielen", async ({ page }) => {
  const external = await offline(page);
  await page.goto("/");
  const items = page.locator(".fi-item");
  await expect(items).toHaveCount(FILMS.length);
  const frame = page.locator(".fi-stage iframe");
  const pick = async (n) => {
    const item = items.nth(n);
    const id = await item.getAttribute("data-film");
    await item.click();
    await expect(item).toHaveAttribute("aria-current", "true");
    await expect(page.locator(".fi-item[aria-current]")).toHaveCount(1);
    await expect(page.locator(".fi-panel:visible")).toHaveAttribute("data-panel", id);
    await expect(page.locator(".fi-poster:visible")).toHaveAttribute("data-poster", id);
    return FILMS.find((f) => f.id === id);
  };
  const embed = (film) => new RegExp(`^https://www\\.youtube-nocookie\\.com/embed/${film.youtube}\\?`);

  const second = await pick(1);
  await expect(frame).toHaveCount(0);
  expect(external).toEqual([]);

  await page.locator(".fi-poster:visible").click();
  await expect(frame).toHaveAttribute("src", embed(second));

  // Läuft schon ein Video, startet die nächste Wahl direkt.
  const third = await pick(2);
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute("src", embed(third));
  expect(external.filter((u) => !u.startsWith("https://www.youtube-nocookie.com/"))).toEqual([]);
});

/* ---------- Ohne JavaScript ---------- */

test.describe("ohne JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("ist alles sichtbar und jedes Ziel erreichbar", async ({ page }) => {
    const external = await offline(page);
    await page.goto("/");
    for (const id of ["start", "highlights", "projekte", "filme", "ueber", "kontakt"]) {
      await expect(page.locator(`#${id}`)).toBeVisible();
    }
    await expect(page.locator(".pr-card:visible")).toHaveCount(CARDS);
    for (const p of WORKS) {
      const card = page.locator(`#p-${p.id}`);
      await expect(card, p.id).toBeVisible();
      await expect(card.locator(`a[href="${p.url}"]`), p.id).toBeVisible();
    }
    await expect(page.locator(".fi-item:visible")).toHaveCount(FILMS.length);
    for (const film of FILMS) {
      await expect(page.locator(`.fi-item[data-film="${film.id}"]`), film.id).toHaveAttribute("href", film.url);
    }
    const filmTexts = (await page.locator("#filme .fi-text:visible, #filme .fi-more:visible").allInnerTexts()).map((t) => t.trim());
    for (const film of FILMS) expect(filmTexts, film.id).toContain(film.text);
    for (const part of json("data/films.json").flatMap((f) => f.parts ?? [])) {
      await expect(page.locator(`#filme a[href="${part.url}"]:visible`).first(), part.title).toBeVisible();
    }

    const seite = json("data/seite.json");
    for (const text of [...seite.about, ...seite.timeline.map((t) => t.text), ...seite.partners.map((p) => p.text)]) {
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    }
    for (const contact of seite.contacts) {
      await expect(page.locator(`#kontakt a[href="${contact.url}"]`)).toBeVisible();
    }

    // Nichts bleibt durchsichtig stehen (Einblend-Effekte), Bedienelemente ohne Funktion fehlen.
    const unseen = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("[data-reveal], .hl-tile, .pr-card, .fi-item, .ue-step, .ko-row")]
          .filter((el) => {
            for (let node = el; node; node = node.parentElement) {
              if (Number(getComputedStyle(node).opacity) < 1) return true;
            }
            return false;
          })
          .map((el) => el.id || el.className),
      );
    await expect.poll(unseen).toEqual([]);
    for (const control of [".pr-filter", ".pr-foot", ".fi-arrows", ".hero-pause", ".ko-copy"]) {
      await expect(page.locator(control).first(), control).toBeHidden();
    }
    expect(external).toEqual([]);
  });
});

/* ---------- Dateien ---------- */

/** Existiert der Pfad mit genau dieser Schreibweise? GitHub Pages unterscheidet Groß und Klein. */
function exists(rel) {
  let dir = ROOT;
  for (const part of rel.split("/")) {
    if (!statSync(dir).isDirectory() || !readdirSync(dir).includes(part)) return false;
    dir = path.join(dir, part);
  }
  return statSync(dir).isFile();
}

/** Ausschlüsse aus _config.yml, so wie Jekyll sie liest (Anfang des Pfads oder Muster mit *). */
const EXCLUDED = [...read("_config.yml").matchAll(/^\s+-\s+(\S+)\s*$/gm)].map(([, entry]) =>
  entry.includes("*")
    ? new RegExp(`^${entry.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}$`)
    : new RegExp(`^${entry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`),
);

/** Alle lokalen Verweise der ausgelieferten Dateien als [Quelle, Pfad ab Wurzel]. */
function localRefs() {
  const refs = [];
  const add = (from, value) => {
    let url = value.trim().replaceAll("&amp;", "&");
    if (url.startsWith(SITE)) url = `/${url.slice(SITE.length)}`;
    if (!url || url.startsWith("#") || url.startsWith("//") || /^[a-z][a-z0-9+.-]*:/i.test(url)) return;
    url = decodeURI(url.split(/[?#]/)[0]);
    let rel = url.startsWith("/") ? url.slice(1) : path.posix.join(path.posix.dirname(from), url);
    if (rel === "" || rel === "." || rel.endsWith("/")) rel = path.posix.join(rel, "index.html");
    refs.push([from, rel]);
  };

  for (const file of ["index.html", "gallery/index.html", "404.html"]) {
    const html = read(file);
    for (const [, attr, value] of html.matchAll(/\s(src|srcset|href|poster|data-src)="([^"]*)"/g)) {
      if (attr === "srcset") value.split(",").forEach((part) => add(file, part.trim().split(/\s+/)[0]));
      else add(file, value);
    }
    for (const [, value] of html.matchAll(/<meta property="og:image" content="([^"]+)"/g)) add(file, value);
    for (const [, value] of html.matchAll(/url\(\s*["']?(\/[^"')]+)/g)) add(file, value);
  }
  for (const file of ["css/site.css", "gallery/css/gallery.css"]) {
    for (const [, value] of read(file).matchAll(/url\(\s*["']?(?!data:)([^"')]+)/g)) add(file, value);
  }
  for (const icon of json("site.webmanifest").icons ?? []) add("site.webmanifest", icon.src);
  for (const p of projects) if (p.image) add("data/portfolio.json", `/${p.image}`);
  for (const p of json("data/seite.json").partners) if (p.logo) add("data/seite.json", `/${p.logo}`);
  return refs;
}

test("interne Bild- und Dateipfade existieren und werden veröffentlicht", () => {
  const refs = localRefs();
  expect(refs.filter(([, rel]) => /\.(webp|avif|jpe?g|png|svg)$/i.test(rel)).length).toBeGreaterThan(100);
  const list = (bad) => [...new Set(bad.map(([from, rel]) => `${from} → ${rel}`))];
  expect(list(refs.filter(([, rel]) => !exists(rel))), "fehlende Dateien").toEqual([]);
  expect(list(refs.filter(([, rel]) => EXCLUDED.some((re) => re.test(rel)))), "per _config.yml nicht ausgeliefert").toEqual([]);
});

test("ausgeschlossene Projekte kommen nirgends vor", () => {
  const { excludedProjects, excludedRepos } = json("docs/decisions.json");
  const plain = (text) => text.toLowerCase().replace(/[\s_-]+|%20/g, "");
  const needles = [...new Set([...excludedProjects, ...excludedRepos.map((r) => r.split("/").pop())].map(plain))];
  expect(needles.length).toBeGreaterThan(0);

  const delivered = [
    "index.html",
    "404.html",
    "gallery/index.html",
    "css/site.css",
    "js/site.js",
    "site.webmanifest",
    "data/portfolio.json",
    "data/seite.json",
    "data/films.json",
  ];
  const hits = delivered.flatMap((file) => {
    const text = plain(read(file));
    return needles.filter((n) => text.includes(n)).map((n) => `${file}: ${n}`);
  });
  expect(hits).toEqual([]);
});
