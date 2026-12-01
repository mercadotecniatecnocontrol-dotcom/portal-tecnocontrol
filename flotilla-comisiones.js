// flotilla-comisiones.js — Comisiones del mecánico de Flotilla (01-dic-2026)
// Se carga solo cuando alguien abre el botón "Comisiones" en Flotilla (flotilla.js le pasa sus utilerías).
(function(){
'use strict';
if(window.__flComAbrir)return;
const X=window.__flComCtx||{};
const flEsc=X.flEsc,flMoneda=X.flMoneda,flToast=X.flToast,flNombrePorCorreo=X.flNombrePorCorreo,flEsSuper=X.flEsSuper,hP=X.hP,hAdm=X.hAdm,flEmailActual=X.flEmailActual;
// ══════════════════════════════════════════════════════════════
// COMISIONES DEL MECÁNICO (01-dic-2026)
// Cada servicio en el que el mecánico sube evidencia (qué se hizo + fotos/videos)
// desde la app (Tareas → Seguimiento de solicitudes) genera UNA comisión de $200.
// Flujo: Por autorizar → Autorizada → Pagada (o "No procede" con motivo).
// Tabla Supabase: flotilla_comisiones (ver flotilla_comisiones.sql). Nada en Firebase.
// ══════════════════════════════════════════════════════════════
const COM_MECANICO='flotillatecnocontrol@gmail.com';
const COM_MONTO=200;
const COM_PAG=20;
const COM_ESTADOS={
  'Por autorizar':{c:'#B45309',bg:'#FEF3C7'},
  'Autorizada':{c:'#1D4ED8',bg:'#DBEAFE'},
  'Pagada':{c:'#15803D',bg:'#DCFCE7'},
  'No procede':{c:'#64748B',bg:'#F1F5F9'}
};
const COM_TABS=[['por','Por autorizar','Por autorizar','Servicios con evidencia que esperan visto bueno.'],['aut','Por pagar','Autorizada','Autorizadas: falta depositarlas.'],['pag','Pagadas','Pagada','Comisiones ya depositadas.'],['no','No procede','No procede','Descartadas, con su motivo.'],['todas','Todas',null,'Todo el registro.']];
const COM={lista:null,cargando:false,err:'',tab:'por',mes:new Date().toISOString().slice(0,7),todo:false,q:'',pag:1,sel:new Set()};
const comNom=()=>flNombrePorCorreo(COM_MECANICO)||'Alejandro';
const comPuede=()=>flEsSuper()||hP('aprobar')||hAdm();
const comMesTxt=m=>{const t=new Date(m+'-15T12:00:00').toLocaleDateString('es-MX',{month:'long',year:'numeric'});return t.charAt(0).toUpperCase()+t.slice(1);};
const comF=x=>{if(!x)return '—';const d=new Date(x);return isNaN(d)?flEsc(x):d.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'});};
const comNorm=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const comInList=ids=>'('+ids.map(x=>encodeURIComponent('"'+String(x).replace(/"/g,'')+'"')).join(',')+')';
const comBadge=e=>{const k=COM_ESTADOS[e]||COM_ESTADOS['No procede'];return `<span class="fcm-bd" style="color:${k.c};background:${k.bg}"><i style="background:${k.c}"></i>${flEsc(e)}</span>`;};
const comSvg=d=>`<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const COM_IC={
  ok:'M20 6L9 17l-5-5', pago:'M2 6h20v12H2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', no:'M18 6L6 18M6 6l12 12',
  ver:'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', hist:'M12 8v4l3 3M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  pdf:'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z', xls:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13l4 5M12 13l-4 5',
  rec:'M23 4v6h-6M1 20v-6h6M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15',
  llave:'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z'
};

function comCss(){
  if(document.getElementById('fcm-css'))return;
  const s=document.createElement('style');s.id='fcm-css';s.textContent=`
.fcm{font-family:inherit;color:#0A1628}
.fcm-hd{display:flex;align-items:center;gap:14px;padding:18px 22px;border-bottom:1px solid #E2E8F0}
.fcm-av{width:44px;height:44px;border-radius:12px;background:#1D2E73;color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.fcm-t{font-size:17px;font-weight:900;letter-spacing:-.01em}.fcm-s{font-size:12px;color:#64748B;margin-top:2px}
.fcm-regla{margin-left:auto;font-size:11px;font-weight:800;color:#1D2E73;background:#EEF2FF;border-radius:100px;padding:6px 12px;white-space:nowrap}
.fcm-body{padding:16px 22px;overflow:auto;flex:1}
.fcm-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:14px}
.fcm-kpi{border:1px solid #E2E8F0;border-radius:12px;padding:11px 13px;cursor:pointer;background:#fff;text-align:left;font-family:inherit;transition:border-color .15s,box-shadow .15s}
.fcm-kpi:hover{border-color:#94A3B8;box-shadow:0 2px 10px rgba(15,23,42,.06)}
.fcm-kpi small{display:block;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#94A3B8}
.fcm-kpi b{display:block;font-size:19px;font-weight:900;margin:3px 0 1px;font-variant-numeric:tabular-nums}.fcm-kpi span{font-size:11px;color:#64748B}
.fcm-tabs{display:flex;gap:4px;border-bottom:1px solid #E2E8F0;margin-bottom:12px;overflow-x:auto}
.fcm-tab{background:none;border:0;border-bottom:2px solid transparent;padding:9px 12px;font:700 12.5px inherit;font-family:inherit;color:#64748B;cursor:pointer;white-space:nowrap;display:flex;align-items:center;gap:6px}
.fcm-tab.on{color:#1D2E73;border-bottom-color:#E7402B}.fcm-tab em{font-style:normal;font-size:10.5px;font-weight:800;background:#F1F5F9;color:#475569;border-radius:100px;padding:1px 7px}
.fcm-tab.on em{background:#1D2E73;color:#fff}
.fcm-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px}
.fcm-in{height:34px;border:1.5px solid #E2E8F0;border-radius:9px;padding:0 11px;font:13px inherit;font-family:inherit;min-width:220px}
.fcm-mes{display:flex;align-items:center;border:1.5px solid #E2E8F0;border-radius:9px;height:34px;overflow:hidden}
.fcm-mes button{border:0;background:#fff;width:30px;height:100%;cursor:pointer;font-size:15px;color:#475569}.fcm-mes span{font-size:12px;font-weight:800;padding:0 8px;min-width:120px;text-align:center}
.fcm-b{height:34px;border:1.5px solid #E2E8F0;background:#fff;border-radius:9px;padding:0 12px;font:700 12px inherit;font-family:inherit;color:#334155;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.fcm-b:hover{background:#F8FAFD}.fcm-b.pri{background:#1D2E73;border-color:#1D2E73;color:#fff}.fcm-b.ok{background:#15803D;border-color:#15803D;color:#fff}.fcm-b.on{background:#EEF2FF;border-color:#1D2E73;color:#1D2E73}
.fcm-b:disabled{opacity:.5;cursor:not-allowed}
.fcm-sel{display:flex;align-items:center;gap:8px;background:#EEF2FF;border-radius:10px;padding:8px 12px;margin-bottom:10px;font-size:12.5px;font-weight:700;color:#1D2E73;flex-wrap:wrap}
.fcm-tw{border:1px solid #E2E8F0;border-radius:12px;overflow:auto}
.fcm-tb{width:100%;border-collapse:collapse;font-size:12.5px}
.fcm-tb th{position:sticky;top:0;background:#F8FAFD;font-size:9.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;color:#64748B;text-align:left;padding:9px 10px;border-bottom:1px solid #E2E8F0;white-space:nowrap}
.fcm-tb td{padding:10px;border-bottom:1px solid #F1F5F9;vertical-align:middle}.fcm-tb tr:hover td{background:#FAFBFF}
.fcm-tb .r{text-align:right;font-variant-numeric:tabular-nums}.fcm-tb small{display:block;font-size:11px;color:#94A3B8;margin-top:1px}
.fcm-folio{font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:800;color:#1D2E73;cursor:pointer;text-decoration:underline dotted}
.fcm-bd{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;border-radius:100px;padding:3px 9px;white-space:nowrap}.fcm-bd i{width:6px;height:6px;border-radius:50%}
.fcm-ac{display:flex;gap:4px;justify-content:flex-end}
.fcm-ib{width:30px;height:30px;border-radius:8px;border:1.5px solid #E2E8F0;background:#fff;color:#475569;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.fcm-ib:hover{border-color:#1D2E73;color:#1D2E73}.fcm-ib.g:hover{border-color:#15803D;color:#15803D}.fcm-ib.rj:hover{border-color:#DC2626;color:#DC2626}
.fcm-empty{text-align:center;padding:38px 16px;color:#94A3B8;font-size:13px}.fcm-empty b{display:block;color:#475569;font-size:14px;margin-bottom:4px}
.fcm-sk{height:44px;border-radius:8px;margin-bottom:6px;background:linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 37%,#F1F5F9 63%);background-size:400% 100%;animation:fcmSk 1.3s ease infinite}
@keyframes fcmSk{0%{background-position:100% 50%}100%{background-position:0 50%}}
.fcm-pg{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12px;color:#64748B}
.fcm-ft{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 22px;border-top:1px solid #E2E8F0;font-size:11.5px;color:#64748B;flex-wrap:wrap}
.fcm-lb{display:block;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#64748B;margin:10px 0 4px}
.fcm-fi{width:100%;box-sizing:border-box;border:1.5px solid #E2E8F0;border-radius:9px;padding:9px 11px;font:13px inherit;font-family:inherit}
@media(max-width:760px){.fcm-kpis{grid-template-columns:1fr 1fr}.fcm-regla{display:none}.fcm-in{min-width:0;flex:1}}
`;
  document.head.appendChild(s);
}

// ── Lee del seguimiento de Flotilla los servicios con evidencia del mecánico y crea las comisiones que falten ──
async function comSincronizar(){
  const R=window.tcFlSb&&window.tcFlSb._rest;if(!R)throw new Error('Supabase de Flotilla no está listo. Recarga la página.');
  const segs=await R('flotilla_solicitud_seguimiento?tipo=eq.evidencia_servicio&autor=eq.'+encodeURIComponent(COM_MECANICO)+'&select=id,solicitud_id,texto,creado_en&order=creado_en.asc&limit=5000')||[];
  const exist=await R('flotilla_comisiones?select=*&order=evidencia_en.desc&limit=5000')||[];
  const ya=new Set(exist.map(c=>String(c.solicitud_id)));
  const primera={};segs.forEach(s=>{const k=String(s.solicitud_id);if(!primera[k])primera[k]=s;});
  const faltan=Object.keys(primera).filter(k=>!ya.has(k));
  const nuevas=[];
  for(let i=0;i<faltan.length;i+=80){
    const ids=faltan.slice(i,i+80);
    const [ev,sols]=await Promise.all([
      R('flotilla_solicitud_evidencias?categoria=eq.servicio&solicitud_id=in.'+comInList(ids)+'&select=solicitud_id,medio')||[],
      R('flotilla_solicitudes?id=in.'+comInList(ids)+'&select=id,folio,eco,estado,datos,taller_interno,taller_externo')||[]
    ]);
    const cnt={};(ev||[]).forEach(e=>{const k=String(e.solicitud_id);cnt[k]=cnt[k]||{f:0,v:0};e.medio==='video'?cnt[k].v++:cnt[k].f++;});
    const sMap={};(sols||[]).forEach(s=>{sMap[String(s.id)]=s;});
    ids.forEach(k=>{
      const c=cnt[k];if(!c||!(c.f+c.v))return;            // sin fotos/videos no hay comisión
      const s=sMap[k]||{},d=s.datos||{},g=primera[k];
      if(['Rechazada','Cancelada'].includes(s.estado))return;
      nuevas.push({solicitud_id:k,folio:s.folio||null,eco:s.eco||d.vehiculoEco||null,tipo_servicio:d.tipo||null,
        taller:[s.taller_interno?'Interno':'',s.taller_externo?'Externo':''].filter(Boolean).join(' + ')||null,
        mecanico_email:COM_MECANICO,mecanico_nombre:comNom(),monto:COM_MONTO,estado:'Por autorizar',
        evidencia_en:g.creado_en,evidencia_texto:String(g.texto||'').slice(0,500),num_fotos:c.f,num_videos:c.v,
        historial:[{en:new Date().toISOString(),por:'Sistema',accion:'Generada',nota:'Servicio con evidencia ('+c.f+' foto(s), '+c.v+' video(s))'}]});
    });
  }
  if(nuevas.length){
    const ins=await R('flotilla_comisiones?on_conflict=solicitud_id',{method:'POST',headers:{Prefer:'return=representation,resolution=ignore-duplicates'},body:nuevas})||[];
    return {lista:ins.concat(exist),nuevas:ins.length};
  }
  return {lista:exist,nuevas:0};
}

async function comCargar(){
  if(COM.cargando)return;COM.cargando=true;COM.err='';comPintar();
  try{const r=await comSincronizar();COM.lista=r.lista;if(r.nuevas)flToast(r.nuevas+' comisión(es) nueva(s) generada(s) por servicios con evidencia','ok');}
  catch(e){
    console.warn('[FL comisiones]',e);
    COM.err=/flotilla_comisiones|relation|does not exist|42P01|PGRST2/.test(String(e.message||e))?'Falta crear la tabla de comisiones en Supabase (archivo flotilla_comisiones.sql).':'No se pudieron cargar las comisiones: '+(e.message||e);
    if(!COM.lista)COM.lista=[];
  }
  COM.cargando=false;comPintar();
}

function comFechaFiltro(c){return COM.tab==='pag'?(c.pagado_en||c.evidencia_en):c.evidencia_en;}
function comEnPeriodo(c){return COM.todo||String(comFechaFiltro(c)||'').slice(0,7)===COM.mes;}
function comFiltradas(){
  const t=COM_TABS.find(x=>x[0]===COM.tab)||COM_TABS[0],q=comNorm(COM.q);
  return (COM.lista||[]).filter(c=>(!t[2]||c.estado===t[2])&&comEnPeriodo(c)&&(!q||comNorm([c.folio,c.eco,c.tipo_servicio,c.taller,c.evidencia_texto,c.referencia_pago,c.motivo].join(' ')).includes(q)))
    .sort((a,b)=>String(comFechaFiltro(b)||'').localeCompare(String(comFechaFiltro(a)||'')));
}

function comPintar(){
  const box=document.getElementById('fcm-root');if(!box)return;
  const L=COM.lista||[],per=L.filter(c=>COM.todo||String(c.evidencia_en||'').slice(0,7)===COM.mes);
  const sum=a=>a.reduce((t,c)=>t+(Number(c.monto)||0),0),by=e=>L.filter(c=>c.estado===e);
  const pagPer=by('Pagada').filter(c=>COM.todo||String(c.pagado_en||'').slice(0,7)===COM.mes);
  const kpi=(tab,t,n,v,col)=>`<button class="fcm-kpi" title="Ver ${flEsc(t.toLowerCase())}" onclick="flComSet('tab','${tab}')"><small>${t}</small><b style="color:${col}">${flMoneda(v)}</b><span>${n} servicio(s)</span></button>`;
  const lista=comFiltradas(),pags=Math.max(1,Math.ceil(lista.length/COM_PAG));if(COM.pag>pags)COM.pag=pags;
  const vis=lista.slice((COM.pag-1)*COM_PAG,COM.pag*COM_PAG),P=comPuede();
  [...COM.sel].forEach(id=>{if(!lista.some(c=>c.id===id))COM.sel.delete(id);});
  const selL=lista.filter(c=>COM.sel.has(c.id));
  const cuenta=t=>L.filter(c=>(!t[2]||c.estado===t[2])&&comEnPeriodo(c)).length;
  const tabSel=COM_TABS.find(x=>x[0]===COM.tab)||COM_TABS[0];
  let cuerpo;
  if(COM.lista===null||(COM.cargando&&!L.length))cuerpo='<div>'+'<div class="fcm-sk"></div>'.repeat(6)+'</div>';
  else if(COM.err&&!L.length)cuerpo=`<div class="fcm-empty"><b>No se pudo abrir el registro</b>${flEsc(COM.err)}</div>`;
  else if(!lista.length)cuerpo=`<div class="fcm-empty"><b>No hay comisiones aquí</b>${COM.q?'Prueba con otra búsqueda.':COM.todo?'Cuando '+flEsc(comNom())+' suba evidencia de un servicio, aparecerá aquí sola.':'No hay nada en '+comMesTxt(COM.mes)+'. Cambia de mes o elige “Todo el tiempo”.'}</div>`;
  else cuerpo=`<div class="fcm-tw"><table class="fcm-tb"><thead><tr>
      ${P?`<th style="width:30px"><input type="checkbox" title="Seleccionar todas las de esta página" ${vis.length&&vis.every(c=>COM.sel.has(c.id))?'checked':''} onchange="flComSelPagina(this.checked)"></th>`:''}
      <th>Folio</th><th>Evidencia</th><th>Vehículo y servicio</th><th>Trabajo realizado</th><th>Estado</th><th class="r">Comisión</th><th class="r">Acciones</th></tr></thead><tbody>
      ${vis.map(c=>`<tr>
        ${P?`<td><input type="checkbox" ${COM.sel.has(c.id)?'checked':''} ${['Pagada','No procede'].includes(c.estado)?'disabled title="Ya no se puede cambiar"':''} onchange="flComSel(${c.id},this.checked)"></td>`:''}
        <td><span class="fcm-folio" title="Abrir la solicitud completa" onclick="flVerSol('${flEsc(c.solicitud_id)}')">${flEsc(c.folio||String(c.solicitud_id).slice(-6))}</span></td>
        <td style="white-space:nowrap">${comF(c.evidencia_en)}<small>${c.num_fotos||0} foto(s) · ${c.num_videos||0} video(s)</small></td>
        <td><b>ECO ${flEsc(c.eco||'—')}</b><small>${flEsc(c.tipo_servicio||'Servicio')}${c.taller?' · Taller '+flEsc(c.taller):''}</small></td>
        <td style="max-width:260px"><div title="${flEsc(c.evidencia_texto||'')}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${flEsc(c.evidencia_texto||'—')}</div>
          ${c.estado==='Pagada'?`<small>Pagada ${comF(c.pagado_en)}${c.referencia_pago?' · Ref. '+flEsc(c.referencia_pago):''}</small>`:c.estado==='No procede'?`<small>Motivo: ${flEsc(c.motivo||'—')}</small>`:c.estado==='Autorizada'?`<small>Autorizó ${flEsc(flNombrePorCorreo(c.autorizado_por)||c.autorizado_por||'')}</small>`:''}</td>
        <td>${comBadge(c.estado)}</td>
        <td class="r" style="font-weight:900">${flMoneda(c.monto)}</td>
        <td><div class="fcm-ac">
          <button class="fcm-ib" title="Ver historial de esta comisión" onclick="flComHistorial(${c.id})">${comSvg(COM_IC.hist)}</button>
          ${P&&c.estado==='Por autorizar'?`<button class="fcm-ib g" title="Autorizar comisión" onclick="flComAccion('autorizar',[${c.id}])">${comSvg(COM_IC.ok)}</button>`:''}
          ${P&&c.estado==='Autorizada'?`<button class="fcm-ib g" title="Registrar pago" onclick="flComAccion('pagar',[${c.id}])">${comSvg(COM_IC.pago)}</button>`:''}
          ${P&&['Por autorizar','Autorizada'].includes(c.estado)?`<button class="fcm-ib rj" title="Marcar como “No procede”" onclick="flComAccion('no',[${c.id}])">${comSvg(COM_IC.no)}</button>`:''}
          ${P&&c.estado==='No procede'?`<button class="fcm-ib" title="Reactivar (vuelve a Por autorizar)" onclick="flComAccion('reactivar',[${c.id}])">${comSvg(COM_IC.rec)}</button>`:''}
        </div></td></tr>`).join('')}
      </tbody></table></div>
      <div class="fcm-pg"><span>Mostrando ${(COM.pag-1)*COM_PAG+1}–${Math.min(COM.pag*COM_PAG,lista.length)} de ${lista.length} · Total ${flMoneda(sum(lista.filter(c=>c.estado!=='No procede')))}</span>
        ${pags>1?`<span style="display:flex;gap:6px;align-items:center"><button class="fcm-b" ${COM.pag<=1?'disabled':''} onclick="flComSet('pag',${COM.pag-1})">‹ Anterior</button>Página ${COM.pag} de ${pags}<button class="fcm-b" ${COM.pag>=pags?'disabled':''} onclick="flComSet('pag',${COM.pag+1})">Siguiente ›</button></span>`:''}</div>`;
  const puedeAut=selL.filter(c=>c.estado==='Por autorizar'),puedePag=selL.filter(c=>c.estado==='Autorizada');
  box.innerHTML=`<div class="fcm" style="display:flex;flex-direction:column;max-height:94vh">
    <div class="fcm-hd"><div class="fcm-av">${comSvg(COM_IC.llave)}</div>
      <div><div class="fcm-t">Comisiones del mecánico</div><div class="fcm-s">${flEsc(comNom())} · se generan solas cuando sube evidencia de un servicio desde la app</div></div>
      <span class="fcm-regla" title="Regla de pago">${flMoneda(COM_MONTO)} por servicio con evidencia</span>
      <button class="fl-mx" title="Cerrar" onclick="document.getElementById('fcm-ov').remove()">✕</button></div>
    <div class="fcm-body">
      <div class="fcm-kpis">
        ${kpi('por','Por autorizar',by('Por autorizar').length,sum(by('Por autorizar')),'#B45309')}
        ${kpi('aut','Por pagar',by('Autorizada').length,sum(by('Autorizada')),'#1D4ED8')}
        ${kpi('pag','Pagadas '+(COM.todo?'(todo)':'en el mes'),pagPer.length,sum(pagPer),'#15803D')}
        ${kpi('todas','Generadas '+(COM.todo?'(todo)':'en el mes'),per.filter(c=>c.estado!=='No procede').length,sum(per.filter(c=>c.estado!=='No procede')),'#0A1628')}
      </div>
      <div class="fcm-tabs">${COM_TABS.map(t=>`<button class="fcm-tab ${COM.tab===t[0]?'on':''}" title="${flEsc(t[3])}" onclick="flComSet('tab','${t[0]}')">${t[1]}<em>${cuenta(t)}</em></button>`).join('')}</div>
      <div class="fcm-bar">
        <input class="fcm-in" id="fcm-q" placeholder="Buscar folio, ECO, servicio, referencia…" value="${flEsc(COM.q)}" oninput="flComBuscar(this.value)">
        <div class="fcm-mes" title="Mes que se muestra"><button onclick="flComMes(-1)" title="Mes anterior">‹</button><span>${COM.todo?'Todo el tiempo':comMesTxt(COM.mes)}</span><button onclick="flComMes(1)" title="Mes siguiente">›</button></div>
        <button class="fcm-b ${COM.todo?'on':''}" title="Ver todos los meses juntos" onclick="flComSet('todo',${!COM.todo})">Todo el tiempo</button>
        <span style="flex:1"></span>
        <button class="fcm-b" title="Buscar servicios nuevos con evidencia y recargar" onclick="flComRecargar()" ${COM.cargando?'disabled':''}>${comSvg(COM_IC.rec)} ${COM.cargando?'Actualizando…':'Actualizar'}</button>
        <button class="fcm-b" title="Descargar lo que se ve en Excel" onclick="flComExcel()">${comSvg(COM_IC.xls)} Excel</button>
        <button class="fcm-b pri" title="Hoja de comisiones para firmar, lista para imprimir o guardar en PDF" onclick="flComPDF()">${comSvg(COM_IC.pdf)} Imprimir PDF</button>
      </div>
      ${COM.err&&L.length?`<div style="background:#FEF2F2;color:#B91C1C;border-radius:10px;padding:8px 12px;font-size:12px;font-weight:700;margin-bottom:10px">${flEsc(COM.err)}</div>`:''}
      ${P&&selL.length?`<div class="fcm-sel">${selL.length} seleccionada(s) · ${flMoneda(sum(selL))}<span style="flex:1"></span>
        ${puedeAut.length?`<button class="fcm-b ok" onclick="flComAccion('autorizar',[${puedeAut.map(c=>c.id)}])">${comSvg(COM_IC.ok)} Autorizar ${puedeAut.length}</button>`:''}
        ${puedePag.length?`<button class="fcm-b pri" onclick="flComAccion('pagar',[${puedePag.map(c=>c.id)}])">${comSvg(COM_IC.pago)} Registrar pago de ${puedePag.length}</button>`:''}
        <button class="fcm-b" onclick="flComSelLimpiar()">Quitar selección</button></div>`:''}
      ${cuerpo}
    </div>
    <div class="fcm-ft"><span>${flEsc(tabSel[3])}${P?'':' · Solo lectura: autorizar y pagar lo hacen los administradores de Flotilla.'}</span><span>Una comisión por servicio · No se generan para solicitudes rechazadas o canceladas</span></div>
  </div>`;
}

window.__flComAbrir=function(){
  comCss();document.getElementById('fcm-ov')?.remove();
  const ov=document.createElement('div');ov.className='fl-ov';ov.id='fcm-ov';ov.style.zIndex='3400';
  ov.innerHTML='<div class="fl-modal" id="fcm-root" style="max-width:1180px;width:97vw;max-height:94vh;overflow:hidden;display:flex;flex-direction:column"></div>';
  ov.addEventListener('click',e=>{if(e.target===ov)ov.remove();});
  document.body.appendChild(ov);COM.sel.clear();COM.pag=1;comPintar();comCargar();
};
window.flComRecargar=()=>comCargar();
window.flComSet=function(k,v){COM[k]=v;if(k!=='pag')COM.pag=1;if(k==='tab')COM.sel.clear();comPintar();};
window.flComMes=function(n){const d=new Date(COM.mes+'-15T12:00:00');d.setMonth(d.getMonth()+n);COM.mes=d.toISOString().slice(0,7);COM.todo=false;COM.pag=1;comPintar();};
let _comQT=null;
window.flComBuscar=function(v){clearTimeout(_comQT);_comQT=setTimeout(()=>{COM.q=v;COM.pag=1;comPintar();const i=document.getElementById('fcm-q');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length);}},250);};
window.flComSel=function(id,on){on?COM.sel.add(id):COM.sel.delete(id);comPintar();};
window.flComSelLimpiar=function(){COM.sel.clear();comPintar();};
window.flComSelPagina=function(on){const l=comFiltradas().slice((COM.pag-1)*COM_PAG,COM.pag*COM_PAG).filter(c=>!['Pagada','No procede'].includes(c.estado));l.forEach(c=>on?COM.sel.add(c.id):COM.sel.delete(c.id));comPintar();};

// ── Autorizar / pagar / no procede / reactivar ──
window.flComAccion=function(acc,ids){
  if(!comPuede()){flToast('Solo los administradores de Flotilla pueden cambiar comisiones','err');return;}
  const L=(COM.lista||[]).filter(c=>ids.includes(c.id));if(!L.length)return;
  const tot=flMoneda(L.reduce((t,c)=>t+(Number(c.monto)||0),0));
  const T={autorizar:['Autorizar comisiones','Autorizar','#15803D'],pagar:['Registrar pago','Guardar pago','#1D2E73'],no:['Marcar como “No procede”','Guardar','#DC2626'],reactivar:['Reactivar comisión','Reactivar','#1D2E73']}[acc];
  const hoy=new Date().toISOString().slice(0,10);
  const campos=acc==='pagar'?`<label class="fcm-lb">Fecha del depósito<input type="date" id="fcm-a-fecha" class="fcm-fi" value="${hoy}"></label>
      <label class="fcm-lb">Referencia o número de operación<input id="fcm-a-ref" class="fcm-fi" placeholder="Ej. folio de la transferencia o “efectivo”"></label>`
    :acc==='no'?`<label class="fcm-lb">¿Por qué no procede? <span style="color:#DC2626">*</span><textarea id="fcm-a-nota" class="fcm-fi" rows="3" placeholder="Ej. evidencia duplicada, el servicio lo hizo un taller externo…"></textarea></label>`
    :`<label class="fcm-lb">Comentario (opcional)<input id="fcm-a-nota" class="fcm-fi"></label>`;
  const ov=document.createElement('div');ov.className='fl-ov';ov.id='fcm-a-ov';ov.style.zIndex='3500';
  ov.innerHTML=`<div class="fl-modal fcm" style="max-width:440px;padding:20px 22px">
    <div style="font-size:16px;font-weight:900">${T[0]}</div>
    <div style="font-size:12.5px;color:#64748B;margin:4px 0 8px">${L.length} comisión(es) · ${flEsc(comNom())} · <b style="color:#0A1628">${tot}</b></div>
    <div style="max-height:120px;overflow:auto;font-size:11.5px;color:#475569;background:#F8FAFD;border-radius:9px;padding:8px 10px">${L.map(c=>`${flEsc(c.folio||'')} · ECO ${flEsc(c.eco||'—')} · ${flEsc(c.tipo_servicio||'')}`).join('<br>')}</div>
    ${campos}
    <div id="fcm-a-err" style="font-size:12px;color:#B91C1C;font-weight:700;min-height:16px;margin-top:6px"></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px"><button class="fcm-b" onclick="document.getElementById('fcm-a-ov').remove()">Cancelar</button>
      <button class="fcm-b" id="fcm-a-btn" style="background:${T[2]};border-color:${T[2]};color:#fff" onclick="flComGuardar('${acc}',[${ids}])">${T[1]}</button></div></div>`;
  document.body.appendChild(ov);
};
window.flComGuardar=async function(acc,ids){
  const err=document.getElementById('fcm-a-err'),btn=document.getElementById('fcm-a-btn');
  const nota=(document.getElementById('fcm-a-nota')?.value||'').trim(),ref=(document.getElementById('fcm-a-ref')?.value||'').trim(),fecha=document.getElementById('fcm-a-fecha')?.value||'';
  if(acc==='no'&&!nota){err.textContent='Escribe el motivo.';return;}
  if(acc==='pagar'&&!fecha){err.textContent='Elige la fecha del depósito.';return;}
  const R=window.tcFlSb&&window.tcFlSb._rest;if(!R){err.textContent='Supabase no está listo; recarga la página.';return;}
  btn.disabled=true;btn.textContent='Guardando…';
  const yo=flEmailActual(),ahora=new Date().toISOString();
  const desde={autorizar:'Por autorizar',pagar:'Autorizada',no:null,reactivar:'No procede'}[acc];
  let ok=0;
  try{
    for(const id of ids){
      const c=(COM.lista||[]).find(x=>x.id===id);if(!c)continue;
      if(desde&&c.estado!==desde)continue;if(acc==='no'&&!['Por autorizar','Autorizada'].includes(c.estado))continue;
      const h={en:ahora,por:yo};let cambios;
      if(acc==='autorizar'){cambios={estado:'Autorizada',autorizado_por:yo,autorizado_en:ahora};h.accion='Autorizada';}
      else if(acc==='pagar'){cambios={estado:'Pagada',pagado_por:yo,pagado_en:new Date(fecha+'T12:00:00').toISOString(),referencia_pago:ref||null};h.accion='Pagada';h.nota=(ref?'Ref. '+ref+' · ':'')+'Depósito del '+fecha;}
      else if(acc==='no'){cambios={estado:'No procede',motivo:nota};h.accion='No procede';}
      else {cambios={estado:'Por autorizar',motivo:null,autorizado_por:null,autorizado_en:null};h.accion='Reactivada';}
      if(nota&&acc!=='no')h.nota=nota;if(acc==='no')h.nota=nota;
      cambios.historial=(c.historial||[]).concat([h]);cambios.actualizado_en=ahora;
      const r=await R('flotilla_comisiones?id=eq.'+id+'&estado=eq.'+encodeURIComponent(c.estado),{method:'PATCH',headers:{Prefer:'return=representation'},body:cambios});
      if(r&&r[0]){Object.assign(c,r[0]);ok++;}
    }
    if(acc==='pagar'&&ok){
      const total=flMoneda(ids.map(id=>(COM.lista||[]).find(x=>x.id===id)).filter(c=>c&&c.estado==='Pagada').reduce((t,c)=>t+(Number(c.monto)||0),0));
      R('portal_notificaciones',{method:'POST',headers:{Prefer:'return=minimal'},body:{tipo:'flotilla_comision_pagada',para:COM_MECANICO,mensaje:'Se depositaron '+ok+' comisión(es) de servicio por '+total+(ref?' (ref. '+ref+')':'')+'.',datos:{modulo:'Flotilla'}}}).catch(()=>{});
    }
    document.getElementById('fcm-a-ov')?.remove();COM.sel.clear();comPintar();
    flToast(ok?ok+' comisión(es) actualizada(s)':'Nada cambió: alguien más ya las había movido. Pulsa Actualizar.',ok?'ok':'err');
  }catch(e){err.textContent='No se pudo guardar: '+(e.message||e);btn.disabled=false;btn.textContent='Reintentar';}
};

window.flComHistorial=function(id){
  const c=(COM.lista||[]).find(x=>x.id===id);if(!c)return;
  const ov=document.createElement('div');ov.className='fl-ov';ov.style.zIndex='3500';
  ov.addEventListener('click',e=>{if(e.target===ov)ov.remove();});
  ov.innerHTML=`<div class="fl-modal fcm" style="max-width:480px;padding:20px 22px">
    <div style="display:flex;justify-content:space-between;align-items:center"><div style="font-size:16px;font-weight:900">Historial · ${flEsc(c.folio||'')}</div><button class="fl-mx" onclick="this.closest('.fl-ov').remove()">✕</button></div>
    <div style="font-size:12px;color:#64748B;margin:4px 0 12px">ECO ${flEsc(c.eco||'—')} · ${flEsc(c.tipo_servicio||'')} · ${comBadge(c.estado)}</div>
    <div style="font-size:12.5px;background:#F8FAFD;border-radius:10px;padding:10px 12px;margin-bottom:12px;line-height:1.45"><b style="font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#64748B">Trabajo realizado</b><br>${flEsc(c.evidencia_texto||'—')}</div>
    ${(c.historial||[]).slice().reverse().map(h=>`<div style="display:flex;gap:10px;padding:8px 0;border-bottom:1px solid #F1F5F9;font-size:12.5px">
      <span style="width:8px;height:8px;border-radius:50%;margin-top:5px;flex-shrink:0;background:${(COM_ESTADOS[h.accion==='Generada'||h.accion==='Reactivada'?'Por autorizar':h.accion]||COM_ESTADOS['No procede']).c}"></span>
      <div><b>${flEsc(h.accion||'')}</b> · ${flEsc(flNombrePorCorreo(h.por)||h.por||'')}<div style="font-size:11px;color:#94A3B8">${new Date(h.en).toLocaleString('es-MX')}</div>${h.nota?`<div style="color:#475569;margin-top:2px">${flEsc(h.nota)}</div>`:''}</div></div>`).join('')||'<div class="fcm-empty">Sin movimientos</div>'}
  </div>`;
  document.body.appendChild(ov);
};

window.flComExcel=function(){
  if(!window.XLSX){flToast('Excel no disponible','err');return;}
  const filas=comFiltradas().map(c=>({Folio:c.folio||c.solicitud_id,'Fecha de evidencia':String(c.evidencia_en||'').slice(0,10),ECO:c.eco||'','Servicio':c.tipo_servicio||'',Taller:c.taller||'',
    'Trabajo realizado':c.evidencia_texto||'',Fotos:c.num_fotos||0,Videos:c.num_videos||0,Estado:c.estado,Comisión:Number(c.monto)||0,
    'Autorizó':flNombrePorCorreo(c.autorizado_por)||c.autorizado_por||'','Pagada el':String(c.pagado_en||'').slice(0,10),Referencia:c.referencia_pago||'',Motivo:c.motivo||''}));
  const wb=window.XLSX.utils.book_new();window.XLSX.utils.book_append_sheet(wb,window.XLSX.utils.json_to_sheet(filas),'Comisiones');
  window.XLSX.writeFile(wb,'comisiones_mecanico_'+(COM.todo?'todo':COM.mes)+'.xlsx');
};

window.flComPDF=function(){
  const w=window.open('','_blank');if(!w){flToast('Permite ventanas emergentes para imprimir','err');return;}
  const L=comFiltradas(),tab=COM_TABS.find(x=>x[0]===COM.tab)||COM_TABS[0],E=flEsc,$=flMoneda;
  const sum=a=>a.reduce((t,c)=>t+(Number(c.monto)||0),0),vale=L.filter(c=>c.estado!=='No procede');
  const cnt=e=>L.filter(c=>c.estado===e);
  const k=(t,v,s,col)=>`<div class="kpi"><div class="kt">${t}</div><div class="kv" style="color:${col||'#0f172a'}">${v}</div><div class="ks">${s}</div></div>`;
  const per=COM.todo?'Todo el tiempo':comMesTxt(COM.mes);
  w.document.open();w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Comisiones · ${E(comNom())} · ${E(per)}</title><style>
@page{size:letter;margin:14mm 13mm 16mm}*{box-sizing:border-box}html,body{margin:0;background:#f1f5f9}
body{font-family:"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#0f172a;font-size:10.5px;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.hoja{max-width:820px;margin:18px auto;background:#fff;padding:34px 38px 26px;box-shadow:0 4px 24px rgba(15,23,42,.08);border-radius:6px}
.hd{display:flex;justify-content:space-between;gap:20px;padding-bottom:14px;border-bottom:1px solid #e2e8f0;position:relative}.hd:after{content:"";position:absolute;left:0;bottom:-1px;width:64px;height:2px;background:#E7402B}
.marca{font-size:15px;font-weight:800;letter-spacing:.06em;color:#1D2E73}.marca small{display:block;font-size:9.5px;font-weight:500;letter-spacing:0;color:#64748b;margin-top:2px}
.tit{text-align:right}.tit h1{margin:0;font-size:19px;font-weight:700}.tit div{font-size:10px;color:#64748b;margin-top:3px}
.who{display:flex;justify-content:space-between;margin:16px 0 4px;font-size:10.5px}.who b{font-size:13px;display:block}.who span{color:#64748b}
.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:12px 0 6px}.kpi{border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px}
.kt{font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#64748b}.kv{font-size:16px;font-weight:700;margin:3px 0 1px;font-variant-numeric:tabular-nums}.ks{font-size:9.5px;color:#94a3b8}
h2{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#1D2E73;margin:20px 0 8px}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}thead{display:table-header-group}tr{page-break-inside:avoid}
th{font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#64748b;text-align:left;padding:0 8px 6px;border-bottom:1px solid #cbd5e1}
td{padding:7px 8px;border-bottom:1px solid #f1f5f9;vertical-align:top}td small{display:block;color:#94a3b8;font-size:9px;margin-top:1px}
.r{text-align:right}td.r{font-weight:600;white-space:nowrap}tfoot td{border-top:1px solid #0f172a;border-bottom:0;font-weight:700;padding-top:8px}
.st{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-size:9.5px;color:#334155}.st i{width:6px;height:6px;border-radius:50%;display:inline-block}
.gran{display:flex;justify-content:space-between;align-items:center;margin-top:20px;padding:12px 16px;border-radius:8px;background:#1D2E73;color:#fff}.gran b{font-size:15px}.gran span{font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;opacity:.85}
.firmas{display:grid;grid-template-columns:repeat(3,1fr);gap:26px;margin-top:46px}.firmas div{border-top:1px solid #94a3b8;padding-top:5px;text-align:center;font-size:9.5px;color:#475569}.firmas b{display:block;color:#0f172a;font-size:10px}
.nota{margin-top:14px;font-size:9.5px;color:#64748b}.vacio{border:1px dashed #e2e8f0;border-radius:8px;padding:14px;text-align:center;color:#94a3b8}
.pie{display:flex;justify-content:space-between;margin-top:22px;padding-top:8px;border-top:1px solid #f1f5f9;font-size:8.5px;color:#94a3b8}
.barra{position:sticky;top:0;display:flex;justify-content:center;gap:8px;padding:10px;background:#0f172a}.barra button{font:600 12px "Segoe UI",Arial;padding:8px 18px;border-radius:6px;border:0;cursor:pointer;background:#fff;color:#0f172a}.barra button.p{background:#E7402B;color:#fff}
@media print{html,body{background:#fff}.hoja{margin:0;max-width:none;box-shadow:none;padding:0;border-radius:0}.barra{display:none}}
</style></head><body><div class="barra"><button class="p" onclick="window.print()">Imprimir / Guardar PDF</button><button onclick="window.close()">Cerrar</button></div><div class="hoja">
<div class="hd"><div class="marca">HEDMA TECNOCONTROL<small>S.A. de C.V. · Flotilla</small></div><div class="tit"><h1>Comisiones por servicio</h1><div>${E(per)} · ${E(tab[1])}</div></div></div>
<div class="who"><div><span>Mecánico</span><b>${E(comNom())}</b></div><div style="text-align:right"><span>Regla de pago</span><b>${$(COM_MONTO)} por servicio con evidencia</b></div></div>
<div class="kpis">${k('Servicios',vale.length,'con evidencia')}${k('Por autorizar',$(sum(cnt('Por autorizar'))),cnt('Por autorizar').length+' servicio(s)','#B45309')}${k('Por pagar',$(sum(cnt('Autorizada'))),cnt('Autorizada').length+' servicio(s)','#1D4ED8')}${k('Pagado',$(sum(cnt('Pagada'))),cnt('Pagada').length+' servicio(s)','#15803D')}</div>
<h2>Detalle de servicios</h2>
${L.length?`<table><thead><tr><th>Folio</th><th>Evidencia</th><th>Vehículo y servicio</th><th>Trabajo realizado</th><th>Estado</th><th class="r">Comisión</th></tr></thead><tbody>
${L.map(c=>{const s=COM_ESTADOS[c.estado]||COM_ESTADOS['No procede'];return `<tr><td><b>${E(c.folio||'')}</b></td><td style="white-space:nowrap">${comF(c.evidencia_en)}<small>${c.num_fotos||0} foto(s) · ${c.num_videos||0} video(s)</small></td><td><b>ECO ${E(c.eco||'—')}</b><small>${E(c.tipo_servicio||'')}${c.taller?' · Taller '+E(c.taller):''}</small></td><td>${E(String(c.evidencia_texto||'—').slice(0,140))}${c.estado==='Pagada'?`<small>Pagada ${comF(c.pagado_en)}${c.referencia_pago?' · Ref. '+E(c.referencia_pago):''}</small>`:c.estado==='No procede'?`<small>Motivo: ${E(c.motivo||'')}</small>`:''}</td><td><span class="st"><i style="background:${s.c}"></i>${E(c.estado)}</span></td><td class="r"${c.estado==='No procede'?' style="color:#94a3b8;text-decoration:line-through"':''}>${$(c.monto)}</td></tr>`;}).join('')}
</tbody><tfoot><tr><td colspan="5">Total (sin “No procede”)</td><td class="r">${$(sum(vale))}</td></tr></tfoot></table>`:'<div class="vacio">No hay comisiones en este filtro.</div>'}
<div style="page-break-inside:avoid"><div class="gran"><span>Total de comisiones del periodo</span><b>${$(sum(vale))}</b></div>
<div class="nota">Cada comisión corresponde a un servicio de Flotilla en el que el mecánico subió desde la app la descripción del trabajo y sus fotos o videos de evidencia.</div>
<div class="firmas"><div><b>Recibí de conformidad</b>${E(comNom())}</div><div><b>Autorizó</b>Flotilla / Gerencia Administrativa</div><div><b>Pagó</b>Departamento de Pagos</div></div>
<div class="pie"><span>Generado desde el Portal Operativo Tecnocontrol</span><span>${new Date().toLocaleString('es-MX',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</span></div></div>
</div><script>window.addEventListener("load",function(){setTimeout(function(){window.print();},450);});<\/script></body></html>`);
  w.document.close();
};
})();
