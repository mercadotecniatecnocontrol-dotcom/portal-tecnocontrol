/* ══════════════════════════════════════════════════════════════════════
   compras-importacion.js — Expediente de importación (Compras, 17-dic-2026)
   Pestaña registrada en modulos-area.js (Compras; consulta en Egresos y
   Contabilidad). Un expediente por compra de importación con TODO junto:
   cotización, factura comercial, pedimento con sus contribuciones (DTA, IGI,
   IVA, PRV…), facturas del agente aduanal, fletes, seguros y especialistas,
   cada una con su información fiscal.
   Al vincular la requisición, el expediente JALA SOLO (sin volver a subir)
   lo que ya existe en el portal: la requisición y sus partidas, cotizaciones,
   fotos, archivos de la solicitud de cotización, facturas de proveedor de
   Egresos y cargos de tarjeta relacionados. Tabla: cp_importaciones.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__cpImpCargado) return; window.__cpImpCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var ESTADOS = ['Cotización', 'Pedido al proveedor', 'En tránsito', 'En aduana', 'Liberado', 'Recibido en almacén', 'Cerrado', 'Cancelado'];
    var TONO = { 'Cotización': 'gris', 'Pedido al proveedor': 'info', 'En tránsito': 'info', 'En aduana': 'warn', 'Liberado': 'navy', 'Recibido en almacén': 'ok', 'Cerrado': 'ok', 'Cancelado': 'bad' };
    var TIPOS_DOC = ['Cotización', 'Orden de compra', 'Factura comercial', 'Packing list', 'Guía / BL / carta porte', 'Pedimento', 'Comprobante de pago de contribuciones', 'Factura agente aduanal', 'Cuenta de gastos del agente', 'Flete internacional', 'Flete nacional', 'Seguro', 'Especialista / certificación / NOM', 'Otro'];
    var OBLIG = ['Cotización', 'Factura comercial', 'Pedimento', 'Comprobante de pago de contribuciones', 'Factura agente aduanal'];
    var COSTO = ['Factura comercial', 'Factura agente aduanal', 'Cuenta de gastos del agente', 'Flete internacional', 'Flete nacional', 'Seguro', 'Especialista / certificación / NOM'];
    var CONTRIB = [['dta', 'DTA'], ['igi', 'IGI (arancel)'], ['iva', 'IVA de importación'], ['prv', 'PRV (prevalidación)'], ['ieps', 'IEPS'], ['cc', 'Cuotas compensatorias'], ['otros', 'Otros']];
    var EMPRESAS = ['HEDMA Tecnocontrol', 'VH Verificación de Hidrocarburos', 'JOMAR Verificaciones', 'Desarrollos y Construcciones Tecno-Control'];
    var S = { lista: null, err: null, tab: 'abiertos', q: '' };

    function cargar() {
      return M.sb().then(function (c) { return c.from('cp_importaciones').select('*').order('creado_en', { ascending: false }).limit(1000); })
        .then(function (r) { if (r.error) throw r.error; S.lista = r.data || []; S.err = null; }).catch(function (e) { S.err = e; S.lista = []; });
    }
    function mxn(d) { var tc = Number(d.tipo_cambio || 0) || 1; return d.moneda && d.moneda !== 'MXN' ? Number(d.importe || 0) * tc : Number(d.importe || 0); }
    function totales(x) {
      var docs = x.documentos || [];
      var merc = docs.filter(function (d) { return d.tipo === 'Factura comercial'; }).reduce(function (t, d) { return t + mxn(d); }, 0);
      var gastos = docs.filter(function (d) { return COSTO.indexOf(d.tipo) >= 0 && d.tipo !== 'Factura comercial'; }).reduce(function (t, d) { return t + mxn(d); }, 0);
      var c = x.contribuciones || {}, contrib = CONTRIB.reduce(function (t, k) { return t + (k[0] === 'iva' ? 0 : Number(c[k[0]] || 0)); }, 0);
      var total = merc + gastos + contrib;
      var faltan = OBLIG.filter(function (t) { return !docs.some(function (d) { return d.tipo === t; }); });
      return { merc: merc, gastos: gastos, contrib: contrib, iva: Number(c.iva || 0), total: total, factor: merc ? total / merc : null, faltan: faltan, pct: Math.round((OBLIG.length - faltan.length) / OBLIG.length * 100) };
    }

    function pintar(el, ctx) {
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      var L = S.lista || [], q = M.norm(S.q);
      var ab = L.filter(function (x) { return ['Cerrado', 'Cancelado'].indexOf(x.estado) < 0; });
      var base = S.tab === 'abiertos' ? ab : S.tab === 'aduana' ? L.filter(function (x) { return x.estado === 'En aduana' || x.estado === 'En tránsito'; }) : S.tab === 'incompletos' ? L.filter(function (x) { return x.estado !== 'Cancelado' && totales(x).faltan.length; }) : L;
      var l = base.filter(function (x) { return !q || M.norm([x.folio, x.proveedor, x.pais, x.requisicion_folio, x.oc_folio, x.pedimento, x.agente_aduanal, x.descripcion].join(' ')).indexOf(q) >= 0; });
      var tabs = [['abiertos', 'Abiertos', ab.length], ['aduana', 'En tránsito / aduana', L.filter(function (x) { return x.estado === 'En aduana' || x.estado === 'En tránsito'; }).length], ['incompletos', 'Expediente incompleto', L.filter(function (x) { return x.estado !== 'Cancelado' && totales(x).faltan.length; }).length], ['todos', 'Todos', L.length]];
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Importaciones · expediente completo</h3><p>Cada compra de importación con su cotización, pedimento, impuestos, factura comercial y facturas del agente, fletes y especialistas. Al vincular la requisición se traen solos los documentos que ya están en el portal.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button><button type="button" class="tcm-b pri" data-nuevo>' + svg(IC.mas) + 'Nuevo expediente</button></div></div>' +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:260px" placeholder="Buscar folio, proveedor, pedimento, requisición…" value="' + esc(S.q) + '" data-q></div>' +
        (l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Folio</th><th>Proveedor</th><th>Requisición / OC</th><th>Pedimento</th><th class="r">Costo aterrizado</th><th>Expediente</th><th>Estado</th><th></th></tr></thead><tbody>' + l.map(function (x) {
          var t = totales(x);
          return '<tr><td><b style="font-family:monospace;color:#1D2E73">' + esc(x.folio) + '</b><small>' + M.fecha(x.creado_en) + '</small></td><td><b>' + esc(x.proveedor || '—') + '</b><small>' + esc([x.pais, x.incoterm].filter(Boolean).join(' · ')) + '</small></td>' +
            '<td>' + esc(x.requisicion_folio || '—') + '<small>' + esc(x.oc_folio || '') + '</small></td><td>' + esc(x.pedimento || '—') + '<small>' + esc(x.aduana || '') + '</small></td>' +
            '<td class="r"><b>' + M.money(t.total) + '</b>' + (t.factor ? '<small>Factor ' + t.factor.toFixed(3) + '</small>' : '') + '</td>' +
            '<td>' + M.badge(t.pct + '% completo', t.pct === 100 ? 'ok' : t.pct >= 60 ? 'warn' : 'bad') + (t.faltan.length ? '<small>Falta: ' + esc(t.faltan.join(', ')) + '</small>' : '') + '</td>' +
            '<td>' + M.badge(x.estado || 'Cotización', TONO[x.estado]) + '</td><td class="tcm-ac"><button type="button" class="tcm-ib" title="Abrir expediente" data-ver="' + x.id + '">' + svg(IC.ver, 15) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : M.vacio('Sin expedientes', 'Crea un expediente por cada compra de importación.'));
      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); pintar(el, ctx); }; });
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { S.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { pintar(el, ctx); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelector('[data-nuevo]').onclick = function () { expediente(null, el, ctx); };
      el.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { expediente(b.getAttribute('data-ver'), el, ctx); }; });
      el.querySelector('[data-csv]').onclick = function () {
        M.csv('importaciones', [['Folio', 'Empresa', 'Proveedor', 'País', 'Incoterm', 'Requisición', 'OC', 'Pedimento', 'Aduana', 'Agente aduanal', 'Fecha pedimento', 'Tipo de cambio', 'Mercancía MXN', 'Gastos MXN', 'Contribuciones (sin IVA)', 'IVA importación', 'Costo aterrizado', 'Factor', 'Estado', 'Faltan']].concat(l.map(function (x) {
          var t = totales(x); return [x.folio, x.empresa, x.proveedor, x.pais, x.incoterm, x.requisicion_folio, x.oc_folio, x.pedimento, x.aduana, x.agente_aduanal, x.fecha_pedimento, x.tipo_cambio, t.merc.toFixed(2), t.gastos.toFixed(2), t.contrib.toFixed(2), t.iva.toFixed(2), t.total.toFixed(2), t.factor ? t.factor.toFixed(4) : '', x.estado, t.faltan.join(' / ')];
        })));
      };
    }

    /* Documentos que ya existen en el portal ligados a la requisición */
    function jalarVinculados(folio) {
      if (!folio) return Promise.resolve({ req: null, items: [] });
      return M.sb().then(function (c) {
        return c.from('compras_requisiciones').select('*').or('folio.eq.' + folio + ',oc_folio.eq.' + folio).limit(1).then(function (r) {
          var req = r.data && r.data[0];
          var out = { req: req || null, items: [] };
          var tareas = [];
          if (req) {
            tareas.push(c.from('compras_requisicion_cotizaciones').select('id,proveedor,monto,creada_en,archivo_base64').eq('requisicion_id', req.id).then(function (q) { (q.data || []).forEach(function (z) { out.items.push({ tipo: 'Cotización', fuente: 'Compras · requisición ' + (req.folio || ''), nombre: (z.proveedor || 'Cotización') + ' · ' + M.money(z.monto), fecha: z.creada_en, data: z.archivo_base64 || null }); }); }));
            tareas.push(c.from('compras_requisicion_fotos').select('id,src,origen,creado_en').eq('requisicion_id', req.id).then(function (q) { (q.data || []).forEach(function (z, i) { out.items.push({ tipo: 'Foto de la requisición', fuente: 'Compras · ' + (z.origen || 'requisición'), nombre: 'Foto ' + (i + 1), fecha: z.creado_en, data: z.src }); }); }));
            tareas.push(c.from('compras_solicitudes').select('id,folio').eq('requisicion_folio', req.folio).then(function (q) {
              var ids = (q.data || []).map(function (s) { return s.id; }); if (!ids.length) return;
              return c.from('compras_solicitud_archivos').select('id,nombre,tipo,mime,data,creado_en,solicitud_id').in('solicitud_id', ids).then(function (a) { (a.data || []).forEach(function (z) { out.items.push({ tipo: z.tipo === 'foto' ? 'Foto de la solicitud de cotización' : 'Archivo de la solicitud de cotización', fuente: 'Compras · solicitud de cotización', nombre: z.nombre || 'Archivo', fecha: z.creado_en, data: z.data }); }); });
            }));
          }
          tareas.push(c.from('egr_facturas_proveedor').select('*').eq('requisicion_folio', folio).then(function (q) { (q.data || []).forEach(function (z) { out.items.push({ tipo: 'Factura de proveedor (Egresos)', fuente: 'Egresos', nombre: (z.proveedor || '') + ' · ' + (z.folio || '') + ' · ' + M.money(z.importe), fecha: z.fecha, uuid: z.uuid, adjuntos: z.adjuntos, estado: z.estado }); }); }));
          tareas.push(c.from('egr_tarjeta_movs').select('*').eq('requisicion_folio', folio).then(function (q) { (q.data || []).forEach(function (z) { out.items.push({ tipo: 'Cargo con tarjeta', fuente: 'Egresos · ' + (z.tarjeta || ''), nombre: (z.descripcion || '') + ' · ' + M.money(z.importe), fecha: z.fecha, uuid: z.factura_uuid, adjuntos: z.adjuntos, estado: z.estado }); }); }));
          return Promise.all(tareas.map(function (t) { return Promise.resolve(t).catch(function (e) { console.warn('[importación] vínculo:', e.message || e); }); })).then(function () { return out; });
        });
      });
    }
    window.__cpImpVerData = function (i) {
      var it = (window.__cpImpVinc || [])[i]; if (!it || !it.data) return;
      var w = window.open(''); if (!w) return;
      if (/^data:image/.test(it.data)) w.document.write('<img src="' + it.data + '" style="max-width:100%">'); else w.location = /^data:/.test(it.data) ? it.data : 'data:application/pdf;base64,' + it.data;
    };

    function expediente(id, el, ctx) {
      var x = id ? JSON.parse(JSON.stringify((S.lista || []).find(function (z) { return String(z.id) === String(id); }) || {})) : { estado: 'Cotización', moneda: 'USD', empresa: EMPRESAS[0], documentos: [], contribuciones: {} };
      x.documentos = x.documentos || []; x.contribuciones = x.contribuciones || {};
      var inp = function (k, t, tipo, ph) { return '<label class="tcm-lb">' + t + '<input class="tcm-in" data-c="' + k + '" type="' + (tipo || 'text') + '" value="' + esc(x[k] == null ? '' : x[k]) + '" placeholder="' + esc(ph || '') + '"' + (tipo === 'number' ? ' step="0.0001"' : '') + '></label>'; };
      var sel = function (k, t, ops) { return '<label class="tcm-lb">' + t + '<select class="tcm-se" data-c="' + k + '">' + ops.map(function (o) { return '<option' + (x[k] === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></label>'; };
      var cuerpo = '<div id="ix-res"></div>' +
        '<div class="tcm-sec" style="margin-top:0">Datos generales</div><div class="tcm-grid">' + sel('empresa', 'Empresa que importa', EMPRESAS) + inp('proveedor', 'Proveedor extranjero') + inp('pais', 'País de origen') + inp('incoterm', 'Incoterm', 'text', 'EXW, FOB, CIF, DAP…') + sel('estado', 'Estado', ESTADOS) + inp('descripcion', 'Mercancía', 'text', 'Ej. Dispensarios Wayne Helix') + '</div>' +
        '<div class="tcm-sec">Requisición y orden de compra del portal</div><div class="tcm-grid" style="align-items:end">' + inp('requisicion_folio', 'Folio de requisición', 'text', 'Ej. RC-0081') + inp('oc_folio', 'Folio de OC') + '<div style="margin-bottom:8px"><button type="button" class="tcm-b" data-jalar>' + svg(IC.link) + 'Traer documentos del portal</button></div></div><div id="ix-vinc" class="tcm-muted">Escribe el folio y presiona “Traer documentos del portal”.</div>' +
        '<div class="tcm-sec">Pedimento y contribuciones</div><div class="tcm-grid">' + inp('pedimento', 'Número de pedimento', 'text', '26 16 3456 6001234') + inp('clave_pedimento', 'Clave', 'text', 'A1') + inp('aduana', 'Aduana', 'text', 'Ciudad Juárez') + inp('agente_aduanal', 'Agente aduanal') + inp('fecha_pedimento', 'Fecha de pago', 'date') + inp('tipo_cambio', 'Tipo de cambio del pedimento', 'number') + inp('valor_aduana', 'Valor en aduana (MXN)', 'number') + '</div>' +
        '<div class="tcm-grid">' + CONTRIB.map(function (k) { return '<label class="tcm-lb">' + k[1] + '<input class="tcm-in" type="number" step="0.01" data-ct="' + k[0] + '" value="' + esc(x.contribuciones[k[0]] == null ? '' : x.contribuciones[k[0]]) + '"></label>'; }).join('') + '</div>' +
        '<div class="tcm-sec">Documentos del expediente</div><div id="ix-docs"></div>' +
        '<div style="border:1px dashed #CBD5E1;border-radius:12px;padding:12px;margin-top:10px"><b style="font-size:12.5px">Agregar documento</b><div class="tcm-grid" style="margin-top:8px"><label class="tcm-lb">Tipo<select class="tcm-se" id="dn-tipo">' + TIPOS_DOC.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></label><label class="tcm-lb">Emisor<input class="tcm-in" id="dn-em"></label><label class="tcm-lb">RFC / Tax ID<input class="tcm-in" id="dn-rfc"></label><label class="tcm-lb">Folio<input class="tcm-in" id="dn-fol"></label><label class="tcm-lb">UUID (si es CFDI)<input class="tcm-in" id="dn-uuid"></label><label class="tcm-lb">Fecha<input class="tcm-in" type="date" id="dn-f"></label><label class="tcm-lb">Moneda<select class="tcm-se" id="dn-mon"><option>MXN</option><option>USD</option><option>EUR</option></select></label><label class="tcm-lb">Importe<input class="tcm-in" type="number" step="0.01" id="dn-imp"></label><label class="tcm-lb">Tipo de cambio<input class="tcm-in" type="number" step="0.0001" id="dn-tc"></label></div>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input type="file" id="dn-a" multiple class="tcm-in" style="padding:5px;flex:1;min-width:220px"><button type="button" class="tcm-b pri" data-adddoc>' + svg(IC.mas) + 'Agregar</button></div><div class="tcm-muted" style="margin-top:6px">Si subes el XML del CFDI, leo solo el emisor, RFC, folio, UUID, fecha, moneda e importe.</div></div>' +
        '<label class="tcm-lb" style="margin-top:12px">Notas<textarea class="tcm-ta" data-c="notas">' + esc(x.notas || '') + '</textarea></label>' +
        (id ? '<div class="tcm-sec">Historial</div>' + M.historialHTML(x.historial) : '');
      var ov = M.modal(id ? 'Expediente ' + x.folio : 'Nuevo expediente de importación', cuerpo, '<button type="button" class="tcm-b" data-x>Cerrar</button><button type="button" class="tcm-b pri" data-ok>' + svg(IC.ok) + 'Guardar expediente</button>', 960);
      var nuevosDocs = [];
      function leerForm() { ov.querySelectorAll('[data-c]').forEach(function (i) { var v = i.value.trim(); x[i.getAttribute('data-c')] = i.type === 'number' ? (v === '' ? null : Number(v)) : (v || null); }); ov.querySelectorAll('[data-ct]').forEach(function (i) { x.contribuciones[i.getAttribute('data-ct')] = i.value === '' ? null : Number(i.value); }); }
      function pintarDocs() {
        leerForm(); var t = totales(x);
        ov.querySelector('#ix-res').innerHTML = '<div class="tcm-kpis"><div class="tcm-kpi"><small>Mercancía (MXN)</small><b>' + M.money(t.merc) + '</b><span>Facturas comerciales</span></div><div class="tcm-kpi"><small>Gastos de importación</small><b>' + M.money(t.gastos) + '</b><span>Agente, fletes, seguros…</span></div><div class="tcm-kpi"><small>Contribuciones</small><b>' + M.money(t.contrib) + '</b><span>Sin IVA (' + M.money(t.iva) + ' acreditable)</span></div><div class="tcm-kpi"><small>Costo aterrizado</small><b>' + M.money(t.total) + '</b><span>' + (t.factor ? 'Factor ' + t.factor.toFixed(3) + ' sobre la mercancía' : 'Falta factura comercial') + '</span></div></div>' +
          (t.faltan.length ? '<div class="tcm-note">Para que el expediente esté completo falta: <b>' + esc(t.faltan.join(', ')) + '</b>.</div>' : '<div class="tcm-note" style="background:#F0FDF4;border-color:#BBF7D0;color:#166534">Expediente completo.</div>');
        ov.querySelector('#ix-docs').innerHTML = x.documentos.length ? '<div class="tcm-tw"><table class="tcm-tb" data-ui-nopage><thead><tr><th>Tipo</th><th>Emisor</th><th>Folio / UUID</th><th>Fecha</th><th class="r">Importe</th><th class="r">MXN</th><th>Archivos</th><th></th></tr></thead><tbody>' + x.documentos.map(function (d, i) {
          return '<tr><td><b>' + esc(d.tipo) + '</b></td><td>' + esc(d.emisor || '') + '<small>' + esc(d.rfc || '') + '</small></td><td>' + esc(d.folio || '') + '<small>' + esc(d.uuid || '') + '</small></td><td>' + M.fecha(d.fecha) + '</td><td class="r">' + (d.importe ? Number(d.importe).toLocaleString('es-MX', { minimumFractionDigits: 2 }) + ' ' + esc(d.moneda || '') : '—') + '</td><td class="r">' + M.money(mxn(d)) + '</td><td>' + M.adjuntosHTML(d.archivos) + '</td><td class="tcm-ac"><button type="button" class="tcm-ib" title="Quitar del expediente" data-del="' + i + '">' + svg(IC.no, 14) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="tcm-muted">Aún no hay documentos propios del expediente.</div>';
        ov.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { if (!confirm('¿Quitar este documento del expediente?')) return; var d = x.documentos.splice(Number(b.getAttribute('data-del')), 1)[0]; x.historial = (x.historial || []).concat([M.historialItem('Documento quitado', d.tipo + ' ' + (d.folio || ''))]); pintarDocs(); }; });
      }
      pintarDocs();
      ov.querySelectorAll('[data-ct],[data-c="tipo_cambio"]').forEach(function (i) { i.addEventListener('change', pintarDocs); });
      // Lectura de XML CFDI para llenar los campos
      ov.querySelector('#dn-a').onchange = function () {
        var xml = Array.from(this.files || []).find(function (f) { return /\.xml$/i.test(f.name); }); if (!xml) return;
        xml.text().then(function (t) {
          var d = new DOMParser().parseFromString(t, 'text/xml'), cpt = d.getElementsByTagNameNS('*', 'Comprobante')[0], em = d.getElementsByTagNameNS('*', 'Emisor')[0], tfd = d.getElementsByTagNameNS('*', 'TimbreFiscalDigital')[0];
          if (!cpt) return; var s = function (id, v) { if (v) ov.querySelector(id).value = v; };
          s('#dn-em', em && em.getAttribute('Nombre')); s('#dn-rfc', em && em.getAttribute('Rfc')); s('#dn-fol', [cpt.getAttribute('Serie'), cpt.getAttribute('Folio')].filter(Boolean).join('-')); s('#dn-uuid', tfd && tfd.getAttribute('UUID'));
          s('#dn-f', (cpt.getAttribute('Fecha') || '').slice(0, 10)); s('#dn-mon', cpt.getAttribute('Moneda') === 'XXX' ? 'MXN' : cpt.getAttribute('Moneda')); s('#dn-imp', cpt.getAttribute('Total')); s('#dn-tc', cpt.getAttribute('TipoCambio'));
        }).catch(function () {});
      };
      ov.querySelector('[data-adddoc]').onclick = function () {
        var g = function (s) { return (ov.querySelector(s).value || '').trim(); }, files = Array.from(ov.querySelector('#dn-a').files || []);
        if (!files.length && !g('#dn-fol') && !g('#dn-imp')) { alert('Adjunta el archivo o escribe al menos folio e importe.'); return; }
        var b = this; b.disabled = true; b.textContent = 'Subiendo…';
        Promise.all(files.map(function (f) { return M.subir(f, 'importaciones'); })).then(function (arch) {
          var d = { tipo: g('#dn-tipo'), emisor: g('#dn-em') || null, rfc: g('#dn-rfc') || null, folio: g('#dn-fol') || null, uuid: g('#dn-uuid') || null, fecha: g('#dn-f') || null, moneda: g('#dn-mon'), importe: Number(g('#dn-imp')) || 0, tipo_cambio: Number(g('#dn-tc')) || (g('#dn-mon') !== 'MXN' ? Number(x.tipo_cambio) || null : null), archivos: arch, subido_por: M.usuario().correo, fecha_alta: new Date().toISOString() };
          if (d.uuid && x.documentos.some(function (z) { return z.uuid && M.norm(z.uuid) === M.norm(d.uuid); })) { alert('Ese UUID ya está en el expediente.'); return; }
          x.documentos.push(d); nuevosDocs.push(d.tipo + ' ' + (d.folio || ''));
          ['#dn-em', '#dn-rfc', '#dn-fol', '#dn-uuid', '#dn-f', '#dn-imp', '#dn-tc', '#dn-a'].forEach(function (s) { ov.querySelector(s).value = ''; });
          pintarDocs();
        }).catch(function (e) { alert('No se subió: ' + (e.message || e)); }).finally(function () { b.disabled = false; b.innerHTML = svg(IC.mas) + 'Agregar'; });
      };
      function jalar() {
        var f = (ov.querySelector('[data-c="requisicion_folio"]').value || ov.querySelector('[data-c="oc_folio"]').value || '').trim(), box = ov.querySelector('#ix-vinc');
        if (!f) { box.textContent = 'Escribe el folio de la requisición u OC.'; return; }
        box.innerHTML = M.skeleton(2);
        jalarVinculados(f).then(function (v) {
          window.__cpImpVinc = v.items;
          if (v.req) { var s = function (k, val) { var i = ov.querySelector('[data-c="' + k + '"]'); if (i && !i.value && val) i.value = val; }; s('oc_folio', v.req.oc_folio); s('descripcion', (v.req.items || []).map(function (it) { return it.descripcion || it.nombre || ''; }).filter(Boolean).slice(0, 3).join(', ')); }
          box.innerHTML = (v.req ? '<div class="tcm-dl" style="margin-bottom:8px"><div><small>Requisición</small><span>' + esc(v.req.folio || '') + '</span></div><div><small>Pidió</small><span>' + esc(v.req.solicitante || '') + ' · ' + esc(v.req.departamento || '') + '</span></div><div><small>Estatus</small><span>' + esc(v.req.estatus || '') + '</span></div><div><small>OC</small><span>' + esc(v.req.oc_folio || '—') + '</span></div></div>' +
            ((v.req.items || []).length ? '<div class="tcm-muted" style="margin-bottom:8px">Partidas: ' + esc((v.req.items || []).map(function (it) { return (it.cantidad || '') + ' ' + (it.descripcion || it.nombre || ''); }).join(' · ')) + '</div>' : '') : '<div class="tcm-muted" style="margin-bottom:8px">No encontré esa requisición en Compras; muestro lo que hay en Egresos con ese folio.</div>') +
            (v.items.length ? '<div class="tcm-tw"><table class="tcm-tb" data-ui-nopage><thead><tr><th>Documento</th><th>De dónde viene</th><th>Fecha</th><th>Ver</th></tr></thead><tbody>' + v.items.map(function (it, i) { return '<tr><td><b>' + esc(it.tipo) + '</b><small>' + esc(it.nombre) + (it.uuid ? ' · UUID ' + esc(it.uuid) : '') + '</small></td><td>' + esc(it.fuente) + (it.estado ? ' · ' + M.badge(it.estado, it.estado === 'Pagada' || it.estado === 'Conciliado' ? 'ok' : 'warn') : '') + '</td><td>' + M.fecha(it.fecha) + '</td><td>' + (it.data ? '<button type="button" class="tcm-doc" onclick="window.__cpImpVerData(' + i + ')">' + svg(IC.ver, 13) + 'Abrir</button>' : M.adjuntosHTML(it.adjuntos)) + '</td></tr>'; }).join('') + '</tbody></table></div><div class="tcm-muted" style="margin-top:6px">Estos documentos se consultan donde ya viven; no se duplican.</div>' : '<div class="tcm-muted">No hay documentos ligados a ese folio todavía.</div>');
        }).catch(function (e) { box.innerHTML = M.errorHTML(e); });
      }
      ov.querySelector('[data-jalar]').onclick = jalar;
      if (x.requisicion_folio || x.oc_folio) jalar();
      ov.querySelector('[data-ok]').onclick = function () {
        leerForm();
        if (!x.proveedor) { alert('Escribe el proveedor.'); return; }
        var b = this; b.disabled = true;
        var prev = id ? (S.lista || []).find(function (z) { return String(z.id) === String(id); }) : null;
        var det = [];
        if (prev && prev.estado !== x.estado) det.push('Estado: ' + prev.estado + ' → ' + x.estado);
        if (nuevosDocs.length) det.push('Documentos: ' + nuevosDocs.join(', '));
        var fila = {}; ['empresa', 'proveedor', 'pais', 'incoterm', 'estado', 'descripcion', 'requisicion_folio', 'oc_folio', 'pedimento', 'clave_pedimento', 'aduana', 'agente_aduanal', 'fecha_pedimento', 'tipo_cambio', 'valor_aduana', 'notas', 'documentos', 'contribuciones'].forEach(function (k) { fila[k] = x[k] == null ? null : x[k]; });
        fila.costo_total = totales(x).total;
        fila.historial = (x.historial || []).concat([M.historialItem(id ? (det.length ? 'Expediente actualizado' : 'Datos editados') : 'Expediente creado', det.join(' · '))]);
        fila.actualizado_en = new Date().toISOString();
        if (!id) { fila.creado_por = M.usuario().correo; }
        M.sb().then(function (c) { return id ? c.from('cp_importaciones').update(fila).eq('id', id) : c.from('cp_importaciones').insert(fila); })
          .then(function (r) { if (r.error) throw r.error; ov.remove(); return cargar(); }).then(function () { pintar(el, ctx); })
          .catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      };
    }

    window.tcRegistrarModulo({ id: 'cp-imp', titulo: 'Importaciones', orden: 60, icono: 'M2 20h20M5 20V8l7-5 7 5v12M9 20v-6h6v6', ayuda: 'Expediente de importación con pedimento, impuestos y todas las facturas', areas: ['Compras', 'Egresos', 'Contabilidad', 'Administración'],
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el, ctx); }); } });
  }
  iniciar();
})();
