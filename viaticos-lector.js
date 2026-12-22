// ══════════════════════════════════════════════════════════════
// VIÁTICOS · LECTOR DE FACTURAS (22-dic-2026)
// Lee el XML o el PDF de la factura y devuelve los datos para llenar
// solo el formulario «Comprobar por el técnico» (pagos.js).
//   · XML del CFDI: datos exactos (campos fijos del SAT).
//   · PDF digital: se extrae el texto con pdf.js y se aplican reglas.
//   · Fotos y PDF escaneados: NO se leen (segunda etapa); se avisa.
// Todo corre en el navegador: sin inteligencia artificial, sin costo y
// sin mandar la factura a ningún servicio. No guarda nada por su cuenta.
// Uso: const d = await window.tcViaLeerFactura(archivos)
// ══════════════════════════════════════════════════════════════
(function(){
  'use strict';
  if(window.tcViaLeerFactura) return;
  const PDFJS='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_W='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const MES={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,set:9,oct:10,nov:11,dic:12,jan:1,apr:4,aug:8,dec:12};
  const sinAc=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const pad=n=>String(n).padStart(2,'0');
  const num=t=>Number(String(t).replace(/[,\s]/g,''));
  const esXML=f=>/\.xml$/i.test(f.name||'')||/xml/.test(f.type||'');
  const esPDF=f=>/\.pdf$/i.test(f.name||'')||f.type==='application/pdf';

  let _lib=null;
  function pdfjs(){
    if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if(!_lib) _lib=new Promise((ok,ko)=>{ const s=document.createElement('script'); s.src=PDFJS;
      s.onload=()=>{ window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS_W; ok(window.pdfjsLib); };
      s.onerror=()=>{ _lib=null; ko(new Error('no se pudo cargar el lector de PDF; revisa tu internet')); };
      document.head.appendChild(s); });
    return _lib;
  }

  // ── Concepto del viático según la clave del SAT o las palabras de la factura ──
  const CLAVES=[[/\b901115\d\d\b|\b901118\d\d\b/,'hospedaje'],[/\b151015\d\d\b/,'gasolina'],[/\b951116\d\d\b|\b951115\d\d\b/,'casetas'],[/\b7811(15|16|18)\d\d\b/,'transporte'],[/\b9010(15|16|17|18)\d\d\b|\b50\d{6}\b/,'alimentos']];
  const PALABRAS=[['hospedaje',/\b(hospedaje|hotel|habitacion|motel|posada|noches?)\b/g],['gasolina',/\b(gasolina|magna|diesel|combustible|octanos)\b/g],['casetas',/\b(caseta|casetas|peaje|autopista|telepeaje|cuota de peaje)\b/g],['transporte',/\b(taxi|uber|didi|autobus|boleto|pasaje|traslado de pasajeros)\b/g],['alimentos',/\b(alimentos?|restaurante?|comidas?|consumo|desayuno|cena|bebidas?|tacos|pizza|hamburguesas?|pollo|cafe)\b/g]];
  function categoria(txt){
    const t=sinAc(txt).toLowerCase();
    for(const [re,c] of CLAVES) if(re.test(t)) return c;
    let mejor=null,n=0; PALABRAS.forEach(([c,re])=>{ const k=(t.match(re)||[]).length; if(k>n){ n=k; mejor=c; } });
    return mejor;
  }

  // ── Fechas ──
  function fechaEn(t){
    const ok=(y,m,d)=>{ y=Number(y); m=Number(m); d=Number(d); return y>=2020&&y<=2045&&m>=1&&m<=12&&d>=1&&d<=31?y+'-'+pad(m)+'-'+pad(d):null; };
    const L=[]; let m,re;
    re=/\b(20\d\d)[\/\-.](\d{1,2})[\/\-.](\d{1,2})(?!\d)/g; while((m=re.exec(t))) L.push([m.index,ok(m[1],m[2],m[3])]);
    re=/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](20\d\d)\b/g; while((m=re.exec(t))) L.push([m.index,ok(m[3],m[2],m[1])||ok(m[3],m[1],m[2])]);
    re=/\b(\d{1,2})(?:\s+de\s+|[\s\/\-.]+)([a-z]{3,10})\.?(?:\s+del?\s+|[\s\/\-.,]+)(20\d\d)\b/g; while((m=re.exec(t))){ const x=MES[m[2].slice(0,3)]; if(x) L.push([m.index,ok(m[3],x,m[1])]); }
    return L.filter(x=>x[1]).sort((a,b)=>a[0]-b[0]).map(x=>({i:x[0],f:x[1]}));
  }

  // ── Importe con letra → número (sirve para confirmar el total) ──
  const LET={un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,trece:13,catorce:14,quince:15,dieciseis:16,diecisiete:17,dieciocho:18,diecinueve:19,veinte:20,veintiun:21,veintiuno:21,veintiuna:21,veintidos:22,veintitres:23,veinticuatro:24,veinticinco:25,veintiseis:26,veintisiete:27,veintiocho:28,veintinueve:29,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,setenta:70,ochenta:80,noventa:90,cien:100,ciento:100,doscientos:200,trescientos:300,trecientos:300,cuatrocientos:400,quinientos:500,seiscientos:600,seicientos:600,setecientos:700,ochocientos:800,novecientos:900};
  function letra(t){
    const m=/((?:[a-z]+\s+){1,18})[^0-9a-z]{0,6}(\d{1,2})\s*\/\s*100/.exec(t); if(!m) return null;
    let tot=0,g=0,hay=false;
    m[1].trim().split(/\s+/).filter(w=>!/^(pesos?|mxn|mn|con)$/.test(w)).forEach(w=>{ if(w==='mil'){ tot+=(g||1)*1000; g=0; hay=true; } else if(LET[w]){ g+=LET[w]; hay=true; } else if(w!=='y'){ tot=0; g=0; hay=false; } });
    return hay?Math.round((tot+g)*100+Number(m[2]))/100:null;
  }

  // ── Total ──
  function total(t){
    const c=[]; let m; const re=/(sub\s*-?\s*)?\btotal\b(?!\s*(?:de\s+)?(?:impuestos?|descuentos?|iva|retenciones|traslad|articulos|piezas))[^0-9a-z]{0,12}(?:m\.?n\.?|mxn|a pagar|pesos)?[^0-9a-z]{0,12}(\d[\d,]*\.\d{2})(?!\d)/g;
    while((m=re.exec(t))) if(!m[1]) c.push(num(m[2]));
    const L=letra(t); if(!c.length) return L>0?{v:L,ok:false}:null;
    if(L>0&&c.includes(L)) return {v:L,ok:true};
    const v=Math.max.apply(null,c); return {v,ok:!L&&c.every(x=>x===v)};
  }

  // ── Folio fiscal, RFC y nombre del emisor ──
  const RE_UUID=/[0-9a-f]{8}\s?-\s?[0-9a-f]{4}\s?-\s?[0-9a-f]{4}\s?-\s?[0-9a-f]{4}\s?-\s?[0-9a-f]{12}/gi;
  function uuid(txt){ const l=(txt.match(RE_UUID)||[]).map(x=>x.replace(/\s/g,'').toUpperCase()); if(!l.length) return null;
    const i=sinAc(txt).search(/folio\s+fiscal/i); if(i>=0){ const m=txt.slice(i,i+220).match(RE_UUID); if(m) return m[0].replace(/\s/g,'').toUpperCase(); } return l[0]; }
  const RE_RFC=/(?<![A-Z0-9Ñ&])[A-ZÑ&]{3,4}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[A-Z0-9]{2}[0-9A](?![A-Z0-9](?![a-zé]))/g;
  // RFC que aparecen en la factura y NO son el negocio: empresas del grupo, proveedores de timbrado y el SAT
  const NO_EMISOR=['HTE1107133B3','DCT2301067TA','SAT970701NN3','SST060807KU0','PPD101129EA3','ICA050422AA6','AUR100128NN3','INT020124V62','TSP080724QW6','XAXX010101000','XEXX010101000'];
  const GENERICA=/^(r\.?f\.?c\.?|factura|ingreso|datos|emisor|receptor|cliente|fecha|folio|serie|tipo|clave|regimen|domicilio|lugar|expedid|comprobante|cfdi|version|exportacion|no\.?|numero|nombre|razon social|uso|moneda|forma|metodo|sucursal|telefono|tel|pagina|direccion|calle|col|colonia|av|carr|c\.?p|mexico|sello|cadena original|certificado|efectos|\(i\)|i$|hedma|desarrollos y construcciones)\b/;
  function limpiar(s){
    const n=String(s||'').replace(/^\s*(datos\s+del\s+)?emisor\s*:?\s*/i,'').replace(/^\s*(nombre(\s+o\s+raz[oó]n\s+social)?|raz[oó]n\s+social)\s*:\s*/i,'').replace(/\s*\bR\.?\s?F\.?\s?C\b.*$/i,'').replace(/R\.F\.C.*$/,'').replace(/[\s,;:.\-]+$/,'').trim();
    if(n.length<4||n.length>80||/[:#|=\uFFFD]/.test(n)||(n.match(/\d/g)||[]).length>3||(n.match(/[A-Za-zÑñÁÉÍÓÚáéíóú]/g)||[]).length<4||GENERICA.test(sinAc(n).toLowerCase())) return null;
    return n.replace(/\s+/g,' ');
  }
  const seg=l=>l.replace(/:\s+/g,': ').split(/\s{3,}/)[0];
  function emisor(lineas){
    const r={}; let i=-1;
    for(let k=0;k<lineas.length&&i<0;k++){ if(/\|\s*1\.1\s*\|/.test(lineas[k])) continue; const x=(lineas[k].match(RE_RFC)||[]).find(z=>!NO_EMISOR.includes(z)); if(x){ r.rfc=x; i=k; } }
    for(const l of lineas){ const m=/nombre\s+(?:del\s+)?emisor\s*:\s*(.+?)(?:\s{3,}|$)/i.exec(l), n=m&&limpiar(m[1]); if(n){ r.nombre=n; return r; } }
    if(i<0) return r;
    const mismo=limpiar(seg(lineas[i].slice(0,lineas[i].indexOf(r.rfc)))); if(mismo){ r.nombre=mismo; return r; }
    for(let k=i-1;k>=Math.max(0,i-5);k--){ const n=limpiar(seg(lineas[k])); if(n&&n===n.toUpperCase()){ r.nombre=n; break; } }
    return r;
  }

  function deTexto(lineas){
    const txt=lineas.join('\n'), t=sinAc(txt).toLowerCase().replace(/[ \t]+/g,' '), r={fuente:'PDF'};
    const u=uuid(txt); if(u) r.uuid=u;
    const tt=total(t.replace(/\n/g,' ')); if(tt){ r.total=tt.v; r.totalOk=tt.ok; }
    const F=fechaEn(t); if(F.length){
      const et=/(fecha[^\n]{0,20}(?:emision|expedicion|comprobante|factura|elaboracion)|(?:emision|expedicion)[^\n]{0,20}fecha|lugar[^\n]{0,30}fecha)/g; let m,el=null;
      while((m=et.exec(t))&&!el) el=F.find(x=>x.i>=m.index&&x.i-m.index<140);
      const x=el||F[0]; r.fecha=x.f; r.fechaOk=!!el||F.every(y=>y.f===x.f); }
    const cat=categoria(txt); if(cat) r.categoria=cat;
    const em=emisor(lineas); if(em.rfc) r.rfc=em.rfc; if(em.nombre) r.emisor=em.nombre;
    return r;
  }

  // ── XML del CFDI ──
  function deXML(xml){
    const d=new DOMParser().parseFromString(xml,'text/xml'), q=n=>Array.from(d.getElementsByTagName('*')).filter(x=>x.localName===n);
    const c=q('Comprobante')[0]; if(!c) throw new Error('el XML no es una factura (CFDI)');
    const a=(n,k)=>(n&&(n.getAttribute(k)||n.getAttribute(k.charAt(0).toLowerCase()+k.slice(1))))||'';
    const em=q('Emisor')[0], rc=q('Receptor')[0], tf=q('TimbreFiscalDigital')[0];
    const iva=q('Traslado').filter(x=>x.parentNode.parentNode&&x.parentNode.parentNode.parentNode===c&&a(x,'Impuesto')==='002').reduce((s,x)=>s+(Number(a(x,'Importe'))||0),0);
    const con=q('Concepto');
    return {fuente:'XML',total:Number(a(c,'Total'))||null,totalOk:true,subtotal:Number(a(c,'SubTotal'))||null,iva:Math.round(iva*100)/100,
      fecha:a(c,'Fecha').slice(0,10)||null,fechaOk:true,serieFolio:[a(c,'Serie'),a(c,'Folio')].filter(Boolean).join('-')||null,
      formaPago:a(c,'FormaPago')||null,metodoPago:a(c,'MetodoPago')||null,rfc:a(em,'Rfc')||null,emisor:a(em,'Nombre')||null,receptorRfc:a(rc,'Rfc')||null,
      uuid:(a(tf,'UUID')||'').toUpperCase()||null,tipoCfdi:a(c,'TipoDeComprobante')||null,moneda:a(c,'Moneda')||null,
      categoria:categoria(con.map(x=>a(x,'ClaveProdServ')+' '+a(x,'Descripcion')).join(' ')+' '+a(em,'Nombre'))};
  }

  // ── Texto del PDF, renglón por renglón ──
  async function lineasPDF(file){
    const lib=await pdfjs(), pdf=await lib.getDocument({data:await file.arrayBuffer()}).promise, out=[];
    try{
      for(let p=1;p<=Math.min(pdf.numPages,4);p++){
        const it=(await (await pdf.getPage(p)).getTextContent()).items.filter(x=>x.str&&x.str.trim()).map(x=>({x:x.transform[4],y:x.transform[5],w:x.width||0,s:x.str}));
        it.sort((a,b)=>b.y-a.y||a.x-b.x); const ren=[]; it.forEach(o=>{ const r=ren[ren.length-1]; if(r&&Math.abs(r.y-o.y)<3) r.l.push(o); else ren.push({y:o.y,l:[o]}); });
        ren.forEach(r=>{ r.l.sort((a,b)=>a.x-b.x); let s='',fin=null; r.l.forEach(o=>{ const h=fin==null?0:o.x-fin; s+=(fin==null?'':h>12?'   ':h>0.8?' ':'')+o.s; fin=o.x+o.w; }); out.push(s.replace(/[\u2010-\u2015\u2212]/g,'-').trim()); });
      }
    } finally { pdf.destroy(); }
    return out;
  }

  window.tcViaLeerFactura=async function(archivos){
    const l=Array.from(archivos||[]), x=l.find(esXML), p=l.filter(esPDF);
    if(x) return deXML(await x.text());
    if(!p.length) return {fuente:null,aviso:'Las fotos todavía no se leen solas: escribe los datos a mano.'};
    const lin=await lineasPDF(p[0]);
    if(lin.join('').replace(/\s/g,'').length<60) return {fuente:null,aviso:'Este PDF es una foto o un escaneo y no se puede leer solo: escribe los datos a mano.'};
    return deTexto(lin);
  };
  window.tcViaLector={deTexto,deXML,lineasPDF,esXML,esPDF};
})();
