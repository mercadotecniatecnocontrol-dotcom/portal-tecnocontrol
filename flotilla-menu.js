// flotilla-menu.js — Menú fácil de Flotilla (29-dic-2026)
// 7 botones con nombre a la izquierda: un clic abre la pantalla. Lo relacionado queda arriba, en pestañas.
// NO cambia funciones: cada botón le da clic al original (que sigue existiendo, oculto), así se conservan
// permisos, contadores y ventanas. Un botón nuevo de otro módulo aparece solo en «Más».
// Para volver al menú anterior: quitar la línea de este archivo en index.html.
(function () {
  'use strict';
  if (window.__flMenuCargado) return; window.__flMenuCargado = true;
  var P = {
    hoy: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', veh: 'M5 17h14M3 17V9l3-5h9l4 5h2v8M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z',
    serv: 'M14.7 6.3a4 4 0 015 5L10 21l-5 1 1-5 9.7-9.7z', rev: 'M9 11l3 3 8-8M20 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2h10',
    costo: 'M12 2v20M17 6H9.5a3 3 0 000 6h5a3 3 0 010 6H6', admin: 'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h10M18 18h2M16 4v4M8 10v4M16 16v4',
    mas: 'M5 12h.01M12 12h.01M19 12h.01', sin: 'M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0zM12 9v4M12 17h.01'
  };
  // [id del botón original sin «fl-tb-», nombre, explicación]
  var SEC = [
    ['hoy', 'Hoy', [['panel', 'Cómo vamos hoy', 'Los números de hoy y los vehículos que necesitan atención.'], ['resumen', 'Resumen del mes', 'Los números del mes. También se guardan en PDF.']]],
    ['veh', 'Vehículos', [['ocupacion', 'Cuál está libre', 'Los días libres y ocupados de cada vehículo.'], ['mapa', 'Dónde están', 'El último lugar reportado de cada vehículo.'], ['comis', 'Préstamos', 'Vehículos prestados o entregados de una persona a otra.'], ['renovaciones', 'Papeles por vencer', 'Seguros, tarjetas de circulación y verificaciones.'], ['panorama', 'Historial', 'Qué le han hecho a cada vehículo y quién lo ha usado.'], ['vacunidad', 'Vacaciones', 'Quién debe dejar su vehículo antes de irse de vacaciones.'], ['bajas', 'Bajas', 'Vehículos que ya no se usan.']]],
    ['serv', 'Taller', [['tareas', 'Trabajos', 'Lo que está pendiente, en proceso y terminado.'], ['calendario', 'Calendario', 'Qué día hay solicitudes, pagos y visitas al taller.'], ['reportes', 'Reportes', 'Elige las fechas y descarga los servicios en PDF o Excel.'], ['comisiones', 'Pago al mecánico', 'Los servicios con evidencia y cuánto se le paga.']]],
    ['rev', 'Revisiones', [['chksemanal', 'Revisión de la semana', 'Quién ya revisó su vehículo y qué detalles encontró.'], ['supervision', 'Revisar en persona', 'Llena la hoja de revisión frente al vehículo.'], ['incidencias', 'Problemas y actas', 'Anota un problema con un vehículo y su acta, si lleva.'], ['encasa', 'Siguen en casa', 'Vehículos que en horario laboral no han salido de la casa del técnico.'], ['politicas', 'Reglas', 'Lo que todos deben cumplir al usar un vehículo.']]],
    ['costo', 'Gastos', [['presupuesto', 'Cuánto se gastó', 'Lo gastado este mes y lo que queda del presupuesto.'], ['combustible', 'Gasolina', 'Las cargas de gasolina de cada vehículo.'], ['kmanalisis', 'Kilómetros', 'Avisa si un kilometraje no se ve normal.']]],
    ['admin', 'Ajustes', [['admin', 'Agregar o cambiar', 'Da de alta vehículos, corrige sus datos y revisa usuarios.'], ['dups', 'Vehículo con dos personas', 'Deja cada vehículo con una sola persona.'], ['parrilla', 'Documentos', 'Los archivos guardados de Flotilla.'], ['extras', 'Actividades', 'Muestra u oculta las actividades, arriba de Flotilla.']]]
  ];
  var VISTAS = ' panel resumen ocupacion mapa comis bajas tareas calendario chksemanal presupuesto admin encasa siniestro '; // las demás abren ventana
  var sec = 'hoy', firma = '', pedida = '', listo = false, antes = '';
  function $(id) { return document.getElementById(id); }
  function esVista(id) { return VISTAS.indexOf(' ' + id + ' ') >= 0; }
  function svg(d) { return '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function css() {
    if ($('flm-css')) return;
    var s = document.createElement('style'); s.id = 'flm-css';
    s.textContent = '#flotilla-dashboard .fl-shell{height:auto;min-height:100vh;position:relative}' +
      '#flotilla-dashboard .fl-tb.flm-viejo{position:absolute;left:0;top:0;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);box-shadow:none;pointer-events:none}' +
      '.flm-rail{width:112px;flex-shrink:0;height:100vh;position:sticky;top:0;z-index:200;background:#0A1628;display:flex;flex-direction:column;gap:5px;padding:12px 8px!important;overflow-y:auto}' +
      '.flm-s{position:relative;border:0;border-radius:10px;background:none;color:#D5DDEB;font-family:inherit;font-size:13.5px;font-weight:700;min-height:64px;padding:8px 4px!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;cursor:pointer;flex-shrink:0}' +
      '.flm-s:hover{background:rgba(255,255,255,.12);color:#fff}.flm-s.on{background:#fff;color:#1D2E73}.flm-s.sin{background:#B91C1C;color:#fff;margin-top:8px!important}.flm-s.sin.on{outline:3px solid #fff;outline-offset:-3px}.flm-s.sin.activo{animation:flSinPulseActivo .9s ease-in-out infinite}' +
      '.flm-n{min-width:20px;padding:0 6px!important;border-radius:10px;background:#D92D20;color:#fff;font-size:11.5px;line-height:20px;font-weight:800;text-align:center}.flm-s .flm-n{position:absolute;top:4px;right:10px}' +
      '.flm-u{width:38px;height:38px;border-radius:50%;border:0;background:#24365C;color:#fff;font-family:inherit;font-weight:800;cursor:pointer;margin:auto auto 0!important;flex-shrink:0}' +
      '.flm-col{flex:1;min-width:0;display:flex;flex-direction:column}.flm-bar{position:sticky;top:0;z-index:150;background:#fff;border-bottom:1px solid #E2E8F0;padding:10px 16px!important;height:92px}' +
      '.flm-ts{display:flex;gap:6px;overflow-x:auto}.flm-t{border:0;border-radius:9px;background:#EDF1F8;color:#1E293B;font-family:inherit;font-size:14px;font-weight:700;min-height:42px;padding:0 14px!important;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:7px;flex-shrink:0}' +
      '.flm-t:hover{background:#DDE4F2}.flm-t.on{background:#1D2E73;color:#fff}.flm-d{font-size:13.5px;line-height:20px;color:#475569;margin-top:8px!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '.flm-s:focus-visible,.flm-t:focus-visible,.flm-u:focus-visible{outline:3px solid #60A5FA;outline-offset:-3px}' +
      '#flotilla-dashboard .flm-col .fl-wrap{min-height:calc(100vh - 92px)}#flotilla-dashboard .flm-col .fl-sb{top:92px;height:calc(100vh - 92px)}' +
      '.flm-ley{padding:8px 10px!important;border-top:1px solid #E8EDF5;font-size:11.5px;line-height:1.7;color:#334155;flex-shrink:0}.flm-ley i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px!important}' +
      '@media(min-width:901px){.flm-rail{margin-left:8px!important}}@media(max-width:900px){.flm-rail{width:84px;padding:8px 4px!important}.flm-s{font-size:12px}}@media(prefers-reduced-motion:reduce){.flm-s.activo{animation:none!important}}';
    document.head.appendChild(s);
  }
  // Leer el botón original: ¿existe?, ¿tiene permiso?, ¿trae contador?
  function orig(id) { return $('fl-tb-' + id); }
  function caja(b) { var p = b.parentElement; return p && !p.classList.contains('fl-tb') ? p : null; }
  function visible(b) { var c = b && caja(b); return !!b && b.style.display !== 'none' && !(c && c.style.display === 'none'); }
  function cont(id) {
    var b = orig(id), e = b && b.querySelector('em'), c = b && caja(b); if (!e && c) e = c.querySelector('.fl-tab-cnt,[id$="-badge"]');
    var t = e && e.style.display !== 'none' ? e.textContent.trim() : ''; return t === '0' ? '' : t;
  }
  function secciones() {
    var us = ' siniestro ', out = [];
    SEC.forEach(function (s) { s[2].forEach(function (x) { us += x[0] + ' '; }); var o = s[2].filter(function (x) { return visible(orig(x[0])); }); if (o.length) out.push([s[0], s[1], o]); });
    var ex = [].filter.call(document.querySelectorAll('.fl-tb .fl-tab-btn[id^="fl-tb-"]'), function (b) { return us.indexOf(' ' + b.id.slice(6) + ' ') < 0 && visible(b); }).map(function (b) { return [b.id.slice(6), (b.title || 'Otra opción').split(/[:(—]/)[0].trim(), b.title || '']; });
    if (ex.length) out.push(['mas', 'Más', ex]);
    return out;
  }
  function activa() { var b = document.querySelector('.fl-tb .fl-tab-btn.on'); return b ? b.id.slice(6) : 'siniestro'; } // Siniestros es la única que no se marca
  function seguir() { var a = activa(); if (a === antes) return; antes = a; if (a === 'siniestro') sec = 'sin'; else SEC.forEach(function (s) { s[2].forEach(function (x) { if (x[0] === a) sec = s[0]; }); }); }
  function num(n) { return n ? '<span class="flm-n">' + esc(n) + '</span>' : ''; }
  function pintar() {
    var rail = $('flm-rail'), bar = $('flm-bar'); if (!rail || !bar) return;
    var S = secciones(), act = activa(), bs = orig('siniestro'), av = document.querySelector('#fl-tb-profile .fl-tb-avatar'), al = visible(bs) && bs.classList.contains('fl-sin-activo');
    var r = S.map(function (s) {
      var n = s[2].map(function (x) { return cont(x[0]); }).filter(Boolean); n = n.length > 1 ? String(n.reduce(function (a, x) { return a + (parseInt(x, 10) || 0); }, 0)) : n[0];
      return '<button type="button" class="flm-s' + (s[0] === sec ? ' on' : '') + '" data-flm="s:' + s[0] + '">' + svg(P[s[0]]) + esc(s[1]) + num(n) + '</button>';
    }).join('') + (visible(bs) ? '<button type="button" class="flm-s sin' + (sec === 'sin' ? ' on' : '') + (al ? ' activo' : '') + '" data-flm="t:siniestro">' + svg(P.sin) + 'Choque</button>' : '') +
      '<button type="button" class="flm-u" data-flm="u" title="Mi usuario" aria-label="Mi usuario">' + esc(av ? av.textContent.trim() : '·') + '</button>';
    var s = S.filter(function (x) { return x[0] === sec; })[0], d = sec === 'sin' ? 'Avisa de un accidente o mira los anteriores.' : 'Elige una opción.';
    var b = '<div class="flm-ts">' + (s ? s[2].map(function (x) { var on = x[0] === act; if (on) d = x[2]; return '<button type="button" class="flm-t' + (on ? ' on' : '') + '" data-flm="t:' + esc(x[0]) + '" title="' + esc(x[2]) + '">' + esc(x[1]) + num(cont(x[0])) + '</button>'; }).join('') : '<b class="flm-t on" style="cursor:default">Choques y accidentes</b>') + '</div><div class="flm-d">' + esc(d) + '</div>';
    if (r + b === firma) return; firma = r + b; rail.innerHTML = r; bar.innerHTML = b;
  }
  function abrir(id) {
    var o = orig(id); if (!o) return; if (esVista(id)) pedida = id; o.click();
    var w = $('area-actividades-wrap'); if (id === 'extras' && window._flExtrasAbiertos && w) w.scrollIntoView({ block: 'start' });
  }
  function clic(ev) {
    var e = ev.target.closest('[data-flm]'); if (!e) return; var d = e.getAttribute('data-flm'), c = document.querySelector('#flotilla-dashboard .fl-shell');
    if (d === 'u') { var p = $('fl-tb-profile'); if (p) p.click(); }
    else if (d.charAt(0) === 't') abrir(d.slice(2));
    else { // un clic en la sección abre de una vez su pantalla principal
      var s = secciones().filter(function (x) { return x[0] === d.slice(2); })[0], v = s && s[2].filter(function (x) { return esVista(x[0]); })[0];
      if (v) abrir(v[0]); if (s) sec = s[0]; antes = activa();
    }
    seguir(); pintar(); if (d !== 'u' && d !== 't:extras' && c && c.getBoundingClientRect().top < 0) c.scrollIntoView({ block: 'start' });
  }
  function montar() {
    var shell = document.querySelector('#flotilla-dashboard .fl-shell'); if (!shell || $('flm-rail')) return;
    var tb = shell.querySelector('.fl-tb'), wrap = shell.querySelector('.fl-wrap'), pie = $('fl-sb-footer'), pend = false; if (!tb || !wrap) return;
    css(); firma = ''; pedida = ''; antes = ''; sec = 'hoy'; listo = false;
    var rail = document.createElement('nav'), col = document.createElement('div'), bar = document.createElement('nav');
    rail.id = rail.className = 'flm-rail'; bar.id = bar.className = 'flm-bar'; col.className = 'flm-col';
    shell.insertBefore(rail, tb); shell.insertBefore(col, wrap); col.appendChild(bar); col.appendChild(wrap); tb.classList.add('flm-viejo'); tb.inert = true;
    if (pie) { var l = document.createElement('div'); l.className = 'flm-ley'; l.innerHTML = [['#22C55E', 'Libre'], ['#EF4444', 'Alguien lo trae'], ['#F59E0B', 'En el taller'], ['#2563EB', 'Fijo con una persona'], ['#8B5CF6', 'Prestado']].map(function (x) { return '<div><i style="background:' + x[0] + '"></i>' + x[1] + '</div>'; }).join(''); pie.parentNode.insertBefore(l, pie); }
    rail.addEventListener('click', clic); bar.addEventListener('click', clic);
    new MutationObserver(function () {
      if (pend) return; pend = true;
      setTimeout(function () {
        pend = false; var f = $('fl-sb-footer');
        // Al terminar de cargar, Flotilla abre sola la pantalla de hoy: se respeta la que la persona ya eligió
        if (!listo && f && f.childElementCount) { listo = true; if (activa() === 'panel' && pedida && pedida !== 'panel') abrir(pedida); }
        seguir(); pintar();
      }, 60);
    }).observe(tb, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'style'] });
    seguir(); pintar();
  }
  function iniciar() { var d = $('flotilla-dashboard'); if (!d) return; new MutationObserver(montar).observe(d, { childList: true }); montar(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
