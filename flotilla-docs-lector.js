// ══════════════════════════════════════════════════════════════
// FLOTILLA · LECTOR DE DOCUMENTOS (21-dic-2026, pedido de Cristina)
// Lee la factura, tarjeta de circulación, póliza o verificación de un
// vehículo y propone los datos para actualizarlo. SIN inteligencia
// artificial ni servicios de pago: todo corre en el navegador.
//   · XML del CFDI (factura): se lee el XML (fecha, emisor, NIV del
//     complemento VentaVehiculos, descripción → marca/modelo/año).
//   · PDF digital: se extrae el texto con pdf.js y se aplican reglas
//     (vigencia "hasta", número de póliza, aseguradora, placas, serie).
//   · Foto o PDF escaneado: OCR con Tesseract.js (gratis, en el
//     navegador). Todo lo que sale de OCR queda marcado "revisar".
//   · El número de serie (VIN) se valida con su dígito verificador.
//   · SIEMPRE se muestra el documento junto a los campos y la persona
//     confirma antes de guardar (captura manual asistida = respaldo).
// Se abre solo al subir un documento en Flotilla (evento
// 'tc-fl-doc-subido' de flotilla.js) y desde Renovaciones.
// Guarda con rpc/fl_doc_update (Supabase). Nada en Firebase.
// ══════════════════════════════════════════════════════════════
(function(){
  'use strict';
  if(window.flLeerDocumento)return;
  const NAVY='#1D2E73';
  const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_W='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const TESS='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  const TIPOS={
    poliza:{t:'Póliza de seguro',fecha:'pv',fechaTxt:'Vigencia hasta (vencimiento)'},
    tarjeta:{t:'Tarjeta de circulación',fecha:'tcv',fechaTxt:'Vigencia / vencimiento'},
    verificacion:{t:'Verificación vehicular',fecha:'vav',fechaTxt:'Próxima verificación / vigencia'},
    factura:{t:'Factura del vehículo',fecha:null,fechaTxt:''}
  };
  const ASEG=['Qualitas','Quálitas','GNP','AXA','HDI','Chubb','Mapfre','Zurich','Banorte','Inbursa','Afirme','Atlas','General de Seguros','ANA Seguros','El Potosí','Primero Seguros','BBVA','Allianz','Sura','Seguros Monterrey','Ve por Más','Banregio','Mapfre Tepeyac'];
  const MARCAS=['Nissan','Chevrolet','Ford','Toyota','Volkswagen','RAM','Dodge','Honda','Kia','Hyundai','Mazda','GMC','Jeep','Mitsubishi','Isuzu','JAC','Peugeot','Renault','Suzuki','International','Freightliner','Hino','Chrysler','Buick','Cadillac','Fiat','Seat','MG','Foton','Kenworth','Mercedes','BMW','Audi','Volvo'];
  const MES={ene:1,enero:1,feb:2,febrero:2,mar:3,marzo:3,abr:4,abril:4,may:5,mayo:5,jun:6,junio:6,jul:7,julio:7,ago:8,agosto:8,sep:9,sept:9,septiembre:9,set:9,oct:10,octubre:10,nov:11,noviembre:11,dic:12,diciembre:12,jan:1,apr:4,aug:8,dec:12};

  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sinAc=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const normPl=p=>String(p||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const pad=n=>String(n).padStart(2,'0');
  const cargarJS=(src,glob)=>window[glob]?Promise.resolve(window[glob]):new Promise((ok,ko)=>{const s=document.createElement('script');s.src=src;s.onload=()=>ok(window[glob]);s.onerror=()=>ko(new Error('No se pudo cargar '+src));document.head.appendChild(s);});

  // ── VIN: dígito verificador (posición 9) ──
  const VIN_V={A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9};
  const VIN_P=[8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
  function vinValido(v){
    v=String(v||'').toUpperCase(); if(!/^[A-HJ-NPR-Z0-9]{17}$/.test(v))return false;
    let s=0; for(let i=0;i<17;i++){const c=v[i];const n=/\d/.test(c)?Number(c):VIN_V[c];s+=n*VIN_P[i];}
    const r=s%11; return v[8]===(r===10?'X':String(r));
  }
  function buscarVIN(txt){
    const T=String(txt||'').toUpperCase().replace(/[OQ](?=[A-HJ-NPR-Z0-9]{0,16})/g,m=>m); // sin cambios: O/Q no existen en VIN
    const cands=(T.match(/[A-HJ-NPR-Z0-9]{17}/g)||[]);
    const ok=cands.find(vinValido); if(ok)return{v:ok,ok:true};
    // OCR suele confundir O↔0 e I↔1: probar corrigiendo
    const T2=T.replace(/O/g,'0').replace(/I/g,'1').replace(/Q/g,'0');
    const c2=(T2.match(/[A-HJ-NPR-Z0-9]{17}/g)||[]).find(vinValido); if(c2)return{v:c2,ok:true};
    const casi=cands.find(c=>/\d/.test(c)&&/[A-Z]/.test(c)&&/(SERIE|NIV|VIN)/.test(T.slice(Math.max(0,T.indexOf(c)-40),T.indexOf(c))));
    return casi?{v:casi,ok:false}:null;
  }

  // ── Fechas ──
  function fechasEn(txt){
    const out=[],T=sinAc(txt).toLowerCase();
    const add=(y,m,d,i)=>{y=Number(y);if(y<100)y+=2000;m=Number(m);d=Number(d);if(m<1||m>12||d<1||d>31||y<2000||y>2045)return;out.push({f:y+'-'+pad(m)+'-'+pad(d),i});};
    let m,re;
    re=/\b(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4}|\d{2})\b/g; while((m=re.exec(T)))add(m[3],m[2],m[1],m.index);
    re=/\b(\d{4})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\b/g; while((m=re.exec(T)))add(m[1],m[2],m[3],m.index);
    re=/\b(\d{1,2})\s*(?:de\s+|[\/\-.\s])\s*([a-z]{3,10})\.?\s*(?:de(?:l)?\s+|[\/\-.\s])\s*(\d{4}|\d{2})\b/g; while((m=re.exec(T))){const mm=MES[m[2]];if(mm)add(m[3],mm,m[1],m.index);}
    return out.sort((a,b)=>a.i-b.i);
  }
  function fechaVigencia(txt){
    const T=sinAc(txt).toLowerCase(), F=fechasEn(txt);
    if(!F.length)return null;
    const claves=/(hasta|vigencia|vence|vencimiento|fin de vigencia|termino de vigencia|fecha de termino|vigente hasta|valido hasta|vigencia al|proxima verificacion|fecha limite)/g;
    let m,mejor=null;
    while((m=claves.exec(T))){const d=F.find(f=>f.i>m.index&&f.i-m.index<90);if(d&&(!mejor||d.f>mejor.f))mejor=d;}
    if(mejor)return{f:mejor.f,ok:true};
    // "desde ... hasta": la fecha mayor razonable
    const hoyY=new Date().getFullYear(), razon=F.filter(f=>Number(f.f.slice(0,4))>=hoyY-2&&Number(f.f.slice(0,4))<=hoyY+6);
    if(!razon.length)return null;
    const max=razon.reduce((a,b)=>b.f>a.f?b:a);
    return{f:max.f,ok:false};
  }

  // ── Reglas por tipo de documento (texto de PDF u OCR) ──
  function extraerTexto(txt,tipo,veh){
    const T=String(txt||''), U=sinAc(T).toUpperCase(), r={};
    const vin=buscarVIN(T); if(vin)r.serie={v:vin.v,ok:vin.ok,nota:vin.ok?'Dígito verificador correcto':'Revisa: el dígito verificador no cuadra'};
    // Placas: primero las del vehículo del portal (si aparecen, es confirmación)
    const pv=normPl(veh&&veh.placas);
    if(pv&&pv.length>=5&&U.replace(/[^A-Z0-9]/g,'').includes(pv))r.placas={v:veh.placas,ok:true,nota:'Coinciden con el vehículo'};
    else{const m=U.match(/PLACAS?\s*(?:NO\.?|NUM(?:ERO)?\.?|#)?\s*[:\-]?\s*([A-Z0-9]{2,4}[\-\s]?[A-Z0-9]{2,4}(?:[\-\s]?[A-Z0-9]{1,2})?)/);if(m&&/\d/.test(m[1]))r.placas={v:m[1].replace(/\s+/g,'-'),ok:false,nota:'Revisa'};}
    if(tipo==='poliza'){
      const m=U.match(/POLIZA\s*(?:NO\.?|NUM(?:ERO)?\.?|#|N°)?\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-\/]{4,24})/);
      if(m&&/\d/.test(m[1]))r.pol={v:m[1],ok:true};
      const a=ASEG.find(x=>U.includes(sinAc(x).toUpperCase())); if(a)r.aseguradora={v:a.replace('Quálitas','Qualitas'),ok:true};
    }
    if(tipo==='tarjeta'||tipo==='factura'){
      const mk=MARCAS.find(x=>new RegExp('\\b'+x.toUpperCase()+'\\b').test(U)); if(mk)r.marca={v:mk,ok:true};
      const an=U.match(/(?:MODELO|ANO|AÑO)\s*[:\-]?\s*((?:19|20)\d\d)\b/); if(an)r.año={v:an[1],ok:true};
      const ln=U.match(/(?:LINEA|SUBMARCA|VERSION)\s*[:\-]?\s*([A-Z0-9][A-Z0-9 \-\.]{1,25})/); if(ln)r.linea={v:ln[1].trim().split(/\s{2,}/)[0],ok:false,nota:'Revisa'};
    }
    if(TIPOS[tipo]&&TIPOS[tipo].fecha){const f=fechaVigencia(T);if(f)r.fecha={v:f.f,ok:f.ok,nota:f.ok?'Junto a "vigencia / hasta"':'Fecha más lejana del documento: revisa'};}
    return r;
  }
  // ── CFDI (XML de la factura) ──
  function extraerXML(xml){
    const d=new DOMParser().parseFromString(xml,'text/xml'), r={};
    const pick=(sel)=>Array.from(d.getElementsByTagName('*')).filter(n=>n.localName===sel);
    const comp=pick('Comprobante')[0]; if(!comp)throw new Error('El XML no parece un CFDI (no tiene Comprobante).');
    const em=pick('Emisor')[0], vv=pick('VentaVehiculos')[0];
    r.facturaFecha={v:String(comp.getAttribute('Fecha')||'').slice(0,10),ok:true};
    r.facturaFolio={v:[comp.getAttribute('Serie'),comp.getAttribute('Folio')].filter(Boolean).join('-'),ok:true};
    if(em)r.facturaEmisor={v:em.getAttribute('Nombre')||em.getAttribute('Rfc')||'',ok:true};
    const desc=pick('Concepto').map(c=>c.getAttribute('Descripcion')||'').join(' | ');
    const niv=vv&&(vv.getAttribute('Niv')||vv.getAttribute('NIV'));
    if(niv)r.serie={v:niv.toUpperCase(),ok:vinValido(niv),nota:vinValido(niv)?'NIV del complemento de venta de vehículos':'NIV del CFDI (dígito verificador no cuadra)'};
    const t=extraerTexto(desc,'factura',null); ['marca','año','linea'].forEach(k=>{if(t[k])r[k]=t[k];}); if(!r.serie&&t.serie)r.serie=t.serie;
    r._texto=desc; return r;
  }
  // ── Lectura del archivo ──
  async function leerPDF(file,progreso){
    const lib=await cargarJS(PDFJS,'pdfjsLib'); lib.GlobalWorkerOptions.workerSrc=PDFJS_W;
    const pdf=await lib.getDocument({data:await file.arrayBuffer()}).promise; let txt='';
    for(let i=1;i<=Math.min(pdf.numPages,4);i++){const pg=await pdf.getPage(i);const c=await pg.getTextContent();txt+=c.items.map(x=>x.str).join(' ')+'\n';}
    if(txt.replace(/\s/g,'').length>40)return{txt,ocr:false};
    // PDF escaneado → imagen de la 1a página → OCR
    progreso('El PDF es un escaneo: leyendo la imagen (OCR)…');
    const pg=await pdf.getPage(1),vp=pg.getViewport({scale:2.2}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;
    await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
    return{txt:await ocr(cv,progreso),ocr:true};
  }
  async function ocr(src,progreso){
    const T=await cargarJS(TESS,'Tesseract');
    const r=await T.recognize(src,'spa',{logger:m=>{if(m.status==='recognizing text')progreso('Leyendo imagen… '+Math.round((m.progress||0)*100)+' %');}});
    return(r&&r.data&&r.data.text)||'';
  }
  async function leerArchivo(file,tipo,veh,progreso){
    const n=(file.name||'').toLowerCase();
    if(n.endsWith('.xml')||file.type.includes('xml'))return{campos:extraerXML(await file.text()),fuente:'XML del CFDI',ocr:false};
    if(file.type==='application/pdf'||n.endsWith('.pdf')){const p=await leerPDF(file,progreso);return{campos:extraerTexto(p.txt,tipo,veh),fuente:p.ocr?'OCR de PDF escaneado':'Texto del PDF',ocr:p.ocr,texto:p.txt};}
    if(file.type.startsWith('image/')){const t=await ocr(file,progreso);return{campos:extraerTexto(t,tipo,veh),fuente:'OCR de la foto',ocr:true,texto:t};}
    throw new Error('Formato no reconocido. Usa PDF, XML o foto.');
  }

  // ── Vehículo (copia local de Flotilla o Supabase) ──
  async function vehiculo(ref){
    try{if(typeof flV!=='undefined'&&Array.isArray(flV)){const v=flV.find(x=>x.id===ref);if(v)return v;}}catch(e){}
    const c=await window.tcSb();
    const r=await c.from('fl_docs').select('ref,eco:datos->>eco,unidad:datos->>unidad,placas:datos->>placas,serie:datos->>serie,año:datos->>año,pol:datos->>pol,pv:datos->>pv,tcv:datos->>tcv,vav:datos->>vav,aseguradora:datos->>aseguradora').eq('col','flotilla_vehiculos').eq('ref',ref).maybeSingle();
    if(r.error)throw r.error; return r.data?Object.assign({id:r.data.ref},r.data):{id:ref};
  }

  // ── Pantalla de confirmación: documento a la izquierda, campos a la derecha ──
  function campos(tipo){
    const L=[];
    if(TIPOS[tipo].fecha)L.push(['fecha',TIPOS[tipo].fechaTxt,'date',TIPOS[tipo].fecha]);
    if(tipo==='poliza'){L.push(['pol','Número de póliza','text','pol']);L.push(['aseguradora','Aseguradora','text','aseguradora']);}
    if(tipo==='factura'){L.push(['facturaFecha','Fecha de la factura','date','facturaFecha']);L.push(['facturaFolio','Folio de la factura','text','facturaFolio']);L.push(['facturaEmisor','Agencia / emisor','text','facturaEmisor']);}
    if(tipo==='tarjeta'||tipo==='factura'){L.push(['marca','Marca','text','marca']);L.push(['linea','Línea / modelo','text','linea']);L.push(['año','Año modelo','number','año']);}
    L.push(['placas','Placas','text','placas']);L.push(['serie','Número de serie (VIN / NIV)','text','serie']);
    return L;
  }
  window.flLeerDocumento=async function(o){
    o=o||{}; const tipo=o.tipo==='verif'?'verificacion':o.tipo; if(!TIPOS[tipo])return;
    let veh={}; try{veh=await vehiculo(o.vehId);}catch(e){}
    const ov=document.createElement('div');
    ov.style.cssText='position:fixed;inset:0;background:rgba(10,22,40,.6);z-index:10060;display:flex;align-items:center;justify-content:center;padding:14px';
    ov.innerHTML='<div style="background:#fff;border-radius:16px;width:100%;max-width:1150px;height:92vh;display:flex;flex-direction:column;overflow:hidden;font-family:inherit">'+
      '<div style="display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid #E2E8F0"><div><div style="font-size:16px;font-weight:900;color:'+NAVY+'">Leer '+esc(TIPOS[tipo].t.toLowerCase())+'</div><div style="font-size:12px;color:#64748B">ECO '+esc(veh.eco||'')+' · '+esc(veh.unidad||'')+' · '+esc(veh.placas||'sin placas')+'</div></div>'+
      '<label style="margin-left:auto;height:34px;display:inline-flex;align-items:center;gap:6px;padding:0 12px;border-radius:9px;border:1.5px solid #E2E8F0;font-size:12px;font-weight:700;cursor:pointer">Elegir otro archivo<input type="file" id="fld-f" accept=".pdf,.xml,image/*" style="display:none"></label>'+
      '<button id="fld-x" title="Cerrar" style="width:32px;height:32px;border:0;background:#F1F5F9;border-radius:9px;cursor:pointer;font-size:15px">&#x2715;</button></div>'+
      '<div style="flex:1;display:grid;grid-template-columns:1.25fr 1fr;min-height:0"><div id="fld-prev" style="background:#F1F5F9;overflow:auto;display:flex;align-items:center;justify-content:center;color:#94A3B8;font-size:13px">Elige el documento (PDF, XML o foto)</div>'+
      '<div style="overflow:auto;padding:16px 18px;border-left:1px solid #E2E8F0"><div id="fld-msg" style="font-size:12px;color:#475569;background:#F8FAFD;border:1px solid #E2E8F0;border-radius:10px;padding:9px 12px;margin-bottom:12px">Lo que se pueda leer del documento se llena solo. Revisa cada dato contra el documento y corrige lo que haga falta antes de guardar.</div><div id="fld-campos"></div></div></div>'+
      '<div style="display:flex;justify-content:flex-end;gap:8px;padding:12px 18px;border-top:1px solid #E2E8F0"><button id="fld-c" style="height:36px;padding:0 14px;border-radius:9px;border:1.5px solid #E2E8F0;background:#fff;font-weight:700;cursor:pointer;font-family:inherit">Cancelar</button><button id="fld-ok" style="height:36px;padding:0 16px;border-radius:9px;border:0;background:'+NAVY+';color:#fff;font-weight:800;cursor:pointer;font-family:inherit">Guardar en el vehículo</button></div></div>';
    document.body.appendChild(ov);
    const $=s=>ov.querySelector(s), cerrar=()=>{ov.remove();if(url)URL.revokeObjectURL(url);};
    let url=null, leidos={};
    $('#fld-x').onclick=cerrar; $('#fld-c').onclick=cerrar;
    const pintarCampos=()=>{
      $('#fld-campos').innerHTML=campos(tipo).map(([k,et,ty,camp])=>{
        const L=leidos[k], actual=veh[camp]||'', val=L?L.v:(actual||'');
        const est=L?(L.ok?['#15803D','#DCFCE7','Leído']:['#B45309','#FEF3C7','Revisar']):['#64748B','#F1F5F9',actual?'Dato actual':'Vacío'];
        const dif=L&&actual&&normPl(L.v)!==normPl(actual)&&k!=='fecha'?'<div style="font-size:11px;color:#B91C1C;margin-top:3px">En el portal dice: <b>'+esc(actual)+'</b>. ¿Es el vehículo correcto?</div>':'';
        return '<label style="display:block;margin-bottom:11px"><span style="display:flex;justify-content:space-between;font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.06em;color:#64748B;margin-bottom:4px">'+esc(et)+'<i style="font-style:normal;font-size:10px;font-weight:800;color:'+est[0]+';background:'+est[1]+';border-radius:100px;padding:1px 8px;text-transform:none;letter-spacing:0" title="'+esc(L&&L.nota||'')+'">'+est[2]+'</i></span>'+
          '<input data-k="'+k+'" data-camp="'+camp+'" type="'+ty+'" value="'+esc(val)+'" style="width:100%;box-sizing:border-box;height:36px;border:1.5px solid '+(L?(L.ok?'#86EFAC':'#FCD34D'):'#E2E8F0')+';border-radius:9px;padding:0 10px;font-size:13px;font-family:inherit">'+
          (L&&L.nota?'<div style="font-size:11px;color:#64748B;margin-top:3px">'+esc(L.nota)+'</div>':'')+dif+'</label>';
      }).join('');
    };
    const procesar=async file=>{
      if(!file)return; if(url)URL.revokeObjectURL(url); url=URL.createObjectURL(file);
      const n=(file.name||'').toLowerCase();
      $('#fld-prev').innerHTML=n.endsWith('.xml')||file.type.includes('xml')?'<pre style="align-self:stretch;margin:0;padding:14px;font-size:11px;white-space:pre-wrap;color:#334155;width:100%">'+esc((await file.text()).slice(0,20000))+'</pre>':
        file.type.startsWith('image/')?'<img src="'+url+'" style="max-width:100%;max-height:100%">':'<iframe src="'+url+'" style="width:100%;height:100%;border:0"></iframe>';
      $('#fld-msg').textContent='Leyendo el documento…';
      try{
        const r=await leerArchivo(file,tipo,veh,t=>{$('#fld-msg').textContent=t;});
        leidos={}; Object.keys(r.campos).forEach(k=>{if(k[0]!=='_'&&r.campos[k]&&r.campos[k].v)leidos[k]=r.campos[k];});
        const n2=Object.keys(leidos).length;
        $('#fld-msg').innerHTML='<b>'+esc(r.fuente)+':</b> '+(n2?n2+' dato(s) encontrados. Verde = leído con seguridad; amarillo = revísalo contra el documento.':'no se encontraron datos automáticamente. Captúralos viendo el documento.')+(r.ocr?' <span style="color:#B45309">La lectura de imágenes puede equivocarse: revisa todo.</span>':'');
      }catch(e){leidos={};$('#fld-msg').innerHTML='<span style="color:#B91C1C">No se pudo leer: '+esc(e.message||e)+'.</span> Captura los datos viendo el documento.';}
      pintarCampos();
    };
    $('#fld-f').onchange=e=>procesar(e.target.files[0]);
    pintarCampos();
    if(o.archivo)procesar(o.archivo);
    $('#fld-ok').onclick=async function(){
      const patch={}, yo=await (async()=>{try{const c=await window.tcSb();const u=await c.auth.getUser();return(u.data&&u.data.user&&u.data.user.email)||null;}catch(e){return null;}})();
      ov.querySelectorAll('[data-k]').forEach(i=>{const camp=i.getAttribute('data-camp'),v=i.value.trim();if(v&&String(veh[camp]||'')!==v)patch[camp]=i.type==='number'?Number(v):v;});
      if(patch.marca||patch.linea){const u=[patch.marca||'',patch.linea||''].join(' ').trim();if(u&&!veh.unidad)patch.unidad=u;}
      if(patch.serie&&!vinValido(patch.serie)&&!confirm('El número de serie '+patch.serie+' no pasa la validación del dígito verificador. ¿Guardarlo así?'))return;
      if(!Object.keys(patch).length){cerrar();return;}
      if(TIPOS[tipo].fecha&&patch[TIPOS[tipo].fecha]){patch[TIPOS[tipo].fecha+'ActEn']=new Date().toISOString();patch[TIPOS[tipo].fecha+'ActPor']=yo;}
      patch.docLeidoEn=new Date().toISOString(); patch.docLeidoTipo=tipo;
      this.disabled=true;this.textContent='Guardando…';
      try{
        const c=await window.tcSb();
        const r=await c.rpc('fl_doc_update',{p_col:'flotilla_vehiculos',p_ref:o.vehId,p_patch:patch,p_borrar:[]});
        if(r.error)throw r.error;
        try{if(typeof flV!=='undefined'){const x=flV.find(z=>z.id===o.vehId);if(x)Object.assign(x,patch);}if(typeof renderRP==='function')renderRP(o.vehId);}catch(e){}
        if(typeof o.alGuardar==='function')o.alGuardar(patch);
        cerrar();
        try{if(typeof flToast==='function')flToast('Datos del vehículo actualizados desde el documento.','ok');}catch(e){}
      }catch(e){this.disabled=false;this.textContent='Guardar en el vehículo';alert('No se guardó: '+(e.message||e));}
    };
  };
  // Para pruebas y para otros módulos
  window.flLectorDocs={vinValido,fechaVigencia,extraerTexto,extraerXML};

  // Al subir un documento en Flotilla (flotilla.js → flDocLoad) se ofrece leerlo
  window.addEventListener('tc-fl-doc-subido',ev=>{
    const d=ev.detail||{}; if(!d.file||!TIPOS[d.tipo])return;
    setTimeout(()=>window.flLeerDocumento({tipo:d.tipo,vehId:d.vehId,archivo:d.file}),300);
  });
})();
