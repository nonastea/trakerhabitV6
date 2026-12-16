/* ============================================================
   V8.1 · AVISOS DEL CALENDARIO — "Mañana tienes: …"
   Tres capas, de la más segura a la más frágil:
   1) Tarjeta en HOY con los eventos de hoy y de mañana (siempre funciona).
   2) Notificación del sistema al abrir la app (si diste permiso). Una PWA en
      iPhone NO puede programar avisos a una hora sin un servidor de push, así
      que el aviso sale cuando abres la app, una vez por día.
   3) Botón 📅 en cada evento: lo agrega al Calendario del iPhone con alarma el
      día anterior. Esa alarma sí suena con la app cerrada.
   No guarda nada en state: solo una marca local de "ya avisé hoy".
   ============================================================ */
(function () {
'use strict';
const U = App.util;
const FLAG = 'habitos-v8:avisoCal';

function evs(k) { return (typeof eventsOnDate === 'function') ? eventsOnDate(k) : []; }
const label = e => (e.allDay || !e.time ? '' : e.time + ' ') + e.text;
const lista = arr => arr.map(label).join(' · ');

function hoyCards() {
  const hoy = U.todayKey(), man = U.addDaysKey(hoy, 1);
  const eh = evs(hoy), em = evs(man), out = [];
  if (eh.length) out.push({ order: 5, area: 'Calendario', titulo: 'Hoy tienes: ' + lista(eh), sub: eh.length > 1 ? eh.length + ' eventos' : 'Toca para ver el calendario', go: 'calendario', tone: 'accent' });
  if (em.length) out.push({ order: 6, area: 'Calendario', titulo: 'Mañana tienes: ' + lista(em), sub: em.length > 1 ? em.length + ' eventos' : 'Toca para ver el calendario', go: 'calendario' });
  return out;
}

/* ---- 2 · notificación al abrir ---- */
const soporta = () => 'Notification' in window && 'serviceWorker' in navigator;
async function avisar() {
  if (!soporta() || Notification.permission !== 'granted') return;
  const hoy = U.todayKey(), em = evs(U.addDaysKey(hoy, 1));
  if (!em.length) return;
  const firma = hoy + '|' + em.map(e => e.id).join(',');
  if (localStorage.getItem(FLAG) === firma) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification('Mañana tienes', { body: lista(em), tag: 'cal-' + hoy, icon: 'assets/icon-192.png', badge: 'assets/icon-192.png' });
    localStorage.setItem(FLAG, firma);
  } catch (e) { console.warn('[avisos]', e); }
}
async function pedirPermiso() {
  if (!soporta()) { U.toast('Este navegador no permite avisos. En iPhone: instala la app en la pantalla de inicio.'); return; }
  const r = await Notification.requestPermission();
  U.toast(r === 'granted' ? 'Avisos activados' : 'Sin permiso: usa el botón 📅 de cada evento');
  if (r === 'granted') { localStorage.removeItem(FLAG); avisar(); }
  if (typeof renderDrawerEvents === 'function') renderDrawerEvents();
}

/* ---- 3 · exportar a Calendario (.ics con alarma el día antes) ---- */
const pad = n => String(n).padStart(2, '0');
const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
function ics(ev) {
  const [y, m, d] = ev.date.split('-').map(Number);
  const ymd = y + pad(m) + pad(d);
  const now = new Date(), stamp = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + '00Z';
  let when, alarm;
  if (ev.allDay || !ev.time) {
    const n = new Date(y, m - 1, d + 1);
    when = 'DTSTART;VALUE=DATE:' + ymd + '\r\nDTEND;VALUE=DATE:' + n.getFullYear() + pad(n.getMonth() + 1) + pad(n.getDate());
    alarm = '-PT15H';                       // 9:00 del día anterior
  } else {
    const [hh, mm] = ev.time.split(':');
    const end = new Date(y, m - 1, d, +hh + 1, +mm);
    when = 'DTSTART:' + ymd + 'T' + hh + mm + '00\r\nDTEND:' + end.getFullYear() + pad(end.getMonth() + 1) + pad(end.getDate()) + 'T' + pad(end.getHours()) + pad(end.getMinutes()) + '00';
    alarm = '-P1D';
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Trackeador Habitos//ES', 'BEGIN:VEVENT',
    'UID:' + ev.id + '@trackeador', 'DTSTAMP:' + stamp, when, 'SUMMARY:' + icsEsc(ev.text),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Mañana tienes: ' + icsEsc(ev.text), 'TRIGGER:' + alarm, 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
function exportar(id) {
  const ev = (state.events || []).find(e => e.id === id); if (!ev) return;
  U.downloadFile('evento-' + ev.date + '.ics', ics(ev), 'text/calendar');
}

/* agrega 📅 a cada evento del cajón del día y el botón para activar avisos */
function enganchar() {
  if (typeof window.renderDrawerEvents !== 'function' || window.renderDrawerEvents._avisos) return;
  const orig = window.renderDrawerEvents;
  const nuevo = function () {
    const r = orig.apply(this, arguments);
    const list = document.getElementById('drawerEventsList');
    if (list && state.drawerDate) {
      const ids = evs(state.drawerDate).map(e => e.id);
      list.querySelectorAll('.drawer-event').forEach((row, i) => {
        if (!ids[i] || row.querySelector('.ev-ics')) return;
        const b = document.createElement('button');
        b.className = 'ev-ics'; b.title = 'Agregar al Calendario del iPhone (avisa el día antes)'; b.textContent = '📅';
        b.onclick = () => exportar(ids[i]);
        row.insertBefore(b, row.querySelector('.ev-del'));
      });
      let pb = document.getElementById('avisosPermiso');
      const mostrar = soporta() && Notification.permission === 'default';
      if (mostrar && !pb) {
        pb = document.createElement('button');
        pb.id = 'avisosPermiso'; pb.className = 'hud-btn secondary'; pb.textContent = '🔔 AVISARME UN DÍA ANTES';
        pb.onclick = pedirPermiso;
        list.parentNode.appendChild(pb);
      } else if (!mostrar && pb) pb.remove();
    }
    return r;
  };
  nuevo._avisos = true;
  window.renderDrawerEvents = nuevo;
}

App.register({
  id: 'avisos',
  defaults() { return { v: 1 }; },
  init() {
    enganchar();
    setTimeout(avisar, 1500);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) avisar(); });
  },
  hoyCards
});
})();
