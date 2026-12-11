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
