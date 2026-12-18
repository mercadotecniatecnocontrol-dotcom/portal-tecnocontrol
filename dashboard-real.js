// ═════════════════════════════════════════════════════════════════
//  dashboard-real.js — Portal Operativo Tecnocontrol  (2-dic-2026)
// ═════════════════════════════════════════════════════════════════
//  La pantalla principal (Dashboard) ya NO cuenta las "actividades".
//  Cada departamento se mide con su trabajo real, leído de Supabase:
//
//    Operaciones  → folios de servicio            (ops_folios)
//    Almacén      → pedidos de surtido            (surtidos)
//    Compras      → requisiciones                 (compras_requisiciones)
//    Flotilla     → solicitudes de vehículos      (flotilla_solicitudes)
//    Ventas       → oportunidades del CRM         (crm_oportunidades)
//    Pagos        → viáticos + cuentas por pagar  (ops_solicitudes_viaticos, pagos_cuentas_por_pagar)
//    Cobranza     → cuentas por cobrar            (cuentas_por_cobrar)
//    RH           → permisos y vacaciones         (rh_solicitudes_ausencia)
//    Gestoría     → trámites y partidas vendidas  (ops_gest_agenda, ops_gestoria_ventas)
//    Inventarios  → campañas de conteo            (inv_conteos)
//    Marketing    → publicaciones de la parrilla  (mkt_parrilla)
//    Egresos      → registros de egresos          (egresos_registros)
//    Contabilidad → registros contables           (conta_registros)
//
//  Cada registro cae en: Terminado, En proceso o Pendiente.
//  Lo cancelado/rechazado NO cuenta (no es trabajo pendiente ni hecho).
//  Áreas sin módulo propio todavía se muestran como "Sin módulo propio".
//
//  API: window.dashRealRender({ misAreas })   (lo llama renderDashboard en index.html)
// ═════════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (window.dashRealRender) return;

  var DEPTOS = [], ICONS = [], COLORES = [];   // vienen de index.html (script module) en cada render
  var CACHE_MS = 120000;       // 2 minutos
  var _cache = null, _cacheEn = 0, _cargando = null, _timer = null;

  function si(v) { return v === true || /^(s[ií]|true|1|yes)$/i.test(String(v == null ? '' : v).trim()); }
  function low(v) { return String(v == null ? '' : v).trim().toLowerCase(); }

  // ── Fuentes reales por departamento ──
  // doc: colección dentro de ops_docs (campos jsonb) · tabla: tabla tipada de Supabase
  // sel: columnas mínimas · cls(fila) → 'done' | 'proc' | 'pend' | null (no cuenta)
  var FUENTES = {
    'Operaciones': { txt: 'Folios de servicio', partes: [{ doc: 'ops_folios',
      sel: 's:datos->>fechaSolucion,c:datos->>cancelado,i:datos->>iniciadoEn',
      cls: function (r) { if (si(r.c)) return null; if (r.s) return 'done'; if (r.i) return 'proc'; return 'pend'; } }] },
    'Almacén': { txt: 'Pedidos de surtido', partes: [{ tabla: 'surtidos', sel: 'estado',
      cls: function (r) { var e = low(r.estado);
        if (e === 'cancelado') return null;
        if (e === 'entregado' || e === 'finalizado') return 'done';
        if (e === 'pendiente' || e === 'esperando_autorizacion' || !e) return 'pend';
        return 'proc'; } }] },
    'Compras': { txt: 'Requisiciones de compra', partes: [{ tabla: 'compras_requisiciones', sel: 'estatus',
      cls: function (r) { var e = low(r.estatus);
        if (e === 'rechazada' || e === 'cancelada') return null;
        if (e === 'recibida' || e === 'cerrada_externa') return 'done';
        if (e === 'pendiente' || !e) return 'pend';
        return 'proc'; } }] },
    'Flotilla': { txt: 'Solicitudes de vehículos', partes: [{ tabla: 'flotilla_solicitudes', sel: 'estado',
      cls: function (r) { var e = low(r.estado);
        if (e === 'rechazada' || e === 'cancelada') return null;
        if (e === 'cerrada') return 'done';
        if (e === 'solicitud' || !e) return 'pend';
        return 'proc'; } }] },
    'Ventas': { txt: 'Oportunidades del CRM', partes: [{ doc: 'crm_oportunidades', sel: 'e:datos->>etapa',
      cls: function (r) { var e = low(r.e);
        if (/cancel|perdid/.test(e)) return null;
        if (/cerrad|ganad/.test(e)) return 'done';
        if (e === 'prospecto' || !e) return 'pend';
        return 'proc'; } }] },
    'Pagos': { txt: 'Viáticos y cuentas por pagar', partes: [
      { tabla: 'ops_solicitudes_viaticos', sel: 'estatus',
        cls: function (r) { var e = low(r.estatus);
          if (e === 'cancelada' || e === 'rechazada') return null;
          if (e === 'pagada') return 'done';
          if (e === 'pendiente' || !e) return 'pend';
          return 'proc'; } },
      { doc: 'pagos_cuentas_por_pagar', sel: 'e:datos->>estatusPago',
        cls: function (r) { var e = low(r.e);
          if (/cancel/.test(e)) return null;
          if (/pagad/.test(e)) return 'done';
          if (/parcial|program/.test(e)) return 'proc';
          return 'pend'; } }] },
    'Cobranza': { txt: 'Cuentas por cobrar', partes: [{ doc: 'cuentas_por_cobrar', sel: 'e:datos->>estado',
      cls: function (r) { var e = low(r.e);
        if (e === 'incobrable' || /cancel/.test(e)) return null;
        if (e === 'pagada') return 'done';
        if (e === 'parcial') return 'proc';
        return 'pend'; } }] },
    'Recursos Humanos': { txt: 'Permisos y vacaciones', partes: [{ tabla: 'rh_solicitudes_ausencia', sel: 'estatus',
      cls: function (r) { var e = low(r.estatus);
        if (e === 'rechazada' || e === 'cancelada') return null;
        if (e === 'aprobada') return 'done';
        if (e === 'preautorizada') return 'proc';
        return 'pend'; } }] },
    'Gestoría': { txt: 'Trámites y servicios vendidos', partes: [
      { doc: 'ops_gest_agenda', sel: 'e:datos->>estatus',
        cls: function (r) { var e = low(r.e);
          if (e === 'cancelado') return null;
          if (e === 'entregado') return 'done';
          if (e === 'pendiente' || !e) return 'pend';
          return 'proc'; } },
      { doc: 'ops_gestoria_ventas', sel: 'p:datos->partidas', multi: function (r) { return Array.isArray(r.p) ? r.p : []; },
        cls: function (p) { var e = low(p && p.estatus);
          if (e === 'cancelado') return null;
          if (e === 'entregado') return 'done';
          if (e === 'pendiente' || !e) return 'pend';
          return 'proc'; } }] },
    'Inventarios': { txt: 'Campañas de conteo', partes: [{ tabla: 'inv_conteos', sel: 'estatus',
      cls: function (r) { var e = low(r.estatus);
        if (/cancel/.test(e)) return null;
        if (e === 'cerrado') return 'done';
        return 'proc'; } }] },
    'Marketing': { txt: 'Publicaciones de la parrilla', partes: [{ doc: 'mkt_parrilla', sel: 'f:datos->>fecha',
      cls: function (r) { var hoy = new Date().toISOString().slice(0, 10);
        if (!r.f) return 'pend';
        return String(r.f).slice(0, 10) <= hoy ? 'done' : 'pend'; } }] },
    'Egresos': { txt: 'Registros de egresos', partes: [{ doc: 'egresos_registros', sel: 's:datos->>soporteCompleto',
      cls: function (r) { return si(r.s) ? 'done' : 'pend'; } }] },
    'Contabilidad': { txt: 'Registros contables', partes: [{ doc: 'conta_registros',
      sel: 'a:datos->>conciliada,b:datos->>sinAjustes,c:datos->>saldoConciliado,d:datos->>registroActualizado,e:datos->>conciliadoFiscal',
      cls: function (r) { return (si(r.a) || si(r.b) || si(r.c) || si(r.d) || si(r.e)) ? 'done' : 'pend'; } }] }
  };
  window.DASH_FUENTES = FUENTES;

  function cliente() {
    var x = (typeof window.tcSb === 'function') ? window.tcSb() : (window.tcSb || window.tcSupabase);
    return Promise.resolve(x).then(function (c) { c = c || window.tcSupabase; if (!c || !c.from) throw new Error('Supabase no disponible'); return c; });
  }

  // Lee todas las filas (en bloques de 1000) solo con las columnas necesarias
  async function leerParte(c, p) {
    var filas = [], desde = 0;
    for (var i = 0; i < 100; i++) {
      var q = p.doc
        ? c.from('ops_docs').select(p.sel).eq('coleccion', p.doc)
        : c.from(p.tabla).select(p.sel);
      var r = await q.range(desde, desde + 999);
      if (r.error) throw r.error;
      filas = filas.concat(r.data || []);
      if (!r.data || r.data.length < 1000) break;
      desde += 1000;
    }
    return filas;
  }

  async function contarDepto(c, cfg) {
    var res = { t: 0, done: 0, proc: 0, pend: 0, error: null };
    for (var i = 0; i < cfg.partes.length; i++) {
      var p = cfg.partes[i];
      try {
        var filas = await leerParte(c, p);
        if (p.multi) filas = [].concat.apply([], filas.map(p.multi));
        filas.forEach(function (f) { var k = p.cls(f); if (k) { res[k]++; res.t++; } });
      } catch (e) {
        res.error = (e && e.message) || String(e);
        console.warn('[dashboard-real]', cfg.txt, res.error);
      }
    }
    return res;
  }

  async function cargar(forzar) {
    if (!forzar && _cache && (Date.now() - _cacheEn) < CACHE_MS) return _cache;
    if (_cargando) return _cargando;
    _cargando = (async function () {
      var c = await cliente(), out = {};
      var nombres = Object.keys(FUENTES);
      var datos = await Promise.all(nombres.map(function (n) { return contarDepto(c, FUENTES[n]); }));
      nombres.forEach(function (n, i) { out[n] = datos[i]; });
      _cache = out; _cacheEn = Date.now();
      return out;
    })();
    try { return await _cargando; } finally { _cargando = null; }
  }

  // ── Íconos SVG (sin emojis) ──
  var SVG = {
    total: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/></svg>',
    done: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
    proc: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    pend: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><circle cx="12" cy="12" r="9"/></svg>'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]; }); }
  function pct(d) { return d && d.t > 0 ? Math.round(d.done / d.t * 100) : 0; }
  function idCanvas(a) { return 'cv-' + a.replace(/\s/g, '_'); }

  function pintarSkeleton() {
    var strip = document.getElementById('kpi-strip');
    if (strip && !strip.dataset.real) strip.innerHTML = ['blue', 'teal', 'purple', 'orange'].map(function (c) {
      return '<div class="kpi-card ' + c + '" style="opacity:.55"><div class="kpi-label">Cargando…</div><div class="kpi-value">—</div><div class="kpi-sub">Leyendo el trabajo real de cada área</div></div>';
    }).join('');
    var cards = document.getElementById('dash-cards');
    if (cards && !cards.dataset.real) cards.innerHTML = DEPTOS.map(function (a) {
      return '<div class="dept-card" style="opacity:.5"><div class="chart-container"><div class="perc-center">…</div></div><div class="dept-name">' + ICONS[DEPTOS.indexOf(a)] + ' ' + esc(a) + '</div><div class="stat-line"><span>Cargando</span><b>—</b></div></div>';
    }).join('');
  }

  function pintar(datos, misAreas) {
    var visibles = DEPTOS.filter(function (a) { return FUENTES[a] && (!misAreas || misAreas.indexOf(a) >= 0); });
    var T = { t: 0, done: 0, proc: 0, pend: 0 };
    visibles.forEach(function (a) { var d = datos[a]; if (!d) return; T.t += d.t; T.done += d.done; T.proc += d.proc; T.pend += d.pend; });
    var p = T.t > 0 ? Math.round(T.done / T.t * 100) : 0;

    var strip = document.getElementById('kpi-strip');
    if (strip) {
      strip.dataset.real = '1';
      strip.innerHTML =
        '<div class="kpi-card blue" title="Suma de los trabajos reales de cada área (folios, pedidos, requisiciones, solicitudes…). Lo cancelado no cuenta."><div class="kpi-label">Trabajos totales</div><div class="kpi-value">' + T.t + '</div><div class="kpi-sub">Trabajo real de las áreas</div><div class="kpi-icon">' + SVG.total + '</div></div>' +
        '<div class="kpi-card teal" title="Trabajos ya terminados: entregados, cerrados, pagados, resueltos."><div class="kpi-label">Terminados</div><div class="kpi-value">' + T.done + '</div><div class="kpi-sub">' + p + '% de cumplimiento</div><div class="kpi-icon">' + SVG.done + '</div></div>' +
        '<div class="kpi-card purple" title="Trabajos que ya se empezaron pero no se terminan."><div class="kpi-label">En proceso</div><div class="kpi-value">' + T.proc + '</div><div class="kpi-sub">Trabajos activos</div><div class="kpi-icon">' + SVG.proc + '</div></div>' +
        '<div class="kpi-card orange" title="Trabajos que nadie ha empezado todavía."><div class="kpi-label">Pendientes</div><div class="kpi-value">' + T.pend + '</div><div class="kpi-sub">Sin arrancar</div><div class="kpi-icon">' + SVG.pend + '</div></div>';
    }

    var cards = document.getElementById('dash-cards');
    if (cards) {
      cards.dataset.real = '1';
      cards.innerHTML = DEPTOS.map(function (a) {
        var cfg = FUENTES[a], d = datos[a], ic = ICONS[DEPTOS.indexOf(a)], rh = a === 'Recursos Humanos' ? ' rh-card' : '';
        if (!cfg) {
          return '<div class="dept-card' + rh + '" onclick="verArea(\'' + a + '\')" title="Esta área todavía no tiene un módulo propio con trabajo que medir." style="opacity:.6">' +
            '<div class="chart-container"><div class="perc-center" style="font-size:12px">—</div></div>' +
            '<div class="dept-name">' + ic + ' ' + esc(a) + '</div>' +
            '<div class="stat-line"><span style="background:#e2e8f0;color:#475569;border-radius:99px;padding:2px 8px;font-size:10px;font-weight:700">Sin módulo propio</span></div></div>';
        }
        var err = d && d.error ? '<div class="stat-line"><span style="background:#fee2e2;color:#b91c1c;border-radius:99px;padding:2px 8px;font-size:10px;font-weight:700" title="' + esc(d.error) + '">No se pudo leer</span></div>' : '';
        var vacio = d && !d.error && d.t === 0 ? '<div class="stat-line"><span style="color:#64748b;font-size:11px">Aún no hay registros</span></div>' : '';
        return '<div class="dept-card' + rh + '" onclick="verArea(\'' + a + '\')" title="Se mide con: ' + esc(cfg.txt) + '">' +
          '<div class="chart-container"><canvas id="' + idCanvas(a) + '"></canvas><div class="perc-center">' + pct(d) + '%</div></div>' +
          '<div class="dept-name">' + ic + ' ' + esc(a) + '</div>' +
          '<div style="font-size:10px;color:#64748b;text-align:center;margin:-4px 0 6px">' + esc(cfg.txt) + '</div>' +
          '<div class="stat-line"><span>Total</span><b>' + (d ? d.t : 0) + '</b></div>' +
          '<div class="stat-line"><span>Terminados</span><b style="color:#16a34a">' + (d ? d.done : 0) + '</b></div>' +
          '<div class="stat-line"><span>En proceso</span><b style="color:#a16207">' + (d ? d.proc : 0) + '</b></div>' +
          '<div class="stat-line"><span>Pendientes</span><b style="color:#c2410c">' + (d ? d.pend : 0) + '</b></div>' +
          err + vacio + '</div>';
      }).join('');
    }

    var lista = document.getElementById('dept-list-items');
    if (lista) {
      var orden = DEPTOS.filter(function (a) { return FUENTES[a] && datos[a] && datos[a].t > 0; })
        .sort(function (x, y) { return pct(datos[y]) - pct(datos[x]) || x.localeCompare(y, 'es'); });
      lista.innerHTML = orden.length ? orden.map(function (a) {
        var q = pct(datos[a]);
        return '<div class="dept-list-item" onclick="verArea(\'' + a + '\')" title="' + esc(FUENTES[a].txt) + '">' +
          '<div class="dept-list-name">' + esc(a) + '</div>' +
          '<div class="dept-list-bar"><div class="dept-list-fill" style="width:' + q + '%"></div></div>' +
          '<div class="dept-list-pct">' + q + '%</div></div>';
      }).join('') : '<div style="padding:14px;color:#64748b;font-size:12px">Aún no hay trabajo registrado en las áreas.</div>';
    }

    if (typeof Chart === 'function') DEPTOS.forEach(function (a) {
      var el = document.getElementById(idCanvas(a)), d = datos[a]; if (!el || !d) return;
      var resto = Math.max(d.t - d.done, 0), lleno = d.done > 0 && resto === 0;
      new Chart(el, { type: 'doughnut', data: { datasets: [{ data: [d.done, lleno ? 0.001 : (resto || 0.001)], backgroundColor: [COLORES[DEPTOS.indexOf(a)], '#e8eef7'], borderWidth: 0, borderRadius: lleno ? 0 : 4 }] },
        options: { cutout: '76%', plugins: { legend: { display: false }, tooltip: { enabled: false } }, animation: { duration: 800 } } });
    });
  }

  window.dashRealRender = function (opts) {
    var misAreas = opts && opts.misAreas ? opts.misAreas : null;
    if (opts && opts.deptos) { DEPTOS = opts.deptos; ICONS = opts.icons || []; COLORES = opts.colores || []; }
    if (_cache) pintar(_cache, misAreas); else pintarSkeleton();
    if (_cache && (Date.now() - _cacheEn) < CACHE_MS) return;
    cargar(false).then(function (d) { pintar(d, misAreas); }).catch(function (e) {
      console.error('[dashboard-real]', e);
      var strip = document.getElementById('kpi-strip');
      if (strip) strip.innerHTML = '<div class="kpi-card orange" style="grid-column:1/-1"><div class="kpi-label">No se pudo leer el trabajo real</div><div class="kpi-sub">' + esc(e && e.message || e) + ' — recarga la página.</div></div>';
    });
    // Se refresca solo cada 2 minutos mientras el Dashboard esté abierto
    if (!_timer) _timer = setInterval(function () {
      var sec = document.getElementById('sec-dashboard');
      if (!sec || !sec.classList.contains('active') || document.hidden) return;
      cargar(true).then(function (d) { pintar(d, misAreas); }).catch(function () {});
    }, CACHE_MS);
  };
})();
