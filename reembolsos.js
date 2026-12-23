// ══════════════════════════════════════════════════════════════════════
// PAGOS · REEMBOLSOS AUTOMÁTICOS DE VIÁTICOS (14-dic-2026)
//  Cuando lo que Contabilidad acepta de un viático pasa de lo que se le depositó al técnico
//  (pagó de su bolsa: camión de regreso, gasolina, casetas…), el portal crea SOLO el reembolso,
//  ya autorizado, y avisa a Dirección (Paloma), Pagos y Contabilidad.
//  · Monto = aceptado − depositado − reembolsos automáticos ya depositados (neto por viático:
//    si le falta comprobar comida pero le sobra en traslados, se compensa).
//  · Espera a que no quede ningún comprobante "Por revisar", para no pagar un monto que cambie.
//  · Si después se aceptan más facturas, el reembolso abierto se actualiza; si ya se depositó,
//    se crea uno nuevo solo por la diferencia. Si ya no aplica, se rechaza solo.
//  · Se guarda en ops_viaticos_extra (auto = true; concepto "Reembolso automático…"), la misma tabla de viático extra,
//    así Pagos, Operaciones y la ficha del viático lo ven sin cambios. En Contabilidad queda como
//    sobrante "Destinado a cuenta" y pasa a "Saldado" cuando Pagos lo deposita.
//  · No aplica si Contabilidad marcó el sobrante como "No aplica" o "Saldado" a mano, o cerró la
//    comprobación con "No se reembolsa el excedente".
//  · 23-dic-2026: en la ventana del sobrante Contabilidad elige «Sí se reembolsa» o «Sobrante sin reembolso»
//    (tarifas.sobrante.reembolso = 'si' | 'no'). Con 'no' se cancela el reembolso que siga por depositar.
//  · Solo viáticos depositados desde DESDE (los anteriores siguen en Contabilidad → Sobrantes).
//  Requiere correr reembolsos_auto.sql una vez en Supabase.
//  Lo usa pagos.js: tcReembolsosAbrir, tcReembolsosHTML, tcReembolsosPendientes,
//  tcReembolsosSincronizar y tcReembolsoRevisar(viaticoId).
// ══════════════════════════════════════════════════════════════════════
(function () {
'use strict';
if (window.__tcReembolsos) return; window.__tcReembolsos = true;

const DESDE = '2026-12-01';
const EVENTO = 'viatico_reembolso_auto';
const AVISAR_DEF = ['p.pinedo@tecnocontrol.com.mx', 'pagos@tecnocontrol.com.mx', 'contabilidad@tecnocontrol.com.mx'];
const CUENTA = 'Reembolso al técnico (Pagos)';
const CONCEPTO = 'Reembolso automático: comprobó más de lo depositado';
const POR_PAG = 30;
const CATS = { alimentos: 'Alimentos', hospedaje: 'Hospedaje', gasolina: 'Gasolina', casetas: 'Casetas', transporte: 'Transporte', otros: 'Otros' };
const COLS = 'id,folio,estatus,folio_servicio,destino,cliente,integrantes,responsable_email,responsable_nombre,monto_entregado,entregado_en,fecha_limite_comprobacion,tarifas,cierre,empresa_entrega';

const R = { vias: [], comps: {}, autos: [], tecs: null, cargado: false, prom: null, ult: 0, err: '', filtro: 'pordepositar', q: '', n: POR_PAG, sinSql: false };

// ── utilidades ──
function sb() { if (window.tcSupabase) return Promise.resolve(window.tcSupabase); if (window.tcSb) return window.tcSb(); return Promise.reject(new Error('Supabase aún no carga')); }
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const din = n => '$' + (Number(n) || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const fh = x => { if (!x) return ''; const d = new Date(x); return isNaN(d) ? x : d.toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); };
const svg = d => '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
const IC = { ok: 'M20 6L9 17l-5-5', reloj: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2', dinero: 'M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6', ver: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', buscar: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35', act: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15' };
function yo() { const u = (window.auth && window.auth.currentUser) || {}; return { correo: String(u.email || '').toLowerCase(), nombre: u.displayName || String(u.email || '').split('@')[0] }; }
function persona(s) { return String(s.integrantes || '').split(/[,;\n]+/)[0].trim() || s.responsable_nombre || ''; }
function toast(t) { if (window.mostrarToast) window.mostrarToast('Reembolsos', t, '✅'); }

async function tecnicos() {
  if (R.tecs) return R.tecs;
  try { const c = await sb(); const r = await c.from('ops_docs').select('nombre:datos->>nombre,correo:datos->>correo').eq('coleccion', 'ops_tecnicos').limit(1000); R.tecs = (r.data || []).filter(t => t.nombre); }
  catch (e) { R.tecs = []; }
  return R.tecs;
}
// Correo del técnico que viajó: primero por su nombre en el catálogo de técnicos; si no, el responsable si es la misma persona.
async function correoDe(s) {
  const p = norm(persona(s)); if (!p) return null;
  const t = (await tecnicos()).find(x => norm(x.nombre) === p);
  if (t && t.correo) return String(t.correo).toLowerCase();
  return norm(s.responsable_nombre) === p && s.responsable_email ? String(s.responsable_email).toLowerCase() : null;
}

// ── cálculo por viático ──
function calcular(s, comps, autos) {
  const dep = r2(s.monto_entregado);
  const ok = (comps || []).filter(x => x.estatus === 'Aceptado');
  const acept = r2(ok.reduce((a, x) => a + (Number(x.total) || 0), 0));
  const porRevisar = (comps || []).filter(x => x.estatus === 'Por revisar').length;
  const mias = (autos || []).filter(x => x.viatico_id === s.id);
  const pagado = r2(mias.filter(x => x.estatus === 'Pagada').reduce((a, x) => a + (Number(x.monto) || 0), 0));
  const abierto = mias.find(x => x.estatus === 'Autorizada') || null;
  // Tope autorizado por Contabilidad al cerrar (15-dic-2026): "Se reembolsa un monto autorizado".
  // Si el excedente es mayor (ej. comidas de más que no aplican), solo se reembolsa el tope.
  const tope = (s.cierre && s.cierre.resultado === 'reembolso_parcial') ? r2(s.cierre.monto) : null;
  const excReal = r2(acept - dep);
  const exc = (tope !== null && tope < excReal) ? tope : excReal, falta = r2(exc - pagado);
  const so = (s.tarifas || {}).sobrante || null;
  const bloq = !!((so && so.reembolso === 'no') || (so && !so.auto && ['No aplica', 'Saldado'].includes(so.estatus)) || (s.cierre && s.cierre.resultado === 'sin_reembolso' && !(so && so.reembolso === 'si')));
  const porCat = {}; ok.forEach(x => { const k = CATS[x.categoria] || 'Otros'; porCat[k] = r2((porCat[k] || 0) + (Number(x.total) || 0)); });
  return { dep, acept, exc, excReal, tope, pagado, falta, porRevisar, abierto, mias, so, bloq, porCat };
}
function motivo(s, k) {
  return 'Depositado ' + din(k.dep) + ' · comprobado y aceptado ' + din(k.acept) + (k.pagado > 0 ? ' · ya reembolsado ' + din(k.pagado) : '') + '.\n' +
    'Aceptado por concepto: ' + Object.keys(k.porCat).sort((a, b) => a.localeCompare(b, 'es')).map(c => c + ' ' + din(k.porCat[c])).join(', ') + '.\n' +
    (k.tope !== null && k.tope !== undefined && k.tope < k.excReal ? 'Excedente total ' + din(k.excReal) + '; Contabilidad autorizó reembolsar solo ' + din(k.tope) + (s.cierre && s.cierre.nota ? ' (' + s.cierre.nota + ')' : '') + '.\n' : '') +
    'Lo calculó el portal al aceptar Contabilidad las facturas.';
}

// ── avisos (Dirección, Pagos y Contabilidad; editable en «Quién recibe qué» con el evento viatico_reembolso_auto) ──
async function destinos() {
  try { const c = await sb(); const r = await c.from('notif_matriz').select('destinatarios,activo').eq('evento', EVENTO).maybeSingle();
    if (r.data) return r.data.activo === false ? [] : (r.data.destinatarios || []); } catch (e) {}
  return AVISAR_DEF;
}
async function avisar(mensaje, viaId) {
  const dest = [...new Set((await destinos()).map(x => String(x || '').toLowerCase().trim()).filter(Boolean))];
  try { const c = await sb(); if (dest.length) await c.from('portal_notificaciones').insert(dest.map(para => ({ tipo: EVENTO, para, mensaje, datos: { modulo: 'Pagos', evento: EVENTO, viaticoId: viaId } }))); }
  catch (e) { console.warn('[reembolsos] aviso', e); }
}
async function avisoApp(para, mensaje, s) {
  if (!/@/.test(String(para || ''))) return;
  try { const c = await sb(); await c.from('ops_notificaciones').insert({ id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), tipo: 'viatico_reembolso', para, mensaje, folio: s.viatico_folio || s.folio || null, solicitud_id: String(s.viatico_id || s.id), leida: false, fecha: new Date().toISOString() }); } catch (e) {}
}

// ── sobrante en Contabilidad (tarifas.sobrante del viático) ──
async function marcarSobrante(s, k, estatus, ref) {
  const so = k.so || {};
  if (so.auto && so.estatus === estatus && r2(so.monto) === k.exc && so.referencia === ref) return;
  const c = await sb(); const r = await c.from('ops_solicitudes_viaticos').select('tarifas').eq('id', s.id).single(); if (r.error) throw r.error;
  const t = JSON.parse(JSON.stringify(r.data.tarifas || {})); const p = t.sobrante || {}; const ahora = new Date().toISOString();
  if (p.reembolso === 'no') { s.tarifas = t; return; } // Contabilidad ya decidió que no se reembolsa
  const hist = (p.historial || []).concat([{ por: 'Portal (automático)', en: ahora, cambios: [estatus === 'Saldado' ? 'Reembolso depositado por Pagos: ' + din(k.exc) : 'Reembolso automático en Pagos por ' + din(k.exc)] }]);
  t.sobrante = Object.assign({}, p, { monto: k.exc, acreedor: p.acreedor || persona(s), cuenta: CUENTA, estatus, referencia: ref, auto: true,
    capturado_en: p.capturado_en || ahora, capturado_por: p.capturado_por || 'Portal (automático)', actualizado_en: ahora, actualizado_por: 'Portal (automático)', historial: hist });
  const u = await c.from('ops_solicitudes_viaticos').update({ tarifas: t }).eq('id', s.id); if (u.error) throw u.error;
  s.tarifas = t;
}

// ── sincroniza un viático: crea, actualiza o rechaza su reembolso automático ──
async function sincronizar(s, comps, autos) {
  if (!s || s.estatus !== 'Pagada' || s.monto_entregado == null || String(s.entregado_en || '').slice(0, 10) < DESDE) return null;
  const k = calcular(s, comps, autos);
  if (k.bloq && k.abierto) {
    // Contabilidad decidió que no se reembolsa: se cancela lo que Pagos aún no deposita.
    const cb = await sb(), ab = k.abierto;
    const u = await cb.from('ops_viaticos_extra').update({ estatus: 'Rechazada', respuesta: 'Contabilidad marcó que este sobrante no se reembolsa desde Pagos (' + fh(new Date().toISOString()) + ').' }).eq('id', ab.id).eq('estatus', 'Autorizada').select('id');
    if (u.error) throw u.error;
    if (!(u.data || []).length) throw new Error('El reembolso ya no estaba por depositar.');
    ab.estatus = 'Rechazada';
    await avisar('Se canceló el reembolso de ' + din(ab.monto) + ' a ' + persona(s) + ' (' + s.folio + '): Contabilidad marcó que no se reembolsa. No lo deposites.', s.id);
    return null;
  }
  if (k.porRevisar || k.bloq) return null;
  const c = await sb(); const ahora = new Date().toISOString(); const quien = persona(s);
  if (k.falta > 0.5) {
    if (k.abierto) {
      if (Math.abs(r2(k.abierto.monto) - k.falta) > 0.5) {
        const u = await c.from('ops_viaticos_extra').update({ monto: k.falta, motivo: motivo(s, k), respuesta: 'Monto recalculado por el portal el ' + fh(ahora) + '.' }).eq('id', k.abierto.id).eq('estatus', 'Autorizada').select('*');
        if (u.error) throw u.error;
        if ((u.data || []).length) { Object.assign(k.abierto, u.data[0]); await avisar('Reembolso actualizado: ahora son ' + din(k.falta) + ' para ' + quien + ' (' + s.folio + ' · ' + (s.destino || '') + '). Contabilidad aceptó más facturas. Pagos → Reembolsos.', s.id); }
      }
      await marcarSobrante(s, k, 'Destinado a cuenta', 'Reembolso automático en Pagos');
      return k.abierto;
    }
    // Se vuelve a leer la decisión de Contabilidad por si cambió mientras esta pantalla estaba abierta.
    const f = await c.from('ops_solicitudes_viaticos').select('tarifas,cierre').eq('id', s.id).single(); if (f.error) throw f.error;
    s.tarifas = f.data.tarifas; s.cierre = f.data.cierre;
    if (calcular(s, comps, autos).bloq) return null;
    const fila = { viatico_id: s.id, viatico_folio: s.folio || null, folio_servicio_id: s.folio_servicio || null, servicio_txt: s.destino || null, tecnico_nombre: quien, tecnico_correo: await correoDe(s),
      monto: k.falta, concepto: CONCEPTO, motivo: motivo(s, k), estatus: 'Autorizada', autorizo: 'Automático (portal)', autorizo_en: ahora,
      respuesta: 'Se autoriza solo: Contabilidad aceptó facturas por más de lo depositado.', auto: true };
    const r = await c.from('ops_viaticos_extra').insert(fila).select('*').single();
    if (r.error) {
      if (r.error.code === '23505') return null; // otra persona lo creó al mismo tiempo
      if (/auto|column|schema cache/i.test(r.error.message || '')) { R.sinSql = true; throw new Error('Falta correr reembolsos_auto.sql en Supabase.'); }
      throw r.error;
    }
    autos.push(r.data);
    await avisar('Reembolso automático de ' + din(k.falta) + ' para ' + quien + ' (' + s.folio + ' · ' + (s.destino || '') + '): depositado ' + din(k.dep) + ', comprobado y aceptado ' + din(k.acept) + '. Ya está autorizado; Pagos lo deposita en Pagos → Reembolsos.', s.id);
    await marcarSobrante(s, calcular(s, comps, autos), 'Destinado a cuenta', 'Reembolso automático en Pagos');
    return r.data;
  }
  if (k.abierto) {
    const u = await c.from('ops_viaticos_extra').update({ estatus: 'Rechazada', respuesta: 'Ya no aplica: el portal recalculó y no hay excedente por reembolsar (' + fh(ahora) + ').' }).eq('id', k.abierto.id).eq('estatus', 'Autorizada').select('id');
    if (u.error) throw u.error;
    if ((u.data || []).length) { k.abierto.estatus = 'Rechazada'; await avisar('Se canceló el reembolso de ' + din(k.abierto.monto) + ' a ' + quien + ' (' + s.folio + '): Contabilidad cambió las facturas y ya no hay excedente. No lo deposites.', s.id); }
  }
  if (k.pagado > 0 && k.so && k.so.auto && k.so.estatus !== 'Saldado') await marcarSobrante(s, k, 'Saldado', 'Reembolso depositado por Pagos');
  return null;
}

// ── carga ──
async function compsDe(c, ids) {
  const out = {};
  for (let i = 0; i < ids.length; i += 150) {
    const r = await c.from('ops_viaticos_comprobantes').select('id,viatico_id,estatus,total,categoria').in('viatico_id', ids.slice(i, i + 150));
    if (r.error) throw r.error; (r.data || []).forEach(x => { (out[x.viatico_id] = out[x.viatico_id] || []).push(x); });
  }
  return out;
}
async function cargar(forzar) {
  if (R.prom) return R.prom;
  if (!forzar && R.cargado && Date.now() - R.ult < 60000) return;
  R.prom = (async () => {
    try {
      const c = await sb();
      const [v, a] = await Promise.all([
        c.from('ops_solicitudes_viaticos').select(COLS).eq('estatus', 'Pagada').gte('entregado_en', DESDE).order('entregado_en', { ascending: false }).limit(800),
        c.from('ops_viaticos_extra').select('*').eq('auto', true).order('creado_en', { ascending: false }).limit(800)]);
      if (v.error) throw v.error;
      if (a.error) { if (/auto|column/i.test(a.error.message || '')) R.sinSql = true; throw a.error; }
      R.sinSql = false; R.vias = v.data || []; R.autos = a.data || []; R.comps = await compsDe(c, R.vias.map(s => s.id));
      for (const s of R.vias) { try { await sincronizar(s, R.comps[s.id], R.autos); } catch (e) { console.warn('[reembolsos] ' + s.folio, e); if (R.sinSql) break; } }
      R.err = ''; R.cargado = true; R.ult = Date.now();
    } catch (e) { R.err = R.sinSql ? 'Falta correr reembolsos_auto.sql en Supabase (una sola vez).' : (e.message || String(e)); }
    finally { R.prom = null; pintar(); }
  })();
  return R.prom;
}

// ── API para pagos.js ──
window.tcReembolsosSincronizar = () => cargar(false);
// Después de aceptar, capturar, editar, mover o borrar un comprobante en Contabilidad, o al depositar un reembolso.
window.tcReembolsoRevisar = async function (viaId) {
  try {
    const c = await sb();
    const [v, k, a] = await Promise.all([c.from('ops_solicitudes_viaticos').select(COLS).eq('id', viaId).single(),
      c.from('ops_viaticos_comprobantes').select('id,viatico_id,estatus,total,categoria').eq('viatico_id', viaId),
      c.from('ops_viaticos_extra').select('*').eq('viatico_id', viaId).eq('auto', true)]);
    if (v.error) throw v.error; if (a.error) throw a.error;
    const autos = a.data || [];
    await sincronizar(v.data, k.data || [], autos);
    const i = R.vias.findIndex(s => s.id === viaId); if (i >= 0) R.vias[i] = v.data; else if (String(v.data.entregado_en || '') >= DESDE) R.vias.unshift(v.data);
    R.comps[viaId] = k.data || []; R.autos = R.autos.filter(x => x.viatico_id !== viaId).concat(autos); pintar();
    return true;
  } catch (e) { console.warn('[reembolsos] revisar', e); return false; }
};
window.tcReembolsosPendientes = () => R.autos.filter(x => x.estatus === 'Autorizada').length;
window.tcReembolsosHTML = () => html();
window.tcReembolsosAbrir = () => { pintar(); cargar(false); };

// ── depositar ──
window.__rbPagar = async function (id) {
  const x = R.autos.find(v => v.id === id); if (!x) return;
  const ref = prompt('Reembolso de ' + din(x.monto) + ' a ' + x.tecnico_nombre + ' (' + (x.viatico_folio || '') + ').\nReferencia o número de operación (opcional):', ''); if (ref === null) return;
  try {
    const c = await sb(), u = yo();
    const r = await c.from('ops_viaticos_extra').update({ estatus: 'Pagada', pagado_por: u.nombre, pagado_en: new Date().toISOString(), referencia_pago: ref.trim() || null }).eq('id', id).eq('estatus', 'Autorizada').select('*');
    if (r.error) throw r.error; if (!(r.data || []).length) throw new Error('Ya no está por depositar (alguien lo cambió). Actualiza.');
    Object.assign(x, r.data[0]);
    avisoApp(x.tecnico_correo, 'Ya te depositaron ' + din(x.monto) + ' de reembolso de tus viáticos ' + (x.viatico_folio || '') + ' (lo que pagaste de tu bolsa). Ya no tienes que comprobar nada más por esto.', x);
    await avisar('Pagos depositó el reembolso de ' + din(x.monto) + ' a ' + x.tecnico_nombre + ' (' + (x.viatico_folio || '') + ')' + (x.referencia_pago ? ', ref. ' + x.referencia_pago : '') + '.', x.viatico_id);
    await window.tcReembolsoRevisar(x.viatico_id);
    toast('Reembolso marcado como depositado.');
  } catch (e) { alert('No se pudo guardar: ' + (e.message || e)); }
};
window.__rbSet = function (k, v) { R[k] = v; if (k !== 'n') R.n = POR_PAG; pintar(); if (k === 'q') { const i = document.getElementById('rb-q'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } };
window.__rbActualizar = () => cargar(true);
window.__rbExport = function () {
  const e = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
  const filas = [['Técnico', 'Folio', 'Destino', 'Depositado', 'Comprobado aceptado', 'Reembolso', 'Estado', 'Creado', 'Depositado el', 'Referencia']].concat(
    filas_().map(f => [f.nombre, f.s.folio, f.s.destino, f.k.dep, f.k.acept, f.monto, f.est.t, f.x ? String(f.x.creado_en).slice(0, 10) : '', f.x && f.x.pagado_en ? String(f.x.pagado_en).slice(0, 10) : '', f.x && f.x.referencia_pago || '']));
  const b = new Blob(['\ufeff' + filas.map(r => r.map(e).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'reembolsos_viaticos.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};

// ── vista ──
const EST = { pordepositar: { t: 'Por depositar', c: '#1d4ed8', bg: '#dbeafe' }, espera: { t: 'Esperando revisión de facturas', c: '#a16207', bg: '#fef9c3' }, depositado: { t: 'Depositado', c: '#15803d', bg: '#dcfce7' }, cancelado: { t: 'Ya no aplica', c: '#6b7280', bg: '#f3f4f6' } };
function filas_() {
  const out = [];
  R.autos.forEach(x => { const s = R.vias.find(v => v.id === x.viatico_id) || { id: x.viatico_id, folio: x.viatico_folio, destino: x.servicio_txt, integrantes: x.tecnico_nombre };
    const k = calcular(s, R.comps[s.id], R.autos), key = x.estatus === 'Autorizada' ? 'pordepositar' : x.estatus === 'Pagada' ? 'depositado' : 'cancelado';
    out.push({ s, x, k, key, est: EST[key], monto: r2(x.monto), nombre: x.tecnico_nombre || persona(s) }); });
  // Viáticos con excedente que esperan que Contabilidad revise sus facturas: aún no se crea el reembolso.
  R.vias.forEach(s => { const k = calcular(s, R.comps[s.id], R.autos); if (k.porRevisar && !k.bloq && k.falta > 0.5 && !k.abierto) out.push({ s, x: null, k, key: 'espera', est: EST.espera, monto: k.falta, nombre: persona(s) }); });
  return out.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || String(a.s.folio).localeCompare(String(b.s.folio)));
}
function tarjeta(ico, num, lbl, f, color) {
  return '<div class="vp2-card" title="Filtrar: ' + esc(lbl) + '" onclick="window.__rbSet(\'filtro\',\'' + f + '\')"><div class="top"><div class="ico">' + svg(ico) + '</div></div><div class="num" style="color:' + (color || '#111827') + '">' + num + '</div><div class="lbl">' + esc(lbl) + '</div></div>';
}
function html() {
  if (!R.cargado && !R.err) return '<div class="vp2-cards">' + [1, 2, 3].map(() => '<div class="vp2-card" style="height:92px;background:linear-gradient(90deg,#f3f4f6,#e5e7eb,#f3f4f6);background-size:200% 100%;animation:rbsk 1.2s infinite"></div>').join('') + '</div>' +
    [1, 2, 3, 4].map(() => '<div style="height:58px;border-radius:12px;margin:8px 0;background:linear-gradient(90deg,#f3f4f6,#e5e7eb,#f3f4f6);background-size:200% 100%;animation:rbsk 1.2s infinite"></div>').join('') +
    '<style>@keyframes rbsk{0%{background-position:200% 0}100%{background-position:-200% 0}}</style>';
  const todas = filas_(), mes = new Date().toISOString().slice(0, 7);
  const g = k => todas.filter(f => f.key === k), sum = a => a.reduce((t, f) => t + f.monto, 0);
  const pd = g('pordepositar'), es = g('espera'), de = g('depositado').filter(f => String(f.x.pagado_en || '').slice(0, 7) === mes);
  const q = norm(R.q), F = R.filtro;
  const l = todas.filter(f => (F === 'todos' || f.key === F) && (!q || norm([f.nombre, f.s.folio, f.s.destino, f.x && f.x.referencia_pago].join(' ')).includes(q)));
  let h = (R.err ? '<div class="vp2-empty" style="color:#b91c1c;text-align:left">' + esc(R.err) + '</div>' : '') +
    '<div class="vp2-cards">' +
    tarjeta(IC.dinero, din(sum(pd)), pd.length + ' por depositar', 'pordepositar', pd.length ? '#1d4ed8' : '#111827') +
    tarjeta(IC.reloj, din(sum(es)), es.length + ' esperando revisión de facturas', 'espera', '#a16207') +
    tarjeta(IC.ok, din(sum(de)), de.length + ' depositado(s) este mes', 'depositado', '#15803d') + '</div>' +
    '<div class="vp2-bar"><span class="vp2-ib">' + svg(IC.buscar) + '</span><input id="rb-q" class="vp2-in" style="min-width:240px" placeholder="Buscar técnico, folio, destino, referencia…" value="' + esc(R.q) + '" oninput="window.__rbSet(\'q\',this.value)">' +
    '<span style="margin-left:auto"></span><button class="vp2-btn" title="Vuelve a calcular con las facturas más recientes" onclick="window.__rbActualizar()">' + svg(IC.act) + ' Actualizar</button><button class="vp2-btn" title="Descarga la lista en Excel (CSV)" onclick="window.__rbExport()">Exportar a Excel</button></div>' +
    '<div class="vp2-chips">' + [['pordepositar', 'Por depositar'], ['espera', 'Esperando revisión'], ['depositado', 'Depositados'], ['cancelado', 'Ya no aplica'], ['todos', 'Todos']]
      .map(([k, t]) => '<button class="vp2-chip' + (F === k ? ' on' : '') + '" onclick="window.__rbSet(\'filtro\',\'' + k + '\')">' + t + ' (' + (k === 'todos' ? todas.length : g(k).length) + ')</button>').join('') + '</div>' +
    '<div style="font-size:12.5px;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:9px 12px;margin:6px 0 10px;line-height:1.5">Cuando un técnico paga algo de su bolsa y Contabilidad le acepta facturas por más de lo que se le depositó, aquí aparece solo lo que se le debe, ya autorizado. Solo tienes que depositarlo y dar clic en <b>Ya se depositó</b>. Se avisa a Dirección, Pagos y Contabilidad.</div>';
  if (!l.length) return h + '<div class="vp2-empty">' + (todas.length ? 'No hay reembolsos en este filtro.' : 'No hay reembolsos. Aparecen aquí solos cuando Contabilidad acepta facturas por más de lo depositado.') + '</div>';
  h += l.slice(0, R.n).map(f => {
    const cat = Object.keys(f.k.porCat).sort((a, b) => a.localeCompare(b, 'es')).map(c => c + ' ' + din(f.k.porCat[c])).join(' · ');
    return '<div class="vp2-row" style="grid-template-columns:minmax(200px,1.3fr) 210px minmax(220px,1.6fr) 140px 170px" title="Ver toda la información del viático" onclick="window.__vp2Detalle&&window.__vp2Detalle(' + f.s.id + ',\'pagos\')">' +
      '<div><div class="vp2-name">' + esc(f.nombre) + '</div><div class="vp2-meta"><span>' + esc(f.s.folio || '') + '</span><span>' + esc(f.s.destino || '') + '</span></div></div>' +
      '<div><span class="vp2-pill" style="color:' + f.est.c + ';background:' + f.est.bg + '"><i></i>' + esc(f.est.t) + '</span>' + (f.x && f.x.pagado_en ? '<div style="font-size:11px;color:#9ca3af;margin-top:3px">' + fh(f.x.pagado_en) + '</div>' : f.key === 'espera' ? '<div style="font-size:11px;color:#9ca3af;margin-top:3px">' + f.k.porRevisar + ' factura(s) por revisar en Contabilidad</div>' : '') + '</div>' +
      '<div><div class="vp2-k">Depositado ' + din(f.k.dep) + ' · aceptado ' + din(f.k.acept) + '</div><div class="vp2-v" style="font-size:12px">' + esc(cat || 'Sin facturas aceptadas') + '</div></div>' +
      '<div><div class="vp2-k">' + (f.key === 'espera' ? 'Estimado' : 'Reembolso') + '</div><div class="vp2-saldo" style="color:' + f.est.c + '">' + din(f.monto) + '</div></div>' +
      '<div>' + (f.key === 'pordepositar' ? (R.soloVer ? '<span style="font-size:11.5px;color:#1d4ed8">Pagos lo deposita</span>' : '<button class="vp2-btn pri" title="Marca el reembolso como depositado y avisa al técnico" onclick="event.stopPropagation();window.__rbPagar(' + f.x.id + ')">Ya se depositó</button>') : f.x && f.x.referencia_pago ? '<span style="font-size:11.5px;color:#6b7280">Ref. ' + esc(f.x.referencia_pago) + '</span>' : '') +
      '<button class="vp2-note" title="Ver el viático y sus facturas" style="margin-top:4px" onclick="event.stopPropagation();window.__vp2Detalle&&window.__vp2Detalle(' + f.s.id + ',\'pagos\')">' + svg(IC.ver) + ' Ver viático</button></div></div>';
  }).join('');
  if (l.length > R.n) h += '<div style="text-align:center;margin-top:10px"><button class="vp2-btn" onclick="window.__rbSet(\'n\',' + (R.n + POR_PAG) + ')">Ver más (' + (l.length - R.n) + ')</button></div>';
  return h;
}
function pintar() {
  // Pagos usa #rb-box; Contabilidad usa .rb-box con data-solover="1" (solo consulta, sin "Ya se depositó"). 15-dic-2026
  document.querySelectorAll('#rb-box, .rb-box').forEach(box => { R.soloVer = box.getAttribute('data-solover') === '1'; box.innerHTML = html(); }); R.soloVer = false;
  // Número en el menú de Pagos y de Contabilidad
  document.querySelectorAll('.vp2c-nav button[title="Reembolsos"]').forEach(b => {
    const n = window.tcReembolsosPendientes(); let x = b.querySelector('b');
    if (n) { if (!x) { x = document.createElement('b'); b.appendChild(x); } x.textContent = n; } else if (x) x.remove(); });
}
})();
