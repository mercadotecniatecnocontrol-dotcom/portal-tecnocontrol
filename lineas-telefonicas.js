/* ══════════════════════════════════════════════════════════════════════
   lineas-telefonicas.js — Control de líneas telefónicas y celulares
   (Administración, 17-dic-2026). Pestaña registrada en modulos-area.js.
   Inventario de todas las líneas: número, compañía, plan, costo, vigencia,
   a quién está asignada, equipo (marca/modelo/IMEI) y el bloqueo de datos
   para redes sociales. Cada cambio queda en el historial de la línea.
   Carga masiva desde Excel. Tabla: adm_lineas_telefonicas.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__lineasCargado) return; window.__lineasCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var ESTATUS = ['Activa', 'Suspendida', 'En resguardo (sin asignar)', 'Cancelada'];
    var TONO = { 'Activa': 'ok', 'Suspendida': 'warn', 'En resguardo (sin asignar)': 'info', 'Cancelada': 'gris' };
    var BLOQ = ['Sin bloqueo', 'Bloqueo solicitado a la compañía', 'Bloqueado por la compañía', 'Bloqueado en el equipo (MDM / control parental)', 'Excepción autorizada'];
    var EMPRESAS = ['HEDMA Tecnocontrol', 'VH Verificación de Hidrocarburos', 'JOMAR Verificaciones', 'Desarrollos y Construcciones Tecno-Control'];
    var S = { lista: null, err: null, tab: 'activas', q: '', comp: '', depto: '', bloq: '' };
    var CAMPOS = [
      ['numero', 'Número (10 dígitos)', 'text'], ['compania', 'Compañía', 'text', 'Telcel, AT&T, Movistar…'], ['plan', 'Plan contratado', 'text', 'Ej. Telcel Empresa 5GB'],
      ['costo_mensual', 'Costo mensual (con IVA)', 'number'], ['datos_gb', 'Datos incluidos (GB)', 'number'], ['cuenta', 'Cuenta / contrato', 'text'],
      ['fecha_contratacion', 'Fecha de contratación', 'date'], ['fecha_vencimiento', 'Fin del plazo forzoso', 'date'], ['dia_corte', 'Día de corte', 'number'],
      ['asignado_nombre', 'Persona asignada', 'text', 'Nombre completo'], ['asignado_email', 'Correo de la persona', 'text'], ['departamento', 'Departamento', 'text'],
      ['equipo_marca', 'Marca del equipo', 'text'], ['equipo_modelo', 'Modelo', 'text'], ['imei', 'IMEI', 'text'], ['fecha_entrega', 'Fecha de entrega del equipo', 'date']
    ];

    function cargar() {
      return M.sb().then(function (c) { return c.from('adm_lineas_telefonicas').select('*').order('asignado_nombre', { ascending: true }); })
        .then(function (r) { if (r.error) throw r.error; S.lista = r.data || []; S.err = null; }).catch(function (e) { S.err = e; S.lista = []; });
    }
    function venceEn(x) { return x.fecha_vencimiento ? -M.diasEntre(x.fecha_vencimiento) : null; }
    function filtrada() {
      var q = M.norm(S.q);
      return (S.lista || []).filter(function (x) {
        if (S.tab === 'activas' && x.estatus === 'Cancelada') return false;
        if (S.tab === 'sinbloq' && !(x.estatus === 'Activa' && (!x.bloqueo_redes || x.bloqueo_redes === 'Sin bloqueo' || x.bloqueo_redes === 'Bloqueo solicitado a la compañía'))) return false;
        if (S.tab === 'vence' && !(venceEn(x) != null && venceEn(x) <= 60 && x.estatus !== 'Cancelada')) return false;
        if (S.tab === 'resguardo' && x.estatus !== 'En resguardo (sin asignar)') return false;
        if (S.tab === 'canceladas' && x.estatus !== 'Cancelada') return false;
        if (S.comp && x.compania !== S.comp) return false;
        if (S.depto && x.departamento !== S.depto) return false;
        if (q && M.norm([x.numero, x.asignado_nombre, x.departamento, x.plan, x.compania, x.imei, x.equipo_modelo].join(' ')).indexOf(q) < 0) return false;
        return true;
      }).sort(function (a, b) { return M.norm(a.asignado_nombre || 'zz').localeCompare(M.norm(b.asignado_nombre || 'zz')); });
    }

    function pintar(el, ctx) {
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      var L = S.lista || [], act = L.filter(function (x) { return x.estatus === 'Activa'; });
      var costo = L.filter(function (x) { return x.estatus !== 'Cancelada'; }).reduce(function (t, x) { return t + Number(x.costo_mensual || 0); }, 0);
      var sinB = act.filter(function (x) { return !x.bloqueo_redes || x.bloqueo_redes === 'Sin bloqueo' || x.bloqueo_redes === 'Bloqueo solicitado a la compañía'; }).length;
      var vence = L.filter(function (x) { var d = venceEn(x); return d != null && d <= 60 && x.estatus !== 'Cancelada'; }).length;
      var resg = L.filter(function (x) { return x.estatus === 'En resguardo (sin asignar)'; }).length;
      var kpi = function (t, v, s, tab) { return '<button type="button" class="tcm-kpi" data-tab="' + tab + '"><small>' + t + '</small><b>' + v + '</b><span>' + s + '</span></button>'; };
      var tabs = [['activas', 'Vigentes', L.filter(function (x) { return x.estatus !== 'Cancelada'; }).length], ['sinbloq', 'Sin bloqueo de redes', sinB], ['vence', 'Plazo por vencer', vence], ['resguardo', 'En resguardo', resg], ['canceladas', 'Canceladas', L.filter(function (x) { return x.estatus === 'Cancelada'; }).length], ['todas', 'Todas', L.length]];
      var l = filtrada();
      var uniq = function (k) { return Array.from(new Set(L.map(function (x) { return x[k]; }).filter(Boolean))).sort(); };
      // costo por departamento
      var porDep = {}; L.filter(function (x) { return x.estatus !== 'Cancelada'; }).forEach(function (x) { var k = x.departamento || 'Sin departamento'; porDep[k] = (porDep[k] || 0) + Number(x.costo_mensual || 0); });
      var deps = Object.keys(porDep).sort(function (a, b) { return porDep[b] - porDep[a]; });
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Líneas telefónicas y celulares</h3><p>Todas las líneas de la empresa: plan, costo, a quién está asignada, el equipo y si ya tiene bloqueados los datos para redes sociales. Cada cambio queda guardado en el historial de la línea.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-imp title="Sube un Excel con una línea por renglón">' + svg(IC.subir) + 'Cargar desde Excel</button><button type="button" class="tcm-b" data-csv>' + svg(IC.bajar) + 'Exportar</button><button type="button" class="tcm-b pri" data-nueva>' + svg(IC.mas) + 'Nueva línea</button></div></div>' +
        '<div class="tcm-kpis">' + kpi('Líneas activas', act.length, L.length + ' registradas en total', 'activas') + kpi('Costo mensual', M.money(costo), M.money(costo * 12) + ' al año', 'activas') + kpi('Sin bloqueo de redes', sinB, 'Activas que aún usan redes sociales', 'sinbloq') + kpi('Plazo forzoso por vencer', vence, 'En los próximos 60 días', 'vence') + kpi('En resguardo', resg, 'Líneas pagadas sin persona asignada', 'resguardo') + '</div>' +
        (deps.length ? '<div class="tcm-sec">Costo mensual por departamento</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px">' + deps.map(function (d) { return '<span class="tcm-bd" style="background:#F1F5F9;color:#1D2E73;cursor:pointer" data-dep="' + esc(d) + '">' + esc(d) + ' · ' + M.money(porDep[d]) + '</span>'; }).join('') + '</div>' : '') +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" style="min-width:240px" placeholder="Buscar número, persona, IMEI, plan…" value="' + esc(S.q) + '" data-q>' +
        '<select class="tcm-se" data-f="comp"><option value="">Todas las compañías</option>' + uniq('compania').map(function (e) { return '<option' + (S.comp === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</select>' +
        '<select class="tcm-se" data-f="depto"><option value="">Todos los departamentos</option>' + uniq('departamento').map(function (e) { return '<option' + (S.depto === e ? ' selected' : '') + '>' + esc(e) + '</option>'; }).join('') + '</select></div>' +
        (l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Número</th><th>Asignada a</th><th>Plan</th><th class="r">Costo</th><th>Plazo</th><th>Equipo</th><th>Redes sociales</th><th>Estatus</th><th></th></tr></thead><tbody>' +
          l.map(function (x) {
            var d = venceEn(x), b = x.bloqueo_redes || 'Sin bloqueo';
            var bt = /^Bloqueado/.test(b) ? 'ok' : b === 'Excepción autorizada' ? 'info' : b === 'Bloqueo solicitado a la compañía' ? 'warn' : 'bad';
            return '<tr><td><b style="font-family:monospace">' + esc(fmtNum(x.numero)) + '</b><small>' + esc(x.compania || '') + '</small></td>' +
              '<td><b>' + esc(x.asignado_nombre || '—') + '</b><small>' + esc(x.departamento || '') + '</small></td>' +
              '<td>' + esc(x.plan || '—') + '<small>' + (x.datos_gb ? esc(x.datos_gb) + ' GB' : '') + '</small></td><td class="r">' + M.money(x.costo_mensual) + '</td>' +
              '<td>' + (x.fecha_vencimiento ? M.fecha(x.fecha_vencimiento) + '<small style="color:' + (d < 0 ? '#64748B' : d <= 60 ? '#B45309' : '#94A3B8') + '">' + (d < 0 ? 'Ya sin plazo forzoso' : 'Faltan ' + d + ' días') + '</small>' : '—') + '</td>' +
              '<td>' + esc([x.equipo_marca, x.equipo_modelo].filter(Boolean).join(' ') || '—') + '<small>' + (x.imei ? 'IMEI ' + esc(x.imei) : '') + '</small></td>' +
              '<td>' + M.badge(b, bt) + '</td><td>' + M.badge(x.estatus || 'Activa', TONO[x.estatus]) + '</td>' +
              '<td class="tcm-ac"><button type="button" class="tcm-ib" title="Ver, editar o reasignar" data-ed="' + x.id + '">' + svg(IC.edit, 15) + '</button></td></tr>';
          }).join('') + '</tbody></table></div>'
          : M.vacio('Sin líneas que mostrar', L.length ? 'Cambia el filtro o la búsqueda.' : 'Agrega las líneas una por una o súbelas todas desde Excel.'));

      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); pintar(el, ctx); }; });
      el.querySelectorAll('[data-dep]').forEach(function (b) { b.onclick = function () { S.depto = b.getAttribute('data-dep') === 'Sin departamento' ? '' : b.getAttribute('data-dep'); pintar(el, ctx); }; });
      el.querySelectorAll('[data-f]').forEach(function (s) { s.onchange = function () { S[s.getAttribute('data-f')] = s.value; pintar(el, ctx); }; });
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { S.q = qi.value; clearTimeout(qi._t); qi._t = setTimeout(function () { pintar(el, ctx); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      el.querySelector('[data-nueva]').onclick = function () { editar(null, el, ctx); };
      el.querySelector('[data-imp]').onclick = function () { importar(el, ctx); };
      el.querySelectorAll('[data-ed]').forEach(function (b) { b.onclick = function () { editar(b.getAttribute('data-ed'), el, ctx); }; });
      el.querySelector('[data-csv]').onclick = function () {
        M.csv('lineas_telefonicas', [['Número', 'Compañía', 'Plan', 'Costo mensual', 'GB', 'Cuenta', 'Contratación', 'Fin plazo', 'Día de corte', 'Empresa', 'Asignada a', 'Correo', 'Departamento', 'Marca', 'Modelo', 'IMEI', 'Entrega equipo', 'Bloqueo redes', 'Fecha bloqueo', 'Estatus', 'Notas']].concat(l.map(function (x) {
          return [x.numero, x.compania, x.plan, x.costo_mensual, x.datos_gb, x.cuenta, x.fecha_contratacion, x.fecha_vencimiento, x.dia_corte, x.empresa, x.asignado_nombre, x.asignado_email, x.departamento, x.equipo_marca, x.equipo_modelo, x.imei, x.fecha_entrega, x.bloqueo_redes, x.bloqueo_fecha, x.estatus, x.notas];
        })));
      };
    }
    function fmtNum(n) { var d = String(n || '').replace(/\D/g, ''); return d.length === 10 ? d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6) : (n || '—'); }

    function editar(id, el, ctx) {
      var x = id ? (S.lista || []).find(function (z) { return String(z.id) === String(id); }) : { estatus: 'Activa', bloqueo_redes: 'Sin bloqueo', empresa: EMPRESAS[0] };
      if (!x) return;
      var inp = function (c) { var v = x[c[0]] == null ? '' : x[c[0]]; return '<label class="tcm-lb">' + c[1] + '<input class="tcm-in" type="' + c[2] + '" data-c="' + c[0] + '" value="' + esc(v) + '" placeholder="' + esc(c[3] || '') + '"' + (c[2] === 'number' ? ' step="0.01"' : '') + '></label>'; };
      var sel = function (c, t, ops) { return '<label class="tcm-lb">' + t + '<select class="tcm-se" data-c="' + c + '">' + ops.map(function (o) { return '<option' + (x[c] === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></label>'; };
      var cuerpo = '<div class="tcm-sec" style="margin-top:0">Línea y plan</div><div class="tcm-grid">' + CAMPOS.slice(0, 9).map(inp).join('') + sel('empresa', 'Empresa que paga', EMPRESAS) + '</div>' +
        '<div class="tcm-sec">Asignación y equipo</div><div class="tcm-grid">' + CAMPOS.slice(9).map(inp).join('') + sel('estatus', 'Estatus', ESTATUS) + '</div>' +
        '<div class="tcm-sec">Datos móviles en redes sociales</div><div class="tcm-grid">' + sel('bloqueo_redes', '¿Está bloqueado?', BLOQ) + '<label class="tcm-lb">Fecha del bloqueo<input class="tcm-in" type="date" data-c="bloqueo_fecha" value="' + esc(x.bloqueo_fecha || '') + '"></label><label class="tcm-lb">Folio con la compañía / app usada<input class="tcm-in" data-c="bloqueo_referencia" value="' + esc(x.bloqueo_referencia || '') + '"></label></div>' +
        '<label class="tcm-lb">Notas<textarea class="tcm-ta" data-c="notas">' + esc(x.notas || '') + '</textarea></label>' +
        '<label class="tcm-lb">Documentos (contrato, responsiva firmada, factura del equipo…)<input type="file" multiple id="ln-arch" class="tcm-in" style="padding:5px"></label>' +
        (id ? '<div class="tcm-sec">Documentos</div>' + M.adjuntosHTML(x.adjuntos) + '<div class="tcm-sec">Historial de la línea</div>' + M.historialHTML(x.historial) : '');
      var ov = M.modal(id ? 'Línea ' + fmtNum(x.numero) : 'Nueva línea', cuerpo, '<button type="button" class="tcm-b" data-x>Cerrar</button><button type="button" class="tcm-b pri" data-ok>' + svg(IC.ok) + 'Guardar</button>', 820);
      ov.querySelector('[data-ok]').onclick = function () {
        var nuevo = {}; ov.querySelectorAll('[data-c]').forEach(function (i) { var v = i.value.trim(); nuevo[i.getAttribute('data-c')] = i.type === 'number' ? (v === '' ? null : Number(v)) : (v === '' ? null : v); });
        if (!nuevo.numero) { alert('Escribe el número de la línea.'); return; }
        nuevo.numero = String(nuevo.numero).replace(/\D/g, '') || nuevo.numero;
        if (nuevo.asignado_email) nuevo.asignado_email = nuevo.asignado_email.toLowerCase();
        var cambios = [];
        if (id) Object.keys(nuevo).forEach(function (k) { if (String(nuevo[k] == null ? '' : nuevo[k]) !== String(x[k] == null ? '' : x[k])) cambios.push(k); });
        var etiqueta = function (k) { var c = CAMPOS.find(function (z) { return z[0] === k; }); return c ? c[1] : ({ estatus: 'Estatus', bloqueo_redes: 'Bloqueo de redes', bloqueo_fecha: 'Fecha de bloqueo', bloqueo_referencia: 'Referencia de bloqueo', notas: 'Notas', empresa: 'Empresa' })[k] || k; };
        var det = cambios.map(function (k) { return etiqueta(k) + ': ' + (x[k] == null ? '—' : x[k]) + ' → ' + (nuevo[k] == null ? '—' : nuevo[k]); }).join(' · ');
        var accion = !id ? 'Línea registrada' : cambios.indexOf('asignado_nombre') >= 0 ? 'Reasignada' : cambios.indexOf('bloqueo_redes') >= 0 ? 'Cambio en bloqueo de redes' : 'Datos actualizados';
        var btn = this; btn.disabled = true;
        Promise.all(Array.from(ov.querySelector('#ln-arch').files || []).map(function (f) { return M.subir(f, 'lineas'); })).then(function (adj) {
          nuevo.adjuntos = (x.adjuntos || []).concat(adj);
          if (id && !cambios.length && !adj.length) return { error: null };
          nuevo.historial = (x.historial || []).concat([M.historialItem(accion, det || (adj.length ? adj.length + ' documento(s) agregado(s)' : ''))]);
          nuevo.actualizado_en = new Date().toISOString();
          return M.sb().then(function (c) { return id ? c.from('adm_lineas_telefonicas').update(nuevo).eq('id', id) : c.from('adm_lineas_telefonicas').insert(nuevo); });
        }).then(function (r) { if (r.error) throw r.error; ov.remove(); return cargar(); }).then(function () { pintar(el, ctx); })
          .catch(function (e) { btn.disabled = false; alert(/duplicate|unique/i.test(e.message || '') ? 'Ese número ya está registrado.' : 'No se guardó: ' + (e.message || e)); });
      };
    }

    function importar(el, ctx) {
      var ov = M.modal('Cargar líneas desde Excel', '<p class="tcm-muted" style="margin-top:0">Sube el Excel tal como lo tengan (por ejemplo el de la compañía). Busco las columnas por su nombre: número/línea, compañía, plan, costo/renta, GB, vencimiento/plazo, usuario/asignado, departamento/área, marca, modelo e IMEI. Si un número ya existe, se actualiza; si no, se agrega.</p><input type="file" accept=".xlsx,.xls,.csv" id="ln-xls" class="tcm-in" style="padding:5px;width:100%"><div id="ln-prev" style="margin-top:12px"></div>', '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok disabled>Guardar líneas</button>', 820);
      var filasOk = [];
      ov.querySelector('#ln-xls').onchange = function () {
        var f = this.files[0]; if (!f) return;
        M.leerTabla(f).then(function (filas) {
          var h = M.encabezado(filas, /numero|linea|telefono|celular|plan|compan|operador|usuario|asignad|imei|costo|renta/);
          var enc = filas[h] || [], col = function (rx) { return M.columna(enc, rx); };
          var C = { numero: col(/^(numero|no\.? de linea|linea|telefono|celular|dn|msisdn)/), compania: col(/compan|operador|carrier/), plan: col(/plan|paquete/), costo_mensual: col(/costo|renta|importe|precio/), datos_gb: col(/gb|datos/), fecha_vencimiento: col(/venc|plazo|fin/), asignado_nombre: col(/usuario|asignad|nombre|responsable|empleado/), departamento: col(/depart|area/), equipo_marca: col(/marca/), equipo_modelo: col(/modelo|equipo/), imei: col(/imei/) };
          if (C.numero < 0) { ov.querySelector('#ln-prev').innerHTML = '<div class="tcm-err"><b>No encontré la columna del número</b>Revisa que el Excel tenga una columna llamada Número, Línea o Teléfono.</div>'; return; }
          filasOk = [];
          for (var i = h + 1; i < filas.length; i++) {
            var r = filas[i], num = String(r[C.numero] || '').replace(/\D/g, ''); if (num.length < 8) continue;
            var o = { numero: num, estatus: 'Activa' };
            Object.keys(C).forEach(function (k) { if (k !== 'numero' && C[k] >= 0 && r[C[k]] !== '') o[k] = k === 'costo_mensual' || k === 'datos_gb' ? M.num(r[C[k]]) : k === 'fecha_vencimiento' ? (M.fechaDe(r[C[k]]) || null) : String(r[C[k]]).trim(); });
            filasOk.push(o);
          }
          var ya = new Set((S.lista || []).map(function (x) { return x.numero; }));
          ov.querySelector('#ln-prev').innerHTML = '<div class="tcm-note">' + filasOk.length + ' líneas encontradas: ' + filasOk.filter(function (o) { return !ya.has(o.numero); }).length + ' nuevas y ' + filasOk.filter(function (o) { return ya.has(o.numero); }).length + ' ya registradas (se actualizan).</div>' +
            '<div class="tcm-tw" style="max-height:300px"><table class="tcm-tb" data-ui-nopage><thead><tr><th>Número</th><th>Compañía</th><th>Plan</th><th class="r">Costo</th><th>Asignada a</th><th>Depto.</th></tr></thead><tbody>' + filasOk.slice(0, 200).map(function (o) { return '<tr><td>' + esc(fmtNum(o.numero)) + (ya.has(o.numero) ? ' <small>ya existe</small>' : '') + '</td><td>' + esc(o.compania || '') + '</td><td>' + esc(o.plan || '') + '</td><td class="r">' + M.money(o.costo_mensual) + '</td><td>' + esc(o.asignado_nombre || '') + '</td><td>' + esc(o.departamento || '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
          ov.querySelector('[data-ok]').disabled = !filasOk.length;
        }).catch(function (e) { alert('No pude leer el archivo: ' + (e.message || e)); });
      };
      ov.querySelector('[data-ok]').onclick = function () {
        var btn = this; btn.disabled = true; btn.textContent = 'Guardando…';
        var porNum = {}; (S.lista || []).forEach(function (x) { porNum[x.numero] = x; });
        var filas = filasOk.map(function (o) {
          var prev = porNum[o.numero];
          return Object.assign({}, prev || {}, o, { historial: ((prev && prev.historial) || []).concat([M.historialItem(prev ? 'Actualizada desde Excel' : 'Registrada desde Excel', '')]), actualizado_en: new Date().toISOString() });
        });
        filas.forEach(function (f) { delete f.id; delete f.creado_en; });
        M.sb().then(function (c) { return c.from('adm_lineas_telefonicas').upsert(filas, { onConflict: 'numero' }); })
          .then(function (r) { if (r.error) throw r.error; ov.remove(); return cargar(); }).then(function () { pintar(el, ctx); })
          .catch(function (e) { btn.disabled = false; btn.textContent = 'Guardar líneas'; alert('No se guardó: ' + (e.message || e)); });
      };
    }

    window.tcRegistrarModulo({
      id: 'lineas', titulo: 'Líneas telefónicas', orden: 30, icono: 'M5 2h14a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM11 18h2',
      ayuda: 'Inventario de líneas, planes, asignación y bloqueo de redes sociales', areas: ['Administración'],
      abrir: function (el, ctx) { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el, ctx); }); }
    });
  }
  iniciar();
})();
