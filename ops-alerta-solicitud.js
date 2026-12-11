/* ════════════════════════════════════════════════════════════════════
   ops-alerta-solicitud.js — Alerta de pantalla completa (11-dic-2026)
   ────────────────────────────────────────────────────────────────────
   Cada vez que entra una solicitud nueva para Operaciones (desde la app
   de técnicos, el kiosco o el portal), a los administrativos de
   Operaciones se les pone TODA la pantalla azul eléctrico con el aviso
   en el centro y el botón "Ver resumen de la solicitud".

   · Funciona en cualquier departamento del portal (no hace falta tener
     abierto Operaciones) y en la app de técnicos (flotilla-app.html).
   · Quién la recibe: personas con rol Administrador o Coordinador (sin
     "solo lectura") en la matriz de permisos de Operaciones.
   · Qué cuenta como solicitud de Operaciones (tabla `surtidos`):
       área Operaciones · folio OPERACIONES · hecha en Operaciones ·
       hecha desde la app de técnicos · servicio / petición para Operaciones.
   · No se le avisa a quien hizo la solicitud.
   · Cada solicitud se avisa una sola vez por navegador.
   · Prueba: en la consola escribe  opsAlertaProbar()
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.opsAlertaSolicitud) return;

  var ROLES_QUE_RECIBEN = ['administrador', 'coordinador'];
  var LS_VISTOS = 'tc_ops_alerta_vistos_v1';
  var VENTANA_MS = 12 * 3600000; // solo avisa solicitudes de las últimas 12 horas
  var AZUL = '#0047FF';

  var vistos = null, cola = [], mostrando = null, iniciado = false, esReceptor = false;

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function yo() { try { return String((window.auth && window.auth.currentUser && window.auth.currentUser.email) || '').toLowerCase().trim(); } catch (e) { return ''; } }

  // ── Solicitudes ya avisadas (en este navegador) ──
  function cargarVistos() {
    var arr = null;
    try { arr = JSON.parse(localStorage.getItem(LS_VISTOS) || 'null'); } catch (e) { arr = null; }
    return Array.isArray(arr) ? new Set(arr.slice(-3000)) : null;
  }
  function guardarVistos() { try { localStorage.setItem(LS_VISTOS, JSON.stringify(Array.from(vistos).slice(-3000))); } catch (e) {} }

  // ── ¿Es una solicitud para Operaciones? ──
  function esDeOperaciones(s) {
    if (!s || s.eliminada || s.estado === 'cancelado') return false;
    var area = String(s.area || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    return area === 'operaciones'
      || String(s.folioPrefijo || '').toUpperCase() === 'OPERACIONES'
      || s.origen === 'operaciones' || s.origen === 'flotilla'
      || s.clasificacion === 'servicio' || s.clasificacion === 'servicio_piezas';
  }
  function deDonde(s) {
    if (s.origen === 'flotilla') return 'App de técnicos';
    if (s.origen === 'ventas' || s.area === 'Ventas') return 'Portal · Ventas';
    if (s.origen === 'operaciones') return 'Portal · Operaciones';
    if (s.origen === 'kiosco') return 'Kiosco';
    return 'Portal';
  }
  function tipoTexto(s) {
    if (s.tipoSolicitud === 'peticion_diagnostico') return 'Petición / diagnóstico';
    if (s.clasificacion === 'servicio' || s.clasificacion === 'servicio_piezas') return 'Servicio por programar';
    if (s.tipo === 'material') return 'Solicitud de material';
    return 'Solicitud';
  }

  // ── ¿La persona actual es administrativo de Operaciones? ──
  function leerMatriz() {
    var desdeCache = function () { try { return JSON.parse(localStorage.getItem('ops_acc_cfg_cache') || 'null'); } catch (e) { return null; } };
    // La matriz vive en Supabase (ops_docs); el mismo puente sirve en el portal y en la app de técnicos.
    if (typeof window.tcOpsCompat !== 'function') return Promise.resolve(desdeCache());
    return window.tcOpsCompat({}).doc('ops_config_permisos/general').get().then(function (snap) {
      return snap && snap.exists ? snap.data() : desdeCache();
    }).catch(function () { return desdeCache(); });
  }
  function revisarReceptor() {
    var c = yo(); if (!c) return Promise.resolve(false);
    return leerMatriz().then(function (cfg) {
      var a = cfg && cfg.usuarios && cfg.usuarios[c];
      if (!a || ROLES_QUE_RECIBEN.indexOf(a.rol) < 0) return false;
      var rol = (cfg.roles && cfg.roles[a.rol]) || {};
      return !(a.soloLectura || rol.soloLectura);
    });
  }

  // ── Sonido ──
  function sonar() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      var ctx = new C(); if (ctx.state === 'suspended') ctx.resume();
      [784, 988, 1319, 988, 1319].forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.18;
        o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        o.start(t); o.stop(t + 0.35);
      });
    } catch (e) {}
  }

  // ── Pantalla azul ──
  var IC = {
    campana: '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    lista: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h6"/></svg>',
    ir: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    atras: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>'
  };
  function css() {
    if (document.getElementById('opsal-css')) return;
    var s = document.createElement('style'); s.id = 'opsal-css';
    s.textContent = [
      '#opsal{position:fixed;inset:0;z-index:2147483000;background:' + AZUL + ';display:flex;align-items:center;justify-content:center;padding:20px;font-family:inherit;animation:opsalIn .2s ease}',
      '@keyframes opsalIn{from{opacity:0}to{opacity:1}}',
      '@keyframes opsalLat{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}',
      '#opsal .c{background:#fff;border-radius:18px;max-width:560px;width:100%;max-height:calc(100vh - 40px);overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.35);padding:28px 26px;text-align:center;color:#0f172a}',
      '#opsal .ico{color:' + AZUL + ';display:inline-flex;animation:opsalLat 1.2s ease-in-out infinite}',
      '#opsal h2{margin:10px 0 4px;font-size:24px;font-weight:800;color:#1D2E73}',
      '#opsal .sub{font-size:14px;color:#475569;margin:0 0 16px;line-height:1.45}',
      '#opsal .folio{display:inline-block;background:#eef2ff;color:#1D2E73;font-weight:800;font-size:15px;border-radius:8px;padding:5px 12px;margin-bottom:12px}',
      '#opsal .urg{display:inline-block;background:#E7402B;color:#fff;font-weight:800;font-size:11px;border-radius:6px;padding:3px 8px;margin-left:6px;vertical-align:2px}',
      '#opsal .b1{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;background:' + AZUL + ';color:#fff;border:none;border-radius:12px;padding:15px;font-size:16px;font-weight:800;cursor:pointer}',
      '#opsal .b2{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#f1f5f9;color:#334155;border:none;border-radius:10px;padding:11px 16px;font-size:13px;font-weight:700;cursor:pointer}',
      '#opsal .fila{display:flex;gap:8px;margin-top:10px}#opsal .fila>*{flex:1}',
      '#opsal .mas{font-size:12px;color:#64748b;margin-top:12px}',
      '#opsal table{width:100%;border-collapse:collapse;text-align:left;font-size:13px;margin:6px 0 14px}',
      '#opsal td{padding:7px 6px;border-bottom:1px solid #e2e8f0;vertical-align:top}#opsal td:first-child{color:#64748b;font-weight:700;width:38%}',
      '#opsal .prods{text-align:left;font-size:13px;background:#f8fafc;border-radius:10px;padding:10px 12px;margin-bottom:14px;max-height:180px;overflow:auto}',
      '#opsal .prods div{padding:3px 0;border-bottom:1px dashed #e2e8f0}'
    ].join('');
    document.head.appendChild(s);
  }
  function caja() {
    var o = document.getElementById('opsal');
    if (!o) { css(); o = document.createElement('div'); o.id = 'opsal'; o.setAttribute('role', 'alertdialog'); o.setAttribute('aria-modal', 'true'); document.body.appendChild(o); }
    return o;
  }
  function quien(s) { return s.solicitante || s.tecnicoNombre || s.vendedor || s.solicitanteEmail || 'Alguien'; }
  function lugar(s) { return s.estacionNombre || s.destino || s.cliente || s.razonSocial || ''; }

  function pintarAviso() {
    var s = mostrando; if (!s) return;
    var o = caja();
    var urgente = String(s.prioridad || '').toLowerCase() === 'urgente';
    o.innerHTML = '<div class="c">'
      + '<div class="ico">' + IC.campana + '</div>'
      + '<h2>Nueva solicitud de Operaciones</h2>'
      + '<div class="folio">' + esc(s.folio || 'Sin folio') + '</div>' + (urgente ? '<span class="urg">URGENTE</span>' : '')
      + '<p class="sub"><b>' + esc(tipoTexto(s)) + '</b> · ' + esc(deDonde(s)) + '<br>'
      + 'La pidió <b>' + esc(quien(s)) + '</b>' + (lugar(s) ? ' para <b>' + esc(lugar(s)) + '</b>' : '') + '</p>'
      + '<button class="b1" id="opsal-ver">' + IC.lista + ' Ver resumen de la solicitud</button>'
      + '<div class="fila"><button class="b2" id="opsal-cerrar">Enterado, cerrar</button></div>'
      + (cola.length ? '<div class="mas">Hay ' + cola.length + ' solicitud' + (cola.length > 1 ? 'es' : '') + ' más esperando</div>' : '')
      + '</div>';
    o.querySelector('#opsal-ver').onclick = pintarResumen;
    o.querySelector('#opsal-cerrar').onclick = siguiente;
  }
  function pintarResumen() {
    var s = mostrando; if (!s) return;
    var o = caja();
    var fecha = s.createdAt ? new Date(s.createdAt).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    var filas = [
      ['Folio', s.folio], ['Tipo', tipoTexto(s)], ['Desde', deDonde(s)], ['La pidió', quien(s)],
      ['Técnico', s.tecnicoNombre && s.tecnicoNombre !== quien(s) ? s.tecnicoNombre : ''],
      ['Cliente / razón social', s.razonSocial || s.cliente], ['Estación / destino', lugar(s)],
      ['PL', s.permiso], ['Dirección', s.direccion || s.destinoDireccion], ['Área', s.area],
      ['Prioridad', s.prioridad], ['Para qué / descripción', s.uso],
      ['Contacto', s.contacto && s.contacto.nombre ? [s.contacto.nombre, s.contacto.telefono, s.contacto.correo].filter(Boolean).join(' · ') : ''],
      ['Fecha', fecha]
    ].filter(function (f) { return f[1]; });
    var prods = (s.productos || []).filter(function (p) { return p && (p.desc || p.clave); });
    o.innerHTML = '<div class="c">'
      + '<h2>Resumen de la solicitud</h2>'
      + '<table>' + filas.map(function (f) { return '<tr><td>' + esc(f[0]) + '</td><td>' + esc(f[1]) + '</td></tr>'; }).join('') + '</table>'
      + (prods.length ? '<div class="prods"><b>Artículos / servicio (' + prods.length + ')</b>' + prods.map(function (p) {
          return '<div>' + esc((p.clave ? p.clave + ' · ' : '') + (p.desc || '')) + (p.cant ? ' — ' + esc(p.cant) + ' ' + esc(p.unidad || '') : '') + (p.espec ? '<br><span style="color:#64748b">' + esc(p.espec) + '</span>' : '') + '</div>';
        }).join('') + '</div>' : '')
      + (typeof window.opsAbrirHerramientas === 'function' ? '<button class="b1" id="opsal-ir">' + IC.ir + ' Abrir en Operaciones</button>' : '')
      + '<div class="fila"><button class="b2" id="opsal-atras">' + IC.atras + ' Regresar</button><button class="b2" id="opsal-cerrar">Enterado, cerrar</button></div>'
      + '</div>';
    if (o.querySelector('#opsal-ir')) o.querySelector('#opsal-ir').onclick = function () {
      var tab = (s.clasificacion === 'servicio' || s.clasificacion === 'servicio_piezas') ? 'calendario' : 'solicitudes';
      siguiente();
      if (typeof window.opsAbrirHerramientas === 'function') window.opsAbrirHerramientas(tab);
    };
    o.querySelector('#opsal-atras').onclick = pintarAviso;
    o.querySelector('#opsal-cerrar').onclick = siguiente;
  }
  function siguiente() {
    mostrando = cola.shift() || null;
    if (mostrando) { pintarAviso(); return; }
    var o = document.getElementById('opsal'); if (o) o.remove();
  }
  function mostrar(s) {
    if (mostrando) { cola.push(s); pintarAviso(); return; }
    mostrando = s; pintarAviso(); sonar();
    if (window.tcNotif) {
      try { window.tcNotif.agregar({ titulo: 'Nueva solicitud de Operaciones', texto: (s.folio || '') + ' · ' + quien(s) + (lugar(s) ? ' · ' + lugar(s) : ''), nivel: 'urgente', modulo: 'Operaciones', ir: { tipo: 'modulo', area: 'Operaciones' } }); } catch (e) {}
    }
  }

  // ── Revisión de solicitudes nuevas ──
  function procesar(lista) {
    if (!esReceptor) return;
    var mias = yo();
    var ops = (lista || []).filter(esDeOperaciones);
    if (vistos === null) { // primera vez en este navegador: no avisar lo que ya existía
      vistos = new Set(ops.map(function (s) { return s.id; })); guardarVistos(); return;
    }
    var nuevas = ops.filter(function (s) {
      return !vistos.has(s.id) && (Date.now() - (s.createdAt || 0)) < VENTANA_MS
        && String(s.solicitanteEmail || '').toLowerCase() !== mias;
    }).sort(function (a, b) { return (a.createdAt || 0) - (b.createdAt || 0); });
    ops.forEach(function (s) { vistos.add(s.id); });
    if (!nuevas.length) { guardarVistos(); return; }
    guardarVistos();
    nuevas.forEach(mostrar);
  }

  function iniciar() {
    if (iniciado) return;
    if (!yo() || typeof window.tcSbSuscribirSurtidos !== 'function') { setTimeout(iniciar, 3000); return; }
    iniciado = true;
    revisarReceptor().then(function (ok) {
      esReceptor = !!ok;
      if (!esReceptor) return;
      vistos = cargarVistos();
      window.tcSbSuscribirSurtidos(procesar, function (e) { console.warn('[ops-alerta] suscripción:', e && e.message); });
    }).catch(function (e) { iniciado = false; console.warn('[ops-alerta]', e && e.message); setTimeout(iniciar, 15000); });
  }

  window.opsAlertaSolicitud = { iniciar: iniciar };
  // Para probar cómo se ve (no guarda nada): opsAlertaProbar()
  window.opsAlertaProbar = function () {
    mostrar({ id: 'prueba', folio: 'OPERACIONES 0000', tipo: 'material', area: 'Operaciones', origen: 'flotilla', prioridad: 'urgente',
      solicitante: 'Técnico de prueba', estacionNombre: 'Estación de prueba', razonSocial: 'Razón social de prueba', uso: 'Material para servicio de prueba',
      productos: [{ clave: 'ABC-1', desc: 'Artículo de prueba', cant: 2, unidad: 'pza' }], createdAt: Date.now() });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(iniciar, 4000); });
  else setTimeout(iniciar, 4000);
})();
