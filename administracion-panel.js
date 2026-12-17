/* ══════════════════════════════════════════════════════════════════════
   administracion-panel.js — Panel de control de Administración (17-dic-2026)
   Primera pestaña del departamento Administración (modulos-area.js).
   Junta en una sola pantalla todo lo que Administración debe rastrear,
   revisar y administrar, con lo que está detenido y a quién le toca:

     1. Cancelaciones y devoluciones de facturas   (fact_solicitudes)
     2. Líneas telefónicas y bloqueo de redes      (adm_lineas_telefonicas)
     3. Cobranza: cartera Aspel, promesas, comisiones (Aspel, cob_gestiones, cob_comisiones_base)
     4. Egresos: proveedores, tarjetas, bancos     (egr_*, pagos_cuentas_por_pagar)
     5. Importaciones                              (cp_importaciones)
     6. Flotilla: origen de placas                 (fl_docs → flotilla_vehiculos)
     7. Responsables sin correo                    (fin_roles)
   Cada tarjeta abre la pestaña donde se atiende. Solo lectura.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__admPanelCargado) return; window.__admPanelCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;

    function q(tabla, cols) {
      return M.sb().then(function (c) { return c.from(tabla).select(cols || '*').limit(5000); })
        .then(function (r) { if (r.error) throw r.error; return r.data || []; });
    }
    // Cada fuente tiene 12 s máximo: si una no responde, el panel se pinta sin esa tarjeta.
    function seguro(p) {
      var t = new Promise(function (_, ko) { setTimeout(function () { ko(new Error('Tardó demasiado')); }, 12000); });
      return Promise.race([p, t]).then(function (d) { return { ok: true, d: d }; }, function (e) { return { ok: false, e: e, d: [] }; });
    }

    function cargar() {
      var fs = window.db ? (window.tcFSPuente ? window.tcFSPuente() : import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js'))
        .then(function (f) { return f.getDocs(f.collection(window.db, 'pagos_cuentas_por_pagar')); })
        .then(function (s) { return s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }); }) : Promise.resolve([]);
      return Promise.all([
        seguro(q('fact_solicitudes', 'id,folio,tipo,estado,importe,creado_en,actualizado_en')),
        seguro(q('adm_lineas_telefonicas', 'id,estatus,costo_mensual,bloqueo_redes,fecha_vencimiento,asignado_nombre')),
        seguro(M.sb().then(function (c) { return c.from('v_aspel_estado_cuenta').select('saldo_total,vencido').eq('empresa', '01').gt('saldo_total', 0.5).limit(5000); }).then(function (r) { if (r.error) throw r.error; return r.data || []; })),
        seguro(q('cob_gestiones', 'id,cliente_nombre,monto_prometido,fecha_promesa,estado_promesa,proximo_contacto,creado_en')),
        seguro(q('cob_comisiones_base', 'id')),
        seguro(q('egr_facturas_proveedor', 'id,estado,saldo,importe,vencimiento,pago_ref_id')),
        seguro(q('egr_tarjeta_movs', 'id,estado,importe')),
        seguro(q('egr_cargas', 'id,tipo,periodo,resumen')),
        seguro(q('cp_importaciones', 'id,estado,documentos')),
        seguro(M.sb().then(function (c) { return c.from('fl_docs').select('placasEstado:datos->>placasEstado,status:datos->>status').eq('col', 'flotilla_vehiculos').limit(2000); }).then(function (r) { if (r.error) throw r.error; return r.data || []; })),
        seguro(fs),
        M.roles(true).catch(function () { return {}; }),
        seguro(q('caja_movimientos', 'entrada,salida,estado,pendiente_pago,soporte')),
        seguro(M.sb().then(function (c) { return c.from('caja_config').select('valor').eq('clave', 'general').maybeSingle(); }).then(function (r) { if (r.error) throw r.error; return r.data ? r.data.valor : {}; }))
      ]);
    }

    function pintar(el, ctx, R) {
      var hoy = M.hoy();
      var sol = R[0].d, lin = R[1].d, cta = R[2].d, ges = R[3].d, com = R[4].d, fac = R[5].d, tar = R[6].d, car = R[7].d, imp = R[8].d, veh = R[9].d, pag = R[10].d, roles = R[11] || {};
      var alertas = []; // [nivel, texto, accion]
      var tarjetas = [];
      var n = function (v) { return Number(v || 0); };
      var card = function (o) { tarjetas.push(o); };

      /* 1. Cancelaciones y devoluciones */
      if (R[0].ok) {
        var ab = sol.filter(function (x) { return ['Concluida', 'Rechazada', 'Cancelada por solicitante'].indexOf(x.estado) < 0; });
        var pa = ab.filter(function (x) { return x.estado === 'Por autorizar'; }), pr = ab.filter(function (x) { return x.estado === 'Por recibir mercancía'; }), pe = ab.filter(function (x) { return x.estado === 'Autorizada' || x.estado === 'Mercancía recibida'; });
        var det = ab.filter(function (x) { return M.diasEntre(x.actualizado_en || x.creado_en) > 2; });
        if (det.length) alertas.push(['bad', det.length + ' solicitud(es) de cancelación/devolución llevan más de 2 días sin moverse', ['fact-sol']]);
        card({ t: 'Cancelaciones y devoluciones', ic: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15l6-6M9 9l6 6', ir: ['fact-sol'],
          filas: [['Por autorizar (' + M.nombresRol('autoriza_cancelacion') + ')', pa.length], ['Por recibir mercancía (' + M.nombresRol('recibe_devolucion') + ')', pr.length], ['Por ejecutar en Ingresos (' + M.nombresRol('ejecuta_ingresos') + ')', pe.length], ['Importe en trámite', M.money(ab.reduce(function (t, x) { return t + n(x.importe); }, 0))]],
          estado: det.length ? 'bad' : ab.length ? 'warn' : 'ok', nota: det.length ? det.length + ' detenidas' : ab.length ? ab.length + ' abiertas' : 'Todo al día' });
      }
      /* 2. Líneas */
      if (R[1].ok) {
        var la = lin.filter(function (x) { return x.estatus !== 'Cancelada'; });
        var sinB = la.filter(function (x) { return x.estatus === 'Activa' && (!x.bloqueo_redes || x.bloqueo_redes === 'Sin bloqueo' || x.bloqueo_redes === 'Bloqueo solicitado a la compañía'); });
        var vence = la.filter(function (x) { return x.fecha_vencimiento && -M.diasEntre(x.fecha_vencimiento) <= 60 && -M.diasEntre(x.fecha_vencimiento) >= 0; });
        var resg = la.filter(function (x) { return x.estatus === 'En resguardo (sin asignar)'; });
        if (!lin.length) alertas.push(['warn', 'Aún no hay líneas telefónicas registradas: cárgalas desde Excel', ['lineas']]);
        if (sinB.length) alertas.push(['warn', sinB.length + ' línea(s) activas sin bloqueo de redes sociales', ['lineas']]);
        if (vence.length) alertas.push(['info', vence.length + ' plazo(s) forzoso(s) de líneas vencen en 60 días: momento de renegociar', ['lineas']]);
        card({ t: 'Líneas telefónicas', ic: 'M5 2h14a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2', ir: ['lineas'],
          filas: [['Líneas vigentes', la.length], ['Costo mensual', M.money(la.reduce(function (t, x) { return t + n(x.costo_mensual); }, 0))], ['Sin bloqueo de redes', sinB.length], ['Pagadas sin asignar', resg.length]],
          estado: !lin.length ? 'warn' : sinB.length ? 'warn' : 'ok', nota: !lin.length ? 'Sin cargar' : sinB.length ? sinB.length + ' sin bloqueo' : 'Todo al día' });
      }
      /* 3. Cobranza */
      var pick = function (o, ks) { for (var i = 0; i < ks.length; i++) if (o[ks[i]] != null) return n(o[ks[i]]); return 0; };
      var venc = cta.reduce(function (t, x) { return t + pick(x, ['vencido', 'saldo_vencido', 'importe_vencido']); }, 0), sal = cta.reduce(function (t, x) { return t + pick(x, ['saldo', 'saldo_total', 'por_cobrar', 'total']); }, 0);
      var ult = {}; ges.forEach(function (x) { var k = M.norm(x.cliente_nombre); if (!ult[k] || x.creado_en > ult[k].creado_en) ult[k] = x; });
      var agenda = Object.keys(ult).filter(function (k) { return ult[k].proximo_contacto && ult[k].proximo_contacto <= hoy; }).length;
      var pv = ges.filter(function (x) { return x.estado_promesa === 'Pendiente' && x.fecha_promesa && x.fecha_promesa < hoy; });
      var pp = ges.filter(function (x) { return x.estado_promesa === 'Pendiente'; });
      if (pv.length) alertas.push(['bad', pv.length + ' promesa(s) de pago vencidas sin cobrar (' + M.money(pv.reduce(function (t, x) { return t + n(x.monto_prometido); }, 0)) + ')', ['cob-gest']]);
      if (R[4].ok && !com.length) alertas.push(['warn', 'Falta el archivo base de comisiones de ' + M.nombresRol('comisiones_base'), ['cob-com']]);
      card({ t: 'Cobranza (Aspel · HEDMA)', ic: 'M3 3v18h18M7 14l4-4 4 4 5-5', ir: ['cob-cartera'],
        filas: [['Por cobrar', R[2].ok ? M.money(sal) : 'Sin acceso a Aspel'], ['Vencido', R[2].ok ? M.money(venc) : '—'], ['Clientes por contactar hoy', agenda], ['Promesas abiertas / vencidas', pp.length + ' / ' + pv.length]],
        estado: pv.length || (sal && venc / sal > 0.3) ? 'bad' : venc ? 'warn' : 'ok', nota: sal ? Math.round(venc / sal * 100) + '% vencido' : '', extra: [['Gestión', 'cob-gest'], ['Comisiones', 'cob-com']] });
      /* 4. Egresos */
      if (R[5].ok) {
        var fp = fac.filter(function (x) { return x.estado === 'Pendiente'; }), fv = fp.filter(function (x) { return x.vencimiento && x.vencimiento < hoy; }), ff = fac.filter(function (x) { return x.estado === 'Falta factura'; });
        var usados = {}; fac.forEach(function (x) { if (x.pago_ref_id) usados[x.pago_ref_id] = 1; });
        var psb = (pag || []).filter(function (p) { return /pagad/i.test(p.estatusPago || '') && !usados[p.id]; });
        var tsin = tar.filter(function (x) { return x.estado === 'Sin factura' || x.estado === 'Factura difícil'; });
        var mesAnt = (function () { var d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 7); })();
        var bancoMes = car.filter(function (x) { return x.tipo === 'banco' && x.periodo === mesAnt; });
        var bancoPend = car.filter(function (x) { return x.tipo === 'banco' && !(x.resumen && x.resumen.conciliado); });
        if (psb.length) alertas.push(['bad', psb.length + ' pago(s) aplicados por Pagos sin dar de baja su factura', ['egr-prov']]);
        if (fv.length) alertas.push(['warn', fv.length + ' factura(s) de proveedor vencidas', ['egr-prov']]);
        if (tsin.length) alertas.push(['warn', tsin.length + ' cargo(s) de tarjeta sin factura', ['egr-tar']]);
        if (!bancoMes.length) alertas.push(['warn', 'Pagos no ha subido el estado de cuenta de ' + mesAnt, ['egr-ban']]);
        if (bancoPend.length) alertas.push(['info', bancoPend.length + ' estado(s) de cuenta por conciliar', ['egr-ban']]);
        card({ t: 'Egresos', ic: 'M3 3h18v4H3zM5 7v13h14V7M9 11h6', ir: ['egr-prov'],
          filas: [['Por pagar a proveedores', M.money(fp.reduce(function (t, x) { return t + n(x.saldo != null ? x.saldo : x.importe); }, 0))], ['Facturas vencidas', fv.length], ['Pagos por dar de baja', psb.length], ['Cargos de tarjeta sin factura', tsin.length + (ff.length ? ' · ' + ff.length + ' pagos sin CFDI' : '')], ['Estado de cuenta ' + mesAnt, bancoMes.length ? (bancoMes.every(function (x) { return x.resumen && x.resumen.conciliado; }) ? 'Conciliado' : 'Subido, por conciliar') : 'Falta']],
          estado: psb.length ? 'bad' : (fv.length || tsin.length || !bancoMes.length) ? 'warn' : 'ok', nota: !fac.length ? 'Falta subir el auxiliar' : '', extra: [['Tarjetas', 'egr-tar'], ['Bancos', 'egr-ban']] });
        if (!fac.length) alertas.push(['warn', 'Aún no se sube el auxiliar de proveedores de Cristi', ['egr-prov']]);
      }
      /* 5. Importaciones */
      if (R[8].ok) {
        var OB = ['Cotización', 'Factura comercial', 'Pedimento', 'Comprobante de pago de contribuciones', 'Factura agente aduanal'];
        var ia = imp.filter(function (x) { return ['Cerrado', 'Cancelado'].indexOf(x.estado) < 0; });
        var inc = imp.filter(function (x) { return x.estado !== 'Cancelado' && OB.some(function (t) { return !(x.documentos || []).some(function (d) { return d.tipo === t; }); }); });
        var adu = ia.filter(function (x) { return x.estado === 'En aduana' || x.estado === 'En tránsito'; });
        if (inc.filter(function (x) { return x.estado === 'Recibido en almacén' || x.estado === 'Cerrado'; }).length) alertas.push(['warn', 'Hay importaciones ya recibidas con el expediente incompleto', ['cp-imp']]);
        card({ t: 'Importaciones', ic: 'M2 20h20M5 20V8l7-5 7 5v12M9 20v-6h6v6', ir: ['cp-imp'],
          filas: [['Abiertas', ia.length], ['En tránsito o aduana', adu.length], ['Expediente incompleto', inc.length]],
          estado: inc.length ? 'warn' : 'ok', nota: imp.length ? '' : 'Sin expedientes' });
      }
      /* 6. Flotilla */
      if (R[9].ok) {
        var va = veh.filter(function (v) { return (v.status || 'activo') !== 'baja'; });
        var sd = va.filter(function (v) { return !v.placasEstado; }), fo = va.filter(function (v) { return v.placasEstado && v.placasEstado !== 'Chihuahua'; });
        if (sd.length) alertas.push(['info', sd.length + ' vehículo(s) sin indicar de qué estado son sus placas', ['__flotilla']]);
        card({ t: 'Flotilla · placas', ic: 'M3 13l2-6h14l2 6v5H3zM7 18v2M17 18v2M6 13h12', ir: ['__flotilla'],
          filas: [['Vehículos activos', va.length], ['Placas de Chihuahua', va.length - sd.length - fo.length], ['Placas foráneas', fo.length], ['Sin definir', sd.length]],
          estado: sd.length ? 'warn' : 'ok', nota: sd.length ? 'Falta capturar' : 'Completo' });
      }
      /* Caja chica */
      if (R[12] && R[12].ok) {
        var cm = R[12].d.filter(function (x) { return x.estado !== 'Cancelado'; }), cfg = (R[13] && R[13].d) || {};
        var cs = cm.reduce(function (t, x) { return t + n(x.entrada) - n(x.salida); }, 0), cmin = n(cfg.minimo || 10000), cmax = n(cfg.maximo || 50000);
        var cpend = cm.filter(function (x) { return x.pendiente_pago === 'SI' || x.pendiente_pago === 'PARCIAL'; }), csin = cm.filter(function (x) { return n(x.salida) > 0 && (!x.soporte || x.soporte === 'Sin soporte'); });
        if (cm.length && cs < cmin) alertas.push(['bad', 'Caja chica por debajo del mínimo (' + M.money(cs) + '): reponer ' + M.money(Math.max(0, cmax - cs)), ['caja']]);
        if (cpend.length) alertas.push(['warn', cpend.length + ' gasto(s) de caja chica pendientes de pago', ['caja']]);
        card({ t: 'Caja chica', ic: 'M2 7h20v12H2zM2 11h20M6 15h4', ir: ['caja'],
          filas: [['Saldo en caja', M.money(cs)], ['Para llegar al máximo', M.money(Math.max(0, cmax - cs))], ['Pendientes de pago', cpend.length], ['Gastos sin soporte', csin.length]],
          estado: cm.length && cs < cmin ? 'bad' : cpend.length || csin.length ? 'warn' : 'ok', nota: cm.length ? '' : 'Sin cargar' });
      }
      /* 7. Responsables */
      var sinCorreo = Object.keys(roles).filter(function (k) { return k !== 'admin_finanzas' && !(roles[k].correos || []).length; });
      if (sinCorreo.length) alertas.push(['bad', 'Pasos sin responsable con correo: ' + sinCorreo.map(function (k) { return roles[k].descripcion || k; }).join(', ') + '. Sin correo nadie recibe el aviso.', ['__roles']]);

      var errores = R.slice(0, 11).map(function (r, i) { return r.ok ? null : i; }).filter(function (x) { return x != null; });
      var orden = { bad: 0, warn: 1, info: 2 };
      alertas.sort(function (a, b) { return orden[a[0]] - orden[b[0]]; });
      var col = { ok: ['#15803D', '#DCFCE7'], warn: ['#B45309', '#FEF3C7'], bad: ['#B91C1C', '#FEE2E2'], info: ['#1D4ED8', '#DBEAFE'] };
      ctx.contador('adm-panel', alertas.filter(function (a) { return a[0] === 'bad'; }).length);

      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Panel de Administración</h3><p>Todo lo que Administración rastrea, revisa y administra en una sola vista. Arriba lo que está detenido; cada tarjeta abre la pestaña donde se atiende.</p></div><div class="tcm-acc"><button type="button" class="tcm-b" data-roles>' + svg(IC.user) + 'Responsables</button><button type="button" class="tcm-b" data-rec>' + svg(IC.rec) + 'Actualizar</button></div></div>' +
        (errores.length ? '<div class="tcm-note">Algunas fuentes no respondieron; sus tarjetas no aparecen.</div>' : '') +
        '<div class="tcm-sec" style="margin-top:0">Requiere atención (' + alertas.length + ')</div>' +
        (alertas.length ? '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:16px">' + alertas.map(function (a, i) {
          return '<button type="button" data-al="' + i + '" style="display:flex;align-items:center;gap:10px;text-align:left;border:1px solid ' + col[a[0]][1] + ';background:' + col[a[0]][1] + '55;border-left:4px solid ' + col[a[0]][0] + ';border-radius:10px;padding:9px 12px;font:600 13px inherit;font-family:inherit;color:#0A1628;cursor:pointer">' + esc(a[1]) + '<span style="margin-left:auto;color:' + col[a[0]][0] + ';font-size:12px;white-space:nowrap">Atender →</span></button>';
        }).join('') + '</div>' : '<div class="tcm-note" style="background:#F0FDF4;border-color:#BBF7D0;color:#166534">Nada detenido. Todo al día.</div>') +
        '<div class="tcm-sec">Frentes</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px">' + tarjetas.map(function (c, i) {
          var k = col[c.estado];
          return '<div style="border:1px solid #E2E8F0;border-radius:14px;padding:14px;background:#fff;border-top:4px solid ' + k[0] + '"><div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><span style="width:34px;height:34px;border-radius:10px;background:#EEF2FF;color:#1D2E73;display:flex;align-items:center;justify-content:center">' + svg(c.ic, 17) + '</span><b style="font-size:14px">' + esc(c.t) + '</b>' + (c.nota ? '<span class="tcm-bd" style="margin-left:auto;color:' + k[0] + ';background:' + k[1] + '"><i style="background:' + k[0] + '"></i>' + esc(c.nota) + '</span>' : '') + '</div>' +
            c.filas.map(function (f) { return '<div style="display:flex;justify-content:space-between;gap:10px;font-size:12.5px;padding:5px 0;border-bottom:1px solid #F1F5F9"><span style="color:#475569">' + esc(f[0]) + '</span><b style="font-variant-numeric:tabular-nums;text-align:right">' + esc(f[1]) + '</b></div>'; }).join('') +
            '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px"><button type="button" class="tcm-b pri" data-ir="' + esc(c.ir[0]) + '">Abrir</button>' + (c.extra || []).map(function (x) { return '<button type="button" class="tcm-b" data-ir="' + esc(x[1]) + '">' + esc(x[0]) + '</button>'; }).join('') + '</div></div>';
        }).join('') + '</div>';

      function ir(dest) {
        if (dest === '__flotilla') { if (typeof window.verArea === 'function') window.verArea('Flotilla'); return; }
        if (dest === '__roles') { M.editarRoles(Object.keys(roles).map(function (k) { return [k, roles[k].descripcion || k]; }), function () { abrir(el, ctx); }); return; }
        window.tcModAbrir(dest);
      }
      el.querySelectorAll('[data-al]').forEach(function (b) { b.onclick = function () { ir(alertas[Number(b.getAttribute('data-al'))][2][0]); }; });
      el.querySelectorAll('[data-ir]').forEach(function (b) { b.onclick = function () { ir(b.getAttribute('data-ir')); }; });
      el.querySelector('[data-rec]').onclick = function () { abrir(el, ctx); };
      el.querySelector('[data-roles]').onclick = function () { ir('__roles'); };
    }
    function abrir(el, ctx) { el.innerHTML = M.skeleton(6); cargar().then(function (R) { pintar(el, ctx, R); }).catch(function (e) { el.innerHTML = M.errorHTML(e); }); }

    window.tcRegistrarModulo({ id: 'adm-panel', titulo: 'Panel de Administración', orden: 1, icono: 'M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z',
      ayuda: 'Resumen de todo lo que Administración debe rastrear y revisar', areas: ['Administración'], abrir: abrir });
  }
  iniciar();
})();
