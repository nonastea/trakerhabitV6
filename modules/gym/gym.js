/* ============================================================
   V7 · Módulo GYM — pestañas ENTRENO · MEDIDAS dentro de CUERPO
   Datos: state.gym (ver CONTRATO_MODULOS.md). Sesión terminada = s.fin:true
   ============================================================ */
(function () {
'use strict';

const U = App.util;
const esc = U.esc;
const DAYS_L = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const DAYS_FULL = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const MEAS_FIELDS = [['brazo', 'BRAZO'], ['pecho', 'PECHO'], ['muslo', 'MUSLO'], ['cintura', 'CINTURA']];
const MEAS_EVERY = 28;

// estado efímero de UI
let entDate = null;      // fecha de ENTRENO que se está viendo (null = hoy)
let selEx = null;        // ejercicio elegido en el gráfico de progreso
let planEdit = false;

/* ---------------- datos ---------------- */
// 22-oct: el plan pasa a tener varias RUTINAS (Plan de Josue v2: Día 1/2/3). Mismo id = mismo
// ejercicio en el gráfico de progreso (p. ej. la sentadilla del Día 1 y del Día 3).
const E = (id, nombre, series, reps, peso, desc, nota) => ({ id, nombre, series, reps, peso: peso || '', desc: desc || '', nota: nota || '' });
function rutinasV2() {
  return [
    { id: 'r1', nombre: 'DÍA 1 · Empuje + cuádriceps', dia: 1, ejercicios: [
      E('expl_cajon', 'Explosivo: salto al cajón o balón medicinal', 3, '3-5', '', '60 s', 'Fresco, explosivo, sin fatiga. Zona de pasto.'),
      E('sentadilla', 'Sentadilla con barra (rack)', 3, '6-8', '~30 kg', '2-3 min', 'Baja profundo: la parte de abajo es donde más crece el cuádriceps.'),
      E('banca', 'Press banca plano (barra)', 4, '6-8', '40 kg', '2-3 min', 'Baja al pecho controlado, siente el estiramiento abajo.'),
      E('jalon', 'Jalón al pecho (polea)', 3, '8-12', 'a probar', '2 min', 'Estira completo arriba. Si no hay jalón: dominadas asistidas con banda.'),
      E('hombro_manc', 'Press hombro con mancuernas', 3, '8-12', '~10-12 kg', '2 min', 'Sentado con respaldo, no arquees la espalda baja.'),
      E('prensa', 'Prensa o hack', 2, '10-12', 'a probar', '90 s', 'Volumen extra de cuádriceps. Rango completo, baja hondo.'),
      E('extension', 'Extensión de pierna', 2, '12-15', '45 kg', '60 s', 'Aprieta arriba 1 seg.'),
      E('curl_ez', 'Curl bíceps con barra EZ', 3, '8-12', '20 kg', '90 s', 'Sin balanceo. Baja del todo: el estiramiento cuenta.'),
      E('core_plancha', 'Core: plancha o elevación de piernas colgado', 3, '30-45 s / 8-12', '', '45 s', '')
    ] },
    { id: 'r2', nombre: 'DÍA 2 · Bisagra/posterior + tracción', dia: 3, ejercicios: [
      E('kb_swing', 'Explosivo: columpio con kettlebell (KB swing)', 3, '8-10', 'ligero-medio', '60 s', 'Potencia de cadera y glúteo. Zona de pasto.'),
      E('rumano', 'Peso muerto rumano', 3, '8-10', 'ligero, técnica', '2-3 min', 'Bisagra de cadera, rodillas casi fijas. Busca el estiramiento del isquio. Clave para el cerro.'),
      E('remo_t', 'Remo en T (o remo sentado en polea)', 3, '8-12', '30 kg', '2 min', 'Estira completo adelante, lleva el codo atrás.'),
      E('inclinado', 'Press inclinado (mancuernas o máquina)', 3, '8-10', '40 kg', '2 min', 'Baja hasta sentir el pectoral abrirse.'),
      E('hip_thrust', 'Hip thrust en máquina', 3, '10-12', '40 kg', '90 s', 'Empuje de glúteo, mentón metido.'),
      E('femoral', 'Curl femoral', 3, '10-15', 'a probar', '90 s', 'Si tu gym no tiene: súmale 1 serie al rumano y haz el nórdico.'),
      E('nordico', 'Nórdico de isquios', 2, '5-8', 'peso corporal', '90 s', 'Baja lento resistiendo; que alguien te sujete los tobillos.'),
      E('rompecraneos', 'Rompecráneos (tríceps)', 3, '10-12', '15 kg', '90 s', 'Codos quietos, baja detrás de la frente.'),
      E('pantorrillas', 'Pantorrillas (Super Squat)', 4, '10-15', '70 kg', '60 s', 'Pausa 2 seg abajo con el talón caído.')
    ] },
    { id: 'r3', nombre: 'DÍA 3 · Mixto, puntos débiles + brazos', dia: 5, ejercicios: [
      E('expl_saltos', 'Explosivo: saltos amplios o sprints cortos', 4, '3-5', '', '60 s', 'Aterriza suave. Si el sábado vas al cerro, hazlo liviano.'),
      E('sentadilla', 'Sentadilla (o prensa / hack)', 3, '8-10', 'progresa', '2-3 min', '2ª dosis de cuádriceps. Cada 3-4 semanas, bloque de 4×3-5 pesado.'),
      E('dominadas', 'Dominadas asistidas o jalón agarre neutro', 3, '8-12', '', '2 min', 'Estira completo abajo.'),
      E('remo_manc', 'Remo con mancuerna a 1 brazo', 3, '10-12', '35 kg', '90 s', 'Deja bajar el hombro abajo, aprieta arriba.'),
      E('hombro_maq', 'Press hombro en máquina (o mancuernas)', 3, '8-12', 'a probar', '90 s', '2ª dosis de hombro.'),
      E('laterales', 'Elevaciones laterales', 3, '12-15', 'ligero', '60 s', 'El deltoide lateral da el ancho de hombros. Con polea si hay.'),
      E('aperturas', 'Aperturas en polea o press inclinado mancuernas', 3, '10-12', 'ligero', '90 s', 'Abre bien, sin forzar el hombro.'),
      E('aductores', 'Aductores (hip adduction)', 2, '15', '27 kg', '60 s', 'Estabilidad de cadera para el cerro.'),
      E('superserie_brazos', 'Superserie: curl inclinado + extensión tríceps polea', 3, '10-12 c/u', '', '60 s', 'Curl en banco a 45°. Aquí sí, revienta los brazos.'),
      E('core_rueda', 'Core: rueda abdominal o crunch en polea', 3, '10-12', '', '45 s', ''),
      E('propiocepcion', 'Propiocepción de tobillo', 1, '5 min', '', '', 'Reduce ~35% el riesgo de esguince.')
    ] }
  ];
}
const OLD_DEFAULT = 'Sentadilla|Press banca|Remo con barra|Press militar|Peso muerto rumano|Jalón al pecho|Plancha';
function defaults() {
  return { v: 2, plan: { dias: [1, 3, 5], rutinas: rutinasV2() }, sesiones: [], peso: [], medidas: [], semanas: {}, descargas: [] };
}
function G() {
  const g = App.data('gym');
  if (!g.plan) g.plan = defaults().plan;
  if (!Array.isArray(g.plan.dias)) g.plan.dias = [1, 3, 5];
  if (!Array.isArray(g.plan.rutinas) || !g.plan.rutinas.length) {
    // migración: el plan único viejo. Si era el de ejemplo se reemplaza; si lo habías editado, queda como rutina extra.
    const viejo = Array.isArray(g.plan.ejercicios) ? g.plan.ejercicios : [];
    g.plan.rutinas = rutinasV2();
    if (viejo.length && viejo.map(e => e.nombre).join('|') !== OLD_DEFAULT) g.plan.rutinas.push({ id: 'r_vieja', nombre: 'Rutina anterior', dia: 0, ejercicios: viejo });
    delete g.plan.ejercicios;
  }
  g.plan.rutinas.forEach(r => { if (!Array.isArray(r.ejercicios)) r.ejercicios = []; });
  ['sesiones', 'peso', 'medidas', 'descargas'].forEach(k => { if (!Array.isArray(g[k])) g[k] = []; });
  if (!g.semanas || typeof g.semanas !== 'object') g.semanas = {};
  return g;
}
function rutinaById(id) { return G().plan.rutinas.find(r => r.id === id); }
// rutina sugerida para una fecha: la de ese día de la semana, o la que sigue a la última que hiciste
function rutinaSugerida(fecha) {
  const rs = G().plan.rutinas; if (!rs.length) return null;
  const porDia = rs.find(r => r.dia === isoDow(fecha)); if (porDia) return porDia;
  const ult = sortedSess().filter(s => s.fecha < fecha && s.rutinaId).pop();
  const k = ult ? rs.findIndex(r => r.id === ult.rutinaId) : -1;
  return rs[(k + 1) % rs.length];
}
// catálogo: todos los ejercicios de todas las rutinas (sin repetir) + los usados en sesiones
function catalogo() {
  const out = [], seen = {};
  G().plan.rutinas.forEach(r => r.ejercicios.forEach(e => { if (!seen[e.id]) { seen[e.id] = 1; out.push({ id: e.id, nombre: e.nombre, ref: e }); } }));
  G().sesiones.forEach(s => (s.items || []).forEach(i => { if (!seen[i.ejId]) { seen[i.ejId] = 1; out.push({ id: i.ejId, nombre: i.nombre, ref: null }); } }));
  return out;
}
function planEjOf(ejId, rutinaId) {
  const r = rutinaById(rutinaId); const e = r && r.ejercicios.find(x => x.id === ejId);
  if (e) return e;
  for (const rr of G().plan.rutinas) { const x = rr.ejercicios.find(y => y.id === ejId); if (x) return x; }
  return null;
}
function save(noRender) { App.save('gym', noRender ? { noRender: true } : undefined); }

/* ---------------- cálculos ---------------- */
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
const rm = (kg, reps) => kg * (1 + reps / 30);                    // Epley
const validSet = s => s && num(s.kg) > 0 && num(s.reps) > 0;
const f1 = n => U.fmtNum(n, 1);
const sign = n => (n > 0 ? '+' : n < 0 ? '−' : '') + U.fmtNum(Math.abs(n), 1);
function bestSet(sets) {            // mejor serie por 1RM estimado
  let b = null;
  (sets || []).forEach(s => { if (validSet(s)) { const r = rm(num(s.kg), num(s.reps)); if (!b || r > b.rm) b = { kg: num(s.kg), reps: num(s.reps), rm: r }; } });
  return b;
}
function maxKg(sets) { let m = 0; (sets || []).forEach(s => { if (validSet(s)) m = Math.max(m, num(s.kg)); }); return m || null; }
function sortedSess() { return G().sesiones.slice().sort((a, b) => a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0); }
function sessOn(fecha) { return G().sesiones.find(s => s.fecha === fecha); }
function itemOf(s, ejId) { return (s.items || []).find(i => i.ejId === ejId); }
function prevItem(ejId, fecha) {     // última sesión anterior con series válidas de ese ejercicio
  const list = sortedSess().filter(s => s.fecha < fecha).reverse();
  for (const s of list) { const it = itemOf(s, ejId); if (it && bestSet(it.sets)) return it; }
  return null;
}
function priorMaxRM(ejId, fecha) {
  let m = 0;
  G().sesiones.forEach(s => { if (s.fecha < fecha) { const it = itemOf(s, ejId); const b = it && bestSet(it.sets); if (b) m = Math.max(m, b.rm); } });
  return m;
}
function isRecord(s, it) {
  const b = bestSet(it.sets); if (!b) return false;
  const prior = priorMaxRM(it.ejId, s.fecha);
  return prior > 0 && b.rm > prior + 1e-9;
}
function recordCount(s) { return (s.items || []).filter(it => isRecord(s, it)).length; }
const sessCounts = s => !!s.fin || (s.items || []).some(it => bestSet(it.sets));
function isoDow(k) { return (U.parseKey(k).getDay() + 6) % 7 + 1; }     // 1=lunes … 7=domingo
function sessionsInWeek(mon) {
  const end = U.addDaysKey(mon, 6);
  return G().sesiones.filter(s => s.fecha >= mon && s.fecha <= end && sessCounts(s));
}
function fmtDate(k) {
  const d = U.parseKey(k);
  return d.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'short' }).replace('.', '');
}
const shortD = k => { const [, m, d] = k.split('-'); return +d + '/' + +m; };

/* peso: promedios por semana ISO (lunes–domingo) */
function pesoSemanas() {
  const map = {};
  G().peso.forEach(p => {
    const kg = num(p.kg); if (!(kg > 0)) return;
    const mon = U.mondayOf(p.fecha);
    (map[mon] = map[mon] || []).push(kg);
  });
  const arr = Object.keys(map).sort().map(mon => ({ mon, n: map[mon].length, prom: map[mon].reduce((a, b) => a + b, 0) / map[mon].length }));
  const by = {}; arr.forEach(w => by[w.mon] = w);
  arr.forEach(w => { const p = by[U.addDaysKey(w.mon, -7)]; w.cambio = p ? w.prom - p.prom : null; });
  return arr;
}
function pesajesSemana(mon) { return G().peso.filter(p => U.mondayOf(p.fecha) === mon).length; }

/* alertas del plan */
function alertas() {
  const out = [], info = [];
  const thisMon = U.mondayOf(U.todayKey());
  const ok = pesoSemanas().filter(w => w.n >= 2);
  const recent = ok.length && ok[ok.length - 1].mon >= U.addDaysKey(thisMon, -7);
  const consec = (a, b) => U.daysBetween(a.mon, b.mon) === 7;
  const last4 = ok.slice(-4);
  if (last4.length === 4 && recent && last4.every((w, i) => i === 0 || consec(last4[i - 1], w))) {
    const ch = [1, 2, 3].map(i => last4[i].prom - last4[i - 1].prom);
    if (ch.every(c => c < 0.2)) out.push({ cls: '', key: 'poco', text: 'Llevas 3 semanas subiendo menos de 0,2 kg/sem → come más (≈ +200 kcal/día)' });
  } else {
    info.push('Necesito 4 semanas seguidas con ≥2 pesajes para evaluar tu ritmo de subida (tienes ' + Math.min(ok.length, 4) + ' de 4).');
  }
  const l2 = ok.slice(-2);
  if (l2.length === 2 && recent && consec(l2[0], l2[1]) && (l2[1].prom - l2[0].prom) > 0.5) {
    out.push({ cls: 'bad', key: 'mucho', text: 'Subiste más de 0,5 kg esta semana → come un poco menos' });
  }
  // descarga
  const d = descargaInfo();
  if (d.sinDatos) info.push('Aún no hay sesiones registradas: no puedo calcular cuándo toca la semana de descarga.');
  else if (!d.activa) {
    if (d.semanas >= 8) out.push({ cls: 'bad', key: 'desc', text: 'Llevas ' + d.semanas + ' semanas sin descarga → descarga YA esta semana (baja el peso ~40 % o las series a la mitad)' });
    else if (d.semanas >= 6) out.push({ cls: '', key: 'desc', text: 'Toca semana de descarga (cada 6–8 semanas) · llevas ' + d.semanas + ' semanas' });
  }
  return { alerts: out, info };
}
function descargaInfo() {
  const g = G(), thisMon = U.mondayOf(U.todayKey());
  const activa = g.descargas.includes(thisMon);
  const last = g.descargas.slice().sort().pop();
  let base = last;
  if (!base) { const first = sortedSess().filter(sessCounts)[0]; if (first) base = first.fecha; }
  if (!base) return { sinDatos: true, activa };
  const semanas = Math.max(0, Math.round(U.daysBetween(U.mondayOf(base), thisMon) / 7));
  return { semanas, activa, desde: last ? 'tu última descarga' : 'tu primera sesión' };
}
function medidaInfo() {
  const l = G().medidas.slice().sort((a, b) => a.fecha < b.fecha ? -1 : 1).pop();
  if (!l) return { ultima: null, faltan: 0, tocan: true };
  const faltan = MEAS_EVERY - U.daysBetween(l.fecha, U.todayKey());
  return { ultima: l, faltan, tocan: faltan <= 0 };
}

/* ---------------- gráfico SVG genérico ---------------- */
// series: [{pts:[{x,y}], color, dash, line:true, dots:true, r}] · xLabels:[{x,t}]
function chart(series, xLabels, opts) {
  opts = opts || {};
  const W = 340, H = 190, L = 38, R = 10, T = 10, B = 24;
  const all = []; series.forEach(s => s.pts.forEach(p => all.push(p)));
  if (!all.length) return '<div class="m-sub">Sin datos todavía.</div>';
  let x0 = Math.min.apply(null, all.map(p => p.x)), x1 = Math.max.apply(null, all.map(p => p.x));
  let y0 = Math.min.apply(null, all.map(p => p.y)), y1 = Math.max.apply(null, all.map(p => p.y));
  if (x1 === x0) { x0 -= 1; x1 += 1; }
  if (y1 - y0 < 0.5) { y0 -= 1; y1 += 1; }
  const pad = (y1 - y0) * 0.1; y0 -= pad; y1 += pad;
  const X = x => L + (x - x0) / (x1 - x0) * (W - L - R);
  const Y = y => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  let svg = '<svg class="m-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.label || 'gráfico') + '">';
  for (let i = 0; i <= 3; i++) {
    const v = y0 + (y1 - y0) * i / 3, y = Y(v);
    svg += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" style="stroke:var(--cyan-line-soft)" stroke-width="1"/>' +
      '<text x="' + (L - 5) + '" y="' + (y + 3) + '" text-anchor="end" font-size="10" style="fill:var(--text-dim)">' + U.fmtNum(v, 1) + '</text>';
  }
  (xLabels || []).forEach(l => {
    svg += '<text x="' + X(l.x) + '" y="' + (H - 7) + '" text-anchor="' + (l.a || 'middle') + '" font-size="10" style="fill:var(--text-dim)">' + esc(l.t) + '</text>';
  });
  series.forEach(s => {
    const pts = s.pts.slice().sort((a, b) => a.x - b.x);
    if (s.line && pts.length > 1) {
      svg += '<polyline fill="none" stroke-width="2.2" stroke-linejoin="round" ' + (s.dash ? 'stroke-dasharray="5 4" ' : '') +
        'style="stroke:' + s.color + '" points="' + pts.map(p => X(p.x).toFixed(1) + ',' + Y(p.y).toFixed(1)).join(' ') + '"/>';
    }
    if (s.dots) pts.forEach(p => { svg += '<circle cx="' + X(p.x).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="' + (s.r || 3) + '" style="fill:' + s.color + '"/>'; });
  });
  return svg + '</svg>';
}
const legend = items => '<div class="m-legend">' + items.map(i =>
  '<span><svg width="22" height="8" style="vertical-align:middle"><line x1="0" x2="22" y1="4" y2="4" stroke-width="2.4" ' + (i.dash ? 'stroke-dasharray="5 4" ' : '') + 'style="stroke:' + i.color + '"/></svg> ' + esc(i.t) + '</span>').join('') + '</div>';

/* ============================================================
   ENTRENO
   ============================================================ */
let rutSel = null;        // rutina elegida antes de empezar (null = sugerida)
let swapIdx = null;      // ejercicio de la sesión que se está cambiando (número) o 'add'
let swapLibre = false;
const OTRO = '__otro';      // V8.1 · sesión libre: solo un texto ("cerro", "calistenia en el parque"…)
const RE_CERRO = /\bcerros?\b/i;   // abrir el cuadro de cambio directo en "escribir nombre"
let planRut = 0;         // rutina abierta en el editor del plan

function itemFrom(e) {
  const n = Math.max(1, parseInt(e.series, 10) || 1);
  return { ejId: e.id, nombre: e.nombre, sets: Array.from({ length: n }, () => ({ kg: null, reps: null })) };
}
function startSession(fecha, rutinaId) {
  const g = G(), r = rutinaById(rutinaId) || rutinaSugerida(fecha);
  const s = { id: U.uid('s'), fecha, rutinaId: r ? r.id : null, items: [], ts: Date.now() };
  if (r) r.ejercicios.forEach(e => s.items.push(itemFrom(e)));
  g.sesiones.push(s);
  save();
}
const itemHasData = it => (it.sets || []).some(st => st.kg != null || st.reps != null);
function e1Html(s, it) {
  const b = bestSet(it.sets);
  if (!b) return '<span class="m-dim">Fuerza estimada: —</span>';
  return 'Fuerza estimada (1RM): <b class="m-mono">' + f1(b.rm) + ' kg</b>' + (isRecord(s, it) ? ' <span class="gym-rec">RÉCORD</span>' : '');
}
function prevText(ejId, fecha) {
  const p = prevItem(ejId, fecha);
  if (!p) return 'primera vez';
  const b = bestSet(p.sets);
  return 'la vez pasada: ' + U.fmtNum(b.kg) + ' × ' + b.reps;
}
function swapBox(idx) {
  const cat = catalogo();
  return '<div class="gym-swap"><div class="m-sub">' + (idx === 'add' ? 'Agregar a la sesión de este día' : 'Cambiar por… (solo en esta sesión)') + '</div>' +
    '<select class="m-select" id="gym-swap-sel" aria-label="Ejercicio">' +
    cat.map(c => '<option value="' + esc(c.id) + '">' + esc(c.nombre) + '</option>').join('') +
    '<option value="__otro"' + (swapLibre ? ' selected' : '') + '>✎ Otro (escribir nombre)…</option></select>' +
    '<input class="m-input" id="gym-swap-txt" placeholder="Ej: dominadas en barra del parque" style="' + (swapLibre ? '' : 'display:none') + '" autocomplete="off">' +
    '<div class="gym-actions"><button class="m-btn small primary" data-a="swapok" data-i="' + idx + '">OK</button>' +
    '<button class="m-btn small ghost" data-a="swapcancel">CANCELAR</button></div></div>';
}
function renderExercise(s, it, idx) {
  const planEj = planEjOf(it.ejId, s.rutinaId);
  const tools = '<div class="gym-ex-tools">' +
    '<button class="m-btn small ghost" data-a="swap" data-i="' + idx + '">⇄ CAMBIAR</button>' +
    '<button class="m-btn small ghost" data-a="skip" data-i="' + idx + '">' + (it.skip ? '↺ SÍ LO HICE' : '⊘ NO LO HICE') + '</button>' +
    '<button class="m-btn small ghost" data-a="iup" data-i="' + idx + '" aria-label="Subir">↑</button>' +
    '<button class="m-btn small danger" data-a="idel" data-i="' + idx + '" aria-label="Quitar de la sesión">✕</button></div>';
  const meta = planEj ? esc(planEj.series + '×' + planEj.reps) + (planEj.peso ? ' · ' + esc(planEj.peso) : '') + (planEj.desc ? ' · desc ' + esc(planEj.desc) : '') : '';
  let h = '<div class="m-card' + (it.skip ? ' gym-skip' : '') + '"><div class="gym-ex-head"><span class="gym-ex-name">' + esc(it.nombre) + '</span></div>' +
    (meta ? '<div class="gym-prev">' + meta + '</div>' : '');
  if (it.skip) return h + '<div class="m-sub">No lo hiciste esta vez.</div>' + tools + '</div>';
  const p = prevItem(it.ejId, s.fecha);
  const ps = p ? p.sets.filter(validSet) : [];
  const sets = it.sets.map((st, j) => {
    const ref = ps[j] || ps[ps.length - 1];
    const phK = ref ? U.fmtNum(num(ref.kg)) : 'kg', phR = ref ? ref.reps : 'reps';
    return '<div class="gym-set"><span class="gym-n">' + (j + 1) + '</span>' +
      '<input class="m-input num" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="kg serie ' + (j + 1) + '" placeholder="' + esc(phK) + '" value="' + (st.kg != null ? esc(String(st.kg).replace('.', ',')) : '') + '" data-i="' + idx + '" data-j="' + j + '" data-f="kg">' +
      '<span class="gym-x">×</span>' +
      '<input class="m-input num" inputmode="numeric" enterkeyhint="next" autocomplete="off" aria-label="reps serie ' + (j + 1) + '" placeholder="' + esc(phR) + '" value="' + (st.reps != null ? esc(String(st.reps)) : '') + '" data-i="' + idx + '" data-j="' + j + '" data-f="reps">' +
      '<button class="gym-del" data-a="delset" data-i="' + idx + '" data-j="' + j + '" aria-label="Quitar serie ' + (j + 1) + '">✕</button></div>';
  }).join('');
  return h + (planEj && planEj.nota ? '<div class="gym-nota">' + esc(planEj.nota) + '</div>' : '') +
    '<div class="gym-prev">' + esc(prevText(it.ejId, s.fecha)) + '</div>' +
    '<div class="gym-sets">' + sets + '</div>' +
    '<div class="gym-e1" data-e1="' + idx + '">' + e1Html(s, it) + '</div>' +
    '<div class="gym-actions"><button class="m-btn small ghost" data-a="addset" data-i="' + idx + '">+ SERIE</button></div>' +
    (swapIdx === idx ? swapBox(idx) : tools) + '</div>';
}
function progressCard() {
  const g = G();
  const opts = catalogo().map(c => ({ id: c.id, n: c.nombre })), seen = {};
  opts.forEach(o => seen[o.id] = 1);
  if (!opts.length) return '';
  if (!selEx || !seen[selEx]) selEx = opts[0].id;
  const pts1 = [], pts2 = [];
  const sess = sortedSess().filter(s => itemOf(s, selEx));
  const base = sess.length ? sess[0].fecha : U.todayKey();
  const xs = [];
  sess.forEach(s => {
    const it = itemOf(s, selEx), b = bestSet(it.sets);
    if (!b) return;
    const x = U.daysBetween(base, s.fecha);
    pts1.push({ x, y: b.rm }); pts2.push({ x, y: maxKg(it.sets) }); xs.push({ x, f: s.fecha });
  });
  let body;
  if (!pts1.length) body = '<div class="m-sub">Aún no hay series registradas de este ejercicio.</div>';
  else {
    const labels = [{ x: xs[0].x, t: shortD(xs[0].f), a: xs.length > 1 ? 'start' : 'middle' }];
    if (xs.length > 1) labels.push({ x: xs[xs.length - 1].x, t: shortD(xs[xs.length - 1].f), a: 'end' });
    body = '<div class="gym-chart-wrap">' + chart([
      { pts: pts2, color: 'var(--warning)', dash: true, line: true, dots: true, r: 2.5 },
      { pts: pts1, color: 'var(--cyan)', line: true, dots: true, r: 3 }
    ], labels, { label: 'Progreso de ' + selEx }) + '</div>' +
      legend([{ t: '1RM estimado (kg)', color: 'var(--cyan)' }, { t: 'Kg máximo usado', color: 'var(--warning)', dash: true }]);
  }
  return '<div class="m-card"><div class="m-label hi">PROGRESO POR EJERCICIO</div>' +
    '<select class="m-select" data-a="selex" aria-label="Ejercicio">' + opts.map(o => '<option value="' + esc(o.id) + '"' + (o.id === selEx ? ' selected' : '') + '>' + esc(o.n) + '</option>').join('') + '</select>' +
    body + '</div>';
}
// V8.1 · acceso rápido: un botón grande por rutina, ordenado por su día (LUN · MIÉ · VIE)
const DAYS_SHORT = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
function rutChips(selId, action) {
  const rs = G().plan.rutinas.slice().sort((a, b) => (a.dia || 9) - (b.dia || 9));
  return '<div class="gym-quick">' + rs.map(r =>
    '<button class="gym-quick-btn' + (r.id === selId ? ' on' : '') + '" data-a="' + action + '" data-r="' + esc(r.id) + '" aria-pressed="' + (r.id === selId) + '">' +
    '<span class="gym-quick-day">' + (r.dia ? DAYS_SHORT[r.dia - 1] : 'LIBRE') + '</span><span class="gym-quick-name">' + esc(r.nombre) + '</span></button>').join('') +
    (action === 'rsel' ? '<button class="gym-quick-btn' + (selId === OTRO ? ' on' : '') + '" data-a="rsel" data-r="' + OTRO + '" aria-pressed="' + (selId === OTRO) + '"><span class="gym-quick-day">OTRO</span><span class="gym-quick-name">Escribe lo que hiciste (cerro, calistenia…)</span></button>' : '') +
    '</div>';
}
function planEditor() {
  const g = G(), rs = g.plan.rutinas;
  if (planRut >= rs.length) planRut = 0;
  const r = rs[planRut];
  let h = '<div class="m-card accent"><div class="m-label hi">EDITAR PLAN GENERAL</div>' +
    '<div class="m-sub">Días de entreno</div><div class="m-chips">' +
    DAYS_L.map((l, i) => '<button class="m-chip' + (g.plan.dias.includes(i + 1) ? ' on' : '') + '" data-a="pday" data-d="' + (i + 1) + '" aria-pressed="' + g.plan.dias.includes(i + 1) + '" aria-label="' + DAYS_FULL[i] + '">' + l + '</button>').join('') + '</div>' +
    '<div class="m-sub">Rutina a editar</div><div class="m-chips">' + rs.map((x, k) =>
      '<button class="m-chip' + (k === planRut ? ' on' : '') + '" data-a="prut" data-i="' + k + '">' + esc(x.nombre) + '</button>').join('') +
    '<button class="m-chip" data-a="radd">+ RUTINA</button></div>';
  if (r) {
    h += '<input class="m-input" data-r="nombre" value="' + esc(r.nombre) + '" aria-label="Nombre de la rutina">' +
      '<div class="m-row"><span class="m-sub">Día sugerido</span><select class="m-select" data-r="dia" aria-label="Día sugerido">' +
      '<option value="0"' + (!r.dia ? ' selected' : '') + '>ninguno</option>' +
      DAYS_FULL.map((d, i) => '<option value="' + (i + 1) + '"' + (r.dia === i + 1 ? ' selected' : '') + '>' + d + '</option>').join('') + '</select></div>' +
      '<div class="m-sub">Ejercicios · nombre · series · reps · peso inicio · nota</div>' +
      '<div class="m-stack" style="gap:12px">' + r.ejercicios.map((e, i) =>
        '<div class="m-stack gym-plan-item" style="gap:6px"><div class="gym-plan-row">' +
        '<input class="m-input" data-p="nombre" data-i="' + i + '" value="' + esc(e.nombre) + '" aria-label="Nombre">' +
        '<input class="m-input num" inputmode="numeric" data-p="series" data-i="' + i + '" value="' + esc(e.series) + '" aria-label="Series">' +
        '<input class="m-input num" data-p="reps" data-i="' + i + '" value="' + esc(e.reps) + '" aria-label="Repeticiones"></div>' +
        '<div class="gym-plan-row2"><input class="m-input" data-p="peso" data-i="' + i + '" value="' + esc(e.peso || '') + '" placeholder="peso inicio" aria-label="Peso de inicio">' +
        '<input class="m-input" data-p="nota" data-i="' + i + '" value="' + esc(e.nota || '') + '" placeholder="nota" aria-label="Nota"></div>' +
        '<div class="gym-plan-tools"><button class="m-btn small ghost" data-a="pup" data-i="' + i + '" aria-label="Subir">↑</button>' +
        '<button class="m-btn small ghost" data-a="pdown" data-i="' + i + '" aria-label="Bajar">↓</button>' +
        '<button class="m-btn small danger" data-a="pdel" data-i="' + i + '" aria-label="Quitar ejercicio">✕ QUITAR</button></div></div>').join('') + '</div>' +
      '<button class="m-btn" data-a="padd">+ AGREGAR EJERCICIO</button>' +
      (rs.length > 1 ? '<button class="gym-link" data-a="rdel">Borrar esta rutina</button>' : '');
  }
  return h + '<button class="m-btn primary block" data-a="pdone">LISTO</button></div>';
}

function renderEntreno(el) {
  const today = U.todayKey();
  const fecha = entDate || today;
  const s = sessOn(fecha);
  let h = '<div class="m-stack">';
  if (planEdit) {
    h += planEditor() + '</div>';
    el.innerHTML = h; wireEntreno(el); return;
  }
  h += '<div class="m-card"><div class="gym-datenav">' +
    '<button class="m-btn" data-a="dprev" aria-label="Día anterior">◀</button>' +
    '<div class="gym-date">' + esc(fmtDate(fecha)) + (fecha === today ? ' · hoy' : '') + '</div>' +
    '<button class="m-btn" data-a="dnext" aria-label="Día siguiente"' + (fecha >= today ? ' disabled style="opacity:.35"' : '') + '>▶</button></div>';
  if (!s) {
    const sug = rutinaSugerida(fecha), sel = rutinaById(rutSel) || sug;
    const otro = rutSel === OTRO;
    h += '<div class="m-sub">' + (G().plan.dias.includes(isoDow(fecha)) ? 'Hoy es día de plan.' : 'Sin sesión este día.') + ' Elige qué rutina vas a hacer:</div>' +
      rutChips(otro ? OTRO : sel && sel.id, 'rsel');
    if (otro) h += '<textarea class="m-input gym-otro-txt" id="gym-otro-txt" rows="3" placeholder="Ej: cerro · calistenia en el parque · fútbol" aria-label="Qué hiciste"></textarea>' +
      '<button class="m-btn primary block" data-a="otrosave">GUARDAR</button></div>';
    else h += (sel ? '<div class="m-sub">' + sel.ejercicios.length + ' ejercicios' + (sug && sel.id === sug.id ? ' · sugerida' : '') + '</div>' : '') +
      '<button class="m-btn primary block" data-a="start">EMPEZAR SESIÓN</button></div>';
  } else if (s.tipo === 'otro') {
    h += '<div class="m-sub">Otro · guardado ✓' + (s.cerro ? ' · cerro ✓' : '') + '</div>' +
      '<textarea class="m-input gym-otro-txt" id="gym-otro-txt" rows="3" data-otro="1" aria-label="Qué hiciste">' + esc(s.texto || '') + '</textarea></div>';
    if (RE_CERRO.test(s.texto || '') && s.cerro == null) h += cerroAsk();
    h += '<button class="gym-link" data-a="delsess">Borrar este registro</button>';
  } else {
    const n = recordCount(s), r = rutinaById(s.rutinaId);
    h += '<div class="m-sub">' + (r ? esc(r.nombre) + ' · ' : '') + (s.fin ? 'Sesión terminada ✓' : 'Sesión en curso') + (n ? ' · ' + n + (n === 1 ? ' récord' : ' récords') : '') + '</div>' +
      '<details class="gym-chg"><summary>Cambiar la rutina de este día</summary>' + rutChips(s.rutinaId, 'rchg') + '</details></div>';
    h += '<div class="m-sub gym-solo">Lo que cambies, quites o agregues aquí vale <b>solo para este día</b>. Tu rutina fija no se toca.</div>';
    h += s.items.map((it, i) => renderExercise(s, it, i)).join('');
    h += '<div class="m-card">' + (swapIdx === 'add' ? swapBox('add') : '<button class="m-btn block" data-a="iadd">+ AGREGAR EJERCICIO A ESTE DÍA</button><button class="m-btn block ghost" data-a="ilibre">✎ ESCRIBIR UN EJERCICIO LIBRE</button>') + '</div>';
    h += '<button class="m-btn primary block" data-a="finish">' + (s.fin ? 'ACTUALIZAR SESIÓN' : 'TERMINAR SESIÓN') + '</button>' +
      '<button class="gym-link" data-a="delsess">Borrar esta sesión</button>';
  }
  h += progressCard();
  h += alertasCard();
  h += '<button class="gym-link" data-a="pedit">Editar plan general (rutinas)</button></div>';
  el.innerHTML = h;
  wireEntreno(el);
}

function wireEntreno(el) {
  const curRut = () => G().plan.rutinas[planRut];
  el.oninput = e => {
    const t = e.target;
    if (t.dataset.f) {           // kg / reps de una serie
      const s = sessOn(entDate || U.todayKey()); if (!s) return;
      const st = s.items[+t.dataset.i].sets[+t.dataset.j];
      st[t.dataset.f] = t.dataset.f === 'kg' ? num(t.value) : (num(t.value) != null ? Math.round(num(t.value)) : null);
      save(true);
      const box = el.querySelector('[data-e1="' + t.dataset.i + '"]');
      if (box) box.innerHTML = e1Html(s, s.items[+t.dataset.i]);
    } else if (t.dataset.p) {    // edición de un ejercicio del plan
      const r = curRut(); const ej = r && r.ejercicios[+t.dataset.i]; if (!ej) return;
      if (t.dataset.p === 'series') ej.series = Math.max(1, parseInt(t.value, 10) || 1);
      else ej[t.dataset.p] = t.value;
      save(true);
    } else if (t.dataset.r === 'nombre') { const r = curRut(); if (r) { r.nombre = t.value; save(true); } }
    else if (t.dataset.otro) { const s = sessOn(entDate || U.todayKey()); if (s) { s.texto = t.value; save(true); } }
  };
  el.onchange = e => {
    const t = e.target;
    if (t.dataset.a === 'selex') { selEx = t.value; App.refresh(); }
    else if (t.id === 'gym-swap-sel') { const tx = el.querySelector('#gym-swap-txt'); if (tx) { tx.style.display = t.value === '__otro' ? '' : 'none'; if (t.value === '__otro') tx.focus(); } }
    else if (t.dataset.r === 'dia') { const r = curRut(); if (r) { r.dia = +t.value || 0; save(); } }
    else if (t.dataset.r === 'nombre' && !t.value.trim()) { const r = curRut(); t.value = r.nombre = 'Rutina'; save(true); }
    else if (t.dataset.otro) {     // al terminar de editar: si ahora dice "cerro", preguntar; si ya no, deshacer
      const s = sessOn(entDate || U.todayKey()); if (!s) return;
      if (!RE_CERRO.test(s.texto || '')) { if (s.cerro) { delete s.cerro; syncCerroSemana(s.fecha); } else delete s.cerro; }
      save();
    }
    else if (t.dataset.p === 'nombre' && !t.value.trim()) { const r = curRut(); t.value = r.ejercicios[+t.dataset.i].nombre = 'Ejercicio'; save(true); }
  };
  el.onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'SUMMARY') return;
    const a = b.dataset.a, g = G(), today = U.todayKey(), fecha = entDate || today;
    const s = sessOn(fecha), i = +b.dataset.i, j = +b.dataset.j;
    if (a === 'dprev') { entDate = U.addDaysKey(fecha, -1); rutSel = null; swapIdx = null; App.refresh(); }
    else if (a === 'dnext') { if (fecha < today) { const n = U.addDaysKey(fecha, 1); entDate = n >= today ? null : n; rutSel = null; swapIdx = null; App.refresh(); } }
    else if (a === 'rsel') { rutSel = b.dataset.r; App.refresh(); }
    else if (a === 'start') { startSession(fecha, rutSel); rutSel = null; }
    else if (a === 'otrosave') {
      const tx = (el.querySelector('#gym-otro-txt').value || '').trim();
      if (!tx) { U.toast('Escribe qué hiciste'); return; }
      g.sesiones.push({ id: U.uid('s'), fecha, tipo: 'otro', texto: tx, rutinaId: null, items: [], fin: true, ts: Date.now() });
      rutSel = null; save();
      App.autoMarkHabit(/ejercicio|gym|entren/i, fecha);
      U.toast('Guardado 💪');
    }
    else if ((a === 'cerrosi' || a === 'cerrono') && s) {
      s.cerro = a === 'cerrosi'; syncCerroSemana(s.fecha); save();
      if (s.cerro) U.toast('Cerro de la semana ✓');
    }
    else if (a === 'rchg' && s) {
      if (b.dataset.r === s.rutinaId) return;
      const r = rutinaById(b.dataset.r); if (!r) return;
      const conDatos = s.items.filter(itemHasData);
      if (conDatos.length && !confirm('Cambiar a ' + r.nombre + '. Se conservan los ' + conDatos.length + ' ejercicios que ya anotaste; el resto se reemplaza. ¿Sigo?')) return;
      const ya = {}; conDatos.forEach(it => ya[it.ejId] = 1);
      s.rutinaId = r.id;
      s.items = conDatos.concat(r.ejercicios.filter(x => !ya[x.id]).map(itemFrom));
      swapIdx = null; save();
    }
    else if (a === 'addset' && s) { s.items[i].sets.push({ kg: null, reps: null }); save(); }
    else if (a === 'delset' && s) { if (s.items[i].sets.length > 1) s.items[i].sets.splice(j, 1); else s.items[i].sets[0] = { kg: null, reps: null }; save(); }
    else if (a === 'skip' && s) { s.items[i].skip = !s.items[i].skip; save(); }
    else if (a === 'idel' && s) {
      if (itemHasData(s.items[i]) && !confirm('Este ejercicio tiene series anotadas. ¿Quitarlo de la sesión?')) return;
      s.items.splice(i, 1); swapIdx = null; save();
    }
    else if (a === 'iup' && s && i > 0) { const l = s.items; [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(); }
    else if (a === 'swap') { swapIdx = i; swapLibre = false; App.refresh(); }
    else if (a === 'iadd') { swapIdx = 'add'; swapLibre = false; App.refresh(); }
    else if (a === 'ilibre') { swapIdx = 'add'; swapLibre = true; App.refresh(); }
    else if (a === 'swapcancel') { swapIdx = null; App.refresh(); }
    else if (a === 'swapok' && s) {
      const sel = el.querySelector('#gym-swap-sel'), tx = el.querySelector('#gym-swap-txt');
      let ej;
      if (sel.value === '__otro') {
        const nom = (tx.value || '').trim(); if (!nom) { U.toast('Escribe el nombre'); return; }
        const ex = catalogo().find(c => c.nombre.toLowerCase() === nom.toLowerCase());
        ej = ex ? (ex.ref || { id: ex.id, nombre: ex.nombre, series: 3 }) : { id: nextExId(), nombre: nom, series: 3 };
      } else { const c = catalogo().find(x => x.id === sel.value); ej = c.ref || { id: c.id, nombre: c.nombre, series: 3 }; }
      const nuevo = itemFrom(ej);
      if (b.dataset.i === 'add') s.items.push(nuevo);
      else { const old = s.items[+b.dataset.i]; if (itemHasData(old)) nuevo.sets = old.sets; s.items[+b.dataset.i] = nuevo; }
      swapIdx = null; save();
    }
    else if (a === 'finish' && s) {
      s.fin = true; s.ts = Date.now(); save();
      App.autoMarkHabit(/ejercicio|gym|entren/i, fecha);
      const n = recordCount(s);
      U.toast('Sesión guardada 💪' + (n ? ' · ' + n + (n === 1 ? ' récord' : ' récords') : ''));
    }
    else if (a === 'delsess' && s) { if (confirm('¿Borrar la sesión de este día?')) { g.sesiones = g.sesiones.filter(x => x !== s); if (s.cerro) syncCerroSemana(s.fecha); save(); } }
    else if (a === 'descarga') { const mon = U.mondayOf(today); if (!g.descargas.includes(mon)) { g.descargas.push(mon); g.descargas.sort(); } save(); U.toast('Descarga registrada para esta semana'); }
    else if (a === 'pedit') { planEdit = true; App.refresh(); }
    else if (a === 'pdone') { planEdit = false; App.refresh(); }
    else if (a === 'prut') { planRut = i; App.refresh(); }
    else if (a === 'radd') { g.plan.rutinas.push({ id: 'r' + Math.random().toString(36).slice(2, 8), nombre: 'Rutina nueva', dia: 0, ejercicios: [] }); planRut = g.plan.rutinas.length - 1; save(); }
    else if (a === 'rdel') { const r = curRut(); if (r && confirm('¿Borrar la rutina «' + r.nombre + '»? (tu historial se conserva)')) { g.plan.rutinas.splice(planRut, 1); planRut = 0; save(); } }
    else if (a === 'pday') { const d = +b.dataset.d, ds = g.plan.dias; const k = ds.indexOf(d); if (k >= 0) ds.splice(k, 1); else ds.push(d); ds.sort(); save(); }
    else if (a === 'padd') { const r = curRut(); if (r) { r.ejercicios.push({ id: nextExId(), nombre: 'Nuevo ejercicio', series: 3, reps: '8-10', peso: '', desc: '', nota: '' }); save(); } }
    else if (a === 'pdel') { const r = curRut(); if (r && confirm('¿Quitar este ejercicio de la rutina? (tu historial se conserva)')) { r.ejercicios.splice(i, 1); save(); } }
    else if (a === 'pup' && i > 0) { const l = curRut().ejercicios; [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(); }
    else if (a === 'pdown') { const l = curRut().ejercicios; if (i < l.length - 1) { [l[i + 1], l[i]] = [l[i], l[i + 1]]; save(); } }
  };
}
// V8.1 · si el texto dice "cerro", se confirma antes de contarlo (puede ser coincidencia de palabra)
function cerroAsk() {
  return '<div class="m-card accent"><div class="m-label hi">¿FUISTE AL CERRO?</div>' +
    '<div class="m-sub">Leí "cerro" en lo que escribiste. Si fuiste, cuenta como el cerro de esta semana.</div>' +
    '<div class="gym-actions"><button class="m-btn primary" data-a="cerrosi">SÍ, FUI</button>' +
    '<button class="m-btn ghost" data-a="cerrono">NO, FUE COINCIDENCIA</button></div></div>';
}
// marca de cerro de la semana (la lee Milo como antes la leía la pestaña SEMANA)
function syncCerroSemana(fecha) {
  const g = G(), wk = U.weekKey(fecha), mon = U.mondayOf(fecha);
  const alguno = sessionsInWeek(mon).some(x => x.cerro === true);
  const o = g.semanas[wk] = g.semanas[wk] || {};
  if (alguno) o.cerro = true;
  else if (o.cerroAuto) o.cerro = false;          // solo deshace lo que marcó la app, no lo que marcaste a mano antes
  o.cerroAuto = alguno || undefined;
  if (!o.cerroAuto) delete o.cerroAuto;
}
function alertasCard() {
  const al = alertas(), d = descargaInfo();
  if (!al.alerts.length && !d.activa && !(d.semanas >= 6)) return '';
  let h = '<div class="m-card"><div class="m-label hi">ALERTAS DEL PLAN</div>';
  al.alerts.forEach(a => { h += '<div class="m-alert' + (a.cls ? ' ' + a.cls : '') + '">' + esc(a.text) + '</div>'; });
  if (d.activa) h += '<div class="m-alert ok">Semana de descarga activa: baja el peso o las series a la mitad.</div>';
  else if (d.semanas >= 6) h += '<button class="m-btn block" data-a="descarga">EMPIEZO DESCARGA ESTA SEMANA</button>';
  return h + '</div>';
}
function nextExId() {
  const used = {}; catalogo().forEach(c => used[c.id] = 1);
  let id; do { id = 'x' + Math.random().toString(36).slice(2, 8); } while (used[id]);
  return id;
}

/* ============================================================
   MEDIDAS
   ============================================================ */
function renderMedidas(el) {
  const g = G(), today = U.todayKey(), thisMon = U.mondayOf(today);
  const hoyPeso = g.peso.find(p => p.fecha === today);
  const nSem = pesajesSemana(thisMon);
  const weeks = pesoSemanas();
  const last8 = weeks.slice(-8);
  const prevCh = {}; weeks.forEach(w => prevCh[w.mon] = w);
  let h = '<div class="m-stack">';

  // peso en ayunas
  h += '<div class="m-card"><div class="m-label hi">PESO EN AYUNAS</div>' +
    '<div class="m-row"><input class="m-input num" id="gym-peso" inputmode="decimal" autocomplete="off" aria-label="Peso en kg" placeholder="' + (hoyPeso ? f1(num(hoyPeso.kg)) : (g.peso.length ? f1(num(g.peso.slice().sort((a, b) => a.fecha < b.fecha ? -1 : 1).pop().kg)) : 'kg')) + '" value="">' +
    '<button class="m-btn primary" data-a="savepeso" style="white-space:nowrap">GUARDAR</button></div>' +
    '<div class="m-sub">' + (hoyPeso ? 'Hoy ya pesaste ' + f1(num(hoyPeso.kg)) + ' kg · guardar de nuevo lo reemplaza.' : 'Pésate al despertar, tras ir al baño y antes de comer.') + '</div>' +
    '<div class="m-alert' + (nSem >= 2 ? ' ok' : '') + '">Esta semana llevas <b>' + nSem + '</b> ' + (nSem === 1 ? 'pesaje' : 'pesajes') + ' · meta: 2–3 por semana' + (nSem >= 3 ? ' ✓' : '') + '</div></div>';

  // promedio semanal
  h += '<div class="m-card"><div class="m-label hi">PROMEDIO SEMANAL</div>';
  if (!last8.length) h += '<div class="m-sub">Registra tu primer peso para ver promedios por semana.</div>';
  else {
    h += '<div class="gym-scroll"><table class="gym-wk"><thead><tr><th>SEMANA</th><th>PROM</th><th>N</th><th>CAMBIO</th></tr></thead><tbody>' +
      last8.slice().reverse().map(w => {
        const c = w.cambio;
        const cls = c == null ? 'm-dim' : c < 0 ? 'm-bad' : c < 0.2 ? 'm-warn' : c <= 0.5 ? 'm-good' : 'm-warn';
        return '<tr><td>' + shortD(w.mon) + '</td><td>' + f1(w.prom) + ' kg</td><td' + (w.n < 2 ? ' class="m-warn"' : '') + '>' + w.n + '</td><td class="' + cls + '">' + (c == null ? '—' : sign(c) + ' kg') + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="m-sub">Cambio vs la semana anterior. Ideal para subir: +0,2 a +0,5 kg/sem (verde). N&lt;2 = poco fiable.</div>';
    // gráfico
    const first = last8[0].mon;
    const dayPts = g.peso.filter(p => p.fecha >= first && num(p.kg) > 0).map(p => ({ x: U.daysBetween(first, p.fecha), y: num(p.kg) }));
    const avgPts = last8.map(w => ({ x: U.daysBetween(first, w.mon) + 3, y: w.prom }));
    const tot = U.daysBetween(first, U.addDaysKey(last8[last8.length - 1].mon, 6));
    h += '<div class="gym-chart-wrap">' + chart([
      { pts: dayPts, color: 'var(--text-dim)', dots: true, r: 2.5 },
      { pts: avgPts, color: 'var(--cyan)', line: true, dots: true, r: 3 }
    ], [{ x: 0, t: shortD(first), a: 'start' }, { x: tot, t: shortD(U.addDaysKey(first, tot)), a: 'end' }], { label: 'Peso diario y promedio semanal' }) + '</div>' +
      legend([{ t: 'Promedio semanal', color: 'var(--cyan)' }, { t: 'Pesajes diarios (puntos)', color: 'var(--text-dim)' }]);
  }
  h += '</div>';

  // últimos registros
  const recent = g.peso.slice().sort((a, b) => a.fecha < b.fecha ? 1 : -1).slice(0, 10);
  if (recent.length) h += '<div class="m-card"><div class="m-label">ÚLTIMOS REGISTROS</div><div class="m-list">' +
    recent.map(p => '<div class="gym-hist-row"><span>' + esc(fmtDate(p.fecha)) + '</span><span class="m-mono">' + f1(num(p.kg)) + ' kg</span>' +
      '<button class="m-btn small ghost danger" data-a="delpeso" data-f="' + p.fecha + '" aria-label="Borrar registro">✕</button></div>').join('') + '</div></div>';

  // circunferencias
  const mi = medidaInfo();
  const lastM = mi.ultima;
  h += '<div class="m-card"><div class="m-label hi">CIRCUNFERENCIAS · CADA 4 SEMANAS</div>' +
    '<div class="m-alert' + (mi.tocan ? '' : ' ok') + '">' + (!lastM ? 'Aún no tienes medidas: toma las primeras hoy.' :
      'Última: ' + esc(fmtDate(lastM.fecha)) + ' · ' + (mi.tocan ? (mi.faltan === 0 ? 'toca hoy' : 'toca desde hace ' + (-mi.faltan) + ' días') : 'faltan ' + mi.faltan + ' días para la próxima')) + '</div>' +
    '<div class="gym-meas-grid">' + MEAS_FIELDS.map(f => '<label class="m-field">' + f[1] + ' (cm)<input class="m-input num" inputmode="decimal" autocomplete="off" data-m="' + f[0] + '" placeholder="' + (lastM && lastM[f[0]] != null ? U.fmtNum(lastM[f[0]], 1) : 'cm') + '"></label>').join('') + '</div>' +
    '<button class="gym-toggle" id="gym-fotos" data-a="fotos" aria-pressed="false"><span class="box"></span><span class="t">Fotos hechas</span></button>' +
    '<button class="m-btn primary block" data-a="savemeas">GUARDAR MEDIDAS DE HOY</button>';
  const ms = g.medidas.slice().sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  if (ms.length) {
    h += '<div class="gym-scroll"><table class="gym-wk"><thead><tr><th>FECHA</th>' + MEAS_FIELDS.map(f => '<th>' + f[1].slice(0, 3) + '</th>').join('') + '<th class="c">FOTO</th></tr></thead><tbody>' +
      ms.map((m, k) => '<tr><td>' + shortD(m.fecha) + '</td>' + MEAS_FIELDS.map(f => {
        const v = m[f[0]], pv = k ? ms[k - 1][f[0]] : null;
        const d = (v != null && pv != null) ? v - pv : null;
        const up = f[0] !== 'cintura';       // brazo/pecho/muslo suben = bien; cintura sube = ojo
        const dc = d == null || d === 0 ? 'm-dim' : ((d > 0) === up ? 'm-good' : 'm-warn');
        return '<td>' + (v != null ? U.fmtNum(v, 1) : '—') + (d != null && d !== 0 ? '<br><small class="' + dc + '">' + sign(d) + '</small>' : '') + '</td>';
      }).join('') + '<td class="c">' + (m.fotos ? '✓' : '·') + '</td></tr>').reverse().join('') + '</tbody></table></div>';
  }
  h += '</div></div>';
  el.innerHTML = h;

  let fotos = false;
  el.onclick = e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'fotos') {
      fotos = !fotos; b.classList.toggle('on', fotos); b.setAttribute('aria-pressed', fotos);
      b.querySelector('.box').textContent = fotos ? '✓' : '';
    } else if (a === 'savepeso') {
      const v = num(el.querySelector('#gym-peso').value);
      if (!(v >= 20 && v <= 400)) { U.toast('Escribe un peso válido en kg'); return; }
      const i = g.peso.findIndex(p => p.fecha === today);
      if (i >= 0) g.peso[i].kg = v; else g.peso.push({ fecha: today, kg: v });
      g.peso.sort((a, b2) => a.fecha < b2.fecha ? -1 : 1);
      save(); U.toast('Peso guardado: ' + f1(v) + ' kg');
    } else if (a === 'delpeso') {
      if (confirm('¿Borrar este registro de peso?')) { g.peso = g.peso.filter(p => p.fecha !== b.dataset.f); save(); }
    } else if (a === 'savemeas') {
      const rec = { fecha: today, fotos };
      let any = false;
      el.querySelectorAll('[data-m]').forEach(inp => { const v = num(inp.value); rec[inp.dataset.m] = v; if (v != null) any = true; });
      if (!any) { U.toast('Escribe al menos una medida'); return; }
      const i = g.medidas.findIndex(m => m.fecha === today);
      if (i >= 0) g.medidas[i] = rec; else g.medidas.push(rec);
      save(); U.toast('Medidas guardadas');
    }
  };
}

/* ============================================================
   HOY · exportar
   ============================================================ */
function hoyCards() {
  const g = G(), out = [], today = U.todayKey();
  const s = sessOn(today);
  const toca = g.plan.dias.includes(isoDow(today));
  if (toca && !(s && s.fin)) {
    out.push({ order: 20, area: 'Cuerpo', titulo: 'Hoy toca gym', sub: (function () { const r = (s && rutinaById(s.rutinaId)) || rutinaSugerida(today); return (r ? r.nombre + ' · ' + r.ejercicios.length + ' ejercicios' : 'Full-body'); })() + (s ? ' · sesión en curso' : ''), xp: 20, go: 'cuerpo/entreno' });
  }
  if (pesajesSemana(U.mondayOf(today)) < 2 && new Date().getHours() < 12 && !g.peso.some(p => p.fecha === today)) {
    out.push({ order: 25, area: 'Medidas', titulo: 'Pésate en ayunas', sub: 'Llevas ' + pesajesSemana(U.mondayOf(today)) + ' esta semana', xp: 3, go: 'cuerpo/medidas' });
  }
  if (medidaInfo().tocan) {
    out.push({ order: 26, area: 'Medidas', titulo: 'Medidas y fotos del mes', sub: 'Brazo, pecho, muslo y cintura', xp: 10, go: 'cuerpo/medidas' });
  }
  const al = alertas().alerts;
  if (al.length) {
    out.push({ order: 27, area: 'Plan gym', titulo: al[0].text, sub: al.length > 1 ? '+' + (al.length - 1) + ' alerta más' : 'Toca para ver el detalle', xp: 0, go: 'cuerpo/entreno', tone: 'warn' });
  }
  return out;
}
// para HOY: estado del registro rápido
function hoyResumen() {
  const g = G(), today = U.todayKey(), s = sessOn(today);
  return { entrenoHoy: !!(s && s.fin), tocaHoy: g.plan.dias.includes(isoDow(today)), pesajesSemana: pesajesSemana(U.mondayOf(today)) };
}
function exportData() {
  const g = G();
  const pw = pesoSemanas().map(w => ({ semana: U.weekKey(w.mon), lunes: w.mon, promedio: +w.prom.toFixed(2), n: w.n, cambio: w.cambio == null ? null : +w.cambio.toFixed(2) }));
  return {
    _leeme: {
      plan: 'dias (1=lunes…7=domingo) y rutinas [{id,nombre,dia sugerido,ejercicios {id,nombre,series,reps,peso,desc,nota}}]',
      sesiones: 'Sesiones de gym (rutina = la que eligió ese día; skip=true si no hizo ese ejercicio): items por ejercicio con sets {kg,reps}; rm1_estimado = mejor serie por Epley kg×(1+reps/30); fin=true si la terminó',
      peso: 'Peso en ayunas {fecha, kg}',
      promediosSemanales: 'Promedio de peso por semana ISO (lunes–domingo); cambio = diferencia en kg vs la semana anterior; n = pesajes',
      medidas: 'Circunferencias en cm cada 4 semanas {brazo,pecho,muslo,cintura} y si hubo fotos',
      semanas: 'Checklist manual por semana ISO: proteina, sueno, movilidad, cerro (las sesiones de gym se cuentan solas)',
      descargas: 'Lunes de inicio de cada semana de descarga'
    },
    plan: g.plan,
    sesiones: sortedSess().map(s => ({
      fecha: s.fecha, fin: !!s.fin, rutina: (rutinaById(s.rutinaId) || {}).nombre || null,
      items: (s.items || []).map(it => { const b = bestSet(it.sets); return { ejercicio: it.nombre, ejId: it.ejId, skip: !!it.skip, sets: it.sets, rm1_estimado: b ? +b.rm.toFixed(1) : null, kg_max: maxKg(it.sets) }; })
    })),
    peso: g.peso, promediosSemanales: pw, medidas: g.medidas, semanas: g.semanas, descargas: g.descargas
  };
}
function exportCSV() {
  const rows = [];
  sortedSess().forEach(s => (s.items || []).forEach(it => it.sets.forEach((st, j) => {
    if (!validSet(st)) return;
    rows.push({ fecha: s.fecha, ejercicio: it.nombre, serie: j + 1, kg: num(st.kg), reps: num(st.reps), rm_estimado: +rm(num(st.kg), num(st.reps)).toFixed(1) });
  })));
  const g = G();
  return {
    'gym_series.csv': U.toCSV(rows, ['fecha', 'ejercicio', 'serie', 'kg', 'reps', 'rm_estimado']),
    'peso.csv': U.toCSV(g.peso.slice().sort((a, b) => a.fecha < b.fecha ? -1 : 1), ['fecha', 'kg']),
    'medidas.csv': U.toCSV(g.medidas.slice().sort((a, b) => a.fecha < b.fecha ? -1 : 1), ['fecha', 'brazo', 'pecho', 'muslo', 'cintura', 'fotos'])
  };
}

App.register({
  id: 'gym',
  defaults,
  subviews: [
    { parent: 'cuerpo', id: 'entreno', label: 'ENTRENO', order: 2, render: renderEntreno },
    { parent: 'cuerpo', id: 'medidas', label: 'MEDIDAS', order: 3, render: renderMedidas }
    // V8.1 · la pestaña SEMANA se quitó. state.gym.semanas se conserva (Milo sigue contando el XP antiguo).
  ],
  hoyCards, hoyResumen, exportData, exportCSV
});
})();
