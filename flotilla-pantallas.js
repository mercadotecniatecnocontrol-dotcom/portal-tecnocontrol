// flotilla-pantallas.js — Pantallas fáciles de Flotilla (30-dic-2026)
// Versión sencilla de: Hoy, Cuál está libre, Préstamos, Trabajos del taller, Calendario, Revisión de la semana y Ajustes.
// Solo cambia cómo se ve: los datos y las acciones son los mismos de flotilla.js (abrir, recibir, cancelar, editar…).
// Cada pantalla tiene «Ver todo el detalle», que abre la pantalla completa de siempre.
(function () {
  'use strict';
  if (window.__flPantallas) return; window.__flPantallas = true;
  // Mientras se prueba, solo la ven estos correos. Para abrirla a todos: dejar la lista vacía [].
  var PRUEBA = ['mercadotecniatecnocontrol@gmail.com'];
  var E = { ocu: 'libre', ocuQ: '', tar: 'Solicitud', tarQ: '', tarN: 25, com: 'conf', comQ: '', comN: 25, chk: '', chkSem: '', cal: 0, calDia: '', adm: '', admN: 25 };
  var C = null, act = '';

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function yo() { try { return (window.auth.currentUser.email || '').toLowerCase(); } catch (e) { return ''; } }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function hay(q, l) { return !q || norm(l.join(' ')).indexOf(norm(q)) >= 0; }
  function pl(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function fecha(iso, larga) { if (!iso || iso === '—') return '—'; var d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso); return isNaN(d) ? '—' : d.toLocaleDateString('es-MX', larga ? { weekday: 'long', day: 'numeric', month: 'long' } : { day: 'numeric', month: 'short', year: 'numeric' }); }
  function hace(iso) { var d = Math.floor((Date.now() - new Date(iso)) / 864e5); return isNaN(d) ? '' : d <= 0 ? 'hoy' : d === 1 ? 'hace 1 día' : 'hace ' + d + ' días'; }
  function persona(x) { var n = C.nombre(x) || ''; return n && n !== '—' ? (n.indexOf('@') > 0 ? n.split('@')[0] : n) : ''; }

  function css() {
    if (document.getElementById('flp-css')) return;
    var s = document.createElement('style'); s.id = 'flp-css';
    s.textContent = '#flotilla-dashboard.flp-on .fl-sb{display:none}' +
      '.flp{padding:24px 26px 60px!important;max-width:1080px;color:#0A1628}.flp h2{font-size:24px;font-weight:800;line-height:1.2;text-wrap:balance}.flp h3{font-size:17px;font-weight:800;margin:28px 0 10px!important}' +
      '.flp-top{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;margin-bottom:18px!important}.flp-ac{display:flex;gap:8px;flex-wrap:wrap}' +
      '.flp-b{border:1.5px solid #C9D3E6;border-radius:10px;background:#fff;color:#1D2E73;font-family:inherit;font-size:14px;font-weight:700;min-height:42px;padding:0 15px!important;cursor:pointer;white-space:nowrap}.flp-b:hover{background:#EEF2FA}' +
      '.flp-b.p{background:#1D2E73;border-color:#1D2E73;color:#fff}.flp-b.p:hover{background:#15225A}.flp-b.r{color:#A32417;border-color:#EBC0BA}.flp-b.r:hover{background:#FDF1EF}' +
      '.flp-seg{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:16px!important}.flp-s{border:2px solid #DDE4F0;border-radius:12px;background:#fff;font-family:inherit;text-align:left;padding:13px 15px!important;cursor:pointer;color:#0A1628}' +
      '.flp-s b{display:block;font-size:26px;line-height:1.1;font-weight:800;font-variant-numeric:tabular-nums}.flp-s span{display:block;font-size:14px;color:#475569;margin-top:3px!important}.flp-s:hover{border-color:#93A3CC}.flp-s.on{border-color:#1D2E73;background:#EEF2FC}.flp-s.on span{color:#1D2E73;font-weight:700}' +
      '.flp-q{width:100%;max-width:440px;min-height:44px;border:1.5px solid #C9D3E6;border-radius:10px;padding:0 14px!important;font-family:inherit;font-size:15px;background:#fff;color:#0A1628;margin-bottom:12px!important}' +
      '.flp-l{background:#fff;border:1px solid #DDE4F0;border-radius:12px;overflow:hidden}.flp-r{display:flex;align-items:center;gap:14px;padding:13px 16px!important;border-top:1px solid #E8EDF5;flex-wrap:wrap}.flp-r:first-child{border-top:0}' +
      '.flp-r>div:first-child{flex:1;min-width:210px}.flp-r b{font-size:15.5px;font-weight:800}.flp-r small{display:block;font-size:13.5px;line-height:1.45;color:#475569;margin-top:2px!important;overflow-wrap:anywhere}' +
      '.flp-t{display:inline-block;border-radius:7px;padding:3px 9px!important;font-size:13px;font-weight:700;background:#EEF2F7;color:#334155;margin-left:8px!important}.flp-t.a{background:#FDF0D5;color:#8A4B00}.flp-t.m{background:#FDE8E5;color:#A32417}.flp-t.v{background:#DFF5E6;color:#14632F}' +
      '.flp-v{padding:34px 20px!important;text-align:center;font-size:15px;color:#475569}.flp-mas{display:block;margin:14px auto 0!important}' +
      '.flp-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px}.flp-cal>span{text-align:center;font-size:13px;font-weight:700;color:#475569}.flp-d{border:1.5px solid #E2E8F0;background:#fff;border-radius:10px;min-height:62px;font-family:inherit;text-align:left;padding:7px 9px!important;color:#0A1628;font-size:15px;font-weight:700}' +
      'button.flp-d{cursor:pointer}button.flp-d:hover{border-color:#93A3CC}.flp-d small{display:block;font-size:12.5px;font-weight:700;color:#1D2E73;margin-top:4px!important}.flp-d.vac{background:transparent;color:#64748B;font-weight:500}.flp-d.on{border-color:#1D2E73;background:#EEF2FC}.flp-d.hoy{box-shadow:inset 0 0 0 2px #E7402B}' +
      '.flp .i{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:46px;height:46px;border-radius:13px;background:var(--s,#E6EAF4);color:var(--f,#1D2E73)}.flp .cv{--c:#15803D;--s:#DBF3E3;--f:#14632F}.flp .ca{--c:#1D4ED8;--s:#DEE8FD;--f:#1E40AF}.flp .cn{--c:#B45309;--s:#FDEBCB;--f:#8A4B00}.flp .cr{--c:#B91C1C;--s:#FCE0DC;--f:#A32417}.flp .cm{--c:#6D28D9;--s:#EBE3FC;--f:#5B21B6}.flp .cg{--c:#475569;--s:#E5EAF1;--f:#334155}' +
      '.flp-s{display:flex;align-items:center;gap:13px;border-color:transparent;background:var(--s,#fff)}.flp-s .i{background:var(--c,#1D2E73);color:#fff}.flp-s b,.flp-s span{color:var(--f,#0A1628)}.flp-s b{font-size:30px}.flp-s span{font-weight:700}.flp-s:hover{border-color:var(--c,#93A3CC)}.flp-s.on{background:var(--c,#1D2E73);border-color:var(--c,#1D2E73)}.flp-s.on b,.flp-s.on span{color:#fff}.flp-s.on .i{background:#fff;color:var(--c,#1D2E73)}' +
      '.flp-r>.i+div,.flp-r>.dos+div{flex:1;min-width:210px}.flp-r>.i:first-child,.flp-r>.dos:first-child{flex:none;min-width:0}.flp-b{display:inline-flex;align-items:center;gap:7px}.flp-b svg{width:18px;height:18px}.flp-b.mas{justify-content:center}' +
      '.flp-bar{display:flex;height:22px;border-radius:11px;overflow:hidden;gap:3px;margin:0 0 14px!important}.flp-bar i{background:var(--c);min-width:6px}' +
      '.flp-pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:14px}.flp-p{background:#fff;border:1px solid #DDE4F0;border-radius:16px;padding:18px!important;display:flex;flex-direction:column;gap:12px}.flp-p>div{display:flex;align-items:center;gap:13px}.flp-p strong{font-size:34px;line-height:1;font-weight:800;color:var(--f);font-variant-numeric:tabular-nums}.flp-p b{font-size:16px;line-height:1.3;flex:1}.flp-p .i{width:52px;height:52px;background:var(--c);color:#fff}.flp-p .flp-b{justify-content:center;background:var(--s);border-color:var(--s);color:var(--f)}.flp-p .flp-b:hover{border-color:var(--c)}.flp-p.cr{background:#FEF4F2;border-color:#F3CDC7}.flp-p.cr .flp-b{background:var(--c);color:#fff}' +
      '.flp-av{display:flex;gap:4px;margin-top:7px!important}.flp-av i{width:34px;height:7px;border-radius:4px;background:#DDE4F0}.flp-av i.y{background:var(--c)}' +
      '.dos{display:flex;align-items:center;gap:6px;color:#64748B}.dos em{width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:14px;font-weight:800;background:var(--s);color:var(--f)}' +
      '.flp-an{display:flex;align-items:center;gap:20px;background:#fff;border:1px solid #DDE4F0;border-radius:16px;padding:16px 20px!important;margin-bottom:16px!important}.flp-an b{display:block;font-size:20px;font-weight:800}.flp-an span{font-size:14.5px;color:#475569}' +
      '.flp-d .pt{display:flex;gap:4px;margin-top:7px!important}.flp-d .pt i{width:11px;height:11px;border-radius:50%;background:var(--c)}.flp-le{display:flex;gap:16px;flex-wrap:wrap;margin:12px 0 0!important;font-size:14px;color:#334155}.flp-le span{display:flex;align-items:center;gap:7px}.flp-le i{width:12px;height:12px;border-radius:50%;background:var(--c)}' +
      '.flp button:focus-visible,.flp input:focus-visible{outline:3px solid #60A5FA;outline-offset:1px}@media(max-width:700px){.flp{padding:16px 12px 50px!important}.flp h2{font-size:20px}.flp-d{min-height:48px;padding:5px!important}.flp-d small{font-size:11px}}';
    document.head.appendChild(s);
  }
  // ── Dibujos: el mismo dibujo y color significa siempre lo mismo. Verde = libre/bien, azul = alguien lo trae, naranja = taller/espera, rojo = urgente
  var D = {
    auto: 'M5 17H3v-5l2.2-5A2 2 0 017 6h9a2 2 0 011.7 1L21 12v5h-2M9 17h6M3 12h18M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z',
    troca: 'M2 17V7h9v10M11 10h5l4 4v3h-1M9 17h6M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', maq: 'M3 17h12M4 13h9V6H7l-3 7zM13 10l5-5 3 8h-4M5 21a2 2 0 100-4 2 2 0 000 4zM13 21a2 2 0 100-4 2 2 0 000 4z', rem: 'M2 7h15v9H2zM17 14h5M8 20a2 2 0 100-4 2 2 0 000 4z',
    llave: 'M14.7 6.3a4 4 0 015 5L10 21l-5 1 1-5 9.7-9.7z', gente: 'M12 11a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0', ok: 'M5 12.5l4.5 4.5L19 7.5', nuevo: 'M12 5v14M5 12h14', lupa: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5', reloj: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.5 2',
    escudo: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM12 8v4M12 15.5h.01', no: 'M6 6l12 12M18 6L6 18', cambio: 'M4 8h14l-4-4M20 16H6l4 4', noges: 'M10 11a4 4 0 100-8 4 4 0 000 8zM2 21a8 8 0 0112-7M17 15l5 5M22 15l-5 5', doble: 'M8 8h12v12H8zM4 16V4h12', bat: 'M3 7h16v11H3zM19 11h2v3h-2M6 12.5h4M13 12.5h4M15 10.5v4',
    llanta: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 15a3 3 0 100-6 3 3 0 000 6zM12 3v6M12 15v6M3 12h6M15 12h6', luz: 'M9 18h6M10 21h4M8 14a6 6 0 118 0c-.7.8-1 1.5-1 2H9c0-.5-.3-1.2-1-2z', freno: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 8v5M12 16h.01', aceite: 'M12 3s6 7 6 11a6 6 0 01-12 0c0-4 6-11 6-11z', choque: 'M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0zM12 9v4M12 17h.01',
    baja: 'M12 4v11M7 11l5 5 5-5M4 20h16', cal: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4', ver: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z', editar: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', tabla: 'M3 4h18v16H3zM3 10h18M9 4v16', graf: 'M4 20V10M10 20V4M16 20v-7M21 20H3', izq: 'M15 6l-6 6 6 6', der: 'M9 6l6 6-6 6', flecha: 'M4 12h15M13 6l6 6-6 6', pago: 'M3 6h18v12H3zM12 15a3 3 0 100-6 3 3 0 000 6z'
  };
  function sv(k, n) { return '<svg width="' + (n || 24) + '" height="' + (n || 24) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + D[k] + '"/></svg>'; }
  function ic(k, c) { return '<span class="i ' + (c || '') + '">' + sv(k, 26) + '</span>'; }
  function icV(v) { var u = norm(v && v.unidad), t = v && v.tipo; return /remolque|plataforma|dolly/.test(u) ? 'rem' : t === 'maquinaria' || /planta|compresor|montacarga|patin|retro|vibro|motoconf/.test(u) ? 'maq' : t === 'auto' || !t ? 'auto' : 'troca'; }
  function icT(t) { t = norm(t); return /bater/.test(t) ? 'bat' : /llanta/.test(t) ? 'llanta' : /luz|ilumin/.test(t) ? 'luz' : /freno/.test(t) ? 'freno' : /aceite|prevent/.test(t) ? 'aceite' : /sinies|accid/.test(t) ? 'choque' : 'llave'; }
  var CE = { libre: 'cv', uso: 'ca', taller: 'cn' };
  function ini(n) { return String(n || '?').split(' ').slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toUpperCase(); }
  function dos(a, z) { return '<span class="dos" aria-hidden="true"><em class="ca">' + esc(ini(a)) + '</em>' + sv('flecha', 20) + '<em class="cv">' + esc(ini(z)) + '</em></span>'; }
  var BI = { 'Ver calendario por día': 'cal', 'Descargar Excel': 'baja', 'Descargar lista': 'baja', 'Resumen, PDF y Excel': 'baja', 'Abrir ficha': 'ver', Ficha: 'ver', Ver: 'ver', Abrir: 'ver', 'Ver revisión': 'ver', 'Abrir y continuar': 'der', Editar: 'editar', Recibir: 'ok', Cancelar: 'no', Reactivar: 'reloj', 'Prestar un vehículo': 'nuevo', 'Agregar vehículo': 'nuevo', 'Reporte por técnico': 'graf', 'Ver todo el detalle': 'tabla', 'Mes anterior': 'izq', 'Mes siguiente': 'der', 'Semana anterior': 'izq', 'Semana siguiente': 'der' };
  function b(t, fn, cl) { return '<button type="button" class="flp-b ' + (cl || '') + '" onclick="' + esc(fn) + '">' + (BI[t] ? sv(BI[t], 18) : '') + esc(t) + '</button>'; }
  function seg(k, op, on) { return '<div class="flp-seg">' + op.map(function (o) { return '<button type="button" class="flp-s ' + (o[4] || '') + (o[0] === on ? ' on' : '') + '" aria-pressed="' + (o[0] === on) + '" onclick="flpSet(\'' + k + '\',\'' + o[0] + '\')">' + ic(o[3] || 'ver') + '<div><b>' + o[2] + '</b><span>' + esc(o[1]) + '</span></div></button>'; }).join('') + '</div>'; }
  function buscar(k, ph) { return '<input class="flp-q" id="flp-q" type="search" placeholder="' + esc(ph) + '" aria-label="' + esc(ph) + '" value="' + esc(E[k]) + '" oninput="flpBuscar(\'' + k + '\',this.value)">'; }
  function lista(l, vacio) { return l.length ? '<div class="flp-l">' + l.join('') + '</div>' : '<div class="flp-l flp-v">' + esc(vacio) + '</div>'; }
  function fila(t, s, tag, ac, dib) { return '<div class="flp-r">' + (dib || '') + '<div><b>' + esc(t) + '</b>' + (tag || '') + (s ? '<small>' + s + '</small>' : '') + '</div><div class="flp-ac">' + (ac || '') + '</div></div>'; }
  function tag(t, c) { return '<span class="flp-t ' + (c || '') + '">' + esc(t) + '</span>'; }
  function mas(k, n, tot) { return tot > n ? '<button type="button" class="flp-b flp-mas" onclick="flpMas(\'' + k + '\')">Ver más (faltan ' + (tot - n) + ')</button>' : ''; }
  function todo(v) { return b('Ver todo el detalle', "flVerCompleta('" + v + "')"); }
  function poner(v, h) {
    css(); var f = document.activeElement, pos = f && f.id === 'flp-q' ? f.selectionStart : null, d = document.getElementById('flotilla-dashboard');
    act = v; d.classList.add('flp-on'); C.setContent('<div class="flp" id="flp" data-v="' + v + '">' + h + '</div>');
    if (pos != null) { var q = document.getElementById('flp-q'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (e) {} } }
  }
  function auto(v) { return 'ECO ' + v.eco + ' · ' + (v.unidad || 'Sin nombre'); }

  // Un solo cálculo para «libre / lo trae alguien / en taller»: así todas las pantallas dicen lo mismo
  function estado(v) {
    if (C.enTaller(v)) return { k: 'taller' };
    var u = (window._flUsuariosMap || {})[String(v.eco)], c = v.status === 'comision' ? C.Com.filter(function (x) { return x.estatus === 'En préstamo' && (x.vehiculoId === v.id || String(x.vehiculoEco) === String(v.eco)); })[0] : null;
    return u || c || v.status === 'comision' ? { k: 'uso', quien: persona(c ? c.responsable : u) } : { k: 'libre' };
  }
  function activos() { return C.V.filter(function (v) { return v.status !== 'baja'; }).sort(function (a, z) { return Number(a.eco) - Number(z.eco); }); }
  var PASO = { 'Validación': 'Evaluación', 'Validada': 'Evaluación', 'Cotización': 'Evaluación', 'Aprobación': 'Evaluación', 'Aprobada': 'Evaluación', 'Pagos': 'Servicio', 'Cierre': 'Servicio' };
  function paso(s) { return PASO[s.estatus] || s.estatus; }
  var PASOTXT = { Solicitud: 'Nueva', 'Evaluación': 'En revisión', Servicio: 'En reparación', Cerrada: 'Terminada', Rechazada: 'Rechazada' };
  function sinResp(v) { return !v.responsable || v.responsable === '—'; }

  var PANT = {
    panel: function () {
      var A = activos(), n = { libre: 0, uso: 0, taller: 0 }; A.forEach(function (v) { n[estado(v).k]++; });
      var ab = function (p) { return C.S.filter(function (s) { return paso(s) === p; }).length; };
      var venc = A.filter(function (v) { var d = C.dias(v.pv); return d !== null && d < 0; }).length, porv = A.filter(function (v) { var d = C.dias(v.pv); return d !== null && d >= 0 && d < 30; }).length;
      var serv = A.filter(function (v) { var s = C.servicio(v); return s && s.estado === 'vencido'; }).length, prox = A.filter(function (v) { var s = C.servicio(v); return s && s.estado === 'proximo'; }).length;
      var tr = C.Trans.filter(function (t) { return t.estatus === 'Pendiente recepción' || t.estatus === 'Vencida'; }).length, sr = A.filter(sinResp).length, du = C.duplicados().length;
      var P = [
        [ab('Solicitud'), 'solicitud nueva de taller', 'solicitudes nuevas de taller', 'Revisar', "flpIr('tareas','tar','Solicitud')", 'cr', 'nuevo'],
        [venc, 'seguro vencido', 'seguros vencidos', 'Ver papeles', 'flAbrirRenovaciones()', 'cr', 'escudo'],
        [serv, 'vehículo con servicio atrasado', 'vehículos con servicio atrasado', 'Ver cuáles', "flpIr('admin','adm','serv')", 'cr', 'aceite'],
        [du, 'número ECO repetido', 'números ECO repetidos', 'Corregir', "flVerCompleta('admin','vehs')", 'cr', 'doble'],
        [ab('Evaluación'), 'solicitud en revisión', 'solicitudes en revisión', 'Continuar', "flpIr('tareas','tar','Evaluación')", 'cm', 'lupa'],
        [ab('Servicio'), 'trabajo en reparación', 'trabajos en reparación', 'Ver avance', "flpIr('tareas','tar','Servicio')", 'cn', 'llave'],
        [tr, 'entrega sin confirmar', 'entregas sin confirmar', 'Ver entregas', "flpIr('comis','com','conf')", 'cn', 'cambio'],
        [porv, 'seguro por vencer', 'seguros por vencer', 'Ver papeles', 'flAbrirRenovaciones()', 'cn', 'escudo'],
        [prox, 'vehículo cerca de su servicio', 'vehículos cerca de su servicio', 'Ver cuáles', "flpIr('admin','adm','prox')", 'cn', 'aceite'],
        [sr, 'vehículo sin responsable', 'vehículos sin responsable', 'Ver cuáles', "flpIr('admin','adm','sinresp')", 'ca', 'noges']
      ].filter(function (x) { return x[0]; });
      var G = function (t, L) { return L.length ? '<h3>' + t + '</h3><div class="flp-pg">' + L.map(function (x) { return '<div class="flp-p ' + x[5] + '"><div>' + ic(x[6]) + '<strong>' + x[0] + '</strong></div><b>' + esc(x[0] === 1 ? x[1] : x[2]) + '</b>' + b(x[3], x[4]) + '</div>'; }).join('') + '</div>' : ''; };
      poner('panel', '<div class="flp-top"><h2>' + esc(fecha(new Date().toISOString(), 1).replace(/^./, function (c) { return c.toUpperCase(); })) + '</h2><div class="flp-ac">' + todo('panel') + '</div></div>' +
        '<div class="flp-bar" role="img" aria-label="' + n.libre + ' libres, ' + n.uso + ' los trae alguien, ' + n.taller + ' en el taller">' + ['libre', 'uso', 'taller'].map(function (k) { return n[k] ? '<i class="' + CE[k] + '" style="flex:' + n[k] + '"></i>' : ''; }).join('') + '</div>' +
        '<div class="flp-seg">' + [['libre', 'Libres', 'auto'], ['uso', 'Los trae alguien', 'gente'], ['taller', 'En el taller', 'llave']].map(function (x) { return '<button type="button" class="flp-s ' + CE[x[0]] + '" onclick="flpIr(\'ocupacion\',\'ocu\',\'' + x[0] + '\')">' + ic(x[2]) + '<div><b>' + n[x[0]] + '</b><span>' + x[1] + '</span></div></button>'; }).join('') + '</div>' +
        (P.length ? G('Primero esto', P.filter(function (x) { return x[5] === 'cr'; })) + G('Después esto', P.filter(function (x) { return x[5] !== 'cr'; })) : '<div class="flp-an">' + ic('ok', 'cv') + '<div><b>Todo está al día</b><span>No hay nada pendiente.</span></div></div>'));
    },

    ocupacion: function () {
      var A = activos(), G = { libre: [], uso: [], taller: [] }; A.forEach(function (v) { var e = estado(v); G[e.k].push([v, e]); });
      var L = G[E.ocu].filter(function (x) { var v = x[0]; return hay(E.ocuQ, [v.eco, v.unidad, v.placas, v.plaza, x[1].quien]); });
      poner('ocupacion', '<div class="flp-top"><h2>' + { libre: 'Estos vehículos están libres', uso: 'Estos vehículos los trae alguien', taller: 'Estos vehículos están en el taller' }[E.ocu] + '</h2><div class="flp-ac">' + b('Ver calendario por día', "flVerCompleta('ocupacion')") + b('Descargar Excel', 'flExcelVehiculos()') + '</div></div>' +
        seg('ocu', [['libre', 'Libres', G.libre.length, 'auto', 'cv'], ['uso', 'Los trae alguien', G.uso.length, 'gente', 'ca'], ['taller', 'En el taller', G.taller.length, 'llave', 'cn']], E.ocu) + buscar('ocuQ', 'Busca por número, nombre, placas o persona') +
        lista(L.map(function (x) { var v = x[0]; return fila(auto(v), esc([x[1].quien ? 'Lo trae ' + x[1].quien : '', v.plaza, v.placas].filter(Boolean).join(' · ')), '', b('Abrir ficha', "flSbSel('" + v.id + "')"), ic(icV(v), CE[E.ocu])); }), 'No hay vehículos aquí.'));
    },

    tareas: function () {
      var N = {}; C.S.forEach(function (s) { var p = paso(s); N[p] = (N[p] || 0) + 1; });
      var L = C.S.filter(function (s) { return paso(s) === E.tar && hay(E.tarQ, [s.folio, s.vehiculoEco, s.vehiculo, s.tipo, persona(s.solicitante), s.tallerNombre]); });
      var or = { Urgente: 0, Alta: 1 }, ab = E.tar !== 'Cerrada' && E.tar !== 'Rechazada';
      L.sort(function (a, z) { var p = ab ? (or[a.prioridad] == null ? 2 : or[a.prioridad]) - (or[z.prioridad] == null ? 2 : or[z.prioridad]) : 0; return p || (ab ? 1 : -1) * String(a.creadoEn || '').localeCompare(String(z.creadoEn || '')); });
      var cP = { Solicitud: 'cr', 'Evaluación': 'cm', Servicio: 'cn', Cerrada: 'cv' }[E.tar] || 'cg';
      var tp = C.Tareas.filter(function (t) { return t.estatus !== 'Completada' && t.estatus !== 'Cancelada'; }).length;
      poner('tareas', '<div class="flp-top"><h2>Trabajos del taller</h2><div class="flp-ac">' + b('Tareas asignadas (' + tp + ')', "flVerCompleta('tareas')") + '</div></div>' +
        seg('tar', [['Solicitud', '1. Nuevas', N.Solicitud || 0, 'nuevo', 'cr'], ['Evaluación', '2. En revisión', N['Evaluación'] || 0, 'lupa', 'cm'], ['Servicio', '3. En reparación', N.Servicio || 0, 'llave', 'cn'], ['Cerrada', '4. Terminadas', N.Cerrada || 0, 'ok', 'cv'], ['Rechazada', 'Rechazadas', N.Rechazada || 0, 'no', 'cg']], E.tar) +
        buscar('tarQ', 'Busca por vehículo, trabajo, persona o folio') +
        lista(L.slice(0, E.tarN).map(function (s) {
          var np = { Solicitud: 1, 'Evaluación': 2, Servicio: 3, Cerrada: 4 }[E.tar] || 0, av = np ? '<span class="flp-av ' + cP + '" role="img" aria-label="Paso ' + np + ' de 4">' + [1, 2, 3, 4].map(function (i) { return '<i' + (i <= np ? ' class="y"' : '') + '></i>'; }).join('') + '</span>' : '';
          return fila((s.tipo || 'Trabajo') + ' · ECO ' + (s.vehiculoEco || '—'), esc([s.vehiculo, persona(s.solicitante) ? 'Lo pidió ' + persona(s.solicitante) : '', ab ? hace(s.creadoEn) : fecha(s.creadoEn), s.folio].filter(Boolean).join(' · ')) + av,
            s.prioridad === 'Urgente' ? tag('Urgente', 'm') : s.prioridad === 'Alta' ? tag('Prioridad alta', 'a') : '', b(ab ? 'Abrir y continuar' : 'Abrir', "flVerSol('" + s.id + "')", ab ? 'p' : ''), ic(icT(s.tipo), cP));
        }), 'No hay trabajos en este paso.') + mas('tarN', E.tarN, L.length));
    },

    calendario: function () {
      var h = new Date(), m = new Date(h.getFullYear(), h.getMonth() + E.cal, 1), a = m.getFullYear(), me = m.getMonth(), D2 = {};
      var ag = function (f, s, t) { if (!f || typeof f !== 'string') return; var k = f.slice(0, 10); (D2[k] = D2[k] || []).push([s, t]); };
      C.S.forEach(function (s) { ag(s.creadoEn, s, 'Se pidió'); ag(s.validadoEn, s, 'Se revisó'); ag(s.fechaIngresoTaller, s, 'Entra al taller'); ag(s.fechaPagoProgramada, s, 'Toca pagar'); ag(s.pagadoEn, s, 'Se pagó'); });
      var TC = { 'Se pidió': ['cr', 'nuevo'], 'Se revisó': ['cm', 'lupa'], 'Entra al taller': ['cn', 'llave'], 'Toca pagar': ['ca', 'pago'], 'Se pagó': ['cv', 'ok'] };
      var k = function (d) { return a + '-' + String(me + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }, hoyK = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0') + '-' + String(h.getDate()).padStart(2, '0'), tot = new Date(a, me + 1, 0).getDate(), cel = '';
      var sel = E.calDia.slice(0, 7) === k(1).slice(0, 7) ? E.calDia : E.cal === 0 ? hoyK : '';
      for (var i = 0; i < m.getDay(); i++) cel += '<i></i>';
      for (var d = 1; d <= tot; d++) { var kk = k(d), n = (D2[kk] || []).length, cl = 'flp-d' + (n ? '' : ' vac') + (kk === sel ? ' on' : '') + (kk === hoyK ? ' hoy' : ''); cel += n ? '<button type="button" class="' + cl + '" onclick="flpSet(\'calDia\',\'' + kk + '\')">' + d + '<span class="pt">' + Object.keys(TC).filter(function (t) { return D2[kk].some(function (x) { return x[1] === t; }); }).map(function (t) { return '<i class="' + TC[t][0] + '"></i>'; }).join('') + '</span><small>' + pl(n, 'movimiento', 'movimientos') + '</small></button>' : '<div class="' + cl + '">' + d + '</div>'; }
      poner('calendario', '<div class="flp-top"><h2>' + esc(m.toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }).replace(/^./, function (c) { return c.toUpperCase(); })) + '</h2><div class="flp-ac">' + b('Mes anterior', 'flpMes(-1)') + (E.cal ? b('Este mes', 'flpMes(0)') : '') + b('Mes siguiente', 'flpMes(1)') + '</div></div>' +
        '<div class="flp-cal">' + ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + cel + '</div><div class="flp-le">' + Object.keys(TC).map(function (t) { return '<span><i class="' + TC[t][0] + '"></i>' + t + '</span>'; }).join('') + '</div>' +
        (sel ? '<h3>' + esc(fecha(sel, 1).replace(/^./, function (c) { return c.toUpperCase(); })) + '</h3>' + lista((D2[sel] || []).map(function (x) { return fila(x[1] + ': ' + (x[0].tipo || 'trabajo'), esc('ECO ' + (x[0].vehiculoEco || '—') + ' · ' + (x[0].vehiculo || '')), tag(PASOTXT[paso(x[0])] || x[0].estatus), b('Abrir', "flVerSol('" + x[0].id + "')"), ic(TC[x[1]][1], TC[x[1]][0])); }), 'Este día no hay nada.') : '<h3>Toca un día para ver qué hay</h3>'));
    },

    comis: function () {
      var P = C.Trans.filter(function (t) { return t.estatus === 'Pendiente recepción' || t.estatus === 'Vencida'; }), U = C.Com.filter(function (c) { return c.estatus === 'En préstamo'; });
      var H = C.Trans.filter(function (t) { return P.indexOf(t) < 0; }).map(function (t) { return [t.creadoEn || '', t, 't']; }).concat(C.Com.filter(function (c) { return U.indexOf(c) < 0; }).map(function (c) { return [c.fechaEntrega || c.creadoEn || '', c, 'c']; })).sort(function (x, y) { return String(y[0]).localeCompare(String(x[0])); });
      var ent = function (t) { return persona(t.entregaNombre || t.entregaEmail) || '—'; }, rec = function (t) { return persona(t.recibioNombre || t.recibioEmail || t.receptorEmail || t.receptorNombre) || '—'; }, L, tot;
      var fT = function (t) {
        var v = t.estatus === 'Vencida', p = t.estatus === 'Pendiente recepción', id = t.id;
        return fila('ECO ' + (t.vehiculoEco || '—') + ' · ' + (t.vehiculoUnidad || ''), esc(ent(t) + ' lo entrega a ' + rec(t) + ' · ' + (p || v ? hace(t.creadoEn) : fecha(t.creadoEn)) + (t.codigo ? ' · código ' + t.codigo : '')),
          v ? tag('Código vencido', 'm') : p ? tag('Falta recibir', 'a') : tag(t.estatus || '—', t.estatus === 'Cancelada' ? '' : 'v'),
          b('Ver', "flVerTrans('" + id + "')") + (C.esAdmin && p ? b('Recibir', "flRecibirTransferencia('" + id + "')", 'p') : '') + (C.esAdmin && v ? b('Reactivar', "flReactivarTransferencia('" + id + "')", 'p') : '') + (C.esAdmin && (p || v) ? b('Cancelar', "flCancelarTransferencia('" + id + "')", 'r') : ''), dos(ent(t), rec(t)));
      };
      var fC = function (c) { return fila('ECO ' + (c.vehiculoEco || '—') + ' · ' + (c.vehiculo || c.vehiculoUnidad || ''), esc([persona(c.responsable) ? 'Lo tiene ' + persona(c.responsable) : '', c.motivo, 'desde ' + fecha(c.fechaEntrega), c.fechaRegreso ? 'regresa ' + fecha(c.fechaRegreso) : ''].filter(Boolean).join(' · ')), tag(c.estatus || '—', c.estatus === 'En préstamo' ? 'a' : 'v'), b('Abrir', "flVerCom('" + c.id + "')"), ic('gente', c.estatus === 'En préstamo' ? 'ca' : 'cg')); };
      var qT = function (t) { return hay(E.comQ, [t.vehiculoEco, t.vehiculoUnidad, ent(t), rec(t), t.codigo, String(t.creadoEn || '').slice(0, 10)]); }, qC = function (c) { return hay(E.comQ, [c.vehiculoEco, c.vehiculo, persona(c.responsable), c.motivo]); };
      if (E.com === 'conf') L = P.filter(qT).map(fT); else if (E.com === 'uso') L = U.filter(qC).map(fC); else L = H.filter(function (x) { return x[2] === 't' ? qT(x[1]) : qC(x[1]); });
      tot = L.length; L = L.slice(0, E.comN); if (E.com === 'hist') L = L.map(function (x) { return x[2] === 't' ? fT(x[1]) : fC(x[1]); });
      poner('comis', '<div class="flp-top"><h2>Préstamos y entregas</h2><div class="flp-ac">' + b('Prestar un vehículo', 'flAbrirCom()', 'p') + b('Reporte por técnico', 'flAbrirReporteUso()') + b('Descargar lista', 'flExportarTransCSV()') + todo('comis') + '</div></div>' +
        seg('com', [['conf', 'Falta confirmar', P.length, 'reloj', 'cn'], ['uso', 'Prestados ahora', U.length, 'gente', 'ca'], ['hist', 'Historial', H.length, 'tabla', 'cg']], E.com) + buscar('comQ', 'Busca por vehículo, persona, código o fecha') + lista(L, 'No hay nada aquí.') + mas('comN', E.comN, tot));
    },

    chksemanal: function () {
      var sems = C.Chk.map(function (r) { return r.semana; }).concat([C.semana()]).filter(function (x, i, l) { return x && l.indexOf(x) === i; }).sort().reverse();
      var s = sems.indexOf(E.chkSem) >= 0 ? E.chkSem : (C.Chk.some(function (r) { return r.semana === sems[0]; }) ? sems[0] : sems[1] || sems[0]), i = sems.indexOf(s), R = {};
      C.Chk.forEach(function (r) { if (r.semana === s && (!R[r.vehiculoEco] || (r.creadoEn || '') > (R[r.vehiculoEco].creadoEn || ''))) R[r.vehiculoEco] = r; });
      var A = activos().filter(function (v) { return v.requiereChecklist !== false; }), mal = function (r) { return Object.keys(r.checklist || {}).filter(function (k) { return r.checklist[k] === 'no'; }).length; };
      var hechos = Object.keys(R).map(function (k) { return R[k]; }), con = hechos.filter(function (r) { return mal(r) || r.observaciones; }), bien = hechos.filter(function (r) { return con.indexOf(r) < 0; }), faltan = A.filter(function (v) { return !R[v.eco]; });
      var k = E.chk || (con.length ? 'con' : 'falta');
      var fR = function (r) { var v = C.V.filter(function (x) { return String(x.eco) === String(r.vehiculoEco); })[0] || {}, n = mal(r); return fila('ECO ' + r.vehiculoEco + ' · ' + (v.unidad || r.vehiculo || ''), esc([persona(r.tecnico), r.km ? Number(r.km).toLocaleString('es-MX') + ' km' : '', r.gasolina != null ? 'gasolina ' + r.gasolina + '%' : '', r.firma ? '' : 'sin firma'].filter(Boolean).join(' · ')) + (r.observaciones ? '<br>Dijo: ' + esc(r.observaciones) : ''), n ? tag(pl(n, 'problema', 'problemas'), 'm') : r.observaciones ? tag('Dejó un comentario', 'a') : tag('Bien', 'v'), b('Ver revisión', "flVerChkSem('" + r.id + "')"), ic(icV(v), n ? 'cr' : r.observaciones ? 'cn' : 'cv')); };
      poner('chksemanal', '<div class="flp-top"><h2>' + esc(pl(hechos.length, 'vehículo revisado', 'vehículos revisados') + ' de ' + (hechos.length + faltan.length)) + '</h2><div class="flp-ac">' + b('Resumen, PDF y Excel', "flAbrirResumenChkSem('" + s + "')") + todo('chksemanal') + '</div></div><div class="flp-bar" role="img" aria-label="Avance de la semana">' + [['cr', con.length], ['cv', bien.length], ['cg', faltan.length]].map(function (x) { return x[1] ? '<i class="' + x[0] + '" style="flex:' + x[1] + (x[0] === 'cg' ? ';background:#CBD5E1' : '') + '"></i>' : ''; }).join('') + '</div>' + C.panelSemana() +
        '<div class="flp-ac" style="align-items:center;margin-bottom:14px!important">' + (sems[i + 1] ? b('Semana anterior', "flpSet('chkSem','" + sems[i + 1] + "')") : '') + '<b style="font-size:15px;padding:0 6px!important">Semana ' + esc(s.split('-W')[1] || s) + ' de ' + esc(s.split('-')[0]) + '</b>' + (i > 0 ? b('Semana siguiente', "flpSet('chkSem','" + sems[i - 1] + "')") : '') + '</div>' +
        seg('chk', [['con', 'Con algo que revisar', con.length, 'choque', 'cr'], ['falta', 'Faltan por revisar', faltan.length, 'reloj', 'cn'], ['bien', 'Todo bien', bien.length, 'ok', 'cv']], k) +
        lista(k === 'falta' ? faltan.map(function (v) { var e = estado(v); return fila(auto(v), esc([e.quien ? 'Lo trae ' + e.quien : e.k === 'taller' ? 'Está en el taller' : 'Nadie lo trae', v.plaza].filter(Boolean).join(' · ')), '', b('Abrir ficha', "flSbSel('" + v.id + "')"), ic(icV(v), 'cn')); }) : (k === 'con' ? con : bien).map(fR), 'No hay vehículos aquí.'));
    },

    admin: function () {
      if (!C.esAdmin) return false;
      var F = { sinresp: ['Sin responsable', sinResp], serv: ['Con servicio atrasado', function (v) { var s = C.servicio(v); return s && s.estado === 'vencido'; }], prox: ['Cerca de su servicio', function (v) { var s = C.servicio(v); return s && s.estado === 'proximo'; }] }, f = F[E.adm];
      var L = activos().filter(function (v) { return (!f || f[1](v)) && hay(f ? '' : E.adm, [v.eco, v.unidad, v.placas, persona(v.responsable), v.plaza]); }), n = L.length;
      poner('admin', '<div class="flp-top"><h2>' + (f ? esc(f[0]) : 'Vehículos') + '</h2><div class="flp-ac">' + b('Agregar vehículo', "flVerCompleta('admin','nuevo')", 'p') + (f ? b('Ver todos', "flpSet('adm','')") : '') + b('Descargar Excel', 'flExcelVehiculos()') + '</div></div>' +
        (f ? '' : buscar('adm', 'Busca por número, nombre, placas, persona o plaza')) +
        lista(L.slice(0, E.admN).map(function (v) { var e = estado(v), s = C.servicio(v); return fila(auto(v), esc([persona(v.responsable) || 'Sin responsable', v.plaza, v.placas, s && s.estado !== 'ok' ? (s.faltan <= 0 ? 'servicio atrasado por ' + Math.abs(s.faltan) + ' km' : 'servicio en ' + s.faltan + ' km') : ''].filter(Boolean).join(' · ')), tag({ libre: 'Libre', uso: 'Lo traen', taller: 'En taller' }[e.k], { libre: 'v', uso: '', taller: 'a' }[e.k]), b('Ficha', "flSbSel('" + v.id + "')") + b('Editar', "flEditarVeh('" + v.id + "')"), ic(icV(v), CE[e.k])); }), 'No encontramos vehículos con esa búsqueda.') + mas('admN', E.admN, n) +
        '<h3>Otros ajustes</h3>' + lista([['Tabla completa de vehículos', 'Todas las columnas: póliza, NIP, serie, color y kilómetros.', 'vehs', 'tabla'], ['Solicitudes', 'Buscar y corregir solicitudes de servicio.', 'sols', 'llave'], ['Usuarios', 'Qué vehículo tiene cada persona en la app.', 'usuarios', 'gente'], ['Cumplimiento', 'Quién hace su revisión cada semana.', 'cumplimiento', 'graf'], ['Actividad', 'Entradas a la app y errores.', 'actividad', 'reloj'], ['Preguntas de la revisión', 'Qué se revisa en cada tipo de vehículo.', 'chkadapt', 'ok']].map(function (x) { return fila(x[0], esc(x[1]), '', b('Abrir', "flVerCompleta('admin','" + x[2] + "')"), ic(x[3], 'cg')); }), ''));
    }
  };

  // Acciones de las pantallas
  function pintar() { if (C && PANT[act] && document.getElementById('flp')) PANT[act](); }
  window.flpSet = function (k, v) { E[k] = v; if (k === 'tar') E.tarN = 25; if (k === 'com') E.comN = 25; pintar(); };
  window.flpBuscar = function (k, v) { E[k] = v; E.tarN = E.comN = E.admN = 25; pintar(); };
  window.flpMas = function (k) { E[k] += 25; pintar(); };
  window.flpMes = function (n) { E.cal = n ? E.cal + n : 0; E.calDia = ''; pintar(); };
  window.flpIr = function (v, k, x) { E[k] = x; E.tarQ = E.comQ = E.ocuQ = ''; window.flVista(v); };

  // Al pasar a una pantalla completa vuelve la lista de vehículos; y si cambian los datos, se actualiza sola
  var ult = '';
  setInterval(function () {
    var d = document.getElementById('flotilla-dashboard'), p = document.getElementById('flp') || document.getElementById('fls'); if (!d) return;
    d.classList.toggle('flp-on', !!p);
    var c = document.getElementById('fl-content'); // en la pantalla completa, un botón para regresar a la fácil
    if (C && C.completa && c && !document.getElementById('flp-volver')) { css(); c.insertAdjacentHTML('afterbegin', '<div id="flp-volver" style="padding:14px 16px 0"><button type="button" class="flp-b p" onclick="flVista(\'' + C.completa + '\')">Volver a la vista fácil</button></div>'); }
    if (!C || !p || p.id !== 'flp' || document.hidden) { ult = ''; return; }
    var f = act + C.V.length + '|' + JSON.stringify(window._flUsuariosMap || {}).length + '|' + C.S.map(function (s) { return s.id + s.estatus; }).join('') + '|' + C.Trans.map(function (t) { return t.estatus; }).join('') + C.Com.map(function (c) { return c.estatus; }).join('') + C.Chk.length + C.Tareas.length;
    if (ult && ult !== f && !document.querySelector('.fl-ov')) pintar(); ult = f;
  }, 1500);

  window.flPantallas = window.flPantallas || {};
  Object.keys(PANT).forEach(function (v) {
    window.flPantallas[v] = function (ctx) { if (PRUEBA.length && PRUEBA.indexOf(yo()) < 0) return false; C = ctx; return PANT[v](); };
  });
})();
