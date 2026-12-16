ready.then(async () => {
  const box = $('#my-list');
  async function render() {
    let all = [];
    try { all = await api('/api/bookings'); } catch (e) { box.replaceChildren(el('p', { class: 'empty', text: e.message })); return; }
    if (!all.length) { box.replaceChildren(el('p', { class: 'empty' }, 'У вас ще немає бронювань. ', el('a', { href: 'rozklad.html', text: 'Обрати сеанс' }))); return; }
    box.replaceChildren(...all.map(b => {
      const past = isPast(b.date, b.time), f = filmById(b.film);
      const seats = b.seats.map(s => { const [r, n] = s.split('-'); return `ряд ${r}, місце ${n}`; }).join('; ');
      return el('article', { class: 'ticket' + (past ? ' past' : '') },
        el('p', { class: 'code', text: b.code }),
        el('h2', { text: f ? f.title : b.film }),
        el('p', { text: `${fmtDate(b.date)} · ${b.time} · «${CINEMAS[b.cinema].name}», ${CINEMAS[b.cinema].hall}` }),
        el('p', { text: `Місця: ${seats}` }),
        el('p', { class: 'film-meta', text: `${b.name} · ${b.phone}` }),
        el('p', { class: 'total', text: `${b.total} грн` + (b.promo ? ` (код ${b.promo})` : '') }),
        el('div', { class: 'actions no-print' },
          past ? el('span', { class: 'status-badge', text: 'Сеанс завершено' }) : el('button', { type: 'button', class: 'button danger',
            onclick: async () => {
              if (!confirm(`Скасувати бронювання ${b.code}?`)) return;
              try { await api(`/api/bookings/${b.code}`, { method: 'DELETE' }); toast('Бронювання скасовано, місця звільнено'); } catch (e) { toast(e.message); }
              render();
            } }, 'Скасувати'),
          el('button', { type: 'button', class: 'button ghost', onclick: () => window.print() }, 'Друкувати')));
    }));
  }
  render();
});
