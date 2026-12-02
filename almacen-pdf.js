/* ============================================================================
 * almacen-pdf.js · Módulo de Surtido — Camino de PDF (formato CHH)
 * ----------------------------------------------------------------------------
 * Responsabilidad ÚNICA: subir un PDF de pedido (formato CHH), leerlo con
 * pdf.js, extraer cliente / folio / productos / cantidades, dejar que el
 * usuario REVISE y CONFIRME, y crear un documento en la colección `surtidos`
 * de Firestore con el mismo esquema que consume el portal y la TV.
 *
 * Depende de globals del portal: window.db, window.auth, window.nombreUsuario.
 * Expone: window.abrirSurtidoPDF()
 *
 * (2-dic-2026) PRIMERA OPCIÓN: jalar el pedido directo de Aspel SAE. Al abrir,
 * se listan los pedidos de Aspel que aún no están en el portal (función de
 * Supabase aspel_pedidos_pendientes_portal) y al elegir uno se llenan solos
 * folio, cliente, total y partidas (aspel_pedido_operaciones). Subir el PDF
 * queda como segunda opción.
 *
 * Esquema `surtidos` (igual que pedidos-almacen.html):
 *   { folio, cliente, vendedor, prioridad, estado:'pendiente',
 *     productos:[{clave,cant,desc}], origen:'pdf', createdAt, creadoPor }
 * ==========================================================================*/
(function () {
  'use strict';
 
  // ── Config compartida con la TV (SLA/prioridades) ──
  var PRIORIDADES = [
    { v: 'urgente',  t: 'Urgente' },
    { v: 'muy_alta', t: 'Muy alta' },
    { v: 'alta',     t: 'Alta' },
    { v: 'normal',   t: 'Normal' },
    { v: 'baja',     t: 'Baja' }
  ];
 
  // ── Destino de entrega (mismo esquema que lee Almac\u00e9n, en solo lectura, y la TV) ──
  var DESTINO_TIPOS = {
    recoger_oficinas:   'Recoger en oficinas Tecnocontrol',
    cliente_recoge:     'Cliente viene por \u00e9l',
    vendedor_recoge:    'Vendedor recoge en almac\u00e9n',
    queda_almacen:      'Se queda en almac\u00e9n',
    paqueteria:         'Enviar por paqueter\u00eda',
    entrega_chihuahua:  'Entrega en Chihuahua (estaci\u00f3n)',
    traslado_almacenes: 'Traslado entre almacenes'
  };
  var ALMACENES_FALLBACK = ['CHIHUAHUA','JU\u00c1REZ','PARRAL','MONTERREY','SONORA','JALISCO'];
  // Datos del remitente para la car\u00e1tula de env\u00edo (precargados, editables).
  var REMITENTE_DEFAULT = {
    nombre: 'Hedma Tecnocontrol',
    rfc: 'HTE1107133B3',
    direccion: 'Avenida Fuerza A\u00e9rea Mexicana N\u00fam. 7030',
    colonia: 'Tabalaopa',
    cp: '31376',
    ciudadEstado: 'Chihuahua, Chihuahua, M\u00e9xico',
    telefono: '614-484-2578'
  };
  // ── Clasificación del pedido (oct-2026) ──
  // La clave de cada partida decide a qué área va: Servicio y Viáticos → Operaciones,
  // PRO (mercancía sobre pedido) → Compras, el resto → Almacén. Las listas de claves,
  // las empresas y el WhatsApp de Compras se editan sin programar (botón "Claves").
  var CLASIF_DEFAULT = {
    clavesServicio: ['SERV','SERVEX','CALMV','CALST','CALMEDAF','1001','OPEYMTO','CUBICA','LIMPIEZATANQUE'],
    // (15-oct-2026) Además de la clave: si la DESCRIPCIÓN empieza con una de estas palabras, es servicio.
    // Así una clave nueva de servicio (ej. CUBICA, LIMPIEZATANQUE) ya no se queda en Almacén por error.
    // (16-oct-2026) Sin "CALIBRACION", "INSTALACION", "VERIFICACION" ni "MANTENIMIENTO": también se venden como
    // producto o los hace un proveedor externo (ej. calibración de TP-7 y cinta de Aprotec). Nuestras
    // calibraciones ya se reconocen por su clave (CALMV, CALST, CALMEDAF).
    palabrasServicio: ['SERVICIO','CUBICACION','LIMPIEZA DE TANQUE','INSPECCION','PRUEBA DE HERMETICIDAD','PRUEBAS DE HERMETICIDAD',
      'DESASOLVE','MANO DE OBRA','INTEGRIDAD MECANICA','CAMBIO DE CONTENEDOR'],
    clavesViaticos: ['VIA','VIAT','1002'],
    clavesPro: ['PRO'],
    whatsappCompras: '526141567795',
    nombreCompras: 'Ana (Compras)',
    empresas: [
      { clave: 'TECNOCONTROL', nombre: 'Hedma Tecnocontrol', buscar: ['HEDMA TECNOCONTROL','TECNOCONTROL','HTE1107133B3'] },
      { clave: 'JOMAR', nombre: 'JOMAR Verificaciones', buscar: ['JOMAR VERIFICACIONES','JOMAR','JVE120530F55'] }
    ]
  };
  var TIPOS_LINEA = { producto: 'Producto', servicio: 'Servicio', viaticos: 'Vi\u00e1ticos', pro: 'PRO (sobre pedido)' };
  var CLASIF_INFO = {
    productos:       { t: 'Solo productos',            c: '#0e7490', d: 'Flujo normal de Almac\u00e9n.' },
    servicio:        { t: 'Servicio sin piezas',       c: '#7c3aed', d: 'Va a Operaciones para programarse. En Almac\u00e9n solo aparece en la cola de servicios (seguimiento).' },
    servicio_piezas: { t: 'Servicio con piezas',       c: '#7c3aed', d: 'Va a Operaciones. Almac\u00e9n surte las piezas (no cuenta en m\u00e9tricas de Almac\u00e9n).' },
    pro:             { t: 'PRO \u00b7 sobre pedido',    c: '#b45309', d: 'Va a Compras para pedirse al proveedor, con seguimiento visible para el vendedor.' },
    pro_mixto:       { t: 'PRO + productos',           c: '#b45309', d: 'Las partidas PRO van a Compras; los productos normales siguen el flujo de Almac\u00e9n.' }
  };
  var _clasifCfg = null;
  function cargarClasif(forzar) {
    if (_clasifCfg && !forzar) return Promise.resolve(_clasifCfg);
    if (!window.tcSbDocs) return Promise.resolve(CLASIF_DEFAULT);
    return window.tcSbDocs.getDoc('config_portal', 'clasificacion_pedidos').then(function (snap) {
      _clasifCfg = Object.assign({}, CLASIF_DEFAULT, snap && snap.exists() ? snap.data() : {});
      return _clasifCfg;
    }).catch(function (e) { console.warn('[almacen-pdf] config de claves no disponible:', e && e.message); return CLASIF_DEFAULT; });
  }
  function normClave(c) { return String(c || '').trim().toUpperCase(); }
  function sinAcentos(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\s+/g, ' ').trim(); }
  function tipoLinea(p, cfg) {
    cfg = cfg || _clasifCfg || CLASIF_DEFAULT;
    var c = normClave(p.clave), d = String(p.desc || '').toUpperCase();
    var en = function (lista) { return (lista || []).map(normClave).indexOf(c) >= 0; };
    if (en(cfg.clavesPro)) return 'pro';
    if (en(cfg.clavesViaticos) || /VI[AÁ]TICO/.test(d)) return 'viaticos';
    if (en(cfg.clavesServicio) || /^SERVICIO\b/.test(d)) return 'servicio';
    var dn = sinAcentos(d);
    var palabras = (cfg.palabrasServicio || CLASIF_DEFAULT.palabrasServicio || []).map(sinAcentos).filter(Boolean);
    if (palabras.some(function (w) { return dn.indexOf(w) === 0; }) || /INGRESO DE PERSONAL/.test(dn)) return 'servicio';
    return 'producto';
  }
  function clasificarPedido(productos) {
    var hay = { producto: false, servicio: false, viaticos: false, pro: false };
    (productos || []).forEach(function (p) { hay[p.tipo || 'producto'] = true; });
    var ops = hay.servicio || hay.viaticos;
    if (ops) return (hay.producto || hay.pro) ? 'servicio_piezas' : 'servicio';
    if (hay.pro) return hay.producto ? 'pro_mixto' : 'pro';
    return 'productos';
  }
  // Empresa que emite el pedido: se busca en el encabezado (antes de "Datos del Cliente")
  function detectarEmpresa(texto, cfg) {
    cfg = cfg || _clasifCfg || CLASIF_DEFAULT;
    var lineas = String(texto || '').split('\n'), cab = [];
    for (var i = 0; i < lineas.length; i++) { if (/Datos\s+del\s+Cliente/i.test(lineas[i])) break; cab.push(lineas[i]); }
    var t = ' ' + cab.join(' ').toUpperCase().replace(/\s+/g, ' ') + ' ';
    var emp = cfg.empresas || [];
    for (var j = 0; j < emp.length; j++) {
      var b = emp[j].buscar || [emp[j].clave];
      for (var k = 0; k < b.length; k++) { if (b[k] && t.indexOf(String(b[k]).toUpperCase()) >= 0) return emp[j].clave; }
    }
    return '';
  }
  window.tcClasifPedidos = { cargar: cargarClasif, tipoLinea: tipoLinea, clasificar: clasificarPedido, info: CLASIF_INFO, tipos: TIPOS_LINEA };

  // Si almacen.js ya se carg\u00f3 en la p\u00e1gina, se reusa su funci\u00f3n; si no, se lee directo.
  function listaAlmacenes(){
    if (window.__almListaAlmacenes) return window.__almListaAlmacenes();
    return cargarFirestore().then(function(fs){
      if (!window.db) return ALMACENES_FALLBACK.slice();
      return fs.getDoc(fs.doc(window.db,'config','almacenes')).then(function(snap){
        var nombres = snap.exists() ? (snap.data()||{}).nombres : null;
        return (Array.isArray(nombres) && nombres.length) ? nombres : ALMACENES_FALLBACK.slice();
      }).catch(function(){ return ALMACENES_FALLBACK.slice(); });
    });
  }
  function agregarAlmacenNuevo(nombre){
    if (window.__almAgregarAlmacenGlobal) return window.__almAgregarAlmacenGlobal(nombre);
    return cargarFirestore().then(function(fs){
      if (!window.db) return;
      return fs.updateDoc(fs.doc(window.db,'config','almacenes'), { nombres: fs.arrayUnion(nombre) }).catch(function(){
        return fs.setDoc(fs.doc(window.db,'config','almacenes'), { nombres:[nombre] }, {merge:true});
      });
    });
  }

  // ── Catálogo maestro de estaciones de servicio (colección compartida con
  //    Ventas/Operaciones — fuente única de direcciones, ver estaciones_servicio).
  //    Se carga una sola vez por sesión de módulo y se reutiliza en memoria. ──
  var _estacionesCache = null; // null = aún no cargado; array = ya cargado (aunque esté vacío)
  // Invalidación pública: cualquier módulo que agregue/edite una estación en
  // `estaciones_servicio` (p.ej. logistica.js al crear una desde "nuevo cliente")
  // debe llamar esto justo después de guardar, para que este caché en memoria
  // no siga sirviendo la lista vieja durante el resto de la sesión.
  window.__almInvalidarCacheEstaciones = function(){ _estacionesCache = null; };
  function cargarCatalogoEstaciones(){
    if (_estacionesCache) return Promise.resolve(_estacionesCache);
    return cargarFirestore().then(function(fs){
      if (!window.db) return [];
      return window.tcCatEstacionesSnap().then(function(snap){
        var lista = [];
        snap.forEach(function(d){ lista.push(Object.assign({ id: d.id }, d.data())); });
        _estacionesCache = lista;
        return lista;
      }).catch(function(err){
        console.warn('[almacen-pdf] no se pudo cargar el catálogo de estaciones:', err);
        return [];
      });
    });
  }
 
  // ── Catálogo genérico de puntos de referencia (paquetería, plazas, almacenes
  //    propios, oficinas...) — un solo esquema simple {nombre,tipo,direccion,lat,lng}
  //    reutilizable en todos los destinos, para que el mapa ya no tenga que
  //    "adivinar" ubicaciones con un placeholder. Colección: puntos_referencia. ──
  var _puntosCache = null;
  window.__almInvalidarCachePuntos = function(){ _puntosCache = null; };
  // Exponer para reutilizar en Solicitud de material (ventas.js, flotilla-movil.js,
  // solicitud-material.html) sin duplicar el catálogo ni la geocodificación.
  window.tcCargarCatalogoEstaciones = function(){ return cargarCatalogoEstaciones(); };
  window.tcCargarCatalogoPuntos = function(){ return cargarCatalogoPuntos(); };
  window.tcGeocodificarDireccion = function(direccion){ return geocodificarDireccion(direccion); };
  window.tcCargarLeaflet = function(){ return cargarLeafletPunto(); };
  function cargarCatalogoPuntos(){
    if (_puntosCache) return Promise.resolve(_puntosCache);
    // puntos_referencia ya vive en Supabase (oct-2026)
    return window.tcSbDocs.getDocs('puntos_referencia').then(function(snap){
      var lista = [];
      snap.forEach(function(d){ lista.push(Object.assign({ id: d.id }, d.data())); });
      _puntosCache = lista;
      return lista;
    }).catch(function(err){
      console.warn('[almacen-pdf] no se pudo cargar el catálogo de puntos:', err);
      return [];
    });
  }
  function guardarPuntoNuevo(punto){
    var yo = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
    var nombreQuienGuarda = (window.nombreUsuario ? window.nombreUsuario(yo) : '') || yo || '—';
    return window.tcSbDocs.addDoc('puntos_referencia', Object.assign({
      creadoPor: String(nombreQuienGuarda||''),
      creadoEn: new Date().toISOString()
    }, punto)).then(function(ref){
      _puntosCache = null; // fuerza recarga la próxima vez que se abra el buscador
      return ref.id;
    });
  }
  function tipoPuntoLabel(t){
    return { paqueteria:'Paquetería', plaza:'Plaza', almacen:'Almacén', oficina:'Oficina', otro:'Otro' }[t] || 'Otro';
  }
  // Edita un punto ya existente del catálogo (perfil completo: teléfono, correo,
  // notas, fotos...), a diferencia de guardarPuntoNuevo que solo da de alta.
  function actualizarPunto(id, datos){
    var yo = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
    var nombreQuienGuarda = (window.nombreUsuario ? window.nombreUsuario(yo) : '') || yo || '—';
    return window.tcSbDocs.updateDoc('puntos_referencia', id, Object.assign({
      actualizadoPor: String(nombreQuienGuarda||''),
      actualizadoEn: new Date().toISOString()
    }, datos)).then(function(){
      _puntosCache = null;
    });
  }
  window.tcActualizarPunto = function(id, datos){ return actualizarPunto(id, datos); };
  // Reconoce una coordenada pegada desde Google Maps: "28.6353, -106.0889",
  // una URL con "@lat,lng" o "?q=lat,lng", etc. Nominatim (gratis) suele fallar
  // con direcciones de Chihuahua; este atajo deja usar el pin real de Google
  // Maps sin necesitar una API de pago: el usuario busca la dirección en Maps,
  // copia las coordenadas del pin y las pega aquí.
  function parsearCoordenadasPegadas(texto){
    texto = String(texto || '').trim();
    if (!texto) return null;
    var m = texto.match(/(-?\d{1,3}\.\d+)\s*[,\s]\s*(-?\d{1,3}\.\d+)/);
    if (!m) return null;
    var lat = parseFloat(m[1]), lng = parseFloat(m[2]);
    if (isNaN(lat) || isNaN(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
    return { lat: lat, lng: lng };
  }
  window.tcParsearCoordenadas = function(texto){ return parsearCoordenadasPegadas(texto); };
  // Geocodificación por dirección. Reusa la utilidad ya expuesta por Ventas si
  // está cargada en la página; si no, hace la consulta directo contra Nominatim.
  function geocodificarDireccion(direccion){
    if (window.__logGeocodificarDireccion) {
      return Promise.resolve(window.__logGeocodificarDireccion(direccion)).then(function(r){
        if (r && r.lat != null && r.lng != null) return { lat: +r.lat, lng: +r.lng };
        if (r && r.lat != null && r.lon != null) return { lat: +r.lat, lng: +r.lon };
        return geocodificarDireccionDirecto(direccion);
      }).catch(function(){ return geocodificarDireccionDirecto(direccion); });
    }
    return geocodificarDireccionDirecto(direccion);
  }
  function geocodificarDireccionDirecto(direccion){
    var url = 'https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=mx&q=' + encodeURIComponent(direccion);
    return fetch(url, { headers: { 'Accept-Language': 'es' } }).then(function(r){ return r.json(); })
      .then(function(arr){
        if (!arr || !arr.length) return null;
        return { lat: parseFloat(arr[0].lat), lng: parseFloat(arr[0].lon) };
      }).catch(function(err){ console.warn('[almacen-pdf] geocodificación falló:', err); return null; });
  }
  // Leaflet bajo demanda, solo para el mini-mapa de "marcar en el mapa" al
  // registrar un punto nuevo (independiente de si el resto de la página ya lo cargó).
  var _leafletPromise = null;
  function cargarLeafletPunto(){
    if (window.L) return Promise.resolve(window.L);
    if (_leafletPromise) return _leafletPromise;
    if (!document.getElementById('alm-leaflet-css')){
      var link = document.createElement('link');
      link.id = 'alm-leaflet-css'; link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(link);
    }
    _leafletPromise = new Promise(function(resolve, reject){
      var s = document.createElement('script');
      s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      s.onload = function(){ resolve(window.L); };
      s.onerror = function(){ reject(new Error('No se pudo cargar Leaflet')); };
      document.head.appendChild(s);
    });
    return _leafletPromise;
  }

  // ── CDN de pdf.js (ESM). Se importa una sola vez. ──
  var PDFJS_VER = '4.5.136';
  var PDFJS_BASE = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + PDFJS_VER + '/build/';
  var _pdfjsPromise = null;
 
  function cargarPdfJs() {
    if (_pdfjsPromise) return _pdfjsPromise;
    _pdfjsPromise = import(PDFJS_BASE + 'pdf.min.mjs').then(function (mod) {
      var lib = mod && (mod.getDocument ? mod : (mod.default || mod));
      try { lib.GlobalWorkerOptions.workerSrc = PDFJS_BASE + 'pdf.worker.min.mjs'; } catch (e) {}
      return lib;
    });
    return _pdfjsPromise;
  }
 
  // ── Firestore (SDK modular, misma versión que index.html) ──
  var _fsPromise = null;
  function cargarFirestore() {
    if (_fsPromise) return _fsPromise;
    // Puente a Supabase (config/almacenes y lo ya migrado).
    _fsPromise = import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js')
      .then(function (m) { return window.tcOpsFS ? window.tcOpsFS(m) : m; });
    return _fsPromise;
  }
 
  // ── Estado del modal actual ──
  var estado = {
    ficha: null,                     // ficha de servicio para Operaciones (Etapa C, oct-2026)
    rawText: '',
    productos: [], // [{clave,cant,desc}]
    pdfBuffer: null, pdfSize: 0,     // para adjuntar el PDF original al surtido
    caratulaImg: null,               // foto de carátula comprimida (si el destino es "paquetería")
    documentosPendientes: [],        // [File, ...] órdenes de compra u otros documentos, aún sin subir
    ultimoGuardado: null,            // {folio,cliente,...} del último surtido creado, para el botón de WhatsApp
    estacionSeleccionada: null,      // estación elegida del catálogo (destino "entrega_chihuahua"); null = modo manual
    puntoSeleccionado: null,         // punto de recolección/entrega elegido del catálogo genérico (paquetería)
    almacenOrigenSeleccionado: null,  // punto (tipo:'almacen') elegido del catálogo genérico — destino "traslado_almacenes"
    almacenDestinoSeleccionado: null, // ídem, almacén destino
    puntoNuevo: {},                  // {origenTarget: {lat,lng}, ...} — coordenada en captura por cada formulario "registrar punto nuevo" abierto
    puntoNuevoTarget: null           // último target abierto (recoleccion|almacenOrigen|almacenDestino), solo informativo/depuración
  };
 
  // =====================================================================
  //  EXTRACCIÓN DE TEXTO (pdf.js) — reconstruye líneas por posición Y
  // =====================================================================
  function extraerTexto(pdfjs, arrayBuffer) {
    return pdfjs.getDocument({ data: arrayBuffer }).promise.then(function (pdf) {
      var tareas = [];
      for (var p = 1; p <= pdf.numPages; p++) tareas.push(pdf.getPage(p));
      return Promise.all(tareas).then(function (pages) {
        return Promise.all(pages.map(function (page) {
          return page.getTextContent().then(function (tc) { return lineasDePagina(tc); });
        }));
      }).then(function (paginas) {
        return paginas.join('\n');
      });
    });
  }
 
  // Agrupa items de texto por su coordenada Y y los ordena por X → líneas legibles
  function lineasDePagina(textContent) {
    // 1) Recolecta items con su posición real (y vertical, x horizontal)
    var items = [];
    textContent.items.forEach(function (it) {
      if (!it.str || !it.transform) return;
      items.push({ y: it.transform[5], x: it.transform[4], s: it.str });
    });
    // 2) De arriba hacia abajo (en pdf.js, y mayor = más arriba) y por x
    items.sort(function (a, b) { return (b.y - a.y) || (a.x - b.x); });
    // 3) Agrupa por cercanía en Y (tolerancia 5px). Esto UNE filas que el PDF
    //    parte en dos —p.ej. la clave en una línea y el resto en otra— sin
    //    fusionar renglones distintos (que van más separados).
    var TOL = 5, lineas = [], cur = null, refY = null;
    items.forEach(function (it) {
      if (cur && Math.abs(it.y - refY) <= TOL) { cur.push(it); }
      else { cur = [it]; lineas.push(cur); refY = it.y; }
    });
    // 4) Cada línea: ordena por X y concatena
    return lineas.map(function (ln) {
      return ln.sort(function (a, b) { return a.x - b.x; })
        .map(function (o) { return o.s; }).join(' ')
        .replace(/\s+/g, ' ').trim();
    }).filter(function (l) { return l.length > 0; }).join('\n');
  }
 
  // =====================================================================
  //  PARSEO HEURÍSTICO DEL FORMATO CHH  (best-effort, se revisa a mano)
  // =====================================================================
  function parsearCHH(texto) {
    var lineas = texto.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    var out = { folio: '', cliente: '', vendedor: '', almacen: '', entrega: '', total: '', productos: [] };
    var i, m, j;
 
    // ── Folio (anclado a "Folio:", NO a "Cotización") ──
    for (i = 0; i < lineas.length; i++) {
      m = lineas[i].match(/Folio\s*:?\s*([A-Z]{0,4}\d{4,})/i);
      if (m) { out.folio = m[1].toUpperCase(); break; }
    }
    // Respaldo (p. ej. JOMAR): el folio quedó en otra línea; se toma el primer número
    // largo del encabezado que no sea la cotización.
    if (!out.folio) {
      for (i = 0; i < lineas.length; i++) {
        if (/Cotizaci/i.test(lineas[i]) || /Datos\s+del\s+Cliente/i.test(lineas[i])) break;
        m = lineas[i].match(/^\s*([A-Z]{0,4}\d{8,})\s*$/);
        if (m) { out.folio = m[1].toUpperCase(); break; }
      }
    }
 
    // ── Cliente (quita el "( NN )" y corta la columna de Datos Bancarios) ──
    for (i = 0; i < lineas.length; i++) {
      m = lineas[i].match(/Cliente\s*:?\s*(.+)$/i);
      if (m) {
        var c = m[1].replace(/^\(\s*\d+\s*\)\s*/, '');
        c = c.split(/\b(?:BBVA|CUENTA|CLABE|DATOS\s+BANC)/i)[0];
        c = c.replace(/\s{2,}/g, ' ').trim();
        if (c.replace(/[^A-Za-zÁÉÍÓÚÑ]/gi, '').length >= 3) { out.cliente = c; break; }
      }
    }
 
    // ── Vendedor (corta si sigue "Vigencia" o "Almacen" en la misma línea) ──
    for (i = 0; i < lineas.length; i++) {
      m = lineas[i].match(/Vendedor\s*:?\s*([^\s].*?)(?:\s+Vigencia|\s+Alm\s*acen|$)/i);
      if (m && m[1].trim()) { out.vendedor = m[1].replace(/\s{2,}/g, ' ').trim(); break; }
    }
 
    // ── Almacén (tolera "Alm acen" con espacio, artefacto de reconstrucción del PDF) ──
    for (i = 0; i < lineas.length; i++) {
      m = lineas[i].match(/Alm\s*acen\s*:?\s*(.+)$/i);
      if (m) { out.almacen = m[1].replace(/\s{2,}/g, ' ').trim(); break; }
    }
 
    // ── Entrega / Observaciones (línea siguiente a "OBSERVACIONES GENERALES") ──
    for (i = 0; i < lineas.length; i++) {
      if (/OBSERVACIONES\s+GENERALES/i.test(lineas[i])) {
        for (j = i + 1; j < Math.min(i + 4, lineas.length); j++) {
          if (lineas[j] && !/GRACIAS/i.test(lineas[j])) { out.entrega = lineas[j].trim(); break; }
        }
        break;
      }
    }
 
    // ── Total ──
    for (i = 0; i < lineas.length; i++) {
      m = lineas[i].match(/^Total\s+([\d,]+\.\d{2})$/i);
      if (m) { out.total = m[1]; }
    }
 
    // ── Productos (tabla: Cantidad · Clave · Descripción · P/U · Importe) ──
    // La clave se conserva como TEXTO para no perder ceros a la izquierda (p.ej. "06023").
    // NOTA (fix): la clave admite además "-", "." y "/" porque hay claves de
    // proveedor tipo "852-199-5" que antes NO hacían match (solo se permitía
    // [A-Za-z0-9]) y la línea completa del producto se descartaba en silencio.
    // P/U e importe aceptan más de 2 decimales (JOMAR los imprime con 6: 7,500.000000).
    var reProd = /^(\d+(?:\.\d+)?)\s+([A-Za-z0-9\-\.\/]{2,14})\s+(.+?)\s+([\d,]+\.\d+)\s+([\d,]+\.\d+)$/;
    var dosDec = function (v) { var n = parseFloat(String(v).replace(/,/g, '')); return isNaN(n) ? v : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
    var enTabla = false;
    lineas.forEach(function (ln) {
      if (/Cantidad.*Clave.*Descrip/i.test(ln)) { enTabla = true; return; }
      if (/^(Subtotal|I\.?V\.?A|Total)\b/i.test(ln)) { enTabla = false; }
      if (!enTabla) return;
      var mp = ln.match(reProd);
      if (mp) {
        var cant = parseFloat(mp[1]);
        if (cant === Math.floor(cant)) cant = Math.floor(cant);
        var desc = mp[3].replace(/\s{2,}/g, ' ').trim();
        if (cant > 0 && /[A-Za-zÁÉÍÓÚÑ]{2,}/.test(desc)) {
          out.productos.push({ clave: mp[2], cant: cant, desc: desc, pu: dosDec(mp[4]), importe: dosDec(mp[5]) });
        }
      } else if (out.productos.length && /[A-Za-zÁÉÍÓÚÑ]{2,}/.test(ln) && !/Cantidad.*Clave/i.test(ln)) {
        // Renglón de especificación bajo la partida (ej. "Bota de seguridad talla 5",
        // "REVISIÓN, DIAGNÓSTICO E INSTALACIÓN"); puede ocupar varias líneas.
        var ult = out.productos[out.productos.length - 1];
        ult.espec = ((ult.espec ? ult.espec + ' ' : '') + ln.replace(/\s{2,}/g, ' ').trim()).trim();
      }
    });
 
    return out;
  }
 
  // =====================================================================
  //  UI — Modal de subida / revisión / confirmación
  // =====================================================================
  function injectStyles() {
    if (document.getElementById('alm-pdf-styles')) return;
    var css = ''
      + '#alm-pdf-modal{position:fixed;inset:0;z-index:100050;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,.55);backdrop-filter:blur(6px);}'
      + '#alm-pdf-modal.show{display:flex;}'
      + '.alm-pdf-card{background:#fff;width:720px;max-width:96vw;max-height:92vh;border-radius:18px;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(2,20,50,.35);overflow:hidden;font-family:"DM Sans",system-ui,sans-serif;}'
      + '.alm-pdf-head{padding:18px 22px;background:linear-gradient(135deg,#0e7490,#0891b2);color:#fff;display:flex;align-items:center;justify-content:space-between;}'
      + '.alm-pdf-head h3{font-size:16px;font-weight:800;letter-spacing:.3px;display:flex;align-items:center;gap:9px;}'
      + '.alm-pdf-x{width:30px;height:30px;border:none;border-radius:50%;background:rgba(255,255,255,.2);color:#fff;cursor:pointer;font-size:16px;line-height:1;}'
      + '.alm-pdf-body{padding:18px 22px;overflow-y:auto;}'
      + '.alm-drop{border:2px dashed #94a3b8;border-radius:14px;padding:34px 20px;text-align:center;color:#475569;cursor:pointer;transition:.2s;background:#f8fafc;}'
      + '.alm-drop:hover,.alm-drop.drag{border-color:#0891b2;background:#ecfeff;color:#0e7490;}'
      + '.alm-drop svg{width:38px;height:38px;stroke:#0891b2;margin-bottom:8px;}'
      + '.alm-drop b{color:#0e7490;}'
      + '.alm-asp{border:1px solid #bae6fd;background:#f0f9ff;border-radius:14px;padding:12px 14px;margin-bottom:14px;}'
      + '.alm-asp-top{display:flex;align-items:center;gap:8px;margin-bottom:8px;}'
      + '.alm-asp-tit{font-size:13px;font-weight:800;color:#0c4a6e;flex:1;}'
      + '.alm-asp-sub{font-size:11.5px;color:#475569;margin:-4px 0 8px;}'
      + '.alm-asp-btn{border:1px solid #bae6fd;background:#fff;color:#0e7490;border-radius:8px;padding:5px 9px;font-size:11.5px;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;gap:5px;}'
      + '.alm-asp-q{width:100%;padding:8px 11px;border:1px solid #cbd5e1;border-radius:9px;font-size:13px;box-sizing:border-box;outline:none;margin-bottom:8px;font-family:inherit;}'
      + '.alm-asp-row{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin-bottom:6px;cursor:pointer;transition:.15s;}'
      + '.alm-asp-row:hover{border-color:#0891b2;background:#ecfeff;}'
      + '.alm-asp-row b{font-size:12.5px;color:#0f172a;}'
      + '.alm-asp-meta{font-size:11px;color:#64748b;}'
      + '.alm-asp-badge{font-size:10px;font-weight:800;border-radius:20px;padding:2px 8px;white-space:nowrap;}'
      + '.alm-asp-sk{height:46px;border-radius:10px;margin-bottom:6px;background:linear-gradient(90deg,#e2e8f0 25%,#f1f5f9 50%,#e2e8f0 75%);background-size:200% 100%;animation:almAspSk 1.2s infinite;}'
      + '@keyframes almAspSk{0%{background-position:200% 0}100%{background-position:-200% 0}}'
      + '.alm-asp-pag{display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:#475569;margin-top:4px;}'
      + '.alm-asp-o{display:flex;align-items:center;gap:10px;font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#94a3b8;margin:4px 0 10px;}'
      + '.alm-asp-o:before,.alm-asp-o:after{content:"";flex:1;height:1px;background:#e2e8f0;}'
      + '.alm-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:14px;}'
      + '.alm-fld label{display:block;font-size:10px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#64748b;margin-bottom:4px;}'
      + '.alm-fld input,.alm-fld select,.alm-fld textarea{width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:14px;color:#1e293b;outline:none;background:#fff;font-family:inherit;box-sizing:border-box;resize:vertical;}'
      + '.alm-fld input:focus,.alm-fld select:focus,.alm-fld textarea:focus{border-color:#0891b2;}'
      + '.alm-tbl{width:100%;border-collapse:collapse;margin-top:6px;font-size:13px;}'
      + '.alm-tbl th{text-align:left;font-size:10px;letter-spacing:1px;text-transform:uppercase;color:#64748b;padding:6px 8px;border-bottom:2px solid #e2e8f0;}'
      + '.alm-tbl td{padding:4px 6px;border-bottom:1px solid #eef2f7;}'
      + '.alm-tbl input{width:100%;border:1px solid transparent;border-radius:7px;padding:7px 8px;font-size:13px;background:#f8fafc;color:#1e293b;outline:none;}'
      + '.alm-tbl input:focus{border-color:#0891b2;background:#fff;}'
      + '.alm-tbl .cclave{width:88px;} .alm-tbl .ccant{width:70px;} .alm-tbl .cdel{width:34px;text-align:center;}'
      + '.alm-del{border:none;background:#fee2e2;color:#dc2626;border-radius:7px;width:28px;height:28px;cursor:pointer;font-size:15px;line-height:1;}'
      + '.alm-addrow{margin-top:8px;border:1px dashed #cbd5e1;background:#fff;color:#0e7490;border-radius:9px;padding:8px 12px;font-size:12px;font-weight:700;cursor:pointer;}'
      + '.alm-raw{margin-top:14px;}'
      + '.alm-raw summary{cursor:pointer;font-size:12px;font-weight:700;color:#64748b;}'
      + '.alm-raw pre{margin-top:8px;max-height:180px;overflow:auto;background:#0f172a;color:#cbd5e1;padding:12px;border-radius:10px;font-size:11px;white-space:pre-wrap;}'
      + '.alm-pdf-foot{padding:14px 22px;border-top:1px solid #e2e8f0;display:flex;gap:10px;justify-content:flex-end;align-items:center;}'
      + '.alm-msg{margin-right:auto;font-size:12px;font-weight:700;}'
      + '.alm-btn{padding:11px 20px;border:none;border-radius:11px;font-weight:800;font-size:13px;cursor:pointer;}'
      + '.alm-btn-sec{background:#f1f5f9;color:#475569;}'
      + '.alm-btn-ok{background:linear-gradient(135deg,#0891b2,#0e7490);color:#fff;}'
      + '.alm-btn-ok:disabled{opacity:.5;cursor:not-allowed;}'
      + '.alm-spin{display:inline-block;width:15px;height:15px;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;border-radius:50%;animation:almspin .7s linear infinite;vertical-align:-2px;margin-right:6px;}'
      + '@keyframes almspin{to{transform:rotate(360deg)}}'
      + '.alm-destino-box{border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;margin-bottom:14px;background:#f8fafc;}'
      + '.alm-destino-sel{width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:14px;color:#1e293b;outline:none;background:#fff;}'
      + '.alm-destino-fld{margin-top:10px;}'
      + '.alm-destino-fld label{display:block;font-size:10px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#64748b;margin-bottom:4px;}'
      + '.alm-destino-fld input,.alm-destino-fld select,.alm-destino-fld textarea{width:100%;padding:10px 12px;border:1px solid #cbd5e1;border-radius:10px;font-size:14px;color:#1e293b;outline:none;background:#fff;box-sizing:border-box;font-family:inherit;}'
      + '.alm-destino-caratula-prev{max-width:100%;max-height:130px;border:1px solid #e2e8f0;border-radius:8px;display:block;margin-top:6px;}'
      + '.alm-estacion-search{position:relative;}'
      + '.alm-estacion-results{position:absolute;top:100%;left:0;right:0;background:#fff;border:1px solid #cbd5e1;border-radius:10px;margin-top:4px;max-height:220px;overflow-y:auto;box-shadow:0 8px 24px rgba(2,20,50,.14);z-index:10;}'
      + '.alm-estacion-item{padding:9px 12px;cursor:pointer;border-bottom:1px solid #eef2f7;}'
      + '.alm-estacion-item:last-child{border-bottom:none;}'
      + '.alm-estacion-item:hover{background:#ecfeff;}'
      + '.alm-estacion-item .n{font-size:13px;font-weight:700;color:#0f172a;}'
      + '.alm-estacion-item .d{font-size:11.5px;color:#64748b;margin-top:1px;}'
      + '.alm-estacion-selected{border:1px solid #a7f3d0;background:#f0fdf4;border-radius:10px;padding:10px 12px;margin-top:8px;}'
      + '.alm-estacion-selected .n{font-size:13px;font-weight:800;color:#065f46;}'
      + '.alm-estacion-selected .d{font-size:12px;color:#334155;margin-top:2px;}'
      + '.alm-estacion-selected button{margin-top:8px;border:1px solid #fecaca;background:#fff;color:#dc2626;border-radius:7px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;}'
      + '.alm-estacion-link{margin-top:8px;background:none;border:none;color:#0e7490;font-size:11.5px;font-weight:700;cursor:pointer;text-decoration:underline;padding:0;}'
      + '.alm-whatsapp-btn{background:#25D366;color:#fff;}'
      + '.alm-loc-ok{font-size:11.5px;color:#166534;background:#dcfce7;border:1px solid #bbf7d0;border-radius:8px;padding:7px 10px;} .alm-loc-ok a{color:#1D2E73;font-weight:700;}'
      + '.alm-loc-no{font-size:11.5px;color:#991b1b;background:#fee2e2;border:1px solid #fecaca;border-radius:8px;padding:7px 10px;font-weight:600;}'
      + '.alm-libreta{border:1px solid #c7d2fe;background:#eef2ff;border-radius:12px;padding:10px 12px;margin:6px 0 10px;}'
      + '.alm-libreta-t{font-size:10.5px;font-weight:800;color:#3730a3;text-transform:uppercase;letter-spacing:.5px;margin-bottom:6px;}'
      + '.alm-libreta-i{display:flex;flex-direction:column;align-items:flex-start;width:100%;text-align:left;background:#fff;border:1px solid #e0e7ff;border-radius:9px;padding:7px 10px;margin-top:6px;cursor:pointer;font-family:inherit;}'
      + '.alm-libreta-i:hover{border-color:#6366f1;box-shadow:0 2px 8px rgba(99,102,241,.15);}'
      + '.alm-libreta-i b{font-size:12.5px;color:#1e1b4b;} .alm-libreta-i span{font-size:11px;color:#475569;} .alm-libreta-i i{font-size:10.5px;color:#6366f1;font-style:normal;font-weight:700;}'
      + '.alm-tbl .ctipo{width:132px;} .alm-tbl .ctipo select{width:100%;font-size:11.5px;padding:5px 4px;border:1px solid #cbd5e1;border-radius:7px;background:#fff;}'
      + '.alm-espec{display:block;width:100%;margin-top:4px;font-size:11px;color:#475569;border:1px dashed #cbd5e1 !important;}'
      + '.alm-clasif-box{border-radius:12px;padding:10px 14px;margin:10px 0 6px;border:1px solid;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;}'
      + '.alm-clasif-box .t{font-size:13px;font-weight:800;} .alm-clasif-box .d{font-size:11.5px;color:#475569;flex-basis:100%;}'
      + '.alm-clasif-box select{font-size:12px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:7px;background:#fff;}'
      + '.alm-clasif-box .lnk{font-size:11px;font-weight:700;color:#1D2E73;background:none;border:none;cursor:pointer;text-decoration:underline;margin-left:auto;}'
      + '.alm-cfg-ov{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;}'
      + '.alm-cfg-card{background:#fff;border-radius:14px;max-width:520px;width:100%;padding:18px;max-height:90vh;overflow:auto;}'
      + '.alm-cfg-card label{display:block;font-size:11px;font-weight:800;color:#64748b;text-transform:uppercase;letter-spacing:.5px;margin:12px 0 4px;}'
      + '.alm-cfg-card textarea,.alm-cfg-card input{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:8px;font-size:12.5px;font-family:inherit;}'
      + '.alm-docs-box{border:1px solid #e2e8f0;border-radius:12px;padding:12px 14px;margin-bottom:14px;background:#f8fafc;}'
      + '.alm-doc-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;background:#fff;border:1px solid #e2e8f0;border-radius:9px;margin-bottom:6px;font-size:12.5px;color:#334155;}'
      + '.alm-doc-item .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}'
      + '.alm-doc-item button{flex-shrink:0;border:none;background:#fee2e2;color:#dc2626;border-radius:7px;width:24px;height:24px;cursor:pointer;font-size:14px;line-height:1;}'
      + '.alm-caratula-box{border:1px solid #cbd5e1;border-radius:12px;padding:14px 16px;margin-top:6px;background:#fff;}'
      + '.alm-caratula-tit{font-size:13px;font-weight:800;color:#0f172a;margin-bottom:8px;}'
      + '.alm-caratula-sub{font-size:10.5px;font-weight:800;letter-spacing:.6px;text-transform:uppercase;color:#0e7490;margin:12px 0 6px;border-top:1px dashed #e2e8f0;padding-top:10px;}'
      + '.alm-caratula-box .alm-caratula-sub:first-of-type{border-top:none;padding-top:0;margin-top:0;}'
      + '.alm-punto-tipo{display:inline-block;font-size:9px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;padding:2px 7px;border-radius:5px;background:#e0f2fe;color:#075985;margin-left:6px;vertical-align:1px;}'
      + '.alm-punto-nuevo-box{border:1px dashed #cbd5e1;border-radius:10px;padding:10px 12px;margin-top:8px;background:#fff;}'
      + '.alm-punto-mapa{width:100%;height:180px;border-radius:9px;margin-top:8px;border:1px solid #cbd5e1;}'
      + '.alm-punto-coord{font-size:11px;color:#0e7490;font-weight:700;margin-top:6px;min-height:14px;}';
    var s = document.createElement('style');
    s.id = 'alm-pdf-styles';
    s.textContent = css;
    document.head.appendChild(s);
  }
 
  function construirModal() {
    if (document.getElementById('alm-pdf-modal')) return;
    var wrap = document.createElement('div');
    wrap.id = 'alm-pdf-modal';
    wrap.innerHTML =
      '<div class="alm-pdf-card">'
      + '<div class="alm-pdf-head">'
      + '<h3><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> Mandar pedido al portal</h3>'
      + '<button class="alm-pdf-x" onclick="window.__almPdfCerrar()">&times;</button>'
      + '</div>'
      + '<div class="alm-pdf-body">'
      + '<div id="alm-step-upload">'
      + '<div class="alm-asp" id="alm-asp"></div>'
      + '<div class="alm-asp-o">o, si el pedido no aparece, sube el PDF</div>'
      + '<div class="alm-drop" id="alm-drop">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>'
      + '<div>Arrastra el PDF aquí o <b>haz clic para elegir</b></div>'
      + '<div style="font-size:12px;color:#94a3b8;margin-top:6px;">Pedido de almacén en formato CHH (.pdf)</div>'
      + '</div>'
      + '<input type="file" id="alm-file" accept="application/pdf,.pdf" style="display:none;">'
      + '</div>'
      + '<div id="alm-step-review" style="display:none;">'
      + '<div class="alm-grid">'
      + '<div class="alm-fld"><label>Folio</label><input id="alm-folio" placeholder="Ej. 7599"></div>'
      + '<div class="alm-fld"><label>Prioridad</label><select id="alm-prio"></select></div>'
      + '<div class="alm-fld" style="grid-column:1/3;"><label>Cliente</label><input id="alm-cliente" placeholder="Nombre del cliente / estación"></div>'
      + '<div class="alm-fld" style="grid-column:1/3;"><label>Vendedor</label><input id="alm-vendedor" placeholder="Vendedor"></div>'
      + '<div class="alm-fld" style="grid-column:1/3;"><label>Almacén</label><input id="alm-almacen" placeholder="Almacén de salida"></div>'
      + '<div class="alm-fld" style="grid-column:1/3;"><label>Entrega / Observaciones <span style="font-weight:600;color:#94a3b8;text-transform:none;">(del PDF, informativo)</span></label><input id="alm-entrega" placeholder="Instrucciones de entrega"></div>'
      + '<div class="alm-fld" style="grid-column:1/3;"><label>Comentarios para Almac\u00e9n</label><textarea id="alm-comentarios" rows="2" placeholder="Ej. Entregar solo con firma del gerente, avisar antes de llegar, etc."></textarea></div>'
      + '<div class="alm-fld"><label>Fecha de entrega *</label><input id="alm-fecha-entrega" type="date" required></div>'
      + '</div>'
      + '<div class="alm-destino-box">'
      + '<div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#64748b;margin:6px 0 6px;">\u00bfA d\u00f3nde va este pedido?</div>'
      + '<select id="alm-destino-tipo" class="alm-destino-sel" onchange="window.__almPdfDestinoChange(this.value)"></select>'
      + '<div id="alm-destino-extra"></div>'
      + '</div>'
      + '<div class="alm-docs-box">'
      + '<div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#64748b;margin:6px 0 6px;">\u00d3rdenes de compra u otros documentos (opcional)</div>'
      + '<div id="alm-docs-list"></div>'
      + '<button type="button" class="alm-addrow" onclick="document.getElementById(\'alm-docs-file\').click()">+ Agregar documento(s) o foto(s)</button>'
      + '<input type="file" id="alm-docs-file" accept="application/pdf,image/*" multiple style="display:none">'
      + '</div>'
      + '<div id="alm-clasif"></div>'
      + '<div style="font-size:11px;font-weight:800;letter-spacing:1px;text-transform:uppercase;color:#64748b;margin:6px 0 2px;">Productos</div>'
      + '<table class="alm-tbl"><thead><tr><th class="cclave">Clave</th><th class="ccant">Cant.</th><th>Descripción</th><th class="ctipo">Va a</th><th class="cdel"></th></tr></thead><tbody id="alm-rows"></tbody></table>'
      + '<button class="alm-addrow" onclick="window.__almPdfAddRow()">+ Agregar producto</button>'
      + '<details class="alm-raw"><summary>Ver texto extraído del PDF</summary><pre id="alm-raw"></pre></details>'
      + '</div>'
      + '</div>'
      + '<div class="alm-pdf-foot">'
      + '<span class="alm-msg" id="alm-msg"></span>'
      + '<button class="alm-btn alm-btn-sec" id="alm-pdf-cancelbtn" onclick="window.__almPdfCerrar()">Cancelar</button>'
      + '<button class="alm-btn alm-whatsapp-btn" id="alm-whatsapp" style="display:none;" onclick="window.__almPdfWhatsApp()">Enviar por WhatsApp</button>'
      + '<button class="alm-btn alm-whatsapp-btn" id="alm-wa-compras" style="display:none;" onclick="window.__almPdfWhatsCompras()">Enviar PRO a Compras</button>'
      + '<button class="alm-btn alm-btn-ok" id="alm-confirm" style="display:none;" onclick="window.__almPdfConfirmar()">Confirmar y crear surtido</button>'
      + '</div>'
      + '</div>';
    document.body.appendChild(wrap);
    // Si cambia el cliente con un destino ya elegido, se vuelven a sugerir sus direcciones.
    wrap.querySelector('#alm-cliente').addEventListener('change', function () {
      var t = (document.getElementById('alm-destino-tipo') || {}).value;
      if (t === 'paqueteria') pintarLibreta('paqueteria'); else if (t === 'entrega_chihuahua') { pintarLibreta('local'); resolverUbicLocal(); }
    });
 
    // Prioridades
    var sel = wrap.querySelector('#alm-prio');
    sel.innerHTML = PRIORIDADES.map(function (p) {
      return '<option value="' + p.v + '"' + (p.v === 'normal' ? ' selected' : '') + '>' + p.t + '</option>';
    }).join('');
 
    // Destino de entrega
    var selDestino = wrap.querySelector('#alm-destino-tipo');
    selDestino.innerHTML = '<option value="">\u2014 Selecciona \u2014</option>' + Object.keys(DESTINO_TIPOS).map(function (k) {
      return '<option value="' + k + '">' + esc(DESTINO_TIPOS[k]) + '</option>';
    }).join('');
 
    // Documentos adicionales (órdenes de compra, etc.)
    var docsFile = wrap.querySelector('#alm-docs-file');
    docsFile.addEventListener('change', function (e) {
      manejarDocumentosNuevos(e.target.files);
      docsFile.value = '';
    });
 
    // Eventos de subida
    var drop = wrap.querySelector('#alm-drop');
    var file = wrap.querySelector('#alm-file');
    drop.addEventListener('click', function () { file.click(); });
    file.addEventListener('change', function (e) { if (e.target.files[0]) manejarArchivo(e.target.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('drag'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('drag'); });
    });
    drop.addEventListener('drop', function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) manejarArchivo(f);
    });
  }
 
  function msg(texto, color) {
    var el = document.getElementById('alm-msg');
    if (el) { el.textContent = texto || ''; el.style.color = color || '#64748b'; }
  }
 
  function manejarArchivo(f) {
    if (!f || f.type.indexOf('pdf') === -1 && !/\.pdf$/i.test(f.name)) {
      msg('El archivo debe ser un PDF.', '#dc2626');
      return;
    }
    msg('Leyendo PDF…', '#0e7490');
    estado.origen = 'pdf';
    var reader = new FileReader();
    reader.onload = function () {
      var buf = reader.result;
      // Guarda una copia del PDF (para poder adjuntarlo luego); pdf.js puede "consumir"
      // el ArrayBuffer original al leerlo, así que se clona antes de pasárselo.
      try { estado.pdfBuffer = buf.slice(0); estado.pdfSize = f.size; } catch (e) { estado.pdfBuffer = null; estado.pdfSize = 0; }
      Promise.all([cargarPdfJs(), cargarClasif()])
        .then(function (r) { return extraerTexto(r[0], buf); })
        .then(function (texto) {
          estado.rawText = texto;
          var parsed = parsearCHH(texto);
          estado.empresa = detectarEmpresa(texto);
          estado.productos = parsed.productos.map(function (p) { return Object.assign({}, p, { tipo: tipoLinea(p) }); });
          estado.total = parsed.total || '';
          pintarRevision(parsed);
          msg(parsed.productos.length
            ? ('Se detectaron ' + parsed.productos.length + ' productos. Revisa y corrige antes de confirmar.')
            : 'No se detectaron productos automáticamente. Captúralos manualmente abajo.',
            parsed.productos.length ? '#0e7490' : '#d97706');
        })
        .catch(function (e) {
          console.error('[almacen-pdf] error leyendo PDF:', e);
          msg('No se pudo leer el PDF. Revisa que no sea una imagen escaneada.', '#dc2626');
        });
    };
    reader.onerror = function () { msg('Error al leer el archivo.', '#dc2626'); };
    reader.readAsArrayBuffer(f);
  }
 
  function pintarRevision(parsed) {
    document.getElementById('alm-step-upload').style.display = 'none';
    document.getElementById('alm-step-review').style.display = 'block';
    document.getElementById('alm-confirm').style.display = 'inline-block';
    document.getElementById('alm-folio').value = parsed.folio || '';
    document.getElementById('alm-cliente').value = parsed.cliente || '';
    // Vendedor: usa el detectado, o el usuario actual del portal
    var yo = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
    document.getElementById('alm-vendedor').value = parsed.vendedor
      || (window.nombreUsuario ? window.nombreUsuario(yo) : '') || '';
    document.getElementById('alm-almacen').value = parsed.almacen || '';
    document.getElementById('alm-entrega').value = parsed.entrega || '';
    document.getElementById('alm-raw').textContent = estado.rawText || '(sin texto)';
    renderRows();
  }
 
  function renderRows() {
    var tb = document.getElementById('alm-rows');
    if (!tb) return;
    tb.innerHTML = estado.productos.map(function (p, i) {
      if (!p.tipo) p.tipo = tipoLinea(p);
      return '<tr>'
        + '<td class="cclave"><input value="' + esc(p.clave) + '" oninput="window.__almPdfEdit(' + i + ',\'clave\',this.value)" onchange="window.__almPdfReclasificar(' + i + ')"></td>'
        + '<td class="ccant"><input type="number" min="0" step="any" inputmode="decimal" value="' + (p.cant || '') + '" oninput="window.__almPdfEdit(' + i + ',\'cant\',this.value)"></td>'
        + '<td><input value="' + esc(p.desc) + '" oninput="window.__almPdfEdit(' + i + ',\'desc\',this.value)">'
        +   '<input class="alm-espec" placeholder="Especificaci\u00f3n (opcional)" value="' + esc(p.espec || '') + '" oninput="window.__almPdfEdit(' + i + ',\'espec\',this.value)"></td>'
        + '<td class="ctipo"><select onchange="window.__almPdfTipo(' + i + ',this.value)">'
        +   Object.keys(TIPOS_LINEA).map(function (k) { return '<option value="' + k + '"' + (p.tipo === k ? ' selected' : '') + '>' + TIPOS_LINEA[k] + '</option>'; }).join('')
        + '</select></td>'
        + '<td class="cdel"><button class="alm-del" title="Quitar" onclick="window.__almPdfDelRow(' + i + ')">&times;</button></td>'
        + '</tr>';
    }).join('');
    renderClasif();
  }

  // Recuadro con el tipo de pedido, la empresa y a dónde se va a mandar.
  function renderClasif() {
    var box = document.getElementById('alm-clasif');
    if (!box) return;
    var cfg = _clasifCfg || CLASIF_DEFAULT;
    estado.clasificacion = clasificarPedido(estado.productos);
    var inf = CLASIF_INFO[estado.clasificacion];
    var yo = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
    var puedeCfg = !!(window.esAdminTotal && window.esAdminTotal(yo));
    var emp = (cfg.empresas || []).slice().sort(function (a, b) { return String(a.nombre).localeCompare(String(b.nombre)); });
    box.innerHTML = '<div class="alm-clasif-box" style="border-color:' + inf.c + '55;background:' + inf.c + '0d;">'
      + '<span class="t" style="color:' + inf.c + '">' + inf.t + '</span>'
      + '<span style="font-size:12px;color:#64748b;">Empresa: <select onchange="window.__almPdfEmpresa(this.value)">'
      +   '<option value="">Sin identificar</option>'
      +   emp.map(function (e) { return '<option value="' + esc(e.clave) + '"' + (estado.empresa === e.clave ? ' selected' : '') + '>' + esc(e.nombre) + '</option>'; }).join('')
      + '</select></span>'
      + (puedeCfg ? '<button type="button" class="lnk" onclick="window.__almPdfConfigClaves()">Claves y empresas</button>' : '')
      + '<span class="d">' + inf.d + ' Puedes corregir a d\u00f3nde va cada partida en la columna \u201cVa a\u201d.</span>'
      + '</div>'
      + '<div id="alm-ficha"></div>';
    renderFicha();
  }

  // ── Ficha de servicio para Operaciones (Etapa C, oct-2026) ──
  // Lo que el vendedor captura aquí llega completo a Operaciones al programar: no se vuelve a escribir.
  var UNIDADES_FICHA = ['tanques', 'dispensarios', 'mangueras', 'sondas', 'equipos', 'estaciones', 'servicio'];
  function hayServicio() { return (estado.productos || []).some(function (p) { return p.tipo === 'servicio' || p.tipo === 'viaticos'; }); }
  function fichaDefault() {
    var viat = (estado.productos || []).some(function (p) { return p.tipo === 'viaticos'; });
    var cli = ((document.getElementById('alm-cliente') || {}).value || '').trim();
    return { estacion: cli, cantidad: '', unidad: 'tanques', fecha: '', viaticos: viat ? 'si' : '', notas: '' };
  }
  function renderFicha() {
    var box = document.getElementById('alm-ficha');
    if (!box) return;
    if (!hayServicio()) { box.innerHTML = ''; return; }
    if (!estado.ficha) estado.ficha = fichaDefault();
    var f = estado.ficha;
    var inp = 'width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:8px;padding:7px 9px;font-size:13px;margin-top:3px;';
    var lb = 'display:block;font-size:11.5px;font-weight:600;color:#475569;';
    box.innerHTML = '<div style="border:1.5px solid #7c3aed;border-radius:12px;padding:12px 14px;margin:10px 0;background:#faf5ff;">'
      + '<div style="font-size:13px;font-weight:800;color:#5b21b6;">Ficha de servicio para Operaciones <span style="font-weight:600;color:#7c3aed;font-size:11.5px;">(obligatoria cuando el pedido trae servicio)</span></div>'
      + '<div style="font-size:11.5px;color:#64748b;margin:2px 0 8px;">Con esto Operaciones programa sin volver a preguntarte. Calibraciones: aproximadamente 1 hora por tanque.</div>'
      + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#fff;border:1px dashed #a78bfa;border-radius:8px;padding:7px 10px;margin:0 0 10px;font-size:12px;color:#475569;">'
      +   '<span style="flex:1;min-width:200px;">¿No lo hace Operaciones? (es producto, o lo hace un proveedor externo)</span>'
      +   '<button type="button" onclick="window.__almNoEsServicio()" style="background:#5b21b6;color:#fff;border:none;border-radius:7px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;">No es servicio de Operaciones</button>'
      + '</div>'
      + '<div style="display:grid;grid-template-columns:2fr 1fr 1fr;gap:8px;align-items:start;">'
      +   '<div style="' + lb + '">Estación donde se hace el servicio *' + fichaEstacionHTML(f, inp) + '</div>'
      +   '<label style="' + lb + '">Cantidad *<input type="number" min="1" step="1" style="' + inp + '" value="' + esc(f.cantidad) + '" oninput="window.__almFicha(\'cantidad\',this.value)"></label>'
      +   '<label style="' + lb + '">De qué<select style="' + inp + '" onchange="window.__almFicha(\'unidad\',this.value)">'
      +     UNIDADES_FICHA.map(function (u) { return '<option' + (f.unidad === u ? ' selected' : '') + '>' + u + '</option>'; }).join('')
      +   '</select></label>'
      + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px;">'
      +   '<label style="' + lb + '">Fecha sugerida para el servicio<input type="date" style="' + inp + '" value="' + esc(f.fecha) + '" onchange="window.__almFicha(\'fecha\',this.value)"></label>'
      +   '<label style="' + lb + '">¿Aplica capturar viáticos? *<select style="' + inp + '" onchange="window.__almFicha(\'viaticos\',this.value)">'
      +     '<option value=""' + (!f.viaticos ? ' selected' : '') + '>— Elige —</option>'
      +     '<option value="si"' + (f.viaticos === 'si' ? ' selected' : '') + '>Aplica (es fuera de la ciudad)</option>'
      +     '<option value="no"' + (f.viaticos === 'no' ? ' selected' : '') + '>No aplica (dentro de la ciudad)</option>'
      +     '<option value="otro"' + (f.viaticos === 'otro' ? ' selected' : '') + '>No aplica (ya se gestionaron en otro pedido)</option>'
      +   '</select></label>'
      + '</div>'
      + (f.viaticos === 'otro'
        ? '<label style="' + lb + 'margin-top:8px;">Folio del pedido donde ya se gestionaron los viáticos (opcional)<input placeholder="Ej. PED000123" style="' + inp + '" value="' + esc(f.viaticosOtroPedido || '') + '" oninput="window.__almFicha(\'viaticosOtroPedido\',this.value)"></label>'
        : '')
      + (f.viaticos && f.viaticos !== 'si'
        ? '<div style="font-size:11.5px;color:#15803d;margin-top:6px;">Como no aplica capturar viáticos, la ubicación de la estación ya no es obligatoria.</div>'
        : '')
      + '<label style="' + lb + 'margin-top:8px;">Notas para Operaciones (acceso, horario de la estación, contacto, lo que deban saber)<textarea rows="2" style="' + inp + '" oninput="window.__almFicha(\'notas\',this.value)">' + esc(f.notas) + '</textarea></label>'
      + '</div>';
  }
  window.__almFicha = function (k, v) { if (!estado.ficha) estado.ficha = fichaDefault(); estado.ficha[k] = v; if (k === 'viaticos') renderFicha(); };
  // ── Estación del servicio (22-oct-2026, urgente — Ricardo Torres): sin estación con dirección y
  // ubicación, Operaciones no puede calcular viáticos. Se elige del catálogo maestro (coordenadas de SUDI)
  // o, si el cliente NO está en SUDI, se captura completo: razón social, PL, dirección, ubicación y contacto.
  function estNombre(e) { return e.nombre_comercial || e.nombreComercial || e.razon_social || e.razonSocial || e.nombre || ''; }
  function estPL(e) { return e.permiso || ''; }
  function estDir(e) { return e.direccion_normalizada || e.direccionNormalizada || e.domicilio_raw || e.domicilioRaw || e.direccion || ''; }
  function normTxt(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim(); }
  function fichaEstacionHTML(f, inp) {
    var btn = 'border:none;border-radius:7px;padding:6px 10px;font-size:11.5px;font-weight:700;cursor:pointer;';
    if (f.est) {
      var ll = latLngEstacion(f.est);
      return '<div style="display:flex;gap:8px;align-items:center;background:#fff;border:1px solid #c4b5fd;border-radius:8px;padding:7px 9px;margin-top:3px;">'
        + '<div style="flex:1;min-width:0;font-weight:500;"><b style="color:#1D2E73;">' + esc(estNombre(f.est)) + '</b><div style="font-size:11px;color:#64748b;">' + esc([estPL(f.est), estDir(f.est)].filter(Boolean).join(' · ')) + '</div>'
        + (ll ? '<div style="font-size:11px;color:#15803d;">Ubicación del catálogo ✓</div>' : '<div style="font-size:11px;color:#b91c1c;font-weight:700;">Sin ubicación: pega abajo la liga de Google Maps</div>') + '</div>'
        + '<button type="button" onclick="window.__almFichaEstQuitar()" style="' + btn + 'background:#f1f5f9;color:#475569;">Cambiar</button></div>'
        + (ll ? '' : '<input placeholder="Liga de Google Maps o coordenadas (ej. 28.6353, -106.0889)" onchange="window.__almFichaUbic(this.value)" style="' + inp + '">' + (f.lat ? '<div style="font-size:11px;color:#15803d;">Ubicación: ' + f.lat + ', ' + f.lng + '</div>' : ''));
    }
    if (f.nueva) {
      var n = f.nueva, c = function (k, ph) { return '<input placeholder="' + ph + '" value="' + esc(n[k] || '') + '" oninput="window.__almFichaNueva(\'' + k + '\',this.value)" style="' + inp + '">'; };
      return '<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:8px 9px;margin-top:3px;font-weight:500;">'
        + '<div style="font-size:11px;color:#92400e;margin-bottom:2px;"><b>No está en SUDI:</b> captura lo que tengas (nada es obligatorio); con dirección y ubicación Operaciones puede calcular viáticos. <a href="#" onclick="event.preventDefault();window.__almFichaEstQuitar()" style="color:#5b21b6;">Buscar de nuevo</a></div>'
        + c('razon', 'Razón social') + c('nombre', 'Nombre comercial (como le dicen)') + c('permiso', 'PL (ej. PL/4055/EXP/ES/2015)') + c('direccion', 'Dirección: calle, número y colonia') + c('municipio', 'Municipio / ciudad')
        + '<input placeholder="Ubicación: liga de Google Maps o coordenadas" onchange="window.__almFichaUbic(this.value)" style="' + inp + '">'
        + (f.lat ? '<div style="font-size:11px;color:#15803d;">Ubicación: ' + f.lat + ', ' + f.lng + '</div>' : '<div style="font-size:11px;color:#b91c1c;">Sin ubicación todavía.</div>')
        + c('contacto', 'Contacto: nombre') + c('tel', 'Teléfono del contacto (10 dígitos)') + c('correo', 'Correo del contacto')
        + '</div>';
    }
    return '<input id="alm-ficha-busca" autocomplete="off" placeholder="Busca por PL, nombre o razón social…" oninput="window.__almFichaBuscar(this.value)" style="' + inp + '" value="' + esc(f.busca || '') + '">'
      + '<div id="alm-ficha-res" style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;max-height:180px;overflow-y:auto;margin-top:4px;font-weight:500;">' + fichaResultadosHTML(f.busca) + '</div>';
  }
  function fichaResultadosHTML(q) {
    var partes = normTxt(q).split(' ').filter(Boolean);
    if (!partes.length) return '<div style="padding:7px 9px;font-size:11.5px;color:#94a3b8;">Escribe para buscar en el catálogo de estaciones (SUDI).</div>';
    var lista = (_estacionesCache || []).filter(function (e) { var t = normTxt([estNombre(e), e.razon_social || e.razonSocial, estPL(e), e.municipio].join(' ')); return partes.every(function (p) { return t.indexOf(p) >= 0; }); }).slice(0, 25);
    return lista.map(function (e) { return '<div onclick="window.__almFichaEstElegir(\'' + esc(String(e.id)) + '\')" style="padding:6px 9px;border-bottom:1px solid #f1f5f9;cursor:pointer;" onmouseover="this.style.background=\'#f5f3ff\'" onmouseout="this.style.background=\'\'"><b style="font-size:12px;">' + esc(estNombre(e)) + '</b><div style="font-size:11px;color:#64748b;">' + esc([estPL(e), e.municipio].filter(Boolean).join(' · ')) + (latLngEstacion(e) ? '' : ' · <span style="color:#b45309;">sin ubicación</span>') + '</div></div>'; }).join('')
      + '<div onclick="window.__almFichaNuevaIniciar()" style="padding:7px 9px;cursor:pointer;font-size:12px;font-weight:800;color:#b45309;">+ No está en la lista: capturar estación nueva</div>';
  }
  window.__almFichaBuscar = function (v) {
    if (!estado.ficha) estado.ficha = fichaDefault(); estado.ficha.busca = v;
    var pintar = function () { var r = document.getElementById('alm-ficha-res'); if (r) r.innerHTML = fichaResultadosHTML(v); };
    if (_estacionesCache) pintar(); else cargarCatalogoEstaciones().then(pintar);
  };
  window.__almFichaEstElegir = function (id) {
    var e = (_estacionesCache || []).filter(function (x) { return String(x.id) === String(id); })[0]; if (!e) return;
    var f = estado.ficha; f.est = e; f.nueva = null; f.estacion = estNombre(e); var ll = latLngEstacion(e); f.lat = ll ? ll.lat : null; f.lng = ll ? ll.lng : null; renderFicha();
  };
  window.__almFichaEstQuitar = function () { var f = estado.ficha; f.est = null; f.nueva = null; f.lat = null; f.lng = null; renderFicha(); };
  window.__almFichaNuevaIniciar = function () {
    var f = estado.ficha, cli = ((document.getElementById('alm-cliente') || {}).value || '').trim();
    var q = String(f.busca || ''); var pl = (q.match(/PL\s*\/?\s*\d+\S*/i) || [''])[0].toUpperCase().replace(/\s+/g, '');
    f.nueva = { razon: cli, nombre: pl ? '' : q, permiso: pl, direccion: '', municipio: '', contacto: '', tel: '', correo: '' }; f.est = null; renderFicha();
  };
  window.__almFichaNueva = function (k, v) { if (estado.ficha && estado.ficha.nueva) estado.ficha.nueva[k] = v; };
  window.__almFichaUbic = function (t) {
    t = String(t || '').trim();
    var m = t.match(/@(-?\d{1,2}\.\d+),(-?\d{2,3}\.\d+)/) || t.match(/[?&](?:q|query|ll)=(-?\d{1,2}\.\d+),\s*(-?\d{2,3}\.\d+)/) || t.match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{2,3}\.\d{3,})/);
    if (!m) { alert(/goo\.gl|maps\.app/.test(t) ? 'Esa liga corta no trae las coordenadas. Ábrela, mantén presionado el punto en el mapa y copia los números (ej. 28.6353, -106.0889).' : 'No encontré coordenadas. Pega la liga de Google Maps o los números (ej. 28.6353, -106.0889).'); return; }
    estado.ficha.lat = +(+m[1]).toFixed(6); estado.ficha.lng = +(+m[2]).toFixed(6); renderFicha();
  };
  function fichaFaltantes(fc) {
    var falta = [];
    if (fc.est) { if (!(fc.lat && fc.lng)) falta.push('la ubicación de la estación (liga de Google Maps)'); }
    else if (fc.nueva) {
      // 26-oct-2026 (Glen): la estación nueva se da de alta sin datos obligatorios.
    } else falta.push('la estación (búscala en el catálogo o captúrala si no está)');
    return falta;
  }
  // Si la estación es nueva, se da de alta en el catálogo maestro (sin duplicar por PL) antes de guardar el pedido.
  function fichaPrepararEstacion(ficha) {
    var fc = estado.ficha;
    if (!ficha || !fc) return Promise.resolve();
    if (fc.est) { ficha.estacionCatalogoId = fc.est.id; ficha.estacionPermiso = estPL(fc.est) || null; ficha.direccion = estDir(fc.est) || null; ficha.lat = fc.lat; ficha.lng = fc.lng; return Promise.resolve(); }
    if (!fc.nueva || typeof window.tcSbSesion !== 'function') return Promise.resolve();
    var n = fc.nueva, pl = String(n.permiso || '').replace(/\s+/g, '').toUpperCase();
    var razon = String(n.razon || '').trim(), nom = String(n.nombre || '').trim(), dirN = String(n.direccion || '').trim(), mun = String(n.municipio || '').trim();
    ficha.estacion = nom || razon || 'SIN NOMBRE (COMPLETAR)'; ficha.estacionPermiso = pl || null; ficha.direccion = [dirN, mun].filter(Boolean).join(', ') || null; ficha.lat = fc.lat; ficha.lng = fc.lng;
    ficha.contacto = { nombre: String(n.contacto || '').trim(), telefono: String(n.tel || '').replace(/\D/g, '').slice(-10), correo: String(n.correo || '').trim().toLowerCase() || null };
    // Si no se capturó nada de la estación, no se crea un registro vacío en el catálogo.
    if (!(razon || nom || pl || dirN || mun || (fc.lat && fc.lng))) return Promise.resolve();
    return window.tcSbSesion().then(function (sb) {
      // Sin PL no se busca duplicado por PL (si no, se ligaría a cualquier estación sin PL).
      var buscar = pl ? sb.from('estaciones_servicio').select('id').eq('permiso', pl).limit(1) : Promise.resolve({ data: [] });
      return buscar.then(function (r) {
        if (r.data && r.data.length) { ficha.estacionCatalogoId = r.data[0].id; return sb.from('estaciones_servicio').update({ lat: fc.lat, lng: fc.lng, ubicacion_fuente: 'ventas_pedido', actualizado_en: new Date().toISOString() }).eq('id', r.data[0].id).is('lat', null); }
        return sb.from('estaciones_servicio').insert({ razon_social: (razon || nom || 'SIN NOMBRE (COMPLETAR)').toUpperCase(), nombre_comercial: nom || null, permiso: pl || null,
          direccion_normalizada: dirN || null, municipio: mun || null, estado: 'Chihuahua', lat: fc.lat || null, lng: fc.lng || null, activo: true,
          fuente_datos: 'ventas', ubicacion_fuente: 'ventas_pedido', ubicacion_verificada: false, encargado: String(n.contacto || '').trim() || null }).select('id').single()
          .then(function (r2) { if (r2.data) { ficha.estacionCatalogoId = r2.data.id; if (window.__almInvalidarCacheEstaciones) window.__almInvalidarCacheEstaciones(); } });
      });
    }).catch(function (e) { console.warn('[almacen-pdf] alta de estación:', e); });
  }
  // Un clic: todas las partidas marcadas como servicio/viáticos pasan a producto (Almacén) y la ficha deja de pedirse.
  window.__almNoEsServicio = function () {
    var n = 0;
    (estado.productos || []).forEach(function (p) { if (p.tipo === 'servicio' || p.tipo === 'viaticos') { p.tipo = 'producto'; p.tipoManual = true; n++; } });
    estado.ficha = null;
    if (typeof renderRows === 'function') renderRows(); else renderClasif();
    msg('');
    if (n && window.mostrarPush) window.mostrarPush('Pedido', n + ' partida(s) pasaron a Almac\u00e9n como producto.', '');
  };
  window.__almPdfTipo = function (i, v) { if (estado.productos[i]) { estado.productos[i].tipo = v; estado.productos[i].tipoManual = true; renderClasif(); } };
  window.__almPdfReclasificar = function (i) { var p = estado.productos[i]; if (p && !p.tipoManual) { p.tipo = tipoLinea(p); renderRows(); } };
  window.__almPdfEmpresa = function (v) { estado.empresa = v; };

  // Pantalla de configuración (solo admins): claves por área, empresas y WhatsApp de Compras.
  window.__almPdfConfigClaves = function () {
    cargarClasif(true).then(function (cfg) {
      var lista = function (a) { return (a || []).join(', '); };
      var ov = document.createElement('div'); ov.className = 'alm-cfg-ov';
      ov.innerHTML = '<div class="alm-cfg-card">'
        + '<div style="font-size:15px;font-weight:800;color:#0f172a;">Claves y empresas de los pedidos</div>'
        + '<div style="font-size:12px;color:#64748b;margin-top:4px;">Separa las claves con comas. Lo que no est\u00e9 en ninguna lista se trata como producto de Almac\u00e9n.</div>'
        + '<label>Claves de servicio (van a Operaciones)</label><textarea id="cfg-serv" rows="2">' + esc(lista(cfg.clavesServicio)) + '</textarea>'
        + '<label>Palabras con las que empieza la descripci\u00f3n de un servicio (van a Operaciones aunque la clave no est\u00e9 arriba)</label><textarea id="cfg-palserv" rows="2">' + esc(lista(cfg.palabrasServicio)) + '</textarea>'
        + '<label>Claves de vi\u00e1ticos (van a Operaciones)</label><textarea id="cfg-via" rows="2">' + esc(lista(cfg.clavesViaticos)) + '</textarea>'
        + '<label>Claves PRO \u00b7 sobre pedido (van a Compras)</label><textarea id="cfg-pro" rows="2">' + esc(lista(cfg.clavesPro)) + '</textarea>'
        + '<label>WhatsApp de Compras (con 52 al inicio)</label><input id="cfg-wa" value="' + esc(cfg.whatsappCompras || '') + '">'
        + '<label>Avisar a Compras (correos, separados por coma)</label><input id="cfg-av-comp" value="' + esc(lista(cfg.avisosCompras)) + '">'
        + '<label>Avisar a Operaciones (correos)</label><input id="cfg-av-ops" value="' + esc(lista(cfg.avisosOperaciones)) + '">'
        + '<label>Avisar a Almac\u00e9n (correos)</label><input id="cfg-av-alm" value="' + esc(lista(cfg.avisosAlmacen)) + '">'
        + '<label>Empresas (una por l\u00ednea: CLAVE | Nombre | textos a buscar en el encabezado del PDF separados por coma)</label>'
        + '<textarea id="cfg-emp" rows="6">' + esc((cfg.empresas || []).map(function (e) { return e.clave + ' | ' + e.nombre + ' | ' + (e.buscar || []).join(', '); }).join('\n')) + '</textarea>'
        + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;">'
        +   '<button class="alm-btn alm-btn-sec" id="cfg-cancel">Cancelar</button><button class="alm-btn alm-btn-ok" id="cfg-ok">Guardar</button>'
        + '</div></div>';
      document.body.appendChild(ov);
      var aLista = function (id) { return document.getElementById(id).value.split(',').map(normClave).filter(Boolean); };
      var correos = function (id) { return document.getElementById(id).value.split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(function (x) { return x.indexOf('@') > 0; }); };
      ov.querySelector('#cfg-cancel').onclick = function () { ov.remove(); };
      ov.querySelector('#cfg-ok').onclick = function () {
        var empresas = document.getElementById('cfg-emp').value.split('\n').map(function (l) {
          var p = l.split('|').map(function (x) { return x.trim(); });
          if (!p[0]) return null;
          return { clave: p[0].toUpperCase(), nombre: p[1] || p[0], buscar: (p[2] || p[0]).split(',').map(function (x) { return x.trim(); }).filter(Boolean) };
        }).filter(Boolean);
        var datos = { clavesServicio: aLista('cfg-serv'), palabrasServicio: aLista('cfg-palserv'), clavesViaticos: aLista('cfg-via'), clavesPro: aLista('cfg-pro'),
          whatsappCompras: document.getElementById('cfg-wa').value.replace(/\D/g, ''), empresas: empresas,
          avisosCompras: correos('cfg-av-comp'), avisosOperaciones: correos('cfg-av-ops'), avisosAlmacen: correos('cfg-av-alm') };
        window.tcSbDocs.updateDoc('config_portal', 'clasificacion_pedidos', datos).then(function () {
          _clasifCfg = Object.assign({}, CLASIF_DEFAULT, cfg, datos);
          estado.productos.forEach(function (p) { if (!p.tipoManual) p.tipo = tipoLinea(p); });
          ov.remove(); renderRows();
        }).catch(function (e) { alert('No se pudo guardar: ' + (e && e.message || e)); });
      };
    });
  };
 
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }
 
  // =====================================================================
  //  DESTINO DE ENTREGA — campos condicionales según el tipo elegido
  // =====================================================================
  function opcionesAlmacenesHtml(lista, selected){
    return (lista||ALMACENES_FALLBACK).map(function(a){
      return '<option value="' + esc(a) + '"' + (selected===a?' selected':'') + '>' + esc(a) + '</option>';
    }).join('');
  }
 
  window.__almPdfDestinoChange = function(tipo){
    var extra = document.getElementById('alm-destino-extra');
    if (!extra) return;
    if (tipo === 'paqueteria'){
      var prev = estado.caratulaImg
        ? '<img class="alm-destino-caratula-prev" id="alm-destino-caratula-img" src="' + esc(estado.caratulaImg) + '">'
        : '';
      var folioAct = (document.getElementById('alm-folio')||{}).value || '';
      var almacenAct = (document.getElementById('alm-almacen')||{}).value || '';
      var vendedorAct = (document.getElementById('alm-vendedor')||{}).value || '';
      var hoy = new Date().toLocaleDateString('es-MX');
      var R = REMITENTE_DEFAULT;
      extra.innerHTML =
          '<div class="alm-caratula-box">'
        +   '<div class="alm-caratula-tit">Car\u00e1tula de env\u00edo de mercanc\u00eda</div>'
        +   '<div class="alm-caratula-sub">Solicitante</div>'
        +   '<div class="alm-destino-fld"><input id="cx-solicitante" value="' + esc(vendedorAct) + '" placeholder="Nombre de qui\u00e9n solicita"></div>'
        +   '<div class="alm-caratula-sub">Datos del remitente</div>'
        +   '<div class="alm-destino-fld"><label>Nombre</label><input id="cx-rem-nombre" value="' + esc(R.nombre) + '"></div>'
        +   '<div class="alm-destino-fld"><label>RFC</label><input id="cx-rem-rfc" value="' + esc(R.rfc) + '"></div>'
        +   '<div class="alm-destino-fld"><label>Direcci\u00f3n</label><input id="cx-rem-dir" value="' + esc(R.direccion) + '"></div>'
        +   '<div class="alm-destino-fld"><label>Colonia</label><input id="cx-rem-col" value="' + esc(R.colonia) + '"></div>'
        +   '<div class="alm-destino-fld"><label>C.P.</label><input id="cx-rem-cp" value="' + esc(R.cp) + '"></div>'
        +   '<div class="alm-destino-fld"><label>Ciudad, Estado</label><input id="cx-rem-ciu" value="' + esc(R.ciudadEstado) + '"></div>'
        +   '<div class="alm-destino-fld"><label>Tel\u00e9fono</label><input id="cx-rem-tel" value="' + esc(R.telefono) + '"></div>'
        +   '<div class="alm-caratula-sub">Datos del destinatario</div>'
        +   '<div id="alm-estacion-wrap"></div>'
        +   '<div class="alm-destino-fld"><label>Nombre / Empresa</label><input id="cx-dest-nombre" placeholder="Nombre de la estaci\u00f3n o cliente"></div>'
        +   '<div class="alm-destino-fld"><label>RFC</label><input id="cx-dest-rfc"></div>'
        +   '<div class="alm-destino-fld"><label>R\u00e9gimen fiscal</label><input id="cx-dest-regimen"></div>'
        +   '<div class="alm-destino-fld"><label>Direcci\u00f3n</label><input id="cx-dest-dir"></div>'
        +   '<div class="alm-destino-fld"><label>Colonia</label><input id="cx-dest-col"></div>'
        +   '<div class="alm-destino-fld"><label>C.P.</label><input id="cx-dest-cp"></div>'
        +   '<div class="alm-destino-fld"><label>Ciudad, Estado</label><input id="cx-dest-ciu"></div>'
        +   '<div class="alm-destino-fld"><label>Tel\u00e9fono</label><input id="cx-dest-tel"></div>'
        +   '<div class="alm-destino-fld"><label>Correo</label><input id="cx-dest-correo"></div>'
        +   htmlSelectorUbic(true)
        +   '<div class="alm-caratula-sub">Datos del env\u00edo</div>'
        +   '<div class="alm-destino-fld"><label>Paqueter\u00eda</label><input id="cx-paqueteria" placeholder="Ej. Mensajer\u00eda Express"></div>'
        +   '<div class="alm-destino-fld"><label>Gu\u00eda (opcional)</label><input id="cx-guia"></div>'
        +   '<div class="alm-destino-fld"><label>Tipo de env\u00edo</label><input id="cx-tipo-envio" placeholder="Ej. Terrestre, express"></div>'
        +   '<div class="alm-destino-fld"><label>Atenci\u00f3n a</label><input id="cx-atencion"></div>'
        +   '<div id="alm-punto-recoleccion-wrap"></div>'
        +   '<div class="alm-destino-fld"><label>Referencias</label><input id="cx-referencias"></div>'
        +   '<div class="alm-destino-fld"><label>Instrucciones especiales</label><textarea id="cx-instrucciones" rows="2"></textarea></div>'
        +   '<div class="alm-destino-fld"><label>Flete</label><select id="cx-flete"><option value="pagado">Flete pagado</option><option value="por_cobrar">Flete por cobrar</option></select></div>'
        +   '<div class="alm-destino-fld"><label>Entrega</label><select id="cx-entrega-tipo"><option value="oficina">Ocurre oficina</option><option value="domicilio">Domicilio</option></select></div>'
        +   '<div class="alm-destino-fld"><label>Almac\u00e9n / N\u00famero de pedido / Fecha</label><input value="' + esc(almacenAct) + ' \u00b7 ' + esc(folioAct) + ' \u00b7 ' + esc(hoy) + '" disabled style="color:#94a3b8;background:#f1f5f9;"></div>'
        +   '<button type="button" class="alm-addrow" style="margin-top:6px;" onclick="window.__almPdfVerCaratula()">\ud83d\udc41\ufe0f Vista previa de la car\u00e1tula</button>'
        + '</div>'
        + '<div class="alm-destino-fld" style="margin-top:12px;"><label>\u00bfYa tienes la car\u00e1tula en papel? (opcional)</label>' + prev
        + '<button type="button" class="alm-addrow" style="margin-top:6px;" onclick="window.__almPdfElegirCaratula()">' + (estado.caratulaImg?'Cambiar foto':'Subir foto en su lugar') + '</button>'
        + '<input type="file" id="alm-destino-caratula-file" accept="image/*" style="display:none"></div>';
      extra.insertAdjacentHTML('afterbegin', '<div id="alm-libreta"></div>');
      estado.locUbic = null; estado.estacionSeleccionada = null;
      renderDestinoEstacion();
      renderPuntoRecoleccion();
      pintarLibreta('paqueteria');
    } else if (tipo === 'entrega_chihuahua'){
      extra.innerHTML = '<div id="alm-libreta"></div><div id="alm-estacion-wrap"></div><div id="alm-local-box"></div>';
      renderDestinoEstacion();
      renderCajaLocal();
      pintarLibreta('local');
    } else if (tipo === 'traslado_almacenes'){
      extra.innerHTML =
          '<div id="alm-almacen-wrap-almacenOrigen"></div>'
        + '<div id="alm-almacen-wrap-almacenDestino"></div>';
      renderSelectorAlmacen('almacenOrigen');
      renderSelectorAlmacen('almacenDestino');
    } else {
      extra.innerHTML = '';
    }
  };

  // ── Destino "Entrega en Chihuahua (estación)" — buscador sobre el catálogo
  //    maestro estaciones_servicio. Con estación elegida, la dirección viene
  //    del catálogo (fuente única); "usar dirección escrita a mano" conserva
  //    la captura manual de siempre para excepciones fuera del catálogo. ──
  function renderDestinoEstacion(){
    setTimeout(function(){ if (document.getElementById('alm-loc-ubic')) resolverUbicLocal(); }, 0);
    var extra = document.getElementById('alm-estacion-wrap') || document.getElementById('alm-destino-extra');
    if (!extra) return;
    var sel = estado.estacionSeleccionada;
    if (sel){
      extra.innerHTML =
          '<div class="alm-estacion-selected">'
        +   '<div class="n">' + esc(sel.nombreComercial || sel.razonSocial) + '</div>'
        +   (sel.nombreComercial && sel.razonSocial && sel.nombreComercial !== sel.razonSocial ? '<div class="d">' + esc(sel.razonSocial) + '</div>' : '')
        +   '<div class="d">' + esc(sel.direccionNormalizada || sel.domicilioRaw || '') + (sel.municipio ? ' \u00b7 ' + esc(sel.municipio) : '') + '</div>'
        +   '<button type="button" onclick="window.__almPdfEstacionQuitar()">Cambiar estación</button>'
        + '</div>';
      return;
    }
    extra.innerHTML =
        '<div class="alm-destino-fld alm-estacion-search">'
      +   '<label>Buscar estación (Chihuahua)</label>'
      +   '<input id="alm-estacion-q" placeholder="Razón social, municipio, colonia o permiso…" autocomplete="off" '
      +     'oninput="window.__almPdfEstacionBuscar(this.value)" '
      +     'onblur="setTimeout(function(){var b=document.getElementById(\'alm-estacion-results\');if(b)b.style.display=\'none\';},150)">'
      +   '<div id="alm-estacion-results" class="alm-estacion-results" style="display:none;"></div>'
      + '</div>'
      + (esPaqueteria() ? '' : '<button type="button" class="alm-estacion-link" onclick="window.__almPdfEstacionManual()">La estación no está en el catálogo / usar dirección escrita a mano</button>');
    cargarCatalogoEstaciones(); // precarga en cache; no bloquea el render del campo
  }

  window.__almPdfEstacionBuscar = function(valor){
    var box = document.getElementById('alm-estacion-results');
    if (!box) return;
    var q = (valor || '').trim().toLowerCase();
    if (!q){ box.style.display = 'none'; box.innerHTML = ''; return; }
    cargarCatalogoEstaciones().then(function(lista){
      var actual = document.getElementById('alm-estacion-q');
      if (!actual || actual.value.trim().toLowerCase() !== q) return; // el usuario ya escribió otra cosa mientras cargaba
      var resultados = lista.filter(function(e){
        var texto = [e.nombreComercial, e.razonSocial, e.municipio, e.colonia, e.permiso, e.domicilioRaw, e.codigoPostal].filter(Boolean).join(' ').toLowerCase();
        return texto.indexOf(q) !== -1;
      }).slice(0, 25);
      if (!resultados.length){
        box.innerHTML = '<div class="alm-estacion-item" style="cursor:default;color:#94a3b8;">Sin resultados en el catálogo.</div>';
        box.style.display = 'block';
        return;
      }
      box.innerHTML = resultados.map(function(e){
        return '<div class="alm-estacion-item" onmousedown="window.__almPdfEstacionElegir(\'' + e.id + '\')">'
          +   '<div class="n">' + esc(e.nombreComercial || e.razonSocial) + (latLngEstacion(e) ? '' : ' <span style="color:#b91c1c;font-weight:600;font-size:11px">(sin ubicaci\u00f3n registrada)</span>') + '</div>'
          +   '<div class="d">' + esc(e.municipio) + ' · ' + esc(e.domicilioRaw) + '</div>'
          + '</div>';
      }).join('');
      box.style.display = 'block';
    });
  };

  window.__almPdfEstacionElegir = function(estacionId){
    cargarCatalogoEstaciones().then(function(lista){
      var e = lista.find(function(x){ return x.id === estacionId; });
      if (!e) return;
      estado.estacionSeleccionada = e;
      estado.locUbic = null;   // la ubicación pasa a ser la de la estación elegida
      renderDestinoEstacion();
      if (esPaqueteria()) {     // llena el destinatario con los datos reales de la estación
        ponerValor('cx-dest-nombre', e.nombreComercial || e.razonSocial);
        if (e.rfc) ponerValor('cx-dest-rfc', e.rfc);
        ponerValor('cx-dest-dir', e.direccionNormalizada || e.domicilioRaw);
        ponerValor('cx-dest-col', e.colonia); ponerValor('cx-dest-cp', e.codigoPostal);
        ponerValor('cx-dest-ciu', [e.municipio, e.estado].filter(Boolean).join(', '));
      }
    });
  };

  window.__almPdfEstacionQuitar = function(){
    estado.estacionSeleccionada = null;
    if (estado.locUbic && estado.locUbic.fuente === 'estacion') estado.locUbic = null;
    renderDestinoEstacion();
  };

  // Modo manual (excepción — estación no está en el catálogo)
  window.__almPdfEstacionManual = function(){
    var extra = document.getElementById('alm-estacion-wrap') || document.getElementById('alm-destino-extra');
    if (!extra) return;
    extra.innerHTML =
        '<div class="alm-destino-fld"><label>Dirección de la estación (manual)</label><textarea id="alm-destino-dir" rows="2" placeholder="Dirección completa de la estación de servicio"></textarea></div>'
      + '<button type="button" class="alm-estacion-link" onclick="window.__almPdfEstacionBuscarModo()">Buscar en el catálogo en su lugar</button>';
    var dirEl = document.getElementById('alm-destino-dir');
    var entregaEl = document.getElementById('alm-entrega');
    if (dirEl && !dirEl.value && entregaEl && entregaEl.value) dirEl.value = entregaEl.value;
  };

  window.__almPdfEstacionBuscarModo = function(){
    estado.estacionSeleccionada = null;
    renderDestinoEstacion();
  };

  // ── Selector genérico de un punto del catálogo puntos_referencia — buscador +
  //    alta inline (geocodificación por dirección o pin manual en mini-mapa).
  //    Reutilizado en 3 lugares ("target"), cada uno con su propio estado y
  //    su propio juego de ids en el DOM (para poder mostrar dos a la vez, como
  //    almacén origen + destino, sin que se pisen los campos):
  //      'recoleccion'    → destino "paquetería" (cualquier tipo de punto)
  //      'almacenOrigen'  → destino "traslado_almacenes", almacén de salida
  //      'almacenDestino' → destino "traslado_almacenes", almacén de llegada ──
  var SELECTOR_CFG = {
    recoleccion:    { estadoKey: 'puntoSeleccionado',        wrapId: 'alm-punto-recoleccion-wrap',     tipoFiltro: null, fuente:'puntos',   tipoDefaultNuevo: 'paqueteria', label: 'Punto de recolecci\u00f3n / entrega (paquetera, plaza, oficina...)', placeholder: 'Nombre de la sucursal, plaza, direcci\u00f3n\u2026' },
    // Los almacenes/oficinas de la empresa (Ju\u00e1rez, Parral, Monterrey...) ya est\u00e1n
    // dados de alta como CLIENTES en ventas_clientes (con lat/lng) \u2014 no se duplica un
    // cat\u00e1logo aparte, se busca directo ah\u00ed. Alta de una oficina nueva = alta de cliente
    // nuevo en Ventas, no algo que se registre desde aqu\u00ed.
    almacenOrigen:  { estadoKey: 'almacenOrigenSeleccionado', wrapId: 'alm-almacen-wrap-almacenOrigen', tipoFiltro: null, fuente:'clientes', label: 'Almac\u00e9n / oficina origen',  placeholder: 'Nombre de la oficina o ciudad (Ju\u00e1rez, Parral\u2026)' },
    almacenDestino: { estadoKey: 'almacenDestinoSeleccionado',wrapId: 'alm-almacen-wrap-almacenDestino',tipoFiltro: null, fuente:'clientes', label: 'Almac\u00e9n / oficina destino', placeholder: 'Nombre de la oficina o ciudad (Ju\u00e1rez, Parral\u2026)' }
  };
  var _clientesOficinasCache = null;
  window.__almInvalidarCacheClientesOficinas = function(){ _clientesOficinasCache = null; };
  function cargarCatalogoClientesOficinas(){
    if (_clientesOficinasCache) return Promise.resolve(_clientesOficinasCache);
    return cargarFirestore().then(function(fs){
      if (!window.db) return [];
      return (window.tcFSPuente ? window.tcFSPuente().then(function(F){ return F.getDocs(F.collection(window.db,'ventas_clientes')); }) : fs.getDocs(fs.collection(window.db,'ventas_clientes'))).then(function(snap){
        var lista = [];
        snap.forEach(function(d){
          var c = d.data()||{};
          if (c.lat == null || c.lng == null) return; // sin ubicaci\u00f3n capturada, no sirve para el mapa
          lista.push({ id: d.id, nombre: c.nombre||'\u2014', tipo:'oficina', direccion: c.direccionEntrega||c.direccion||c.dir||'', ciudad: c.ciudad||'', lat: c.lat, lng: c.lng, contacto: c.contacto||'', tel: c.tel||c.telefono||'' });
        });
        _clientesOficinasCache = lista;
        return lista;
      });
    }).catch(function(err){ console.warn('[almacen-pdf] no se pudo cargar ventas_clientes:', err); return []; });
  }
  function renderPuntoRecoleccion(){ renderSelectorPunto('recoleccion'); }
  function renderSelectorAlmacen(target){ renderSelectorPunto(target); }
  function renderSelectorPunto(target){
    var cfg = SELECTOR_CFG[target];
    var wrap = document.getElementById(cfg.wrapId);
    if (!wrap) return;
    var horarioHtml = target === 'recoleccion'
      ? '<div class="alm-destino-fld"><label>Horario / instrucciones para el paquetero</label>'
        + '<input id="cx-recoleccion-horario" placeholder="Ej. despu\u00e9s de las 2pm, preguntar por Lupita"></div>'
      : '';
    var p = estado[cfg.estadoKey];
    if (p){
      wrap.innerHTML =
          '<div class="alm-destino-fld"><label>' + esc(cfg.label) + '</label>'
        +   '<div class="alm-estacion-selected">'
        +     '<div class="n">' + esc(p.nombre) + ' <span class="alm-punto-tipo">' + esc(tipoPuntoLabel(p.tipo)) + '</span></div>'
        +     '<div class="d">' + esc(p.direccion || 'Sin dirección capturada') + '</div>'
        +     '<button type="button" onclick="window.__almPdfPuntoQuitar(\'' + target + '\')">Cambiar</button>'
        +   '</div>'
        + '</div>'
        + horarioHtml;
      return;
    }
    var altaHtml = cfg.fuente === 'clientes'
      ? '<div style="font-size:10.5px;color:#94a3b8;margin-top:2px;">¿No aparece? Dalo de alta como cliente en Ventas — aquí se ve en cuanto lo guardes, sin nada más que hacer.</div>'
      : '<button type="button" class="alm-estacion-link" onclick="window.__almPdfPuntoRegistrarNuevo(\'' + target + '\')">No está en el catálogo · registrar nuevo</button><div id="alm-punto-nuevo-form-' + target + '"></div>';
    wrap.innerHTML =
        '<div class="alm-destino-fld alm-estacion-search">'
      +   '<label>' + esc(cfg.label) + '</label>'
      +   '<input id="alm-punto-q-' + target + '" placeholder="' + esc(cfg.placeholder) + '" autocomplete="off" '
      +     'oninput="window.__almPdfPuntoBuscar(\'' + target + '\',this.value)" '
      +     'onblur="setTimeout(function(){var b=document.getElementById(\'alm-punto-results-' + target + '\');if(b)b.style.display=\'none\';},150)">'
      +   '<div id="alm-punto-results-' + target + '" class="alm-estacion-results" style="display:none;"></div>'
      + '</div>'
      + altaHtml
      + horarioHtml;
    if (cfg.fuente === 'clientes') cargarCatalogoClientesOficinas(); else cargarCatalogoPuntos(); // precarga en cache
  }

  window.__almPdfPuntoBuscar = function(target, valor){
    var cfg = SELECTOR_CFG[target];
    var box = document.getElementById('alm-punto-results-' + target);
    if (!box) return;
    var q = (valor || '').trim().toLowerCase();
    if (!q){ box.style.display = 'none'; box.innerHTML = ''; return; }
    var promesa = cfg.fuente === 'clientes' ? cargarCatalogoClientesOficinas() : cargarCatalogoPuntos();
    promesa.then(function(lista){
      var actual = document.getElementById('alm-punto-q-' + target);
      if (!actual || actual.value.trim().toLowerCase() !== q) return; // ya escribió otra cosa mientras cargaba
      var resultados = lista.filter(function(pt){
        if (cfg.tipoFiltro && pt.tipo !== cfg.tipoFiltro) return false;
        var texto = [pt.nombre, pt.direccion, pt.tipo, pt.notas].filter(Boolean).join(' ').toLowerCase();
        return texto.indexOf(q) !== -1;
      }).slice(0, 20);
      if (!resultados.length){
        box.innerHTML = '<div class="alm-estacion-item" style="cursor:default;color:#94a3b8;">Sin resultados'+(cfg.fuente==='clientes'?' — revisa que el cliente tenga ubicación en Ventas.':' — usa "registrar nuevo".')+'</div>';
        box.style.display = 'block';
        return;
      }
      box.innerHTML = resultados.map(function(pt){
        return '<div class="alm-estacion-item" onmousedown="window.__almPdfPuntoElegir(\'' + target + '\',\'' + pt.id + '\')">'
          +   '<div class="n">' + esc(pt.nombre) + ' <span class="alm-punto-tipo">' + esc(tipoPuntoLabel(pt.tipo)) + '</span></div>'
          +   '<div class="d">' + esc(pt.direccion || '') + '</div>'
          + '</div>';
      }).join('');
      box.style.display = 'block';
    });
  };

  window.__almPdfPuntoElegir = function(target, id){
    var cfg = SELECTOR_CFG[target];
    var promesa = cfg.fuente === 'clientes' ? cargarCatalogoClientesOficinas() : cargarCatalogoPuntos();
    promesa.then(function(lista){
      var pt = lista.find(function(x){ return x.id === id; });
      if (!pt) return;
      estado[cfg.estadoKey] = pt;
      renderSelectorPunto(target);
    });
  };

  window.__almPdfPuntoQuitar = function(target){
    estado[SELECTOR_CFG[target].estadoKey] = null;
    renderSelectorPunto(target);
  };

  window.__almPdfPuntoRegistrarNuevo = function(target){
    var cfg = SELECTOR_CFG[target];
    var box = document.getElementById('alm-punto-nuevo-form-' + target);
    if (!box) return;
    estado.puntoNuevo[target] = null;
    var opcionesTipo = cfg.tipoFiltro
      ? '<option value="' + cfg.tipoFiltro + '" selected>' + esc(tipoPuntoLabel(cfg.tipoFiltro)) + '</option>'
      : '<option value="paqueteria">Paquetería</option><option value="plaza">Plaza</option>'
        + '<option value="almacen">Almacén propio</option><option value="oficina">Oficina</option><option value="otro">Otro</option>';
    box.innerHTML =
        '<div class="alm-punto-nuevo-box">'
      +   '<div class="alm-destino-fld"><label>Nombre</label><input id="alm-punto-nombre-' + target + '" placeholder="Ej. Estafeta Sucursal Centro \u00b7 Plaza Ju\u00e1rez"></div>'
      +   '<div class="alm-destino-fld"><label>Tipo</label><select id="alm-punto-tipo-' + target + '"' + (cfg.tipoFiltro ? ' disabled' : '') + '>' + opcionesTipo + '</select></div>'
      +   '<div class="alm-destino-fld"><label>Direcci\u00f3n</label><input id="alm-punto-dir-' + target + '" placeholder="Calle, colonia, ciudad"></div>'
      +   '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;">'
      +     '<button type="button" class="alm-addrow" onclick="window.__almPdfPuntoGeocodificar(\'' + target + '\')">\ud83d\udccd Geocodificar por direcci\u00f3n</button>'
      +     '<button type="button" class="alm-addrow" onclick="window.__almPdfPuntoMostrarMapa(\'' + target + '\')">\ud83d\uddfa\ufe0f Marcar en mapa</button>'
      +   '</div>'
      +   '<div id="alm-punto-coord-msg-' + target + '" class="alm-punto-coord"></div>'
      +   '<div id="alm-punto-mapa-wrap-' + target + '"></div>'
      +   '<div style="display:flex;gap:8px;margin-top:8px;align-items:center;">'
      +     '<button type="button" class="alm-addrow alm-btn-ok" onclick="window.__almPdfPuntoGuardar(\'' + target + '\')">Guardar y usarlo</button>'
      +     '<button type="button" class="alm-estacion-link" onclick="window.__almPdfPuntoCancelarNuevo(\'' + target + '\')">Cancelar</button>'
      +   '</div>'
      + '</div>';
  };

  window.__almPdfPuntoCancelarNuevo = function(target){
    var box = document.getElementById('alm-punto-nuevo-form-' + target);
    if (box) box.innerHTML = '';
    estado.puntoNuevo[target] = null;
  };

  window.__almPdfPuntoGeocodificar = function(target){
    var dirEl = document.getElementById('alm-punto-dir-' + target);
    var dir = dirEl ? dirEl.value.trim() : '';
    var msgEl = document.getElementById('alm-punto-coord-msg-' + target);
    if (!dir){ if (msgEl) msgEl.textContent = 'Escribe la dirección primero.'; return; }
    if (msgEl) msgEl.textContent = 'Buscando coordenada…';
    geocodificarDireccion(dir).then(function(coord){
      if (!coord){ if (msgEl) msgEl.textContent = 'No se encontró — intenta con "Marcar en mapa".'; return; }
      estado.puntoNuevo[target] = { lat: coord.lat, lng: coord.lng };
      if (msgEl) msgEl.textContent = '\u2713 Coordenada encontrada: ' + coord.lat.toFixed(5) + ', ' + coord.lng.toFixed(5);
    });
  };

  window.__almPdfPuntoMostrarMapa = function(target){
    var wrap = document.getElementById('alm-punto-mapa-wrap-' + target);
    if (!wrap) return;
    wrap.innerHTML = '<div id="alm-punto-mapa-' + target + '" class="alm-punto-mapa"></div><div style="font-size:10.5px;color:#64748b;margin-top:4px;">Toca el mapa para marcar el punto exacto (se puede arrastrar el pin).</div>';
    cargarLeafletPunto().then(function(L){
      var actual = estado.puntoNuevo[target];
      var centro = (actual && actual.lat != null) ? [actual.lat, actual.lng] : [28.6353, -106.0889];
      var mapa = L.map('alm-punto-mapa-' + target).setView(centro, 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(mapa);
      var marcador = L.marker(centro, { draggable: true }).addTo(mapa);
      function actualizarCoord(latlng){
        estado.puntoNuevo[target] = { lat: latlng.lat, lng: latlng.lng };
        var msgEl = document.getElementById('alm-punto-coord-msg-' + target);
        if (msgEl) msgEl.textContent = '\u2713 Punto marcado: ' + latlng.lat.toFixed(5) + ', ' + latlng.lng.toFixed(5);
      }
      marcador.on('dragend', function(){ actualizarCoord(marcador.getLatLng()); });
      mapa.on('click', function(e){ marcador.setLatLng(e.latlng); actualizarCoord(e.latlng); });
    }).catch(function(err){
      wrap.innerHTML = '<div style="font-size:11.5px;color:#dc2626;">No se pudo cargar el mapa: ' + esc(err && err.message || err) + '</div>';
    });
  };

  window.__almPdfPuntoGuardar = function(target){
    var cfg = SELECTOR_CFG[target];
    var nombreEl = document.getElementById('alm-punto-nombre-' + target);
    var tipoEl = document.getElementById('alm-punto-tipo-' + target);
    var dirEl = document.getElementById('alm-punto-dir-' + target);
    var nombre = nombreEl ? nombreEl.value.trim() : '';
    var tipo = cfg.tipoFiltro || (tipoEl ? tipoEl.value : 'otro');
    var direccion = dirEl ? dirEl.value.trim() : '';
    var pn = estado.puntoNuevo[target];
    if (!nombre){ msg('Falta el nombre.', '#dc2626'); return; }
    if (!pn || pn.lat == null || pn.lng == null){ msg('Falta la coordenada \u2014 geocodifica la dirección o márcala en el mapa.', '#dc2626'); return; }
    guardarPuntoNuevo({ nombre: nombre, tipo: tipo, direccion: direccion, lat: pn.lat, lng: pn.lng }).then(function(id){
      estado[cfg.estadoKey] = { id: id, nombre: nombre, tipo: tipo, direccion: direccion, lat: pn.lat, lng: pn.lng };
      estado.puntoNuevo[target] = null;
      renderSelectorPunto(target);
      msg('Guardado y listo en el catálogo.', '#16a34a');
    }).catch(function(err){
      console.error('[almacen-pdf] error guardando punto:', err);
      msg('No se pudo guardar: ' + (err && err.message || err), '#dc2626');
    });
  };

  window.__almPdfAgregarAlmacen = function(){
    var nombre = prompt('Nombre del almacén nuevo (ej. TORREÓN):');
    if (!nombre) return;
    nombre = nombre.trim().toUpperCase();
    if (!nombre) return;
    agregarAlmacenNuevo(nombre).then(function(){
      return listaAlmacenes();
    }).then(function(lista){
      var selO = document.getElementById('alm-destino-origen'), selD = document.getElementById('alm-destino-destino');
      if (selO) selO.innerHTML = opcionesAlmacenesHtml(lista, nombre);
      if (selD) selD.innerHTML = opcionesAlmacenesHtml(lista, selD.value);
      if (window.mostrarPush) window.mostrarPush('Almacén', 'Almacén "' + nombre + '" agregado', '✅');
    }).catch(function(err){
      console.error('[almacen-pdf] agregar almacén:', err);
      if (window.mostrarPush) window.mostrarPush('Almacén', 'No se pudo agregar el almacén', '⚠️');
    });
  };
 
  window.__almPdfElegirCaratula = function(){
    var input = document.getElementById('alm-destino-caratula-file');
    if (!input) return;
    input.onchange = function(){
      var file = input.files && input.files[0]; input.value = '';
      if (!file) return;
      comprimirImagen(file).then(function(dataUrl){
        estado.caratulaImg = dataUrl;
        var img = document.getElementById('alm-destino-caratula-img');
        var boton = document.querySelector('#alm-destino-extra .alm-addrow');
        if (img) img.src = dataUrl;
        else if (boton) boton.insertAdjacentHTML('beforebegin', '<img class="alm-destino-caratula-prev" id="alm-destino-caratula-img" src="' + esc(dataUrl) + '">');
        if (boton) boton.textContent = 'Cambiar foto';
      }).catch(function(err){ console.error('[almacen-pdf] carátula:', err); });
    };
    input.click();
  };
 
  function comprimirImagen(file){
    return new Promise(function(resolve, reject){
      var reader = new FileReader();
      reader.onload = function(e){
        var img = new Image();
        img.onload = function(){
          var maxW = 480;
          var scale = Math.min(1, maxW / img.width);
          var w = Math.max(1, Math.round(img.width * scale)), h = Math.max(1, Math.round(img.height * scale));
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          var cx = c.getContext('2d');
          cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, w, h);
          cx.drawImage(img, 0, 0, w, h);
          resolve(c.toDataURL('image/jpeg', 0.72));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
 
  // Convierte el PDF (ArrayBuffer) a un data URL en base64, para adjuntarlo al pedido.
  function pdfABase64(buffer){
    var bytes = new Uint8Array(buffer);
    var binary = '', CHUNK = 0x8000;
    for (var i = 0; i < bytes.length; i += CHUNK){
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return 'data:application/pdf;base64,' + btoa(binary);
  }
 
  // =====================================================================
  //  CAR\u00c1TULA DE ENV\u00cdO — documento profesional (mismos datos, mejor dise\u00f1o)
  // =====================================================================
  // Texto legible para la carátula impresa: combina el punto elegido del
  // catálogo (nombre + dirección) con el horario/instrucciones libres.
  function textoRecoleccion(){
    var horario = (document.getElementById('cx-recoleccion-horario')||{}).value || '';
    var p = estado.puntoSeleccionado;
    if (!p) return horario.trim();
    var base = p.nombre + (p.direccion ? (' · ' + p.direccion) : '');
    return horario.trim() ? (base + ' · ' + horario.trim()) : base;
  }
  function leerCaratulaDelFormulario(){
    function v(id){ var el = document.getElementById(id); return el ? el.value.trim() : ''; }
    return {
      solicitante: v('cx-solicitante'),
      remitente: { nombre: v('cx-rem-nombre'), rfc: v('cx-rem-rfc'), direccion: v('cx-rem-dir'), colonia: v('cx-rem-col'), cp: v('cx-rem-cp'), ciudadEstado: v('cx-rem-ciu'), telefono: v('cx-rem-tel') },
      destinatario: { nombre: v('cx-dest-nombre'), rfc: v('cx-dest-rfc'), regimen: v('cx-dest-regimen'), direccion: v('cx-dest-dir'), colonia: v('cx-dest-col'), cp: v('cx-dest-cp'), ciudadEstado: v('cx-dest-ciu'), telefono: v('cx-dest-tel'), correo: v('cx-dest-correo') },
      paqueteria: v('cx-paqueteria'), guia: v('cx-guia'), tipoEnvio: v('cx-tipo-envio'), atencion: v('cx-atencion'),
      recoleccion: textoRecoleccion(), referencias: v('cx-referencias'), instrucciones: v('cx-instrucciones'),
      flete: (document.getElementById('cx-flete')||{}).value || 'pagado',
      entregaTipo: (document.getElementById('cx-entrega-tipo')||{}).value || 'oficina',
      folio: (document.getElementById('alm-folio')||{}).value || '', almacen: (document.getElementById('alm-almacen')||{}).value || '',
      fecha: new Date().toLocaleDateString('es-MX'),
      tipo: 'paqueteria',
      estacionId: estado.estacionSeleccionada ? estado.estacionSeleccionada.id : '',
      permiso: estado.estacionSeleccionada ? (estado.estacionSeleccionada.permiso || '') : '',
      lat: estado.locUbic ? estado.locUbic.lat : null, lng: estado.locUbic ? estado.locUbic.lng : null,
      ubicacionFuente: estado.locUbic ? estado.locUbic.fuente : ''
    };
  }
 
  var LOGO_TECNOCONTROL_B64 = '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';
 
  function construirCaratulaHTML(c){
    // Casilla en SVG (dic-2026): se imprime marcada aunque el navegador quite los fondos.
    function caja(on){ return on
      ? '<svg class="ce-box2" viewBox="0 0 13 13"><rect x=".8" y=".8" width="11.4" height="11.4" rx="2" fill="#13246B" stroke="#13246B" stroke-width="1.6"/><path d="M3.2 6.8l2.2 2.2 4.4-4.8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      : '<svg class="ce-box2" viewBox="0 0 13 13"><rect x=".8" y=".8" width="11.4" height="11.4" rx="2" fill="#fff" stroke="#13246B" stroke-width="1.6"/></svg>'; }
    function opcion(on, texto){ return '<span class="ce-opt' + (on ? ' on' : '') + '">' + caja(on) + texto + '</span>'; }
    function fila(label, valor){ return '<tr><td class="ce-k">' + esc(label) + '</td><td class="ce-v">' + esc(valor || '\u2014') + '</td></tr>'; }
    var R = c.remitente || {}, D = c.destinatario || {};
    return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Car\u00e1tula de env\u00edo ' + esc(c.folio) + '</title><style>'
      + '@page{size:letter portrait;margin:12mm;}'
      + '*{box-sizing:border-box;}'
      // dic-2026: sin esto, al imprimir con "Gráficos de fondo" apagado se perdían los fondos (palomitas en blanco)
      + '*,*::before,*::after{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important;}'
      + 'body{font-family:"Segoe UI",Arial,sans-serif;color:#1e293b;margin:0;padding:20px;background:#fff;max-width:800px;}'
      + '.ce-head{display:flex;align-items:center;justify-content:space-between;border-bottom:4px solid #E2231A;padding-bottom:14px;margin-bottom:18px;gap:16px;}'
      + '.ce-logo{height:50px;display:block;}'
      + '.ce-meta{text-align:right;font-size:11px;color:#475569;flex-shrink:0;}'
      + '.ce-meta b{color:#13246B;}'
      + '.ce-title{font-size:15px;font-weight:800;color:#fff;background:linear-gradient(90deg,#13246B,#1D3FAE);padding:10px 16px;border-radius:8px;margin-bottom:16px;border-left:6px solid #E2231A;}'
      + '.ce-grid{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:16px;}'
      + '.ce-box{border:1px solid #dbe3f5;border-radius:10px;overflow:hidden;}'
      + '.ce-box-h{background:#EEF2FF;color:#13246B;font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;padding:8px 12px;border-bottom:1px solid #dbe3f5;border-left:3px solid #E2231A;}'
      + 'table{width:100%;border-collapse:collapse;}'
      + '.ce-k{width:36%;font-size:10.5px;font-weight:700;color:#64748b;padding:6px 12px;border-top:1px solid #f1f5f9;vertical-align:top;}'
      + '.ce-v{font-size:11.5px;color:#1e293b;padding:6px 12px;border-top:1px solid #f1f5f9;}'
      + '.ce-envio{border:1px solid #dbe3f5;border-radius:10px;overflow:hidden;margin-bottom:16px;}'
      + '.ce-flags{display:flex;gap:14px;margin-top:14px;}'
      + '.ce-flag{flex:1;border:1px solid #dbe3f5;border-radius:10px;padding:10px 14px;font-size:11px;}'
      + '.ce-flag b{display:block;font-size:10px;color:#64748b;text-transform:uppercase;letter-spacing:.4px;margin-bottom:4px;}'
      + '.ce-check{color:#E2231A;font-weight:800;}'
      + '.ce-opt{display:inline-flex;align-items:center;margin-right:16px;}'
      + '.ce-box2{display:inline-block;width:13px;height:13px;margin-right:6px;flex-shrink:0;vertical-align:middle;}'
      + '.ce-opt.on{font-weight:800;color:#13246B;}'
      + '.ce-foot{margin-top:30px;font-size:9.5px;color:#94a3b8;text-align:center;}'
      + CSS_UBIC
      + '@media print{body{padding:0;}.ce-foot{margin-top:12px;}.ce-grid{margin-bottom:12px;}.ce-envio{margin-bottom:12px;}}'
      + '</style></head><body>'
      + '<div class="ce-head"><img class="ce-logo" src="data:image/png;base64,' + LOGO_TECNOCONTROL_B64 + '" alt="Tecnocontrol">'
      +   '<div class="ce-meta"><div>Solicitante: <b>' + esc(c.solicitante) + '</b></div><div>N\u00fam. pedido: <b>' + esc(c.folio) + '</b></div>'
      +   '<div>Almac\u00e9n: <b>' + esc(c.almacen) + '</b></div><div>Fecha: <b>' + esc(c.fecha) + '</b></div></div></div>'
      + '<div class="ce-title">Car\u00e1tula de env\u00edo de mercanc\u00eda</div>'
      + '<div class="ce-grid">'
      +   '<div class="ce-box"><div class="ce-box-h">Datos del remitente</div><table>'
      +     fila('Nombre', R.nombre) + fila('RFC', R.rfc) + fila('Direcci\u00f3n', R.direccion) + fila('Colonia', R.colonia)
      +     fila('C.P.', R.cp) + fila('Ciudad, Estado', R.ciudadEstado) + fila('Tel\u00e9fono', R.telefono)
      +   '</table></div>'
      +   '<div class="ce-box"><div class="ce-box-h">Datos del destinatario</div><table>'
      +     fila('Nombre', D.nombre) + fila('RFC', D.rfc) + fila('R\u00e9gimen fiscal', D.regimen) + fila('Direcci\u00f3n', D.direccion)
      +     fila('Colonia', D.colonia) + fila('C.P.', D.cp) + fila('Ciudad, Estado', D.ciudadEstado) + fila('Tel\u00e9fono', D.telefono) + fila('Correo', D.correo)
      +   '</table></div>'
      + '</div>'
      + bloqueUbicacionHTML(c, [D.direccion, D.colonia, D.cp ? 'C.P. ' + D.cp : '', D.ciudadEstado].filter(Boolean).join(', '))
      + '<div class="ce-envio"><div class="ce-box-h">Datos del env\u00edo</div><table>'
      +   fila('Paqueter\u00eda', c.paqueteria) + fila('Gu\u00eda', c.guia) + fila('Atenci\u00f3n a', c.atencion)
      +   fila('Recolecci\u00f3n', c.recoleccion) + fila('Referencias', c.referencias) + fila('Instrucciones especiales', c.instrucciones)
      + '</table></div>'
      + '<div class="ce-flags">'
      +   '<div class="ce-flag"><b>Fletera</b>' + opcion(c.flete==='pagado', 'Flete pagado') + opcion(c.flete==='por_cobrar', 'Flete por cobrar') + '</div>'
      +   '<div class="ce-flag"><b>Entrega</b>' + opcion(c.entregaTipo==='oficina', 'Ocurre oficina') + opcion(c.entregaTipo==='domicilio', 'Domicilio') + '</div>'
      + '</div>'
      + '<div class="ce-foot">www.tecnocontrol.com.mx</div>'
      + '<script>window.onload=function(){setTimeout(function(){window.print();},300);}<\/script>'
      + '</body></html>';
  }
 
  window.__almPdfVerCaratula = function(){
    var c = leerCaratulaDelFormulario();
    var w = window.open();
    window.tcCaratulaEnvioHTML(c, false).then(function (html) { if (w) { w.document.open(); w.document.write(html); w.document.close(); } });
  };
  // Para Almacén (almacen.js) y cualquier módulo que quiera imprimir la carátula de paquetería.
  window.tcCaratulaEnvioHTML = function (c, imprimir) {
    return completarUbicDesdeCatalogo(c).then(function () { return cargarQR().catch(function () { return null; }); }).then(function () {
      var h = construirCaratulaHTML(c);
      return imprimir === false ? h.replace('<script>window.onload=function(){setTimeout(function(){window.print();},300);}<\/script>', '') : h;
    });
  };
 
 
  // =====================================================================
  //  CARÁTULA DE ENTREGA LOCAL + LIBRETA DE DIRECCIONES (oct-2026)
  // =====================================================================
  function latLngEstacion(e){
    if (!e) return null;
    var lat = Number(e.lat != null ? e.lat : (e.latitud != null ? e.latitud : (e.ubicacion && e.ubicacion.lat)));
    var lng = Number(e.lng != null ? e.lng : (e.longitud != null ? e.longitud : (e.ubicacion && (e.ubicacion.lng != null ? e.ubicacion.lng : e.ubicacion.lon))));
    return (isFinite(lat) && isFinite(lng) && lat && lng) ? { lat: lat, lng: lng } : null;
  }
  function ligaMaps(c){
    if (c.lat && c.lng) return 'https://www.google.com/maps/search/?api=1&query=' + c.lat + ',' + c.lng;
    if (c.tipo === 'local') return '';   // sin coordenadas no se imprime un QR que lleve a un lugar adivinado
    var q = [c.direccion, c.municipio, 'Chihuahua'].filter(Boolean).join(', ');
    return q ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q) : '';
  }
  function vCampo(id){ var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function esPaqueteria(){ return !!document.getElementById('cx-dest-nombre'); }
  function htmlSelectorUbic(paq){
    return '<div class="alm-destino-fld"><label>Ubicaci\u00f3n exacta de entrega (va escrita y en QR en la car\u00e1tula)</label><div id="alm-loc-ubic"></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">'
      +   '<button type="button" class="alm-addrow" onclick="window.__almPdfLocCliente()">Usar la del cliente</button>'
      +   '<button type="button" class="alm-addrow" onclick="window.__almPdfLocMapa()">Marcar en el mapa</button>'
      +   '<button type="button" class="alm-addrow" onclick="window.__almPdfLocLiga()">Pegar liga de Google Maps</button>'
      +   (paq ? '<button type="button" class="alm-addrow" onclick="window.__almPdfLocDireccion()">Buscar por la direcci\u00f3n</button>' : '')
      + '</div><div id="alm-loc-mapa-wrap"></div></div>';
  }
  window.__almPdfLocDireccion = function () {
    var dir = [vCampo('cx-dest-dir'), vCampo('cx-dest-col'), vCampo('cx-dest-cp'), vCampo('cx-dest-ciu')].filter(Boolean).join(', ');
    if (!dir) { alert('Primero escribe la direcci\u00f3n del destinatario.'); return; }
    geocodificarDireccion(dir + ', M\u00e9xico').then(function (r) {
      if (!r) { alert('No se encontr\u00f3 esa direcci\u00f3n en el mapa. M\u00e1rcala en el mapa o pega la liga de Google Maps.'); return; }
      estado.locUbic = { lat: r.lat, lng: r.lng, fuente: 'direccion' }; pintarUbicLocal();
      window.__almPdfLocMapa();   // se abre el mapa para que confirmen o ajusten el punto
    });
  };

  function renderCajaLocal(){
    var box = document.getElementById('alm-local-box');
    if (!box) return;
    box.innerHTML = '<div class="alm-caratula-box" style="margin-top:10px;">'
      + '<div class="alm-caratula-tit">Car\u00e1tula de entrega local</div>'
      + '<div style="font-size:11.5px;color:#64748b;margin:-4px 0 8px;">Se genera sola con la estaci\u00f3n, la direcci\u00f3n, un QR a la ubicaci\u00f3n y las partidas. Agrega qui\u00e9n recibe para que el chofer llegue directo.</div>'
      + htmlSelectorUbic(false)
      + '<div class="alm-destino-fld"><label>Recibe / contacto</label><input id="cx-loc-recibe" placeholder="Nombre de quien recibe"></div>'
      + '<div class="alm-destino-fld"><label>Tel\u00e9fono</label><input id="cx-loc-tel" placeholder="614..."></div>'
      + '<div class="alm-destino-fld"><label>Horario de recepci\u00f3n</label><input id="cx-loc-horario" placeholder="Ej. 8:00 a 14:00"></div>'
      + '<div class="alm-destino-fld"><label>Referencias</label><input id="cx-loc-ref" placeholder="Entre calles, color de fachada, a un lado de\u2026"></div>'
      + '<div class="alm-destino-fld"><label>Instrucciones de entrega</label><textarea id="cx-loc-instr" rows="2" placeholder="Opcional"></textarea></div>'
      + '<button type="button" class="alm-addrow" style="margin-top:6px;" onclick="window.__almPdfVerCaratulaLocal()">Vista previa de la car\u00e1tula</button>'
      + '</div>';
    estado.locUbic = null;
    resolverUbicLocal();
  }

  // ── Ubicación exacta de la entrega local ──
  // Prioridad: punto marcado a mano / liga pegada > estación del catálogo > ubicación
  // del cliente en Ventas. Sin ninguna, el pedido no se guarda (el QR debe llevar
  // a un lugar real, no a una búsqueda por texto).
  function pintarUbicLocal(){
    var el = document.getElementById('alm-loc-ubic'); if (!el) return;
    var u = estado.locUbic;
    var FUENTE = { mapa:'Marcada en el mapa', liga:'Tomada de la liga de Google Maps', estacion:'De la estaci\u00f3n del cat\u00e1logo', cliente:'De la ficha del cliente en Ventas', direccion:'Buscada por direcci\u00f3n (revisa que el punto sea correcto)' };
    var est = estado.estacionSeleccionada;
    if (!u && est && !latLngEstacion(est)) {
      el.innerHTML = '<div class="alm-loc-no">La estaci\u00f3n ' + esc(est.nombreComercial || est.razonSocial) + ' no tiene ubicaci\u00f3n registrada. M\u00e1rcala en el mapa o pega la liga de Google Maps: se guardar\u00e1 en el cat\u00e1logo para la pr\u00f3xima vez.</div>';
      return;
    }
    el.innerHTML = u
      ? '<div class="alm-loc-ok"><b>\u2713 ' + FUENTE[u.fuente] + '</b> \u00b7 ' + u.lat.toFixed(5) + ', ' + u.lng.toFixed(5)
        + ' \u00b7 <a href="https://www.google.com/maps/search/?api=1&query=' + u.lat + ',' + u.lng + '" target="_blank" rel="noopener">Ver en Google Maps</a></div>'
      : '<div class="alm-loc-no">Sin ubicaci\u00f3n exacta. Usa la del cliente o m\u00e1rcala en el mapa; sin ella no se puede guardar el pedido.</div>';
  }
  function buscarClienteVentas(nombre){
    var n = normCli(nombre);
    if (!n) return Promise.resolve(null);
    return cargarCatalogoClientesOficinas().then(function (lista) {
      return lista.find(function (c) { return normCli(c.nombre) === n; }) || null;
    });
  }
  function resolverUbicLocal(){
    var u = estado.locUbic;
    if (u && (u.fuente === 'mapa' || u.fuente === 'liga')) { pintarUbicLocal(); return; }
    var ll = latLngEstacion(estado.estacionSeleccionada);
    if (ll) { estado.locUbic = { lat: ll.lat, lng: ll.lng, fuente: 'estacion' }; pintarUbicLocal(); return; }
    if (u && (u.fuente === 'cliente' || u.fuente === 'direccion') && !estado.estacionSeleccionada) { pintarUbicLocal(); return; }
    estado.locUbic = null; pintarUbicLocal();
    // Antes: con estación elegida sin coordenadas se ponía la ubicación del cliente (su oficina) y el QR
    // llevaba al lugar equivocado. Ahora solo se sugiere la del cliente cuando NO hay estación elegida.
    if (!estado.estacionSeleccionada && !esPaqueteria()) window.__almPdfLocCliente(true);
  }
  window.__almPdfLocCliente = function (silencioso) {
    var cliente = vCampo('alm-cliente');
    buscarClienteVentas(cliente).then(function (c) {
      if (c && c.lat != null && c.lng != null) {
        estado.locUbic = { lat: Number(c.lat), lng: Number(c.lng), fuente: 'cliente' };
        if (!vCampo('cx-loc-recibe') && c.contacto) ponerValor('cx-loc-recibe', c.contacto);
        if (!vCampo('cx-loc-tel') && c.tel) ponerValor('cx-loc-tel', c.tel);
        if (!estado.estacionSeleccionada && !vCampo('alm-destino-dir') && c.direccion) ponerValor('alm-destino-dir', [c.direccion, c.ciudad].filter(Boolean).join(', '));
      } else if (!silencioso) {
        alert(cliente ? 'El cliente "' + cliente + '" no tiene ubicaci\u00f3n guardada en Ventas. M\u00e1rcala en el mapa.' : 'Primero escribe el cliente.');
      }
      pintarUbicLocal();
    });
  };
  window.__almPdfLocMapa = function () {
    var wrap = document.getElementById('alm-loc-mapa-wrap'); if (!wrap) return;
    wrap.innerHTML = '<div id="alm-loc-mapa" class="alm-punto-mapa" style="height:260px;margin-top:8px;"></div>'
      + '<div style="font-size:10.5px;color:#64748b;margin-top:4px;">Toca el mapa o arrastra el marcador al punto exacto de entrega. Puedes acercar con la rueda o los botones.</div>';
    cargarLeafletPunto().then(function (L) {
      var u = estado.locUbic;
      var centro = u ? [u.lat, u.lng] : [28.6353, -106.0889];
      var mapa = L.map('alm-loc-mapa').setView(centro, u ? 17 : 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(mapa);
      var marcador = L.marker(centro, { draggable: true }).addTo(mapa);
      var fijar = function (ll) { estado.locUbic = { lat: ll.lat, lng: ll.lng, fuente: 'mapa' }; pintarUbicLocal(); };
      marcador.on('dragend', function () { fijar(marcador.getLatLng()); });
      mapa.on('click', function (e) { marcador.setLatLng(e.latlng); fijar(e.latlng); });
      setTimeout(function () { mapa.invalidateSize(); }, 150);
    }).catch(function (err) { wrap.innerHTML = '<div class="alm-loc-no">No se pudo cargar el mapa: ' + esc(err && err.message || err) + '</div>'; });
  };
  window.__almPdfLocLiga = function () {
    var t = prompt('Pega la liga de Google Maps o las coordenadas (ej. 28.842437, -105.923245):');
    if (!t) return;
    var m = String(t).match(/(-?\d{1,2}\.\d{3,})\s*,\s*(-?\d{2,3}\.\d{3,})/) || String(t).match(/@(-?\d{1,2}\.\d+),(-?\d{2,3}\.\d+)/) || String(t).match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (!m) { alert('No encontr\u00e9 coordenadas en ese texto. En Google Maps toca el punto, copia los n\u00fameros que aparecen (lat, lng) y p\u00e9galos aqu\u00ed.'); return; }
    var lat = parseFloat(m[1]), lng = parseFloat(m[2]);
    if (!(lat > 14 && lat < 33 && lng < -86 && lng > -119)) { alert('Esas coordenadas no parecen estar en M\u00e9xico. Rev\u00edsalas.'); return; }
    estado.locUbic = { lat: lat, lng: lng, fuente: 'liga' };
    pintarUbicLocal();
  };

  function leerCaratulaLocal(productos){
    var est = estado.estacionSeleccionada;
    var ll = estado.locUbic ? { lat: estado.locUbic.lat, lng: estado.locUbic.lng } : latLngEstacion(est);
    var c = {
      tipo: 'local', ubicacionFuente: estado.locUbic ? estado.locUbic.fuente : '',
      folio: vCampo('alm-folio'), cliente: vCampo('alm-cliente'), vendedor: vCampo('alm-vendedor'), almacen: vCampo('alm-almacen'),
      fechaEntrega: vCampo('alm-fecha-entrega'), fecha: new Date().toLocaleDateString('es-MX'),
      destino: est ? (est.nombreComercial || est.razonSocial || '') : (vCampo('alm-cliente') || ''),
      razonSocial: est ? (est.razonSocial || '') : '',
      estacionId: est ? est.id : '', permiso: est ? (est.permiso || '') : '',
      direccion: est ? (est.direccionNormalizada || est.domicilioRaw || '') : vCampo('alm-destino-dir'),
      municipio: est ? (est.municipio || '') : '',
      lat: ll ? ll.lat : null, lng: ll ? ll.lng : null,
      recibe: vCampo('cx-loc-recibe'), telefono: vCampo('cx-loc-tel'), horario: vCampo('cx-loc-horario'),
      referencias: vCampo('cx-loc-ref'), instrucciones: vCampo('cx-loc-instr'),
      comentarios: vCampo('alm-comentarios'),
      remitente: { nombre: REMITENTE_DEFAULT.nombre, direccion: REMITENTE_DEFAULT.direccion + ', ' + REMITENTE_DEFAULT.colonia, telefono: REMITENTE_DEFAULT.telefono },
      partidas: (productos || estado.productos || []).filter(function (p) { return (p.tipo || 'producto') !== 'servicio' && p.tipo !== 'viaticos'; })
        .map(function (p) { return { cant: p.cant, clave: p.clave || '', desc: p.desc || '', espec: p.espec || '' }; })
    };
    c.maps = ligaMaps(c);
    return c;
  }

  // QR: librería ligera desde cdnjs (solo se carga al imprimir una carátula local)
  var _qrPromise = null;
  function cargarQR(){
    if (window.qrcode) return Promise.resolve(window.qrcode);
    if (_qrPromise) return _qrPromise;
    _qrPromise = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
      sc.onload = function () { window.qrcode ? res(window.qrcode) : rej(new Error('QR no disponible')); };
      sc.onerror = function () { _qrPromise = null; rej(new Error('No se pudo cargar el generador de QR')); };
      document.head.appendChild(sc);
    });
    return _qrPromise;
  }
  function qrSvg(texto){
    try { var q = window.qrcode(0, 'M'); q.addData(texto); q.make(); return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); }
    catch (e) { return ''; }
  }
  // QR como imagen (se ve igual impreso y en el PDF que se manda por WhatsApp)
  function qrImg(texto){
    try { var q = window.qrcode(0, 'M'); q.addData(texto); q.make(); return '<img alt="QR" src="' + q.createDataURL(8, 2) + '">'; }
    catch (e) { return '<img alt="QR" crossorigin="anonymous" src="https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data=' + encodeURIComponent(texto) + '">'; }  // respaldo si no cargó la librería
  }

  // ── Ubicación "imposible de perder" (nov-2026): QR a Google Maps + QR a Waze + coordenadas
  //    decimales y en grados/minutos/segundos + Plus Code + dirección escrita + ligas. ──
  function gms(v, pos, neg){
    var a = Math.abs(v), g = Math.floor(a), mf = (a - g) * 60, m = Math.floor(mf), s = ((mf - m) * 60).toFixed(1);
    return g + '\u00b0 ' + m + '\' ' + s + '" ' + (v >= 0 ? pos : neg);
  }
  function plusCode(lat, lng){  // Open Location Code de 10 dígitos (precisión ~14 m)
    var A = '23456789CFGHJMPQRVWX';
    var la = Math.floor((Math.min(89.99999, Math.max(-90, lat)) + 90) * 8000);
    var ln = Math.floor((((lng + 180) % 360 + 360) % 360) * 8000);
    var div = [160000, 8000, 400, 20, 1], out = '';
    for (var i = 0; i < 5; i++) { out += A[Math.floor(la / div[i]) % 20] + A[Math.floor(ln / div[i]) % 20]; if (i === 3) out += '+'; }
    return out;
  }
  function ligasUbic(lat, lng){
    lat = Number(lat); lng = Number(lng);
    if (!isFinite(lat) || !isFinite(lng) || !lat || !lng) return null;
    var ll = lat.toFixed(6) + ',' + lng.toFixed(6);
    return { lat: lat, lng: lng, coords: lat.toFixed(6) + ', ' + lng.toFixed(6), gms: gms(lat, 'N', 'S') + ', ' + gms(lng, 'E', 'O'),
      plus: plusCode(lat, lng),
      maps: 'https://www.google.com/maps/search/?api=1&query=' + ll,
      ruta: 'https://www.google.com/maps/dir/?api=1&destination=' + ll,
      waze: 'https://waze.com/ul?ll=' + ll + '&navigate=yes' };
  }
  window.tcLigasUbicacion = ligasUbic;
  var CSS_UBIC = '.ub{border:2px solid #13246B;border-radius:12px;padding:12px 14px;margin:14px 0;display:flex;gap:14px;align-items:flex-start;page-break-inside:avoid}'
    + '.ub-qrs{display:flex;gap:10px;flex-shrink:0}.ub-q{text-align:center;font-size:9.5px;font-weight:700;color:#13246B}.ub-q img{width:132px;height:132px;display:block;image-rendering:pixelated}.ub-q.s img{width:96px;height:96px}'
    + '.ub-t{flex:1;min-width:0;font-size:11.5px;line-height:1.45}.ub-h{font-size:11px;font-weight:800;color:#E2231A;text-transform:uppercase;letter-spacing:.6px;margin-bottom:4px}'
    + '.ub-dir{font-size:13px;font-weight:700;color:#0f172a;margin-bottom:6px}.ub-r{display:flex;gap:6px}.ub-r span{color:#64748b;min-width:92px;flex-shrink:0}.ub-r b{word-break:break-all}'
    + '.ub-l{font-size:9.5px;color:#1473E6;word-break:break-all}.ub-no{border-color:#dc2626;background:#fef2f2;color:#991b1b;font-weight:700;font-size:12px}';
  function bloqueUbicacionHTML(c, direccion){
    var u = ligasUbic(c.lat, c.lng);
    if (!u) return '<div class="ub ub-no">SIN UBICACI\u00d3N EXACTA REGISTRADA. Direcci\u00f3n: ' + esc(direccion || 'sin direcci\u00f3n') + '. Confirmar con el cliente antes de salir.</div>';
    var r = function (k, v) { return '<div class="ub-r"><span>' + k + '</span><b>' + esc(v) + '</b></div>'; };
    return '<div class="ub"><div class="ub-qrs">'
      +   '<div class="ub-q">' + qrImg(u.maps) + 'Google Maps</div>'
      +   '<div class="ub-q s">' + qrImg(u.waze) + 'Waze</div>'
      + '</div><div class="ub-t"><div class="ub-h">Ubicaci\u00f3n exacta de entrega</div>'
      +   (direccion ? '<div class="ub-dir">' + esc(direccion) + '</div>' : '')
      +   r('Coordenadas', u.coords) + r('Grados', u.gms) + r('Plus Code', u.plus)
      +   '<div class="ub-l" style="margin-top:6px">Google Maps: ' + esc(u.maps) + '</div>'
      +   '<div class="ub-l">Waze: ' + esc(u.waze) + '</div>'
      + '</div></div>';
  }
  // Pedidos viejos guardados sin coordenadas: si traen la estación, se toman del catálogo al imprimir.
  function completarUbicDesdeCatalogo(c){
    if (!c || (c.lat && c.lng) || !c.estacionId) return Promise.resolve(c);
    return cargarCatalogoEstaciones().then(function (lista) {
      var ll = latLngEstacion(lista.find(function (e) { return e.id === c.estacionId; }));
      if (ll) { c.lat = ll.lat; c.lng = ll.lng; c.maps = ligaMaps(c); }
      return c;
    }).catch(function () { return c; });
  }

  function construirCaratulaLocalHTML(c, imprimir){
    function dato(label, valor, grande){ return valor ? '<div class="cl-d"><span>' + esc(label) + '</span><b' + (grande ? ' class="g"' : '') + '>' + esc(valor) + '</b></div>' : ''; }
    var filas = (c.partidas || []).map(function (p) {
      return '<tr><td class="q">' + esc(p.cant) + '</td><td>' + esc(p.desc) + (p.espec ? '<div class="es">' + esc(p.espec) + '</div>' : '') + '</td><td class="cl">' + esc(p.clave) + '</td><td class="ck"><span></span></td></tr>';
    }).join('');
    return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Entrega local ' + esc(c.folio) + '</title><style>'
      + '@page{size:letter portrait;margin:10mm;}*{box-sizing:border-box;}'
      + 'html,body{-webkit-print-color-adjust:exact;print-color-adjust:exact;}'
      + 'body{font-family:"Segoe UI",Arial,sans-serif;color:#0f172a;margin:0;padding:18px;max-width:800px;}'
      + '.cl-h{display:flex;align-items:center;justify-content:space-between;gap:16px;border-bottom:4px solid #E2231A;padding-bottom:12px;}'
      + '.cl-h img{height:46px;}.cl-h .t{text-align:right}.cl-h .t b{display:block;font-size:18px;color:#13246B;letter-spacing:.3px}.cl-h .t span{font-size:11px;color:#64748b}'
      + '.cl-fol{display:flex;justify-content:space-between;align-items:center;background:#13246B;color:#fff;border-radius:10px;padding:12px 16px;margin:14px 0;border-left:8px solid #E2231A}'
      + '.cl-fol .f{font-size:26px;font-weight:800;letter-spacing:.5px}.cl-fol .x{text-align:right;font-size:12px;line-height:1.5}'
      + '.cl-main{display:-webkit-box;display:flex;gap:16px;align-items:flex-start}.cl-main>.cl-box{-webkit-box-flex:1;flex:1;min-width:0}'
      + '.cl-box{border:1.5px solid #dbe3f5;border-radius:12px;padding:12px 14px}'
      + '.cl-lb{font-size:10px;font-weight:800;color:#E2231A;text-transform:uppercase;letter-spacing:.6px;margin-bottom:4px}'
      + '.cl-dest{font-size:21px;font-weight:800;color:#13246B;line-height:1.2}'
      + '.cl-dir{font-size:13.5px;margin-top:6px;line-height:1.4}'
      + '.cl-d{display:flex;gap:8px;font-size:12.5px;margin-top:6px}.cl-d span{color:#64748b;min-width:118px}.cl-d b.g{font-size:15px}'
      + '.cl-qr{width:190px;flex-shrink:0;margin-left:16px;border:1.5px solid #dbe3f5;border-radius:12px;padding:10px;text-align:center}.cl-qr svg{width:168px;height:168px;display:block;margin:0 auto}'
      + '.cl-qr .c{font-size:10.5px;color:#475569;margin-top:6px;font-weight:700}'
      + 'table{width:100%;border-collapse:collapse;margin-top:14px;font-size:12px}'
      + 'th{background:#EEF2FF;color:#13246B;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.4px;padding:7px 8px}'
      + 'td{border-bottom:1px solid #e2e8f0;padding:7px 8px;vertical-align:top}td.q{font-weight:800;width:50px}td.cl{color:#64748b;width:110px;font-size:11px}'
      + 'td.ck{width:44px}td.ck span{display:inline-block;width:16px;height:16px;border:1.6px solid #13246B;border-radius:3px}.es{color:#475569;font-size:11px;margin-top:2px}'
      + '.cl-firmas{display:-webkit-box;display:flex;margin-top:38px}.cl-firmas div{-webkit-box-flex:1;flex:1;margin:0 9px;border-top:1.5px solid #0f172a;padding-top:5px;font-size:11px;color:#475569;text-align:center}'
      + '.cl-rem{margin-top:16px;font-size:10.5px;color:#64748b;text-align:center}'
      + '.cl-liga{font-size:10px;color:#1473E6;word-break:break-all;margin-top:4px}'
      + CSS_UBIC
      + '@media print{.no-print{display:none}}'
      + '</style></head><body>'
      + '<div class="cl-h"><img src="data:image/png;base64,' + LOGO_TECNOCONTROL_B64 + '" alt="Tecnocontrol"><div class="t"><b>CAR\u00c1TULA DE ENTREGA LOCAL</b><span>Elaborada ' + esc(c.fecha) + (c.almacen ? ' \u00b7 Almac\u00e9n ' + esc(c.almacen) : '') + '</span></div></div>'
      + '<div class="cl-fol"><div class="f">' + esc(c.folio || '\u2014') + '</div><div class="x">' + (c.fechaEntrega ? 'Entregar el <b>' + esc(String(c.fechaEntrega).slice(0, 10)) + '</b><br>' : '') + 'Vendedor: ' + esc(c.vendedor || '\u2014') + '</div></div>'
      + '<div class="cl-main"><div class="cl-box">'
      +   '<div class="cl-lb">Entregar a</div><div class="cl-dest">' + esc(c.destino || c.cliente || '\u2014') + '</div>'
      +   (c.razonSocial && c.razonSocial !== c.destino ? '<div class="cl-d"><span>Raz\u00f3n social</span><b>' + esc(c.razonSocial) + '</b></div>' : '')
      +   (c.destino && c.cliente && c.destino !== c.cliente ? '<div class="cl-d"><span>Cliente</span><b>' + esc(c.cliente) + '</b></div>' : '')
      +   '<div class="cl-dir">' + esc(c.direccion || 'Sin direcci\u00f3n capturada') + (c.municipio ? '<br><b>' + esc(c.municipio) + '</b>' : '') + '</div>'
      +   dato('Recibe', c.recibe, true) + dato('Tel\u00e9fono', c.telefono, true) + dato('Horario', c.horario) + dato('Permiso (PL)', c.permiso)
      +   dato('Referencias', c.referencias) + dato('Instrucciones', c.instrucciones) + dato('Comentarios', c.comentarios)
      + '</div>'
      + '</div></div>'
      + bloqueUbicacionHTML(c, [c.direccion, c.municipio].filter(Boolean).join(', '))
      + '<table><thead><tr><th>Cant.</th><th>Descripci\u00f3n</th><th>Clave</th><th>Revisado</th></tr></thead><tbody>' + (filas || '<tr><td colspan="4" style="color:#94a3b8">Sin partidas</td></tr>') + '</tbody></table>'
      + '<div class="cl-firmas"><div>Entreg\u00f3 (chofer)</div><div>Recibi\u00f3 (nombre y firma)</div><div>Fecha y hora</div></div>'
      + '<div class="cl-rem">Remite: ' + esc((c.remitente || {}).nombre || '') + ' \u00b7 ' + esc((c.remitente || {}).direccion || '') + ' \u00b7 Tel. ' + esc((c.remitente || {}).telefono || '') + '</div>'
      + (imprimir ? '<script>window.onload=function(){setTimeout(function(){window.print();},350);}<\/script>' : '')
      + '</body></html>';
  }
  // Para Almacén (almacen.js) y cualquier módulo que quiera imprimir una carátula local.
  window.tcCaratulaLocalHTML = function (c, imprimir) {
    return completarUbicDesdeCatalogo(c).then(function () { return cargarQR().catch(function () { return null; }); })
      .then(function () { return construirCaratulaLocalHTML(c, imprimir !== false); });
  };
  window.__almPdfVerCaratulaLocal = function () {
    var w = window.open('', '_blank');
    var c = leerCaratulaLocal(estado.productos);
    window.tcCaratulaLocalHTML(c, false).then(function (html) { if (w) { w.document.open(); w.document.write(html); w.document.close(); } });
  };

  // ── Libreta de direcciones por cliente (tabla destinos_envio) ──
  function normCli(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function cargarLibreta(cliente){
    var cn = normCli(cliente);
    if (!cn || !window.tcSbDocs) return Promise.resolve([]);
    return window.tcSbDocs.getDocs('destinos_envio', { clienteNorm: cn }).then(function (snap) {
      return snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); })
        .sort(function (a, b) { return (b.usos || 0) - (a.usos || 0) || String(b.ultimoUso || '').localeCompare(String(a.ultimoUso || '')); });
    }).catch(function () { return []; });
  }
  function llaveDestino(d){ return d.tipo + '|' + (d.estacionId || normCli(d.direccion || d.nombre)); }
  var _libretaCache = [];
  function pintarLibreta(tipo){
    var box = document.getElementById('alm-libreta');
    if (!box) return;
    var cliente = vCampo('alm-cliente');
    if (!cliente) { box.innerHTML = ''; return; }
    cargarLibreta(cliente).then(function (lista) {
      _libretaCache = lista.filter(function (d) { return d.tipo === tipo; });
      if (!document.getElementById('alm-libreta')) return;
      if (!_libretaCache.length) { box.innerHTML = ''; return; }
      box.innerHTML = '<div class="alm-libreta"><div class="alm-libreta-t">Direcciones usadas antes con ' + esc(cliente) + '</div>'
        + _libretaCache.slice(0, 6).map(function (d, i) {
            return '<button type="button" class="alm-libreta-i" onclick="window.__almPdfUsarDestino(' + i + ')">'
              + '<b>' + esc(d.nombre || d.direccion || 'Destino') + '</b>'
              + '<span>' + esc([d.direccion, d.municipio || d.ciudadEstado].filter(Boolean).join(' \u00b7 ') || (d.paqueteria ? 'Paqueter\u00eda ' + d.paqueteria : '')) + '</span>'
              + '<i>' + (d.usos || 1) + (d.usos === 1 || !d.usos ? ' vez' : ' veces') + (d.recibe || d.atencion ? ' \u00b7 ' + esc(d.recibe || d.atencion) : '') + '</i></button>';
          }).join('') + '</div>';
    });
  }
  function ponerValor(id, v){ var el = document.getElementById(id); if (el && v != null && v !== '') el.value = v; }
  window.__almPdfUsarDestino = function (i) {
    var d = _libretaCache[i]; if (!d) return;
    if (d.tipo === 'paqueteria') {
      ponerValor('cx-dest-nombre', d.nombre); ponerValor('cx-dest-rfc', d.rfc); ponerValor('cx-dest-regimen', d.regimen);
      ponerValor('cx-dest-dir', d.direccion); ponerValor('cx-dest-col', d.colonia); ponerValor('cx-dest-cp', d.cp);
      ponerValor('cx-dest-ciu', d.ciudadEstado); ponerValor('cx-dest-tel', d.telefono); ponerValor('cx-dest-correo', d.correo);
      ponerValor('cx-paqueteria', d.paqueteria); ponerValor('cx-tipo-envio', d.tipoEnvio); ponerValor('cx-atencion', d.atencion);
      ponerValor('cx-referencias', d.referencias); ponerValor('cx-instrucciones', d.instrucciones);
      ponerValor('cx-flete', d.flete); ponerValor('cx-entrega-tipo', d.entregaTipo);
      if (d.lat != null && d.lng != null) { estado.locUbic = { lat: Number(d.lat), lng: Number(d.lng), fuente: 'mapa' }; pintarUbicLocal(); }
    } else {
      var aplicarCampos = function () {
        if (d.lat != null && d.lng != null) { estado.locUbic = { lat: Number(d.lat), lng: Number(d.lng), fuente: 'mapa' }; pintarUbicLocal(); }
        ponerValor('cx-loc-recibe', d.recibe); ponerValor('cx-loc-tel', d.telefono); ponerValor('cx-loc-horario', d.horario);
        ponerValor('cx-loc-ref', d.referencias); ponerValor('cx-loc-instr', d.instrucciones);
      };
      if (d.estacionId) {
        cargarCatalogoEstaciones().then(function (lista) {
          var e = lista.find(function (x) { return x.id === d.estacionId; });
          if (e) { estado.estacionSeleccionada = e; renderDestinoEstacion(); }
          else { window.__almPdfEstacionManual(); ponerValor('alm-destino-dir', d.direccion); }
          aplicarCampos();
        });
      } else {
        estado.estacionSeleccionada = null;
        window.__almPdfEstacionManual(); ponerValor('alm-destino-dir', d.direccion); aplicarCampos();
      }
    }
    if (window.mostrarPush) window.mostrarPush('Destino', 'Se llenaron los datos de ' + (d.nombre || 'la direcci\u00f3n guardada'), '\u2705');
  };
  // Al guardar el pedido: alta o actualización del destino en la libreta del cliente.
  function guardarEnLibreta(cliente, destinoTipo, dd){
    try {
      var cn = normCli(cliente);
      if (!cn || !window.tcSbDocs) return;
      var reg = null, yo = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
      if (destinoTipo === 'entrega_chihuahua' && dd.caratulaEnvio) {
        var c = dd.caratulaEnvio;
        if (!c.direccion && !c.estacionId) return;
        reg = { tipo: 'local', nombre: c.destino, estacionId: c.estacionId || '', direccion: c.direccion, municipio: c.municipio, lat: c.lat, lng: c.lng,
          recibe: c.recibe, telefono: c.telefono, horario: c.horario, referencias: c.referencias, instrucciones: c.instrucciones };
      } else if (destinoTipo === 'paqueteria' && dd.caratulaEnvio && dd.caratulaEnvio.destinatario) {
        var D = dd.caratulaEnvio.destinatario, k = dd.caratulaEnvio;
        if (!D.nombre && !D.direccion) return;
        reg = { tipo: 'paqueteria', nombre: D.nombre, rfc: D.rfc, regimen: D.regimen, direccion: D.direccion, colonia: D.colonia, cp: D.cp, ciudadEstado: D.ciudadEstado,
          telefono: D.telefono, correo: D.correo, paqueteria: k.paqueteria, tipoEnvio: k.tipoEnvio, atencion: k.atencion, referencias: k.referencias,
          instrucciones: k.instrucciones, flete: k.flete, entregaTipo: k.entregaTipo, estacionId: k.estacionId || '', lat: k.lat, lng: k.lng };
      }
      if (!reg) return;
      Object.keys(reg).forEach(function (x) { if (reg[x] == null || reg[x] === '') delete reg[x]; });
      reg.cliente = cliente; reg.clienteNorm = cn; reg.ultimoUso = new Date().toISOString(); reg.actualizadoPor = yo;
      cargarLibreta(cliente).then(function (lista) {
        var ya = lista.find(function (d) { return llaveDestino(d) === llaveDestino(reg); });
        if (ya) return window.tcSbDocs.updateDoc('destinos_envio', ya.id, Object.assign({}, reg, { usos: (ya.usos || 1) + 1 }));
        return window.tcSbDocs.addDoc('destinos_envio', Object.assign({}, reg, { usos: 1, creadoPor: yo }));
      }).catch(function (e) { console.warn('[almacen-pdf] libreta:', e && e.message); });
    } catch (e) { console.warn('[almacen-pdf] libreta:', e && e.message); }
  }

  var DOC_TAM_MAX = 700 * 1024; // ~700KB por archivo; deja margen para el tope de 1MB por documento en Firestore
 
  // =====================================================================
  //  DOCUMENTOS ADICIONALES (órdenes de compra, fotos, etc. — opcional)
  // =====================================================================
  function manejarDocumentosNuevos(fileList){
    var agregados = 0, rechazados = 0;
    Array.prototype.forEach.call(fileList || [], function (f) {
      var esPdf = f.type.indexOf('pdf') !== -1 || /\.pdf$/i.test(f.name);
      var esImagen = f.type.indexOf('image') === 0;
      if (!esPdf && !esImagen) { rechazados++; return; }
      if (esPdf && f.size > DOC_TAM_MAX) { rechazados++; return; } // las imágenes se comprimen, los PDF no
      estado.documentosPendientes.push(f);
      agregados++;
    });
    renderDocsList();
    if (rechazados) msg(agregados ? (agregados + ' documento(s) agregado(s); ' + rechazados + ' no se pudieron agregar (formato o tamaño no válido).') : 'Ese archivo no es un PDF o imagen válido, o pesa más de 700 KB.', '#d97706');
  }
 
  function renderDocsList(){
    var cont = document.getElementById('alm-docs-list');
    if (!cont) return;
    cont.innerHTML = estado.documentosPendientes.map(function (f, i) {
      return '<div class="alm-doc-item"><span class="n">' + esc(f.name) + '</span><button type="button" onclick="window.__almPdfDocDel(' + i + ')" title="Quitar">&times;</button></div>';
    }).join('');
  }
 
  window.__almPdfDocDel = function (i) {
    estado.documentosPendientes.splice(i, 1);
    renderDocsList();
  };
 
  function leerComoDataURL(file){
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }
 
  function procesarDocumento(file){
    var esImagen = file.type.indexOf('image') === 0;
    if (esImagen) {
      return comprimirImagen(file).then(function (dataUrl) { return { tipo: 'imagen', archivo: dataUrl, nombre: file.name }; });
    }
    return leerComoDataURL(file).then(function (dataUrl) { return { tipo: 'pdf', archivo: dataUrl, nombre: file.name }; });
  }
 
  // Sube todos los documentos pendientes a surtidos/{id}/documentos y devuelve cuántos se guardaron bien.
  function subirDocumentosPendientes(surtidoId, yo){
    if (!estado.documentosPendientes.length) return Promise.resolve(0);
    var tareas = estado.documentosPendientes.map(function (file) {
      return procesarDocumento(file).then(function (doc) {
        return window.tcSbAgregarDocumento(surtidoId, Object.assign({}, doc, { subidoPor: yo }));
      }).catch(function (err) {
        console.warn('[almacen-pdf] no se pudo subir un documento:', file.name, err);
        return null;
      });
    });
    return Promise.all(tareas).then(function (resultados) {
      var ok = resultados.filter(Boolean).length;
      estado.docsFallidos = estado.documentosPendientes.length - ok;   // para avisar si alguno no se guardó
      return ok;
    });
  }
  // Adjuntar documentos a un pedido YA creado (oct-2026): para volver a subir los que no se
  // guardaron o agregar una orden de servicio después. Uso: window.almAgregarDocumentos(idDelPedido)
  window.almAgregarDocumentos = function (surtidoId, alTerminar) {
    if (!surtidoId) return;
    var inp = document.createElement('input');
    inp.type = 'file'; inp.multiple = true; inp.accept = 'application/pdf,image/*';
    inp.onchange = function () {
      var files = Array.prototype.slice.call(inp.files || []);
      if (!files.length) return;
      var yo = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
      Promise.all(files.map(function (file) {
        return procesarDocumento(file).then(function (doc) { return window.tcSbAgregarDocumento(surtidoId, Object.assign({}, doc, { subidoPor: yo })); })
          .then(function () { return true; }, function (err) { console.warn('[almacen-pdf] documento no guardado:', file.name, err); return false; });
      })).then(function (r) {
        var ok = r.filter(Boolean).length;
        if (ok && window.tcSbActualizarSurtido) window.tcSbActualizarSurtido(surtidoId, { numOrdenesCompra: ok }).catch(function () {});
        alert(ok === files.length ? 'Listo: se adjuntaron ' + ok + ' documento(s) al pedido.' : 'Se adjuntaron ' + ok + ' de ' + files.length + ' documento(s). Los demás no se pudieron guardar; revisa que no sean muy pesados (máx. ~5 MB) e intenta de nuevo.');
        if (typeof alTerminar === 'function') alTerminar(ok);
      });
    };
    inp.click();
  };
 
  // =====================================================================
  //  Handlers globales (invocados desde el HTML del modal)
  // =====================================================================
  window.__almPdfEdit = function (i, campo, val) {
    if (!estado.productos[i]) return;
    if (campo === 'cant') estado.productos[i].cant = parseFloat(String(val).replace(',', '.')) || 0;
    else estado.productos[i][campo] = val;
  };
  window.__almPdfDelRow = function (i) { estado.productos.splice(i, 1); renderRows(); };
  window.__almPdfAddRow = function () { estado.productos.push({ clave: '', cant: 1, desc: '' }); renderRows(); };
  window.__almPdfCerrar = function () {
    var m = document.getElementById('alm-pdf-modal');
    if (m) m.classList.remove('show');
  };
 
  window.__almPdfConfirmar = function () {
    var folio = (document.getElementById('alm-folio').value || '').trim();
    var cliente = (document.getElementById('alm-cliente').value || '').trim();
    var vendedor = (document.getElementById('alm-vendedor').value || '').trim() || '—';
    var almacen = (document.getElementById('alm-almacen').value || '').trim();
    var entrega = (document.getElementById('alm-entrega').value || '').trim();
    var comentariosAlmacen = ((document.getElementById('alm-comentarios')||{}).value || '').trim();
    var fechaEntrega = (document.getElementById('alm-fecha-entrega').value || '').trim();
    var prioridad = document.getElementById('alm-prio').value || 'normal';
    var productos = estado.productos
      .map(function (p) { var o = { clave: (p.clave || '').trim(), cant: parseFloat(p.cant) || 0, desc: (p.desc || '').trim(), pu: p.pu || '', importe: p.importe || '', tipo: p.tipo || tipoLinea(p) }; if (p.unidad) o.unidad = p.unidad; if ((p.espec || '').trim()) o.espec = p.espec.trim(); return o; })
      .filter(function (p) { return p.cant > 0 && p.desc.length > 0; });
 
    // Destino de entrega (opcional, pero si se elige un tipo se guardan sus datos)
    var destinoTipo = (document.getElementById('alm-destino-tipo') || {}).value || '';
    var datosDestino = {};
    if (destinoTipo) {
      datosDestino.destinoTipo = destinoTipo;
      if (destinoTipo === 'paqueteria') {
        datosDestino.destinoPaqueteria = ((document.getElementById('cx-paqueteria') || {}).value || '').trim();
        datosDestino.destinoGuia = ((document.getElementById('cx-guia') || {}).value || '').trim();
        if (estado.caratulaImg) datosDestino.destinoCaratulaImg = estado.caratulaImg;
        if (document.getElementById('cx-dest-nombre')) datosDestino.caratulaEnvio = leerCaratulaDelFormulario();
        // Punto de recolección/entrega elegido del catálogo puntos_referencia:
        // se congela el lat/lng en el propio pedido (igual que entrega_chihuahua
        // con destinoEstacionId) para que la TV no necesite leer el catálogo.
        if (estado.puntoSeleccionado) {
          var pt = estado.puntoSeleccionado;
          datosDestino.destinoPuntoId = pt.id;
          datosDestino.destinoPuntoNombre = pt.nombre;
          datosDestino.destinoPuntoTipo = pt.tipo;
          datosDestino.destinoPuntoDireccion = pt.direccion || '';
          datosDestino.destinoLat = pt.lat;
          datosDestino.destinoLng = pt.lng;
        }
      } else if (destinoTipo === 'entrega_chihuahua') {
        if (estado.estacionSeleccionada) {
          // Dirección proveniente del catálogo maestro (fuente única). Se guarda
          // una COPIA congelada en destinoDireccion para no alterar documentos
          // históricos si el catálogo cambia después; destinoEstacionId es la
          // referencia viva para reutilizar en Logística/Rutas más adelante.
          var est = estado.estacionSeleccionada;
          datosDestino.destinoDireccion = est.direccionNormalizada;
          datosDestino.destinoEstacionId = est.id;
          datosDestino.destinoEstacionRazonSocial = est.razonSocial;
          datosDestino.destinoEstacionMunicipio = est.municipio;
          var ll = latLngEstacion(est);
          if (ll) { datosDestino.destinoLat = ll.lat; datosDestino.destinoLng = ll.lng; }
        } else {
          // Excepción: estación fuera del catálogo, captura manual (como antes).
          datosDestino.destinoDireccion = ((document.getElementById('alm-destino-dir') || {}).value || '').trim();
        }
        // Carátula de entrega local (oct-2026): se genera sola con estación, dirección,
        // ubicación (QR a Google Maps), quién recibe y las partidas del pedido.
        datosDestino.caratulaEnvio = leerCaratulaLocal(productos);
        if (estado.locUbic) { datosDestino.destinoLat = estado.locUbic.lat; datosDestino.destinoLng = estado.locUbic.lng; }
      } else if (destinoTipo === 'traslado_almacenes') {
        // Almacenes elegidos del catálogo puntos_referencia (tipo:'almacen'): se
        // congela nombre + lat/lng en el propio pedido, igual que "paquetería" con
        // destinoPuntoId, para que la TV pinte la ruta real sin leer el catálogo.
        var almO = estado.almacenOrigenSeleccionado, almD = estado.almacenDestinoSeleccionado;
        datosDestino.destinoAlmacenOrigen = almO ? almO.nombre : '';
        datosDestino.destinoAlmacenDestino = almD ? almD.nombre : '';
        if (almO) { datosDestino.destinoAlmacenOrigenId = almO.id; datosDestino.destinoAlmacenOrigenLat = almO.lat; datosDestino.destinoAlmacenOrigenLng = almO.lng; }
        if (almD) { datosDestino.destinoAlmacenDestinoId = almD.id; datosDestino.destinoAlmacenDestinoLat = almD.lat; datosDestino.destinoAlmacenDestinoLng = almD.lng; }
      }
    }
 
    if (!folio)   { msg('Falta el folio.', '#dc2626'); return; }
    if (!cliente) { msg('Falta el cliente.', '#dc2626'); return; }
    if (!fechaEntrega) { msg('Falta la fecha de entrega.', '#dc2626'); return; }
    if (!productos.length) { msg('Agrega al menos un producto con cantidad y descripción.', '#dc2626'); return; }
    var conServicio = productos.some(function (p) { return p.tipo === 'servicio' || p.tipo === 'viaticos'; });
    var ficha = null;
    if (conServicio) {
      var fc = estado.ficha || fichaDefault();
      if (!(Number(fc.cantidad) > 0) || !fc.viaticos) {
        msg('Falta la ficha de servicio para Operaciones: ' + [!(Number(fc.cantidad) > 0) ? 'la cantidad' : '', !fc.viaticos ? 'si requiere viáticos' : ''].filter(Boolean).join(' y ') + '.', '#dc2626');
        var bf = document.getElementById('alm-ficha'); if (bf) bf.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      // 23-nov-2026 (Glen): la ubicación de la estación solo es obligatoria si aplica capturar viáticos.
      var faltaEst = fc.viaticos === 'si' ? fichaFaltantes(fc) : [];
      if (faltaEst.length) {
        msg('Ficha de servicio — falta: ' + faltaEst.join(', ') + '. Sin estación con dirección y ubicación, Operaciones no puede calcular los viáticos.', '#dc2626');
        var bf2 = document.getElementById('alm-ficha'); if (bf2) bf2.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      var yoF = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
      ficha = { estacion: String(fc.estacion || '').trim() || cliente, cantidad: Number(fc.cantidad), unidad: fc.unidad || 'tanques',
        fechaSugerida: fc.fecha || null, requiereViaticos: fc.viaticos === 'si', notas: String(fc.notas || '').trim() || null,
        viaticosNoAplica: fc.viaticos === 'otro' ? 'Ya se gestionaron en otro pedido' : (fc.viaticos === 'no' ? 'Dentro de la ciudad' : null),
        viaticosOtroPedido: fc.viaticos === 'otro' ? (String(fc.viaticosOtroPedido || '').trim().toUpperCase() || null) : null,
        completadaPor: yoF, completadaEn: new Date().toISOString() };
    }
    if (destinoTipo === 'paqueteria' && !estado.locUbic) { msg('Falta la ubicaci\u00f3n exacta del destinatario: elige la estaci\u00f3n, b\u00fascala por direcci\u00f3n, m\u00e1rcala en el mapa o pega la liga de Google Maps.', '#dc2626'); var lu2 = document.getElementById('alm-loc-ubic'); if (lu2) lu2.scrollIntoView({ behavior:'smooth', block:'center' }); return; }
    if (destinoTipo === 'entrega_chihuahua' && !estado.locUbic) { msg('Falta la ubicaci\u00f3n exacta de la entrega: usa la del cliente o m\u00e1rcala en el mapa.', '#dc2626'); var lu = document.getElementById('alm-loc-ubic'); if (lu) lu.scrollIntoView({ behavior:'smooth', block:'center' }); return; }
 
    if (!window.db) { msg('Firestore no está disponible (window.db).', '#dc2626'); return; }
 
    var btn = document.getElementById('alm-confirm');
    btn.disabled = true;
    btn.innerHTML = '<span class="alm-spin"></span>Guardando…';
    msg('Verificando folio…', '#0e7490');
 
    var nuevoId = null;
    // El PDF solo se adjunta si cabe cómodo en un documento de Firestore (tope 1MB en base64).
    var adjuntarPdf = !!(estado.pdfBuffer && estado.pdfSize && estado.pdfSize < 700 * 1024);
 
    fichaPrepararEstacion(ficha).then(function () { return window.tcSbExisteFolioActivo(folio); }).then(function (dup) {
        if (dup && !confirm('Ya existe un surtido activo con folio ' + folio + '. ¿Crear otro de todos modos?')) {
          throw new Error('cancelado');
        }
        var yo = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
        var doc = Object.assign({
          folio: folio,
          cliente: cliente,
          vendedor: vendedor,
          almacen: almacen,
          entrega: entrega,
          comentariosAlmacen: comentariosAlmacen,
          fechaEntrega: fechaEntrega,
          total: estado.total || '',
          prioridad: prioridad,
          estado: 'pendiente',
          productos: productos,
          tipo: 'venta',
          origen: estado.origen || 'pdf',
          empresa: estado.empresa || '',
          clasificacion: clasificarPedido(productos),
          fichaServicio: ficha,
          // Si el vendedor marcó que no aplican viáticos, Operaciones no lo frena al programar.
          aplicaViaticos: ficha ? ficha.requiereViaticos : null,
          estacionId: (ficha && ficha.estacionCatalogoId) || datosDestino.estacionId || null,
          creadoPor: yo,
          tienePdfOriginal: adjuntarPdf,
          createdAt: new Date().toISOString()
        }, datosDestino);
        return window.tcSbCrearSurtido(doc).then(function (nuevoIdCreado) {
          nuevoId = nuevoIdCreado;
          var tareas = [];
          if (adjuntarPdf) {
            // Adjunta el PDF original directo en la columna pdf_original de Supabase.
            tareas.push(window.tcSbGuardarPdfOriginal(nuevoIdCreado, pdfABase64(estado.pdfBuffer))
              .catch(function (err) { console.warn('[almacen-pdf] no se pudo adjuntar el PDF:', err); }));
          }
          tareas.push(subirDocumentosPendientes(nuevoIdCreado, yo).then(function (n) {
            if (n > 0) return window.tcSbActualizarSurtido(nuevoIdCreado, { numOrdenesCompra: n }).catch(function(){});
          }));
          return Promise.all(tareas);
        });
      })
    .then(function () {
      if (estado.docsFallidos > 0) msg('✔ Surtido ' + folio + ' creado, pero ' + estado.docsFallidos + ' documento(s) adjunto(s) NO se guardaron. Vuelve a adjuntarlos desde el pedido.', '#b45309');
      else msg('✔ Surtido ' + folio + ' creado' + (estado.documentosPendientes.length ? ' con ' + estado.documentosPendientes.length + ' documento(s) adjunto(s).' : '.'), '#059669');
      if (window.mostrarPush) window.mostrarPush('📦 Surtido creado', 'Folio ' + folio + ' · ' + cliente, '✅');
      guardarEnLibreta(cliente, destinoTipo, datosDestino);
      aspelEst.lista = null; // ese pedido ya no debe salir como pendiente
      // La estación no tenía coordenadas y la marcaron a mano: se guardan en el catálogo para la próxima vez.
      var estG = estado.estacionSeleccionada, uG = estado.locUbic;
      if (estG && uG && !latLngEstacion(estG) && (uG.fuente === 'mapa' || uG.fuente === 'liga') && window.tcCatEstacionActualizar) {
        var yoG = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
        window.tcCatEstacionActualizar(estG.id, { lat: uG.lat, lng: uG.lng, ubicacionVerificada: true, ubicacionCapturadaPor: yoG, ubicacionCapturadaEn: new Date().toISOString() })
          .then(function () { estG.lat = uG.lat; estG.lng = uG.lng; _estacionesCache = null; })
          .catch(function (e) { console.warn('[almacen-pdf] no se guard\u00f3 la ubicaci\u00f3n en el cat\u00e1logo:', e && e.message); });
      }
      estado.ultimoGuardado = { folio: folio, cliente: cliente, vendedor: vendedor, prioridad: prioridad, fechaEntrega: fechaEntrega, destinoTipo: destinoTipo,
        productos: productos, clasificacion: clasificarPedido(productos), caratula: datosDestino.caratulaEnvio || null, datosDestino: datosDestino };
      btn.style.display = 'none';
      var wa = document.getElementById('alm-whatsapp'); if (wa) wa.style.display = 'inline-block';
      var hayPro = productos.some(function (p) { return p.tipo === 'pro'; });
      var waC = document.getElementById('alm-wa-compras'); if (waC) waC.style.display = hayPro ? 'inline-block' : 'none';
      var cancelBtn = document.getElementById('alm-pdf-cancelbtn'); if (cancelBtn) cancelBtn.textContent = 'Cerrar';
      // Al guardar se abre de una vez el envío por WhatsApp: resumen + dirección + liga de ubicación + PDF de la carátula.
      if (destinoTipo === 'paqueteria' || destinoTipo === 'entrega_chihuahua') setTimeout(window.__almPdfWhatsApp, 300);
    })
    .catch(function (e) {
      if (e && e.message === 'cancelado') { msg('Operación cancelada.', '#64748b'); }
      else { console.error('[almacen-pdf] error guardando:', e); msg('No se pudo guardar: ' + (e && e.message || e), '#dc2626'); }
    })
    .finally(function () {
      btn.disabled = false;
      if (!estado.ultimoGuardado) btn.innerHTML = 'Confirmar y crear surtido';
    });
  };
 

  // =====================================================================
  //  PEDIDOS DE ASPEL PENDIENTES (2-dic-2026) — primera opción antes del PDF
  //  Lista: RPC aspel_pedidos_pendientes_portal (pedidos de Aspel sin surtido en el portal).
  //  Detalle: RPC aspel_pedido_operaciones (encabezado + partidas), la misma que usa Operaciones.
  // =====================================================================
  var ASP_DIAS = 45, ASP_POR_PAG = 8;
  var aspelEst = { lista: null, cargando: false, error: null, q: '', pag: 0 };
  var ICO_RELOAD = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>';
  var ICO_DB = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0e7490" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>';
  function aspDinero(n) { return '$' + (Number(n) || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function aspFecha(v) { if (!v) return ''; var d = new Date(String(v).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }); }
  function aspDias(v) { if (!v) return null; var d = new Date(String(v).slice(0, 10) + 'T12:00:00'); return isNaN(d) ? null : Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000)); }

  function cargarAspelPendientes(forzar) {
    if (aspelEst.cargando) return;
    if (aspelEst.lista && !forzar) { pintarAspel(); return; }
    aspelEst.cargando = true; aspelEst.error = null; pintarAspel();
    if (typeof window.tcSbSesion !== 'function') { aspelEst.cargando = false; aspelEst.error = 'Falta portal-supabase.js actualizado. Recarga el portal.'; pintarAspel(); return; }
    window.tcSbSesion().then(function (sb) {
      return sb.rpc('aspel_pedidos_pendientes_portal', { p_dias: ASP_DIAS });
    }).then(function (r) {
      if (r.error) throw r.error;
      aspelEst.lista = (r.data || []).slice().sort(function (a, b) {
        return String(a.cliente || '').localeCompare(String(b.cliente || ''), 'es') || String(a.cve_doc).localeCompare(String(b.cve_doc));
      });
    }).catch(function (e) {
      console.warn('[almacen-pdf] pedidos de Aspel:', e);
      var t = (e && (e.message || e.details)) || String(e);
      aspelEst.error = /aspel_pedidos_pendientes_portal|function|404/i.test(t)
        ? 'Falta instalar en Supabase la función de pedidos de Aspel (archivo aspel_pedidos_pendientes.sql).'
        : 'No se pudo leer Aspel: ' + t;
    }).then(function () { aspelEst.cargando = false; pintarAspel(); });
  }

  function aspFiltrados() {
    var partes = normTxt(aspelEst.q).split(' ').filter(Boolean);
    return (aspelEst.lista || []).filter(function (x) {
      if (!partes.length) return true;
      var t = normTxt([x.cve_doc, x.cliente, x.cve_clpv, x.cotizacion].join(' '));
      return partes.every(function (p) { return t.indexOf(p) >= 0; });
    });
  }

  function pintarAspel() {
    var box = document.getElementById('alm-asp'); if (!box) return;
    var cab = '<div class="alm-asp-top">' + ICO_DB + '<div class="alm-asp-tit">Pedidos de Aspel pendientes de mandar al portal</div>'
      + '<button class="alm-asp-btn" title="Volver a revisar Aspel (se actualiza cada 5 minutos)" onclick="window.__almAspRecargar()">' + ICO_RELOAD + 'Actualizar</button></div>'
      + '<div class="alm-asp-sub">Elige tu pedido y los datos se llenan solos. Solo salen los de los últimos ' + ASP_DIAS + ' días que aún no están en el portal ni remisionados.</div>';
    if (aspelEst.cargando && !aspelEst.lista) { box.innerHTML = cab + '<div class="alm-asp-sk"></div><div class="alm-asp-sk"></div><div class="alm-asp-sk"></div>'; return; }
    if (aspelEst.error) { box.innerHTML = cab + '<div style="font-size:12px;color:#b45309;font-weight:700;padding:6px 2px;">' + esc(aspelEst.error) + ' Mientras, puedes subir el PDF abajo.</div>'; return; }
    var lista = aspFiltrados(), tot = lista.length, paginas = Math.max(1, Math.ceil(tot / ASP_POR_PAG));
    if (aspelEst.pag >= paginas) aspelEst.pag = paginas - 1;
    var ini = aspelEst.pag * ASP_POR_PAG, pagina = lista.slice(ini, ini + ASP_POR_PAG);
    var buscador = '<input class="alm-asp-q" id="alm-asp-q" placeholder="Buscar por folio, cliente o cotización" value="' + esc(aspelEst.q) + '" oninput="window.__almAspBuscar(this.value)">';
    var cuerpo;
    if (!(aspelEst.lista || []).length) cuerpo = '<div style="text-align:center;font-size:12.5px;color:#64748b;padding:14px 6px;">No hay pedidos de Aspel pendientes. Todos ya están en el portal.<br><span style="font-size:11px;">Si acabas de hacerlo en Aspel, espera unos 5 minutos y da clic en Actualizar.</span></div>';
    else if (!tot) cuerpo = '<div style="text-align:center;font-size:12.5px;color:#64748b;padding:12px 6px;">Ningún pedido coincide con la búsqueda.</div>';
    else cuerpo = pagina.map(function (x) {
      var dias = aspDias(x.fecha_doc), sinPart = !(Number(x.partidas) > 0);
      var badge = sinPart ? '<span class="alm-asp-badge" style="background:#fef3c7;color:#92400e;" title="Las partidas de este pedido aún no llegan de Aspel (tardan hasta 5 minutos)">Sin partidas aún</span>'
        : dias != null && dias >= 3 ? '<span class="alm-asp-badge" style="background:#fee2e2;color:#b91c1c;" title="Días desde que se hizo el pedido en Aspel">' + dias + ' días</span>'
        : '<span class="alm-asp-badge" style="background:#dcfce7;color:#166534;" title="Días desde que se hizo el pedido en Aspel">' + (dias === 0 ? 'Hoy' : (dias || 0) + ' día' + (dias === 1 ? '' : 's')) + '</span>';
      return '<div class="alm-asp-row" title="Usar este pedido" onclick="window.__almAspElegir(\'' + esc(String(x.cve_doc)).replace(/'/g, '') + '\')">'
        + '<div style="flex:1;min-width:0;"><b>' + esc(x.cliente || ('Cliente ' + (x.cve_clpv || '?'))) + '</b>'
        + '<div class="alm-asp-meta">' + esc(x.cve_doc) + ' · ' + esc(aspFecha(x.fecha_doc)) + ' · ' + aspDinero(x.total) + ' · ' + (Number(x.partidas) || 0) + ' partida(s)' + (x.cotizacion ? ' · cot. ' + esc(x.cotizacion) : '') + '</div></div>'
        + badge + '</div>';
    }).join('');
    var pag = tot > ASP_POR_PAG ? '<div class="alm-asp-pag"><button class="alm-asp-btn" title="Página anterior" ' + (aspelEst.pag ? '' : 'disabled style="opacity:.4;"') + ' onclick="window.__almAspPag(-1)">Anterior</button>'
      + '<span>' + (ini + 1) + '–' + Math.min(ini + ASP_POR_PAG, tot) + ' de ' + tot + '</span>'
      + '<button class="alm-asp-btn" title="Página siguiente" ' + (aspelEst.pag < paginas - 1 ? '' : 'disabled style="opacity:.4;"') + ' onclick="window.__almAspPag(1)">Siguiente</button></div>' : '';
    var foco = document.activeElement && document.activeElement.id === 'alm-asp-q';
    box.innerHTML = cab + buscador + cuerpo + pag;
    if (foco) { var q = document.getElementById('alm-asp-q'); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
  }

  window.__almAspRecargar = function () { cargarAspelPendientes(true); };
  window.__almAspBuscar = function (v) { aspelEst.q = v || ''; aspelEst.pag = 0; pintarAspel(); };
  window.__almAspPag = function (d) { aspelEst.pag = Math.max(0, aspelEst.pag + d); pintarAspel(); };

  window.__almAspElegir = function (cve) {
    var fila = (aspelEst.lista || []).filter(function (x) { return String(x.cve_doc) === String(cve); })[0] || {};
    msg('Trayendo el pedido ' + cve + ' de Aspel…', '#0e7490');
    Promise.all([cargarClasif(), window.tcSbSesion().then(function (sb) { return sb.rpc('aspel_pedido_operaciones', { p_cve: String(cve).trim(), p_tip: 'P' }); })])
      .then(function (r) {
        var res = r[1]; if (res.error) throw res.error;
        var d = res.data;
        if (!d || d.error) throw new Error(d && d.error === 'sin_sesion' ? 'Tu sesión no llegó a Supabase: recarga el portal.' : 'El pedido no se encontró en Aspel.');
        var partidas = d.partidas || [];
        if (!d.partidas_sincronizadas || !partidas.length) {
          msg('Las partidas del pedido ' + cve + ' aún no llegan de Aspel (tardan hasta 5 minutos). Intenta en un momento o sube el PDF.', '#d97706');
          return;
        }
        var productos = partidas.map(function (x) {
          var cant = Number(x.cant) || 0, imp = Number(x.importe) || 0, pu = x.precio != null ? Number(x.precio) : (cant ? imp / cant : 0);
          var desc = String(x.descripcion || x.clave || '').replace(/\s+/g, ' ').trim();
          var extra = String(x.extra || '').replace(/\s+/g, ' ').trim();
          var o = { clave: String(x.clave || '').trim(), cant: cant, desc: desc, pu: aspDinero(pu).slice(1), importe: aspDinero(imp).slice(1) };
          if (extra && extra.toUpperCase() !== desc.toUpperCase()) o.espec = extra;
          return o;
        }).filter(function (p) { return p.cant > 0; });
        estado.origen = 'aspel';
        estado.pdfBuffer = null; estado.pdfSize = 0;
        estado.empresa = (!d.empresa && !fila.empresa) || String(d.empresa || fila.empresa) === '01' ? 'TECNOCONTROL' : '';
        estado.productos = productos.map(function (p) { return Object.assign({}, p, { tipo: tipoLinea(p) }); });
        estado.total = aspDinero(d.total != null ? d.total : fila.total).slice(1);
        estado.rawText = 'Importado de Aspel SAE (no se subió PDF)\nPedido: ' + (d.cve_doc || cve)
          + '\nCliente: ' + (d.cliente || fila.cliente || '') + ' (clave ' + (d.cve_clpv || fila.cve_clpv || '') + ')'
          + '\nFecha: ' + (d.fecha_doc || fila.fecha_doc || '') + (d.cotizacion ? '\nCotización: ' + d.cotizacion : '')
          + ((d.cve_vend || fila.cve_vend) ? '\nVendedor en Aspel: ' + (d.cve_vend || fila.cve_vend) : '')
          + '\nTotal: ' + estado.total + '\n\n' + productos.map(function (p) { return p.cant + ' · ' + p.clave + ' · ' + p.desc + (p.espec ? ' (' + p.espec + ')' : '') + ' · ' + p.importe; }).join('\n');
        pintarRevision({ folio: String(d.cve_doc || cve).trim().toUpperCase(), cliente: d.cliente || fila.cliente || '', vendedor: '', almacen: '', entrega: '', total: estado.total, productos: productos });
        msg('Pedido ' + cve + ' traído de Aspel con ' + productos.length + ' partida(s). Revisa, elige la fecha de entrega y confirma.', '#0e7490');
      })
      .catch(function (e) {
        console.warn('[almacen-pdf] pedido de Aspel:', e);
        msg((e && e.message) || 'No se pudo traer el pedido de Aspel. Sube el PDF.', '#dc2626');
      });
  };

  // =====================================================================
  //  Punto de entrada público
  // =====================================================================
  window.abrirSurtidoPDF = function () {
    injectStyles();
    construirModal();
    // Reset del estado y vista
    estado.rawText = '';
    estado.productos = [];
    estado.pdfBuffer = null; estado.pdfSize = 0;
    estado.caratulaImg = null;
    estado.ficha = null;
    estado.documentosPendientes = [];
    estado.docsFallidos = 0;
    estado.ultimoGuardado = null;
    estado.estacionSeleccionada = null;
    estado.puntoSeleccionado = null;
    estado.almacenOrigenSeleccionado = null;
    estado.almacenDestinoSeleccionado = null;
    estado.puntoNuevo = {};
    var up = document.getElementById('alm-step-upload');
    var rv = document.getElementById('alm-step-review');
    if (up) up.style.display = 'block';
    if (rv) rv.style.display = 'none';
    var cf = document.getElementById('alm-confirm');
    if (cf) { cf.style.display = 'none'; cf.innerHTML = 'Confirmar y crear surtido'; }
    estado.locUbic = null;
    var wa = document.getElementById('alm-whatsapp'); if (wa) wa.style.display = 'none';
    var waC0 = document.getElementById('alm-wa-compras'); if (waC0) waC0.style.display = 'none';
    estado.empresa = ''; estado.clasificacion = '';
    var clb = document.getElementById('alm-clasif'); if (clb) clb.innerHTML = '';
    var cancelBtn = document.getElementById('alm-pdf-cancelbtn'); if (cancelBtn) cancelBtn.textContent = 'Cancelar';
    var fi = document.getElementById('alm-file');
    if (fi) fi.value = '';
    var fe = document.getElementById('alm-fecha-entrega');
    if (fe) fe.value = '';
    var cmEl = document.getElementById('alm-comentarios'); if (cmEl) cmEl.value = '';
    var destinoSel = document.getElementById('alm-destino-tipo'); if (destinoSel) destinoSel.value = '';
    var destinoExtra = document.getElementById('alm-destino-extra'); if (destinoExtra) destinoExtra.innerHTML = '';
    renderDocsList();
    msg('', '#64748b');
    estado.origen = 'pdf';
    aspelEst.q = ''; aspelEst.pag = 0;
    document.getElementById('alm-pdf-modal').classList.add('show');
    cargarAspelPendientes(true);
  };
 
  // =====================================================================
  //  WhatsApp — notifica que se subió el pedido (el usuario elige a quién enviarlo)
  // =====================================================================
  window.__almPdfWhatsApp = function () {
    var g = estado.ultimoGuardado;
    if (!g) return;
    var lineas = [
      '\ud83d\udce6 Nuevo pedido subido a Almac\u00e9n',
      'Folio: ' + g.folio,
      'Cliente: ' + g.cliente,
      'Prioridad: ' + g.prioridad,
      'Fecha de entrega: ' + g.fechaEntrega
    ];
    if (g.destinoTipo) lineas.push('Destino: ' + (DESTINO_TIPOS[g.destinoTipo] || g.destinoTipo));
    var c = g.caratula, dd = g.datosDestino || {};
    if (c) {
      var D = c.destinatario || {};
      var nombreDest = c.tipo === 'local' ? (c.destino || c.cliente) : D.nombre;
      var dir = c.tipo === 'local' ? [c.direccion, c.municipio].filter(Boolean).join(', ')
        : [D.direccion, D.colonia, D.cp ? 'C.P. ' + D.cp : '', D.ciudadEstado].filter(Boolean).join(', ');
      lineas.push('');
      if (nombreDest) lineas.push('Entregar a: ' + nombreDest);
      if (dir) lineas.push('Direcci\u00f3n: ' + dir);
      var recibe = c.tipo === 'local' ? c.recibe : (c.atencion || '');
      var tel = c.tipo === 'local' ? c.telefono : D.telefono;
      if (recibe) lineas.push('Recibe: ' + recibe);
      if (tel) lineas.push('Tel\u00e9fono: ' + tel);
      if (c.tipo !== 'local' && c.paqueteria) lineas.push('Paqueter\u00eda: ' + c.paqueteria + (c.guia ? ' \u00b7 Gu\u00eda ' + c.guia : ''));
      if (c.referencias) lineas.push('Referencias: ' + c.referencias);
      var u = ligasUbic(c.lat, c.lng);
      if (u) {
        lineas.push('', '\ud83d\udccd Ubicaci\u00f3n exacta: ' + u.maps, 'Waze: ' + u.waze, 'Coordenadas: ' + u.coords + ' \u00b7 Plus Code ' + u.plus);
      } else lineas.push('', '\u26a0\ufe0f Sin ubicaci\u00f3n exacta registrada');
    } else if (dd.destinoLat && dd.destinoLng) {
      var u2 = ligasUbic(dd.destinoLat, dd.destinoLng);
      if (u2) lineas.push('', '\ud83d\udccd Ubicaci\u00f3n: ' + u2.maps);
    }
    var texto = lineas.join('\n');
    if (!window.tcAbrirPanelEnvio) { window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank'); return; }
    if (!c) { window.tcAbrirPanelEnvio(null, g.folio, texto); return; }
    if (window.mostrarPush) window.mostrarPush('WhatsApp', 'Preparando el PDF de la car\u00e1tula\u2026', '\u23f3');
    var html = c.tipo === 'local' ? window.tcCaratulaLocalHTML(c, false) : window.tcCaratulaEnvioHTML(c, false);
    html.then(htmlAPdf).then(function (docu) { window.tcAbrirPanelEnvio(docu, g.folio, texto); })
      .catch(function (e) { console.warn('[almacen-pdf] PDF de car\u00e1tula:', e && e.message); window.tcAbrirPanelEnvio(null, g.folio, texto); });
  };

  // Convierte el HTML de una carátula en un PDF (jsPDF) para mandarlo por WhatsApp.
  var _h2cPromise = null;
  function cargarHtml2canvas(){
    if (window.html2canvas) return Promise.resolve(window.html2canvas);
    if (_h2cPromise) return _h2cPromise;
    _h2cPromise = new Promise(function (res, rej) {
      var sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
      sc.onload = function () { window.html2canvas ? res(window.html2canvas) : rej(new Error('html2canvas no disponible')); };
      sc.onerror = function () { _h2cPromise = null; rej(new Error('No se pudo cargar html2canvas')); };
      document.head.appendChild(sc);
    });
    return _h2cPromise;
  }
  function htmlAPdf(html){
    if (!window.jspdf) return Promise.reject(new Error('jsPDF no disponible'));
    return cargarHtml2canvas().then(function (h2c) {
      return new Promise(function (res, rej) {
        var fr = document.createElement('iframe');
        fr.style.cssText = 'position:fixed;left:-10000px;top:0;width:820px;height:1100px;border:0;';
        document.body.appendChild(fr);
        var d = fr.contentDocument; d.open(); d.write(html); d.close();
        setTimeout(function () {
          h2c(d.body, { scale: 2, backgroundColor: '#ffffff', windowWidth: 820, height: Math.ceil(d.body.getBoundingClientRect().height) + 4 }).then(function (cv) {
            var pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'letter' });
            var W = 215.9, H = 279.4, m = 8, w = W - 2 * m, h = cv.height * w / cv.width, img = cv.toDataURL('image/jpeg', 0.92);
            var pagH = H - 2 * m, y = 0;
            while (true) { pdf.addImage(img, 'JPEG', m, m - y, w, h); y += pagH; if (y >= h - 15) break; pdf.addPage(); }
            fr.remove(); res(pdf);
          }).catch(function (e) { fr.remove(); rej(e); });
        }, 400);
      });
    });
  }
 
  // =====================================================================
  //  WhatsApp a Compras (PRO): manda el PDF original y el resumen de partidas PRO.
  //  En celular se comparte el archivo directo; en computadora se descarga el PDF
  //  y se abre el chat de Compras con el texto listo para adjuntarlo.
  // =====================================================================
  window.__almPdfWhatsCompras = function () {
    var g = estado.ultimoGuardado;
    if (!g) return;
    var cfg = _clasifCfg || CLASIF_DEFAULT;
    var pro = (g.productos || []).filter(function (p) { return p.tipo === 'pro'; });
    var lineas = ['Pedido sobre pedido (PRO) para Compras', 'Folio: ' + g.folio, 'Cliente: ' + g.cliente, 'Vendedor: ' + (g.vendedor || ''), 'Fecha de entrega: ' + g.fechaEntrega, ''];
    pro.forEach(function (p) { lineas.push('- ' + p.cant + ' x ' + (p.espec || p.desc)); });
    if (g.clasificacion === 'pro_mixto') lineas.push('', 'Nota: el pedido tambi\u00e9n trae productos de almac\u00e9n; esos los surte Almac\u00e9n.');
    var texto = lineas.join('\n');
    var num = String(cfg.whatsappCompras || '').replace(/\D/g, '');
    var archivo = null;
    try { if (estado.pdfBuffer) archivo = new File([estado.pdfBuffer], 'Pedido-' + g.folio + '.pdf', { type: 'application/pdf' }); } catch (e) {}
    if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
      navigator.share({ files: [archivo], text: texto }).catch(function () {});
      return;
    }
    if (archivo) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(archivo); a.download = archivo.name;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      texto += '\n\n(Adjunto el PDF del pedido)';
    }
    window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(texto), '_blank');
  };

})();
