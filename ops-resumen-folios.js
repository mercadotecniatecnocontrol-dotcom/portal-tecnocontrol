/* ════════════════════════════════════════════════════════════════════
   ops-resumen-folios.js — Resumen de folios (18-dic-2026)
   ────────────────────────────────────────────────────────────────────
   Vista «Resumen del día» dentro de Folios (Operaciones). Reemplaza la captura de la
   hoja de Google que se mandaba por WhatsApp. Acomoda los folios de los
   clientes (Petro Seven y OXXO GAS / Fracttal) en grupos de colores que
   cualquiera entiende:
     · Se pasó la hora          (rojo)    ya venció y no está terminado
     · Hay que ir hoy           (naranja) se vence hoy
     · Se atendió, pero quedó algo (morado) el técnico fue y falta algo
     · Hay que ir antes del 31  (amarillo) OXXO GAS termina el 31-dic-2026
     · Con tiempo               (gris)    todavía no se vence
     · Listos hoy               (verde)   se cerraron hoy
   Botón «Quedó algo pendiente» en cada folio: se escribe qué faltó y el
   folio pasa al grupo morado hasta que alguien marque «Ya quedó».
   «Compartir por WhatsApp» manda el resumen en texto y «Descargar imagen»
   genera la imagen lista para mandar (sin hoja de Google).
   A partir del 1-ene-2027 ya no se muestran folios de OXXO GAS.

   Necesita window.opsPlanApi (lo expone operaciones.js).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.opsResumenFolios) return;

  var FIN_OXXO = new Date('2027-01-01T00:00:00');
  var POR_PAGINA = 8;
  var PLAZAS = ['Chihuahua', 'Juárez', 'Parral', 'Monterrey'];
  var GRUPOS = [
    { id: 'tarde', tit: 'Se pasó la hora', exp: 'Ya se venció y no está terminado. Es lo primero que hay que resolver.', bg: '#fee2e2', fg: '#991b1b', bar: '#E7402B' },
    { id: 'hoy', tit: 'Hay que ir hoy', exp: 'Se vence hoy. Si no tiene técnico, asígnale uno.', bg: '#ffedd5', fg: '#9a3412', bar: '#f97316' },
    { id: 'quedo', tit: 'Se atendió, pero quedó algo', exp: 'El técnico ya fue, pero falta algo por hacer. Aquí dice qué falta.', bg: '#ede9fe', fg: '#5b21b6', bar: '#7c3aed' },
    { id: 'antes31', tit: 'Hay que ir antes del 31', exp: 'Son de OXXO GAS y se trabaja con ellos solo hasta el 31 de diciembre.', bg: '#fef9c3', fg: '#854d0e', bar: '#eab308' },
    { id: 'tiempo', tit: 'Con tiempo', exp: 'Todavía no se vencen.', bg: '#f1f5f9', fg: '#334155', bar: '#64748b' },
    { id: 'listo', tit: 'Listos hoy', exp: 'Se cerraron hoy.', bg: '#dcfce7', fg: '#166534', bar: '#15803d' }
  ];
  var IC = {
    tarde: '<path d="M12 8v4l2 2"/><circle cx="12" cy="13" r="8"/><path d="M5 3 2 6M22 6l-3-3"/>',
    hoy: '<circle cx="13" cy="4" r="2"/><path d="m7 21 3-4 2 1 3 3M10 17l1-5 4 2 3-1M8 9l3-2 2 1"/>',
    quedo: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    antes31: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    tiempo: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    listo: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    wa: '<path d="M3 21l1.6-4.7A9 9 0 1 1 8 19.6z"/>',
    img: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
    buscar: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'
  };
  function svg(k, s) { return '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>'; }

  var st = { cont: null, tab: 'todos', cliente: 'todos', plaza: 'todas', q: '', pag: {}, intentos: 0, timer: null };

  function api() { return window.opsPlanApi || null; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function fecha(v) {
    if (!v) return null;
    if (v && typeof v.toDate === 'function') return v.toDate();
    if (typeof v === 'object' && v.fecha) v = v.fecha;
    var d = new Date(String(v).length === 16 ? v + ':00' : v); return isNaN(d) ? null : d;
  }
  function mismoDia(a, b) { return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function folios() { var a = api(); return a ? (a.folios() || []) : []; }
  function folioPorId(id) { return folios().find(function (f) { return f.id === id; }); }
  function plazaDe(f) { try { return api().plaza(f) || f.plaza || 'Chihuahua'; } catch (e) { return f.plaza || 'Chihuahua'; } }
  function tecNombres(f) {
    if ((f.tecnicosAsignadosNombres || []).length) return f.tecnicosAsignadosNombres.join(', ');
    if (f.tecnicoResponsableNombre) return f.tecnicoResponsableNombre;
    var ts = (api() && api().tecnicos()) || [];
    return (f.tecnicosAsignadosIds || []).map(function (id) { var t = ts.find(function (x) { return x.id === id; }); return t ? t.nombre : ''; }).filter(Boolean).join(', ');
  }
  function clienteDe(f) {
    var n = norm([f.clienteNombre, f.cliente, f.razonSocial, f.entradaPor].join(' '));
    if (/oxxo|fractal|fracttal/.test(n)) return 'oxxo';
    if (/petro|iconn/.test(n)) return 'petro';
    return 'otro';
  }
  function clienteTxt(c) { return c === 'oxxo' ? 'OXXO GAS' : c === 'petro' ? 'Petro Seven' : 'Otro cliente'; }
  function atendido(f) {
    var s = String(f.hojaEstatus || '').toUpperCase();
    return !!(f.fechaSolucion || f.cierreAtencion || s === 'RESUELTO' || s === 'NO CORRESPONDE');
  }
  function pendienteAbierto(f) { return !!(f.pendienteQueda && f.pendienteQueda.texto && !f.pendienteQueda.resuelto); }

  // ── ¿Qué folios cuentan? Folios de cliente (ICONN, Fracttal, hoja), no programaciones ni laboratorio ──
  function entra(f, ahora) {
    if (!f || f.cancelado || f.tipoAlta === 'programacion' || f.tipoFolio === 'laboratorio') return false;
    if (f.conceptoGeneral === 'Atención a folios' || f.conceptoGeneral === 'Guardia') return false;
    if (!(f.folioClienteId || f.entradaPor || f.hojaEstatus)) return false;
    if (clienteDe(f) === 'oxxo' && ahora >= FIN_OXXO) return false;
    return true;
  }
  function grupoDe(f, ahora) {
    if (pendienteAbierto(f)) return 'quedo';
    if (atendido(f)) {
      var c = fecha(f.fechaSolucion) || fecha(f.cierreAtencion);
      return c && mismoDia(c, ahora) ? 'listo' : null;
    }
    var v = fecha(f.vencimiento);
    if (v && v < ahora) return 'tarde';
    var finHoy = new Date(ahora); finHoy.setHours(23, 59, 59, 999);
    if (v && v <= finHoy) return 'hoy';
    if (clienteDe(f) === 'oxxo' && (!v || v >= FIN_OXXO)) return 'antes31';
    return 'tiempo';
  }
  function armar() {
    var ahora = new Date(), q = norm(st.q), out = {};
    GRUPOS.forEach(function (g) { out[g.id] = []; });
    folios().forEach(function (f) {
      if (!entra(f, ahora)) return;
      if (st.cliente !== 'todos' && clienteDe(f) !== st.cliente) return;
      if (st.plaza !== 'todas' && plazaDe(f) !== st.plaza) return;
      if (q && norm([f.estacion, f.folioClienteId, f.folioOS, f.comentarios, tecNombres(f), f.pendienteQueda && f.pendienteQueda.texto].join(' ')).indexOf(q) < 0) return;
      var g = grupoDe(f, ahora); if (g) out[g].push(f);
    });
    var venc = function (f) { var v = fecha(f.vencimiento); return v ? v.getTime() : 9e15; };
    Object.keys(out).forEach(function (k) {
      out[k].sort(function (a, b) { return k === 'quedo' ? String(a.estacion || '').localeCompare(String(b.estacion || ''), 'es') : venc(a) - venc(b); });
    });
    return out;
  }

  function cuando(f, g) {
    if (g === 'quedo') { var e = fecha(f.pendienteQueda.en); return e ? 'desde ' + e.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : ''; }
    if (g === 'listo') { var c = fecha(f.fechaSolucion) || fecha(f.cierreAtencion); return c ? 'cerró ' + c.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }) : 'cerrado'; }
    var v = fecha(f.vencimiento); if (!v) return 'sin vencimiento';
    var h = (v - Date.now()) / 3600000;
    if (h < 0) { var hp = -h; return 'venció hace ' + (hp < 24 ? Math.max(1, Math.round(hp)) + ' h' : Math.round(hp / 24) + ' día' + (Math.round(hp / 24) > 1 ? 's' : '')); }
    if (mismoDia(v, new Date())) return 'hoy ' + v.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' });
    return v.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  // ── Pantalla ──
  function css() {
    if (document.getElementById('opsrf-css')) return;
    var s = document.createElement('style'); s.id = 'opsrf-css';
    s.textContent = [
      '.opsrf-top{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-start;justify-content:space-between;margin-bottom:12px}',
      '.opsrf-tit{font-size:18px;font-weight:800;color:#1D2E73}.opsrf-sub{font-size:12px;color:#64748b;margin-top:2px;max-width:640px;line-height:1.45}',
      '.opsrf-in{border:1px solid #cbd5e1;border-radius:8px;padding:7px 10px;font-size:12.5px;font-family:inherit;background:#fff;color:#0f172a}',
      '.opsrf-btn{border:none;border-radius:9px;padding:9px 14px;font-size:12.5px;font-weight:800;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:6px}',
      '.opsrf-wa{background:#25D366;color:#fff}.opsrf-sec{background:#fff;color:#1D2E73;border:1.5px solid #1D2E73}.opsrf-pri{background:#1D2E73;color:#fff}',
      '.opsrf-tabs{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}',
      '.opsrf-tab{border:1.5px solid #e2e8f0;background:#fff;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;color:#475569;cursor:pointer;font-family:inherit;display:inline-flex;gap:6px;align-items:center}',
      '.opsrf-tab b{border-radius:999px;padding:0 7px;font-size:11px}',
      '.opsrf-g{border-radius:14px;margin-bottom:14px;overflow:hidden;border:1px solid #e2e8f0;background:#fff}',
      '.opsrf-gh{display:flex;align-items:center;gap:10px;padding:11px 14px}',
      '.opsrf-gh .t{font-size:15px;font-weight:800}.opsrf-gh .e{font-size:11.5px;opacity:.85}',
      '.opsrf-gh .n{margin-left:auto;background:#fff;border-radius:999px;padding:2px 11px;font-weight:800;font-size:13px}',
      '.opsrf-r{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:10px 14px;border-top:1px solid #f1f5f9;font-size:12.5px}',
      '.opsrf-est{font-weight:800;color:#0f172a;font-size:13.5px}',
      '.opsrf-d{color:#334155;margin-top:1px}.opsrf-m{color:#64748b;font-size:11.5px;margin-top:2px}',
      '.opsrf-falta{margin-top:5px;background:#ede9fe;color:#5b21b6;border-radius:6px;padding:4px 8px;font-size:12px;font-weight:700;display:inline-block}',
      '.opsrf-cu{font-size:12px;font-weight:800;white-space:nowrap;text-align:right}',
      '.opsrf-acc{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:5px}',
      '.opsrf-mini{border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:6px;padding:3px 8px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}',
      '.opsrf-mini:hover{background:#f1f5f9}',
      '.opsrf-chip{display:inline-block;border-radius:6px;padding:1px 7px;font-size:10.5px;font-weight:800;margin-right:4px;vertical-align:1px}',
      '.opsrf-mas{width:100%;border:none;border-top:1px solid #f1f5f9;background:#f8fafc;padding:8px;font-size:12px;font-weight:700;color:#1D2E73;cursor:pointer;font-family:inherit}',
      '.opsrf-sk{height:54px;border-radius:12px;margin-bottom:10px;background:linear-gradient(90deg,#eef2f7,#f8fafc,#eef2f7);background-size:200% 100%;animation:opsrfSk 1.2s infinite}',
      '@keyframes opsrfSk{0%{background-position:200% 0}100%{background-position:-200% 0}}',
      '.opsrf-vacio{text-align:center;padding:40px 20px;color:#64748b;font-size:13px;background:#fff;border:1px dashed #cbd5e1;border-radius:14px}',
      '#opsrf-modal{position:fixed;inset:0;z-index:100050;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:20px}',
      '#opsrf-modal .c{background:#fff;border-radius:16px;max-width:460px;width:100%;padding:22px}',
      '#opsrf-modal textarea{width:100%;box-sizing:border-box;min-height:90px;border:1px solid #cbd5e1;border-radius:10px;padding:10px;font-family:inherit;font-size:13px;margin:10px 0 4px}'
    ].join('');
    document.head.appendChild(s);
  }
  function prioChip(p) {
    var c = p === 'P1' ? ['#fee2e2', '#b91c1c'] : p === 'P2' ? ['#ffedd5', '#9a3412'] : p === 'P3' ? ['#eef2ff', '#1D2E73'] : ['#f1f5f9', '#475569'];
    return p ? '<span class="opsrf-chip" style="background:' + c[0] + ';color:' + c[1] + '" title="Prioridad ' + esc(p) + ' (P1 es la más urgente)">' + esc(p) + '</span>' : '';
  }
  function fila(f, g, gest) {
    var tec = tecNombres(f), est = String(f.hojaEstatus || '').trim();
    return '<div class="opsrf-r"><div>'
      + '<div class="opsrf-est">' + prioChip(f.prioridad) + esc(f.estacion || 'Sin estación') + '</div>'
      + (f.comentarios ? '<div class="opsrf-d">' + esc(String(f.comentarios).replace(/\s+/g, ' ').slice(0, 140)) + '</div>' : '')
      + '<div class="opsrf-m">' + esc([f.folioClienteId ? 'Folio ' + f.folioClienteId : 'Sin folio', clienteTxt(clienteDe(f)), plazaDe(f)].join(' · '))
      + ' · ' + (tec ? esc(tec) : '<span style="color:#b91c1c;font-weight:800">Sin técnico</span>')
      + (est ? ' · <span title="Estatus en la hoja / cliente">' + esc(est.charAt(0) + est.slice(1).toLowerCase()) + '</span>' : '') + '</div>'
      + (g === 'quedo' ? '<div class="opsrf-falta">Falta: ' + esc(f.pendienteQueda.texto) + '</div>' : '')
      + '</div><div class="opsrf-cu" style="color:' + (g === 'tarde' ? '#b91c1c' : g === 'hoy' ? '#c2410c' : '#475569') + '">' + esc(cuando(f, g)) + '</div>'
      + '<div class="opsrf-acc"><button class="opsrf-mini" title="Abrir el folio completo" onclick="opsRfAcc.ver(\'' + f.id + '\')">Ver folio</button>'
      + (gest && g !== 'quedo' ? '<button class="opsrf-mini" style="color:#5b21b6;border-color:#ddd6fe" title="El técnico fue pero faltó algo: escribe qué" onclick="opsRfAcc.queda(\'' + f.id + '\')">Quedó algo pendiente</button>' : '')
      + (gest && g === 'quedo' ? '<button class="opsrf-mini" style="color:#166534;border-color:#bbf7d0" title="Lo que faltaba ya se hizo" onclick="opsRfAcc.yaQuedo(\'' + f.id + '\')">Ya quedó</button><button class="opsrf-mini" title="Cambiar lo que falta" onclick="opsRfAcc.queda(\'' + f.id + '\')">Editar lo que falta</button>' : '')
      + '</div></div>';
  }
  function grupo(g, lista, gest) {
    if (!lista.length) return '';
    var n = st.pag[g.id] || POR_PAGINA, vis = lista.slice(0, n);
    return '<div class="opsrf-g"><div class="opsrf-gh" style="background:' + g.bg + ';color:' + g.fg + ';border-left:5px solid ' + g.bar + '">' + svg(g.id, 22)
      + '<div><div class="t">' + esc(g.tit) + '</div><div class="e">' + esc(g.exp) + '</div></div><span class="n" style="color:' + g.fg + '">' + lista.length + '</span></div>'
      + vis.map(function (f) { return fila(f, g.id, gest); }).join('')
      + (lista.length > n ? '<button class="opsrf-mas" onclick="opsRfAcc.mas(\'' + g.id + '\')">Ver ' + Math.min(POR_PAGINA, lista.length - n) + ' más de ' + (lista.length - n) + '</button>' : '')
      + '</div>';
  }
  function pintar() {
    var el = document.getElementById(st.cont); if (!el) { parar(); return; }
    css();
    if (!api()) { el.innerHTML = '<div style="padding:30px;color:#E7402B">Falta actualizar operaciones.js para usar el Resumen de folios.</div>'; return; }
    if (!folios().length && st.intentos < 8) {
      st.intentos++;
      el.innerHTML = '<div class="opsrf-tit" style="margin-bottom:12px">Resumen de folios</div>' + '<div class="opsrf-sk"></div><div class="opsrf-sk"></div><div class="opsrf-sk"></div>';
      setTimeout(pintar, 1500); return;
    }
    var gest = api().puedeGestionar(), datos = armar(), total = 0;
    GRUPOS.forEach(function (g) { total += datos[g.id].length; });
    var ahora = new Date();
    var oxxoActivo = ahora < FIN_OXXO;
    el.innerHTML = '<div class="opsrf-top"><div><div class="opsrf-tit">Resumen de folios · ' + esc(ahora.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })) + '</div>'
      + '<div class="opsrf-sub">Cada color dice qué hacer: <b style="color:#b91c1c">rojo</b> ya se venció, <b style="color:#c2410c">naranja</b> se vence hoy, <b style="color:#5b21b6">morado</b> se fue pero falta algo, <b style="color:#166534">verde</b> ya quedó. Se actualiza solo cada minuto.</div></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">'
      + '<button class="opsrf-btn opsrf-wa" title="Mandar este resumen en texto por WhatsApp" onclick="opsRfAcc.whatsapp()">' + svg('wa') + ' Compartir por WhatsApp</button>'
      + '<button class="opsrf-btn opsrf-sec" title="Bajar el resumen como imagen para mandarla" onclick="opsRfAcc.imagen()">' + svg('img') + ' Descargar imagen</button></div></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;align-items:center">'
      + '<div style="position:relative;flex:1;min-width:200px;max-width:340px"><span style="position:absolute;left:9px;top:8px;color:#94a3b8">' + svg('buscar', 15) + '</span><input class="opsrf-in" style="width:100%;box-sizing:border-box;padding-left:30px" placeholder="Buscar estación, folio o técnico" value="' + esc(st.q) + '" oninput="opsRfAcc.buscar(this.value)" id="opsrf-q"></div>'
      + '<select class="opsrf-in" title="Cliente" onchange="opsRfAcc.cliente(this.value)"><option value="todos">Todos los clientes</option><option value="petro"' + (st.cliente === 'petro' ? ' selected' : '') + '>Petro Seven</option>' + (oxxoActivo ? '<option value="oxxo"' + (st.cliente === 'oxxo' ? ' selected' : '') + '>OXXO GAS (Fracttal)</option>' : '') + '</select>'
      + '<select class="opsrf-in" title="Plaza" onchange="opsRfAcc.plaza(this.value)"><option value="todas">Todas las plazas</option>' + PLAZAS.map(function (p) { return '<option' + (st.plaza === p ? ' selected' : '') + '>' + p + '</option>'; }).join('') + '</select></div>'
      + '<div class="opsrf-tabs"><button class="opsrf-tab" style="' + (st.tab === 'todos' ? 'border-color:#1D2E73;color:#1D2E73' : '') + '" onclick="opsRfAcc.tab(\'todos\')">Todos <b style="background:#e2e8f0">' + total + '</b></button>'
      + GRUPOS.map(function (g) { var n = datos[g.id].length; return n ? '<button class="opsrf-tab" style="' + (st.tab === g.id ? 'border-color:' + g.bar + ';color:' + g.fg : '') + '" onclick="opsRfAcc.tab(\'' + g.id + '\')">' + esc(g.tit) + ' <b style="background:' + g.bg + ';color:' + g.fg + '">' + n + '</b></button>' : ''; }).join('') + '</div>'
      + (total ? GRUPOS.filter(function (g) { return st.tab === 'todos' || st.tab === g.id; }).map(function (g) { return grupo(g, datos[g.id], gest); }).join('')
        : '<div class="opsrf-vacio">' + svg('listo', 34) + '<div style="margin-top:8px;font-weight:800;color:#166534">No hay folios pendientes' + (st.q || st.cliente !== 'todos' || st.plaza !== 'todas' ? ' con este filtro' : '') + '.</div></div>');
    var q = document.getElementById('opsrf-q');
    if (q && st.enfocar) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); st.enfocar = false; }
  }
  function parar() { if (st.timer) { clearInterval(st.timer); st.timer = null; } }

  // ── Compartir ──
  function textoWhatsApp() {
    var d = armar(), ahora = new Date();
    var l = ['*RESUMEN DE FOLIOS*', ahora.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + ahora.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })];
    GRUPOS.forEach(function (g) {
      var lista = d[g.id]; if (!lista.length) return;
      l.push(''); l.push('*' + g.tit.toUpperCase() + ' (' + lista.length + ')*');
      if (g.id === 'listo') { l.push(lista.map(function (f) { return f.estacion || f.folioClienteId; }).join(' · ')); return; }
      lista.forEach(function (f) {
        var tec = tecNombres(f);
        l.push('• *' + (f.estacion || 'Sin estación') + '*' + (f.prioridad ? ' (' + f.prioridad + ')' : '') + ' — ' + cuando(f, g.id));
        l.push('   ' + [String(f.comentarios || '').replace(/\s+/g, ' ').slice(0, 90), f.folioClienteId, tec || 'SIN TÉCNICO'].filter(Boolean).join(' · '));
        if (g.id === 'quedo') l.push('   Falta: ' + f.pendienteQueda.texto);
      });
    });
    return l.join('\n');
  }
  function recorta(ctx, t, w) { t = String(t || ''); if (ctx.measureText(t).width <= w) return t; while (t.length && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  function imagen() {
    var d = armar(), W = 900, ahora = new Date();
    var grupos = GRUPOS.filter(function (g) { return d[g.id].length; });
    var H = 100 + grupos.reduce(function (s, g) { return s + 58 + (g.id === 'listo' ? 36 : d[g.id].length * 58) + 14; }, 0) + 30;
    var cv = document.createElement('canvas'); cv.width = W * 2; cv.height = H * 2;
    var x = cv.getContext('2d'); x.scale(2, 2);
    x.fillStyle = '#f8fafc'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#1D2E73'; x.fillRect(0, 0, W, 80);
    x.fillStyle = '#fff'; x.font = 'bold 26px Arial'; x.fillText('Resumen de folios', 28, 38);
    x.font = '15px Arial'; x.fillStyle = '#C7CEE0';
    x.fillText(ahora.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + ahora.toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }) + ' · Hedma Tecnocontrol', 28, 62);
    var y = 100;
    grupos.forEach(function (g) {
      var lista = d[g.id];
      x.fillStyle = g.bg; x.fillRect(20, y, W - 40, 48); x.fillStyle = g.bar; x.fillRect(20, y, 6, 48);
      x.fillStyle = g.fg; x.font = 'bold 19px Arial'; x.fillText(g.tit, 40, y + 31);
      x.font = 'bold 19px Arial'; x.textAlign = 'right'; x.fillText(String(lista.length), W - 36, y + 31); x.textAlign = 'left';
      y += 58;
      if (g.id === 'listo') {
        x.fillStyle = '#166534'; x.font = '15px Arial';
        x.fillText(recorta(x, lista.map(function (f) { return f.estacion || f.folioClienteId; }).join(' · '), W - 80), 40, y + 18); y += 36;
      } else {
        lista.forEach(function (f) {
          var t = cuando(f, g.id), tec = tecNombres(f);
          x.fillStyle = '#ffffff'; x.fillRect(20, y - 4, W - 40, 54);
          x.fillStyle = '#0f172a'; x.font = 'bold 16px Arial';
          x.fillText(recorta(x, (f.prioridad ? f.prioridad + '  ' : '') + (f.estacion || 'Sin estación'), 560), 40, y + 16);
          x.font = 'bold 14px Arial'; x.fillStyle = g.id === 'tarde' ? '#b91c1c' : g.id === 'hoy' ? '#c2410c' : '#475569';
          x.textAlign = 'right'; x.fillText(t, W - 36, y + 16); x.textAlign = 'left';
          x.font = '13px Arial'; x.fillStyle = g.id === 'quedo' ? '#5b21b6' : '#475569';
          var sub = g.id === 'quedo' ? 'Falta: ' + f.pendienteQueda.texto : String(f.comentarios || '').replace(/\s+/g, ' ');
          x.fillText(recorta(x, [sub, f.folioClienteId, tec || 'SIN TÉCNICO'].filter(Boolean).join('  ·  '), W - 80), 40, y + 38);
          y += 58;
        });
      }
      y += 14;
    });
    var nombre = 'Resumen folios ' + ahora.toISOString().slice(0, 10) + '.png';
    cv.toBlob(function (b) {
      if (!b) { alert('No se pudo generar la imagen. Intenta de nuevo.'); return; }
      // 23-dic-2026: en computadora siempre se descarga (en Mac abría el menú de compartir y no bajaba nada).
      // En celular se abre compartir; si no se puede, también se descarga.
      var movil = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent), file = null;
      try { file = new File([b], nombre, { type: 'image/png' }); } catch (e) {}
      if (movil && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'Resumen de folios' }).catch(function (e) { if (!e || e.name !== 'AbortError') bajar(b, nombre); });
        return;
      }
      bajar(b, nombre);
    }, 'image/png');
  }
  function bajar(b, nombre) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = nombre; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 10000);
  }

  // ── «Quedó algo pendiente» ──
  function modalQueda(id) {
    var f = folioPorId(id); if (!f) return;
    var a = api(); if (!a.puedeGestionar()) { alert('Solo un administrativo de Operaciones puede marcar pendientes.'); return; }
    var m = document.createElement('div'); m.id = 'opsrf-modal';
    m.innerHTML = '<div class="c"><div style="font-size:17px;font-weight:800;color:#5b21b6">Quedó algo pendiente</div>'
      + '<div style="font-size:13px;color:#475569;margin-top:4px"><b>' + esc(f.estacion || '') + '</b> · ' + esc(f.folioClienteId || '') + '</div>'
      + '<textarea id="opsrf-txt" placeholder="¿Qué falta? Ejemplo: revisar cableado del dispensario 5">' + esc((f.pendienteQueda && !f.pendienteQueda.resuelto && f.pendienteQueda.texto) || '') + '</textarea>'
      + '<div id="opsrf-err" style="font-size:12px;color:#b91c1c;min-height:16px"></div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px"><button class="opsrf-btn opsrf-sec" id="opsrf-no">Cancelar</button><button class="opsrf-btn" style="background:#7c3aed;color:#fff" id="opsrf-si">Guardar</button></div></div>';
    document.body.appendChild(m);
    var ta = m.querySelector('#opsrf-txt'); ta.focus();
    ta.oninput = function () { m.querySelector('#opsrf-err').textContent = ''; };
    m.querySelector('#opsrf-no').onclick = function () { m.remove(); };
    m.onclick = function (e) { if (e.target === m) m.remove(); };
    m.querySelector('#opsrf-si').onclick = function () {
      var t = ta.value.trim();
      if (t.length < 4) { m.querySelector('#opsrf-err').textContent = 'Escribe qué falta.'; return; }
      var b = this; b.disabled = true; b.textContent = 'Guardando…';
      var pq = { texto: t, por: a.nombre(), en: new Date().toISOString(), resuelto: false };
      a.actualizar(id, { pendienteQueda: pq }, 'Quedó pendiente: ' + t)
        .then(function () { m.remove(); pintar(); })
        .catch(function (e) { b.disabled = false; b.textContent = 'Guardar'; m.querySelector('#opsrf-err').textContent = 'No se pudo guardar: ' + (e.message || e); });
    };
  }
  function yaQuedo(id) {
    var f = folioPorId(id), a = api(); if (!f || !f.pendienteQueda) return;
    if (!confirm('¿Ya se hizo lo que faltaba en ' + (f.estacion || 'este folio') + '?\n\nFalta: ' + f.pendienteQueda.texto)) return;
    var pq = Object.assign({}, f.pendienteQueda, { resuelto: true, resueltoPor: a.nombre(), resueltoEn: new Date().toISOString() });
    a.actualizar(id, { pendienteQueda: pq }, 'Ya quedó lo pendiente: ' + f.pendienteQueda.texto)
      .then(pintar).catch(function (e) { alert('No se pudo guardar: ' + (e.message || e)); });
  }

  var tBuscar = null;
  window.opsRfAcc = {
    ver: function (id) { api().abrirFolio(id); },
    queda: modalQueda,
    yaQuedo: yaQuedo,
    tab: function (t) { st.tab = t; pintar(); },
    cliente: function (v) { st.cliente = v; st.pag = {}; pintar(); },
    plaza: function (v) { st.plaza = v; st.pag = {}; pintar(); },
    buscar: function (v) { st.q = v; st.pag = {}; clearTimeout(tBuscar); tBuscar = setTimeout(function () { st.enfocar = true; pintar(); }, 250); },
    mas: function (g) { st.pag[g] = (st.pag[g] || POR_PAGINA) + POR_PAGINA; pintar(); },
    whatsapp: function () { window.open('https://wa.me/?text=' + encodeURIComponent(textoWhatsApp()), '_blank', 'noopener'); },
    imagen: imagen
  };

  window.opsResumenFolios = {
    render: function (contId) {
      st.cont = contId || 'ops-tab-content'; st.intentos = 0;
      parar(); pintar();
      st.timer = setInterval(function () { if (!document.getElementById('opsrf-css') || !document.querySelector('.opsrf-top')) { parar(); return; } if (!document.getElementById('opsrf-modal')) pintar(); }, 60000);
    },
    texto: textoWhatsApp,
    _estado: st
  };
})();
