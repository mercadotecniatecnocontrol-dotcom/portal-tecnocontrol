/* ══════════════════════════════════════════════════════════════════════
   por-facturar.js — Lo que Ingresos (Ale) tiene que facturar (22-dic-2026).

   1) REMISIONES POR FACTURAR: toma de Aspel las remisiones sin factura y les
      busca el soporte de entrega en el portal:
        · evidencia de entrega de Almacén/Ventas (surtidos con esa remisión)
        · cierre del servicio en Operaciones (O.S. con esa remisión)
        · documentos subidos aquí mismo
      Si tiene soporte y no le falta un informe técnico → "Lista para facturar"
      (a Ale le llega el aviso). Si no tiene soporte → "Falta evidencia", donde
      se puede subir, poner en espera, autorizar sin evidencia o descartar.
      Cuando Aspel ya muestra la factura, sale sola de la lista.
   2) FACTURAS ANTICIPADAS: candado — no se puede pedir una factura antes de
      entregar si no se sube la evidencia del cliente que la avala (OC,
      correo o WhatsApp de confirmación, comprobante de anticipo) y quién
      del cliente la confirmó. Ale la factura o la rechaza.
   Tablas: fact_por_facturar, fact_anticipadas (por_facturar.sql).
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__porFacturarCargado) return; window.__porFacturarCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var EMP = { '01': 'HEDMA Tecnocontrol', '02': 'VH Verificación de Hidrocarburos', '03': 'JOMAR Verificaciones', '04': 'Desarrollos Tecno-Control' };
    var CLASIF = { espera: 'En espera', sin_evidencia_autorizada: 'Autorizada sin evidencia', no_facturar: 'No se factura' };
    var MEDIOS = ['Orden de compra del cliente', 'Correo del cliente', 'WhatsApp del cliente', 'Comprobante de anticipo / pago', 'Contrato o cotización firmada'];
    var S = { lista: null, ant: null, err: null, tab: 'listas', q: '', cargadoEn: 0 };

    function trozos(a, n) { var o = []; for (var i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }
    function hace(dias) { var d = new Date(); d.setDate(d.getDate() - dias); return d.toISOString().slice(0, 10); }

    function cargar(forzar) {
      if (!forzar && S.lista && Date.now() - S.cargadoEn < 120000) return Promise.resolve();
      var c, docs = [];
      return Promise.all([M.sb(), M.roles()]).then(function (z0) {
        c = z0[0];
        return Promise.all([
          c.from('aspel_documentos').select('empresa,cve_doc,status,fecha_doc,cve_clpv,total,doc_ant,tip_doc_ant').eq('tip_doc', 'R').is('doc_sig', null).neq('status', 'C').order('fecha_doc', { ascending: false }).limit(3000),
          c.from('fact_por_facturar').select('*').limit(5000),
          c.from('fact_anticipadas').select('*').order('creado_en', { ascending: false }).limit(1000)
        ]);
      }).then(function (r) {
        if (r[0].error) throw r[0].error; if (r[1].error) throw r[1].error; if (r[2].error) throw r[2].error;
        docs = r[0].data || []; S.ant = r[2].data || [];
        var man = {}; (r[1].data || []).forEach(function (x) { man[x.cve_doc] = x; });
        var cves = docs.map(function (d) { return d.cve_doc; });
        var surt = window.tcSbListarTodosSurtidos ? window.tcSbListarTodosSurtidos().catch(function () { return []; }) : Promise.resolve([]);
        var cie = window.opsCbCierres ? window.opsCbCierres({ desde: hace(150), hasta: M.hoy() }).catch(function () { return []; }) : Promise.resolve([]);
        return Promise.all([
          Promise.all(trozos(cves, 150).map(function (t) { return c.from('aspel_remisiones').select('cve_doc,pedido_folio,cliente_clave,cliente_nombre,vendedor,su_referencia,total,observaciones,partidas').in('cve_doc', t); })),
          Promise.all(trozos(cves, 150).map(function (t) { return c.from('ops_informes').select('id,documento,codigo,tipo_informe,estatus,archivo').in('documento', t); })),
          surt, cie
        ]).then(function (z) {
          var rem = {}, inf = {}, sur = {}, cieM = {};
          z[0].forEach(function (q) { (q.data || []).forEach(function (x) { rem[x.cve_doc] = x; }); });
          z[1].forEach(function (q) { (q.data || []).forEach(function (x) { (inf[x.documento] = inf[x.documento] || []).push(x); }); });
          (z[2] || []).forEach(function (p) { if (p.remisionAspelFolio) (sur[String(p.remisionAspelFolio).trim().toUpperCase()] = sur[String(p.remisionAspelFolio).trim().toUpperCase()] || []).push(p); });
          (z[3] || []).forEach(function (x) { (x.remisiones || []).forEach(function (m) { if (m.folio) (cieM[m.folio] = cieM[m.folio] || []).push(x); }); });
          // El pedido de Ventas/Almacén se liga por la remisión que anotó Almacén o por el pedido de Aspel del que sale la remisión
          var surPed = {}; (z[2] || []).forEach(function (p) { if (p.folio && !p.eliminada) (surPed[String(p.folio).trim().toUpperCase()] = surPed[String(p.folio).trim().toUpperCase()] || []).push(p); });
          var psDe = {}, ids = [];
          docs.forEach(function (d) {
            var k = d.cve_doc, ped = String((rem[k] && rem[k].pedido_folio) || (d.tip_doc_ant === 'P' ? d.doc_ant : '') || '').trim().toUpperCase(), vis = {}, a = [];
            (sur[k] || []).concat(ped ? surPed[ped] || [] : []).forEach(function (p) { if (!vis[p.id]) { vis[p.id] = 1; a.push(p); ids.push(p.id); } });
            psDe[k] = a;
          });
          var resumen = ids.length && window.tcSbResumenEvidenciasDocs ? window.tcSbResumenEvidenciasDocs(ids).catch(function () { return { evidencias: {}, documentos: {} }; }) : Promise.resolve({ evidencias: {}, documentos: {} });
          return resumen.then(function (rs) {
            S.lista = docs.map(function (d) {
              var k = d.cve_doc, ps = psDe[k] || [], cs = cieM[k] || [], is = inf[k] || [], m = man[k] || null, rr = rem[k] || {};
              var entrega = ps.filter(function (p) { var e = (rs.evidencias || {})[p.id] || {}; return e.salida || e.general || e.remision; });
              var infPend = is.filter(function (i) { return i.estatus === 'pendiente'; });
              var subidos = m && (m.adjuntos || []).length;
              var soporte = entrega.length > 0 || cs.length > 0 || !!subidos;
              var est;
              if (m && m.clasificacion === 'no_facturar') est = 'descartada';
              else if (m && m.clasificacion === 'espera') est = 'espera';
              else if (infPend.length) est = 'informe';
              else if (soporte || (m && m.clasificacion === 'sin_evidencia_autorizada')) est = 'lista';
              else est = 'falta';
              return { d: d, r: rr, surtidos: ps, entrega: entrega, cierres: cs, informes: is, infPend: infPend, man: m, est: est,
                cliente: rr.cliente_nombre || ('Cliente ' + d.cve_clpv), total: Number(rr.total || d.total) || 0, dias: M.diasEntre(d.fecha_doc) };
            });
            S.err = null; S.cargadoEn = Date.now();
          });
        });
      }).catch(function (e) { S.err = e; S.lista = S.lista || []; S.ant = S.ant || []; });
    }

    /* Un solo aviso a Ingresos por las remisiones que quedaron listas desde la última vez */
    function avisar() {
      var nuevas = (S.lista || []).filter(function (x) { return x.est === 'lista' && !(x.man && x.man.avisado_lista); });
      if (!nuevas.length) return Promise.resolve();
      var filas = nuevas.map(function (x) { return { cve_doc: x.d.cve_doc, empresa: x.d.empresa, avisado_lista: true, adjuntos: x.man ? x.man.adjuntos : [], historial: (x.man ? x.man.historial : []).concat([{ fecha: new Date().toISOString(), por: 'sistema', nombre: 'Portal', accion: 'Lista para facturar', detalle: soporteTxt(x) }]), clasificacion: x.man ? x.man.clasificacion : null, nota: x.man ? x.man.nota : null }; });
      return M.sb().then(function (c) { return c.from('fact_por_facturar').upsert(filas, { onConflict: 'cve_doc' }).select('cve_doc'); }).then(function (r) {
        if (r.error || !(r.data || []).length) return;
        nuevas.forEach(function (x) { x.man = Object.assign({}, x.man || {}, { avisado_lista: true }); });
        var tot = nuevas.reduce(function (t, x) { return t + x.total; }, 0);
        return M.notificarRol('ejecuta_ingresos', (nuevas.length === 1 ? 'Remisión lista para facturar: ' + nuevas[0].d.cve_doc + ' · ' + nuevas[0].cliente : nuevas.length + ' remisiones listas para facturar') + ' (' + M.money(tot) + '). Ingresos › Por facturar.', { tipo: 'por_facturar', modulo: 'Ingresos' });
      }).catch(function (e) { console.warn('[por facturar] aviso', e); });
    }

    function soporteTxt(x) {
      var a = [];
      if (x.entrega.length) a.push('Entrega de Almacén');
      if (x.cierres.length) a.push('Cierre de Operaciones' + (x.cierres[0].os ? ' (O.S. ' + x.cierres[0].os + ')' : ''));
      if (x.man && (x.man.adjuntos || []).length) a.push((x.man.adjuntos || []).length + ' documento(s) subidos');
      if (x.man && x.man.clasificacion === 'sin_evidencia_autorizada') a.push('Autorizada sin evidencia');
      return a.join(' · ') || 'Sin soporte';
    }
    function chips(x) {
      var ch = function (t, ok) { return '<span style="display:inline-block;margin:1px 3px 1px 0;padding:2px 7px;border-radius:99px;font-size:11px;font-weight:700;background:' + (ok ? '#DCFCE7;color:#166534' : '#FEE2E2;color:#991B1B') + '">' + (ok ? '✓ ' : '✗ ') + t + '</span>'; };
      var s = '';
      if (x.surtidos.length) s += ch('Entrega Almacén', x.entrega.length > 0);
      if (x.cierres.length) s += ch('Cierre O.S.' + (x.cierres[0].os ? ' ' + x.cierres[0].os : ''), true);
      if (x.informes.length) s += ch(x.infPend.length ? 'Falta informe ' + x.infPend.map(function (i) { return i.codigo; }).join(', ') : 'Informe entregado', !x.infPend.length);
      if (x.man && (x.man.adjuntos || []).length) s += ch('Docs subidos', true);
      if (x.man && x.man.clasificacion === 'sin_evidencia_autorizada') s += ch('Autorizada sin evidencia', true);
      return s || ch('Sin evidencia de entrega', false);
    }

    function pintar(el, ctx) {
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      var L = S.lista || [], q = M.norm(S.q);
      var cuenta = function (e) { return L.filter(function (x) { return x.est === e; }); };
      var listas = cuenta('lista'), falta = cuenta('falta'), informe = cuenta('informe'), espera = L.filter(function (x) { return x.est === 'espera' || x.est === 'descartada'; });
      var antAb = (S.ant || []).filter(function (a) { return a.estado === 'Lista para facturar'; });
      var esIng = M.tieneRol('ejecuta_ingresos') || M.esAdmin();
      if (ctx.contador) ctx.contador('por-facturar', esIng ? listas.length + antAb.length : falta.length);
      var suma = function (a) { return M.money(a.reduce(function (t, x) { return t + x.total; }, 0)); };
      var tabs = [['listas', 'Listas para facturar', listas.length], ['falta', 'Falta evidencia', falta.length], ['informe', 'Falta informe técnico', informe.length], ['espera', 'En espera / no se facturan', espera.length], ['ant', 'Facturas anticipadas', antAb.length]];
      var base = S.tab === 'listas' ? listas : S.tab === 'falta' ? falta : S.tab === 'informe' ? informe : S.tab === 'espera' ? espera : null;
      var cuerpo;
      if (base) {
        var l = base.filter(function (x) { return !q || M.norm([x.d.cve_doc, x.cliente, x.r.pedido_folio, x.r.su_referencia, x.r.vendedor, x.cierres.map(function (c) { return c.os; }).join(' ')].join(' ')).indexOf(q) >= 0; });
        cuerpo = l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Remisión</th><th>Cliente</th><th>Total</th><th>Pedido / referencia</th><th>Soporte</th><th></th></tr></thead><tbody>' + l.map(function (x) {
          return '<tr><td><b style="font-family:monospace;color:#1D2E73">' + esc(x.d.cve_doc) + '</b><small>' + M.fecha(x.d.fecha_doc) + (x.dias > 0 ? ' · hace ' + x.dias + ' d' : '') + ' · ' + esc(EMP[x.d.empresa] || '') + '</small></td>' +
            '<td><b>' + esc(x.cliente) + '</b>' + (x.r.vendedor ? '<small>Vendedor ' + esc(x.r.vendedor) + '</small>' : '') + '</td>' +
            '<td><b>' + M.money(x.total) + '</b></td>' +
            '<td>' + esc(x.r.pedido_folio || x.d.doc_ant || '—') + (x.r.su_referencia ? '<small>' + esc(x.r.su_referencia) + '</small>' : '') + '</td>' +
            '<td style="max-width:300px">' + chips(x) + (x.man && x.man.clasificacion && CLASIF[x.man.clasificacion] ? '<small>' + esc(CLASIF[x.man.clasificacion]) + (x.man.nota ? ': ' + esc(x.man.nota) : '') + '</small>' : '') + '</td>' +
            '<td class="tcm-ac"><button type="button" class="tcm-b" data-ver="' + esc(x.d.cve_doc) + '">' + svg(IC.ver, 14) + 'Ver soporte</button></td></tr>';
        }).join('') + '</tbody></table></div>' : M.vacio(S.tab === 'listas' ? 'Nada listo por facturar' : 'Sin remisiones aquí', S.tab === 'listas' ? 'Cuando una remisión de Aspel tenga su evidencia de entrega o su cierre de Operaciones aparecerá aquí.' : 'Todo en orden.');
      } else {
        var la = (S.ant || []).filter(function (a) { return !q || M.norm([a.folio, a.cliente_nombre, a.documento, a.concepto, a.solicitado_nombre].join(' ')).indexOf(q) >= 0; });
        cuerpo = '<div class="tcm-note" style="margin-bottom:10px"><b>Candado:</b> una factura antes de entregar solo pasa a Ingresos con la evidencia del cliente que la avala (orden de compra, correo o WhatsApp de confirmación, comprobante de anticipo) y el nombre de quién del cliente la confirmó.</div>' +
          (la.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Folio</th><th>Cliente</th><th>Monto</th><th>Qué se factura</th><th>Confirmó</th><th>Estado</th><th></th></tr></thead><tbody>' + la.map(function (a) {
            return '<tr><td><b style="font-family:monospace;color:#1D2E73">' + esc(a.folio) + '</b><small>' + M.fecha(a.creado_en) + ' · ' + esc(a.solicitado_nombre || '') + '</small></td><td><b>' + esc(a.cliente_nombre) + '</b><small>' + esc(a.empresa || '') + '</small></td><td><b>' + M.money(a.monto) + '</b></td>' +
              '<td>' + esc(a.concepto || '') + (a.documento ? '<small>Doc. Aspel ' + esc(a.documento) + '</small>' : '') + '</td><td>' + esc(a.confirmo_nombre || '') + '<small>' + esc(a.confirmo_medio || '') + '</small></td>' +
              '<td>' + M.badge(a.estado, a.estado === 'Facturada' ? 'ok' : a.estado === 'Rechazada' ? 'bad' : 'warn') + (a.factura ? '<small>' + esc(a.factura) + '</small>' : '') + '</td>' +
              '<td class="tcm-ac"><button type="button" class="tcm-b" data-vant="' + a.id + '">' + svg(IC.ver, 14) + 'Ver</button></td></tr>';
          }).join('') + '</tbody></table></div>' : M.vacio('Sin facturas anticipadas', 'Usa “Pedir factura anticipada” cuando el cliente necesite la factura antes de la entrega.'));
      }
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Por facturar</h3><p>Remisiones de Aspel que todavía no tienen factura, con su soporte de entrega. Las que ya tienen evidencia (Almacén) o cierre de servicio (Operaciones) le aparecen a Ingresos listas para facturar; cuando Aspel muestra la factura, salen solas.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-rec>' + svg(IC.ver) + 'Actualizar</button><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button><button type="button" class="tcm-b pri" data-nant>' + svg(IC.mas) + 'Pedir factura anticipada</button></div></div>' +
        '<div class="tcm-kpis"><button type="button" class="tcm-kpi" data-tab="listas"><small>Listas para facturar</small><b style="color:#16A34A">' + listas.length + '</b><span>' + suma(listas) + '</span></button>' +
        '<button type="button" class="tcm-kpi" data-tab="falta"><small>Falta evidencia</small><b style="color:#DC2626">' + falta.length + '</b><span>' + suma(falta) + '</span></button>' +
        '<button type="button" class="tcm-kpi" data-tab="informe"><small>Falta informe técnico</small><b>' + informe.length + '</b><span>' + suma(informe) + '</span></button>' +
        '<button type="button" class="tcm-kpi" data-tab="ant"><small>Anticipadas por facturar</small><b>' + antAb.length + '</b><span>' + M.money(antAb.reduce(function (t, a) { return t + (Number(a.monto) || 0); }, 0)) + '</span></button></div>' +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:280px" placeholder="Buscar remisión, cliente, pedido, O.S., vendedor…" value="' + esc(S.q) + '" data-q></div>' + cuerpo;

      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); pintar(el, ctx); }; });
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { S.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { pintar(el, ctx); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelector('[data-rec]').onclick = function () { el.innerHTML = M.skeleton(5); cargar(true).then(function () { pintar(el, ctx); avisar(); }); };
      el.querySelector('[data-nant]').onclick = function () { anticipada(el, ctx); };
      el.querySelector('[data-csv]').onclick = function () {
        M.csv('por_facturar', [['Remisión', 'Fecha', 'Empresa', 'Cliente', 'Total', 'Pedido', 'Referencia', 'Vendedor', 'Estado', 'Soporte', 'Clasificación', 'Nota']].concat(L.map(function (x) {
          return [x.d.cve_doc, x.d.fecha_doc, EMP[x.d.empresa] || '', x.cliente, x.total, x.r.pedido_folio || x.d.doc_ant || '', x.r.su_referencia || '', x.r.vendedor || '', { lista: 'Lista para facturar', falta: 'Falta evidencia', informe: 'Falta informe técnico', espera: 'En espera', descartada: 'No se factura' }[x.est], soporteTxt(x) + (x.infPend.length ? ' · falta informe' : ''), x.man && CLASIF[x.man.clasificacion] || '', x.man && x.man.nota || ''];
        })));
      };
      el.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { detalle(b.getAttribute('data-ver'), el, ctx); }; });
      el.querySelectorAll('[data-vant]').forEach(function (b) { b.onclick = function () { verAnticipada(b.getAttribute('data-vant'), el, ctx); }; });
    }

    /* ── Detalle de una remisión: todo su soporte y seguimiento ── */
    function detalle(cve, el, ctx) {
      var x = (S.lista || []).find(function (z) { return z.d.cve_doc === cve; }); if (!x) return;
      var part = Array.isArray(x.r.partidas) ? x.r.partidas : [];
      var cuerpo =
        '<div class="tcm-dl"><div><small>Remisión</small><span><b style="font-family:monospace">' + esc(cve) + '</b></span></div><div><small>Fecha</small><span>' + M.fecha(x.d.fecha_doc) + '</span></div><div><small>Cliente</small><span>' + esc(x.cliente) + '</span></div><div><small>Total</small><span><b>' + M.money(x.total) + '</b></span></div><div><small>Pedido Aspel</small><span>' + esc(x.r.pedido_folio || x.d.doc_ant || '—') + '</span></div><div><small>Su referencia / OC</small><span>' + esc(x.r.su_referencia || '—') + '</span></div><div><small>Vendedor</small><span>' + esc(x.r.vendedor || '—') + '</span></div></div>' +
        '<div style="margin:8px 0">' + chips(x) + '</div>' +
        (part.length ? '<div class="tcm-sec">Partidas</div><div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Clave</th><th>Descripción</th><th>Cant.</th></tr></thead><tbody>' + part.map(function (p) { return '<tr><td style="font-family:monospace">' + esc(p.clave || p.cve_art || '') + '</td><td>' + esc(p.descripcion || p.descr || '') + '</td><td>' + esc(p.cantidad || p.cant || '') + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
        '<div class="tcm-sec">Entrega de Almacén / Ventas</div><div id="pf-surt">' + (x.surtidos.length ? '<div class="tcm-muted">Cargando evidencias…</div>' : '<div class="tcm-muted">No hay pedido de Almacén ligado a esta remisión.</div>') + '</div>' +
        '<div class="tcm-sec">Cierre de servicio (Operaciones)</div>' + (x.cierres.length ? x.cierres.map(function (c) { return '<div style="margin:3px 0"><b>O.S. ' + esc(c.os || '—') + '</b> · ' + esc(c.estacion || c.cliente || '') + ' · ' + esc(c.tecnico || '') + ' · ' + esc(c.servicio || c.tipo || '') + (c.estatusTxt ? ' · ' + esc(c.estatusTxt) : '') + (c.ligaCliente ? ' · <a href="' + esc(c.ligaCliente) + '" target="_blank" rel="noopener">PDF del cierre</a>' : '') + '</div>'; }).join('') : '<div class="tcm-muted">No hay cierre de Operaciones con esta remisión.</div>') +
        (x.informes.length ? '<div class="tcm-sec">Informes técnicos</div>' + x.informes.map(function (i) { return '<div style="margin:3px 0">' + esc(i.tipo_informe || i.codigo) + ' · ' + M.badge(i.estatus === 'entregado' ? 'Entregado' : i.estatus === 'no_aplica' ? 'No aplica' : 'Falta', i.estatus === 'pendiente' ? 'bad' : 'ok') + (i.archivo ? ' <a href="javascript:void(0)" data-inf="' + i.id + '">Ver informe</a>' : '') + '</div>'; }).join('') : '') +
        '<div class="tcm-sec">Documentos subidos aquí</div>' + M.adjuntosHTML((x.man && x.man.adjuntos) || []) +
        '<div class="tcm-sec">Clasificar / completar</div>' +
        '<div class="tcm-grid"><label class="tcm-lb">¿Qué hacemos con esta remisión?<select class="tcm-se" id="pf-cl"><option value="">Automático (según su soporte)</option><option value="espera"' + (x.man && x.man.clasificacion === 'espera' ? ' selected' : '') + '>En espera (aún no se factura)</option><option value="sin_evidencia_autorizada"' + (x.man && x.man.clasificacion === 'sin_evidencia_autorizada' ? ' selected' : '') + '>Facturar sin evidencia (autorizado)</option><option value="no_facturar"' + (x.man && x.man.clasificacion === 'no_facturar' ? ' selected' : '') + '>No se factura</option></select></label>' +
        '<label class="tcm-lb">Motivo o nota<input class="tcm-in" id="pf-nota" value="' + esc((x.man && x.man.nota) || '') + '" placeholder="Obligatorio si no es automático"></label></div>' +
        '<label class="tcm-lb">Subir evidencia de entrega (remisión firmada, fotos, correo de recibido…)<input type="file" multiple id="pf-arch" class="tcm-in" style="padding:5px"></label>' +
        '<div class="tcm-sec">Seguimiento</div>' + M.historialHTML((x.man && x.man.historial) || []);
      var ov = M.modal('Remisión ' + cve + ' · ' + x.cliente, cuerpo, '<button type="button" class="tcm-b" data-x>Cerrar</button><button type="button" class="tcm-b pri" data-ok>' + svg(IC.ok) + 'Guardar</button>', 860);
      if (x.surtidos.length && window.tcSbListarEvidencias) {
        Promise.all(x.surtidos.map(function (p) { return window.tcSbListarEvidencias(p.id).catch(function () { return []; }).then(function (ev) { return { p: p, ev: ev || [] }; }); })).then(function (rs) {
          var box = ov.querySelector('#pf-surt'); if (!box) return;
          box.innerHTML = rs.map(function (o) {
            return '<div style="margin:4px 0"><b>Pedido ' + esc(o.p.folio || o.p.id) + '</b> · ' + esc(o.p.estado || '') + ' · ' + esc(o.p.cliente || '') + '</div>' +
              (o.ev.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap">' + o.ev.map(function (e) { var u = e.imagen || e.url; return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener" title="' + esc(e.categoria || '') + '">' + (e.imagen ? '<img src="' + esc(e.imagen) + '" style="height:74px;border-radius:8px;border:1px solid #E2E8F0">' : esc(e.nombre || 'Archivo')) + '</a>' : ''; }).join('') + '</div>' : '<div class="tcm-muted">Sin evidencias en este pedido.</div>');
          }).join('');
        });
      }
      ov.querySelectorAll('[data-inf]').forEach(function (a) { a.onclick = function () { var i = x.informes.find(function (z) { return String(z.id) === a.getAttribute('data-inf'); }); if (i && window.opsInformes) window.opsInformes.abrirArchivo(i); }; });
      ov.querySelector('[data-ok]').onclick = function () {
        var cl = ov.querySelector('#pf-cl').value || null, nota = ov.querySelector('#pf-nota').value.trim() || null, files = Array.from(ov.querySelector('#pf-arch').files || []);
        if (cl && !nota) { alert('Escribe el motivo.'); return; }
        var b = this; b.disabled = true;
        Promise.all(files.map(function (f) { return M.subir(f, 'por-facturar/' + cve); })).then(function (adj) {
          var antes = x.man || {}, h = [];
          if (adj.length) h.push(M.historialItem('Subió ' + adj.length + ' documento(s) de evidencia', adj.map(function (a) { return a.nombre; }).join(', ')));
          if (cl !== (antes.clasificacion || null) || nota !== (antes.nota || null)) h.push(M.historialItem('Clasificó: ' + (cl ? CLASIF[cl] : 'Automático'), nota || ''));
          if (!h.length) return { data: [1] };
          var fila = { cve_doc: cve, empresa: x.d.empresa, clasificacion: cl, nota: nota, adjuntos: (antes.adjuntos || []).concat(adj), historial: (antes.historial || []).concat(h), avisado_lista: !!antes.avisado_lista, actualizado_en: new Date().toISOString() };
          return M.sb().then(function (c) { return c.from('fact_por_facturar').upsert(fila, { onConflict: 'cve_doc' }).select('cve_doc'); });
        }).then(function (r) {
          if (r.error) throw r.error; ov.remove(); return cargar(true);
        }).then(function () { pintar(el, ctx); return avisar(); }).catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      };
    }

    /* ── Factura anticipada con candado ── */
    function anticipada(el, ctx) {
      var cuerpo =
        '<div class="tcm-note" style="margin-bottom:10px">Solo se manda a Ingresos si subes la evidencia del cliente que avala la factura antes de la entrega.</div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Empresa que factura<select class="tcm-se" id="fa-emp">' + Object.keys(EMP).map(function (k) { return '<option>' + esc(EMP[k]) + '</option>'; }).join('') + '</select></label><label class="tcm-lb">Cliente<input class="tcm-in" id="fa-cli" placeholder="Nombre como está en Aspel"></label><label class="tcm-lb">Clave Aspel del cliente<input class="tcm-in" id="fa-cve" placeholder="Opcional"></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Monto a facturar (con IVA)<input class="tcm-in" type="number" step="0.01" id="fa-monto"></label><label class="tcm-lb">Pedido o cotización de Aspel<input class="tcm-in" id="fa-doc" placeholder="Ej. CHH 9330"></label><label class="tcm-lb">¿Qué se factura?<input class="tcm-in" id="fa-con" placeholder="Producto o servicio"></label></div>' +
        '<label class="tcm-lb">¿Por qué la piden por anticipado?<input class="tcm-in" id="fa-mot" placeholder="Ej. cierre de presupuesto del cliente, anticipo del 50%"></label>' +
        '<div class="tcm-sec">Confirmación del cliente (obligatoria)</div>' +
        '<div class="tcm-grid"><label class="tcm-lb">¿Quién del cliente la confirmó?<input class="tcm-in" id="fa-quien" placeholder="Nombre y puesto"></label><label class="tcm-lb">¿Cómo la confirmó?<select class="tcm-se" id="fa-medio">' + MEDIOS.map(function (m) { return '<option>' + esc(m) + '</option>'; }).join('') + '</select></label><label class="tcm-lb">Fecha de la confirmación<input class="tcm-in" type="date" id="fa-fecha" value="' + M.hoy() + '"></label></div>' +
        '<label class="tcm-lb">Evidencia del cliente (OC, captura del correo o WhatsApp, comprobante de anticipo)<input type="file" multiple id="fa-arch" class="tcm-in" style="padding:5px"></label>';
      var ov = M.modal('Pedir factura anticipada', cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>' + svg(IC.ok) + 'Mandar a Ingresos</button>', 820);
      ov.querySelector('[data-ok]').onclick = function () {
        var g = function (id) { return (ov.querySelector('#' + id).value || '').trim(); }, files = Array.from(ov.querySelector('#fa-arch').files || []), u = M.usuario();
        if (!g('fa-cli')) { alert('Escribe el cliente.'); return; }
        if (!(Number(g('fa-monto')) > 0)) { alert('Escribe el monto.'); return; }
        if (!g('fa-quien')) { alert('Escribe quién del cliente confirmó la factura anticipada.'); return; }
        if (!files.length) { alert('Falta la evidencia del cliente. Sin ella no se puede pedir la factura anticipada.'); return; }
        var b = this; b.disabled = true; b.textContent = 'Subiendo…';
        Promise.all(files.map(function (f) { return M.subir(f, 'facturas-anticipadas'); })).then(function (adj) {
          var fila = { empresa: g('fa-emp'), cliente_nombre: g('fa-cli'), cliente_clave: g('fa-cve') || null, monto: Number(g('fa-monto')), documento: g('fa-doc') || null, concepto: g('fa-con') || null, motivo: g('fa-mot') || null,
            confirmo_nombre: g('fa-quien'), confirmo_medio: g('fa-medio'), confirmo_fecha: g('fa-fecha') || null, evidencias: adj, estado: 'Lista para facturar', solicitado_por: u.correo, solicitado_nombre: u.nombre, area: ctx.area,
            historial: [M.historialItem('Pidió factura anticipada', 'Confirmó ' + g('fa-quien') + ' por ' + g('fa-medio'))] };
          return M.sb().then(function (c) { return c.from('fact_anticipadas').insert(fila).select().single(); });
        }).then(function (r) {
          if (r.error) throw r.error;
          M.notificarRol('ejecuta_ingresos', 'Factura anticipada ' + r.data.folio + ': ' + r.data.cliente_nombre + ' por ' + M.money(r.data.monto) + ' (con evidencia del cliente). Ingresos › Por facturar.', { tipo: 'factura_anticipada', modulo: 'Ingresos' });
          ov.remove(); S.tab = 'ant'; return cargar(true);
        }).then(function () { pintar(el, ctx); }).catch(function (e) { b.disabled = false; b.textContent = 'Mandar a Ingresos'; alert('No se guardó: ' + (e.message || e)); });
      };
    }
    function verAnticipada(id, el, ctx) {
      var a = (S.ant || []).find(function (z) { return String(z.id) === String(id); }); if (!a) return;
      var esIng = M.tieneRol('ejecuta_ingresos') || M.esAdmin(), abierta = a.estado === 'Lista para facturar';
      var cuerpo = '<div class="tcm-dl"><div><small>Folio</small><span>' + esc(a.folio) + '</span></div><div><small>Empresa</small><span>' + esc(a.empresa) + '</span></div><div><small>Cliente</small><span>' + esc(a.cliente_nombre) + (a.cliente_clave ? ' (' + esc(a.cliente_clave) + ')' : '') + '</span></div><div><small>Monto</small><span><b>' + M.money(a.monto) + '</b></span></div><div><small>Qué se factura</small><span>' + esc(a.concepto || '') + '</span></div><div><small>Pedido / cotización</small><span>' + esc(a.documento || '') + '</span></div><div><small>Motivo</small><span>' + esc(a.motivo || '') + '</span></div><div><small>Confirmó</small><span>' + esc(a.confirmo_nombre || '') + ' · ' + esc(a.confirmo_medio || '') + ' · ' + M.fecha(a.confirmo_fecha) + '</span></div><div><small>Pidió</small><span>' + esc(a.solicitado_nombre || a.solicitado_por || '') + (a.area ? ' · ' + esc(a.area) : '') + '</span></div><div><small>Estado</small><span>' + esc(a.estado) + (a.factura ? ' · ' + esc(a.factura) : '') + '</span></div></div>' +
        '<div class="tcm-sec">Evidencia del cliente</div>' + M.adjuntosHTML(a.evidencias || []) +
        (esIng && abierta ? '<div class="tcm-sec">Ingresos</div><div class="tcm-grid"><label class="tcm-lb">Factura emitida<input class="tcm-in" id="fa-fac" placeholder="Ej. CHH 10123"></label><label class="tcm-lb">Comentario<input class="tcm-in" id="fa-com" placeholder="Obligatorio si se rechaza"></label></div>' : '') +
        '<div class="tcm-sec">Historial</div>' + M.historialHTML(a.historial || []);
      var ov = M.modal('Factura anticipada ' + a.folio, cuerpo, '<button type="button" class="tcm-b" data-x>Cerrar</button>' + (esIng && abierta ? '<button type="button" class="tcm-b red" data-rej>' + svg(IC.no) + 'Rechazar</button><button type="button" class="tcm-b ok" data-fac>' + svg(IC.ok) + 'Ya la facturé</button>' : ''), 780);
      function cambiar(est) {
        var fac = (ov.querySelector('#fa-fac').value || '').trim(), com = (ov.querySelector('#fa-com').value || '').trim();
        if (est === 'Facturada' && !fac) { alert('Escribe el número de factura.'); return; }
        if (est === 'Rechazada' && !com) { alert('Escribe por qué se rechaza.'); return; }
        M.sb().then(function (c) { return c.from('fact_anticipadas').update({ estado: est, factura: fac || null, actualizado_en: new Date().toISOString(), historial: (a.historial || []).concat([M.historialItem(est === 'Facturada' ? 'Facturada ' + fac : 'Rechazada', com)]) }).eq('id', a.id); }).then(function (r) {
          if (r.error) throw r.error;
          if (a.solicitado_por) M.notificarA(a.solicitado_por, 'Tu factura anticipada ' + a.folio + ' (' + a.cliente_nombre + ') quedó ' + (est === 'Facturada' ? 'facturada: ' + fac : 'rechazada: ' + com), { tipo: 'factura_anticipada', modulo: 'Ingresos' });
          ov.remove(); return cargar(true);
        }).then(function () { pintar(el, ctx); }).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
      }
      var bf = ov.querySelector('[data-fac]'); if (bf) bf.onclick = function () { cambiar('Facturada'); };
      var br = ov.querySelector('[data-rej]'); if (br) br.onclick = function () { cambiar('Rechazada'); };
    }

    window.porFacturar = { cargar: cargar };
    window.tcRegistrarModulo({
      id: 'por-facturar', titulo: 'Por facturar', orden: 5, icono: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15l2 2 4-4',
      ayuda: 'Remisiones con soporte de entrega listas para facturar, y facturas anticipadas con evidencia del cliente',
      areas: ['Ingresos', 'Cobranza', 'Ventas', 'Operaciones', 'Contraloría', 'Administración'],
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(6); cargar().then(function () { pintar(el, ctx); avisar(); }); },
      contar: function () { return cargar().then(function () { avisar(); var esIng = M.tieneRol('ejecuta_ingresos') || M.esAdmin(); return esIng ? (S.lista || []).filter(function (x) { return x.est === 'lista'; }).length + (S.ant || []).filter(function (a) { return a.estado === 'Lista para facturar'; }).length : 0; }); }
    });
  }
  iniciar();
})();
