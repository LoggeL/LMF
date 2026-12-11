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
