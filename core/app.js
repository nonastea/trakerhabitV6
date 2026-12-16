/* ============================================================
   V7 · App — registro de módulos, almacenamiento por módulo,
   navegación (HOY · HÁBITOS · CUERPO · PLATA · AGENDA + ⚙) y utilidades.
   Se carga DESPUÉS de core/core.js y ANTES de los módulos.
   Los módulos llaman App.register({...}); index.html llama App.boot().
   Contrato completo: CONTRATO_MODULOS.md
   ============================================================ */
(function () {
'use strict';

const MOD_PREFIX = 'habitos-v7:';
const mods = [];          // módulos registrados
const listeners = {};     // eventos
const subviews = {};      // parentId -> [{id,label,order,render,mod}]
let currentSub = {};      // parentId -> subId activo
let booted = false;

/* ---------------- utilidades ---------------- */
const pad = n => String(n).padStart(2, '0');
function keyOf(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function todayKey() { return keyOf(new Date()); }
function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); }
function addDaysKey(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
function daysBetween(a, b) { return Math.round((parseKey(b) - parseKey(a)) / 86400000); }
function mondayOf(k) { const d = parseKey(k); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return keyOf(d); }
function weekKey(k) { // ISO 8601: 'YYYY-Www'
  const d = parseKey(k); const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day + 3);
  const firstThu = new Date(d.getFullYear(), 0, 4, 12);
  const wk = 1 + Math.round(((d - firstThu) / 86400000 - 3 + ((firstThu.getDay() + 6) % 7)) / 7);
  return `${d.getFullYear()}-W${pad(wk)}`;
}
function monthKey(k) { return (k || todayKey()).slice(0, 7); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function uid(p) { return (p || 'x') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function fmtNum(n, dec) { if (n == null || isNaN(n)) return '—'; return Number(n).toLocaleString('es-CL', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec == null ? 1 : dec }); }
function fmtCLP(n) { if (n == null || isNaN(n)) return '—'; return '$' + Math.round(n).toLocaleString('es-CL'); }
function fmtUSD(n) { if (n == null || isNaN(n)) return '—'; return 'US$' + Number(n).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function toast(msg) { if (typeof showToast === 'function') showToast(msg); }
function downloadFile(name, text, mime) {
  const blob = new Blob([text], { type: mime || 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
    ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
    ta.remove(); return ok;
  }
}
// csv: filas = array de objetos; columnas = array de nombres (orden fijo)
function toCSV(rows, cols) {
  const q = v => { if (v == null) return ''; const s = String(v); return /[",\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [cols.join(',')].concat(rows.map(r => cols.map(c => q(r[c])).join(','))).join('\n');
}

/* ---------------- eventos ---------------- */
function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
function emit(evt, payload) { (listeners[evt] || []).forEach(fn => { try { fn(payload); } catch (e) { console.error(e); } }); }

/* ---------------- datos por módulo ---------------- */
// Cada módulo vive en state[id] y en localStorage 'habitos-v7:<id>'.
// state[id]._mod = timestamp del último cambio (lo usa la sincronización).
function loadModule(m) {
  let d = null;
  try { const raw = localStorage.getItem(MOD_PREFIX + m.id); if (raw) d = JSON.parse(raw); } catch (e) { console.error(e); }
  const def = m.defaults ? m.defaults() : {};
  state[m.id] = Object.assign(def, d || {});
  if (!state[m.id]._mod) state[m.id]._mod = 0;
}
function data(id) { return state[id]; }
function persist(id) {
  try { localStorage.setItem(MOD_PREFIX + id, JSON.stringify(state[id])); }
  catch (e) { toast('ERROR AL GUARDAR ' + id.toUpperCase()); }
}
// save(id): guarda, marca para sincronizar, avisa a todos (HOY, Milo, Datos)
function save(id, opts) {
  opts = opts || {};
  if (!state[id]) return;
  if (!opts.silent) state[id]._mod = Date.now();
  persist(id);
  if (!opts.silent && window.Sync) Sync.markDirty(id);
  try { if (window.MODO_JUEGO && MODO_JUEGO.invalidar) MODO_JUEGO.invalidar(); } catch (e) {}
  emit('change', id);
  if (!opts.noRender) refreshVisible();
}
// para que sync.js reemplace los datos de un módulo con los de la nube
function replaceModuleData(id, d) {
  const m = mods.find(x => x.id === id);
  const def = m && m.defaults ? m.defaults() : {};
  state[id] = Object.assign(def, d || {});
  persist(id);
  emit('change', id);
}

/* ---------------- hábitos automáticos ---------------- */
// Marca (sin desmarcar) el primer hábito cuyo nombre calce con el regex.
function autoMarkHabit(regex, dateKey) {
  try {
    const h = (state.habits || []).find(x => regex.test(x.name || ''));
    if (!h) return false;
    const k = dateKey || todayKey();
    if (state.completions[h.id] && state.completions[h.id][k]) return false;
    if (typeof toggleDone === 'function') { toggleDone(h.id, startOfDay(parseKey(k))); return true; }
  } catch (e) { console.error(e); }
  return false;
}

/* ---------------- navegación ---------------- */
const ICONS = {
  hoy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  habitos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  cuerpo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M8 22l4-7 4 7M6 11l6-2 6 2"/></svg>',
  plata: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="13" rx="2"/><circle cx="12" cy="12.5" r="2.5"/><path d="M6 9.5h.01M18 15.5h.01"/></svg>',
  datos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="20" x2="6" y2="12"/><line x1="12" y1="20" x2="12" y2="5"/><line x1="18" y1="20" x2="18" y2="9"/></svg>'
};
// V8.1 · menú nuevo: HOY · HÁBITOS · CUERPO · PLATA · AGENDA, y ⚙ CONFIGURACIÓN arriba.
// vistas principales de la barra inferior (móvil) y lateral (escritorio)
const MAIN_TABS = [
  { view: 'hoy', label: 'HOY' },
  { view: 'habitos', label: 'HÁBITOS' },
  { view: 'cuerpo', label: 'CUERPO' },
  { view: 'plata', label: 'PLATA' },
  { view: 'agenda', label: 'AGENDA' }
];
ICONS.agenda = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="1"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
ICONS.config = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
// Grupos: una pestaña principal con pestañas internas que muestran secciones que ya existían.
// 'real' es la sección (view-<real>) que se muestra; puede depender de si es celular.
const isMob = () => window.matchMedia('(max-width: 720px)').matches;
const GROUPS = {
  habitos: [
    // en el celular el resumen es la lista de hoy + semana; en el computador, los KPI + la tabla
    { id: 'resumen', label: 'RESUMEN', real: () => isMob() ? 'habitos' : 'resumen' },
    { id: 'estadisticas', label: 'ESTADÍSTICAS' }
  ],
  agenda: [
    { id: 'calendario', label: 'CALENDARIO' },
    { id: 'tareas', label: 'TAREAS' }
  ],
  config: [
    { id: 'ajustes', label: 'AJUSTES' },
    { id: 'gestion', label: 'MIS HÁBITOS' },
    { id: 'datos', label: 'DATOS · CLAUDE' }
  ]
};
const GROUP_TITLES = { habitos: 'HÁBITOS', agenda: 'AGENDA', config: 'CONFIGURACIÓN' };
const realOf = it => (it.real ? it.real() : it.id);
let currentGroup = null;
// a qué grupo y pestaña pertenece una vista "real" (p. ej. 'tareas' → agenda/tareas)
function groupOfReal(view) {
  for (const g in GROUPS) for (const it of GROUPS[g]) if (it.id === view || realOf(it) === view) return { g, it };
  return null;
}

function ensureSection(id) {
  let sec = document.getElementById('view-' + id);
  if (!sec) {
    sec = document.createElement('section');
    sec.id = 'view-' + id;
    sec.className = 'hidden v7-view';
    document.querySelector('main.content').appendChild(sec);
  }
  return sec;
}

function buildNav() {
  // Barra inferior (móvil): se reemplaza entera
  const bn = document.getElementById('bottomNav');
  if (bn) {
    bn.innerHTML = MAIN_TABS.map(t =>
      `<button class="bn-item" data-view="${t.view}" onclick="App.go('${t.view}')">${ICONS[t.view] || ''}<span>${t.label}</span></button>`
    ).join('');
  }
  // Barra lateral (escritorio): las mismas 5 pestañas + configuración
  const nav = document.getElementById('nav');
  if (nav) {
    nav.innerHTML = MAIN_TABS.concat([{ view: 'config', label: 'CONFIGURACIÓN' }]).map(t =>
      `<div class="nav-item" data-view="${t.view}">${ICONS[t.view] || ''}<span>${t.label}</span></div>`).join('');
  }
  // ⚙ arriba a la derecha (celular y computador)
  const host = document.querySelector('.top-bar .status-area') || document.querySelector('.top-bar');
  if (host && !document.getElementById('v8Gear')) {
    const g = document.createElement('button');
    g.id = 'v8Gear'; g.className = 'v8-gear'; g.setAttribute('aria-label', 'Configuración');
    g.innerHTML = ICONS.config; g.onclick = () => go('config');
    host.insertBefore(g, host.firstChild);
  }
}
// La gestión de hábitos (antes en HÁBITOS en el computador) pasa a su propia sección dentro de ⚙
function buildGestion() {
  if (document.getElementById('view-gestion')) return;
  const src = document.querySelector('#view-habitos .desktop-only');
  const sec = ensureSection('gestion');
  sec.classList.remove('v7-view');
  if (src) { src.classList.remove('desktop-only'); sec.appendChild(src); }
}

// Pestañas internas de un grupo, arriba de la sección que se está mostrando
function groupTabs(view) {
  document.querySelectorAll('.v8-gtabs').forEach(x => x.remove());
  const f = groupOfReal(view);
  currentGroup = f ? f.g : null;
  if (!f) return;
  const sec = document.getElementById('view-' + view); if (!sec) return;
  const bar = document.createElement('div');
  bar.className = 'v8-gtabs';
  bar.innerHTML = `<h2 class="section-title v8-gtitle">${esc(GROUP_TITLES[f.g])}</h2>
    <div class="m-tabs" role="tablist">${GROUPS[f.g].map(it =>
      `<button role="tab" class="m-tab${it === f.it ? ' on' : ''}" aria-selected="${it === f.it}" onclick="App.go('${f.g}/${it.id}')">${esc(it.label)}</button>`).join('')}</div>`;
  sec.insertBefore(bar, sec.firstChild);
  sec.classList.add('v8-in-group');
}

// Llamado por switchView() de core.js al final
function afterSwitch(view) {
  const f = groupOfReal(view), tab = f ? f.g : view;
  document.querySelectorAll('.bn-item, .nav-item').forEach(el => el.classList.toggle('active', el.dataset.view === tab));
  const gear = document.getElementById('v8Gear'); if (gear) gear.classList.toggle('on', tab === 'config');
  renderView(view);
  groupTabs(view);
}

// go('cuerpo') · go('cuerpo/piel') · go('habitos')
function go(target) {
  const [view, sub] = String(target).split('/');
  if (sub) currentSub[view] = sub;
  if (typeof switchView === 'function') switchView(view);
}
// switchView('agenda') o switchView('tareas') → la sección real, recordando la pestaña del grupo
function resolveView(view) {
  if (GROUPS[view]) {
    const list = GROUPS[view];
    const it = list.find(x => x.id === currentSub[view]) || list[0];
    currentSub[view] = it.id;
    return realOf(it);
  }
  if (view === 'datos' || view === 'mas') { currentSub.config = 'datos'; return 'datos'; }
  const f = groupOfReal(view);
  if (f) { currentSub[f.g] = f.it.id; return realOf(f.it); }
  return view;
}
function wrapSwitchView() {
  const orig = window.switchView;
  if (typeof orig !== 'function' || orig._v8) return;
  const w = function (view) { return orig.call(this, resolveView(view)); };
  w._v8 = true;
  window.switchView = w;
  // al girar o cambiar el tamaño, HÁBITOS › RESUMEN cambia entre la versión celular y la de escritorio
  let wasMob = isMob();
  window.addEventListener('resize', () => {
    const m = isMob(); if (m === wasMob) return; wasMob = m;
    if (currentGroup) w(currentGroup);
  });
}

/* ---------------- render ---------------- */
function viewOwner(view) { return mods.find(m => m.view && m.view.id === view); }

function renderView(view) {
  if (subviews[view]) { renderParent(view); return; }
  const m = viewOwner(view);
  if (m && m.view.render) {
    try { m.view.render(ensureSection(view)); } catch (e) { console.error('[' + m.id + ']', e); }
  }
}

// Vista con pestañas internas (CUERPO: PIEL · ENTRENO · MEDIDAS · SEMANA)
function renderParent(view) {
  const sec = ensureSection(view);
  const list = (subviews[view] || []).slice().sort((a, b) => a.order - b.order);
  if (!list.length) return;
  if (!list.find(s => s.id === currentSub[view])) currentSub[view] = list[0].id;
  const title = (MAIN_TABS.find(t => t.view === view) || {}).label || view.toUpperCase();
  sec.innerHTML = `
    <div class="section-title-row"><h2 class="section-title">${esc(title)}</h2></div>
    <div class="m-tabs" role="tablist">${list.map(s =>
      `<button role="tab" class="m-tab${s.id === currentSub[view] ? ' on' : ''}" aria-selected="${s.id === currentSub[view]}" onclick="App.go('${view}/${s.id}')">${esc(s.label)}</button>`).join('')}</div>
    <div class="m-subview" id="sub-${view}"></div>`;
  const s = list.find(x => x.id === currentSub[view]);
  try { s.render(sec.querySelector('#sub-' + view)); } catch (e) { console.error('[' + s.mod + ']', e); }
}

function refreshVisible() {
  if (!booted) return;
  renderView(state.view);
  if (!document.querySelector('#view-' + state.view + ' > .v8-gtabs')) groupTabs(state.view);
}

// Tarjetas que los módulos ofrecen para HOY: [{order, html}] — los enlaces
// usan data-go="cuerpo/piel" y App los resuelve con un solo listener.
function hoyCards() {
  const out = [];
  mods.forEach(m => {
    if (!m.hoyCards) return;
    try { (m.hoyCards() || []).forEach(c => out.push(Object.assign({ order: 50, mod: m.id }, c))); }
    catch (e) { console.error('[' + m.id + '] hoyCards', e); }
  });
  return out.sort((a, b) => a.order - b.order);
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-go]');
  if (t) { e.preventDefault(); go(t.dataset.go); }
});

/* ---------------- registro y arranque ---------------- */
function register(m) {
  if (!m || !m.id) throw new Error('módulo sin id');
  if (mods.find(x => x.id === m.id)) return;
  mods.push(m);
  (m.subviews || []).forEach(s => {
    (subviews[s.parent] = subviews[s.parent] || []).push(Object.assign({ order: 50, mod: m.id }, s));
  });
  if (booted) { loadModule(m); }
}

function boot() {
  buildNav();
  buildGestion();
  wrapSwitchView();
  // datos de cada módulo ANTES de init() para que Milo y HOY los vean
  mods.forEach(loadModule);
  Object.keys(subviews).forEach(ensureSection);
  mods.forEach(m => { if (m.view) ensureSection(m.view.id); });
  booted = true;
  mods.forEach(m => { try { if (m.init) m.init(); } catch (e) { console.error('[' + m.id + '] init', e); } });
  init();              // core.js
  // cualquier cambio del núcleo (marcar hábito, tarea...) refresca la vista de módulo abierta (p. ej. HOY)
  const origRenderAll = window.renderAll;
  window.renderAll = function () { const r = origRenderAll.apply(this, arguments); refreshVisible(); return r; };
  if (window.Sync) Sync.start();
  emit('boot');
}

window.App = {
  register, boot, data, save, replaceModuleData, on, emit, go, hoyCards, afterSwitch,
  autoMarkHabit, refresh: refreshVisible,
  modules: () => mods.slice(),
  util: { keyOf, todayKey, parseKey, addDaysKey, daysBetween, mondayOf, weekKey, monthKey,
          esc, uid, fmtNum, fmtCLP, fmtUSD, toast, downloadFile, copyText, toCSV },
  MOD_PREFIX
};
})();
