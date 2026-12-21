// ══════════════════════════════════════════════════════════════
// FLOTILLA · RENOVACIONES (21-dic-2026, pedido de Cristina Acosta)
// Lista de pólizas de seguro, tarjetas de circulación y verificaciones
// vencidas o por vencer, para que Administración saque las renovaciones.
//   · Lee los vehículos de Supabase (fl_docs → flotilla_vehiculos) sin
//     bajar los documentos escaneados (solo los campos que se ocupan).
//   · Póliza usa el mismo campo de siempre (pv). Tarjeta de circulación
//     (tcv) y verificación (vav) son campos nuevos del mismo vehículo.
//   · Se guardan con rpc/fl_doc_update (mezcla en el servidor, no pisa
//     lo demás del vehículo). Nada en Firebase.
//   · Descarga en Excel y PDF de lo pendiente.
// 21-dic-2026: separado por empresa (selector global, empresas.js). Vehículo
// sin empresa capturada = TECNOCONTROL; se cambia con el lápiz.
// Archivo independiente: no modifica flotilla.js. Pone su botón en la
// barra de Flotilla, junto a Combustible.
// ══════════════════════════════════════════════════════════════
(function(){
  'use strict';
  if(window.flAbrirRenovaciones)return;
  const NAVY='#1D2E73', RED='#E7402B';
  const TIPOS=[
    {k:'poliza',  campo:'pv',  t:'Póliza de seguro',        c:'Seguro'},
    {k:'tarjeta', campo:'tcv', t:'Tarjeta de circulación',  c:'Tarjeta'},
    {k:'verif',   campo:'vav', t:'Verificación vehicular',  c:'Verificación'}
  ];
  const POR_PAG=25;
  const EMP=()=>window.tcEmpresa||{actual:()=>'',coincide:()=>true,chip:n=>esc(n||'TECNOCONTROL'),nombre:v=>v||'TECNOCONTROL',opcionesHTML:()=>''};
  const st={veh:null,err:null,tab:'pend',tipo:'',plaza:'',q:'',dias:60,orden:'urg',pag:1};

  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const hoyYmd=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
  const fecha=v=>{const s=String(v||'').slice(0,10);return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:null;};
  const dias=v=>{const f=fecha(v);if(!f)return null;return Math.round((new Date(f+'T12:00:00')-new Date(hoyYmd()+'T12:00:00'))/864e5);};
  const fTxt=v=>{const f=fecha(v);if(!f)return '—';return new Date(f+'T12:00:00').toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'});};
  const ecoNum=e=>{const n=parseInt(String(e||'').replace(/\D/g,''),10);return isNaN(n)?1e9:n;};
  const svg=(d,s)=>'<svg width="'+(s||15)+'" height="'+(s||15)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
  const IC={
    doc:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 13h6M9 17h6',
    xls:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13l4 5M12 13l-4 5',
    pdf:'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
    edit:'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
    x:'M18 6L6 18M6 6l12 12',
    rec:'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15'
  };

  function nombreResp(v){
    if(v.responsableNombre&&!String(v.responsableNombre).includes('@'))return v.responsableNombre;
    if(v.responsable&&v.responsable!=='—'){
      try{if(typeof flNombrePorCorreo==='function')return flNombrePorCorreo(v.responsable)||v.responsable;}catch(e){}
      return String(v.responsable).split('@')[0];
    }
    return 'Sin asignar';
  }
  function puedeEditar(){
    try{if(typeof flEsSuper==='function'&&flEsSuper())return true;}catch(e){}
    try{if(typeof hAdm==='function'&&hAdm())return true;}catch(e){}
    return false;
  }

  function css(){
    if(document.getElementById('frn-css'))return;
    const s=document.createElement('style');s.id='frn-css';s.textContent=`
.frn{font-family:inherit;color:#0A1628;background:#fff;border-radius:16px;max-width:1180px;width:100%;display:flex;flex-direction:column;max-height:calc(100vh - 32px);overflow:hidden}
.frn-hd{display:flex;align-items:center;gap:14px;padding:18px 22px;border-bottom:1px solid #E2E8F0}
.frn-av{width:44px;height:44px;border-radius:12px;background:${NAVY};color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.frn-t{font-size:17px;font-weight:900}.frn-s{font-size:12px;color:#64748B;margin-top:2px}
.frn-x{margin-left:auto;width:32px;height:32px;border:0;background:#F1F5F9;border-radius:9px;cursor:pointer;color:#475569;display:flex;align-items:center;justify-content:center}
.frn-body{padding:16px 22px;overflow:auto;flex:1}
.frn-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}
.frn-kpi{border:1px solid #E2E8F0;border-radius:12px;padding:11px 13px;background:#fff;text-align:left;font-family:inherit;cursor:pointer}
.frn-kpi:hover{border-color:#94A3B8}
.frn-kpi small{display:block;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#94A3B8}
.frn-kpi b{display:block;font-size:20px;font-weight:900;margin:3px 0 1px}.frn-kpi span{font-size:11px;color:#64748B}
.frn-tabs{display:flex;gap:4px;border-bottom:1px solid #E2E8F0;margin-bottom:12px;overflow-x:auto}
.frn-tab{background:none;border:0;border-bottom:2px solid transparent;padding:9px 12px;font-weight:700;font-size:12.5px;font-family:inherit;color:#64748B;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:6px}
.frn-tab.on{color:${NAVY};border-bottom-color:${RED}}.frn-tab em{font-style:normal;font-size:10.5px;font-weight:800;background:#F1F5F9;color:#475569;border-radius:100px;padding:1px 7px}
.frn-tab.on em{background:${NAVY};color:#fff}
.frn-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.frn-in,.frn-se{height:34px;border:1.5px solid #E2E8F0;border-radius:9px;padding:0 10px;font-size:13px;font-family:inherit;background:#fff}
.frn-in{min-width:230px}
.frn-b{height:34px;border:1.5px solid #E2E8F0;background:#fff;border-radius:9px;padding:0 12px;font-weight:700;font-size:12px;font-family:inherit;color:#334155;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.frn-b:hover{background:#F8FAFD}.frn-b.pri{background:${NAVY};border-color:${NAVY};color:#fff}
.frn-b:disabled{opacity:.5;cursor:not-allowed}
.frn-tw{border:1px solid #E2E8F0;border-radius:12px;overflow:auto}
.frn-tb{width:100%;border-collapse:collapse;font-size:12.5px}
.frn-tb th{position:sticky;top:0;background:#F8FAFD;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#64748B;text-align:left;padding:9px 10px;border-bottom:1px solid #E2E8F0;white-space:nowrap}
.frn-tb td{padding:9px 10px;border-bottom:1px solid #F1F5F9;vertical-align:middle}.frn-tb tr:hover td{background:#FAFBFF}
.frn-tb small{display:block;font-size:11px;color:#94A3B8;margin-top:1px}
.frn-bd{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;border-radius:100px;padding:3px 9px;white-space:nowrap}.frn-bd i{width:6px;height:6px;border-radius:50%}
.frn-ib{width:30px;height:30px;border-radius:8px;border:1.5px solid #E2E8F0;background:#fff;color:#475569;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.frn-ib:hover{border-color:${NAVY};color:${NAVY}}
.frn-empty{text-align:center;padding:38px 16px;color:#94A3B8;font-size:13px}.frn-empty b{display:block;color:#475569;font-size:14px;margin-bottom:4px}
.frn-sk{height:42px;border-radius:8px;margin-bottom:6px;background:linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 37%,#F1F5F9 63%);background-size:400% 100%;animation:frnSk 1.3s ease infinite}
@keyframes frnSk{0%{background-position:100% 50%}100%{background-position:0 50%}}
.frn-pg{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;color:#64748B}
.frn-note{font-size:11.5px;color:#475569;background:#F8FAFD;border:1px solid #E2E8F0;border-radius:10px;padding:9px 12px;margin-bottom:12px}
.frn-lb{display:block;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#64748B;margin:10px 0 4px}
.frn-fi{width:100%;box-sizing:border-box;border:1.5px solid #E2E8F0;border-radius:9px;padding:9px 11px;font-size:13px;font-family:inherit}
@media(max-width:760px){.frn-kpis{grid-template-columns:1fr 1fr}.frn-in{min-width:0;flex:1}}
`;
    document.head.appendChild(s);
  }

  // ── Datos ──
  async function cargar(){
    const c=await window.tcSb();
    let out=[],from=0;
    while(true){
      const r=await c.from('fl_docs')
        .select('ref,eco:datos->>eco,unidad:datos->>unidad,placas:datos->>placas,plaza:datos->>plaza,status:datos->>status,responsable:datos->>responsable,responsableNombre:datos->>responsableNombre,pol:datos->>pol,pv:datos->>pv,tcv:datos->>tcv,vav:datos->>vav,empresa:datos->>empresa')
        .eq('col','flotilla_vehiculos').range(from,from+999);
      if(r.error)throw r.error;
      out=out.concat(r.data||[]);
      if(!r.data||r.data.length<1000)break;from+=1000;
    }
    st.veh=out.filter(v=>v.status!=='baja'&&v.eco);
    st.err=null;
  }

  // Una fila por vehículo y documento
  function filas(){
    const L=[];
    (st.veh||[]).filter(v=>EMP().coincide(v.empresa)).forEach(v=>TIPOS.forEach(t=>{
      const f=fecha(v[t.campo]);
      L.push({v,t,f,d:f?dias(f):null});
    }));
    return L;
  }
  function estado(r){
    if(r.d===null)return{k:'sin',t:'Sin fecha',c:'#64748B',bg:'#F1F5F9'};
    if(r.d<0)return{k:'venc',t:'Vencido hace '+Math.abs(r.d)+' d',c:'#B91C1C',bg:'#FEF2F2'};
    if(r.d<=30)return{k:'30',t:'Vence en '+r.d+' d',c:'#C2410C',bg:'#FFF7ED'};
    if(r.d<=90)return{k:'90',t:'Vence en '+r.d+' d',c:'#B45309',bg:'#FFFBEB'};
    return{k:'ok',t:'Vigente',c:'#15803D',bg:'#DCFCE7'};
  }
  const badge=e=>'<span class="frn-bd" style="color:'+e.c+';background:'+e.bg+'"><i style="background:'+e.c+'"></i>'+esc(e.t)+'</span>';

  function filtradas(){
    const q=norm(st.q);
    let L=filas().filter(r=>(!st.tipo||r.t.k===st.tipo)&&(!st.plaza||r.v.plaza===st.plaza)&&
      (!q||norm([r.v.eco,r.v.unidad,r.v.placas,r.v.plaza,nombreResp(r.v),r.v.pol].join(' ')).indexOf(q)>=0));
    if(st.tab==='pend')L=L.filter(r=>r.d!==null&&r.d<=st.dias);
    else if(st.tab==='sin')L=L.filter(r=>r.d===null);
    const porEco=(a,b)=>ecoNum(a.v.eco)-ecoNum(b.v.eco)||String(a.v.eco).localeCompare(String(b.v.eco))||a.t.k.localeCompare(b.t.k);
    L.sort(st.orden==='urg'&&st.tab!=='sin'?((a,b)=>(a.d===null?1e9:a.d)-(b.d===null?1e9:b.d)||porEco(a,b)):porEco);
    return L;
  }

  // ── Pintar ──
  function pintar(){
    const body=document.getElementById('frn-body');if(!body)return;
    if(st.err){body.innerHTML='<div class="frn-empty"><b>No se pudo cargar la información</b>'+esc(st.err.message||st.err)+'<br><br><button class="frn-b" id="frn-reint">'+svg(IC.rec)+'Reintentar</button></div>';body.querySelector('#frn-reint').onclick=abrirDeNuevo;return;}
    if(!st.veh){body.innerHTML='<div class="frn-sk"></div>'.repeat(8);return;}
    const all=filas();
    const venc=all.filter(r=>r.d!==null&&r.d<0), v30=all.filter(r=>r.d!==null&&r.d>=0&&r.d<=30),
          v90=all.filter(r=>r.d!==null&&r.d>30&&r.d<=90), sin=all.filter(r=>r.d===null);
    const pendN=all.filter(r=>r.d!==null&&r.d<=st.dias).length;
    const plazas=Array.from(new Set(st.veh.map(v=>v.plaza).filter(Boolean))).sort((a,b)=>a.localeCompare(b,'es'));
    const L=filtradas(), pags=Math.max(1,Math.ceil(L.length/POR_PAG));
    if(st.pag>pags)st.pag=pags;
    const ver=L.slice((st.pag-1)*POR_PAG,st.pag*POR_PAG), ed=puedeEditar(), emp=EMP().actual(), verEmp=!emp;
    const kpi=(n,tit,sub,col,tab,d)=>'<button class="frn-kpi" data-k="'+tab+'" data-d="'+(d||'')+'" title="Ver esta lista"><small>'+tit+'</small><b style="color:'+col+'">'+n+'</b><span>'+sub+'</span></button>';
    const tabs=[['pend','Por renovar',pendN],['sin','Sin fecha registrada',sin.length],['todos','Todos',all.length]];
    body.innerHTML=
      '<div class="frn-note">'+(emp?'Empresa: '+EMP().chip(emp)+' &nbsp;Cambia de empresa en el selector del menú de la izquierda. ':'Viendo <b>todas las empresas</b>. Elige una en el selector del menú de la izquierda para ver solo la suya. ')+'Aquí ves qué documentos de los vehículos ya vencieron o están por vencer, para sacar las renovaciones a tiempo. Cuando renueves uno, dale clic al lápiz y pon la <b>nueva fecha de vencimiento</b>; así deja de salir en la lista. Los vehículos dados de baja no aparecen.</div>'+
      '<div class="frn-kpis">'+
        kpi(venc.length,'Vencidos','Hay que renovar ya','#B91C1C','pend',0)+
        kpi(v30.length,'Vencen en 30 días','Empieza el trámite','#C2410C','pend',30)+
        kpi(v90.length,'Vencen en 31 a 90 días','Tenlos en el radar','#B45309','pend',90)+
        kpi(sin.length,'Sin fecha registrada','Falta capturar el vencimiento','#475569','sin')+
      '</div>'+
      '<div class="frn-tabs">'+tabs.map(t=>'<button class="frn-tab'+(st.tab===t[0]?' on':'')+'" data-tab="'+t[0]+'">'+t[1]+'<em>'+t[2]+'</em></button>').join('')+'</div>'+
      '<div class="frn-bar">'+
        '<input class="frn-in" id="frn-q" placeholder="Buscar ECO, unidad, placas, responsable…" value="'+esc(st.q)+'">'+
        '<select class="frn-se" id="frn-tipo" title="Qué documento"><option value="">Todos los documentos</option>'+TIPOS.map(t=>'<option value="'+t.k+'"'+(st.tipo===t.k?' selected':'')+'>'+t.t+'</option>').join('')+'</select>'+
        '<select class="frn-se" id="frn-plaza" title="Plaza del vehículo"><option value="">Todas las plazas</option>'+plazas.map(p=>'<option'+(st.plaza===p?' selected':'')+'>'+esc(p)+'</option>').join('')+'</select>'+
        (st.tab==='pend'?'<select class="frn-se" id="frn-dias" title="Hasta cuántos días antes de vencer">'+[[0,'Solo vencidos'],[30,'Vencidos y próximos 30 días'],[60,'Vencidos y próximos 60 días'],[90,'Vencidos y próximos 90 días']].map(o=>'<option value="'+o[0]+'"'+(st.dias===o[0]?' selected':'')+'>'+o[1]+'</option>').join('')+'</select>':'')+
        (st.tab!=='sin'?'<select class="frn-se" id="frn-orden" title="Orden de la lista"><option value="urg"'+(st.orden==='urg'?' selected':'')+'>Más urgente primero</option><option value="eco"'+(st.orden==='eco'?' selected':'')+'>Por número de ECO</option></select>':'')+
        '<span style="margin-left:auto;display:flex;gap:8px">'+
          '<button class="frn-b" id="frn-xls" title="Descargar esta lista en Excel"'+(L.length?'':' disabled')+'>'+svg(IC.xls)+'Excel</button>'+
          '<button class="frn-b pri" id="frn-pdf" title="Descargar esta lista en PDF para imprimir"'+(L.length?'':' disabled')+'>'+svg(IC.pdf)+'PDF</button>'+
        '</span>'+
      '</div>'+
      (L.length?
        '<div class="frn-tw"><table class="frn-tb"><thead><tr><th>ECO</th>'+(verEmp?'<th>Empresa</th>':'')+'<th>Vehículo</th><th>Plaza</th><th>Responsable</th><th>Documento</th><th>Vence</th><th>Estado</th>'+(ed?'<th></th>':'')+'</tr></thead><tbody>'+
        ver.map(r=>'<tr><td><b>'+esc(r.v.eco)+'</b></td>'+(verEmp?'<td>'+EMP().chip(EMP().nombre(r.v.empresa))+'</td>':'')+'<td>'+esc(r.v.unidad||'—')+'<small>'+esc(r.v.placas||'Sin placas')+'</small></td><td>'+esc(r.v.plaza||'—')+'</td><td>'+esc(nombreResp(r.v))+'</td><td>'+esc(r.t.t)+(r.t.k==='poliza'&&r.v.pol?'<small>Póliza '+esc(r.v.pol)+'</small>':'')+'</td><td>'+fTxt(r.f)+'</td><td>'+badge(estado(r))+'</td>'+
          (ed?'<td style="text-align:right"><button class="frn-ib" data-ed="'+esc(r.v.ref)+'" data-tp="'+r.t.k+'" title="Capturar la nueva fecha de vencimiento">'+svg(IC.edit,14)+'</button></td>':'')+'</tr>').join('')+
        '</tbody></table></div>'+
        '<div class="frn-pg"><span>Mostrando '+((st.pag-1)*POR_PAG+1)+'–'+Math.min(st.pag*POR_PAG,L.length)+' de '+L.length+'</span><span style="display:flex;gap:6px"><button class="frn-b" data-pg="-1"'+(st.pag<=1?' disabled':'')+'>Anterior</button><button class="frn-b" data-pg="1"'+(st.pag>=pags?' disabled':'')+'>Siguiente</button></span></div>'
      :'<div class="frn-empty"><b>'+(st.tab==='pend'?'Nada por renovar en este rango':st.tab==='sin'?'Todos los documentos tienen fecha':'Sin resultados')+'</b>'+(st.tab==='pend'?'Ningún documento vence en los próximos '+st.dias+' días con estos filtros.':'Prueba quitando filtros o cambiando la búsqueda.')+'</div>');

    const re=()=>pintar();
    body.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{st.tab=b.dataset.tab;st.pag=1;re();});
    body.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{st.tab=b.dataset.k;if(b.dataset.d!=='')st.dias=Number(b.dataset.d);st.pag=1;re();});
    const q=body.querySelector('#frn-q');q.oninput=()=>{st.q=q.value;st.pag=1;clearTimeout(q._t);q._t=setTimeout(()=>{re();const n=document.getElementById('frn-q');n.focus();n.setSelectionRange(n.value.length,n.value.length);},250);};
    body.querySelector('#frn-tipo').onchange=e=>{st.tipo=e.target.value;st.pag=1;re();};
    body.querySelector('#frn-plaza').onchange=e=>{st.plaza=e.target.value;st.pag=1;re();};
    const sd=body.querySelector('#frn-dias');if(sd)sd.onchange=e=>{st.dias=Number(e.target.value);st.pag=1;re();};
    const so=body.querySelector('#frn-orden');if(so)so.onchange=e=>{st.orden=e.target.value;re();};
    body.querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>{st.pag+=Number(b.dataset.pg);re();});
    body.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>editar(b.dataset.ed,b.dataset.tp));
    const bx=body.querySelector('#frn-xls');if(bx)bx.onclick=()=>excel(L);
    const bp=body.querySelector('#frn-pdf');if(bp)bp.onclick=()=>pdf(L);
    ponerContador();
  }

  // ── Capturar nueva fecha ──
  function editar(ref,tk){
    const v=(st.veh||[]).find(x=>x.ref===ref), t=TIPOS.find(x=>x.k===tk);if(!v||!t)return;
    const ov=document.createElement('div');
    ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.55);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML='<div style="background:#fff;border-radius:14px;max-width:420px;width:100%;padding:18px 20px;font-family:inherit">'+
      '<div style="font-size:15px;font-weight:900;color:'+NAVY+'">'+esc(t.t)+'</div>'+
      '<div style="font-size:12px;color:#64748B;margin-top:2px">ECO '+esc(v.eco)+' · '+esc(v.unidad||'—')+' · '+esc(v.placas||'Sin placas')+'</div>'+
      '<button type="button" class="frn-b" id="frn-leer" style="margin-top:12px;width:100%;justify-content:center" title="Lee la fecha y los datos directo del PDF, XML o foto del documento">Leer desde el documento (PDF, XML o foto)</button>'+
      '<label class="frn-lb">Fecha de vencimiento</label><input class="frn-fi" type="date" id="frn-f" value="'+(fecha(v[t.campo])||'')+'">'+
      (window.tcEmpresa?'<label class="frn-lb">Empresa a la que pertenece el vehículo</label><select class="frn-fi" id="frn-emp">'+EMP().opcionesHTML(EMP().nombre(v.empresa))+'</select>':'')+
      (t.k==='poliza'?'<label class="frn-lb">Número de póliza</label><input class="frn-fi" id="frn-pol" value="'+esc(v.pol||'')+'">':'')+
      '<div style="font-size:11px;color:#94A3B8;margin-top:8px">Si ya la renovaste, pon la fecha en que vence la nueva. Se actualiza en todo Flotilla.</div>'+
      '<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><button class="frn-b" data-c>Cancelar</button><button class="frn-b pri" data-ok>Guardar</button></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click',e=>{if(e.target===ov)ov.remove();});
    ov.querySelector('[data-c]').onclick=()=>ov.remove();
    const bl=ov.querySelector('#frn-leer');if(bl)bl.onclick=()=>{if(!window.flLeerDocumento){alert('El lector de documentos no cargó. Recarga la página.');return;}ov.remove();window.flLeerDocumento({tipo:t.k,vehId:ref,alGuardar:p=>{Object.assign(v,p);pintar();}});};
    ov.querySelector('[data-ok]').onclick=async function(){
      const f=ov.querySelector('#frn-f').value||null, patch={};
      patch[t.campo]=f;
      const pi=ov.querySelector('#frn-pol');if(pi)patch.pol=pi.value.trim()||null;
      const pe=ov.querySelector('#frn-emp');if(pe)patch.empresa=pe.value||null;
      let quien='';try{const c=await window.tcSb();const u=await c.auth.getUser();quien=(u.data&&u.data.user&&u.data.user.email)||'';}catch(e){}
      patch[t.campo+'ActEn']=new Date().toISOString();patch[t.campo+'ActPor']=quien||null;
      this.disabled=true;this.textContent='Guardando…';
      try{
        const c=await window.tcSb();
        const r=await c.rpc('fl_doc_update',{p_col:'flotilla_vehiculos',p_ref:ref,p_patch:patch,p_borrar:[]});
        if(r.error)throw r.error;
        Object.assign(v,patch);
        // Mantiene al día la copia que ya tiene abierta Flotilla (si existe)
        try{if(typeof flV!=='undefined'&&Array.isArray(flV)){const x=flV.find(z=>z.id===ref);if(x)Object.assign(x,patch);}}catch(e){}
        ov.remove();pintar();
      }catch(e){this.disabled=false;this.textContent='Guardar';alert('No se guardó: '+(e.message||e));}
    };
  }

  // ── Descargas ──
  function titulo(){
    const tp=(EMP().actual()?EMP().actual()+' — ':'')+(st.tipo?TIPOS.find(t=>t.k===st.tipo).t:'Seguros, tarjetas de circulación y verificaciones');
    const rango=st.tab==='pend'?(st.dias?'Vencidos y por vencer en '+st.dias+' días':'Vencidos'):st.tab==='sin'?'Sin fecha registrada':'Todos';
    return {tp,rango};
  }
  function excel(L){
    if(!window.XLSX){alert('Falta la librería de Excel. Recarga la página.');return;}
    const T=titulo();
    const filasX=[['Renovaciones de Flotilla — '+T.tp],[T.rango+(st.plaza?' · Plaza '+st.plaza:'')+' · Generado '+fTxt(hoyYmd())],[],
      ['ECO','Empresa','Vehículo','Placas','Plaza','Responsable','Documento','Número de póliza','Vence','Días','Estado']]
      .concat(L.map(r=>[r.v.eco,EMP().nombre(r.v.empresa),r.v.unidad||'',r.v.placas||'',r.v.plaza||'',nombreResp(r.v),r.t.t,r.t.k==='poliza'?(r.v.pol||''):'',r.f||'',r.d===null?'':r.d,estado(r).t]));
    const ws=XLSX.utils.aoa_to_sheet(filasX);
    ws['!cols']=[{wch:8},{wch:16},{wch:26},{wch:12},{wch:14},{wch:26},{wch:24},{wch:18},{wch:12},{wch:7},{wch:20}];
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Renovaciones');
    XLSX.writeFile(wb,'Renovaciones_Flotilla_'+(EMP().actual()?EMP().actual().replace(/\W+/g,'_')+'_':'')+hoyYmd()+'.xlsx');
  }
  function pdf(L){
    const J=window.jspdf&&window.jspdf.jsPDF;if(!J){alert('Falta la librería de PDF. Recarga la página.');return;}
    const T=titulo(), doc=new J({orientation:'landscape',unit:'mm',format:'letter'}), W=279.4;
    const enc=()=>{
      doc.setFillColor(29,46,115);doc.rect(0,0,W,24,'F');doc.setFillColor(231,64,43);doc.rect(0,24,W,1.4,'F');
      doc.setTextColor(255,255,255);doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text('RENOVACIONES DE FLOTILLA',12,11);
      doc.setFontSize(10);doc.setFont('helvetica','normal');doc.text(T.tp+' — '+T.rango+(st.plaza?' — Plaza '+st.plaza:''),12,18);
      doc.text((EMP().actual()||'Todas las empresas')+' · '+fTxt(hoyYmd()),W-12,11,{align:'right'});
    };
    const cols=[['ECO',14],['Vehículo',48],['Placas',22],['Plaza',26],['Responsable',44],['Documento',40],['Vence',26],['Estado',35]];
    let y=0;
    const cab=()=>{doc.setFillColor(241,245,249);doc.rect(10,y-4.5,W-20,7,'F');doc.setTextColor(71,85,105);doc.setFont('helvetica','bold');doc.setFontSize(8);let x=12;cols.forEach(c=>{doc.text(c[0].toUpperCase(),x,y);x+=c[1];});y+=7;};
    enc();y=34;cab();
    doc.setFontSize(9);
    L.forEach(r=>{
      if(y>200){doc.addPage();enc();y=34;cab();doc.setFontSize(9);}
      const e=estado(r);let x=12;
      const vals=[String(r.v.eco),String(r.v.unidad||'—'),String(r.v.placas||'—'),String(r.v.plaza||'—'),nombreResp(r.v),r.t.t+(r.t.k==='poliza'&&r.v.pol?' ('+r.v.pol+')':''),fTxt(r.f),e.t];
      vals.forEach((t,i)=>{
        doc.setFont('helvetica',i===0||i===7?'bold':'normal');
        if(i===7){const h=e.c.replace('#','');doc.setTextColor(parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16));}else doc.setTextColor(15,23,42);
        doc.text(doc.splitTextToSize(t,cols[i][1]-2)[0],x,y);x+=cols[i][1];
      });
      doc.setDrawColor(226,232,240);doc.line(10,y+2.5,W-10,y+2.5);y+=7.5;
    });
    const n=doc.getNumberOfPages();
    for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(148,163,184);doc.setFont('helvetica','normal');doc.text('Total: '+L.length+' documento(s) · Página '+i+' de '+n,W-12,210,{align:'right'});}
    doc.save('Renovaciones_Flotilla_'+(EMP().actual()?EMP().actual().replace(/\W+/g,'_')+'_':'')+hoyYmd()+'.pdf');
  }

  // ── Abrir ──
  async function abrirDeNuevo(){st.veh=null;st.err=null;pintar();try{await cargar();}catch(e){st.err=e;}pintar();}
  window.flAbrirRenovaciones=async function(){
    css();
    document.getElementById('frn-ov')?.remove();
    const ov=document.createElement('div');ov.id='frn-ov';ov.className='fl-ov';
    ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.55);z-index:9999;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto';
    ov.innerHTML='<div class="frn"><div class="frn-hd"><div class="frn-av">'+svg(IC.doc,22)+'</div><div><div class="frn-t">Renovaciones de documentos</div><div class="frn-s">Pólizas de seguro, tarjetas de circulación y verificaciones vencidas o por vencer</div></div><button class="frn-x" title="Cerrar">'+svg(IC.x)+'</button></div><div class="frn-body" id="frn-body"></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('.frn-x').onclick=()=>ov.remove();
    ov.addEventListener('click',e=>{if(e.target===ov)ov.remove();});
    await abrirDeNuevo();
  };

  // ── Botón en la barra de Flotilla (junto a Combustible) con contador ──
  function ponerContador(){
    const b=document.getElementById('fl-tb-renovaciones');if(!b||!st.veh)return;
    const n=filas().filter(r=>r.d!==null&&r.d<=30).length;
    let em=b.querySelector('em');
    if(!n){if(em)em.remove();return;}
    if(!em){em=document.createElement('em');em.style.cssText='position:absolute;top:2px;right:2px;min-width:16px;height:16px;border-radius:8px;background:'+RED+';color:#fff;font-size:9.5px;font-style:normal;font-weight:800;display:flex;align-items:center;justify-content:center;padding:0 4px;box-sizing:border-box';b.appendChild(em);}
    em.textContent=n>99?'99+':n;
  }
  let contadorCargado=false;
  function ponerBoton(){
    if(document.getElementById('fl-tb-renovaciones'))return;
    const ref=document.getElementById('fl-tb-combustible')||document.getElementById('fl-tb-kmanalisis');if(!ref)return;
    const b=document.createElement('button');b.className='fl-tab-btn';b.id='fl-tb-renovaciones';
    b.title='Renovaciones: seguros, tarjetas de circulación y verificaciones por vencer';
    b.style.position='relative';
    b.onclick=()=>window.flAbrirRenovaciones();
    b.innerHTML=svg('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15l3 3 3-3',16);
    ref.insertAdjacentElement('afterend',b);
    if(!contadorCargado){contadorCargado=true;cargar().then(ponerContador).catch(()=>{contadorCargado=false;});}
    else ponerContador();
  }
  setInterval(ponerBoton,1500);
  window.addEventListener('tc-empresa',()=>{st.pag=1;if(document.getElementById('frn-body'))pintar();else ponerContador();});
})();
