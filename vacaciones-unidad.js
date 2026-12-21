/* ══════════════════════════════════════════════════════════════════════
   vacaciones-unidad.js — Entrega de unidad por vacaciones (21-dic-2026, pedido de Cristina)
   Regla: si a alguien se le autorizan vacaciones de MÁS de 1 día y trae
   vehículo de la empresa, debe dejar la unidad en Flotilla antes de salir
   para que se pueda programar.

     · Al aprobarse las vacaciones (permisos.js avisa con el evento
       'tc-ausencia-aprobada') le llega el aviso al colaborador en el portal
       y en la app de Flotilla, y a los responsables de Flotilla.
     · Se da por entregada sola cuando la persona se desvincula del vehículo
       en la app (flotilla_usos) antes de salir; Flotilla también puede
       marcarla a mano.
     · Si llega el primer día de vacaciones y sigue con la unidad: alerta a
       Flotilla y al colaborador, y botón para generar el ACTA ADMINISTRATIVA
       por incumplir con lo solicitado (PDF).
     · Botón de WhatsApp con el mensaje listo (abre WhatsApp para elegir el
       contacto; no hay envío automático sin la API de WhatsApp Business).
   Tablas: rh_solicitudes_ausencia (lee), fl_docs/flotilla_usos (lee),
   flotilla_vac_unidad (seguimiento, vacaciones_unidad.sql). Nada en Firebase.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__vacUnidadCargado) return; window.__vacUnidadCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var ROL = 'flotilla_vac_unidad', POR_PAG = 20;
    var S = { filas: null, err: null, falta: false, tab: 'pend', q: '', pag: 1, el: null, ctx: null };
    var norm = function (e) { return String(e || '').toLowerCase().trim(); };
    var normEco = function (e) { var s = String(e == null ? '' : e).trim(); return /^\d+(\.0+)?$/.test(s) ? String(parseInt(s, 10)) : s; };
    var hoy = M.hoy;
    function diasNat(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5) + 1; }
    function fLarga(f) { return f ? new Date(String(f).slice(0, 10) + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'; }
    var puede = function () { return M.tieneRol(ROL) || M.esAdmin(); };

    // ── Datos ──
    function usosAbiertos(c) {
      var out = [], from = 0;
      function pag() {
        return c.from('fl_docs').select('eco:datos->>eco,email:datos->>email,vin:datos->>vinculadoEn,des:datos->>desvinculadoEn').eq('col', 'flotilla_usos').range(from, from + 999).then(function (r) {
          if (r.error) throw r.error; out = out.concat(r.data || []);
          if ((r.data || []).length === 1000) { from += 1000; return pag(); } return out;
        });
      }
      return pag();
    }
    function cargar() {
      return M.sb().then(function (c) {
        return Promise.all([
          c.from('rh_solicitudes_ausencia').select('id,folio,colaborador_email,colaborador_nombre,departamento,plaza,fecha_inicio,fecha_fin,estatus,tipo,resuelto_en')
            .eq('tipo', 'vacaciones').eq('estatus', 'Aprobada').gte('fecha_fin', sumarDias(hoy(), -60)).order('fecha_inicio', { ascending: true }).limit(1000),
          usosAbiertos(c),
          c.from('flotilla_vac_unidad').select('*').limit(3000)
        ]);
      }).then(function (r) {
        if (r[0].error) throw r[0].error;
        if (r[2].error) { if (/does not exist|schema cache|could not find/i.test(r[2].error.message || '')) { S.falta = true; S.filas = []; return; } throw r[2].error; }
        var seg = {}; (r[2].data || []).forEach(function (x) { seg[String(x.solicitud_id)] = x; });
        var usos = r[1] || [];
        S.filas = (r[0].data || []).filter(function (s) { return diasNat(s.fecha_inicio, s.fecha_fin) > 1; }).map(function (s) {
          var em = norm(s.colaborador_email), g = seg[String(s.id)] || null;
          var mios = usos.filter(function (u) { return norm(u.email) === em && u.vin; });
          var abierto = mios.filter(function (u) { return !u.des; }).sort(function (a, b) { return String(b.vin).localeCompare(String(a.vin)); })[0] || null;
          // ¿Se desvinculó de un vehículo después del aviso/aprobación y antes de salir?
          var desde = (g && g.aviso_en) || s.resuelto_en || s.fecha_inicio;
          var solto = mios.filter(function (u) { return u.des && u.des >= String(desde).slice(0, 10) && String(u.des).slice(0, 10) <= s.fecha_inicio; }).sort(function (a, b) { return String(b.des).localeCompare(String(a.des)); })[0] || null;
          var eco = abierto ? normEco(abierto.eco) : (g && g.eco) || (solto ? normEco(solto.eco) : null);
          var est;
          if (g && g.entregada_en) est = 'entregada';
          else if (!abierto && solto) est = 'entregada_app';
          else if (!abierto && !eco) est = 'sin_unidad';
          else if (!abierto) est = 'entregada_app';
          else if (s.fecha_inicio <= hoy() && s.fecha_fin >= hoy()) est = 'incumplida';
          else if (s.fecha_fin < hoy()) est = 'incumplida';
          else est = 'por_entregar';
          return { s: s, g: g, eco: eco, est: est };
        });
        S.err = null; S.falta = false;
      }).catch(function (e) { S.err = e; S.filas = []; });
    }
    function sumarDias(f, n) { var d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }

    function seguir(f, cambios, accion, detalle) {
      var hist = ((f.g && f.g.historial) || []).concat([M.historialItem(accion, detalle || '')]);
      var fila = Object.assign({ solicitud_id: String(f.s.id), folio: f.s.folio, colaborador_email: norm(f.s.colaborador_email), colaborador_nombre: f.s.colaborador_nombre, eco: f.eco, fecha_inicio: f.s.fecha_inicio, fecha_fin: f.s.fecha_fin, historial: hist, actualizado_en: new Date().toISOString() }, cambios);
      return M.sb().then(function (c) { return c.from('flotilla_vac_unidad').upsert(fila, { onConflict: 'solicitud_id' }).select().single(); })
        .then(function (r) { if (r.error) throw r.error; f.g = r.data; return r.data; });
    }

    function textoAviso(f) {
      return 'Tus vacaciones ' + (f.s.folio || '') + ' del ' + fLarga(f.s.fecha_inicio) + ' al ' + fLarga(f.s.fecha_fin) + ' fueron autorizadas. Antes de salir debes dejar la unidad' + (f.eco ? ' ECO ' + f.eco : '') + ' en Flotilla para que se pueda programar. Desvincúlala en la app al entregarla. Si no la entregas se levanta acta administrativa.';
    }
    // Aviso a la persona (portal + app de Flotilla, misma tabla) y a Flotilla. Solo una vez por solicitud.
    function avisar(f) {
      if ((f.g && f.g.aviso_en) || f.est !== 'por_entregar') return Promise.resolve();
      M.notificarA(f.s.colaborador_email, textoAviso(f), { tipo: 'vac_entrega_unidad', modulo: 'Flotilla', vehiculoEco: f.eco || null, solicitudId: f.s.id });
      M.notificarRol(ROL, f.s.colaborador_nombre + ' sale de vacaciones el ' + fLarga(f.s.fecha_inicio) + ' y debe dejar la unidad' + (f.eco ? ' ECO ' + f.eco : '') + ' en Flotilla.', { tipo: 'vac_entrega_unidad', modulo: 'Flotilla', vehiculoEco: f.eco || null });
      return seguir(f, { aviso_en: new Date().toISOString() }, 'Aviso enviado', 'Portal y app de Flotilla');
    }
    function alertarIncumplida(f) {
      if ((f.g && f.g.incumplida_en) || f.est !== 'incumplida') return Promise.resolve();
      M.notificarRol(ROL, 'INCUMPLIMIENTO: ' + f.s.colaborador_nombre + ' salió de vacaciones (' + fLarga(f.s.fecha_inicio) + ') sin entregar la unidad' + (f.eco ? ' ECO ' + f.eco : '') + '. Genera el acta administrativa en Flotilla → Entrega por vacaciones.', { tipo: 'vac_unidad_incumplida', modulo: 'Flotilla', vehiculoEco: f.eco || null });
      M.notificarA(f.s.colaborador_email, 'No entregaste la unidad' + (f.eco ? ' ECO ' + f.eco : '') + ' antes de salir de vacaciones. Comunícate con Flotilla.', { tipo: 'vac_unidad_incumplida', modulo: 'Flotilla', vehiculoEco: f.eco || null });
      return seguir(f, { incumplida_en: new Date().toISOString() }, 'Incumplimiento detectado', 'Seguía con la unidad el primer día de vacaciones');
    }
    // Revisión: la hace cualquier responsable que abre el módulo (y el portal al aprobar)
    function revisar() {
      return Promise.all((S.filas || []).map(function (f) { return avisar(f).then(function () { return alertarIncumplida(f); }).catch(function (e) { console.warn('[vac-unidad]', e.message || e); }); }));
    }

    // ── Pantalla ──
    var EST = {
      por_entregar: ['Debe entregar antes de salir', 'warn'], incumplida: ['No entregó la unidad', 'bad'],
      entregada: ['Unidad entregada', 'ok'], entregada_app: ['Entregada (se desvinculó en la app)', 'ok'], sin_unidad: ['No trae unidad', 'gris']
    };
    function pintar(el, ctx) {
      S.el = el; S.ctx = ctx;
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      if (S.falta) { el.innerHTML = '<div class="tcm-err"><b>Falta crear la tabla de seguimiento en Supabase</b>Corre una vez el archivo vacaciones_unidad.sql en el editor SQL de Supabase y recarga.</div>'; return; }
      var F = S.filas || [], ed = puede();
      var por = F.filter(function (f) { return f.est === 'por_entregar'; }), inc = F.filter(function (f) { return f.est === 'incumplida'; }), ok = F.filter(function (f) { return f.est === 'entregada' || f.est === 'entregada_app'; });
      var sinActa = inc.filter(function (f) { return !(f.g && f.g.acta_en); });
      ctx.contador('vac-unidad', por.filter(function (f) { return f.s.fecha_inicio <= sumarDias(hoy(), 3); }).length + sinActa.length);
      var tabs = [['pend', 'Por entregar', por.length], ['inc', 'No entregaron', inc.length], ['ok', 'Entregadas', ok.length], ['todas', 'Todas', F.length]];
      var base = { pend: por, inc: inc, ok: ok, todas: F }[S.tab] || por, q = M.norm(S.q);
      var L = base.filter(function (f) { return !q || M.norm([f.s.colaborador_nombre, f.s.folio, f.eco, f.s.departamento, f.s.plaza].join(' ')).indexOf(q) >= 0; })
        .sort(function (a, b) { return String(a.s.fecha_inicio).localeCompare(String(b.s.fecha_inicio)) || String(a.s.colaborador_nombre).localeCompare(String(b.s.colaborador_nombre), 'es'); });
      var pags = Math.max(1, Math.ceil(L.length / POR_PAG)); if (S.pag > pags) S.pag = pags;
      var ver = L.slice((S.pag - 1) * POR_PAG, S.pag * POR_PAG);
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Entrega de unidad por vacaciones</h3><p>Quien sale de vacaciones más de 1 día debe dejar su unidad en Flotilla antes de irse. Al autorizarse las vacaciones le llega el aviso en el portal y en la app. Se marca como entregada sola cuando se desvincula del vehículo en la app. Si el primer día de vacaciones sigue con la unidad, aquí sale en rojo y se genera el acta administrativa.</p></div>' +
        (ed ? '<div class="tcm-acc"><button type="button" class="tcm-b" data-roles title="Quién recibe las alertas de Flotilla">' + svg(IC.user) + 'Responsables</button></div>' : '') + '</div>' +
        '<div class="tcm-kpis"><button type="button" class="tcm-kpi" data-tab="pend"><small>Deben entregar</small><b>' + por.length + '</b><span>Salen en los próximos días</span></button>' +
        '<button type="button" class="tcm-kpi" data-tab="inc"><small>No entregaron</small><b style="color:' + (inc.length ? '#DC2626' : '#15803D') + '">' + inc.length + '</b><span>Sin acta: ' + sinActa.length + '</span></button>' +
        '<button type="button" class="tcm-kpi" data-tab="ok"><small>Entregadas</small><b style="color:#15803D">' + ok.length + '</b><span>Últimos 60 días</span></button></div>' +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:240px" placeholder="Buscar persona, ECO, folio…" value="' + esc(S.q) + '" data-q></div>' +
        (L.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Colaborador</th><th>Vacaciones</th><th>Unidad</th><th>Estado</th><th></th></tr></thead><tbody>' + ver.map(function (f) {
          var e = EST[f.est], i = F.indexOf(f), falta = M.diasEntre(hoy(), f.s.fecha_inicio);
          return '<tr><td><b>' + esc(f.s.colaborador_nombre || f.s.colaborador_email) + '</b><small>' + esc([f.s.departamento, f.s.plaza].filter(Boolean).join(' · ')) + '</small></td>' +
            '<td>' + M.fecha(f.s.fecha_inicio) + ' al ' + M.fecha(f.s.fecha_fin) + '<small>' + esc(f.s.folio || '') + (f.est === 'por_entregar' ? ' · ' + (falta <= 0 ? 'sale hoy' : 'sale en ' + falta + ' día(s)') : '') + '</small></td>' +
            '<td>' + (f.eco ? '<b>ECO ' + esc(f.eco) + '</b>' : '—') + '</td>' +
            '<td>' + M.badge(e[0], e[1]) + (f.g && f.g.aviso_en ? '<small>Avisado ' + M.fechaHora(f.g.aviso_en) + '</small>' : '') + (f.g && f.g.acta_en ? '<small style="color:#B91C1C">Acta generada ' + M.fecha(f.g.acta_en) + '</small>' : '') + '</td>' +
            '<td class="tcm-ac">' +
              '<button type="button" class="tcm-ib" title="Enviar el aviso por WhatsApp (abre WhatsApp con el mensaje listo)" data-wa="' + i + '">' + svg('M21 11.5a8.4 8.4 0 0 1-12.3 7.4L3 21l2.1-5.6A8.4 8.4 0 1 1 21 11.5z', 15) + '</button>' +
              (ed && f.est === 'por_entregar' ? '<button type="button" class="tcm-ib" title="Marcar que ya dejó la unidad en Flotilla" data-ent="' + i + '">' + svg(IC.ok, 15) + '</button>' : '') +
              (ed && f.est === 'incumplida' ? '<button type="button" class="tcm-ib" title="Generar acta administrativa (PDF)" data-acta="' + i + '" style="color:#B91C1C">' + svg('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 12v4M12 18h.01', 15) + '</button><button type="button" class="tcm-ib" title="Ya la entregó (tarde)" data-ent="' + i + '">' + svg(IC.ok, 15) + '</button>' : '') +
              '<button type="button" class="tcm-ib" title="Historial" data-his="' + i + '">' + svg(IC.hist, 15) + '</button></td></tr>';
        }).join('') + '</tbody></table></div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;color:#64748B"><span>Mostrando ' + ((S.pag - 1) * POR_PAG + 1) + '–' + Math.min(S.pag * POR_PAG, L.length) + ' de ' + L.length + '</span><span style="display:flex;gap:6px"><button type="button" class="tcm-b" data-pg="-1"' + (S.pag <= 1 ? ' disabled' : '') + '>Anterior</button><button type="button" class="tcm-b" data-pg="1"' + (S.pag >= pags ? ' disabled' : '') + '>Siguiente</button></span></div>'
          : M.vacio(S.tab === 'pend' ? 'Nadie tiene que entregar unidad' : 'Sin registros', 'Aquí aparecen las vacaciones autorizadas de más de 1 día de quien trae vehículo.'));

      var re = function () { pintar(el, ctx); };
      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); S.pag = 1; re(); }; });
      el.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { S.pag += Number(b.getAttribute('data-pg')); re(); }; });
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { S.q = qi.value; S.pag = 1; clearTimeout(qi._t); qi._t = setTimeout(function () { re(); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      var br = el.querySelector('[data-roles]'); if (br) br.onclick = function () { M.editarRoles([[ROL, 'Flotilla: reciben las alertas de entrega de unidad por vacaciones y generan el acta']], re); };
      el.querySelectorAll('[data-wa]').forEach(function (b) { b.onclick = function () { var f = F[Number(b.getAttribute('data-wa'))]; window.open('https://wa.me/?text=' + encodeURIComponent('Hola ' + (f.s.colaborador_nombre || '') + '. ' + textoAviso(f)), '_blank'); }; });
      el.querySelectorAll('[data-ent]').forEach(function (b) { b.onclick = function () {
        var f = F[Number(b.getAttribute('data-ent'))]; var n = prompt('¿Quién recibió la unidad y en qué condiciones? (opcional)', ''); if (n === null) return;
        seguir(f, { entregada_en: new Date().toISOString(), recibida_por: M.usuario().correo, notas: n || null }, 'Unidad entregada', n).then(recargar).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
      }; });
      el.querySelectorAll('[data-acta]').forEach(function (b) { b.onclick = function () { acta(F[Number(b.getAttribute('data-acta'))]); }; });
      el.querySelectorAll('[data-his]').forEach(function (b) { b.onclick = function () { var f = F[Number(b.getAttribute('data-his'))]; M.modal('Historial · ' + (f.s.colaborador_nombre || ''), M.historialHTML(f.g && f.g.historial), '<button type="button" class="tcm-b" data-x>Cerrar</button>', 520); }; });
    }
    function recargar() { return cargar().then(function () { if (S.el && document.body.contains(S.el)) pintar(S.el, S.ctx); }); }

    // ── Acta administrativa por incumplir con lo solicitado ──
    function acta(f) {
      if (window.flIncidenciaNueva) { window.flIncidenciaNueva({ tipo: 'no_entrego', fecha: f.s.fecha_inicio, eco: f.eco || '', conductor_nombre: f.s.colaborador_nombre, conductor_email: f.s.colaborador_email, empresa: (window.tcEmpresa && window.tcEmpresa.actual()) || undefined, descripcion: 'No entregó la unidad' + (f.eco ? ' ECO ' + f.eco : '') + ' en Flotilla antes de salir de vacaciones (' + f.s.fecha_inicio + ' al ' + f.s.fecha_fin + '), pese al aviso enviado.', procede_acta: true, vac_solicitud_id: String(f.s.id) }); try { seguir(f, {}, 'Incidencia y acta', 'Se abrió la captura de incidencia con acta'); } catch (e) {} return; }
      var J = window.jspdf && window.jspdf.jsPDF; if (!J) { alert('Falta la librería de PDF. Recarga la página.'); return; }
      var emp = (window.tcEmpresa && window.tcEmpresa.actual()) || 'HEDMA TECNOCONTROL';
      var lugar = prompt('Lugar donde se levanta el acta:', 'Chihuahua, Chihuahua'); if (lugar === null) return;
      var d = new J({ unit: 'mm', format: 'letter' }), W = 215.9, x = 20, y = 0, ancho = W - 40;
      var avisado = f.g && f.g.aviso_en ? fLarga(f.g.aviso_en) : fLarga(f.s.resuelto_en);
      d.setFillColor(29, 46, 115); d.rect(0, 0, W, 26, 'F'); d.setFillColor(231, 64, 43); d.rect(0, 26, W, 1.5, 'F');
      d.setTextColor(255, 255, 255); d.setFont('helvetica', 'bold'); d.setFontSize(17); d.text('ACTA ADMINISTRATIVA', x, 13);
      d.setFontSize(10); d.setFont('helvetica', 'normal'); d.text('Incumplimiento: no entregar la unidad antes de salir de vacaciones', x, 20);
      d.text(emp, W - x, 13, { align: 'right' }); d.text('Folio vacaciones: ' + (f.s.folio || '—'), W - x, 20, { align: 'right' });
      y = 40; d.setTextColor(15, 23, 42); d.setFontSize(11);
      var p = function (t, b) { d.setFont('helvetica', b ? 'bold' : 'normal'); var ls = d.splitTextToSize(t, ancho); d.text(ls, x, y); y += ls.length * 5.4 + 3; };
      p('En ' + lugar + ', siendo el ' + fLarga(hoy()) + ', se levanta la presente acta administrativa al colaborador(a) ' + (f.s.colaborador_nombre || '') + (f.s.departamento ? ', del área de ' + f.s.departamento : '') + (f.s.plaza ? ', plaza ' + f.s.plaza : '') + ', por los siguientes:');
      p('HECHOS', true);
      p('1. Al colaborador(a) se le autorizaron vacaciones del ' + fLarga(f.s.fecha_inicio) + ' al ' + fLarga(f.s.fecha_fin) + ' (solicitud ' + (f.s.folio || '') + ').');
      p('2. El ' + avisado + ' se le notificó por el portal y la aplicación de Flotilla que, por ser un periodo mayor a un día, debía entregar en Flotilla la unidad' + (f.eco ? ' ECO ' + f.eco : '') + ' antes de salir, para que pudiera programarse.');
      p('3. Al ' + fLarga(f.s.fecha_inicio) + ', primer día de sus vacaciones, la unidad no había sido entregada y seguía a su cargo según el registro de la aplicación de Flotilla, incumpliendo con lo solicitado.');
      p('Se hace constar lo anterior para los efectos administrativos a que haya lugar conforme al reglamento interior de trabajo y a las políticas de Flotilla.');
      p('Manifestación del colaborador(a):', true);
      d.setDrawColor(148, 163, 184); for (var i = 0; i < 4; i++) { d.line(x, y + 2, W - x, y + 2); y += 8; } y += 8;
      var firma = function (cx, t, n) { d.setDrawColor(15, 23, 42); d.line(cx - 32, y, cx + 32, y); d.setFont('helvetica', 'bold'); d.setFontSize(9.5); d.text(t, cx, y + 5, { align: 'center' }); d.setFont('helvetica', 'normal'); d.setFontSize(8.5); d.text(n || 'Nombre y firma', cx, y + 9.5, { align: 'center' }); };
      firma(W / 4, 'Colaborador(a)', f.s.colaborador_nombre); firma(3 * W / 4, 'Jefe inmediato'); y += 26;
      firma(W / 4, 'Recursos Humanos'); firma(3 * W / 4, 'Flotilla'); y += 26;
      firma(W / 4, 'Testigo'); firma(3 * W / 4, 'Testigo');
      d.save('Acta_no_entrego_unidad_' + String(f.s.colaborador_nombre || 'colaborador').replace(/\W+/g, '_') + '.pdf');
      seguir(f, { acta_en: new Date().toISOString(), acta_por: M.usuario().correo }, 'Acta administrativa generada', lugar).then(recargar).catch(function () {});
    }

    function abrirEn(el, ctx) { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el, ctx); return puede() ? revisar().then(function () { if (document.body.contains(el)) pintar(el, ctx); }) : null; }); }
    var ICONO = 'M5 17h14M5 17a2 2 0 1 1-4 0M19 17a2 2 0 1 0 4 0M3 17V9l3-5h9l4 5h2v8';
    window.tcRegistrarModulo({ id: 'vac-unidad', titulo: 'Entrega por vacaciones', orden: 70, icono: ICONO, ayuda: 'Unidades que se deben dejar en Flotilla antes de salir de vacaciones', areas: ['Recursos Humanos', 'Administración'], abrir: abrirEn });

    // Flotilla tiene su propia pantalla: botón en su barra (junto a Renovaciones) que abre el módulo en ventana
    window.flAbrirVacUnidad = function () {
      M.css();
      var ov = M.modal('Entrega de unidad por vacaciones', '<div id="vu-box"></div>', '<button type="button" class="tcm-b" data-x>Cerrar</button>', 1100);
      abrirEn(ov.querySelector('#vu-box'), { area: 'Flotilla', usuario: M.usuario(), contador: function () {} });
    };
    function ponerBoton() {
      if (document.getElementById('fl-tb-vacunidad')) return;
      var ref = document.getElementById('fl-tb-renovaciones') || document.getElementById('fl-tb-combustible'); if (!ref) return;
      var b = document.createElement('button'); b.className = 'fl-tab-btn'; b.id = 'fl-tb-vacunidad'; b.title = 'Entrega de unidad por vacaciones';
      b.onclick = function () { window.flAbrirVacUnidad(); };
      b.innerHTML = svg(ICONO, 16);
      ref.insertAdjacentElement('afterend', b);
    }
    setInterval(ponerBoton, 1500);

    // Al aprobarse unas vacaciones en el portal (permisos.js), avisar de inmediato
    window.addEventListener('tc-ausencia-aprobada', function (ev) {
      var s = ev.detail || {}; if (s.tipo !== 'vacaciones') return;
      cargar().then(function () { var f = (S.filas || []).find(function (x) { return String(x.s.id) === String(s.id); }); if (f) return avisar(f); }).catch(function (e) { console.warn('[vac-unidad]', e.message || e); });
    });
  }
  iniciar();
})();
