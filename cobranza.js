/* ============================================================================
 * cobranza.js · Módulo de Cobranza — Fase 1
 * ----------------------------------------------------------------------------
 * Mismo contrato que almacen.js/compras.js: NO inicializa Firebase propio, NO
 * tiene login propio — vive dentro de index.html, que ya resuelve sesión y
 * permisos por departamento (verArea ya filtra quién puede llegar aquí).
 *
 * Depende de globals del portal: window.db.
 * Expone: window.abrirCobranza(idContenedor)  ← contrato con verArea('Cobranza')
 *
 * Colecciones:
 *   cuentas_por_cobrar/{id}            → cuenta por cobrar (1 por factura/concepto)
 *   cuentas_por_cobrar/{id}/seguimiento/{id} → notas de gestión + próximo contacto
 *   cuentas_por_cobrar/{id}/pagos/{id}       → pagos recibidos, van restando el saldo
 *
 * Cliente se elige de 'ventas_clientes' (ya existe) — no se recaptura nada.
 * Fase 1: un solo usuario (Francisca) — sin flujo de autorización ni roles.
 *
 * Relación con Almacén (solo lectura, sin duplicar nada): el expediente de
 * cada cuenta muestra los pedidos de la colección 'surtidos' de ese mismo
 * cliente (match por nombre, igual patrón que ya usa ventas.js:
 * where('cliente','==', c.nombre)) junto con sus evidencias
 * (surtidos/{id}/evidencias — fotos/documentos que ya sube Almacén al
 * entregar). Cobranza NO sube ni edita evidencia, solo la consulta.
 * ============================================================================*/
(function(){

  if (!document.getElementById('cb-estilos')){
    var st = document.createElement('style');
    st.id = 'cb-estilos';
    st.textContent = '.cb-pedidos-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;}'
      + '@media (max-width:760px){.cb-pedidos-grid{grid-template-columns:1fr;}}';
    document.head.appendChild(st);
  }

  var contId = 'vista-cobranza-area';
  var _fs = null;
  var cuentas = [];
  var clientes = [];
  var tabActual = 'activas'; // 'activas' | 'pagadas' | 'incobrables'
  var vistaActual = 'cuentas'; // 'cuentas' | 'pedidos' — vista general del módulo
  var embebido = false;        // 21-dic-2026: true cuando la vista se pinta como pestaña de la barra única de Cobranza (sin encabezado ni botones propios)
  var filtroTexto = '';
  var filtroAntiguedad = 'todas';
  var detalleId = null;
  var _pedidosCache = {};      // clienteNombre -> [surtidos]
  var pedidosTodos = null;     // cache de TODOS los surtidos, para la vista "Pedidos de Almacén"
  var _resumenGlobal = {};     // id -> {salida,remision,documentos} — para los chips rápidos de cada tarjeta
  var filtroPedidosTexto = '';
  var pedidoAbiertoGlobal = null; // pedido expandido en la vista global (independiente del expediente de cuenta)
  var _evidenciasCache = {};   // surtidoId -> [evidencias]
  var _pedidoAbierto = null;   // id del pedido con evidencias expandidas

  function cargarFirestore(){
    if(_fs) return Promise.resolve(_fs);
    return (window.tcFSPuente ? window.tcFSPuente() : import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js')).then(function(m){ _fs=m; return m; });
  }

  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  // Para incrustar una URL dentro de un onclick="...('...')" — escapa backslash y
  // comilla simple (delimitador del string JS) y comilla doble (delimitador del atributo HTML).
  function escAttr(s){ return String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;'); }

  function toast(msg){
    if(window.mostrarPush){ window.mostrarPush('Cobranza', msg, '💰'); return; }
    var t=document.createElement('div');
    t.textContent=msg;
    t.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#0A1628;color:#fff;padding:10px 18px;border-radius:9px;font-size:13px;z-index:3000';
    document.body.appendChild(t);
    setTimeout(function(){ t.remove(); },3000);
  }

  function fmtMoney(n){
    n = Number(n)||0;
    return '$'+n.toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
  }
  function fmtFecha(f){
    if(!f) return '—';
    var d = (typeof f==='string') ? new Date(f+'T00:00:00') : (f.toDate ? f.toDate() : new Date(f));
    if(isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'});
  }
  function hoyISO(){ return new Date().toISOString().slice(0,10); }
  function ahoraISO(){ return new Date().toISOString(); } // fecha+hora completas, capturadas automáticamente
  function fmtFechaHora(f){
    if(!f) return '—';
    var d;
    if(f && typeof f==='object' && typeof f.seconds==='number') d = new Date(f.seconds*1000);
    else if(typeof f==='string') d = (f.indexOf('T')>=0) ? new Date(f) : new Date(f+'T00:00:00');
    else d = new Date(f);
    if(isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'})+' · '+d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'});
  }
  function diasVencido(fechaVenc){
    if(!fechaVenc) return null;
    var v = new Date(fechaVenc+'T00:00:00');
    var h = new Date(hoyISO()+'T00:00:00');
    return Math.round((h-v)/86400000);
  }
  // Semáforo de antigüedad: 🟢 por vencer · 🟡 1-30 · 🟠 31-60 · 🔴 61+
  function semaforo(d){
    if(d===null) return {color:'#94A3B8', bg:'#F1F5F9', label:'—'};
    if(d<=0)  return {color:'#16A34A', bg:'#DCFCE7', label:'Por vencer'};
    if(d<=30) return {color:'#B45309', bg:'#FEF3C7', label:'1-30 días'};
    if(d<=60) return {color:'#C2410C', bg:'#FFEDD5', label:'31-60 días'};
    return       {color:'#DC2626', bg:'#FEE2E2', label:'61+ días'};
  }
  function bucketAntiguedad(d){
    if(d===null || d<=0) return 'porvencer';
    if(d<=30) return 'b1_30';
    if(d<=60) return 'b31_60';
    return 'b61_mas';
  }

  // ── Clientes (ventas_clientes) — para autocomplete, sin recapturar nada ──
  function cargarClientes(){
    return cargarFirestore().then(function(fs){
      return fs.getDocs(fs.collection(window.db,'ventas_clientes')).then(function(snap){
        clientes = snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
        return clientes;
      }).catch(function(){ clientes = []; return clientes; });
    });
  }
  function clienteNombre(c){ return c.nombre || c.razonSocial || '(sin nombre)'; }

  // ── TODOS los pedidos de Almacén (para la vista "Pedidos de Almacén") ──
  function cargarTodosPedidos(){
    if(pedidosTodos) return Promise.resolve(pedidosTodos);
    return window.tcSbListarTodosSurtidos().then(function(list){
      // tcSbListarTodosSurtidos ya regresa createdAt como número (ms), no {seconds:...} como Firestore.
      pedidosTodos = list;
      // Resumen en bloque de evidencia/documentos (para los chips rápidos) —
      // no bloqueante: si tarda o falla, la lista igual se muestra, solo sin
      // los chips hasta que llegue.
      window.tcSbResumenEvidenciasDocs(list.map(function(p){ return p.id; })).then(function(r){
        list.forEach(function(p){
          var ev = r.evidencias[p.id] || {};
          _resumenGlobal[p.id] = { salida: !!(ev.salida||ev.general), remision: !!ev.remision, documentos: (r.documentos[p.id]||0)>0 };
        });
        if (vistaActual==='pedidos'){
          var cont = document.getElementById('cb-pedidos-tabla-wrap');
          if (cont) cont.innerHTML = renderTablaPedidosGlobal();
        }
      }).catch(function(){});
      return list;
    }).catch(function(e){ console.warn('[cobranza] cargarTodosPedidos:',e); pedidosTodos=[]; return []; });
  }


  function cargarCuentas(){
    return cargarFirestore().then(function(fs){
      return fs.getDocs(fs.query(fs.collection(window.db,'cuentas_por_cobrar'), fs.orderBy('fechaVencimiento','asc'))).then(function(snap){
        cuentas = snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
        render();
      }).catch(function(e){
        // Si el índice de orderBy no existe aún, cargar sin orden y ordenar en memoria
        return fs.getDocs(fs.collection(window.db,'cuentas_por_cobrar')).then(function(snap){
          cuentas = snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
          cuentas.sort(function(a,b){ return (a.fechaVencimiento||'').localeCompare(b.fechaVencimiento||''); });
          render();
        });
      });
    });
  }

  function saldo(c){ return Math.max(0, Number(c.monto||0) - Number(c.totalPagado||0)); }

  function guardarCuenta(datos, id){
    return cargarFirestore().then(function(fs){
      if(id){
        return fs.updateDoc(fs.doc(window.db,'cuentas_por_cobrar',id), datos);
      }
      datos.totalPagado = 0;
      datos.estado = 'pendiente';
      datos.fechaCreacion = hoyISO();
      datos.creadoPor = (window.auth && window.auth.currentUser && window.auth.currentUser.email) || '';
      return fs.addDoc(fs.collection(window.db,'cuentas_por_cobrar'), datos);
    });
  }

  function agregarSeguimiento(cuentaId, nota, proximoContacto){
    return cargarFirestore().then(function(fs){
      return fs.addDoc(fs.collection(window.db,'cuentas_por_cobrar',cuentaId,'seguimiento'), {
        nota: nota||'',
        proximoContacto: proximoContacto||null,
        fecha: ahoraISO(),
        usuario: (window.auth && window.auth.currentUser && window.auth.currentUser.email) || ''
      });
    });
  }

  function cargarSeguimiento(cuentaId){
    return cargarFirestore().then(function(fs){
      return fs.getDocs(fs.query(fs.collection(window.db,'cuentas_por_cobrar',cuentaId,'seguimiento'), fs.orderBy('fecha','desc'))).then(function(snap){
        return snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
      }).catch(function(){ return []; });
    });
  }

  function registrarPago(cuentaId, monto, formaPago){
    return cargarFirestore().then(function(fs){
      var cRef = fs.doc(window.db,'cuentas_por_cobrar',cuentaId);
      return fs.getDoc(cRef).then(function(snap){
        var c = snap.data();
        var nuevoTotal = Number(c.totalPagado||0) + Number(monto);
        var nuevoSaldo = Math.max(0, Number(c.monto||0) - nuevoTotal);
        var nuevoEstado = nuevoSaldo<=0 ? 'pagada' : (nuevoTotal>0 ? 'parcial' : c.estado);
        return fs.addDoc(fs.collection(window.db,'cuentas_por_cobrar',cuentaId,'pagos'), {
          monto: Number(monto), formaPago: formaPago||'—', fecha: ahoraISO(),
          usuario: (window.auth && window.auth.currentUser && window.auth.currentUser.email) || ''
        }).then(function(){
          return fs.updateDoc(cRef, { totalPagado: nuevoTotal, estado: nuevoEstado });
        });
      });
    });
  }

  function cargarPagos(cuentaId){
    return cargarFirestore().then(function(fs){
      return fs.getDocs(fs.query(fs.collection(window.db,'cuentas_por_cobrar',cuentaId,'pagos'), fs.orderBy('fecha','desc'))).then(function(snap){
        return snap.docs.map(function(d){ return Object.assign({id:d.id}, d.data()); });
      }).catch(function(){ return []; });
    });
  }

  // ── Pedidos de Almacén del mismo cliente (solo lectura) ──
  function cargarPedidosAlmacen(clienteNombre){
    if(!clienteNombre) return Promise.resolve([]);
    if(_pedidosCache[clienteNombre]) return Promise.resolve(_pedidosCache[clienteNombre]);
    return window.tcSbSurtidosPorCliente(clienteNombre).then(function(list){
      _pedidosCache[clienteNombre] = list;
      return list;
    }).catch(function(e){ console.warn('[cobranza] cargarPedidosAlmacen:',e); return []; });
  }

  function cargarEvidenciasPedido(surtidoId){
    if(_evidenciasCache[surtidoId]) return Promise.resolve(_evidenciasCache[surtidoId]);
    return window.tcSbListarEvidencias(surtidoId).then(function(list){
      _evidenciasCache[surtidoId] = list;
      return list;
    }).catch(function(){ _evidenciasCache[surtidoId]=[]; return []; });
  }

  // ── Seguimiento del pedido (cambios de estado) — solo lectura ──
  var _historialCache = {}; // surtidoId -> [historial]
  function cargarHistorialPedido(surtidoId){
    if(_historialCache[surtidoId]) return Promise.resolve(_historialCache[surtidoId]);
    return window.tcSbListarHistorial(surtidoId).then(function(list){
      _historialCache[surtidoId] = list;
      return list;
    }).catch(function(){ _historialCache[surtidoId]=[]; return []; });
  }

  // ── Documentos adjuntos por Ventas (órdenes de compra, etc.) — solo lectura ──
  var _documentosCache = {}; // surtidoId -> [documentos]
  function cargarDocumentosPedido(surtidoId){
    if(_documentosCache[surtidoId]) return Promise.resolve(_documentosCache[surtidoId]);
    return window.tcSbListarDocumentos(surtidoId).then(function(list){
      _documentosCache[surtidoId] = list;
      return list;
    }).catch(function(){ _documentosCache[surtidoId]=[]; return []; });
  }

  // ── PDF original del pedido (si Ventas lo adjuntó) — abre en pestaña nueva ──
  window.__cbVerPdfPedido = function(surtidoId){
    var w = window.open('', '_blank');
    window.tcSbObtenerPdfOriginal(surtidoId).then(function(res){
      if(!res || !res.archivo){
        if(w) w.close();
        toast('Este pedido no tiene PDF adjunto');
        return;
      }
      if(w){ w.document.write('<iframe src="'+res.archivo+'" style="border:none;width:100%;height:100%;"></iframe>'); w.document.close(); }
    }).catch(function(e){ if(w) w.close(); toast('No se pudo abrir el PDF'); });
  };

  function marcarIncobrable(cuentaId){
    return cargarFirestore().then(function(fs){
      return fs.updateDoc(fs.doc(window.db,'cuentas_por_cobrar',cuentaId), {estado:'incobrable'});
    });
  }

  // ══════════════════ VISTA: Pedidos de Almacén (global, todos los clientes) ══════════════════
  function cargarYRenderPedidosGlobal(){
    if(pedidosTodos) return; // ya en caché — la tabla ya se pintó con esos datos en este render()
    cargarTodosPedidos().then(function(){
      if(vistaActual==='pedidos') render();
    });
  }

  window.__cbSetFiltroPedidosTexto = function(v){
    filtroPedidosTexto = v;
    var cont = document.getElementById('cb-pedidos-tabla-wrap');
    if(cont) cont.innerHTML = renderTablaPedidosGlobal();
    var el = document.getElementById('cb-filtro-pedidos-texto');
    if(el){ el.focus(); el.selectionStart=el.selectionEnd=el.value.length; }
  };

  function renderVistaPedidos(){
    return '<div style="background:#F1F5F9;border-radius:14px;padding:18px 22px;box-shadow:0 1px 3px rgba(10,22,40,.08)">'+
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px">'+
        '<h3 style="font-size:15px;font-weight:800;margin:0;color:#0A1628">📦 Pedidos de Almacén</h3>'+
        '<input id="cb-filtro-pedidos-texto" placeholder="Buscar folio de pedido, folio de remisión o cliente…" value="'+esc(filtroPedidosTexto)+'" oninput="window.__cbSetFiltroPedidosTexto(this.value)" style="padding:8px 12px;border:1px solid #CBD5E1;border-radius:8px;font-size:12px;min-width:280px;background:#fff;">'+
      '</div>'+
      '<div id="cb-pedidos-tabla-wrap">'+renderTablaPedidosGlobal()+'</div>'+
    '</div>';
  }

  function renderTablaPedidosGlobal(){
    if(!pedidosTodos) return '<p style="text-align:center;color:#94A3B8;padding:40px 0;font-size:13px">Cargando pedidos…</p>';
    var q = filtroPedidosTexto.toLowerCase();
    var lista = pedidosTodos.filter(function(p){
      if(!q) return true;
      return (p.folio||'').toLowerCase().indexOf(q)>=0 ||
        (p.cliente||'').toLowerCase().indexOf(q)>=0 ||
        (p.remisionAspelFolio||'').toLowerCase().indexOf(q)>=0;
    });
    if(!lista.length) return '<p style="text-align:center;color:#94A3B8;padding:40px 0;font-size:13px">Sin pedidos que coincidan con la búsqueda.</p>';
    return '<div class="cb-pedidos-grid">'+lista.map(renderPedidoRowGlobal).join('')+'</div>';
  }

  function renderPedidoRowGlobal(p){
    var abierto = pedidoAbiertoGlobal===p.id;
    return renderPedidoCard(p, {
      abierto: abierto,
      mostrarCliente: true,
      resumen: _resumenGlobal[p.id],
      onToggle: "window.__cbToggleEvidenciasGlobal('"+p.id+"')",
      detalleId: 'cb-gped-'+p.id
    });
  }

  window.__cbToggleEvidenciasGlobal = function(pedidoId){
    if (pedidoAbiertoGlobal && pedidoAbiertoGlobal !== pedidoId) detenerEscuchaDetalle(pedidoAbiertoGlobal);
    var cerrando = pedidoAbiertoGlobal===pedidoId;
    pedidoAbiertoGlobal = cerrando ? null : pedidoId;
    if (cerrando) detenerEscuchaDetalle(pedidoId);
    var cont = document.getElementById('cb-pedidos-tabla-wrap');
    if(cont) cont.innerHTML = renderTablaPedidosGlobal();
    if(pedidoAbiertoGlobal) renderDetallePedido('cb-gped-'+pedidoAbiertoGlobal, pedidoAbiertoGlobal);
  };

  // ══════════════════════════ RENDER ══════════════════════════
  function render(){
    var cont = document.getElementById(contId);
    if(!cont) return;

    var activas = cuentas.filter(function(c){ return c.estado!=='pagada' && c.estado!=='incobrable'; });
    var pagadas = cuentas.filter(function(c){ return c.estado==='pagada'; });
    var incobrables = cuentas.filter(function(c){ return c.estado==='incobrable'; });

    var totalPorCobrar = activas.reduce(function(s,c){ return s+saldo(c); },0);
    var vencido = activas.filter(function(c){ return diasVencido(c.fechaVencimiento)>0; }).reduce(function(s,c){ return s+saldo(c); },0);
    var porVencer = totalPorCobrar - vencido;
    var hoy = new Date();
    var mesActual = hoyISO().slice(0,7);
    var cobradoMes = 0;
    // cobradoMes se calcula async (requiere leer subcolecciones de pagos); se
    // deja en 0 aquí y se actualiza con calcularCobradoMes() abajo.

    var lista = cuentas.filter(function(c){
      if(tabActual==='activas') return c.estado!=='pagada' && c.estado!=='incobrable';
      if(tabActual==='pagadas') return c.estado==='pagada';
      return c.estado==='incobrable';
    }).filter(function(c){
      if(filtroAntiguedad!=='todas' && bucketAntiguedad(diasVencido(c.fechaVencimiento))!==filtroAntiguedad) return false;
      if(!filtroTexto) return true;
      var q = filtroTexto.toLowerCase();
      return (c.clienteNombre||'').toLowerCase().indexOf(q)>=0 || (c.concepto||'').toLowerCase().indexOf(q)>=0;
    });

    cont.innerHTML = (embebido ? '' : (
      '<div style="background:#fff;border-radius:14px;padding:20px 22px;margin-bottom:16px;box-shadow:0 1px 3px rgba(10,22,40,.08)">'+
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px">'+
          '<h2 style="font-size:19px;font-weight:700;margin:0;color:#0A1628">Cobranza</h2>'+
          '<button onclick="window.__cbAbrirNuevaCuenta()" style="padding:9px 16px;border-radius:9px;border:none;background:#0A1628;color:#fff;font-size:12px;font-weight:700;cursor:pointer">+ Nueva cuenta por cobrar</button>'+
        '</div>'+
        '<div style="display:flex;flex-wrap:wrap;gap:0">'+
          '<div style="flex:1;min-width:130px;padding-right:16px"><p style="font-size:11px;color:#94A3B8;margin:0 0 4px">Total por cobrar</p><p style="font-size:22px;font-weight:700;margin:0;color:#0A1628">'+fmtMoney(totalPorCobrar)+'</p></div>'+
          '<div style="flex:1;min-width:130px;padding:0 16px;border-left:1px solid #E2E8F0"><p style="font-size:11px;color:#94A3B8;margin:0 0 4px">Vencido</p><p style="font-size:22px;font-weight:700;margin:0;color:#DC2626">'+fmtMoney(vencido)+'</p></div>'+
          '<div style="flex:1;min-width:130px;padding:0 16px;border-left:1px solid #E2E8F0"><p style="font-size:11px;color:#94A3B8;margin:0 0 4px">Por vencer</p><p style="font-size:22px;font-weight:700;margin:0;color:#16A34A">'+fmtMoney(porVencer)+'</p></div>'+
          '<div style="flex:1;min-width:130px;padding-left:16px;border-left:1px solid #E2E8F0"><p style="font-size:11px;color:#94A3B8;margin:0 0 4px">Cobrado este mes</p><p style="font-size:22px;font-weight:700;margin:0;color:#1473E6" id="cb-kpi-cobrado-mes">'+fmtMoney(cobradoMes)+'</p></div>'+
        '</div>'+
      '</div>'+

      '<div style="display:flex;gap:6px;margin-bottom:16px">'+
        vistaBtn('cuentas','Cuentas por cobrar')+ vistaBtn('pedidos','Pedidos de Almacén')+ vistaBtn('cierres','Cierres de servicio (Operaciones)')+ vistaBtn('encuestas','Encuesta postventa')+
      '</div>'))+

      (vistaActual==='cuentas' ? (
      '<div style="background:#fff;border-radius:14px;padding:18px 22px;box-shadow:0 1px 3px rgba(10,22,40,.08)">'+
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px">'+
          '<div style="display:flex;gap:6px">'+
            tabBtn('activas','Activas')+ tabBtn('pagadas','Pagadas')+ tabBtn('incobrables','Incobrables')+
          '</div>'+
          '<div style="display:flex;gap:8px;flex-wrap:wrap">'+
            '<input id="cb-filtro-texto" placeholder="Buscar cliente o concepto…" value="'+esc(filtroTexto)+'" oninput="window.__cbSetFiltroTexto(this.value)" style="padding:8px 12px;border:1px solid #E2E8F0;border-radius:8px;font-size:12px;min-width:200px">'+
            '<select onchange="window.__cbSetFiltroAntiguedad(this.value)" style="padding:8px 10px;border:1px solid #E2E8F0;border-radius:8px;font-size:12px">'+
              '<option value="todas"'+(filtroAntiguedad==='todas'?' selected':'')+'>Toda antigüedad</option>'+
              '<option value="porvencer"'+(filtroAntiguedad==='porvencer'?' selected':'')+'>Por vencer</option>'+
              '<option value="b1_30"'+(filtroAntiguedad==='b1_30'?' selected':'')+'>1-30 días</option>'+
              '<option value="b31_60"'+(filtroAntiguedad==='b31_60'?' selected':'')+'>31-60 días</option>'+
              '<option value="b61_mas"'+(filtroAntiguedad==='b61_mas'?' selected':'')+'>61+ días</option>'+
            '</select>'+
          '</div>'+
        '</div>'+
        (lista.length ? renderTabla(lista) : '<p style="text-align:center;color:#94A3B8;padding:40px 0;font-size:13px">Sin cuentas en esta vista.</p>')+
      '</div>'+
      (detalleId ? renderDetalle() : '')
      ) : vistaActual==='encuestas' ? '<div id="cb-enc"><p style="text-align:center;color:#94A3B8;padding:30px">Cargando encuestas…</p></div>'
        : vistaActual==='cierres' ? '<div id="cb-cie"><p style="text-align:center;color:#94A3B8;padding:30px">Cargando cierres de Operaciones…</p></div>'
        : renderVistaPedidos());

    if(!embebido) calcularCobradoMes(mesActual);
    if(vistaActual==='cuentas' && detalleId) window.__cbCargarDetalleAsync(detalleId);
    if(vistaActual==='pedidos') cargarYRenderPedidosGlobal();
    if(vistaActual==='encuestas') encCargar();
    if(vistaActual==='cierres') cieCargar(false);
  }

  // ══════════════ CIERRES DE SERVICIO DE OPERACIONES (7-dic-2026) ══════════════
  // Solo lectura. Los datos y documentos los arma operaciones.js (window.opsCb*): O.S., PDF del cierre,
  // pedido(s), remisión/factura de Aspel, cotización y cobro capturados en Revisión de cierres.
  function cieHoy(d){ var x=d||new Date(); return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'); }
  var cieF = (function(){ var d=new Date(); d.setDate(d.getDate()-30); return { desde:cieHoy(d), hasta:cieHoy(), cliente:'todos', revision:'todos', aspel:'todos', q:'' }; })();
  var cieLista = [], cieCargando = false, cieError = '', cieClave = '', cieSel = {}, cieAbierto = null, cieEvid = {};
  var CIE_REV = { por_revisar:['Por revisar','#B45309','#FEF3C7'], en_revision:['WORKING ON IT','#1D4ED8','#DBEAFE'], revisado:['DONE','#15803D','#DCFCE7'] };
  var ICO_PDF = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>';
  var ICO_DESC = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/></svg>';
  var ICO_VER = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';

  function cieNorm(t){ return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase(); }
  function cieCargar(forzar){
    if(typeof window.opsCbCierres!=='function'){ cieError='El módulo de Operaciones no está cargado. Recarga la página (Ctrl+Shift+R).'; cieRender(); return; }
    var clave = cieF.desde+'|'+cieF.hasta;
    if(!forzar && clave===cieClave && !cieError){ cieRender(); return; }
    if(cieCargando) return;
    cieCargando = true; cieError = ''; cieRender();
    window.opsCbCierres({ desde:cieF.desde, hasta:cieF.hasta, forzar:!!forzar }).then(function(l){
      cieLista = l||[]; cieClave = clave; cieSel = {};
    }).catch(function(e){ cieError = 'No se pudieron leer los cierres: '+(e&&e.message||e); })
      .then(function(){ cieCargando = false; cieRender(); });
  }
  function cieFiltrados(){
    var partes = cieNorm(cieF.q).split(' ').filter(Boolean);
    return cieLista.filter(function(x){
      if(cieF.cliente!=='todos' && x.cliente!==cieF.cliente) return false;
      if(cieF.revision!=='todos' && x.estatus!==cieF.revision) return false;
      if(cieF.aspel==='con_remision' && !x.remisiones.length) return false;
      if(cieF.aspel==='sin_remision' && x.remisiones.length) return false;
      if(cieF.aspel==='sin_factura' && (!x.remisiones.length || x.remisiones.some(function(r){ return r.factura; }))) return false;
      if(cieF.aspel==='con_cobro' && !(x.cobro&&x.cobro.si)) return false;
      if(!partes.length) return true;
      var t = cieNorm([x.os,x.idCliente,x.cliente,x.razonSocial,x.estacion,x.pl,x.tecnico,x.servicio,x.cotizacion,x.plaza,
        x.pedidos.map(function(p){return p.folio;}).join(' '), x.remisiones.map(function(r){return [r.folio,r.factura,r.oc].join(' ');}).join(' ')].join(' '));
      return partes.every(function(p){ return t.indexOf(p)>=0; });
    });
  }
  window.__cieSet = function(k,v){
    cieF[k]=v;
    if(k==='desde'||k==='hasta'){ cieCargar(false); return; }
    cieRender();
    if(k==='q'){ var i=document.getElementById('cie-q'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } }
  };
  window.__cieRecargar = function(){ cieCargar(true); };
  window.__cieSel = function(id,v){ if(v) cieSel[id]=true; else delete cieSel[id]; cieRender(); };
  window.__cieSelTodos = function(v){ cieSel={}; if(v) cieFiltrados().forEach(function(x){ cieSel[x.id]=true; }); cieRender(); };
  window.__ciePdf = function(id, btn){
    var t = btn ? btn.innerHTML : ''; if(btn){ btn.disabled=true; btn.textContent='Armando…'; }
    window.opsCbPdf(id).catch(function(e){ alert('No se pudo armar el PDF: '+(e&&e.message||e)); })
      .then(function(){ if(btn){ btn.disabled=false; btn.innerHTML=t; } });
  };
  window.__cieOS = function(id, btn){
    var t = btn ? btn.innerHTML : ''; if(btn){ btn.disabled=true; btn.textContent='Bajando…'; }
    window.opsCbDescargarOS(id).catch(function(e){ alert('No se pudo descargar la O.S.: '+(e&&e.message||e)); })
      .then(function(){ if(btn){ btn.disabled=false; btn.innerHTML=t; } });
  };
  window.__cieRemision = function(pedido, folio){ window.opsCbRemision(pedido, folio); };
  window.__cieRemFoto = function(surtidoId){ if(window.opsRemFotos) window.opsRemFotos(surtidoId); };
  window.__cieDetalle = function(id){
    cieAbierto = (cieAbierto===id) ? null : id; cieRender();
    if(cieAbierto && !cieEvid[id]){
      cieEvid[id] = { cargando:true };
      window.opsCbEvidencias(id).then(function(r){ cieEvid[id]=r; }).catch(function(e){ cieEvid[id]={ error:(e&&e.message||String(e)) }; }).then(cieRender);
    }
  };
  window.__cieZip = function(soloSel){
    var lista = cieFiltrados().filter(function(x){ return !soloSel || cieSel[x.id]; });
    if(!lista.length){ alert(soloSel ? 'Selecciona al menos un servicio.' : 'No hay servicios con estos filtros.'); return; }
    if(!confirm('Se descargará un ZIP con '+lista.length+' servicio(s): PDF del cierre, foto de la O.S. y un Resumen.csv (abre en Excel) con pedido, remisión, factura y cotización de Aspel.\n\nPuede tardar unos minutos; no cierres la pestaña. ¿Continuar?')) return;
    window.opsCbZip(lista.map(function(x){ return x.id; }), lista, 'Cierres_'+cieF.desde+'_al_'+cieF.hasta)
      .catch(function(e){ alert('No se pudo armar el ZIP: '+(e&&e.message||e)); });
  };
  window.__cieExcel = function(){
    var lista = cieFiltrados(); if(!lista.length){ alert('No hay servicios con estos filtros.'); return; }
    var filas = lista.map(function(x){ return {
      'Fecha de cierre':x.cierre.slice(0,10), 'O.S.':x.os, 'ID folio del cliente':x.idCliente, 'Cliente':x.cliente, 'Razón social':x.razonSocial,
      'Estación':x.estacion, 'PL':x.pl, 'Plaza':x.plaza, 'Técnico':x.tecnico, 'Tipo':x.tipo, 'Servicio':x.servicio, 'Empresa':x.empresa,
      'Revisión':x.estatusTxt, 'Revisó':x.revisadoPor, 'Se cobró':(x.cobro&&x.cobro.si)?'Sí':'No', 'Monto cobrado':(x.cobro&&x.cobro.monto)||'', 'Concepto':(x.cobro&&x.cobro.concepto)||'',
      'Cotización Aspel':x.cotizacion, 'Total cotización':x.cotizacionAspel?x.cotizacionAspel.total:'',
      'Pedido(s)':x.pedidos.map(function(p){return p.folio;}).join(' / '), 'Remisión(es) Aspel':x.remisiones.map(function(r){return r.folio;}).join(' / '),
      'Fecha remisión':x.remisiones.map(function(r){return r.fecha;}).join(' / '), 'Total remisionado':x.remisiones.reduce(function(s,r){return s+(Number(r.total)||0);},0)||'',
      'Factura(s)':x.remisiones.map(function(r){return r.factura;}).filter(Boolean).join(' / '), 'Liga PDF cliente':x.ligaCliente, 'Nota':x.nota }; });
    var nom = 'Cierres_servicio_'+cieF.desde+'_al_'+cieF.hasta;
    if(window.XLSX){ var ws=XLSX.utils.json_to_sheet(filas), wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Cierres'); XLSX.writeFile(wb,nom+'.xlsx'); return; }
    var cols=Object.keys(filas[0]); var csv=[cols.join(',')].concat(filas.map(function(r){ return cols.map(function(c){ return '"'+String(r[c]).replace(/"/g,'""')+'"'; }).join(','); })).join('\n');
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'})); a.download=nom+'.csv'; a.click();
  };

  function cieBtn(onclick, html, title, color){
    return '<button onclick="'+onclick+'" title="'+esc(title||'')+'" style="display:inline-flex;align-items:center;gap:4px;border:none;background:'+(color||'#E9ECF5')+';color:'+(color?'#fff':'#1D2E73')+';border-radius:7px;padding:5px 9px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">'+html+'</button>';
  }
  function cieDetalleHtml(x){
    var ev = cieEvid[x.id] || { cargando:true };
    var fila = function(k,v){ return v ? '<div style="display:flex;gap:10px;padding:4px 0"><div style="width:150px;flex-shrink:0;font-size:11px;color:#64748B;font-weight:700">'+esc(k)+'</div><div style="font-size:12px;color:#0A1628">'+v+'</div></div>' : ''; };
    var miniaturas = function(arr, tit){
      if(!arr || !arr.length) return '';
      return '<div style="margin-top:8px"><div style="font-size:11px;font-weight:800;color:#64748B;text-transform:uppercase;margin-bottom:5px">'+tit+' ('+arr.length+')</div><div style="display:flex;flex-wrap:wrap;gap:6px">'+
        arr.map(function(e){ var img = !/video/.test(e.tipo||'') && !/\.(pdf|mp4|mov)(\?|$)/i.test(e.ruta||e.url||'');
          return '<a href="'+esc(e.url)+'" target="_blank" title="Abrir" style="display:block;width:92px;height:92px;border:1px solid #E2E8F0;border-radius:8px;overflow:hidden;background:#F8FAFC;text-align:center;line-height:92px;font-size:11px;color:#1D2E73;text-decoration:none">'+
            (img ? '<img src="'+esc(e.url)+'" style="width:100%;height:100%;object-fit:cover">' : 'Abrir archivo')+'</a>'; }).join('')+'</div></div>';
    };
    return '<tr><td colspan="9" style="background:#F8FAFC;padding:12px 16px;border-bottom:1px solid #E2E8F0">'+
      fila('Servicio', esc(x.servicio))+ fila('Qué se fue a hacer', esc(x.queSeFue))+ fila('Empresa', esc(x.empresa))+
      fila('Razón social / PL', esc([x.razonSocial,x.pl].filter(Boolean).join(' · ')))+ fila('Plaza', esc(x.plaza))+
      fila('Revisión de cierre', esc(x.estatusTxt)+(x.revisadoPor?' · '+esc(x.revisadoPor)+(x.revisadoEn?' ('+esc(fmtFechaHora(x.revisadoEn))+')':''):''))+
      fila('Cobro', x.cobro&&x.cobro.si ? '<b>'+fmtMoney(x.cobro.monto)+'</b>'+(x.cobro.concepto?' · '+esc(x.cobro.concepto):'') : 'Sin cobro extra (póliza / incluido)')+
      fila('Cotización Aspel', x.cotizacion ? esc(x.cotizacion)+(x.cotizacionAspel ? ' · '+fmtMoney(x.cotizacionAspel.total)+(x.cotizacionAspel.cancelada?' · <b style="color:#DC2626">CANCELADA</b>':'')+(x.cotizacionAspel.siguiente?' · pasó a '+esc(x.cotizacionAspel.siguiente):'') : ' <span style="color:#94A3B8">(no encontrada en Aspel)</span>') : '')+
      fila('Liga del reporte para el cliente', x.ligaCliente ? '<a href="'+esc(x.ligaCliente)+'" target="_blank" style="color:#1D2E73">Abrir PDF público</a>' : '')+
      fila('Nota de Operaciones', esc(x.nota))+ fila('Observaciones', esc(x.observaciones))+
      (ev.cargando ? '<p style="font-size:12px;color:#94A3B8">Cargando evidencias…</p>' : ev.error ? '<p style="font-size:12px;color:#DC2626">No se pudieron leer las evidencias: '+esc(ev.error)+'</p>'
        : (miniaturas(ev.ordenes,'Orden de servicio')+miniaturas(ev.fotos,'Fotos de evidencia')+miniaturas(ev.otras,'Otros archivos')) || '<p style="font-size:12px;color:#94A3B8">Sin evidencias.</p>')+
    '</td></tr>';
  }
  function cieRender(){
    var box = document.getElementById('cb-cie'); if(!box) return;
    var lista = cieFiltrados();
    var clientesUnicos = cieLista.map(function(x){ return x.cliente; }).filter(function(v,i,a){ return a.indexOf(v)===i; }).sort(function(a,b){ return a.localeCompare(b,'es'); });
    var totRem = lista.reduce(function(s,x){ return s+x.remisiones.reduce(function(t,r){ return t+(Number(r.total)||0); },0); },0);
    var totCob = lista.reduce(function(s,x){ return s+((x.cobro&&x.cobro.si&&Number(x.cobro.monto))||0); },0);
    var sinRem = lista.filter(function(x){ return !x.remisiones.length; }).length;
    var nSel = Object.keys(cieSel).length;
    var aspel = (typeof window.opsCbEstadoAspel==='function') ? window.opsCbEstadoAspel() : {};
    var sel = function(k, ops){ return '<select onchange="window.__cieSet(\''+k+'\',this.value)" style="padding:8px 10px;border:1px solid #E2E8F0;border-radius:8px;font-size:12px">'+ops.map(function(o){ return '<option value="'+esc(o[0])+'"'+(cieF[k]===o[0]?' selected':'')+'>'+esc(o[1])+'</option>'; }).join('')+'</select>'; };
    var kpi = function(t,v,c,b){ return '<div style="flex:1;min-width:130px;padding:0 16px;'+(b?'border-left:1px solid #E2E8F0':'')+'"><p style="font-size:11px;color:#94A3B8;margin:0 0 4px">'+t+'</p><p style="font-size:20px;font-weight:700;margin:0;color:'+c+'">'+v+'</p></div>'; };
    var filas = lista.slice(0,300).map(function(x){
      var r = CIE_REV[x.estatus] || [x.estatusTxt,'#475569','#F1F5F9'];
      var remHtml = x.remisiones.length ? x.remisiones.map(function(m){
        return '<div style="white-space:nowrap"><b style="color:#15803D">'+esc(m.folio||'Remisionado')+'</b>'+(m.fecha?' <span style="color:#94A3B8;font-size:10.5px">'+esc(fmtFecha(m.fecha))+'</span>':'')+
          (m.fuente==='aspel' ? ' '+cieBtn("window.__cieRemision('"+escAttr(m.pedido)+"','"+escAttr(m.folio)+"')",'Ver','Hoja de remisión con datos de Aspel') : '')+
          (m.surtidoId ? ' '+cieBtn("window.__cieRemFoto('"+escAttr(m.surtidoId)+"')",'Firmada','Foto de la remisión firmada que subió Almacén') : '')+
          (m.factura?'<div style="font-size:11px;color:#1D2E73">Factura <b>'+esc(m.factura)+'</b></div>':'')+
          (m.total?'<div style="font-size:11px;color:#475569">'+fmtMoney(m.total)+'</div>':'')+'</div>';
      }).join('') : (x.pedidos.length ? '<span style="color:#B45309;font-size:11.5px">Pedido '+esc(x.pedidos.map(function(p){return p.folio;}).join(', '))+' sin remisión</span>' : '<span style="color:#94A3B8;font-size:11.5px">Sin pedido ligado</span>');
      return '<tr style="border-bottom:1px solid #F1F5F9">'+
        '<td style="padding:8px"><input type="checkbox" '+(cieSel[x.id]?'checked':'')+' onchange="window.__cieSel(\''+escAttr(x.id)+'\',this.checked)"></td>'+
        '<td style="padding:8px;white-space:nowrap;font-size:12px">'+esc(fmtFecha(x.cierre.slice(0,10)))+'</td>'+
        '<td style="padding:8px;font-size:12px"><b>'+esc(x.os||'—')+'</b>'+(x.idCliente?'<div style="font-size:10.5px;color:#64748B">ID cliente '+esc(x.idCliente)+'</div>':'')+'</td>'+
        '<td style="padding:8px;font-size:12px"><b style="color:#0A1628">'+esc(x.estacion||'—')+'</b><div style="font-size:11px;color:#64748B">'+esc(x.cliente)+(x.plaza?' · '+esc(x.plaza):'')+'</div></td>'+
        '<td style="padding:8px;font-size:12px">'+esc(x.tipo)+'<div style="font-size:11px;color:#64748B">'+esc(x.tecnico||'')+'</div></td>'+
        '<td style="padding:8px"><span style="background:'+r[2]+';color:'+r[1]+';border-radius:999px;padding:3px 9px;font-size:10.5px;font-weight:800;white-space:nowrap">'+esc(r[0])+'</span></td>'+
        '<td style="padding:8px;font-size:12px">'+(x.cobro&&x.cobro.si?'<b>'+fmtMoney(x.cobro.monto)+'</b>':'<span style="color:#94A3B8">—</span>')+(x.cotizacion?'<div style="font-size:10.5px;color:#64748B">Cot. '+esc(x.cotizacion)+'</div>':'')+'</td>'+
        '<td style="padding:8px;font-size:12px">'+remHtml+'</td>'+
        '<td style="padding:8px;white-space:nowrap">'+
          cieBtn("window.__ciePdf('"+escAttr(x.id)+"',this)",ICO_PDF+'PDF','PDF completo del cierre (datos, fotos, O.S. y firma)','#1D2E73')+' '+
          cieBtn("window.__cieOS('"+escAttr(x.id)+"',this)",ICO_DESC+'O.S.','Descargar la foto de la orden de servicio')+' '+
          cieBtn("window.__cieDetalle('"+escAttr(x.id)+"')",ICO_VER+(cieAbierto===x.id?'Cerrar':'Detalle'),'Ver evidencias y datos de cobro')+
        '</td></tr>'+(cieAbierto===x.id ? cieDetalleHtml(x) : '');
    }).join('');
    box.innerHTML =
      '<div style="background:#fff;border-radius:14px;padding:18px 22px;box-shadow:0 1px 3px rgba(10,22,40,.08)">'+
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:12px">'+
          '<div><h3 style="margin:0;font-size:16px;color:#0A1628">Cierres de servicio de Operaciones</h3>'+
          '<p style="margin:3px 0 0;font-size:12px;color:#64748B;max-width:640px">Servicios terminados por los técnicos, con su orden de servicio, PDF del cierre y los documentos de Aspel (pedido, remisión, factura y cotización). Solo consulta: los cambios se hacen en Operaciones → Revisión de cierres.</p>'+
          '<p style="margin:3px 0 0;font-size:11px;color:'+(aspel.error?'#DC2626':'#94A3B8')+'">'+(aspel.error?'Aspel no respondió: '+esc(aspel.error)+' (se muestran las remisiones marcadas por Almacén)':aspel.hasta?'Aspel consultado '+new Date(aspel.hasta-300000).toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'}):'')+' · <a href="javascript:window.__cieRecargar()" style="color:#1D2E73">actualizar</a></p></div>'+
          '<div style="display:flex;gap:6px;flex-wrap:wrap">'+
            cieBtn('window.__cieExcel()',ICO_DESC+'Excel','Resumen en Excel con los filtros actuales')+
            cieBtn('window.__cieZip(true)',ICO_DESC+'ZIP seleccionados ('+nSel+')','PDF + O.S. de los servicios marcados','#0F766E')+
            cieBtn('window.__cieZip(false)',ICO_DESC+'ZIP de todo lo filtrado','PDF + O.S. de todos los servicios de la lista','#1D2E73')+
          '</div>'+
        '</div>'+
        '<div style="display:flex;flex-wrap:wrap;margin-bottom:14px">'+
          kpi('Servicios cerrados',String(lista.length),'#0A1628',false)+ kpi('Cobro extra capturado',fmtMoney(totCob),'#1473E6',true)+
          kpi('Total remisionado (Aspel)',fmtMoney(totRem),'#16A34A',true)+ kpi('Sin remisión',String(sinRem),sinRem?'#DC2626':'#16A34A',true)+
        '</div>'+
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;align-items:center">'+
          '<label style="font-size:11px;color:#64748B">Del <input type="date" value="'+esc(cieF.desde)+'" onchange="window.__cieSet(\'desde\',this.value)" style="padding:6px 8px;border:1px solid #E2E8F0;border-radius:8px;font-size:12px"></label>'+
          '<label style="font-size:11px;color:#64748B">al <input type="date" value="'+esc(cieF.hasta)+'" onchange="window.__cieSet(\'hasta\',this.value)" style="padding:6px 8px;border:1px solid #E2E8F0;border-radius:8px;font-size:12px"></label>'+
          sel('cliente',[['todos','Todos los clientes']].concat(clientesUnicos.map(function(c){ return [c,c]; })))+
          sel('revision',[['todos','Toda revisión'],['revisado','DONE'],['en_revision','WORKING ON IT'],['por_revisar','Por revisar']])+
          sel('aspel',[['todos','Todo Aspel'],['con_remision','Con remisión'],['sin_remision','Sin remisión'],['sin_factura','Remisionado sin factura'],['con_cobro','Con cobro extra']])+
          '<input id="cie-q" placeholder="Buscar O.S., estación, cliente, remisión, factura…" value="'+esc(cieF.q)+'" oninput="window.__cieSet(\'q\',this.value)" style="padding:8px 12px;border:1px solid #E2E8F0;border-radius:8px;font-size:12px;min-width:240px;flex:1">'+
        '</div>'+
        (cieCargando ? '<p style="text-align:center;color:#94A3B8;padding:30px">Cargando cierres de Operaciones…</p>'
          : cieError ? '<p style="text-align:center;color:#DC2626;padding:30px">'+esc(cieError)+'</p>'
          : !lista.length ? '<p style="text-align:center;color:#94A3B8;padding:30px;font-size:13px">No hay cierres con estos filtros.</p>'
          : '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;min-width:980px">'+
              '<thead><tr style="background:#F8FAFC;text-align:left;font-size:11px;color:#64748B;text-transform:uppercase">'+
                '<th style="padding:8px"><input type="checkbox" title="Seleccionar todos" onchange="window.__cieSelTodos(this.checked)" '+(nSel&&nSel===lista.length?'checked':'')+'></th>'+
                '<th style="padding:8px">Cierre</th><th style="padding:8px">O.S.</th><th style="padding:8px">Estación / cliente</th><th style="padding:8px">Tipo / técnico</th>'+
                '<th style="padding:8px">Revisión</th><th style="padding:8px">Cobro</th><th style="padding:8px">Pedido · remisión · factura (Aspel)</th><th style="padding:8px">Documentos</th>'+
              '</tr></thead><tbody>'+filas+'</tbody></table></div>'+
            (lista.length>300 ? '<p style="font-size:11.5px;color:#64748B;margin-top:8px">Se muestran 300 de '+lista.length+'. Usa los filtros o el buscador; el Excel y el ZIP sí incluyen todos.</p>' : ''))+
      '</div>';
  }

  // ══════════════ ENCUESTA POSTVENTA (2-nov-2026) ══════════════
  // Meta mensual: 10 clientes por vendedor y 5 de Gestoría. Las hace Francisca.
  // Se guardan en Supabase (ventas_encuestas). Los clientes salen de ventas_clientes.
  var ENC_META_VEND = 10, ENC_META_GEST = 5, ENC_GEST = 'Gestoría';
  var encMes = hoyISO().slice(0,7), encLista = [], encAbierta = null;
  function encSb(){ return (window.tcSbSesion ? window.tcSbSesion() : window.tcSb()); }
  function encYo(){ return (window.auth && window.auth.currentUser && window.auth.currentUser.email) || ''; }
  function encVendedores(){
    var m = {};
    clientes.forEach(function(c){ var v = String(c.vendedor||'').trim(); if(v) m[v]=1; });
    return Object.keys(m).sort();
  }
  function encCargar(){
    return encSb().then(function(c){ return c.from('ventas_encuestas').select('*').eq('mes', encMes).order('creada_en'); })
      .then(function(r){ if(r.error) throw r.error; encLista = r.data||[]; encPintar(); })
      .catch(function(e){ var el=document.getElementById('cb-enc'); if(el) el.innerHTML='<p style="color:#DC2626;padding:20px">No se pudieron cargar las encuestas: '+esc(e.message||e)+'</p>'; });
  }
  function encEstrellas(n){ n=Number(n)||0; return n? '★★★★★'.slice(0,n)+'<span style="color:#CBD5E1">'+'★★★★★'.slice(0,5-n)+'</span>' : '<span style="color:#CBD5E1">—</span>'; }
  var ENC_EST = { pendiente:['Pendiente','#B45309','#FEF3C7'], realizada:['Realizada','#15803D','#DCFCE7'], no_contesto:['No contestó','#B91C1C','#FEE2E2'], no_aplica:['No aplica','#64748B','#F1F5F9'] };
  function encPintar(){
    var el = document.getElementById('cb-enc'); if(!el) return;
    var grupos = encVendedores().concat([ENC_GEST]);
    encLista.forEach(function(e){ if(grupos.indexOf(e.grupo)<0) grupos.push(e.grupo); });
    var prom = function(arr,k){ var v=arr.map(function(x){return Number(x[k])||0;}).filter(Boolean); return v.length? (v.reduce(function(a,b){return a+b;},0)/v.length).toFixed(1) : '—'; };
    window.__cbEncGrupos = grupos;
    var filas = grupos.map(function(g, gi){
      var de = encLista.filter(function(e){ return e.grupo===g; });
      var hechas = de.filter(function(e){ return e.estatus==='realizada'; });
      var meta = g===ENC_GEST? ENC_META_GEST : ENC_META_VEND;
      var pct = Math.min(100, Math.round(hechas.length*100/meta));
      return '<div style="border:1px solid #E2E8F0;border-radius:12px;padding:14px 16px;margin-bottom:12px">'+
        '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+
          '<b style="font-size:14px;color:#0A1628">'+esc(g)+'</b>'+
          '<span style="font-size:12px;color:#5C7089">'+hechas.length+' de '+meta+' realizadas · '+de.length+' en lista</span>'+
          '<span style="font-size:11px;color:#5C7089">Atención '+prom(hechas,'calif_atencion')+' · Tiempo '+prom(hechas,'calif_tiempo')+' · Calidad '+prom(hechas,'calif_calidad')+'</span>'+
          '<span style="margin-left:auto;display:flex;gap:6px">'+
            '<button onclick="window.__cbEncSortear(window.__cbEncGrupos['+gi+'])" style="padding:6px 11px;border-radius:8px;border:1px solid #0A1628;background:#fff;color:#0A1628;font-size:11px;font-weight:700;cursor:pointer">Sortear clientes</button>'+
            '<button onclick="window.__cbEncAgregar(window.__cbEncGrupos['+gi+'])" style="padding:6px 11px;border-radius:8px;border:1px solid #E2E8F0;background:#fff;color:#5C7089;font-size:11px;font-weight:700;cursor:pointer">+ Agregar</button>'+
          '</span>'+
        '</div>'+
        '<div style="height:6px;background:#F1F5F9;border-radius:6px;margin:10px 0"><div style="height:6px;width:'+pct+'%;background:'+(pct>=100?'#16A34A':'#147EFB')+';border-radius:6px"></div></div>'+
        (de.length? de.map(function(e){ var st=ENC_EST[e.estatus]||ENC_EST.pendiente;
          return '<div onclick="window.__cbEncAbrir(\''+e.id+'\')" style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:8px;cursor:pointer;flex-wrap:wrap" onmouseover="this.style.background=\'#F8FAFC\'" onmouseout="this.style.background=\'\'">'+
            '<span style="font-size:10px;font-weight:800;padding:2px 8px;border-radius:6px;color:'+st[1]+';background:'+st[2]+'">'+st[0]+'</span>'+
            '<span style="font-size:13px;font-weight:600;color:#0A1628">'+esc(e.cliente_nombre)+'</span>'+
            '<span style="font-size:11px;color:#94A3B8">'+esc([e.contacto,e.telefono].filter(Boolean).join(' · '))+'</span>'+
            (e.estatus==='realizada'?'<span style="margin-left:auto;font-size:12px;color:#F59E0B">'+encEstrellas(Math.round(((Number(e.calif_atencion)||0)+(Number(e.calif_tiempo)||0)+(Number(e.calif_calidad)||0))/3))+'</span>':'')+
          '</div>'; }).join('') : '<p style="font-size:12px;color:#94A3B8;margin:4px 0">Sin clientes en la lista de este mes. Usa "Sortear clientes".</p>')+
      '</div>';
    }).join('');
    el.innerHTML = '<div style="background:#fff;border-radius:14px;padding:18px 22px;box-shadow:0 1px 3px rgba(10,22,40,.08)">'+
      '<div style="display:flex;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap">'+
        '<h3 style="margin:0;font-size:16px;color:#0A1628">Encuesta postventa</h3>'+
        '<span style="font-size:12px;color:#5C7089">Meta: '+ENC_META_VEND+' por vendedor y '+ENC_META_GEST+' de Gestoría al mes</span>'+
        '<input type="month" value="'+encMes+'" onchange="window.__cbEncMes(this.value)" style="margin-left:auto;padding:7px 10px;border:1px solid #E2E8F0;border-radius:8px;font-size:12px">'+
        '<button onclick="window.__cbEncExcel()" style="padding:8px 14px;border-radius:8px;border:none;background:#0A1628;color:#fff;font-size:12px;font-weight:700;cursor:pointer">Descargar Excel</button>'+
      '</div>'+ filas +'</div>'+ (encAbierta? encModal() : '');
  }
  window.__cbEncMes = function(m){ encMes = m||hoyISO().slice(0,7); encAbierta=null; encCargar(); };
  function encInsertar(filas){
    return encSb().then(function(c){ return c.from('ventas_encuestas').insert(filas); }).then(function(r){ if(r.error) throw r.error; return encCargar(); })
      .catch(function(e){ alert('No se pudo guardar: '+(e.message||e)); });
  }
  function encClienteFila(g, c){ return { mes: encMes, grupo: g, cliente_id: c.id||null, cliente_nombre: c.nombre||c.razonSocial||'Cliente', contacto: c.contacto||null, telefono: c.tel||c.telefono||null, creada_por: encYo() }; }
  // Sortea clientes de ese vendedor que no estén ya en la lista del mes ni se hayan encuestado en los últimos 3 meses.
  window.__cbEncSortear = function(g){
    var meta = g===ENC_GEST? ENC_META_GEST : ENC_META_VEND;
    var ya = encLista.filter(function(e){ return e.grupo===g; }).length;
    var faltan = meta - ya;
    if(faltan<=0){ alert('Este grupo ya tiene '+ya+' clientes en la lista del mes.'); return; }
    var d = new Date(encMes+'-01T12:00:00'); d.setMonth(d.getMonth()-3); var desde = d.toISOString().slice(0,7);
    encSb().then(function(c){ return c.from('ventas_encuestas').select('cliente_id,cliente_nombre').gte('mes', desde).lte('mes', encMes); })
    .then(function(r){
      var usados = {}; (r.data||[]).forEach(function(x){ usados[x.cliente_id||x.cliente_nombre]=1; });
      var pool = clientes.filter(function(c){ return (g===ENC_GEST || String(c.vendedor||'').trim()===g) && !usados[c.id] && !usados[c.nombre]; });
      if(!pool.length){ alert('No hay más clientes disponibles para '+g+'. Usa "+ Agregar" para elegir uno a mano.'); return; }
      for(var i=pool.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=pool[i]; pool[i]=pool[j]; pool[j]=t; }
      return encInsertar(pool.slice(0,faltan).map(function(c){ return encClienteFila(g,c); }));
    });
  };
  window.__cbEncAgregar = function(g){
    var q = prompt('Escribe parte del nombre del cliente para '+g+':'); if(!q) return;
    var n = q.toLowerCase();
    var hall = clientes.filter(function(c){ return String(c.nombre||'').toLowerCase().indexOf(n)>=0; }).slice(0,10);
    if(!hall.length){ if(confirm('No está en el catálogo. ¿Agregar "'+q+'" como cliente de la encuesta?')) encInsertar([{ mes: encMes, grupo: g, cliente_nombre: q.trim(), creada_por: encYo() }]); return; }
    var txt = hall.map(function(c,i){ return (i+1)+'. '+c.nombre; }).join('\n');
    var k = Number(prompt('Elige el número:\n'+txt, '1'));
    if(!k || !hall[k-1]) return;
    encInsertar([encClienteFila(g, hall[k-1])]);
  };
  window.__cbEncAbrir = function(id){ encAbierta = id; encPintar(); };
  window.__cbEncCerrar = function(){ encAbierta = null; encPintar(); };
  function encModal(){
    var e = encLista.find(function(x){ return x.id===encAbierta; }); if(!e) return '';
    var sel = function(id,v){ return '<select id="'+id+'" style="width:100%;padding:8px;border:1px solid #E2E8F0;border-radius:8px;font-size:13px"><option value="">—</option>'+[5,4,3,2,1].map(function(n){ return '<option value="'+n+'"'+(Number(v)===n?' selected':'')+'>'+n+' · '+['','Muy mal','Mal','Regular','Bien','Excelente'][n]+'</option>'; }).join('')+'</select>'; };
    var lb = function(t){ return '<label style="font-size:11px;font-weight:700;color:#5C7089;display:block;margin:10px 0 4px">'+t+'</label>'; };
    return '<div onclick="if(event.target===this)window.__cbEncCerrar()" style="position:fixed;inset:0;background:rgba(10,22,40,.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px">'+
      '<div style="background:#fff;border-radius:14px;max-width:480px;width:100%;padding:20px 22px;max-height:90vh;overflow:auto">'+
        '<div style="font-size:16px;font-weight:700;color:#0A1628">'+esc(e.cliente_nombre)+'</div>'+
        '<div style="font-size:12px;color:#5C7089;margin-bottom:6px">'+esc(e.grupo)+' · '+esc([e.contacto,e.telefono].filter(Boolean).join(' · ')||'Sin contacto en catálogo')+'</div>'+
        (e.telefono?'<a href="tel:'+esc(e.telefono)+'" style="font-size:12px;font-weight:700;color:#147EFB">Llamar</a> · <a target="_blank" href="https://wa.me/52'+esc(String(e.telefono).replace(/\D/g,'').slice(-10))+'" style="font-size:12px;font-weight:700;color:#16A34A">WhatsApp</a>':'')+
        lb('Resultado')+'<select id="enc-est" style="width:100%;padding:8px;border:1px solid #E2E8F0;border-radius:8px;font-size:13px">'+Object.keys(ENC_EST).map(function(k){ return '<option value="'+k+'"'+(e.estatus===k?' selected':'')+'>'+ENC_EST[k][0]+'</option>'; }).join('')+'</select>'+
        lb('¿Cómo calificaría la atención del vendedor?')+sel('enc-at',e.calif_atencion)+
        lb('¿Le entregaron o atendieron a tiempo?')+sel('enc-ti',e.calif_tiempo)+
        lb('¿Cómo calificaría la calidad del producto o servicio?')+sel('enc-ca',e.calif_calidad)+
        lb('¿Nos recomendaría?')+'<select id="enc-rec" style="width:100%;padding:8px;border:1px solid #E2E8F0;border-radius:8px;font-size:13px"><option value="">—</option><option value="si"'+(e.recomendaria===true?' selected':'')+'>Sí</option><option value="no"'+(e.recomendaria===false?' selected':'')+'>No</option></select>'+
        lb('Comentarios del cliente')+'<textarea id="enc-com" rows="3" style="width:100%;padding:8px;border:1px solid #E2E8F0;border-radius:8px;font-size:13px;box-sizing:border-box;font-family:inherit">'+esc(e.comentarios||'')+'</textarea>'+
        '<div style="display:flex;gap:8px;margin-top:14px">'+
          '<button onclick="window.__cbEncBorrar(\''+e.id+'\')" style="padding:9px 12px;border-radius:8px;border:1px solid #FECACA;background:#fff;color:#B91C1C;font-size:12px;font-weight:700;cursor:pointer">Quitar de la lista</button>'+
          '<button onclick="window.__cbEncCerrar()" style="margin-left:auto;padding:9px 14px;border-radius:8px;border:1px solid #E2E8F0;background:#fff;font-size:12px;cursor:pointer">Cancelar</button>'+
          '<button onclick="window.__cbEncGuardar(\''+e.id+'\')" style="padding:9px 16px;border-radius:8px;border:none;background:#0A1628;color:#fff;font-size:12px;font-weight:700;cursor:pointer">Guardar</button>'+
        '</div></div></div>';
  }
  window.__cbEncGuardar = function(id){
    var e = encLista.find(function(x){ return x.id===id; }) || {};
    var v = function(k){ var el=document.getElementById(k); return el? el.value : ''; };
    var est = v('enc-est');
    var num = function(k){ var n=Number(v(k)); return n||null; };
    if(est==='realizada' && (!num('enc-at')||!num('enc-ti')||!num('enc-ca'))){ alert('Para marcarla como realizada califica las tres preguntas.'); return; }
    var upd = { estatus: est, calif_atencion: num('enc-at'), calif_tiempo: num('enc-ti'), calif_calidad: num('enc-ca'),
      recomendaria: v('enc-rec')==='si'?true:v('enc-rec')==='no'?false:null, comentarios: v('enc-com').trim()||null,
      intentos: (e.intentos||0) + (est==='no_contesto'?1:0),
      realizada_por: est==='realizada'? encYo() : e.realizada_por||null, realizada_en: est==='realizada'? (e.realizada_en||new Date().toISOString()) : null };
    encSb().then(function(c){ return c.from('ventas_encuestas').update(upd).eq('id', id); })
      .then(function(r){ if(r.error) throw r.error; encAbierta=null; return encCargar(); })
      .catch(function(err){ alert('No se pudo guardar: '+(err.message||err)); });
  };
  window.__cbEncBorrar = function(id){
    if(!confirm('¿Quitar este cliente de la lista del mes?')) return;
    encSb().then(function(c){ return c.from('ventas_encuestas').delete().eq('id', id); })
      .then(function(r){ if(r.error) throw r.error; encAbierta=null; return encCargar(); })
      .catch(function(err){ alert('No se pudo quitar: '+(err.message||err)); });
  };
  window.__cbEncExcel = function(){
    var filas = encLista.map(function(e){ return { Mes:e.mes, Grupo:e.grupo, Cliente:e.cliente_nombre, Contacto:e.contacto||'', Telefono:e.telefono||'', Resultado:(ENC_EST[e.estatus]||[e.estatus])[0], Atencion:e.calif_atencion||'', Tiempo:e.calif_tiempo||'', Calidad:e.calif_calidad||'', Recomendaria:e.recomendaria===true?'Sí':e.recomendaria===false?'No':'', Comentarios:e.comentarios||'', 'Hecha por':e.realizada_por||'', Fecha:e.realizada_en?String(e.realizada_en).slice(0,10):'' }; });
    if(!filas.length){ alert('No hay encuestas en este mes.'); return; }
    if(window.XLSX){ var ws=XLSX.utils.json_to_sheet(filas), wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Encuestas'); XLSX.writeFile(wb,'Encuesta_postventa_'+encMes+'.xlsx'); return; }
    var cols=Object.keys(filas[0]); var csv=[cols.join(',')].concat(filas.map(function(r){ return cols.map(function(c){ return '"'+String(r[c]).replace(/"/g,'""')+'"'; }).join(','); })).join('\n');
    var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'})); a.download='Encuesta_postventa_'+encMes+'.csv'; a.click();
  };

  function vistaBtn(id, label){
    var activo = vistaActual===id;
    return '<button onclick="window.__cbSetVista(\''+id+'\')" style="padding:9px 16px;border-radius:9px;border:1px solid '+(activo?'#0A1628':'#E2E8F0')+';background:'+(activo?'#0A1628':'#fff')+';color:'+(activo?'#fff':'#5C7089')+';font-size:12px;font-weight:700;cursor:pointer">'+label+'</button>';
  }
  window.__cbSetVista = function(v){ vistaActual = v; render(); };

  function tabBtn(id, label){
    var activo = tabActual===id;
    return '<button onclick="window.__cbSetTab(\''+id+'\')" style="padding:7px 15px;border-radius:20px;border:none;background:'+(activo?'#0A1628':'#fff')+';color:'+(activo?'#fff':'#5C7089')+';font-size:12px;font-weight:700;cursor:pointer;box-shadow:'+(activo?'0 1px 3px rgba(10,22,40,.15)':'none')+'">'+label+'</button>';
  }

  function renderTabla(lista){
    var filas = lista.map(function(c){
      var dv = diasVencido(c.fechaVencimiento);
      var sem = semaforo(dv);
      var sld = saldo(c);
      return '<tr style="border-top:1px solid #F1F5F9;cursor:pointer" onclick="window.__cbAbrirDetalle(\''+c.id+'\')">'+
        '<td style="padding:10px 8px"><p style="font-size:13px;font-weight:700;color:#0A1628;margin:0">'+esc(c.clienteNombre||'—')+'</p></td>'+
        '<td style="padding:10px 8px;font-size:12.5px;color:#334155">'+esc(c.concepto||'—')+'</td>'+
        '<td style="padding:10px 8px;font-size:12.5px;color:#334155;text-align:right">'+fmtMoney(c.monto)+'</td>'+
        '<td style="padding:10px 8px;font-size:12.5px;font-weight:700;color:#0A1628;text-align:right">'+fmtMoney(sld)+'</td>'+
        '<td style="padding:10px 8px;font-size:12.5px;color:#334155">'+fmtFecha(c.fechaVencimiento)+'</td>'+
        '<td style="padding:10px 8px"><span style="display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;color:'+sem.color+';background:'+sem.bg+'">'+sem.label+'</span></td>'+
        '<td style="padding:10px 8px;font-size:11.5px;color:#94A3B8;text-transform:capitalize">'+esc(c.estado||'—')+'</td>'+
      '</tr>';
    }).join('');
    return '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse">'+
      '<thead><tr style="text-align:left"><th style="padding:8px;font-size:11px;color:#94A3B8">Cliente</th><th style="padding:8px;font-size:11px;color:#94A3B8">Concepto / Factura</th><th style="padding:8px;font-size:11px;color:#94A3B8;text-align:right">Monto</th><th style="padding:8px;font-size:11px;color:#94A3B8;text-align:right">Saldo</th><th style="padding:8px;font-size:11px;color:#94A3B8">Vencimiento</th><th style="padding:8px;font-size:11px;color:#94A3B8">Antigüedad</th><th style="padding:8px;font-size:11px;color:#94A3B8">Estado</th></tr></thead>'+
      '<tbody>'+filas+'</tbody></table></div>';
  }

  function calcularCobradoMes(mesActual){
    // Suma los pagos del mes en curso entre todas las cuentas activas/pagadas.
    // Se hace en segundo plano y solo actualiza el KPI si el nodo sigue en el DOM.
    cargarFirestore().then(function(fs){
      var promesas = cuentas.map(function(c){
        return fs.getDocs(fs.collection(window.db,'cuentas_por_cobrar',c.id,'pagos')).then(function(snap){
          return snap.docs.reduce(function(s,d){
            var p = d.data();
            return s + ((p.fecha||'').slice(0,7)===mesActual ? Number(p.monto||0) : 0);
          },0);
        }).catch(function(){ return 0; });
      });
      Promise.all(promesas).then(function(vals){
        var total = vals.reduce(function(a,b){ return a+b; },0);
        var el = document.getElementById('cb-kpi-cobrado-mes');
        if(el) el.textContent = fmtMoney(total);
      });
    });
  }

  // ── Modal: nueva cuenta ──
  window.__cbAbrirNuevaCuenta = function(){
    var opciones = clientes.map(function(c){ return '<option value="'+esc(c.id)+'">'+esc(clienteNombre(c))+'</option>'; }).join('');
    var html =
      '<div id="cb-modal-nueva" style="position:fixed;inset:0;background:rgba(10,22,40,.45);display:flex;align-items:center;justify-content:center;z-index:4000" onclick="if(event.target===this) this.remove()">'+
        '<div style="background:#fff;border-radius:14px;max-width:460px;width:100%;padding:22px" onclick="event.stopPropagation()">'+
          '<h3 style="font-size:16px;font-weight:700;margin:0 0 16px;color:#0A1628">Nueva cuenta por cobrar</h3>'+
          '<label style="font-size:11.5px;font-weight:700;color:#5C7089">Cliente</label>'+
          '<select id="cb-nc-cliente" style="width:100%;padding:9px;border:1px solid #E2E8F0;border-radius:8px;font-size:12.5px;margin:4px 0 12px"><option value="">Elegir cliente…</option>'+opciones+'</select>'+
          '<label style="font-size:11.5px;font-weight:700;color:#5C7089">Concepto / Factura</label>'+
          '<input id="cb-nc-concepto" style="width:100%;padding:9px;border:1px solid #E2E8F0;border-radius:8px;font-size:12.5px;margin:4px 0 12px" placeholder="Ej. Factura F-1832">'+
          '<label style="font-size:11.5px;font-weight:700;color:#5C7089">Monto</label>'+
          '<input id="cb-nc-monto" type="number" step="0.01" style="width:100%;padding:9px;border:1px solid #E2E8F0;border-radius:8px;font-size:12.5px;margin:4px 0 12px" placeholder="0.00">'+
          '<label style="font-size:11.5px;font-weight:700;color:#5C7089">Fecha de vencimiento</label>'+
          '<input id="cb-nc-vencimiento" type="date" style="width:100%;padding:9px;border:1px solid #E2E8F0;border-radius:8px;font-size:12.5px;margin:4px 0 18px">'+
          '<div style="display:flex;gap:10px">'+
            '<button onclick="document.getElementById(\'cb-modal-nueva\').remove()" style="flex:1;padding:10px;background:#F1F5F9;color:#0A1628;border:none;border-radius:9px;font-weight:700;cursor:pointer">Cancelar</button>'+
            '<button onclick="window.__cbGuardarNuevaCuenta()" style="flex:1;padding:10px;background:#0A1628;color:#fff;border:none;border-radius:9px;font-weight:700;cursor:pointer">Guardar</button>'+
          '</div>'+
        '</div>'+
      '</div>';
    document.body.insertAdjacentHTML('beforeend', html);
  };

  window.__cbGuardarNuevaCuenta = function(){
    var clienteId = document.getElementById('cb-nc-cliente').value;
    var concepto = document.getElementById('cb-nc-concepto').value.trim();
    var monto = Number(document.getElementById('cb-nc-monto').value);
    var vencimiento = document.getElementById('cb-nc-vencimiento').value;
    if(!clienteId || !concepto || !monto || !vencimiento){ toast('Completa todos los campos'); return; }
    var cliente = clientes.find(function(c){ return c.id===clienteId; });
    guardarCuenta({
      clienteId: clienteId,
      clienteNombre: cliente ? clienteNombre(cliente) : '—',
      concepto: concepto,
      monto: monto,
      fechaVencimiento: vencimiento
    }).then(function(){
      var m = document.getElementById('cb-modal-nueva'); if(m) m.remove();
      toast('Cuenta creada');
      cargarCuentas();
    }).catch(function(e){ toast('Error: '+e.message); });
  };

  // ── Filtros / tabs ──
  window.__cbSetTab = function(t){ tabActual = t; render(); };
  window.__cbSetFiltroTexto = function(v){ filtroTexto = v; render(); var el=document.getElementById('cb-filtro-texto'); if(el){ el.focus(); el.selectionStart=el.selectionEnd=el.value.length; } };
  window.__cbSetFiltroAntiguedad = function(v){ filtroAntiguedad = v; render(); };

  // ── Detalle de cuenta (expediente: seguimiento + pagos) ──
  window.__cbAbrirDetalle = function(id){ detalleId = id; render(); };
  window.__cbCerrarDetalle = function(){ detalleId = null; render(); };

  function renderDetalle(){
    var c = cuentas.find(function(x){ return x.id===detalleId; });
    if(!c) return '';
    var sld = saldo(c);
    var dv = diasVencido(c.fechaVencimiento);
    var sem = semaforo(dv);
    return '<div style="position:fixed;inset:0;background:rgba(10,22,40,.45);display:flex;align-items:center;justify-content:center;z-index:4000" onclick="if(event.target===this) window.__cbCerrarDetalle()">'+
      '<div style="background:#fff;border-radius:14px;max-width:640px;width:100%;max-height:88vh;overflow-y:auto;padding:22px" onclick="event.stopPropagation()">'+
        '<div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px">'+
          '<div><p style="font-size:16px;font-weight:700;margin:0;color:#0A1628">'+esc(c.clienteNombre)+'</p>'+
          '<p style="font-size:12.5px;color:#5C7089;margin:2px 0 0">'+esc(c.concepto)+'</p></div>'+
          '<button onclick="window.__cbCerrarDetalle()" style="border:none;background:none;font-size:18px;color:#94A3B8;cursor:pointer">✕</button>'+
        '</div>'+
        '<div style="display:flex;gap:16px;margin:14px 0 18px;flex-wrap:wrap">'+
          '<div><p style="font-size:11px;color:#94A3B8;margin:0">Monto</p><p style="font-size:15px;font-weight:700;margin:2px 0 0;color:#0A1628">'+fmtMoney(c.monto)+'</p></div>'+
          '<div><p style="font-size:11px;color:#94A3B8;margin:0">Saldo pendiente</p><p style="font-size:15px;font-weight:700;margin:2px 0 0;color:'+(sld>0?'#DC2626':'#16A34A')+'">'+fmtMoney(sld)+'</p></div>'+
          '<div><p style="font-size:11px;color:#94A3B8;margin:0">Vencimiento</p><p style="font-size:13px;font-weight:700;margin:2px 0 0;color:#0A1628">'+fmtFecha(c.fechaVencimiento)+'</p></div>'+
          '<div><span style="display:inline-block;margin-top:14px;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:700;color:'+sem.color+';background:'+sem.bg+'">'+sem.label+'</span></div>'+
        '</div>'+
        (c.estado!=='pagada' && c.estado!=='incobrable' ?
          '<div style="display:flex;gap:8px;margin-bottom:18px">'+
            '<button onclick="window.__cbAbrirRegistrarPago(\''+c.id+'\')" style="flex:1;padding:9px;background:#0A1628;color:#fff;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer">Registrar pago</button>'+
            '<button onclick="window.__cbAbrirAgregarNota(\''+c.id+'\')" style="flex:1;padding:9px;background:#F1F5F9;color:#0A1628;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer">+ Nota de seguimiento</button>'+
            '<button onclick="window.__cbMarcarIncobrable(\''+c.id+'\')" style="padding:9px 14px;background:#FEE2E2;color:#DC2626;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer">Incobrable</button>'+
          '</div>' : ''
        )+
        '<h4 style="font-size:12.5px;font-weight:700;color:#0A1628;margin:0 0 8px">Seguimiento</h4>'+
        '<div id="cb-seg-list" style="margin-bottom:18px;font-size:12px;color:#94A3B8">Cargando…</div>'+
        '<h4 style="font-size:12.5px;font-weight:700;color:#0A1628;margin:0 0 8px">Pagos</h4>'+
        '<div id="cb-pagos-list" style="font-size:12px;color:#94A3B8">Cargando…</div>'+
        '<h4 style="font-size:12.5px;font-weight:700;color:#0A1628;margin:18px 0 8px">Historial de pedidos de Almacén</h4>'+
        '<div id="cb-pedidos-list" style="font-size:12px;color:#94A3B8">Cargando…</div>'+
      '</div>'+
    '</div>';
  }

  // Nota: el detalle se pinta como HTML estático en render(); las listas de
  // seguimiento/pagos/pedidos se rellenan aparte porque requieren lecturas
  // async — render() llama a esta función justo después de montar el HTML.
  window.__cbCargarDetalleAsync = function(id){
    var cuenta = cuentas.find(function(x){ return x.id===id; });
    Promise.all([cargarSeguimiento(id), cargarPagos(id), cargarPedidosAlmacen(cuenta && cuenta.clienteNombre)]).then(function(r){
      var seg = r[0], pagos = r[1], pedidos = r[2];
      var segList = document.getElementById('cb-seg-list');
      if(segList){
        segList.innerHTML = seg.length ? seg.map(function(s){
          return '<div style="padding:8px 0;border-top:1px solid #F1F5F9"><p style="font-size:12.5px;color:#334155;margin:0">'+esc(s.nota)+'</p>'+
            '<p style="font-size:10.5px;color:#94A3B8;margin:2px 0 0">'+fmtFechaHora(s.fecha)+(s.proximoContacto?' · Próximo contacto: '+fmtFecha(s.proximoContacto):'')+'</p></div>';
        }).join('') : '<p style="font-size:12px;color:#94A3B8">Sin notas todavía.</p>';
      }
      var pagList = document.getElementById('cb-pagos-list');
      if(pagList){
        pagList.innerHTML = pagos.length ? pagos.map(function(p){
          return '<div style="padding:8px 0;border-top:1px solid #F1F5F9;display:flex;justify-content:space-between"><span style="font-size:12.5px;color:#334155">'+fmtFechaHora(p.fecha)+' · '+esc(p.formaPago)+'</span><span style="font-size:12.5px;font-weight:700;color:#16A34A">'+fmtMoney(p.monto)+'</span></div>';
        }).join('') : '<p style="font-size:12px;color:#94A3B8">Sin pagos registrados.</p>';
      }
      var pedList = document.getElementById('cb-pedidos-list');
      if(pedList){
        if(!pedidos.length){
          pedList.innerHTML = '<p style="font-size:12px;color:#94A3B8">Sin pedidos de Almacén encontrados para este cliente.</p>';
        } else {
          pedList.innerHTML = '<div class="cb-pedidos-grid">'+pedidos.map(renderPedidoRow).join('')+'</div>';
          if(_pedidoAbierto) renderDetallePedido('cb-evid-'+_pedidoAbierto, _pedidoAbierto);
          var idsSinResumen = pedidos.map(function(p){return p.id;}).filter(function(pid){ return !_resumenGlobal[pid]; });
          if (idsSinResumen.length){
            window.tcSbResumenEvidenciasDocs(idsSinResumen).then(function(r){
              idsSinResumen.forEach(function(pid){
                var ev = r.evidencias[pid] || {};
                _resumenGlobal[pid] = { salida: !!(ev.salida||ev.general), remision: !!ev.remision, documentos: (r.documentos[pid]||0)>0 };
              });
              var elActual = document.getElementById('cb-pedidos-list');
              if (elActual) elActual.innerHTML = '<div class="cb-pedidos-grid">'+pedidos.map(renderPedidoRow).join('')+'</div>';
            }).catch(function(){});
          }
        }
      }
    });
  };

  function renderPedidoRow(p){
    var abierto = _pedidoAbierto===p.id;
    return renderPedidoCard(p, {
      abierto: abierto,
      mostrarCliente: false,
      resumen: _resumenGlobal[p.id],
      onToggle: "window.__cbToggleEvidencias('"+p.id+"')",
      detalleId: 'cb-evid-'+p.id
    });
  }

  window.__cbToggleEvidencias = function(pedidoId){
    if (_pedidoAbierto && _pedidoAbierto !== pedidoId) detenerEscuchaDetalle(_pedidoAbierto);
    var cerrando = _pedidoAbierto===pedidoId;
    _pedidoAbierto = cerrando ? null : pedidoId;
    if (cerrando) detenerEscuchaDetalle(pedidoId);
    if (detalleId) window.__cbCargarDetalleAsync(detalleId);
  };

  function subseccion(titulo, html){
    return '<div style="margin-bottom:14px"><div style="background:#EEF2F7;border-radius:6px;padding:4px 9px;margin-bottom:8px;display:inline-block;"><p style="font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:#475569;margin:0;">'+titulo+'</p></div><div>'+html+'</div></div>';
  }

  // ── Estilo compartido de "chip" (etiqueta con fondo) para estados/badges ──
  function chip(texto, bg, color){
    return '<span style="display:inline-flex;align-items:center;font-size:10.5px;font-weight:700;color:'+color+';background:'+bg+';padding:3px 9px;border-radius:20px;white-space:nowrap">'+texto+'</span>';
  }

  function chipMini(etiqueta, presente){
    if (presente) return '<span style="display:inline-flex;align-items:center;gap:3px;background:rgba(22,163,74,.1);border:1px solid rgba(22,163,74,.3);border-radius:6px;padding:2px 7px;font-size:9.5px;font-weight:700;color:#16A34A;white-space:nowrap;">✅ '+etiqueta+'</span>';
    return '<span style="display:inline-flex;align-items:center;gap:3px;background:#EEF2F7;border:1px dashed #CBD5E1;border-radius:6px;padding:2px 7px;font-size:9.5px;font-weight:700;color:#94A3B8;white-space:nowrap;">— '+etiqueta+'</span>';
  }

  // ── Tarjeta profesional de un pedido: marco completo, acento de color por
  //    estado, chips en vez de texto plano, con fondo gris muy claro (no
  //    blanco puro) para que se distinga del fondo de la página. ──
  function renderPedidoCard(p, opts){
    opts = opts || {};
    var fecha = p.createdAt ? new Date(p.createdAt) : null; // ya es número (ms) desde Supabase, no {seconds:...} de Firestore
    var abierto = opts.abierto;
    var acento = p.remisionado ? '#16A34A' : (p.estado==='cancelado' ? '#DC2626' : '#F59E0B');
    var remisionChip = p.remisionado
      ? chip('✓ Remisionado', '#DCFCE7', '#16A34A')
      : chip('Sin remisionar', '#F1F5F9', '#64748B');
    var clienteTxt = opts.mostrarCliente && p.cliente ? ' <span style="font-weight:400;color:#5C7089">· '+esc(p.cliente)+'</span>' : '';
    var res = opts.resumen || {};
    var chipsRapidos = '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;">'
      + chipMini('Salida', !!(res.salida))
      + chipMini('Remisión', !!(res.remision))
      + chipMini('Doc.', !!(res.documentos))
      + chipMini('PDF', !!p.tienePdfOriginal)
      + '</div>';
    return '<div style="background:#F8FAFC;border:1px solid #E2E8F0;border-left:5px solid '+acento+';border-radius:12px;padding:14px 16px;margin-bottom:0;transition:box-shadow .15s,background .15s" onmouseenter="this.style.boxShadow=\'0 3px 12px rgba(10,22,40,.1)\';this.style.background=\'#fff\'" onmouseleave="this.style.boxShadow=\'none\';this.style.background=\'#F8FAFC\'">'+
      '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;cursor:pointer" onclick="'+esc(opts.onToggle)+'">'+
        '<div style="min-width:0">'+
          '<p style="font-size:13.5px;font-weight:700;color:#0A1628;margin:0">'+esc(p.folio||p.id)+clienteTxt+'</p>'+
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px">'+
            '<span style="font-size:10.5px;color:#94A3B8">'+(fecha?fecha.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'}):'—')+'</span>'+
            chip(esc(p.estado||'—'), '#EFF6FF', '#1473E6')+
            remisionChip+
          '</div>'+
          (p.remisionado && p.remisionAspelFolio ? '<p style="font-size:10.5px;color:#94A3B8;margin:3px 0 0">Remisión Aspel: <b style="color:#334155">'+esc(p.remisionAspelFolio)+'</b>'+(p.remisionAspelFecha?(' · '+fmtFecha(p.remisionAspelFecha)):'')+'</p>' : '')+
          chipsRapidos+
        '</div>'+
        '<span style="flex-shrink:0;font-size:11px;font-weight:700;color:#1473E6;white-space:nowrap;display:flex;align-items:center;gap:4px">'+(abierto?'Ocultar':'Ver detalle')+
          '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="transform:rotate('+(abierto?'180':'0')+'deg);transition:transform .15s"><polyline points="6 9 12 15 18 9"/></svg></span>'+
      '</div>'+
      '<div id="'+esc(opts.detalleId)+'" style="margin-top:'+(abierto?'12':'0')+'px;'+(abierto?'':'display:none')+';border-top:'+(abierto?'1px solid #E2E8F0;padding-top:12px':'none')+'">'+(abierto?'<p style="font-size:11px;color:#94A3B8">Cargando…</p>':'')+'</div>'+
    '</div>';
  }

  // ── Abrir imagen/documento en ventana flotante de vista previa ──
  // (mismo truco que ya usa el PDF: abrir la ventana en blanco y escribir el
  // contenido con document.write — Chrome bloquea la navegación directa de
  // una pestaña a una URL data:, por eso el clic no hacía nada antes).
  window.__cbAbrirArchivo = function(url, tipo){
    if(!url){ toast('Este archivo no tiene contenido para mostrar'); return; }
    var w = window.open('', '_blank');
    if(!w){ toast('El navegador bloqueó la ventana de vista previa'); return; }
    var esImagen = tipo==='imagen' || /^data:image\//.test(url) || /\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(url);
    if(esImagen){
      w.document.write('<body style="margin:0;background:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh;"><img src="'+url+'" style="max-width:100%;max-height:100vh;"></body>');
    } else {
      w.document.write('<iframe src="'+url+'" style="border:none;width:100%;height:100%;"></iframe>');
    }
    w.document.close();
  };

  var _detalleListeners = {}; // pedidoId -> {hist, docs, evid} funciones para dejar de escuchar

  function buscarPedidoPorId(id){
    var enTodos = (pedidosTodos||[]).find(function(x){ return x.id===id; });
    if (enTodos) return enTodos;
    for (var k in _pedidosCache){
      var hit = (_pedidosCache[k]||[]).find(function(x){ return x.id===id; });
      if (hit) return hit;
    }
    return null;
  }

  function detenerEscuchaDetalle(pedidoId){
    var l = _detalleListeners[pedidoId];
    if (!l) return;
    if (l.hist) l.hist();
    if (l.docs) l.docs();
    if (l.evid) l.evid();
    delete _detalleListeners[pedidoId];
  }

  function renderDetallePedido(elId, pedidoId){
    var el = document.getElementById(elId);
    if(!el) return;
    if (_detalleListeners[pedidoId]) return; // ya está escuchando, no duplicar

    var estado = { hist: [], docs: [], evid: [] };

    function pintar(){
      var elActual = document.getElementById(elId);
      if (!elActual) { detenerEscuchaDetalle(pedidoId); return; } // el panel ya se cerró

      var hist = estado.hist, docs = estado.docs, evid = estado.evid;
      var p = buscarPedidoPorId(pedidoId);

      var remisionHtml = p && p.remisionado
        ? '<div style="background:#DCFCE7;border:1px solid #86EFAC;border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:11.5px;color:#166534">'+
            '<b>✓ Remisionado</b>'+(p.remisionAspelFolio?(' · Folio Aspel: <b>'+esc(p.remisionAspelFolio)+'</b>'):'')+
            (p.remisionAspelFecha?(' · '+fmtFechaHora(p.remisionAspelFecha)):(p.remisionadoEn?(' · '+fmtFechaHora(p.remisionadoEn)):''))+
          '</div>'
        : '';

      var botonesHtml = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">'
        + (p && p.tienePdfOriginal ? '<button onclick="window.__cbVerPdfPedido(\''+pedidoId+'\')" style="padding:6px 12px;background:#EFF6FF;color:#1473E6;border:1px solid #BFDBFE;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer;">📄 PDF original</button>' : '')
        + (p && p.caratulaEnvio ? '<button onclick="window.__cbVerCaratula(\''+pedidoId+'\')" style="padding:6px 12px;background:#F5F0FF;color:#8B4FD6;border:1px solid #DDD6FE;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer;">📦 Carátula de envío</button>' : '')
        + '</div>';

      var histHtml = hist.length ? '<div style="border-left:2px solid #E2E8F0;padding-left:12px">'+hist.map(function(h){
        return '<div style="position:relative;padding:4px 0 10px"><span style="position:absolute;left:-16.5px;top:6px;width:8px;height:8px;border-radius:50%;background:#1473E6"></span>'+
          '<span style="font-size:11.5px;color:#334155"><b>'+esc(h.de||'—')+'</b> → <b>'+esc(h.a||'—')+'</b></span><br>'+
          '<span style="font-size:10.5px;color:#94A3B8">'+fmtFechaHora(h.ts)+(h.por?(' · '+esc(h.por)):'')+'</span></div>';
      }).join('')+'</div>' : '<p style="font-size:11px;color:#94A3B8">Sin cambios de estado registrados.</p>';

      var docsHtml = docs.length ? '<div style="display:flex;flex-direction:column;gap:6px">'+docs.map(function(d){
        var url = d.archivo||d.url||'';
        return '<div><a href="javascript:void(0)" onclick="window.__cbAbrirArchivo(\''+escAttr(url)+'\')" style="font-size:11.5px;color:#1473E6;text-decoration:none">📄 '+esc(d.nombre||'Documento')+'</a>'+
          (d.subidoEn||d.fecha?('<div style="font-size:10px;color:#94A3B8">'+fmtFechaHora(d.subidoEn||d.fecha)+(d.subidoPor?(' · '+esc(d.subidoPor)):'')+'</div>'):'')+'</div>';
      }).join('')+'</div>' : '<p style="font-size:11px;color:#94A3B8">Sin documentos adjuntos.</p>';

      function evidGrid(items){
        if (!items.length) return '<p style="font-size:11px;color:#94A3B8">Sin evidencia.</p>';
        return '<div style="display:flex;gap:10px;flex-wrap:wrap">'+items.map(function(ev){
          var cap = '<div style="font-size:9.5px;color:#94A3B8;text-align:center;margin-top:2px;max-width:64px">'+fmtFechaHora(ev.subidoEn)+(ev.subidoPor?('<br>'+esc(ev.subidoPor)):'')+'</div>';
          if(ev.tipo==='imagen' && ev.imagen){
            return '<div><img onclick="window.__cbAbrirArchivo(this.getAttribute(\'data-src\'),\'imagen\')" data-src="'+esc(ev.imagen)+'" src="'+esc(ev.imagen)+'" style="width:64px;height:64px;object-fit:cover;border-radius:8px;cursor:pointer;border:1px solid #E2E8F0;display:block">'+cap+'</div>';
          }
          return '<div><a href="javascript:void(0)" onclick="window.__cbAbrirArchivo(\''+escAttr(ev.url||'')+'\')" style="width:64px;height:64px;border-radius:8px;border:1px solid #E2E8F0;background:#F8FAFC;display:flex;flex-direction:column;align-items:center;justify-content:center;text-decoration:none;color:#334155;font-size:9px;text-align:center;padding:2px">'+
            '<span style="font-size:18px">📄</span>'+esc(ev.nombre||'Documento')+'</a>'+cap+'</div>';
        }).join('')+'</div>';
      }
      var evidSalida = evid.filter(function(ev){ return (ev.categoria||'general')!=='remision'; });
      var evidRemision = evid.filter(function(ev){ return ev.categoria==='remision'; });

      elActual.innerHTML =
        remisionHtml+
        botonesHtml+
        subseccion('Seguimiento', histHtml)+
        subseccion('Documentos adjuntos', docsHtml)+
        subseccion('Evidencia de salida de almacén', evidGrid(evidSalida))+
        subseccion('Evidencia de remisión', evidGrid(evidRemision));
    }

    el.innerHTML = '<p style="font-size:11px;color:#94A3B8">Cargando…</p>';
    _detalleListeners[pedidoId] = {
      hist: window.tcSbEscucharHistorial(pedidoId, function(list){ estado.hist=list; pintar(); }),
      docs: window.tcSbEscucharDocumentos(pedidoId, function(list){ estado.docs=list; pintar(); }),
      evid: window.tcSbEscucharEvidencias(pedidoId, function(list){ estado.evid=list; pintar(); })
    };
  }

  window.__cbVerCaratula = function(pedidoId){
    var p = buscarPedidoPorId(pedidoId);
    if (!p || !p.caratulaEnvio) return;
    var c = p.caratulaEnvio, src = typeof c==='string' ? c : (c.imagen||c.url||'');
    if (src) window.__cbAbrirArchivo(src,'imagen');
  };


  // ── Modal: registrar pago ──
  window.__cbAbrirRegistrarPago = function(cuentaId){
    var html =
      '<div id="cb-modal-pago" style="position:fixed;inset:0;background:rgba(10,22,40,.55);display:flex;align-items:center;justify-content:center;z-index:4100" onclick="if(event.target===this) this.remove()">'+
        '<div style="background:#fff;border-radius:14px;max-width:360px;width:100%;padding:20px" onclick="event.stopPropagation()">'+
          '<h3 style="font-size:15px;font-weight:700;margin:0 0 14px;color:#0A1628">Registrar pago</h3>'+
          '<label style="font-size:11.5px;font-weight:700;color:#5C7089">Monto recibido</label>'+
          '<input id="cb-pago-monto" type="number" step="0.01" style="width:100%;padding:9px;border:1px solid #E2E8F0;border-radius:8px;font-size:12.5px;margin:4px 0 12px">'+
          '<label style="font-size:11.5px;font-weight:700;color:#5C7089">Forma de pago</label>'+
          '<select id="cb-pago-forma" style="width:100%;padding:9px;border:1px solid #E2E8F0;border-radius:8px;font-size:12.5px;margin:4px 0 18px">'+
            '<option>Transferencia</option><option>Efectivo</option><option>Cheque</option><option>Depósito</option><option>Otro</option>'+
          '</select>'+
          '<div style="display:flex;gap:10px">'+
            '<button onclick="document.getElementById(\'cb-modal-pago\').remove()" style="flex:1;padding:10px;background:#F1F5F9;color:#0A1628;border:none;border-radius:9px;font-weight:700;cursor:pointer">Cancelar</button>'+
            '<button onclick="window.__cbGuardarPago(\''+cuentaId+'\')" style="flex:1;padding:10px;background:#0A1628;color:#fff;border:none;border-radius:9px;font-weight:700;cursor:pointer">Guardar</button>'+
          '</div>'+
        '</div>'+
      '</div>';
    document.body.insertAdjacentHTML('beforeend', html);
  };

  window.__cbGuardarPago = function(cuentaId){
    var monto = Number(document.getElementById('cb-pago-monto').value);
    var forma = document.getElementById('cb-pago-forma').value;
    if(!monto || monto<=0){ toast('Ingresa un monto válido'); return; }
    registrarPago(cuentaId, monto, forma).then(function(){
      var m = document.getElementById('cb-modal-pago'); if(m) m.remove();
      toast('Pago registrado');
      cargarCuentas();
    }).catch(function(e){ toast('Error: '+e.message); });
  };

  // ── Modal: nota de seguimiento ──
  window.__cbAbrirAgregarNota = function(cuentaId){
    var html =
      '<div id="cb-modal-nota" style="position:fixed;inset:0;background:rgba(10,22,40,.55);display:flex;align-items:center;justify-content:center;z-index:4100" onclick="if(event.target===this) this.remove()">'+
        '<div style="background:#fff;border-radius:14px;max-width:400px;width:100%;padding:20px" onclick="event.stopPropagation()">'+
          '<h3 style="font-size:15px;font-weight:700;margin:0 0 14px;color:#0A1628">Nota de seguimiento</h3>'+
          '<label style="font-size:11.5px;font-weight:700;color:#5C7089">Nota</label>'+
          '<textarea id="cb-nota-texto" rows="3" style="width:100%;padding:9px;border:1px solid #E2E8F0;border-radius:8px;font-size:12.5px;margin:4px 0 12px" placeholder="Ej. Se llamó, promete pagar el viernes"></textarea>'+
          '<label style="font-size:11.5px;font-weight:700;color:#5C7089">Próximo contacto (opcional)</label>'+
          '<input id="cb-nota-proximo" type="date" style="width:100%;padding:9px;border:1px solid #E2E8F0;border-radius:8px;font-size:12.5px;margin:4px 0 18px">'+
          '<div style="display:flex;gap:10px">'+
            '<button onclick="document.getElementById(\'cb-modal-nota\').remove()" style="flex:1;padding:10px;background:#F1F5F9;color:#0A1628;border:none;border-radius:9px;font-weight:700;cursor:pointer">Cancelar</button>'+
            '<button onclick="window.__cbGuardarNota(\''+cuentaId+'\')" style="flex:1;padding:10px;background:#0A1628;color:#fff;border:none;border-radius:9px;font-weight:700;cursor:pointer">Guardar</button>'+
          '</div>'+
        '</div>'+
      '</div>';
    document.body.insertAdjacentHTML('beforeend', html);
  };

  window.__cbGuardarNota = function(cuentaId){
    var nota = document.getElementById('cb-nota-texto').value.trim();
    var proximo = document.getElementById('cb-nota-proximo').value;
    if(!nota){ toast('Escribe una nota'); return; }
    agregarSeguimiento(cuentaId, nota, proximo).then(function(){
      var m = document.getElementById('cb-modal-nota'); if(m) m.remove();
      toast('Nota guardada');
      window.__cbCargarDetalleAsync(cuentaId);
    }).catch(function(e){ toast('Error: '+e.message); });
  };

  window.__cbMarcarIncobrable = function(cuentaId){
    if(!confirm('¿Marcar esta cuenta como incobrable? Dejará de contar en el total por cobrar.')) return;
    marcarIncobrable(cuentaId).then(function(){
      toast('Marcada como incobrable');
      detalleId = null;
      cargarCuentas();
    }).catch(function(e){ toast('Error: '+e.message); });
  };

  // ══════════════════════════ BOOTSTRAP ══════════════════════════
  // 21-dic-2026: pinta solo una vista (pedidos | cierres | encuestas) dentro de una pestaña de la
  // barra única de Cobranza (cobranza-cartera.js), sin el encabezado viejo de cuentas manuales.
  window.abrirCobranzaVista = function(idContenedor, vista){
    contId = idContenedor; vistaActual = vista || 'pedidos'; embebido = true;
    render();
  };
  window.abrirCobranza = function(idContenedor){
    embebido = false;
    contId = idContenedor || 'vista-cobranza-area';
    var cont = document.getElementById(contId);
    if(cont) cont.innerHTML = '<p style="padding:40px;text-align:center;color:#94A3B8">Cargando módulo de Cobranza…</p>';
    Promise.all([cargarClientes(), cargarCuentas()]);
  };

})();
