// flotilla-ubicacion.js — Ubicación cada 30 minutos en la app de Flotilla (29-dic-2026)
// Con la sesión iniciada y la app abierta en pantalla, manda dónde está el vehículo que la persona trae asignado.
// Al volver a abrir la app, si ya pasó media hora, la manda en ese momento.
// Usa la misma tabla que ya lee el mapa de Flotilla (flotilla_ubicaciones).
// Límite del teléfono: con la app cerrada o la pantalla apagada, una página web no puede leer el GPS.
(function () {
  'use strict';
  if (window.__flUbicacion) return; window.__flUbicacion = true;
  var CADA = 30 * 60 * 1000, REINTENTO = 5 * 60 * 1000, ocupado = false, espera = 0;
  function clave(correo) { return 'fl_ubic_ult_' + correo; }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function posicion() {
    return new Promise(function (ok, no) { navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: false, timeout: 20000, maximumAge: 60000 }); });
  }
  // Solo el vehículo asignado a la persona (no el último que haya consultado un administrador)
  function miEco(u, correo) {
    var l = (Array.isArray(u.ecosVinculados) ? u.ecosVinculados : []).concat(u.ecoVinculado || []).map(String).filter(function (e) { return e && e !== 'null' && e !== 'undefined'; });
    var ult = null; try { var d = JSON.parse(leer('fl_ultimo_eco') || 'null'); if (d && d.email === correo) ult = String(d.eco); } catch (e) {}
    return ult && l.indexOf(ult) >= 0 ? ult : l[0] || null;
  }
  async function revisar() {
    var user = window.auth && window.auth.currentUser, correo = user && user.email;
    if (ocupado || !correo || !window.db || !navigator.geolocation || !navigator.onLine || document.hidden) return;
    var ahora = Date.now(); if (ahora < espera || ahora - Number(leer(clave(correo)) || 0) < CADA) return;
    ocupado = true; espera = ahora + REINTENTO; // si algo falla, vuelve a intentar en 5 minutos
    try {
      var s = await window.db.collection('fl_usuarios').where('email', '==', correo).limit(1).get();
      var eco = s.empty ? null : miEco(s.docs[0].data(), correo);
      if (eco) {
        var p = await posicion();
        await window.db.collection('flotilla_ubicaciones').doc(eco).set({
          eco: eco, lat: p.coords.latitude, lng: p.coords.longitude, precision: p.coords.accuracy || null,
          email: correo, nombre: user.displayName || correo, capturadoEn: new Date().toISOString()
        });
        try { localStorage.setItem(clave(correo), String(Date.now())); } catch (e) { espera = Date.now() + CADA; }
      }
    } catch (e) { console.warn('[Flotilla ubicación]', (e && e.message) || e); }
    ocupado = false;
  }
  setInterval(revisar, 60 * 1000);
  document.addEventListener('visibilitychange', revisar);
  window.addEventListener('online', revisar);
  setTimeout(revisar, 15000);
})();
