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
