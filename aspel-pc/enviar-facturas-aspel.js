'use strict';
/**
 * enviar-facturas-aspel.js — Portal Operativo Tecnocontrol (21-dic-2026)
 * ---------------------------------------------------------------------------
 * Manda por correo la FACTURA ORIGINAL de Aspel (el PDF y el XML timbrados que
 * Aspel guarda en esta PC), cuando alguien la pide desde Cobranza en el portal.
 *
 *  - El portal deja la solicitud en Supabase (tabla cob_envios, estado "pendiente").
 *  - Este programa la toma, busca el PDF y el XML de esa factura en la carpeta
 *    de Aspel, los manda desde el correo de Cobranza (Gmail / Google Workspace)
 *    y marca la solicitud como "enviado" (o "error" con el motivo).
 *  - En Aspel NO escribe nada. Usa el mismo aspel-sync.config.json.
 *
 * Uso:
 *   node enviar-facturas-aspel.js --buscar-carpeta   encuentra dónde guarda Aspel los XML/PDF y la guarda en el config
 *   node enviar-facturas-aspel.js --probar CHH0000009909   busca los archivos de esa factura (no manda nada)
 *   node enviar-facturas-aspel.js                    se queda trabajando (revisa cada 30 s)
 *
 * Necesita (una sola vez, en esta carpeta):   npm install nodemailer
 * Y en aspel-sync.config.json:
 *   "cfdi":  { "carpetas": ["C:\\...\\ruta que encuentre --buscar-carpeta"] },
 *   "correo": { "usuario": "cobranza@tecnocontrol.com.mx", "contrasenaApp": "xxxx xxxx xxxx xxxx", "nombre": "Cobranza Tecnocontrol" }
 */

const fs = require('fs');
const path = require('path');
const os = require('os');

const ARGS = process.argv.slice(2);
const DIR = __dirname;
const ARCH_CONFIG = path.join(DIR, 'aspel-sync.config.json');
const ARCH_INDICE = path.join(DIR, 'cfdi-indice.json');
const ARCH_LOG = path.join(DIR, 'enviar-facturas.log');

function log(msg) {
  const linea = '[' + new Date().toLocaleString('es-MX') + '] ' + msg;
  console.log(linea);
  try {
    if (fs.existsSync(ARCH_LOG) && fs.statSync(ARCH_LOG).size > 5 * 1024 * 1024) fs.renameSync(ARCH_LOG, ARCH_LOG + '.anterior');
    fs.appendFileSync(ARCH_LOG, linea + '\n', 'utf8');
  } catch (e) { /* sin log en disco */ }
}
function leerConfig() {
  if (!fs.existsSync(ARCH_CONFIG)) { console.error('\nNo encuentro aspel-sync.config.json en ' + DIR + '\n'); process.exit(1); }
  try { return JSON.parse(fs.readFileSync(ARCH_CONFIG, 'utf8')); }
  catch (e) { console.error('\naspel-sync.config.json tiene un error de formato: ' + e.message + '\n'); process.exit(1); }
}
function guardarConfig(c) { fs.writeFileSync(ARCH_CONFIG, JSON.stringify(c, null, 2), 'utf8'); }

/* ───────────── 1. Encontrar la carpeta donde Aspel guarda los CFDI ───────────── */
// Recorre el disco buscando XML de CFDI (con TimbreFiscalDigital) de los últimos 45 días
// y regresa las carpetas con más facturas. No abre archivos grandes ni carpetas del sistema.
const SALTAR = /^(windows|\$recycle\.bin|system volume information|programdata\\microsoft|appdata\\local\\(temp|microsoft|google|packages)|node_modules|\.git)$/i;
function* recorrer(dir, profundidad) {
  if (profundidad > 9) return;
  let ents; try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch (e) { return; }
  for (const e of ents) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!SALTAR.test(e.name) && !/\\appdata\\local\\(temp|microsoft|google|packages)/i.test(p)) yield* recorrer(p, profundidad + 1); }
    else yield p;
  }
}
function esCfdi(p) {
  try {
    const st = fs.statSync(p); if (st.size > 400 * 1024) return false;
    const t = fs.readFileSync(p, 'utf8').slice(0, 6000);
    return /cfdi:Comprobante/i.test(t) && /TimbreFiscalDigital|UUID=/i.test(t);
  } catch (e) { return false; }
}
function buscarCarpetas() {
  const raices = [];
  for (const l of 'CDEFGHIJ') { const r = l + ':\\'; if (fs.existsSync(r)) raices.push(r); }
  const limite = Date.now() - 45 * 864e5, cuenta = {};
  let revisados = 0;
  for (const raiz of raices) {
    log('Buscando en ' + raiz + ' … (puede tardar unos minutos)');
    for (const p of recorrer(raiz, 0)) {
      if (!/\.xml$/i.test(p)) continue;
      let st; try { st = fs.statSync(p); } catch (e) { continue; }
      if (st.mtimeMs < limite) continue;
      revisados++;
      if (esCfdi(p)) { const d = path.dirname(p); cuenta[d] = (cuenta[d] || 0) + 1; }
    }
  }
  const lista = Object.keys(cuenta).map((d) => ({ carpeta: d, facturas: cuenta[d], pdfs: (() => { try { return fs.readdirSync(d).filter((f) => /\.pdf$/i.test(f)).length; } catch (e) { return 0; } })() }))
    .sort((a, b) => b.facturas - a.facturas);
  log('XML revisados: ' + revisados);
  return lista;
}

/* ───────────── 2. Índice UUID / folio → archivos ───────────── */
function leerUuid(p) {
  try { const t = fs.readFileSync(p, 'utf8'); const m = t.match(/UUID="([0-9A-Fa-f-]{36})"/); return m ? m[1].toUpperCase() : null; } catch (e) { return null; }
}
function armarIndice(carpetas) {
  let previo = {}; try { previo = JSON.parse(fs.readFileSync(ARCH_INDICE, 'utf8')); } catch (e) {}
  const idx = { porUuid: {}, archivos: {} }, porArchivo = previo.archivos || {};
  for (const c of carpetas) {
    for (const p of recorrer(c, 0)) {
      if (!/\.xml$/i.test(p)) continue;
      let st; try { st = fs.statSync(p); } catch (e) { continue; }
      const prev = porArchivo[p];
      const uuid = (prev && prev.t === st.mtimeMs) ? prev.u : leerUuid(p);
      idx.archivos[p] = { t: st.mtimeMs, u: uuid };
      if (uuid) idx.porUuid[uuid] = p;
    }
  }
  try { fs.writeFileSync(ARCH_INDICE, JSON.stringify(idx), 'utf8'); } catch (e) {}
  return idx;
}
function pdfDe(xml) {
  const base = xml.replace(/\.xml$/i, '');
  for (const ext of ['.pdf', '.PDF']) if (fs.existsSync(base + ext)) return base + ext;
  // Algunas instalaciones guardan el PDF en una carpeta hermana con el mismo nombre
  const nombre = path.basename(base).toLowerCase(), dir = path.dirname(xml);
  for (const d of [dir, path.dirname(dir)]) {
    let ents = []; try { ents = fs.readdirSync(d, { withFileTypes: true }); } catch (e) {}
    for (const e of ents) {
      const p = path.join(d, e.name);
      if (e.isFile() && /\.pdf$/i.test(e.name) && e.name.toLowerCase().replace(/\.pdf$/, '') === nombre) return p;
      if (e.isDirectory()) { const q = path.join(p, path.basename(base) + '.pdf'); if (fs.existsSync(q)) return q; }
    }
  }
  return null;
}
// Busca por UUID (lo más seguro) y si no, por el folio en el nombre del archivo (CHH0000009909, CHH9909…)
function buscarArchivos(idx, cveDoc, uuid) {
  let xml = uuid ? idx.porUuid[String(uuid).toUpperCase()] : null;
  if (!xml && cveDoc) {
    const m = String(cveDoc).match(/^([A-Za-z]*)0*(\d+)$/), serie = m ? m[1] : '', num = m ? m[2] : '';
    const rx = new RegExp('(^|[^0-9A-Za-z])(' + cveDoc + '|' + serie + '[_-]?0*' + num + ')([^0-9]|$)', 'i');
    xml = Object.keys(idx.archivos).find((p) => rx.test(path.basename(p))) || null;
  }
  return xml ? { xml, pdf: pdfDe(xml) } : null;
}

/* ───────────── 3. Supabase (cola de envíos) ───────────── */
function sbFetch(cfg, ruta, opciones) {
  const url = cfg.supabase.url.replace(/\/+$/, '') + '/rest/v1/' + ruta;
  return fetch(url, Object.assign({ headers: { apikey: cfg.supabase.llaveSecreta, Authorization: 'Bearer ' + cfg.supabase.llaveSecreta, 'Content-Type': 'application/json', Prefer: 'return=minimal' } }, opciones || {}))
    .then(async (r) => { if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 300)); const t = await r.text(); return t ? JSON.parse(t) : null; });
}
function marcar(cfg, id, datos) { return sbFetch(cfg, 'cob_envios?id=eq.' + encodeURIComponent(id), { method: 'PATCH', body: JSON.stringify(datos) }); }
async function uuidDe(cfg, empresa, cve) {
  try {
    const r = await sbFetch(cfg, 'v_aspel_facturas?select=uuid_cfdi&empresa=eq.' + encodeURIComponent(empresa) + '&cve_doc=eq.' + encodeURIComponent(cve) + '&limit=1', { method: 'GET', headers: { apikey: cfg.supabase.llaveSecreta, Authorization: 'Bearer ' + cfg.supabase.llaveSecreta } });
    return (r && r[0] && r[0].uuid_cfdi) || null;
  } catch (e) { return null; }
}

/* ───────────── 4. Correo (Gmail / Google Workspace con contraseña de aplicación) ───────────── */
let transporte = null;
function correo(cfg) {
  if (transporte) return transporte;
  let nodemailer; try { nodemailer = require('nodemailer'); } catch (e) { throw new Error('Falta la librería nodemailer. En esta carpeta corre:  npm install nodemailer'); }
  const c = cfg.correo || {};
  if (!c.usuario || !c.contrasenaApp) throw new Error('Falta "correo" (usuario y contrasenaApp) en aspel-sync.config.json');
  transporte = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: c.usuario, pass: String(c.contrasenaApp).replace(/\s+/g, '') } });
  return transporte;
}

async function procesar(cfg, idx) {
  const pend = await sbFetch(cfg, 'cob_envios?select=*&estado=eq.pendiente&order=creado_en.asc&limit=10', { method: 'GET', headers: { apikey: cfg.supabase.llaveSecreta, Authorization: 'Bearer ' + cfg.supabase.llaveSecreta } });
  for (const e of pend || []) {
    await marcar(cfg, e.id, { estado: 'enviando', intentos: (e.intentos || 0) + 1 });
    try {
      const folios = String(e.documentos || '').split(/[,\s]+/).filter(Boolean), adjuntos = [], faltan = [];
      for (const f of folios) {
        const uuid = await uuidDe(cfg, e.empresa || cfg.empresa || '01', f);
        let a = buscarArchivos(idx, f, uuid);
        if (!a) { idx = armarIndice(cfg.cfdi.carpetas); a = buscarArchivos(idx, f, uuid); }
        if (!a) { faltan.push(f); continue; }
        if (a.pdf) adjuntos.push({ filename: f + '.pdf', path: a.pdf });
        adjuntos.push({ filename: f + '.xml', path: a.xml });
        if (!a.pdf) faltan.push(f + ' (solo XML, no encontré el PDF)');
      }
      if (!adjuntos.length) throw new Error('No encontré en la carpeta de Aspel los archivos de: ' + faltan.join(', '));
      const c = cfg.correo || {};
      await correo(cfg).sendMail({
        from: (c.nombre ? '"' + c.nombre + '" ' : '') + '<' + c.usuario + '>',
        to: e.para, cc: e.cc || undefined, replyTo: c.usuario,
        subject: e.asunto || ('Factura ' + folios.join(', ')),
        text: e.cuerpo || 'Le compartimos su factura. Saludos.',
        attachments: adjuntos,
      });
      await marcar(cfg, e.id, { estado: 'enviado', enviado_en: new Date().toISOString(), error: faltan.length ? 'Faltó: ' + faltan.join(', ') : null, adjuntos: adjuntos.map((x) => x.filename).join(', ') });
      log('Enviado ' + folios.join(', ') + ' a ' + e.para);
    } catch (err) {
      log('Error en envío ' + e.id + ': ' + (err.message || err));
      await marcar(cfg, e.id, { estado: 'error', error: String(err.message || err).slice(0, 500) }).catch(() => {});
    }
  }
  return idx;
}

/* ───────────── Arranque ───────────── */
(async function main() {
  const cfg = leerConfig();
  if (ARGS.includes('--buscar-carpeta')) {
    const l = buscarCarpetas();
    if (!l.length) { console.log('\nNo encontré facturas timbradas (XML) de los últimos 45 días en los discos de esta PC.\nPuede que Aspel las guarde en otra computadora o en una carpeta de red.\n'); return; }
    console.log('\nCarpetas con facturas timbradas (de más a menos):');
    l.slice(0, 8).forEach((x, i) => console.log((i + 1) + '. ' + x.carpeta + '   →  ' + x.facturas + ' XML, ' + x.pdfs + ' PDF'));
    cfg.cfdi = cfg.cfdi || {}; cfg.cfdi.carpetas = [l[0].carpeta];
    guardarConfig(cfg);
    console.log('\nGuardé la #1 en aspel-sync.config.json ("cfdi.carpetas"). Si es otra, cámbiala ahí.\n');
    return;
  }
  if (!cfg.cfdi || !cfg.cfdi.carpetas || !cfg.cfdi.carpetas.length) { console.error('\nPrimero corre:  node enviar-facturas-aspel.js --buscar-carpeta\n'); process.exit(1); }
  log('Armando índice de facturas en ' + cfg.cfdi.carpetas.join(' ; ') + ' …');
  let idx = armarIndice(cfg.cfdi.carpetas);
  log('Índice listo: ' + Object.keys(idx.archivos).length + ' XML.');
  const i = ARGS.indexOf('--probar');
  if (i >= 0) {
    const f = ARGS[i + 1]; const uuid = await uuidDe(cfg, cfg.empresa || '01', f);
    const a = buscarArchivos(idx, f, uuid);
    console.log('\nFactura ' + f + (uuid ? ' (UUID ' + uuid + ')' : '') + ':\n  XML: ' + ((a && a.xml) || 'NO ENCONTRADO') + '\n  PDF: ' + ((a && a.pdf) || 'NO ENCONTRADO') + '\n');
    return;
  }
  const ciclo = async () => {
    try { idx = await procesar(cfg, idx); } catch (e) { log('Error al revisar la cola: ' + (e.message || e)); }
    setTimeout(ciclo, 30 * 1000);
  };
  setInterval(() => { try { idx = armarIndice(cfg.cfdi.carpetas); } catch (e) {} }, 15 * 60 * 1000);
  setInterval(() => log('Sigue trabajando (' + Object.keys(idx.archivos).length + ' XML en el índice).'), 5 * 60 * 1000);
  log('Esperando solicitudes de envío del portal (cada 30 s)…  Equipo: ' + os.hostname());
  ciclo();
})();
