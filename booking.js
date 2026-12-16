ready.then(async () => {
  const q = new URLSearchParams(location.search), allDays = days();
  const film = filmById(q.get('film')) || FILMS[0];
  const cinemaId = Object.hasOwn(CINEMAS, q.get('cinema')) ? q.get('cinema') : 'panorama';
  const cinema = CINEMAS[cinemaId], times = SESSIONS[film.id][cinemaId];
  const date = allDays.includes(q.get('date')) ? q.get('date') : allDays[0];
  let time = q.get('time');
  if (/^\d$/.test(time)) time = times[+time];            // старі посилання ?time=0..2
  if (!times.includes(time)) time = times[1];
  const past = isPast(date, time);
  const selected = new Set();
  let booked = false, taken = new Set();
  const buildSeatsOnly = () => { booked = true; selected.clear(); buildSeats(); };
  let promo = '', promoPct = 0;

  const seatsBox = $('#seats'), form = $('#booking-form'), confirmBtn = $('#confirm'), status = $('#status');
  $('#booking-session').textContent = [film.title, cinema.name, cinema.hall, fmtDate(date), time].join(' • ');
  document.title = `Бронювання: ${film.title}, ${time} | Кіномережа`;
  $('#other-times').append(...times.map(t => el('a', { class: 'time' + (t === time ? ' featured' : ''), href: sessionUrl(film.id, cinemaId, date, t),
    ...(t === time ? { 'aria-current': 'true' } : {}) , text: t })));
  if (past) status.textContent = 'Цей сеанс уже розпочався — бронювання недоступне. Оберіть інший час.';

  function buildSeats() {
    const occ = taken;
    for (const s of [...selected]) if (occ.has(s)) selected.delete(s);
    seatsBox.replaceChildren(...Array.from({ length: ROWS }, (_, i) => {
      const r = i + 1;
      return el('div', { class: 'seat-row' }, el('span', { 'aria-hidden': 'true', text: r }),
        ...Array.from({ length: SEATS }, (_, j) => {
          const s = j + 1, id = `${r}-${s}`, taken = occ.has(id), price = seatPrice(cinemaId, time, r);
          return el('button', { type: 'button', class: isVip(r) ? 'vip' : '', 'data-id': id, text: s,
            'aria-pressed': String(selected.has(id)), disabled: taken || past,
            'aria-label': `Ряд ${r}, місце ${s}, ${price} грн${taken ? ', зайнято' : ''}`,
            onclick: () => toggle(id) });
        }));
    }));
    if (!booked) summary();
  }
  function toggle(id) {
    if (selected.has(id)) selected.delete(id);
    else if (selected.size >= MAX_SEATS) { status.textContent = `Можна обрати не більше ${MAX_SEATS} місць за одне бронювання.`; return; }
    else selected.add(id);
    $(`[data-id="${id}"]`).setAttribute('aria-pressed', String(selected.has(id)));
    status.textContent = ''; summary();
  }
  function totals() {
    const sub = [...selected].reduce((s, id) => s + seatPrice(cinemaId, time, +id.split('-')[0]), 0);
    const pct = promoPct, discount = Math.round(sub * pct / 100);
    return { sub, pct, discount, total: sub - discount };
  }
  function summary() {
    const ids = [...selected].sort((a, b) => { const [r1, s1] = a.split('-').map(Number), [r2, s2] = b.split('-').map(Number); return r1 - r2 || s1 - s2; });
    const rows = new Map();
    for (const id of ids) { const [r, s] = id.split('-'); (rows.get(r) || rows.set(r, []).get(r)).push(s); }
    const t = totals(), n = ids.length;
    $('#selection').textContent = n ? [...rows].map(([r, s]) => `Ряд ${r} · Місця ${s.join(', ')}`).join(' · ') : 'Оберіть місця в залі';
    $('#quantity').textContent = n ? `${n} ${plural(n, 'квиток', 'квитки', 'квитків')} · ${t.sub} грн` : `від ${cinema.price} грн за квиток`;
    $('#discount').textContent = t.discount ? `Знижка ${t.pct}%: −${t.discount} грн` : '';
    $('#total').textContent = `${t.total} грн`;
    $('#clear-sel').hidden = !n;
    confirmBtn.disabled = !n || past;
  }
  $('#clear-sel').addEventListener('click', () => { selected.clear(); buildSeats(); });
  $('#promo-apply').addEventListener('click', async () => {
    const code = $('#promo').value.trim().toUpperCase(), msg = $('#promo-msg');
    promo = ''; promoPct = 0;
    if (!code) msg.textContent = '';
    else try { const r = await api(`/api/promo/${encodeURIComponent(code)}`); promo = r.code; promoPct = r.percent; msg.textContent = `Промокод застосовано: −${r.percent}%`; }
    catch (e) { msg.textContent = e.offline ? e.message : 'Такого промокоду немає. Спробуйте KINO10 або STUDENT.'; }
    summary();
  });

  // Валідація форми
  const rules = {
    name: v => v.trim().length >= 2 || 'Вкажіть ім’я (мінімум 2 символи)',
    phone: v => /^\+?[\d\s()-]{10,15}$/.test(v.trim()) || 'Вкажіть телефон, напр. +380 50 123 45 67',
    email: v => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Перевірте адресу електронної пошти',
  };
  function validate() {
    let first = null;
    for (const [id, rule] of Object.entries(rules)) {
      const input = $('#' + id), res = rule(input.value), err = $(`#${id}-err`);
      err.textContent = res === true ? '' : res;
      input.setAttribute('aria-invalid', String(res !== true));
      if (res !== true && !first) first = input;
    }
    first?.focus();
    return !first;
  }
  const saved = store.get('contact', {});
  for (const k of ['name', 'phone', 'email']) $('#' + k).value = saved[k] || '';

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (past || !selected.size || !validate()) return;
    const contact = { name: $('#name').value.trim(), phone: $('#phone').value.trim(), email: $('#email').value.trim() };
    confirmBtn.disabled = true;
    try {
      const booking = await api('/api/bookings', { method: 'POST', body: { film: film.id, cinema: cinemaId, date, time, seats: [...selected], promo, ...contact } });
      store.set('contact', contact);
      showTicket(booking);
    } catch (err) {
      if (err.data?.fields) for (const [k, v] of Object.entries(err.data.fields)) { const er = $(`#${k}-err`); if (er) er.textContent = v; }
      status.textContent = err.status === 409 ? 'Деякі з обраних місць щойно забронював хтось інший. Оберіть інші.' : err.message;
      if (err.status === 409) await refresh();
      confirmBtn.disabled = !selected.size;
    }
  });
  function showTicket(b) {
    const seats = b.seats.map(s => { const [r, n] = s.split('-'); return `ряд ${r}, місце ${n}`; }).join('; ');
    form.hidden = true; $('#selection').parentElement.hidden = true; $('#clear-sel').hidden = true; $('#booking-title').textContent = 'Бронювання підтверджено';
    const box = $('#ticket');
    box.hidden = false;
    box.replaceChildren(el('p', { class: 'code', text: b.code }), el('h3', { text: film.title }),
      el('p', { text: `${fmtDate(date)} · ${time}` }), el('p', { text: `«${cinema.name}», ${cinema.hall}` }),
      el('p', { text: `Місця: ${seats}` }), el('p', { class: 'total', text: `${b.total} грн` }),
      el('div', { class: 'actions no-print' },
        el('button', { type: 'button', class: 'button confirm', onclick: () => window.print() }, 'Друкувати квиток'),
        el('a', { class: 'button ghost', href: 'moi-bronyuvannia.html' }, 'Мої бронювання')));
    status.textContent = 'Демо-бронювання збережено в цьому браузері. Оплата не потрібна.';
    taken = new Set([...taken, ...b.seats]); buildSeatsOnly(); $('#booking-title').focus();
  }
  async function refresh() {
    if (booked) return;
    try { taken = new Set((await api(`/api/seats?film=${film.id}&cinema=${cinemaId}&date=${date}&time=${time}`)).taken); } catch { /* залишаємо попередній стан */ }
    buildSeats();
  }
  setInterval(refresh, 15000);                       // підтягуємо місця, яких торкнулися інші клієнти
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  await refresh();
});
