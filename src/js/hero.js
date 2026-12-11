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
