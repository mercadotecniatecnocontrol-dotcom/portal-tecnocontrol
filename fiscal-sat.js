/* =====================================================================
 * fiscal-sat.js — Botón "Módulo Fiscal SAT" dentro de Contabilidad
 * 16-dic-2026. La plataforma fiscal es aparte y tiene su propio inicio de
 * sesión; este módulo solo agrega el acceso directo en el encabezado de
 * Indicadores Contabilidad.
 *
 * Para cambiar la dirección (cuando quede fiscal.tecnocontrol.site con
 * Cloudflare), edita FISCAL_SAT_URL aquí abajo.
 * ===================================================================== */
(function () {
  'use strict';
  var FISCAL_SAT_URL = window.FISCAL_SAT_URL || 'http://192.168.0.180:3000/';

  function insertarBoton() {
    var header = document.querySelector('#conta-dashboard .rh-dash-header > div:last-child');
    if (!header) return false;
    if (document.getElementById('btn-fiscal-sat')) return true;
    var b = document.createElement('button');
    b.id = 'btn-fiscal-sat';
    b.type = 'button';
    b.className = 'mkt-add-btn';
    b.style.background = 'linear-gradient(135deg,#0e4b85,#0b3c6c)';
    b.title = 'Abre la plataforma fiscal (inicio de sesión propio)';
    b.textContent = '🏛️ Módulo Fiscal SAT';
    b.addEventListener('click', function () {
      window.open(FISCAL_SAT_URL, '_blank', 'noopener');
    });
    header.insertBefore(b, header.firstChild);
    return true;
  }

  function iniciar() {
    if (insertarBoton()) return;
    var obs = new MutationObserver(function () {
      if (insertarBoton()) obs.disconnect();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
