ready.then(async () => {
  const list = $('#news-list'), chips = $('#news-cats');
  let all = [], cat = '';
  try { all = await api('/api/news'); } catch (e) { list.append(el('p', { class: 'empty', text: e.message })); return; }
  const date = s => fmtDate(s, { day: 'numeric', month: 'long', year: 'numeric' });
  function render() {
    const rows = all.filter(n => !cat || n.category === cat);
    list.replaceChildren(...rows.map(n => el('article', { class: 'news-item', id: `news-${n.id}` },
      el('p', { class: 'meta' }, el('time', { datetime: n.published, text: date(n.published) }), ' · ', el('span', { class: 'tag', text: n.category })),
      el('h2', { text: n.title }), el('p', { text: n.body }))));
    for (const b of $$('button', chips)) b.setAttribute('aria-pressed', String((b.dataset.cat || '') === cat));
    if (location.hash && !cat) document.getElementById(location.hash.slice(1))?.classList.add('hl');
  }
  const mk = (label, c) => el('button', { type: 'button', class: 'tab', 'data-cat': c, onclick: () => { cat = c; render(); } }, label);
  chips.append(mk('Усі', ''), ...[...new Set(all.map(n => n.category))].map(c => mk(c, c)));
  render();
});
