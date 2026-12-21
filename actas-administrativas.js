/* ══════════════════════════════════════════════════════════════════════
   actas-administrativas.js — Acta administrativa en Word (21-dic-2026)
   Mismo formato que usa Lucero (ACTA ADMINISTRATIVA, letra 14, texto
   justificado): lugar, hora y fecha · representante legal de la empresa ·
   domicilio · supervisor y trabajador presentes · motivo · hechos ·
   generales del trabajador (antigüedad y horario) · su versión de los
   hechos · preguntas con espacio de respuesta · firmas (empresa,
   trabajador y dos testigos).
   Sale en .docx para que se pueda corregir antes de imprimir.

   Uso:  tcActa.generar({ empresa, trabajador, supervisor, cargoSupervisor,
                         motivo, hechos:[párrafos], fecha:'AAAA-MM-DD', hora:'HH:MM',
                         ingreso:'AAAA-MM-DD', horario, preguntas:[…] })
         tcActa.empresas()  → datos legales por empresa (tabla actas_empresas)
         tcActa.editarEmpresas()  → ventana para corregirlos
   Librería: docx (cdn.jsdelivr.net). Datos: Supabase. Nada en Firebase.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.tcActa) return;
  var DOCX = 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.min.js';
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var cache = null;

  function cargarDocx() {
    if (window.docx) return Promise.resolve(window.docx);
    return new Promise(function (ok, ko) { var s = document.createElement('script'); s.src = DOCX; s.onload = function () { ok(window.docx); }; s.onerror = function () { ko(new Error('No se pudo cargar el generador de Word. Revisa tu internet y recarga.')); }; document.head.appendChild(s); });
  }
  function sb() { return window.tcSb ? window.tcSb() : (window.tcMod ? window.tcMod.sb() : Promise.reject(new Error('Supabase no está listo'))); }
  function fechaLarga(f) { var d = new Date(String(f).slice(0, 10) + 'T12:00:00'); return d.getDate() + ' de ' + MESES[d.getMonth()] + ' del ' + d.getFullYear(); }
  function ingresoTxt(f) { var d = new Date(String(f).slice(0, 10) + 'T12:00:00'); return String(d.getDate()).padStart(2, '0') + ' de ' + MESES[d.getMonth()].toUpperCase() + ' de ' + d.getFullYear(); }
  function may(t) { return String(t || '').toUpperCase(); }

  function empresas(forzar) {
    if (cache && !forzar) return Promise.resolve(cache);
    return sb().then(function (c) { return c.from('actas_empresas').select('*'); }).then(function (r) {
      if (r.error) throw r.error; cache = {}; (r.data || []).forEach(function (x) { cache[x.empresa] = x; }); return cache;
    }).catch(function (e) { console.warn('[actas] actas_empresas:', e.message || e); cache = {}; return cache; });
  }

  // ── Generar el Word ──
  function generar(d) {
    d = d || {};
    return Promise.all([cargarDocx(), empresas()]).then(function (r) {
      var X = r[0], E = (r[1] || {})[d.empresa] || {};
      var razon = E.razon_social || d.empresa || 'HEDMA TECNOCONTROL, S.A. DE C.V.';
      var rep = E.representante || '______________________________';
      var dom = E.domicilio || '______________________________';
      var ciudad = E.ciudad || 'Chihuahua, Chih.';
      var trab = may(d.trabajador || '______________________');
      var sup = may(d.supervisor || '______________________');
      var cargo = d.cargoSupervisor || 'supervisor';
      var S = 28; // 14 pt
      var t = function (txt, b) { return new X.TextRun({ text: String(txt), bold: !!b, size: S, font: 'Arial' }); };
      var P = function (runs, o) { o = o || {}; return new X.Paragraph({ children: runs, alignment: o.al || X.AlignmentType.JUSTIFIED, spacing: { after: o.after == null ? 200 : o.after, line: 300 } }); };
      var vacio = function () { return P([t('')], { after: 0 }); };
      var hijos = [];
      hijos.push(P([t('ACTA ADMINISTRATIVA', true)], { al: X.AlignmentType.CENTER, after: 300 }));
      hijos.push(P([
        t('En la ciudad de ' + ciudad + ', siendo las '), t(d.hora || '__:__', true), t(' horas del día '), t(fechaLarga(d.fecha || new Date().toISOString()), true),
        t(' el suscrito C. '), t(may(rep), true), t(' en mi calidad de Representante Legal de la moral denominada '), t(may(razon), true),
        t(', estando constituidos en el domicilio de la empresa ubicado en ' + dom + ', estando presentes el C. '), t(sup, true), t(', en su carácter de ' + cargo + ', así como el C. '), t(trab, true),
        t(', como trabajador de la empresa. A continuación, se procedió a levantar la presente acta con el objeto de averiguar los hechos protagonizados por el trabajador '), t(trab, true), t(', consistentes en:  '), t(may(d.motivo || ''), true)
      ]));
      (d.hechos || []).filter(Boolean).forEach(function (h) { hijos.push(P([t(h)])); });
      hijos.push(P([t('La presente acta se levanta para dejar constancia de los hechos y para los efectos administrativos y laborales a que haya lugar.')]));
      hijos.push(P([
        t('A continuación, se procede a preguntar al trabajador el C. '), t(trab, true), t(', sus generales de trabajo; manifestando llamarse como ha quedado escrito, con una antigüedad en la empresa desde el '),
        t(d.ingreso ? ingresoTxt(d.ingreso) : '______________', true), t('; con un horario de labores que manifiesta el trabajador es ' + (d.horario || 'de las ____ a las ____ horas de lunes a viernes y los sábados de las ____ a las ____ horas, descansando los domingos de cada semana') + '.')
      ]));
      hijos.push(P([t('A continuación, se procede a preguntar al trabajador el C. '), t(trab, true), t(', que hechos según su dicho acontecieron en relación al referido suceso motivo de la presente acta: ' + '_'.repeat(190))]));
      var preg = (d.preguntas && d.preguntas.length ? d.preguntas : ['¿Cuáles son las causas por las cuales se realizaron estas conductas incorrectas?']);
      hijos.push(P([t('A continuación, se procede a preguntar al trabajador el C. '), t(trab, true), t(', lo siguiente:')]));
      preg.forEach(function (q, i) {
        hijos.push(P([t((i + 1) + '.-', true), t(' Que diga el trabajador el C. '), t(trab, true), t(', ' + q)]));
        hijos.push(P([t('Respuesta: ', true), t('_'.repeat(120))], { after: 300 }));
      });
      hijos.push(P([t('Con lo anterior se dio por terminada la presente acta, firmando para constancia los que en ella intervinieron y así quisieron hacerlo.')], { after: 600 }));
      var sinBorde = { top: { style: X.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, bottom: { style: X.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, left: { style: X.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, right: { style: X.BorderStyle.NONE, size: 0, color: 'FFFFFF' } };
      var celda = function (et, nombre) {
        return new X.TableCell({ borders: sinBorde, width: { size: 50, type: X.WidthType.PERCENTAGE }, children: [
          P([t(et, true)], { al: X.AlignmentType.LEFT, after: 700 }), P([t('________________________')], { al: X.AlignmentType.LEFT, after: 60 }), P([t(nombre, true)], { al: X.AlignmentType.LEFT, after: 500 })] });
      };
      hijos.push(new X.Table({ width: { size: 100, type: X.WidthType.PERCENTAGE }, borders: X.TableBorders ? X.TableBorders.NONE : undefined, rows: [
        new X.TableRow({ children: [celda('POR LA EMPRESA:', 'EL C. ' + may(rep)), celda('TESTIGO 1', d.testigo1 ? may(d.testigo1) : 'NOMBRE DEL ' + may(cargo))] }),
        new X.TableRow({ children: [celda('EL TRABAJADOR:', 'EL C. ' + trab), celda('TESTIGO 2', d.testigo2 ? may(d.testigo2) : 'NOMBRE')] })
      ] }));
      var doc = new X.Document({ sections: [{ properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1417, bottom: 1417, left: 1701, right: 1701 } } }, children: hijos }] });
      return X.Packer.toBlob(doc);
    }).then(function (blob) {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = 'ACTA_ADMINISTRATIVA_' + may(d.trabajador || 'TRABAJADOR').replace(/[^A-Z0-9]+/g, '_') + '.docx';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      return blob;
    });
  }

  // ── Datos legales por empresa (razón social, representante, domicilio) ──
  function editarEmpresas() {
    var M = window.tcMod; if (!M) { alert('Recarga la página.'); return; }
    var lista = (window.tcEmpresa && window.tcEmpresa.LISTA ? window.tcEmpresa.LISTA.map(function (e) { return e.nombre; }) : ['TECNOCONTROL', 'JOMAR', 'VH', 'DESARROLLOS']);
    empresas(true).then(function (E) {
      var esc = M.esc;
      var cuerpo = '<p class="tcm-muted" style="margin:0 0 10px">Estos datos salen en el primer párrafo del acta. Solo se llenan una vez por empresa.</p>' + lista.map(function (n) {
        var x = E[n] || {};
        return '<div style="border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;margin-bottom:8px"><b style="font-size:12.5px">' + esc(n) + '</b><div class="tcm-grid">' +
          '<label class="tcm-lb">Razón social<input class="tcm-in" data-e="' + esc(n) + '" data-c="razon_social" value="' + esc(x.razon_social || '') + '"></label>' +
          '<label class="tcm-lb">Representante legal<input class="tcm-in" data-e="' + esc(n) + '" data-c="representante" value="' + esc(x.representante || '') + '"></label></div>' +
          '<div class="tcm-grid"><label class="tcm-lb">Domicilio<input class="tcm-in" data-e="' + esc(n) + '" data-c="domicilio" value="' + esc(x.domicilio || '') + '"></label>' +
          '<label class="tcm-lb">Ciudad<input class="tcm-in" data-e="' + esc(n) + '" data-c="ciudad" value="' + esc(x.ciudad || 'Chihuahua, Chih.') + '"></label></div></div>';
      }).join('');
      var ov = M.modal('Datos de las empresas para las actas', cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Guardar</button>', 760);
      ov.querySelector('[data-ok]').onclick = function () {
        var filas = {};
        ov.querySelectorAll('[data-e]').forEach(function (i) { var n = i.getAttribute('data-e'); filas[n] = filas[n] || { empresa: n }; filas[n][i.getAttribute('data-c')] = i.value.trim() || null; });
        var rows = Object.keys(filas).map(function (k) { return filas[k]; }).filter(function (f) { return f.razon_social || f.representante || f.domicilio; });
        sb().then(function (c) { return c.from('actas_empresas').upsert(rows, { onConflict: 'empresa' }); }).then(function (r) { if (r.error) throw r.error; ov.remove(); return empresas(true); }).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
      };
    });
  }

  window.tcActa = { generar: generar, empresas: empresas, editarEmpresas: editarEmpresas };
})();
