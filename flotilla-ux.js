// ══════════════════════════════════════════════════════════════
// flotilla-ux.js — Ajustes de uso para la app de Flotilla en celular (19-dic-2026)
// Aplica a TODAS las ventanas de la app (las de flotilla-movil.js y las de los
// módulos: O.S. CHH, supervisión, surtidos, avisos…) sin tocar esos archivos:
//   1) Ninguna ventana queda debajo de la barra de hora/batería/notch (iPhone y Android).
//   2) Toda ventana de pantalla completa tiene un botón «Cerrar» grande y visible.
//   3) El botón «Atrás» de Android (y el gesto de regresar) cierra la ventana
//      de hasta arriba en vez de salirse de la app.
//   4) Botones e íconos chicos se agrandan para dedo (mínimo ~40 px).
// Solo agrega clases y un botón propio dentro de cada ventana; no cambia funciones
// de otros archivos.
// ══════════════════════════════════════════════════════════════
(function () {
  'use strict';
  if (window.__flUxCargado) return; window.__flUxCargado = true;

  var SAFE = 'env(safe-area-inset-top, 0px)';
  var css = [
    /* 1) Respetar la barra de estado y el notch en cualquier ventana */
    '.flux-ov{padding-top:calc(' + SAFE + ' + 10px)!important;box-sizing:border-box!important}',
    '.flux-ov>*{max-height:100%!important}',
    /* Hojas que suben desde abajo: que nunca pasen de la pantalla visible */
    '.fm-sheet{max-height:calc(100dvh - ' + SAFE + ' - 16px)!important}',
    /* 2) Botón Cerrar propio (solo cuando la ventana no trae uno visible) */
    '.flux-cerrar{position:absolute;top:calc(' + SAFE + ' + 14px);right:14px;z-index:5;height:40px;padding:0 14px 0 10px;border-radius:20px;border:0;background:#0A1628;color:#fff;font:800 13px -apple-system,"Plus Jakarta Sans",sans-serif;display:flex;align-items:center;gap:6px;box-shadow:0 4px 14px rgba(0,0,0,.25)}',
    '.flux-cerrar svg{width:18px;height:18px}',
    /* 4) Tamaños para dedo */
    '.fm-sheet-x,.fos-x,.fsp-x{min-width:40px!important;min-height:40px!important;border-radius:12px!important;font-size:18px!important}',
    '.fm-sheet-hd{padding-top:14px!important;padding-bottom:12px!important}',
    '.fm-chk-cam{width:40px!important;height:40px!important}',
    '.fm-chk-si,.fm-chk-no{min-height:38px;padding:8px 16px!important}',
    '.fm-nav-lbl{font-size:10px!important}',
    '.fm-nav-btn svg{width:24px!important;height:24px!important}',
    '.fm-user-btn{width:38px!important;height:38px!important}',
    '.fm-btn-sm{min-height:38px}',
    '.fos-tab{padding:13px 12px!important;font-size:14px!important}',
    '.fos-app-ic{width:38px!important;height:38px!important}',
    /* 5) Encabezado: todos los botones iguales, claros y completos en cualquier celular */
    '#fl-m-root .fm-header-inner{gap:8px}',
    '#fl-m-root .fm-header-brand svg{flex-shrink:0}',
    '#fl-m-root .fm-status{flex-shrink:0;gap:6px;margin-left:auto}',
    '#fl-m-root .fm-status>*{flex-shrink:0;margin:0!important}',
    '#fl-m-root .fm-status>button{width:38px!important;height:38px!important;padding:0;border-radius:50%;color:#fff!important}',
    '#fl-m-root .fm-status>button:not(.fm-user-btn){background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.45)}',
    '#fl-m-root .fm-status>button:not(.fm-user-btn) svg{width:19px;height:19px;stroke:#fff}',
    /* Si no hay espacio se queda solo el logo, nunca se cortan los botones */
    '@media(max-width:375px){#fl-m-root .fm-header-brand-txt{display:none}}',
    '@media(max-width:480px){#fl-m-root .fm-header-inner:has(.fm-checador-btn) .fm-header-brand-txt{display:none}}',
    '@media(max-width:350px){#fl-m-root .fm-checador-btn{font-size:0;gap:0;width:38px;height:38px;padding:0;justify-content:center;border-radius:50%}}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'flux-css'; st.textContent = css;
  (document.head || document.documentElement).appendChild(st);

  var ICX = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  var EXCLUIR = /^(splash|fl-m-root|pwa-banner|fl-notif-overlay|fl-notif-panel|tcn-.*)$/;

  // ¿Es una ventana de pantalla completa (fondo oscuro que tapa todo)?
  function esVentana(el) {
    if (!el || el.nodeType !== 1 || el.classList.contains('flux-ov')) return false;
    if (EXCLUIR.test(el.id || '') || /toast|tc-notif|aviso-esquina/i.test(el.className || '')) return false;
    var cs = getComputedStyle(el);
    if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden') return false;
    var r = el.getBoundingClientRect();
    return r.width >= window.innerWidth * 0.9 && r.height >= window.innerHeight * 0.8;
  }

  // ¿Ya trae un botón para cerrar que se vea?
  function botonCerrar(ov) {
    var bs = ov.querySelectorAll('button,[role="button"],a');
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i]; if (b.classList.contains('flux-cerrar')) continue;
      // Solo botones que de verdad cierran (nunca «Guardar y cerrar», «Enviar», etc.)
      var txt = (b.textContent || '').trim(), cls = String(b.className || '').toLowerCase(), tit = ((b.title || '') + ' ' + (b.getAttribute('aria-label') || '')).trim().toLowerCase();
      var parece = /^(×|✕|✖|x|cerrar|cancelar|volver|regresar)$/i.test(txt) || /-(x|close|cerrar)$/i.test(b.id || '') || /(^|\s)[a-z]+-(x|close|cerrar)(\s|$)/.test(cls) || /^(cerrar|close)\b/.test(tit) && !/guardar|enviar|firmar/.test(tit);
      if (!parece) continue;
      var r = b.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.top >= 0 && r.top < window.innerHeight) return b;
    }
    return null;
  }

  var pila = [];            // ventanas abiertas, la última es la de hasta arriba
  var ignorarPop = 0;       // pops que provocamos nosotros al cerrar con botón

  function cerrar(ov) {
    var b = botonCerrar(ov);
    if (b) { b.click(); }
    // Si no tiene botón propio para cerrar, se quita; las que sí tienen se cierran a su manera.
    if (!b) ov.remove();
  }

  function registrar(ov) {
    ov.classList.add('flux-ov');
    // Botón Cerrar propio si no trae uno visible
    setTimeout(function () {
      if (!document.body.contains(ov) || botonCerrar(ov)) return;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'flux-cerrar'; b.title = 'Cerrar esta ventana';
      b.innerHTML = ICX + 'Cerrar';
      b.addEventListener('click', function (e) { e.stopPropagation(); ov.remove(); });
      ov.appendChild(b);
    }, 120);
    pila.push(ov);
    try { history.pushState({ flux: pila.length }, ''); } catch (e) {}
  }

  function quitar(ov) {
    var i = pila.indexOf(ov); if (i < 0) return;
    pila.splice(i, 1);
    // Se cerró con su botón: quitamos el paso de historial que agregamos
    ignorarPop++; try { history.back(); } catch (e) { ignorarPop--; }
  }

  window.addEventListener('popstate', function () {
    if (ignorarPop > 0) { ignorarPop--; return; }
    // La de hasta arriba que siga visible (algunas ventanas solo se ocultan)
    var ov;
    while ((ov = pila.pop())) {
      if (document.body.contains(ov) && getComputedStyle(ov).display !== 'none') { cerrar(ov); return; }
    }
  });

  function revisar(nodo) {
    if (nodo.nodeType !== 1) return;
    requestAnimationFrame(function () { if (document.body.contains(nodo) && esVentana(nodo)) registrar(nodo); });
  }

  function iniciar() {
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        m.addedNodes.forEach(revisar);
        m.removedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          pila.slice().forEach(function (ov) { if (ov === n || n.contains(ov)) quitar(ov); });
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
