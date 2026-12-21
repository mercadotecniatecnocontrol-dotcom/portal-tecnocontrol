/* ══════════════════════════════════════════════════════════════════════
   empresas.js — Selector de empresa para todo el portal (21-dic-2026)
   Regla: la información se separa siempre por empresa (Portal, caja chica,
   plataforma fiscal y lo demás). Este archivo es la ÚNICA fuente del
   catálogo de empresas y de la empresa elegida.

   · Pone el selector "Empresa" debajo del logo del menú lateral.
   · Recuerda la empresa elegida en este navegador.
   · Avisa a los módulos cuando cambia (evento 'tc-empresa').

   Uso desde cualquier módulo:
     tcEmpresa.LISTA                 → [{nombre, color}]  (orden alfabético)
     tcEmpresa.actual()              → '' (todas) o el nombre elegido
     tcEmpresa.coincide(valor)       → true si el registro es de la empresa elegida
                                       (registro sin empresa = TECNOCONTROL)
     tcEmpresa.opcionesHTML(valor)   → <option>s para un <select> de formulario
     tcEmpresa.porDefecto()          → empresa para un registro nuevo
     tcEmpresa.chip(nombre)          → etiqueta de color con el nombre
     tcEmpresa.alCambiar(fn)         → fn(nombre) cada vez que cambia
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.tcEmpresa) return;

  var CLAVE = 'tc_empresa';
  var SIN_EMPRESA = 'TECNOCONTROL';           // lo que ya existía antes de separar por empresa
  // Colores: Tecnocontrol azul, JOMAR amarillo, VH verde, TECNOLAB dorado, AKURIS azul eléctrico.
  // Las demás aún no tienen color definido: van en gris.
  var LISTA = [
    { nombre: 'AKURIS', color: '#0066FF' },
    { nombre: 'DESARROLLOS', color: '#64748B' },
    { nombre: 'JOMAR', color: '#EAB308' },
    { nombre: 'MARTIN DE LA O', color: '#64748B' },
    { nombre: 'NOKA', color: '#64748B' },
    { nombre: 'OXXO GAS', color: '#64748B' },
    { nombre: 'PALOMA PINEDO', color: '#64748B' },
    { nombre: 'TECNO2.0', color: '#64748B' },
    { nombre: 'TECNOCONTROL', color: '#1D2E73' },
    { nombre: 'TECNOLAB', color: '#B8860B' },
    { nombre: 'VH', color: '#16A34A' },
    { nombre: 'WIL TECH', color: '#64748B' }
  ];

  var norm = function (t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase(); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function buscar(n) { var k = norm(n); return LISTA.find(function (e) { return norm(e.nombre) === k; }) || null; }
  function color(n) { var e = buscar(n); return e ? e.color : '#94A3B8'; }

  var actual = '';
  try { var g = localStorage.getItem(CLAVE); if (g && buscar(g)) actual = buscar(g).nombre; } catch (e) {}
  var oyentes = [];

  function fijar(n) {
    var e = n ? buscar(n) : null;
    actual = e ? e.nombre : '';
    try { if (actual) localStorage.setItem(CLAVE, actual); else localStorage.removeItem(CLAVE); } catch (er) {}
    pintarBoton();
    oyentes.slice().forEach(function (fn) { try { fn(actual); } catch (er) { console.warn('[empresa]', er); } });
    try { window.dispatchEvent(new CustomEvent('tc-empresa', { detail: { empresa: actual } })); } catch (er) {}
  }

  function chip(n) {
    var nom = n || SIN_EMPRESA, c = color(nom);
    return '<span title="Empresa" style="display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;border-radius:100px;padding:2px 8px;white-space:nowrap;background:' + c + '1A;color:' + (c === '#EAB308' ? '#854D0E' : c) + '"><i style="width:7px;height:7px;border-radius:50%;background:' + c + '"></i>' + esc(nom) + '</span>';
  }

  window.tcEmpresa = {
    LISTA: LISTA,
    SIN_EMPRESA: SIN_EMPRESA,
    actual: function () { return actual; },
    fijar: fijar,
    color: color,
    chip: chip,
    nombre: function (v) { var e = buscar(v); return e ? e.nombre : (v ? String(v) : SIN_EMPRESA); },
    coincide: function (v) { return !actual || norm(v || SIN_EMPRESA) === norm(actual); },
    porDefecto: function () { return actual || SIN_EMPRESA; },
    opcionesHTML: function (v) {
      var sel = v ? (buscar(v) ? buscar(v).nombre : v) : (actual || SIN_EMPRESA);
      return LISTA.map(function (e) { return '<option value="' + esc(e.nombre) + '"' + (e.nombre === sel ? ' selected' : '') + '>' + esc(e.nombre) + '</option>'; }).join('');
    },
    alCambiar: function (fn) { if (typeof fn === 'function') oyentes.push(fn); }
  };

  // ── Selector en el menú lateral ──
  function css() {
    if (document.getElementById('tce-css')) return;
    var s = document.createElement('style'); s.id = 'tce-css';
    s.textContent =
      '#tce-box{margin:6px 4px 10px;position:relative}' +
      '#tce-box small{display:block;font-size:9.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.65);margin:0 0 4px 4px}' +
      '#tce-btn{width:100%;display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.12);color:#fff;font:700 12.5px inherit;font-family:inherit;cursor:pointer;text-align:left}' +
      '#tce-btn:hover{background:rgba(255,255,255,.2)}' +
      '#tce-btn i{width:10px;height:10px;border-radius:50%;flex-shrink:0;box-shadow:0 0 0 2px rgba(255,255,255,.6)}' +
      '#tce-btn span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
      '#tce-menu{position:absolute;left:0;right:0;top:100%;margin-top:4px;background:#fff;border-radius:12px;box-shadow:0 12px 32px rgba(15,23,42,.28);padding:6px;z-index:1000;max-height:60vh;overflow:auto}' +
      '#tce-menu button{width:100%;display:flex;align-items:center;gap:8px;padding:8px 10px;border:0;background:none;border-radius:8px;font:600 12.5px inherit;font-family:inherit;color:#0A1628;cursor:pointer;text-align:left}' +
      '#tce-menu button:hover{background:#F1F5F9}#tce-menu button.on{background:#EEF2FF;color:#1D2E73;font-weight:800}' +
      '#tce-menu button i{width:9px;height:9px;border-radius:50%;flex-shrink:0}' +
      '#tce-menu hr{border:0;border-top:1px solid #E2E8F0;margin:4px 0}';
    document.head.appendChild(s);
  }
  function pintarBoton() {
    var b = document.getElementById('tce-btn'); if (!b) return;
    var c = actual ? color(actual) : 'conic-gradient(#1D2E73 0 25%,#EAB308 0 50%,#16A34A 0 75%,#B8860B 0)';
    b.innerHTML = '<i style="background:' + c + '"></i><span>' + esc(actual || 'Todas las empresas') + '</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
    b.title = actual ? 'Viendo solo la información de ' + actual + '. Clic para cambiar.' : 'Viendo la información de todas las empresas. Clic para elegir una.';
  }
  function cerrarMenu() { var m = document.getElementById('tce-menu'); if (m) m.remove(); document.removeEventListener('click', fuera, true); }
  function fuera(e) { var box = document.getElementById('tce-box'); if (box && !box.contains(e.target)) cerrarMenu(); }
  function abrirMenu() {
    if (document.getElementById('tce-menu')) { cerrarMenu(); return; }
    var m = document.createElement('div'); m.id = 'tce-menu';
    m.innerHTML = '<button data-e=""' + (!actual ? ' class="on"' : '') + '><i style="background:conic-gradient(#1D2E73 0 25%,#EAB308 0 50%,#16A34A 0 75%,#B8860B 0)"></i>Todas las empresas</button><hr>' +
      LISTA.map(function (e) { return '<button data-e="' + esc(e.nombre) + '"' + (actual === e.nombre ? ' class="on"' : '') + '><i style="background:' + e.color + '"></i>' + esc(e.nombre) + '</button>'; }).join('');
    m.querySelectorAll('[data-e]').forEach(function (b) { b.onclick = function (ev) { ev.stopPropagation(); cerrarMenu(); fijar(b.getAttribute('data-e')); }; });
    document.getElementById('tce-box').appendChild(m);
    setTimeout(function () { document.addEventListener('click', fuera, true); }, 0);
  }
  function ponerSelector() {
    if (document.getElementById('tce-box')) return;
    var logo = document.querySelector('.sidebar .sidebar-logo'); if (!logo) return;
    css();
    var box = document.createElement('div'); box.id = 'tce-box';
    box.innerHTML = '<small>Empresa</small><button type="button" id="tce-btn"></button>';
    logo.insertAdjacentElement('afterend', box);
    document.getElementById('tce-btn').onclick = abrirMenu;
    pintarBoton();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ponerSelector); else ponerSelector();
  setInterval(ponerSelector, 2000);
})();
