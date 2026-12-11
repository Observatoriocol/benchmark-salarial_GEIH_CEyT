/* Benchmark GEIH × CEyT — núcleo de datos (sin DOM).
   Lee el libro como matrices de celdas (hoja -> filas -> celdas), valida el esquema,
   construye índices y replica la lógica de agregación CEyT del código R (AG_CE). */
(function (root) {
  'use strict';

  const HOJAS = ['01_GEIH_CUOC4D', '02_GEIH_OTyE', '03_GEIH_CUOC_Macrosector', '04_CEyT_Denominacion',
    '05_CEyT_Vacantes', '06_CEyT_OTyE', '07_CEyT_Ocupacion_Total'];
  const HOJAS_OPC = ['08_Top10_GEIH', '09_Top10_CEyT', '10_GEIH_Top_Filtrable'];

  // Totales de referencia de la versión depurada (dic. 2026); el QA ya no compara contra ellos, valida consistencia interna
  const ESPERADO = { h01: 413, h03: 777, h04: 7405, h05: 45508, h07: 4141, v2025: 26976, v2026: 18532,
    puestos: 539979, alerta07: 2563, sinCuoc: 3451 };

  const SAL = ['Menos de 1 SMMLV', '1 SMMLV', '1 a 2 SMMLV', '2 a 4 SMMLV', '4 a 6 SMMLV', '6 a 9 SMMLV',
    '9 a 12 SMMLV', '12 a 15 SMMLV', '15 a 19 SMMLV', '20 SMMLV en adelante'];
  const EDU = ['Hasta básica', 'Media', 'Técnica / tecnológica', 'Universitaria', 'Posgrado'];
  const SAL5 = ['1 o menos SMMLV', '1 a 2 SMMLV', '2 a 4 SMMLV', '4 a 6 SMMLV', 'Más de 6 SMMLV'];
  const TIPOS = ['Operativo', 'Táctico', 'Estratégico'];

  const REQ = {
    '01_GEIH_CUOC4D': ['CUOC 4D', 'Grupo ocupacional', 'OTyE correlativa 4D', 'Estado OTyE grupo', 'N con salario',
      'FEX salario (suma persona-meses)', 'N educacion', 'FEX educacion (suma persona-meses)',
      'Calidad salario (FEX)', 'Calidad educacion (FEX)', 'Alerta N muestral salario', 'Alerta N muestral educacion',
      'P25 salario [consulta]', 'Mediana salario [consulta]', 'P75 salario [consulta]', 'Promedio salario [consulta]',
      'Moda educacion [consulta]', 'Mediana educacion [consulta]', 'P75 educacion [consulta]'],
    '03_GEIH_CUOC_Macrosector': ['CUOC 4D', 'Grupo ocupacional', 'Macrosector GEIH real', 'N con salario',
      'FEX salario (suma persona-meses)', 'Calidad salario (FEX)', 'Calidad educacion (FEX)', 'P25 salario [consulta]'],
    '04_CEyT_Denominacion': ['CUOC 4D DANE seguro', 'Denominacion CUOC', 'OTyE correlativa (Categoria 2)',
      'OTyE final algoritmo', 'Macrosector', 'N vacantes 2025+2026', 'N puestos de trabajo (grupo OTyE-macrosector)',
      'N puestos misma denominacion (todos sectores/cargos)', 'Alerta <10 puestos denominacion'],
    '05_CEyT_Vacantes': ['ID vacante', 'Nombre de la vacante', 'Año', 'Mes', 'Denominacion CUOC registrada',
      'CUOC 4D DANE seguro', 'OTyE correlativa (Categoria 2)', 'OTyE final algoritmo', 'Macrosector',
      'Salario Proxy final (banda SMMLV)', 'Educacion Proxy final', 'Equivalencia 1 SMMLV COP jun2026',
      'Estado homologacion CUOC', 'Puestos de trabajo (vacante)', 'Alerta <10 puestos ocupacion'],
    '07_CEyT_Ocupacion_Total': ['Ocupacion / nombre publicado', 'Origen de identificacion', 'CUOC 4D DANE seguro',
      'N vacantes total', 'N puestos de trabajo total', 'Llave normalizada de ocupacion', 'Alerta <10 puestos ocupacion']
  };

  // ---------- utilidades ----------
  function txt(v) {
    if (v === null || v === undefined) return null;
    const s = String(v).trim();
    return (s === '' || s === 'NA' || s === 'NaN') ? null : s;
  }
  function num(v) {
    const s = txt(v); if (s === null) return null;
    const n = Number(s); return Number.isFinite(n) ? n : null;
  }
  function cuoc(v) {
    const s = txt(v); if (s === null) return null;
    if (/^\d{1,4}(\.0+)?$/.test(s)) return String(parseInt(s, 10)).padStart(4, '0');
    return s;
  }
  function norm(v) {
    const s = txt(v); if (s === null) return null;
    const z = s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return z || null;
  }
  function isAlerta(v) { return !!(v && /^ALERTA/i.test(v)); }

  function tabla(aoa) {
    // primera fila = encabezado; filas totalmente vacías se descartan
    const head = (aoa[0] || []).map(h => txt(h));
    const rows = [];
    for (let i = 1; i < aoa.length; i++) {
      const r = aoa[i]; if (!r) continue;
      let vacia = true; const o = {};
      for (let j = 0; j < head.length; j++) {
        if (!head[j]) continue;
        const v = txt(r[j]); o[head[j]] = v; if (v !== null) vacia = false;
      }
      if (!vacia) rows.push(o);
    }
    return { head, rows };
  }

  // ---------- parser de hojas resumen (bloques) ----------
  function bloques(aoa, fuente) {
    const out = { matriz: null, resumen: [], sector: [], notas: [], headResumen: [], headSector: [] };
    const cell = (i, j) => txt((aoa[i] || [])[j]);
    for (let i = 0; i < aoa.length; i++) {
      const c0 = cell(i, 0);
      if (c0 === 'Rango salarial' && !out.matriz) {
        // fila i: cargos en columnas; fila i+1: sectores
        const cols = [];
        let cargo = null;
        const w = Math.max((aoa[i] || []).length, (aoa[i + 1] || []).length);
        for (let j = 1; j < w; j++) {
          cargo = cell(i, j) || cargo;
          const sec = cell(i + 1, j);
          if (cargo && sec) cols.push({ j, cargo, sector: sec });
        }
        const filas = [];
        for (let k = i + 2; k < aoa.length && cell(k, 0); k++) {
          const banda = cell(k, 0); const val = {};
          cols.forEach(c => { val[c.cargo + '|' + c.sector] = cell(k, c.j); });
          filas.push({ banda, val });
        }
        out.matriz = { cols, filas, titulo: cell(i - 2, 0) || cell(0, 0) };
      } else if (c0 === 'Cargo') {
        const head = (aoa[i] || []).map(h => txt(h));
        const filas = [];
        for (let k = i + 1; k < aoa.length && cell(k, 0); k++) {
          const o = {}; head.forEach((h, j) => { if (h) o[h] = cell(k, j); }); filas.push(o);
        }
        if (head[1] === 'Macrosector') { out.sector = filas; out.headSector = head.filter(Boolean); }
        else { out.resumen = filas; out.headResumen = head.filter(Boolean); }
      }
    }
    // notas: filas de una sola celda de texto después del último bloque
    let ultimo = 0;
    for (let i = 0; i < aoa.length; i++) { const r = aoa[i] || []; if (r.filter(v => txt(v) !== null).length > 1) ultimo = i; }
    for (let i = ultimo + 1; i < aoa.length; i++) { const c = cell(i, 0); if (c) out.notas.push(c); }
    out.titulo = cell(0, 0);
    return out;
  }

  // ---------- agregación CEyT desde hoja 05 (réplica de AG_CE) ----------
  function moda(vals) {
    const m = new Map();
    for (const v of vals) if (v !== null) m.set(v, (m.get(v) || 0) + 1);
    if (!m.size) return null;
    const keys = [...m.keys()].sort((a, b) => a.localeCompare(b, 'es'));
    let best = null, bc = -1;
    for (const k of keys) { const c = m.get(k); if (c > bc) { bc = c; best = k; } }
    return best;
  }
  function cuantilBanda(freq, p) {
    const tot = freq.reduce((a, b) => a + b, 0); if (!tot) return null;
    let acc = 0;
    for (let i = 0; i < freq.length; i++) { acc += freq[i]; if (acc / tot >= p - 1e-12) return SAL[i]; }
    return SAL[SAL.length - 1];
  }
  function aggCE(vs) {
    const fs = new Array(SAL.length).fill(0), fe = new Array(EDU.length).fill(0);
    let puestos = 0, n25 = 0, n26 = 0, ns = 0, ne = 0, eqSum = 0, eqN = 0;
    const sal = [], edu = [], otF = {}, otC = {}, macro = {}, dens = new Set();
    for (const v of vs) {
      puestos += v.puestos || 0;
      if (v.anio === 2025) n25++; else if (v.anio === 2026) n26++;
      if (v.sal !== null) { ns++; sal.push(v.sal); const k = SAL.indexOf(v.sal); if (k >= 0) fs[k]++; if (v.eq !== null) { eqSum += v.eq; eqN++; } }
      if (v.edu !== null) { ne++; edu.push(v.edu); const k = EDU.indexOf(v.edu); if (k >= 0) fe[k]++; }
      otF[v.otyeF] = (otF[v.otyeF] || 0) + 1; otC[v.otyeC] = (otC[v.otyeC] || 0) + 1;
      macro[v.macro] = (macro[v.macro] || 0) + 1; dens.add(v.key07);
    }
    return {
      n: vs.length, puestos, n2025: n25, n2026: n26, ns, ne,
      modal: moda(sal), p25: cuantilBanda(fs, 0.25), p50: cuantilBanda(fs, 0.5), p75: cuantilBanda(fs, 0.75),
      eduModal: moda(edu), eq: eqN ? Math.round(eqSum / eqN) : null,
      pctSal: fs.map(c => ns ? Math.round(10000 * c / ns) / 100 : null),
      pctEdu: fe.map(c => ne ? Math.round(10000 * c / ne) / 100 : null),
      otyeF: otF, otyeC: otC, macro, nOcup: dens.size
    };
  }
  // fila de 04 o 07 -> mismo formato que aggCE
  function filaCE(r, nivel) {
    const pre = '% oferta ', preE = '% educacion ';
    const o = {
      n: num(r[nivel === '07' ? 'N vacantes total' : 'N vacantes 2025+2026']),
      puestos: num(r[nivel === '07' ? 'N puestos de trabajo total' : 'N puestos de trabajo (grupo OTyE-macrosector)']),
      n2025: num(r['N vacantes 2025']), n2026: num(r['N vacantes 2026']),
      ns: num(r['N con salario proxy']), ne: num(r['N educacion proxy']),
      modal: r['Rango salarial modal'], p25: r['P25 salarial (banda SMMLV)'], p50: r['Mediana salarial (banda SMMLV)'],
      p75: r['P75 salarial (banda SMMLV)'], eduModal: r['Educacion modal'], eq: num(r['Equivalencia 1 SMMLV COP jun2026']),
      pctSal: SAL.map(b => num(r[pre + b])), pctEdu: EDU.map(e => num(r[preE + e])),
      limInf: num(r['Limite inferior modal COP jun2026']), limSup: num(r['Limite superior modal COP jun2026'])
    };
    if (nivel === '07') {
      o.otyeF = { 'Operativo': num(r['N operativo']) || 0, 'Táctico': num(r['N tactico']) || 0, 'Estratégico': num(r['N estrategico']) || 0, 'Sin categoría': num(r['N sin categoria']) || 0 };
    }
    return o;
  }

  // ---------- construcción del modelo ----------
  function construir(libro, meta) {
    const qa = []; // {estado:'ok'|'aviso'|'error', prueba, esperado, obtenido, detalle}
    const add = (estado, prueba, esperado, obtenido, detalle) => qa.push({ estado, prueba, esperado, obtenido, detalle: detalle || '' });
    const nombres = Object.keys(libro);
    const faltan = HOJAS.filter(h => !nombres.includes(h));
    const extra = nombres.filter(h => !HOJAS.includes(h) && !HOJAS_OPC.includes(h));
    const faltanOpc = HOJAS_OPC.filter(h => !nombres.includes(h));
    add(faltan.length ? 'error' : (extra.length || faltanOpc.length ? 'aviso' : 'ok'), 'Hojas del libro', '7 hojas de resultados + hojas de Top 10',
      nombres.length + ' hojas', (faltanOpc.length ? 'Sin hojas de Top 10: ' + faltanOpc.join(', ') + '. ' : '') + (faltan.length ? 'Faltan: ' + faltan.join(', ') + '. ' : '') + (extra.length ? 'Hojas adicionales: ' + extra.join(', ') : ''));
    if (faltan.length) return { error: 'El archivo no tiene las hojas esperadas del benchmark: faltan ' + faltan.join(', ') + '.', qa };

    const T = {};
    for (const h of ['01_GEIH_CUOC4D', '03_GEIH_CUOC_Macrosector', '04_CEyT_Denominacion', '05_CEyT_Vacantes', '07_CEyT_Ocupacion_Total']) {
      T[h] = tabla(libro[h]);
      const miss = (REQ[h] || []).filter(c => !T[h].head.includes(c));
      add(miss.length ? 'error' : 'ok', 'Encabezados ' + h, 'Columnas requeridas presentes', miss.length ? miss.length + ' faltantes' : 'Completas', miss.join(' · '));
      if (miss.length) return { error: 'La hoja ' + h + ' no tiene las columnas esperadas: ' + miss.join(', ') + '.', qa };
    }
    const b02 = bloques(libro['02_GEIH_OTyE'], 'GEIH');
    const b06 = bloques(libro['06_CEyT_OTyE'], 'CEyT');
    add(b02.matriz && b02.resumen.length ? 'ok' : 'aviso', 'Bloques hoja 02', 'Matriz + resumen + resumen por sector',
      (b02.matriz ? 'matriz ' : '') + b02.resumen.length + ' cargos, ' + b02.sector.length + ' cargo×sector');
    add(b06.matriz && b06.resumen.length ? 'ok' : 'aviso', 'Bloques hoja 06', 'Matriz + resumen por cargo',
      (b06.matriz ? 'matriz ' : '') + b06.resumen.length + ' cargos');

    // GEIH
    const g01 = T['01_GEIH_CUOC4D'].rows.map(r => Object.assign(r, { _cuoc: cuoc(r['CUOC 4D']) }));
    const g03 = T['03_GEIH_CUOC_Macrosector'].rows.map(r => Object.assign(r, { _cuoc: cuoc(r['CUOC 4D']) }));
    const g01By = new Map(g01.map(r => [r._cuoc, r]));
    const g03By = new Map();
    g03.forEach(r => { if (!g03By.has(r._cuoc)) g03By.set(r._cuoc, []); g03By.get(r._cuoc).push(r); });

    // CEyT 05
    const v05 = T['05_CEyT_Vacantes'].rows.map(r => {
      const den = r['Denominacion CUOC registrada'];
      const sinDen = !den || den === 'Sin denominacion CUOC';
      const nt = norm(r['Nombre de la vacante']);
      // llaves normalizadas del Excel (singular/plural unificados); si no existen, se normaliza aquí
      const denLlave = txt(r['Denominacion normalizada']) || norm(den);
      const titLlave = txt(r['Nombre publicado normalizado']) || nt;
      // variables depuradas de CEyT: solo se aceptan bandas y niveles válidos («A convenir», «Vacías» = sin dato)
      const salDep = r['Salario depurado fuente (texto original)'], eduDep = r['Educacion depurada fuente (texto original)'];
      const sal = salDep !== undefined ? (SAL.includes(salDep) ? salDep : null) : r['Salario Proxy final (banda SMMLV)'];
      const edu = eduDep !== undefined ? (EDU.includes(eduDep) ? eduDep : null) : r['Educacion Proxy final'];
      return {
        id: r['ID vacante'], titulo: r['Nombre de la vacante'], tituloN: nt, anio: num(r['Año']), mes: num(r['Mes']),
        den: den, denN: sinDen ? null : denLlave, empresa: txt(r['Empresa']), cuoc: cuoc(r['CUOC 4D DANE seguro']),
        otyeC: r['OTyE correlativa (Categoria 2)'] || 'Sin dato', otyeF: r['OTyE final algoritmo'] || 'Sin dato',
        macro: r['Macrosector'] || 'Sin dato', sal, edu, salFuente: salDep, eduFuente: eduDep,
        eq: num(r['Equivalencia 1 SMMLV COP jun2026']), limInf: num(r['Limite inferior banda COP jun2026']),
        limSup: num(r['Limite superior banda COP jun2026']), homol: r['Estado homologacion CUOC'],
        puestos: num(r['Puestos de trabajo (vacante)']), fuenteP: r['Fuente puestos de trabajo'],
        alerta: r['Alerta <10 puestos ocupacion'], puestosOcup: num(r['N puestos misma ocupacion (todos sectores/cargos)']),
        key07: sinDen ? (titLlave ? 'TIT:' + titLlave : 'ID:' + r['ID vacante']) : 'DEN:' + denLlave
      };
    });
    // CEyT 04 y 07
    const c04 = T['04_CEyT_Denominacion'].rows.map(r => {
      const d = r['Denominacion CUOC']; const sin = !d || d === '(Sin denominacion CUOC)';
      return Object.assign(r, { _key: sin ? 'SINDEN' : 'DEN:' + (txt(r['Llave denominacion normalizada']) || norm(d)), _cuoc: cuoc(r['CUOC 4D DANE seguro']) });
    });
    const c07 = T['07_CEyT_Ocupacion_Total'].rows.map(r => Object.assign(r, { _key: r['Llave normalizada de ocupacion'], _cuoc: cuoc(r['CUOC 4D DANE seguro']) }));

    const idx = (arr, f) => { const m = new Map(); for (const x of arr) { const k = f(x); if (k === null || k === undefined) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
    const v05ByKey = idx(v05, v => v.key07), v05ByCuoc = idx(v05, v => v.cuoc), v05ByTit = idx(v05, v => v.tituloN);
    const c04ByKey = idx(c04, r => r._key), c07ByKey = new Map(c07.map(r => [r._key, r])), c07ByCuoc = idx(c07, r => r._cuoc);

    // ---------- QA: consistencia interna del libro (no depende de totales fijos de una versión) ----------
    const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
    const igual = (prueba, a, b, det) => add(a === b ? 'ok' : 'aviso', prueba, fmtN(a), fmtN(b), a === b ? (det || '') : 'Diferencia de ' + fmtN(b - a) + '. ' + (det || ''));
    const info = (prueba, val, det) => add('ok', prueba, 'informativo', fmtN(val), det || '');
    info('Hoja 01: grupos CUOC 4D', g01.length);
    const cuoc03 = [...new Set(g03.map(r => r._cuoc))].filter(c => !g01By.has(c)).length;
    igual('Hoja 03: todos sus CUOC existen en la hoja 01', 0, cuoc03, fmtN(g03.length) + ' combinaciones CUOC × macrosector.');
    const ids = new Set(v05.map(v => v.id));
    igual('Hoja 05: IDs de vacante únicos', v05.length, ids.size, fmtN(v05.length) + ' vacantes.');
    igual('Hoja 05: vacantes 2025 + 2026 = total', v05.length, v05.filter(v => v.anio === 2025 || v.anio === 2026).length,
      '2025: ' + fmtN(v05.filter(v => v.anio === 2025).length) + ' · 2026: ' + fmtN(v05.filter(v => v.anio === 2026).length) + '.');
    const g04 = new Set(v05.map(v => (v.denN ? 'DEN:' + v.denN : 'SINDEN') + '|' + v.otyeF + '|' + v.macro));
    igual('Hoja 04: una fila por denominación × OTyE × macrosector de la hoja 05', g04.size, c04.length);
    igual('Hoja 07: una fila por ocupación de la hoja 05', new Set(v05.map(v => v.key07)).size, c07.length);
    const p05 = sum(v05, v => v.puestos);
    igual('Puestos: hoja 07 = hoja 05', p05, sum(c07, r => num(r['N puestos de trabajo total'])), fmtN(p05) + ' puestos en la hoja 05.');
    igual('Puestos: hoja 04 = hoja 05', p05, sum(c04, r => num(r['N puestos de trabajo (grupo OTyE-macrosector)'])), 'No se suma el campo repetido «misma denominación».');
    info('Hoja 07: ocupaciones con alerta < 10 puestos', c07.filter(r => isAlerta(r['Alerta <10 puestos ocupacion'])).length);
    info('Hoja 05: vacantes sin CUOC 4D seguro', v05.filter(v => !v.cuoc).length, 'Se conservan en los totales CEyT.');
    const sinP = v05.filter(v => v.puestos === null).length;
    add(sinP ? 'aviso' : 'ok', 'Hoja 05: vacantes sin dato de puestos', '0', fmtN(sinP));

    // orden de percentiles GEIH
    let viol = 0;
    for (const r of g01.concat(g03)) {
      const a = num(r['P25 salario COP jun2026']), b = num(r['Mediana salario COP jun2026']), c = num(r['P75 salario COP jun2026']);
      if (a !== null && b !== null && c !== null && !(a <= b && b <= c)) viol++;
    }
    add(viol ? 'aviso' : 'ok', 'GEIH: P25 ≤ mediana ≤ P75 (01 y 03)', '0 violaciones', fmtN(viol));
    let violB = 0;
    for (const r of c04.concat(c07)) {
      const a = SAL.indexOf(r['P25 salarial (banda SMMLV)']), b = SAL.indexOf(r['Mediana salarial (banda SMMLV)']), c = SAL.indexOf(r['P75 salarial (banda SMMLV)']);
      if (a >= 0 && b >= 0 && c >= 0 && !(a <= b && b <= c)) violB++;
    }
    add(violB ? 'aviso' : 'ok', 'CEyT: banda P25 ≤ mediana ≤ P75 (04 y 07)', '0 violaciones', fmtN(violB));

    // regla ND GEIH: consulta = ND <=> FEX ausente o < 100 (salario y educación por separado)
    let ndMal = 0;
    for (const r of g01.concat(g03)) {
      const fs = num(r['FEX salario (suma persona-meses)']), fe = num(r['FEX educacion (suma persona-meses)']);
      const debeS = fs === null || fs < 100, debeE = fe === null || fe < 100;
      if (debeS !== (r['P25 salario [consulta]'] === 'ND')) ndMal++;
      if (debeE !== (r['Moda educacion [consulta]'] === 'ND')) ndMal++;
    }
    add(ndMal ? 'aviso' : 'ok', 'GEIH: [consulta] = ND solo si FEX < 100 o sin dato', '0 inconsistencias', fmtN(ndMal));
    // alerta CEyT basada en puestos
    let alMal = 0;
    for (const r of c07) if ((num(r['N puestos de trabajo total']) < 10) !== isAlerta(r['Alerta <10 puestos ocupacion'])) alMal++;
    for (const v of v05) if ((v.puestosOcup < 10) !== isAlerta(v.alerta)) alMal++;
    add(alMal ? 'aviso' : 'ok', 'CEyT: alerta = puestos de la ocupación < 10 (05 y 07)', '0 inconsistencias', fmtN(alMal));
    // llaves 05 -> 07
    let sinLlave = 0; for (const k of v05ByKey.keys()) if (!c07ByKey.has(k)) sinLlave++;
    add(sinLlave ? 'aviso' : 'ok', 'Trazabilidad 05 → 07 (llave normalizada)', '0 llaves sin ocupación', fmtN(sinLlave));
    // CUOC como texto con cero inicial
    const c0110 = g01By.has('0110');
    add(c0110 ? 'ok' : 'aviso', 'CUOC con cero inicial como texto (0110)', 'presente', c0110 ? 'presente' : 'no encontrado');
    const macroTotal = v05.filter(v => v.macro === 'Total').length;
    add('ok', 'Macrosector literal «Total» en CEyT', 'se conserva', fmtN(macroTotal) + ' vacantes', 'Es una etiqueta de origen, no la suma de las vacantes.');

    // réplica de agregación: 04 y 07 recalculados desde 05
    let rep04 = 0, rep04n = 0;
    const by04 = idx(v05, v => (v.denN ? 'DEN:' + v.denN : 'SINDEN') + '|' + v.otyeF + '|' + v.macro);
    for (const r of c04) {
      const vs = by04.get(r._key + '|' + r['OTyE final algoritmo'] + '|' + r['Macrosector']) || [];
      const a = aggCE(vs); rep04n++;
      if (a.n === num(r['N vacantes 2025+2026']) && a.puestos === num(r['N puestos de trabajo (grupo OTyE-macrosector)']) &&
        a.p25 === r['P25 salarial (banda SMMLV)'] && a.p50 === r['Mediana salarial (banda SMMLV)'] && a.p75 === r['P75 salarial (banda SMMLV)'] &&
        a.modal === r['Rango salarial modal'] && a.eduModal === r['Educacion modal']) rep04++;
    }
    add(rep04 === rep04n ? 'ok' : 'aviso', 'Recálculo desde 05 reproduce hoja 04 (N, puestos, bandas, modas)', fmtN(rep04n), fmtN(rep04),
      'Valida que los agregados recalculados para filtros combinados siguen la misma lógica del R.');
    let rep07 = 0;
    for (const r of c07) {
      const a = aggCE(v05ByKey.get(r._key) || []);
      if (a.n === num(r['N vacantes total']) && a.puestos === num(r['N puestos de trabajo total']) && a.p50 === r['Mediana salarial (banda SMMLV)'] && a.p25 === r['P25 salarial (banda SMMLV)'] && a.p75 === r['P75 salarial (banda SMMLV)']) rep07++;
    }
    add(rep07 === c07.length ? 'ok' : 'aviso', 'Recálculo desde 05 reproduce hoja 07', fmtN(c07.length), fmtN(rep07));

    // réplica del resumen por cargo de la hoja 06
    let rep06 = 0;
    for (const r of b06.resumen) {
      const a = aggCE(v05.filter(v => v.otyeF === r['Cargo']));
      if (a.n === num(r['N vacantes']) && a.puestos === num(r['N puestos de trabajo']) && a.ns === num(r['N con salario']) &&
        a.p25 === r['P25 salarial (banda SMMLV)'] && a.p50 === r['Mediana salarial (banda SMMLV)'] && a.p75 === r['P75 salarial (banda SMMLV)']) rep06++;
    }
    add(rep06 === b06.resumen.length ? 'ok' : 'aviso', 'Recálculo desde 05 reproduce resumen por cargo de la hoja 06', fmtN(b06.resumen.length), fmtN(rep06));

    // variables depuradas
    if (v05.length && v05[0].salFuente !== undefined) {
      add('ok', 'CEyT: salario y educación desde variables depuradas', 'columnas «depurada fuente»', 'en uso',
        fmtN(v05.filter(v => !v.sal).length) + ' vacantes sin banda válida («A convenir» o vacías) y ' + fmtN(v05.filter(v => !v.edu).length) + ' sin nivel educativo válido.');
    } else add('aviso', 'CEyT: salario y educación desde variables depuradas', 'columnas «depurada fuente»', 'no encontradas', 'Se usan las columnas «Proxy final».');

    // Top 10 (hojas 08 y 09, opcionales)
    const top = {};
    for (const [k, h] of [['geih', '08_Top10_GEIH'], ['ceyt', '09_Top10_CEyT']]) {
      if (!libro[h]) { top[k] = null; continue; }
      const t = tabla(libro[h]); top[k] = t.rows.filter(r => num(r['Posicion']) !== null);
      add(top[k].length ? 'ok' : 'aviso', 'Hoja ' + h.slice(0, 2) + ': Top 10', 'con registros', fmtN(top[k].length));
    }
    // hoja 10: registros GEIH con los 10 mayores salarios de cada celda CUOC × macrosector × año × mes × educación,
    // por eso el top 10 de cualquier combinación de CUOC, macrosector y OTyE es exacto
    top.geihF = null;
    if (libro['10_GEIH_Top_Filtrable']) {
      top.geihF = tabla(libro['10_GEIH_Top_Filtrable']).rows.map(r => ({
        cuoc: cuoc(r['CUOC 4D']), grupo: r['Grupo ocupacional'], otye: r['OTyE correlativa'], macro: r['Macrosector GEIH real'],
        edu: r['Nivel educativo GEIH'], sal: num(r['Salario observado COP jun2026']), orden: num(r['Orden anonimo tecnico (NO ID persona)']), anio: num(r['Año']), mes: num(r['Mes'])
      })).filter(r => r.sal !== null);
      const g8 = (top.geih || []).map(r => num(r['Salario observado COP jun2026'])).join('|');
      const g10 = top.geihF.map(r => r.sal).sort((a, b) => b - a).slice(0, (top.geih || []).length).join('|');
      add(!top.geih || g8 === g10 ? 'ok' : 'aviso', 'Hoja 10: su top general coincide con la hoja 08', 'coincide', !top.geih ? 'sin hoja 08' : (g8 === g10 ? 'coincide' : 'no coincide'), fmtN(top.geihF.length) + ' registros GEIH para filtrar.');
    }

    // ---------- índice de búsqueda ----------
    const busc = [];
    g01.forEach(r => busc.push({ t: 'cuoc', label: r['Grupo ocupacional'], code: r._cuoc, n: norm(r._cuoc + ' ' + r['Grupo ocupacional']), ref: r._cuoc }));
    c07.forEach(r => {
      const den = /^Denominacion/i.test(r['Origen de identificacion'] || '');
      busc.push({ t: den ? 'den' : 'tit07', label: r['Ocupacion / nombre publicado'], code: r._cuoc, n: norm(r['Ocupacion / nombre publicado']), ref: r._key, vac: num(r['N vacantes total']) });
    });
    for (const [k, vs] of v05ByTit) busc.push({ t: 'vac', label: vs[0].titulo, code: vs.length === 1 ? vs[0].cuoc : null, n: k, ref: k, vac: vs.length });

    // cobertura
    const cov = {
      g01: g01.length, g03: g03.length, c04: c04.length, v05: v05.length, c07: c07.length,
      puestos: sum(v05, v => v.puestos), v2025: v05.filter(v => v.anio === 2025).length, v2026: v05.filter(v => v.anio === 2026).length,
      sinCuoc: v05.filter(v => !v.cuoc).length, cuocCE: new Set(v05.filter(v => v.cuoc).map(v => v.cuoc)).size,
      cuocCEnoGEIH: [...new Set(v05.filter(v => v.cuoc).map(v => v.cuoc))].filter(c => !g01By.has(c)).length,
      gMixtos: g01.filter(r => /Mixto/i.test(r['Estado OTyE grupo'] || '')).length,
      gND: g01.filter(r => r['P25 salario [consulta]'] === 'ND').length,
      gN10: g01.filter(r => (r['Alerta N muestral salario'] || 'OK') !== 'OK').length,
      gN1: g01.filter(r => num(r['N con salario']) === 1).length,
      g03N10: g03.filter(r => (r['Alerta N muestral salario'] || 'OK') !== 'OK').length,
      gFexMin: Math.min(...g01.concat(g03).map(r => num(r['FEX salario (suma persona-meses)'])).filter(x => x !== null && x > 0)),
      gFexBajo: g01.concat(g03).filter(r => { const f = num(r['FEX salario (suma persona-meses)']); return f !== null && f > 0 && f < 100; }).length,
      gFexObsMin: Math.min(...g01.concat(g03).map(r => { const f = num(r['FEX salario (suma persona-meses)']), n = num(r['N con salario']); return f && n ? f / n : Infinity; })),
      c07Alerta: c07.filter(r => isAlerta(r['Alerta <10 puestos ocupacion'])).length,
      c07Tit: c07.filter(r => !/^Denominacion/i.test(r['Origen de identificacion'] || '')).length,
      v05Alerta: v05.filter(v => isAlerta(v.alerta)).length,
      c04SinDen: c04.filter(r => r._key === 'SINDEN').length,
      macros03: [...new Set(g03.map(r => r['Macrosector GEIH real']))],
      macros05: [...new Set(v05.map(v => v.macro))]
    };

    return { meta, qa, top, g01, g03, g01By, g03By, b02, b06, c04, c04ByKey, c07, c07ByKey, c07ByCuoc, v05, v05ByKey, v05ByCuoc, v05ByTit, busc, cov };
  }

  function fmtN(n) { return (n === null || n === undefined || !Number.isFinite(n)) ? '—' : n.toLocaleString('es-CO'); }

  // decodifica el JSON precargado (columnas con diccionario) a matrices de celdas
  function decodificar(pack) {
    const libro = {};
    for (const [h, s] of Object.entries(pack.sheets)) {
      const cols = s.cols.map(c => Array.isArray(c) ? c : c.i.map(i => c.d[i]));
      const aoa = new Array(s.n);
      for (let i = 0; i < s.n; i++) { const r = new Array(cols.length); for (let j = 0; j < cols.length; j++) r[j] = cols[j][i]; aoa[i] = r; }
      libro[h] = aoa;
    }
    return libro;
  }

  root.BM = { HOJAS, HOJAS_OPC, ESPERADO, SAL, EDU, SAL5, TIPOS, txt, num, cuoc, norm, isAlerta, aggCE, filaCE, construir, decodificar, fmtN };
})(typeof window !== 'undefined' ? window : globalThis);
