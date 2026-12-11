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
