/* ══════════════════════════════════════════════════════════════════════
   normativa-docs.js — Departamento Normativa (17-dic-2026)
   ──────────────────────────────────────────────────────────────────────
   Dos pestañas registradas en modulos-area.js para el área "Normativa":
     1) Documentos de consulta: papeles oficiales de la empresa que cualquier
        área necesita a cada rato (opinión de cumplimiento del SAT, constancia
        de situación fiscal, carátulas de las cuentas de banco, etc.).
        Todos pueden verlos, descargarlos y subir una versión nueva.
        Las versiones anteriores NO se borran: quedan en el historial.
     2) Guía de dispensarios (NOM-005): la guía dispensarios-nom.html que
        antes se pintaba directo en index.html.

   Almacenamiento: Supabase Storage, bucket privado "finanzas-docs" (ya existe,
   ver finanzas_dic2026.sql), carpeta "normativa-general/<documento>/".
     · Cada archivo:  <milisegundos>__<correo>__<nombre-original>
     · El más nuevo de cada carpeta es el vigente; los demás son historial.
     · Documentos agregados desde el portal guardan sus datos en
       _meta_<milisegundos>.json dentro de su carpeta.
   No requiere tablas nuevas ni SQL.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__normativaDocsCargado) return; window.__normativaDocsCargado = true;

  var BUCKET = 'finanzas-docs';
  var RAIZ = 'normativa-general';
  var MAX_MB = 20;
  var POR_PAGINA = 12;

  var CATEGORIAS = ['Fiscal (SAT)', 'Bancario', 'Legal y corporativo', 'Otros'];

  /* Documentos base. "dias" = cada cuántos días conviene renovarlo (opcional). */
  var BASE = [
    { id: 'opinion-cumplimiento', titulo: 'Opinión de cumplimiento de obligaciones fiscales (32-D)', categoria: 'Fiscal (SAT)', dias: 30,
      descripcion: 'Hoja del SAT que dice que la empresa está al corriente con sus impuestos. La piden clientes y proveedores. Conviene sacar una nueva cada mes.' },
    { id: 'constancia-situacion-fiscal', titulo: 'Constancia de situación fiscal', categoria: 'Fiscal (SAT)',
      descripcion: 'Datos fiscales oficiales de HEDMA Tecnocontrol: RFC, domicilio fiscal, régimen y actividades. Se usa para dar de alta a la empresa con clientes y proveedores.' },
    { id: 'caratula-bbva-mn', titulo: 'Carátula BBVA — Pesos (moneda nacional)', categoria: 'Bancario',
      descripcion: 'Primera hoja del estado de cuenta BBVA en pesos, con número de cuenta y CLABE (termina en 6760). Sirve para que nos depositen.' },
    { id: 'caratula-bbva-usd', titulo: 'Carátula BBVA — Dólares', categoria: 'Bancario',
      descripcion: 'Primera hoja del estado de cuenta BBVA en dólares, con número de cuenta y CLABE (termina en 0523).' },
    { id: 'caratula-banamex-mn', titulo: 'Carátula Banamex — Pesos (moneda nacional)', categoria: 'Bancario',
      descripcion: 'Primera hoja del estado de cuenta Banamex en pesos, con contrato y CLABE (termina en 0351).' },
    { id: 'caratula-banamex-usd', titulo: 'Carátula Banamex — Dólares', categoria: 'Bancario',
      descripcion: 'Primera hoja del estado de cuenta Banamex en dólares, con contrato y CLABE (termina en 4815).' }
  ];

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, svg = M.svg, IC = M.IC;
    var IC_DOC = 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5';
    var IC_LEY = 'M12 3v18M5 7l7-4 7 4M3 13l2-6 2 6a2 2 0 0 1-4 0zM17 13l2-6 2 6a2 2 0 0 1-4 0z';
    var IC_BUS = 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.35-4.35';

    var S = { docs: null, err: null, tab: 'todos', q: '', pag: 1, cargando: false };

    /* ───────── Utilerías ───────── */
    function puedeSubir() { var u = window.auth && window.auth.currentUser; return !!(u && !u.isAnonymous && u.email); }
    function limpio(t) { return String(t || 'archivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/_+/g, '_').slice(-80); }
    function slug(t) { return limpio(t).toLowerCase().replace(/[._]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50) || ('doc-' + Date.now()); }
    function correoA(t) { return String(t || '').replace('-at-', '@'); }
    function nombreDe(correo) { var c = String(correo || '').toLowerCase(); return (window.NOMBRE_MAP && window.NOMBRE_MAP[c]) || c.split('@')[0] || 'alguien'; }
    function tam(b) { if (!b && b !== 0) return ''; return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
    function ext(n) { var m = String(n || '').toLowerCase().match(/\.([a-z0-9]+)$/); return m ? m[1] : ''; }
    function esImg(n) { return /^(png|jpe?g|gif|webp)$/.test(ext(n)); }
    function esPdf(n) { return ext(n) === 'pdf'; }

    /* Interpreta "1734470000000__correo-at-dominio__Nombre.pdf" */
    function parsear(carpeta, f) {
      var p = String(f.name).split('__');
      if (p.length < 3 || !/^\d{10,}$/.test(p[0])) return null;
      return { path: RAIZ + '/' + carpeta + '/' + f.name, ts: Number(p[0]), por: correoA(p[1]), nombre: p.slice(2).join('__'), bytes: f.metadata && f.metadata.size };
    }

    /* ───────── Carga desde Supabase Storage ───────── */
    function cargar() {
      S.cargando = true;
      return M.sb().then(function (c) {
        return c.storage.from(BUCKET).list(RAIZ, { limit: 1000 }).then(function (r) {
          if (r.error) throw r.error;
          var carpetas = {};
          BASE.forEach(function (b) { carpetas[b.id] = true; });
          (r.data || []).forEach(function (x) { if (!x.id && x.name) carpetas[x.name] = true; }); // las carpetas llegan sin id
          return Promise.all(Object.keys(carpetas).map(function (id) {
            return c.storage.from(BUCKET).list(RAIZ + '/' + id, { limit: 200, sortBy: { column: 'name', order: 'desc' } }).then(function (r2) {
              if (r2.error) throw r2.error;
              var arch = [], metas = [];
              (r2.data || []).forEach(function (f) {
                if (!f.id) return;
                if (/^_meta_\d+\.json$/.test(f.name)) metas.push(f.name);
                else { var a = parsear(id, f); if (a) arch.push(a); }
              });
              arch.sort(function (a, b) { return b.ts - a.ts; });
              metas.sort().reverse();
              var base = BASE.find(function (b) { return b.id === id; });
              var doc = { id: id, titulo: base ? base.titulo : id, categoria: base ? base.categoria : 'Otros', descripcion: base ? base.descripcion : '', dias: base ? base.dias : null, versiones: arch };
              if (base || !metas.length) return doc;
              return c.storage.from(BUCKET).download(RAIZ + '/' + id + '/' + metas[0]).then(function (d) {
                if (d.error || !d.data) return doc;
                return d.data.text().then(function (t) { try { var m = JSON.parse(t); doc.titulo = m.titulo || doc.titulo; doc.categoria = m.categoria || doc.categoria; doc.descripcion = m.descripcion || ''; } catch (e) {} return doc; });
              }).catch(function () { return doc; });
            });
          }));
        });
      }).then(function (docs) {
        docs.sort(function (a, b) { return a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' }); }); // orden alfabético
        S.docs = docs; S.err = null;
      }).catch(function (e) { S.err = e; S.docs = []; }).finally(function () { S.cargando = false; });
    }

    function estado(d) {
      var v = d.versiones[0];
      if (!v) return ['Falta subirlo', 'bad'];
      var dias = Math.floor((Date.now() - v.ts) / 864e5);
      if (d.dias && dias > d.dias) return ['Por renovar', 'warn'];
      return ['Vigente', 'ok'];
    }

    function filtrados() {
      var q = M.norm(S.q);
      return (S.docs || []).filter(function (d) {
        if (S.tab === 'pendientes') { var e = estado(d)[1]; if (e === 'ok') return false; }
        else if (S.tab !== 'todos' && d.categoria !== S.tab) return false;
        if (q && M.norm(d.titulo + ' ' + d.descripcion + ' ' + d.categoria + ' ' + (d.versiones[0] ? d.versiones[0].nombre : '')).indexOf(q) < 0) return false;
        return true;
      });
    }

    /* ───────── Pintar ───────── */
    function pintar(el) {
      if (S.err) { el.innerHTML = M.errorHTML(S.err); return; }
      var todos = S.docs || [];
      var cuenta = function (t) { return todos.filter(function (d) { return t === 'pendientes' ? estado(d)[1] !== 'ok' : d.categoria === t; }).length; };
      var tabs = [['todos', 'Todos', todos.length]].concat(CATEGORIAS.map(function (c) { return [c, c, cuenta(c)]; }).filter(function (t) { return t[2] > 0; })).concat([['pendientes', 'Por subir o renovar', cuenta('pendientes')]]);
      var lista = filtrados();
      var paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA)); if (S.pag > paginas) S.pag = paginas;
      var vista = lista.slice((S.pag - 1) * POR_PAGINA, S.pag * POR_PAGINA);

      el.innerHTML =
        '<div class="tcm-hd"><div><h3>Documentos de consulta para todas las áreas</h3><p>Aquí están los papeles oficiales de la empresa que se piden a cada rato. Puedes verlos, descargarlos y, si tienes uno más reciente, subirlo con el botón <b>Actualizar</b>. La versión anterior no se pierde: queda guardada en el historial.</p></div>' +
        '<div class="tcm-acc">' + (puedeSubir() ? '<button type="button" class="tcm-b pri" data-nuevo title="Agregar otro documento a la lista">' + svg(IC.mas, 14) + 'Agregar documento</button>' : '') +
        '<button type="button" class="tcm-b" data-recargar title="Volver a cargar la lista">' + svg(IC.rec, 14) + 'Recargar</button></div></div>' +
        '<div class="tcm-tabs">' + tabs.map(function (t) { return '<button type="button" class="tcm-tab' + (S.tab === t[0] ? ' on' : '') + '" data-tab="' + esc(t[0]) + '" title="Mostrar: ' + esc(t[1]) + '">' + esc(t[1]) + '<em>' + t[2] + '</em></button>'; }).join('') + '</div>' +
        '<div class="tcm-bar"><div style="position:relative;flex:1;min-width:220px;max-width:420px"><span style="position:absolute;left:10px;top:9px;color:#94A3B8">' + svg(IC_BUS, 15) + '</span><input class="tcm-in" data-q placeholder="Buscar documento…" value="' + esc(S.q) + '" style="width:100%;padding-left:32px"></div></div>' +
        (vista.length ? '<div class="nrm-grid">' + vista.map(tarjeta).join('') + '</div>'
          : M.vacio(S.q ? 'No hay documentos con esa búsqueda' : 'No hay documentos aquí', S.q ? 'Prueba con otra palabra.' : 'Cuando alguien suba uno, aparecerá en esta lista.')) +
        (paginas > 1 ? '<div class="tcm-bar" style="justify-content:center;margin-top:12px"><button type="button" class="tcm-b" data-pag="-1"' + (S.pag <= 1 ? ' disabled' : '') + '>Anterior</button><span class="tcm-muted">Página ' + S.pag + ' de ' + paginas + '</span><button type="button" class="tcm-b" data-pag="1"' + (S.pag >= paginas ? ' disabled' : '') + '>Siguiente</button></div>' : '');

      el.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { S.tab = b.getAttribute('data-tab'); S.pag = 1; pintar(el); }; });
      var q = el.querySelector('[data-q]');
      q.oninput = function () { S.q = q.value; S.pag = 1; var pos = q.selectionStart; pintar(el); var n = el.querySelector('[data-q]'); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
      el.querySelectorAll('[data-pag]').forEach(function (b) { b.onclick = function () { S.pag += Number(b.getAttribute('data-pag')); pintar(el); }; });
      el.querySelector('[data-recargar]').onclick = function () { el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el); }); };
      var nb = el.querySelector('[data-nuevo]'); if (nb) nb.onclick = function () { nuevoDocumento(el); };
      el.querySelectorAll('[data-acc]').forEach(function (b) {
        b.onclick = function () {
          var d = (S.docs || []).find(function (x) { return x.id === b.getAttribute('data-id'); }); if (!d) return;
          var a = b.getAttribute('data-acc');
          if (a === 'ver') ver(d.versiones[0], d.titulo);
          else if (a === 'bajar') bajar(d.versiones[0]);
          else if (a === 'subir') actualizar(d, el);
          else if (a === 'hist') historial(d);
        };
      });
    }

    function tarjeta(d) {
      var v = d.versiones[0], e = estado(d);
      var info = v ? ('Actualizado el ' + M.fechaHora(new Date(v.ts).toISOString()) + ' por ' + esc(nombreDe(v.por))) : 'Todavía nadie ha subido este documento.';
      return '<div class="nrm-card">' +
        '<div class="nrm-top"><span class="nrm-ico">' + svg(IC_DOC, 20) + '</span><div style="min-width:0"><b>' + esc(d.titulo) + '</b><small>' + esc(d.categoria) + '</small></div><span style="margin-left:auto">' + M.badge(e[0], e[1]) + '</span></div>' +
        (d.descripcion ? '<p class="nrm-desc">' + esc(d.descripcion) + '</p>' : '') +
        '<div class="nrm-meta">' + info + (v ? '<br><span>' + esc(v.nombre) + (v.bytes ? ' · ' + tam(v.bytes) : '') + '</span>' : '') + '</div>' +
        '<div class="nrm-acc">' +
          (v ? '<button type="button" class="tcm-b" data-acc="ver" data-id="' + esc(d.id) + '" title="Ver el documento sin descargarlo">' + svg(IC.ver, 14) + 'Ver</button>' +
               '<button type="button" class="tcm-b" data-acc="bajar" data-id="' + esc(d.id) + '" title="Descargar a tu computadora o celular">' + svg(IC.bajar, 14) + 'Descargar</button>' : '') +
          (puedeSubir() ? '<button type="button" class="tcm-b' + (v ? '' : ' pri') + '" data-acc="subir" data-id="' + esc(d.id) + '" title="Subir una versión más nueva de este documento">' + svg(IC.subir, 14) + (v ? 'Actualizar' : 'Subir') + '</button>' : '') +
          (d.versiones.length > 1 ? '<button type="button" class="tcm-ib" data-acc="hist" data-id="' + esc(d.id) + '" title="Ver versiones anteriores (' + (d.versiones.length - 1) + ')">' + svg(IC.hist, 15) + '</button>' : '') +
        '</div></div>';
    }

    /* ───────── Ver / descargar ───────── */
    function urlFirmada(v, descargar) {
      return M.sb().then(function (c) { return c.storage.from(BUCKET).createSignedUrl(v.path, 600, descargar ? { download: v.nombre } : undefined); })
        .then(function (r) { if (r.error) throw r.error; return r.data.signedUrl; });
    }
    function ver(v, titulo) {
      if (!v) return;
      var ov = M.modal(titulo, '<div class="nrm-prev">' + M.skeleton(6) + '</div>',
        '<span class="tcm-muted" style="margin-right:auto">' + esc(v.nombre) + '</span><button type="button" class="tcm-b" data-dl>' + svg(IC.bajar, 14) + 'Descargar</button><button type="button" class="tcm-b pri" data-x>Cerrar</button>', 980);
      ov.querySelector('[data-dl]').onclick = function () { bajar(v); };
      urlFirmada(v, false).then(function (u) {
        var box = ov.querySelector('.nrm-prev');
        if (esImg(v.nombre)) box.innerHTML = '<img src="' + esc(u) + '" alt="' + esc(titulo) + '" style="max-width:100%;display:block;margin:0 auto;border:1px solid #E2E8F0;border-radius:8px">';
        else if (esPdf(v.nombre)) box.innerHTML = '<iframe src="' + esc(u) + '" title="' + esc(titulo) + '" style="width:100%;height:72vh;border:1px solid #E2E8F0;border-radius:8px"></iframe>';
        else box.innerHTML = M.vacio('Este tipo de archivo no se puede ver aquí', 'Usa el botón Descargar para abrirlo en tu equipo.');
      }).catch(function (e) { ov.querySelector('.nrm-prev').innerHTML = M.errorHTML(e); });
    }
    function bajar(v) {
      if (!v) return;
      urlFirmada(v, true).then(function (u) {
        var a = document.createElement('a'); a.href = u; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
      }).catch(function (e) { alert('No se pudo descargar: ' + (e.message || e)); });
    }

    /* ───────── Subir ───────── */
    function validar(f) {
      if (!f) return 'Elige un archivo.';
      if (f.size > MAX_MB * 1048576) return 'El archivo pesa más de ' + MAX_MB + ' MB.';
      if (!/^(pdf|png|jpe?g|webp|docx?|xlsx?)$/.test(ext(f.name))) return 'Solo se aceptan PDF, imágenes (JPG, PNG), Word o Excel.';
      return '';
    }
    function subirArchivo(id, f) {
      var u = window.auth.currentUser;
      var path = RAIZ + '/' + id + '/' + Date.now() + '__' + limpio(String(u.email).toLowerCase().replace('@', '-at-')) + '__' + limpio(f.name);
      return M.sb().then(function (c) { return c.storage.from(BUCKET).upload(path, f, { upsert: false, contentType: f.type || undefined }); })
        .then(function (r) { if (r.error) throw r.error; return path; });
    }
    function campoArchivo() {
      return '<label class="tcm-lb">Archivo (PDF, imagen, Word o Excel; máximo ' + MAX_MB + ' MB)<input type="file" class="tcm-in" data-f accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx" style="padding-top:5px"></label>';
    }
    function actualizar(d, el) {
      var ov = M.modal((d.versiones[0] ? 'Actualizar: ' : 'Subir: ') + d.titulo,
        '<p class="tcm-muted" style="margin:0 0 12px">Elige el archivo más reciente. Al guardarlo, este será el que vean todas las áreas. El anterior queda en el historial.</p>' + campoArchivo() + '<div data-msg></div>',
        '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>' + svg(IC.subir, 14) + 'Subir</button>', 560);
      ov.querySelector('[data-ok]').onclick = function () {
        var btn = this, f = ov.querySelector('[data-f]').files[0], err = validar(f), msg = ov.querySelector('[data-msg]');
        if (err) { msg.innerHTML = '<div class="tcm-err">' + esc(err) + '</div>'; return; }
        btn.disabled = true; btn.textContent = 'Subiendo…';
        subirArchivo(d.id, f).then(function () { ov.remove(); el.innerHTML = M.skeleton(5); return cargar(); }).then(function () { pintar(el); })
          .catch(function (e) { btn.disabled = false; btn.textContent = 'Subir'; msg.innerHTML = '<div class="tcm-err"><b>No se subió</b>' + esc(e.message || e) + '</div>'; });
      };
    }
    function nuevoDocumento(el) {
      var ov = M.modal('Agregar documento',
        '<label class="tcm-lb">Nombre del documento<input class="tcm-in" data-t placeholder="Ej. Acta constitutiva"></label>' +
        '<label class="tcm-lb">Tipo<select class="tcm-se" data-c>' + CATEGORIAS.map(function (c) { return '<option>' + esc(c) + '</option>'; }).join('') + '</select></label>' +
        '<label class="tcm-lb">¿Para qué sirve? (opcional)<textarea class="tcm-ta" data-d placeholder="Explica en una frase para qué se usa"></textarea></label>' + campoArchivo() + '<div data-msg></div>',
        '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>' + svg(IC.ok, 14) + 'Guardar</button>', 560);
      ov.querySelector('[data-ok]').onclick = function () {
        var btn = this, msg = ov.querySelector('[data-msg]');
        var titulo = ov.querySelector('[data-t]').value.trim(), cat = ov.querySelector('[data-c]').value, desc = ov.querySelector('[data-d]').value.trim(), f = ov.querySelector('[data-f]').files[0];
        if (!titulo) { msg.innerHTML = '<div class="tcm-err">Escribe el nombre del documento.</div>'; return; }
        var err = validar(f); if (err) { msg.innerHTML = '<div class="tcm-err">' + esc(err) + '</div>'; return; }
        var id = slug(titulo);
        if ((S.docs || []).some(function (x) { return x.id === id; })) { msg.innerHTML = '<div class="tcm-err">Ya existe un documento con ese nombre. Usa su botón Actualizar.</div>'; return; }
        btn.disabled = true; btn.textContent = 'Guardando…';
        var meta = new Blob([JSON.stringify({ titulo: titulo, categoria: cat, descripcion: desc, creado_por: window.auth.currentUser.email, creado_en: new Date().toISOString() })], { type: 'application/json' });
        M.sb().then(function (c) { return c.storage.from(BUCKET).upload(RAIZ + '/' + id + '/_meta_' + Date.now() + '.json', meta, { upsert: false, contentType: 'application/json' }); })
          .then(function (r) { if (r.error) throw r.error; return subirArchivo(id, f); })
          .then(function () { ov.remove(); el.innerHTML = M.skeleton(5); return cargar(); }).then(function () { pintar(el); })
          .catch(function (e) { btn.disabled = false; btn.textContent = 'Guardar'; msg.innerHTML = '<div class="tcm-err"><b>No se guardó</b>' + esc(e.message || e) + '</div>'; });
      };
    }

    /* ───────── Historial ───────── */
    function historial(d) {
      var filas = d.versiones.map(function (v, i) {
        return '<tr><td>' + (i === 0 ? M.badge('Vigente', 'ok') : M.badge('Anterior', 'gris')) + '</td><td>' + esc(v.nombre) + '<small>' + (v.bytes ? tam(v.bytes) : '') + '</small></td><td>' + M.fechaHora(new Date(v.ts).toISOString()) + '</td><td>' + esc(nombreDe(v.por)) + '</td>' +
          '<td><div class="tcm-ac"><button type="button" class="tcm-ib" data-hv="' + i + '" title="Ver">' + svg(IC.ver, 14) + '</button><button type="button" class="tcm-ib" data-hd="' + i + '" title="Descargar">' + svg(IC.bajar, 14) + '</button></div></td></tr>';
      }).join('');
      var ov = M.modal('Historial: ' + d.titulo, '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Estado</th><th>Archivo</th><th>Fecha</th><th>Subido por</th><th></th></tr></thead><tbody>' + filas + '</tbody></table></div>', '<button type="button" class="tcm-b pri" data-x>Cerrar</button>', 820);
      ov.querySelectorAll('[data-hv]').forEach(function (b) { b.onclick = function () { ver(d.versiones[+b.getAttribute('data-hv')], d.titulo); }; });
      ov.querySelectorAll('[data-hd]').forEach(function (b) { b.onclick = function () { bajar(d.versiones[+b.getAttribute('data-hd')]); }; });
    }

    /* ───────── Estilos propios ───────── */
    function css() {
      if (document.getElementById('nrm-css')) return;
      var s = document.createElement('style'); s.id = 'nrm-css';
      s.textContent = [
        '.nrm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px}',
        '.nrm-card{border:1px solid #E2E8F0;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px;background:#fff}.nrm-card:hover{border-color:#CBD5E1;box-shadow:0 4px 14px rgba(29,46,115,.06)}',
        '.nrm-top{display:flex;gap:10px;align-items:flex-start}.nrm-top b{display:block;font-size:13.5px;line-height:1.3}.nrm-top small{font-size:11px;color:#94A3B8;font-weight:700}',
        '.nrm-ico{width:36px;height:36px;border-radius:10px;background:#EEF2FF;color:#1D2E73;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
        '.nrm-desc{margin:0;font-size:12.5px;color:#475569;line-height:1.45}',
        '.nrm-meta{font-size:11.5px;color:#64748B;border-top:1px dashed #E2E8F0;padding-top:8px}.nrm-meta span{color:#94A3B8;overflow-wrap:anywhere}',
        '.nrm-acc{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto}'
      ].join('\n');
      document.head.appendChild(s);
    }

    /* ───────── Registro de pestañas ───────── */
    window.tcRegistrarModulo({
      id: 'normativa-docs', titulo: 'Documentos de consulta', icono: IC_DOC, areas: ['Normativa'], orden: 1,
      ayuda: 'Opinión de cumplimiento, constancia fiscal, carátulas bancarias y otros documentos para todas las áreas',
      abrir: function (el) { css(); el.innerHTML = M.skeleton(5); cargar().then(function () { pintar(el); }); },
      contar: function () { return (S.docs ? Promise.resolve() : cargar()).then(function () { return (S.docs || []).filter(function (d) { return estado(d)[1] !== 'ok'; }).length; }); }
    });
    window.tcRegistrarModulo({
      id: 'normativa-guia', titulo: 'Guía de dispensarios (NOM-005)', icono: IC_LEY, areas: ['Normativa'], orden: 2,
      ayuda: 'Guía NOM-005 / PROFECO de dispensarios Wayne y Gilbarco',
      abrir: function (el) { el.innerHTML = '<iframe src="dispensarios-nom.html" title="Normativa de dispensarios" loading="lazy" style="width:100%;height:calc(100vh - 200px);min-height:600px;border:1px solid #e2e8f0;border-radius:12px;background:#fff;"></iframe>'; }
    });
  }

  iniciar();
})();
