/* Benchmark GEIH × CEyT — interfaz. Depende de core.js (window.BM). */
(function () {
  'use strict';
  const { SAL, EDU, SAL5, TIPOS, num, norm, isAlerta, aggCE, filaCE, fmtN } = BM;
  const $ = s => document.querySelector(s);
  const S = { m: null, sel: null, f: { otye: '', macro: '', fuente: 'ambas', cal: 'todas' }, det: 'vac', origen: null };
  const MACRO_C = ['Comercio', 'Servicios', 'Industria'];

  // ---------- utilidades de presentación ----------
  const esc = s => String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COP = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
  const fCOP = n => (n === null || n === undefined) ? '—' : COP.format(n);
  const fPct = n => (n === null || n === undefined) ? '—' : n.toLocaleString('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %';
  const v = (x, alt) => (x === null || x === undefined || x === '') ? (alt === undefined ? '—' : alt) : x;
  const tip = t => `<span class="tip"><button type="button" aria-label="Más información">i</button><span role="tooltip">${esc(t)}</span></span>`;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => { el.hidden = true; }, 3500); }
  const tipoLbl = { cuoc: 'Grupo CUOC 4D', den: 'Denominación CEyT', tit07: 'Ocupación CEyT por título', vac: 'Título publicado de vacante' };

  // ---------- guía por pestaña ----------
  const TAB_INFO = {
    comparador: { t: 'Comparador GEIH–CEyT', hojas: 'Pantalla principal · utiliza las 7 hojas',
      obj: 'Comparar en una sola vista el ingreso observado de quienes ocupan un cargo (GEIH) y el salario ofertado en las vacantes para ese cargo (CEyT).',
      sirve: 'Apoyar conversaciones con empresas, verificar si una oferta salarial se encuentra dentro del rango de referencia e identificar el nivel educativo requerido.',
      comp: ['<b>Buscador:</b> permite localizar un grupo CUOC, una denominación o el título de una vacante.', '<b>Filtros:</b> tipo de cargo (OTyE), macrosector, fuente y calidad.',
        '<b>Panel GEIH (izquierda):</b> P25, mediana, P75 y promedio en pesos, educación, N, FEX y alertas.', '<b>Panel CEyT (derecha):</b> bandas salariales en SMMLV, vacantes, puestos, educación requerida, tipo de cargo y alerta de pocos puestos.',
        '<b>Detalle de la consulta:</b> vacantes, combinaciones por sector y GEIH por macrosector, con exportación a CSV.'] },
    geih: { t: 'Explorar GEIH', hojas: 'Hojas 01, 02 y 03',
      obj: 'Consultar los ingresos reales de los ocupados formales de Bogotá por grupo ocupacional.',
      sirve: 'Identificar los grupos con información suficiente, comparar un grupo entre sectores y revisar los grupos con clasificación mixta.',
      comp: ['<b>Tabla de grupos CUOC (hoja 01):</b> 413 grupos con percentiles, educación, N y alertas. Se puede buscar, ordenar y filtrar.', '<b>Desglose por macrosector (hoja 03):</b> aparece al hacer clic en un grupo, con un botón para compararlo con CEyT.',
        '<b>Resumen por tipo de cargo (hoja 02):</b> Operativo, Táctico y Estratégico, en total y por sector.'] },
    ceyt: { t: 'Explorar CEyT', hojas: 'Hojas 07, 04, 05 y 06',
      obj: 'Consultar los salarios ofrecidos y los requisitos de las vacantes del Centro de Empleo.',
      sirve: 'Localizar vacantes específicas, analizar la distribución de una ocupación por tipo de cargo y sector, y verificar el origen de cada cifra.',
      comp: ['<b>Total por ocupación (hoja 07):</b> una fila por ocupación con vacantes, puestos y bandas salariales.', '<b>Denominación × OTyE × macrosector (hoja 04):</b> la misma ocupación separada por tipo de cargo y sector.',
        '<b>Vacantes individuales (hoja 05):</b> cada vacante con su ID, título, banda salarial, educación y puestos.', '<b>Resumen OTyE (hoja 06):</b> distribución salarial por tipo de cargo y sector.',
        '<b>Navegación:</b> al hacer clic en una fila de la hoja 07 se accede a la hoja 04, y desde esta a la hoja 05.'] },
    calidad: { t: 'Calidad y metodología', hojas: 'Reglas, control y actualización',
      obj: 'Conocer el grado de confiabilidad de cada cifra y la forma en que se construyó.',
      sirve: 'Explicar un ND o una alerta, verificar los totales del Excel cargado y actualizar el archivo.',
      comp: ['<b>Reglas de calidad:</b> ND en GEIH, alerta de muestra pequeña y alerta de menos de 10 puestos en CEyT.', '<b>Revisión de alertas:</b> hallazgos sobre cómo se aplican las reglas en el Excel y el código R.',
        '<b>Panel QA:</b> totales esperados contra los obtenidos.', '<b>Cobertura, fuentes y actualización:</b> conteos por fuente, cómo se unen y cómo cargar un Excel nuevo.'] },
    top: { t: 'Top 10 salarial', hojas: 'Hojas 08 y 09',
      obj: 'Identificar los registros con los niveles salariales más altos de cada fuente: las 10 vacantes CEyT con mayor banda ofertada y los 10 registros GEIH con mayor ingreso observado.',
      sirve: 'Conocer qué ocupaciones, empresas y sectores concentran las ofertas y los ingresos más altos, y detectar valores atípicos que requieran revisión.',
      comp: ['<b>Top 10 CEyT (hoja 09):</b> ID de la vacante, ocupación, banda salarial, educación requerida, macrosector y empresa.', '<b>Top 10 GEIH (hoja 08):</b> grupo ocupacional, ingreso observado y nominal, nivel educativo, macrosector y período. Son registros anónimos persona-mes.',
        '<b>Observaciones de calidad:</b> combinaciones atípicas (por ejemplo, banda muy alta con cargo operativo o educación media) señaladas para revisión.'] }
  };
  function introTab(k) {
    const i = TAB_INFO[k];
    return `<details class="itab" open><summary>¿Para qué sirve «${esc(i.t)}»?</summary><div class="itab-b"><div><h4>Objetivo</h4><p>${esc(i.obj)}</p></div><div><h4>Utilidad</h4><p>${esc(i.sirve)}</p></div><div><h4>Se compone de</h4><ul>${i.comp.map(c => `<li>${c}</li>`).join('')}</ul></div></div></details>`;
  }
  function pintarGuia() {
    $('#secciones').innerHTML = Object.entries(TAB_INFO).map(([k, i]) => `<div class="sec"><span class="hoja">${esc(i.hojas)}</span><h3><button type="button" data-ir="${k}">${esc(i.t)}</button></h3>
      <p><b>Objetivo:</b> ${esc(i.obj)}</p><p><b>Utilidad:</b> ${esc(i.sirve)}</p>
      <details><summary>¿De qué se compone?</summary><ul>${i.comp.map(c => `<li>${c}</li>`).join('')}</ul></details></div>`).join('');
    $('#intro-comparador').innerHTML = introTab('comparador');
  }
  pintarGuia();

  // ---------- carga de datos ----------
  async function cargarPrecarga() {
    try {
      const r = await window.BM_PUERTA;
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const total = +r.headers.get('Content-Length') || 0;
      const reader = r.body.getReader(); const partes = []; let rec = 0;
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        partes.push(value); rec += value.length;
        $('#progreso').textContent = `Descargando benchmark precargado… ${(rec / 1048576).toFixed(1)} MB` + (total ? ` de ${(total / 1048576).toFixed(1)} MB` : '');
      }
      const buf = new Uint8Array(rec); let o = 0; for (const p of partes) { buf.set(p, o); o += p.length; }
      $('#progreso').textContent = 'Validando hojas y construyendo índices…';
      await new Promise(res => setTimeout(res, 20));
      const pack = JSON.parse(new TextDecoder().decode(buf));
      iniciar(BM.construir(BM.decodificar(pack), pack.meta), { tipo: 'precarga', nombre: pack.meta.archivo, fecha: new Date() });
    } catch (e) {
      mostrarError('No se pudo leer el benchmark precargado (' + e.message + '). Es posible cargar el archivo .xlsx desde el equipo con el botón «Cargar/actualizar benchmark».');
    }
  }
  function mostrarError(msg) {
    $('#cargando').hidden = true;
    const el = $('#errorCarga'); el.hidden = false;
    el.innerHTML = `<div class="aviso al" style="margin-top:20px"><span class="ic">!</span><div><b>No hay datos cargados.</b> ${esc(msg)}</div></div>`;
  }
  function cargarSheetJS() {
    if (window.XLSX) return Promise.resolve();
    return new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
      s.onload = () => res(); s.onerror = () => rej(new Error('no se pudo cargar el lector de Excel (SheetJS) desde cdnjs'));
      document.head.appendChild(s);
    });
  }
  async function cargarArchivo(file) {
    const prev = $('#estadoDatos').innerHTML;
    $('#estadoDatos').innerHTML = `Leyendo <b>${esc(file.name)}</b> en el navegador…`;
    try {
      await cargarSheetJS();
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', dense: true });
      const libro = {};
      for (const n of wb.SheetNames) libro[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null, blankrows: true });
      const m = BM.construir(libro, { archivo: file.name });
      if (m.error) { $('#estadoDatos').innerHTML = prev; toast('Archivo rechazado: ' + m.error); S.m && renderCalidad(m.qa); return; }
      iniciar(m, { tipo: 'local', nombre: file.name, fecha: new Date() });
      toast('Benchmark actualizado desde ' + file.name);
    } catch (e) { $('#estadoDatos').innerHTML = prev; toast('No se pudo leer el archivo: ' + e.message); }
  }

  function iniciar(m, origen) {
    S.m = m; S.origen = origen; S.sel = null;
    $('#cargando').hidden = true; $('#errorCarga').hidden = true;
    const avisos = m.qa.filter(q => q.estado !== 'ok').length;
    $('#estadoDatos').innerHTML = `${origen.tipo === 'precarga' ? 'Datos precargados' : 'Archivo local'}: <b>${esc(origen.nombre)}</b><br>Cargado ${origen.fecha.toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' })} · ` +
      `<button class="qa-pill ${avisos ? 'aviso' : ''}" type="button" id="qaPill">${avisos ? avisos + ' avisos QA' : 'QA ' + m.qa.length + '/' + m.qa.length + ' correcto'}</button>`;
    $('#qaPill').onclick = () => irTab('calidad', 'qa');
    const c = m.cov;
    $('#aG').textContent = fmtN(c.g01); $('#aV').textContent = fmtN(c.v05); $('#aP').textContent = fmtN(c.puestos); $('#aO').textContent = fmtN(c.c07);
    // macrosectores desde el archivo
    const ms = [...new Set([...MACRO_C, ...c.macros03, ...c.macros05])].filter(x => x !== 'Total');
    const orden = x => { const i = MACRO_C.indexOf(x); return i < 0 ? 10 : i; };
    ms.sort((a, b) => orden(a) - orden(b) || a.localeCompare(b, 'es'));
    $('#fMacro').innerHTML = `<option value="">Todos los macrosectores</option>` + ms.map(x => `<option>${esc(x)}</option>`).join('') +
      (c.macros05.includes('Total') ? `<option value="Total">Total (etiqueta de origen CEyT)</option>` : '');
    S.f = { otye: '', macro: '', fuente: 'ambas', cal: 'todas' }; syncFiltros();
    GEIHX.reset(); CEYTX.reset();
    renderComparador(); renderGEIHX(); renderCEYTX(); renderCalidad(m.qa); renderTop();
    irTab((location.hash || '#comparador').slice(1), null, true);
  }

  // ---------- pestañas ----------
  const TABS = ['comparador', 'geih', 'ceyt', 'calidad', 'top'];
  function irTab(t, ancla, sinHash) {
    if (!TABS.includes(t)) t = 'comparador';
    document.querySelectorAll('.tab').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
    TABS.forEach(x => { $('#v-' + x).hidden = !S.m || x !== t; });
    if (!sinHash && location.hash !== '#' + t) history.replaceState(null, '', '#' + t);
    if (ancla) { const el = document.getElementById(ancla); el && el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => irTab(b.dataset.tab)));
  window.addEventListener('hashchange', () => S.m && irTab(location.hash.slice(1), null, true));

  // ---------- buscador ----------
  const q = $('#q'), sug = $('#sug');
  let sugItems = [], sugIdx = -1, tDeb;
  const RANK = { cuoc: 0, den: 1, tit07: 2, vac: 3 };
  function buscar(texto) {
    const qn = norm(texto); if (!qn) return [];
    const toks = qn.split(' ');
    const esCod = /^\d{1,4}$/.test(qn);
    const res = [];
    for (const e of S.m.busc) {
      let s;
      if (esCod) {
        if (!e.code || !e.code.startsWith(qn) || (e.t !== 'cuoc' && e.t !== 'den')) continue;
        s = (e.code === qn ? 0 : 1) * 10 + RANK[e.t];
      } else {
        if (!toks.every(t => e.n.includes(t))) continue;
        const p = e.n.indexOf(qn);
        s = (e.n === qn ? 0 : p === 0 ? 1 : (p > 0 && e.n[p - 1] === ' ') ? 2 : 3) * 10 + RANK[e.t];
      }
      res.push([s, e]);
    }
    res.sort((a, b) => a[0] - b[0] || (b[1].vac || 0) - (a[1].vac || 0) || a[1].label.length - b[1].label.length);
    const lim = { cuoc: 4, den: 6, tit07: 3, vac: 5 }, cnt = {}, out = [];
    for (const [, e] of res) { cnt[e.t] = (cnt[e.t] || 0) + 1; if (cnt[e.t] <= lim[e.t]) out.push(e); }
    return out.sort((a, b) => RANK[a.t] - RANK[b.t]);
  }
  function resaltar(label, texto) {
    const qn = norm(texto); if (!qn) return esc(label);
    // resalta por posición en la versión normalizada (misma longitud salvo tildes combinadas)
    const ln = label.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const t = qn.split(' ')[0]; const i = ln.indexOf(t);
    if (i < 0 || ln.length !== label.length) return esc(label);
    return esc(label.slice(0, i)) + '<mark>' + esc(label.slice(i, i + t.length)) + '</mark>' + esc(label.slice(i + t.length));
  }
  function pintarSug() {
    const texto = q.value;
    $('#qClear').hidden = !texto;
    if (!norm(texto)) { sug.hidden = true; q.setAttribute('aria-expanded', 'false'); return; }
    sugItems = buscar(texto); sugIdx = sugItems.length ? 0 : -1;
    if (!sugItems.length) { sug.innerHTML = `<li class="vacio">Sin coincidencias para «${esc(texto)}». Intente con menos palabras o con el código CUOC.</li>`; }
    else {
      let h = '', grp = null;
      sugItems.forEach((e, i) => {
        if (e.t !== grp) { grp = e.t; h += `<li class="grp" role="presentation">${tipoLbl[e.t]}</li>`; }
        let meta = '';
        if (e.t === 'cuoc') { const r = S.m.g01By.get(e.ref); meta = `OTyE ${v(r['OTyE correlativa 4D'])} · ${fmtN(num(r['N con salario']) || 0)} obs. GEIH con salario`; }
        else if (e.t === 'den' || e.t === 'tit07') meta = (e.code ? 'CUOC seguro ' + e.code : 'Sin CUOC 4D seguro') + ` · ${fmtN(e.vac)} vacantes`;
        else { const vs = S.m.v05ByTit.get(e.ref); const d = [...new Set(vs.map(x => x.den))]; meta = `${fmtN(vs.length)} vacante${vs.length > 1 ? 's' : ''} · Denominación: ${d.slice(0, 2).join(' / ')}${d.length > 2 ? '…' : ''}`; }
        h += `<li class="it" role="option" id="sug-${i}" data-i="${i}" aria-selected="${i === sugIdx}"><span class="t">${resaltar(e.label, texto)}</span><span class="k">${e.t === 'cuoc' ? esc(e.code) : ''}</span><span class="m">${esc(meta)}</span></li>`;
      });
      sug.innerHTML = h;
    }
    sug.hidden = false; q.setAttribute('aria-expanded', 'true');
  }
  function moverSug(d) {
    if (!sugItems.length) return;
    sugIdx = (sugIdx + d + sugItems.length) % sugItems.length;
    sug.querySelectorAll('.it').forEach(li => li.setAttribute('aria-selected', String(+li.dataset.i === sugIdx)));
    const el = $('#sug-' + sugIdx); el && el.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', 'sug-' + sugIdx);
  }
  q.addEventListener('input', () => { clearTimeout(tDeb); tDeb = setTimeout(pintarSug, 130); });
  q.addEventListener('focus', () => { if (q.value && S.m) pintarSug(); });
  q.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (sug.hidden) pintarSug(); else moverSug(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moverSug(-1); }
    else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tDeb); if (sug.hidden) pintarSug(); if (sugIdx >= 0) elegir(sugItems[sugIdx]); }
    else if (e.key === 'Escape') { sug.hidden = true; q.setAttribute('aria-expanded', 'false'); }
  });
  sug.addEventListener('mousedown', e => { const li = e.target.closest('.it'); if (li) { e.preventDefault(); elegir(sugItems[+li.dataset.i]); } });
  document.addEventListener('click', e => { if (!e.target.closest('.q-wrap')) { sug.hidden = true; q.setAttribute('aria-expanded', 'false'); } });
  $('#qClear').onclick = () => { q.value = ''; S.sel = null; pintarSug(); renderComparador(); q.focus(); };
  document.querySelectorAll('.ej').forEach(b => b.addEventListener('click', () => { q.value = b.dataset.q; q.focus(); pintarSug(); }));

  function elegir(e) {
    sug.hidden = true; q.setAttribute('aria-expanded', 'false');
    seleccionar({ kind: e.t, ref: e.ref, label: e.label });
  }
  function seleccionar(sel, opts) {
    S.sel = sel; S.refManual = null; q.value = sel.label; $('#qClear').hidden = false;
    if (opts && opts.limpiarFiltros) { S.f.otye = ''; S.f.macro = ''; syncFiltros(); }
    S.det = sel.kind === 'vac' ? 'vac' : (sel.kind === 'cuoc' ? 'ocup' : 'combos');
    irTab('comparador'); renderComparador();
    $('#v-comparador').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------- filtros ----------
  function syncFiltros() { $('#fOtye').value = S.f.otye; $('#fMacro').value = S.f.macro; $('#fFuente').value = S.f.fuente; $('#fCal').value = S.f.cal; }
  [['#fOtye', 'otye'], ['#fMacro', 'macro'], ['#fFuente', 'fuente'], ['#fCal', 'cal']].forEach(([id, k]) => $(id).addEventListener('change', e => { S.f[k] = e.target.value; renderComparador(); }));
  $('#btnReset').onclick = () => { S.f = { otye: '', macro: '', fuente: 'ambas', cal: 'todas' }; S.sel = null; q.value = ''; $('#qClear').hidden = true; syncFiltros(); renderComparador(); };

  function renderChips() {
    const c = [];
    if (S.sel) c.push(['sel', tipoLbl[S.sel.kind] + ': ' + S.sel.label]);
    if (S.f.otye) c.push(['otye', 'OTyE: ' + S.f.otye]);
    if (S.f.macro) c.push(['macro', 'Macrosector: ' + (S.f.macro === 'Total' ? 'Total (etiqueta de origen)' : S.f.macro)]);
    if (S.f.fuente !== 'ambas') c.push(['fuente', S.f.fuente === 'geih' ? 'Solo GEIH' : 'Solo CEyT']);
    if (S.f.cal !== 'todas') c.push(['cal', 'Calidad: ' + $('#fCal').selectedOptions[0].text]);
    $('#chips').innerHTML = c.length ? c.map(([k, t]) => `<span class="chip">${esc(t)}<button type="button" data-k="${k}" aria-label="Quitar filtro">×</button></span>`).join('') : '<span class="muted small">Sin filtros: se muestra el panorama general por tipo de cargo.</span>';
    $('#chips').querySelectorAll('button').forEach(b => b.onclick = () => {
      const k = b.dataset.k;
      if (k === 'sel') { S.sel = null; q.value = ''; $('#qClear').hidden = true; }
      else if (k === 'fuente') S.f.fuente = 'ambas'; else if (k === 'cal') S.f.cal = 'todas'; else S.f[k] = '';
      syncFiltros(); renderComparador();
    });
  }
  function renderMigas(ctx) {
    const m = $('#migas'); const p = [];
    p.push(`<button type="button" data-a="inicio">Panorama</button>`);
    if (ctx.cuoc) { const r = S.m.g01By.get(ctx.cuoc); p.push(`<button type="button" data-a="cuoc">CUOC ${esc(ctx.cuoc)}${r ? ' · ' + esc(r['Grupo ocupacional']) : ''}</button>`); }
    if (ctx.key07 && S.sel.kind !== 'cuoc') { const r = S.m.c07ByKey.get(ctx.key07); if (r) p.push(`<button type="button" data-a="ocup">${esc(r['Ocupacion / nombre publicado'])}</button>`); }
    if (S.sel && S.sel.kind === 'vac') p.push(`<span>Título «${esc(S.sel.label)}»</span>`);
    m.innerHTML = S.sel ? p.join('<span class="sep">›</span>') : '';
    m.querySelectorAll('button').forEach(b => b.onclick = () => {
      const a = b.dataset.a;
      if (a === 'inicio') { S.sel = null; q.value = ''; renderComparador(); }
      else if (a === 'cuoc') { const r = S.m.g01By.get(ctx.cuoc); seleccionar({ kind: 'cuoc', ref: ctx.cuoc, label: r ? r['Grupo ocupacional'] : ctx.cuoc }); }
      else if (a === 'ocup') { const r = S.m.c07ByKey.get(ctx.key07); seleccionar({ kind: /^DEN:/.test(ctx.key07) ? 'den' : 'tit07', ref: ctx.key07, label: r['Ocupacion / nombre publicado'] }); }
    });
  }

  // ---------- resolución de la consulta ----------
  function contexto() {
    const m = S.m, sel = S.sel, f = S.f;
    const ctx = { cuoc: null, cuocNota: null, base: [], key07: null, fila07: null };
    if (!sel) { ctx.base = m.v05; return ctx; }
    if (sel.kind === 'cuoc') { ctx.cuoc = sel.ref; ctx.base = m.v05ByCuoc.get(sel.ref) || []; }
    else if (sel.kind === 'den' || sel.kind === 'tit07') {
      ctx.key07 = sel.ref; ctx.fila07 = m.c07ByKey.get(sel.ref); ctx.cuoc = ctx.fila07 ? ctx.fila07._cuoc : null; ctx.base = m.v05ByKey.get(sel.ref) || [];
      if (!ctx.cuoc) ctx.razon = razonSinCuoc(ctx.fila07, sel.kind);
    } else if (sel.kind === 'vac') {
      ctx.base = m.v05ByTit.get(sel.ref) || [];
      const cs = [...new Set(ctx.base.map(x => x.cuoc).filter(Boolean))];
      const ks = [...new Set(ctx.base.map(x => x.key07))];
      ctx.keys = ks; if (ks.length === 1) { ctx.key07 = ks[0]; ctx.fila07 = m.c07ByKey.get(ks[0]); }
      if (cs.length === 1 && ctx.base.every(x => x.cuoc === cs[0])) ctx.cuoc = cs[0];
      else if (cs.length >= 1) { ctx.cuocNota = 'Las vacantes con este título tienen distintos CUOC seguros (' + cs.join(', ') + ') o algunas carecen de él. Seleccione una denominación a continuación para comparar con un solo grupo GEIH.'; ctx.cuocs = cs; }
      else { ctx.cuocNota = 'Las vacantes con este título no tienen CUOC 4D seguro.'; if (ctx.fila07) ctx.razon = razonSinCuoc(ctx.fila07, /^DEN:/.test(ctx.key07) ? 'den' : 'tit07'); }
    }
    return ctx;
  }
  // esquema de niveles CUOC: dónde vive cada fuente
  function niveles(den) {
    const ej = den || 'Enfermera jefe';
    return `<div class="niveles" role="img" aria-label="Niveles de la clasificación CUOC y dónde está cada fuente">
      <div class="niv g"><span class="eyebrow">Nivel 1 · grupo CUOC 4 dígitos</span><b>Ej.: 2221 Profesionales de enfermería</b><span>Reúne muchas denominaciones.</span><span class="fu"><i class="pg"></i>Nivel máximo de detalle de la GEIH <i class="pc"></i>CEyT, cuando existe CUOC seguro</span></div>
      <div class="flecha"><span>CUOC seguro</span></div>
      <div class="niv"><span class="eyebrow">Nivel 2 · denominación</span><b>Ej.: ${esc(ej)}</b><span>Nombre específico del cargo dentro de un grupo.</span><span class="fu"><i class="pc"></i>Solo CEyT</span></div>
      <div class="flecha"><span>agrupa</span></div>
      <div class="niv"><span class="eyebrow">Nivel 3 · vacante</span><b>Título publicado</b><span>Cada oferta con su ID.</span><span class="fu"><i class="pc"></i>Solo CEyT</span></div>
    </div>`;
  }
  // por qué una ocupación CEyT no tiene CUOC 4D seguro (según lo que guarda el Excel)
  function razonSinCuoc(r, kind) {
    const corr = r ? r['OTyE correlativa (Categoria 2)'] : null;
    if (kind === 'tit07' || (r && !/^Denominacion/i.test(r['Origen de identificacion'] || '')))
      return { cod: 'A', t: 'La vacante no tiene denominación CUOC', d: 'Quien publicó la vacante no registró una denominación CUOC, por lo que la ocupación se identifica únicamente por su título. Sin denominación no es posible asignarle con certeza un grupo CUOC 4D.' };
    if (corr === 'Sin cruce correlativa')
      return { cod: 'B', t: 'La denominación no está en la correlativa DANE', d: 'La denominación registrada no coincide con ninguna denominación de la correlativa DANE V5, por lo cual no tiene grupo CUOC 4D asignado.' };
    return { cod: 'C', t: 'La denominación está en la correlativa DANE, pero su CUOC 4D no es seguro', d: `La denominación sí aparece en la correlativa ocupacional (clasificación: ${corr || 'sin dato'}), pero no pasó la validación del código R. Para ser segura, la denominación debe tener una coincidencia DANE validada, un grupo 4D presente en GEIH, ningún conflicto de categoría y un único CUOC 4D posible. El Excel no guarda cuál de estas condiciones falló; esa información se consulta en la correlativa DANE (hoja 01_Base_Denominaciones).` };
  }
  function filtrarCE(vs) {
    const f = S.f; return vs.filter(x => (!f.otye || x.otyeF === f.otye) && (!f.macro || x.macro === f.macro));
  }

  // ---------- GEIH: normalización de filas 01/03/02 ----------
  function geihVista(r, nivel) {
    const g = k => r[k];
    const o = {
      nivel, p25: g('P25 salario [consulta]'), p50: g('Mediana salario [consulta]'), p75: g('P75 salario [consulta]'), prom: g('Promedio salario [consulta]'),
      edModa: g('Moda educacion [consulta]'), edMed: g('Mediana educacion [consulta]'), edP75: g('P75 educacion [consulta]'),
      calS: g('Calidad salario (FEX)'), calE: g('Calidad educacion (FEX)'), fexS: num(g('FEX salario (suma persona-meses)')), fexE: num(g('FEX educacion (suma persona-meses)')),
      ns: num(nivel === '02' ? g('N salario') : g('N con salario')), ne: num(g('N educacion')), nf: num(g('N formales 2025+sep26') || g('N formales')),
      alS: g('Alerta N muestral salario'), alE: g('Alerta N muestral educacion'),
      p25n: num(g('P25 salario COP jun2026') || g('P25 COP jun2026')), p50n: num(g('Mediana salario COP jun2026') || g('Mediana COP jun2026')),
      p75n: num(g('P75 salario COP jun2026') || g('P75 COP jun2026')), promn: num(g('Promedio salario COP jun2026') || g('Promedio COP jun2026'))
    };
    if (nivel !== '02') {
      o.pctSal = SAL5.map(b => num(g('% salario ' + b)));
      o.pctEdu = EDU.map(e => num(g('% edu ' + e)));
      if (o.pctSal.every(x => x === null)) o.pctSal = null; if (o.pctEdu.every(x => x === null)) o.pctEdu = null;
    }
    if (nivel === '01') { o.sectorModa = g('Macrosector mas frecuente (FEX)'); o.pctSector = [['Comercio', num(g('% sector Comercio'))], ['Servicios', num(g('% sector Servicios'))], ['Industria', num(g('% sector Industria'))], ['Otros (incl. sin info)', num(g('% otros macrosectores (incl. sin info)'))]]; }
    if (o.alS === undefined || o.alS === null) o.alS = (o.ns !== null && o.ns < 10) ? 'N<10 / sin muestra' : 'OK';
    if (o.alE === undefined || o.alE === null) o.alE = (o.ne !== null && o.ne < 10) ? 'N<10 / sin muestra' : 'OK';
    o.ndS = o.p25 === 'ND' || !o.p25; o.ndE = o.edModa === 'ND' || !o.edModa;
    return o;
  }

  function resolverGEIH(ctx0) {
    let ctx = ctx0;
    const m = S.m, f = S.f;
    if (!S.sel) {
      if (f.macro === 'Total') return { estado: 'noaplica', msg: '«Total» es una etiqueta de origen que solo existe en CEyT. GEIH no tiene ese macrosector.' };
      if (!f.otye) return { estado: 'panorama' };
      if (f.macro && !MACRO_C.includes(f.macro)) return { estado: 'noaplica', msg: 'La hoja 02 resume el tipo de cargo solo para Comercio, Servicios e Industria. Para ' + f.macro + ' consulta un grupo CUOC.' };
      const r = f.macro ? m.b02.sector.find(x => x['Cargo'] === f.otye && x['Macrosector'] === f.macro) : m.b02.resumen.find(x => x['Cargo'] === f.otye);
      if (!r) return { estado: 'sinobs', msg: 'La hoja 02 no tiene esa combinación.' };
      const o = geihVista(r, '02');
      if (f.macro && m.b02.matriz) { o.pctSal = m.b02.matriz.filas.map(x => num(x.val[f.otye + '|' + f.macro])); o.matrizNota = true; }
      return { estado: 'ok', vista: o, titulo: f.otye + (f.macro ? ' · ' + f.macro : ' · todos los sectores'), nivelTxt: 'Hoja 02 · resumen por tipo de cargo' + (f.macro ? ' × sector' : ''),
        nota: 'Resumen OTyE de la hoja 02: excluye los grupos CUOC mixtos o sin clasificación única.' };
    }
    let manual = false;
    if (!ctx.cuoc && S.refManual && m.g01By.has(S.refManual)) { ctx = Object.assign({}, ctx, { cuoc: S.refManual }); manual = true; }
    if (!ctx.cuoc) return { estado: 'nohomol', msg: ctx.cuocNota || 'Sin homologación CUOC segura.', razon: ctx.razon };
    const g = m.g01By.get(ctx.cuoc);
    if (!g) return { estado: 'nohomol', msg: 'El CUOC ' + ctx.cuoc + ' no aparece en la hoja 01 de GEIH.' };
    const ot = g['OTyE correlativa 4D'], est = g['Estado OTyE grupo'] || '';
    const base = { cuoc: ctx.cuoc, grupo: g['Grupo ocupacional'], otye: ot, estado01: est, manual };
    if (f.otye) {
      if (/Mixto/i.test(est)) return Object.assign(base, { estado: 'nocomp', msg: `No comparable bajo el filtro seleccionado: el grupo ${ctx.cuoc} tiene clasificación OTyE ${ot ? '«' + ot + '» ' : ''}(${est}). No se fuerza a ${f.otye}.` });
      if (ot !== f.otye) return Object.assign(base, { estado: 'nocomp', msg: `No comparable bajo el filtro seleccionado: en GEIH el grupo ${ctx.cuoc} es ${ot}, no ${f.otye}. La clasificación GEIH viene de la correlativa CUOC 4D.` });
    }
    if (f.macro === 'Total') return Object.assign(base, { estado: 'noaplica', msg: '«Total» es una etiqueta de origen CEyT; GEIH no tiene ese macrosector. Seleccione «Todos los macrosectores» para ver el total del CUOC.' });
    if (f.macro) {
      const r = (m.g03By.get(ctx.cuoc) || []).find(x => x['Macrosector GEIH real'] === f.macro);
      if (!r) return Object.assign(base, { estado: 'sinobs', msg: `GEIH no tiene ocupados formales del grupo ${ctx.cuoc} en ${f.macro}.` });
      return Object.assign(base, { estado: 'ok', vista: geihVista(r, '03'), titulo: ctx.cuoc + ' · ' + g['Grupo ocupacional'], nivelTxt: 'Hoja 03 · CUOC 4D × ' + f.macro });
    }
    return Object.assign(base, { estado: 'ok', vista: geihVista(g, '01'), titulo: ctx.cuoc + ' · ' + g['Grupo ocupacional'], nivelTxt: 'Hoja 01 · total del grupo CUOC 4D' });
  }

  function resolverCEyT(ctx) {
    const m = S.m, f = S.f, sel = S.sel;
    if (f.macro && !['Comercio', 'Servicios', 'Industria', 'Total'].includes(f.macro) && !m.cov.macros05.includes(f.macro))
      return { estado: 'noaplica', msg: `CEyT no clasifica vacantes en «${f.macro}». Sus macrosectores son: ${m.cov.macros05.join(', ')}.` };
    if (!sel && !f.otye) return { estado: 'panorama' };
    const vs = filtrarCE(ctx.base);
    if (!vs.length) return { estado: 'vacio', msg: ctx.base.length ? 'No hay vacantes CEyT para esta selección con los filtros activos.' : (sel && sel.kind === 'cuoc' ? 'Ninguna vacante CEyT tiene el CUOC 4D seguro ' + sel.ref + '.' : 'No hay vacantes CEyT para esta selección.'), comp: aggCE(ctx.base) };
    const comp = aggCE(vs); // composición OTyE y macro del mismo universo
    let a = comp, nivelTxt = 'Recalculado desde la hoja 05 (misma lógica del R)', titulo;
    if (!sel) titulo = f.otye + (f.macro ? ' · ' + f.macro : ' · todos los macrosectores');
    else titulo = sel.label;
    if ((sel && (sel.kind === 'den' || sel.kind === 'tit07')) && !f.otye && !f.macro && ctx.fila07) { a = filaCE(ctx.fila07, '07'); nivelTxt = 'Hoja 07 · total de la ocupación'; }
    else if (sel && sel.kind === 'den' && f.otye && f.macro) {
      const r = (m.c04ByKey.get(sel.ref) || []).find(x => x['OTyE final algoritmo'] === f.otye && x['Macrosector'] === f.macro);
      if (r) { a = filaCE(r, '04'); nivelTxt = 'Hoja 04 · denominación × OTyE × macrosector'; }
    } else if (!sel && f.otye && !f.macro) nivelTxt = 'Recalculado desde la hoja 05 · coincide con el resumen de la hoja 06';
    else if (sel && sel.kind === 'cuoc') nivelTxt = `Recalculado desde la hoja 05 · ${fmtN(comp.nOcup)} ocupaciones con CUOC ${sel.ref}`;
    else if (sel && sel.kind === 'vac') nivelTxt = vs.length === 1 ? 'Hoja 05 · vacante individual' : `Hoja 05 · ${fmtN(vs.length)} vacantes con este título exacto`;
    // alerta institucional (puestos de toda la ocupación)
    let alerta = null;
    if (sel && ctx.fila07 && sel.kind !== 'cuoc') {
      const p = num(ctx.fila07['N puestos de trabajo total']);
      alerta = { activa: isAlerta(ctx.fila07['Alerta <10 puestos ocupacion']), puestos: p, nombre: ctx.fila07['Ocupacion / nombre publicado'] };
    } else if (sel) {
      const keys = [...new Set(vs.map(x => x.key07))];
      const conA = keys.filter(k => isAlerta((m.c07ByKey.get(k) || {})['Alerta <10 puestos ocupacion']));
      alerta = { multi: true, total: keys.length, conA: conA.length };
    }
    return { estado: 'ok', a, comp, vs, nivelTxt, titulo, alerta, subN: (f.otye || f.macro) ? comp : null };
  }

  // ---------- gráficos ----------
  function barras(lbls, vals, opts) {
    opts = opts || {};
    const max = Math.max(1, ...vals.map(x => x || 0));
    return `<div class="barras ${opts.cls || ''}">` + lbls.map((l, i) => {
      const x = vals[i];
      return `<div class="barra ${opts.dest === l ? 'dest' : ''}" title="${esc(l)}: ${x === null ? 'sin dato' : fPct(x)}${opts.den ? ' de ' + esc(opts.den) : ''}"><span class="lb">${esc(l)}</span><span class="tr"><span class="fl" style="width:${x === null ? 0 : (100 * x / (opts.escala100 ? 100 : max)).toFixed(1)}%"></span></span><span class="pc">${x === null ? '—' : fPct(x)}</span></div>`;
    }).join('') + '</div>';
  }
  function rangoGEIH(o) {
    if (o.ndS || o.p25n === null) return '';
    const W = 520, H = 92, pl = 14, pr = 14;
    const hi = Math.max(o.p75n, o.promn || 0) * 1.12, lo = 0;
    const X = val => pl + (W - pl - pr) * (val - lo) / (hi - lo);
    const step = hi > 20e6 ? 5e6 : hi > 8e6 ? 2e6 : 1e6;
    let ticks = '';
    for (let t = 0; t <= hi; t += step) ticks += `<line x1="${X(t)}" x2="${X(t)}" y1="22" y2="66" stroke="var(--linea)" stroke-width="1"/><text x="${X(t)}" y="82" font-size="10" text-anchor="middle" fill="var(--tinta-3)">${t === 0 ? '0' : (t / 1e6).toLocaleString('es-CO') + ' M'}</text>`;
    const lbl = (x, y, t, anchor) => `<text x="${x}" y="${y}" font-size="11" text-anchor="${anchor}" fill="var(--tinta)" font-weight="600">${esc(t)}</text>`;
    const x25 = X(o.p25n), x50 = X(o.p50n), x75 = X(o.p75n);
    const near = (x75 - x25) < 120;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Rango P25 a P75 con mediana">
      ${ticks}
      <rect x="${x25}" y="32" width="${Math.max(2, x75 - x25)}" height="24" rx="4" fill="var(--geih-suave)" stroke="var(--geih)" stroke-width="1.5"/>
      <line x1="${x50}" x2="${x50}" y1="27" y2="61" stroke="var(--geih)" stroke-width="3"/>
      ${o.promn !== null ? `<circle cx="${X(o.promn)}" cy="44" r="5" fill="var(--colsubsidio-amarillo)" stroke="var(--colsubsidio-azul)" stroke-width="1.5"><title>Promedio ${fCOP(o.promn)}</title></circle>` : ''}
      ${lbl(x50, 18, 'Mediana', 'middle')}
      ${near ? '' : lbl(x25, 18, 'P25', 'middle') + lbl(x75, 18, 'P75', 'middle')}
    </svg><div class="esc-ley"><span><i style="background:var(--geih-suave);border:1px solid var(--geih)"></i>P25–P75</span><span><i style="background:var(--geih)"></i>Mediana</span><span><i style="background:var(--colsubsidio-amarillo);border:1.5px solid var(--colsubsidio-azul);border-radius:50%"></i>Promedio</span><span>Escala en millones de COP jun. 2026</span></div>`;
  }
  function escalera(a) {
    const i25 = SAL.indexOf(a.p25), i50 = SAL.indexOf(a.p50), i75 = SAL.indexOf(a.p75), im = SAL.indexOf(a.modal);
    if (i50 < 0) return '<div class="muted small">Sin bandas salariales válidas.</div>';
    const corto = s => s.replace(' SMMLV', '').replace('Menos de 1', '<1').replace('20 SMMLV en adelante', '20+').replace('20 en adelante', '20+');
    return `<div class="escalera" role="img" aria-label="Bandas ofertadas: P25 ${esc(a.p25)}, mediana ${esc(a.p50)}, P75 ${esc(a.p75)}">` + SAL.map((b, i) =>
      `<div class="esc ${i === i50 ? 'md' : (i >= i25 && i <= i75 ? 'rg' : '')} ${i === im ? 'mo' : ''}" title="${esc(b)}${i === i25 ? ' · P25' : ''}${i === i50 ? ' · mediana' : ''}${i === i75 ? ' · P75' : ''}${i === im ? ' · modal' : ''}">${esc(corto(b))}</div>`).join('') +
      `</div><div class="esc-ley"><span><i style="background:var(--ceyt-suave)"></i>Bandas entre P25 y P75</span><span><i style="background:var(--ceyt);border:1.5px solid var(--colsubsidio-azul)"></i>Banda mediana</span><span><i style="border:2px dashed var(--colsubsidio-azul)"></i>Banda modal</span><span>Escala ordinal en SMMLV</span></div>`;
  }

  // ---------- paneles ----------
  function kpi(l, val, opts) {
    opts = opts || {};
    const nd = val === 'ND';
    const din = typeof val === 'string' && /^\$\s?[\d.]+$/.test(val);
    if (din) val = val.replace(/^\$\s?/, '$\u00a0');
    return `<div class="kpi ${opts.prin ? 'prin' : ''}"><div class="l">${esc(l)}${opts.tip ? tip(opts.tip) : ''}</div><div class="v ${nd ? 'nd' : ''} ${din ? 'nw' : ''}">${esc(v(val))}</div>${opts.s ? `<div class="s">${esc(opts.s)}</div>` : ''}</div>`;
  }
  function panelGEIH(R) {
    const head = (titulo, tags, nivel) => `<div class="panel-h"><div class="src"><span class="nm">GEIH · ingresos observados de ocupados formales</span><span class="small muted">${esc(nivel || '')}</span></div><h3>${esc(titulo)}</h3><div class="tags">${tags || ''}</div></div>`;
    const pie = `<div class="panel-f">Fuente: GEIH (DANE) · Bogotá, 2025 completo y sep. 2026 · unidad: persona-mes ponderada con FEX_C18 · ingresos laborales en COP de junio 2026.</div>`;
    if (R.estado === 'panorama') return `<div class="panel geih">${head('Panorama por tipo de cargo', '<span class="tag">Hoja 02</span>', 'Sin perfil seleccionado')}<div class="panel-b">${tablaPanoramaGEIH()}</div>${pie}</div>`;
    if (R.estado === 'nohomol') {
      const z = R.razon;
      const cuerpo = z ? `<div class="sincuoc">
          <div class="aviso nd"><span class="ic">?</span><div><b>En la GEIH no existe «${esc(S.sel.label)}» como tal.</b> La GEIH no registra denominaciones ni títulos de cargo: solo clasifica a cada persona en un <b>grupo CUOC de 4 dígitos</b>, que reúne muchas denominaciones (por ejemplo, 2221 Profesionales de enfermería). Para consultar la GEIH es necesario conocer el grupo al que pertenece esta denominación, y ese vínculo es el «CUOC seguro». Esta ocupación no cuenta con dicho vínculo; por tanto, no es posible ubicarla con certeza en ningún grupo GEIH.</div></div>
          ${niveles(S.sel.kind === 'den' ? S.sel.label : null)}
          <div><h4 class="eyebrow">Motivo por el que no tiene CUOC seguro</h4><p><b>${esc(z.t)}.</b> ${esc(z.d)}</p></div>
          <div><h4 class="eyebrow">Información disponible en CEyT</h4><p>El resultado CEyT de esta ocupación está completo en el panel de la derecha. CEyT también se puede consultar por grupo CUOC: al buscar un código (por ejemplo, 2221) se muestran todas las vacantes que tienen ese CUOC seguro. Las vacantes de esta ocupación <b>no</b> entran en ningún grupo, precisamente porque no tienen CUOC seguro.</p></div>
          <div><h4 class="eyebrow">Consultar un grupo GEIH como referencia manual</h4><p class="small muted">Si se conoce el grupo al que pertenece el cargo, puede seleccionarse aquí. Quedará señalado como referencia elegida por el usuario, no como comparación validada.</p>
            <div class="q-wrap"><input id="refQ" type="text" autocomplete="off" placeholder="Nombre o código del grupo CUOC, p. ej. enfermería o 2221" aria-label="Buscar grupo GEIH de referencia"><ul class="sug" id="refSug" role="listbox" hidden></ul></div></div>
        </div>` : `<div class="estado-vacio"><b>Sin homologación CUOC segura</b><span>${esc(R.msg)}</span></div>`;
      return `<div class="panel geih">${head('GEIH no disponible para esta ocupación', '<span class="tag nd">Sin CUOC 4D seguro</span>' + (z ? `<span class="tag">Motivo ${esc(z.cod)}</span>` : ''))}<div class="panel-b">${cuerpo}</div>${pie}</div>`;
    }
    if (R.estado !== 'ok') {
      const t = { nohomol: 'Sin homologación CUOC segura / No comparable', nocomp: 'No comparable bajo el filtro seleccionado', sinobs: 'Sin observaciones GEIH', noaplica: 'No aplica a GEIH' }[R.estado];
      const tags = R.cuoc ? `<span class="tag">CUOC ${esc(R.cuoc)}</span><span class="tag">OTyE correlativa: ${esc(v(R.otye))}</span><span class="tag">${esc(R.estado01 || '')}</span>` : '';
      return `<div class="panel geih">${head(R.grupo ? R.cuoc + ' · ' + R.grupo : 'GEIH', tags)}<div class="panel-b"><div class="estado-vacio"><b>${esc(t)}</b><span>${esc(R.msg)}</span>${R.estado === 'nohomol' ? '<span class="small">La unión GEIH–CEyT se hace solo con el CUOC 4D DANE seguro. No se emparejan nombres ni textos parecidos. La información de CEyT puede consultarse en el panel contiguo.</span>' : ''}</div></div>${pie}</div>`;
    }
    const o = R.vista;
    const banner = R.manual ? `<div class="aviso info"><span class="ic">!</span><div><b>Referencia manual, no homologación validada.</b> Se seleccionó el grupo ${esc(R.cuoc)} para compararlo con «${esc(S.sel.label)}». El Excel no confirma que esa ocupación pertenezca a este grupo. <button class="btn link" type="button" id="refQuitar">Quitar referencia</button></div></div>` : '';
    const tags = (R.manual ? '<span class="tag al">Referencia manual</span>' : '') + (R.cuoc ? `<span class="tag">CUOC ${esc(R.cuoc)}</span><span class="tag">OTyE correlativa 4D: ${esc(v(R.otye))}</span><span class="tag ${/Mixto/i.test(R.estado01) ? 'al' : ''}">${esc(R.estado01)}</span>` : `<span class="tag">Grupos univocos</span>`) +
      `<span class="tag ${o.calS === 'OK' ? 'ok' : 'nd'}">Salario: ${esc(v(o.calS))}</span><span class="tag ${o.alS === 'OK' ? 'ok' : 'al'}">N salario ${o.alS === 'OK' ? '≥ 10' : '< 10'}</span>`;
    let h = banner + `<div class="kpis">` +
      kpi('P25', o.ndS ? 'ND' : o.p25, { tip: 'El 25 % de los ocupados formales del grupo gana menos que este valor.' }) +
      kpi('Mediana / P50', o.ndS ? 'ND' : o.p50, { prin: true, tip: 'La mitad gana menos y la mitad gana más. No es el salario exacto de un cargo.' }) +
      kpi('P75', o.ndS ? 'ND' : o.p75, { tip: 'El 75 % gana menos que este valor. No es un máximo.' }) +
      kpi('Promedio', o.ndS ? 'ND' : o.prom, { tip: 'Media ponderada. Sensible a ingresos muy altos.' }) + `</div>`;
    if (o.ndS) h += `<div class="aviso nd"><span class="ic">ND</span><div><b>Salario no disponible.</b> ${o.fexS === null || o.fexS === 0 ? 'No hay observaciones con ingreso válido para este corte.' : 'El FEX salarial (' + fmtN(o.fexS) + ') es menor de 100.'}</div></div>`;
    else if (o.alS !== 'OK') h += `<div class="aviso al"><span class="ic">!</span><div><b>Muestra pequeña: ${o.ns === 1 ? 'una sola observación' : fmtN(o.ns) + ' observaciones'} con salario.</b> El valor se publica porque el FEX (${fmtN(o.fexS)} persona-meses) supera 100, pero con menos de 10 registros muestrales ${o.ns === 1 ? 'el «percentil» es el ingreso de una sola persona y ' : ''}no es representativo. Debe utilizarse solo como referencia.</div></div>`;
    h += rangoGEIH(o);
    if (!o.ndS && o.pctSal) h += `<div class="bloque"><h4>Distribución salarial <span>% de ocupados con ingreso válido${o.matrizNota ? ' · matriz hoja 02' : ''}</span></h4>${barras(SAL5, o.pctSal, { den: 'ocupados con ingreso válido' })}</div>`;
    // educación
    h += `<div class="bloque"><h4>Educación (escala P3042) <span>cuantiles ordinales, no años de estudio</span></h4><div class="kpis tres">` +
      kpi('Moda', o.ndE ? 'ND' : o.edModa, { tip: 'Nivel educativo más frecuente.' }) + kpi('Mediana', o.ndE ? 'ND' : o.edMed) + kpi('P75', o.ndE ? 'ND' : o.edP75) + `</div></div>`;
    if (!o.ndE && o.alE !== 'OK' && o.alS === 'OK') h += `<div class="aviso al"><span class="ic">!</span><div>Educación con muestra pequeña: ${fmtN(o.ne)} observaciones (FEX ${fmtN(o.fexE)}).</div></div>`;
    if (o.ndE) h += `<div class="aviso nd"><span class="ic">ND</span><div>Educación no disponible: ${o.fexE ? 'FEX educativo menor de 100.' : 'sin observaciones.'}</div></div>`;
    if (!o.ndE && o.pctEdu) h += barras(EDU, o.pctEdu, { den: 'ocupados con dato educativo' });
    // N y calidad
    h += `<div class="bloque"><h4>Tamaño y calidad ${tip('N = registros muestrales. FEX = suma de factores de expansión persona-mes: no es número de personas ni tamaño de muestra.')}</h4><table class="mini"><tbody>
      <tr><td>N con salario</td><td class="r">${fmtN(o.ns)}</td><td>FEX salario</td><td class="r">${fmtN(o.fexS)}</td></tr>
      <tr><td>N educación</td><td class="r">${fmtN(o.ne)}</td><td>FEX educación</td><td class="r">${fmtN(o.fexE)}</td></tr>
      <tr><td>Calidad salario</td><td class="r">${esc(v(o.calS))}</td><td>Calidad educación</td><td class="r">${esc(v(o.calE))}</td></tr>
      <tr><td>Alerta N salario</td><td class="r ${o.alS === 'OK' ? 'b-ok' : 'b-al'}">${esc(o.alS)}</td><td>Alerta N educación</td><td class="r ${o.alE === 'OK' ? 'b-ok' : 'b-al'}">${esc(o.alE)}</td></tr>
      ${o.sectorModa ? `<tr><td>Macrosector más frecuente</td><td class="r" colspan="3">${esc(o.sectorModa)} <span class="muted small">(descriptor, no filtro)</span></td></tr>` : ''}
    </tbody></table></div>`;
    if (R.nota) h += `<div class="small muted">${esc(R.nota)}</div>`;
    return `<div class="panel geih">${head(R.titulo, tags, R.nivelTxt)}<div class="panel-b">${h}</div>${pie}</div>`;
  }

  function panelCEyT(R, ctx) {
    const head = (titulo, tags, nivel) => `<div class="panel-h"><div class="src"><span class="nm">CEyT · salarios ofertados en vacantes</span><span class="small muted">${esc(nivel || '')}</span></div><h3>${esc(titulo)}</h3><div class="tags">${tags || ''}</div></div>`;
    const pie = `<div class="panel-f">Fuente: CEyT · vacantes 2025 completo y ene.–oct. 2026 · unidad: vacante (puestos de trabajo aparte) · salario = banda SMMLV ofertada, no salario pagado.</div>`;
    if (R.estado === 'panorama') return `<div class="panel ceyt">${head('Panorama por tipo de cargo', '<span class="tag">OTyE según modelo multivariado</span>', 'Sin perfil seleccionado')}<div class="panel-b">${tablaPanoramaCEyT()}</div>${pie}</div>`;
    if (R.estado !== 'ok') return `<div class="panel ceyt">${head(S.sel ? S.sel.label : 'CEyT', '')}<div class="panel-b"><div class="estado-vacio"><b>${R.estado === 'vacio' ? (R.comp && R.comp.n ? 'Sin vacantes con estos filtros' : 'Sin vacantes CEyT') : 'No aplica a CEyT'}</b><span>${esc(R.msg)}</span>${R.comp && R.comp.n ? `<span class="small">Sin filtros, esta selección tiene ${fmtN(R.comp.n)} vacantes. OTyE (modelo multivariado): ${Object.entries(R.comp.otyeF).map(([k, x]) => k + ' ' + fmtN(x)).join(', ')} · macrosector ${Object.entries(R.comp.macro).map(([k, x]) => k + ' ' + fmtN(x)).join(', ')}.</span>` : ''}</div></div>${pie}</div>`;
    const a = R.a, c = R.comp, sel = S.sel;
    let tags = '';
    if (sel) {
      const cu = [...new Set(R.vs.map(x => x.cuoc).filter(Boolean))];
      tags += cu.length === 1 ? `<span class="tag">CUOC seguro ${esc(cu[0])}</span>` : cu.length ? `<span class="tag al">${cu.length} CUOC distintos</span>` : `<span class="tag nd">Sin CUOC 4D seguro</span>`;
    }
    if (R.alerta) {
      if (R.alerta.multi) tags += `<span class="tag ${R.alerta.conA ? 'al' : 'ok'}">${fmtN(R.alerta.conA)} de ${fmtN(R.alerta.total)} ocupaciones con alerta</span>`;
      else tags += `<span class="tag ${R.alerta.activa ? 'al' : 'ok'}">${R.alerta.activa ? 'Alerta: < 10 puestos' : '≥ 10 puestos en la ocupación'}</span>`;
    }
    let h = `<div class="kpis">` + kpi('Banda P25', a.p25 || 'Sin dato', { tip: 'Banda ofertada en la posición 25 % de las vacantes con salario. Es una banda, no un valor en pesos.' }) +
      kpi('Banda mediana', a.p50 || 'Sin dato', { prin: true }) + kpi('Banda P75', a.p75 || 'Sin dato') + kpi('Rango modal', a.modal || 'Sin dato', { tip: 'Banda salarial más frecuente.' }) + `</div>`;
    if (R.alerta && !R.alerta.multi && R.alerta.activa) h += `<div class="aviso al"><span class="ic">!</span><div><b>Alerta institucional: menos de 10 puestos.</b> La ocupación «${esc(R.alerta.nombre)}» suma ${fmtN(R.alerta.puestos)} puesto${R.alerta.puestos === 1 ? '' : 's'} de trabajo en 2025–2026 (todos los sectores y categorías). Los resultados se muestran completos, pero con poca base.</div></div>`;
    if (R.alerta && R.alerta.multi && R.alerta.conA) h += `<div class="aviso al"><span class="ic">!</span><div>${fmtN(R.alerta.conA)} de las ${fmtN(R.alerta.total)} ocupaciones que componen este resultado tienen menos de 10 puestos en total. Consulte el detalle a continuación.</div></div>`;
    if (R.subN && R.alerta && !R.alerta.multi && !R.alerta.activa && R.subN.puestos < 10) h += `<div class="aviso info"><span class="ic">i</span><div>Con los filtros activos este subconjunto tiene ${fmtN(R.subN.puestos)} puestos. La alerta institucional se evalúa sobre la ocupación completa (≥ 10 puestos), por eso no se activa.</div></div>`;
    h += `<div class="bloque"><h4>Bandas ofertadas <span>${fmtN(a.ns)} vacantes con salario</span></h4>${escalera(a)}</div>`;
    h += `<div class="kpis">` + kpi('N vacantes', fmtN(a.n), { s: `2025: ${fmtN(a.n2025)} · 2026: ${fmtN(a.n2026)}` }) + kpi('N puestos', fmtN(a.puestos), { tip: 'Puestos de trabajo que ofrecen las vacantes. Una vacante puede tener varios puestos.' }) +
      kpi('N con salario', fmtN(a.ns)) + kpi('N educación', fmtN(a.ne)) + `</div>`;
    h += `<div class="dos"><div class="bloque"><h4>Distribución por banda <span>% de vacantes con salario</span></h4>${barras(SAL, a.pctSal, { cls: 'ceyt', den: 'vacantes con salario', dest: a.p50 })}</div>` +
      `<div class="bloque"><h4>Educación requerida <span>modal: ${esc(v(a.eduModal))}</span></h4>${barras(EDU, a.pctEdu, { cls: 'ceyt', den: 'vacantes con dato educativo', dest: a.eduModal })}<div class="small muted" style="margin-top:6px">CEyT reporta educación modal y distribución; no calcula mediana ni P75 educativos.</div></div></div>`;
    // OTyE
    const otF = c.otyeF, otC = c.otyeC;
    const filasOT = [...new Set([...TIPOS, ...Object.keys(otF), ...Object.keys(otC)])];
    h += `<div class="bloque"><h4>Clasificación OTyE <span>número de vacantes según cada método de clasificación</span></h4><table class="mini"><thead><tr><th>Categoría</th><th class="r">Modelo multivariado ${tip('Clasificación asignada por el modelo multivariado. Es la que aplica el filtro de tipo de cargo en CEyT.')}</th><th class="r">Correlativa ocupacional</th></tr></thead><tbody>` +
      filasOT.filter(k => otF[k] || otC[k]).map(k => `<tr><td>${esc(k)}</td><td class="r">${fmtN(otF[k] || 0)}</td><td class="r">${fmtN(otC[k] || 0)}</td></tr>`).join('') + `</tbody></table></div>`;
    const macros = Object.entries(c.macro).sort((x, y) => y[1] - x[1]);
    h += `<div class="small muted">Macrosector de las vacantes: ${macros.map(([k, x]) => `${esc(k)} ${fmtN(x)}`).join(' · ')}${c.macro['Total'] ? ' («Total» es etiqueta literal de origen)' : ''}.</div>`;
    if (a.eq) h += `<div class="small muted">Equivalencia de referencia: 1 SMMLV ≈ ${fCOP(a.eq)} (COP jun. 2026, promedio de las vacantes con salario).${a.limInf ? ` La banda modal equivale a ${fCOP(a.limInf)} – ${fCOP(a.limSup)}.` : ''} Son referencias, no salarios ofrecidos exactos.</div>`;
    return `<div class="panel ceyt">${head(R.titulo, tags, R.nivelTxt)}<div class="panel-b">${h}</div>${pie}</div>`;
  }

  const ORDEN_SEC = ['Servicios', 'Comercio', 'Industria'];
  const ABR = { 'Operativo': 'Oper.', 'Táctico': 'Táct.', 'Estratégico': 'Estr.' };
  function matrizHTML(mat, sectores, color, ndTxt) {
    const secs = ORDEN_SEC.filter(x => sectores.includes(x)).concat(sectores.filter(x => !ORDEN_SEC.includes(x)));
    const cargos = TIPOS.filter(t => mat.cols.some(c => c.cargo === t));
    const cols = secs.flatMap(sx => cargos.filter(t => mat.cols.some(c => c.cargo === t && c.sector === sx)).map(t => [sx, t]));
    const nSec = sx => cols.filter(c => c[0] === sx).length;
    let h = `<div style="overflow-x:auto"><table class="mini heat"><thead><tr><th rowspan="2" class="rg">Rango salarial</th>` +
      secs.filter(nSec).map(sx => `<th class="sec" colspan="${nSec(sx)}">${esc(sx)}</th>`).join('') + `</tr><tr>` +
      cols.map((c, i) => `<th class="ot ${i > 0 && cols[i - 1][0] !== c[0] ? 'bl' : ''}" title="${esc(c[1])}">${esc(ABR[c[1]] || c[1])}</th>`).join('') + `</tr></thead><tbody>`;
    h += mat.filas.map(fl => `<tr><td class="rg">${esc(fl.banda)}</td>` + cols.map((c, i) => {
      const x = num(fl.val[c[1] + '|' + c[0]]);
      return `<td class="v ${i > 0 && cols[i - 1][0] !== c[0] ? 'bl' : ''}" style="background:color-mix(in srgb, ${color} ${x === null ? 0 : Math.round(x * 0.7)}%, transparent)${x !== null && x * 0.7 > 32 && /azul/.test(color) ? ';color:#fff' : ''}">${x === null ? ndTxt : x.toLocaleString('es-CO')}</td>`;
    }).join('') + `</tr>`).join('') + `</tbody></table></div>`;
    return h + `<div class="small muted" style="margin-top:4px">Oper. = Operativo · Táct. = Táctico · Estr. = Estratégico</div>`;
  }
  function tablaPanoramaGEIH() {
    const m = S.m, f = S.f;
    const filas = f.macro && MACRO_C.includes(f.macro) ? m.b02.sector.filter(r => r['Macrosector'] === f.macro) : m.b02.resumen;
    let h = `<div class="small muted">Busca un perfil para comparar un grupo CUOC. A continuación se presenta el resumen OTyE de la hoja 02${f.macro && MACRO_C.includes(f.macro) ? ' para ' + esc(f.macro) : ''}.</div>`;
    h += `<div style="overflow-x:auto"><table class="mini"><thead><tr><th>Cargo</th><th class="r">P25</th><th class="r">Mediana</th><th class="r">P75</th><th>Educación modal</th><th class="r">N salario</th></tr></thead><tbody>` +
      filas.map(r => `<tr><td><button class="btn link" type="button" data-otye="${esc(r['Cargo'])}">${esc(r['Cargo'])}</button></td><td class="r">${esc(r['P25 salario [consulta]'])}</td><td class="r"><b>${esc(r['Mediana salario [consulta]'])}</b></td><td class="r">${esc(r['P75 salario [consulta]'])}</td><td>${esc(r['Moda educacion [consulta]'])}</td><td class="r">${fmtN(num(r['N salario']))}</td></tr>`).join('') + `</tbody></table></div>`;
    if (m.b02.matriz) {
      const ms = f.macro && MACRO_C.includes(f.macro) ? [f.macro] : MACRO_C;
      h += `<div class="bloque"><h4>Distribución salarial por sector y tipo de cargo <span>% por columna · hoja 02</span></h4>${matrizHTML(m.b02.matriz, ms, 'var(--colsubsidio-azul)', 'ND')}</div>`;
    }
    h += `<div class="small muted">Los grupos CUOC mixtos o sin clasificación única no entran en este resumen; siguen visibles en «Explorar GEIH».</div>`;
    return h;
  }
  function tablaPanoramaCEyT() {
    const m = S.m, f = S.f;
    const vs = f.macro ? m.v05.filter(x => x.macro === f.macro) : m.v05;
    const filas = TIPOS.map(t => [t, aggCE(vs.filter(x => x.otyeF === t))]);
    let h = `<div class="small muted">${f.macro ? 'Vacantes con macrosector «' + esc(f.macro) + '», recalculado desde la hoja 05.' : 'Todas las vacantes. Coincide con el resumen general de la hoja 06.'}</div>`;
    h += `<div style="overflow-x:auto"><table class="mini"><thead><tr><th>Cargo</th><th>Banda P25</th><th>Mediana</th><th>Banda P75</th><th>Educ. modal</th><th class="r">Vacantes</th><th class="r">Puestos</th></tr></thead><tbody>` +
      filas.map(([t, a]) => `<tr><td><button class="btn link" type="button" data-otye="${esc(t)}">${esc(t)}</button></td><td>${esc(v(a.p25))}</td><td><b>${esc(v(a.p50))}</b></td><td>${esc(v(a.p75))}</td><td>${esc(v(a.eduModal))}</td><td class="r">${fmtN(a.n)}</td><td class="r">${fmtN(a.puestos)}</td></tr>`).join('') + `</tbody></table></div>`;
    const tot = aggCE(vs);
    h += `<div class="small muted">Total ${f.macro ? 'del filtro' : 'real'}: ${fmtN(tot.n)} vacantes y ${fmtN(tot.puestos)} puestos, calculado una sola vez sobre todas las categorías.</div>`;
    if (m.b06.matriz && !f.macro) {
      h += `<div class="bloque"><h4>Distribución por sector y tipo de cargo <span>% de vacantes con salario · hoja 06</span></h4>${matrizHTML(m.b06.matriz, MACRO_C, 'var(--colsubsidio-amarillo)', '—')}</div>`;
    }
    return h;
  }

  function renderInterpretar(RG, RC, ctx) {
    const pts = [
      'GEIH mide el <b>ingreso observado</b> de ocupados formales (encuesta). CEyT mide el <b>rango ofertado</b> en vacantes. No miden lo mismo; deben interpretarse como perspectivas complementarias.',
      'GEIH solo existe por <b>grupo CUOC de 4 dígitos</b>: no tiene denominaciones ni títulos de cargo. CEyT puede estar a nivel de <b>grupo</b>, <b>denominación</b> o <b>vacante</b>. Por eso, al comparar una denominación, GEIH muestra su grupo completo, que incluye otras denominaciones.',
      'Los cortes temporales son distintos: GEIH 2025 + solo sep. 2026; CEyT 2025 + ene.–oct. 2026.',
      'P25, mediana y P75 son puntos de la distribución, no mínimo, típico exacto ni máximo. En CEyT son bandas en SMMLV, no pesos.'
    ];
    if (RG.estado === 'nohomol') pts.unshift('<b>No hay comparación GEIH validada para esta selección</b>: ' + esc(RG.razon ? RG.razon.t : RG.msg) + '. Los datos CEyT sí se muestran completos.');
    if (RG.manual) pts.unshift('<b>GEIH es una referencia elegida manualmente</b>, no una homologación del Excel. Debe interpretarse con cautela.');
    if (RG.estado === 'nocomp') pts.unshift('<b>GEIH no es comparable con el filtro de tipo de cargo</b>: en GEIH la clasificación viene de la correlativa del CUOC 4D; en CEyT, del modelo multivariado aplicado a cada vacante.');
    $('#interpretar').innerHTML = `<h3>Cómo interpretar esta comparación</h3><ul>${pts.map(p => `<li>${p}</li>`).join('')}</ul>`;
  }

  // ---------- comparador ----------
  function renderComparador() {
    if (!S.m) return;
    renderChips();
    const ctx = contexto();
    renderMigas(ctx);
    const RG = resolverGEIH(ctx), RC = resolverCEyT(ctx);
    const f = S.f.fuente;
    const cont = $('#comparar');
    cont.className = 'comparar' + (f === 'ambas' ? '' : ' uno');
    cont.innerHTML = (f !== 'ceyt' ? panelGEIH(RG) : '') + (f !== 'geih' ? panelCEyT(RC, ctx) : '');
    cont.querySelectorAll('[data-otye]').forEach(b => b.onclick = () => { S.f.otye = b.dataset.otye; syncFiltros(); renderComparador(); });
    const rq = $('#refQ'), rs = $('#refSug');
    if (rq) {
      let items = [];
      rq.addEventListener('input', () => {
        const qn = norm(rq.value); if (!qn) { rs.hidden = true; return; }
        const toks = qn.split(' ');
        items = S.m.busc.filter(e => e.t === 'cuoc' && toks.every(t => e.n.includes(t))).slice(0, 8);
        rs.innerHTML = items.length ? items.map((e, i) => { const r = S.m.g01By.get(e.ref); return `<li class="it" data-i="${i}"><span class="t">${esc(e.label)}</span><span class="k">${esc(e.code)}</span><span class="m">OTyE ${esc(v(r['OTyE correlativa 4D']))} · ${fmtN(num(r['N con salario']) || 0)} obs. con salario</span></li>`; }).join('') : '<li class="vacio">Sin grupos con ese nombre o código.</li>';
        rs.hidden = false;
      });
      rs.addEventListener('mousedown', e => { const li = e.target.closest('.it'); if (li) { e.preventDefault(); S.refManual = items[+li.dataset.i].ref; renderComparador(); } });
      rq.addEventListener('keydown', e => { if (e.key === 'Enter' && items[0]) { S.refManual = items[0].ref; renderComparador(); } });
    }
    const rx = $('#refQuitar'); if (rx) rx.onclick = () => { S.refManual = null; renderComparador(); };
    renderInterpretar(RG, RC, ctx);
    renderDetalle(ctx, RC);
  }

  // ---------- detalle / drill-down ----------
  function pasaCalidad(alertaTxt, cuoc) {
    const c = S.f.cal;
    if (c === 'todas') return true;
    if (c === 'sinhom') return !cuoc;
    const al = isAlerta(alertaTxt);
    return c === 'con' ? al : !al;
  }
  const COLS_VAC = [
    { k: 'id', l: 'ID vacante' }, { k: 'titulo', l: 'Título publicado', w: true }, { k: 'den', l: 'Denominación CUOC', w: true }, { k: 'cuoc', l: 'CUOC seguro', f: x => x || 'Sin CUOC seguro' },
    { k: 'anio', l: 'Año', f: x => x === null || x === undefined ? '—' : String(x), sortKey: r => r.anio || 0 }, { k: 'mes', l: 'Mes', n: true }, { k: 'otyeC', l: 'OTyE correlativa ocupacional' }, { k: 'otyeF', l: 'OTyE modelo multivariado' }, { k: 'macro', l: 'Macrosector' },
    { k: 'sal', l: 'Banda salarial', f: x => x || 'Sin dato', sortKey: r => SAL.indexOf(r.sal) }, { k: 'edu', l: 'Educación', f: x => x || 'Sin dato', sortKey: r => EDU.indexOf(r.edu) },
    { k: 'empresa', l: 'Empresa', w: true }, { k: 'puestos', l: 'Puestos', n: true }, { k: 'puestosOcup', l: 'Puestos ocupación', n: true }, { k: 'alerta', l: 'Alerta <10 puestos', alerta: true }
  ];
  const COLS_04 = [
    { k: 'Denominacion CUOC', l: 'Denominación', w: true }, { k: 'CUOC 4D DANE seguro', l: 'CUOC seguro', f: x => x || 'Sin CUOC seguro' },
    { k: 'OTyE correlativa (Categoria 2)', l: 'OTyE correlativa ocupacional' }, { k: 'OTyE final algoritmo', l: 'OTyE modelo multivariado' }, { k: 'Macrosector', l: 'Macrosector' },
    { k: 'N vacantes 2025+2026', l: 'Vacantes', n: true }, { k: 'N puestos de trabajo (grupo OTyE-macrosector)', l: 'Puestos grupo', n: true },
    { k: 'P25 salarial (banda SMMLV)', l: 'Banda P25', sortKey: r => SAL.indexOf(r['P25 salarial (banda SMMLV)']) }, { k: 'Mediana salarial (banda SMMLV)', l: 'Banda mediana', sortKey: r => SAL.indexOf(r['Mediana salarial (banda SMMLV)']) },
    { k: 'P75 salarial (banda SMMLV)', l: 'Banda P75', sortKey: r => SAL.indexOf(r['P75 salarial (banda SMMLV)']) }, { k: 'Educacion modal', l: 'Educ. modal' },
    { k: 'N puestos misma denominacion (todos sectores/cargos)', l: 'Puestos denominación', n: true }, { k: 'Alerta <10 puestos denominacion', l: 'Alerta', alerta: true }
  ];
  const COLS_07 = [
    { k: 'Ocupacion / nombre publicado', l: 'Ocupación / nombre publicado', w: true }, { k: 'Origen de identificacion', l: 'Origen' }, { k: 'CUOC 4D DANE seguro', l: 'CUOC seguro', f: x => x || 'Sin CUOC seguro' },
    { k: 'OTyE correlativa (Categoria 2)', l: 'OTyE correlativa ocupacional' }, { k: 'OTyE modal algoritmo', l: 'OTyE modal (modelo multivariado)' }, { k: 'Macrosector mas frecuente', l: 'Macrosector más frecuente' },
    { k: 'N vacantes total', l: 'Vacantes', n: true }, { k: 'N puestos de trabajo total', l: 'Puestos', n: true },
    { k: 'P25 salarial (banda SMMLV)', l: 'Banda P25', sortKey: r => SAL.indexOf(r['P25 salarial (banda SMMLV)']) }, { k: 'Mediana salarial (banda SMMLV)', l: 'Banda mediana', sortKey: r => SAL.indexOf(r['Mediana salarial (banda SMMLV)']) },
    { k: 'P75 salarial (banda SMMLV)', l: 'Banda P75', sortKey: r => SAL.indexOf(r['P75 salarial (banda SMMLV)']) }, { k: 'Educacion modal', l: 'Educ. modal' }, { k: 'Alerta <10 puestos ocupacion', l: 'Alerta', alerta: true }
  ];
  const COLS_03 = [
    { k: 'Macrosector GEIH real', l: 'Macrosector' }, { k: 'N con salario', l: 'N salario', n: true }, { k: 'FEX salario (suma persona-meses)', l: 'FEX salario', n: true },
    { k: 'P25 salario [consulta]', l: 'P25', m: true }, { k: 'Mediana salario [consulta]', l: 'Mediana', m: true }, { k: 'P75 salario [consulta]', l: 'P75', m: true }, { k: 'Promedio salario [consulta]', l: 'Promedio', m: true },
    { k: 'Moda educacion [consulta]', l: 'Educ. moda' }, { k: 'Alerta N muestral salario', l: 'Alerta N', alerta: true, alertaFn: x => x && x !== 'OK' }, { k: 'Calidad salario (FEX)', l: 'Calidad salario' }
  ];

  function renderDetalle(ctx, RC) {
    const d = $('#detalle');
    if (!S.sel) { d.innerHTML = ''; return; }
    const m = S.m, f = S.f;
    const vs = filtrarCE(ctx.base).filter(x => pasaCalidad(x.alerta, x.cuoc));
    let r04 = [];
    if (S.sel.kind === 'cuoc') r04 = m.c04.filter(r => r._cuoc === S.sel.ref);
    else if (S.sel.kind === 'den') r04 = m.c04ByKey.get(S.sel.ref) || [];
    else if (S.sel.kind === 'vac') { const ks = new Set(ctx.base.filter(x => x.denN).map(x => 'DEN:' + x.denN)); r04 = [...ks].flatMap(k => m.c04ByKey.get(k) || []); }
    r04 = r04.filter(r => (!f.otye || r['OTyE final algoritmo'] === f.otye) && (!f.macro || r['Macrosector'] === f.macro) && pasaCalidad(r['Alerta <10 puestos denominacion'], r._cuoc));
    let r07 = [];
    if (S.sel.kind === 'cuoc') r07 = m.c07ByCuoc.get(S.sel.ref) || [];
    else if (S.sel.kind === 'vac') r07 = (ctx.keys || []).map(k => m.c07ByKey.get(k)).filter(Boolean);
    r07 = r07.filter(r => pasaCalidad(r['Alerta <10 puestos ocupacion'], r._cuoc));
    const r03 = ctx.cuoc ? (m.g03By.get(ctx.cuoc) || []) : [];
    const tabs = [];
    tabs.push(['vac', `Vacantes que conforman este resultado (${fmtN(vs.length)})`]);
    if (S.sel.kind !== 'tit07') tabs.push(['combos', `Denominación × OTyE × sector (${fmtN(r04.length)})`]);
    if (r07.length) tabs.push(['ocup', `Ocupaciones CEyT (${fmtN(r07.length)})`]);
    if (r03.length) tabs.push(['g03', `GEIH por macrosector (${fmtN(r03.length)})`]);
    if (!tabs.find(t => t[0] === S.det)) S.det = tabs[0][0];
    d.innerHTML = `<h2 style="margin-bottom:8px">Detalle de la consulta</h2><div class="subtabs" role="tablist">${tabs.map(([k, t]) => `<button class="subtab" role="tab" type="button" data-k="${k}" aria-selected="${k === S.det}">${esc(t)}</button>`).join('')}</div><div id="detTabla"></div>`;
    d.querySelectorAll('.subtab').forEach(b => b.onclick = () => { S.det = b.dataset.k; renderDetalle(ctx, RC); });
    const cont = $('#detTabla');
    if (S.det === 'vac') {
      new Tabla(cont, { cols: COLS_VAC, rows: vs, csv: 'vacantes_consulta', buscar: ['id', 'titulo', 'den', 'empresa'],
        nota: 'Hoja 05 · cada fila es una vacante distinta (ID). Aplica la selección y los filtros de OTyE, macrosector y calidad.' });
    } else if (S.det === 'combos') {
      new Tabla(cont, { cols: COLS_04, rows: r04, csv: 'denominacion_otye_sector', buscar: ['Denominacion CUOC'],
        nota: 'Hoja 04 · una denominación puede repetirse en varias categorías y sectores. Haga clic en una fila para ver sus vacantes.',
        onRow: r => { S.f.otye = r['OTyE final algoritmo']; S.f.macro = r['Macrosector']; syncFiltros(); if (S.sel.kind === 'cuoc' && r._key !== 'SINDEN') { S.sel = { kind: 'den', ref: r._key, label: r['Denominacion CUOC'] }; q.value = S.sel.label; } S.det = 'vac'; renderComparador(); } });
    } else if (S.det === 'ocup') {
      new Tabla(cont, { cols: COLS_07, rows: r07, csv: 'ocupaciones_ceyt', buscar: ['Ocupacion / nombre publicado'],
        nota: 'Hoja 07 · total por ocupación (todos los sectores y categorías). Haga clic para comparar esa ocupación.',
        onRow: r => seleccionar({ kind: /^DEN:/.test(r._key) ? 'den' : 'tit07', ref: r._key, label: r['Ocupacion / nombre publicado'] }) });
    } else if (S.det === 'g03') {
      new Tabla(cont, { cols: COLS_03, rows: r03, csv: 'geih_cuoc_macrosector', buscar: ['Macrosector GEIH real'],
        nota: 'Hoja 03 · CUOC 4D × macrosector GEIH real. No se suma con la hoja 01. Haga clic para filtrar el comparador por ese macrosector.',
        onRow: r => { S.f.macro = r['Macrosector GEIH real']; syncFiltros(); renderComparador(); } });
    }
  }

  // ---------- tabla genérica ----------
  function Tabla(cont, o) {
    this.o = o; this.cont = cont; this.q = ''; this.sort = null; this.dir = 1; this.page = 0; this.ps = o.ps || 25;
    this.rows = o.rows; this.render();
  }
  Tabla.prototype.valor = function (r, c) { return r[c.k]; };
  Tabla.prototype.filtrados = function () {
    let rs = this.rows;
    if (this.q) {
      const qn = norm(this.q) || ''; const toks = qn.split(' ');
      const keys = this.o.buscar || this.o.cols.map(c => c.k);
      rs = rs.filter(r => { if (r._sb === undefined) r._sb = norm(keys.map(k => r[k] || '').join(' ')) || ''; return toks.every(t => r._sb.includes(t)); });
    }
    if (this.sort) {
      const c = this.sort, d = this.dir;
      const key = c.sortKey || (c.n ? (r => { const x = typeof r[c.k] === 'number' ? r[c.k] : num(r[c.k]); return x === null ? -Infinity : x; }) : (r => (r[c.k] || '').toString()));
      rs = rs.slice().sort((a, b) => { const x = key(a), y = key(b); return (typeof x === 'number' ? x - y : x.localeCompare(y, 'es')) * d; });
    }
    return rs;
  };
  Tabla.prototype.render = function () {
    const o = this.o, rs = this.filtrados(), np = Math.max(1, Math.ceil(rs.length / this.ps));
    if (this.page >= np) this.page = np - 1;
    const ini = this.page * this.ps, pag = rs.slice(ini, ini + this.ps);
    const celda = (r, c) => {
      let x = this.valor(r, c);
      if (c.f) x = c.f(x, r);
      if (c.n) { const n = typeof x === 'number' ? x : num(x); return `<td class="r">${n === null ? '—' : fmtN(n)}</td>`; }
      if (c.alerta) { const al = c.alertaFn ? c.alertaFn(x) : isAlerta(x); return `<td class="${al ? 'b-al' : (x && /^Sin/.test(x) ? 'b-nd' : 'b-ok')}">${esc(v(x))}</td>`; }
      if (x === 'ND') return `<td class="b-nd ${c.m ? 'm' : ''}">ND</td>`;
      if (typeof x === 'string' && /^\$\s?[\d.]+$/.test(x)) return `<td class="m">${esc(x.replace(/^\$\s?/, '$\u00a0'))}</td>`;
      return `<td class="${c.w ? 'w' : ''}">${esc(v(x))}</td>`;
    };
    this.cont.innerHTML = `<div class="tbl-card"><div class="tbl-tools"><input type="search" placeholder="Buscar en esta tabla…" aria-label="Buscar en la tabla" value="${esc(this.q)}">${o.extra || ''}<button class="btn" type="button" data-csv>Exportar CSV (${fmtN(rs.length)} filas)</button></div>` +
      (o.nota ? `<div class="small muted" style="padding:8px 12px 0">${esc(o.nota)}</div>` : '') +
      `<div class="tbl-scroll"><table class="dt"><thead><tr>${o.cols.map((c, i) => `<th class="${c.n ? 'r' : ''} ${c.m ? 'm' : ''}" data-i="${i}" tabindex="0" ${this.sort === c ? `aria-sort="${this.dir > 0 ? 'ascending' : 'descending'}"` : ''}>${esc(c.l)}</th>`).join('')}</tr></thead><tbody>` +
      (pag.length ? pag.map((r, i) => `<tr class="${o.onRow ? 'clic' : ''} ${o.selFn && o.selFn(r) ? 'sel' : ''}" data-i="${ini + i}" ${o.onRow ? 'tabindex="0"' : ''}>${o.cols.map(c => celda(r, c)).join('')}</tr>`).join('') : `<tr><td colspan="${o.cols.length}" class="muted" style="padding:18px">Sin filas para estos filtros.</td></tr>`) +
      `</tbody></table></div><div class="tbl-pie"><span>${rs.length ? fmtN(ini + 1) + '–' + fmtN(ini + pag.length) + ' de ' + fmtN(rs.length) : '0 filas'}</span><span class="pager"><button type="button" data-p="-1" ${this.page === 0 ? 'disabled' : ''}>Anterior</button><span>Página ${fmtN(this.page + 1)} de ${fmtN(np)}</span><button type="button" data-p="1" ${this.page >= np - 1 ? 'disabled' : ''}>Siguiente</button></span></div></div>`;
    const inp = this.cont.querySelector('input[type=search]');
    let t; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { this.q = inp.value; this.page = 0; const pos = inp.selectionStart; this.render(); const ni = this.cont.querySelector('input[type=search]'); ni.focus(); ni.setSelectionRange(pos, pos); }, 200); });
    this.cont.querySelectorAll('th').forEach(th => { const fn = () => { const c = o.cols[+th.dataset.i]; if (this.sort === c) this.dir = -this.dir; else { this.sort = c; this.dir = c.n ? -1 : 1; } this.render(); }; th.onclick = fn; th.onkeydown = e => { if (e.key === 'Enter') fn(); }; });
    this.cont.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { this.page += +b.dataset.p; this.render(); });
    this.cont.querySelector('[data-csv]').onclick = () => exportarCSV(o.csv, o.cols, rs);
    if (o.onRow) this.cont.querySelectorAll('tbody tr.clic').forEach(tr => { const fn = () => o.onRow(rs[+tr.dataset.i]); tr.onclick = fn; tr.onkeydown = e => { if (e.key === 'Enter') fn(); }; });
    if (o.after) o.after(this.cont);
  };

  let downloads = null;
  if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { downloads = d; }).catch(() => {});
  async function exportarCSV(nombre, cols, rows) {
    const q = s => { const x = s === null || s === undefined ? '' : String(s); return /[";\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
    const lineas = [cols.map(c => q(c.l)).join(';')].concat(rows.map(r => cols.map(c => { const x = r[c.k]; return q(typeof x === 'number' ? String(x) : x); }).join(';')));
    const csv = '﻿' + lineas.join('\r\n');
    const fn = `${nombre}_${new Date().toISOString().slice(0, 10)}.csv`;
    if (downloads) {
      try { await downloads.save({ filename: fn, data: new Blob([csv], { type: 'text/csv' }) }); toast('CSV guardado: ' + fn); return; }
      catch (e) { if (e && e.code === 'declined') { toast('Descarga cancelada.'); return; } }
    }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = fn; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast('CSV descargado: ' + fn); return; } catch (e) {}
    try { await navigator.clipboard.writeText(csv); toast('No fue posible descargar el archivo; el CSV (' + fmtN(rows.length) + ' filas) se copió al portapapeles.'); }
    catch (e) { toast('Este visor no permite descargar ni copiar el CSV.'); }
  }

  // ---------- Explorar GEIH ----------
  const GEIHX = { f: { otye: '', estado: '', cal: '' }, cuoc: null, t: null, reset() { this.f = { otye: '', estado: '', cal: '' }; this.cuoc = null; this.t = null; } };
  const COLS_01 = [
    { k: '_cuoc', l: 'CUOC 4D' }, { k: 'Grupo ocupacional', l: 'Grupo ocupacional', w: true }, { k: 'OTyE correlativa 4D', l: 'OTyE correlativa' }, { k: 'Estado OTyE grupo', l: 'Estado OTyE' },
    { k: 'N con salario', l: 'N salario', n: true }, { k: 'FEX salario (suma persona-meses)', l: 'FEX salario', n: true },
    { k: 'P25 salario [consulta]', l: 'P25', m: true, sortKey: r => num(r['P25 salario COP jun2026']) ?? -1 }, { k: 'Mediana salario [consulta]', l: 'Mediana', m: true, sortKey: r => num(r['Mediana salario COP jun2026']) ?? -1 },
    { k: 'P75 salario [consulta]', l: 'P75', m: true, sortKey: r => num(r['P75 salario COP jun2026']) ?? -1 }, { k: 'Moda educacion [consulta]', l: 'Educ. moda' },
    { k: 'Alerta N muestral salario', l: 'Alerta N salario', alerta: true, alertaFn: x => x && x !== 'OK' }, { k: 'Calidad salario (FEX)', l: 'Calidad salario' }
  ];
  function renderGEIHX() {
    const m = S.m, el = $('#v-geih');
    const opts = (arr, sel) => arr.map(x => `<option ${x === sel ? 'selected' : ''}>${esc(x)}</option>`).join('');
    const ots = [...new Set(m.g01.map(r => r['OTyE correlativa 4D']).filter(Boolean))];
    el.innerHTML = introTab('geih') + `<div class="seccion" style="margin-top:0"><h2>Explorar GEIH</h2><p class="muted">Hoja 01: un registro por grupo CUOC 4D (total de todos los sectores). Haga clic en un grupo para ver su desglose por macrosector (hoja 03) y compararlo con CEyT. Los grupos mixtos permanecen visibles y señalados.</p>
      <div class="filtros" style="grid-template-columns:repeat(3,minmax(0,1fr));margin:0 0 12px">
        <div class="fld"><label for="gxO">OTyE correlativa</label><select id="gxO"><option value="">Todas</option>${opts(ots, GEIHX.f.otye)}</select></div>
        <div class="fld"><label for="gxE">Estado OTyE</label><select id="gxE"><option value="">Todos</option>${opts(['Univoco', 'Mixto / no univoco'], GEIHX.f.estado)}</select></div>
        <div class="fld"><label for="gxC">Calidad</label><select id="gxC"><option value="">Todas</option><option value="ok" ${GEIHX.f.cal === 'ok' ? 'selected' : ''}>Sin alertas (N ≥ 10)</option><option value="al" ${GEIHX.f.cal === 'al' ? 'selected' : ''}>Con alerta N &lt; 10</option><option value="nd" ${GEIHX.f.cal === 'nd' ? 'selected' : ''}>ND</option></select></div>
      </div><div id="gxT"></div><div id="gxD"></div></div>
      <div class="seccion"><h2>Resumen OTyE · hoja 02</h2><p class="muted">Tres tipos de cargo con grupos CUOC univocos. «N» es el número de registros muestrales; «FEX» suma factores de expansión persona-mes.</p><div id="gx02"></div></div>`;
    ['gxO', 'gxE', 'gxC'].forEach((id, i) => $('#' + id).onchange = e => { GEIHX.f[['otye', 'estado', 'cal'][i]] = e.target.value; tabla01(); });
    tabla01(); detalleGX();
    const b = m.b02;
    const colsR = (b.headResumen || []).filter(h => !/COP jun2026$|Nivel medio|Indice/.test(h) || /\[consulta\]/.test(h)).map(h => ({ k: h, l: h, n: /^N |^FEX/.test(h), m: /salario \[consulta\]/.test(h) }));
    new Tabla($('#gx02'), { cols: colsR, rows: b.resumen.concat(b.sector.map(r => Object.assign({}, r, { Cargo: r['Cargo'] + ' · ' + r['Macrosector'] }))), csv: 'geih_resumen_otye', ps: 15 });
  }
  function tabla01() {
    const f = GEIHX.f;
    const rows = S.m.g01.filter(r => (!f.otye || r['OTyE correlativa 4D'] === f.otye) && (!f.estado || r['Estado OTyE grupo'] === f.estado) &&
      (!f.cal || (f.cal === 'nd' ? r['P25 salario [consulta]'] === 'ND' : f.cal === 'al' ? (r['Alerta N muestral salario'] !== 'OK' && r['P25 salario [consulta]'] !== 'ND') : r['Alerta N muestral salario'] === 'OK')));
    GEIHX.t = new Tabla($('#gxT'), { cols: COLS_01, rows, csv: 'geih_cuoc4d', buscar: ['_cuoc', 'Grupo ocupacional'], selFn: r => r._cuoc === GEIHX.cuoc,
      onRow: r => { GEIHX.cuoc = r._cuoc; GEIHX.t.render(); detalleGX(); $('#gxD').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } });
  }
  function detalleGX() {
    const el = $('#gxD'); if (!GEIHX.cuoc) { el.innerHTML = ''; return; }
    const g = S.m.g01By.get(GEIHX.cuoc);
    el.innerHTML = `<div style="margin-top:14px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3>${esc(GEIHX.cuoc)} · ${esc(g['Grupo ocupacional'])} <span class="muted small">por macrosector (hoja 03)</span></h3><button class="btn prim" type="button" id="gxComp">Comparar con CEyT</button></div><div id="gxD3" style="margin-top:8px"></div>`;
    new Tabla($('#gxD3'), { cols: COLS_03, rows: S.m.g03By.get(GEIHX.cuoc) || [], csv: 'geih_' + GEIHX.cuoc + '_macrosector', ps: 10 });
    $('#gxComp').onclick = () => seleccionar({ kind: 'cuoc', ref: GEIHX.cuoc, label: g['Grupo ocupacional'] }, { limpiarFiltros: true });
  }

  // ---------- Explorar CEyT ----------
  const CEYTX = { sub: '07', f: { otye: '', macro: '', cal: '' }, key: null, keyLbl: null, otyeKey: null, macroKey: null,
    reset() { this.sub = '07'; this.f = { otye: '', macro: '', cal: '' }; this.key = null; this.keyLbl = null; } };
  function renderCEYTX() {
    const el = $('#v-ceyt'), X = CEYTX, m = S.m;
    const subs = [['07', 'Total por ocupación · 07'], ['04', 'Denominación × OTyE × macrosector · 04'], ['05', 'Vacantes individuales · 05'], ['06', 'Resumen OTyE · 06']];
    el.innerHTML = introTab('ceyt') + `<div class="seccion" style="margin-top:0"><h2>Explorar CEyT</h2><p class="muted">Permite navegar desde la ocupación total (07) a sus combinaciones de tipo de cargo y sector (04) y a las vacantes que las forman (05). Haga clic en una fila para descender un nivel.</p>
      <div class="subtabs" role="tablist">${subs.map(([k, t]) => `<button class="subtab" role="tab" type="button" data-k="${k}" aria-selected="${k === X.sub}">${esc(t)}</button>`).join('')}</div>
      <div id="cxF"></div><div id="cxT"></div></div>`;
    el.querySelectorAll('.subtab').forEach(b => b.onclick = () => { X.sub = b.dataset.k; renderCEYTX(); });
    if (X.sub === '06') { cx06(); return; }
    const ms = m.cov.macros05;
    $('#cxF').innerHTML = `<div class="filtros" style="grid-template-columns:repeat(3,minmax(0,1fr));margin:0 0 10px">` +
      (X.sub !== '07' ? `<div class="fld"><label for="cxO">OTyE según modelo multivariado</label><select id="cxO"><option value="">Todas</option>${TIPOS.map(t => `<option ${t === X.f.otye ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="fld"><label for="cxM">Macrosector</label><select id="cxM"><option value="">Todos los macrosectores</option>${ms.map(t => `<option value="${esc(t)}" ${t === X.f.macro ? 'selected' : ''}>${t === 'Total' ? 'Total (etiqueta de origen)' : esc(t)}</option>`).join('')}</select></div>` : '') +
      `<div class="fld"><label for="cxC">Calidad</label><select id="cxC"><option value="">Todas</option><option value="sin" ${X.f.cal === 'sin' ? 'selected' : ''}>Sin alertas</option><option value="con" ${X.f.cal === 'con' ? 'selected' : ''}>Con alerta &lt; 10 puestos</option><option value="sinhom" ${X.f.cal === 'sinhom' ? 'selected' : ''}>Sin homologación CUOC</option></select></div></div>` +
      (X.key ? `<div class="chips" style="margin:0 0 10px"><span class="chip">Ocupación: ${esc(X.keyLbl)}<button type="button" id="cxK" aria-label="Quitar">×</button></span></div>` : '');
    const o = $('#cxO'), mm = $('#cxM');
    o && (o.onchange = e => { X.f.otye = e.target.value; renderCEYTX(); });
    mm && (mm.onchange = e => { X.f.macro = e.target.value; renderCEYTX(); });
    $('#cxC').onchange = e => { X.f.cal = e.target.value; renderCEYTX(); };
    $('#cxK') && ($('#cxK').onclick = () => { X.key = null; X.keyLbl = null; renderCEYTX(); });
    const cal = (al, cu) => !X.f.cal || (X.f.cal === 'sinhom' ? !cu : X.f.cal === 'con' ? isAlerta(al) : !isAlerta(al));
    if (X.sub === '07') {
      const rows = m.c07.filter(r => cal(r['Alerta <10 puestos ocupacion'], r._cuoc));
      new Tabla($('#cxT'), { cols: COLS_07, rows, csv: 'ceyt_ocupacion_total', buscar: ['Ocupacion / nombre publicado', 'CUOC 4D DANE seguro'],
        nota: 'Haga clic en una ocupación para ver sus combinaciones (04). Las ocupaciones por título no tienen denominación CUOC: remiten directamente a sus vacantes.',
        onRow: r => { X.key = r._key; X.keyLbl = r['Ocupacion / nombre publicado']; X.sub = /^DEN:/.test(r._key) ? '04' : '05'; renderCEYTX(); } });
    } else if (X.sub === '04') {
      const rows = (X.key ? (m.c04ByKey.get(X.key) || []) : m.c04).filter(r => (!X.f.otye || r['OTyE final algoritmo'] === X.f.otye) && (!X.f.macro || r['Macrosector'] === X.f.macro) && cal(r['Alerta <10 puestos denominacion'], r._cuoc));
      new Tabla($('#cxT'), { cols: COLS_04, rows, csv: 'ceyt_denominacion', buscar: ['Denominacion CUOC', 'CUOC 4D DANE seguro'],
        nota: 'Cada fila es denominación × OTyE (modelo multivariado) × macrosector. Una denominación se repite en varias filas por diseño. Haga clic para ver sus vacantes (05).',
        extra: X.key ? `<button class="btn prim" type="button" id="cxCmp">Comparar con GEIH</button>` : '',
        onRow: r => { if (r._key === 'SINDEN') { X.key = null; X.keyLbl = null; } else { X.key = r._key; X.keyLbl = r['Denominacion CUOC']; } X.f.otye = r['OTyE final algoritmo']; X.f.macro = r['Macrosector']; X.sub = '05'; if (r._key === 'SINDEN') X.sinden = true; renderCEYTX(); } });
    } else if (X.sub === '05') {
      let base = X.key ? (m.v05ByKey.get(X.key) || []) : (X.sinden ? m.v05.filter(v => !v.denN) : m.v05);
      const rows = base.filter(r => (!X.f.otye || r.otyeF === X.f.otye) && (!X.f.macro || r.macro === X.f.macro) && cal(r.alerta, r.cuoc));
      new Tabla($('#cxT'), { cols: COLS_VAC, rows, csv: 'ceyt_vacantes', buscar: ['id', 'titulo', 'den', 'cuoc', 'empresa'],
        nota: `Hoja 05 · ${X.sinden ? 'vacantes sin denominación CUOC · ' : ''}paginado de a 25 de ${fmtN(rows.length)} vacantes.`,
        extra: X.key ? `<button class="btn prim" type="button" id="cxCmp">Comparar con GEIH</button>` : '' });
      X.sinden = false;
    }
    const cmp = $('#cxCmp');
    if (cmp && X.key) cmp.onclick = () => { S.f.otye = X.sub === '07' ? '' : X.f.otye; S.f.macro = X.sub === '07' ? '' : X.f.macro; syncFiltros(); seleccionar({ kind: /^DEN:/.test(X.key) ? 'den' : 'tit07', ref: X.key, label: X.keyLbl }); };
  }
  function cx06() {
    const b = S.m.b06; const el = $('#cxT'); $('#cxF').innerHTML = '';
    let h = `<div class="tbl-card" style="padding:14px 16px"><h3 style="margin-bottom:6px">Resumen general por tipo de cargo</h3><div style="overflow-x:auto"><table class="mini"><thead><tr>${b.headResumen.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>` +
      b.resumen.map(r => `<tr>${b.headResumen.map(x => `<td class="${/^N |SMMLV$/.test(x) && !/banda/.test(x) ? 'r' : ''}">${esc(/^N /.test(x) ? fmtN(num(r[x])) : v(r[x]))}</td>`).join('')}</tr>`).join('') + `</tbody></table></div>`;
    if (b.matriz) h += `<h3 style="margin:16px 0 6px">Distribución por bandas: sector × tipo de cargo</h3>${matrizHTML(b.matriz, [...new Set(b.matriz.cols.map(c => c.sector))], 'var(--colsubsidio-amarillo)', '—')}`;
      b.matriz.filas.map(fl => `<tr><td>${esc(fl.banda)}</td>${b.matriz.cols.map(c => { const x = num(fl.val[c.cargo + '|' + c.sector]); return `<td class="v" style="background:color-mix(in srgb, var(--ceyt) ${x === null ? 0 : Math.round(x * 0.6)}%, transparent)">${x === null ? '—' : x.toLocaleString('es-CO')}</td>`; }).join('')}</tr>`).join('') + `</tbody></table></div>`;
    h += `<div class="small muted" style="margin-top:10px">${b.notas.map(esc).join('<br>')}</div></div>`;
    el.innerHTML = h;
  }

  // ---------- Top 10 salarial ----------
  const EDU_BAJA = /^(Hasta básica|Media|Básica|Ninguno|Preescolar)/i;
  function renderTop() {
    const el = $('#v-top'), t = S.m.top || {};
    const sinHoja = h => `<div class="aviso al"><span class="ic">!</span><div>El archivo cargado no incluye la hoja <b>${h}</b>, por lo que este ranking no está disponible.</div></div>`;
    let h = introTab('top');
    // CEyT
    h += `<div class="seccion" style="margin-top:0"><h2>Top 10 de vacantes con mayor nivel salarial · CEyT</h2>`;
    if (t.ceyt) {
      const banda = t.ceyt[0] ? t.ceyt[0]['Salario (banda SMMLV)'] : null;
      const nBanda = banda ? S.m.v05.filter(x => x.sal === banda).length : 0;
      const todas = banda && t.ceyt.every(r => r['Salario (banda SMMLV)'] === banda);
      h += `<p class="muted">Salario ofertado como banda en SMMLV. El límite inferior en pesos es referencial (SMMLV del año de la vacante llevado a junio de 2026).</p>`;
      if (todas) h += `<div class="aviso nd"><span class="ic">i</span><div><b>Las 10 vacantes están empatadas en la banda «${esc(banda)}».</b> En el archivo hay ${fmtN(nBanda)} vacantes en esa banda; el orden entre ellas no implica una diferencia de salario, porque CEyT no registra el salario exacto.</div></div>`;
      h += `<div id="topC"></div></div>`;
    } else h += sinHoja('09_Top10_CEyT') + '</div>';
    // GEIH
    h += `<div class="seccion"><h2>Top 10 de registros con mayores ingresos · GEIH</h2>`;
    if (t.geih) h += `<p class="muted">Ingreso laboral observado en COP de junio de 2026. Cada fila es un registro anónimo persona-mes de la encuesta, no una persona identificable ni el top poblacional: el factor de expansión indica cuántas personas-mes representa.</p><div id="topG"></div></div>`;
    else h += sinHoja('08_Top10_GEIH') + '</div>';
    el.innerHTML = h;
    if (t.ceyt) {
      const rows = t.ceyt.map(r => {
        const motivos = [];
        if (r['OTyE final algoritmo'] === 'Operativo') motivos.push('cargo operativo');
        if (EDU_BAJA.test(r['Educacion requerida'] || '')) motivos.push('educación ' + r['Educacion requerida'].toLowerCase());
        return Object.assign({}, r, { _obs: motivos.length ? 'Revisar: banda alta con ' + motivos.join(' y ') : 'Sin observaciones' });
      });
      new Tabla($('#topC'), { csv: 'top10_ceyt', ps: 10, rows, cols: [
        { k: 'Posicion', l: 'Posición', n: true }, { k: 'ID vacante', l: 'ID vacante' }, { k: 'Nombre de la vacante', l: 'Ocupación (título publicado)', w: true },
        { k: 'Denominacion CUOC', l: 'Denominación CUOC', w: true }, { k: 'CUOC 4D DANE seguro', l: 'CUOC seguro', f: x => x || 'Sin CUOC seguro' },
        { k: 'Salario (banda SMMLV)', l: 'Salario (banda)' }, { k: 'Limite inferior REFERENCIAL COP jun2026', l: 'Límite inferior ref.', m: true, f: x => fCOP(num(x)) },
        { k: 'Educacion requerida', l: 'Educación requerida' }, { k: 'Macrosector', l: 'Sector' }, { k: 'Empresa', l: 'Empresa', w: true },
        { k: 'OTyE final algoritmo', l: 'OTyE modelo multivariado' }, { k: 'Puestos de trabajo', l: 'Puestos', n: true },
        { k: '_obs', l: 'Observación de calidad', alerta: true, alertaFn: x => /^Revisar/.test(x) }] });
    }
    if (t.geih) {
      const rows = t.geih.map(r => {
        const motivos = [];
        if (r['OTyE correlativa'] === 'Operativo') motivos.push('cargo operativo');
        if (EDU_BAJA.test(r['Nivel educativo GEIH (P3042)'] || '')) motivos.push('educación ' + r['Nivel educativo GEIH (P3042)'].toLowerCase());
        const fex = num(r['Factor expansion registro']);
        return Object.assign({}, r, { _fex: fex === null ? null : Math.round(fex), _obs: motivos.length ? 'Revisar: ingreso alto con ' + motivos.join(' y ') : 'Sin observaciones' });
      });
      new Tabla($('#topG'), { csv: 'top10_geih', ps: 10, rows, cols: [
        { k: 'Posicion', l: 'Posición', n: true }, { k: 'CUOC 4D', l: 'CUOC 4D' }, { k: 'Grupo ocupacional', l: 'Ocupación (grupo CUOC)', w: true },
        { k: 'Salario observado COP jun2026', l: 'Salario COP jun. 2026', m: true, f: x => fCOP(num(x)) }, { k: 'Salario nominal COP', l: 'Salario nominal', m: true, f: x => fCOP(num(x)) },
        { k: 'Nivel educativo GEIH (P3042)', l: 'Educación (P3042)' }, { k: 'Macrosector GEIH real', l: 'Sector' }, { k: 'OTyE correlativa', l: 'OTyE correlativa' },
        { k: 'Año', l: 'Año', f: x => v(x) }, { k: 'Mes', l: 'Mes', n: true }, { k: '_fex', l: 'Factor de expansión', n: true },
        { k: '_obs', l: 'Observación de calidad', alerta: true, alertaFn: x => /^Revisar/.test(x) }] });
    }
  }

  // ---------- Calidad y metodología ----------
  function renderCalidad(qa) {
    const m = S.m, c = m ? m.cov : null, el = $('#v-calidad');
    const fila = q => `<tr><td><span class="tag ${q.estado === 'ok' ? 'ok' : 'al'}">${q.estado === 'ok' ? 'Correcto' : q.estado === 'error' ? 'Error' : 'Aviso'}</span></td><td>${esc(q.prueba)}</td><td class="r">${esc(q.esperado)}</td><td class="r">${esc(q.obtenido)}</td><td class="small muted">${esc(q.detalle)}</td></tr>`;
    el.innerHTML = introTab('calidad') + `
    <div class="seccion" style="margin-top:0"><h2>Calidad y metodología</h2><p class="muted">Reglas de calidad tal como vienen en el Excel (versión V5.5 del código R). El tablero las muestra, no las cambia.</p>
      <div class="grid-reglas">
        <div class="regla"><h3>GEIH · ND por FEX &lt; 100</h3>Las columnas [consulta] muestran ND cuando no hay dato válido o la suma de FEX es menor de 100. Salario y educación se evalúan por separado. El tablero muestra siempre los campos [consulta]; los valores crudos quedan en las tablas técnicas.</div>
        <div class="regla"><h3>GEIH · alerta N &lt; 10</h3>Con FEX ≥ 100 el valor se publica aunque haya menos de 10 registros muestrales, pero se muestra una alerta de muestra pequeña. El FEX no garantiza robustez: por eso se ven las dos señales.</div>
        <div class="regla"><h3>CEyT · alerta &lt; 10 puestos</h3>Sin supresión ND. Se alerta cuando la ocupación completa (2025–2026, todos los sectores y categorías) suma menos de 10 puestos de trabajo. La alerta usa puestos, no vacantes ni el subgrupo filtrado.</div>
      </div></div>
    ${c ? `<div class="seccion" id="hallazgos"><h2>Revisión de las alertas del Excel y del código R</h2><p class="muted">Verificado sobre el archivo cargado. Ninguna regla se modificó.</p><div class="hallazgos">
      <div class="hallazgo"><span class="sev al">Atención</span><b>La regla ND por FEX &lt; 100 está bien aplicada, pero en la práctica no suprime ningún dato con observaciones.</b><span class="muted">Una sola observación persona-mes en Bogotá ya pesa entre ${fmtN(Math.round(c.gFexObsMin))} y varios miles de FEX, así que ningún grupo con datos queda por debajo de 100 (${fmtN(c.gFexBajo)} casos con 0 &lt; FEX &lt; 100). Los ${fmtN(c.gND)} ND de la hoja 01 son grupos sin ninguna observación. Resultado: ${fmtN(c.gN1)} grupos CUOC publican percentiles calculados con una sola persona y ${fmtN(c.gN10)} de ${fmtN(c.g01)} tienen menos de 10 observaciones (${fmtN(c.g03N10)} de ${fmtN(c.g03)} en la hoja 03). Si la intención es dejar en ND los datos con pocas observaciones, la regla tendría que basarse en el N muestral (por ejemplo ND si N &lt; 10) o en un umbral de FEX mucho mayor. El tablero conserva la regla vigente y destaca la alerta de muestra pequeña en cada tarjeta.</span></div>
      <div class="hallazgo"><span class="sev ok">Correcto</span><b>Consistencia de [consulta], calidad y alertas N.</b><span class="muted">En las hojas 01 y 03, cada ND coincide con FEX ausente o &lt; 100, los valores [consulta] coinciden con los crudos, la alerta N &lt; 10 coincide con N con salario/educación y P25 ≤ mediana ≤ P75 en todos los casos.</span></div>
      <div class="hallazgo"><span class="sev ok">Correcto</span><b>Alerta CEyT por puestos, consistente en 04, 05 y 07.</b><span class="muted">${fmtN(c.c07Alerta)} de ${fmtN(c.c07)} ocupaciones (hoja 07) y ${fmtN(c.v05Alerta)} vacantes (hoja 05) tienen alerta. Los puestos de cada ocupación recalculados desde la hoja 05 coinciden con los del Excel. Las ${fmtN(c.c04SinDen)} filas «(Sin denominación CUOC)» de la hoja 04 no llevan alerta de denominación y remiten a la hoja 07, que las evalúa por título.</span></div>
      <div class="hallazgo"><span class="sev in">Nota</span><b>Agregación CEyT reproducible.</b><span class="muted">Al recalcular desde la hoja 05 con la lógica del R (bandas ordenadas, modas, N), se reproducen exactamente las ${fmtN(c.c04)} filas de la hoja 04, las ${fmtN(c.c07)} de la hoja 07 y el resumen de la hoja 06. Por eso el comparador puede recalcular combinaciones que no existen como fila (por ejemplo, un CUOC completo en un macrosector) sin promediar medianas.</span></div>
      <div class="hallazgo"><span class="sev ok">Correcto</span><b>Denominaciones normalizadas en el Excel.</b><span class="muted">La versión actual unifica variantes de una misma denominación (singular y plural, como «Asistentes contables» y «Asistente contable», o espacios dobles en «… - Sector Hidrocarburos»). El tablero utiliza directamente las llaves normalizadas del Excel para enlazar las hojas 07, 04 y 05.</span></div>
      <div class="hallazgo"><span class="sev in">Nota</span><b>«Equivalencia 1 SMMLV» varía por fila.</b><span class="muted">Es el SMMLV de 2025 o 2026 llevado a pesos de junio de 2026 con IPC según el mes de la vacante, y en hojas 04/07 es su promedio. Es una referencia para leer las bandas, no un salario.</span></div>
      <div class="hallazgo"><span class="sev in">Nota</span><b>Resumen OTyE de GEIH sin grupos mixtos.</b><span class="muted">${fmtN(c.gMixtos)} grupos CUOC son mixtos o sin clasificación única: no entran en la hoja 02 (como indica su nota) pero sí en las hojas 01 y 03. El tablero no los reclasifica.</span></div>
    </div></div>` : ''}
    <div class="seccion" id="qa"><h2>Panel QA del archivo cargado</h2><p class="muted">Se ejecuta cada vez que se carga un libro. Si un total no coincide aparece como aviso y no se corrige en silencio.</p>
      <div class="tbl-card"><div class="tbl-scroll"><table class="dt"><thead><tr><th>Estado</th><th>Prueba</th><th class="r">Esperado</th><th class="r">Obtenido</th><th>Detalle</th></tr></thead><tbody>${qa.map(fila).join('')}</tbody></table></div></div></div>
    ${c ? `<div class="seccion"><h2>Cobertura</h2><div class="dos">
      <table class="mini" style="background:var(--superficie)"><tbody>
        <tr><th colspan="2">GEIH</th></tr>
        <tr><td>Grupos CUOC 4D (hoja 01)</td><td class="r">${fmtN(c.g01)}</td></tr><tr><td>CUOC × macrosector (hoja 03)</td><td class="r">${fmtN(c.g03)}</td></tr>
        <tr><td>Grupos mixtos / no univocos</td><td class="r">${fmtN(c.gMixtos)}</td></tr><tr><td>Grupos con salario ND</td><td class="r">${fmtN(c.gND)}</td></tr>
        <tr><td>Grupos con alerta N &lt; 10 (salario)</td><td class="r">${fmtN(c.gN10)}</td></tr></tbody></table>
      <table class="mini" style="background:var(--superficie)"><tbody>
        <tr><th colspan="2">CEyT</th></tr>
        <tr><td>Vacantes (2025 / 2026)</td><td class="r">${fmtN(c.v05)} (${fmtN(c.v2025)} / ${fmtN(c.v2026)})</td></tr><tr><td>Puestos de trabajo</td><td class="r">${fmtN(c.puestos)}</td></tr>
        <tr><td>Vacantes sin CUOC 4D seguro (incluidas en totales)</td><td class="r">${fmtN(c.sinCuoc)}</td></tr><tr><td>CUOC seguros distintos en CEyT</td><td class="r">${fmtN(c.cuocCE)}</td></tr>
        <tr><td>Ocupaciones sin CUOC seguro: sin denominación (motivo A)</td><td class="r">${fmtN(m.c07.filter(r => !r._cuoc && !/^Denominacion/i.test(r['Origen de identificacion'] || '')).length)}</td></tr>
        <tr><td>Sin CUOC seguro: fuera de la correlativa DANE (motivo B)</td><td class="r">${fmtN(m.c07.filter(r => !r._cuoc && /^Denominacion/i.test(r['Origen de identificacion'] || '') && r['OTyE correlativa (Categoria 2)'] === 'Sin cruce correlativa').length)}</td></tr>
        <tr><td>Sin CUOC seguro: en la correlativa, sin validación (motivo C)</td><td class="r">${fmtN(m.c07.filter(r => !r._cuoc && /^Denominacion/i.test(r['Origen de identificacion'] || '') && r['OTyE correlativa (Categoria 2)'] !== 'Sin cruce correlativa').length)}</td></tr>
        <tr><td>CUOC CEyT sin grupo en GEIH</td><td class="r">${fmtN(c.cuocCEnoGEIH)}</td></tr><tr><td>Ocupaciones identificadas por título</td><td class="r">${fmtN(c.c07Tit)}</td></tr></tbody></table>
    </div></div>` : ''}
    <div class="seccion"><h2>Cómo se conectan GEIH y CEyT</h2><p class="muted">La GEIH clasifica a las personas solo por grupo CUOC de 4 dígitos. CEyT llega hasta la vacante. Las dos fuentes se encuentran únicamente en el grupo de 4 dígitos, y solo cuando la denominación de la vacante tiene un CUOC seguro. Por eso un cargo como «Enfermera jefe» no se encuentra en la GEIH: allí solo existe su grupo.</p>${niveles()}</div>
    <div class="seccion"><h2>Fuentes, cortes y uniones</h2><div class="prosa"><ul>
      <li><b>GEIH:</b> ocupados formales de Bogotá, ingresos laborales observados, factor FEX_C18, IPC a junio de 2026. 2025 completo y solo septiembre de 2026. La «suma persona-meses» del FEX no es número de personas.</li>
      <li><b>CEyT:</b> vacantes clasificadas de 2025 completo y enero–octubre de 2026. El salario es una banda SMMLV ofertada. Salario y educación provienen de las variables depuradas de la hoja 05 («Salario depurado fuente» y «Educación depurada fuente»); «A convenir» y los valores vacíos se tratan como sin dato. Vacantes y puestos se cuentan por separado; las distribuciones se calculan por vacante.</li>
      <li><b>Unión:</b> solo por CUOC 4D DANE seguro (texto, con ceros iniciales). Sin uniones por nombre ni similitud. Las vacantes sin CUOC seguro se analizan en CEyT y en GEIH muestran «Sin homologación CUOC segura».</li>
      <li><b>OTyE:</b> en GEIH, correlativa del CUOC 4D (univoco o mixto). En CEyT se registran dos clasificaciones: la correlativa ocupacional y la del modelo multivariado; el filtro aplica esta última.</li>
      <li><b>Macrosector:</b> «Todos los macrosectores» no filtra. «Total (etiqueta de origen)» filtra las vacantes cuyo valor literal es «Total»; no es la suma de todas.</li>
      <li><b>Qué hoja responde cada consulta:</b> ocupación CEyT sin filtros → 07; denominación con tipo de cargo y sector → 04; otras combinaciones → recálculo desde 05; GEIH total CUOC → 01; CUOC × sector → 03; tipo de cargo → 02. Nunca se promedian medianas ni porcentajes.</li>
      <li><b>Período:</b> no hay filtro por año porque GEIH no tiene microdatos en este libro. Los conteos de vacantes por año sí se muestran.</li>
    </ul></div></div>
    <div class="seccion"><h2>Actualizar y publicar</h2><div class="prosa"><ul>
      <li>Utilice el botón «Cargar/actualizar benchmark (.xlsx)» y seleccione el libro con las 7 hojas. El archivo se lee en el navegador con SheetJS (cargado desde cdnjs); los datos no se envían a ningún servicio. El lector requiere conexión para descargarse la primera vez.</li>
      <li>La versión precargada corresponde a <b>${esc(m ? m.meta.archivo : '')}</b>. El panel QA se recalcula con cada archivo.</li>
      <li>El acceso a este tablero es restringido y debe compartirse únicamente dentro de la organización. La etiqueta «noindex» evita la indexación en buscadores, pero no controla el acceso.</li>
    </ul></div></div>`;
  }

  // ---------- arranque ----------
  document.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { if (S.m) { irTab(b.dataset.ir); document.querySelector('.tabs').scrollIntoView({ behavior: 'smooth' }); } });
  $('#btnEjemplo').onclick = () => {
    if (!S.m) return;
    const e = S.m.busc.find(x => x.t === 'den' && x.n === 'auxiliar contable') || buscar('Auxiliar contable')[0];
    if (!e) { toast('El ejemplo no está en el archivo cargado.'); return; }
    S.f = { otye: '', macro: '', fuente: 'ambas', cal: 'todas' }; syncFiltros();
    seleccionar({ kind: e.t, ref: e.ref, label: e.label });
  };
  try { const g = localStorage.getItem('guiaCerrada'); if (g === '1') $('#guia').open = false; } catch (e) {}
  $('#guia').addEventListener('toggle', () => { try { localStorage.setItem('guiaCerrada', $('#guia').open ? '0' : '1'); } catch (e) {} });
  $('#btnGlos').onclick = () => { const d = $('#dlgGlos'); d.showModal ? d.showModal() : d.setAttribute('open', ''); };
  $('#btnCargar').onclick = () => $('#archivo').click();
  $('#archivo').onchange = e => { const f = e.target.files[0]; if (f) cargarArchivo(f); e.target.value = ''; };
  cargarPrecarga();
})();
