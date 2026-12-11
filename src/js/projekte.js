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
