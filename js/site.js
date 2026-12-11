/* === src/js/base.js === */
;(() => { try { (() => {
// Aktiver Nav-Abschnitt, Einblenden und alte Anker.
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Navigation ---------- */
const nav = document.querySelector('.nav');
const scroller = document.querySelector('.nav-links');
const links = [...document.querySelectorAll('.nav-links a[href^="#"]')];
let frame = 0;
let active = -1;

function updateNav() {
  frame = 0;
  nav?.classList.toggle('solid', scrollY > 24);
  const line = innerHeight * 0.4;
  const atEnd = scrollY > 0 && innerHeight + scrollY >= root.scrollHeight - 4;
  let current = -1;
  links.forEach((link, i) => {
    const section = document.getElementById(link.hash.slice(1));
    if (section && (atEnd || section.getBoundingClientRect().top <= line)) current = i;
  });
  if (current === active) return;
  active = current;
  links.forEach((link, i) => (i === current ? link.setAttribute('aria-current', 'true') : link.removeAttribute('aria-current')));
  // Falls die Linkzeile seitlich scrollt: aktiven Link sichtbar halten.
  const link = links[current];
  if (link && scroller && scroller.scrollWidth > scroller.clientWidth) {
    scroller.scrollLeft = link.offsetLeft - (scroller.clientWidth - link.offsetWidth) / 2;
  }
}
const schedule = () => { frame ||= requestAnimationFrame(updateNav); };
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule, { passive: true });
addEventListener('load', schedule);
updateNav();

/* ---------- Einblenden: [data-reveal] ---------- */
// Versteckt wird nur, was beim Laden unter dem sichtbaren Bereich liegt.
if (!reduced.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!target.classList.contains('rv-wait')) continue;
      target.classList.add('rv-in');
      target.classList.remove('rv-wait');
      setTimeout(() => target.classList.remove('rv-in'), 1200);
    }
  }, { rootMargin: '0px 0px -40px 0px' });
  setTimeout(() => {
    const below = [...document.querySelectorAll('[data-reveal]')].filter((el) => el.getBoundingClientRect().top > innerHeight);
    for (const el of below) {
      el.classList.add('rv-wait');
      observer.observe(el);
    }
  }, 0);
}

/* ---------- Alte Anker ---------- */
const ALIASES = { lager: 'projekte', schichtbuch: 'ueber', werkstatt: 'ueber' };
let landed = null; // [Element, scrollY] des letzten Sprungs

function jump(el, block = 'start') {
  el.classList.remove('rv-wait');
  el.scrollIntoView({ block, behavior: 'instant' });
  landed = [el, scrollY, block];
}

function setHash(id) {
  history.replaceState(history.state, '', `#${id}`);
}

function toSection(id) {
  const section = document.getElementById(id);
  if (!section) return;
  setHash(id);
  jump(section);
}

// projekte.js hört auf "lmf:show-project", filme.js auf "lmf:show-film" (detail: { id, el }).
function toProject(id) {
  const film = document.querySelector(`[data-film="${CSS.escape(id)}"]`);
  if (film) {
    document.dispatchEvent(new CustomEvent('lmf:show-film', { detail: { id, el: film } }));
    toSection('filme');
    return;
  }
  const el = document.getElementById(`p-${id}`) ?? (id.startsWith('sharex') ? document.getElementById('p-sharex') : null);
  if (!el) return toSection('projekte');
  document.dispatchEvent(new CustomEvent('lmf:show-project', { detail: { id, el } }));
  if (!el.getClientRects().length) return toSection('projekte');
  setHash(el.id);
  jump(el, 'center');
  el.classList.add('is-target');
  setTimeout(() => el.classList.remove('is-target'), 2600);
}

function route() {
  let hash = location.hash.slice(1);
  try { hash = decodeURIComponent(hash); } catch { /* unverändert */ }
  if (Object.hasOwn(ALIASES, hash)) return toSection(ALIASES[hash]);
  const project = hash.match(/^(?:werk\/|p-)([\w-]+)\/?$/);
  if (project) toProject(project[1]);
}

// Erst nach allen Abschnitts-Skripten, damit deren Listener angemeldet sind.
// Bei Direktaufruf mit #abschnitt danach noch einmal anspringen (die Skripte können Höhen ändern).
const direct = performance.getEntriesByType('navigation')[0]?.type === 'navigate';
setTimeout(() => {
  route();
  const own = direct && !landed && location.hash && document.getElementById(location.hash.slice(1));
  if (own) jump(own);
}, 0);
addEventListener('hashchange', route);
addEventListener('load', () => {
  // Nach dem Laden nachjustieren, falls niemand selbst gescrollt hat.
  if (landed && Math.abs(scrollY - landed[1]) < 2) landed[0].scrollIntoView({ block: landed[2], behavior: 'instant' });
});
})(); } catch (error) { console.error("src/js/base.js", error); } })();
/* === src/js/hero.js === */
;(() => { try { (() => {
// Bildwand: Pause-Knopf, und Stillstand, solange der Start nicht zu sehen ist.
const hero = document.querySelector('.hero');
const pause = hero?.querySelector('.hero-pause');

pause?.addEventListener('click', () => {
  const label = hero.classList.toggle('is-paused') ? 'Bewegung fortsetzen' : 'Bewegung anhalten';
  pause.setAttribute('aria-label', label);
  pause.title = label;
});

if (hero && 'IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    hero.classList.toggle('is-away', !entries.at(-1).isIntersecting);
  }).observe(hero);
}
})(); } catch (error) { console.error("src/js/hero.js", error); } })();
/* === src/js/highlights.js === */
;(() => { try { (() => {
// Highlights kommen ohne JavaScript aus: Bilder, Texte und Links stehen fertig im HTML,
// Hover und Fokus regelt highlights.css.
})(); } catch (error) { console.error("src/js/highlights.js", error); } })();
/* === src/js/projekte.js === */
;(() => { try { (() => {
// Projekte: Filter, Auf- und Zuklappen, Sprungziele (#p-<id> und #werk/<id> meldet base.js).
// Ohne JavaScript sind alle Karten sichtbar.
const section = document.getElementById('projekte');
const grid = section?.querySelector('.pr-grid');

if (grid) {
  const cards = [...grid.querySelectorAll(':scope > .pr-card')];
  const chips = [...section.querySelectorAll('.pr-chip')];
  const foot = section.querySelector('.pr-foot');
  const toggle = section.querySelector('.pr-toggle');
  const status = section.querySelector('.pr-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // „Alle“: Reihenfolge aus dem HTML. Gefiltert: Datenreihenfolge, Highlights wieder vorn.
  const orderAll = cards;
  const orderData = [...cards].sort((a, b) => a.dataset.i - b.dataset.i);

  let filter = 'alle';
  let open = false;
  let run = 0;

  const shown = () => cards.filter((card) => card.getClientRects().length);

  /** Laufende Einblendungen beenden, damit Karten nach einem Umbau sicher sichtbar sind. */
  const settle = () => cards.forEach((card) => card.classList.remove('rv-wait', 'rv-in', 'pr-anim'));

  // Die Sammelkarte ist zwei Spalten breit. Steht sie an fünfter Stelle (wie unter „Alle“), entsteht
  // bei 2, 3 und 4 Spalten keine Lücke, und Anzeige- und Tab-Reihenfolge bleiben gleich.
  const GROUP_AT = 4;

  function inFilter(kind) {
    const same = orderData.filter((card) => card.dataset.kind === kind);
    const group = same.find((card) => card.classList.contains('pr-sx'));
    if (!group) return orderData;
    const rest = same.filter((card) => card !== group);
    rest.splice(GROUP_AT, 0, group);
    return [...rest, ...orderData.filter((card) => card.dataset.kind !== kind)];
  }

  function setFilter(next) {
    filter = next;
    settle();
    for (const card of filter === 'alle' ? orderAll : inFilter(filter)) grid.append(card);
    for (const card of cards) card.hidden = filter !== 'alle' && card.dataset.kind !== filter;
    section.classList.toggle('pr-filtered', filter !== 'alle');
    if (foot) foot.hidden = filter !== 'alle';
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.filter === filter));
  }

  function setOpen(next) {
    open = next;
    section.classList.toggle('pr-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
  }

  /** Karten gestaffelt einblenden. */
  function appear(list) {
    if (reduced.matches) return;
    list.forEach((card, i) => {
      card.style.setProperty('--pr-d', `${Math.min(i, 11) * 40}ms`);
      card.classList.add('pr-anim');
      card.addEventListener('animationend', () => card.classList.remove('pr-anim'), { once: true });
    });
  }

  /** Umbau mit View Transition, wo es sie gibt. Namen nur für die Dauer des Übergangs setzen. */
  function transition(update) {
    if (reduced.matches || !document.startViewTransition) {
      update();
      appear(shown());
      return;
    }
    const id = ++run;
    // Die Navigation bekommt einen eigenen Namen, damit keine Karte darüber hinwegfliegt.
    const nav = document.querySelector('.nav');
    const named = [...cards, foot].filter(Boolean);
    named.forEach((el, i) => {
      el.style.viewTransitionName = `pr-vt-${i}`;
      el.style.viewTransitionClass = 'pr-vt';
    });
    if (nav) nav.style.viewTransitionName = 'pr-vt-nav';

    const view = document.startViewTransition(update);
    view.ready.catch(() => {});
    view.finished.finally(() => {
      if (id !== run) return; // ein neuerer Wechsel läuft schon
      for (const el of [...named, nav]) {
        if (!el) continue;
        el.style.viewTransitionName = '';
        el.style.viewTransitionClass = '';
      }
    });
  }

  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const next = chip.dataset.filter;
      if (next === filter) return;
      transition(() => {
        setFilter(next);
        if (status) {
          // Eingeklappt sind unter „Alle“ weniger Karten zu sehen, als der Filter enthält.
          const seen = shown().length;
          const total = cards.filter((card) => !card.hidden).length;
          status.textContent = seen < total ? `${seen} von ${total} Projekten angezeigt` : `${seen} Projekte angezeigt`;
        }
      });
    });
  }

  toggle?.addEventListener('click', (event) => {
    const y = scrollY;
    const before = toggle.getBoundingClientRect().top;
    const visible = new Set(shown());
    settle();
    setOpen(!open);
    if (open) {
      // Ansicht stehen lassen: die neuen Karten erscheinen dort, wo der Knopf war.
      const added = shown().filter((card) => !visible.has(card));
      scrollTo({ top: y, behavior: 'instant' });
      appear(added);
      if (event.detail === 0) added[0]?.querySelector('a')?.focus(); // Tastatur: weiter bei den neuen
    } else {
      // Knopf an derselben Stelle halten, sonst landet man mitten im nächsten Abschnitt.
      scrollBy({ top: toggle.getBoundingClientRect().top - before, behavior: 'instant' });
    }
  });

  // Alte Links: sofort sichtbar machen, base.js scrollt und markiert danach.
  document.addEventListener('lmf:show-project', (event) => {
    const card = event.detail?.el?.closest('.pr-card');
    if (!card || !cards.includes(card)) return;
    settle();
    if (card.hidden) setFilter('alle');
    if (!card.getClientRects().length) setOpen(true);
  });
}
})(); } catch (error) { console.error("src/js/projekte.js", error); } })();
/* === src/js/filme.js === */
;(() => { try { (() => {
// Filme: Auswahl in der Leiste, Abspielen erst nach Klick (youtube-nocookie).
const section = document.getElementById('filme');
const stage = section?.querySelector('.fi-stage');
if (!stage) return;

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const byKey = (selector, key) => new Map([...section.querySelectorAll(selector)].map((el) => [el.dataset[key], el]));
const posters = byKey('.fi-poster', 'poster');
const panels = byKey('.fi-panel', 'panel');
const items = [...section.querySelectorAll('[data-film]')];
const strip = section.querySelector('.fi-strip');
const arrows = [...section.querySelectorAll('.fi-arrows button')];
const glow = section.querySelector('.fi-glow img');

let current = items[0]?.dataset.film;
let frame = null;

const behavior = () => (reduced.matches ? 'auto' : 'smooth');
const plain = (event) => !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button);

function mark() {
  for (const item of items) {
    const on = item.dataset.film === current;
    if (on) item.setAttribute('aria-current', 'true');
    else item.removeAttribute('aria-current');
    item.classList.toggle('is-live', on && Boolean(frame));
  }
}

function stop() {
  frame?.remove();
  frame = null;
  stage.classList.remove('is-playing', 'is-vertical');
  for (const poster of posters.values()) poster.inert = false;
  for (const part of section.querySelectorAll('.fi-parts [aria-current]')) part.removeAttribute('aria-current');
}

/** Video des gewählten Films laden. part: Link eines einzelnen Teils (Selantis). */
function play({ part = null, focus = false } = {}) {
  const poster = posters.get(current);
  const id = part?.dataset.part || poster?.dataset.yt;
  if (!id) return;
  stop();
  const url = new URL(`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`);
  url.searchParams.set('autoplay', '1');
  url.searchParams.set('rel', '0');
  url.searchParams.set('playsinline', '1');
  if (poster.dataset.list) url.searchParams.set('list', poster.dataset.list);

  frame = document.createElement('iframe');
  frame.title = `Video: ${poster.dataset.title}`;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture';
  frame.allowFullscreen = true; // nicht zusätzlich in allow nennen, sonst warnt die Konsole
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = url.href;
  poster.inert = true;
  stage.classList.add('is-playing');
  stage.classList.toggle('is-vertical', poster.hasAttribute('data-hoch'));
  stage.append(frame);
  part?.setAttribute('aria-current', 'true');
  mark();
  if (focus) frame.focus({ preventScroll: true });
}

function select(id) {
  if (id === current || !posters.has(id)) return;
  stop();
  for (const map of [posters, panels]) {
    for (const [key, el] of map) {
      el.hidden = key !== id;
      el.classList.toggle('is-new', key === id);
    }
  }
  current = id;
  const picture = posters.get(id).querySelector('img');
  if (glow && picture) {
    glow.removeAttribute('srcset');
    glow.src = picture.getAttribute('src');
  }
  mark();
}

/* ---------- Leiste blättern ---------- */
function reveal(item) {
  const box = item.parentElement.getBoundingClientRect();
  const view = strip.getBoundingClientRect();
  const edge = parseFloat(getComputedStyle(strip).paddingLeft) || 0;
  if (box.left < view.left + edge) strip.scrollBy({ left: box.left - view.left - edge, behavior: behavior() });
  else if (box.right > view.right - edge) strip.scrollBy({ left: box.right - view.right + edge, behavior: behavior() });
}

let queued = 0;
function syncArrows() {
  queued = 0;
  const max = strip.scrollWidth - strip.clientWidth;
  for (const button of arrows) {
    const end = Number(button.dataset.dir) < 0 ? strip.scrollLeft <= 2 : strip.scrollLeft >= max - 2;
    button.setAttribute('aria-disabled', String(end));
  }
}
const queue = () => { queued ||= requestAnimationFrame(syncArrows); };
strip.addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue, { passive: true });
queue();

for (const button of arrows) {
  button.addEventListener('click', () => {
    if (button.getAttribute('aria-disabled') === 'true') return;
    strip.scrollBy({ left: Number(button.dataset.dir) * strip.clientWidth * 0.7, behavior: behavior() });
  });
}

/* ---------- Bedienung ---------- */
// Mit JavaScript wählen und starten die Links im Seiteninhalt, also verhalten sie sich wie Knöpfe.
for (const el of [...posters.values(), ...items, ...section.querySelectorAll('.fi-parts a')]) {
  el.setAttribute('role', 'button');
  el.addEventListener('keydown', (event) => {
    if (event.key !== ' ') return;
    event.preventDefault();
    el.click();
  });
}

stage.addEventListener('click', (event) => {
  if (!event.target.closest('.fi-poster') || !plain(event)) return;
  event.preventDefault();
  play({ focus: true });
});

section.querySelector('.fi-info').addEventListener('click', (event) => {
  const part = event.target.closest('.fi-parts a');
  if (!part || !plain(event)) return;
  event.preventDefault();
  play({ part, focus: true });
  stage.scrollIntoView({ block: 'nearest', behavior: behavior() });
});

// Mit der Tastatur: auch teilweise sichtbare Einträge ganz ins Bild holen.
strip.addEventListener('focusin', (event) => {
  const item = event.target.closest('[data-film]');
  if (item && item.matches(':focus-visible')) reveal(item);
});

// Erster Klick wählt aus; läuft schon ein Video, startet gleich das neue.
// Ein Klick auf den bereits gewählten Film spielt ihn ab.
strip.addEventListener('click', (event) => {
  const item = event.target.closest('[data-film]');
  if (!item || !plain(event)) return;
  event.preventDefault();
  const id = item.dataset.film;
  const same = id === current;
  const running = Boolean(frame);
  select(id);
  if (running ? !same : same) play();
  reveal(item);
  const keyboard = event.detail === 0;
  stage.scrollIntoView({ block: 'nearest', behavior: keyboard ? 'instant' : behavior() });
  // Tastatur: Ist der Eintrag danach aus dem Bild, geht der Fokus mit zur Bühne.
  if (keyboard) {
    const box = item.getBoundingClientRect();
    if (Math.min(box.bottom, innerHeight) - Math.max(box.top, 0) < box.height * 0.9) {
      (frame ?? posters.get(id)).focus({ preventScroll: true });
    }
  }
});

strip.addEventListener('keydown', (event) => {
  const index = items.indexOf(event.target.closest('[data-film]'));
  if (index < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
  const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: items.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  const item = items[Math.max(0, Math.min(items.length - 1, next))];
  item.focus({ preventScroll: true });
  reveal(item);
});

// Alte Links wie #werk/<id> (base.js)
document.addEventListener('lmf:show-film', (event) => {
  const item = items.find((el) => el.dataset.film === event.detail?.id);
  if (!item) return;
  select(item.dataset.film);
  reveal(item);
});
})(); } catch (error) { console.error("src/js/filme.js", error); } })();
/* === src/js/ueber.js === */
;(() => { try { (() => {
// Wischbare Partner-Reihe: Per Tastatur angesteuerte Karten ganz ins Bild holen.
document.querySelector('.ue-plist')?.addEventListener('focusin', (event) => {
  const card = event.target.closest('li');
  if (card && event.target.matches(':focus-visible')) card.scrollIntoView({ block: 'nearest', inline: 'start' });
});

// Zeitstrahl zeichnet sich einmal, wenn er ins Bild kommt. Ohne JavaScript steht er fertig da.
const line = document.querySelector('.ue-tl');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (line && !calm && 'IntersectionObserver' in window && line.getBoundingClientRect().top > innerHeight) {
  line.classList.add('ue-wait');
  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    line.classList.add('ue-go');
    line.classList.remove('ue-wait');
    setTimeout(() => line.classList.remove('ue-go'), 2600);
  }, { rootMargin: '0px 0px -12% 0px' });
  watcher.observe(line);
}
})(); } catch (error) { console.error("src/js/ueber.js", error); } })();
/* === src/js/kontakt.js === */
;(() => { try { (() => {
// E-Mail-Adresse kopieren und ruhige Bewegung des Wasserzeichens.
const section = document.getElementById('kontakt');
const button = section?.querySelector('.ko-copy');
const status = section?.querySelector('[data-ko-status]');

if (button && navigator.clipboard?.writeText) {
  const label = button.querySelector('.ko-copy-text');
  let timer = 0;
  button.hidden = false;
  button.closest('.ko-row').classList.add('ko-has-copy');
  button.addEventListener('click', async () => {
    let ok = true;
    try { await navigator.clipboard.writeText(button.dataset.copy); } catch { ok = false; }
    button.classList.toggle('ko-done', ok);
    label.textContent = ok ? 'Kopiert' : 'Ging nicht';
    status.textContent = ok ? 'E-Mail-Adresse kopiert.' : 'Kopieren ging nicht. Adresse bitte markieren.';
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.classList.remove('ko-done');
      label.textContent = 'Kopieren';
      status.textContent = '';
    }, 2200);
  });
}

// Wasserzeichen wandert beim Scrollen leicht mit.
if (section && !matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  let frame = 0;
  let visible = false;
  const move = () => {
    frame = 0;
    const box = section.getBoundingClientRect();
    // 0 = Abschnitt kommt von unten ins Bild, 1 = er ist ganz da (Seitenende)
    const seen = Math.min(1, Math.max(0, (innerHeight - box.top) / box.height));
    section.style.setProperty('--ko-shift', `${Math.round((1 - seen) * 40)}px`);
  };
  const schedule = () => { if (visible) frame ||= requestAnimationFrame(move); };
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(section);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
}
})(); } catch (error) { console.error("src/js/kontakt.js", error); } })();
