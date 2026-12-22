/* ════════════════════════════════════════════════════════════════════
   ops-informes.js — Informes técnicos por entregar (22-dic-2026)
   ────────────────────────────────────────────────────────────────────
   Pestaña «Informes por entregar» de Operaciones.

   Hay servicios que el cliente paga por su INFORME: pruebas de
   hermeticidad, integridad mecánica, limpieza de tanques, calibraciones,
   dictámenes… Cuando en Aspel se hace la remisión (o la factura directa)
   con uno de esos códigos, aquí se crea sola la solicitud del informe.
   El servicio queda «Cerrado – falta informe» hasta que alguien sube el
   PDF (el técnico o la oficina, aunque el folio ya esté cerrado).

   Datos: Supabase · ops_informes (ops_informes.sql).
   Lee de Aspel: aspel_remisiones (partidas), aspel_partidas y
   aspel_documentos (pedidos facturados directo). Liga con la O.S. por
   medio de window.opsCbCierres (lo expone operaciones.js).
   API: window.opsInformes.de(['CHH…']) → informes de esos documentos.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.opsInformes) return;

  // Código de Aspel → informe que se entrega
  var CODIGOS = {
    PH: 'Prueba de hermeticidad',
    INTEGRIDAD: 'Integridad mecánica',
    LIMPIEZATANQUE: 'Limpieza de tanque',
    CALMV: 'Calibración de medida volumétrica',
    CALMEDAF: 'Calibración de medidor de alto flujo',
    CALST: 'Calibración de sonda y termistor',
    CALTP7: 'Calibración de termómetro',
    CALCP: 'Calibración de cinta petrolera',
    IP: 'Informe preventivo',
    INFLAB: 'Resultado de petrolíferos (laboratorio)',
    UVIE: 'Dictamen UVIE',
    NOM016: 'Dictamen NOM-016-CRE'
  };
  var DESDE = '2026-12-01';           // solo remisiones a partir de esta fecha
  var EMP = '01';
  var AVISAR = ['magali@tecnocontrol.com.mx', 'clientes@tecnocontrol.com.mx', 'ricardo.t@tecnocontrol.com.mx', 'p.pinedo@tecnocontrol.com.mx'];
  var POR_PAG = 25;
  var ST = {
    pendiente: { t: 'Falta informe', tono: 'warn', tip: 'El servicio ya se hizo y se remisionó, pero falta subir el PDF del informe para el cliente.' },
    entregado: { t: 'Informe listo', tono: 'ok', tip: 'El PDF del informe ya está en el portal.' },
    no_aplica: { t: 'No aplica', tono: 'gris', tip: 'Se marcó que este documento no lleva informe (con motivo).' }
  };

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc;
    var lim = function (s) { return String(s == null ? '' : s).trim(); };
    var estado = { vista: 'pendiente', q: '', pag: 0, filas: [] };

    /* ───── Crear solicitudes desde Aspel ───── */
    function sincronizar(forzar) {
      var k = 'opsInfSync', ult = Number(sessionStorage.getItem(k) || 0);
      if (!forzar && Date.now() - ult < 10 * 60 * 1000) return Promise.resolve(0);
      sessionStorage.setItem(k, String(Date.now()));
      var claves = Object.keys(CODIGOS), nuevas = [];
      return M.sb().then(function (c) {
        // A) Remisiones con partidas de informe
        var a = c.from('aspel_remisiones').select('empresa,cve_doc,pedido_folio,fecha_doc,cliente_clave,cliente_nombre,su_referencia,partidas').gte('fecha_doc', DESDE).limit(5000).then(function (r) {
          if (r.error) throw r.error;
          (r.data || []).forEach(function (x) {
            (Array.isArray(x.partidas) ? x.partidas : []).forEach(function (p) {
              var cod = lim(p.clave || p.cve_art).toUpperCase(); if (!CODIGOS[cod]) return;
              nuevas.push({ empresa: lim(x.empresa) || EMP, documento: lim(x.cve_doc), tip_doc: 'R', pedido: lim(x.pedido_folio) || null, fecha_doc: String(x.fecha_doc || '').slice(0, 10) || null, cliente_clave: lim(x.cliente_clave) || null, cliente_nombre: lim(x.cliente_nombre) || null, codigo: cod, servicio: lim(p.descripcion) || CODIGOS[cod], tipo_informe: CODIGOS[cod], cantidad: Number(p.cantidad) || null });
            });
          });
        });
        // B) Pedidos con partidas de informe que se facturaron directo (sin remisión)
        var b = c.from('aspel_partidas').select('empresa,cve_doc,cve_art,descripcion,cant').eq('tip_doc', 'P').in('cve_art', claves).limit(5000).then(function (r) {
          if (r.error) throw r.error;
          var pars = r.data || []; if (!pars.length) return;
          var docs = Array.from(new Set(pars.map(function (p) { return lim(p.cve_doc); })));
          var lotes = []; for (var i = 0; i < docs.length; i += 150) lotes.push(docs.slice(i, i + 150));
          return Promise.all(lotes.map(function (l) { return c.from('aspel_documentos').select('empresa,cve_doc,fecha_doc,cve_clpv,status,tip_doc_sig,doc_sig').eq('tip_doc', 'P').in('cve_doc', l); })).then(function (rs) {
            var ped = {}; rs.forEach(function (x) { (x.data || []).forEach(function (d) { ped[lim(d.cve_doc)] = d; }); });
            pars.forEach(function (p) {
              var d = ped[lim(p.cve_doc)]; if (!d || d.tip_doc_sig !== 'F' || !d.doc_sig || String(d.fecha_doc || '') < DESDE) return;
              var cod = lim(p.cve_art).toUpperCase();
              nuevas.push({ empresa: lim(d.empresa) || EMP, documento: lim(d.doc_sig), tip_doc: 'F', pedido: lim(d.cve_doc), fecha_doc: String(d.fecha_doc || '').slice(0, 10), cliente_clave: lim(d.cve_clpv) || null, cliente_nombre: null, codigo: cod, servicio: lim(p.descripcion) || CODIGOS[cod], tipo_informe: CODIGOS[cod], cantidad: Number(p.cant) || null });
            });
          });
        });
        return Promise.all([a, b]).then(function () {
          // una sola solicitud por documento + código
          var vistos = {}; nuevas = nuevas.filter(function (n) { var k2 = n.empresa + '|' + n.documento + '|' + n.codigo; if (vistos[k2]) return false; vistos[k2] = 1; return true; });
          if (!nuevas.length) return 0;
          return c.from('ops_informes').upsert(nuevas, { onConflict: 'empresa,documento,codigo', ignoreDuplicates: true }).select('documento,cliente_nombre,tipo_informe').then(function (r) {
            if (r.error) throw r.error;
            var ins = r.data || [];
            if (ins.length) avisar(ins);
            return ins.length;
          });
        });
      });
    }
    function avisar(ins) {
      var msg = ins.length === 1
        ? 'Falta el informe «' + ins[0].tipo_informe + '» de ' + (ins[0].cliente_nombre || 'un cliente') + ' (remisión ' + ins[0].documento + '). Súbelo en Operaciones › Informes por entregar.'
        : 'Hay ' + ins.length + ' informes nuevos por entregar a clientes. Súbelos en Operaciones › Informes por entregar.';
      AVISAR.forEach(function (para) { M.notificarA(para, msg, { tipo: 'informe_pendiente', modulo: 'Operaciones' }); });
    }

    /* ───── Ligar con la O.S. de Operaciones ───── */
    function ligarOS(filas) {
      var sin = filas.filter(function (f) { return !f.os && f.estatus === 'pendiente'; });
      if (!sin.length || typeof window.opsCbCierres !== 'function') return Promise.resolve();
      return window.opsCbCierres({ desde: DESDE }).then(function (cs) {
        var idx = {};
        (cs || []).forEach(function (c) { (c.remisiones || []).forEach(function (r) { if (r.folio) idx[lim(r.folio)] = c; if (r.factura) idx[lim(r.factura)] = c; if (r.pedido) idx['P' + lim(r.pedido)] = c; }); });
        var cambios = [];
        sin.forEach(function (f) {
          var c = idx[f.documento] || (f.pedido && idx['P' + f.pedido]); if (!c) return;
          var u = { os: c.os || null, folio_id: c.id || null, estacion: c.estacion || null, tecnico: c.tecnico || null };
          Object.assign(f, u); cambios.push({ id: f.id, u: u });
        });
        if (!cambios.length) return;
        return M.sb().then(function (cl) { return Promise.all(cambios.map(function (x) { return cl.from('ops_informes').update(x.u).eq('id', x.id); })); });
      }).catch(function () {});
    }

    function cargar() {
      return M.sb().then(function (c) { return c.from('ops_informes').select('*').order('fecha_doc', { ascending: false }).limit(2000); })
        .then(function (r) { if (r.error) throw r.error; estado.filas = r.data || []; return estado.filas; });
    }

    function guardar(f, cambios, accion, detalle) {
      var h = (f.historial || []).concat([M.historialItem(accion, detalle)]);
      return M.sb().then(function (c) { return c.from('ops_informes').update(Object.assign({}, cambios, { historial: h })).eq('id', f.id); })
        .then(function (r) { if (r.error) throw r.error; Object.assign(f, cambios, { historial: h }); });
    }

    /* ───── Pantalla ───── */
    function abrir(box, ctx) {
      box.innerHTML = M.skeleton(6);
      sincronizar(false).catch(function (e) { console.warn('[informes] sync', e.message || e); })
        .then(cargar)
        .then(function (filas) { pintar(box, ctx); return ligarOS(filas).then(function () { pintar(box, ctx); }); })
        .catch(function (e) {
          var m = (e && e.message) || String(e);
          box.innerHTML = /ops_informes/.test(m) && /schema cache|does not exist/.test(m)
            ? '<div class="tcm-err"><b>Falta crear la tabla</b>Corre una vez el archivo <b>ops_informes.sql</b> en el editor SQL de Supabase y recarga.</div>'
            : M.errorHTML(e);
        });
    }

    function filtradas() {
      var q = M.norm(estado.q);
      return estado.filas.filter(function (f) {
        if (estado.vista !== 'todos' && f.estatus !== estado.vista) return false;
        if (!q) return true;
        return M.norm([f.documento, f.pedido, f.cliente_nombre, f.codigo, f.servicio, f.tipo_informe, f.os, f.estacion, f.tecnico].join(' ')).indexOf(q) >= 0;
      });
    }

    function pintar(box, ctx) {
      var n = { pendiente: 0, entregado: 0, no_aplica: 0 };
      estado.filas.forEach(function (f) { n[f.estatus] = (n[f.estatus] || 0) + 1; });
      if (ctx && ctx.contador) ctx.contador('ops-informes', n.pendiente);
      var lista = filtradas(), tot = lista.length, pags = Math.max(1, Math.ceil(tot / POR_PAG));
      if (estado.pag >= pags) estado.pag = pags - 1;
      var pag = lista.slice(estado.pag * POR_PAG, (estado.pag + 1) * POR_PAG);
      var tabs = [['pendiente', 'Falta informe', n.pendiente], ['entregado', 'Informes listos', n.entregado], ['no_aplica', 'No aplica', n.no_aplica], ['todos', 'Todos', estado.filas.length]];
      box.innerHTML =
        '<div class="tcm-hd"><div><h3 style="margin:0">Informes por entregar al cliente</h3>' +
        '<p class="tcm-muted" style="margin:4px 0 0">Cuando en Aspel se remisiona un servicio que lleva informe (hermeticidad, integridad mecánica, limpieza de tanque, calibraciones, dictámenes), aparece aquí solo. ' +
        'El servicio queda <b>«Cerrado – falta informe»</b> hasta que alguien sube el PDF con el botón <b>Subir informe</b>.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-sync title="Buscar en Aspel remisiones nuevas con servicios que llevan informe">' + M.svg('M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15', 14) + 'Buscar en Aspel</button></div></div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:12px 0">' + tabs.map(function (t) {
          return '<button type="button" class="tcm-b' + (estado.vista === t[0] ? ' pri' : '') + '" data-vista="' + t[0] + '">' + esc(t[1]) + ' <b style="margin-left:4px">' + t[2] + '</b></button>';
        }).join('') + '<input class="tcm-in" data-q placeholder="Buscar cliente, remisión, O.S., estación, técnico…" value="' + esc(estado.q) + '" style="flex:1;min-width:220px"></div>' +
        (pag.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Remisión</th><th>Cliente</th><th>Informe</th><th>O.S. / Estación</th><th>Estatus</th><th></th></tr></thead><tbody>' + pag.map(fila).join('') + '</tbody></table></div>'
          : M.vacio(estado.vista === 'pendiente' ? 'No falta ningún informe' : 'Nada por aquí', estado.vista === 'pendiente' ? 'Todos los servicios remisionados que llevan informe ya tienen su PDF.' : 'Cambia de pestaña o de búsqueda.')) +
        (pags > 1 ? '<div style="display:flex;gap:6px;align-items:center;justify-content:flex-end;margin-top:10px"><button type="button" class="tcm-b" data-pag="-1"' + (estado.pag ? '' : ' disabled') + '>Anterior</button><span class="tcm-muted">Página ' + (estado.pag + 1) + ' de ' + pags + ' · ' + tot + ' informes</span><button type="button" class="tcm-b" data-pag="1"' + (estado.pag < pags - 1 ? '' : ' disabled') + '>Siguiente</button></div>' : '');

      box.querySelectorAll('[data-vista]').forEach(function (b) { b.onclick = function () { estado.vista = b.getAttribute('data-vista'); estado.pag = 0; pintar(box, ctx); }; });
      box.querySelectorAll('[data-pag]').forEach(function (b) { b.onclick = function () { estado.pag += Number(b.getAttribute('data-pag')); pintar(box, ctx); }; });
      var qi = box.querySelector('[data-q]'); qi.oninput = function () { estado.q = qi.value; estado.pag = 0; clearTimeout(qi._t); qi._t = setTimeout(function () { pintar(box, ctx); var x = box.querySelector('[data-q]'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 250); };
      box.querySelector('[data-sync]').onclick = function () { var b = this; b.disabled = true; b.textContent = 'Buscando…'; sincronizar(true).then(function (k) { return cargar().then(function (f) { return ligarOS(f); }).then(function () { pintar(box, ctx); if (k) alert('Se agregaron ' + k + ' informes nuevos por entregar.'); }); }).catch(function (e) { b.disabled = false; alert((e && e.message) || e); }); };
      box.querySelectorAll('[data-subir]').forEach(function (b) { b.onclick = function () { subir(porId(b.getAttribute('data-subir')), box, ctx); }; });
      box.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { abrirInf(porId(b.getAttribute('data-ver'))); }; });
      box.querySelectorAll('[data-na]').forEach(function (b) { b.onclick = function () { noAplica(porId(b.getAttribute('data-na')), box, ctx); }; });
      box.querySelectorAll('[data-os]').forEach(function (b) { b.onclick = function () { editarOS(porId(b.getAttribute('data-os')), box, ctx); }; });
    }
    function porId(id) { return estado.filas.find(function (f) { return f.id === id; }); }
    // El PDF puede venir de la oficina (finanzas-docs) o de la app de técnicos (ops-evidencias)
    function abrirInf(f) {
      var a = f && f.archivo; if (!a || !a.path) return;
      if (!a.bucket || a.bucket === 'finanzas-docs') return M.abrirArchivo(a.path);
      var w = window.open('', '_blank');
      M.sb().then(function (c) { return c.storage.from(a.bucket).createSignedUrl(a.path, 600); }).then(function (r) {
        if (r.error) throw r.error; if (w) w.location = r.data.signedUrl; else window.open(r.data.signedUrl, '_blank');
      }).catch(function (e) { if (w) w.close(); alert('No pude abrir el informe: ' + ((e && e.message) || e)); });
    }

    function fila(f) {
      var s = ST[f.estatus] || ST.pendiente;
      var dias = f.estatus === 'pendiente' && f.fecha_doc ? M.diasEntre(f.fecha_doc) : null;
      return '<tr><td><b style="font-family:monospace">' + esc(f.documento) + '</b><small style="display:block;color:#64748B">' + (f.tip_doc === 'F' ? 'Factura' : 'Remisión') + ' · ' + M.fecha(f.fecha_doc) + (f.pedido ? ' · Pedido ' + esc(f.pedido) : '') + '</small></td>' +
        '<td>' + esc(f.cliente_nombre || ('Cliente ' + (f.cliente_clave || '—'))) + '</td>' +
        '<td><b>' + esc(f.tipo_informe || f.servicio) + '</b><small style="display:block;color:#64748B">' + esc(f.codigo) + (f.cantidad > 1 ? ' · ' + f.cantidad + ' piezas' : '') + '</small></td>' +
        '<td>' + (f.os ? '<b>O.S. ' + esc(f.os) + '</b>' : '<span class="tcm-muted">Sin O.S. ligada</span>') + (f.estacion ? '<small style="display:block;color:#64748B">' + esc(f.estacion) + '</small>' : '') + (f.tecnico ? '<small style="display:block;color:#64748B">' + esc(f.tecnico) + '</small>' : '') +
        ' <button type="button" class="tcm-ib" data-os="' + esc(f.id) + '" title="Escribir o corregir la O.S. y la estación">' + M.svg(M.IC.edit, 13) + '</button></td>' +
        '<td><span title="' + esc(s.tip) + '">' + M.badge(s.t, s.tono) + '</span>' + (dias != null && dias > 7 ? '<small style="display:block;color:#B91C1C;margin-top:3px">' + dias + ' días esperando</small>' : '') +
        (f.estatus === 'no_aplica' && f.notas ? '<small style="display:block;color:#64748B">' + esc(f.notas) + '</small>' : '') + '</td>' +
        '<td class="tcm-ac" style="white-space:nowrap">' +
        (f.archivo && f.archivo.path ? '<button type="button" class="tcm-b" data-ver="' + esc(f.id) + '" title="Abrir el PDF del informe">Ver informe</button> ' : '') +
        '<button type="button" class="tcm-b' + (f.estatus === 'pendiente' ? ' pri' : '') + '" data-subir="' + esc(f.id) + '" title="Subir el PDF del informe para el cliente">' + (f.archivo ? 'Cambiar PDF' : 'Subir informe') + '</button>' +
        (f.estatus === 'pendiente' ? ' <button type="button" class="tcm-ib" data-na="' + esc(f.id) + '" title="Este documento no lleva informe">' + M.svg(M.IC.no, 13) + '</button>' : '') +
        '</td></tr>';
    }

    function subir(f, box, ctx) {
      if (!f) return;
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
      inp.onchange = function () {
        var file = inp.files && inp.files[0]; if (!file) return;
        if (!/pdf$/i.test(file.type) && !/\.pdf$/i.test(file.name)) { alert('El informe debe ser PDF.'); return; }
        var u = M.usuario();
        M.subir(file, 'informes/' + f.documento).then(function (a) {
          return guardar(f, { archivo: a, estatus: 'entregado', subido_por: u.correo, subido_en: new Date().toISOString() }, 'Subió el informe', file.name);
        }).then(function () { pintar(box, ctx); }).catch(function (e) { alert('No se pudo subir: ' + ((e && e.message) || e)); });
      };
      inp.click();
    }
    function noAplica(f, box, ctx) {
      if (!f) return;
      var m = prompt('¿Por qué este documento no lleva informe? (ej. el informe va en otra remisión, el cliente no lo pidió)', '');
      if (!m || !m.trim()) return;
      guardar(f, { estatus: 'no_aplica', notas: m.trim() }, 'Marcó «No aplica»', m.trim()).then(function () { pintar(box, ctx); }).catch(function (e) { alert((e && e.message) || e); });
    }
    function editarOS(f, box, ctx) {
      if (!f) return;
      var ov = M.modal('O.S. de la remisión ' + f.documento,
        '<label class="tcm-lb">Orden de servicio<input class="tcm-in" data-v="os" value="' + esc(f.os || '') + '" placeholder="Ej. 4911"></label>' +
        '<label class="tcm-lb">Estación<input class="tcm-in" data-v="estacion" value="' + esc(f.estacion || '') + '"></label>' +
        '<label class="tcm-lb">Técnico<input class="tcm-in" data-v="tecnico" value="' + esc(f.tecnico || '') + '"></label>',
        '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-g>Guardar</button>', 480);
      ov.querySelector('[data-g]').onclick = function () {
        var c = {}; ov.querySelectorAll('[data-v]').forEach(function (i) { c[i.getAttribute('data-v')] = i.value.trim() || null; });
        guardar(f, c, 'Editó la O.S.', [c.os, c.estacion, c.tecnico].filter(Boolean).join(' · ')).then(function () { ov.remove(); pintar(box, ctx); }).catch(function (e) { alert((e && e.message) || e); });
      };
    }

    window.opsInformes = {
      codigos: CODIGOS,
      sincronizar: sincronizar,
      de: function (docs) {
        docs = (docs || []).map(lim).filter(Boolean); if (!docs.length) return Promise.resolve([]);
        return M.sb().then(function (c) { return c.from('ops_informes').select('*').in('documento', docs); }).then(function (r) { return r.error ? [] : (r.data || []); }).catch(function () { return []; });
      },
      abrirArchivo: abrirInf
    };

    window.tcRegistrarModulo({
      id: 'ops-informes', titulo: 'Informes por entregar', orden: 20,
      icono: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15h6M9 11h3',
      ayuda: 'Informes (hermeticidad, integridad mecánica, calibraciones…) que faltan de subir para el cliente',
      areas: ['Operaciones'],
      abrir: abrir,
      contar: function () { return sincronizar(false).catch(function () {}).then(function () { return M.sb(); }).then(function (c) { return c.from('ops_informes').select('id', { count: 'exact', head: true }).eq('estatus', 'pendiente'); }).then(function (r) { return r.count || 0; }).catch(function () { return 0; }); }
    });
  }
  iniciar();
})();
