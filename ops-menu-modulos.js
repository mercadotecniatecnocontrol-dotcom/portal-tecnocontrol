/* ════════════════════════════════════════════════════════════════════
   ops-menu-modulos.js — Módulos dentro del menú de Operaciones (23-dic-2026)
   ────────────────────────────────────────────────────────────────────
   Operaciones se abre a pantalla completa y tapaba sus módulos (Por
   facturar, Informes, OPEX, Garantías, Vales…), que se pintaban atrás.
   Aquí se agregan como botones de su menú izquierdo.

   Cada módulo se pinta en un contenedor propio (#ops-mod-content), junto
   al de operaciones.js (#ops-tab-content), para que las actualizaciones
   en vivo de Operaciones no pinten encima. No modifica operaciones.js.

   API: window.opsMenuModulos.abrir(id) → abre Operaciones en ese módulo.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.opsMenuModulos) return;
  var act = null, vigia = null;

  function el(id) { return document.getElementById(id); }
  function lista(sel) { return Array.prototype.slice.call(document.querySelectorAll('#ops-herramientas-overlay ' + sel)); }
  function nativos() { return lista('.ops-tab-btn'); }
  function botones() { return lista('[data-opsmod]'); }
  function modulos() { return window.tcModulosDe('Operaciones').filter(function (m) { try { return !m.visible || m.visible(); } catch (e) { return false; } }); }
  function marcar(b, on) { b.style.color = on ? '#1D2E73' : '#64748b'; b.style.background = on ? '#E9ECF5' : 'none'; b.style.borderLeftColor = on ? '#1D2E73' : 'transparent'; }
  function contador(id, n) {
    botones().forEach(function (b) { if (b.getAttribute('data-opsmod') !== id) return; var e = b.querySelector('em'); e.textContent = n || ''; e.style.display = n ? '' : 'none'; });
  }

  function mostrar(id) {
    var c = el('ops-tab-content'), caja = el('ops-mod-content');
    if (!c || !caja || !botones().some(function (b) { return b.getAttribute('data-opsmod') === id; })) return;
    act = id;
    nativos().forEach(function (b) { marcar(b, false); });
    botones().forEach(function (b) { marcar(b, b.getAttribute('data-opsmod') === id); });
    c.style.display = 'none'; caja.style.display = ''; caja.innerHTML = '';
    // Hijo nuevo cada vez: si un módulo tarda y ya se cambió de botón, no pinta sobre el siguiente.
    var dentro = document.createElement('div'); caja.appendChild(dentro); caja.parentElement.scrollTop = 0;
    window.tcModuloMontar(id, dentro, 'Operaciones', contador);
  }
  // Se eligió una sección propia de Operaciones (con clic o desde un aviso)
  function regresar() {
    act = null; botones().forEach(function (b) { marcar(b, false); });
    var c = el('ops-tab-content'), caja = el('ops-mod-content');
    if (caja) { caja.style.display = 'none'; caja.innerHTML = ''; }
    if (c) c.style.display = '';
  }

  function armar() {
    var cal = el('ops-tab-calendario'), c = el('ops-tab-content');
    // Quien solo puede ver el calendario (ej. VH) no tiene la sección Normativa: a ellos no se les agregan módulos.
    if (!window.tcMod || !cal || !c || !el('ops-tab-normativa') || el('ops-mod-content')) return;
    act = null;
    var M = window.tcMod, nav = cal.parentElement, mods = modulos();
    var caja = document.createElement('div'); caja.id = 'ops-mod-content'; caja.style.display = 'none'; c.parentElement.appendChild(caja);
    var ref = el('ops-tab-extras') || el('ops-tab-folios') || nav.lastElementChild;
    mods.forEach(function (m) {
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-opsmod', m.id); b.title = m.ayuda || m.titulo;
      b.style.cssText = cal.style.cssText; marcar(b, false);
      b.innerHTML = '<span style="flex-shrink:0;display:flex">' + M.svg(m.icono || M.IC.edit, 18) + '</span>' + M.esc(m.titulo) +
        '<em style="display:none;margin-left:auto;font-style:normal;font-size:10.5px;font-weight:800;background:#E7402B;color:#fff;border-radius:100px;padding:1px 7px"></em>';
      b.onclick = function () { mostrar(m.id); };
      ref.insertAdjacentElement('afterend', b); ref = b;
    });
    // Hay dos Garantías: la anterior de Operaciones (por folio) y la nueva, con seguimiento hasta el proveedor.
    var g = el('ops-tab-garantias');
    if (g && mods.some(function (m) { return m.id === 'garantias'; })) g.childNodes.forEach(function (n) { if (n.nodeType === 3 && n.textContent.trim() === 'Garantías') n.textContent = 'Garantías por folio'; });

    new MutationObserver(function () {
      if (act && nativos().some(function (b) { return b.style.borderLeftColor && b.style.borderLeftColor !== 'transparent'; })) regresar();
    }).observe(nav, { attributes: true, attributeFilter: ['style'], subtree: true });

    M.roles().then(function () {
      mods.forEach(function (m) {
        if (!m.contar) return;
        Promise.resolve().then(function () { return m.contar({ area: 'Operaciones', usuario: M.usuario(), contador: contador }); }).then(function (n) { contador(m.id, n); }).catch(function () {});
      });
    });
  }

  // operaciones.js vuelve a pintar su pantalla cada vez que se abre: ahí se agregan los botones.
  function vigilar() {
    var o = el('ops-herramientas-overlay'); if (!o || vigia) return;
    vigia = new MutationObserver(armar); vigia.observe(o, { childList: true }); armar();
  }
  window.opsMenuModulos = {
    abrir: function (id) { vigilar(); return Promise.resolve(window.opsAbrirHerramientas()).then(function () { mostrar(id); }); }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigilar); else vigilar();
})();
