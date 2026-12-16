/* ═════════════════════════════════════════════════════════════════════
 * cotizaciones-web.js — Ventas · Cotizaciones web  (16-dic-2026)
 * ─────────────────────────────────────────────────────────────────────
 * Atiende lo que llega desde la tienda en línea de TecnoControl:
 *   · Solicitudes   → lo que piden los clientes desde la página (sin precio)
 *   · Cotizaciones  → se ponen precios, se aprueban y se genera el Folio TC-AAAA-0000
 *   · Pagos         → tarjeta / Mercado Pago (se confirman solos) y SPEI / pre-orden (se confirman aquí)
 *   · Equipo        → quién atiende y por dónde le llegan los avisos (solo admin)
 *
 * Datos: tablas tienda_* en Supabase (tienda_web.sql). Los totales y folios los
 * calcula la base de datos; aquí solo se muestran. Solo lo ven las personas dadas
 * de alta en el Equipo (tienda_staff); a los demás se les oculta el botón.
 *
 * Avisos: la Edge Function "tienda" guarda cada aviso en portal_notificaciones
 * (campanita del portal), manda correo y WhatsApp a los vendedores.
 *
 * Dueños (tienda_web_v2_duenos.sql): cada solicitud se asigna sola al vendedor del
 * cliente según la cartera de Ventas. Cada vendedor ve solo lo suyo y lo "Sin dueño";
 * el primero que toma un cliente nuevo se queda con él. Los administradores ven todo
 * y pueden reasignar. El candado está en la base de datos, no solo en esta pantalla.
 *
 * Depende de: window.tcSb() (portal-supabase.js), window.auth (auth-supabase.js).
 * Expone:     window.abrirCotizacionesWeb()
 * ═════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.abrirCotizacionesWeb) return;

  var SB_URL = 'https://vlbyjoqessxcmkejcujp.supabase.co';
  var SB_KEY = 'sb_publishable_18A7j06AwZqdw3gmqUDJHQ_Twu0t2a8';
  var TIENDA_URL = 'https://tienda.tecnocontrol.site/';
  var POR_PAGINA = 15;
  var C = { navy: '#1D2E73', rojo: '#E7402B', tinta: '#0F172A', gris: '#64748B', linea: '#E2E8F0', fondo: '#F8FAFC' };

  var ESTADOS = {
    sol: { nueva: ['Nueva', '#E7402B'], en_atencion: ['En atención', '#B45309'], cotizada: ['Cotizada', '#15803D'], descartada: ['Descartada', '#64748B'] },
    cot: { borrador: ['Borrador', '#64748B'], aprobada: ['Aprobada', '#1D2E73'], preorden: ['Pre-orden', '#7C3AED'], pagada: ['Pagada', '#15803D'], vencida: ['Vencida', '#B45309'], cancelada: ['Cancelada', '#991B1B'] },
    pag: { pendiente: ['Pendiente', '#64748B'], por_verificar: ['Por verificar', '#B45309'], preorden: ['Pre-orden', '#7C3AED'], pagado: ['Pagado', '#15803D'], fallido: ['Fallido', '#991B1B'], cancelado: ['Cancelado', '#64748B'] },
  };
  var ORIGEN = { cartera: 'cliente de su cartera de Ventas', tienda: 'cliente que ya atendió por la tienda', asesor_indicado: 'el cliente escribió su nombre', tomada: 'la tomó', reasignada: 'reasignada por un administrador' };
  var METODO = { card: 'Tarjeta (Stripe)', mp: 'Mercado Pago', spei: 'Transferencia SPEI', preorder: 'Pre-orden' };

  var I = {
    cerrar: '<path d="M18 6 6 18M6 6l12 12"/>',
    tienda: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 13v8h14v-8"/><path d="M10 21v-5h4v5"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    wa: '<path d="M21 11.5a8.4 8.4 0 0 1-12.6 7.3L3 21l2.3-5.2A8.5 8.5 0 1 1 21 11.5z"/>',
    correo: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    lapiz: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    mas: '<path d="M12 5v14M5 12h14"/>',
    basura: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
    ok: '<path d="M20 6 9 17l-5-5"/>',
    mano: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M11 11.5v-2a1.5 1.5 0 0 1 3 0V12"/><path d="M14 10.5a1.5 1.5 0 0 1 3 0V12"/><path d="M17 11.5a1.5 1.5 0 0 1 3 0V16a6 6 0 0 1-6 6h-2a6 6 0 0 1-5-2.7L4 15a1.5 1.5 0 0 1 2.4-1.8L8 15"/>',
    copiar: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    campana: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    vacio: '<path d="M21 8v13H3V8"/><path d="M1 3h22v5H1z"/><path d="M10 12h4"/>',
    flecha: '<path d="m9 18 6-6-6-6"/>',
    descartar: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
    persona: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    pasar: '<path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  };
  function ico(n, s) { return '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[n] + '</svg>'; }

  var E = {
    tab: 'sol', datos: { sol: [], cot: [], pag: [], eq: [] }, cargando: false, error: '',
    busca: '', orden: 'az', filtro: '', pagina: 1, abierto: {}, soyStaff: null, soyAdmin: false, canal: null,
  };

  // ───────────────────────── utilidades ─────────────────────────
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function alfa(a, b) { return String(a || '').localeCompare(String(b || ''), 'es', { sensitivity: 'base' }); }
  function yo() { return String((window.auth && window.auth.currentUser && window.auth.currentUser.email) || '').toLowerCase().trim(); }
  function dinero(n) { return Number(n || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' }); }
  function fecha(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
  }
  function fechaCorta(ymd) { if (!ymd) return '—'; var p = String(ymd).split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function hoyMas(dias) { var d = new Date(); d.setDate(d.getDate() + dias); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function badge(tipo, estado) { var e = ESTADOS[tipo][estado] || [estado, C.gris]; return '<span class="cw-badge" style="--c:' + e[1] + '">' + esc(e[0]) + '</span>'; }
  function toast(msg, error) {
    if (typeof window.mostrarToast === 'function') { window.mostrarToast(error ? 'No se pudo' : 'Cotizaciones web', msg, error ? '⚠' : '✅'); return; }
    dialogo({ titulo: error ? 'No se pudo' : 'Listo', texto: msg, soloOk: true });
  }
  function errorLegible(e) {
    var m = (e && (e.message || e.error || e.details)) || String(e);
    if (/does not exist|Could not find|schema cache/i.test(m)) return 'Las tablas de la tienda todavía no existen en Supabase. Corre tienda_web.sql en Supabase → SQL Editor.';
    if (/permission|42501|row-level/i.test(m)) return 'No tienes permiso para esto. Pide a un administrador que te dé de alta en Cotizaciones web → Equipo.';
    return m;
  }
  function sb() { return Promise.resolve(typeof window.tcSb === 'function' ? window.tcSb() : window.tcSupabase); }
  function wa(tel) { var d = String(tel || '').replace(/\D/g, ''); if (d.length === 10) d = '52' + d; return /^52\d{10}$/.test(d) ? d : ''; }

  function funcion(cuerpo) {
    var u = window.auth && window.auth.currentUser;
    return Promise.resolve(u && u.getIdToken ? u.getIdToken() : null).then(function (tok) {
      if (!tok) throw new Error('Inicia sesión en el portal.');
      return fetch(SB_URL + '/functions/v1/tienda', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok, apikey: SB_KEY }, body: JSON.stringify(cuerpo),
      });
    }).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || ('Error ' + r.status)); return j; }); });
  }

  // ───────────────────────── estilos ─────────────────────────
  function css() {
    if (document.getElementById('cw-css')) return;
    var s = document.createElement('style'); s.id = 'cw-css';
    s.textContent = [
      '#cw-ov{position:fixed;inset:0;z-index:9990;background:rgba(15,23,42,.55);display:none;align-items:stretch;justify-content:flex-end}',
      '#cw-ov.show{display:flex}',
      '#cw-panel{background:#fff;width:min(1100px,100%);height:100%;display:flex;flex-direction:column;font-family:inherit;color:' + C.tinta + '}',
      '.cw-head{display:flex;align-items:center;gap:12px;padding:14px 18px;background:linear-gradient(135deg,' + C.navy + ',#2A1060);color:#fff}',
      '.cw-head h2{margin:0;font-size:17px;font-weight:800;flex:1}',
      '.cw-head small{display:block;font-weight:500;opacity:.75;font-size:12px}',
      '.cw-x{background:rgba(255,255,255,.12);border:0;color:#fff;width:38px;height:38px;border-radius:10px;cursor:pointer;display:grid;place-items:center}',
      '.cw-tabs{display:flex;gap:4px;padding:10px 14px 0;border-bottom:1px solid ' + C.linea + ';overflow-x:auto}',
      '.cw-tab{border:0;background:none;padding:10px 14px;font-weight:700;font-size:14px;color:' + C.gris + ';border-bottom:3px solid transparent;cursor:pointer;white-space:nowrap;display:flex;gap:6px;align-items:center}',
      '.cw-tab.on{color:' + C.navy + ';border-color:' + C.rojo + '}',
      '.cw-n{background:' + C.rojo + ';color:#fff;border-radius:999px;font-size:11px;padding:1px 7px}',
      '.cw-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px}',
      '.cw-search{position:relative;flex:1;min-width:200px}',
      '.cw-search svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:' + C.gris + '}',
      '.cw-search input{width:100%;box-sizing:border-box;padding:10px 12px 10px 34px;border:1px solid ' + C.linea + ';border-radius:10px;font-size:15px}',
      '.cw-sel{padding:9px 10px;border:1px solid ' + C.linea + ';border-radius:10px;font-size:14px;background:#fff}',
      '.cw-chips{display:flex;gap:6px;flex-wrap:wrap;padding:0 16px 10px}',
      '.cw-chip{border:1px solid ' + C.linea + ';background:#fff;border-radius:999px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;color:' + C.gris + '}',
      '.cw-chip.on{background:' + C.navy + ';border-color:' + C.navy + ';color:#fff}',
      '.cw-body{flex:1;overflow-y:auto;padding:0 16px 16px}',
      '.cw-card{border:1px solid ' + C.linea + ';border-radius:12px;margin-bottom:8px;background:#fff;overflow:hidden}',
      '.cw-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px 14px;cursor:pointer}',
      '.cw-row:hover{background:' + C.fondo + '}',
      '.cw-t{font-weight:700;font-size:15px}',
      '.cw-s{font-size:13px;color:' + C.gris + ';margin-top:2px}',
      '.cw-badge{display:inline-block;font-size:12px;font-weight:700;padding:2px 9px;border-radius:999px;color:var(--c);background:color-mix(in srgb,var(--c) 12%,#fff);border:1px solid color-mix(in srgb,var(--c) 30%,#fff)}',
      '.cw-det{padding:0 14px 14px;border-top:1px dashed ' + C.linea + '}',
      '.cw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px 16px;margin:12px 0;font-size:14px}',
      '.cw-grid b{display:block;font-size:12px;color:' + C.gris + ';font-weight:600}',
      '.cw-tbl{width:100%;border-collapse:collapse;font-size:14px;margin:8px 0}',
      '.cw-tbl th{text-align:left;font-size:12px;color:' + C.gris + ';border-bottom:1px solid ' + C.linea + ';padding:6px 4px}',
      '.cw-tbl td{border-bottom:1px solid ' + C.linea + ';padding:6px 4px;vertical-align:top}',
      '.cw-acc{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}',
      '.cw-btn{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:10px;border:1px solid ' + C.linea + ';background:#fff;font-weight:700;font-size:13px;cursor:pointer;color:' + C.tinta + ';text-decoration:none}',
      '.cw-btn:hover{background:' + C.fondo + '}',
      '.cw-btn.p{background:' + C.navy + ';border-color:' + C.navy + ';color:#fff}',
      '.cw-btn.r{background:' + C.rojo + ';border-color:' + C.rojo + ';color:#fff}',
      '.cw-btn.w{background:#1DA851;border-color:#1DA851;color:#fff}',
      '.cw-btn:disabled{opacity:.5;cursor:not-allowed}',
      '.cw-empty{text-align:center;padding:48px 16px;color:' + C.gris + '}',
      '.cw-empty svg{color:#CBD5E1;margin-bottom:8px}',
      '.cw-sk{height:62px;border-radius:12px;margin-bottom:8px;background:linear-gradient(90deg,#f1f5f9 25%,#e2e8f0 50%,#f1f5f9 75%);background-size:200% 100%;animation:cwsk 1.2s infinite}',
      '@keyframes cwsk{to{background-position:-200% 0}}',
      '.cw-pag{display:flex;justify-content:space-between;align-items:center;padding:10px 16px;border-top:1px solid ' + C.linea + ';font-size:13px;color:' + C.gris + '}',
      '.cw-err{margin:12px 16px;padding:12px;border-radius:10px;background:#FEF2F2;color:#991B1B;font-size:14px}',
      '#cw-modal{position:fixed;inset:0;z-index:9995;background:rgba(15,23,42,.6);display:none;align-items:center;justify-content:center;padding:12px}',
      '#cw-modal.show{display:flex}',
      '.cw-mbox{background:#fff;border-radius:16px;width:min(860px,100%);max-height:94vh;display:flex;flex-direction:column;overflow:hidden}',
      '.cw-mbody{padding:16px;overflow-y:auto}',
      '.cw-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}',
      '.cw-f label{font-size:12px;font-weight:700;color:' + C.gris + '}',
      '.cw-in{width:100%;box-sizing:border-box;padding:9px 10px;border:1px solid ' + C.linea + ';border-radius:9px;font-size:15px;margin-top:3px;font-family:inherit}',
      '.cw-in:focus,.cw-search input:focus,.cw-sel:focus{outline:3px solid rgba(29,46,115,.25);border-color:' + C.navy + '}',
      '.cw-tot{display:grid;grid-template-columns:auto auto;justify-content:end;gap:4px 18px;font-size:14px;margin-top:10px}',
      '.cw-tot .g{font-size:18px;font-weight:800}',
      '.cw-help{font-size:13px;color:' + C.gris + ';background:' + C.fondo + ';border-radius:10px;padding:10px 12px;margin-bottom:12px}',
      '@media(max-width:640px){.cw-tbl.st thead{display:none}.cw-tbl.st tr{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:8px 0;border-bottom:1px solid ' + C.linea + '}.cw-tbl.st td{border:0;padding:2px 0}}',
      '.cw-dlg-ov{position:fixed;inset:0;z-index:10000;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px}',
      '.cw-dlg{background:#fff;border-radius:16px;width:min(460px,100%);padding:20px;box-shadow:0 24px 60px rgba(0,0,0,.3);font-family:inherit;color:' + C.tinta + '}',
      '.cw-dlg-t{font-size:17px;font-weight:800;margin-bottom:6px}',
      '.cw-dlg-p{margin:0 0 12px;font-size:14px;color:' + C.gris + ';line-height:1.5;white-space:pre-line}',
      '.cw-dlg-l{display:block;font-size:12px;font-weight:700;color:' + C.gris + ';margin-bottom:6px}',
      '.cw-envio{display:grid;gap:8px;margin:6px 0 4px}',
      '.cw-envio .cw-btn{justify-content:flex-start;min-height:46px;font-size:14px}',
      '@media (prefers-reduced-motion:reduce){.cw-sk{animation:none}}',
    ].join('\n');
    document.head.appendChild(s);
  }

  // ───────────────────────── diálogo propio ─────────────────────────
  // Reemplaza confirm/prompt/alert del navegador (feos y con la dirección del sitio arriba).
  // dialogo({ titulo, texto, html, campo:{ etiqueta, placeholder, obligatorio }, ok, cancelar, peligro, soloOk })
  //   → Promise: true | texto escrito (si hay campo) | null (canceló)
  function dialogo(o) {
    css();
    return new Promise(function (resolver) {
      var cont = document.createElement('div');
      cont.className = 'cw-dlg-ov';
      cont.innerHTML = '<div class="cw-dlg" role="alertdialog" aria-modal="true" aria-labelledby="cw-dlg-t">' +
        '<div class="cw-dlg-t" id="cw-dlg-t">' + esc(o.titulo || 'Confirmar') + '</div>' +
        (o.texto ? '<p class="cw-dlg-p">' + esc(o.texto) + '</p>' : '') + (o.html || '') +
        (o.campo ? '<label class="cw-dlg-l">' + esc(o.campo.etiqueta || '') + '<textarea class="cw-in" rows="2" maxlength="300" placeholder="' + esc(o.campo.placeholder || '') + '"></textarea></label>' : '') +
        '<div class="cw-acc" style="justify-content:flex-end">' +
        (o.soloOk ? '' : '<button class="cw-btn" data-d="no">' + esc(o.cancelar || 'Cancelar') + '</button>') +
        '<button class="cw-btn ' + (o.peligro ? 'r' : 'p') + '" data-d="si">' + esc(o.ok || 'Aceptar') + '</button></div></div>';
      document.body.appendChild(cont);
      var area = cont.querySelector('textarea');
      (area || cont.querySelector('[data-d="si"]')).focus();
      var fin = function (v) { document.removeEventListener('keydown', tecla, true); cont.remove(); resolver(v); };
      var tecla = function (e) { if (e.key === 'Escape') { e.stopPropagation(); fin(null); } };
      document.addEventListener('keydown', tecla, true);
      cont.addEventListener('click', function (e) {
        if (e.target === cont) return fin(null);
        var b = e.target.closest('[data-d]'); if (!b) return;
        if (b.getAttribute('data-d') === 'no') return fin(null);
        if (area) {
          var v = area.value.trim();
          if (o.campo.obligatorio && !v) { area.focus(); area.style.borderColor = C.rojo; return; }
          return fin(v);
        }
        fin(true);
      });
    });
  }

  // ───────────────────────── estructura ─────────────────────────
  function construir() {
    if (document.getElementById('cw-ov')) return;
    css();
    var ov = document.createElement('div'); ov.id = 'cw-ov';
    ov.innerHTML = '<div id="cw-panel" role="dialog" aria-modal="true" aria-label="Cotizaciones web">' +
      '<div class="cw-head">' + ico('tienda', 22) + '<h2>Cotizaciones web<small>Lo que piden los clientes desde la tienda en línea</small></h2>' +
      '<button class="cw-x" id="cw-cerrar" title="Cerrar" aria-label="Cerrar">' + ico('cerrar', 18) + '</button></div>' +
      '<div class="cw-tabs" role="tablist" id="cw-tabs"></div>' +
      '<div class="cw-bar"><div class="cw-search">' + ico('buscar') + '<input id="cw-busca" maxlength="80" placeholder="Buscar por cliente, empresa, folio o SKU" aria-label="Buscar"></div>' +
      '<select class="cw-sel" id="cw-orden" title="Orden de la lista" aria-label="Orden"><option value="az">A → Z (cliente)</option><option value="za">Z → A (cliente)</option><option value="rec">Más recientes</option></select></div>' +
      '<div class="cw-chips" id="cw-chips"></div><div id="cw-errbox"></div>' +
      '<div class="cw-body" id="cw-body"></div><div class="cw-pag" id="cw-pag"></div></div>';
    document.body.appendChild(ov);
    var m = document.createElement('div'); m.id = 'cw-modal'; m.innerHTML = '<div class="cw-mbox" role="dialog" aria-modal="true" id="cw-mbox"></div>';
    document.body.appendChild(m);

    ov.addEventListener('click', function (e) { if (e.target === ov) cerrar(); });
    document.getElementById('cw-cerrar').onclick = cerrar;
    document.getElementById('cw-busca').oninput = function (e) { E.busca = e.target.value; E.pagina = 1; pintar(); };
    document.getElementById('cw-orden').onchange = function (e) { E.orden = e.target.value; pintar(); };
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (document.getElementById('cw-modal').classList.contains('show')) cerrarModal();
      else if (ov.classList.contains('show')) cerrar();
    });
    ov.addEventListener('click', manejarClic);
    ov.addEventListener('change', function (e) {
      var sel = e.target.closest('[data-cartera]'); if (!sel) return;
      var correo = sel.getAttribute('data-cartera');
      sb().then(function (c) { return c.from('tienda_staff').update({ nombre_cartera: sel.value || null, actualizado_por: yo() }).eq('correo', correo); })
        .then(function (r) { if (r.error) throw r.error; toast('Guardado: ' + (sel.value || 'sin cartera') + '.'); var s = E.datos.eq.find(function (x) { return x.correo === correo; }); if (s) s.nombre_cartera = sel.value || null; })
        .catch(function (er) { toast(errorLegible(er), true); });
    });
    m.addEventListener('click', function (e) { if (e.target === m) cerrarModal(); });
  }
  function cerrar() { document.getElementById('cw-ov').classList.remove('show'); }
  function cerrarModal() { document.getElementById('cw-modal').classList.remove('show'); }

  // ───────────────────────── datos ─────────────────────────
  function cargar() {
    E.cargando = true; E.error = ''; pintar();
    return sb().then(function (c) {
      return Promise.all([
        c.from('tienda_solicitudes').select('*').order('creada_en', { ascending: false }).limit(1000),
        c.from('tienda_cotizaciones').select('*').order('creada_en', { ascending: false }).limit(1000),
        c.from('tienda_pagos').select('*').order('creado_en', { ascending: false }).limit(1000),
        c.from('tienda_staff').select('*').order('nombre'),
      ]);
    }).then(function (r) {
      r.forEach(function (x) { if (x.error) throw x.error; });
      E.datos.sol = r[0].data || []; E.datos.cot = r[1].data || []; E.datos.pag = r[2].data || []; E.datos.eq = r[3].data || [];
      var me = E.datos.eq.find(function (s) { return s.correo === yo() && s.activo; });
      E.soyAdmin = !!(me && me.rol === 'admin');
    }).catch(function (e) { E.error = errorLegible(e); })
      .then(function () { E.cargando = false; pintar(); contador(); });
  }

  function suscribir() {
    if (E.canal) return;
    sb().then(function (c) {
      var t = null, refrescar = function () { clearTimeout(t); t = setTimeout(function () { if (document.getElementById('cw-ov') && document.getElementById('cw-ov').classList.contains('show')) cargar(); else contador(true); }, 600); };
      E.canal = c.channel('tc-tienda-web')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tienda_solicitudes' }, refrescar)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tienda_pagos' }, refrescar)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'tienda_cotizaciones' }, refrescar)
        .subscribe();
    }).catch(function () {});
  }

  /** Burbuja con pendientes en el botón de la barra de Ventas */
  function contador(consultar) {
    var pintarN = function (n) {
      var b = document.getElementById('vsi-cotweb'); if (!b) return;
      var s = b.querySelector('.cw-bub');
      if (!n) { if (s) s.remove(); return; }
      if (!s) { s = document.createElement('span'); s.className = 'cw-bub'; s.style.cssText = 'position:absolute;top:2px;right:2px;min-width:17px;height:17px;border-radius:9px;background:' + C.rojo + ';color:#fff;font-size:10px;font-weight:800;display:grid;place-items:center;padding:0 4px'; b.style.position = 'relative'; b.appendChild(s); }
      s.textContent = n > 99 ? '99+' : String(n);
      b.title = 'Cotizaciones web · ' + n + ' pendiente(s) por atender';
    };
    if (!consultar) {
      pintarN(E.datos.sol.filter(function (x) { return x.estado === 'nueva'; }).length + E.datos.pag.filter(function (x) { return x.estado === 'por_verificar' || x.estado === 'preorden'; }).length);
      return;
    }
    sb().then(function (c) {
      return Promise.all([
        c.from('tienda_solicitudes').select('id', { count: 'exact', head: true }).eq('estado', 'nueva'),
        c.from('tienda_pagos').select('id', { count: 'exact', head: true }).in('estado', ['por_verificar', 'preorden']),
      ]);
    }).then(function (r) { pintarN((r[0].count || 0) + (r[1].count || 0)); }).catch(function () {});
  }

  // ───────────────────────── pintar ─────────────────────────
  function tabs() {
    var nSol = E.datos.sol.filter(function (x) { return x.estado === 'nueva'; }).length;
    var nPag = E.datos.pag.filter(function (x) { return x.estado === 'por_verificar' || x.estado === 'preorden'; }).length;
    var lista = [['sol', 'Solicitudes', nSol], ['cot', 'Cotizaciones', 0], ['pag', 'Pagos', nPag]];
    if (E.soyAdmin) lista.push(['eq', 'Equipo', 0]);
    document.getElementById('cw-tabs').innerHTML = lista.map(function (t) {
      return '<button class="cw-tab' + (E.tab === t[0] ? ' on' : '') + '" role="tab" aria-selected="' + (E.tab === t[0]) + '" data-tab="' + t[0] + '">' + esc(t[1]) + (t[2] ? '<span class="cw-n" title="Pendientes">' + t[2] + '</span>' : '') + '</button>';
    }).join('');
  }

  function chips() {
    var box = document.getElementById('cw-chips');
    if (E.tab === 'eq') { box.innerHTML = ''; return; }
    var est = ESTADOS[E.tab], lista = E.datos[E.tab];
    var html = '<button class="cw-chip' + (!E.filtro ? ' on' : '') + '" data-filtro="">Todas · ' + lista.length + '</button>';
    if (E.tab === 'sol') {
      var sd = lista.filter(function (x) { return !x.dueno && x.estado !== 'descartada'; }).length;
      if (sd) html += '<button class="cw-chip' + (E.filtro === '__sin' ? ' on' : '') + '" data-filtro="__sin" title="Clientes nuevos que nadie ha tomado">Sin dueño · ' + sd + '</button>';
      var mias = lista.filter(function (x) { return x.dueno === yo(); }).length;
      if (mias && E.soyAdmin) html += '<button class="cw-chip' + (E.filtro === '__mias' ? ' on' : '') + '" data-filtro="__mias">Mías · ' + mias + '</button>';
    }
    Object.keys(est).forEach(function (k) {
      var n = lista.filter(function (x) { return x.estado === k; }).length;
      if (n) html += '<button class="cw-chip' + (E.filtro === k ? ' on' : '') + '" data-filtro="' + k + '">' + esc(est[k][0]) + ' · ' + n + '</button>';
    });
    box.innerHTML = html;
  }

  function nombreClave(x) { return E.tab === 'sol' ? (x.empresa + ' ' + x.nombre) : E.tab === 'cot' ? (x.cliente_empresa + ' ' + x.cliente_nombre) : E.tab === 'pag' ? (empresaDePago(x) + ' ' + x.folio) : x.nombre; }
  function empresaDePago(p) { var c = E.datos.cot.find(function (x) { return x.id === p.cotizacion_id; }); return c ? c.cliente_empresa : ''; }
  function fechaClave(x) { return x.creada_en || x.creado_en || ''; }

  function filtrados() {
    var q = norm(E.busca.trim());
    var lista = E.datos[E.tab].filter(function (x) {
      if (E.filtro === '__sin') { if (x.dueno || x.estado === 'descartada') return false; }
      else if (E.filtro === '__mias') { if (x.dueno !== yo()) return false; }
      else if (E.filtro && x.estado !== E.filtro) return false;
      if (!q) return true;
      return norm(JSON.stringify([x.folio, x.nombre, x.empresa, x.correo, x.cliente_nombre, x.cliente_empresa, x.cliente_correo, x.referencia, x.partidas, empresaDePago(x)])).indexOf(q) >= 0;
    });
    lista.sort(function (a, b) {
      if (E.orden === 'rec') return fechaClave(b) < fechaClave(a) ? -1 : 1;
      var r = alfa(nombreClave(a), nombreClave(b));
      return E.orden === 'za' ? -r : r;
    });
    return lista;
  }

  function pintar() {
    if (!document.getElementById('cw-ov')) return;
    tabs(); chips();
    document.getElementById('cw-errbox').innerHTML = E.error ? '<div class="cw-err">' + esc(E.error) + '</div>' : '';
    var body = document.getElementById('cw-body'), pag = document.getElementById('cw-pag');
    if (E.cargando) { body.innerHTML = '<div class="cw-sk"></div><div class="cw-sk"></div><div class="cw-sk"></div><div class="cw-sk"></div>'; pag.innerHTML = ''; return; }
    if (E.tab === 'eq') { body.innerHTML = vistaEquipo(); pag.innerHTML = ''; return; }
    var lista = filtrados(), total = lista.length, paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
    if (E.pagina > paginas) E.pagina = paginas;
    var vista = lista.slice((E.pagina - 1) * POR_PAGINA, E.pagina * POR_PAGINA);
    if (!total) {
      var msg = E.busca || E.filtro ? 'No hay resultados con esa búsqueda o filtro.' : { sol: 'Todavía no llegan solicitudes desde la tienda. Cuando un cliente pida cotización aparecerá aquí y te llegará un aviso.', cot: 'Aún no hay cotizaciones. Abre una solicitud y presiona “Cotizar”.', pag: 'Aún no hay pagos ni pre-órdenes.' }[E.tab];
      body.innerHTML = '<div class="cw-empty">' + ico('vacio', 48) + '<p>' + esc(msg) + '</p>' + (E.tab === 'cot' ? '<button class="cw-btn p" data-acc="nueva-cot">' + ico('mas') + 'Cotización sin solicitud</button>' : '') + '</div>';
      pag.innerHTML = ''; return;
    }
    var fn = { sol: filaSol, cot: filaCot, pag: filaPag }[E.tab];
    body.innerHTML = (E.tab === 'cot' ? '<div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button class="cw-btn p" data-acc="nueva-cot" title="Crear una cotización para un cliente que pidió por teléfono o WhatsApp">' + ico('mas') + 'Cotización sin solicitud</button></div>' : '') + vista.map(fn).join('');
    pag.innerHTML = '<span>' + ((E.pagina - 1) * POR_PAGINA + 1) + '–' + Math.min(E.pagina * POR_PAGINA, total) + ' de ' + total + '</span><span>' +
      '<button class="cw-btn" data-pag="-1" ' + (E.pagina <= 1 ? 'disabled' : '') + ' title="Página anterior">Anterior</button> ' +
      '<button class="cw-btn" data-pag="1" ' + (E.pagina >= paginas ? 'disabled' : '') + ' title="Página siguiente">Siguiente</button></span>';
  }

  function tablaPartidas(ps, conPrecio) {
    return '<table class="cw-tbl st"><thead><tr><th>Producto</th><th>SKU</th><th>Cant.</th>' + (conPrecio ? '<th>P. unitario</th><th>Importe</th>' : '') + '</tr></thead><tbody>' +
      (ps || []).map(function (p) {
        return '<tr><td>' + esc(p.nombre || '—') + '</td><td>' + esc(p.sku) + '</td><td>' + esc(p.cantidad) + '</td>' + (conPrecio ? '<td>' + dinero(p.precio_unitario) + '</td><td>' + dinero(p.importe) + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table>';
  }

  function filaSol(s) {
    var ab = E.abierto[s.id];
    var resumen = (s.partidas || []).length + ' producto(s) · C.P. ' + s.cp;
    var h = '<div class="cw-card"><div class="cw-row" data-abrir="' + s.id + '" title="Ver detalle"><div><div class="cw-t">' + esc(s.empresa) + ' · ' + esc(s.nombre) + '</div>' +
      '<div class="cw-s">' + esc(s.folio) + ' · ' + fecha(s.creada_en) + ' · ' + esc(resumen) + '</div></div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">' +
      (s.dueno ? '<span class="cw-badge" style="--c:' + C.navy + '" title="Dueño del cliente">' + esc(s.dueno === yo() ? 'Mío' : nombreDe(s.dueno)) + '</span>' : '<span class="cw-badge" style="--c:#7C3AED" title="Cliente nuevo: el primero que la tome se queda con él">Sin dueño</span>') +
      badge('sol', s.estado) + '</div></div>';
    if (ab) {
      var cot = E.datos.cot.find(function (c) { return c.solicitud_id === s.id; });
      var mia = s.dueno === yo(), puede = mia || E.soyAdmin;
      h += '<div class="cw-det"><div class="cw-grid"><div><b>Correo</b>' + esc(s.correo) + '</div><div><b>Teléfono</b>' + esc(s.telefono) + '</div><div><b>C.P. de entrega</b>' + esc(s.cp) + '</div>' +
        '<div><b>Vendedor</b>' + (s.dueno ? esc(nombreDe(s.dueno)) + (s.dueno_origen ? ' <span class="cw-s">(' + esc(ORIGEN[s.dueno_origen] || s.dueno_origen) + ')</span>' : '') : 'Sin dueño todavía') + '</div>' +
        (s.cliente_cartera ? '<div><b>En la cartera como</b>' + esc(s.cliente_cartera) + '</div>' : '') +
        (s.asesor_indicado ? '<div><b>Asesor que escribió el cliente</b>' + esc(s.asesor_indicado) + '</div>' : '') + '</div>' +
        tablaPartidas(s.partidas, false) + (s.notas ? '<div class="cw-help"><b>Comentarios del cliente:</b> ' + esc(s.notas) + '</div>' : '') +
        '<div class="cw-acc">' +
        (!s.dueno && s.estado !== 'descartada' ? '<button class="cw-btn p" data-acc="tomar" data-id="' + s.id + '" title="Te quedas con este cliente: sus siguientes solicitudes te llegarán a ti">' + ico('mano') + 'Yo la atiendo (me quedo con el cliente)</button>' : '') +
        (mia && s.estado === 'nueva' ? '<button class="cw-btn p" data-acc="tomar" data-id="' + s.id + '" title="Marcarla como en atención">' + ico('mano') + 'Empezar a atender</button>' : '') +
        (puede ? (cot ? '<button class="cw-btn" data-acc="ver-cot" data-id="' + cot.id + '" title="Abrir la cotización de esta solicitud">' + ico('flecha') + 'Ver cotización ' + esc(cot.folio || '(borrador)') + '</button>'
          : (s.estado !== 'descartada' && s.dueno ? '<button class="cw-btn r" data-acc="cotizar" data-id="' + s.id + '" title="Poner precios y generar el folio">' + ico('lapiz') + 'Cotizar</button>' : '')) : '') +
        (puede && s.dueno && wa(s.telefono) ? '<a class="cw-btn w" target="_blank" rel="noopener" title="Escribirle al cliente por WhatsApp" href="https://wa.me/' + wa(s.telefono) + '?text=' + encodeURIComponent('Hola ' + s.nombre + ', te escribe TecnoControl sobre tu solicitud ' + s.folio + '.') + '">' + ico('wa') + 'WhatsApp</a>' : '') +
        (E.soyAdmin && s.estado !== 'descartada' ? '<button class="cw-btn" data-acc="reasignar" data-id="' + s.id + '" title="Pasar este cliente a otro vendedor">' + ico('pasar') + (s.dueno ? 'Reasignar' : 'Asignar a…') + '</button>' : '') +
        (puede && s.dueno && s.estado !== 'descartada' && s.estado !== 'cotizada' ? '<button class="cw-btn" data-acc="descartar" data-id="' + s.id + '" title="No procede (duplicada, spam, no se surte)">' + ico('descartar') + 'Descartar</button>' : '') +
        '</div></div>';
    }
    return h + '</div>';
  }

  function filaCot(c) {
    var ab = E.abierto[c.id];
    var h = '<div class="cw-card"><div class="cw-row" data-abrir="' + c.id + '" title="Ver detalle"><div><div class="cw-t">' + esc(c.folio || 'Borrador') + ' · ' + esc(c.cliente_empresa) + '</div>' +
      '<div class="cw-s">' + dinero(c.total) + ' · vence ' + fechaCorta(c.vigencia) + (c.enviada_en ? ' · enviada ' + fecha(c.enviada_en) : ' · sin enviar') + '</div></div><div>' + badge('cot', c.estado) + '</div></div>';
    if (ab) {
      h += '<div class="cw-det"><div class="cw-grid"><div><b>Cliente</b>' + esc(c.cliente_nombre) + '</div><div><b>Correo</b>' + esc(c.cliente_correo) + '</div><div><b>Teléfono</b>' + esc(c.cliente_telefono || '—') + '</div><div><b>Vendedor</b>' + esc(nombreDe(c.dueno || c.creada_por)) + (c.aprobada_por && c.aprobada_por !== c.dueno ? ' · aprobó ' + esc(nombreDe(c.aprobada_por)) : '') + '</div></div>' +
        tablaPartidas(c.partidas, true) +
        '<div class="cw-tot"><span>Flete</span><span>' + dinero(c.flete) + '</span><span>Subtotal</span><span>' + dinero(c.subtotal) + '</span><span>IVA 16%</span><span>' + dinero(c.iva) + '</span><span class="g">Total</span><span class="g">' + dinero(c.total) + '</span></div>' +
        (c.notas_internas ? '<div class="cw-help"><b>Notas internas:</b> ' + esc(c.notas_internas) + '</div>' : '') +
        '<div class="cw-acc">' + accionesCot(c) + '</div></div>';
    }
    return h + '</div>';
  }

  function accionesCot(c) {
    var h = '';
    if (c.estado === 'borrador' || c.estado === 'aprobada') h += '<button class="cw-btn" data-acc="editar" data-id="' + c.id + '" title="Cambiar precios o datos">' + ico('lapiz') + 'Editar</button>';
    if (c.estado === 'aprobada') {
      h += '<button class="cw-btn p" data-acc="enviar-cliente" data-id="' + c.id + '" title="WhatsApp, correo o copiar el mensaje con el folio">' + ico('correo') + 'Enviar al cliente</button>';
      if (wa(c.cliente_telefono)) h += '<a class="cw-btn w" target="_blank" rel="noopener" title="Mandar el folio por WhatsApp" href="https://wa.me/' + wa(c.cliente_telefono) + '?text=' + encodeURIComponent(mensajeCliente(c)) + '">' + ico('wa') + 'WhatsApp</a>';
      h += '<button class="cw-btn" data-acc="copiar" data-id="' + c.id + '" title="Copiar el mensaje para pegarlo donde quieras">' + ico('copiar') + 'Copiar mensaje</button>';
    }
    if (c.estado === 'borrador' || c.estado === 'aprobada' || c.estado === 'vencida') h += '<button class="cw-btn" data-acc="cancelar" data-id="' + c.id + '" title="Cancelar (no se borra, queda en el historial)">' + ico('descartar') + 'Cancelar</button>';
    return h;
  }

  function mensajeCliente(c) {
    return 'Hola ' + c.cliente_nombre + ', te compartimos tu cotización de TecnoControl.\n' +
      'Folio: ' + c.folio + '\nTotal: ' + dinero(c.total) + ' (IVA incluido)\nVigencia: ' + fechaCorta(c.vigencia) + '\n\n' +
      'Puedes pagar en línea aquí: ' + TIENDA_URL + '\nElige “Pagar folio” y escribe tu folio y este correo: ' + c.cliente_correo;
  }

  function filaPag(p) {
    var porConfirmar = p.estado === 'por_verificar' || p.estado === 'preorden';
    return '<div class="cw-card"><div class="cw-row" style="cursor:default"><div><div class="cw-t">' + esc(p.folio) + ' · ' + esc(empresaDePago(p)) + ' · ' + dinero(p.monto) + '</div>' +
      '<div class="cw-s">' + esc(METODO[p.metodo] || p.metodo) + ' · ref. ' + esc(p.referencia) + ' · ' + fecha(p.creado_en) + (p.confirmado_por ? ' · confirmó ' + esc(nombreDe(p.confirmado_por)) : '') + '</div>' +
      (porConfirmar ? '<div class="cw-acc"><button class="cw-btn p" data-acc="confirmar-pago" data-id="' + p.id + '" title="Solo cuando el dinero ya esté en la cuenta del banco">' + ico('ok') + 'Confirmar que ya se recibió el pago</button></div>' : '') +
      '</div><div>' + badge('pag', p.estado) + '</div></div></div>';
  }

  function vistaEquipo() {
    var eq = E.datos.eq.slice().sort(function (a, b) { return alfa(a.nombre, b.nombre); });
    var q = norm(E.busca.trim());
    if (q) eq = eq.filter(function (s) { return norm(s.nombre + ' ' + s.correo).indexOf(q) >= 0; });
    var sw = function (s, campo, txt) { return '<label title="' + esc(txt) + '" style="display:inline-flex;gap:4px;align-items:center;font-size:13px;margin-right:10px"><input type="checkbox" data-sw="' + campo + '" data-correo="' + esc(s.correo) + '"' + (s[campo] ? ' checked' : '') + '> ' + esc(txt) + '</label>'; };
    return '<div class="cw-help">Aquí decides quién atiende la tienda y por dónde le llega cada aviso. Solo las personas de esta lista pueden ver Cotizaciones web. El WhatsApp va a 10 dígitos (se le agrega 52 solo).<br><b>“Su nombre en la cartera de Ventas”</b> debe ser el mismo que aparece en “Vendedor asignado” de los clientes: así cada solicitud le llega sola a su vendedor.</div>' +
      '<div class="cw-card" style="padding:14px"><div class="cw-f">' +
      '<div><label for="cw-eq-nombre">Nombre completo</label><input class="cw-in" id="cw-eq-nombre" maxlength="80" placeholder="Nombre Apellido Apellido"></div>' +
      '<div><label for="cw-eq-correo">Correo con el que entra al portal</label><input class="cw-in" id="cw-eq-correo" maxlength="120" type="email"></div>' +
      '<div><label for="cw-eq-wa">WhatsApp (opcional)</label><input class="cw-in" id="cw-eq-wa" inputmode="numeric" maxlength="12" placeholder="6141234567"></div>' +
      '<div><label for="cw-eq-rol">Rol</label><select class="cw-in" id="cw-eq-rol"><option value="vendedor">Vendedor</option><option value="admin">Administrador</option></select></div>' +
      '<div><label for="cw-eq-cartera">Su nombre en la cartera de Ventas</label><select class="cw-in" id="cw-eq-cartera">' + opcionesCartera('') + '</select></div>' +
      '</div><div class="cw-acc"><button class="cw-btn p" data-acc="alta-eq">' + ico('mas') + 'Dar de alta</button>' +
      '<button class="cw-btn" data-acc="probar" title="Manda un aviso de prueba a todo el equipo por portal, correo y WhatsApp">' + ico('campana') + 'Probar avisos</button></div></div>' +
      (eq.length ? eq.map(function (s) {
        return '<div class="cw-card" style="padding:12px 14px"><div class="cw-t">' + esc(s.nombre) + ' <span class="cw-s">· ' + esc(s.correo) + ' · ' + (s.rol === 'admin' ? 'Administrador' : 'Vendedor') + (s.whatsapp ? ' · WhatsApp ' + esc(s.whatsapp.slice(2)) : '') + '</span></div>' +
          '<div style="margin-top:8px">' + sw(s, 'recibe_portal', 'Aviso en portal') + sw(s, 'recibe_correo', 'Correo') + sw(s, 'recibe_whatsapp', 'WhatsApp') + sw(s, 'activo', 'Activo') + '</div>' +
          '<div class="cw-f" style="margin-top:8px">' +
          '<div><label style="font-size:12px;font-weight:700;color:' + C.gris + '">Nombre en la cartera de Ventas</label><select class="cw-in" data-cartera="' + esc(s.correo) + '" title="Debe coincidir con “Vendedor asignado” de sus clientes">' + opcionesCartera(s.nombre_cartera || '') + '</select></div>' +
          '<div><label style="font-size:12px;font-weight:700;color:' + C.gris + '">WhatsApp (10 dígitos)</label><input class="cw-in" inputmode="numeric" maxlength="12" data-eq-wa="' + esc(s.correo) + '" value="' + esc(s.whatsapp ? s.whatsapp.slice(2) : '') + '" placeholder="6141234567"></div>' +
          '<div><label style="font-size:12px;font-weight:700;color:' + C.gris + '">Rol</label><select class="cw-in" data-eq-rol="' + esc(s.correo) + '"' + (s.correo === yo() ? ' disabled title="No puedes quitarte tu propio rol de administrador"' : '') + '><option value="vendedor"' + (s.rol !== 'admin' ? ' selected' : '') + '>Vendedor</option><option value="admin"' + (s.rol === 'admin' ? ' selected' : '') + '>Administrador</option></select></div>' +
          '</div><div class="cw-acc"><button class="cw-btn p" data-acc="editar-eq" data-correo="' + esc(s.correo) + '" title="Guardar WhatsApp y rol">' + ico('ok') + 'Guardar cambios</button></div></div>';
      }).join('') : '<div class="cw-empty">' + ico('vacio', 40) + '<p>Sin personas con esa búsqueda.</p></div>');
  }

  /** Nombres de "Vendedor asignado" del formulario de clientes de Ventas (index.html, #cl-vendedor) */
  function opcionesCartera(actual) {
    var sel = document.getElementById('cl-vendedor'), vals = [];
    if (sel) Array.prototype.forEach.call(sel.options, function (o) { if (o.value) vals.push([o.value, o.textContent]); });
    if (actual && !vals.some(function (v) { return v[0] === actual; })) vals.push([actual, actual]);
    vals.sort(function (a, b) { return alfa(a[1], b[1]); });
    return '<option value="">Sin cartera (solo clientes nuevos)</option>' + vals.map(function (v) { return '<option value="' + esc(v[0]) + '"' + (v[0] === actual ? ' selected' : '') + '>' + esc(v[1]) + '</option>'; }).join('');
  }

  function nombreDe(correo) {
    var c = String(correo || '').toLowerCase();
    var s = E.datos.eq.find(function (x) { return x.correo === c; });
    if (s) return s.nombre;
    if (typeof window.nombreUsuario === 'function') { try { return window.nombreUsuario(c); } catch (e) {} }
    return c.split('@')[0] || '—';
  }

  // ───────────────────────── acciones ─────────────────────────
  function manejarClic(e) {
    var t = e.target.closest('[data-tab],[data-filtro],[data-abrir],[data-acc],[data-pag]');
    if (!t) {
      var sw = e.target.closest('[data-sw]'); if (sw) cambiarSwitch(sw);
      return;
    }
    if (t.hasAttribute('data-tab')) { E.tab = t.getAttribute('data-tab'); E.filtro = ''; E.pagina = 1; E.busca = ''; document.getElementById('cw-busca').value = ''; pintar(); return; }
    if (t.hasAttribute('data-filtro')) { E.filtro = t.getAttribute('data-filtro'); E.pagina = 1; pintar(); return; }
    if (t.hasAttribute('data-pag')) { E.pagina += Number(t.getAttribute('data-pag')); pintar(); document.getElementById('cw-body').scrollTop = 0; return; }
    if (t.hasAttribute('data-abrir')) { var id = t.getAttribute('data-abrir'); E.abierto[id] = !E.abierto[id]; pintar(); return; }
    var acc = t.getAttribute('data-acc'), idA = t.getAttribute('data-id');
    var acciones = {
      tomar: function () { rpc('tienda_tomar_solicitud', { p_id: idA }, 'Listo: el cliente quedó a tu nombre. Sus siguientes solicitudes te llegarán a ti.'); },
      reasignar: function () { reasignar(idA); },
      descartar: function () {
        dialogo({ titulo: 'Descartar solicitud', texto: 'La solicitud no se borra: queda en el historial como descartada.', campo: { etiqueta: '¿Por qué se descarta?', placeholder: 'Ej. duplicada, no se surte, spam…', obligatorio: true }, ok: 'Descartar', peligro: true })
          .then(function (m) { if (m) actualizarSol(idA, { estado: 'descartada', notas_internas: String(m).slice(0, 500) }, 'Solicitud descartada.'); });
      },
      cotizar: function () { editor(null, E.datos.sol.find(function (s) { return s.id === idA; })); },
      'nueva-cot': function () { editor(null, null); },
      'ver-cot': function () { E.tab = 'cot'; E.filtro = ''; E.abierto[idA] = true; E.busca = ''; document.getElementById('cw-busca').value = ''; pintar(); },
      editar: function () { editor(E.datos.cot.find(function (c) { return c.id === idA; }), null); },
      'enviar-correo': function () { enviarCorreo(idA, t); },
      'enviar-cliente': function () { enviarAlCliente(E.datos.cot.find(function (x) { return x.id === idA; })); },
      copiar: function () { var c = E.datos.cot.find(function (x) { return x.id === idA; }); copiar(mensajeCliente(c)); },
      cancelar: function () {
        dialogo({ titulo: 'Cancelar cotización', texto: 'El cliente ya no podrá pagar con este folio. No se borra: queda en el historial.', campo: { etiqueta: 'Motivo de la cancelación', obligatorio: true }, ok: 'Cancelar cotización', cancelar: 'Regresar', peligro: true })
          .then(function (m) { if (m) rpc('tienda_cancelar_cotizacion', { p_id: idA, p_motivo: m }, 'Cotización cancelada.'); });
      },
      'confirmar-pago': function () {
        var pg = E.datos.pag.find(function (x) { return x.id === idA; }) || {};
        dialogo({ titulo: 'Confirmar pago recibido', texto: 'Folio ' + (pg.folio || '') + ' · ' + dinero(pg.monto) + '\n\nConfírmalo solo si ya revisaste en el banco que el dinero está en la cuenta. El folio quedará como PAGADO.', ok: 'Sí, ya está en la cuenta' })
          .then(function (ok) { if (ok) rpc('tienda_confirmar_pago', { p_id: idA }, 'Pago confirmado.'); });
      },
      'alta-eq': altaEquipo,
      'editar-eq': function () { editarEquipo(t.getAttribute('data-correo'), t); },
      probar: function () { t.disabled = true; funcion({ accion: 'probar_avisos' }).then(function (r) { dialogo({ titulo: 'Resultado de la prueba', texto: Object.keys(r.resultados || {}).map(function (k) { return k + ': ' + r.resultados[k]; }).join('\n'), soloOk: true }); }).catch(function (er) { toast(errorLegible(er), true); }).then(function () { t.disabled = false; }); },
    };
    if (acciones[acc]) acciones[acc]();
  }

  function actualizarSol(id, cambios, ok) {
    sb().then(function (c) { return c.from('tienda_solicitudes').update(cambios).eq('id', id); })
      .then(function (r) { if (r.error) throw r.error; toast(ok); return cargar(); })
      .catch(function (e) { toast(errorLegible(e), true); });
  }
  function reasignar(id) {
    var s = E.datos.sol.find(function (x) { return x.id === id; });
    var gente = E.datos.eq.filter(function (x) { return x.activo; }).sort(function (a, b) { return alfa(a.nombre, b.nombre); });
    var box = document.getElementById('cw-mbox');
    box.innerHTML = '<div class="cw-head"><h2>' + (s.dueno ? 'Reasignar cliente' : 'Asignar cliente') + '<small>' + esc(s.empresa + ' · ' + s.folio) + '</small></h2><button class="cw-x" data-m="cerrar" title="Cerrar">' + ico('cerrar', 18) + '</button></div>' +
      '<div class="cw-mbody"><div class="cw-help">El vendedor que elijas se queda con este cliente: ve la solicitud, su cotización y sus próximas solicitudes. Queda registrado en el historial.</div>' +
      '<label for="cw-r-sel" style="font-size:12px;font-weight:700;color:' + C.gris + '">Vendedor</label><select id="cw-r-sel" class="cw-in">' +
      gente.map(function (g) { return '<option value="' + esc(g.correo) + '"' + (g.correo === s.dueno ? ' selected' : '') + '>' + esc(g.nombre) + (g.nombre_cartera ? ' · ' + esc(g.nombre_cartera) : '') + '</option>'; }).join('') +
      '</select><div class="cw-acc" style="justify-content:flex-end"><button class="cw-btn" data-m="cerrar">Cancelar</button><button class="cw-btn p" data-m="ok">' + ico('pasar') + 'Guardar</button></div></div>';
    box.oninput = null;
    box.onclick = function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return;
      if (b.getAttribute('data-m') === 'cerrar') return cerrarModal();
      var dest = document.getElementById('cw-r-sel').value;
      cerrarModal();
      rpc('tienda_reasignar_solicitud', { p_id: id, p_correo: dest }, 'Cliente asignado a ' + nombreDe(dest) + '.');
    };
    document.getElementById('cw-modal').classList.add('show');
  }
  function rpc(nombre, args, ok) {
    return sb().then(function (c) { return c.rpc(nombre, args); })
      .then(function (r) { if (r.error) throw r.error; toast(ok); return cargar(); })
      .catch(function (e) { toast(errorLegible(e), true); });
  }
  function copiar(txt) {
    var manual = function () { dialogo({ titulo: 'Copia el mensaje', html: '<textarea class="cw-in" rows="7" readonly>' + esc(txt) + '</textarea>', soloOk: true, ok: 'Listo' }); };
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast('Mensaje copiado. Pégalo donde quieras.'); }, manual);
    else manual();
  }
  function enviarCorreo(id, btn) {
    var c = E.datos.cot.find(function (x) { return x.id === id; });
    if (!c) return;
    if (btn) btn.disabled = true;
    return funcion({ accion: 'enviar_cotizacion', cotizacion_id: id }).then(function () { toast('Cotización enviada a ' + c.cliente_correo); return cargar(); })
      .catch(function (e) { toast(errorLegible(e), true); if (btn) btn.disabled = false; });
  }

  /** Ventana "Enviar al cliente": WhatsApp, correo o copiar el mensaje. Se abre sola al aprobar un folio. */
  function enviarAlCliente(c) {
    if (!c || !c.folio) return;
    var tel = wa(c.cliente_telefono);
    var html = '<div class="cw-help" style="margin:0 0 10px"><b>' + esc(c.folio) + '</b> · ' + esc(c.cliente_empresa) + '<br>Total ' + dinero(c.total) + ' · vence ' + fechaCorta(c.vigencia) + '</div><div class="cw-envio">' +
      (tel ? '<a class="cw-btn w" target="_blank" rel="noopener" data-env="wa" href="https://wa.me/' + tel + '?text=' + encodeURIComponent(mensajeCliente(c)) + '">' + ico('wa', 18) + 'Enviar por WhatsApp a ' + esc(c.cliente_telefono) + '</a>' : '<div class="cw-s">El cliente no tiene teléfono registrado para WhatsApp.</div>') +
      '<button class="cw-btn" data-env="correo">' + ico('correo', 18) + 'Enviar por correo a ' + esc(c.cliente_correo) + '</button>' +
      '<button class="cw-btn" data-env="copiar">' + ico('copiar', 18) + 'Copiar el mensaje</button></div>';
    var cont;
    dialogo({ titulo: 'Enviar el folio al cliente', texto: 'Con este folio y su correo, el cliente paga o aparta en la tienda en línea.', html: html, soloOk: true, ok: 'Cerrar' });
    cont = document.querySelector('.cw-dlg-ov:last-child');
    if (!cont) return;
    cont.addEventListener('click', function (e) {
      var b = e.target.closest('[data-env]'); if (!b) return;
      var k = b.getAttribute('data-env');
      if (k === 'copiar') copiar(mensajeCliente(c));
      else if (k === 'correo') enviarCorreo(c.id, b);
      else if (k === 'wa') setTimeout(function () { toast('Se abrió WhatsApp con el mensaje listo. Solo presiona enviar.'); }, 300);
    });
  }
  function cambiarSwitch(inp) {
    var campo = inp.getAttribute('data-sw'), correo = inp.getAttribute('data-correo'), fila = {};
    fila[campo] = inp.checked; fila.actualizado_por = yo();
    if (campo === 'recibe_whatsapp' && inp.checked) {
      var s = E.datos.eq.find(function (x) { return x.correo === correo; });
      if (!s || !s.whatsapp) { inp.checked = false; toast('Primero registra su número de WhatsApp (dale de alta de nuevo con el número).', true); return; }
    }
    sb().then(function (c) { return c.from('tienda_staff').update(fila).eq('correo', correo); })
      .then(function (r) { if (r.error) throw r.error; toast('Guardado.'); var s = E.datos.eq.find(function (x) { return x.correo === correo; }); if (s) s[campo] = inp.checked; })
      .catch(function (e) { inp.checked = !inp.checked; toast(errorLegible(e), true); });
  }
  function editarEquipo(correo, btn) {
    var s = E.datos.eq.find(function (x) { return x.correo === correo; }); if (!s) return;
    var q = function (attr) { return Array.prototype.find.call(document.querySelectorAll('[' + attr + ']'), function (el) { return el.getAttribute(attr) === correo; }); };
    var tel = (q('data-eq-wa') || {}).value || '';
    var rolSel = q('data-eq-rol');
    if (tel.replace(/\D/g, '') && !wa(tel)) return toast('El WhatsApp debe tener 10 dígitos.', true);
    var nuevoWa = wa(tel) || null;
    var fila = { whatsapp: nuevoWa, actualizado_por: yo() };
    if (!nuevoWa) fila.recibe_whatsapp = false;
    else if (!s.whatsapp) fila.recibe_whatsapp = true;   // primer número registrado: se activan sus avisos por WhatsApp
    if (rolSel && !rolSel.disabled) fila.rol = rolSel.value;
    btn.disabled = true;
    sb().then(function (c) { return c.from('tienda_staff').update(fila).eq('correo', correo); })
      .then(function (r) { if (r.error) throw r.error; toast('Guardado: ' + s.nombre + '.'); return cargar(); })
      .catch(function (e) { toast(errorLegible(e), true); btn.disabled = false; });
  }
  function altaEquipo() {
    var nombre = document.getElementById('cw-eq-nombre').value.trim().replace(/\s+/g, ' ');
    var correo = document.getElementById('cw-eq-correo').value.trim().toLowerCase();
    var tel = document.getElementById('cw-eq-wa').value.replace(/\D/g, '');
    var rol = document.getElementById('cw-eq-rol').value;
    var cartera = document.getElementById('cw-eq-cartera').value || null;
    if (nombre.length < 3) return toast('Escribe el nombre completo.', true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return toast('Correo no válido.', true);
    if (tel && !wa(tel)) return toast('El WhatsApp debe tener 10 dígitos.', true);
    if (E.datos.eq.some(function (x) { return x.correo === correo; })) return toast('Esa persona ya está en el equipo. Cambia sus datos abajo, en su tarjeta, con “Guardar cambios”.', true);
    var fila = { correo: correo, nombre: nombre, rol: rol, nombre_cartera: cartera, whatsapp: wa(tel) || null, recibe_whatsapp: !!wa(tel), activo: true, actualizado_por: yo() };
    sb().then(function (c) { return c.from('tienda_staff').insert(fila); })
      .then(function (r) { if (r.error) throw r.error; toast(nombre + ' ya puede atender la tienda.'); return cargar(); })
      .catch(function (e) { toast(errorLegible(e), true); });
  }

  // ───────────────────────── editor de cotización ─────────────────────────
  function editor(cot, sol) {
    var base = cot || {
      solicitud_id: sol ? sol.id : null,
      cliente_nombre: sol ? sol.nombre : '', cliente_empresa: sol ? sol.empresa : '', cliente_correo: sol ? sol.correo : '',
      cliente_telefono: sol ? sol.telefono : '', cp: sol ? sol.cp : '',
      partidas: sol ? (sol.partidas || []).map(function (p) { return { sku: p.sku, nombre: p.nombre, cantidad: p.cantidad, precio_unitario: '' }; }) : [{ sku: '', nombre: '', cantidad: 1, precio_unitario: '' }],
      flete: 0, vigencia: hoyMas(15), notas_cliente: '', notas_internas: '',
    };
    var box = document.getElementById('cw-mbox');
    box.innerHTML = '<div class="cw-head"><h2>' + (cot ? 'Editar cotización ' + esc(cot.folio || '(borrador)') : 'Nueva cotización') + '<small>Los totales finales los calcula el sistema al guardar</small></h2>' +
      '<button class="cw-x" data-m="cerrar" title="Cerrar">' + ico('cerrar', 18) + '</button></div><div class="cw-mbody">' +
      '<div class="cw-help">1) Revisa los datos del cliente. 2) Escribe el precio unitario <b>sin IVA</b> de cada producto y el flete. 3) “Aprobar y generar folio” crea el folio que el cliente usa para pagar en la página.</div>' +
      '<div class="cw-f">' +
      campo('cw-e-nombre', 'Nombre del cliente', base.cliente_nombre, 80) + campo('cw-e-empresa', 'Empresa / estación', base.cliente_empresa, 120) +
      campo('cw-e-correo', 'Correo del cliente (con él paga)', base.cliente_correo, 120, 'email') + campo('cw-e-tel', 'Teléfono (10 dígitos)', base.cliente_telefono, 10, 'tel') +
      campo('cw-e-cp', 'C.P. de entrega', base.cp, 5) + campo('cw-e-vig', 'Vigencia', base.vigencia, 10, 'date') + '</div>' +
      '<table class="cw-tbl" style="margin-top:14px"><thead><tr><th>SKU</th><th>Producto</th><th style="width:80px">Cant.</th><th style="width:130px">P. unitario sin IVA</th><th style="width:40px"></th></tr></thead><tbody id="cw-e-rows"></tbody></table>' +
      '<button class="cw-btn" data-m="fila">' + ico('mas') + 'Agregar producto</button>' +
      '<div class="cw-f" style="margin-top:12px">' + campo('cw-e-flete', 'Flete sin IVA', base.flete, 12, 'number') + '</div>' +
      '<div class="cw-f" style="margin-top:10px"><div><label for="cw-e-nc">Notas para el cliente (salen en el correo)</label><textarea class="cw-in" id="cw-e-nc" maxlength="1000" rows="2">' + esc(base.notas_cliente || '') + '</textarea></div>' +
      '<div><label for="cw-e-ni">Notas internas (el cliente no las ve)</label><textarea class="cw-in" id="cw-e-ni" maxlength="2000" rows="2">' + esc(base.notas_internas || '') + '</textarea></div></div>' +
      '<div class="cw-tot" id="cw-e-tot"></div>' +
      '<div class="cw-acc" style="justify-content:flex-end"><button class="cw-btn" data-m="cerrar">Cancelar</button><button class="cw-btn" data-m="guardar">Guardar borrador</button><button class="cw-btn r" data-m="aprobar">' + ico('ok') + 'Aprobar y generar folio</button></div></div>';
    var rows = document.getElementById('cw-e-rows');
    var pintarFila = function (p) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td><input class="cw-in" data-k="sku" maxlength="40" value="' + esc(p.sku) + '" aria-label="SKU"></td><td><input class="cw-in" data-k="nombre" maxlength="140" value="' + esc(p.nombre) + '" aria-label="Producto"></td>' +
        '<td><input class="cw-in" data-k="cantidad" type="number" min="1" max="99999" step="1" value="' + esc(p.cantidad) + '" aria-label="Cantidad"></td><td><input class="cw-in" data-k="precio_unitario" type="number" min="0" step="0.01" value="' + esc(p.precio_unitario) + '" aria-label="Precio unitario"></td>' +
        '<td><button class="cw-btn" data-m="quitar" title="Quitar producto" aria-label="Quitar">' + ico('basura') + '</button></td>';
      rows.appendChild(tr);
    };
    (base.partidas || []).forEach(pintarFila);
    var leer = function () {
      var ps = Array.prototype.map.call(rows.querySelectorAll('tr'), function (tr) {
        var g = function (k) { return tr.querySelector('[data-k="' + k + '"]').value; };
        return { sku: g('sku').trim(), nombre: g('nombre').trim(), cantidad: Number(g('cantidad')), precio_unitario: g('precio_unitario') === '' ? NaN : Number(g('precio_unitario')) };
      });
      return {
        solicitud_id: base.solicitud_id || null,
        cliente_nombre: document.getElementById('cw-e-nombre').value.trim(), cliente_empresa: document.getElementById('cw-e-empresa').value.trim(),
        cliente_correo: document.getElementById('cw-e-correo').value.trim().toLowerCase(), cliente_telefono: document.getElementById('cw-e-tel').value.replace(/\D/g, ''),
        cp: document.getElementById('cw-e-cp').value.replace(/\D/g, ''), vigencia: document.getElementById('cw-e-vig').value,
        flete: Number(document.getElementById('cw-e-flete').value || 0), partidas: ps,
        notas_cliente: document.getElementById('cw-e-nc').value, notas_internas: document.getElementById('cw-e-ni').value,
      };
    };
    var totales = function () {
      var d = leer(), sub = d.flete || 0;
      d.partidas.forEach(function (p) { if (p.cantidad > 0 && p.precio_unitario >= 0) sub += Math.round(p.cantidad * Math.round(p.precio_unitario * 100)) / 100; });
      var iva = Math.round(sub * 16) / 100;
      document.getElementById('cw-e-tot').innerHTML = '<span>Subtotal (con flete)</span><span>' + dinero(sub) + '</span><span>IVA 16%</span><span>' + dinero(iva) + '</span><span class="g">Total estimado</span><span class="g">' + dinero(sub + iva) + '</span>';
    };
    box.oninput = totales; totales();
    box.onclick = function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return;
      var m = b.getAttribute('data-m');
      if (m === 'cerrar') cerrarModal();
      else if (m === 'fila') { pintarFila({ sku: '', nombre: '', cantidad: 1, precio_unitario: '' }); }
      else if (m === 'quitar') { if (rows.children.length > 1) { b.closest('tr').remove(); totales(); } }
      else if (m === 'guardar' || m === 'aprobar') guardar(cot ? cot.id : null, leer(), m === 'aprobar', box);
    };
    document.getElementById('cw-modal').classList.add('show');
  }
  function campo(id, txt, val, max, tipo) {
    return '<div><label for="' + id + '">' + esc(txt) + '</label><input class="cw-in" id="' + id + '" maxlength="' + max + '" type="' + (tipo || 'text') + '"' + (tipo === 'number' ? ' min="0" step="0.01"' : '') + ' value="' + esc(val == null ? '' : val) + '"></div>';
  }
  function guardar(id, d, aprobar, box) {
    var malas = d.partidas.filter(function (p) { return !p.sku && !p.nombre; });
    if (malas.length) return toast('Cada producto necesita SKU o nombre (o quítalo).', true);
    if (d.partidas.some(function (p) { return !(p.cantidad > 0) || !(p.precio_unitario >= 0); })) return toast('Revisa cantidades y precios: todos deben tener número.', true);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.cliente_correo)) return toast('El correo del cliente no es válido; con él paga en la página.', true);
    if (d.cliente_nombre.length < 2 || d.cliente_empresa.length < 2) return toast('Falta nombre o empresa del cliente.', true);
    if (aprobar) {
      var total = d.flete || 0;
      d.partidas.forEach(function (p) { total += Math.round(p.cantidad * Math.round(p.precio_unitario * 100)) / 100; });
      dialogo({ titulo: 'Aprobar y generar folio', texto: d.cliente_empresa + '\nTotal con IVA: ' + dinero(total + Math.round(total * 16) / 100) + '\n\nSe genera el folio TC y el cliente podrá pagar o apartar en línea con él. Después todavía puedes editarla mientras no esté pagada.', ok: 'Aprobar y generar folio' })
        .then(function (ok) { if (ok) guardarYa(id, d, true, box); });
      return;
    }
    guardarYa(id, d, false, box);
  }
  function guardarYa(id, d, aprobar, box) {
    d.aprobar = aprobar;
    Array.prototype.forEach.call(box.querySelectorAll('[data-m="guardar"],[data-m="aprobar"]'), function (b) { b.disabled = true; });
    sb().then(function (c) { return c.rpc('tienda_guardar_cotizacion', { p_id: id, p: d }); })
      .then(function (r) {
        if (r.error) throw r.error;
        var row = Array.isArray(r.data) ? r.data[0] : r.data;
        cerrarModal();
        toast(aprobar ? 'Folio generado: ' + row.folio : 'Borrador guardado.');
        E.tab = 'cot'; E.filtro = ''; E.abierto[row.id] = true;
        return cargar().then(function () { if (aprobar) enviarAlCliente(row); });
      })
      .catch(function (e) { toast(errorLegible(e), true); Array.prototype.forEach.call(box.querySelectorAll('[data-m="guardar"],[data-m="aprobar"]'), function (b) { b.disabled = false; }); });
  }

  // ───────────────────────── arranque ─────────────────────────
  window.abrirCotizacionesWeb = function () {
    construir();
    document.getElementById('cw-ov').classList.add('show');
    cargar().then(function () {
      if (!E.soyAdmin && E.tab === 'eq') E.tab = 'sol';
      if (!E.datos.eq.some(function (s) { return s.correo === yo() && s.activo; }) && !E.error) {
        E.error = 'No estás dado de alta en Cotizaciones web. Pide a un administrador que te agregue en la pestaña Equipo.';
        pintar();
      }
    });
    suscribir();
  };

  /** Muestra el botón de la barra de Ventas solo a quien está en el equipo */
  function revisarAcceso(intento) {
    var b = document.getElementById('vsi-cotweb');
    var correo = yo();
    if (!b || !correo) { if ((intento || 0) < 40) setTimeout(function () { revisarAcceso((intento || 0) + 1); }, 1500); return; }
    sb().then(function (c) { return c.from('tienda_staff').select('correo,rol,activo').eq('correo', correo).maybeSingle(); })
      .then(function (r) {
        var ok = !!(r && r.data && r.data.activo);
        b.style.display = ok ? '' : 'none';
        if (ok) { suscribir(); contador(true); }
      })
      .catch(function () { b.style.display = 'none'; });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { revisarAcceso(0); });
  else revisarAcceso(0);
})();
