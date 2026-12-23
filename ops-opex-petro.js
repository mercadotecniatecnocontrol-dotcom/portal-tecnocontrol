/* ════════════════════════════════════════════════════════════════════
   ops-opex-petro.js — OPEX semanal de Petro Seven (23-dic-2026)
   ────────────────────────────────────────────────────────────────────
   Pestaña «OPEX Petro Seven» de Operaciones. Complementa a
   «Extraordinarios semanales»: aquí cada refacción o servicio es un
   renglón y se genera el Excel en el formato que pide Petro.

   Pasos: elegir semana → jalar servicios cerrados y sus partidas de
   Aspel → corregir lo que marque en rojo o naranja → bajar Excel y PDF.

   El formato de Petro (con sus claves SKU y sus estaciones) NO va en el
   código: se sube una vez desde aquí y queda en el almacenamiento
   privado. Sirve cualquier Excel de una semana anterior.

   Datos: Supabase · ops_opex_petro (ops_opex_petro.sql).
   Lee: window.opsCbCierres y window.opsCbEvidencias (operaciones.js) y
   la función aspel_pedido_operaciones. No escribe nada en Aspel.
   ════════════════════════════════════════════════════════════════════ */
(function (raiz) {
  'use strict';

  /* ═════════ 1. Motor (sin pantalla) ═════════ */
  var MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  var MERCADO = '510';                 // Chihuahua
  var GENERICAS = ['601170', '600927'];  // refacciones para correctivos / general (servicios)
  var PROVEEDOR = 'Hedma Tecnocontrol';

  function txt(v) { return String(v == null ? '' : v).trim(); }
  function norm(v) { return txt(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/hierbicida/g, 'herbicida').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function num(v) { if (typeof v === 'number') return isFinite(v) ? v : 0; var n = parseFloat(txt(v).replace(/[$,\s]/g, '')); return isNaN(n) ? 0 : n; }
  function r2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }
  function masDias(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function lunes(iso) { var d = new Date(iso + 'T12:00:00Z'); return masDias(iso, -((d.getUTCDay() + 6) % 7)); }
  function serial(iso) { return Math.round((Date.parse(iso + 'T00:00:00Z') - Date.UTC(1899, 11, 30)) / 864e5); }
  function deSerial(n) { return new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 864e5).toISOString().slice(0, 10); }
  function periodo(sem) {
    var f = masDias(sem, 6), a = sem.split('-'), b = f.split('-');
    return a[1] === b[1] ? a[2] + '-' + b[2] + ' ' + MESES[+b[1] - 1] : a[2] + ' ' + MESES[+a[1] - 1] + '-' + b[2] + ' ' + MESES[+b[1] - 1];
  }
  function subtotal(p) { return r2(num(p.cant) * num(p.pu)); }

  // Lee un Excel con el formato de Petro: estaciones, claves y partidas.
  function leerFormato(XLSX, buf) {
    var wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
    var hoja = function (rx) { var n = wb.SheetNames.find(function (x) { return rx.test(norm(x)); }); return n ? XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }) : null; };
    var dir = hoja(/^direccion/), sku = hoja(/^sku/), sem = hoja(/^semana/);
    if (!dir || !sku || !sem) throw new Error('Este Excel no es el formato de Petro: debe traer las hojas SEMANA, Dirección ES y SKU.');
    // El nombre se guarda tal cual (hasta con espacio al final): las fórmulas de Petro lo buscan idéntico.
    var estaciones = dir.slice(1).filter(function (r) { return txt(r[6]); }).map(function (r) { return { mercado: txt(r[1]), campo: txt(r[2]), cc: txt(r[3]), pl: txt(r[4]), num: txt(r[5]), nombre: String(r[6]) }; });
    var claves = sku.slice(1).filter(function (r) { return txt(r[0]); }).map(function (r) { return { clave: txt(r[0]), desc: txt(r[1]) }; });
    var h = sem.findIndex(function (r) { return r.some(function (c) { return norm(c) === 'nombre de estacion'; }); });
    if (h < 0) throw new Error('No encontré los encabezados en la hoja SEMANA.');
    var partidas = [];
    for (var i = h + 1; i < sem.length; i++) {
      var r = sem[i]; if (!txt(r[9]) || !txt(r[11])) continue;
      partidas.push({ folio: txt(r[5]), est: String(r[9]), clave: txt(r[10]), desc: txt(r[11]), cant: num(r[12]), unidad: txt(r[13]), pu: num(r[14]), obs: txt(r[20]), fechaRep: typeof r[3] === 'number' ? deSerial(r[3]) : '' });
    }
    return { estaciones: estaciones, claves: claves, partidas: partidas };
  }

  function buscarEstacion(cat, pl, nombre) {
    var l = (cat && cat.estaciones) || [], p = txt(pl).toUpperCase().replace(/\s/g, '');
    var e = p && l.find(function (x) { return x.pl.toUpperCase().replace(/\s/g, '') === p; });
    if (e) return e;
    var n = norm(nombre).replace(/^petro (seven|siete|7) /, '');
    if (!n) return null;
    var c = l.filter(function (x) { return x.mercado === MERCADO && norm(x.nombre) === n; });
    return c.length === 1 ? c[0] : null;
  }
  function estacionDe(cat, nombre) { return ((cat && cat.estaciones) || []).find(function (x) { return x.nombre === nombre; }) || null; }

  var RX_SERV = /^(reparacion|instalacion|colocacion|renta|revision|servicio|mano de obra|soldadura|retiro|traslado|limpieza|suministro e instalacion|mantenimiento|diagnostico)\b/;
  // La clave sale de lo que ya se mandó antes con la misma descripción; si no hay, se propone una genérica.
  function sugerirClave(aprendidas, desc) {
    var a = aprendidas && aprendidas[norm(desc)];
    if (a) return { clave: a, sugerida: false };
    return { clave: RX_SERV.test(norm(desc)) ? '600927' : '601170', sugerida: true };
  }
  function folioDe(c) { return /^MC\s*\d/i.test(txt(c.idCliente)) ? txt(c.idCliente).toUpperCase().replace(/\s/g, '') : txt(c.os) ? 'OS ' + txt(c.os).replace(/^(O\.?\s*S\.?|CHH)[\s-]*/i, '') : txt(c.idCliente); }
  function numOS(t) { var m = txt(t).match(/^(?:O\.?\s*S\.?|CHH)?[\s-]*0*(\d{3,7})(?:\s*P)?$/i); return m ? m[1] : ''; }

  // Liga una partida con su cierre: folio del cliente, o bien O.S. + estación (la O.S. sola se puede repetir).
  function buscarCierre(p, cierres, cat) {
    var e = estacionDe(cat, p.est), f = txt(p.folio).toUpperCase().replace(/\s/g, '');
    var misma = function (c) { var x = buscarEstacion(cat, c.pl, c.estacion); return !!(x && e && x.nombre === e.nombre); };
    if (/^MC\d+$/.test(f)) {
      var ex = cierres.filter(function (c) { return txt(c.idCliente).toUpperCase() === f; });
      if (ex.length === 1) return ex[0];
      var ca = cierres.filter(function (c) { return misma(c) && txt(c.idCliente).toUpperCase().indexOf(f) === 0; });
      return ca.length === 1 ? ca[0] : null;
    }
    var o = numOS(p.folio); if (!o) return null;
    var l = cierres.filter(function (c) { return numOS(c.os) === o && misma(c); });
    return l.length === 1 ? l[0] : null;
  }

  // Avisos por partida: { k: [{ n: 'error'|'aviso', t }] }. «error» = falta un dato que Petro pide.
  function validar(partidas, cat, ctx) {
    ctx = ctx || {};
    var out = {}, add = function (p, n, t) { (out[p.k] = out[p.k] || []).push({ n: n, t: t }); };
    var sku = {}; ((cat && cat.claves) || []).forEach(function (c) { sku[c.clave] = 1; });
    var rep = {}, porOS = {}, precios = {};
    partidas.forEach(function (p) {
      var a = [norm(p.folio), p.est, norm(p.desc), r2(num(p.pu))].join('|'); (rep[a] = rep[a] || []).push(p);
      var o = numOS(p.folio); if (o) (porOS[o] = porOS[o] || []).push(p);
      if (norm(p.desc) && num(p.pu) > 0) { var d = norm(p.desc); (precios[d] = precios[d] || []).push(p); }
    });
    partidas.forEach(function (p) {
      var f = txt(p.folio).toUpperCase().replace(/\s/g, '');
      if (!f) add(p, 'error', 'Falta la O.S. o el folio');
      else if (/^MC\d+$/.test(f) && f.length !== 9) add(p, 'error', 'El folio MC lleva 7 números y este tiene ' + (f.length - 2) + (p.folioCierre && p.folioCierre !== f ? '. En el portal es ' + p.folioCierre : ''));
      if (!txt(p.est)) add(p, 'error', 'Falta la estación');
      else if (!estacionDe(cat, p.est)) add(p, 'error', 'La estación no está igual que en la hoja «Dirección ES»');
      if (!txt(p.clave)) add(p, 'error', 'Falta la clave');
      else if (!sku[txt(p.clave)]) add(p, 'error', 'La clave no existe en la hoja «SKU»');
      else if (p.claveSug) add(p, 'aviso', 'Clave propuesta: confírmala');
      if (!txt(p.desc)) add(p, 'error', 'Falta la descripción');
      if (!(num(p.cant) > 0)) add(p, 'error', 'Falta la cantidad');
      if (!(num(p.pu) > 0)) add(p, 'error', 'Falta el precio');
      if (!txt(p.unidad)) add(p, 'error', 'Falta la unidad');
      if (ctx.conCierres && !p.folioId) add(p, 'aviso', 'No está ligada a un cierre: no saldrá en el PDF de evidencias');
      var y = (ctx.enviadas || {})[[f, p.est, norm(p.desc)].join('|')];
      if (f && y) add(p, 'aviso', 'Ya se incluyó en la semana del ' + y);
    });
    Object.keys(rep).forEach(function (a) { if (rep[a].length > 1) rep[a].forEach(function (p) { add(p, 'aviso', 'Está repetida ' + rep[a].length + ' veces'); }); });
    Object.keys(porOS).forEach(function (o) { var e = {}; porOS[o].forEach(function (p) { e[txt(p.est)] = 1; }); if (Object.keys(e).length > 1) porOS[o].forEach(function (p) { add(p, 'aviso', 'La O.S. ' + o + ' también está en ' + Object.keys(e).filter(function (x) { return x !== txt(p.est); }).join(', ')); }); });
    Object.keys(precios).forEach(function (d) {
      var v = precios[d].map(function (p) { return num(p.pu); }), mn = Math.min.apply(null, v), mx = Math.max.apply(null, v);
      if (mx > mn * 1.2) precios[d].forEach(function (p) { add(p, 'aviso', 'Mismo concepto con precios distintos: $' + mn.toFixed(2) + ' a $' + mx.toFixed(2)); });
    });
    return out;
  }

  function ordenar(l) { return l.slice().sort(function (a, b) { return txt(a.est).localeCompare(txt(b.est), 'es') || txt(a.folio).localeCompare(txt(b.folio), 'es', { numeric: true }); }); }

  function xml(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function rx(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // Llena el formato original de Petro: conserva estilos, fórmulas, listas y hojas ocultas.
  async function generar(JSZip, buf, partidas, meta) {
    if (!partidas.length) throw new Error('No hay partidas.');
    var zip = await JSZip.loadAsync(buf), leer = function (r) { var f = zip.file(r); if (!f) throw new Error('Al formato le falta ' + r); return f.async('string'); };
    var wb = await leer('xl/workbook.xml'), rels = await leer('xl/_rels/workbook.xml.rels');
    var hs = wb.match(/<sheet [^>]*>/g).find(function (h) { return /name="SEMANA\s*"/i.test(h); });
    if (!hs) throw new Error('El formato no tiene la hoja SEMANA.');
    var destino = function (rl, id) { var t = (rl.match(/<Relationship [^>]*>/g) || []).find(function (x) { return x.indexOf('Id="' + id + '"') > 0; }); return t.match(/Target="([^"]+)"/)[1]; };
    var rutaH = 'xl/' + destino(rels, hs.match(/r:id="([^"]+)"/)[1]).replace(/^\/?(xl\/)?/, '');
    var sh = await leer(rutaH), rh = await leer(rutaH.replace('worksheets/', 'worksheets/_rels/') + '.rels');
    var tr = (rh.match(/<Relationship [^>]*>/g) || []).find(function (x) { return /\/table"/.test(x); });
    if (!tr) throw new Error('La hoja SEMANA no trae la tabla de Petro.');
    var rutaT = 'xl/' + tr.match(/Target="([^"]+)"/)[1].replace(/^(\.\.\/|\/xl\/)/, '');
    var tb = await leer(rutaT);
    var m = tb.match(/<table [^>]*\bref="A(\d+):([A-Z]+)(\d+)"/), cab = +m[1], colF = m[2], finV = +m[3];
    var conTot = /<table [^>]*totalsRowCount="1"/.test(tb), ini = cab + 1, ultV = conTot ? finV - 1 : finV, ultN = cab + partidas.length, delta = ultN - ultV;

    var i0 = sh.indexOf('<sheetData>') + 11, i1 = sh.indexOf('</sheetData>');
    var filas = sh.slice(i0, i1).match(/<row [^>]*?\/>|<row [\s\S]*?<\/row>/g) || [];
    var nf = function (r) { return +r.match(/ r="(\d+)"/)[1]; };
    var mover = function (r, a, b) { return r.replace(' r="' + a + '"', ' r="' + b + '"').replace(new RegExp('( r="[A-Z]+)' + a + '"', 'g'), '$1' + b + '"'); };
    var mod = filas.find(function (r) { return nf(r) === ini; }); if (!mod) throw new Error('El formato no trae ningún renglón de ejemplo.');
    var est = {}, frm = {};
    (mod.match(/<c [^>]*?\/>|<c [\s\S]*?<\/c>/g) || []).forEach(function (c) { var k = c.match(/ r="([A-Z]+)\d+"/)[1], s = c.match(/ s="(\d+)"/), f = c.match(/<f>([\s\S]*?)<\/f>/); est[k] = s ? s[1] : null; if (f) frm[k] = f[1]; });
    var atr = mod.match(/^<row ([^>]*)>/)[1].replace(/\br="\d+"\s*/, '');
    var mes = MESES[+masDias(meta.semana, 6).slice(5, 7) - 1], mesT = mes[0] + mes.slice(1).toLowerCase();
    var total = 0;
    var nuevas = partidas.map(function (p, i) {
      var n = ini + i, e = estacionDe(meta.cat, p.est) || {}, sub = subtotal(p); total += sub;
      var S = function (k) { return ' r="' + k + n + '"' + (est[k] ? ' s="' + est[k] + '"' : ''); };
      var T = function (k, v) { return txt(v) === '' ? '<c' + S(k) + '/>' : '<c' + S(k) + ' t="inlineStr"><is><t xml:space="preserve">' + xml(v) + '</t></is></c>'; };
      var N = function (k, v) { return '<c' + S(k) + '><v>' + v + '</v></c>'; };
      var X = function (k, v) { return /^\d+$/.test(txt(v)) ? N(k, txt(v)) : T(k, v); };
      var F = function (k, v) { if (!frm[k]) return X(k, v); var esN = /^-?\d+(\.\d+)?$/.test(String(v)); return '<c' + S(k) + (esN ? '' : ' t="str"') + '><f>' + frm[k] + '</f><v>' + xml(v) + '</v></c>'; };
      return '<row r="' + n + '" ' + atr + '>' + X('A', e.mercado || MERCADO) + F('B', e.mercado && e.mercado !== MERCADO ? '' : 'Chihuahua') + T('C', mesT) + N('D', serial(meta.fechaRep)) + T('E', PROVEEDOR) + T('F', p.folio) +
        F('G', e.cc || '') + F('H', e.num || '') + F('I', e.campo || '') + T('J', p.est) + X('K', p.clave) + T('L', p.desc) + N('M', num(p.cant)) + T('N', p.unidad) + N('O', num(p.pu)) +
        F('P', sub) + '<c' + S('Q') + '/>' + F('R', 0) + '<c' + S('S') + '/>' + F('T', 0) + T('U', p.obs) + '</row>';
    });
    var antes = filas.filter(function (r) { return nf(r) < ini; }).map(function (r) {
      if (r.indexOf('r="A2"') < 0) return r;
      return r.replace(/<c r="A2"([^>]*?)(?: t="\w+")?>[\s\S]*?<\/c>/, function (_, a) { return '<c r="A2"' + a.replace(/ t="\w+"/, '') + ' t="inlineStr"><is><t>GASTOS Remisionado de REFACCIONES SEMANA ' + xml(periodo(meta.semana)) + '</t></is></c>'; });
    });
    var despues = filas.filter(function (r) { return nf(r) > ultV; }).map(function (r) {
      var a = nf(r), x = mover(r, a, a + delta);
      if (conTot && a === finV) x = x.replace(new RegExp('(<c r="P' + (a + delta) + '"[^>]*>(?:<f>[\\s\\S]*?</f>))<v>[^<]*</v>'), '$1<v>' + r2(total) + '</v>');
      return x;
    });
    sh = sh.slice(0, i0) + antes.concat(nuevas, despues).join('') + sh.slice(i1);
    sh = sh.replace(/<dimension ref="([A-Z]+\d+):([A-Z]+)(\d+)"\/>/, function (_, a, c, f) { return '<dimension ref="' + a + ':' + c + Math.max(+f + delta, ultN + 1) + '"/>'; });
    sh = sh.replace(/<xm:sqref>([^<]*)<\/xm:sqref>/g, function (_, q) { var c = q.match(/^([A-Z]+)/)[1]; return '<xm:sqref>' + c + ini + ':' + c + ultN + '</xm:sqref>'; });
    zip.file(rutaH, sh);
    var fin = conTot ? ultN + 1 : ultN;
    tb = tb.replace('ref="A' + cab + ':' + colF + finV + '"', 'ref="A' + cab + ':' + colF + fin + '"').replace(/(<autoFilter ref="[A-Z]+\d+:[A-Z]+)\d+"/, '$1' + ultN + '"');
    zip.file(rutaT, tb);
    wb = wb.replace(/(SEMANA'?!\$[A-Z]+\$\d+:\$[A-Z]+\$)\d+/i, '$1' + ultN).replace(/<calcPr ([^>]*?)\/>/, function (_, a) { return '<calcPr ' + a.replace(/fullCalcOnLoad="\d"\s*/, '') + ' fullCalcOnLoad="1"/>'; });
    zip.file('xl/workbook.xml', wb);
    // El orden de cálculo viejo ya no corresponde a los renglones nuevos; Excel lo rehace solo.
    if (zip.file('xl/calcChain.xml')) {
      zip.remove('xl/calcChain.xml');
      zip.file('xl/_rels/workbook.xml.rels', rels.replace(/<Relationship [^>]*calcChain[^>]*\/>/, ''));
      zip.file('[Content_Types].xml', (await leer('[Content_Types].xml')).replace(/<Override [^>]*calcChain[^>]*\/>/, ''));
    }
    return { zip: zip, total: r2(total) };
  }

  var motor = { norm: norm, num: num, lunes: lunes, masDias: masDias, periodo: periodo, subtotal: subtotal, leerFormato: leerFormato, buscarEstacion: buscarEstacion, estacionDe: estacionDe, sugerirClave: sugerirClave, folioDe: folioDe, buscarCierre: buscarCierre, validar: validar, ordenar: ordenar, generar: generar };
  if (typeof module !== 'undefined' && module.exports) { module.exports = motor; return; }

  /* ═════════ 2. Pantalla ═════════ */
  if (raiz.opsOpexPetro) return;
  raiz.opsOpexPetro = { motor: motor };
  var TABLA = 'ops_opex_petro', POR_PAG = 25;
  var UNIDADES = ['PIEZA', 'SERVICIO', 'METRO', 'LITRO', 'KIT', 'JUEGO', 'KG'];

  function iniciar() {
    var M = raiz.tcMod; if (!M || !raiz.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc;
    var S = { semana: masDias(lunes(M.hoy()), -7), doc: null, version: null, cat: null, plantilla: null, buf: null, otras: [], cierres: null, q: '', solo: 'todas', pag: 0, sucio: false, ocupado: '' };
    var box = null, consec = 0;
    function llave() { return 'p' + Date.now().toString(36) + (consec++).toString(36); }
    function api() { return raiz.opsOsApi || {}; }
    function puedeVer() { try { return !!api().veDinero(); } catch (e) { return false; } }
    function puedeEditar() { try { return !!api().puedeGestionar(); } catch (e) { return false; } }
    function msj(e) { return (e && e.message) || String(e); }
    function vacioDoc() { return { partidas: [], estatus: 'borrador', fechaRep: M.hoy(), numero: '', quitadas: [], historial: [] }; }

    /* ── Datos ── */
    async function cargar() {
      var c = await M.sb(), r = await c.from(TABLA).select('*').order('id', { ascending: false }).limit(30);
      if (r.error) throw r.error;
      var filas = r.data || [], pl = filas.find(function (x) { return x.id === 'formato'; });
      if (!pl) { var z = await c.from(TABLA).select('*').eq('id', 'formato').maybeSingle(); if (z.error) throw z.error; pl = z.data; }
      S.plantilla = pl ? pl.datos.archivo : null; S.cat = pl ? pl.datos.cat : null;
      S.otras = filas.filter(function (x) { return x.id !== 'formato' && x.id !== S.semana; });
      var act = filas.find(function (x) { return x.id === S.semana; });
      if (!act) { var y = await c.from(TABLA).select('*').eq('id', S.semana).maybeSingle(); if (y.error) throw y.error; act = y.data; }
      S.doc = act ? Object.assign(vacioDoc(), act.datos) : vacioDoc(); S.version = act ? act.actualizado_en : null; S.sucio = false;
      if (!S.doc.numero) { var ant = S.otras.find(function (x) { return x.id < S.semana && x.datos.numero; }); S.doc.numero = ant ? ant.datos.numero : ''; }
    }
    async function guardar(accion) {
      var c = await M.sb(), u = M.usuario(), en = new Date().toISOString();
      var d = Object.assign({}, S.doc, { historial: (S.doc.historial || []).concat(accion ? [M.historialItem(accion, S.doc.partidas.length + ' partidas · ' + M.money(total()))] : []).slice(-60) });
      var fila = { id: S.semana, datos: d, actualizado_por: u.correo, actualizado_en: en }, r;
      if (S.version) r = await c.from(TABLA).update(fila).eq('id', S.semana).eq('actualizado_en', S.version).select('actualizado_en');
      else r = await c.from(TABLA).insert(fila).select('actualizado_en');
      if (r.error && r.error.code !== '23505') throw r.error;
      if (r.error || !r.data || !r.data.length) throw new Error('Otra persona cambió esta semana mientras la editabas (o tu usuario no tiene permiso). Recarga la semana antes de guardar para no borrar su trabajo.');
      S.doc = d; S.version = r.data[0].actualizado_en; S.sucio = false;
    }
    function total() { return S.doc.partidas.reduce(function (a, p) { return a + subtotal(p); }, 0); }
    function aprendidas() {
      var a = Object.assign({}, (S.cat && S.cat.aprendidas) || {});
      S.otras.slice().reverse().forEach(function (x) { (x.datos.partidas || []).forEach(function (p) { if (p.clave && !p.claveSug) a[norm(p.desc)] = p.clave; }); });
      return a;
    }
    function enviadas() { var e = {}; S.otras.forEach(function (x) { (x.datos.partidas || []).forEach(function (p) { e[[txt(p.folio).toUpperCase().replace(/\s/g, ''), p.est, norm(p.desc)].join('|')] = periodo(x.id); }); }); return e; }

    async function cierres(forzar) {
      if (S.cierres && !forzar) return S.cierres;
      if (typeof raiz.opsCbCierres !== 'function') throw new Error('Operaciones todavía no termina de cargar. Espera unos segundos.');
      var l = await raiz.opsCbCierres({ desde: masDias(S.semana, -60), hasta: masDias(S.semana, 20), forzar: !!forzar });
      S.cierres = l.filter(function (c) { return /petro\s*(seven|siete|7|max)|petromax/i.test([c.cliente, c.razonSocial].join(' ')); });
      return S.cierres;
    }
    async function aspel(cve, tip) {
      var c = await M.sb(), r = await c.rpc('aspel_pedido_operaciones', { p_cve: cve, p_tip: tip });
      if (r.error) throw r.error; return r.data;
    }

    // Trae las partidas de los servicios elegidos. No repite lo que ya está ni lo que se quitó a mano.
    async function traer(lista) {
      var docs = {}, sinDoc = [], nuevas = 0, notas = [], ap = aprendidas();
      var ya = {}; S.doc.partidas.forEach(function (p) { if (p.src) ya[p.src] = 1; }); (S.doc.quitadas || []).forEach(function (k) { ya[k] = 1; });
      lista.forEach(function (c) {
        var ds = c.cotizacion && !(c.cotizacionAspel && c.cotizacionAspel.cancelada) ? [['C', txt(c.cotizacion)]] : (c.pedidos || []).filter(function (p) { return /^[A-Z]{2,4}\d{4,}/i.test(p.folio || ''); }).map(function (p) { return ['P', txt(p.folio)]; });
        if (!ds.length) { sinDoc.push(c); return; }
        ds.forEach(function (d) { var k = d.join('|'); (docs[k] = docs[k] || []).push(c); });
      });
      var meter = function (o) { if (ya[o.src]) return; ya[o.src] = 1; o.k = llave(); S.doc.partidas.push(o); nuevas++; };
      var deCobro = function (c) {
        if (!c.cobro || !c.cobro.si) return false;
        var e = buscarEstacion(S.cat, c.pl, c.estacion), desc = txt(c.cobro.concepto) || txt(c.servicio), s = sugerirClave(ap, desc);
        meter({ src: 'f:' + c.id, folioId: c.id, folio: folioDe(c), est: e ? e.nombre : '', clave: s.clave, claveSug: s.sugerida, desc: desc.toUpperCase(), cant: 1, unidad: s.clave === '600927' ? 'SERVICIO' : 'PIEZA', pu: num(c.cobro.monto), obs: desc.toUpperCase(), doc: '' });
        return true;
      };
      var sinCobro = sinDoc.filter(function (c) { return !deCobro(c); }).length;
      for (var k of Object.keys(docs)) {
        var t = k.split('|'), cs = docs[k], d = null;
        try { d = await aspel(t[1], t[0]); } catch (e) { notas.push(t[1] + ': ' + msj(e)); }
        var ps = d && !d.error && d.partidas_sincronizadas ? d.partidas || [] : [];
        if (!ps.length) { notas.push((t[0] === 'C' ? 'Cotización ' : 'Pedido ') + t[1] + ' sin partidas en el portal'); cs.forEach(deCobro); continue; }
        var suma = ps.reduce(function (a, x) { return a + num(x.importe); }, 0), tot = num(d.total);
        if (tot && Math.abs(suma * 1.16 - tot) > 1) notas.push(t[1] + ': revisa que los precios vayan sin IVA (partidas ' + M.money(suma) + ', total en Aspel ' + M.money(tot) + ')');
        // Una cotización semanal cubre varias estaciones: ahí la estación se elige a mano.
        var uno = cs.length === 1 ? cs[0] : null, e = uno && buscarEstacion(S.cat, uno.pl, uno.estacion);
        if (!uno) notas.push(t[1] + ' cubre ' + cs.length + ' servicios: asigna estación y O.S. a sus partidas');
        ps.forEach(function (x, i) {
          var desc = txt(x.extra || x.descripcion).replace(/\s+/g, ' ').toUpperCase(), cant = num(x.cant); if (!desc || !cant) return;
          var s = sugerirClave(ap, desc), gen = GENERICAS.indexOf(s.clave) >= 0;
          meter({ src: 'a:' + k + '|' + i, folioId: uno ? uno.id : '', folio: uno ? folioDe(uno) : '', est: e ? e.nombre : '', clave: s.clave, claveSug: s.sugerida, desc: desc, cant: cant, unidad: s.clave === '600927' ? 'SERVICIO' : 'PIEZA', pu: r2(num(x.importe) / cant), obs: gen ? desc : '', doc: t[1] });
        });
      }
      if (nuevas) S.sucio = true;
      return { nuevas: nuevas, notas: notas, sinCobro: sinCobro };
    }
    function ligar() {
      if (!S.cierres || !S.cat) return;
      S.doc.partidas.forEach(function (p) {
        var c = p.folioId ? S.cierres.find(function (x) { return x.id === p.folioId; }) : buscarCierre(p, S.cierres, S.cat);
        if (c) { p.folioId = c.id; p.folioCierre = /^MC/i.test(txt(c.idCliente)) ? txt(c.idCliente).toUpperCase() : ''; }
      });
    }

    /* ── Archivos ── */
    function script(url) { return new Promise(function (ok, mal) { var s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = function () { mal(new Error('No se pudo cargar una librería. Revisa tu internet.')); }; document.head.appendChild(s); }); }
    async function zipLib() { if (!raiz.JSZip) await script('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'); return raiz.JSZip; }
    async function formato() {
      if (S.buf) return S.buf; if (!S.plantilla) throw new Error('Primero sube el formato de Petro.');
      var c = await M.sb(), r = await c.storage.from('finanzas-docs').download(S.plantilla.path); if (r.error) throw r.error;
      return (S.buf = await r.data.arrayBuffer());
    }
    function bajar(blob, nombre) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); }
    function nombre() { return ('PETRO ' + (txt(S.doc.numero) ? txt(S.doc.numero) + ' ' : '') + 'OPEX ' + periodo(S.semana) + ' CHIHUAHUA').replace(/[^A-Za-z0-9 _-]/g, '').replace(/ /g, '_'); }
    function elegir(acepta) { return new Promise(function (ok) { var i = document.createElement('input'); i.type = 'file'; i.accept = acepta; i.onchange = function () { ok(i.files[0] || null); }; i.click(); }); }

    async function subirFormato() {
      var f = await elegir('.xlsx'); if (!f) return;
      await ocupar('Leyendo el formato de Petro…', async function () {
        var buf = await f.arrayBuffer(), l = leerFormato(raiz.XLSX, buf), ap = Object.assign({}, (S.cat && S.cat.aprendidas) || {});
        await zipLib().then(function (Z) { return generar(Z, buf, [{ est: l.estaciones[0].nombre, folio: 'PRUEBA', desc: 'PRUEBA', cant: 1, pu: 1, unidad: 'PIEZA', clave: '601170' }], { semana: S.semana, fechaRep: M.hoy(), cat: l }); });
        l.partidas.forEach(function (p) { if (p.clave) ap[norm(p.desc)] = p.clave; });
        var a = await M.subir(f, 'opex-petro'), c = await M.sb(), cat = { estaciones: l.estaciones, claves: l.claves, aprendidas: ap };
        var r = await c.from(TABLA).upsert({ id: 'formato', datos: { archivo: a, cat: cat }, actualizado_por: M.usuario().correo, actualizado_en: new Date().toISOString() }, { onConflict: 'id' });
        if (r.error) throw r.error;
        S.plantilla = a; S.cat = cat; S.buf = buf;
      });
    }
    async function importar() {
      var f = await elegir('.xlsx'); if (!f) return;
      if (S.doc.partidas.length && !confirm('Se agregarán las partidas del Excel a las ' + S.doc.partidas.length + ' que ya hay en esta semana. ¿Continuar?')) return;
      await ocupar('Leyendo el Excel…', async function () {
        var l = leerFormato(raiz.XLSX, await f.arrayBuffer()); if (!l.partidas.length) throw new Error('El Excel no trae partidas.');
        l.partidas.forEach(function (p) { var o = Object.assign({}, p, { k: llave(), src: '', doc: '' }); delete o.fechaRep; S.doc.partidas.push(o); });
        S.sucio = true;
        try { await cierres(false); } catch (e) { console.warn('[opex] cierres', msj(e)); }
      });
    }
    function revisarAntes() {
      var v = avisos(), err = S.doc.partidas.filter(function (p) { return (v[p.k] || []).some(function (a) { return a.n === 'error'; }); }).length;
      if (!S.doc.partidas.length) { alert('Esta semana todavía no tiene partidas.'); return false; }
      if (!S.doc.fechaRep) { alert('Elige la fecha de reporte.'); return false; }
      if (!fechaOk() && !confirm('La fecha de reporte (' + M.fecha(S.doc.fechaRep) + ') no corresponde a esta semana. ¿Bajar así?')) return false;
      return !err || confirm(err + ' partida(s) tienen datos por corregir (en rojo). ¿Bajar así de todos modos?');
    }
    function fechaOk() { var d = M.diasEntre(masDias(S.semana, 6), S.doc.fechaRep); return d != null && d >= -6 && d <= 31; }
    async function excel() {
      if (!revisarAntes()) return;
      await ocupar('Armando el Excel…', async function () {
        var Z = await zipLib(), r = await generar(Z, await formato(), ordenar(S.doc.partidas), { semana: S.semana, fechaRep: S.doc.fechaRep, cat: S.cat });
        bajar(await r.zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nombre() + '.xlsx');
      });
    }

    // Foto lista para el PDF: respeta la orientación del celular y baja el peso.
    async function foto(url, lado, cal) {
      var b = await (await fetch(url)).blob(); if (!/^image\//.test(b.type)) return null;
      var im = await createImageBitmap(b, { imageOrientation: 'from-image' }), e = Math.min(1, lado / Math.max(im.width, im.height));
      var cv = document.createElement('canvas'); cv.width = Math.round(im.width * e); cv.height = Math.round(im.height * e);
      var g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); im.close();
      return { d: cv.toDataURL('image/jpeg', cal), w: cv.width, h: cv.height };
    }
    async function pdf() {
      if (!S.doc.partidas.length) { alert('Esta semana todavía no tiene partidas.'); return; }
      if (!raiz.jspdf) { alert('No cargó la librería de PDF. Recarga la página.'); return; }
      await ocupar('Juntando evidencias…', async function () {
        await cierres(false); ligar();
        var grupos = [], idx = {};
        ordenar(S.doc.partidas).forEach(function (p) { var k = txt(p.folio) + '|' + p.est; if (idx[k] == null) { idx[k] = grupos.length; grupos.push({ folio: p.folio, est: p.est, ps: [], ids: {} }); } var g = grupos[idx[k]]; g.ps.push(p); if (p.folioId) g.ids[p.folioId] = 1; });
        var doc = new raiz.jspdf.jsPDF({ unit: 'mm', format: 'letter' }), W = 216, H = 279, X = 14, faltan = [], primera = true;
        var hoja = function (g, sub) { if (!primera) doc.addPage(); primera = false; doc.setFillColor(29, 46, 115); doc.rect(0, 0, W, 20, 'F'); doc.setTextColor(255); doc.setFont('helvetica', 'bold'); doc.setFontSize(13); doc.text((g.folio || 'SIN O.S. NI FOLIO') + '  |  ' + txt(g.est), X, 9); doc.setFont('helvetica', 'normal'); doc.setFontSize(9); doc.text(sub, X, 15.5); doc.setTextColor(30); };
        var poner = function (f, x, y, w, h) { var e = Math.min(w / f.w, h / f.h), a = f.w * e, b = f.h * e; doc.addImage(f.d, 'JPEG', x + (w - a) / 2, y + (h - b) / 2, a, b); };
        for (var i = 0; i < grupos.length; i++) {
          var g = grupos[i], pend = []; avance('Evidencias ' + (i + 1) + ' de ' + grupos.length + '…');
          hoja(g, 'OPEX Petro Seven · semana ' + periodo(S.semana)); doc.outline.add(null, (g.folio || 'Sin folio') + ' - ' + txt(g.est), { pageNumber: doc.getNumberOfPages() });
          var y = 30; doc.setFontSize(10);
          g.ps.forEach(function (p) { var t = doc.splitTextToSize(num(p.cant) + ' ' + txt(p.unidad) + '  -  ' + txt(p.desc), W - 2 * X); if (y + t.length * 5 > H - 30) { hoja(g, 'Continuación'); y = 30; doc.setFontSize(10); } doc.text(t, X, y); y += t.length * 5 + 1.5; });
          var os = [], fo = [], otros = 0;
          for (var id of Object.keys(g.ids)) { var ev; try { ev = await raiz.opsCbEvidencias(id); } catch (e) { pend.push('no se pudieron leer'); continue; } os = os.concat(ev.ordenes); fo = fo.concat(ev.fotos); otros += ev.otras.length; }
          var nOS = 0, nFo = 0, malas = 0;
          for (var a of os) { try { var f = await foto(a.url, 2000, 0.85); if (f) { hoja(g, 'Orden de servicio'); poner(f, 10, 24, W - 20, H - 32); nOS++; } else malas++; } catch (e) { malas++; } }
          for (var b of fo) { try { var q = await foto(b.url, 1200, 0.75); if (!q) { malas++; continue; } if (nFo % 4 === 0) hoja(g, 'Evidencia fotográfica'); poner(q, 10 + (nFo % 2) * 99, 25 + (Math.floor(nFo / 2) % 2) * 125, 96, 121); nFo++; } catch (e) { malas++; } }
          if (!nOS) pend.push('sin foto de la O.S.'); if (!nFo) pend.push('sin fotos'); if (malas + otros) pend.push((malas + otros) + ' archivo(s) que no son foto o no abrieron');
          if (pend.length) faltan.push((g.folio || 'Sin folio') + ' · ' + txt(g.est) + ': ' + pend.join(', '));
        }
        doc.save(nombre() + '_OS_y_evidencias.pdf');
        if (faltan.length) aviso('Revisa estas evidencias antes de mandar el PDF', faltan);
      });
    }

    /* ── Interfaz ── */
    function avance(t) { S.ocupado = t; var e = box && box.querySelector('[data-oc]'); if (e) { e.textContent = t; e.style.display = t ? '' : 'none'; } }
    async function ocupar(t, fn) {
      if (S.ocupado) return; avance(t); box.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
      try { await fn(); } catch (e) { console.error('[opex petro]', e); alert(msj(e)); } finally { S.ocupado = ''; pintar(); }
    }
    function aviso(t, l) { M.modal(t, '<ul style="margin:0;padding-left:18px;font-size:13px;line-height:1.7">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>', '<button type="button" class="tcm-b pri" data-x>Entendido</button>', 620); }
    function avisos() { return validar(S.doc.partidas, S.cat, { enviadas: enviadas(), conCierres: !!S.cierres }); }
    function salir() { return !S.sucio || confirm('Hay cambios sin guardar en esta semana. ¿Salir sin guardar?'); }

    async function abrir(el) {
      box = el;
      if (!puedeVer()) { el.innerHTML = M.vacio('Sin acceso', 'Esta pestaña muestra precios. Pide a un administrador acceso a «Dinero» en Operaciones.'); return; }
      if (S.sucio && S.doc) { pintar(); return; }
      el.innerHTML = M.skeleton(6);
      try { await cargar(); pintar(); } catch (e) {
        el.innerHTML = /ops_opex_petro/.test(msj(e)) && /schema cache|does not exist/.test(msj(e)) ? '<div class="tcm-err"><b>Falta crear la tabla</b>Corre una vez el archivo <b>ops_opex_petro.sql</b> en el editor SQL de Supabase y recarga.</div>' : M.errorHTML(e);
      }
    }
    async function irSemana(iso) { if (S.ocupado || !iso || !salir()) return; S.semana = lunes(iso); S.cierres = null; S.pag = 0; S.q = ''; S.solo = 'todas'; S.sucio = false; S.doc = null; await abrir(box); }

    function pintar() {
      if (!box || !S.doc) return;
      ligar();
      var ed = puedeEditar(), d = S.doc, v = avisos(), dis = ed ? '' : ' disabled';
      var con = function (n) { return d.partidas.filter(function (p) { return (v[p.k] || []).some(function (a) { return a.n === n; }); }).length; }, nE = con('error'), nA = con('aviso');
      var q = norm(S.q), lista = ordenar(d.partidas).filter(function (p) { if (S.solo !== 'todas' && !(v[p.k] || []).some(function (a) { return a.n === S.solo; })) return false; return !q || norm([p.folio, p.est, p.clave, p.desc, p.doc].join(' ')).indexOf(q) >= 0; });
      var pags = Math.max(1, Math.ceil(lista.length / POR_PAG)); if (S.pag >= pags) S.pag = pags - 1;
      var ver = lista.slice(S.pag * POR_PAG, (S.pag + 1) * POR_PAG), ests = {}; d.partidas.forEach(function (p) { if (p.est) ests[p.est] = 1; });
      var btn = function (a, t, tip, c, off) { return '<button type="button" class="tcm-b ' + (c || '') + '" data-a="' + a + '" title="' + esc(tip) + '"' + (off ? ' disabled' : '') + '>' + t + '</button>'; };
      var kpi = function (f, t, n, s) { return '<button type="button" class="tcm-kpi" data-solo="' + f + '"' + (S.solo === f && f !== 'todas' ? ' style="border-color:#1D2E73"' : '') + '><small>' + t + '</small><b>' + n + '</b><span>' + s + '</span></button>'; };
      box.innerHTML =
        '<div class="tcm-hd"><div><h3>OPEX semanal de Petro Seven</h3><p>Cada refacción o servicio que se cobra a Petro va en un renglón. <b>1)</b> Elige la semana. <b>2)</b> Jala los servicios. <b>3)</b> Corrige lo marcado. <b>4)</b> Baja el Excel de Petro y el PDF de evidencias.</p></div>' +
        '<div class="tcm-acc">' + btn('ant', '‹', 'Semana anterior') + '<input type="date" class="tcm-in" data-sem value="' + S.semana + '" title="Elige cualquier día de la semana">' + btn('sig', '›', 'Semana siguiente') + '</div></div>' +
        '<div style="font-weight:800;color:#1D2E73;margin-bottom:10px">Semana ' + esc(periodo(S.semana)) + ' ' + masDias(S.semana, 6).slice(0, 4) + ' ' + M.badge(d.estatus === 'enviada' ? 'Enviada a Petro' : 'Borrador', d.estatus === 'enviada' ? 'ok' : 'gris') + (S.sucio ? ' ' + M.badge('Cambios sin guardar', 'warn') : '') + '</div>' +
        (S.cat ? '' : '<div class="tcm-note"><b>Falta el formato de Petro.</b> Sube el Excel de cualquier semana anterior: de ahí se toman el diseño, las estaciones y las claves. Solo se hace una vez.</div>') +
        '<div class="tcm-note" data-oc style="display:none"></div>' +
        '<div class="tcm-kpis">' + kpi('todas', 'Total sin IVA', M.money(total()), d.partidas.length + ' partidas') + kpi('todas', 'Estaciones', Object.keys(ests).length, 'con cobro esta semana') + kpi('error', 'Por corregir', nE, 'falta un dato') + kpi('aviso', 'Por revisar', nA, 'confírmalas') + '</div>' +
        '<div class="tcm-bar">' + (ed ? btn('jalar', 'Jalar servicios de la semana', 'Trae los servicios de Petro cerrados en la semana y sus partidas de Aspel', 'pri', !S.cat) + btn('buscar', 'Agregar otro servicio', 'Busca un servicio cerrado en otra fecha', '', !S.cat) + btn('nueva', 'Agregar renglón', 'Captura una partida a mano', '', !S.cat) + btn('importar', 'Importar Excel', 'Mete las partidas de un Excel de Petro ya lleno', '', !S.cat) + btn('formato', S.cat ? 'Cambiar formato' : 'Subir formato de Petro', 'Excel de Petro que se usa como machote', S.cat ? '' : 'pri') : '') + '</div>' +
        '<div class="tcm-bar"><label class="tcm-muted">Fecha de reporte <input type="date" class="tcm-in" data-doc="fechaRep" value="' + esc(d.fechaRep) + '"' + dis + (fechaOk() ? '' : ' style="border-color:#DC2626"') + '></label>' + (fechaOk() ? '' : M.badge('La fecha no corresponde a la semana', 'bad')) +
        '<label class="tcm-muted" title="Número que va en el nombre del archivo, ej. 111">No. para el archivo <input class="tcm-in" data-doc="numero" style="width:80px" value="' + esc(d.numero) + '"' + dis + '></label>' +
        '<input class="tcm-in" data-q placeholder="Buscar estación, O.S., folio, descripción…" value="' + esc(S.q) + '" style="flex:1;min-width:200px">' + (S.solo !== 'todas' ? btn('todas', 'Ver todas', 'Quitar el filtro') : '') + '</div>' +
        (ver.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Estación</th><th>O.S. / Folio</th><th>Clave</th><th>Descripción</th><th>Cant.</th><th>Unidad</th><th>P.U. sin IVA</th><th class="r">Subtotal</th><th></th></tr></thead><tbody>' + ver.map(function (p) { return fila(p, v[p.k] || [], dis); }).join('') + '</tbody></table></div>'
          : M.vacio(d.partidas.length ? 'Nada con ese filtro' : 'Esta semana está vacía', d.partidas.length ? 'Cambia la búsqueda.' : S.cat ? 'Da clic en «Jalar servicios de la semana» o importa un Excel ya lleno.' : 'Primero sube el formato de Petro.')) +
        (pags > 1 ? '<div class="tcm-bar" style="justify-content:flex-end;margin-top:10px">' + btn('pant', 'Anterior', 'Página anterior', '', !S.pag) + '<span class="tcm-muted">Página ' + (S.pag + 1) + ' de ' + pags + '</span>' + btn('psig', 'Siguiente', 'Página siguiente', '', S.pag >= pags - 1) + '</div>' : '') +
        '<div class="tcm-bar" style="margin-top:14px;justify-content:flex-end">' + btn('hist', 'Historial', 'Quién hizo qué') + (ed ? btn('guardar', 'Guardar', 'Guarda esta semana para todos', 'pri', !S.sucio) : '') + btn('excel', 'Excel de Petro', 'Baja el Excel en el formato de Petro', 'ok', !S.cat) + btn('pdf', 'PDF de evidencias', 'O.S. y fotos en el mismo orden del Excel', '') + (ed ? btn('enviada', d.estatus === 'enviada' ? 'Regresar a borrador' : 'Marcar como enviada', 'Solo cambia el estatus en el portal; no manda nada a Petro') : '') + '</div>';
      var dl = '<datalist id="opex-cl">' + ((S.cat && S.cat.claves) || []).map(function (c) { return '<option value="' + esc(c.clave) + '">' + esc(c.desc) + '</option>'; }).join('') + '</datalist><datalist id="opex-un">' + UNIDADES.map(function (u) { return '<option value="' + u + '">'; }).join('') + '</datalist>';
      box.insertAdjacentHTML('beforeend', dl);
      conectar();
    }
    function fila(p, av, dis) {
      var inp = function (c, w, x) { return '<input class="tcm-in" data-k="' + p.k + '" data-c="' + c + '" value="' + esc(p[c]) + '" title="' + esc(p[c]) + '" style="width:' + w + '" ' + (x || '') + dis + '>'; };
      var ops = ((S.cat && S.cat.estaciones) || []).filter(function (e) { return e.mercado === MERCADO; }).sort(function (a, b) { return a.nombre.localeCompare(b.nombre, 'es'); });
      if (p.est && !ops.some(function (e) { return e.nombre === p.est; })) ops = [{ nombre: p.est }].concat(ops);
      return '<tr><td><select class="tcm-se" data-k="' + p.k + '" data-c="est" style="width:150px"' + dis + '><option value="">Elige…</option>' + ops.map(function (e) { return '<option value="' + esc(e.nombre) + '"' + (e.nombre === p.est ? ' selected' : '') + '>' + esc(e.nombre) + '</option>'; }).join('') + '</select></td>' +
        '<td>' + inp('folio', '105px') + (p.doc ? '<small>Aspel ' + esc(p.doc) + '</small>' : '') + '</td><td>' + inp('clave', '112px', 'list="opex-cl"') + '</td>' +
        '<td style="min-width:260px">' + inp('desc', '100%') + av.map(function (a) { return '<small style="color:' + (a.n === 'error' ? '#B91C1C' : '#B45309') + ';font-weight:700">' + esc(a.t) + '</small>'; }).join('') + '</td>' +
        '<td>' + inp('cant', '62px', 'inputmode="decimal"') + '</td><td>' + inp('unidad', '112px', 'list="opex-un"') + '</td><td>' + inp('pu', '92px', 'inputmode="decimal"') + '</td><td class="r"><b>' + M.money(subtotal(p)) + '</b></td>' +
        '<td class="tcm-ac">' + (dis ? '' : (p.claveSug ? '<button type="button" class="tcm-ib" data-ok="' + p.k + '" title="La clave propuesta es correcta">' + M.svg(M.IC.ok, 14) + '</button>' : '') + '<button type="button" class="tcm-ib" data-del="' + p.k + '" title="Quitar este renglón">' + M.svg(M.IC.no, 14) + '</button>') + '</td></tr>';
    }
    function partida(k) { return S.doc.partidas.find(function (p) { return p.k === k; }); }

    function conectar() {
      var on = function (sel, ev, fn) { box.querySelectorAll(sel).forEach(function (e) { e[ev] = function () { fn(e); }; }); };
      on('[data-a]', 'onclick', function (e) { acciones[e.getAttribute('data-a')](); });
      on('[data-solo]', 'onclick', function (e) { S.solo = e.getAttribute('data-solo'); S.pag = 0; pintar(); });
      on('[data-sem]', 'onchange', function (e) { irSemana(e.value); });
      on('[data-doc]', 'onchange', function (e) { S.doc[e.getAttribute('data-doc')] = e.value.trim(); S.sucio = true; pintar(); });
      on('[data-c]', 'onchange', function (e) {
        var p = partida(e.getAttribute('data-k')), c = e.getAttribute('data-c'); if (!p) return;
        if (c === 'desc' && p.obs === p.desc) p.obs = e.value.trim();
        p[c] = c === 'cant' || c === 'pu' ? num(e.value) : c === 'est' ? e.value : e.value.trim();
        if (c === 'clave') { p.claveSug = false; p.obs = GENERICAS.indexOf(p.clave) >= 0 ? p.desc : ''; }
        if (c === 'est' || c === 'folio') { p.folioId = ''; p.folioCierre = ''; }
        S.sucio = true; setTimeout(pintar, 0);
      });
      on('[data-ok]', 'onclick', function (e) { var p = partida(e.getAttribute('data-ok')); if (p) { p.claveSug = false; S.sucio = true; pintar(); } });
      on('[data-del]', 'onclick', function (e) {
        var p = partida(e.getAttribute('data-del')); if (!p || !confirm('¿Quitar «' + p.desc + '» de esta semana?')) return;
        S.doc.partidas = S.doc.partidas.filter(function (x) { return x !== p; }); if (p.src) S.doc.quitadas = (S.doc.quitadas || []).concat([p.src]); S.sucio = true; pintar();
      });
      var qi = box.querySelector('[data-q]'); qi.oninput = function () { S.q = qi.value; S.pag = 0; clearTimeout(qi._t); qi._t = setTimeout(function () { pintar(); var x = box.querySelector('[data-q]'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 300); };
    }

    var acciones = {
      ant: function () { irSemana(masDias(S.semana, -7)); }, sig: function () { irSemana(masDias(S.semana, 7)); },
      pant: function () { S.pag--; pintar(); }, psig: function () { S.pag++; pintar(); }, todas: function () { S.solo = 'todas'; pintar(); },
      formato: subirFormato, importar: importar, excel: excel, pdf: pdf,
      jalar: function () {
        return ocupar('Buscando servicios de Petro y sus partidas en Aspel…', async function () {
          var fin = masDias(S.semana, 6), l = (await cierres(true)).filter(function (c) { var f = txt(c.cierre).slice(0, 10); return f >= S.semana && f <= fin; });
          var r = await traer(l), n = ['Servicios de Petro cerrados en la semana: ' + l.length, 'Partidas nuevas: ' + r.nuevas];
          if (r.sinCobro) n.push('Sin cobro ni documento de Aspel ligado: ' + r.sinCobro + ' (no se agregaron)');
          aviso('Resultado', n.concat(r.notas));
        });
      },
      buscar: function () {
        return ocupar('Cargando servicios…', async function () {
          var l = await cierres(false), ov = M.modal('Agregar un servicio de Petro', '<input class="tcm-in" data-b placeholder="Buscar estación, O.S. o folio…" style="width:100%;margin-bottom:10px"><div data-l></div>', '', 720);
          var pinta = function (t) {
            var q = norm(t), x = l.filter(function (c) { return !q || norm([c.estacion, c.os, c.idCliente, c.servicio].join(' ')).indexOf(q) >= 0; }).slice(0, 60);
            ov.querySelector('[data-l]').innerHTML = x.length ? '<div class="tcm-tw" style="max-height:50vh"><table class="tcm-tb"><tbody>' + x.map(function (c) { return '<tr><td>' + M.fecha(txt(c.cierre).slice(0, 10)) + '</td><td><b>' + esc(c.estacion) + '</b><small>' + esc([c.os && 'O.S. ' + c.os, c.idCliente, c.servicio].filter(Boolean).join(' · ')) + '</small></td><td class="tcm-ac"><button type="button" class="tcm-b" data-id="' + esc(c.id) + '">Agregar</button></td></tr>'; }).join('') + '</tbody></table></div>' : M.vacio('Sin resultados', 'Solo salen servicios cerrados de Petro cercanos a esta semana.');
            ov.querySelectorAll('[data-id]').forEach(function (b) { b.onclick = function () { var c = l.find(function (y) { return y.id === b.getAttribute('data-id'); }); ov.remove(); ocupar('Trayendo partidas…', async function () {
              var r = await traer([c]);
              if (!r.nuevas && r.sinCobro) { var e = buscarEstacion(S.cat, c.pl, c.estacion); S.doc.partidas.push({ k: llave(), src: '', folioId: c.id, folio: folioDe(c), est: e ? e.nombre : '', clave: '', desc: '', cant: 1, unidad: 'PIEZA', pu: 0, obs: '', doc: '' }); S.sucio = true; r.notas.push('El servicio no tiene cobro ni documento de Aspel: agregué un renglón para que lo captures.'); }
              else if (!r.nuevas) r.notas.push('Sus partidas ya estaban en esta semana o se habían quitado.');
              if (r.notas.length) aviso('Resultado', r.notas);
            }); }; });
          };
          pinta(''); ov.querySelector('[data-b]').oninput = function () { pinta(this.value); };
        });
      },
      nueva: function () { S.doc.partidas.push({ k: llave(), src: '', folioId: '', folio: '', est: '', clave: '', desc: '', cant: 1, unidad: 'PIEZA', pu: 0, obs: '', doc: '' }); S.sucio = true; S.q = ''; S.solo = 'todas'; S.pag = 0; pintar(); },
      guardar: function () { return ocupar('Guardando…', function () { return guardar('Guardó la semana'); }); },
      enviada: function () {
        var va = S.doc.estatus !== 'enviada'; if (va && !revisarAntes()) return;
        return ocupar('Guardando…', async function () { var a = S.doc.estatus; S.doc.estatus = va ? 'enviada' : 'borrador'; try { await guardar(va ? 'Marcó como enviada a Petro' : 'Regresó a borrador'); } catch (e) { S.doc.estatus = a; throw e; } });
      },
      hist: function () { M.modal('Historial de la semana', M.historialHTML(S.doc.historial), '', 520); }
    };
    raiz.addEventListener('beforeunload', function (e) { if (S.sucio) { e.preventDefault(); e.returnValue = ''; } });

    raiz.tcRegistrarModulo({
      id: 'ops-opex-petro', titulo: 'OPEX Petro Seven', orden: 21,
      icono: 'M4 3h16v18H4zM4 9h16M4 15h16M10 3v18',
      ayuda: 'Arma cada semana el Excel de OPEX de Petro Seven con sus evidencias',
      areas: ['Operaciones'], visible: puedeVer, abrir: abrir
    });
  }
  iniciar();
})(typeof window !== 'undefined' ? window : globalThis);
