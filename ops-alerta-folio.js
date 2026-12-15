/* ════════════════════════════════════════════════════════════════════
   ops-alerta-folio.js — Alerta de pantalla completa para folios nuevos (14-dic-2026)
   ────────────────────────────────────────────────────────────────────
   Cada folio nuevo que llega solo desde los correos de ICONN (Petro Seven)
   pone TODA la pantalla verde olivina a los administrativos de Operaciones,
   con una ventana al centro y cuatro botones:
     · Ver resumen del folio
     · Asignar folio (abre Operaciones directo en "Programar" ese folio)
     · Enterado, ya lo vi
     · Compartir por WhatsApp (resumen + liga de ICONN + adjuntos)

   · Funciona en cualquier departamento del portal y en la app de técnicos.
   · Quién la recibe: rol Administrador o Coordinador (sin "solo lectura")
     en la matriz de permisos de Operaciones (la misma regla que la alerta
     azul de solicitudes).
   · Qué cuenta: documentos de ops_folios con entradaPor = "correo-iconn"
     de las últimas 12 horas que sigan sin programar ni resolver.
   · Cada folio se avisa una sola vez por navegador (la primera vez, los pendientes de las últimas 2 h).
   · Prueba: en la consola escribe  opsAlertaFolioProbar()
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.opsAlertaFolio) return;

  var ROLES_QUE_RECIBEN = ['administrador', 'coordinador'];
  var LS_VISTOS = 'tc_ops_alerta_folios_vistos_v1';
  var VENTANA_MS = 12 * 3600000;
  var PRIMERA_VEZ_MS = 2 * 3600000; // al cargar por primera vez en un navegador, avisa los folios pendientes de las últimas 2 h
  var CADA_MS = 30000;
  var OLIVINA = '#9BBA74';
  var OLIVA_OSCURO = '#556B2F';
  var BUCKET = 'ops-evidencias';
  var LIGA_SEG = 7 * 24 * 3600; // las ligas de adjuntos para WhatsApp duran 7 días

  var vistos = null, cola = [], mostrando = null, iniciado = false, esReceptor = false, timer = null;

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function yo() { try { return String((window.auth && window.auth.currentUser && window.auth.currentUser.email) || '').toLowerCase().trim(); } catch (e) { return ''; } }

  // ── Folios ya avisados (en este navegador) ──
  function cargarVistos() {
    var arr = null;
    try { arr = JSON.parse(localStorage.getItem(LS_VISTOS) || 'null'); } catch (e) { arr = null; }
    return Array.isArray(arr) ? new Set(arr.slice(-3000)) : null;
  }
  function guardarVistos() { try { localStorage.setItem(LS_VISTOS, JSON.stringify(Array.from(vistos).slice(-3000))); } catch (e) {} }

  // ── ¿La persona actual es administrativo de Operaciones? (misma regla que ops-alerta-solicitud.js) ──
  function leerMatriz() {
    var desdeCache = function () { try { return JSON.parse(localStorage.getItem('ops_acc_cfg_cache') || 'null'); } catch (e) { return null; } };
    if (typeof window.tcOpsCompat !== 'function') return Promise.resolve(desdeCache());
    return window.tcOpsCompat({}).doc('ops_config_permisos/general').get().then(function (snap) {
      return snap && snap.exists ? snap.data() : desdeCache();
    }).catch(function () { return desdeCache(); });
  }
  function revisarReceptor() {
    var c = yo(); if (!c) return Promise.resolve(false);
    return leerMatriz().then(function (cfg) {
      var a = cfg && cfg.usuarios && cfg.usuarios[c];
      if (!a || ROLES_QUE_RECIBEN.indexOf(a.rol) < 0) return false;
      var rol = (cfg.roles && cfg.roles[a.rol]) || {};
      return !(a.soloLectura || rol.soloLectura);
    });
  }

  // ── Sonido (distinto al de solicitudes para reconocerlo de oído) ──
  function sonar() {
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      var ctx = new C(); if (ctx.state === 'suspended') ctx.resume();
      [659, 880, 659, 880, 1047].forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.2;
        o.type = 'triangle'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
        o.start(t); o.stop(t + 0.36);
      });
    } catch (e) {}
  }

  // ── Datos del folio ──
  var PRIO_TXT = { P1: 'P1 · Crítica', P2: 'P2 · Alta', P3: 'P3 · Media', P4: 'P4 · Baja', P5: 'P5' };
  function fechaTxt(v) {
    if (!v) return '';
    var d = new Date(String(v).length === 16 ? v + ':00' : v);
    return isNaN(d) ? String(v) : d.toLocaleString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
  function horasRestantes(f) {
    if (!f.vencimiento) return '';
    var d = new Date(String(f.vencimiento).length === 16 ? f.vencimiento + ':00' : f.vencimiento);
    if (isNaN(d)) return '';
    var h = (d - Date.now()) / 3600000;
    if (h < 0) return 'Ya venció';
    if (h < 1) return 'Vence en ' + Math.max(1, Math.round(h * 60)) + ' min';
    return 'Vence en ' + (h < 10 ? h.toFixed(1) : Math.round(h)) + ' h';
  }
  function adjuntos(f) { return Array.isArray(f.snAdjuntos) ? f.snAdjuntos.filter(function (a) { return a && a.ruta; }) : []; }
  function ligasAdjuntos(f) {
    var lista = adjuntos(f);
    if (!lista.length || typeof window.tcSb !== 'function') return Promise.resolve([]);
    return window.tcSb().then(function (sb) {
      return Promise.all(lista.map(function (a) {
        return sb.storage.from(a.bucket || BUCKET).createSignedUrl(a.ruta, LIGA_SEG).then(function (r) {
          return { nombre: a.nombre || a.ruta.split('/').pop(), tipo: a.tipo || '', url: r && r.data && r.data.signedUrl };
        }).catch(function () { return { nombre: a.nombre, url: null }; });
      }));
    }).then(function (l) { return l.filter(function (x) { return x.url; }); }).catch(function () { return []; });
  }

  // ── Pantalla verde olivina ──
  var IC = {
    folio: '<svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M12 12v4M12 18h.01"/></svg>',
    lista: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M9 12h6M9 16h6"/></svg>',
    tecnico: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2"/><path d="M19 8v6M16 11h6"/></svg>',
    ok: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    wa: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 3.9 3.5 1.5.6 2 .7 2.7.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>',
    atras: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 18l-6-6 6-6"/></svg>',
    clip: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.4 11-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg>'
  };
  function css() {
    if (document.getElementById('opsaf-css')) return;
    var s = document.createElement('style'); s.id = 'opsaf-css';
    s.textContent = [
      '#opsaf{position:fixed;inset:0;z-index:2147483001;background:' + OLIVINA + ';display:flex;align-items:center;justify-content:center;padding:20px;font-family:inherit;animation:opsafIn .2s ease}',
      '@keyframes opsafIn{from{opacity:0}to{opacity:1}}',
      '@keyframes opsafLat{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}',
      '#opsaf .c{background:#fff;border-radius:18px;max-width:580px;width:100%;max-height:calc(100vh - 40px);overflow:auto;box-shadow:0 20px 60px rgba(0,0,0,.3);padding:28px 26px;text-align:center;color:#0f172a}',
      '#opsaf .ico{color:' + OLIVA_OSCURO + ';display:inline-flex;animation:opsafLat 1.2s ease-in-out infinite}',
      '#opsaf h2{margin:10px 0 4px;font-size:24px;font-weight:800;color:' + OLIVA_OSCURO + '}',
      '#opsaf .sub{font-size:14px;color:#475569;margin:0 0 16px;line-height:1.45}',
      '#opsaf .folio{display:inline-block;background:#eef4e6;color:' + OLIVA_OSCURO + ';font-weight:800;font-size:16px;border-radius:8px;padding:5px 12px;margin-bottom:10px}',
      '#opsaf .prio{display:inline-block;font-weight:800;font-size:11px;border-radius:6px;padding:3px 8px;margin-left:6px;vertical-align:2px}',
      '#opsaf .vence{font-size:13px;font-weight:800;color:#b91c1c;margin:-6px 0 14px}',
      '#opsaf .b1{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;background:' + OLIVA_OSCURO + ';color:#fff;border:none;border-radius:12px;padding:14px;font-size:15px;font-weight:800;cursor:pointer;font-family:inherit}',
      '#opsaf .b1:hover{filter:brightness(1.08)}',
      '#opsaf .bwa{background:#25D366;color:#fff}',
      '#opsaf .b2{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:#f1f5f9;color:#334155;border:none;border-radius:10px;padding:12px 14px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit}',
      '#opsaf .fila{display:flex;gap:8px;margin-top:10px}#opsaf .fila>*{flex:1}',
      '#opsaf .mas{font-size:12px;color:#64748b;margin-top:12px}',
      '#opsaf table{width:100%;border-collapse:collapse;text-align:left;font-size:13px;margin:6px 0 14px}',
      '#opsaf td{padding:7px 6px;border-bottom:1px solid #e2e8f0;vertical-align:top;white-space:pre-line}#opsaf td:first-child{color:#64748b;font-weight:700;width:34%;white-space:normal}',
      '#opsaf .adj{text-align:left;font-size:13px;background:#f8fafc;border-radius:10px;padding:10px 12px;margin-bottom:14px}',
      '#opsaf .adj a{display:flex;align-items:center;gap:6px;color:' + OLIVA_OSCURO + ';font-weight:700;text-decoration:none;padding:3px 0}',
      '#opsaf .adj img{max-width:100%;max-height:220px;border-radius:8px;margin-top:6px;display:block}',
      '#opsaf .msg{font-size:12px;color:#475569;margin-top:8px;min-height:15px}'
    ].join('');
    document.head.appendChild(s);
  }
  function caja() {
    var o = document.getElementById('opsaf');
    if (!o) { css(); o = document.createElement('div'); o.id = 'opsaf'; o.setAttribute('role', 'alertdialog'); o.setAttribute('aria-modal', 'true'); document.body.appendChild(o); }
    return o;
  }
  function prioBadge(p) {
    var c = p === 'P1' ? ['#E7402B', '#fff'] : p === 'P2' ? ['#f97316', '#fff'] : p === 'P3' ? ['#1D2E73', '#fff'] : ['#64748b', '#fff'];
    return p ? '<span class="prio" style="background:' + c[0] + ';color:' + c[1] + '">' + esc(PRIO_TXT[p] || p) + '</span>' : '';
  }
  function botones(conResumen) {
    var nAdj = adjuntos(mostrando).length;
    return (conResumen ? '<button class="b1" id="opsaf-ver">' + IC.lista + ' Ver resumen del folio</button><div style="height:8px"></div>' : '')
      + '<button class="b1" id="opsaf-asignar">' + IC.tecnico + ' Asignar folio</button>'
      + '<div class="fila"><button class="b1 bwa" id="opsaf-wa">' + IC.wa + ' Compartir por WhatsApp' + (nAdj ? ' (' + nAdj + ' adj.)' : '') + '</button></div>'
      + '<div class="fila">' + (conResumen ? '' : '<button class="b2" id="opsaf-atras">' + IC.atras + ' Regresar</button>') + '<button class="b2" id="opsaf-ok">' + IC.ok + ' Enterado, ya lo vi</button></div>'
      + '<div class="msg" id="opsaf-msg"></div>'
      + (cola.length ? '<div class="mas">Hay ' + cola.length + ' folio' + (cola.length > 1 ? 's' : '') + ' nuevo' + (cola.length > 1 ? 's' : '') + ' más esperando</div>' : '');
  }
  function conectar(o) {
    var b;
    if ((b = o.querySelector('#opsaf-ver'))) b.onclick = pintarResumen;
    if ((b = o.querySelector('#opsaf-atras'))) b.onclick = pintarAviso;
    o.querySelector('#opsaf-asignar').onclick = asignar;
    o.querySelector('#opsaf-wa').onclick = compartir;
    o.querySelector('#opsaf-ok').onclick = siguiente;
  }

  function pintarAviso() {
    var f = mostrando; if (!f) return;
    var o = caja(), v = horasRestantes(f);
    o.innerHTML = '<div class="c">'
      + '<div class="ico">' + IC.folio + '</div>'
      + '<h2>Nuevo folio de Petro Seven</h2>'
      + '<div class="folio">' + esc(f.folioClienteId || 'Sin folio') + '</div>' + prioBadge(f.prioridad)
      + (v ? '<div class="vence">' + esc(v) + ' · ' + esc(fechaTxt(f.vencimiento)) + '</div>' : '')
      + '<p class="sub"><b>' + esc(f.estacion || 'Sin estación') + '</b>' + (f.snNumeroTienda ? ' · Tienda ' + esc(f.snNumeroTienda) : '') + '<br>'
      + esc(f.snCategoria || '') + (f.snCategoria && f.comentarios ? ' — ' : '') + esc(String(f.comentarios || '').slice(0, 160)) + '</p>'
      + botones(true)
      + '</div>';
    conectar(o);
  }
  function pintarResumen() {
    var f = mostrando; if (!f) return;
    var o = caja();
    var filas = [
      ['Folio ICONN', f.folioClienteId], ['Cliente', f.clienteNombre], ['Prioridad', PRIO_TXT[f.prioridad] || f.prioridad],
      ['Estación', f.estacion], ['Número de tienda', f.snNumeroTienda], ['Mercado', f.snMercado],
      ['Categoría', f.snCategoria], ['Descripción', f.comentarios], ['Teléfono de contacto', f.snTelefono],
      ['Estatus en ICONN', f.snEstatus], ['Llegó', fechaTxt(f.fechaSolicitud)],
      ['Vence', [fechaTxt(f.vencimiento), horasRestantes(f)].filter(Boolean).join(' · ')]
    ].filter(function (x) { return x[1]; });
    o.innerHTML = '<div class="c">'
      + '<h2>Resumen del folio</h2>'
      + '<table>' + filas.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</table>'
      + (f.snUrl ? '<div class="adj"><a href="' + esc(f.snUrl) + '" target="_blank" rel="noopener">' + IC.clip + ' Abrir el folio en ICONN (ServiceNow)</a></div>' : '')
      + '<div class="adj" id="opsaf-adj" style="' + (adjuntos(f).length ? '' : 'display:none') + '">Cargando adjuntos…</div>'
      + botones(false)
      + '</div>';
    conectar(o);
    if (adjuntos(f).length) ligasAdjuntos(f).then(function (l) {
      var el = document.getElementById('opsaf-adj'); if (!el || mostrando !== f) return;
      el.innerHTML = '<b>Adjuntos (' + l.length + ')</b>' + (l.length ? l.map(function (a) {
        var img = /^image\//.test(a.tipo) || /\.(jpe?g|png|gif|webp)$/i.test(a.nombre || '');
        return '<a href="' + esc(a.url) + '" target="_blank" rel="noopener">' + IC.clip + ' ' + esc(a.nombre) + '</a>' + (img ? '<img src="' + esc(a.url) + '" alt="">' : '');
      }).join('') : '<div style="color:#94a3b8">No se pudieron abrir los adjuntos.</div>');
    });
  }

  // ── Asignar: abre Operaciones directo en "Programar" ese folio ──
  function asignar() {
    var f = mostrando; if (!f) return;
    var id = f.id;
    siguiente();
    if (typeof window.opsAbrirHerramientas !== 'function') {
      alert('Abre Operaciones para asignar el folio ' + (f.folioClienteId || '') + ': está en "Folios por programar".');
      return;
    }
    Promise.resolve(window.opsAbrirHerramientas('calendario')).then(function () {
      var intentos = 0;
      (function buscar() {
        var btn = document.querySelector('[onclick="opsFpAbrir(\'' + id + '\')"]');
        if (btn && typeof window.opsFpAbrir === 'function') { window.opsFpAbrir(id); return; }
        if (++intentos < 30) { setTimeout(buscar, 400); return; }
        if (typeof window.opsAbrirPanelFolio === 'function') window.opsAbrirPanelFolio(id);
      })();
    });
  }

  // ── Compartir por WhatsApp ──
  function textoWhatsApp(f, ligas) {
    var l = [
      '*NUEVO FOLIO PETRO SEVEN*',
      '*Folio:* ' + (f.folioClienteId || ''),
      f.prioridad ? '*Prioridad:* ' + (PRIO_TXT[f.prioridad] || f.prioridad) : '',
      '*Estación:* ' + (f.estacion || '') + (f.snNumeroTienda ? ' (tienda ' + f.snNumeroTienda + ')' : ''),
      f.snCategoria ? '*Categoría:* ' + f.snCategoria : '',
      f.comentarios ? '*Descripción:* ' + f.comentarios : '',
      f.snTelefono ? '*Teléfono:* ' + f.snTelefono : '',
      f.vencimiento ? '*Vence:* ' + fechaTxt(f.vencimiento) + (horasRestantes(f) ? ' (' + horasRestantes(f) + ')' : '') : '',
      f.snUrl ? '*ICONN:* ' + f.snUrl : ''
    ].filter(Boolean);
    if (ligas && ligas.length) {
      l.push('*Adjuntos:*');
      ligas.forEach(function (a) { l.push('• ' + a.nombre + ': ' + a.url); });
    }
    return l.join('\n');
  }
  function compartir() {
    var f = mostrando; if (!f) return;
    var msg = document.getElementById('opsaf-msg');
    if (msg) msg.textContent = adjuntos(f).length ? 'Preparando adjuntos…' : '';
    ligasAdjuntos(f).then(function (ligas) {
      var texto = textoWhatsApp(f, ligas);
      // En celular (y Chrome de Windows) se comparten las imágenes como archivo; si no se puede, va la liga en el texto.
      var imgs = ligas.filter(function (a) { return /^image\//.test(a.tipo) || /\.(jpe?g|png|gif|webp)$/i.test(a.nombre || ''); });
      var intentarArchivos = imgs.length && navigator.canShare && navigator.share;
      var conArchivos = !intentarArchivos ? Promise.reject() : Promise.all(imgs.slice(0, 5).map(function (a) {
        return fetch(a.url).then(function (r) { return r.blob(); }).then(function (b) { return new File([b], a.nombre || 'imagen.jpg', { type: b.type || 'image/jpeg' }); });
      })).then(function (files) {
        if (!navigator.canShare({ files: files, text: texto })) throw new Error('no');
        return navigator.share({ files: files, text: texto });
      });
      return conArchivos.then(function () { if (msg) msg.textContent = 'Compartido.'; }).catch(function (e) {
        if (e && e.name === 'AbortError') { if (msg) msg.textContent = ''; return; }
        window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener');
        if (msg) msg.textContent = 'Se abrió WhatsApp: elige el chat o grupo y envía.';
      });
    });
  }

  function siguiente() {
    mostrando = cola.shift() || null;
    if (mostrando) { pintarAviso(); return; }
    var o = document.getElementById('opsaf'); if (o) o.remove();
  }
  function mostrar(f) {
    if (mostrando) { cola.push(f); pintarAviso(); return; }
    mostrando = f; pintarAviso(); sonar();
    if (window.tcNotif) {
      try { window.tcNotif.agregar({ titulo: 'Nuevo folio de Petro Seven', texto: (f.folioClienteId || '') + ' · ' + (f.prioridad || '') + ' · ' + (f.estacion || ''), nivel: f.prioridad === 'P1' ? 'urgente' : 'normal', modulo: 'Operaciones', ir: { tipo: 'modulo', area: 'Operaciones' } }); } catch (e) {}
    }
  }

  // ── Revisión de folios nuevos ──
  function pendiente(f) {
    var st = String(f.hojaEstatus || '').toUpperCase();
    return !f.cancelado && !f.fechaProgramada && !f.fechaSolucion && st !== 'RESUELTO' && st !== 'NO CORRESPONDE';
  }
  function revisar() {
    if (!esReceptor || typeof window.tcSb !== 'function') return;
    var desde = new Date(Date.now() - VENTANA_MS).toISOString();
    window.tcSb().then(function (sb) {
      return sb.from('ops_docs').select('doc_id,datos,creado_en').eq('coleccion', 'ops_folios')
        .eq('datos->>entradaPor', 'correo-iconn').gte('creado_en', desde).order('creado_en', { ascending: true }).limit(200);
    }).then(function (r) {
      if (!r || r.error) return;
      var lista = (r.data || []).map(function (d) { var x = Object.assign({}, d.datos); x.id = d.doc_id; x._creado = d.creado_en; return x; });
      if (vistos === null) { // primera vez en este navegador: avisar solo los pendientes de las últimas 2 h; lo más viejo se da por visto
        var corte = Date.now() - PRIMERA_VEZ_MS;
        vistos = new Set(lista.filter(function (f) { return !(new Date(f._creado).getTime() >= corte && pendiente(f)); }).map(function (f) { return f.id; }));
      }
      var nuevos = lista.filter(function (f) { return !vistos.has(f.id) && pendiente(f); });
      lista.forEach(function (f) { vistos.add(f.id); });
      guardarVistos();
      nuevos.forEach(mostrar);
    }).catch(function (e) { console.warn('[ops-alerta-folio]', e && e.message); });
  }

  function iniciar() {
    if (iniciado) return;
    if (!yo() || typeof window.tcSb !== 'function') { setTimeout(iniciar, 3000); return; }
    iniciado = true;
    revisarReceptor().then(function (ok) {
      esReceptor = !!ok;
      if (!esReceptor) return;
      vistos = cargarVistos();
      revisar();
      timer = setInterval(revisar, CADA_MS);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) revisar(); });
    }).catch(function (e) { iniciado = false; console.warn('[ops-alerta-folio]', e && e.message); setTimeout(iniciar, 15000); });
  }

  window.opsAlertaFolio = { iniciar: iniciar, revisar: revisar };
  // Para probar cómo se ve (no guarda nada): opsAlertaFolioProbar()
  window.opsAlertaFolioProbar = function () {
    var v = new Date(Date.now() + 4 * 3600000), p = function (n) { return String(n).padStart(2, '0'); };
    mostrar({ id: 'prueba', folioClienteId: 'MC0000000', clienteNombre: 'Petro Seven', prioridad: 'P1', estacion: 'ESTACION DE PRUEBA (0000)',
      snNumeroTienda: '6224', snMercado: '510', snCategoria: 'Fuga En Mangueras Cortas Y Largas', comentarios: 'Estación reporta fuga en manguera de magna (prueba).',
      snTelefono: '614 000 0000', snEstatus: 'Asignado', fechaSolicitud: new Date().toISOString(),
      vencimiento: v.getFullYear() + '-' + p(v.getMonth() + 1) + '-' + p(v.getDate()) + 'T' + p(v.getHours()) + ':' + p(v.getMinutes()) });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(iniciar, 4500); });
  else setTimeout(iniciar, 4500);
})();
