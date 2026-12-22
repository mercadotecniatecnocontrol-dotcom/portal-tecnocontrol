/* ══════════════════════════════════════════════════════════════════════
   garantias.js — Garantías de piezas (22-dic-2026). Pestaña de Operaciones,
   Ventas, Compras, Almacén, Contraloría y Administración.

   FLUJO:  Operaciones o Ventas reportan (formato de garantía con datos de la
           factura de Aspel) → Operaciones revisa y firma la autorización
           (rol garantias_autoriza) → Almacén hace el traspaso al almacén de
           Garantía (rol garantias_almacen) → Almacén o Compras (rol
           garantias_compras) la envían al proveedor → el proveedor confirma de
           recibido → responde (nota de crédito, pieza nueva, no procede o pide
           más evidencia a Operaciones) → cierre con su folio de Aspel.
   RUTA:   etapa 'Con Compras' se divide en fases (ver fase()). Sus fechas se
           guardan en recepcion.ruta: {reposicion, envio, recibido, evidencia,
           resultado, cierre}. fecha_seguimiento es la fecha límite de la fase.
   VEN TODO: Martín, Paloma y Cristina Acosta (rol garantias_ver_todo), Compras
           y quien autoriza. Los demás ven las de su departamento.
   Tabla: gar_garantias (gar_garantias.sql). Imprime el FORMATO DE GARANTÍA.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__garCargado) return; window.__garCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;

    var ROLES = [['garantias_autoriza', 'Operaciones: revisa y firma la autorización'], ['garantias_almacen', 'Almacén: traspaso al almacén de Garantía, envío y seguimiento'], ['garantias_compras', 'Compras: envío y seguimiento con el proveedor'], ['garantias_ver_todo', 'Ven todas las garantías (Dirección)']];
    var ESTATUS = ['Por enviar', 'Espera vendedor', 'Espera operativo', 'Espera Martín', 'Espera proveedor', 'Finalizado', 'Vencida', 'No procedió'];
    var TONO_EST = { 'Por enviar': 'navy', 'Finalizado': 'ok', 'Vencida': 'bad', 'No procedió': 'gris', 'Espera proveedor': 'info', 'Espera Martín': 'navy', 'Espera vendedor': 'warn', 'Espera operativo': 'warn' };
    var PROVEEDORES = ['OPW', 'FRANKLIN', 'WAYNE', 'GILBARCO', 'ATM', 'TRIFORCE', 'ARTE DISTRIBUIDORA', 'GLOBAL LIGHT', 'ANABEL', 'PROGAUGE'];
    var CARTERAS = ['Guillermo', 'Daniel', 'Joon', 'Operativo', 'MTY', 'Martin', 'Paloma'];
    var AVISAR_NUEVA = ['p.pinedo@tecnocontrol.com.mx'];
    var S = { lista: null, err: null, tab: 'pend', fase: '', q: '', est: '', prov: '', cart: '' };

    function abierta(x) { return x.etapa !== 'Cerrada'; }
    var DIAS_CONFIRMAR = 3, DIAS_RESPUESTA = 7;
    var FASES = {
      autorizar: { t: 'Por autorizar', q: 'Operaciones', f: 'Falta que Operaciones revise y firme.', tono: 'warn', roles: ['garantias_autoriza'], paso: 1 },
      traspaso: { t: 'Falta el traspaso', q: 'Almacén', f: 'Falta que Almacén pase la pieza al almacén de Garantía.', tono: 'warn', roles: ['garantias_almacen'], paso: 2 },
      enviar: { t: 'En Compras, falta enviarla', q: 'Compras y Almacén', f: 'Todavía no se registra el envío al proveedor.', tono: 'navy', roles: ['garantias_compras', 'garantias_almacen'], paso: 3 },
      confirmar: { t: 'Enviada, falta que confirme', q: 'Proveedor', f: 'Ya se envió. Falta que el proveedor confirme que la recibió.', tono: 'info', roles: ['garantias_compras', 'garantias_almacen'], paso: 4 },
      respuesta: { t: 'En espera de respuesta', q: 'Proveedor', f: 'El proveedor ya la recibió. Falta que responda si procede.', tono: 'info', roles: ['garantias_compras', 'garantias_almacen'], paso: 5 },
      evidencia: { t: 'Falta evidencia', q: 'Operaciones', f: 'El proveedor pidió más evidencia. Falta que Operaciones la suba.', tono: 'warn', roles: ['garantias_autoriza'], paso: 5 },
      reenviar: { t: 'Evidencia lista, falta mandarla', q: 'Compras y Almacén', f: 'Operaciones ya subió la evidencia. Falta mandarla al proveedor.', tono: 'navy', roles: ['garantias_compras', 'garantias_almacen'], paso: 5 },
      cerrar: { t: 'Falta cerrarla', q: 'Compras y Almacén', f: 'El proveedor ya respondió. Falta el movimiento final.', tono: 'warn', roles: ['garantias_compras', 'garantias_almacen'], paso: 6 },
      cerrada: { t: 'Cerrada', q: '', f: '', tono: 'ok', roles: [], paso: 7 }
    };
    function ruta(x) { return (x.recepcion && x.recepcion.ruta) || {}; }
    function fase(x) {
      if (!abierta(x)) return 'cerrada';
      if (x.etapa === 'Por autorizar') return 'autorizar';
      if (x.etapa === 'Por recibir en Almacén') return 'traspaso';
      var u = ruta(x), ev = u.evidencia;
      if (u.resultado) return 'cerrar';
      if (ev && !ev.atendida) return 'evidencia';
      if (ev && !ev.enviada) return 'reenviar';
      return u.recibido ? 'respuesta' : u.envio ? 'confirmar' : 'enviar';
    }
    /* Fecha desde la que está en la fase actual (null si no se registró, p. ej. las importadas) */
    function desde(x) {
      var u = ruta(x), ev = u.evidencia || {}, rec = x.recepcion || {};
      return { autorizar: x.importado ? x.fecha_tramite : x.creado_en, traspaso: x.autorizacion && x.autorizacion.fecha, enviar: rec.fecha, confirmar: u.envio && u.envio.fecha, respuesta: ev.enviada || (u.recibido && u.recibido.fecha), evidencia: ev.pedida, reenviar: ev.atendida, cerrar: u.resultado && u.resultado.fecha }[fase(x)] || null;
    }
    function aFecha(d) { return new Date(String(d).length === 10 ? d + 'T00:00:00' : d); }
    function llevaTxt(x) {
      var d = desde(x); if (!d) return '';
      var a = aFecha(d), h = new Date(); a.setHours(0, 0, 0, 0); h.setHours(0, 0, 0, 0);
      var n = Math.max(0, Math.round((h - a) / 864e5)); return n === 0 ? 'Desde hoy' : 'Lleva ' + n + (n === 1 ? ' día' : ' días');
    }
    function masDias(n, base) { var d = base ? aFecha(base) : new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
    function ligaOk(u) { u = String(u || '').trim(); if (!u) return null; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; try { return new URL(u).href; } catch (e) { return null; } }
    function meToca(x) { return abierta(x) && FASES[fase(x)].roles.some(function (r) { return M.tieneRol(r); }); }
    function estilos() {
      if (document.getElementById('gar-css')) return;
      var s = document.createElement('style'); s.id = 'gar-css';
      s.textContent = '.gar-ruta{display:flex;margin:4px 0 12px}.gar-ruta>div{flex:1;min-width:0;text-align:center;padding:30px 4px 0;position:relative;font-size:11px;color:#64748B}.gar-ruta>div:before{content:"";position:absolute;top:6px;left:50%;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#E2E8F0;z-index:1}.gar-ruta>div:after{content:"";position:absolute;top:13px;left:-50%;width:100%;height:2px;background:#E2E8F0}.gar-ruta>div:first-child:after{display:none}' +
        '.gar-ruta b{display:block;font-size:11.5px;line-height:1.25;color:#64748B}.gar-ruta small{display:block;font-size:10.5px;line-height:1.35;margin-top:2px;overflow-wrap:anywhere}.gar-ruta .ok b{color:#15803D}.gar-ruta .ok:before,.gar-ruta .ok:after{background:#15803D}.gar-ruta .on b{color:#1D2E73}.gar-ruta .on:before{background:#E7402B;box-shadow:0 0 0 5px #FEE2E2}' +
        '.gar-aqui{border:1px solid #C7D2FE;background:#EEF2FF;border-radius:10px;padding:11px 14px;margin-bottom:12px;font-size:13px;color:#0A1628}.gar-aqui b{display:block;font-size:14.5px;color:#1D2E73;margin-bottom:2px}.gar-aqui.mal{border-color:#FECACA;background:#FEF2F2}.gar-aqui.mal b{color:#B91C1C}.gar-aqui a{color:#1D2E73;font-weight:700}' +
        '@media(max-width:700px){.gar-ruta{flex-direction:column}.gar-ruta>div{text-align:left;padding:0 0 14px 30px}.gar-ruta>div:before{top:0;left:0;margin:0}.gar-ruta>div:after{top:-100%;left:7px;width:2px;height:100%}}';
      document.head.appendChild(s);
    }
    function rutaHTML(x) {
      var u = ruta(x), rec = x.recepcion || {}, k = fase(x), F = FASES[k], res = u.resultado || {}, cie = u.cierre || {};
      var nom = function (o) { return o ? (o.nombre || o.correo || '') : ''; };
      var P = [
        ['Reporte', x.fecha_tramite || (x.importado ? null : x.creado_en), x.reportado_nombre],
        ['Operaciones autoriza', x.autorizacion && x.autorizacion.fecha, nom(x.autorizacion)],
        ['Traspaso a Garantía', rec.fecha, nom(rec)],
        ['Enviada al proveedor', u.envio && u.envio.fecha, nom(u.envio)],
        ['Proveedor confirma', u.recibido && u.recibido.fecha, u.recibido && u.recibido.tentativa ? 'Tentativa: ' + M.fecha(u.recibido.tentativa) : ''],
        ['Proveedor responde', res.fecha, res.tipo],
        ['Cierre', cie.fecha || x.cerrada_en, cie.folio]
      ];
      var h = '<div class="gar-ruta">' + P.map(function (p, i) {
        var hecho = k === 'cerrada' ? !!p[1] : i < F.paso;
        return '<div class="' + (hecho ? 'ok' : i === F.paso ? 'on' : '') + '"><b>' + p[0] + '</b><small>' + (p[1] ? M.fecha(p[1]) : hecho ? 'Sin fecha' : '') + (p[2] ? '<br>' + esc(p[2]) : '') + '</small></div>';
      }).join('') + '</div>';
      if (k === 'cerrada') return h;
      var tarde = atrasada(x), lleva = llevaTxt(x), liga = ligaOk(u.envio && u.envio.liga);
      return h + '<div class="gar-aqui' + (tarde ? ' mal' : '') + '"><b>' + esc(F.t) + '</b>' + esc(F.f) + '<br>La tiene: <strong>' + esc(F.q === 'Proveedor' && x.proveedor ? 'Proveedor ' + x.proveedor : F.q) + '</strong>' + (lleva ? ' · ' + lleva : '') +
        (x.fecha_seguimiento ? ' · ' + (tarde ? 'Seguimiento vencido el ' : 'Dar seguimiento el ') + M.fecha(x.fecha_seguimiento) : '') + (liga && u.envio ? ' · <a href="' + esc(liga) + '" target="_blank" rel="noopener noreferrer">Rastrear envío</a>' : '') + '</div>';
    }
    function veTodo(ctx) { return M.esAdmin() || ['garantias_ver_todo', 'garantias_compras', 'garantias_autoriza', 'garantias_almacen'].some(function (r) { return M.tieneRol(r); }) || (ctx && ctx.area === 'Compras'); }
    function atrasada(x) { return abierta(x) && x.fecha_seguimiento && x.fecha_seguimiento < M.hoy(); }

    function cargar() {
      return Promise.all([M.roles(), M.sb().then(function (c) { return c.from('gar_garantias').select('*').order('creado_en', { ascending: false }).limit(2000); })])
        .then(function (r) { if (r[1].error) throw r[1].error; S.lista = r[1].data || []; S.err = null; })
        .catch(function (e) { S.err = e; S.lista = []; });
    }
    function visibles(ctx) {
      if (veTodo(ctx)) return S.lista || [];
      var yo = M.usuario().correo;
      return (S.lista || []).filter(function (x) { return x.reportado_por === yo || x.area_origen === ctx.area; });
    }
    function filtrada(ctx) {
      var q = M.norm(S.q), yo = M.usuario().correo;
      return visibles(ctx).filter(function (x) {
        if (S.tab === 'pend' && !meToca(x)) return false;
        if (S.tab === 'abiertas' && !abierta(x)) return false;
        if (S.tab === 'mias' && x.reportado_por !== yo) return false;
        if (S.tab === 'seg' && !atrasada(x)) return false;
        if (S.tab === 'cerr' && abierta(x)) return false;
        if (S.fase && fase(x) !== S.fase) return false;
        if (S.est && x.estatus !== S.est) return false;
        if (S.prov && x.proveedor !== S.prov) return false;
        if (S.cart && x.vendedor !== S.cart) return false;
        if (q && M.norm([x.folio, x.cliente_nombre, x.factura, x.codigo, x.descripcion, x.serie, x.problema, x.proveedor, x.orden_interna, x.so, (ruta(x).envio || {}).guia, x.folio_os, x.estacion, x.comentarios].join(' ')).indexOf(q) < 0) return false;
        return true;
      });
    }

    /* ───────────── Lista ───────────── */
    function pintar(el, ctx) {
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      var V = visibles(ctx), ab = V.filter(abierta), pend = V.filter(meToca), yo = M.usuario().correo;
      if (ctx.contador) ctx.contador('garantias', pend.length);
      estilos();
      var cont = function (f) { return V.filter(f).length; };
      var kpi = function (t, v, s, tab, fs) { return '<button type="button" class="tcm-kpi" data-tab="' + tab + '" data-fase="' + (fs || '') + '"' + (fs && S.fase === fs ? ' style="border-color:#1D2E73;box-shadow:0 0 0 1px #1D2E73"' : '') + '><small>' + t + '</small><b>' + v + '</b><span>' + s + '</span></button>'; };
      var tabs = [['pend', 'Me toca atender', pend.length], ['abiertas', 'Abiertas', ab.length], ['seg', 'Seguimiento atrasado', cont(atrasada)], ['mias', 'Las que reporté', cont(function (x) { return x.reportado_por === yo; })], ['cerr', 'Cerradas', cont(function (x) { return !abierta(x); })], ['todas', 'Todas', V.length]];
      var l = filtrada(ctx);
      var opts = function (arr, sel, todo) { return '<option value="">' + todo + '</option>' + arr.map(function (e) { return '<option' + (sel === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join(''); };
      var provs = Array.from(new Set(PROVEEDORES.concat(V.map(function (x) { return x.proveedor; }).filter(Boolean)))).sort();
      var carts = Array.from(new Set(CARTERAS.concat(V.map(function (x) { return x.vendedor; }).filter(Boolean))));
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Garantías</h3><p>Operaciones y Ventas reportan la pieza con el formato de garantía. Autoriza: ' + esc(M.nombresRol('garantias_autoriza')) + ' · Traspaso: ' + esc(M.nombresRol('garantias_almacen')) + ' · Proveedor: ' + esc(M.nombresRol('garantias_compras')) + '.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-roles>' + svg(IC.user) + 'Responsables</button><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button><button type="button" class="tcm-b pri" data-nueva>' + svg(IC.mas) + 'Reportar garantía</button></div></div>' +
        '<div class="tcm-kpis">' + ['autorizar', 'traspaso', 'enviar', 'confirmar', 'respuesta', 'evidencia', 'reenviar', 'cerrar'].map(function (k) { var n = cont(function (x) { return fase(x) === k; }); return k === 'reenviar' && !n ? '' : kpi(FASES[k].t, n, 'La tiene: ' + FASES[k].q, 'abiertas', k); }).join('') + kpi('Seguimiento atrasado', cont(atrasada), 'Ya pasó su fecha límite', 'seg') + '</div>' +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:240px" placeholder="Buscar folio, cliente, factura, código, serie, orden…" value="' + esc(S.q) + '" data-q>' +
        '<select class="tcm-se" data-f="fase"><option value="">¿Dónde está? Todas</option>' + Object.keys(FASES).map(function (k) { return '<option value="' + k + '"' + (S.fase === k ? ' selected' : '') + '>' + esc(FASES[k].t) + '</option>'; }).join('') + '</select>' +
        '<select class="tcm-se" data-f="est">' + opts(ESTATUS, S.est, 'Todos los estatus') + '</select>' +
        '<select class="tcm-se" data-f="prov">' + opts(provs, S.prov, 'Todos los proveedores') + '</select>' +
        '<select class="tcm-se" data-f="cart">' + opts(carts, S.cart, 'Todas las carteras') + '</select></div>' +
        (l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Folio</th><th>Cliente / factura</th><th>Pieza</th><th>Falla</th><th>¿Dónde está?</th><th>Estatus</th><th>Seguimiento</th><th>Proveedor</th><th></th></tr></thead><tbody>' +
          l.map(function (x) {
            return '<tr><td><b style="font-family:monospace;color:#1D2E73">' + esc(x.folio || '—') + '</b><small>' + M.fecha(x.fecha_tramite || x.creado_en) + ' · ' + esc(x.vendedor || x.area_origen || '') + '</small></td>' +
              '<td><b>' + esc(x.cliente_nombre || '—') + '</b><small>Factura ' + esc(x.factura || '—') + (x.folio_os ? ' · O.S. ' + esc(x.folio_os) : '') + '</small></td>' +
              '<td><b style="font-family:monospace">' + esc(x.codigo || '—') + '</b><small>' + esc((x.descripcion || '') + (x.serie ? ' · Serie ' + x.serie : '')) + '</small></td>' +
              '<td style="max-width:230px"><small style="color:#0A1628">' + esc(String(x.problema || '').slice(0, 110)) + '</small></td>' +
              '<td>' + M.badge(FASES[fase(x)].t, FASES[fase(x)].tono) + (abierta(x) ? '<small>' + esc([FASES[fase(x)].q, llevaTxt(x)].filter(Boolean).join(' · ')) + '</small>' : '') + (meToca(x) ? '<small style="color:#E7402B;font-weight:700">Te toca</small>' : '') + '</td>' +
              '<td>' + M.badge(x.estatus, TONO_EST[x.estatus]) + (x.reintentar ? '<small style="color:#B45309">Reintentar</small>' : '') + '</td>' +
              '<td>' + (x.fecha_seguimiento ? '<span style="' + (atrasada(x) ? 'color:#B91C1C;font-weight:700' : '') + '">' + M.fecha(x.fecha_seguimiento) + '</span>' : '—') + '</td>' +
              '<td>' + esc(x.proveedor || '—') + '<small>' + esc(x.orden_interna || '') + '</small></td>' +
              '<td class="tcm-ac"><button type="button" class="tcm-ib" title="Ver y atender" data-ver="' + x.id + '">' + svg(IC.ver, 15) + '</button><button type="button" class="tcm-ib" title="Imprimir formato de garantía" data-imp="' + x.id + '">' + svg(IC.bajar, 15) + '</button></td></tr>';
          }).join('') + '</tbody></table></div>'
          : M.vacio(S.tab === 'pend' ? 'No tienes garantías pendientes' : 'Sin garantías', S.tab === 'pend' ? 'Cuando una garantía llegue a tu paso aparecerá aquí y te llegará un aviso.' : 'Usa “Reportar garantía” para levantar una.'));

      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); S.fase = b.getAttribute('data-fase') || ''; pintar(el, ctx); }; });
      el.querySelectorAll('[data-f]').forEach(function (s) { s.onchange = function () { S[s.getAttribute('data-f')] = s.value; pintar(el, ctx); }; });
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { S.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { pintar(el, ctx); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelector('[data-nueva]').onclick = function () { formulario(null, el, ctx); };
      el.querySelector('[data-roles]').onclick = function () { M.editarRoles(ROLES, function () { pintar(el, ctx); }); };
      el.querySelector('[data-csv]').onclick = function () {
        M.csv('garantias', [['Folio', 'Cartera', 'Departamento', 'FECHA FORMATO', 'FACTURA TECNO', 'Cliente', 'CODIGO', 'Descripción', 'SERIE', 'FALLA', 'Etapa', 'ESTATUS', 'FECHA SEGUIMIENTO', 'COMENTARIOS', 'FECHA GARANTIA', 'PROVEEDOR', 'ORDEN', 'S.O.', 'FACTURA PROVEEDOR', 'FECHA FACTURA', 'Reintentar', 'O.S.', 'Técnico', '¿DÓNDE ESTÁ?', 'ENVIADO A PROVEEDOR', 'GUÍA', 'RECIBIDO POR PROVEEDOR', 'FECHA TENTATIVA', 'RESPUESTA', 'FECHA RESPUESTA', 'FOLIO DE CIERRE', 'REPOSICIÓN AL CLIENTE']].concat(l.map(function (x) {
          var u = ruta(x), en = u.envio || {}, rb = u.recibido || {}, rs = u.resultado || {};
          return [x.folio, x.vendedor, x.area_origen, x.fecha_tramite, x.factura, x.cliente_nombre, x.codigo, x.descripcion, x.serie, x.problema, x.etapa, x.estatus, x.fecha_seguimiento, x.comentarios, x.fecha_garantia, x.proveedor, x.orden_interna, x.so, x.factura_proveedor, x.fecha_factura_proveedor, x.reintentar ? 'REINTENTAR' : '', x.folio_os, x.tecnico_nombre, FASES[fase(x)].t, en.fecha, en.guia, rb.fecha, rb.tentativa, rs.tipo, rs.fecha, (u.cierre || {}).folio, (u.reposicion || {}).fecha];
        })));
      };
      el.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { detalle(b.getAttribute('data-ver'), el, ctx); }; });
      el.querySelectorAll('[data-imp]').forEach(function (b) { b.onclick = function () { imprimir(buscar(b.getAttribute('data-imp'))); }; });
    }
    function buscar(id) { return (S.lista || []).find(function (z) { return String(z.id) === String(id); }); }

    /* ───────────── Aspel: datos de la factura ───────────── */
    function claveDoc(t) {
      t = String(t || '').toUpperCase().replace(/\s+/g, '');
      var m = t.match(/^([A-Z]+)-?0*(\d+)$/); if (m) return m[1] + ('0000000000' + m[2]).slice(-10);
      if (/^\d+$/.test(t)) return 'CHH' + ('0000000000' + t.replace(/^0+/, '')).slice(-10);
      return t;
    }
    function partidasXml(xml) {
      try {
        var d = new DOMParser().parseFromString(xml, 'text/xml'), out = [];
        Array.prototype.forEach.call(d.getElementsByTagName('*'), function (n) {
          if (n.localName === 'Concepto') out.push({ clave: n.getAttribute('NoIdentificacion') || '', descripcion: n.getAttribute('Descripcion') || '', cantidad: Number(n.getAttribute('Cantidad') || 1) });
        });
        return out;
      } catch (e) { return []; }
    }
    function datosFactura(txt) {
      var cve = claveDoc(txt), c;
      return M.sb().then(function (cli) { c = cli; return c.from('aspel_documentos').select('*').eq('cve_doc', cve).in('tip_doc', ['F', 'R']).limit(2); }).then(function (r) {
        var doc = (r.data || []).find(function (d) { return d.tip_doc === 'F'; }) || (r.data || [])[0];
        var remCve = doc ? (doc.tip_doc === 'R' ? doc.cve_doc : (doc.tip_doc_ant === 'R' ? doc.doc_ant : null)) : cve;
        return Promise.all([
          doc ? c.from('aspel_clientes').select('*').eq('empresa', doc.empresa).eq('clave', doc.cve_clpv).maybeSingle() : Promise.resolve({}),
          remCve ? c.from('aspel_remisiones').select('*').eq('cve_doc', remCve).maybeSingle() : Promise.resolve({}),
          doc && doc.tip_doc === 'F' ? c.from('cob_cfdi').select('xml').eq('cve_doc', doc.cve_doc).maybeSingle() : Promise.resolve({})
        ]).then(function (z) {
          var cl = z[0].data || {}, rem = z[1].data || null, x = z[2].data || null;
          if (!doc && !rem) return null;
          var part = rem && Array.isArray(rem.partidas) && rem.partidas.length ? rem.partidas : (x && x.xml ? partidasXml(x.xml) : []);
          return {
            factura: doc ? doc.cve_doc : rem.cve_doc, fecha_factura: (doc ? doc.fecha_doc : rem.fecha_doc) || null,
            cliente_clave: doc ? doc.cve_clpv : rem.cliente_clave, cliente_nombre: cl.nombre_comercial || cl.nombre || (rem && rem.cliente_nombre) || '',
            telefono: cl.telefono || (rem && rem.cliente_telefono) || '', ciudad: [cl.municipio, cl.estado].filter(Boolean).join(', '), correo: cl.correo || '',
            partidas: part.map(function (p) { return { clave: p.clave || p.cve_art || '', descripcion: p.descripcion || p.descr || '', cantidad: Number(p.cantidad || p.cant || 1) }; })
          };
        });
      });
    }

    /* ───────────── Firma en pantalla ───────────── */
    function firmaHTML(id, titulo) {
      return '<label class="tcm-lb">' + esc(titulo) + '<canvas id="' + id + '" width="560" height="130" style="width:100%;max-width:560px;height:130px;border:1.5px dashed #94A3B8;border-radius:10px;background:#fff;touch-action:none;cursor:crosshair"></canvas>' +
        '<button type="button" class="tcm-b" style="margin-top:6px;align-self:flex-start" data-limpia="' + id + '">Borrar firma</button></label>';
    }
    function activarFirma(ov, id) {
      var cv = ov.querySelector('#' + id); if (!cv) return function () { return null; };
      var g = cv.getContext('2d'), dib = false, usada = false;
      g.lineWidth = 2.4; g.lineCap = 'round'; g.strokeStyle = '#0A1628';
      var pos = function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
      cv.onpointerdown = function (e) { dib = true; usada = true; cv.setPointerCapture(e.pointerId); var p = pos(e); g.beginPath(); g.moveTo(p[0], p[1]); };
      cv.onpointermove = function (e) { if (!dib) return; var p = pos(e); g.lineTo(p[0], p[1]); g.stroke(); };
      cv.onpointerup = cv.onpointercancel = function () { dib = false; };
      var b = ov.querySelector('[data-limpia="' + id + '"]'); if (b) b.onclick = function () { g.clearRect(0, 0, cv.width, cv.height); usada = false; };
      return function () { return usada ? cv.toDataURL('image/png') : null; };
    }

    /* ───────────── Reportar / editar ───────────── */
    function formulario(x, el, ctx) {
      var nuevo = !x; x = x || { fecha_tramite: M.hoy(), cantidad: 1, area_origen: ctx.area };
      var v = function (k) { return esc(x[k] == null ? '' : x[k]); };
      var inp = function (k, t, ph, tipo) { return '<label class="tcm-lb">' + t + '<input class="tcm-in" data-k="' + k + '"' + (tipo ? ' type="' + tipo + '"' : '') + ' value="' + v(k) + '" placeholder="' + esc(ph || '') + '"></label>'; };
      var ta = function (k, t, ph) { return '<label class="tcm-lb">' + t + '<textarea class="tcm-ta" data-k="' + k + '" placeholder="' + esc(ph || '') + '">' + v(k) + '</textarea></label>'; };
      var cuerpo =
        '<div class="tcm-note" style="margin-bottom:10px">Escribe la factura de Aspel y presiona <b>Buscar</b>: se llenan el cliente, teléfono, ciudad, correo, fecha y las piezas de esa factura.</div>' +
        '<div class="tcm-grid"><label class="tcm-lb">No. de factura de compra del producto<span style="display:flex;gap:6px"><input class="tcm-in" data-k="factura" value="' + v('factura') + '" placeholder="Ej. CHH 9958" style="flex:1"><button type="button" class="tcm-b pri" data-buscar>Buscar</button></span></label>' +
        inp('fecha_factura', 'Fecha de la factura', '', 'date') + inp('fecha_tramite', 'Fecha de trámite', '', 'date') + '</div>' +
        '<div id="gar-part"></div>' +
        '<div class="tcm-sec">Cliente</div><div class="tcm-grid">' + inp('cliente_clave', 'No. cliente') + inp('cliente_nombre', 'Nombre del cliente') + inp('telefono', 'Teléfono') + '</div>' +
        '<div class="tcm-grid">' + inp('ciudad', 'Ciudad') + inp('correo', 'E-mail') + inp('estacion', 'Estación', 'Nombre de la estación') + '</div>' +
        '<div class="tcm-sec">Pieza</div><div class="tcm-grid">' + inp('codigo', 'Código o número de parte') + inp('descripcion', 'Descripción') + inp('serie', 'Número de serie') + inp('cantidad', 'Cantidad', '', 'number') + '</div>' +
        ta('problema', 'Describe el problema de la pieza defectuosa detalladamente', 'Qué falla, desde cuándo, cómo se detectó') +
        ta('accion_correctiva', 'Acción correctiva (si procede)', 'Qué se hizo en sitio') +
        '<div class="tcm-sec">Técnico que realizó el servicio</div><div class="tcm-grid">' + inp('tecnico_nombre', 'Nombre') + inp('tecnico_certificado', 'Certificado No.') + inp('tecnico_telefono', 'Teléfono') + '</div>' +
        '<div class="tcm-grid">' + inp('tecnico_direccion', 'Dirección') + inp('fecha_servicio', 'Fecha del servicio', '', 'date') + inp('folio_os', 'Folio / O.S. de Operaciones', 'Ej. CHH 4706 o folio del cliente') + '</div>' +
        (nuevo ? firmaHTML('gar-ft', 'Firma del técnico (opcional, se puede firmar en papel)') : '') +
        '<div class="tcm-sec">Exclusivo trámite de piezas Gilbarco</div><div class="tcm-grid">' + inp('gil_puesta_marcha', 'Formato de puesta en marcha No.') + inp('gil_serie_unidad', 'Número de serie de la unidad') + inp('gil_modelo', 'Modelo de la unidad') + '</div>' +
        '<div class="tcm-sec">Control interno</div><div class="tcm-grid"><label class="tcm-lb">Cartera / responsable<input class="tcm-in" data-k="vendedor" list="gar-carts" value="' + v('vendedor') + '" placeholder="Vendedor o Operativo"></label><datalist id="gar-carts">' + CARTERAS.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</datalist>' +
        '<label class="tcm-lb">Proveedor de la pieza<input class="tcm-in" data-k="proveedor" list="gar-provs" value="' + v('proveedor') + '"></label><datalist id="gar-provs">' + PROVEEDORES.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</datalist>' +
        inp('plaza', 'Plaza', 'Chihuahua, Juárez, Parral, Monterrey') + '</div>' +
        (nuevo ? '<label class="tcm-lb">Fotos y documentos (pieza, etiqueta de serie, factura, O.S.)<input type="file" multiple id="gar-arch" class="tcm-in" style="padding:5px"></label>' : '');
      var ov = M.modal(nuevo ? 'Reportar garantía' : 'Editar ' + (x.folio || 'garantía'), cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>' + (nuevo ? 'Enviar a autorización' : 'Guardar cambios') + '</button>', 860);
      var firma = activarFirma(ov, 'gar-ft');
      var set = function (k, val) { var i = ov.querySelector('[data-k="' + k + '"]'); if (i && val != null && val !== '') i.value = val; };
      ov.querySelector('[data-buscar]').onclick = function () {
        var b = this, t = ov.querySelector('[data-k="factura"]').value; if (!t.trim()) { alert('Escribe el número de factura.'); return; }
        b.disabled = true; b.textContent = 'Buscando…';
        datosFactura(t).then(function (d) {
          b.disabled = false; b.textContent = 'Buscar';
          var box = ov.querySelector('#gar-part');
          if (!d) { box.innerHTML = '<div class="tcm-err" style="margin:6px 0">No encontré ' + esc(claveDoc(t)) + ' en Aspel. Revisa el número o llena los datos a mano.</div>'; return; }
          ['factura', 'fecha_factura', 'cliente_clave', 'cliente_nombre', 'telefono', 'ciudad', 'correo'].forEach(function (k) { set(k, d[k]); });
          box.innerHTML = d.partidas.length ? '<div class="tcm-sec">Piezas de la factura · toca la que va a garantía</div><div class="tcm-docs">' + d.partidas.map(function (p, i) { return '<button type="button" class="tcm-doc" data-p="' + i + '"><b style="font-family:monospace">' + esc(p.clave) + '</b><span>' + esc(p.descripcion) + '</span><em>' + p.cantidad + '</em></button>'; }).join('') + '</div>' : '<div class="tcm-muted">La factura no trae piezas registradas; escribe la pieza abajo.</div>';
          box.querySelectorAll('[data-p]').forEach(function (bt) { bt.onclick = function () { var p = d.partidas[+bt.getAttribute('data-p')]; set('codigo', p.clave); set('descripcion', p.descripcion); box.querySelectorAll('[data-p]').forEach(function (o) { o.style.outline = ''; }); bt.style.outline = '2px solid #1D2E73'; }; });
        }).catch(function (e) { b.disabled = false; b.textContent = 'Buscar'; alert('No pude consultar Aspel: ' + (e.message || e)); });
      };
      ov.querySelector('[data-ok]').onclick = function () {
        var fila = {};
        ov.querySelectorAll('[data-k]').forEach(function (i) { var val = (i.value || '').trim(); fila[i.getAttribute('data-k')] = val === '' ? null : val; });
        fila.cantidad = Number(fila.cantidad) || 1;
        if (!fila.codigo && !fila.descripcion) { alert('Escribe el código o la descripción de la pieza.'); return; }
        if (!fila.problema) { alert('Describe el problema de la pieza.'); return; }
        var btn = this; btn.disabled = true; btn.textContent = 'Guardando…';
        var u = M.usuario(), files = nuevo ? Array.from(ov.querySelector('#gar-arch').files || []) : [];
        Promise.all(files.map(function (f) { return M.subir(f, 'garantias'); })).then(function (adj) {
          adj.forEach(function (a) { a.etapa = 'Reporte'; });
          return M.sb().then(function (c) {
            if (nuevo) {
              Object.assign(fila, { area_origen: ctx.area, reportado_por: u.correo, reportado_nombre: u.nombre, etapa: 'Por autorizar', estatus: 'Espera operativo', firma_tecnico: firma(), adjuntos: adj, historial: [M.historialItem('Garantía reportada', fila.problema)] });
              return c.from('gar_garantias').insert(fila).select().single();
            }
            fila.actualizado_en = new Date().toISOString(); fila.historial = (x.historial || []).concat([M.historialItem('Datos editados')]);
            return c.from('gar_garantias').update(fila).eq('id', x.id).select().single();
          });
        }).then(function (r) {
          if (r.error) throw r.error; var n = r.data;
          if (nuevo) {
            M.notificarRol('garantias_autoriza', 'Garantía por autorizar ' + n.folio + ': ' + (n.codigo || n.descripcion || '') + ' · ' + (n.cliente_nombre || ''), { tipo: 'garantia', folio: n.folio, modulo: 'Operaciones' });
            AVISAR_NUEVA.forEach(function (p) { M.notificarA(p, 'Nueva garantía ' + n.folio + ' reportada por ' + (u.nombre || u.correo), { tipo: 'garantia', folio: n.folio, modulo: 'Operaciones' }); });
          }
          ov.remove(); return cargar().then(function () { if (nuevo) S.tab = 'mias'; pintar(el, ctx); if (nuevo) detalle(n.id, el, ctx); });
        }).catch(function (e) { btn.disabled = false; btn.textContent = nuevo ? 'Enviar a autorización' : 'Guardar cambios'; alert('No se guardó: ' + (e.message || e)); });
      };
    }

    /* ───────────── Detalle y pasos ───────────── */
    function detalle(id, el, ctx) {
      var x = buscar(id); if (!x) return;
      estilos();
      var k = fase(x), u = ruta(x), en = u.envio || {}, rb = u.recibido || {}, ev = u.evidencia || {}, rs = u.resultado || {}, ci = u.cierre || {}, rp = u.reposicion || {};
      var steps = rutaHTML(x);
      var dl = function (a) { return '<div class="tcm-dl">' + a.filter(function (z) { return z[1] != null && z[1] !== ''; }).map(function (z) { return '<div><small>' + z[0] + '</small><span>' + z[1] + '</span></div>'; }).join('') + '</div>'; };
      var cuerpo =
        dl([['Folio', esc(x.folio)], ['¿Dónde está?', M.badge(FASES[k].t, FASES[k].tono)], ['Estatus', M.badge(x.estatus, TONO_EST[x.estatus])], ['Fecha de trámite', M.fecha(x.fecha_tramite)], ['Reportó', esc((x.reportado_nombre || x.reportado_por || (x.importado ? 'Importada del Excel' : '')) + (x.area_origen ? ' · ' + x.area_origen : ''))], ['Cartera', esc(x.vendedor || '')]]) +
        '<div class="tcm-sec">Cliente y factura</div>' + dl([['Cliente', esc((x.cliente_clave ? x.cliente_clave + ' · ' : '') + (x.cliente_nombre || ''))], ['Teléfono', esc(x.telefono || '')], ['Ciudad', esc(x.ciudad || '')], ['E-mail', esc(x.correo || '')], ['Factura', esc(x.factura || '')], ['Fecha factura', x.fecha_factura ? M.fecha(x.fecha_factura) : ''], ['Estación', esc(x.estacion || '')], ['Folio / O.S.', esc(x.folio_os || '')]]) +
        '<div class="tcm-sec">Pieza</div>' + dl([['Código', '<b style="font-family:monospace">' + esc(x.codigo || '') + '</b>'], ['Descripción', esc(x.descripcion || '')], ['Serie', esc(x.serie || '')], ['Cantidad', esc(x.cantidad || '')]]) +
        '<div class="tcm-muted" style="white-space:pre-wrap;color:#0A1628;margin:4px 0"><b>Problema:</b> ' + esc(x.problema || '—') + (x.accion_correctiva ? '\n<b>Acción correctiva:</b> ' + esc(x.accion_correctiva) : '') + '</div>' +
        (x.tecnico_nombre ? '<div class="tcm-sec">Técnico</div>' + dl([['Nombre', esc(x.tecnico_nombre)], ['Certificado', esc(x.tecnico_certificado || '')], ['Teléfono', esc(x.tecnico_telefono || '')], ['Fecha del servicio', x.fecha_servicio ? M.fecha(x.fecha_servicio) : '']]) : '') +
        (x.autorizacion ? '<div class="tcm-sec">Autorización de Operaciones</div>' + dl([['Autorizó', esc(x.autorizacion.nombre || x.autorizacion.correo)], ['Fecha', M.fechaHora(x.autorizacion.fecha)], ['Firma', x.autorizacion.firma ? '<img src="' + x.autorizacion.firma + '" style="height:46px">' : '']]) : '') +
        (x.recepcion && x.recepcion.fecha ? '<div class="tcm-sec">Traspaso al almacén de Garantía</div>' + dl([['Folio del traspaso', esc(x.recepcion.traspaso || '')], ['Lo hizo', esc(x.recepcion.nombre || x.recepcion.correo)], ['Fecha', M.fechaHora(x.recepcion.fecha)], ['Notas', esc(x.recepcion.notas || '')]]) : '') +
        (rp.fecha ? '<div class="tcm-sec">Reposición al cliente</div>' + dl([['Entregada', M.fecha(rp.fecha)], ['Remisión o factura', esc(rp.folio || '')], ['Registró', esc(rp.nombre || '')]]) : '') +
        '<div class="tcm-sec">Seguimiento con proveedor</div>' + dl([['Proveedor', esc(x.proveedor || '')], ['Enviada', en.fecha ? M.fecha(en.fecha) + ' · ' + esc(en.medio || '') : ''], ['Guía', esc(en.guia || '')], ['Rastreo', ligaOk(en.liga) ? '<a href="' + esc(ligaOk(en.liga)) + '" target="_blank" rel="noopener noreferrer">Abrir liga de rastreo</a>' : ''], ['Confirmó de recibido', rb.fecha ? M.fecha(rb.fecha) : ''], ['Va a mandar', esc(rb.espera || '')], ['Fecha tentativa', rb.tentativa ? M.fecha(rb.tentativa) : ''], ['Evidencia que pidió', esc(ev.detalle || '')], ['Respuesta', rs.tipo ? esc(rs.tipo) + ' · ' + M.fecha(rs.fecha) : ''], ['No. de nota de crédito o documento', esc(rs.folio || '')], ['Detalle de la respuesta', esc(rs.detalle || '')], ['Cierre', ci.fecha ? esc(ci.accion || '') + ' · ' + M.fecha(ci.fecha) : ''], ['Folio de cierre', esc(ci.folio || '')], ['Orden', esc(x.orden_interna || '')], ['S.O.', esc(x.so || '')], ['Factura proveedor', esc(x.factura_proveedor || '')], ['Fecha factura proveedor', x.fecha_factura_proveedor ? M.fecha(x.fecha_factura_proveedor) : ''], ['Fecha garantía', x.fecha_garantia ? M.fecha(x.fecha_garantia) : ''], ['Próximo seguimiento', x.fecha_seguimiento ? M.fecha(x.fecha_seguimiento) : ''], ['Comentarios', esc(x.comentarios || '')], ['Observaciones', esc(x.observaciones || '')]]) +
        '<div class="tcm-sec">Documentos</div>' + M.adjuntosHTML(x.adjuntos) + '<div class="tcm-sec">Historial</div>' + M.historialHTML(x.historial);

      var accion = '', toca = meToca(x), esCompras = M.tieneRol('garantias_compras') || M.tieneRol('garantias_almacen');
      if (toca && x.etapa === 'Por autorizar') accion = '<div class="tcm-sec" style="color:#E7402B">Te toca: revisar y autorizar</div>' + firmaHTML('gar-fa', 'Tu firma de autorización') + '<label class="tcm-lb">Comentario<textarea class="tcm-ta" id="ga-com" placeholder="Opcional al autorizar, obligatorio si no procede"></textarea></label>';
      if (toca && x.etapa === 'Por recibir en Almacén') accion = '<div class="tcm-sec" style="color:#E7402B">Te toca: hacer el traspaso al almacén de Garantía</div><label style="display:flex;gap:8px;align-items:center;font-size:13px;margin:4px 0 10px"><input type="checkbox" id="gt-fmt"> Ya tengo el formato de garantía y la pieza dañada</label><div class="tcm-grid"><label class="tcm-lb">Folio del traspaso en Aspel<input class="tcm-in" id="gt-fol"></label></div><label class="tcm-lb">Notas<textarea class="tcm-ta" id="ga-com" placeholder="Estado de la pieza, caja, etiqueta con el folio…"></textarea></label>';
      if ((toca || esCompras) && x.etapa === 'Con Compras' || (esCompras && x.etapa === 'Cerrada')) {
        var o = function (arr, sel) { return arr.map(function (e) { return '<option' + (sel === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join(''); };
        var EST = x.etapa === 'Cerrada' ? ESTATUS : ESTATUS.filter(function (e) { return e !== 'Finalizado' && e !== 'No procedió'; });
        accion = pasoHTML(x, k) + '<details' + (x.etapa === 'Cerrada' ? ' open' : '') + ' style="margin:12px 0"><summary style="cursor:pointer;font-weight:700;font-size:13px;color:#1D2E73">' + (x.etapa === 'Cerrada' ? 'Corregir o reabrir' : 'Otros datos: estatus, próximo seguimiento, orden y comentarios') + '</summary>' +
          '<div class="tcm-grid"><label class="tcm-lb">Estatus<select class="tcm-se" id="gs-est">' + o(EST, x.estatus) + '</select></label><label class="tcm-lb">Próximo seguimiento<input class="tcm-in" type="date" id="gs-fs" value="' + esc(x.fecha_seguimiento || '') + '"></label><label class="tcm-lb">Proveedor<input class="tcm-in" id="gs-prov" list="gar-provs2" value="' + esc(x.proveedor || '') + '"></label><datalist id="gar-provs2">' + PROVEEDORES.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</datalist></div>' +
          '<div class="tcm-grid"><label class="tcm-lb">Orden (INT)<input class="tcm-in" id="gs-ord" value="' + esc(x.orden_interna || '') + '"></label><label class="tcm-lb">S.O. del proveedor<input class="tcm-in" id="gs-so" value="' + esc(x.so || '') + '"></label><label class="tcm-lb">Factura del proveedor<input class="tcm-in" id="gs-fp" value="' + esc(x.factura_proveedor || '') + '"></label></div>' +
          '<div class="tcm-grid"><label class="tcm-lb">Fecha factura proveedor<input class="tcm-in" type="date" id="gs-ffp" value="' + esc(x.fecha_factura_proveedor || '') + '"></label><label class="tcm-lb">Fecha garantía<input class="tcm-in" type="date" id="gs-fg" value="' + esc(x.fecha_garantia || '') + '"></label><label class="tcm-lb">¿Reintentar?<select class="tcm-se" id="gs-re"><option value="no">No</option><option value="si"' + (x.reintentar ? ' selected' : '') + '>Sí, REINTENTAR</option></select></label></div>' +
          '<label class="tcm-lb">Comentarios (ej. NC 1163937, respuesta del proveedor)<textarea class="tcm-ta" id="gs-com">' + esc(x.comentarios || '') + '</textarea></label><button type="button" class="tcm-b" data-seg>Guardar estos datos</button></details>';
      } else if (toca && k === 'evidencia') accion = pasoHTML(x, k);
      var puedeRep = !rp.fecha && abierta(x) && x.etapa !== 'Por autorizar' && (esCompras || M.tieneRol('garantias_autoriza') || x.reportado_por === M.usuario().correo || ctx.area === 'Ventas');
      if (puedeRep) accion += '<details style="margin:12px 0"><summary style="cursor:pointer;font-weight:700;font-size:13px;color:#1D2E73">Registrar la pieza nueva que se le entregó al cliente</summary><div class="tcm-grid"><label class="tcm-lb">Fecha de entrega<input class="tcm-in" type="date" id="gr-fe" value="' + M.hoy() + '"></label><label class="tcm-lb">Remisión o factura<input class="tcm-in" id="gr-fo"></label></div><button type="button" class="tcm-b" data-rep>Guardar entrega al cliente</button></details>';
      if (accion) accion += '<label class="tcm-lb">Adjuntar (fotos, guía de envío, NC, correo del proveedor…)<input type="file" multiple id="ga-arch" class="tcm-in" style="padding:5px"></label>';
      var puedeEditar = (x.reportado_por === M.usuario().correo && x.etapa === 'Por autorizar') || M.tieneRol('garantias_compras') || M.tieneRol('garantias_autoriza');
      var botones = '<button type="button" class="tcm-b" data-x>Cerrar</button><button type="button" class="tcm-b" data-print>' + svg(IC.bajar) + 'Imprimir formato</button>' +
        (puedeEditar ? '<button type="button" class="tcm-b" data-edit>' + svg(IC.edit) + 'Editar datos</button>' : '') +
        (toca && x.etapa === 'Por autorizar' ? '<button type="button" class="tcm-b red" data-noproc>' + svg(IC.no) + 'No procede</button><button type="button" class="tcm-b ok" data-aut>' + svg(IC.ok) + 'Autorizar y mandar a Almacén</button>' : '') +
        (toca && x.etapa === 'Por recibir en Almacén' ? '<button type="button" class="tcm-b ok" data-rec>' + svg(IC.ok) + 'Traspaso hecho · turnar a Compras</button>' : '') +
        ((toca || esCompras) && x.etapa === 'Con Compras' && PASOS[k] ? '<button type="button" class="tcm-b pri" data-paso>' + svg(IC.ok) + PASOS[k] + '</button>' : '');
      var ov = M.modal((x.folio || 'Garantía') + ' · ' + (x.codigo || x.descripcion || ''), steps + (accion ? '<div style="margin-bottom:16px">' + accion + '</div>' : '') + cuerpo, botones, 820);
      var firma = activarFirma(ov, 'gar-fa');
      var com = function () { var t = ov.querySelector('#ga-com'); return t ? (t.value || '').trim() : ''; };

      function val(id) { var i = ov.querySelector('#' + id); return i ? ((i.value || '').trim() || null) : null; }
      function quien(o) { var w = M.usuario(); return Object.assign({ correo: w.correo, nombre: w.nombre }, o); }
      function conRuta(c) { return Object.assign({}, x.recepcion || {}, { ruta: Object.assign({}, u, c) }); }
      function falla(t) { alert(t); return false; }
      function guardar(cambios, hist, avisoRol, avisoTxt, avisoRep) {
        var files = ov.querySelector('#ga-arch') ? Array.from(ov.querySelector('#ga-arch').files || []) : [];
        return Promise.all(files.map(function (f) { return M.subir(f, 'garantias'); })).then(function (adj) {
          adj.forEach(function (a) { a.etapa = FASES[k].t; });
          cambios.adjuntos = (x.adjuntos || []).concat(adj); cambios.historial = (x.historial || []).concat([hist]); cambios.actualizado_en = new Date().toISOString();
          return M.sb().then(function (c) { return c.from('gar_garantias').update(cambios).eq('id', x.id).eq('actualizado_en', x.actualizado_en).select().maybeSingle(); });
        }).then(function (r) {
          if (r.error) throw r.error; var n = r.data;
          if (!n) throw new Error('alguien más la cambió mientras la tenías abierta. Ciérrala, vuelve a entrar a Garantías e inténtalo otra vez.');
          if (avisoRol) [].concat(avisoRol).forEach(function (rol) { M.notificarRol(rol, avisoTxt + ' ' + n.folio + ': ' + (n.codigo || n.descripcion || '') + ' · ' + (n.cliente_nombre || ''), { tipo: 'garantia', folio: n.folio, modulo: 'Operaciones' }); });
          if (n.reportado_por && avisoRep) M.notificarA(n.reportado_por, 'Tu garantía ' + n.folio + ': ' + avisoRep, { tipo: 'garantia', folio: n.folio, modulo: 'Operaciones' });
          else if (n.reportado_por && n.etapa !== x.etapa) M.notificarA(n.reportado_por, 'Tu garantía ' + n.folio + ' ahora está: ' + n.etapa + ' · ' + n.estatus, { tipo: 'garantia', folio: n.folio, modulo: 'Operaciones' });
          ov.remove(); return cargar();
        }).then(function () { pintar(el, ctx); }).catch(function (e) { ov.querySelectorAll('.tcm-b').forEach(function (b) { b.disabled = false; }); alert('No se guardó: ' + (e.message || e)); });
      }
      ov.querySelector('[data-print]').onclick = function () { imprimir(x); };
      var be = ov.querySelector('[data-edit]'); if (be) be.onclick = function () { ov.remove(); formulario(x, el, ctx); };
      var ba = ov.querySelector('[data-aut]');
      if (ba) ba.onclick = function () {
        var f = firma(); if (!f) { alert('Firma en el recuadro para autorizar.'); return; }
        var u = M.usuario(); ba.disabled = true;
        guardar({ etapa: 'Por recibir en Almacén', estatus: 'Espera operativo', autorizacion: { correo: u.correo, nombre: u.nombre, fecha: new Date().toISOString(), firma: f, comentario: com() } }, M.historialItem('Autorizada por Operaciones · pieza a Almacén', com()), 'garantias_almacen', 'Garantía autorizada: recibe la pieza');
      };
      var bn = ov.querySelector('[data-noproc]');
      if (bn) bn.onclick = function () { if (!com()) { alert('Escribe en el comentario por qué no procede.'); return; } bn.disabled = true; guardar({ etapa: 'Cerrada', estatus: 'No procedió', cerrada_en: new Date().toISOString(), comentarios: com() }, M.historialItem('No procede (Operaciones)', com())); };
      var br = ov.querySelector('[data-rec]');
      if (br) br.onclick = function () {
        if (!ov.querySelector('#gt-fmt').checked) return falla('Marca que ya tienes el formato de garantía y la pieza. Sin formato no se hace el traspaso.');
        if (!val('gt-fol')) return falla('Escribe el folio del traspaso en Aspel.');
        br.disabled = true; guardar({ etapa: 'Con Compras', estatus: 'Por enviar', fecha_seguimiento: masDias(DIAS_CONFIRMAR), recepcion: Object.assign({}, x.recepcion || {}, quien({ fecha: new Date().toISOString(), traspaso: val('gt-fol'), notas: com() })) }, M.historialItem('Traspaso al almacén de Garantía · turnada a Compras', [val('gt-fol'), com()].filter(Boolean).join(' · ')), 'garantias_compras', 'Garantía por enviar al proveedor'); };
      var bp = ov.querySelector('[data-paso]');
      if (bp) bp.onclick = function () {
        var AMBOS = ['garantias_compras', 'garantias_almacen'], hoy = M.hoy();
        var fch = val('gp-fe'), det = val('gp-det'), hayArch = (ov.querySelector('#ga-arch').files || []).length > 0;
        if (k !== 'evidencia' && !fch) return falla('Pon la fecha.');
        if (fch && fch > hoy) return falla('La fecha no puede ser posterior a hoy.');
        var ir = function (c, h, d, rol, txt, rep) { bp.disabled = true; guardar(c, M.historialItem(h, d), rol, txt, rep); };
        if (k === 'enviar') {
          var prov = val('gp-prov'), liga = val('gp-liga'); if (!prov) return falla('Escribe el proveedor.');
          if (liga && !ligaOk(liga)) return falla('La liga de rastreo no es válida. Cópiala completa.');
          return ir({ proveedor: prov, estatus: 'Espera proveedor', fecha_seguimiento: masDias(DIAS_CONFIRMAR, fch), recepcion: conRuta({ envio: quien({ fecha: fch, medio: val('gp-med'), guia: val('gp-guia'), liga: ligaOk(liga) }) }) }, 'Enviada al proveedor', [prov, M.fecha(fch), val('gp-med'), val('gp-guia') && 'Guía ' + val('gp-guia')].filter(Boolean).join(' · '), null, null, 'ya se envió al proveedor ' + prov);
        }
        if (en.fecha && fch && fch < en.fecha) return falla('La fecha no puede ser anterior al envío (' + M.fecha(en.fecha) + ').');
        if (k === 'confirmar') {
          var ten = val('gp-ten');
          return ir({ estatus: 'Espera proveedor', fecha_seguimiento: ten || masDias(DIAS_RESPUESTA, fch), recepcion: conRuta({ recibido: quien({ fecha: fch, espera: val('gp-esp'), tentativa: ten }) }) }, 'El proveedor confirmó de recibido', [M.fecha(fch), val('gp-esp'), ten ? 'Fecha tentativa: ' + M.fecha(ten) : 'Sin fecha tentativa'].filter(Boolean).join(' · '), null, null, 'el proveedor confirmó que la recibió');
        }
        if (k === 'respuesta') {
          var tipo = val('gp-tipo'), t2 = val('gp-ten'), fol = val('gp-fol');
          if (!tipo) return falla('Elige qué respondió el proveedor.');
          if (tipo === 'nada') {
            if (!t2 || t2 < hoy) return falla('Pon la nueva fecha tentativa.');
            return ir({ fecha_seguimiento: t2, recepcion: conRuta({ recibido: Object.assign({}, rb, { tentativa: t2 }) }) }, 'Nueva fecha tentativa: ' + M.fecha(t2), det);
          }
          if (tipo === 'evidencia') {
            if (!det) return falla('Escribe qué evidencia pide el proveedor.');
            return ir({ estatus: 'Espera operativo', fecha_seguimiento: masDias(DIAS_CONFIRMAR), recepcion: conRuta({ evidencia: quien({ pedida: fch, detalle: det }) }) }, 'El proveedor pide más evidencia', det, 'garantias_autoriza', 'El proveedor pide más evidencia', 'el proveedor pide más evidencia: ' + det);
          }
          if (tipo === 'Nota de crédito' && !fol) return falla('Escribe el número de la nota de crédito.');
          if (tipo === 'No procede' && (!det || !hayArch)) return falla('Escribe el motivo y adjunta la respuesta del proveedor. Se necesita para facturarle al cliente.');
          return ir({ fecha_seguimiento: masDias(DIAS_CONFIRMAR), recepcion: conRuta({ resultado: quien({ tipo: tipo, fecha: fch, folio: fol, detalle: det }) }) }, 'El proveedor respondió: ' + tipo, [fol, det].filter(Boolean).join(' · '), AMBOS, 'Falta cerrar la garantía', 'el proveedor respondió: ' + tipo + (det ? '. ' + det : ''));
        }
        if (k === 'evidencia') {
          if (!hayArch) return falla('Adjunta la evidencia que pidió el proveedor.');
          return ir({ estatus: 'Espera proveedor', fecha_seguimiento: masDias(1), recepcion: conRuta({ evidencia: Object.assign({}, ev, { atendida: new Date().toISOString(), atendio: M.usuario().nombre }) }) }, 'Evidencia lista para el proveedor', det, AMBOS, 'Evidencia lista, mándala al proveedor');
        }
        if (k === 'reenviar') return ir({ fecha_seguimiento: masDias(DIAS_RESPUESTA, fch), recepcion: conRuta({ evidencia: Object.assign({}, ev, { enviada: fch }) }) }, 'Evidencia enviada al proveedor', [M.fecha(fch), det].filter(Boolean).join(' · '));
        if (k === 'cerrar') {
          var acc = val('gp-acc'), folio = val('gp-fol'), sinFact = acc === 'No se factura al cliente';
          if (sinFact ? !det : !folio) return falla(sinFact ? 'Escribe por qué no se le factura al cliente.' : 'Escribe el folio del movimiento en Aspel.');
          var fin = rs.tipo === 'No procede' ? 'No procedió' : 'Finalizado';
          return ir({ etapa: 'Cerrada', estatus: fin, cerrada_en: new Date().toISOString(), recepcion: conRuta({ cierre: quien({ fecha: fch, accion: acc, folio: folio, detalle: det }) }) }, 'Garantía cerrada: ' + rs.tipo, [acc, folio, det].filter(Boolean).join(' · '));
        }
      };
      var tp = ov.querySelector('#gp-tipo');
      if (tp) (tp.onchange = function () { ov.querySelectorAll('[data-si]').forEach(function (z) { z.style.display = z.getAttribute('data-si').split('|').indexOf(tp.value) >= 0 ? '' : 'none'; }); })();
      var brp = ov.querySelector('[data-rep]');
      if (brp) brp.onclick = function () {
        if (!val('gr-fe') || !val('gr-fo')) return falla('Pon la fecha y la remisión o factura con la que se entregó.');
        brp.disabled = true; guardar({ recepcion: conRuta({ reposicion: quien({ fecha: val('gr-fe'), folio: val('gr-fo') }) }) }, M.historialItem('Pieza nueva entregada al cliente', M.fecha(val('gr-fe')) + ' · ' + val('gr-fo')));
      };
      var bs = ov.querySelector('[data-seg]');
      if (bs) bs.onclick = function () {
        var g = function (id) { var i = ov.querySelector('#' + id); return i ? ((i.value || '').trim() || null) : null; };
        var est = g('gs-est'), cierra = est === 'Finalizado' || est === 'No procedió';
        var cambios = { estatus: est, fecha_seguimiento: g('gs-fs'), proveedor: g('gs-prov'), orden_interna: g('gs-ord'), so: g('gs-so'), factura_proveedor: g('gs-fp'), fecha_factura_proveedor: g('gs-ffp'), fecha_garantia: g('gs-fg'), reintentar: g('gs-re') === 'si', comentarios: g('gs-com'), etapa: cierra ? 'Cerrada' : 'Con Compras', cerrada_en: cierra ? (x.cerrada_en || new Date().toISOString()) : null };
        if (!cierra && x.etapa === 'Cerrada') cambios.recepcion = conRuta({ resultado: null, cierre: null });
        if (!cierra && !cambios.fecha_seguimiento) { alert('Pon la fecha del próximo seguimiento.'); return; }
        bs.disabled = true;
        var det = [est, cambios.proveedor, cambios.orden_interna, cambios.comentarios].filter(Boolean).join(' · ');
        guardar(cambios, M.historialItem(cierra ? 'Garantía cerrada: ' + est : 'Seguimiento actualizado', det));
        if (est === 'Espera Martín' && x.estatus !== 'Espera Martín') M.notificarRol('garantias_ver_todo', 'Garantía ' + x.folio + ' espera a Martín: ' + (x.codigo || ''), { tipo: 'garantia', folio: x.folio, modulo: 'Operaciones' });
      };
    }

    /* ───────────── Formulario de la fase actual ───────────── */
    var PASOS = { enviar: 'Ya se envió al proveedor', confirmar: 'El proveedor confirmó de recibido', respuesta: 'Guardar respuesta', evidencia: 'Evidencia lista', reenviar: 'Ya mandé la evidencia', cerrar: 'Cerrar garantía' };
    function pasoHTML(x, k) {
      if (!PASOS[k]) return '';
      var hoy = M.hoy(), rs = ruta(x).resultado || {}, rb = ruta(x).recibido || {};
      var i = function (id, t, tipo, v, ph) { return '<label class="tcm-lb">' + t + '<input class="tcm-in" id="' + id + '"' + (tipo ? ' type="' + tipo + '"' : '') + ' value="' + esc(v || '') + '" placeholder="' + esc(ph || '') + '"></label>'; };
      var sel = function (id, t, ops) { return '<label class="tcm-lb">' + t + '<select class="tcm-se" id="' + id + '">' + ops.map(function (o) { return '<option value="' + esc(o[0]) + '">' + esc(o[1] || o[0]) + '</option>'; }).join('') + '</select></label>'; };
      var ta = function (t, ph) { return '<label class="tcm-lb">' + t + '<textarea class="tcm-ta" id="gp-det" placeholder="' + esc(ph || '') + '"></textarea></label>'; };
      var g = function () { return '<div class="tcm-grid">' + Array.prototype.join.call(arguments, '') + '</div>'; };
      var t = { enviar: 'Ahora sigue: enviarla al proveedor', confirmar: 'Ahora sigue: que el proveedor confirme de recibido', respuesta: 'Ahora sigue: la respuesta del proveedor', evidencia: 'Ahora sigue: subir la evidencia que pidió el proveedor', reenviar: 'Ahora sigue: mandar la evidencia al proveedor', cerrar: 'Ahora sigue: cerrarla con su movimiento' }[k], h = '';
      if (k === 'enviar') h = g(i('gp-fe', 'Fecha de envío', 'date', hoy), i('gp-prov', 'Proveedor', '', x.proveedor).replace('<input ', '<input list="gar-provs2" '), sel('gp-med', '¿Cómo se envió?', [['Correo'], ['Paquetería'], ['Correo y paquetería'], ['Portal del proveedor'], ['Entrega en persona']])) + g(i('gp-guia', 'Número de guía (si hay)'), i('gp-liga', 'Liga de rastreo (si hay)', 'url', '', 'https://…'));
      if (k === 'confirmar') h = g(i('gp-fe', '¿Qué día confirmó?', 'date', hoy), sel('gp-esp', '¿Qué va a mandar?', [['Aún no dice'], ['Mercancía'], ['Nota de crédito']]), i('gp-ten', 'Fecha tentativa (si la dio)', 'date'));
      if (k === 'respuesta') h = g(sel('gp-tipo', '¿Qué respondió?', [['', 'Elige…'], ['nada', 'Todavía nada, solo cambió la fecha tentativa'], ['evidencia', 'Pide más evidencia'], ['Nota de crédito'], ['Pieza nueva'], ['No procede']]), i('gp-fe', 'Fecha de la respuesta', 'date', hoy), '<div data-si="nada">' + i('gp-ten', 'Nueva fecha tentativa', 'date', rb.tentativa) + '</div>', '<div data-si="Nota de crédito|Pieza nueva">' + i('gp-fol', 'No. de nota de crédito o documento') + '</div>') + ta('Detalle o motivo', 'Qué dijo el proveedor');
      if (k === 'evidencia') h = '<div class="tcm-note"><b>Pide:</b> ' + esc((ruta(x).evidencia || {}).detalle || '') + '</div>' + ta('Comentario', 'Opcional');
      if (k === 'reenviar') h = g(i('gp-fe', 'Fecha en que se mandó', 'date', hoy)) + ta('Comentario', 'Opcional');
      if (k === 'cerrar') {
        var A = { 'Nota de crédito': [['Ajuste de salida del almacén de Garantía']], 'Pieza nueva': [['Entrada de la pieza nueva al almacén 1']], 'No procede': [['Se factura al cliente'], ['No se factura al cliente']] }[rs.tipo] || [['Otro']];
        h = '<div class="tcm-note">El proveedor respondió: <b>' + esc(rs.tipo) + '</b>' + (rs.detalle ? '. ' + esc(rs.detalle) : '') + '</div>' + g(sel('gp-acc', 'Movimiento final', A), i('gp-fol', rs.tipo === 'No procede' ? 'Factura al cliente' : 'Folio del movimiento en Aspel'), i('gp-fe', 'Fecha', 'date', hoy)) + ta('Comentario', 'Opcional');
      }
      return '<div class="tcm-sec" style="color:#E7402B">' + t + '</div>' + h;
    }

    /* ───────────── Formato de garantía para imprimir ───────────── */
    function imprimir(x) {
      if (!x) return;
      var e = function (v) { return esc(v == null ? '' : v); }, f = function (d) { return d ? M.fecha(d) : ''; };
      var logo = new URL('aspel-pc/logo-factura-aspel.png', location.href).href;
      var c = function (lbl, val, span) { return '<td class="l">' + lbl + '</td><td class="v"' + (span ? ' colspan="' + span + '"' : '') + '>' + val + '</td>'; };
      var firmaT = x.firma_tecnico ? '<img src="' + x.firma_tecnico + '" style="height:42px">' : '';
      var firmaA = x.autorizacion && x.autorizacion.firma ? '<img src="' + x.autorizacion.firma + '" style="height:42px">' : '';
      var html = '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Garantía ' + e(x.folio) + '</title><style>' +
        '@page{size:letter;margin:12mm}body{font-family:Arial,Helvetica,sans-serif;color:#0A1628;font-size:11px;margin:0}' +
        '.hd{display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #1D2E73;padding-bottom:6px}.hd img{height:54px}.hd h1{font-size:18px;margin:0;color:#1D2E73;letter-spacing:.5px}.hd small{display:block;font-size:10px;color:#475569}' +
        'table{width:100%;border-collapse:collapse;margin-top:8px}td{border:1px solid #94A3B8;padding:5px 6px;vertical-align:top}td.l{background:#EEF2FF;font-weight:700;font-size:9.5px;text-transform:uppercase;width:17%}td.v{min-height:16px}' +
        '.t{background:#1D2E73;color:#fff;font-weight:700;padding:5px 8px;margin-top:10px;font-size:10.5px;text-transform:uppercase}.box{border:1px solid #94A3B8;border-top:0;padding:8px;min-height:58px;white-space:pre-wrap}' +
        '.nota{font-size:9.5px;color:#B91C1C;margin-top:4px}.fol{font-family:monospace;font-size:15px;font-weight:700;color:#E7402B}</style></head><body>' +
        '<div class="hd"><img src="' + logo + '" onerror="this.style.display=\'none\'"><div style="text-align:right"><h1>FORMATO DE GARANTÍA</h1><small>HEDMA TECNOCONTROL SA DE CV</small></div></div>' +
        '<table><tr>' + c('Fecha de trámite', f(x.fecha_tramite)) + c('Folio', '<span class="fol">' + e(x.folio) + '</span>') + '</tr></table>' +
        '<div class="nota">NOTA: ESTE NÚMERO DEBERÁ ESTAR DEBIDAMENTE IDENTIFICADO EN LA CAJA DE ENVÍO DE LA PIEZA.</div>' +
        '<div class="t">Llenar de manera correcta y completa la siguiente información</div>' +
        '<table><tr>' + c('No. cliente', e(x.cliente_clave), 3) + '</tr><tr>' + c('Nombre del cliente', e(x.cliente_nombre)) + c('Teléfono', e(x.telefono)) + '</tr><tr>' + c('Ciudad', e(x.ciudad)) + c('E-mail', e(x.correo)) + '</tr>' +
        '<tr>' + c('No. de factura de compra del producto', e(x.factura)) + c('Fecha de la factura de compra', f(x.fecha_factura)) + '</tr>' + (x.estacion || x.folio_os ? '<tr>' + c('Estación', e(x.estacion)) + c('Folio / O.S.', e(x.folio_os)) + '</tr>' : '') + '</table>' +
        '<table><tr><td class="l" style="width:28%">Código o número de parte</td><td class="l" style="width:44%">Descripción</td><td class="l" style="width:8%">Cant.</td><td class="l">Número de serie</td></tr><tr><td style="font-family:monospace">' + e(x.codigo) + '</td><td>' + e(x.descripcion) + '</td><td>' + e(x.cantidad) + '</td><td>' + e(x.serie) + '</td></tr></table>' +
        '<div class="t">Describe el problema de la pieza defectuosa detalladamente</div><div class="box">' + e(x.problema) + '</div>' +
        '<div class="t">Acción correctiva (si procede)</div><div class="box">' + e(x.accion_correctiva) + '</div>' +
        '<div class="t">Información del técnico que realizó el servicio</div>' +
        '<table style="margin-top:0"><tr>' + c('Nombre', e(x.tecnico_nombre)) + c('Certificado No.', e(x.tecnico_certificado)) + '</tr><tr>' + c('Dirección', e(x.tecnico_direccion)) + c('Teléfono', e(x.tecnico_telefono)) + '</tr><tr>' + c('Firma del técnico', firmaT + '&nbsp;') + c('Fecha del servicio', f(x.fecha_servicio)) + '</tr></table>' +
        '<div class="t">Exclusivo trámite de piezas Gilbarco</div>' +
        '<table style="margin-top:0"><tr>' + c('Formato de puesta en marcha No.', e(x.gil_puesta_marcha)) + c('Número de serie de la unidad', e(x.gil_serie_unidad)) + '</tr><tr>' + c('Modelo de la unidad', e(x.gil_modelo), 3) + '</tr></table>' +
        '<div class="t">Uso exclusivo HEDMA Tecnocontrol</div>' +
        '<table style="margin-top:0"><tr>' + c('Revisión', e(x.autorizacion ? (x.autorizacion.nombre || x.autorizacion.correo) + ' · ' + M.fechaHora(x.autorizacion.fecha) : '')) + c('Firma', firmaA + '&nbsp;') + '</tr><tr>' + c('Envío fact.', e(x.envio_fact || x.factura_proveedor)) + c('Proveedor / orden', e([x.proveedor, x.orden_interna, x.so ? 'S.O. ' + x.so : ''].filter(Boolean).join(' · '))) + '</tr><tr>' + c('Autorización', e(x.autorizacion ? 'Autorizada por Operaciones' : 'Pendiente')) + c('Observaciones', e([x.observaciones, x.comentarios].filter(Boolean).join(' · '))) + '</tr></table>' +
        '<script>window.onload=function(){setTimeout(function(){window.print()},350)}<\/script></body></html>';
      var w = window.open('', '_blank'); if (!w) { alert('Permite ventanas emergentes para imprimir.'); return; }
      w.document.open(); w.document.write(html); w.document.close();
    }

    window.garantias = { cargar: cargar, imprimir: imprimir, datosFactura: datosFactura };
    window.tcRegistrarModulo({
      id: 'garantias', titulo: 'Garantías', orden: 25, icono: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4',
      ayuda: 'Reportar piezas en garantía y dar seguimiento con el proveedor',
      areas: ['Operaciones', 'Ventas', 'Compras', 'Almacén', 'Contraloría', 'Administración'],
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el, ctx); }); },
      contar: function () { return cargar().then(function () { return (S.lista || []).filter(meToca).length; }); }
    });
  }
  iniciar();
})();
