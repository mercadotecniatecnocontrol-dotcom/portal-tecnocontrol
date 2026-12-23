/* ══════════════════════════════════════════════════════════════════════
   modulos-area.js — Módulos nuevos dentro de cada departamento (17-dic-2026)
   ──────────────────────────────────────────────────────────────────────
   Cada módulo nuevo (cancelaciones, líneas telefónicas, cartera, egresos,
   importaciones…) se registra aquí con las áreas donde debe aparecer.
   Al entrar a un departamento, verArea() de index.html llama a
   window.tcModulosArea(area, 'vista-modulos-extra') y aquí se pintan
   como pestañas encima del contenido del departamento.

     window.tcRegistrarModulo({ id, titulo, icono, areas:[...], orden, abrir(el, ctx) })
     window.tcMod  → utilerías compartidas (Supabase, roles, archivos, avisos, Excel)

   Todo lo nuevo vive en Supabase (ver finanzas_dic2026.sql). Nada en Firebase.
   Los correos de quién autoriza qué NO van en el código: viven en la tabla
   fin_roles y se editan desde el botón "Responsables" de cada módulo.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.tcRegistrarModulo) return;

  var REG = [];
  var ACT = {};           // pestaña abierta por área
  var BUCKET = 'finanzas-docs';

  /* ───────────── Utilerías ───────────── */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { var v = Number(n || 0); return v.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 }); }
  function fecha(x) { if (!x) return '—'; var d = new Date(String(x).length === 10 ? x + 'T12:00:00' : x); return isNaN(d) ? esc(x) : d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }); }
  function fechaHora(x) { if (!x) return '—'; var d = new Date(x); return isNaN(d) ? esc(x) : d.toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function hoy() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function diasEntre(a, b) { if (!a) return null; var x = new Date(String(a).slice(0, 10) + 'T12:00:00'), y = b ? new Date(String(b).slice(0, 10) + 'T12:00:00') : new Date(hoy() + 'T12:00:00'); return Math.round((y - x) / 864e5); }
  function norm(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
  function num(v) { if (typeof v === 'number') return v; var t = String(v == null ? '' : v).replace(/[$,\s]/g, ''); var neg = /^\(.*\)$/.test(t) || /-$/.test(t); t = t.replace(/[()]/g, '').replace(/-$/, ''); var n = parseFloat(t); return isNaN(n) ? 0 : (neg ? -Math.abs(n) : n); }
  function fechaDe(v) {
    if (v == null || v === '') return '';
    if (typeof v === 'number' && v > 20000 && v < 80000) { var d = new Date(Math.round((v - 25569) * 864e5)); return d.toISOString().slice(0, 10); }
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    var t = String(v).trim(), m;
    if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
    if ((m = t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/))) { var y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    var MES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, sep: 9, oct: 10, nov: 11, dic: 12 };
    if ((m = norm(t).match(/^(\d{1,2})[\s\/\-.]([a-z]{3})[a-z]*[\s\/\-.](\d{2,4})/)) && MES[m[2]]) { var yy = m[3].length === 2 ? '20' + m[3] : m[3]; return yy + '-' + String(MES[m[2]]).padStart(2, '0') + '-' + m[1].padStart(2, '0'); }
    return '';
  }
  function svg(d, s) { s = s || 16; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; }
  var IC = {
    mas: 'M12 5v14M5 12h14', ok: 'M20 6L9 17l-5-5', no: 'M18 6L6 18M6 6l12 12', ver: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    subir: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12', bajar: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    clip: 'M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5', edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
    hist: 'M12 8v4l3 3M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5', user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7', rec: 'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15'
  };

  function sb() {
    if (window.tcSbSesion) return window.tcSbSesion();
    if (window.tcSupabase) return Promise.resolve(window.tcSupabase);
    return Promise.reject(new Error('Supabase no está listo. Recarga la página.'));
  }
  function usuario() {
    var u = (window.auth && window.auth.currentUser) || {};
    var correo = String(u.email || '').toLowerCase();
    var nombre = (window.NOMBRE_MAP && window.NOMBRE_MAP[correo]) || u.displayName || correo.split('@')[0] || 'Usuario';
    return { correo: correo, nombre: nombre };
  }
  function esAdmin() { try { return typeof window.esAdminTotal === 'function' && !!window.esAdminTotal(usuario().correo); } catch (e) { return false; } }

  /* Roles: tabla fin_roles (clave, correos[], descripcion) */
  var _roles = null, _rolesP = null;
  function roles(forzar) {
    if (_roles && !forzar) return Promise.resolve(_roles);
    if (_rolesP && !forzar) return _rolesP;
    _rolesP = sb().then(function (c) { return c.from('fin_roles').select('*'); }).then(function (r) {
      if (r.error) throw r.error;
      _roles = {}; (r.data || []).forEach(function (x) { _roles[x.clave] = { correos: (x.correos || []).map(function (e) { return String(e).toLowerCase().trim(); }), nombres: x.nombres || [], descripcion: x.descripcion || '' }; });
      return _roles;
    }).catch(function (e) { console.warn('[modulos] fin_roles:', e.message || e); _roles = {}; return _roles; }).finally(function () { _rolesP = null; });
    return _rolesP;
  }
  function tieneRol(clave) { var u = usuario().correo; if (esAdmin()) return true; var r = (_roles || {})[clave]; return !!(r && r.correos.indexOf(u) >= 0); }
  function nombresRol(clave) { var r = (_roles || {})[clave]; if (!r) return 'sin definir'; return (r.nombres && r.nombres.length ? r.nombres : r.correos).join(', ') || 'sin definir'; }

  function notificarRol(clave, mensaje, datos) {
    return roles().then(function (R) {
      var r = R[clave]; if (!r || !r.correos.length || !window.tcNotificar) return 0;
      return Promise.all(r.correos.map(function (para) {
        return window.tcNotificar(Object.assign({ tipo: (datos && datos.tipo) || clave, para: para, mensaje: mensaje, modulo: (datos && datos.modulo) || 'Finanzas' }, datos || {})).catch(function (e) { console.warn('[modulos] aviso', para, e.message || e); });
      })).then(function () { return r.correos.length; });
    });
  }
  function notificarA(correo, mensaje, datos) {
    if (!correo || !window.tcNotificar) return Promise.resolve();
    return window.tcNotificar(Object.assign({ tipo: (datos && datos.tipo) || 'aviso', para: correo, mensaje: mensaje, modulo: (datos && datos.modulo) || 'Finanzas' }, datos || {})).catch(function () {});
  }

  /* Archivos en Supabase Storage (bucket privado finanzas-docs) */
  function subir(file, carpeta) {
    var limpio = String(file.name || 'archivo').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80);
    var path = (carpeta || 'general') + '/' + Date.now() + '_' + limpio;
    return sb().then(function (c) { return c.storage.from(BUCKET).upload(path, file, { upsert: false, contentType: file.type || undefined }); })
      .then(function (r) { if (r.error) throw r.error; return { nombre: file.name, path: path, tipo: file.type || '', tam: file.size, subido_por: usuario().correo, fecha: new Date().toISOString() }; });
  }
  function abrirArchivo(path) {
    var w = window.open('', '_blank');
    sb().then(function (c) { return c.storage.from(BUCKET).createSignedUrl(path, 600); }).then(function (r) {
      if (r.error) throw r.error; if (w) w.location = r.data.signedUrl; else window.open(r.data.signedUrl, '_blank');
    }).catch(function (e) { if (w) w.close(); alert('No pude abrir el archivo: ' + (e.message || e)); });
  }
  window.__tcModArchivo = abrirArchivo;

  /* Excel / CSV */
  function leerTabla(file) {
    return file.arrayBuffer().then(function (buf) {
      if (!window.XLSX) throw new Error('No cargó el lector de Excel. Recarga la página.');
      var wb = window.XLSX.read(new Uint8Array(buf), { type: 'array', cellDates: true });
      var ws = wb.Sheets[wb.SheetNames[0]];
      return window.XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
    });
  }
  /* Encuentra la fila de encabezados (la primera que tenga 2+ palabras clave) */
  function encabezado(filas, rx) {
    for (var i = 0; i < Math.min(filas.length, 40); i++) {
      var n = (filas[i] || []).filter(function (x) { return rx.test(norm(x)); }).length;
      if (n >= 2) return i;
    }
    return 0;
  }
  function columna(enc, rx) { for (var i = 0; i < enc.length; i++) if (rx.test(norm(enc[i]))) return i; return -1; }
  function csv(nombre, filas) {
    var t = filas.map(function (r) { return r.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + t], { type: 'text/csv;charset=utf-8' }));
    a.download = nombre + '_' + hoy() + '.csv'; document.body.appendChild(a); a.click(); a.remove();
  }
  function badge(txt, tono) {
    var T = { ok: ['#15803D', '#DCFCE7'], warn: ['#B45309', '#FEF3C7'], bad: ['#B91C1C', '#FEE2E2'], info: ['#1D4ED8', '#DBEAFE'], gris: ['#475569', '#F1F5F9'], navy: ['#1D2E73', '#EEF2FF'] }[tono || 'gris'];
    return '<span class="tcm-bd" style="color:' + T[0] + ';background:' + T[1] + '"><i style="background:' + T[0] + '"></i>' + esc(txt) + '</span>';
  }
  function historialItem(accion, detalle) { var u = usuario(); return { fecha: new Date().toISOString(), por: u.correo, nombre: u.nombre, accion: accion, detalle: detalle || '' }; }
  function historialHTML(h) {
    h = (h || []).slice().reverse();
    if (!h.length) return '<div class="tcm-empty" style="padding:12px">Sin movimientos todavía.</div>';
    return '<div class="tcm-hist">' + h.map(function (x) {
      return '<div><b>' + esc(x.accion) + '</b><span>' + fechaHora(x.fecha) + ' · ' + esc(x.nombre || x.por || '') + '</span>' + (x.detalle ? '<p>' + esc(x.detalle) + '</p>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function adjuntosHTML(lista) {
    lista = lista || [];
    if (!lista.length) return '<div class="tcm-muted">Sin documentos.</div>';
    return '<div class="tcm-docs">' + lista.map(function (a) {
      return '<button type="button" class="tcm-doc" title="Abrir ' + esc(a.nombre) + '" onclick="window.__tcModArchivo(\'' + esc(a.path) + '\')">' + svg(IC.clip, 13) + '<span>' + esc(a.nombre) + '</span>' + (a.etapa ? '<em>' + esc(a.etapa) + '</em>' : '') + '</button>';
    }).join('') + '</div>';
  }

  /* Modal genérico */
  function modal(titulo, cuerpo, botones, ancho) {
    var ov = document.createElement('div'); ov.className = 'tcm-ov';
    ov.innerHTML = '<div class="tcm-md" style="max-width:' + (ancho || 680) + 'px"><div class="tcm-mh"><b>' + esc(titulo) + '</b><button type="button" class="tcm-ib" title="Cerrar" data-x>' + svg(IC.no) + '</button></div><div class="tcm-mb">' + cuerpo + '</div>' + (botones ? '<div class="tcm-mf">' + botones + '</div>' : '') + '</div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('[data-x]')) ov.remove(); });
    return ov;
  }
  function skeleton(n) { var h = ''; for (var i = 0; i < (n || 4); i++) h += '<div class="tcm-sk"></div>'; return h; }
  function vacio(t, d) { return '<div class="tcm-empty"><b>' + esc(t) + '</b>' + esc(d || '') + '</div>'; }
  function errorHTML(e) {
    var m = (e && (e.message || e.msg)) || String(e);
    var falta = /relation .* does not exist|could not find the table|schema cache/i.test(m);
    return '<div class="tcm-err"><b>' + (falta ? 'Falta crear las tablas en Supabase' : 'No se pudo cargar') + '</b>' + (falta ? 'Corre una vez el archivo finanzas_dic2026.sql en el editor SQL de Supabase y recarga.' : esc(m)) + '</div>';
  }

  /* Editor de responsables (fin_roles) para un grupo de claves */
  function editarRoles(claves, alGuardar) {
    roles(true).then(function (R) {
      var cuerpo = '<p class="tcm-muted" style="margin:0 0 12px">Escribe los correos del portal separados por coma. Solo ellos podrán dar ese paso y les llegará el aviso.</p>' +
        claves.map(function (k) {
          var r = R[k[0]] || { correos: [], nombres: [] };
          return '<label class="tcm-lb">' + esc(k[1]) + '<input class="tcm-in" data-rol="' + esc(k[0]) + '" value="' + esc(r.correos.join(', ')) + '" placeholder="correo@tecnocontrol.com.mx"></label>' +
            '<label class="tcm-lb" style="margin-top:-4px">Nombres que se muestran<input class="tcm-in" data-rolnom="' + esc(k[0]) + '" value="' + esc((r.nombres || []).join(', ')) + '" placeholder="Ej. Paloma Pinedo"></label>';
        }).join('');
      var ov = modal('Responsables de cada paso', cuerpo, '<button type="button" class="tcm-b" data-x>Cancelar</button><button type="button" class="tcm-b pri" data-ok>Guardar</button>', 560);
      if (!tieneRol('admin_finanzas')) { ov.querySelectorAll('input').forEach(function (i) { i.disabled = true; }); ov.querySelector('[data-ok]').style.display = 'none'; ov.querySelector('.tcm-mb').insertAdjacentHTML('afterbegin', '<div class="tcm-err" style="margin-bottom:10px"><b>Solo lectura</b>Solo un administrador del portal puede cambiar a los responsables.</div>'); }
      ov.querySelector('[data-ok]').onclick = function () {
        var filas = claves.map(function (k) {
          var c = ov.querySelector('[data-rol="' + k[0] + '"]').value.split(/[,;\s]+/).map(function (x) { return x.toLowerCase().trim(); }).filter(Boolean);
          var n = ov.querySelector('[data-rolnom="' + k[0] + '"]').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
          return { clave: k[0], correos: c, nombres: n, descripcion: k[1], actualizado_por: usuario().correo, actualizado_en: new Date().toISOString() };
        });
        sb().then(function (c) { return c.from('fin_roles').upsert(filas, { onConflict: 'clave' }); }).then(function (r) {
          if (r.error) throw r.error; ov.remove(); return roles(true);
        }).then(function () { if (alGuardar) alGuardar(); }).catch(function (e) { alert('No se guardó: ' + (e.message || e)); });
      };
    });
  }

  /* ───────────── Estilos ───────────── */
  function css() {
    if (document.getElementById('tcm-css')) return;
    var s = document.createElement('style'); s.id = 'tcm-css';
    s.textContent = [
      '.tcm-wrap{font-family:inherit;color:#0A1628;background:#fff;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden}',
      '.tcm-top{display:flex;gap:4px;padding:6px 10px 0;border-bottom:1px solid #E2E8F0;background:#F8FAFD;overflow-x:auto}',
      '.tcm-tt{display:flex;align-items:center;gap:7px;background:none;border:0;border-bottom:2px solid transparent;padding:10px 13px;font:700 12.5px inherit;font-family:inherit;color:#64748B;cursor:pointer;white-space:nowrap}',
      '.tcm-tt.on{color:#1D2E73;border-bottom-color:#E7402B}.tcm-tt em{font-style:normal;font-size:10.5px;font-weight:800;background:#E7402B;color:#fff;border-radius:100px;padding:1px 7px}',
      '.tcm-body{padding:16px 18px}',
      '.tcm-hd{display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px}.tcm-hd h3{margin:0;font-size:16px;font-weight:900}.tcm-hd p{margin:3px 0 0;font-size:12.5px;color:#64748B;max-width:720px}',
      '.tcm-hd .tcm-acc{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}',
      '.tcm-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}',
      '.tcm-kpi{border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;background:#fff;text-align:left;font-family:inherit;cursor:pointer}.tcm-kpi:hover{border-color:#94A3B8}',
      '.tcm-kpi small{display:block;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#94A3B8}.tcm-kpi b{display:block;font-size:19px;font-weight:900;margin:3px 0 1px;font-variant-numeric:tabular-nums}.tcm-kpi span{font-size:11px;color:#64748B}',
      '.tcm-tabs{display:flex;gap:4px;border-bottom:1px solid #E2E8F0;margin-bottom:12px;overflow-x:auto}',
      '.tcm-tab{background:none;border:0;border-bottom:2px solid transparent;padding:8px 11px;font:700 12px inherit;font-family:inherit;color:#64748B;cursor:pointer;white-space:nowrap;display:flex;gap:6px;align-items:center}',
      '.tcm-tab.on{color:#1D2E73;border-bottom-color:#E7402B}.tcm-tab em{font-style:normal;font-size:10.5px;font-weight:800;background:#F1F5F9;color:#475569;border-radius:100px;padding:1px 7px}.tcm-tab.on em{background:#1D2E73;color:#fff}',
      '.tcm-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}',
      '.tcm-in,.tcm-se,.tcm-ta{height:34px;border:1.5px solid #E2E8F0;border-radius:9px;padding:0 10px;font:13px inherit;font-family:inherit;background:#fff;box-sizing:border-box;color:#0A1628}.tcm-ta{height:auto;padding:8px 10px;min-height:70px;width:100%;resize:vertical}',
      '.tcm-in:focus,.tcm-se:focus,.tcm-ta:focus{outline:none;border-color:#1D2E73}',
      '.tcm-b{height:34px;border:1.5px solid #E2E8F0;background:#fff;border-radius:9px;padding:0 12px;font:700 12px inherit;font-family:inherit;color:#334155;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}',
      '.tcm-b:hover{background:#F8FAFD}.tcm-b.pri{background:#1D2E73;border-color:#1D2E73;color:#fff}.tcm-b.ok{background:#15803D;border-color:#15803D;color:#fff}.tcm-b.red{background:#E7402B;border-color:#E7402B;color:#fff}.tcm-b:disabled{opacity:.5;cursor:not-allowed}',
      '.tcm-tw{border:1px solid #E2E8F0;border-radius:12px;overflow:auto}.tcm-tb{width:100%;border-collapse:collapse;font-size:12.5px}',
      '.tcm-tb th{position:sticky;top:0;background:#F8FAFD;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#64748B;text-align:left;padding:9px 10px;border-bottom:1px solid #E2E8F0;white-space:nowrap}',
      '.tcm-tb td{padding:9px 10px;border-bottom:1px solid #F1F5F9;vertical-align:middle}.tcm-tb tr:hover td{background:#FAFBFF}.tcm-tb .r{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.tcm-tb small{display:block;font-size:11px;color:#94A3B8;margin-top:1px}',
      '.tcm-bd{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;border-radius:100px;padding:3px 9px;white-space:nowrap}.tcm-bd i{width:6px;height:6px;border-radius:50%}',
      '.tcm-ib{width:30px;height:30px;border-radius:8px;border:1.5px solid #E2E8F0;background:#fff;color:#475569;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0}.tcm-ib:hover{border-color:#1D2E73;color:#1D2E73}',
      '.tcm-ac{display:flex;gap:4px;justify-content:flex-end}',
      '.tcm-empty{text-align:center;padding:34px 16px;color:#94A3B8;font-size:13px}.tcm-empty b{display:block;color:#475569;font-size:14px;margin-bottom:4px}',
      '.tcm-err{background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;border-radius:10px;padding:12px 14px;font-size:12.5px}.tcm-err b{display:block;margin-bottom:3px}',
      '.tcm-note{background:#FFF7ED;border:1px solid #FED7AA;color:#9A3412;border-radius:10px;padding:10px 13px;font-size:12.5px;margin-bottom:12px}',
      '.tcm-sk{height:42px;border-radius:8px;margin-bottom:6px;background:linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 37%,#F1F5F9 63%);background-size:400% 100%;animation:tcmSk 1.3s ease infinite}@keyframes tcmSk{0%{background-position:100% 50%}100%{background-position:0 50%}}',
      '.tcm-ov{position:fixed;inset:0;background:rgba(10,22,40,.55);z-index:100000;display:flex;align-items:flex-start;justify-content:center;padding:4vh 12px;overflow:auto}',
      '.tcm-md{background:#fff;border-radius:16px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.25);display:flex;flex-direction:column;max-height:92vh}',
      '.tcm-mh{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #E2E8F0}.tcm-mh b{font-size:15px}',
      '.tcm-mb{padding:16px 18px;overflow:auto}.tcm-mf{display:flex;gap:8px;justify-content:flex-end;padding:12px 18px;border-top:1px solid #E2E8F0;flex-wrap:wrap}',
      '.tcm-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}',
      '.tcm-lb{display:flex;flex-direction:column;gap:4px;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:#64748B;margin-bottom:8px}.tcm-lb .tcm-in,.tcm-lb .tcm-se{width:100%;text-transform:none;letter-spacing:0;font-weight:500}',
      '.tcm-muted{font-size:12.5px;color:#64748B}',
      '.tcm-sec{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:#94A3B8;margin:14px 0 8px}',
      '.tcm-dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:1px;background:#E8EDF5;border:1px solid #E8EDF5;border-radius:10px;overflow:hidden}.tcm-dl div{background:#F8FAFD;padding:8px 11px}.tcm-dl small{display:block;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:#94A3B8}.tcm-dl span{font-size:12.5px;font-weight:600;overflow-wrap:anywhere}',
      '.tcm-hist div{border-left:2px solid #E2E8F0;padding:2px 0 10px 12px;position:relative}.tcm-hist div:before{content:"";position:absolute;left:-5px;top:5px;width:8px;height:8px;border-radius:50%;background:#1D2E73}.tcm-hist b{font-size:12.5px}.tcm-hist span{display:block;font-size:11px;color:#94A3B8}.tcm-hist p{margin:3px 0 0;font-size:12px;color:#334155}',
      '.tcm-docs{display:flex;flex-wrap:wrap;gap:6px}.tcm-doc{display:inline-flex;align-items:center;gap:6px;border:1px solid #E2E8F0;border-radius:8px;padding:5px 9px;background:#fff;font:600 12px inherit;font-family:inherit;cursor:pointer;color:#1D2E73;max-width:280px}.tcm-doc span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tcm-doc em{font-style:normal;font-size:10px;color:#94A3B8}',
      '.tcm-steps{display:flex;gap:0;margin:4px 0 14px;flex-wrap:wrap}.tcm-steps div{flex:1;min-width:110px;text-align:center;font-size:11px;font-weight:700;color:#94A3B8;padding-top:22px;position:relative}.tcm-steps div:before{content:"";position:absolute;top:6px;left:50%;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:#E2E8F0;z-index:1}.tcm-steps div:after{content:"";position:absolute;top:11px;left:-50%;width:100%;height:2px;background:#E2E8F0}.tcm-steps div:first-child:after{display:none}.tcm-steps .ok{color:#15803D}.tcm-steps .ok:before,.tcm-steps .ok:after{background:#15803D}.tcm-steps .on{color:#1D2E73}.tcm-steps .on:before{background:#E7402B;box-shadow:0 0 0 4px #FEE2E2}',
      '@media(max-width:700px){.tcm-body{padding:12px}.tcm-hd .tcm-acc{margin-left:0}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  /* ───────────── Registro y montaje ───────────── */
  window.tcRegistrarModulo = function (m) {
    if (!m || !m.id) return;
    REG = REG.filter(function (x) { return x.id !== m.id; }).concat([m]);
    REG.sort(function (a, b) { return (a.orden || 50) - (b.orden || 50); });
    if (window.__tcModAreaActual) window.tcModulosArea(window.__tcModAreaActual, window.__tcModCont);
  };

  // ¿El departamento pinta sus módulos en su propio panel? (solo para quien puede ver ese panel)
  function enPanel(area) {
    if (area !== 'Recursos Humanos') return false;
    try { return typeof window.puedeVerRH === 'function' && !!window.puedeVerRH(usuario().correo); } catch (e) { return false; }
  }
  // 23-dic-2026: en Operaciones los módulos van en el menú de su pantalla completa (ops-menu-modulos.js).
  function enOps(area) { return area === 'Operaciones' && !!window.opsMenuModulos && typeof window.opsAbrirHerramientas === 'function'; }
  window.tcModulosDe = function (area) { return REG.filter(function (m) { return (m.areas || []).indexOf(area) >= 0; }); };
  // Pinta un módulo dentro del contenedor que le den. contador(id, n) actualiza su numerito.
  window.tcModuloMontar = function (id, el, area, contador) {
    var mod = REG.find(function (m) { return m.id === id; }); if (!mod || !el) return;
    css(); el.innerHTML = skeleton(5);
    roles().then(function () {
      if (!document.body.contains(el)) return;
      try { mod.abrir(el, { area: area, usuario: usuario(), contador: contador || function () {} }); } catch (e) { console.error('[modulos] ' + mod.id, e); el.innerHTML = errorHTML(e); }
    });
  };

  window.tcModulosArea = function (area, idCont) {
    window.__tcModAreaActual = area; window.__tcModCont = idCont;
    var box = document.getElementById(idCont); if (!box) return;
    var lista = REG.filter(function (m) { return (m.areas || []).indexOf(area) >= 0; });
    if (!lista.length || enOps(area)) { box.style.display = 'none'; box.innerHTML = ''; return; }
    // 23-dic-2026: en Recursos Humanos los módulos son botones del panel del departamento (rh-departamento.js), no pestañas arriba.
    if (enPanel(area)) { box.style.display = 'none'; box.innerHTML = ''; window.dispatchEvent(new CustomEvent('tc-modulos-panel', { detail: { area: area } })); return; }
    css();
    box.style.display = 'block';
    var act = ACT[area] && lista.some(function (m) { return m.id === ACT[area]; }) ? ACT[area] : lista[0].id;
    ACT[area] = act;
    box.innerHTML = '<div class="tcm-wrap"><div class="tcm-top">' + lista.map(function (m) {
      return '<button type="button" class="tcm-tt' + (m.id === act ? ' on' : '') + '" title="' + esc(m.ayuda || m.titulo) + '" data-mod="' + esc(m.id) + '">' + svg(m.icono || IC.edit, 15) + esc(m.titulo) + '<em data-cnt="' + esc(m.id) + '" style="display:none"></em></button>';
    }).join('') + '</div><div class="tcm-body" id="tcm-body-' + esc(area.replace(/\W/g, '')) + '"></div></div>';
    box.querySelectorAll('[data-mod]').forEach(function (b) { b.onclick = function () { ACT[area] = b.getAttribute('data-mod'); window.tcModulosArea(area, idCont); }; });
    var cuerpo = box.querySelector('.tcm-body');
    var mod = lista.find(function (m) { return m.id === act; });
    var ctx = { area: area, usuario: usuario(), contador: function (id, n) { var e = box.querySelector('[data-cnt="' + id + '"]'); if (e) { e.style.display = n ? '' : 'none'; e.textContent = n; } } };
    cuerpo.innerHTML = skeleton(5);
    roles().then(function () {
      try { mod.abrir(cuerpo, ctx); } catch (e) { console.error('[modulos] ' + mod.id, e); cuerpo.innerHTML = errorHTML(e); }
      lista.forEach(function (m) { if (m.contar && m.id !== act) Promise.resolve().then(function () { return m.contar(ctx); }).then(function (n) { ctx.contador(m.id, n); }).catch(function () {}); });
    });
  };

  /* Abrir una pestaña concreta del área actual (o de otra área) */
  window.tcModAbrir = function (id, area) {
    var a = area || window.__tcModAreaActual;
    if (enOps(a)) { window.opsMenuModulos.abrir(id); return; }
    if (area && area !== window.__tcModAreaActual && typeof window.verArea === 'function') { ACT[area] = id; if (enPanel(area)) window.__rhdSeccInicial = 'mod:' + id; window.verArea(area); return; }
    if (enPanel(a) && window.__rhdIr) { window.__rhdIr('mod:' + id); return; }
    ACT[a] = id; window.tcModulosArea(a, window.__tcModCont || 'vista-modulos-extra');
    var b = document.getElementById(window.__tcModCont || 'vista-modulos-extra'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  window.tcMod = {
    esc: esc, money: money, fecha: fecha, fechaHora: fechaHora, hoy: hoy, diasEntre: diasEntre, norm: norm, num: num, fechaDe: fechaDe,
    svg: svg, IC: IC, sb: sb, usuario: usuario, esAdmin: esAdmin, roles: roles, tieneRol: tieneRol, nombresRol: nombresRol,
    notificarRol: notificarRol, notificarA: notificarA, subir: subir, abrirArchivo: abrirArchivo, leerTabla: leerTabla, encabezado: encabezado,
    columna: columna, csv: csv, badge: badge, historialItem: historialItem, historialHTML: historialHTML, adjuntosHTML: adjuntosHTML,
    modal: modal, skeleton: skeleton, vacio: vacio, errorHTML: errorHTML, editarRoles: editarRoles, css: css
  };
})();
