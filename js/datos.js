// Lectura de la planilla y cálculos. No toca la pantalla.
const Datos = (() => {
  const DIA = 86400000;
  const nroDia = (a, m, d) => Math.round(Date.UTC(a, m - 1, d) / DIA);
  const desdeNro = n => { const f = new Date(n * DIA); return { a: f.getUTCFullYear(), m: f.getUTCMonth() + 1, d: f.getUTCDate(), n }; };
  const diasDelMes = (a, m) => new Date(Date.UTC(a, m, 0)).getUTCDate();
  const suma = l => l.reduce((s, x) => s + x, 0);
  const promedio = l => l.length ? suma(l) / l.length : null;

  const D = { registros: [], anios: [], mes: {}, total: {}, porDia: new Map(), hoy: null, ahora: null, respaldo: false };

  // Acepta fechas 2026-12-31 (copia de respaldo) y 31/12/2026 (planilla).
  function leerCsv(texto) {
    const salida = new Map();
    for (const linea of texto.split(/\r?\n/).slice(1)) {
      const [fecha, mm] = linea.replace(/"/g, "").split(",");
      const valor = Number(mm);
      if (!fecha || !(valor > 0)) continue;
      let p = fecha.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (!p) { const q = fecha.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/); p = q && [0, q[3], q[2], q[1]]; }
      if (!p) continue;
      const n = nroDia(+p[1], +p[2], +p[3]);
      salida.set(n, (salida.get(n) || 0) + valor);
    }
    return salida;
  }

  function preparar(porDia, hoy) {
    D.porDia = porDia;
    D.registros = [...porDia].sort((x, y) => x[0] - y[0]).map(([n, mm]) => ({ ...desdeNro(n), mm }));
    D.ultimo = D.registros[D.registros.length - 1];
    // Si el reloj del visitante atrasa, "hoy" nunca es anterior al último registro.
    D.hoy = desdeNro(Math.max(hoy, D.ultimo.n));
    D.anios = []; D.mes = {}; D.total = {};
    for (let a = D.registros[0].a; a <= D.hoy.a; a++) { D.anios.push(a); D.mes[a] = Array(12).fill(0); }
    for (const r of D.registros) D.mes[r.a][r.m - 1] += r.mm;
    for (const a of D.anios) D.total[a] = suma(D.mes[a]);
    D.completos = D.anios.filter(a => a < D.hoy.a);
  }

  // Día y hora de Las Parejas, aunque el visitante esté en otro huso horario.
  function reloj() {
    const p = {};
    for (const x of new Intl.DateTimeFormat("en-US", { timeZone: CONFIG.zona, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric" }).formatToParts(new Date())) p[x.type] = +x.value;
    return { a: p.year, m: p.month, d: p.day, h: p.hour };
  }

  async function traer(url) {
    const corte = new AbortController();
    const espera = setTimeout(() => corte.abort(), 12000);
    try {
      const r = await fetch(url, { signal: corte.signal, cache: "no-store" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return await r.text();
    } finally { clearTimeout(espera); }
  }
  async function pedir(url) {
    const datos = leerCsv(await traer(url));
    if (!datos.size) throw new Error("Sin registros");
    return datos;
  }
  const urlHoja = (hoja, extra) => `https://docs.google.com/spreadsheets/d/${CONFIG.planilla}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(hoja)}&${extra}`;

  // Lo que va lloviendo hoy: { mm, medida } o null si no se pudo leer.
  async function leerAhora() {
    try {
      const [titulos, fila = ""] = (await traer(urlHoja(CONFIG.hojaAhora, "range=A1:B2"))).split(/\r?\n/);
      if (!titulos.startsWith('"Hora"')) throw new Error("No se encontró la hoja " + CONFIG.hojaAhora);
      const [hora = "", mm = ""] = fila.replace(/"/g, "").split(",");
      const h = hora.match(/^(\d{1,2}):(\d{2})/);
      D.ahora = { mm: Math.max(0, Math.round(Number(mm)) || 0), medida: h ? `${+h[1]}:${h[2]}` : "" };
    } catch (e) { console.warn("No se pudo leer la lluvia del momento.", e); D.ahora = null; }
  }

  async function cargar() {
    const t = reloj(), hoy = nroDia(t.a, t.m, t.d), parcial = leerAhora();
    const url = urlHoja(CONFIG.hoja, "tq=" + encodeURIComponent("select A,B where B > 0"));
    try { preparar(await pedir(url), hoy); D.respaldo = false; }
    catch (e) {
      console.warn("No se pudo leer la planilla, se usa la copia de respaldo.", e);
      preparar(await pedir(CONFIG.respaldo), hoy); D.respaldo = true;
    }
    await parcial;
  }

  // Un mes cuenta para promedios y récords solo cuando ya terminó.
  const mesTerminado = (a, m) => a < D.hoy.a || (a === D.hoy.a && m < D.hoy.m);
  const promedioMes = m => promedio(D.anios.filter(a => mesTerminado(a, m)).map(a => D.mes[a][m - 1]));
  const promedioAnual = cuantos => promedio((cuantos ? D.completos.slice(-cuantos) : D.completos).map(a => D.total[a]));
  const diasConLluvia = (a, m) => D.registros.filter(r => r.a === a && (!m || r.m === m)).length;

  // Acumulado día por día. Se alinea por mes y día (el 29/2 cae siempre en la misma posición).
  const posicion = (m, d) => nroDia(2000, m, d) - nroDia(2000, 1, 1);
  function acumulado(a) {
    const l = Array(366).fill(0);
    for (const r of D.registros) if (r.a === a) l[posicion(r.m, r.d)] += r.mm;
    for (let i = 1; i < 366; i++) l[i] += l[i - 1];
    return a === D.hoy.a ? l.slice(0, posicion(D.hoy.m, D.hoy.d) + 1) : l;
  }
  function acumuladoPromedio() {
    const series = D.completos.map(acumulado);
    return Array.from({ length: 366 }, (_, i) => promedio(series.map(s => s[i])));
  }

  // Períodos sin lluvia: días enteros entre una lluvia y la siguiente.
  function secas(desde, hasta) {
    const l = [];
    D.registros.forEach((r, i) => {
      const sig = D.registros[i + 1];
      const fin = sig ? sig.n - 1 : D.hoy.n;
      const dias = fin - r.n;
      if (dias > 0 && r.a >= desde && r.a <= hasta) l.push({ dias, ini: desdeNro(r.n + 1), fin: desdeNro(fin), sigue: !sig });
    });
    return l;
  }

  return Object.assign(D, { cargar, leerAhora, traer, reloj, suma, promedio, diasDelMes, nroDia, desdeNro, mesTerminado, promedioMes, promedioAnual, diasConLluvia, posicion, acumulado, acumuladoPromedio, secas });
})();
