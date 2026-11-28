/* aspel-visor.js — Ver la REMISIÓN y la FACTURA de Aspel SAE ligadas al pedido
   ligado al folio de servicio de una solicitud de viático. Funciona en cualquier pantalla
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
  var _cache = {};
  function buscarLigados(sb, folio) {
    if (_cache[folio] && Date.now() - _cache[folio].ts < 60000) return Promise.resolve(_cache[folio].lista);
    var campos = 'tip_doc,cve_doc,tip_doc_ant,doc_ant,tip_doc_sig,doc_sig,fecha_doc';
    return Promise.all([
      sb.from('aspel_documentos').select(campos).eq('cve_doc', folio).eq('tip_doc', 'P').limit(1),
      sb.from('aspel_documentos').select(campos).eq('doc_ant', folio).in('tip_doc', ['R', 'F'])
    ]).then(function (r) {
      if (r[0].error) throw r[0].error;
      if (r[1].error) throw r[1].error;
      var ped = r[0].data && r[0].data[0];
      var mapa = {};
      function add(t, c) { t = String(t || '').trim(); c = String(c || '').trim(); if ((t === 'R' || t === 'F') && c) mapa[t + '|' + c] = { tip: t, cve: c }; }
      if (ped) add(ped.tip_doc_sig, ped.doc_sig);
      (r[1].data || []).forEach(function (d) { if (String(d.tip_doc_ant || '').trim() === 'P') add(d.tip_doc, d.cve_doc); });
      var rems = Object.keys(mapa).filter(function (k) { return mapa[k].tip === 'R'; }).map(function (k) { return mapa[k].cve; });
      var paso = rems.length
        ? sb.from('aspel_documentos').select(campos).in('doc_ant', rems).eq('tip_doc', 'F').then(function (x) {
            (x.data || []).forEach(function (d) { add('F', d.cve_doc); });
          })
        : Promise.resolve();
      return paso.then(function () {
        var lista = Object.keys(mapa).map(function (k) { return mapa[k]; })
          .sort(function (a, b) { return a.tip === b.tip ? (a.cve < b.cve ? -1 : 1) : (a.tip === 'R' ? -1 : 1); });
        _cache[folio] = { ts: Date.now(), lista: lista, hayPedido: !!ped };
        return lista;
      });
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
        var msg = 'El pedido ' + folio + ' todavía no tiene remisión ni factura en Aspel.';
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
        if (!lista.length) { b.textContent = '🧾 Aspel: sin remisión ni factura aún'; b.title = 'El pedido ' + folio + ' todavía no tiene remisión ni factura en Aspel'; return; }
        var r = lista.filter(function (x) { return x.tip === 'R'; }).map(function (x) { return x.cve; });
        var f = lista.filter(function (x) { return x.tip === 'F'; }).map(function (x) { return x.cve; });
        var partes = [];
        if (r.length) partes.push('Remisión ' + r.join(', '));
        if (f.length) partes.push('Factura ' + f.join(', '));
        b.textContent = '🧾 Ver ' + partes.join(' · ');
        b.disabled = false; b.style.cssText = ok;
      }).catch(function () { b.textContent = '🧾 Aspel: error al consultar'; });
    });
  }

  var pendiente = null;
  function programar() { if (pendiente) return; pendiente = setTimeout(function () { pendiente = null; try { inyectar(); } catch (e) {} }, 250); }
  function iniciar() { new MutationObserver(programar).observe(document.body, { childList: true, subtree: true }); programar(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
