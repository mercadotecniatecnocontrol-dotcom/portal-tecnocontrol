// pagos.js — Módulo Pagos v3 · Tecnocontrol Portal Operativo
// Incluye: Dashboard KPIs + Registros individuales + Bandeja Flotilla

// DASHBOARD PAGOS v2 — Registros individuales con auto-cálculo

    let pagMes = new Date().getMonth();
    let pagAnio = new Date().getFullYear();
    let pagRegistros = [];
    let pagChartTend = null, pagChartGlobal = null;
    let pagEditId = null;
    const MESES_P = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

    function pagKey(){ return `${pagAnio}-${String(pagMes+1).padStart(2,'0')}`; }

    async function getFirebasePag(){
        const appMod = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
        const fsMod = await (window.tcFSPuente ? window.tcFSPuente() : import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js'));
        const authMod = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
        const app = appMod.getApps()[0];
        return { db: fsMod.getFirestore(app), auth: authMod.getAuth(app), fs: fsMod };
    }

    function actualizarLabelPag(){
        const el = document.getElementById('pagos-mes-label');
        if(el) el.innerText = `${MESES_P[pagMes]} ${pagAnio}`;
    }

    window.pagosMesPrev = () => { pagMes--; if(pagMes<0){pagMes=11;pagAnio--;} actualizarLabelPag(); cargarRegistrosPag(); };
    window.pagosMesNext = () => { pagMes++; if(pagMes>11){pagMes=0;pagAnio++;} actualizarLabelPag(); cargarRegistrosPag(); };

    // Cargar registros del mes desde Firestore
    async function cargarRegistrosPag(){
        const key = pagKey();
        try {
            const { db, fs } = await getFirebasePag();
            const snap = await fs.getDocs(fs.query(
                fs.collection(db, 'pagos_registros'),
                fs.where('mesKey','==',key)
            ));
            pagRegistros = snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''));
            console.log(`[PAG v2] ${pagRegistros.length} registros en ${key}`);
            calcularKPIs();
            renderListaPag();
        } catch(e){
            console.warn('[PAG v2]', e.message);
            pagRegistros = [];
            calcularKPIs();
            renderListaPag();
        }
    }

    // Calcular KPIs automáticamente de los registros
    function calcularKPIs(){
        const total = pagRegistros.length;
        const setKPI = (id, val) => { const el = document.getElementById(id); if(el) el.innerText = val; };
        const setDelta = (id, html) => { const el = document.getElementById(id); if(el) el.innerHTML = `<span class="rh-kpi-delta neutral">${html}</span>`; };

        if(total === 0){
            ['pag-val-tiempo','pag-val-docs','pag-val-calendario','pag-val-respuesta','pag-val-errores','pag-val-urgentes','pag-val-rechazados'].forEach(id=>setKPI(id,'—'));
            ['pag-delta-tiempo','pag-delta-docs','pag-delta-calendario','pag-delta-respuesta','pag-delta-errores','pag-delta-urgentes','pag-delta-rechazados'].forEach(id=>setDelta(id,'Sin registros'));
            document.getElementById('pag-global-pct').innerText = '—';
            return;
        }

        // Calcular cada KPI
        const enTiempo = pagRegistros.filter(r=>r.enTiempo==='si').length;
        const pctTiempo = Math.round(enTiempo/total*100);

        const docOk = pagRegistros.filter(r=>r.docCompleta==='si').length;
        const pctDocs = Math.round(docOk/total*100);

        const calOk = pagRegistros.filter(r=>r.cumpleCalendario==='si').length;
        const pctCal = Math.round(calOk/total*100);

        const conError = pagRegistros.filter(r=>r.tieneError==='si').length;
        const pctErrores = total>0?Math.round(conError/total*1000)/10:0;

        const urgentes = pagRegistros.filter(r=>r.esUrgente==='si').length;
        const pctUrgentes = total>0?Math.round(urgentes/total*1000)/10:0;

        const rechazados = pagRegistros.filter(r=>r.rechazado==='si').length;
        const pctRechazados = total>0?Math.round(rechazados/total*1000)/10:0;

        const tiemposResp = pagRegistros.filter(r=>r.horasRespuesta>0).map(r=>Number(r.horasRespuesta));
        const promResp = tiemposResp.length>0?Math.round(tiemposResp.reduce((s,v)=>s+v,0)/tiemposResp.length):0;

        // Pintar KPIs
        const colorPct = (v,meta,inv) => { if(inv) return v<=meta?'#16a34a':v<=meta*2?'#f59e0b':'#ef4444'; return v>=meta?'#16a34a':v>=meta*0.85?'#f59e0b':'#ef4444'; };

        setKPI('pag-val-tiempo', pctTiempo+'%');
        setDelta('pag-delta-tiempo', `<span style="color:${colorPct(pctTiempo,98,false)}">${enTiempo}/${total}</span> · Meta ≥ 98%`);

        setKPI('pag-val-docs', pctDocs+'%');
        setDelta('pag-delta-docs', `<span style="color:${colorPct(pctDocs,100,false)}">${docOk}/${total}</span> · Meta 100%`);

        setKPI('pag-val-calendario', pctCal+'%');
        setDelta('pag-delta-calendario', `<span style="color:${colorPct(pctCal,98,false)}">${calOk}/${total}</span> · Meta ≥ 98%`);

        setKPI('pag-val-respuesta', promResp+' hrs');
        setDelta('pag-delta-respuesta', `<span style="color:${colorPct(promResp,48,true)}">Prom. ${tiemposResp.length} pagos</span> · Meta ≤ 48h`);

        setKPI('pag-val-errores', pctErrores+'%');
        setDelta('pag-delta-errores', `<span style="color:${colorPct(pctErrores,1,true)}">${conError}/${total}</span> · Meta ≤ 1%`);

        setKPI('pag-val-urgentes', pctUrgentes+'%');
        setDelta('pag-delta-urgentes', `<span style="color:${colorPct(pctUrgentes,5,true)}">${urgentes}/${total}</span> · Meta ≤ 5%`);

        setKPI('pag-val-rechazados', pctRechazados+'%');
        setDelta('pag-delta-rechazados', `<span style="color:${colorPct(pctRechazados,1,true)}">${rechazados}/${total}</span> · Meta ≤ 1%`);

        // Dona global
        const promedio = Math.round((pctTiempo + pctDocs + pctCal) / 3);
        const elG = document.getElementById('pag-chart-global');
        if(elG){
            if(pagChartGlobal) pagChartGlobal.destroy();
            pagChartGlobal = new Chart(elG, {
                type:'doughnut',
                data:{datasets:[{data:[promedio, Math.max(0.001,100-promedio)], backgroundColor:[promedio>=80?'#16a34a':promedio>=50?'#f59e0b':'#ef4444','#e2e8f0'], borderWidth:0}]},
                options:{cutout:'76%', plugins:{legend:{display:false}}, animation:{duration:600}}
            });
            document.getElementById('pag-global-pct').innerText = promedio+'%';
            const det = document.getElementById('pag-global-detalle');
            if(det) det.innerHTML = `<b>${total}</b> pagos registrados este mes`;
        }
    }

    // Render lista de registros
    function renderListaPag(filtro){
        const el = document.getElementById('pag-registros-lista');
        const countEl = document.getElementById('pag-registros-count');
        if(!el) return;

        let lista = [...pagRegistros];
        const q = (document.getElementById('pag-buscar')?.value||'').toLowerCase();
        const kpiFiltro = document.getElementById('pag-filtro-kpi')?.value || 'todos';

        if(q) lista = lista.filter(r=>
            (r.proveedor||'').toLowerCase().includes(q)||
            (r.areaSolicitante||'').toLowerCase().includes(q)||
            (r.responsable||'').toLowerCase().includes(q)||
            (r.metodoPago||'').toLowerCase().includes(q)||
            (r.concepto||'').toLowerCase().includes(q)
        );

        if(kpiFiltro==='atrasado') lista=lista.filter(r=>r.enTiempo==='no');
        if(kpiFiltro==='doc_incompleta') lista=lista.filter(r=>r.docCompleta==='no');
        if(kpiFiltro==='error') lista=lista.filter(r=>r.tieneError==='si');
        if(kpiFiltro==='urgente') lista=lista.filter(r=>r.esUrgente==='si');
        if(kpiFiltro==='rechazado') lista=lista.filter(r=>r.rechazado==='si');

        if(countEl) countEl.innerText = `(${lista.length} de ${pagRegistros.length})`;

        if(!lista.length){
            el.innerHTML = '<div style="text-align:center;color:#94a3b8;padding:24px;font-size:12px;">Sin registros este mes. Clic en "➕ Registrar pago" para comenzar.</div>';
            return;
        }

        el.innerHTML = `
        <div style="display:grid;grid-template-columns:0.8fr 1.5fr 1fr 0.8fr 0.6fr 0.6fr 0.6fr 0.6fr 80px;gap:6px;padding:8px 12px;background:#f8faff;border-radius:8px;margin-bottom:6px;font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:1px;">
            <span>Fecha</span><span>Proveedor</span><span>Área</span><span>Método</span><span>Tiempo</span><span>Doc</span><span>Error</span><span>Urgente</span><span></span>
        </div>
        ${lista.map(r=>{
            const chipSi = '<span style="background:#dcfce7;color:#16a34a;padding:2px 6px;border-radius:6px;font-size:9px;font-weight:700;">✓</span>';
            const chipNo = '<span style="background:#fee2e2;color:#dc2626;padding:2px 6px;border-radius:6px;font-size:9px;font-weight:700;">✗</span>';
            return `<div style="display:grid;grid-template-columns:0.8fr 1.5fr 1fr 0.8fr 0.6fr 0.6fr 0.6fr 0.6fr 80px;gap:6px;padding:9px 12px;border-bottom:1px solid rgba(59,130,246,0.06);align-items:center;font-size:12px;">
                <span style="color:#64748b;font-size:11px;">${r.fecha||'—'}</span>
                <div>
                    <div style="font-weight:700;color:#1e293b;">${r.proveedor||'—'}</div>
                    <div style="font-size:10px;color:#94a3b8;">${r.concepto||''}</div>
                </div>
                <span>${r.areaSolicitante||'—'}</span>
                <span style="font-size:11px;">${r.metodoPago||'—'}</span>
                <span>${r.enTiempo==='si'?chipSi:chipNo}</span>
                <span>${r.docCompleta==='si'?chipSi:chipNo}</span>
                <span>${r.tieneError==='si'?chipNo:chipSi}</span>
                <span>${r.esUrgente==='si'?'<span style="background:#fef9c3;color:#a16207;padding:2px 6px;border-radius:6px;font-size:9px;font-weight:700;">⚠️</span>':chipSi}</span>
                <div style="display:flex;gap:4px;justify-content:flex-end;">
                    <button onclick="editarPagoReg('${r.id}')" style="padding:3px 7px;background:#eff6ff;color:#2563eb;border:none;border-radius:6px;font-size:10px;cursor:pointer;">✏️</button>
                    <button onclick="eliminarPagoReg('${r.id}')" style="padding:3px 7px;background:#fee2e2;color:#dc2626;border:none;border-radius:6px;font-size:10px;cursor:pointer;">🗑</button>
                </div>
            </div>`;
        }).join('')}`;
    }

    window.pagBuscar = () => renderListaPag();
    window.pagFiltrar = (tipo) => {
        const sel = document.getElementById('pag-filtro-kpi');
        const map = {tiempo:'atrasado',docs:'doc_incompleta',errores:'error',urgentes:'urgente',rechazados:'rechazado',calendario:'todos',respuesta:'todos'};
        if(sel) sel.value = map[tipo]||'todos';
        renderListaPag();
    };

    // Formulario de registro individual
    window.abrirPagosRegistro = (editId) => {
        pagEditId = editId || null;
        const form = document.getElementById('pagos-inline-form');
        const content = document.getElementById('pagos-form-content');
        const titulo = document.getElementById('pagos-form-titulo');
        if(!form || !content) return;

        if(titulo) titulo.innerText = editId ? '✏️ Editar registro de pago' : '💳 Registrar pago';

        const r = editId ? pagRegistros.find(x=>x.id===editId) || {} : {};

        content.innerHTML = `
        <div style="font-size:12px;font-weight:700;color:#0e7490;margin-bottom:8px;">📋 Datos del pago</div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:14px;">
            <div><label class="rh-form-label">Fecha del pago</label><input class="rh-form-input" id="pr-fecha" type="date" value="${r.fecha||new Date().toISOString().slice(0,10)}"></div>
            <div><label class="rh-form-label">Proveedor / Beneficiario</label><input class="rh-form-input" id="pr-proveedor" type="text" value="${r.proveedor||''}" placeholder="Nombre del proveedor" list="pr-proveedores-list"></div>
            <div><label class="rh-form-label">Concepto</label><input class="rh-form-input" id="pr-concepto" type="text" value="${r.concepto||''}" placeholder="Descripción breve del pago"></div>
        </div>
        <datalist id="pr-proveedores-list">${[...new Set(pagRegistros.map(r=>r.proveedor).filter(Boolean))].map(p=>`<option value="${p}">`).join('')}</datalist>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:10px;margin-bottom:14px;">
            <div><label class="rh-form-label">Monto ($)</label><input class="rh-form-input" id="pr-monto" type="number" min="0" step="0.01" value="${r.monto||''}" placeholder="0.00"></div>
            <div><label class="rh-form-label">Método de pago</label>
                <select class="rh-form-input" id="pr-metodo">
                    <option ${r.metodoPago==='Transferencia'?'selected':''}>Transferencia</option>
                    <option ${r.metodoPago==='SPEI'?'selected':''}>SPEI</option>
                    <option ${r.metodoPago==='Cheque'?'selected':''}>Cheque</option>
                    <option ${r.metodoPago==='Efectivo'?'selected':''}>Efectivo</option>
                    <option ${r.metodoPago==='Tarjeta'?'selected':''}>Tarjeta</option>
                    <option ${r.metodoPago==='Otro'?'selected':''}>Otro</option>
                </select></div>
            <div><label class="rh-form-label">Área solicitante</label><input class="rh-form-input" id="pr-area" type="text" value="${r.areaSolicitante||''}" placeholder="Ej: Operaciones, Compras..." list="pr-areas-list"></div>
            <div><label class="rh-form-label">Tipo proveedor</label>
                <select class="rh-form-input" id="pr-tipoprov">
                    <option ${r.tipoProveedor==='Crítico'?'selected':''}>Crítico</option>
                    <option ${r.tipoProveedor==='Regular'?'selected':''}>Regular</option>
                    <option ${r.tipoProveedor==='Ocasional'?'selected':''}>Ocasional</option>
                </select></div>
        </div>
        <datalist id="pr-areas-list">${[...new Set(pagRegistros.map(r=>r.areaSolicitante).filter(Boolean))].map(a=>`<option value="${a}">`).join('')}</datalist>

        <div style="font-size:12px;font-weight:700;color:#0e7490;margin:14px 0 8px;">📊 Indicadores del pago</div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:14px;">
            <div><label class="rh-form-label">¿Se pagó en tiempo?</label>
                <select class="rh-form-input" id="pr-entiempo"><option value="si" ${r.enTiempo==='si'||!r.enTiempo?'selected':''}>✅ Sí</option><option value="no" ${r.enTiempo==='no'?'selected':''}>❌ No</option></select></div>
            <div><label class="rh-form-label">¿Doc. completa?</label>
                <select class="rh-form-input" id="pr-doccompleta"><option value="si" ${r.docCompleta==='si'||!r.docCompleta?'selected':''}>✅ Sí</option><option value="no" ${r.docCompleta==='no'?'selected':''}>❌ No</option></select></div>
            <div><label class="rh-form-label">¿Cumple calendario?</label>
                <select class="rh-form-input" id="pr-calendario"><option value="si" ${r.cumpleCalendario==='si'||!r.cumpleCalendario?'selected':''}>✅ Sí</option><option value="no" ${r.cumpleCalendario==='no'?'selected':''}>❌ No</option></select></div>
            <div><label class="rh-form-label">Hrs de respuesta</label><input class="rh-form-input" id="pr-horas" type="number" min="0" step="1" value="${r.horasRespuesta||''}" placeholder="Ej: 24"></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;">
            <div><label class="rh-form-label">¿Tiene error?</label>
                <select class="rh-form-input" id="pr-error" onchange="document.getElementById('pr-error-detalle').style.display=this.value==='si'?'block':'none'"><option value="no" ${r.tieneError!=='si'?'selected':''}>✅ No</option><option value="si" ${r.tieneError==='si'?'selected':''}>❌ Sí</option></select></div>
            <div><label class="rh-form-label">¿Es urgente?</label>
                <select class="rh-form-input" id="pr-urgente" onchange="document.getElementById('pr-urgente-detalle').style.display=this.value==='si'?'block':'none'"><option value="no" ${r.esUrgente!=='si'?'selected':''}>✅ No</option><option value="si" ${r.esUrgente==='si'?'selected':''}>🚨 Sí</option></select></div>
            <div><label class="rh-form-label">¿Fue rechazado?</label>
                <select class="rh-form-input" id="pr-rechazado" onchange="document.getElementById('pr-rechazo-detalle').style.display=this.value==='si'?'block':'none'"><option value="no" ${r.rechazado!=='si'?'selected':''}>✅ No</option><option value="si" ${r.rechazado==='si'?'selected':''}>🔙 Sí</option></select></div>
        </div>

        <!-- Detalles condicionales -->
        <div id="pr-error-detalle" style="display:${r.tieneError==='si'?'block':'none'};background:#fff5f5;border:1px solid #fecaca;border-radius:10px;padding:12px;margin-bottom:12px;">
            <div style="font-size:11px;font-weight:700;color:#dc2626;margin-bottom:8px;">❌ Detalle del error</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div><label class="rh-form-label">Tipo de error</label>
                    <select class="rh-form-input" id="pr-tipoerror"><option ${r.tipoError==='Monto incorrecto'?'selected':''}>Monto incorrecto</option><option ${r.tipoError==='Duplicado'?'selected':''}>Duplicado</option><option ${r.tipoError==='Datos bancarios'?'selected':''}>Datos bancarios</option><option ${r.tipoError==='Razón social'?'selected':''}>Razón social</option><option ${r.tipoError==='Otro'?'selected':''}>Otro</option></select></div>
                <div><label class="rh-form-label">Etapa del error</label>
                    <select class="rh-form-input" id="pr-etapaerror"><option ${r.etapaError==='Captura'?'selected':''}>Captura</option><option ${r.etapaError==='Autorización'?'selected':''}>Autorización</option><option ${r.etapaError==='Ejecución'?'selected':''}>Ejecución</option></select></div>
                <div><label class="rh-form-label">Responsable del error</label><input class="rh-form-input" id="pr-resperror" type="text" value="${r.responsableError||''}" placeholder="Quién cometió el error"></div>
                <div><label class="rh-form-label">Impacto económico ($)</label><input class="rh-form-input" id="pr-impacto" type="number" min="0" step="0.01" value="${r.impactoEconomico||''}" placeholder="0.00"></div>
            </div>
        </div>

        <div id="pr-urgente-detalle" style="display:${r.esUrgente==='si'?'block':'none'};background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px;margin-bottom:12px;">
            <div style="font-size:11px;font-weight:700;color:#a16207;margin-bottom:8px;">🚨 Detalle de urgencia</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div><label class="rh-form-label">Motivo de urgencia</label>
                    <select class="rh-form-input" id="pr-motivourg"><option ${r.motivoUrgencia==='Falta de planeación'?'selected':''}>Falta de planeación</option><option ${r.motivoUrgencia==='Emergencia real'?'selected':''}>Emergencia real</option><option ${r.motivoUrgencia==='Presión externa'?'selected':''}>Presión externa</option><option ${r.motivoUrgencia==='Otro'?'selected':''}>Otro</option></select></div>
                <div><label class="rh-form-label">¿Realmente era urgente?</label>
                    <select class="rh-form-input" id="pr-realurg"><option value="si" ${r.realmenteUrgente!=='no'?'selected':''}>Sí</option><option value="no" ${r.realmenteUrgente==='no'?'selected':''}>No — auditar</option></select></div>
            </div>
        </div>

        <div id="pr-rechazo-detalle" style="display:${r.rechazado==='si'?'block':'none'};background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:12px;margin-bottom:12px;">
            <div style="font-size:11px;font-weight:700;color:#dc2626;margin-bottom:8px;">🔙 Detalle del rechazo</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
                <div><label class="rh-form-label">Motivo de rechazo</label>
                    <select class="rh-form-input" id="pr-motivorechazo"><option ${r.motivoRechazo==='Bancario'?'selected':''}>Bancario</option><option ${r.motivoRechazo==='Fiscal'?'selected':''}>Fiscal</option><option ${r.motivoRechazo==='Interno'?'selected':''}>Interno</option><option ${r.motivoRechazo==='Error datos'?'selected':''}>Error datos</option></select></div>
                <div><label class="rh-form-label">Banco / plataforma</label><input class="rh-form-input" id="pr-bancorechazo" type="text" value="${r.bancoRechazo||''}" placeholder="Ej: BBVA, Banorte..."></div>
            </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
            <div><label class="rh-form-label">Fecha programada original</label><input class="rh-form-input" id="pr-fechaprog" type="date" value="${r.fechaProgramada||''}"></div>
            <div><label class="rh-form-label">Motivo de atraso (si aplica)</label>
                <select class="rh-form-input" id="pr-motivoatraso"><option value="" ${!r.motivoAtraso?'selected':''}>No aplica</option><option ${r.motivoAtraso==='Falta de autorización'?'selected':''}>Falta de autorización</option><option ${r.motivoAtraso==='Error en captura'?'selected':''}>Error en captura</option><option ${r.motivoAtraso==='Falta de liquidez'?'selected':''}>Falta de liquidez</option><option ${r.motivoAtraso==='Doc. incompleta'?'selected':''}>Doc. incompleta</option><option ${r.motivoAtraso==='Otro'?'selected':''}>Otro</option></select></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px;">
            <div><label class="rh-form-label">Responsable del pago</label><input class="rh-form-input" id="pr-responsable" type="text" value="${r.responsable||''}" placeholder="Quién ejecutó el pago"></div>
            <div><label class="rh-form-label">Doc. faltante (si aplica)</label><input class="rh-form-input" id="pr-docfaltante" type="text" value="${r.docFaltante||''}" placeholder="Ej: Factura, OC, contrato..."></div>
        </div>
        <label class="rh-form-label" style="margin-top:10px;">Notas / observaciones</label>
        <input class="rh-form-input" id="pr-notas" type="text" value="${r.notas||''}" placeholder="Información adicional...">`;

        form.style.display = 'block';
        form.scrollIntoView({behavior:'smooth', block:'start'});
    };

    window.cerrarPagosInline = () => {
        const form = document.getElementById('pagos-inline-form');
        if(form) form.style.display = 'none';
        pagEditId = null;
    };

    window.editarPagoReg = (id) => { abrirPagosRegistro(id); };

    window.eliminarPagoReg = async (id) => {
        if(!confirm('¿Eliminar este registro de pago?')) return;
        try {
            const { db, fs } = await getFirebasePag();
            await fs.deleteDoc(fs.doc(db,'pagos_registros',id));
            if(window.mostrarPush) window.mostrarPush('🗑 Eliminado','','💳');
            cargarRegistrosPag();
        } catch(e){ alert('Error: '+e.message); }
    };

    // Guardar registro individual
    window.guardarPagoRegistro = async () => {
        const getVal = id => { const el=document.getElementById(id); return el?el.value.trim():''; };
        const getNum = id => { const v=getVal(id); return v?Number(v):undefined; };

        if(!getVal('pr-proveedor')){ alert('Escribe el nombre del proveedor'); return; }

        const btn = document.querySelector('#pagos-inline-form button');
        if(btn){ btn.textContent='💾 Guardando...'; btn.disabled=true; }

        const mesKey = pagKey();
        const docData = {
            mesKey,
            fecha: getVal('pr-fecha') || new Date().toISOString().slice(0,10),
            proveedor: getVal('pr-proveedor'),
            concepto: getVal('pr-concepto'),
            monto: getNum('pr-monto'),
            metodoPago: getVal('pr-metodo'),
            areaSolicitante: getVal('pr-area'),
            tipoProveedor: getVal('pr-tipoprov'),
            enTiempo: getVal('pr-entiempo'),
            docCompleta: getVal('pr-doccompleta'),
            cumpleCalendario: getVal('pr-calendario'),
            horasRespuesta: getNum('pr-horas'),
            tieneError: getVal('pr-error'),
            esUrgente: getVal('pr-urgente'),
            rechazado: getVal('pr-rechazado'),
            fechaProgramada: getVal('pr-fechaprog'),
            motivoAtraso: getVal('pr-motivoatraso'),
            responsable: getVal('pr-responsable'),
            docFaltante: getVal('pr-docfaltante'),
            notas: getVal('pr-notas'),
            // Detalles condicionales
            tipoError: getVal('pr-tipoerror'),
            etapaError: getVal('pr-etapaerror'),
            responsableError: getVal('pr-resperror'),
            impactoEconomico: getNum('pr-impacto'),
            motivoUrgencia: getVal('pr-motivourg'),
            realmenteUrgente: getVal('pr-realurg'),
            motivoRechazo: getVal('pr-motivorechazo'),
            bancoRechazo: getVal('pr-bancorechazo'),
            actualizadoEn: new Date().toISOString()
        };

        Object.keys(docData).forEach(k=>{ if(docData[k]===undefined||docData[k]==='') delete docData[k]; });

        try {
            const { db, fs, auth } = await getFirebasePag();
            docData.creadoPor = auth.currentUser?.email || '';
            if(pagEditId){
                await fs.updateDoc(fs.doc(db,'pagos_registros',pagEditId), docData);
                console.log('[PAG v2] ✅ Actualizado:', pagEditId);
            } else {
                const ref = await fs.addDoc(fs.collection(db,'pagos_registros'), docData);
                console.log('[PAG v2] ✅ Creado:', ref.id);
            }
            cerrarPagosInline();
            if(window.mostrarPush) window.mostrarPush('✅ Pago registrado', docData.proveedor, '💳');
            cargarRegistrosPag();
        } catch(e){
            console.error('[PAG v2 ERROR]', e);
            alert('Error: '+e.message);
        } finally {
            if(btn){ btn.textContent='💾 GUARDAR REGISTRO'; btn.disabled=false; }
        }
    };

    // Hook
    const CHECK_PAG = setInterval(()=>{
        if(typeof window.verArea !== 'function') return;
        clearInterval(CHECK_PAG);
        const _orig = window.verArea;
        window.verArea = function(area, btn){
            _orig(area, btn);
            const dash = document.getElementById('pagos-dashboard');
            if(!dash) return;
            if(area === 'Pagos'){
                dash.style.display = 'block';
                actualizarLabelPag();
                cargarRegistrosPag();
            } else {
                dash.style.display = 'none';
            }
        };
    }, 200);

    console.log('[PAGOS v2] ✅ Módulo cargado');

// ══════════════════════════════════════════════════════════════════════
// CUENTAS POR PAGAR — puente Compras → Pagos.
// Compras informa (folio, proveedor, monto) al generar la OC o marcarla
// recibida; Pagos es dueño de estatusPago/fechaPago. No toca index.html:
// el panel se inyecta como hermano de #pagos-dashboard la primera vez que
// se entra a Pagos. `aspelFolio` queda listo para que, el día que exista
// el API de Aspel, solo haya que llenarlo automático en vez de a mano.
// ══════════════════════════════════════════════════════════════════════
(function(){
'use strict';
let _cxpDatos = [];

async function _cxpGetDB(){
  const appMod = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
  const fsMod  = await (window.tcFSPuente ? window.tcFSPuente() : import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js'));
  const app = appMod.getApps()[0];
  return { db:fsMod.getFirestore(app), fs:fsMod };
}

function _cxpAsegurarPanel(){
  let panel = document.getElementById('pagos-cxp');
  if(panel) return panel;
  const dash = document.getElementById('pagos-dashboard');
  if(!dash || !dash.parentNode) return null;
  panel = document.createElement('div');
  panel.id = 'pagos-cxp';
  panel.style.cssText = 'display:none;margin-top:20px';
  panel.innerHTML = `
    <div style="background:#fff;border-radius:14px;padding:18px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
        <h3 style="margin:0;font-size:15px;color:#0A1628">Cuentas por pagar (Compras)</h3>
        <button onclick="window.__cxpRecargar()" style="padding:6px 12px;border:1px solid #E2E8F0;border-radius:8px;background:#fff;font-size:11.5px;font-weight:700;cursor:pointer">↻ Actualizar</button>
      </div>
      <p id="pagos-cxp-resumen" style="font-size:11.5px;color:#5C7089;margin:4px 0 12px"></p>
      <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead><tr style="background:#0A1628;color:#fff;text-align:left">
          <th style="padding:7px 8px">Folio OC</th><th style="padding:7px 8px">Empresa</th><th style="padding:7px 8px">Proveedor</th>
          <th style="padding:7px 8px">Monto</th><th style="padding:7px 8px">Estatus pago</th><th style="padding:7px 8px">Fecha pago</th>
          <th style="padding:7px 8px">Folio Aspel</th><th style="padding:7px 8px"></th>
        </tr></thead>
        <tbody id="pagos-cxp-tbody"></tbody>
      </table></div>
    </div>`;
  dash.parentNode.insertBefore(panel, dash.nextSibling);
  return panel;
}

function _cxpEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

async function _cxpCargar(){
  const panel = _cxpAsegurarPanel();
  if(!panel) return;
  const tbody = document.getElementById('pagos-cxp-tbody');
  tbody.innerHTML = '<tr><td colspan="8" style="padding:14px;text-align:center;color:#94a3b8">Cargando…</td></tr>';
  try{
    const { db, fs } = await _cxpGetDB();
    const snap = await fs.getDocs(fs.query(fs.collection(db,'pagos_cuentas_por_pagar'), fs.orderBy('creadaEn','desc')));
    _cxpDatos = snap.docs.map(d=>({id:d.id, ...d.data()}));
    _cxpRender();
  }catch(e){
    tbody.innerHTML = '<tr><td colspan="8" style="padding:14px;color:#B91C1C">Error: '+_cxpEsc(e.message)+'</td></tr>';
  }
}

function _cxpRender(){
  const tbody = document.getElementById('pagos-cxp-tbody'); if(!tbody) return;
  const pendientes = _cxpDatos.filter(d=>d.estatusPago!=='pagado');
  const totalPendiente = pendientes.reduce((s,d)=>s+(Number(d.monto)||0),0);
  document.getElementById('pagos-cxp-resumen').textContent =
    _cxpDatos.length+' cuentas · '+pendientes.length+' pendientes · $'+totalPendiente.toLocaleString('es-MX')+' por pagar';
  tbody.innerHTML = _cxpDatos.map(d=>{
    const rowId = 'cxp-'+d.id;
    return `<tr id="${rowId}" style="border-bottom:1px solid #F1F5F9">
      <td style="padding:6px 8px;font-weight:700">${_cxpEsc(d.ocFolio||d.folio||'—')}</td>
      <td style="padding:6px 8px">${_cxpEsc(d.empresa||'—')}</td>
      <td style="padding:6px 8px">${_cxpEsc(d.proveedor||'—')}</td>
      <td style="padding:6px 8px"><input class="cxp-monto" type="number" step="0.01" min="0" title="Monto a pagar (puedes corregirlo)" value="${d.monto!=null?Number(d.monto):''}" style="padding:4px 6px;border:1px solid #E2E8F0;border-radius:6px;font-size:11.5px;width:100px"></td>
      <td style="padding:6px 8px"><select class="cxp-estatus" style="padding:4px 6px;border:1px solid #E2E8F0;border-radius:6px;font-size:11.5px">
        ${['pendiente','programado','pagado'].map(e=>`<option value="${e}" ${d.estatusPago===e?'selected':''}>${e}</option>`).join('')}
      </select></td>
      <td style="padding:6px 8px"><input class="cxp-fecha" type="date" value="${d.fechaPago?String(d.fechaPago).slice(0,10):''}" style="padding:4px 6px;border:1px solid #E2E8F0;border-radius:6px;font-size:11.5px"></td>
      <td style="padding:6px 8px"><input class="cxp-aspel" type="text" placeholder="Se llenará solo con Aspel" value="${_cxpEsc(d.aspelFolio||'')}" style="padding:4px 6px;border:1px solid #E2E8F0;border-radius:6px;font-size:11.5px;width:110px"></td>
      <td style="padding:6px 8px"><button onclick="window.__cxpGuardar('${d.id}')" style="padding:5px 10px;background:#0A1628;color:#fff;border:none;border-radius:7px;font-size:11px;font-weight:700;cursor:pointer">Guardar</button></td>
    </tr>`;
  }).join('') || '<tr><td colspan="8" style="padding:14px;text-align:center;color:#94a3b8">Sin cuentas por pagar todavía — se llenan solas cuando Compras genera una orden.</td></tr>';
}

window.__cxpRecargar = _cxpCargar;

window.__cxpGuardar = async function(id){
  const tr = document.getElementById('cxp-'+id); if(!tr) return;
  const estatusPago = tr.querySelector('.cxp-estatus').value;
  const fechaPago = tr.querySelector('.cxp-fecha').value || null;
  const aspelFolio = tr.querySelector('.cxp-aspel').value.trim() || null;
  const montoTxt = tr.querySelector('.cxp-monto').value.trim();
  const monto = montoTxt==='' ? null : Number(montoTxt);
  const btn = tr.querySelector('button');
  const original = btn.textContent;
  btn.disabled = true; btn.textContent = 'Guardando…';
  try{
    const { db, fs } = await _cxpGetDB();
    await fs.updateDoc(fs.doc(db,'pagos_cuentas_por_pagar',id), {estatusPago, fechaPago, aspelFolio, monto, actualizadaEn:new Date().toISOString()});
    btn.textContent = '✓ Guardado'; btn.style.background = '#15803d';
    setTimeout(()=>{ btn.textContent = original; btn.style.background=''; btn.disabled=false; }, 1800);
  }catch(e){
    btn.textContent = 'Error'; btn.style.background = '#b91c1c';
    setTimeout(()=>{ btn.textContent = original; btn.style.background=''; btn.disabled=false; }, 2200);
  }
};

const CHECK_CXP = setInterval(()=>{
  if(typeof window.verArea !== 'function') return;
  clearInterval(CHECK_CXP);
  const _orig2 = window.verArea;
  window.verArea = function(area, btn){
    _orig2(area, btn);
    const panel = _cxpAsegurarPanel();
    if(!panel) return;
    if(area === 'Pagos'){ panel.style.display = 'block'; _cxpCargar(); }
    else { panel.style.display = 'none'; }
  };
}, 200);

console.log('[PAGOS · Cuentas por pagar] ✅ listo (preparado para Aspel: campo aspelFolio)');
})();

// SECCIÓN FLOTILLA — Bandeja de pagos pendientes de vehículos
// Lee flotilla_solicitudes donde estatus = 'Pagos'
// Escribe comprobante, monto, factura de vuelta al mismo doc
// Visible para: pagos@, p.pinedo@, c.acosta@, admins
(function(){
'use strict';

async function _getDB(){
  const appMod = await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js');
  const fsMod  = await (window.tcFSPuente ? window.tcFSPuente() : import('https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js'));
  const authMod= await import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js');
  const app = appMod.getApps()[0];
  // Las solicitudes vehiculares (flotilla_solicitudes, sus adjuntos y flotilla_notificaciones)
  // viven en Supabase desde oct-2026: mismo adaptador que usa flotilla.js. Sin él, Pagos
  // leía la copia vieja de Firestore y no veía las solicitudes nuevas.
  if(!window.tcFlSbShim) throw new Error('No cargó flotilla-supabase.js; recarga la página.');
  const fs = window.tcFlSbShim(fsMod,{SOLS:'flotilla_solicitudes'});
  return { db:fsMod.getFirestore(app), fs:fs, auth:authMod.getAuth(app) };
}

async function _esUsuarioPagos(email){
  if(!email) return false;
  // Rol centralizado en usuarios/{uid}.roles.pagos — ver roles-modulos.js
  // (antes: arreglos EMAILS_PAGOS/ADMINS sueltos en este archivo, quitados sep-2026)
  return await window.tcEsAdminModulo('pagos');
}

// Estado local
let _flSolsPago   = [];   // solicitudes con estatus Pagos
let _flFiltroStat = '';   // '' | 'vencida' | 'hoy' | 'proxima'
let _comentModal  = null; // id de sol abierta en modal comentarios

//  Render principal de la bandeja 
// 29-oct-2026: el recuadro viejo ya no se dibuja; el tablero nuevo de Pagos (pestaña Flotilla) usa estos datos
// y estos mismos botones (_pflRegistrarPago, _pflComentarios, _pflVerSol).
// 31-oct-2026: Flotilla ya no usa el estado "Pagos". Cuando Flotilla programa un pago, lo guarda en la
// solicitud (pagoProgramado) y la deja en "Servicio". Por pagar = tiene pago programado, sin pago registrado
// y no está rechazada/cancelada. Se lee de la vista ligera flotilla_pagos_v (sin fotos ni comprobantes).
window.__pflPagados = [];
window.__pflCargarDatos = async function(){
  const { auth } = await _getDB();
  const yo = auth.currentUser?.email || '';
  if(!(await _esUsuarioPagos(yo))) return null;
  const c = window.tcSupabase || await import('https://esm.sh/@supabase/supabase-js@2').then(m=>m.createClient('https://vlbyjoqessxcmkejcujp.supabase.co','sb_publishable_18A7j06AwZqdw3gmqUDJHQ_Twu0t2a8'));
  const r = await c.from('flotilla_pagos_v').select('*').order('actualizado_en',{ascending:false}).limit(300);
  if(r.error) throw r.error;
  const aSol = v => ({ id:v.id, folio:v.folio, vehiculoEco:v.eco, estatus:v.estado, tipo:v.tipo || (v.pago&&v.pago.tipo) || '', vehiculo:v.vehiculo||'', descripcion:v.descripcion||'',
    creadoPor:v.creado_por, creadoPorNombre:v.creado_por_nombre, pagoProgramado:v.pago||null, fechaPagoProgramada:(v.pago&&v.pago.fechaEsperada)||'',
    cotizacion:{ monto:Number((v.pago&&v.pago.monto)||v.cotizacion_monto||0), taller:(v.pago&&v.pago.proveedor)||v.cotizacion_taller||'' },
    montoPagado:v.monto_pagado?Number(v.monto_pagado):null, fechaPagoReal:v.fecha_pago||'', facturaNum:v.factura_num||'', metodoPago:v.metodo_pago||'', pagadoPor:v.pagado_por||'', pagadoEn:v.pagado_en||'',
    comprobantePago:v.tiene_comprobante?'(guardado)':'', liberadoEn:v.liberado_en||'', comentariosPagos:new Array(v.n_comentarios||0) });
  const todas = (r.data||[]).map(aSol);
  const pagada = x => x.montoPagado!=null || !!x.fechaPagoReal || !!x.comprobantePago;
  _flSolsPago = todas.filter(x=>!pagada(x) && !['Rechazada','Cancelada'].includes(x.estatus)).sort((a,b)=>(a.fechaPagoProgramada||'').localeCompare(b.fechaPagoProgramada||''));
  const hace45 = new Date(Date.now()-45*864e5).toISOString().slice(0,10);
  window.__pflPagados = todas.filter(x=>pagada(x) && String(x.fechaPagoReal||x.pagadoEn||'').slice(0,10)>=hace45);
  return _flSolsPago;
};
window.__pflSemaforo = function(s){ return _semaforo(s); };
async function renderBandejaFlotilla(){
  const cont = document.getElementById('pfl-bandeja');
  if(!cont){ if(window.__vp2FlRefrescar) window.__vp2FlRefrescar(); return; }

  cont.innerHTML = '<div style="text-align:center;padding:30px;color:#94A3B8;font-size:13px">Cargando solicitudes...</div>';

  try {
    const { db, fs, auth } = await _getDB();
    const yo = auth.currentUser?.email || '';
    if(!(await _esUsuarioPagos(yo))){
      cont.innerHTML = '<div style="text-align:center;padding:24px;color:#EF4444;font-size:13px;font-weight:700">Sin permisos para ver esta sección.</div>';
      return;
    }

    const snap = await fs.getDocs(fs.query(
      fs.collection(db, 'flotilla_solicitudes'),
      fs.where('estatus', '==', 'Pagos')
    ));
    _flSolsPago = snap.docs.map(d=>({id:d.id,...d.data()}))
      .sort((a,b)=>(a.fechaPagoProgramada||'').localeCompare(b.fechaPagoProgramada||''));

    _renderTarjetasFl(yo);
  } catch(e){
    cont.innerHTML = '<div style="color:#EF4444;padding:16px;font-size:12px">Error: '+e.message+'</div>';
  }
}

function _semaforo(sol){
  const f = sol.fechaPagoProgramada;
  if(!f) return { color:'#94A3B8', bg:'#F1F5F9', label:'Sin fecha', tipo:'' };
  const hoy = new Date(); hoy.setHours(0,0,0,0);
  const lim = new Date(f+'T00:00:00');
  const diff = Math.floor((lim-hoy)/(1000*60*60*24));
  if(diff < 0)  return { color:'#B91C1C', bg:'#FEE2E2', label:'VENCIDA '+(Math.abs(diff))+'d', tipo:'vencida' };
  if(diff === 0)return { color:'#D97706', bg:'#FEF3C7', label:'HOY', tipo:'hoy' };
  if(diff <= 3) return { color:'#D97706', bg:'#FEF9C3', label:'En '+diff+'d', tipo:'proxima' };
  return { color:'#15803D', bg:'#DCFCE7', label:'En '+diff+'d', tipo:'' };
}

function _renderTarjetasFl(yo){
  const cont = document.getElementById('pfl-bandeja');
  if(!cont) return;

  const hoy = new Date(); hoy.setHours(0,0,0,0);
  const vencidas = _flSolsPago.filter(s=>{ const f=s.fechaPagoProgramada; return f && new Date(f+'T00:00:00')<hoy; }).length;
  const deHoy    = _flSolsPago.filter(s=>{ const f=s.fechaPagoProgramada; if(!f) return false; const d=new Date(f+'T00:00:00'); return d.getTime()===hoy.getTime(); }).length;

  let lista = _flSolsPago;
  if(_flFiltroStat) lista = _flSolsPago.filter(s=>_semaforo(s).tipo===_flFiltroStat);

  cont.innerHTML =
    // KPI rápidos
    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:16px">'+
      '<div style="background:#FEE2E2;border-radius:10px;padding:12px;text-align:center;cursor:pointer" onclick="window._pflFiltro(\'vencida\')">'+
        '<div style="font-size:22px;font-weight:900;color:#B91C1C">'+vencidas+'</div>'+
        '<div style="font-size:9px;font-weight:800;color:#B91C1C">VENCIDAS</div>'+
      '</div>'+
      '<div style="background:#FEF3C7;border-radius:10px;padding:12px;text-align:center;cursor:pointer" onclick="window._pflFiltro(\'hoy\')">'+
        '<div style="font-size:22px;font-weight:900;color:#D97706">'+deHoy+'</div>'+
        '<div style="font-size:9px;font-weight:800;color:#D97706">PAGAR HOY</div>'+
      '</div>'+
      '<div style="background:#DBEAFE;border-radius:10px;padding:12px;text-align:center;cursor:pointer" onclick="window._pflFiltro(\'\')">'+
        '<div style="font-size:22px;font-weight:900;color:#1E40AF">'+_flSolsPago.length+'</div>'+
        '<div style="font-size:9px;font-weight:800;color:#1E40AF">TOTAL PEND.</div>'+
      '</div>'+
    '</div>'+

    // Filtro activo
    (_flFiltroStat?'<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px"><span style="font-size:11px;font-weight:700;color:#7C3AED;background:#EDE9FE;padding:4px 10px;border-radius:8px">Filtro: '+_flFiltroStat+'</span><button onclick="window._pflFiltro(\'\')" style="padding:4px 8px;background:none;border:1.5px solid #E2E8F0;border-radius:6px;font-size:10px;cursor:pointer;font-weight:700">✕ Quitar</button></div>':'')+

    // Tarjetas
    (!lista.length?
      '<div style="text-align:center;padding:40px 20px;color:#94A3B8">'+
        '<div style="font-size:32px;margin-bottom:10px">✅</div>'+
        '<div style="font-size:14px;font-weight:700">Sin pagos pendientes</div>'+
        '<div style="font-size:11px;margin-top:4px">No hay solicitudes de Flotilla en estatus Pagos</div>'+
      '</div>'
    :
      lista.map(function(s){
        const sem = _semaforo(s);
        const comts = (s.comentariosPagos||[]);
        const ultComt = comts.slice(-1)[0];
        const monto = s.cotizacion?.monto || s.monto || s.montoAutorizado || '';
        const taller = s.cotizacion?.taller || s.tallerNombre || s.taller || '—';
        const factura = s.facturaNum || '';
        const comprobante = s.comprobantePago || '';
        return '<div style="border:1.5px solid '+sem.color+';border-radius:14px;padding:16px;margin-bottom:12px;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.04)">'+
          // Header
          '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:10px">'+
            '<div style="flex:1">'+
              '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px">'+
                '<span style="font-size:13px;font-weight:900;color:#0A1628">'+(s.tipo||'Servicio')+'</span>'+
                '<span style="background:#EFF6FF;color:#1D4ED8;font-size:10px;font-weight:800;padding:2px 8px;border-radius:8px">ECO '+(s.vehiculoEco||'—')+'</span>'+
                '<span style="background:'+sem.bg+';color:'+sem.color+';font-size:9px;font-weight:900;padding:2px 8px;border-radius:8px">'+sem.label+'</span>'+
              '</div>'+
              '<div style="font-size:11px;color:#64748B">'+
                (s.vehiculo||s.unidad||'—')+' · Solicitado por: <b>'+(s.creadoPorNombre||s.creadoPor||'—')+'</b>'+
              '</div>'+
            '</div>'+
            (monto?'<div style="text-align:right;flex-shrink:0"><div style="font-size:18px;font-weight:900;color:#065F46">$'+Number(monto).toLocaleString('es-MX')+'</div><div style="font-size:9px;color:#94A3B8">MONTO AUTORIZADO</div></div>':'')+
          '</div>'+

          // Datos del taller
          '<div style="background:#F8FAFD;border-radius:9px;padding:10px 12px;margin-bottom:10px;border:1px solid #E8EDF5">'+
            '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">'+
              '<div><div style="font-size:8.5px;font-weight:800;text-transform:uppercase;color:#94A3B8;margin-bottom:2px">Taller / Proveedor</div><div style="font-size:12px;font-weight:700;color:#0A1628">'+taller+'</div></div>'+
              '<div><div style="font-size:8.5px;font-weight:800;text-transform:uppercase;color:#94A3B8;margin-bottom:2px">Fecha programada</div><div style="font-size:12px;font-weight:700;color:'+(s.fechaPagoProgramada?sem.color:'#94A3B8')+'">'+(s.fechaPagoProgramada||'No definida')+'</div></div>'+
              '<div><div style="font-size:8.5px;font-weight:800;text-transform:uppercase;color:#94A3B8;margin-bottom:2px">Factura</div><div style="font-size:12px;font-weight:700;color:#0A1628">'+(factura||'Pendiente')+'</div></div>'+
            '</div>'+
          '</div>'+

          // Estado del comprobante
          (comprobante?
            '<div style="background:#D1FAE5;border-radius:9px;padding:8px 12px;margin-bottom:10px;display:flex;align-items:center;gap:8px">'+
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#065F46" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>'+
              '<span style="font-size:11px;font-weight:700;color:#065F46">Comprobante subido</span>'+
              '<a href="'+comprobante+'" target="_blank" style="font-size:10px;color:#2563EB;font-weight:700;margin-left:auto">Ver →</a>'+
            '</div>'
          :
            '<div style="background:#FEF3C7;border-radius:9px;padding:8px 12px;margin-bottom:10px;display:flex;align-items:center;gap:8px">'+
              '<span style="font-size:11px;color:#92400E;font-weight:700">⏳ Comprobante pendiente</span>'+
            '</div>'
          )+

          // Últimos comentarios
          (ultComt?
            '<div style="background:#F5F3FF;border-radius:8px;padding:8px 10px;margin-bottom:10px;border:1px solid #EDE9FE">'+
              '<div style="font-size:9px;font-weight:800;color:#7C3AED;margin-bottom:3px">ÚLTIMO COMENTARIO</div>'+
              '<div style="font-size:11px;color:#0A1628">"'+ultComt.texto+'"</div>'+
              '<div style="font-size:9px;color:#94A3B8;margin-top:2px">'+ultComt.autor+' · '+(ultComt.fecha?ultComt.fecha.slice(0,10):'')+'</div>'+
            '</div>'
          :'')+

          // Botones de acción
          '<div style="display:flex;gap:7px;flex-wrap:wrap">'+
            '<button onclick="window._pflRegistrarPago(\''+s.id+'\')" style="flex:1;min-width:120px;padding:9px 12px;background:linear-gradient(135deg,#0891b2,#0e7490);color:#fff;border:none;border-radius:9px;font-family:inherit;font-size:12px;font-weight:800;cursor:pointer">'+
              (comprobante?'✏️ Actualizar pago':'💳 Registrar pago')+
            '</button>'+
            '<button onclick="window._pflComentarios(\''+s.id+'\')" style="padding:9px 12px;background:#F5F3FF;border:1.5px solid #DDD6FE;border-radius:9px;font-family:inherit;font-size:12px;font-weight:700;color:#7C3AED;cursor:pointer;position:relative">'+
              '💬 Comentarios'+(comts.length?' <span style="background:#7C3AED;color:#fff;font-size:9px;font-weight:800;padding:1px 6px;border-radius:8px;margin-left:3px">'+comts.length+'</span>':'')+
            '</button>'+
            '<button onclick="window._pflVerSol(\''+s.id+'\')" style="padding:9px 12px;background:#F8FAFD;border:1.5px solid #E2E8F0;border-radius:9px;font-family:inherit;font-size:11px;font-weight:700;color:#475569;cursor:pointer">Ver solicitud</button>'+
          '</div>'+
        '</div>';
      }).join('')
    );
}

// Filtro rápido
window._pflFiltro = function(tipo){
  _flFiltroStat = tipo;
  const yo = typeof auth !== 'undefined' ? (auth.currentUser?.email||'') : '';
  _renderTarjetasFl(yo);
};

// ── Modal registrar/actualizar pago ──
window._pflRegistrarPago = function(solId){
  const s = _flSolsPago.find(x=>x.id===solId);
  if(!s) return;
  const monto = s.cotizacion?.monto || s.monto || s.montoAutorizado || '';

  const ov = document.createElement('div');
  ov.className = 'fl-ov';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:4000;display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML =
    '<div style="background:#fff;border-radius:16px;max-width:500px;width:100%;max-height:90vh;overflow-y:auto;box-shadow:0 24px 60px rgba(0,0,0,.2)">'+
      '<div style="padding:20px 22px 16px;border-bottom:1.5px solid #F1F5F9;display:flex;align-items:center;justify-content:space-between">'+
        '<div>'+
          '<div style="font-size:16px;font-weight:900;color:#0A1628">Registrar pago</div>'+
          '<div style="font-size:11px;color:#64748B;margin-top:2px">ECO '+(s.vehiculoEco||'—')+' · '+(s.tipo||'—')+'</div>'+
        '</div>'+
        '<button onclick="this.closest(\'.fl-ov\').remove()" style="background:none;border:none;font-size:20px;cursor:pointer;color:#94A3B8">✕</button>'+
      '</div>'+
      '<div style="padding:20px 22px;display:flex;flex-direction:column;gap:12px">'+

        // Monto
        '<div>'+
          '<label style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#64748B;display:block;margin-bottom:5px">Monto pagado *</label>'+
          '<input id="pfl-monto" type="number" placeholder="0.00" value="'+(monto||'')+'" style="width:100%;padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:9px;font-family:inherit;font-size:13px;font-weight:700;box-sizing:border-box">'+
        '</div>'+

        // Número de factura
        '<div>'+
          '<label style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#64748B;display:block;margin-bottom:5px">Número de factura / referencia</label>'+
          '<input id="pfl-factura" placeholder="Ej: F-2026-00142" value="'+(s.facturaNum||'')+'" style="width:100%;padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:9px;font-family:inherit;font-size:13px;box-sizing:border-box">'+
        '</div>'+

        // Fecha real de pago
        '<div>'+
          '<label style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#64748B;display:block;margin-bottom:5px">Fecha de pago *</label>'+
          '<input id="pfl-fecha" type="date" value="'+(s.fechaPagoReal||new Date().toISOString().slice(0,10))+'" style="width:100%;padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:9px;font-family:inherit;font-size:13px;box-sizing:border-box">'+
        '</div>'+

        // Método de pago
        '<div>'+
          '<label style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#64748B;display:block;margin-bottom:5px">Método de pago</label>'+
          '<select id="pfl-metodo" style="width:100%;padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:9px;font-family:inherit;font-size:13px;box-sizing:border-box">'+
            '<option value="Transferencia">Transferencia bancaria</option>'+
            '<option value="Cheque">Cheque</option>'+
            '<option value="Efectivo">Efectivo</option>'+
            '<option value="Tarjeta">Tarjeta corporativa</option>'+
            '<option value="SPEI">SPEI</option>'+
          '</select>'+
        '</div>'+

        // Comprobante
        '<div>'+
          '<label style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#64748B;display:block;margin-bottom:5px">Comprobante (PDF o imagen) *</label>'+
          '<label style="display:flex;align-items:center;gap:8px;padding:11px 14px;background:#F8FAFD;border:2px dashed #CBD5E1;border-radius:9px;cursor:pointer;transition:.15s" onmouseover="this.style.borderColor=\'#0891b2\'" onmouseout="this.style.borderColor=\'#CBD5E1\'">'+
            '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0891b2" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>'+
            '<span id="pfl-file-label" style="font-size:12px;font-weight:700;color:#475569">'+(s.comprobantePago?'Comprobante ya subido — clic para reemplazar':'Seleccionar archivo (PDF, JPG, PNG)')+'</span>'+
            '<input type="file" id="pfl-file" accept="image/*,.pdf" style="display:none" onchange="window._pflPreviewFile(this)">'+
          '</label>'+
          '<div id="pfl-file-preview" style="margin-top:6px"></div>'+
        '</div>'+

        // Notas
        '<div>'+
          '<label style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#64748B;display:block;margin-bottom:5px">Notas adicionales</label>'+
          '<textarea id="pfl-notas" rows="2" placeholder="Observaciones, número de transferencia, banco..." style="width:100%;padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:9px;font-family:inherit;font-size:12px;resize:vertical;box-sizing:border-box">'+(s.notasPago||'')+'</textarea>'+
        '</div>'+
        '<label style="display:flex;gap:9px;align-items:flex-start;background:#F0FDF4;border:1.5px solid #BBF7D0;border-radius:10px;padding:10px 12px;cursor:pointer">'+
          '<input id="pfl-liberar" type="checkbox" checked style="width:17px;height:17px;margin-top:1px">'+
          '<span style="font-size:12px;color:#14532D;line-height:1.4"><b>Liberar el servicio y cerrar la solicitud</b><br>El vehículo queda liberado del taller y la solicitud pasa a Cerrada. Desmárcalo si todavía falta algo (por ejemplo, la factura).</span>'+
        '</label>'+

        // Botones
        '<div style="display:flex;gap:8px;margin-top:4px">'+
          '<button onclick="this.closest(\'.fl-ov\').remove()" style="flex:1;padding:11px;background:#F1F5F9;border:none;border-radius:10px;font-family:inherit;font-size:13px;font-weight:700;cursor:pointer;color:#475569">Cancelar</button>'+
          '<button id="pfl-save-btn" onclick="window._pflGuardarPago(\''+solId+'\')" style="flex:2;padding:11px;background:linear-gradient(135deg,#0891b2,#0e7490);color:#fff;border:none;border-radius:10px;font-family:inherit;font-size:13px;font-weight:800;cursor:pointer">💾 Confirmar pago</button>'+
        '</div>'+
      '</div>'+
    '</div>';
  document.body.appendChild(ov);
  ov.addEventListener('click', e=>{ if(e.target===ov) ov.remove(); });
};

// Preview del archivo seleccionado
// Corregir un pago de Flotilla ya registrado (13-nov-2026): sin volver a avisar ni cerrar la solicitud.
window._pflCorregirPago = function(solId){
  const s = (window.__pflPagados||[]).find(x=>x.id===solId); if(!s) return;
  const inp='width:100%;padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:9px;font-family:inherit;font-size:13px;box-sizing:border-box';
  const lb=t=>'<label style="font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;color:#64748B;display:block;margin-bottom:5px">'+t+'</label>';
  const met=['Transferencia','Cheque','Efectivo','Tarjeta','SPEI'];
  const ov=document.createElement('div'); ov.className='fl-ov';
  ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:4000;display:flex;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML='<div style="background:#fff;border-radius:16px;max-width:480px;width:100%;max-height:90vh;overflow-y:auto;padding:20px 22px;display:flex;flex-direction:column;gap:12px">'+
    '<div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:16px;font-weight:900;color:#0A1628">Corregir pago</div><div style="font-size:11px;color:#64748B">ECO '+(s.vehiculoEco||'—')+' · '+(s.folio||'')+'</div></div><button title="Cerrar" onclick="this.closest(\'.fl-ov\').remove()" style="background:none;border:none;cursor:pointer;color:#94A3B8;font-size:18px">&times;</button></div>'+
    '<div>'+lb('Monto pagado')+'<input id="pflc-monto" type="number" step="0.01" value="'+(s.montoPagado!=null?s.montoPagado:'')+'" style="'+inp+'"></div>'+
    '<div>'+lb('Número de factura / referencia')+'<input id="pflc-factura" value="'+String(s.facturaNum||'').replace(/"/g,'&quot;')+'" style="'+inp+'"></div>'+
    '<div>'+lb('Fecha de pago')+'<input id="pflc-fecha" type="date" value="'+String(s.fechaPagoReal||s.pagadoEn||'').slice(0,10)+'" style="'+inp+'"></div>'+
    '<div>'+lb('Método de pago')+'<select id="pflc-metodo" style="'+inp+'">'+met.map(m=>'<option '+(s.metodoPago===m?'selected':'')+'>'+m+'</option>').join('')+'</select></div>'+
    '<div>'+lb('Cambiar comprobante (opcional)')+'<input id="pflc-file" type="file" accept="image/*,.pdf" style="'+inp+'"></div>'+
    '<div>'+lb('¿Por qué se corrige? *')+'<input id="pflc-motivo" placeholder="Ej. el monto real fue otro" style="'+inp+'"></div>'+
    '<div style="display:flex;gap:8px"><button onclick="this.closest(\'.fl-ov\').remove()" style="flex:1;padding:11px;background:#F1F5F9;border:none;border-radius:10px;font-weight:700;cursor:pointer">Cancelar</button>'+
    '<button id="pflc-btn" onclick="window._pflGuardarCorreccion(\''+solId+'\')" style="flex:2;padding:11px;background:#7c3aed;color:#fff;border:none;border-radius:10px;font-weight:800;cursor:pointer">Guardar corrección</button></div></div>';
  document.body.appendChild(ov); ov.addEventListener('click',e=>{ if(e.target===ov) ov.remove(); });
};
window._pflGuardarCorreccion = async function(solId){
  const s=(window.__pflPagados||[]).find(x=>x.id===solId); if(!s) return; const g=k=>document.getElementById('pflc-'+k);
  const monto=parseFloat(g('monto').value), fecha=g('fecha').value, motivo=g('motivo').value.trim(), file=g('file').files[0], btn=g('btn');
  if(!(monto>=0)||g('monto').value===''){ alert('Escribe el monto.'); return; } if(!fecha){ alert('Escribe la fecha de pago.'); return; } if(!motivo){ alert('Escribe por qué se corrige.'); return; }
  btn.disabled=true; btn.textContent='Guardando…';
  try{ const { db, fs, auth } = await _getDB(); const yo=auth.currentUser?.email||''; const ahora=new Date().toISOString();
    const cambios={ montoPagado:monto, fechaPago:fecha, fechaPagoReal:fecha, facturaNum:g('factura').value.trim(), metodoPago:g('metodo').value, actualizadoEn:ahora,
      correccionPago:{ por:yo, en:ahora, motivo, antes:{ monto:s.montoPagado, fecha:s.fechaPagoReal, factura:s.facturaNum, metodo:s.metodoPago } } };
    if(file){ cambios.comprobantePago=await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); }); }
    await fs.updateDoc(fs.doc(db,'flotilla_solicitudes',solId),cambios);
    Object.assign(s,{montoPagado:monto,fechaPagoReal:fecha,facturaNum:cambios.facturaNum,metodoPago:cambios.metodoPago});
    btn.closest('.fl-ov').remove(); if(window.__vp2FlRefrescar) window.__vp2FlRefrescar(); if(window.mostrarToast) window.mostrarToast('Pagos','Pago de Flotilla corregido.','✅');
  }catch(e){ alert('No se pudo guardar: '+(e.message||e)); btn.disabled=false; btn.textContent='Guardar corrección'; }
};

window._pflPreviewFile = function(input){
  const f = input.files[0];
  const lbl = document.getElementById('pfl-file-label');
  const prev = document.getElementById('pfl-file-preview');
  if(!f) return;
  if(lbl) lbl.textContent = f.name+' ('+Math.round(f.size/1024)+'KB)';
  if(prev){
    if(f.type.startsWith('image/')){
      const url = URL.createObjectURL(f);
      prev.innerHTML = '<img src="'+url+'" style="max-width:100%;max-height:120px;border-radius:8px;border:1.5px solid #E2E8F0;margin-top:4px">';
    } else {
      prev.innerHTML = '<div style="background:#EFF6FF;border-radius:8px;padding:8px 12px;font-size:11px;font-weight:700;color:#1D4ED8;margin-top:4px">📄 '+f.name+'</div>';
    }
  }
};

// Guardar pago en Firestore
window._pflGuardarPago = async function(solId){
  const btn = document.getElementById('pfl-save-btn');
  const monto   = document.getElementById('pfl-monto')?.value?.trim();
  const factura = document.getElementById('pfl-factura')?.value?.trim();
  const fecha   = document.getElementById('pfl-fecha')?.value;
  const metodo  = document.getElementById('pfl-metodo')?.value;
  const notas   = document.getElementById('pfl-notas')?.value?.trim();
  const fileInp = document.getElementById('pfl-file');
  const file    = fileInp?.files?.[0];

  if(!monto)  { alert('El monto es obligatorio'); return; }
  if(!fecha)  { alert('La fecha de pago es obligatoria'); return; }

  if(btn){ btn.disabled=true; btn.textContent='Guardando…'; }

  try {
    const { db, fs, auth } = await _getDB();
    const yo = auth.currentUser?.email || '';

    // Convertir archivo a base64
    let comprobanteB64 = '';
    const s = _flSolsPago.find(x=>x.id===solId);
    comprobanteB64 = (s?.comprobantePago && s.comprobantePago!=='(guardado)') ? s.comprobantePago : '';

    if(file){
      comprobanteB64 = await new Promise((res,rej)=>{
        const reader = new FileReader();
        reader.onload = ()=>res(reader.result);
        reader.onerror = rej;
        reader.readAsDataURL(file);
      });
    }

    if(!comprobanteB64){ alert('Debes subir el comprobante de pago'); if(btn){btn.disabled=false;btn.textContent='💾 Confirmar pago';} return; }

    // Actualizar la solicitud en flotilla_solicitudes
    // 31-oct-2026: ya no se usa el estado "Cierre" (Flotilla no lo reconoce). Si se marca "liberar",
    // la solicitud pasa a Cerrada y el vehículo se libera del taller; si no, conserva su estado.
    const liberar = !!document.getElementById('pfl-liberar')?.checked;
    const ahoraISO = new Date().toISOString();
    await fs.updateDoc(fs.doc(db,'flotilla_solicitudes',solId),{
      ...(liberar ? { estatus:'Cerrada', cerradoEn:ahoraISO, cerradoPor:yo, liberadoPor:yo, liberadoEn:ahoraISO } : {}),
      fechaPago:        fecha,
      montoPagado:      parseFloat(monto)||0,
      facturaNum:       factura||'',
      fechaPagoReal:    fecha,
      metodoPago:       metodo||'Transferencia',
      notasPago:        notas||'',
      comprobantePago:  comprobanteB64,
      pagadoPor:        yo,
      pagadoEn:         new Date().toISOString(),
      actualizadoEn:    new Date().toISOString(),
    });

    // Notificar a Fátima y al solicitante
    const nots = [];
    if(s?.creadoPor){
      nots.push(window.tcNotificar2(fs, db,{
        solicitudId: solId,
        para:        s.creadoPor,
        vehiculoEco: s.vehiculoEco||'—',
        tipo:        'pagado',
        mensaje:     'El pago de tu solicitud (ECO '+(s.vehiculoEco||'—')+') fue procesado por Pagos · $'+Number(monto).toLocaleString('es-MX'),
        leido:       false,
        creadaEn:    new Date().toISOString(),
      }));
    }
    // Resumen a Cristy (administración) con el comprobante, para que quede todo listo y liberado
    const resumen = 'PAGO FLOTILLA '+(liberar?'Y SERVICIO LIBERADO':'REGISTRADO')+' — '+(s?.folio||'')+' · ECO '+(s?.vehiculoEco||'—')+' · '+(s?.tipo||'')+
      '\nProveedor: '+((s?.pagoProgramado&&s.pagoProgramado.proveedor)||(s?.cotizacion&&s.cotizacion.taller)||'—')+'\nMonto pagado: $'+Number(monto).toLocaleString('es-MX')+' · '+metodo+' · '+fecha+
      (factura?'\nFactura: '+factura:'')+(notas?'\nNotas: '+notas:'')+'\nRegistró: '+yo+(liberar?'\nLa solicitud quedó Cerrada y el vehículo liberado.':'\nLa solicitud sigue abierta en Flotilla.');
    nots.push(window.tcNotificar2(fs, db,{ solicitudId: solId, para:'c.acosta@tecnocontrol.com.mx', vehiculoEco:s?.vehiculoEco||'—', tipo:'pagado', mensaje:resumen, leido:false, creadaEn:ahoraISO }));
    nots.push(window.tcNotificar2(fs, db,{
      solicitudId: solId,
      para:        'flotilla@tecnocontrol.com.mx',
      vehiculoEco: s?.vehiculoEco||'—',
      tipo:        'pagado',
      mensaje:     'Pago registrado por '+yo+' — ECO '+(s?.vehiculoEco||'—')+' · $'+Number(monto).toLocaleString('es-MX')+' · '+metodo,
      leido:       false,
      creadaEn:    new Date().toISOString(),
    }));
    await Promise.all(nots);

    document.querySelector('.fl-ov')?.remove();
    if(window.mostrarPush) window.mostrarPush('✅ Pago registrado', liberar ? 'Servicio liberado y solicitud cerrada. Se avisó a Cristy, a Flotilla y a quien la pidió.' : 'Pago registrado. Se avisó a Cristy, a Flotilla y a quien la pidió.','💳');
    // Refrescar bandeja
    await renderBandejaFlotilla();
  } catch(e){
    alert('Error al guardar: '+e.message);
    if(btn){ btn.disabled=false; btn.textContent='💾 Confirmar pago'; }
  }
};

// Modal comentarios de ida y vuelta
window._pflComentarios = async function(solId){
  const s = _flSolsPago.find(x=>x.id===solId);
  if(!s) return;

  const { auth } = await _getDB();
  const yo = auth.currentUser?.email || '';
  const yoNombre = auth.currentUser?.displayName || yo;

  const ov = document.createElement('div');
  ov.className = 'fl-ov';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:4000;display:flex;align-items:center;justify-content:center;padding:16px';

  const renderComts = (comts) =>
    (!comts.length?
      '<div style="text-align:center;padding:20px;color:#94A3B8;font-size:12px">Sin comentarios — sé el primero</div>'
    :
      comts.map(c=>
        '<div style="background:'+(c.autorEmail===yo?'#EFF6FF':'#F8FAFD')+';border-radius:10px;padding:10px 12px;margin-bottom:7px;border:1px solid '+(c.autorEmail===yo?'#BFDBFE':'#E8EDF5')+'">'+
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">'+
            '<span style="font-size:10px;font-weight:800;color:#1D4ED8">'+c.autor+'</span>'+
            '<span style="font-size:9px;color:#94A3B8">'+(c.fecha?c.fecha.slice(0,10):'')+'</span>'+
          '</div>'+
          '<div style="font-size:13px;color:#0A1628;line-height:1.4">'+c.texto+'</div>'+
        '</div>'
      ).join('')
    );

  ov.innerHTML =
    '<div style="background:#fff;border-radius:16px;max-width:480px;width:100%;max-height:85vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,0,0,.2)">'+
      '<div style="padding:18px 20px 14px;border-bottom:1.5px solid #F1F5F9;display:flex;align-items:center;justify-content:space-between;flex-shrink:0">'+
        '<div>'+
          '<div style="font-size:15px;font-weight:900;color:#0A1628">Comentarios · Pagos ↔ Flotilla</div>'+
          '<div style="font-size:11px;color:#64748B;margin-top:2px">ECO '+(s.vehiculoEco||'—')+' · '+(s.tipo||'—')+'</div>'+
        '</div>'+
        '<button onclick="this.closest(\'.fl-ov\').remove()" style="background:none;border:none;font-size:20px;cursor:pointer;color:#94A3B8">✕</button>'+
      '</div>'+
      '<div id="pfl-comts-lista" style="flex:1;overflow-y:auto;padding:16px 20px">'+
        renderComts(s.comentariosPagos||[])+
      '</div>'+
      '<div style="padding:14px 20px;border-top:1.5px solid #F1F5F9;flex-shrink:0">'+
        '<div style="display:flex;gap:8px">'+
          '<input id="pfl-comt-inp" placeholder="Escribe un comentario para Flotilla…" style="flex:1;padding:10px 12px;border:1.5px solid #E2E8F0;border-radius:9px;font-family:inherit;font-size:12px" onkeydown="if(event.key===\'Enter\')window._pflEnviarComt(\''+solId+'\')">'+
          '<button onclick="window._pflEnviarComt(\''+solId+'\')" style="padding:10px 16px;background:#7C3AED;color:#fff;border:none;border-radius:9px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer">Enviar</button>'+
        '</div>'+
      '</div>'+
    '</div>';

  document.body.appendChild(ov);
  ov.addEventListener('click', e=>{ if(e.target===ov) ov.remove(); });
};

// Enviar comentario
window._pflEnviarComt = async function(solId){
  const inp  = document.getElementById('pfl-comt-inp');
  const texto= inp?.value?.trim();
  if(!texto) return;

  try {
    const { db, fs, auth } = await _getDB();
    const yo       = auth.currentUser?.email || '';
    const yoNombre = auth.currentUser?.displayName || yo;
    const s        = _flSolsPago.find(x=>x.id===solId);

    const comentariosPagos = [...(s?.comentariosPagos||[]),{
      texto,
      autor:      yoNombre,
      autorEmail: yo,
      fecha:      new Date().toISOString(),
    }];

    await fs.updateDoc(fs.doc(db,'flotilla_solicitudes',solId),{
      comentariosPagos,
      actualizadoEn: new Date().toISOString(),
    });

    // Notificar a Fátima (Flotilla) que Pagos comentó
    await window.tcNotificar2(fs, db,{
      solicitudId: solId,
      para:        'flotilla@tecnocontrol.com.mx',
      vehiculoEco: s?.vehiculoEco||'—',
      tipo:        'comentario',
      mensaje:     'Pagos comentó en solicitud ECO '+(s?.vehiculoEco||'—')+': "'+texto.slice(0,80)+'"',
      leido:       false,
      creadaEn:    new Date().toISOString(),
    });

    // Actualizar cache local y UI
    if(s) s.comentariosPagos = comentariosPagos;
    inp.value = '';
    const lista = document.getElementById('pfl-comts-lista');
    if(lista){
      lista.innerHTML = comentariosPagos.map(c=>
        '<div style="background:'+(c.autorEmail===yo?'#EFF6FF':'#F8FAFD')+';border-radius:10px;padding:10px 12px;margin-bottom:7px;border:1px solid '+(c.autorEmail===yo?'#BFDBFE':'#E8EDF5')+'">'+
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">'+
            '<span style="font-size:10px;font-weight:800;color:#1D4ED8">'+c.autor+'</span>'+
            '<span style="font-size:9px;color:#94A3B8">'+(c.fecha?c.fecha.slice(0,10):'')+'</span>'+
          '</div>'+
          '<div style="font-size:13px;color:#0A1628;line-height:1.4">'+c.texto+'</div>'+
        '</div>'
      ).join('');
      lista.scrollTop = lista.scrollHeight;
    }
  } catch(e){ alert('Error: '+e.message); }
};

// Ver solicitud en Flotilla (abre el portal de Flotilla)
window._pflVerSol = function(solId){
  if(window.verArea) window.verArea('Flotilla');
  setTimeout(()=>{ if(window.flVerSol) window.flVerSol(solId); }, 600);
};

// Hook en verArea — inyectar bandeja al entrar a Pagos
const _CHECK_PFL = setInterval(()=>{
  if(typeof window.verArea !== 'function') return;
  clearInterval(_CHECK_PFL);
  const _origPfl = window.verArea;
  window.verArea = function(area, btn){
    _origPfl(area, btn);
    // Inyectar el HTML de la bandeja la primera vez
    // 29-oct-2026: desactivado; Flotilla vive ahora como pestaña del tablero nuevo de Pagos.
    if(false && area === 'Pagos'){
      let cont = document.getElementById('pfl-cont');
      if(!cont){
        cont = document.createElement('div');
        cont.id = 'pfl-cont';
        cont.style.cssText = 'margin-bottom:28px';
        cont.innerHTML =
          '<div style="border-radius:14px;border:2px solid #0891b2;overflow:hidden;background:#fff;box-shadow:0 4px 20px rgba(8,145,178,.1)">'+
            // Header de la sección
            '<div style="background:linear-gradient(135deg,#0891b2,#0e7490);padding:16px 20px;display:flex;align-items:center;justify-content:space-between">'+
              '<div>'+
                '<div style="font-size:15px;font-weight:900;color:#fff;display:flex;align-items:center;gap:8px">'+
                  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>'+
                  'Flotilla — Pagos Pendientes'+
                '</div>'+
                '<div style="font-size:10px;color:rgba(255,255,255,.75);margin-top:2px">Solicitudes autorizadas en espera de comprobante</div>'+
              '</div>'+
              '<button onclick="renderBandejaFlotilla()" style="padding:6px 12px;background:rgba(255,255,255,.15);border:1.5px solid rgba(255,255,255,.3);border-radius:8px;font-family:inherit;font-size:11px;font-weight:700;color:#fff;cursor:pointer">↺ Actualizar</button>'+
            '</div>'+
            '<div id="pfl-bandeja" style="padding:16px 18px;min-height:80px">Cargando...</div>'+
          '</div>';
        // Insertar ANTES del dashboard de pagos existente
        const dash = document.getElementById('pagos-dashboard');
        if(dash && dash.parentNode){
          dash.parentNode.insertBefore(cont, dash);
        } else {
          const areaContent = document.getElementById('area-content') || document.querySelector('.area-content') || document.body;
          areaContent.prepend(cont);
        }
      }
      renderBandejaFlotilla();
    }
  };
}, 150);

console.log('[PAGOS FLOTILLA] ✅ Bandeja de pagos flotilla cargada');
})();

// ══════════════════════════════════════════════════════════════════════
// PAGOS Y CONTABILIDAD · VIÁTICOS (v2, 29-oct-2026)
//  Diseño tipo tablero (tarjetas de alerta arriba, selector de mes, filtros, exportar a Excel,
//  lista y calendario). Al hacer clic en cualquier viático se abre su ficha completa.
//  · Pagos: viáticos por depositar, viático extra autorizado por depositar y pagados del mes.
//    Al registrar el depósito con su evidencia, se avisa al técnico y pasa a Contabilidad.
//  · Contabilidad: seguimiento de comprobación de lo pagado (los tableros anteriores se ocultan).
//  Tablas: ops_solicitudes_viaticos, ops_viaticos_comprobantes, ops_viaticos_extra (Supabase).
// ══════════════════════════════════════════════════════════════════════
(function(){
'use strict';
if (window.__tcViaPagos2) return; window.__tcViaPagos2 = true;
const SB_URL='https://vlbyjoqessxcmkejcujp.supabase.co', SB_KEY='sb_publishable_18A7j06AwZqdw3gmqUDJHQ_Twu0t2a8';
let _c=null,_cp=null;
function sb(){ if(window.tcSupabase) return Promise.resolve(window.tcSupabase); if(_c) return Promise.resolve(_c); if(_cp) return _cp;
  _cp=import('https://esm.sh/@supabase/supabase-js@2').then(m=>{_c=m.createClient(SB_URL,SB_KEY);return _c;}).catch(e=>{_cp=null;throw e;}); return _cp; }
const BUCKET='viaticos-comprobantes';
const FORMAS={ tarjeta_nomina:'Tarjeta de nómina (débito)', efectivo:'Efectivo' };
const CATS={ alimentos:'Alimentos', hospedaje:'Hospedaje', gasolina:'Gasolina', casetas:'Casetas', transporte:'Transporte', otros:'Otros' };
const COLS='id,folio,estatus,solicitante_email,solicitante_nombre,folio_servicio,cliente,destino,motivo,fecha_salida,fecha_regreso,dias,personas,integrantes,km_sencillo,tipo_vehiculo,vehiculo,rendimiento,precio_litro,factor,gasolina,desayunos,comidas,cenas,alimentos,hospedaje,casetas,otros,total,notas,comentario_pagos,tarifas,creado_en,actualizado_en,actualizado_por,forma_entrega,monto_entregado,entregado_en,entregado_por,responsable_email,responsable_nombre,fecha_limite_comprobacion,cierre,deposito,cobro_cliente,empresa_entrega,empresa_cobra,hotel_modo,hotel_nombre,comprobante_pago_nombre,referencia_pago,pagado_por_nombre,grupo_viaje,rol_viaje,creado_por';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const din=n=>'$'+(Number(n)||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoy=()=>iso(new Date());
function sumar(x,n){const d=new Date(x+'T12:00:00');d.setDate(d.getDate()+n);return iso(d);}
const dObj=x=>new Date(String(x).slice(0,10)+'T12:00:00');
const fc=x=>{ if(!x) return '—'; const d=dObj(x); return isNaN(d)?x:d.toLocaleDateString('es-MX',{weekday:'short',day:'numeric',month:'short'}); };
const fl=x=>{ if(!x) return '—'; const d=dObj(x); return isNaN(d)?x:d.toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric'}); };
const fh=x=>{ if(!x) return ''; const d=new Date(x); return isNaN(d)?x:d.toLocaleString('es-MX',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}); };
const MES=m=>new Date(m+'-15T12:00:00').toLocaleDateString('es-MX',{month:'long',year:'numeric'});
const depositoDe=s=>s.deposito!=null?Number(s.deposito):Number(s.total)||0;
const norm=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
let TECS=null;
async function tecnicos(){ if(TECS) return TECS; try{ const c=await sb(); const r=await c.from('ops_docs').select('id:doc_id,nombre:datos->>nombre,correo:datos->>correo,estatus:datos->>estatus').eq('coleccion','ops_tecnicos').limit(1000);
  TECS=(r.data||[]).filter(t=>t.nombre&&(t.estatus||'activo')!=='baja').sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre),'es')); }catch(e){ TECS=[]; } return TECS; }
function yo(){ const u=(window.auth&&window.auth.currentUser)||{}; const correo=String(u.email||'').toLowerCase(); const t=(TECS||[]).find(x=>String(x.correo||'').toLowerCase()===correo); return { correo, nombre:(t&&t.nombre)||u.displayName||correo }; }
async function avisoPortal(para,tipo,mensaje,datos){ if(!/@/.test(String(para||''))) return; try{ const c=await sb(); await c.from('portal_notificaciones').insert({tipo,para:String(para).toLowerCase(),mensaje,datos:Object.assign({modulo:'Viáticos'},datos||{})}); }catch(e){} }
async function avisoApp(para,tipo,mensaje,s){ if(!/@/.test(String(para||''))) return false; try{ const c=await sb(); const r=await c.from('ops_notificaciones').insert({id:'n'+Date.now().toString(36)+Math.random().toString(36).slice(2,8),tipo,para:String(para).toLowerCase(),mensaje,folio:s.folio||null,solicitud_id:String(s.id),leida:false,fecha:new Date().toISOString()}); return !r.error; }catch(e){ return false; } }
async function destinatarios(ev,def){ try{ const c=await sb(); const r=await c.from('notif_matriz').select('destinatarios,activo').eq('evento',ev).maybeSingle(); if(r.data&&r.data.activo!==false&&(r.data.destinatarios||[]).length) return r.data.destinatarios; }catch(e){} return def; }
function toast(t){ if(window.mostrarToast) window.mostrarToast('Viáticos',t,'✅'); }
function csv(nombre,filas){ const e=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"'; const txt='\ufeff'+filas.map(r=>r.map(e).join(',')).join('\r\n');
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([txt],{type:'text/csv;charset=utf-8'})); a.download=nombre+'_'+hoy()+'.csv'; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},500); }

// ───────────── Estilo (tablero claro, tarjetas, chips pastel) ─────────────
const IC={
  alerta:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  flecha:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  buscar:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  cal:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
  lista:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>',
  exp:'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>',
  nota:'<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/></svg>',
  dinero:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/></svg>',
  reloj:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  rayo:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 3 14h9l-1 8 10-12h-9z"/></svg>',
  ok:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M20 6 9 17l-5-5"/></svg>',
  doc:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>',
  persona:'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/></svg>',
  ruta:'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  cerrar:'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
};
function css(){ if(document.getElementById('vp2-css')) return; const st=document.createElement('style'); st.id='vp2-css'; st.textContent=`
.vp2{background:#f4f5f7;border-radius:18px;padding:18px;margin-bottom:22px;font-family:inherit;color:#1f2937}
.vp2-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.vp2-t{font-size:22px;font-weight:800;color:#111827;letter-spacing:-.2px}.vp2-s{font-size:12.5px;color:#6b7280;margin-top:2px;max-width:720px}
.vp2-tabs{display:inline-flex;gap:4px;background:#fff;border:1px solid #e5e7eb;border-radius:12px;padding:4px}
.vp2-tab{border:1.5px solid transparent;background:transparent;border-radius:9px;padding:7px 13px;font-size:12.5px;font-weight:700;color:#4b5563;cursor:pointer;font-family:inherit;display:inline-flex;gap:6px;align-items:center}
.vp2-tab.on{border-color:#16a34a;color:#15803d;background:#f0fdf4}.vp2-tab b{background:#e5e7eb;color:#374151;border-radius:99px;padding:0 7px;font-size:11px}.vp2-tab.on b{background:#16a34a;color:#fff}
.vp2-sec{font-size:14px;font-weight:800;color:#111827;margin:4px 0 10px}
.vp2-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:16px}
.vp2-card{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:14px 16px;cursor:pointer;transition:box-shadow .15s}.vp2-card:hover{box-shadow:0 4px 16px rgba(0,0,0,.07)}
.vp2-card .top{display:flex;justify-content:space-between;align-items:center;gap:8px}.vp2-card .ico{width:32px;height:32px;border-radius:9px;background:#f3f4f6;display:flex;align-items:center;justify-content:center;color:#374151}
.vp2-card .warn{font-size:11px;font-weight:700;display:inline-flex;gap:4px;align-items:center}.vp2-card .num{font-size:26px;font-weight:800;margin:10px 0 2px;color:#111827}
.vp2-card .lbl{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;color:#4b5563;font-weight:600}
.vp2-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.vp2-ib{width:38px;height:38px;border:1px solid #e5e7eb;background:#fff;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;color:#374151}
.vp2-mes{display:inline-flex;align-items:center;border:1px solid #e5e7eb;background:#fff;border-radius:10px;height:38px}.vp2-mes button{border:none;background:none;width:34px;height:36px;cursor:pointer;font-size:16px;color:#374151}
.vp2-mes span{display:inline-flex;gap:7px;align-items:center;padding:0 10px;font-size:13px;font-weight:700;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;height:100%;text-transform:capitalize;min-width:150px;justify-content:center}
.vp2-in{height:38px;border:1px solid #e5e7eb;background:#fff;border-radius:10px;padding:0 12px;font-size:13px;font-family:inherit;color:#111827}
.vp2-btn{height:38px;border:1px solid #e5e7eb;background:#fff;border-radius:10px;padding:0 13px;font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;display:inline-flex;gap:7px;align-items:center;color:#374151}
.vp2-btn.pri{background:#16a34a;border-color:#16a34a;color:#fff}.vp2-btn.dark{background:#111827;border-color:#111827;color:#fff}
.vp2-seg{display:inline-flex;border:1px solid #e5e7eb;background:#fff;border-radius:10px;overflow:hidden}.vp2-seg button{border:none;background:none;height:36px;width:40px;cursor:pointer;color:#9ca3af}.vp2-seg button.on{background:#f3f4f6;color:#111827}
.vp2-chips{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}.vp2-chip{border:1px solid #e5e7eb;background:#fff;border-radius:99px;padding:5px 12px;font-size:12px;font-weight:700;color:#4b5563;cursor:pointer;font-family:inherit}.vp2-chip.on{background:#111827;border-color:#111827;color:#fff}
.vp2-row{display:grid;grid-template-columns:minmax(200px,1.5fr) 150px minmax(150px,1fr) minmax(160px,1.1fr) 130px 110px;gap:14px;align-items:center;background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:14px 16px;margin-bottom:9px;cursor:pointer;transition:box-shadow .15s}
.vp2-row:hover{box-shadow:0 4px 16px rgba(0,0,0,.07)}
@media(max-width:1100px){.vp2-row{grid-template-columns:1fr 1fr;}}
.vp2-name{font-size:14px;font-weight:800;color:#111827}.vp2-meta{font-size:11.5px;color:#6b7280;display:flex;gap:10px;flex-wrap:wrap;margin-top:3px}.vp2-meta span{display:inline-flex;gap:3px;align-items:center}
.vp2-pill{display:inline-flex;align-items:center;gap:5px;border-radius:99px;padding:4px 10px;font-size:11px;font-weight:700;white-space:nowrap;border:1px solid transparent}
.vp2-pill i{width:7px;height:7px;border-radius:50%;background:currentColor;display:inline-block}
.vp2-dates{display:flex;align-items:center;gap:8px;color:#111827}.vp2-dates b{font-size:20px;font-weight:800;display:block;line-height:1}.vp2-dates small{font-size:11px;color:#6b7280}
.vp2-k{font-size:10px;font-weight:800;color:#9ca3af;text-transform:uppercase;letter-spacing:.4px;margin-bottom:3px}
.vp2-v{font-size:12.5px;color:#374151;font-weight:600}
.vp2-saldo{font-size:15px;font-weight:800;display:flex;gap:6px;align-items:center}.vp2-saldo i{width:7px;height:7px;border-radius:50%;display:inline-block}
.vp2-note{font-size:12px;font-weight:700;color:#374151;display:inline-flex;gap:5px;align-items:center;border:none;background:none;cursor:pointer;font-family:inherit}
.vp2-empty{background:#fff;border:1px dashed #d1d5db;border-radius:14px;padding:30px;text-align:center;color:#9ca3af;font-size:13px}
.vp2-calw{display:grid;grid-template-columns:240px 1fr;gap:14px}@media(max-width:1000px){.vp2-calw{grid-template-columns:1fr}}
.vp2-side{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:14px}
.vp2-mini{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font-size:11.5px}.vp2-mini div{padding:5px 0;border-radius:99px;cursor:pointer;position:relative}
.vp2-mini .h{color:#9ca3af;font-weight:700;cursor:default}.vp2-mini .o{color:#d1d5db}.vp2-mini .sel{background:#15803d;color:#fff;font-weight:800}.vp2-mini .wk{background:#f0fdf4}
.vp2-mini .dot::after{content:'';position:absolute;bottom:1px;left:50%;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:#16a34a}
.vp2-leg label{display:flex;gap:8px;align-items:center;font-size:12.5px;color:#374151;padding:4px 0;cursor:pointer}.vp2-leg input{accent-color:#15803d;width:15px;height:15px}
.vp2-cal{background:#fff;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden}
.vp2-gh{display:grid;grid-template-columns:repeat(7,1fr);border-bottom:1px solid #e5e7eb}.vp2-gh div{padding:9px 10px;font-size:11.5px;color:#6b7280;font-weight:700;text-align:center}
.vp2-gh div.hoy{background:#f0fdf4;color:#15803d}.vp2-gh b{display:block;font-size:17px;color:#111827}.vp2-gh .hoy b{color:#15803d}
.vp2-gw{display:grid;grid-template-columns:repeat(7,1fr);min-height:380px}.vp2-gw>div{border-right:1px solid #f3f4f6;padding:8px 6px;display:flex;flex-direction:column;gap:7px}.vp2-gw>div.hoy{background:#fafffb}
.vp2-gm{display:grid;grid-template-columns:repeat(7,1fr)}.vp2-gm>div{border-right:1px solid #f3f4f6;border-bottom:1px solid #f3f4f6;min-height:104px;padding:5px;display:flex;flex-direction:column;gap:4px}
.vp2-gm .dn{font-size:11.5px;font-weight:700;color:#6b7280}.vp2-gm .o{background:#fafafa}.vp2-gm .o .dn{color:#d1d5db}.vp2-gm .hoy .dn{background:#15803d;color:#fff;border-radius:99px;width:22px;height:22px;display:inline-flex;align-items:center;justify-content:center}
.vp2-ev{border:1.5px solid var(--c);border-radius:10px;padding:7px 8px;background:var(--c);color:var(--t,#fff);cursor:pointer;font-size:11.5px;line-height:1.3}
.vp2-ev b{display:block;color:var(--t,#fff);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vp2-ev span{color:var(--t,#fff);opacity:.85;font-size:10.5px}
.vp2-ev.m{padding:3px 6px;border-radius:7px;border-width:1px;font-size:10.5px}.vp2-ev.m b{font-size:10.5px}
.vp2-mas{font-size:10.5px;color:#15803d;font-weight:800;cursor:pointer}
.vp2-mod{position:fixed;inset:0;background:rgba(17,24,39,.55);z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px}
.vp2-box{background:#fff;border-radius:18px;width:860px;max-width:97vw;max-height:94vh;overflow-y:auto;padding:22px 24px}
.vp2-box.sm{width:560px}
.vp2-gr{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin:12px 0}
.vp2-f{background:#f9fafb;border-radius:12px;padding:10px 12px}.vp2-f .vp2-v{font-size:13px}
.vp2-tb{width:100%;border-collapse:collapse;font-size:12.5px}.vp2-tb td{padding:7px 8px;border-bottom:1px solid #f3f4f6}.vp2-tb td:last-child{text-align:right;font-weight:700}
.vp2-tl{border-left:2px solid #e5e7eb;margin-left:6px;padding-left:14px}.vp2-tl div{position:relative;font-size:12px;color:#374151;padding:4px 0 8px}.vp2-tl div::before{content:'';position:absolute;left:-20px;top:8px;width:10px;height:10px;border-radius:50%;background:var(--c,#9ca3af)}
.vp2-lb{font-size:11.5px;font-weight:700;color:#4b5563}.vp2-fi{width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:10px;padding:9px 11px;font-size:13px;margin:4px 0 11px;font-family:inherit}
`; document.head.appendChild(st); }
function pill(t,c,bg){ return '<span class="vp2-pill" style="color:'+c+';background:'+bg+'"><i></i>'+esc(t)+'</span>'; }
function card(o){ return '<div class="vp2-card" onclick="'+(o.fn||'')+'"><div class="top"><div class="ico">'+o.ico+'</div>'+(o.warn?'<span class="warn" style="color:'+(o.wc||'#ea580c')+'">'+IC.alerta+esc(o.warn)+'</span>':'')+'</div>'+
  '<div class="num" style="color:'+(o.nc||'#111827')+'">'+o.num+'</div><div class="lbl"><span>'+esc(o.lbl)+'</span>'+IC.flecha+'</div></div>'; }
function modal(html,sm){ let m=document.getElementById('vp2-modal'); if(!m){ m=document.createElement('div'); m.id='vp2-modal'; document.body.appendChild(m); }
  m.innerHTML=html?'<div class="vp2-mod" onmousedown="this.__dn=(event.target===this)" onclick="if(event.target===this&&this.__dn&&!this.querySelector(\'input,select,textarea\'))window.__vp2Cerrar();this.__dn=false"><div class="vp2-box'+(sm?' sm':'')+'">'+html+'</div></div>':''; }
window.__vp2Cerrar=()=>modal('');
function abrirDato(d){ const w=window.open('','_blank'); if(!w){ alert('Permite ventanas emergentes.'); return; } const pdf=/^data:application\/pdf/.test(d||'');
  w.document.write('<body style="margin:0;background:#222">'+(pdf?'<iframe src="'+d+'" style="border:0;width:100vw;height:100vh"></iframe>':'<img src="'+d+'" style="max-width:100%;display:block;margin:auto">')+'</body>'); w.document.close(); }
// Reembolso / viático extra (1-dic-2026): botones de comprobantes y PDF. El PDF lo arma Operaciones (window.opsViaReembolsoPDF).
function evidExtra(x){ return Array.isArray(x.evidencias)&&x.evidencias.length?x.evidencias:(String(x.motivo||'').match(/reembolsos\/\S+/g)||[]); }
function btnsExtra(x){ const b='class="vp2-btn" style="height:28px;font-size:11px;padding:0 9px;margin:2px 4px 2px 0"';
  return evidExtra(x).map((r,i)=>'<button '+b+' onclick="event.stopPropagation();window.__vp2Archivo(\''+esc(r)+'\')">Comprobante '+(i+1)+'</button>').join('')+
    '<button '+b.replace('style="','style="border-color:#1D2E73;color:#1D2E73;')+' title="PDF con desglose y comprobantes" onclick="event.stopPropagation();window.__vp2ExtraPDF('+x.id+')">PDF</button>'; }
window.__vp2ExtraPDF=function(id){ if(typeof window.opsViaReembolsoPDF!=='function'){ alert('El generador de PDF de Operaciones aún no carga. Espera unos segundos o recarga la página.'); return; } window.opsViaReembolsoPDF(id); };
window.__vp2Archivo=async function(ruta){ const w=window.open('','_blank'); try{ const c=await sb(); const r=await c.storage.from(BUCKET).createSignedUrl(ruta,600); if(r.error) throw r.error; if(w) w.location.href=r.data.signedUrl; }catch(e){ if(w) w.close(); alert('No se pudo abrir: '+(e.message||e)); } };
window.__vp2VerDeposito=async function(id){ try{ const c=await sb(); const r=await c.from('ops_solicitudes_viaticos').select('comprobante_pago').eq('id',id).single(); if(r.error||!r.data.comprobante_pago){ alert('Este pago no tiene evidencia guardada.'); return; } abrirDato(r.data.comprobante_pago); }catch(e){ alert('No se pudo abrir: '+(e.message||e)); } };
// Varios comprobantes de depósito (9-dic-2026, pedido de Pagos): el 1.º va en comprobante_pago; los adicionales se suben al bucket y se guardan en tarifas.depositosExtra.
const MAX_DEP_EXTRA=4;
function compExtrasHTML(pre){ return '<div id="'+pre+'-extras"></div><button type="button" id="'+pre+'-addcomp" class="vp2-btn" title="Agrega otro comprobante de depósito (máximo '+(MAX_DEP_EXTRA+1)+' en total)" style="height:30px;font-size:11.5px;margin:-4px 0 12px;border-color:#1D2E73;color:#1D2E73" onclick="window.__vp2AddComp(\''+pre+'\')">+ Agregar otro comprobante</button>'; }
window.__vp2AddComp=function(pre){ const box=document.getElementById(pre+'-extras'); if(!box) return; const n=box.querySelectorAll('.vp2-dx').length; if(n>=MAX_DEP_EXTRA){ toast('Máximo '+(MAX_DEP_EXTRA+1)+' comprobantes por depósito.'); return; }
  const d=document.createElement('div'); d.className='vp2-dx'; d.style.cssText='border:1px dashed #cbd5e1;border-radius:10px;padding:8px 10px;margin-bottom:10px;background:#f8fafc';
  d.innerHTML='<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;font-weight:800;color:#1D2E73;margin-bottom:4px"><span>Comprobante adicional</span><button type="button" class="vp2-ib" title="Quitar este comprobante" onclick="this.closest(\'.vp2-dx\').remove();var b=document.getElementById(\''+pre+'-addcomp\');if(b)b.style.display=\'\'">'+IC.cerrar+'</button></div>'+
    '<input type="file" accept="image/*,application/pdf" class="vp2-fi vp2-dx-f" style="padding:7px">'+
    '<div style="display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-top:6px"><input class="vp2-fi vp2-dx-c" placeholder="¿De qué es? Ej. hotel, alimentos"><input class="vp2-fi vp2-dx-m" type="number" min="0" step="0.01" placeholder="Monto (opcional)"></div>';
  box.appendChild(d); if(n+1>=MAX_DEP_EXTRA){ const b=document.getElementById(pre+'-addcomp'); if(b) b.style.display='none'; } };
function leerCompExtras(pre){ return Array.from(document.querySelectorAll('#'+pre+'-extras .vp2-dx')).map(d=>({f:(d.querySelector('.vp2-dx-f').files||[])[0],concepto:d.querySelector('.vp2-dx-c').value.trim(),monto:Number(d.querySelector('.vp2-dx-m').value)||null})).filter(x=>x.f); }
async function subirCompExtras(c,id,lista){ const u=yo(), out=[];
  for(let i=0;i<lista.length;i++){ const x=lista[i], f=x.f, ext=(String(f.name||'').split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5)||'bin', ruta='viaticos/'+id+'/'+Date.now()+'_deposito'+(i+2)+'.'+ext;
    const up=await c.storage.from(BUCKET).upload(ruta,f,{contentType:f.type||undefined,upsert:false}); if(up.error) throw up.error;
    out.push({path:ruta,nombre:f.name,concepto:x.concepto||null,monto:x.monto,en:new Date().toISOString(),por:u.nombre||u.correo}); }
  return out; }

// ───────────── Estados ─────────────
function estPagos(s){ const H=hoy(); if(s.estatus==='Pagada') return {k:'pagado',t:'Pagado',c:'#15803d',bg:'#dcfce7'}; if(s.estatus==='Cancelada') return {k:'cancelado',t:'Cancelado',c:'#9a3412',bg:'#ffedd5'};
  if(!s.fecha_salida) return {k:'futuro',t:'Sin fecha',c:'#475569',bg:'#f1f5f9'}; if(s.fecha_salida<H) return {k:'atrasado',t:'Ya salió · sin depósito',c:'#b91c1c',bg:'#fee2e2'};
  if(s.fecha_salida===H) return {k:'hoy',t:'Sale hoy',c:'#c2410c',bg:'#ffedd5'}; if(s.fecha_salida<=sumar(H,7)) return {k:'semana',t:'Sale esta semana',c:'#a16207',bg:'#fef9c3'}; return {k:'futuro',t:'Por depositar',c:'#1d4ed8',bg:'#dbeafe'}; }
const COMPS={};
function estConta(s){ const comps=(COMPS[s.id]||[]).filter(x=>x.estatus!=='Rechazado'); const comprobado=comps.reduce((a,x)=>a+(Number(x.total)||0),0);
  const dep=s.monto_entregado!=null?Number(s.monto_entregado):depositoDe(s), falta=Math.max(0,Math.round((dep-comprobado)*100)/100), porRev=comps.filter(x=>x.estatus==='Por revisar').length;
  const base={dep,comprobado,falta,porRev,n:comps.length};
  if(s.cierre) return Object.assign(base,{k:'cerrado',t:'Cerrado',c:'#15803d',bg:'#dcfce7'});
  if(falta<=0.5&&porRev) return Object.assign(base,{k:'revisar',t:'Comprobado · por revisar',c:'#1d4ed8',bg:'#dbeafe'});
  if(falta<=0.5) return Object.assign(base,{k:'comprobado',t:'Comprobado',c:'#15803d',bg:'#dcfce7'});
  if(s.fecha_limite_comprobacion&&s.fecha_limite_comprobacion<hoy()) return Object.assign(base,{k:'vencido',t:'Vencido sin comprobar',c:'#b91c1c',bg:'#fee2e2'});
  return Object.assign(base,{k:'pend',t:comps.length?'Comprobando '+comps.length+' doc(s)':'Pendiente de comprobar',c:'#a16207',bg:'#fef9c3'}); }

// ───────────── Ficha completa de un viático (Pagos y Contabilidad) ─────────────
window.__vp2Detalle=async function(id,desde){
  modal('<div style="padding:30px;text-align:center;color:#6b7280">Cargando toda la información…</div>');
  try{
    const c=await sb();
    const [r,k,x]=await Promise.all([ c.from('ops_solicitudes_viaticos').select(COLS).eq('id',id).single(),
      c.from('ops_viaticos_comprobantes').select('*').eq('viatico_id',id).order('creado_en',{ascending:true}),
      c.from('ops_viaticos_extra').select('*').eq('viatico_id',id).order('creado_en',{ascending:true}) ]);
    if(r.error) throw r.error; const s=r.data, t=s.tarifas||{}, comps=k.data||[], extras=x.data||[]; COMPS[id]=comps; C.det=s;
    const ep=estPagos(s), ec=s.estatus==='Pagada'?estConta(s):null; const ED=desde==='pagos'&&await puedeEditarPagos();
    const f=(k2,v)=>v===''||v==null?'':'<div class="vp2-f"><div class="vp2-k">'+k2+'</div><div class="vp2-v">'+v+'</div></div>';
    const fila=(k2,cant,monto)=>Number(monto)?'<tr><td>'+k2+(cant?' <span style="color:#9ca3af">· '+cant+'</span>':'')+'</td><td>'+din(monto)+'</td></tr>':'';
    const noDep=Math.max(0,(Number(s.total)||0)-depositoDe(s));
    const tl=[]; tl.push(['#6366f1','Solicitado por <b>'+esc(s.solicitante_nombre||s.solicitante_email||'')+'</b> · '+fh(s.creado_en)]);
    extras.forEach(e=>tl.push(['#ea580c',(/^Reembolso/.test(e.concepto||'')||e.tipo==='reembolso'?'Reembolso de <b>'+din(e.monto)+'</b> a '+esc(e.tecnico_nombre||'')+' ('+esc(String(e.concepto||'').replace(/^Reembolso:\s*/,''))+')':'Pidió <b>'+din(e.monto)+'</b> más ('+esc(e.concepto||'')+')')+': <span style="white-space:pre-line">'+esc(String(e.motivo||'').split('\n\nComprobantes')[0])+'</span> · '+fh(e.creado_en)+' — '+esc(e.estatus)+(e.autorizo?' por '+esc(e.autorizo):'')+(e.referencia_pago?' · ref. '+esc(e.referencia_pago):'')+'<div style="margin-top:4px">'+btnsExtra(e)+'</div>']));
    if(s.entregado_en) tl.push(['#16a34a','Pagado <b>'+din(s.monto_entregado)+'</b> por '+esc(s.pagado_por_nombre||s.entregado_por||'')+' ('+esc(FORMAS[s.forma_entrega]||s.forma_entrega||'')+(s.referencia_pago?', ref. '+esc(s.referencia_pago):'')+') · '+fh(s.entregado_en)]);
    comps.forEach(cp=>tl.push([cp.estatus==='Aceptado'?'#16a34a':cp.estatus==='Rechazado'?'#dc2626':'#2563eb','Comprobante <b>'+din(cp.total)+'</b> ('+esc(CATS[cp.categoria]||cp.categoria||'')+') subido por '+esc(cp.tecnico_nombre||'')+' · '+fh(cp.creado_en)+' — '+esc(cp.estatus)+(cp.revisado_por?' por '+esc(cp.revisado_por):'')]));
    (t.correcciones||[]).forEach(z=>tl.push(['#7c3aed','Corregido por <b>'+esc(z.por||'')+'</b>: '+esc((z.cambios||[]).join('; '))+(z.motivo?' — Motivo: '+esc(z.motivo):'')+' · '+fh(z.en)]));
    comps.forEach(cp=>((cp.validacion||{}).historial||[]).forEach(h=>tl.push(['#7c3aed','Comprobante de '+din(cp.total)+' editado por <b>'+esc(h.por||'')+'</b>: '+esc((h.cambios||[]).join('; '))+(h.comentario?' — “'+esc(h.comentario)+'”':'')+' · '+fh(h.en)])));
    (t.comprobantesEliminados||[]).forEach(z=>{ const k2=z.comprobante||{}; tl.push(['#dc2626','Factura de <b>'+din(k2.total)+'</b> ('+esc(CATS[k2.categoria]||k2.categoria||'')+(k2.emisor_nombre?', '+esc(k2.emisor_nombre):'')+') eliminada por <b>'+esc(z.por||'')+'</b>'+(z.comentario?' — “'+esc(z.comentario)+'”':'')+' · '+fh(z.en)]); });
    (t.ocultoHist||[]).forEach(h=>tl.push(['#475569',esc(h.accion||'')+' por <b>'+esc(h.por||'')+'</b>'+(h.motivo?' — Motivo: “'+esc(h.motivo)+'”':'')+' · '+fh(h.en)]));
    (t.comprobantesMovidos||[]).forEach(z=>tl.push(['#0891b2','Factura de <b>'+din(z.total)+'</b> ('+esc(CATS[z.categoria]||z.categoria||'')+(z.emisor?', '+esc(z.emisor):'')+') '+(z.hacia?'movida a <b>'+esc(z.hacia)+'</b>':'recibida de <b>'+esc(z.desde||'otro viático')+'</b>')+' por <b>'+esc(z.por||'')+'</b>'+(z.comentario?' — “'+esc(z.comentario)+'”':'')+' · '+fh(z.en)]));
    ((t.sobrante||{}).historial||[]).forEach(h=>tl.push(['#0e7490','Sobrante: '+esc((h.cambios||[]).join('; '))+' por <b>'+esc(h.por||'')+'</b>'+(h.comentario?' — “'+esc(h.comentario)+'”':'')+' · '+fh(h.en)]));
    if(s.cierre) tl.push(['#15803d','Cerrado · '+esc((s.cierre&&(s.cierre.por||s.cierre.cerradoPor))||'')+' '+fh(s.cierre&&(s.cierre.en||s.cierre.fecha))]);
    const bA=(ruta,txt)=>ruta?'<button class="vp2-btn" style="height:30px;font-size:11.5px" onclick="window.__vp2Archivo(\''+esc(ruta)+'\')">'+txt+'</button>':'';
    modal(
      '<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start"><div><div style="font-size:12px;color:#6b7280;font-weight:700">'+esc(s.folio)+(s.folio_servicio?' · servicio '+esc(s.folio_servicio):'')+'</div>'+
      '<div style="font-size:21px;font-weight:800;color:#111827;margin-top:2px">'+esc(s.integrantes||s.responsable_nombre||s.solicitante_nombre||'')+'</div>'+
      '<div style="font-size:13px;color:#4b5563">'+esc(s.destino||'')+(t.servicioTexto?' · '+esc(t.servicioTexto):'')+'</div></div>'+
      '<div style="display:flex;gap:8px;align-items:center">'+(ec?pill(ec.t,ec.c,ec.bg):pill(ep.t,ep.c,ep.bg))+'<button class="vp2-ib" onclick="window.__vp2Cerrar()">'+IC.cerrar+'</button></div></div>'+
      '<div class="vp2-gr">'+
        f('Sale',fl(s.fecha_salida))+f('Regresa',fl(s.fecha_regreso))+f('Días / personas',(s.dias||'—')+' día(s) · '+(s.personas||'—')+' persona(s)')+
        f('Cliente',esc(s.cliente||''))+f('Empresa que entrega',esc(s.empresa_entrega||''))+f('Empresa a la que se cobra',esc(s.empresa_cobra||s.empresa_entrega||''))+
        f('Pidió',esc(s.solicitante_nombre||s.solicitante_email||''))+f('Responsable de comprobar',esc(s.responsable_nombre||''))+f('Vehículo',esc([s.tipo_vehiculo,s.vehiculo].filter(Boolean).join(' · ')))+
        f('Hotel',esc([s.hotel_nombre,s.hotel_modo].filter(Boolean).join(' · ')))+f('Referencia del cliente',esc(t.refCliente||''))+f('Grupo de viaje',esc([s.grupo_viaje,s.rol_viaje].filter(Boolean).join(' · ')))+
      '</div>'+
      '<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:14px">'+
        '<div><div class="vp2-sec">Desglose del viaje</div><table class="vp2-tb">'+
          fila('Alimentos',[s.desayunos?s.desayunos+' desayuno(s)':'',s.comidas?s.comidas+' comida(s)':'',s.cenas?s.cenas+' cena(s)':''].filter(Boolean).join(', '),s.alimentos)+
          fila('Hospedaje',t.noches?t.noches+' noche(s)':'',s.hospedaje)+
          fila('Gasolina',s.km_sencillo?s.km_sencillo+' km sencillo'+(s.rendimiento?' · '+s.rendimiento+' km/L':'')+(s.precio_litro?' · '+din(s.precio_litro)+'/L':''):'',s.gasolina)+
          fila('Casetas','',s.casetas)+fila('Otros','',s.otros)+
          '<tr><td><b>Costo total del viaje</b></td><td>'+din(s.total)+'</td></tr>'+
          '<tr><td style="color:#15803d"><b>A depositar al técnico</b></td><td style="color:#15803d;font-size:15px">'+din(depositoDe(s))+'</td></tr>'+
          (noDep>0.5?'<tr><td style="color:#9a3412">No se deposita (lo paga la empresa directo)</td><td style="color:#9a3412">'+din(noDep)+'</td></tr>':'')+
          (Number(s.cobro_cliente)?'<tr><td style="color:#1d4ed8">Se cobra al cliente'+(t.noCobrar?' (no aplica)':'')+'</td><td style="color:#1d4ed8">'+din(s.cobro_cliente)+'</td></tr>':'')+
        '</table>'+
        (s.motivo||s.notas||s.comentario_pagos?'<div class="vp2-sec" style="margin-top:14px">Notas</div><div style="font-size:12.5px;color:#374151;line-height:1.55;background:#f9fafb;border-radius:12px;padding:10px 12px">'+
          (s.motivo?'<div><b>Motivo:</b> '+esc(s.motivo)+'</div>':'')+(s.notas?'<div><b>Notas:</b> '+esc(s.notas)+'</div>':'')+(s.comentario_pagos?'<div><b>Pagos:</b> '+esc(s.comentario_pagos)+'</div>':'')+'</div>':'')+
        '</div>'+
        '<div><div class="vp2-sec">Pago y comprobación</div>'+(t.oculto?'<div style="background:#f1f5f9;border:1px dashed #94a3b8;border-radius:10px;padding:8px 11px;font-size:12px;color:#334155;margin-bottom:8px"><b>Oculto de la vista</b> por '+esc(t.oculto.porNombre||t.oculto.por||'')+' · '+fh(t.oculto.en)+(t.oculto.motivo?'<br>Motivo: '+esc(t.oculto.motivo):'')+'<br><span style="color:#64748b">No se borró nada: sigue en el Excel y en el historial.</span></div>':'')+
          (s.entregado_en?'<div class="vp2-f" style="margin-bottom:8px"><div class="vp2-k">Depositado</div><div class="vp2-v" style="font-size:18px;color:#15803d;font-weight:800">'+din(s.monto_entregado)+'</div><div style="font-size:11.5px;color:#6b7280">'+fh(s.entregado_en)+' · '+esc(s.pagado_por_nombre||'')+'<br>'+esc(FORMAS[s.forma_entrega]||s.forma_entrega||'')+(s.referencia_pago?' · ref. '+esc(s.referencia_pago):'')+'</div>'+
            '<button class="vp2-btn" style="height:30px;font-size:11.5px;margin-top:6px" onclick="window.__vp2VerDeposito('+s.id+')">'+IC.doc+((t.depositosExtra||[]).length?' Comprobante 1':' Ver evidencia del depósito')+'</button>'+
            (t.depositosExtra||[]).map((d,i)=>' <button class="vp2-btn" title="'+esc(d.nombre||'')+'" style="height:30px;font-size:11.5px;margin-top:6px" onclick="window.__vp2Archivo(\''+esc(d.path)+'\')">'+IC.doc+' Comprobante '+(i+2)+(d.concepto?' · '+esc(d.concepto):'')+(d.monto?' · '+din(d.monto):'')+'</button>').join('')+'</div>'
            :'<div class="vp2-f" style="margin-bottom:8px"><div class="vp2-k">Depósito</div><div class="vp2-v" style="color:#b91c1c">Todavía no se deposita</div></div>')+
          (ec?'<div class="vp2-gr" style="grid-template-columns:1fr 1fr 1fr;margin:0 0 8px"><div class="vp2-f"><div class="vp2-k">Comprobado</div><div class="vp2-v" style="color:#15803d">'+din(ec.comprobado)+'</div></div><div class="vp2-f"><div class="vp2-k">Falta</div><div class="vp2-v" style="color:'+(ec.falta>0.5?'#b91c1c':'#15803d')+'">'+din(ec.falta)+'</div></div><div class="vp2-f"><div class="vp2-k">Límite</div><div class="vp2-v">'+fc(s.fecha_limite_comprobacion)+'</div></div></div>':'')+
          (ec?avanceHTML([s],'Avance por concepto',true):'')+
          (comps.length?comps.map(cp=>{ const arch=((cp.validacion||{}).archivos||[]);
            return '<div style="border:1px solid #e5e7eb;border-radius:12px;padding:9px 11px;margin-bottom:7px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b style="font-size:12.5px">'+din(cp.total)+' · '+esc(CATS[cp.categoria]||cp.categoria||'')+'</b>'+
              pill(cp.estatus,cp.estatus==='Aceptado'?'#15803d':cp.estatus==='Rechazado'?'#b91c1c':'#1d4ed8',cp.estatus==='Aceptado'?'#dcfce7':cp.estatus==='Rechazado'?'#fee2e2':'#dbeafe')+'</div>'+
              '<div style="font-size:11.5px;color:#6b7280">'+(cp.tipo==='no_deducible'?'Sin factura':'Factura')+' · '+fc(cp.fecha_comprobante)+(cp.emisor_nombre?' · '+esc(cp.emisor_nombre):'')+'</div>'+
              (cp.tipo==='factura_archivo'?'<div style="font-size:11px;color:#7c3aed;font-weight:700">Descargar el XML de esta factura del SAT.</div>':'')+
              (cp.motivo_rechazo?'<div style="font-size:11px;color:#b91c1c">Rechazado: '+esc(cp.motivo_rechazo)+'</div>':'')+dupHTML(cp,s.id)+comentariosCompHTML(cp)+
              '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">'+(arch.length?arch.map((ru,i)=>bA(ru,'Archivo '+(i+1))).join(''):bA(cp.xml_path,'XML')+bA(cp.pdf_path,'PDF')+bA(cp.foto_path,'Foto'))+
              (desde==='conta'&&!s.cierre&&cp.estatus!=='Aceptado'?'<button class="vp2-btn pri" style="height:30px;font-size:11.5px" onclick="window.__vp2Revisar('+cp.id+','+s.id+',\'Aceptado\')">Aceptar</button>':'')+
              (desde==='conta'&&!s.cierre&&cp.estatus!=='Rechazado'?'<button class="vp2-btn" style="height:30px;font-size:11.5px;color:#b91c1c" onclick="window.__vp2Revisar('+cp.id+','+s.id+',\'Rechazado\')">Rechazar</button>':'')+
              (desde==='conta'&&esConta()?'<button class="vp2-btn" style="height:30px;font-size:11.5px;border-color:#7c3aed;color:#7c3aed" onclick="window.__vp2CompEditar('+cp.id+','+s.id+',\'conta\')">'+IC.nota+' Editar / eliminar</button>':'')+
              '<button class="vp2-btn" title="Escribe una nota libre sobre esta factura; queda con tu nombre y la fecha" style="height:30px;font-size:11.5px" onclick="window.__vp2CompComentar('+cp.id+','+s.id+',\''+desde+'\')">'+svgP('M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z')+' Comentar</button>'+
              (desde==='conta'&&esConta()&&!s.cierre?'<button class="vp2-btn" title="Si esta factura es de otro técnico o de otro viático, pásala allá sin volver a capturarla" style="height:30px;font-size:11.5px;border-color:#0891b2;color:#0891b2" onclick="window.__vp2CompMover('+cp.id+','+s.id+')">'+svgP('M5 12h14M13 6l6 6-6 6')+' Mover a otro viático</button>':'')+
              (((cp.validacion||{}).historial||[]).length?'<span style="font-size:10.5px;color:#7c3aed;font-weight:700;align-self:center">Editado '+cp.validacion.historial.length+' vez/veces</span>':'')+'</div></div>'; }).join('')
            :(s.entregado_en?'<div style="font-size:12px;color:#9ca3af">El técnico todavía no sube comprobantes.</div>':''))+
        '</div></div>'+
      '<div class="vp2-sec" style="margin-top:16px">Historial</div><div class="vp2-tl">'+tl.map(a=>'<div style="--c:'+a[0]+'">'+a[1]+'</div>').join('')+'</div>'+
      (s.cierre?'<div style="background:#f1f5f9;border-radius:10px;padding:10px 12px;font-size:12.5px;color:#334155;margin-top:12px"><b>Comprobación cerrada</b> el '+fh(s.cierre.en||s.cierre.fecha)+' por '+esc(s.cierre.porNombre||s.cierre.por||'')+(s.cierre.resultadoTxt?': '+esc(s.cierre.resultadoTxt):'')+(Number(s.cierre.monto)?' · '+din(s.cierre.monto):'')+(s.cierre.nota?'<br><span style="color:#64748b">'+esc(s.cierre.nota)+'</span>':'')+'</div>':'')+
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap">'+
        (desde==='conta'&&s.entregado_en&&!s.cierre?'<button class="vp2-btn pri" title="Da por terminada la comprobación de este viático" onclick="window.__vp2AbrirCierre('+s.id+')">'+IC.ok+' Cerrar comprobación</button>':'')+
        (desde==='conta'&&s.cierre?'<button class="vp2-btn" title="Vuelve a abrir la comprobación para seguir revisando" onclick="window.__vp2Reabrir('+s.id+')">Reabrir comprobación</button>':'')+
        (desde==='conta'&&s.estatus==='Pagada'&&!s.cierre?'<button class="vp2-btn" style="border-color:#7c3aed;color:#7c3aed" onclick="window.__vp2ComprobarUrgente('+s.id+')">'+IC.doc+' Comprobar por el técnico (urgencia)</button>':'')+
        (desde==='conta'&&ec&&ec.falta>0.5&&s.responsable_email&&!s.cierre?'<button class="vp2-btn dark" onclick="window.__vp2Recordar('+s.id+')">Recordarle al técnico</button>':'')+
        (desde==='conta'&&esConta()&&s.entregado_en&&(t.sobrante||sobranteDe(s,comps).exc>0.5)?'<button class="vp2-btn" style="border-color:#0e7490;color:#0e7490" onclick="window.__vp2Sobrante('+s.id+',\'conta\')">'+IC.dinero+(t.sobrante?' Sobrante '+din(t.sobrante.monto)+' · '+esc(t.sobrante.estatus):' Capturar sobrante '+din(sobranteDe(s,comps).exc))+'</button>':'')+
        (ED?'<button class="vp2-btn" style="border-color:#7c3aed;color:#7c3aed" onclick="window.__vp2Editar('+s.id+')">'+IC.nota+' Editar / corregir</button>':'')+
        (s.estatus==='Pendiente'&&desde==='pagos'?'<button class="vp2-btn pri" onclick="window.__vp2Deposito('+s.id+')">'+IC.dinero+' Registrar depósito</button>':'')+
        (desde==='conta'&&esConta()?(t.oculto?'<button class="vp2-btn" title="Vuelve a poner este viático en las listas" style="border-color:#475569;color:#475569" onclick="window.__vp2Mostrar('+s.id+')">'+svgP('M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z')+' Volver a mostrar</button>':'<button class="vp2-btn" title="Quita este viático de las listas sin borrarlo: sigue en el Excel y en el historial" style="border-color:#475569;color:#475569" onclick="window.__vp2Ocultar('+s.id+')">'+svgP('M17.94 17.94A10 10 0 0 1 12 20c-7 0-11-8-11-8a18 18 0 0 1 5.06-5.94M9.9 4.24A9 9 0 0 1 12 4c7 0 11 8 11 8a18 18 0 0 1-2.16 3.19M1 1l22 22')+' Ocultar de la vista</button>'):'')+
        '<button class="vp2-btn" title="La hoja «Solicitud de viáticos» de este folio, lista para imprimir o guardar en PDF" style="border-color:#1D2E73;color:#1D2E73" onclick="window.__vp2PDFSolicitud('+s.id+')">'+svgP('M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z')+' Imprimir PDF</button>'+
        '<button class="vp2-btn" onclick="window.__vp2Cerrar()">Cerrar</button></div>');
  }catch(e){ modal('<div style="padding:20px;color:#b91c1c">No se pudo cargar: '+esc(e.message||e)+'</div><div style="text-align:right"><button class="vp2-btn" onclick="window.__vp2Cerrar()">Cerrar</button></div>',true); }
};

// ───────────── Calendario (compartido) ─────────────
function lunes(x){ const d=dObj(x), w=(d.getDay()+6)%7; d.setDate(d.getDate()-w); return iso(d); }
function txtSobre(c){ const h=String(c||'').replace('#',''); if(h.length!==6) return '#fff'; const L=x=>{x=parseInt(x,16)/255; return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4);}; const l=0.2126*L(h.slice(0,2))+0.7152*L(h.slice(2,4))+0.0722*L(h.slice(4,6)); return (1.05/(l+0.05))>=4.5?'#fff':'#111827'; }
function calendarioHTML(st, eventos, leyenda, prefijo){
  const H=hoy(), sel=st.dia||H, m=sel.slice(0,7), ini=lunes(m+'-01');
  const porDia={}; eventos.filter(e=>!st.ocultos[e.k]).forEach(e=>{ (porDia[e.d]=porDia[e.d]||[]).push(e); });
  let mini='<div class="vp2-mini">'+['L','M','M','J','V','S','D'].map(x=>'<div class="h">'+x+'</div>').join('');
  const semSel=lunes(sel);
  for(let i=0;i<42;i++){ const d=sumar(ini,i); if(i>=35&&d.slice(0,7)!==m) break; mini+='<div class="'+[d.slice(0,7)!==m?'o':'',d===sel?'sel':(lunes(d)===semSel&&st.vista==='semana'?'wk':''),porDia[d]?'dot':''].join(' ')+'" onclick="window.__vp2Cal(\''+prefijo+'\',\'dia\',\''+d+'\')">'+Number(d.slice(8))+'</div>'; }
  mini+='</div>';
  const side='<div class="vp2-side"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><b style="font-size:13px;text-transform:capitalize">'+MES(m)+'</b><span><button class="vp2-ib" style="width:28px;height:28px" onclick="window.__vp2Cal(\''+prefijo+'\',\'mes\',-1)">‹</button> <button class="vp2-ib" style="width:28px;height:28px" onclick="window.__vp2Cal(\''+prefijo+'\',\'mes\',1)">›</button></span></div>'+mini+
    '<div style="border-top:1px solid #f3f4f6;margin:12px 0 8px"></div><div class="vp2-k">Qué ver</div><div class="vp2-leg">'+leyenda.map(l=>'<label><input type="checkbox" '+(st.ocultos[l.k]?'':'checked')+' onchange="window.__vp2Cal(\''+prefijo+'\',\'ocultar\',\''+l.k+'\')"><span style="width:10px;height:10px;border-radius:3px;background:'+l.c+';display:inline-block"></span>'+esc(l.t)+' <span style="margin-left:auto;color:#9ca3af">'+eventos.filter(e=>e.k===l.k).length+'</span></label>').join('')+'</div></div>';
  let main;
  if(st.vista==='semana'){
    const dias=[]; for(let i=0;i<7;i++) dias.push(sumar(semSel,i));
    main='<div class="vp2-cal"><div class="vp2-gh">'+dias.map(d=>'<div class="'+(d===H?'hoy':'')+'">'+dObj(d).toLocaleDateString('es-MX',{weekday:'short'})+'<b>'+Number(d.slice(8))+'</b></div>').join('')+'</div>'+
      '<div class="vp2-gw">'+dias.map(d=>'<div class="'+(d===H?'hoy':'')+'">'+(porDia[d]||[]).map(e=>'<div class="vp2-ev" style="--c:'+e.c+';--t:'+txtSobre(e.c)+'" onclick="'+e.fn+'"><b>'+esc(e.t)+'</b><span>'+esc(e.s)+'</span><div style="font-weight:800;margin-top:3px">'+esc(e.m)+'</div></div>').join('')+'</div>').join('')+'</div></div>';
  } else {
    let cel=''; for(let i=0;i<42;i++){ const d=sumar(ini,i); if(i>=35&&d.slice(0,7)!==m) break; const ev=porDia[d]||[];
      cel+='<div class="'+(d.slice(0,7)!==m?'o ':'')+(d===H?'hoy':'')+'"><span class="dn">'+Number(d.slice(8))+'</span>'+ev.slice(0,3).map(e=>'<div class="vp2-ev m" style="--c:'+e.c+';--t:'+txtSobre(e.c)+'" onclick="'+e.fn+'"><b>'+esc(e.t)+'</b></div>').join('')+(ev.length>3?'<span class="vp2-mas" onclick="window.__vp2Cal(\''+prefijo+'\',\'semanaDe\',\''+d+'\')">+'+(ev.length-3)+' más</span>':'')+'</div>'; }
    main='<div class="vp2-cal"><div class="vp2-gh">'+['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(x=>'<div>'+x+'</div>').join('')+'</div><div class="vp2-gm">'+cel+'</div></div>';
  }
  return '<div class="vp2-bar"><div class="vp2-tabs">'+['semana','mes'].map(v=>'<button class="vp2-tab'+(st.vista===v?' on':'')+'" onclick="window.__vp2Cal(\''+prefijo+'\',\'vista\',\''+v+'\')">'+(v==='semana'?'Semana':'Mes')+'</button>').join('')+'</div>'+
    '<button class="vp2-btn" onclick="window.__vp2Cal(\''+prefijo+'\',\'dia\',\''+H+'\')">Hoy</button><span style="font-size:12.5px;color:#6b7280">Haz clic en cualquier tarjeta para ver toda su información.</span></div>'+
    '<div class="vp2-calw">'+side+main+'</div>';
}
window.__vp2Cal=function(pref,acc,v){ const st=pref==='p'?P:C;
  if(acc==='dia') st.dia=v; else if(acc==='vista') st.vista=v; else if(acc==='semanaDe'){ st.dia=v; st.vista='semana'; }
  else if(acc==='ocultar') st.ocultos[v]=!st.ocultos[v]; else if(acc==='mes'){ const d=dObj((st.dia||hoy()).slice(0,7)+'-01'); d.setMonth(d.getMonth()+v); st.dia=iso(d); }
  (pref==='p'?pintarPagos:pintarConta)(); };

// ═════════════ PAGOS ═════════════
const P={ pend:[], pagados:[], extra:[], fl:null, tab:'lista', filtro:'todos', q:'', empresa:'', mes:hoy().slice(0,7), dia:hoy(), vista:'semana', ocultos:{} };
function contPagos(){ css(); let p=document.getElementById('vp-pagos'); if(p) return p; const dash=document.getElementById('pagos-dashboard'); if(!dash||!dash.parentNode) return null;
  p=document.createElement('div'); p.id='vp-pagos'; dash.parentNode.insertBefore(p,dash); return p; }
async function cargarPagos(){ tecnicos(); const p=contPagos(); if(!p) return; p.style.display='block'; if(!P.pend.length) p.innerHTML='<div class="vp2"><div class="vp2-empty">Cargando…</div></div>';
  try{ const c=await sb(); const desde=sumar(hoy(),-120);
    const [a,b,x]=await Promise.all([ c.from('ops_solicitudes_viaticos').select(COLS).eq('estatus','Pendiente').order('fecha_salida',{ascending:true}).limit(400),
      c.from('ops_solicitudes_viaticos').select(COLS).eq('estatus','Pagada').gte('entregado_en',desde).order('entregado_en',{ascending:false}).limit(400),
      c.from('ops_viaticos_extra').select('*').order('creado_en',{ascending:false}).limit(200) ]);
    if(a.error) throw a.error; P.pend=a.data||[]; P.pagados=b.data||[]; P.extra=x.data||[]; pintarPagos(); cargarFlotilla();
    if(window.tcReembolsosSincronizar) window.tcReembolsosSincronizar();
    puedeEditarPagos().then(v=>{ if(v!==P.ed){ P.ed=v; pintarPagos(); } }); }
  catch(e){ p.innerHTML='<div class="vp2"><div class="vp2-empty" style="color:#b91c1c">No se pudieron cargar los viáticos: '+esc(e.message||e)+'</div></div>'; } }
// ── Flotilla: solicitudes de vehículos que esperan pago (mismos datos y botones que la bandeja anterior) ──
async function cargarFlotilla(){ try{ if(typeof window.__pflCargarDatos!=='function') return; const l=await window.__pflCargarDatos(); P.fl=l; }catch(e){ P.fl=[]; P.flErr=e.message||String(e); } if(document.getElementById('vp-pagos')) pintarPagos(); }
window.__vp2FlRefrescar=()=>cargarFlotilla();
const flMonto=s=>Number((s.cotizacion&&s.cotizacion.monto)||s.monto||s.montoAutorizado||0);
const flTaller=s=>(s.cotizacion&&s.cotizacion.taller)||s.tallerNombre||s.taller||'—';
function flEstado(s){ const x=typeof window.__pflSemaforo==='function'?window.__pflSemaforo(s):{label:'',tipo:''};
  if(x.tipo==='vencida') return {k:'vencida',t:'Vencida '+x.label.replace('VENCIDA ',''),c:'#b91c1c',bg:'#fee2e2'}; if(x.tipo==='hoy') return {k:'hoy',t:'Pagar hoy',c:'#c2410c',bg:'#ffedd5'};
  if(x.tipo==='proxima') return {k:'proxima',t:'Pagar '+x.label.toLowerCase(),c:'#a16207',bg:'#fef9c3'}; return s.fechaPagoProgramada?{k:'futuro',t:'Programado',c:'#1d4ed8',bg:'#dbeafe'}:{k:'sin',t:'Sin fecha de pago',c:'#475569',bg:'#f1f5f9'}; }
window.__vp2FlDetalle=function(id){ const s=(P.fl||[]).find(x=>x.id===id); if(!s) return; const e=flEstado(s);
  const f=(k,v)=>v===''||v==null?'':'<div class="vp2-f"><div class="vp2-k">'+k+'</div><div class="vp2-v">'+v+'</div></div>';
  const coms=(s.comentariosPagos||[]);
  const omit=new Set(['id','comentariosPagos','cotizacion','historial','fotos','adjuntos','evidencias']);
  const extras=Object.keys(s).filter(k=>!omit.has(k)&&['string','number','boolean'].includes(typeof s[k])&&String(s[k]).length<160&&!/^https?:|^data:/.test(String(s[k])));
  modal('<div style="display:flex;justify-content:space-between;gap:12px"><div><div style="font-size:12px;color:#6b7280;font-weight:700">Flotilla · ECO '+esc(s.vehiculoEco||'—')+'</div><div style="font-size:21px;font-weight:800;color:#111827">'+esc(s.tipo||'Servicio')+'</div><div style="font-size:13px;color:#4b5563">'+esc(s.vehiculo||s.unidad||'')+'</div></div>'+
    '<div style="display:flex;gap:8px;align-items:center">'+pill(e.t,e.c,e.bg)+'<button class="vp2-ib" onclick="window.__vp2Cerrar()">'+IC.cerrar+'</button></div></div>'+
    '<div class="vp2-gr">'+f('Monto autorizado','<span style="font-size:18px;color:#15803d;font-weight:800">'+din(flMonto(s))+'</span>')+f('Taller / proveedor',esc(flTaller(s)))+f('Fecha programada de pago',fl(s.fechaPagoProgramada))+
      f('Factura',esc(s.facturaNum||'Pendiente'))+f('Solicitó',esc(s.creadoPorNombre||s.creadoPor||''))+f('Comprobante de pago',s.comprobantePago==='(guardado)'?'Guardado (ábrelo en Flotilla)':s.comprobantePago?'<a href="'+esc(s.comprobantePago)+'" target="_blank" style="color:#2563eb;font-weight:700">Ver comprobante</a>':'Pendiente')+'</div>'+
    (s.cotizacion?'<div class="vp2-sec">Cotización</div><div class="vp2-gr">'+Object.keys(s.cotizacion).filter(k=>['string','number'].includes(typeof s.cotizacion[k])&&!/^https?:|^data:/.test(String(s.cotizacion[k]))).map(k=>f(esc(k),esc(s.cotizacion[k]))).join('')+'</div>':'')+
    '<div class="vp2-sec">Comentarios con Pagos ('+coms.length+')</div>'+(coms.length?'<div class="vp2-tl">'+coms.map(c=>'<div style="--c:#7c3aed"><b>'+esc(c.autor||'')+'</b> · '+esc(String(c.fecha||'').slice(0,16).replace('T',' '))+'<br>'+esc(c.texto||'')+'</div>').join('')+'</div>':'<div style="font-size:12px;color:#9ca3af">Sin comentarios.</div>')+
    '<details style="margin-top:12px"><summary style="font-size:12px;color:#6b7280;cursor:pointer;font-weight:700">Todos los datos de la solicitud</summary><div class="vp2-gr">'+extras.map(k=>f(esc(k),esc(s[k]))).join('')+'</div></details>'+
    '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap"><button class="vp2-btn" onclick="window.__vp2Cerrar();window._pflVerSol&&window._pflVerSol(\''+s.id+'\')">Abrir en Flotilla</button>'+
    '<button class="vp2-btn" onclick="window.__vp2Cerrar();window._pflComentarios&&window._pflComentarios(\''+s.id+'\')">Comentarios</button>'+
    '<button class="vp2-btn pri" onclick="window.__vp2Cerrar();window._pflRegistrarPago&&window._pflRegistrarPago(\''+s.id+'\')">'+IC.dinero+(s.comprobantePago?' Actualizar pago':' Registrar pago')+'</button></div>'); };
function filaViatico(s,e,derecha,fn){ const t=s.tarifas||{}; const mismo=s.fecha_salida===s.fecha_regreso;
  return '<div class="vp2-row" onclick="'+fn+'"><div><div class="vp2-name">'+esc(s.integrantes||s.solicitante_nombre||'')+'</div><div class="vp2-meta"><span>'+esc(s.folio)+'</span><span>'+IC.persona+(s.personas||1)+'</span><span>'+esc(s.empresa_entrega||'')+'</span></div></div>'+
    '<div>'+pill(e.t,e.c,e.bg)+'</div>'+
    '<div class="vp2-dates"><div><b>'+(s.fecha_salida?Number(s.fecha_salida.slice(8)):'—')+'</b><small>'+(s.fecha_salida?dObj(s.fecha_salida).toLocaleDateString('es-MX',{month:'short'}):'')+'</small></div>'+(mismo?'':'<span style="color:#9ca3af">'+IC.ruta+'</span><div><b>'+(s.fecha_regreso?Number(s.fecha_regreso.slice(8)):'—')+'</b><small>'+(s.fecha_regreso?dObj(s.fecha_regreso).toLocaleDateString('es-MX',{month:'short'}):'')+'</small></div>')+'</div>'+
    '<div><div class="vp2-k">Destino</div><div class="vp2-v" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(s.destino||'—')+'</div><div style="font-size:11px;color:#9ca3af;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(t.servicioTexto||s.cliente||'')+'</div></div>'+
    derecha+'<div><button class="vp2-note" onclick="event.stopPropagation();'+fn+'">'+IC.nota+' Ver todo</button></div></div>'; }
function pintarPagos(){ const p=contPagos(); if(!p) return; const H=hoy(), q=norm(P.q);
  const E=s=>estPagos(s), tot=a=>a.reduce((x,s)=>x+depositoDe(s),0);
  const atras=P.pend.filter(s=>E(s).k==='atrasado'||E(s).k==='hoy'), sem=P.pend.filter(s=>E(s).k==='semana'), extraAut=P.extra.filter(x=>x.estatus==='Autorizada'&&!x.auto), extraPend=P.extra.filter(x=>x.estatus==='Pendiente');
  const pagMes=P.pagados.filter(s=>String(s.entregado_en||'').slice(0,7)===P.mes);
  const empresas=[...new Set(P.pend.concat(P.pagados).map(s=>s.empresa_entrega).filter(Boolean))].sort();
  const pasa=s=>(!P.empresa||s.empresa_entrega===P.empresa)&&(!q||norm([s.folio,s.integrantes,s.destino,s.cliente,s.solicitante_nombre,s.empresa_entrega,s.referencia_pago,(s.tarifas||{}).servicioTexto].join(' ')).includes(q));
  let cuerpo='';
  if(P.tab==='lista'){
    const f=P.filtro; const l=P.pend.filter(s=>pasa(s)&&(f==='todos'||(f==='atrasado'&&(E(s).k==='atrasado'||E(s).k==='hoy'))||(f==='semana'&&E(s).k==='semana')||(f==='futuro'&&E(s).k==='futuro')));
    const chip=(k,t,n)=>'<button class="vp2-chip'+(P.filtro===k?' on':'')+'" onclick="window.__vp2P(\'filtro\',\''+k+'\')">'+t+' ('+n+')</button>';
    cuerpo='<div class="vp2-chips">'+chip('todos','Todos',P.pend.filter(pasa).length)+chip('atrasado','Ya salieron / hoy',atras.filter(pasa).length)+chip('semana','Esta semana',sem.filter(pasa).length)+chip('futuro','Más adelante',P.pend.filter(s=>pasa(s)&&E(s).k==='futuro').length)+'</div>'+
      (l.length?l.map(s=>filaViatico(s,E(s),'<div><div class="vp2-k">A depositar</div><div class="vp2-saldo" style="color:'+(E(s).k==='atrasado'?'#dc2626':'#111827')+'"><i style="background:'+E(s).c+'"></i>'+din(depositoDe(s))+'</div></div>','window.__vp2Detalle('+s.id+',\'pagos\')')).join('')
        :'<div class="vp2-empty">No hay viáticos por depositar con estos filtros.</div>');
  } else if(P.tab==='extra'){
    const l=P.extra.filter(x=>!x.auto&&(x.estatus==='Autorizada'||x.estatus==='Pendiente'||String(x.creado_en).slice(0,7)===P.mes)); // 14-dic-2026: los reembolsos automáticos van en su propia sección
    cuerpo=l.length?l.map(x=>{ const e=x.estatus==='Pendiente'?{t:'Esperando autorización',c:'#c2410c',bg:'#ffedd5'}:x.estatus==='Autorizada'?{t:'Autorizado · por depositar',c:'#1d4ed8',bg:'#dbeafe'}:x.estatus==='Pagada'?{t:'Depositado',c:'#15803d',bg:'#dcfce7'}:{t:x.estatus,c:'#6b7280',bg:'#f3f4f6'};
      return '<div class="vp2-row" style="grid-template-columns:minmax(200px,1.4fr) 190px minmax(200px,1.5fr) 140px 150px" onclick="'+(x.viatico_id?'window.__vp2Detalle('+x.viatico_id+',\'pagos\')':'')+'"><div><div class="vp2-name">'+esc(x.tecnico_nombre||'')+'</div><div class="vp2-meta"><span>'+esc(x.viatico_folio||'')+'</span><span>'+fh(x.creado_en)+'</span></div></div>'+
        '<div>'+pill(e.t,e.c,e.bg)+'</div><div><div class="vp2-k">'+esc(x.concepto||'')+'</div><div class="vp2-v">'+esc(x.motivo||'')+'</div>'+(x.autorizo?'<div style="font-size:11px;color:#9ca3af">Autorizó '+esc(x.autorizo)+'</div>':'')+'</div>'+
        '<div><div class="vp2-k">Monto</div><div class="vp2-saldo" style="color:#c2410c">'+din(x.monto)+'</div></div>'+
        '<div>'+btnsExtra(x)+(x.estatus==='Autorizada'?'<button class="vp2-btn pri" onclick="event.stopPropagation();window.__vp2ExtraPagar('+x.id+')">Ya se depositó</button>':x.referencia_pago?'<span style="font-size:11.5px;color:#6b7280">Ref. '+esc(x.referencia_pago)+'</span>':'')+(P.ed?'<button class="vp2-btn" title="Corregir monto, estado o referencia" style="height:30px;font-size:11.5px;margin-top:4px;border-color:#7c3aed;color:#7c3aed" onclick="event.stopPropagation();window.__vp2ExtraEditar('+x.id+')">Editar</button>':'')+'</div></div>'; }).join('')
      :'<div class="vp2-empty">No hay viático extra pendiente.</div>';
  } else if(P.tab==='reembolsos'){ // 14-dic-2026: módulo reembolsos.js (reembolsos automáticos de viáticos)
    cuerpo='<div id="rb-box">'+(window.tcReembolsosHTML?window.tcReembolsosHTML():'<div class="vp2-empty">Cargando reembolsos…</div>')+'</div>';
    setTimeout(()=>{ if(window.tcReembolsosAbrir) window.tcReembolsosAbrir(); },0);
  } else if(P.tab==='flotilla'){
    const l=(P.fl||[]).filter(s=>!q||norm([s.vehiculoEco,s.tipo,s.vehiculo,flTaller(s),s.creadoPorNombre,s.facturaNum].join(' ')).includes(q));
    const pag=(window.__pflPagados||[]).filter(s=>!q||norm([s.vehiculoEco,s.tipo,s.folio,flTaller(s)].join(' ')).includes(q));
    const pagadosHTML=pag.length?'<div class="vp2-sec" style="margin-top:16px">Pagados en los últimos 45 días ('+pag.length+')</div>'+pag.map(s=>'<div class="vp2-row" style="grid-template-columns:minmax(200px,1.4fr) 170px minmax(160px,1.1fr) minmax(150px,1fr) 140px 90px;opacity:.92"><div><div class="vp2-name">'+esc(s.tipo||'Servicio')+' · ECO '+esc(s.vehiculoEco||'—')+'</div><div class="vp2-meta"><span>'+esc(s.folio||'')+'</span><span>'+esc(s.estatus||'')+'</span></div></div>'+
      '<div>'+pill('Pagado '+fc(s.fechaPagoReal||s.pagadoEn),'#15803d','#dcfce7')+'</div><div><div class="vp2-k">Taller</div><div class="vp2-v">'+esc(flTaller(s))+'</div></div><div><div class="vp2-k">Factura</div><div class="vp2-v">'+esc(s.facturaNum||'—')+'</div></div>'+
      '<div><div class="vp2-k">Pagado</div><div class="vp2-saldo" style="color:#15803d"><i style="background:#16a34a"></i>'+din(s.montoPagado||0)+'</div></div><div>'+(P.ed?'<button class="vp2-btn" title="Corregir monto, factura, fecha o comprobante" style="height:30px;font-size:11.5px;border-color:#7c3aed;color:#7c3aed" onclick="event.stopPropagation();window._pflCorregirPago(\''+s.id+'\')">Corregir</button>':'')+'</div></div>').join(''):'';
    cuerpo=P.fl===null?'<div class="vp2-empty">Cargando solicitudes de Flotilla…</div>':(l.length?l.map(s=>{ const e=flEstado(s);
      return '<div class="vp2-row" style="grid-template-columns:minmax(200px,1.4fr) 170px minmax(160px,1.1fr) minmax(150px,1fr) 140px 210px" onclick="window.__vp2FlDetalle(\''+s.id+'\')">'+
        '<div><div class="vp2-name">'+esc(s.tipo||'Servicio')+' · ECO '+esc(s.vehiculoEco||'—')+'</div><div class="vp2-meta"><span>'+esc(s.vehiculo||s.unidad||'')+'</span><span>'+IC.persona+esc(s.creadoPorNombre||s.creadoPor||'')+'</span></div></div>'+
        '<div>'+pill(e.t,e.c,e.bg)+'</div><div><div class="vp2-k">Taller</div><div class="vp2-v">'+esc(flTaller(s))+'</div></div>'+
        '<div><div class="vp2-k">Pagar el</div><div class="vp2-v">'+fc(s.fechaPagoProgramada)+'</div><div style="font-size:11px;color:#9ca3af">Factura: '+esc(s.facturaNum||'pendiente')+'</div></div>'+
        '<div><div class="vp2-k">Monto</div><div class="vp2-saldo" style="color:'+(e.k==='vencida'?'#dc2626':'#111827')+'"><i style="background:'+e.c+'"></i>'+din(flMonto(s))+'</div></div>'+
        '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="vp2-btn pri" style="height:32px" onclick="event.stopPropagation();window._pflRegistrarPago(\''+s.id+'\')">'+(s.comprobantePago?'Actualizar pago':'Registrar pago')+'</button><button class="vp2-note" onclick="event.stopPropagation();window.__vp2FlDetalle(\''+s.id+'\')">'+IC.nota+' Ver todo</button></div></div>'; }).join('')
      :'<div class="vp2-empty">'+(P.flErr?'No se pudo cargar Flotilla: '+esc(P.flErr):'No hay solicitudes de Flotilla esperando pago. Aparecen aquí cuando Flotilla programa un pago.')+'</div>')+pagadosHTML;
  } else if(P.tab==='pagados'){
    const l=pagMes.filter(pasa);
    cuerpo=l.length?l.map(s=>filaViatico(s,{t:'Pagado '+fc(s.entregado_en),c:'#15803d',bg:'#dcfce7'},'<div><div class="vp2-k">Depositado</div><div class="vp2-saldo" style="color:#15803d"><i style="background:#16a34a"></i>'+din(s.monto_entregado)+'</div></div>','window.__vp2Detalle('+s.id+',\'pagos\')')).join('')
      :'<div class="vp2-empty">No hay viáticos pagados en '+MES(P.mes)+'.</div>';
  } else if(P.tab==='cruce'){ cuerpo=cruceHTML('pagos');
  } else {
    const ev=[];
    P.pend.filter(pasa).forEach(s=>{ const e=E(s); if(s.fecha_salida) ev.push({d:s.fecha_salida,k:e.k==='hoy'?'atrasado':e.k,c:e.k==='atrasado'||e.k==='hoy'?'#ef4444':e.k==='semana'?'#f59e0b':'#6366f1',t:(s.integrantes||'').split(',')[0]+' · '+s.folio,s:s.destino||'',m:'Depositar '+din(depositoDe(s)),fn:'window.__vp2Detalle('+s.id+',\'pagos\')'}); });
    P.pagados.filter(pasa).forEach(s=>ev.push({d:String(s.entregado_en).slice(0,10),k:'pagado',c:'#16a34a',t:(s.integrantes||'').split(',')[0]+' · '+s.folio,s:s.destino||'',m:'Pagado '+din(s.monto_entregado),fn:'window.__vp2Detalle('+s.id+',\'pagos\')'}));
    P.extra.filter(x=>x.estatus==='Autorizada'||x.estatus==='Pendiente').forEach(x=>ev.push({d:String(x.autorizo_en||x.creado_en).slice(0,10),k:'extra',c:'#ea580c',t:'Extra · '+(x.tecnico_nombre||''),s:x.concepto||'',m:din(x.monto),fn:x.viatico_id?'window.__vp2Detalle('+x.viatico_id+',\'pagos\')':''}));
    (P.fl||[]).forEach(s=>{ if(s.fechaPagoProgramada) ev.push({d:s.fechaPagoProgramada,k:'flotilla',c:'#0891b2',t:'ECO '+(s.vehiculoEco||'')+' · '+(s.tipo||''),s:flTaller(s),m:'Pagar '+din(flMonto(s)),fn:'window.__vp2FlDetalle(\''+s.id+'\')'}); });
    cuerpo=calendarioHTML(P,ev,[{k:'flotilla',t:'Flotilla',c:'#0891b2'},{k:'atrasado',t:'Ya salió / sale hoy',c:'#ef4444'},{k:'semana',t:'Sale esta semana',c:'#f59e0b'},{k:'futuro',t:'Por depositar',c:'#6366f1'},{k:'extra',t:'Viático extra',c:'#ea580c'},{k:'pagado',t:'Pagado',c:'#16a34a'}],'p');
  }
  // ── Diseño con menú lateral como Contabilidad, en azul y rojo de Pagos (27-nov-2026) ──
  cssConta();
  const PSECC=[['lista','Por depositar',P.pend.length,'M2 6h20v12H2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z','Viáticos aprobados que falta depositar. Haz clic en cualquiera para ver toda su información.'],
    ['extra','Viático extra',extraAut.length+extraPend.length,'M13 2L3 14h9l-1 8 10-12h-9z','Dinero adicional que se pidió durante el viaje: espera autorización o ya está listo para depositar.'],
    ['reembolsos','Reembolsos',(window.tcReembolsosPendientes?window.tcReembolsosPendientes():0),'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v10M14.5 9.5H11a1.5 1.5 0 0 0 0 3h2a1.5 1.5 0 0 1 0 3H9.5','Lo que la empresa le debe a un técnico porque pagó de su bolsa y comprobó más de lo que se le depositó. El portal lo calcula y autoriza solo cuando Contabilidad acepta sus facturas.'],
    ['flotilla','Flotilla',(P.fl||[]).length,'M1 3h15v13H1zM16 8h4l3 3v5h-7zM5.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z','Servicios de vehículos que Flotilla mandó a pagar, con su fecha programada.'],
    ['pagados','Pagados',pagMes.length,'M20 6L9 17l-5-5','Lo que ya se depositó en el mes elegido.'],
    ['cal','Calendario',null,'M3 4h18v18H3zM16 2v4M8 2v4M3 10h18','Todo lo que hay que pagar, acomodado por día.'],
    ['cruce','Cargos vs abonos',null,'M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3','Sube el auxiliar de CONTPAQi y el portal empareja cada cargo con su abono por importe exacto. Esta conciliación es solo de Pagos: no se mezcla con la de otros departamentos.']];
  const sel=PSECC.find(x=>x[0]===P.tab)||PSECC[0];
  const navBtn=([k,t,n,d])=>'<button class="'+(P.tab===k?'on':'')+'" title="'+esc(t)+'" onclick="window.__vp2P(\'tab\',\''+k+'\')">'+svgP(d)+t+(n?'<b>'+n+'</b>':'')+'</button>';
  const tarjetas='<div class="vp2-sec">Pendientes de atender</div><div class="vp2-cards">'+
      card({ico:IC.dinero,warn:atras.length?'Ya salieron sin depósito':'',wc:'#dc2626',num:din(tot(atras)),nc:atras.length?'#dc2626':'#111827',lbl:atras.length+' viático(s) atrasados o de hoy',fn:"window.__vp2P('ver','atrasado')"})+
      card({ico:IC.reloj,warn:sem.length?'Salen en los próximos 7 días':'',num:din(tot(sem)),lbl:sem.length+' viático(s) esta semana',fn:"window.__vp2P('ver','semana')"})+
      card({ico:IC.rayo,warn:extraAut.length?'Autorizado, falta depositar':extraPend.length?'Esperando autorización':'',num:din(extraAut.concat(extraPend).reduce((a,x)=>a+(Number(x.monto)||0),0)),lbl:(extraAut.length+extraPend.length)+' viático(s) extra',fn:"window.__vp2P('tab','extra')"})+
      (P.fl?card({ico:IC.ruta.replace(/20/g,'18'),warn:(P.fl.filter(s=>['vencida','hoy'].includes(flEstado(s).k)).length?'Flotilla: vencidas o de hoy':''),wc:'#dc2626',num:din(P.fl.reduce((a,s)=>a+flMonto(s),0)),lbl:P.fl.length+' pago(s) de Flotilla',fn:"window.__vp2P('tab','flotilla')"}):'')+
      card({ico:IC.ok,num:din(pagMes.reduce((a,s)=>a+(Number(s.monto_entregado)||0),0)),nc:'#15803d',lbl:pagMes.length+' pagado(s) en '+MES(P.mes),fn:"window.__vp2P('tab','pagados')"})+
    '</div>';
  const barra=(P.tab==='cal'||P.tab==='cruce'||P.tab==='reembolsos')?'':'<div class="vp2-bar"><span class="vp2-ib">'+IC.buscar+'</span><input id="vp2-pq" class="vp2-in" style="min-width:260px" placeholder="Buscar folio, técnico, destino, cliente…" value="'+esc(P.q)+'" oninput="window.__vp2P(\'q\',this.value)">'+
      '<div class="vp2-mes"><button onclick="window.__vp2P(\'mes\',-1)">‹</button><span>'+IC.cal+MES(P.mes)+'</span><button onclick="window.__vp2P(\'mes\',1)">›</button></div>'+
      '<select class="vp2-in" onchange="window.__vp2P(\'empresa\',this.value)"><option value="">Todas las empresas</option>'+empresas.map(e=>'<option '+(P.empresa===e?'selected':'')+'>'+esc(e)+'</option>').join('')+'</select>'+
      '<span style="margin-left:auto"></span><button class="vp2-btn" onclick="window.__vp2Recargar(\'p\')">↻ Actualizar</button><button class="vp2-btn" onclick="window.__vp2ExportP()">'+IC.exp+' Exportar a Excel</button><button class="vp2-btn" title="Hoja con todo el resumen del mes lista para imprimir o guardar en PDF" style="border-color:#1D2E73;color:#1D2E73" onclick="window.__vp2ResumenPDF()">'+svgP('M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z')+' Imprimir PDF</button></div>';
  p.innerHTML='<div class="vp2c pg"><nav class="vp2c-nav"><div class="marca">'+svgP('M2 6h20v12H2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z')+'Pagos</div><div class="grp">Trabajo diario</div>'+
    PSECC.slice(0,6).map(navBtn).join('')+'<div class="grp">Conciliación</div>'+PSECC.slice(6).map(navBtn).join('')+
    '<div class="pie">Aquí se depositan viáticos y pagos de Flotilla. Contabilidad recibe cada depósito con su evidencia.</div></nav>'+
    '<div class="vp2c-main vp2" style="margin:0;border-radius:0"><div class="vp2-hd"><div><div class="vp2-t">'+esc(sel[1])+'</div><div class="vp2-s">'+esc(sel[4])+'</div></div></div>'+
    (P.tab==='cruce'?'':tarjetas)+barra+cuerpo+'</div></div>';
}
window.__vp2P=function(k,v){ if(k==='mes'){ const d=dObj(P.mes+'-01'); d.setMonth(d.getMonth()+v); P.mes=iso(d).slice(0,7); }
  else if(k==='ver'){ P.tab='lista'; P.filtro=v; } else P[k]=v;
  pintarPagos(); if(k==='q'){ const i=document.getElementById('vp2-pq'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } } };
window.__vp2Recargar=t=>t==='p'?cargarPagos():cargarConta();
window.__vp2ExportP=function(){ const pag=P.tab==='pagados', l=pag?P.pagados.filter(s=>String(s.entregado_en||'').slice(0,7)===P.mes):P.pend;
  csv(pag?'viaticos_pagados':'viaticos_por_depositar',[['Folio','Integrantes','Destino','Servicio','Cliente','Empresa que entrega','Sale','Regresa','Estado','Costo del viaje','A depositar','Depositado','Pagado el','Referencia','Pidió']]
    .concat(l.map(s=>[s.folio,s.integrantes,s.destino,(s.tarifas||{}).servicioTexto||'',s.cliente,s.empresa_entrega,s.fecha_salida,s.fecha_regreso,estPagos(s).t,s.total,depositoDe(s),s.monto_entregado||'',s.entregado_en?String(s.entregado_en).slice(0,10):'',s.referencia_pago||'',s.solicitante_nombre]))); };
// ───────────── Resumen de viáticos imprimible (PDF) · 01-dic-2026 ─────────────
// Botón "Imprimir PDF" en Pagos: abre una hoja tamaño carta con todo el resumen del mes
// (por depositar, pagados, viático extra y totales por empresa) lista para imprimir o guardar en PDF.
function resumenViaticosHTML(o){
  const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const $=n=>'$'+(Number(n)||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
  const F=x=>{ if(!x) return '—'; const d=new Date(String(x).slice(0,10)+'T12:00:00'); return isNaN(d)?E(x):d.toLocaleDateString('es-MX',{day:'2-digit',month:'short'}).replace('.',''); };
  const sum=(a,f)=>a.reduce((t,x)=>t+(Number(f(x))||0),0);
  const pend=o.pend||[], pag=o.pagados||[], ext=o.extra||[];
  const atras=pend.filter(s=>s._est.k==='atrasado'||s._est.k==='hoy');
  const extPend=ext.filter(x=>x.estatus==='Autorizada'||x.estatus==='Pendiente');
  const tPend=sum(pend,s=>s._dep), tPag=sum(pag,s=>s.monto_entregado), tExt=sum(extPend,x=>x.monto);
  const dot=e=>'<span class="st"><i style="background:'+e.c+'"></i>'+E(e.t)+'</span>';
  const fechas=s=>F(s.fecha_salida)+(s.fecha_regreso&&s.fecha_regreso!==s.fecha_salida?' – '+F(s.fecha_regreso):'');
  const quien=s=>'<b>'+E(s.integrantes||s.solicitante_nombre||'—')+'</b><small>'+E(s.folio||'')+(s.empresa_entrega?' · '+E(s.empresa_entrega):'')+'</small>';
  const destino=s=>E(s.destino||'—')+'<small>'+E((s.tarifas||{}).servicioTexto||s.cliente||'')+'</small>';
  const tabla=(cab,filas,pie)=>'<table><thead><tr>'+cab.map(c=>'<th'+(c[1]?' class="r"':'')+'>'+c[0]+'</th>').join('')+'</tr></thead><tbody>'+filas.join('')+'</tbody>'+(pie?'<tfoot><tr>'+pie+'</tr></tfoot>':'')+'</table>';
  const vacio=t=>'<div class="vacio">'+t+'</div>';

  // Totales por empresa que entrega (pendiente + pagado del mes)
  const emp={}; pend.forEach(s=>{ const k=s.empresa_entrega||'Sin empresa'; (emp[k]=emp[k]||{n:0,p:0,g:0}); emp[k].n++; emp[k].p+=Number(s._dep)||0; });
  pag.forEach(s=>{ const k=s.empresa_entrega||'Sin empresa'; (emp[k]=emp[k]||{n:0,p:0,g:0}); emp[k].n++; emp[k].g+=Number(s.monto_entregado)||0; });
  const empK=Object.keys(emp).sort((a,b)=>a.localeCompare(b,'es'));

  const kpi=(t,v,s,c)=>'<div class="kpi"><div class="kt">'+t+'</div><div class="kv" style="color:'+(c||'#0f172a')+'">'+v+'</div><div class="ks">'+s+'</div></div>';
  const ahora=new Date();
  return '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Resumen de viáticos · '+E(o.mesTxt)+'</title><style>'+
  '@page{size:letter;margin:14mm 13mm 16mm}*{box-sizing:border-box}html,body{margin:0;background:#f1f5f9}'+
  'body{font-family:"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#0f172a;font-size:10.5px;line-height:1.4;-webkit-print-color-adjust:exact;print-color-adjust:exact}'+
  '.hoja{max-width:820px;margin:18px auto;background:#fff;padding:34px 38px 26px;box-shadow:0 4px 24px rgba(15,23,42,.08);border-radius:6px}'+
  '.hd{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding-bottom:14px;border-bottom:1px solid #e2e8f0;position:relative}'+
  '.hd:after{content:"";position:absolute;left:0;bottom:-1px;width:64px;height:2px;background:#E7402B}'+
  '.marca{font-size:15px;font-weight:800;letter-spacing:.06em;color:#1D2E73}.marca small{display:block;font-size:9.5px;font-weight:500;letter-spacing:0;color:#64748b;margin-top:2px}'+
  '.tit{text-align:right}.tit h1{margin:0;font-size:19px;font-weight:700;color:#0f172a;letter-spacing:-.01em}.tit div{font-size:10px;color:#64748b;margin-top:3px}'+
  '.kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:18px 0 6px}'+
  '.kpi{border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px}.kt{font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#64748b}'+
  '.kv{font-size:16px;font-weight:700;margin:3px 0 1px;font-variant-numeric:tabular-nums}.ks{font-size:9.5px;color:#94a3b8}'+
  'h2{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#1D2E73;margin:22px 0 8px;display:flex;justify-content:space-between;align-items:baseline}'+
  'h2 span{font-size:10px;font-weight:600;letter-spacing:0;text-transform:none;color:#64748b}'+
  'table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}thead{display:table-header-group}tr{page-break-inside:avoid}'+
  'th{font-size:8.5px;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:#64748b;text-align:left;padding:0 8px 6px;border-bottom:1px solid #cbd5e1}'+
  'td{padding:7px 8px;border-bottom:1px solid #f1f5f9;vertical-align:top}td small{display:block;color:#94a3b8;font-size:9px;margin-top:1px}'+
  '.r{text-align:right}td.r{font-weight:600;white-space:nowrap}tfoot td{border-top:1px solid #0f172a;border-bottom:0;font-weight:700;padding-top:8px}'+
  '.st{display:inline-flex;align-items:center;gap:5px;white-space:nowrap;font-size:9.5px;color:#334155}.st i{width:6px;height:6px;border-radius:50%;display:inline-block}'+
  '.vacio{border:1px dashed #e2e8f0;border-radius:8px;padding:12px;text-align:center;color:#94a3b8;font-size:10px}'+
  '.gran{display:flex;justify-content:space-between;align-items:center;margin-top:20px;padding:12px 16px;border-radius:8px;background:#1D2E73;color:#fff}'+
  '.gran b{font-size:15px;font-variant-numeric:tabular-nums}.gran span{font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;opacity:.85}'+
  '.firmas{display:grid;grid-template-columns:repeat(3,1fr);gap:26px;margin-top:46px;page-break-inside:avoid}.firmas div{border-top:1px solid #94a3b8;padding-top:5px;text-align:center;font-size:9.5px;color:#475569}.firmas b{display:block;color:#0f172a;font-size:10px}'+
  '.pie{display:flex;justify-content:space-between;margin-top:22px;padding-top:8px;border-top:1px solid #f1f5f9;font-size:8.5px;color:#94a3b8}'+
  '.barra{position:sticky;top:0;display:flex;justify-content:center;gap:8px;padding:10px;background:#0f172a}.barra button{font:600 12px "Segoe UI",Arial;padding:8px 18px;border-radius:6px;border:0;cursor:pointer;background:#fff;color:#0f172a}.barra button.p{background:#E7402B;color:#fff}'+
  '@media print{html,body{background:#fff}.hoja{margin:0;max-width:none;box-shadow:none;padding:0;border-radius:0}.barra{display:none}}'+
  '</style></head><body>'+
  '<div class="barra"><button class="p" onclick="window.print()">Imprimir / Guardar PDF</button><button onclick="window.close()">Cerrar</button></div>'+
  '<div class="hoja">'+
  '<div class="hd"><div class="marca">HEDMA TECNOCONTROL<small>S.A. de C.V. · Departamento de Pagos</small></div>'+
  '<div class="tit"><h1>Resumen de viáticos</h1><div>'+E(o.mesTxt.charAt(0).toUpperCase()+o.mesTxt.slice(1))+(o.empresa?' · '+E(o.empresa):' · Todas las empresas')+(o.q?' · Búsqueda: “'+E(o.q)+'”':'')+'</div></div></div>'+
  '<div class="kpis">'+
    kpi('Por depositar',$(tPend),pend.length+' viático(s)','#1D2E73')+
    kpi('Atrasados / hoy',$(sum(atras,s=>s._dep)),atras.length+' ya salieron sin depósito',atras.length?'#E7402B':'#0f172a')+
    kpi('Viático extra',$(tExt),extPend.length+' por autorizar o depositar')+
    kpi('Pagado en el mes',$(tPag),pag.length+' depósito(s)','#15803d')+
  '</div>'+
  '<h2>Por depositar <span>'+pend.length+' · '+$(tPend)+'</span></h2>'+
  (pend.length?tabla([['Técnico'],['Destino'],['Viaje'],['Estado'],['A depositar',1]],
    pend.map(s=>'<tr><td>'+quien(s)+'</td><td>'+destino(s)+'</td><td style="white-space:nowrap">'+fechas(s)+'</td><td>'+dot(s._est)+'</td><td class="r">'+$(s._dep)+'</td></tr>'),
    '<td colspan="4">Total por depositar</td><td class="r">'+$(tPend)+'</td>'):vacio('No hay viáticos por depositar.'))+
  '<h2>Pagados en '+E(o.mesTxt)+' <span>'+pag.length+' · '+$(tPag)+'</span></h2>'+
  (pag.length?tabla([['Técnico'],['Destino'],['Pagado'],['Forma / referencia'],['Depositado',1]],
    pag.map(s=>'<tr><td>'+quien(s)+'</td><td>'+destino(s)+'</td><td style="white-space:nowrap">'+F(s.entregado_en)+'<small>'+E(s.pagado_por_nombre||'')+'</small></td><td>'+E(o.formas[s.forma_entrega]||s.forma_entrega||'—')+'<small>'+(s.referencia_pago?'Ref. '+E(s.referencia_pago):'Sin referencia')+'</small></td><td class="r">'+$(s.monto_entregado)+'</td></tr>'),
    '<td colspan="4">Total pagado</td><td class="r">'+$(tPag)+'</td>'):vacio('No hubo depósitos en este mes.'))+
  (extPend.length?'<h2>Viático extra pendiente <span>'+extPend.length+' · '+$(tExt)+'</span></h2>'+tabla([['Técnico'],['Concepto'],['Estado'],['Monto',1]],
    extPend.map(x=>'<tr><td><b>'+E(x.tecnico_nombre||'—')+'</b><small>'+E(x.viatico_folio||'')+'</small></td><td>'+E(x.concepto||'')+'<small>'+E(x.motivo||'')+'</small></td><td>'+dot(x.estatus==='Pendiente'?{t:'Esperando autorización',c:'#ea580c'}:{t:'Autorizado · por depositar',c:'#2563eb'})+'</td><td class="r">'+$(x.monto)+'</td></tr>'),
    '<td colspan="3">Total viático extra</td><td class="r">'+$(tExt)+'</td>'):'')+
  (empK.length?'<h2>Totales por empresa que entrega</h2>'+tabla([['Empresa'],['Viáticos',1],['Por depositar',1],['Pagado en el mes',1]],
    empK.map(k=>'<tr><td><b>'+E(k)+'</b></td><td class="r">'+emp[k].n+'</td><td class="r">'+$(emp[k].p)+'</td><td class="r">'+$(emp[k].g)+'</td></tr>'),
    '<td>Total</td><td class="r">'+(pend.length+pag.length)+'</td><td class="r">'+$(tPend)+'</td><td class="r">'+$(tPag)+'</td>'):'')+
  '<div style="page-break-inside:avoid"><div class="gran"><span>Compromiso total del periodo (por depositar + extra + pagado)</span><b>'+$(tPend+tExt+tPag)+'</b></div>'+
  '<div class="firmas"><div><b>Elaboró</b>Departamento de Pagos</div><div><b>Revisó</b>Gerencia Administrativa</div><div><b>Autorizó</b>Dirección</div></div>'+
  '<div class="pie"><span>Generado desde el Portal Operativo Tecnocontrol por '+E(o.usuario||'')+'</span><span>'+ahora.toLocaleString('es-MX',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})+'</span></div>'+
  '</div></div><script>window.addEventListener("load",function(){setTimeout(function(){window.print();},450);});<\/script></body></html>';
}
// PDF de UNA solicitud (mismo diseño que genera Operaciones: logo y colores de la empresa, A deposita / B informativo, firmas).
window.__vp2PDFSolicitud=async function(id){
  if(typeof window.opsViaGenerarPDF!=='function'){ alert('El generador de PDF de Operaciones aún no carga. Espera unos segundos o recarga la página.'); return; }
  const w=window.open('','_blank'); if(!w){ alert('Permite ventanas emergentes para poder imprimir el PDF.'); return; }
  w.document.write('<p style="font-family:system-ui;padding:24px;color:#475569">Generando PDF…</p>');
  try{ const c=await sb(); const r=await c.from('ops_solicitudes_viaticos').select('*').eq('id',id).single(); if(r.error) throw r.error;
    const doc=window.opsViaGenerarPDF(r.data); const url=URL.createObjectURL(doc.output('blob'));
    w.location.href=url; setTimeout(()=>URL.revokeObjectURL(url),120000);
  }catch(e){ w.close(); alert('No se pudo generar el PDF: '+(e.message||e)); } };
window.__vp2ResumenPDF=function(){ const w=window.open('','_blank'); if(!w){ alert('Permite ventanas emergentes para poder imprimir el PDF.'); return; }
  const q=norm(P.q), pasa=s=>(!P.empresa||s.empresa_entrega===P.empresa)&&(!q||norm([s.folio,s.integrantes,s.destino,s.cliente,s.solicitante_nombre,s.empresa_entrega,s.referencia_pago,(s.tarifas||{}).servicioTexto].join(' ')).includes(q));
  const pend=P.pend.filter(pasa).map(s=>Object.assign({},s,{_est:estPagos(s),_dep:depositoDe(s)})).sort((a,b)=>String(a.fecha_salida||'9').localeCompare(String(b.fecha_salida||'9')));
  const pagados=P.pagados.filter(s=>String(s.entregado_en||'').slice(0,7)===P.mes&&pasa(s)).sort((a,b)=>String(a.entregado_en).localeCompare(String(b.entregado_en)));
  const extra=P.extra.filter(x=>!q||norm([x.tecnico_nombre,x.viatico_folio,x.concepto,x.motivo].join(' ')).includes(q));
  w.document.open(); w.document.write(resumenViaticosHTML({pend,pagados,extra,mesTxt:MES(P.mes),empresa:P.empresa,q:P.q,formas:FORMAS,usuario:yo().nombre})); w.document.close(); };
window.__vp2Deposito=async function(id){ const s=P.pend.find(x=>x.id===id); if(!s) return; const tecs=await tecnicos();
  const prim=norm(String(s.integrantes||'').split(/,| y /)[0]); let resp=String(s.responsable_email||'').toLowerCase();
  if(!resp){ const t=tecs.find(t=>prim&&norm(t.nombre).startsWith(prim.split(' ').slice(0,2).join(' '))); resp=t&&t.correo?String(t.correo).toLowerCase():String(s.solicitante_email||'').toLowerCase(); }
  modal('<div style="display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:18px;font-weight:800">Registrar depósito</div><div style="font-size:12.5px;color:#6b7280">'+esc(s.folio)+' · '+esc(s.integrantes||'')+' · '+esc(s.destino||'')+'</div></div><button class="vp2-ib" onclick="window.__vp2Detalle('+s.id+',\'pagos\')">'+IC.cerrar+'</button></div>'+
    '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:10px 12px;margin:12px 0;font-size:13px;color:#166534">Calculado para depositar: <b>'+din(depositoDe(s))+'</b></div>'+
    '<div class="vp2-lb">¿Cómo se entregó?</div><div style="display:flex;gap:16px;margin:6px 0 11px">'+Object.keys(FORMAS).map((k,i)=>'<label style="font-size:13px;display:flex;gap:6px;align-items:center"><input type="radio" name="vp2-forma" value="'+k+'" '+(i===0?'checked':'')+'>'+FORMAS[k]+'</label>').join('')+'</div>'+
    '<label class="vp2-lb">Monto depositado<input id="vp2-monto" type="number" min="0" step="0.01" class="vp2-fi" value="'+depositoDe(s)+'"></label>'+
    '<label class="vp2-lb">Referencia o número de operación<input id="vp2-ref" class="vp2-fi" placeholder="Ej. folio de la transferencia"></label>'+
    '<label class="vp2-lb">Evidencia del depósito (foto o PDF) <span style="color:#dc2626">*</span><input id="vp2-comp" type="file" accept="image/*,application/pdf" class="vp2-fi" style="padding:7px"></label>'+compExtrasHTML('vp2')+
    '<label class="vp2-lb">¿Quién comprueba?<select id="vp2-resp" class="vp2-fi"><option value="">— Elige —</option>'+tecs.map(t=>'<option value="'+esc(String(t.correo||'').toLowerCase())+'" data-n="'+esc(t.nombre)+'" '+(t.correo&&String(t.correo).toLowerCase()===resp?'selected':'')+'>'+esc(t.nombre)+(t.correo?'':' (sin correo)')+'</option>').join('')+'</select></label>'+
    '<label class="vp2-lb">Fecha límite para comprobar<input id="vp2-lim" type="date" class="vp2-fi" value="'+sumar(s.fecha_regreso||hoy(),3)+'"></label>'+
    '<div id="vp2-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
    '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="vp2-btn" onclick="window.__vp2Detalle('+s.id+',\'pagos\')">Cancelar</button><button id="vp2-btn" class="vp2-btn pri" onclick="window.__vp2GuardarDeposito('+s.id+')">Guardar depósito y avisar</button></div>',true); };
window.__vp2GuardarDeposito=async function(id){ const s=P.pend.find(x=>x.id===id); if(!s) return; const err=document.getElementById('vp2-err'), btn=document.getElementById('vp2-btn');
  const forma=(document.querySelector('input[name="vp2-forma"]:checked')||{}).value, monto=Number(document.getElementById('vp2-monto').value)||0;
  const ref=document.getElementById('vp2-ref').value.trim()||null, f=document.getElementById('vp2-comp').files[0], sel=document.getElementById('vp2-resp'), lim=document.getElementById('vp2-lim').value||null;
  const respEmail=sel.value||null, respNombre=sel.selectedOptions[0]?sel.selectedOptions[0].getAttribute('data-n'):null;
  if(!(monto>0)){ err.textContent='Escribe el monto depositado.'; return; } if(!f){ err.textContent='Sube la evidencia del depósito (foto o PDF).'; return; }
  if(f.size>6*1024*1024){ err.textContent='La evidencia pesa más de 6 MB; sube una foto o PDF más ligero.'; return; } if(!respNombre){ err.textContent='Elige quién comprueba.'; return; }
  const dx=leerCompExtras('vp2'); if(dx.some(x=>x.f.size>10*1024*1024)){ err.textContent='Algún comprobante adicional pesa más de 10 MB.'; return; }
  btn.disabled=true; btn.textContent='Guardando…';
  try{ const depExtra=dx.length?await subirCompExtras(await sb(),id,dx):[];
    const data=await new Promise((ok,mal)=>{ const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=()=>mal(new Error('No se pudo leer el archivo')); r.readAsDataURL(f); });
    const u=yo(), ahora=new Date().toISOString();
    const cambios={ estatus:'Pagada', forma_entrega:forma, monto_entregado:monto, entregado_en:ahora, entregado_por:u.correo, responsable_email:respEmail, responsable_nombre:respNombre, fecha_limite_comprobacion:lim,
      actualizado_en:ahora, actualizado_por:u.correo, referencia_pago:ref, pagado_por_nombre:u.nombre, comprobante_pago:data, comprobante_pago_nombre:f.name };
    if(depExtra.length) cambios.tarifas=Object.assign({},s.tarifas||{},{depositosExtra:depExtra});
    const c=await sb(); const r=await c.from('ops_solicitudes_viaticos').update(cambios).eq('id',id).eq('estatus','Pendiente').select('id');
    if(r.error) throw r.error; if(!(r.data||[]).length) throw new Error('Esta solicitud ya no está pendiente (alguien la registró o cambió). Actualiza la lista.');
    const msg='Recibiste viáticos '+s.folio+' por '+din(monto)+' ('+FORMAS[forma]+'). Comprueba subiendo fotos o PDF de tus facturas antes del '+fc(lim)+' desde la app → Comprobar viáticos.';
    const okApp=await avisoApp(respEmail,'viat_tec_entregado',msg,s); avisoPortal(respEmail,'viaticos_entregados',msg,{viaticoId:s.id});
    if(s.solicitante_email&&s.solicitante_email!==respEmail) avisoPortal(s.solicitante_email,'viaticos_pagada','Viáticos '+s.folio+' depositados a '+(respNombre||'el técnico')+'.',{viaticoId:s.id});
    const msgC='Viáticos '+s.folio+' PAGADOS: '+din(monto)+' a '+(respNombre||'el técnico')+' ('+FORMAS[forma]+(ref?', ref. '+ref:'')+'). Destino: '+(s.destino||'')+'. Comprobación a más tardar el '+fc(lim)+'. Ya está en Contabilidad.';
    (await destinatarios('viaticos_pagados',['contabilidad@tecnocontrol.com.mx'])).forEach(p=>avisoPortal(p,'viaticos_pagados',msgC,{viaticoId:s.id,modulo:'Contabilidad'}));
    modal(''); P.pend=P.pend.filter(x=>x.id!==id); P.pagados.unshift(Object.assign({},s,cambios,{comprobante_pago:undefined})); pintarPagos();
    toast(okApp?'Depósito registrado. Se avisó al técnico y pasó a Contabilidad.':'Depósito registrado y pasó a Contabilidad. El técnico no tiene correo: avísale por otro medio.');
  }catch(e){ err.textContent='No se pudo guardar: '+(e.message||e); btn.disabled=false; btn.textContent='Guardar depósito y avisar'; } };
window.__vp2ExtraPagar=async function(id){ const x=P.extra.find(v=>v.id===id); if(!x) return;
  const ref=prompt('Depósito de '+din(x.monto)+' a '+x.tecnico_nombre+'. Referencia o número de operación (opcional):',''); if(ref===null) return;
  try{ const c=await sb(), u=yo(); const r=await c.from('ops_viaticos_extra').update({estatus:'Pagada',pagado_por:u.nombre,pagado_en:new Date().toISOString(),referencia_pago:ref.trim()||null}).eq('id',id).eq('estatus','Autorizada').select('id');
    if(r.error) throw r.error; if(!(r.data||[]).length) throw new Error('Ya no está autorizada (alguien lo cambió). Actualiza.');
    if(x.tecnico_correo) avisoApp(x.tecnico_correo,'viatico_extra_pagado',x.auto?'Ya te depositaron '+din(x.monto)+' de reembolso de tus viáticos '+(x.viatico_folio||'')+' (lo que pagaste de tu bolsa).':'Ya te depositaron '+din(x.monto)+' de viático extra ('+x.concepto+'). Recuerda comprobarlo con fotos o PDF de la factura.',{id:x.viatico_id||id,folio:x.viatico_folio});
    if(x.auto&&window.tcReembolsoRevisar) window.tcReembolsoRevisar(x.viatico_id);
    x.estatus='Pagada'; x.referencia_pago=ref.trim()||null; pintarPagos(); toast('Viático extra marcado como depositado.'); }catch(e){ alert('No se pudo guardar: '+(e.message||e)); } };


// ───────────── Editar / corregir (Pagos) · 13-nov-2026 ─────────────
// Pagos y Cristy pueden corregir cualquier dato de un viático (pendiente o pagado) y del viático extra.
// Cada corrección queda en el historial de la ficha (tarifas.correcciones) con quién, cuándo y por qué.
const EDITORES_PAGOS=['pagos@tecnocontrol.com.mx','c.acosta@tecnocontrol.com.mx'];
async function puedeEditarPagos(){ const e=yo().correo; if(EDITORES_PAGOS.includes(e)) return true;
  try{ return !!(window.tcEsAdminModulo&&await window.tcEsAdminModulo('pagos')); }catch(_){ return false; } }
const EMPRESAS_V=['JOMAR','Tecnocontrol','VH Verificaciones'];
const DESGLOSE=[['alimentos','Alimentos'],['hospedaje','Hospedaje'],['gasolina','Gasolina'],['casetas','Casetas'],['otros','Otros']];
let EDV=null;
window.__vp2Editar=async function(id){ if(!(await puedeEditarPagos())){ alert('Solo Pagos y Administración pueden corregir viáticos.'); return; }
  modal('<div style="padding:30px;text-align:center;color:#6b7280">Cargando…</div>',true);
  try{ const c=await sb(); const r=await c.from('ops_solicitudes_viaticos').select(COLS).eq('id',id).single(); if(r.error) throw r.error; const s=r.data; EDV=s; const tecs=await tecnicos();
    const v=x=>x==null?'':esc(x), num=(k,lbl,extra)=>'<label class="vp2-lb">'+lbl+'<input id="vpe-'+k+'" type="number" min="0" step="0.01" class="vp2-fi" value="'+v(s[k])+'" '+(extra||'')+'></label>';
    const emp=(k,lbl)=>{ const l=EMPRESAS_V.slice(); if(s[k]&&!l.includes(s[k])) l.push(s[k]); return '<label class="vp2-lb">'+lbl+'<select id="vpe-'+k+'" class="vp2-fi"><option value="">—</option>'+l.map(e=>'<option '+(s[k]===e?'selected':'')+'>'+esc(e)+'</option>').join('')+'</select></label>'; };
    const g2='display:grid;grid-template-columns:1fr 1fr;gap:0 12px';
    modal('<div style="display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:18px;font-weight:800">Editar / corregir viático</div><div style="font-size:12.5px;color:#6b7280">'+esc(s.folio)+' · '+esc(s.integrantes||s.responsable_nombre||'')+' · '+esc(s.destino||'')+'</div></div><button class="vp2-ib" title="Cerrar" onclick="window.__vp2Detalle('+s.id+',\'pagos\')">'+IC.cerrar+'</button></div>'+
      '<div style="background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;padding:9px 12px;margin:12px 0;font-size:12.5px;color:#5b21b6">Cambia solo lo que esté mal y escribe por qué. El cambio queda guardado en el historial del viático.</div>'+
      '<div class="vp2-sec">Pago</div><div style="'+g2+'">'+
        '<label class="vp2-lb">Estado<select id="vpe-estatus" class="vp2-fi">'+['Pendiente','Pagada','Cancelada'].map(e=>'<option value="'+e+'" '+(s.estatus===e?'selected':'')+'>'+(e==='Pendiente'?'Pendiente (por depositar)':e==='Pagada'?'Pagado':'Cancelado')+'</option>').join('')+'</select></label>'+
        num('monto_entregado','Monto depositado')+
        '<label class="vp2-lb">Fecha del depósito<input id="vpe-fdep" type="date" class="vp2-fi" value="'+(s.entregado_en?String(s.entregado_en).slice(0,10):'')+'"></label>'+
        '<label class="vp2-lb">¿Cómo se entregó?<select id="vpe-forma_entrega" class="vp2-fi"><option value="">—</option>'+Object.keys(FORMAS).map(k=>'<option value="'+k+'" '+(s.forma_entrega===k?'selected':'')+'>'+FORMAS[k]+'</option>').join('')+'</select></label>'+
        '<label class="vp2-lb">Referencia o número de operación<input id="vpe-referencia_pago" class="vp2-fi" value="'+v(s.referencia_pago)+'"></label>'+
        '<label class="vp2-lb">¿Quién comprueba?<select id="vpe-resp" class="vp2-fi"><option value="">— Elige —</option>'+tecs.slice().sort((a,b)=>String(a.nombre).localeCompare(String(b.nombre))).map(t=>'<option value="'+esc(String(t.correo||'').toLowerCase())+'" data-n="'+esc(t.nombre)+'" '+((t.correo&&String(t.correo).toLowerCase()===String(s.responsable_email||'').toLowerCase())||(!s.responsable_email&&s.responsable_nombre===t.nombre)?'selected':'')+'>'+esc(t.nombre)+'</option>').join('')+'</select></label>'+
        '<label class="vp2-lb">Fecha límite para comprobar<input id="vpe-fecha_limite_comprobacion" type="date" class="vp2-fi" value="'+v(s.fecha_limite_comprobacion?String(s.fecha_limite_comprobacion).slice(0,10):'')+'"></label>'+
        '<label class="vp2-lb">Cambiar evidencia del depósito (opcional)<input id="vpe-comp" type="file" accept="image/*,application/pdf" class="vp2-fi" style="padding:7px"></label>'+
        (((s.tarifas||{}).depositosExtra||[]).length?'<div style="font-size:11.5px;color:#475569;margin:-4px 0 8px">Ya tiene '+((s.tarifas||{}).depositosExtra.length+1)+' comprobantes de depósito. Los que agregues aquí se suman.</div>':'')+compExtrasHTML('vpe')+
      '</div>'+
      '<div class="vp2-sec">Montos del viaje</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:0 12px">'+
        DESGLOSE.map(d=>num(d[0],d[1],'oninput="window.__vpeSuma()"')).join('')+num('total','Costo total del viaje')+
        num('deposito','A depositar al técnico')+num('cobro_cliente','Se cobra al cliente')+
      '</div>'+
      '<div class="vp2-sec">Datos del viaje</div><div style="'+g2+'">'+
        '<label class="vp2-lb">Destino<input id="vpe-destino" class="vp2-fi" value="'+v(s.destino)+'"></label>'+
        '<label class="vp2-lb">Cliente<input id="vpe-cliente" class="vp2-fi" value="'+v(s.cliente)+'"></label>'+
        '<label class="vp2-lb">Sale<input id="vpe-fecha_salida" type="date" class="vp2-fi" value="'+v(s.fecha_salida)+'"></label>'+
        '<label class="vp2-lb">Regresa<input id="vpe-fecha_regreso" type="date" class="vp2-fi" value="'+v(s.fecha_regreso)+'"></label>'+
        emp('empresa_entrega','Empresa que entrega')+emp('empresa_cobra','Empresa a la que se cobra')+
      '</div>'+
      '<label class="vp2-lb">Comentario de Pagos<textarea id="vpe-comentario_pagos" class="vp2-fi" rows="2">'+v(s.comentario_pagos)+'</textarea></label>'+
      '<label class="vp2-lb">¿Por qué se corrige? <span style="color:#dc2626">*</span><input id="vpe-motivo" class="vp2-fi" placeholder="Ej. se capturó $2,000 pero se depositaron $1,500"></label>'+
      '<div id="vpe-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
      '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="vp2-btn" onclick="window.__vp2Detalle('+s.id+',\'pagos\')">Cancelar</button><button id="vpe-btn" class="vp2-btn pri" onclick="window.__vp2GuardarEdicion('+s.id+')">Guardar cambios</button></div>');
  }catch(e){ modal('<div style="padding:20px;color:#b91c1c">No se pudo cargar: '+esc(e.message||e)+'</div><div style="text-align:right"><button class="vp2-btn" onclick="window.__vp2Cerrar()">Cerrar</button></div>',true); } };
window.__vpeSuma=function(){ let t=0; DESGLOSE.forEach(d=>{ t+=Number((document.getElementById('vpe-'+d[0])||{}).value)||0; }); const el=document.getElementById('vpe-total'); if(el) el.value=Math.round(t*100)/100; };
window.__vp2GuardarEdicion=async function(id){ const s=EDV; if(!s||s.id!==id) return; const err=document.getElementById('vpe-err'), btn=document.getElementById('vpe-btn');
  const val=k=>{ const el=document.getElementById('vpe-'+k); return el?el.value.trim():''; };
  const motivo=val('motivo'); if(!motivo){ err.textContent='Escribe por qué se corrige.'; return; }
  const cambios={}, lista=[];
  const NOM={estatus:'Estado',monto_entregado:'Monto depositado',forma_entrega:'Forma de entrega',referencia_pago:'Referencia',fecha_limite_comprobacion:'Fecha límite',total:'Costo total',deposito:'A depositar',cobro_cliente:'Cobro al cliente',destino:'Destino',cliente:'Cliente',fecha_salida:'Sale',fecha_regreso:'Regresa',empresa_entrega:'Empresa que entrega',empresa_cobra:'Empresa a la que se cobra',comentario_pagos:'Comentario',alimentos:'Alimentos',hospedaje:'Hospedaje',gasolina:'Gasolina',casetas:'Casetas',otros:'Otros'};
  const esNum=k=>['monto_entregado','total','deposito','cobro_cliente','alimentos','hospedaje','gasolina','casetas','otros'].includes(k);
  Object.keys(NOM).forEach(k=>{ let nv=val(k); nv=nv===''?null:(esNum(k)?Number(nv):nv); let ov=s[k]; if(k==='fecha_limite_comprobacion'&&ov) ov=String(ov).slice(0,10);
    const igual=esNum(k)?(ov==null&&nv==null)||(ov!=null&&nv!=null&&Math.abs(Number(ov)-nv)<0.005):String(ov==null?'':ov)===String(nv==null?'':nv);
    if(!igual){ cambios[k]=nv; lista.push(NOM[k]+': '+(esNum(k)?(ov==null?'—':din(ov)):(ov||'—'))+' → '+(esNum(k)?(nv==null?'—':din(nv)):(nv||'—'))); } });
  const sel=document.getElementById('vpe-resp'), rEmail=sel.value||null, rNom=sel.selectedOptions[0]&&sel.value?sel.selectedOptions[0].getAttribute('data-n'):null;
  if(rNom&&(rEmail!==(s.responsable_email||null)||rNom!==s.responsable_nombre)){ cambios.responsable_email=rEmail; cambios.responsable_nombre=rNom; lista.push('Quién comprueba: '+(s.responsable_nombre||'—')+' → '+rNom); }
  const fdep=val('fdep'), fdepOld=s.entregado_en?String(s.entregado_en).slice(0,10):'';
  if(fdep!==fdepOld){ cambios.entregado_en=fdep?fdep+'T12:00:00-06:00':null; lista.push('Fecha del depósito: '+(fdepOld||'—')+' → '+(fdep||'—')); }
  const f=document.getElementById('vpe-comp').files[0];
  if(f&&f.size>6*1024*1024){ err.textContent='La evidencia pesa más de 6 MB; sube una foto o PDF más ligero.'; return; }
  if(f) lista.push('Evidencia del depósito reemplazada');
  const dx=leerCompExtras('vpe'); if(dx.some(x=>x.f.size>10*1024*1024)){ err.textContent='Algún comprobante adicional pesa más de 10 MB.'; return; }
  if(dx.length) lista.push(dx.length===1?'Se agregó 1 comprobante de depósito':'Se agregaron '+dx.length+' comprobantes de depósito');
  const est=cambios.estatus||s.estatus;
  if(est==='Pagada'&&s.estatus!=='Pagada'){ const m=cambios.monto_entregado!=null?cambios.monto_entregado:s.monto_entregado; if(!(Number(m)>0)){ err.textContent='Para marcarlo como pagado escribe el monto depositado.'; return; } if(!cambios.entregado_en&&!s.entregado_en) cambios.entregado_en=new Date().toISOString(); if(!s.entregado_por) cambios.entregado_por=yo().correo; if(!s.pagado_por_nombre) cambios.pagado_por_nombre=yo().nombre; }
  if(est==='Pendiente'&&s.estatus==='Pagada'){ if(!confirm('Vas a regresar este viático a "Por depositar". Se borra el registro del depósito (monto, fecha y evidencia) y sale de Contabilidad. ¿Continuar?')) return;
    Object.assign(cambios,{monto_entregado:null,entregado_en:null,entregado_por:null,pagado_por_nombre:null,referencia_pago:null,comprobante_pago:null,comprobante_pago_nombre:null}); }
  if(!lista.length){ err.textContent='No cambiaste nada.'; return; }
  btn.disabled=true; btn.textContent='Guardando…';
  try{ if(f){ cambios.comprobante_pago=await new Promise((ok,mal)=>{ const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=()=>mal(new Error('No se pudo leer el archivo')); r.readAsDataURL(f); }); cambios.comprobante_pago_nombre=f.name; }
    const u=yo(), ahora=new Date().toISOString(); const tar=Object.assign({},s.tarifas||{});
    if(est==='Pendiente'&&s.estatus==='Pagada') delete tar.depositosExtra;
    if(dx.length) tar.depositosExtra=(tar.depositosExtra||[]).concat(await subirCompExtras(await sb(),id,dx));
    tar.correcciones=(tar.correcciones||[]).concat([{en:ahora,por:u.nombre||u.correo,correo:u.correo,motivo,cambios:lista}]);
    Object.assign(cambios,{tarifas:tar,actualizado_en:ahora,actualizado_por:u.correo});
    const c=await sb(); const r=await c.from('ops_solicitudes_viaticos').update(cambios).eq('id',id).select('id'); if(r.error) throw r.error; if(!(r.data||[]).length) throw new Error('No se guardó (sin permiso en la base de datos o el viático ya no existe).');
    const resumen='Viático '+s.folio+' corregido por '+(u.nombre||u.correo)+': '+lista.join('; ')+'. Motivo: '+motivo;
    if(est==='Pagada'||s.estatus==='Pagada') (await destinatarios('viaticos_pagados',['contabilidad@tecnocontrol.com.mx'])).forEach(p=>avisoPortal(p,'viaticos_corregido',resumen,{viaticoId:s.id,modulo:'Contabilidad'}));
    const tec=cambios.responsable_email||s.responsable_email; if(tec&&('monto_entregado' in cambios)&&cambios.monto_entregado!=null){ const m='Se corrigió tu viático '+s.folio+': el depósito queda en '+din(cambios.monto_entregado)+'. Comprueba con ese monto.'; avisoApp(tec,'viat_tec_corregido',m,s); avisoPortal(tec,'viaticos_corregido',m,{viaticoId:s.id}); }
    toast('Cambios guardados.'); await cargarPagos(); window.__vp2Detalle(id,'pagos');
  }catch(e){ err.textContent='No se pudo guardar: '+(e.message||e); btn.disabled=false; btn.textContent='Guardar cambios'; } };
window.__vp2ExtraEditar=function(id){ const x=P.extra.find(v=>v.id===id); if(!x) return; const v=t=>t==null?'':esc(t);
  modal('<div style="display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:18px;font-weight:800">Editar viático extra</div><div style="font-size:12.5px;color:#6b7280">'+esc(x.viatico_folio||'')+' · '+esc(x.tecnico_nombre||'')+'</div></div><button class="vp2-ib" title="Cerrar" onclick="window.__vp2Cerrar()">'+IC.cerrar+'</button></div>'+
    '<div style="height:12px"></div>'+
    '<label class="vp2-lb">Estado<select id="vpx-estatus" class="vp2-fi">'+['Pendiente','Autorizada','Pagada','Rechazada'].map(e=>'<option '+(x.estatus===e?'selected':'')+'>'+e+'</option>').join('')+(['Pendiente','Autorizada','Pagada','Rechazada'].includes(x.estatus)?'':'<option selected>'+esc(x.estatus)+'</option>')+'</select></label>'+
    '<label class="vp2-lb">Monto<input id="vpx-monto" type="number" min="0" step="0.01" class="vp2-fi" value="'+v(x.monto)+'"></label>'+
    '<label class="vp2-lb">Concepto<input id="vpx-concepto" class="vp2-fi" value="'+v(x.concepto)+'"></label>'+
    '<label class="vp2-lb">Motivo<input id="vpx-motivo" class="vp2-fi" value="'+v(x.motivo)+'"></label>'+
    '<label class="vp2-lb">Referencia del depósito<input id="vpx-ref" class="vp2-fi" value="'+v(x.referencia_pago)+'"></label>'+
    '<div id="vpx-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
    '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="vp2-btn" onclick="window.__vp2Cerrar()">Cancelar</button><button id="vpx-btn" class="vp2-btn pri" onclick="window.__vp2ExtraGuardar('+x.id+')">Guardar cambios</button></div>',true); };
window.__vp2ExtraGuardar=async function(id){ const x=P.extra.find(v=>v.id===id); if(!x) return; const err=document.getElementById('vpx-err'), btn=document.getElementById('vpx-btn'); const g=k=>document.getElementById('vpx-'+k).value.trim();
  const monto=Number(g('monto')); if(!(monto>0)){ err.textContent='Escribe el monto.'; return; }
  const cambios={estatus:g('estatus'),monto,concepto:g('concepto')||null,motivo:g('motivo')||null,referencia_pago:g('ref')||null}; const u=yo();
  if(cambios.estatus==='Pagada'&&x.estatus!=='Pagada'){ cambios.pagado_por=u.nombre; cambios.pagado_en=new Date().toISOString(); }
  btn.disabled=true; btn.textContent='Guardando…';
  try{ const c=await sb(); const r=await c.from('ops_viaticos_extra').update(cambios).eq('id',id).select('id'); if(r.error) throw r.error; if(!(r.data||[]).length) throw new Error('No se guardó (sin permiso en la base de datos).');
    Object.assign(x,cambios); modal(''); pintarPagos(); toast('Viático extra corregido.'); }catch(e){ err.textContent='No se pudo guardar: '+(e.message||e); btn.disabled=false; btn.textContent='Guardar cambios'; } };

// ═════════════ CONTABILIDAD ═════════════
const C={ secc:'inicio', concil:null, cuentas:null, banco:null, urg:null, lista:[], filtro:'pend', q:'', tab:'lista', mes:hoy().slice(0,7), dia:hoy(), vista:'mes', ocultos:{} };
function contConta(){ css(); let p=document.getElementById('vp-conta'); if(p) return p; const dash=document.getElementById('conta-dashboard'); if(!dash||!dash.parentNode) return null;
  p=document.createElement('div'); p.id='vp-conta'; dash.parentNode.insertBefore(p,dash); return p; }
async function cargarConta(){ tecnicos(); const p=contConta(); if(!p) return; p.style.display='block'; if(!C.lista.length) p.innerHTML='<div class="vp2"><div class="vp2-empty">Cargando…</div></div>';
  try{ const c=await sb(); const r=await c.from('ops_solicitudes_viaticos').select(COLS).eq('estatus','Pagada').order('entregado_en',{ascending:false}).limit(500);
    if(r.error) throw r.error; C.lista=r.data||[]; Object.keys(COMPS).forEach(k=>delete COMPS[k]);
    if(C.lista.length){ const k=await c.from('ops_viaticos_comprobantes').select('*').in('viatico_id',C.lista.map(s=>s.id)).order('creado_en',{ascending:true}); (k.data||[]).forEach(x=>{ (COMPS[x.viatico_id]=COMPS[x.viatico_id]||[]).push(x); }); }
    pintarConta(); if(C.concil===null) cargarConcil(); if(window.tcReembolsosSincronizar) window.tcReembolsosSincronizar(); }
  catch(e){ p.innerHTML='<div class="vp2"><div class="vp2-empty" style="color:#b91c1c">No se pudieron cargar los viáticos: '+esc(e.message||e)+'</div></div>'; } }
// ── Interfaz de Contabilidad (29-oct-2026): menú lateral + secciones, preparada para Aspel, CONTPAQi y bancos ──
const C_SECC=[['inicio','Inicio','M3 12l9-9 9 9M5 10v10h14V10'],['viaticos','Viáticos','M2 6h20v12H2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],['calendario','Calendario','M3 4h18v18H3zM16 2v4M8 2v4M3 10h18'],['sobrantes','Sobrantes','M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'],['reembolsos','Reembolsos','M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v10M14.5 9.5H11a1.5 1.5 0 0 0 0 3h2a1.5 1.5 0 0 1 0 3H9.5'],['seguimiento','Seguimiento general','M3 3v18h18M7 14l4-4 4 4 5-5'],['bancos','Bancos · conciliación','M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M2 21h20M12 3l9 5H3z'],['cruce','Cargos vs abonos','M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3'],['polizas','Aspel / CONTPAQi','M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8']];
function svgP(d){ return '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'; }
function cssConta(){ if(document.getElementById('vp2c-css')) return; const st=document.createElement('style'); st.id='vp2c-css'; st.textContent=`
.vp2c{display:grid;grid-template-columns:230px 1fr;gap:0;background:#f4f5f7;border-radius:18px;overflow:hidden;margin-bottom:22px;min-height:640px}
@media(max-width:1000px){.vp2c{grid-template-columns:1fr}}
.vp2c-nav{background:#2f3a36;color:#e5e7eb;padding:18px 12px;display:flex;flex-direction:column;gap:3px}
.vp2c-nav .marca{font-size:16px;font-weight:800;color:#fff;padding:2px 10px 14px;display:flex;gap:9px;align-items:center}
.vp2c-nav .grp{font-size:10.5px;letter-spacing:.8px;color:#9ca3af;font-weight:700;padding:12px 10px 6px;text-transform:uppercase}
.vp2c-nav button{display:flex;align-items:center;gap:10px;border:none;background:none;color:#e5e7eb;font-family:inherit;font-size:13px;font-weight:600;padding:9px 10px;border-radius:10px;cursor:pointer;text-align:left;width:100%}
.vp2c-nav button:hover{background:rgba(255,255,255,.07)}.vp2c-nav button.on{background:#facc15;color:#111827}
.vp2c-nav button b{margin-left:auto;background:#ef4444;color:#fff;border-radius:99px;font-size:10.5px;padding:1px 7px}
.vp2c-nav .pie{margin-top:auto;border-top:1px solid rgba(255,255,255,.1);padding-top:10px;font-size:11px;color:#9ca3af;line-height:1.5;padding-left:10px}
.vp2c-main{padding:20px 22px;min-width:0}
.vp2c-int{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}
.vp2c-int>div{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:14px}
.vp2c-tag{display:inline-block;font-size:10.5px;font-weight:800;border-radius:99px;padding:2px 9px}
.vp2c-tbl{width:100%;border-collapse:separate;border-spacing:0 6px;font-size:12.5px}.vp2c-tbl th{text-align:left;font-size:10.5px;color:#9ca3af;text-transform:uppercase;font-weight:800;padding:0 10px}
.vp2c.pg .vp2c-nav{background:#1D2E73}.vp2c.pg .vp2c-nav button.on{background:#E7402B;color:#fff}.vp2c.pg .vp2c-nav button b{background:#E7402B}.vp2c.pg .vp2c-nav button.on b{background:#fff;color:#E7402B}.vp2c.pg .vp2c-nav .grp,.vp2c.pg .vp2c-nav .pie{color:#aab4dc}
.vp2c-tbl td{background:#fff;padding:9px 10px;border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb}.vp2c-tbl td:first-child{border-left:1px solid #e5e7eb;border-radius:10px 0 0 10px}.vp2c-tbl td:last-child{border-right:1px solid #e5e7eb;border-radius:0 10px 10px 0}
`; document.head.appendChild(st); }
function pintarConta(){ const p=contConta(); if(!p) return; cssConta(); const q=norm(C.q);
  if(!C.secc) C.secc='inicio';
  const todosT=C.lista.map(s=>({s,e:estConta(s)})), ocultosL=todosT.filter(x=>ocultoDe(x.s)), todos=todosT.filter(x=>!ocultoDe(x.s)); const pasaF=(x,f)=>f==='todos'||(f==='pend'&&(x.e.k==='pend'||x.e.k==='vencido'))||x.e.k===f;
  const pasaQ=x=>!q||norm([x.s.folio,x.s.integrantes,x.s.responsable_nombre,x.s.destino,x.s.cliente,x.s.referencia_pago,x.s.empresa_entrega].join(' ')).includes(q);
  const cnt=f=>todos.filter(x=>pasaF(x,f)).length, falta=f=>todos.filter(x=>pasaF(x,f)).reduce((a,x)=>a+x.e.falta,0);
  const prox=todos.filter(x=>x.e.k==='pend'&&x.s.fecha_limite_comprobacion&&x.s.fecha_limite_comprobacion<=sumar(hoy(),7));
  const porRev=todos.reduce((a,x)=>a+x.e.porRev,0);
  const mesL=todos.filter(x=>String(x.s.entregado_en||'').slice(0,7)===C.mes);
  const tarjetas='<div class="vp2-cards">'+
      card({ico:IC.alerta.replace(/14/g,'18'),warn:cnt('vencido')?'Ya pasó su fecha límite':'',wc:'#dc2626',num:din(falta('vencido')),nc:cnt('vencido')?'#dc2626':'#111827',lbl:cnt('vencido')+' viático(s) vencido(s) sin comprobar',fn:"window.__vp2C('ver','vencido')"})+
      card({ico:IC.reloj,warn:prox.length?'Vencen en los próximos 7 días':'',num:din(prox.reduce((a,x)=>a+x.e.falta,0)),lbl:prox.length+' por vencer',fn:"window.__vp2C('ver','pend')"})+
      card({ico:IC.doc,warn:porRev?'Revisa los comprobantes':'',wc:'#2563eb',num:String(porRev),lbl:'comprobante(s) por revisar',fn:"window.__vp2C('ver','revisar')"})+
      card({ico:IC.ok,num:din(mesL.reduce((a,x)=>a+x.e.dep,0)),nc:'#15803d',lbl:mesL.length+' viático(s) pagado(s) en '+MES(C.mes),fn:"window.__vp2C('ver','todos')"})+'</div>';
  const barra=(conMes)=>'<div class="vp2-bar"><span class="vp2-ib">'+IC.buscar+'</span><input id="vp2-cq" class="vp2-in" style="min-width:240px" placeholder="Buscar folio, técnico, referencia…" value="'+esc(C.q)+'" oninput="window.__vp2C(\'q\',this.value)">'+
      (conMes?'<div class="vp2-mes"><button onclick="window.__vp2C(\'mes\',-1)">‹</button><span>'+IC.cal+MES(C.mes)+'</span><button onclick="window.__vp2C(\'mes\',1)">›</button></div>':'')+
      '<span style="margin-left:auto"></span><button class="vp2-btn" onclick="window.__vp2Recargar(\'c\')">↻ Actualizar</button><button class="vp2-btn" onclick="window.__vp2ExportC()">'+IC.exp+' Exportar a Excel</button></div>';
  let cuerpo='', titulo='', sub='';
  if(C.secc==='inicio'){
    titulo='Contabilidad'; sub='Resumen de lo que requiere tu atención: comprobación de viáticos, conciliación bancaria y el puente con Aspel y CONTPAQi.';
    const ult=(C.concil||[])[0];
    cuerpo='<div class="vp2-sec">Pendientes en los próximos 7 días</div>'+tarjetas+accionesRapidas(todos)+avanceHTML(todos.filter(x=>!x.s.cierre).map(x=>x.s),'Avance general de comprobación · viáticos abiertos')+
      '<div class="vp2-sec">Conexiones contables</div><div class="vp2c-int">'+
        '<div><div style="display:flex;justify-content:space-between;align-items:center"><b>Aspel SAE / COI</b><span class="vp2c-tag" style="background:#fef9c3;color:#a16207">Por archivo</span></div><div style="font-size:12px;color:#6b7280;margin:6px 0 10px">El portal arma las pólizas de viáticos en un archivo para importar. Aspel sigue siendo la contabilidad oficial.</div><button class="vp2-btn" onclick="window.__vp2C(\'secc\',\'polizas\')">Ir a pólizas</button></div>'+
        '<div><div style="display:flex;justify-content:space-between;align-items:center"><b>CONTPAQi</b><span class="vp2c-tag" style="background:#fef9c3;color:#a16207">Por archivo</span></div><div style="font-size:12px;color:#6b7280;margin:6px 0 10px">Mismo archivo de pólizas, con el catálogo de cuentas que captures aquí.</div><button class="vp2-btn" onclick="window.__vp2C(\'secc\',\'polizas\')">Configurar cuentas</button></div>'+
        '<div><div style="display:flex;justify-content:space-between;align-items:center"><b>Bancos</b><span class="vp2c-tag" style="background:'+(ult?'#dcfce7;color:#15803d':'#f1f5f9;color:#475569')+'">'+(ult?'Última: '+esc(ult.periodo||''):'Sin conciliar')+'</span></div><div style="font-size:12px;color:#6b7280;margin:6px 0 10px">'+(ult?esc(ult.banco||'')+' · '+ult.conciliados+' conciliados, '+ult.sin_respaldo+' sin respaldo, '+ult.sin_banco+' sin movimiento en banco.':'Sube el estado de cuenta y el portal lo cruza contra lo que se pagó.')+'</div><button class="vp2-btn" onclick="window.__vp2C(\'secc\',\'bancos\')">Conciliar</button></div>'+
      '</div>'+
      '<div class="vp2-sec" style="margin-top:18px">Viáticos que más urgen</div>'+
      (todos.filter(x=>x.e.k==='vencido'||x.e.k==='revisar').slice(0,5).map(({s,e})=>filaViatico(s,e,'<div><div class="vp2-k">Falta</div><div class="vp2-saldo" style="color:'+(e.k==='vencido'?'#dc2626':'#1d4ed8')+'"><i style="background:'+e.c+'"></i>'+din(e.falta)+'</div></div>','window.__vp2Detalle('+s.id+',\'conta\')')).join('')||'<div class="vp2-empty">Nada urgente. ¡Todo al corriente!</div>');
  } else if(C.secc==='viaticos'){
    titulo='Viáticos'; sub='Todo viático que Pagos deposita llega aquí con su evidencia. Revisa si el técnico ya comprobó, cuánto falta y si ya se venció. Si hay una urgencia, puedes comprobar tú desde la ficha del viático.';
    const l=(C.filtro==='ocultos'?ocultosL:todos).filter(x=>(C.filtro==='ocultos'||pasaF(x,C.filtro))&&pasaQ(x));
    const chip=(f,t)=>'<button class="vp2-chip'+(C.filtro===f?' on':'')+'" onclick="window.__vp2C(\'filtro\',\''+f+'\')">'+t+' ('+cnt(f)+')</button>';
    cuerpo=tarjetas+accionesRapidas(todos)+avanceHTML(l.map(x=>x.s),C.filtro==='ocultos'?'Avance de los viáticos ocultos':'Avance de comprobación · lo que ves en la lista de abajo')+barra(true)+'<div class="vp2-chips">'+chip('pend','Pendientes')+chip('vencido','Vencidos')+chip('revisar','Por revisar')+chip('comprobado','Comprobados')+chip('cerrado','Cerrados')+chip('todos','Todos')+(ocultosL.length||C.filtro==='ocultos'?'<button class="vp2-chip'+(C.filtro==='ocultos'?' on':'')+'" title="Viáticos que un administrador quitó de la vista. Siguen en el Excel y en el historial." onclick="window.__vp2C(\'filtro\',\'ocultos\')">Ocultos ('+ocultosL.length+')</button>':'')+'</div>'+
      (l.length?l.map(({s,e})=>filaViatico(s,e,'<div><div class="vp2-k">Falta comprobar</div><div class="vp2-saldo" style="color:'+(e.falta>0.5?(e.k==='vencido'?'#dc2626':'#111827'):'#15803d')+'"><i style="background:'+e.c+'"></i>'+din(e.falta)+'</div><div style="font-size:11px;color:#9ca3af">de '+din(e.dep)+' · límite '+fc(s.fecha_limite_comprobacion)+'</div></div>','window.__vp2Detalle('+s.id+',\'conta\')')).join('')
        :'<div class="vp2-empty">No hay viáticos en este filtro.</div>');
  } else if(C.secc==='calendario'){
    titulo='Calendario'; sub='Fechas límite de comprobación y días de pago. Haz clic en cualquier tarjeta para ver toda su información.';
    const CC={vencido:'#b91c1c',pend:'#d97706',revisar:'#1d4ed8',comprobado:'#15803d',cerrado:'#475569',pagado:'#7c3aed'};
    const ev=[]; todos.filter(pasaQ).forEach(({s,e})=>{ if(s.fecha_limite_comprobacion) ev.push({d:s.fecha_limite_comprobacion,k:e.k,c:CC[e.k]||e.c,t:(s.responsable_nombre||s.integrantes||'').split(',')[0]+' · '+s.folio,s:'Límite para comprobar',m:e.falta>0.5?'Falta '+din(e.falta):e.t,fn:'window.__vp2Detalle('+s.id+',\'conta\')'});
      if(s.entregado_en) ev.push({d:String(s.entregado_en).slice(0,10),k:'pagado',c:CC.pagado,t:'Pagado · '+s.folio+' · '+(e.k==='pend'?'Sin comprobar':e.k==='vencido'?'Vencido':e.t),s:s.responsable_nombre||'',m:din(s.monto_entregado)+' · '+e.t,fn:'window.__vp2Detalle('+s.id+',\'conta\')'}); });
    cuerpo=calendarioHTML(C,ev,[{k:'vencido',t:'Vencido sin comprobar',c:CC.vencido},{k:'pend',t:'Pendiente de comprobar',c:CC.pend},{k:'revisar',t:'Por revisar',c:CC.revisar},{k:'comprobado',t:'Comprobado',c:CC.comprobado},{k:'cerrado',t:'Cerrado',c:CC.cerrado},{k:'pagado',t:'Día en que se pagó',c:CC.pagado}],'c');
  } else if(C.secc==='sobrantes'){ titulo='Sobrantes'; sub='Cuando un técnico comprueba más de lo que se le depositó, la diferencia es un sobrante: la empresa se lo debe. Captúralo, destínalo a una cuenta de acreedor y márcalo como saldado cuando se le pague.'; cuerpo=sobrantesHTML();
  } else if(C.secc==='reembolsos'){ titulo='Reembolsos'; sub='Los mismos reembolsos que ve Pagos: lo que la empresa le debe a un técnico porque comprobó más de lo depositado. Aquí es solo consulta; Pagos marca cuando ya se depositó.'; // 15-dic-2026
    cuerpo='<div class="rb-box" data-solover="1">'+(window.tcReembolsosHTML?window.tcReembolsosHTML():'<div class="vp2-empty">Cargando reembolsos…</div>')+'</div>';
    setTimeout(()=>{ if(window.tcReembolsosAbrir) window.tcReembolsosAbrir(); },0);
  } else if(C.secc==='seguimiento'){ titulo='Seguimiento general'; sub='Las mismas vistas de Operaciones, para consulta: todos los viáticos por etapa (desde que se piden), quién debe comprobar y qué falta por empresa. Haz clic en cualquiera para ver su ficha.'; cuerpo=segHTML();
  } else if(C.secc==='bancos'){ titulo='Bancos · conciliación'; sub='Sube el estado de cuenta del banco (Excel, XML o CSV) y el portal lo cruza contra los depósitos registrados: qué movimientos sí tienen respaldo, cuáles salieron del banco sin registro en el portal y cuáles se registraron pero no aparecen en el banco.'; cuerpo=bancosHTML();
  } else if(C.secc==='cruce'){ titulo='Cargos vs abonos'; sub='Sube el auxiliar de CONTPAQi para emparejar cargos con abonos, o compara dos archivos distintos (ej. estado de cuenta del banco contra Aspel SAE) para ver qué está en uno y no en el otro.'; cuerpo=cruceHTML('conta');
  } else { titulo='Aspel / CONTPAQi'; sub='Pólizas de los viáticos listas para importar. Captura una vez tu catálogo de cuentas; el archivo sale con cargos y abonos cuadrados. Revisa siempre antes de importar.'; cuerpo=polizasHTML(); }
  const pend=cnt('vencido')+porRev, sobP=sobPendientes();
  p.innerHTML='<div class="vp2c"><nav class="vp2c-nav"><div class="marca">'+svgP('M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6')+'Contabilidad</div><div class="grp">Trabajo diario</div>'+
    C_SECC.slice(0,6).map(([k,t,d])=>{ const rbN=k==='reembolsos'&&window.tcReembolsosPendientes?window.tcReembolsosPendientes():0; return '<button class="'+(C.secc===k?'on':'')+'"'+(k==='reembolsos'?' title="Reembolsos"':'')+' onclick="window.__vp2C(\'secc\',\''+k+'\')">'+svgP(d)+t+(k==='viaticos'&&pend?'<b>'+pend+'</b>':'')+(k==='sobrantes'&&sobP?'<b>'+sobP+'</b>':'')+(rbN?'<b>'+rbN+'</b>':'')+'</button>'; }).join('')+
    '<div class="grp">Cierre y auditoría</div>'+C_SECC.slice(6).map(([k,t,d])=>'<button class="'+(C.secc===k?'on':'')+'" onclick="window.__vp2C(\'secc\',\''+k+'\')">'+svgP(d)+t+'</button>').join('')+
    '<div class="pie">Aspel es la contabilidad oficial. El portal captura, da seguimiento y entrega archivos listos para importar.</div></nav>'+
    '<div class="vp2c-main vp2" style="margin:0;border-radius:0"><div class="vp2-hd"><div><div class="vp2-t">'+esc(titulo)+'</div><div class="vp2-s">'+esc(sub)+'</div></div></div>'+cuerpo+'</div></div>';
}
window.__vp2C=function(k,v){ if(k==='mes'){ const d=dObj(C.mes+'-01'); d.setMonth(d.getMonth()+v); C.mes=iso(d).slice(0,7); C.dia=C.mes+'-01'; }
  else if(k==='ver'){ C.secc='viaticos'; C.filtro=v; } else if(k==='persona'){ C.secc='viaticos'; C.filtro='pend'; C.q=v; } else C[k]=v;
  if(k==='secc'||k==='segTab'||k==='segEt') C.segN=50; if(k==='sobF') C.sobN=50;
  if(k==='secc'&&(v==='bancos'||v==='inicio')) cargarConcil(); if(k==='secc'&&v==='polizas') cargarCuentas();
  pintarConta(); if(k==='q'){ const i=document.getElementById('vp2-cq'); if(i){ i.focus(); i.setSelectionRange(i.value.length,i.value.length); } } };

// ── Bancos: conciliación contra estado de cuenta ──
async function cargarConcil(){ try{ const c=await sb(); const r=await c.from('conta_conciliaciones').select('id,banco,cuenta,periodo,archivo_nombre,movimientos,conciliados,sin_respaldo,sin_banco,hecho_por,creado_en').order('creado_en',{ascending:false}).limit(20); C.concil=r.data||[]; }catch(e){ C.concil=[]; } if(C.secc==='bancos'||C.secc==='inicio') pintarConta(); }
function leerCSV(txt){ const filas=[]; let f=[],v='',q=false; for(let i=0;i<txt.length;i++){ const ch=txt[i];
    if(q){ if(ch==='"'&&txt[i+1]==='"'){v+='"';i++;} else if(ch==='"') q=false; else v+=ch; }
    else if(ch==='"') q=true; else if(ch===','||ch===';'||ch==='\t'){ f.push(v); v=''; } else if(ch==='\n'||ch==='\r'){ if(ch==='\r'&&txt[i+1]==='\n') i++; f.push(v); filas.push(f); f=[]; v=''; } else v+=ch; }
  if(v!==''||f.length){ f.push(v); filas.push(f); } return filas.filter(r=>r.some(x=>String(x).trim()!=='')); }
const numMX=v=>{ const t=String(v||'').replace(/[$\s]/g,''); if(!t) return 0; const n=Number(t.replace(/,/g,'')); return isNaN(n)?0:n; };
function fechaMX(v){ const t=String(v||'').trim(); let m=t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); if(m) return m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
  m=t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/); if(m){ const y=m[3].length===2?'20'+m[3]:m[3]; return y+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'); }
  const MESES={ene:1,feb:2,mar:3,abr:4,may:5,jun:6,jul:7,ago:8,sep:9,oct:10,nov:11,dic:12}; m=norm(t).match(/^(\d{1,2})[\s\/\-]([a-z]{3})[a-z]*[\s\/\-](\d{2,4})/); if(m&&MESES[m[2]]){ const y=m[3].length===2?'20'+m[3]:m[3]; return y+'-'+String(MESES[m[2]]).padStart(2,'0')+'-'+m[1].padStart(2,'0'); } return ''; }
function bancosHTML(){ const b=C.banco||{};
  let h='<div class="vp2c-int" style="margin-bottom:14px"><div style="grid-column:1/-1"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">'+
    '<label class="vp2-lb">Banco<input id="vp2b-banco" class="vp2-fi" style="margin-bottom:0;width:170px" value="'+esc(b.banco||'')+'" placeholder="Ej. BBVA, Banorte"></label>'+
    '<label class="vp2-lb">Cuenta<input id="vp2b-cuenta" class="vp2-fi" style="margin-bottom:0;width:150px" value="'+esc(b.cuenta||'')+'" placeholder="Últimos 4 dígitos"></label>'+
    '<label class="vp2-lb">Estado de cuenta (Excel, XML o CSV)<input id="vp2b-file" type="file" accept=".xlsx,.xls,.xlsm,.xml,.csv,.txt" class="vp2-fi" style="margin-bottom:0;padding:7px;width:260px" onchange="window.__vp2BLeer(this)"></label>'+
    '<span style="font-size:11.5px;color:#6b7280;max-width:360px">Sube el archivo tal como lo descargas (Excel, XML o CSV), sin convertirlo. Debe traer fecha, descripción y cargo/abono o importe.</span></div></div></div>';
  if(b.filas){ const enc=b.filas[0]||[]; const op=i=>'<option value="">—</option>'+enc.map((x,j)=>'<option value="'+j+'" '+(i===j?'selected':'')+'>'+esc(x||('Columna '+(j+1)))+'</option>').join('');
    h+='<div class="vp2c-int" style="margin-bottom:14px"><div style="grid-column:1/-1"><b style="font-size:13px">1. ¿Qué columna es cada dato?</b> <span style="font-size:12px;color:#6b7280">('+(b.filas.length-1)+' movimientos leídos de '+esc(b.nombre)+')</span><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">'+
      [['fecha','Fecha'],['desc','Descripción'],['cargo','Cargo / retiro'],['abono','Abono / depósito'],['importe','Importe (si viene en una sola columna)'],['ref','Referencia']].map(([k,t])=>'<label class="vp2-lb">'+t+'<select class="vp2-fi" style="margin-bottom:0;width:180px" onchange="window.__vp2BCol(\''+k+'\',this.value)">'+op(b.col[k])+'</select></label>').join('')+
      '</div><div style="margin-top:10px;display:flex;gap:8px"><button class="vp2-btn pri" onclick="window.__vp2BConciliar()">2. Conciliar</button><span style="font-size:11.5px;color:#6b7280;align-self:center">Se cruzan los retiros del banco contra depósitos de viáticos y viático extra (mismo monto, ±5 días; la referencia ayuda a confirmar).</span></div></div></div>';
  }
  if(b.res){ const r=b.res; const tabla=(tit,col,l,cols)=>'<div class="vp2-sec" style="color:'+col+'">'+tit+' ('+l.length+')</div>'+(l.length?'<table class="vp2c-tbl"><tr>'+cols.map(c=>'<th>'+c[0]+'</th>').join('')+'</tr>'+l.slice(0,300).map(x=>'<tr>'+cols.map(c=>'<td>'+c[1](x)+'</td>').join('')+'</tr>').join('')+'</table>':'<div class="vp2-empty" style="padding:14px">Ninguno.</div>');
    h+='<div class="vp2-cards">'+card({ico:IC.ok,num:String(r.ok.length),nc:'#15803d',lbl:'movimientos conciliados'})+card({ico:IC.alerta.replace(/14/g,'18'),warn:r.sinResp.length?'Salió dinero sin registro en el portal':'',wc:'#dc2626',num:String(r.sinResp.length),nc:r.sinResp.length?'#dc2626':'#111827',lbl:'retiros sin respaldo · '+din(r.sinResp.reduce((a,x)=>a+x.monto,0))})+
      card({ico:IC.reloj,warn:r.sinBanco.length?'Registrado pero no aparece en el banco':'',num:String(r.sinBanco.length),lbl:'pagos sin movimiento · '+din(r.sinBanco.reduce((a,x)=>a+x.monto,0))})+'</div>'+
      '<div class="vp2-bar"><button class="vp2-btn pri" onclick="window.__vp2BGuardar()">Guardar conciliación</button><button class="vp2-btn" onclick="window.__vp2BExport()">'+IC.exp+' Exportar resultado</button></div>'+
      tabla('Retiros del banco sin respaldo en el portal','#b91c1c',r.sinResp,[['Fecha',x=>fc(x.fecha)],['Descripción',x=>esc(x.desc)],['Referencia',x=>esc(x.ref)],['Monto',x=>'<b>'+din(x.monto)+'</b>']])+
      tabla('Pagos registrados que no aparecen en el banco','#a16207',r.sinBanco,[['Folio',x=>'<a href="#" onclick="event.preventDefault();'+(x.viaId?'window.__vp2Detalle('+x.viaId+',\'conta\')':'')+'" style="color:#1d4ed8;font-weight:700">'+esc(x.folio)+'</a>'],['Para',x=>esc(x.quien)],['Pagado',x=>fc(x.fecha)],['Referencia',x=>esc(x.ref)],['Monto',x=>'<b>'+din(x.monto)+'</b>']])+
      tabla('Conciliados','#15803d',r.ok,[['Banco',x=>fc(x.b.fecha)+' · '+esc(x.b.desc)],['Portal',x=>esc(x.p.folio)+' · '+esc(x.p.quien)],['Monto',x=>'<b>'+din(x.b.monto)+'</b>'],['Cómo',x=>esc(x.como)]]);
  }
  h+='<div class="vp2-sec" style="margin-top:18px">Conciliaciones guardadas</div>'+((C.concil||[]).length?'<table class="vp2c-tbl"><tr><th>Fecha</th><th>Banco</th><th>Periodo</th><th>Archivo</th><th>Conciliados</th><th>Sin respaldo</th><th>Sin banco</th><th>Hizo</th></tr>'+
    C.concil.map(x=>'<tr><td>'+fh(x.creado_en)+'</td><td>'+esc(x.banco||'')+' '+esc(x.cuenta||'')+'</td><td>'+esc(x.periodo||'')+'</td><td>'+esc(x.archivo_nombre||'')+'</td><td>'+x.conciliados+'</td><td style="color:#b91c1c;font-weight:700">'+x.sin_respaldo+'</td><td style="color:#a16207;font-weight:700">'+x.sin_banco+'</td><td>'+esc(x.hecho_por||'')+'</td></tr>').join('')+'</table>':'<div class="vp2-empty" style="padding:14px">Todavía no hay conciliaciones guardadas.</div>');
  return h; }
function celdaTabla(v){ if(v==null) return ''; if(v instanceof Date){ if(isNaN(v)) return ''; const d=new Date(v.getTime()+60000); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); } return String(v); }
function idxEncabezado(filas){ for(let i=0;i<Math.min(filas.length,80);i++){ const r=(filas[i]||[]).map(x=>norm(String(x||''))); if(r.some(x=>/fecha/.test(x)) && r.some(x=>/cargo|abono|retiro|deposito|importe|monto|debe|haber|debito|credito/.test(x))) return i; } return -1; }
function recortarEncabezado(filas){ filas=(filas||[]).map(r=>(r||[]).map(celdaTabla)).filter(r=>r.some(x=>String(x).trim()!=='')); const h=idxEncabezado(filas); return h>0?filas.slice(h):filas; }
function hojaConMovimientos(wb){ let mejor=null, pts=-1; wb.SheetNames.forEach(n=>{ const filas=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:'',blankrows:false}).map(r=>r.map(celdaTabla)); const p=(idxEncabezado(filas)>=0?1e7:0)+filas.length; if(p>pts){ pts=p; mejor=filas; } }); return mejor||[]; }
function leerXMLFilas(txt){ const doc=new DOMParser().parseFromString(txt,'application/xml'); if(doc.getElementsByTagName('parsererror').length) throw new Error('El XML no es válido.');
  const cnt={}; const todos=doc.getElementsByTagName('*'); for(let i=0;i<todos.length;i++){ const k=todos[i].tagName; cnt[k]=(cnt[k]||0)+1; }
  let best=null, bestN=0; Object.keys(cnt).forEach(k=>{ const n=cnt[k]; if(n<2) return; const el=doc.getElementsByTagName(k)[0]; const campos=el.attributes.length+[...el.children].filter(c=>!c.children.length).length; if(campos>=2&&n>bestN){ best=k; bestN=n; } });
  if(!best) return [];
  const regs=[...doc.getElementsByTagName(best)].map(el=>{ const o={}; [...el.attributes].forEach(a=>{ o[a.name]=a.value; }); [...el.children].forEach(c=>{ if(!c.children.length) o[c.tagName.replace(/^.*:/,'')]=c.textContent.trim(); }); return o; });
  const enc=[]; regs.forEach(o=>Object.keys(o).forEach(k=>{ if(!enc.includes(k)) enc.push(k); }));
  return [enc].concat(regs.map(o=>enc.map(k=>o[k]==null?'':o[k]))); }
async function leerArchivoTabla(f){ const buf=new Uint8Array(await f.arrayBuffer()); const ext=(f.name.split('.').pop()||'').toLowerCase();
  const esZip=buf[0]===0x50&&buf[1]===0x4B, esOLE=buf[0]===0xD0&&buf[1]===0xCF; let filas;
  if(esZip||esOLE||['xlsx','xls','xlsm','xlsb','ods'].includes(ext)){ if(!window.XLSX) throw new Error('No cargó el lector de Excel. Recarga la página e intenta de nuevo.'); filas=hojaConMovimientos(XLSX.read(buf,{type:'array',cellDates:true})); }
  else { let txt=new TextDecoder('utf-8').decode(buf); if(txt.includes('�')) txt=new TextDecoder('windows-1252').decode(buf); txt=txt.replace(/^﻿/,'');
    if(ext==='xml'||/^\s*<(\?xml|[A-Za-z])/.test(txt)){ if(/urn:schemas-microsoft-com:office:spreadsheet/.test(txt)&&window.XLSX) filas=hojaConMovimientos(XLSX.read(txt,{type:'string',cellDates:true})); else filas=leerXMLFilas(txt); }
    else filas=leerCSV(txt); }
  return recortarEncabezado(filas); }
window.__vp2BLeer=async function(inp){ const f=inp.files[0]; if(!f) return; let filas=[];
  try{ filas=await leerArchivoTabla(f); }catch(e){ console.error(e); alert('No pude leer el archivo: '+(e.message||e)); inp.value=''; return; }
  if(filas.length<2){ alert('El archivo no trae movimientos reconocibles. Verifica que sea el estado de cuenta en Excel, XML o CSV.'); inp.value=''; return; }
    const enc=filas[0].map(x=>norm(String(x||''))), busca=re=>enc.findIndex(x=>re.test(x));
    C.banco={ banco:document.getElementById('vp2b-banco').value, cuenta:document.getElementById('vp2b-cuenta').value, nombre:f.name, filas,
      col:{ fecha:busca(/fecha/), desc:busca(/desc|concepto|movimiento|detalle/), cargo:busca(/cargo|retiro|debito|egreso|^debe/), abono:busca(/abono|deposito|credito|ingreso|^haber/), importe:busca(/^importe|^monto/), ref:busca(/refer|folio|clave/) } };
    Object.keys(C.banco.col).forEach(k=>{ if(C.banco.col[k]<0) C.banco.col[k]=null; }); pintarConta(); };
// ── Cargos vs abonos (CONTPAQi) · 26-nov-2026: empareja 1 a 1 por importe exacto, revisión por cuenta como el Excel de referencia ──
// Cargos vs abonos: cada departamento (Contabilidad, Pagos, Egresos, Ingresos) tiene su propia conciliación, independiente de las demás (27-nov-2026)
const CRS={}; function crEstado(k){ return CRS[k]||(CRS[k]={ cuentas:null, nombre:'', sel:0, tab:'cargos', q:'', n:200, cargando:false, abierto:false }); }
let CR=crEstado('conta'), CRK='conta';
function crUsar(k){ CRK=k||'conta'; CR=crEstado(CRK); return CR; }
function crPintar(k){ crUsar(k); if(k==='pagos') pintarPagos(); else if(k==='egresos'||k==='ingresos') pintarCruceDep(k); else pintarConta(); }
const crMon=n=>'$'+(Number(n)||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
const crRef=s=>String(s||'').toUpperCase().replace(/^F-?/,'').replace(/[^A-Z0-9]/g,'');
function crFechaTxt(f){ if(!f) return ''; const M=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']; const p=f.split('-'); return p[2]+'/'+(M[Number(p[1])-1]||p[1])+'/'+p[0]; }
function crBloques(filas){ const enc=filas[0].map(x=>norm(String(x||''))); const bloques=[]; let ini=0;
  for(let i=0;i<=enc.length;i++){ if(i===enc.length||enc[i]===''){ if(i>ini) bloques.push([ini,i]); ini=i+1; } }
  const res={abono:null,cargo:null};
  bloques.forEach(([a,b])=>{ const det={}; let ca=null,cc=null;
    for(let i=a;i<b;i++){ const h=enc[i];
      if(/abono|haber|deposito|credito/.test(h)){ if(ca==null) ca=i; }
      else if(/cargo|debe|retiro|debito/.test(h)){ if(cc==null) cc=i; }
      else if(/fecha/.test(h)){ if(det.fecha==null) det.fecha=i; }
      else if(/tipo/.test(h)){ if(det.tipo==null) det.tipo=i; }
      else if(/refer/.test(h)){ if(det.ref==null) det.ref=i; }
      else if(/concepto|desc|proveedor|nombre/.test(h)){ if(det.concepto==null) det.concepto=i; }
      else if(/^num|^no\b|poliza|folio/.test(h)){ if(det.num==null) det.num=i; } }
    if(ca!=null&&!res.abono) res.abono=Object.assign({monto:ca},det);
    if(cc!=null&&!res.cargo) res.cargo=Object.assign({monto:cc},det); });
  return res; }
function crMovs(filas,cols,lado){ if(!cols) return []; const out=[]; const v=(f,k)=>cols[k]!=null?String(f[cols[k]]==null?'':f[cols[k]]).trim():'';
  for(let r=1;r<filas.length;r++){ const f=filas[r]; const m=Math.round(Math.abs(numMX(f[cols.monto]))*100)/100; if(!m) continue;
    const fecha=cols.fecha!=null?fechaMX(f[cols.fecha]):''; const concepto=v(f,'concepto');
    if(!fecha&&/total|saldo|suma/.test(norm(f.join(' ')))) continue;
    out.push({lado,fecha,tipo:v(f,'tipo'),num:v(f,'num'),concepto,ref:v(f,'ref'),monto:m}); }
  return out; }
function crEmparejar(abonos,cargos){ const key=x=>Math.round(x.monto*100); const gA={},gC={};
  abonos.forEach(x=>{ (gA[key(x)]=gA[key(x)]||[]).push(x); }); cargos.forEach(x=>{ (gC[key(x)]=gC[key(x)]||[]).push(x); });
  const pares=[], sa=[], sc=[], porF=(x,y)=>(x.fecha||'').localeCompare(y.fecha||'');
  Object.keys(gA).forEach(k=>{ const A=gA[k], L=gC[k]||[]; delete gC[k]; const usados=new Set(), restA=[];
    A.forEach(a=>{ const ra=crRef(a.ref); let j=-1;
      if(ra){ j=L.findIndex((c,ix)=>!usados.has(ix)&&crRef(c.ref)===ra); if(j<0&&ra.length>=4) j=L.findIndex((c,ix)=>!usados.has(ix)&&!c.ref&&crRef(c.concepto).includes(ra)); }
      if(j>=0){ usados.add(j); pares.push({a,c:L[j],por:'Referencia'}); } else restA.push(a); });
    const restC=L.filter((c,ix)=>!usados.has(ix)); restA.sort(porF); restC.sort(porF); const n=Math.min(restA.length,restC.length);
    for(let i=0;i<n;i++) pares.push({a:restA[i],c:restC[i],por:'Importe'});
    sa.push(...restA.slice(n)); sc.push(...restC.slice(n)); });
  Object.keys(gC).forEach(k=>sc.push(...gC[k]));
  const porM=(x,y)=>y.monto-x.monto; pares.sort((x,y)=>y.a.monto-x.a.monto); sa.sort(porM); sc.sort(porM);
  return {pares,sa,sc}; }
function crCuentaDeFilas(nombre,raw){ raw=raw.filter(r=>r.some(x=>String(x).trim()!=='')); const i=idxEncabezado(raw); if(i<0) return null;
  const titulo=raw.slice(0,i).map(r=>r.filter(x=>String(x).trim()).join(' ')).filter(Boolean).join(' · ').slice(0,160);
  const filas=raw.slice(i), b=crBloques(filas); if(!b.abono&&!b.cargo) return null;
  const abonos=crMovs(filas,b.abono,'abono'), cargos=crMovs(filas,b.cargo,'cargo'); if(!abonos.length&&!cargos.length) return null;
  const r=crEmparejar(abonos,cargos), s=L=>L.reduce((t,x)=>t+x.monto,0);
  const tA=s(abonos), tC=s(cargos), tE=r.pares.reduce((t,p)=>t+p.a.monto,0);
  return { hoja:nombre, titulo, movA:abonos, movC:cargos, abonos:abonos.length, cargos:cargos.length, tA, tC, tE, tSA:s(r.sa), tSC:s(r.sc), pct:(tA+tC)?(2*tE/(tA+tC)*100):0, pares:r.pares, sa:r.sa, sc:r.sc }; }
async function crLeerCuentas(f){ const buf=new Uint8Array(await f.arrayBuffer()); const ext=(f.name.split('.').pop()||'').toLowerCase();
  const esZip=buf[0]===0x50&&buf[1]===0x4B, esOLE=buf[0]===0xD0&&buf[1]===0xCF; const hojas=[];
  if(esZip||esOLE||['xlsx','xls','xlsm','xlsb','ods'].includes(ext)){ if(!window.XLSX) throw new Error('No cargó el lector de Excel. Recarga la página e intenta de nuevo.');
    const wb=XLSX.read(buf,{type:'array',cellDates:true});
    wb.SheetNames.forEach(n=>hojas.push([n,XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:'',blankrows:false}).map(r=>r.map(celdaTabla))])); }
  else hojas.push([f.name.replace(/\.[^.]+$/,''),await leerArchivoTabla(f)]);
  return hojas.map(([n,raw])=>crCuentaDeFilas(n,raw)).filter(Boolean); }
// 16-dic-2026 (Nayra): conciliar dos o más archivos a la vez. Cada hoja sigue como su cuenta y además se arma el cruce de todo junto
// (útil cuando los abonos vienen en un archivo y los cargos en otro, o la cuenta está partida en varios meses/archivos).
async function crLeerVarios(files){ const base=[], varios=files.length>1;
  for(const f of files){ const fb=f.name.replace(/\.[^.]+$/,''); const cs=await crLeerCuentas(f);
    cs.forEach(c=>{ const org=varios?fb+' · '+c.hoja:c.hoja; c.movA.concat(c.movC).forEach(m=>{ m.org=org; }); if(varios) c.hoja=fb.slice(0,28)+' › '+c.hoja; base.push(c); }); }
  if(base.length<2) return base;
  const abonos=[].concat(...base.map(c=>c.movA)), cargos=[].concat(...base.map(c=>c.movC)), r=crEmparejar(abonos,cargos), s=L=>L.reduce((t,x)=>t+x.monto,0);
  const tA=s(abonos), tC=s(cargos), tE=r.pares.reduce((t,p)=>t+p.a.monto,0);
  const todo={ hoja:varios?'TODOS LOS ARCHIVOS JUNTOS':'TODAS LAS HOJAS JUNTAS', titulo:'Cruce de los abonos y cargos de '+(varios?files.length+' archivos':base.length+' hojas')+' como si fueran una sola cuenta', cruce:true,
    movA:abonos, movC:cargos, abonos:abonos.length, cargos:cargos.length, tA, tC, tE, tSA:s(r.sa), tSC:s(r.sc), pct:(tA+tC)?(2*tE/(tA+tC)*100):0, pares:r.pares, sa:r.sa, sc:r.sc };
  return [todo].concat(base); }
function crFiltra(L,fn){ const q=norm(CR.q||''); return q?L.filter(x=>norm(fn(x)).includes(q)):L; }
function cruceAuxHTML(k){ crUsar(k); const K="'"+CRK+"'";
  let h='<div class="vp2c-int" style="margin-bottom:14px"><div style="grid-column:1/-1;display:flex;gap:14px;align-items:flex-end;flex-wrap:wrap"><label class="vp2-lb">Auxiliares de CONTPAQi (uno o varios archivos: Excel, XML o CSV)<input type="file" multiple accept=".xlsx,.xls,.xlsm,.xml,.csv,.txt" class="vp2-fi" style="margin-bottom:0;padding:7px;width:280px" onchange="window.__crLeer(this,'+K+')"></label>'+
    '<span style="font-size:11.5px;color:#6b7280;max-width:460px">Sube el archivo tal como sale de CONTPAQi; puedes seleccionar <b>dos o más archivos a la vez</b> (Ctrl + clic) y además de cada cuenta se concilian todos juntos. Cada hoja con columnas de Cargos y Abonos se toma como una cuenta. Se empareja 1 a 1 por importe exacto; si hay varios con el mismo importe, primero por referencia y luego por la fecha más cercana.</span></div></div>';
  if(CR.cargando) return h+'<div class="vp2-empty" style="padding:14px">Leyendo y conciliando '+esc(CR.nombre)+'…</div>';
  if(!CR.cuentas) return h+'<div class="vp2-empty" style="padding:14px">Todavía no has subido ningún archivo.</div>';
  const cs=CR.cuentas, csB=cs.filter(c=>!c.cruce), tot=k=>csB.reduce((t,c)=>t+c[k],0), th='style="text-align:right"', td=v=>'<td style="text-align:right;white-space:nowrap">'+v+'</td>';
  const fila=(c,i)=>'<tr style="cursor:pointer;'+(i===CR.sel?'background:#fef9c3':c.cruce?'background:#ecfdf5':'')+'" onclick="window.__crSet(\'sel\','+i+','+K+')"><td><b>'+esc(c.hoja)+'</b>'+(c.titulo?'<div style="font-size:11px;color:#6b7280">'+esc(c.titulo)+'</div>':'')+'</td>'+td(c.abonos)+td(crMon(c.tA))+td(c.cargos)+td(crMon(c.tC))+td(c.pares.length)+td(crMon(c.tE))+
    '<td style="text-align:right;color:#b91c1c;font-weight:700;white-space:nowrap">'+c.sc.length+' · '+crMon(c.tSC)+'</td><td style="text-align:right;color:#a16207;font-weight:700;white-space:nowrap">'+c.sa.length+' · '+crMon(c.tSA)+'</td>'+td('<b>'+c.pct.toFixed(1)+'%</b>')+'</tr>';
  const tA=tot('tA'),tC=tot('tC'),tE=tot('tE');
  h+='<div class="vp2-sec" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">Resumen · '+esc(CR.nombre)+'<button class="vp2-btn" style="background:#15803d;color:#fff;border:0;border-radius:8px;padding:7px 14px;font-weight:700;cursor:pointer" onclick="window.__crExcel('+K+')">Descargar Excel</button></div>'+
    '<div style="overflow:auto"><table class="vp2c-tbl"><tr><th>Cuenta / hoja</th><th '+th+'>Movs. abono</th><th '+th+'>Importe abonos</th><th '+th+'>Movs. cargo</th><th '+th+'>Importe cargos</th><th '+th+'>Pares</th><th '+th+'>Importe emparejado</th><th '+th+'>Cargos sin abono</th><th '+th+'>Abonos sin cargo</th><th '+th+'>% conciliado</th></tr>'+
    cs.map(fila).join('')+(csB.length>1?'<tr style="font-weight:700;background:#f3f4f6"><td>TOTAL CONSOLIDADO ('+csB.length+' cuentas, cada una por separado)</td>'+td(tot('abonos'))+td(crMon(tA))+td(tot('cargos'))+td(crMon(tC))+td(csB.reduce((t,c)=>t+c.pares.length,0))+td(crMon(tE))+
    td(csB.reduce((t,c)=>t+c.sc.length,0)+' · '+crMon(tot('tSC')))+td(csB.reduce((t,c)=>t+c.sa.length,0)+' · '+crMon(tot('tSA')))+td(((tA+tC)?2*tE/(tA+tC)*100:0).toFixed(1)+'%')+'</tr>':'')+'</table></div>';
  const c=cs[CR.sel]||cs[0];
  const tab=(k,t,n,col)=>'<button onclick="window.__crSet(\'tab\',\''+k+'\','+K+')" style="border:1px solid '+(CR.tab===k?col:'#e5e7eb')+';background:'+(CR.tab===k?col:'#fff')+';color:'+(CR.tab===k?'#fff':'#374151')+';border-radius:999px;padding:6px 14px;font-weight:700;font-size:12.5px;cursor:pointer">'+t+' ('+n.toLocaleString('es-MX')+')</button>';
  h+='<div class="vp2-sec" style="margin-top:18px">Revisión · '+esc(c.hoja)+'</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">'+
    tab('cargos','Cargos sin abono',c.sc.length,'#b91c1c')+tab('abonos','Abonos sin cargo',c.sa.length,'#a16207')+tab('pares','Emparejados',c.pares.length,'#15803d')+
    '<input id="cr-q" placeholder="Buscar concepto, referencia o monto" value="'+esc(CR.q||'')+'" oninput="window.__crBuscar(this.value,'+K+')" style="margin-left:auto;padding:7px 10px;border:1px solid #d1d5db;border-radius:8px;min-width:260px"></div>';
  const badge=(t,col)=>'<span style="background:'+col+'1a;color:'+col+';border-radius:6px;padding:2px 8px;font-size:11px;font-weight:700;white-space:nowrap">'+t+'</span>';
  const og=x=>c.cruce&&x.org?'<div style="font-size:11px;color:#6b7280">'+esc(x.org)+'</div>':'';
  let L, filasH, enc;
  if(CR.tab==='pares'){ L=crFiltra(c.pares,p=>[p.a.concepto,p.a.ref,p.c.concepto,p.c.ref,p.a.monto,p.a.monto.toFixed(2)].join(' '));
    enc='<tr><th colspan="5" style="background:#fef3c7">Registro en abono (origen)</th><th></th><th colspan="5" style="background:#dbeafe">Registro en cargo (aplicación)</th></tr><tr><th>#</th><th>Fecha</th><th>Póliza</th><th>Concepto</th><th>Referencia</th><th '+th+'>Monto</th><th>Fecha</th><th>Póliza</th><th>Concepto</th><th>Referencia</th><th>Criterio</th></tr>';
    filasH=L.slice(0,CR.n).map((p,i)=>'<tr><td>'+(i+1)+'</td><td style="white-space:nowrap">'+crFechaTxt(p.a.fecha)+'</td><td style="white-space:nowrap">'+esc(p.a.tipo)+' '+esc(p.a.num)+'</td><td>'+esc(p.a.concepto)+og(p.a)+'</td><td>'+esc(p.a.ref)+'</td>'+td('<b>'+crMon(p.a.monto)+'</b>')+
      '<td style="white-space:nowrap">'+crFechaTxt(p.c.fecha)+'</td><td style="white-space:nowrap">'+esc(p.c.tipo)+' '+esc(p.c.num)+'</td><td>'+esc(p.c.concepto)+og(p.c)+'</td><td>'+esc(p.c.ref)+'</td><td>'+badge(p.por==='Referencia'?'Importe + referencia':'Importe','#15803d')+'</td></tr>').join(''); }
  else { const esC=CR.tab==='cargos'; L=crFiltra(esC?c.sc:c.sa,x=>[x.concepto,x.ref,x.monto,x.monto.toFixed(2)].join(' '));
    enc='<tr><th>#</th><th>Fecha</th><th>Tipo póliza</th><th>Núm. póliza</th><th>Concepto / proveedor</th><th>Referencia</th><th '+th+'>Monto</th><th>Estado</th></tr>';
    filasH=L.slice(0,CR.n).map((x,i)=>'<tr><td>'+(i+1)+'</td><td style="white-space:nowrap">'+crFechaTxt(x.fecha)+'</td><td>'+esc(x.tipo)+'</td><td>'+esc(x.num)+'</td><td>'+esc(x.concepto)+og(x)+'</td><td>'+esc(x.ref)+'</td>'+td('<b>'+crMon(x.monto)+'</b>')+'<td>'+badge(esC?'CARGO SIN ABONO':'ABONO SIN CARGO',esC?'#b91c1c':'#a16207')+'</td></tr>').join(''); }
  const sumaL=L.reduce((t,x)=>t+(x.a?x.a.monto:x.monto),0);
  h+='<div style="font-size:12px;color:#6b7280;margin-bottom:6px">'+L.length.toLocaleString('es-MX')+' movimientos · '+crMon(sumaL)+(L.length>CR.n?' · mostrando '+CR.n.toLocaleString('es-MX'):'')+'</div>';
  h+=L.length?'<div style="overflow:auto"><table class="vp2c-tbl">'+enc+filasH+'</table></div>'+(L.length>CR.n?'<div style="text-align:center;margin-top:10px"><button onclick="window.__crSet(\'n\','+(CR.n+500)+','+K+')" style="border:1px solid #d1d5db;background:#fff;border-radius:8px;padding:7px 16px;font-weight:700;cursor:pointer">Ver 500 más</button></div>':''):'<div class="vp2-empty" style="padding:14px">Sin movimientos en esta vista.</div>';
  return h; }
// ── 17-dic-2026 (Nayra): comparar DOS ARCHIVOS DISTINTOS (ej. estado de cuenta del banco contra reporte de Aspel SAE) ──
// El modo "auxiliar" empareja cargos contra abonos de un mismo auxiliar de CONTPAQi; un banco y Aspel traen columnas distintas
// y el mismo pago aparece como "cargo/retiro" en los dos, por eso ahí nunca se emparejaban. Aquí cada archivo se lee con sus
// propias columnas y se busca el mismo importe en el otro archivo (referencia primero, luego la fecha más cercana).
function cdEstado(){ return CR.dos||(CR.dos={ a:null, b:null, dias:5, res:null, tab:'soloA', q:'', n:200 }); }
const cdNum=v=>{ let t=String(v==null?'':v).trim(); if(!t) return 0; let neg=false; if(/^\(.*\)$/.test(t)){ neg=true; t=t.slice(1,-1); } if(/-$/.test(t)){ neg=true; t=t.slice(0,-1); } const n=numMX(t); return neg?-Math.abs(n):n; };
const cdRxEnc=/fecha|cargo|abono|retiro|deposito|importe|monto|total|debe|haber|pago|concepto|referencia|descripcion/;
function cdColumnas(enc){ enc=enc.map(x=>norm(String(x||''))); const busca=re=>{ const i=enc.findIndex(x=>re.test(x)); return i<0?null:i; };
  return { fecha:busca(/fecha/), desc:busca(/desc|concepto|movimiento|detalle|nombre|proveedor|cliente|beneficiario/), ref:busca(/refer|folio|documento|factura|cheque|clave/),
    cargo:busca(/cargo|retiro|debito|egreso|^debe|salida/), abono:busca(/abono|deposito|credito|ingreso|^haber|entrada/), importe:busca(/^importe|^monto|^total|^pago/) }; }
async function cdLeerArchivo(f){ let filas=await leerArchivoTabla(f);
  if(idxEncabezado(filas)<0){ const i=filas.slice(0,40).findIndex(r=>r.filter(x=>cdRxEnc.test(norm(String(x||'')))).length>=2); if(i>0) filas=filas.slice(i); }
  return filas; }
function cdMovs(x){ const c=x.col, out=[]; const v=(r,k)=>c[k]!=null?String(r[c[k]]==null?'':r[c[k]]).trim():'';
  for(let i=1;i<x.filas.length;i++){ const r=x.filas[i]; let m=0, dir='';
    const cg=c.cargo!=null?cdNum(r[c.cargo]):0, ab=c.abono!=null?cdNum(r[c.abono]):0;
    if(cg){ m=cg; dir='Salida'; } else if(ab){ m=ab; dir='Entrada'; } else if(c.importe!=null){ m=cdNum(r[c.importe]); dir=m<0?'Salida':'Entrada'; }
    m=Math.round(Math.abs(m)*100)/100; if(!m) continue;
    const fecha=c.fecha!=null?fechaMX(r[c.fecha]):''; if(!fecha&&/total|saldo|suma/.test(norm(r.join(' ')))) continue;
    out.push({ fila:i+1, fecha, desc:v(r,'desc'), ref:v(r,'ref'), monto:m, dir }); }
  return out; }
function cdDias(a,b){ if(!a.fecha||!b.fecha) return 0; return Math.abs(new Date(a.fecha+'T12:00:00')-new Date(b.fecha+'T12:00:00'))/864e5; }
function cdConciliar(A,B,ventana){ const gB={}; B.forEach(x=>{ const k=Math.round(x.monto*100); (gB[k]=gB[k]||[]).push(x); });
  const pares=[], soloA=[], usados=new Set();
  A.slice().sort((x,y)=>(x.fecha||'').localeCompare(y.fecha||'')).forEach(a=>{ const L=(gB[Math.round(a.monto*100)]||[]).filter(b=>!usados.has(b)&&(!ventana||cdDias(a,b)<=ventana));
    if(!L.length){ soloA.push(a); return; }
    const ra=crRef(a.ref); let b=null, por='Importe';
    if(ra&&ra.length>=3) b=L.find(x=>{ const rb=crRef(x.ref); return rb&&(rb===ra||(ra.length>=4&&(rb.includes(ra)||crRef(x.desc).includes(ra)))); })||null;
    if(b) por='Importe + referencia'; else { L.sort((x,y)=>cdDias(a,x)-cdDias(a,y)); b=L[0]; }
    usados.add(b); pares.push({ a, b, por, dias:cdDias(a,b) }); });
  const soloB=B.filter(x=>!usados.has(x)), porM=(x,y)=>y.monto-x.monto; soloA.sort(porM); soloB.sort(porM); pares.sort((x,y)=>y.a.monto-x.a.monto);
  return { pares, soloA, soloB, nA:A.length, nB:B.length, tA:A.reduce((t,x)=>t+x.monto,0), tB:B.reduce((t,x)=>t+x.monto,0) }; }
function cdArchivoHTML(lado,x,K){ const tit=lado==='a'?'Archivo 1 · por ejemplo, el estado de cuenta del banco':'Archivo 2 · por ejemplo, el reporte de Aspel SAE o el auxiliar de CONTPAQi';
  let h='<div style="border:1px solid #e5e7eb;border-radius:10px;padding:12px;margin-bottom:12px"><b style="font-size:13px">'+tit+'</b><div style="margin-top:8px"><input type="file" accept=".xlsx,.xls,.xlsm,.xml,.csv,.txt" class="vp2-fi" style="margin-bottom:0;padding:7px;width:300px" onchange="window.__cdLeer(this,\''+lado+'\','+K+')">'+(x?' <span style="font-size:12px;color:#15803d;font-weight:700">'+esc(x.nombre)+' · '+(x.filas.length-1)+' renglones leídos</span>':'')+'</div>';
  if(x){ const enc=x.filas[0]||[], op=i=>'<option value="">— no trae —</option>'+enc.map((t,j)=>'<option value="'+j+'" '+(i===j?'selected':'')+'>'+esc(t||('Columna '+(j+1)))+'</option>').join('');
    h+='<div style="font-size:12px;color:#6b7280;margin:10px 0 6px">¿Qué columna es cada dato? Ya la elegí sola; corrígela si no es la correcta. Si el importe viene en una sola columna (negativo = salida), usa «Importe» y deja Cargo y Abono vacíos.</div><div style="display:flex;gap:10px;flex-wrap:wrap">'+
      [['fecha','Fecha'],['desc','Concepto / descripción'],['ref','Referencia / folio'],['cargo','Cargo / retiro'],['abono','Abono / depósito'],['importe','Importe (una sola columna)']].map(([c,t])=>'<label class="vp2-lb">'+t+'<select class="vp2-fi" style="margin-bottom:0;width:170px" onchange="window.__cdCol(\''+lado+'\',\''+c+'\',this.value,'+K+')">'+op(x.col[c])+'</select></label>').join('')+'</div>'+
      '<div style="overflow:auto;margin-top:8px"><table class="vp2c-tbl" style="font-size:11.5px"><tr>'+enc.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr>'+x.filas.slice(1,4).map(r=>'<tr>'+enc.map((t,j)=>'<td>'+esc(r[j]==null?'':r[j])+'</td>').join('')+'</tr>').join('')+'</table><div style="font-size:11px;color:#6b7280">Vista previa de los primeros renglones para que confirmes las columnas.</div></div>'; }
  return h+'</div>'; }
function cdHTML(k){ const K="'"+CRK+"'", D=cdEstado();
  let h=cdArchivoHTML('a',D.a,K)+cdArchivoHTML('b',D.b,K);
  h+='<div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap;margin-bottom:14px"><label class="vp2-lb">Días de diferencia permitidos<input class="vp2-fi" type="number" min="0" style="margin-bottom:0;width:120px" value="'+(D.dias||'')+'" onchange="window.__cdDiasSet(this.value,'+K+')"></label>'+
    '<button class="vp2-btn pri" '+(D.a&&D.b?'':'disabled style="opacity:.5"')+' onclick="window.__cdConciliar('+K+')">Comparar los dos archivos</button>'+
    '<span style="font-size:11.5px;color:#6b7280;max-width:460px">Se busca cada importe del archivo 1 en el archivo 2 (mismo importe exacto, sin importar si uno lo llama cargo y el otro abono). Si hay varios iguales, gana el de la misma referencia y luego el de la fecha más cercana. Deja los días vacíos para no limitar por fecha.</span></div>';
  if(!D.res) return h+(D.a&&D.b?'':'<div class="vp2-empty" style="padding:14px">Sube los dos archivos para poder compararlos.</div>');
  const r=D.res, nA=esc(D.a.nombre), nB=esc(D.b.nombre), sum=L=>L.reduce((t,x)=>t+(x.a?x.a.monto:x.monto),0);
  const caja=(t,v,s,col)=>'<div style="flex:1;min-width:190px;border:1px solid #e5e7eb;border-left:5px solid '+col+';border-radius:10px;padding:10px 12px"><div style="font-size:12px;color:#6b7280">'+t+'</div><div style="font-size:19px;font-weight:800;color:'+col+'">'+v+'</div><div style="font-size:11.5px;color:#6b7280">'+s+'</div></div>';
  h+='<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">'+caja('Archivo 1',crMon(r.tA),r.nA+' movimientos · '+nA,'#1D2E73')+caja('Archivo 2',crMon(r.tB),r.nB+' movimientos · '+nB,'#1D2E73')+
    caja('Conciliados',String(r.pares.length),crMon(sum(r.pares)),'#15803d')+caja('Solo en archivo 1',String(r.soloA.length),crMon(sum(r.soloA))+' · no aparecen en el 2','#b91c1c')+caja('Solo en archivo 2',String(r.soloB.length),crMon(sum(r.soloB))+' · no aparecen en el 1','#a16207')+'</div>';
  const tab=(t,txt,n,col)=>'<button onclick="window.__cdSet(\'tab\',\''+t+'\','+K+')" style="border:1px solid '+(D.tab===t?col:'#e5e7eb')+';background:'+(D.tab===t?col:'#fff')+';color:'+(D.tab===t?'#fff':'#374151')+';border-radius:999px;padding:6px 14px;font-weight:700;font-size:12.5px;cursor:pointer">'+txt+' ('+n.toLocaleString('es-MX')+')</button>';
  h+='<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:10px">'+tab('soloA','Solo en archivo 1',r.soloA.length,'#b91c1c')+tab('soloB','Solo en archivo 2',r.soloB.length,'#a16207')+tab('pares','Conciliados',r.pares.length,'#15803d')+
    '<input id="cd-q" placeholder="Buscar concepto, referencia o monto" value="'+esc(D.q||'')+'" oninput="window.__cdBuscar(this.value,'+K+')" style="margin-left:auto;padding:7px 10px;border:1px solid #d1d5db;border-radius:8px;min-width:240px">'+
    '<button class="vp2-btn" style="background:#15803d;color:#fff;border:0;border-radius:8px;padding:7px 14px;font-weight:700;cursor:pointer" onclick="window.__cdExcel('+K+')">Descargar Excel</button></div>';
  const q=norm(D.q||''), f=(L,fn)=>q?L.filter(x=>norm(fn(x)).includes(q)):L, txt=x=>[x.desc,x.ref,x.monto,x.monto.toFixed(2)].join(' '), td='style="text-align:right;white-space:nowrap"';
  let L, enc, filas;
  if(D.tab==='pares'){ L=f(r.pares,p=>txt(p.a)+' '+txt(p.b));
    enc='<tr><th colspan="4" style="background:#dbeafe">Archivo 1 · '+nA+'</th><th></th><th colspan="3" style="background:#fef3c7">Archivo 2 · '+nB+'</th><th></th></tr><tr><th>#</th><th>Fecha</th><th>Concepto</th><th>Referencia</th><th '+td+'>Importe</th><th>Fecha</th><th>Concepto</th><th>Referencia</th><th>Criterio</th></tr>';
    filas=L.slice(0,D.n).map((p,i)=>'<tr><td>'+(i+1)+'</td><td style="white-space:nowrap">'+crFechaTxt(p.a.fecha)+'</td><td>'+esc(p.a.desc)+'</td><td>'+esc(p.a.ref)+'</td><td '+td+'><b>'+crMon(p.a.monto)+'</b></td><td style="white-space:nowrap">'+crFechaTxt(p.b.fecha)+'</td><td>'+esc(p.b.desc)+'</td><td>'+esc(p.b.ref)+'</td><td>'+esc(p.por)+(p.dias?' · '+Math.round(p.dias)+' día(s)':'')+'</td></tr>').join(''); }
  else { const uno=D.tab==='soloA'; L=f(uno?r.soloA:r.soloB,txt);
    enc='<tr><th>#</th><th>Renglón</th><th>Fecha</th><th>Concepto</th><th>Referencia</th><th>Tipo</th><th '+td+'>Importe</th></tr>';
    filas=L.slice(0,D.n).map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+x.fila+'</td><td style="white-space:nowrap">'+crFechaTxt(x.fecha)+'</td><td>'+esc(x.desc)+'</td><td>'+esc(x.ref)+'</td><td>'+x.dir+'</td><td '+td+'><b>'+crMon(x.monto)+'</b></td></tr>').join(''); }
  h+='<div style="font-size:12px;color:#6b7280;margin-bottom:6px">'+(D.tab==='soloA'?'Están en el archivo 1 pero no se encontraron en el archivo 2. ':D.tab==='soloB'?'Están en el archivo 2 pero no se encontraron en el archivo 1. ':'')+L.length.toLocaleString('es-MX')+' movimientos · '+crMon(sum(L))+(L.length>D.n?' · mostrando '+D.n.toLocaleString('es-MX'):'')+'</div>';
  h+=L.length?'<div style="overflow:auto"><table class="vp2c-tbl">'+enc+filas+'</table></div>'+(L.length>D.n?'<div style="text-align:center;margin-top:10px"><button onclick="window.__cdSet(\'n\','+(D.n+500)+','+K+')" style="border:1px solid #d1d5db;background:#fff;border-radius:8px;padding:7px 16px;font-weight:700;cursor:pointer">Ver 500 más</button></div>':''):'<div class="vp2-empty" style="padding:14px">Sin movimientos en esta vista.</div>';
  return h; }
function cruceHTML(k){ crUsar(k); const K="'"+CRK+"'", m=CR.modo||'aux';
  const b=(v,t)=>'<button onclick="window.__crModo(\''+v+'\','+K+')" style="border:1px solid #1D2E73;background:'+(m===v?'#1D2E73':'#fff')+';color:'+(m===v?'#fff':'#1D2E73')+';border-radius:8px;padding:8px 14px;font-weight:700;font-size:12.5px;cursor:pointer">'+t+'</button>';
  return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px">'+b('aux','Un auxiliar de CONTPAQi · cargos contra abonos')+b('dos','Comparar dos archivos distintos · ej. banco contra Aspel SAE')+'</div>'+(m==='dos'?cdHTML(k):cruceAuxHTML(k)); }
window.__crModo=function(m,d){ crUsar(d); CR.modo=m; crPintar(CRK); };
window.__cdLeer=async function(inp,lado,d){ const f=inp.files[0]; if(!f) return; crUsar(d); const D=cdEstado(); let filas;
  try{ filas=await cdLeerArchivo(f); }catch(e){ console.error(e); alert('No pude leer el archivo: '+(e.message||e)); return; }
  if(!filas||filas.length<2){ alert('No encontré movimientos en '+f.name+'. Revisa que sea el archivo tal como se descarga (Excel, XML o CSV).'); return; }
  D[lado]={ nombre:f.name, filas, col:cdColumnas(filas[0]) }; D.res=null; crPintar(CRK); };
window.__cdCol=function(lado,c,v,d){ crUsar(d); const D=cdEstado(); if(!D[lado]) return; D[lado].col[c]=v===''?null:Number(v); D.res=null; crPintar(CRK); };
window.__cdDiasSet=function(v,d){ crUsar(d); const D=cdEstado(); D.dias=v===''?0:Math.max(0,Number(v)||0); D.res=null; crPintar(CRK); };
window.__cdConciliar=function(d){ crUsar(d); const D=cdEstado(); if(!D.a||!D.b) return;
  for(const [l,x] of [['1',D.a],['2',D.b]]){ if(x.col.cargo==null&&x.col.abono==null&&x.col.importe==null){ alert('En el archivo '+l+' indica qué columna trae el importe (Cargo, Abono o Importe).'); return; } }
  const A=cdMovs(D.a), B=cdMovs(D.b);
  if(!A.length||!B.length){ alert('No encontré importes en el archivo '+(A.length?'2':'1')+'. Revisa qué columna es cada dato.'); return; }
  D.res=cdConciliar(A,B,D.dias); D.tab='soloA'; D.q=''; D.n=200; crPintar(CRK); };
window.__cdSet=function(c,v,d){ crUsar(d); const D=cdEstado(); D[c]=v; if(c!=='n') D.n=200; crPintar(CRK); };
let cdT=null; window.__cdBuscar=function(v,d){ clearTimeout(cdT); cdT=setTimeout(()=>{ crUsar(d); const D=cdEstado(); D.q=v; D.n=200; crPintar(CRK); const el=document.getElementById('cd-q'); if(el){ el.focus(); el.setSelectionRange(el.value.length,el.value.length); } },300); };
window.__cdExcel=function(d){ crUsar(d); const D=cdEstado(); if(!D.res||!window.XLSX) return; const r=D.res, wb=XLSX.utils.book_new(), r2=n=>Math.round(n*100)/100, sum=L=>r2(L.reduce((t,x)=>t+(x.a?x.a.monto:x.monto),0));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['COMPARACIÓN DE DOS ARCHIVOS'],['Archivo 1',D.a.nombre],['Archivo 2',D.b.nombre],['Días permitidos',D.dias||'Sin límite'],['Generado en Portal Tecnocontrol',new Date().toLocaleString('es-MX')],[],
    ['Concepto','Movimientos','Importe'],['Archivo 1 (total)',r.nA,r2(r.tA)],['Archivo 2 (total)',r.nB,r2(r.tB)],['Conciliados',r.pares.length,sum(r.pares)],['Solo en archivo 1',r.soloA.length,sum(r.soloA)],['Solo en archivo 2',r.soloB.length,sum(r.soloB)]]),'Resumen');
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['#','Fecha 1','Concepto 1','Referencia 1','Importe','Fecha 2','Concepto 2','Referencia 2','Criterio','Días de diferencia']].concat(r.pares.map((p,i)=>[i+1,crFechaTxt(p.a.fecha),p.a.desc,p.a.ref,p.a.monto,crFechaTxt(p.b.fecha),p.b.desc,p.b.ref,p.por,Math.round(p.dias)]))),'Conciliados');
  const solo=L=>[['#','Renglón','Fecha','Concepto','Referencia','Tipo','Importe']].concat(L.map((x,i)=>[i+1,x.fila,crFechaTxt(x.fecha),x.desc,x.ref,x.dir,x.monto]));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(solo(r.soloA)),'Solo en archivo 1'); XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(solo(r.soloB)),'Solo en archivo 2');
  XLSX.writeFile(wb,'Comparacion_'+D.a.nombre.replace(/\.[^.]+$/,'').slice(0,25)+'_vs_'+D.b.nombre.replace(/\.[^.]+$/,'').slice(0,25)+'.xlsx'); };
window.__crLeer=async function(inp,k){ const fs=Array.from(inp.files||[]); if(!fs.length) return; crUsar(k); const st=CR; st.cargando=true;
  st.nombre=fs.length>1?fs.length+' archivos ('+fs.map(f=>f.name).join(', ')+')':fs[0].name; st.archivo=fs.length>1?'varios_archivos':fs[0].name.replace(/\.[^.]+$/,''); crPintar(k); await new Promise(r=>setTimeout(r,40));
  try{ const cs=await crLeerVarios(fs); if(!cs.length) alert('No encontré en el archivo una tabla con Fecha y columnas de Cargos/Abonos. Revisa que sea el auxiliar exportado de CONTPAQi.'); else { st.cuentas=cs; st.sel=0; st.tab='cargos'; st.q=''; st.n=200; } }
  catch(e){ console.error(e); alert('No pude leer el archivo: '+(e.message||e)); }
  st.cargando=false; crPintar(k); };
window.__crSet=function(k,v,d){ crUsar(d); CR[k]=v; if(k!=='n') CR.n=200; if(k==='sel') CR.q=''; crPintar(CRK); };
let crT=null; window.__crBuscar=function(v,d){ clearTimeout(crT); crT=setTimeout(()=>{ crUsar(d); CR.q=v; CR.n=200; crPintar(CRK); const el=document.getElementById('cr-q'); if(el){ el.focus(); el.setSelectionRange(el.value.length,el.value.length); } },300); };
window.__crExcel=function(d){ crUsar(d); if(!CR.cuentas||!window.XLSX) return; const wb=XLSX.utils.book_new(), cs=CR.cuentas, r2=n=>Math.round(n*100)/100;
  const res=[['CONCILIACIÓN DE CARGOS Y ABONOS — '+CR.nombre],['Cruce 1 a 1 por importe exacto · generado en Portal Tecnocontrol '+new Date().toLocaleString('es-MX')],[],['Cuenta / hoja','Detalle','Movs. abono','Importe abonos','Movs. cargo','Importe cargos','Pares emparejados','Importe emparejado','Cargos sin abono (cant.)','Cargos sin abono ($)','Abonos sin cargo (cant.)','Abonos sin cargo ($)','% conciliado']];
  cs.forEach(c=>res.push([c.hoja,c.titulo,c.abonos,r2(c.tA),c.cargos,r2(c.tC),c.pares.length,r2(c.tE),c.sc.length,r2(c.tSC),c.sa.length,r2(c.tSA),r2(c.pct)]));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(res),'Resumen');
  const usadas=new Set(['resumen']); const nom=(c,s)=>{ const b=(c.hoja.replace(/[\\\/\?\*\[\]:]/g,'').slice(0,12)+'_'+s).slice(0,31); let n=b, i=2; while(usadas.has(n.toLowerCase())){ const suf='_'+(i++); n=b.slice(0,31-suf.length)+suf; } usadas.add(n.toLowerCase()); return n; };
  cs.forEach(c=>{ const enc=['#','Fecha','Tipo póliza','Núm. póliza','Concepto / proveedor','Referencia','Monto','Estado','Archivo / hoja'];
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([enc].concat(c.sc.map((x,i)=>[i+1,crFechaTxt(x.fecha),x.tipo,x.num,x.concepto,x.ref,x.monto,'CARGO SIN ABONO',x.org||'']))),nom(c,c.cruce?'Cargos_SinAb':'Cargos_Sin_Abono'));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([enc].concat(c.sa.map((x,i)=>[i+1,crFechaTxt(x.fecha),x.tipo,x.num,x.concepto,x.ref,x.monto,'ABONO SIN CARGO',x.org||'']))),nom(c,c.cruce?'Abonos_SinCa':'Abonos_Sin_Cargo'));
    XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['#','Fecha abono','Tipo abono','Póliza abono','Concepto abono','Ref. abono','Monto emparejado','Fecha cargo','Tipo cargo','Póliza cargo','Concepto cargo','Ref. cargo','Criterio','Archivo / hoja abono','Archivo / hoja cargo']].concat(c.pares.map((p,i)=>[i+1,crFechaTxt(p.a.fecha),p.a.tipo,p.a.num,p.a.concepto,p.a.ref,p.a.monto,crFechaTxt(p.c.fecha),p.c.tipo,p.c.num,p.c.concepto,p.c.ref,p.por==='Referencia'?'Importe + referencia':'Importe',p.a.org||'',p.c.org||'']))),nom(c,'Emparejados')); });
  XLSX.writeFile(wb,'Conciliacion_'+(CR.archivo||CR.nombre.replace(/\.[^.]+$/,''))+'.xlsx'); };

window.__vp2BCol=(k,v)=>{ C.banco.col[k]=v===''?null:Number(v); };
window.__vp2BConciliar=async function(){ const b=C.banco; if(!b||!b.filas) return; const col=b.col; if(col.fecha==null||(col.cargo==null&&col.importe==null)){ alert('Indica al menos la columna de fecha y la de cargo (o importe).'); return; }
  b.banco=document.getElementById('vp2b-banco').value; b.cuenta=document.getElementById('vp2b-cuenta').value;
  const movs=b.filas.slice(1).map(r=>{ let m=col.cargo!=null?numMX(r[col.cargo]):0; if(!m&&col.importe!=null){ const x=numMX(r[col.importe]); m=x<0?-x:0; } return { fecha:fechaMX(r[col.fecha]), desc:col.desc!=null?r[col.desc]:'', ref:col.ref!=null?String(r[col.ref]||''):'', monto:Math.round(Math.abs(m)*100)/100 }; }).filter(x=>x.monto>0&&x.fecha);
  if(!movs.length){ alert('No encontré retiros con fecha. Revisa qué columna es cada dato.'); return; }
  const fechas=movs.map(x=>x.fecha).sort(), desde=sumar(fechas[0],-10), hasta=sumar(fechas[fechas.length-1],10);
  const c=await sb(); const [v,x]=await Promise.all([ c.from('ops_solicitudes_viaticos').select('id,folio,responsable_nombre,integrantes,monto_entregado,entregado_en,referencia_pago').eq('estatus','Pagada').gte('entregado_en',desde).lte('entregado_en',hasta+'T23:59:59'),
    c.from('ops_viaticos_extra').select('id,viatico_id,viatico_folio,tecnico_nombre,monto,pagado_en,referencia_pago').eq('estatus','Pagada').gte('pagado_en',desde).lte('pagado_en',hasta+'T23:59:59') ]);
  const portal=(v.data||[]).map(s=>({tipo:'viatico',viaId:s.id,folio:s.folio,quien:s.responsable_nombre||s.integrantes||'',monto:Number(s.monto_entregado)||0,fecha:String(s.entregado_en).slice(0,10),ref:s.referencia_pago||''}))
    .concat((x.data||[]).map(e=>({tipo:'extra',viaId:e.viatico_id,folio:(e.viatico_folio||'')+' (extra)',quien:e.tecnico_nombre||'',monto:Number(e.monto)||0,fecha:String(e.pagado_en).slice(0,10),ref:e.referencia_pago||''})));
  const usados=new Set(), ok=[], sinResp=[]; const dias=(a,b2)=>Math.abs((dObj(a)-dObj(b2))/864e5);
  movs.forEach(m=>{ const cand=portal.map((p,i)=>({p,i})).filter(o=>!usados.has(o.i)&&Math.abs(o.p.monto-m.monto)<0.51&&dias(o.p.fecha,m.fecha)<=5);
    const conRef=cand.find(o=>o.p.ref&&(norm(m.desc+' '+m.ref).includes(norm(o.p.ref)))); const el=conRef||cand.sort((a,b2)=>dias(a.p.fecha,m.fecha)-dias(b2.p.fecha,m.fecha))[0];
    if(el){ usados.add(el.i); ok.push({b:m,p:el.p,como:conRef?'Monto + referencia':'Monto y fecha ('+dias(el.p.fecha,m.fecha)+' día(s))'}); } else sinResp.push(m); });
  const sinBanco=portal.filter((p,i)=>!usados.has(i)&&p.fecha>=fechas[0]&&p.fecha<=fechas[fechas.length-1]);
  b.res={ok,sinResp,sinBanco,periodo:fc(fechas[0])+' a '+fc(fechas[fechas.length-1]),movs:movs.length}; pintarConta(); };
window.__vp2BGuardar=async function(){ const b=C.banco; if(!b||!b.res) return; try{ const c=await sb(), u=yo(); const r=b.res;
  const ins=await c.from('conta_conciliaciones').insert({banco:b.banco||null,cuenta:b.cuenta||null,periodo:r.periodo,archivo_nombre:b.nombre,movimientos:r.movs,conciliados:r.ok.length,sin_respaldo:r.sinResp.length,sin_banco:r.sinBanco.length,
    resultado:{ok:r.ok.map(x=>({fecha:x.b.fecha,desc:x.b.desc,monto:x.b.monto,folio:x.p.folio,como:x.como})),sinRespaldo:r.sinResp,sinBanco:r.sinBanco},hecho_por:u.nombre||u.correo});
  if(ins.error) throw ins.error; toast('Conciliación guardada.'); cargarConcil(); }catch(e){ alert('No se pudo guardar: '+(e.message||e)); } };
window.__vp2BExport=function(){ const r=(C.banco||{}).res; if(!r) return;
  csv('conciliacion_bancaria',[['Resultado','Fecha banco','Descripción banco','Referencia banco','Monto','Folio portal','Para','Fecha portal','Cómo']]
    .concat(r.ok.map(x=>['Conciliado',x.b.fecha,x.b.desc,x.b.ref,x.b.monto,x.p.folio,x.p.quien,x.p.fecha,x.como]))
    .concat(r.sinResp.map(x=>['Retiro sin respaldo en el portal',x.fecha,x.desc,x.ref,x.monto,'','','','']))
    .concat(r.sinBanco.map(x=>['Pago del portal sin movimiento en banco','','','',x.monto,x.folio,x.quien,x.fecha,'']))); };

// ── Pólizas para Aspel COI / CONTPAQi ──
const CUENTAS_BASE={ bancos:{n:'Bancos',c:''}, deudores:{n:'Deudores diversos (técnicos)',c:''}, iva:{n:'IVA acreditable pagado',c:''}, alimentos:{n:'Gastos de viaje · alimentos',c:''}, hospedaje:{n:'Gastos de viaje · hospedaje',c:''}, gasolina:{n:'Combustibles',c:''}, casetas:{n:'Gastos de viaje · casetas',c:''}, transporte:{n:'Gastos de viaje · transporte',c:''}, otros:{n:'Otros gastos de viaje',c:''}, nodeducible:{n:'Gastos no deducibles',c:''} };
async function cargarCuentas(){ if(C.cuentas) return; try{ const c=await sb(); const r=await c.from('conta_config').select('datos').eq('id','cuentas').maybeSingle(); C.cuentas=Object.assign(JSON.parse(JSON.stringify(CUENTAS_BASE)),(r.data&&r.data.datos)||{}); }catch(e){ C.cuentas=JSON.parse(JSON.stringify(CUENTAS_BASE)); } if(C.secc==='polizas') pintarConta(); }
function polizasHTML(){ const cu=C.cuentas; if(!cu){ cargarCuentas(); return '<div class="vp2-empty">Cargando catálogo…</div>'; }
  const falt=Object.keys(cu).filter(k=>!String(cu[k].c||'').trim()).length;
  return '<div class="vp2c-int" style="margin-bottom:14px"><div style="grid-column:1/-1"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px"><b style="font-size:13.5px">Catálogo de cuentas</b>'+(falt?'<span class="vp2c-tag" style="background:#fef9c3;color:#a16207">Faltan '+falt+' cuenta(s)</span>':'<span class="vp2c-tag" style="background:#dcfce7;color:#15803d">Completo</span>')+'</div>'+
    '<div style="font-size:12px;color:#6b7280;margin:4px 0 10px">Escribe el número de cuenta tal como está en tu catálogo de Aspel COI o CONTPAQi. Se guarda para todos.</div>'+
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:4px 14px">'+Object.keys(cu).map(k=>'<label class="vp2-lb">'+esc(cu[k].n)+'<input class="vp2-fi" style="margin-bottom:6px" value="'+esc(cu[k].c||'')+'" placeholder="Ej. 107-01-000" onchange="window.__vp2Cuenta(\''+k+'\',this.value)"></label>').join('')+'</div>'+
    '<button class="vp2-btn pri" onclick="window.__vp2GuardarCuentas()">Guardar catálogo</button></div></div>'+
    '<div class="vp2c-int"><div><b>Pólizas de egreso · depósitos de viáticos</b><div style="font-size:12px;color:#6b7280;margin:6px 0 10px">Una póliza por depósito: cargo a Deudores diversos (el técnico) y abono a Bancos.</div></div>'+
    '<div><b>Pólizas de diario · comprobación aceptada</b><div style="font-size:12px;color:#6b7280;margin:6px 0 10px">Cargo al gasto según su concepto (y al IVA cuando la factura trae XML), abono a Deudores diversos. Las facturas en foto o PDF van completas al gasto con la nota "IVA por desglosar".</div></div>'+
    '<div><b>Archivo del mes</b><div style="font-size:12px;color:#6b7280;margin:6px 0 10px">Mes de '+MES(C.mes)+'. Cámbialo con las flechas.</div><div class="vp2-mes" style="margin-bottom:10px"><button onclick="window.__vp2C(\'mes\',-1)">‹</button><span>'+IC.cal+MES(C.mes)+'</span><button onclick="window.__vp2C(\'mes\',1)">›</button></div><button class="vp2-btn dark" onclick="window.__vp2Polizas()">'+IC.exp+' Descargar pólizas (Excel/CSV)</button></div></div>'+
    '<div style="font-size:11.5px;color:#92400e;background:#fffbeb;border:1px solid #fde68a;border-radius:12px;padding:10px 12px;margin-top:12px">Este archivo es un borrador ordenado (fecha, póliza, cuenta, cargo, abono, concepto, UUID). Antes de importarlo a Aspel o CONTPAQi, ajusta el layout a la versión que usan y que lo revise Contabilidad.</div>'; }
window.__vp2Cuenta=(k,v)=>{ C.cuentas[k].c=String(v).trim(); };
window.__vp2GuardarCuentas=async function(){ try{ const c=await sb(), u=yo(); const r=await c.from('conta_config').upsert({id:'cuentas',datos:C.cuentas,actualizado_por:u.correo,actualizado_en:new Date().toISOString()}); if(r.error) throw r.error; toast('Catálogo guardado.'); pintarConta(); }catch(e){ alert('No se pudo guardar: '+(e.message||e)); } };
window.__vp2Polizas=function(){ const cu=C.cuentas||CUENTAS_BASE, m=C.mes, filas=[['Tipo','Póliza','Fecha','Cuenta','Nombre de la cuenta','Cargo','Abono','Concepto','Referencia','UUID']]; let n=0;
  const cta=k=>(cu[k]&&cu[k].c)||'('+((cu[k]&&cu[k].n)||k)+')', nom=k=>(cu[k]&&cu[k].n)||k;
  C.lista.filter(s=>String(s.entregado_en||'').slice(0,7)===m).forEach(s=>{ n++; const f=String(s.entregado_en).slice(0,10), monto=Number(s.monto_entregado)||0, con='Viáticos '+s.folio+' · '+(s.responsable_nombre||'');
    filas.push(['Egreso','E-'+n,f,cta('deudores'),nom('deudores')+' · '+(s.responsable_nombre||''),monto,'',con,s.referencia_pago||'','']); filas.push(['Egreso','E-'+n,f,cta('bancos'),nom('bancos'),'',monto,con,s.referencia_pago||'','']); });
  let d=0; C.lista.forEach(s=>(COMPS[s.id]||[]).filter(x=>x.estatus==='Aceptado'&&String(x.revisado_en||x.creado_en||'').slice(0,7)===m).forEach(x=>{ d++; const f=String(x.fecha_comprobante||x.revisado_en||x.creado_en).slice(0,10);
    const k=x.tipo==='no_deducible'?'nodeducible':(cu[x.categoria]?x.categoria:'otros'), tot=Number(x.total)||0, iva=x.tipo==='cfdi'?Number(x.iva)||0:0, con='Comprobación '+s.folio+' · '+(x.emisor_nombre||x.concepto||'')+(x.tipo==='factura_archivo'?' · IVA por desglosar':'');
    filas.push(['Diario','D-'+d,f,cta(k),nom(k),Math.round((tot-iva)*100)/100,'',con,x.serie_folio||'',x.uuid||'']); if(iva) filas.push(['Diario','D-'+d,f,cta('iva'),nom('iva'),iva,'',con,'',x.uuid||'']);
    filas.push(['Diario','D-'+d,f,cta('deudores'),nom('deudores')+' · '+(s.responsable_nombre||''),'',tot,con,'',x.uuid||'']); }));
  if(filas.length===1){ alert('No hay depósitos ni comprobaciones aceptadas en '+MES(m)+'.'); return; } csv('polizas_viaticos_'+m,filas); };

// ── Comprobación urgente: Contabilidad captura el comprobante por el técnico ──
window.__vp2ComprobarUrgente=function(id){ const s=C.lista.find(x=>x.id===id)||(C.det&&C.det.id===id?C.det:null); if(!s){ alert('No se encontró el viático; recarga la página e intenta de nuevo.'); return; } C.urg={viaId:s.id};
  modal('<div style="display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:18px;font-weight:800">Comprobar por el técnico</div><div style="font-size:12.5px;color:#6b7280">'+esc(s.folio)+' · '+esc(s.responsable_nombre||'')+' · solo para urgencias; queda registrado que lo capturó Contabilidad.</div></div><button class="vp2-ib" onclick="window.__vp2Detalle('+s.id+',\'conta\')">'+IC.cerrar+'</button></div>'+
    '<div class="vp2-lb" style="margin-top:12px">Tipo</div><div style="display:flex;gap:16px;margin:6px 0 11px"><label style="font-size:13px"><input type="radio" name="vp2u-tipo" value="factura_archivo" checked> Con factura</label><label style="font-size:13px"><input type="radio" name="vp2u-tipo" value="no_deducible"> Sin factura</label></div>'+
    '<label class="vp2-lb">Concepto<select id="vp2u-cat" class="vp2-fi">'+Object.keys(CATS).map(k=>'<option value="'+k+'">'+CATS[k]+'</option>').join('')+'</select></label>'+
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><label class="vp2-lb">Total<input id="vp2u-total" type="number" min="0" step="0.01" class="vp2-fi"></label><label class="vp2-lb">Fecha<input id="vp2u-fecha" type="date" class="vp2-fi" value="'+hoy()+'"></label></div>'+
    '<label class="vp2-lb">Negocio o descripción<input id="vp2u-neg" class="vp2-fi" placeholder="Ej. Hotel Plaza"></label>'+
    '<label class="vp2-lb">Factura en PDF o XML, o fotos <span style="color:#dc2626">*</span><input id="vp2u-arch" type="file" multiple accept="image/*,application/pdf,.pdf,.xml,text/xml,application/xml" class="vp2-fi" style="padding:7px" onchange="window.__vp2UrgLeer()"></label>'+
    '<div id="vp2u-lect" style="display:none;font-size:12px;line-height:1.5;border-radius:10px;padding:8px 11px;margin:-3px 0 11px"></div>'+
    '<label class="vp2-lb">Comentario (opcional)<textarea id="vp2u-com" class="vp2-fi" rows="2" placeholder="Ej. noche del 30 de nov; compartió cuarto"></textarea></label>'+
    '<label class="vp2-lb">¿Por qué lo captura Contabilidad?<input id="vp2u-mot" class="vp2-fi" placeholder="Ej. el técnico no tiene señal; mandó fotos por WhatsApp"></label>'+
    '<div id="vp2u-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="vp2-btn" onclick="window.__vp2Detalle('+s.id+',\'conta\')">Cancelar</button><button id="vp2u-btn" class="vp2-btn pri" onclick="window.__vp2GuardarUrgente('+s.id+')">Guardar comprobante</button></div>',true); };
// Lectura automática de la factura (22-dic-2026): viaticos-lector.js lee el XML o el PDF y aquí se llenan los campos.
// No pisa lo que la persona ya escribió, no toca el comentario y siempre se revisa antes de guardar.
window.__vp2UrgLeer=function(){ const U=C.urg=C.urg||{}, inp=document.getElementById('vp2u-arch'), files=[].slice.call((inp&&inp.files)||[]), n=U.turno=(U.turno||0)+1;
  U.leido=null; U.dup=[]; const el=k=>document.getElementById('vp2u-'+k), CC=['total','fecha','neg','cat'];
  const caja=(html,c,bg,bd)=>{ const l=el('lect'); if(l){ l.style.display=html?'block':'none'; l.style.color=c||''; l.style.background=bg||''; l.style.border='1px solid '+(bd||'transparent'); l.innerHTML=html; } };
  CC.forEach(k=>{ const i=el(k); if(!i) return; if(i.dataset.auto!==undefined&&i.value===i.dataset.auto) i.value=k==='fecha'?hoy():k==='cat'?Object.keys(CATS)[0]:''; delete i.dataset.auto; i.style.borderColor=''; if(!i.dataset.oye){ i.dataset.oye='1'; i.addEventListener('input',()=>{ i.dataset.mano='1'; i.style.borderColor=''; }); } if(k!=='cat'&&k!=='fecha'&&!i.value) delete i.dataset.mano; });
  if(!files.length){ caja(''); U.prom=null; return; }
  if(typeof window.tcViaLeerFactura!=='function'){ caja('No se cargó el lector de facturas: escribe los datos a mano.','#92400e','#fffbeb','#fde68a'); U.prom=null; return; }
  caja('Leyendo la factura…','#1e3a8a','#eff6ff','#bfdbfe');
  U.prom=(async()=>{ try{
    const d=await window.tcViaLeerFactura(files); if(n!==U.turno||!el('total')) return;
    if(!d.fuente){ caja(esc(d.aviso),'#92400e','#fffbeb','#fde68a'); return; }
    if(!d.emisor&&d.rfc){ const o=Object.keys(COMPS).reduce((a,k)=>a||(COMPS[k]||[]).find(x=>x.emisor_rfc===d.rfc&&x.emisor_nombre),null); if(o) d.emisor=o.emisor_nombre; }
    U.leido=d; const falt=[], rev=[];
    const pon=(k,v,ok,lbl)=>{ const i=el(k); if(!v){ falt.push(lbl); return; } if(i.dataset.mano) return; i.value=String(v); i.dataset.auto=i.value; i.style.borderColor=ok?'#22c55e':'#f59e0b'; if(!ok) rev.push(lbl); };
    pon('total',d.total?Number(d.total).toFixed(2):'',d.totalOk,'total'); pon('fecha',d.fecha,d.fechaOk,'fecha'); pon('neg',d.emisor,true,'negocio'); pon('cat',d.categoria,d.fuente==='XML','concepto');
    const av=[]; if(falt.length) av.push('No se encontró: '+falt.join(', ')+'. Escríbelo a mano.'); if(rev.length) av.push('Revisa con cuidado (en amarillo): '+rev.join(', ')+'.');
    if(files.filter(f=>/\.pdf$/i.test(f.name||'')).length>1||files.filter(f=>/\.xml$/i.test(f.name||'')).length>1) av.push('Subiste más de una factura: solo se leyó la primera.');
    if(d.tipoCfdi&&d.tipoCfdi!=='I') av.push('Este XML no es una factura de gasto (es '+(d.tipoCfdi==='E'?'una nota de crédito':d.tipoCfdi==='P'?'un complemento de pago':'de tipo '+d.tipoCfdi)+').');
    if(d.moneda&&d.moneda!=='MXN') av.push('La factura está en '+d.moneda+', no en pesos.');
    let dup=''; if(d.uuid){ try{ U.dup=await buscarFactura(d.uuid); }catch(e){ av.push('No se pudo revisar si la factura ya estaba registrada.'); } if(n!==U.turno||!el('total')) return;
      if(U.dup.length) dup='<div style="margin-top:7px;padding-top:7px;border-top:1px solid #fca5a5;color:#b91c1c"><b>Esta factura ya está registrada:</b> '+U.dup.map(x=>esc(x.viatico_folio||'')+' · '+esc(x.tecnico_nombre||'')+' · '+din(x.total)).join('; ')+'.<label style="display:block;margin-top:5px;font-weight:700"><input type="checkbox" id="vp2u-comp"> Es una factura compartida entre técnicos; capturo solo la parte de este técnico</label></div>'; }
    const mal=dup||av.length; caja('<b>Datos leídos del '+d.fuente+'.</b> Revísalos contra la factura antes de guardar.'+(d.total?' Total de la factura: <b>'+din(d.total)+'</b>.':'')+av.map(x=>'<br>'+esc(x)).join('')+dup,mal?'#92400e':'#166534',mal?'#fffbeb':'#f0fdf4',mal?'#fde68a':'#bbf7d0');
  }catch(e){ if(n===U.turno) caja('No se pudo leer: '+esc(e.message||e)+'. Escribe los datos a mano.','#92400e','#fffbeb','#fde68a'); } })(); };
// Comprobantes vigentes con el mismo folio fiscal (las partes de una factura compartida lo guardan en validacion.uuidFactura).
async function buscarFactura(uuid){ const c=await sb(), sel='id,viatico_id,viatico_folio,tecnico_nombre,total,estatus', q=()=>c.from('ops_viaticos_comprobantes').select(sel).neq('estatus','Rechazado');
  const [a,b]=await Promise.all([ q().in('uuid',[uuid.toUpperCase(),uuid.toLowerCase()]), q().eq('validacion->>uuidFactura',uuid.toUpperCase()) ]); if(a.error) throw a.error; if(b.error) throw b.error;
  const m={}; (a.data||[]).concat(b.data||[]).forEach(x=>{ m[x.id]=x; }); return Object.keys(m).map(k=>m[k]); }
window.__vp2GuardarUrgente=async function(id){ const s=C.lista.find(x=>x.id===id)||(C.det&&C.det.id===id?C.det:null); if(!s){ alert('No se encontró el viático; recarga la página e intenta de nuevo.'); return; } const err=document.getElementById('vp2u-err'), btn=document.getElementById('vp2u-btn');
  const tipo=(document.querySelector('input[name="vp2u-tipo"]:checked')||{}).value, cat=document.getElementById('vp2u-cat').value, total=Number(document.getElementById('vp2u-total').value)||0, fecha=document.getElementById('vp2u-fecha').value||null;
  const neg=document.getElementById('vp2u-neg').value.trim(), mot=document.getElementById('vp2u-mot').value.trim(), files=[].slice.call(document.getElementById('vp2u-arch').files||[]);
  if(!(total>0)){ err.textContent='Escribe el total.'; return; } if(!files.length){ err.textContent='Sube al menos una foto, PDF o XML.'; return; } if(mot.length<5){ err.textContent='Escribe por qué lo capturas tú.'; return; }
  if(files.some(f=>f.size>10*1024*1024)){ err.textContent='Algún archivo pesa más de 10 MB.'; return; }
  const U=C.urg||{}; if(btn.disabled) return; btn.disabled=true;
  if(U.prom){ const t0=U.turno, antes=U.leido; btn.textContent='Leyendo la factura…'; await U.prom; if(U.turno!==t0||(!antes&&U.leido)){ btn.disabled=false; btn.textContent='Guardar comprobante'; err.textContent='Ya se leyó la factura: revisa los datos y guarda otra vez.'; return; } }
  const alto=t=>{ btn.disabled=false; btn.textContent='Guardar comprobante'; err.textContent=t; };
  const L=tipo==='factura_archivo'&&U.leido||null, dup=L?(U.dup||[]):[], comp=dup.length>0, ft=L&&Number(L.total)||0;
  if(comp&&!(document.getElementById('vp2u-comp')||{}).checked){ alto('Esta factura ya está registrada. Si es compartida, marca la casilla; si no, no la captures otra vez.'); return; }
  const ya=r2(dup.reduce((a,x)=>a+(Number(x.total)||0),0));
  if(ft&&files.length===1&&r2(ya+total)>r2(ft+1)&&!confirm((ya?'Con lo ya registrado ('+din(ya)+') se comprobarían '+din(ya+total):'Escribiste '+din(total))+', pero la factura es de '+din(ft)+'. ¿Guardar de todos modos?')){ alto('Corrige el total.'); return; }
  const esX=L&&L.fuente==='XML', parte=ft?Math.min(1,total/ft):1;
  btn.textContent='Subiendo…';
  try{ const c=await sb(), u=yo(), rutas=[];
    for(let i=0;i<files.length;i++){ const f=files[i], ext=(String(f.name||'').split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5)||'bin', ruta='viaticos/'+s.id+'/'+Date.now()+'_conta'+(i+1)+'.'+ext;
      const up=await c.storage.from(BUCKET).upload(ruta,f,{contentType:f.type||undefined,upsert:false}); if(up.error) throw up.error; rutas.push(ruta); }
    const xmlI=files.findIndex(f=>/\.xml$/i.test(f.name||'')||/xml/.test(f.type||'')), pdfI=files.findIndex((f,i)=>!/^image\//.test(f.type||'')&&!(/\.xml$/i.test(f.name||'')||/xml/.test(f.type||''))), fotoI=files.findIndex(f=>/^image\//.test(f.type||''));
    const fila={viatico_id:s.id,viatico_folio:s.folio,folio_servicio:s.folio_servicio||null,tecnico_email:s.responsable_email||null,tecnico_nombre:(s.responsable_nombre||'')+' (capturó Contabilidad)',categoria:cat,tipo:esX?'cfdi':tipo,estatus:'Aceptado',
      total,fecha_comprobante:fecha,emisor_nombre:tipo==='factura_archivo'?(neg||null):null,concepto:tipo==='no_deducible'?(neg||CATS[cat]):CATS[cat],xml_path:xmlI>=0?rutas[xmlI]:null,pdf_path:pdfI>=0?rutas[pdfI]:null,foto_path:fotoI>=0?rutas[fotoI]:null,
      revisado_por:u.nombre||u.correo,revisado_en:new Date().toISOString(),validacion:{archivos:rutas,capturadoPor:u.nombre||u.correo,motivoCaptura:mot,comentario:((document.getElementById('vp2u-com')||{}).value||'').trim()||undefined,avisos:['Capturado por Contabilidad: '+mot].concat(tipo==='factura_archivo'&&!esX?['Factura en foto o PDF: descargar el XML del SAT.']:[]).concat(comp?['Factura compartida entre técnicos: se capturó solo su parte.']:[]),ok:[]}};
    if(L){ if(L.uuid){ fila.validacion.uuidFactura=L.uuid; if(!comp) fila.uuid=L.uuid; } if(L.rfc) fila.emisor_rfc=L.rfc; if(ft) fila.validacion.facturaTotal=ft; fila.validacion.leidoDe=L.fuente;
      if(esX) Object.assign(fila,{serie_folio:L.serieFolio,receptor_rfc:L.receptorRfc,forma_pago:L.formaPago,metodo_pago:L.metodoPago,subtotal:L.subtotal?r2(L.subtotal*parte):null,iva:r2((L.iva||0)*parte)}); }
    const r=await c.from('ops_viaticos_comprobantes').insert(fila).select().single(); if(r.error){ if(String(r.error.code)==='23505') throw new Error('esta factura ya está registrada en otro comprobante vigente. Vuelve a elegir el archivo para ver en cuál.'); throw r.error; }
    (COMPS[s.id]=COMPS[s.id]||[]).push(r.data);
    if(s.responsable_email) avisoApp(s.responsable_email,'viat_tec_conta_captura','Contabilidad capturó por ti un comprobante de '+din(total)+' ('+CATS[cat]+') en tus viáticos '+s.folio+'.',s);
    if(window.tcReembolsoRevisar) window.tcReembolsoRevisar(s.id);
    toast('Comprobante guardado y aceptado.'); await window.__vp2Detalle(s.id,'conta'); pintarConta();
  }catch(e){ err.textContent='No se pudo guardar: '+(e.message||e); btn.disabled=false; btn.textContent='Guardar comprobante'; } };

window.__vp2ExportC=function(){ csv('viaticos_comprobacion',[['Folio','Responsable','Integrantes','Destino','Cliente','Empresa','Pagado el','Pagó','Forma','Referencia','Depositado','Comprobado','Falta','Límite','Estado','Comprobantes','% comprobado','Comidas asignado','Comidas comprobado','Hospedaje asignado','Hospedaje comprobado','Traslados asignado','Traslados comprobado','Otros asignado','Otros comprobado','Oculto de la vista','Motivo oculto']]
  .concat(C.lista.map(s=>{ const e=estConta(s); return [s.folio,s.responsable_nombre,s.integrantes,s.destino,s.cliente,s.empresa_entrega,s.entregado_en?String(s.entregado_en).slice(0,10):'',s.pagado_por_nombre,FORMAS[s.forma_entrega]||s.forma_entrega,s.referencia_pago||'',e.dep,e.comprobado,e.falta,s.fecha_limite_comprobacion,e.t,e.n].concat(colsAvance(s)); }))); };
window.__vp2Revisar=async function(compId,viaId,est){ let mot=null; if(est==='Rechazado'){ mot=prompt('¿Por qué se rechaza? (le llega al técnico)',''); if(mot===null) return; mot=mot.trim(); if(!mot){ alert('Escribe el motivo.'); return; } }
  try{ const c=await sb(), u=yo(); const r=await c.from('ops_viaticos_comprobantes').update({estatus:est,motivo_rechazo:mot,revisado_por:u.nombre||u.correo,revisado_en:new Date().toISOString()}).eq('id',compId); if(r.error) throw r.error;
    const x=(COMPS[viaId]||[]).find(k=>k.id===compId); const s=C.lista.find(k=>k.id===viaId);
    if(est==='Rechazado'&&x&&x.tecnico_email) avisoApp(x.tecnico_email,'viat_tec_rechazado','Contabilidad rechazó tu comprobante de '+din(x.total)+' en '+(s?s.folio:'tus viáticos')+': '+mot+'. Sube otro.',s||{id:viaId});
    if(window.tcReembolsoRevisar) window.tcReembolsoRevisar(viaId);
    await window.__vp2Detalle(viaId,'conta'); pintarConta(); }catch(e){ alert('No se pudo guardar: '+(e.message||e)); } };
window.__vp2Recordar=async function(id){ const s=C.lista.find(x=>x.id===id); if(!s) return; const e=estConta(s);
  const ok=await avisoApp(s.responsable_email,'viat_tec_recordatorio','Contabilidad: te falta comprobar '+din(e.falta)+' de tus viáticos '+s.folio+' (límite '+fc(s.fecha_limite_comprobacion)+'). Sube fotos o PDF de tus facturas en la app → Comprobar viáticos.',s);
  toast(ok?'Se le mandó el recordatorio a su app.':'No se pudo mandar el recordatorio.'); };

// ───────────── Cerrar / reabrir comprobación desde Contabilidad (20-nov-2026) ─────────────
// Mismo formato de "cierre" que Operaciones (opsViaGuardarCierre), para que ambos módulos lo lean igual.
window.__vp2AbrirCierre=async function(id){
  try{ const c=await sb(); const [r,k]=await Promise.all([ c.from('ops_solicitudes_viaticos').select(COLS).eq('id',id).single(), c.from('ops_viaticos_comprobantes').select('*').eq('viatico_id',id) ]);
    if(r.error) throw r.error; const s=r.data, comps=k.data||[]; COMPS[id]=comps;
    const ent=Number(s.monto_entregado)||0, acept=r2(comps.filter(x=>x.estatus==='Aceptado').reduce((a,x)=>a+(Number(x.total)||0),0)), pend=comps.filter(x=>x.estatus==='Por revisar').length, dif=r2(acept-ent);
    const ops=dif<-0.5?[['devolucion','El técnico devuelve '+din(-dif)],['descuento_nomina','Se descuenta '+din(-dif)+' vía nómina'],['absorbe_empresa','La empresa absorbe la diferencia (autorizado)']]
      :dif>0.5?[['reembolso','Se reembolsa '+din(dif)+' al técnico'],['reembolso_parcial','Se reembolsa solo un monto autorizado (menor a '+din(dif)+')'],['sin_reembolso','No se reembolsa el excedente']]:[['saldada','Saldada, sin diferencia']];
    modal('<div style="display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:18px;font-weight:800">Cerrar comprobación</div><div style="font-size:12.5px;color:#6b7280">'+esc(s.folio)+' · '+esc(s.responsable_nombre||s.integrantes||'')+' · '+esc(s.destino||'')+'</div></div><button class="vp2-ib" title="Volver" onclick="window.__vp2Detalle('+id+',\'conta\')">'+IC.cerrar+'</button></div>'+
      '<div style="font-size:13px;color:#334155;margin:12px 0;line-height:1.6">Depositado <b>'+din(ent)+'</b> · Aceptado <b>'+din(acept)+'</b> · Diferencia <b style="color:'+(dif<-0.5?'#b91c1c':dif>0.5?'#1d4ed8':'#15803d')+'">'+din(dif)+'</b></div>'+
      (pend?'<div style="background:#fef3c7;color:#92400e;border-radius:8px;padding:8px 10px;font-size:12px;margin-bottom:10px">Hay '+pend+' comprobante(s) sin revisar. No cuentan en la cuenta: acéptalos o recházalos antes de cerrar.</div>':'')+
      '<div style="font-size:12px;font-weight:700;color:#374151;margin-bottom:6px">¿Cómo queda?</div>'+
      ops.map((o,i)=>'<label style="display:block;border:1px solid #e5e7eb;border-radius:9px;padding:9px 10px;margin-bottom:6px;cursor:pointer;font-size:13px"><input type="radio" name="vp2-cierre" value="'+o[0]+'" data-txt="'+esc(o[1])+'" '+(i===0?'checked':'')+' onchange="var b=document.getElementById(\'vp2-cierre-parcial\');if(b)b.style.display=this.value===\'reembolso_parcial\'?\'block\':\'none\'"> '+o[1]+'</label>').join('')+
      (dif>0.5?'<div id="vp2-cierre-parcial" style="display:none;border:1px solid #bfdbfe;background:#eff6ff;border-radius:9px;padding:9px 10px;margin-bottom:6px"><div style="font-size:12px;font-weight:700;color:#1e3a8a;margin-bottom:4px">Monto a reembolsar</div><input id="vp2-cierre-monto" type="number" step="0.01" min="0.01" max="'+dif+'" class="vp2-in" style="width:100%;box-sizing:border-box" placeholder="Ej. '+dif+'"><div style="font-size:11.5px;color:#475569;margin-top:4px">Escribe en la nota el motivo (ej. el excedente de comidas no aplica). El reembolso automático en Pagos respeta este monto.</div></div>':'')+
      '<div style="font-size:12px;font-weight:700;color:#374151;margin:10px 0 4px">Nota (opcional)</div><textarea id="vp2-cierre-nota" class="vp2-in" style="width:100%;min-height:60px;box-sizing:border-box" placeholder="Medio, referencia, quién autorizó…"></textarea>'+
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="vp2-btn" onclick="window.__vp2Detalle('+id+',\'conta\')">Cancelar</button><button id="vp2-cierre-btn" class="vp2-btn pri" onclick="window.__vp2GuardarCierre('+id+','+dif+')">Cerrar comprobación</button></div>',true);
  }catch(e){ alert('No se pudo cargar: '+(e.message||e)); } };
window.__vp2GuardarCierre=async function(id,dif){ const r=document.querySelector('input[name="vp2-cierre"]:checked'); if(!r) return; const btn=document.getElementById('vp2-cierre-btn'); if(btn){ btn.disabled=true; btn.textContent='Guardando…'; }
  const u=yo(), ahora=new Date().toISOString(), nota=(document.getElementById('vp2-cierre-nota').value||'').trim();
  const cierre={resultado:r.value,resultadoTxt:r.getAttribute('data-txt'),monto:Math.abs(dif)||0,nota:nota||null,por:u.correo,porNombre:u.nombre,en:ahora};
  if(r.value==='reembolso_parcial'){ const m=r2(Number((document.getElementById('vp2-cierre-monto')||{}).value)||0);
    if(!(m>0)||m>=dif){ alert('Escribe un monto mayor a $0 y menor a '+din(dif)+'. Si es todo el excedente, elige "Se reembolsa '+din(dif)+' al técnico".'); if(btn){ btn.disabled=false; btn.textContent='Cerrar comprobación'; } return; }
    if(!nota){ alert('Escribe en la nota el motivo de reembolsar solo una parte.'); if(btn){ btn.disabled=false; btn.textContent='Cerrar comprobación'; } return; }
    cierre.monto=m; cierre.excedente=r2(dif); cierre.resultadoTxt='Se reembolsa '+din(m)+' al técnico (autorizado; excedente total '+din(dif)+')'; }
  try{ const c=await sb(); const q=await c.from('ops_solicitudes_viaticos').update({cierre,actualizado_en:ahora,actualizado_por:u.correo}).eq('id',id).select('id,folio,responsable_email').single(); if(q.error) throw q.error;
    const s=C.lista.find(x=>x.id===id); if(s) s.cierre=cierre;
    avisoApp(q.data.responsable_email,'viat_tec_cerrada','Contabilidad cerró la comprobación de tus viáticos '+q.data.folio+': '+cierre.resultadoTxt+'.',q.data);
    toast('Comprobación cerrada.'); await window.__vp2Detalle(id,'conta'); pintarConta();
  }catch(e){ alert('No se pudo cerrar: '+(e.message||e)); if(btn){ btn.disabled=false; btn.textContent='Cerrar comprobación'; } } };
window.__vp2Reabrir=async function(id){ if(!confirm('¿Reabrir esta comprobación para seguir revisándola?')) return; const u=yo();
  try{ const c=await sb(); const q=await c.from('ops_solicitudes_viaticos').update({cierre:null,actualizado_en:new Date().toISOString(),actualizado_por:u.correo}).eq('id',id); if(q.error) throw q.error;
    const s=C.lista.find(x=>x.id===id); if(s) s.cierre=null; toast('Comprobación reabierta.'); await window.__vp2Detalle(id,'conta'); pintarConta();
  }catch(e){ alert('No se pudo reabrir: '+(e.message||e)); } };

// ───────────── Avance por concepto, ocultar de la vista y mover comprobantes (7-dic-2026) ─────────────
// · Avance: cuánto se ha comprobado de lo depositado, en total y por concepto (comidas, hospedaje, traslados, otros).
//   Lo asignado sale de la solicitud; lo comprobado, de los comprobantes que no están rechazados.
// · Ocultar: solo administradores y Contabilidad. No borra nada; se guarda en tarifas.oculto y el viático
//   sigue en el Excel, en el historial y en Sobrantes. Se ve en el filtro «Ocultos» y se puede volver a mostrar.
// · Mover: pasa un comprobante al viático correcto (con archivos y estatus) y lo anota en el historial de los dos.
const ocultoDe=s=>!!(((s&&s.tarifas)||{}).oculto);
const GRUPOS_AV=[
  {k:'comidas',t:'Comidas',cats:['alimentos'],asig:s=>Number(s.alimentos)||0,c:'#f59e0b'},
  {k:'hospedaje',t:'Hospedaje',cats:['hospedaje'],asig:s=>Number(s.hospedaje)||0,c:'#6366f1'},
  {k:'traslados',t:'Traslados',cats:['transporte','gasolina','casetas'],asig:s=>(Number(s.gasolina)||0)+(Number((((s.tarifas||{}).vuelo)||{}).deposito)||0),c:'#0ea5e9'},
  {k:'otros',t:'Otros',cats:['otros'],asig:s=>Number(s.otros)||0,c:'#64748b'}];
// Lo asignado por concepto se ajusta a lo que de verdad se depositó: comidas y hospedaje primero; la gasolina y otros
// solo cuentan si quedó depósito para ellos (si la empresa los pagó directo, no se le piden al técnico).
function asigDe(s,dep){ const al=Number(s.alimentos)||0, ho=Number(s.hospedaje)||0; let resto=Math.max(0,(Number(dep)||0)-al-ho);
  // 10-dic-2026: Uber/taxi y boletos depositados (viajes en avión o autobús) también son traslados por comprobar.
  const trDep=(Number(s.gasolina)||0)+(Number((((s.tarifas||{}).vuelo)||{}).deposito)||0);
  const tr=Math.min(trDep,resto); resto-=tr; const ot=Math.min(Number(s.otros)||0,resto);
  return {comidas:al,hospedaje:ho,traslados:tr,otros:ot}; }
const grupoDeCat=cat=>GRUPOS_AV.find(g=>g.cats.includes(cat))||GRUPOS_AV[3];
const pctAv=(a,b)=>b>0?Math.round(a/b*1000)/10:(a>0?100:0);
function sumarAvance(lista){ const R={dep:0,acep:0,rev:0,falta:0,n:lista.length,g:{}}; GRUPOS_AV.forEach(g=>{ R.g[g.k]={asig:0,acep:0,rev:0}; });
  lista.forEach(s=>{ const e=estConta(s); R.dep+=e.dep; R.falta+=e.falta; const A=asigDe(s,e.dep); GRUPOS_AV.forEach(g=>{ R.g[g.k].asig+=A[g.k]; });
    (COMPS[s.id]||[]).forEach(cp=>{ if(cp.estatus==='Rechazado') return; const g=R.g[grupoDeCat(cp.categoria).k], m=Number(cp.total)||0; if(cp.estatus==='Aceptado'){ g.acep+=m; R.acep+=m; } else { g.rev+=m; R.rev+=m; } }); });
  return R; }
function barraAv(acep,rev,base,color,alto){ const b=base>0?base:Math.max(acep+rev,1), pa=Math.min(100,acep/b*100), pr=Math.max(0,Math.min(100-pa,rev/b*100));
  return '<div style="height:'+(alto||10)+'px;border-radius:99px;background:#eef0f3;overflow:hidden;display:flex" title="Sólido: aceptado · Claro: por revisar"><span style="width:'+pa.toFixed(1)+'%;background:'+color+'"></span><span style="width:'+pr.toFixed(1)+'%;background:'+color+';opacity:.38"></span></div>'; }
function avanceHTML(lista,titulo,corto){ if(!lista||!lista.length) return ''; const R=sumarAvance(lista), comp=R.acep+R.rev, p=pctAv(comp,R.dep), col=p>=95?'#15803d':p>=60?'#1d4ed8':'#b91c1c';
  if(!corto) C.avIds=lista.map(s=>s.id);
  const dato=(k,v,c)=>'<div style="min-width:118px"><div class="vp2-k">'+k+'</div><div style="font-size:15px;font-weight:800;color:'+(c||'#111827')+'">'+v+'</div></div>';
  const fila=g=>{ const x=R.g[g.k], cmp=x.acep+x.rev, falta=Math.max(0,x.asig-cmp), exc=Math.max(0,cmp-x.asig); if(!x.asig&&!cmp) return '';
    return '<div style="padding:7px 0;border-top:1px solid #f3f4f6"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;margin-bottom:5px"><span style="font-weight:700;display:flex;gap:7px;align-items:center"><span style="width:10px;height:10px;border-radius:3px;background:'+g.c+'"></span>'+g.t+'</span>'+
      '<span style="color:#4b5563"><b style="color:#111827">'+(x.asig?pctAv(cmp,x.asig)+'%':'sin asignar')+'</b> · '+din(cmp)+' de '+din(x.asig)+(x.rev>0.5?' · <span style="color:#1d4ed8">'+din(x.rev)+' por revisar</span>':'')+(falta>0.5?' · <span style="color:#b91c1c">falta '+din(falta)+'</span>':'')+(exc>0.5?' · <span style="color:#a16207" title="Se comprobó más de lo asignado a este concepto">excede '+din(exc)+'</span>':'')+'</span></div>'+barraAv(x.acep,x.rev,x.asig,g.c)+'</div>'; };
  const cuerpo='<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin:6px 0 10px"><div style="font-size:'+(corto?'22':'30')+'px;font-weight:900;color:'+col+';min-width:'+(corto?'70':'96')+'px">'+p+'%</div><div style="flex:1;min-width:160px">'+barraAv(R.acep,R.rev,R.dep,col,corto?10:14)+
      '<div style="font-size:11px;color:#6b7280;margin-top:4px">'+din(comp)+' comprobado de '+din(R.dep)+' depositado'+(R.n>1?' · '+R.n+' viáticos':'')+'</div></div></div>'+
    (corto?'':'<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:6px">'+dato('Depositado',din(R.dep))+dato('Comprobado · aceptado',din(R.acep),'#15803d')+dato('Por revisar',din(R.rev),'#1d4ed8')+dato('Falta comprobar',din(R.falta),R.falta>0.5?'#b91c1c':'#15803d')+'</div>')+
    GRUPOS_AV.map(fila).join('')+
    '<div style="font-size:10.5px;color:#9ca3af;margin-top:6px;line-height:1.45">Barra sólida = aceptado · clara = por revisar. Lo que no se compruebe se le cobra al técnico. Traslados junta taxis, Uber, autobús, gasolina y casetas. Lo asignado por concepto es solo lo que se depositó (lo que pagó la empresa directo no se le pide al técnico).</div>';
  if(corto) return '<div style="border:1px solid #e5e7eb;border-radius:12px;padding:9px 11px;margin-bottom:8px"><div class="vp2-k">'+esc(titulo||'Avance')+'</div>'+cuerpo+'</div>';
  return '<div style="background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:14px 16px;margin:12px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><div style="font-size:13.5px;font-weight:800;color:#111827">'+esc(titulo||'Avance de comprobación')+'</div>'+
    '<div style="display:flex;gap:6px;flex-wrap:wrap"><button class="vp2-btn" style="height:30px;font-size:11.5px" title="Muestra solo los viáticos que ya pasaron su fecha límite" onclick="window.__vp2C(\'ver\',\'vencido\')">Ver vencidos</button><button class="vp2-btn" style="height:30px;font-size:11.5px" title="Muestra los comprobantes que esperan tu revisión" onclick="window.__vp2C(\'ver\',\'revisar\')">Ver por revisar</button><button class="vp2-btn" style="height:30px;font-size:11.5px" title="Descarga este avance por viático y por concepto" onclick="window.__vp2ExportAvance()">'+IC.exp+' Exportar avance</button></div></div>'+cuerpo+'</div>'; }
function colsAvance(s){ const R=sumarAvance([s]), comp=R.acep+R.rev, o=(s.tarifas||{}).oculto; const out=[pctAv(comp,R.dep)+'%'];
  GRUPOS_AV.forEach(g=>{ const x=R.g[g.k]; out.push(r2(x.asig),r2(x.acep+x.rev)); }); out.push(o?'Sí':'No',o?(o.motivo||''):''); return out; }
window.__vp2ExportAvance=function(){ const ids=C.avIds||[], l=C.lista.filter(s=>ids.includes(s.id)); if(!l.length){ alert('No hay viáticos en la vista.'); return; }
  csv('avance_viaticos',[['Folio','Responsable','Destino','Depositado','Comprobado','Falta','% comprobado','Comidas asignado','Comidas comprobado','Hospedaje asignado','Hospedaje comprobado','Traslados asignado','Traslados comprobado','Otros asignado','Otros comprobado','Oculto de la vista','Motivo oculto']]
    .concat(l.map(s=>{ const e=estConta(s); return [s.folio,s.responsable_nombre,s.destino,e.dep,r2(e.comprobado),e.falta].concat(colsAvance(s)); }))); };
window.__vp2Ocultar=async function(id){ if(!esConta()){ alert('Solo administradores y Contabilidad pueden ocultar viáticos.'); return; }
  const mot=prompt('¿Por qué lo quitas de la vista? (queda en el historial)\n\nNo se borra nada: sigue en el Excel y en el historial. Lo encuentras en el filtro «Ocultos» y lo puedes volver a mostrar.',''); if(mot===null) return;
  try{ const u=yo(), en=new Date().toISOString(), m=mot.trim()||null;
    await tarifasMerge(id,t=>{ t.oculto={por:u.correo,porNombre:u.nombre||u.correo,en,motivo:m}; t.ocultoHist=(t.ocultoHist||[]).concat([{accion:'Ocultado de la vista',por:u.nombre||u.correo,correo:u.correo,en,motivo:m}]); });
    modal(''); toast('Viático oculto. Lo encuentras en el filtro «Ocultos».'); pintarConta();
  }catch(e){ alert('No se pudo ocultar: '+(e.message||e)); } };
window.__vp2Mostrar=async function(id){ if(!esConta()){ alert('Solo administradores y Contabilidad pueden hacer esto.'); return; }
  try{ const u=yo(), en=new Date().toISOString();
    await tarifasMerge(id,t=>{ delete t.oculto; t.ocultoHist=(t.ocultoHist||[]).concat([{accion:'Volvió a mostrarse',por:u.nombre||u.correo,correo:u.correo,en}]); });
    toast('El viático vuelve a verse en las listas.'); await window.__vp2Detalle(id,'conta'); pintarConta();
  }catch(e){ alert('No se pudo mostrar: '+(e.message||e)); } };
window.__vp2CompMover=function(compId,viaId){ if(!esConta()){ alert('Solo administradores y Contabilidad pueden mover comprobantes.'); return; }
  const x=(COMPS[viaId]||[]).find(k=>k.id===compId), o=C.lista.find(s=>s.id===viaId)||C.det; if(!x){ alert('No se encontró el comprobante; recarga la página e intenta de nuevo.'); return; }
  const ops=C.lista.filter(s=>s.id!==viaId).slice().sort((a,b)=>String(a.responsable_nombre||a.integrantes||'').localeCompare(String(b.responsable_nombre||b.integrantes||''),'es')||String(a.folio||'').localeCompare(String(b.folio||'')));
  modal('<div style="display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:18px;font-weight:800">Mover comprobante a otro viático</div><div style="font-size:12.5px;color:#6b7280">'+din(x.total)+' · '+esc(CATS[x.categoria]||x.categoria||'')+(x.emisor_nombre?' · '+esc(x.emisor_nombre):'')+' · hoy está en '+esc((o&&o.folio)||x.viatico_folio||'')+'</div></div><button class="vp2-ib" onclick="window.__vp2Detalle('+viaId+',\'conta\')">'+IC.cerrar+'</button></div>'+
    '<div style="font-size:12px;color:#374151;background:#ecfeff;border-radius:10px;padding:8px 11px;margin:10px 0;line-height:1.5">Úsalo cuando una factura quedó en el viático equivocado (por ejemplo, la de un técnico se cargó en el viático de otro). Se mueve tal cual, con sus archivos y su estatus, y queda anotado en el historial de los dos viáticos.</div>'+
    '<label class="vp2-lb">Busca el viático correcto<input id="vp2m-q" class="vp2-fi" placeholder="Nombre, folio o destino" oninput="window.__vp2MovFiltrar(this.value)"></label>'+
    '<select id="vp2m-sel" class="vp2-fi" size="8" style="height:auto;margin-top:6px">'+ops.map(s=>'<option value="'+s.id+'" data-q="'+esc(norm([s.responsable_nombre,s.integrantes,s.folio,s.destino].join(' ')))+'">'+esc((s.responsable_nombre||s.integrantes||'Sin responsable')+' · '+s.folio+' · '+(s.destino||''))+'</option>').join('')+'</select>'+
    '<label class="vp2-lb" style="margin-top:8px">Comentario (opcional)<textarea id="vp2m-com" class="vp2-fi" rows="2" placeholder="Ej. es la factura de Alan, se cargó por error aquí"></textarea></label>'+
    '<div id="vp2m-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
    '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="vp2-btn" onclick="window.__vp2Detalle('+viaId+',\'conta\')">Cancelar</button><button id="vp2m-btn" class="vp2-btn pri" onclick="window.__vp2CompMoverOk('+compId+','+viaId+')">Mover aquí</button></div>',true); };
window.__vp2MovFiltrar=function(q){ const t=norm(q), sel=document.getElementById('vp2m-sel'); if(!sel) return; [...sel.options].forEach(op=>{ op.hidden=!!t&&!String(op.dataset.q||'').includes(t); }); };
window.__vp2CompMoverOk=async function(compId,viaId){ if(!esConta()) return; const sel=document.getElementById('vp2m-sel'), err=document.getElementById('vp2m-err'), btn=document.getElementById('vp2m-btn'), com=(document.getElementById('vp2m-com')||{}).value||'';
  const dest=Number(sel&&sel.value), x=(COMPS[viaId]||[]).find(k=>k.id===compId), d=C.lista.find(s=>s.id===dest);
  if(!dest||!d){ err.textContent='Elige el viático al que va la factura.'; return; } if(!x){ err.textContent='No se encontró el comprobante; recarga la página.'; return; }
  btn.disabled=true; btn.textContent='Moviendo…';
  try{ const c=await sb(), u=yo(), ahora=new Date().toISOString(), deF=x.viatico_folio||((C.lista.find(s=>s.id===viaId)||{}).folio)||null;
    const val=JSON.parse(JSON.stringify(x.validacion||{})); val.historial=(val.historial||[]).concat([{en:ahora,por:u.nombre||u.correo,correo:u.correo,cambios:['Movido de '+(deF||'otro viático')+' a '+d.folio],comentario:com.trim()||null}]);
    const r=await c.from('ops_viaticos_comprobantes').update({viatico_id:dest,viatico_folio:d.folio,validacion:val}).eq('id',compId).select('id');
    if(r.error) throw r.error; if(!(r.data||[]).length) throw new Error('La base de datos no dejó guardar (sin permiso).');
    const reg={en:ahora,por:u.nombre||u.correo,correo:u.correo,comentario:com.trim()||null,total:x.total,categoria:x.categoria,emisor:x.emisor_nombre||null};
    try{ await tarifasMerge(viaId,t=>{ t.comprobantesMovidos=(t.comprobantesMovidos||[]).concat([Object.assign({},reg,{hacia:d.folio})]); });
      await tarifasMerge(dest,t=>{ t.comprobantesMovidos=(t.comprobantesMovidos||[]).concat([Object.assign({},reg,{desde:deF})]); }); }
    catch(e){ alert('Se movió, pero no se pudo anotar en el historial: '+(e.message||e)); }
    toast('Comprobante movido a '+d.folio+'.'); await trasCambio(viaId,'conta');
  }catch(e){ err.textContent='No se pudo mover: '+(e.message||e); btn.disabled=false; btn.textContent='Mover aquí'; } };

// ───────────── Comentarios por factura, posibles duplicados, revisión rápida y recordatorios (7-dic-2026) ─────────────
// · Comentarios: cada comprobante guarda notas libres en validacion.comentarios [{por,correo,en,texto}];
//   el comentario que escribe el técnico al subirlo va en validacion.comentario. No se necesitan columnas nuevas.
// · Posible duplicado: mismo folio fiscal, o mismo monto y concepto con el mismo negocio, en otro viático.
// · Revisión rápida: Contabilidad ve cada comprobante pendiente en grande y decide «Sí va» / «No va».
function comentariosCompHTML(cp){ const v=cp.validacion||{}, l=[];
  if(v.comentario) l.push({por:String(cp.tecnico_nombre||'Técnico').replace(/\s*\(capturó Contabilidad\)/,''),texto:v.comentario,en:cp.creado_en});
  (v.comentarios||[]).forEach(x=>l.push(x)); if(!l.length) return '';
  return '<div style="background:#f8fafc;border:1px solid #eef2f7;border-radius:8px;padding:6px 8px;margin-top:6px">'+l.map(x=>'<div style="font-size:11.5px;color:#334155;line-height:1.4"><b>'+esc(x.por||'')+'</b> <span style="color:#9ca3af;font-size:10.5px">'+fh(x.en)+'</span><br>'+esc(x.texto||'')+'</div>').join('<div style="height:5px"></div>')+'</div>'; }
const PAL_VACIAS=['hotel','hoteles','factura','servicio','servicios','del','las','los','sa','cv','de','la','el','y','s','rl'];
function posibleDuplicado(cp,viaId){ const tot=Number(cp.total)||0; if(!(tot>0)||cp.estatus==='Rechazado') return null;
  const w=norm(cp.emisor_nombre||'').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(x=>x.length>2&&!PAL_VACIAS.includes(x));
  for(const s of C.lista){ if(s.id===viaId) continue;
    for(const o of (COMPS[s.id]||[])){ if(o.estatus==='Rechazado') continue;
      if(cp.uuid&&o.uuid&&String(cp.uuid).toUpperCase()===String(o.uuid).toUpperCase()) return {s,o,por:'el mismo folio fiscal'};
      if(Math.abs((Number(o.total)||0)-tot)<0.01&&o.categoria===cp.categoria){ if(!w.length&&tot<500) continue; const w2=norm(o.emisor_nombre||'');
        if(!w.length||w.some(x=>w2.includes(x))) return {s,o,por:'el mismo monto'+(w.length?' y el mismo negocio':'')}; } } }
  return null; }
function dupHTML(cp,viaId){ const d=posibleDuplicado(cp,viaId); if(!d) return '';
  return '<div style="font-size:11px;color:#92400e;font-weight:700;background:#fffbeb;border:1px solid #fde68a;border-radius:8px;padding:5px 8px;margin-top:5px">Posible factura repetida: tiene '+esc(d.por)+' que una de '+din(d.o.total)+' en <b>'+esc(d.s.folio)+'</b> ('+esc(d.s.responsable_nombre||'')+'). Revisa antes de aceptarla.</div>'; }
window.__vp2CompComentar=function(compId,viaId,desde){ const x=(COMPS[viaId]||[]).find(k=>k.id===compId); if(!x){ alert('No se encontró el comprobante; recarga la página e intenta de nuevo.'); return; }
  modal('<div style="display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:18px;font-weight:800">Comentario</div><div style="font-size:12.5px;color:#6b7280">'+din(x.total)+' · '+esc(CATS[x.categoria]||x.categoria||'')+(x.emisor_nombre?' · '+esc(x.emisor_nombre):'')+' · '+esc(x.viatico_folio||'')+'</div></div><button class="vp2-ib" onclick="window.__vp2Detalle('+viaId+',\''+(desde||'conta')+'\')">'+IC.cerrar+'</button></div>'+
    comentariosCompHTML(x)+
    '<label class="vp2-lb" style="margin-top:10px">Escribe lo que quieras sobre esta factura<textarea id="vp2k-txt" class="vp2-fi" rows="3" placeholder="Ej. es la noche del 30 de nov; el técnico compartió cuarto con Alan"></textarea></label>'+
    '<div style="font-size:11px;color:#6b7280">Queda guardado con tu nombre y la fecha. Lo ven Contabilidad, Pagos, Operaciones y el técnico en su app.</div>'+
    '<div id="vp2k-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
    '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="vp2-btn" onclick="window.__vp2Detalle('+viaId+',\''+(desde||'conta')+'\')">Volver</button><button id="vp2k-btn" class="vp2-btn pri" onclick="window.__vp2CompComentarOk('+compId+','+viaId+',\''+(desde||'conta')+'\')">Guardar comentario</button></div>',true);
  setTimeout(()=>{ const t=document.getElementById('vp2k-txt'); if(t) t.focus(); },50); };
async function agregarComentarioComp(compId,texto){ const c=await sb(), u=yo(); const r0=await c.from('ops_viaticos_comprobantes').select('validacion').eq('id',compId).single(); if(r0.error) throw r0.error;
  const val=JSON.parse(JSON.stringify(r0.data.validacion||{})); val.comentarios=(val.comentarios||[]).concat([{por:u.nombre||u.correo,correo:u.correo,en:new Date().toISOString(),texto}]);
  const r=await c.from('ops_viaticos_comprobantes').update({validacion:val}).eq('id',compId).select('id'); if(r.error) throw r.error; if(!(r.data||[]).length) throw new Error('La base de datos no dejó guardar (sin permiso).');
  Object.keys(COMPS).forEach(k=>(COMPS[k]||[]).forEach(o=>{ if(o.id===compId) o.validacion=val; })); return val; }
window.__vp2CompComentarOk=async function(compId,viaId,desde){ const t=((document.getElementById('vp2k-txt')||{}).value||'').trim(), err=document.getElementById('vp2k-err'), btn=document.getElementById('vp2k-btn');
  if(!t){ err.textContent='Escribe el comentario.'; return; } btn.disabled=true; btn.textContent='Guardando…';
  try{ await agregarComentarioComp(compId,t); toast('Comentario guardado.');
    if(desde==='ops') await trasCambio(viaId,'ops'); else { await window.__vp2Detalle(viaId,desde); if(document.getElementById('vp-conta')) pintarConta(); }
  }catch(e){ err.textContent='No se pudo guardar: '+(e.message||e); btn.disabled=false; btn.textContent='Guardar comentario'; } };
function accionesRapidas(todos){ const abiertos=todos.filter(x=>!x.s.cierre);
  const rev=abiertos.reduce((a,x)=>a+(COMPS[x.s.id]||[]).filter(k=>k.estatus==='Por revisar').length,0);
  const deben=abiertos.filter(x=>x.e.falta>0.5&&x.s.responsable_email&&(x.e.k==='vencido'||x.e.k==='pend')).length;
  if(!rev&&!deben) return '';
  return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 0">'+
    (rev?'<button class="vp2-btn pri" title="Ve cada factura en grande y decide si va o no va" onclick="window.__vp2RevRapida()">'+IC.doc+' Revisar facturas una por una ('+rev+')</button>':'')+
    (deben?'<button class="vp2-btn dark" title="Le manda a cada técnico un aviso a su app con lo que le falta comprobar" onclick="window.__vp2RecordarTodos()">Recordar a todos los que deben ('+deben+')</button>':'')+'</div>'; }
window.__vp2RecordarTodos=async function(){ const l=C.lista.filter(s=>!ocultoDe(s)&&!s.cierre&&s.responsable_email).filter(s=>{ const e=estConta(s); return e.falta>0.5&&(e.k==='vencido'||e.k==='pend'); });
  if(!l.length){ alert('Nadie tiene comprobaciones pendientes.'); return; }
  if(!confirm('Se le mandará un aviso a la app a '+l.length+' técnico(s) con lo que le falta comprobar. ¿Enviar?')) return;
  let ok=0; for(const s of l){ const e=estConta(s); try{ if(await avisoApp(s.responsable_email,'viat_tec_recordatorio','Contabilidad: te falta comprobar '+din(e.falta)+' de tus viáticos '+s.folio+(e.k==='vencido'?' (YA VENCIÓ)':' (límite '+fc(s.fecha_limite_comprobacion)+')')+'. Abre la app → Comprobar viáticos y tómale foto a tus facturas.',s)) ok++; }catch(_){} }
  toast('Recordatorio enviado a '+ok+' de '+l.length+' técnico(s).'); };
window.__vp2RevRapida=function(){ const q=[]; C.lista.filter(s=>!ocultoDe(s)&&!s.cierre).forEach(s=>(COMPS[s.id]||[]).filter(x=>x.estatus==='Por revisar').forEach(x=>q.push({s,x})));
  q.sort((a,b)=>String(a.s.responsable_nombre||'').localeCompare(String(b.s.responsable_nombre||''),'es')||String(a.x.creado_en||'').localeCompare(String(b.x.creado_en||'')));
  C.rq=q; C.ri=0; pintarRev(); };
async function pintarRev(){ const q=C.rq||[], i=C.ri||0;
  if(i>=q.length){ modal('<div style="text-align:center;padding:24px 10px"><div style="font-size:20px;font-weight:800;color:#15803d">¡Listo!</div><div style="font-size:13px;color:#4b5563;margin:8px 0 16px">'+(q.length?'Revisaste los '+q.length+' comprobantes pendientes.':'No hay comprobantes por revisar.')+'</div><button class="vp2-btn pri" onclick="window.__vp2Cerrar()">Cerrar</button></div>',true); if(document.getElementById('vp-conta')) pintarConta(); return; }
  const {s,x}=q[i], v=x.validacion||{}, arch=(v.archivos||[]).length?v.archivos:[x.foto_path,x.pdf_path,x.xml_path].filter(Boolean);
  modal('<div style="padding:30px;text-align:center;color:#6b7280">Cargando la factura '+(i+1)+' de '+q.length+'…</div>');
  let vista='<div style="color:#9ca3af;font-size:13px;padding:40px;text-align:center">Sin archivo</div>';
  if(arch.length){ try{ const c=await sb(); const r=await c.storage.from(BUCKET).createSignedUrl(arch[0],900); if(r.error) throw r.error; const u=r.data.signedUrl;
      vista=/\.(jpe?g|png|webp|gif|heic)$/i.test(arch[0])?'<img src="'+esc(u)+'" style="width:100%;max-height:68vh;object-fit:contain;border-radius:10px;background:#f3f4f6">'
        :/\.pdf$/i.test(arch[0])?'<iframe src="'+esc(u)+'" style="width:100%;height:68vh;border:none;border-radius:10px;background:#f3f4f6"></iframe>'
        :'<a href="'+esc(u)+'" target="_blank" class="vp2-btn">Abrir archivo</a>'; }catch(e){ vista='<div style="color:#b91c1c;font-size:12px">No se pudo abrir el archivo: '+esc(e.message||e)+'</div>'; } }
  const otros=arch.slice(1).map((ru,k)=>'<button class="vp2-btn" style="height:28px;font-size:11px" onclick="window.__vp2Archivo(\''+esc(ru)+'\')">Archivo '+(k+2)+'</button>').join('');
  const fila=(k,val)=>val?'<div style="display:flex;justify-content:space-between;gap:10px;font-size:12.5px;padding:4px 0;border-bottom:1px solid #f3f4f6"><span style="color:#6b7280">'+k+'</span><span style="font-weight:700;text-align:right">'+val+'</span></div>':'';
  modal('<div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div><div style="font-size:12px;color:#6b7280;font-weight:700">Factura '+(i+1)+' de '+q.length+'</div><div style="font-size:18px;font-weight:800">'+esc(s.responsable_nombre||s.integrantes||'')+' · '+esc(s.folio)+'</div></div><button class="vp2-ib" onclick="window.__vp2Cerrar();pintarContaSafe()">'+IC.cerrar+'</button></div>'+
    '<div style="height:6px;background:#eef0f3;border-radius:99px;margin:8px 0 12px;overflow:hidden"><span style="display:block;height:100%;width:'+Math.round(i/q.length*100)+'%;background:#15803d"></span></div>'+
    '<div style="display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:16px">'+
      '<div>'+vista+(otros?'<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">'+otros+'</div>':'')+'</div>'+
      '<div><div style="font-size:26px;font-weight:900;color:#111827">'+din(x.total)+'</div><div style="font-size:13px;color:#4b5563;margin-bottom:8px">'+esc(CATS[x.categoria]||x.categoria||'')+' · '+(x.tipo==='no_deducible'?'Sin factura':'Factura')+'</div>'+
        fila('Fecha',fc(x.fecha_comprobante))+fila('Negocio',esc(x.emisor_nombre||''))+fila('RFC',esc(x.emisor_rfc||''))+fila('Destino',esc(s.destino||''))+fila('Viaje',fc(s.fecha_salida)+' → '+fc(s.fecha_regreso))+fila('Subió',esc(x.tecnico_nombre||'')+' · '+fh(x.creado_en))+
        (v.avisos||[]).map(a=>'<div style="font-size:11.5px;color:#b45309;margin-top:5px">'+esc(a)+'</div>').join('')+
        dupHTML(x,s.id)+comentariosCompHTML(x)+
        '<label class="vp2-lb" style="margin-top:10px">Comentario (obligatorio si no va)<textarea id="vp2r-txt" class="vp2-fi" rows="2" placeholder="Ej. la fecha no corresponde al viaje"></textarea></label>'+
        '<div id="vp2r-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button id="vp2r-si" class="vp2-btn" style="height:46px;font-size:15px;background:#15803d;border-color:#15803d;color:#fff" onclick="window.__vp2RevOk(\'Aceptado\')">✓ Sí va</button><button id="vp2r-no" class="vp2-btn" style="height:46px;font-size:15px;background:#dc2626;border-color:#dc2626;color:#fff" onclick="window.__vp2RevOk(\'Rechazado\')">✗ No va</button></div>'+
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="vp2-btn" onclick="window.__vp2RevSaltar()">Saltar</button>'+(esConta()?'<button class="vp2-btn" style="border-color:#0891b2;color:#0891b2" onclick="window.__vp2CompMover('+x.id+','+s.id+')">Mover a otro viático</button>':'')+'<button class="vp2-btn" onclick="window.__vp2Detalle('+s.id+',\'conta\')">Ver ficha completa</button></div>'+
      '</div></div>'); }
window.pintarContaSafe=function(){ if(document.getElementById('vp-conta')) pintarConta(); };
window.__vp2RevSaltar=function(){ C.ri=(C.ri||0)+1; pintarRev(); };
window.__vp2RevOk=async function(est){ const it=(C.rq||[])[C.ri||0]; if(!it) return; const {s,x}=it; const t=((document.getElementById('vp2r-txt')||{}).value||'').trim(), err=document.getElementById('vp2r-err');
  if(est==='Rechazado'&&!t){ err.textContent='Escribe por qué no va: le llega al técnico.'; return; }
  ['vp2r-si','vp2r-no'].forEach(id=>{ const b=document.getElementById(id); if(b) b.disabled=true; });
  try{ const c=await sb(), u=yo(), ahora=new Date().toISOString(); const upd={estatus:est,motivo_rechazo:est==='Rechazado'?t:null,revisado_por:u.nombre||u.correo,revisado_en:ahora};
    if(t&&est==='Aceptado'){ const val=JSON.parse(JSON.stringify(x.validacion||{})); val.comentarios=(val.comentarios||[]).concat([{por:u.nombre||u.correo,correo:u.correo,en:ahora,texto:t}]); upd.validacion=val; }
    const r=await c.from('ops_viaticos_comprobantes').update(upd).eq('id',x.id).select('id'); if(r.error) throw r.error; if(!(r.data||[]).length) throw new Error('La base de datos no dejó guardar (sin permiso).');
    Object.assign(x,upd);
    if(est==='Rechazado'&&x.tecnico_email) avisoApp(x.tecnico_email,'viat_tec_rechazado','Contabilidad rechazó tu comprobante de '+din(x.total)+' en '+s.folio+': '+t+'. Sube otro.',s);
    C.ri=(C.ri||0)+1; pintarRev();
  }catch(e){ err.textContent='No se pudo guardar: '+(e.message||e); ['vp2r-si','vp2r-no'].forEach(id=>{ const b=document.getElementById(id); if(b) b.disabled=false; }); } };

// ───────────── Comprobantes: edición total, borrado, sobrantes y seguimiento (19-nov-2026) ─────────────
// · Solo Contabilidad (contabilidad@) edita todo un comprobante o lo borra. Cada cambio queda en el historial,
//   con comentario opcional: ediciones en validacion.historial del comprobante; borrados en
//   tarifas.comprobantesEliminados del viático (los archivos se conservan en el bucket para auditoría).
// · Sobrante = lo comprobado y aceptado de más sobre lo depositado. Se guarda en tarifas.sobrante del viático
//   y Contabilidad lo destina a una cuenta de acreedor (sección Sobrantes). No requiere tablas nuevas.
// · Seguimiento: las vistas de Operaciones que no existían en Contabilidad (por etapa, quién debe, por empresa).
const CORREO_CONTA='contabilidad@tecnocontrol.com.mx';
// 7-dic-2026: los administradores generales (ADMIN_EMAILS) también pueden editar, mover, eliminar y ocultar en Contabilidad.
const esAdminViat=()=>{ const e=yo().correo; return !!(e&&Array.isArray(window.ADMIN_EMAILS)&&window.ADMIN_EMAILS.map(x=>String(x).toLowerCase()).includes(e)); };
const esConta=()=>yo().correo===CORREO_CONTA||esAdminViat();
window.__vp2EsConta=esConta;
const r2=n=>Math.round((Number(n)||0)*100)/100;
const TIPOS_COMP={cfdi:'Factura (XML)',factura_archivo:'Factura en foto o PDF',no_deducible:'Sin factura (no deducible)'};
const EST_COMP=['Por revisar','Aceptado','Rechazado'];
const EST_SOB=['Por destinar','Destinado a cuenta','Saldado','No aplica'];
const CAMPOS_COMP=[['tipo','Tipo'],['categoria','Concepto'],['total','Total'],['fecha_comprobante','Fecha'],['emisor_nombre','Emisor'],['emisor_rfc','RFC'],['concepto','Descripción'],['forma_pago','Forma de pago'],['uuid','UUID'],['estatus','Estatus'],['motivo_rechazo','Motivo de rechazo']];
// 23-dic-2026: el sobrante puede ir «con reembolso» (lo deposita Pagos) o «sin reembolso» (se va a otra cuenta).
const CTA_REEMB='Reembolso al técnico (Pagos)', REF_REEMB='Reembolso automático en Pagos', DESDE_REEMB='2026-12-01';
const reembDe=(s,so)=>(so&&so.reembolso)||((s.cierre||{}).resultado==='sin_reembolso'?'no':(so&&so.auto?'si':''));
const dsd=d=>d==='ops'?'ops':'conta';
function sobranteDe(s,comps){ const dep=s.monto_entregado!=null?Number(s.monto_entregado):depositoDe(s); const acept=(comps||[]).filter(x=>x.estatus==='Aceptado').reduce((a,x)=>a+(Number(x.total)||0),0); return {dep:r2(dep),acept:r2(acept),exc:r2(acept-dep)}; }
async function trasCambio(viaId,desde){ modal(''); if(window.tcReembolsoRevisar) window.tcReembolsoRevisar(viaId);
  if(desde==='ops'){ if(typeof window.opsViaRefrescarComp==='function') await window.opsViaRefrescarComp(viaId); return; }
  if(document.getElementById('vp-conta')) await cargarConta(); await window.__vp2Detalle(viaId,'conta'); }
async function tarifasMerge(viaId,fn){ const c=await sb(); const r=await c.from('ops_solicitudes_viaticos').select('tarifas').eq('id',viaId).single(); if(r.error) throw r.error;
  const t=JSON.parse(JSON.stringify(r.data.tarifas||{})); fn(t);
  const u=await c.from('ops_solicitudes_viaticos').update({tarifas:t,actualizado_en:new Date().toISOString(),actualizado_por:yo().correo}).eq('id',viaId).select('id');
  if(u.error) throw u.error; if(!(u.data||[]).length) throw new Error('La base de datos no dejó guardar (sin permiso o el viático ya no existe).');
  [C.lista,C.todas||[]].forEach(l=>{ const s=l.find(x=>x.id===viaId); if(s) s.tarifas=t; }); return t; }
const histHTML=(l,col)=>(l||[]).length?'<div class="vp2-tl">'+l.slice().reverse().map(h=>'<div style="--c:'+col+'"><b>'+esc(h.por||'')+'</b> · '+fh(h.en)+'<br>'+esc((h.cambios||[]).join('; '))+(h.comentario?'<br><i style="color:#6b7280">“'+esc(h.comentario)+'”</i>':'')+'</div>').join('')+'</div>':'';

// ── Editar comprobante (todo) ──
window.__vp2CompEditar=async function(compId,viaId,desde){ desde=dsd(desde); if(!esConta()){ alert('Solo Contabilidad puede editar comprobantes.'); return; } css();
  try{ const c=await sb(); const r=await c.from('ops_viaticos_comprobantes').select('*').eq('id',compId).single(); if(r.error) throw r.error; const x=r.data; window.__vp2CompActual=x;
    const v=k=>esc(x[k]==null?'':x[k]); const opt=(o,sel)=>Object.keys(o).map(k=>'<option value="'+k+'"'+(k===sel?' selected':'')+'>'+esc(o[k])+'</option>').join('');
    const inp=(k,t,extra)=>'<label class="vp2-lb">'+t+'<input id="vp2e-'+k+'" class="vp2-fi" value="'+v(k)+'" '+(extra||'')+'></label>';
    modal('<div style="display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:18px;font-weight:800">Editar comprobante</div><div style="font-size:12.5px;color:#6b7280">'+esc(x.viatico_folio||'')+' · lo subió '+esc(x.tecnico_nombre||'')+' · '+fh(x.creado_en)+'</div></div><button class="vp2-ib" onclick="window.__vp2Cerrar()">'+IC.cerrar+'</button></div>'+
      '<div style="font-size:12px;color:#374151;background:#f5f3ff;border-radius:10px;padding:8px 11px;margin:10px 0">Cambia lo que necesites. Cada cambio queda en el historial con tu nombre, la fecha y tu comentario.</div>'+
      '<div class="vp2-gr" style="grid-template-columns:1fr 1fr;margin:0">'+
        '<label class="vp2-lb">Tipo<select id="vp2e-tipo" class="vp2-fi">'+opt(TIPOS_COMP,x.tipo)+'</select></label>'+
        '<label class="vp2-lb">Concepto<select id="vp2e-categoria" class="vp2-fi">'+opt(CATS,x.categoria)+'</select></label>'+
        inp('total','Total $','type="number" step="0.01" min="0"')+
        '<label class="vp2-lb">Fecha del comprobante<input id="vp2e-fecha_comprobante" type="date" class="vp2-fi" value="'+esc(String(x.fecha_comprobante||'').slice(0,10))+'"></label>'+
        inp('emisor_nombre','Emisor o negocio')+inp('emisor_rfc','RFC del emisor')+inp('concepto','Descripción')+inp('forma_pago','Forma de pago SAT','placeholder="28 = débito, 01 = efectivo"')+
        inp('uuid','UUID (folio fiscal)')+
        '<label class="vp2-lb">Estatus<select id="vp2e-estatus" class="vp2-fi">'+EST_COMP.map(e=>'<option'+(e===x.estatus?' selected':'')+'>'+e+'</option>').join('')+'</select></label>'+
      '</div>'+inp('motivo_rechazo','Motivo de rechazo (solo si lo rechazas; le llega al técnico)')+
      '<label class="vp2-lb">Agregar o reemplazar archivo (XML, PDF o foto)<input id="vp2e-arch" type="file" accept=".xml,text/xml,application/xml,application/pdf,image/*" class="vp2-fi" style="padding:7px"></label>'+
      '<label class="vp2-lb">Comentario (opcional)<textarea id="vp2e-com" class="vp2-fi" rows="2" placeholder="Ej. el técnico capturó mal el total"></textarea></label>'+
      (((x.validacion||{}).historial||[]).length?'<div class="vp2-sec">Historial de cambios</div>'+histHTML(x.validacion.historial,'#7c3aed'):'')+
      '<div id="vp2e-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="vp2-btn" style="color:#b91c1c;border-color:#fecaca;margin-right:auto" onclick="window.__vp2CompEliminar('+x.id+','+x.viatico_id+',\''+desde+'\')">Eliminar factura</button>'+
      '<button class="vp2-btn" onclick="window.__vp2Cerrar()">Cancelar</button><button id="vp2e-btn" class="vp2-btn pri" onclick="window.__vp2CompGuardar('+x.id+',\''+desde+'\')">Guardar cambios</button></div>');
  }catch(e){ alert('No se pudo abrir el comprobante: '+(e.message||e)); } };
window.__vp2CompGuardar=async function(compId,desde){ desde=dsd(desde); const x=window.__vp2CompActual; if(!x||x.id!==compId||!esConta()) return;
  const g=k=>document.getElementById('vp2e-'+k), err=g('err'), btn=g('btn');
  const nuevo={}; CAMPOS_COMP.forEach(([k])=>{ const el=g(k); if(!el) return; const t=String(el.value).trim(); nuevo[k]=k==='total'?r2(t):(t===''?null:t); });
  if(!(nuevo.total>0)){ err.textContent='El total debe ser mayor a cero.'; return; }
  if(nuevo.estatus==='Rechazado'&&!nuevo.motivo_rechazo){ err.textContent='Escribe el motivo del rechazo: le llega al técnico.'; return; }
  if(nuevo.estatus!=='Rechazado') nuevo.motivo_rechazo=null;
  const fmt=(k,val)=>val==null||val===''?'(vacío)':k==='total'?din(val):k==='tipo'?(TIPOS_COMP[val]||val):k==='categoria'?(CATS[val]||val):String(val);
  const cambios={}, txt=[];
  CAMPOS_COMP.forEach(([k,lbl])=>{ if(!(k in nuevo)) return; const a=k==='total'?r2(x[k]):(x[k]==null||x[k]===''?null:(k==='fecha_comprobante'?String(x[k]).slice(0,10):String(x[k]))); const b=nuevo[k];
    if(String(a==null?'':a)!==String(b==null?'':b)){ cambios[k]=b; txt.push(lbl+': '+fmt(k,a)+' → '+fmt(k,b)); } });
  const f=(g('arch').files||[])[0], com=g('com').value.trim();
  if(f&&f.size>10*1024*1024){ err.textContent='El archivo pesa más de 10 MB.'; return; }
  if(!txt.length&&!f&&!com){ err.textContent='No cambiaste nada.'; return; }
  btn.disabled=true; btn.textContent='Guardando…';
  try{ const c=await sb(), u=yo(), ahora=new Date().toISOString(); const val=JSON.parse(JSON.stringify(x.validacion||{}));
    if(f){ const ext=(String(f.name||'').split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,5)||'bin', ruta='viaticos/'+x.viatico_id+'/'+Date.now()+'_conta_edit.'+ext;
      const up=await c.storage.from(BUCKET).upload(ruta,f,{contentType:f.type||undefined,upsert:false}); if(up.error) throw up.error;
      const campo=ext==='xml'||/xml/.test(f.type||'')?'xml_path':/^image\//.test(f.type||'')?'foto_path':'pdf_path'; cambios[campo]=ruta;
      if((val.archivos||[]).length) val.archivos=val.archivos.concat([ruta]); else if((cambios.tipo||x.tipo)==='factura_archivo') val.archivos=[x.pdf_path,x.foto_path].filter(Boolean).concat([ruta]);
      txt.push('Archivo agregado: '+(f.name||ext)); }
    if('estatus' in cambios){ cambios.revisado_por=u.nombre||u.correo; cambios.revisado_en=ahora; }
    val.historial=(val.historial||[]).concat([{en:ahora,por:u.nombre||u.correo,correo:u.correo,cambios:txt.length?txt:['Comentario'],comentario:com||null}]);
    cambios.validacion=val;
    const r=await c.from('ops_viaticos_comprobantes').update(cambios).eq('id',compId).select('id');
    if(r.error){ if(String(r.error.code)==='23505') throw new Error('Ese UUID ya está registrado en otro comprobante vigente.'); throw r.error; }
    if(!(r.data||[]).length) throw new Error('La base de datos no dejó guardar (sin permiso).');
    if(cambios.estatus==='Rechazado'&&x.tecnico_email) avisoApp(x.tecnico_email,'viat_tec_rechazado','Contabilidad rechazó tu comprobante de '+din(nuevo.total)+' en '+(x.viatico_folio||'tus viáticos')+': '+nuevo.motivo_rechazo+'. Sube otro.',{id:x.viatico_id,folio:x.viatico_folio});
    toast('Comprobante actualizado.'); await trasCambio(x.viatico_id,desde);
  }catch(e){ err.textContent='No se pudo guardar: '+(e.message||e); btn.disabled=false; btn.textContent='Guardar cambios'; } };

// ── Eliminar factura ──
window.__vp2CompEliminar=function(compId,viaId,desde){ desde=dsd(desde); const x=window.__vp2CompActual; if(!x||x.id!==compId||!esConta()) return;
  modal('<div style="font-size:18px;font-weight:800">Eliminar factura</div>'+
    '<div style="font-size:13px;color:#374151;margin:8px 0 12px;line-height:1.55">Vas a borrar el comprobante de <b>'+din(x.total)+'</b> ('+esc(CATS[x.categoria]||x.categoria||'')+') de '+esc(x.viatico_folio||'')+'. Deja de contar en la comprobación y al técnico le llega un aviso. Queda anotado en el historial del viático y los archivos se guardan para auditoría.</div>'+
    '<label class="vp2-lb">Comentario (opcional)<textarea id="vp2d-com" class="vp2-fi" rows="2" placeholder="Ej. factura duplicada"></textarea></label>'+
    '<div id="vp2d-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
    '<div style="display:flex;gap:8px;justify-content:flex-end"><button class="vp2-btn" onclick="window.__vp2CompEditar('+compId+','+viaId+',\''+desde+'\')">Volver</button>'+
    '<button id="vp2d-btn" class="vp2-btn" style="background:#dc2626;border-color:#dc2626;color:#fff" onclick="window.__vp2CompBorrar('+compId+','+viaId+',\''+desde+'\')">Sí, eliminar</button></div>',true); };
window.__vp2CompBorrar=async function(compId,viaId,desde){ desde=dsd(desde); const x=window.__vp2CompActual; if(!x||x.id!==compId||!esConta()) return;
  const err=document.getElementById('vp2d-err'), btn=document.getElementById('vp2d-btn'), com=document.getElementById('vp2d-com').value.trim();
  btn.disabled=true; btn.textContent='Eliminando…';
  try{ const c=await sb(), u=yo(), ahora=new Date().toISOString();
    const d=await c.from('ops_viaticos_comprobantes').delete().eq('id',compId).select('id'); if(d.error) throw d.error;
    if(!(d.data||[]).length) throw new Error('La base de datos todavía no permite borrar comprobantes (falta el permiso en Supabase).');
    const foto={id:x.id,categoria:x.categoria,tipo:x.tipo,total:x.total,fecha_comprobante:x.fecha_comprobante,emisor_nombre:x.emisor_nombre,emisor_rfc:x.emisor_rfc,uuid:x.uuid,estatus:x.estatus,tecnico_nombre:x.tecnico_nombre,xml_path:x.xml_path,pdf_path:x.pdf_path,foto_path:x.foto_path,archivos:(x.validacion||{}).archivos||[],historial:(x.validacion||{}).historial||[],subido_en:x.creado_en};
    try{ await tarifasMerge(viaId,t=>{ t.comprobantesEliminados=(t.comprobantesEliminados||[]).concat([{en:ahora,por:u.nombre||u.correo,correo:u.correo,comentario:com||null,comprobante:foto}]); }); }
    catch(e){ alert('Se eliminó, pero no se pudo anotar en el historial: '+(e.message||e)); }
    if(COMPS[viaId]) COMPS[viaId]=COMPS[viaId].filter(k=>k.id!==compId);
    if(x.tecnico_email) avisoApp(x.tecnico_email,'viat_tec_comp_eliminado','Contabilidad eliminó tu comprobante de '+din(x.total)+' ('+(CATS[x.categoria]||'gasto')+') en '+(x.viatico_folio||'tus viáticos')+(com?'. Motivo: '+com:'')+'. Si hace falta, sube uno nuevo desde la app.',{id:viaId,folio:x.viatico_folio});
    toast('Factura eliminada.'); await trasCambio(viaId,desde);
  }catch(e){ err.textContent='No se pudo eliminar: '+(e.message||e); btn.disabled=false; btn.textContent='Sí, eliminar'; } };

// ── Sobrante: capturar y destinar a cuenta de acreedor ──
window.__vp2Sobrante=async function(viaId,desde){ desde=dsd(desde); if(!esConta()){ alert('Solo Contabilidad registra sobrantes.'); return; } css();
  try{ const c=await sb(); const [r,k]=await Promise.all([c.from('ops_solicitudes_viaticos').select(COLS).eq('id',viaId).single(),c.from('ops_viaticos_comprobantes').select('id,estatus,total').eq('viatico_id',viaId)]);
    if(r.error) throw r.error; const s=r.data, so=(s.tarifas||{}).sobrante||null, x=sobranteDe(s,k.data||[]);
    const cuentas=[...new Set(C.lista.concat(C.todas||[]).map(z=>((z.tarifas||{}).sobrante||{}).cuenta).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
    const est=so?so.estatus:'Por destinar', rb=reembDe(s,so), autoOk=String(s.entregado_en||'').slice(0,10)>=DESDE_REEMB;
    const cta0=rb==='no'&&so&&so.cuenta===CTA_REEMB?'':(so&&so.cuenta||(rb==='si'?CTA_REEMB:'')), ref0=rb==='no'&&so&&so.referencia===REF_REEMB?'':(so&&so.referencia||'');
    const op=(v,t,d)=>'<label style="display:flex;gap:9px;align-items:flex-start;border:1px solid #d1d5db;border-radius:10px;padding:10px 12px;cursor:pointer"><input type="radio" name="vp2s-rb" value="'+v+'"'+(rb===v?' checked':'')+' onchange="window.__vp2SobranteTipo(this.value)" style="margin-top:3px"><span><b style="font-size:13px">'+t+'</b><br><span style="font-size:11.5px;color:#6b7280">'+d+'</span></span></label>';
    const box=(t,v,col)=>'<div class="vp2-f"><div class="vp2-k">'+t+'</div><div class="vp2-v" style="font-size:16px;font-weight:800;color:'+(col||'#111827')+'">'+v+'</div></div>';
    modal('<div style="display:flex;justify-content:space-between;gap:10px"><div><div style="font-size:18px;font-weight:800">Sobrante · '+esc(s.folio)+'</div><div style="font-size:12.5px;color:#6b7280">'+esc(s.responsable_nombre||s.integrantes||'')+' · '+esc(s.destino||'')+'</div></div><button class="vp2-ib" onclick="window.__vp2Cerrar()">'+IC.cerrar+'</button></div>'+
      '<div class="vp2-gr" style="grid-template-columns:1fr 1fr 1fr">'+box('Depositado',din(x.dep))+box('Comprobado aceptado',din(x.acept),'#15803d')+box('Sobrante calculado',din(Math.max(0,x.exc)),x.exc>0.5?'#0e7490':'#9ca3af')+'</div>'+
      (x.exc<=0.5&&!so?'<div style="font-size:12px;color:#a16207;background:#fef9c3;border-radius:10px;padding:8px 11px;margin-bottom:10px">Con lo aceptado no sobra nada. Puedes capturarlo de todos modos si sabes que existe.</div>':'')+
      '<div class="vp2-lb" style="margin-bottom:5px">¿Qué se hace con el sobrante?</div><div class="vp2-gr" style="grid-template-columns:1fr 1fr;margin:0 0 12px">'+
        op('si','Sí se reembolsa al técnico',autoOk?'Pagos se lo deposita. Aparece solo en Pagos → Reembolsos.':'Este viático se depositó antes del 1-dic-2026: no pasa solo a Pagos, avísales tú.')+
        op('no','Sobrante sin reembolso','No se le deposita. Escribe a qué cuenta se manda.')+'</div>'+
      '<div class="vp2-gr" style="grid-template-columns:1fr 1fr;margin:0">'+
        '<label class="vp2-lb">Monto del sobrante $<input id="vp2s-monto" type="number" step="0.01" min="0" class="vp2-fi" value="'+r2(so?so.monto:Math.max(0,x.exc))+'"></label>'+
        '<label class="vp2-lb">Acreedor (a quién se le debe)<input id="vp2s-acr" class="vp2-fi" value="'+esc(so?so.acreedor||'':(s.responsable_nombre||''))+'"></label>'+
        '<label class="vp2-lb">Cuenta a la que se manda<input id="vp2s-cta" class="vp2-fi" list="vp2s-ctas" value="'+esc(cta0)+'" placeholder="Ej. 205-01-003 Acreedores diversos"><datalist id="vp2s-ctas">'+cuentas.map(z=>'<option value="'+esc(z)+'">').join('')+'</datalist></label>'+
        '<label class="vp2-lb">Estatus<select id="vp2s-est" class="vp2-fi">'+EST_SOB.map(e=>'<option'+(e===est?' selected':'')+'>'+e+'</option>').join('')+'</select></label>'+
      '</div>'+
      '<label class="vp2-lb">Cómo se saldó (solo si ya se pagó: referencia, fecha, nómina…)<input id="vp2s-ref" class="vp2-fi" value="'+esc(ref0)+'"></label>'+
      '<label class="vp2-lb">Comentario (opcional)<textarea id="vp2s-com" class="vp2-fi" rows="2"></textarea></label>'+
      '<div style="font-size:11.5px;color:#6b7280;margin:-4px 0 10px">Por destinar → falta asignarlo a una cuenta. Destinado a cuenta → ya tiene cuenta, falta cerrarlo. Saldado → ya quedó pagado o aplicado.</div>'+
      (so&&(so.historial||[]).length?'<div class="vp2-sec">Historial del sobrante</div>'+histHTML(so.historial,'#0e7490'):'')+
      '<div id="vp2s-err" style="font-size:12px;color:#b91c1c;font-weight:700;min-height:16px"></div>'+
      '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button class="vp2-btn" onclick="'+(desde==='ops'?'window.__vp2Cerrar()':'window.__vp2Detalle('+s.id+',\'conta\')')+'">Cancelar</button><button id="vp2s-btn" class="vp2-btn pri" onclick="window.__vp2SobranteGuardar('+s.id+',\''+desde+'\')">Guardar sobrante</button></div>');
  }catch(e){ alert('No se pudo abrir: '+(e.message||e)); } };
// Al cambiar de opción se quita o se pone la cuenta y la referencia que llena el portal; lo escrito a mano no se toca.
window.__vp2SobranteTipo=function(v){ const c=document.getElementById('vp2s-cta'), f=document.getElementById('vp2s-ref'); if(!c||!f) return;
  if(v==='no'){ if(c.value.trim()===CTA_REEMB) c.value=''; if(f.value.trim()===REF_REEMB) f.value=''; c.focus(); }
  else if(!c.value.trim()) c.value=CTA_REEMB; };
window.__vp2SobranteGuardar=async function(viaId,desde){ desde=dsd(desde); if(!esConta()) return; const g=k=>document.getElementById('vp2s-'+k), err=g('err'), btn=g('btn');
  const monto=r2(g('monto').value), acreedor=g('acr').value.trim(), cuenta=g('cta').value.trim(), est=g('est').value, ref=g('ref').value.trim(), com=g('com').value.trim();
  const rbEl=document.querySelector('input[name="vp2s-rb"]:checked'), rb=rbEl?rbEl.value:'';
  if(!rb){ err.textContent='Elige si el sobrante se reembolsa o no.'; return; }
  if(!(monto>0)){ err.textContent='Escribe el monto del sobrante.'; return; }
  if(rb==='no'&&cuenta===CTA_REEMB){ err.textContent='Sin reembolso no puede ir a «'+CTA_REEMB+'». Escribe otra cuenta.'; return; }
  if(!acreedor){ err.textContent='Escribe a quién se le debe.'; return; }
  if((est==='Destinado a cuenta'||est==='Saldado')&&!cuenta){ err.textContent='Escribe la cuenta a la que se manda.'; return; }
  if(est==='Saldado'&&!ref){ err.textContent='Escribe cómo se saldó (referencia, fecha o nómina).'; return; }
  btn.disabled=true; btn.textContent='Guardando…';
  try{ const u=yo(), quien=u.nombre||u.correo, ahora=new Date().toISOString();
    if(rb==='no'){ const c=await sb(), e=await c.from('ops_viaticos_extra').select('estatus').eq('viatico_id',viaId).eq('auto',true); if(e.error) throw e.error;
      const l=e.data||[]; if(l.some(z=>z.estatus==='Pagada')&&!l.some(z=>z.estatus==='Autorizada')) throw new Error('Pagos ya depositó este reembolso, ya no se puede marcar sin reembolso.'); }
    await tarifasMerge(viaId,t=>{ const p=t.sobrante||{}, cam=[];
      if((p.reembolso||(p.auto?'si':''))!==rb) cam.push(rb==='si'?'Sí se reembolsa al técnico':'Sobrante sin reembolso');
      if(!t.sobrante) cam.push('Se capturó sobrante de '+din(monto));
      else { if(r2(p.monto)!==monto) cam.push('Monto: '+din(p.monto)+' → '+din(monto)); if((p.acreedor||'')!==acreedor) cam.push('Acreedor: '+(p.acreedor||'(vacío)')+' → '+acreedor);
        if((p.cuenta||'')!==cuenta) cam.push('Cuenta: '+(p.cuenta||'(vacía)')+' → '+(cuenta||'(vacía)')); if((p.referencia||'')!==ref) cam.push('Saldado con: '+(ref||'(vacío)')); }
      if((p.estatus||'')!==est) cam.push('Estatus: '+(p.estatus||'—')+' → '+est);
      if(!cam.length&&!com) throw new Error('No cambiaste nada.');
      const manual=rb==='no'||((est==='Saldado'||est==='No aplica')&&p.estatus!==est);
      t.sobrante=Object.assign({},p,{reembolso:rb,auto:manual?false:!!p.auto,monto,acreedor,cuenta:cuenta||null,estatus:est,referencia:ref||null,capturado_en:p.capturado_en||ahora,capturado_por:p.capturado_por||quien,
        destinado_en:est==='Destinado a cuenta'||est==='Saldado'?(p.destinado_en||ahora):null,saldado_en:est==='Saldado'?(p.saldado_en||ahora):null,actualizado_en:ahora,actualizado_por:quien,
        historial:(p.historial||[]).concat([{en:ahora,por:quien,correo:u.correo,cambios:cam.length?cam:['Comentario'],comentario:com||null}])}); });
    // Crea o cancela el reembolso en Pagos según lo elegido. Se espera para poder avisar si falló.
    if(window.tcReembolsoRevisar&&(await window.tcReembolsoRevisar(viaId))===false) alert('El sobrante sí se guardó, pero no se pudo actualizar Pagos → Reembolsos. Avísale a Pagos y vuelve a abrir el viático para reintentar.');
    toast('Sobrante guardado.');
    if(desde==='ops'){ await trasCambio(viaId,'ops'); return; }
    modal(''); if(document.getElementById('vp-conta')) await cargarConta(); if(C.secc==='sobrantes') pintarConta(); else await window.__vp2Detalle(viaId,'conta');
  }catch(e){ err.textContent=e.message==='No cambiaste nada.'?e.message:'No se pudo guardar: '+(e.message||e); btn.disabled=false; btn.textContent='Guardar sobrante'; } };

// ── Sección Sobrantes ──
const SOB_K={'Por destinar':'pordestinar','Destinado a cuenta':'destinado','Saldado':'saldado','No aplica':'noaplica'};
function filasSobrantes(){ return C.lista.map(s=>{ const so=(s.tarifas||{}).sobrante||null, x=sobranteDe(s,COMPS[s.id]);
  const k=so?(SOB_K[so.estatus]||'pordestinar'):(x.exc>0.5?'sincapturar':null); return k?{s,so,x,k,monto:so?Number(so.monto)||0:x.exc}:null; }).filter(Boolean); }
function sobPendientes(){ return filasSobrantes().filter(f=>f.k==='sincapturar'||f.k==='pordestinar').length; }
function sobrantesHTML(){ const q=norm(C.q), F=C.sobF||'pendientes', todas=filasSobrantes();
  const grp=k=>todas.filter(f=>f.k===k), sum=a=>a.reduce((t,f)=>t+f.monto,0);
  const pasa=f=>F==='todos'||(F==='pendientes'&&['sincapturar','pordestinar','destinado'].includes(f.k))||(F==='sinreemb'&&reembDe(f.s,f.so)==='no')||f.k===F;
  const nom=f=>(f.so&&f.so.acreedor)||f.s.responsable_nombre||f.s.integrantes||'';
  const l=todas.filter(pasa).filter(f=>!q||norm([f.s.folio,nom(f),f.s.destino,f.so&&f.so.cuenta].join(' ')).includes(q)).sort((a,b)=>nom(a).localeCompare(nom(b),'es')||String(a.s.folio).localeCompare(String(b.s.folio)));
  const sc=grp('sincapturar'), pd=grp('pordestinar'), de=grp('destinado'), sa=grp('saldado');
  const ESTP={sincapturar:['Sin capturar','#b91c1c','#fee2e2'],pordestinar:['Por destinar','#a16207','#fef9c3'],destinado:['Destinado a cuenta','#1d4ed8','#dbeafe'],saldado:['Saldado','#15803d','#dcfce7'],noaplica:['No aplica','#475569','#f1f5f9']};
  let h='<div class="vp2-cards">'+
    card({ico:IC.alerta.replace(/14/g,'18'),warn:sc.length?'Comprobaron de más y no se ha capturado':'',wc:'#dc2626',num:din(sum(sc)),nc:sc.length?'#dc2626':'#111827',lbl:sc.length+' sin capturar',fn:"window.__vp2C('sobF','sincapturar')"})+
    card({ico:IC.reloj,warn:pd.length?'Falta asignar cuenta':'',num:din(sum(pd)),lbl:pd.length+' por destinar',fn:"window.__vp2C('sobF','pordestinar')"})+
    card({ico:IC.dinero,num:din(sum(de)),nc:'#1d4ed8',lbl:de.length+' en cuenta de acreedor (falta pagar)',fn:"window.__vp2C('sobF','destinado')"})+
    card({ico:IC.ok,num:din(sum(sa)),nc:'#15803d',lbl:sa.length+' saldado(s)',fn:"window.__vp2C('sobF','saldado')"})+'</div>';
  const porCta={}; de.forEach(f=>{ const k=f.so.cuenta||'Sin cuenta'; const o=porCta[k]||(porCta[k]={n:0,m:0}); o.n++; o.m+=f.monto; });
  const ctas=Object.keys(porCta).sort((a,b)=>a.localeCompare(b,'es'));
  if(ctas.length) h+='<div class="vp2-sec">Saldo por cuenta de acreedor</div><div class="vp2-chips">'+ctas.map(k=>'<button class="vp2-chip" onclick="window.__vp2C(\'q\',\''+esc(k).replace(/\\/g,'\\\\').replace(/&#39;/g,'\\&#39;')+'\')">'+esc(k)+' · '+din(porCta[k].m)+' ('+porCta[k].n+')</button>').join('')+'</div>';
  const chip=(f,t)=>'<button class="vp2-chip'+(F===f?' on':'')+'" onclick="window.__vp2C(\'sobF\',\''+f+'\')">'+t+' ('+(f==='todos'?todas.length:f==='pendientes'?todas.filter(z=>['sincapturar','pordestinar','destinado'].includes(z.k)).length:f==='sinreemb'?todas.filter(z=>reembDe(z.s,z.so)==='no').length:grp(f).length)+')</button>';
  h+='<div class="vp2-bar"><span class="vp2-ib">'+IC.buscar+'</span><input id="vp2-cq" class="vp2-in" style="min-width:240px" placeholder="Buscar folio, acreedor, cuenta…" value="'+esc(C.q)+'" oninput="window.__vp2C(\'q\',this.value)">'+
    '<span style="margin-left:auto"></span><button class="vp2-btn" onclick="window.__vp2Recargar(\'c\')">↻ Actualizar</button><button class="vp2-btn" onclick="window.__vp2ExportSob()">'+IC.exp+' Exportar a Excel</button></div>'+
    '<div class="vp2-chips">'+chip('pendientes','Pendientes')+chip('sincapturar','Sin capturar')+chip('pordestinar','Por destinar')+chip('destinado','Destinados')+chip('saldado','Saldados')+chip('noaplica','No aplica')+chip('sinreemb','Sin reembolso')+chip('todos','Todos')+'</div>';
  if(!l.length) return h+'<div class="vp2-empty">'+(todas.length?'No hay sobrantes en este filtro.':'No hay sobrantes. Aparecen aquí cuando lo comprobado y aceptado pasa de lo depositado.')+'</div>';
  const N=C.sobN||50;
  h+='<div style="overflow-x:auto"><table class="vp2c-tbl" style="min-width:900px"><tr><th>Folio</th><th>Acreedor</th><th style="text-align:right">Depositado</th><th style="text-align:right">Comprobado</th><th style="text-align:right">Sobrante</th><th>Cuenta de acreedor</th><th>Estatus</th><th></th></tr>'+
    l.slice(0,N).map(f=>{ const e=ESTP[f.k], ult=f.so&&(f.so.historial||[]).slice(-1)[0];
      return '<tr><td><a href="#" onclick="event.preventDefault();window.__vp2Detalle('+f.s.id+',\'conta\')" style="color:#1d4ed8;font-weight:800">'+esc(f.s.folio)+'</a><div style="font-size:11px;color:#9ca3af">'+esc(f.s.destino||'')+'</div></td>'+
        '<td><b>'+esc(nom(f))+'</b>'+(ult?'<div style="font-size:11px;color:#9ca3af">'+esc(ult.por||'')+' · '+fh(ult.en)+'</div>':'')+'</td>'+
        '<td style="text-align:right">'+din(f.x.dep)+'</td><td style="text-align:right;color:#15803d">'+din(f.x.acept)+'</td><td style="text-align:right;font-weight:800;color:#0e7490">'+din(f.monto)+'</td>'+
        '<td>'+esc(f.so&&f.so.cuenta||'—')+(f.so&&f.so.referencia?'<div style="font-size:11px;color:#15803d">'+esc(f.so.referencia)+'</div>':'')+'</td>'+
        '<td>'+pill(e[0],e[1],e[2])+({si:'<div style="font-size:11px;color:#1d4ed8;margin-top:3px">Se reembolsa</div>',no:'<div style="font-size:11px;color:#a16207;margin-top:3px">Sin reembolso</div>'}[reembDe(f.s,f.so)]||'')+'</td>'+
        '<td style="white-space:nowrap">'+(esConta()?'<button class="vp2-btn" style="height:30px;font-size:11.5px;border-color:#0e7490;color:#0e7490" onclick="window.__vp2Sobrante('+f.s.id+',\'conta\')">'+(f.so?'Actualizar':'Capturar')+'</button>':'')+'</td></tr>'; }).join('')+'</table></div>'+
    (l.length>N?'<div style="text-align:center;margin-top:10px"><button class="vp2-btn" onclick="window.__vp2C(\'sobN\','+(N+50)+')">Ver más ('+(l.length-N)+')</button></div>':'');
  return h; }
window.__vp2ExportSob=function(){ csv('sobrantes_viaticos',[['Folio','Acreedor','Destino','Depositado','Comprobado aceptado','Sobrante','¿Se reembolsa?','Cuenta de acreedor','Estatus','Cómo se saldó','Capturado','Actualizado por']]
  .concat(filasSobrantes().map(f=>[f.s.folio,(f.so&&f.so.acreedor)||f.s.responsable_nombre||'',f.s.destino,f.x.dep,f.x.acept,f.monto,({si:'Sí',no:'No'}[reembDe(f.s,f.so)]||''),f.so&&f.so.cuenta||'',f.so?f.so.estatus:'Sin capturar',f.so&&f.so.referencia||'',f.so&&f.so.capturado_en?String(f.so.capturado_en).slice(0,10):'',f.so&&f.so.actualizado_por||'']))); };

// ── Sección Seguimiento (vistas de Operaciones que faltaban en Contabilidad) ──
async function cargarTodas(){ try{ const c=await sb(); const r=await c.from('ops_solicitudes_viaticos').select(COLS).order('creado_en',{ascending:false}).limit(1000); if(r.error) throw r.error; C.todas=r.data||[]; C.todasErr=null; }
  catch(e){ C.todas=[]; C.todasErr=e.message||String(e); } if(C.secc==='seguimiento') pintarConta(); }
const ETAPAS_C=[['porautorizar','Por autorizar','#b45309','#fef3c7'],['porpagar','Autorizadas por pagar','#1D2E73','#e0e7ff'],['comprobacion','Pagadas en comprobación','#0e7490','#cffafe'],['vencidas','Comprobación vencida','#b91c1c','#fee2e2'],['porcerrar','Comprobadas por cerrar','#15803d','#dcfce7'],['cerradas','Cerradas','#475569','#e2e8f0'],['canceladas','Canceladas / no aplican','#94a3b8','#f1f5f9']];
function etapaDe(s){ if(s.estatus==='Cancelada'||s.estatus==='Rechazada') return 'canceladas'; if(s.estatus!=='Pagada'&&!s.entregado_en) return s.estatus==='Aprobada'?'porpagar':'porautorizar';
  const e=estConta(s); return e.k==='cerrado'?'cerradas':e.k==='comprobado'?'porcerrar':e.k==='vencido'?'vencidas':'comprobacion'; }
function segHTML(){ if(!C.todas){ cargarTodas(); return '<div class="vp2-empty">Cargando todos los viáticos…</div>'; }
  if(C.todasErr) return '<div class="vp2-empty" style="color:#b91c1c">No se pudieron cargar: '+esc(C.todasErr)+'</div>';
  const T2=C.segTab||'etapas', q=norm(C.q);
  const pasaQ=s=>!q||norm([s.folio,s.integrantes,s.responsable_nombre,s.destino,s.cliente,s.empresa_entrega,s.empresa_cobra].join(' ')).includes(q);
  const tab=(k,t)=>'<button class="vp2-tab'+(T2===k?' on':'')+'" onclick="window.__vp2C(\'segTab\',\''+k+'\')">'+t+'</button>';
  let h='<div class="vp2-bar"><div class="vp2-tabs">'+tab('etapas','Por etapa')+tab('personas','Quién debe comprobar')+tab('empresas','Pendientes por empresa')+'</div>'+
    '<span class="vp2-ib" style="margin-left:8px">'+IC.buscar+'</span><input id="vp2-cq" class="vp2-in" style="min-width:220px" placeholder="Buscar folio, persona, destino, empresa…" value="'+esc(C.q)+'" oninput="window.__vp2C(\'q\',this.value)">'+
    '<span style="margin-left:auto"></span><button class="vp2-btn" onclick="window.__vp2C(\'todas\',null)">↻ Actualizar</button></div>';
  const todos=C.todas.filter(pasaQ).map(s=>({s,et:etapaDe(s)}));
  if(T2==='etapas'){ const E2=C.segEt||'porpagar'; const de=k=>todos.filter(x=>x.et===k);
    const monto=(k,l)=>k==='canceladas'?0:(k==='porautorizar'||k==='porpagar')?l.reduce((a,x)=>a+depositoDe(x.s),0):l.reduce((a,x)=>a+(Number(x.s.monto_entregado)||0),0);
    h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px">'+ETAPAS_C.map(([k,t,c])=>{ const l=de(k), on=E2===k;
      return '<div class="vp2-card" style="border:1.5px solid '+(on?c:'#e5e7eb')+';background:'+(on?c+'12':'#fff')+';padding:11px 13px" onclick="window.__vp2C(\'segEt\',\''+k+'\')"><div style="font-size:22px;font-weight:800;color:'+c+'">'+l.length+'</div><div style="font-size:12px;font-weight:700;color:#374151">'+t+'</div><div style="font-size:11.5px;color:#6b7280">'+(k==='canceladas'?'no se pagan':din(monto(k,l)))+'</div></div>'; }).join('')+'</div>';
    const et=ETAPAS_C.find(z=>z[0]===E2), l=de(E2).sort((a,b)=>String(a.s.responsable_nombre||a.s.integrantes||'').localeCompare(String(b.s.responsable_nombre||b.s.integrantes||''),'es')), N=C.segN||50;
    h+=l.length?l.slice(0,N).map(({s})=>{ const pre=E2==='porautorizar'||E2==='porpagar'||E2==='canceladas', e=pre?null:estConta(s);
        const der=pre?'<div><div class="vp2-k">A depositar</div><div class="vp2-saldo" style="color:#15803d">'+din(depositoDe(s))+'</div><div style="font-size:11px;color:#9ca3af">'+esc(s.estatus||'')+'</div></div>'
          :'<div><div class="vp2-k">Falta comprobar</div><div class="vp2-saldo" style="color:'+(e.falta>0.5?'#b91c1c':'#15803d')+'">'+din(e.falta)+'</div><div style="font-size:11px;color:#9ca3af">de '+din(e.dep)+' · límite '+fc(s.fecha_limite_comprobacion)+'</div></div>';
        return filaViatico(s,{t:et[1],c:et[2],bg:et[3]},der,'window.__vp2Detalle('+s.id+',\'conta\')'); }).join('')+(l.length>N?'<div style="text-align:center"><button class="vp2-btn" onclick="window.__vp2C(\'segN\','+(N+50)+')">Ver más ('+(l.length-N)+')</button></div>':'')
      :'<div class="vp2-empty">Nada en esta etapa.</div>';
  } else if(T2==='personas'){ const por={};
    C.lista.filter(s=>!s.cierre&&!ocultoDe(s)&&pasaQ(s)).forEach(s=>{ const e=estConta(s); if(e.falta<=0.5) return; const k=s.responsable_nombre||s.responsable_email||'Sin responsable'; const p=por[k]||(por[k]={nombre:k,falta:0,n:0,venc:0}); p.falta+=e.falta; p.n++; if(e.k==='vencido') p.venc++; });
    const l=Object.values(por).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')), tot=l.reduce((a,p)=>a+p.falta,0);
    h+='<div class="vp2-s" style="margin-bottom:10px">'+l.length+' persona(s) deben comprobar '+din(tot)+'. Haz clic en una persona para ver sus viáticos.</div>'+
      (l.length?'<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:9px">'+l.map(p=>'<div class="vp2-card" style="padding:11px 13px;border-color:'+(p.venc?'#fecaca':'#e5e7eb')+';background:'+(p.venc?'#fef2f2':'#fff')+'" onclick="window.__vp2C(\'persona\',\''+esc(p.nombre).replace(/&#39;/g,'\\&#39;')+'\')"><div style="font-size:13px;font-weight:800;color:#111827">'+esc(p.nombre)+'</div><div style="font-size:12px;color:'+(p.venc?'#b91c1c':'#4b5563')+';margin-top:2px">'+din(p.falta)+' · '+p.n+' viático(s)'+(p.venc?' · '+p.venc+' vencido(s)':'')+'</div></div>').join('')+'</div>'
        :'<div class="vp2-empty">Nadie debe comprobantes. ¡Todo al corriente!</div>');
  } else { const grupos={}, g=k=>grupos[k]||(grupos[k]={depositar:[],comprobar:[],cobrar:[]});
    C.todas.filter(s=>s.estatus!=='Cancelada'&&s.estatus!=='Rechazada'&&pasaQ(s)).forEach(s=>{ const ent=s.empresa_entrega||'Sin empresa', cob=s.empresa_cobra||ent;
      if(s.estatus!=='Pagada'&&!s.entregado_en) g(ent).depositar.push(s); else if(!s.cierre&&estConta(s).falta>0.5) g(ent).comprobar.push(s);
      if((Number(s.cobro_cliente)||0)>0&&!(s.tarifas||{}).noCobrar) g(cob).cobrar.push(s); });
    const noms=Object.keys(grupos).sort((a,b)=>a.localeCompare(b,'es'));
    const lista=(l,f)=>l.slice(0,8).map(s=>'<div style="display:flex;justify-content:space-between;gap:8px;font-size:11.5px;padding:4px 0;border-top:1px solid #f3f4f6;cursor:pointer" onclick="window.__vp2Detalle('+s.id+',\'conta\')"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b style="color:#1d4ed8">'+esc(s.folio)+'</b> '+esc(s.responsable_nombre||s.integrantes||'')+'</span><b>'+din(f(s))+'</b></div>').join('')+(l.length>8?'<div style="font-size:11px;color:#9ca3af">y '+(l.length-8)+' más…</div>':'');
    const col=(t,c,l,f)=>'<div><div class="vp2-k">'+t+'</div><div style="font-size:17px;font-weight:800;color:'+c+'">'+din(l.reduce((a,s)=>a+(Number(f(s))||0),0))+'</div><div style="font-size:11px;color:#9ca3af">'+l.length+' viático(s)</div>'+lista(l,f)+'</div>';
    h+=noms.length?noms.map(n=>{ const x=grupos[n]; return '<div class="vp2-side" style="margin-bottom:10px"><div style="font-size:14px;font-weight:800;color:#111827;margin-bottom:8px">'+esc(n)+'</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px">'+
        col('Falta depositar','#1D2E73',x.depositar,depositoDe)+col('Falta comprobar','#b91c1c',x.comprobar,s=>estConta(s).falta)+col('Cobrar al cliente','#15803d',x.cobrar,s=>s.cobro_cliente)+'</div></div>'; }).join('')
      :'<div class="vp2-empty">No hay pendientes por empresa.</div>';
  }
  return h; }

// ── Cargos vs abonos en Egresos e Ingresos: botón propio en cada departamento, cada uno con su propia conciliación (27-nov-2026) ──
const CR_DEP={ egresos:{n:'Egresos',c:'#1a7fe8'}, ingresos:{n:'Ingresos',c:'#00c9a7'} };
function contCruceDep(){ css(); cssConta(); let p=document.getElementById('vp-cruce-dep'); if(p) return p;
  const ancla=document.getElementById('egresos-dashboard')||document.getElementById('area-actividades-wrap'); if(!ancla||!ancla.parentNode) return null;
  p=document.createElement('div'); p.id='vp-cruce-dep'; ancla.parentNode.insertBefore(p,ancla); return p; }
function pintarCruceDep(k){ const p=contCruceDep(); if(!p) return; const d=CR_DEP[k]; if(!d) return; const st=crEstado(k); p.style.display='block';
  p.innerHTML='<div class="vp2" style="border-top:4px solid '+d.c+'"><div class="vp2-hd" style="margin-bottom:'+(st.abierto?'14px':'0')+'"><div style="display:flex;gap:12px;align-items:center">'+
    '<span style="width:40px;height:40px;border-radius:12px;background:'+d.c+'1f;color:'+d.c+';display:flex;align-items:center;justify-content:center">'+svgP('M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3')+'</span>'+
    '<div><div class="vp2-t">Conciliación de cargos y abonos · '+d.n+'</div><div class="vp2-s">Sube el auxiliar de CONTPAQi o compara dos archivos distintos (ej. banco contra Aspel SAE). Lo que concilies aquí es solo de '+d.n+'.</div></div></div>'+
    '<button class="vp2-btn" title="'+(st.abierto?'Ocultar la conciliación':'Abrir la conciliación de cargos y abonos')+'" style="background:'+d.c+';border-color:'+d.c+';color:#fff" onclick="window.__crAbrir(\''+k+'\')">'+(st.abierto?'Ocultar':'Cargos y abonos')+'</button></div>'+
    (st.abierto?cruceHTML(k):'')+'</div>'; }
window.__crAbrir=function(k){ const st=crEstado(k); st.abierto=!st.abierto; pintarCruceDep(k); };

// ───────────── Enganche con las áreas ─────────────
// En Contabilidad se ocultan los tableros anteriores (indicadores y la bandeja de Flotilla que se colaba desde Pagos).
const OCULTAR_EN_CONTA=['conta-dashboard','pfl-cont','pagos-cxp','pagos-dashboard'];
const T=setInterval(()=>{ if(typeof window.verArea!=='function') return; clearInterval(T); const orig=window.verArea;
  window.verArea=function(area){ const r=orig.apply(this,arguments);
    setTimeout(()=>{
      const pp=document.getElementById('vp-pagos'), pc=document.getElementById('vp-conta');
      if(area==='Pagos'){ cargarPagos(); ['pagos-dashboard','pfl-cont'].forEach(id=>{ const el=document.getElementById(id); if(el) el.style.display='none'; }); } else if(pp) pp.style.display='none';
      if(area==='Contabilidad'){ cargarConta(); OCULTAR_EN_CONTA.forEach(id=>{ const el=document.getElementById(id); if(el) el.style.display='none'; }); }
      else { if(pc) pc.style.display='none'; }
      const pd=document.getElementById('vp-cruce-dep'); if(area==='Egresos'||area==='Ingresos') pintarCruceDep(area.toLowerCase()); else if(pd) pd.style.display='none';
      if(area!=='Pagos'){ const pf=document.getElementById('pfl-cont'); if(pf) pf.style.display='none'; const cx=document.getElementById('pagos-cxp'); if(cx&&area!=='Pagos') cx.style.display='none'; }

    },80);
    return r; }; },200);
console.log('[VIÁTICOS v2 en Pagos y Contabilidad] listo');
})();


// ══════════════════════════════════════════════════════════════════════
// ACTIVIDADES DEL ÁREA EN PANEL LATERAL (29-oct-2026, v2) — aplica a todas las áreas
// En la página queda una barra compacta con el resumen (sin iniciar / en proceso / completadas)
// y un botón "Ver actividades". Al abrir, el MISMO bloque #area-actividades-wrap se pasa a un
// panel independiente pegado al <body> (así ningún efecto de la página lo esconde) y al cerrar
// regresa a su lugar. Filtros, buscador, editar, comentar y completar funcionan igual.
// ══════════════════════════════════════════════════════════════════════
(function(){
'use strict';
if(window.__tcActDrawer) return; window.__tcActDrawer=true;
function css(){ if(document.getElementById('act-dr-css')) return; const st=document.createElement('style'); st.id='act-dr-css'; st.textContent=`
#area-actividades-wrap.act-en-pagina{display:none!important}
#act-dr{position:fixed;top:0;right:0;height:100vh;width:min(1180px,96vw);background:#f4f5f7;z-index:3000;overflow-y:auto;box-sizing:border-box;padding:0 22px 26px;
  box-shadow:-18px 0 50px rgba(15,23,42,.18);transform:translateX(104%);transition:transform .28s ease;visibility:hidden}
#act-dr.abierto{transform:translateX(0);visibility:visible}
#act-dr-fondo{position:fixed;inset:0;background:rgba(15,23,42,.35);z-index:2990;opacity:0;pointer-events:none;transition:opacity .2s}
#act-dr-fondo.on{opacity:1;pointer-events:auto}
.act-dr-hd{position:sticky;top:0;z-index:2;background:#f4f5f7;display:flex;align-items:center;gap:12px;padding:18px 0 14px;margin-bottom:10px;border-bottom:1px solid #e5e7eb}
.act-dr-hd b{font-size:19px;color:#111827}.act-dr-hd span{font-size:12.5px;color:#6b7280}
.act-dr-x{margin-left:auto;width:38px;height:38px;border:1px solid #e5e7eb;background:#fff;border-radius:10px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;color:#374151}
.act-bar{display:flex;align-items:center;gap:12px;flex-wrap:wrap;background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:12px 16px;margin:4px 0 18px;font-family:inherit}
.act-bar .ico{width:36px;height:36px;border-radius:10px;background:#eef2ff;color:#3730a3;display:flex;align-items:center;justify-content:center}
.act-bar .tt{font-size:14px;font-weight:800;color:#111827}.act-bar .ss{font-size:12px;color:#6b7280}
.act-pill{display:inline-flex;align-items:center;gap:6px;border-radius:99px;padding:5px 11px;font-size:12px;font-weight:700}
.act-pill i{width:8px;height:8px;border-radius:50%;background:currentColor;display:inline-block}
.act-btn{margin-left:auto;height:38px;border:none;border-radius:10px;padding:0 16px;font-size:13px;font-weight:800;cursor:pointer;font-family:inherit;background:#111827;color:#fff;display:inline-flex;align-items:center;gap:8px}
`; document.head.appendChild(st); }
const ICO='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4M16 2v4M7 11h4M7 15h7"/></svg>';
const X='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
let lugar=null, abierto=false;
function conteos(){ const el=document.getElementById('area-table')||{}; const t=el.innerText||el.textContent||''; const n=re=>{ const m=t.match(re); return m?Number(m[1]):null; };
  return { sin:n(/SIN\s+INICIAR\s*(\d+)/i), proc:n(/EN\s+PROCESO\s*(\d+)/i), comp:n(/COMPLETADAS\s*(\d+)/i) }; }
function area(){ const t=document.getElementById('area-title'); return t?String(t.innerText||t.textContent||'').replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ]+/,'').trim():''; }
function preparar(){ const w=document.getElementById('area-actividades-wrap'); if(!w) return null; css();
  if(!lugar){
    lugar=document.createComment('lugar de actividades'); w.parentNode.insertBefore(lugar,w);
    const bar=document.createElement('div'); bar.id='act-bar'; bar.className='act-bar'; w.parentNode.insertBefore(bar,w);
    const dr=document.createElement('div'); dr.id='act-dr'; dr.innerHTML='<div class="act-dr-hd"><div><b id="act-dr-tit">Actividades</b><br><span>Tareas, parrilla de documentos y pendientes compartidos</span></div><button class="act-dr-x" title="Cerrar (Esc)" onclick="window.__actDr(false)">'+X+'</button></div><div id="act-dr-cuerpo"></div>'; document.body.appendChild(dr);
    const f=document.createElement('div'); f.id='act-dr-fondo'; f.onclick=()=>window.__actDr(false); document.body.appendChild(f);
    w.classList.add('act-en-pagina');
    new MutationObserver(()=>pintarBarra()).observe(w,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style']});
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&abierto) window.__actDr(false); });
    console.log('[Actividades] barra lista');
  }
  return w; }
let pT=null;
function pintarBarra(){ clearTimeout(pT); pT=setTimeout(()=>{ const w=document.getElementById('area-actividades-wrap'), bar=document.getElementById('act-bar'); if(!w||!bar) return;
  bar.style.display=(w.style.display==='none')?'none':'flex'; const c=conteos(), a=area();
  const tit=document.getElementById('act-dr-tit'); if(tit) tit.textContent='Actividades · '+(a||'área');
  const p=(t,n,c1,bg)=>n==null?'':'<span class="act-pill" style="color:'+c1+';background:'+bg+'"><i></i>'+t+' '+n+'</span>';
  bar.innerHTML='<div class="ico">'+ICO+'</div><div><div class="tt">Actividades del área</div><div class="ss">Tareas, parrilla de documentos y pendientes compartidos</div></div>'+
    p('Sin iniciar',c.sin,'#475569','#f1f5f9')+p('En proceso',c.proc,'#b45309','#fef3c7')+p('Completadas',c.comp,'#15803d','#dcfce7')+
    '<button class="act-btn" onclick="window.__actDr(true)">'+ICO+'Ver actividades</button>'; },120); }
window.__actDr=function(abrir){ const w=preparar(); if(!w) return; const dr=document.getElementById('act-dr'), f=document.getElementById('act-dr-fondo'), cu=document.getElementById('act-dr-cuerpo');
  if(abrir&&!abierto){ cu.appendChild(w); w.classList.remove('act-en-pagina'); w.style.display=''; }
  if(!abrir&&abierto){ lugar.parentNode.insertBefore(w,lugar.nextSibling.nextSibling||null); w.classList.add('act-en-pagina'); }
  abierto=!!abrir; dr.classList.toggle('abierto',abierto); f.classList.toggle('on',abierto); document.body.style.overflow=abierto?'hidden':''; if(abierto) dr.scrollTop=0; pintarBarra(); };
function iniciar(){ if(!document.getElementById('area-actividades-wrap')) return false; preparar(); pintarBarra(); return true; }
const T=setInterval(()=>{ if(typeof window.verArea!=='function'||!iniciar()) return; clearInterval(T); const orig=window.verArea;
  window.verArea=function(){ if(abierto) window.__actDr(false); const r=orig.apply(this,arguments); setTimeout(pintarBarra,150); setTimeout(pintarBarra,900); return r; }; },250);
})();

// ══════════════════════════════════════════════════════════════════════
// SERVICIOS EXTERNOS POR PAGAR — 20-nov-2026
// Operaciones → Externos manda a pago (botón «Mandar a pago (avisar a Cristina)»)
// pero Pagos no tenía dónde verlos: solo llegaba el aviso de la campanita.
// Este panel lee la MISMA tabla de Operaciones (Supabase: ops_servicios_externos,
// archivos en el bucket privado ops-externos) — no duplica nada. Al marcar
// «Pagado» escribe pagado_proveedor_en + historial en el mismo registro, así que
// Operaciones lo ve al instante, y se avisa a quien lo mandó a pago.
// ══════════════════════════════════════════════════════════════════════
(function(){
'use strict';
if (window.__tcPagosExt) return; window.__tcPagosExt = true;
const SB_URL='https://vlbyjoqessxcmkejcujp.supabase.co', SB_KEY='sb_publishable_18A7j06AwZqdw3gmqUDJHQ_Twu0t2a8';
const TABLA='ops_servicios_externos', BUCKET='ops-externos';
const ESTADOS_PAGABLES=['Factura recibida','Entregada','Facturada al cliente','Cobrada'];
let _c=null,_cp=null, DATOS=[], FILTRO='enpago', BUSCA='';
function sb(){ if(window.tcSupabase) return Promise.resolve(window.tcSupabase); if(_c) return Promise.resolve(_c); if(_cp) return _cp;
  _cp=import('https://esm.sh/@supabase/supabase-js@2').then(m=>{ if(window.tcSupabase) return window.tcSupabase; _c=m.createClient(SB_URL,SB_KEY); return _c; }).catch(e=>{_cp=null;throw e;}); return _cp; }
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{ const n=Number(v); return isNaN(n)?0:n; };
const din=n=>'$'+num(n).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
const hoy=()=>{ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
const fecha=x=>{ if(!x) return '—'; const d=new Date(String(x).slice(0,10)+'T12:00:00'); return isNaN(d)?x:d.toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric'}); };
const dias=x=>{ if(!x) return null; return Math.round((new Date(hoy()+'T12:00:00')-new Date(String(x).slice(0,10)+'T12:00:00'))/86400000); };
function yo(){ const u=(window.auth&&window.auth.currentUser)||{}; return { correo:String(u.email||'').toLowerCase(), nombre:u.displayName||String(u.email||'') }; }

// Mismas reglas que Operaciones (operaciones.js → opsExtEnvioPago / opsExtEnPago / opsExtSoportes)
const envioPago=s=>(s.historial||[]).slice().reverse().find(h=>h&&h.tipo==='envio_pago')||null;
const soportes=s=>(s.evidencias||[]).filter(e=>e&&e.clase==='soporte_pago');
const evidencias=s=>(s.evidencias||[]).filter(e=>e&&e.clase!=='soporte_pago');
const enPago=s=>!!envioPago(s)&&!s.pagado_proveedor_en&&s.estado!=='Cancelado';
const sinMandar=s=>!envioPago(s)&&!s.pagado_proveedor_en&&s.estado!=='Cancelado'&&ESTADOS_PAGABLES.includes(s.estado);
const pagado=s=>!!s.pagado_proveedor_en&&s.estado!=='Cancelado';
const FILTROS={
  enpago:{ t:'Enviados a pago', f:enPago, c:'#7c3aed', bg:'#f5f3ff' },
  sinmandar:{ t:'Sin mandar a pago', f:sinMandar, c:'#b45309', bg:'#fffbeb' },
  pagados:{ t:'Pagados', f:pagado, c:'#15803d', bg:'#f0fdf4' },
};

function css(){ if(document.getElementById('pext-css')) return; const st=document.createElement('style'); st.id='pext-css'; st.textContent=`
#pagos-ext .pext-card{background:#fff;border-radius:14px;padding:18px;box-shadow:0 1px 3px rgba(0,0,0,.08)}
#pagos-ext .pext-chip{border:1px solid #E2E8F0;background:#fff;border-radius:999px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;color:#334155;font-family:inherit}
#pagos-ext .pext-chip.on{background:#0A1628;color:#fff;border-color:#0A1628}
#pagos-ext .pext-btn{padding:5px 9px;border:1px solid #cbd5e1;background:#fff;color:#334155;border-radius:7px;font-size:11px;font-weight:600;cursor:pointer;margin:2px 2px 2px 0;font-family:inherit}
#pagos-ext .pext-ok{padding:6px 11px;border:none;background:#15803d;color:#fff;border-radius:7px;font-size:11.5px;font-weight:800;cursor:pointer;font-family:inherit;white-space:nowrap}
#pagos-ext td{padding:8px;vertical-align:top;border-bottom:1px solid #F1F5F9}
#pagos-ext th{padding:7px 8px;text-align:left;font-weight:700}
`; document.head.appendChild(st); }

function asegurarPanel(){
  let p=document.getElementById('pagos-ext'); if(p) return p;
  const ancla=document.getElementById('pagos-cxp')||document.getElementById('pagos-dashboard');
  if(!ancla||!ancla.parentNode) return null;
  css();
  p=document.createElement('div'); p.id='pagos-ext'; p.style.cssText='display:none;margin-top:20px';
  p.innerHTML=`<div class="pext-card">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:4px">
      <h3 style="margin:0;font-size:15px;color:#0A1628">Servicios externos por pagar (Operaciones)</h3>
      <div style="display:flex;gap:8px;align-items:center">
        <input id="pext-busca" placeholder="Buscar folio, proveedor, estación…" oninput="window.__pextBuscar(this.value)" style="padding:6px 10px;border:1px solid #E2E8F0;border-radius:8px;font-size:12px;width:220px">
        <button onclick="window.__pextRecargar()" style="padding:6px 12px;border:1px solid #E2E8F0;border-radius:8px;background:#fff;font-size:11.5px;font-weight:700;cursor:pointer">↻ Actualizar</button>
      </div>
    </div>
    <p id="pext-resumen" style="font-size:11.5px;color:#5C7089;margin:4px 0 10px"></p>
    <div id="pext-chips" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px"></div>
    <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px">
      <thead><tr style="background:#0A1628;color:#fff">
        <th>Folio</th><th>Proveedor / estación</th><th>Factura</th><th>Total</th><th>Enviado a pago</th><th>Archivos</th><th></th>
      </tr></thead>
      <tbody id="pext-tbody"></tbody>
    </table></div>
  </div>`;
  ancla.parentNode.insertBefore(p, ancla.nextSibling);
  return p;
}

async function cargar(){
  const p=asegurarPanel(); if(!p) return;
  const tb=document.getElementById('pext-tbody');
  tb.innerHTML='<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:14px">Cargando…</td></tr>';
  try{
    const c=await sb();
    const { data, error }=await c.from(TABLA).select('*').neq('estado','Cancelado').order('id',{ascending:false}).limit(2000);
    if(error) throw error;
    DATOS=data||[];
    render();
  }catch(e){ tb.innerHTML='<tr><td colspan="7" style="color:#B91C1C;padding:14px">No se pudieron cargar los servicios externos: '+esc(e.message||e)+'</td></tr>'; }
}

function render(){
  const tb=document.getElementById('pext-tbody'); if(!tb) return;
  const cuenta=k=>DATOS.filter(FILTROS[k].f).length;
  const porPagar=DATOS.filter(enPago);
  document.getElementById('pext-resumen').textContent=porPagar.length+' enviado(s) a pago · '+din(porPagar.reduce((a,s)=>a+num(s.total),0))+' por pagar a proveedores · '+cuenta('sinmandar')+' con factura que Operaciones aún no manda a pago';
  document.getElementById('pext-chips').innerHTML=Object.keys(FILTROS).map(k=>`<button class="pext-chip ${FILTRO===k?'on':''}" onclick="window.__pextFiltro('${k}')">${FILTROS[k].t} (${cuenta(k)})</button>`).join('');
  const q=BUSCA.toLowerCase().trim();
  let lista=DATOS.filter(FILTROS[FILTRO].f).filter(s=>!q||[s.folio,s.proveedor_nombre,s.estacion,s.cliente,s.factura_proveedor,s.concepto].join(' ').toLowerCase().includes(q));
  if(FILTRO==='enpago') lista.sort((a,b)=>String((envioPago(a)||{}).en||'').localeCompare(String((envioPago(b)||{}).en||'')));
  if(FILTRO==='pagados') lista.sort((a,b)=>String(b.pagado_proveedor_en||'').localeCompare(String(a.pagado_proveedor_en||'')));
  const vacio={ enpago:'No hay servicios externos esperando pago. Aparecen aquí cuando Operaciones presiona «Mandar a pago».', sinmandar:'Nada pendiente de mandar a pago.', pagados:'Todavía no hay servicios externos pagados.' }[FILTRO];
  tb.innerHTML=lista.map(s=>{
    const env=envioPago(s), d=env?dias(env.en):null;
    const b=(ruta,txt)=>ruta?`<button class="pext-btn" onclick="window.__pextAbrir('${esc(ruta)}')">${txt}</button>`:'';
    const arch=[b(s.factura_pdf_path,'Factura PDF'), b(s.factura_xml_path,'XML'),
      soportes(s).map((e,i)=>b(e.ruta,'Soporte '+(i+1))).join(''),
      evidencias(s).map((e,i)=>b(e.ruta,(e.clase==='orden_servicio'?'O.S. ':'Evid. ')+(i+1))).join('')].join('');
    const nota=env&&env.nota?String(env.nota).replace(/^Enviado a pago \(Cristina\):?\s*/,''):'';
    const colEnv=env?`<div style="font-weight:700">${esc(fecha(env.en))}${d!=null&&!s.pagado_proveedor_en?` <span style="color:${d>7?'#b91c1c':'#64748b'};font-weight:600">· hace ${d} día(s)</span>`:''}</div>
        <div style="color:#64748b">por ${esc(env.por||env.correo||'')}</div>${nota?`<div style="color:#7c3aed;margin-top:2px">“${esc(nota)}”</div>`:''}`:'<span style="color:#94a3b8">No se ha mandado</span>';
    const accion=s.pagado_proveedor_en
      ? `<span style="font-size:11px;font-weight:800;color:#15803d;background:#dcfce7;border-radius:999px;padding:4px 9px;white-space:nowrap">Pagado · ${esc(fecha(s.pagado_proveedor_en))}</span>`
      : `<button class="pext-ok" onclick="window.__pextPagado(${Number(s.id)})">Marcar pagado</button>`;
    return `<tr>
      <td><div style="font-weight:800">${esc(s.folio||'—')}</div><div style="color:#64748b">${esc(s.estado||'')}</div></td>
      <td><div style="font-weight:700">${esc(s.proveedor_nombre||'—')}</div><div style="color:#64748b">${esc(s.estacion||'')}${s.cliente?' · '+esc(s.cliente):''}</div>${s.concepto?`<div style="color:#94a3b8;max-width:280px">${esc(String(s.concepto).slice(0,90))}</div>`:''}</td>
      <td>${esc(s.factura_proveedor||'—')}${s.factura_fecha?`<div style="color:#64748b">${esc(fecha(s.factura_fecha))}</div>`:''}</td>
      <td style="font-weight:800;white-space:nowrap">${din(s.total)}</td>
      <td>${colEnv}</td>
      <td style="max-width:260px">${arch||'<span style="color:#94a3b8">—</span>'}</td>
      <td>${accion}</td>
    </tr>`;
  }).join('')||`<tr><td colspan="7" style="text-align:center;color:#94a3b8;padding:14px">${vacio}</td></tr>`;
}

window.__pextRecargar=cargar;
window.__pextFiltro=k=>{ FILTRO=k; render(); };
window.__pextBuscar=v=>{ BUSCA=v||''; render(); };
window.__pextAbrir=async function(ruta){
  const w=window.open('','_blank');
  try{ const c=await sb(); const { data, error }=await c.storage.from(BUCKET).createSignedUrl(ruta,600); if(error) throw error;
    if(w) w.location.href=data.signedUrl; else window.open(data.signedUrl,'_blank');
  }catch(e){ if(w) w.close(); alert('No se pudo abrir el archivo: '+(e.message||e)); }
};
window.__pextPagado=async function(id){
  const s=DATOS.find(x=>Number(x.id)===Number(id)); if(!s) return;
  const f=prompt(`Marcar pagado al proveedor\n${s.folio||''} · ${s.proveedor_nombre||''} · ${din(s.total)}\n\nFecha de pago (AAAA-MM-DD):`, hoy());
  if(!f) return;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(f.trim())){ alert('Usa el formato AAAA-MM-DD.'); return; }
  const ref=prompt('Referencia / folio de la transferencia (opcional):','');
  if(ref===null) return;
  const u=yo(), ahora=new Date().toISOString();
  const historial=(s.historial||[]).concat([{ estado:s.estado, en:ahora, por:u.nombre||u.correo, nota:'Pagado al proveedor (desde Pagos)'+(ref.trim()?' · Ref: '+ref.trim():'') }]);
  try{
    const c=await sb();
    const { error }=await c.from(TABLA).update({ pagado_proveedor_en:f.trim(), historial, actualizado_en:ahora, actualizado_por:u.correo }).eq('id',s.id);
    if(error) throw error;
    Object.assign(s,{ pagado_proveedor_en:f.trim(), historial, actualizado_en:ahora, actualizado_por:u.correo });
    const env=envioPago(s);
    if(env&&env.correo&&String(env.correo).toLowerCase()!==u.correo){
      const msg=`Ya se pagó al proveedor ${s.proveedor_nombre||''} el servicio externo ${s.folio||''} (${s.estacion||''}) · ${din(s.total)}.`;
      try{
        if(window.tcNotificar) await window.tcNotificar({ tipo:'ext_pagado', para:String(env.correo).toLowerCase(), mensaje:msg, modulo:'Operaciones', extId:s.id });
        else await c.from('portal_notificaciones').insert({ tipo:'ext_pagado', para:String(env.correo).toLowerCase(), mensaje:msg, datos:{ modulo:'Operaciones', extId:s.id } });
      }catch(e){ console.warn('[Pagos · Externos] aviso:', e.message||e); }
    }
    render();
  }catch(e){ alert('No se pudo marcar como pagado: '+(e.message||e)); }
};

const T=setInterval(()=>{ if(typeof window.verArea!=='function') return; clearInterval(T); const orig=window.verArea;
  window.verArea=function(area){ const r=orig.apply(this,arguments);
    setTimeout(()=>{ const p=asegurarPanel(); if(!p) return;
      if(area==='Pagos'){ p.style.display='block'; cargar(); } else p.style.display='none'; },150);
    return r; }; },200);
console.log('[PAGOS · Servicios externos] ✅ listo');
})();
