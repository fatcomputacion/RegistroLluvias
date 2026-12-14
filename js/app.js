// Pantallas. Cada una completa el contenedor principal.
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MESES_CORTOS = MESES.map(m => m.slice(0, 3));
const SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const { nro } = Graficos;
const $ = (s, r = document) => r.querySelector(s);
const main = $("#contenido");
const mayus = s => s[0].toUpperCase() + s.slice(1);
const minus = s => s[0].toLowerCase() + s.slice(1);
const fecha = f => `${f.d} de ${MESES[f.m - 1]} de ${f.a}`;
const plural = (n, uno, varios) => `${nro(n)} ${n === 1 ? uno : varios}`;
const etiquetaDia = i => { const f = new Date(Date.UTC(2000, 0, 1 + i)); return `${f.getUTCDate()} de ${MESES[f.getUTCMonth()]}`; };
const opciones = (lista, elegido) => lista.map(([v, t]) => `<option value="${v}"${String(v) === String(elegido) ? " selected" : ""}>${t}</option>`).join("");
const aniosDesc = () => [...Datos.anios].reverse();
const etAnio = (a, chico) => chico ? "’" + String(a).slice(2) : String(a);
const BOTON_PDF = `<button type="button" class="boton pdf" data-pdf>Guardar en PDF</button>`;
const cabeza = (titulo, bajada) => `<div class="cabeza"><div><h1>${titulo}</h1><p>${bajada}</p></div>${BOTON_PDF}</div>`;
// Franja de título de las pantallas de consulta; debajo va el contenido.
const franja = (titulo, bajada, controles = "") => `<header class="franja"><div class="ancho">${cabeza(titulo, bajada)}${controles}</div></header><div class="ancho pantalla">`;
const leyenda = items => `<ul class="leyenda">${items.map(([c, t]) => `<li><i class="clave ${c}"></i>${t}</li>`).join("")}</ul>`;
const E = { anio: null, orden: "recientes", modo: "anios", a: null, b: null, c: "", mes: null, consulta: null }; // lo que eligió el visitante

/* ---------- Resumen ---------- */
function resumen() {
  const { hoy, ultimo, completos } = Datos, hace = hoy.n - ultimo.n;
  const semana = SEMANA[new Date(Date.UTC(ultimo.a, ultimo.m - 1, ultimo.d)).getUTCDay()];
  const cayendo = hace > 0 && Datos.ahora ? Datos.ahora.mm : 0;
  const frase = cayendo ? `Hoy van ${cayendo} mm` : hace === 0 ? `Hoy llovieron ${ultimo.mm} mm` : hace === 1 ? `Ayer llovieron ${ultimo.mm} mm` : `Hace ${hace} días que no llueve`;
  const detalle = hace < 2 ? `Último registro: ${semana} ${fecha(ultimo)}.` : `La última lluvia fue el ${semana} ${fecha(ultimo)}: ${ultimo.mm} mm.`;

  const tres = [2, 1, 0].map(k => { const i = hoy.a * 12 + hoy.m - 1 - k; return { a: Math.floor(i / 12), m: i % 12 + 1 }; }).filter(t => Datos.mes[t.a]);
  for (const t of tres) t.dias = Array.from({ length: Datos.diasDelMes(t.a, t.m) }, (_, i) => {
    const n = Datos.nroDia(t.a, t.m, i + 1);
    return { mm: Datos.porDia.get(n) || 0, futuro: n > hoy.n, ultima: n === ultimo.n };
  });
  const tope = Math.max(40, ...tres.flatMap(t => t.dias.map(d => d.mm)));
  const acu = Datos.acumulado(hoy.a), prom = Datos.acumuladoPromedio();
  const van = Datos.total[hoy.a], normal = prom[acu.length - 1], dif = Math.round(van) - Math.round(normal);
  const fin = completos.at(-1);
  const proms = [[`Desde ${completos[0]}`, Datos.promedioAnual(), completos[0]], ["Últimos 10 años", Datos.promedioAnual(10), fin - 9], ["Últimos 3 años", Datos.promedioAnual(3), fin - 2]];

  main.innerHTML = `
  <section class="tormenta"><div class="ancho">
    ${cabeza(frase, detalle)}
    <div class="tres">${tres.map((t, i) => `<article><h2>${mayus(MESES[t.m - 1])} ${t.a}</h2>
        <p class="cifra">${nro(Datos.mes[t.a][t.m - 1])} <small>mm${Datos.mesTerminado(t.a, t.m) ? "" : " hasta hoy"}</small></p>
        <div class="grafico" id="mes${i}"></div>
        <p class="nota">${plural(Datos.diasConLluvia(t.a, t.m), "día", "días")} con lluvia. El promedio de ${MESES[t.m - 1]} es ${nro(Datos.promedioMes(t.m))} mm.</p></article>`).join("")}</div>
  </div></section>
  <section class="ancho bloque dos">
    <div>
      <h2>En ${hoy.a} van ${nro(van)} mm</h2>
      <p>${dif === 0 ? "Es lo mismo que el promedio" : `Son ${nro(Math.abs(dif))} mm ${dif < 0 ? "menos" : "más"} que el promedio`} para esta altura del año (${nro(normal)} mm).</p>
      ${leyenda([["s1", hoy.a], ["media", "Promedio histórico"]])}
      <div class="grafico" id="acum"></div>
    </div>
    <div>
      <h2>Promedio por año</h2>
      <table class="simple"><tbody>${proms.map(([t, v, d]) => `<tr><th scope="row">${t}<small>${d} a ${fin}</small></th><td>${nro(v)} mm</td></tr>`).join("")}</tbody></table>
      <p class="nota">Los promedios usan años completos. ${hoy.a} se suma cuando termine.</p>
    </div>
  </section>
  <section class="ancho bloque">
    <h2>Todas las lluvias desde ${Datos.anios[0]}</h2>
    <p>Cada círculo es un día de lluvia; cuanto más grande, más milímetros. <span class="solo-pantalla">Tocá uno para ver el dato.</span></p>
    <div class="grafico" id="campo"></div>
  </section>`;
  dibujar(() => {
    tres.forEach((t, i) => Graficos.mesQueCae($("#mes" + i), { dias: t.dias, tope,
      titulo: `Lluvia por día en ${MESES[t.m - 1]} de ${t.a}: ${t.dias.map((d, k) => d.mm ? `día ${k + 1}, ${d.mm} mm` : "").filter(Boolean).join("; ") || "sin lluvias"}`,
      globoDia: (d, mm) => `<b>${d} de ${MESES[t.m - 1]}</b><span>${mm ? mm + " mm" : "Sin lluvia"}</span>` }));
    Graficos.lineas($("#acum"), { series: [{ nombre: "Promedio", valores: prom, clase: "media" }, { nombre: hoy.a, valores: acu, clase: "s1" }],
      titulo: `Lluvia acumulada en ${hoy.a}: ${nro(van)} mm. Promedio a esta fecha: ${nro(normal)} mm`, etiquetaDia, alto: 300 });
    Graficos.campo($("#campo"), { registros: Datos.registros, anios: Datos.anios, titulo: `Todas las lluvias registradas desde ${Datos.anios[0]}, por día y año`,
      globoDia: r => `<b>${fecha(r)}</b><span>${r.mm} mm</span>`, alTocar: a => { location.hash = "anio/" + a; } });
  });
}

/* ---------- Todos los años ---------- */
function anios() {
  const media = Datos.promedioAnual(), hoy = Datos.hoy.a, T = Datos.total;
  const lista = [...Datos.anios].sort({ recientes: (x, y) => y - x, antiguos: (x, y) => x - y, mas: (x, y) => T[y] - T[x], menos: (x, y) => T[x] - T[y] }[E.orden]);
  const max = Math.max(...Datos.anios.flatMap(a => Datos.mes[a]));
  const prom = MESES.map((_, m) => Datos.promedioMes(m + 1));
  const prom3 = MESES.map((_, m) => Datos.promedio(Datos.completos.slice(-3).map(a => Datos.mes[a][m])));
  const fila = (t, l, tot) => `<tr><th scope="row">${t}</th>${l.map(v => `<td>${nro(v)}</td>`).join("")}<td class="total">${nro(tot)}</td></tr>`;
  main.innerHTML = `${franja("Todos los años", `Milímetros caídos por año desde ${Datos.anios[0]}. <span class="solo-pantalla">Tocá una barra para ver ese año.</span>`)}
    ${leyenda([["s1", "Año completo"], ["parcial", `${hoy}, en curso`], ["media", `Promedio: ${nro(media)} mm`]])}
    <div class="grafico" id="g1"></div>
    <section class="bloque"><h2>Cuánto llueve en cada mes</h2><p>Promedio de milímetros por mes desde ${Datos.anios[0]}.</p><div class="grafico" id="g2"></div></section>
    <section class="bloque hoja-nueva">
      <div class="filtros"><h2>Totales por mes</h2><label>Ordenar por <select id="orden">${opciones([["recientes", "más recientes"], ["antiguos", "más antiguos"], ["mas", "más lluviosos"], ["menos", "menos lluviosos"]], E.orden)}</select></label></div>
      <div class="desliza" tabindex="0" role="region" aria-label="Totales por mes y año"><table class="grilla">
        <thead><tr><th scope="col">Año</th>${MESES_CORTOS.map(m => `<th scope="col">${m}</th>`).join("")}<th scope="col">Total</th></tr></thead>
        <tbody>${lista.map(a => `<tr><th scope="row"><a href="#anio/${a}">${a}</a></th>${Datos.mes[a].map((v, m) => a === hoy && m + 1 > Datos.hoy.m ? "<td></td>" : `<td style="--c:${(v / max * 62).toFixed(0)}%">${v}</td>`).join("")}<td class="total">${nro(T[a])}</td></tr>`).join("")}</tbody>
        <tbody class="resumen">${fila("Promedio", prom, media)}${fila("Últ. 3 años", prom3, Datos.promedioAnual(3))}</tbody>
      </table></div>
      <p class="nota">${hoy} todavía no terminó: no cuenta en el promedio anual, y sus meses cuentan solo cuando terminan.</p>
    </section></div>`;
  $("#orden").onchange = e => { E.orden = e.target.value; const y = scrollY; anios(); scrollTo(0, y); $("#orden").focus({ preventScroll: true }); };
  const ext = [...Datos.completos].sort((x, y) => T[x] - T[y]);
  dibujar(() => {
    const chico = $("#g1").clientWidth < 600;
    Graficos.barras($("#g1"), { alto: 320, titulo: `Lluvia total por año. Promedio: ${nro(media)} mm`, media: { v: media },
      datos: Datos.anios.map(a => ({ et: etAnio(a, chico), v: T[a], clase: a === hoy ? "parcial" : "", marca: a === ext[0] || a === ext.at(-1),
        globo: `<b>${a}${a === hoy ? " (en curso)" : ""}</b><span>${nro(T[a])} mm</span><span>${Datos.diasConLluvia(a)} días con lluvia</span>` })),
      alTocar: i => { location.hash = "anio/" + Datos.anios[i]; } });
    Graficos.barras($("#g2"), { alto: 240, titulo: "Promedio de lluvia de cada mes",
      datos: prom.map((v, m) => ({ et: MESES_CORTOS[m], v, marca: true, globo: `<b>${mayus(MESES[m])}</b><span>${nro(v)} mm de promedio</span>` })) });
  });
}

/* ---------- Un año ---------- */
function anio(pedido) {
  if (Object.hasOwn(Datos.mes, pedido)) E.anio = +pedido;
  const a = E.anio ??= Datos.hoy.a, enCurso = a === Datos.hoy.a, total = Datos.total[a];
  const regs = Datos.registros.filter(r => r.a === a), dif = Math.round(total - Datos.promedioAnual());
  const fuerte = regs.reduce((m, r) => !m || r.mm > m.mm ? r : m, null);
  const bajada = `${nro(total)} mm en ${plural(regs.length, "día", "días")} de lluvia${enCurso ? " hasta hoy" : `, ${nro(Math.abs(dif))} mm ${dif < 0 ? "menos" : "más"} que el promedio`}.` +
    (fuerte ? ` La lluvia más fuerte fue el ${fuerte.d} de ${MESES[fuerte.m - 1]}: ${fuerte.mm} mm.` : "");
  const celda = (m, d) => {
    if (d > Datos.diasDelMes(a, m)) return `<td class="nada"></td>`;
    const mm = Datos.porDia.get(Datos.nroDia(a, m, d));
    return mm ? `<td class="si" style="--c:${Math.min(62, 14 + mm * .5).toFixed(0)}%">${mm}</td>` : "<td></td>";
  };
  const dias = Array.from({ length: 31 }, (_, i) => i + 1);
  main.innerHTML = `${franja(`Año ${a}`, bajada, `
    <div class="filtros"><button type="button" class="boton" data-ir="${a - 1}" ${Datos.mes[a - 1] ? "" : "disabled"}>Anterior</button>
      <label><span class="largo">Año</span><select id="cual" aria-label="Año">${opciones(aniosDesc().map(x => [x, x]), a)}</select></label>
      <button type="button" class="boton" data-ir="${a + 1}" ${Datos.mes[a + 1] ? "" : "disabled"}>Siguiente</button></div>`)}
    ${leyenda([["s1", a], ["media", "Promedio de ese mes"]])}
    <div class="grafico" id="g"></div>
    <section class="bloque"><h2>Día por día</h2>
      <div class="desliza" tabindex="0" role="region" aria-label="Lluvia por día"><table class="grilla diaria">
        <thead><tr><th scope="col">Mes</th>${dias.map(d => `<th scope="col">${d}</th>`).join("")}<th scope="col">Total</th></tr></thead>
        <tbody>${MESES.map((m, i) => `<tr><th scope="row"><span class="largo">${mayus(m)}</span><span class="corto">${mayus(MESES_CORTOS[i])}</span></th>${dias.map(d => celda(i + 1, d)).join("")}<td class="total">${nro(Datos.mes[a][i])}</td></tr>`).join("")}</tbody>
      </table></div></section></div>`;
  $("#cual").onchange = e => { location.hash = "anio/" + e.target.value; };
  main.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => { location.hash = "anio/" + b.dataset.ir; });
  dibujar(() => Graficos.barras($("#g"), { alto: 300, titulo: `Lluvia por mes en ${a} comparada con el promedio`,
    datos: Datos.mes[a].map((v, m) => { const p = Datos.promedioMes(m + 1); return { et: MESES_CORTOS[m], v, ref: p, globo: `<b>${mayus(MESES[m])} de ${a}</b><span>${nro(v)} mm</span><span>Promedio: ${nro(p)} mm</span>` }; }) }));
}

/* ---------- Comparar ---------- */
function comparar() {
  const { hoy } = Datos;
  E.a ??= hoy.a; E.b ??= hoy.a - 1; E.mes ??= hoy.m;
  const modos = `<div class="modos" role="group" aria-label="Qué comparar">${[["anios", "Años entre sí"], ["meses", "Un mes en todos los años"]].map(([v, t]) => `<button type="button" data-modo="${v}" aria-pressed="${E.modo === v}">${t}</button>`).join("")}</div>`;
  E.modo === "anios" ? compararAnios(modos) : compararMes(modos);
  main.querySelectorAll("[data-modo]").forEach(b => b.onclick = () => { E.modo = b.dataset.modo; comparar(); $(`[data-modo=${E.modo}]`).focus(); });
}

function compararAnios(modos) {
  const { hoy } = Datos;
  const elegidos = [["a", "s1"], ["b", "s2"], ["c", "s3"]].filter(([k]) => E[k] !== "").map(([k, c]) => ({ a: +E[k], c })).filter((x, i, l) => l.findIndex(z => z.a === x.a) === i);
  const sel = (k, t) => `<label>${t} <select data-k="${k}">${opciones([...(k === "c" ? [["", "ninguno"]] : []), ...aniosDesc().map(x => [x, x])], E[k])}</select></label>`;
  main.innerHTML = `${franja(`Comparar ${elegidos.map(x => x.a).join(", ").replace(/, (\d+)$/, " y $1")}`, "Cómo se fue juntando la lluvia a lo largo de cada año.",
    `${modos}<div class="filtros">${sel("a", "Año")}${sel("b", "con")}${sel("c", "y con")}</div>`)}
    ${leyenda([...elegidos.map(x => [x.c, x.a]), ["media", "Promedio histórico"]])}
    <div class="grafico" id="g"></div>
    <section class="bloque"><h2>Mes por mes, en milímetros</h2><table class="grilla comparacion"><thead><tr><th scope="col">Mes</th>${elegidos.map(x => `<th scope="col"><i class="clave ${x.c}"></i>${x.a}</th>`).join("")}<th scope="col">Promedio</th></tr></thead>
      <tbody>${MESES.map((m, i) => `<tr><th scope="row">${mayus(m)}</th>${elegidos.map(x => `<td>${x.a === hoy.a && i + 1 > hoy.m ? "" : nro(Datos.mes[x.a][i])}</td>`).join("")}<td>${nro(Datos.promedioMes(i + 1))}</td></tr>`).join("")}</tbody>
      <tbody class="resumen"><tr><th scope="row">Total</th>${elegidos.map(x => `<td>${nro(Datos.total[x.a])}</td>`).join("")}<td>${nro(Datos.promedioAnual())}</td></tr></tbody></table>
      ${elegidos.some(x => x.a === hoy.a) ? `<p class="nota">${hoy.a} va hasta el ${hoy.d} de ${MESES[hoy.m - 1]}.</p>` : ""}</section></div>`;
  main.querySelectorAll("[data-k]").forEach(s => s.onchange = () => { const k = s.dataset.k; E[k] = s.value; comparar(); $(`[data-k=${k}]`).focus(); });
  dibujar(() => Graficos.lineas($("#g"), { titulo: "Lluvia acumulada de los años elegidos", etiquetaDia,
    series: [{ nombre: "Promedio", valores: Datos.acumuladoPromedio(), clase: "media" }, ...elegidos.map(x => ({ nombre: x.a, valores: Datos.acumulado(x.a), clase: x.c }))] }));
}

function compararMes(modos) {
  const { hoy } = Datos, m = +E.mes, media = Datos.promedioMes(m), nombre = MESES[m - 1];
  const usados = Datos.anios.filter(a => a < hoy.a || m <= hoy.m), cerrados = usados.filter(a => Datos.mesTerminado(a, m));
  const v = a => Datos.mes[a][m - 1], ord = [...cerrados].sort((x, y) => v(y) - v(x)), ceros = cerrados.filter(a => !v(a)).length;
  const bajada = `El más lluvioso fue el de ${ord[0]}, con ${nro(v(ord[0]))} mm. ` + (ceros ? `En ${plural(ceros, "año", "años")} no llovió nada.` : `El menos lluvioso fue el de ${ord.at(-1)}, con ${nro(v(ord.at(-1)))} mm.`);
  main.innerHTML = `${franja(`${mayus(nombre)} en todos los años`, bajada,
    `${modos}<div class="filtros"><label>Mes <select id="mes">${opciones(MESES.map((x, i) => [i + 1, x]), m)}</select></label></div>`)}
    ${leyenda([["s1", nombre], ["media", `Promedio: ${nro(media)} mm`]])}
    <div class="grafico" id="g"></div>
    <section class="bloque"><h2>Milímetros de ${nombre} por año</h2><ul class="lista-anios">${[...usados].reverse().map(a => `<li><a href="#anio/${a}">${a}</a> <span>${nro(v(a))}${Datos.mesTerminado(a, m) ? "" : " (en curso)"}</span></li>`).join("")}</ul></section></div>`;
  $("#mes").onchange = e => { E.mes = e.target.value; comparar(); $("#mes").focus(); };
  dibujar(() => { const chico = $("#g").clientWidth < 600; Graficos.barras($("#g"), { alto: 320, titulo: `Lluvia de ${nombre} por año. Promedio: ${nro(media)} mm`, media: { v: media },
    datos: usados.map(a => ({ et: etAnio(a, chico), v: v(a), clase: Datos.mesTerminado(a, m) ? "" : "parcial", marca: a === ord[0], globo: `<b>${mayus(nombre)} de ${a}</b><span>${nro(v(a))} mm</span>` })),
    alTocar: i => { location.hash = "anio/" + usados[i]; } }); });
}

/* ---------- Consultas ---------- */
const PREGUNTAS = [
  ["¿Querés saber si llovió el día que naciste?", { que: "nacer", orden: "mas" }],
  ["¿Cuál fue el año más lluvioso?", { que: "anios", orden: "mas" }], ["¿Y el menos lluvioso?", { que: "anios", orden: "menos" }],
  ["¿En qué 3 años seguidos llovió más?", { que: "trienios", orden: "mas" }], ["¿Cuál fue el mes con más lluvia?", { que: "meses", orden: "mas" }],
  ["¿Qué día llovió más?", { que: "dias", orden: "mas" }], ["¿Cuánto fue lo máximo sin llover?", { que: "secas", orden: "mas" }]];

// Devuelve la lista ordenada de { t: texto, v: valor, a: año } que responde la consulta.
function responder(C, mes) {
  const en = a => a >= C.desde && a <= C.hasta, T = Datos.total;
  const l = {
    anios: () => Datos.completos.filter(en).map(a => ({ t: String(a), v: T[a], a })),
    trienios: () => Datos.completos.filter(a => Datos.mes[a - 2] && en(a - 2) && en(a)).map(a => ({ t: `${a - 2} a ${a}`, v: Math.round((T[a] + T[a - 1] + T[a - 2]) / 3), a })),
    meses: () => Datos.anios.filter(en).flatMap(a => MESES.map((m, i) => ({ t: `${mayus(m)} de ${a}`, v: Datos.mes[a][i], a, m: i + 1 }))).filter(x => Datos.mesTerminado(x.a, x.m) && (!mes || x.m === mes)),
    dias: () => Datos.registros.filter(r => en(r.a) && (!mes || r.m === mes)).map(r => ({ t: fecha(r), v: r.mm, a: r.a })),
    secas: () => Datos.secas(C.desde, C.hasta).map(s => ({ t: `Del ${fecha(s.ini)} al ${fecha(s.fin)}${s.sigue ? " (sigue)" : ""}`, v: s.dias, a: s.ini.a })),
  }[C.que]();
  const signo = C.orden === "menos" ? 1 : -1;
  return l.sort((x, y) => signo * (x.v - y.v) || y.a - x.a);
}

// Respuesta para una fecha de nacimiento: [título, detalle, aclaración, datos para compartir].
function diaQueNaciste({ d, m, a }) {
  const { hoy } = Datos, lugar = CONFIG.lugar.split(",")[0];
  if (!d || !m || !a) return ["Elegí el día, el mes y el año", `El registro tiene todas las lluvias de ${lugar} desde el ${fecha(Datos.registros[0])}.`];
  const n = Datos.nroDia(a, m, d), dia = `${SEMANA[new Date(Date.UTC(a, m - 1, d)).getUTCDay()]} ${fecha({ d, m, a })}`;
  if (n > hoy.n) return ["Esa fecha todavía no llegó", `Elegí un día hasta el ${fecha(hoy)}.`];
  const deHoy = n === hoy.n ? lluviaDeHoy() : null, mm = deHoy ? deHoy.mm : Datos.porDia.get(n) || 0;
  const nota = deHoy && !deHoy.cerrado ? "El día todavía no terminó, así que puede cambiar." : "", verbo = mm === 1 ? "llovió" : "llovieron";
  const tarjeta = nota ? null : {
    seco: !mm, pagina: "nacimiento/", titulo: "Compartí tu resultado", archivo: "el-dia-que-naci", lema: "¿Llovió el día que naciste?",
    renglones: [...(mm ? [["El día que nací", 130, true], [verbo, 130, true], [`${nro(mm)} mm`, 380, true]] : [["El día que nací", 130, true], ["no llovió", 380, true]]), [mayus(dia), 46], [`en ${lugar}`, 46]],
    frase: `El día que nací, ${dia}, ${mm ? `${verbo} ${nro(mm)} mm` : "no llovió"} en ${lugar}. ¿Y el día que naciste vos?`,
  };
  if (mm) return [`Sí, ${verbo} ${nro(mm)} mm`, `El ${dia} llovió en ${lugar}.`, nota, tarjeta];
  const antes = Datos.registros.findLast(x => x.n < n), despues = Datos.registros.find(x => x.n > n);
  const cerca = [antes && { ...antes, t: "antes", f: n - antes.n }, despues && { ...despues, t: "después", f: despues.n - n }].filter(Boolean).sort((x, y) => x.f - y.f)[0];
  return ["No, ese día no llovió", `El ${dia} no hay lluvia registrada en ${lugar}.`, nota || (cerca ? `La lluvia más cercana fue ${plural(cerca.f, "día", "días")} ${cerca.t}, el ${fecha(cerca)}: ${nro(cerca.mm)} mm.` : ""), tarjeta];
}

// Tarjeta para compartir la respuesta principal de una consulta. l: lista ordenada; mes: 0 o el mes elegido.
function tarjetaDe(C, l, mes) {
  const p = l[0], mas = C.orden !== "menos", mm = `${nro(p.v)} mm`, lugar = CONFIG.lugar.split(",")[0];
  const nombreMes = mes ? MESES[mes - 1] : "", sinGota = C.que === "meses" && !p.v ? l.filter(x => !x.v).length : 0;
  // El año en curso no participa en las consultas por año.
  const fin = C.que === "anios" || C.que === "trienios" ? Math.min(C.hasta, Datos.completos.at(-1)) : C.hasta;
  const [arriba, grande, abajo] = sinGota ? ["Sin una gota", plural(sinGota, "mes", "meses"), mes ? `de ${nombreMes}` : ""] : {
    anios: () => [`El año ${mas ? "más" : "menos"} lluvioso`, p.t, mm],
    trienios: () => [`Los 3 años seguidos ${mas ? "más" : "menos"} lluviosos`, p.t, `${mm} por año`],
    meses: () => [`El ${nombreMes || "mes"} ${mas ? "más" : "menos"} lluvioso`, mes ? String(p.a) : p.t, mm],
    dias: () => [`El día${mes ? ` de ${nombreMes}` : ""} que más llovió`, mm, p.t],
    secas: () => ["Lo máximo sin llover", plural(p.v, "día", "días"), p.t],
  }[C.que]();
  const periodo = `${lugar}, ${C.desde === fin ? `en ${fin}` : `de ${C.desde} a ${fin}`}`;
  return {
    seco: !mas || C.que === "secas", pagina: "consultas/", titulo: "Compartí este dato", archivo: "lluvias-las-parejas", lema: `Las lluvias de ${lugar}`,
    renglones: [[arriba, 110, true], [grande, 380, true], ...(abajo ? [[abajo, 110, true]] : []), [periodo, 46]],
    frase: `${arriba}: ${minus(grande)}${abajo ? (sinGota ? " " : ", ") + minus(abajo) : ""} (${periodo}). Mirá más datos acá:`,
  };
}

function consultas(dato) {
  const prim = Datos.anios[0], { hoy } = Datos;
  const C = E.consulta ??= { que: "anios", orden: "mas", mes: 0, desde: prim, hasta: hoy.a, n: 10, nac: { d: 0, m: 0, a: 0 } };
  if (dato === "nacimiento") Object.assign(C, PREGUNTAS[0][1]); // enlace directo: #consultas/nacimiento
  const encabezado = franja("Consultas", '<span class="solo-pantalla">Elegí una pregunta o armá la tuya.</span>', `
    <div class="preguntas">${PREGUNTAS.map(([t, q], i) => `<button type="button" data-q="${i}" aria-pressed="${q.que === C.que && q.orden === C.orden && (C.que === "nacer" || !C.mes && C.desde === prim && C.hasta === hoy.a)}">${t}</button>`).join("")}</div>`);
  const alElegir = () => main.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { Object.assign(C, PREGUNTAS[b.dataset.q][1], { mes: 0, desde: prim, hasta: hoy.a }); consultas(); $(`[data-q="${b.dataset.q}"]`).focus(); });
  if (C.que === "nacer") {
    const N = C.nac, lista = (k, nombre, o) => `<select data-n="${k}" aria-label="${nombre}">${opciones([[0, nombre.toLowerCase()], ...o], N[k])}</select>`;
    const [titulo, detalle, nota, tarjeta] = diaQueNaciste(N);
    main.innerHTML = `${encabezado}
    <p class="frase">Nací el ${lista("d", "Día", Array.from({ length: Datos.diasDelMes(N.a || 2000, N.m || 1) }, (_, i) => [i + 1, i + 1]))} de ${lista("m", "Mes", MESES.map((m, i) => [i + 1, m]))} de ${lista("a", "Año", aniosDesc().map(a => [a, a]))}</p>
    <section class="respuesta" aria-live="polite"><h2>${titulo}</h2><p>${detalle}</p>${nota ? `<p>${nota}</p>` : ""}</section>${tarjeta ? `<section class="compartir"></section>` : ""}</div>`;
    if (tarjeta) Compartir.montar($(".compartir"), tarjeta);
    main.querySelectorAll("[data-n]").forEach(e => e.onchange = () => {
      N[e.dataset.n] = +e.value;
      N.d = Math.min(N.d, Datos.diasDelMes(N.a || 2000, N.m || 1)); // por ejemplo, del 31 al 30 si el mes es más corto
      consultas(); $(`[data-n=${e.dataset.n}]`).focus();
      if (N.d && N.m && N.a) $(".respuesta").scrollIntoView({ block: "nearest" }); // en el celular queda abajo
    });
    alElegir();
    return dibujar(() => {});
  }
  const conMes = C.que === "meses" || C.que === "dias", conOrden = C.que !== "dias" && C.que !== "secas", mes = conMes ? C.mes : 0;
  if (!conOrden) C.orden = "mas";
  const l = responder(C, mes), p = l[0], visto = C.n ? l.slice(0, C.n) : l, max = Math.max(1, ...l.map(x => x.v));
  const delMes = mes ? ` de ${MESES[mes - 1]}` : "", secas = C.que === "secas";
  let aviso = "";
  if (C.hasta >= hoy.a && (C.que === "anios" || C.que === "trienios")) aviso = `${hoy.a} no participa porque todavía no terminó.`;
  if (C.hasta >= hoy.a && C.que === "meses" && (!mes || mes === hoy.m)) aviso = `${mayus(MESES[hoy.m - 1])} de ${hoy.a} no participa porque todavía no terminó.`;
  const resp = !p ? "No hay datos para ese período"
    : C.que === "meses" && p.v === 0 ? `${plural(l.filter(x => x.v === 0).length, "mes", "meses")}${delMes} sin una gota`
    : secas ? `${plural(p.v, "día", "días")} sin lluvia` : C.que === "trienios" ? `De ${p.t}, ${nro(p.v)} mm por año` : `${p.t}, con ${nro(p.v)} mm`;
  const pedido = { anios: "Años", trienios: "Períodos de 3 años", meses: "Meses" + delMes, dias: "Días" + delMes, secas: "Períodos sin lluvia más largos" }[C.que] +
    (secas ? "" : C.orden === "mas" ? " con más lluvia" : " con menos lluvia") + `, de ${C.desde} a ${C.hasta}`;
  const s = (k, nombre, o) => `<select data-c="${k}" aria-label="${nombre}">${opciones(o, C[k])}</select>`;
  main.innerHTML = `${encabezado}
    <p class="frase">Mostrar ${s("n", "Cantidad", [[5, "5"], [10, "10"], [20, "20"], [0, "todos los"]])} ${s("que", "Qué buscar", [["anios", "años"], ["trienios", "períodos de 3 años"], ["meses", "meses"], ["dias", "días"], ["secas", "períodos sin lluvia"]])}
      ${conOrden ? s("orden", "Orden", [["mas", "con más lluvia"], ["menos", "con menos lluvia"]]) : secas ? "más largos" : "con más lluvia"}
      ${conMes ? "en " + s("mes", "Mes", [[0, "cualquier mes"], ...MESES.map((m, i) => [i + 1, m])]) : ""} entre ${s("desde", "Desde", Datos.anios.map(a => [a, a]))} y ${s("hasta", "Hasta", aniosDesc().map(a => [a, a]))}</p>
    <section class="respuesta" aria-live="polite"><h2>${resp}</h2><p>${pedido}.</p></section>
    ${p ? `<p class="abrir"><button type="button" class="boton" id="compartir-dato" aria-expanded="false" aria-controls="tarjeta">Compartir este dato</button></p><section class="compartir" id="tarjeta" hidden></section>` : ""}
    ${p ? `<table class="ranking"><thead><tr><th scope="col">Puesto</th><th scope="col">${{ anios: "Año", trienios: "Años", meses: "Mes", dias: "Día", secas: "Período" }[C.que]}</th><th scope="col">${secas ? "Días" : C.que === "trienios" ? "Promedio anual (mm)" : "Milímetros"}</th></tr></thead>
      <tbody>${visto.map(x => `<tr><td>${l.findIndex(z => z.v === x.v) + 1}</td><th scope="row"><a href="#anio/${x.a}">${x.t}</a></th><td><span class="tira" style="--v:${(x.v / max).toFixed(3)}"></span><b>${nro(x.v)}</b></td></tr>`).join("")}</tbody></table>` : ""}
    ${aviso ? `<p class="nota">${aviso}</p>` : ""}</div>`;
  if (p) $("#compartir-dato").onclick = e => {
    const lugar = $("#tarjeta");
    lugar.hidden = !lugar.hidden;
    e.currentTarget.setAttribute("aria-expanded", !lugar.hidden);
    if (!lugar.firstChild) Compartir.montar(lugar, tarjetaDe(C, l, mes));
    if (!lugar.hidden) lugar.scrollIntoView({ block: "nearest" });
  };
  main.querySelectorAll("[data-c]").forEach(e => e.onchange = () => {
    const k = e.dataset.c; C[k] = k === "que" || k === "orden" ? e.value : +e.value;
    if (C.desde > C.hasta) k === "desde" ? C.hasta = C.desde : C.desde = C.hasta;
    consultas(); $(`[data-c=${k}]`)?.focus();
  });
  alElegir();
  dibujar(() => {});
}

/* ---------- Navegación ---------- */
let redibujo = () => {};
function dibujar(f) { redibujo = f; f(); }
const PANTALLAS = { inicio, resumen, anios, anio, comparar, consultas };
function ir(primera) {
  const [ruta, dato] = location.hash.slice(1).split("/"), cual = Object.hasOwn(PANTALLAS, ruta) ? ruta : "inicio";
  if (ruta === "contenido" && primera !== true) return;
  Graficos.ocultarGlobo();
  document.querySelectorAll("nav a").forEach(a => a.hash === "#" + cual ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  document.body.dataset.pantalla = cual;
  abrirMenu(false);
  const listo = PANTALLAS[cual](dato);
  if (primera !== true) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
  if (ruta === "homenaje") Promise.resolve(listo).then(() => $("#homenaje")?.scrollIntoView());
}
const menu = $(".menu");
function abrirMenu(si) { menu.setAttribute("aria-expanded", si); menu.textContent = si ? "Cerrar" : "Menú"; }
menu.onclick = () => abrirMenu(menu.getAttribute("aria-expanded") !== "true");
addEventListener("keydown", e => { if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") { abrirMenu(false); menu.focus(); } });
document.querySelectorAll("nav a").forEach(a => a.addEventListener("click", () => abrirMenu(false)));
document.addEventListener("click", e => { if (e.target.closest('[href="#homenaje"]') && location.hash === "#homenaje") $("#homenaje")?.scrollIntoView(); });
let anchoPrevio = innerWidth, espera;
addEventListener("resize", () => { if (innerWidth === anchoPrevio) return; anchoPrevio = innerWidth; clearTimeout(espera); espera = setTimeout(() => redibujo(), 120); });
// En papel los gráficos se dibujan a la medida de la hoja A4.
addEventListener("beforeprint", () => { Graficos.enPapel(true); redibujo(); });
addEventListener("afterprint", () => { Graficos.enPapel(false); redibujo(); });
main.addEventListener("click", e => {
  if (!e.target.closest("[data-pdf]")) return;
  // El título de la página es el nombre que el navegador propone para el PDF.
  const antes = document.title, consulta = $(".respuesta p", main);
  document.title = `El Chavo, lluvias de Las Parejas - ${(consulta || $("h1", main)).textContent.replace(/\.$/, "")}`;
  addEventListener("afterprint", () => { document.title = antes; }, { once: true });
  print();
});

Clima.pronostico().catch(() => {}); // se pide ya, para que no espere a la planilla
Datos.cargar().then(() => {
  const { ultimo, registros, anios: l } = Datos;
  $("#pie-lugar").textContent = `Registro propio tomado en ${CONFIG.direccion}, ${CONFIG.lugar}.`;
  $("#pie-datos").textContent = `${nro(registros.length)} días de lluvia anotados desde ${l[0]}. Último registro: ${fecha(ultimo)}.`;
  if (Datos.respaldo) { $("#aviso").hidden = false; $("#aviso").textContent = `No se pudo leer la planilla en este momento. Se muestra una copia guardada, con datos hasta el ${fecha(ultimo)}.`; }
  addEventListener("hashchange", ir);
  ir(true);
}).catch(e => {
  console.error(e);
  main.innerHTML = `<div class="ancho pantalla"><h1>No se pudieron leer los registros</h1><p>Revisá la conexión a internet y volvé a intentar.</p><p><button class="boton" type="button">Volver a intentar</button></p></div>`;
  $("button", main).onclick = () => location.reload();
});
