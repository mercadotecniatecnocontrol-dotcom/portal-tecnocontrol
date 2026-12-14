/* ════════════════════════════════════════════════════════════════════
   ops-plan-dia.js — Plan del día de folios (14-dic-2026)
   ────────────────────────────────────────────────────────────────────
   Pestaña «Plan del día» de Operaciones. Arma, para el día elegido
   (por defecto mañana si ya pasó la 1 p. m.), la ruta de folios de cada
   técnico:
     · Primero lo urgente (P1 o que vence antes de la 1 p. m. de ese día),
       después el resto por cercanía (vecino más cercano).
     · Técnico sugerido: el de «Atención a folios» de ese día; si el folio
       ya estaba programado para ese día, se respeta su técnico.
     · Hora estimada de llegada por parada y aviso si no alcanza antes de
       que venza.
     · Material probable de cada folio, sacado del material que se usó en
       cierres anteriores con una falla parecida.
   La ruta se puede editar (subir/bajar, cambiar de técnico, quitar,
   marcar como ya atendido). La aprueba cualquier administrativo de
   Operaciones (quien puede programar). Al aprobar, cada folio queda
   programado con su técnico, día y hora estimada, y al técnico le llega
   el aviso de siempre en su app (solo ve sus folios). Además se puede
   mandar a cada técnico su ruta por WhatsApp con la liga de Google Maps.

   Necesita window.opsPlanApi (lo expone operaciones.js).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.opsPlanDia) return;

  var HORA_INICIO = '08:30';
  var KMH = 45;                 // velocidad promedio en ciudad/carretera corta
  var FACTOR_RUTA = 1.3;        // la calle no es línea recta
  var COLORES = ['#1D2E73', '#E7402B', '#15803d', '#7c3aed', '#0891b2', '#b45309', '#be185d', '#4d7c0f'];
  var PLAZAS = ['Chihuahua', 'Juárez', 'Parral', 'Monterrey'];

  var st = { dia: null, plaza: 'todas', porTec: {}, sinAsignar: [], quitados: [], plan: null, cambios: false, cargando: false, mapa: null, capa: null };

  function api() { return window.opsPlanApi || null; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function p2(n) { return String(n).padStart(2, '0'); }
  function isoDia(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function fecha(v) { if (!v) return null; var d = new Date(String(v).length === 16 ? v + ':00' : v); return isNaN(d) ? null : d; }
  function hhmm(min) { min = Math.round(min); return p2(Math.floor(min / 60) % 24) + ':' + p2(min % 60); }
  function minDe(h) { var x = String(h || '').split(':'); return (+x[0] || 0) * 60 + (+x[1] || 0); }
  function norm(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function diaPorDefecto() { var d = new Date(); if (d.getHours() >= 13) d.setDate(d.getDate() + 1); return isoDia(d); }
  function nomDia(dia) { return new Date(dia + 'T12:00:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); }

  function folios() { var a = api(); return a ? (a.folios() || []) : []; }
  function folioPorId(id) { return folios().find(function (f) { return f.id === id; }); }
  function tecnicos() { var a = api(); return a ? (a.tecnicos() || []).filter(function (t) { return t && !t.fechaBaja && String(t.estatus || 'activo').toLowerCase() !== 'baja' && !t.ocultarEnListas; }) : []; }
  function tecPorId(id) { return tecnicos().find(function (t) { return t.id === id; }) || (api() && api().tecnicos().find(function (t) { return t.id === id; })); }
  function plazaDe(f) { try { return api().plaza(f) || f.plaza || 'Chihuahua'; } catch (e) { return f.plaza || 'Chihuahua'; } }
  function coord(f) { var la = Number(f.estacionLat), ln = Number(f.estacionLng); return (la && ln && !isNaN(la) && !isNaN(ln)) ? [la, ln] : null; }
  function km(a, b) {
    if (!a || !b) return 0;
    var R = 6371, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLn = (b[1] - a[1]) * r;
    var x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R * Math.asin(Math.sqrt(x)) * FACTOR_RUTA;
  }
  function atendido(f) {
    var s = String(f.hojaEstatus || '').toUpperCase();
    return !!(f.fechaSolucion || f.cierreAtencion || s === 'RESUELTO' || s === 'NO CORRESPONDE');
  }
  function urgente(f, dia) {
    if (f.prioridad === 'P1') return true;
    var v = fecha(f.vencimiento); return !!(v && v <= new Date(dia + 'T13:00:00'));
  }

  // ── ¿Qué folios entran al plan del día? ──
  function entra(f, dia) {
    if (!f || f.cancelado || f.proveedorExterno || f.tipoAlta === 'programacion' || f.tipoFolio === 'laboratorio') return false;
    if (atendido(f)) return false;
    var prog = f.fechaProgramada ? String(f.fechaProgramada).slice(0, 10) : '';
    if (prog && prog !== dia) return false;                       // ya programado para otro día
    if (!prog && !f.folioClienteId && !f.noProgramado) return false;  // sin programar: solo folios de cliente
    return true;
  }

  // ── Técnico sugerido ──
  function tecSugerido(f, dia) {
    if (f.fechaProgramada && String(f.fechaProgramada).slice(0, 10) === dia && (f.tecnicosAsignadosIds || []).length) return f.tecnicosAsignadosIds[0];
    // «Atención a folios» / Guardia que cubre ese día en la misma plaza
    var pl = plazaDe(f);
    var turno = folios().filter(function (p) {
      if (p.cancelado || p.conceptoGeneral !== 'Atención a folios' && p.conceptoGeneral !== 'Guardia') return false;
      if (!(p.tecnicosAsignadosIds || []).length) return false;
      var ini = p.ventanaInicio || String(p.fechaProgramada || '').slice(0, 10), fin = p.ventanaFin || ini;
      return ini && ini <= dia && dia <= fin && (!p.plaza || p.plaza === pl);
    }).sort(function (a, b) { return a.conceptoGeneral === 'Atención a folios' ? -1 : 1; })[0];
    if (turno) return turno.tecnicosAsignadosIds[0];
    try { var s = api().sugeridos ? api().sugeridos(f) : []; if (s && s.length) return s[0]; } catch (e) {}
    return null;
  }

  // ── Orden de la ruta: urgentes primero, luego vecino más cercano ──
  function ordenar(ids, dia) {
    var fs = ids.map(folioPorId).filter(Boolean);
    var venc = function (f) { var v = fecha(f.vencimiento); return v ? v.getTime() : 9e15; };
    var urg = fs.filter(function (f) { return urgente(f, dia); }).sort(function (a, b) { return venc(a) - venc(b); });
    var resto = fs.filter(function (f) { return !urgente(f, dia); });
    var conC = resto.filter(coord), sinC = resto.filter(function (f) { return !coord(f); }).sort(function (a, b) { return venc(a) - venc(b); });
    var ruta = urg.slice();
    var ultimo = null;
    for (var i = ruta.length - 1; i >= 0; i--) { if (coord(ruta[i])) { ultimo = coord(ruta[i]); break; } }
    if (!ultimo && conC.length) { conC.sort(function (a, b) { return venc(a) - venc(b); }); }
    while (conC.length) {
      var mejor = 0;
      if (ultimo) { var dmin = 1e9; conC.forEach(function (f, j) { var d = km(ultimo, coord(f)); if (d < dmin) { dmin = d; mejor = j; } }); }
      var sig = conC.splice(mejor, 1)[0]; ruta.push(sig); ultimo = coord(sig);
    }
    return ruta.concat(sinC).map(function (f) { return f.id; });
  }

  // ── Horas estimadas ──
  function tiempos(ids) {
    var t = minDe(HORA_INICIO), prev = null, total = 0, out = [];
    ids.forEach(function (id, i) {
      var f = folioPorId(id); if (!f) return;
      var c = coord(f), dist = (prev && c) ? km(prev, c) : 0;
      if (i > 0) t += Math.max(10, dist / KMH * 60);
      total += dist;
      var llegada = t, dur = (Number(f.tiempoEjecucionHrs) || 1) * 60;
      var v = fecha(f.vencimiento), dia = st.dia;
      var llegaD = new Date(dia + 'T' + hhmm(llegada) + ':00');
      out.push({ id: id, llegada: hhmm(llegada), noAlcanza: !!(v && llegaD > v), km: dist });
      t += dur; if (c) prev = c;
    });
    return { paradas: out, fin: hhmm(t), km: Math.round(total) };
  }

  // ── Material probable (historial de cierres con falla parecida) ──
  var STOP = ' de la el los las en y a con por para del al se su no que un una es lo dispensario estacion servicio buen dia reporta solicitamos apoyo tema favor fuga '.split(' ');
  var indice = null;
  function palabras(f) { return norm((f.snCategoria || '') + ' ' + (f.comentarios || '') + ' ' + (f.queSeFueAHacer || '')).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 3 && STOP.indexOf(w) < 0; }); }
  function armarIndice() {
    indice = folios().filter(function (f) { return f.materialAlmacen && f.materialAlmacen.usado && f.materialAlmacen.detalle; })
      .map(function (f) { return { w: palabras(f), cat: norm(f.snCategoria || ''), mat: String(f.materialAlmacen.detalle).trim() }; });
  }
  function materialProbable(f) {
    if (!indice) armarIndice();
    var w = palabras(f), cat = norm(f.snCategoria || ''), cuenta = {};
    indice.forEach(function (h) {
      var comunes = h.w.filter(function (x) { return w.indexOf(x) >= 0; }).length;
      if (comunes >= 2 || (cat && cat === h.cat && comunes >= 1)) { var k = h.mat.toLowerCase(); cuenta[k] = cuenta[k] || { txt: h.mat, n: 0 }; cuenta[k].n++; }
    });
    return Object.keys(cuenta).map(function (k) { return cuenta[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 3);
  }

  // ── Generar / cargar ──
  function generar() {
    var dia = st.dia, porTec = {}, sin = [];
    folios().filter(function (f) { return entra(f, dia) && st.quitados.indexOf(f.id) < 0 && (st.plaza === 'todas' || plazaDe(f) === st.plaza); }).forEach(function (f) {
      var t = tecSugerido(f, dia);
      if (t) (porTec[t] = porTec[t] || []).push(f.id); else sin.push(f.id);
    });
    Object.keys(porTec).forEach(function (t) { porTec[t] = ordenar(porTec[t], dia); });
    st.porTec = porTec; st.sinAsignar = ordenar(sin, dia);
  }
  function cargar() {
    if (!folios().length && (st.reint = (st.reint || 0) + 1) < 30) { st.cargando = true; pintar(); setTimeout(cargar, 1000); return; } // los folios aún no terminan de cargar
    st.cargando = true; pintar();
    var a = api();
    (a && a.leerPlan ? a.leerPlan(st.dia) : Promise.resolve(null)).then(function (plan) {
      st.plan = plan || null; st.cambios = false;
      if (plan && plan.porTec) {
        st.quitados = (plan.quitados || []).slice();
        // Lo guardado, sin lo que ya se atendió, + folios nuevos que hayan llegado después
        var usados = {}, porTec = {};
        Object.keys(plan.porTec).forEach(function (t) {
          porTec[t] = (plan.porTec[t] || []).filter(function (id) { var f = folioPorId(id); return f && entra(f, st.dia) && (st.plaza === 'todas' || plazaDe(f) === st.plaza); });
          porTec[t].forEach(function (id) { usados[id] = 1; });
        });
        var nuevos = folios().filter(function (f) { return entra(f, st.dia) && !usados[f.id] && st.quitados.indexOf(f.id) < 0 && (st.plaza === 'todas' || plazaDe(f) === st.plaza); }).map(function (f) { return f.id; });
        st.porTec = porTec; st.sinAsignar = ordenar(nuevos, st.dia);
        if (nuevos.length) st.cambios = true;
      } else { st.quitados = []; generar(); }
    }).catch(function (e) { console.warn('[plan-dia]', e); st.quitados = []; generar(); })
      .then(function () { st.cargando = false; pintar(); });
  }

  // ── Acciones ──
  function quitarDeTodo(id) {
    Object.keys(st.porTec).forEach(function (t) { st.porTec[t] = st.porTec[t].filter(function (x) { return x !== id; }); if (!st.porTec[t].length) delete st.porTec[t]; });
    st.sinAsignar = st.sinAsignar.filter(function (x) { return x !== id; });
  }
  var acc = {
    subir: function (t, i) { var l = t === '_' ? st.sinAsignar : st.porTec[t]; if (!l || i <= 0) return; var x = l[i]; l[i] = l[i - 1]; l[i - 1] = x; st.cambios = true; pintar(); },
    bajar: function (t, i) { var l = t === '_' ? st.sinAsignar : st.porTec[t]; if (!l || i >= l.length - 1) return; var x = l[i]; l[i] = l[i + 1]; l[i + 1] = x; st.cambios = true; pintar(); },
    mover: function (id, t) {
      quitarDeTodo(id);
      if (t === '_') st.sinAsignar.push(id); else { st.porTec[t] = st.porTec[t] || []; st.porTec[t].push(id); st.porTec[t] = ordenar(st.porTec[t], st.dia); }
      st.cambios = true; pintar();
    },
    quitar: function (id) { quitarDeTodo(id); if (st.quitados.indexOf(id) < 0) st.quitados.push(id); st.cambios = true; pintar(); },
    regresar: function (id) { st.quitados = st.quitados.filter(function (x) { return x !== id; }); var f = folioPorId(id); var t = f ? tecSugerido(f, st.dia) : null; acc.mover(id, t || '_'); },
    reordenar: function (t) { if (st.porTec[t]) { st.porTec[t] = ordenar(st.porTec[t], st.dia); st.cambios = true; pintar(); } },
    regenerar: function () { if (st.plan && !confirm('Esto vuelve a armar el plan desde cero y descarta los cambios hechos a mano. ¿Continuar?')) return; st.quitados = []; generar(); st.cambios = true; pintar(); },
    atendido: function (id) { if (typeof window.opsYrAbrir === 'function') window.opsYrAbrir(id); else api().abrirFolio(id); },
    ver: function (id) { api().abrirFolio(id); },
    dia: function (v) { if (!v) return; if (st.cambios && !confirm('Hay cambios sin guardar en este plan. ¿Cambiar de día y perderlos?')) { pintar(); return; } st.dia = v; cargar(); },
    plaza: function (v) { st.plaza = v; if (st.plan) cargar(); else { generar(); pintar(); } },
    aprobar: aprobar,
    whatsapp: function (t) { window.open('https://wa.me/' + telTec(t) + '?text=' + encodeURIComponent(textoRuta(t)), '_blank', 'noopener'); },
    maps: function (t) { var u = ligaMaps(t); if (u) window.open(u, '_blank', 'noopener'); else alert('Ningún folio de esta ruta tiene ubicación en el mapa.'); }
  };
  window.opsPlanAcc = acc;

  function telTec(t) { var x = tecPorId(t); var n = String((x && x.telefono) || '').replace(/\D/g, ''); return n.length === 10 ? '52' + n : n; }
  function ligaMaps(t) {
    var pts = (st.porTec[t] || []).map(folioPorId).filter(Boolean).map(coord).filter(Boolean);
    if (!pts.length) return '';
    var s = function (c) { return c[0] + ',' + c[1]; };
    if (pts.length === 1) return 'https://www.google.com/maps/dir/?api=1&destination=' + s(pts[0]) + '&travelmode=driving';
    var dest = pts[pts.length - 1], way = pts.slice(0, -1).slice(0, 9);
    return 'https://www.google.com/maps/dir/?api=1&destination=' + s(dest) + '&waypoints=' + encodeURIComponent(way.map(s).join('|')) + '&travelmode=driving';
  }
  function textoRuta(t) {
    var tec = tecPorId(t), tm = tiempos(st.porTec[t] || []);
    var l = ['*RUTA DE FOLIOS · ' + nomDia(st.dia).toUpperCase() + '*', '*Técnico:* ' + ((tec && tec.nombre) || ''), ''];
    (st.porTec[t] || []).forEach(function (id, i) {
      var f = folioPorId(id); if (!f) return;
      var p = tm.paradas[i] || {};
      l.push((i + 1) + '. *' + (f.estacion || 'Sin estación') + '*' + (f.prioridad ? ' (' + f.prioridad + ')' : ''));
      l.push('   Folio ' + (f.folioClienteId || f.folioOS || '') + ' · llegada aprox. ' + (p.llegada || '') + (f.vencimiento ? ' · vence ' + String(f.vencimiento).slice(11, 16) + ' del ' + String(f.vencimiento).slice(8, 10) + '/' + String(f.vencimiento).slice(5, 7) : ''));
      if (f.comentarios) l.push('   ' + String(f.comentarios).replace(/\s+/g, ' ').slice(0, 140));
      var m = materialProbable(f); if (m.length) l.push('   Material probable: ' + m.map(function (x) { return x.txt; }).join(' / '));
      var c = coord(f); if (c) l.push('   Mapa: https://maps.google.com/?q=' + c[0] + ',' + c[1]);
    });
    var u = ligaMaps(t); if (u) { l.push(''); l.push('*Ruta completa:* ' + u); }
    return l.join('\n');
  }

  function aprobar() {
    var a = api(); if (!a) return;
    if (!a.puedeGestionar()) { alert('Solo un administrativo de Operaciones puede aprobar el plan.'); return; }
    var tecs = Object.keys(st.porTec).filter(function (t) { return (st.porTec[t] || []).length; });
    if (!tecs.length) { alert('El plan no tiene folios asignados a técnicos.'); return; }
    var n = tecs.reduce(function (s, t) { return s + st.porTec[t].length; }, 0);
    if (!confirm('Se van a programar ' + n + ' folio(s) para el ' + nomDia(st.dia) + ' con ' + tecs.length + ' técnico(s), y a cada técnico le llega el aviso en su app. ¿Aprobar?')) return;
    var btn = document.getElementById('opspd-aprobar'); if (btn) { btn.disabled = true; btn.textContent = 'Guardando…'; }
    var yo = a.nombre(), ahora = new Date().toISOString(), errores = [];
    var trabajos = [];
    tecs.forEach(function (t) {
      var tm = tiempos(st.porTec[t]);
      st.porTec[t].forEach(function (id, i) {
        var f = folioPorId(id); if (!f) return;
        var ruta = { dia: st.dia, orden: i + 1, total: st.porTec[t].length, tecnicoId: t, llegada: (tm.paradas[i] || {}).llegada || HORA_INICIO, aprobadoPor: yo, aprobadoEn: ahora };
        var mismo = f.fechaProgramada && String(f.fechaProgramada).slice(0, 10) === st.dia && (f.tecnicosAsignadosIds || []).indexOf(t) >= 0;
        trabajos.push(function () {
          return (mismo ? a.actualizar(id, { rutaDia: ruta }) : a.programar(id, [t], st.dia, ruta.llegada, ruta))
            .catch(function (e) { errores.push((f.folioClienteId || f.estacion || id) + ': ' + (e.message || e)); });
        });
      });
    });
    // Los que se quitaron del plan y estaban programados por el plan para este día regresan a «Folios por programar».
    st.quitados.forEach(function (id) {
      var f = folioPorId(id);
      if (!f || !f.rutaDia || f.rutaDia.dia !== st.dia || atendido(f)) return;
      trabajos.push(function () {
        return a.actualizar(id, { fechaProgramada: null, tecnicosAsignadosIds: [], tecnicosAsignadosNombres: [], tecnicoResponsableId: null, tecnicoResponsableNombre: null, tecnicoResponsableCorreo: null, rutaDia: null },
          'Se quitó del Plan del día del ' + st.dia + ' (' + yo + '). Regresa a Folios por programar.')
          .catch(function (e) { errores.push((f.folioClienteId || id) + ': ' + (e.message || e)); });
      });
    });
    trabajos.reduce(function (p, fn) { return p.then(fn); }, Promise.resolve()).then(function () {
      var plan = { dia: st.dia, porTec: st.porTec, quitados: st.quitados, aprobadoPor: yo, aprobadoEn: ahora, version: ((st.plan && st.plan.version) || 0) + 1 };
      return a.guardarPlan(st.dia, plan).then(function () { st.plan = plan; st.cambios = false; });
    }).then(function () {
      pintar();
      alert(errores.length ? 'Plan guardado, pero ' + errores.length + ' folio(s) no se pudieron programar:\n' + errores.join('\n') : 'Plan aprobado. Ya puedes mandar a cada técnico su ruta por WhatsApp.');
    }).catch(function (e) { alert('No se pudo guardar el plan: ' + (e.message || e)); pintar(); });
  }

  // ── Pantalla ──
  function css() {
    if (document.getElementById('opspd-css')) return;
    var s = document.createElement('style'); s.id = 'opspd-css';
    s.textContent = [
      '.opspd-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:12px}',
      '.opspd-tit{font-size:18px;font-weight:800;color:#1D2E73}.opspd-sub{font-size:12px;color:#64748b;margin-top:2px;max-width:720px;line-height:1.45}',
      '.opspd-in{border:1px solid #cbd5e1;border-radius:8px;padding:7px 10px;font-size:12.5px;font-family:inherit;background:#fff;color:#0f172a;min-width:110px;-webkit-appearance:menulist;appearance:auto}',
      '.opspd-btn{border:none;border-radius:9px;padding:9px 14px;font-size:12.5px;font-weight:800;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:6px}',
      '.opspd-pri{background:#1D2E73;color:#fff}.opspd-sec{background:#fff;color:#1D2E73;border:1.5px solid #1D2E73}.opspd-ok{background:#15803d;color:#fff}.opspd-wa{background:#25D366;color:#fff}',
      '.opspd-chip{display:inline-block;border-radius:999px;padding:3px 10px;font-size:11px;font-weight:800}',
      '#opspd-mapa{height:340px;border-radius:14px;border:1px solid #e2e8f0;margin-bottom:14px;background:#e2e8f0}',
      '.opspd-cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:14px}',
      '.opspd-col{background:#fff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden}',
      '.opspd-colh{padding:11px 14px;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:8px}',
      '.opspd-colh b{font-size:14px}.opspd-colh span{font-size:11px;opacity:.9}',
      '.opspd-st{display:grid;grid-template-columns:26px 1fr;gap:8px;padding:10px 12px;border-bottom:1px solid #f1f5f9;font-size:12px;color:#334155}',
      '.opspd-n{width:24px;height:24px;border-radius:50%;color:#fff;font-weight:800;font-size:11.5px;display:flex;align-items:center;justify-content:center}',
      '.opspd-est{font-weight:800;color:#0f172a;font-size:12.5px}',
      '.opspd-meta{font-size:11px;color:#64748b;margin-top:2px}',
      '.opspd-mat{font-size:11px;color:#3f4f22;background:#eef4e6;border-radius:6px;padding:3px 7px;margin-top:5px;display:inline-block}',
      '.opspd-acc{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;align-items:center}',
      '.opspd-mini{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:6px;padding:3px 7px;font-size:10.5px;font-weight:700;cursor:pointer;font-family:inherit}',
      '.opspd-mini:hover{background:#f1f5f9}',
      '.opspd-foot{padding:10px 12px;background:#f8fafc;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;font-size:11.5px;color:#475569}',
      '.opspd-tarde{color:#b91c1c;font-weight:800}'
    ].join('');
    document.head.appendChild(s);
  }
  function prioChip(p) {
    var c = p === 'P1' ? ['#fee2e2', '#b91c1c'] : p === 'P2' ? ['#ffedd5', '#9a3412'] : p === 'P3' ? ['#eef2ff', '#1D2E73'] : ['#f1f5f9', '#475569'];
    return p ? '<span class="opspd-chip" style="background:' + c[0] + ';color:' + c[1] + ';padding:1px 7px;font-size:10px">' + esc(p) + '</span> ' : '';
  }
  function opcionesTec(actual, id) {
    return '<select class="opspd-in" style="padding:3px 6px;font-size:10.5px" onchange="opsPlanAcc.mover(\'' + id + '\',this.value)">'
      + '<option value="_"' + (actual === '_' ? ' selected' : '') + '>Sin asignar</option>'
      + tecnicos().slice().sort(function (a, b) { return String(a.nombre).localeCompare(String(b.nombre), 'es'); }).map(function (t) { return '<option value="' + esc(t.id) + '"' + (t.id === actual ? ' selected' : '') + '>' + esc(t.nombre) + '</option>'; }).join('')
      + '</select>';
  }
  function parada(id, i, t, color, p) {
    var f = folioPorId(id); if (!f) return '';
    var m = materialProbable(f), c = coord(f), gest = api().puedeGestionar();
    var v = f.vencimiento ? fecha(f.vencimiento) : null;
    return '<div class="opspd-st"><div class="opspd-n" style="background:' + color + '">' + (i + 1) + '</div><div>'
      + '<div class="opspd-est">' + prioChip(f.prioridad) + esc(f.estacion || 'Sin estación') + '</div>'
      + '<div class="opspd-meta">' + esc([f.folioClienteId ? 'Folio ' + f.folioClienteId : '', f.clienteNombre || '', plazaDe(f)].filter(Boolean).join(' · ')) + '</div>'
      + '<div class="opspd-meta">' + (p ? 'Llegada aprox. <b>' + esc(p.llegada) + '</b>' + (p.km ? ' · ' + Math.round(p.km) + ' km' : '') : '') + (v ? ' · vence ' + esc(v.toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) : '') + (p && p.noAlcanza ? ' · <span class="opspd-tarde">No alcanza antes de vencer</span>' : '') + (c ? '' : ' · <span style="color:#b45309;font-weight:700">Sin ubicación</span>') + '</div>'
      + (f.comentarios ? '<div class="opspd-meta" style="color:#334155">' + esc(String(f.comentarios).replace(/\s+/g, ' ').slice(0, 130)) + '</div>' : '')
      + (m.length ? '<div class="opspd-mat"><b>Material probable:</b> ' + m.map(function (x) { return esc(x.txt) + (x.n > 1 ? ' (' + x.n + ' veces)' : ''); }).join(' · ') + '</div>' : '')
      + (gest ? '<div class="opspd-acc"><button class="opspd-mini" title="Subir" onclick="opsPlanAcc.subir(\'' + t + '\',' + i + ')">▲</button><button class="opspd-mini" title="Bajar" onclick="opsPlanAcc.bajar(\'' + t + '\',' + i + ')">▼</button>'
        + opcionesTec(t, id)
        + '<button class="opspd-mini" onclick="opsPlanAcc.ver(\'' + id + '\')">Ver</button>'
        + '<button class="opspd-mini" title="Ya se hizo: sácalo de la ruta y cárgaselo al técnico" onclick="opsPlanAcc.atendido(\'' + id + '\')">Ya atendido</button>'
        + '<button class="opspd-mini" style="color:#b91c1c;border-color:#fecaca" title="Quitar de este plan" onclick="opsPlanAcc.quitar(\'' + id + '\')">Quitar</button></div>' : '')
      + '</div></div>';
  }
  function columna(t, idx) {
    var lista = t === '_' ? st.sinAsignar : (st.porTec[t] || []);
    var color = t === '_' ? '#64748b' : COLORES[idx % COLORES.length];
    var tec = t === '_' ? null : tecPorId(t);
    var tm = t === '_' ? null : tiempos(lista);
    var gest = api().puedeGestionar();
    return '<div class="opspd-col"><div class="opspd-colh" style="background:' + color + '"><div><b>' + esc(t === '_' ? 'Sin asignar' : ((tec && tec.nombre) || 'Técnico')) + '</b><br><span>' + lista.length + ' folio(s)' + (tm ? ' · termina aprox. ' + tm.fin + ' · ' + tm.km + ' km' : ' · elige técnico en cada folio') + '</span></div>'
      + (t !== '_' && gest ? '<button class="opspd-mini" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.4)" onclick="opsPlanAcc.reordenar(\'' + t + '\')" title="Volver a ordenar por urgencia y cercanía">Reordenar</button>' : '') + '</div>'
      + (lista.length ? lista.map(function (id, i) { return parada(id, i, t, color, tm ? tm.paradas[i] : null); }).join('') : '<div style="padding:16px;font-size:12px;color:#94a3b8;text-align:center">Nada en esta ruta.</div>')
      + (t !== '_' && lista.length ? '<div class="opspd-foot"><span>Material del día: ' + esc(materialTec(lista) || 'sin historial') + '</span><span style="display:flex;gap:6px"><button class="opspd-btn opspd-sec" style="padding:6px 10px;font-size:11.5px" onclick="opsPlanAcc.maps(\'' + t + '\')">Ruta en Google Maps</button><button class="opspd-btn opspd-wa" style="padding:6px 10px;font-size:11.5px" onclick="opsPlanAcc.whatsapp(\'' + t + '\')">Mandar por WhatsApp</button></span></div>' : '')
      + '</div>';
  }
  function materialTec(lista) {
    var c = {};
    lista.forEach(function (id) { var f = folioPorId(id); if (!f) return; var m = materialProbable(f)[0]; if (m) c[m.txt] = (c[m.txt] || 0) + 1; });
    return Object.keys(c).map(function (k) { return k + (c[k] > 1 ? ' ×' + c[k] : ''); }).join(' · ');
  }

  function pintar() {
    var el = document.getElementById(st.cont); if (!el) return;
    css();
    if (!api()) { el.innerHTML = '<div style="padding:30px;color:#E7402B">Falta actualizar operaciones.js para usar el Plan del día.</div>'; return; }
    var gest = api().puedeGestionar();
    var tecs = Object.keys(st.porTec).filter(function (t) { return (st.porTec[t] || []).length; });
    var estado = st.cargando ? '<span class="opspd-chip" style="background:#f1f5f9;color:#475569">Cargando…</span>'
      : st.plan ? '<span class="opspd-chip" style="background:#dcfce7;color:#166534">Aprobado por ' + esc(st.plan.aprobadoPor || '') + ' · ' + esc(new Date(st.plan.aprobadoEn).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</span>' + (st.cambios ? ' <span class="opspd-chip" style="background:#fef3c7;color:#92400e">Cambios sin guardar</span>' : '')
      : '<span class="opspd-chip" style="background:#fef3c7;color:#92400e">Borrador · falta aprobar</span>';
    var quitados = st.quitados.map(folioPorId).filter(Boolean);
    el.innerHTML = '<div class="opspd-top"><div><div class="opspd-tit">Plan del día · ' + esc(nomDia(st.dia)) + '</div>'
      + '<div class="opspd-sub">Primero lo urgente (P1 o que vence antes de la 1 p. m.) y luego por cercanía. Puedes subir, bajar, cambiar de técnico o quitar folios. Al aprobar, cada folio queda programado con su técnico y le llega el aviso en su app.</div></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' + estado
      + '<input type="date" class="opspd-in" value="' + esc(st.dia) + '" onchange="opsPlanAcc.dia(this.value)">'
      + '<select class="opspd-in" onchange="opsPlanAcc.plaza(this.value)"><option value="todas">Todas las plazas</option>' + PLAZAS.map(function (p) { return '<option' + (st.plaza === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select>'
      + (gest ? '<button class="opspd-btn opspd-sec" onclick="opsPlanAcc.regenerar()">Volver a armar</button><button id="opspd-aprobar" class="opspd-btn ' + (st.plan && !st.cambios ? 'opspd-sec' : 'opspd-ok') + '" onclick="opsPlanAcc.aprobar()">' + (st.plan ? (st.cambios ? 'Guardar cambios y avisar' : 'Aprobado') : 'Aprobar plan') + '</button>' : '')
      + '</div></div>'
      + '<div id="opspd-mapa"></div>'
      + '<div class="opspd-cols">' + tecs.map(columna).join('') + (st.sinAsignar.length || !tecs.length ? columna('_', 0) : '') + '</div>'
      + (quitados.length ? '<div style="margin-top:14px;background:#fff;border:1px dashed #cbd5e1;border-radius:12px;padding:10px 14px;font-size:12px;color:#475569"><b>Quitados de este plan (' + quitados.length + '):</b> ' + quitados.map(function (f) { return esc(f.estacion || f.folioClienteId || '') + (gest ? ' <button class="opspd-mini" onclick="opsPlanAcc.regresar(\'' + f.id + '\')">Regresar</button>' : ''); }).join(' · ') + '</div>' : '');
    pintarMapa(tecs);
  }

  function pintarMapa(tecs) {
    var div = document.getElementById('opspd-mapa'); if (!div) return;
    if (!window.L) { div.style.display = 'none'; return; }
    try { if (st.mapa) { st.mapa.remove(); st.mapa = null; } } catch (e) {}
    var m = L.map(div, { zoomControl: true }); st.mapa = m;
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(m);
    var todos = [];
    tecs.concat(st.sinAsignar.length ? ['_'] : []).forEach(function (t, idx) {
      var color = t === '_' ? '#64748b' : COLORES[idx % COLORES.length];
      var lista = t === '_' ? st.sinAsignar : st.porTec[t], linea = [];
      lista.forEach(function (id, i) {
        var f = folioPorId(id), c = f && coord(f); if (!c) return;
        linea.push(c); todos.push(c);
        L.marker(c, { icon: L.divIcon({ className: '', html: '<div style="width:24px;height:24px;border-radius:50%;background:' + color + ';color:#fff;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)">' + (t === '_' ? '?' : i + 1) + '</div>', iconSize: [24, 24], iconAnchor: [12, 12] }) })
          .addTo(m).bindPopup('<b>' + esc(f.estacion || '') + '</b><br>' + esc(f.folioClienteId || '') + (f.prioridad ? ' · ' + esc(f.prioridad) : ''));
      });
      if (t !== '_' && linea.length > 1) L.polyline(linea, { color: color, weight: 3, opacity: .8 }).addTo(m);
    });
    if (todos.length) m.fitBounds(todos, { padding: [30, 30], maxZoom: 13 }); else m.setView([28.6353, -106.0889], 11);
    setTimeout(function () { try { m.invalidateSize(); } catch (e) {} }, 200);
  }

  window.opsPlanDia = {
    render: function (contId) {
      st.cont = contId || 'ops-tab-content';
      indice = null;
      if (!st.dia) st.dia = diaPorDefecto();
      cargar();
    },
    _estado: st
  };
})();
