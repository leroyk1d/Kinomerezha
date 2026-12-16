const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('kino.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('kino.' + k, JSON.stringify(v)); } catch { /* сховище недоступне */ } },
};
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const cap = t => t[0].toUpperCase() + t.slice(1);
const fmtDate = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => cap(fromIso(s).toLocaleDateString('uk-UA', o));
const days = () => Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return iso(d); });
function isPast(date, time) {
  const now = new Date(), today = iso(now);
  if (date !== today) return date < today;
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
}
const sessionKey = (f, c, d, t) => [f, c, d, t].join('|');
const isVip = row => row > ROWS - CFG.vip_rows;
const seatPrice = (cinemaId, time, row) => CINEMAS[cinemaId].price + (time >= CFG.evening_from ? CFG.evening_extra : 0) + (isVip(row) ? CFG.vip_extra : 0);
const sessionUrl = (f, c, d, t) => `broniuvannia.html?film=${f}&cinema=${c}&date=${d}&time=${t}`;
const filmById = id => FILMS.find(f => f.id === id);
const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return m > 10 && m < 15 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };

function toast(msg) {
  let t = $('#toast');
  if (!t) { t = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' }); document.body.append(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3200);
}
function initChrome() {
  const btn = $('#theme-toggle');
  const paint = () => { const dark = document.documentElement.dataset.theme === 'dark'; btn.textContent = dark ? '☀ Світла' : '☾ Темна'; btn.setAttribute('aria-pressed', String(dark)); };
  btn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next; store.set('theme', next); paint();
  });
  paint();
  const badge = $('#bookings-badge');
  ready.then(() => api('/api/bookings')).then(list => {
    const active = list.filter(b => !isPast(b.date, b.time)).length;
    if (badge && active) { badge.textContent = active; badge.hidden = false; badge.setAttribute('aria-label', `, активних: ${active}`); }
  }).catch(() => {});
  ready.catch(e => { const m = $('main'); if (m && !$('#fatal')) m.prepend(el('p', { id: 'fatal', class: 'empty', role: 'alert', text: e.offline ? 'Не вдалося з’єднатися із сервером. Запустіть backend (python backend/app.py) і оновіть сторінку.' : e.message })); });
}
document.addEventListener('DOMContentLoaded', initChrome);
