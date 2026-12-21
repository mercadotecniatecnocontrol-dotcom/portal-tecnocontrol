/* ══════════════════════════════════════════════════════════════════════
   caja-chica.js — Caja chica (Administración y Pagos, 17-dic-2026)
   Reemplaza el Excel "caja chica" de Cristi. Pestaña registrada en modulos-area.js.
   Un solo fondo con mínimo y máximo, y cada movimiento clasificado por plaza
   (Chihuahua, Reposición, Monterrey, Parral, Juárez, Jomar):
     · Movimientos: fecha, concepto, categoría, plaza, responsable, proyecto,
       soporte (vale, ticket, factura…), entrada/salida, pendiente de pago y
       observación, con comprobantes adjuntos e historial de cambios.
     · Préstamos: a quién, cuánto, descuento y si se repone en proyectos.
     · Cortes: conteo de billetes y monedas contra el saldo del sistema.
     · Cargar desde Excel: hojas mensuales del archivo de Cristi.
   Tablas: caja_config, caja_movimientos, caja_prestamos, caja_cortes
   (cartera_caja_dic2026.sql).
   21-dic-2026: separado por empresa con el selector global (empresas.js).
   Columna empresa en las 3 tablas (caja_chica_empresa.sql). Mientras no
   exista la columna, todo funciona como antes y sale un aviso.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__cajaCargado) return; window.__cajaCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var SOPORTES = ['Factura', 'Ticket', 'Vale', 'Vale y ticket', 'Vale no deducible', 'Vale de guardia', 'Resumen de guardia', 'Sin soporte'];
    var DENOM = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1, 0.5];
    var S = { cfg: null, mov: null, pre: null, cor: null, err: null, tab: 'mov', q: '', mes: M.hoy().slice(0, 7), plaza: '', pend: '', todo: false, colEmp: false, el: null, ctx: null };
    var E = window.tcEmpresa || { actual: function () { return ''; }, coincide: function () { return true; }, porDefecto: function () { return 'TECNOCONTROL'; }, opcionesHTML: function () { return ''; }, chip: function (n) { return esc(n || ''); }, nombre: function (v) { return v || 'TECNOCONTROL'; }, alCambiar: function () {} };
    var deEmp = function (x) { return !S.colEmp || E.coincide(x.empresa); };
    E.alCambiar(function () { if (S.el && document.body.contains(S.el) && S.mov) pintar(S.el, S.ctx); });

    function cargar() {
      return M.sb().then(function (c) {
        return Promise.all([
          c.from('caja_config').select('*').eq('clave', 'general').maybeSingle(),
          c.from('caja_movimientos').select('*').order('fecha', { ascending: false }).order('id', { ascending: false }).limit(5000),
          c.from('caja_prestamos').select('*').order('creado_en', { ascending: false }),
          c.from('caja_cortes').select('*').order('fecha', { ascending: false }).limit(200),
          c.from('caja_movimientos').select('empresa').limit(1)
        ]);
      }).then(function (r) {
        S.colEmp = !r[4].error; r = r.slice(0, 4);
        var e = r.find(function (x) { return x.error; }); if (e) throw e.error;
        S.cfg = (r[0].data && r[0].data.valor) || { minimo: 10000, maximo: 50000, plazas: ['Chihuahua', 'Reposición', 'Monterrey', 'Parral', 'Juárez', 'Jomar'] };
        S.mov = r[1].data || []; S.pre = r[2].data || []; S.cor = r[3].data || []; S.err = null;
      }).catch(function (e) { S.err = e; S.mov = []; S.pre = []; S.cor = []; });
    }
    function vig() { return (S.mov || []).filter(function (x) { return x.estado !== 'Cancelado' && deEmp(x); }); }
    function preE() { return (S.pre || []).filter(deEmp); }
    function corE() { return (S.cor || []).filter(function (x) { return !S.colEmp || !E.actual() || E.coincide(x.empresa); }); }
    function campoEmpresa(v) { return S.colEmp ? '<label class="tcm-lb">Empresa<select class="tcm-se" data-c="empresa">' + E.opcionesHTML(v) + '</select></label>' : ''; }
    function saldo(hasta) { return vig().filter(function (x) { return !hasta || x.fecha <= hasta; }).reduce(function (t, x) { return t + Number(x.entrada || 0) - Number(x.salida || 0); }, 0); }

    function pintar(el, ctx) {
      S.el = el; S.ctx = ctx;
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      var cfg = S.cfg, sal = saldo(), V = vig(), mes = S.mes;
      var delMes = V.filter(function (x) { return String(x.fecha).slice(0, 7) === mes; });
      var gastoMes = delMes.reduce(function (t, x) { return t + Number(x.salida || 0); }, 0), entMes = delMes.reduce(function (t, x) { return t + Number(x.entrada || 0); }, 0);
      var pend = V.filter(function (x) { return x.pendiente_pago === 'SI' || x.pendiente_pago === 'PARCIAL'; });
      var sinSop = V.filter(function (x) { return Number(x.salida) > 0 && (!x.soporte || x.soporte === 'Sin soporte'); });
      var preP = preE().filter(function (x) { return x.estado === 'Pendiente' || x.estado === 'Reponer en proyectos'; });
      var reponer = Math.max(0, Number(cfg.maximo || 0) - sal);
      var alerta = sal < Number(cfg.minimo || 0);
      ctx.contador('caja', (alerta ? 1 : 0) + pend.length);
      var porPlaza = {}; delMes.forEach(function (x) { var k = x.plaza || 'Sin plaza'; porPlaza[k] = (porPlaza[k] || 0) + Number(x.salida || 0); });
      var porCat = {}; delMes.forEach(function (x) { if (!Number(x.salida)) return; var k = x.categoria || 'Sin categoría'; porCat[k] = (porCat[k] || 0) + Number(x.salida || 0); });
      var cats = Object.keys(porCat).sort(function (a, b) { return porCat[b] - porCat[a]; }).slice(0, 8), maxCat = cats.length ? porCat[cats[0]] : 1;
      var tabs = [['mov', 'Movimientos', delMes.length], ['pend', 'Pendientes de pago', pend.length], ['pre', 'Préstamos', preP.length], ['cor', 'Cortes de caja', corE().length]];
      var emp = E.actual(), verEmp = S.colEmp && !emp;
      var mesTxt = (function () { var t = new Date(mes + '-15T12:00:00').toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); })();
      var cuerpo = '';
      if (S.tab === 'mov' || S.tab === 'pend') {
        var q = M.norm(S.q);
        var base = S.tab === 'pend' ? pend : (S.todo ? V : delMes);
        var l = base.filter(function (x) { return (!S.plaza || x.plaza === S.plaza) && (!q || M.norm([x.concepto, x.categoria, x.responsable, x.proyecto, x.observacion, x.factura_folio].join(' ')).indexOf(q) >= 0); });
        cuerpo = '<div class="tcm-bar">' + (S.tab === 'mov' ? '<div style="display:flex;align-items:center;border:1.5px solid #E2E8F0;border-radius:9px;height:34px;overflow:hidden"><button type="button" class="tcm-b" style="border:0;height:100%" data-m="-1">‹</button><span style="font-size:12px;font-weight:800;padding:0 8px;min-width:130px;text-align:center">' + (S.todo ? 'Todos los meses' : esc(mesTxt)) + '</span><button type="button" class="tcm-b" style="border:0;height:100%" data-m="1">›</button></div><button type="button" class="tcm-b' + (S.todo ? ' pri' : '') + '" data-todo>Todos</button>' : '') +
          '<input class="tcm-in" style="min-width:220px" placeholder="Buscar concepto, responsable, categoría…" value="' + esc(S.q) + '" data-q><select class="tcm-se" data-plaza><option value="">Todas las plazas</option>' + (cfg.plazas || []).map(function (p) { return '<option' + (S.plaza === p ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select></div>' +
          (l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Fecha</th><th>Concepto</th>' + (verEmp ? '<th>Empresa</th>' : '') + '<th>Plaza</th><th>Responsable</th><th>Soporte</th><th class="r">Entrada</th><th class="r">Salida</th><th>Pago</th><th></th></tr></thead><tbody>' + l.map(function (x) {
            return '<tr><td>' + M.fecha(x.fecha) + '</td><td><b>' + esc(x.concepto) + '</b><small>' + esc([x.categoria, x.proyecto].filter(Boolean).join(' · ')) + '</small>' + (x.observacion ? '<small style="color:#B45309;white-space:normal;max-width:340px">' + esc(x.observacion) + '</small>' : '') + '</td>' + (verEmp ? '<td>' + E.chip(E.nombre(x.empresa)) + '</td>' : '') + '<td>' + esc(x.plaza || '—') + '</td><td>' + esc(x.responsable || '—') + '</td>' +
              '<td>' + (x.soporte ? esc(x.soporte) : '<span style="color:#DC2626;font-weight:700">Sin soporte</span>') + ((x.adjuntos || []).length ? '<small>' + x.adjuntos.length + ' archivo(s)</small>' : '') + '</td>' +
              '<td class="r" style="color:#15803D">' + (Number(x.entrada) ? M.money(x.entrada) : '') + '</td><td class="r" style="color:#B91C1C">' + (Number(x.salida) ? M.money(x.salida) : '') + '</td>' +
              '<td>' + (x.pendiente_pago === 'SI' ? M.badge('Pendiente', 'warn') : x.pendiente_pago === 'PARCIAL' ? M.badge('Parcial', 'warn') : x.pendiente_pago === 'NO' ? M.badge('Pagado', 'ok') : '—') + (x.fecha_pago ? '<small>' + M.fecha(x.fecha_pago) + '</small>' : '') + '</td>' +
              '<td class="tcm-ac"><button type="button" class="tcm-ib" title="Ver o editar" data-ed="' + x.id + '">' + svg(IC.edit, 15) + '</button></td></tr>';
          }).join('') + '<tr><td colspan="' + (verEmp ? 6 : 5) + '"><b>Total</b></td><td class="r"><b>' + M.money(l.reduce(function (t, x) { return t + Number(x.entrada || 0); }, 0)) + '</b></td><td class="r"><b>' + M.money(l.reduce(function (t, x) { return t + Number(x.salida || 0); }, 0)) + '</b></td><td colspan="2"></td></tr></tbody></table></div>' : M.vacio('Sin movimientos', 'Registra cada entrada (reposición) y cada gasto de caja chica.'));
      } else if (S.tab === 'pre') {
        cuerpo = '<div class="tcm-bar"><button type="button" class="tcm-b pri" data-npre>' + svg(IC.mas) + 'Nuevo préstamo</button></div>' + (preE().length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Fecha</th>' + (verEmp ? '<th>Empresa</th>' : '') + '<th>Persona</th><th>Concepto</th><th class="r">Monto</th><th class="r">Descuento</th><th class="r">Por recuperar</th><th>Estado</th><th></th></tr></thead><tbody>' + preE().map(function (x) {
          return '<tr><td>' + M.fecha(x.creado_en) + '</td>' + (verEmp ? '<td>' + E.chip(E.nombre(x.empresa)) + '</td>' : '') + '<td><b>' + esc(x.persona) + '</b></td><td>' + esc(x.concepto || '') + (x.notas ? '<small>' + esc(x.notas) + '</small>' : '') + '</td><td class="r">' + M.money(x.monto) + '</td><td class="r">' + M.money(x.descuento) + '</td><td class="r"><b>' + M.money(Number(x.monto || 0) - Number(x.descuento || 0)) + '</b></td><td>' + M.badge(x.estado, x.estado === 'Pagado' ? 'ok' : x.estado === 'Cancelado' ? 'gris' : 'warn') + '</td><td class="tcm-ac"><button type="button" class="tcm-ib" title="Editar" data-epre="' + x.id + '">' + svg(IC.edit, 15) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : M.vacio('Sin préstamos', 'Registra lo que se presta de caja chica para que no se pierda de vista.'));
      } else {
        cuerpo = '<div class="tcm-bar"><button type="button" class="tcm-b pri" data-ncor>' + svg(IC.mas) + 'Hacer corte de caja</button></div>' + (corE().length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Fecha</th>' + (verEmp ? '<th>Empresa</th>' : '') + '<th class="r">Contado</th><th class="r">Según sistema</th><th class="r">Diferencia</th><th>Hizo</th><th>Notas</th></tr></thead><tbody>' + corE().map(function (x) {
          var d = Number(x.diferencia || 0);
          return '<tr><td>' + M.fechaHora(x.fecha) + '</td>' + (verEmp ? '<td>' + (x.empresa ? E.chip(x.empresa) : '<small>Todas</small>') + '</td>' : '') + '<td class="r">' + M.money(x.total_contado) + '</td><td class="r">' + M.money(x.saldo_sistema) + '</td><td class="r" style="color:' + (Math.abs(d) < 1 ? '#15803D' : '#DC2626') + ';font-weight:800">' + M.money(d) + '</td><td>' + esc(x.hecho_nombre || x.hecho_por || '') + '</td><td>' + esc(x.notas || '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : M.vacio('Sin cortes', 'Cuenta el efectivo y compáralo con el saldo del sistema.'));
      }
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Caja chica ' + (S.colEmp ? (emp ? E.chip(emp) : '<span class="tcm-muted" style="font-size:12px;font-weight:700">· Todas las empresas</span>') : '') + '</h3><p>' + (S.colEmp ? (emp ? 'Viendo solo ' + esc(emp) + '. Cambia de empresa en el selector del menú de la izquierda. ' : 'Viendo todas las empresas juntas. Elige una en el selector del menú de la izquierda para ver solo la suya. ') : '') + 'Cada gasto clasificado por plaza. Entrada = reposición o devolución; salida = gasto. Mínimo ' + M.money(cfg.minimo) + ' y máximo ' + M.money(cfg.maximo) + '.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-cfg>Mínimo y máximo</button><button type="button" class="tcm-b" data-imp>' + svg(IC.subir) + 'Cargar desde Excel</button><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button><button type="button" class="tcm-b" data-nent>' + svg(IC.mas) + 'Entrada</button><button type="button" class="tcm-b pri" data-nsal>' + svg(IC.mas) + 'Gasto</button></div></div>' +
        (!S.colEmp ? '<div class="tcm-note" style="margin-bottom:12px"><b>Falta activar la separación por empresa.</b> Hay que correr una vez el archivo caja_chica_empresa.sql en Supabase. Mientras, la caja funciona igual que antes.</div>' : '') +
        (alerta ? '<div class="tcm-err" style="margin-bottom:12px"><b>La caja está por debajo del mínimo.</b>Saldo ' + M.money(sal) + '. Para llegar al máximo hay que reponer ' + M.money(reponer) + '.</div>' : '') +
        '<div class="tcm-kpis"><div class="tcm-kpi"><small>Saldo en caja' + (S.colEmp && emp ? ' · ' + esc(emp) : '') + '</small><b style="color:' + (alerta ? '#DC2626' : '#0A1628') + '">' + M.money(sal) + '</b><span>Reponer ' + M.money(reponer) + ' para el máximo</span></div><div class="tcm-kpi"><small>Gasto de ' + esc(mesTxt) + '</small><b>' + M.money(gastoMes) + '</b><span>Entradas ' + M.money(entMes) + '</span></div><button type="button" class="tcm-kpi" data-tab="pend"><small>Pendientes de pago</small><b>' + pend.length + '</b><span>' + M.money(pend.reduce(function (t, x) { return t + Number(x.salida || 0); }, 0)) + '</span></button><div class="tcm-kpi"><small>Gastos sin soporte</small><b style="color:' + (sinSop.length ? '#DC2626' : '#15803D') + '">' + sinSop.length + '</b><span>Préstamos abiertos: ' + M.money(preP.reduce(function (t, x) { return t + Number(x.monto || 0) - Number(x.descuento || 0); }, 0)) + '</span></div></div>' +
        (Object.keys(porPlaza).length ? '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;margin-bottom:14px"><div><div class="tcm-sec" style="margin-top:0">Gasto del mes por plaza</div>' + Object.keys(porPlaza).sort(function (a, b) { return porPlaza[b] - porPlaza[a]; }).map(function (k) { return '<div style="display:flex;justify-content:space-between;font-size:12.5px;padding:4px 0;border-bottom:1px solid #F1F5F9"><span>' + esc(k) + '</span><b>' + M.money(porPlaza[k]) + '</b></div>'; }).join('') + '</div>' +
          '<div><div class="tcm-sec" style="margin-top:0">En qué se gasta (mes)</div>' + cats.map(function (k) { return '<div style="font-size:12px;margin-bottom:5px"><div style="display:flex;justify-content:space-between"><span>' + esc(k) + '</span><b>' + M.money(porCat[k]) + '</b></div><div style="height:6px;background:#F1F5F9;border-radius:3px"><div style="height:6px;border-radius:3px;background:#1D2E73;width:' + Math.round(porCat[k] / maxCat * 100) + '%"></div></div></div>'; }).join('') + '</div></div>' : '') +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' + cuerpo;

      var re = function () { pintar(el, ctx); };
      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); re(); }; });
      el.querySelectorAll('[data-m]').forEach(function (b) { b.onclick = function () { var d = new Date(S.mes + '-15T12:00:00'); d.setMonth(d.getMonth() + Number(b.getAttribute('data-m'))); S.mes = d.toISOString().slice(0, 7); S.todo = false; re(); }; });
      var td = el.querySelector('[data-todo]'); if (td) td.onclick = function () { S.todo = !S.todo; re(); };
      var qi = el.querySelector('[data-q]'); if (qi) qi.oninput = function () { S.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { re(); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      var sp = el.querySelector('[data-plaza]'); if (sp) sp.onchange = function () { S.plaza = sp.value; re(); };
      el.querySelector('[data-nsal]').onclick = function () { movimiento(null, 'salida', el, ctx); };
      el.querySelector('[data-nent]').onclick = function () { movimiento(null, 'entrada', el, ctx); };
      el.querySelectorAll('[data-ed]').forEach(function (b) { b.onclick = function () { movimiento(b.getAttribute('data-ed'), null, el, ctx); }; });
      var np = el.querySelector('[data-npre]'); if (np) np.onclick = function () { prestamo(null, el, ctx); };
      el.querySelectorAll('[data-epre]').forEach(function (b) { b.onclick = function () { prestamo(b.getAttribute('data-epre'), el, ctx); }; });
      var nc = el.querySelector('[data-ncor]'); if (nc) nc.onclick = function () { corte(el, ctx); };
      el.querySelector('[data-cfg]').onclick = function () {
        var mi = prompt('Saldo mínimo de caja chica:', cfg.minimo); if (mi === null) return; var ma = prompt('Saldo máximo (fondo):', cfg.maximo); if (ma === null) return;
        var v = Object.assign({}, cfg, { minimo: Number(mi) || 0, maximo: Number(ma) || 0 });
        M.sb().then(function (c) { return c.from('caja_config').upsert({ clave: 'general', valor: v, actualizado_en: new Date().toISOString() }); }).then(function (r) { if (r.error) throw r.error; return cargar(); }).then(re).catch(function (e) { alert(e.message || e); });
      };
      el.querySelector('[data-imp]').onclick = function () { importar(el, ctx); };
      el.querySelector('[data-csv]').onclick = function () {
        M.csv('caja_chica' + (emp ? '_' + emp.replace(/\W+/g, '_') : ''), [['Fecha', 'Empresa', 'Concepto', 'Categoría', 'Plaza', 'Responsable', 'Proyecto', 'Soporte', 'Factura', 'Entrada', 'Salida', 'Pendiente de pago', 'Fecha de pago', 'Observación', 'Estado']].concat((S.todo ? V : (S.tab === 'pend' ? pend : delMes)).map(function (x) { return [x.fecha, E.nombre(x.empresa), x.concepto, x.categoria, x.plaza, x.responsable, x.proyecto, x.soporte, x.factura_folio, x.entrada, x.salida, x.pendiente_pago, x.fecha_pago, x.observacion, x.estado]; })));
      };
    }

    function movimiento(id, tipo, el, ctx) {
      var x = id ? (S.mov || []).find(function (z) { return String(z.id) === String(id); }) : { fecha: M.hoy(), pendiente_pago: tipo === 'salida' ? 'NO' : null, empresa: E.porDefecto() };
      var esEnt = id ? Number(x.entrada) > 0 : tipo === 'entrada';
      var cats = Array.from(new Set((S.mov || []).map(function (z) { return z.categoria; }).filter(Boolean))).sort();
      var resp = Array.from(new Set((S.mov || []).map(function (z) { return z.responsable; }).filter(Boolean))).sort();
      var cuerpo = '<datalist id="cj-cats">' + cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist><datalist id="cj-resp">' + resp.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>' +
        '<div class="tcm-grid"><label class="tcm-lb">Fecha<input class="tcm-in" type="date" data-c="fecha" value="' + esc(x.fecha || '') + '"></label><label class="tcm-lb">' + (esEnt ? 'Monto que entra' : 'Monto del gasto') + '<input class="tcm-in" type="number" step="0.01" data-monto value="' + esc(esEnt ? x.entrada || '' : x.salida || '') + '"></label>' +
        '<label class="tcm-lb">Plaza<select class="tcm-se" data-c="plaza"><option value="">—</option>' + (S.cfg.plazas || []).map(function (p) { return '<option' + (x.plaza === p ? ' selected' : '') + '>' + esc(p) + '</option>'; }).join('') + '</select></label></div>' + campoEmpresa(x.empresa) +
        '<label class="tcm-lb">Concepto<input class="tcm-in" data-c="concepto" value="' + esc(x.concepto || '') + '" placeholder="' + (esEnt ? 'Ej. Reposición de caja' : 'Ej. Guardia del 4 al 11 de dic') + '"></label>' +
        '<div class="tcm-grid"><label class="tcm-lb">Categoría<input class="tcm-in" list="cj-cats" data-c="categoria" value="' + esc(x.categoria || '') + '" placeholder="Ej. GUARDIA CHIHUAHUA"></label><label class="tcm-lb">Responsable<input class="tcm-in" list="cj-resp" data-c="responsable" value="' + esc(x.responsable || '') + '"></label><label class="tcm-lb">Proyecto o venta<input class="tcm-in" data-c="proyecto" value="' + esc(x.proyecto || '') + '"></label></div>' +
        (esEnt ? '' : '<div class="tcm-grid"><label class="tcm-lb">Soporte<select class="tcm-se" data-c="soporte"><option value="">—</option>' + SOPORTES.map(function (s) { return '<option' + (x.soporte === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label><label class="tcm-lb">Folio de factura<input class="tcm-in" data-c="factura_folio" value="' + esc(x.factura_folio || '') + '"></label><label class="tcm-lb">¿Pendiente de pago?<select class="tcm-se" data-c="pendiente_pago">' + [['NO', 'No, ya se pagó'], ['SI', 'Sí, falta pagar'], ['PARCIAL', 'Parcial']].map(function (o) { return '<option value="' + o[0] + '"' + (x.pendiente_pago === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label><label class="tcm-lb">Fecha de pago<input class="tcm-in" type="date" data-c="fecha_pago" value="' + esc(x.fecha_pago || '') + '"></label></div>') +
        '<label class="tcm-lb">Observación<textarea class="tcm-ta" data-c="observacion">' + esc(x.observacion || '') + '</textarea></label>' +
        '<label class="tcm-lb">Comprobantes (foto del vale, ticket o factura)<input type="file" multiple id="cj-a" class="tcm-in" style="padding:5px"></label>' +
        (id ? '<div class="tcm-sec">Comprobantes</div>' + M.adjuntosHTML(x.adjuntos) + '<div class="tcm-sec">Historial</div>' + M.historialHTML(x.historial) : '');
      var ov = M.modal(id ? 'Movimiento de caja' : (esEnt ? 'Nueva entrada a caja' : 'Nuevo gasto de caja chica'), cuerpo, '<button type="button" class="tcm-b" data-x>Cerrar</button>' + (id && x.estado !== 'Cancelado' ? '<button type="button" class="tcm-b red" data-can>Cancelar movimiento</button>' : '') + '<button type="button" class="tcm-b pri" data-ok>Guardar</button>', 760);
      function guardar(extra, accion) {
        var n = {}; ov.querySelectorAll('[data-c]').forEach(function (i) { n[i.getAttribute('data-c')] = i.value.trim() || null; });
        var m = Number(ov.querySelector('[data-monto]').value) || 0;
        if (!extra && (!n.concepto || !m || !n.fecha)) { alert('Escribe fecha, concepto y monto.'); return; }
        n.entrada = esEnt ? m : 0; n.salida = esEnt ? 0 : m;
        Object.assign(n, extra || {});
        var cambios = id ? Object.keys(n).filter(function (k) { return String(n[k] == null ? '' : n[k]) !== String(x[k] == null ? '' : x[k]); }) : [];
        var b = ov.querySelector('[data-ok]'); b.disabled = true;
        Promise.all(Array.from(ov.querySelector('#cj-a').files || []).map(function (f) { return M.subir(f, 'caja-chica'); })).then(function (adj) {
          n.adjuntos = (x.adjuntos || []).concat(adj);
          n.historial = (x.historial || []).concat([M.historialItem(accion || (id ? 'Editado' : 'Registrado'), cambios.map(function (k) { return k + ': ' + (x[k] == null ? '—' : x[k]) + ' → ' + (n[k] == null ? '—' : n[k]); }).join(' · ') + (adj.length ? (cambios.length ? ' · ' : '') + adj.length + ' comprobante(s)' : ''))]);
          n.actualizado_en = new Date().toISOString(); if (!id) n.registrado_por = M.usuario().correo;
          return M.sb().then(function (c) { return id ? c.from('caja_movimientos').update(n).eq('id', id) : c.from('caja_movimientos').insert(n); });
        }).then(function (r) { if (r.error) throw r.error; ov.remove(); return cargar(); }).then(function () { pintar(el, ctx); }).catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      }
      ov.querySelector('[data-ok]').onclick = function () { guardar(null); };
      var cn = ov.querySelector('[data-can]'); if (cn) cn.onclick = function () { var m = prompt('¿Por qué se cancela este movimiento? (deja de contar en el saldo)'); if (!m) return; guardar({ estado: 'Cancelado' }, 'Cancelado: ' + m); };
    }

    function prestamo(id, el, ctx) {
      var x = id ? (S.pre || []).find(function (z) { return String(z.id) === String(id); }) : { estado: 'Pendiente', empresa: E.porDefecto() };
      var cuerpo = '<div class="tcm-grid"><label class="tcm-lb">Persona<input class="tcm-in" data-c="persona" value="' + esc(x.persona || '') + '"></label><label class="tcm-lb">Monto<input class="tcm-in" type="number" step="0.01" data-c="monto" value="' + esc(x.monto || '') + '"></label><label class="tcm-lb">Descuento ya aplicado<input class="tcm-in" type="number" step="0.01" data-c="descuento" value="' + esc(x.descuento || '') + '"></label><label class="tcm-lb">Estado<select class="tcm-se" data-c="estado">' + ['Pendiente', 'Reponer en proyectos', 'Pagado', 'Cancelado'].map(function (s) { return '<option' + (x.estado === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label></div>' + campoEmpresa(x.empresa) +
        '<label class="tcm-lb">Concepto<input class="tcm-in" data-c="concepto" value="' + esc(x.concepto || '') + '"></label><label class="tcm-lb">Notas<textarea class="tcm-ta" data-c="notas">' + esc(x.notas || '') + '</textarea></label>' + (id ? '<div class="tcm-sec">Historial</div>' + M.historialHTML(x.historial) : '');
      var ov = M.modal(id ? 'Préstamo' : 'Nuevo préstamo de caja chica', cuerpo, '<button type="button" class="tcm-b" data-x>Cerrar</button><button type="button" class="tcm-b pri" data-ok>Guardar</button>', 640);
      ov.querySelector('[data-ok]').onclick = function () {
        var n = {}; ov.querySelectorAll('[data-c]').forEach(function (i) { var v = i.value.trim(); n[i.getAttribute('data-c')] = i.type === 'number' ? (Number(v) || 0) : (v || null); });
        if (!n.persona || !n.monto) { alert('Escribe la persona y el monto.'); return; }
        n.historial = (x.historial || []).concat([M.historialItem(id ? 'Actualizado' : 'Registrado', id && x.estado !== n.estado ? x.estado + ' → ' + n.estado : '')]); n.actualizado_en = new Date().toISOString(); if (!id) n.creado_por = M.usuario().correo;
        M.sb().then(function (c) { return id ? c.from('caja_prestamos').update(n).eq('id', id) : c.from('caja_prestamos').insert(n); }).then(function (r) { if (r.error) throw r.error; ov.remove(); return cargar(); }).then(function () { pintar(el, ctx); }).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
      };
    }

    function corte(el, ctx) {
      var sal = saldo();
      var cuerpo = (S.colEmp ? '<div class="tcm-note" style="margin-top:0">Corte de: <b>' + esc(E.actual() || 'todas las empresas juntas') + '</b>' + (E.actual() ? '' : '. Si la caja de cada empresa se guarda aparte, elige primero la empresa en el menú de la izquierda.') + '</div>' : '') + '<p class="tcm-muted" style="margin-top:0">Cuenta el efectivo por denominación. El sistema dice que debe haber <b>' + M.money(sal) + '</b>.</p><div class="tcm-grid">' + DENOM.map(function (d) { return '<label class="tcm-lb">$' + d + '<input class="tcm-in" type="number" min="0" step="1" data-d="' + d + '" placeholder="Piezas"></label>'; }).join('') + '</div><div id="cj-tot" class="tcm-note">Contado: $0.00 · Diferencia: ' + M.money(-sal) + '</div><label class="tcm-lb">Notas<textarea class="tcm-ta" id="cj-n"></textarea></label>';
      var ov = M.modal('Corte de caja chica', cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Guardar corte</button>', 680);
      function tot() { var c = {}, t = 0; ov.querySelectorAll('[data-d]').forEach(function (i) { var n = Number(i.value) || 0; if (n) { c[i.getAttribute('data-d')] = n; t += n * Number(i.getAttribute('data-d')); } }); return { c: c, t: Math.round(t * 100) / 100 }; }
      ov.querySelectorAll('[data-d]').forEach(function (i) { i.oninput = function () { var r = tot(); ov.querySelector('#cj-tot').textContent = 'Contado: ' + M.money(r.t) + ' · Diferencia: ' + M.money(r.t - sal); }; });
      ov.querySelector('[data-ok]').onclick = function () {
        var r = tot(), u = M.usuario();
        M.sb().then(function (c) { return c.from('caja_cortes').insert(Object.assign({ conteo: r.c, total_contado: r.t, saldo_sistema: sal, diferencia: Math.round((r.t - sal) * 100) / 100, notas: ov.querySelector('#cj-n').value.trim() || null, hecho_por: u.correo, hecho_nombre: u.nombre }, S.colEmp ? { empresa: E.actual() || null } : {})); })
          .then(function (x) { if (x.error) throw x.error; ov.remove(); S.tab = 'cor'; return cargar(); }).then(function () { pintar(el, ctx); }).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
      };
    }

    /* Hoja mensual del Excel de Cristi: FECHA, CONCEPTO, CATEGORIA, CÓDIGO (1-6 = plaza), RESPONSABLE,
       PROYECTO O VENTA, Soporte, ENTRADAS, SALIDAS, SALDO, PENDIENTE PAGO, observación */
    function importar(el, ctx) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.xlsb,.csv';
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return;
        f.arrayBuffer().then(function (buf) {
          var wb = window.XLSX.read(new Uint8Array(buf), { type: 'array', cellDates: true });
          var hoja = prompt('¿Qué hoja cargo? Hojas: ' + wb.SheetNames.join(' | '), wb.SheetNames.find(function (n) { return /dic|nov|oct/i.test(n); }) || wb.SheetNames[0]);
          if (!hoja) return; hoja = wb.SheetNames.find(function (n) { return n.trim().toLowerCase() === hoja.trim().toLowerCase(); }); if (!hoja) throw new Error('No encontré esa hoja.');
          var filas = window.XLSX.utils.sheet_to_json(wb.Sheets[hoja], { header: 1, raw: true, defval: '' });
          var h = filas.findIndex(function (r) { return r.some(function (v) { return M.norm(v) === 'concepto'; }) && r.some(function (v) { return /salida/.test(M.norm(v)); }); });
          if (h < 0) throw new Error('No encontré los encabezados (FECHA, CONCEPTO, SALIDAS…) en esa hoja.');
          var enc = filas[h].map(M.norm), col = function (rx) { return enc.findIndex(function (v) { return rx.test(v); }); };
          var C = { fecha: col(/^fecha$/), concepto: col(/^concepto/), categoria: col(/^categoria/), codigo: col(/^codigo/), responsable: col(/^responsable/), proyecto: col(/proyecto/), soporte: col(/^soporte/), entrada: col(/^entrada/), salida: col(/^salida/), pend: col(/pendiente/) };
          var obs = C.pend >= 0 ? C.pend + 1 : -1;
          var plazas = S.cfg.plazas || [];
          var out = [];
          for (var i = h + 1; i < filas.length; i++) {
            var r = filas[i], g = function (k) { return C[k] >= 0 ? r[C[k]] : ''; };
            var concepto = String(g('concepto') || '').trim(), ent = Math.abs(M.num(g('entrada'))), sal = Math.abs(M.num(g('salida')));
            if (!concepto || (!ent && !sal)) continue;
            var cod = parseInt(g('codigo'), 10), pp = M.norm(g('pend')).toUpperCase();
            var plz = plazas[cod - 1] || null;
            out.push(Object.assign(S.colEmp ? { empresa: /^jomar$/i.test(plz || '') ? 'JOMAR' : E.porDefecto() } : {}, { fecha: M.fechaDe(g('fecha')) || M.hoy(), concepto: concepto, categoria: String(g('categoria') || '').trim() || null, plaza: plz, responsable: String(g('responsable') || '').trim() || null, proyecto: String(g('proyecto') || '').trim() || null,
              soporte: String(g('soporte') || '').trim() || null, entrada: ent, salida: sal, pendiente_pago: /^SI/.test(pp) ? 'SI' : /^PARC/.test(pp) ? 'PARCIAL' : /^NO/.test(pp) ? 'NO' : null,
              observacion: obs >= 0 ? (String(r[obs] || '').trim() || null) : null, registrado_por: M.usuario().correo, historial: [M.historialItem('Cargado desde Excel', f.name + ' · hoja ' + hoja.trim())] }));
          }
          if (!out.length) throw new Error('No encontré movimientos en esa hoja.');
          var ya = new Set((S.mov || []).map(function (x) { return [x.fecha, M.norm(x.concepto), Number(x.entrada).toFixed(2), Number(x.salida).toFixed(2)].join('|'); }));
          var nuevos = out.filter(function (x) { return !ya.has([x.fecha, M.norm(x.concepto), x.entrada.toFixed(2), x.salida.toFixed(2)].join('|')); });
          if (!confirm(out.length + ' movimientos en la hoja; ' + nuevos.length + ' son nuevos (los repetidos se omiten). ¿Cargar?')) return;
          return M.sb().then(function (c) { return c.from('caja_movimientos').insert(nuevos); }).then(function (r) { if (r.error) throw r.error; return cargar(); }).then(function () { pintar(el, ctx); });
        }).catch(function (e) { alert(e.message || e); });
      };
      inp.click();
    }

    window.tcRegistrarModulo({ id: 'caja', titulo: 'Caja chica', orden: 35, icono: 'M2 7h20v12H2zM2 11h20M6 15h4', ayuda: 'Fondo de caja chica por empresa: gastos por plaza, préstamos y cortes', areas: ['Administración', 'Pagos'],
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el, ctx); }); } });
    // 21-dic-2026: para abrir la caja desde Vales de caja chica (Ale no está en Administración ni Pagos)
    window.tcCajaChicaAbrir = function (el, ctx) { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el, ctx); }); };
  }
  iniciar();
})();
