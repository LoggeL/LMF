// Kontakt: rote Fläche, große Überschrift, beschriftete Zeilen, Logo als Wasserzeichen.
const COPY = '<svg class="ic ko-i-copy" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 9h11v11H9zM15 9V4H4v11h5"/></svg>';
const DONE = '<svg class="ic ko-i-done" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m4 13 5 5L20 7"/></svg>';

function mailAddress(url) {
  const match = String(url ?? '').match(/^mailto:([^?]+)/i);
  if (!match) return null;
  try { return decodeURIComponent(match[1]); } catch { return match[1]; }
}

export default function render(ctx) {
  const { esc, icon, logo, extern, tabHint, seite } = ctx;

  const rows = (seite.contacts ?? []).map((c, i) => {
    const address = mailAddress(c.url);
    // Bei E-Mail-Adressen darf vor dem @ umgebrochen werden, falls es sehr schmal wird.
    const value = esc(c.value).replace('@', '<wbr>@');
    const arrow = /^https?:/i.test(c.url ?? '') ? icon('arrow') : icon('right');
    const copy = address
      ? `
          <button class="ko-copy" type="button" data-copy="${esc(address)}" aria-label="E-Mail-Adresse kopieren" hidden>${COPY}${DONE}<span class="ko-copy-text" aria-hidden="true">Kopieren</span></button>`
      : '';
    return `<li class="ko-row" data-reveal style="--rv-delay:${i * 70}ms">
          <a class="ko-link" href="${esc(c.url)}"${extern(c.url)}>
            <span class="ko-label">${esc(c.label)}</span>
            <span class="ko-value">${value}</span>
            ${arrow}${tabHint(c.url)}
          </a>${copy}
        </li>`;
  });

  return `<section id="kontakt" class="section section--red ko" aria-labelledby="h-kontakt">
  <div class="ko-bg" aria-hidden="true">${logo({ cls: 'ko-mark' })}</div>
  <div class="wrap ko-wrap">
    <div class="ko-head" data-reveal>
      <h2 id="h-kontakt" class="ko-title"><span>Schreib</span> <span>mir.</span></h2>
      <p class="ko-sub">Für Projektideen und Fragen.</p>
    </div>
    <ul class="ko-list">
        ${rows.join('\n        ')}
    </ul>
    <p class="vh" role="status" data-ko-status></p>
  </div>
</section>`;
}
