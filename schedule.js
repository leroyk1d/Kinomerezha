ready.then(() => {
  const q = new URLSearchParams(location.search), allDays = days();
  const state = {
    cinema: Object.hasOwn(CINEMAS, q.get('cinema')) ? q.get('cinema') : 'panorama',
    date: allDays.includes(q.get('date')) ? q.get('date') : allDays[0],
    film: filmById(q.get('film')) ? q.get('film') : '',
  };
  const list = $('#schedule-list'), tabs = $('#date-tabs'), loc = $('#schedule-location');
  const selCinema = $('#f-cinema'), selFilm = $('#f-film');
  for (const [id, c] of Object.entries(CINEMAS)) selCinema.append(el('option', { value: id, text: `${c.name} — ${c.address}` }));
  for (const f of FILMS) selFilm.append(el('option', { value: f.id, text: f.title }));
  selCinema.value = state.cinema; selFilm.value = state.film;

  function sync() {
    const p = new URLSearchParams({ cinema: state.cinema, date: state.date });
    if (state.film) p.set('film', state.film);
    try { history.replaceState(null, '', '?' + p + location.hash); } catch { /* file:// у деяких браузерах */ }
  }
  function renderTabs() {
    tabs.replaceChildren(...allDays.map((d, i) => el('button', { type: 'button', class: 'tab', 'aria-pressed': String(d === state.date),
      onclick: () => { state.date = d; render(); } },
      el('span', { text: i === 0 ? 'Сьогодні' : i === 1 ? 'Завтра' : fmtDate(d, { weekday: 'short' }) }),
      el('small', { text: fromIso(d).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' }) }))));
  }
  let token = 0;
  async function render() {
    const c = CINEMAS[state.cinema];
    loc.textContent = `${fmtDate(state.date)} • Кінотеатр «${c.name}» • ${c.hall}`;
    renderTabs();
    const my = ++token;
    let av = {};
    try { av = await api(`/api/availability?cinema=${state.cinema}&date=${state.date}`); } catch { /* покажемо без кількості місць */ }
    if (my !== token) return;
    const films = FILMS.filter(f => !state.film || f.id === state.film);
    list.replaceChildren(...films.map(f => {
      const times = SESSIONS[f.id][state.cinema].map((t, i) => {
        const free = av[`${f.id}|${t}`], past = isPast(state.date, t), from = c.price + (t >= CFG.evening_from ? CFG.evening_extra : 0);
        const info = past ? 'Завершено' : free === 0 ? 'Квитків немає' : `${free === undefined ? '' : `Вільно ${free} · `}від ${from} грн`;
        const inner = [el('strong', { text: t }), el('small', { text: info })];
        if (past || free === 0) return el('span', { class: 'time off', 'aria-label': `${f.title}, ${t}: ${info}` }, ...inner);
        return el('a', { class: 'time' + (i === 1 ? ' featured' : ''), href: sessionUrl(f.id, state.cinema, state.date, t),
          'aria-label': `${f.title}, сеанс о ${t}. ${info}` }, ...inner);
      });
      return el('article', { class: 'session', id: f.id },
        el('div', {}, el('h2', { text: f.title }), el('p', { class: 'film-meta', text: `${f.genre} · ${f.min} хв` })),
        el('div', { class: 'times' }, ...times));
    }));
    sync();
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && !state.film) target.classList.add('hl');
  }
  selCinema.addEventListener('change', () => { state.cinema = selCinema.value; render(); });
  selFilm.addEventListener('change', () => { state.film = selFilm.value; render(); });
  render();
});
