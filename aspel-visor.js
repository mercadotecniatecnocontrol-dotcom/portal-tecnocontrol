/* aspel-visor.js — Ver toda la cadena de Aspel SAE (cotización, pedido, remisión y factura)
   ligada al folio de servicio de una solicitud de viático, desde cualquier punto de la cadena. Funciona en cualquier pantalla
   (Pagos, Contabilidad, Operaciones) donde aparezca el texto "VIA-xxxxx · servicio CHH0000000000".
   Lee de Supabase: aspel_documentos, aspel_partidas, aspel_clientes (solo lectura). */
(function () {
  'use strict';

  var TIPOS = { P: 'PEDIDO', R: 'REMISIÓN', F: 'FACTURA', C: 'COTIZACIÓN', D: 'DEVOLUCIÓN', V: 'NOTA DE VENTA' };
  var STATUS = { E: 'Emitido', O: 'Original', C: 'Cancelado' };
  var ORDEN = ['P', 'R', 'F', 'C', 'V', 'D'];

  function obtenerSb() {
    var x = (typeof window.tcSb === 'function') ? window.tcSb() : window.tcSb;
    return Promise.resolve(x).then(function (sb) {
      sb = sb || window.tcSupabase;
      if (!sb || !sb.from) throw new Error('Supabase no disponible');
      return sb;
    });
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function money(n) { return '$' + (Number(n) || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function fnum(n) { var v = Number(n) || 0; return (Math.round(v * 1000) / 1000).toLocaleString('es-MX', { maximumFractionDigits: 3 }); }
  function fecha(v) { if (!v) return '—'; var d = new Date(String(v).length === 10 ? v + 'T12:00:00' : v); return isNaN(d) ? '—' : d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }); }

  function cargarDoc(sb, tip, cve) {
    return Promise.all([
      sb.from('aspel_documentos').select('*').eq('cve_doc', cve).eq('tip_doc', tip).limit(1),
      sb.from('aspel_partidas').select('*').eq('cve_doc', cve).eq('tip_doc', tip).order('num_par', { ascending: true })
    ]).then(function (r) {
      var doc = r[0].data && r[0].data[0];
      if (!doc) return null;
      return sb.from('aspel_clientes').select('clave,nombre,rfc,municipio,estado').eq('clave', String(doc.cve_clpv || '').trim()).limit(1)
        .then(function (c) { return { doc: doc, partidas: r[1].data || [], cliente: (c.data && c.data[0]) || null }; });
    });
  }

  // Remisiones y facturas ligadas al PEDIDO del folio (no se toma el pedido mismo).
  // Liga: P.doc_sig, R/F con doc_ant = pedido, y F con doc_ant = alguna de esas remisiones.
  // Ojo: puede existir una factura con el mismo número de folio que NO es de este pedido; por eso se liga solo por doc_ant/doc_sig.
  // Recorre TODA la cadena de Aspel (Cotización → Pedido → Remisión → Factura) desde cualquier punto:
  // hacia atrás por doc_ant y hacia adelante por doc_sig y por los documentos cuyo doc_ant apunta a él
  // (así salen remisiones/facturas parciales). Arranca del folio como Pedido, Cotización o Remisión;
  // si el número existe en varios tipos, arranca de uno solo (ver abajo).
  var _cache = {};
  var CAMPOS = 'tip_doc,cve_doc,tip_doc_ant,doc_ant,tip_doc_sig,doc_sig,fecha_doc';
  var RANGO = { C: 1, P: 2, R: 3, F: 4, V: 5, D: 6 };
  function limpio(v) { return String(v == null ? '' : v).trim(); }

  function buscarLigados(sb, folio) {
    if (_cache[folio] && Date.now() - _cache[folio].ts < 60000) return Promise.resolve(_cache[folio].lista);
    var vistos = {};   // 'T|CVE' -> fila
    var pedidos = {};  // ya consultados hacia adelante

    function q(r) { if (r.error) throw r.error; return r.data || []; }

    function expandir(filas, nivel) {
      var nuevos = [];
      filas.forEach(function (d) {
        var k = limpio(d.tip_doc) + '|' + limpio(d.cve_doc);
        if (!vistos[k]) { vistos[k] = d; nuevos.push(d); }
      });
      if (!nuevos.length || nivel > 6) return Promise.resolve();
      var tareas = [];
      nuevos.forEach(function (d) {
        var t = limpio(d.tip_doc), c = limpio(d.cve_doc);
        // hacia atrás
        if (limpio(d.doc_ant) && limpio(d.tip_doc_ant) && !vistos[limpio(d.tip_doc_ant) + '|' + limpio(d.doc_ant)]) {
          tareas.push(sb.from('aspel_documentos').select(CAMPOS).eq('tip_doc', limpio(d.tip_doc_ant)).eq('cve_doc', limpio(d.doc_ant)).then(q));
        }
        // hacia adelante (doc_sig)
        if (limpio(d.doc_sig) && limpio(d.tip_doc_sig) && !vistos[limpio(d.tip_doc_sig) + '|' + limpio(d.doc_sig)]) {
          tareas.push(sb.from('aspel_documentos').select(CAMPOS).eq('tip_doc', limpio(d.tip_doc_sig)).eq('cve_doc', limpio(d.doc_sig)).then(q));
        }
        // hacia adelante (los que dicen venir de este documento)
        if (!pedidos[t + '|' + c]) {
          pedidos[t + '|' + c] = 1;
          tareas.push(sb.from('aspel_documentos').select(CAMPOS).eq('doc_ant', c).eq('tip_doc_ant', t).then(q));
        }
      });
      return Promise.all(tareas).then(function (res) {
        var todas = [];
        res.forEach(function (x) { todas = todas.concat(x); });
        return expandir(todas, nivel + 1);
      });
    }

    return sb.from('aspel_documentos').select(CAMPOS).eq('cve_doc', folio).then(q).then(function (semillas) {
      // En Aspel el mismo número puede existir como pedido, remisión y factura de cadenas DISTINTAS.
      // Se arranca de un solo tipo: Pedido > Remisión > Cotización > Factura.
      var pref = ['P', 'R', 'C', 'F', 'V'];
      for (var i = 0; i < pref.length; i++) {
        var sel = semillas.filter(function (d) { return limpio(d.tip_doc) === pref[i]; });
        if (sel.length) return expandir(sel, 0);
      }
      return expandir(semillas, 0);
    }).then(function () {
      var lista = Object.keys(vistos).map(function (k) { var d = vistos[k]; return { tip: limpio(d.tip_doc), cve: limpio(d.cve_doc) }; })
        .sort(function (a, b) { return (RANGO[a.tip] || 9) - (RANGO[b.tip] || 9) || (a.cve < b.cve ? -1 : 1); });
      _cache[folio] = { ts: Date.now(), lista: lista };
      return lista;
    });
  }

  function buscarCadena(sb, folio) {
    return buscarLigados(sb, folio).then(function (lista) {
      return Promise.all(lista.map(function (x) { return cargarDoc(sb, x.tip, x.cve); }))
        .then(function (docs) { return docs.filter(Boolean); });
    });
  }

  function dibujar(docu, item, primera) {
    var d = item.doc, cli = item.cliente || {};
    var PW = 215.9, PH = 279.4, ML = 12, MR = 12, AW = PW - ML - MR;
    var azul = [29, 46, 115];
    if (!primera) docu.addPage();
    var y = 14;

    docu.setFillColor(azul[0], azul[1], azul[2]); docu.rect(0, 0, PW, 26, 'F');
    docu.setTextColor(255, 255, 255); docu.setFont('helvetica', 'bold'); docu.setFontSize(15);
    docu.text((TIPOS[d.tip_doc] || d.tip_doc) + '  ' + d.cve_doc, ML, y);
    docu.setFontSize(9); docu.setFont('helvetica', 'normal');
    docu.text('HEDMA TECNOCONTROL SA DE CV · Documento de Aspel SAE', ML, y + 7);
    docu.text('Estatus: ' + (STATUS[d.status] || d.status || '—'), PW - MR, y, { align: 'right' });
    docu.text('Fecha: ' + fecha(d.fecha_doc), PW - MR, y + 7, { align: 'right' });

    y = 34; docu.setTextColor(30, 41, 59);
    docu.setFont('helvetica', 'bold'); docu.setFontSize(10);
    docu.text('Cliente ' + (d.cve_clpv || '') + ': ' + (cli.nombre || '—'), ML, y);
    docu.setFont('helvetica', 'normal'); docu.setFontSize(9);
    y += 5; docu.text('RFC: ' + (cli.rfc || '—') + '    ' + [cli.municipio, cli.estado].filter(Boolean).join(', '), ML, y);
    y += 5;
    var extra = [];
    if (d.fecha_venc) extra.push('Vence: ' + fecha(d.fecha_venc));
    if (d.metodo_pago) extra.push('Método: ' + d.metodo_pago);
    if (d.forma_pago_sat) extra.push('Forma: ' + d.forma_pago_sat);
    if (d.uso_cfdi) extra.push('Uso CFDI: ' + d.uso_cfdi);
    if (d.cve_pedi) extra.push('Ref. cliente: ' + d.cve_pedi);
    if (extra.length) { docu.text(extra.join('    '), ML, y); y += 5; }
    var cadena = [];
    if (d.doc_ant) cadena.push('Viene de ' + (TIPOS[d.tip_doc_ant] || d.tip_doc_ant || '') + ' ' + d.doc_ant);
    if (d.doc_sig) cadena.push('Pasó a ' + (TIPOS[d.tip_doc_sig] || d.tip_doc_sig || '') + ' ' + d.doc_sig);
    if (d.uuid_cfdi) cadena.push('UUID: ' + d.uuid_cfdi);
    if (cadena.length) { docu.text(cadena.join('    '), ML, y); y += 5; }

    var cols = [
      { t: 'Cant.', w: 15, a: 'right' }, { t: 'Unidad', w: 18, a: 'left' }, { t: 'Clave', w: 26, a: 'left' },
      { t: 'Descripción', w: AW - 15 - 18 - 26 - 26 - 14 - 28, a: 'left' },
      { t: 'P. unitario', w: 26, a: 'right' }, { t: 'Desc.%', w: 14, a: 'right' }, { t: 'Importe', w: 28, a: 'right' }
    ];
    function encabezado() {
      docu.setFillColor(azul[0], azul[1], azul[2]); docu.rect(ML, y, AW, 7, 'F');
      docu.setTextColor(255, 255, 255); docu.setFont('helvetica', 'bold'); docu.setFontSize(8);
      var x = ML;
      cols.forEach(function (c) { docu.text(c.t, c.a === 'right' ? x + c.w - 1.5 : x + 1.5, y + 4.8, { align: c.a }); x += c.w; });
      y += 7; docu.setTextColor(30, 41, 59); docu.setFont('helvetica', 'normal');
    }
    y += 2; encabezado();

    var subtotal = 0, impuestos = 0;
    item.partidas.forEach(function (p, i) {
      var desc = [p.descripcion, p.descripcion_extra].filter(Boolean).join(' — ');
      var lineas = docu.splitTextToSize(desc || '—', cols[3].w - 3);
      var alto = Math.max(6, lineas.length * 3.8 + 2.4);
      if (y + alto > PH - 40) { docu.addPage(); y = 14; encabezado(); }
      if (i % 2) { docu.setFillColor(241, 245, 249); docu.rect(ML, y, AW, alto, 'F'); }
      var vals = [fnum(p.cant), p.uni_venta || '', p.cve_art || '', lineas, money(p.precio), fnum(p.descuento), money(p.importe)];
      var x = ML; docu.setFontSize(8);
      cols.forEach(function (c, k) { docu.text(vals[k], c.a === 'right' ? x + c.w - 1.5 : x + 1.5, y + 4, { align: c.a }); x += c.w; });
      y += alto;
      subtotal += Number(p.importe) || 0; impuestos += Number(p.impuesto) || 0;
    });
    if (!item.partidas.length) { docu.setFontSize(9); docu.text('Sin partidas sincronizadas para este documento.', ML + 2, y + 5); y += 8; }

    if (y > PH - 45) { docu.addPage(); y = 14; }
    y += 4;
    var filas = [
      ['Subtotal', d.subtotal != null ? d.subtotal : subtotal],
      ['Descuento', d.descuento || 0],
      ['IVA', d.iva != null ? d.iva : impuestos],
      ['TOTAL', d.total != null ? d.total : subtotal + impuestos]
    ];
    filas.forEach(function (f, k) {
      var ult = k === filas.length - 1;
      docu.setFont('helvetica', ult ? 'bold' : 'normal'); docu.setFontSize(ult ? 11 : 9);
      docu.text(f[0], PW - MR - 40, y, { align: 'right' });
      docu.text(money(f[1]), PW - MR, y, { align: 'right' });
      y += ult ? 7 : 5;
    });

    docu.setFont('helvetica', 'italic'); docu.setFontSize(7); docu.setTextColor(100, 116, 139);
    docu.text('Reproducción con datos de Aspel SAE sincronizados al portal' + (d.sincronizado_en ? ' (' + fecha(d.sincronizado_en) + ')' : '') + '. No es CFDI.', ML, PH - 8);
  }

  window.tcVerDocAspel = function (folio) {
    folio = String(folio || '').trim();
    if (!folio) return;
    if (!window.jspdf) { alert('Librería PDF no cargada'); return; }
    var ventana = window.open('', '_blank');
    if (ventana) ventana.document.write('<p style="font-family:sans-serif;padding:20px;color:#475569;">Buscando ' + esc(folio) + ' en Aspel…</p>');
    obtenerSb().then(function (sb) { return buscarCadena(sb, folio); }).then(function (lista) {
      if (!lista.length) {
        var msg = 'El folio ' + folio + ' no está en los documentos de Aspel sincronizados.';
        if (ventana) ventana.document.body.innerHTML = '<p style="font-family:sans-serif;padding:20px;color:#b91c1c;">' + esc(msg) + '</p>'; else alert(msg);
        return;
      }
      var docu = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
      lista.forEach(function (it, i) { dibujar(docu, it, i === 0); });
      var url = URL.createObjectURL(docu.output('blob'));
      if (ventana) ventana.location.href = url; else window.open(url, '_blank');
    }).catch(function (e) {
      var msg = 'Error al consultar Aspel: ' + (e && e.message ? e.message : e);
      if (ventana) ventana.document.body.innerHTML = '<p style="font-family:sans-serif;padding:20px;color:#b91c1c;">' + esc(msg) + '</p>'; else alert(msg);
    });
  };

  // Inserta el botón junto a "VIA-xxxxx · servicio CHH..." en cualquier modal/tarjeta de viático.
  var RX = /VIA-\d+\s*·\s*servicio\s+([A-Z]{2,5}\d{6,})/;
  function inyectar() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { return (n.nodeValue && n.nodeValue.indexOf('servicio') >= 0 && RX.test(n.nodeValue)) ? 1 : 3; }
    });
    var n, objetivos = [];
    while ((n = w.nextNode())) objetivos.push(n);
    objetivos.forEach(function (t) {
      var el = t.parentElement;
      if (!el || el.getAttribute('data-aspel-btn')) return;
      var folio = RX.exec(t.nodeValue)[1];
      el.setAttribute('data-aspel-btn', '1');
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = '🧾 Buscando remisión/factura…';
      b.title = 'Remisión y factura de Aspel SAE ligadas al pedido ' + folio;
      var ok = 'margin-left:8px;padding:2px 8px;font-size:11px;font-weight:700;border-radius:6px;border:1px solid #16a34a55;background:#16a34a14;color:#15803d;cursor:pointer;vertical-align:middle;';
      var gris = 'margin-left:8px;padding:2px 8px;font-size:11px;font-weight:600;border-radius:6px;border:1px solid #94a3b855;background:#94a3b814;color:#64748b;cursor:default;vertical-align:middle;';
      b.style.cssText = gris;
      b.disabled = true;
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (!b.disabled) window.tcVerDocAspel(folio); });
      el.appendChild(b);
      obtenerSb().then(function (sb) { return buscarLigados(sb, folio); }).then(function (lista) {
        if (!lista.length) { b.textContent = '🧾 Aspel: folio no encontrado'; b.title = 'El folio ' + folio + ' no está en los documentos de Aspel sincronizados'; return; }
        var NOM = { C: 'Cotización', P: 'Pedido', R: 'Remisión', F: 'Factura', V: 'Nota de venta', D: 'Devolución' };
        var grupos = {};
        lista.forEach(function (x) { (grupos[x.tip] = grupos[x.tip] || []).push(x.cve); });
        var partes = Object.keys(grupos).sort(function (a, b) { return (RANGO[a] || 9) - (RANGO[b] || 9); })
          .map(function (t) { return (NOM[t] || t) + (grupos[t].length > 1 ? ' (' + grupos[t].length + ')' : ''); });
        var faltan = [];
        if (!grupos.R) faltan.push('remisión');
        if (!grupos.F) faltan.push('factura');
        b.textContent = '🧾 Aspel: ' + partes.join(' → ') + (faltan.length ? '  · sin ' + faltan.join(' ni ') + ' aún' : '');
        b.title = lista.map(function (x) { return (NOM[x.tip] || x.tip) + ' ' + x.cve; }).join('\n');
        b.disabled = false; b.style.cssText = ok;
      }).catch(function () { b.textContent = '🧾 Aspel: error al consultar'; });
    });
  }

  var pendiente = null;
  function programar() { if (pendiente) return; pendiente = setTimeout(function () { pendiente = null; try { inyectar(); } catch (e) {} }, 250); }
  function iniciar() { new MutationObserver(programar).observe(document.body, { childList: true, subtree: true }); programar(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
