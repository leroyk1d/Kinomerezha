// Статична демонстраційна API-версія для GitHub Pages.
let FILMS=[], CINEMAS={}, SESSIONS={}, CFG={}, ROWS=6, SEATS=10, MAX_SEATS=6;
const clientId=(()=>{try{let id=localStorage.getItem('kino.client');if(!id){id=crypto.randomUUID?crypto.randomUUID():String(Date.now());localStorage.setItem('kino.client',id)}return id}catch{return 'anon-demo'}})();
const DATA=fetch('./data.json').then(r=>{if(!r.ok)throw Error('Не вдалося завантажити дані сайту');return r.json()});
function fail(message,status=404){const e=new Error(message);e.status=status;throw e}
async function api(path,{method='GET',body}={}){
 const d=await DATA, u=new URL(path,location.href), p=u.pathname, verb=method.toUpperCase();
 if(p.endsWith('/api/catalog'))return {...d.catalog,dates:Array.from({length:7},(_,i)=>{const x=new Date();x.setDate(x.getDate()+i);return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`})};
 const fm=p.match(/\/api\/films\/([^/]+)$/);if(fm)return d.films[decodeURIComponent(fm[1])]||fail('Фільм не знайдено');
 if(p.endsWith('/api/news'))return d.news.slice(0,Math.min(Number(u.searchParams.get('limit')||50),100));
 if(p.endsWith('/api/seats'))return {taken:[],past:false};
 if(p.endsWith('/api/availability')){const out={};for(const [fid,cs] of Object.entries(d.catalog.sessions))for(const [cid,ts] of Object.entries(cs))if(cid===u.searchParams.get('cinema'))for(const t of ts)out[`${fid}|${t}`]=60;return out}
 const pm=p.match(/\/api\/promo\/([^/]+)$/);if(pm){const code=decodeURIComponent(pm[1]).toUpperCase(),percent=d.promos[code];if(!percent)return fail('Такого промокоду немає');return {code,percent}}
 const key='kino.demo.bookings',items=()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}},save=a=>localStorage.setItem(key,JSON.stringify(a));
 if(p.endsWith('/api/bookings')&&verb==='GET')return items();
 if(p.endsWith('/api/bookings')&&verb==='POST'){
  const b=body||{},cin=d.catalog.cinemas[b.cinema],film=d.catalog.films.find(x=>x.id===b.film);if(!cin||!film||!Array.isArray(b.seats)||!b.seats.length) return fail('Перевірте дані бронювання',422);
  const cfg=d.catalog.config,subtotal=b.seats.reduce((sum,id)=>{const row=Number(String(id).split('-')[0]);return sum+cin.price+(b.time>=cfg.evening_from?cfg.evening_extra:0)+(row>cfg.rows-cfg.vip_rows?cfg.vip_extra:0)},0),pct=d.promos[String(b.promo||'').toUpperCase()]||0,total=subtotal-Math.round(subtotal*pct/100),ticket={code:'DEMO-'+Math.random().toString(36).slice(2,8).toUpperCase(),film:b.film,cinema:b.cinema,date:b.date,time:b.time,seats:b.seats,subtotal,total,promo:b.promo||'',name:b.name||'',phone:b.phone||'',email:b.email||'',status:'confirmed',created:new Date().toISOString()};save([ticket,...items()]);return ticket;
 }
 const del=p.match(/\/api\/bookings\/([^/]+)$/);if(del&&verb==='DELETE'){const a=items(),left=a.filter(x=>x.code!==decodeURIComponent(del[1]));if(left.length===a.length)return fail('Бронювання не знайдено');save(left);return {ok:true}}
 if(p.includes('/api/admin/'))return fail('Адмін-панель працює у повній версії на Python-хостингу',501);
 return fail('Невідомий маршрут API');
}
const ready=api('/api/catalog').then(c=>{FILMS=c.films;CINEMAS=c.cinemas;SESSIONS=c.sessions;CFG=c.config;ROWS=CFG.rows;SEATS=CFG.seats;MAX_SEATS=CFG.max_seats;return c});
