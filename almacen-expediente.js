/* ============================================================================
 * almacen-expediente.js · "Papeles del pedido" — módulo de Almacén (22-dic-2026)
 * ----------------------------------------------------------------------------
 * Regla: un pedido NO sale del tablero de Almacén hasta que tenga todo:
 *   1. Pedido (PDF original)          4. Remisión
 *   2. Carátula de envío*             5. Foto de salida de almacén
 *   3. Otros documentos*              6. Foto de entrega, o guía si va por paquetería
 *   (* solo cuando aplica)
 * El estado del pedido no cambia de nombre: sigue siendo "entregado". Lo que
 * cambia es que Almacén lo sigue mostrando en la columna "Faltan papeles"
 * mientras le falte algo. Al completarse se guarda expCompleto y pasa solo al
 * Historial de entregas.
 *
 * almacen.js le pasa lo que necesita con tcExpediente.iniciar(api).
 * También lo carga evidencia-salida.html (celular) para los nombres y guardado.
 * ==========================================================================*/
(function () {
  'use strict';

  // Solo aplica a lo entregado desde este día (lo anterior ya está en el Historial).
  var DESDE = new Date('2026-12-22T00:00:00-06:00').getTime();

  // Tipos de foto/archivo que se suben por pedido (categoría en surtido_evidencias)
  var CATS = {
    salida:    'Foto de salida de almacén',
    entrega:   'Foto de entrega al cliente',
    guia:      'Guía de paquetería',
    remision:  'Remisión',
    caratula:  'Carátula de envío',
    documento: 'Otros documentos'
  };

  var api = null;
  var resumen = {};       // id -> { salida:2, remision:1, _docs:1 }
  var pidiendo = {};      // ids que se están consultando
  var guardandoFin = {};  // ids que ya se marcaron completos en esta pantalla
  var canal = null, reloj = null, firmaIds = '';
  var panelId = null, qrCat = '', guiaAbierta = false, naAbierto = '', subiendo = '', aviso = null;

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function svg(d, t){ t=t||18; return '<svg width="'+t+'" height="'+t+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>'; }
  var ICO = {
    pdf:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>',
    caratula:'<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
    documento:'<path d="M21.4 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    remision:'<path d="M4 2v20l3-2 2 2 3-2 3 2 2-2 3 2V2l-3 2-2-2-3 2-3-2-2 2z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="14" x2="14" y2="14"/>',
    salida:'<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    entrega:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    guia:'<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    ok:'<polyline points="20 6 9 17 4 12"/>',
    cel:'<rect x="6" y="2" width="12" height="20" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/>',
    subir:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>'
  };

  // ── Reglas ──────────────────────────────────────────────────────────────
  function msDe(v){ if(!v) return 0; if(typeof v==='number') return v; var n=new Date(v).getTime(); return isNaN(n)?0:n; }
  function entregado(p){ return p.estado==='entregado' || p.estado==='finalizado'; }
  function soloServicio(p){ return p.clasificacion==='servicio'; }   // no lleva piezas: es de Operaciones
  function aplica(p){ return !!p && !p.eliminada && p.estado!=='cancelado' && !soloServicio(p); }
  function porPaqueteria(p){ return p.expEnvio ? p.expEnvio==='paqueteria' : p.destinoTipo==='paqueteria'; }

  // Lista de papeles del pedido: [{k,t,ok,det,opcional,...}] — solo los que aplican.
  function pasos(p){
    var r = resumen[p.id] || {}, paq = porPaqueteria(p), rem = api ? api.remisiones(p) : [];
    var L = [];
    function pon(o){
      var na = p['expNA_'+o.k];
      if (!o.ok && na){ o.ok = true; o.na = true; o.det = 'No lleva · '+na; }
      L.push(o);
    }
    pon({ k:'pdf', t:'Pedido (PDF)', ico:ICO.pdf,
      ok: !!p.tienePdfOriginal || (p.origen==='aspel' && !!p.folio) || p.tipo==='material',
      det: p.tienePdfOriginal ? 'PDF original guardado' : (p.tipo==='material' ? 'Solicitud de material del portal' : 'Pedido de Aspel'),
      falta:'Sube el PDF del pedido.', btn:'Subir PDF' });
    if (paq || p.caratulaEnvio || r.caratula) pon({ k:'caratula', t:'Carátula de envío', ico:ICO.caratula, cat:'caratula',
      ok: !!p.caratulaEnvio || !!r.caratula, det:'Carátula lista',
      falta:'Va por paquetería: sube la carátula.', btn:'Subir carátula' });
    pon({ k:'documento', t:'Otros documentos', ico:ICO.documento, cat:'documento', opcional:true,
      ok: (Number(p.numOrdenesCompra)||0)>0 || !!r._docs || !!r.documento, det:'Documentos guardados',
      falta:'¿Trae orden de compra u otro papel?', btn:'Sí, subirlo' });
    pon({ k:'remision', t:'Remisión', ico:ICO.remision, cat:'remision', opcional: p.tipo==='material',
      ok: rem.length>0 || !!r.remision, det: rem.length ? ('Remisión '+rem.join(', ')+' de Aspel') : 'Remisión guardada',
      falta: p.tipo==='material' ? '¿Lleva remisión?' : 'Llega sola de Aspel en unos minutos. Si no, súbela aquí.',
      btn: p.tipo==='material' ? 'Sí, subirla' : 'Subir remisión' });
    pon({ k:'salida', t:'Foto de salida', ico:ICO.salida, cat:'salida',
      ok: !!r.salida, det: fotos(r.salida), falta:'Toma una foto del material cuando sale del almacén.', btn:'Subir foto' });
    if (paq) pon({ k:'guia', t:'Guía de paquetería', ico:ICO.guia, cat:'guia',
      ok: !!p.destinoGuia || !!r.guia, det: p.destinoGuia ? ('Guía '+p.destinoGuia) : 'Guía guardada',
      falta:'Toma una foto de la guía o escribe su número.', btn:'Subir foto de la guía' });
    else pon({ k:'entrega', t:'Foto de entrega', ico:ICO.entrega, cat:'entrega',
      ok: !!r.entrega || !!p.firmaEntrega, det: r.entrega ? fotos(r.entrega) : ('Firma de quien recibió'+(p.recibioNombre?(': '+p.recibioNombre):'')),
      falta:'Toma una foto cuando el cliente recibe.', btn:'Subir foto' });
    return L;
  }
  function fotos(n){ return n===1 ? '1 archivo guardado' : (n||0)+' archivos guardados'; }
  function faltan(p){ return pasos(p).filter(function(x){ return !x.ok; }); }
  // ¿Se entregó pero todavía le falta algo? → se queda en el tablero.
  function pendiente(p){
    if (!aplica(p) || !entregado(p) || p.expCompleto) return false;
    if ((msDe(p.entregadoEn) || msDe(p.createdAt)) < DESDE) return false;
    if (!resumen[p.id]) return true;                 // aún no sabemos: mejor que se vea
    return faltan(p).length>0;
  }

  // ── Datos ───────────────────────────────────────────────────────────────
  function catDe(fila){
    var m = /^\[(\w+)\]/.exec(fila.nombre||'');      // respaldo, ver guardar()
    return (m && CATS[m[1]]) ? m[1] : (fila.categoria||'general');
  }
  function consultar(ids){
    ids = ids.filter(function(id){ return !pidiendo[id]; });
    if (!ids.length || !api) return Promise.resolve();
    ids.forEach(function(id){ pidiendo[id]=true; });
    var lotes=[]; for (var i=0;i<ids.length;i+=60) lotes.push(ids.slice(i,i+60));
    return api.supabase().then(function(sb){
      return lotes.reduce(function(prom, lote){
        return prom.then(function(){
          return Promise.all([
            sb.from('surtido_evidencias').select('surtido_id,categoria,nombre').in('surtido_id', lote).limit(1000),
            sb.from('surtido_documentos').select('surtido_id').in('surtido_id', lote).limit(1000)
          ]);
        }).then(function(r){
          if (r[0].error) throw r[0].error;
          if (r[1].error) throw r[1].error;
          var nuevo={}; lote.forEach(function(id){ nuevo[id]={}; });
          (r[0].data||[]).forEach(function(f){ var o=nuevo[f.surtido_id]; if(o){ var c=catDe(f); o[c]=(o[c]||0)+1; } });
          (r[1].data||[]).forEach(function(f){ var o=nuevo[f.surtido_id]; if(o) o._docs=(o._docs||0)+1; });
          lote.forEach(function(id){ resumen[id]=nuevo[id]; });
        });
      }, Promise.resolve());
    }).catch(function(e){ console.warn('[expediente] consulta:', e && e.message || e); })
      .then(function(){ ids.forEach(function(id){ delete pidiendo[id]; }); });
  }
  function idsVivos(){
    return api.pedidos().filter(function(p){
      if (!aplica(p) || p.expCompleto) return false;
      if (!entregado(p)) return true;
      return (msDe(p.entregadoEn)||msDe(p.createdAt)) >= DESDE;
    }).map(function(p){ return p.id; });
  }
  function repintar(){ api.render(); if (panelId) pintarPanel(); }
  function refrescar(ids){ return consultar(ids).then(function(){ cerrarCompletos(); repintar(); }); }

  // Pedido entregado y con todo → se guarda la marca y pasa al Historial.
  function cerrarCompletos(){
    if (!api.remisionesListas()) return;
    api.pedidos().forEach(function(p){
      if (!aplica(p) || !entregado(p) || p.expCompleto || guardandoFin[p.id] || !resumen[p.id]) return;
      if ((msDe(p.entregadoEn)||msDe(p.createdAt)) < DESDE || faltan(p).length) return;
      guardandoFin[p.id]=true;
      window.tcSbActualizarSurtido(p.id, { expCompleto:true, expCompletoEn:new Date().toISOString() })
        .then(function(){ p.expCompleto=true; repintar(); })
        .catch(function(e){ delete guardandoFin[p.id]; console.warn('[expediente] cerrar:', e && e.message || e); });
    });
  }
  // La llama almacen.js en cada render: pide solo lo que no se ha consultado.
  function alPintar(){
    if (!api) return;
    var ids=idsVivos(), nuevos=ids.filter(function(id){ return !resumen[id]; });
    var firma=nuevos.join();
    if (nuevos.length && firma!==firmaIds){ firmaIds=firma; refrescar(nuevos).then(function(){ firmaIds=''; }); }
    else cerrarCompletos();
  }
  function iniciar(a){
    if (api) return; api=a; css();
    // En vivo: lo que se sube desde el celular aparece solo.
    api.supabase().then(function(sb){
      canal = sb.channel('almacen-expediente').on('postgres_changes',{event:'INSERT',schema:'public',table:'surtido_evidencias'},function(x){
        var id=x.new && x.new.surtido_id; if (id && api.buscar(id)) refrescar([id]);
      }).subscribe();
    }).catch(function(){});
    // Respaldo por si se pierde un aviso en vivo
    reloj = setInterval(function(){ if (document.visibilityState==='visible' && document.getElementById('alm-board')) refrescar(idsVivos()); }, 120000);
  }

  // Guarda la evidencia. Si la base no aceptara la categoría nueva, se guarda
  // como "general" con la etiqueta en el nombre (catDe la reconoce igual).
  function guardar(id, datos){
    return window.tcSbAgregarEvidencia(id, datos).catch(function(e){
      if (!e || e.code!=='23514') throw e;
      return window.tcSbAgregarEvidencia(id, Object.assign({}, datos, { categoria:'general', nombre:'['+datos.categoria+'] '+(datos.nombre||'') }));
    });
  }
  function leerDataUrl(file){
    return new Promise(function(ok,mal){ var r=new FileReader(); r.onload=function(){ ok(r.result); }; r.onerror=mal; r.readAsDataURL(file); });
  }
  function subirArchivo(id, k, cat, file){
    var esImg = /^image\//.test(file.type||'');
    if (k==='pdf'){
      if (file.type!=='application/pdf' && !/\.pdf$/i.test(file.name)) return Promise.reject(new Error('El pedido debe ser un archivo PDF.'));
      return leerDataUrl(file).then(function(d){ return window.tcSbGuardarPdfOriginal(id, d); })
        .then(function(){ var p=api.buscar(id); if(p) p.tienePdfOriginal=true; });
    }
    if (esImg) return api.comprimir(file).then(function(d){ return guardar(id,{ tipo:'imagen', imagen:d, nombre:file.name, subidoPor:api.yo(), categoria:cat }); });
    return leerDataUrl(file).then(function(d){ return guardar(id,{ tipo:'archivo', url:d, nombre:file.name, subidoPor:api.yo(), categoria:cat }); });
  }

  // ── Tarjetas ────────────────────────────────────────────────────────────
  // Tira de cuadritos: verde = ya está, gris = falta. Va en todas las tarjetas activas.
  var CORTO = { pdf:'Pedido', caratula:'Carátula', documento:'Docs', remision:'Remisión', salida:'Salida', entrega:'Entrega', guia:'Guía' };
  function tira(p){
    if (!api || !aplica(p)) return '';
    if (!resumen[p.id]) return '<div class="exp-tira cargando" aria-label="Revisando papeles"><i></i><i></i><i></i><i></i><i></i></div>';
    var L=pasos(p), n=L.filter(function(x){ return !x.ok; }).length;
    return '<button type="button" class="exp-tira" onclick="event.stopPropagation();window.tcExpediente.abrir(\''+esc(p.id)+'\')" title="Ver los papeles del pedido">'
      + '<span class="exp-dots">'+L.map(function(x){ return '<span class="exp-dot'+(x.ok?' ok':'')+'" title="'+esc(x.t+(x.ok?': '+(x.det||'listo'):': falta'))+'"><i>'+svg(x.ico,17)+'</i>'+CORTO[x.k]+'</span>'; }).join('')+'</span>'
      + '<span class="exp-n'+(n?'':' ok')+'">'+(n?('Falta'+(n===1?' 1 papel':'n '+n+' papeles')):'Papeles completos')+'</span></button>';
  }
  // Tarjeta de la columna "Faltan papeles"
  function tarjeta(p){
    var listo=!!resumen[p.id], F=listo?faltan(p):[], ms=msDe(p.entregadoEn);
    var dias=ms?Math.floor((Date.now()-ms)/86400000):0;
    return '<div class="alm-card exp-card" data-id="'+esc(p.id)+'">'
      + '<div class="top"><span class="folio">'+esc(p.folio||'—')+'</span><span class="exp-ent">Entregado '+(dias<=0?'hoy':(dias===1?'hace 1 día':'hace '+dias+' días'))+'</span></div>'
      + '<div class="cli">'+esc(p.cliente||'Sin cliente')+' '+api.etiqueta(p)+'</div>'
      + '<div class="vend">Vendedor: '+esc(p.vendedor||p.solicitante||'—')+'</div>'
      + tira(p)
      + (F.length ? '<ul class="exp-faltan">'+F.map(function(x){ return '<li>'+svg(x.ico,14)+esc(x.t)+'</li>'; }).join('')+'</ul>' : '')
      + '<button type="button" class="exp-btn" onclick="window.tcExpediente.abrir(\''+esc(p.id)+'\')">Completar papeles</button>'
      + '</div>';
  }

  // ── Panel paso a paso ───────────────────────────────────────────────────
  function abrir(id){
    panelId=id; qrCat=''; guiaAbierta=false; naAbierto=''; subiendo=''; aviso=null;
    var ov=document.getElementById('exp-ov');
    if (!ov){
      ov=document.createElement('div'); ov.id='exp-ov'; ov.className='exp-ov';
      ov.innerHTML='<div class="exp-panel" role="dialog" aria-modal="true" aria-labelledby="exp-tit"><div id="exp-cuerpo"></div>'
        + '<input type="file" id="exp-file" multiple style="display:none"></div>';
      ov.addEventListener('click', clic);
      document.body.appendChild(ov);
      document.addEventListener('keydown', function(e){ if (e.key==='Escape' && panelId) cerrar(); });
    }
    ov.classList.add('show'); pintarPanel(); refrescar([id]);
  }
  function cerrar(){ panelId=null; var ov=document.getElementById('exp-ov'); if(ov) ov.classList.remove('show'); }
  function liga(id,cat){ return location.href.replace(/[?#].*$/,'').replace(/[^/]*$/,'')+'evidencia-salida.html?id='+encodeURIComponent(id)+'&cat='+encodeURIComponent(cat); }

  function pintarPanel(){
    var c=document.getElementById('exp-cuerpo'), p=api.buscar(panelId); if(!c) return;
    if (!p){ cerrar(); return; }
    // No repintar mientras alguien escribe (la guía o el motivo)
    var act=document.activeElement; if (act && act.tagName==='INPUT' && act.type==='text' && c.contains(act) && act.value) return;
    var cab='<div class="exp-cab"><div><div id="exp-tit" class="exp-folio">'+esc(p.folio||'')+'</div><div class="exp-cli">'+esc(p.cliente||'')+'</div></div>'
      + '<button type="button" class="exp-x" data-a="cerrar" title="Cerrar" aria-label="Cerrar">&times;</button></div>';
    if (!resumen[p.id]){ c.innerHTML=cab+'<div class="exp-cargando"><i></i><i></i><i></i></div>'; return; }
    var L=pasos(p), F=L.filter(function(x){ return !x.ok; }), sig=F[0], hechos=L.length-F.length, paq=porPaqueteria(p);
    var h=cab
      + '<div class="exp-barra"><span style="width:'+Math.round(hechos/L.length*100)+'%"></span></div>'
      + '<div class="exp-cuenta">'+(F.length ? ('Llevas <b>'+hechos+' de '+L.length+'</b>. '+(entregado(p)?'El pedido se queda en pantalla hasta terminar.':'Puedes irlos subiendo desde ahora.'))
          : (entregado(p) ? '<b>¡Todo listo!</b> El pedido ya pasa al Historial de entregas.' : '<b>Papeles completos.</b> Solo falta marcar el pedido como entregado.'))+'</div>'
      + (aviso ? '<div class="exp-aviso '+aviso.tipo+'" role="status">'+esc(aviso.t)+'</div>' : '')
      + '<div class="exp-envio"><span>¿Cómo se entrega?</span>'
      +   '<button type="button" data-a="envio" data-v="persona" class="'+(paq?'':'on')+'">'+svg(ICO.entrega,16)+'En persona</button>'
      +   '<button type="button" data-a="envio" data-v="paqueteria" class="'+(paq?'on':'')+'">'+svg(ICO.guia,16)+'Por paquetería</button></div>';
    h += L.map(function(x,i){
      if (x.ok) return '<div class="exp-paso ok"><span class="exp-num">'+svg(ICO.ok,18)+'</span><div class="exp-tx"><b>'+esc(x.t)+'</b><small>'+esc(x.det||'Listo')+'</small></div>'
        + (x.na ? '<button type="button" class="exp-liga" data-a="deshacer" data-k="'+x.k+'">Cambiar</button>' : '')+'</div>';
      var on = x===sig, ocup = subiendo===x.k;
      var b='<div class="exp-acc"><button type="button" class="exp-sub" data-a="subir" data-k="'+x.k+'"'+(subiendo?' disabled':'')+'>'+svg(ICO.subir,17)+(ocup?'Subiendo…':esc(x.btn))+'</button>';
      if (x.cat) b+='<button type="button" class="exp-sec" data-a="qr" data-k="'+x.cat+'">'+svg(ICO.cel,16)+'Con el celular</button>';
      if (x.k==='guia') b+='<button type="button" class="exp-sec" data-a="guia">Escribir número</button>';
      if (x.opcional) b+='<button type="button" class="exp-sec" data-a="nolleva" data-k="'+x.k+'">No lleva</button>';
      b+='</div>';
      if (x.k==='guia' && guiaAbierta) b+='<div class="exp-inp"><input type="text" id="exp-guia" placeholder="Número de guía" aria-label="Número de guía"><button type="button" class="exp-sub" data-a="guardarguia">Guardar</button></div>';
      if (x.cat && qrCat===x.cat){
        var l=liga(p.id,x.cat);
        b+='<div class="exp-qr"><img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data='+encodeURIComponent(l)+'" alt="Código QR" width="150" height="150">'
          + '<div>Apunta la cámara del celular al código y toma la foto. Aquí aparece sola.<br><a target="_blank" rel="noopener" href="https://wa.me/?text='+encodeURIComponent('Sube aquí: '+CATS[x.cat]+' del pedido '+(p.folio||'')+' '+l)+'">Mandar por WhatsApp</a></div></div>';
      }
      // Salida de emergencia: solo administradores, con motivo.
      if (!x.opcional && api.esAdmin()){
        if (naAbierto===x.k) b+='<div class="exp-inp"><input type="text" id="exp-motivo" placeholder="¿Por qué no lleva?" aria-label="Motivo"><button type="button" class="exp-sec" data-a="guardarna" data-k="'+x.k+'">Guardar</button></div>';
        else b+='<button type="button" class="exp-liga" data-a="na" data-k="'+x.k+'">No aplica (solo administrador)</button>';
      }
      return '<div class="exp-paso'+(on?' sig':'')+'"><span class="exp-num">'+(i+1)+'</span><div class="exp-tx"><b>'+esc(x.t)+'</b><small>'+esc(x.falta)+'</small>'+b+'</div></div>';
    }).join('');
    if (!F.length) h+='<button type="button" class="exp-btn" data-a="cerrar">Terminar</button>';
    c.innerHTML=h;
  }

  function cambiar(id, datos, nota){
    var p=api.buscar(id); if(!p) return Promise.resolve();
    return window.tcSbActualizarSurtido(id, datos).then(function(){
      Object.assign(p, datos); aviso=null;
      if (nota) window.tcSbAgregarHistorial(id,{ de:p.estado, a:p.estado, por:api.yo(), nota:nota }).catch(function(){});
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      cerrarCompletos(); repintar();
    }).catch(function(e){ console.error('[expediente]',e); aviso={ tipo:'mal', t:'No se guardó. Revisa el internet y vuelve a intentar.' }; pintarPanel(); });
  }
  function paso(p,k){ return pasos(p).filter(function(x){ return x.k===k; })[0]; }

  function clic(e){
    if (e.target.id==='exp-ov'){ cerrar(); return; }
    var b=e.target.closest('[data-a]'); if(!b) return;
    var a=b.getAttribute('data-a'), k=b.getAttribute('data-k'), id=panelId, p=api.buscar(id);
    if (a==='cerrar'){ cerrar(); return; }
    if (!p) return;
    if (a==='envio'){ var v=b.getAttribute('data-v'); if ((v==='paqueteria')!==porPaqueteria(p)) cambiar(id,{ expEnvio:v },'Forma de entrega: '+(v==='paqueteria'?'por paquetería':'en persona')); }
    else if (a==='qr'){ qrCat = qrCat===k?'':k; pintarPanel(); }
    else if (a==='guia'){ guiaAbierta=!guiaAbierta; pintarPanel(); enfocar('exp-guia'); }
    else if (a==='na'){ naAbierto=k; pintarPanel(); enfocar('exp-motivo'); }
    else if (a==='guardarguia'){
      var g=(document.getElementById('exp-guia')||{}).value; g=String(g||'').trim();
      if (!g){ enfocar('exp-guia'); return; }
      document.getElementById('exp-guia').blur(); guiaAbierta=false;
      cambiar(id,{ destinoGuia:g },'Guía de paquetería: '+g);
    }
    else if (a==='nolleva' || a==='guardarna' || a==='deshacer'){
      var x=paso(p,k), d={}, m='';
      if (!x) return;
      if (a==='guardarna'){
        if (!api.esAdmin()) return;
        m=String((document.getElementById('exp-motivo')||{}).value||'').trim();
        if (!m){ enfocar('exp-motivo'); return; }
        document.getElementById('exp-motivo').blur(); naAbierto='';
      }
      d['expNA_'+k] = a==='deshacer' ? '' : (api.yo()+(m?(': '+m):''));
      cambiar(id,d, a==='deshacer' ? (x.t+': se vuelve a pedir') : (x.t+': no lleva'+(m?(' ('+m+')'):'')));
    }
    else if (a==='subir'){
      var y=paso(p,k), inp=document.getElementById('exp-file'); if(!y) return;
      inp.accept = k==='pdf' ? 'application/pdf,.pdf' : 'image/*,.pdf,.doc,.docx';
      inp.multiple = k!=='pdf'; inp.value='';
      inp.onchange=function(){
        var fs=[].slice.call(inp.files||[]); if(!fs.length) return;
        var ok=0, err=null; subiendo=k; aviso=null; pintarPanel();
        fs.reduce(function(pr,f){ return pr.then(function(){ return subirArchivo(id,k,y.cat,f).then(function(){ ok++; }); }).catch(function(e){ err=e; console.error('[expediente] subir:',f.name,e); }); }, Promise.resolve())
          .then(function(){
            subiendo='';
            aviso = err ? { tipo:'mal', t: ok ? ('Se subieron '+ok+' de '+fs.length+'. Vuelve a subir los que faltaron.') : (/PDF/.test(err.message||'') ? err.message : 'No se subió. Revisa el internet y vuelve a intentar.') }
                        : { tipo:'bien', t: y.t+': guardado.' };
            if (ok && y.cat) window.tcSbAgregarHistorial(id,{ de:p.estado, a:p.estado, por:api.yo(), nota:'Subió: '+y.t }).catch(function(){});
            return refrescar([id]);
          });
      };
      inp.click();
    }
  }
  function enfocar(i){ var el=document.getElementById(i); if(el) el.focus(); }

  function css(){
    if (document.getElementById('exp-css')) return;
    var s=document.createElement('style'); s.id='exp-css';
    s.textContent=''
    + '.exp-tira{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;width:100%;margin-top:10px;padding:7px 8px;border:1px solid #e6ebf2;border-radius:10px;background:#f8fafc;cursor:pointer;font-family:inherit;}'
    + '.exp-tira:hover{border-color:#1D2E73;}'
    + '.exp-tira.cargando{justify-content:flex-start;cursor:default;}.exp-tira.cargando i{width:24px;height:24px;border-radius:7px;background:#e2e8f0;}'
    + '.exp-dots{display:flex;gap:2px;width:100%;}.exp-dot{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10.5px;font-weight:600;color:#64748b;}'
    + '.exp-dot i{width:32px;height:32px;border-radius:9px;display:flex;align-items:center;justify-content:center;background:#fff;border:1.5px dashed #94a3b8;box-sizing:border-box;}'
    + '.exp-dot.ok{color:#12803f;}.exp-dot.ok i{background:#12803f;border:1.5px solid #12803f;color:#fff;}'
    + '.exp-n{font-size:11.5px;font-weight:800;color:#b45309;}.exp-n.ok{color:#12803f;}'
    + '.exp-card{border-left-color:#b45309!important;}.exp-ent{font-size:10.5px;font-weight:700;color:#64748b;white-space:nowrap;}'
    + '.exp-faltan{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:700;color:#334155;}.exp-faltan li{display:flex;align-items:center;gap:7px;}.exp-faltan svg{color:#b45309;}'
    + '.exp-btn{width:100%;margin-top:12px;border:none;border-radius:11px;background:#1D2E73;color:#fff;font-family:inherit;font-size:14px;font-weight:800;padding:13px;cursor:pointer;}'
    + '.exp-ov{display:none;position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:99990;align-items:center;justify-content:center;padding:14px;}.exp-ov.show{display:flex;}'
    + '.exp-panel{background:#fff;color:#0f172a;border-radius:16px;width:100%;max-width:560px;max-height:92vh;overflow:auto;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.3);box-sizing:border-box;}'
    + '.exp-cab{display:flex;justify-content:space-between;gap:12px;}.exp-folio{font-size:20px;font-weight:800;}.exp-cli{font-size:13px;color:#475569;font-weight:600;}'
    + '.exp-x{border:none;background:#f1f5f9;color:#334155;width:40px;height:40px;border-radius:10px;font-size:22px;line-height:1;cursor:pointer;flex-shrink:0;}'
    + '.exp-barra{height:12px;border-radius:99px;background:#e2e8f0;overflow:hidden;margin:14px 0 8px;}.exp-barra span{display:block;height:100%;background:#12803f;border-radius:99px;transition:width .3s;}'
    + '.exp-cuenta{font-size:13.5px;color:#334155;margin-bottom:12px;}'
    + '.exp-aviso{border-radius:10px;padding:10px 12px;font-size:13px;font-weight:700;margin-bottom:12px;}.exp-aviso.bien{background:#e8f7ee;color:#0f6b35;}.exp-aviso.mal{background:#fdecec;color:#b42318;}'
    + '.exp-envio{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;font-size:13px;font-weight:700;color:#334155;}'
    + '.exp-envio button{display:inline-flex;align-items:center;gap:6px;border:1.5px solid #cbd5e1;background:#fff;color:#334155;border-radius:10px;padding:9px 12px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;}.exp-envio button.on{background:#1D2E73;border-color:#1D2E73;color:#fff;}'
    + '.exp-paso{display:flex;gap:12px;align-items:flex-start;border:1.5px solid #e2e8f0;border-radius:13px;padding:12px;margin-bottom:9px;}.exp-paso.ok{background:#f2faf5;border-color:#bfe5cd;align-items:center;padding:9px 12px;}.exp-paso.sig{border-color:#1D2E73;box-shadow:0 0 0 2px rgba(29,46,115,.16);}'
    + '.exp-num{width:32px;height:32px;border-radius:99px;background:#e2e8f0;color:#334155;font-size:15px;font-weight:800;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;}.exp-paso.ok .exp-num{background:#12803f;color:#fff;}.exp-paso.sig .exp-num{background:#1D2E73;color:#fff;}'
    + '.exp-tx{flex:1;min-width:0;}.exp-tx b{display:block;font-size:15px;}.exp-tx small{display:block;font-size:12.5px;color:#475569;overflow-wrap:anywhere;}'
    + '.exp-acc{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}'
    + '.exp-sub,.exp-sec{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:44px;border-radius:10px;font-family:inherit;font-size:13.5px;font-weight:800;padding:0 14px;cursor:pointer;}'
    + '.exp-sub{border:none;background:#1D2E73;color:#fff;}.exp-sub:disabled{opacity:.6;cursor:default;}.exp-sec{border:1.5px solid #cbd5e1;background:#fff;color:#334155;}'
    + '.exp-inp{display:flex;gap:8px;margin-top:10px;}.exp-inp input{flex:1;min-width:0;border:1.5px solid #cbd5e1;border-radius:10px;padding:0 12px;min-height:44px;font-family:inherit;font-size:15px;color:#0f172a;background:#fff;box-sizing:border-box;}'
    + '.exp-qr{display:flex;gap:14px;align-items:center;margin-top:10px;font-size:13px;color:#334155;flex-wrap:wrap;}.exp-qr>div{flex:1;min-width:160px;}.exp-qr a{color:#12803f;font-weight:800;}'
    + '.exp-liga{border:none;background:none;color:#475569;text-decoration:underline;font-family:inherit;font-size:12px;padding:8px 0 0;cursor:pointer;}.exp-paso.ok .exp-liga{padding:8px;}'
    + '.exp-cargando i{display:block;height:58px;border-radius:13px;background:#eef2f7;margin-top:10px;}'
    + '.exp-panel button:focus-visible,.exp-tira:focus-visible,.exp-btn:focus-visible{outline:3px solid #7aa2ff;outline-offset:2px;}';
    document.head.appendChild(s);
  }

  window.tcExpediente = { CATS:CATS, iniciar:iniciar, alPintar:alPintar, pendiente:pendiente, tira:tira, tarjeta:tarjeta, abrir:abrir, guardar:guardar };
})();
