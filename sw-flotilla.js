// sw-flotilla.js — Service Worker Tecnocontrol PWA Móvil
// Red primero (con límite de espera y copia guardada) + notificaciones push nativas
// 21-dic-2026: límite de espera con señal débil, una sola copia de la app y ahorro de datos.
// El nombre del cache NO cambia a propósito: así no se obliga a los teléfonos a descargar todo otra vez.
const CACHE = 'tcn-movil-v10';
const PRECACHE = [
  './flotilla-app.html',
  './flotilla-movil.js',
  './manifest-flotilla.json',
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap',
];

// Con señal débil la app se quedaba en blanco esperando la red sin límite. Ahora: si la red no entrega
// el archivo COMPLETO en ESPERA_MS y ya hay copia en el teléfono, abre con la copia y la actualiza por detrás.
const ESPERA_MS = 3500;
const ES_BASE = /\/(flotilla-app\.html|flotilla-movil\.js)$/;
const ES_APOYO = /\/(CSS\/flotilla-app\.css|(material-pdf|surtidos-supabase|operaciones-supabase|sesion-supabase|auth-supabase|flotilla-supabase|flotilla-supervision|flotilla-os|flotilla-ux|notificaciones|ops-alerta-solicitud)\.js)$/;

// ── Instalar — guardar archivos core (solo los que falten, para no gastar datos) ──
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c =>
      Promise.all(PRECACHE.map(url =>
        c.match(url).then(ya => ya || c.add(url)).catch(err => console.warn('[SW precache] no se pudo cachear', url, err.message))
      ))
    ).then(() => self.skipWaiting())
  );
});

// ── Activar — limpiar caches viejos ──
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      // Solo los de esta app; no tocar los de otras páginas (ej. obras-v1)
      Promise.all(keys.filter(k => k.startsWith('tcn-movil-') && k !== CACHE).map(k => caches.delete(k)))
    ).then(() => caches.open(CACHE)).then(c => c.keys().then(rs =>
      // Borrar las copias repetidas flotilla-movil.js?v=<hora> que dejaba la versión anterior
      Promise.all(rs.filter(q => { const u = new URL(q.url); return ES_BASE.test(u.pathname) && u.search; }).map(q => c.delete(q)))
    )).catch(() => {}).then(() => self.clients.claim())
  );
});

// ── Red con límite de espera ──
async function redConLimite(e, url) {
  const base  = ES_BASE.test(url.pathname);
  // Base: una sola copia, sin ?v. Apoyo: la copia debe ser exactamente de la misma versión ?v.
  const llave = base ? url.origin + url.pathname : e.request.url;
  const cache = await caches.open(CACHE);
  const copia = await cache.match(llave);
  // no-cache = pregunta al servidor; si el archivo no cambió, no lo vuelve a descargar
  const red = base ? fetch(llave, { cache: 'no-cache' }) : fetch(e.request);

  const guardar = async resp => {
    await cache.put(llave, resp);
    if (base) return;
    const viejas = (await cache.keys()).filter(q => new URL(q.url).pathname === url.pathname && q.url !== llave);
    await Promise.all(viejas.map(q => cache.delete(q)));
  };

  if (!copia) { // primera vez en este teléfono: no hay copia, se entrega la red tal cual
    const resp = await red;
    if (resp.ok) e.waitUntil(guardar(resp.clone()).catch(() => {}));
    return resp;
  }

  const completa = red.then(async resp => {
    if (!resp.ok) throw new Error('HTTP ' + resp.status);
    const lista = resp.clone();
    await resp.arrayBuffer(); // esperar a que llegue entero, no solo el inicio
    await guardar(lista.clone()).catch(() => {});
    return lista;
  });
  e.waitUntil(completa.catch(() => {}));
  const limite = new Promise(ok => setTimeout(() => ok(copia), ESPERA_MS));
  return Promise.race([completa, limite]).catch(() => copia);
}

// ── Fetch ──
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);

  // Firestore / Firebase / Auth → siempre red, nunca cache
  if (
    url.hostname.includes('firestore') ||
    url.hostname.includes('firebase') ||
    url.hostname.includes('identitytoolkit') ||
    url.hostname.includes('googleapis')
  ) {
    e.respondWith(
      fetch(e.request).catch(() =>
        new Response('{"offline":true}', { headers: { 'Content-Type': 'application/json' } })
      )
    );
    return;
  }

  // La API de caché del navegador SOLO admite peticiones GET — intentar
  // guardar un POST/PUT/etc. lanza un TypeError. Nunca debemos cachear nada
  // que no sea GET, sin importar qué tan "propio" sea el archivo.
  if (e.request.method !== 'GET') return;
  // Supabase / esm.sh: NUNCA interceptar ni cachear (un GET de folio en caché causó folios 9111… el 29-sep-2026)
  if (url.hostname.endsWith('supabase.co') || url.hostname === 'esm.sh') return;

  // Solo archivos propios de la app de Flotilla: así este SW no "secuestra" al Portal.
  if (url.origin === self.location.origin && (ES_BASE.test(url.pathname) || ES_APOYO.test(url.pathname))) {
    e.respondWith(redConLimite(e, url));
    return;
  }

  // Solo fuentes e íconos/manifest de Flotilla van cache-first; el portal y el kiosco van directo a red
  if (!/fonts\.gstatic\.com$/.test(url.hostname) && !/\/icons\/|manifest-flotilla\.json$/.test(url.pathname)) return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(resp => {
        if (resp.ok) {
          const clone = resp.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone)).catch(()=>{});
        }
        return resp;
      }).catch(() => Response.error());
    })
  );
});

// ── Mensajes desde la app ──
self.addEventListener('message', e => {
  if (!e.data) return;

  // Forzar actualización de caché
  if (e.data === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  // Mostrar notificación push nativa
  if (e.data.type === 'SHOW_NOTIF') {
    const iconos = {
      validada:      '🔵',
      rechazada_val: '🔴',
      rechazada_apr: '🟡',
      aprobada:      '🟢',
      pagos:         '💳',
      pagado:        '✅',
      cerrada:       '✅',
    };
    const emoji = iconos[e.data.notifTipo] || '🔔';

    e.waitUntil(
      self.registration.showNotification(e.data.title || 'Tecnocontrol · Flotilla', {
        body:    e.data.body || 'Tienes una actualización en tu solicitud',
        tag:     e.data.tag  || 'fl-notif',
        icon:    './icons/icon-192.png',
        badge:   './icons/icon-192.png',
        vibrate: [200, 100, 200, 100, 200],
        requireInteraction: false,
        silent:  false,
        data:    { url: self.location.origin + '/flotilla-app.html' },
      })
    );
  }
});

// ── Clic en notificación — abrir o enfocar la app ──
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const targetUrl = e.notification.data?.url || self.location.origin + '/flotilla-app.html';
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      // Si ya hay una ventana abierta, enfocarla
      for (const c of list) {
        if (c.url.includes('flotilla-app') && 'focus' in c) return c.focus();
      }
      // Si no, abrir la app
      return clients.openWindow(targetUrl);
    })
  );
});
