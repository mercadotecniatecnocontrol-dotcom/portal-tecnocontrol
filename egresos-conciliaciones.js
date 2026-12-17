/* ══════════════════════════════════════════════════════════════════════
   egresos-conciliaciones.js — Egresos: proveedores, tarjetas y bancos
   (17-dic-2026 · responsable Idaly González, apoyo Cristi).
   Pestañas registradas en modulos-area.js (Egresos, Administración, Pagos).

   1. Proveedores: se sube el auxiliar de proveedores (Excel de Cristi) y
      queda la lista de facturas por pagar. Cuando Pagos aplica un pago
      (pagos_cuentas_por_pagar en Firestore) el portal sugiere qué factura
      corresponde; Cristi o Idaly la dan de baja. De ahí sale el reporte
      actualizado de proveedores. Tabla: egr_facturas_proveedor.
   2. Tarjetas: se suben los movimientos de Amex, Santander, etc. y se
      relacionan con su factura/compra. Mercado Libre, Airbnb, Amazon, Uber…
      se marcan solos como "factura difícil" con la guía para obtenerla.
      Tabla: egr_tarjeta_movs.
   3. Bancos: control mensual del estado de cuenta que entrega Pagos y acceso
      a la conciliación Excel de Cristi contra el estado de cuenta (la que ya
      existe en Egresos → Cargos y abonos → Comparar dos archivos).
      Tabla: egr_cargas.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__egrConcCargado) return; window.__egrConcCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var ROLES = [['egresos_baja', 'Da de baja facturas pagadas (Cristi, Idaly)'], ['egresos_resp', 'Responsable de Egresos (Idaly)']];
    var DIFICILES = [
      [/mercado ?libre|mercadolibre|meli\b|mercadopago/i, 'Mercado Libre', 'En Mercado Libre: Mis compras → la compra → “Ver factura” o “Solicitar factura” al vendedor. Si el vendedor no factura, pedir el comprobante y marcar “No requiere factura” con autorización.'],
      [/airbnb/i, 'Airbnb', 'En Airbnb: Viajes → la reservación → Recibo. La factura la emite el anfitrión: enviarle mensaje con los datos fiscales; la comisión de servicio la factura Airbnb desde la página de facturación de México.'],
      [/amazon|amzn/i, 'Amazon', 'En Amazon: Mis pedidos → Solicitar factura (CFDI) dentro de los 30 días del mes de la compra.'],
      [/uber|didi|cabify/i, 'Transporte por app', 'En la app: Viajes → el viaje → Solicitar factura (configurar datos fiscales en el perfil de empresa).'],
      [/booking|expedia|hotels\.com|despegar/i, 'Agencia de viajes', 'Pedir la factura al hotel con el folio de reservación o desde la sección de facturación de la agencia.'],
      [/oxxo|7-eleven|seven|walmart|costco|sam'?s|home ?depot|liverpool/i, 'Tienda', 'Facturar en el portal de la tienda con el ticket (tienen límite de días; normalmente dentro del mismo mes).']
    ];
    function dificil(desc) { for (var i = 0; i < DIFICILES.length; i++) if (DIFICILES[i][0].test(desc || '')) return DIFICILES[i]; return null; }
    var EMPRESAS = ['HEDMA Tecnocontrol', 'VH Verificación de Hidrocarburos', 'JOMAR Verificaciones', 'Desarrollos y Construcciones Tecno-Control'];

    /* Lector con mapeo de columnas (se adivina y se puede corregir) */
    function mapeador(titulo, campos, rxEnc, alListo) {
      var ov = M.modal(titulo, '<input type="file" accept=".xlsx,.xls,.xlsm,.csv" id="mp-f" class="tcm-in" style="padding:5px;width:100%"><div id="mp-c" style="margin-top:12px"></div>', '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok disabled>Guardar</button>', 900);
      var filas = null, h = 0, col = {}, archivo = null;
      function pintarMap() {
        var enc = filas[h] || [];
        var datos = leer();
        ov.querySelector('#mp-c').innerHTML = '<div class="tcm-muted" style="margin-bottom:8px">Ya elegí qué columna es cada dato; corrígela si no es la correcta.</div><div class="tcm-grid">' + campos.map(function (c) {
          return '<label class="tcm-lb">' + c[1] + '<select class="tcm-se" data-col="' + c[0] + '"><option value="-1">— no trae —</option>' + enc.map(function (t, j) { return '<option value="' + j + '"' + (col[c[0]] === j ? ' selected' : '') + '>' + esc(t || 'Columna ' + (j + 1)) + '</option>'; }).join('') + '</select></label>';
        }).join('') + '</div><div class="tcm-note">' + datos.length + ' renglones listos para guardar.</div>' +
          '<div class="tcm-tw" style="max-height:260px"><table class="tcm-tb" data-ui-nopage><thead><tr>' + campos.map(function (c) { return '<th>' + c[1] + '</th>'; }).join('') + '</tr></thead><tbody>' + datos.slice(0, 60).map(function (d) { return '<tr>' + campos.map(function (c) { var v = d[c[0]]; return '<td>' + (c[2] === 'num' ? M.money(v) : esc(v == null ? '' : v)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
        ov.querySelectorAll('[data-col]').forEach(function (s) { s.onchange = function () { col[s.getAttribute('data-col')] = Number(s.value); pintarMap(); }; });
        ov.querySelector('[data-ok]').disabled = !datos.length;
      }
      function leer() {
        var out = [];
        for (var i = h + 1; i < filas.length; i++) {
          var r = filas[i], o = {}, algo = false;
          campos.forEach(function (c) { var j = col[c[0]]; if (j == null || j < 0) return; var v = r[j]; if (v === '' || v == null) return; o[c[0]] = c[2] === 'num' ? M.num(v) : c[2] === 'fecha' ? (M.fechaDe(v) || null) : String(v).trim(); algo = true; });
          if (!algo || /^(total|suma|saldo (inicial|final|anterior))/i.test(M.norm(r.join(' ')))) continue;
          if (campos.some(function (c) { return c[3] && !o[c[0]]; })) continue; // obligatorios
          out.push(o);
        }
        return out;
      }
      ov.querySelector('#mp-f').onchange = function () {
        archivo = this.files[0]; if (!archivo) return;
        M.leerTabla(archivo).then(function (f) {
          filas = f; h = M.encabezado(filas, rxEnc); var enc = filas[h] || []; col = {};
          campos.forEach(function (c) { col[c[0]] = M.columna(enc, c[4]); });
          pintarMap();
        }).catch(function (e) { alert('No pude leer el archivo: ' + (e.message || e)); });
      };
      ov.querySelector('[data-ok]').onclick = function () { var b = this; b.disabled = true; b.textContent = 'Guardando…'; Promise.resolve(alListo(leer(), archivo, ov)).catch(function (e) { b.disabled = false; b.textContent = 'Guardar'; alert('No se guardó: ' + (e.message || e)); }); };
      return ov;
    }

    /* ───────── 1. PROVEEDORES ───────── */
    var P = { lista: null, pagos: [], err: null, tab: 'pend', q: '', prov: '', sel: new Set() };
    function cargarProv() {
      var a = M.sb().then(function (c) { return c.from('egr_facturas_proveedor').select('*').order('vencimiento', { ascending: true, nullsFirst: false }).limit(5000); })
        .then(function (r) { if (r.error) throw r.error; P.lista = r.data || []; P.err = null; }).catch(function (e) { P.err = e; P.lista = []; });
      var b = cargarPagosAplicados();
      return Promise.all([a, b]);
    }
    function cargarPagosAplicados() {
      if (!window.db) return Promise.resolve();
      return (window.tcFSPuente ? window.tcFSPuente() : import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js')).then(function (fs) {
        return fs.getDocs(fs.collection(window.db, 'pagos_cuentas_por_pagar'));
      }).then(function (snap) {
        P.pagos = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return /pagad/i.test(x.estatusPago || ''); });
      }).catch(function (e) { console.warn('[egresos] pagos aplicados:', e.message || e); P.pagos = []; });
    }
    function saldo(x) { return x.estado === 'Pagada' ? 0 : Number(x.saldo != null ? x.saldo : x.importe || 0); }
    // Montos en su moneda (Cristi maneja MXN, USD y EUR): los totales en pesos solo suman MXN y aparte se muestran USD/EUR.
    function esMXN(x) { return !x.moneda || x.moneda === 'MXN'; }
    function fmt(x, v) { return esMXN(x) ? M.money(v) : Number(v || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + x.moneda; }
    function totMon(l, f) { var t = { MXN: 0, USD: 0, EUR: 0 }; l.forEach(function (x) { var m = x.moneda || 'MXN'; t[m] = (t[m] || 0) + f(x); }); return t; }
    function txtMon(t) { return ['USD', 'EUR'].filter(function (m) { return t[m]; }).map(function (m) { return '+ ' + Number(t[m]).toLocaleString('es-MX', { maximumFractionDigits: 0 }) + ' ' + m; }).join(' · '); }
    function pagosSinBaja() {
      var usados = new Set((P.lista || []).map(function (x) { return x.pago_ref_id; }).filter(Boolean));
      return (P.pagos || []).filter(function (p) { return !usados.has(p.id); });
    }
    function sugerir(p) {
      var np = M.norm(p.proveedor), m = Number(p.monto || 0);
      return (P.lista || []).filter(function (x) { return x.estado !== 'Pagada' && Math.abs(saldo(x) - m) <= 1 && (M.norm(x.proveedor).indexOf(np.slice(0, 8)) >= 0 || np.indexOf(M.norm(x.proveedor).slice(0, 8)) >= 0); });
    }
    function pintarProv(el, ctx) {
      if (P.err) { el.innerHTML = M.errorHTML(P.err); return; }
      var L = P.lista || [], hoy = M.hoy(), q = M.norm(P.q);
      var pend = L.filter(function (x) { return x.estado !== 'Pagada' && x.estado !== 'Falta factura'; });
      var venc = pend.filter(function (x) { return x.vencimiento && x.vencimiento < hoy; });
      var falta = L.filter(function (x) { return x.estado === 'Falta factura'; });
      var psb = pagosSinBaja();
      ctx.contador('egr-prov', psb.length);
      var base = P.tab === 'pend' ? pend : P.tab === 'venc' ? venc : P.tab === 'falta' ? falta : P.tab === 'pag' ? L.filter(function (x) { return x.estado === 'Pagada'; }) : P.tab === 'rep' ? pend : L;
      var l = base.filter(function (x) { return (!P.prov || x.proveedor === P.prov) && (!q || M.norm([x.proveedor, x.rfc, x.folio, x.uuid, x.notas].join(' ')).indexOf(q) >= 0); });
      var porProv = {}; pend.forEach(function (x) { var k = (x.proveedor || '—') + '|' + (x.moneda || 'MXN'); var o = porProv[k] || (porProv[k] = { p: x.proveedor || '—', moneda: x.moneda || 'MXN', rfc: x.rfc, saldo: 0, venc: 0, n: 0, prox: null }); o.saldo += saldo(x); o.n++; if (x.vencimiento && x.vencimiento < hoy) o.venc += saldo(x); if (x.vencimiento && x.vencimiento >= hoy && (!o.prox || x.vencimiento < o.prox)) o.prox = x.vencimiento; });
      var rep = Object.keys(porProv).map(function (k) { return porProv[k]; }).filter(function (o) { return !q || M.norm(o.p + ' ' + o.rfc).indexOf(q) >= 0; }).sort(function (a, b) { return M.norm(a.p).localeCompare(M.norm(b.p)); });
      var puede = M.tieneRol('egresos_baja');
      var tabs = [['pend', 'Por pagar', pend.length], ['venc', 'Vencidas', venc.length], ['falta', 'Falta factura', falta.length], ['pag', 'Pagadas', L.length - pend.length - falta.length], ['rep', 'Reporte por proveedor', rep.length]];
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Proveedores · auxiliar y facturas pagadas</h3><p>Sube el auxiliar de proveedores; cuando Pagos aplica un pago, aquí aparece con la factura que le corresponde para que ' + esc(M.nombresRol('egresos_baja')) + ' la den de baja. El reporte por proveedor siempre queda al día.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-roles>' + svg(IC.user) + 'Responsables</button><button type="button" class="tcm-b" data-imp>' + svg(IC.subir) + 'Subir auxiliar de proveedores</button><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button><button type="button" class="tcm-b pri" data-nueva>' + svg(IC.mas) + 'Factura</button></div></div>' +
        '<div class="tcm-kpis"><button type="button" class="tcm-kpi" data-tab="pend"><small>Por pagar (pesos)</small><b>' + M.money(totMon(pend, saldo).MXN) + '</b><span>' + pend.length + ' facturas ' + esc(txtMon(totMon(pend, saldo))) + '</span></button><button type="button" class="tcm-kpi" data-tab="venc"><small>Vencido (pesos)</small><b style="color:#DC2626">' + M.money(totMon(venc, saldo).MXN) + '</b><span>' + venc.length + ' facturas ' + esc(txtMon(totMon(venc, saldo))) + '</span></button><button type="button" class="tcm-kpi" data-tab="falta"><small>Falta factura</small><b>' + falta.length + '</b><span>Pagos sin CFDI</span></button><div class="tcm-kpi"><small>Pagos por dar de baja</small><b style="color:' + (psb.length ? '#E7402B' : '#15803D') + '">' + psb.length + '</b><span>Aplicados por Pagos</span></div></div>' +
        (psb.length ? '<div class="tcm-sec" style="color:#E7402B">Pagos que ya aplicó Pagos · falta dar de baja la factura</div><div class="tcm-tw" style="margin-bottom:14px"><table class="tcm-tb" data-ui-nopage><thead><tr><th>Pago</th><th>Proveedor</th><th class="r">Monto</th><th>Fecha</th><th>Factura sugerida</th><th></th></tr></thead><tbody>' + psb.slice(0, 50).map(function (p) {
          var s = sugerir(p);
          return '<tr><td><b>' + esc(p.folio || p.id.slice(0, 8)) + '</b></td><td>' + esc(p.proveedor || '—') + '</td><td class="r">' + M.money(p.monto) + '</td><td>' + M.fecha(p.fechaPago) + '</td><td>' + (s.length ? '<select class="tcm-se" data-sug="' + p.id + '">' + s.map(function (x) { return '<option value="' + x.id + '">' + esc((x.folio || x.uuid || '').slice(0, 20) + ' · ' + M.money(saldo(x))) + '</option>'; }).join('') + '<option value="">Elegir otra…</option></select>' : '<span class="tcm-muted">Sin coincidencia exacta</span>') + '</td>' +
            '<td class="tcm-ac">' + (puede ? '<button type="button" class="tcm-b ok" data-bajapago="' + p.id + '">' + svg(IC.ok) + 'Dar de baja</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '') +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (P.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:240px" placeholder="Buscar proveedor, RFC, folio, UUID…" value="' + esc(P.q) + '" data-q>' +
        '<select class="tcm-se" data-prov><option value="">Todos los proveedores</option>' + Array.from(new Set(L.map(function (x) { return x.proveedor; }).filter(Boolean))).sort().map(function (p) { return '<option' + (P.prov === p ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select>' +
        (P.sel.size && puede ? '<button type="button" class="tcm-b ok" data-bajasel>' + svg(IC.ok) + 'Dar de baja ' + P.sel.size + ' seleccionadas</button>' : '') + '</div>' +
        (P.tab === 'rep'
          ? (rep.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Proveedor</th><th>RFC</th><th class="r">Facturas</th><th class="r">Saldo</th><th class="r">Vencido</th><th>Próximo vencimiento</th></tr></thead><tbody>' + rep.map(function (o) { return '<tr><td><b>' + esc(o.p) + '</b></td><td>' + esc(o.rfc || '') + '</td><td class="r">' + o.n + '</td><td class="r"><b>' + fmt(o, o.saldo) + '</b></td><td class="r" style="color:' + (o.venc ? '#DC2626' : '#94A3B8') + '">' + fmt(o, o.venc) + '</td><td>' + M.fecha(o.prox) + '</td></tr>'; }).join('') + '<tr><td colspan="3"><b>Total en pesos</b><small>' + esc(txtMon(totMon(rep, function (o) { return o.saldo; }))) + '</small></td><td class="r"><b>' + M.money(totMon(rep, function (o) { return o.saldo; }).MXN) + '</b></td><td class="r"><b>' + M.money(totMon(rep, function (o) { return o.venc; }).MXN) + '</b></td><td></td></tr></tbody></table></div>' : M.vacio('Sin saldos', ''))
          : (l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr>' + (puede && P.tab !== 'pag' ? '<th style="width:28px"></th>' : '') + '<th>Proveedor</th><th>Factura</th><th>Fecha</th><th>Vence</th><th class="r">Importe</th><th class="r">Saldo</th><th>Estado</th><th></th></tr></thead><tbody>' + l.map(function (x) {
            var d = x.vencimiento ? M.diasEntre(x.vencimiento) : null;
            return '<tr>' + (puede && P.tab !== 'pag' ? '<td><input type="checkbox" data-chk="' + x.id + '"' + (P.sel.has(String(x.id)) ? ' checked' : '') + (x.estado === 'Pagada' ? ' disabled' : '') + '></td>' : '') +
              '<td><b>' + esc(x.proveedor) + '</b><small>' + esc(x.rfc || '') + (x.empresa ? ' · ' + esc(x.empresa) : '') + '</small></td><td><span style="font-family:monospace">' + esc(x.folio || '—') + '</span><small>' + esc((x.uuid || '').slice(0, 13)) + (x.uuid ? '…' : '') + '</small></td>' +
              '<td>' + M.fecha(x.fecha) + '</td><td>' + M.fecha(x.vencimiento) + (x.estado !== 'Pagada' && d > 0 ? '<small style="color:#DC2626">' + d + ' días vencida</small>' : '') + '</td><td class="r">' + fmt(x, x.importe) + '</td><td class="r"><b>' + fmt(x, saldo(x)) + '</b></td>' +
              '<td>' + M.badge(x.estado || 'Pendiente', x.estado === 'Pagada' ? 'ok' : x.estado === 'Falta factura' ? 'bad' : d > 0 ? 'bad' : 'warn') + (x.estado === 'Pagada' ? '<small>' + M.fecha(x.pago_fecha) + ' · ' + esc(x.dado_baja_nombre || '') + '</small>' : '') + '</td>' +
              '<td class="tcm-ac"><button type="button" class="tcm-ib" title="Ver, editar o dar de baja" data-ver="' + x.id + '">' + svg(IC.ver, 15) + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : M.vacio('Sin facturas aquí', L.length ? 'Cambia el filtro.' : 'Sube el auxiliar de proveedores para empezar.')));
      var re = function () { pintarProv(el, ctx); };
      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { P.tab = b.getAttribute('data-tab'); P.sel.clear(); re(); }; });
      el.querySelector('[data-prov]').onchange = function () { P.prov = this.value; re(); };
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { P.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { re(); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelectorAll('[data-chk]').forEach(function (c) { c.onchange = function () { var id = c.getAttribute('data-chk'); if (c.checked) P.sel.add(id); else P.sel.delete(id); re(); }; });
      el.querySelector('[data-roles]').onclick = function () { M.editarRoles(ROLES, re); };
      el.querySelector('[data-nueva]').onclick = function () { verFactura(null, el, ctx); };
      el.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { verFactura(b.getAttribute('data-ver'), el, ctx); }; });
      var bs = el.querySelector('[data-bajasel]'); if (bs) bs.onclick = function () { darBaja(Array.from(P.sel), null, el, ctx); };
      el.querySelectorAll('[data-bajapago]').forEach(function (b) {
        b.onclick = function () {
          var pid = b.getAttribute('data-bajapago'), p = P.pagos.find(function (z) { return z.id === pid; }), s = el.querySelector('[data-sug="' + pid + '"]');
          var fid = s && s.value; if (!fid) { var t = prompt('Escribe el folio o UUID de la factura que se pagó con ' + (p.folio || '') + ':'); if (!t) return; var f = (P.lista || []).find(function (x) { return x.estado !== 'Pagada' && (M.norm(x.folio) === M.norm(t) || M.norm(x.uuid) === M.norm(t)); }); if (!f) { alert('No encontré esa factura entre las pendientes.'); return; } fid = f.id; }
          darBaja([fid], p, el, ctx);
        };
      });
      el.querySelector('[data-imp]').onclick = function () { importarAux(el, ctx); };
      el.querySelector('[data-csv]').onclick = function () {
        if (P.tab === 'rep') return M.csv('reporte_proveedores', [['Proveedor', 'RFC', 'Moneda', 'Facturas', 'Saldo', 'Vencido', 'Próximo vencimiento']].concat(rep.map(function (o) { return [o.p, o.rfc, o.moneda, o.n, o.saldo.toFixed(2), o.venc.toFixed(2), o.prox]; })));
        M.csv('facturas_proveedores', [['Empresa', 'Proveedor', 'RFC', 'Folio', 'UUID', 'Fecha', 'Vencimiento', 'Moneda', 'Importe', 'Saldo', 'Estado', 'Fecha de pago', 'Referencia', 'Dio de baja', 'Notas']].concat(l.map(function (x) { return [x.empresa, x.proveedor, x.rfc, x.folio, x.uuid, x.fecha, x.vencimiento, x.moneda || 'MXN', x.importe, saldo(x), x.estado, x.pago_fecha, x.pago_referencia, x.dado_baja_nombre, x.notas]; })));
      };
    }
    function darBaja(ids, pago, el, ctx) {
      var fs = (P.lista || []).filter(function (x) { return ids.indexOf(String(x.id)) >= 0; });
      var tot = fs.reduce(function (t, x) { return t + saldo(x); }, 0);
      var ov = M.modal('Dar de baja como pagada' + (fs.length > 1 ? 's' : ''), '<div class="tcm-note">' + fs.length + ' factura(s) por ' + M.money(tot) + (pago ? ' · pago ' + esc(pago.folio || '') + ' de ' + M.money(pago.monto) : '') + '</div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Fecha de pago<input class="tcm-in" type="date" id="bj-f" value="' + esc((pago && String(pago.fechaPago || '').slice(0, 10)) || M.hoy()) + '"></label><label class="tcm-lb">Referencia / transferencia<input class="tcm-in" id="bj-r" value="' + esc((pago && (pago.referencia || pago.folio)) || '') + '"></label><label class="tcm-lb">Cuenta o tarjeta de pago<input class="tcm-in" id="bj-c" placeholder="Ej. Banorte 1234, Amex"></label></div>' +
        '<label class="tcm-lb">Comprobante de pago (opcional)<input type="file" id="bj-a" class="tcm-in" style="padding:5px"></label>', '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b ok" data-ok>' + svg(IC.ok) + 'Dar de baja</button>', 620);
      ov.querySelector('[data-ok]').onclick = function () {
        var b = this; b.disabled = true; var u = M.usuario(), f = ov.querySelector('#bj-a').files[0];
        (f ? M.subir(f, 'egresos/pagos') : Promise.resolve(null)).then(function (adj) {
          return M.sb().then(function (c) {
            return Promise.all(fs.map(function (x) {
              return c.from('egr_facturas_proveedor').update({ estado: 'Pagada', saldo: 0, pago_fecha: ov.querySelector('#bj-f').value || M.hoy(), pago_referencia: ov.querySelector('#bj-r').value.trim() || null, pago_cuenta: ov.querySelector('#bj-c').value.trim() || null, pago_ref_id: pago ? pago.id : x.pago_ref_id || null,
                dado_baja_por: u.correo, dado_baja_nombre: u.nombre, dado_baja_en: new Date().toISOString(), adjuntos: (x.adjuntos || []).concat(adj ? [adj] : []),
                historial: (x.historial || []).concat([M.historialItem('Dada de baja como pagada', (pago ? 'Pago ' + (pago.folio || pago.id) + ' de Pagos. ' : '') + 'Saldo anterior ' + M.money(saldo(x)))]), actualizado_en: new Date().toISOString() }).eq('id', x.id);
            }));
          });
        }).then(function (rs) { var e = rs.find(function (r) { return r.error; }); if (e) throw e.error; ov.remove(); P.sel.clear(); return cargarProv(); }).then(function () { pintarProv(el, ctx); })
          .catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      };
    }
    var CAMPOS_F = [['proveedor', 'Proveedor', 'text'], ['rfc', 'RFC', 'text'], ['folio', 'Folio / serie', 'text'], ['uuid', 'UUID', 'text'], ['fecha', 'Fecha', 'date'], ['vencimiento', 'Vencimiento', 'date'], ['importe', 'Importe', 'number'], ['saldo', 'Saldo', 'number'], ['moneda', 'Moneda', 'text'], ['requisicion_folio', 'Requisición / OC', 'text']];
    function verFactura(id, el, ctx) {
      var x = id ? (P.lista || []).find(function (z) { return String(z.id) === String(id); }) : { estado: 'Pendiente', moneda: 'MXN', empresa: EMPRESAS[0] };
      var cuerpo = '<div class="tcm-grid">' + CAMPOS_F.map(function (c) { return '<label class="tcm-lb">' + c[1] + '<input class="tcm-in" type="' + c[2] + '" data-c="' + c[0] + '" value="' + esc(x[c[0]] == null ? '' : x[c[0]]) + '"' + (c[2] === 'number' ? ' step="0.01"' : '') + '></label>'; }).join('') +
        '<label class="tcm-lb">Empresa<select class="tcm-se" data-c="empresa">' + EMPRESAS.map(function (e) { return '<option' + (x.empresa === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</select></label>' +
        '<label class="tcm-lb">Estado<select class="tcm-se" data-c="estado">' + ['Pendiente', 'Falta factura', 'Pagada'].map(function (e) { return '<option' + (x.estado === e ? ' selected' : '') + '>' + e + '</option>'; }).join('') + '</select></label></div>' +
        '<label class="tcm-lb">Notas<textarea class="tcm-ta" data-c="notas">' + esc(x.notas || '') + '</textarea></label><label class="tcm-lb">Adjuntar XML / PDF<input type="file" multiple id="vf-a" class="tcm-in" style="padding:5px"></label>' +
        (id ? '<div class="tcm-sec">Documentos</div>' + M.adjuntosHTML(x.adjuntos) + '<div class="tcm-sec">Historial</div>' + M.historialHTML(x.historial) : '');
      var ov = M.modal(id ? (x.proveedor + ' · ' + (x.folio || '')) : 'Nueva factura de proveedor', cuerpo, '<button type="button" class="tcm-b" data-x>Cerrar</button><button type="button" class="tcm-b pri" data-ok>Guardar</button>', 820);
      ov.querySelector('[data-ok]').onclick = function () {
        var n = {}; ov.querySelectorAll('[data-c]').forEach(function (i) { var v = i.value.trim(); n[i.getAttribute('data-c')] = i.type === 'number' ? (v === '' ? null : Number(v)) : (v || null); });
        if (!n.proveedor) { alert('Escribe el proveedor.'); return; }
        if (n.saldo == null) n.saldo = n.importe;
        var b = this; b.disabled = true;
        Promise.all(Array.from(ov.querySelector('#vf-a').files || []).map(function (f) { return M.subir(f, 'egresos/facturas'); })).then(function (adj) {
          n.adjuntos = (x.adjuntos || []).concat(adj); n.origen = x.origen || 'manual';
          n.historial = (x.historial || []).concat([M.historialItem(id ? 'Editada' : 'Registrada a mano', '')]); n.actualizado_en = new Date().toISOString();
          return M.sb().then(function (c) { return id ? c.from('egr_facturas_proveedor').update(n).eq('id', id) : c.from('egr_facturas_proveedor').insert(n); });
        }).then(function (r) { if (r.error) throw r.error; ov.remove(); return cargarProv(); }).then(function () { pintarProv(el, ctx); }).catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      };
    }
    function importarAux(el, ctx) {
      var campos = [['proveedor', 'Proveedor', 'text', true, /proveedor|nombre|razon social|beneficiario/], ['rfc', 'RFC', 'text', false, /^rfc/], ['folio', 'Folio / factura', 'text', false, /folio|factura|documento|serie/], ['uuid', 'UUID', 'text', false, /uuid|folio fiscal/], ['fecha', 'Fecha', 'fecha', false, /^fecha$|fecha (doc|factura|emision)|^fecha/], ['vencimiento', 'Vencimiento', 'fecha', false, /venc/], ['importe', 'Importe en pesos', 'num', false, /^mxn|importe|^total|cargo|monto/], ['usd', 'Importe en dólares', 'num', false, /^usd|dolar/], ['eur', 'Importe en euros', 'num', false, /^eur/], ['saldo', 'Saldo pendiente', 'num', false, /^saldo|por pagar/],
        ['estado_pago', 'Estado de pago (Pagada / Parcial / Pendiente)', 'text', false, /estado|^pagad/], ['responsable', 'Responsable', 'text', false, /respon/], ['observacion', 'Observación', 'text', false, /observ|columna ?2/]];
      mapeador('Subir auxiliar de proveedores', campos, /proveedor|emisor|rfc|folio|factura|importe|saldo|venc|uuid|mxn|usd/, function (datos, archivo, ov) {
        // Formato de Cristi: un monto en MXN, USD o EUR; estado PAGADA/PARCIAL/PENDIENTE; responsable y observación.
        datos = datos.map(function (o) {
          if (!o.importe && o.usd) { o.importe = o.usd; o.moneda = 'USD'; } else if (!o.importe && o.eur) { o.importe = o.eur; o.moneda = 'EUR'; } else o.moneda = 'MXN';
          var ep = M.norm(o.estado_pago), notas = [ep === 'parcial' ? 'Pago parcial' : '', o.responsable ? 'Responsable: ' + o.responsable : '', o.observacion || ''].filter(Boolean).join(' · ');
          var r = { proveedor: o.proveedor, rfc: o.rfc || null, folio: o.folio || null, uuid: o.uuid || (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(o.folio || '') ? o.folio : null), fecha: o.fecha || null, vencimiento: o.vencimiento || null, importe: o.importe, saldo: o.saldo != null ? o.saldo : (/^pagad/.test(ep) ? 0 : o.importe), moneda: o.moneda, notas: notas || null };
          return r;
        }).filter(function (o) { return o.importe; });
        var u = M.usuario(), clave = function (o) { return o.uuid ? 'u:' + M.norm(o.uuid) : 'f:' + M.norm(o.proveedor) + '|' + M.norm(o.folio); };
        var prev = {}; (P.lista || []).forEach(function (x) { prev[clave(x)] = x; });
        return M.sb().then(function (c) {
          return c.from('egr_cargas').insert({ tipo: 'auxiliar', archivo_nombre: archivo.name, filas: datos.length, hecho_por: u.correo, hecho_nombre: u.nombre }).select().single().then(function (r) {
            if (r.error) throw r.error; var cid = r.data.id, nuevas = [], upd = [];
            datos.forEach(function (o) {
              var p = prev[clave(o)];
              if (o.saldo == null) o.saldo = o.importe;
              if (p) { if (p.estado !== 'Pagada' && Number(p.saldo) !== Number(o.saldo)) upd.push(c.from('egr_facturas_proveedor').update({ saldo: o.saldo, vencimiento: o.vencimiento || p.vencimiento, carga_id: cid, historial: (p.historial || []).concat([M.historialItem('Saldo actualizado por auxiliar', M.money(p.saldo) + ' → ' + M.money(o.saldo))]), actualizado_en: new Date().toISOString() }).eq('id', p.id)); }
              else nuevas.push(Object.assign({}, o, { estado: Number(o.saldo) <= 0.5 ? 'Pagada' : 'Pendiente', origen: 'auxiliar', carga_id: cid, historial: [M.historialItem('Cargada desde auxiliar', archivo.name)] }));
            });
            var lotes = []; for (var i = 0; i < nuevas.length; i += 500) lotes.push(c.from('egr_facturas_proveedor').insert(nuevas.slice(i, i + 500)));
            var enArchivo = {}; datos.forEach(function (o) { enArchivo[clave(o)] = 1; });
            var yaNo = (P.lista || []).filter(function (x) { return x.estado === 'Pendiente' && x.origen === 'auxiliar' && !enArchivo[clave(x)]; });
            return Promise.all(lotes.concat(upd)).then(function (rs) { var e = rs.find(function (z) { return z.error; }); if (e) throw e.error;
              alert(nuevas.length + ' facturas nuevas y ' + upd.length + ' saldos actualizados.' + (yaNo.length ? '\n\n' + yaNo.length + ' facturas pendientes ya no vienen en este corte: probablemente se pagaron. Revísalas en "Por pagar" y dalas de baja.' : '')); });
          });
        }).then(function () { ov.remove(); return cargarProv(); }).then(function () { pintarProv(el, ctx); });
      });
    }

    /* ───────── 2. TARJETAS DE CRÉDITO ───────── */
    var T = { lista: null, facts: [], err: null, tab: 'sin', q: '', tarjeta: '' };
    function cargarTar() {
      return Promise.all([
        M.sb().then(function (c) { return c.from('egr_tarjeta_movs').select('*').order('fecha', { ascending: false }).limit(5000); }).then(function (r) { if (r.error) throw r.error; T.lista = r.data || []; T.err = null; }).catch(function (e) { T.err = e; T.lista = []; }),
        P.lista ? Promise.resolve() : cargarProv()
      ]);
    }
    function candidatos(m) {
      return (P.lista || []).filter(function (x) { return Math.abs(Number(x.importe || 0) - Number(m.importe || 0)) <= 1 && (!m.fecha || !x.fecha || Math.abs(M.diasEntre(x.fecha, m.fecha)) <= 10); });
    }
    function pintarTar(el, ctx) {
      if (T.err) { el.innerHTML = M.errorHTML(T.err); return; }
      var L = (T.lista || []).filter(function (x) { return Number(x.importe) > 0; }), q = M.norm(T.q);
      var sin = L.filter(function (x) { return x.estado === 'Sin factura'; }), dif = L.filter(function (x) { return x.estado === 'Factura difícil'; }), conc = L.filter(function (x) { return x.estado === 'Conciliado'; });
      ctx.contador('egr-tar', sin.length + dif.length);
      var base = T.tab === 'sin' ? sin : T.tab === 'dif' ? dif : T.tab === 'conc' ? conc : T.tab === 'nr' ? L.filter(function (x) { return x.estado === 'No requiere factura'; }) : L;
      var l = base.filter(function (x) { return (!T.tarjeta || x.tarjeta === T.tarjeta) && (!q || M.norm([x.descripcion, x.referencia, x.tarjeta, x.requisicion_folio, x.factura_uuid, x.nota].join(' ')).indexOf(q) >= 0); });
      var tarjetas = Array.from(new Set(L.map(function (x) { return x.tarjeta; }).filter(Boolean))).sort();
      var pct = L.length ? Math.round(conc.length / L.length * 100) : 0;
      var tabs = [['sin', 'Sin factura', sin.length], ['dif', 'Factura difícil', dif.length], ['conc', 'Conciliados', conc.length], ['nr', 'No requiere', L.filter(function (x) { return x.estado === 'No requiere factura'; }).length], ['todos', 'Todos', L.length]];
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Tarjetas de crédito · gastos contra facturas</h3><p>Sube los movimientos de Amex, Santander u otra tarjeta y relaciona cada cargo con su factura o compra. Las compras de Mercado Libre, Airbnb, Amazon, Uber y similares se marcan solas como “factura difícil” con la guía para conseguirla.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-auto title="Busca la factura con el mismo importe y fecha cercana">' + svg(IC.link) + 'Conciliar automático</button><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button><button type="button" class="tcm-b pri" data-imp>' + svg(IC.subir) + 'Subir movimientos</button></div></div>' +
        '<div class="tcm-kpis"><button type="button" class="tcm-kpi" data-tab="sin"><small>Sin factura</small><b style="color:#DC2626">' + M.money(sin.reduce(function (t, x) { return t + Number(x.importe); }, 0)) + '</b><span>' + sin.length + ' cargos</span></button><button type="button" class="tcm-kpi" data-tab="dif"><small>Factura difícil</small><b>' + dif.length + '</b><span>Mercado Libre, Airbnb…</span></button><button type="button" class="tcm-kpi" data-tab="conc"><small>Conciliado</small><b>' + pct + '%</b><span>' + conc.length + ' de ' + L.length + ' cargos</span></button></div>' +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (T.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:240px" placeholder="Buscar comercio, referencia, UUID…" value="' + esc(T.q) + '" data-q><select class="tcm-se" data-tj><option value="">Todas las tarjetas</option>' + tarjetas.map(function (t) { return '<option' + (T.tarjeta === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select></div>' +
        (l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Fecha</th><th>Tarjeta</th><th>Comercio / concepto</th><th class="r">Importe</th><th>Estado</th><th>Factura / compra</th><th></th></tr></thead><tbody>' + l.map(function (x) {
          var cand = x.estado === 'Conciliado' ? [] : candidatos(x);
          return '<tr><td>' + M.fecha(x.fecha) + '</td><td>' + esc(x.tarjeta || '') + '</td><td><b>' + esc(x.descripcion || '—') + '</b><small>' + esc(x.referencia || '') + (x.comercio_tipo ? ' · ' + esc(x.comercio_tipo) : '') + '</small></td><td class="r">' + M.money(x.importe) + '</td>' +
            '<td>' + M.badge(x.estado, x.estado === 'Conciliado' ? 'ok' : x.estado === 'Factura difícil' ? 'warn' : x.estado === 'No requiere factura' ? 'gris' : 'bad') + '</td>' +
            '<td>' + (x.factura_uuid || x.factura_folio ? esc(x.factura_folio || '') + '<small>' + esc((x.factura_uuid || '').slice(0, 13)) + '</small>' : cand.length ? '<small style="color:#1D4ED8">' + cand.length + ' posible(s) factura(s)</small>' : '—') + (x.requisicion_folio ? '<small>Compra ' + esc(x.requisicion_folio) + '</small>' : '') + '</td>' +
            '<td class="tcm-ac"><button type="button" class="tcm-ib" title="Relacionar con factura o compra" data-mov="' + x.id + '">' + svg(IC.link, 15) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : M.vacio('Sin movimientos aquí', L.length ? 'Cambia el filtro.' : 'Sube el estado de cuenta de la tarjeta (Excel o CSV) para empezar.'));
      var re = function () { pintarTar(el, ctx); };
      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { T.tab = b.getAttribute('data-tab'); re(); }; });
      el.querySelector('[data-tj]').onchange = function () { T.tarjeta = this.value; re(); };
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { T.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { re(); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelectorAll('[data-mov]').forEach(function (b) { b.onclick = function () { movimiento(b.getAttribute('data-mov'), el, ctx); }; });
      el.querySelector('[data-imp]').onclick = function () { importarTar(el, ctx); };
      el.querySelector('[data-auto]').onclick = function () {
        var usados = new Set(L.map(function (x) { return x.factura_id; }).filter(Boolean)), u = M.usuario(), ups = [];
        sin.concat(dif).forEach(function (m) { var c = candidatos(m).filter(function (f) { return !usados.has(f.id); }); if (c.length === 1) { usados.add(c[0].id); ups.push([m, c[0]]); } });
        if (!ups.length) { alert('No encontré coincidencias únicas (mismo importe y fecha cercana). Relaciónalas a mano con el botón de cada cargo.'); return; }
        if (!confirm('Encontré ' + ups.length + ' cargos con una sola factura posible. ¿Relacionarlos?')) return;
        M.sb().then(function (c) { return Promise.all(ups.map(function (p) { return c.from('egr_tarjeta_movs').update({ estado: 'Conciliado', factura_id: p[1].id, factura_folio: p[1].folio, factura_uuid: p[1].uuid, conciliado_por: u.correo, conciliado_en: new Date().toISOString(), nota: 'Conciliado automático (importe y fecha)' }).eq('id', p[0].id); })); })
          .then(function () { return cargarTar(); }).then(re).catch(function (e) { alert('Error: ' + (e.message || e)); });
      };
      el.querySelector('[data-csv]').onclick = function () { M.csv('tarjetas_conciliacion', [['Fecha', 'Tarjeta', 'Comercio', 'Referencia', 'Importe', 'Tipo', 'Estado', 'Factura', 'UUID', 'Compra', 'Nota']].concat(l.map(function (x) { return [x.fecha, x.tarjeta, x.descripcion, x.referencia, x.importe, x.comercio_tipo, x.estado, x.factura_folio, x.factura_uuid, x.requisicion_folio, x.nota]; }))); };
    }
    function movimiento(id, el, ctx) {
      var x = (T.lista || []).find(function (z) { return String(z.id) === String(id); }); if (!x) return;
      var cand = candidatos(x), d = dificil(x.descripcion);
      var cuerpo = '<div class="tcm-dl"><div><small>Fecha</small><span>' + M.fecha(x.fecha) + '</span></div><div><small>Tarjeta</small><span>' + esc(x.tarjeta || '') + '</span></div><div><small>Comercio</small><span>' + esc(x.descripcion || '') + '</span></div><div><small>Importe</small><span>' + M.money(x.importe) + '</span></div></div>' +
        (d ? '<div class="tcm-note" style="margin-top:12px"><b>' + esc(d[1]) + ':</b> ' + esc(d[2]) + '</div>' : '') +
        '<div class="tcm-sec">Facturas con el mismo importe y fecha cercana</div>' + (cand.length ? cand.map(function (f) { return '<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;margin-bottom:6px"><input type="radio" name="mv-f" value="' + f.id + '"' + (x.factura_id === f.id ? ' checked' : '') + '>' + esc(f.proveedor) + ' · ' + esc(f.folio || '') + ' · ' + M.fecha(f.fecha) + ' · ' + M.money(f.importe) + '</label>'; }).join('') : '<div class="tcm-muted">Ninguna. Puedes escribir los datos de la factura abajo o adjuntarla.</div>') +
        '<div class="tcm-grid" style="margin-top:8px"><label class="tcm-lb">Folio de factura<input class="tcm-in" id="mv-fol" value="' + esc(x.factura_folio || '') + '"></label><label class="tcm-lb">UUID<input class="tcm-in" id="mv-uuid" value="' + esc(x.factura_uuid || '') + '"></label><label class="tcm-lb">Requisición / compra relacionada<input class="tcm-in" id="mv-req" value="' + esc(x.requisicion_folio || '') + '" placeholder="Ej. RC-0081"></label></div>' +
        '<label class="tcm-lb">Adjuntar factura (XML / PDF) o comprobante<input type="file" multiple id="mv-a" class="tcm-in" style="padding:5px"></label><label class="tcm-lb">Nota<textarea class="tcm-ta" id="mv-n">' + esc(x.nota || '') + '</textarea></label>' +
        (x.adjuntos && x.adjuntos.length ? '<div class="tcm-sec">Documentos</div>' + M.adjuntosHTML(x.adjuntos) : '');
      var ov = M.modal('Relacionar cargo de tarjeta', cuerpo, '<button type="button" class="tcm-b" data-x>Cerrar</button><button type="button" class="tcm-b" data-nr>No requiere factura</button><button type="button" class="tcm-b" data-dif>Marcar como factura difícil</button><button type="button" class="tcm-b ok" data-ok>' + svg(IC.ok) + 'Conciliar</button>', 760);
      function guardar(est) {
        var u = M.usuario(), r = ov.querySelector('input[name="mv-f"]:checked'), f = r ? (P.lista || []).find(function (z) { return String(z.id) === r.value; }) : null;
        var fol = ov.querySelector('#mv-fol').value.trim(), uu = ov.querySelector('#mv-uuid').value.trim(), nota = ov.querySelector('#mv-n').value.trim(), files = Array.from(ov.querySelector('#mv-a').files || []);
        if (est === 'Conciliado' && !f && !fol && !uu && !files.length) { alert('Elige una factura, escribe su folio/UUID o adjúntala.'); return; }
        if (est === 'No requiere factura' && !nota) { alert('Escribe en la nota por qué no requiere factura y quién lo autorizó.'); return; }
        Promise.all(files.map(function (a) { return M.subir(a, 'egresos/tarjetas'); })).then(function (adj) {
          return M.sb().then(function (c) { return c.from('egr_tarjeta_movs').update({ estado: est, factura_id: f ? f.id : x.factura_id || null, factura_folio: f ? f.folio : fol || null, factura_uuid: f ? f.uuid : uu || null, requisicion_folio: ov.querySelector('#mv-req').value.trim() || null, nota: nota || null, adjuntos: (x.adjuntos || []).concat(adj), conciliado_por: u.correo, conciliado_en: new Date().toISOString() }).eq('id', x.id); });
        }).then(function (r) { if (r.error) throw r.error; ov.remove(); return cargarTar(); }).then(function () { pintarTar(el, ctx); }).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
      }
      ov.querySelector('[data-ok]').onclick = function () { guardar('Conciliado'); };
      ov.querySelector('[data-dif]').onclick = function () { guardar('Factura difícil'); };
      ov.querySelector('[data-nr]').onclick = function () { guardar('No requiere factura'); };
    }
    function importarTar(el, ctx) {
      var tj = prompt('¿De qué tarjeta son los movimientos? (Ej. Amex Empresarial 1003, Santander 4521)', T.tarjeta || 'Amex');
      if (!tj) return;
      var campos = [['fecha', 'Fecha', 'fecha', true, /fecha/], ['descripcion', 'Comercio / concepto', 'text', true, /desc|concepto|comercio|establec|detalle|movimiento/], ['referencia', 'Referencia', 'text', false, /refer|autoriz|folio/], ['cargo', 'Cargo', 'num', false, /cargo|importe|monto|debito/], ['abono', 'Abono / pago', 'num', false, /abono|pago|credito/]];
      mapeador('Subir movimientos de ' + tj, campos, /fecha|desc|concepto|cargo|abono|importe|comercio/, function (datos, archivo, ov) {
        var u = M.usuario();
        var ya = new Set((T.lista || []).map(function (x) { return [x.tarjeta, x.fecha, Number(x.importe).toFixed(2), M.norm(x.descripcion)].join('|'); }));
        var filas = datos.map(function (o) { var imp = o.cargo ? Math.abs(o.cargo) : o.abono ? -Math.abs(o.abono) : 0; var d = dificil(o.descripcion); return { tarjeta: tj, fecha: o.fecha, descripcion: o.descripcion, referencia: o.referencia || null, importe: imp, comercio_tipo: d ? d[1] : null, estado: imp <= 0 ? 'No requiere factura' : d ? 'Factura difícil' : 'Sin factura', nota: imp <= 0 ? 'Pago o abono a la tarjeta' : null }; })
          .filter(function (o) { return o.importe && !ya.has([o.tarjeta, o.fecha, Number(o.importe).toFixed(2), M.norm(o.descripcion)].join('|')); });
        return M.sb().then(function (c) {
          return c.from('egr_cargas').insert({ tipo: 'tarjeta', banco_tarjeta: tj, archivo_nombre: archivo.name, filas: filas.length, hecho_por: u.correo, hecho_nombre: u.nombre }).select().single().then(function (r) {
            if (r.error) throw r.error; filas.forEach(function (f) { f.carga_id = r.data.id; });
            var l = []; for (var i = 0; i < filas.length; i += 500) l.push(c.from('egr_tarjeta_movs').insert(filas.slice(i, i + 500)));
            return Promise.all(l);
          });
        }).then(function (rs) { var e = (rs || []).find(function (z) { return z.error; }); if (e) throw e.error; alert(filas.length + ' movimientos nuevos guardados (los repetidos se omiten).'); ov.remove(); return cargarTar(); }).then(function () { pintarTar(el, ctx); });
      });
    }

    /* ───────── 3. BANCOS ───────── */
    var B = { lista: null, err: null };
    function cargarBan() {
      return M.sb().then(function (c) { return c.from('egr_cargas').select('*').eq('tipo', 'banco').order('periodo', { ascending: false }); })
        .then(function (r) { if (r.error) throw r.error; B.lista = r.data || []; B.err = null; }).catch(function (e) { B.err = e; B.lista = []; });
    }
    function pintarBan(el, ctx) {
      if (B.err) { el.innerHTML = M.errorHTML(B.err); return; }
      var L = B.lista || [], mesAnt = (function () { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 7); })();
      var falta = !L.some(function (x) { return x.periodo === mesAnt; });
      el.innerHTML = '<div class="tcm-hd"><div><h3>Bancos · estados de cuenta y conciliación</h3><p>Pagos sube aquí el estado de cuenta de cada banco al cerrar el mes. Después se concilia contra el Excel de Cristi con la herramienta “Comparar dos archivos” (archivo 1: estado de cuenta, archivo 2: Excel de Cristi) y se registra el resultado.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-ir>' + svg(IC.link) + 'Abrir “Comparar dos archivos”</button><button type="button" class="tcm-b pri" data-sub>' + svg(IC.subir) + 'Subir estado de cuenta</button></div></div>' +
        (falta ? '<div class="tcm-note"><b>Falta el estado de cuenta de ' + esc(mesAnt) + '.</b> Pagos debe subirlo para poder conciliar el mes.</div>' : '') +
        (L.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Mes</th><th>Banco / cuenta</th><th>Archivo</th><th>Subió</th><th>Conciliación</th><th></th></tr></thead><tbody>' + L.map(function (x) {
          var r = x.resumen || {};
          return '<tr><td><b>' + esc(x.periodo || '') + '</b></td><td>' + esc(x.banco_tarjeta || '') + '</td><td>' + M.adjuntosHTML(x.archivo ? [x.archivo] : []) + '</td><td>' + esc(x.hecho_nombre || x.hecho_por || '') + '<small>' + M.fecha(x.creado_en) + '</small></td>' +
            '<td>' + (r.conciliado ? M.badge('Conciliado', 'ok') + '<small>' + esc((r.pares || 0) + ' coinciden · ' + (r.solo_banco || 0) + ' solo en banco · ' + (r.solo_excel || 0) + ' solo en Excel') + '</small>' : M.badge('Por conciliar', 'warn')) + '</td>' +
            '<td class="tcm-ac"><button type="button" class="tcm-ib" title="Registrar resultado de la conciliación" data-res="' + x.id + '">' + svg(IC.ok, 15) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : M.vacio('Sin estados de cuenta', 'Pagos sube aquí el estado de cuenta de cada mes.'));
      el.querySelector('[data-ir]').onclick = function () {
        if (ctx.area !== 'Egresos') { alert('Esta herramienta está en el departamento de Egresos (Cargos y abonos).'); return; }
        var p = document.getElementById('vp-cruce-dep');
        try { if (window.__crModo) window.__crModo('dos', 'egresos'); if (p && !p.querySelector('.vp2-fi') && window.__crAbrir) window.__crAbrir('egresos'); } catch (e) {}
        p = document.getElementById('vp-cruce-dep'); if (p) p.scrollIntoView({ behavior: 'smooth' });
      };
      el.querySelector('[data-sub]').onclick = function () {
        var ov = M.modal('Subir estado de cuenta', '<div class="tcm-grid"><label class="tcm-lb">Mes<input class="tcm-in" type="month" id="bn-m" value="' + mesAnt + '"></label><label class="tcm-lb">Banco y cuenta<input class="tcm-in" id="bn-b" placeholder="Ej. Banorte 0123"></label></div><label class="tcm-lb">Archivo (PDF, Excel o CSV)<input type="file" id="bn-a" class="tcm-in" style="padding:5px"></label>', '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Subir</button>', 560);
        ov.querySelector('[data-ok]').onclick = function () {
          var f = ov.querySelector('#bn-a').files[0], b = ov.querySelector('#bn-b').value.trim(); if (!f || !b) { alert('Escribe el banco y elige el archivo.'); return; }
          var btn = this; btn.disabled = true; var u = M.usuario();
          M.subir(f, 'egresos/bancos').then(function (a) { return M.sb().then(function (c) { return c.from('egr_cargas').insert({ tipo: 'banco', periodo: ov.querySelector('#bn-m').value, banco_tarjeta: b, archivo_nombre: f.name, archivo: a, hecho_por: u.correo, hecho_nombre: u.nombre }); }); })
            .then(function (r) { if (r.error) throw r.error; M.notificarRol('egresos_resp', 'Pagos subió el estado de cuenta ' + b + ' de ' + ov.querySelector('#bn-m').value + '. Ya se puede conciliar.', { modulo: 'Egresos' }); ov.remove(); return cargarBan(); })
            .then(function () { pintarBan(el, ctx); }).catch(function (e) { btn.disabled = false; alert('No se subió: ' + (e.message || e)); });
        };
      };
      el.querySelectorAll('[data-res]').forEach(function (b) {
        b.onclick = function () {
          var x = L.find(function (z) { return String(z.id) === b.getAttribute('data-res'); }), r = x.resumen || {};
          var ov = M.modal('Resultado de la conciliación · ' + (x.banco_tarjeta || '') + ' ' + (x.periodo || ''), '<div class="tcm-grid"><label class="tcm-lb">Movimientos que coinciden<input class="tcm-in" type="number" id="rs-p" value="' + esc(r.pares || '') + '"></label><label class="tcm-lb">Solo en el banco<input class="tcm-in" type="number" id="rs-b" value="' + esc(r.solo_banco || '') + '"></label><label class="tcm-lb">Solo en el Excel de Cristi<input class="tcm-in" type="number" id="rs-e" value="' + esc(r.solo_excel || '') + '"></label></div><label class="tcm-lb">Notas / partidas en conciliación<textarea class="tcm-ta" id="rs-n">' + esc(r.notas || '') + '</textarea></label>', '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b ok" data-ok>Marcar conciliado</button>', 600);
          ov.querySelector('[data-ok]').onclick = function () {
            var u = M.usuario(), res = { conciliado: true, pares: Number(ov.querySelector('#rs-p').value) || 0, solo_banco: Number(ov.querySelector('#rs-b').value) || 0, solo_excel: Number(ov.querySelector('#rs-e').value) || 0, notas: ov.querySelector('#rs-n').value.trim(), por: u.correo, nombre: u.nombre, fecha: new Date().toISOString() };
            M.sb().then(function (c) { return c.from('egr_cargas').update({ resumen: res }).eq('id', x.id); }).then(function (r) { if (r.error) throw r.error; ov.remove(); return cargarBan(); }).then(function () { pintarBan(el, ctx); }).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
          };
        };
      });
    }

    var AREAS = ['Egresos', 'Administración', 'Pagos'];
    window.tcRegistrarModulo({ id: 'egr-prov', titulo: 'Proveedores', orden: 40, icono: 'M3 3h18v4H3zM5 7v13h14V7M9 11h6', ayuda: 'Auxiliar de proveedores, baja de facturas pagadas y reporte', areas: AREAS,
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargarProv().then(function () { pintarProv(el, ctx); }); },
      contar: function () { return cargarProv().then(function () { return pagosSinBaja().length; }); } });
    window.tcRegistrarModulo({ id: 'egr-tar', titulo: 'Tarjetas de crédito', orden: 41, icono: 'M2 5h20v14H2zM2 10h20M6 15h4', ayuda: 'Conciliar cargos de Amex, Santander, etc. con sus facturas', areas: AREAS,
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargarTar().then(function () { pintarTar(el, ctx); }); } });
    window.tcRegistrarModulo({ id: 'egr-ban', titulo: 'Bancos', orden: 42, icono: 'M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M2 21h20M12 3l9 5H3z', ayuda: 'Estados de cuenta mensuales y su conciliación', areas: AREAS,
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(4); cargarBan().then(function () { pintarBan(el, ctx); }); } });
  }
  iniciar();
})();
