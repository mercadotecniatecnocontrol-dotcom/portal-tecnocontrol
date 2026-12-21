/* ══════════════════════════════════════════════════════════════════════
   flotilla-incidencias.js — Incidencias de vehículos (21-dic-2026, pedido de Cristina)
   · Se registra lo que pasó con una unidad (choque, mal uso, multa, uso no
     autorizado, faltante de herramienta, no entregó la unidad, etc.).
   · El acta administrativa solo procede si hay incidencia Y la aprueba
     Paloma o Cristina (rol flotilla_actas_aprueban). Al aplicarse, el acta
     cuenta como LLAMADA DE ATENCIÓN. Se genera en Word con el formato de
     Lucero (actas-administrativas.js), con los hechos ya redactados.
   · Reporte de incidencias por periodo (Excel y PDF) para dar seguimiento.
   · Separado por empresa (selector global). Evidencias en Supabase Storage.
   Tablas: flotilla_incidencias, actas_empresas (flotilla_incidencias.sql).
   Nada en Firebase.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__flIncCargado) return; window.__flIncCargado = true;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var ROL = 'flotilla_incidencias', POR_PAG = 20, REINC_DIAS = 90, REINC_N = 2;
    var E = function () { return window.tcEmpresa || { actual: function () { return ''; }, coincide: function () { return true; }, porDefecto: function () { return 'TECNOCONTROL'; }, opcionesHTML: function () { return '<option>TECNOCONTROL</option>'; }, chip: function (n) { return esc(n || ''); }, nombre: function (v) { return v || 'TECNOCONTROL'; } }; };
    // Criterio para el acta:  'si' siempre · 'no' nunca · 'resp' si fue responsabilidad del conductor · 'reinc' solo si es reincidente
    var TIPOS = [
      { k: 'choque', t: 'Choque o accidente', acta: 'resp', motivo: 'DAÑOS A LA UNIDAD POR ACCIDENTE VIAL BAJO SU RESPONSABILIDAD', efecto: 'Esta situación pone en riesgo la integridad física del personal y de terceros, además de generar costos de reparación y la pérdida de disponibilidad de la unidad.' },
      { k: 'mal_uso', t: 'Daño a la unidad por mal uso', acta: 'si', motivo: 'DAÑO A LA UNIDAD POR MAL USO', efecto: 'Esta situación afecta el patrimonio de la empresa, genera costos de reparación y limita la disponibilidad de la unidad para las actividades programadas.' },
      { k: 'multa', t: 'Multa de tránsito', acta: 'si', motivo: 'INFRACCIÓN DE TRÁNSITO CON UNIDAD DE LA EMPRESA', efecto: 'Esta situación genera un costo para la empresa y refleja el incumplimiento del reglamento de tránsito y de las políticas de uso de vehículos.' },
      { k: 'no_autorizado', t: 'Uso no autorizado o fuera de horario', acta: 'si', motivo: 'USO NO AUTORIZADO DE UNIDAD DE LA EMPRESA', efecto: 'Esta situación contraviene las políticas de uso de vehículos, expone a la empresa a riesgos y genera gastos de combustible y desgaste no justificados.' },
      { k: 'velocidad', t: 'Exceso de velocidad (GPS)', acta: 'si', motivo: 'EXCESO DE VELOCIDAD CON UNIDAD DE LA EMPRESA', efecto: 'Esta situación pone en riesgo la integridad del conductor, de terceros y de la unidad, y contraviene las políticas de manejo seguro de la empresa.' },
      { k: 'no_entrego', t: 'No entregó la unidad al salir de vacaciones', acta: 'si', motivo: 'INCUMPLIMIENTO DE LO SOLICITADO: NO ENTREGAR LA UNIDAD AL SALIR DE VACACIONES', efecto: 'Esta situación impidió que la unidad se programara para otras actividades durante su ausencia y contraviene la indicación que se le hizo por escrito.' },
      { k: 'herramienta', t: 'Faltante de herramienta o equipo', acta: 'si', motivo: 'FALTANTE DE HERRAMIENTA O EQUIPO A SU CARGO', efecto: 'Esta situación afecta el patrimonio de la empresa y la capacidad de atender los servicios programados.' },
      { k: 'checklist', t: 'No hizo el checklist de la unidad', acta: 'reinc', motivo: 'INCUMPLIMIENTO DEL CHECKLIST DE LA UNIDAD', efecto: 'Esta situación impide detectar a tiempo fallas y daños de la unidad, y contraviene las políticas de Flotilla.' },
      { k: 'descuido', t: 'Unidad sucia o descuidada', acta: 'reinc', motivo: 'DESCUIDO DE LA UNIDAD A SU CARGO', efecto: 'Esta situación deteriora la unidad y la imagen de la empresa ante los clientes.' },
      { k: 'falla', t: 'Falla mecánica (no imputable al conductor)', acta: 'no', motivo: '', efecto: '' },
      { k: 'otro', t: 'Otro', acta: 'manual', motivo: '', efecto: '' }
    ];
    var TT = {}; TIPOS.forEach(function (x) { TT[x.k] = x; });
    var hoy = M.hoy;
    var S = { lista: null, veh: [], usuarios: [], err: null, falta: false, tab: 'lista', q: '', tipo: '', desde: sumar(hoy(), -30), hasta: hoy(), pag: 1, el: null, ctx: null };
    function sumar(f, n) { var d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
    var puede = function () { return M.tieneRol(ROL) || M.esAdmin(); };
    var ROL_APR = 'flotilla_actas_aprueban';
    var aprueba = function () { return M.tieneRol(ROL_APR); };
    function estadoActa(x) {
      if (x.acta_en) return ['Llamada de atención ' + M.fecha(x.acta_en), 'ok', 'Llamada de atención'];
      if (x.acta_estado === 'aprobada') return ['Aprobada · por generar', 'bad', 'Aprobada'];
      if (x.acta_estado === 'solicitada' || (x.procede_acta && !x.acta_estado)) return ['Por aprobar', 'warn', 'Por aprobar'];
      if (x.acta_estado === 'rechazada') return ['Rechazada', 'gris', 'Rechazada'];
      return ['Sin acta', 'gris', 'No'];
    }
    function decidir(id, ok) {
      var x = (S.lista || []).find(function (z) { return String(z.id) === String(id); }); if (!x || !aprueba()) return;
      var com = ok ? '' : prompt('¿Por qué se rechaza el acta? (opcional)', ''); if (!ok && com === null) return;
      if (ok && !confirm('¿Apruebas el acta administrativa para ' + (x.conductor_nombre || 'el conductor') + '? Contará como llamada de atención.')) return;
      var u = { acta_estado: ok ? 'aprobada' : 'rechazada', acta_aprobada_por: M.usuario().correo, acta_aprobada_en: new Date().toISOString(), acta_comentario: com || null, historial: (x.historial || []).concat([M.historialItem(ok ? 'Acta aprobada (llamada de atención)' : 'Acta rechazada', com || '')]) };
      if (!ok) u.procede_acta = false;
      M.sb().then(function (c) { return c.from('flotilla_incidencias').update(u).eq('id', x.id); }).then(function (r) {
        if (r && r.error) throw r.error;
        M.notificarRol(ROL, 'Acta de ' + (x.conductor_nombre || '') + ' (' + (x.folio || '') + ') ' + (ok ? 'APROBADA como llamada de atención. Ya puedes generarla en Flotilla → Incidencias.' : 'rechazada' + (com ? ': ' + com : '.')), { tipo: 'fl_acta_decision', modulo: 'Flotilla', vehiculoEco: x.eco || null });
        return recargar();
      }).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
    }

    function cargar() {
      return M.sb().then(function (c) {
        return Promise.all([
          c.from('flotilla_incidencias').select('*').order('fecha', { ascending: false }).limit(5000),
          c.from('fl_docs').select('ref,eco:datos->>eco,unidad:datos->>unidad,placas:datos->>placas,empresa:datos->>empresa,status:datos->>status,responsable:datos->>responsable,responsableNombre:datos->>responsableNombre').eq('col', 'flotilla_vehiculos').limit(2000),
          c.from('fl_docs').select('email:datos->>email,nombre:datos->>nombre').eq('col', 'fl_usuarios').limit(3000)
        ]);
      }).then(function (r) {
        if (r[0].error) { if (/does not exist|schema cache|could not find/i.test(r[0].error.message || '')) { S.falta = true; S.lista = []; return; } throw r[0].error; }
        S.lista = r[0].data || []; S.falta = false; S.err = null;
        S.veh = (r[1].data || []).filter(function (v) { return v.eco && v.status !== 'baja'; }).sort(function (a, b) { return (parseInt(a.eco, 10) || 1e9) - (parseInt(b.eco, 10) || 1e9); });
        var vistos = {}; S.usuarios = (r[2].data || []).filter(function (u) { if (!u.nombre || vistos[u.nombre]) return false; vistos[u.nombre] = 1; return true; }).sort(function (a, b) { return String(a.nombre).localeCompare(String(b.nombre), 'es'); });
      }).catch(function (e) { S.err = e; S.lista = []; });
    }
    function previas(conductor, fecha, excluirId) {
      var n = M.norm(conductor); if (!n) return [];
      return (S.lista || []).filter(function (x) { return String(x.id) !== String(excluirId) && M.norm(x.conductor_nombre) === n && x.fecha <= fecha && x.fecha >= sumar(fecha, -REINC_DIAS); });
    }
    function procede(tipo, responsable, nPrev) {
      var c = (TT[tipo] || {}).acta;
      if (c === 'si') return { v: true, r: 'Este tipo de incidencia siempre amerita acta.' };
      if (c === 'no') return { v: false, r: 'No es imputable al conductor.' };
      if (c === 'resp') return responsable ? { v: true, r: 'Fue responsabilidad del conductor.' } : { v: false, r: 'Solo amerita acta si fue responsabilidad del conductor.' };
      if (c === 'reinc') return nPrev >= REINC_N ? { v: true, r: 'Reincidente: ' + nPrev + ' incidencias en los últimos ' + REINC_DIAS + ' días.' } : { v: false, r: 'Amerita acta solo si reincide (' + REINC_N + ' o más en ' + REINC_DIAS + ' días). Lleva ' + nPrev + '.' };
      return { v: false, r: 'Decide si amerita acta.' };
    }
    function hechos(x) {
      var T = TT[x.tipo] || {}, v = S.veh.find(function (z) { return String(z.eco) === String(x.eco); }) || {};
      var fecha = new Date(x.fecha + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
      var uni = 'la unidad ECO ' + (x.eco || '___') + (v.unidad ? ' (' + v.unidad + (v.placas ? ', placas ' + v.placas : '') + ')' : '');
      var p = ['Por medio del presente, se hace de su conocimiento que el día ' + fecha + (x.hora ? ' a las ' + x.hora + ' horas' : '') + (x.lugar ? ', en ' + x.lugar : '') + ', estando a su cargo ' + uni + ', ' + String(x.descripcion || '').replace(/\.\s*$/, '') + '.'];
      if (x.danos) p.push('Como consecuencia se presentaron los siguientes daños: ' + String(x.danos).replace(/\.\s*$/, '') + (Number(x.costo) ? ', con un costo estimado de ' + M.money(x.costo) : '') + '.');
      if (T.efecto) p.push(T.efecto);
      p.push('Por lo anterior, se le solicita cumplir con las políticas de uso de vehículos de la empresa y con las indicaciones de sus superiores, cuidando en todo momento la unidad y el equipo que se le asignan.');
      p.push('Se le exhorta a corregir esta conducta y evitar que vuelva a presentarse, ya que es importante mantener el compromiso, la responsabilidad y la disciplina que requiere el desempeño de sus funciones.');
      p.push('Se levanta la presente acta administrativa, que tiene el carácter de llamada de atención por escrito, para dejar antecedente de los hechos ocurridos, documentar la conducta presentada y hacer del conocimiento del trabajador la importancia de cumplir con sus responsabilidades.');
      return p.join('\n\n');
    }

    // ── Pantalla ──
    function pintar(el, ctx) {
      S.el = el; S.ctx = ctx;
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      if (S.falta) { el.innerHTML = '<div class="tcm-err"><b>Falta crear las tablas de incidencias en Supabase</b>Corre una vez el archivo flotilla_incidencias.sql en el editor SQL de Supabase y recarga.</div>'; return; }
      var ed = puede(), emp = E().actual();
      var base = (S.lista || []).filter(function (x) { return E().coincide(x.empresa) && x.fecha >= S.desde && x.fecha <= S.hasta && (!S.tipo || x.tipo === S.tipo); });
      var q = M.norm(S.q);
      var L = base.filter(function (x) { return !q || M.norm([x.folio, x.eco, x.conductor_nombre, x.descripcion, x.lugar, (TT[x.tipo] || {}).t].join(' ')).indexOf(q) >= 0; });
      var esApr = function (x) { return estadoActa(x)[2] === 'Por aprobar'; }, esGen = function (x) { return x.acta_estado === 'aprobada' && !x.acta_en; };
      if (S.tab === 'apr') L = L.filter(esApr);
      if (S.tab === 'acta') L = L.filter(esGen);
      var porApr = base.filter(esApr), pend = base.filter(esGen), apr = aprueba();
      ctx.contador('fl-inc', (apr ? porApr.length : 0) + (ed ? pend.length : 0));
      var costo = base.reduce(function (t, x) { return t + Number(x.costo || 0); }, 0);
      var porCond = {}; base.forEach(function (x) { var k = x.conductor_nombre || 'Sin conductor'; porCond[k] = (porCond[k] || 0) + 1; });
      var top = Object.keys(porCond).sort(function (a, b) { return porCond[b] - porCond[a] || a.localeCompare(b, 'es'); }).slice(0, 5);
      var pags = Math.max(1, Math.ceil(L.length / POR_PAG)); if (S.pag > pags) S.pag = pags;
      var ver = L.slice((S.pag - 1) * POR_PAG, S.pag * POR_PAG);
      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Incidencias de vehículos ' + (emp ? E().chip(emp) : '') + '</h3><p>Registra lo que pasó con una unidad. Si amerita acta administrativa se solicita a Paloma o Cristina; ya aprobada, cuenta como llamada de atención y sale en Word con el formato de la empresa y los hechos redactados.</p></div>' +
        '<div class="tcm-acc">' + (ed ? '<button type="button" class="tcm-b" data-emp title="Razón social, representante legal y domicilio de cada empresa para el acta">' + svg(IC.edit) + 'Datos para actas</button><button type="button" class="tcm-b" data-roles title="Quién registra incidencias y genera actas">' + svg(IC.user) + 'Responsables</button><button type="button" class="tcm-b pri" data-nueva>' + svg(IC.mas) + 'Nueva incidencia</button>' : '') + '</div></div>' +
        '<div class="tcm-kpis"><div class="tcm-kpi"><small>Incidencias del periodo</small><b>' + base.length + '</b><span>' + M.fecha(S.desde) + ' al ' + M.fecha(S.hasta) + '</span></div>' +
        '<button type="button" class="tcm-kpi" data-tab="apr"><small>Actas por aprobar</small><b style="color:' + (porApr.length ? '#B45309' : '#15803D') + '">' + porApr.length + '</b><span>Las aprueba Paloma o Cristina</span></button>' +
        '<button type="button" class="tcm-kpi" data-tab="acta"><small>Actas por generar</small><b style="color:' + (pend.length ? '#DC2626' : '#15803D') + '">' + pend.length + '</b><span>Aprobadas, falta imprimir</span></button>' +
        '<div class="tcm-kpi"><small>Costo de daños y multas</small><b>' + M.money(costo) + '</b><span>Del periodo</span></div>' +
        '<div class="tcm-kpi"><small>Conductores con más incidencias</small><b style="font-size:13px;line-height:1.35">' + (top.length ? top.map(function (k) { return esc(k) + ' (' + porCond[k] + ')'; }).join('<br>') : '—') + '</b></div></div>' +
        '<div class="tcm-tabs">' + [['lista', 'Todas', S.tab === 'lista' ? L.length : base.length], ['apr', 'Por aprobar', porApr.length], ['acta', 'Actas por generar', pend.length]].map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><input class="tcm-in" type="date" data-desde value="' + S.desde + '" title="Desde"><span class="tcm-muted">al</span><input class="tcm-in" type="date" data-hasta value="' + S.hasta + '" title="Hasta">' +
        '<select class="tcm-se" data-tipo><option value="">Todos los tipos</option>' + TIPOS.map(function (t) { return '<option value="' + t.k + '"' + (S.tipo === t.k ? ' selected' : '') + '>' + esc(t.t) + '</option>'; }).join('') + '</select>' +
        '<input class="tcm-in" style="min-width:200px" placeholder="Buscar conductor, ECO, folio…" value="' + esc(S.q) + '" data-q>' +
        '<span style="margin-left:auto;display:flex;gap:8px"><button type="button" class="tcm-b" data-xls title="Reporte del periodo en Excel">' + svg(IC.bajar) + 'Excel</button><button type="button" class="tcm-b" data-pdf title="Reporte del periodo en PDF">' + svg(IC.bajar) + 'PDF</button></span></div>' +
        (L.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Folio</th><th>Fecha</th><th>Unidad</th><th>Conductor</th><th>Tipo</th><th class="r">Costo</th><th>Acta / llamada de atención</th><th></th></tr></thead><tbody>' + ver.map(function (x) {
          return '<tr><td><b>' + esc(x.folio || '—') + '</b>' + (emp ? '' : '<small>' + esc(E().nombre(x.empresa)) + '</small>') + '</td><td>' + M.fecha(x.fecha) + (x.hora ? '<small>' + esc(x.hora) + '</small>' : '') + '</td><td>ECO ' + esc(x.eco || '—') + '</td><td>' + esc(x.conductor_nombre || '—') + '</td>' +
            '<td>' + esc((TT[x.tipo] || {}).t || x.tipo) + '<small style="white-space:normal;max-width:300px">' + esc(String(x.descripcion || '').slice(0, 90)) + '</small></td><td class="r">' + (Number(x.costo) ? M.money(x.costo) : '—') + '</td>' +
            '<td>' + M.badge(estadoActa(x)[0], estadoActa(x)[1]) + '</td>' +
            '<td class="tcm-ac"><button type="button" class="tcm-ib" title="Ver o editar" data-ver="' + x.id + '">' + svg(IC.ver, 15) + '</button>' + (apr && esApr(x) ? '<button type="button" class="tcm-ib" title="Aprobar acta (llamada de atención)" data-apr="' + x.id + '" style="color:#15803D">' + svg('M20 6L9 17l-5-5', 15) + '</button><button type="button" class="tcm-ib" title="Rechazar acta" data-rec="' + x.id + '" style="color:#64748B">' + svg('M18 6L6 18M6 6l12 12', 15) + '</button>' : '') + (ed && x.acta_estado === 'aprobada' ? '<button type="button" class="tcm-ib" title="Generar acta administrativa (Word)" data-acta="' + x.id + '" style="color:#B91C1C">' + svg('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h6', 15) + '</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;color:#64748B"><span>Mostrando ' + ((S.pag - 1) * POR_PAG + 1) + '–' + Math.min(S.pag * POR_PAG, L.length) + ' de ' + L.length + '</span><span style="display:flex;gap:6px"><button type="button" class="tcm-b" data-pg="-1"' + (S.pag <= 1 ? ' disabled' : '') + '>Anterior</button><button type="button" class="tcm-b" data-pg="1"' + (S.pag >= pags ? ' disabled' : '') + '>Siguiente</button></span></div>'
          : M.vacio('Sin incidencias en este periodo', ed ? 'Usa "Nueva incidencia" para registrar lo que pasó con una unidad.' : 'Aquí aparecen las incidencias registradas por Flotilla.'));
      var re = function () { pintar(el, ctx); };
      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); S.pag = 1; re(); }; });
      el.querySelectorAll('[data-pg]').forEach(function (b) { b.onclick = function () { S.pag += Number(b.getAttribute('data-pg')); re(); }; });
      el.querySelector('[data-desde]').onchange = function (e) { S.desde = e.target.value || S.desde; S.pag = 1; re(); };
      el.querySelector('[data-hasta]').onchange = function (e) { S.hasta = e.target.value || S.hasta; S.pag = 1; re(); };
      el.querySelector('[data-tipo]').onchange = function (e) { S.tipo = e.target.value; S.pag = 1; re(); };
      var qi = el.querySelector('[data-q]'); qi.oninput = function () { S.q = qi.value; S.pag = 1; clearTimeout(qi._t); qi._t = setTimeout(function () { re(); var n = el.querySelector('[data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
      var bn = el.querySelector('[data-nueva]'); if (bn) bn.onclick = function () { formulario(null); };
      var be = el.querySelector('[data-emp]'); if (be) be.onclick = function () { window.tcActa && window.tcActa.editarEmpresas(); };
      var br = el.querySelector('[data-roles]'); if (br) br.onclick = function () { M.editarRoles([[ROL, 'Flotilla: registran incidencias y generan las actas administrativas'], [ROL_APR, 'Aprueban las actas administrativas (llamada de atención)']], re); };
      el.querySelectorAll('[data-ver]').forEach(function (b) { b.onclick = function () { formulario(b.getAttribute('data-ver')); }; });
      el.querySelectorAll('[data-apr]').forEach(function (b) { b.onclick = function () { decidir(b.getAttribute('data-apr'), true); }; });
      el.querySelectorAll('[data-rec]').forEach(function (b) { b.onclick = function () { decidir(b.getAttribute('data-rec'), false); }; });
      el.querySelectorAll('[data-acta]').forEach(function (b) { b.onclick = function () { acta(b.getAttribute('data-acta')); }; });
      el.querySelector('[data-xls]').onclick = function () { excel(L); };
      el.querySelector('[data-pdf]').onclick = function () { pdf(L); };
    }
    function recargar() { return cargar().then(function () { if (S.el && document.body.contains(S.el)) pintar(S.el, S.ctx); }); }

    // ── Alta / edición ──
    function formulario(id, pre) {
      var x = id ? (S.lista || []).find(function (z) { return String(z.id) === String(id); }) : Object.assign({ fecha: hoy(), tipo: 'mal_uso', empresa: E().porDefecto() }, pre || {});
      if (!x) return; var ed = puede();
      var cuerpo = '<datalist id="fi-cond">' + S.usuarios.map(function (u) { return '<option value="' + esc(u.nombre) + '">'; }).join('') + '</datalist>' +
        '<div class="tcm-grid"><label class="tcm-lb">Tipo de incidencia<select class="tcm-se" data-c="tipo">' + TIPOS.map(function (t) { return '<option value="' + t.k + '"' + (x.tipo === t.k ? ' selected' : '') + '>' + esc(t.t) + '</option>'; }).join('') + '</select></label>' +
        '<label class="tcm-lb">Empresa<select class="tcm-se" data-c="empresa">' + E().opcionesHTML(x.empresa) + '</select></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Fecha<input class="tcm-in" type="date" data-c="fecha" value="' + esc(x.fecha || '') + '"></label><label class="tcm-lb">Hora<input class="tcm-in" type="time" data-c="hora" value="' + esc(x.hora || '') + '"></label>' +
        '<label class="tcm-lb">Unidad (ECO)<select class="tcm-se" data-c="eco"><option value="">—</option>' + S.veh.map(function (v) { return '<option value="' + esc(v.eco) + '"' + (String(x.eco) === String(v.eco) ? ' selected' : '') + '>ECO ' + esc(v.eco) + ' · ' + esc(v.unidad || '') + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Conductor (quien traía la unidad)<input class="tcm-in" list="fi-cond" data-c="conductor_nombre" value="' + esc(x.conductor_nombre || '') + '"></label><label class="tcm-lb">Lugar<input class="tcm-in" data-c="lugar" value="' + esc(x.lugar || '') + '" placeholder="Ej. Av. Tecnológico y Pacheco"></label></div>' +
        '<label class="tcm-lb">¿Qué pasó? (descríbelo como lo contarías)<textarea class="tcm-ta" data-c="descripcion" placeholder="Ej. golpeó la puerta trasera derecha al maniobrar en el estacionamiento del cliente">' + esc(x.descripcion || '') + '</textarea></label>' +
        '<div class="tcm-grid"><label class="tcm-lb">Daños (si hubo)<input class="tcm-in" data-c="danos" value="' + esc(x.danos || '') + '"></label><label class="tcm-lb">Costo (daño o multa)<input class="tcm-in" type="number" step="0.01" data-c="costo" value="' + esc(x.costo || '') + '"></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Supervisor presente<input class="tcm-in" list="fi-cond" data-c="supervisor_nombre" value="' + esc(x.supervisor_nombre || '') + '"></label><label class="tcm-lb">Cargo del supervisor<input class="tcm-in" data-c="supervisor_cargo" value="' + esc(x.supervisor_cargo || 'supervisor') + '"></label></div>' +
        '<label class="tcm-lb" style="display:flex;align-items:center;gap:8px;text-transform:none;letter-spacing:0;font-size:12.5px" id="fi-resp-l"><input type="checkbox" data-c="responsable"' + (x.responsable ? ' checked' : '') + '> Fue responsabilidad del conductor</label>' +
        '<div id="fi-proc" class="tcm-note"></div>' +
        '<label class="tcm-lb" style="display:flex;align-items:center;gap:8px;text-transform:none;letter-spacing:0;font-size:12.5px"><input type="checkbox" data-c="procede_acta"' + (x.procede_acta ? ' checked' : '') + (x.acta_estado === 'aprobada' || x.acta_en ? ' disabled' : '') + '> <b>Solicitar acta administrativa</b> (llamada de atención · la aprueba Paloma o Cristina)</label>' +
        (x.acta_estado ? '<div class="tcm-note">Acta: <b>' + esc(estadoActa(x)[0]) + '</b>' + (x.acta_aprobada_por ? ' · ' + esc(x.acta_aprobada_por) + (x.acta_aprobada_en ? ' el ' + M.fecha(x.acta_aprobada_en) : '') : '') + (x.acta_comentario ? ' · ' + esc(x.acta_comentario) : '') + '</div>' : '') +
        '<label class="tcm-lb">Evidencias (fotos, multa, cotización…)<input type="file" multiple id="fi-ev" class="tcm-in" style="padding:5px"></label>' +
        (id ? '<div class="tcm-sec">Evidencias</div>' + M.adjuntosHTML(x.evidencias) + '<div class="tcm-sec">Historial</div>' + M.historialHTML(x.historial) : '');
      var ov = M.modal(id ? 'Incidencia ' + (x.folio || '') : 'Nueva incidencia de vehículo', cuerpo, '<button type="button" class="tcm-b" data-x>Cerrar</button>' + (ed ? '<button type="button" class="tcm-b pri" data-ok>Guardar</button>' : ''), 760);
      if (!ed) ov.querySelectorAll('input,select,textarea').forEach(function (i) { i.disabled = true; });
      var val = function (k) { var i = ov.querySelector('[data-c="' + k + '"]'); return i.type === 'checkbox' ? i.checked : i.value.trim(); };
      var tocado = !!id;
      function sugerir() {
        var tp = val('tipo'), nPrev = previas(val('conductor_nombre'), val('fecha') || hoy(), id).length;
        ov.querySelector('#fi-resp-l').style.display = tp === 'choque' ? 'flex' : 'none';
        ov.querySelector('#fi-proc').innerHTML = nPrev ? '<span style="color:#B45309">Este conductor tiene ' + nPrev + ' incidencia(s) en los últimos ' + REINC_DIAS + ' días.</span>' : 'Este conductor no tiene incidencias en los últimos ' + REINC_DIAS + ' días.';
      }
      ov.querySelectorAll('[data-c="tipo"],[data-c="conductor_nombre"],[data-c="fecha"],[data-c="responsable"]').forEach(function (i) { i.addEventListener('change', sugerir); });
      ov.querySelector('[data-c="procede_acta"]').addEventListener('change', function () { tocado = true; });
      ov.querySelector('[data-c="eco"]').addEventListener('change', function (e) { var v = S.veh.find(function (z) { return String(z.eco) === e.target.value; }); if (v) { if (!val('conductor_nombre') && v.responsableNombre && !/@/.test(v.responsableNombre)) ov.querySelector('[data-c="conductor_nombre"]').value = v.responsableNombre; if (v.empresa) ov.querySelector('[data-c="empresa"]').value = E().nombre(v.empresa); sugerir(); } });
      sugerir();
      var ok = ov.querySelector('[data-ok]'); if (ok) ok.onclick = function () {
        var n = {}; ov.querySelectorAll('[data-c]').forEach(function (i) { var k = i.getAttribute('data-c'); n[k] = i.type === 'checkbox' ? i.checked : (i.value.trim() || null); });
        n.costo = n.costo ? Number(n.costo) : null;
        if (!n.fecha || !n.eco || !n.descripcion) { alert('Escribe la fecha, la unidad y qué pasó.'); return; }
        var nuevaSol = n.procede_acta && (!id || !x.procede_acta || x.acta_estado === 'rechazada') && !x.acta_en;
        if (nuevaSol) { n.acta_estado = 'solicitada'; n.acta_aprobada_por = null; n.acta_aprobada_en = null; n.acta_comentario = null; }
        else if (!n.procede_acta && x.acta_estado === 'solicitada') n.acta_estado = null;
        if (x.acta_estado === 'aprobada' || x.acta_en) n.procede_acta = true;
        var cambios = id ? Object.keys(n).filter(function (k) { return String(n[k] == null ? '' : n[k]) !== String(x[k] == null ? '' : x[k]); }) : [];
        var b = this; b.disabled = true;
        Promise.all(Array.from(ov.querySelector('#fi-ev').files || []).map(function (f) { return M.subir(f, 'flotilla-incidencias'); })).then(function (adj) {
          n.evidencias = (x.evidencias || []).concat(adj);
          n.historial = (x.historial || []).concat([M.historialItem(id ? 'Editada' : 'Registrada', cambios.join(', ') + (adj.length ? ' · ' + adj.length + ' evidencia(s)' : ''))]);
          n.actualizado_en = new Date().toISOString(); if (!id) { n.creado_por = M.usuario().correo; if (x.vac_solicitud_id) n.vac_solicitud_id = x.vac_solicitud_id; }
          return M.sb().then(function (c) { return id ? c.from('flotilla_incidencias').update(n).eq('id', id).select().single() : c.from('flotilla_incidencias').insert(n).select().single(); });
        }).then(function (r) {
          if (r.error) throw r.error; ov.remove();
          if (nuevaSol) M.notificarRol(ROL_APR, 'Se solicita acta administrativa (llamada de atención) para ' + (r.data.conductor_nombre || 'un conductor') + ' · ' + ((TT[r.data.tipo] || {}).t || r.data.tipo) + ' · ' + (r.data.folio || '') + '. Apruébala o recházala en Flotilla → Incidencias.', { tipo: 'fl_acta_solicitud', modulo: 'Flotilla', vehiculoEco: r.data.eco || null });
          return recargar().then(function () { if (nuevaSol) { if (aprueba()) { decidir(r.data.id, true); } else alert('Se envió a Paloma y Cristina para que aprueben el acta.'); } });
        }).catch(function (e) { b.disabled = false; alert('No se guardó: ' + (e.message || e)); });
      };
    }

    // ── Acta: revisar hechos y generar el Word ──
    function acta(id) {
      var x = (S.lista || []).find(function (z) { return String(z.id) === String(id); }); if (!x) return;
      if (x.acta_estado !== 'aprobada') { alert('El acta todavía no está aprobada por Paloma o Cristina.'); return; }
      if (!window.tcActa) { alert('Falta cargar el generador de actas. Recarga la página.'); return; }
      var T = TT[x.tipo] || {};
      var cuerpo = '<div class="tcm-note" style="margin-top:0">Revisa y corrige lo que haga falta. El Word sale con el formato de la empresa (encabezado legal, generales, preguntas y firmas).</div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Trabajador<input class="tcm-in" id="fa-t" value="' + esc(x.conductor_nombre || '') + '"></label><label class="tcm-lb">Hora del acta<input class="tcm-in" type="time" id="fa-h" value="' + new Date().toTimeString().slice(0, 5) + '"></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Supervisor presente<input class="tcm-in" id="fa-s" value="' + esc(x.supervisor_nombre || '') + '"></label><label class="tcm-lb">Cargo<input class="tcm-in" id="fa-c" value="' + esc(x.supervisor_cargo || 'supervisor') + '"></label></div>' +
        '<div class="tcm-grid"><label class="tcm-lb">Fecha de ingreso del trabajador<input class="tcm-in" type="date" id="fa-i" value="' + esc(x.trabajador_ingreso || '') + '"></label><label class="tcm-lb">Horario (opcional)<input class="tcm-in" id="fa-ho" value="' + esc(x.trabajador_horario || '') + '" placeholder="de las 8:00 a las 17:00 horas de lunes a viernes…"></label></div>' +
        '<label class="tcm-lb">Motivo (sale en mayúsculas)<input class="tcm-in" id="fa-m" value="' + esc(x.acta_motivo || T.motivo || '') + '"></label>' +
        '<label class="tcm-lb">Hechos (un párrafo por renglón en blanco)<textarea class="tcm-ta" id="fa-he" style="min-height:260px">' + esc(x.acta_hechos || hechos(x)) + '</textarea></label>' +
        '<label class="tcm-lb">Pregunta al trabajador<input class="tcm-in" id="fa-p" value="' + esc(x.acta_pregunta || '¿Cuáles son las causas por las cuales se realizaron estas conductas incorrectas?') + '"></label>';
      var ov = M.modal('Acta administrativa · ' + (x.folio || ''), cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Generar Word</button>', 820);
      ov.querySelector('[data-ok]').onclick = function () {
        var g = function (s) { return ov.querySelector(s).value.trim(); };
        var d = { empresa: E().nombre(x.empresa), trabajador: g('#fa-t'), hora: g('#fa-h'), fecha: hoy(), supervisor: g('#fa-s'), cargoSupervisor: g('#fa-c') || 'supervisor', ingreso: g('#fa-i') || null, horario: g('#fa-ho') || null, motivo: g('#fa-m'), hechos: g('#fa-he').split(/\n\s*\n/).map(function (p) { return p.replace(/\s+/g, ' ').trim(); }).filter(Boolean), preguntas: [g('#fa-p')] };
        if (!d.trabajador || !d.motivo) { alert('Escribe el trabajador y el motivo.'); return; }
        var b = this; b.disabled = true; b.textContent = 'Generando…';
        window.tcActa.generar(d).then(function () {
          return M.sb().then(function (c) { return c.from('flotilla_incidencias').update({ acta_en: new Date().toISOString(), acta_por: M.usuario().correo, llamada_atencion: true, acta_motivo: d.motivo, acta_hechos: g('#fa-he'), acta_pregunta: d.preguntas[0], trabajador_ingreso: d.ingreso, trabajador_horario: d.horario, supervisor_nombre: d.supervisor, supervisor_cargo: d.cargoSupervisor, historial: (x.historial || []).concat([M.historialItem('Acta generada (llamada de atención)', d.motivo)]) }).eq('id', x.id); });
        }).then(function () { ov.remove(); return recargar(); }).catch(function (e) { b.disabled = false; b.textContent = 'Generar Word'; alert('No se generó: ' + (e.message || e)); });
      };
    }

    // ── Reporte por periodo ──
    function filasReporte(L) { return L.map(function (x) { return [x.folio, x.fecha, x.hora || '', E().nombre(x.empresa), x.eco, x.conductor_nombre || '', (TT[x.tipo] || {}).t || x.tipo, x.descripcion || '', x.danos || '', Number(x.costo || 0), estadoActa(x)[2], x.acta_en ? String(x.acta_en).slice(0, 10) : '']; }); }
    function excel(L) {
      if (!window.XLSX) { alert('Falta la librería de Excel. Recarga la página.'); return; }
      var ws = XLSX.utils.aoa_to_sheet([['Reporte de incidencias de vehículos ' + (E().actual() || '— todas las empresas')], ['Periodo: ' + S.desde + ' al ' + S.hasta], [], ['Folio', 'Fecha', 'Hora', 'Empresa', 'ECO', 'Conductor', 'Tipo', 'Qué pasó', 'Daños', 'Costo', 'Acta / llamada de atención', 'Fecha del acta']].concat(filasReporte(L)));
      ws['!cols'] = [{ wch: 10 }, { wch: 11 }, { wch: 7 }, { wch: 14 }, { wch: 6 }, { wch: 26 }, { wch: 30 }, { wch: 50 }, { wch: 30 }, { wch: 11 }, { wch: 8 }, { wch: 12 }];
      var wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Incidencias'); XLSX.writeFile(wb, 'Incidencias_' + S.desde + '_a_' + S.hasta + '.xlsx');
    }
    function pdf(L) {
      var J = window.jspdf && window.jspdf.jsPDF; if (!J) { alert('Falta la librería de PDF. Recarga la página.'); return; }
      var d = new J({ orientation: 'landscape', unit: 'mm', format: 'letter' }), W = 279.4, y;
      var enc = function () { d.setFillColor(29, 46, 115); d.rect(0, 0, W, 22, 'F'); d.setFillColor(231, 64, 43); d.rect(0, 22, W, 1.3, 'F'); d.setTextColor(255, 255, 255); d.setFont('helvetica', 'bold'); d.setFontSize(15); d.text('REPORTE DE INCIDENCIAS DE VEHÍCULOS', 12, 11); d.setFontSize(9.5); d.setFont('helvetica', 'normal'); d.text('Periodo ' + M.fecha(S.desde) + ' al ' + M.fecha(S.hasta) + ' · ' + (E().actual() || 'Todas las empresas') + ' · ' + L.length + ' incidencia(s)', 12, 17.5); y = 31; };
      var cols = [['Folio', 18], ['Fecha', 20], ['ECO', 12], ['Conductor', 40], ['Tipo', 44], ['Qué pasó', 82], ['Costo', 22], ['Acta', 18]];
      var cab = function () { d.setFillColor(241, 245, 249); d.rect(10, y - 4.5, W - 20, 7, 'F'); d.setTextColor(71, 85, 105); d.setFont('helvetica', 'bold'); d.setFontSize(8); var x0 = 12; cols.forEach(function (c) { d.text(c[0].toUpperCase(), x0, y); x0 += c[1]; }); y += 7; };
      enc(); cab(); d.setFontSize(8.5);
      L.forEach(function (x) {
        var desc = d.splitTextToSize(String(x.descripcion || ''), 80).slice(0, 2), h = Math.max(6.5, desc.length * 4 + 2.5);
        if (y + h > 205) { d.addPage(); enc(); cab(); d.setFontSize(8.5); }
        var v = [x.folio || '', M.fecha(x.fecha), String(x.eco || ''), String(x.conductor_nombre || ''), (TT[x.tipo] || {}).t || x.tipo, desc, Number(x.costo) ? '$' + Number(x.costo).toLocaleString('es-MX', { minimumFractionDigits: 2 }) : '—', estadoActa(x)[2].replace('Llamada de atención', 'Ll. atención')];
        var x0 = 12; d.setTextColor(15, 23, 42);
        v.forEach(function (t, i) { d.setFont('helvetica', i === 0 ? 'bold' : 'normal'); if (i === 7 && t === 'Ll. atención') d.setTextColor(185, 28, 28); d.text(Array.isArray(t) ? t : d.splitTextToSize(t, cols[i][1] - 2)[0], x0, y); d.setTextColor(15, 23, 42); x0 += cols[i][1]; });
        d.setDrawColor(226, 232, 240); d.line(10, y + h - 4.5, W - 10, y + h - 4.5); y += h;
      });
      var tot = L.reduce(function (t, x) { return t + Number(x.costo || 0); }, 0);
      if (y > 198) { d.addPage(); enc(); } d.setFont('helvetica', 'bold'); d.setFontSize(10); d.setTextColor(15, 23, 42); d.text('Costo total del periodo: $' + tot.toLocaleString('es-MX', { minimumFractionDigits: 2 }) + '   ·   Actas que proceden: ' + L.filter(function (x) { return x.procede_acta; }).length, 12, y + 4);
      d.save('Incidencias_' + S.desde + '_a_' + S.hasta + '.pdf');
    }

    // ── Entradas ──
    function abrirEn(el, ctx) { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el, ctx); }); }
    var ICONO = 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01';
    window.tcRegistrarModulo({ id: 'fl-inc', titulo: 'Incidencias de vehículos', orden: 71, icono: ICONO, ayuda: 'Incidencias de las unidades, actas administrativas y reporte por periodo', areas: ['Recursos Humanos', 'Administración'], abrir: abrirEn });
    window.flAbrirIncidencias = function () {
      M.css(); var ov = M.modal('Incidencias de vehículos', '<div id="fi-box"></div>', '<button type="button" class="tcm-b" data-x>Cerrar</button>', 1180);
      abrirEn(ov.querySelector('#fi-box'), { area: 'Flotilla', usuario: M.usuario(), contador: function () {} });
    };
    // Para otros módulos (ej. entrega de unidad por vacaciones): abrir el alta ya llena
    window.flIncidenciaNueva = function (pre) { M.css(); cargar().then(function () { formulario(null, pre); }); };
    function ponerBoton() {
      if (document.getElementById('fl-tb-incidencias')) return;
      var ref = document.getElementById('fl-tb-vacunidad') || document.getElementById('fl-tb-renovaciones') || document.getElementById('fl-tb-combustible'); if (!ref) return;
      var b = document.createElement('button'); b.className = 'fl-tab-btn'; b.id = 'fl-tb-incidencias'; b.title = 'Incidencias de vehículos y actas administrativas';
      b.onclick = function () { window.flAbrirIncidencias(); }; b.innerHTML = svg(ICONO, 16);
      ref.insertAdjacentElement('afterend', b);
    }
    setInterval(ponerBoton, 1500);
    window.addEventListener('tc-empresa', function () { if (S.el && document.body.contains(S.el) && S.lista) pintar(S.el, S.ctx); });
  }
  iniciar();
})();
