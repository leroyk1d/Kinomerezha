ready.then(() => {
  const grid = $('#cinema-grid');
  const h = new Date().getHours();
  grid.replaceChildren(...Object.entries(CINEMAS).map(([id, c]) => {
    const open = h >= c.open[0] && h < c.open[1];
    return el('article', { class: `cinema ${id}` },
      el('h2', { text: c.name }),
      el('p', { class: 'status-badge' + (open ? ' on' : ''), text: open ? 'Відчинено зараз' : 'Зараз зачинено' }),
      el('p', { text: c.address }),
      el('p', { text: `Щодня ${c.open[0]}:00–${c.open[1]}:00 · ${c.hall} · від ${c.price} грн` }),
      el('ul', { class: 'chips' }, ...c.features.map(f => el('li', { text: f }))),
      el('p', {}, el('a', { href: `mailto:${c.email}`, text: c.email })),
      el('a', { class: 'button', href: `rozklad.html?cinema=${id}` }, 'Розклад сеансів', el('span', { class: 'sr-only', text: ` — ${c.name}` })));
  }));
});
