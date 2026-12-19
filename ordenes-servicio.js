/* ════════════════════════════════════════════════════════════════════
   ordenes-servicio.js — Rastreo de órdenes de servicio CHH (19-dic-2026)
   ────────────────────────────────────────────────────────────────────
   Pestaña «Órdenes de servicio CHH» de Operaciones (fase 2).
   Sigue cada O.S. en papel (serie CHH, número rojo) desde que se le
   entrega el talonario al técnico hasta que se cobra:

     asignada → capturada (app) → en revisión → autorizada →
     enviada a Almacén → conciliada con Aspel
     cobro: pendiente → remisionada → facturada → cobrada

   Apartados:
     · Rastreo ............ todas las O.S. con buscador y filtros.
     · Por revisar ........ comparar la O.S. digital contra la hoja física,
                            marcar cada pieza «Dentro de póliza» o
                            «Cobrable» y autorizar el material.
     · Para Almacén ....... órdenes de movimiento (traspaso 58 → 7) con la
                            Referencia obligatoria «OS CHH####».
     · Talonarios ......... entregar talonarios y ligar a cada técnico con
                            su almacén de Aspel.
     · Consecutivos ....... números sin usar, saltos, canceladas,
                            extraviadas y devueltas.
     · Almacenes .......... último movimiento de cada almacén de Aspel y
                            existencias del técnico (sin costos).
     · Pendiente por cobrar  solo para quien ve «Dinero».

   Nunca lee costos ni precios de Aspel.
   Datos: Supabase (window.tcSupabase). Tablas de la fase 1:
     ops_tecnico_almacen, ops_os_talonarios, ops_os, ops_os_partidas,
     ops_os_bitacora, vistas ops_os_existencias_tecnico y
     ops_os_ultimo_mov_almacen. De Aspel: inv_almacenes,
     inv_movimientos_aspel, aspel_documentos, v_aspel_facturas.
   Necesita window.opsOsApi (lo expone operaciones.js).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.opsOrdenesServicio) return;

  var EMPRESA = 1;
  var NAVY = '#1D2E73', ROJO = '#E7402B';
  var POR_PAG = 25;

  var ESTADOS = {
    asignada:        { t: 'Sin usar',            c: '#64748b', bg: '#f1f5f9', paso: 0, tip: 'El técnico tiene la hoja pero todavía no la usa.' },
    capturada:       { t: 'Capturada',           c: '#1d4ed8', bg: '#dbeafe', paso: 1, tip: 'El técnico ya la capturó en la app. Falta revisarla.' },
    en_revision:     { t: 'Revisada',            c: '#7c3aed', bg: '#ede9fe', paso: 2, tip: 'Operaciones ya la comparó con la hoja física. Falta autorizar.' },
    autorizada:      { t: 'Autorizada',          c: '#0e7490', bg: '#cffafe', paso: 3, tip: 'Material autorizado. Falta mandar la orden a Almacén.' },
    enviada_almacen: { t: 'En Almacén',          c: '#b45309', bg: '#fef3c7', paso: 4, tip: 'Almacén debe hacer el traspaso en Aspel con la referencia OS CHH####.' },
    conciliada:      { t: 'Conciliada',          c: '#15803d', bg: '#dcfce7', paso: 5, tip: 'El traspaso ya aparece en Aspel.' },
    diferencia:      { t: 'Con diferencia',      c: '#b91c1c', bg: '#fee2e2', paso: 5, tip: 'Lo que se movió en Aspel no coincide con lo autorizado.' },
    cancelada:       { t: 'Cancelada',           c: '#991b1b', bg: '#fee2e2', paso: -1, tip: 'Hoja cancelada (con foto y motivo).' },
    extraviada:      { t: 'Extraviada',          c: '#9a3412', bg: '#ffedd5', paso: -1, tip: 'La hoja se perdió.' },
    devuelta:        { t: 'Devuelta',            c: '#475569', bg: '#e2e8f0', paso: -1, tip: 'La hoja regresó sin usar.' }
  };
  var COBRO = {
    no_aplica:   { t: 'No se cobra',  c: '#64748b', bg: '#f1f5f9' },
    pendiente:   { t: 'Por remisionar', c: '#b45309', bg: '#fef3c7' },
    remisionada: { t: 'Remisionada',  c: '#1d4ed8', bg: '#dbeafe' },
    facturada:   { t: 'Facturada',    c: '#7c3aed', bg: '#ede9fe' },
    cobrada:     { t: 'Cobrada',      c: '#15803d', bg: '#dcfce7' }
  };
  var PASOS = ['Capturada', 'Revisada', 'Autorizada', 'En Almacén', 'Conciliada'];

  var IC = {
    lupa: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>',
    cerrar: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    hoja: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
    ok: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    caja: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/></svg>',
    imprimir: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V2h12v7"/><rect x="6" y="14" width="12" height="8"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/></svg>',
    recargar: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/></svg>',
    vacio: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>'
  };

  var st = {
    cont: 'ops-tab-content', sub: 'rastreo', cargando: false, error: '',
    os: [], tal: [], tecAlm: [], almacenes: [],
    f: { q: '', estado: '', tec: '', cobro: '' }, pag: 1,
    almTipo: 'tecnico', almQ: '', ultMov: null, existTec: null, existAlm: '',
    cobroDet: null, detalle: null, propLigas: null
  };

  /* ── utilidades ── */
  function api() { return window.opsOsApi || null; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
  function alfa(a, b) { return String(a || '').localeCompare(String(b || ''), 'es', { sensitivity: 'base' }); }
  function fec(v, conHora) {
    if (!v) return '';
    var d = new Date(String(v).length === 10 ? v + 'T12:00:00' : v); if (isNaN(d)) return String(v);
    return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) + (conHora ? ' ' + d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '');
  }
  function yo() { try { return api().nombre() || api().usuario() || 'Portal'; } catch (e) { return 'Portal'; } }
  function puedeGestionar() { try { return !!api().puedeGestionar(); } catch (e) { return false; } }
  function puedeAutorizar() { try { return !!api().puedeAutorizar(); } catch (e) { return false; } }
  // 19-dic-2026 (Glen): «Pendiente por cobrar» y la columna Cobro solo los ven estas cuentas
  // (Sandra usa clientes@). Para agregar a alguien, añade su correo aquí.
  var VEN_COBRO = ['clientes@tecnocontrol.com.mx', 'magali@tecnocontrol.com.mx', 'p.pinedo@tecnocontrol.com.mx', 'ricardo.t@tecnocontrol.com.mx', 'mercadotecniatecnocontrol@gmail.com'];
  function veDinero() { try { return VEN_COBRO.indexOf(String(api().usuario() || '').toLowerCase().trim()) >= 0; } catch (e) { return false; } }
  function tecnicos() {
    var a = api(); if (!a) return [];
    return (a.tecnicos() || []).filter(function (t) { return t && !t.fechaBaja && String(t.estatus || 'activo').toLowerCase() !== 'baja' && !t.ocultarEnListas; })
      .sort(function (x, y) { return alfa(x.nombre, y.nombre); });
  }
  function tecNombre(id) { var t = (api() && (api().tecnicos() || []).find(function (x) { return x.id === id; })); return t ? t.nombre : ''; }
  function badge(o, tip) { return '<span title="' + esc(tip || '') + '" style="display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap;color:' + o.c + ';background:' + o.bg + '">' + esc(o.t) + '</span>'; }
  function bEstado(e) { var o = ESTADOS[e] || { t: e, c: '#475569', bg: '#f1f5f9' }; return badge(o, o.tip); }
  function bCobro(e) { return badge(COBRO[e] || { t: e, c: '#475569', bg: '#f1f5f9' }, 'Estado del cobro al cliente'); }
  function avisar(msg, malo) {
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;right:20px;bottom:20px;z-index:100010;background:' + (malo ? ROJO : NAVY) + ';color:#fff;padding:12px 16px;border-radius:10px;font:600 13px Inter,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:380px';
    d.textContent = msg; document.body.appendChild(d); setTimeout(function () { d.remove(); }, malo ? 6000 : 3500);
  }
  function vacio(titulo, texto) { return '<div style="padding:40px 20px;text-align:center;color:#64748b">' + IC.vacio + '<div style="font-weight:700;color:#334155;margin-top:8px">' + esc(titulo) + '</div><div style="font-size:12.5px;margin-top:4px">' + esc(texto || '') + '</div></div>'; }
  function skeleton(n) { var s = ''; for (var i = 0; i < (n || 6); i++) s += '<div class="osx-skel" style="width:' + (60 + (i * 7) % 35) + '%"></div>'; return '<div style="padding:10px">' + s + '</div>'; }

  /* ── Supabase ── */
  function sb() {
    return new Promise(function (ok, mal) {
      var n = 0; (function esperar() { if (window.tcSupabase) return ok(window.tcSupabase); if (++n > 50) return mal(new Error('No hay conexión con Supabase')); setTimeout(esperar, 100); })();
    });
  }
  async function todo(armar) { // lee de 1000 en 1000
    var c = await sb(), out = [], i = 0;
    while (true) {
      var r = await armar(c).range(i, i + 999); if (r.error) throw r.error;
      out = out.concat(r.data || []); if (!r.data || r.data.length < 1000) break; i += 1000;
    }
    return out;
  }
  async function bitacora(osId, accion, detalle) {
    try { var c = await sb(); await c.from('ops_os_bitacora').insert({ os_id: osId, accion: accion, usuario: yo(), detalle: detalle || null }); } catch (e) { console.warn('[O.S.] bitácora', e); }
  }

  async function cargar() {
    st.cargando = true; st.error = ''; pintar();
    try {
      var r = await Promise.all([
        todo(function (c) { return c.from('ops_os').select('*').order('numero', { ascending: false }); }),
        todo(function (c) { return c.from('ops_os_talonarios').select('*').order('del_num', { ascending: false }); }),
        todo(function (c) { return c.from('ops_tecnico_almacen').select('*'); }),
        todo(function (c) { return c.from('inv_almacenes').select('empresa,cve_alm,nombre,tipo').eq('empresa', EMPRESA).order('nombre'); })
      ]);
      st.os = r[0]; st.tal = r[1]; st.tecAlm = r[2]; st.almacenes = r[3];
    } catch (e) { st.error = (e && e.message) || String(e); console.error('[O.S.]', e); }
    st.cargando = false; pintar();
  }
  function almDeTec(tecId) { var x = st.tecAlm.find(function (a) { return a.tecnico_id === tecId; }); return x ? x.cve_alm : null; }
  function nomAlm(cve) { var a = st.almacenes.find(function (x) { return Number(x.cve_alm) === Number(cve); }); return a ? a.nombre : (cve != null ? 'Almacén ' + cve : ''); }
  function tipoAlm(a) { var t = norm(a.tipo); return t.indexOf('tecn') === 0 ? 'tecnico' : t.indexOf('client') === 0 ? 'cliente' : t.indexOf('proy') === 0 ? 'proyecto' : t.indexOf('contr') === 0 ? 'control' : 'otro'; }
  function referencia(o) { return 'OS ' + (o.serie || 'CHH') + o.numero; }

  /* ── estilos ── */
  function css() {
    if (document.getElementById('osx-css')) return;
    var s = document.createElement('style'); s.id = 'osx-css';
    s.textContent = '.osx-tit{font:700 18px "Space Grotesk",Inter,sans-serif;color:' + NAVY + '}.osx-sub{font-size:12.5px;color:#64748b;margin-top:3px;max-width:820px}'
      + '.osx-tabs{display:flex;gap:4px;flex-wrap:wrap;border-bottom:1px solid #e2e8f0;margin:14px 0}.osx-tab{background:none;border:none;border-bottom:3px solid transparent;padding:9px 12px;font:600 12.5px Inter,sans-serif;color:#64748b;cursor:pointer;display:flex;gap:6px;align-items:center}.osx-tab.on{color:' + NAVY + ';border-bottom-color:' + NAVY + '}.osx-cnt{background:' + ROJO + ';color:#fff;border-radius:999px;padding:0 7px;font-size:10.5px}'
      + '.osx-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px}.osx-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.osx-tbl th{text-align:left;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.03em;padding:8px;border-bottom:1px solid #e2e8f0;background:#f8fafc}.osx-tbl td{padding:8px;border-bottom:1px solid #f1f5f9;vertical-align:top}.osx-tbl tr.click{cursor:pointer}.osx-tbl tr.click:hover td{background:#f8fafc}'
      + '.osx-in{border:1px solid #cbd5e1;border-radius:8px;padding:7px 9px;font:13px Inter,sans-serif;background:#fff}.osx-btn{display:inline-flex;align-items:center;gap:6px;border:1px solid transparent;border-radius:9px;padding:8px 13px;font:700 12.5px Inter,sans-serif;cursor:pointer}.osx-pri{background:' + NAVY + ';color:#fff}.osx-ok{background:#15803d;color:#fff}.osx-mal{background:' + ROJO + ';color:#fff}.osx-sec{background:#fff;color:' + NAVY + ';border-color:#cbd5e1}.osx-btn[disabled]{opacity:.5;cursor:not-allowed}'
      + '.osx-kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:14px}.osx-kpi{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:11px 13px;cursor:pointer}.osx-kpi b{display:block;font:700 22px "Space Grotesk",Inter,sans-serif;color:' + NAVY + '}.osx-kpi span{font-size:11.5px;color:#64748b}'
      + '.osx-skel{height:14px;border-radius:6px;margin:10px 0;background:linear-gradient(90deg,#eef2f7,#f8fafc,#eef2f7);background-size:200% 100%;animation:osxsk 1.2s infinite}@keyframes osxsk{0%{background-position:200% 0}100%{background-position:-200% 0}}'
      + '.osx-ov{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.55);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:30px 12px}.osx-modal{background:#f8fafc;border-radius:14px;width:min(980px,100%);box-shadow:0 20px 50px rgba(0,0,0,.3)}.osx-mh{background:' + NAVY + ';color:#fff;border-radius:14px 14px 0 0;padding:14px 18px;display:flex;justify-content:space-between;align-items:center}.osx-mb{padding:16px 18px;display:grid;gap:12px}'
      + '.osx-pasos{display:flex;gap:4px}.osx-paso{flex:1;text-align:center;font-size:10.5px;font-weight:700;padding:6px 2px;border-radius:6px;background:#e2e8f0;color:#64748b}.osx-paso.ya{background:#dcfce7;color:#166534}.osx-paso.aqui{background:' + NAVY + ';color:#fff}'
      + '.osx-dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px 14px;font-size:12.5px}.osx-dl div span{display:block;font-size:10.5px;color:#64748b;text-transform:uppercase}.osx-pag{display:flex;gap:6px;align-items:center;justify-content:flex-end;margin-top:10px;font-size:12px;color:#64748b}'
      + '.osx-ayuda{background:#eef2ff;border:1px solid #c7d2fe;color:#312e81;border-radius:10px;padding:9px 12px;font-size:12.5px;margin-bottom:12px}';
    document.head.appendChild(s);
  }

  /* ── pantalla principal ── */
  function cuenta(fn) { return st.os.filter(fn).length; }
  function subTabs() {
    var t = [
      ['rastreo', 'Rastreo', null, 'Todas las órdenes de servicio y en qué paso va cada una'],
      ['revision', 'Por revisar', cuenta(function (o) { return o.estado === 'capturada' || o.estado === 'en_revision'; }), 'Comparar la O.S. de la app contra la hoja física y autorizar el material'],
      ['almacen', 'Para Almacén', cuenta(function (o) { return o.estado === 'autorizada' || o.estado === 'enviada_almacen' || o.estado === 'diferencia'; }), 'Órdenes de movimiento que Almacén debe hacer en Aspel'],
      ['talonarios', 'Talonarios', null, 'Entregar talonarios y ligar a cada técnico con su almacén de Aspel'],
      ['consecutivos', 'Consecutivos', cuenta(function (o) { return o.fuera_consecutivo && !o.motivo_fuera_consecutivo && o.estado !== 'cancelada'; }), 'Números sin usar, saltos, canceladas, extraviadas y devueltas'],
      ['almacenes', 'Almacenes', null, 'Último movimiento de cada almacén y existencias del técnico']
    ];
    if (veDinero()) t.push(['cobro', 'Pendiente por cobrar', cuenta(function (o) { return o.estado_cobro === 'pendiente' && ['conciliada', 'enviada_almacen', 'autorizada', 'diferencia'].indexOf(o.estado) >= 0; }), 'Lo que falta remisionar, facturar o cobrar al cliente']);
    return t;
  }
  function pintar() {
    var el = document.getElementById(st.cont); if (!el) return;
    css();
    if (!api()) { el.innerHTML = '<div style="padding:30px;color:' + ROJO + '">Falta actualizar operaciones.js para usar las Órdenes de servicio.</div>'; return; }
    if (st.sub === 'cobro' && !veDinero()) st.sub = 'rastreo';
    var tabs = subTabs();
    var cuerpo = st.cargando ? '<div class="osx-card">' + skeleton(8) + '</div>'
      : st.error ? '<div class="osx-card" style="color:' + ROJO + '"><b>No se pudo leer la información.</b><br>' + esc(st.error) + '<br><span style="color:#64748b;font-size:12px">Si dice que la tabla no existe, falta correr el SQL de la fase 1 en Supabase.</span></div>'
      : ({ rastreo: vRastreo, revision: vRevision, almacen: vAlmacen, talonarios: vTalonarios, consecutivos: vConsecutivos, almacenes: vAlmacenes, cobro: vCobro }[st.sub] || vRastreo)();
    el.innerHTML = '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start"><div><div class="osx-tit">Órdenes de servicio CHH</div>'
      + '<div class="osx-sub">Aquí se sigue cada hoja de servicio en papel (serie CHH, número rojo): a quién se le entregó, qué piezas se usaron, si Almacén ya hizo el traspaso en Aspel y si ya se le cobró al cliente.</div></div>'
      + '<button class="osx-btn osx-sec" title="Volver a leer todo" onclick="osxAcc.recargar()">' + IC.recargar + 'Actualizar</button></div>'
      + '<div class="osx-tabs">' + tabs.map(function (t) { return '<button class="osx-tab' + (st.sub === t[0] ? ' on' : '') + '" title="' + esc(t[3]) + '" onclick="osxAcc.sub(\'' + t[0] + '\')">' + esc(t[1]) + (t[2] ? '<span class="osx-cnt">' + t[2] + '</span>' : '') + '</button>'; }).join('') + '</div>'
      + '<div id="osx-cuerpo">' + cuerpo + '</div>';
    if (st.sub === 'almacenes' && !st.cargando && !st.error) cargarAlmacenes();
  }

  function paginar(lista, render, cols) {
    var tot = Math.max(1, Math.ceil(lista.length / POR_PAG)); if (st.pag > tot) st.pag = tot;
    var pag = lista.slice((st.pag - 1) * POR_PAG, st.pag * POR_PAG);
    return '<div style="overflow-x:auto"><table class="osx-tbl" data-ui-nopage><thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + pag.map(render).join('') + '</tbody></table></div>'
      + (tot > 1 ? '<div class="osx-pag">' + lista.length + ' en total · página ' + st.pag + ' de ' + tot
        + ' <button class="osx-btn osx-sec" style="padding:4px 10px" title="Página anterior" ' + (st.pag <= 1 ? 'disabled' : '') + ' onclick="osxAcc.pag(-1)">Anterior</button><button class="osx-btn osx-sec" style="padding:4px 10px" title="Página siguiente" ' + (st.pag >= tot ? 'disabled' : '') + ' onclick="osxAcc.pag(1)">Siguiente</button></div>' : '');
  }
  function filaOS(o) {
    return '<tr class="click" onclick="osxAcc.abrir(' + o.id + ')" title="Ver el detalle de la ' + esc(o.folio || referencia(o)) + '"><td><b style="color:' + ROJO + '">' + esc(o.folio || (o.serie + ' ' + o.numero)) + '</b>' + (o.fuera_consecutivo ? '<br><span style="font-size:10.5px;color:#b45309;font-weight:700" title="El técnico usó esta hoja dejando sin usar números más bajos">Fuera de consecutivo</span>' : '') + '</td>'
      + '<td>' + esc(o.tecnico_nombre || tecNombre(o.tecnico_id)) + '</td>'
      + '<td>' + esc(o.estacion_nombre || o.razon_social || '') + (o.estacion_nombre && o.razon_social ? '<br><span style="color:#64748b;font-size:11.5px">' + esc(o.razon_social) + '</span>' : '') + '</td>'
      + '<td>' + esc(fec(o.fecha_servicio)) + '</td><td>' + bEstado(o.estado) + '</td>'
      + (veDinero() ? '<td>' + (o.estado === 'asignada' ? '' : bCobro(o.estado_cobro)) + '</td>' : '') + '</tr>';
  }
  function colsOS() { return ['O.S.', 'Técnico', 'Estación', 'Fecha', 'Paso'].concat(veDinero() ? ['Cobro'] : []); }

  /* ── Rastreo ── */
  function vRastreo() {
    var f = st.f, q = norm(f.q);
    var lista = st.os.filter(function (o) {
      if (f.estado ? o.estado !== f.estado : o.estado === 'asignada') return false;
      if (f.tec && o.tecnico_id !== f.tec) return false;
      if (f.cobro && o.estado_cobro !== f.cobro) return false;
      if (q && norm([o.folio, o.numero, o.tecnico_nombre, o.estacion_nombre, o.razon_social, o.cliente_clave_aspel, o.trabajo_realizado].join(' ')).indexOf(q) < 0) return false;
      return true;
    });
    var k = function (e, txt) { return '<div class="osx-kpi" title="Filtrar por: ' + esc(txt) + '" onclick="osxAcc.filtro(\'estado\',\'' + e + '\')"><b>' + cuenta(function (o) { return o.estado === e; }) + '</b><span>' + esc(txt) + '</span></div>'; };
    return '<div class="osx-kpis">' + k('capturada', 'Capturadas sin revisar') + k('en_revision', 'Revisadas sin autorizar') + k('autorizada', 'Autorizadas sin mandar a Almacén') + k('enviada_almacen', 'Esperando traspaso en Aspel') + k('diferencia', 'Con diferencia en Aspel') + k('asignada', 'Hojas sin usar') + '</div>'
      + '<div class="osx-card"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">'
      + '<div style="position:relative;flex:1;min-width:220px"><span style="position:absolute;left:9px;top:8px;color:#94a3b8">' + IC.lupa + '</span><input class="osx-in" style="width:100%;padding-left:32px" placeholder="Buscar por número, técnico, estación, razón social o cliente" value="' + esc(f.q) + '" oninput="osxAcc.buscar(this.value)"></div>'
      + '<select class="osx-in" title="Filtrar por paso" onchange="osxAcc.filtro(\'estado\',this.value)"><option value="">Todas las usadas</option>' + Object.keys(ESTADOS).map(function (e) { return '<option value="' + e + '"' + (f.estado === e ? ' selected' : '') + '>' + ESTADOS[e].t + '</option>'; }).join('') + '</select>'
      + '<select class="osx-in" title="Filtrar por técnico" onchange="osxAcc.filtro(\'tec\',this.value)"><option value="">Todos los técnicos</option>' + tecnicos().map(function (t) { return '<option value="' + esc(t.id) + '"' + (f.tec === t.id ? ' selected' : '') + '>' + esc(t.nombre) + '</option>'; }).join('') + '</select>'
      + (veDinero() ? '<select class="osx-in" title="Filtrar por cobro" onchange="osxAcc.filtro(\'cobro\',this.value)"><option value="">Todo el cobro</option>' + Object.keys(COBRO).map(function (e) { return '<option value="' + e + '"' + (f.cobro === e ? ' selected' : '') + '>' + COBRO[e].t + '</option>'; }).join('') + '</select>' : '')
      + '</div>' + (lista.length ? paginar(lista, filaOS, colsOS()) : vacio(st.os.length ? 'Nada con esos filtros' : 'Todavía no hay órdenes de servicio', st.os.length ? 'Cambia el buscador o los filtros.' : 'Empieza entregando un talonario en la pestaña «Talonarios».')) + '</div>';
  }

  /* ── Por revisar ── */
  function vRevision() {
    var lista = st.os.filter(function (o) { return o.estado === 'capturada' || o.estado === 'en_revision'; }).sort(function (a, b) { return String(a.capturado_en || '').localeCompare(String(b.capturado_en || '')); });
    return '<div class="osx-ayuda"><b>Cómo funciona:</b> 1) Abre la O.S. y compárala con la hoja física sellada. 2) Corrige cantidades si hace falta y marca cada pieza como «Dentro de póliza» o «Cobrable». 3) Guarda la revisión. 4) Un administrativo autoriza el material y elige el almacén del cliente.</div>'
      + '<div class="osx-card">' + (lista.length ? paginar(lista, filaOS, colsOS()) : vacio('No hay órdenes por revisar', 'Cuando un técnico capture una O.S. en la app, aparecerá aquí.')) + '</div>';
  }

  /* ── Para Almacén ── */
  function vAlmacen() {
    var lista = st.os.filter(function (o) { return o.estado === 'autorizada' || o.estado === 'enviada_almacen' || o.estado === 'diferencia'; });
    return '<div class="osx-ayuda"><b>Para Almacén:</b> cada orden se hace en Aspel como traspaso: <b>58 Salida x traspaso</b> del almacén del técnico y <b>7 Entrada x traspaso</b> al almacén del cliente. En <b>Referencia</b> va siempre <b>OS CHH####</b> (el número rojo) y la clave del cliente. Así el portal lo encuentra solo.</div>'
      + '<div class="osx-card">' + (lista.length ? paginar(lista, filaOS, colsOS()) : vacio('No hay órdenes para Almacén', 'Aquí llegan las O.S. ya autorizadas.')) + '</div>';
  }

  /* ── Ligar almacenes por nombre (19-dic-2026) ──
     Compara el nombre del almacén de Aspel (ej. «37 JORGE URIBE», «NOE DE LEON MTY»)
     con el nombre del técnico. Solo propone cuando coinciden al menos 2 palabras y
     hay un solo candidato; lo demás queda para revisarlo a mano. */
  var LIGA_QUITAR = ['mty', 'jrz', 'chih', 'parral', 'juarez', 'monterrey', 'chihuahua', 'gerencia', 'de', 'la', 'del', 'los', 'las', 'y'];
  function palabras(t) { return norm(t).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && LIGA_QUITAR.indexOf(w) < 0 && !/^\d+$/.test(w); }); }
  function coinciden(pa, pt) {
    var comunes = pa.filter(function (w) { return pt.indexOf(w) >= 0; }).length;
    return comunes >= 2 && (comunes === pa.length || comunes === pt.length);
  }
  function calcularLigas() {
    var ligadosTec = {}, ligadosAlm = {};
    st.tecAlm.forEach(function (x) { ligadosTec[x.tecnico_id] = 1; ligadosAlm[Number(x.cve_alm)] = 1; });
    var tecs = tecnicos().filter(function (t) { return !ligadosTec[t.id]; }).map(function (t) { return { t: t, p: palabras(t.nombre) }; });
    var alms = st.almacenes.filter(function (a) { return tipoAlm(a) === 'tecnico' && !ligadosAlm[Number(a.cve_alm)]; }).map(function (a) { return { a: a, p: palabras(a.nombre) }; });
    var cand = alms.map(function (x) { return { a: x.a, tecs: tecs.filter(function (y) { return coinciden(x.p, y.p); }).map(function (y) { return y.t; }) }; });
    var usosTec = {}; cand.forEach(function (c) { c.tecs.forEach(function (t) { usosTec[t.id] = (usosTec[t.id] || 0) + 1; }); });
    var prop = [], revisar = [];
    cand.forEach(function (c) {
      if (c.tecs.length === 1 && usosTec[c.tecs[0].id] === 1) prop.push({ cve: Number(c.a.cve_alm), alm: c.a.nombre, tecId: c.tecs[0].id, tec: c.tecs[0].nombre, ok: true });
      else revisar.push({ cve: Number(c.a.cve_alm), alm: c.a.nombre, motivo: c.tecs.length ? 'Se parece a varios: ' + c.tecs.map(function (t) { return t.nombre; }).join(', ') : 'No se encontró un técnico con ese nombre' });
    });
    prop.sort(function (a, b) { return alfa(a.tec, b.tec); }); revisar.sort(function (a, b) { return alfa(a.alm, b.alm); });
    return { prop: prop, revisar: revisar };
  }
  function panelLigas() {
    var L = st.propLigas;
    var marcadas = L.prop.filter(function (x) { return x.ok; }).length;
    return '<div style="border:1px solid #c7d2fe;background:#f8fafc;border-radius:10px;padding:12px;margin-bottom:12px">'
      + '<b style="color:' + NAVY + '">Propuesta de ligas por nombre</b><div style="font-size:12px;color:#64748b;margin:3px 0 8px">Revisa que cada técnico tenga su almacén correcto. Quita la palomita a la que esté mal y pulsa «Guardar las marcadas».</div>'
      + (L.prop.length ? '<table class="osx-tbl" data-ui-nopage><thead><tr><th style="width:40px">Ligar</th><th>Técnico</th><th>Almacén en Aspel</th></tr></thead><tbody>' + L.prop.map(function (x, i) {
          return '<tr><td><input type="checkbox" title="Marcar para ligar" ' + (x.ok ? 'checked' : '') + ' onchange="osxAcc.marcarLiga(' + i + ',this.checked)"></td><td>' + esc(x.tec) + '</td><td>' + x.cve + ' · ' + esc(x.alm) + '</td></tr>';
        }).join('') + '</tbody></table>' : '<div style="font-size:12.5px;color:#64748b">No hay coincidencias nuevas para ligar.</div>')
      + (L.revisar.length ? '<div style="margin-top:10px"><b style="font-size:12.5px;color:#b45309">Revisar a mano (' + L.revisar.length + ')</b><div style="font-size:12px;color:#64748b;margin:2px 0 6px">Estos almacenes no se ligaron solos. Si alguno es de un técnico, elígelo en la tabla de abajo. Si no es de ningún técnico (por ejemplo, de un director o vendedor), déjalo así.</div>'
          + '<table class="osx-tbl" data-ui-nopage><thead><tr><th>Almacén en Aspel</th><th>Por qué</th></tr></thead><tbody>' + L.revisar.map(function (x) { return '<tr><td>' + x.cve + ' · ' + esc(x.alm) + '</td><td style="font-size:12px;color:#64748b">' + esc(x.motivo) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '')
      + '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">'
      + (marcadas ? '<button class="osx-btn osx-pri" title="Guardar las ligas marcadas" onclick="osxAcc.guardarLigas()">' + IC.ok + 'Guardar las marcadas (' + marcadas + ')</button>' : '')
      + '<button class="osx-btn osx-sec" title="Cerrar la propuesta sin guardar" onclick="osxAcc.cerrarLigas()">Cerrar</button></div></div>';
  }
  /* ── Talonarios ── */
  function vTalonarios() {
    var gest = puedeGestionar();
    var tecs = tecnicos();
    var uso = {}; st.os.forEach(function (o) { var u = uso[o.talonario_id] || (uso[o.talonario_id] = { tot: 0, usadas: 0 }); u.tot++; if (o.estado !== 'asignada') u.usadas++; });
    var form = gest ? '<div class="osx-card"><b style="color:' + NAVY + '">Entregar talonario</b><div style="font-size:12px;color:#64748b;margin:3px 0 10px">Escribe el primer y el último número rojo del talonario. El portal crea una O.S. por cada número a nombre del técnico.</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end">'
      + '<label style="font-size:11.5px;color:#64748b">Técnico<br><select id="osx-t-tec" class="osx-in" style="min-width:220px"><option value="">Elige…</option>' + tecs.map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.nombre) + '</option>'; }).join('') + '</select></label>'
      + '<label style="font-size:11.5px;color:#64748b">Serie<br><input id="osx-t-serie" class="osx-in" style="width:70px" value="CHH"></label>'
      + '<label style="font-size:11.5px;color:#64748b">Del número<br><input id="osx-t-del" type="number" class="osx-in" style="width:110px"></label>'
      + '<label style="font-size:11.5px;color:#64748b">Al número<br><input id="osx-t-al" type="number" class="osx-in" style="width:110px"></label>'
      + '<label style="font-size:11.5px;color:#64748b">Plaza<br><select id="osx-t-plaza" class="osx-in"><option>Chihuahua</option><option>Juárez</option><option>Monterrey</option><option>Parral</option></select></label>'
      + '<button class="osx-btn osx-pri" title="Registrar la entrega del talonario" onclick="osxAcc.entregar()">' + IC.hoja + 'Entregar</button></div></div>' : '';
    var almTec = st.almacenes.filter(function (a) { return tipoAlm(a) === 'tecnico'; }).sort(function (a, b) { return alfa(a.nombre, b.nombre); });
    var liga = '<div class="osx-card"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap"><div><b style="color:' + NAVY + '">Almacén de Aspel de cada técnico</b><div style="font-size:12px;color:#64748b;margin:3px 0 10px">Las piezas que captura el técnico salen de este almacén. Si un técnico no tiene almacén, no puede capturar piezas.</div></div>'
      + (gest ? '<button class="osx-btn osx-sec" title="Buscar el almacén de cada técnico comparando su nombre con el nombre del almacén en Aspel" onclick="osxAcc.proponerLigas()">' + IC.ok + 'Ligar por nombre</button>' : '') + '</div>'
      + (gest && st.propLigas ? panelLigas() : '')
      + '<table class="osx-tbl" data-ui-nopage><thead><tr><th>Técnico</th><th>Almacén en Aspel</th></tr></thead><tbody>' + tecs.map(function (t) {
        var cve = almDeTec(t.id);
        return '<tr><td>' + esc(t.nombre) + '</td><td>' + (gest ? '<select class="osx-in" title="Elegir el almacén de Aspel de este técnico" onchange="osxAcc.ligarAlm(\'' + esc(t.id) + '\',this.value)"><option value="">Sin almacén</option>' + almTec.map(function (a) { return '<option value="' + a.cve_alm + '"' + (Number(cve) === Number(a.cve_alm) ? ' selected' : '') + '>' + a.cve_alm + ' · ' + esc(a.nombre) + '</option>'; }).join('') + '</select>' : (cve ? cve + ' · ' + esc(nomAlm(cve)) : '<span style="color:' + ROJO + '">Sin almacén</span>')) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    var lista = st.tal.slice().sort(function (a, b) { return alfa(a.tecnico_nombre, b.tecnico_nombre) || b.del_num - a.del_num; });
    var tabla = '<div class="osx-card"><b style="color:' + NAVY + '">Talonarios entregados</b><div style="margin-top:10px">' + (lista.length ? paginar(lista, function (t) {
      var u = uso[t.id] || { tot: t.al_num - t.del_num + 1, usadas: 0 };
      var pct = Math.round(u.usadas / Math.max(1, u.tot) * 100);
      return '<tr><td><b>' + esc(t.serie) + ' ' + t.del_num + ' – ' + t.al_num + '</b></td><td>' + esc(t.tecnico_nombre || tecNombre(t.tecnico_id)) + '</td><td>' + esc(t.plaza || '') + '</td><td>' + esc(fec(t.entregado_en)) + '<br><span style="font-size:11px;color:#64748b">' + esc(t.entregado_por || '') + '</span></td>'
        + '<td style="min-width:140px"><div style="background:#e2e8f0;border-radius:99px;height:8px"><div style="width:' + pct + '%;background:' + NAVY + ';height:8px;border-radius:99px"></div></div><span style="font-size:11px;color:#64748b">' + u.usadas + ' de ' + u.tot + ' usadas</span></td>'
        + '<td>' + badge(t.aceptado_en ? { t: 'Aceptado', c: '#15803d', bg: '#dcfce7' } : { t: 'Falta que lo acepte', c: '#b45309', bg: '#fef3c7' }, t.aceptado_en ? 'El técnico aceptó el talonario en la app' : 'El técnico debe aceptarlo en la app') + '</td></tr>';
    }, ['Números', 'Técnico', 'Plaza', 'Entregado', 'Avance', 'Estado']) : vacio('Todavía no hay talonarios', 'Entrega el primero con el formulario de arriba.')) + '</div></div>';
    return '<div style="display:grid;gap:12px">' + form + tabla + liga + '</div>';
  }

  /* ── Consecutivos ── */
  function vConsecutivos() {
    var gest = puedeGestionar(), grupos = {};
    st.os.forEach(function (o) { (grupos[o.tecnico_id || '_'] = grupos[o.tecnico_id || '_'] || []).push(o); });
    var ids = Object.keys(grupos).sort(function (a, b) { return alfa(tecNombre(a) || (grupos[a][0] || {}).tecnico_nombre, tecNombre(b) || (grupos[b][0] || {}).tecnico_nombre); });
    if (!ids.length) return '<div class="osx-card">' + vacio('Sin talonarios', 'Primero entrega talonarios a los técnicos.') + '</div>';
    return '<div class="osx-ayuda">Una hoja está <b>saltada</b> cuando el técnico ya usó un número más alto y esta sigue sin usar. Toda hoja saltada, cancelada, extraviada o devuelta debe tener su motivo.</div>'
      + ids.map(function (id) {
        var l = grupos[id].sort(function (a, b) { return a.numero - b.numero; });
        var maxUsado = Math.max.apply(null, l.filter(function (o) { return o.estado !== 'asignada'; }).map(function (o) { return o.numero; }).concat([-1]));
        var saltadas = l.filter(function (o) { return o.estado === 'asignada' && o.numero < maxUsado; });
        var fuera = l.filter(function (o) { return o.fuera_consecutivo && o.estado !== 'cancelada'; });
        var raras = l.filter(function (o) { return ['cancelada', 'extraviada', 'devuelta'].indexOf(o.estado) >= 0; });
        var sinUsar = l.filter(function (o) { return o.estado === 'asignada' && o.numero > maxUsado; });
        var linea = function (o, txt) {
          return '<tr><td><b style="color:' + ROJO + '">' + esc(o.folio || referencia(o)) + '</b></td><td>' + bEstado(o.estado) + '</td><td style="font-size:12px">' + esc(txt || o.motivo_cancelacion || o.motivo_fuera_consecutivo || '') + '</td><td style="white-space:nowrap">'
            + (gest && o.estado === 'asignada' ? '<button class="osx-btn osx-sec" style="padding:4px 9px" title="Marcar esta hoja como cancelada, extraviada o devuelta" onclick="osxAcc.marcar(' + o.id + ')">Marcar…</button>' : '')
            + (gest && o.fuera_consecutivo && !o.motivo_fuera_consecutivo ? '<button class="osx-btn osx-sec" style="padding:4px 9px" title="Escribir por qué se usó fuera de orden" onclick="osxAcc.motivoSalto(' + o.id + ')">Escribir motivo</button>' : '')
            + ' <button class="osx-btn osx-sec" style="padding:4px 9px" title="Ver detalle" onclick="osxAcc.abrir(' + o.id + ')">Ver</button></td></tr>';
        };
        var cuerpo = saltadas.map(function (o) { return linea(o, 'Saltada: ya se usó la ' + maxUsado); })
          .concat(fuera.filter(function (o) { return !o.motivo_fuera_consecutivo; }).map(function (o) { return linea(o, 'Se usó dejando números más bajos sin usar. Falta el motivo.'); }))
          .concat(raras.map(function (o) { return linea(o); }));
        return '<div class="osx-card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><b style="color:' + NAVY + '">' + esc(tecNombre(id) || (l[0] || {}).tecnico_nombre || 'Sin técnico') + '</b>'
          + '<span style="font-size:12px;color:#64748b">' + l.length + ' hojas · ' + l.filter(function (o) { return o.estado !== 'asignada'; }).length + ' usadas · ' + sinUsar.length + ' sin usar (' + (sinUsar.length ? sinUsar[0].numero + ' a ' + sinUsar[sinUsar.length - 1].numero : '—') + ')</span></div>'
          + (cuerpo.length ? '<table class="osx-tbl" data-ui-nopage style="margin-top:8px"><thead><tr><th>O.S.</th><th>Estado</th><th>Qué pasa</th><th></th></tr></thead><tbody>' + cuerpo.join('') + '</tbody></table>' : '<div style="font-size:12.5px;color:#15803d;margin-top:6px;display:flex;gap:6px;align-items:center">' + IC.ok + 'Todo en orden: sin saltos ni hojas pendientes de motivo.</div>')
          + '</div>';
      }).join('');
  }

  /* ── Almacenes ── */
  function vAlmacenes() {
    var tipos = [['tecnico', 'Técnicos'], ['cliente', 'Clientes'], ['proyecto', 'Proyectos'], ['control', 'Control'], ['todos', 'Todos']];
    var cabeza = '<div class="osx-ayuda">Sin costos ni precios. «Último movimiento» es lo más reciente que Aspel registró en cada almacén. Para ver qué piezas trae un técnico, elige su almacén abajo.</div>'
      + '<div class="osx-card"><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">' + tipos.map(function (t) { return '<button class="osx-btn ' + (st.almTipo === t[0] ? 'osx-pri' : 'osx-sec') + '" style="padding:6px 11px" title="Ver almacenes de tipo ' + t[1] + '" onclick="osxAcc.almTipo(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('')
      + '<input class="osx-in" style="flex:1;min-width:200px" placeholder="Buscar almacén o concepto" value="' + esc(st.almQ) + '" oninput="osxAcc.almBuscar(this.value)"></div><div id="osx-ult">';
    var ult = '';
    if (!st.ultMov) ult = skeleton(6);
    else {
      var q = norm(st.almQ);
      var lista = st.ultMov.filter(function (m) { var a = { tipo: m.tipo }; return (st.almTipo === 'todos' || tipoAlm(a) === st.almTipo) && (!q || norm([m.cve_alm, m.almacen, m.concepto, m.refer, m.cve_art].join(' ')).indexOf(q) >= 0); })
        .sort(function (a, b) { return alfa(a.almacen, b.almacen); });
      ult = lista.length ? paginar(lista, function (m) {
        return '<tr><td><b>' + m.cve_alm + '</b> · ' + esc(m.almacen || '') + '</td><td>' + esc(fec(m.fecha_docu)) + '</td><td>' + esc(m.cve_cpto + ' ' + (m.concepto || '')) + ' ' + badge(m.tipo_mov === 'E' ? { t: 'Entrada', c: '#15803d', bg: '#dcfce7' } : { t: 'Salida', c: '#b91c1c', bg: '#fee2e2' }) + '</td><td>' + esc(m.cve_art || '') + ' × ' + esc(m.cant) + '</td><td>' + esc(m.refer || '') + '</td><td>' + esc(m.num_mov) + (m.mov_enlazado ? '<br><span style="font-size:11px;color:#64748b">enlazado ' + esc(m.mov_enlazado) + '</span>' : '') + '</td></tr>';
      }, ['Almacén', 'Fecha', 'Último movimiento', 'Pieza', 'Referencia', 'Movimiento']) : vacio('Sin movimientos', 'No hay almacenes de ese tipo con movimientos.');
    }
    var almTec = st.almacenes.filter(function (a) { return tipoAlm(a) === 'tecnico'; }).sort(function (a, b) { return alfa(a.nombre, b.nombre); });
    var ex = '<div class="osx-card" style="margin-top:12px"><b style="color:' + NAVY + '">Existencias de un técnico</b> <select class="osx-in" title="Elegir almacén del técnico" onchange="osxAcc.verExist(this.value)"><option value="">Elige almacén…</option>' + almTec.map(function (a) { return '<option value="' + a.cve_alm + '"' + (String(st.existAlm) === String(a.cve_alm) ? ' selected' : '') + '>' + a.cve_alm + ' · ' + esc(a.nombre) + '</option>'; }).join('') + '</select><div id="osx-ex" style="margin-top:10px">'
      + (!st.existAlm ? '' : !st.existTec ? skeleton(4) : st.existTec.length ? '<table class="osx-tbl"><thead><tr><th>Clave</th><th>Descripción</th><th>Línea</th><th>Existencia</th></tr></thead><tbody>' + st.existTec.map(function (e) { return '<tr><td>' + esc(e.clave) + '</td><td>' + esc(e.descripcion || '') + '</td><td>' + esc(e.linea || '') + '</td><td style="font-weight:700;color:' + (e.existencia < 0 ? ROJO : NAVY) + '">' + esc(e.existencia) + '</td></tr>'; }).join('') + '</tbody></table>' : vacio('Almacén vacío', 'Este almacén no tiene existencias.'))
      + '</div></div>';
    return cabeza + ult + '</div></div>' + ex;
  }
  async function cargarAlmacenes() {
    if (st.ultMov) return;
    try {
      st.ultMov = await todo(function (c) { return c.from('ops_os_ultimo_mov_almacen').select('*').eq('empresa', EMPRESA); });
    } catch (e) { st.ultMov = []; avisar('No se pudo leer el último movimiento: ' + (e.message || e), true); }
    if (st.sub === 'almacenes') pintar();
  }

  /* ── Pendiente por cobrar (solo Dinero) ── */
  function vCobro() {
    if (!veDinero()) return '';
    var activos = ['autorizada', 'enviada_almacen', 'conciliada', 'diferencia'];
    var grupos = [
      ['pendiente', 'O.S. sin remisión', 'Ya se autorizó material cobrable pero todavía no hay remisión en Aspel.'],
      ['remisionada', 'Remisión sin factura', 'Ya tiene remisión pero falta facturar.'],
      ['facturada', 'Facturas con saldo', 'Facturada pero el cliente todavía debe.']
    ];
    var html = '<div class="osx-ayuda">Aquí está todo lo que se usó en servicios y falta cobrar. Usa «Revisar con Aspel» para que el portal busque solo la remisión, la factura y el saldo.</div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="osx-btn osx-pri" title="Buscar remisiones, facturas y saldos en Aspel para todas las O.S. pendientes" onclick="osxAcc.revisarCobros()">' + IC.recargar + 'Revisar con Aspel</button>'
      + '<button class="osx-btn osx-sec" title="Buscar piezas que entraron al almacén de un cliente con referencia OS y que no se han vendido" onclick="osxAcc.sinVenta()">' + IC.caja + 'Piezas en almacén de cliente sin venta</button></div>';
    html += grupos.map(function (g) {
      var l = st.os.filter(function (o) { return o.estado_cobro === g[0] && activos.indexOf(o.estado) >= 0; });
      return '<div class="osx-card" style="margin-bottom:12px"><b style="color:' + NAVY + '">' + esc(g[1]) + ' (' + l.length + ')</b><div style="font-size:12px;color:#64748b;margin:2px 0 8px">' + esc(g[2]) + '</div>'
        + (l.length ? '<table class="osx-tbl"><thead><tr><th>O.S.</th><th>Cliente</th><th>Paso</th><th>Remisión</th><th>Factura</th><th></th></tr></thead><tbody>' + l.map(function (o) {
          return '<tr><td><b style="color:' + ROJO + '">' + esc(o.folio || referencia(o)) + '</b></td><td>' + esc(o.razon_social || o.estacion_nombre || '') + '<br><span style="font-size:11px;color:#64748b">' + esc(o.cliente_clave_aspel || 'sin clave de cliente') + '</span></td><td>' + bEstado(o.estado) + '</td><td>' + esc(o.remision_aspel || '—') + '</td><td>' + esc(o.factura_aspel || '—') + '</td><td><button class="osx-btn osx-sec" style="padding:4px 9px" title="Ver detalle y cobro" onclick="osxAcc.abrir(' + o.id + ')">Ver</button></td></tr>';
        }).join('') + '</tbody></table>' : '<div style="font-size:12.5px;color:#15803d">Nada pendiente aquí.</div>') + '</div>';
    }).join('');
    if (st.cobroDet) html += '<div class="osx-card"><b style="color:' + NAVY + '">Piezas en almacén de cliente sin venta (' + st.cobroDet.length + ')</b><div style="font-size:12px;color:#64748b;margin:2px 0 8px">Entraron por traspaso con referencia OS y no tienen venta (concepto 51) después en ese almacén.</div>'
      + (st.cobroDet.length ? '<table class="osx-tbl"><thead><tr><th>Almacén</th><th>Fecha</th><th>Pieza</th><th>Cantidad</th><th>Referencia</th></tr></thead><tbody>' + st.cobroDet.map(function (m) { return '<tr><td>' + m.almacen + ' · ' + esc(nomAlm(m.almacen)) + '</td><td>' + esc(fec(m.fecha_docu)) + '</td><td>' + esc(m.cve_art) + '</td><td>' + esc(m.cant) + '</td><td>' + esc(m.refer || '') + '</td></tr>'; }).join('') + '</tbody></table>' : '<div style="font-size:12.5px;color:#15803d">No se encontraron piezas sin venta.</div>') + '</div>';
    return html;
  }

  /* ── Detalle de una O.S. ── */
  async function abrir(id) {
    var o = st.os.find(function (x) { return x.id === id; }); if (!o) return;
    st.detalle = { os: o, partidas: null, bit: null, foto: null, movs: null };
    pintarDetalle();
    try {
      var c = await sb();
      var r = await Promise.all([
        c.from('ops_os_partidas').select('*').eq('os_id', id).order('id'),
        c.from('ops_os_bitacora').select('*').eq('os_id', id).order('en', { ascending: false }).limit(60)
      ]);
      if (r[0].error) throw r[0].error;
      st.detalle.partidas = r[0].data || []; st.detalle.bit = r[1].data || [];
      st.detalle.foto = await urlArchivo(o.foto_os_url);
    } catch (e) { avisar('No se pudo leer el detalle: ' + (e.message || e), true); st.detalle.partidas = st.detalle.partidas || []; st.detalle.bit = st.detalle.bit || []; }
    pintarDetalle();
  }
  async function urlArchivo(v) {
    if (!v) return null;
    var ruta = typeof v === 'string' ? v : (v.ruta || v.url);
    if (/^https?:/.test(ruta)) return ruta;
    try { var c = await sb(); var r = await c.storage.from((v && v.bucket) || 'ops-evidencias').createSignedUrl(ruta, 3600); return r.data ? r.data.signedUrl : null; } catch (e) { return null; }
  }
  function pasos(o) {
    var p = (ESTADOS[o.estado] || {}).paso;
    if (p == null || p < 0) return '<div style="font-size:12.5px">' + bEstado(o.estado) + '</div>';
    return '<div class="osx-pasos">' + PASOS.map(function (t, i) { var n = i + 1; return '<div class="osx-paso ' + (n < p ? 'ya' : n === p ? 'aqui' : '') + '">' + t + '</div>'; }).join('') + '</div>';
  }
  function pintarDetalle() {
    var d = st.detalle; if (!d) return;
    var o = d.os, gest = puedeGestionar(), aut = puedeAutorizar();
    var ov = document.getElementById('osx-ov');
    if (!ov) { ov = document.createElement('div'); ov.id = 'osx-ov'; ov.className = 'osx-ov'; ov.onclick = function (e) { if (e.target === ov) osxAcc.cerrar(); }; document.body.appendChild(ov); }
    var editable = gest && (o.estado === 'capturada' || o.estado === 'en_revision');
    var parts = d.partidas;
    var tablaP = parts == null ? skeleton(3) : parts.length ? '<table class="osx-tbl" data-ui-nopage><thead><tr><th>Clave</th><th>Descripción</th><th>Línea</th><th title="Lo que capturó el técnico">Capturó</th><th title="Lo que dice la hoja física">Revisado</th><th>Cobro</th><th>Paso</th></tr></thead><tbody>' + parts.map(function (p) {
      return '<tr><td>' + esc(p.cve_art) + '</td><td>' + esc(p.descripcion || '') + '</td><td>' + esc(p.linea || '') + '</td><td>' + esc(p.cantidad) + '</td>'
        + '<td>' + (editable ? '<input type="number" step="any" min="0" class="osx-in" style="width:80px" data-p="' + p.id + '" data-k="rev" value="' + esc(p.cantidad_revisada != null ? p.cantidad_revisada : p.cantidad) + '" title="Si la hoja física dice otra cantidad, corrígela aquí (0 = no se usó)">' : esc(p.cantidad_revisada != null ? p.cantidad_revisada : ''))
        + '</td><td>' + (editable ? '<select class="osx-in" data-p="' + p.id + '" data-k="cob" title="¿Esta pieza va dentro de la póliza o se le cobra al cliente?"><option value="">Elige…</option><option value="0"' + (p.cobrable === false ? ' selected' : '') + '>Dentro de póliza</option><option value="1"' + (p.cobrable === true ? ' selected' : '') + '>Cobrable</option></select>' : (p.cobrable == null ? '' : p.cobrable ? badge({ t: 'Cobrable', c: '#b45309', bg: '#fef3c7' }) : badge({ t: 'Dentro de póliza', c: '#475569', bg: '#e2e8f0' })))
        + '</td><td style="font-size:11.5px">' + esc(p.estado) + (p.num_mov_salida ? '<br>Sal. ' + p.num_mov_salida + ' / Ent. ' + (p.num_mov_entrada || '—') : '') + '</td></tr>';
    }).join('') + '</tbody></table>' : '<div style="font-size:12.5px;color:#64748b">Esta O.S. no tiene piezas capturadas.</div>';

    var acciones = '';
    if (editable) acciones += '<button class="osx-btn osx-pri" title="Guardar lo que revisaste contra la hoja física" onclick="osxAcc.guardarRevision()">' + IC.ok + 'Guardar revisión</button>';
    if (aut && o.estado === 'en_revision') {
      var clientes = st.almacenes.filter(function (a) { return tipoAlm(a) === 'cliente' || tipoAlm(a) === 'proyecto'; }).sort(function (a, b) { return alfa(a.nombre, b.nombre); });
      var destActual = (parts || []).map(function (p) { return p.almacen_destino; }).filter(Boolean)[0];
      acciones += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px;width:100%"><div style="font-size:12px;color:#334155;width:100%"><b>Autorizar material.</b> Elige a qué almacén del cliente se traspasa y su clave de cliente en Aspel.</div>'
        + '<label style="font-size:11.5px;color:#64748b">Almacén del cliente<br><select id="osx-dest" class="osx-in" style="min-width:240px"><option value="">Elige…</option>' + clientes.map(function (a) { return '<option value="' + a.cve_alm + '"' + (Number(destActual) === Number(a.cve_alm) ? ' selected' : '') + '>' + a.cve_alm + ' · ' + esc(a.nombre) + '</option>'; }).join('') + '</select></label>'
        + '<label style="font-size:11.5px;color:#64748b">Clave de cliente Aspel<br><input id="osx-clie" class="osx-in" style="width:130px" value="' + esc(o.cliente_clave_aspel || '') + '"></label>'
        + '<button class="osx-btn osx-ok" title="Autorizar el material de esta O.S." onclick="osxAcc.autorizar()">' + IC.ok + 'Autorizar</button></div>';
    }
    if (gest && o.estado === 'autorizada') acciones += '<button class="osx-btn osx-pri" title="Imprimir la orden de movimiento y marcarla como enviada a Almacén" onclick="osxAcc.enviarAlmacen()">' + IC.imprimir + 'Mandar a Almacén</button>';
    if (o.estado === 'enviada_almacen' || o.estado === 'diferencia') acciones += '<button class="osx-btn osx-sec" title="Volver a imprimir la orden de movimiento" onclick="osxAcc.imprimir()">' + IC.imprimir + 'Imprimir orden</button>'
      + (gest ? '<button class="osx-btn osx-pri" title="Buscar en Aspel el traspaso con la referencia ' + esc(referencia(o)) + '" onclick="osxAcc.buscarAspel()">' + IC.lupa + 'Buscar traspaso en Aspel</button>' : '');

    var movs = d.movs ? '<div class="osx-card"><b style="color:' + NAVY + '">Movimientos en Aspel con «' + esc(o.numero) + '» en la referencia</b>' + (d.movs.length ? '<table class="osx-tbl" data-ui-nopage style="margin-top:8px"><thead><tr><th>Mov.</th><th>Fecha</th><th>Concepto</th><th>Almacén</th><th>Pieza</th><th>Cantidad</th><th>Referencia</th></tr></thead><tbody>' + d.movs.map(function (m) { return '<tr><td>' + m.num_mov + '</td><td>' + esc(fec(m.fecha_docu)) + '</td><td>' + m.cve_cpto + '</td><td>' + m.almacen + ' · ' + esc(nomAlm(m.almacen)) + '</td><td>' + esc(m.cve_art) + '</td><td>' + esc(m.cant) + '</td><td>' + esc(m.refer || '') + '</td></tr>'; }).join('') + '</tbody></table>'
      + (gest ? '<div style="margin-top:8px"><button class="osx-btn osx-ok" title="Ligar estos movimientos con las piezas de la O.S." onclick="osxAcc.conciliar()">' + IC.ok + 'Conciliar con estos movimientos</button></div>' : '') : '<div style="font-size:12.5px;color:#b45309;margin-top:6px">Aspel todavía no tiene un traspaso con esta referencia. Pide a Almacén que lo haga con la referencia <b>' + esc(referencia(o)) + '</b>.</div>') + '</div>' : '';

    var cobro = '';
    if (veDinero() && o.estado !== 'asignada') {
      cobro = '<div class="osx-card"><b style="color:' + NAVY + '">Cobro al cliente</b> ' + bCobro(o.estado_cobro) + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;align-items:flex-end">'
        + ['cotizacion_aspel:Cotización', 'remision_aspel:Remisión', 'factura_aspel:Factura'].map(function (x) { var k = x.split(':'); return '<label style="font-size:11.5px;color:#64748b">' + k[1] + '<br><input class="osx-in" style="width:120px" id="osx-c-' + k[0] + '" value="' + esc(o[k[0]] || '') + '"></label>'; }).join('')
        + '<label style="font-size:11.5px;color:#64748b">Estado<br><select class="osx-in" id="osx-c-estado">' + Object.keys(COBRO).map(function (e) { return '<option value="' + e + '"' + (o.estado_cobro === e ? ' selected' : '') + '>' + COBRO[e].t + '</option>'; }).join('') + '</select></label>'
        + '<label style="font-size:11.5px;color:#64748b;flex:1;min-width:180px">Notas<br><input class="osx-in" style="width:100%" id="osx-c-notas" value="' + esc(o.cobro_notas || '') + '"></label>'
        + (gest ? '<button class="osx-btn osx-pri" title="Guardar los datos del cobro" onclick="osxAcc.guardarCobro()">Guardar</button><button class="osx-btn osx-sec" title="Buscar remisión, factura y saldo en Aspel" onclick="osxAcc.revisarCobro(' + o.id + ')">Revisar con Aspel</button>' : '') + '</div></div>';
    }

    var hoja = '<div class="osx-card"><div class="osx-dl">'
      + [['Técnico', o.tecnico_nombre || tecNombre(o.tecnico_id)], ['Fecha del servicio', fec(o.fecha_servicio)], ['Horario', [o.hora_inicio, o.hora_fin].filter(Boolean).join(' a ')], ['Tipo', o.tipo_servicio === 'garantia' ? 'Garantía' : o.tipo_servicio === 'ordinario' ? 'Ordinario' : ''],
        ['Servicio ligado', o.servicio_id ? (o.servicio_titulo || 'Servicio') + ' (sus evidencias están en el servicio, en Operaciones)' : (o.motivo_sin_servicio ? 'Sin servicio: ' + o.motivo_sin_servicio : '')],
        ['Estación', o.estacion_nombre], ['Razón social', o.razon_social], ['Clave de cliente Aspel', o.cliente_clave_aspel], ['Contacto', o.contacto], ['Ciudad', o.ciudad], ['Vehículo', o.no_vehiculo], ['Capturada', fec(o.capturado_en, true)], ['Revisó', o.revisado_por ? o.revisado_por + ' · ' + fec(o.revisado_en, true) : ''], ['Autorizó', o.autorizado_por ? o.autorizado_por + ' · ' + fec(o.autorizado_en, true) : '']]
        .filter(function (x) { return x[1]; }).map(function (x) { return '<div><span>' + esc(x[0]) + '</span>' + esc(x[1]) + '</div>'; }).join('')
      + '</div>' + (o.trabajo_realizado ? '<div style="margin-top:10px;font-size:12.5px"><span style="font-size:10.5px;color:#64748b;text-transform:uppercase">Trabajo realizado</span><br>' + esc(o.trabajo_realizado) + '</div>' : '')
      + (o.observaciones ? '<div style="margin-top:8px;font-size:12.5px"><span style="font-size:10.5px;color:#64748b;text-transform:uppercase">Observaciones</span><br>' + esc(o.observaciones) + '</div>' : '')
      + (o.motivo_cancelacion ? '<div style="margin-top:8px;font-size:12.5px;color:' + ROJO + '"><b>Motivo:</b> ' + esc(o.motivo_cancelacion) + '</div>' : '')
      + '</div>';
    var foto = '<div class="osx-card" style="text-align:center"><div style="font-size:10.5px;color:#64748b;text-transform:uppercase;text-align:left;margin-bottom:6px">Foto de la hoja sellada</div>'
      + (d.foto ? '<a href="' + esc(d.foto) + '" target="_blank" title="Abrir la foto en grande"><img src="' + esc(d.foto) + '" style="max-width:100%;max-height:420px;border-radius:8px;object-fit:contain"></a>' : '<div style="font-size:12.5px;color:#94a3b8;padding:20px">' + (o.foto_os_url ? 'Cargando foto…' : 'Sin foto todavía') + '</div>') + '</div>';
    var bit = d.bit == null ? '' : '<div class="osx-card"><b style="color:' + NAVY + '">Historial</b>' + (d.bit.length ? '<div style="margin-top:6px;font-size:12px;display:grid;gap:4px">' + d.bit.map(function (b) { return '<div><span style="color:#64748b">' + esc(fec(b.en, true)) + '</span> · <b>' + esc(b.usuario || 'Sistema') + '</b> · ' + esc(textoBit(b)) + '</div>'; }).join('') + '</div>' : '<div style="font-size:12px;color:#94a3b8">Sin movimientos.</div>') + '</div>';

    ov.innerHTML = '<div class="osx-modal"><div class="osx-mh"><div><div style="font:700 17px \'Space Grotesk\',Inter,sans-serif">' + esc(o.folio || referencia(o)) + '</div><div style="font-size:11.5px;color:#C7CEE0">Referencia para Aspel: ' + esc(referencia(o)) + '</div></div><button title="Cerrar" style="background:rgba(255,255,255,.1);border:none;color:#fff;width:32px;height:32px;border-radius:8px;cursor:pointer" onclick="osxAcc.cerrar()">' + IC.cerrar + '</button></div>'
      + '<div class="osx-mb">' + pasos(o) + '<div style="display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:12px">' + hoja + foto + '</div>'
      + '<div class="osx-card"><b style="color:' + NAVY + '">Piezas usadas</b><div style="font-size:12px;color:#64748b;margin:2px 0 8px">Salen del almacén del técnico: ' + esc(almDeTec(o.tecnico_id) ? almDeTec(o.tecnico_id) + ' · ' + nomAlm(almDeTec(o.tecnico_id)) : 'sin almacén ligado') + '</div>' + tablaP + '</div>'
      + (acciones ? '<div style="display:flex;gap:8px;flex-wrap:wrap">' + acciones + '</div>' : '') + movs + cobro + bit + '</div></div>';
  }
  function textoBit(b) {
    if (b.accion === 'estado') return 'Cambió de «' + ((ESTADOS[b.de_estado] || {}).t || b.de_estado || '') + '» a «' + ((ESTADOS[b.a_estado] || {}).t || b.a_estado || '') + '»';
    if (b.accion === 'cobro') return 'Cobro: «' + ((COBRO[b.de_estado] || {}).t || b.de_estado || '') + '» → «' + ((COBRO[b.a_estado] || {}).t || b.a_estado || '') + '»';
    var d = b.detalle || {};
    var nPz = d.piezas != null ? ' (' + d.piezas + (Number(d.piezas) === 1 ? ' pieza)' : ' piezas)') : '';
    var txt = { captura_app: 'Capturó la O.S. en la app' + nPz, captura_cierre: 'Capturó la O.S. al cerrar el servicio' + (d.servicio ? ' «' + d.servicio + '»' : '') + nPz, talonario_entregado: 'Se entregó el talonario al técnico', revision: 'Revisó contra la hoja física', autorizacion: 'Autorizó el material', envio_almacen: 'Mandó la orden a Almacén', conciliacion: 'Concilió con Aspel', marcada: 'Marcó la hoja', motivo_salto: 'Escribió el motivo del salto', cobro_datos: 'Actualizó datos de cobro' }[b.accion];
    if (!txt) { txt = String(b.accion || 'Movimiento').replace(/_/g, ' '); txt = txt.charAt(0).toUpperCase() + txt.slice(1); } // nunca mostrar claves internas
    return txt + (d.motivo ? ': ' + d.motivo : '') + (d.texto ? ': ' + d.texto : '');
  }

  async function actualizarOS(id, cambios) {
    var c = await sb();
    var r = await c.from('ops_os').update(cambios).eq('id', id).select('*').single();
    if (r.error) throw r.error;
    var i = st.os.findIndex(function (x) { return x.id === id; }); if (i >= 0) st.os[i] = r.data;
    if (st.detalle && st.detalle.os.id === id) st.detalle.os = r.data;
    return r.data;
  }
  async function refrescarDetalle() { if (st.detalle) await abrir(st.detalle.os.id); pintar(); }

  /* ── Orden de movimiento para Almacén (imprimible) ── */
  function imprimirOrden(o, partidas) {
    var orig = almDeTec(o.tecnico_id);
    var filas = partidas.filter(function (p) { return Number(p.cantidad_revisada != null ? p.cantidad_revisada : p.cantidad) > 0; });
    var w = window.open('', '_blank'); if (!w) { avisar('El navegador bloqueó la ventana. Permite ventanas emergentes.', true); return; }
    w.document.write('<html><head><title>Orden de movimiento ' + esc(referencia(o)) + '</title><style>body{font-family:Arial,sans-serif;color:#0f172a;margin:28px}h1{color:' + NAVY + ';font-size:22px;margin:0}.ref{font-size:28px;font-weight:800;color:' + ROJO + ';border:3px solid ' + ROJO + ';display:inline-block;padding:6px 14px;border-radius:8px;margin:12px 0}table{width:100%;border-collapse:collapse;margin-top:12px;font-size:13px}th,td{border:1px solid #cbd5e1;padding:7px;text-align:left}th{background:#E9ECF5}.g{display:grid;grid-template-columns:1fr 1fr;gap:6px 20px;font-size:13px}.f{margin-top:60px;display:flex;gap:40px}.f div{flex:1;border-top:1px solid #0f172a;text-align:center;padding-top:6px;font-size:12px}</style></head><body>'
      + '<h1>HEDMA TECNOCONTROL · Orden de movimiento para Almacén</h1><div style="font-size:13px;color:#475569">Traspaso en Aspel SAE por orden de servicio · Plaza: ' + esc((st.tal.find(function (t) { return t.id === o.talonario_id; }) || {}).plaza || '') + '</div>'
      + '<div>En <b>Referencia</b> de Aspel escribir exactamente:</div><div class="ref">' + esc(referencia(o)) + (o.cliente_clave_aspel ? ' ' + esc(o.cliente_clave_aspel) : '') + '</div>'
      + '<div class="g"><div><b>Salida (concepto 58):</b> almacén ' + esc(orig || '—') + ' · ' + esc(nomAlm(orig)) + '</div><div><b>Entrada (concepto 7):</b> almacén ' + esc((filas[0] || {}).almacen_destino || '—') + ' · ' + esc(nomAlm((filas[0] || {}).almacen_destino)) + '</div>'
      + '<div><b>Técnico:</b> ' + esc(o.tecnico_nombre || tecNombre(o.tecnico_id)) + '</div><div><b>Cliente:</b> ' + esc(o.razon_social || '') + ' (' + esc(o.cliente_clave_aspel || 'sin clave') + ')</div>'
      + '<div><b>Estación:</b> ' + esc(o.estacion_nombre || '') + '</div><div><b>Fecha del servicio:</b> ' + esc(fec(o.fecha_servicio)) + '</div>'
      + '<div><b>Autorizó:</b> ' + esc(o.autorizado_por || '') + ' · ' + esc(fec(o.autorizado_en, true)) + '</div><div><b>Impreso:</b> ' + esc(fec(new Date().toISOString(), true)) + '</div></div>'
      + '<table><thead><tr><th>Clave</th><th>Descripción</th><th>Línea</th><th>Cantidad</th><th>Cobro</th></tr></thead><tbody>' + filas.map(function (p) { return '<tr><td>' + esc(p.cve_art) + '</td><td>' + esc(p.descripcion || '') + '</td><td>' + esc(p.linea || '') + '</td><td><b>' + esc(p.cantidad_revisada != null ? p.cantidad_revisada : p.cantidad) + '</b></td><td>' + (p.cobrable ? 'Cobrable' : 'Dentro de póliza') + '</td></tr>'; }).join('') + '</tbody></table>'
      + '<div class="f"><div>Autoriza (Operaciones)</div><div>Realiza el traspaso (Almacén)</div></div><script>setTimeout(function(){print()},300)<\/script></body></html>');
    w.document.close();
  }

  /* ── acciones ── */
  window.osxAcc = {
    sub: function (s) { st.sub = s; st.pag = 1; pintar(); },
    recargar: function () { st.ultMov = null; st.existTec = null; st.cobroDet = null; cargar(); },
    pag: function (n) { st.pag += n; pintar(); },
    buscar: function (v) { st.f.q = v; st.pag = 1; clearTimeout(st._t); st._t = setTimeout(function () { var el = document.activeElement, pos = el && el.selectionStart; pintar(); var i = document.querySelector('#osx-cuerpo input.osx-in'); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (e) {} } }, 250); },
    filtro: function (k, v) { st.f[k] = v; st.pag = 1; if (st.sub !== 'rastreo') st.sub = 'rastreo'; pintar(); },
    abrir: abrir,
    cerrar: function () { var ov = document.getElementById('osx-ov'); if (ov) ov.remove(); st.detalle = null; },
    almTipo: function (t) { st.almTipo = t; st.pag = 1; pintar(); },
    almBuscar: function (v) { st.almQ = v; st.pag = 1; clearTimeout(st._t); st._t = setTimeout(function () { pintar(); var i = document.querySelector('#osx-cuerpo input.osx-in'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 300); },
    verExist: async function (cve) {
      st.existAlm = cve; st.existTec = null; pintar(); if (!cve) return;
      try { st.existTec = await todo(function (c) { return c.from('ops_os_existencias_tecnico').select('*').eq('empresa', EMPRESA).eq('cve_alm', Number(cve)).order('clave'); }); }
      catch (e) { st.existTec = []; avisar('No se pudieron leer las existencias: ' + (e.message || e), true); }
      st.existTec.sort(function (a, b) { return alfa(a.descripcion, b.descripcion); });
      pintar();
    },

    entregar: async function () {
      if (!puedeGestionar()) return avisar('Tu usuario no puede entregar talonarios.', true);
      var tec = document.getElementById('osx-t-tec').value, serie = (document.getElementById('osx-t-serie').value || 'CHH').trim().toUpperCase();
      var del = parseInt(document.getElementById('osx-t-del').value, 10), al = parseInt(document.getElementById('osx-t-al').value, 10), plaza = document.getElementById('osx-t-plaza').value;
      if (!tec) return avisar('Elige al técnico.', true);
      if (!del || !al || al <= del) return avisar('Revisa los números: el último debe ser mayor que el primero.', true);
      if (al - del >= 500) return avisar('Un talonario no puede tener más de 500 hojas. Revisa los números.', true);
      if (!confirm('¿Entregar ' + serie + ' ' + del + ' a ' + al + ' (' + (al - del + 1) + ' hojas) a ' + tecNombre(tec) + '?')) return;
      try {
        var c = await sb();
        var r = await c.from('ops_os_talonarios').insert({ serie: serie, del_num: del, al_num: al, tecnico_id: tec, tecnico_nombre: tecNombre(tec), plaza: plaza, entregado_por: yo() });
        if (r.error) throw r.error;
        avisar('Talonario entregado. Se crearon ' + (al - del + 1) + ' O.S. a nombre de ' + tecNombre(tec) + '.');
        if (!almDeTec(tec)) avisar('Ojo: ' + tecNombre(tec) + ' no tiene almacén de Aspel ligado. Ligalo abajo para que pueda capturar piezas.', true);
        cargar();
      } catch (e) { avisar('No se pudo registrar: ' + (e.message || e), true); }
    },
    proponerLigas: function () {
      if (!st.almacenes.length || !tecnicos().length) { avisar('Todavía no cargan los técnicos o los almacenes. Intenta en unos segundos.', true); return; }
      st.propLigas = calcularLigas(); pintar();
    },
    marcarLiga: function (i, v) { if (st.propLigas && st.propLigas.prop[i]) { st.propLigas.prop[i].ok = !!v; pintar(); } },
    cerrarLigas: function () { st.propLigas = null; pintar(); },
    guardarLigas: async function () {
      var L = st.propLigas; if (!L) return;
      var filas = L.prop.filter(function (x) { return x.ok; }).map(function (x) { return { tecnico_id: x.tecId, tecnico_nombre: x.tec, empresa: EMPRESA, cve_alm: x.cve, actualizado_en: new Date().toISOString() }; });
      if (!filas.length) return;
      try {
        var c = await sb(), r = await c.from('ops_tecnico_almacen').upsert(filas);
        if (r.error) throw r.error;
        filas.forEach(function (f) { st.tecAlm = st.tecAlm.filter(function (x) { return x.tecnico_id !== f.tecnico_id; }); st.tecAlm.push({ tecnico_id: f.tecnico_id, cve_alm: f.cve_alm }); });
        st.propLigas = null;
        avisar('Listo: se ligaron ' + filas.length + (filas.length === 1 ? ' técnico' : ' técnicos') + ' con su almacén.'); pintar();
      } catch (e) { avisar('No se pudieron guardar las ligas: ' + (e.message || e), true); }
    },
    ligarAlm: async function (tec, cve) {
      try {
        var c = await sb(), r;
        if (!cve) r = await c.from('ops_tecnico_almacen').delete().eq('tecnico_id', tec);
        else r = await c.from('ops_tecnico_almacen').upsert({ tecnico_id: tec, tecnico_nombre: tecNombre(tec), empresa: EMPRESA, cve_alm: Number(cve), actualizado_en: new Date().toISOString() });
        if (r.error) throw r.error;
        st.tecAlm = st.tecAlm.filter(function (x) { return x.tecnico_id !== tec; }); if (cve) st.tecAlm.push({ tecnico_id: tec, cve_alm: Number(cve) });
        avisar(cve ? 'Almacén ligado a ' + tecNombre(tec) + '.' : 'Se quitó el almacén de ' + tecNombre(tec) + '.');
      } catch (e) { avisar('No se pudo guardar: ' + (e.message || e), true); }
    },
    marcar: async function (id) {
      var o = st.os.find(function (x) { return x.id === id; }); if (!o) return;
      var op = prompt('¿Qué pasó con la ' + (o.folio || referencia(o)) + '?\nEscribe el número:\n1 = Cancelada (se pide foto)\n2 = Extraviada\n3 = Devuelta sin usar'); if (!op) return;
      var estado = { 1: 'cancelada', 2: 'extraviada', 3: 'devuelta' }[op.trim()]; if (!estado) return avisar('Opción no válida.', true);
      var motivo = prompt('Escribe el motivo (obligatorio):'); if (!motivo || !motivo.trim()) return avisar('El motivo es obligatorio.', true);
      var cambios = { estado: estado, motivo_cancelacion: motivo.trim(), revisado_por: yo(), revisado_en: new Date().toISOString(), estado_cobro: 'no_aplica' };
      try {
        if (estado === 'cancelada') {
          var archivo = await elegirFoto(); if (!archivo) return avisar('Para cancelar se necesita la foto de la hoja cancelada.', true);
          var c = await sb(), ruta = 'ops/ordenes-servicio/' + o.serie + o.numero + '/cancelada-' + Date.now() + '.' + ((archivo.name.split('.').pop() || 'jpg').toLowerCase());
          var up = await c.storage.from('ops-evidencias').upload(ruta, archivo, { contentType: archivo.type || 'image/jpeg' }); if (up.error) throw up.error;
          cambios.foto_os_url = ruta; cambios.evidencias = (o.evidencias || []).concat([{ tipo: 'cancelacion', bucket: 'ops-evidencias', ruta: ruta, por: yo(), en: new Date().toISOString() }]);
        }
        await actualizarOS(id, cambios); await bitacora(id, 'marcada', { estado: estado, motivo: motivo.trim() });
        avisar('Hoja marcada como ' + ESTADOS[estado].t.toLowerCase() + '.'); pintar();
      } catch (e) { avisar('No se pudo guardar: ' + (e.message || e), true); }
    },
    motivoSalto: async function (id) {
      var m = prompt('¿Por qué se usó esta hoja fuera de orden?'); if (!m || !m.trim()) return;
      try { await actualizarOS(id, { motivo_fuera_consecutivo: m.trim() }); await bitacora(id, 'motivo_salto', { motivo: m.trim() }); avisar('Motivo guardado.'); pintar(); }
      catch (e) { avisar('No se pudo guardar: ' + (e.message || e), true); }
    },

    guardarRevision: async function () {
      var d = st.detalle; if (!d || !d.partidas) return;
      var cambios = {}, falta = false;
      document.querySelectorAll('#osx-ov [data-p]').forEach(function (inp) {
        var id = Number(inp.getAttribute('data-p')), k = inp.getAttribute('data-k'); cambios[id] = cambios[id] || {};
        if (k === 'rev') cambios[id].cantidad_revisada = inp.value === '' ? null : Number(inp.value);
        if (k === 'cob') { if (inp.value === '') falta = true; else cambios[id].cobrable = inp.value === '1'; }
      });
      if (falta) return avisar('Marca cada pieza como «Dentro de póliza» o «Cobrable».', true);
      try {
        var c = await sb();
        for (var id in cambios) { var r = await c.from('ops_os_partidas').update(Object.assign({ estado: 'revisada', actualizado_en: new Date().toISOString() }, cambios[id])).eq('id', Number(id)); if (r.error) throw r.error; }
        var hayCobro = Object.keys(cambios).some(function (id) { return cambios[id].cobrable && Number(cambios[id].cantidad_revisada) > 0; });
        await actualizarOS(d.os.id, { estado: 'en_revision', revisado_por: yo(), revisado_en: new Date().toISOString(), estado_cobro: hayCobro ? 'pendiente' : 'no_aplica' });
        await bitacora(d.os.id, 'revision', { piezas: Object.keys(cambios).length });
        avisar('Revisión guardada. Falta que un administrativo autorice el material.');
        refrescarDetalle();
      } catch (e) { avisar('No se pudo guardar la revisión: ' + (e.message || e), true); }
    },
    autorizar: async function () {
      if (!puedeAutorizar()) return avisar('Tu usuario no puede autorizar material.', true);
      var d = st.detalle; if (!d) return;
      var o = d.os, parts = (d.partidas || []).filter(function (p) { return Number(p.cantidad_revisada != null ? p.cantidad_revisada : p.cantidad) > 0; });
      var dest = Number(document.getElementById('osx-dest').value) || null, clie = (document.getElementById('osx-clie').value || '').trim();
      var orig = almDeTec(o.tecnico_id);
      if (parts.length && !orig) return avisar('El técnico no tiene almacén de Aspel ligado. Ligalo en «Talonarios».', true);
      if (parts.length && !dest) return avisar('Elige el almacén del cliente.', true);
      if (parts.length && !clie) return avisar('Escribe la clave de cliente de Aspel: va en la referencia del traspaso.', true);
      try {
        var c = await sb();
        for (var i = 0; i < parts.length; i++) { var r = await c.from('ops_os_partidas').update({ estado: 'autorizada', almacen_origen: orig, almacen_destino: dest, actualizado_en: new Date().toISOString() }).eq('id', parts[i].id); if (r.error) throw r.error; }
        var ahora = new Date().toISOString();
        await actualizarOS(o.id, { estado: parts.length ? 'autorizada' : 'conciliada', cliente_clave_aspel: clie || o.cliente_clave_aspel, autorizado_por: yo(), autorizado_en: ahora, conciliado_en: parts.length ? null : ahora });
        await bitacora(o.id, 'autorizacion', { piezas: parts.length, almacen_origen: orig, almacen_destino: dest, texto: parts.length ? '' : 'Sin piezas: no requiere traspaso' });
        avisar(parts.length ? 'Material autorizado. Ahora mándalo a Almacén.' : 'Autorizada. No usó piezas, así que queda cerrada.');
        refrescarDetalle();
      } catch (e) { avisar('No se pudo autorizar: ' + (e.message || e), true); }
    },
    enviarAlmacen: async function () {
      var d = st.detalle; if (!d) return;
      try {
        imprimirOrden(d.os, d.partidas || []);
        await actualizarOS(d.os.id, { estado: 'enviada_almacen', enviado_almacen_en: new Date().toISOString() });
        await bitacora(d.os.id, 'envio_almacen', { referencia: referencia(d.os) });
        // Aviso a todo Almacén (campanita del portal). Quién lo recibe se edita en la matriz de avisos: evento os_chh_almacen.
        var dest = ((d.partidas || [])[0] || {}).almacen_destino, orig = almDeTec(d.os.tecnico_id);
        var msgAlm = 'Nueva orden de movimiento ' + referencia(d.os) + ': traspaso del almacén ' + (orig || '—') + (orig ? ' (' + nomAlm(orig) + ')' : '') + ' al ' + (dest || '—') + (dest ? ' (' + nomAlm(dest) + ')' : '') + '. Hazlo en Aspel con la referencia ' + referencia(d.os) + ' y el concepto 7.';
        var nAvisos = 0;
        try { if (window.tcNotificarEvento) nAvisos = await window.tcNotificarEvento('os_chh_almacen', { mensaje: msgAlm, modulo: 'Almacén', osId: d.os.id, folio: d.os.numero, referencia: referencia(d.os) }); } catch (e) { console.warn('[O.S. CHH] aviso a Almacén:', e.message || e); }
        avisar(nAvisos ? 'Orden mandada a Almacén. Se avisó a ' + nAvisos + (nAvisos === 1 ? ' persona.' : ' personas.') : 'Orden mandada a Almacén, pero no se pudo avisar por el portal. Avísales por otro medio.', !nAvisos); refrescarDetalle();
      } catch (e) { avisar('No se pudo marcar: ' + (e.message || e), true); }
    },
    imprimir: function () { var d = st.detalle; if (d) imprimirOrden(d.os, d.partidas || []); },
    buscarAspel: async function () {
      var d = st.detalle; if (!d) return;
      try {
        var c = await sb();
        var r = await c.from('inv_movimientos_aspel').select('num_mov,cve_art,almacen,cve_cpto,refer,cant,signo,mov_enlazado,fecha_docu').eq('empresa', EMPRESA).ilike('refer', '%' + d.os.numero + '%').in('cve_cpto', [7, 8, 58]).order('num_mov', { ascending: false }).limit(200);
        if (r.error) throw r.error;
        d.movs = r.data || []; pintarDetalle();
      } catch (e) { avisar('No se pudo buscar en Aspel: ' + (e.message || e), true); }
    },
    conciliar: async function () {
      var d = st.detalle; if (!d || !d.movs) return;
      var parts = (d.partidas || []).filter(function (p) { return p.estado !== 'cancelada' && Number(p.cantidad_revisada != null ? p.cantidad_revisada : p.cantidad) > 0; });
      var dif = false, usados = {};
      try {
        var c = await sb();
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i], quiere = Number(p.cantidad_revisada != null ? p.cantidad_revisada : p.cantidad);
          var sal = d.movs.find(function (m) { return m.cve_cpto === 58 && m.cve_art === p.cve_art && !usados[m.num_mov] && (!p.almacen_origen || m.almacen === p.almacen_origen); });
          var ent = sal && d.movs.find(function (m) { return (m.cve_cpto === 7 || m.cve_cpto === 8) && m.cve_art === p.cve_art && !usados[m.num_mov] && (m.mov_enlazado === sal.num_mov || sal.mov_enlazado === m.num_mov || (!p.almacen_destino || m.almacen === p.almacen_destino)); });
          var ok = sal && ent && Math.abs(Number(sal.cant) - quiere) < 0.0001 && Math.abs(Number(ent.cant) - quiere) < 0.0001 && (!p.almacen_destino || ent.almacen === p.almacen_destino);
          if (sal) usados[sal.num_mov] = 1; if (ent) usados[ent.num_mov] = 1;
          if (!ok) dif = true;
          var r = await c.from('ops_os_partidas').update({ estado: ok ? 'traspasada' : 'diferencia', num_mov_salida: sal ? sal.num_mov : null, num_mov_entrada: ent ? ent.num_mov : null, actualizado_en: new Date().toISOString() }).eq('id', p.id);
          if (r.error) throw r.error;
        }
        await actualizarOS(d.os.id, { estado: dif ? 'diferencia' : 'conciliada', conciliado_en: dif ? null : new Date().toISOString() });
        await bitacora(d.os.id, 'conciliacion', { texto: dif ? 'Hay piezas que no coinciden con Aspel' : 'Todo coincide con Aspel' });
        avisar(dif ? 'Hay diferencias: revisa las piezas marcadas.' : 'Conciliada: todo coincide con Aspel.', dif);
        refrescarDetalle();
      } catch (e) { avisar('No se pudo conciliar: ' + (e.message || e), true); }
    },

    guardarCobro: async function () {
      var d = st.detalle; if (!d || !veDinero()) return;
      var g = function (k) { var el = document.getElementById('osx-c-' + k); return el ? el.value.trim() : ''; };
      var cambios = { cotizacion_aspel: g('cotizacion_aspel') || null, remision_aspel: g('remision_aspel') || null, factura_aspel: g('factura_aspel') || null, estado_cobro: g('estado'), cobro_notas: g('notas') || null };
      if (cambios.estado_cobro === 'cobrada' && !d.os.cobrado_en) cambios.cobrado_en = new Date().toISOString();
      try { await actualizarOS(d.os.id, cambios); await bitacora(d.os.id, 'cobro_datos', { texto: [cambios.remision_aspel && 'remisión ' + cambios.remision_aspel, cambios.factura_aspel && 'factura ' + cambios.factura_aspel].filter(Boolean).join(', ') }); avisar('Cobro guardado.'); refrescarDetalle(); }
      catch (e) { avisar('No se pudo guardar: ' + (e.message || e), true); }
    },
    revisarCobro: async function (id) { var n = await revisarCobroDe(st.os.find(function (x) { return x.id === id; })); avisar(n ? 'Se actualizó el cobro con lo que hay en Aspel.' : 'Aspel no tiene nada nuevo para esta O.S.'); if (st.detalle) refrescarDetalle(); else pintar(); },
    revisarCobros: async function () {
      var l = st.os.filter(function (o) { return ['pendiente', 'remisionada', 'facturada'].indexOf(o.estado_cobro) >= 0 && ['autorizada', 'enviada_almacen', 'conciliada', 'diferencia'].indexOf(o.estado) >= 0; });
      avisar('Revisando ' + l.length + ' O.S. en Aspel…'); var n = 0;
      for (var i = 0; i < l.length; i++) { try { if (await revisarCobroDe(l[i])) n++; } catch (e) { console.warn('[O.S.] cobro', e); } }
      avisar(n + ' O.S. se actualizaron con Aspel.'); pintar();
    },
    sinVenta: async function () {
      try {
        avisar('Buscando en Aspel…');
        var clientes = st.almacenes.filter(function (a) { return tipoAlm(a) === 'cliente'; }).map(function (a) { return a.cve_alm; });
        if (!clientes.length) { st.cobroDet = []; return pintar(); }
        var ent = await todo(function (c) { return c.from('inv_movimientos_aspel').select('num_mov,cve_art,almacen,cve_cpto,refer,cant,fecha_docu').eq('empresa', EMPRESA).in('cve_cpto', [7, 8]).in('almacen', clientes).ilike('refer', '%OS%'); });
        var ven = await todo(function (c) { return c.from('inv_movimientos_aspel').select('num_mov,cve_art,almacen,cant').eq('empresa', EMPRESA).eq('cve_cpto', 51).in('almacen', clientes); });
        var vendido = {}; ven.forEach(function (v) { var k = v.almacen + '|' + v.cve_art; vendido[k] = (vendido[k] || 0) + Number(v.cant || 0); });
        ent.sort(function (a, b) { return a.num_mov - b.num_mov; });
        st.cobroDet = ent.filter(function (m) { var k = m.almacen + '|' + m.cve_art; if ((vendido[k] || 0) >= Number(m.cant)) { vendido[k] -= Number(m.cant); return false; } return true; })
          .sort(function (a, b) { return alfa(nomAlm(a.almacen), nomAlm(b.almacen)) || String(b.fecha_docu).localeCompare(String(a.fecha_docu)); });
        pintar();
      } catch (e) { avisar('No se pudo buscar: ' + (e.message || e), true); }
    }
  };

  async function elegirFoto() {
    return new Promise(function (ok) {
      var i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.capture = 'environment';
      i.onchange = function () { ok(i.files && i.files[0] ? i.files[0] : null); };
      window.addEventListener('focus', function f() { window.removeEventListener('focus', f); setTimeout(function () { if (!i.files || !i.files.length) ok(null); }, 800); });
      i.click();
    });
  }

  // Busca en Aspel la remisión (que menciona la O.S.), la factura que sale de esa remisión y su saldo.
  async function revisarCobroDe(o) {
    if (!o) return false;
    var c = await sb(), cambios = {};
    var emp = String(EMPRESA).padStart(2, '0');
    if (!o.remision_aspel) {
      var ref = (o.serie || 'CHH') + '%' + o.numero;
      var r = await c.from('aspel_remisiones').select('cve_doc,status,su_referencia,observaciones').eq('empresa', emp).neq('status', 'C').or('su_referencia.ilike.%' + ref + '%,observaciones.ilike.%' + ref + '%').limit(1);
      if (!r.error && r.data && r.data[0]) cambios.remision_aspel = r.data[0].cve_doc;
    }
    var rem = cambios.remision_aspel || o.remision_aspel;
    if (rem && !o.factura_aspel) {
      var f = await c.from('aspel_documentos').select('cve_doc,status').eq('empresa', emp).eq('tip_doc', 'F').eq('doc_ant', rem).neq('status', 'C').limit(1);
      if (!f.error && f.data && f.data[0]) cambios.factura_aspel = f.data[0].cve_doc;
    }
    var fac = cambios.factura_aspel || o.factura_aspel;
    var nuevo = o.estado_cobro;
    if (rem && nuevo === 'pendiente') nuevo = 'remisionada';
    if (fac && (nuevo === 'pendiente' || nuevo === 'remisionada')) nuevo = 'facturada';
    if (fac) {
      var s = await c.from('v_aspel_facturas').select('saldo').eq('empresa', emp).eq('cve_doc', fac).limit(1);
      if (!s.error && s.data && s.data[0] && Number(s.data[0].saldo) <= 0.009) { nuevo = 'cobrada'; if (!o.cobrado_en) cambios.cobrado_en = new Date().toISOString(); }
    }
    if (nuevo !== o.estado_cobro) cambios.estado_cobro = nuevo;
    if (!Object.keys(cambios).length) return false;
    await actualizarOS(o.id, cambios);
    await bitacora(o.id, 'cobro_datos', { texto: 'Actualizado desde Aspel' });
    return true;
  }

  window.opsOrdenesServicio = {
    render: function (contId) {
      st.cont = contId || 'ops-tab-content';
      st.ultMov = null; st.existTec = null;
      cargar();
    },
    _estado: st
  };
})();
