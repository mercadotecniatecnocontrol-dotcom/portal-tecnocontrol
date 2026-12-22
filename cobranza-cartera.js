/* ══════════════════════════════════════════════════════════════════════
   cobranza-cartera.js — Cartera de Aspel, gestión de cobranza y comisiones
   (Cobranza, 17-dic-2026). Pestañas registradas en modulos-area.js.

   1. Cartera Aspel: cuentas por cobrar y vencidas por empresa (HEDMA, VH,
      JOMAR…), leídas de Supabase (v_aspel_estado_cuenta / v_aspel_facturas,
      que llena el sincronizador de la PC de Aspel). Solo lectura.
   2. Gestión de cobranza: bitácora por cliente de llamadas, mensajes,
      visitas, promesas de pago y atenciones, con agenda de próximo contacto
      y control de promesas cumplidas/incumplidas. Tabla: cob_gestiones.
   3. Comisiones: apartado en espera del archivo base de Cristi para definir
      el cálculo; aquí se sube y queda el recordatorio. Tabla: cob_comisiones_base.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__cobCarteraCargado) return; window.__cobCarteraCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    // Número de empresa en Aspel SAE → nombre. Confirmar con la PC de Aspel cuáles empresas se sincronizan.
    var EMP_ASPEL = { '01': 'HEDMA Tecnocontrol', '02': 'VH Verificación de Hidrocarburos', '03': 'JOMAR Verificaciones', '04': 'Desarrollos Tecno-Control' };
    var TIPOS = ['Llamada', 'WhatsApp', 'Correo', 'Visita', 'Promesa de pago', 'Atención / aclaración', 'Envío de estado de cuenta'];
    var RESULTADOS = ['Contestó', 'No contestó', 'Buzón / número equivocado', 'Pidió factura o documento', 'Pidió aclaración', 'Comprometió pago', 'Pagó', 'Se niega a pagar'];

    /* ───────── 1. CARTERA ASPEL ───────── */
    var C = { emp: '01', vista: 'clientes', datos: null, facts: null, err: null, q: '', cargando: false };
    function cargarCartera() {
      if (!window.tcAspel) { C.err = new Error('No cargó la conexión con Aspel (portal-supabase.js).'); return Promise.resolve(); }
      C.cargando = true;
      // 17-dic-2026: antes se leían las 3,000 facturas más recientes (pagadas o no) y se perdían las viejas con saldo
      // (por eso "Más de 90 días" salía en $0). Ahora se leen TODAS las que tienen saldo, en páginas de 1,000.
      function factsConSaldo() {
        return M.sb().then(function (c) {
          var out = [];
          function pag(p) {
            return c.from('v_aspel_facturas').select('*').eq('empresa', C.emp).gt('saldo', 0.5).order('fecha_venc', { ascending: true }).range(p, p + 999)
              .then(function (r) { if (r.error) throw r.error; out = out.concat(r.data || []); return (r.data || []).length === 1000 && p < 20000 ? pag(p + 1000) : out; });
          }
          return pag(0);
        });
      }
      // Último corte subido desde Excel para esta empresa (JOMAR, VH… mientras Aspel no se sincronice)
      function archivo() {
        return M.sb().then(function (c) {
          return c.from('cob_cartera_archivo').select('fecha_corte').eq('empresa', EMP_ASPEL[C.emp]).order('fecha_corte', { ascending: false }).limit(1).then(function (r) {
            var f = r.data && r.data[0] && r.data[0].fecha_corte; if (!f) return [];
            return c.from('cob_cartera_archivo').select('*').eq('empresa', EMP_ASPEL[C.emp]).eq('fecha_corte', f).limit(5000).then(function (q) { return q.data || []; });
          });
        }).catch(function () { return []; });
      }
      // Estado de cuenta: solo clientes con saldo (sin filtro, Supabase corta en 1,000 renglones y se perdían clientes)
      function edoCta() { return M.sb().then(function (c) { return c.from('v_aspel_estado_cuenta').select('*').eq('empresa', C.emp).gt('saldo_total', 0.5).limit(5000); }).then(function (r) { if (r.error) throw r.error; return r.data || []; }); }
      return Promise.all([edoCta().catch(function () { return []; }), factsConSaldo().catch(function () { return []; }), archivo()])
        .then(function (r) { C.datos = r[0] || []; C.facts = r[1] || []; C.arch = r[2] || []; C.err = null; })
        .catch(function (e) { C.err = e; C.datos = []; C.facts = []; }).finally(function () { C.cargando = false; });
    }
    function pick(o, ks) { for (var i = 0; i < ks.length; i++) if (o[ks[i]] != null && o[ks[i]] !== '') return o[ks[i]]; return null; }
    var K = {
      nombre: ['nombre', 'cliente', 'razon_social', 'nombre_cliente'], clave: ['clave', 'cve_clpv', 'cliente_clave'], saldo: ['saldo', 'saldo_total', 'por_cobrar', 'total'],
      vencido: ['vencido', 'saldo_vencido', 'importe_vencido'], dias: ['dias_vencido', 'dias_max', 'max_dias_vencido', 'antiguedad'],
      fVenc: ['fecha_venc', 'fecha_vencimiento', 'fch_venc', 'vencimiento'], fDoc: ['fecha_doc', 'fecha'], doc: ['cve_doc', 'folio', 'documento'], fImporte: ['importe', 'total', 'can_tot'], fSaldo: ['saldo', 'saldo_pendiente', 'por_cobrar'], plaza: ['plaza']
    };
    function antig(f) { var fv = pick(f, K.fVenc); return fv ? M.diasEntre(fv) : null; }
    /* Vista cuando la empresa no está en el sincronizador: último Excel de antigüedad de saldos subido */
    function pintarArchivo(el, ctx) {
      var A = C.arch || [], q = M.norm(C.q), codigos = Object.keys(EMP_ASPEL);
      var B = [['al_corriente', 'Al corriente', '#2F5BEA'], ['d1_30', '1 a 30 días', '#F59E0B'], ['d31_60', '31 a 60 días', '#EA580C'], ['d61_90', '61 a 90 días', '#DC2626'], ['d91_mas', 'Más de 90 días', '#7F1D1D']];
      var tot = function (k) { return A.reduce(function (t, x) { return t + Number(x[k] || 0); }, 0); };
      var total = tot('saldo'), venc = total - tot('al_corriente');
      var l = A.filter(function (x) { return Number(x.saldo) > 0.5 && (!q || M.norm(x.cliente + ' ' + x.clave).indexOf(q) >= 0); }).sort(function (a, b) { return Number(b.d91_mas) - Number(a.d91_mas) || Number(b.saldo) - Number(a.saldo); });
      el.innerHTML = '<div class="tcm-hd"><div><h3>Cartera · ' + esc(EMP_ASPEL[C.emp]) + '</h3><p>' + (A.length ? 'Antigüedad de saldos al <b>' + M.fecha(A[0].fecha_corte) + '</b>, cargada desde el Excel de Aspel (' + esc(A[0].archivo || '') + '). Esta empresa todavía no llega por el sincronizador; sube un corte nuevo cuando lo tengas.' : 'Esta empresa todavía no llega por el sincronizador de Aspel. Sube el reporte "Antigüedad de saldos" de Aspel en Excel.') + '</p></div>' +
        '<div class="tcm-acc"><select class="tcm-se" data-emp>' + codigos.map(function (c) { return '<option value="' + c + '"' + (C.emp === c ? ' selected' : '') + '>' + esc(EMP_ASPEL[c]) + '</option>'; }).join('') + '</select><button type="button" class="tcm-b pri" data-subir>' + svg(IC.subir) + 'Subir antigüedad de saldos</button>' + (A.length ? '<button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button>' : '') + '</div></div>' +
        (A.length ? '<div class="tcm-kpis"><div class="tcm-kpi"><small>Total por cobrar</small><b>' + M.money(total) + '</b><span>' + l.length + ' clientes con saldo</span></div><div class="tcm-kpi"><small>Vencido</small><b style="color:#DC2626">' + M.money(venc) + '</b><span>' + (total ? Math.round(venc / total * 100) : 0) + '% de la cartera</span></div><div class="tcm-kpi"><small>Más de 90 días</small><b style="color:#7F1D1D">' + M.money(tot('d91_mas')) + '</b><span>Riesgo alto</span></div></div>' +
          '<div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin-bottom:6px;background:#F1F5F9">' + B.map(function (b) { var v = tot(b[0]); return v ? '<div title="' + b[1] + ': ' + M.money(v) + '" style="flex:' + v + ';background:' + b[2] + '"></div>' : ''; }).join('') + '</div>' +
          '<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:11.5px;color:#475569;margin-bottom:14px">' + B.map(function (b) { return '<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + b[2] + ';margin-right:5px"></i>' + b[1] + ' · <b>' + M.money(tot(b[0])) + '</b></span>'; }).join('') + '</div>' +
          '<div class="tcm-bar"><input class="tcm-in" style="min-width:260px" placeholder="Buscar cliente…" value="' + esc(C.q) + '" data-q></div>' +
          '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Cliente</th><th class="r">Saldo</th>' + B.map(function (b) { return '<th class="r">' + b[1] + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' + l.map(function (x) {
            return '<tr><td><b>' + esc(x.cliente) + '</b><small>Clave ' + esc(x.clave || '') + '</small></td><td class="r"><b>' + M.money(x.saldo) + '</b></td>' + B.map(function (b) { var v = Number(x[b[0]] || 0); return '<td class="r" style="color:' + (v ? (b[0] === 'al_corriente' ? '#0A1628' : b[2]) : '#CBD5E1') + '">' + M.money(v) + '</td>'; }).join('') +
              '<td class="tcm-ac"><button type="button" class="tcm-ib" title="Registrar llamada o promesa de este cliente" data-gest="' + esc(x.clave || '') + '" data-nom="' + esc(x.cliente) + '">' + svg(IC.mas, 15) + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : M.vacio('Sin cartera de esta empresa', 'Sube el Excel de "Antigüedad de saldos" que genera Aspel para esta empresa.'));
      var se = el.querySelector('[data-emp]'); se.onchange = function () { C.emp = se.value; el.innerHTML = M.skeleton(5); cargarCartera().then(function () { pintarCartera(el, ctx); }); };
      var qi = el.querySelector('[data-q]'); if (qi) qi.oninput = function () { C.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { pintarArchivo(el, ctx); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelectorAll('[data-gest]').forEach(function (b) { b.onclick = function () { nuevaGestion({ empresa: EMP_ASPEL[C.emp], cliente_clave: b.getAttribute('data-gest'), cliente_nombre: b.getAttribute('data-nom') }, null); }; });
      var cs = el.querySelector('[data-csv]'); if (cs) cs.onclick = function () { M.csv('cartera_' + C.emp + '_' + (A[0] && A[0].fecha_corte), [['Clave', 'Cliente', 'Saldo', 'Al corriente', '1-30', '31-60', '61-90', '91 o más']].concat(l.map(function (x) { return [x.clave, x.cliente, x.saldo, x.al_corriente, x.d1_30, x.d31_60, x.d61_90, x.d91_mas]; }))); };
      el.querySelector('[data-subir]').onclick = function () { subirAntiguedad(el, ctx); };
    }
    /* Lee el reporte "Antigüedad de saldos" de Aspel (Excel), sin detalle */
    function subirAntiguedad(el, ctx) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.xlsx,.xls,.csv';
      inp.onchange = function () {
        var f = inp.files[0]; if (!f) return;
        M.leerTabla(f).then(function (filas) {
          var h = -1; for (var i = 0; i < Math.min(filas.length, 60); i++) if ((filas[i] || []).some(function (v) { return /al corriente/.test(M.norm(v)); })) { h = i; break; }
          if (h < 0) throw new Error('No encontré la columna "Al Corriente". Debe ser el reporte de Antigüedad de saldos de Aspel.');
          var enc = filas[h].map(M.norm), col = function (rx) { for (var j = 0; j < enc.length; j++) if (rx.test(enc[j])) return j; return -1; };
          var C2 = { saldo: col(/^total/), al_corriente: col(/al corriente/), d1_30: col(/^1 ?- ?30/), d31_60: col(/^31/), d61_90: col(/^61/), d91_mas: col(/^91/) };
          var corte = ''; filas.slice(0, h).forEach(function (r) { (r || []).forEach(function (v, j) { if (/fecha de referencia/.test(M.norm(v))) { for (var k = j + 1; k < r.length; k++) { var d = M.fechaDe(r[k]); if (d) { corte = d; break; } } } }); });
          var out = [];
          for (var i2 = h + 1; i2 < filas.length; i2++) {
            var r = filas[i2] || [], clave = null, cli = null;
            for (var j2 = 0; j2 < Math.min(r.length, C2.saldo > 0 ? C2.saldo : 6); j2++) { var v = String(r[j2] == null ? '' : r[j2]).trim(); if (!v) continue; if (clave == null && /^\d+$/.test(v)) clave = v; else if (clave != null && !cli && /[a-z]/i.test(v)) cli = v; }
            if (!clave || !cli) continue;
            var o = { clave: clave, cliente: cli }; Object.keys(C2).forEach(function (k) { o[k] = C2[k] >= 0 ? M.num(r[C2[k]]) : 0; });
            out.push(o);
          }
          if (!out.length) throw new Error('No encontré clientes en el archivo.');
          corte = prompt('Fecha del corte (AAAA-MM-DD):', corte || M.hoy()); if (!corte) return;
          var emp = EMP_ASPEL[C.emp], u = M.usuario();
          if (!confirm(out.length + ' clientes por ' + M.money(out.reduce(function (t, x) { return t + x.saldo; }, 0)) + ' para ' + emp + ' al ' + corte + '.\n\nSi ya había un corte con esa fecha, se reemplaza. ¿Guardar?')) return;
          return M.sb().then(function (c) {
            return c.from('cob_cartera_archivo').delete().eq('empresa', emp).eq('fecha_corte', corte).then(function () {
              return c.from('cob_cartera_archivo').insert(out.map(function (x) { return Object.assign(x, { empresa: emp, fecha_corte: corte, archivo: f.name, cargado_por: u.correo }); }));
            });
          }).then(function (r) { if (r.error) throw r.error; return cargarCartera(); }).then(function () { pintarCartera(el, ctx); });
        }).catch(function (e) { alert(e.message || e); });
      };
      inp.click();
    }
    function pintarCartera(el, ctx) {
      if (C.err) { el.innerHTML = '<div class="tcm-hd"><div><h3>Cartera de Aspel</h3></div></div>' + M.errorHTML(C.err) + '<p class="tcm-muted" style="margin-top:10px">Si dice que no tienes permiso, pide que agreguen tu correo a la lista de lectores de Aspel (aspel_lectores en Supabase).</p>'; return; }
      var F = (C.facts || []).filter(function (f) { return Number(pick(f, K.fSaldo) || 0) > 0.5; });
      if (!F.length && !(C.datos || []).some(function (e) { return Number(pick(e, K.saldo) || 0) > 0.5; })) return pintarArchivo(el, ctx);
      var cubetas = [['Por vencer', function (d) { return d == null || d <= 0; }, '#2F5BEA'], ['1 a 30 días', function (d) { return d > 0 && d <= 30; }, '#F59E0B'], ['31 a 60 días', function (d) { return d > 30 && d <= 60; }, '#EA580C'], ['61 a 90 días', function (d) { return d > 60 && d <= 90; }, '#DC2626'], ['Más de 90 días', function (d) { return d > 90; }, '#7F1D1D']];
      var sum = cubetas.map(function (c) { return F.filter(function (f) { return c[1](antig(f)); }).reduce(function (t, f) { return t + Number(pick(f, K.fSaldo) || 0); }, 0); });
      // Cifra oficial = estado de cuenta de Aspel (la misma que usa el Panel de Administración).
      // Las cubetas de antigüedad salen de las facturas; lo que el estado de cuenta trae y no es factura
      // (saldos antiguos, notas de cargo) se muestra aparte como "Otros documentos".
      var sumFact = sum.reduce(function (a, b) { return a + b; }, 0);
      var E = (C.datos || []).filter(function (e) { return Number(pick(e, K.saldo) || 0) > 0.5; });
      var total = E.length ? E.reduce(function (t, e) { return t + Number(pick(e, K.saldo) || 0); }, 0) : sumFact;
      var venc = E.length ? E.reduce(function (t, e) { return t + Number(pick(e, K.vencido) || 0); }, 0) : sumFact - sum[0];
      var otros = Math.round((total - sumFact) * 100) / 100;
      if (otros > 1) { cubetas.push(['Otros documentos (no factura)', function () { return false; }, '#94A3B8']); sum.push(otros); }
      var hoy = M.hoy(), semana = F.filter(function (f) { var d = antig(f); return d != null && d <= 0 && d >= -7; });
      var q = M.norm(C.q);
      // agrupado por cliente (desde facturas; si no hay, desde el estado de cuenta)
      var porCli = {};
      F.forEach(function (f) { var k = String(pick(f, K.clave) || pick(f, ['cve_clpv']) || '—').trim(); var o = porCli[k] || (porCli[k] = { clave: k, nombre: pick(f, K.nombre) || '', saldo: 0, vencido: 0, dias: 0, n: 0 }); var s = Number(pick(f, K.fSaldo) || 0), d = antig(f) || 0; o.saldo += s; if (d > 0) o.vencido += s; o.dias = Math.max(o.dias, d); o.n++; });
      E.forEach(function (e) { var k = String(pick(e, K.clave) || '').trim(); if (!k) return; var o = porCli[k] || (porCli[k] = { clave: k, nombre: '', n: 0 }); o.saldo = Number(pick(e, K.saldo) || 0); o.vencido = Number(pick(e, K.vencido) || 0); o.dias = Number(pick(e, K.dias) || 0); o.nombre = pick(e, K.nombre) || o.nombre || ''; });
      var clientes = Object.keys(porCli).map(function (k) { return porCli[k]; }).filter(function (o) { return o.saldo > 0.5 && (!q || M.norm(o.nombre + ' ' + o.clave).indexOf(q) >= 0); }).sort(function (a, b) { return b.vencido - a.vencido || b.saldo - a.saldo; });
      var facts = F.filter(function (f) { return !q || M.norm([pick(f, K.nombre), pick(f, K.doc), pick(f, K.clave)].join(' ')).indexOf(q) >= 0; }).sort(function (a, b) { return (antig(b) || -999) - (antig(a) || -999); });
      var codigos = Object.keys(EMP_ASPEL);
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>¿Quién nos debe?</h3><p>Los clientes de arriba son los más urgentes (los que más deben vencido). Los datos vienen de Aspel y se actualizan solos.</p></div>' +
        '<div class="tcm-acc"><select class="tcm-se" data-emp>' + codigos.map(function (c) { return '<option value="' + c + '"' + (C.emp === c ? ' selected' : '') + '>' + esc(EMP_ASPEL[c]) + '</option>'; }).join('') + '</select><button type="button" class="tcm-b" data-rec title="Volver a leer de Aspel">' + svg(IC.rec) + 'Actualizar</button><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button></div></div>' +
        (!F.length && !(C.datos || []).length ? M.vacio('Sin datos de esta empresa', 'Puede que el sincronizador de Aspel todavía no lea esta empresa. Revisa con Sistemas que la incluya.') :
          '<div class="tcm-kpis"><div class="tcm-kpi"><small>Total por cobrar</small><b>' + M.money(total) + '</b><span>' + F.length + ' facturas con saldo</span></div><div class="tcm-kpi"><small>Vencido</small><b style="color:#DC2626">' + M.money(venc) + '</b><span>' + (total ? Math.round(venc / total * 100) : 0) + '% de la cartera</span></div><div class="tcm-kpi"><small>Vence esta semana</small><b>' + M.money(semana.reduce(function (t, f) { return t + Number(pick(f, K.fSaldo) || 0); }, 0)) + '</b><span>' + semana.length + ' facturas</span></div><div class="tcm-kpi"><small>Más de 90 días</small><b style="color:#7F1D1D">' + M.money(sum[4]) + '</b><span>Riesgo alto' + (otros > 1 ? ' · + ' + M.money(otros) + ' en otros documentos' : '') + '</span></div></div>' +
          '<div style="display:flex;height:14px;border-radius:7px;overflow:hidden;margin-bottom:6px;background:#F1F5F9">' + sum.map(function (v, i) { return v ? '<div title="' + cubetas[i][0] + ': ' + M.money(v) + '" style="flex:' + v + ';background:' + cubetas[i][2] + '"></div>' : ''; }).join('') + '</div>' +
          '<div style="display:flex;gap:14px;flex-wrap:wrap;font-size:11.5px;color:#475569;margin-bottom:14px">' + cubetas.map(function (c, i) { return '<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + c[2] + ';margin-right:5px"></i>' + c[0] + ' · <b>' + M.money(sum[i]) + '</b></span>'; }).join('') + '</div>' +
          '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px;margin:0 0 14px">' + [['1', 'Escoge un cliente', 'Empieza por el de hasta arriba de la lista.'], ['2', 'Toca “Ver qué debe”', 'Ves sus facturas y le mandas su estado de cuenta en PDF.'], ['3', 'Toca “Anotar llamada”', 'Escribe qué te dijo y cuándo va a pagar.']].map(function (p) { return '<div style="display:flex;gap:10px;align-items:flex-start;background:#F1F5FB;border-radius:10px;padding:10px 12px"><b style="flex:none;width:26px;height:26px;border-radius:50%;background:#1D2E73;color:#fff;display:grid;place-items:center;font-size:13px">' + p[0] + '</b><span style="font-size:12.5px;color:#334155"><b style="display:block;color:#0A1628">' + p[1] + '</b>' + p[2] + '</span></div>'; }).join('') + '</div>' +
          '<div class="tcm-tabs"><button type="button" class="tcm-tab' + (C.vista === 'clientes' ? ' on' : '') + '" data-v="clientes">Por cliente<em>' + clientes.length + '</em></button><button type="button" class="tcm-tab' + (C.vista === 'facturas' ? ' on' : '') + '" data-v="facturas">Por factura<em>' + facts.length + '</em></button></div>' +
          '<div class="tcm-bar"><input class="tcm-in" style="min-width:260px" placeholder="Buscar cliente o factura…" value="' + esc(C.q) + '" data-q></div>' +
          (C.vista === 'clientes'
            ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Cliente</th><th class="r">Saldo</th><th class="r">Vencido</th><th class="r">Días de atraso</th><th class="r">Facturas</th><th>¿Qué hago?</th></tr></thead><tbody>' + clientes.map(function (o) {
              return '<tr><td><a href="javascript:void 0" data-fic="' + esc(o.clave) + '" title="Ver todo lo que debe este cliente" style="color:#1D2E73;text-decoration:none"><b>' + esc(o.nombre || o.clave) + '</b></a><small>Clave ' + esc(o.clave) + '</small></td><td class="r">' + M.money(o.saldo) + '</td><td class="r" style="color:' + (o.vencido ? '#DC2626' : '#94A3B8') + ';font-weight:700">' + M.money(o.vencido) + '</td><td class="r">' + (o.dias > 0 ? o.dias : '—') + '</td><td class="r">' + (o.n || '—') + '</td>' +
                '<td class="tcm-ac" style="white-space:nowrap"><button type="button" class="tcm-b" title="Ver sus facturas y mandarle su estado de cuenta" data-fic="' + esc(o.clave) + '">' + svg('M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 14) + 'Ver qué debe</button> <button type="button" class="tcm-b pri" title="Anotar qué te dijo el cliente y cuándo va a pagar" data-gest="' + esc(o.clave) + '" data-nom="' + esc(o.nombre) + '">' + svg('M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z', 14) + 'Anotar llamada</button></td></tr>';
            }).join('') + '</tbody></table></div>'
            : '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Factura</th><th>Cliente</th><th>Fecha</th><th>Vence</th><th class="r">Importe</th><th class="r">Saldo</th><th>Antigüedad</th></tr></thead><tbody>' + facts.map(function (f) {
              var d = antig(f);
              return '<tr><td><a href="javascript:void 0" data-fexp="' + esc(pick(f, K.doc) || '') + '" data-fcli="' + esc(pick(f, K.clave) || '') + '" title="Ver expediente de la factura" style="color:#1D2E73"><b style="font-family:monospace">' + esc(pick(f, K.doc) || '—') + '</b></a>' + (pick(f, K.plaza) ? '<small>' + esc(pick(f, K.plaza)) + '</small>' : '') + '<div data-hcad="' + esc(pick(f, K.doc) || '') + '" style="margin-top:3px"></div></td><td>' + esc(pick(f, K.nombre) || pick(f, K.clave) || '—') + '</td><td>' + M.fecha(pick(f, K.fDoc)) + '</td><td>' + M.fecha(pick(f, K.fVenc)) + '</td><td class="r">' + M.money(pick(f, K.fImporte)) + '</td><td class="r"><b>' + M.money(pick(f, K.fSaldo)) + '</b></td><td>' + (d == null ? '—' : d > 0 ? M.badge(d + ' días vencida', d > 60 ? 'bad' : 'warn') : M.badge('Vence en ' + (-d) + ' días', 'info')) + '</td></tr>';
            }).join('') + '</tbody></table></div>'));
      var se = el.querySelector('[data-emp]'); se.onchange = function () { C.emp = se.value; el.innerHTML = M.skeleton(5); cargarCartera().then(function () { pintarCartera(el, ctx); }); };
      el.querySelector('[data-rec]').onclick = function () { el.innerHTML = M.skeleton(5); cargarCartera().then(function () { pintarCartera(el, ctx); }); };
      el.querySelectorAll('[data-v]').forEach(function (b) { b.onclick = function () { C.vista = b.getAttribute('data-v'); pintarCartera(el, ctx); }; });
      var qi = el.querySelector('[data-q]'); if (qi) qi.oninput = function () { C.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { pintarCartera(el, ctx); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelectorAll('[data-gest]').forEach(function (b) { b.onclick = function () { nuevaGestion({ empresa: EMP_ASPEL[C.emp], cliente_clave: b.getAttribute('data-gest'), cliente_nombre: b.getAttribute('data-nom') }, null); }; });
      if (C.vista === 'facturas') llenarCadenas(el);
      el.querySelectorAll('[data-fexp]').forEach(function (a) { a.onclick = function () { var d = a.getAttribute('data-fexp'), f = (C.facts || []).filter(function (x) { return pick(x, K.doc) === d; })[0]; expedienteFactura(d, f, f ? { clave: String(pick(f, K.clave) || '').trim(), nombre: pick(f, K.nombre) } : null); }; });
      el.querySelectorAll('[data-fic]').forEach(function (a) { a.onclick = function () { var k = a.getAttribute('data-fic'); fichaCliente(porCli[k] || { clave: k, nombre: k }); }; });
      el.querySelector('[data-csv]').onclick = function () {
        M.csv('cartera_aspel_' + C.emp, [['Factura', 'Clave cliente', 'Cliente', 'Plaza', 'Fecha', 'Vence', 'Importe', 'Saldo', 'Días vencida']].concat(facts.map(function (f) { return [pick(f, K.doc), pick(f, K.clave), pick(f, K.nombre), pick(f, K.plaza), pick(f, K.fDoc), pick(f, K.fVenc), pick(f, K.fImporte), pick(f, K.fSaldo), antig(f)]; })));
      };
    }

    /* ── Ficha del cliente (21-dic-2026, junta de cobranza): todo lo que debe un cliente en una sola
          ventana — facturas pendientes con antigüedad, datos de contacto, problemas de captura en Aspel
          e historial de llamadas/promesas — para no brincar entre pantallas. ── */
    var KC = { correo: ['correo', 'email', 'mail', 'emailpred', 'correo_cliente'], tel: ['telefono', 'tel', 'telefono_cliente'], vend: ['vendedor', 'nombre_vendedor', 'cve_vend'], est: ['estatus_cobro', 'estatus'] };
    /* ── Historial de documentos de Aspel por factura (21-dic-2026): Cotización → Pedido → Remisión → Factura,
          más la evidencia de entrega del pedido de Almacén. Se consulta en bloque y se guarda en memoria. ── */
    var CAD = {}, SURT = null, RESEV = {};
    var PASOS = [['C', 'Cotización', '#475569'], ['P', 'Pedido', '#1D2E73'], ['R', 'Remisión', '#0E7490'], ['F', 'Factura', '#15803D']];
    function lim(v) { return String(v == null ? '' : v).trim(); }
    function cadenasLote(folios) {
      folios = folios.map(lim).filter(function (x) { return x && !CAD[x]; });
      if (!folios.length) return Promise.resolve(CAD);
      var vis = {}, CAMPOS = 'tip_doc,cve_doc,tip_doc_ant,doc_ant,fecha_doc,total,status,cve_pedi';
      function pedir(tip, cves) {
        var lotes = []; for (var i = 0; i < cves.length; i += 150) lotes.push(cves.slice(i, i + 150));
        return M.sb().then(function (c) { return Promise.all(lotes.map(function (l) { return c.from('aspel_documentos').select(CAMPOS).eq('empresa', C.emp).eq('tip_doc', tip).in('cve_doc', l); })); })
          .then(function (rs) { var out = []; rs.forEach(function (r) { if (!r.error) out = out.concat(r.data || []); }); return out; });
      }
      function nivel(pend, n) {
        var tips = Object.keys(pend); if (!tips.length || n > 5) return Promise.resolve();
        return Promise.all(tips.map(function (t) { return pedir(t, pend[t]); })).then(function (rs) {
          var sig = {};
          rs.forEach(function (rows) { rows.forEach(function (d) {
            var k = lim(d.tip_doc) + '|' + lim(d.cve_doc); vis[k] = d;
            var ta = lim(d.tip_doc_ant), da = lim(d.doc_ant);
            if (ta && da && !vis[ta + '|' + da]) { (sig[ta] = sig[ta] || []); if (sig[ta].indexOf(da) < 0) sig[ta].push(da); }
          }); });
          return nivel(sig, n + 1);
        });
      }
      return nivel({ F: folios }, 0).then(function () {
        folios.forEach(function (fo) {
          var ch = {}, cur = vis['F|' + fo], g = 0;
          while (cur && g++ < 6) { var t = lim(cur.tip_doc); if (!ch[t]) ch[t] = { cve: lim(cur.cve_doc), fecha: cur.fecha_doc, total: cur.total, status: cur.status, oc: lim(cur.cve_pedi) }; if (!ch.oc && lim(cur.cve_pedi)) ch.oc = lim(cur.cve_pedi); cur = vis[lim(cur.tip_doc_ant) + '|' + lim(cur.doc_ant)]; }
          CAD[fo] = ch;
        });
        return CAD;
      }).catch(function () { return CAD; });
    }
    function surtidos() {
      if (!SURT) SURT = (window.tcSbListarTodosSurtidos ? window.tcSbListarTodosSurtidos() : Promise.resolve([])).then(function (l) {
        l = l || [];
        if (window.tcSbResumenEvidenciasDocs && l.length) return window.tcSbResumenEvidenciasDocs(l.map(function (p) { return p.id; })).then(function (r) {
          l.forEach(function (p) { var ev = (r.evidencias || {})[p.id] || {}, alguna = Object.keys(ev).some(function (k) { return !!ev[k]; }); RESEV[p.id] = { salida: alguna, remision: !!ev.remision, docs: ((r.documentos || {})[p.id] || 0) > 0 }; }); return l;
        }).catch(function () { return l; });
        return l;
      }).catch(function () { return []; });
      return SURT;
    }
    // Servicios cerrados de Operaciones (último año), una sola vez
    var CIER = null;
    function cierres() {
      if (!CIER) CIER = (typeof window.opsCbCierres === 'function' ? window.opsCbCierres({ desde: new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10), hasta: M.hoy() }) : Promise.resolve([])).catch(function () { return []; });
      return CIER;
    }
    function osDe(lista, ch, doc) {
      var p = ch && ch.P && ch.P.cve, r = ch && ch.R && ch.R.cve;
      return (lista || []).filter(function (x) { return (x.remisiones || []).some(function (z) { return (doc && String(z.factura || '').indexOf(doc) >= 0) || (r && lim(z.folio) === r); }) || (p && (x.pedidos || []).some(function (z) { return lim(z.folio) === p; })); });
    }
    function pedidoDe(lista, ch) {
      var p = ch && ch.P && ch.P.cve, r = ch && ch.R && ch.R.cve;
      return (lista || []).filter(function (s) { return (p && lim(s.folio) === p) || (r && lim(s.remisionAspelFolio) === r); });
    }
    function entregaDe(peds) {
      if (!peds.length) return null;
      var e = peds.reduce(function (a, s) { var x = RESEV[s.id] || {}; return { salida: a.salida || x.salida, remision: a.remision || x.remision, docs: a.docs || x.docs }; }, {});
      return (e.remision || e.salida) ? 'ok' : 'sin';
    }
    function chipsCadena(ch, ent, oss) {
      var h = PASOS.map(function (p) { var d = ch[p[0]]; return '<span title="' + p[1] + (d ? ' ' + esc(d.cve) + ' · ' + M.fecha(d.fecha) : ': no está ligada en Aspel') + '" style="display:inline-block;padding:1px 6px;border-radius:9px;font-size:10px;font-weight:700;margin:0 2px 2px 0;' + (d ? 'background:' + p[2] + ';color:#fff' : 'background:#F1F5F9;color:#94A3B8') + '">' + p[1] + '</span>'; }).join('<span style="color:#CBD5E1;font-size:10px">›</span>');
      if (ch.oc) h += ' <span title="Orden de compra del cliente (campo Su pedido de Aspel)" style="display:inline-block;padding:1px 6px;border-radius:9px;font-size:10px;font-weight:700;background:#EEF2FF;color:#3730A3">OC ' + esc(ch.oc) + '</span>';
      (oss || []).forEach(function (x) { h += ' <span title="Orden de servicio de Operaciones' + (x.estacion ? ' · ' + esc(x.estacion) : '') + '" style="display:inline-block;padding:1px 6px;border-radius:9px;font-size:10px;font-weight:700;background:#F3E8FF;color:#6D28D9">O.S. ' + esc(x.os || '') + '</span>'; });
      if (ent) h += ' <span title="' + (ent === 'ok' ? 'El pedido tiene evidencia de salida o remisión firmada' : 'El pedido no tiene evidencia de entrega subida') + '" style="display:inline-block;padding:1px 6px;border-radius:9px;font-size:10px;font-weight:700;' + (ent === 'ok' ? 'background:#DCFCE7;color:#15803D' : 'background:#FEF3C7;color:#B45309') + '">' + (ent === 'ok' ? 'Entregado ✓' : 'Sin evidencia de entrega') + '</span>';
      return h;
    }
    // Llena todos los [data-hcad="FOLIO"] dentro de un contenedor
    function llenarCadenas(root) {
      var celdas = Array.prototype.slice.call(root.querySelectorAll('[data-hcad]')), fol = celdas.map(function (c) { return c.getAttribute('data-hcad'); });
      if (!fol.length) return;
      Promise.all([cadenasLote(fol), surtidos()]).then(function (r) {
        var lista = r[1];
        celdas.forEach(function (c) { var d = c.getAttribute('data-hcad'), ch = CAD[d] || {}; c.innerHTML = chipsCadena(ch, entregaDe(pedidoDe(lista, ch))); });
        // Las O.S. llegan después (la consulta de Operaciones es más pesada)
        cierres().then(function (cl) { celdas.forEach(function (c) { var d = c.getAttribute('data-hcad'), ch = CAD[d] || {}, os = osDe(cl, ch, d); if (os.length) c.innerHTML = chipsCadena(ch, entregaDe(pedidoDe(lista, ch)), os); }); });
      });
    }
    /* ── Contacto del cliente guardado en el portal (cob_contactos, 21-dic-2026): lo que se captura una vez
          ya no se vuelve a pedir. Tiene prioridad sobre lo que llega de Aspel. ── */
    function contactoDe(clave) {
      clave = lim(clave);
      return M.sb().then(function (c) {
        return Promise.all([
          c.from('cob_contactos').select('telefono,correo').eq('empresa', C.emp).eq('clave', clave).limit(1).then(function (r) { return (r && !r.error && r.data && r.data[0]) || {}; }, function () { return {}; }),
          c.from('aspel_clientes').select('telefono,correo').eq('empresa', C.emp).eq('clave', clave).limit(1).then(function (r) { return (r && r.data && r.data[0]) || {}; }, function () { return {}; })
        ]);
      }).then(function (r) {
        var pt = lim(r[0].telefono), pm = lim(r[0].correo), at = lim(r[1].telefono), am = /@/.test(r[1].correo || '') ? lim(r[1].correo) : '';
        return { tel: pt || at, mail: pm || am, telDe: pt ? 'portal' : at ? 'aspel' : '', mailDe: pm ? 'portal' : am ? 'aspel' : '' };
      }).catch(function () { return { tel: '', mail: '' }; });
    }
    function guardarContacto(clave, nombre, tel, mail) {
      clave = lim(clave); if (!clave) return Promise.resolve(false);
      var u = M.usuario() || {}, fila = { empresa: C.emp, clave: clave, cliente_nombre: nombre || null, telefono: lim(tel) || null, correo: /@/.test(mail || '') ? lim(mail) : null, actualizado_por: u.correo || null, actualizado_en: new Date().toISOString() };
      return M.sb().then(function (c) { return c.from('cob_contactos').upsert(fila, { onConflict: 'empresa,clave' }); })
        .then(function (r) { if (r && r.error) throw r.error; return true; });
    }
    /* ── Aviso automático al vendedor (21-dic-2026): si el cliente pide aclaración de una factura, le llega al
          vendedor del cliente (número de vendedor de Aspel → correo en cob_vendedores; se pide una sola vez). ── */
    function avisarVendedor(fila) {
      var acl = /aclaraci/i.test((fila.resultado || '') + ' ' + (fila.tipo || ''));
      if (!acl || !fila.cliente_clave) return Promise.resolve();
      var clave = lim(fila.cliente_clave), emp = C.emp;
      var f = (C.facts || []).filter(function (x) { return lim(pick(x, K.clave)) === clave && pick(x, KC.vend); })[0];
      var vendP = f ? Promise.resolve(lim(pick(f, KC.vend))) : M.sb().then(function (c) { return c.from('aspel_clientes').select('cve_vend').eq('empresa', emp).eq('clave', clave).limit(1); }).then(function (r) { return lim(r && r.data && r.data[0] && r.data[0].cve_vend); }, function () { return ''; });
      return vendP.then(function (cv) {
        if (!cv) { alert('Este cliente no tiene vendedor asignado en Aspel, así que no se le pudo avisar a nadie de la aclaración.'); return; }
        return M.sb().then(function (c) { return c.from('cob_vendedores').select('correo,nombre').eq('empresa', emp).eq('cve_vend', cv).limit(1); })
          .then(function (r) { return (r && !r.error && r.data && r.data[0]) || {}; }, function () { return {}; })
          .then(function (v) {
            var correo = lim(v.correo);
            if (!/@/.test(correo)) {
              correo = lim(prompt('El cliente pidió una aclaración y hay que avisarle a su vendedor (núm. ' + cv + ' en Aspel).\n\nEscribe el correo con el que ese vendedor entra al portal. Solo se pide una vez:', '') || '');
              if (!/@/.test(correo)) return;
              M.sb().then(function (c) { return c.from('cob_vendedores').upsert({ empresa: emp, cve_vend: cv, correo: correo, actualizado_por: (M.usuario() || {}).correo || null, actualizado_en: new Date().toISOString() }, { onConflict: 'empresa,cve_vend' }); }).catch(function () {});
            }
            var msg = 'Aclaración de cobranza: ' + (fila.cliente_nombre || clave) + (fila.documentos ? ' · factura ' + fila.documentos : '') + (fila.nota ? ' — ' + fila.nota : '') + ' (anotó ' + (fila.usuario_nombre || fila.usuario_email || 'Cobranza') + ')';
            return M.notificarA(correo, msg, { tipo: 'aclaracion_cobranza', modulo: 'Cobranza' }).then(function () { if (window.mostrarPush) window.mostrarPush('Cobranza', 'Se le avisó al vendedor (' + correo + ')'); });
          });
      }).catch(function () {});
    }
    /* ── Factura ORIGINAL de Aspel por correo (21-dic-2026): el portal deja la solicitud en cob_envios y el
          programa enviar-facturas-aspel.js de la PC de Aspel manda el PDF y XML timbrados desde el correo de Cobranza. ── */
    function enviarOriginal(docs, para, cli, cuerpo) {
      docs = (docs || []).map(lim).filter(Boolean);
      if (!docs.length) { alert('No hay facturas para mandar.'); return Promise.resolve(); }
      para = lim(para);
      if (!/@/.test(para)) para = lim(prompt('Correo del cliente al que se le manda la factura original:', '') || '');
      if (!/@/.test(para)) return Promise.resolve();
      if (cli && cli.clave) guardarContacto(cli.clave, cli.nombre, cli.tel, para).catch(function () {});
      var u = M.usuario() || {}, emp = EMP_ASPEL[C.emp];
      var fila = { empresa: C.emp, cliente_clave: (cli && cli.clave) || null, cliente_nombre: (cli && cli.nombre) || null, documentos: docs.join(', '), para: para,
        asunto: (docs.length === 1 ? 'Factura ' : 'Facturas ') + docs.join(', ') + ' · ' + emp,
        cuerpo: cuerpo || ('Buen día' + (cli && cli.nombre ? ', ' + cli.nombre : '') + '.\n\nLe compartimos ' + (docs.length === 1 ? 'su factura ' : 'sus facturas ') + docs.join(', ') + ' (PDF y XML).\n\nSi ya realizó el pago, ¿nos puede compartir el comprobante para aplicarlo? Gracias.\n\nCobranza · ' + emp),
        estado: 'pendiente', creado_por: u.correo || null };
      return M.sb().then(function (c) { return c.from('cob_envios').insert(fila).select('id').single(); }).then(function (r) {
        if (r.error) throw r.error;
        if (window.mostrarPush) window.mostrarPush('Cobranza', 'Factura en cola: se manda en menos de 1 minuto desde el correo de Cobranza.');
        var id = r.data.id, n = 0;
        (function revisar() {
          if (++n > 36) return;
          setTimeout(function () {
            M.sb().then(function (c) { return c.from('cob_envios').select('estado,error').eq('id', id).single(); }).then(function (q) {
              var e = q && q.data; if (!e || e.estado === 'pendiente' || e.estado === 'enviando') return revisar();
              if (e.estado === 'enviado') { if (window.mostrarPush) window.mostrarPush('Cobranza', 'Factura original enviada a ' + para + (e.error ? ' · ' + e.error : '')); }
              else alert('No se pudo mandar la factura ' + docs.join(', ') + ':\n' + (e.error || 'error desconocido'));
            }).catch(revisar);
          }, 5000);
        })();
        if (cli && cli.clave) nuevaGestion({ empresa: emp, cliente_clave: cli.clave, cliente_nombre: cli.nombre, tipo: 'Correo', documentos: docs.join(', ') }, cli.alGuardar);
      }).catch(function (e) { alert('No se pudo poner en cola: ' + ((e && e.message) || e) + (/cob_envios/.test(String(e && e.message)) ? '\nFalta crear la tabla cob_envios en Supabase.' : '')); });
    }
    /* ── Ver la factura ORIGINAL de Aspel (21-dic-2026): si ya está en cob_cfdi se abre; si no, se le pide al
          programa de la PC de Aspel (cob_envios con para='portal') y se espera a que la suba. ── */
    /* ── Ligas públicas de la factura original (22-dic-2026): el cliente abre factura.html y ve/descarga el PDF y XML de Aspel.
          Antes de mandar la liga se asegura que la factura ya esté en el portal (si no, se le pide a la PC de Aspel). ── */
    var URL_FACT = 'https://mercadotecniatecnocontrol-dotcom.github.io/portal-tecnocontrol/factura.html';
    function ligasOriginales(docs, aviso) {
      docs = (docs || []).map(lim).filter(Boolean);
      var listos = {}, pedidos = false, n = 0;
      function revisar() {
        return M.sb().then(function (c) { return c.from('cob_cfdi').select('cve_doc,uuid').eq('empresa', C.emp).in('cve_doc', docs).not('pdf_b64', 'is', null); }).then(function (r) {
          if (r.error) throw r.error;
          (r.data || []).forEach(function (x) { listos[lim(x.cve_doc)] = x.uuid || ''; });
          var faltan = docs.filter(function (d) { return !(d in listos); });
          if (!faltan.length) return true;
          if (!pedidos) {
            pedidos = true;
            return M.sb().then(function (c) { return c.from('cob_envios').insert(faltan.map(function (d) { return { empresa: C.emp, documentos: d, para: 'portal', asunto: 'Traer factura original al portal', estado: 'pendiente', creado_por: (M.usuario() || {}).correo || null }; })); }).then(function () { return false; });
          }
          return false;
        });
      }
      return new Promise(function (ok, ko) {
        (function ciclo() {
          revisar().then(function (todo) {
            if (aviso) aviso(Object.keys(listos).length, docs.length);
            if (todo) return ok(docs.map(function (d) { return { cve: d, url: URL_FACT + '?f=' + encodeURIComponent(d) + (listos[d] ? '&u=' + encodeURIComponent(listos[d]) : '') }; }));
            if (++n > 30) return ko(new Error('La PC de Aspel no contestó. Revisa que esté abierto "iniciar-envio-facturas.bat" en TECNOSERVER.'));
            setTimeout(ciclo, 4000);
          }).catch(ko);
        })();
      });
    }
    function abrirOriginal(cve, btn, modo) {
      cve = lim(cve); var txt = btn ? btn.innerHTML : '';
      function bajar(blob, nom) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.appendChild(a); a.click(); a.remove(); }
      function abrir(r) {
        if (modo === 'bajar') {
          if (r.pdf_b64) { var b = atob(r.pdf_b64), u = new Uint8Array(b.length); for (var j = 0; j < b.length; j++) u[j] = b.charCodeAt(j); bajar(new Blob([u], { type: 'application/pdf' }), cve + '.pdf'); }
          if (r.xml) bajar(new Blob([r.xml], { type: 'application/xml' }), cve + '.xml');
          return;
        }
        if (r.pdf_b64) {
          var bin = atob(r.pdf_b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
          window.open(URL.createObjectURL(new Blob([arr], { type: 'application/pdf' })), '_blank');
        } else if (r.xml) {
          var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.xml], { type: 'application/xml' })); a.download = cve + '.xml'; document.body.appendChild(a); a.click(); a.remove();
          alert('Esta factura nunca se imprimió en Aspel, así que no tiene PDF original. Se descargó su XML timbrado (el original). Si necesitas el PDF de Aspel, imprímela una vez en Aspel y vuelve a abrirla aquí.');
        }
      }
      function leer() { return M.sb().then(function (c) { return c.from('cob_cfdi').select('xml,pdf_b64,actualizado_en').eq('empresa', C.emp).eq('cve_doc', cve).maybeSingle(); }).then(function (r) { if (r.error) throw r.error; return r.data; }); }
      if (btn) { btn.disabled = true; btn.innerHTML = 'Buscando en Aspel…'; }
      var fin = function () { if (btn) { btn.disabled = false; btn.innerHTML = txt; } };
      return leer().then(function (r) {
        if (r && r.pdf_b64) { fin(); return abrir(r); }
        // No está (o está sin PDF): se le pide a la PC de Aspel que la traiga
        return M.sb().then(function (c) { return c.from('cob_envios').insert({ empresa: C.emp, documentos: cve, para: 'portal', asunto: 'Traer factura original al portal', estado: 'pendiente', creado_por: (M.usuario() || {}).correo || null }); }).then(function (q) {
          if (q.error) throw q.error;
          var n = 0;
          (function esperar() {
            setTimeout(function () {
              leer().then(function (x) {
                if (x && (x.pdf_b64 || x.xml) && (!r || x.actualizado_en !== r.actualizado_en)) { fin(); return abrir(x); }
                if (++n < 25) return esperar();
                fin(); if (r && r.xml) return abrir(r);
                alert('La PC de Aspel no contestó. Revisa que esté abierto "iniciar-envio-facturas.bat" en TECNOSERVER.');
              }).catch(function () { if (++n < 25) esperar(); else fin(); });
            }, 4000);
          })();
        });
      }).catch(function (e) { fin(); alert('No se pudo abrir la factura original: ' + ((e && e.message) || e) + (/cob_cfdi/.test(String(e && e.message)) ? '\nFalta crear la tabla cob_cfdi en Supabase.' : '')); });
    }
    function lineaTiempo(ch, f, ent, oss) {
      var pasos = PASOS.map(function (p) { var d = ch[p[0]]; return { k: p[0], t: p[1], c: p[2], d: d }; });
      pasos.splice(2, 0, { k: 'O', t: 'Orden de servicio', c: '#6D28D9', os: oss || [] });
      pasos.push({ k: 'E', t: 'Entrega', c: '#16A34A', e: ent });
      var saldo = f ? Number(pick(f, K.fSaldo) || 0) : null, dv = f ? antig(f) : null;
      pasos.push({ k: 'Z', t: 'Cobro', c: saldo > 0.5 ? (dv > 0 ? '#DC2626' : '#F59E0B') : '#16A34A', z: true });
      return '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">' + pasos.map(function (p, i) {
        var on = p.d || p.e === 'ok' || p.z || (p.os && p.os.length), txt;
        if (p.d) txt = '<b style="font-family:monospace;font-size:11.5px">' + esc(p.d.cve) + '</b><small>' + M.fecha(p.d.fecha) + (p.d.total ? ' · ' + M.money(p.d.total) : '') + (lim(p.d.status) === 'C' ? ' · <b style="color:#DC2626">CANCELADA</b>' : '') + '</small>' + (p.k === 'P' && ch.oc ? '<small style="color:#3730A3"><b>OC cliente: ' + esc(ch.oc) + '</b></small>' : '');
        else if (p.k === 'O') txt = p.os.length ? p.os.map(function (x) { return '<b>O.S. ' + esc(x.os || '') + '</b><small>' + esc(x.estacion || x.cliente || '') + ' · ' + M.fecha(x.cierre) + '</small>'; }).join('') : '<small>Sin O.S. de Operaciones ligada</small>';
        else if (p.k === 'E') txt = p.e === 'ok' ? '<b>Con evidencia</b><small>Salida o remisión firmada</small>' : p.e === 'sin' ? '<b style="color:#B45309">Sin evidencia</b><small>Pídela a Almacén</small>' : '<small>Sin pedido de Almacén</small>';
        else if (p.z) txt = saldo > 0.5 ? '<b>' + M.money(saldo) + ' pendiente</b><small>' + (dv > 0 ? dv + ' días vencida' : 'Vence ' + M.fecha(pick(f, K.fVenc))) + '</small>' : '<b>Pagada</b>';
        else txt = '<small>No está ligada en Aspel</small>';
        return '<div ' + (p.d ? 'data-xdoc="' + esc(p.d.cve) + '" data-xtip="' + p.k + '" title="Ver ' + p.t + ' (PDF)" ' : '') + 'style="border:1px solid ' + (on ? p.c : '#E2E8F0') + ';border-top:4px solid ' + (on ? p.c : '#E2E8F0') + ';border-radius:10px;padding:8px 9px;background:' + (on ? '#fff' : '#F8FAFC') + ';display:flex;flex-direction:column;gap:2px;font-size:12px;color:#0A1628;' + (p.d ? 'cursor:pointer' : '') + '">' +
          '<span style="font-size:10px;font-weight:800;letter-spacing:.04em;color:' + (on ? p.c : '#94A3B8') + ';text-transform:uppercase">' + (i + 1) + '. ' + p.t + '</span>' + txt + '</div>';
      }).join('') + '</div>';
    }

    /* ── Expediente de una factura (21-dic-2026): de dónde viene (pedido de Almacén / servicio de Operaciones),
          sus evidencias y documentos, y seleccionar cuáles mandarle al cliente. Todo es de solo lectura. ── */
    function expedienteFactura(doc, f, cli) {
      doc = String(doc || '').trim(); if (!doc) return;
      var ICK = 'M20 6L9 17l-5-5', INF = {};
      var cuerpo = '<p class="tcm-muted" style="margin:0 0 10px">Aquí ves de qué se trata la factura, de qué pedido o servicio salió y las pruebas de que se entregó. Para mandarle algo al cliente, <b>marca su casilla ☑</b> (la factura original, fotos de entrega, reporte del servicio…) y usa los botones de abajo.</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px"><button type="button" class="tcm-b pri" data-xpdf>' + svg(IC.bajar, 14) + 'Ver la factura y su historial (PDF)</button><button type="button" class="tcm-b pri" data-xver title="Abre el PDF original que imprimió Aspel (o su XML timbrado)">' + svg('M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6', 14) + 'Ver factura original (Aspel)</button><button type="button" class="tcm-b" data-xorig title="Manda el PDF y XML timbrados que guarda Aspel, desde el correo de Cobranza">' + svg('M4 4h16v16H4zM4 6l8 7 8-7', 14) + 'Mandar factura original por correo</button></div>' +
        '<label style="display:flex;align-items:center;gap:8px;border:1px solid #CBD5E1;border-radius:10px;padding:10px 12px;margin-bottom:12px;cursor:pointer;font-size:13px;color:#0A1628;background:#F8FAFC"><input type="checkbox" data-sel data-url="orig:' + esc(doc) + '" data-nom="Factura original ' + esc(doc) + '" style="width:18px;height:18px"><span><b>Factura original de Aspel</b> (PDF timbrado)<small style="display:block;color:#64748B">Márcala para mandársela al cliente junto con lo demás.</small></span></label>' +
        '<h4 style="margin:4px 0 6px">Historial de documentos</h4><div data-xcad class="tcm-muted" style="margin-bottom:12px">Armando el historial desde la cotización…</div>' +
        '<h4 style="margin:10px 0 6px">Pedido de Almacén</h4><div data-xped>' + M.skeleton(1) + '</div>' +
        '<h4 style="margin:14px 0 6px">Servicio de Operaciones</h4><div data-xos>' + M.skeleton(1) + '</div>' +
        '<h4 style="margin:14px 0 6px">Informes del servicio</h4><div data-xinf>' + M.skeleton(1) + '</div>';
      var ov = M.modal('Expediente de la factura ' + doc, cuerpo,
        '<button type="button" class="tcm-b" data-x>Cerrar</button><span data-xn class="tcm-muted" style="margin-right:auto;align-self:center">0 seleccionados</span>' +
        '<button type="button" class="tcm-b" data-xdes>' + svg(IC.bajar, 14) + 'Abrir seleccionados</button>' +
        '<button type="button" class="tcm-b" data-xwa style="border-color:#16A34A;color:#16A34A">WhatsApp con ligas</button>' +
        '<button type="button" class="tcm-b pri" data-xmail>Correo con ligas</button>', 960);
      var q = function (s) { return ov.querySelector(s); };
      if (cli && cli.clave && (!cli.tel || !cli.mail)) contactoDe(cli.clave).then(function (x) { if (!cli.tel) cli.tel = x.tel; if (!cli.mail) cli.mail = x.mail; });
      function item(nombre, url, extra) {
        if (!url) return '';
        var img = /^data:image\//.test(url) || /\.(jpe?g|png|gif|webp)(\?|$)/i.test(url);
        return '<label style="display:inline-flex;flex-direction:column;gap:4px;width:110px;font-size:11px;color:#334155;cursor:pointer;vertical-align:top;margin:0 8px 8px 0">' +
          '<span style="position:relative;display:block;width:110px;height:82px;border:1px solid #E2E8F0;border-radius:8px;overflow:hidden;background:#F8FAFC">' +
          (img ? '<img src="' + esc(url) + '" style="width:100%;height:100%;object-fit:cover">' : '<span style="display:grid;place-items:center;height:100%;color:#1D2E73;font-weight:700">Documento</span>') +
          '<input type="checkbox" data-sel data-url="' + esc(url) + '" data-nom="' + esc(nombre) + '" style="position:absolute;top:6px;left:6px;width:18px;height:18px"></span>' +
          '<a href="' + esc(url) + '" target="_blank" style="color:#1D2E73;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="Abrir ' + esc(nombre) + '">' + esc(nombre) + '</a>' + (extra ? '<small style="color:#94A3B8">' + esc(extra) + '</small>' : '') + '</label>';
      }
      function contar() { var n = ov.querySelectorAll('[data-sel]:checked').length; q('[data-xn]').textContent = n + ' seleccionado' + (n === 1 ? '' : 's'); }
      ov.addEventListener('change', function (e) { if (e.target && e.target.hasAttribute('data-sel')) contar(); });
      q('[data-xver]').onclick = function () { abrirOriginal(doc, this); };
      q('[data-xorig]').onclick = function () { enviarOriginal([doc], cli && cli.mail, cli); };
      q('[data-xpdf]').onclick = function () { if (window.tcVerDocAspel) window.tcVerDocAspel(doc, 'F'); else alert('No cargó el visor de Aspel. Recarga con Cmd+Shift+R.'); };
      // 1) Cadena de Aspel: pedido → remisión → factura
      var cadena = Promise.all([cadenasLote([doc]), surtidos(), cierres()]).then(function (r) {
        var ch = CAD[doc] || {}, l = PASOS.filter(function (p) { return ch[p[0]]; }).map(function (p) { return { tip: p[0], cve: ch[p[0]].cve }; });
        q('[data-xcad]').innerHTML = lineaTiempo(ch, f, entregaDe(pedidoDe(r[1], ch)), osDe(r[2], ch, doc)) + (ch.P || ch.R || ch.C ? '' : '<p style="margin:6px 0 0;color:#B45309;font-size:12px">Esta factura se capturó en Aspel sin ligarla a su pedido o remisión. Para que el historial salga completo, en Aspel se debe facturar desde la remisión o el pedido.</p>');
        ov.querySelectorAll('[data-xdoc]').forEach(function (b) { b.onclick = function () { var d = b.getAttribute('data-xdoc'), t = b.getAttribute('data-xtip'); if (d === doc && (!t || t === 'F')) abrirOriginal(d); else if (window.tcVerDocAspel) window.tcVerDocAspel(d, t); }; });
        return l;
      });
      cadena.then(function (l) {
        var NOM = { C: 'Cotización', P: 'Pedido', R: 'Remisión', F: 'Factura', D: 'Devolución' };
        var ped = l.filter(function (x) { return x.tip === 'P'; }).map(function (x) { return x.cve; }), rem = l.filter(function (x) { return x.tip === 'R'; }).map(function (x) { return x.cve; });
        // 2) Pedido de Almacén del portal (mismo folio de pedido de Aspel o misma remisión)
        var pAlm = surtidos().then(function (lista) {
          var m = (lista || []).filter(function (p) { return ped.indexOf(String(p.folio || '').trim()) >= 0 || (p.remisionAspelFolio && rem.indexOf(String(p.remisionAspelFolio).trim()) >= 0); });
          var box = q('[data-xped]'); if (!box) return;
          if (!m.length) { box.innerHTML = '<p class="tcm-muted" style="margin:0">No hay pedido de Almacén ligado a esta factura.</p>'; return; }
          box.innerHTML = m.map(function (p) { return '<div data-pid="' + esc(p.id) + '" style="border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;margin-bottom:8px"><b>Pedido ' + esc(p.folio || p.id) + '</b> · ' + esc(p.estado || '') + (p.remisionAspelFolio ? ' · Remisión ' + esc(p.remisionAspelFolio) : '') + (p.tienePdfOriginal ? ' <button type="button" class="tcm-b" style="margin-left:8px" data-ppdf="' + esc(p.id) + '">Ver PDF del pedido</button>' : '') + '<div data-pev style="margin-top:8px">' + M.skeleton(1) + '</div></div>'; }).join('');
          box.querySelectorAll('[data-ppdf]').forEach(function (b) { b.onclick = function () { if (window.__cbVerPdfPedido) window.__cbVerPdfPedido(b.getAttribute('data-ppdf')); }; });
          m.forEach(function (p) {
            Promise.all([window.tcSbListarEvidencias ? window.tcSbListarEvidencias(p.id).catch(function () { return []; }) : [], window.tcSbListarDocumentos ? window.tcSbListarDocumentos(p.id).catch(function () { return []; }) : []]).then(function (r) {
              var ev = r[0] || [], dc = r[1] || [], el = box.querySelector('[data-pid="' + p.id + '"] [data-pev]'); if (!el) return;
              var h = ev.map(function (e) { return item(e.nombre || (e.categoria === 'remision' ? 'Remisión firmada' : 'Evidencia de entrega'), e.imagen || e.url, M.fecha(e.subidoEn)); }).join('') +
                dc.map(function (d) { return item(d.nombre || 'Documento', d.archivo || d.url, M.fecha(d.subidoEn || d.fecha)); }).join('');
              el.innerHTML = h || '<p class="tcm-muted" style="margin:0">Este pedido no tiene evidencias ni documentos subidos.</p>';
            });
          });
        });
        // 3) Servicio de Operaciones cuyo pedido/remisión/factura coincide
        var desde = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
        var pOps = cierres().then(function (lista) {
          var m = (lista || []).filter(function (x) { return (x.remisiones || []).some(function (r) { return String(r.factura || '').indexOf(doc) >= 0 || rem.indexOf(String(r.folio || '').trim()) >= 0; }) || (x.pedidos || []).some(function (p) { return ped.indexOf(String(p.folio || '').trim()) >= 0; }); });
          var box = q('[data-xos]'); if (!box) return;
          if (!m.length) { box.innerHTML = '<p class="tcm-muted" style="margin:0">No hay servicio de Operaciones ligado a esta factura.</p>'; return; }
          box.innerHTML = m.map(function (x) { return '<div data-oid="' + esc(x.id) + '" style="border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;margin-bottom:8px"><b>O.S. ' + esc(x.os || '') + '</b> · ' + esc(x.servicio || '') + ' · ' + esc(x.estacion || x.cliente || '') + (x.tecnico ? ' · Técnico: ' + esc(x.tecnico) : '') + '<small style="display:block;color:#64748B">Cerrado el ' + M.fecha(x.cierre) + (x.queSeFue ? ' · ' + esc(x.queSeFue) : '') + '</small>' +
            '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="tcm-b" data-opdf="' + esc(x.id) + '">PDF del servicio</button>' + (x.ligaCliente ? '<label class="tcm-b" style="cursor:pointer"><input type="checkbox" data-sel data-url="' + esc(x.ligaCliente) + '" data-nom="Reporte del servicio O.S. ' + esc(x.os || '') + '" style="margin-right:6px">Mandar reporte del servicio (liga)</label>' : '') + '</div><div data-oev style="margin-top:8px">' + M.skeleton(1) + '</div></div>'; }).join('');
          box.querySelectorAll('[data-opdf]').forEach(function (b) { b.onclick = function () { window.opsCbPdf(b.getAttribute('data-opdf')).catch(function (e) { alert('No se pudo armar el PDF: ' + (e.message || e)); }); }; });
          m.forEach(function (x) {
            (typeof window.opsCbEvidencias === 'function' ? window.opsCbEvidencias(x.id) : Promise.resolve({})).then(function (ev) {
              var el = box.querySelector('[data-oid="' + x.id + '"] [data-oev]'); if (!el) return;
              ev = ev || {};
              var h = (ev.ordenes || []).map(function (e) { return item('Orden de servicio', e.url); }).join('') + (ev.fotos || []).map(function (e, i) { return item('Foto ' + (i + 1), e.url); }).join('') + (ev.otras || []).map(function (e) { return item(e.nombre || 'Archivo', e.url); }).join('');
              el.innerHTML = h || '<p class="tcm-muted" style="margin:0">Sin evidencias del servicio.</p>';
            }).catch(function () { var el = box.querySelector('[data-oid="' + x.id + '"] [data-oev]'); if (el) el.innerHTML = '<p class="tcm-muted" style="margin:0">No se pudieron leer las evidencias.</p>'; });
          });
        }).catch(function () { var b = q('[data-xos]'); if (b) b.innerHTML = '<p class="tcm-muted" style="margin:0">No se pudieron leer los servicios de Operaciones.</p>'; });
        // 4) Informes técnicos (hermeticidad, integridad, calibraciones…) de la remisión o la factura
        var pInf = (window.opsInformes ? window.opsInformes.de([doc].concat(rem)) : Promise.resolve([])).then(function (l) {
          var box = q('[data-xinf]'); if (!box) return;
          l = l || []; l.forEach(function (x) { INF[x.id] = x; });
          if (!l.length) { box.innerHTML = '<p class="tcm-muted" style="margin:0">Esta factura no lleva informe técnico.</p>'; return; }
          box.innerHTML = l.map(function (x) {
            var listo = x.estatus === 'entregado' && x.archivo && x.archivo.path;
            return '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid ' + (listo ? '#BBF7D0' : '#FDE68A') + ';background:' + (listo ? '#F0FDF4' : '#FFFBEB') + ';border-radius:10px;padding:10px 12px;margin-bottom:8px">' +
              (listo ? '<input type="checkbox" data-sel data-url="inf:' + esc(x.id) + '" data-nom="' + esc('Informe: ' + (x.tipo_informe || x.servicio)) + '" style="width:18px;height:18px">' : '') +
              '<div style="flex:1;min-width:200px"><b>' + esc(x.tipo_informe || x.servicio) + '</b><small style="display:block;color:#64748B">' + esc(x.documento) + (x.os ? ' · O.S. ' + esc(x.os) : '') + (listo ? ' · subido ' + M.fecha(x.subido_en) : '') + '</small></div>' +
              (listo ? '<button type="button" class="tcm-b" data-infver="' + esc(x.id) + '">Ver informe</button>' : '<span style="color:#B45309;font-weight:700;font-size:12px">Falta el informe: Operaciones todavía no lo sube</span>') + '</div>';
          }).join('');
          box.querySelectorAll('[data-infver]').forEach(function (b) { b.onclick = function () { window.opsInformes.abrirArchivo(INF[b.getAttribute('data-infver')]); }; });
        }).catch(function () { var b = q('[data-xinf]'); if (b) b.innerHTML = '<p class="tcm-muted" style="margin:0">No se pudieron leer los informes.</p>'; });
        return Promise.all([pAlm, pOps, pInf]);
      });
      // Envío: las ligas públicas viajan en el mensaje; los archivos guardados dentro del portal (fotos internas) se abren para descargarlos y adjuntarlos a mano.
      function seleccion() { return Array.prototype.map.call(ov.querySelectorAll('[data-sel]:checked'), function (c) { return { url: c.getAttribute('data-url'), nom: c.getAttribute('data-nom') }; }); }
      function mensaje(sel) {
        var lig = sel.filter(function (s) { return /^https?:/.test(s.url); }); var orig = sel.some(function (s) { return /^orig:/.test(s.url); });
        return 'Buen día' + (cli && cli.nombre ? ', ' + cli.nombre : '') + '. Le compartimos los documentos de la factura ' + doc + (f ? ' por ' + M.money(pick(f, K.fSaldo)) : '') + ':\n' + lig.map(function (s) { return '• ' + s.nom + ': ' + s.url; }).join('\n') + '\nQuedamos atentos. Gracias.';
      }
      q('[data-xdes]').onclick = function () { var s = seleccion(); if (!s.length) { alert('Marca primero los documentos.'); return; } s.forEach(function (x) { if (/^orig:/.test(x.url)) return abrirOriginal(doc); if (/^inf:/.test(x.url)) return window.opsInformes && window.opsInformes.abrirArchivo(INF[x.url.slice(4)]); if (/^data:/.test(x.url) && window.__cbAbrirArchivo) window.__cbAbrirArchivo(x.url); else window.open(x.url, '_blank'); }); };
      function enviar(medio) {
        var s = seleccion(); if (!s.length) { alert('Marca primero los documentos que le quieres mandar.'); return; }
        var internos = s.filter(function (x) { return !/^https?:/.test(x.url) && !/^(orig|inf):/.test(x.url); }).length;
        if (internos) alert(internos + ' de los documentos marcados están guardados dentro del portal y no tienen liga pública: usa "Abrir seleccionados", descárgalos y adjúntalos a mano.');
        if (!s.some(function (x) { return /^(orig|inf):/.test(x.url); })) return enviarYa(medio, s, null);
        // La factura original (factura.html) y los informes (liga firmada de 30 días) se convierten en liga antes de mandar
        var ven = medio === 'wa' ? window.open('', '_blank') : null;
        if (ven) ven.document.write('<p style="font-family:sans-serif;padding:20px">Preparando los documentos…</p>');
        Promise.all(s.map(function (x) {
          if (/^orig:/.test(x.url)) return ligasOriginales([doc]).then(function (l) { return { url: l[0].url, nom: 'Factura original ' + doc + ' (PDF y XML)' }; });
          if (/^inf:/.test(x.url)) {
            var a = (INF[x.url.slice(4)] || {}).archivo || {};
            return M.sb().then(function (c) { return c.storage.from(a.bucket || 'finanzas-docs').createSignedUrl(a.path, 30 * 24 * 3600); }).then(function (r) { if (r.error) throw r.error; return { url: r.data.signedUrl, nom: x.nom + ' (PDF)' }; });
          }
          return Promise.resolve(x);
        })).then(function (l) { enviarYa(medio, l, ven); }).catch(function (e) { if (ven) ven.close(); alert((e && e.message) || e); });
      }
      function enviarYa(medio, s, ven) {
        var t = mensaje(s);
        if (medio === 'wa') { var tel = String((cli && cli.tel) || prompt('Teléfono (WhatsApp) del cliente:', '') || '').replace(/\D/g, ''); if (!tel) { if (ven) ven.close(); return; } if (cli && cli.clave && !cli.tel) { cli.tel = tel; guardarContacto(cli.clave, cli.nombre, tel, cli.mail).catch(function () {}); } if (tel.length === 10) tel = '52' + tel; var u = 'https://wa.me/' + tel + '?text=' + encodeURIComponent(t); if (ven) ven.location.href = u; else window.open(u, '_blank'); }
        else { var m = String((cli && cli.mail) || prompt('Correo del cliente:', '') || '').trim(); if (!/@/.test(m)) { if (ven) ven.close(); return; } if (cli && cli.clave && !cli.mail) { cli.mail = m; guardarContacto(cli.clave, cli.nombre, cli.tel, m).catch(function () {}); } window.location.href = 'mailto:' + m + '?subject=' + encodeURIComponent('Documentos de la factura ' + doc) + '&body=' + encodeURIComponent(t); }
        if (cli && cli.clave) nuevaGestion({ empresa: EMP_ASPEL[C.emp], cliente_clave: cli.clave, cliente_nombre: cli.nombre, tipo: medio === 'wa' ? 'WhatsApp' : 'Correo', documentos: doc }, cli.alGuardar);
      }
      q('[data-xwa]').onclick = function () { enviar('wa'); };
      q('[data-xmail]').onclick = function () { enviar('mail'); };
    }

    function fichaCliente(o) {
      var clave = String(o.clave || '').trim(), emp = EMP_ASPEL[C.emp];
      var fs = (C.facts || []).filter(function (f) { return String(pick(f, K.clave) || '').trim() === clave && Number(pick(f, K.fSaldo) || 0) > 0.5; })
        .sort(function (a, b) { return (antig(b) || -999) - (antig(a) || -999); });
      var nombre = o.nombre || (fs[0] && pick(fs[0], K.nombre)) || clave;
      var vend = (fs[0] && pick(fs[0], KC.vend)) || '';
      var saldo = fs.reduce(function (t, f) { return t + Number(pick(f, K.fSaldo) || 0); }, 0) || Number(o.saldo || 0);
      var venc = fs.filter(function (f) { return (antig(f) || 0) > 0; }).reduce(function (t, f) { return t + Number(pick(f, K.fSaldo) || 0); }, 0);
      var mas90 = fs.filter(function (f) { return (antig(f) || 0) > 90; }).reduce(function (t, f) { return t + Number(pick(f, K.fSaldo) || 0); }, 0);
      var IWA = 'M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3zM9 9.5c.3 2 2.5 4.2 4.5 4.5l1-1 2 1-.5 1.5c-3.5 0-7-3.5-7-7L10.5 8l1 2z', IMAIL = 'M4 4h16v16H4zM4 6l8 7 8-7', ITEL = 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z';
      var cuerpo = '<div class="tcm-kpis"><div class="tcm-kpi"><small>Debe en total</small><b>' + M.money(saldo) + '</b><span>' + fs.length + ' facturas con saldo</span></div>' +
        '<div class="tcm-kpi"><small>Vencido</small><b style="color:#DC2626">' + M.money(venc) + '</b><span>' + (saldo ? Math.round(venc / saldo * 100) : 0) + '% de lo que debe</span></div>' +
        '<div class="tcm-kpi"><small>Más de 90 días</small><b style="color:#7F1D1D">' + M.money(mas90) + '</b><span>Revisar si se puede cobrar</span></div></div>' +
        // Contacto: se jala de Aspel (aspel_clientes) y se puede corregir aquí mismo antes de enviar
        '<div style="background:#F1F5FB;border-radius:10px;padding:12px 14px;margin-bottom:10px"><b style="display:block;margin-bottom:8px;color:#0A1628">Contactar al cliente</b>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">' +
            '<label class="tcm-lb" style="flex:1;min-width:160px;margin:0">Teléfono / WhatsApp<input class="tcm-in" id="fc-tel" placeholder="10 dígitos"></label>' +
            '<label class="tcm-lb" style="flex:2;min-width:220px;margin:0">Correo<input class="tcm-in" id="fc-mail" placeholder="correo@cliente.com"></label>' +
            '<button type="button" class="tcm-b" data-env="llamada">' + svg(ITEL, 14) + 'Llamar</button>' +
            '<button type="button" class="tcm-b" data-env="whatsapp" style="border-color:#16A34A;color:#16A34A">' + svg(IWA, 14) + 'WhatsApp</button>' +
            '<button type="button" class="tcm-b" data-env="correo">' + svg(IMAIL, 14) + 'Correo</button></div>' +
          '<small class="tcm-muted" data-fcsrc style="display:block;margin-top:6px">Buscando el contacto en Aspel…</small></div>' +
        '<p class="tcm-muted" style="margin:0 0 10px">Clave Aspel <b>' + esc(clave) + '</b> · ' + esc(emp) + (vend ? ' · Vendedor: <b>' + (/^\d+$/.test(String(vend)) ? 'núm. ' : '') + esc(vend) + '</b>' : '') + '</p>' +
        '<div data-cal></div>' +
        '<h4 style="margin:12px 0 2px">Facturas pendientes</h4><p class="tcm-muted" style="margin:0 0 6px">Anota lo que te dijo el cliente <b>en cada factura</b>, o <b>marca la casilla ☑</b> de las facturas que le quieras mandar (o la de arriba para todas) y toca <b>Revisar y mandar</b>.</p>' +
        (fs.length ? '<div class="tcm-tw" style="max-height:340px;overflow:auto"><table class="tcm-tb"><thead><tr><th style="width:28px"><input type="checkbox" data-fall title="Marcar todas" style="width:17px;height:17px"></th><th>Factura</th><th>Vence</th><th class="r">Saldo</th><th>Antigüedad</th><th>Última nota</th><th></th></tr></thead><tbody>' + fs.map(function (f) {
          var d = antig(f), doc = pick(f, K.doc) || '';
          return '<tr><td><input type="checkbox" data-fsel value="' + esc(doc) + '" title="Marcar para mandar" style="width:17px;height:17px"></td><td><a href="javascript:void 0" data-fexp="' + esc(doc) + '" title="Ver de qué se trata la factura, su pedido o servicio y las evidencias" style="color:#1D2E73"><b style="font-family:monospace">' + esc(doc || '—') + '</b></a><small>' + M.fecha(pick(f, K.fDoc)) + ' · ' + M.money(pick(f, K.fImporte)) + '</small><div data-hcad="' + esc(doc) + '" style="margin-top:3px"></div></td><td>' + M.fecha(pick(f, K.fVenc)) + '</td><td class="r"><b>' + M.money(pick(f, K.fSaldo)) + '</b></td><td>' +
            (d == null ? '—' : d > 0 ? M.badge(d + ' días vencida', d > 60 ? 'bad' : 'warn') : M.badge('Vence en ' + (-d) + ' días', 'info')) + '</td>' +
            '<td data-nota="' + esc(doc) + '" style="max-width:220px;font-size:12px;color:#475569">—</td>' +
            '<td class="tcm-ac" style="white-space:nowrap"><button type="button" class="tcm-b pri" data-fan="' + esc(doc) + '" title="Anotar llamada o promesa de esta factura">' + svg(IC.mas, 13) + 'Anotar</button> <button type="button" class="tcm-b" data-fexp="' + esc(doc) + '" title="Ver de qué se trata, su pedido o servicio, evidencias y documentos para mandar">' + svg('M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', 13) + 'Expediente</button> ' +
              '<button type="button" class="tcm-ib" data-fenv="whatsapp" data-doc="' + esc(doc) + '" title="Mandar recordatorio de esta factura por WhatsApp" style="color:#16A34A">' + svg(IWA, 15) + '</button>' +
              '<button type="button" class="tcm-ib" data-fenv="correo" data-doc="' + esc(doc) + '" title="Mandar la factura original de Aspel (PDF y XML) por correo">' + svg(IMAIL, 15) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' +
          '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px;padding:10px 12px;border:1px solid #CBD5E1;border-radius:10px;background:#F8FAFC"><span data-fbar style="margin-right:auto;font-size:13px;color:#334155">Ninguna factura marcada</span><button type="button" class="tcm-b pri" data-fprev>Revisar y mandar las marcadas</button></div>' : M.vacio('Sin facturas en el detalle', 'El saldo viene del estado de cuenta de Aspel (saldos antiguos o notas de cargo).')) +
        '<h4 style="margin:14px 0 6px">Todo lo que se ha hablado con el cliente</h4><div data-hist>' + M.skeleton(2) + '</div>';
      var ov = M.modal('Ficha del cliente · ' + nombre, cuerpo,
        '<button type="button" class="tcm-b" data-x>Cerrar</button><button type="button" class="tcm-b" data-fcsv title="Descarga sus facturas en Excel">' + svg(IC.bajar) + 'Descargar lista</button><button type="button" class="tcm-b" data-fimp title="Abre el estado de cuenta listo para imprimir o guardar en PDF y mandárselo al cliente">' + svg(IC.bajar) + 'Estado de cuenta (PDF)</button><button type="button" class="tcm-b pri" data-fges>' + svg(IC.mas) + 'Anotar algo general</button>', 1000);
      var q = function (s) { return ov.querySelector(s); };
      function recargar() { ov.remove(); fichaCliente(o); }
      llenarCadenas(ov);
      // Contacto de Aspel. El campo "correo" del sincronizador a veces trae solo "S"; solo se usa si parece correo.
      contactoDe(clave).then(function (x) {
        if (x.tel) q('#fc-tel').value = x.tel; if (x.mail) q('#fc-mail').value = x.mail;
        var de = function (v) { return v === 'portal' ? 'guardado en el portal' : v === 'aspel' ? 'de Aspel' : '<b style="color:#DC2626">falta</b>'; };
        q('[data-fcsrc]').innerHTML = 'Teléfono: ' + de(x.telDe) + ' · Correo: ' + de(x.mailDe) + '. Si lo escribes o lo corriges aquí, <b>se guarda solo</b> para la próxima vez.';
      });
      // Se guarda solo al terminar de escribir (al salir del campo)
      var guardando = null;
      function guardarAhora() {
        var t = q('#fc-tel').value, m = q('#fc-mail').value, src = q('[data-fcsrc]');
        if (m && !/@/.test(m)) { src.innerHTML = '<b style="color:#DC2626">El correo no es válido</b> (le falta la @).'; return; }
        clearTimeout(guardando); guardando = setTimeout(function () {
          guardarContacto(clave, nombre, t, m).then(function () { src.innerHTML = '<b style="color:#15803D">Guardado ✓</b> — ya no hay que volver a capturarlo para este cliente.'; })
            .catch(function (e) { src.innerHTML = '<b style="color:#DC2626">No se guardó:</b> ' + esc((e && e.message) || e) + (/cob_contactos/.test(String(e && e.message)) ? ' — falta correr cob_contactos.sql en Supabase.' : ''); });
        }, 300);
      }
      q('#fc-tel').addEventListener('change', guardarAhora); q('#fc-mail').addEventListener('change', guardarAhora);
      function telWa() { var t = String(q('#fc-tel').value || '').replace(/\D/g, ''); if (t.length === 10) t = '52' + t; return t; }
      function texto(docs) {
        var l = docs ? fs.filter(function (f) { return docs.indexOf(pick(f, K.doc)) >= 0; }) : fs;
        var tot = l.reduce(function (t, f) { return t + Number(pick(f, K.fSaldo) || 0); }, 0);
        return 'Buen día, ' + nombre + '. Le escribimos de ' + emp + ' para recordarle ' + (l.length === 1 ? 'la factura pendiente' : 'sus facturas pendientes') + ':\n' +
          l.map(function (f) { var d = antig(f); return '• ' + pick(f, K.doc) + ' por ' + M.money(pick(f, K.fSaldo)) + (d > 0 ? ' (vencida hace ' + d + ' días)' : ' (vence el ' + M.fecha(pick(f, K.fVenc)) + ')'); }).join('\n') +
          '\nTotal: ' + M.money(tot) + '.\nSi ya realizó el pago, ¿nos puede compartir el comprobante para aplicarlo? Gracias.';
      }
      // Envía/llama y abre "Anotar" ya lleno, para que quede constancia
      function contactar(medio, docs) {
        guardarAhora();
        if (medio === 'llamada') { var t = String(q('#fc-tel').value || '').replace(/\D/g, ''); if (!t) { alert('Escribe el teléfono del cliente.'); q('#fc-tel').focus(); return; } window.open('tel:' + t); }
        else if (medio === 'whatsapp') { var w = telWa(); if (!w) { alert('Escribe el teléfono (WhatsApp) del cliente.'); q('#fc-tel').focus(); return; } window.open('https://wa.me/' + w + '?text=' + encodeURIComponent(texto(docs)), '_blank'); }
        else { var m = String(q('#fc-mail').value || '').trim(); if (!/@/.test(m)) { alert('Escribe el correo del cliente.'); q('#fc-mail').focus(); return; } enviarOriginal(docs || fs.map(function (f) { return pick(f, K.doc); }), m, { clave: clave, nombre: nombre, tel: q('#fc-tel').value, alGuardar: recargar }, texto(docs)); return; }
        nuevaGestion({ empresa: emp, cliente_clave: clave, cliente_nombre: nombre, tipo: medio === 'llamada' ? 'Llamada' : medio === 'whatsapp' ? 'WhatsApp' : 'Correo', documentos: docs ? docs.join(', ') : '' }, recargar);
      }
      // Varias facturas: se marcan, se revisan (se puede abrir cada original) y se mandan juntas
      function selDocs() { return Array.prototype.map.call(ov.querySelectorAll('[data-fsel]:checked'), function (c) { return c.value; }); }
      function pintarBar() {
        var d = selDocs(), el = q('[data-fbar]'); if (!el) return;
        var tot = fs.filter(function (f) { return d.indexOf(pick(f, K.doc)) >= 0; }).reduce(function (t, f) { return t + Number(pick(f, K.fSaldo) || 0); }, 0);
        el.innerHTML = d.length ? '<b>' + d.length + (d.length === 1 ? ' factura marcada' : ' facturas marcadas') + '</b> · ' + M.money(tot) : 'Ninguna factura marcada';
        var all = q('[data-fall]'); if (all) all.checked = d.length && d.length === ov.querySelectorAll('[data-fsel]').length;
      }
      ov.querySelectorAll('[data-fsel]').forEach(function (c) { c.onchange = pintarBar; });
      if (q('[data-fall]')) q('[data-fall]').onchange = function () { var v = this.checked; ov.querySelectorAll('[data-fsel]').forEach(function (c) { c.checked = v; }); pintarBar(); };
      function revisar(docs) {
        guardarAhora();
        var l = fs.filter(function (f) { return docs.indexOf(pick(f, K.doc)) >= 0; });
        var tot = l.reduce(function (t, f) { return t + Number(pick(f, K.fSaldo) || 0); }, 0);
        var tel = q('#fc-tel').value, mail = q('#fc-mail').value;
        var b = '<p class="tcm-muted" style="margin:0 0 10px">Estas son las <b>' + l.length + '</b> facturas que le vas a mandar a <b>' + esc(nombre) + '</b>. Toca <b>Ver original</b> para abrir la factura de Aspel y confirmar que es la correcta.</p>' +
          '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Factura</th><th>Fecha</th><th>Vence</th><th class="r">Saldo</th><th></th></tr></thead><tbody>' + l.map(function (f) {
            var d = pick(f, K.doc); return '<tr><td><b style="font-family:monospace">' + esc(d) + '</b></td><td>' + M.fecha(pick(f, K.fDoc)) + '</td><td>' + M.fecha(pick(f, K.fVenc)) + '</td><td class="r">' + M.money(pick(f, K.fSaldo)) + '</td><td class="tcm-ac"><button type="button" class="tcm-b" data-pv="' + esc(d) + '">Ver original</button></td></tr>';
          }).join('') + '<tr><td colspan="3"><b>Total</b></td><td class="r"><b>' + M.money(tot) + '</b></td><td></td></tr></tbody></table></div>' +
          '<label class="tcm-lb" style="margin-top:12px">Mensaje que le va a llegar (lo puedes cambiar)<textarea class="tcm-in" data-ptxt rows="7" style="font-family:inherit"></textarea></label>' +
          '<p class="tcm-muted" style="margin:8px 0 0;font-size:12px">WhatsApp: <b>' + esc(tel || 'falta') + '</b> · Correo: <b>' + esc(/@/.test(mail) ? mail : 'falta') + '</b>. Por <b>correo</b> se mandan solas las facturas originales (PDF y XML) desde el correo de Cobranza. Por <b>WhatsApp</b> se manda el mensaje con una <b>liga de cada factura</b> para que el cliente vea y descargue su PDF y XML.</p>';
        var m2 = M.modal('Revisar antes de mandar · ' + nombre, b,
          '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b" data-pbaj style="margin-right:auto">' + svg(IC.bajar, 14) + 'Descargar las facturas</button>' +
          '<button type="button" class="tcm-b" data-pwa style="border-color:#16A34A;color:#16A34A">' + svg(IWA, 14) + 'Mandar por WhatsApp</button><button type="button" class="tcm-b pri" data-pmail>' + svg(IMAIL, 14) + 'Mandar por correo</button>', 820);
        var p = function (s) { return m2.querySelector(s); };
        p('[data-ptxt]').value = texto(docs);
        m2.querySelectorAll('[data-pv]').forEach(function (x) { x.onclick = function () { abrirOriginal(x.getAttribute('data-pv'), x); }; });
        p('[data-pbaj]').onclick = function () { var bt = this; bt.disabled = true; bt.textContent = 'Descargando…'; Promise.all(docs.map(function (d) { return abrirOriginal(d, null, 'bajar'); })).then(function () { setTimeout(function () { bt.disabled = false; bt.innerHTML = svg(IC.bajar, 14) + 'Descargar las facturas'; }, 3000); }); };
        p('[data-pwa]').onclick = function () {
          var w = telWa(); if (!w) { alert('Escribe el teléfono (WhatsApp) del cliente en la ficha.'); return; }
          var bt = this, txt0 = bt.innerHTML, ven = window.open('', '_blank'); // se abre ya para que el navegador no la bloquee
          if (ven) ven.document.write('<p style="font-family:sans-serif;padding:20px">Preparando las facturas para WhatsApp…</p>');
          bt.disabled = true; bt.textContent = 'Preparando facturas…';
          ligasOriginales(docs, function (a, b) { bt.textContent = 'Preparando facturas ' + a + ' de ' + b + '…'; }).then(function (l) {
            var t = p('[data-ptxt]').value + '\n\n' + (l.length === 1 ? 'Su factura (PDF y XML):' : 'Sus facturas (PDF y XML):') + '\n' + l.map(function (x) { return '• ' + x.cve + ': ' + x.url; }).join('\n');
            var u = 'https://wa.me/' + w + '?text=' + encodeURIComponent(t);
            if (ven) ven.location.href = u; else window.open(u, '_blank');
            m2.remove();
            nuevaGestion({ empresa: emp, cliente_clave: clave, cliente_nombre: nombre, tipo: 'WhatsApp', documentos: docs.join(', ') }, recargar);
          }).catch(function (e) { if (ven) ven.close(); bt.disabled = false; bt.innerHTML = txt0; alert((e && e.message) || e); });
        };
        p('[data-pmail]').onclick = function () {
          var m = String(q('#fc-mail').value || '').trim(); if (!/@/.test(m)) { m = lim(prompt('Correo del cliente:', '') || ''); if (!/@/.test(m)) return; q('#fc-mail').value = m; guardarAhora(); }
          m2.remove(); enviarOriginal(docs, m, { clave: clave, nombre: nombre, tel: q('#fc-tel').value, alGuardar: recargar }, p('[data-ptxt]').value);
        };
      }
      if (q('[data-fprev]')) q('[data-fprev]').onclick = function () { var d = selDocs(); if (!d.length) { alert('Marca la casilla ☑ de las facturas que le quieres mandar (o la de arriba para todas).'); return; } revisar(d); };
      // Botones de arriba: llamar directo; WhatsApp/Correo pasan por la revisión (las marcadas, o todas si no hay ninguna marcada)
      ov.querySelectorAll('[data-env]').forEach(function (b) { b.onclick = function () { var m = b.getAttribute('data-env'); if (m === 'llamada' || !fs.length) return contactar(m, null); var d = selDocs(); revisar(d.length ? d : fs.map(function (f) { return pick(f, K.doc); })); }; });
      ov.querySelectorAll('[data-fenv]').forEach(function (b) { b.onclick = function () { contactar(b.getAttribute('data-fenv'), [b.getAttribute('data-doc')]); }; });
      ov.querySelectorAll('[data-fexp]').forEach(function (b) { b.onclick = function () { var d = b.getAttribute('data-fexp'); expedienteFactura(d, fs.filter(function (f) { return pick(f, K.doc) === d; })[0], { clave: clave, nombre: nombre, tel: q('#fc-tel').value, mail: /@/.test(q('#fc-mail').value) ? q('#fc-mail').value : '', alGuardar: recargar }); }; });
      ov.querySelectorAll('[data-fan]').forEach(function (b) { b.onclick = function () { nuevaGestion({ empresa: emp, cliente_clave: clave, cliente_nombre: nombre, documentos: b.getAttribute('data-fan') }, recargar); }; });
      // Historial: notas por factura (columna "Última nota") y lista completa abajo
      (G.lista ? Promise.resolve() : cargarGest()).then(function () {
        var n = M.norm(nombre), h = (G.lista || []).filter(function (x) { return (x.cliente_clave && String(x.cliente_clave).trim() === clave) || (!x.cliente_clave && M.norm(x.cliente_nombre) === n); });
        ov.querySelectorAll('[data-nota]').forEach(function (td) {
          var doc = td.getAttribute('data-nota'), x = doc && h.filter(function (g) { return (g.documentos || '').indexOf(doc) >= 0; })[0];
          if (x) td.innerHTML = '<b style="color:#0A1628">' + esc(x.resultado || x.tipo || '') + '</b> · ' + M.fecha(x.creado_en) + (x.monto_prometido ? '<br>Prometió ' + M.money(x.monto_prometido) + ' para ' + M.fecha(x.fecha_promesa) : '') + (x.nota ? '<br>' + esc(String(x.nota).slice(0, 90)) : '');
        });
        var box = q('[data-hist]'); if (!box) return;
        box.innerHTML = h.length ? '<div class="tcm-tw" style="max-height:220px;overflow:auto"><table class="tcm-tb"><thead><tr><th>Fecha</th><th>Factura</th><th>Qué se hizo</th><th>Resultado</th><th>Promesa</th><th>Notas</th><th>Quién</th></tr></thead><tbody>' + h.map(function (x) {
          return '<tr><td>' + M.fecha(x.creado_en) + '</td><td style="font-family:monospace;font-size:11.5px">' + esc(x.documentos || 'General') + '</td><td>' + esc(x.tipo || '') + '</td><td>' + esc(x.resultado || '') + '</td><td>' + (x.monto_prometido ? M.money(x.monto_prometido) + '<small>' + M.fecha(x.fecha_promesa) + ' · ' + esc(x.estado_promesa || '') + '</small>' : '—') + '</td><td>' + esc(x.nota || '') + '</td><td>' + esc(x.usuario_nombre || x.usuario_email || '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : M.vacio('Todavía no hay nada anotado', 'Usa "Anotar" en la factura de la que hablaste con el cliente.');
      });
      // Problemas de captura del cliente en Aspel (forma de pago, RFC, etc.)
      if (window.tcAspel && window.tcAspel.calidadClientes) window.tcAspel.calidadClientes(C.emp).then(function (l) {
        var x = (l || []).filter(function (c) { return String(pick(c, K.clave) || '').trim() === clave; })[0], box = q('[data-cal]');
        if (x && box) box.innerHTML = '<div class="tcm-err" style="margin-bottom:8px"><b>Datos por corregir en Aspel</b>' + (x.problemas || []).map(function (p) { return esc(p); }).join(' · ') + ' — avisa a Ale para que lo cambie.</div>';
      }).catch(function () {});
      q('[data-fges]').onclick = function () { nuevaGestion({ empresa: emp, cliente_clave: clave, cliente_nombre: nombre }, recargar); };
      q('[data-fcsv]').onclick = function () {
        M.csv('estado_cuenta_' + clave, [['Factura', 'Fecha', 'Vence', 'Importe', 'Saldo', 'Días vencida']].concat(fs.map(function (f) { return [pick(f, K.doc), pick(f, K.fDoc), pick(f, K.fVenc), pick(f, K.fImporte), pick(f, K.fSaldo), antig(f)]; })));
      };
      q('[data-fimp]').onclick = function () {
        var w = window.open('', '_blank'); if (!w) { alert('Permite las ventanas emergentes para generar el estado de cuenta.'); return; }
        w.document.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Estado de cuenta ' + esc(nombre) + '</title><style>body{font-family:Arial,sans-serif;color:#0A1628;margin:32px}h1{color:#1D2E73;font-size:22px;margin:0}h2{font-size:15px;margin:4px 0 18px;color:#475569}table{width:100%;border-collapse:collapse;font-size:12px}th{background:#1D2E73;color:#fff;text-align:left;padding:7px}td{border-bottom:1px solid #E2E8F0;padding:6px 7px}.r{text-align:right}.tot td{font-weight:bold;border-top:2px solid #1D2E73}.venc{color:#DC2626}footer{margin-top:26px;font-size:11px;color:#64748B}</style></head><body>' +
          '<h1>Estado de cuenta</h1><h2>' + esc(emp) + ' · al ' + M.fecha(M.hoy()) + '</h2>' +
          '<p><b>Cliente:</b> ' + esc(nombre) + ' &nbsp; <b>Clave:</b> ' + esc(clave) + '</p>' +
          '<table><thead><tr><th>Factura</th><th>Fecha</th><th>Vence</th><th class="r">Importe</th><th class="r">Saldo</th><th class="r">Días vencida</th></tr></thead><tbody>' + fs.map(function (f) { var d = antig(f); return '<tr><td>' + esc(pick(f, K.doc) || '') + '</td><td>' + M.fecha(pick(f, K.fDoc)) + '</td><td>' + M.fecha(pick(f, K.fVenc)) + '</td><td class="r">' + M.money(pick(f, K.fImporte)) + '</td><td class="r">' + M.money(pick(f, K.fSaldo)) + '</td><td class="r' + (d > 0 ? ' venc' : '') + '">' + (d > 0 ? d : '—') + '</td></tr>'; }).join('') +
          '<tr class="tot"><td colspan="4">Total pendiente</td><td class="r">' + M.money(saldo) + '</td><td></td></tr><tr class="tot venc"><td colspan="4">De eso, vencido</td><td class="r">' + M.money(venc) + '</td><td></td></tr></tbody></table>' +
          '<footer>Si ya realizó alguno de estos pagos, por favor envíenos el comprobante para aplicarlo. Gracias.</footer><script>setTimeout(function(){window.print()},300)<\/script></body></html>');
        w.document.close();
      };
    }

    /* ───────── 2. GESTIÓN DE COBRANZA ───────── */
    var G = { lista: null, err: null, tab: 'hoy', q: '', cli: '' };
    function cargarGest() {
      return M.sb().then(function (c) { return c.from('cob_gestiones').select('*').order('creado_en', { ascending: false }).limit(3000); })
        .then(function (r) { if (r.error) throw r.error; G.lista = r.data || []; G.err = null; return cargarSaldosProm(); }).catch(function (e) { G.err = e; G.lista = []; });
    }
    function promVencida(x) { return x.monto_prometido > 0 && x.estado_promesa === 'Pendiente' && x.fecha_promesa && x.fecha_promesa < M.hoy(); }
    /* 22-dic-2026: promesas ligadas a Aspel — cuánto falta de lo prometido (pagos y notas de crédito ya aplicados en Aspel),
       cuándo vence y avisos a Cobranza y a quien la anotó: un día antes, el día que vence, al vencer y a los 7 días.
       Si Aspel ya muestra pagado lo prometido, la promesa se cierra sola como Cumplida. */
    var CORREO_COBRANZA = 'cobranza@tecnocontrol.com.mx';
    var SP = { docs: {}, cli: {} };
    function codEmp(nombre) { for (var k in EMP_ASPEL) if (EMP_ASPEL[k] === nombre) return k; return '01'; }
    function docsDe(t) {
      var out = [], pre = 'CHH', re = /([A-Z]{2,4})?\s*-?\s*0*(\d{2,10})/g, m, s = String(t || '').toUpperCase();
      while ((m = re.exec(s))) { if (m[1]) pre = m[1]; out.push(pre + ('0000000000' + m[2]).slice(-10)); }
      return out;
    }
    function cargarSaldosProm() {
      var pend = (G.lista || []).filter(function (x) { return x.monto_prometido > 0 && x.estado_promesa === 'Pendiente'; });
      if (!pend.length) return Promise.resolve();
      var docs = [], cl = {};
      pend.forEach(function (x) { docs = docs.concat(docsDe(x.documentos)); if (x.cliente_clave) { var e = codEmp(x.empresa); (cl[e] = cl[e] || []).push(String(x.cliente_clave)); } });
      return M.sb().then(function (c) {
        return Promise.all([
          docs.length ? c.from('v_aspel_facturas').select('empresa,cve_doc,saldo').in('cve_doc', docs) : Promise.resolve({ data: [] }),
          Promise.all(Object.keys(cl).map(function (e) { return c.from('v_aspel_estado_cuenta').select('empresa,clave,saldo_total').eq('empresa', e).in('clave', cl[e]).then(function (q) { if (q.error) throw q.error; return { e: e, data: q.data || [] }; }); }))
        ]);
      }).then(function (r) {
        SP.docs = {}; SP.cli = {};
        (r[0].data || []).forEach(function (d) { SP.docs[d.cve_doc] = Number(d.saldo) || 0; });
        r[1].forEach(function (q) { cl[q.e].forEach(function (k) { SP.cli[q.e + '|' + k] = 0; }); q.data.forEach(function (d) { SP.cli[q.e + '|' + d.clave] = Number(d.saldo_total) || 0; }); });
      }).catch(function (e) { console.warn('[cobranza] saldos de promesas', e); });
    }
    function infoProm(x) {
      var monto = Number(x.monto_prometido) || 0, docs = docsDe(x.documentos).filter(function (d) { return d in SP.docs; });
      var kc = codEmp(x.empresa) + '|' + x.cliente_clave, falta = null, ahora = x.cliente_clave && kc in SP.cli ? SP.cli[kc] : null;
      // Lo que falta se mide con el saldo del cliente en Aspel (pagos y notas de crédito); las facturas anotadas solo confirman cuando ya están todas en cero.
      if (ahora !== null) falta = x.saldo_al_prometer != null ? Math.max(0, monto - Math.max(0, Number(x.saldo_al_prometer) - ahora)) : Math.min(monto, ahora);
      if (docs.length && docs.every(function (d) { return SP.docs[d] <= 0.5; })) falta = 0;
      else if (falta === null && docs.length) falta = Math.min(monto, docs.reduce(function (t, d) { return t + SP.docs[d]; }, 0));
      if (falta !== null) falta = Math.round(falta * 100) / 100;
      var dias = M.diasEntre(x.fecha_promesa);
      var cuando = dias == null ? '' : dias > 0 ? 'Vencida hace ' + dias + (dias === 1 ? ' día' : ' días') : dias === 0 ? 'Vence hoy' : dias === -1 ? 'Vence mañana' : 'Vence en ' + (-dias) + ' días';
      return { falta: falta, pagada: falta !== null && monto >= 1 && falta <= 0.5, dias: dias, cuando: cuando, abonado: falta === null ? null : Math.round(Math.max(0, monto - falta) * 100) / 100 };
    }
    function revisarAvisos() {
      var pend = (G.lista || []).filter(function (x) { return x.monto_prometido > 0 && x.estado_promesa === 'Pendiente'; });
      return Promise.all(pend.map(function (x) {
        var p = infoProm(x), av = Array.isArray(x.avisos) ? x.avisos : [], k = null, msg = null, cerrar = false;
        var quien = x.cliente_nombre + ' (' + M.money(x.monto_prometido) + ' para el ' + M.fecha(x.fecha_promesa) + ')';
        var falta = p.falta != null ? ' Falta ' + M.money(p.falta) + (p.abonado > 0 ? ' (ya abonó ' + M.money(p.abonado) + ')' : '') + '.' : '';
        if (p.pagada) { k = 'pagada'; cerrar = true; msg = 'Promesa cumplida: ' + quien + '. Aspel ya muestra el pago.'; }
        else if (p.dias === -1) { k = 'manana'; msg = 'Mañana vence la promesa de pago de ' + quien + '.' + falta; }
        else if (p.dias === 0) { k = 'hoy'; msg = 'Hoy vence la promesa de pago de ' + quien + '.' + falta; }
        else if (p.dias >= 7) { k = 'vencida7'; msg = 'Promesa vencida hace ' + p.dias + ' días: ' + quien + '.' + falta + ' Llama al cliente o márcala como incumplida.'; }
        else if (p.dias >= 1) { k = 'vencida'; msg = 'Promesa vencida: ' + quien + '.' + falta + ' Llama al cliente o márcala como incumplida.'; }
        if (!k || av.indexOf(k) >= 0) return null;
        var cambios = { avisos: av.concat([k]) };
        if (cerrar) { cambios.estado_promesa = 'Cumplida'; cambios.promesa_cerrada_en = new Date().toISOString(); cambios.promesa_cerrada_por = 'Aspel (automático)'; cambios.nota = [x.nota, 'Se cerró sola: Aspel ya muestra pagado lo prometido.'].filter(Boolean).join('\n'); }
        return M.sb().then(function (c) { return c.from('cob_gestiones').update(cambios).eq('id', x.id).eq('estado_promesa', 'Pendiente').not('avisos', 'cs', JSON.stringify([k])).select('id'); }).then(function (r) {
          if (r.error || !(r.data || []).length) return;
          Object.assign(x, cambios);
          var para = [CORREO_COBRANZA]; if (x.usuario_email && para.indexOf(x.usuario_email) < 0) para.push(x.usuario_email);
          return Promise.all(para.map(function (d) { return M.notificarA(d, msg, { tipo: 'promesa_cobranza', modulo: 'Cobranza' }); }));
        }).catch(function (e) { console.warn('[cobranza] aviso de promesa', e); });
      }));
    }
    function nuevaGestion(pre, alGuardar) {
      pre = pre || {};
      var cli = Array.from(new Set((G.lista || []).map(function (x) { return x.cliente_nombre; }).filter(Boolean))).sort();
      var cuerpo = '<datalist id="cg-clis">' + cli.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>' +
        '<div class="tcm-grid"><label class="tcm-lb">Empresa<select class="tcm-se" id="cg-emp">' + Object.keys(EMP_ASPEL).map(function (k) { return '<option' + (pre.empresa === EMP_ASPEL[k] ? ' selected' : '') + '>' + esc(EMP_ASPEL[k]) + '</option>'; }).join('') + '</select></label>' +
        '<label class="tcm-lb">Cliente<input class="tcm-in" id="cg-cli" list="cg-clis" value="' + esc(pre.cliente_nombre || '') + '"></label><label class="tcm-lb">Clave Aspel<input class="tcm-in" id="cg-cve" value="' + esc(pre.cliente_clave || '') + '" placeholder="Opcional"></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">¿Qué hiciste?<select class="tcm-se" id="cg-tipo">' + TIPOS.map(function (t) { return '<option' + (pre.tipo === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></label><label class="tcm-lb">¿Qué pasó?<select class="tcm-se" id="cg-res">' + RESULTADOS.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></label><label class="tcm-lb">Contacto con quien hablaste<input class="tcm-in" id="cg-con"></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Monto que prometió pagar<input class="tcm-in" type="number" step="0.01" id="cg-monto" placeholder="Si hubo promesa"></label><label class="tcm-lb">¿Para cuándo?<input class="tcm-in" type="date" id="cg-fprom"></label><label class="tcm-lb">Facturas que cubre<input class="tcm-in" id="cg-docs" value="' + esc(pre.documentos || '') + '" placeholder="Ej. A-1201, A-1215"></label></div>' +
        '<label class="tcm-lb">Notas<textarea class="tcm-ta" id="cg-nota" placeholder="Lo que se habló, acuerdos, aclaraciones"></textarea></label>' +
        '<label class="tcm-lb" style="max-width:240px">Próximo contacto<input class="tcm-in" type="date" id="cg-prox"></label>';
      var ov = M.modal(pre.documentos ? 'Anotar sobre la factura ' + pre.documentos : 'Anotar llamada o promesa de pago', cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>' + svg(IC.ok) + 'Guardar</button>', 760);
      var res = ov.querySelector('#cg-res'); res.onchange = function () { if (res.value === 'Comprometió pago') ov.querySelector('#cg-monto').focus(); };
      ov.querySelector('[data-ok]').onclick = function () {
        var g = function (id) { return (ov.querySelector('#' + id).value || '').trim(); }, u = M.usuario();
        if (!g('cg-cli')) { alert('Escribe el cliente.'); return; }
        var monto = Number(g('cg-monto')) || 0;
        if (monto > 0 && !g('cg-fprom')) { alert('Indica para cuándo prometió pagar.'); return; }
        var fila = { empresa: g('cg-emp'), cliente_nombre: g('cg-cli'), cliente_clave: g('cg-cve') || null, tipo: monto > 0 ? 'Promesa de pago' : g('cg-tipo'), resultado: g('cg-res'), contacto: g('cg-con') || null,
          monto_prometido: monto || null, fecha_promesa: g('cg-fprom') || null, estado_promesa: monto > 0 ? 'Pendiente' : null, documentos: g('cg-docs') || null, nota: g('cg-nota') || null, proximo_contacto: g('cg-prox') || null, usuario_email: u.correo, usuario_nombre: u.nombre };
        var b = this; b.disabled = true;
        M.sb().then(function (c) { return (monto > 0 && fila.cliente_clave ? c.from('v_aspel_estado_cuenta').select('saldo_total').eq('empresa', codEmp(fila.empresa)).eq('clave', fila.cliente_clave).maybeSingle().then(function (s) { fila.saldo_al_prometer = s.data ? Number(s.data.saldo_total) || 0 : null; }) : Promise.resolve()).then(function () { return c.from('cob_gestiones').insert(fila); }); }).then(function (r) { if (r.error) throw r.error; ov.remove(); avisarVendedor(fila); return cargarGest(); })
          .then(function () { if (alGuardar) alGuardar(); }).catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      };
    }
    function pintarGest(el, ctx) {
      if (G.err) { el.innerHTML = M.errorHTML(G.err); return; }
      var L = G.lista || [], hoy = M.hoy(), q = M.norm(G.q);
      // el último registro de cada cliente decide su próximo contacto
      var ultimo = {}; L.forEach(function (x) { var k = M.norm(x.cliente_nombre); if (!ultimo[k]) ultimo[k] = x; });
      var agenda = Object.keys(ultimo).map(function (k) { return ultimo[k]; }).filter(function (x) { return x.proximo_contacto && x.proximo_contacto <= hoy; });
      var proms = L.filter(function (x) { return x.monto_prometido > 0; });
      var pend = proms.filter(function (x) { return x.estado_promesa === 'Pendiente'; }), venc = pend.filter(promVencida);
      var mes = hoy.slice(0, 7), cumpl = proms.filter(function (x) { return x.estado_promesa === 'Cumplida' && String(x.fecha_promesa || '').slice(0, 7) === mes; });
      var cerradas = proms.filter(function (x) { return x.estado_promesa === 'Cumplida' || x.estado_promesa === 'Incumplida'; });
      var efect = cerradas.length ? Math.round(cerradas.filter(function (x) { return x.estado_promesa === 'Cumplida'; }).length / cerradas.length * 100) : null;
      ctx.contador('cob-gest', agenda.length + venc.length);
      var base = G.tab === 'hoy' ? agenda : G.tab === 'prom' ? pend.sort(function (a, b) { return (a.fecha_promesa || '').localeCompare(b.fecha_promesa || ''); }) : G.tab === 'venc' ? venc : L;
      if (G.cli) base = L.filter(function (x) { return M.norm(x.cliente_nombre) === M.norm(G.cli); });
      var l = base.filter(function (x) { return !q || M.norm([x.cliente_nombre, x.nota, x.contacto, x.documentos, x.usuario_nombre].join(' ')).indexOf(q) >= 0; });
      var tabs = [['hoy', 'Por contactar hoy', agenda.length], ['prom', 'Promesas abiertas', pend.length], ['venc', 'Promesas incumplidas', venc.length], ['todo', 'Toda la bitácora', L.length]];
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Llamadas y promesas</h3><p>Aquí ves a quién te toca llamar hoy y qué clientes prometieron pagar. Si un cliente promete pagar, anota cuánto y para cuándo; el portal te avisa si no cumple.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button><button type="button" class="tcm-b pri" data-nueva>' + svg(IC.mas) + 'Anotar llamada</button></div></div>' +
        '<div class="tcm-kpis"><button type="button" class="tcm-kpi" data-tab="hoy"><small>Por contactar hoy</small><b>' + agenda.length + '</b><span>Clientes con contacto programado</span></button><button type="button" class="tcm-kpi" data-tab="prom"><small>Prometido por cobrar</small><b>' + M.money(pend.reduce(function (t, x) { return t + Number(x.monto_prometido || 0); }, 0)) + '</b><span>' + pend.length + ' promesas abiertas</span></button><button type="button" class="tcm-kpi" data-tab="venc"><small>Promesas vencidas</small><b style="color:#DC2626">' + venc.length + '</b><span>' + M.money(venc.reduce(function (t, x) { return t + Number(x.monto_prometido || 0); }, 0)) + '</span></button><div class="tcm-kpi"><small>Cumplidas este mes</small><b>' + M.money(cumpl.reduce(function (t, x) { return t + Number(x.monto_prometido || 0); }, 0)) + '</b><span>' + (efect == null ? 'Sin historial' : efect + '% de promesas se cumplen') + '</span></div></div>' +
        (function () {
          var al = pend.map(function (x) { return [x, infoProm(x)]; }).filter(function (a) { return a[1].dias != null && a[1].dias >= -1; }).sort(function (a, b) { return b[1].dias - a[1].dias; });
          return al.length ? '<div class="tcm-note" style="border-left:4px solid #DC2626;margin-bottom:10px"><b>Promesas que necesitan atención</b>' + al.map(function (a) { var x = a[0], p = a[1]; return '<div style="margin-top:5px">' + M.badge(p.cuando, p.dias > 0 ? 'bad' : 'warn') + ' <b>' + esc(x.cliente_nombre) + '</b> prometió ' + M.money(x.monto_prometido) + (p.falta != null ? ' · <b>falta ' + M.money(p.falta) + '</b>' + (p.abonado > 0 ? ' (ya abonó ' + M.money(p.abonado) + ' según Aspel)' : '') : '') + '</div>'; }).join('') + '</div>' : '';
        })() +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (!G.cli && G.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + (G.cli ? '<button type="button" class="tcm-tab on" data-tab="' + G.tab + '">Historial: ' + esc(G.cli) + ' ✕</button>' : '') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:260px" placeholder="Buscar cliente, nota, contacto…" value="' + esc(G.q) + '" data-q></div>' +
        (l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Fecha</th><th>Cliente</th><th>Gestión</th><th>Promesa</th><th>Próximo contacto</th><th>Registró</th><th></th></tr></thead><tbody>' + l.map(function (x) {
          var pv = promVencida(x);
          return '<tr><td>' + M.fechaHora(x.creado_en) + '</td><td><a href="javascript:void(0)" data-cli="' + esc(x.cliente_nombre) + '" style="font-weight:700;color:#1D2E73">' + esc(x.cliente_nombre) + '</a><small>' + esc(x.empresa || '') + '</small></td>' +
            '<td><b>' + esc(x.tipo) + '</b> · ' + esc(x.resultado || '') + (x.contacto ? '<small>Con ' + esc(x.contacto) + '</small>' : '') + (x.nota ? '<small style="color:#475569;max-width:360px;white-space:normal">' + esc(x.nota) + '</small>' : '') + '</td>' +
            '<td>' + (x.monto_prometido ? '<b>' + M.money(x.monto_prometido) + '</b><small>para el ' + M.fecha(x.fecha_promesa) + '</small>' + M.badge(pv ? 'Vencida' : x.estado_promesa, x.estado_promesa === 'Cumplida' ? 'ok' : x.estado_promesa === 'Incumplida' || pv ? 'bad' : 'warn') + (x.estado_promesa === 'Pendiente' ? (function (p) { return '<small>' + esc(p.cuando) + (p.falta != null ? ' · falta ' + M.money(p.falta) : '') + '</small>'; })(infoProm(x)) : '') : '—') + '</td>' +
            '<td>' + (x.proximo_contacto ? M.fecha(x.proximo_contacto) : '—') + '</td><td>' + esc(x.usuario_nombre || '') + '</td>' +
            '<td class="tcm-ac">' + (x.estado_promesa === 'Pendiente' ? '<button type="button" class="tcm-ib" title="Ya pagó: marcar cumplida" data-cum="' + x.id + '">' + svg(IC.ok, 15) + '</button><button type="button" class="tcm-ib" title="No pagó: marcar incumplida" data-inc="' + x.id + '">' + svg(IC.no, 15) + '</button>' : '') + '<button type="button" class="tcm-ib" title="Nueva gestión con este cliente" data-otra="' + x.id + '">' + svg(IC.mas, 15) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : M.vacio(G.tab === 'hoy' ? 'Nadie por contactar hoy' : 'Sin registros', 'Registra cada llamada, mensaje o promesa para tener el historial completo del cliente.'));
      var re = function () { pintarGest(el, ctx); };
      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { G.tab = b.getAttribute('data-tab'); G.cli = ''; re(); }; });
      el.querySelectorAll('[data-cli]').forEach(function (b) { b.onclick = function () { G.cli = b.getAttribute('data-cli'); re(); }; });
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { G.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { re(); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelector('[data-nueva]').onclick = function () { nuevaGestion({}, re); };
      el.querySelectorAll('[data-otra]').forEach(function (b) { b.onclick = function () { var x = L.find(function (z) { return String(z.id) === b.getAttribute('data-otra'); }); nuevaGestion(x, re); }; });
      var marcar = function (id, est) {
        var nota = est === 'Incumplida' ? prompt('¿Qué pasó? (se agrega a la nota)') : '';
        if (est === 'Incumplida' && nota === null) return;
        var x = L.find(function (z) { return String(z.id) === String(id); });
        M.sb().then(function (c) { return c.from('cob_gestiones').update({ estado_promesa: est, promesa_cerrada_en: new Date().toISOString(), promesa_cerrada_por: M.usuario().correo, nota: [x.nota, nota ? 'Incumplida: ' + nota : ''].filter(Boolean).join('\n') }).eq('id', id); })
          .then(function (r) { if (r.error) throw r.error; return cargarGest(); }).then(re).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
      };
      el.querySelectorAll('[data-cum]').forEach(function (b) { b.onclick = function () { marcar(b.getAttribute('data-cum'), 'Cumplida'); }; });
      el.querySelectorAll('[data-inc]').forEach(function (b) { b.onclick = function () { marcar(b.getAttribute('data-inc'), 'Incumplida'); }; });
      el.querySelector('[data-csv]').onclick = function () {
        M.csv('gestion_cobranza', [['Fecha', 'Empresa', 'Cliente', 'Clave', 'Tipo', 'Resultado', 'Contacto', 'Monto prometido', 'Fecha promesa', 'Estado promesa', 'Facturas', 'Nota', 'Próximo contacto', 'Registró']].concat(l.map(function (x) { return [(x.creado_en || '').slice(0, 16), x.empresa, x.cliente_nombre, x.cliente_clave, x.tipo, x.resultado, x.contacto, x.monto_prometido, x.fecha_promesa, x.estado_promesa, x.documentos, x.nota, x.proximo_contacto, x.usuario_nombre]; })));
      };
    }

    /* ───────── 3. COMISIONES (en espera del archivo de Cristi) ───────── */
    var CM = { lista: null, err: null };
    function cargarCom() {
      return M.sb().then(function (c) { return c.from('cob_comisiones_base').select('*').order('creado_en', { ascending: false }); })
        .then(function (r) { if (r.error) throw r.error; CM.lista = r.data || []; CM.err = null; }).catch(function (e) { CM.err = e; CM.lista = []; });
    }
    function pintarCom(el, ctx) {
      if (CM.err) { el.innerHTML = M.errorHTML(CM.err); return; }
      var L = CM.lista || [];
      el.innerHTML = '<div class="tcm-hd"><div><h3>Comisiones de cobranza</h3><p>El cálculo se arma con el archivo base que usa Cristi hoy. En cuanto esté aquí, Sistemas define las reglas y este apartado calculará y llevará el control de cada comisión (Paloma autoriza → Pagos, igual que las demás comisiones).</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-roles>' + svg(IC.user) + 'Responsable</button><button type="button" class="tcm-b" data-rec>Recordar a ' + esc(M.nombresRol('comisiones_base')) + '</button></div></div>' +
        (L.length ? '' : '<div class="tcm-note"><b>Pendiente:</b> falta recibir el archivo base de comisiones de Cristi. Súbelo aquí (Excel tal como lo usa hoy) con una nota de cómo se calcula.</div>') +
        '<div class="tcm-grid" style="align-items:end"><label class="tcm-lb">Archivo base (Excel)<input type="file" id="cm-arch" class="tcm-in" style="padding:5px" accept=".xlsx,.xls,.csv,.pdf"></label><label class="tcm-lb">¿Cómo se calcula? (en palabras)<input class="tcm-in" id="cm-nota" placeholder="Ej. 2% sobre lo cobrado a 60 días, por vendedor"></label><div style="margin-bottom:8px"><button type="button" class="tcm-b pri" data-sub>' + svg(IC.subir) + 'Subir archivo</button></div></div>' +
        (L.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Fecha</th><th>Archivo</th><th>Nota</th><th>Subió</th></tr></thead><tbody>' + L.map(function (x) { return '<tr><td>' + M.fechaHora(x.creado_en) + '</td><td>' + M.adjuntosHTML([x.archivo]) + '</td><td>' + esc(x.nota || '') + '</td><td>' + esc(x.subido_nombre || x.subido_por || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '');
      el.querySelector('[data-roles]').onclick = function () { M.editarRoles([['comisiones_base', 'Quién entrega el archivo base de comisiones (Cristi)']], function () { pintarCom(el, ctx); }); };
      el.querySelector('[data-rec]').onclick = function () { M.notificarRol('comisiones_base', 'Recordatorio: falta subir el archivo base de comisiones de cobranza en Cobranza → Comisiones.', { tipo: 'recordatorio_comisiones', modulo: 'Cobranza' }).then(function (n) { alert(n ? 'Recordatorio enviado.' : 'Primero define al responsable con el botón “Responsable”.'); }); };
      el.querySelector('[data-sub]').onclick = function () {
        var f = el.querySelector('#cm-arch').files[0]; if (!f) { alert('Elige el archivo.'); return; }
        var b = this; b.disabled = true; var u = M.usuario();
        M.subir(f, 'comisiones').then(function (a) { return M.sb().then(function (c) { return c.from('cob_comisiones_base').insert({ archivo: a, nota: el.querySelector('#cm-nota').value.trim() || null, subido_por: u.correo, subido_nombre: u.nombre }); }); })
          .then(function (r) { if (r.error) throw r.error; if (window.tcNotificar) M.notificarRol('admin_finanzas', 'Ya está el archivo base de comisiones de cobranza.', { modulo: 'Cobranza' }); return cargarCom(); })
          .then(function () { pintarCom(el, ctx); }).catch(function (e) { b.disabled = false; alert('No se subió: ' + (e.message || e)); });
      };
    }

    window.tcRegistrarModulo({ id: 'cob-cartera', titulo: 'Quién nos debe', orden: 10, icono: 'M3 3v18h18M7 14l4-4 4 4 5-5', ayuda: 'Paso 1: los clientes que deben dinero, del más urgente al menos urgente', areas: ['Cobranza', 'Contraloría', 'Ingresos', 'Administración'],
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargarCartera().then(function () { pintarCartera(el, ctx); }); } });
    window.tcRegistrarModulo({ id: 'cob-gest', titulo: 'Llamadas y promesas', orden: 11, icono: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z', ayuda: 'Paso 2: a quién toca llamar hoy y qué prometió pagar cada cliente', areas: ['Cobranza', 'Administración'],
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargarGest().then(function () { pintarGest(el, ctx); revisarAvisos(); }); },
      contar: function () { return cargarGest().then(revisarAvisos).then(function () { var hoy = M.hoy(), u = {}; (G.lista || []).forEach(function (x) { var k = M.norm(x.cliente_nombre); if (!u[k]) u[k] = x; }); return Object.keys(u).filter(function (k) { return u[k].proximo_contacto && u[k].proximo_contacto <= hoy; }).length + (G.lista || []).filter(promVencida).length; }); } });
    window.tcRegistrarModulo({ id: 'cob-com', titulo: 'Comisiones', orden: 30, icono: 'M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6', ayuda: 'Archivo base y cálculo de comisiones de cobranza', areas: ['Cobranza', 'Administración'],
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(3); cargarCom().then(function () { pintarCom(el, ctx); }); },
      contar: function () { return cargarCom().then(function () { return (CM.lista || []).length ? 0 : 1; }); } });
    // 21-dic-2026: las vistas que antes salían arriba con su propia botonera (cobranza.js) ahora son pestañas de esta misma barra.
    function vistaVieja(v) { return function (el) { if (!el.id) el.id = 'cob-v-' + v; if (window.abrirCobranzaVista) window.abrirCobranzaVista(el.id, v); else el.innerHTML = M.vacio('No cargó el módulo', 'Recarga la página con Ctrl+Shift+R.'); }; }
    window.tcRegistrarModulo({ id: 'cob-pedidos', titulo: 'Pedidos y evidencias', orden: 12, icono: 'M3 7h18M5 7l1 13h12l1-13M9 7V4h6v3', ayuda: 'Paso 3: comprobantes de cada pedido (remisión, salida, entrega) por si el cliente los pide', areas: ['Cobranza'], abrir: vistaVieja('pedidos') });
    window.tcRegistrarModulo({ id: 'cob-cierres', titulo: 'Servicios terminados', orden: 13, icono: 'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11', ayuda: 'Órdenes de servicio cerradas por Operaciones, con su PDF, para cobrarlas', areas: ['Cobranza'], abrir: vistaVieja('cierres') });
    window.tcRegistrarModulo({ id: 'cob-encuesta', titulo: 'Encuesta postventa', orden: 40, icono: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z', ayuda: 'Encuesta de satisfacción a clientes', areas: ['Cobranza'], abrir: vistaVieja('encuestas') });
  }
  iniciar();
})();
