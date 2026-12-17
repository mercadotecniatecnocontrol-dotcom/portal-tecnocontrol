/* ══════════════════════════════════════════════════════════════════════
   fact-solicitudes.js — Solicitudes de cancelación y devolución de facturas
   (17-dic-2026). Se registra en modulos-area.js como pestaña de varios
   departamentos: cualquiera de ellos puede pedir; cada responsable atiende
   su paso desde su propio departamento.

   CANCELACIÓN:  Solicitud del departamento → autoriza Paloma (rol autoriza_cancelacion)
                 → Ingresos/Ale la ejecuta en el SAT (rol ejecuta_ingresos) → Concluida
   DEVOLUCIÓN:   Solicitud del departamento → Nidia o Araceli confirman que la
                 mercancía llegó completa (rol recibe_devolucion) → Ale emite la nota
                 de crédito (rol ejecuta_ingresos) → Concluida
   Cualquier paso puede rechazar con motivo. Todo queda en el historial con
   quién, cuándo, comentario y documentos.  Tabla: fact_solicitudes.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__factSolCargado) return; window.__factSolCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;

    var ROLES = [['autoriza_cancelacion', 'Autoriza cancelaciones (Paloma)'], ['recibe_devolucion', 'Confirma recepción de devoluciones (Nidia, Araceli)'], ['ejecuta_ingresos', 'Ejecuta en Ingresos: cancela en SAT / emite nota de crédito (Ale)']];
    var EMPRESAS = ['HEDMA Tecnocontrol', 'VH Verificación de Hidrocarburos', 'JOMAR Verificaciones', 'Desarrollos y Construcciones Tecno-Control'];
    var MOTIVOS_SAT = [['01', '01 · Comprobante emitido con errores con relación (se sustituye)'], ['02', '02 · Comprobante emitido con errores sin relación'], ['03', '03 · No se llevó a cabo la operación'], ['04', '04 · Operación nominativa relacionada en factura global']];
    var FLUJO = {
      cancelacion: [['Por autorizar', 'autoriza_cancelacion', 'Paloma autoriza'], ['Autorizada', 'ejecuta_ingresos', 'Ingresos cancela en el SAT'], ['Concluida', null, 'Concluida']],
      devolucion: [['Por recibir mercancía', 'recibe_devolucion', 'Almacén confirma la mercancía'], ['Mercancía recibida', 'ejecuta_ingresos', 'Ingresos emite nota de crédito'], ['Concluida', null, 'Concluida']]
    };
    var TONO = { 'Por autorizar': 'warn', 'Por recibir mercancía': 'warn', 'Autorizada': 'info', 'Mercancía recibida': 'info', 'Concluida': 'ok', 'Rechazada': 'bad', 'Cancelada por solicitante': 'gris' };
    var S = { lista: null, err: null, tab: 'pend', q: '', tipo: '', emp: '', area: '' };

    function pasoActual(x) { var f = FLUJO[x.tipo] || []; for (var i = 0; i < f.length; i++) if (f[i][0] === x.estado) return { i: i, rol: f[i][1], txt: f[i][2] }; return null; }
    function meToca(x) { var p = pasoActual(x); return !!(p && p.rol && M.tieneRol(p.rol)); }
    function abierta(x) { return ['Concluida', 'Rechazada', 'Cancelada por solicitante'].indexOf(x.estado) < 0; }

    function cargar() {
      return M.sb().then(function (c) { return c.from('fact_solicitudes').select('*').order('creado_en', { ascending: false }).limit(1000); })
        .then(function (r) { if (r.error) throw r.error; S.lista = r.data || []; S.err = null; })
        .catch(function (e) { S.err = e; S.lista = []; });
    }
    function filtrada() {
      var q = M.norm(S.q);
      return (S.lista || []).filter(function (x) {
        if (S.tab === 'pend' && !(abierta(x) && meToca(x))) return false;
        if (S.tab === 'abiertas' && !abierta(x)) return false;
        if (S.tab === 'mias' && x.solicitante_email !== M.usuario().correo) return false;
        if (S.tab === 'conc' && x.estado !== 'Concluida') return false;
        if (S.tab === 'rech' && ['Rechazada', 'Cancelada por solicitante'].indexOf(x.estado) < 0) return false;
        if (S.tipo && x.tipo !== S.tipo) return false;
        if (S.emp && x.empresa !== S.emp) return false;
        if (S.area && x.departamento !== S.area) return false;
        if (q && M.norm([x.folio, x.cliente, x.factura_folio, x.uuid, x.motivo, x.solicitante_nombre].join(' ')).indexOf(q) < 0) return false;
        return true;
      });
    }

    function pintar(el, ctx) {
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      var L = S.lista || [], ab = L.filter(abierta), mes = M.hoy().slice(0, 7);
      var pend = ab.filter(meToca);
      ctx.contador('fact-sol', pend.length);
      var cont = function (f) { return L.filter(f).length; };
      var conc = L.filter(function (x) { return x.estado === 'Concluida' && x.concluida_en; });
      var prom = conc.length ? Math.round(conc.reduce(function (t, x) { return t + Math.max(0, (new Date(x.concluida_en) - new Date(x.creado_en)) / 36e5); }, 0) / conc.length) : null;
      var kpi = function (t, v, s, tab) { return '<button type="button" class="tcm-kpi" data-tab="' + tab + '"><small>' + t + '</small><b>' + v + '</b><span>' + s + '</span></button>'; };
      var tabs = [['pend', 'Me toca atender', pend.length], ['abiertas', 'Abiertas', ab.length], ['mias', 'Las que pedí', cont(function (x) { return x.solicitante_email === M.usuario().correo; })], ['conc', 'Concluidas', cont(function (x) { return x.estado === 'Concluida'; })], ['rech', 'Rechazadas', cont(function (x) { return x.estado === 'Rechazada' || x.estado === 'Cancelada por solicitante'; })], ['todas', 'Todas', L.length]];
      var l = filtrada();
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Cancelaciones y devoluciones de facturas</h3><p>Pide aquí cancelar una factura o registrar una devolución. Cancelación: autoriza ' + esc(M.nombresRol('autoriza_cancelacion')) + ' y luego Ingresos la cancela en el SAT. Devolución: ' + esc(M.nombresRol('recibe_devolucion')) + ' confirman que la mercancía llegó y luego Ingresos emite la nota de crédito.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-roles title="Quién autoriza cada paso">' + svg(IC.user) + 'Responsables</button><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button><button type="button" class="tcm-b pri" data-nueva>' + svg(IC.mas) + 'Nueva solicitud</button></div></div>' +
        '<div class="tcm-kpis">' + kpi('Por autorizar', cont(function (x) { return x.estado === 'Por autorizar'; }), 'Cancelaciones esperando a Paloma', 'abiertas') + kpi('Por recibir mercancía', cont(function (x) { return x.estado === 'Por recibir mercancía'; }), 'Devoluciones en Almacén', 'abiertas') + kpi('Por ejecutar en Ingresos', cont(function (x) { return x.estado === 'Autorizada' || x.estado === 'Mercancía recibida'; }), 'Listas para cancelar o hacer NC', 'abiertas') + kpi('Concluidas este mes', cont(function (x) { return x.estado === 'Concluida' && String(x.concluida_en || '').slice(0, 7) === mes; }), prom == null ? 'Sin datos de tiempo' : 'Tardan ' + (prom < 48 ? prom + ' h' : Math.round(prom / 24) + ' días') + ' en promedio', 'conc') + '</div>' +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:240px" placeholder="Buscar folio, cliente, factura, UUID…" value="' + esc(S.q) + '" data-q>' +
        '<select class="tcm-se" data-f="tipo"><option value="">Cancelación y devolución</option><option value="cancelacion"' + (S.tipo === 'cancelacion' ? ' selected' : '') + '>Solo cancelaciones</option><option value="devolucion"' + (S.tipo === 'devolucion' ? ' selected' : '') + '>Solo devoluciones</option></select>' +
        '<select class="tcm-se" data-f="emp"><option value="">Todas las empresas</option>' + EMPRESAS.map(function (e) { return '<option' + (S.emp === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</select>' +
        '<select class="tcm-se" data-f="area"><option value="">Todos los departamentos</option>' + Array.from(new Set(L.map(function (x) { return x.departamento; }).filter(Boolean))).sort().map(function (e) { return '<option' + (S.area === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</select></div>' +
        (l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Folio</th><th>Tipo</th><th>Cliente / factura</th><th class="r">Importe</th><th>Pidió</th><th>Estado</th><th>Le toca a</th><th></th></tr></thead><tbody>' +
          l.map(function (x) {
            var p = pasoActual(x), d = M.diasEntre(x.actualizado_en || x.creado_en);
            return '<tr><td><b style="font-family:monospace;color:#1D2E73">' + esc(x.folio) + '</b><small>' + M.fecha(x.creado_en) + '</small></td>' +
              '<td>' + M.badge(x.tipo === 'cancelacion' ? 'Cancelación' : 'Devolución', x.tipo === 'cancelacion' ? 'navy' : 'info') + '</td>' +
              '<td><b>' + esc(x.cliente || '—') + '</b><small>' + esc(x.empresa || '') + ' · Factura ' + esc(x.factura_folio || '—') + '</small></td>' +
              '<td class="r">' + M.money(x.importe) + '</td><td>' + esc(x.solicitante_nombre || x.solicitante_email || '—') + '<small>' + esc(x.departamento || '') + '</small></td>' +
              '<td>' + M.badge(x.estado, TONO[x.estado]) + (abierta(x) && d > 2 ? '<small style="color:#B45309">' + d + ' días sin moverse</small>' : '') + '</td>' +
              '<td>' + (p && p.rol ? esc(M.nombresRol(p.rol)) + (meToca(x) ? ' <b style="color:#E7402B">(tú)</b>' : '') : '—') + '</td>' +
              '<td class="tcm-ac"><button type="button" class="tcm-ib" title="Ver detalle y atender" data-ver="' + x.id + '">' + svg(IC.ver, 15) + '</button></td></tr>';
          }).join('') + '</tbody></table></div>'
          : M.vacio(S.tab === 'pend' ? 'No tienes nada pendiente' : 'Sin solicitudes', S.tab === 'pend' ? 'Cuando una solicitud llegue a tu paso aparecerá aquí y te llegará un aviso.' : 'Usa “Nueva solicitud” para pedir una cancelación o devolución.'));

      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); pintar(el, ctx); }; });
      el.querySelectorAll('[data-f]').forEach(function (s) { s.onchange = function () { S[s.getAttribute('data-f')] = s.value; pintar(el, ctx); }; });
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { S.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { pintar(el, ctx); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelector('[data-nueva]').onclick = function () { nueva(el, ctx); };
      el.querySelector('[data-roles]').onclick = function () { M.editarRoles(ROLES, function () { pintar(el, ctx); }); };
      el.querySelector('[data-csv]').onclick = function () {
        M.csv('cancelaciones_devoluciones', [['Folio', 'Tipo', 'Empresa', 'Cliente', 'Factura', 'UUID', 'Importe', 'Motivo SAT', 'Motivo', 'Departamento', 'Pidió', 'Estado', 'Creada', 'Concluida', 'Acuse / NC']].concat(l.map(function (x) {
          return [x.folio, x.tipo, x.empresa, x.cliente, x.factura_folio, x.uuid, x.importe, x.motivo_sat, x.motivo, x.departamento, x.solicitante_nombre, x.estado, (x.creado_en || '').slice(0, 10), (x.concluida_en || '').slice(0, 10), (x.ejecucion && (x.ejecucion.acuse || x.ejecucion.nc_folio)) || ''];
        })));
      };
      el.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { detalle(b.getAttribute('data-ver'), el, ctx); }; });
    }

    function nueva(el, ctx) {
      var cuerpo =
        '<div class="tcm-grid"><label class="tcm-lb">¿Qué necesitas?<select class="tcm-se" id="fs-tipo"><option value="cancelacion">Cancelar una factura</option><option value="devolucion">Registrar una devolución de mercancía</option></select></label>' +
        '<label class="tcm-lb">Empresa que facturó<select class="tcm-se" id="fs-emp">' + EMPRESAS.map(function (e) { return '<option>' + esc(e) + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Cliente<input class="tcm-in" id="fs-cli" placeholder="Nombre comercial del cliente"></label><label class="tcm-lb">Folio de la factura<input class="tcm-in" id="fs-fol" placeholder="Ej. A-12345"></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">UUID (folio fiscal)<input class="tcm-in" id="fs-uuid" placeholder="Opcional si no lo tienes"></label><label class="tcm-lb">Fecha de la factura<input class="tcm-in" type="date" id="fs-ff"></label><label class="tcm-lb">Importe total<input class="tcm-in" type="number" step="0.01" id="fs-imp"></label></div>' +
        '<div id="fs-cancel"><div class="tcm-grid"><label class="tcm-lb">Motivo SAT<select class="tcm-se" id="fs-msat">' + MOTIVOS_SAT.map(function (m) { return '<option value="' + m[0] + '">' + m[1] + '</option>'; }).join('') + '</select></label><label class="tcm-lb">¿Se vuelve a facturar?<select class="tcm-se" id="fs-refac"><option value="si">Sí, se emite factura nueva</option><option value="no">No</option></select></label></div></div>' +
        '<div id="fs-dev" style="display:none"><label class="tcm-lb">¿Qué se regresa? (artículo y cantidad, uno por renglón)<textarea class="tcm-ta" id="fs-part" placeholder="2 pzas · Manguera 3/4 x 18 ft&#10;1 pza · Pistola OPW 11B"></textarea></label><label class="tcm-lb">¿A qué almacén llega?<input class="tcm-in" id="fs-alm" placeholder="Ej. Almacén Chihuahua"></label></div>' +
        '<label class="tcm-lb">Explica el motivo<textarea class="tcm-ta" id="fs-mot" placeholder="Qué pasó y qué se necesita"></textarea></label>' +
        '<label class="tcm-lb">Documentos de soporte (factura, correo del cliente, fotos…)<input type="file" multiple id="fs-arch" class="tcm-in" style="padding:5px"></label>';
      var ov = M.modal('Nueva solicitud', cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Enviar solicitud</button>');
      var tipo = ov.querySelector('#fs-tipo');
      tipo.onchange = function () { ov.querySelector('#fs-cancel').style.display = tipo.value === 'cancelacion' ? '' : 'none'; ov.querySelector('#fs-dev').style.display = tipo.value === 'devolucion' ? '' : 'none'; };
      ov.querySelector('[data-ok]').onclick = function () {
        var g = function (id) { return (ov.querySelector('#' + id).value || '').trim(); };
        if (!g('fs-cli') || !g('fs-fol') || !g('fs-mot')) { alert('Escribe el cliente, el folio de la factura y el motivo.'); return; }
        if (tipo.value === 'devolucion' && !g('fs-part')) { alert('Escribe qué mercancía se regresa.'); return; }
        var btn = this; btn.disabled = true; btn.textContent = 'Enviando…';
        var u = M.usuario(), files = Array.from(ov.querySelector('#fs-arch').files || []);
        Promise.all(files.map(function (f) { return M.subir(f, 'facturacion'); })).then(function (adj) {
          adj.forEach(function (a) { a.etapa = 'Solicitud'; });
          var est = tipo.value === 'cancelacion' ? 'Por autorizar' : 'Por recibir mercancía';
          var fila = {
            tipo: tipo.value, empresa: g('fs-emp'), cliente: g('fs-cli'), factura_folio: g('fs-fol'), uuid: g('fs-uuid') || null, fecha_factura: g('fs-ff') || null,
            importe: Number(g('fs-imp')) || 0, motivo_sat: tipo.value === 'cancelacion' ? g('fs-msat') : null, refacturar: tipo.value === 'cancelacion' ? g('fs-refac') === 'si' : null,
            partidas: tipo.value === 'devolucion' ? g('fs-part') : null, almacen: tipo.value === 'devolucion' ? g('fs-alm') : null, motivo: g('fs-mot'),
            departamento: ctx.area, solicitante_email: u.correo, solicitante_nombre: u.nombre, estado: est, adjuntos: adj,
            historial: [M.historialItem('Solicitud creada', g('fs-mot'))]
          };
          return M.sb().then(function (c) { return c.from('fact_solicitudes').insert(fila).select().single(); });
        }).then(function (r) {
          if (r.error) throw r.error;
          var x = r.data, p = pasoActual(x);
          M.notificarRol(p.rol, (x.tipo === 'cancelacion' ? 'Cancelación por autorizar: ' : 'Devolución por recibir: ') + x.folio + ' · ' + x.cliente + ' · ' + M.money(x.importe), { tipo: 'fact_solicitud', folio: x.folio, modulo: 'Ingresos' });
          ov.remove(); return cargar();
        }).then(function () { S.tab = 'mias'; pintar(el, ctx); })
          .catch(function (e) { btn.disabled = false; btn.textContent = 'Enviar solicitud'; alert('No se pudo enviar: ' + (e.message || e)); });
      };
    }

    function detalle(id, el, ctx) {
      var x = (S.lista || []).find(function (z) { return String(z.id) === String(id); }); if (!x) return;
      var f = FLUJO[x.tipo], p = pasoActual(x), rech = !abierta(x) && x.estado !== 'Concluida';
      var pasos = [['Solicitud', 1]].concat(f.map(function (s) { return [s[2]]; }));
      var idx = x.estado === 'Concluida' ? pasos.length : (p ? p.i + 1 : 0);
      var steps = '<div class="tcm-steps">' + pasos.map(function (s, i) { return '<div class="' + (rech ? (i === 0 ? 'ok' : '') : i < idx ? 'ok' : i === idx ? 'on' : '') + '">' + esc(s[0]) + '</div>'; }).join('') + '</div>';
      var dl = function (a) { return '<div class="tcm-dl">' + a.filter(function (z) { return z[1] != null && z[1] !== ''; }).map(function (z) { return '<div><small>' + z[0] + '</small><span>' + z[1] + '</span></div>'; }).join('') + '</div>'; };
      var ms = MOTIVOS_SAT.find(function (m) { return m[0] === x.motivo_sat; });
      var datos = dl([['Folio', esc(x.folio)], ['Tipo', x.tipo === 'cancelacion' ? 'Cancelación' : 'Devolución'], ['Estado', M.badge(x.estado, TONO[x.estado])], ['Empresa', esc(x.empresa)], ['Cliente', esc(x.cliente)], ['Factura', esc(x.factura_folio)], ['UUID', esc(x.uuid || '')], ['Fecha factura', x.fecha_factura ? M.fecha(x.fecha_factura) : ''], ['Importe', M.money(x.importe)],
        ['Motivo SAT', ms ? esc(ms[1]) : ''], ['¿Se refactura?', x.refacturar == null ? '' : (x.refacturar ? 'Sí' : 'No')], ['Pidió', esc((x.solicitante_nombre || '') + ' · ' + (x.departamento || ''))], ['Almacén', esc(x.almacen || '')]]) +
        '<div class="tcm-sec">Motivo</div><div class="tcm-muted" style="white-space:pre-wrap;color:#0A1628">' + esc(x.motivo) + '</div>' +
        (x.partidas ? '<div class="tcm-sec">Mercancía que se regresa</div><div style="white-space:pre-wrap;font-size:12.5px">' + esc(x.partidas) + '</div>' : '') +
        (x.recepcion ? '<div class="tcm-sec">Recepción en almacén</div>' + dl([['Recibió', esc(x.recepcion.nombre)], ['Fecha', M.fechaHora(x.recepcion.fecha)], ['¿Llegó completa?', x.recepcion.completa ? 'Sí, completa y en buen estado' : 'Con diferencias'], ['Notas', esc(x.recepcion.notas || '')]]) : '') +
        (x.ejecucion ? '<div class="tcm-sec">Ejecución en Ingresos</div>' + dl([['Atendió', esc(x.ejecucion.nombre)], ['Fecha', M.fechaHora(x.ejecucion.fecha)], ['Acuse de cancelación SAT', esc(x.ejecucion.acuse || '')], ['Nota de crédito', esc(x.ejecucion.nc_folio || '')], ['UUID nota de crédito / factura nueva', esc(x.ejecucion.uuid_nuevo || '')], ['Notas', esc(x.ejecucion.notas || '')]]) : '') +
        '<div class="tcm-sec">Documentos</div>' + M.adjuntosHTML(x.adjuntos) +
        '<div class="tcm-sec">Historial</div>' + M.historialHTML(x.historial);

      var accion = '';
      if (abierta(x) && meToca(x)) {
        var campos = '';
        if (x.estado === 'Por recibir mercancía') campos = '<label class="tcm-lb">¿Llegó la mercancía completa y en buen estado?<select class="tcm-se" id="fa-comp"><option value="si">Sí, completa y en buen estado</option><option value="no">Llegó con diferencias (explica abajo)</option></select></label>';
        if (x.estado === 'Autorizada') campos = '<div class="tcm-grid"><label class="tcm-lb">Acuse / folio de cancelación del SAT<input class="tcm-in" id="fa-acuse"></label><label class="tcm-lb">UUID de la factura que la sustituye<input class="tcm-in" id="fa-uuidn" placeholder="Si se refacturó"></label></div>';
        if (x.estado === 'Mercancía recibida') campos = '<div class="tcm-grid"><label class="tcm-lb">Folio de la nota de crédito<input class="tcm-in" id="fa-nc"></label><label class="tcm-lb">UUID de la nota de crédito<input class="tcm-in" id="fa-uuidn"></label></div>';
        accion = '<div class="tcm-sec" style="color:#E7402B">Te toca: ' + esc(p.txt) + '</div>' + campos +
          '<label class="tcm-lb">Comentario<textarea class="tcm-ta" id="fa-com" placeholder="Opcional al aprobar, obligatorio al rechazar"></textarea></label>' +
          '<label class="tcm-lb">Adjuntar evidencia (acuse, fotos de la mercancía, NC…)<input type="file" multiple id="fa-arch" class="tcm-in" style="padding:5px"></label>';
      }
      var puedeCancelar = abierta(x) && x.solicitante_email === M.usuario().correo && (x.estado === 'Por autorizar' || x.estado === 'Por recibir mercancía');
      var botones = '<button type="button" class="tcm-b" data-x>Cerrar</button>' +
        (puedeCancelar ? '<button type="button" class="tcm-b" data-retirar>Retirar mi solicitud</button>' : '') +
        (accion ? '<button type="button" class="tcm-b red" data-rech>' + svg(IC.no) + 'Rechazar</button><button type="button" class="tcm-b ok" data-apr>' + svg(IC.ok) + (x.estado === 'Por autorizar' ? 'Autorizar' : x.estado === 'Por recibir mercancía' ? 'Confirmar recepción' : 'Marcar como concluida') + '</button>' : '');
      var ov = M.modal(x.folio + ' · ' + (x.tipo === 'cancelacion' ? 'Cancelación' : 'Devolución'), steps + datos + accion, botones, 760);

      function guardar(cambios, hist, aviso) {
        var files = ov.querySelector('#fa-arch') ? Array.from(ov.querySelector('#fa-arch').files || []) : [];
        return Promise.all(files.map(function (f) { return M.subir(f, 'facturacion'); })).then(function (adj) {
          adj.forEach(function (a) { a.etapa = x.estado; });
          cambios.adjuntos = (x.adjuntos || []).concat(adj);
          cambios.historial = (x.historial || []).concat([hist]);
          cambios.actualizado_en = new Date().toISOString();
          return M.sb().then(function (c) { return c.from('fact_solicitudes').update(cambios).eq('id', x.id).select().single(); });
        }).then(function (r) {
          if (r.error) throw r.error; var n = r.data, np = pasoActual(n);
          if (np && np.rol) M.notificarRol(np.rol, aviso || ('Solicitud ' + n.folio + ' lista para ti: ' + np.txt), { tipo: 'fact_solicitud', folio: n.folio, modulo: 'Ingresos' });
          M.notificarA(n.solicitante_email, 'Tu solicitud ' + n.folio + ' ahora está: ' + n.estado, { tipo: 'fact_solicitud', folio: n.folio, modulo: 'Ingresos' });
          ov.remove(); return cargar();
        }).then(function () { pintar(el, ctx); }).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
      }
      var apr = ov.querySelector('[data-apr]');
      if (apr) apr.onclick = function () {
        var com = (ov.querySelector('#fa-com').value || '').trim(), u = M.usuario(), now = new Date().toISOString();
        apr.disabled = true;
        if (x.estado === 'Por autorizar') return guardar({ estado: 'Autorizada', autorizado_por: u.correo, autorizado_en: now }, M.historialItem('Autorizada', com));
        if (x.estado === 'Por recibir mercancía') {
          var comp = ov.querySelector('#fa-comp').value === 'si';
          if (!comp && !com) { apr.disabled = false; alert('Explica en el comentario qué diferencias tuvo la mercancía.'); return; }
          return guardar({ estado: 'Mercancía recibida', recepcion: { correo: u.correo, nombre: u.nombre, fecha: now, completa: comp, notas: com } }, M.historialItem(comp ? 'Mercancía recibida completa' : 'Mercancía recibida con diferencias', com));
        }
        var acuse = ov.querySelector('#fa-acuse'), nc = ov.querySelector('#fa-nc'), un = ov.querySelector('#fa-uuidn');
        if (acuse && !acuse.value.trim()) { apr.disabled = false; alert('Escribe el acuse o folio de cancelación del SAT.'); return; }
        if (nc && !nc.value.trim()) { apr.disabled = false; alert('Escribe el folio de la nota de crédito.'); return; }
        return guardar({ estado: 'Concluida', concluida_en: now, ejecucion: { correo: u.correo, nombre: u.nombre, fecha: now, acuse: acuse ? acuse.value.trim() : null, nc_folio: nc ? nc.value.trim() : null, uuid_nuevo: un ? un.value.trim() : null, notas: com } },
          M.historialItem(x.tipo === 'cancelacion' ? 'Cancelada en el SAT' : 'Nota de crédito emitida', com));
      };
      var re = ov.querySelector('[data-rech]');
      if (re) re.onclick = function () {
        var com = (ov.querySelector('#fa-com').value || '').trim();
        if (!com) { alert('Escribe en el comentario por qué se rechaza.'); return; }
        re.disabled = true; guardar({ estado: 'Rechazada', rechazo: { correo: M.usuario().correo, nombre: M.usuario().nombre, fecha: new Date().toISOString(), motivo: com, en_paso: x.estado } }, M.historialItem('Rechazada en "' + x.estado + '"', com));
      };
      var rt = ov.querySelector('[data-retirar]');
      if (rt) rt.onclick = function () { var m = prompt('¿Por qué retiras la solicitud?'); if (!m) return; guardar({ estado: 'Cancelada por solicitante' }, M.historialItem('Retirada por quien la pidió', m)); };
    }

    window.tcRegistrarModulo({
      id: 'fact-sol', titulo: 'Cancelaciones y devoluciones', orden: 20, icono: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15l6-6M9 9l6 6',
      ayuda: 'Solicitar y dar seguimiento a cancelaciones y devoluciones de facturas',
      areas: ['Ingresos', 'Ventas', 'Cobranza', 'Operaciones', 'Almacén', 'Contraloría', 'Administración'],
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el, ctx); }); },
      contar: function () { return cargar().then(function () { return (S.lista || []).filter(function (x) { return abierta(x) && meToca(x); }).length; }); }
    });
  }
  iniciar();
})();
