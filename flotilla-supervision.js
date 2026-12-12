// ══════════════════════════════════════════════════════════════
// flotilla-supervision.js — Políticas de Flotilla + Checklist de Revisión y Cumplimiento (12-dic-2026)
// Pedido por Cristina Acosta.
//  1) POLÍTICAS: todos las ven (botón "Políticas") y, la primera vez, aparecen solas hasta
//     que la persona pulsa "Enterado". Queda registrado quién y cuándo (flotilla_politicas_lectura).
//  2) SUPERVISIÓN FÍSICA: checklist de 9 puntos Sí/No por unidad, con observaciones y firma.
//     Solo lo ven las personas de SUP_ACCESO. Se guarda en flotilla_supervisiones (Supabase).
// Funciona igual en el portal (index.html → Flotilla) y en la app (flotilla-app.html).
// Archivo independiente: no modifica flotilla.js ni flotilla-movil.js; pone sus botones solo.
// Tablas: ver flotilla_supervision.sql. Nada en Firebase.
// ══════════════════════════════════════════════════════════════
(function(){
'use strict';
if(window.__flSupCargado)return; window.__flSupCargado=true;

// ── Quién puede hacer y ver supervisiones (Cristina, Ricardo, Alejandro + cuenta de sistemas) ──
const SUP_ACCESO=[
  'c.acosta@tecnocontrol.com.mx',
  'ricardo.t@tecnocontrol.com.mx',
  'flotillatecnocontrol@gmail.com',
  'mercadotecniatecnocontrol@gmail.com'
];
const POL_VERSION='2026-12-v1';   // si cambian las políticas, sube este número y a todos les vuelven a salir
const NAVY='#1D2E73', RED='#E7402B';
const PAG=15;

const PUNTOS=[
  ['luces','Luces y señalización','Faros, direccionales, frenos, intermitentes y luces interiores.','M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z'],
  ['liquidos','Niveles de líquidos','Gasolina, aceite, líquido de frenos, anticongelante y limpiaparabrisas.','M3 22V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v17M2 22h13M14 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 0 3 0V8l-3-3'],
  ['llantas','Llantas','Presión adecuada y buen estado (sin daños ni desgaste excesivo).','M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'],
  ['frenos','Frenos','Respuesta correcta, sin ruidos extraños.','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 3v3M12 18v3M3 12h3M18 12h3'],
  ['motor','Motor','Sin fugas, ruidos o testigos encendidos.','M4 9h3l2-3h5l2 3h4v8h-4l-2 2H9l-2-2H4zM1 11v4M23 11v4'],
  ['carroceria','Carrocería','Sin golpes, abolladuras o cristales dañados.','M5 17H3v-5l2-5h11l4 5h1v5h-2M7 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0M15 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0'],
  ['limpieza','Limpieza de la unidad','Exterior e interior limpios, sin basura ni material.','M12 3l1.9 5.8L20 10l-6.1 1.2L12 17l-1.9-5.8L4 10l6.1-1.2z'],
  ['documentos','Documentación','Tarjeta de circulación, seguro y demás documentos vigentes.','M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5'],
  ['herramientas','Herramientas y equipo','Gato, llanta de refacción y herramientas completas.','M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z']
];
const POLITICAS=[
  ['Checklist semanal','Realiza tu checklist cada semana. Es importante para conocer el estado de la unidad.','Si no lo haces, se levantará un acta administrativa y, de persistir, se retirará la unidad.','a'],
  ['Entrega de unidades','Devuelve la unidad a Flotilla limpia y en orden, sin material. Entrega las llaves en el lugar indicado.','',''],
  ['Recepción de unidades','Al recibir la unidad, acepta el código para que quede registrado a tu nombre.','No olvides ningún paso, para evitar desorden y confusión de quién tiene la unidad.','a'],
  ['Ubicación de llaves','Informa siempre dónde dejas las llaves.','Si no realizas el movimiento, se considera incumplimiento y se toma en cuenta para sanción.','a'],
  ['Reporta incidentes','Reporta cualquier incidente de la unidad a la brevedad, creando la solicitud en el sistema para agendar su reparación.','Dependiendo de la gravedad, se podrá revisar cambio de unidad.','i'],
  ['Revisión semanal','Cada semana revisa tus unidades: condiciones, luces, niveles, fallas y limpieza.','Si no se realiza, se considerará a cobro cualquier reparación.','a'],
  ['Reporta siniestros','Todo siniestro debe reportarse en el sistema. Se entiende que, por la gravedad, puede no ser inmediato; sin embargo, debes ingresar la boleta y fotografías para evaluar el daño.','Si no se informa en tiempo, será mayor la penalización.','a'],
  ['Responsabilidad en choques','Al ser el culpable del choque, la responsabilidad recae en la persona que tenga registrada la unidad.','Cuida las unidades y atiende tus asignaciones.','i'],
  ['Multas','Las multas que no se reporten en tiempo serán consideradas por omisión y se realizará el cobro completo.','Si avisas, se puede revisar la opción de descontarla vía préstamo y de mutuo acuerdo, para que la multa tenga descuento.','i']
];

// ── Utilerías ──
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const svg=(d,s)=>'<svg width="'+(s||16)+'" height="'+(s||16)+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const IC={
  pol:'M12 2l8 4v6c0 5-3.5 9-8 10-4.5-1-8-5-8-10V6zM9 12l2 2 4-4',
  sup:'M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  x:'M18 6L6 18M6 6l12 12', ok:'M20 6L9 17l-5-5', alerta:'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  info:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16v-4M12 8h.01', print:'M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z',
  buscar:'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3', borrar:'M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6'
};
const yo=()=>String((window.auth&&window.auth.currentUser&&window.auth.currentUser.email)||'').toLowerCase().trim();
const tieneAcceso=()=>SUP_ACCESO.indexOf(yo())>=0;
const esApp=()=>!!document.getElementById('fm-content');
function R(path,opts){const B=window.tcFlSb;if(!B||!B._rest)return Promise.reject(new Error('La conexión todavía no está lista. Espera unos segundos e inténtalo de nuevo.'));return B._rest(path,opts);}
function toast(msg,tipo){
  const t=document.createElement('div');t.className='fsp-toast'+(tipo==='err'?' err':'');t.textContent=msg;
  document.body.appendChild(t);setTimeout(()=>t.classList.add('on'),10);setTimeout(()=>{t.classList.remove('on');setTimeout(()=>t.remove(),300);},3200);
}
const fFecha=x=>{if(!x)return '—';const d=new Date(x);return isNaN(d)?esc(x):d.toLocaleDateString('es-MX',{day:'2-digit',month:'short',year:'numeric'})+' · '+d.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',hour12:false});};

// ── Estilos (una sola vez) ──
function css(){
  if(document.getElementById('fsp-css'))return;
  const s=document.createElement('style');s.id='fsp-css';s.textContent=`
.fsp-ov{position:fixed;inset:0;background:rgba(10,22,40,.55);z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;font-family:inherit}
.fsp-md{background:#fff;border-radius:16px;width:100%;max-width:760px;max-height:92vh;display:flex;flex-direction:column;overflow:hidden;color:#0A1628;box-shadow:0 20px 60px rgba(10,22,40,.3)}
@media(max-width:640px){.fsp-ov{align-items:flex-end;padding:0}.fsp-md{border-radius:18px 18px 0 0;max-height:94vh}}
.fsp-hd{display:flex;align-items:center;gap:12px;padding:16px 18px;border-bottom:1px solid #E2E8F0}
.fsp-av{width:40px;height:40px;border-radius:11px;background:${NAVY};color:#fff;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.fsp-t{font-size:16px;font-weight:900;letter-spacing:-.01em}.fsp-s{font-size:12px;color:#64748B;margin-top:1px}
.fsp-x{margin-left:auto;border:0;background:#F1F5F9;border-radius:9px;width:34px;height:34px;cursor:pointer;color:#475569;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.fsp-bd{padding:14px 18px;overflow:auto;flex:1}
.fsp-ft{padding:12px 18px calc(env(safe-area-inset-bottom,0px) + 12px);border-top:1px solid #E2E8F0;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.fsp-b{height:40px;border:1.5px solid #E2E8F0;background:#fff;border-radius:10px;padding:0 14px;font:800 13px inherit;font-family:inherit;color:#334155;cursor:pointer;display:inline-flex;align-items:center;gap:7px;justify-content:center}
.fsp-b.pri{background:${NAVY};border-color:${NAVY};color:#fff}.fsp-b:disabled{opacity:.5;cursor:not-allowed}.fsp-b.full{flex:1}
.fsp-tabs{display:flex;gap:4px;border-bottom:1px solid #E2E8F0;padding:0 18px}
.fsp-tab{background:none;border:0;border-bottom:2px solid transparent;padding:11px 10px;font:800 13px inherit;font-family:inherit;color:#64748B;cursor:pointer;display:flex;align-items:center;gap:6px}
.fsp-tab.on{color:${NAVY};border-bottom-color:${RED}}.fsp-tab em{font-style:normal;font-size:10.5px;background:#F1F5F9;color:#475569;border-radius:100px;padding:1px 7px}
.fsp-pols{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.fsp-pol{border:1px solid #E2E8F0;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:6px}
.fsp-pol h4{margin:0;font-size:13.5px;font-weight:900;color:${NAVY};display:flex;gap:8px;align-items:center}
.fsp-pol h4 span{width:22px;height:22px;border-radius:50%;background:${NAVY};color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.fsp-pol p{margin:0;font-size:12.5px;line-height:1.45;color:#334155}
.fsp-nota{font-size:11.5px;line-height:1.4;border-radius:9px;padding:7px 9px;display:flex;gap:6px;align-items:flex-start}
.fsp-nota svg{flex-shrink:0;margin-top:1px}.fsp-nota.a{background:#FEF2F2;color:#B91C1C}.fsp-nota.i{background:#EFF6FF;color:#1D4ED8}
.fsp-lbl{display:block;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#64748B;margin:0 0 5px}
.fsp-in{width:100%;box-sizing:border-box;height:42px;border:1.5px solid #E2E8F0;border-radius:10px;padding:0 12px;font:14px inherit;font-family:inherit;color:#0A1628;background:#fff}
textarea.fsp-in{height:auto;min-height:64px;padding:9px 12px;resize:vertical}
.fsp-in:focus{outline:none;border-color:${NAVY}}
.fsp-paso{font-size:12px;font-weight:800;color:${NAVY};background:#EEF2FF;border-radius:100px;padding:4px 11px;display:inline-block;margin:4px 0 10px}
.fsp-veh{display:flex;align-items:center;gap:10px;border:1.5px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:6px;cursor:pointer;background:#fff;width:100%;text-align:left;font-family:inherit}
.fsp-veh:hover{border-color:${NAVY}}.fsp-veh b{font-size:14px;color:${NAVY};min-width:40px}.fsp-veh small{display:block;color:#64748B;font-size:12px}
.fsp-sel{display:flex;align-items:center;gap:10px;background:#EEF2FF;border-radius:12px;padding:10px 12px;margin-bottom:12px}
.fsp-sel b{font-size:15px;color:${NAVY}}.fsp-sel small{display:block;font-size:12px;color:#475569}
.fsp-it{border:1.5px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:8px;transition:border-color .15s,background .15s}
.fsp-it.si{border-color:#BBF7D0;background:#F0FDF4}.fsp-it.no{border-color:#FECACA;background:#FEF2F2}.fsp-it.na{opacity:.6}
.fsp-it-top{display:flex;align-items:center;gap:10px}
.fsp-it-ic{width:34px;height:34px;border-radius:9px;background:#F1F5F9;color:${NAVY};display:flex;align-items:center;justify-content:center;flex-shrink:0}
.fsp-it-tx{flex:1;min-width:0}.fsp-it-tx b{display:block;font-size:13.5px}.fsp-it-tx small{display:block;font-size:11.5px;color:#64748B;line-height:1.35}
.fsp-sn{display:flex;gap:6px;flex-shrink:0}
.fsp-sn button{width:52px;height:38px;border-radius:9px;border:1.5px solid #CBD5E1;background:#fff;font:900 13px inherit;font-family:inherit;cursor:pointer;color:#475569}
.fsp-sn button.on.s{background:#15803D;border-color:#15803D;color:#fff}.fsp-sn button.on.n{background:#DC2626;border-color:#DC2626;color:#fff}
.fsp-obs{margin-top:8px}
.fsp-prog{height:6px;background:#E2E8F0;border-radius:100px;overflow:hidden;margin:2px 0 12px}.fsp-prog i{display:block;height:100%;background:${NAVY};transition:width .2s}
.fsp-firma{border:1.5px dashed #94A3B8;border-radius:12px;background:#F8FAFD;touch-action:none;width:100%;height:140px;display:block}
.fsp-row{display:flex;align-items:center;gap:10px;border:1px solid #E2E8F0;border-radius:12px;padding:10px 12px;margin-bottom:6px;cursor:pointer}
.fsp-row:hover{border-color:#94A3B8}.fsp-row b{color:${NAVY};font-size:14px;min-width:42px}.fsp-row .m{flex:1;min-width:0}.fsp-row small{display:block;font-size:12px;color:#64748B}
.fsp-bdg{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;border-radius:100px;padding:3px 9px;white-space:nowrap}
.fsp-bdg.ok{background:#DCFCE7;color:#15803D}.fsp-bdg.mal{background:#FEE2E2;color:#B91C1C}
.fsp-empty{text-align:center;padding:34px 14px;color:#94A3B8;font-size:13px}.fsp-empty b{display:block;color:#475569;font-size:14px;margin-bottom:4px}
.fsp-sk{height:52px;border-radius:12px;margin-bottom:6px;background:linear-gradient(90deg,#F1F5F9 25%,#E2E8F0 37%,#F1F5F9 63%);background-size:400% 100%;animation:fspSk 1.3s ease infinite}
@keyframes fspSk{0%{background-position:100% 50%}100%{background-position:0 50%}}
.fsp-pag{display:flex;justify-content:center;align-items:center;gap:8px;margin-top:8px;font-size:12px;color:#64748B}
.fsp-toast{position:fixed;left:50%;bottom:90px;transform:translate(-50%,20px);background:#0A1628;color:#fff;padding:11px 16px;border-radius:10px;font-size:13px;font-weight:700;z-index:10100;opacity:0;transition:.25s;max-width:90vw;text-align:center}
.fsp-toast.on{opacity:1;transform:translate(-50%,0)}.fsp-toast.err{background:#B91C1C}
.fsp-app-btn{display:inline-flex;align-items:center;gap:4px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;border-radius:100px;padding:5px 9px;font:800 11px inherit;font-family:inherit;cursor:pointer;margin-right:6px}
.fsp-app-ic{width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;margin-right:6px;flex-shrink:0;padding:0}
.fsp-firmaimg{max-width:220px;max-height:90px;border:1px solid #E2E8F0;border-radius:8px;background:#fff}
`;
  document.head.appendChild(s);
}
function modal(id,html){
  css();document.getElementById(id)?.remove();
  const ov=document.createElement('div');ov.className='fsp-ov';ov.id=id;ov.innerHTML='<div class="fsp-md">'+html+'</div>';
  document.body.appendChild(ov);return ov;
}
const cabecera=(ic,t,s,cerrar)=>'<div class="fsp-hd"><div class="fsp-av">'+svg(ic,20)+'</div><div><div class="fsp-t">'+t+'</div><div class="fsp-s">'+s+'</div></div>'+(cerrar?'<button class="fsp-x" title="Cerrar" onclick="'+cerrar+'">'+svg(IC.x)+'</button>':'')+'</div>';

// ══════════════ 1) POLÍTICAS ══════════════
function politicasHTML(){
  return '<div class="fsp-pols">'+POLITICAS.map((p,i)=>'<div class="fsp-pol"><h4><span>'+(i+1)+'</span>'+esc(p[0])+'</h4><p>'+esc(p[1])+'</p>'+
    (p[2]?'<div class="fsp-nota '+p[3]+'">'+svg(p[3]==='a'?IC.alerta:IC.info,14)+'<span>'+esc(p[2])+'</span></div>':'')+'</div>').join('')+'</div>';
}
window.flSupPoliticas=function(obligatorio){
  const pie=obligatorio
    ?'<div class="fsp-ft"><div style="font-size:12px;color:#64748B;flex:1;min-width:180px">Léelas con calma. Al pulsar <b>Enterado</b> confirmas que las conoces.</div><button class="fsp-b pri full" id="fsp-enterado" onclick="flSupEnterado()">'+svg(IC.ok)+' Enterado</button></div>'
    :'<div class="fsp-ft"><div style="font-size:12px;color:#64748B;flex:1">Cumple con estas políticas, contribuye al orden de la flotilla y evita sanciones.</div><button class="fsp-b" onclick="document.getElementById(\'fsp-pol\').remove()">Cerrar</button></div>';
  modal('fsp-pol',cabecera(IC.pol,'Políticas de Flotilla','Tu compromiso mantiene el orden y el buen funcionamiento',obligatorio?'':"document.getElementById('fsp-pol').remove()")+
    '<div class="fsp-bd">'+politicasHTML()+'</div>'+pie);
};
window.flSupEnterado=async function(){
  const b=document.getElementById('fsp-enterado');if(b){b.disabled=true;b.textContent='Guardando…';}
  const e=yo();
  try{localStorage.setItem('fsp_pol_'+POL_VERSION+'_'+e,'1');}catch(x){}
  try{await R('flotilla_politicas_lectura?on_conflict=correo,version',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates'},body:{correo:e,version:POL_VERSION,origen:esApp()?'app':'portal'}});}catch(x){console.warn('[políticas] no se registró la lectura',x);}
  document.getElementById('fsp-pol')?.remove();
  toast('Gracias. Quedó registrado que conoces las políticas.');
};
let _polRevisado=false;
async function revisarPoliticas(){
  if(_polRevisado)return; const e=yo(); if(!e||!window.tcFlSb)return;
  _polRevisado=true;
  try{if(localStorage.getItem('fsp_pol_'+POL_VERSION+'_'+e))return;}catch(x){}
  try{
    const r=await R('flotilla_politicas_lectura?correo=eq.'+encodeURIComponent(e)+'&version=eq.'+encodeURIComponent(POL_VERSION)+'&select=correo&limit=1');
    if(r&&r.length){try{localStorage.setItem('fsp_pol_'+POL_VERSION+'_'+e,'1');}catch(x){}return;}
  }catch(x){console.warn('[políticas]',x);_polRevisado=false;return;}
  window.flSupPoliticas(true);
}

// ══════════════ 2) SUPERVISIÓN FÍSICA ══════════════
const S={tab:'nueva',paso:1,vehs:null,q:'',veh:null,resp:{},obs:{},notas:'',lista:null,hq:'',pag:1,firma:null,guardando:false};

async function cargarVehiculos(){
  if(S.vehs)return;
  const [v,u,us]=await Promise.all([
    R('fl_docs?col=eq.flotilla_vehiculos&select=ref,datos&limit=2000'),
    R('fl_docs?col=eq.flotilla_usos&select=datos&order=creado_en.desc&limit=3000'),
    R('fl_docs?col=eq.fl_usuarios&select=datos&limit=2000')
  ]);
  const nombres={};(us||[]).forEach(x=>{const d=x.datos||{};if(d.email)nombres[String(d.email).toLowerCase()]=d.nombre||d.email;});
  const ecoN=e=>{const s=String(e==null?'':e).trim();return /^\d+$/.test(s)?String(parseInt(s,10)):s;};
  // Responsable = quien la tiene vinculada ahora en la app (regla: el perfil manda, no el Excel)
  const actual={};(u||[]).map(x=>x.datos||{}).filter(d=>d.eco&&d.vinculadoEn&&!d.desvinculadoEn).forEach(d=>{
    const k=ecoN(d.eco);if(!actual[k]||new Date(d.vinculadoEn)>new Date(actual[k].vinculadoEn))actual[k]=d;});
  S.vehs=(v||[]).map(x=>Object.assign({_ref:x.ref},x.datos||{})).filter(d=>d.eco&&String(d.status||'activo').toLowerCase()!=='baja').map(d=>{
    const a=actual[ecoN(d.eco)];const correo=a&&(a.email||a.usuario||a.correo)||'';
    return {eco:String(d.eco),unidad:d.unidad||'',placas:d.placas||'',plaza:d.plaza||'',tipo:d.tipo||'',
      responsable:a?(nombres[String(correo).toLowerCase()]||a.nombre||correo||''):(d.responsable||''),responsable_correo:String(correo||'').toLowerCase()};
  }).sort((a,b)=>(parseInt(a.eco,10)||9999)-(parseInt(b.eco,10)||9999)||a.eco.localeCompare(b.eco));
}
const esRemolque=v=>/remolque/i.test((v&&v.unidad)||'');
function nuevoChecklist(){
  S.paso=1;S.veh=null;S.resp={};S.obs={};S.notas='';S.firma=null;S.q='';
}

window.flSupAbrir=async function(){
  if(!tieneAcceso()){toast('Esta revisión solo la hacen Cristina, Ricardo y Alejandro.','err');return;}
  nuevoChecklist();S.tab='nueva';
  modal('fsp-sup',cabecera(IC.sup,'Checklist de Revisión y Cumplimiento','Supervisión física de la unidad · tu revisión evita fallas, accidentes y sanciones',"document.getElementById('fsp-sup').remove()")+
    '<div class="fsp-tabs"><button class="fsp-tab on" id="fsp-t-nueva" onclick="flSupTab(\'nueva\')">Nueva revisión</button><button class="fsp-tab" id="fsp-t-hist" onclick="flSupTab(\'hist\')">Historial <em id="fsp-hcnt">…</em></button></div>'+
    '<div class="fsp-bd" id="fsp-body"></div><div class="fsp-ft" id="fsp-foot" style="display:none"></div>');
  pintar();
  try{await cargarVehiculos();}catch(e){S.vehs=[];toast('No se pudieron cargar las unidades: '+e.message,'err');}
  if(S.tab==='nueva'&&S.paso===1)pintar();
  cargarHistorial(true);
};
window.flSupTab=function(t){S.tab=t;['nueva','hist'].forEach(k=>document.getElementById('fsp-t-'+k)?.classList.toggle('on',k===t));pintar();};

function pintar(){
  const b=document.getElementById('fsp-body'),f=document.getElementById('fsp-foot');if(!b)return;
  if(S.tab==='hist'){f.style.display='none';b.innerHTML=histHTML();return;}
  if(S.paso===1){
    f.style.display='none';
    if(!S.vehs){b.innerHTML='<div class="fsp-sk"></div><div class="fsp-sk"></div><div class="fsp-sk"></div>';return;}
    const q=norm(S.q);const l=S.vehs.filter(v=>!q||norm(v.eco+' '+v.unidad+' '+v.placas+' '+v.responsable+' '+v.plaza).includes(q));
    b.innerHTML='<span class="fsp-paso">Paso 1 de 3 · Elige la unidad</span>'+
      '<input class="fsp-in" id="fsp-q" placeholder="Busca por ECO, placas, modelo o persona" value="'+esc(S.q)+'" oninput="flSupBuscar(this.value)" style="margin-bottom:10px">'+
      '<div id="fsp-vlist">'+vehListHTML(l)+'</div>';
    setTimeout(()=>document.getElementById('fsp-q')?.focus(),50);
    return;
  }
  if(S.paso===2){
    const v=S.veh,tot=PUNTOS.length,hechos=PUNTOS.filter(p=>S.resp[p[0]]).length;
    b.innerHTML='<span class="fsp-paso">Paso 2 de 3 · Revisa cada punto</span>'+selHTML()+
      '<div style="display:flex;justify-content:space-between;font-size:12px;color:#64748B;font-weight:700"><span>Toca <b style="color:#15803D">Sí</b> si está bien o <b style="color:#DC2626">No</b> si tiene falla</span><span id="fsp-cuenta">'+hechos+' de '+tot+'</span></div>'+
      '<div class="fsp-prog"><i id="fsp-pbar" style="width:'+(hechos/tot*100)+'%"></i></div>'+
      PUNTOS.map((p,i)=>itemHTML(p,i)).join('');
    f.style.display='flex';
    f.innerHTML='<button class="fsp-b" onclick="flSupPaso(1)">Cambiar unidad</button><button class="fsp-b pri full" id="fsp-sig" onclick="flSupPaso(3)">Siguiente</button>';
    return;
  }
  // Paso 3: resumen + notas + firma
  const fallas=PUNTOS.filter(p=>S.resp[p[0]]==='no');
  b.innerHTML='<span class="fsp-paso">Paso 3 de 3 · Confirma y firma</span>'+selHTML()+
    (fallas.length?'<div class="fsp-nota a" style="margin-bottom:10px">'+svg(IC.alerta,14)+'<span><b>'+fallas.length+' punto(s) con falla:</b> '+fallas.map(p=>esc(p[1])).join(', ')+'. Recuerda que el responsable debe reportarlo en el sistema para agendar la reparación.</span></div>'
      :'<div class="fsp-nota i" style="margin-bottom:10px;background:#F0FDF4;color:#15803D">'+svg(IC.ok,14)+'<span><b>Todo en orden.</b> La unidad cumple en los 9 puntos.</span></div>')+
    '<label class="fsp-lbl">Comentarios generales (opcional)</label><textarea class="fsp-in" id="fsp-notas" oninput="flSupSet(\'notas\',this.value)" placeholder="Algo más que deba saberse de esta revisión">'+esc(S.notas)+'</textarea>'+
    '<label class="fsp-lbl" style="margin-top:12px">Firma del responsable de la unidad'+(S.veh.responsable?' ('+esc(S.veh.responsable)+')':'')+'</label>'+
    '<canvas class="fsp-firma" id="fsp-canvas"></canvas><div style="display:flex;justify-content:space-between;font-size:11.5px;color:#94A3B8;margin-top:4px"><span>Firma con el dedo o el mouse dentro del recuadro</span><a href="#" onclick="flSupBorrarFirma();return false" style="color:#475569;font-weight:700">Borrar firma</a></div>';
  f.style.display='flex';
  f.innerHTML='<button class="fsp-b" onclick="flSupPaso(2)">Regresar</button><button class="fsp-b pri full" id="fsp-guardar" onclick="flSupGuardar()">'+svg(IC.ok)+' Guardar revisión</button>';
  iniciarFirma();
}
function vehListHTML(l){
  if(!l.length)return '<div class="fsp-empty"><b>No encontramos esa unidad</b>Prueba con el número ECO o las placas.</div>';
  return l.slice(0,60).map(v=>'<button class="fsp-veh" onclick="flSupElegir(\''+esc(v.eco).replace(/'/g,'')+'\')"><b>'+esc(v.eco)+'</b><span style="flex:1;min-width:0">'+esc(v.unidad)+(v.placas?' · '+esc(v.placas):'')+'<small>'+(v.responsable?'La trae: '+esc(v.responsable):'Sin responsable asignado')+(v.plaza?' · '+esc(v.plaza):'')+'</small></span></button>').join('')+
    (l.length>60?'<div class="fsp-empty" style="padding:10px">Hay '+(l.length-60)+' más: escribe para filtrar.</div>':'');
}
function selHTML(){const v=S.veh;return '<div class="fsp-sel"><div style="flex:1"><b>ECO '+esc(v.eco)+' · '+esc(v.unidad)+'</b><small>'+(v.placas?'Placas '+esc(v.placas)+' · ':'')+'Responsable: '+esc(v.responsable||'sin asignar')+'</small></div></div>';}
function itemHTML(p,i){
  const r=S.resp[p[0]]||'',k=p[0];
  if(r==='na')return '<div class="fsp-it na"><div class="fsp-it-top"><div class="fsp-it-ic">'+svg(p[3],18)+'</div><div class="fsp-it-tx"><b>'+(i+1)+'. '+esc(p[1])+'</b><small>No aplica para remolques.</small></div></div></div>';
  return '<div class="fsp-it '+(r==='si'?'si':r==='no'?'no':'')+'" id="fsp-it-'+k+'"><div class="fsp-it-top"><div class="fsp-it-ic">'+svg(p[3],18)+'</div><div class="fsp-it-tx"><b>'+(i+1)+'. '+esc(p[1])+'</b><small>'+esc(p[2])+'</small></div>'+
    '<div class="fsp-sn"><button class="s'+(r==='si'?' on':'')+'" onclick="flSupMarcar(\''+k+'\',\'si\')">Sí</button><button class="n'+(r==='no'?' on':'')+'" onclick="flSupMarcar(\''+k+'\',\'no\')">No</button></div></div>'+
    (r==='no'?'<div class="fsp-obs"><input class="fsp-in" placeholder="¿Qué falla tiene? (obligatorio)" value="'+esc(S.obs[k]||'')+'" oninput="flSupObs(\''+k+'\',this.value)"></div>':'')+'</div>';
}
window.flSupBuscar=function(t){S.q=t;const q=norm(t);const el=document.getElementById('fsp-vlist');if(el)el.innerHTML=vehListHTML(S.vehs.filter(v=>!q||norm(v.eco+' '+v.unidad+' '+v.placas+' '+v.responsable+' '+v.plaza).includes(q)));};
window.flSupElegir=function(eco){
  S.veh=S.vehs.find(v=>v.eco===eco);if(!S.veh)return;S.resp={};S.obs={};
  if(esRemolque(S.veh)){S.resp.liquidos='na';S.resp.motor='na';}
  S.paso=2;pintar();document.getElementById('fsp-body').scrollTop=0;
};
window.flSupMarcar=function(k,v){
  S.resp[k]=v;const i=PUNTOS.findIndex(p=>p[0]===k);const el=document.getElementById('fsp-it-'+k);
  if(el){const t=document.createElement('div');t.innerHTML=itemHTML(PUNTOS[i],i);el.replaceWith(t.firstChild);}
  const h=PUNTOS.filter(p=>S.resp[p[0]]).length;const c=document.getElementById('fsp-cuenta');if(c)c.textContent=h+' de '+PUNTOS.length;
  const pb=document.getElementById('fsp-pbar');if(pb)pb.style.width=(h/PUNTOS.length*100)+'%';
  if(v==='no')setTimeout(()=>document.querySelector('#fsp-it-'+k+' .fsp-obs input')?.focus(),30);
};
window.flSupObs=function(k,v){S.obs[k]=v;};
window.flSupSet=function(k,v){S[k]=v;};
window.flSupPaso=function(n){
  if(n===3){
    const falta=PUNTOS.filter(p=>!S.resp[p[0]]);
    if(falta.length){toast('Te falta marcar: '+falta.map(p=>p[1]).join(', '),'err');document.getElementById('fsp-it-'+falta[0][0])?.scrollIntoView({behavior:'smooth',block:'center'});return;}
    const sinObs=PUNTOS.filter(p=>S.resp[p[0]]==='no'&&!String(S.obs[p[0]]||'').trim());
    if(sinObs.length){toast('Escribe qué falla tiene: '+sinObs.map(p=>p[1]).join(', '),'err');document.getElementById('fsp-it-'+sinObs[0][0])?.scrollIntoView({behavior:'smooth',block:'center'});return;}
  }
  if(n===1)nuevoChecklist();
  S.paso=n;pintar();const b=document.getElementById('fsp-body');if(b)b.scrollTop=0;
};

// ── Firma (canvas ligero) ──
let _fc=null,_fctx=null,_ftrazo=false,_fhay=false;
function iniciarFirma(){
  _fc=document.getElementById('fsp-canvas');if(!_fc)return;_fhay=false;
  const r=_fc.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2);
  _fc.width=r.width*dpr;_fc.height=r.height*dpr;_fctx=_fc.getContext('2d');_fctx.scale(dpr,dpr);
  _fctx.lineWidth=2.2;_fctx.lineCap='round';_fctx.lineJoin='round';_fctx.strokeStyle='#0A1628';
  const pos=e=>{const b=_fc.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
  _fc.onpointerdown=e=>{_ftrazo=true;_fhay=true;_fc.setPointerCapture(e.pointerId);const p=pos(e);_fctx.beginPath();_fctx.moveTo(p[0],p[1]);};
  _fc.onpointermove=e=>{if(!_ftrazo)return;const p=pos(e);_fctx.lineTo(p[0],p[1]);_fctx.stroke();};
  _fc.onpointerup=_fc.onpointercancel=()=>{_ftrazo=false;};
}
window.flSupBorrarFirma=function(){if(_fc&&_fctx){_fctx.clearRect(0,0,_fc.width,_fc.height);_fhay=false;}};
function firmaPNG(){
  if(!_fc||!_fhay)return null;
  // Se reduce a 360 px de ancho para que pese poco
  const w=360,h=Math.round(_fc.height*w/_fc.width),c=document.createElement('canvas');c.width=w;c.height=h;
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(_fc,0,0,w,h);return c.toDataURL('image/png');
}

window.flSupGuardar=async function(){
  if(S.guardando)return;
  const firma=firmaPNG();
  if(!firma&&!confirm('No hay firma del responsable. ¿Guardar sin firma?'))return;
  S.guardando=true;const b=document.getElementById('fsp-guardar');if(b){b.disabled=true;b.textContent='Guardando…';}
  const v=S.veh,fallas=PUNTOS.filter(p=>S.resp[p[0]]==='no').length;
  const reg={
    eco:v.eco,unidad:v.unidad,placas:v.placas,plaza:v.plaza,
    responsable_nombre:v.responsable||null,responsable_correo:v.responsable_correo||null,
    supervisor_correo:yo(),supervisor_nombre:nombreDe(yo()),
    puntos:PUNTOS.map(p=>({clave:p[0],aspecto:p[1],estatus:S.resp[p[0]],observacion:String(S.obs[p[0]]||'').trim()||null})),
    fallas:fallas,resultado:fallas?'Con fallas':'Cumple',notas:String(S.notas||'').trim()||null,firma:firma,origen:esApp()?'app':'portal'
  };
  try{
    await R('flotilla_supervisiones',{method:'POST',headers:{Prefer:'return=minimal'},body:reg});
    if(fallas)avisarFallas(reg);
    toast(fallas?'Revisión guardada con '+fallas+' falla(s). Se avisó a Flotilla.':'Revisión guardada. La unidad cumple.');
    nuevoChecklist();S.lista=null;cargarHistorial(true);pintar();
  }catch(e){toast('No se pudo guardar: '+e.message,'err');if(b){b.disabled=false;b.innerHTML=svg(IC.ok)+' Guardar revisión';}}
  S.guardando=false;
};
const NOMBRES={'c.acosta@tecnocontrol.com.mx':'Cristina Acosta','ricardo.t@tecnocontrol.com.mx':'Ricardo Torres','flotillatecnocontrol@gmail.com':'Alejandro','mercadotecniatecnocontrol@gmail.com':'Glen Preciado'};
function nombreDe(c){return NOMBRES[c]||c;}
async function avisarFallas(reg){
  const txt='Supervisión física ECO '+reg.eco+' ('+reg.unidad+'): '+reg.fallas+' falla(s) — '+reg.puntos.filter(p=>p.estatus==='no').map(p=>p.aspecto+': '+p.observacion).join('; ')+'. Revisó '+reg.supervisor_nombre+'.';
  const para=SUP_ACCESO.filter(c=>c!==yo());if(reg.responsable_correo&&para.indexOf(reg.responsable_correo)<0)para.push(reg.responsable_correo);
  try{await R('portal_notificaciones',{method:'POST',headers:{Prefer:'return=minimal'},body:para.map(p=>({tipo:'flotilla_supervision_fallas',para:p,mensaje:txt,datos:{eco:reg.eco,modulo:'Flotilla'}}))});}catch(e){console.warn('[supervisión] aviso',e);}
}

// ── Historial ──
async function cargarHistorial(silencio){
  try{
    S.lista=await R('flotilla_supervisiones?select=id,creado_en,eco,unidad,placas,plaza,responsable_nombre,supervisor_nombre,resultado,fallas,puntos,notas&order=creado_en.desc&limit=1000')||[];
  }catch(e){S.lista=[];if(!silencio)toast('No se pudo cargar el historial: '+e.message,'err');}
  const c=document.getElementById('fsp-hcnt');if(c)c.textContent=S.lista.length;
  if(S.tab==='hist')pintar();
}
function histHTML(){
  if(!S.lista)return '<div class="fsp-sk"></div><div class="fsp-sk"></div><div class="fsp-sk"></div>';
  const q=norm(S.hq);const l=S.lista.filter(x=>!q||norm(x.eco+' '+x.unidad+' '+x.placas+' '+x.responsable_nombre+' '+x.supervisor_nombre+' '+x.resultado).includes(q));
  const pags=Math.max(1,Math.ceil(l.length/PAG));if(S.pag>pags)S.pag=pags;
  const h='<input class="fsp-in" placeholder="Busca por ECO, persona o resultado" value="'+esc(S.hq)+'" oninput="flSupHBuscar(this.value)" style="margin-bottom:10px">';
  if(!S.lista.length)return h+'<div class="fsp-empty"><b>Todavía no hay revisiones</b>Cuando guardes la primera, aparecerá aquí.</div>';
  if(!l.length)return h+'<div class="fsp-empty"><b>Sin resultados</b>Prueba con otro dato.</div>';
  return h+l.slice((S.pag-1)*PAG,S.pag*PAG).map(x=>'<div class="fsp-row" onclick="flSupVer('+x.id+')"><b>'+esc(x.eco)+'</b><div class="m">'+esc(x.unidad||'')+'<small>'+fFecha(x.creado_en)+' · Revisó '+esc(x.supervisor_nombre||'—')+(x.responsable_nombre?' · La trae '+esc(x.responsable_nombre):'')+'</small></div>'+
    '<span class="fsp-bdg '+(x.fallas?'mal':'ok')+'" title="'+(x.fallas?x.fallas+' punto(s) con falla':'Cumple en todo')+'">'+(x.fallas?x.fallas+' falla(s)':'Cumple')+'</span></div>').join('')+
    (pags>1?'<div class="fsp-pag"><button class="fsp-b" '+(S.pag<=1?'disabled':'')+' onclick="flSupPag(-1)">Anterior</button><span>Página '+S.pag+' de '+pags+'</span><button class="fsp-b" '+(S.pag>=pags?'disabled':'')+' onclick="flSupPag(1)">Siguiente</button></div>':'');
}
window.flSupHBuscar=function(t){S.hq=t;S.pag=1;const b=document.getElementById('fsp-body');const pos=t.length;b.innerHTML=histHTML();const i=b.querySelector('input');if(i){i.focus();i.setSelectionRange(pos,pos);}};
window.flSupPag=function(n){S.pag+=n;pintar();};
window.flSupVer=async function(id){
  let x;try{const r=await R('flotilla_supervisiones?id=eq.'+id+'&select=*');x=r&&r[0];}catch(e){toast('No se pudo abrir: '+e.message,'err');return;}
  if(!x)return;
  const filas=(x.puntos||[]).map((p,i)=>'<tr><td>'+(i+1)+'</td><td><b>'+esc(p.aspecto)+'</b></td><td style="text-align:center">'+(p.estatus==='si'?'<span class="fsp-bdg ok">Sí</span>':p.estatus==='no'?'<span class="fsp-bdg mal">No</span>':'<span class="fsp-bdg" style="background:#F1F5F9;color:#64748B">N/A</span>')+'</td><td>'+esc(p.observacion||'')+'</td></tr>').join('');
  const cuerpo='<div class="fsp-sel"><div style="flex:1"><b>ECO '+esc(x.eco)+' · '+esc(x.unidad||'')+'</b><small>'+(x.placas?'Placas '+esc(x.placas)+' · ':'')+(x.plaza?esc(x.plaza)+' · ':'')+fFecha(x.creado_en)+'</small></div><span class="fsp-bdg '+(x.fallas?'mal':'ok')+'">'+esc(x.resultado)+'</span></div>'+
    '<table style="width:100%;border-collapse:collapse;font-size:12.5px" class="fsp-tb"><thead><tr style="text-align:left;color:#64748B;font-size:10.5px;text-transform:uppercase"><th style="padding:6px">No.</th><th style="padding:6px">Aspecto</th><th style="padding:6px;text-align:center">Estatus</th><th style="padding:6px">Observaciones</th></tr></thead><tbody>'+filas.replace(/<td/g,'<td style="padding:7px 6px;border-top:1px solid #F1F5F9"')+'</tbody></table>'+
    (x.notas?'<div style="margin-top:10px;font-size:12.5px"><b>Comentarios:</b> '+esc(x.notas)+'</div>':'')+
    '<div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:14px;font-size:12.5px"><div><span class="fsp-lbl">Responsable</span>'+esc(x.responsable_nombre||'—')+'</div><div><span class="fsp-lbl">Revisó</span>'+esc(x.supervisor_nombre||'—')+'</div><div><span class="fsp-lbl">Firma</span>'+(x.firma?'<img class="fsp-firmaimg" src="'+x.firma+'" alt="Firma">':'Sin firma')+'</div></div>';
  window.__fspImprimir=cuerpo;
  modal('fsp-ver',cabecera(IC.sup,'Revisión ECO '+esc(x.eco),'Checklist de Revisión y Cumplimiento',"document.getElementById('fsp-ver').remove()")+'<div class="fsp-bd">'+cuerpo+'</div>'+
    '<div class="fsp-ft"><button class="fsp-b" onclick="flSupImprimir()">'+svg(IC.print)+' Imprimir / PDF</button><button class="fsp-b pri full" onclick="document.getElementById(\'fsp-ver\').remove()">Cerrar</button></div>');
};
window.flSupImprimir=function(){
  const w=window.open('','_blank');if(!w){toast('Permite ventanas emergentes para imprimir.','err');return;}
  w.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>Checklist de Revisión y Cumplimiento</title><style>body{font-family:Arial,sans-serif;color:#0A1628;padding:24px}h1{color:'+NAVY+';font-size:20px;margin:0 0 2px}.s{color:#64748B;font-size:12px;margin-bottom:14px;border-bottom:3px solid '+RED+';padding-bottom:8px}.fsp-sel{background:#EEF2FF;border-radius:8px;padding:10px;display:flex;justify-content:space-between;margin-bottom:10px}.fsp-sel small{display:block;color:#475569}.fsp-bdg{font-weight:700;font-size:11px;padding:2px 8px;border-radius:20px}.fsp-bdg.ok{background:#DCFCE7;color:#15803D}.fsp-bdg.mal{background:#FEE2E2;color:#B91C1C}.fsp-lbl{display:block;font-size:10px;text-transform:uppercase;color:#64748B;font-weight:700}.fsp-firmaimg{max-width:220px;border:1px solid #ccc}</style></head><body><h1>TECNOCONTROL · Checklist de Revisión y Cumplimiento</h1><div class="s">Supervisión física de unidades · Juntos por una flotilla segura y eficiente</div>'+window.__fspImprimir+'</body></html>');
  w.document.close();setTimeout(()=>w.print(),400);
};

// ══════════════ BOTONES (se ponen solos) ══════════════
const ICON_RAIL_POL='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+IC.pol+'"/></svg>';
const ICON_RAIL_SUP='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2h6v3H9zM8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2M9 13l2 2 4-4"/></svg>';
function botonPortal(){
  const ref=document.getElementById('fl-tb-chksemanal');if(!ref)return;
  const cont=ref.parentElement&&ref.parentElement.style&&ref.parentElement.style.position==='relative'?ref.parentElement:ref;
  if(!document.getElementById('fl-tb-politicas')){
    const b=document.createElement('button');b.className='fl-tab-btn';b.id='fl-tb-politicas';b.title='Políticas de Flotilla';b.innerHTML=ICON_RAIL_POL;b.onclick=()=>window.flSupPoliticas(false);
    cont.insertAdjacentElement('afterend',b);
  }
  if(tieneAcceso()&&!document.getElementById('fl-tb-supervision')){
    const b=document.createElement('button');b.className='fl-tab-btn';b.id='fl-tb-supervision';b.title='Supervisión física (Checklist de Revisión y Cumplimiento)';b.innerHTML=ICON_RAIL_SUP;b.onclick=()=>window.flSupAbrir();
    cont.insertAdjacentElement('afterend',b);
  }
  if(ref.offsetParent)revisarPoliticas();   // Flotilla está abierta: avisa de políticas si no las ha leído
}
// App: un solo botón redondo (no cabe más en el encabezado del teléfono). Abre un menú con las opciones.
function botonApp(){
  const u=document.getElementById('fm-user-btn');if(!u)return;css();
  if(!document.getElementById('fsp-app-menu')){
    const b=document.createElement('button');b.className='fsp-app-ic';b.id='fsp-app-menu';b.title='Políticas y supervisión';b.setAttribute('aria-label','Políticas y supervisión');
    b.innerHTML=svg(IC.pol,17);b.onclick=()=>window.flSupMenu();
    u.insertAdjacentElement('beforebegin',b);
  }
  if(yo())revisarPoliticas();
}
window.flSupMenu=function(){
  if(!tieneAcceso())return window.flSupPoliticas(false);
  const op=(ic,t,s,fn)=>'<button class="fsp-veh" style="padding:14px" onclick="document.getElementById(\'fsp-menu\').remove();'+fn+'"><span class="fsp-it-ic">'+svg(ic,18)+'</span><span style="flex:1"><b style="display:block;font-size:14px;color:#0A1628">'+t+'</b><small>'+s+'</small></span></button>';
  modal('fsp-menu',cabecera(IC.pol,'Flotilla','Elige qué quieres abrir',"document.getElementById('fsp-menu').remove()")+
    '<div class="fsp-bd">'+op(IC.pol,'Políticas de Flotilla','Las reglas que todos deben cumplir','flSupPoliticas(false)')+op(IC.sup,'Supervisión física','Checklist de Revisión y Cumplimiento de una unidad','flSupAbrir()')+'</div>');
};
setInterval(()=>{try{esApp()?botonApp():botonPortal();}catch(e){}},1500);
console.log('[flotilla-supervision] Políticas + supervisión física listas');
})();
