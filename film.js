ready.then(async () => {
  const id = new URLSearchParams(location.search).get('id');
  const art = $('#film-article'), side = $('#film-side');
  let f;
  try { f = await api(`/api/films/${encodeURIComponent(id || '')}`); }
  catch { $('#film-title').textContent = 'Фільм не знайдено'; art.append(el('p', {}, 'Такого фільму немає. ', el('a', { href: 'index.html', text: 'Повернутися до афіші' }))); $('#more-h').parentElement.hidden = true; return; }

  document.title = `${f.title} (${f.year}) — опис і сеанси | Кіномережа`;
  $('meta[name="description"]').content = `${f.title}: ${f.tagline}. ${f.genre}, ${f.year}, ${f.min} хв. Розклад сеансів і бронювання квитків.`;
  $('#crumb').textContent = f.title; $('#film-title').textContent = f.title; $('#film-lead').textContent = f.tagline;

  // основна колонка: що найважливіше — зверху
  const todayIso = iso(new Date());
  const sessions = Object.entries(CINEMAS).map(([cid, c]) => el('div', { class: 'cinema-times' }, el('h3', { text: `«${c.name}»` }),
    el('div', { class: 'times' }, ...SESSIONS[f.id][cid].map(t => isPast(todayIso, t)
      ? el('span', { class: 'time off', text: t, 'aria-label': `${t}, сеанс завершено` })
      : el('a', { class: 'time', href: sessionUrl(f.id, cid, todayIso, t), text: t })))));
  art.append(
    el('h2', { text: 'Про що фільм' }), ...f.synopsis.map(t => el('p', { text: t })),
    el('h2', { text: 'Сеанси сьогодні' }), ...sessions,
    el('p', {}, el('a', { class: 'button', href: `rozklad.html?film=${f.id}` }, 'Усі сеанси та бронювання')),
    el('h2', { text: 'Цікаві факти' }), el('ul', { class: 'facts' }, ...f.facts.map(t => el('li', { text: t }))));

  // бічна панель: постер із підписом і довідкові дані
  const rows = [['Жанр', f.genre], ['Рік', f.year], ['Тривалість', `${f.min} хв`], ['Режисер', f.director], ['Студія', f.studio], ['Країна', f.country], ['Композитор', f.composer]];
  side.append(
    el('figure', {}, el('img', { src: f.img, alt: f.alt, title: `${f.title}, ${f.year}`, width: 500, height: 750 }), el('figcaption', { text: `Постер: «${f.title}», ${f.year}` })),
    el('section', { class: 'side-block' }, el('h2', { text: 'Про фільм' }), el('dl', { class: 'info' }, ...rows.flatMap(([k, v]) => [el('dt', { text: k }), el('dd', { text: String(v) })]))));

  // «Дивіться також»
  $('#more').append(...FILMS.filter(x => x.id !== f.id).map(x => el('a', { class: 'more-card', href: `film.html?id=${x.id}` },
    el('img', { src: x.img, alt: x.alt || '', title: x.title, width: 500, height: 750, loading: 'lazy' }), el('span', {}, el('strong', { text: x.title }), el('small', { text: `${x.genre} · ${x.year}` })))));
});
