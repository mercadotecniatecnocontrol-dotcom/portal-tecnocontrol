// ══════════════════════════════════════════════════════════════
// flotilla-informes.js — Informes por entregar en la app de técnicos (22-dic-2026)
// El técnico sube el PDF del informe (hermeticidad, integridad mecánica,
// limpieza de tanque, calibraciones, dictámenes…) aunque el servicio ya
// esté cerrado. Mientras no se sube, el servicio queda «Cerrado – falta informe».
// Archivo independiente: no modifica flotilla-movil.js; pone su botón en el
// encabezado de la app, junto al botón de usuario (como flotilla-os.js).
// Tabla (Supabase): ops_informes (la llena Operaciones › Informes por entregar
// con las remisiones de Aspel). PDF al bucket ops-evidencias/informes/…
// ══════════════════════════════════════════════════════════════
(function(){
'use strict';
if(window.__flInfCargado)return; window.__flInfCargado=true;

const BUCKET='ops-evidencias';
const AVISAR=['magali@tecnocontrol.com.mx','clientes@tecnocontrol.com.mx','ricardo.t@tecnocontrol.com.mx','p.pinedo@tecnocontrol.com.mx'];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const svg=(d,s)=>'<svg width="'+(s||16)+'" height="'+(s||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const IC={inf:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15l3-3 3 3',x:'M18 6L6 18M6 6l12 12'};
const yoEmail=()=>String((window.auth&&window.auth.currentUser&&window.auth.currentUser.email)||'').toLowerCase().trim();
const esApp=()=>!!document.getElementById('fm-content');
function B(){const b=window.tcFlSb;if(!b||!b._rest)throw new Error('La conexión todavía no está lista. Espera unos segundos e inténtalo de nuevo.');return b;}
function R(path,opts){try{return B()._rest(path,opts);}catch(e){return Promise.reject(e);}}
const enc=encodeURIComponent;
const fFecha=x=>{if(!x)return '—';const d=new Date(String(x).length===10?x+'T12:00:00':x);return isNaN(d)?esc(x):d.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'});};
function toast(msg,err){const t=document.createElement('div');t.className='finf-toast'+(err?' err':'');t.textContent=msg;document.body.appendChild(t);setTimeout(()=>t.classList.add('on'),10);setTimeout(()=>{t.classList.remove('on');setTimeout(()=>t.remove(),300);},err?5000:3200);}

const S={tec:null,lista:[],q:'',todos:false};

function css(){
  if(document.getElementById('finf-css'))return;
  const s=document.createElement('style');s.id='finf-css';s.textContent=[
'.finf-ov{position:fixed;inset:0;background:rgba(10,22,40,.55);z-index:100001;display:flex;align-items:flex-end;justify-content:center}',
'.finf-md{background:#fff;border-radius:18px 18px 0 0;width:100%;max-width:760px;height:92vh;display:flex;flex-direction:column;overflow:hidden;color:#0A1628}',
'@media(min-width:700px){.finf-ov{align-items:center;padding:16px}.finf-md{border-radius:16px;height:88vh}}',
'.finf-hd{display:flex;align-items:center;gap:12px;padding:16px 18px;border-bottom:1px solid #E2E8F0}',
'.finf-av{width:38px;height:38px;border-radius:12px;background:#EEF2FF;color:#1D2E73;display:flex;align-items:center;justify-content:center}',
'.finf-t{font-weight:800;font-size:16px}.finf-s{font-size:12.5px;color:#64748B}',
'.finf-x{margin-left:auto;border:0;background:#F1F5F9;border-radius:10px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;color:#0A1628}',
'.finf-bd{flex:1;overflow:auto;padding:14px 16px 24px;background:#F8FAFC}',
'.finf-in{width:100%;box-sizing:border-box;border:1px solid #CBD5E1;border-radius:10px;padding:11px 12px;font:inherit;font-size:15px;margin-bottom:10px;background:#fff}',
'.finf-card{background:#fff;border:1px solid #E2E8F0;border-radius:14px;padding:14px;margin-bottom:10px}',
'.finf-card b.n{font-size:15px}.finf-card .m{font-size:13px;color:#64748B;margin-top:3px}',
'.finf-bdg{display:inline-block;font-size:11.5px;font-weight:700;border-radius:999px;padding:3px 9px;margin-top:8px}',
'.finf-btn{display:block;width:100%;margin-top:10px;border:0;border-radius:12px;padding:13px;font:inherit;font-size:15px;font-weight:700;background:#1D2E73;color:#fff}',
'.finf-btn[disabled]{opacity:.6}',
'.finf-chk{display:flex;align-items:center;gap:8px;font-size:13.5px;color:#334155;margin:0 0 10px}',
'.finf-empty{text-align:center;color:#64748B;padding:40px 16px}.finf-empty b{display:block;color:#0A1628;font-size:15px;margin-bottom:6px}',
'.finf-sk{height:86px;border-radius:14px;background:linear-gradient(90deg,#EEF2F7,#F8FAFC,#EEF2F7);background-size:200% 100%;animation:finfsk 1.2s infinite;margin-bottom:10px}@keyframes finfsk{to{background-position:-200% 0}}',
'.finf-ic{position:relative;border:0;background:transparent;color:inherit;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;border-radius:10px}',
'.finf-ic i{position:absolute;top:2px;right:0;min-width:16px;height:16px;border-radius:8px;background:#E7402B;color:#fff;font:700 10px/16px sans-serif;font-style:normal;text-align:center;padding:0 3px}',
'.finf-toast{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);opacity:0;background:#15803D;color:#fff;padding:12px 18px;border-radius:12px;font-weight:700;z-index:100002;transition:.25s;max-width:90vw}',
'.finf-toast.err{background:#B91C1C}.finf-toast.on{opacity:1;transform:translate(-50%,0)}'
  ].join('\n');
  document.head.appendChild(s);
}

async function cargarTecnico(){
  const correo=yoEmail();if(!correo)return null;
  const r=await R('ops_docs?coleccion=eq.ops_tecnicos&datos->>correo=ilike.'+enc(correo)+'&select=doc_id,datos');
  const t=(r||[]).find(x=>!(x.datos&&x.datos.fechaBaja))||(r||[])[0];
  S.tec=t?{id:t.doc_id,nombre:(t.datos&&t.datos.nombre)||correo}:null;
  return S.tec;
}
async function cargar(){
  S.lista=await R('ops_informes?estatus=eq.pendiente&select=id,documento,tip_doc,fecha_doc,cliente_nombre,codigo,servicio,tipo_informe,os,estacion,tecnico,folio_id,historial&order=fecha_doc.desc&limit=500')||[];
}
// Es mío si el informe trae mi nombre como técnico
const esMio=f=>{if(!S.tec)return false;const a=norm(f.tecnico),b=norm(S.tec.nombre);if(!a||!b)return false;return a===b||a.indexOf(b)>=0||b.indexOf(a)>=0||a.split(/\s+/).slice(0,2).join(' ')===b.split(/\s+/).slice(0,2).join(' ');};
const mios=()=>S.lista.filter(esMio);

window.flInfAbrir=async function(){
  css();
  let o=document.getElementById('finf-main');if(o)o.remove();
  o=document.createElement('div');o.className='finf-ov';o.id='finf-main';
  o.innerHTML='<div class="finf-md"><div class="finf-hd"><div class="finf-av">'+svg(IC.inf,20)+'</div><div><div class="finf-t">Informes por entregar</div><div class="finf-s">Sube aquí el PDF del informe para el cliente</div></div><button class="finf-x" title="Cerrar" aria-label="Cerrar" onclick="flInfCerrar()">'+svg(IC.x,18)+'</button></div><div class="finf-bd" id="finf-bd"><div class="finf-sk"></div><div class="finf-sk"></div><div class="finf-sk"></div></div></div>';
  document.body.appendChild(o);
  try{if(!S.tec)await cargarTecnico();await cargar();}catch(e){document.getElementById('finf-bd').innerHTML='<div class="finf-empty"><b>No se pudo cargar</b>'+esc(e.message||e)+'</div>';return;}
  pintar();
};
window.flInfCerrar=function(){const o=document.getElementById('finf-main');if(o)o.remove();actualizarBoton();};
window.flInfBuscar=function(v){S.q=v;pintar(true);};
window.flInfTodos=function(v){S.todos=!!v;pintar();};

function pintar(soloLista){
  const bd=document.getElementById('finf-bd');if(!bd)return;
  const q=norm(S.q);
  let l=S.todos?S.lista:mios();
  if(q)l=l.filter(f=>norm([f.documento,f.cliente_nombre,f.tipo_informe,f.servicio,f.os,f.estacion].join(' ')).indexOf(q)>=0);
  const html=l.length?l.map(f=>'<div class="finf-card"><b class="n">'+esc(f.tipo_informe||f.servicio)+'</b>'+
    '<div class="m">'+esc(f.cliente_nombre||'Cliente')+(f.estacion?' · '+esc(f.estacion):'')+'</div>'+
    '<div class="m">'+(f.tip_doc==='F'?'Factura ':'Remisión ')+esc(f.documento)+' · '+fFecha(f.fecha_doc)+(f.os?' · O.S. '+esc(f.os):'')+'</div>'+
    '<span class="finf-bdg" style="color:#B45309;background:#FEF3C7">Cerrado – falta informe</span>'+
    '<button class="finf-btn" id="finf-b-'+esc(f.id)+'" onclick="flInfSubir(\''+esc(f.id)+'\')">'+svg(IC.inf,16)+' Subir PDF del informe</button></div>').join('')
    :'<div class="finf-empty"><b>'+(S.todos?'No falta ningún informe':'No tienes informes pendientes')+'</b>'+(S.todos?'Todos los servicios que llevan informe ya tienen su PDF.':'Si te toca subir uno que no aparece aquí, marca «Ver todos los pendientes».')+'</div>';
  if(soloLista){const c=document.getElementById('finf-lista');if(c){c.innerHTML=html;return;}}
  bd.innerHTML='<label class="finf-chk"><input type="checkbox" '+(S.todos?'checked':'')+' onchange="flInfTodos(this.checked)"> Ver todos los pendientes, no solo los míos ('+S.lista.length+')</label>'+
    '<input class="finf-in" placeholder="Buscar cliente, estación, remisión u O.S." value="'+esc(S.q)+'" oninput="flInfBuscar(this.value)">'+
    '<div id="finf-lista">'+html+'</div>';
}

window.flInfSubir=function(id){
  const f=S.lista.find(x=>x.id===id);if(!f)return;
  const inp=document.createElement('input');inp.type='file';inp.accept='application/pdf,.pdf';
  inp.onchange=async function(){
    const file=inp.files&&inp.files[0];if(!file)return;
    if(!/pdf$/i.test(file.type)&&!/\.pdf$/i.test(file.name)){toast('El informe debe ser PDF.',true);return;}
    const btn=document.getElementById('finf-b-'+id);if(btn){btn.disabled=true;btn.textContent='Subiendo…';}
    try{
      const b=B(),limpio=String(file.name||'informe.pdf').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'_').slice(-80);
      const ruta='informes/'+f.documento+'/'+Date.now()+'_'+limpio;
      const r=await fetch(b._url+'/storage/v1/object/'+BUCKET+'/'+ruta.split('/').map(enc).join('/'),{method:'POST',headers:b._hdr({'Content-Type':'application/pdf'}),body:file});
      if(!r.ok){let t='';try{t=await r.text();}catch(e){}throw new Error('No se pudo subir el PDF ('+r.status+') '+t.slice(0,120));}
      const yo=yoEmail(),ahora=new Date().toISOString();
      const hist=(f.historial||[]).concat([{fecha:ahora,por:yo,nombre:(S.tec&&S.tec.nombre)||yo,accion:'Subió el informe desde la app',detalle:file.name}]);
      await R('ops_informes?id=eq.'+enc(f.id),{method:'PATCH',body:{estatus:'entregado',archivo:{nombre:file.name,path:ruta,bucket:BUCKET,tipo:'application/pdf',tam:file.size,subido_por:yo,fecha:ahora},subido_por:yo,subido_en:ahora,historial:hist,tecnico:f.tecnico||(S.tec&&S.tec.nombre)||null},headers:{Prefer:'return=minimal'}});
      if(window.tcNotificar){const msg=((S.tec&&S.tec.nombre)||yo)+' subió el informe «'+(f.tipo_informe||f.servicio)+'» de '+(f.cliente_nombre||'un cliente')+' ('+f.documento+').';AVISAR.forEach(p=>{try{window.tcNotificar({tipo:'informe_subido',para:p,mensaje:msg,modulo:'Operaciones'});}catch(e){}});}
      S.lista=S.lista.filter(x=>x.id!==id);toast('Listo: informe subido. El servicio ya no queda pendiente.');pintar();
    }catch(e){toast(e.message||String(e),true);if(btn){btn.disabled=false;btn.textContent='Subir PDF del informe';}}
  };
  inp.click();
};

// ── Botón en el encabezado de la app ──
let _esTec=null,_revisado=0,_cuenta=0;
function actualizarBoton(){
  const b=document.getElementById('finf-app-btn');if(!b)return;
  const n=mios().length;let i=b.querySelector('i');
  if(n){if(!i){i=document.createElement('i');b.appendChild(i);}i.textContent=n;}else if(i)i.remove();
}
async function botonApp(){
  const u=document.getElementById('fm-user-btn');if(!u||!yoEmail())return;css();
  if(_esTec===null&&Date.now()-_revisado>60000){
    _revisado=Date.now();
    try{await cargarTecnico();_esTec=!!S.tec;if(_esTec)await cargar();}catch(e){_esTec=null;}
  }
  if(!_esTec)return;
  if(!document.getElementById('finf-app-btn')){
    const b=document.createElement('button');b.className='finf-ic';b.id='finf-app-btn';b.title='Informes por entregar';b.setAttribute('aria-label','Informes por entregar');
    b.innerHTML=svg(IC.inf,17);b.onclick=()=>window.flInfAbrir();
    u.insertAdjacentElement('beforebegin',b);
  }
  // refresca la cuenta cada 5 minutos
  if(Date.now()-_cuenta>300000){_cuenta=Date.now();try{await cargar();}catch(e){}}
  actualizarBoton();
}
setInterval(()=>{try{if(esApp())botonApp();}catch(e){}},2000);
console.log('[flotilla-informes] Informes por entregar en la app listos');
})();
