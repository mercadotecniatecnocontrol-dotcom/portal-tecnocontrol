/* aspel-visor.js — Ver toda la cadena de Aspel SAE (cotización, pedido, remisión y factura)
   ligada al folio de servicio de una solicitud de viático, desde cualquier punto de la cadena. Funciona en cualquier pantalla
   (Pagos, Contabilidad, Operaciones) donde aparezca el texto "VIA-xxxxx · servicio CHH0000000000".
   Lee de Supabase: aspel_documentos, aspel_partidas, aspel_clientes (solo lectura). */
(function () {
  'use strict';

  var TIPOS = { P: 'PEDIDO', R: 'REMISIÓN', F: 'FACTURA', C: 'COTIZACIÓN', D: 'DEVOLUCIÓN', E: 'NOTA DE CRÉDITO', V: 'NOTA DE VENTA' };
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
  var RANGO = { C: 1, P: 2, R: 3, F: 4, V: 5, D: 6, E: 7 };
  function limpio(v) { return String(v == null ? '' : v).trim(); }

  // tipo (opcional: C, P, R, F): si se sabe qué documento es, arranca SOLO de ese tipo y nunca de otro con el mismo número.
  function buscarLigados(sb, folio, tipo) {
    tipo = limpio(tipo);
    var ck = tipo + '|' + folio;
    if (_cache[ck] && Date.now() - _cache[ck].ts < 60000) return Promise.resolve(_cache[ck].lista);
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
      if (tipo) return expandir(semillas.filter(function (d) { return limpio(d.tip_doc) === tipo; }), 0);
      var pref = ['P', 'R', 'C', 'F', 'V'];
      for (var i = 0; i < pref.length; i++) {
        var sel = semillas.filter(function (d) { return limpio(d.tip_doc) === pref[i]; });
        if (sel.length) return expandir(sel, 0);
      }
      return expandir(semillas, 0);
    }).then(function () {
      var lista = Object.keys(vistos).map(function (k) { var d = vistos[k]; return { tip: limpio(d.tip_doc), cve: limpio(d.cve_doc) }; })
        .sort(function (a, b) { return (RANGO[a.tip] || 9) - (RANGO[b.tip] || 9) || (a.cve < b.cve ? -1 : 1); });
      _cache[ck] = { ts: Date.now(), lista: lista };
      return lista;
    });
  }

  function buscarCadena(sb, folio, tipo) {
    return buscarLigados(sb, folio, tipo).then(function (lista) {
      return Promise.all(lista.map(function (x) { return cargarDoc(sb, x.tip, x.cve); }))
        .then(function (docs) {
          docs = docs.filter(Boolean);
          // Aspel no siempre sincroniza partidas de remisiones/facturas: se toman del documento anterior de la cadena.
          function porClave(t, c) { return docs.filter(function (x) { return limpio(x.doc.tip_doc) === limpio(t) && limpio(x.doc.cve_doc) === limpio(c); })[0]; }
          docs.forEach(function (it) {
            if (it.partidas.length) return;
            var cur = it, saltos = 0;
            while (cur && saltos < 4 && cur.doc.doc_ant) {
              cur = porClave(cur.doc.tip_doc_ant, cur.doc.doc_ant); saltos++;
              if (cur && cur.partidas.length) { it.partidas = cur.partidas; it.partidasDe = ({ P: 'del pedido', R: 'de la remisión', C: 'de la cotización', F: 'de la factura' }[limpio(cur.doc.tip_doc)] || 'del documento') + ' ' + cur.doc.cve_doc; break; }
            }
          });
          return docs;
        });
    });
  }

  // Paleta por tipo de documento (se distingue a simple vista cada uno).
  var COLOR = {
    C: [71, 85, 105],    // Cotización · pizarra
    P: [29, 46, 115],    // Pedido · azul Tecnocontrol
    R: [14, 116, 144],   // Remisión · azul petróleo
    F: [21, 128, 61],    // Factura · verde
    V: [109, 40, 217],   // Nota de venta · morado
    D: [185, 28, 28]     // Devolución · rojo
  };
  function tinte(c, f) { return [Math.round(c[0] + (255 - c[0]) * f), Math.round(c[1] + (255 - c[1]) * f), Math.round(c[2] + (255 - c[2]) * f)]; }
  var NOMBRE = { C: 'Cotización', P: 'Pedido', R: 'Remisión', F: 'Factura', V: 'Nota de venta', D: 'Devolución', E: 'Nota de crédito' };

  function dibujar(docu, item, primera, cadenaDocs) {
    var d = item.doc, cli = item.cliente || {};
    var tip = limpio(d.tip_doc);
    var PW = 215.9, PH = 279.4, ML = 14, MR = 14, AW = PW - ML - MR;
    var col = COLOR[tip] || COLOR.P, claro = tinte(col, 0.92), medio = tinte(col, 0.75);
    var tinta = [30, 41, 59], gris = [100, 116, 139];
    function fill(c) { docu.setFillColor(c[0], c[1], c[2]); }
    function txt(c) { docu.setTextColor(c[0], c[1], c[2]); }
    function draw(c) { docu.setDrawColor(c[0], c[1], c[2]); }
    if (!primera) docu.addPage();

    // ── Encabezado: logo a la izquierda, tipo de documento a la derecha ──
    var y = 12;
    if (window.LOGO_TECNOCONTROL_B64) {
      try { docu.addImage('data:image/png;base64,' + window.LOGO_TECNOCONTROL_B64, 'PNG', ML, y, 44, 44 * 125 / 420, 'logoTC', 'FAST'); }
      catch (e) { txt(COLOR.P); docu.setFont('helvetica', 'bold'); docu.setFontSize(16); docu.text('TECNOCONTROL', ML, y + 9); }
    } else { txt(COLOR.P); docu.setFont('helvetica', 'bold'); docu.setFontSize(16); docu.text('TECNOCONTROL', ML, y + 9); }
    txt(gris); docu.setFont('helvetica', 'normal'); docu.setFontSize(7.5);
    docu.text('HEDMA TECNOCONTROL SA DE CV', ML, y + 18.5);

    txt(col); docu.setFont('helvetica', 'bold'); docu.setFontSize(22);
    docu.text((NOMBRE[tip] || tip).toUpperCase(), PW - MR, y + 7, { align: 'right' });
    txt(tinta); docu.setFont('helvetica', 'normal'); docu.setFontSize(11);
    docu.text('Folio  ' + d.cve_doc, PW - MR, y + 13.5, { align: 'right' });
    var st = STATUS[d.status] || d.status || '—';
    docu.setFontSize(7.5); docu.setFont('helvetica', 'bold');
    var wst = docu.getTextWidth(st.toUpperCase()) + 6;
    var cancel = limpio(d.status) === 'C';
    fill(cancel ? [254, 226, 226] : claro); docu.roundedRect(PW - MR - wst, y + 16, wst, 5, 2.5, 2.5, 'F');
    txt(cancel ? [185, 28, 28] : col); docu.text(st.toUpperCase(), PW - MR - wst / 2, y + 19.5, { align: 'center' });

    y = 37;
    fill(col); docu.rect(ML, y, AW, 1.1, 'F');
    y += 6;

    // ── Cadena del documento (Cotización → Pedido → Remisión → Factura) ──
    if (cadenaDocs && cadenaDocs.length > 1) {
      docu.setFontSize(7.5);
      var x = ML;
      txt(gris); docu.setFont('helvetica', 'normal'); docu.text('Cadena en Aspel:', x, y + 3.4); x += docu.getTextWidth('Cadena en Aspel:') + 3;
      cadenaDocs.forEach(function (c, i) {
        var t = limpio(c.doc.tip_doc), actual = t === tip && limpio(c.doc.cve_doc) === limpio(d.cve_doc);
        var etiqueta = (NOMBRE[t] || t) + ' ' + c.doc.cve_doc;
        docu.setFont('helvetica', actual ? 'bold' : 'normal');
        var w = docu.getTextWidth(etiqueta) + 5;
        if (x + w > PW - MR) { x = ML; y += 6.5; }
        var cc = COLOR[t] || COLOR.P;
        fill(actual ? cc : tinte(cc, 0.9)); docu.roundedRect(x, y, w, 5, 2.5, 2.5, 'F');
        txt(actual ? [255, 255, 255] : cc); docu.text(etiqueta, x + w / 2, y + 3.4, { align: 'center' });
        x += w;
        if (i < cadenaDocs.length - 1) { txt(gris); docu.setFont('helvetica', 'normal'); docu.text('›', x + 1.6, y + 3.6); x += 5; }
      });
      y += 10;
    }

    // ── Tarjetas: cliente y datos del documento ──
    var gap = 5, wL = AW * 0.56, wR = AW - wL - gap, hC = 31;
    fill(claro); docu.roundedRect(ML, y, wL, hC, 2, 2, 'F');
    docu.roundedRect(ML + wL + gap, y, wR, hC, 2, 2, 'F');
    txt(col); docu.setFont('helvetica', 'bold'); docu.setFontSize(7);
    docu.text('CLIENTE', ML + 4, y + 5.5);
    docu.text('DATOS DEL DOCUMENTO', ML + wL + gap + 4, y + 5.5);
    txt(tinta); docu.setFontSize(10);
    var nom = docu.splitTextToSize(cli.nombre || '—', wL - 8).slice(0, 2);
    docu.text(nom, ML + 4, y + 11);
    docu.setFont('helvetica', 'normal'); docu.setFontSize(8); txt(gris);
    var yl = y + 11 + nom.length * 4.3;
    docu.text('Clave ' + (d.cve_clpv || '—') + '   ·   RFC ' + (cli.rfc || '—'), ML + 4, yl);
    var ub = [cli.municipio, cli.estado].filter(Boolean).join(', ');
    if (ub) docu.text(ub, ML + 4, yl + 4.2);

    var datos = [['Fecha', fecha(d.fecha_doc)]];
    if (d.fecha_venc) datos.push(['Vence', fecha(d.fecha_venc)]);
    if (d.metodo_pago) datos.push(['Método de pago', d.metodo_pago]);
    if (d.forma_pago_sat) datos.push(['Forma de pago', d.forma_pago_sat]);
    if (d.uso_cfdi) datos.push(['Uso CFDI', d.uso_cfdi]);
    if (d.cve_pedi) datos.push(['Ref. cliente', d.cve_pedi]);
    var xr = ML + wL + gap + 4, yr = y + 10.5;
    datos.slice(0, 5).forEach(function (r) {
      txt(gris); docu.setFont('helvetica', 'normal'); docu.text(r[0], xr, yr);
      txt(tinta); docu.setFont('helvetica', 'bold'); docu.text(String(r[1]), ML + AW - 4, yr, { align: 'right' });
      yr += 4.3;
    });
    y += hC + 5;

    // ── Folio fiscal (solo facturas timbradas) ──
    if (d.uuid_cfdi) {
      draw(medio); docu.setLineWidth(0.3); docu.roundedRect(ML, y, AW, 8, 2, 2, 'S');
      txt(col); docu.setFont('helvetica', 'bold'); docu.setFontSize(7); docu.text('FOLIO FISCAL (UUID)', ML + 4, y + 5.2);
      txt(tinta); docu.setFont('courier', 'bold'); docu.setFontSize(9); docu.text(String(d.uuid_cfdi), ML + 38, y + 5.3);
      if (d.fecha_timbrado) { txt(gris); docu.setFont('helvetica', 'normal'); docu.setFontSize(7.5); docu.text('Timbrado ' + fecha(d.fecha_timbrado), PW - MR - 4, y + 5.2, { align: 'right' }); }
      y += 13;
    }

    // ── Partidas ──
    if (item.partidasDe) {
      txt(gris); docu.setFont('helvetica', 'italic'); docu.setFontSize(7.5);
      docu.text('Partidas tomadas ' + item.partidasDe + ' (Aspel no sincroniza el detalle de este documento).', ML, y);
      y += 3;
    }
    var cols = [
      { t: 'CANT.', w: 15, a: 'right' }, { t: 'UNIDAD', w: 18, a: 'left' }, { t: 'CLAVE', w: 24, a: 'left' },
      { t: 'DESCRIPCIÓN', w: AW - 15 - 18 - 24 - 26 - 13 - 28, a: 'left' },
      { t: 'P. UNITARIO', w: 26, a: 'right' }, { t: 'DESC.%', w: 13, a: 'right' }, { t: 'IMPORTE', w: 28, a: 'right' }
    ];
    function encabezado() {
      fill(col); docu.roundedRect(ML, y, AW, 7.5, 1.5, 1.5, 'F');
      txt([255, 255, 255]); docu.setFont('helvetica', 'bold'); docu.setFontSize(7);
      var x = ML;
      cols.forEach(function (c) { docu.text(c.t, c.a === 'right' ? x + c.w - 2 : x + 2, y + 4.9, { align: c.a }); x += c.w; });
      y += 7.5; txt(tinta); docu.setFont('helvetica', 'normal');
    }
    encabezado();

    var subtotal = 0, impuestos = 0;
    item.partidas.forEach(function (p, i) {
      var desc = [p.descripcion, p.descripcion_extra].filter(Boolean).join(' — ');
      docu.setFontSize(8);
      var lineas = docu.splitTextToSize(desc || '—', cols[3].w - 4);
      var alto = Math.max(7, lineas.length * 3.8 + 3.2);
      if (y + alto > PH - 48) { docu.addPage(); y = 18; encabezado(); }
      if (i % 2) { fill(tinte(col, 0.96)); docu.rect(ML, y, AW, alto, 'F'); }
      var vals = [fnum(p.cant), p.uni_venta || '', p.cve_art || '', lineas, money(p.precio), fnum(p.descuento), money(p.importe)];
      var x = ML;
      cols.forEach(function (c, k) {
        docu.setFont('helvetica', k === 6 ? 'bold' : 'normal'); txt(k === 2 ? gris : tinta);
        docu.text(vals[k], c.a === 'right' ? x + c.w - 2 : x + 2, y + 4.6, { align: c.a }); x += c.w;
      });
      y += alto;
      draw([226, 232, 240]); docu.setLineWidth(0.15); docu.line(ML, y, ML + AW, y);
      subtotal += Number(p.importe) || 0; impuestos += Number(p.impuesto) || 0;
    });
    if (!item.partidas.length) { txt(gris); docu.setFontSize(8.5); docu.setFont('helvetica', 'italic'); docu.text('Sin partidas sincronizadas para este documento.', ML + 2, y + 6); y += 10; }

    // ── Totales ──
    if (y > PH - 50) { docu.addPage(); y = 18; }
    y += 6;
    var filas = [
      ['Subtotal', d.subtotal != null ? d.subtotal : subtotal],
      ['Descuento', d.descuento || 0],
      ['IVA', d.iva != null ? d.iva : impuestos]
    ];
    var wT = 70, xT = PW - MR - wT;
    filas.forEach(function (f) {
      txt(gris); docu.setFont('helvetica', 'normal'); docu.setFontSize(8.5); docu.text(f[0], xT + 4, y);
      txt(tinta); docu.text(money(f[1]), PW - MR - 4, y, { align: 'right' });
      y += 5;
    });
    y += 1;
    fill(col); docu.roundedRect(xT, y - 4.5, wT, 9, 2, 2, 'F');
    txt([255, 255, 255]); docu.setFont('helvetica', 'bold'); docu.setFontSize(10);
    docu.text('TOTAL', xT + 4, y + 1.3);
    docu.setFontSize(12); docu.text(money(d.total != null ? d.total : subtotal + impuestos), PW - MR - 4, y + 1.5, { align: 'right' });
  }

  // Pie de página en todas las hojas (después de dibujar todo, para numerar).
  function pies(docu, sinc) {
    var PW = 215.9, PH = 279.4, ML = 14, MR = 14, n = docu.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      docu.setPage(i);
      docu.setDrawColor(226, 232, 240); docu.setLineWidth(0.3); docu.line(ML, PH - 14, PW - MR, PH - 14);
      docu.setFont('helvetica', 'normal'); docu.setFontSize(7); docu.setTextColor(148, 163, 184);
      docu.text('HEDMA TECNOCONTROL SA DE CV  ·  Reproducción con datos de Aspel SAE' + (sinc ? ' (sinc. ' + fecha(sinc) + ')' : '') + '  ·  No es un CFDI', ML, PH - 9.5);
      docu.text('Página ' + i + ' de ' + n, PW - MR, PH - 9.5, { align: 'right' });
    }
  }

  // 21-dic-2026: la cadena (pedido → remisión → factura) sin abrir el PDF, para Cobranza.
  window.tcCadenaAspel = function (folio, tipo) { return obtenerSb().then(function (sb) { return buscarLigados(sb, String(folio || '').trim(), tipo); }); };

  window.tcVerDocAspel = function (folio, tipo) {
    folio = String(folio || '').trim();
    if (!folio) return;
    if (!window.jspdf) { alert('Librería PDF no cargada'); return; }
    var ventana = window.open('', '_blank');
    if (ventana) ventana.document.write('<p style="font-family:sans-serif;padding:20px;color:#475569;">Buscando ' + esc(folio) + ' en Aspel…</p>');
    obtenerSb().then(function (sb) { return buscarCadena(sb, folio, tipo); }).then(function (lista) {
      if (!lista.length) {
        var msg = 'El folio ' + folio + ' no está en los documentos de Aspel sincronizados.';
        if (ventana) ventana.document.body.innerHTML = '<p style="font-family:sans-serif;padding:20px;color:#b91c1c;">' + esc(msg) + '</p>'; else alert(msg);
        return;
      }
      var docu = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'letter' });
      lista.forEach(function (it, i) { dibujar(docu, it, i === 0, lista); });
      pies(docu, lista[0].doc.sincronizado_en);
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
        var NOM = { C: 'Cotización', P: 'Pedido', R: 'Remisión', F: 'Factura', V: 'Nota de venta', D: 'Devolución', E: 'Nota de crédito' };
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
