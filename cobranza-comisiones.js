/* ══════════════════════════════════════════════════════════════════════
   cobranza-comisiones.js — Comisión mensual de Cobranza (23-dic-2026)
   Pestaña "Comisiones" dentro de Cobranza, Administración, Contraloría y Pagos.

   Regla (Cristina, 23-dic-2026):
     % de cada empresa = vencido ÷ venta total del mes, con IVA.
     Vencido = facturas con saldo que ya cumplieron 31 días desde su EMISIÓN.
     El tabulador da el bono de cada empresa; los tres se suman y se dividen entre 3.
     Abajo de 10% es proporcional hasta $7,000: 10% = $4,000, 5% = $5,500, 0% = $7,000.
     Cristina puede ajustar ese monto (con nota) y Paloma lo autoriza.
   Criterio que Glen dejó a definir:
     · Los 31 días cuentan igual para todos, aunque el cliente tenga más crédito;
       se muestra aparte cuánto de lo vencido sigue dentro de su crédito.
   Flujo: Cristina propone → Paloma autoriza (o regresa) → Pagos deposita.
   Tabla: cob_comisiones (cob_comisiones.sql). Responsables: fin_roles.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__cobComisionesCargado) return; window.__cobComisionesCargado = true;

  var PERSONA = 'Francisca Acosta Bustillos';
  var DIAS = 31, TOPE = 7000, TOL = 0.5;
  // archivo = nombre con el que se guarda el Excel de antigüedad en cob_cartera_archivo
  var EMPRESAS = [
    { cod: '01', nombre: 'HEDMA Tecnocontrol', archivo: 'HEDMA Tecnocontrol' },
    { cod: '03', nombre: 'JOMAR Verificaciones', archivo: 'JOMAR Verificaciones' },
    { cod: '02', nombre: 'VH Verificación de Hidrocarburos', archivo: 'VH Verificación de Hidrocarburos' }
  ];
  var TABULADOR = [[40, 0], [30, 1000], [20, 2000], [15, 3000], [10, 4000]]; // desde este %, este bono

  /* ───────── Cálculo puro (sin pantalla) ───────── */
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  // ajuste = monto que Cristina escribió para una empresa abajo de 10% (null = proporcional automático)
  // → { pct, bono, prop, auto, falta }   prop: está en el tramo proporcional
  function calcEmpresa(venta, vencido, ajuste) {
    if (venta == null || vencido == null) return { pct: null, bono: null, prop: false, falta: 'Falta capturar la venta o lo vencido' };
    if (vencido <= TOL) vencido = 0;
    if (!(venta > 0) && vencido > 0) return { pct: null, bono: 0, prop: false, falta: '' }; // hay vencido y no hubo venta
    var pct = vencido ? r2(vencido / venta * 100) : 0;
    for (var i = 0; i < TABULADOR.length; i++) if (pct >= TABULADOR[i][0]) return { pct: pct, bono: TABULADOR[i][1], prop: false, falta: '' };
    var auto = r2(TOPE - (TOPE - 4000) * pct / 10);
    return { pct: pct, bono: ajuste == null ? auto : Math.min(TOPE, Math.max(0, r2(ajuste))), prop: true, auto: auto, falta: '' };
  }
  function calcTotal(bonos) {
    if (bonos.some(function (b) { return b == null; })) return null;
    var s = bonos.reduce(function (a, b) { return a + b; }, 0);
    return { suma: r2(s), monto: r2(s / bonos.length) };
  }
  function finDeMes(per) { var p = per.split('-').map(Number); return per + '-' + String(new Date(p[0], p[1], 0).getDate()).padStart(2, '0'); }
  function mesMas(per, n) { var p = per.split('-').map(Number), d = new Date(p[0], p[1] - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function dias(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(String(a).slice(0, 10) + 'T12:00:00')) / 864e5); }
  window.tcComisionCobranza = { calcEmpresa: calcEmpresa, calcTotal: calcTotal, finDeMes: finDeMes };

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var ROLES = [['com_cob_revisa', 'Revisa y propone la comisión (Cristina)'], ['com_cob_autoriza', 'Autoriza la comisión (Paloma)'], ['com_cob_paga', 'Deposita la comisión (Pagos)']];
    var TONO = { 'Por autorizar': 'warn', 'Regresada': 'bad', 'Autorizada': 'info', 'Pagada': 'ok' };
    var S = { tab: 'mes', per: null, emp: [], reg: null, lista: [], q: '', pag: 0, nota: '', turno: 0 };

    function nomMes(p) { var t = new Date(p + '-01T12:00:00').toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); }
    // Autorizar es estricto: ni un administrador del portal puede hacerlo por Paloma.
    function soyRol(k) { var r = (window.__comRoles || {})[k]; return !!(r && r.correos.indexOf(M.usuario().correo) >= 0); }
    function cargarRoles() { return M.roles(true).then(function (R) { window.__comRoles = R; }); }
    function revisa() { return M.tieneRol('com_cob_revisa'); }
    function paga() { return M.tieneRol('com_cob_paga'); }

    /* ───────── Datos ───────── */
    function paginar(armar) {
      var out = [];
      function p(i) { return armar().range(i, i + 999).then(function (r) { if (r.error) throw r.error; out = out.concat(r.data || []); return (r.data || []).length === 1000 && i < 50000 ? p(i + 1000) : out; }); }
      return p(0);
    }
    function leerEmpresa(c, E, per, corte) {
      var o = { cod: E.cod, nombre: E.nombre, venta: null, vencido: null, venta_origen: null, vencido_origen: null, fuente_venta: '', fuente_vencido: '', en_credito: 0, facturas: [], ajuste: null, avisos: [] };
      var ventas = paginar(function () { return c.from('aspel_documentos').select('cve_doc,status,fecha_doc,total').eq('empresa', E.cod).eq('tip_doc', 'F').gte('fecha_doc', per + '-01').lt('fecha_doc', mesMas(per, 1) + '-01').order('cve_doc'); });
      var saldos = paginar(function () { return c.from('v_aspel_facturas').select('*').eq('empresa', E.cod).gt('saldo', TOL).order('cve_doc'); });
      var arch = c.from('cob_cartera_archivo').select('fecha_corte').eq('empresa', E.archivo).lte('fecha_corte', corte).order('fecha_corte', { ascending: false }).limit(1).then(function (r) {
        if (r.error) throw r.error;
        var f = r.data && r.data[0] && r.data[0].fecha_corte; if (!f) return null;
        return paginar(function () { return c.from('cob_cartera_archivo').select('id,cliente,saldo,d1_30,d31_60,d61_90,d91_mas').eq('empresa', E.archivo).eq('fecha_corte', f).order('id'); }).then(function (l) { return { f: f, l: l }; });
      });
      return Promise.all([ventas, saldos, arch]).then(function (r) {
        var v = r[0], s = r[1], a = r[2];
        if (v.length) {
          o.venta = r2(v.filter(function (x) { return String(x.status || '').trim() !== 'C'; }).reduce(function (t, x) { return t + Number(x.total || 0); }, 0));
          o.fuente_venta = 'Aspel';
        }
        if (s.length) {
          var venc = s.filter(function (f) { return f.fecha_doc && dias(f.fecha_doc, corte) >= DIAS; });
          o.vencido = r2(venc.reduce(function (t, f) { return t + Number(f.saldo || 0); }, 0));
          o.fuente_vencido = 'Aspel';
          o.facturas = venc.map(function (f) {
            var cr = !!(f.fecha_venc && String(f.fecha_venc).slice(0, 10) >= corte); if (cr) o.en_credito += Number(f.saldo || 0);
            return { doc: String(f.cve_doc || '').trim(), cliente: f.nombre || f.cliente || f.cve_clpv || '', fecha: String(f.fecha_doc).slice(0, 10), dias: dias(f.fecha_doc, corte), saldo: r2(f.saldo), en_credito: cr };
          }).sort(function (x, y) { return y.dias - x.dias; });
          o.en_credito = r2(o.en_credito);
        } else if (a && a.l.length) {
          o.vencido = r2(a.l.reduce(function (t, x) { return t + Number(x.d1_30 || 0) + Number(x.d31_60 || 0) + Number(x.d61_90 || 0) + Number(x.d91_mas || 0); }, 0));
          o.fuente_vencido = 'Excel del ' + M.fecha(a.f);
          if (dias(a.f, corte) > 5) o.avisos.push('El Excel de antigüedad es del ' + M.fecha(a.f) + '. Sube uno más reciente en “Quién nos debe”.');
          o.avisos.push('El Excel cuenta los días desde el vencimiento. Coincide con la regla solo si los clientes tienen 30 días de crédito.');
        }
        if (o.venta == null) o.avisos.push(E.cod === '01' ? 'No llegaron ventas de Aspel de este mes. Puede faltar tu permiso para leer Aspel.' : 'Esta empresa aún no llega de Aspel: escribe la venta del mes con IVA.');
        if (o.vencido == null) o.avisos.push('No hay cartera de esta empresa: sube su Excel en “Quién nos debe” o escribe lo vencido.');
        o.venta_origen = o.venta; o.vencido_origen = o.vencido;
        return o;
      });
    }
    function cargarLista() {
      return M.sb().then(function (c) { return c.from('cob_comisiones').select('*').order('periodo', { ascending: false }).limit(500); })
        .then(function (r) { if (r.error) throw r.error; S.lista = r.data || []; });
    }
    function corteDe(per) { var f = finDeMes(per), h = M.hoy(); return h < f ? h : f; }
    function cargarMes(recalcular) {
      var t = ++S.turno, per = S.per;
      return cargarLista().then(function () {
        if (t !== S.turno) return false;
        S.reg = S.lista.filter(function (x) { return x.periodo === per; })[0] || null;
        S.nota = (S.reg && S.reg.nota) || '';
        if (S.reg && !recalcular) { S.emp = JSON.parse(JSON.stringify(S.reg.empresas || [])); return true; }
        return M.sb().then(function (c) { return Promise.all(EMPRESAS.map(function (E) { return leerEmpresa(c, E, per, corteDe(per)); })); })
          .then(function (l) { if (t !== S.turno) return false; S.emp = l; return true; });
      });
    }

    /* ───────── Pantalla ───────── */
    function pintar(el, ctx) {
      var T = [['mes', 'Comisión del mes'], ['hist', 'Historial'], ['regla', 'Cómo se calcula']];
      el.innerHTML = '<div class="tcm-hd"><div><h3>Comisión de cobranza · ' + esc(PERSONA) + '</h3><p>Entre menos dinero vencido haya, más alto es el bono. Cristina lo revisa, Paloma lo autoriza y Pagos lo deposita.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-roles title="Quién revisa, autoriza y paga">' + svg(IC.user) + 'Responsables</button></div></div>' +
        '<div class="tcm-tabs">' + T.map(function (x) { return '<button type="button" class="tcm-tab' + (S.tab === x[0] ? ' on' : '') + '" data-t="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div><div data-c></div>';
      el.querySelector('[data-roles]').onclick = function () { M.editarRoles(ROLES, function () { cargarRoles().then(function () { pintar(el, ctx); }); }); };
      el.querySelectorAll('[data-t]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-t'); pintar(el, ctx); }; });
      var c = el.querySelector('[data-c]');
      if (S.tab === 'regla') return pintarRegla(c);
      if (S.tab === 'hist') return pintarHist(c, el, ctx);
      pintarMes(c, el, ctx);
    }
    function refrescar(el, ctx, recalcular) {
      var c = el.querySelector('[data-c]'); if (c) c.innerHTML = M.skeleton(5);
      return cargarMes(recalcular).then(function (ok) { if (ok) { S.recalc = !!recalcular; pintar(el, ctx); } }).catch(function (e) { (el.querySelector('[data-c]') || el).innerHTML = errSQL(e); });
    }
    function errSQL(e) {
      var m = (e && e.message) || String(e);
      return /cob_comisiones/.test(m) && /does not exist|could not find|schema cache/i.test(m) ? '<div class="tcm-err"><b>Falta crear la tabla en Supabase</b>Corre una vez cob_comisiones.sql en el editor SQL de Supabase y recarga.</div>' : M.errorHTML(e);
    }
    // Se puede editar si aún no se propone, si Paloma la regresó, o si se recalculó antes de autorizar
    function editable() { return revisa() && (!S.reg || S.reg.estado === 'Regresada' || (S.recalc && S.reg.estado === 'Por autorizar')); }
    function resultado() {
      var R = S.emp.map(function (o) { return calcEmpresa(o.venta, o.vencido, o.ajuste); });
      return { R: R, tot: calcTotal(R.map(function (x) { return x.bono; })) };
    }
    function pintarMes(c, el, ctx) {
      var reg = S.reg, ed = editable(), x = resultado(), fin = finDeMes(S.per), abierto = M.hoy() < fin;
      var meses = []; for (var i = 0; i < 12; i++) meses.push(mesMas(M.hoy().slice(0, 7), -i));
      if (meses.indexOf(S.per) < 0) meses.push(S.per);
      var corte = reg && !S.recalc ? reg.fecha_corte : corteDe(S.per);
      var h = '<div class="tcm-bar"><select class="tcm-se" data-per title="Mes de la comisión">' + meses.map(function (m) { return '<option value="' + m + '"' + (m === S.per ? ' selected' : '') + '>' + nomMes(m) + '</option>'; }).join('') + '</select>' +
        (reg ? M.badge(reg.estado, TONO[reg.estado]) : M.badge(abierto ? 'Mes en curso: es un estimado' : 'Sin proponer', 'gris')) + '<span class="tcm-muted">Corte al ' + M.fecha(corte) + '</span>' +
        (revisa() && (!reg || reg.estado === 'Por autorizar' || reg.estado === 'Regresada') ? '<button type="button" class="tcm-b" data-rec style="margin-left:auto" title="Vuelve a leer Aspel y los Excel">' + svg(IC.rec) + 'Volver a leer los datos</button>' : '') + '</div>';
      if (reg && reg.estado === 'Regresada') h += '<div class="tcm-note"><b>Paloma la regresó:</b> ' + esc(reg.motivo || '') + '</div>';
      if (!reg && !abierto && M.hoy() > fin) h += '<div class="tcm-note">Este mes ya terminó y Aspel solo da el saldo de hoy: lo que se pagó después del ' + M.fecha(fin) + ' ya no aparece como vencido. Para que salga exacto, propón la comisión el último día del mes.</div>';
      h += '<div class="tcm-kpis"><div class="tcm-kpi" style="cursor:default"><small>Comisión a pagar</small><b style="color:#1D2E73">' + (x.tot ? M.money(x.tot.monto) : 'Faltan datos') + '</b><span>' + (x.tot ? M.money(x.tot.suma) + ' ÷ ' + S.emp.length + ' empresas' : 'Completa las tres empresas') + '</span></div>' +
        S.emp.map(function (o, i) { var r = x.R[i]; return '<div class="tcm-kpi" style="cursor:default"><small>' + esc(o.nombre) + '</small><b>' + (r.bono == null ? '—' : M.money(r.bono)) + '</b><span>' + (r.pct == null ? (r.falta ? 'Falta información' : 'Sin venta en el mes') : r.pct.toFixed(2) + '% vencido') + '</span></div>'; }).join('') + '</div>';
      h += '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Empresa</th><th class="r">Vencido (31 días o más)</th><th class="r">Venta del mes con IVA</th><th class="r">% vencido</th><th class="r">Bono</th><th></th></tr></thead><tbody>' + S.emp.map(function (o, i) {
        var r = x.R[i];
        function celda(k) {
          var cambio = o[k + '_origen'] != null && o[k] !== o[k + '_origen'];
          return (ed ? '<input class="tcm-in" inputmode="decimal" style="width:140px;text-align:right" data-k="' + k + '" data-i="' + i + '" aria-label="' + (k === 'venta' ? 'Venta del mes con IVA' : 'Vencido') + ' de ' + esc(o.nombre) + '" value="' + (o[k] == null ? '' : Number(o[k]).toFixed(2)) + '" placeholder="Escribe el monto">' : (o[k] == null ? '—' : '<b>' + M.money(o[k]) + '</b>')) +
            '<small>' + esc(cambio ? 'Corregido a mano (era ' + M.money(o[k + '_origen']) + ')' : (o['fuente_' + k] || (o[k] == null ? 'Sin dato' : 'Capturado a mano'))) + '</small>';
        }
        return '<tr><td><b>' + esc(o.nombre) + '</b>' + (o.avisos || []).map(function (a) { return '<small style="color:#9A3412;max-width:300px">' + esc(a) + '</small>'; }).join('') + (o.en_credito > TOL ? '<small style="max-width:300px">' + M.money(o.en_credito) + ' de lo vencido es de clientes con más de 30 días de crédito.</small>' : '') + '</td>' +
          '<td class="r">' + celda('vencido') + '</td><td class="r">' + celda('venta') + '</td><td class="r">' + (r.pct == null ? '—' : r.pct.toFixed(2) + '%') + '</td>' +
          '<td class="r">' + (r.prop ? (ed ? '<input class="tcm-in" inputmode="decimal" style="width:110px;text-align:right" data-k="ajuste" data-i="' + i + '" aria-label="Bono de ' + esc(o.nombre) + '" value="' + r.bono.toFixed(2) + '">' : '<b>' + M.money(r.bono) + '</b>') + '<small>' + (o.ajuste == null ? 'Proporcional hasta $7,000' : 'Ajustado (el proporcional era ' + M.money(r.auto) + ')') + '</small>' : '<b>' + (r.bono == null ? '—' : M.money(r.bono)) + '</b>') + '</td>' +
          '<td>' + ((o.facturas || []).length ? '<button type="button" class="tcm-ib" data-fac="' + i + '" title="Ver las ' + o.facturas.length + ' facturas vencidas">' + svg(IC.ver) + '</button>' : '') + '</td></tr>';
      }).join('') + '</tbody></table></div>';
      if (ed) h += '<label class="tcm-lb" style="margin-top:12px">Nota (obligatoria si corriges un dato o ajustas un bono)<textarea class="tcm-ta" data-nota placeholder="Ej. Venta de JOMAR tomada del reporte de diciembre">' + esc(S.nota) + '</textarea></label>';
      else if (S.nota) h += '<div class="tcm-sec">Nota</div><div class="tcm-muted">' + esc(S.nota) + '</div>';
      var b = '';
      if (ed) b += '<button type="button" class="tcm-b pri" data-prop' + (abierto ? ' disabled title="Se puede proponer desde el ' + M.fecha(fin) + '"' : '') + '>' + svg(IC.ok) + 'Enviar a Paloma para autorizar</button>' + (abierto ? '<span class="tcm-muted">Se habilita el ' + M.fecha(fin) + ', cuando cierre el mes.</span>' : '');
      if (reg && !S.recalc) {
        if (reg.estado === 'Por autorizar' && soyRol('com_cob_autoriza')) b += '<button type="button" class="tcm-b ok" data-aut>' + svg(IC.ok) + 'Autorizar ' + M.money(reg.monto) + '</button><button type="button" class="tcm-b" data-reg>' + svg(IC.no) + 'Regresar a Cristina</button>';
        if (reg.estado === 'Autorizada' && paga()) b += '<button type="button" class="tcm-b pri" data-pag>' + svg(IC.ok) + 'Registrar depósito</button>';
      }
      if (b) h += '<div class="tcm-bar" style="margin-top:14px">' + b + '</div>';
      if (reg) h += (reg.estado === 'Pagada' ? '<div class="tcm-sec">Depósito</div><div class="tcm-muted">' + M.fecha(reg.pagado_fecha) + (reg.referencia ? ' · Referencia ' + esc(reg.referencia) : '') + '</div>' + (reg.comprobante ? M.adjuntosHTML([reg.comprobante]) : '') : '') + '<div class="tcm-sec">Movimientos</div>' + M.historialHTML(reg.historial);
      c.innerHTML = h;

      c.querySelector('[data-per]').onchange = function () { S.per = this.value; refrescar(el, ctx); };
      var q = c.querySelector('[data-rec]'); if (q) q.onclick = function () { refrescar(el, ctx, true); };
      var n = c.querySelector('[data-nota]'); if (n) n.oninput = function () { S.nota = n.value; };
      c.querySelectorAll('[data-k]').forEach(function (inp) {
        inp.onchange = function () {
          var k = inp.getAttribute('data-k'), t = inp.value.trim(), v = t === '' ? null : Number(t.replace(/[$,\s]/g, ''));
          if (v != null && (!isFinite(v) || v < 0 || (k === 'ajuste' && v > TOPE))) { alert(k === 'ajuste' ? 'El bono va de $0 a $7,000.' : 'Escribe una cantidad válida, por ejemplo 125000.50'); v = S.emp[inp.getAttribute('data-i')][k]; }
          var o = S.emp[inp.getAttribute('data-i')]; o[k] = v == null ? null : r2(v);
          if (k !== 'ajuste') o.ajuste = null; // cambió la base: el bono vuelve al proporcional
          else if (v != null && o.ajuste === calcEmpresa(o.venta, o.vencido, null).auto) o.ajuste = null;
          pintarMes(c, el, ctx);
        };
      });
      c.querySelectorAll('[data-fac]').forEach(function (z) { z.onclick = function () { verFacturas(S.emp[z.getAttribute('data-fac')]); }; });
      var p;
      if ((p = c.querySelector('[data-prop]'))) p.onclick = function () { proponer(this, el, ctx); };
      if ((p = c.querySelector('[data-aut]'))) p.onclick = function () {
        if (!confirm('¿Autorizar ' + M.money(reg.monto) + ' para ' + PERSONA + ' por ' + nomMes(reg.periodo) + '?')) return;
        mover(this, reg, 'Por autorizar', { estado: 'Autorizada', autorizado_por: M.usuario().correo, autorizado_en: new Date().toISOString(), motivo: null }, 'Autorizada', M.money(reg.monto), el, ctx, function () {
          var m = 'Comisión de cobranza de ' + nomMes(reg.periodo) + ' autorizada: ' + M.money(reg.monto) + ' para ' + PERSONA + '. Cobranza → Comisiones.';
          return Promise.all([avisar('com_cob_paga', m), avisar('com_cob_revisa', m)]).then(function (r) { if (!r[0]) alert('Quedó autorizada, pero no hay nadie de Pagos registrado en “Responsables”: avísales tú.'); });
        });
      };
      if ((p = c.querySelector('[data-reg]'))) p.onclick = function () {
        var mot = prompt('¿Qué hay que corregir?'); if (mot == null) return; mot = mot.trim(); if (!mot) { alert('Escribe el motivo para que Cristina sepa qué corregir.'); return; }
        mover(this, reg, 'Por autorizar', { estado: 'Regresada', motivo: mot }, 'Regresada', mot, el, ctx, function () { return avisar('com_cob_revisa', 'Paloma regresó la comisión de cobranza de ' + nomMes(reg.periodo) + ': ' + mot); });
      };
      if ((p = c.querySelector('[data-pag]'))) p.onclick = function () { pagar(reg, el, ctx); };
    }
    function avisar(rol, m) { return M.notificarRol(rol, m, { tipo: 'comision_cobranza', modulo: 'Cobranza' }).catch(function () { return 0; }); }

    function proponer(btn, el, ctx) {
      var x = resultado(), falta = ''; x.R.forEach(function (r, i) { if (r.falta && !falta) falta = S.emp[i].nombre + ': ' + r.falta + '.'; });
      if (falta || !x.tot) { alert(falta || 'Faltan datos.'); return; }
      var hayAjuste = S.emp.some(function (o, i) { return (x.R[i].prop && o.ajuste != null) || ['venta', 'vencido'].some(function (k) { return o[k + '_origen'] != null && o[k] !== o[k + '_origen']; }); });
      if (hayAjuste && !S.nota.trim()) { alert('Escribe en la nota por qué se corrigió el dato o se ajustó el bono.'); return; }
      if (!confirm('Se enviará a Paloma la comisión de ' + nomMes(S.per) + ' por ' + M.money(x.tot.monto) + '. ¿Continuar?')) return;
      var u = M.usuario(), ahora = new Date().toISOString();
      var fila = {
        fecha_corte: S.reg && !S.recalc ? S.reg.fecha_corte : corteDe(S.per), suma: x.tot.suma, monto: x.tot.monto, estado: 'Por autorizar', motivo: null, nota: S.nota.trim() || null, propuesto_por: u.correo, propuesto_en: ahora,
        empresas: S.emp.map(function (o, i) { return Object.assign({}, o, { pct: x.R[i].pct, bono: x.R[i].bono }); })
      };
      var fin = function () { return avisar('com_cob_autoriza', 'Falta tu autorización: comisión de cobranza de ' + nomMes(S.per) + ' por ' + M.money(x.tot.monto) + '. Cobranza → Comisiones.').then(function (n) { if (!n) alert('Quedó enviada, pero falta registrar a Paloma en “Responsables” para que pueda autorizar.'); }); };
      if (S.reg) return mover(btn, S.reg, S.reg.estado, fila, 'Propuesta de nuevo', M.money(x.tot.monto), el, ctx, fin);
      btn.disabled = true;
      fila.periodo = S.per; fila.persona = PERSONA; fila.historial = [M.historialItem('Propuesta', M.money(x.tot.monto))];
      M.sb().then(function (c) { return c.from('cob_comisiones').insert(fila).select('id'); }).then(function (r) {
        if (r.error) throw (r.error.code === '23505' ? new Error('alguien ya propuso la comisión de este mes. Recarga la pestaña.') : r.error);
        return fin();
      }).then(function () { return refrescar(el, ctx); }).catch(function (e) { btn.disabled = false; alert('No se guardó: ' + (e.message || e)); });
    }
    // Cambia de estado solo si nadie lo movió antes
    function mover(btn, reg, desde, cambios, accion, detalle, el, ctx, luego) {
      if (btn) btn.disabled = true;
      cambios.historial = (reg.historial || []).concat([M.historialItem(accion, detalle)]); cambios.actualizado_en = new Date().toISOString();
      return M.sb().then(function (c) { return c.from('cob_comisiones').update(cambios).eq('id', reg.id).eq('estado', desde).eq('actualizado_en', reg.actualizado_en).select('id'); }).then(function (r) {
        if (r.error) throw r.error; if (!(r.data || []).length) throw new Error('alguien más ya la cambió. Recarga la pestaña.');
        return luego && luego();
      }).then(function () { refrescar(el, ctx); return true; }).catch(function (e) { if (btn) btn.disabled = false; alert('No se guardó: ' + (e.message || e)); return false; });
    }
    function pagar(reg, el, ctx) {
      var ov = M.modal('Registrar depósito · ' + nomMes(reg.periodo), '<p class="tcm-muted" style="margin:0 0 12px">' + esc(reg.persona) + ' · <b>' + M.money(reg.monto) + '</b></p><label class="tcm-lb">Fecha del depósito<input type="date" class="tcm-in" data-f value="' + M.hoy() + '" max="' + M.hoy() + '"></label><label class="tcm-lb">Referencia (opcional)<input class="tcm-in" data-r></label><label class="tcm-lb">Comprobante (opcional)<input type="file" class="tcm-in" style="padding:5px" data-a accept=".pdf,image/*"></label>',
        '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Guardar depósito</button>', 480);
      ov.querySelector('[data-ok]').onclick = function () {
        var b = this, f = ov.querySelector('[data-f]').value, a = ov.querySelector('[data-a]').files[0]; if (!f) { alert('Elige la fecha.'); return; }
        b.disabled = true;
        (a ? M.subir(a, 'comisiones') : Promise.resolve(null)).then(function (doc) {
          return mover(b, reg, 'Autorizada', { estado: 'Pagada', pagado_por: M.usuario().correo, pagado_fecha: f, referencia: ov.querySelector('[data-r]').value.trim() || null, comprobante: doc }, 'Pagada', M.money(reg.monto), el, ctx, function () { return avisar('com_cob_revisa', 'Pagos depositó la comisión de cobranza de ' + nomMes(reg.periodo) + ': ' + M.money(reg.monto) + '.'); });
        }).then(function (ok) { if (ok) ov.remove(); }).catch(function (e) { b.disabled = false; alert('No se subió el comprobante: ' + (e.message || e)); });
      };
    }
    function verFacturas(o) {
      var q = '', pag = 0, N = 25, ov = M.modal('Facturas vencidas · ' + o.nombre, '<div class="tcm-bar"><input class="tcm-in" data-q placeholder="Buscar cliente o factura"><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Descargar</button></div><div data-l></div>', null, 820);
      function filtra() { return o.facturas.filter(function (f) { return !q || M.norm(f.cliente + ' ' + f.doc).indexOf(q) >= 0; }); }
      function p() {
        var l = filtra(), n = Math.max(1, Math.ceil(l.length / N)); pag = Math.min(pag, n - 1);
        ov.querySelector('[data-l]').innerHTML = !l.length ? M.vacio('Sin resultados', 'Prueba con otro nombre o folio.') : '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Factura</th><th>Cliente</th><th>Emisión</th><th class="r">Días</th><th class="r">Saldo</th></tr></thead><tbody>' + l.slice(pag * N, pag * N + N).map(function (f) {
          return '<tr><td><b>' + esc(f.doc) + '</b></td><td>' + esc(f.cliente) + (f.en_credito ? '<small>Aún dentro de su crédito</small>' : '') + '</td><td>' + M.fecha(f.fecha) + '</td><td class="r">' + f.dias + '</td><td class="r"><b>' + M.money(f.saldo) + '</b></td></tr>';
        }).join('') + '</tbody></table></div><div class="tcm-bar" style="margin-top:10px"><button type="button" class="tcm-b" data-p="-1"' + (pag ? '' : ' disabled') + '>Anterior</button><span class="tcm-muted">Página ' + (pag + 1) + ' de ' + n + ' · ' + l.length + ' facturas · ' + M.money(l.reduce(function (t, f) { return t + f.saldo; }, 0)) + '</span><button type="button" class="tcm-b" data-p="1"' + (pag < n - 1 ? '' : ' disabled') + '>Siguiente</button></div>';
        ov.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { pag += Number(b.getAttribute('data-p')); p(); }; });
      }
      ov.querySelector('[data-q]').oninput = function () { q = M.norm(this.value); pag = 0; p(); };
      ov.querySelector('[data-csv]').onclick = function () { M.csv('vencidas_' + o.cod + '_' + S.per, [['Factura', 'Cliente', 'Emisión', 'Días', 'Saldo']].concat(filtra().map(function (f) { return [f.doc, f.cliente, f.fecha, f.dias, f.saldo]; }))); };
      p();
    }
    function pintarHist(c, el, ctx) {
      var N = 12, l = S.lista.filter(function (x) { return !S.q || M.norm(nomMes(x.periodo) + ' ' + x.estado + ' ' + x.persona).indexOf(M.norm(S.q)) >= 0; }), n = Math.max(1, Math.ceil(l.length / N)); S.pag = Math.min(S.pag, n - 1);
      c.innerHTML = '<div class="tcm-bar"><input class="tcm-in" data-q placeholder="Buscar mes o estado" value="' + esc(S.q) + '"><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Descargar</button></div>' +
        (!l.length ? M.vacio('Todavía no hay comisiones', 'Aparecerán aquí cuando Cristina proponga la primera.') : '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Mes</th>' + EMPRESAS.map(function (E) { return '<th class="r">' + esc(E.nombre.split(' ')[0]) + '</th>'; }).join('') + '<th class="r">Comisión</th><th>Estado</th><th></th></tr></thead><tbody>' + l.slice(S.pag * N, S.pag * N + N).map(function (x) {
          return '<tr><td><b>' + nomMes(x.periodo) + '</b><small>Corte al ' + M.fecha(x.fecha_corte) + '</small></td>' + EMPRESAS.map(function (E) { var o = (x.empresas || []).filter(function (e) { return e.cod === E.cod; })[0] || {}; return '<td class="r">' + M.money(o.bono) + '<small>' + (o.pct == null ? '—' : Number(o.pct).toFixed(2) + '%') + '</small></td>'; }).join('') + '<td class="r"><b>' + M.money(x.monto) + '</b></td><td>' + M.badge(x.estado, TONO[x.estado]) + '</td><td><button type="button" class="tcm-ib" title="Ver detalle" data-ver="' + x.periodo + '">' + svg(IC.ver) + '</button></td></tr>';
        }).join('') + '</tbody></table></div><div class="tcm-bar" style="margin-top:10px"><button type="button" class="tcm-b" data-p="-1"' + (S.pag ? '' : ' disabled') + '>Anterior</button><span class="tcm-muted">Página ' + (S.pag + 1) + ' de ' + n + '</span><button type="button" class="tcm-b" data-p="1"' + (S.pag < n - 1 ? '' : ' disabled') + '>Siguiente</button></div>');
      var q = c.querySelector('[data-q]'); q.oninput = function () { S.q = q.value; S.pag = 0; pintarHist(c, el, ctx); var z = c.querySelector('[data-q]'); z.focus(); z.setSelectionRange(z.value.length, z.value.length); };
      c.querySelectorAll('[data-p]').forEach(function (b) { b.onclick = function () { S.pag += Number(b.getAttribute('data-p')); pintarHist(c, el, ctx); }; });
      c.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { S.per = b.getAttribute('data-ver'); S.tab = 'mes'; refrescar(el, ctx); }; });
      c.querySelector('[data-csv]').onclick = function () { M.csv('comisiones_cobranza', [['Mes', 'Empresa', 'Vencido', 'Venta con IVA', '% vencido', 'Bono', 'Comisión del mes', 'Estado']].concat([].concat.apply([], l.map(function (x) { return (x.empresas || []).map(function (o) { return [x.periodo, o.nombre, o.vencido, o.venta, o.pct, o.bono, x.monto, x.estado]; }); })))); };
    }
    function pintarRegla(c) {
      var F = [['40% o más', 'No se paga bono'], ['30% a 39.99%', '$1,000'], ['20% a 29.99%', '$2,000'], ['15% a 19.99%', '$3,000'], ['10% a 14.99%', '$4,000'], ['Menos de 10%', 'Proporcional: 9% = $4,300, 5% = $5,500, 1% = $6,700'], ['Nada vencido', '$7,000']];
      c.innerHTML = '<div class="tcm-steps"><div class="on">Se suma lo vencido de cada empresa</div><div class="on">Se divide entre su venta del mes con IVA</div><div class="on">La tabla da el bono de cada empresa</div><div class="on">Se suman los tres y se dividen entre 3</div></div>' +
        '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Vencido entre venta del mes</th><th>Bono de esa empresa</th></tr></thead><tbody>' + F.map(function (f) { return '<tr><td><b>' + f[0] + '</b></td><td>' + f[1] + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="tcm-sec">Ejemplo</div><div class="tcm-muted">HEDMA 22% = $2,000. JOMAR 12% = $4,000. VH 35% = $1,000. Suman $7,000; entre 3 son <b>$2,333.33</b>.</div>' +
        '<div class="tcm-sec">¿Qué es vencido?</div><div class="tcm-muted">Una factura que no se ha pagado completa y ya cumplió 31 días desde que se emitió. Cuenta igual para todos los clientes, aunque tengan más días de crédito.</div>';
    }

    window.tcRegistrarModulo({
      id: 'cob-com', titulo: 'Comisiones', orden: 30, icono: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6', ayuda: 'Comisión mensual de Cobranza: cálculo, autorización y pago', areas: ['Cobranza', 'Administración', 'Contraloría', 'Pagos'],
      abrir: function (el, ctx) { S.per = S.per || M.hoy().slice(0, 7); el.innerHTML = '<div data-c></div>'; el.firstChild.innerHTML = M.skeleton(5); cargarRoles().then(function () { return refrescar(el, ctx); }); },
      contar: function () { return Promise.all([cargarRoles(), cargarLista()]).then(function () { return S.lista.filter(function (x) { return (x.estado === 'Por autorizar' && soyRol('com_cob_autoriza')) || (x.estado === 'Regresada' && soyRol('com_cob_revisa')) || (x.estado === 'Autorizada' && soyRol('com_cob_paga')); }).length; }); }
    });
  }
  iniciar();
})();
