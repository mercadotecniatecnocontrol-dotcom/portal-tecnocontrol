// flotilla-seguimiento.js — Mapa por hora y «Siguen en casa» (30-dic-2026)
// Mapa: dónde estaba cada vehículo a cada hora del día. Lee gps_recorrido (la llena la función gps-seguimiento con el GPS
// del vehículo) y lo completa con la última ubicación que mandó el teléfono desde la app.
// Siguen en casa: vehículos que en horario laboral no han salido de la geocerca de la casa del técnico (gps_jornada).
// Solo lo ven los correos dados de alta en la tabla gps_visores de Supabase.
(function () {
  'use strict';
  if (window.__flSeguimiento) return; window.__flSeguimiento = true;
  var PRUEBA = ['mercadotecniatecnocontrol@gmail.com']; // mientras se prueba; para abrirla a todos: []
  var AVISAR = ['mercadotecniatecnocontrol@gmail.com']; // a quién le salta el aviso en el portal
  var C = null, mapa = null, capa = null, S = { dia: '', hora: null, eco: '', q: '', filas: [], err: '', reloj: null, desde: '', hasta: '', jor: [], jq: '', solo: true }, pedido = 0;
  function $(i) { return document.getElementById(i); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function yo() { try { return (window.auth.currentUser.email || '').toLowerCase(); } catch (e) { return ''; } }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function dia0(s) { return new Date(s + 'T00:00:00'); }
  function hm(x) { return x ? new Date(x).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' }) : '—'; }
  function dur(m) { return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60 ? m % 60 + ' min' : '') : m + ' min'; }
  function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function dLargo(s) { return dia0(s).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); }
  function b(t, fn, cl) { return '<button type="button" class="fls-b ' + (cl || '') + '" onclick="' + esc(fn) + '">' + esc(t) + '</button>'; }
  var IC = { auto: 'M5 17H3v-5l2.2-5A2 2 0 017 6h9a2 2 0 011.7 1L21 12v5h-2M9 17h6M3 12h18M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z', casa: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', tel: 'M7 2h10v20H7zM11 18h2', ok: 'M5 12.5l4.5 4.5L19 7.5', no: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 8v5M12 16h.01' };
  function ic(k, c) { return '<span class="fls-i ' + (c || '') + '"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + IC[k] + '"/></svg></span>'; }
  function falta(e) { return e && (e.code === 'PGRST205' || e.code === '42P01'); }
  var AVISOFALTA = 'Falta conectar el GPS de los vehículos con el portal. Mientras tanto se ve la última ubicación que mandó cada teléfono.';

  function css() {
    if ($('fls-css')) return; var s = document.createElement('style'); s.id = 'fls-css';
    s.textContent = '.fls{padding:22px 26px 50px!important;color:#0A1628}.fls h2{font-size:24px;font-weight:800;line-height:1.2}.fls p{font-size:14.5px;line-height:1.5;color:#475569;margin:6px 0 16px!important;max-width:70ch}' +
      '.fls-top{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px!important}.fls-b,.fls input:not([type=range]),.fls select{border:1.5px solid #C9D3E6;border-radius:10px;background:#fff;color:#1D2E73;font-family:inherit;font-size:14px;font-weight:700;min-height:42px;padding:0 14px!important}.fls-b{cursor:pointer}.fls-b:hover{background:#EEF2FA}.fls-b.p{background:#1D2E73;border-color:#1D2E73;color:#fff}.fls-b:disabled{opacity:.45;cursor:default}' +
      '.fls-m{display:grid;grid-template-columns:290px minmax(0,1fr);gap:14px;align-items:stretch}.fls-li{background:#fff;border:1px solid #DDE4F0;border-radius:12px;overflow:auto;height:560px}.fls-v{display:block;width:100%;border:0;border-bottom:1px solid #E8EDF5;background:none;text-align:left;font-family:inherit;padding:11px 14px!important;cursor:pointer;color:#0A1628}.fls-v:hover{background:#F5F7FC}.fls-v.on{background:#E9EEFB}.fls-v b{display:block;font-size:14.5px}.fls-v small{display:block;font-size:13px;color:#475569;line-height:1.4}' +
      '.fls-mapa{height:560px;border-radius:12px;border:1px solid #DDE4F0;z-index:0}.fls-h{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid #DDE4F0;border-radius:12px;padding:10px 14px!important;margin-bottom:14px!important}.fls-h input{flex:1;min-width:120px;accent-color:#1D2E73}.fls-h b{font-size:18px;min-width:104px;font-variant-numeric:tabular-nums}' +
      '.fls-pin{background:#1D2E73;color:#fff;border:2px solid #fff;border-radius:14px;font:800 12px/22px sans-serif;text-align:center;box-shadow:0 1px 5px rgba(10,22,40,.45);white-space:nowrap}.fls-pin.tel{background:#475569}.fls-pin.hr{background:#E7402B}' +
      '.fls-av{background:#FDF0D5;color:#6B3A00;border-radius:10px;padding:12px 14px!important;font-size:14px;line-height:1.5;margin-bottom:14px!important}.fls-l{background:#fff;border:1px solid #DDE4F0;border-radius:12px;overflow:hidden;max-width:1080px}.fls-r{display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:13px 16px!important;border-top:1px solid #E8EDF5}.fls-r:first-child{border-top:0}.fls-r>div{flex:1;min-width:210px}.fls-r b{font-size:15.5px}.fls-r small{display:block;font-size:13.5px;line-height:1.45;color:#475569;margin-top:2px!important}.fls-t{border-radius:7px;padding:4px 10px!important;font-size:13.5px;font-weight:700;background:#EEF2F7;color:#334155}.fls-t.m{background:#FDE8E5;color:#A32417}.fls-t.v{background:#DFF5E6;color:#14632F}.fls h3{font-size:17px;font-weight:800;margin:24px 0 10px!important}' +
      '.fls-le{display:flex;gap:16px;flex-wrap:wrap;font-size:14px;color:#334155;margin:0 0 12px!important}.fls-le span{display:flex;align-items:center;gap:7px}.fls-le i{width:14px;height:14px;border-radius:50%}.fls-v{display:flex;gap:12px;align-items:center}.fls-v>div{min-width:0;flex:1}.fls-i{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;width:42px;height:42px;border-radius:12px;background:#DEE8FD;color:#1E40AF}.fls-i.mov{background:#DBF3E3;color:#14632F}.fls-i.tel{background:#E5EAF1;color:#334155}.fls-i.mal{background:#FCE0DC;color:#A32417}.fls-pin.mov{background:#15803D}.fls-pin{background:#1D4ED8}' +
      '.fls-k{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;max-width:1080px;margin-bottom:16px!important}.fls-k>div{display:flex;align-items:center;gap:13px;border-radius:14px;padding:14px 16px!important;background:#DBF3E3;color:#14632F}.fls-k>div.mal{background:#FCE0DC;color:#A32417}.fls-k>div.gris{background:#E5EAF1;color:#334155}.fls-k b{display:block;font-size:30px;line-height:1.1;font-weight:800}.fls-k span{font-size:14px;font-weight:700}.fls-k .fls-i{background:rgba(255,255,255,.75)}' +
      '.fls-d{height:12px;border-radius:6px;background:#DBF3E3;overflow:hidden;max-width:420px;margin-top:8px!important}.fls-d i{display:block;height:100%;background:#D92D20}' +
      '.fls button:focus-visible,.fls input:focus-visible{outline:3px solid #60A5FA;outline-offset:1px}@media(max-width:900px){.fls{padding:16px 12px 40px!important}.fls-m{grid-template-columns:minmax(0,1fr)}.fls-h{flex-wrap:wrap}.fls-li{height:220px}.fls-mapa{height:400px}}';
    document.head.appendChild(s);
  }
  function poner(h) { css(); $('flotilla-dashboard').classList.add('flp-on'); C.setContent('<div class="fls" id="fls">' + h + '</div>'); }

  // ═════ MAPA POR HORA ═════
  async function leerDia() {
    var n = ++pedido, a = dia0(S.dia), z = new Date(a); z.setDate(z.getDate() + 1); S.err = '';
    var todo = [], i = 0, r;
    do { // la base entrega máximo 1000 renglones por consulta
      r = await window.tcSupabase.from('gps_recorrido').select('device_id,eco,unidad,tecnico,lat,lng,velocidad,reportado_en,hora').gte('hora', a.toISOString()).lt('hora', z.toISOString()).order('hora').order('device_id').range(i, i + 999);
      if (r.error) break; todo = todo.concat(r.data); i += 1000;
    } while (r.data.length === 1000);
    if (n !== pedido) return false;
    if (r.error) S.err = falta(r.error) ? AVISOFALTA : 'No se pudo leer el recorrido. Revisa tu internet y vuelve a intentar.';
    else if (!todo.length) S.err = S.dia === ymd(new Date()) ? 'Hoy todavía no hay recorrido del GPS. Se muestra la última ubicación que mandó cada teléfono.' : 'Ese día no hay recorrido guardado.';
    S.filas = todo.map(function (f) { return { id: 'd' + f.device_id, eco: f.eco, nom: f.eco ? 'ECO ' + f.eco + nomV(f.eco) : f.unidad, quien: f.tecnico, lat: f.lat, lng: f.lng, vel: Number(f.velocidad) || 0, en: f.reportado_en, h: new Date(f.hora).getHours() }; });
    if (S.dia === ymd(new Date())) { // hoy: se agrega el teléfono cuando es más reciente que el GPS
      var ult = {}; S.filas.forEach(function (f) { if (f.eco) ult[f.eco] = f; });
      C.Ubic.forEach(function (u) {
        if (!u.lat || !u.lng || !u.capturadoEn) return; var x = ult[u.eco]; if (x && new Date(x.en) >= new Date(u.capturadoEn)) return;
        var d = new Date(u.capturadoEn), hoy = ymd(d) === S.dia;
        S.filas.push({ id: x ? x.id : 't' + u.eco, eco: String(u.eco), nom: 'ECO ' + u.eco + nomV(u.eco), quien: C.nombre(u.nombre || u.email), lat: Number(u.lat), lng: Number(u.lng), vel: 0, en: u.capturadoEn, h: hoy ? d.getHours() : -1, tel: 1 });
      });
    }
    return true;
  }
  function nomV(e) { var v = C.V.filter(function (x) { return String(x.eco) === String(e); })[0]; return v ? ' · ' + (v.unidad || '') : ''; }
  function horaMax() { return S.dia === ymd(new Date()) ? new Date().getHours() : 23; }
  function alCorte() { // última posición conocida de cada vehículo hasta la hora elegida
    var h = S.hora == null ? horaMax() : S.hora, m = {}; S.filas.forEach(function (f) { if (f.h <= h && (!m[f.id] || new Date(f.en) >= new Date(m[f.id].en))) m[f.id] = f; });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, z) { return (Number(a.eco) || 1e6) - (Number(z.eco) || 1e6); });
  }
  function cuando(f) { var d = new Date(f.en); return ymd(d) === S.dia ? hm(d) : d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) + ', ' + hm(d); }
  function horaTxt() { var h = S.hora == null ? horaMax() : S.hora; return S.hora == null && S.dia === ymd(new Date()) ? 'Ahora' : (h % 12 || 12) + ':00 ' + (h < 12 ? 'a.m.' : 'p.m.'); }
  function pin(t, c) { return window.L.divIcon({ className: '', html: '<div class="fls-pin ' + (c || '') + '">' + esc(t) + '</div>', iconSize: [Math.max(28, String(t).length * 8 + 12), 26], iconAnchor: [Math.max(28, String(t).length * 8 + 12) / 2, 13] }); }
  function pintarMapa(encuadrar) {
    if (!$('fls-mapa')) return; var L = window.L, A = alCorte(), pts = [];
    var V = A.filter(function (f) { return !S.q || norm(f.nom + ' ' + (f.quien || '')).indexOf(norm(S.q)) >= 0; });
    $('fls-li').innerHTML = (S.eco ? '<button type="button" class="fls-v" onclick="flsVer(\'\')"><b>Ver todos los vehículos</b></button>' : '') + (V.map(function (f) { return '<button type="button" class="fls-v' + (S.eco === f.id ? ' on' : '') + '" onclick="flsVer(\'' + esc(f.id) + '\')">' + ic(f.tel ? 'tel' : 'auto', f.tel ? 'tel' : f.vel > 5 ? 'mov' : '') + '<div><b>' + esc(f.nom) + '</b><small>' + esc(f.quien || 'Nadie lo tiene asignado') + '</small><small>' + (f.vel > 5 ? f.vel + ' km/h' : 'Detenido') + ' · ' + esc(cuando(f)) + (f.tel ? ' · por teléfono' : '') + '</small></div></button>'; }).join('') || '<p style="padding:14px!important">No hay ubicaciones a esa hora.</p>');
    $('fls-hora').textContent = horaTxt(); $('fls-rango').value = S.hora == null ? horaMax() : S.hora;
    if (!L) return; capa.clearLayers();
    if (S.eco) { // recorrido del día de un vehículo, un punto por hora
      var R = S.filas.filter(function (f) { return f.id === S.eco && f.h <= (S.hora == null ? horaMax() : S.hora); }).sort(function (a, z) { return new Date(a.en) - new Date(z.en); });
      if (R.length > 1) L.polyline(R.map(function (f) { return [f.lat, f.lng]; }), { color: '#1D2E73', weight: 4, opacity: .75 }).addTo(capa);
      R.forEach(function (f, i) { L.marker([f.lat, f.lng], { icon: pin(hm(f.en), i === R.length - 1 ? 'hr' : ''), zIndexOffset: i }).bindPopup('<b>' + esc(f.nom) + '</b><br>' + esc(cuando(f))).addTo(capa); pts.push([f.lat, f.lng]); });
    } else V.forEach(function (f) { L.marker([f.lat, f.lng], { icon: pin(f.eco || f.nom.slice(0, 8), f.tel ? 'tel' : f.vel > 5 ? 'mov' : '') }).bindPopup('<b>' + esc(f.nom) + '</b><br>' + esc(f.quien || '') + '<br>' + esc(cuando(f)) + '<br><button type="button" class="fls-b" style="margin-top:8px" onclick="flsVer(\'' + esc(f.id) + '\')">Ver su recorrido</button>').addTo(capa); pts.push([f.lat, f.lng]); });
    if (encuadrar && pts.length) mapa.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
  }
  function parar() { if (S.reloj) { clearInterval(S.reloj); S.reloj = null; } var x = $('fls-play'); if (x) x.textContent = 'Ver el día en movimiento'; }
  async function cargarMapa() {
    var ok = await leerDia(); if (!ok || !$('fls-mapa')) return;
    var a = $('fls-aviso'); a.textContent = S.err; a.style.display = S.err ? '' : 'none'; pintarMapa(true);
  }
  function verMapa() {
    if (!S.dia) S.dia = ymd(new Date()); parar();
    poner('<h2>Dónde están los vehículos</h2><p>Mueve la barra para ver dónde estaba cada vehículo a esa hora. Toca un vehículo para ver su recorrido del día.</p>' +
      '<div class="fls-top"><input type="date" aria-label="Día" value="' + S.dia + '" max="' + ymd(new Date()) + '" onchange="flsDia(this.value)">' + b('Hoy', "flsDia('')") + '<input type="search" aria-label="Buscar" placeholder="Busca vehículo o persona" value="' + esc(S.q) + '" oninput="flsQ(this.value)">' + '<a class="fls-b" style="display:inline-flex;align-items:center;text-decoration:none" href="https://gps.tecnocontrol.site/" target="_blank" rel="noopener">Abrir página del GPS</a></div>' +
      '<div class="fls-av" id="fls-aviso" style="display:none"></div>' +
      '<div class="fls-h"><b id="fls-hora"></b><input type="range" id="fls-rango" aria-label="Hora del día" min="0" max="' + horaMax() + '" value="' + horaMax() + '" oninput="flsHora(this.value)"><button type="button" class="fls-b p" id="fls-play" onclick="flsPlay()">Ver el día en movimiento</button></div>' +
      '<div class="fls-le"><span><i style="background:#15803D"></i>En movimiento</span><span><i style="background:#1D4ED8"></i>Detenido</span><span><i style="background:#475569"></i>Ubicación del teléfono</span></div><div class="fls-m"><div class="fls-li" id="fls-li"><p style="padding:14px!important">Cargando…</p></div><div class="fls-mapa" id="fls-mapa"></div></div>');
    if (window.L) { if (mapa) try { mapa.remove(); } catch (e) {} mapa = window.L.map('fls-mapa').setView([28.6353, -106.0889], 11); window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap' }).addTo(mapa); capa = window.L.layerGroup().addTo(mapa); }
    cargarMapa(); return true;
  }
  window.flsDia = function (d) { parar(); S.dia = d || ymd(new Date()); S.hora = null; verMapa(); };
  window.flsHora = function (h) { parar(); h = Number(h); S.hora = h >= horaMax() ? null : h; pintarMapa(); };
  window.flsQ = function (q) { S.q = q; pintarMapa(); };
  window.flsVer = function (id) { S.eco = id; if (mapa) mapa.closePopup(); pintarMapa(true); };
  window.flsPlay = function () {
    if (S.reloj) return parar(); S.hora = 0; pintarMapa(); $('fls-play').textContent = 'Detener';
    S.reloj = setInterval(function () { if (!$('fls-mapa')) return parar(); if (S.hora + 1 >= horaMax()) { S.hora = null; pintarMapa(); return parar(); } S.hora++; pintarMapa(); }, 900);
  };

  // ═════ SIGUEN EN CASA ═════
  async function leerJornada() {
    var n = ++pedido, r = await window.tcSupabase.from('gps_jornada').select('*').gte('dia', S.desde).lte('dia', S.hasta).order('dia', { ascending: false }).order('tecnico').limit(1000), e = await window.tcSupabase.from('gps_estado').select('*').maybeSingle();
    if (n !== pedido || !$('fls-jor')) return;
    S.jor = r.data || []; S.est = e.data; S.err = r.error ? (falta(r.error) ? 'falta' : 'No se pudo leer el reporte. Revisa tu internet y vuelve a intentar.') : ''; pintarJornada();
  }
  function tarde(j) { return j.min_en_casa > 0; }
  function detalle(j) {
    var t = j.salio_en ? 'Salió a las ' + hm(j.salio_en) : j.en_casa ? 'No ha salido' : 'Ya estaba fuera al empezar su horario', x = j.min_en_casa ? ' · ' + dur(j.min_en_casa) + ' en casa dentro de su horario' : '';
    if (j.salio_en && j.en_casa) t += ' y regresó antes de terminar'; var viejo = j.gps_en && new Date(j.revisado_en) - new Date(j.gps_en) > 3 * 36e5;
    return t + x + (viejo ? ' · último dato del GPS: ' + new Date(j.gps_en).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');
  }
  function filaJ(j) {
    var ahora = j.dia === ymd(new Date()) && j.en_casa && Date.now() - new Date(j.revisado_en) < 45 * 6e4;
    var mm = function (x) { var p = String(x || '0:0').split(':'); return p[0] * 60 + Number(p[1] || 0); }, tot = Math.max(1, mm(j.hora_fin) - mm(j.hora_inicio)), pc = Math.min(100, Math.round(j.min_en_casa / tot * 100));
    return '<div class="fls-r">' + ic(tarde(j) ? 'casa' : 'ok', tarde(j) ? 'mal' : 'mov') + '<div><b>' + esc(j.tecnico) + '</b><small>' + esc('ECO ' + (j.eco || '—') + ' · horario ' + j.hora_inicio + ' a ' + j.hora_fin) + '</small><small>' + esc(detalle(j)) + '</small><div class="fls-d" role="img" aria-label="' + pc + '% de su jornada en casa"><i style="width:' + pc + '%"></i></div></div>' + (ahora ? '<span class="fls-t m">Sigue en casa</span>' : tarde(j) ? '<span class="fls-t m">Tiempo en casa: ' + esc(dur(j.min_en_casa)) + '</span>' : '<span class="fls-t v">Salió a tiempo</span>') + '</div>';
  }
  function filtradas() { return S.jor.filter(function (j) { return (!S.solo || tarde(j)) && (!S.jq || norm(j.tecnico + ' ' + j.eco).indexOf(norm(S.jq)) >= 0); }); }
  function pintarJornada() {
    var c = $('fls-jor'); if (!c) return;
    if (S.err === 'falta') { c.innerHTML = '<div class="fls-av">Falta conectar el GPS de los vehículos con el portal. En cuanto quede conectado, aquí saldrán los técnicos que siguen en su casa en horario laboral.</div>'; return; }
    if (S.err) { c.innerHTML = '<div class="fls-av">' + esc(S.err) + '</div>'; return; }
    var L = filtradas(), D = {}, h = '', su = (S.est && S.est.resumen && S.est.resumen.sin_unidad) || [], viejo = !S.est || !S.est.corrida_en || Date.now() - new Date(S.est.corrida_en) > 45 * 6e4;
    if (viejo) h += '<div class="fls-av">' + (S.est && S.est.corrida_en ? 'El GPS dejó de actualizar este reporte: ' + new Date(S.est.corrida_en).toLocaleString('es-MX', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) + '. Avisa a Sistemas.' : 'El GPS todavía no manda datos a este reporte. Si no tienes permiso para verlo, pídelo a Sistemas.') + '</div>';
    var hoyJ = S.jor.filter(function (j) { return j.dia === ymd(new Date()); }), en = hoyJ.filter(function (j) { return j.en_casa && Date.now() - new Date(j.revisado_en) < 45 * 6e4; }).length;
    if (S.hasta === ymd(new Date()) && hoyJ.length) h += '<div class="fls-k"><div class="' + (en ? 'mal' : '') + '">' + ic('casa') + '<div><b>' + en + '</b><span>siguen en casa ahora</span></div></div><div>' + ic('auto') + '<div><b>' + (hoyJ.length - en) + '</b><span>ya salieron</span></div></div>' + (su.length ? '<div class="gris">' + ic('no') + '<div><b>' + su.length + '</b><span>no se pueden revisar</span></div></div>' : '') + '</div>';
    L.forEach(function (j) { (D[j.dia] = D[j.dia] || []).push(j); });
    h += Object.keys(D).sort().reverse().map(function (d) { return '<h3>' + esc(dLargo(d).replace(/^./, function (x) { return x.toUpperCase(); })) + '</h3><div class="fls-l">' + D[d].sort(function (a, z) { return z.min_en_casa - a.min_en_casa; }).map(filaJ).join('') + '</div>'; }).join('') || '<div class="fls-l fls-r"><div>' + (S.solo ? 'Nadie se quedó en casa en horario laboral en estas fechas.' : 'No hay registros en estas fechas.') + '</div></div>';
    if (su.length) h += '<h3>No se pueden revisar todavía (' + su.length + ')</h3><p>Tienen su casa marcada en el mapa, pero no traen un vehículo con GPS ligado a su nombre en la app de Flotilla: ' + esc(su.join(', ')) + '.</p>';
    c.innerHTML = h;
  }
  function verCasa() {
    if (!S.hasta) S.desde = S.hasta = ymd(new Date());
    poner('<h2>Siguen en casa en horario laboral</h2><p>Compara el GPS del vehículo con la casa del técnico. Es el lugar del vehículo, no de la persona: si está de vacaciones, enfermo o de guardia, no es una falta.</p>' +
      '<div class="fls-top">' + b('Hoy', 'flsRango(0)') + b('Últimos 7 días', 'flsRango(6)') + b('Últimos 30 días', 'flsRango(29)') + '<input type="date" aria-label="Desde" value="' + S.desde + '" onchange="flsFecha(\'desde\',this.value)"><input type="date" aria-label="Hasta" value="' + S.hasta + '" onchange="flsFecha(\'hasta\',this.value)"></div>' +
      '<div class="fls-top"><input type="search" aria-label="Buscar técnico" placeholder="Busca técnico o vehículo" value="' + esc(S.jq) + '" oninput="flsJQ(this.value)">' + b(S.solo ? 'Ver a todos los técnicos' : 'Ver solo los que siguen en casa', 'flsSolo()') + b('Descargar Excel', 'flsExcel()', 'p') + '</div><div id="fls-jor"><p>Cargando…</p></div>');
    leerJornada(); return true;
  }
  window.flsRango = function (n) { var d = new Date(); S.hasta = ymd(d); d.setDate(d.getDate() - n); S.desde = ymd(d); verCasa(); };
  window.flsFecha = function (k, v) { if (!v) return; S[k] = v; if (S.desde > S.hasta) S[k === 'desde' ? 'hasta' : 'desde'] = v; verCasa(); };
  window.flsJQ = function (v) { S.jq = v; pintarJornada(); };
  window.flsSolo = function () { S.solo = !S.solo; verCasa(); };
  window.flsExcel = function () {
    var X = window.XLSX, L = filtradas(); if (!X || !L.length) { if (window.mostrarPush) window.mostrarPush('Sin datos', 'No hay nada que descargar con esos filtros.'); return; }
    var w = X.utils.book_new(); X.utils.book_append_sheet(w, X.utils.json_to_sheet(L.map(function (j) { return { Día: j.dia, Técnico: j.tecnico, ECO: j.eco, Vehículo: j.unidad, Entrada: j.hora_inicio, Salida: j.hora_fin, 'Salió de casa': j.salio_en ? hm(j.salio_en) : j.en_casa ? 'No salió' : 'Antes de su horario', 'Minutos en casa en horario': j.min_en_casa, 'Último dato del GPS': j.gps_en ? new Date(j.gps_en).toLocaleString('es-MX') : '' }; })), 'Siguen en casa');
    X.writeFile(w, 'Siguen_en_casa_' + S.desde + '_a_' + S.hasta + '.xlsx');
  };

  // ═════ Botón, avisos y actualización ═════
  function puede() { return !PRUEBA.length || PRUEBA.indexOf(yo()) >= 0; }
  function boton() {
    var ref = $('fl-tb-chksemanal'); if (!ref || $('fl-tb-encasa') || !puede()) return;
    var x = document.createElement('button'); x.type = 'button'; x.className = 'fl-tab-btn'; x.id = 'fl-tb-encasa'; x.title = 'Siguen en casa en horario laboral'; x.onclick = function () { window.flVista('encasa'); };
    (ref.parentElement.classList.contains('fl-tb') ? ref : ref.parentElement).insertAdjacentElement('afterend', x);
  }
  async function avisar() {
    if (!window.tcSupabase || !window.tcNotif || AVISAR.indexOf(yo()) < 0 || document.hidden) return;
    var k = 'fls_avisado_' + ymd(new Date()), ya = []; try { ya = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) {}
    var r = await window.tcSupabase.from('gps_jornada').select('geofence_id,tecnico,eco,min_en_casa').eq('dia', ymd(new Date())).eq('en_casa', true).gte('revisado_en', new Date(Date.now() - 45 * 6e4).toISOString()); if (r.error) return;
    var N = r.data.filter(function (j) { return ya.indexOf(j.geofence_id) < 0; }); if (!N.length) return;
    window.tcNotif.agregar({ titulo: N.length === 1 ? 'Un técnico sigue en casa' : N.length + ' técnicos siguen en casa', texto: N.slice(0, 4).map(function (j) { return j.tecnico + ' (ECO ' + j.eco + ')'; }).join(', ') + (N.length > 4 ? ' y ' + (N.length - 4) + ' más' : '') + '. Ver en Flotilla, Revisiones.', nivel: 'pendiente', modulo: 'Flotilla', grupo: 'Siguen en casa', sinVoz: true });
    try { localStorage.setItem(k, JSON.stringify(ya.concat(N.map(function (j) { return j.geofence_id; })))); } catch (e) {}
  }
  setInterval(boton, 1500); setInterval(function () { avisar().catch(function () {}); }, 10 * 6e4); setTimeout(function () { avisar().catch(function () {}); }, 25000);
  setInterval(function () { // con la pantalla abierta, se actualiza sola cada 5 minutos
    if (document.hidden || !C) return; if ($('fls-jor')) leerJornada(); else if ($('fls-mapa') && S.dia === ymd(new Date()) && S.hora == null && !S.reloj) leerDia().then(function (o) { if (o) { var g = $('fls-rango'); if (g) g.max = horaMax(); pintarMapa(); } });
  }, 5 * 6e4);
  window.flPantallas = window.flPantallas || {};
  window.flPantallas.mapa = function (c) { if (!puede()) return false; C = c; return verMapa(); };
  window.flPantallas.encasa = function (c) { if (!puede()) return false; C = c; return verCasa(); };
})();
