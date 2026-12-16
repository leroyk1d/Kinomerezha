ready.then(() => {
  const grid = $('#film-grid'), count = $('#count');
  const favs = new Set(store.get('fav', []));
  const ui = { q: $('#q'), genre: $('#genre'), sort: $('#sort'), fav: $('#only-fav') };
  for (const g of [...new Set(FILMS.map(f => f.genre))]) ui.genre.append(el('option', { value: g, text: g }));

  function nextSession(film) {
    const today = iso(new Date());
    let best = null;
    for (const c of Object.keys(CINEMAS)) for (const t of SESSIONS[film.id][c])
      if (!isPast(today, t) && (!best || t < best.t)) best = { t, c };
    return best;
  }
  function card(f) {
    const next = nextSession(f), on = favs.has(f.id);
    const heart = el('button', { type: 'button', class: 'fav', 'aria-pressed': String(on),
      'aria-label': `В обране: ${f.title}`, text: on ? '♥' : '♡',
      onclick: () => {
        favs.has(f.id) ? favs.delete(f.id) : favs.add(f.id);
        store.set('fav', [...favs]);
        toast(favs.has(f.id) ? `«${f.title}» додано в обране` : `«${f.title}» прибрано з обраного`);
        render();
      } });
    return el('article', {},
      el('div', { class: `poster ${f.cls}` }, el('img', { src: f.img, alt: f.alt || '', title: f.title, width: 500, height: 750, loading: 'lazy' }), heart),
      el('div', { class: 'film-info' },
        el('h2', {}, el('a', { href: `film.html?id=${f.id}`, text: f.title })),
        el('p', { class: 'film-meta', text: `${f.genre} · ${f.year} · ${f.min} хв` }),
        el('p', { text: f.desc }),
        el('p', { class: 'next', text: next ? `Найближчий сеанс сьогодні: ${next.t}, «${CINEMAS[next.c].name}»` : 'Сьогодні сеансів більше немає' }),
        el('div', { class: 'actions' },
          el('a', { class: 'button', href: `rozklad.html?film=${f.id}` }, 'Обрати сеанс', el('span', { class: 'sr-only', text: ` — ${f.title}` })),
          el('a', { class: 'more-link', href: `film.html?id=${f.id}` }, 'Детальніше', el('span', { class: 'sr-only', text: ` про фільм ${f.title}` })))));
  }
  function render() {
    const q = ui.q.value.trim().toLowerCase();
    let list = FILMS.filter(f => (!q || (f.title + ' ' + f.desc).toLowerCase().includes(q))
      && (!ui.genre.value || f.genre === ui.genre.value) && (!ui.fav.checked || favs.has(f.id)));
    const by = { title: (a, b) => a.title.localeCompare(b.title, 'uk'), year: (a, b) => b.year - a.year, min: (a, b) => a.min - b.min };
    if (by[ui.sort.value]) list.sort(by[ui.sort.value]);
    grid.replaceChildren(...list.map(card));
    count.textContent = list.length ? `Знайдено: ${list.length}` : '';
    if (!list.length) grid.append(el('p', { class: 'empty', text: ui.fav.checked && !favs.size ? 'В обраному поки порожньо — натисніть ♡ на постері.' : 'Нічого не знайдено. Спробуйте змінити пошук або фільтри.' }));
  }
  Object.values(ui).forEach(i => i.addEventListener('input', render));
  $('#reset').addEventListener('click', () => { ui.q.value = ui.genre.value = ui.sort.value = ''; ui.fav.checked = false; render(); });
  render();

  // ----- бічна панель: найближчі сеанси та новини -----
  const todayIso = iso(new Date());
  const upcoming = FILMS.flatMap(f => Object.keys(CINEMAS).flatMap(c => SESSIONS[f.id][c].filter(t => !isPast(todayIso, t)).map(t => ({ f, c, t }))))
    .sort((x, y) => x.t.localeCompare(y.t)).slice(0, 5);
  $('#today').replaceChildren(...(upcoming.length
    ? upcoming.map(s => el('li', {}, el('a', { href: sessionUrl(s.f.id, s.c, todayIso, s.t) }, el('strong', { text: s.t }), ` ${s.f.title} `, el('small', { text: `«${CINEMAS[s.c].name}»` }))))
    : [el('li', {}, 'Сьогодні сеансів більше немає. ', el('a', { href: 'rozklad.html', text: 'Дивіться розклад на завтра' }))]));
  api('/api/news?limit=3').then(list => $('#side-news').replaceChildren(...list.map(n =>
    el('li', {}, el('a', { href: `novyny.html#news-${n.id}`, text: n.title }), el('small', { text: fmtDate(n.published, { day: 'numeric', month: 'long' }) }))))).catch(() => {});
});
