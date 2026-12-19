// ══════════════════════════════════════════════════════════════
// flotilla-os.js — Órdenes de servicio CHH en la app de técnicos (fase 3, 19-dic-2026)
// El técnico:
//   1) Acepta y firma los talonarios que le entregó Operaciones.
//   2) Captura cada O.S. en papel (número rojo CHH) con los datos de la hoja,
//      las piezas que usó de SU almacén de Aspel y la foto de la hoja sellada.
//   3) Avisa si canceló una hoja (foto + motivo).
//   4) Ve en qué paso va cada O.S. que capturó.
// Del almacén solo ve clave, descripción, línea y existencia: nunca costos ni precios.
// Archivo independiente: no modifica flotilla-movil.js; pone su botón solo en el
// encabezado de la app, junto al botón de usuario.
// Tablas (Supabase, fase 1): ops_os_talonarios, ops_os, ops_os_partidas,
// ops_tecnico_almacen, vista ops_os_existencias_tecnico; estaciones_servicio.
// ══════════════════════════════════════════════════════════════
(function(){
'use strict';
if(window.__flOsCargado)return; window.__flOsCargado=true;

const NAVY='#1D2E73', RED='#E7402B', EMPRESA=1, BUCKET='ops-evidencias', PAG=15;
const ESTADO={
  asignada:['Sin usar','#64748B','#F1F5F9'], capturada:['Enviada a revisión','#1D4ED8','#DBEAFE'], en_revision:['Revisada','#7C3AED','#EDE9FE'],
  autorizada:['Autorizada','#0E7490','#CFFAFE'], enviada_almacen:['En Almacén','#B45309','#FEF3C7'], conciliada:['Terminada','#15803D','#DCFCE7'],
  diferencia:['Con diferencia','#B91C1C','#FEE2E2'], cancelada:['Cancelada','#991B1B','#FEE2E2'], extraviada:['Extraviada','#9A3412','#FFEDD5'], devuelta:['Devuelta','#475569','#E2E8F0']
};

// ── Utilerías ──
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const alfa=(a,b)=>String(a||'').localeCompare(String(b||''),'es',{sensitivity:'base'});
const svg=(d,s)=>'<svg width="'+(s||16)+'" height="'+(s||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const IC={
  hoja:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5',
  x:'M18 6L6 18M6 6l12 12', ok:'M20 6L9 17l-5-5', mas:'M12 5v14M5 12h14', menos:'M5 12h14',
  cam:'M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  buscar:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3', borrar:'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6',
  alerta:'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z', firma:'M3 17c3-4 5-6 7-6s1 4 3 4 3-3 5-3 2 2 3 2M3 21h18'
};
const yoEmail=()=>String((window.auth&&window.auth.currentUser&&window.auth.currentUser.email)||'').toLowerCase().trim();
const esApp=()=>!!document.getElementById('fm-content');
function B(){const b=window.tcFlSb;if(!b||!b._rest)throw new Error('La conexión todavía no está lista. Espera unos segundos e inténtalo de nuevo.');return b;}
function R(path,opts){try{return B()._rest(path,opts);}catch(e){return Promise.reject(e);}}
const enc=encodeURIComponent;
function toast(msg,tipo){
  const t=document.createElement('div');t.className='fos-toast'+(tipo==='err'?' err':'');t.textContent=msg;
  document.body.appendChild(t);setTimeout(()=>t.classList.add('on'),10);setTimeout(()=>{t.classList.remove('on');setTimeout(()=>t.remove(),300);},tipo==='err'?5000:3200);
}
const fFecha=x=>{if(!x)return '—';const d=new Date(String(x).length===10?x+'T12:00:00':x);return isNaN(d)?esc(x):d.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'});};
const hoyISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const badge=e=>{const x=ESTADO[e]||[e,'#475569','#F1F5F9'];return '<span class="fos-bdg" style="color:'+x[1]+';background:'+x[2]+'">'+esc(x[0])+'</span>';};

// ── Estado ──
const S={tec:null,alm:null,talonarios:[],os:[],exist:null,tab:'capturar',f:null,pag:1,q:'',buscando:false,c:null,pzDest:'f'};

// ── Estilos ──
function css(){
  if(document.getElementById('fos-css'))return;
  const s=document.createElement('style');s.id='fos-css';s.textContent=[
'.fos-ov{position:fixed;inset:0;background:rgba(10,22,40,.55);z-index:100001;display:flex;align-items:flex-end;justify-content:center;font-family:inherit}',
'.fos-md{background:#fff;border-radius:18px 18px 0 0;width:100%;max-width:760px;height:96vh;display:flex;flex-direction:column;overflow:hidden;color:#0A1628}',
'@media(min-width:700px){.fos-ov{align-items:center;padding:16px}.fos-md{border-radius:16px;height:92vh}}',
'.fos-hd{display:flex;align-items:center;gap:12px;padding:14px 16px;border-bottom:1px solid #E2E8F0}',
'.fos-av{width:40px;height:40px;border-radius:11px;background:'+NAVY+';color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
'.fos-t{font-size:16px;font-weight:900}.fos-s{font-size:12px;color:#64748B;margin-top:1px}',
'.fos-x{margin-left:auto;border:0;background:#F1F5F9;border-radius:9px;width:36px;height:36px;color:#475569;display:flex;align-items:center;justify-content:center;flex-shrink:0}',
'.fos-tabs{display:flex;border-bottom:1px solid #E2E8F0;padding:0 8px;overflow-x:auto}',
'.fos-tab{background:none;border:0;border-bottom:3px solid transparent;padding:11px 10px;font:800 13px inherit;font-family:inherit;color:#64748B;white-space:nowrap;display:flex;gap:6px;align-items:center}',
'.fos-tab.on{color:'+NAVY+';border-bottom-color:'+RED+'}.fos-tab em{font-style:normal;font-size:10.5px;background:'+RED+';color:#fff;border-radius:100px;padding:1px 7px}',
'.fos-bd{padding:14px 16px;overflow:auto;flex:1}',
'.fos-ft{padding:12px 16px calc(env(safe-area-inset-bottom,0px) + 12px);border-top:1px solid #E2E8F0;display:flex;gap:8px}',
'.fos-b{height:44px;border:1.5px solid #E2E8F0;background:#fff;border-radius:11px;padding:0 14px;font:800 13.5px inherit;font-family:inherit;color:#334155;display:inline-flex;align-items:center;gap:7px;justify-content:center}',
'.fos-b.pri{background:'+NAVY+';border-color:'+NAVY+';color:#fff}.fos-b.rojo{background:'+RED+';border-color:'+RED+';color:#fff}.fos-b:disabled{opacity:.5}.fos-b.full{flex:1}.fos-b.chico{height:34px;font-size:12px;padding:0 10px}',
'.fos-lbl{display:block;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:#64748B;margin:12px 0 5px}',
'.fos-in{width:100%;box-sizing:border-box;height:44px;border:1.5px solid #E2E8F0;border-radius:10px;padding:0 12px;font:15px inherit;font-family:inherit;color:#0A1628;background:#fff}',
'textarea.fos-in{height:auto;min-height:72px;padding:10px 12px;resize:vertical}.fos-in:focus{outline:none;border-color:'+NAVY+'}',
'.fos-2{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
'.fos-num{display:flex;align-items:center;gap:10px;background:#FEF2F2;border:1.5px solid #FECACA;border-radius:12px;padding:10px 12px}',
'.fos-num b{font-size:22px;color:'+RED+';font-weight:900;letter-spacing:.02em}.fos-num small{display:block;font-size:12px;color:#7F1D1D}',
'.fos-aviso{background:#FFFBEB;border:1px solid #FDE68A;color:#92400E;border-radius:10px;padding:9px 11px;font-size:12.5px;margin-top:8px;display:flex;gap:7px}',
'.fos-ayuda{background:#EEF2FF;border:1px solid #C7D2FE;color:#312E81;border-radius:10px;padding:9px 11px;font-size:12.5px;margin-bottom:10px;line-height:1.45}',
'.fos-op{display:flex;align-items:center;gap:10px;border:1.5px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:6px;background:#fff;width:100%;text-align:left;font-family:inherit}',
'.fos-op b{display:block;font-size:13.5px;color:#0A1628}.fos-op small{display:block;font-size:11.5px;color:#64748B}',
'.fos-pz{display:flex;align-items:center;gap:8px;border:1px solid #E2E8F0;border-radius:11px;padding:9px 10px;margin-bottom:6px}',
'.fos-pz .m{flex:1;min-width:0}.fos-pz b{display:block;font-size:13px}.fos-pz small{display:block;font-size:11.5px;color:#64748B}',
'.fos-cant{display:flex;align-items:center;gap:4px}.fos-cant input{width:56px;height:36px;text-align:center;border:1.5px solid #CBD5E1;border-radius:8px;font:800 14px inherit;font-family:inherit}',
'.fos-cant button{width:34px;height:36px;border:1.5px solid #CBD5E1;background:#fff;border-radius:8px;color:'+NAVY+';display:flex;align-items:center;justify-content:center}',
'.fos-foto{border:2px dashed #94A3B8;border-radius:12px;background:#F8FAFD;min-height:130px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;color:#475569;font-weight:800;font-size:13px;width:100%;font-family:inherit}',
'.fos-foto img{max-width:100%;max-height:260px;border-radius:10px}',
'.fos-row{display:flex;align-items:center;gap:10px;border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:6px;background:#fff;width:100%;text-align:left;font-family:inherit}',
'.fos-row b.n{color:'+RED+';font-size:14px;min-width:78px}.fos-row .m{flex:1;min-width:0}.fos-row small{display:block;font-size:11.5px;color:#64748B}',
'.fos-bdg{display:inline-flex;align-items:center;font-size:11px;font-weight:800;border-radius:100px;padding:3px 9px;white-space:nowrap}',
'.fos-empty{text-align:center;padding:30px 14px;color:#94A3B8;font-size:13px}.fos-empty b{display:block;color:#475569;font-size:14px;margin-bottom:4px}',
'.fos-sk{height:52px;border-radius:12px;margin-bottom:6px;background:linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 37%,#F1F5F9 63%);background-size:400% 100%;animation:fosSk 1.3s ease infinite}',
'@keyframes fosSk{0%{background-position:100% 50%}100%{background-position:0 50%}}',
'.fos-firma{border:1.5px dashed #94A3B8;border-radius:12px;background:#F8FAFD;touch-action:none;width:100%;height:150px;display:block}',
'.fos-pag{display:flex;justify-content:center;align-items:center;gap:8px;margin-top:8px;font-size:12px;color:#64748B}',
'.fos-toast{position:fixed;left:50%;bottom:90px;transform:translate(-50%,20px);background:#0A1628;color:#fff;padding:11px 16px;border-radius:10px;font-size:13px;font-weight:700;z-index:100100;opacity:0;transition:.25s;max-width:90vw;text-align:center}',
'.fos-toast.on{opacity:1;transform:translate(-50%,0)}.fos-toast.err{background:#B91C1C}',
'.fos-app-ic{position:relative;width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;margin-right:6px;flex-shrink:0;padding:0}',
'.fos-app-ic i{position:absolute;top:-3px;right:-3px;min-width:15px;height:15px;border-radius:100px;background:'+RED+';color:#fff;font:900 9.5px/15px inherit;font-family:inherit;font-style:normal;text-align:center;padding:0 3px}'
].join('\n');document.head.appendChild(s);
}

// ── Datos ──
async function cargarTecnico(){
  const correo=yoEmail();if(!correo)return null;
  const r=await R('ops_docs?coleccion=eq.ops_tecnicos&datos->>correo=ilike.'+enc(correo)+'&select=doc_id,datos');
  const t=(r||[]).find(x=>!(x.datos&&x.datos.fechaBaja))||(r||[])[0];
  S.tec=t?{id:t.doc_id,nombre:(t.datos&&t.datos.nombre)||correo}:null;
  return S.tec;
}
async function cargarTodo(){
  if(!S.tec)await cargarTecnico();
  if(!S.tec)return;
  const id=enc(S.tec.id);
  const r=await Promise.all([
    R('ops_os_talonarios?tecnico_id=eq.'+id+'&select=*&order=del_num.asc'),
    R('ops_os?tecnico_id=eq.'+id+'&select=id,serie,numero,folio,estado,estado_cobro,talonario_id,fecha_servicio,estacion_nombre,razon_social,capturado_en,motivo_cancelacion,fuera_consecutivo&order=numero.asc&limit=5000'),
    R('ops_tecnico_almacen?tecnico_id=eq.'+id+'&select=cve_alm,empresa')
  ]);
  S.talonarios=(r[0]||[]).filter(t=>t.estatus!=='cancelado');S.os=r[1]||[];S.alm=(r[2]&&r[2][0])?r[2][0].cve_alm:null;
}
async function cargarExistencias(){
  if(S.exist||!S.alm)return;
  S.exist=await R('ops_os_existencias_tecnico?empresa=eq.'+EMPRESA+'&cve_alm=eq.'+S.alm+'&select=clave,descripcion,linea,existencia&order=descripcion.asc&limit=3000')||[];
}
const libres=()=>S.os.filter(o=>o.estado==='asignada'&&talonarioAceptado(o.talonario_id)).sort((a,b)=>a.numero-b.numero);
const talonarioAceptado=id=>{const t=S.talonarios.find(x=>x.id===id);return !!(t&&t.aceptado_en);};
const porAceptar=()=>S.talonarios.filter(t=>!t.aceptado_en);

// ── Subir foto (se achica para que suba rápido) ──
function achicar(file,max){
  return new Promise((ok,mal)=>{
    const img=new Image(),u=URL.createObjectURL(file);
    img.onload=()=>{let w=img.naturalWidth,h=img.naturalHeight,k=Math.min(1,(max||1800)/Math.max(w,h));const c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>b?ok(b):mal(new Error('No se pudo leer la foto')),'image/jpeg',0.85);};
    img.onerror=()=>{URL.revokeObjectURL(u);ok(file);};
    img.src=u;
  });
}
async function subirFoto(file,ruta){
  const b=B(),blob=await achicar(file);
  const r=await fetch(b._url+'/storage/v1/object/'+BUCKET+'/'+ruta.split('/').map(enc).join('/'),{method:'POST',headers:b._hdr({'Content-Type':'image/jpeg'}),body:blob});
  if(!r.ok){let t='';try{t=await r.text();}catch(e){}throw new Error('No se pudo subir la foto ('+r.status+') '+t.slice(0,120));}
  return ruta;
}

// ── Ventana ──
function modal(id,html){
  css();let o=document.getElementById(id);if(o)o.remove();
  o=document.createElement('div');o.className='fos-ov';o.id=id;o.innerHTML='<div class="fos-md">'+html+'</div>';
  document.body.appendChild(o);return o;
}
const cabecera=(ic,t,s,cerrar)=>'<div class="fos-hd"><div class="fos-av">'+svg(ic,20)+'</div><div><div class="fos-t">'+t+'</div><div class="fos-s">'+s+'</div></div><button class="fos-x" title="Cerrar" aria-label="Cerrar" onclick="'+cerrar+'">'+svg(IC.x,18)+'</button></div>';

window.flOsAbrir=async function(tab){
  if(tab)S.tab=tab;
  modal('fos-main',cabecera(IC.hoja,'Órdenes de servicio','Tus hojas CHH de número rojo',"flOsCerrar()")+'<div class="fos-tabs" id="fos-tabs"></div><div class="fos-bd" id="fos-bd"><div class="fos-sk"></div><div class="fos-sk"></div><div class="fos-sk"></div></div><div class="fos-ft" id="fos-ft" style="display:none"></div>');
  try{await cargarTodo();}catch(e){document.getElementById('fos-bd').innerHTML='<div class="fos-empty"><b>No se pudo cargar</b>'+esc(e.message)+'</div>';return;}
  if(!S.tec){document.getElementById('fos-bd').innerHTML='<div class="fos-empty"><b>No encontramos tu perfil de técnico</b>Pide a Operaciones que revise que tu correo esté bien escrito en tu ficha de técnico.</div>';return;}
  if(porAceptar().length&&S.tab==='capturar')S.tab='talonarios';
  pintar();
};
window.flOsCerrar=function(){const o=document.getElementById('fos-main');if(o)o.remove();S.f=null;actualizarBoton();};
window.flOsTab=function(t){S.tab=t;S.pag=1;pintar();};

function pintar(){
  const tabs=[['capturar','Capturar O.S.',0],['mias','Mis O.S.',0],['talonarios','Mis talonarios',porAceptar().length]];
  document.getElementById('fos-tabs').innerHTML=tabs.map(t=>'<button class="fos-tab'+(S.tab===t[0]?' on':'')+'" onclick="flOsTab(\''+t[0]+'\')">'+t[1]+(t[2]?'<em>'+t[2]+'</em>':'')+'</button>').join('');
  const ft=document.getElementById('fos-ft');ft.style.display='none';ft.innerHTML='';
  const bd=document.getElementById('fos-bd');
  if(S.tab==='talonarios')bd.innerHTML=vTalonarios();
  else if(S.tab==='mias')bd.innerHTML=vMias();
  else vCapturar(bd,ft);
}

// ── Mis talonarios ──
function vTalonarios(){
  if(!S.talonarios.length)return '<div class="fos-empty"><b>No tienes talonarios</b>Cuando Operaciones te entregue uno, aparecerá aquí para que lo aceptes.</div>';
  return '<div class="fos-ayuda">Revisa que los números del talonario que recibiste sean los mismos que aquí. Si están bien, acéptalo con tu firma. Hasta que lo aceptes no puedes capturar sus hojas.</div>'+
    S.talonarios.map(t=>{
      const hojas=S.os.filter(o=>o.talonario_id===t.id),usadas=hojas.filter(o=>o.estado!=='asignada').length;
      return '<div class="fos-op" style="display:block"><div style="display:flex;align-items:center;gap:10px"><div style="flex:1"><b>'+esc(t.serie)+' '+t.del_num+' a '+t.al_num+'</b><small>Entregado '+fFecha(t.entregado_en)+(t.entregado_por?' por '+esc(t.entregado_por):'')+' · '+usadas+' de '+hojas.length+' usadas</small></div>'+
        (t.aceptado_en?'<span class="fos-bdg" style="color:#15803D;background:#DCFCE7">Aceptado</span>':'<button class="fos-b pri chico" onclick="flOsAceptar('+t.id+')">'+svg(IC.firma,15)+' Aceptar y firmar</button>')+'</div></div>';
    }).join('');
}
window.flOsAceptar=function(id){
  const t=S.talonarios.find(x=>x.id===id);if(!t)return;
  modal('fos-firma',cabecera(IC.firma,'Aceptar talonario',esc(t.serie)+' '+t.del_num+' a '+t.al_num,"document.getElementById('fos-firma').remove()")+
    '<div class="fos-bd"><div class="fos-ayuda">Al firmar confirmas que recibiste las hojas <b>'+esc(t.serie)+' '+t.del_num+'</b> a la <b>'+t.al_num+'</b> ('+(t.al_num-t.del_num+1)+' hojas) y que eres responsable de ellas.</div>'+
    '<label class="fos-lbl">Firma con tu dedo</label><canvas id="fos-cv" class="fos-firma"></canvas><button class="fos-b chico" style="margin-top:6px" onclick="flOsFirmaBorrar()">'+svg(IC.borrar,14)+' Borrar firma</button></div>'+
    '<div class="fos-ft"><button class="fos-b full" onclick="document.getElementById(\'fos-firma\').remove()">Cancelar</button><button class="fos-b pri full" id="fos-acep" onclick="flOsAceptarOk('+id+')">'+svg(IC.ok,16)+' Acepto</button></div>');
  firmaPad(document.getElementById('fos-cv'));
};
let _firmaVacia=true;
function firmaPad(cv){
  const r=cv.getBoundingClientRect(),k=window.devicePixelRatio||1;cv.width=r.width*k;cv.height=r.height*k;
  const g=cv.getContext('2d');g.scale(k,k);g.lineWidth=2.2;g.lineCap='round';g.strokeStyle='#0A1628';_firmaVacia=true;
  let on=false;const p=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
  cv.onpointerdown=e=>{on=true;_firmaVacia=false;const [x,y]=p(e);g.beginPath();g.moveTo(x,y);cv.setPointerCapture(e.pointerId);};
  cv.onpointermove=e=>{if(!on)return;const [x,y]=p(e);g.lineTo(x,y);g.stroke();};
  cv.onpointerup=cv.onpointercancel=()=>{on=false;};
}
window.flOsFirmaBorrar=function(){const cv=document.getElementById('fos-cv');if(cv)firmaPad(cv);};
window.flOsAceptarOk=async function(id){
  if(_firmaVacia)return toast('Falta tu firma.','err');
  const btn=document.getElementById('fos-acep');btn.disabled=true;
  try{
    const firma=document.getElementById('fos-cv').toDataURL('image/png');
    await R('ops_os_talonarios?id=eq.'+id,{method:'PATCH',body:{aceptado_en:new Date().toISOString(),firma_tecnico:firma,estatus:'aceptado'},headers:{Prefer:'return=minimal'}});
    document.getElementById('fos-firma').remove();toast('Talonario aceptado.');
    await cargarTodo();if(!porAceptar().length)S.tab='capturar';pintar();
  }catch(e){btn.disabled=false;toast('No se pudo guardar: '+e.message,'err');}
};

// ── Mis O.S. ──
function vMias(){
  const q=norm(S.q);
  const l=S.os.filter(o=>o.estado!=='asignada').filter(o=>!q||norm([o.folio,o.numero,o.estacion_nombre,o.razon_social].join(' ')).includes(q)).sort((a,b)=>b.numero-a.numero);
  const pags=Math.max(1,Math.ceil(l.length/PAG));if(S.pag>pags)S.pag=pags;
  const h='<input class="fos-in" placeholder="Busca por número o estación" value="'+esc(S.q)+'" oninput="flOsBuscar(this.value)" style="margin-bottom:10px">';
  if(!S.os.some(o=>o.estado!=='asignada'))return h+'<div class="fos-empty"><b>Todavía no capturas ninguna O.S.</b>Cuando captures la primera, aquí verás en qué paso va.</div>';
  if(!l.length)return h+'<div class="fos-empty"><b>Sin resultados</b>Prueba con otro dato.</div>';
  return h+l.slice((S.pag-1)*PAG,S.pag*PAG).map(o=>'<button class="fos-row" onclick="flOsVer('+o.id+')"><b class="n">'+esc(o.folio||(o.serie+' '+o.numero))+'</b><div class="m">'+esc(o.estacion_nombre||o.razon_social||'')+'<small>'+(o.estado==='cancelada'?esc(o.motivo_cancelacion||''):fFecha(o.fecha_servicio))+'</small></div>'+badge(o.estado)+'</button>').join('')+
    (pags>1?'<div class="fos-pag"><button class="fos-b chico" '+(S.pag<=1?'disabled':'')+' onclick="flOsPag(-1)">Anterior</button><span>Página '+S.pag+' de '+pags+'</span><button class="fos-b chico" '+(S.pag>=pags?'disabled':'')+' onclick="flOsPag(1)">Siguiente</button></div>':'');
}
window.flOsBuscar=function(t){S.q=t;S.pag=1;const bd=document.getElementById('fos-bd');bd.innerHTML=vMias();const i=bd.querySelector('input');if(i){i.focus();i.setSelectionRange(t.length,t.length);}};
window.flOsPag=function(n){S.pag+=n;pintar();};
window.flOsVer=async function(id){
  const o=S.os.find(x=>x.id===id);if(!o)return;
  modal('fos-ver',cabecera(IC.hoja,esc(o.folio||(o.serie+' '+o.numero)),'Detalle de tu orden de servicio',"document.getElementById('fos-ver').remove()")+'<div class="fos-bd" id="fos-ver-bd"><div class="fos-sk"></div><div class="fos-sk"></div></div>');
  try{
    const r=await Promise.all([R('ops_os?id=eq.'+id+'&select=folio,estado,fecha_servicio,hora_inicio,hora_fin,tipo_servicio,estacion_nombre,razon_social,ciudad,contacto,trabajo_realizado,observaciones,motivo_cancelacion,motivo_fuera_consecutivo'),R('ops_os_partidas?os_id=eq.'+id+'&select=cve_art,descripcion,linea,cantidad,cantidad_revisada&order=id.asc')]);
    const x=(r[0]||[])[0]||o,p=r[1]||[];
    const dato=(t,v)=>v?'<div style="margin-bottom:8px"><span class="fos-lbl" style="margin:0">'+t+'</span>'+esc(v)+'</div>':'';
    document.getElementById('fos-ver-bd').innerHTML='<div style="margin-bottom:12px">'+badge(x.estado)+'</div>'+dato('Estación',x.estacion_nombre)+dato('Razón social',x.razon_social)+dato('Fecha',fFecha(x.fecha_servicio))+dato('Horario',[x.hora_inicio,x.hora_fin].filter(Boolean).map(h=>String(h).slice(0,5)).join(' a '))+dato('Tipo',x.tipo_servicio==='garantia'?'Garantía':x.tipo_servicio==='ordinario'?'Ordinario':'')+dato('Contacto',x.contacto)+dato('Trabajo realizado',x.trabajo_realizado)+dato('Observaciones',x.observaciones)+dato('Motivo',x.motivo_cancelacion)+dato('Por qué se usó fuera de orden',x.motivo_fuera_consecutivo)+
      '<span class="fos-lbl">Piezas</span>'+(p.length?p.map(z=>'<div class="fos-pz"><div class="m"><b>'+esc(z.descripcion||z.cve_art)+'</b><small>'+esc(z.cve_art)+(z.linea?' · '+esc(z.linea):'')+'</small></div><b>'+esc(z.cantidad_revisada!=null&&Number(z.cantidad_revisada)!==Number(z.cantidad)?z.cantidad_revisada+' (capturaste '+z.cantidad+')':z.cantidad)+'</b></div>').join(''):'<div style="font-size:13px;color:#64748B">Sin piezas.</div>');
  }catch(e){document.getElementById('fos-ver-bd').innerHTML='<div class="fos-empty"><b>No se pudo cargar</b>'+esc(e.message)+'</div>';}
};

// ── Capturar O.S. ──
function nuevoForm(){
  const l=libres();
  return {os_id:l[0]?l[0].id:null,motivo_salto:'',fecha_servicio:hoyISO(),hora_inicio:'',hora_fin:'',tipo_servicio:'ordinario',estacion:null,estacion_nombre:'',razon_social:'',ciudad:'',contacto:'',no_vehiculo:'',trabajo_realizado:'',observaciones:'',piezas:[],foto:null,fotoUrl:null};
}
function vCapturar(bd,ft){
  const l=libres();
  if(!S.f)S.f=nuevoForm();
  if(S.f.os_id&&!l.some(o=>o.id===S.f.os_id))S.f.os_id=l[0]?l[0].id:null;
  if(!l.length){bd.innerHTML='<div class="fos-empty"><b>No tienes hojas disponibles</b>'+(porAceptar().length?'Primero acepta tu talonario en «Mis talonarios».':'Pide a Operaciones que te entregue un talonario nuevo.')+'</div>';return;}
  const f=S.f,os=l.find(o=>o.id===f.os_id),menor=l[0],salto=os&&os.numero>menor.numero;
  const v=(k,t,tipo,ph)=>'<label class="fos-lbl">'+t+'</label><input class="fos-in" type="'+(tipo||'text')+'" value="'+esc(f[k])+'" placeholder="'+esc(ph||'')+'" oninput="flOsCampo(\''+k+'\',this.value)">';
  bd.innerHTML='<div class="fos-ayuda"><b>Lo normal es llenar la O.S. al cerrar tu servicio</b> (en Mis servicios, «Cerrar servicio»): así queda ligada al servicio con sus evidencias. Usa esta pantalla solo si la hoja no es de un servicio que tengas en la app.</div>'+
    '<label class="fos-lbl" style="margin-top:0">¿Por qué no es de un servicio de la app?</label><textarea class="fos-in" placeholder="Ej. servicio que me pidieron por teléfono y no me programaron" oninput="flOsCampo(\'sin_servicio\',this.value)">'+esc(f.sin_servicio||'')+'</textarea>'+
    '<label class="fos-lbl" style="margin-top:0">Número rojo de la hoja</label><div class="fos-num"><div style="flex:1"><b>'+esc(os?os.serie+' '+os.numero:'—')+'</b><small>Te toca usar la '+menor.numero+'. Tienes '+l.length+' hojas disponibles.</small></div>'+
    '<select class="fos-in" style="width:auto;height:38px" onchange="flOsCampo(\'os_id\',Number(this.value),1)">'+l.map(o=>'<option value="'+o.id+'"'+(o.id===f.os_id?' selected':'')+'>'+o.numero+'</option>').join('')+'</select></div>'+
    (salto?'<div class="fos-aviso">'+svg(IC.alerta,16)+'<div>Estás usando la <b>'+os.numero+'</b> pero la <b>'+menor.numero+'</b> sigue sin usar. Escribe por qué (por ejemplo: se la di a un compañero, se rompió, la usé en otra estación).<textarea class="fos-in" style="margin-top:6px" oninput="flOsCampo(\'motivo_salto\',this.value)">'+esc(f.motivo_salto)+'</textarea></div></div>':'')+
    '<label class="fos-lbl">Estación</label>'+(f.estacion||f.estacion_nombre?'<div class="fos-op"><div style="flex:1"><b>'+esc(f.estacion_nombre)+'</b><small>'+esc([f.razon_social,f.ciudad].filter(Boolean).join(' · '))+'</small></div><button class="fos-b chico" onclick="flOsEstQuitar()">Cambiar</button></div>':
      '<input class="fos-in" id="fos-est-q" placeholder="Escribe el nombre, razón social o PL" oninput="flOsEstBuscar(this.value)"><div id="fos-est-res"></div>')+
    '<div class="fos-2"><div>'+v('fecha_servicio','Fecha','date')+'</div><div><label class="fos-lbl">Tipo</label><select class="fos-in" onchange="flOsCampo(\'tipo_servicio\',this.value)"><option value="ordinario"'+(f.tipo_servicio==='ordinario'?' selected':'')+'>Ordinario</option><option value="garantia"'+(f.tipo_servicio==='garantia'?' selected':'')+'>Garantía</option></select></div></div>'+
    '<div class="fos-2"><div>'+v('hora_inicio','Hora de inicio','time')+'</div><div>'+v('hora_fin','Hora de término','time')+'</div></div>'+
    '<div class="fos-2"><div>'+v('contacto','Quién te atendió','text','Nombre')+'</div><div>'+v('no_vehiculo','No. de vehículo (ECO)','text')+'</div></div>'+
    '<label class="fos-lbl">Trabajo realizado</label><textarea class="fos-in" oninput="flOsCampo(\'trabajo_realizado\',this.value)" placeholder="Qué hiciste, igual que en la hoja">'+esc(f.trabajo_realizado)+'</textarea>'+
    '<label class="fos-lbl">Observaciones</label><textarea class="fos-in" oninput="flOsCampo(\'observaciones\',this.value)">'+esc(f.observaciones)+'</textarea>'+
    '<label class="fos-lbl">Piezas que usaste de tu almacén</label><div id="fos-pz">'+piezasHTML()+'</div>'+
    '<label class="fos-lbl">Foto de la hoja con el sello</label><button class="fos-foto" onclick="flOsFoto()">'+(f.fotoUrl?'<img src="'+f.fotoUrl+'" alt="Foto de la hoja">':svg(IC.cam,28)+'Tomar foto de la hoja')+'</button>'+
    '<div style="margin-top:18px;text-align:center"><button class="fos-b chico" style="color:'+RED+';border-color:#FECACA" onclick="flOsCancelarHoja()">Esta hoja se canceló o se echó a perder</button></div>';
  ft.style.display='flex';ft.innerHTML='<button class="fos-b pri full" id="fos-enviar" onclick="flOsEnviar()">'+svg(IC.ok,16)+' Enviar a revisión</button>';
}
window.flOsCampo=function(k,v,repintar){S.f[k]=v;if(repintar)pintar();};

// Estación (catálogo único de estaciones)
let _estT=null;
window.flOsEstBuscar=function(t){
  clearTimeout(_estT);const res=document.getElementById('fos-est-res');
  if(String(t).trim().length<2){res.innerHTML='';return;}
  _estT=setTimeout(async()=>{
    res.innerHTML='<div class="fos-sk" style="height:40px"></div>';
    try{
      const q=String(t).trim().replace(/[,()*%]/g,' ').replace(/\s+/g,' ');
      const l=await R('estaciones_servicio?select=id,nombre_comercial,nombre,razon_social,permiso,municipio&activo=is.true&or=('+['nombre_comercial','nombre','razon_social','permiso','municipio'].map(c=>c+'.ilike.*'+enc(q)+'*').join(',')+')&limit=20');
      const ls=(l||[]).sort((a,b)=>alfa(a.nombre_comercial||a.nombre,b.nombre_comercial||b.nombre));
      window.__fosEst=ls;
      res.innerHTML=(ls.length?ls.map((e,i)=>'<button class="fos-op" onclick="flOsEstElegir('+i+')"><div><b>'+esc(e.nombre_comercial||e.nombre||e.razon_social)+'</b><small>'+esc([e.razon_social,e.permiso,e.municipio].filter(Boolean).join(' · '))+'</small></div></button>').join(''):'<div style="font-size:12.5px;color:#64748B;padding:6px 2px">No aparece.</div>')+
        '<button class="fos-op" onclick="flOsEstLibre()"><div><b>Escribirla a mano</b><small>Si la estación no está en la lista</small></div></button>';
    }catch(e){res.innerHTML='<div style="font-size:12.5px;color:'+RED+'">'+esc(e.message)+'</div>';}
  },350);
};
window.flOsEstElegir=function(i){const e=(window.__fosEst||[])[i];if(!e)return;Object.assign(S.f,{estacion:e,estacion_nombre:e.nombre_comercial||e.nombre||e.razon_social||'',razon_social:e.razon_social||'',ciudad:e.municipio||''});pintar();};
window.flOsEstLibre=function(){
  const n=prompt('Nombre de la estación:',(document.getElementById('fos-est-q')||{}).value||'');if(!n||!n.trim())return;
  const rs=prompt('Razón social (si la sabes):','')||'';const c=prompt('Ciudad:','')||'';
  Object.assign(S.f,{estacion:null,estacion_nombre:n.trim(),razon_social:rs.trim(),ciudad:c.trim()});pintar();
};
window.flOsEstQuitar=function(){Object.assign(S.f,{estacion:null,estacion_nombre:'',razon_social:'',ciudad:''});pintar();};

// Piezas
const dest=d=>d==='c'?S.c:S.f;
function piezasHTML(d){
  d=d||'f';const f=dest(d);
  if(!S.alm)return '<div class="fos-aviso">'+svg(IC.alerta,16)+'<div>No tienes un almacén de Aspel ligado. Pide a Operaciones que lo ligue. Mientras, puedes enviar la O.S. sin piezas.</div></div>';
  return (f.piezas.length?f.piezas.map((p,i)=>'<div class="fos-pz"><div class="m"><b>'+esc(p.descripcion||p.clave)+'</b><small>'+esc(p.clave)+(p.linea?' · '+esc(p.linea):'')+' · tienes '+esc(p.existencia)+'</small></div><div class="fos-cant"><button type="button" title="Menos" onclick="flOsCant(\''+d+'\','+i+',-1)">'+svg(IC.menos,14)+'</button><input type="number" inputmode="decimal" min="0" step="any" value="'+esc(p.cantidad)+'" onchange="flOsCantSet(\''+d+'\','+i+',this.value)"><button type="button" title="Más" onclick="flOsCant(\''+d+'\','+i+',1)">'+svg(IC.mas,14)+'</button></div></div>').join(''):'<div style="font-size:12.5px;color:#64748B;margin-bottom:6px">Sin piezas. Si no usaste piezas, déjalo así.</div>')+
    '<button type="button" class="fos-b full" style="width:100%" onclick="flOsPiezas(\''+d+'\')">'+svg(IC.mas,15)+' Agregar pieza</button>';
}
function repintarPiezas(d){d=d||S.pzDest;const el=document.getElementById(d==='c'?'fos-c-pz':'fos-pz');if(el)el.innerHTML=piezasHTML(d);}
window.flOsCant=function(d,i,n){const f=dest(d),p=f&&f.piezas[i];if(!p)return;p.cantidad=Math.round((Number(p.cantidad)+n)*1000)/1000;if(p.cantidad<=0)f.piezas.splice(i,1);repintarPiezas(d);};
window.flOsCantSet=function(d,i,v){const f=dest(d),p=f&&f.piezas[i];if(!p)return;const n=Number(v);if(!(n>0))f.piezas.splice(i,1);else p.cantidad=n;repintarPiezas(d);};
window.flOsPiezas=async function(d){
  S.pzDest=d||'f';
  modal('fos-pzs',cabecera(IC.buscar,'Agregar pieza','De tu almacén '+esc(S.alm),"document.getElementById('fos-pzs').remove()")+
    '<div class="fos-bd"><input class="fos-in" id="fos-pz-q" placeholder="Busca por clave, descripción o línea" oninput="flOsPzBuscar(this.value)" style="margin-bottom:10px"><div id="fos-pz-l"><div class="fos-sk"></div><div class="fos-sk"></div></div></div>');
  try{await cargarExistencias();}catch(e){document.getElementById('fos-pz-l').innerHTML='<div class="fos-empty"><b>No se pudo cargar tu almacén</b>'+esc(e.message)+'</div>';return;}
  flOsPzBuscar('');
};
window.flOsPzBuscar=function(t){
  const q=norm(t),el=document.getElementById('fos-pz-l');if(!el)return;
  const l=(S.exist||[]).filter(e=>!q||norm(e.clave+' '+e.descripcion+' '+e.linea).includes(q)).sort((a,b)=>alfa(a.descripcion,b.descripcion));
  window.__fosPz=l.slice(0,60);
  el.innerHTML=!S.exist.length?'<div class="fos-empty"><b>Tu almacén está vacío</b>Si usaste piezas que no aparecen, avisa a Operaciones.</div>':
    (l.length?window.__fosPz.map((e,i)=>'<button class="fos-op" onclick="flOsPzElegir('+i+')"><div style="flex:1"><b>'+esc(e.descripcion||e.clave)+'</b><small>'+esc(e.clave)+(e.linea?' · '+esc(e.linea):'')+'</small></div><span class="fos-bdg" style="color:'+(Number(e.existencia)>0?'#15803D':'#B91C1C')+';background:'+(Number(e.existencia)>0?'#DCFCE7':'#FEE2E2')+'">Tienes '+esc(e.existencia)+'</span></button>').join('')+(l.length>60?'<div style="font-size:12px;color:#64748B;text-align:center">Hay más. Escribe más letras para encontrarla.</div>':''):'<div class="fos-empty"><b>No aparece</b>Prueba con otra palabra o con la clave.</div>');
};
window.flOsPzElegir=function(i){
  const e=(window.__fosPz||[])[i];if(!e)return;
  const f=dest(S.pzDest);if(!f)return;
  const ya=f.piezas.find(p=>p.clave===e.clave);
  if(ya)ya.cantidad=Number(ya.cantidad)+1;else f.piezas.push({clave:e.clave,descripcion:e.descripcion,linea:e.linea,existencia:e.existencia,cantidad:1});
  document.getElementById('fos-pzs').remove();repintarPiezas(S.pzDest);toast('Pieza agregada. Ajusta la cantidad si usaste más de una.');
};

// Foto
function elegirFoto(){
  return new Promise(ok=>{const i=document.createElement('input');i.type='file';i.accept='image/*';i.setAttribute('capture','environment');i.onchange=()=>ok(i.files&&i.files[0]?i.files[0]:null);i.click();});
}
window.flOsFoto=async function(){
  const f=await elegirFoto();if(!f)return;
  S.f.foto=f;if(S.f.fotoUrl)URL.revokeObjectURL(S.f.fotoUrl);S.f.fotoUrl=URL.createObjectURL(f);pintar();
};

// Enviar
window.flOsEnviar=async function(){
  const f=S.f,os=libres().find(o=>o.id===f.os_id),menor=libres()[0];
  if(!os)return toast('Elige el número de la hoja.','err');
  if(os.numero>menor.numero&&!String(f.motivo_salto).trim())return toast('Escribe por qué no usaste la '+menor.numero+'.','err');
  if(!f.estacion_nombre)return toast('Falta la estación.','err');
  if(!f.fecha_servicio)return toast('Falta la fecha.','err');
  if(!String(f.trabajo_realizado).trim())return toast('Escribe el trabajo realizado.','err');
  if(!f.foto)return toast('Falta la foto de la hoja con el sello.','err');
  if(String(f.sin_servicio||'').trim().length<5)return toast('Escribe por qué esta hoja no es de un servicio de la app.','err');
  const exceso=f.piezas.filter(p=>Number(p.cantidad)>Number(p.existencia));
  if(exceso.length&&!confirm('En tu almacén no alcanzan: '+exceso.map(p=>p.descripcion||p.clave).join(', ')+'. ¿Las usaste de todos modos? Operaciones lo va a revisar.'))return;
  if(!confirm('¿Enviar la '+os.serie+' '+os.numero+' a revisión? Después ya no la puedes cambiar.'))return;
  const btn=document.getElementById('fos-enviar');btn.disabled=true;btn.textContent='Enviando…';
  let partidasCreadas=false;
  try{
    const ruta='ops/ordenes-servicio/'+os.serie+os.numero+'/hoja-'+Date.now()+'.jpg';
    await subirFoto(f.foto,ruta);
    if(f.piezas.length){
      await R('ops_os_partidas',{method:'POST',body:f.piezas.map(p=>({os_id:os.id,empresa:EMPRESA,cve_art:p.clave,descripcion:p.descripcion||null,linea:p.linea||null,cantidad:Number(p.cantidad),almacen_origen:S.alm})),headers:{Prefer:'return=minimal'}});
      partidasCreadas=true;
    }
    const cambios={estado:'capturada',fecha_servicio:f.fecha_servicio,hora_inicio:f.hora_inicio||null,hora_fin:f.hora_fin||null,tipo_servicio:f.tipo_servicio,
      estacion_id:f.estacion?String(f.estacion.id):null,estacion_nombre:f.estacion_nombre,razon_social:f.razon_social||null,ciudad:f.ciudad||null,contacto:f.contacto||null,no_vehiculo:f.no_vehiculo||null,
      trabajo_realizado:f.trabajo_realizado,observaciones:f.observaciones||null,foto_os_url:ruta,evidencias:[{tipo:'hoja',bucket:BUCKET,ruta:ruta,en:new Date().toISOString()}],
      capturado_en:new Date().toISOString(),motivo_fuera_consecutivo:os.numero>menor.numero?String(f.motivo_salto).trim():null,motivo_sin_servicio:String(f.sin_servicio||'').trim()||null};
    const r=await R('ops_os?id=eq.'+os.id+'&estado=eq.asignada',{method:'PATCH',body:cambios,headers:{Prefer:'return=representation'}});
    if(!r||!r.length)throw new Error('Esta hoja ya no está disponible. Actualiza e inténtalo con otra.');
    try{await R('ops_os_bitacora',{method:'POST',body:{os_id:os.id,accion:'captura_app',usuario:S.tec.nombre,detalle:{piezas:f.piezas.length}},headers:{Prefer:'return=minimal'}});}catch(e){}
    toast(os.serie+' '+os.numero+' enviada a revisión.');
    if(S.f.fotoUrl)URL.revokeObjectURL(S.f.fotoUrl);
    S.f=null;S.exist=null;await cargarTodo();S.tab='mias';pintar();
  }catch(e){
    if(partidasCreadas){try{await R('ops_os_partidas?os_id=eq.'+os.id,{method:'DELETE',headers:{Prefer:'return=minimal'}});}catch(x){}}
    btn.disabled=false;btn.innerHTML=svg(IC.ok,16)+' Enviar a revisión';toast('No se pudo enviar: '+e.message,'err');
  }
};

// Cancelar una hoja (foto + motivo)
window.flOsCancelarHoja=async function(){
  const os=libres().find(o=>o.id===S.f.os_id);if(!os)return;
  if(!confirm('¿Cancelar la hoja '+os.serie+' '+os.numero+'? Se pide foto de la hoja cancelada y el motivo.'))return;
  const motivo=prompt('¿Por qué se canceló? (obligatorio)');if(!motivo||!motivo.trim())return toast('El motivo es obligatorio.','err');
  const foto=await elegirFoto();if(!foto)return toast('Se necesita la foto de la hoja cancelada.','err');
  try{
    const ruta='ops/ordenes-servicio/'+os.serie+os.numero+'/cancelada-'+Date.now()+'.jpg';
    await subirFoto(foto,ruta);
    const r=await R('ops_os?id=eq.'+os.id+'&estado=eq.asignada',{method:'PATCH',body:{estado:'cancelada',estado_cobro:'no_aplica',motivo_cancelacion:motivo.trim(),foto_os_url:ruta,evidencias:[{tipo:'cancelacion',bucket:BUCKET,ruta:ruta,en:new Date().toISOString()}]},headers:{Prefer:'return=representation'}});
    if(!r||!r.length)throw new Error('Esta hoja ya no está disponible.');
    try{await R('ops_os_bitacora',{method:'POST',body:{os_id:os.id,accion:'marcada',usuario:S.tec.nombre,detalle:{estado:'cancelada',motivo:motivo.trim(),desde:'app'}},headers:{Prefer:'return=minimal'}});}catch(e){}
    toast('Hoja '+os.numero+' cancelada.');S.f=null;await cargarTodo();pintar();
  }catch(e){toast('No se pudo cancelar: '+e.message,'err');}
};

// ══════════════ O.S. DENTRO DEL CIERRE DEL SERVICIO (19-dic-2026) ══════════════
// La hoja CHH se llena al cerrar el servicio (flotilla-movil.js, «Cerrar servicio»), así queda
// ligada al servicio programado o al folio, que ya tiene la foto de la hoja y las evidencias.
// flotilla-movil.js solo llama: flOsCierreHTML(f) · flOsCierreIniciar(f) · flOsCierreDatos()
// y, ya guardado el cierre, flOsVincularCierre(datos, servicio).
window.flOsCierreHTML=function(){return '<div id="fos-cierre"></div>';};
window.flOsCierreIniciar=async function(){
  S.c=null;const box=document.getElementById('fos-cierre');if(!box)return;
  css();
  try{if(!S.tec)await cargarTecnico();if(S.tec)await cargarTodo();}catch(e){return;}
  if(!S.tec)return;
  const l=libres();
  if(!l.length){
    box.innerHTML=porAceptar().length?'<div class="fos-aviso" style="margin:-4px 0 12px">'+svg(IC.alerta,16)+'<div>Tienes un talonario CHH sin aceptar. Acéptalo en el botón de hojas (arriba, junto a tu perfil) para poder elegir aquí el número de tu hoja.</div></div>':'';
    return;
  }
  S.c={os_id:null,piezas:[],motivo_salto:'',sinChh:false};
  pintarCierre();
};
function pintarCierre(){
  const box=document.getElementById('fos-cierre');if(!box||!S.c)return;
  const c=S.c,l=libres(),os=l.find(o=>o.id===c.os_id),menor=l[0],salto=os&&os.numero>menor.numero;
  box.innerHTML='<div style="background:#FEF2F2;border:1.5px solid #FECACA;border-radius:12px;padding:10px 12px;margin:-4px 0 12px">'+
    '<div style="font-size:12.5px;font-weight:900;color:#991B1B;margin-bottom:4px">¿Es una hoja CHH de tu talonario?</div>'+
    '<div style="font-size:11.5px;color:#7F1D1D;margin-bottom:8px">Elige el número rojo de la hoja. Se escribe solo arriba y la hoja queda ligada a este servicio. Te toca usar la <b>'+menor.numero+'</b>.</div>'+
    '<select class="fos-in" onchange="flOsCierreHoja(this.value)"><option value="">Elige el número de la hoja…</option>'+
      l.map(o=>'<option value="'+o.id+'"'+(o.id===c.os_id?' selected':'')+'>'+esc(o.serie+' '+o.numero)+(o.id===menor.id?' (la que sigue)':'')+'</option>').join('')+
      '<option value="no"'+(c.sinChh?' selected':'')+'>No es hoja CHH (la escribo a mano arriba)</option></select>'+
    (salto?'<div class="fos-aviso">'+svg(IC.alerta,16)+'<div>Estás usando la <b>'+os.numero+'</b> pero la <b>'+menor.numero+'</b> sigue sin usar. Escribe por qué.<textarea class="fos-in" style="margin-top:6px" oninput="flOsCierreSalto(this.value)">'+esc(c.motivo_salto)+'</textarea></div></div>':'')+
    (os?'<div style="font-size:12.5px;font-weight:900;color:#0A1628;margin:12px 0 6px">Piezas que usaste de tu almacén</div><div style="font-size:11.5px;color:#64748B;margin-bottom:6px">Cuentan como el material de almacén del servicio. Si no usaste piezas, déjalo vacío.</div><div id="fos-c-pz">'+piezasHTML('c')+'</div>':'')+
  '</div>';
  // Si es hoja CHH, el No. de O.S. se llena solo y las preguntas 8 y 9 (material) las cubren las piezas.
  const inp=document.getElementById('fm-term-os'),mat=document.getElementById('fm-term-mat-wrap');
  if(inp){if(os){inp.value=os.serie+' '+os.numero;inp.readOnly=true;inp.style.background='#F1F5F9';}else{if(inp.readOnly)inp.value='';inp.readOnly=false;inp.style.background='#fff';}}
  if(mat)mat.style.display=os?'none':'block';
}
window.flOsCierreHoja=function(v){if(!S.c)return;if(v==='no'){S.c.os_id=null;S.c.sinChh=true;S.c.piezas=[];}else{S.c.os_id=Number(v)||null;S.c.sinChh=false;}pintarCierre();};
window.flOsCierreSalto=function(v){if(S.c)S.c.motivo_salto=v;};
// Lo que se guarda junto con el cierre (también en la cola sin señal). null = no es hoja CHH.
window.flOsCierreDatos=function(){
  const c=S.c;if(!c||!c.os_id)return null;
  const l=libres(),os=l.find(o=>o.id===c.os_id),menor=l[0];
  if(!os)return {error:'La hoja CHH que elegiste ya no está disponible. Elige otra.'};
  if(os.numero>menor.numero&&!String(c.motivo_salto).trim())return {error:'Escribe por qué no usaste la hoja '+menor.numero+' (recuadro rojo de la hoja CHH).'};
  return {os_id:os.id,serie:os.serie,numero:os.numero,alm:S.alm,motivo_salto:os.numero>menor.numero?String(c.motivo_salto).trim():null,
    piezas:c.piezas.map(p=>({clave:p.clave,descripcion:p.descripcion||null,linea:p.linea||null,cantidad:Number(p.cantidad)}))};
};
// Liga la hoja CHH con el servicio ya cerrado. s = {servicioId, titulo, estacion, razonSocial, fecha, trabajo, auxiliar, tecnico, rutasOS}
window.flOsVincularCierre=async function(d,s){
  if(!d||!d.os_id)return {ok:false};
  // ¿Ya quedó ligada (reintento desde la cola sin señal)?
  const ya=await R('ops_os?id=eq.'+d.os_id+'&select=id,estado,servicio_id');
  const x=(ya||[])[0];if(!x)return {ok:false,aviso:'La hoja '+d.serie+' '+d.numero+' no existe.'};
  if(x.servicio_id===s.servicioId)return {ok:true};
  if(x.estado!=='asignada')return {ok:false,aviso:'La hoja '+d.serie+' '+d.numero+' ya estaba usada en otra captura. Avisa a Operaciones.'};
  const ahora=new Date().toISOString();
  const cambios={estado:'capturada',servicio_id:s.servicioId,servicio_titulo:s.titulo||null,fecha_servicio:String(s.fecha||ahora).slice(0,10),
    estacion_nombre:s.estacion||null,razon_social:s.razonSocial||null,trabajo_realizado:s.trabajo||null,observaciones:s.auxiliar?'Técnico auxiliar: '+s.auxiliar:null,
    foto_os_url:(s.rutasOS||[])[0]||null,
    evidencias:[{tipo:'servicio',servicio_id:s.servicioId,en:ahora}].concat((s.rutasOS||[]).map(r=>({tipo:'hoja',bucket:BUCKET,ruta:r,en:ahora}))),capturado_en:ahora,motivo_fuera_consecutivo:d.motivo_salto||null};
  const r=await R('ops_os?id=eq.'+d.os_id+'&estado=eq.asignada',{method:'PATCH',body:cambios,headers:{Prefer:'return=representation'}});
  if(!r||!r.length)return {ok:false,aviso:'La hoja '+d.serie+' '+d.numero+' ya no estaba disponible. Avisa a Operaciones.'};
  if(d.piezas&&d.piezas.length){
    try{await R('ops_os_partidas',{method:'POST',body:d.piezas.map(p=>({os_id:d.os_id,empresa:EMPRESA,cve_art:p.clave,descripcion:p.descripcion,linea:p.linea,cantidad:p.cantidad,almacen_origen:d.alm||null})),headers:{Prefer:'return=minimal'}});}
    catch(e){try{await R('ops_os?id=eq.'+d.os_id,{method:'PATCH',body:{estado:'asignada',servicio_id:null,servicio_titulo:null,capturado_en:null,evidencias:null,foto_os_url:null},headers:{Prefer:'return=minimal'}});}catch(x2){}throw e;}
  }
  try{await R('ops_os_bitacora',{method:'POST',body:{os_id:d.os_id,accion:'captura_cierre',usuario:s.tecnico||(S.tec&&S.tec.nombre)||'App',detalle:{piezas:(d.piezas||[]).length,servicio:s.titulo||s.servicioId}},headers:{Prefer:'return=minimal'}});}catch(e){}
  S.c=null;S.exist=null;
  return {ok:true};
};

// ══════════════ MI ALMACÉN (19-dic-2026) ══════════════
// El técnico ve las piezas de SU almacén de Aspel como en el kiosco: foto, descripción, clave,
// línea y cuántas tiene. Nunca costos ni precios. Las fotos son las mismas del catálogo del
// kiosco (ops_docs: catalogo/productos/imagenes, llave «clave|descripción»).
const MA={q:'',pag:1,fotos:{}};
const MA_PAG=20;
window.flOsMiAlmacen=async function(){
  modal('fos-alm',cabecera(IC.hoja,'Mi almacén','Las piezas que tienes a tu cargo',"document.getElementById('fos-alm').remove()")+
    '<div class="fos-bd" id="fos-alm-bd"><div class="fos-sk"></div><div class="fos-sk"></div><div class="fos-sk"></div></div>');
  const bd=()=>document.getElementById('fos-alm-bd');
  try{
    if(!S.tec)await cargarTecnico();
    if(!S.tec){bd().innerHTML='<div class="fos-empty"><b>No encontramos tu ficha de técnico</b>Pide a Operaciones que revise tu correo en tu ficha.</div>';return;}
    if(S.alm==null)await cargarTodo();
    if(!S.alm){bd().innerHTML='<div class="fos-empty"><b>Todavía no tienes almacén</b>Pide a Operaciones que ligue tu almacén de Aspel.</div>';return;}
    S.exist=null;await cargarExistencias();
  }catch(e){if(bd())bd().innerHTML='<div class="fos-empty"><b>No se pudo cargar tu almacén</b>'+esc(e.message)+'</div>';return;}
  MA.q='';MA.pag=1;pintarAlmacen();
};
function pintarAlmacen(){
  const el=document.getElementById('fos-alm-bd');if(!el)return;
  const q=norm(MA.q);
  const l=(S.exist||[]).filter(e=>Number(e.existencia)>0&&(!q||norm(e.clave+' '+e.descripcion+' '+e.linea).includes(q))).sort((a,b)=>alfa(a.descripcion,b.descripcion));
  const pags=Math.max(1,Math.ceil(l.length/MA_PAG));if(MA.pag>pags)MA.pag=pags;
  const pag=l.slice((MA.pag-1)*MA_PAG,MA.pag*MA_PAG);
  const total=(S.exist||[]).filter(e=>Number(e.existencia)>0).length;
  el.innerHTML='<div class="fos-ayuda" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>Almacén <b>'+esc(S.alm)+'</b> de Aspel</span><b>'+total+' pieza'+(total===1?'':'s')+' distintas</b></div>'+
    '<input class="fos-in" id="fos-alm-q" placeholder="Busca: nombre, clave o línea" value="'+esc(MA.q)+'" oninput="flOsAlmBuscar(this.value)" style="margin-bottom:12px">'+
    (!total?'<div class="fos-empty"><b>Tu almacén está vacío</b>Si tienes piezas que no aparecen, avisa a Operaciones.</div>':
     !l.length?'<div class="fos-empty"><b>No aparece</b>Prueba con otra palabra.</div>':
     '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px">'+pag.map(e=>{
       const f=MA.fotos[e.clave];
       return '<div style="border:1.5px solid #E2E8F0;border-radius:14px;overflow:hidden;background:#fff;display:flex;flex-direction:column">'+
         '<div data-foto="'+esc(e.clave)+'" style="height:110px;background:#F8FAFC;display:flex;align-items:center;justify-content:center;color:#CBD5E1">'+(f?'<img src="'+esc(f)+'" alt="" style="max-width:100%;max-height:110px;object-fit:contain">':svg('M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',34))+'</div>'+
         '<div style="padding:9px 10px;flex:1;display:flex;flex-direction:column;gap:3px">'+
           '<b style="font-size:12.5px;line-height:1.3;color:#0A1628">'+esc(e.descripcion||e.clave)+'</b>'+
           '<small style="font-size:11px;color:#64748B">Clave '+esc(e.clave)+(e.linea?' · '+esc(e.linea):'')+'</small>'+
           '<div style="margin-top:auto;padding-top:6px;display:flex;align-items:baseline;gap:4px"><span style="font-size:22px;font-weight:900;color:'+NAVY+'">'+esc(e.existencia)+'</span><span style="font-size:11px;color:#64748B;font-weight:700">tienes</span></div>'+
         '</div></div>';
     }).join('')+'</div>'+
     (pags>1?'<div class="fos-pag"><button class="fos-b chico" '+(MA.pag<=1?'disabled':'')+' onclick="flOsAlmPag(-1)">Anterior</button><span>Página '+MA.pag+' de '+pags+'</span><button class="fos-b chico" '+(MA.pag>=pags?'disabled':'')+' onclick="flOsAlmPag(1)">Siguiente</button></div>':''));
  cargarFotos(pag.map(e=>e.clave).filter(c=>!(c in MA.fotos)));
}
async function cargarFotos(claves){
  if(!claves.length)return;
  claves.forEach(c=>{MA.fotos[c]=null;});
  try{
    const ors=claves.map(c=>'doc_id.like.'+JSON.stringify(String(c).toLowerCase().replace(/\//g,'_')+'|*')).join(',');
    const r=await R('ops_docs?coleccion=eq.'+enc('catalogo/productos/imagenes')+'&select=doc_id,datos->>imagen&or=('+enc(ors)+')&limit=200');
    (r||[]).forEach(x=>{const c=claves.find(k=>String(x.doc_id).indexOf(String(k).toLowerCase().replace(/\//g,'_')+'|')===0);if(c&&x.imagen&&!MA.fotos[c])MA.fotos[c]=x.imagen;});
  }catch(e){console.warn('[mi almacén] fotos',e);}
  claves.forEach(c=>{
    const f=MA.fotos[c];if(!f)return;
    document.querySelectorAll('[data-foto="'+CSS.escape(c)+'"]').forEach(d=>{d.innerHTML='<img src="'+esc(f)+'" alt="" style="max-width:100%;max-height:110px;object-fit:contain">';});
  });
}
let _maT=null;
window.flOsAlmBuscar=function(t){MA.q=t;MA.pag=1;clearTimeout(_maT);_maT=setTimeout(()=>{pintarAlmacen();const i=document.getElementById('fos-alm-q');if(i){i.focus();i.setSelectionRange(t.length,t.length);}},250);};
window.flOsAlmPag=function(n){MA.pag+=n;pintarAlmacen();const b=document.getElementById('fos-alm-bd');if(b)b.scrollTop=0;};

// ══════════════ BOTÓN EN LA APP (se pone solo) ══════════════
let _revisado=0,_esTec=null;
async function actualizarBoton(){
  const b=document.getElementById('fos-app-btn');if(!b)return;
  const n=porAceptar().length;let i=b.querySelector('i');
  if(n){if(!i){i=document.createElement('i');b.appendChild(i);}i.textContent=n;}else if(i)i.remove();
}
async function botonApp(){
  const u=document.getElementById('fm-user-btn');if(!u||!yoEmail())return;css();
  if(_esTec===null&&Date.now()-_revisado>60000){
    _revisado=Date.now();
    try{await cargarTecnico();_esTec=!!S.tec;if(_esTec){await cargarTodo();}}catch(e){_esTec=null;}
  }
  if(!_esTec)return;
  if(!document.getElementById('fos-app-btn')){
    const b=document.createElement('button');b.className='fos-app-ic';b.id='fos-app-btn';b.title='Órdenes de servicio';b.setAttribute('aria-label','Órdenes de servicio');
    b.innerHTML=svg(IC.hoja,17);b.onclick=()=>window.flOsAbrir();
    u.insertAdjacentElement('beforebegin',b);
    // La vista principal muestra «Mi almacén» y «Mis hojas CHH» solo a técnicos: se vuelve a pintar ya que sabemos que lo es.
    try{const nb=document.getElementById('fm-nb-vehiculo');if(nb&&nb.classList.contains('on')&&typeof window.fmVista==='function'&&!document.querySelector('.fm-ov,.fos-ov'))window.fmVista('vehiculo');}catch(e){}
  }
  actualizarBoton();
}
setInterval(()=>{try{if(esApp())botonApp();}catch(e){}},2000);
console.log('[flotilla-os] Órdenes de servicio CHH en la app listas');
})();
