// ═══════════════════════════════════════════════════════════════════════
//  rh-departamento.js — Departamento de Recursos Humanos (29-oct-2026)
// ═══════════════════════════════════════════════════════════════════════
//  Lo carga rh.js al entrar al área "Recursos Humanos" (index.html no cambia).
//  Junta en un solo lugar a TODO el personal de todas las áreas:
//    · colaboradores (expediente de RH, Firestore)  · ops_tecnicos (Operaciones)
//    · usuarios del portal  · fl_usuarios (Flotilla)
//  y lo que cada persona tiene en otras áreas: herramienta, vehículo, viáticos sin
//  comprobar, comisiones por pagar, permisos y guardias.
//  23-dic-2026: Personal y Expedientes son UNA sola cosa (antes se repetían y no coincidían).
//    · La plantilla son las personas con expediente; las cuentas de Operaciones, Portal y
//      Flotilla se ligan solas a su persona por correo o por nombre.
//    · Expediente, asignaciones, contratos, actas, puestos y sueldos, organigrama e historial
//      viven en rh-expediente.js.  · Los módulos del área salen como botones de este panel.
//    · Se quitó "Indicadores capturados". Colores del panel: amarillo (principal) y rosa pastel #FFB5C0.
// ═══════════════════════════════════════════════════════════════════════
(function(){
'use strict';
if(window.tcRHDepto) return;
const SB_URL='https://vlbyjoqessxcmkejcujp.supabase.co', SB_KEY='sb_publishable_18A7j06AwZqdw3gmqUDJHQ_Twu0t2a8';
let _c=null,_cp=null;
function sb(){ if(window.tcSupabase) return Promise.resolve(window.tcSupabase); if(_c) return Promise.resolve(_c); if(_cp) return _cp;
  _cp=import('https://esm.sh/@supabase/supabase-js@2').then(m=>{_c=m.createClient(SB_URL,SB_KEY);return _c;}).catch(e=>{_cp=null;throw e;}); return _cp; }
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const din=n=>'$'+(Number(n)||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoy=()=>iso(new Date());
function sumar(x,n){ const d=new Date(x+'T12:00:00'); d.setDate(d.getDate()+n); return iso(d); }
const fc=x=>{ if(!x) return '—'; const d=new Date(String(x).slice(0,10)+'T12:00:00'); return isNaN(d)?String(x):d.toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'}); };
const MES=m=>new Date(m+'-15T12:00:00').toLocaleDateString('es-MX',{month:'long',year:'numeric'});
const yoCorreo=()=>String((window.auth&&window.auth.currentUser&&window.auth.currentUser.email)||'').toLowerCase();
function toast(t){ if(window.mostrarToast) window.mostrarToast('Recursos Humanos',t,'✅'); else if(window.mostrarPush) window.mostrarPush('Recursos Humanos',t); }
function csv(nombre,filas){ const e=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"'; const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff'+filas.map(r=>r.map(e).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})); a.download=nombre+'_'+hoy()+'.csv'; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500); }
// Nombre en orden nombre(s) + apellidos, con mayúscula inicial
function titulo(n){ return String(n||'').toLowerCase().replace(/(^|[\s\-'])([a-záéíóúñü])/g,(m,a,b)=>a+b.toUpperCase()).replace(/\s+/g,' ').trim(); }
// Fecha de nacimiento a partir de la CURP (posiciones 5-10: AAMMDD)
function nacDeCURP(curp){ const m=String(curp||'').toUpperCase().match(/^[A-Z]{4}(\d{2})(\d{2})(\d{2})/); if(!m) return null; const yy=Number(m[1]); const y=(yy>Number(String(new Date().getFullYear()).slice(2))?1900:2000)+yy; return y+'-'+m[2]+'-'+m[3]; }

// Fecha a AAAA-MM-DD (acepta "15 ENERO 2026" y dd/mm/aaaa)
function fISO(x){ const t=String(x||'').trim(); let m; if(!t) return ''; if((m=t.match(/^(\d{4})-(\d{2})-(\d{2})/))) return m[0];
  if((m=t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/))) return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  const M=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic']; if((m=norm(t).match(/^(\d{1,2}) (?:de )?([a-z]{3})[a-z]* (?:del? )?(\d{4})$/))&&M.includes(m[2])) return m[3]+'-'+String(M.indexOf(m[2])+1).padStart(2,'0')+'-'+m[1].padStart(2,'0'); return ''; }
// ¿Es la misma persona? "Marco Vázquez" = "Marco Arturo Vazquez Sandoval"; tolera una letra distinta por palabra y el orden.
const PAL_NO=new Set(['de','la','del','los','las','y']);
const palabras=n=>norm(n).replace(/[^a-z0-9 ]/g,' ').split(' ').filter(x=>x.length>1&&!PAL_NO.has(x));
function casi(a,b){ if(a===b) return true; if(a.length<4||b.length<4||Math.abs(a.length-b.length)>1) return false; let i=0; while(i<a.length&&a[i]===b[i]) i++; const x=a.slice(i),y=b.slice(i); return x.slice(1)===y||y.slice(1)===x||x.slice(1)===y.slice(1); }
// Devuelve a la única persona que coincide, o null si no hay o hay duda.
function empatar(nombre,lista){ const t=palabras(nombre); if(t.length<2) return null;
  let c=lista.filter(p=>{ const q=p._pal||(p._pal=palabras(p.nombre)); if(q.length<2) return false; const [m,l]=t.length<=q.length?[t,q]:[q,t], L=l.slice(); return m.every(w=>{ const i=L.findIndex(z=>casi(w,z)); if(i<0) return false; L.splice(i,1); return true; }); });
  if(c.length>1){ const e=c.filter(p=>norm(p.nombre)===norm(nombre)); if(e.length) c=e; }
  if(c.length>1){ const e=c.filter(p=>casi(p._pal[0],t[0])); if(e.length) c=e; }
  return c.length===1?c[0]:null; }

// ───────────── Iconos (SVG) ─────────────
const sv=d=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const IC={
  tablero:sv('<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>'),
  personas:sv('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'),
  cal:sv('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  lista:sv('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  flechas:sv('<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'),
  carpeta:sv('<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>'),
  grafica:sv('<path d="M18 20V10M12 20V4M6 20v-6"/>'),
  nomina:sv('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'),
  tv:sv('<rect x="2" y="7" width="20" height="15" rx="2"/><path d="M17 2l-5 5-5-5"/>'),
  buscar:sv('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  caja:sv('<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>'),
  contrato:sv('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>'),
  acta:sv('<path d="M12 3v18M5 21h14M5 7h14M5 7l-3 7h6zM19 7l-3 7h6z"/>'),
  sube:sv('<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>'),
  arbol:sv('<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/><path d="M12 7v5M5 16v-4h14v4"/>'),
  hist:sv('<path d="M12 8v4l3 3"/><path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/>'),
  exp:sv('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
  cerrar:sv('<path d="M18 6 6 18M6 6l12 12"/>'),
  alerta:sv('<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>'),
  llave:sv('<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>'),
  auto:sv('<path d="M5 17h14M6 17l1-6h10l1 6M8 11V7h8v4"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>'),
  dinero:sv('<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>'),
  pastel:sv('<path d="M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1M2 21h20M7 8v3M12 8v3M17 8v3"/>'),
};
// ───────────── Estilo (barra azul, tarjetas con cabecera de color) ─────────────
function css(){ if(document.getElementById('rhd2-css')) return; const st=document.createElement('style'); st.id='rhd2-css'; st.textContent=`
#rhd2{display:grid;grid-template-columns:230px 1fr;background:#FFFDF3;border-radius:20px;overflow:hidden;margin:6px 0 24px;min-height:680px;font-family:inherit;color:#0f172a;box-shadow:0 10px 30px rgba(176,0,104,.10)}
@media(max-width:1000px){#rhd2{grid-template-columns:1fr}}
.rhd2-nav{background:linear-gradient(180deg,#FFE35A 0%,#FFD026 100%);color:#5A2233;padding:20px 14px;display:flex;flex-direction:column;gap:2px;border-radius:0 34px 0 0}
.rhd2-nav .marca{font-size:17px;font-weight:800;color:#5A2233;padding:2px 10px 4px}.rhd2-nav .sub{font-size:11px;color:#6B4A00;padding:0 10px 14px}
.rhd2-nav .grp{font-size:10px;letter-spacing:.9px;color:#7A5200;font-weight:800;padding:12px 10px 6px;text-transform:uppercase}
.rhd2-nav button{display:flex;align-items:center;gap:10px;border:none;background:none;color:#5A2233;font-family:inherit;font-size:13px;font-weight:600;padding:9px 12px;border-radius:12px;cursor:pointer;text-align:left;width:100%}
.rhd2-nav button:hover{background:rgba(255,255,255,.45)}.rhd2-nav button.on{background:#FFB5C0;color:#5A2233;box-shadow:0 4px 12px rgba(0,0,0,.12)}
.rhd2-nav button b{margin-left:auto;background:#FFB5C0;color:#5A2233;border-radius:99px;font-size:10.5px;padding:1px 7px}
.rhd2-main{padding:22px 24px;min-width:0}
.rhd2-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:16px}
.rhd2-t{font-size:24px;font-weight:800;color:#8C3049;letter-spacing:-.3px}.rhd2-s{font-size:12.5px;color:#64748b;margin-top:3px;max-width:760px;line-height:1.45}
.rhd2-big{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-bottom:16px}
.rhd2-big>div{border-radius:14px;padding:14px 16px;color:#fff;display:flex;gap:12px;align-items:center;cursor:pointer}
.rhd2-big .ico{width:42px;height:42px;border-radius:12px;background:rgba(255,255,255,.55);display:flex;align-items:center;justify-content:center;flex-shrink:0}
.rhd2-big .n{font-size:24px;font-weight:800;line-height:1}.rhd2-big .l{font-size:11.5px;opacity:.9;margin-top:3px;font-weight:600}
.rhd2-card{background:#fff;border-radius:16px;border:1px solid #e2e8f0;padding:14px 16px}
.rhd2-ct{font-size:13.5px;font-weight:800;color:#8C3049;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px}
.rhd2-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin-bottom:12px}
.rhd2-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.rhd2-in{height:38px;border:1px solid #F3DFA0;background:#fff;border-radius:10px;padding:0 12px;font-size:13px;font-family:inherit;color:#0f172a}
.rhd2-btn{height:38px;border:1px solid #F3DFA0;background:#fff;border-radius:10px;padding:0 13px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;display:inline-flex;gap:7px;align-items:center;color:#8C3049}
.rhd2-btn.pri{background:#FFD91A;border-color:#F2C400;color:#5A2233}.rhd2-btn.pri:hover{background:#FFCF00}.rhd2-btn.roj{background:#C62828;border-color:#C62828;color:#fff}
.rhd2-chip{border:1px solid #F3DFA0;background:#fff;border-radius:99px;padding:5px 12px;font-size:12px;font-weight:700;color:#475569;cursor:pointer;font-family:inherit}.rhd2-chip.on{background:#FFB5C0;border-color:#F797A6;color:#5A2233}
.rhd2-tbl{width:100%;border-collapse:separate;border-spacing:0 6px;font-size:12.5px}
.rhd2-tbl th{text-align:left;font-size:10.5px;color:#94a3b8;text-transform:uppercase;font-weight:800;padding:0 10px;white-space:nowrap}
.rhd2-tbl td{background:#fff;padding:10px;border-top:1px solid #e2e8f0;border-bottom:1px solid #e2e8f0;vertical-align:middle}
.rhd2-tbl td:first-child{border-left:1px solid #e2e8f0;border-radius:12px 0 0 12px}.rhd2-tbl td:last-child{border-right:1px solid #e2e8f0;border-radius:0 12px 12px 0}
.rhd2-tbl tr.cl td{cursor:pointer}.rhd2-tbl tr.cl:hover td{background:#FFF9DB}
.rhd2-av{width:34px;height:34px;border-radius:50%;background:#FFE6EA;color:#8C3049;font-weight:800;font-size:12px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden}
.rhd2-av img{width:100%;height:100%;object-fit:cover}
.rhd2-tag{display:inline-block;font-size:10px;font-weight:800;border-radius:99px;padding:2px 8px;margin:1px 2px 1px 0;white-space:nowrap}
.rhd2-pill{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:800;border-radius:99px;padding:3px 9px;white-space:nowrap}
.rhd2-barra{height:8px;background:#e2e8f0;border-radius:99px;overflow:hidden}.rhd2-barra i{display:block;height:100%;border-radius:99px}
.rhd2-mod{position:fixed;inset:0;background:rgba(15,23,42,.55);z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px}
.rhd2-box{background:#fff;border-radius:18px;width:900px;max-width:97vw;max-height:94vh;overflow-y:auto;padding:22px 24px}.rhd2-box.sm{width:560px}
.rhd2-f{background:#f8fafc;border-radius:12px;padding:10px 12px}.rhd2-k{font-size:10px;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:.4px;margin-bottom:2px}.rhd2-v{font-size:13px;color:#0f172a;font-weight:600}
.rhd2-gr{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:12px 0}
.rhd2-lb{font-size:11.5px;font-weight:700;color:#475569}.rhd2-fi{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:10px;padding:9px 11px;font-size:13px;margin:4px 0 11px;font-family:inherit}
.rhd2-vacio{background:#fff;border:1px dashed #cbd5e1;border-radius:14px;padding:26px;text-align:center;color:#94a3b8;font-size:13px}

.rhd2-nav button b{flex-shrink:0}.rhd2-nav button.on b{background:#fff;color:#5A2233}.rhd2-nav button svg{flex-shrink:0}.rhd2-nav .pie{margin-top:auto;font-size:10.5px;color:#6B4A00;line-height:1.5;padding:14px 10px 0}
.rhd2-btn:disabled{opacity:.45;cursor:not-allowed}.rhd2-nav button:focus-visible,.rhd2-btn:focus-visible,.rhd2-chip:focus-visible{outline:3px solid #8C3049;outline-offset:1px}
.rhd2-tw{overflow-x:auto}
#rhd2-modulo .tcm-tt.on,#rhd2-modulo .tcm-tab.on{color:#8C3049;border-bottom-color:#FFD91A}#rhd2-modulo .tcm-tab.on em{background:#FFB5C0;color:#5A2233}#rhd2-modulo .tcm-b.pri{background:#FFD91A;border-color:#F2C400;color:#5A2233}#rhd2-modulo .tcm-hd h3{color:#8C3049;font-size:22px}
@media(max-width:700px){.rhd2-main{padding:16px 12px}}
`; document.head.appendChild(st); }
function modal(html,sm){ let m=document.getElementById('rhd2-modal'); if(!m){ m=document.createElement('div'); m.id='rhd2-modal'; document.body.appendChild(m); }
  m.innerHTML=html?'<div class="rhd2-mod" onclick="if(event.target===this)window.__rhdCerrar()"><div class="rhd2-box'+(sm?' sm':'')+'">'+html+'</div></div>':''; }
window.__rhdCerrar=()=>modal('');
const pill=(t,c,bg)=>'<span class="rhd2-pill" style="color:'+c+';background:'+bg+'">'+esc(t)+'</span>';
const iniciales=n=>titulo(n).split(' ').filter(Boolean).slice(0,2).map(x=>x[0]).join('');

// ═════════════ DATOS: un solo padrón con todas las fuentes ═════════════
const D={ personas:[], sueltas:[], jefesDepto:{}, quien:()=>null, aus:[], ind:[], herr:{}, veh:[], via:[], com:[], guard:[], cargado:false, cargando:null, err:null };
const S={ secc:'tablero', q:'', estatus:'activo', depto:'', mes:hoy().slice(0,7), periodo:'semana', perIni:null, id:null, tab:'datos', pag:0 };
async function cargarTodo(forzar){
  if(D.cargando&&!forzar) return D.cargando;
  D.cargando=(async()=>{
    const c=await sb();
    const docs=col=>c.from('ops_docs').select('doc_id,datos').eq('coleccion',col).limit(2000).then(r=>r.data||[]).catch(()=>[]);
    const fl=col=>c.from('fl_docs').select('ref,datos').eq('col',col).limit(2000).then(r=>r.data||[]).catch(()=>[]);
    const colabsP=(async()=>{ try{ const fs=await (window.tcFSPuente?window.tcFSPuente():import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js')); const snap=await fs.getDocs(fs.collection(window.db,'colaboradores')); return snap.docs.map(d=>({...d.data(),id:d.id})); }catch(e){ throw new Error('No se pudo leer el expediente del personal: '+(e.message||e)); } })();
    const [colabs,tecs,usus,flu,aus,ind,herr,veh,via,com,guard,orgCfg,privados,noPersonal]=await Promise.all([ colabsP, docs('ops_tecnicos'), docs('usuarios'), fl('fl_usuarios'),
      c.from('rh_solicitudes_ausencia').select('*').order('fecha_inicio',{ascending:false}).limit(2000).then(r=>r.data||[]).catch(()=>[]),
      docs('rh_indicadores'),
      c.from('ops_herramientas').select('folio,descripcion,estado,tecnico_actual_id').not('tecnico_actual_id','is',null).limit(5000).then(r=>r.data||[]).catch(()=>[]),
      fl('flotilla_vehiculos'),
      c.from('ops_solicitudes_viaticos').select('id,folio,estatus,responsable_email,responsable_nombre,monto_entregado,deposito,total,cierre,fecha_limite_comprobacion,destino').in('estatus',['Pendiente','Pagada']).limit(2000).then(r=>r.data||[]).catch(()=>[]),
      c.from('ops_comisiones').select('tecnico_id,tecnico_nombre,tecnico_correo,monto,estatus,concepto,servicio_nombre,fecha_servicio').limit(5000).then(r=>r.data||[]).catch(()=>[]),
      docs('ops_guardias_programadas'), docs('config_organigrama'),
      // Datos personales: viven en la tabla privada de RH. Quien no tiene acceso recibe una lista vacía.
      (window.tcSbSesion?window.tcSbSesion().then(s=>s.from('rh_privados').select('colaborador_id,datos').limit(1000)).then(r=>r.data||[]):Promise.resolve([])).catch(()=>[]), docs('rh_config').then(r=>((r.find(x=>x.doc_id==='cuentas')||{}).datos||{}).noPersonal||[]) ]);
    // ── Plantilla = personas con expediente. Las cuentas de las demás áreas se ligan a su persona. ──
    const cor=x=>{ const t=String(x||'').toLowerCase().trim(); return t.includes('@')?t:''; };
    const priv=new Map(privados.map(x=>[x.colaborador_id,x.datos||{}])); colabs.forEach(x=>Object.assign(x,priv.get(x.id)||{}));
    const P=[], porCor=new Map(), porNom=new Map(), porId=new Map();
    colabs.forEach(x=>{ if(!(x.nombre||'').trim()&&!x.correo) return; const p={colab:x,nombre:String(x.nombre||x.correo),cuentas:[],baja:String(x.estatus||'').toLowerCase()==='baja'}; P.push(p); porId.set(x.id,p);
      [cor(x.correo),cor(x.id)].filter(Boolean).forEach(c=>porCor.set(c,p)); if(x.nombre&&(!porNom.has(norm(x.nombre))||!p.baja)) porNom.set(norm(x.nombre),p); });
    const cuentas=[];
    tecs.forEach(r=>{ const x=r.datos||{}; if(x.demo||!(x.nombre||'').trim()) return; cuentas.push({k:'ops:'+r.doc_id,src:'ops',area:'Operaciones',id:r.doc_id,datos:x,nombre:x.nombre,correo:cor(x.correo),activa:String(x.estatus||'').toLowerCase()!=='baja'}); });
    usus.forEach(r=>{ const x=r.datos||{}; const c=cor(x.correo||x.email); if(!c&&!x.nombre) return; cuentas.push({k:'usu:'+r.doc_id,src:'usu',area:'Portal',id:r.doc_id,datos:x,nombre:x.nombre||'',correo:c,activa:x.activo!==false}); });
    flu.forEach(r=>{ const x=r.datos||{}; const c=cor(x.correo||x.email||x['email ']), n=x.nombre||x['nombre ']||''; if(!c&&!n) return; cuentas.push({k:'fl:'+r.ref,src:'fl',area:'Flotilla',id:r.ref,datos:x,nombre:n.includes('@')?'':n,correo:c,activa:x.activo!==false}); });
    const ligadas=new Map(); P.forEach(p=>(p.colab.vinculos||[]).forEach(k=>ligadas.set(k,p)));
    const puede=(p,c)=>p&&!(p.colab.desvinculos||[]).includes(c.k);
    const ligar=(p,c)=>{ c.p=p; p.cuentas.push(c); if(c.correo&&!porCor.has(c.correo)) porCor.set(c.correo,p); };
    const pasada=f=>cuentas.forEach(c=>{ if(c.p) return; const p=f(c); if(puede(p,c)) ligar(p,c); });
    const vivos=P.filter(p=>!p.baja);
    pasada(c=>ligadas.get(c.k)); pasada(c=>c.correo&&porCor.get(c.correo)); pasada(c=>c.nombre&&porNom.get(norm(c.nombre)));
    pasada(c=>c.nombre&&(empatar(c.nombre,vivos)||empatar(c.nombre,P))); pasada(c=>c.correo&&porCor.get(c.correo));
    const noPers=new Set(noPersonal);
    const esCuenta=p=>/@/.test(p.nombre)||p.colab.noPersonal===true;
    const una=(L,f)=>{ for(const c of L){ const v=f(c.datos); if(v) return v; } return ''; };
    D.personas=P.filter(p=>!esCuenta(p)).map(p=>{ const C=p.colab, ops=p.cuentas.filter(c=>c.src==='ops').sort((a,b)=>b.activa-a.activa), usu=p.cuentas.filter(c=>c.src==='usu').sort((a,b)=>b.activa-a.activa), flo=p.cuentas.filter(c=>c.src==='fl');
      const curp=C.curp||'', correos=[...new Set([cor(C.correo),...p.cuentas.map(c=>c.correo)].filter(Boolean))];
      return { key:C.id, colabId:C.id, colab:C, cuentas:p.cuentas, correos, nombre:titulo(C.nombre), correo:cor(C.correo)||correos.find(c=>/\.mx$|\.com$/.test(c))||'', correoExp:cor(C.correo),
        fuentes:['RH',...new Set(p.cuentas.map(c=>c.area))], tecIds:ops.map(c=>c.id), tecId:ops[0]?ops[0].id:null,
        puesto:C.puesto||'', departamento:C.departamento||'', plaza:C.plaza||'', telefono:C.telefono||una(ops,x=>x.telefono), numEmpleado:C.num_empleado||'', jefe:C.jefe||'', jefeId:C.jefeId||'',
        domicilio:C.domicilio||'', rfc:C.rfc||'', curp, nss:C.nss||'', contrato:C.tipo_contrato||'', nacimiento:nacDeCURP(curp),
        // La "fecha de ingreso" de Operaciones es el día en que se registró la cuenta, no el ingreso real: no se usa.
        ingreso:fISO(C.fechaIngreso||C.fecha_ingreso), fechaBaja:fISO(C.fechaBaja||C.fecha_baja), motivoBaja:C.motivoBaja||C.motivo_baja||C.bajaMotivo||'',
        foto:C.foto||C.fotoUrl||una(ops,x=>x.fotoPerfil), estatus:p.baja?'baja':'activo', accesoPortal:usu.some(c=>c.activa), rolPortal:usu[0]?usu[0].datos.rol||'':'', rolFlotilla:una(flo,x=>x.rol),
        porCompletar:!p.baja&&!C.puesto&&!C.departamento };
    }).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es'));
    // Cuentas que no son de nadie de la plantilla (buzones, externos, exempleados sin expediente)
    const sueltas=new Map(); const meter=(k,nombre,correo,c,colabId)=>{ if(!sueltas.has(k)) sueltas.set(k,{key:k,nombre:'',correo:'',cuentas:[],colabId:null}); const o=sueltas.get(k); if(nombre&&!/@/.test(nombre)&&!o.nombre) o.nombre=titulo(nombre); if(correo) o.correo=correo; if(c) o.cuentas.push(c); if(colabId) o.colabId=colabId; o.ignorada=noPers.has(k); };
    P.filter(esCuenta).forEach(p=>{ const k=cor(p.colab.correo)||cor(p.nombre)||norm(p.nombre); meter(k,p.nombre,cor(k),null,p.colab.id); p.cuentas.forEach(c=>meter(k,c.nombre,c.correo,c)); });
    cuentas.filter(c=>!c.p).forEach(c=>meter(c.correo||norm(c.nombre),c.nombre,c.correo,c));
    D.sueltas=[...sueltas.values()].filter(x=>x.colabId||x.cuentas.some(c=>c.activa)).sort((a,b)=>(a.nombre||a.correo).localeCompare(b.nombre||b.correo,'es'));
    // Buscar a la persona dueña de un registro de otra área
    const pc=new Map(), pt=new Map(), pn=new Map(), cache=new Map(); D.personas.forEach(p=>{ p.correos.forEach(c=>pc.set(c,p)); p.tecIds.forEach(t=>pt.set(t,p)); if(!pn.has(norm(p.nombre))||p.estatus==='activo') pn.set(norm(p.nombre),p); });
    const act=D.personas.filter(p=>p.estatus==='activo');
    D.quien=(nombre,correo,tec)=>{ const k=[nombre,correo,tec].join('|'); if(cache.has(k)) return cache.get(k); const r=(tec&&pt.get(tec))||pc.get(cor(correo))||pc.get(cor(nombre))||pn.get(norm(nombre))||empatar(nombre,act)||empatar(nombre,D.personas)||null; cache.set(k,r); return r; };
    aus.forEach(a=>{ const p=D.quien(a.colaborador_nombre,a.colaborador_email,a.tecnico_id); a._p=p?p.key:null; });
    D.jefesDepto=(orgCfg[0]&&orgCfg[0].datos&&orgCfg[0].datos.jefesPorDepto)||{};
    D.aus=aus; D.ind=ind.map(r=>Object.assign({id:r.doc_id},r.datos||{})); D.via=via; D.com=com; D.guard=guard.map(r=>Object.assign({id:r.doc_id},r.datos||{}));
    D.herr={}; herr.filter(h=>h.estado!=='baja').forEach(h=>{ (D.herr[h.tecnico_actual_id]=D.herr[h.tecnico_actual_id]||[]).push(h); });
    D.veh=veh.map(r=>r.datos||{}).filter(v=>v.status!=='baja'); D.veh.forEach(v=>{ const p=v.responsable&&D.quien(v.responsable,'',null); v._p=p?p.key:null; });
    if(window.tcRHExp) await window.tcRHExp.cargar();
    D.cargado=true; D.err=null;
  })().catch(e=>{ D.err=e.message||String(e); console.error('[RH depto]',e); }).finally(()=>{ D.cargando=null; });
  return D.cargando;
}
// Lo que tiene cada persona en otras áreas
function enAreas(p){
  const mio=c=>p.correos.includes(String(c||'').toLowerCase());
  const herr=p.tecIds.flatMap(t=>D.herr[t]||[]);
  const veh=D.veh.filter(v=>v._p===p.key);
  const via=D.via.filter(v=>mio(v.responsable_email)&&v.estatus==='Pagada'&&!v.cierre);
  const com=D.com.filter(x=>p.tecIds.includes(x.tecnico_id)||mio(x.tecnico_correo)).filter(x=>x.estatus==='por_pagar');
  const aus=D.aus.filter(a=>a._p===p.key);
  const guard=D.guard.filter(g=>p.tecIds.includes(g.tecnicoId)&&String(g.semanaInicio||'')>=sumar(hoy(),-7));
  return {herr,veh,via,com,aus,guard};
}
function completitud(p){ const req=[['numEmpleado','Número de empleado'],['rfc','RFC'],['curp','CURP'],['nss','NSS'],['ingreso','Fecha de ingreso'],['telefono','Teléfono'],['departamento','Departamento'],['puesto','Puesto']];
  const oculto=!(window.tcRHExp&&window.tcRHExp.puede()); // a quien no puede ver los datos privados no se le marcan como faltantes
  const falta=req.filter(r=>!String(p[r[0]]||'').trim()&&!(oculto&&['rfc','curp','nss'].includes(r[0]))).map(r=>r[1]); return {pct:Math.round((req.length-falta.length)/req.length*100),falta}; }

// ═════════════ PINTAR ═════════════
const GRUPOS=[ ['Día a día',[ ['tablero','Tablero','tablero'],['personal','Personal y expedientes','personas'],['permisos','Permisos y vacaciones','cal'],['incidencias','Incidencias y prenómina','lista'],['movimientos','Altas y bajas','flechas'] ]],
  ['Expediente',[ ['asignaciones','Uniformes y asignaciones','caja'],['contratos','Contratos y documentos','contrato'],['actas','Actas administrativas','acta'],['sueldos','Puestos y sueldos','sube'],['organigrama','Organigrama','arbol'],['historial','Historial de cambios','hist'] ]],
  ['Unidades y caja',null], ['Cierre',[ ['nomina','Nómina e IMSS','nomina'] ]] ];
const deExp=new Set(['expediente','asignaciones','contratos','actas','sueldos','organigrama','historial']);
const CNT={}; // numeritos de los módulos del área
function cont(){ return document.getElementById('rhd2-app'); }
function pintar(){
  const el=cont(); if(!el) return; css();
  const activos=D.personas.filter(p=>p.estatus==='activo');
  const ausPend=D.aus.filter(a=>a.estatus==='Pendiente'||a.estatus==='Preautorizada').length;
  const X=window.tcRHExp, n={permisos:ausPend,contratos:X?X.cuenta('contratos'):0,actas:X?X.cuenta('actas'):0,organigrama:X?X.cuenta('organigrama'):0};
  const secN=S.secc==='expediente'?'personal':S.secc;
  const bt=(k,t,ico,c)=>'<button class="'+(secN===k?'on':'')+'" data-secc="'+esc(k)+'" onclick="window.__rhdIr(\''+esc(k)+'\')">'+ico+'<span>'+esc(t)+'</span>'+(c?'<b>'+c+'</b>':'')+'</button>';
  const mods=window.tcModulosDe?window.tcModulosDe('Recursos Humanos'):[];
  const nav='<nav class="rhd2-nav"><div class="marca">Recursos Humanos</div><div class="sub">'+activos.length+' personas activas</div>'+
    GRUPOS.map(([g,l])=>{ const h=l?l.map(([k,t,i])=>bt(k,t,IC[i],n[k])).join(''):mods.map(m=>bt('mod:'+m.id,m.titulo,sv('<path d="'+m.icono+'"/>'),CNT[m.id])).join(''); return h?'<div class="grp">'+g+'</div>'+h:''; }).join('')+
    '<button onclick="window.rhAbrirAvisosTV&&window.rhAbrirAvisosTV()">'+IC.tv+'<span>Avisos de la TV</span></button>'+
    '<div class="pie">Un solo padrón para todo el portal: el expediente de RH manda y las cuentas de Operaciones, Flotilla y Portal se ligan a él.</div></nav>';
  let tit='',sub='',cuerpo='';
  if(!D.cargado){ cuerpo=D.err?'<div class="rhd2-vacio" style="color:#b91c1c">No se pudo cargar: '+esc(D.err)+'</div>':'<div class="rhd2-vacio">Juntando la información de todas las áreas…</div>'; }
  else if(S.secc==='tablero'){ tit='Tablero de Recursos Humanos'; sub='Medibles del mes y todo lo que requiere atención, con información de todas las áreas.'; cuerpo=tableroHTML(); }
  else if(S.secc==='personal'){ tit='Personal y expedientes'; sub='Cada persona aparece una sola vez. Haz clic en ella para abrir su expediente completo y editarlo.'; cuerpo=personalHTML(); }
  else if(S.secc==='permisos'){ tit='Permisos, vacaciones y faltas'; sub='Un solo lugar para todo el personal. Es el mismo registro que ven Operaciones y la app de los técnicos: lo que se aprueba aquí se aparta en su calendario.'; cuerpo='<div id="rhd2-permisos" class="rhd2-card"><div class="rhd2-vacio">Cargando permisos…</div></div>'; }
  else if(S.secc==='incidencias'){ tit='Incidencias y prenómina'; sub='Lo que afecta la nómina del periodo, por persona: vacaciones, permisos con y sin goce, incapacidades, faltas, retardos, descuentos y comisiones por pagar. Se exporta para NOMIPAQ / CONTPAQi Nóminas.'; cuerpo=incidenciasHTML(); }
  else if(S.secc==='movimientos'){ tit='Altas y bajas'; sub='Movimientos de personal y lista de salida: antes de dar de baja a alguien, ves qué tiene pendiente en cada área (herramienta, vehículo, viáticos, comisiones).'; cuerpo=movimientosHTML(); }
  else if(deExp.has(S.secc)){ if(X){ const r=X.seccion(S.secc); tit=r.t; sub=r.s; cuerpo=r.h; } else cuerpo='<div class="rhd2-vacio">Cargando expediente…</div>'; }
  else if(S.secc.startsWith('mod:')) cuerpo='<div id="rhd2-modulo" class="rhd2-card"></div>';
  else { tit='Nómina e IMSS'; sub='Archivos listos para revisar e importar. El portal captura y da seguimiento; NOMIPAQ / CONTPAQi Nóminas y el IMSS siguen siendo los sistemas oficiales.'; cuerpo=nominaHTML(); }
  el.innerHTML='<div id="rhd2">'+nav+'<div class="rhd2-main"><div class="rhd2-hd"'+(S.secc.startsWith('mod:')?' style="display:none"':'')+'><div><div class="rhd2-t">'+esc(tit||'Recursos Humanos')+'</div><div class="rhd2-s">'+esc(sub)+'</div></div><button class="rhd2-btn" onclick="window.__rhdRecargar()">'+IC.hist+' Actualizar</button></div>'+cuerpo+'</div></div>';
  montarSlots();
}
// El directorio y los indicadores anteriores ya no se muestran (se guardan ocultos: rh.js los usa para leer documentos y capturar retardos).
function montarSlots(){
  const casa=document.getElementById('rhd2-casa');
  ['rh360-root','rh-dashboard'].forEach(id=>{ const n=document.getElementById(id); if(n&&casa&&n.parentNode!==casa) casa.appendChild(n); });
  if(S.secc==='permisos') montarPermisos();
  if(S.secc.startsWith('mod:')&&window.tcModuloMontar){ const id=S.secc.slice(4); window.tcModuloMontar(id,document.getElementById('rhd2-modulo'),'Recursos Humanos',ponerCnt); }
}
function ponerCnt(id,n){ CNT[id]=n||0; const b=document.querySelector('#rhd2 [data-secc="mod:'+id+'"]'); if(!b) return; let e=b.querySelector('b'); if(!n){ if(e) e.remove(); return; } if(!e){ e=document.createElement('b'); b.appendChild(e); } e.textContent=n; }
function contarModulos(){ (window.tcModulosDe?window.tcModulosDe('Recursos Humanos'):[]).forEach(m=>{ if(m.contar) Promise.resolve().then(()=>m.contar({area:'Recursos Humanos',usuario:window.tcMod.usuario(),contador:ponerCnt})).then(n=>ponerCnt(m.id,n)).catch(()=>{}); }); }
async function montarPermisos(){ const c=document.getElementById('rhd2-permisos'); if(!c) return;
  try{ if(!window.tcPermisos){ await new Promise((ok,ko)=>{ const s=document.createElement('script'); s.src='permisos.js?v=2'; s.onload=ok; s.onerror=()=>ko(new Error('No se pudo cargar permisos.js')); document.head.appendChild(s); }); }
    const correo=yoCorreo(), u=window.auth&&window.auth.currentUser;
    window.tcPermisos.panel(c,{ puedeAprobar:true, usuario:{correo,nombre:(u&&u.displayName)||correo}, titulo:'Permisos, vacaciones y faltas' });
  }catch(e){ c.innerHTML='<div style="color:#b91c1c">'+esc(e.message)+'</div>'; } }

// ── Tablero ──
function enMes(f,m){ return String(f||'').slice(0,7)===m; }
function diasEnRango(a,ini,fin){ const i=a.fecha_inicio>ini?a.fecha_inicio:ini, f=a.fecha_fin<fin?a.fecha_fin:fin; if(!i||!f||f<i) return 0; return Math.round((new Date(f+'T12:00:00')-new Date(i+'T12:00:00'))/864e5)+1; }
function tableroHTML(){
  const m=S.mes, H=hoy(), act=D.personas.filter(p=>p.estatus==='activo');
  const ini=m+'-01', fin=sumar(iso(new Date(new Date(ini+'T12:00:00').getFullYear(),new Date(ini+'T12:00:00').getMonth()+1,1)),-1);
  const altas=D.personas.filter(p=>enMes(p.ingreso,m)), bajas=D.personas.filter(p=>enMes(p.fechaBaja,m));
  const bajasInd=D.ind.filter(x=>x.tipo==='rotacion'&&(x.movimiento||'baja')==='baja'&&enMes(x.fecha,m));
  const nBajas=Math.max(bajas.length,bajasInd.length);
  const rot=act.length?Math.round(nBajas/act.length*1000)/10:0;
  const ausMes=D.aus.filter(a=>a.estatus==='Aprobada'||a.estatus==='Preautorizada');
  const diasAus=ausMes.reduce((s,a)=>s+diasEnRango(a,ini,fin),0);
  const diasLab=Math.max(1,Math.round((new Date(fin+'T12:00:00')-new Date(ini+'T12:00:00'))/864e5*6/7+6/7));
  const ausent=act.length?Math.round(diasAus/(act.length*diasLab)*1000)/10:0;
  const fueraHoy=ausMes.filter(a=>a.fecha_inicio<=H&&a.fecha_fin>=H&&!(a._p&&(D.personas.find(p=>p.key===a._p)||{}).estatus==='baja'));
  const pend=D.aus.filter(a=>a.estatus==='Pendiente'||a.estatus==='Preautorizada');
  const X=window.tcRHExp;
  const inc=act.map(p=>({p,c:completitud(p)})).filter(x=>x.c.pct<100).sort((a,b)=>a.c.pct-b.c.pct);
  const retardos=D.ind.filter(x=>x.tipo==='retardo'&&enMes(x.fecha,m)).length, actas=D.ind.filter(x=>x.tipo==='acta'&&enMes(x.fecha,m)).length+(X?X.actasMes(m):0);
  const mesN=Number(m.slice(5)), cumple=act.filter(p=>p.nacimiento&&Number(p.nacimiento.slice(5,7))===mesN).sort((a,b)=>a.nacimiento.slice(8).localeCompare(b.nacimiento.slice(8)));
  const aniv=act.filter(p=>p.ingreso&&Number(p.ingreso.slice(5,7))===mesN&&p.ingreso.slice(0,4)<m.slice(0,4));
  const pend2=act.map(p=>({p,a:enAreas(p)})).filter(x=>x.a.via.length);
  const porDep={}; act.forEach(p=>{ const d=p.departamento||'Sin departamento'; porDep[d]=(porDep[d]||0)+1; }); const deps=Object.entries(porDep).sort((a,b)=>b[1]-a[1]); const maxD=deps.length?deps[0][1]:1;
  const big=(bg,ico,n,l,fn)=>'<div style="background:'+bg+(/^#FF/.test(bg)?';color:#5A2233':'')+'" onclick="'+fn+'"><div class="ico">'+ico+'</div><div><div class="n">'+n+'</div><div class="l">'+l+'</div></div></div>';
  const lista=(arr,fn)=>arr.length?arr.map(fn).join(''):'<div style="font-size:12px;color:#94a3b8">Nada por ahora.</div>';
  const fila=(izq,der,fn)=>'<div '+(fn?'onclick="'+fn+'" ':'')+'style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;'+(fn?'cursor:pointer':'')+'">'+izq+'<span>'+der+'</span></div>';
  return '<div class="rhd2-bar"><div style="display:inline-flex;align-items:center;border:1px solid #F3DFA0;background:#fff;border-radius:10px;height:38px"><button class="rhd2-btn" style="border:none;height:36px" onclick="window.__rhdMes(-1)">‹</button><span style="font-size:13px;font-weight:800;color:#8C3049;text-transform:capitalize;padding:0 10px;min-width:150px;text-align:center">'+MES(m)+'</span><button class="rhd2-btn" style="border:none;height:36px" onclick="window.__rhdMes(1)">›</button></div></div>'+
    '<div class="rhd2-big">'+big('#FFD91A',IC.personas,act.length,'Plantilla activa',"window.__rhdIr('personal')")+big('#FFB5C0',IC.flechas,altas.length+' / '+nBajas,'Altas / bajas del mes',"window.__rhdIr('movimientos')")+
      big('#FFEB8A',IC.grafica,rot+'%','Rotación del mes',"window.__rhdIr('movimientos')")+big('#FFD5DC',IC.cal,ausent+'%','Ausentismo ('+diasAus+' días)',"window.__rhdIr('incidencias')")+'</div>'+
    '<div class="rhd2-grid">'+
      '<div class="rhd2-card"><div class="rhd2-ct">Hoy fuera de la oficina <span>'+pill(fueraHoy.length+' persona(s)','#0e7490','#cffafe')+'</span></div>'+lista(fueraHoy.slice(0,8),a=>fila('<b>'+esc(titulo(a.colaborador_nombre))+'</b>',pill(a.tipo+' · regresa '+fc(sumar(a.fecha_fin,1)),'#0e7490','#ecfeff')))+'</div>'+
      '<div class="rhd2-card"><div class="rhd2-ct">Permisos por resolver <span>'+pill(pend.length,'#b45309','#fef3c7')+'</span></div>'+lista(pend.slice(0,8),a=>fila('<span><b>'+esc(titulo(a.colaborador_nombre))+'</b> · '+esc(a.tipo)+'</span>',pill(a.estatus==='Preautorizada'?'Falta RH':'Falta jefe',a.estatus==='Preautorizada'?'#8C3049':'#b45309',a.estatus==='Preautorizada'?'#FFE6EA':'#fef3c7'),"window.__rhdIr('permisos')"))+'</div>'+
      '<div class="rhd2-card"><div class="rhd2-ct">Expedientes incompletos <span>'+pill(inc.length,'#b91c1c','#fee2e2')+'</span></div>'+lista(inc.slice(0,8),x=>fila('<b>'+esc(x.p.nombre)+'</b>','<span style="font-size:11px;color:#64748b">'+x.c.pct+'% · falta '+esc(x.c.falta.slice(0,2).join(', '))+(x.c.falta.length>2?'…':'')+'</span>',"window.__rhdPersona('"+esc(x.p.key)+"')"))+'</div>'+
    '</div><div class="rhd2-grid">'+
      '<div class="rhd2-card"><div class="rhd2-ct">Personal por departamento</div>'+deps.map(([d,n])=>'<div style="margin-bottom:7px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:#334155"><span>'+esc(d)+'</span><span>'+n+'</span></div><div class="rhd2-barra"><i style="width:'+Math.round(n/maxD*100)+'%;background:#FF9AAA"></i></div></div>').join('')+'</div>'+
      '<div class="rhd2-card"><div class="rhd2-ct">Cumpleaños y aniversarios del mes</div>'+lista(cumple.map(p=>({p,t:'Cumpleaños · '+Number(p.nacimiento.slice(8))+' de '+new Date(p.nacimiento+'T12:00:00').toLocaleDateString('es-MX',{month:'long'})})).concat(aniv.map(p=>({p,t:(Number(m.slice(0,4))-Number(p.ingreso.slice(0,4)))+' año(s) en la empresa'}))).slice(0,10),x=>fila('<b>'+esc(x.p.nombre)+'</b>','<span style="font-size:11px;color:#64748b">'+esc(x.t)+'</span>'))+'<div style="font-size:10.5px;color:#94a3b8;margin-top:6px">Los cumpleaños salen de la CURP del expediente.</div></div>'+
      '<div class="rhd2-card"><div class="rhd2-ct">Del mes</div>'+fila('Retardos capturados','<b>'+retardos+'</b>')+fila('Actas administrativas','<b>'+actas+'</b>')+fila('Contratos y documentos por vencer o vencidos','<b>'+(X?X.cuenta('contratos'):0)+'</b>',"window.__rhdIr('contratos')")+fila('Pendientes del organigrama','<b>'+(X?X.cuenta('organigrama'):0)+'</b>',"window.__rhdIr('organigrama')")+fila('Cuentas sin expediente','<b>'+D.sueltas.filter(x=>!x.ignorada).length+'</b>',"window.__rhdSet('estatus','cuentas');window.__rhdIr('personal')")+fila('Personas con viáticos sin comprobar','<b>'+pend2.length+'</b>')+fila('Personas sin correo (no reciben avisos)','<b>'+act.filter(p=>!p.correo).length+'</b>',"window.__rhdIr('personal')")+'</div>'+
    '</div>';
}
window.__rhdMes=v=>{ const d=new Date(S.mes+'-15T12:00:00'); d.setMonth(d.getMonth()+v); S.mes=iso(d).slice(0,7); pintar(); };

// ── Personal ──
function personalHTML(){
  const q=norm(S.q); const deps=[...new Set(D.personas.map(p=>p.departamento).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
  const deEst=p=>S.estatus==='todos'||(S.estatus==='completar'?p.porCompletar:p.estatus===S.estatus);
  const todos=D.personas.filter(p=>deEst(p)&&(!S.depto||p.departamento===S.depto)&&(!q||norm([p.nombre,...p.correos,p.puesto,p.departamento,p.plaza,p.numEmpleado].join(' ')).includes(q)));
  const POR=25, pags=Math.max(1,Math.ceil(todos.length/POR)); S.pag=Math.min(S.pag,pags-1); const l=todos.slice(S.pag*POR,S.pag*POR+POR);
  const chip=(k,t,n)=>'<button class="rhd2-chip'+(S.estatus===k?' on':'')+'" onclick="window.__rhdSet(\'estatus\',\''+k+'\')">'+t+' ('+n+')</button>';
  const nC=D.personas.filter(p=>p.porCompletar).length;
  const tagF={RH:['#be185d','#fce7f3'],Operaciones:['#8C3049','#FFE6EA'],Portal:['#15803d','#dcfce7'],Flotilla:['#c2410c','#ffedd5']};
  return '<div class="rhd2-bar"><span class="rhd2-btn" style="pointer-events:none">'+IC.buscar+'</span><input id="rhd2-q" class="rhd2-in" style="min-width:260px" placeholder="Buscar nombre, correo, puesto, número…" value="'+esc(S.q)+'" oninput="window.__rhdSet(\'q\',this.value)">'+
    '<select class="rhd2-in" onchange="window.__rhdSet(\'depto\',this.value)"><option value="">Todos los departamentos</option>'+deps.map(d=>'<option '+(S.depto===d?'selected':'')+'>'+esc(d)+'</option>').join('')+'</select>'+
    chip('activo','Activos',D.personas.filter(p=>p.estatus==='activo').length)+chip('completar','Por completar',nC)+chip('cuentas','Cuentas sin expediente',D.sueltas.filter(x=>!x.ignorada).length)+chip('baja','Bajas (histórico)',D.personas.filter(p=>p.estatus==='baja').length)+
    '<span style="margin-left:auto"></span>'+(window.tcRHExp&&window.tcRHExp.puede()?'<button class="rhd2-btn" onclick="window.tcRHExp.importarDirecciones()">Importar direcciones</button>':'')+'<button class="rhd2-btn" onclick="window.__rhdExportPlantilla()">'+IC.exp+' Exportar plantilla</button><button class="rhd2-btn pri" onclick="window.tcRHExp&&window.tcRHExp.alta()">+ Alta</button></div>'+
    (S.estatus==='cuentas'?(window.tcRHExp?window.tcRHExp.cuentasHTML(q):''):l.length?'<table class="rhd2-tbl"><tr><th>Nombre</th><th>Puesto y departamento</th><th>Dónde aparece</th><th>Tiene a su cargo</th><th>Expediente</th><th>Estatus</th></tr>'+
      l.map(p=>{ const a=enAreas(p), c=completitud(p);
        const tiene=[a.herr.length?a.herr.length+' herramienta(s)':'',a.veh.length?'ECO '+a.veh.map(v=>v.eco).join(', '):'',a.via.length?a.via.length+' viático(s) sin comprobar':'',a.com.length?a.com.length+' comisión(es)':''].filter(Boolean);
        return '<tr class="cl" onclick="window.__rhdPersona(\''+esc(p.key)+'\')"><td><div style="display:flex;gap:10px;align-items:center"><span class="rhd2-av">'+(p.foto&&/^(data:|https?:)/.test(p.foto)?'<img src="'+esc(p.foto)+'">':esc(iniciales(p.nombre)))+'</span><div><b>'+esc(p.nombre)+'</b><div style="font-size:11px;color:#64748b">'+esc(p.correo||'sin correo')+(p.numEmpleado?' · N.º '+esc(p.numEmpleado):'')+'</div></div></div></td>'+
          '<td><div style="font-weight:600">'+esc(p.puesto||'—')+'</div><div style="font-size:11px;color:#64748b">'+esc([p.departamento,p.plaza].filter(Boolean).join(' · ')||'—')+'</div></td>'+
          '<td>'+p.fuentes.map(f=>'<span class="rhd2-tag" style="color:'+tagF[f][0]+';background:'+tagF[f][1]+'">'+f+'</span>').join('')+'</td>'+
          '<td style="font-size:11.5px;color:#334155">'+(tiene.join('<br>')||'<span style="color:#94a3b8">—</span>')+'</td>'+
          '<td style="min-width:110px"><div class="rhd2-barra"><i style="width:'+c.pct+'%;background:'+(c.pct===100?'#16a34a':c.pct>=60?'#f59e0b':'#ef4444')+'"></i></div><div style="font-size:10.5px;color:#64748b;margin-top:3px">'+c.pct+'% completo</div></td>'+
          '<td>'+(p.estatus==='activo'?pill('Activo','#15803d','#dcfce7'):pill('Baja'+(p.fechaBaja?' · '+fc(p.fechaBaja):''),'#b91c1c','#fee2e2'))+'</td></tr>'; }).join('')+'</table>'+
      '<div class="rhd2-bar" style="justify-content:space-between"><span style="font-size:12px;color:#75604f">Mostrando '+(S.pag*POR+1)+'–'+(S.pag*POR+l.length)+' de '+todos.length+'</span><span><button class="rhd2-btn" '+(S.pag?'':'disabled ')+'onclick="window.__rhdPag(-1)">Anterior</button> <button class="rhd2-btn" '+(S.pag<pags-1?'':'disabled ')+'onclick="window.__rhdPag(1)">Siguiente</button></span></div>'
      :'<div class="rhd2-vacio">Nadie coincide con la búsqueda.</div>');
}
window.__rhdPag=v=>{ S.pag=Math.max(0,S.pag+v); pintar(); };
window.__rhdSet=(k,v)=>{ S[k]=v; S.pag=0; pintar(); if(k==='q'){ const i=document.getElementById('rhd2-q'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } } };
window.__rhdExportPlantilla=()=>csv('plantilla_personal',[['Nombre','Correo','N.º empleado','Puesto','Departamento','Plaza','Teléfono','Domicilio','RFC','CURP','NSS','Fecha de ingreso','Estatus','Fecha de baja','Motivo de baja','Jefe directo','Tipo de contrato','Fuentes','Herramientas a su cargo','Vehículo','Viáticos sin comprobar']]
  .concat(D.personas.map(p=>{ const a=enAreas(p); return [p.nombre,p.correo,p.numEmpleado,p.puesto,p.departamento,p.plaza,p.telefono,p.domicilio,p.rfc,p.curp,p.nss,p.ingreso,p.estatus,p.fechaBaja,p.motivoBaja,p.jefe,p.contrato,p.fuentes.join(' / '),a.herr.length,a.veh.map(v=>'ECO '+v.eco).join(' '),a.via.length]; })));

// ── Abrir a una persona = abrir su expediente (rh-expediente.js) ──
window.__rhdPersona=function(key,tab){ modal(''); S.id=key; S.tab=tab||'datos'; window.__rhdIr('expediente'); };

// ── Incidencias y prenómina ──
function periodo(){ const H=hoy(); if(S.periodo==='mes'){ const ini=S.mes+'-01', d=new Date(ini+'T12:00:00'); return {ini,fin:sumar(iso(new Date(d.getFullYear(),d.getMonth()+1,1)),-1),txt:MES(S.mes)}; }
  if(S.periodo==='quincena'){ const base=S.perIni||H, d=Number(base.slice(8)), m=base.slice(0,7); const ini=d<=15?m+'-01':m+'-16'; const fin=d<=15?m+'-15':sumar(iso(new Date(Number(m.slice(0,4)),Number(m.slice(5)),1)),-1); return {ini,fin,txt:'Quincena del '+fc(ini)+' al '+fc(fin)}; }
  // semana de nómina sábado → viernes (la que ya usa RH)
  const base=new Date((S.perIni||H)+'T12:00:00'); const dif=(base.getDay()+1)%7; base.setDate(base.getDate()-dif); const ini=iso(base); return {ini,fin:sumar(ini,6),txt:'Semana del '+fc(ini)+' al '+fc(sumar(ini,6))}; }
function incidencias(){ const P=periodo(); const filas=new Map();
  const persona=(nombre,correo,tecId)=>D.quien(nombre,correo,tecId)||{key:'n:'+norm(nombre),nombre:titulo(nombre),numEmpleado:'',departamento:''};
  const add=(p,concepto,dias,importe,detalle)=>{ const k=p.key; if(!filas.has(k)) filas.set(k,{p,items:[]}); filas.get(k).items.push({concepto,dias,importe,detalle}); };
  D.aus.filter(a=>a.estatus==='Aprobada'||a.estatus==='Preautorizada').forEach(a=>{ const d=diasEnRango(a,P.ini,P.fin); if(!d) return;
    const con=a.tipo==='vacaciones'?'Vacaciones':a.tipo==='incapacidad'?'Incapacidad':a.goce==='sin_goce'?'Permiso sin goce':a.goce==='con_goce'?'Permiso con goce':a.goce==='a_cuenta_vacaciones'?'Vacaciones (a cuenta)':a.goce==='pago_horas'?'Permiso (paga con horas)':'Permiso';
    add(persona(a.colaborador_nombre,a.colaborador_email,a.tecnico_id),con,d,0,(a.folio||'')+(a.estatus==='Preautorizada'?' · falta que RH acepte':'')); });
  D.ind.filter(x=>x.fecha&&x.fecha>=P.ini&&x.fecha<=P.fin).forEach(x=>{ const p=persona(x.nombre,'',null);
    if(x.tipo==='falta') add(p,x.tipoFalta&&/goce/.test(x.tipoFalta)?'Permiso ('+x.tipoFalta.replace(/-/g,' ')+')':'Falta',Number(x.dias)||1,0,x.notas||'');
    else if(x.tipo==='retardo') add(p,'Retardo',0,0,(x.minutos?x.minutos+' min':'')+(x.notas?' · '+x.notas:''));
    else if(x.tipo==='descuento') add(p,'Descuento',0,-(Number(x.monto)||0),x.notas||x.motivoDesc||'');
    else if(x.tipo==='incapacidad') add(p,'Incapacidad (captura RH)',Number(x.dias)||0,0,(x.folio||'')+' '+(x.ramo||''));
    else if(x.tipo==='acta') add(p,'Acta administrativa',0,0,x.notas||''); });
  D.com.filter(x=>x.estatus==='por_pagar'&&x.fecha_servicio&&String(x.fecha_servicio).slice(0,10)<=P.fin).forEach(x=>add(persona(x.tecnico_nombre,x.tecnico_correo,x.tecnico_id),'Comisión por pagar',0,Number(x.monto)||0,(x.servicio_nombre||x.estacion||'')+' · '+String(x.fecha_servicio||'').slice(0,10)));
  return {P,filas:[...filas.values()].sort((a,b)=>a.p.nombre.localeCompare(b.p.nombre,'es'))}; }
function incidenciasHTML(){ const {P,filas}=incidencias();
  const color={Vacaciones:'#0e7490',Incapacidad:'#b91c1c','Permiso sin goce':'#b45309',Falta:'#b91c1c',Retardo:'#a16207',Descuento:'#7c3aed','Comisión por pagar':'#15803d'};
  return '<div class="rhd2-bar">'+['semana','quincena','mes'].map(k=>'<button class="rhd2-chip'+(S.periodo===k?' on':'')+'" onclick="window.__rhdSet(\'periodo\',\''+k+'\')">'+({semana:'Semana (sáb–vie)',quincena:'Quincena',mes:'Mes'}[k])+'</button>').join('')+
    '<button class="rhd2-btn" onclick="window.__rhdPer(-1)">‹</button><span style="font-size:13px;font-weight:800;color:#8C3049">'+esc(P.txt)+'</span><button class="rhd2-btn" onclick="window.__rhdPer(1)">›</button>'+
    '<span style="margin-left:auto"></span><button class="rhd2-btn" onclick="window.abrirModalRH&&window.abrirModalRH(\'retardo\')" title="Captura un retardo o descuento; al guardar usa Actualizar">+ Retardo o descuento</button><button class="rhd2-btn pri" onclick="window.__rhdExportInc()">'+IC.exp+' Exportar incidencias (NOMIPAQ)</button></div>'+
    (filas.length?'<table class="rhd2-tbl"><tr><th>Persona</th><th>Incidencias del periodo</th><th style="text-align:right">Días</th><th style="text-align:right">Importe</th></tr>'+filas.map(r=>{ const dias=r.items.reduce((s,i)=>s+(Number(i.dias)||0),0), imp=r.items.reduce((s,i)=>s+(Number(i.importe)||0),0);
      return '<tr><td><b>'+esc(r.p.nombre)+'</b><div style="font-size:11px;color:#64748b">'+esc([r.p.numEmpleado?'N.º '+r.p.numEmpleado:'sin N.º de empleado',r.p.departamento].filter(Boolean).join(' · '))+'</div></td><td>'+
        r.items.map(i=>'<div style="font-size:12px;margin:2px 0"><span class="rhd2-tag" style="color:'+(color[i.concepto]||'#8C3049')+';background:#f1f5f9">'+esc(i.concepto)+'</span> '+(i.dias?i.dias+' día(s) ':'')+(i.importe?din(i.importe)+' ':'')+'<span style="color:#94a3b8">'+esc(i.detalle||'')+'</span></div>').join('')+
        '</td><td style="text-align:right;font-weight:800">'+(dias||'—')+'</td><td style="text-align:right;font-weight:800;color:'+(imp<0?'#b91c1c':'#15803d')+'">'+(imp?din(imp):'—')+'</td></tr>'; }).join('')+'</table>'
      :'<div class="rhd2-vacio">Sin incidencias en este periodo.</div>')+
    '<div style="font-size:11.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:10px 12px;margin-top:10px">Borrador para revisar. El archivo sale con número de empleado, concepto, fechas, días e importe; el layout exacto de importación se ajusta a la versión de NOMIPAQ / CONTPAQi Nóminas que usen. Para que cuadre, cada persona necesita su número de empleado en el expediente.</div>'; }
window.__rhdPer=v=>{ const P=periodo(); const paso=S.periodo==='semana'?7:S.periodo==='quincena'?16:31; if(S.periodo==='mes'){ const d=new Date(S.mes+'-15T12:00:00'); d.setMonth(d.getMonth()+v); S.mes=iso(d).slice(0,7); } else S.perIni=sumar(v<0?P.ini:P.fin, v<0?-1:1); pintar(); void paso; };
window.__rhdExportInc=()=>{ const {P,filas}=incidencias(); const out=[['N.º empleado','Nombre','Departamento','Concepto','Periodo inicio','Periodo fin','Días','Importe','Detalle']];
  filas.forEach(r=>r.items.forEach(i=>out.push([r.p.numEmpleado||'',r.p.nombre,r.p.departamento||'',i.concepto,P.ini,P.fin,i.dias||0,i.importe||0,i.detalle||'']))); csv('incidencias_nomina_'+P.ini,out); };

// ── Altas y bajas ──
function movimientosHTML(){ const m=S.mes;
  const altas=D.personas.filter(p=>p.ingreso).sort((a,b)=>String(b.ingreso).localeCompare(String(a.ingreso))).slice(0,30);
  const bajas=D.personas.filter(p=>p.estatus==='baja').sort((a,b)=>String(b.fechaBaja||'').localeCompare(String(a.fechaBaja||''))).slice(0,40);
  const rotInd=D.ind.filter(x=>x.tipo==='rotacion').sort((a,b)=>String(b.fecha||'').localeCompare(String(a.fecha||''))).slice(0,30);
  const sinIngreso=D.personas.filter(p=>p.estatus==='activo'&&!p.ingreso).length;
  return '<div class="rhd2-grid"><div class="rhd2-card"><div class="rhd2-ct">Altas recientes <button class="rhd2-btn pri" style="height:32px" onclick="window.tcRHExp&&window.tcRHExp.alta()">+ Alta</button></div>'+
      (altas.length?altas.map(p=>'<div onclick="window.__rhdPersona(\''+esc(p.key)+'\')" style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;cursor:pointer"><b>'+esc(p.nombre)+'</b><span style="color:#64748b">'+fc(p.ingreso)+'</span></div>').join(''):'<div style="font-size:12px;color:#94a3b8">Nadie tiene fecha de ingreso capturada.</div>')+
      (sinIngreso?'<div style="font-size:11.5px;color:#b45309;margin-top:8px">'+sinIngreso+' persona(s) activa(s) sin fecha de ingreso: sin ella no se calculan antigüedad, aniversarios ni rotación exacta.</div>':'')+'</div>'+
    '<div class="rhd2-card"><div class="rhd2-ct">Bajas ('+bajas.length+')</div>'+(bajas.length?bajas.map(p=>'<div onclick="window.__rhdPersona(\''+esc(p.key)+'\')" style="padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px;cursor:pointer"><div style="display:flex;justify-content:space-between"><b>'+esc(p.nombre)+'</b><span style="color:#64748b">'+fc(p.fechaBaja)+'</span></div>'+(p.motivoBaja?'<div style="font-size:11px;color:#94a3b8">'+esc(p.motivoBaja)+'</div>':'')+'</div>').join(''):'<div style="font-size:12px;color:#94a3b8">Sin bajas.</div>')+'</div>'+
    '<div class="rhd2-card"><div class="rhd2-ct">Rotación capturada por RH</div>'+(rotInd.length?rotInd.map(x=>'<div style="padding:7px 0;border-bottom:1px solid #f1f5f9;font-size:12.5px"><div style="display:flex;justify-content:space-between"><b>'+esc(titulo(x.nombre))+'</b><span style="color:#64748b">'+fc(x.fecha)+'</span></div><div style="font-size:11px;color:#94a3b8">'+esc([x.movimiento,x.area,x.notas].filter(Boolean).join(' · '))+'</div></div>').join(''):'<div style="font-size:12px;color:#94a3b8">Sin registros.</div>')+'</div></div>'+
    '<div class="rhd2-card"><div class="rhd2-ct">Cómo dar de baja</div><div style="font-size:12.5px;color:#334155;line-height:1.6">Busca a la persona en <b>Personal y expedientes</b>, ábrela y usa <b>Dar de baja</b>. Antes de confirmar verás su lista de salida: herramienta por devolver, vehículo asignado, viáticos sin comprobar y comisiones por pagar. Al confirmar sale de la plantilla y del organigrama, se cierran sus cuentas de Operaciones, Portal y Flotilla, su equipo pasa al jefe que elijas y su expediente se conserva solo como histórico.</div></div>'; }
window.__rhdBajaForm=function(key){ const p=D.personas.find(x=>x.key===key); if(!p) return; const a=enAreas(p);
  const equipo=window.tcRHExp?window.tcRHExp.equipoDe(p.key):[], abiertas=p.cuentas.filter(c=>c.activa), futuras=a.aus.filter(x=>x.fecha_fin>=hoy()&&['Pendiente','Preautorizada','Aprobada'].includes(x.estatus));
  const jefeP=window.tcRHExp&&window.tcRHExp.jefeDe(p), otros=D.personas.filter(x=>x.estatus==='activo'&&x.key!==p.key);
  const item=(ok,t,det)=>'<div style="display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-bottom:1px solid #f1f5f9"><span style="width:22px;height:22px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:800;background:'+(ok?'#16a34a':'#ef4444')+'">'+(ok?'✓':'!')+'</span><div style="font-size:12.5px"><b>'+t+'</b>'+(det?'<div style="color:#64748b;font-size:11.5px">'+det+'</div>':'')+'</div></div>';
  modal('<div style="font-size:19px;font-weight:800;color:#b91c1c">Dar de baja a '+esc(p.nombre)+'</div><div style="font-size:12.5px;color:#64748b;margin:4px 0 12px">Lo que tiene pendiente en cada área. Puedes dar de baja aunque haya pendientes: quedan anotados en su expediente histórico.</div>'+
    item(!a.herr.length,a.herr.length?'Devolver '+a.herr.length+' herramienta(s)':'Sin herramienta a su cargo',a.herr.map(h=>esc(h.folio+' · '+(h.descripcion||''))).join(', '))+
    item(!a.veh.length,a.veh.length?'Entregar vehículo':'Sin vehículo asignado',a.veh.map(v=>'ECO '+esc(v.eco)+' · '+esc(v.unidad||'')).join(', '))+
    item(!a.via.length,a.via.length?'Comprobar '+a.via.length+' viático(s)':'Sin viáticos pendientes',a.via.map(v=>esc(v.folio)+' · '+din(v.monto_entregado)).join(', '))+
    item(!a.com.length,a.com.length?'Liquidar '+a.com.length+' comisión(es)':'Sin comisiones pendientes',a.com.length?'Total '+din(a.com.reduce((s,x)=>s+(Number(x.monto)||0),0)):'')+
    (futuras.length?item(false,'Tiene '+futuras.length+' permiso(s) o vacaciones vigentes','Cancélalos en Permisos y vacaciones: '+futuras.map(x=>esc((x.folio||x.tipo)+' '+fc(x.fecha_inicio))).join(', ')):'')+
    (abiertas.length?'<div class="rhd2-lb" style="margin-top:12px">Cuentas que se cierran (quita la marca si alguna no es suya)</div>'+abiertas.map(c=>'<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;padding:5px 0"><input type="checkbox" class="rhd2-ct" value="'+esc(c.k)+'" checked> <b>'+c.area+'</b> '+esc([c.nombre,c.correo].filter(Boolean).join(' · '))+'</label>').join(''):item(true,'Sin cuentas abiertas',''))+
    (equipo.length?'<label class="rhd2-lb" style="display:block;margin-top:10px">Su equipo ('+equipo.length+': '+esc(equipo.slice(0,4).map(x=>x.nombre).join(', '))+(equipo.length>4?'…':'')+') pasa a reportar a<select id="rhd2-nj" class="rhd2-fi"><option value="">Elige al nuevo jefe</option>'+otros.map(x=>'<option value="'+esc(x.key)+'"'+(jefeP&&jefeP.key===x.key?' selected':'')+'>'+esc(x.nombre)+'</option>').join('')+'</select></label>':'')+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px"><label class="rhd2-lb">Fecha de baja<input id="rhd2-fb" type="date" class="rhd2-fi" value="'+hoy()+'"></label>'+
    '<label class="rhd2-lb">Tipo<select id="rhd2-tb" class="rhd2-fi"><option>Renuncia voluntaria</option><option>Despido</option><option>Término de contrato</option><option>Abandono de trabajo</option><option>Otro</option></select></label></div>'+
    '<label class="rhd2-lb">Motivo o comentario<input id="rhd2-mb" class="rhd2-fi" placeholder="Ej. mejor oferta laboral"></label><div id="rhd2-be" role="alert" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
    '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="rhd2-btn" onclick="window.__rhdCerrar()">Cancelar</button><button id="rhd2-bb" class="rhd2-btn roj" onclick="window.__rhdBaja(\''+esc(p.key)+'\')">Confirmar baja</button></div>',true); };
// Cierra (o no) una cuenta de otra área. Lee la versión actual antes de escribir y confirma que sí se guardó.
async function cerrarCuenta(c,cta,fecha,motivo){
  if(cta.src==='fl'){ const r=await c.from('fl_docs').select('datos').eq('col','fl_usuarios').eq('ref',cta.id).single(); if(r.error) throw r.error;
    const w=await c.from('fl_docs').update({datos:Object.assign({},r.data.datos,{activo:false,fechaBaja:fecha})}).eq('col','fl_usuarios').eq('ref',cta.id).select('ref'); if(w.error) throw w.error; if(!(w.data||[]).length) throw new Error('sin permiso para guardar'); return; }
  const col=cta.src==='ops'?'ops_tecnicos':'usuarios'; const r=await c.from('ops_docs').select('datos').eq('coleccion',col).eq('doc_id',cta.id).single(); if(r.error) throw r.error;
  const cambio=cta.src==='ops'?{estatus:'baja',fechaBaja:fecha,motivoBaja:motivo,ocultarEnListas:true}:{activo:false,fechaBaja:fecha};
  const w=await c.from('ops_docs').update({datos:Object.assign({},r.data.datos,cambio)}).eq('coleccion',col).eq('doc_id',cta.id).select('doc_id'); if(w.error) throw w.error; if(!(w.data||[]).length) throw new Error('sin permiso para guardar'); }
window.__rhdCerrarCuenta=cerrarCuenta;
window.__rhdBaja=async function(key){ const p=D.personas.find(x=>x.key===key); if(!p) return; const X=window.tcRHExp, v=id=>(document.getElementById(id)||{}).value||'', fecha=v('rhd2-fb'), tipo=v('rhd2-tb'), mot=v('rhd2-mb').trim(), err=document.getElementById('rhd2-be'), btn=document.getElementById('rhd2-bb');
  const equipo=X.equipoDe(p.key), nj=D.personas.find(x=>x.key===v('rhd2-nj'));
  if(!fecha){ err.textContent='Pon la fecha de baja.'; return; } if(equipo.length&&!nj){ err.textContent='Elige quién será el nuevo jefe de su equipo.'; return; }
  const marcadas=new Set([...document.querySelectorAll('.rhd2-ct:checked')].map(x=>x.value)), a=enAreas(p), motivo=tipo+(mot?' · '+mot:''), fallas=[]; btn.disabled=true; btn.textContent='Guardando…';
  try{ const c=await sb();
    // 1) Primero el expediente: si esto falla, no se toca nada más.
    await X.actualizar(p.colabId,{estatus:'baja',activo:false,fechaBaja:fecha,motivoBaja:motivo,bajaPor:yoCorreo()},'Baja');
    // 2) Copia histórica con lo que tenía pendiente
    try{ await X.guardar({colaborador_id:p.colabId,colaborador_nombre:p.nombre,tipo:'baja',estado:tipo,fecha,datos:{motivo:mot,puesto:p.puesto,departamento:p.departamento,plaza:p.plaza,jefe:p.jefe,ingreso:p.ingreso,
      pendientes:{herramienta:a.herr.map(h=>h.folio+' · '+(h.descripcion||'')),vehiculos:a.veh.map(x=>'ECO '+x.eco),viaticos:a.via.map(x=>x.folio+' · '+din(x.monto_entregado)),comisiones:a.com.length}}}); }catch(e){ fallas.push('copia histórica ('+e.message+')'); }
    // 3) Cuentas de las demás áreas
    for(const cta of p.cuentas.filter(x=>x.activa&&marcadas.has(x.k))){ try{ await cerrarCuenta(c,cta,fecha,motivo); }catch(e){ fallas.push('cuenta de '+cta.area+' ('+(e.message||e)+')'); } }
    // 4) Su equipo pasa al nuevo jefe
    //    (si el nuevo jefe salió de ese mismo equipo, él pasa a reportar al jefe de quien se va)
    const jp=X.jefeDe(p), rama=new Set(); for(let z=nj;z&&!rama.has(z.key);z=X.jefeDe(z)) rama.add(z.key);
    for(const h of equipo){ const q=rama.has(h.key)?jp:nj; try{ await X.actualizar(h.colabId,{jefe:q?q.nombre:'',jefeId:q?q.key:''},'Organigrama'); }catch(e){ fallas.push('jefe de '+h.nombre); } }
    // 5) Rotación del mes
    const id='rot'+Date.now().toString(36); const r=await c.from('ops_docs').insert({ruta:'rh_indicadores/'+id,coleccion:'rh_indicadores',doc_id:id,datos:{tipo:'rotacion',movimiento:'baja',nombre:p.nombre,area:p.departamento||'',fecha,mesAnio:fecha.slice(0,7),notas:motivo,creadoEn:new Date().toISOString(),creadoPor:yoCorreo()}}); if(r.error) fallas.push('rotación del mes');
    modal(''); S.secc='personal'; await cargarTodo(true); pintar();
    if(fallas.length) alert(p.nombre+' quedó de baja, pero falta revisar: '+fallas.join('; ')+'.'); else toast(p.nombre+' quedó de baja y salió de todas las listas.');
  }catch(e){ err.textContent='No se pudo guardar: '+(e.message||e); btn.disabled=false; btn.textContent='Confirmar baja'; } };

// ── Nómina e IMSS ──
function nominaHTML(){ const act=D.personas.filter(p=>p.estatus==='activo'); const sinNum=act.filter(p=>!p.numEmpleado).length, sinNSS=act.filter(p=>!p.nss).length, sinRFC=act.filter(p=>!p.rfc).length;
  const tarjeta=(t,est,c,bg,txt,btn)=>'<div class="rhd2-card"><div class="rhd2-ct">'+t+' '+pill(est,c,bg)+'</div><div style="font-size:12.5px;color:#475569;line-height:1.55;margin-bottom:10px">'+txt+'</div>'+btn+'</div>';
  return '<div class="rhd2-big">'+[['#FFD91A',sinNum,'sin número de empleado'],['#FFB5C0',sinNSS,'sin NSS'],['#FFEB8A',sinRFC,'sin RFC'],['#FFD5DC',act.length,'activos para nómina']].map(x=>'<div style="background:'+x[0]+(/^#FF/.test(x[0])?';color:#5A2233':'')+'" onclick="window.__rhdIr(\'personal\')"><div class="ico">'+IC.alerta+'</div><div><div class="n">'+x[1]+'</div><div class="l">'+x[2]+'</div></div></div>').join('')+'</div>'+
    '<div class="rhd2-grid">'+
      tarjeta('NOMIPAQ / CONTPAQi Nóminas','Por archivo','#a16207','#fef9c3','Incidencias del periodo (vacaciones, permisos, incapacidades, faltas, retardos, descuentos y comisiones) por número de empleado, listas para importar.','<button class="rhd2-btn pri" onclick="window.__rhdIr(\'incidencias\')">Ir a incidencias</button>')+
      tarjeta('Plantilla de personal','Lista','#15803d','#dcfce7','Todo el personal con RFC, CURP, NSS, fecha de ingreso, puesto, departamento y lo que tiene a su cargo en otras áreas.','<button class="rhd2-btn" onclick="window.__rhdExportPlantilla()">'+IC.exp+' Exportar plantilla</button>')+
      tarjeta('IMSS · altas y bajas (IDSE)','Por archivo','#a16207','#fef9c3','Movimientos del mes con NSS, CURP, nombre y fecha, para preparar el aviso en IDSE o en el SUA.','<button class="rhd2-btn" onclick="window.__rhdExportIMSS()">'+IC.exp+' Movimientos de '+MES(S.mes)+'</button>')+
      tarjeta('Comisiones por pagar','De Operaciones','#8C3049','#FFE6EA','Las comisiones de los técnicos se suman a la nómina como percepción. Salen en incidencias con su servicio.','<button class="rhd2-btn" onclick="window.__rhdIr(\'incidencias\')">Ver por persona</button>')+
    '</div><div style="font-size:11.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:10px 12px">Los archivos son borradores ordenados. Antes de importarlos, ajusten el layout a la versión exacta de NOMIPAQ / CONTPAQi Nóminas o del SUA y que los revise quien lleva la nómina. Para cuadrar, cada persona necesita número de empleado, RFC, CURP y NSS en su expediente.</div>'; }
window.__rhdExportIMSS=()=>{ const m=S.mes; const out=[['Tipo de movimiento','NSS','CURP','RFC','Nombre','Fecha','Puesto','Departamento','Motivo']];
  D.personas.filter(p=>String(p.ingreso||'').slice(0,7)===m).forEach(p=>out.push(['Alta',p.nss,p.curp,p.rfc,p.nombre,p.ingreso,p.puesto,p.departamento,'']));
  D.personas.filter(p=>String(p.fechaBaja||'').slice(0,7)===m).forEach(p=>out.push(['Baja',p.nss,p.curp,p.rfc,p.nombre,p.fechaBaja,p.puesto,p.departamento,p.motivoBaja]));
  if(out.length===1){ alert('No hay altas ni bajas con fecha en '+MES(m)+'.'); return; } csv('imss_movimientos_'+m,out); };

// ═════════════ Navegación y arranque ═════════════
window.__rhdIr=function(s){ S.secc=s; S.pag=0; pintar(); const el=cont(); if(el&&el.scrollIntoView) el.scrollIntoView({behavior:'smooth',block:'start'}); };
window.__rhdRecargar=async function(){ D.cargado=false; pintar(); await cargarTodo(true); pintar(); };
function asegurarContenedor(){ let el=cont(); const r360=document.getElementById('rh360-root'); if(el||!r360) return el;
  el=document.createElement('div'); el.id='rhd2-app'; r360.parentNode.insertBefore(el,r360);
  const casa=document.createElement('div'); casa.id='rhd2-casa'; casa.style.display='none'; el.parentNode.insertBefore(casa,el.nextSibling); return el; }
let _expP=null;
function cargarExp(){ if(window.tcRHExp) return Promise.resolve(); if(_expP) return _expP; _expP=new Promise((ok,ko)=>{ const s=document.createElement('script'); s.src='rh-expediente.js?v=3'; s.onload=ok; s.onerror=()=>{ _expP=null; ko(new Error('No se pudo cargar rh-expediente.js. Revisa que esté subido junto a rh-departamento.js.')); }; document.head.appendChild(s); }); return _expP; }
window.tcRHDepto={
  api:{ D,S,IC,sb,esc,norm,hoy,iso,sumar,fc,fISO,MES,titulo,iniciales,empatar,palabras,pill,modal,toast,csv,din,enAreas,completitud,yoCorreo,sv,pintar:()=>pintar(),recargar:async()=>{ await cargarTodo(true); pintar(); },montarPermisos },
  mostrar: async function(){ const el=asegurarContenedor(); if(!el) return; el.style.display='block'; if(window.__rhdSeccInicial){ S.secc=window.__rhdSeccInicial; window.__rhdSeccInicial=null; } pintar();
    try{ await cargarExp(); }catch(e){ D.err=e.message; pintar(); return; }
    if(!D.cargado){ await cargarTodo(); } pintar(); contarModulos(); if(window.tcRHExp&&D.cargado) window.tcRHExp.alEntrar(); },
  ocultar: function(){ const el=cont(); if(el) el.style.display='none'; },
};
window.addEventListener('tc-modulos-panel',()=>{ const el=cont(); if(el&&el.style.display!=='none'&&el.innerHTML&&!S.secc.startsWith('mod:')) pintar(); });
console.log('[RH] Departamento de Recursos Humanos listo');
})();
