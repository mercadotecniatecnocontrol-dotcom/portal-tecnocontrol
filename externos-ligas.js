/* ════════════════════════════════════════════════════════════════════
   externos-ligas.js — Ligas para proveedores externos (23-dic-2026)
   ────────────────────────────────────────────────────────────────────
   Cada proveedor externo tiene una liga (servicio-externo.html?l=…) para
   llenar su servicio desde el celular, sin usuario. Desde aquí se crea, se
   manda por WhatsApp, se cancela, o se llena el servicio en la oficina.
   Lo que se envía cae en Operaciones › Externos (ops_servicios_externos).

   Entradas: pestaña «Liga para proveedores» del área Operaciones y botón
   «Servicio de proveedor / ligas» junto a «+ Nuevo servicio externo».
   Datos: ops_externos_ligas (externos_ligas.sql).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.opsExternosLigas) return;
  var POR_PAG = 10;

  function iniciar() {
    var M = window.tcMod; if (!M || !window.tcRegistrarModulo) return setTimeout(iniciar, 300);
    var esc = M.esc, est = { q: '', pag: 0, provs: [], ligas: {} };

    function urlDe(l) { return new URL('servicio-externo.html?l=' + l.token, location.href.split(/[?#]/)[0]).href; }
    function falla(e) { alert('No se pudo: ' + ((e && e.message) || e)); }
    function buscar(id) { return est.provs.find(function (p) { return String(p.id) === String(id); }); }

    function cargar() {
      return M.sb().then(function (c) {
        return Promise.all([
          c.from('ops_proveedores_externos').select('id,nombre,especialidades,telefono,whatsapp,activo').order('nombre').limit(1000),
          c.from('ops_externos_ligas').select('*').eq('activa', true).limit(1000)
        ]);
      }).then(function (r) {
        if (r[0].error) throw r[0].error; if (r[1].error) throw r[1].error;
        est.provs = (r[0].data || []).filter(function (p) { return p.activo !== false; })
          .sort(function (a, b) { return String(a.nombre).localeCompare(String(b.nombre), 'es'); });
        est.ligas = {}; (r[1].data || []).forEach(function (l) { est.ligas[l.proveedor_id] = l; });
      });
    }
    function ligaDe(p) {
      if (est.ligas[p.id]) return Promise.resolve(est.ligas[p.id]);
      return M.sb().then(function (c) { return c.from('ops_externos_ligas').insert({ proveedor_id: p.id, proveedor_nombre: p.nombre, creado_por: M.usuario().nombre }).select().single(); })
        .then(function (r) { if (r.error) throw r.error; est.ligas[p.id] = r.data; return r.data; });
    }

    function abrir(box) {
      box.innerHTML = M.skeleton(5);
      cargar().then(function () { pintar(box); }).catch(function (e) {
        var m = (e && e.message) || String(e);
        box.innerHTML = /ops_externos_ligas/.test(m) ? '<div class="tcm-err"><b>Falta crear la tabla</b>Corre una vez el archivo <b>externos_ligas.sql</b> en el editor SQL de Supabase y recarga.</div>' : M.errorHTML(e);
      });
    }

    function pintar(box) {
      var q = M.norm(est.q), l = est.provs.filter(function (p) { return !q || M.norm(p.nombre + ' ' + (p.especialidades || '')).indexOf(q) >= 0; });
      var pags = Math.max(1, Math.ceil(l.length / POR_PAG)); if (est.pag >= pags) est.pag = pags - 1;
      box.innerHTML =
        '<div class="tcm-hd"><div><h3>Servicios de proveedores externos</h3><p><b>Llenar servicio</b>: lo capturas tú. <b>Mandar liga</b>: el proveedor lo llena en su celular, sin usuario ni contraseña. ' +
        'Los dos caen en Operaciones › Externos como «Ejecutado», con sus fotos.</p></div>' +
        '<div class="tcm-acc"><button type="button" class="tcm-b" data-avisos title="Personas a las que les llega la campana cuando un proveedor llena un servicio">Quién recibe avisos</button></div></div>' +
        '<div class="tcm-bar"><input class="tcm-in" data-q style="flex:1;min-width:200px" aria-label="Buscar proveedor" placeholder="Buscar proveedor o especialidad…" value="' + esc(est.q) + '"></div>' +
        (l.length ? '<div class="tcm-tw"><table class="tcm-tb"><thead><tr><th>Proveedor</th><th>Liga</th><th></th></tr></thead><tbody>' + l.slice(est.pag * POR_PAG, (est.pag + 1) * POR_PAG).map(fila).join('') + '</tbody></table></div>'
          : M.vacio(est.provs.length ? 'Ningún proveedor coincide' : 'Todavía no hay proveedores', est.provs.length ? 'Prueba con otro nombre.' : 'Dalos de alta en Operaciones › Externos › Proveedores.')) +
        (pags > 1 ? '<div style="display:flex;gap:8px;align-items:center;justify-content:flex-end;margin-top:10px"><button type="button" class="tcm-b" data-pag="-1"' + (est.pag ? '' : ' disabled') + '>Anterior</button><span class="tcm-muted">Página ' + (est.pag + 1) + ' de ' + pags + '</span><button type="button" class="tcm-b" data-pag="1"' + (est.pag < pags - 1 ? '' : ' disabled') + '>Siguiente</button></div>' : '');

      var qi = box.querySelector('[data-q]');
      qi.oninput = function () { est.q = qi.value; est.pag = 0; clearTimeout(qi._t); qi._t = setTimeout(function () { pintar(box); var x = box.querySelector('[data-q]'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }, 250); };
      box.querySelectorAll('[data-pag]').forEach(function (b) { b.onclick = function () { est.pag += Number(b.dataset.pag); pintar(box); }; });
      box.querySelector('[data-avisos]').onclick = function () {
        M.editarRoles([['externos_liga_avisos', 'Reciben aviso cuando un proveedor externo llena un servicio']]);
      };
      box.querySelectorAll('[data-a]').forEach(function (b) {
        b.onclick = function () { ({ llenar: llenar, wa: whatsapp, copiar: copiar, quitar: quitar })[b.dataset.a](buscar(b.dataset.id), box); };
      });
    }
    function fila(p) {
      var l = est.ligas[p.id], bt = function (a, t, tip, pri) { return '<button type="button" class="tcm-b' + (pri ? ' pri' : '') + '" data-a="' + a + '" data-id="' + esc(p.id) + '" title="' + esc(tip) + '">' + t + '</button>'; };
      return '<tr><td><b>' + esc(p.nombre) + '</b>' + (p.especialidades ? '<small>' + esc(p.especialidades) + '</small>' : '') + '</td>' +
        '<td>' + (l ? M.badge('Activa', 'ok') + '<small>' + (l.usos ? l.usos + (l.usos === 1 ? ' servicio' : ' servicios') + ' · último ' + M.fecha(l.ultimo_uso) : 'Sin servicios todavía') + '</small>' : M.badge('Sin liga', 'gris')) + '</td>' +
        '<td><div class="tcm-ac" style="flex-wrap:wrap">' + bt('llenar', 'Llenar servicio', 'Capturar un servicio de este proveedor', true) + bt('wa', 'Mandar liga', 'Abrir WhatsApp con la liga lista para enviar') + bt('copiar', 'Copiar liga', 'Copiar la liga para pegarla donde quieras') +
        (l ? bt('quitar', 'Cancelar liga', 'La liga deja de funcionar; después puedes crear otra') : '') + '</div></td></tr>';
    }

    // La ventana se abre antes de esperar a Supabase para que el navegador no la bloquee
    function conVentana(p, box, destino) {
      var w = window.open('', '_blank');
      ligaDe(p).then(function (l) { var u = destino(l); if (w) { w.opener = null; w.location = u; } else location.href = u; pintar(box); })
        .catch(function (e) { if (w) w.close(); falla(e); });
    }
    function llenar(p, box) {
      try { localStorage.setItem('ext_capturo', M.usuario().nombre); } catch (e) {}
      conVentana(p, box, function (l) { return urlDe(l) + '&of=1'; });
    }
    function whatsapp(p, box) {
      var tel = String(p.whatsapp || p.telefono || '').replace(/\D/g, ''); if (tel.length === 10) tel = '52' + tel; if (tel.length < 11 || tel.length > 13) tel = '';
      conVentana(p, box, function (l) {
        return 'https://wa.me/' + tel + '?text=' + encodeURIComponent('Hola, ' + p.nombre + '. Cuando termines un servicio para Tecnocontrol, regístralo en esta liga: pones la estación, qué hiciste y las fotos.\n\n' + urlDe(l) + '\n\nGuárdala: es tuya y sirve para todos tus servicios.');
      });
    }
    function copiar(p, box) {
      ligaDe(p).then(function (l) {
        var u = urlDe(l); pintar(box);
        return navigator.clipboard.writeText(u).then(function () {
          var b = box.querySelector('[data-a="copiar"][data-id="' + p.id + '"]'); if (b) { b.textContent = 'Copiada'; setTimeout(function () { b.textContent = 'Copiar liga'; }, 1800); }
        }, function () { prompt('Copia la liga:', u); });
      }).catch(falla);
    }
    function quitar(p, box) {
      var l = est.ligas[p.id]; if (!l || !confirm('¿Cancelar la liga de ' + p.nombre + '? La que ya tiene dejará de funcionar.')) return;
      M.sb().then(function (c) { return c.from('ops_externos_ligas').update({ activa: false }).eq('id', l.id); })
        .then(function (r) { if (r.error) throw r.error; delete est.ligas[p.id]; pintar(box); }).catch(falla);
    }
    function ventana() { M.css(); var ov = M.modal('Servicio de proveedor externo', '<div data-c></div>', '', 940); subirVentanas(); abrir(ov.querySelector('[data-c]')); }
    // Operaciones se abre a pantalla completa: las ventanas del módulo van encima
    function subirVentanas() {
      if (document.getElementById('ext-ligas-css')) return;
      var s = document.createElement('style'); s.id = 'ext-ligas-css'; s.textContent = '.tcm-ov{z-index:100000 !important}'; document.head.appendChild(s);
    }

    /* Botón junto a «+ Nuevo servicio externo» (solo agrega el botón; no toca operaciones.js) */
    function ponerBoton() {
      if (document.querySelector('[data-ext-ligas]')) return;
      var b = Array.prototype.find.call(document.querySelectorAll('button'), function (x) { return /^\+?\s*Nuevo servicio externo$/i.test(x.textContent.trim()) && x.offsetParent; });
      if (!b) return;
      var n = b.cloneNode(false); n.removeAttribute('id'); n.removeAttribute('onclick'); n.type = 'button'; n.setAttribute('data-ext-ligas', '');
      n.style.background = '#1D2E73'; n.style.borderColor = '#1D2E73'; n.style.color = '#fff'; n.style.marginLeft = '8px';
      n.title = 'Llenar el servicio de un proveedor o mandarle su liga'; n.textContent = 'Servicio de proveedor / ligas'; n.onclick = ventana;
      b.insertAdjacentElement('afterend', n);
    }
    setInterval(function () { if (!document.hidden) ponerBoton(); }, 1000);

    window.opsExternosLigas = { abrir: ventana };
    window.tcRegistrarModulo({ id: 'ops-externos-ligas', titulo: 'Liga para proveedores', orden: 25, icono: M.IC.link, areas: ['Operaciones'],
      ayuda: 'Llenar servicios de proveedores externos o mandarles su liga', abrir: abrir });
  }
  iniciar();
})();
