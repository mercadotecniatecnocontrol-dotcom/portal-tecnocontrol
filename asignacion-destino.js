/* ============================================================================
 * asignacion-destino.js · ¿Para quién o a dónde va cada partida? (dic-2026)
 * ----------------------------------------------------------------------------
 * Módulo compartido (como material-pdf.js). Lo usan:
 *   · compras.js              → botón "Asignar" por partida o varias a la vez
 *   · operaciones.js          → al crear la requisición (reposición / herramienta)
 *   · requisicion-compra.html → al llenar cada partida
 *
 * Expone:
 *   window.tcAsigDestinos()            → Promise<[{tipo,nombre,correo,detalle}]>
 *   window.tcAsigElegir(opciones)      → Promise<destino | null (quitar) | undefined (cancelar)>
 *   window.tcAsigCrear(destino, desde) → objeto listo para guardar en la partida
 *   window.tcAsigChip(asignacion)      → HTML del chip "Va para: …"
 *   window.tcAsigNotificar(asig, datos)→ aviso a la persona asignada (si tiene correo)
 *
 * Se guarda dentro de cada partida (items[i].asignacion), así no hace falta
 * tocar la tabla de Supabase:
 *   { tipo:'almacen'|'departamento'|'tecnico'|'responsable', nombre, correo, detalle,
 *     por, porEmail, fecha, desde:'compras'|'operaciones'|'requisicion' }
 * ============================================================================*/
(function(){
  if (window.tcAsigElegir) return;

  var TIPOS = {
    almacen:     { label:'Almacenes',    uno:'Almacén',     color:'#0F766E', fondo:'#CCFBF1',
                   ico:'<path d="M3 9l9-6 9 6v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M9 21V12h6v9"/>' },
    departamento:{ label:'Departamentos', uno:'Departamento', color:'#6D28D9', fondo:'#EDE9FE',
                   ico:'<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M9 21v-4h6v4M8 7h2M14 7h2M8 11h2M14 11h2"/>' },
    tecnico:     { label:'Técnicos',     uno:'Técnico',     color:'#1D2E73', fondo:'#E0E7FF',
                   ico:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>' },
    responsable: { label:'Responsables', uno:'Responsable', color:'#B45309', fondo:'#FEF3C7',
                   ico:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 16 0v1"/>' },
  };
  // Si Supabase no responde, por lo menos salen los almacenes físicos.
  var ALMACENES_BASE = ['Almacén Fuerza Aérea (Chihuahua)', 'Tecnoalmacén', 'Almacén plaza Juárez',
                        'Almacén plaza Parral', 'Almacén plaza Monterrey', 'TecnoLab'];

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function norm(s){ return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim(); }
  // "JUAN PÉREZ" → "Juan Pérez" (solo si viene todo en mayúsculas)
  function titulo(s){
    s = String(s||'').trim();
    if (!s || s !== s.toUpperCase()) return s;
    var chicas = {de:1, del:1, la:1, las:1, los:1, y:1};
    return s.toLowerCase().split(/\s+/).map(function(p, i){ return (i && chicas[p]) ? p : p.charAt(0).toUpperCase()+p.slice(1); }).join(' ');
  }
  function ico(tipo, tam){ var t = TIPOS[tipo]||TIPOS.responsable; return '<svg width="'+(tam||13)+'" height="'+(tam||13)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+t.ico+'</svg>'; }
  function activo(x){
    if (!x) return false;
    if (x.activo === false || x.baja === true) return false;
    var e = norm(x.estatus || x.estado || '');
    return !(e === 'baja' || e === 'inactivo' || e === 'inactiva');
  }

  // ── Cliente de Supabase (el mismo que ya abrió el portal) ──
  function cliente(){
    if (window.tcSupabase) return Promise.resolve(window.tcSupabase);
    if (window.tcComprasFS) return Promise.resolve(window.tcComprasFS(null)).then(function(){ return window.tcSupabase || null; }).catch(function(){ return window.tcSupabase || null; });
    return Promise.resolve(null);
  }
  function todasLasFilas(c, armar){
    var filas = [];
    function pagina(desde){
      return armar().range(desde, desde+999).then(function(r){
        if (r.error) throw r.error;
        filas = filas.concat(r.data||[]);
        if ((r.data||[]).length === 1000) return pagina(desde+1000);
        return filas;
      });
    }
    return pagina(0).catch(function(e){ console.warn('[asignación]', e && (e.message||e)); return filas; });
  }

  var _cache = null, _cacheEn = 0;
  var _correosDepto = {}; // departamento → correos de su gente (para avisarle a todos)
  window.tcAsigDestinos = function(forzar){
    if (!forzar && _cache && (Date.now()-_cacheEn) < 5*60*1000) return Promise.resolve(_cache);
    return cliente().then(function(c){
      if (!c) return [[], [], [], null];
      return Promise.all([
        // Almacenes que ya maneja Almacén (traslados) …
        c.from('ops_docs').select('datos').eq('ruta','config/almacenes').maybeSingle()
          .then(function(r){ return (r && r.data && r.data.datos && r.data.datos.nombres) || []; }).catch(function(){ return []; }),
        // … y los de Inventarios (Aspel: bodegas, técnicos, proyectos)
        todasLasFilas(c, function(){ return c.from('inv_almacenes').select('*'); }),
        // Colaboradores (fuente única de personas)
        todasLasFilas(c, function(){ return c.from('ops_docs').select('doc_id,datos').eq('coleccion','colaboradores'); }),
        // Técnicos de Operaciones
        todasLasFilas(c, function(){ return c.from('ops_tecnicos').select('*'); }),
      ]);
    }).then(function(r){
      var lista = [], vistos = {}, correosDepto = {};
      function meter(tipo, nombre, correo, detalle){
        nombre = titulo(nombre); if (!nombre) return;
        correo = String(correo||'').toLowerCase().trim() || null;
        var llave = tipo === 'almacen' ? 'a|'+norm(nombre) : tipo === 'departamento' ? 'd|'+norm(nombre) : 'p|'+(correo || norm(nombre));
        if (vistos[llave]){
          // Si ya estaba como responsable y resulta técnico, se pasa a técnicos.
          if (tipo === 'tecnico' && vistos[llave].tipo === 'responsable') vistos[llave].tipo = 'tecnico';
          if (!vistos[llave].detalle && detalle) vistos[llave].detalle = detalle;
          return;
        }
        var d = { tipo:tipo, nombre:nombre, correo:correo, detalle:detalle||'' };
        vistos[llave] = d; lista.push(d);
        if (tipo !== 'almacen' && tipo !== 'departamento' && correo) vistos['p|'+norm(nombre)] = d;
      }
      // Almacenes
      (r[0]||[]).forEach(function(n){ meter('almacen', n, null, ''); });
      (r[1]||[]).forEach(function(a){
        if (!activo(a)) return;
        var n = a.nombre || a.descr || a.descripcion || (a.cve_alm!=null ? 'Almacén '+a.cve_alm : '');
        meter('almacen', n, a.encargado_correo || a.correo || null, [a.tipo, a.encargado].filter(Boolean).join(' · '));
      });
      if (!lista.length) ALMACENES_BASE.forEach(function(n){ meter('almacen', n, null, ''); });
      // Técnicos primero (para que ganen sobre "responsable")
      (r[3]||[]).forEach(function(t){
        if (!activo(t)) return;
        meter('tecnico', t.nombre || t.nombre_completo, t.correo || t.email, [t.puesto, t.plaza].filter(Boolean).join(' · '));
      });
      (r[2]||[]).forEach(function(f){
        var x = f.datos || {}; if (!activo(x)) return;
        var dep = String(x.departamento||'').trim();
        if (dep){
          meter('departamento', dep, null, 'Todo el departamento');
          var cd = String(x.correo || f.doc_id || '').toLowerCase().trim(), kd = norm(dep);
          correosDepto[kd] = correosDepto[kd] || [];
          if (cd.indexOf('@') > 0 && correosDepto[kd].indexOf(cd) < 0) correosDepto[kd].push(cd);
        }
        var esTec = /t[eé]cnic/i.test(String(x.puesto||'')) ;
        meter(esTec ? 'tecnico' : 'responsable', x.nombre, x.correo || f.doc_id, [x.puesto, x.departamento].filter(Boolean).join(' · '));
      });
      lista.sort(function(a, b){ return a.nombre.localeCompare(b.nombre, 'es', {sensitivity:'base'}); });
      _correosDepto = correosDepto;
      _cache = lista; _cacheEn = Date.now();
      return lista;
    }).catch(function(e){
      console.warn('[asignación] no se pudo cargar la lista:', e);
      return ALMACENES_BASE.map(function(n){ return {tipo:'almacen', nombre:n, correo:null, detalle:''}; });
    });
  };

  // ── Quién está usando el portal ahora ──
  function yo(){
    var correo = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
    var nombre = (window.miPerfil && window.miPerfil.nombre) || (window.currentUserData && window.currentUserData.nombre) || correo;
    return { nombre: titulo(nombre), correo: String(correo).toLowerCase() };
  }
  window.tcAsigCrear = function(destino, desde){
    if (!destino) return null;
    var u = yo();
    return { tipo:destino.tipo, nombre:destino.nombre, correo:destino.correo||null, detalle:destino.detalle||'',
             por:u.nombre, porEmail:u.correo, fecha:new Date().toISOString(), desde:desde||'compras' };
  };

  window.tcAsigChip = function(a, opts){
    if (!a || !a.nombre) return (opts && opts.vacio) ? '<span style="display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;color:#94A3B8;background:#F1F5F9;border-radius:6px;padding:2px 7px">Sin asignar</span>' : '';
    var t = TIPOS[a.tipo] || TIPOS.responsable;
    var tip = t.uno+': '+a.nombre+(a.por ? ' · asignó '+a.por : '')+(a.fecha ? ' el '+String(a.fecha).slice(0,10) : '');
    return '<span title="'+esc(tip)+'" style="display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;color:'+t.color+';background:'+t.fondo+';border-radius:6px;padding:2px 7px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+ico(a.tipo, 11)+'Va para: '+esc(a.nombre)+'</span>';
  };

  // Aviso a la persona (técnico, responsable o encargado del almacén con correo)
  window.tcAsigNotificar = function(a, datos){
    if (a && a.tipo === 'departamento' && !a.correo){
      // Al departamento completo: un aviso para cada persona.
      return window.tcAsigDestinos().then(function(){
        return Promise.all((_correosDepto[norm(a.nombre)]||[]).map(function(c){ return window.tcAsigNotificar(Object.assign({}, a, {correo:c}), datos); }));
      });
    }
    if (!a || !a.correo) return Promise.resolve();
    var u = yo(); if (u.correo && u.correo === a.correo) return Promise.resolve();
    var fn = window.tcNotificar || window.tcCpNotificar; if (!fn) return Promise.resolve();
    datos = datos || {};
    var msg = 'Te asignaron material de la requisición '+(datos.folio||'')+': '+(datos.partidas||'')+'. Cuando llegue, es para ti'+(a.tipo==='almacen'?' (almacén '+a.nombre+')':a.tipo==='departamento'?' (departamento '+a.nombre+')':'')+'.';
    try { return Promise.resolve(fn({ tipo:'requisicion_asignada', para:a.correo, mensaje:msg, requisicionId:datos.requisicionId||null })).catch(function(e){ console.warn('[asignación] aviso:', e); }); }
    catch(e){ console.warn('[asignación] aviso:', e); return Promise.resolve(); }
  };

  // ── Ventana para elegir (lista con buscador, en orden alfabético) ──
  var CSS = '#tc-asig-ov{position:fixed;inset:0;background:rgba(10,22,40,.55);z-index:100050;display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}' +
    '#tc-asig-ov .pn{background:#fff;border-radius:14px;width:480px;max-width:96vw;max-height:88vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.25)}' +
    '#tc-asig-ov .hd{padding:16px 18px 10px}#tc-asig-ov h3{margin:0;font-size:16px;color:#0A1628}#tc-asig-ov .sub{font-size:12px;color:#5C7089;margin:4px 0 0;line-height:1.45}' +
    '#tc-asig-ov .bus{width:100%;box-sizing:border-box;margin-top:10px;padding:10px 12px;border:1.5px solid #E2E8F0;border-radius:9px;font-size:13.5px;font-family:inherit}' +
    '#tc-asig-ov .bus:focus{outline:none;border-color:#1D2E73}' +
    '#tc-asig-ov .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}' +
    '#tc-asig-ov .tab{border:1.5px solid #E2E8F0;background:#fff;border-radius:999px;padding:5px 11px;font-size:11.5px;font-weight:700;color:#5C7089;cursor:pointer;display:inline-flex;align-items:center;gap:5px;font-family:inherit}' +
    '#tc-asig-ov .tab.on{background:#1D2E73;border-color:#1D2E73;color:#fff}#tc-asig-ov .tab b{font-weight:800;opacity:.75}' +
    '#tc-asig-ov .ls{overflow-y:auto;padding:0 10px 10px;flex:1;min-height:160px}' +
    '#tc-asig-ov .gr{font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:#94A3B8;margin:12px 8px 6px}' +
    '#tc-asig-ov .op{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:1.5px solid transparent;background:#fff;border-radius:10px;padding:8px 10px;cursor:pointer;font-family:inherit}' +
    '#tc-asig-ov .op:hover,#tc-asig-ov .op:focus{background:#F8FAFC;border-color:#E2E8F0;outline:none}#tc-asig-ov .op.sel{border-color:#1D2E73;background:#EEF2FF}' +
    '#tc-asig-ov .op .ic{width:30px;height:30px;border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0}' +
    '#tc-asig-ov .op .n{font-size:13px;font-weight:700;color:#0A1628}#tc-asig-ov .op .d{font-size:11px;color:#5C7089;margin-top:1px}' +
    '#tc-asig-ov .ft{display:flex;gap:8px;justify-content:space-between;align-items:center;padding:12px 18px;border-top:1px solid #EEF2F7;background:#FAFBFD}' +
    '#tc-asig-ov .bt{border:none;border-radius:9px;padding:9px 14px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit}' +
    '#tc-asig-ov .sk{height:42px;border-radius:10px;margin:6px 4px;background:linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 50%,#F1F5F9 75%);background-size:200% 100%;animation:tcAsigSk 1.2s infinite}' +
    '@keyframes tcAsigSk{0%{background-position:200% 0}100%{background-position:-200% 0}}' +
    '#tc-asig-ov .vac{text-align:center;color:#94A3B8;font-size:12.5px;padding:28px 10px;line-height:1.5}';

  /* opciones: { titulo, subtitulo, actual (asignación actual), permitirQuitar } */
  window.tcAsigElegir = function(opciones){
    opciones = opciones || {};
    return new Promise(function(resolver){
      var viejo = document.getElementById('tc-asig-ov'); if (viejo) viejo.remove();
      if (!document.getElementById('tc-asig-css')){ var st=document.createElement('style'); st.id='tc-asig-css'; st.textContent=CSS; document.head.appendChild(st); }
      var ov = document.createElement('div'); ov.id = 'tc-asig-ov';
      ov.innerHTML = '<div class="pn" role="dialog" aria-modal="true" aria-labelledby="tc-asig-t">' +
        '<div class="hd"><h3 id="tc-asig-t">'+esc(opciones.titulo || '¿Para quién o a dónde va?')+'</h3>' +
          '<p class="sub">'+esc(opciones.subtitulo || 'Elige el almacén, el departamento, el técnico o la persona responsable que va a recibir este material cuando llegue.')+'</p>' +
          '<input class="bus" id="tc-asig-bus" type="search" placeholder="Buscar por nombre, puesto o departamento…" aria-label="Buscar" autocomplete="off">' +
          '<div class="tabs" id="tc-asig-tabs"></div></div>' +
        '<div class="ls" id="tc-asig-ls"><div class="sk"></div><div class="sk"></div><div class="sk"></div><div class="sk"></div></div>' +
        '<div class="ft"><div>'+(opciones.permitirQuitar && opciones.actual ? '<button class="bt" id="tc-asig-quitar" style="background:#FEF2F2;color:#B91C1C" title="Deja la partida sin destino">Quitar asignación</button>' : '')+'</div>' +
          '<button class="bt" id="tc-asig-cancel" style="background:#F1F5F9;color:#0A1628">Cancelar</button></div>' +
      '</div>';
      document.body.appendChild(ov);

      var lista = [], filtro = 'todos', texto = '';
      function cerrar(valor){ ov.remove(); document.removeEventListener('keydown', teclas); resolver(valor); }
      function teclas(e){ if (e.key === 'Escape') cerrar(undefined); }
      document.addEventListener('keydown', teclas);
      ov.addEventListener('click', function(e){ if (e.target === ov) cerrar(undefined); });
      ov.querySelector('#tc-asig-cancel').onclick = function(){ cerrar(undefined); };
      var bq = ov.querySelector('#tc-asig-quitar'); if (bq) bq.onclick = function(){ cerrar(null); };
      var bus = ov.querySelector('#tc-asig-bus');
      bus.oninput = function(){ texto = norm(bus.value); pintar(); };
      setTimeout(function(){ bus.focus(); }, 30);

      function pintarTabs(){
        var cuenta = { todos: lista.length };
        lista.forEach(function(d){ cuenta[d.tipo] = (cuenta[d.tipo]||0) + 1; });
        var tabs = [['todos','Todos']].concat(Object.keys(TIPOS).map(function(k){ return [k, TIPOS[k].label]; }));
        ov.querySelector('#tc-asig-tabs').innerHTML = tabs.map(function(t){
          return '<button class="tab'+(filtro===t[0]?' on':'')+'" data-f="'+t[0]+'" title="Ver '+esc(t[1].toLowerCase())+'">'+(t[0]!=='todos'?ico(t[0],12):'')+esc(t[1])+' <b>'+(cuenta[t[0]]||0)+'</b></button>';
        }).join('');
        Array.prototype.forEach.call(ov.querySelectorAll('.tab'), function(b){ b.onclick = function(){ filtro = b.getAttribute('data-f'); pintarTabs(); pintar(); }; });
      }
      function pintar(){
        var act = opciones.actual || {};
        var vis = lista.filter(function(d){
          if (filtro !== 'todos' && d.tipo !== filtro) return false;
          return !texto || norm(d.nombre+' '+d.detalle+' '+(d.correo||'')).indexOf(texto) >= 0;
        });
        var ls = ov.querySelector('#tc-asig-ls');
        if (!vis.length){ ls.innerHTML = '<div class="vac">No encontramos a nadie con ese nombre.<br>Prueba con otra palabra o cambia de pestaña.</div>'; return; }
        var html = '';
        Object.keys(TIPOS).forEach(function(tipo){
          var grupo = vis.filter(function(d){ return d.tipo === tipo; }); if (!grupo.length) return;
          html += '<div class="gr">'+esc(TIPOS[tipo].label)+' ('+grupo.length+')</div>';
          html += grupo.map(function(d){
            var i = lista.indexOf(d), t = TIPOS[tipo];
            var sel = act.nombre && norm(act.nombre) === norm(d.nombre) && act.tipo === d.tipo;
            return '<button class="op'+(sel?' sel':'')+'" data-i="'+i+'"><span class="ic" style="background:'+t.fondo+';color:'+t.color+'">'+ico(tipo,15)+'</span>' +
              '<span style="min-width:0"><div class="n">'+esc(d.nombre)+'</div>'+(d.detalle?'<div class="d">'+esc(d.detalle)+'</div>':'')+'</span></button>';
          }).join('');
        });
        ls.innerHTML = html;
        Array.prototype.forEach.call(ls.querySelectorAll('.op'), function(b){ b.onclick = function(){ cerrar(lista[Number(b.getAttribute('data-i'))]); }; });
      }
      window.tcAsigDestinos().then(function(l){ lista = l || []; pintarTabs(); pintar(); });
    });
  };
})();
