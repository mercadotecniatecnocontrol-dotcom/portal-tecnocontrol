/* ══════════════════════════════════════════════════════════════════════
   caja-vales.js — Vales de caja chica (21-dic-2026, pedido de Cristina Acosta)
   Reemplaza el vale de papel "VALE CAJA CHICA". Pestaña en TODOS los
   departamentos para que cualquiera pueda pedir un vale.

   Flujo:
     1. Solicita   → cualquier persona del portal (concepto, monto, proyecto
                     o estación, estadía, ciudad). Le llega el aviso a Caja.
     2. Entrega    → Caja (rol caja_vales: Ale y Cristina) imprime el vale,
                     lo firman y registra la entrega del efectivo. Se crea la
                     salida en caja chica automáticamente.
     3. Comprueba  → el solicitante sube facturas/tickets y lo que devuelve.
                     Plazo: 3 días después de la entrega. Si no comprueba, se
                     le descuenta lo pendiente MÁS 5 % por retraso.
     4. Soporte    → Administración de Operaciones (rol caja_vales_ops) sube
                     el soporte donde se cobra el material.
     5. Cierra     → Caja revisa y cierra. Si hubo devolución, entra a caja.
   Separado por empresa con el selector global (empresas.js).
   Tabla: caja_vales (caja_vales.sql). Nada en Firebase.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__cajaValesCargado) return; window.__cajaValesCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var E = function () { return window.tcEmpresa || { actual: function () { return ''; }, coincide: function () { return true; }, porDefecto: function () { return 'TECNOCONTROL'; }, opcionesHTML: function () { return '<option>TECNOCONTROL</option>'; }, chip: function (n) { return esc(n || ''); }, nombre: function (v) { return v || 'TECNOCONTROL'; } }; };
    var PLAZO = 3, RECARGO = 0.05, POR_PAG = 20;
    var DEPTOS = ['Administración', 'Almacén', 'Cobranza', 'Compras', 'Contabilidad', 'Contraloría', 'Desarrollos', 'Egresos', 'Externos', 'Flotilla', 'Gestoría', 'Ingresos', 'Inventarios', 'Marketing', 'Normativa', 'Operaciones', 'Pagos', 'Recursos Humanos', 'Ventas'];
    var EST = { 'Solicitado': 'info', 'Entregado': 'warn', 'Comprobado': 'navy', 'Cerrado': 'ok', 'Rechazado': 'gris', 'Cancelado': 'gris' };
    var S = { lista: null, err: null, tab: 'mios', q: '', pag: 1, el: null, ctx: null, falta: false };

    var u = function () { return M.usuario(); };
    var esCaja = function () { return M.tieneRol('caja_vales'); };
    var esOps = function () { return M.tieneRol('caja_vales_ops'); };
    var r2 = function (n) { return Math.round(Number(n || 0) * 100) / 100; };
    function pendiente(v) { return Math.max(0, r2(Number(v.monto_entregado || 0) - Number(v.comprobado || 0) - Number(v.devuelto || 0))); }
    function dias(v) { return v.entregado_en ? M.diasEntre(v.entregado_en) : null; }
    function vencido(v) { return v.estado === 'Entregado' && pendiente(v) > 0 && dias(v) > PLAZO; }
    function adeudo(v) { return v.adeudo != null ? Number(v.adeudo) : (vencido(v) ? r2(pendiente(v) * (1 + RECARGO)) : 0); }
    function deEmp(v) { return E().coincide(v.empresa); }

    function cargar() {
      return M.sb().then(function (c) { return c.from('caja_vales').select('*').order('creado_en', { ascending: false }).limit(3000); })
        .then(function (r) { if (r.error) throw r.error; S.lista = r.data || []; S.err = null; S.falta = false; })
        .catch(function (e) { S.lista = []; S.falta = /does not exist|schema cache|could not find/i.test(e.message || ''); S.err = S.falta ? null : e; });
    }

    function estadoHTML(v) {
      if (vencido(v)) return M.badge('Vencido · adeudo ' + M.money(adeudo(v)), 'bad');
      if (v.estado === 'Entregado') { var d = dias(v), f = PLAZO - d; return M.badge(f >= 0 ? 'Por comprobar · ' + (f === 0 ? 'vence hoy' : 'quedan ' + f + ' d') : 'Por comprobar', 'warn'); }
      return M.badge(v.estado, EST[v.estado] || 'gris');
    }

    function pintar(el, ctx) {
      S.el = el; S.ctx = ctx;
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      if (S.falta) { el.innerHTML = '<div class="tcm-err"><b>Falta crear la tabla de vales en Supabase</b>Corre una vez el archivo caja_vales.sql en el editor SQL de Supabase y recarga.</div>'; return; }
      var yo = u().correo, caja = esCaja(), ops = esOps();
      var todos = S.lista.filter(deEmp);
      var mios = todos.filter(function (v) { return v.solicitante_correo === yo; });
      var porEntregar = todos.filter(function (v) { return v.estado === 'Solicitado'; });
      var porComprobar = todos.filter(function (v) { return v.estado === 'Entregado'; });
      var vencidos = todos.filter(vencido);
      var porCerrar = todos.filter(function (v) { return v.estado === 'Comprobado'; });
      var sinSoporte = todos.filter(function (v) { return ['Entregado', 'Comprobado'].indexOf(v.estado) >= 0 && !(v.soporte_cobro || []).length; });
      var tabs = [['mios', 'Mis vales', mios.length]];
      if (caja) tabs = tabs.concat([['entregar', 'Por entregar', porEntregar.length], ['comprobar', 'Por comprobar', porComprobar.length], ['cerrar', 'Por cerrar', porCerrar.length], ['todos', 'Todos', todos.length]]);
      else if (ops) tabs = tabs.concat([['soporte', 'Falta soporte de cobro', sinSoporte.length], ['todos', 'Todos', todos.length]]);
      if (!tabs.some(function (t) { return t[0] === S.tab; })) S.tab = caja && porEntregar.length ? 'entregar' : 'mios';
      if (caja) ctx.contador('caja-vales', porEntregar.length + vencidos.length); else ctx.contador('caja-vales', mios.filter(function (v) { return v.estado === 'Entregado'; }).length);
      var base = { mios: mios, entregar: porEntregar, comprobar: porComprobar, cerrar: porCerrar, soporte: sinSoporte, todos: todos }[S.tab] || mios;
      var q = M.norm(S.q);
      var L = base.filter(function (v) { return !q || M.norm([v.folio, v.solicitante_nombre, v.concepto, v.proyecto, v.ciudad, v.area, v.empresa].join(' ')).indexOf(q) >= 0; });
      var pags = Math.max(1, Math.ceil(L.length / POR_PAG)); if (S.pag > pags) S.pag = pags;
      var ver = L.slice((S.pag - 1) * POR_PAG, S.pag * POR_PAG), emp = E().actual();
      var entregadoTot = porComprobar.reduce(function (t, v) { return t + pendiente(v); }, 0);

      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Vales de caja chica ' + (emp ? E().chip(emp) : '') + '</h3><p>¿Necesitas efectivo para un gasto o viático? Pide aquí tu vale. Caja lo imprime, lo firmas al recibir el dinero y tienes <b>' + PLAZO + ' días</b> para subir tus facturas. Si no compruebas a tiempo se te descuenta lo pendiente <b>más 5 % por retraso</b>.</p></div>' +
        '<div class="tcm-acc">' + (caja ? '<button type="button" class="tcm-b" data-roles title="Quién entrega los vales y quién sube el soporte de cobro">' + svg(IC.user) + 'Responsables</button>' + (window.tcCajaChicaAbrir ? '<button type="button" class="tcm-b" data-caja title="Abrir la caja chica completa">' + svg('M2 7h20v12H2zM2 11h20M6 15h4') + 'Caja chica</button>' : '') : '') + '<button type="button" class="tcm-b pri" data-nuevo>' + svg(IC.mas) + 'Pedir vale</button></div></div>' +
        (caja ? '<div class="tcm-kpis"><button type="button" class="tcm-kpi" data-tab="entregar"><small>Por entregar</small><b>' + porEntregar.length + '</b><span>' + M.money(porEntregar.reduce(function (t, v) { return t + Number(v.monto || 0); }, 0)) + '</span></button>' +
          '<button type="button" class="tcm-kpi" data-tab="comprobar"><small>Efectivo afuera sin comprobar</small><b>' + M.money(entregadoTot) + '</b><span>' + porComprobar.length + ' vale(s)</span></button>' +
          '<button type="button" class="tcm-kpi" data-tab="comprobar"><small>Vencidos (más de ' + PLAZO + ' días)</small><b style="color:' + (vencidos.length ? '#DC2626' : '#15803D') + '">' + vencidos.length + '</b><span>Adeudo con 5 %: ' + M.money(vencidos.reduce(function (t, v) { return t + adeudo(v); }, 0)) + '</span></button>' +
          '<button type="button" class="tcm-kpi" data-tab="cerrar"><small>Por cerrar</small><b>' + porCerrar.length + '</b><span>Sin soporte de cobro: ' + sinSoporte.length + '</span></button></div>' : '') +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:240px" placeholder="Buscar folio, persona, concepto, estación…" value="' + esc(S.q) + '" data-q></div>' +
        (L.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Folio</th>' + (emp ? '' : '<th>Empresa</th>') + '<th>Solicita</th><th>Concepto</th><th class="r">Monto</th><th class="r">Por comprobar</th><th>Estado</th><th></th></tr></thead><tbody>' +
          ver.map(function (v) {
            return '<tr><td><b>' + esc(v.folio || '—') + '</b><small>' + M.fecha(v.creado_en) + '</small></td>' + (emp ? '' : '<td>' + E().chip(E().nombre(v.empresa)) + '</td>') +
              '<td>' + esc(v.solicitante_nombre || v.solicitante_correo || '—') + '<small>' + esc(v.area || '') + '</small></td>' +
              '<td>' + esc(v.concepto) + '<small>' + esc([v.proyecto, v.ciudad].filter(Boolean).join(' · ')) + '</small></td>' +
              '<td class="r">' + M.money(v.monto_entregado != null ? v.monto_entregado : v.monto) + '</td><td class="r">' + (v.estado === 'Entregado' ? '<b>' + M.money(pendiente(v)) + '</b>' : '—') + '</td>' +
              '<td>' + estadoHTML(v) + '</td><td class="tcm-ac"><button type="button" class="tcm-ib" title="Abrir el vale" data-ver="' + v.id + '">' + svg(IC.ver, 15) + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;color:#64748B"><span>Mostrando ' + ((S.pag - 1) * POR_PAG + 1) + '–' + Math.min(S.pag * POR_PAG, L.length) + ' de ' + L.length + '</span><span style="display:flex;gap:6px"><button type="button" class="tcm-b" data-pg="-1"' + (S.pag <= 1 ? ' disabled' : '') + '>Anterior</button><button type="button" class="tcm-b" data-pg="1"' + (S.pag >= pags ? ' disabled' : '') + '>Siguiente</button></span></div>'
          : M.vacio(S.tab === 'mios' ? 'No tienes vales' : 'Nada pendiente aquí', S.tab === 'mios' ? 'Usa "Pedir vale" cuando necesites efectivo de caja chica.' : 'Cuando haya vales en este paso aparecerán aquí.'));

      var re = function () { pintar(el, ctx); };
      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); S.pag = 1; re(); }; });
      el.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { S.pag += Number(b.getAttribute('data-pg')); re(); }; });
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { S.q = qi.value; S.pag = 1; clearTimeout(qi._t); qi._t = setTimeout(function () { re(); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelector('[data-nuevo]').onclick = function () { nuevo(ctx); };
      el.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { abrir(b.getAttribute('data-ver')); }; });
      var br = el.querySelector('[data-roles]'); if (br) br.onclick = function () { M.editarRoles([['caja_vales', 'Caja: recibe los vales, entrega el efectivo y cierra'], ['caja_vales_ops', 'Administración de Operaciones: sube el soporte de cobro']], re); };
      var bc = el.querySelector('[data-caja]'); if (bc) bc.onclick = function () { var ov = M.modal('Caja chica', '<div id="cv-caja"></div>', '<button type="button" class="tcm-b" data-x>Cerrar</button>', 1180); window.tcCajaChicaAbrir(ov.querySelector('#cv-caja'), { area: ctx.area, usuario: u(), contador: function () {} }); };
      if (caja) avisarVencidos();
    }

    function recargar() { return cargar().then(function () { if (S.el && document.body.contains(S.el)) pintar(S.el, S.ctx); }); }
    function guardar(id, cambios, accion, detalle) {
      var v = (S.lista || []).find(function (x) { return String(x.id) === String(id); }) || {};
      cambios.historial = (v.historial || []).concat([M.historialItem(accion, detalle || '')]);
      cambios.actualizado_en = new Date().toISOString();
      return M.sb().then(function (c) { return c.from('caja_vales').update(cambios).eq('id', id); }).then(function (r) { if (r.error) throw r.error; });
    }

    // Avisa una sola vez al solicitante y a Caja cuando un vale se vence
    var avisados = {};
    function avisarVencidos() {
      (S.lista || []).filter(function (v) { return vencido(v) && !v.aviso_vencido_en && !avisados[v.id]; }).forEach(function (v) {
        avisados[v.id] = 1;
        var txt = 'El vale ' + v.folio + ' (' + M.money(pendiente(v)) + ') pasó los ' + PLAZO + ' días sin comprobar. Adeudo con 5 %: ' + M.money(adeudo(v)) + '.';
        M.notificarA(v.solicitante_correo, txt + ' Sube tus facturas en Vales de caja chica.', { tipo: 'caja_vale_vencido', modulo: 'Caja chica' });
        M.sb().then(function (c) { return c.from('caja_vales').update({ aviso_vencido_en: new Date().toISOString() }).eq('id', v.id); });
      });
    }

    function campoEmpresa(v) { return '<label class="tcm-lb">Empresa<select class="tcm-se" data-c="empresa">' + E().opcionesHTML(v) + '</select></label>'; }

    function nuevo(ctx) {
      var cuerpo = '<div class="tcm-note" style="margin-top:0">Llena el vale y Caja te avisa cuando tu efectivo esté listo. Al recibirlo firmas de recibido.</div>' +
        '<div class="tcm-grid">' + campoEmpresa(E().porDefecto()) + '<label class="tcm-lb">Monto que necesitas<input class="tcm-in" type="number" step="0.01" min="0" data-c="monto" placeholder="0.00"></label></div>' +
        '<label class="tcm-lb">¿Para qué es? (concepto)<input class="tcm-in" data-c="concepto" placeholder="Ej. Viáticos para servicio en Parral / compra de material"></label>' +
        '<div class="tcm-grid"><label class="tcm-lb">Proyecto y/o estación<input class="tcm-in" data-c="proyecto" placeholder="Ej. Parador Los Mezquites"></label><label class="tcm-lb">Área<select class="tcm-se" data-c="area">' + DEPTOS.map(function (d) { return '<option' + (d === ctx.area ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Fecha de estadía (si aplica)<input class="tcm-in" data-c="estadia" placeholder="Ej. 22 al 24 de dic"></label><label class="tcm-lb">Ciudad o lugar<input class="tcm-in" data-c="ciudad" placeholder="Ej. Parral"></label></div>' +
        '<label class="tcm-lb">Notas para Caja (opcional)<textarea class="tcm-ta" data-c="notas"></textarea></label>';
      var ov = M.modal('Pedir vale de caja chica', cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Enviar solicitud</button>', 640);
      ov.querySelector('[data-ok]').onclick = function () {
        var n = {}; ov.querySelectorAll('[data-c]').forEach(function (i) { n[i.getAttribute('data-c')] = i.value.trim() || null; });
        n.monto = r2(n.monto); if (!n.concepto || !(n.monto > 0)) { alert('Escribe el concepto y el monto.'); return; }
        var yo = u(); n.solicitante_correo = yo.correo; n.solicitante_nombre = yo.nombre; n.estado = 'Solicitado';
        n.historial = [M.historialItem('Solicitado', M.money(n.monto) + ' · ' + n.concepto)];
        var b = this; b.disabled = true;
        M.sb().then(function (c) { return c.from('caja_vales').insert(n).select('folio').single(); }).then(function (r) {
          if (r.error) throw r.error;
          M.notificarRol('caja_vales', yo.nombre + ' pidió el vale ' + r.data.folio + ' por ' + M.money(n.monto) + ' (' + n.concepto + ').', { tipo: 'caja_vale_nuevo', modulo: 'Caja chica' });
          ov.remove(); S.tab = 'mios'; return recargar();
        }).catch(function (e) { b.disabled = false; alert('No se envió: ' + (e.message || e)); });
      };
    }

    function abrir(id) {
      var v = (S.lista || []).find(function (x) { return String(x.id) === String(id); }); if (!v) return;
      var yo = u().correo, caja = esCaja(), ops = esOps(), mio = v.solicitante_correo === yo;
      var fila = function (k, val) { return '<div style="display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid #F1F5F9;font-size:12.5px"><span style="color:#64748B">' + k + '</span><b style="text-align:right">' + val + '</b></div>'; };
      var cuerpo = '<div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">' + estadoHTML(v) + E().chip(E().nombre(v.empresa)) + '</div>' +
        fila('Solicita', esc(v.solicitante_nombre || v.solicitante_correo || '—') + ' · ' + esc(v.area || '')) + fila('Concepto', esc(v.concepto)) +
        fila('Proyecto y/o estación', esc(v.proyecto || '—')) + fila('Estadía · ciudad', esc([v.estadia, v.ciudad].filter(Boolean).join(' · ') || '—')) +
        fila('Monto solicitado', M.money(v.monto)) +
        (v.entregado_en ? fila('Entregado', M.money(v.monto_entregado) + ' · ' + M.fechaHora(v.entregado_en)) + fila('Comprobado', M.money(v.comprobado)) + fila('Devuelto en efectivo', M.money(v.devuelto)) + fila('Pendiente', '<span style="color:' + (pendiente(v) ? '#B91C1C' : '#15803D') + '">' + M.money(pendiente(v)) + '</span>') : '') +
        (vencido(v) || v.adeudo != null ? fila('Adeudo (pendiente + 5 %)', '<span style="color:#B91C1C">' + M.money(adeudo(v)) + '</span>') : '') +
        (v.notas ? '<div class="tcm-note">' + esc(v.notas) + '</div>' : '') +
        '<div class="tcm-sec">Facturas y tickets</div>' + M.adjuntosHTML(v.comprobantes) +
        '<div class="tcm-sec">Soporte de cobro (Administración de Operaciones)</div>' + M.adjuntosHTML(v.soporte_cobro) +
        '<div class="tcm-sec">Historial</div>' + M.historialHTML(v.historial);
      var bot = '<button type="button" class="tcm-b" data-x>Cerrar</button><button type="button" class="tcm-b" data-pdf>' + svg('M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z') + 'Imprimir vale</button>';
      if (caja && v.estado === 'Solicitado') bot += '<button type="button" class="tcm-b" data-rech>Rechazar</button><button type="button" class="tcm-b ok" data-ent>Entregar efectivo</button>';
      if (mio && v.estado === 'Solicitado') bot += '<button type="button" class="tcm-b" data-canc>Cancelar mi vale</button>';
      if ((mio || caja) && v.estado === 'Entregado') bot += '<button type="button" class="tcm-b pri" data-comp>Comprobar gasto</button>';
      if ((ops || caja) && ['Entregado', 'Comprobado'].indexOf(v.estado) >= 0) bot += '<button type="button" class="tcm-b" data-sop>Subir soporte de cobro</button>';
      if (caja && ['Entregado', 'Comprobado'].indexOf(v.estado) >= 0) bot += '<button type="button" class="tcm-b ok" data-cer>Cerrar vale</button>';
      var ov = M.modal('Vale ' + (v.folio || ''), cuerpo, bot, 720);
      var on = function (sel, fn) { var b = ov.querySelector(sel); if (b) b.onclick = fn; };
      var fin = function () { ov.remove(); return recargar(); };
      var err = function (e) { alert('No se guardó: ' + (e.message || e)); };
      on('[data-pdf]', function () { pdf(v); });
      on('[data-canc]', function () { if (!confirm('¿Cancelar tu vale ' + v.folio + '?')) return; guardar(v.id, { estado: 'Cancelado' }, 'Cancelado por quien lo pidió').then(fin).catch(err); });
      on('[data-rech]', function () { var m = prompt('¿Por qué se rechaza? (le llega al solicitante)'); if (!m) return; guardar(v.id, { estado: 'Rechazado' }, 'Rechazado', m).then(function () { M.notificarA(v.solicitante_correo, 'Tu vale ' + v.folio + ' fue rechazado: ' + m, { tipo: 'caja_vale', modulo: 'Caja chica' }); return fin(); }).catch(err); });
      on('[data-ent]', function () { ov.remove(); entregar(v); });
      on('[data-comp]', function () { ov.remove(); comprobar(v); });
      on('[data-sop]', function () { ov.remove(); soporte(v); });
      on('[data-cer]', function () { ov.remove(); cerrar(v); });
    }

    function entregar(v) {
      var cuerpo = '<div class="tcm-note" style="margin-top:0">Imprime el vale, que lo firme quien recibe y registra aquí la entrega. Se crea la salida en caja chica (' + esc(E().nombre(v.empresa)) + ').</div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Monto entregado<input class="tcm-in" type="number" step="0.01" id="cv-m" value="' + esc(v.monto) + '"></label><label class="tcm-lb">Plaza (caja chica)<input class="tcm-in" id="cv-p" placeholder="Ej. Chihuahua"></label></div>' +
        '<label class="tcm-lb">Vale firmado (foto, opcional)<input type="file" id="cv-f" class="tcm-in" style="padding:5px" accept="image/*,application/pdf"></label>';
      var ov = M.modal('Entregar efectivo · ' + v.folio, cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b" data-pdf>Imprimir vale</button><button type="button" class="tcm-b ok" data-ok>Registrar entrega</button>', 560);
      ov.querySelector('[data-pdf]').onclick = function () { pdf(Object.assign({}, v, { monto_entregado: Number(ov.querySelector('#cv-m').value) || v.monto, entregado_en: new Date().toISOString() })); };
      ov.querySelector('[data-ok]').onclick = function () {
        var m = r2(ov.querySelector('#cv-m').value); if (!(m > 0)) { alert('Escribe el monto entregado.'); return; }
        var b = this; b.disabled = true; var yo = u(), f = ov.querySelector('#cv-f').files[0];
        (f ? M.subir(f, 'caja-vales') : Promise.resolve(null)).then(function (adj) {
          var mov = { fecha: M.hoy(), concepto: 'Vale ' + v.folio + ' · ' + v.concepto, categoria: 'VALE', plaza: ov.querySelector('#cv-p').value.trim() || null, responsable: v.solicitante_nombre, proyecto: v.proyecto, soporte: 'Vale', entrada: 0, salida: m, pendiente_pago: 'NO', observacion: 'Vale ' + v.folio + ' (por comprobar)', empresa: E().nombre(v.empresa), adjuntos: adj ? [Object.assign(adj, { etapa: 'Vale firmado' })] : [], registrado_por: yo.correo, historial: [M.historialItem('Registrado desde vale', v.folio)] };
          return M.sb().then(function (c) { return c.from('caja_movimientos').insert(mov).select('id').single(); }).then(function (r) {
            if (r.error) throw r.error;
            return guardar(v.id, { estado: 'Entregado', entregado_en: new Date().toISOString(), entregado_por: yo.correo, monto_entregado: m, mov_entrega_id: r.data.id, comprobantes: (v.comprobantes || []).concat(adj ? [Object.assign({}, adj, { etapa: 'Vale firmado' })] : []) }, 'Efectivo entregado', M.money(m));
          });
        }).then(function () {
          M.notificarA(v.solicitante_correo, 'Tu vale ' + v.folio + ' por ' + M.money(m) + ' fue entregado. Tienes ' + PLAZO + ' días para subir tus facturas (si no, se descuenta lo pendiente más 5 %).', { tipo: 'caja_vale', modulo: 'Caja chica' });
          ov.remove(); S.tab = 'comprobar'; return recargar();
        }).catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      };
    }

    function comprobar(v) {
      var cuerpo = '<div class="tcm-note" style="margin-top:0">Entregado: <b>' + M.money(v.monto_entregado) + '</b> · Ya comprobado: <b>' + M.money(v.comprobado) + '</b> · Pendiente: <b>' + M.money(pendiente(v)) + '</b>. Sube las facturas o tickets (foto o PDF) y escribe cuánto suman. Si te sobró efectivo, anota cuánto devuelves a Caja.</div>' +
        '<label class="tcm-lb">Facturas o tickets<input type="file" multiple id="cv-a" class="tcm-in" style="padding:5px" accept="image/*,application/pdf,.xml"></label>' +
        '<div class="tcm-grid"><label class="tcm-lb">Suman (monto que compruebas ahora)<input class="tcm-in" type="number" step="0.01" min="0" id="cv-c" placeholder="0.00"></label><label class="tcm-lb">Efectivo que devuelves<input class="tcm-in" type="number" step="0.01" min="0" id="cv-d" placeholder="0.00"></label></div>';
      var ov = M.modal('Comprobar vale ' + v.folio, cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Enviar comprobación</button>', 600);
      ov.querySelector('[data-ok]').onclick = function () {
        var fs = Array.from(ov.querySelector('#cv-a').files || []), c = r2(ov.querySelector('#cv-c').value), d = r2(ov.querySelector('#cv-d').value);
        if (!fs.length && !d) { alert('Sube al menos una factura o ticket, o anota el efectivo que devuelves.'); return; }
        if (fs.length && !(c > 0)) { alert('Escribe cuánto suman las facturas que subes.'); return; }
        var b = this; b.disabled = true;
        Promise.all(fs.map(function (f) { return M.subir(f, 'caja-vales'); })).then(function (adj) {
          adj.forEach(function (a) { a.etapa = 'Comprobante'; });
          var comp = r2(Number(v.comprobado || 0) + c), dev = r2(Number(v.devuelto || 0) + d);
          var listo = r2(Number(v.monto_entregado || 0) - comp - dev) <= 0;
          return guardar(v.id, { comprobado: comp, devuelto: dev, comprobantes: (v.comprobantes || []).concat(adj), estado: listo ? 'Comprobado' : 'Entregado' }, 'Comprobación enviada', M.money(c) + ' en ' + adj.length + ' archivo(s)' + (d ? ' · devuelve ' + M.money(d) : '')).then(function () { return listo; });
        }).then(function (listo) {
          M.notificarRol('caja_vales', u().nombre + ' subió comprobantes del vale ' + v.folio + (listo ? ' (ya está completo, listo para cerrar).' : '.'), { tipo: 'caja_vale', modulo: 'Caja chica' });
          ov.remove(); return recargar();
        }).catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      };
    }

    function soporte(v) {
      var ov = M.modal('Soporte de cobro · ' + v.folio, '<div class="tcm-note" style="margin-top:0">Sube el documento donde se le cobra el material al cliente (remisión, factura, pedido…), para que Caja pueda cerrar la comprobación.</div><label class="tcm-lb">Archivos<input type="file" multiple id="cv-s" class="tcm-in" style="padding:5px"></label><label class="tcm-lb">Nota (opcional)<input class="tcm-in" id="cv-n"></label>', '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Subir</button>', 560);
      ov.querySelector('[data-ok]').onclick = function () {
        var fs = Array.from(ov.querySelector('#cv-s').files || []); if (!fs.length) { alert('Elige al menos un archivo.'); return; }
        var b = this; b.disabled = true;
        Promise.all(fs.map(function (f) { return M.subir(f, 'caja-vales'); })).then(function (adj) {
          adj.forEach(function (a) { a.etapa = 'Soporte de cobro'; });
          return guardar(v.id, { soporte_cobro: (v.soporte_cobro || []).concat(adj) }, 'Soporte de cobro subido', ov.querySelector('#cv-n').value.trim());
        }).then(function () { M.notificarRol('caja_vales', 'Ya está el soporte de cobro del vale ' + v.folio + '.', { tipo: 'caja_vale', modulo: 'Caja chica' }); ov.remove(); return recargar(); })
          .catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      };
    }

    function cerrar(v) {
      var p = pendiente(v), ad = p ? (vencido(v) ? r2(p * (1 + RECARGO)) : p) : 0;
      var cuerpo = '<div class="tcm-note" style="margin-top:0">Entregado ' + M.money(v.monto_entregado) + ' · Comprobado ' + M.money(v.comprobado) + ' · Devuelto ' + M.money(v.devuelto) + '.</div>' +
        (p ? '<div class="tcm-err"><b>Faltan ' + M.money(p) + ' por comprobar.</b>Si cierras así, queda un adeudo para descontar a ' + esc(v.solicitante_nombre || '') + ' de <b>' + M.money(ad) + '</b>' + (vencido(v) ? ' (pendiente + 5 % por retraso)' : '') + ' y se registra como préstamo en caja chica.</div>' : '') +
        (!(v.soporte_cobro || []).length ? '<div class="tcm-note">Aún no hay soporte de cobro de Administración de Operaciones.</div>' : '') +
        '<label class="tcm-lb">Nota de cierre (opcional)<input class="tcm-in" id="cv-n"></label>';
      var ov = M.modal('Cerrar vale ' + v.folio, cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b ok" data-ok>Cerrar vale</button>', 560);
      ov.querySelector('[data-ok]').onclick = function () {
        var b = this; b.disabled = true; var yo = u(), nota = ov.querySelector('#cv-n').value.trim(), emp = E().nombre(v.empresa);
        M.sb().then(function (c) {
          var tareas = [];
          if (Number(v.devuelto) > 0) tareas.push(c.from('caja_movimientos').insert({ fecha: M.hoy(), concepto: 'Devolución vale ' + v.folio, categoria: 'VALE', responsable: v.solicitante_nombre, soporte: 'Vale', entrada: r2(v.devuelto), salida: 0, empresa: emp, observacion: 'Sobrante devuelto del vale ' + v.folio, registrado_por: yo.correo, historial: [M.historialItem('Registrado desde vale', v.folio)] }));
          if (ad) tareas.push(c.from('caja_prestamos').insert({ persona: v.solicitante_nombre || v.solicitante_correo, monto: ad, descuento: 0, estado: 'Pendiente', concepto: 'Adeudo vale ' + v.folio + (vencido(v) ? ' (incluye 5 % por retraso)' : ''), empresa: emp, creado_por: yo.correo, historial: [M.historialItem('Registrado desde vale', v.folio)] }));
          return Promise.all(tareas);
        }).then(function (rs) {
          var e = (rs || []).find(function (r) { return r && r.error; }); if (e) throw e.error;
          return guardar(v.id, { estado: 'Cerrado', cerrado_en: new Date().toISOString(), cerrado_por: yo.correo, adeudo: ad || null }, 'Cerrado', (ad ? 'Adeudo ' + M.money(ad) + '. ' : '') + nota);
        }).then(function () {
          if (ad) M.notificarA(v.solicitante_correo, 'Se cerró tu vale ' + v.folio + ' con un adeudo de ' + M.money(ad) + ' que se te descontará.', { tipo: 'caja_vale', modulo: 'Caja chica' });
          ov.remove(); return recargar();
        }).catch(function (e) { b.disabled = false; alert('No se cerró: ' + (e.message || e)); });
      };
    }

    // Vale impreso: mismo contenido que el formato de papel "VALE CAJA CHICA"
    function pdf(v) {
      var J = window.jspdf && window.jspdf.jsPDF; if (!J) { alert('Falta la librería de PDF. Recarga la página.'); return; }
      var emp = E().nombre(v.empresa), col = (window.tcEmpresa ? window.tcEmpresa.color(emp) : '#1D2E73').replace('#', '');
      var rgb = [parseInt(col.slice(0, 2), 16), parseInt(col.slice(2, 4), 16), parseInt(col.slice(4, 6), 16)];
      var d = new J({ orientation: 'landscape', unit: 'mm', format: [140, 216] }), W = 216, x = 12;
      var monto = v.monto_entregado != null ? v.monto_entregado : v.monto;
      var linea = function (et, val, y, x0, x1) { d.setFont('helvetica', 'normal'); d.setFontSize(10.5); d.setTextColor(30, 41, 59); d.text(et, x0, y); var w = d.getTextWidth(et) + 2; d.setFont('helvetica', 'bold'); d.text(String(val || ''), x0 + w + 1, y - 0.8); d.setDrawColor(100, 116, 139); d.line(x0 + w, y + 0.8, x1, y + 0.8); };
      d.setDrawColor(15, 23, 42); d.setLineWidth(0.5); d.rect(6, 6, W - 12, 128);
      d.setFillColor(rgb[0], rgb[1], rgb[2]); d.rect(6, 6, W - 12, 4, 'F');
      d.setFont('helvetica', 'bold'); d.setFontSize(15); d.setTextColor(rgb[0], rgb[1], rgb[2]); d.text(emp, x, 22);
      d.setTextColor(15, 23, 42); d.setFontSize(20); d.text('VALE CAJA CHICA', W / 2 + 10, 22, { align: 'center' });
      d.setFontSize(13); d.setTextColor(231, 64, 43); d.text(v.folio || '', W - 12, 22, { align: 'right' });
      d.setLineWidth(0.2);
      var f = v.entregado_en || v.creado_en; f = f ? new Date(f).toLocaleDateString('es-MX', { day: '2-digit', month: 'long', year: 'numeric' }) : '';
      linea('Fecha:', f, 36, x, 95); linea('Entregado a:', v.solicitante_nombre || '', 36, 100, W - 12);
      linea('Valor entregado:', M.money(monto), 45, x, 110);
      d.setFont('helvetica', 'normal'); d.setFontSize(10.5);
      var txt = 'Recibí la cantidad de ' + M.money(monto) + ' por concepto de viáticos y/o gastos (' + (v.concepto || '') + '), los cuales me comprometo a comprobar con factura a más tardar 3 DÍAS después de realizar el gasto, en el entendido de que de no hacerlo se me descontará el importe más un 5 % por retraso (se puede enviar por WhatsApp, subir al portal o entregar en físico).';
      d.text(d.splitTextToSize(txt, W - 24), x, 54);
      linea('Proyecto y/o estación, área:', [v.proyecto, v.area].filter(Boolean).join(' · '), 82, x, W - 12);
      linea('Fecha de estadía, ciudad/lugar:', [v.estadia, v.ciudad].filter(Boolean).join(' · '), 91, x, W - 12);
      d.setDrawColor(15, 23, 42); d.line(20, 110, 95, 110); d.line(121, 110, 196, 110);
      d.setFont('helvetica', 'bold'); d.setFontSize(11); d.text('Autoriza', 57.5, 116, { align: 'center' }); d.text('Recibe', 158.5, 116, { align: 'center' });
      d.setFont('helvetica', 'normal'); d.setFontSize(9); d.setTextColor(100, 116, 139); d.text(v.solicitante_nombre || '', 158.5, 107, { align: 'center' });
      linea('Monto a pagar con el 5 % adicional:', M.money(r2(monto * (1 + RECARGO))), 127, x, 140);
      d.save('Vale_' + (v.folio || 'caja') + '.pdf');
    }

    window.tcRegistrarModulo({ id: 'caja-vales', titulo: 'Vales de caja chica', orden: 90, icono: 'M4 4h16v16H4zM8 9h8M8 13h8M8 17h5', ayuda: 'Pide efectivo de caja chica y comprueba tus gastos', areas: DEPTOS,
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el, ctx); }); } });
    window.addEventListener('tc-empresa', function () { if (S.el && document.body.contains(S.el) && S.lista) pintar(S.el, S.ctx); });
  }
  iniciar();
})();
